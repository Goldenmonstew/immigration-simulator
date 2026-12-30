import type {
  CaFullPathwayId,
  CaFullRequest,
  Locale,
} from '@uk-immigration/engine';
import type { TranslationKey } from '../i18n';
import type { CountryDraft, DraftReadMode } from './country-module';
import {
  canadaGoals,
  canadaSteps,
  canadaStepsFor,
  initialPrGoals,
  taxYearRange,
  visibleSections,
  type CanadaDraftShape,
  type CanadaField,
} from './canada-fields';
import { today, validDate } from './dates';
import type { Restored } from './machine';

export interface CanadaDraft extends CountryDraft, CanadaDraftShape {
  /** Routes a scoped draft is locked to; its goals are always these. */
  scope?: CaFullPathwayId[];
}
type Errors = Record<string, TranslationKey>;
type Answers = Record<string, unknown>;

export const CANADA_DRAFT_VERSION = 1;

// Goals in questionnaire order, or undefined if any is not a Canadian route.
export function canadaGoalList(value: unknown) {
  if (!Array.isArray(value)) return undefined;
  const goals = canadaGoals.filter((goal) => value.includes(goal));
  return goals.length === new Set(value).size ? goals : undefined;
}

export function createCanadaDraft(
  date = today(),
  scope?: readonly CaFullPathwayId[],
): CanadaDraft {
  const goals = scope && canadaGoalList(scope);
  if (scope && !goals?.length) throw new Error('Invalid Canada scope');
  return {
    version: CANADA_DRAFT_VERSION,
    step: 0,
    completed: false,
    simulationDate: date,
    goals: goals ?? [],
    answers: {},
    ...(goals && { scope: goals }),
  };
}

export function canadaQuestionnaireSteps(draft: CanadaDraft) {
  return canadaStepsFor(draft).map(({ step, title }) => ({
    step,
    title: `ca.step.${title}` as const,
  }));
}

export function canadaRequest(
  draft: CanadaDraft,
  locale: Locale,
): CaFullRequest {
  const { answers } = activeCanadaAnswers(draft);
  const { pnp } = answers;
  return {
    ...answers,
    // The form asks for a percentage; the engine compares a fraction with
    // the one-third share in IRPR s87(5)–(6) (SRC-261).
    ...(pnp?.equityShare !== undefined && {
      pnp: { ...pnp, equityShare: pnp.equityShare / 100 },
    }),
    simulationDate: draft.simulationDate,
    locale,
  };
}

function activeRecord(fields: CanadaField[], record: Answers, goals: string[]) {
  const active: Answers = {};
  for (const field of fields) {
    if (field.shownWhen && !field.shownWhen(record)) continue;
    const value = activeValue(field, record[field.name], goals);
    if (value !== undefined) active[field.name] = value;
  }
  return active;
}

function activeValue(
  field: CanadaField,
  value: unknown,
  goals: string[],
): unknown {
  if (field.type === 'group' && isRecord(value)) {
    const record = activeRecord(field.fields, value, goals);
    // A group left with only hidden answers is unanswered; for a group that
    // may not apply, an empty record still means it applies.
    return field.allowFalse || Object.keys(record).length ? record : undefined;
  }
  if (field.type === 'list' && Array.isArray(value))
    return value.map((row: Answers) => activeRecord(field.fields, row, goals));
  if (field.type === 'routes' && isRecord(value)) {
    const routes: Answers = {};
    for (const route of goals) {
      const answer =
        value[route] === undefined
          ? undefined
          : activeValue(field.field, value[route], goals);
      if (answer !== undefined) routes[route] = answer;
    }
    return Object.keys(routes).length ? routes : undefined;
  }
  return value;
}

// The questionnaire keeps answers on steps, groups and routes the user has
// since hidden. Only the visible answers are assessed, checked and shared.
export function activeCanadaAnswers(draft: CanadaDraft): CanadaDraft {
  let answers: Answers = {};
  for (const step of canadaStepsFor(draft))
    for (const section of visibleSections(step, draft)) {
      const source = answersAt(draft.answers, section.path);
      if (source === undefined) continue;
      answers = withAnswersAt(answers, section.path, {
        ...answersAt(answers, section.path),
        ...activeRecord(section.fields, source, draft.goals),
      });
    }
  // Only the tax years shown for the signing date are asked.
  const taxYears = (answers as CanadaDraft['answers']).residence?.taxYears;
  if (taxYears) {
    const shown = taxYearRange({ ...draft, answers }).map(String);
    const kept = Object.fromEntries(
      Object.entries(taxYears).filter(([year]) => shown.includes(year)),
    );
    const residence: Answers = { ...answersAt(answers, ['residence']) };
    if (Object.keys(kept).length) residence.taxYears = kept;
    else delete residence.taxYears;
    answers = withAnswersAt(answers, ['residence'], residence);
  }
  return { ...draft, answers };
}

export function answersAt(answers: object, path: string[]) {
  let record: unknown = answers;
  for (const key of path) record = (record as Answers | undefined)?.[key];
  return record as Answers | undefined;
}

// Replace the record at a path, dropping empty parents so blank stays unanswered.
export function withAnswersAt<T extends object>(
  answers: T,
  path: string[],
  record: Answers | undefined,
): T {
  if (!path.length) return (record ?? {}) as T;
  const [key, ...rest] = path;
  const current = (answers as Answers)[key] as Answers | undefined;
  const next = rest.length
    ? withAnswersAt(current ?? {}, rest, record)
    : record;
  const copy = { ...answers } as Answers;
  if (next && Object.keys(next).length) copy[key] = next;
  else delete copy[key];
  return copy as T;
}

export const sectionId = (path: string[]) => ['ca', ...path].join('-');

export function isRecord(value: unknown): value is Answers {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function checkNumber(field: CanadaField, value: unknown) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0)
    return 'ca.error.number';
  if (field.type === 'integer' && !Number.isInteger(value))
    return 'ca.error.integer';
  const max =
    field.type === 'integer' ||
    field.type === 'number' ||
    field.type === 'tuple'
      ? field.max
      : undefined;
  if (max !== undefined && value > max) return 'ca.error.range';
}

// A set of numbers with every entry blank is no answer.
const blankTuple = (field: CanadaField, value: unknown) =>
  field.type === 'tuple' &&
  Array.isArray(value) &&
  value.every((item) => item === null);

// Periods and documents: the second date cannot be before the first.
const orderedDates = [
  ['from', 'to'],
  ['from', 'until'],
  ['departed', 'returned'],
  ['issued', 'expires'],
  ['nominationIssued', 'nominationExpires'],
  ['certificateIssued', 'certificateExpires'],
  ['principalCsqIssued', 'principalCsqExpires'],
] as const;

function checkField(
  field: CanadaField,
  value: unknown,
  id: string,
  errors: Errors,
) {
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    blankTuple(field, value)
  ) {
    if (field.required) errors[id] = 'ca.error.required';
    return;
  }
  switch (field.type) {
    case 'date':
      if (!validDate(value as string)) errors[id] = 'ca.error.date';
      return;
    case 'number':
    case 'integer': {
      const error = checkNumber(field, value);
      if (error) errors[id] = error;
      return;
    }
    case 'extension':
      if (isRecord(value) && !validDate(value.until as string))
        errors[`${id}-until`] = 'ca.error.date';
      return;
    case 'tuple': {
      const items = value as (number | null)[];
      const filled = items.filter((item) => item !== null);
      if (filled.length && filled.length < field.size)
        errors[`${id}-${items.indexOf(null)}`] = 'ca.error.required';
      items.forEach((item, index) => {
        const error = item === null ? undefined : checkNumber(field, item);
        if (error) errors[`${id}-${index}`] = error;
      });
      return;
    }
    case 'dates':
      (value as string[]).forEach((item, index) => {
        if (!validDate(item)) errors[`${id}-${index}`] = 'ca.error.date';
      });
      return;
    case 'group':
      if (isRecord(value)) checkFields(field.fields, value, id, errors);
      return;
    case 'list':
      (value as Answers[]).forEach((row, index) =>
        checkFields(field.fields, row, `${id}-${index}`, errors),
      );
      return;
    case 'routes':
      for (const [route, answer] of Object.entries(value as Answers))
        checkField(field.field, answer, `${id}-${route}`, errors);
      return;
  }
}

function checkFields(
  fields: CanadaField[],
  record: Answers | undefined,
  id: string,
  errors: Errors,
) {
  for (const field of fields)
    checkField(field, record?.[field.name], `${id}-${field.name}`, errors);
  for (const [start, end] of orderedDates) {
    if (!fields.some(({ name }) => name === end)) continue;
    const first = record?.[start] as string | undefined;
    const last = record?.[end] as string | undefined;
    if (first && last && validDate(first) && validDate(last) && last < first)
      errors[`${id}-${end}`] = 'ca.error.order';
  }
}

// A step the draft does not show has nothing to check.
export function canadaStepErrors(draft: CanadaDraft, stepNumber: number) {
  const errors: Errors = {};
  const step = canadaStepsFor(draft).find((item) => item.step === stepNumber);
  if (!step) return errors;
  if (step.step === 0) {
    if (!validDate(draft.simulationDate))
      errors['ca-simulationDate'] = 'ca.error.date';
    if (!draft.goals.length) errors['ca-goals'] = 'ca.error.goals';
  }
  const { answers } = activeCanadaAnswers(draft);
  for (const section of visibleSections(step, draft))
    checkFields(
      section.fields,
      answersAt(answers, section.path),
      sectionId(section.path),
      errors,
    );
  return errors;
}

export const validateCanadaStep = (draft: CanadaDraft) =>
  canadaStepErrors(draft, draft.step);

// Share links and stored drafts are external input: keep only typed answers.
// A strict read rejects the draft at the first malformed answer. A lenient
// read (drafts the iOS app stored) drops that answer and lists its id; a
// record, list or set whose every answer was dropped is left unanswered.
interface Reader {
  reject(id: string): undefined;
  dropped: Set<string>;
}
const strict: Reader = {
  reject() {
    throw new Error('Invalid Canada answer');
  },
  dropped: new Set(),
};

export const taxAnswers = ['filed', 'not-required', 'not-filed', 'uncertain'];

// Kept only if something is left, or nothing was given.
const leftOrBlank = <T extends object>(kept: T, given: object) =>
  Object.keys(kept).length || !Object.keys(given).length ? kept : undefined;

function cleanField(
  field: CanadaField,
  value: unknown,
  id: string,
  read: Reader,
): unknown {
  if (value === undefined) return undefined;
  switch (field.type) {
    case 'boolean':
      return typeof value === 'boolean' ||
        (field.notRequired && value === 'not-required')
        ? value
        : read.reject(id);
    case 'date':
    case 'text':
      return typeof value === 'string' ? value : read.reject(id);
    case 'number':
    case 'integer':
      return typeof value === 'number' && Number.isFinite(value)
        ? value
        : read.reject(id);
    case 'choice':
      return field.options.includes(value as string) ? value : read.reject(id);
    case 'extension':
      if (isRecord(value) && typeof value.until === 'string')
        return { until: value.until };
      return value !== 'until' && field.options.includes(value as string)
        ? value
        : read.reject(id);
    case 'tuple':
      if (
        !Array.isArray(value) ||
        value.length !== field.size ||
        !value.every(
          (item) =>
            item === null ||
            (typeof item === 'number' && Number.isFinite(item)),
        )
      )
        return read.reject(id);
      return blankTuple(field, value) ? undefined : value;
    case 'dates': {
      if (!Array.isArray(value)) return read.reject(id);
      const dates = value.filter(
        (item, index) =>
          typeof item === 'string' || read.reject(`${id}-${index}`),
      );
      return leftOrBlank(dates, value);
    }
    case 'taxYears': {
      if (!isRecord(value)) return read.reject(id);
      const years: Answers = {};
      for (const [year, answer] of Object.entries(value))
        if (/^\d{4}$/.test(year) && taxAnswers.includes(answer as string))
          years[year] = answer;
        else read.reject(`${id}-${year}`);
      return leftOrBlank(years, value);
    }
    case 'group': {
      if (value === false && field.allowFalse) return false;
      const dropped = read.dropped.size;
      const record = cleanRecord(field.fields, value, id, read);
      // Details dropped from a group that applies leave it applying.
      return field.allowFalse || read.dropped.size === dropped
        ? record
        : record && leftOrBlank(record, value as Answers);
    }
    case 'list': {
      if (!Array.isArray(value)) return read.reject(id);
      if (field.nonEmpty && !value.length) return undefined;
      const rows: Answers[] = [];
      value.forEach((row, index) => {
        const cleaned = cleanRecord(field.fields, row, `${id}-${index}`, read);
        if (cleaned) rows.push(cleaned);
      });
      // Rows that could not be read are not a confirmation of none.
      return leftOrBlank(rows, value);
    }
    case 'routes': {
      if (!isRecord(value)) return read.reject(id);
      const routes: Answers = {};
      for (const [route, answer] of Object.entries(value)) {
        if (!(initialPrGoals as readonly string[]).includes(route)) {
          read.reject(`${id}-${route}`);
          continue;
        }
        const cleaned = cleanField(field.field, answer, `${id}-${route}`, read);
        if (cleaned !== undefined) routes[route] = cleaned;
      }
      return leftOrBlank(routes, value);
    }
  }
}

function cleanRecord(
  fields: CanadaField[],
  value: unknown,
  id: string,
  read: Reader,
): Answers | undefined {
  if (!isRecord(value)) return read.reject(id);
  const record: Answers = {};
  for (const field of fields) {
    const cleaned = cleanField(
      field,
      value[field.name],
      `${id}-${field.name}`,
      read,
    );
    if (cleaned !== undefined) record[field.name] = cleaned;
  }
  return record;
}

function cleanAnswers(value: Answers, read: Reader): CanadaDraft['answers'] {
  let answers: Answers = {};
  for (const step of canadaSteps)
    for (const section of step.sections) {
      const source = answersAt(value, section.path);
      if (source === undefined) continue;
      const cleaned = cleanRecord(
        section.fields,
        source,
        sectionId(section.path),
        read,
      );
      if (!cleaned) continue;
      answers = withAnswersAt(answers, section.path, {
        ...answersAt(answers, section.path),
        ...cleaned,
      });
    }
  return answers;
}

// A finished draft must still pass every step it shows.
const failingStep = (draft: CanadaDraft) =>
  canadaStepsFor(draft).find(
    ({ step }) => Object.keys(canadaStepErrors(draft, step)).length > 0,
  )?.step;

export function decodeCanadaDraft(
  value: unknown,
  mode?: DraftReadMode,
): CanadaDraft | undefined {
  if (
    !isRecord(value) ||
    value.version !== CANADA_DRAFT_VERSION ||
    !canadaSteps.some(({ step }) => step === value.step) ||
    typeof value.completed !== 'boolean' ||
    typeof value.simulationDate !== 'string' ||
    !isRecord(value.answers)
  )
    return undefined;
  const goals = canadaGoalList(value.goals);
  if (!goals) return undefined;
  let answers: CanadaDraft['answers'];
  try {
    answers = cleanAnswers(value.answers, strict);
  } catch {
    return undefined;
  }
  const draft: CanadaDraft = {
    version: CANADA_DRAFT_VERSION,
    step: value.step as number,
    completed: value.completed,
    simulationDate: value.simulationDate,
    goals,
    answers,
  };
  const step = draft.completed ? failingStep(draft) : undefined;
  if (step === undefined) return draft;
  return mode === 'show-correction'
    ? { ...draft, completed: false, step }
    : undefined;
}

const sameGoals = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((goal, index) => goal === b[index]);

/**
 * Read a draft the iOS app stored. Unlike share links, it keeps its scope.
 * Answers that no longer fit are dropped and listed, and a finished draft
 * that fails a step is reopened. Nothing is restored from another version,
 * an invalid scope or answers that are not a record.
 */
export function restoreCanadaDraft(
  value: unknown,
  date: string,
): Restored<CanadaDraft> {
  const scope =
    isRecord(value) && value.scope !== undefined
      ? canadaGoalList(value.scope)
      : undefined;
  if (
    !isRecord(value) ||
    value.version !== CANADA_DRAFT_VERSION ||
    !isRecord(value.answers) ||
    (value.scope !== undefined && !scope?.length)
  )
    return { status: 'unreadable', dropped: [] };
  const scoped = (draft: CanadaDraft) => ({
    ...draft,
    ...(scope && { goals: scope, scope }),
  });
  const intact = decodeCanadaDraft(value);
  if (intact && (!scope || sameGoals(intact.goals, scope)))
    return { status: 'intact', draft: scoped(intact), dropped: [] };
  const read: Reader = {
    dropped: new Set(),
    reject(id) {
      this.dropped.add(id);
      return undefined;
    },
  };
  const listed = canadaGoalList(value.goals);
  if (!listed || (scope && !sameGoals(listed, scope))) read.reject('ca-goals');
  const draft = scoped({
    version: CANADA_DRAFT_VERSION,
    step: canadaSteps.some(({ step }) => step === value.step)
      ? (value.step as number)
      : 0,
    completed: value.completed === true,
    simulationDate:
      typeof value.simulationDate === 'string'
        ? value.simulationDate
        : (read.reject('ca-simulationDate') ?? date),
    goals:
      listed ??
      canadaGoals.filter(
        (goal) => Array.isArray(value.goals) && value.goals.includes(goal),
      ),
    answers: cleanAnswers(value.answers, read),
  });
  if (draft.completed && failingStep(draft) !== undefined)
    draft.completed = false;
  return { status: 'partial', draft, dropped: [...read.dropped] };
}
