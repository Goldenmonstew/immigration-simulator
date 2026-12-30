// New Zealand's questionnaire machine (contract in ./machine.ts). The step and
// field tables are in new-zealand-draft.ts and new-zealand-fields.ts; this
// module turns them into questions, writes edits back and presents the
// result. It imports only New Zealand's engine, parameters and dictionary.
import type {
  CountryCheck,
  CountryPathway,
  CountryResult,
  Locale,
} from '@uk-immigration/engine';
import {
  evaluateNewZealandFull,
  nzLaterSameDayDepartureAnswer,
  nzRequestOn,
  nzWindowMatches,
  type NzFullRequest,
  type NzTrip,
} from '@uk-immigration/engine/new-zealand';
import {
  nzResidentParameters,
  nzSkilledParameters,
} from '@uk-immigration/policy-data/new-zealand';
import { en as nzEn, zhCN as nzZh } from '../i18n/countries/new-zealand';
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
import {
  activeNzAnswers,
  createNzDraft,
  isRecord,
  nzDependantTripConfirmation,
  nzGoalGroups,
  nzGoalPathways,
  nzGoals,
  nzLocationWarning,
  nzRequest,
  nzSectionShown,
  nzStepDefinitions,
  nzStepErrors,
  nzSteps,
  nzTripConfirmationForRow,
  recordAt,
  restoreNzDraft,
  withNzSimulationDate,
  withoutHidden,
  withRecordAt,
  type NzDraft,
  type NzGoal,
  type NzPathwayId,
  type TripConfirmationScope,
} from './new-zealand-draft';
import {
  keepNzTaxWindow,
  nzFieldWindowDate,
  nzFieldWindowEnd,
  nzTripRowFields,
  type NzField,
  type NzOption,
} from './new-zealand-fields';
import { newZealandRuleSets } from './new-zealand-rule-sets';
import { sourceView, uniqueSources } from './source-link';

const dictionaries = {
  'zh-CN': { ...nzZh, ...machineZh },
  en: { ...nzEn, ...machineEn },
};
type Key = keyof (typeof dictionaries)['zh-CN'];
// Undefined for a key the dictionary does not have, such as a missing hint.
const say = (key: string, locale: Locale): string =>
  dictionaries[locale][key as Key];
// Dates in hints come from the policy parameters.
const hintDates = {
  '{approvedBefore}': nzResidentParameters.commitmentApprovedBefore.value,
  '{suspendedFrom}': nzResidentParameters.commitmentSuspendedFrom.value,
  '{greenListFrom}': nzSkilledParameters.greenListChangeFrom.value,
};
const withDates = (text: string | undefined) =>
  text &&
  Object.entries(hintDates).reduce(
    (filled, [token, date]) => filled.replaceAll(token, date),
    text,
  );

// ---------- Results ----------

// Fees and the immigration levy are a budget; the oath, investment retention
// and the Business Investor residence criteria follow an approval; the longer
// travel provision is one of two grounds (being in New Zealand is the other).
// Other conditions the engine leaves out of a pathway's decision are notes.
// Only requirements and time requirements are gaps.
const budgetChecks = new Set([
  'NZ-P1-FEE',
  'NZ-P2-7',
  'NZ-P3-7-FEE',
  'NZ-P4-FEE',
  'NZ-P5-4',
  'NZ-P6-3',
  'NZ-P7-FEE',
  'NZ-P8-5',
  'NZ-P9-4',
  'NZ-P10-2',
  'NZ-C6-LEVY',
]);
const afterApprovalChecks = new Set([
  'NZ-P3-7-OATH',
  'NZ-P9-2',
  'NZ-P9-3',
  'NZ-P9-3-OPERATIONS',
  'NZ-P9-3-ENGLISH',
]);
// Periods and dates the engine projects a pathway date from.
const timeChecks = new Set([
  'NZ-P1-1',
  'NZ-P1-1-TRAVEL',
  'NZ-P2-1',
  'NZ-P2-2',
  'NZ-P2-3',
  'NZ-P2-JOINT-DATE',
  'NZ-P3-1-PRESENCE',
]);

function checkKind(id: string, decides: boolean): CountryCheck['kind'] {
  if (budgetChecks.has(id)) return 'budget';
  if (id === 'NZ-P1-3') return 'alternative';
  if (!decides)
    return afterApprovalChecks.has(id) ? 'afterApproval' : 'information';
  return timeChecks.has(id) ? 'time' : 'requirement';
}

// The engine assesses all ten pathways; show the ones the user chose, with
// every condition grouped on its pathway. The town game shows its own
// assessment through the same function.
export function presentNewZealandResult(
  result: CountryResult,
  goals: readonly NzGoal[],
): CountryResult {
  const chosen = new Set<string>(goals.map((goal) => nzGoalPathways[goal]));
  return {
    ...result,
    columns: result.columns.map((column) => ({
      ...column,
      pathways: column.pathways
        .filter((pathway) => chosen.has(pathway.id))
        .map(({ decidedBy, ...pathway }) => ({
          ...pathway,
          // A pathway a held PRV replaces has no date to apply.
          ...(pathway.status === 'NOT_APPLICABLE' && { travelDate: null }),
          checks: pathway.checks.map((check) => ({
            ...check,
            kind: checkKind(
              check.id,
              !decidedBy || decidedBy.includes(check.id),
            ),
          })),
        })),
    })),
  };
}

export const newZealandResult = (draft: NzDraft, locale: Locale) =>
  presentNewZealandResult(
    evaluateNewZealandFull(nzRequest(draft, locale)),
    draft.goals,
  );

// The travel conditions date is the first resident entry, not a filing date;
// the other pathways keep the earliest application date.
export const newZealandEarliestLabel = {
  'NZ-TRAVEL': 'nz.result.earliest',
} as const;

// Structural barriers to filing on the date the time requirements alone are
// met: prerequisite status and statutory bars, checked for that day. For a
// permanent resident visa, the first resident entry and original role
// (RV1.5(d), RV1.20; SRC-072), deportation liability or an entry ban
// (RV2.1(b)–(d); SRC-230), eligibility to lodge under s71, s150 and s75A
// (SRC-071), statutory character bars and declined waivers (A5.5–A5.20;
// SRC-240) and a former resident's adverse record (RV1.25; SRC-230). For
// citizenship, indefinite residence with conditions met (s8(2)(a), s8(3);
// SRC-070) and the s9A conviction bars or a protection order in force
// against the applicant (SRC-231 pp12–17). Documents, fees, police
// certificates, English, intent and the test are preparation.
const timeBlockers: Partial<Record<string, string[]>> = {
  'NZ-PRV': [
    'NZ-P2-6',
    'NZ-P2-5',
    'NZ-RESIDENCE-FILING',
    'NZ-C2',
    'NZ-RV-FORMER',
  ],
  'NZ-CITIZENSHIP': ['NZ-P3-1-STATUS', 'NZ-P3-3'],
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

// What a pathway's own date means: the first resident entry for travel
// conditions, met investment conditions for an Active Investor Plus resident
// (BN; SRC-244), otherwise the date every assessed condition is met for an
// application.
function earliestType(id: string, request: NzFullRequest): DateType {
  if (id === 'NZ-TRAVEL') return 'travel';
  const investment = request.family?.investment;
  return id === 'NZ-P9' &&
    investment?.route === 'active' &&
    investment.active?.goal === 'investment-conditions'
    ? 'obligationMet'
    : 'filing';
}

// The barriers on the date the time requirements alone are met: the
// pathway reassessed as if applying that day, with where everyone is that
// day taken from the listed trips (nzRequestOn).
function blockersOn(request: NzFullRequest, id: string, date: string) {
  const blockers = timeBlockers[id] ?? [];
  const pathway = evaluateNewZealandFull(
    nzRequestOn(request, date),
  ).columns[0]?.pathways.find((item) => item.id === id);
  return (pathway?.checks ?? [])
    .filter(
      (check) => blockers.includes(check.id) && check.status === 'NOT_MET',
    )
    .map((check) => check.id);
}

function datesOf(
  pathway: CountryPathway,
  request: NzFullRequest,
  locale: Locale,
): DateView[] {
  const dates: DateView[] = [];
  if (pathway.earliestDate && pathway.travelDate !== null) {
    const type = earliestType(pathway.id, request);
    dates.push({
      type,
      date: pathway.earliestDate,
      label: say(
        type === 'filing' ? 'result.earliest' : 'nz.result.earliest',
        locale,
      ),
      writeBack: type === 'filing',
      blockedBy: [],
    });
  }
  if (pathway.timeEarliestDate) {
    const blockedBy = blockersOn(request, pathway.id, pathway.timeEarliestDate);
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
  request: NzFullRequest,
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
  };
}

function run(draft: NzDraft, locale: Locale): MachineResult {
  const request = nzRequest(draft, locale);
  const result = presentNewZealandResult(
    evaluateNewZealandFull(request),
    draft.goals,
  );
  return {
    policyAsOf: result.policyAsOf,
    columns: result.columns.map((column) => ({
      id: column.id,
      title: column.title,
      ruleSet: ruleSetView(
        newZealandRuleSets.find(({ id }) => id === column.id)!,
      ),
      pathways: column.pathways.map((pathway) =>
        pathwayView(pathway, request, locale),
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
  set?(value: Value): NzDraft | undefined;
  add?(): NzDraft;
  remove?(): NzDraft;
  none?(none: boolean): NzDraft | undefined;
  confirm?(): NzDraft;
}

interface Context {
  draft: NzDraft;
  locale: Locale;
  errors: Record<string, string>;
  handlers?: Map<string, Handlers>;
}

// Writes the whole record of one level of questions.
type Change = (record: Answers) => NzDraft;

const blank = (value: Value) => value === null || value === '';
const option = (value: string, label: string, group?: string): Option => ({
  value,
  label,
  ...(group && { group }),
});
const optionKey = (field: { set?: string }, item: NzOption) =>
  `nz.o.${field.set ? field.set + '.' : ''}${item}`;
const edited = (draft: NzDraft, patch: Partial<NzDraft>): NzDraft => ({
  ...draft,
  ...patch,
  completed: false,
});

// A typed number: blank clears it, anything else must be a finite number.
function readNumber<B extends null | undefined>(
  value: Value,
  blankValue: B,
): { value: number | B } | undefined {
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

// A trip's later same-day departure is answered for the departure day it was
// given on, so moving the date reopens the question and moving it back
// restores the answer.
function editTripRow(row: Answers, next: Answers, shown: boolean | undefined) {
  const { departed } = row;
  const stored = row.laterSameDayDeparture as NzTrip['laterSameDayDeparture'];
  const history = typeof stored === 'boolean' ? {} : { ...stored };
  if (typeof departed === 'string' && validDate(departed)) {
    if (typeof stored === 'boolean') history[departed] = stored;
    if (next.laterSameDayDeparture !== shown) {
      if (typeof next.laterSameDayDeparture === 'boolean')
        history[departed] = next.laterSameDayDeparture;
      else delete history[departed];
    }
  }
  if (Object.keys(history).length) next.laterSameDayDeparture = history;
  else delete next.laterSameDayDeparture;
  return next;
}

// The questions of one level, with the answers a change hides dropped
// (withoutHidden) before the record is written.
function levelQuestions(
  ctx: Context,
  fields: NzField[],
  values: Answers,
  prefix: string,
  change: Change,
  trips: TripConfirmationScope,
): Question[] {
  const write: Change = (record) => change(withoutHidden(fields, record));
  return fields
    .filter((field) => !field.when || field.when(values))
    .map((field) => fieldQuestion(ctx, field, values, prefix, write, trips));
}

function fieldQuestion(
  ctx: Context,
  field: NzField,
  values: Answers,
  prefix: string,
  change: Change,
  trips: TripConfirmationScope,
): Question {
  const text = (key: string) => say(key, ctx.locale);
  const id = `${prefix}-${field.name}`;
  const value = values[field.name];
  const labelKey = field.labelFor?.(values) ?? field.label;
  const label = text(`nz.f.${labelKey}`);
  // Answers that depend on the assessment date carry the end of the window
  // they were given for.
  const windowDate = nzFieldWindowDate(field, values, ctx.draft.simulationDate);
  const windowEnd = nzFieldWindowEnd(field, value);
  const previousWindow = windowEnd && values[windowEnd];
  const stale =
    typeof previousWindow === 'string' &&
    !nzWindowMatches(previousWindow, windowDate);
  const aggregate = field.type === 'numbers' || field.type === 'list';
  // Tax answers keep their earlier windows. A changed answer is for the
  // current window, except that editing part of a list or value list keeps
  // its earlier window until it is confirmed.
  const set = (next: unknown, confirm = false) => {
    const record = { ...values };
    keepNzTaxWindow(record, field, windowDate);
    record[field.name] = next;
    if (next === undefined) delete record[field.name];
    if (field.windowEnd) {
      const nextWindowEnd = nzFieldWindowEnd(field, next);
      if (next === undefined || !nextWindowEnd) delete record[field.windowEnd];
      else if (!aggregate || !stale || confirm)
        record[nextWindowEnd] = windowDate;
    }
    return change(record);
  };
  const windowNotice =
    value !== undefined && stale
      ? text('nz.form.previousWindow').replace('{date}', previousWindow)
      : undefined;
  const handlers: Handlers = windowNotice
    ? { confirm: () => set(value, true) }
    : {};
  handle(ctx, id, handlers);
  const question = {
    ...base(
      ctx,
      id,
      label,
      field.required,
      field.type === 'group' ? undefined : withDates(text(`nz.h.${labelKey}`)),
    ),
    ...(windowNotice && { windowNotice }),
  };
  switch (field.type) {
    case 'boolean': {
      const shown = value === true ? 'yes' : value === false ? 'no' : undefined;
      handlers.set = (next) =>
        blank(next)
          ? set(undefined)
          : next === 'yes' || next === 'no'
            ? set(next === 'yes')
            : undefined;
      return {
        ...question,
        type: 'boolean',
        options: [
          option('yes', text('nz.form.yes')),
          option('no', text('nz.form.no')),
        ],
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'choice': {
      const shown = field.options.includes(value as NzOption)
        ? String(value)
        : undefined;
      handlers.set = (next) => {
        if (blank(next)) return set(undefined);
        const chosen = field.options.findIndex(
          (item) => item === next || String(item) === next,
        );
        return chosen < 0 ? undefined : set(field.options[chosen]);
      };
      return {
        ...question,
        type: 'choice',
        options: field.options.map((item) =>
          option(String(item), text(optionKey(field, item))),
        ),
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'multi': {
      handlers.set = (next) => {
        if (next === null) return set(undefined);
        if (
          !Array.isArray(next) ||
          !next.every((item: string) => field.options.includes(item))
        )
          return undefined;
        const chosen = field.options.filter((item) =>
          next.includes(item as string),
        );
        return set(chosen.length ? chosen : undefined);
      };
      // "None of these" replaces any choice; clearing it leaves the question
      // unanswered.
      handlers.none = (none) =>
        none
          ? set([])
          : Array.isArray(value) && !value.length
            ? set(undefined)
            : undefined;
      return {
        ...question,
        type: 'multiChoice',
        options: field.options.map((item) =>
          option(String(item), text(optionKey(field, item))),
        ),
        value: Array.isArray(value) ? value.map(String) : [],
        canConfirmNone: true,
        state: listState(value),
      };
    }
    case 'text':
    case 'date':
      // Codes pasted with spaces would not match the occupation tables.
      handlers.set = (next) =>
        next === null
          ? set(undefined)
          : typeof next === 'string'
            ? set(next.trim() || undefined)
            : undefined;
      return {
        ...question,
        ...(field.type === 'date'
          ? { type: 'date' as const, max: MAX_DATE }
          : { type: 'text' as const }),
        ...(typeof value === 'string' && value && { value }),
        state: stateOf(value),
      };
    case 'number':
      handlers.set = (next) => {
        const read = readNumber(next, undefined);
        return read && set(read.value);
      };
      return {
        ...question,
        type: 'number',
        integer: false,
        min: 0,
        ...(field.max && { max: field.max }),
        ...(typeof value === 'number' && { value }),
        state: stateOf(value),
      };
    case 'date-or':
    case 'number-or': {
      // "Not yet" is a stored null; the others are stored as their value.
      const alternative = {
        value: field.alternative ?? 'not-yet',
        label: text(`nz.form.alternative.${field.label}`),
      };
      const chosen = value === field.alternative;
      const shown = chosen
        ? undefined
        : field.wrap
          ? (value as Answers | undefined)?.[field.wrap]
          : value;
      handlers.set = (next) => {
        if (next === alternative.value) return set(field.alternative);
        if (field.type === 'number-or') {
          const read = readNumber(next, undefined);
          return read && set(read.value);
        }
        if (next === null) return set(undefined);
        if (typeof next !== 'string') return undefined;
        const date = next.trim();
        return set(
          !date ? undefined : field.wrap ? { [field.wrap]: date } : date,
        );
      };
      return field.type === 'date-or'
        ? {
            ...question,
            type: 'date',
            max: MAX_DATE,
            ...(chosen
              ? { value: alternative.value }
              : typeof shown === 'string' && shown && { value: shown }),
            alternatives: [alternative],
            state: stateOf(value),
          }
        : {
            ...question,
            type: 'number',
            integer: false,
            min: 0,
            ...(chosen
              ? { value: alternative.value }
              : typeof shown === 'number' && { value: shown }),
            alternatives: [alternative],
            state: stateOf(value),
          };
    }
    case 'group': {
      // A group cleared of every answer is removed.
      const children = levelQuestions(
        ctx,
        field.fields,
        isRecord(value) ? value : {},
        id,
        (next) => set(Object.keys(next).length ? next : undefined),
        trips,
      );
      return {
        ...question,
        type: 'group',
        ...(field.fields.some((child) => child.required) && {
          hint: text('nz.form.optionalGroup'),
        }),
        children,
        state: shownState(children),
      };
    }
    case 'list': {
      const rows = (Array.isArray(value) ? value : []) as Answers[];
      const tripList = field.name === 'trips';
      handlers.add = () => set([...rows, {}]);
      handlers.none = (none) =>
        rows.length ? undefined : set(none ? [] : undefined);
      const children = rows.map((row, index): Question => {
        const rowId = `${id}-${index}`;
        const sameDay = tripList
          ? nzLaterSameDayDepartureAnswer(rows, row)
          : undefined;
        // Removing the last row leaves the list unanswered.
        handle(ctx, rowId, {
          remove: () =>
            set(
              rows.length === 1
                ? undefined
                : rows.filter((_, other) => other !== index),
            ),
        });
        const children = levelQuestions(
          ctx,
          nzTripRowFields(field.fields, rows, row, trips !== false),
          tripList ? { ...row, laterSameDayDeparture: sameDay } : row,
          rowId,
          (next) =>
            set(
              rows.map((old, other) =>
                other !== index
                  ? old
                  : tripList
                    ? editTripRow(row, next, sameDay)
                    : next,
              ),
            ),
          nzTripConfirmationForRow(trips, field.name, row),
        );
        return {
          ...base(ctx, rowId, `${label} ${index + 1}`),
          type: 'group',
          children,
          state: shownState(children),
        };
      });
      return {
        ...question,
        type: 'list',
        rows: children,
        canConfirmNone: true,
        state: listState(value),
      };
    }
    case 'numbers': {
      const items = (Array.isArray(value) ? value : []) as (number | null)[];
      // Removing the last value leaves the list unanswered.
      const update = (next: (number | null)[]) =>
        set(next.length ? next : undefined);
      handlers.add = () => update([...items, null]);
      if (field.none)
        handlers.none = (none) =>
          items.length ? undefined : set(none ? [] : undefined);
      const rows = items.map((item, index): Question => {
        const itemId = `${id}-${index}`;
        handle(ctx, itemId, {
          set: (next) => {
            const read = readNumber(next, null);
            return (
              read &&
              update(
                items.map((old, other) =>
                  other === index ? read.value : (old ?? null),
                ),
              )
            );
          },
          remove: () => update(items.filter((_, other) => other !== index)),
        });
        return {
          ...base(
            ctx,
            itemId,
            text('nz.form.value').replace('{n}', String(index + 1)),
          ),
          type: 'number',
          integer: false,
          min: 0,
          ...(typeof item === 'number' && { value: item }),
          state: stateOf(item ?? undefined),
        };
      });
      return {
        ...question,
        type: 'list',
        rows,
        canConfirmNone: !!field.none,
        rowType: 'number',
        state: listState(value),
      };
    }
    case 'tuple': {
      const items = (Array.isArray(value) ? value : []) as (NzOption | null)[];
      const slots = [0, 1, 2, 3];
      // All four blank is no answer.
      const update = (index: number, item: NzOption | null) => {
        const next = slots.map((slot) =>
          slot === index ? item : (items[slot] ?? null),
        );
        return set(next.every((entry) => entry === null) ? undefined : next);
      };
      const grades = field.options;
      const children = slots.map((index): Question => {
        const itemId = `${id}-${index}`;
        const current = items[index] ?? null;
        const item = base(ctx, itemId, text(`nz.form.skill.${index}`));
        if (grades) {
          handle(ctx, itemId, {
            set: (next) =>
              blank(next)
                ? update(index, null)
                : typeof next === 'string' && grades.includes(next)
                  ? update(index, next)
                  : undefined,
          });
          return {
            ...item,
            type: 'choice',
            options: grades.map((grade) => option(grade, grade)),
            ...(current !== null && { value: String(current) }),
            state: stateOf(current ?? undefined),
          };
        }
        handle(ctx, itemId, {
          set: (next) => {
            const read = readNumber(next, null);
            return read && update(index, read.value);
          },
        });
        return {
          ...item,
          type: 'number',
          integer: false,
          min: 0,
          ...(typeof current === 'number' && { value: current }),
          state: stateOf(current ?? undefined),
        };
      });
      return {
        ...question,
        type: 'set',
        children,
        state: shownState(children),
      };
    }
  }
}

// The assessment date and, unless the draft is scoped, the pathways to check.
function startQuestions(ctx: Context): Question[] {
  const { draft, locale } = ctx;
  const text = (key: string) => say(key, locale);
  // Answers given for another window come back for the new date.
  handle(ctx, 'nz-simulationDate', {
    set: (next) => {
      if (next !== null && typeof next !== 'string') return undefined;
      const { simulationDate, answers } = withNzSimulationDate(
        draft,
        next?.trim() ?? '',
      );
      return edited(draft, { simulationDate, answers });
    },
  });
  const questions: Question[] = [
    {
      ...base(ctx, 'nz-simulationDate', text('nz.f.simulationDate'), true),
      type: 'date',
      max: MAX_DATE,
      ...(draft.simulationDate && { value: draft.simulationDate }),
      state: stateOf(draft.simulationDate),
    },
  ];
  if (draft.scope) return questions;
  handle(ctx, 'nz-goals', {
    set: (next) => {
      // Null clears the pathways; an unknown one leaves them unchanged.
      if (next === null) return edited(draft, { goals: [] });
      if (
        !Array.isArray(next) ||
        !next.every((goal: string) => (nzGoals as string[]).includes(goal))
      )
        return undefined;
      return edited(draft, {
        goals: nzGoals.filter((goal) => next.includes(goal)),
      });
    },
  });
  questions.push({
    ...base(ctx, 'nz-goals', text('nz.goal.legend'), true),
    type: 'multiChoice',
    options: Object.entries(nzGoalGroups).flatMap(([group, goals]) =>
      goals.map((goal) =>
        option(goal, text(`nz.goal.${goal}`), text(`nz.goal.${group}`)),
      ),
    ),
    value: draft.goals,
    state: draft.goals.length ? 'answered' : 'unanswered',
  });
  return questions;
}

interface StepSection {
  view: SectionView;
  path?: string[];
  questions: () => Question[];
}

// The sections of a step the draft shows. They have no titles: the
// questions follow one another as on one page.
function stepSections(
  draft: NzDraft,
  step: number,
  locale: Locale,
  ctx?: Context,
): StepSection[] {
  if (!nzSteps(draft).some((item) => item.step === step)) return [];
  const { key, sections } = nzStepDefinitions[step];
  const trips = nzDependantTripConfirmation(draft);
  return [
    ...(step === 0
      ? [
          {
            view: { id: 'scenario', collapsible: false },
            questions: () => (ctx ? startQuestions(ctx) : []),
          },
        ]
      : []),
    ...sections.flatMap((section, index) =>
      nzSectionShown(section, draft)
        ? [
            {
              view: {
                id: `${key}-${index}`,
                // An answer group such as English can be left blank.
                ...(section.path.length > 0 &&
                  section.fields.some((field) => field.required) && {
                    hint: say('nz.form.optionalGroup', locale),
                  }),
                collapsible: false,
              },
              path: section.path,
              questions: () =>
                ctx
                  ? levelQuestions(
                      ctx,
                      section.fields,
                      recordAt(draft.answers, section.path),
                      ['nz', ...section.path].join('-'),
                      // A section's record stays, even empty; the engine
                      // reads an empty record as unanswered.
                      (record) =>
                        edited(draft, {
                          answers: withRecordAt(
                            draft.answers,
                            section.path,
                            record,
                          ),
                        }),
                      trips,
                    )
                  : [],
            },
          ]
        : [],
    ),
  ];
}

function getQuestions(
  draft: NzDraft,
  step: number,
  locale: Locale,
): QuestionSection[] {
  const ctx: Context = { draft, locale, errors: nzStepErrors(draft, step) };
  const sections = stepSections(draft, step, locale, ctx);
  // Where the applicant is, as answered, against the trips: shown after the
  // questions that ask it.
  const key = nzStepDefinitions[step]?.key;
  const warning =
    sections.length && (key === 'history' || key === 'filing')
      ? nzLocationWarning(draft)
      : undefined;
  const asked =
    key === 'history' ? 'resident.travel' : 'common.residenceFiling';
  return sections.map(({ view, path, questions }) => ({
    ...view,
    questions: questions(),
    ...(warning &&
      path?.join('.') === asked && {
        notice: `${say(warning, locale)} ${say('nz.warning.locationPriority', locale)}`,
      }),
  }));
}

function applyEdit(draft: NzDraft, action: EditAction): NzDraft {
  const handlers = new Map<string, Handlers>();
  const ctx: Context = { draft, locale: 'en', errors: {}, handlers };
  for (const { step } of nzSteps(draft))
    for (const { questions } of stepSections(draft, step, 'en', ctx))
      questions();
  const handler = handlers.get(action.id);
  // New Zealand has no group that may not apply, so no `switchGroup`.
  const next =
    action.type === 'set'
      ? handler?.set?.(action.value)
      : action.type === 'addRow'
        ? handler?.add?.()
        : action.type === 'removeRow'
          ? handler?.remove?.()
          : action.type === 'confirmNone'
            ? handler?.none?.(action.none)
            : action.type === 'confirmWindow'
              ? handler?.confirm?.()
              : undefined;
  return next ?? draft;
}

// ---------- Machine ----------

const sequence = (draft: NzDraft) => nzSteps(draft).map(({ step }) => step);

const localized = (errors: Record<string, string>, locale: Locale) =>
  Object.fromEntries(
    Object.entries(errors).map(([id, key]) => [id, say(key, locale)]),
  );

export const newZealandMachine: QuestionnaireMachine<NzDraft, NzPathwayId> = {
  country: 'nz',
  version: 1,
  scopes: (locale) =>
    nzGoals.map((goal) => ({
      id: nzGoalPathways[goal],
      label: say(`nz.goal.${goal}`, locale),
    })),
  createDraft: ({ today, scope }) => createNzDraft(today, scope),
  steps: (draft, locale) =>
    nzSteps(draft).map(({ step, title }) => ({
      step,
      title: say(title, locale),
      ...(step === 0 && { hint: say('nz.form.basicsHint', locale) }),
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
      nzStepErrors(draft, step),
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
    localized(nzStepErrors(draft, step), locale),
  activeAnswers: (draft) => {
    const { simulationDate, goals, answers } = activeNzAnswers(draft);
    return sortedKeys({ simulationDate, goals, answers });
  },
  run,
  encodeStoredDraft: (draft) => ({ country: 'nz', draft }),
  decodeStoredDraft: (value, today) =>
    isRecord(value) && value.country === 'nz'
      ? restoreNzDraft(value.draft, today)
      : { status: 'unreadable', dropped: [] },
};
