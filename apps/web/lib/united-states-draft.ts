import {
  usParoleAdjustmentReturnAnswer,
  usesUsHr1FilingOn,
} from '@uk-immigration/engine/united-states';
import type {
  Locale,
  UsAdmissionAnswers,
  UsFeeAnswers,
  UsFullPathwayId,
  UsFullRequest,
  UsReview,
  UsTravelAnswers,
} from '@uk-immigration/engine';
import type { TranslationKey } from '../i18n';
import type { CountryDraft, DraftReadMode } from './country-module';
import { validDate } from './dates';
import type { Restored } from './machine';
import {
  decisionDateField,
  feeFilingDateField,
  isI485,
  isPermanentResident,
  usPathways,
  usStepDefinitions,
  valueAt,
  type UsAnswers,
  type UsField,
} from './united-states-fields';

type Availability = NonNullable<UsAdmissionAnswers['visaAtDecision']>;
type MonthRow = { month: string; availability: Availability };
type GroundRow = { ground: string; finding: UsReview };
type Tables =
  | 'visaAtFilingByMonth'
  | 'visaAtDecisionByMonth'
  | 'otherInadmissibilityByGround';
// Month and ground tables are edited as rows and become records for the engine.
export type UsAdmissionDraft = Omit<UsAdmissionAnswers, Tables> & {
  i485DecisionOn?: string;
  visaDecisionOn?: string;
  visaAtFilingByMonth?: MonthRow[];
  visaAtDecisionByMonth?: MonthRow[];
  otherInadmissibilityByGround?: GroundRow[];
};
export type UsDraft = CountryDraft &
  Omit<
    Partial<UsFullRequest>,
    'locale' | 'simulationDate' | 'admission' | 'travel' | 'fees'
  > & {
    admission?: UsAdmissionDraft;
    fees?: UsFeeAnswers & {
      feeFilingOn?: string;
      i485FeeFilingOn?: string;
      i829FilingOn?: string;
    };
    travel?: Omit<UsTravelAnswers, 'admission'> & {
      admission?: UsAdmissionDraft;
    };
    /**
     * The one pathway a draft from the iOS app assesses: its pathway is
     * always this one and the pathway question is not asked.
     */
    scope?: UsFullPathwayId[];
  };

type Answers = Record<string, unknown>;
type Errors = Record<string, TranslationKey>;

export const isRecord = (value: unknown): value is Answers =>
  !!value && typeof value === 'object' && !Array.isArray(value);

// A whole month as the month questions write it.
export const usMonth = /^\d{4}-(0[1-9]|1[0-2])$/;

// Each questionnaire assesses one pathway, so a scope is exactly one.
const scopeOf = (value: unknown) =>
  Array.isArray(value) &&
  value.length === 1 &&
  usPathways.includes(value[0] as never)
    ? [value[0] as UsFullPathwayId]
    : undefined;

export function createUnitedStatesDraft(
  date: string,
  scope?: readonly UsFullPathwayId[],
): UsDraft {
  const pathways = scope && scopeOf(scope);
  if (scope && !pathways) throw new Error('Invalid United States scope');
  return {
    version: 1,
    step: 0,
    completed: false,
    simulationDate: date,
    ...(pathways && { pathway: pathways[0], scope: pathways }),
  };
}

export const isRequired = (field: UsField, draft: UsAnswers) =>
  typeof field.required === 'function'
    ? field.required(draft)
    : !!field.required;

export function unitedStatesSteps(draft: UsDraft) {
  return usStepDefinitions.flatMap((definition, step) =>
    step === 0 || (draft.pathway && definition.when(draft))
      ? [
          {
            step,
            title: `us.step.${definition.title}` as TranslationKey,
          },
        ]
      : [],
  );
}

function visibleSections(draft: UsDraft) {
  return unitedStatesSteps(draft).flatMap(({ step }) =>
    usStepDefinitions[step].sections.filter(
      (section) => !section.when || section.when(draft),
    ),
  );
}

// Keep only answers that a visible question asked for, including nested rows.
function pruneRecord(fields: UsField[], record: Answers, draft: UsDraft) {
  const active: Answers = {};
  for (const field of fields) {
    const value = record[field.name];
    if (value === undefined || (field.when && !field.when({ draft, record })))
      continue;
    if (field.type === 'group' && isRecord(value))
      active[field.name] = pruneRecord(field.fields, value, draft);
    else if (field.type === 'list' && Array.isArray(value))
      active[field.name] = value.map((row) =>
        isRecord(row) ? pruneRecord(field.fields, row, draft) : row,
      );
    else active[field.name] = value;
  }
  return active;
}

function mergeAt(target: Answers, path: readonly string[], values: Answers) {
  let record = target;
  for (const key of path) {
    if (!isRecord(record[key])) record[key] = {};
    record = record[key] as Answers;
  }
  Object.assign(record, values);
}

// Older forms used a shared date key. Assign it once using the saved context,
// so editing the application method cannot reinterpret the old value.
export function migrateUnitedStatesDates(draft: UsDraft): UsDraft {
  const { admission, fees } = draft;
  if (isRecord(admission) && 'decisionOn' in admission) {
    const { decisionOn, ...rest } = admission;
    const field = decisionDateField(draft);
    if (field) rest[field] ??= decisionOn;
    draft = { ...draft, admission: rest };
  }
  if (isRecord(fees) && 'filingOn' in fees) {
    const { filingOn, ...rest } = fees;
    rest[feeFilingDateField(draft)] ??= filingOn;
    // Preserve the legacy date for H.R. 1 fees still based on filing.
    if (usesUsHr1FilingOn(draft.pathway, rest)) rest.hr1FilingOn ??= filingOn;
    draft = { ...draft, fees: rest };
  }
  return draft;
}

export function activeUnitedStatesAnswers(input: UsDraft): UsDraft {
  const draft = migrateUnitedStatesDates(input);
  const { version, step, completed, simulationDate } = draft;
  const active: Answers = { version, step, completed, simulationDate };
  // A scoped draft does not ask for its pathway, which is still assessed.
  if (draft.scope) active.pathway = draft.pathway;
  for (const section of visibleSections(draft)) {
    const record = valueAt(draft, section.path);
    if (!isRecord(record)) continue;
    const values = pruneRecord(section.fields, record, draft);
    if (section.path[0] === 'fees') {
      const answer = usParoleAdjustmentReturnAnswer(draft);
      if (answer === undefined) delete values.paroleAdjustmentReturn;
      else values.paroleAdjustmentReturnOn = draft.fees?.paroleGrantedOn;
    }
    if (Object.keys(values).length) mergeAt(active, section.path, values);
  }
  return active as unknown as UsDraft;
}

function admissionRequest({
  i485DecisionOn,
  visaDecisionOn,
  visaAtFilingByMonth,
  visaAtDecisionByMonth,
  otherInadmissibilityByGround,
  ...answers
}: UsAdmissionDraft): UsAdmissionAnswers {
  const months = (rows: MonthRow[]) =>
    Object.fromEntries(rows.map((row) => [row.month, row.availability]));
  return {
    ...answers,
    decisionOn: i485DecisionOn ?? visaDecisionOn,
    ...(visaAtFilingByMonth && {
      visaAtFilingByMonth: months(visaAtFilingByMonth),
    }),
    ...(visaAtDecisionByMonth && {
      visaAtDecisionByMonth: months(visaAtDecisionByMonth),
    }),
    ...(otherInadmissibilityByGround && {
      otherInadmissibilityByGround: Object.fromEntries(
        otherInadmissibilityByGround.map((row) => [row.ground, row.finding]),
      ),
    }),
  };
}

export function unitedStatesRequest(
  draft: UsDraft,
  locale: Locale,
): UsFullRequest {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { version, step, completed, admission, travel, fees, ...answers } =
    activeUnitedStatesAnswers(draft);
  const { feeFilingOn, i485FeeFilingOn, i829FilingOn, ...feeAnswers } =
    fees ?? {};
  return {
    ...answers,
    pathway: answers.pathway!,
    fees: fees && {
      ...feeAnswers,
      filingOn: i485FeeFilingOn ?? i829FilingOn ?? feeFilingOn,
    },
    admission: admission && admissionRequest(admission),
    travel: travel && {
      ...travel,
      admission: travel.admission && admissionRequest(travel.admission),
    },
    locale,
  };
}

function checkFields(
  fields: UsField[],
  record: Answers,
  prefix: string,
  draft: UsDraft,
  submitting: boolean,
  errors: Errors,
) {
  for (const field of fields) {
    if (field.when && !field.when({ draft, record })) continue;
    const id = `${prefix}-${field.name}`;
    // A cleared assessment date is kept as '' so the draft still reads; it
    // is unanswered.
    const value =
      field.name === 'simulationDate' && record[field.name] === ''
        ? undefined
        : record[field.name];
    if (value === undefined || value === '') {
      // The questionnaire writes a blank answer only while a date or number
      // with alternatives is being entered, and as a new row of dates, which
      // is checked below. Any other blank string is rejected on draft read,
      // as on submission.
      const entering =
        !!field.alternatives &&
        (field.type === 'date' ||
          field.type === 'number' ||
          field.type === 'integer');
      if (!submitting && (value === undefined || entering)) continue;
      if (value === '') errors[id] = 'us.error.entered';
      else if (isRequired(field, draft) && field.type === 'group') {
        for (const child of field.fields)
          if (child.required)
            errors[`${id}-${child.name}`] = 'us.error.required';
      } else if (isRequired(field, draft)) errors[id] = 'us.error.required';
      continue;
    }
    if (field.alternatives?.includes(value as never)) continue;
    switch (field.type) {
      case 'group':
        if (isRecord(value))
          checkFields(field.fields, value, id, draft, submitting, errors);
        else errors[id] = 'us.error.required';
        break;
      case 'list':
      case 'dates':
        if (!Array.isArray(value)) {
          errors[id] = 'us.error.required';
          break;
        }
        value.forEach((row: unknown, index) => {
          const rowId = `${id}-${index}`;
          if (field.type === 'dates') {
            if (typeof row !== 'string') errors[id] = 'us.error.required';
            // A new row stays blank until its date is entered.
            else if ((submitting || row !== '') && !validDate(row))
              errors[rowId] = 'us.error.date';
          } else if (field.type === 'list' && isRecord(row))
            checkFields(field.fields, row, rowId, draft, submitting, errors);
          else errors[id] = 'us.error.required';
        });
        break;
      case 'choice':
        if (!field.options.includes(value as never))
          errors[id] = 'us.error.required';
        break;
      case 'review':
        if (!['cleared', 'barred', 'pending'].includes(value as string))
          errors[id] = 'us.error.required';
        break;
      case 'boolean':
        if (typeof value !== 'boolean') errors[id] = 'us.error.required';
        break;
      case 'text':
        if (typeof value !== 'string') errors[id] = 'us.error.required';
        break;
      case 'month':
        if (typeof value !== 'string' || !usMonth.test(value))
          errors[id] = 'us.error.month';
        break;
      case 'date':
        if (typeof value !== 'string' || !validDate(value))
          errors[id] =
            field.name === 'visaDecisionOn'
              ? 'us.error.visaDecisionDate'
              : 'us.error.date';
        break;
      case 'number':
      case 'integer':
        if (typeof value !== 'number' || !Number.isFinite(value))
          errors[id] = 'us.error.number';
        else if (submitting && value < 0 && !field.signed)
          errors[id] = 'us.error.number';
        else if (
          submitting &&
          field.type === 'integer' &&
          !Number.isInteger(value)
        )
          errors[id] = 'us.error.integer';
        break;
    }
  }
}

const date = (value: unknown) =>
  typeof value === 'string' && validDate(value) ? value : undefined;

function checkOrder(
  errors: Errors,
  id: string,
  start: unknown,
  end: unknown,
  error: TranslationKey = 'us.error.order',
) {
  const from = date(start);
  const to = date(end);
  if (from && to && to < from) errors[id] ??= error;
}

// The engine does not use a decision date before the I-485 receipt.
const checkDecision = (admission: UsAdmissionDraft, errors: Errors) =>
  checkOrder(
    errors,
    'us-admission-i485DecisionOn',
    admission.i485FiledOn,
    admission.i485DecisionOn,
    'us.error.decisionBeforeI485',
  );

function checkTrips(draft: UsDraft, errors: Errors) {
  const trips = Array.isArray(draft.trips) ? draft.trips : [];
  const since = isPermanentResident(draft)
    ? date(draft.permanentResident)
    : undefined;
  const periods = trips.map((trip) => ({
    departed: date(trip.departed),
    returned: date(trip.returned),
  }));
  trips.forEach((trip, index) => {
    const id = `us-trips-${index}`;
    const { departed, returned } = periods[index];
    checkOrder(errors, `${id}-returned`, trip.departed, trip.returned);
    if (since && departed && departed < since)
      errors[`${id}-departed`] ??= 'us.error.beforeGreenCard';
    if (
      departed &&
      returned &&
      periods
        .slice(0, index)
        .some(
          (other) =>
            other.departed &&
            other.returned &&
            departed < other.returned &&
            other.departed < returned,
        )
    )
      errors[`${id}-departed`] ??= 'us.error.overlap';
  });
  const principal = date(draft.principalConditional);
  const resident = date(draft.permanentResident);
  if (principal && resident && principal > resident)
    errors['us-principalConditional'] = 'us.error.principalOrder';
}

// The engine combines same-year wage records by period. Records for the same
// wages must not conflict, and without accepted proration the priority-date
// year is assessed from 1 January (SRC-305, 6 USCIS-PM E.4(C)–(D)).
function checkWages(draft: UsDraft, errors: Errors) {
  const employment = draft.employment ?? {};
  const rows = Array.isArray(employment.wageYears) ? employment.wageYears : [];
  // A blank end date in the coverage year runs to the coverage date.
  const coverage =
    date(employment.wagePeriodThrough) ?? date(draft.simulationDate);
  const periods = rows.map((row, index) => {
    const id = `us-employment-wageYears-${index}`;
    if (typeof row.year !== 'number' || !Number.isInteger(row.year))
      return undefined;
    if (row.year < 1000 || row.year > 9999) {
      errors[`${id}-year`] ??= 'us.error.year';
      return undefined;
    }
    const start = `${row.year}-01-01`;
    const end = `${row.year}-12-31`;
    for (const key of ['from', 'through'] as const) {
      const value = date(row[key]);
      if (value && (value < start || value > end))
        errors[`${id}-${key}`] ??= 'us.error.wageYear';
    }
    checkOrder(errors, `${id}-through`, row.from, row.through);
    return {
      id,
      year: row.year,
      from: date(row.from) ?? start,
      through:
        date(row.through) ??
        (coverage?.startsWith(`${row.year}-`) ? coverage : end),
      paid: row.paidUsd,
    };
  });
  periods.forEach((current, index) => {
    if (!current) return;
    for (const other of periods.slice(0, index)) {
      if (!other || other.year !== current.year) continue;
      const overlap =
        current.from <= other.through && other.from <= current.through;
      // Year-to-date records share a start date and end on different days.
      const cumulative =
        current.from === other.from && current.through !== other.through;
      if (overlap && !cumulative)
        errors[`${current.id}-from`] ??= 'us.error.wageOverlap';
      else if (
        cumulative &&
        current.paid !== undefined &&
        other.paid !== undefined &&
        (current.through > other.through
          ? current.paid < other.paid
          : current.paid > other.paid)
      )
        errors[`${current.id}-paidUsd`] ??= 'us.error.wageCumulative';
    }
  });
  const priority = priorityDate(draft);
  const finding = employment.priorityYearProration?.finding;
  if (!priority || priority.endsWith('-01-01') || finding === 'cleared') return;
  const year = Number(priority.slice(0, 4));
  periods.forEach((period, index) => {
    if (period?.year !== year || period.from === `${year}-01-01`) return;
    // Until proration is decided, wages paid from the priority date count;
    // net income is for the whole year. A refusal assesses the whole year.
    if (finding === 'barred' || rows[index].netIncomeUsd !== undefined)
      errors[`${period.id}-from`] ??= 'us.error.wageProration';
  });
}

// Matches the engine's priority date for the petition (8 CFR 204.5(d)). An
// I-140 without a recorded date is dated from its candidate receipt: the
// I-485 receipt when filed together, otherwise the assessment date.
function priorityDate(draft: UsDraft) {
  const employment = draft.employment ?? {};
  const admission = draft.admission;
  const ordinaryPerm =
    (employment.category === 'eb2-perm' || employment.category === 'eb3') &&
    employment.perm !== 'schedule-a';
  const i140 = employment.i140FiledOn ?? admission?.petitionFiledOn;
  const recorded = date(
    (ordinaryPerm
      ? employment.permRecruitment?.laborCertificationFiledOn
      : i140) ?? employment.priorityDate,
  );
  if (
    recorded ||
    ordinaryPerm ||
    admission?.petitionStatus === 'pending' ||
    admission?.petitionStatus === 'approved'
  )
    return recorded;
  const filed =
    admission?.process === 'adjustment'
      ? date(
          admission.i485FiledOn ??
            (admission.i485BasisTransfer
              ? undefined
              : employment.jobPortability?.i485PendingSince),
        )
      : undefined;
  return filed && filed <= draft.simulationDate ? filed : draft.simulationDate;
}

function checkTables(
  admission: UsAdmissionDraft,
  prefix: string,
  errors: Errors,
) {
  for (const [name, key] of [
    ['visaAtFilingByMonth', 'month'],
    ['visaAtDecisionByMonth', 'month'],
    ['otherInadmissibilityByGround', 'ground'],
  ] as const) {
    const rows: Answers[] = Array.isArray(admission[name])
      ? (admission[name] as Answers[])
      : [];
    const seen = new Set<unknown>();
    rows.forEach((row, index) => {
      const id = `${prefix}-${name}-${index}-${key}`;
      if (
        key === 'ground' &&
        typeof row.ground === 'string' &&
        row.ground &&
        !/^(5|6|7|8|9|10)(\(.+\))?$/.test(row.ground)
      )
        errors[id] ??= 'us.error.ground';
      if (seen.has(row[key])) errors[id] ??= 'us.error.duplicate';
      seen.add(row[key]);
    });
  }
}

function checkStep(draft: UsDraft, step: number, submitting: boolean): Errors {
  const errors: Errors = {};
  for (const section of usStepDefinitions[step].sections) {
    if (section.when && !section.when(draft)) continue;
    const record = valueAt(draft, section.path);
    const prefix = ['us', ...section.path].join('-');
    if (record !== undefined && !isRecord(record)) {
      errors[prefix] = 'us.error.required';
      continue;
    }
    checkFields(
      section.fields,
      record ?? {},
      prefix,
      draft,
      submitting,
      errors,
    );
  }
  if (!submitting) return errors;
  const title = usStepDefinitions[step].title;
  if (title === 'status') checkTrips(draft, errors);
  if (title === 'military')
    draft.military?.service?.forEach((period, index) =>
      checkOrder(
        errors,
        `us-military-service-${index}-to`,
        period.from,
        period.to,
      ),
    );
  if (title === 'conditions') {
    const posting = activeUnitedStatesAnswers(draft).conditions?.marriage;
    checkOrder(
      errors,
      'us-conditions-marriage-overseasUntil',
      posting?.overseasFrom,
      posting?.overseasUntil,
    );
  }
  if (title === 'employment') {
    const order = draft.employment?.permRecruitment?.stateJobOrder;
    checkOrder(
      errors,
      'us-employment-permRecruitment-stateJobOrder-through',
      order?.from,
      order?.through,
    );
    checkWages(draft, errors);
  }
  if (title === 'humanitarian' && draft.admission)
    checkDecision(draft.admission, errors);
  if (title === 'process' && draft.admission) {
    checkTables(draft.admission, 'us-admission', errors);
    if (draft.admission.process === 'adjustment')
      checkDecision(draft.admission, errors);
    if (
      draft.admission.process === 'consular' &&
      draft.admission.petitionStatus === 'filed-with-i485'
    )
      errors['us-admission-petitionStatus'] = 'us.error.consularPetition';
  }
  if (title === 'admissibility') {
    if (draft.admission && draft.pathway !== 'US-TRAVEL')
      checkTables(draft.admission, 'us-admission', errors);
    if (draft.travel?.admission && draft.pathway === 'US-TRAVEL')
      checkTables(draft.travel.admission, 'us-travel-admission', errors);
  }
  return errors;
}

// A step the draft does not show has nothing to check.
export function unitedStatesStepErrors(input: UsDraft, step: number) {
  const draft = migrateUnitedStatesDates(input);
  return unitedStatesSteps(draft).some((item) => item.step === step)
    ? checkStep(draft, step, true)
    : {};
}

export const validateUnitedStatesStep = (draft: UsDraft) =>
  unitedStatesStepErrors(draft, draft.step);

// The first visible step a completed draft fails, if any.
export function invalidUnitedStatesStep(input: UsDraft) {
  const draft = migrateUnitedStatesDates(input);
  return unitedStatesSteps(draft).find(
    ({ step }) => Object.keys(checkStep(draft, step, true)).length,
  );
}

export function decodeUnitedStatesDraft(
  value: unknown,
  mode: DraftReadMode = false,
): UsDraft | undefined {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    typeof value.step !== 'number' ||
    !Number.isInteger(value.step) ||
    value.step < 0 ||
    value.step >= usStepDefinitions.length ||
    typeof value.completed !== 'boolean' ||
    typeof value.simulationDate !== 'string' ||
    (value.pathway !== undefined &&
      !usPathways.includes(value.pathway as never))
  )
    return undefined;
  // Share links and the web's own drafts never carry a scope.
  let read = value as unknown as UsDraft;
  if ('scope' in read) {
    read = { ...read };
    delete read.scope;
  }
  // Older answers lack a confirmation tied to this grant.
  if (isRecord(value.fees)) {
    const {
      paroleGrantedOn,
      paroleAdjustmentReturnOn,
      paroleAdjustmentReturn: answer,
    } = value.fees;
    if (answer !== undefined && typeof answer !== 'boolean') return undefined;
    for (const eventDate of [paroleGrantedOn, paroleAdjustmentReturnOn])
      if (
        eventDate !== undefined &&
        (typeof eventDate !== 'string' || !validDate(eventDate))
      )
        return undefined;
  }
  const draft = migrateUnitedStatesDates(read);
  // Stored answers must have the types the questions write.
  if (
    usStepDefinitions.some(
      (_, step) => Object.keys(checkStep(draft, step, false)).length,
    ) ||
    !unitedStatesSteps(draft).some(({ step }) => step === draft.step)
  )
    return undefined;
  const invalid = draft.completed ? invalidUnitedStatesStep(draft) : undefined;
  // Results and shared links need a completed, valid questionnaire.
  if (mode) return draft.completed && !invalid ? draft : undefined;
  return invalid ? { ...draft, completed: false, step: invalid.step } : draft;
}

// Older drafts keep the decision or fee date under a shared key.
const hasSharedDates = (value: Answers) =>
  (isRecord(value.admission) && 'decisionOn' in value.admission) ||
  (isRecord(value.fees) && 'filingOn' in value.fees);

// Answers the type check rejects are dropped by question id. A list, date
// list or group whose every answer was dropped is left unanswered; a row
// whose answers were dropped stays.
function keepTyped(
  fields: UsField[],
  record: Answers,
  prefix: string,
  errors: Errors,
  dropped: Set<string>,
) {
  const kept = { ...record };
  for (const field of fields) {
    const value = record[field.name];
    if (value === undefined) continue;
    const id = `${prefix}-${field.name}`;
    const before = dropped.size;
    const rows =
      (field.type === 'list' || field.type === 'dates') && Array.isArray(value);
    // An error on a list names a row that cannot be read.
    if (errors[id] && !rows) {
      dropped.add(id);
      delete kept[field.name];
      continue;
    }
    let next = value;
    if (field.type === 'group' && isRecord(value))
      next = keepTyped(field.fields, value, id, errors, dropped);
    else if (rows)
      next = (value as unknown[]).flatMap((row, index): unknown[] => {
        const rowId = `${id}-${index}`;
        if (field.type === 'list' && isRecord(row))
          return [keepTyped(field.fields, row, rowId, errors, dropped)];
        if (field.type === 'dates' && typeof row === 'string' && !errors[rowId])
          return [row];
        dropped.add(rowId);
        return [];
      });
    const empty = Array.isArray(next)
      ? !next.length
      : isRecord(next) && !Object.keys(next).length;
    if (empty && dropped.size > before) delete kept[field.name];
    else kept[field.name] = next;
  }
  return kept;
}

// The record at a section's path replaced; undefined removes it.
function withRecord(
  record: Answers,
  [key, ...rest]: readonly string[],
  value: unknown,
): Answers {
  const next = {
    ...record,
    [key]: rest.length
      ? withRecord(isRecord(record[key]) ? record[key] : {}, rest, value)
      : value,
  };
  if (next[key] === undefined) delete next[key];
  return next;
}

/**
 * Read a draft the iOS app stored. Unlike share links, it keeps its scope.
 * Answers that no longer fit are dropped and listed, and a finished draft
 * that fails a step is reopened. Nothing is restored from another version
 * or an invalid scope.
 */
export function restoreUnitedStatesDraft(
  value: unknown,
  date: string,
): Restored<UsDraft> {
  const scope = isRecord(value) ? scopeOf(value.scope) : undefined;
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    (value.scope !== undefined && !scope)
  )
    return { status: 'unreadable', dropped: [] };
  const scoped = (draft: UsDraft): UsDraft =>
    scope ? { ...draft, pathway: scope[0], scope } : draft;
  const strict = decodeUnitedStatesDraft(value);
  const read = strict && scoped(strict);
  if (
    read &&
    (!scope || value.pathway === scope[0]) &&
    read.step === value.step &&
    read.completed === value.completed &&
    !(read.completed && invalidUnitedStatesStep(read))
  )
    return {
      status: hasSharedDates(value) ? 'migrated' : 'intact',
      draft: read,
      dropped: [],
    };

  const dropped = new Set<string>();
  let draft = migrateUnitedStatesDates({ ...value } as unknown as UsDraft);
  delete draft.scope;
  // A scope fixes the pathway; an unknown pathway is dropped.
  const pathway = scope?.[0] ?? scopeOf([value.pathway])?.[0];
  if (value.pathway !== pathway) dropped.add('us-pathway');
  draft = { ...draft, pathway, ...(scope && { scope }) };
  if (!pathway) delete draft.pathway;
  // The parole answers are read with their grant date, also when hidden.
  if (isRecord(draft.fees)) {
    const fees: Answers = { ...draft.fees };
    const readable = (key: string) =>
      fees[key] === undefined ||
      (typeof fees[key] === 'string' && validDate(fees[key]));
    if (!readable('paroleGrantedOn')) {
      dropped.add('us-fees-paroleGrantedOn');
      delete fees.paroleGrantedOn;
    }
    if (
      !readable('paroleAdjustmentReturnOn') ||
      (fees.paroleAdjustmentReturn !== undefined &&
        typeof fees.paroleAdjustmentReturn !== 'boolean')
    ) {
      dropped.add('us-fees-paroleAdjustmentReturn');
      delete fees.paroleAdjustmentReturn;
      delete fees.paroleAdjustmentReturnOn;
    }
    draft = { ...draft, fees };
  }
  const errors: Errors = {};
  usStepDefinitions.forEach((_, step) =>
    Object.assign(errors, checkStep(draft, step, false)),
  );
  let record = draft as unknown as Answers;
  for (const definition of usStepDefinitions)
    for (const section of definition.sections) {
      if (section.when && !section.when(draft)) continue;
      const prefix = ['us', ...section.path].join('-');
      const answers = valueAt(record, section.path);
      if (errors[prefix]) {
        dropped.add(prefix);
        record = withRecord(record, section.path, undefined);
      } else if (isRecord(answers)) {
        const kept = keepTyped(
          section.fields,
          answers,
          prefix,
          errors,
          dropped,
        );
        // A record whose every answer was dropped is left unanswered.
        record = section.path.length
          ? withRecord(
              record,
              section.path,
              Object.keys(kept).length ? kept : undefined,
            )
          : kept;
      }
    }
  draft = record as unknown as UsDraft;
  // A date that cannot be read is replaced by the given day.
  if (typeof draft.simulationDate !== 'string') {
    dropped.add('us-simulationDate');
    draft = { ...draft, simulationDate: date };
  }
  const steps = unitedStatesSteps(draft);
  draft = {
    ...draft,
    version: 1,
    step: steps.some(({ step }) => step === value.step)
      ? (value.step as number)
      : 0,
    completed: value.completed === true,
  };
  const invalid = draft.completed ? invalidUnitedStatesStep(draft) : undefined;
  if (invalid) draft = { ...draft, completed: false, step: invalid.step };
  return { status: 'partial', draft, dropped: [...dropped] };
}

export { isI485 };
