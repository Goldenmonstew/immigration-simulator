import {
  IRELAND_FULL_PATHWAY_TITLES,
  ltrCovidCoverage,
  ltrDependentResidenceStart,
  ltrEvidenceScopes,
  ltrRenewalGapEvidence,
  type IePermission,
  type IeTrip,
  type IrelandFullPathwayId,
  type IrelandFullRequest,
  type IrelandRegistration,
} from '@uk-immigration/engine/ireland';
import type { TranslationKey } from '../i18n';
import type { CountryDraft, DraftReadMode } from './country-module';
import type { Restored } from './machine';
import {
  FAMILY_PATHS,
  NATURALISATION_PATHS,
  RESIDENCE_PATHS,
  TREATY_PATHS,
  WORK_PATHS,
  familyFields,
  topFields,
  type IrelandField,
  type IrelandFields,
  type IrelandStages,
} from './ireland-fields';
import { today, validDate } from './dates';

export interface IrelandDraft
  extends
    CountryDraft,
    IrelandStages,
    Omit<
      IrelandFullRequest,
      'locale' | 'pathways' | 'permissions' | 'trips' | 'simulationDate'
    > {
  pathways: IrelandFullPathwayId[];
  /** Undefined until answered; an empty list confirms there are none. */
  permissions?: IePermission[];
  trips?: IeTrip[];
  /** Filing date the Bill column's debt question was answered for. */
  draftSelfSufficiencyDate?: string;
  /** Pathways a scoped draft is locked to; its pathways are always these. */
  scope?: IrelandFullPathwayId[];
}

export const filingDateAnswerFields = ['draftStateDebt'] as const;

function hasFilingDateAnswers(citizenship: IrelandDraft['citizenship']) {
  return filingDateAnswerFields.some(
    (field) => citizenship?.[field] !== undefined,
  );
}

export function withIrelandFilingDate(
  draft: IrelandDraft,
  simulationDate = draft.simulationDate,
): IrelandDraft {
  const sameDate = simulationDate === draft.simulationDate;
  const hasAnswers = hasFilingDateAnswers(draft.citizenship);
  if (
    sameDate &&
    (hasAnswers
      ? simulationDate !== '' && draft.draftSelfSufficiencyDate === simulationDate
      : draft.draftSelfSufficiencyDate === undefined)
  ) {
    return draft;
  }

  // The debt answer (SRC-826 s4(a)(iv), p7) depends on the filing date.
  // Older drafts cannot establish which filing date it refers to.
  const next = { ...draft, simulationDate };
  delete next.draftSelfSufficiencyDate;
  if (hasAnswers) {
    const citizenship = { ...draft.citizenship };
    for (const field of filingDateAnswerFields) delete citizenship[field];
    if (Object.keys(citizenship).length) next.citizenship = citizenship;
    else delete next.citizenship;
  }
  return next;
}

export const IRELAND_PATHWAYS = Object.keys(
  IRELAND_FULL_PATHWAY_TITLES,
) as IrelandFullPathwayId[];

// Pathways in assessment order, or undefined if any is unknown or repeated.
export function irelandPathwayList(value: unknown) {
  if (!Array.isArray(value)) return undefined;
  const pathways = IRELAND_PATHWAYS.filter((id) => value.includes(id));
  return pathways.length === value.length ? pathways : undefined;
}

export function createIrelandDraft(
  date = today(),
  scope?: readonly IrelandFullPathwayId[],
): IrelandDraft {
  const pathways = scope && irelandPathwayList(scope);
  if (scope && !pathways?.length) throw new Error('Invalid Ireland scope');
  return {
    version: 1,
    step: 0,
    completed: false,
    simulationDate: date,
    pathways: pathways ?? [],
    ...(pathways && { scope: pathways }),
  };
}

type TopName = keyof typeof topFields;
const steps: {
  title: TranslationKey;
  fields: TopName[];
  paths?: readonly IrelandFullPathwayId[];
}[] = [
  {
    title: 'ie.form.step0',
    fields: ['simulationDate', 'dateOfBirth', 'birthplace', 'currentLocation'],
  },
  {
    title: 'ie.form.step1',
    fields: ['permissions', 'trips', 'registration'],
  },
  {
    title: 'ie.form.step2',
    fields: ['marriedOn', 'citizenship'],
    paths: NATURALISATION_PATHS,
  },
  {
    title: 'ie.form.step3',
    fields: ['workStage', 'employmentStart', 'work'],
    paths: WORK_PATHS,
  },
  {
    title: 'ie.form.step4',
    fields: ['familyStage', 'family'],
    paths: FAMILY_PATHS,
  },
  {
    title: 'ie.form.step5',
    fields: ['stamp5Stage', 'stamp5', 'ltrStage', 'ltr'],
    paths: RESIDENCE_PATHS,
  },
  {
    title: 'ie.form.step6',
    fields: ['euStage', 'eu', 'waStage', 'wa'],
    paths: TREATY_PATHS,
  },
];

const selected = (
  paths: readonly IrelandFullPathwayId[] | undefined,
  draft: Pick<IrelandDraft, 'pathways'>,
) => !paths || paths.some((id) => draft.pathways.includes(id));

export function irelandSteps(draft: IrelandDraft) {
  return steps.flatMap(({ title, paths }, step) =>
    selected(paths, draft) ? [{ step, title }] : [],
  );
}

export function irelandLtrEvidenceScopes(draft: IrelandDraft) {
  if (
    !draft.ltr ||
    draft.ltrStage === 'renewal' ||
    !validDate(draft.simulationDate)
  )
    return undefined;
  const principal = draft.pathways.includes('IE-LTR-PRINCIPAL');
  const family = draft.pathways.includes('IE-LTR-FAMILY');
  if (principal || family)
    return ltrEvidenceScopes(draft.ltr, draft.simulationDate, {
      principal,
      family,
    });
  return undefined;
}

type LtrScopes = ReturnType<typeof irelandLtrEvidenceScopes>;

export function shownField(
  field: IrelandField,
  draft: Pick<IrelandDraft, 'pathways' | 'familyStage' | 'ltrStage'>,
  /** The record the field sits in, for a question shown by a sibling answer. */
  record?: Record<string, unknown>,
  ltrScopes?: LtrScopes,
) {
  if (field.when && record?.[field.when.name] !== field.when.is) return false;
  if (field.ltrEvidence) {
    const scope = record && ltrScopes?.[field.ltrEvidence.timeline].get(record);
    switch (field.ltrEvidence.answer) {
      case 'automatic': return !!scope?.readsAutomatic;
      case 'dependentResidence': return !!scope?.dependentResidence;
      case 'renewalGap': return !!scope?.pending;
    }
  }
  // The family stage decides what the family pathways assess. Without one,
  // independent Stamp 4 assesses the change alone and only the Irish
  // citizen's partner applies for family permission.
  if (field === familyFields.application && !draft.familyStage)
    return draft.pathways.includes('IE-STAMP4-IRISH-FAMILY');
  return selected(field.paths, draft);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// Remove answers to questions the selected pathways do not show, and groups
// left with no answers, as the questionnaire saves them. EU residence does
// not use the Withdrawal Agreement scope.
function prune(
  fields: IrelandFields,
  record: Record<string, unknown>,
  draft: IrelandDraft,
  ltrScopes: LtrScopes,
) {
  const next: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(record)) {
    const field = fields[name];
    if (!field || !shownField(field, draft, record, ltrScopes)) continue;
    if (field.ltrEvidence?.answer === 'automatic') {
      const scope = ltrScopes?.[field.ltrEvidence.timeline].get(record);
      const coverage = ltrCovidCoverage(record, scope);
      if (coverage) next[name] = coverage;
    } else if (field.ltrEvidence?.answer === 'dependentResidence') {
      const starts = ltrDependentResidenceStart(record);
      if (starts !== undefined)
        next[name] = { from: record.from, to: record.to || undefined, starts };
    } else if (field.ltrEvidence?.answer === 'renewalGap') {
      const scope = ltrScopes?.[field.ltrEvidence.timeline].get(record);
      const evidence = ltrRenewalGapEvidence(record, scope);
      if (evidence) next[name] = evidence;
    } else if (field.type === 'group' && isRecord(value)) {
      const answers = prune(field.fields, value, draft, ltrScopes);
      if (Object.keys(answers).length) next[name] = answers;
    } else if (field.type === 'list' && Array.isArray(value))
      next[name] = value.map((row) =>
        isRecord(row) ? prune(field.fields, row, draft, ltrScopes) : row,
      );
    else next[name] = value;
  }
  return next;
}

export function activeIrelandAnswers(draft: IrelandDraft): IrelandDraft {
  const visible = new Set(irelandSteps(draft).map(({ step }) => step));
  const answers: Record<string, unknown> = {};
  for (const step of visible)
    for (const name of steps[step].fields)
      answers[name] = (draft as unknown as Record<string, unknown>)[name];
  const active = prune(
    topFields,
    answers,
    draft,
    irelandLtrEvidenceScopes(draft),
  ) as Partial<IrelandDraft>;
  if (active.eu) {
    const eu = { ...active.eu };
    delete eu.wa;
    active.eu = eu;
  }
  if (draft.draftSelfSufficiencyDate && hasFilingDateAnswers(active.citizenship))
    active.draftSelfSufficiencyDate = draft.draftSelfSufficiencyDate;
  return {
    version: draft.version,
    step: draft.step,
    completed: draft.completed,
    pathways: draft.pathways,
    ...active,
    simulationDate: draft.simulationDate,
  };
}

/**
 * The engine request for one pathway, with only the answers that pathway's
 * questions show: its result does not depend on what else is selected.
 */
export function irelandRequest(
  draft: IrelandDraft,
  pathway: IrelandFullPathwayId,
): IrelandFullRequest {
  const active = activeIrelandAnswers({ ...draft, pathways: [pathway] });
  const request: Partial<IrelandDraft> = { ...active };
  for (const key of [
    'version',
    'step',
    'completed',
    'draftSelfSufficiencyDate',
    'workStage',
    'familyStage',
    'stamp5Stage',
    'ltrStage',
    'euStage',
    'waStage',
  ] as const)
    delete request[key];
  const stage = registrationStage(active, pathway);
  // The family registration stage is read from the family application, and
  // an application group, even empty, makes independent Stamp 4 assess it.
  const familyStage = active.familyStage;
  const application =
    familyStage === 'first' || familyStage === 'renewal'
      ? { ...active.family?.application, registrationStage: familyStage }
      : familyStage === 'application'
        ? { ...active.family?.application }
        : undefined;
  return {
    ...(request as Omit<IrelandDraft, keyof CountryDraft>),
    simulationDate: active.simulationDate,
    pathways: [pathway],
    permissions: active.permissions ?? [],
    trips: active.trips ?? [],
    registration: stage
      ? { ...active.registration, stage }
      : active.registration,
    family: application ? { ...active.family, application } : active.family,
  };
}

// The engine's registration stage comes from the question on the pathway's
// own step. A Stamp 5 or LTR application is marked 'first' so that other
// answers (renewWithPassport, maintenance.renewal) do not turn it into a renewal.
function registrationStage(
  draft: IrelandDraft,
  pathway: IrelandFullPathwayId,
): IrelandRegistration['stage'] {
  switch (pathway) {
    case 'IE-STAMP4-21':
    case 'IE-STAMP4-57':
      return draft.workStage;
    case 'IE-STAMP5':
      return draft.stamp5Stage ?? 'first';
    case 'IE-LTR-PRINCIPAL':
    case 'IE-LTR-FAMILY':
      return draft.ltrStage ?? 'first';
    case 'IE-EU-PERMANENT':
      return draft.euStage;
    case 'IE-WA-PERMANENT':
      return draft.waStage;
  }
}

type Errors = Record<string, TranslationKey>;
const FIRST_REGISTRATION_CHANNELS = [
  'ordinary',
  'spouse-registration',
  'de-facto-overseas',
] as const;
const datetime = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/;
// Later dates in a record must not come before the earlier ones.
const ordered = [
  ['from', 'to'],
  ['from', 'registeredOn'],
  ['departed', 'returned'],
  ['leftOn', 'returnedOn'],
  ['offerFrom', 'offerEnd'],
] as const;

const number = (value: unknown, integer: boolean) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  (!integer || Number.isInteger(value));
// A calendar year, checked as Australia's assessment years are.
const calendarYear = (value: number) =>
  Number.isSafeInteger(value) && value >= 1900 && value <= 2100;

// The same definitions check stored values (type only) and submitted steps
// (required answers and ranges too).
function checkFields(
  fields: IrelandFields,
  record: Record<string, unknown>,
  prefix: string,
  submit: boolean,
  errors: Errors,
  draft: IrelandDraft,
  ltrScopes: LtrScopes,
) {
  for (const [name, field] of Object.entries(fields)) {
    if (submit && !shownField(field, draft, record, ltrScopes)) continue;
    const id = `${prefix}-${name}`;
    const value = record[name];
    // Only a cleared date input leaves ''. Anywhere else '' is not an answer
    // and would read as a clear no, so it fails the type check below.
    if (
      value === undefined ||
      (value === '' &&
        !field.ltrEvidence &&
        (field.type === 'date' || field.type === 'datetime'))
    ) {
      if (submit && field.required)
        errors[id] =
          field.type === 'list' ? 'ie.error.list' : 'ie.error.required';
      continue;
    }
    const range = (ok: boolean) => {
      if (submit && !ok) errors[id] = 'ie.error.number';
    };
    switch (field.type) {
      case 'boolean':
        if (field.ltrEvidence?.answer === 'automatic') {
          if (!isRecord(value) || typeof value.covered !== 'boolean')
            errors[id] = 'ie.error.required';
          else if (
            typeof value.from !== 'string' ||
            typeof value.to !== 'string' ||
            !validDate(value.from) ||
            !validDate(value.to) ||
            value.to < value.from ||
            (value.through !== undefined &&
              (typeof value.through !== 'string' ||
                !validDate(value.through) ||
                value.through <= value.to))
          )
            errors[id] = 'ie.error.date';
        } else if (typeof value !== 'boolean') errors[id] = 'ie.error.required';
        break;
      case 'choice':
        if (field.ltrEvidence?.answer === 'renewalGap') {
          if (!isRecord(value) || !field.options.includes(value.answer as string))
            errors[id] = 'ie.error.required';
          else if (
            ![value.registrationFrom, value.registrationTo, value.from, value.to]
              .every((day) => typeof day === 'string' && validDate(day)) ||
            (value.registrationFrom as string) > (value.registrationTo as string) ||
            (value.registrationTo as string) >= (value.from as string) ||
            (value.from as string) > (value.to as string)
          )
            errors[id] = 'ie.error.date';
        } else if (!field.options.includes(value as string))
          errors[id] = 'ie.error.required';
        break;
      case 'multi':
        if (
          !Array.isArray(value) ||
          new Set(value).size !== value.length ||
          value.some((item) => !field.options.includes(item))
        )
          errors[id] = 'ie.error.required';
        break;
      case 'date':
        if (field.ltrEvidence?.answer === 'dependentResidence') {
          if (
            !isRecord(value) ||
            (value.starts !== false &&
              (typeof value.starts !== 'string' || !validDate(value.starts))) ||
            typeof value.from !== 'string' ||
            !validDate(value.from) ||
            (value.to !== undefined &&
              (typeof value.to !== 'string' ||
                !validDate(value.to) ||
                value.to < value.from))
          )
            errors[id] = 'ie.error.date';
        } else if (typeof value !== 'string' || !validDate(value))
          errors[id] = 'ie.error.date';
        break;
      case 'datetime':
        if (
          typeof value !== 'string' ||
          !datetime.test(value) ||
          Number.isNaN(Date.parse(value))
        )
          errors[id] = 'ie.error.date';
        break;
      case 'number':
      case 'integer':
        if (!number(value, false)) errors[id] = 'ie.error.number';
        else if (submit && field.year && !calendarYear(value as number))
          errors[id] = 'ie.error.year';
        else if (
          submit &&
          field.max !== undefined &&
          (value as number) > field.max
        )
          errors[id] = 'ie.error.fraction';
        else
          range(
            (value as number) >= 0 && number(value, field.type === 'integer'),
          );
        break;
      case 'dates':
      case 'numbers':
        if (!Array.isArray(value)) {
          errors[id] = 'ie.error.required';
          break;
        }
        value.forEach((item, i) => {
          const at = `${id}-${i}`;
          if (item === '') {
            // A row just added has no answer yet.
            if (submit) errors[at] = 'ie.error.required';
          } else if (field.type === 'dates') {
            if (typeof item !== 'string' || !validDate(item))
              errors[at] = 'ie.error.date';
          } else if (!number(item, false) || (submit && item < 0))
            errors[at] = 'ie.error.number';
          else if (submit && field.year && !calendarYear(item))
            errors[at] = 'ie.error.year';
        });
        break;
      case 'group':
        if (isRecord(value))
          checkFields(
            field.fields,
            value,
            id,
            submit,
            errors,
            draft,
            ltrScopes,
          );
        else errors[id] = 'ie.error.required';
        break;
      case 'list':
        if (!Array.isArray(value)) {
          errors[id] = 'ie.error.list';
          break;
        }
        value.forEach((row, i) => {
          if (isRecord(row))
            checkFields(
              field.fields,
              row,
              `${id}-${i}`,
              submit,
              errors,
              draft,
              ltrScopes,
            );
          else errors[id] = 'ie.error.list';
        });
        break;
    }
  }
  for (const [first, last] of ordered) {
    // A question hidden by the pathways or a sibling answer is not checked
    // (the same test as rendering and the share link use).
    if (
      [first, last].some(
        (name) => fields[name] && !shownField(fields[name], draft, record),
      )
    )
      continue;
    const from = record[first];
    const to = record[last];
    if (
      typeof from === 'string' &&
      typeof to === 'string' &&
      validDate(from) &&
      validDate(to) &&
      to < from
    )
      errors[`${prefix}-${last}`] = 'ie.error.order';
  }
}

function checkStep(draft: IrelandDraft, step: number, submit: boolean) {
  const errors: Errors = {};
  const fields = Object.fromEntries(
    steps[step].fields.map((name) => [name, topFields[name]]),
  );
  checkFields(
    fields,
    draft as unknown as Record<string, unknown>,
    'ie',
    submit,
    errors,
    draft,
    submit && step === 5 ? irelandLtrEvidenceScopes(draft) : undefined,
  );
  if (step === 0 && submit && !draft.pathways.length)
    errors['ie-pathways'] = 'ie.error.pathways';
  // The family stage alone decides what is assessed. Only these channels
  // have a first registration after a grant; with any other the engine would
  // assess the application instead. Direct registration as an Irish
  // citizen's spouse is always assessed as a first registration or renewal.
  // Both answers carry the error, so the channel's section opens.
  const stage = draft.familyStage;
  const channel = shownField(familyFields.application, draft)
    ? draft.family?.application?.channel
    : undefined;
  const familyError =
    stage === 'first'
      ? !FIRST_REGISTRATION_CHANNELS.includes(channel as never) &&
        'ie.error.familyFirstChannel'
      : stage !== 'renewal' &&
        channel === 'spouse-registration' &&
        'ie.error.familySpouseRegistration';
  if (step === 4 && submit && familyError) {
    errors['ie-familyStage'] = familyError;
    errors['ie-family-application-channel'] = familyError;
  }
  return errors;
}

// A step the draft does not show has nothing to check.
export function irelandStepErrors(draft: IrelandDraft, step: number) {
  return irelandSteps(draft).some((item) => item.step === step)
    ? checkStep(draft, step, true)
    : {};
}

export const validateIrelandStep = (draft: IrelandDraft) =>
  irelandStepErrors(draft, draft.step);

// A saved or shared result must pass the same visible steps as a new submission.
export function restoreStoredIrelandDraft(
  draft: IrelandDraft,
  forResult = false,
): IrelandDraft {
  const restored = withIrelandFilingDate(draft);
  if (!forResult && !restored.completed) return restored;
  const invalid = irelandSteps(restored).find(
    ({ step }) => Object.keys(checkStep(restored, step, true)).length,
  );
  const completed = !invalid;
  const step = invalid?.step ?? restored.step;
  return restored.completed === completed && restored.step === step
    ? restored
    : { ...restored, completed, step };
}

export function decodeIrelandDraft(
  value: unknown,
  mode: DraftReadMode = false,
): IrelandDraft | undefined {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    typeof value.step !== 'number' ||
    !Number.isInteger(value.step) ||
    value.step < 0 ||
    value.step >= steps.length ||
    typeof value.completed !== 'boolean' ||
    typeof value.simulationDate !== 'string' ||
    !Array.isArray(value.pathways) ||
    new Set(value.pathways).size !== value.pathways.length ||
    !value.pathways.every((id) => IRELAND_PATHWAYS.includes(id))
  )
    return undefined;
  // Share links and the web's own drafts never carry a scope.
  let draft = value as unknown as IrelandDraft;
  if ('scope' in draft) {
    draft = { ...draft };
    delete draft.scope;
  }
  if (
    steps.some((_, step) => Object.keys(checkStep(draft, step, false)).length)
  )
    return undefined;
  const restored = restoreStoredIrelandDraft(draft, !!mode);
  if (!irelandSteps(restored).some(({ step }) => step === restored.step))
    return undefined;
  if (
    !restored.completed &&
    mode !== 'show-correction' &&
    (mode || draft.completed)
  )
    return undefined;
  return restored;
}

// Answers the type check rejects are dropped by question id. A list, date
// list or group whose every answer was dropped is left unanswered; a row
// whose answers were dropped stays.
function keepTyped(
  fields: IrelandFields,
  record: Record<string, unknown>,
  prefix: string,
  errors: Errors,
  dropped: Set<string>,
) {
  const kept = { ...record };
  for (const [name, field] of Object.entries(fields)) {
    const value = record[name];
    if (value === undefined) continue;
    const id = `${prefix}-${name}`;
    const before = dropped.size;
    let next = value;
    // An error on a list of rows names rows that are not records.
    if (errors[id] && !(field.type === 'list' && Array.isArray(value))) {
      dropped.add(id);
      delete kept[name];
      continue;
    }
    if (field.type === 'group' && isRecord(value))
      next = keepTyped(field.fields, value, id, errors, dropped);
    else if (field.type === 'list' && Array.isArray(value)) {
      const rows: unknown[] = [];
      value.forEach((row, i) => {
        if (isRecord(row))
          rows.push(
            keepTyped(field.fields, row, `${id}-${i}`, errors, dropped),
          );
        else dropped.add(`${id}-${i}`);
      });
      next = rows;
    } else if (Array.isArray(value))
      next = value.filter((_, i) => {
        if (!errors[`${id}-${i}`]) return true;
        dropped.add(`${id}-${i}`);
        return false;
      });
    const empty = Array.isArray(next)
      ? !next.length
      : isRecord(next) && !Object.keys(next).length;
    if (empty && dropped.size > before) delete kept[name];
    else kept[name] = next;
  }
  return kept;
}

const samePathways = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((id, index) => id === b[index]);

/**
 * Read a draft the iOS app stored. Unlike share links, it keeps its scope.
 * Answers that no longer fit are dropped and listed, and a finished draft
 * that fails a step is reopened. Nothing is restored from another version
 * or an invalid scope.
 */
export function restoreIrelandDraft(
  value: unknown,
  date: string,
): Restored<IrelandDraft> {
  const scope =
    isRecord(value) && value.scope !== undefined
      ? irelandPathwayList(value.scope)
      : undefined;
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    (value.scope !== undefined && !scope?.length)
  )
    return { status: 'unreadable', dropped: [] };
  const scoped = (draft: IrelandDraft): IrelandDraft => ({
    ...draft,
    ...(scope && { pathways: scope, scope }),
  });
  const intact = decodeIrelandDraft(value);
  const answered = (draft: Partial<IrelandDraft>) =>
    filingDateAnswerFields.filter(
      (field) => draft.citizenship?.[field] !== undefined,
    );
  if (
    intact &&
    (!scope || samePathways(intact.pathways, scope)) &&
    samePathways(answered(intact), answered(value))
  )
    return { status: 'intact', draft: scoped(intact), dropped: [] };

  const dropped = new Set<string>();
  const listed = Array.isArray(value.pathways)
    ? IRELAND_PATHWAYS.filter((id) =>
        (value.pathways as unknown[]).includes(id),
      )
    : [];
  const pathways =
    Array.isArray(value.pathways) &&
    new Set(value.pathways).size === value.pathways.length &&
    listed.length === value.pathways.length
      ? (value.pathways as IrelandFullPathwayId[])
      : listed;
  let draft = { ...value, pathways } as unknown as IrelandDraft;
  delete draft.scope;
  const errors: Errors = {};
  steps.forEach((_, step) =>
    Object.assign(errors, checkStep(draft, step, false)),
  );
  // A date that cannot be read is replaced by the given day.
  if (typeof value.simulationDate !== 'string')
    dropped.add('ie-simulationDate');
  let record = draft as unknown as Record<string, unknown>;
  steps.forEach(({ fields }, step) => {
    record = keepTyped(
      Object.fromEntries(fields.map((name) => [name, topFields[name]])),
      record,
      'ie',
      errors,
      dropped,
    );
    if (
      step === 0 &&
      (pathways !== value.pathways || (scope && !samePathways(pathways, scope)))
    )
      dropped.add('ie-pathways');
  });
  draft = record as unknown as IrelandDraft;
  draft = withIrelandFilingDate(
    scoped({
      ...draft,
      version: 1,
      step: steps.some((_, step) => step === value.step)
        ? (value.step as number)
        : 0,
      completed: value.completed === true,
      simulationDate:
        typeof draft.simulationDate === 'string' ? draft.simulationDate : date,
    }),
  );
  // A debt answer given for another filing date.
  for (const field of answered(value))
    if (draft.citizenship?.[field] === undefined)
      dropped.add(`ie-citizenship-${field}`);
  if (
    draft.completed &&
    irelandSteps(draft).some(
      ({ step }) => Object.keys(checkStep(draft, step, true)).length,
    )
  )
    draft = { ...draft, completed: false };
  return { status: 'partial', draft, dropped: [...dropped] };
}
