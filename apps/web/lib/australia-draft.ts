import {
  AU_FULL_PATHWAYS,
  australiaActiveVisitorVisas,
  australiaGeneralNoFurtherStayField,
  australiaPaperReturnFeeFields,
  australiaPartnerStandardFeeField,
  australiaVisitorVisaFields,
  evaluateAustraliaFull,
  type AuFullPathId,
  type AuFullRequest,
  type AuSubclass,
  type Locale,
} from '@uk-immigration/engine/australia';
import type { TranslationKey } from '../i18n';
import type { CountryDraft, DraftReadMode } from './country-module';
import {
  assessesCitizenship,
  australiaDraftPathways,
  australiaFieldShown,
  australiaScoped,
  australiaSkillsFields,
  australiaStepRecords,
  australiaUnreadPoints,
  citizenshipExemptionField,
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
  skillsFields,
  step0Fields,
  type AustraliaField,
} from './australia-fields';
import { validDate } from './dates';
import type { Restored } from './machine';

export interface AustraliaDraft
  extends CountryDraft, Omit<AuFullRequest, 'locale' | 'pathways'> {
  noTrips?: boolean;
  /** The original lodgement date of visitor evidence kept by a comparison. */
  visitorEvidenceFrom?: string;
  /**
   * Pathways a scoped draft is locked to (the iOS app's templates): it asks
   * no pathway question and shows, checks and assesses only their answers.
   */
  scope?: AuFullPathId[];
}

export const AUSTRALIA_DRAFT_VERSION = 1;

/** Distinct Australian pathways in assessment order, or undefined. */
export function australiaScopeList(value: unknown): AuFullPathId[] | undefined {
  if (!Array.isArray(value) || !value.length) return undefined;
  const ids = AU_FULL_PATHWAYS.filter((id) => value.includes(id));
  return ids.length === value.length ? ids : undefined;
}

export function createAustraliaDraft(
  date: string,
  scope?: readonly AuFullPathId[],
): AustraliaDraft {
  const pathways = scope && australiaScopeList(scope);
  if (scope && !pathways) throw new Error('Invalid Australia scope');
  return {
    version: AUSTRALIA_DRAFT_VERSION,
    step: 0,
    completed: false,
    simulationDate: date,
    ...(pathways && { scope: pathways }),
  };
}

const stepTitles = [
  'au.form.step0',
  'au.form.step1',
  'au.form.step2',
  'au.form.step3',
  'au.form.step4',
  'au.form.step5',
  'au.form.step6',
] as const;

// The pathways whose answers each step after the basics asks for.
const stepPathways: Record<number, AuFullPathId[]> = {
  2: ['AU-186-TRT', 'AU-186-DE'],
  3: ['AU-189-PT', 'AU-190', 'AU-858'],
  4: ['AU-191', 'AU-191-HK'],
  5: ['AU-PARTNER', 'AU-RRV'],
};

// A scoped draft shows a step when one of its pathways reads an answer there.
const scopedStep = (scope: readonly AuFullPathId[], step: number) =>
  australiaStepRecords.some(
    (records) =>
      records.step === step &&
      records.fields.some((field) =>
        australiaFieldShown(scope, [...records.record, field.name]),
      ),
  );

export function australiaSteps(draft: AustraliaDraft) {
  const { scope } = draft;
  const assessed = australiaDraftPathways(draft);
  return stepTitles.flatMap((title, step) =>
    (
      scope
        ? scopedStep(scope, step)
        : !stepPathways[step] ||
          stepPathways[step].some((id) => assessed.includes(id))
    )
      ? [{ step, title }]
      : [],
  );
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

type Answers = Record<string, unknown>;

/** The record at a path of the draft; [] is the draft itself. */
export function answersAt(draft: object, path: readonly string[]) {
  let record: unknown = draft;
  for (const key of path) record = isRecord(record) ? record[key] : undefined;
  return isRecord(record) ? record : undefined;
}

/** Replace the record at a path, dropping empty records so blank stays unanswered. */
export function withAnswersAt<T extends object>(
  draft: T,
  path: readonly string[],
  record: Answers | undefined,
): T {
  if (!path.length) return { ...record } as T;
  const [key, ...rest] = path;
  const next = rest.length
    ? withAnswersAt(answersAt(draft, [key]) ?? {}, rest, record)
    : record;
  const copy = { ...draft } as Answers;
  if (next && Object.keys(next).length) copy[key] = next;
  else delete copy[key];
  return copy as T;
}

function shownRecord(
  source: Answers,
  fields: AustraliaField[],
  path: string[],
  scope: readonly AuFullPathId[],
) {
  const kept: Answers = {};
  for (const field of fields) {
    const fieldPath = [...path, field.name];
    const value = source[field.name];
    if (value === undefined || !australiaFieldShown(scope, fieldPath)) continue;
    if (field.type === 'group' && isRecord(value)) {
      const record = shownRecord(value, field.fields, fieldPath, scope);
      if (Object.keys(record).length) kept[field.name] = record;
    } else if (field.type === 'union-group' && isRecord(value))
      kept[field.name] = shownRecord(value, field.fields, fieldPath, scope);
    else kept[field.name] = value;
  }
  return kept;
}

/**
 * The answers a scoped draft shows: those its pathways read. Its pathways
 * replace the pathway question; other keys are left out.
 */
export function scopedAnswers(draft: AustraliaDraft): AustraliaDraft {
  const { scope = [] } = draft;
  const { version, step, completed, simulationDate, noTrips } = draft;
  let next: AustraliaDraft = {
    version,
    step,
    completed,
    simulationDate,
    scope,
    ...(noTrips !== undefined && { noTrips }),
  };
  for (const { record, fields } of australiaStepRecords) {
    const source = answersAt(draft, record);
    if (!source) continue;
    next = withAnswersAt(next, record, {
      ...answersAt(next, record),
      ...shownRecord(source, fields, record, scope),
    });
  }
  // An empty nomination list confirms there are none (as cleanDraft keeps it).
  const nominations = answersAt(draft, ['employer', 'nominations']);
  if (
    nominations &&
    !Object.keys(nominations).length &&
    australiaFieldShown(scope, ['employer', 'nominations'])
  )
    next = { ...next, employer: { ...next.employer, nominations: {} } };
  delete next.pathway;
  return { ...next, version, step, completed, simulationDate, scope };
}

// Answers on steps hidden by the selected pathway stay in the local draft.
const stepAnswers: Record<number, (keyof AustraliaDraft)[]> = {
  2: ['employer'],
  3: ['skills', 'innovation'],
  4: ['regional'],
  5: ['partnerApplication', 'partner', 'rrv'],
};

// The answers to assess, with those of both points tests.
function shownAnswers(draft: AustraliaDraft): AustraliaDraft {
  const request = australiaScoped(draft);
  const visible = new Set(australiaSteps(draft).map(({ step }) => step));
  const next = { ...draft };
  delete next.visitorEvidenceFrom;
  for (const [step, keys] of Object.entries(stepAnswers))
    if (!visible.has(Number(step))) for (const key of keys) delete next[key];
  if (!australiaGeneralNoFurtherStayField(request)) delete next.noFurtherStay;
  if (
    !assessesCitizenship(draft) &&
    isRecord(next.citizenship) &&
    citizenshipExemptionField in next.citizenship
  ) {
    const citizenship = { ...next.citizenship };
    delete citizenship[citizenshipExemptionField];
    next.citizenship = citizenship;
  }
  if (Array.isArray(next.visas))
    next.visas = australiaActiveVisitorVisas(request);
  if (next.fees) {
    const paper = australiaPaperReturnFeeFields(request);
    const { evidenceField } = australiaPartnerStandardFeeField(request);
    const fees = { ...next.fees };
    const paperEvidence = fees.paperReturnChargeExemption;
    // Keep evidence for this pathway so a shared comparison can return to its date.
    if (!paper.method) delete fees.paperReturnApplication;
    if (
      !paper.exemption ||
      paperEvidence?.paperReturnChargeExempt === undefined ||
      !paperEvidence.paperReturnChargeEvidenceDate
    )
      delete fees.paperReturnChargeExemption;
    if (evidenceField !== 'partnerOnshoreStandardFeeConfirmedOn')
      delete fees.partnerOnshoreStandardFeeConfirmedOn;
    if (evidenceField !== 'partnerOffshoreStandardFeeConfirmedOn')
      delete fees.partnerOffshoreStandardFeeConfirmedOn;
    next.fees = Object.keys(fees).length ? fees : undefined;
  }
  return draft.scope ? scopedAnswers(next) : next;
}

/** The answers a draft assesses: only those the questionnaire asks for. */
export function activeAustraliaAnswers(draft: AustraliaDraft): AustraliaDraft {
  const next = shownAnswers(draft);
  const points = answersAt(next, ['skills', 'points']);
  const unread = australiaUnreadPoints(draft.simulationDate).filter(
    (name) => points && name in points,
  );
  if (!unread.length) return next;
  const read = { ...points };
  for (const name of unread) delete read[name];
  return withAnswersAt(next, ['skills', 'points'], read);
}

/** The engine request for the answers a draft assesses. */
export function australiaRequest(
  draft: AustraliaDraft,
  locale: Locale,
): AuFullRequest {
  const active = activeAustraliaAnswers(draft);
  return {
    ...australiaScoped(active),
    trips: active.noTrips ? [] : active.trips,
    locale,
  };
}

// A comparison can move the lodgement date to the other points test and back,
// so it keeps the answers to both.
export function comparisonAustraliaAnswers(
  draft: AustraliaDraft,
): AustraliaDraft {
  const next = shownAnswers(draft);
  const from = draft.visitorEvidenceFrom;
  if (next.visas && from && from !== draft.simulationDate) {
    next.visitorEvidenceFrom = from;
    next.visas = australiaActiveVisitorVisas(australiaScoped(draft), from);
  }
  return next;
}

function sharedVisitorConfirmationDates({
  visas = [],
  ...draft
}: AustraliaDraft) {
  const dates = visas.map(() => new Set<string>());
  const collect = (request: AuFullRequest) => {
    request.visas?.forEach((visa, index) => {
      if (visa.visitorWaiver !== 'not-waived') return;
      const { checkedNonGrantDates, nonGrantDates } =
        australiaVisitorVisaFields(request, visa);
      for (const date of checkedNonGrantDates) dates[index].add(date);
      // Keep a dated answer at a same-day grant even when its order is unknown.
      if (
        nonGrantDates.includes(visa.from) &&
        visa.visitorWaiverConfirmedOn?.includes(visa.from)
      )
        dates[index].add(visa.from);
    });
  };
  const request = {
    ...australiaScoped(draft),
    visas,
    trips: draft.noTrips ? [] : draft.trips,
  };
  collect(request);
  // A projected eligibility check can also read a dated answer.
  if (
    visas.some((visa, i) =>
      visa.visitorWaiverConfirmedOn?.some((date) => !dates[i].has(date)),
    )
  )
    evaluateAustraliaFull(request, collect);
  return dates;
}

export function sharedAustraliaAnswers(draft: AustraliaDraft): AustraliaDraft {
  const next = comparisonAustraliaAnswers(draft);
  if (!next.visas) return next;
  const current = activeAustraliaAnswers(draft);
  const original =
    next.visitorEvidenceFrom &&
    activeAustraliaAnswers({
      ...draft,
      simulationDate: next.visitorEvidenceFrom,
    });
  const currentDates = sharedVisitorConfirmationDates(current);
  const originalDates = original
    ? sharedVisitorConfirmationDates(original)
    : undefined;
  let keepsOriginalEvidence = false;
  next.visas.forEach((visa, i) => {
    const active = current.visas![i];
    if (visa.visitorWaiver === 'not-waived') {
      const dates = visa.visitorWaiverConfirmedOn?.filter(
        (date) => currentDates[i].has(date) || originalDates?.[i].has(date),
      );
      // An empty list matters only if assessment checks the negative again.
      if (!dates?.length && !currentDates[i].size) {
        delete visa.visitorWaiver;
        delete visa.visitorWaiverConfirmedOn;
      } else if (dates) visa.visitorWaiverConfirmedOn = dates;
    }
    keepsOriginalEvidence ||=
      visa.visitorApplicationDate !== active.visitorApplicationDate ||
      (visa.visitorWaiver !== undefined &&
        visa.visitorWaiver !== active.visitorWaiver) ||
      visa.visitorWaiverDate !== active.visitorWaiverDate ||
      !!visa.visitorWaiverConfirmedOn?.some(
        (date) => !currentDates[i].has(date),
      );
  });
  if (!keepsOriginalEvidence) delete next.visitorEvidenceFrom;
  return next;
}

type Errors = Record<string, TranslationKey>;

const allPathways = new Set<string>(AU_FULL_PATHWAYS);

// Old drafts recorded a negative at the lodgement(s) they assessed.
export function bindLegacyVisitorNonGrants(draft: AustraliaDraft) {
  return draft.visas?.map((visa) => {
    if (visa.visitorWaiver !== 'not-waived' || visa.visitorWaiverConfirmedOn)
      return visa;
    const dates = australiaVisitorVisaFields(
      australiaScoped(draft),
      visa,
    ).nonGrantDates.filter(validDate);
    return { ...visa, visitorWaiverConfirmedOn: dates };
  });
}

type Shown = (path: string[]) => boolean;
const everyField: Shown = () => true;

function checkFields(
  fields: AustraliaField[],
  record: object,
  prefix: string,
  required: boolean,
  errors: Errors,
  path: string[] = [],
  shown = everyField,
) {
  const answers = record as Record<string, unknown>;
  for (const field of fields) {
    const id = `${prefix}-${field.name}`;
    const fieldPath = [...path, field.name];
    // A scoped draft does not ask what its pathways do not read.
    if (!shown(fieldPath)) continue;
    const value = answers[field.name];
    if (
      value === undefined ||
      (value === '' &&
        field.type !== 'pathway' &&
        field.type !== 'boolean' &&
        field.type !== 'choice' &&
        field.type !== 'status-date' &&
        field.type !== 'union-group')
    ) {
      if (required && field.required) errors[id] = 'au.form.required';
      continue;
    }
    switch (field.type) {
      case 'pathway':
        if (typeof value !== 'string' || !allPathways.has(value))
          errors[id] = 'au.form.required';
        break;
      case 'boolean':
        if (typeof value !== 'boolean') errors[id] = 'au.form.required';
        break;
      case 'choice':
        if (!field.options.some((opt) => opt === value))
          errors[id] = 'au.form.required';
        break;
      case 'date':
        if (typeof value !== 'string' || !validDate(value))
          errors[id] = 'au.error.date';
        break;
      case 'null-date':
        if (value === null) break;
        if (typeof value !== 'string' || !validDate(value))
          errors[id] = 'au.error.date';
        break;
      case 'status-date':
        if (field.literals.some((lit) => lit === value)) break;
        if (typeof value !== 'string' || !validDate(value))
          errors[id] = 'au.error.date';
        break;
      case 'number':
      case 'integer':
        if (
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          (required && value < 0)
        )
          errors[id] = 'au.form.numberError';
        else if (
          required &&
          field.type === 'integer' &&
          !Number.isSafeInteger(value)
        )
          errors[id] = 'au.form.integerError';
        break;
      case 'scores':
        if (
          !Array.isArray(value) ||
          value.length !== 4 ||
          value.some(
            (n) =>
              n !== null &&
              (typeof n !== 'number' ||
                !Number.isFinite(n) ||
                (required && n < 0)),
          )
        )
          errors[id] = 'au.form.numberError';
        else if (required && value.includes(null))
          errors[id] = 'au.form.scoresError';
        break;
      case 'year-list':
        // An unfinished row can be blank or partly typed.
        if (!Array.isArray(value)) errors[id] = 'au.form.required';
        else
          value.forEach((y, i) => {
            if (y === null && !required) return;
            if (
              typeof y !== 'number' ||
              !Number.isFinite(y) ||
              (required && (!Number.isSafeInteger(y) || y < 1900 || y > 2100))
            )
              errors[`${id}-${i}`] = 'au.form.yearError';
          });
        break;
      case 'group':
        if (isRecord(value))
          checkFields(
            field.fields,
            value,
            id,
            required,
            errors,
            fieldPath,
            shown,
          );
        else errors[id] = 'au.form.required';
        break;
      case 'union-group':
        if (field.literals.some((lit) => lit === value)) break;
        if (isRecord(value))
          checkFields(
            field.fields,
            value,
            id,
            required,
            errors,
            fieldPath,
            shown,
          );
        else errors[id] = 'au.form.required';
        break;
      case 'list':
        if (!Array.isArray(value)) {
          errors[id] = 'au.form.required';
          break;
        }
        value.forEach((row, i) => {
          if (isRecord(row))
            checkFields(
              field.fields,
              row,
              `${id}-${i}`,
              required,
              errors,
              fieldPath,
              shown,
            );
          else errors[id] = 'au.form.required';
        });
        break;
    }
  }
}

export function checkAustraliaStep(
  input: AustraliaDraft,
  step: number,
  submitting: boolean,
): Errors {
  // A scoped draft checks only the answers its pathways read.
  const { scope } = input;
  const draft = scope ? scopedAnswers(input) : input;
  const shown: Shown = (path) => australiaFieldShown(scope, path);
  const errors: Errors = {};
  // Date order is checked on submission; an unfinished draft can hold a
  // temporary reversal and still be restored.
  const order = (
    id: string,
    start?: unknown,
    end?: unknown,
    key: TranslationKey = 'au.error.order',
  ) => {
    if (
      submitting &&
      typeof start === 'string' &&
      typeof end === 'string' &&
      validDate(start) &&
      validDate(end) &&
      end < start
    )
      errors[id] ??= key;
  };
  // s22(2): someone born in Australia may have no first arrival.
  const bornInAustralia =
    assessesCitizenship(draft) &&
    isRecord(draft.citizenship) &&
    draft.citizenship[citizenshipExemptionField] === 'born-in-australia';
  switch (step) {
    case 0:
      checkFields(step0Fields, draft, 'au', submitting, errors, [], shown);
      if (isRecord(draft.citizenship) && assessesCitizenship(draft))
        checkFields(
          citizenshipExemptionFields,
          draft.citizenship,
          'au-citizenship',
          submitting,
          errors,
          ['citizenship'],
          shown,
        );
      order('au-dateOfBirth', draft.dateOfBirth, draft.simulationDate);
      order(
        'au-firstArrival',
        draft.dateOfBirth,
        draft.firstArrival,
        'au.error.beforeBirth',
      );
      if (Array.isArray(draft.visas)) {
        draft.visas.forEach((visa, i) => {
          if (!isRecord(visa)) return;
          order(`au-visas-${i}-to`, visa.from, visa.to);
          const confirmed = visa.visitorWaiverConfirmedOn;
          if (
            confirmed !== undefined &&
            (!Array.isArray(confirmed) ||
              !confirmed.every(
                (date) => typeof date === 'string' && validDate(date),
              ))
          )
            errors[`au-visas-${i}-visitorWaiver`] = 'au.error.date';
        });
      }
      if (Array.isArray(draft.trips)) {
        draft.trips.forEach((trip, i) => {
          if (!isRecord(trip)) return;
          order(`au-trips-${i}-returned`, trip.departed, trip.returned);
          if (
            submitting &&
            validDate(trip.departed) &&
            !(!draft.firstArrival && bornInAustralia) &&
            (!draft.firstArrival ||
              !validDate(draft.firstArrival) ||
              trip.departed < draft.firstArrival)
          ) {
            errors[`au-trips-${i}-departed`] = 'au.error.beforeArrival';
          }
        });
      }
      break;
    case 1:
      if (draft.english !== undefined) {
        if (!isRecord(draft.english)) errors['au-english'] = 'au.form.required';
        else
          checkFields(
            englishFields,
            draft.english,
            'au-english',
            submitting,
            errors,
            ['english'],
            shown,
          );
      }
      if (
        draft.secondInstalmentPaid !== undefined &&
        typeof draft.secondInstalmentPaid !== 'boolean'
      ) {
        errors['au-secondInstalmentPaid'] = 'au.form.required';
      }
      if (draft.fees !== undefined) {
        if (!isRecord(draft.fees)) errors['au-fees'] = 'au.form.required';
        else
          checkFields(
            feeFields,
            draft.fees,
            'au-fees',
            submitting,
            errors,
            ['fees'],
            shown,
          );
      }
      break;
    case 2:
      if (draft.employer !== undefined) {
        if (!isRecord(draft.employer))
          errors['au-employer'] = 'au.form.required';
        else {
          checkFields(
            employerCommonFields,
            draft.employer,
            'au-employer',
            submitting,
            errors,
            ['employer'],
            shown,
          );
          order(
            'au-employer-assessment-expires',
            draft.employer.assessment?.issued,
            draft.employer.assessment?.expires,
          );
          const noms = draft.employer.nominations;
          if (noms !== undefined) {
            if (!isRecord(noms))
              errors['au-employer-nominations'] = 'au.form.required';
            else {
              for (const stream of nominationStreams) {
                const nom = noms[stream];
                if (nom !== undefined) {
                  const prefix = `au-employer-nominations-${stream}`;
                  if (!isRecord(nom)) errors[prefix] = 'au.form.required';
                  else {
                    checkFields(
                      nominationFields,
                      nom,
                      prefix,
                      submitting,
                      errors,
                      ['employer', 'nominations', stream],
                      shown,
                    );
                    order(`${prefix}-approved`, nom.lodged, nom.approved);
                  }
                }
              }
            }
          }
        }
      }
      break;
    case 3:
      if (draft.skills !== undefined) {
        if (!isRecord(draft.skills)) errors['au-skills'] = 'au.form.required';
        else {
          // The other points test's answers are kept but not asked: only
          // their types are checked, when a draft is read.
          checkFields(
            submitting ? australiaSkillsFields(draft) : skillsFields,
            draft.skills,
            'au-skills',
            submitting,
            errors,
            ['skills'],
            shown,
          );
          order(
            'au-skills-assessment-expires',
            draft.skills.assessment?.issued,
            draft.skills.assessment?.expires,
          );
          for (const id of ['AU-189-PT', 'AU-190'] as const) {
            const invitation = draft.skills.invitations?.[id];
            if (isRecord(invitation))
              order(
                `au-skills-invitations-${id}-deadline`,
                invitation.issued,
                invitation.deadline,
              );
          }
        }
      }
      if (draft.innovation !== undefined) {
        if (!isRecord(draft.innovation))
          errors['au-innovation'] = 'au.form.required';
        else {
          checkFields(
            innovationFields,
            draft.innovation,
            'au-innovation',
            submitting,
            errors,
            ['innovation'],
            shown,
          );
          if (isRecord(draft.innovation.invitation)) {
            order(
              'au-innovation-invitation-deadline',
              draft.innovation.invitation.issued,
              draft.innovation.invitation.deadline,
            );
          }
        }
      }
      break;
    case 4:
      if (draft.regional !== undefined) {
        if (!isRecord(draft.regional))
          errors['au-regional'] = 'au.form.required';
        else
          checkFields(
            regionalFields,
            draft.regional,
            'au-regional',
            submitting,
            errors,
            ['regional'],
            shown,
          );
      }
      break;
    case 5: {
      checkFields(
        [partnerApplicationField],
        draft,
        'au',
        submitting,
        errors,
        [],
        shown,
      );
      if (draft.partner !== undefined) {
        if (!isRecord(draft.partner)) errors['au-partner'] = 'au.form.required';
        else
          checkFields(
            partnerFields,
            draft.partner,
            'au-partner',
            submitting,
            errors,
            ['partner'],
            shown,
          );
      }
      if (draft.rrv !== undefined) {
        if (!isRecord(draft.rrv)) errors['au-rrv'] = 'au.form.required';
        else
          checkFields(
            rrvFields,
            draft.rrv,
            'au-rrv',
            submitting,
            errors,
            ['rrv'],
            shown,
          );
      }
      break;
    }
    case 6:
      if (draft.citizenship !== undefined) {
        if (!isRecord(draft.citizenship))
          errors['au-citizenship'] = 'au.form.required';
        else
          checkFields(
            citizenshipFields,
            draft.citizenship,
            'au-citizenship',
            submitting,
            errors,
            ['citizenship'],
            shown,
          );
      }
      if (draft.publicInterest !== undefined) {
        if (!isRecord(draft.publicInterest))
          errors['au-publicInterest'] = 'au.form.required';
        else
          checkFields(
            publicInterestFields,
            draft.publicInterest,
            'au-publicInterest',
            submitting,
            errors,
            ['publicInterest'],
            shown,
          );
      }
      break;
  }
  return errors;
}

export function validateAustraliaStep(draft: AustraliaDraft): Errors {
  return checkAustraliaStep(draft, draft.step, true);
}

// The earlier single-page form had exactly these fields and no version.
const legacyFormKeys = new Set([
  'simulationDate',
  'dateOfBirth',
  'firstArrival',
  'visas',
  'trips',
  'sponsoredFullTime',
  'partner',
  'partnerLodged',
  'partnerStream',
  'longTermRelationship',
  'hongKong',
  'regionalSince',
]);

// Migrate a legacy time-only AuForm into a versioned full AustraliaDraft.
export function migrateLegacyAuForm(
  value: Record<string, unknown>,
): AustraliaDraft | undefined {
  if (
    !Object.keys(value).every((key) => legacyFormKeys.has(key)) ||
    typeof value.simulationDate !== 'string' ||
    typeof value.partner !== 'boolean' ||
    typeof value.hongKong !== 'boolean' ||
    (value.partnerStream !== undefined &&
      value.partnerStream !== 'onshore' &&
      value.partnerStream !== 'offshore') ||
    !Array.isArray(value.visas) ||
    !Array.isArray(value.trips)
  )
    return undefined;
  const visas = value.visas.flatMap((v) => {
    if (
      !isRecord(v) ||
      typeof v.subclass !== 'string' ||
      typeof v.from !== 'string'
    )
      return [];
    return [
      {
        subclass: v.subclass as AuSubclass,
        from: v.from,
        ...(typeof v.to === 'string' && v.to ? { to: v.to } : {}),
      },
    ];
  });
  const trips = value.trips.flatMap((t) => {
    if (
      !isRecord(t) ||
      typeof t.departed !== 'string' ||
      typeof t.returned !== 'string'
    )
      return [];
    return [{ departed: t.departed, returned: t.returned }];
  });
  const stream =
    value.partnerStream === 'offshore' ? 'offshore' : ('onshore' as const);
  const lodged =
    typeof value.partnerLodged === 'string' && validDate(value.partnerLodged)
      ? value.partnerLodged
      : undefined;
  const regionalSince =
    typeof value.regionalSince === 'string' && validDate(value.regionalSince)
      ? value.regionalSince
      : undefined;
  const draft: AustraliaDraft = {
    version: 1,
    step: 0,
    completed: validDate(value.simulationDate),
    simulationDate: value.simulationDate,
    ...(typeof value.dateOfBirth === 'string' && value.dateOfBirth
      ? { dateOfBirth: value.dateOfBirth }
      : {}),
    ...(typeof value.firstArrival === 'string' && value.firstArrival
      ? { firstArrival: value.firstArrival }
      : {}),
    visas,
    trips,
    ...(typeof value.sponsoredFullTime === 'boolean'
      ? { sponsoredFullTime: value.sponsoredFullTime }
      : {}),
    ...(value.partner
      ? lodged
        ? {
            partnerApplication: {
              lodged,
              stream,
              ...(typeof value.longTermRelationship === 'boolean'
                ? { longTermRelationship: value.longTermRelationship }
                : {}),
            },
          }
        : { partner: { stream } }
      : {}),
    ...(value.hongKong
      ? {
          hongKongPassport: true,
          hongKongPrimaryVisaTerms: true,
          ...(regionalSince
            ? { regional: { hongKongOnlySince: regionalSince } }
            : {}),
        }
      : {}),
  };
  return draft;
}

export function decodeAustraliaDraft(
  value: unknown,
  mode: DraftReadMode = false,
): AustraliaDraft | undefined {
  if (!isRecord(value)) return undefined;
  if (!('version' in value)) {
    const migrated = migrateLegacyAuForm(value);
    return migrated && decodeAustraliaDraft(migrated, mode);
  }
  // Share links and web drafts are not scoped: a scoped draft opens as a
  // plain one.
  const draft = { ...value };
  delete draft.scope;
  return readDraft(draft, mode);
}

function readDraft(
  value: Answers,
  mode: DraftReadMode,
): AustraliaDraft | undefined {
  if (
    value.version !== AUSTRALIA_DRAFT_VERSION ||
    typeof value.step !== 'number' ||
    !Number.isInteger(value.step) ||
    value.step < 0 ||
    value.step >= stepTitles.length ||
    typeof value.completed !== 'boolean' ||
    typeof value.simulationDate !== 'string' ||
    (value.noTrips !== undefined && typeof value.noTrips !== 'boolean') ||
    (value.visitorEvidenceFrom !== undefined &&
      (typeof value.visitorEvidenceFrom !== 'string' ||
        !validDate(value.visitorEvidenceFrom)))
  )
    return undefined;

  const draft = value as unknown as AustraliaDraft;
  const visible = australiaSteps(draft);
  if (!visible.some((s) => s.step === draft.step)) return undefined;

  for (let step = 0; step < stepTitles.length; step++) {
    if (Object.keys(checkAustraliaStep(draft, step, false)).length > 0)
      return undefined;
  }
  const restored = draft.visas
    ? { ...draft, visas: bindLegacyVisitorNonGrants(draft) }
    : draft;

  if (draft.completed) {
    for (const { step } of visible) {
      if (Object.keys(checkAustraliaStep(draft, step, true)).length > 0) {
        if (mode === 'show-correction') {
          return { ...restored, completed: false, step };
        }
        return undefined;
      }
    }
  }

  return restored;
}

// A lenient read (drafts the iOS app stored) drops each answer the strict
// read would reject, by question id. A list, group or year list whose every
// entry was dropped is left unanswered, not confirmed empty.
interface Reader {
  dropped: Set<string>;
  reject(id: string): undefined;
}

// Kept only if something is left, or nothing was given.
const leftOrBlank = <T extends object>(kept: T, given: object) =>
  Object.keys(kept).length || !Object.keys(given).length ? kept : undefined;

// Types whose blank answer the strict read rejects.
const noBlank = new Set([
  'pathway',
  'boolean',
  'choice',
  'status-date',
  'union-group',
]);

function cleanField(
  field: AustraliaField,
  value: unknown,
  id: string,
  read: Reader,
): unknown {
  if (value === undefined) return undefined;
  if (value === '')
    return noBlank.has(field.type) ? read.reject(id) : undefined;
  const date = typeof value === 'string' && validDate(value);
  switch (field.type) {
    case 'pathway':
      return typeof value === 'string' && allPathways.has(value)
        ? value
        : read.reject(id);
    case 'boolean':
      return typeof value === 'boolean' ? value : read.reject(id);
    case 'choice':
      return field.options.some((option) => option === value)
        ? value
        : read.reject(id);
    case 'date':
      return date ? value : read.reject(id);
    case 'null-date':
      return value === null || date ? value : read.reject(id);
    case 'status-date':
      return date || field.literals.some((literal) => literal === value)
        ? value
        : read.reject(id);
    case 'number':
    case 'integer':
      return typeof value === 'number' && Number.isFinite(value)
        ? value
        : read.reject(id);
    case 'scores':
      if (
        !Array.isArray(value) ||
        value.length !== 4 ||
        !value.every(
          (n) => n === null || (typeof n === 'number' && Number.isFinite(n)),
        )
      )
        return read.reject(id);
      return value.some((n) => n !== null) ? value : undefined;
    case 'year-list': {
      if (!Array.isArray(value)) return read.reject(id);
      const years = value.filter(
        (year, index) =>
          year === null ||
          (typeof year === 'number' && Number.isFinite(year)) ||
          read.reject(`${id}-${index}`),
      );
      return leftOrBlank(years, value);
    }
    case 'group': {
      if (!isRecord(value)) return read.reject(id);
      return leftOrBlank(cleanRecord(field.fields, value, id, read), value);
    }
    case 'union-group':
      if (field.literals.some((literal) => literal === value)) return value;
      // Details chosen and left blank are still details.
      return isRecord(value)
        ? cleanRecord(field.fields, value, id, read)
        : read.reject(id);
    case 'list': {
      if (!Array.isArray(value)) return read.reject(id);
      const rows: Answers[] = [];
      value.forEach((row, index) => {
        const rowId = `${id}-${index}`;
        if (!isRecord(row)) return read.reject(rowId);
        const cleaned = cleanRecord(field.fields, row, rowId, read);
        // The lodgement dates a visitor visa's non-grant was confirmed for.
        const confirmed = row.visitorWaiverConfirmedOn;
        if (confirmed !== undefined) {
          if (
            Array.isArray(confirmed) &&
            confirmed.every((day) => typeof day === 'string' && validDate(day))
          )
            cleaned.visitorWaiverConfirmedOn = confirmed;
          else read.reject(`${rowId}-visitorWaiver`);
        }
        rows.push(cleaned);
      });
      return leftOrBlank(rows, value);
    }
  }
}

function cleanRecord(
  fields: AustraliaField[],
  value: Answers,
  prefix: string,
  read: Reader,
) {
  const record: Answers = {};
  for (const field of fields) {
    const cleaned = cleanField(
      field,
      value[field.name],
      `${prefix}-${field.name}`,
      read,
    );
    if (cleaned !== undefined) record[field.name] = cleaned;
  }
  return record;
}

function cleanDraft(
  value: Answers,
  scope: AuFullPathId[] | undefined,
  today: string,
  read: Reader,
): AustraliaDraft {
  const step = value.step;
  const day = value.simulationDate;
  let draft: AustraliaDraft = {
    version: AUSTRALIA_DRAFT_VERSION,
    step:
      typeof step === 'number' &&
      Number.isInteger(step) &&
      step >= 0 &&
      step < stepTitles.length
        ? step
        : 0,
    completed: value.completed === true,
    simulationDate:
      typeof day === 'string' && (!day || validDate(day))
        ? day
        : (read.reject('au-simulationDate') ?? today),
    ...(scope && { scope }),
  };
  if (value.noTrips !== undefined) {
    if (typeof value.noTrips === 'boolean') draft.noTrips = value.noTrips;
    else read.reject('au-noTrips');
  }
  if (
    typeof value.visitorEvidenceFrom === 'string' &&
    validDate(value.visitorEvidenceFrom)
  )
    draft.visitorEvidenceFrom = value.visitorEvidenceFrom;
  // A scoped draft asks no pathway question.
  if (value.pathway !== undefined) {
    if (
      !scope &&
      typeof value.pathway === 'string' &&
      allPathways.has(value.pathway)
    )
      draft.pathway = value.pathway as AuFullPathId;
    else read.reject('au-pathway');
  }
  for (const { record, fields } of australiaStepRecords) {
    // A record that is not one is dropped at its first level.
    let source: unknown = value;
    for (
      let depth = 0;
      depth < record.length && source !== undefined;
      depth++
    ) {
      if (!isRecord(source)) {
        source = undefined;
        break;
      }
      source = source[record[depth]];
      if (source !== undefined && !isRecord(source)) {
        read.reject(['au', ...record.slice(0, depth + 1)].join('-'));
        source = undefined;
      }
    }
    if (!isRecord(source)) continue;
    const cleaned = cleanRecord(
      fields.filter(
        ({ name }) =>
          record.length || !['simulationDate', 'pathway'].includes(name),
      ),
      source,
      ['au', ...record].join('-'),
      read,
    );
    draft = record.length
      ? withAnswersAt(draft, record, {
          ...answersAt(draft, record),
          ...cleaned,
        })
      : { ...draft, ...cleaned };
  }
  // An empty nomination list confirms there are none.
  const nominations = answersAt(value, ['employer', 'nominations']);
  if (nominations && !Object.keys(nominations).length)
    draft = {
      ...draft,
      employer: { ...draft.employer, nominations: {} },
    };
  return draft;
}

// A finished draft must still pass every step it shows.
const failsStep = (draft: AustraliaDraft) =>
  australiaSteps(draft).some(
    ({ step }) => Object.keys(checkAustraliaStep(draft, step, true)).length > 0,
  );

/**
 * Read a draft the iOS app stored. Unlike share links, it keeps its scope.
 * Answers that no longer fit are dropped and listed by question id, and a
 * finished draft that fails a step it shows is reopened. The earlier
 * unversioned form converts as on the web. Nothing is restored from another
 * version or an invalid scope.
 */
export function restoreAustraliaDraft(
  value: unknown,
  today: string,
): Restored<AustraliaDraft> {
  if (!isRecord(value)) return { status: 'unreadable', dropped: [] };
  if (!('version' in value)) {
    const migrated = migrateLegacyAuForm(value);
    if (!migrated) return { status: 'unreadable', dropped: [] };
    const restored = restoreAustraliaDraft(migrated, today);
    return restored.status === 'intact'
      ? { ...restored, status: 'migrated' }
      : restored;
  }
  const scope =
    value.scope === undefined ? undefined : australiaScopeList(value.scope);
  if (
    value.version !== AUSTRALIA_DRAFT_VERSION ||
    (value.scope !== undefined && !scope)
  )
    return { status: 'unreadable', dropped: [] };
  const read: Reader = {
    dropped: new Set(),
    reject(id) {
      this.dropped.add(id);
      return undefined;
    },
  };
  const draft = cleanDraft(value, scope, today, read);
  const unscoped = { ...value };
  delete unscoped.scope;
  const intact =
    !read.dropped.size &&
    readDraft({ ...unscoped, ...(scope && { scope }) }, false);
  if (intact) return { status: 'intact', draft: intact, dropped: [] };
  if (draft.completed && failsStep(draft)) draft.completed = false;
  return {
    status: 'partial',
    draft: draft.visas
      ? { ...draft, visas: bindLegacyVisitorNonGrants(draft) }
      : draft,
    dropped: [...read.dropped],
  };
}
