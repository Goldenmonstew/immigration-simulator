// Canada's questionnaire machine (contract in ./machine.ts). The step and
// field tables are in canada-fields.ts and the draft rules in canada-draft.ts;
// this module turns them into questions, writes edits back and presents the
// result. It imports only Canada's engine, parameters and dictionary.
import type {
  CountryCheck,
  CountryPathway,
  CountryResult,
  Locale,
} from '@uk-immigration/engine';
import {
  evaluateCanadaFull,
  type CaFullCheck,
  type CaFullPathwayId,
  type CaFullResult,
} from '@uk-immigration/engine/canada';
import type { SourceRef } from '@uk-immigration/policy-data';
import { en as caEn, zhCN as caZh } from '../i18n/countries/canada';
import { machineEn, machineZh } from '../i18n/machine';
import {
  activeCanadaAnswers,
  answersAt,
  CANADA_DRAFT_VERSION,
  canadaGoalList,
  canadaRequest,
  canadaStepErrors,
  createCanadaDraft,
  isRecord,
  restoreCanadaDraft,
  sectionId,
  taxAnswers,
  withAnswersAt,
  type CanadaDraft,
} from './canada-draft';
import {
  canadaGoals,
  canadaStepsFor,
  equitySharePercent,
  fieldText,
  initialPrGoals,
  residenceGoals,
  taxYearRange,
  visibleSections,
  type CanadaField,
  type CanadaSection,
  type CanadaSectionTitle,
} from './canada-fields';
import { canadaRuleSets } from './canada-rule-sets';
import { MAX_DATE } from './dates';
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

const dictionaries = {
  'zh-CN': { ...caZh, ...machineZh },
  en: { ...caEn, ...machineEn },
};
type Key = keyof (typeof dictionaries)['zh-CN'];
const say = (key: string, locale: Locale) => dictionaries[locale][key as Key];

// ---------- Results ----------

const datedGoals = ['CA-RESIDENCY', 'CA-CITIZENSHIP'];
const timeChecks = ['CA-R03', 'CA-R08'];
const fees = ['CA-R27', 'CA-R28', 'CA-R54', 'CA-R70', 'CA-R80'];

// Only requirements and the two day counts are gaps. Fees are a budget, the
// oath follows approval unless a grant date is assessed, and arranged
// employment is one of several bases. Other guidance (the day-count
// baseline, PR card and travel document) is information.
function checkKind(check: CaFullCheck): CountryCheck['kind'] {
  if (timeChecks.includes(check.id)) return 'time';
  if (!check.advisory) return 'requirement';
  if (fees.includes(check.id)) return 'budget';
  if (check.id === 'CA-R16') return 'afterApproval';
  if (check.id === 'CA-R37') return 'alternative';
  return 'information';
}

// The engine assesses every route; the page shows the routes the user chose.
// The town game shows its own assessment through the same function.
export function presentCanadaResult(
  result: CaFullResult,
  goals: readonly string[],
): CountryResult {
  return {
    ...result,
    columns: result.columns.map((column) => ({
      ...column,
      pathways: column.pathways
        .filter((pathway) => goals.includes(pathway.id))
        .map((pathway) => {
          const settled =
            pathway.status === 'MET' || pathway.status === 'NOT_APPLICABLE';
          const dated = datedGoals.includes(pathway.id);
          // The time row reports the day-count requirement (CA-R03, CA-R08),
          // which counts credited and excluded periods, not the ordinary
          // baseline. It projects a date only for a day still ahead.
          const check =
            !settled && dated
              ? pathway.checks.find((item) => timeChecks.includes(item.id))
              : undefined;
          const time = check && {
            status: check.earliestDate ? ('FUTURE' as const) : check.status,
            earliestDate: check.earliestDate,
          };
          // Shown when other requirements change the outcome; an unknown day
          // count is already listed as a gap.
          const timeDiffers =
            time &&
            time.status !== 'UNKNOWN' &&
            (time.status !== pathway.status ||
              time.earliestDate !== pathway.earliestDate);
          return {
            ...pathway,
            ...(timeDiffers && {
              timeStatus: time.status,
              timeEarliestDate: time.earliestDate,
            }),
            // Only residence and citizenship project a date; a settled route
            // has none. Null marks that no date applies, so no date row shows.
            ...((settled || !dated) && {
              travelDate: null,
            }),
            checks: pathway.checks.map((check) => ({
              ...check,
              kind: checkKind(check),
            })),
          };
        }),
    })),
  };
}

export const canadaResult = (draft: CanadaDraft, locale: Locale) =>
  presentCanadaResult(
    evaluateCanadaFull(canadaRequest(draft, locale)),
    draft.goals,
  );

// The residency obligation's date is when it is met, not an application
// date. Citizenship checks every requirement on that signing day, so it
// keeps the shared earliest application date.
export const canadaEarliestLabel = {
  'CA-RESIDENCY': 'ca.result.earliest',
} as const;

// What each dated route's dates mean. The residency obligation is kept, not
// applied for, so its dates are shown and never written back.
const dateTypes: Partial<
  Record<CaFullPathwayId, { earliest: DateType; time: DateType }>
> = {
  'CA-CITIZENSHIP': { earliest: 'filing', time: 'timeOnly' },
  'CA-RESIDENCY': { earliest: 'obligationMet', time: 'obligationMet' },
};

// Structural barriers to a citizenship grant: PR status (Citizenship Act
// s.5(1)(c), SRC-074) and the prohibitions in s.22 (SRC-260). Signatures,
// fees, documents, language, the test and tax filing are preparation and do
// not stop a date being written back.
const citizenshipBlockers = ['CA-R07', 'CA-R12', 'CA-R13', 'CA-R14'];

const shortCircuitSources: Record<string, SourceRef[]> = {
  CANADIAN_CITIZENSHIP_STATUS: [
    { srcId: 'SRC-260', locator: 'Citizenship Act s.3' },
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

function datesOf(
  pathway: CountryPathway,
  draft: CanadaDraft,
  locale: Locale,
): DateView[] {
  const types = dateTypes[pathway.id as CaFullPathwayId];
  if (!types) return [];
  const dates: DateView[] = [];
  if (pathway.earliestDate && pathway.travelDate !== null)
    dates.push({
      type: types.earliest,
      date: pathway.earliestDate,
      label: say(
        canadaEarliestLabel[pathway.id as keyof typeof canadaEarliestLabel] ??
          'result.earliest',
        locale,
      ),
      // A filing date is one on which every assessed condition is met.
      writeBack: types.earliest === 'filing',
      blockedBy: [],
    });
  if (pathway.timeEarliestDate) {
    const blockedBy =
      types.time === 'timeOnly'
        ? citizenshipBlockersOn(draft, locale, pathway.timeEarliestDate)
        : [];
    dates.push({
      type: types.time,
      date: pathway.timeEarliestDate,
      label: say('country.timeDate', locale),
      writeBack: types.time === 'timeOnly' && !blockedBy.length,
      blockedBy,
    });
  }
  return dates;
}

// The barriers on a signing date: the citizenship checks for that day.
function citizenshipBlockersOn(
  draft: CanadaDraft,
  locale: Locale,
  date: string,
) {
  const request = canadaRequest(draft, locale);
  const signed = evaluateCanadaFull({
    ...request,
    residence: { ...request.residence, signingDate: date },
  });
  const pathway = signed.columns[0]?.pathways.find(
    ({ id }) => id === 'CA-CITIZENSHIP',
  );
  return (pathway?.checks ?? [])
    .filter(
      (check) =>
        citizenshipBlockers.includes(check.id) && check.status === 'NOT_MET',
    )
    .map(({ id }) => id);
}

function pathwayView(
  pathway: CountryPathway,
  draft: CanadaDraft,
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
    dates: datesOf(pathway, draft, locale),
    checks: pathway.checks.map(checkView),
    ...(pathway.decidedBy && { decidedBy: pathway.decidedBy }),
  };
}

function run(draft: CanadaDraft, locale: Locale): MachineResult {
  const result = canadaResult(draft, locale);
  const short = result.shortCircuit;
  return {
    policyAsOf: result.policyAsOf,
    ...(short && {
      shortCircuit: {
        ...short,
        sources: (shortCircuitSources[short.reason] ?? []).map((source) =>
          sourceView(source),
        ),
      },
    }),
    columns: result.columns.map((column) => ({
      id: column.id,
      title: column.title,
      ruleSet: ruleSetView(canadaRuleSets.find(({ id }) => id === column.id)!),
      pathways: column.pathways.map((pathway) =>
        pathwayView(pathway, draft, locale),
      ),
    })),
    resultNotes: [],
  };
}

// ---------- Questions ----------

type Answers = Record<string, unknown>;
type Value = Extract<EditAction, { type: 'set' }>['value'];

// What each question does with an edit. A handler returns undefined for a
// value it cannot take, which leaves the draft unchanged.
interface Handlers {
  set?(value: Value): CanadaDraft | undefined;
  add?(): CanadaDraft;
  remove?(): CanadaDraft;
  none?(none: boolean): CanadaDraft | undefined;
  switchTo?(option: string | null): CanadaDraft | undefined;
}

interface Context {
  draft: CanadaDraft;
  locale: Locale;
  errors: Record<string, string>;
  handlers?: Map<string, Handlers>;
}

type Write = (value: unknown) => CanadaDraft;

const blank = (value: Value) => value === null || value === '';
const option = (value: string, label: string, group?: string): Option => ({
  value,
  label,
  ...(group && { group }),
});
const edited = (draft: CanadaDraft, patch: Partial<CanadaDraft>) => ({
  ...draft,
  ...patch,
  completed: false,
});

// Blank answers are removed so the engine reads them as unanswered.
function withAnswer(record: Answers, name: string, value: unknown) {
  const next = { ...record, [name]: value };
  if (value === undefined) delete next[name];
  return Object.keys(next).length ? next : undefined;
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
  value === undefined || value === '' ? 'unanswered' : 'answered';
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

function base(ctx: Context, id: string, label: string, required?: boolean) {
  const error = ctx.errors[id];
  return {
    id,
    label,
    required: !!required,
    ...(error && { error: say(error, ctx.locale) }),
  };
}

function recordQuestions(
  ctx: Context,
  fields: CanadaField[],
  record: Answers | undefined,
  id: string,
  write: (next: Answers | undefined) => CanadaDraft,
): Question[] {
  const values = record ?? {};
  return fields
    .filter((field) => !field.shownWhen || field.shownWhen(values))
    .flatMap((field) =>
      fieldQuestions(
        ctx,
        field,
        values[field.name],
        `${id}-${field.name}`,
        (value) => write(withAnswer(values, field.name, value)),
      ),
    );
}

function rowsOf<T>(value: unknown) {
  return (Array.isArray(value) ? value : []) as T[];
}

function fieldQuestions(
  ctx: Context,
  field: CanadaField,
  value: unknown,
  id: string,
  write: Write,
  shownLabel?: string,
): Question[] {
  const text = (key: string) => say(key, ctx.locale);
  const label = shownLabel ?? fieldText(text(`ca.field.${field.label}`));
  const question = base(ctx, id, label, field.required);
  switch (field.type) {
    case 'boolean': {
      const shown =
        value === true
          ? 'yes'
          : value === false
            ? 'no'
            : value === 'not-required'
              ? 'not-required'
              : undefined;
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : next === 'yes' || next === 'no'
              ? write(next === 'yes')
              : next === 'not-required' && field.notRequired
                ? write(next)
                : undefined,
      });
      return [
        {
          ...question,
          type: 'boolean',
          options: [
            option('yes', text('form.yes')),
            option('no', text('form.no')),
            ...(field.notRequired
              ? [
                  option(
                    'not-required',
                    text(`ca.option.${field.label}.not-required`),
                  ),
                ]
              : []),
          ],
          ...(shown && { value: shown }),
          state: stateOf(shown),
        },
      ];
    }
    case 'choice':
    case 'extension': {
      const until = field.type === 'extension' && isRecord(value);
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : field.type === 'extension' && next === 'until'
              ? until
                ? ctx.draft
                : write({ until: '' })
              : typeof next === 'string' && field.options.includes(next)
                ? write(next)
                : undefined,
      });
      const shown = until ? 'until' : (value as string | undefined);
      const questions: Question[] = [
        {
          ...question,
          type: 'choice',
          options: field.options.map((item) =>
            option(item, text(`ca.option.${field.set}.${item}`)),
          ),
          ...(shown && { value: shown }),
          state: stateOf(shown),
        },
      ];
      if (until) {
        const date = (value as { until: string }).until;
        handle(ctx, `${id}-until`, {
          set: (next) =>
            next === null || typeof next === 'string'
              ? write({ until: next?.trim() ?? '' })
              : undefined,
        });
        questions.push({
          ...base(ctx, `${id}-until`, text('ca.field.extensionUntil'), true),
          type: 'date',
          max: MAX_DATE,
          ...(date && { value: date }),
          state: stateOf(date),
        });
      }
      return questions;
    }
    case 'date':
    case 'text':
      // Codes and timestamps are compared exactly.
      handle(ctx, id, {
        set: (next) =>
          next === null
            ? write(undefined)
            : typeof next === 'string'
              ? write(next.trim() || undefined)
              : undefined,
      });
      return [
        {
          ...question,
          ...(field.type === 'date'
            ? { type: 'date' as const, max: MAX_DATE }
            : { type: 'text' as const }),
          ...(typeof value === 'string' && value && { value }),
          state: stateOf(value),
        },
      ];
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
          ...(field.hint && { hint: fieldText(text(field.hint)) }),
          integer: field.type === 'integer',
          min: 0,
          ...(field.max !== undefined && { max: field.max }),
          ...(typeof value === 'number' && { value }),
          state: stateOf(value),
        },
      ];
    case 'tuple': {
      const items = Array.isArray(value)
        ? (value as (number | null)[])
        : Array<number | null>(field.size).fill(null);
      const children = items.map((item, index): Question => {
        const itemId = `${id}-${index}`;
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
          ...base(
            ctx,
            itemId,
            field.size === 7
              ? text(`ca.form.weekday${index}`)
              : text('ca.form.score').replace('{n}', String(index + 1)),
          ),
          type: 'number',
          integer: false,
          min: 0,
          max: field.max,
          ...(item !== null && item !== undefined && { value: item }),
          state: stateOf(item ?? undefined),
        };
      });
      return [
        {
          ...question,
          type: 'set',
          hint: text('ca.form.tupleHint'),
          children,
          state: shownState(children),
        },
      ];
    }
    case 'taxYears': {
      const answers = isRecord(value) ? value : {};
      const children = taxYearRange(ctx.draft).map((year): Question => {
        const yearId = `${id}-${year}`;
        const answer = answers[year] as string | undefined;
        handle(ctx, yearId, {
          set: (next) =>
            blank(next) ||
            (typeof next === 'string' && taxAnswers.includes(next))
              ? write(
                  withAnswer(
                    answers,
                    String(year),
                    blank(next) ? undefined : next,
                  ),
                )
              : undefined,
        });
        return {
          ...base(
            ctx,
            yearId,
            text('ca.field.taxYears').replace('{year}', String(year)),
          ),
          type: 'choice',
          options: taxAnswers.map((item) =>
            option(item, text(`ca.option.taxAnswer.${item}`)),
          ),
          ...(answer && { value: answer }),
          state: stateOf(answer),
        };
      });
      return [
        {
          ...question,
          label: text('ca.section.taxYears'),
          type: 'set',
          children,
          state: shownState(children),
        },
      ];
    }
    case 'group': {
      const applies = value !== undefined && value !== false;
      const open = !field.allowFalse || applies;
      if (field.allowFalse)
        handle(ctx, id, {
          switchTo: (next) =>
            next === null || next === ''
              ? write(undefined)
              : next === 'no'
                ? write(false)
                : next === 'yes'
                  ? applies
                    ? ctx.draft
                    : write({})
                  : undefined,
        });
      // Clearing every detail of a group marked as applying keeps it applying.
      const children = open
        ? recordQuestions(
            ctx,
            field.fields,
            applies ? (value as Answers) : undefined,
            id,
            (next) => write(next ?? (field.allowFalse ? {} : undefined)),
          )
        : [];
      return [
        {
          ...question,
          type: 'group',
          ...(field.allowFalse && {
            options: [
              option('no', text('ca.form.notApplicable')),
              option('yes', text('ca.form.applies')),
            ],
            ...(value === false
              ? { value: 'no' }
              : applies
                ? { value: 'yes' }
                : {}),
          }),
          ...(open &&
            field.fields.some((child) => child.required) && {
              hint: text('ca.form.optionalGroup'),
            }),
          children,
          // Whether a group applies is itself an answer.
          state: !field.allowFalse
            ? shownState(children)
            : value === false
              ? 'none'
              : applies
                ? 'answered'
                : 'unanswered',
        },
      ];
    }
    case 'list':
    case 'dates': {
      const rows = rowsOf<unknown>(value);
      const replace = (index: number, row: unknown) =>
        write(rows.map((old, other) => (other === index ? row : old)));
      // Removing the last row leaves the list unanswered.
      const remove = (index: number) =>
        write(
          rows.length === 1
            ? undefined
            : rows.filter((_, other) => other !== index),
        );
      const fields = field.type === 'list' ? field.fields : undefined;
      // Some lists always have a row, so they offer no "no records".
      const confirmable = !(field.type === 'list' && field.nonEmpty);
      handle(ctx, id, {
        add: () => write([...rows, fields ? {} : '']),
        ...(confirmable && {
          none: (none: boolean) =>
            rows.length ? undefined : write(none ? [] : undefined),
        }),
      });
      const children = rows.map((row, index): Question => {
        const rowId = `${id}-${index}`;
        const rowLabel = `${label} ${index + 1}`;
        if (!fields) {
          handle(ctx, rowId, {
            remove: () => remove(index),
            set: (next) =>
              next === null || typeof next === 'string'
                ? replace(index, next?.trim() ?? '')
                : undefined,
          });
          return {
            ...base(ctx, rowId, rowLabel),
            type: 'date',
            max: MAX_DATE,
            ...(typeof row === 'string' && row && { value: row }),
            state: stateOf(row),
          };
        }
        handle(ctx, rowId, { remove: () => remove(index) });
        const children = recordQuestions(
          ctx,
          fields,
          isRecord(row) ? row : {},
          rowId,
          (next) => replace(index, next ?? {}),
        );
        return {
          ...base(ctx, rowId, rowLabel),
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
          canConfirmNone: confirmable,
          state: listState(value),
        },
      ];
    }
    case 'routes': {
      const answers = isRecord(value) ? value : {};
      return initialPrGoals
        .filter((goal) => ctx.draft.goals.includes(goal))
        .flatMap((route) => {
          const routeLabel = text(`ca.goal.${route}`);
          return fieldQuestions(
            ctx,
            field.field,
            answers[route],
            `${id}-${route}`,
            (next) => write(withAnswer(answers, route, next)),
            field.field.type === 'group'
              ? routeLabel
              : `${fieldText(text(`ca.field.${field.label}`))} · ${routeLabel}`,
          );
        });
    }
  }
}

// The scenario date and, unless the draft is scoped, the routes to check.
function startQuestions(ctx: Context): Question[] {
  const { draft, locale } = ctx;
  const text = (key: string) => say(key, locale);
  handle(ctx, 'ca-simulationDate', {
    set: (next) =>
      next === null || typeof next === 'string'
        ? edited(draft, { simulationDate: next?.trim() ?? '' })
        : undefined,
  });
  const questions: Question[] = [
    {
      ...base(ctx, 'ca-simulationDate', text('ca.field.simulationDate'), true),
      hint: text('ca.form.simulationDateHint'),
      type: 'date',
      max: MAX_DATE,
      ...(draft.simulationDate && { value: draft.simulationDate }),
      state: stateOf(draft.simulationDate),
    },
  ];
  if (draft.scope) return questions;
  handle(ctx, 'ca-goals', {
    set: (next) => {
      // Null clears the routes; an unknown route leaves them unchanged.
      const goals = next === null ? [] : canadaGoalList(next);
      return goals && edited(draft, { goals });
    },
  });
  questions.push({
    ...base(ctx, 'ca-goals', text('ca.form.goals'), true),
    type: 'multiChoice',
    options: [
      ...residenceGoals.map((goal) =>
        option(goal, text(`ca.goal.${goal}`), text('ca.form.goalsResidence')),
      ),
      ...initialPrGoals.map((goal) =>
        option(goal, text(`ca.goal.${goal}`), text('ca.form.goalsInitial')),
      ),
    ],
    value: draft.goals,
    state: draft.goals.length ? 'answered' : 'unanswered',
  });
  return questions;
}

const sectionHints: Partial<Record<CanadaSectionTitle, string>> = {
  trips: 'ca.form.tripsHint',
  temporaryPeriods: 'ca.form.periodsHint',
  citizenshipDays: 'ca.form.citizenshipDaysHint',
  taxYears: 'ca.form.taxYearsHint',
  investment: 'ca.form.equityShareHint',
};

function sectionView(
  section: CanadaSection,
  collapsible: boolean,
  locale: Locale,
): SectionView {
  const hint = sectionHints[section.id];
  return {
    id: section.id,
    title: say(`ca.section.${section.id}`, locale),
    ...(hint && {
      hint: fieldText(say(hint, locale)).replace(
        '{percent}',
        String(equitySharePercent),
      ),
    }),
    collapsible,
  };
}

function stepSections(
  draft: CanadaDraft,
  stepNumber: number,
  locale: Locale,
  ctx?: Context,
) {
  const step = canadaStepsFor(draft).find((item) => item.step === stepNumber);
  if (!step) return [];
  const sections = visibleSections(step, draft);
  // Later steps fold their sections when there are several.
  const collapsible = step.step !== 0 && sections.length > 1;
  return [
    ...(step.step === 0
      ? [
          {
            view: { id: 'scenario', collapsible: false } as SectionView,
            questions: () => (ctx ? startQuestions(ctx) : []),
          },
        ]
      : []),
    ...sections.map((section) => ({
      view: sectionView(section, collapsible, locale),
      questions: () =>
        ctx
          ? recordQuestions(
              ctx,
              section.fields,
              answersAt(draft.answers, section.path),
              sectionId(section.path),
              (next) =>
                edited(draft, {
                  answers: withAnswersAt(draft.answers, section.path, next),
                }),
            )
          : [],
    })),
  ];
}

function getQuestions(
  draft: CanadaDraft,
  step: number,
  locale: Locale,
): QuestionSection[] {
  const ctx: Context = { draft, locale, errors: canadaStepErrors(draft, step) };
  return stepSections(draft, step, locale, ctx).map(({ view, questions }) => ({
    ...view,
    questions: questions(),
  }));
}

function applyEdit(draft: CanadaDraft, action: EditAction): CanadaDraft {
  const handlers = new Map<string, Handlers>();
  const ctx: Context = { draft, locale: 'en', errors: {}, handlers };
  for (const { step } of canadaStepsFor(draft))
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

const sequence = (draft: CanadaDraft) =>
  canadaStepsFor(draft).map(({ step }) => step);

const localized = (errors: Record<string, string>, locale: Locale) =>
  Object.fromEntries(
    Object.entries(errors).map(([id, key]) => [id, say(key, locale)]),
  );

export const canadaMachine: QuestionnaireMachine<CanadaDraft, CaFullPathwayId> =
  {
    country: 'ca',
    version: CANADA_DRAFT_VERSION,
    scopes: (locale) =>
      canadaGoals.map((id) => ({ id, label: say(`ca.goal.${id}`, locale) })),
    createDraft: ({ today, scope }) => createCanadaDraft(today, scope),
    steps: (draft, locale) =>
      canadaStepsFor(draft).map((step) => ({
        step: step.step,
        title: say(`ca.step.${step.title}`, locale),
        hint: say('ca.form.optional', locale),
        sections: stepSections(draft, step.step, locale).map(
          ({ view }) => view,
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
        canadaStepErrors(draft, step),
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
      localized(canadaStepErrors(draft, step), locale),
    activeAnswers: (draft) => {
      const { simulationDate, goals, answers } = activeCanadaAnswers(draft);
      return sortedKeys({ simulationDate, goals, answers });
    },
    run,
    encodeStoredDraft: (draft) => ({ country: 'ca', draft }),
    decodeStoredDraft: (value, today) =>
      isRecord(value) && value.country === 'ca'
        ? restoreCanadaDraft(value.draft, today)
        : { status: 'unreadable', dropped: [] },
  };
