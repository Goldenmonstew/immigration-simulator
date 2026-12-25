// The United States' questionnaire machine (contract in ./machine.ts). The
// field tables are in united-states-fields.ts and the draft rules in
// united-states-draft.ts; this module lays them out as steps and questions,
// writes edits back and presents the result. It imports only the United
// States' engine, parameters and questionnaire dictionary.
import type { CountryCheck, Locale, PilotStatus } from '@uk-immigration/engine';
import {
  evaluateUnitedStatesFull,
  usParoleAdjustmentReturnAnswer,
  type UsFullPathway,
  type UsFullPathwayId,
  type UsFullResult,
} from '@uk-immigration/engine/united-states';
import { unitedStatesFull2026_11 } from '@uk-immigration/policy-data/united-states';
import { usFormEn, usFormZh } from '../i18n/countries/united-states-form';
import { machineEn, machineZh } from '../i18n/machine';
import { MAX_DATE, validDate } from './dates';
import {
  advanceSteps,
  ruleSetView,
  sortedKeys,
  type AnswerState,
  type CheckView,
  type DateType,
  type DateView,
  type EditAction,
  type MachineResult,
  type Option,
  type PathwayView,
  type Question,
  type QuestionnaireMachine,
  type QuestionSection,
  type SectionView,
} from './machine';
import { sourceView, uniqueSources } from './source-link';
import {
  activeUnitedStatesAnswers,
  createUnitedStatesDraft,
  isRecord,
  isRequired,
  restoreUnitedStatesDraft,
  unitedStatesRequest,
  unitedStatesStepErrors,
  unitedStatesSteps,
  type UsDraft,
} from './united-states-draft';
import {
  usPathways,
  usStepDefinitions,
  valueAt,
  type UsField,
  type UsSection,
} from './united-states-fields';
import { unitedStatesRuleSets } from './united-states-rule-sets';

const dictionaries = {
  'zh-CN': { ...usFormZh, ...machineZh },
  en: { ...usFormEn, ...machineEn },
};
type Key = keyof (typeof dictionaries)['zh-CN'];
const say = (key: string, locale: Locale) => dictionaries[locale][key as Key];

type Answers = Record<string, unknown>;

// ---------- Results ----------

// The outcome is the stage that settles the pathway: a stage that does not
// apply, then an unmet stage, then an open one. Otherwise filing (or return)
// gives the outcome and its date.
const weight = (status?: PilotStatus) =>
  status === 'NOT_APPLICABLE'
    ? 3
    : status === 'NOT_MET'
      ? 2
      : status === 'UNKNOWN'
        ? 1
        : 0;
export const pathwayOutcome = (filing: PilotStatus, approval?: PilotStatus) =>
  approval && weight(approval) > weight(filing) ? approval : filing;

/**
 * The result page's view of an engine result, changed in place: check kinds,
 * amounts and the pathway outcome. The town game shows its assessment through
 * this too.
 */
export function presentUnitedStatesResult(
  result: UsFullResult,
  locale: Locale,
): UsFullResult {
  const separator = locale === 'zh-CN' ? '' : ' ';
  const formatter = new Intl.NumberFormat(locale);
  for (const pathway of result.columns[0].pathways) {
    for (const check of pathway.checks) {
      // Fees and procedural reminders do not decide the pathway, so only
      // time and other requirements are gaps.
      check.kind = check.id.startsWith('US-TIME-')
        ? 'time'
        : /^US-C4[45]-/.test(check.id)
          ? 'budget'
          : check.informational
            ? 'information'
            : 'requirement';
      check.explanation = check.explanation.replace(
        /\bUSD (\d+(?:\.\d+)?)/g,
        (_, amount: string) => `USD ${formatter.format(Number(amount))}`,
      );
    }
    // The travel pathway's date is the planned return (earliestLabel). A
    // completed return has none to show.
    if (pathway.id === 'US-TRAVEL' && pathway.status !== 'FUTURE')
      pathway.travelDate = null;
    // The main status is for filing (or return). Approval is shown alongside.
    if (pathway.approvalStatus)
      pathway.summary +=
        separator +
        say('us.result.approval', locale).replace(
          '{status}',
          say(`country.status.${pathway.approvalStatus}`, locale).replace(
            '{date}',
            pathway.approvalEarliestDate ?? say('result.undetermined', locale),
          ),
        );
    // Meeting the filing requirements, now or later, is not meeting the
    // pathway when approval is unmet or open.
    pathway.status = pathwayOutcome(pathway.status, pathway.approvalStatus);
  }
  return result;
}

/** What the result page shows for a completed draft. */
export const unitedStatesResult = (draft: UsDraft, locale: Locale) =>
  presentUnitedStatesResult(
    evaluateUnitedStatesFull(unitedStatesRequest(draft, locale)),
    locale,
  );

// Structural barriers to a date written back (contract §6), checked on the
// date itself: lawful permanent residence and statutory bars. The tests and
// their disability exception, the oath, a truthful application, residence
// through the oath and in the district, fees, the filing channel and the form
// edition are preparation and never block, nor does UNKNOWN.
const naturalizationBlockers = [
  // Lawfully admitted for permanent residence, without a final removal order
  // or pending removal proceedings (INA 318, 8 U.S.C. 1429; 8 CFR
  // 316.2(a)(2); 12 USCIS-PM D.2).
  'US-C02-LAWFUL-LPR',
  // Good moral character found lacking as a whole (INA 316(a)(3); 8 CFR
  // 316.10(a)).
  'US-C06-GMC',
  // Murder, aggravated felony, persecution and the other permanent bars (INA
  // 101(f)(8)–(9); 8 CFR 316.10(b)(1); 12 USCIS-PM F.4).
  'US-C07-PERMANENT-GMC-BARS',
  // Bars within the statutory period (INA 101(f); 8 CFR 316.10(b)(2)–(3);
  // 12 USCIS-PM F.5).
  'US-C08-STATUTORY-GMC-BARS',
  // Attachment to the Constitution, and communist or totalitarian party
  // membership (INA 316(a)(3), 313; 12 USCIS-PM D.7(A), (D)). The ten years
  // since leaving are a time requirement, which the date waits for.
  'US-C09-ATTACHMENT',
  // Selective Service: since automatic registration (parameter
  // `selective.automaticFrom`) only a confirmed knowing and wilful failure to
  // register is NOT_MET (12 USCIS-PM D.7(B)).
  'US-C10-SELECTIVE-SERVICE',
  // Wartime desertion and an exemption from service as an alien (INA 314,
  // 315).
  'US-C11-MILITARY-BARS',
];
const blockers: Partial<Record<UsFullPathwayId, string[]>> = {
  'US-NATURALIZATION': naturalizationBlockers,
  // A valid marriage lasting to the oath, marital union for the statutory
  // period and a citizen spouse (INA 319(a); 12 USCIS-PM G.2(C)–(D),
  // G.3(A)–(B)).
  'US-SPOUSE': [...naturalizationBlockers, 'US-C13-MARITAL-UNION'],
};

// The barriers on a date: the pathway assessed again with that assessment
// date. Whether the spouse was a citizen throughout the statutory period is
// answered for the period before the assessment date. When the date the
// spouse became a citizen does not yet give the statutory years on that day
// (US-TIME-SPOUSE-CITIZENSHIP unmet), a "no" says just that, so the engine
// counts the years to the date instead. A "no" the date does not explain,
// such as a spouse who lost citizenship, still stands.
function blockersOn(
  pathway: UsFullPathway,
  draft: UsDraft,
  date: string,
  locale: Locale,
) {
  const ids = blockers[draft.pathway!];
  if (!ids) return [];
  let onDate: UsDraft = { ...draft, simulationDate: date };
  const spouse = draft.naturalization?.spouse;
  const yearsRunning = pathway.checks.some(
    (check) =>
      check.id === 'US-TIME-SPOUSE-CITIZENSHIP' && check.status === 'NOT_MET',
  );
  if (draft.marriage?.spouseCitizenSince && yearsRunning && spouse) {
    const answers = { ...spouse };
    delete answers.spouseCitizenRequiredPeriod;
    onDate = {
      ...onDate,
      naturalization: { ...draft.naturalization, spouse: answers },
    };
  }
  const [checked] = evaluateUnitedStatesFull(
    unitedStatesRequest(onDate, locale),
  ).columns[0].pathways;
  return checked.checks
    .filter((check) => ids.includes(check.id) && check.status === 'NOT_MET')
    .map((check) => check.id);
}

function datesOf(
  pathway: UsFullPathway,
  draft: UsDraft,
  unfinished: boolean,
  locale: Locale,
): DateView[] {
  if (pathway.status === 'NOT_APPLICABLE') return [];
  // The planned return, shown only.
  if (pathway.id === 'US-TRAVEL')
    return pathway.earliestDate && pathway.travelDate !== null
      ? [
          {
            type: 'travel',
            date: pathway.earliestDate,
            label: say('us.result.returnDate', locale),
            writeBack: false,
            blockedBy: [],
          },
        ]
      : [];
  const dated = (type: DateType, date: string, label: string): DateView => {
    const blockedBy = blockersOn(pathway, draft, date, locale);
    return {
      type,
      date,
      label,
      writeBack: !unfinished && !blockedBy.length,
      blockedBy,
    };
  };
  return [
    // Every assessed filing condition is met on this date.
    ...(pathway.earliestDate
      ? [
          dated(
            'filing',
            pathway.earliestDate,
            say('us.result.filingDate', locale),
          ),
        ]
      : []),
    // Naturalization's time requirements alone, the others open or unmet.
    ...(pathway.timeEarliestDate
      ? [
          dated(
            'timeOnly',
            pathway.timeEarliestDate,
            say('country.timeDate', locale),
          ),
        ]
      : []),
  ];
}

function checkView(check: CountryCheck): CheckView {
  return {
    id: check.id,
    title: check.title,
    status: check.status,
    applicable: check.applicable !== false,
    ...(check.kind && { kind: check.kind }),
    explanation: check.explanation,
    ...(check.fee && { fee: check.fee }),
    pendingDetails: check.pendingDetails ?? [],
    sources: uniqueSources(check.sources).map((source) => sourceView(source)),
  };
}

function pathwayView(
  pathway: UsFullPathway,
  draft: UsDraft,
  unfinished: boolean,
  locale: Locale,
): PathwayView {
  return {
    id: pathway.id,
    title: pathway.title,
    status: pathway.status,
    ...(pathway.summary && { summary: pathway.summary }),
    assumptions: pathway.assumptions,
    notChecked: pathway.notChecked ?? [],
    pendingDetails: pathway.pendingDetails ?? [],
    ...(pathway.timeStatus && { timeStatus: pathway.timeStatus }),
    dates: datesOf(pathway, draft, unfinished, locale),
    checks: pathway.checks.map(checkView),
  };
}

// The draft with the answer at `path` replaced; undefined removes it, and a
// record left empty above it goes too, as the questionnaire page wrote edits.
function writeAt(
  record: Answers,
  [key, ...rest]: readonly string[],
  value: unknown,
): Answers {
  let inner = value;
  if (rest.length) {
    const child = writeAt(
      isRecord(record[key]) ? record[key] : {},
      rest,
      value,
    );
    inner = Object.keys(child).length ? child : undefined;
  }
  const next = { ...record, [key]: inner };
  if (inner === undefined) delete next[key];
  return next;
}

// The app may assess a draft before it is finished, as Germany's does. An
// answer a visible step rejects is left out with the whole answer it belongs
// to, so a list or group is read as unanswered, and an unreadable assessment
// date is today. Leaving answers out can hide a structural barrier, so an
// unfinished draft writes no date back.
function assessed(draft: UsDraft, today: string) {
  let record = draft as unknown as Answers;
  let unfinished = false;
  for (const { step } of unitedStatesSteps(draft)) {
    const errors = Object.keys(unitedStatesStepErrors(draft, step));
    if (!errors.length) continue;
    unfinished = true;
    for (const section of usStepDefinitions[step].sections) {
      if (section.when && !section.when(draft)) continue;
      const prefix = ['us', ...section.path].join('-');
      if (errors.includes(prefix)) {
        record = writeAt(record, section.path, undefined);
        continue;
      }
      for (const { name } of section.fields) {
        const id = `${prefix}-${name}`;
        if (
          name !== 'simulationDate' &&
          errors.some((key) => key === id || key.startsWith(`${id}-`))
        )
          record = writeAt(record, [...section.path, name], undefined);
      }
    }
  }
  const date = record.simulationDate;
  if (typeof date !== 'string' || !validDate(date))
    record = { ...record, simulationDate: today };
  return { assessedDraft: record as unknown as UsDraft, unfinished };
}

function run(draft: UsDraft, locale: Locale, today: string): MachineResult {
  const { assessedDraft, unfinished } = assessed(draft, today);
  const [ruleSet] = unitedStatesRuleSets;
  // Without a pathway there is nothing to assess.
  const pathways = assessedDraft.pathway
    ? unitedStatesResult(assessedDraft, locale).columns[0].pathways
    : [];
  return {
    policyAsOf: unitedStatesFull2026_11.asOf,
    columns: [
      {
        id: ruleSet.id,
        title: say('us.policy.title', locale),
        ruleSet: ruleSetView(ruleSet),
        pathways: pathways.map((pathway) =>
          pathwayView(pathway, assessedDraft, unfinished, locale),
        ),
      },
    ],
    resultNotes: [],
  };
}

// ---------- Questions ----------

type Value = Extract<EditAction, { type: 'set' }>['value'];

// What each question does with an edit. A handler returns undefined for a
// value it cannot take, which leaves the draft unchanged.
interface Handlers {
  set?(value: Value): UsDraft | undefined;
  add?(): UsDraft;
  remove?(): UsDraft;
  none?(none: boolean): UsDraft | undefined;
  switchTo?(option: string | null): UsDraft | undefined;
}

interface Context {
  draft: UsDraft;
  locale: Locale;
  errors: Record<string, string>;
  handlers?: Map<string, Handlers>;
}

// The field's next value in its record; undefined removes it.
type Write = (value: unknown) => UsDraft;

const blank = (value: Value) => value === null || value === '';
const option = (value: string, label: string): Option => ({ value, label });
const edited = (draft: Answers): UsDraft =>
  ({ ...draft, completed: false }) as unknown as UsDraft;

// A cleared answer is removed so the engine reads it as unanswered. The
// return-after-parole answer keeps the grant date it was given for.
function withAnswer(record: Answers, name: string, value: unknown) {
  const next = { ...record, [name]: value };
  if (value === undefined) delete next[name];
  if (name === 'paroleAdjustmentReturn') {
    if (value === undefined) delete next.paroleAdjustmentReturnOn;
    else next.paroleAdjustmentReturnOn = record.paroleGrantedOn;
  }
  return next;
}

// A typed number: blank clears it, anything else must be a finite number.
function readNumber(value: Value) {
  if (blank(value) || (typeof value === 'string' && !value.trim()))
    return { value: undefined };
  const number = typeof value === 'string' ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number)
    ? { value: number }
    : undefined;
}

// Text and dates: surrounding spaces go, and nothing left clears it.
const readText = (value: Value) =>
  value === null || typeof value === 'string'
    ? { value: value?.trim() || undefined }
    : undefined;

const stateOf = (value: unknown): AnswerState =>
  value === undefined || value === '' ? 'unanswered' : 'answered';
// A container is answered when a question it shows is.
const shownState = (children: Question[]): AnswerState =>
  children.some((child) => child.state !== 'unanswered')
    ? 'answered'
    : 'unanswered';
const listState = (value: unknown): AnswerState =>
  !Array.isArray(value) ? 'unanswered' : value.length ? 'answered' : 'none';
// "None" for a list without rows: an empty list. Taking it back leaves the
// list unanswered; where none was not confirmed, it changes nothing.
const noneAnswer =
  (value: unknown[] | undefined, write: Write) => (none: boolean) =>
    value?.length
      ? undefined
      : none
        ? write([])
        : value
          ? write(undefined)
          : undefined;

const sameRecord = (a: Answers, b: Answers) =>
  JSON.stringify(sortedKeys(a)) === JSON.stringify(sortedKeys(b));

function handle(ctx: Context, id: string, handlers: Handlers) {
  ctx.handlers?.set(id, handlers);
}

function base(ctx: Context, id: string, label: string, required = false) {
  const error = ctx.errors[id];
  return {
    id,
    label,
    required,
    ...(error && { error: say(error, ctx.locale) }),
  };
}

const shownField = (field: UsField, draft: UsDraft, record: Answers) =>
  !field.when || field.when({ draft, record });

function recordQuestions(
  ctx: Context,
  fields: UsField[],
  record: Answers,
  id: string,
  write: (next: Answers) => UsDraft,
): Question[] {
  return fields
    .filter((field) => shownField(field, ctx.draft, record))
    .map((field) =>
      fieldQuestion(ctx, field, record, `${id}-${field.name}`, (value) =>
        write(withAnswer(record, field.name, value)),
      ),
    );
}

const reviewFindings = ['cleared', 'barred', 'pending'] as const;

function fieldQuestion(
  ctx: Context,
  field: UsField,
  record: Answers,
  id: string,
  write: Write,
): Question {
  const text = (key: string) => say(key, ctx.locale);
  const required = isRequired(field, ctx.draft);
  const label = text(`us.field.${field.label}`);
  const hint = field.hint && text(`us.hint.${field.hint}`);
  const question = {
    ...base(ctx, id, label, required),
    ...(hint && { hint }),
  };
  const value =
    field.name === 'paroleAdjustmentReturn'
      ? usParoleAdjustmentReturnAnswer(ctx.draft)
      : record[field.name];
  const blankLabel = text(required ? 'us.form.choose' : 'us.form.unknown');
  // Stated answers in place of a date, number or group's details.
  const alternatives = (field.alternatives ?? []).map((name) =>
    option(name, text(`us.option.${name}`)),
  );
  const alternative =
    typeof value === 'string' && field.alternatives?.includes(value as never)
      ? value
      : undefined;
  const withAlternatives = alternatives.length ? { alternatives } : {};
  switch (field.type) {
    case 'boolean': {
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : next === 'yes' || next === 'no'
              ? write(next === 'yes')
              : undefined,
      });
      const shown = value === true ? 'yes' : value === false ? 'no' : undefined;
      return {
        ...question,
        type: 'boolean',
        options: [
          option('yes', text('form.yes')),
          option('no', text('form.no')),
        ],
        blankLabel,
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'choice':
    case 'review': {
      const options =
        field.type === 'choice'
          ? field.options.map((name) => ({
              ...option(
                name,
                text(`us.option.${field.labels?.[name] ?? name}`),
              ),
              // The pathways are described beside their names.
              ...(field.radio && {
                description: text(`us.option.${name}.desc`),
              }),
            }))
          : [
              ...reviewFindings.map((name) =>
                option(name, text(`us.review.${name}`)),
              ),
              ...alternatives,
            ];
      const accepts = (next: unknown): next is string =>
        options.some((item) => item.value === next);
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : accepts(next)
              ? write(next)
              : undefined,
      });
      const shown = accepts(value) ? value : undefined;
      return {
        ...question,
        type: 'choice',
        options,
        blankLabel,
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'date': {
      handle(ctx, id, {
        set: (next) => {
          const read = readText(next);
          // A cleared assessment date stays a string, so the draft still
          // reads; the date is then unanswered.
          const cleared = field.name === 'simulationDate' ? '' : undefined;
          return read && write(read.value ?? cleared);
        },
      });
      const shown = typeof value === 'string' && value ? value : undefined;
      return {
        ...question,
        type: 'date',
        max: MAX_DATE,
        ...withAlternatives,
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'number':
    case 'integer': {
      handle(ctx, id, {
        set: (next) => {
          if (field.alternatives?.includes(next as never)) return write(next);
          const read = readNumber(next);
          return read && write(read.value);
        },
      });
      const shown = typeof value === 'number' ? value : alternative;
      return {
        ...question,
        type: 'number',
        integer: field.type === 'integer',
        // Net income and net current assets can be negative.
        ...(!field.signed && { min: 0 }),
        ...withAlternatives,
        ...(shown !== undefined && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'month':
    case 'text': {
      handle(ctx, id, {
        set: (next) => {
          const read = readText(next);
          return read && write(read.value);
        },
      });
      const shown = typeof value === 'string' && value ? value : undefined;
      return {
        ...question,
        type: field.type,
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'dates': {
      const items = Array.isArray(value) ? (value as unknown[]) : undefined;
      handle(ctx, id, {
        // A new date stays blank until the step is submitted.
        add: () => write([...(items ?? []), '']),
        none: noneAnswer(items, write),
      });
      const rows = (items ?? []).map((item, index): Question => {
        const rowId = `${id}-${index}`;
        handle(ctx, rowId, {
          // Removing the last row leaves the list unanswered.
          remove: () =>
            write(
              items!.length > 1
                ? items!.filter((_, other) => other !== index)
                : undefined,
            ),
          set: (next) =>
            next === null || typeof next === 'string'
              ? write(
                  items!.map((old, other) =>
                    other === index ? (next?.trim() ?? '') : old,
                  ),
                )
              : undefined,
        });
        const shown = typeof item === 'string' && item ? item : undefined;
        return {
          ...base(ctx, rowId, `${label} ${index + 1}`),
          type: 'date',
          max: MAX_DATE,
          ...(shown && { value: shown }),
          state: stateOf(shown),
        };
      });
      return {
        ...question,
        type: 'list',
        rows,
        canConfirmNone: true,
        state: listState(items),
      };
    }
    case 'list': {
      const rows = Array.isArray(value) ? (value as unknown[]) : undefined;
      handle(ctx, id, {
        add: () => write([...(rows ?? []), {}]),
        none: noneAnswer(rows, write),
      });
      const children = (rows ?? []).map((row, index): Question => {
        const rowId = `${id}-${index}`;
        // Removing the last row leaves the list unanswered.
        handle(ctx, rowId, {
          remove: () =>
            write(
              rows!.length > 1
                ? rows!.filter((_, other) => other !== index)
                : undefined,
            ),
        });
        const questions = recordQuestions(
          ctx,
          field.fields,
          isRecord(row) ? row : {},
          rowId,
          (next) =>
            write(rows!.map((old, other) => (other === index ? next : old))),
        );
        return {
          ...base(ctx, rowId, `${label} ${index + 1}`),
          type: 'group',
          children: questions,
          state: shownState(questions),
        };
      });
      return {
        ...question,
        type: 'list',
        rows: children,
        canConfirmNone: true,
        state: listState(rows),
      };
    }
    case 'group': {
      const details = isRecord(value) ? value : undefined;
      if (!field.alternatives) {
        const { none } = field;
        const confirmed = !!none && !!details && sameRecord(details, none);
        // Clearing every answer in a group removes it.
        const children = confirmed
          ? []
          : recordQuestions(ctx, field.fields, details ?? {}, id, (next) =>
              write(Object.keys(next).length ? next : undefined),
            );
        const state = confirmed ? 'none' : shownState(children);
        // Answers no question shows do not count, and are replaced.
        if (none)
          handle(ctx, id, {
            none: (confirm) =>
              state === 'answered'
                ? undefined
                : confirm
                  ? write({ ...none })
                  : confirmed
                    ? write(undefined)
                    : undefined,
          });
        return {
          ...question,
          type: 'group',
          children,
          ...(none && { canConfirmNone: true }),
          state,
        };
      }
      // A stated answer, or the details (contract §9.3).
      handle(ctx, id, {
        switchTo: (next) =>
          next === null || next === ''
            ? write(undefined)
            : next === 'details'
              ? // Choosing details again keeps the details entered.
                details
                ? ctx.draft
                : write({})
              : field.alternatives?.includes(next as never)
                ? write(next)
                : undefined,
      });
      const shown = alternative ?? (details ? 'details' : undefined);
      return {
        ...question,
        type: 'group',
        options: [
          ...alternatives,
          option('details', text('us.form.enterDetails')),
        ],
        ...(shown && { value: shown }),
        // Details left blank are still details.
        children: details
          ? recordQuestions(ctx, field.fields, details, id, write)
          : [],
        state: stateOf(shown),
      };
    }
  }
}

// Sections without a title are named by their step and path.
const sectionId = (step: number, section: UsSection, index: number) =>
  step === 0 && index === 0
    ? 'scenario'
    : (section.title ??
      [usStepDefinitions[step].title, ...section.path].join('-'));

const sectionRecord = (draft: UsDraft, section: UsSection) => {
  const record = valueAt(draft, section.path);
  return isRecord(record) ? record : {};
};

// The sections a step shows: those whose condition holds, as the page drew
// them, also when none of their questions is asked (military
// naturalization's district residence).
function stepSections(
  draft: UsDraft,
  step: number,
  locale: Locale,
  ctx?: Context,
) {
  if (!unitedStatesSteps(draft).some((item) => item.step === step)) return [];
  return usStepDefinitions[step].sections.flatMap((section, index) => {
    if (section.when && !section.when(draft)) return [];
    const record = sectionRecord(draft, section);
    const view: SectionView = {
      id: sectionId(step, section, index),
      ...(section.title && {
        title: say(`us.section.${section.title}`, locale),
      }),
      collapsible: false,
    };
    const write = (next: Answers) =>
      edited(
        section.path.length
          ? writeAt(
              draft as unknown as Answers,
              section.path,
              Object.keys(next).length ? next : undefined,
            )
          : next,
      );
    return [
      {
        view,
        questions: () =>
          ctx
            ? recordQuestions(
                ctx,
                section.fields,
                record,
                ['us', ...section.path].join('-'),
                write,
              )
            : [],
      },
    ];
  });
}

function getQuestions(
  draft: UsDraft,
  step: number,
  locale: Locale,
): QuestionSection[] {
  const ctx = { draft, locale, errors: unitedStatesStepErrors(draft, step) };
  return stepSections(draft, step, locale, ctx).map(({ view, questions }) => ({
    ...view,
    questions: questions(),
  }));
}

function applyEdit(draft: UsDraft, action: EditAction): UsDraft {
  const handlers = new Map<string, Handlers>();
  const ctx: Context = { draft, locale: 'en', errors: {}, handlers };
  for (const { step } of unitedStatesSteps(draft))
    for (const { questions } of stepSections(draft, step, 'en', ctx))
      questions();
  const handler = handlers.get(action.id);
  const next =
    action.type === 'set'
      ? handler?.set?.(action.value)
      : action.type === 'addRow'
        ? handler?.add?.()
        : action.type === 'removeRow'
          ? handler?.remove?.()
          : action.type === 'confirmNone'
            ? handler?.none?.(action.none)
            : action.type === 'switchGroup'
              ? handler?.switchTo?.(action.option)
              : undefined;
  return next ?? draft;
}

// ---------- Machine ----------

const sequence = (draft: UsDraft) =>
  unitedStatesSteps(draft).map(({ step }) => step);

const localized = (errors: Record<string, string>, locale: Locale) =>
  Object.fromEntries(
    Object.entries(errors).map(([id, key]) => [id, say(key, locale)]),
  );

export const unitedStatesMachine: QuestionnaireMachine<
  UsDraft,
  UsFullPathwayId
> = {
  country: 'us',
  version: 1,
  scopes: (locale) =>
    usPathways.map((id) => ({ id, label: say(`us.option.${id}`, locale) })),
  createDraft: ({ today, scope }) => createUnitedStatesDraft(today, scope),
  steps: (draft, locale) =>
    unitedStatesSteps(draft).map(({ step, title }) => ({
      step,
      title: say(title, locale),
      // The first step's introduction is about choosing the pathway.
      ...(!(draft.scope && step === 0) && {
        hint: say(`us.intro.${usStepDefinitions[step].title}`, locale),
      }),
      sections: stepSections(draft, step, locale).map(({ view }) => view),
    })),
  resume: (draft) => {
    const steps = sequence(draft);
    return draft.completed || !steps.includes(draft.step)
      ? { ...draft, step: steps[0] }
      : draft;
  },
  advance: (draft, locale) => {
    const next = advanceSteps(sequence(draft), draft.step, (step) =>
      unitedStatesStepErrors(draft, step),
    );
    if ('done' in next)
      return { draft: { ...draft, completed: true }, errors: {}, done: true };
    return {
      draft: next.step === draft.step ? draft : { ...draft, step: next.step },
      errors: localized(next.errors ?? {}, locale),
      done: false,
    };
  },
  back: (draft) => {
    const steps = sequence(draft);
    const position = steps.indexOf(draft.step);
    return position > 0 ? { ...draft, step: steps[position - 1] } : draft;
  },
  goTo: (draft, step) =>
    sequence(draft).includes(step) ? { ...draft, step } : draft,
  getQuestions,
  applyEdit,
  validateStep: (draft, step, locale) =>
    localized(unitedStatesStepErrors(draft, step), locale),
  activeAnswers: (draft) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { version, step, completed, simulationDate, pathway, ...answers } =
      activeUnitedStatesAnswers(draft);
    // Through JSON, so a blank answer leaves no key behind.
    return sortedKeys(
      JSON.parse(
        JSON.stringify({
          answers,
          goals: pathway ? [pathway] : [],
          simulationDate,
        }),
      ),
    );
  },
  run,
  encodeStoredDraft: (draft) => ({ country: 'us', draft }),
  decodeStoredDraft: (value, today) =>
    isRecord(value) && value.country === 'us'
      ? restoreUnitedStatesDraft(value.draft, today)
      : { status: 'unreadable', dropped: [] },
};
