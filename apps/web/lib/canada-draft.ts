import type {
  CaFullPathwayId,
  CaFullRequest,
  Locale,
} from '@uk-immigration/engine';
import type { TranslationKey } from '../i18n';
import type { CountryDraft } from './country-module';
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

function activeValue(field: CanadaField, value: unknown, goals: string[]) {
  if (field.type === 'group' && isRecord(value))
    return activeRecord(field.fields, value, goals);
  if (field.type === 'list' && Array.isArray(value))
    return value.map((row: Answers) => activeRecord(field.fields, row, goals));
  if (field.type === 'routes' && isRecord(value)) {
    const routes: Answers = {};
    for (const route of goals)
      if (value[route] !== undefined)
        routes[route] = activeValue(field.field, value[route], goals);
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
    answers = withAnswersAt(answers, ['residence'], {
      ...answersAt(answers, ['residence']),
      taxYears: Object.keys(kept).length ? kept : undefined,
    });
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

export function canadaStepErrors(draft: CanadaDraft, stepNumber: number) {
  const errors: Errors = {};
  const step = canadaSteps.find((item) => item.step === stepNumber);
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
// read (drafts the iOS app stored) drops that answer and lists its id.
type Reject = (id: string) => undefined;
const strict: Reject = () => {
  throw new Error('Invalid Canada answer');
};

export const taxAnswers = ['filed', 'not-required', 'not-filed', 'uncertain'];

function cleanField(
  field: CanadaField,
  value: unknown,
  id: string,
  reject: Reject,
): unknown {
  if (value === undefined) return undefined;
  switch (field.type) {
    case 'boolean':
      return typeof value === 'boolean' ||
        (field.notRequired && value === 'not-required')
        ? value
        : reject(id);
    case 'date':
    case 'text':
      return typeof value === 'string' ? value : reject(id);
    case 'number':
    case 'integer':
      return typeof value === 'number' && Number.isFinite(value)
        ? value
        : reject(id);
    case 'choice':
      return field.options.includes(value as string) ? value : reject(id);
    case 'extension':
      if (isRecord(value) && typeof value.until === 'string')
        return { until: value.until };
      return value !== 'until' && field.options.includes(value as string)
        ? value
        : reject(id);
    case 'tuple':
      if (
        !Array.isArray(value) ||
        value.length !== field.size ||
        !value.every((item) => item === null || typeof item === 'number')
      )
        return reject(id);
      return blankTuple(field, value) ? undefined : value;
    case 'dates':
      return Array.isArray(value) &&
        value.every((item) => typeof item === 'string')
        ? value
        : reject(id);
    case 'taxYears': {
      if (!isRecord(value)) return reject(id);
      const years: Answers = {};
      for (const [year, answer] of Object.entries(value))
        if (/^\d{4}$/.test(year) && taxAnswers.includes(answer as string))
          years[year] = answer;
        else reject(`${id}-${year}`);
      return years;
    }
    case 'group':
      if (value === false && field.allowFalse) return false;
      return cleanRecord(field.fields, value, id, reject);
    case 'list': {
      if (!Array.isArray(value)) return reject(id);
      if (field.nonEmpty && !value.length) return undefined;
      const rows: Answers[] = [];
      value.forEach((row, index) => {
        const cleaned = cleanRecord(
          field.fields,
          row,
          `${id}-${index}`,
          reject,
        );
        if (cleaned) rows.push(cleaned);
      });
      return rows;
    }
    case 'routes': {
      if (!isRecord(value)) return reject(id);
      const routes: Answers = {};
      for (const [route, answer] of Object.entries(value)) {
        if (!(initialPrGoals as readonly string[]).includes(route)) {
          reject(`${id}-${route}`);
          continue;
        }
        const cleaned = cleanField(
          field.field,
          answer,
          `${id}-${route}`,
          reject,
        );
        if (cleaned !== undefined) routes[route] = cleaned;
      }
      return routes;
    }
  }
}

function cleanRecord(
  fields: CanadaField[],
  value: unknown,
  id: string,
  reject: Reject,
): Answers | undefined {
  if (!isRecord(value)) return reject(id);
  const record: Answers = {};
  for (const field of fields) {
    const cleaned = cleanField(
      field,
      value[field.name],
      `${id}-${field.name}`,
      reject,
    );
    if (cleaned !== undefined) record[field.name] = cleaned;
  }
  return record;
}

function cleanAnswers(value: unknown, reject: Reject): CanadaDraft['answers'] {
  if (!isRecord(value)) return reject('ca') ?? {};
  let answers: Answers = {};
  for (const step of canadaSteps)
    for (const section of step.sections) {
      const source = answersAt(value, section.path);
      if (source === undefined) continue;
      const cleaned = cleanRecord(
        section.fields,
        source,
        sectionId(section.path),
        reject,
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
const failsStep = (draft: CanadaDraft) =>
  canadaStepsFor(draft).some(
    ({ step }) => Object.keys(canadaStepErrors(draft, step)).length > 0,
  );

// A scope must name Canadian routes; undefined when the draft has none.
function readScope(value: Answers) {
  if (value.scope === undefined) return { scope: undefined };
  const scope = canadaGoalList(value.scope);
  return scope?.length ? { scope } : undefined;
}

export function decodeCanadaDraft(value: unknown): CanadaDraft | undefined {
  if (
    !isRecord(value) ||
    value.version !== CANADA_DRAFT_VERSION ||
    !canadaSteps.some(({ step }) => step === value.step) ||
    typeof value.completed !== 'boolean' ||
    typeof value.simulationDate !== 'string'
  )
    return undefined;
  const read = readScope(value);
  const goals = read?.scope ?? canadaGoalList(value.goals);
  if (!read || !goals) return undefined;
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
    ...(read.scope && { scope: read.scope }),
  };
  return draft.completed && failsStep(draft) ? undefined : draft;
}

/**
 * Read a stored draft leniently: answers that no longer fit are dropped and
 * listed, and a finished draft that fails a step is reopened. Nothing is
 * restored from another version or an invalid scope.
 */
export function restoreCanadaDraft(
  value: unknown,
  date: string,
): Restored<CanadaDraft> {
  const read = isRecord(value) ? readScope(value) : undefined;
  if (!isRecord(value) || value.version !== CANADA_DRAFT_VERSION || !read)
    return { status: 'unreadable', dropped: [] };
  const intact = decodeCanadaDraft(value);
  if (intact) return { status: 'intact', draft: intact, dropped: [] };
  const dropped = new Set<string>();
  const reject: Reject = (id) => {
    dropped.add(id);
    return undefined;
  };
  const listed = Array.isArray(value.goals) ? value.goals : [];
  const goals =
    read.scope ?? canadaGoals.filter((goal) => listed.includes(goal));
  if (
    !read.scope &&
    (goals.length !== listed.length || !Array.isArray(value.goals))
  )
    reject('ca-goals');
  const draft: CanadaDraft = {
    version: CANADA_DRAFT_VERSION,
    step: canadaSteps.some(({ step }) => step === value.step)
      ? (value.step as number)
      : 0,
    completed: value.completed === true,
    simulationDate:
      typeof value.simulationDate === 'string'
        ? value.simulationDate
        : (reject('ca-simulationDate') ?? date),
    goals,
    answers: cleanAnswers(value.answers, reject),
    ...(read.scope && { scope: read.scope }),
  };
  if (draft.completed && failsStep(draft)) draft.completed = false;
  return { status: 'partial', draft, dropped: [...dropped] };
}
