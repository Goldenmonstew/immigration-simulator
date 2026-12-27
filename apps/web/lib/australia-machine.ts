// Australia's questionnaire machine (contract in ./machine.ts). The field
// tables are in australia-fields.ts and the draft rules in australia-draft.ts;
// this module turns them into questions, writes edits back and presents the
// result. It imports only Australia's engine, parameters and dictionary.
import {
  AU_FULL_PATHWAYS,
  australiaTimeCheck,
  evaluateAustraliaFull,
  projectAustraliaPathway,
  type AuFullPathId,
  type AuFullRequest,
  type CountryCheck,
  type CountryPathway,
  type CountryResult,
  type Locale,
} from '@uk-immigration/engine/australia';
import { en as auEn, zhCN as auZh } from '../i18n/countries/australia';
import { machineEn, machineZh } from '../i18n/machine';
import {
  activeAustraliaAnswers,
  answersAt,
  AUSTRALIA_DRAFT_VERSION,
  australiaRequest,
  australiaSteps,
  checkAustraliaStep,
  createAustraliaDraft,
  isRecord,
  restoreAustraliaDraft,
  withAnswersAt,
  type AustraliaDraft,
} from './australia-draft';
import {
  assessesCitizenship,
  australiaFieldShown,
  australiaHistoricalPartnerVisaFields,
  australiaPartnerFeeFields,
  australiaSkillsFields,
  australiaStep0Fields,
  australiaVisibleFeeFields,
  citizenshipExemptionFields,
  citizenshipFields,
  employerCommonFields,
  englishFields,
  feeFields,
  innovationFields,
  nominationFields,
  nominationStreams,
  partnerApplicationField,
  partnerFields,
  publicInterestFields,
  regionalFields,
  rrvFields,
  secondInstalmentField,
  skillsFields,
  step0Fields,
  withAustraliaPolicy,
  type AuOption,
  type AustraliaField,
  type OptionTexts,
} from './australia-fields';
import { australiaRuleSets } from './australia-rule-sets';
import { MAX_DATE } from './dates';
import {
  advanceSteps,
  ruleSetView,
  sortedKeys,
  type AnswerState,
  type CheckView,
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

const dictionaries = {
  'zh-CN': { ...auZh, ...machineZh },
  en: { ...auEn, ...machineEn },
};
type Key = keyof (typeof dictionaries)['zh-CN'];
const say = (key: string, locale: Locale) => dictionaries[locale][key as Key];

// ---------- Results ----------

// Time milestones, application requirements, the fee budget, the citizenship
// pledge after approval and the Resident Return alternatives (one is enough)
// are shown apart; only requirements and time requirements are gaps.
function checkKind(id: string): CountryCheck['kind'] {
  if (id.startsWith('AU-FEES-')) return 'budget';
  if (id === 'AU-CIT-pledge') return 'afterApproval';
  if (id.startsWith('AU-RRV-option-')) return 'alternative';
  if (australiaTimeCheck(id)) return 'time';
  return 'requirement';
}

/**
 * The result page's view of an engine result: each check labelled with its
 * kind. The town game shows its assessment through this too.
 */
export function presentAustraliaResult(result: CountryResult): CountryResult {
  for (const pathway of result.columns[0].pathways)
    for (const check of pathway.checks) check.kind = checkKind(check.id);
  return result;
}

export const australiaResult = (draft: AustraliaDraft, locale: Locale) =>
  presentAustraliaResult(
    evaluateAustraliaFull(australiaRequest(draft, locale)),
  );

// Structural barriers to a time-only date: the pathway does not apply, a
// prerequisite status is missing or lost, or a statutory bar stands on that
// day (docs/questionnaire-machine.md, Australia). Signatures, fees, evidence,
// medical and police checks, tests, English, assessments, invitations,
// nominations and income years not yet ended are preparation.
const commonBarriers = [
  'AU-PIC-CHARACTER',
  'AU-PIC-SECURITY',
  // An adverse ministerial determination under PIC 4003B.
  'AU-PIC-TECHNOLOGY',
  'AU-PIC-INTEGRITY',
  'AU-RETURN-5001',
  'AU-RETURN-5002',
  'AU-RETURN-5010',
  'AU-lodgement-s48',
];
const regionalBarriers = ['AU-stream-open', 'AU-prior-visa-compliance'];
const hongKongBarriers = [
  ...regionalBarriers,
  'AU-HK-passport',
  'AU-HK-primary-visa',
];
export const australiaBarriers: Record<AuFullPathId, readonly string[]> = {
  // Sponsorship benefits in the last 3 years, not disregarded, bar both 186
  // streams (186.212A); the questionnaire does not date the conduct.
  'AU-186-TRT': [
    ...commonBarriers,
    'AU-186-TRT-primary-visa',
    'AU-186-TRT-age',
    'AU-186-TRT-sponsor-conduct',
  ],
  'AU-186-DE': [
    ...commonBarriers,
    'AU-186-DE-age',
    'AU-186-DE-sponsor-conduct',
  ],
  'AU-189-PT': [...commonBarriers, 'AU-189-PT-age'],
  'AU-190': [...commonBarriers, 'AU-190-age'],
  // Conditions 8578 to 8581 are conditions of the prior visa under 191.221(1).
  'AU-191': [
    ...commonBarriers,
    ...regionalBarriers,
    'AU-191-regional-activity',
    'AU-191-change-notice',
    'AU-191-evidence',
  ],
  'AU-189-HK': [...commonBarriers, ...hongKongBarriers],
  'AU-191-HK': [...commonBarriers, ...hongKongBarriers],
  'AU-PARTNER': [
    ...commonBarriers,
    'AU-PARTNER-relationship',
    'AU-PARTNER-sponsor-status',
    'AU-PARTNER-sponsor-offences',
    'AU-PARTNER-sponsorship-history',
    'AU-PARTNER-parent-visa',
    'AU-PARTNER-humanitarian-bar',
    'AU-PARTNER-temporary-stage',
    'AU-PARTNER-continuity',
    // A transit visa, or 8503 without a waiver, bars a valid onshore 820.
    'AU-PARTNER-onshore-status',
  ],
  'AU-858': commonBarriers,
  // No time-only date: residence days are one of several return bases.
  'AU-RRV': [...commonBarriers, 'AU-RRV-status', 'AU-RRV-valid-application'],
  // s 22(1C) confinement is not taken off the time-only date.
  'AU-CITIZENSHIP': [
    'AU-CIT-pr',
    'AU-CIT-security',
    'AU-CIT-criminal-bars',
    'AU-CIT-prior-cessation',
    'AU-CIT-character',
    'AU-CIT-identity',
    'AU-CIT-confinement',
  ],
};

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

// The barriers on a time-only date: the pathway's checks for that day. The
// date holds only if every time check of the pathway is met on it too (a
// visa that expires first fails a "held at lodgement" check).
function barriersOn(request: AuFullRequest, id: AuFullPathId, date: string) {
  return projectAustraliaPathway(request, id, date)
    .checks.filter(
      (check) =>
        (australiaBarriers[id].includes(check.id) ||
          australiaTimeCheck(check.id)) &&
        check.status === 'NOT_MET',
    )
    .map(({ id }) => id);
}

function datesOf(
  pathway: CountryPathway,
  request: AuFullRequest,
  locale: Locale,
): DateView[] {
  const dates: DateView[] = [];
  // Every assessed condition is met on this day, at lodgement and decision;
  // the result page says it is not an application date.
  if (
    pathway.earliestDate &&
    (pathway.status === 'MET' || pathway.status === 'FUTURE')
  )
    dates.push({
      type: 'requirementsMet',
      date: pathway.earliestDate,
      label: say('au.result.earliest', locale),
      writeBack: true,
      blockedBy: [],
    });
  if (pathway.timeEarliestDate) {
    const blockedBy = barriersOn(
      request,
      pathway.id as AuFullPathId,
      pathway.timeEarliestDate,
    );
    dates.push({
      type: 'timeOnly',
      date: pathway.timeEarliestDate,
      label: say('country.timeDate', locale),
      writeBack: !blockedBy.length,
      blockedBy,
    });
  }
  return dates;
}

function pathwayView(
  pathway: CountryPathway,
  request: AuFullRequest,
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
    dates: datesOf(pathway, request, locale),
    checks: pathway.checks.map(checkView),
    ...(pathway.decidedBy && { decidedBy: pathway.decidedBy }),
  };
}

function run(draft: AustraliaDraft, locale: Locale): MachineResult {
  const request = australiaRequest(draft, locale);
  const result = presentAustraliaResult(evaluateAustraliaFull(request));
  return {
    policyAsOf: result.policyAsOf,
    columns: result.columns.map((column) => ({
      id: column.id,
      title: column.title,
      ruleSet: ruleSetView(
        australiaRuleSets.find(({ id }) => id === column.id)!,
      ),
      pathways: column.pathways.map((pathway) =>
        pathwayView(pathway, request, locale),
      ),
    })),
    resultNotes: [say('au.result.timing', locale)],
    ...(result.renewedCards && { renewedCards: result.renewedCards }),
  };
}

// ---------- Questions ----------

type Answers = Record<string, unknown>;
type Value = Extract<EditAction, { type: 'set' }>['value'];

// What each question does with an edit. A handler returns undefined for a
// value it cannot take, which leaves the draft unchanged.
interface Handlers {
  set?(value: Value): AustraliaDraft | undefined;
  add?(): AustraliaDraft;
  remove?(): AustraliaDraft;
  none?(none: boolean): AustraliaDraft | undefined;
  switchTo?(option: string | null): AustraliaDraft | undefined;
}

interface Context {
  draft: AustraliaDraft;
  locale: Locale;
  /** Translation keys by question id. */
  errors: Record<string, string>;
  handlers?: Map<string, Handlers>;
}

type Write = (value: unknown) => AustraliaDraft;

const blank = (value: Value) => value === null || value === '';
const option = (value: string, label: string): Option => ({ value, label });
const edited = (draft: AustraliaDraft): AustraliaDraft => ({
  ...draft,
  completed: false,
});

// Blank answers are removed so the engine reads them as unanswered.
function withAnswer(record: Answers, name: string, value: unknown) {
  const next = { ...record, [name]: value };
  if (value === undefined) delete next[name];
  return next;
}

// The draft's own answers are its top-level keys.
const asDraft = (answers: Answers) => answers as unknown as AustraliaDraft;

// Write a field of the record at a path; empty records are dropped.
function writeAt(
  draft: AustraliaDraft,
  record: string[],
  name: string,
  value: unknown,
) {
  const next = withAnswer(answersAt(draft, record) ?? {}, name, value);
  return edited(
    record.length ? withAnswersAt(draft, record, next) : asDraft(next),
  );
}

// A typed number: blank clears it, anything else must be a finite number.
function readNumber(value: Value, blankValue: null | undefined) {
  if (blank(value) || (typeof value === 'string' && !value.trim()))
    return { value: blankValue };
  const number = typeof value === 'string' ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number)
    ? { value: number }
    : undefined;
}

const stateOf = (value: unknown): AnswerState =>
  value === undefined || value === null || value === ''
    ? 'unanswered'
    : 'answered';
// A container is answered when a question it shows is.
const shownState = (children: Question[]): AnswerState =>
  children.some((child) => child.state !== 'unanswered')
    ? 'answered'
    : 'unanswered';
const listState = (value: unknown): AnswerState =>
  !Array.isArray(value) ? 'unanswered' : value.length ? 'answered' : 'none';

function handle(ctx: Context, id: string, handlers: Handlers) {
  ctx.handlers?.set(id, handlers);
}

function base(
  ctx: Context,
  id: string,
  label: string,
  required?: boolean,
  hint?: string,
) {
  const error = ctx.errors[id];
  return {
    id,
    label,
    required: !!required,
    ...(hint && { hint }),
    ...(error && { error: say(error, ctx.locale) }),
  };
}

const literalLabels = {
  none: 'au.form.noneOption',
  never: 'au.form.neverOption',
  ongoing: 'au.form.ongoingOption',
};
const scoreParts = ['listening', 'reading', 'writing', 'speaking'];

function recordQuestions(
  ctx: Context,
  fields: AustraliaField[],
  record: Answers,
  prefix: string,
  path: string[],
  write: (next: Answers) => AustraliaDraft,
  edit = withAnswer,
): Question[] {
  return fields
    .filter((field) =>
      australiaFieldShown(ctx.draft.scope, [...path, field.name]),
    )
    .flatMap((field) =>
      fieldQuestions(
        ctx,
        field,
        record[field.name],
        `${prefix}-${field.name}`,
        [...path, field.name],
        (value) => write(edit(record, field.name, value)),
      ),
    );
}

function fieldQuestions(
  ctx: Context,
  field: AustraliaField,
  value: unknown,
  id: string,
  path: string[],
  write: Write,
): Question[] {
  const text = (key: string) => say(key, ctx.locale);
  const label = withAustraliaPolicy(
    text(`au.field.${field.label}`),
    ctx.locale,
  );
  let hint =
    field.hint &&
    withAustraliaPolicy(text(`au.form.${field.hint}`), ctx.locale);
  if (field.type === 'choice' && field.hintDate)
    hint = hint?.replace('{lodgementDate}', field.hintDate);
  const question = base(ctx, id, label, field.required, hint);
  const named = (item: AuOption, { labels, points }: OptionTexts) =>
    option(
      item,
      text(`au.option.${labels?.[item] ?? item}`) +
        (points?.[item]
          ? text('au.form.optionPoints').replace('{points}', `${points[item]}`)
          : ''),
    );
  switch (field.type) {
    case 'boolean': {
      const shown = value === true ? 'yes' : value === false ? 'no' : undefined;
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : next === 'yes' || next === 'no'
              ? write(next === 'yes')
              : undefined,
      });
      return [
        {
          ...question,
          type: 'boolean',
          options: [
            option('yes', text('au.form.yes')),
            option('no', text('au.form.no')),
          ],
          ...(shown && { value: shown }),
          state: stateOf(shown),
        },
      ];
    }
    case 'choice': {
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : field.options.some((item) => item === next)
              ? write(next)
              : undefined,
      });
      // A dated answer for another lodgement shows as unanswered.
      const shown =
        field.displayValue ?? (typeof value === 'string' ? value : undefined);
      return [
        {
          ...question,
          type: 'choice',
          options: field.options.map((item) => named(item, field)),
          ...(shown && { value: shown }),
          state: stateOf(shown),
        },
      ];
    }
    case 'pathway':
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : AU_FULL_PATHWAYS.some((item) => item === next)
              ? write(next)
              : undefined,
      });
      return [
        {
          ...question,
          type: 'choice',
          // Blank assesses every pathway.
          options: [
            option('', text('au.form.allPathways')),
            ...AU_FULL_PATHWAYS.map((item) =>
              option(item, text(`au.pathway.${item}`)),
            ),
          ],
          ...(typeof value === 'string' && value && { value }),
          state: stateOf(value),
        },
      ];
    case 'date':
    case 'null-date':
    case 'status-date': {
      // A null date confirms there is no such record; a status date can be
      // one of its literals instead.
      const alternatives =
        field.type === 'null-date'
          ? [option('none', text('au.form.nullDateConfirmed'))]
          : field.type === 'status-date'
            ? field.literals.map((item) =>
                option(item, text(literalLabels[item])),
              )
            : undefined;
      const shown =
        value === null && field.type === 'null-date'
          ? 'none'
          : typeof value === 'string' && value
            ? value
            : undefined;
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : typeof next !== 'string'
              ? undefined
              : alternatives?.some((item) => item.value === next)
                ? write(field.type === 'null-date' ? null : next)
                : write(next.trim() || undefined),
      });
      return [
        {
          ...question,
          type: 'date',
          max: MAX_DATE,
          ...(alternatives && { alternatives }),
          ...(shown && { value: shown }),
          state: stateOf(shown),
        },
      ];
    }
    case 'number':
    case 'integer':
      handle(ctx, id, {
        set: (next) => {
          const read = readNumber(next, undefined);
          return read && write(read.value);
        },
      });
      return [
        {
          ...question,
          type: 'number',
          integer: field.type === 'integer',
          min: 0,
          ...(typeof value === 'number' && { value }),
          state: stateOf(value),
        },
      ];
    case 'scores': {
      // Engine order: listening, reading, writing, speaking.
      const items = Array.isArray(value)
        ? (value as (number | null)[])
        : Array<number | null>(scoreParts.length).fill(null);
      const children = scoreParts.map((part, index): Question => {
        const itemId = `${id}-${index}`;
        const item = items[index];
        handle(ctx, itemId, {
          set: (next) => {
            const read = readNumber(next, null);
            if (!read) return undefined;
            const updated = items.map((old, other) =>
              other === index ? read.value : old,
            );
            return write(
              updated.every((entry) => entry === null) ? undefined : updated,
            );
          },
        });
        return {
          ...base(ctx, itemId, text(`au.field.${part}`)),
          type: 'number',
          integer: false,
          min: 0,
          ...(typeof item === 'number' && { value: item }),
          state: stateOf(item),
        };
      });
      return [
        { ...question, type: 'set', children, state: shownState(children) },
      ];
    }
    case 'year-list': {
      // A cleared row stays blank until the user types a year or removes it.
      const years = Array.isArray(value) ? (value as (number | null)[]) : [];
      handle(ctx, id, {
        add: () => write([...years, null]),
        none: (none) =>
          years.length ? undefined : write(none ? [] : undefined),
      });
      const rows = years.map((year, index): Question => {
        const rowId = `${id}-${index}`;
        handle(ctx, rowId, {
          // Removing the last row leaves the list unanswered.
          remove: () =>
            write(
              years.length === 1
                ? undefined
                : years.filter((_, other) => other !== index),
            ),
          set: (next) => {
            const read = readNumber(next, null);
            return (
              read &&
              write(
                years.map((old, other) => (other === index ? read.value : old)),
              )
            );
          },
        });
        return {
          ...base(ctx, rowId, `${label} ${index + 1}`),
          type: 'number',
          integer: true,
          min: 1900,
          max: 2100,
          ...(typeof year === 'number' && { value: year }),
          state: stateOf(year),
        };
      });
      return [
        {
          ...question,
          type: 'list',
          rows,
          canConfirmNone: true,
          state: listState(value),
        },
      ];
    }
    case 'group': {
      const record = isRecord(value) ? value : {};
      const children = recordQuestions(
        ctx,
        field.fields,
        record,
        id,
        path,
        (next) => write(Object.keys(next).length ? next : undefined),
      );
      const groupHint = [
        hint,
        field.fields.some((child) => child.required) &&
          text('au.form.optionalGroup'),
      ]
        .filter(Boolean)
        .join(' ');
      return [
        {
          ...question,
          ...(groupHint && { hint: groupHint }),
          type: 'group',
          children,
          state: shownState(children),
        },
      ];
    }
    case 'union-group': {
      const literal = field.literals.find((item) => item === value);
      const details = isRecord(value);
      handle(ctx, id, {
        switchTo: (next) =>
          next === null || next === ''
            ? write(undefined)
            : next === 'details'
              ? // Choosing details again keeps the details entered.
                details
                ? ctx.draft
                : write({})
              : field.literals.some((item) => item === next)
                ? write(next)
                : undefined,
      });
      const shown = literal ?? (details ? 'details' : undefined);
      return [
        {
          ...question,
          type: 'group',
          options: [...field.literals, 'details' as const].map((item) =>
            named(item, field),
          ),
          ...(shown && { value: shown }),
          // Details left blank are still details.
          children: details
            ? recordQuestions(ctx, field.fields, value, id, path, write)
            : [],
          state: stateOf(shown),
        },
      ];
    }
    case 'list': {
      const rows = (Array.isArray(value) ? value : []) as unknown[];
      const replace = (index: number, row: unknown) =>
        write(rows.map((old, other) => (other === index ? row : old)));
      handle(ctx, id, {
        // A new visa starts as the most common sponsored visa.
        add: () =>
          write([...rows, field.name === 'visas' ? { subclass: '482' } : {}]),
        none: (none) =>
          rows.length ? undefined : write(none ? [] : undefined),
      });
      const children = rows.map((row, index): Question => {
        const rowId = `${id}-${index}`;
        const record = isRecord(row) ? row : {};
        handle(ctx, rowId, {
          // Removing the last row leaves the list unanswered.
          remove: () =>
            write(
              rows.length === 1
                ? undefined
                : rows.filter((_, other) => other !== index),
            ),
        });
        const children = recordQuestions(
          ctx,
          field.rowFields?.(record) ?? field.fields,
          record,
          rowId,
          path,
          (next) => replace(index, next),
          field.editRow
            ? (old, name, answer) =>
                field.editRow!(old, name, answer) as Answers
            : withAnswer,
        );
        return {
          ...base(ctx, rowId, `${label} ${index + 1}`),
          type: 'group',
          children,
          state: shownState(children),
        };
      });
      return [
        {
          ...question,
          type: 'list',
          rows: children,
          canConfirmNone: true,
          state: listState(value),
        },
      ];
    }
  }
}

// Questions of a record placed in a section; [] is the draft itself.
function placed(
  ctx: Context,
  fields: AustraliaField[],
  record: string[],
  prefix = ['au', ...record].join('-'),
) {
  return recordQuestions(
    ctx,
    fields,
    answersAt(ctx.draft, record) ?? {},
    prefix,
    record,
    (next) =>
      edited(
        record.length ? withAnswersAt(ctx.draft, record, next) : asDraft(next),
      ),
  );
}

// The s22(2) question follows the first arrival date it can replace.
const firstArrivalEnd =
  step0Fields.findIndex((field) => field.name === 'firstArrival') + 1;

function basicsQuestions(ctx: Context): Question[] {
  const { draft } = ctx;
  const text = (key: string) => say(key, ctx.locale);
  handle(ctx, 'au-simulationDate', {
    set: (next) =>
      next === null || typeof next === 'string'
        ? edited({ ...draft, simulationDate: next?.trim() ?? '' })
        : undefined,
  });
  const citizenship = assessesCitizenship(draft);
  const fields = australiaStep0Fields(draft)
    .slice(1)
    // A scoped draft assesses its own pathways.
    .filter((field) => field.name !== 'pathway' || !draft.scope)
    .map((field) =>
      // Other pathways need the arrival date when trips are entered.
      field.name === 'firstArrival' && !citizenship
        ? { ...field, hint: undefined }
        : field,
    );
  const split = firstArrivalEnd - 1 - (draft.scope ? 1 : 0);
  const questions: Question[] = [
    {
      ...base(
        ctx,
        'au-simulationDate',
        text('au.field.simulationDate'),
        true,
        text('au.form.simulationDateHint'),
      ),
      type: 'date',
      max: MAX_DATE,
      ...(draft.simulationDate && { value: draft.simulationDate }),
      state: stateOf(draft.simulationDate),
    },
    ...placed(ctx, fields.slice(0, split), []),
    ...(citizenship
      ? placed(ctx, citizenshipExemptionFields, ['citizenship'])
      : []),
    ...placed(ctx, fields.slice(split), []),
  ];
  // A comparison assumption stays visible and can be withdrawn.
  if (draft.noTrips !== undefined) {
    handle(ctx, 'au-noTrips', {
      set: (next) =>
        next === null
          ? writeAt(draft, [], 'noTrips', undefined)
          : Array.isArray(next) && next.every((item) => item === 'yes')
            ? edited({ ...draft, noTrips: next.length > 0 })
            : undefined,
    });
    questions.push({
      ...base(ctx, 'au-noTrips', text('au.whatif.noTrips')),
      type: 'multiChoice',
      options: [option('yes', text('au.form.noTripsAssumed'))],
      value: draft.noTrips ? ['yes'] : [],
      state: 'answered',
    });
  }
  return questions;
}

// The nomination list: one record per stream named, or confirmed empty.
function nominationsQuestions(ctx: Context): Question[] {
  const { draft } = ctx;
  const text = (key: string) => say(key, ctx.locale);
  const id = 'au-employer-nominations';
  const nominations = answersAt(draft, ['employer', 'nominations']);
  const streams = nominationStreams.filter((stream) =>
    australiaFieldShown(draft.scope, ['employer', 'nominations', stream]),
  );
  if (!streams.length) return [];
  const listed = !!nominations && Object.keys(nominations).length > 0;
  handle(ctx, id, {
    none: (none) =>
      listed
        ? undefined
        : writeAt(draft, ['employer'], 'nominations', none ? {} : undefined),
  });
  const children = streams.map((stream): Question => {
    const streamId = `${id}-${stream}`;
    const children = placed(
      ctx,
      nominationFields,
      ['employer', 'nominations', stream],
      streamId,
    );
    return {
      ...base(
        ctx,
        streamId,
        text(
          stream === 'AU-186-TRT'
            ? 'au.section.employerTrt'
            : 'au.section.employerDe',
        ),
      ),
      type: 'group',
      children,
      state: shownState(children),
    };
  });
  return [
    {
      ...base(ctx, id, text('au.field.nominations')),
      type: 'group',
      children,
      canConfirmNone: true,
      state: !nominations ? 'unanswered' : listed ? 'answered' : 'none',
    },
  ];
}

interface Part {
  record: string[];
  /** Every field, for which sections a scoped draft shows. */
  fields: AustraliaField[];
  /** The fields this draft shows, when some depend on other answers. */
  shown?: (draft: AustraliaDraft) => AustraliaField[];
  /** Question id prefix, when it is not the record's. */
  prefix?: string;
}

interface SectionSpec {
  id: string;
  /** The `au.section.<id>` heading. */
  titled: boolean;
  hint?: string;
  parts: Part[];
  questions?: (ctx: Context) => Question[];
}

const sectionSpecs: Record<number, SectionSpec[]> = {
  0: [
    {
      id: 'basics',
      titled: false,
      parts: [
        { record: [], fields: step0Fields },
        { record: ['citizenship'], fields: citizenshipExemptionFields },
      ],
      questions: basicsQuestions,
    },
  ],
  1: [
    {
      id: 'english',
      titled: true,
      parts: [
        { record: ['english'], fields: englishFields },
        { record: [], fields: [secondInstalmentField] },
      ],
    },
    {
      id: 'fees',
      titled: true,
      parts: [
        {
          record: ['fees'],
          fields: feeFields,
          shown: australiaVisibleFeeFields,
        },
      ],
    },
  ],
  2: [
    {
      id: 'employerCommon',
      titled: true,
      parts: [{ record: ['employer'], fields: employerCommonFields }],
    },
    {
      id: 'nominations',
      titled: false,
      hint: 'au.form.nominationsHint',
      parts: nominationStreams.map((stream) => ({
        record: ['employer', 'nominations', stream],
        fields: nominationFields,
      })),
      questions: nominationsQuestions,
    },
  ],
  3: [
    {
      id: 'skills',
      titled: true,
      parts: [
        {
          record: ['skills'],
          fields: skillsFields,
          shown: australiaSkillsFields,
        },
      ],
    },
    {
      id: 'innovation',
      titled: true,
      parts: [{ record: ['innovation'], fields: innovationFields }],
    },
  ],
  4: [
    {
      id: 'regional',
      titled: true,
      parts: [{ record: ['regional'], fields: regionalFields }],
    },
  ],
  5: [
    {
      id: 'partner',
      titled: true,
      parts: [
        { record: [], fields: [partnerApplicationField] },
        // The 820 history: the same visa records, read for the original
        // combined lodgement.
        {
          record: [],
          fields: [],
          shown: australiaHistoricalPartnerVisaFields,
          prefix: 'au-partnerHistory',
        },
        { record: ['partner'], fields: partnerFields },
        {
          record: ['fees'],
          fields: [],
          shown: australiaPartnerFeeFields,
        },
      ],
    },
    {
      id: 'rrv',
      titled: true,
      parts: [{ record: ['rrv'], fields: rrvFields }],
    },
  ],
  6: [
    {
      id: 'citizenship',
      titled: true,
      parts: [{ record: ['citizenship'], fields: citizenshipFields }],
    },
    {
      id: 'publicInterest',
      titled: true,
      parts: [{ record: ['publicInterest'], fields: publicInterestFields }],
    },
  ],
};

// A scoped draft shows a section when its pathways read one of its answers.
const sectionShown = (draft: AustraliaDraft, spec: SectionSpec) =>
  spec.parts.some(({ record, fields }) =>
    fields.some((field) =>
      australiaFieldShown(draft.scope, [...record, field.name]),
    ),
  );

function stepSections(draft: AustraliaDraft, stepNumber: number) {
  if (!australiaSteps(draft).some(({ step }) => step === stepNumber)) return [];
  return sectionSpecs[stepNumber].filter((spec) => sectionShown(draft, spec));
}

function sectionView(spec: SectionSpec, locale: Locale): SectionView {
  return {
    id: spec.id,
    ...(spec.titled && { title: say(`au.section.${spec.id}`, locale) }),
    ...(spec.hint && { hint: say(spec.hint, locale) }),
    collapsible: false,
  };
}

function sectionQuestions(ctx: Context, spec: SectionSpec) {
  if (spec.questions) return spec.questions(ctx);
  return spec.parts.flatMap(({ record, fields, shown, prefix }) =>
    placed(ctx, shown?.(ctx.draft) ?? fields, record, prefix),
  );
}

function getQuestions(
  draft: AustraliaDraft,
  step: number,
  locale: Locale,
): QuestionSection[] {
  const sections = stepSections(draft, step);
  if (!sections.length) return [];
  const ctx: Context = {
    draft,
    locale,
    errors: checkAustraliaStep(draft, step, true),
  };
  return sections.map((spec) => ({
    ...sectionView(spec, locale),
    questions: sectionQuestions(ctx, spec),
  }));
}

function applyEdit(draft: AustraliaDraft, action: EditAction): AustraliaDraft {
  const handlers = new Map<string, Handlers>();
  const ctx: Context = { draft, locale: 'en', errors: {}, handlers };
  for (const { step } of australiaSteps(draft))
    for (const spec of stepSections(draft, step)) sectionQuestions(ctx, spec);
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

const sequence = (draft: AustraliaDraft) =>
  australiaSteps(draft).map(({ step }) => step);

const visibleErrors = (draft: AustraliaDraft, step: number) =>
  sequence(draft).includes(step) ? checkAustraliaStep(draft, step, true) : {};

const localized = (errors: Record<string, string>, locale: Locale) =>
  Object.fromEntries(
    Object.entries(errors).map(([id, key]) => [id, say(key, locale)]),
  );

export const australiaMachine: QuestionnaireMachine<
  AustraliaDraft,
  AuFullPathId
> = {
  country: 'au',
  version: AUSTRALIA_DRAFT_VERSION,
  scopes: (locale) =>
    AU_FULL_PATHWAYS.map((id) => ({
      id,
      label: say(`au.pathway.${id}`, locale),
    })),
  createDraft: ({ today, scope }) => createAustraliaDraft(today, scope),
  steps: (draft, locale) =>
    australiaSteps(draft).map(({ step, title }) => ({
      step,
      title: say(title, locale),
      hint: say('au.form.optional', locale),
      sections: stepSections(draft, step).map((spec) =>
        sectionView(spec, locale),
      ),
    })),
  resume: (draft) => {
    const steps = sequence(draft);
    return draft.completed || !steps.includes(draft.step)
      ? { ...draft, step: steps[0] }
      : draft;
  },
  advance: (draft, locale) => {
    const next = advanceSteps(sequence(draft), draft.step, (step) =>
      visibleErrors(draft, step),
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
    localized(visibleErrors(draft, step), locale),
  activeAnswers: (draft) => {
    const answers: Partial<AustraliaDraft> = activeAustraliaAnswers(draft);
    delete answers.version;
    delete answers.step;
    delete answers.completed;
    return sortedKeys(answers);
  },
  run,
  encodeStoredDraft: (draft) => ({ country: 'au', draft }),
  decodeStoredDraft: (value, today) =>
    isRecord(value) && value.country === 'au'
      ? restoreAustraliaDraft(value.draft, today)
      : { status: 'unreadable', dropped: [] },
};
