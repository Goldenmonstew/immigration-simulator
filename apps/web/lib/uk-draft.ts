import type { PersonTimeline } from '@uk-immigration/engine';
import {
  asylumSupportRepaymentNames,
  skilledWorkerTier2TransitionRates,
  isSkilledWorkerNationalRateId,
  resettlementSchemeNames,
  routeNames,
  sustainedActivityNames,
} from '@uk-immigration/policy-data';
import type { DraftReadMode } from './country-module';
import { nationalityFromInput } from './country-names';
import {
  activePersonDraft,
  activePrincipal,
  activeUkAnswers,
  type Draft,
  familyMaintenanceInputErrors,
  needsPrincipal,
  screeningKeys,
  screeningRisk,
  simulationScreening,
  steps,
  stepSequence,
  ukStudentFundsInputErrors,
  validateStep,
  validDate,
} from './questionnaire';

// The questionnaire finishes at a "yes" to a short-circuit question;
// otherwise every screening question was answered. A blank is not a "no".
function screeningAnswered(screening: Draft['screening']) {
  return (
    screeningRisk(screening) ||
    screeningKeys.every((key) => screening[key] !== '')
  );
}

// The step to correct in a finished draft: the applicant's screening, then
// the principal (step 9), whose details a dependant must have completed
// unless their screening stopped the questionnaire. Without principal
// details (a comparison dated into a dependant period) the engine reports
// the principal's conditions as to be confirmed.
function unansweredStep(draft: Draft) {
  if (!screeningAnswered(draft.screening)) return 1;
  if (
    screeningRisk(draft.screening) ||
    !needsPrincipal(draft) ||
    !draft.principal
  )
    return;
  const screening = draft.principalScreening;
  if (
    !screening ||
    !screeningAnswered(screening) ||
    (draft.principalCompleted !== true && !screeningRisk(screening))
  )
    return 9;
}

/**
 * The steps whose answers are assessed: the applicant's, then those of a
 * principal who counts (within step 9). Neither past an answer that ends the
 * questionnaire.
 */
export function assessedSteps(
  draft: Draft,
): Pick<Draft, 'step' | 'principalStep'>[] {
  if (screeningRisk(draft.screening)) return [{ step: 0 }, { step: 1 }];
  const own = stepSequence({ ...draft, principalStep: undefined });
  const principal = !activePrincipal(draft)
    ? []
    : screeningRisk(draft.principalScreening)
      ? [0, 1]
      : stepSequence({ ...draft, principalStep: 0 });
  return [
    ...own.map((step) => ({ step })),
    ...principal.map((principalStep) => ({ step: 9, principalStep })),
  ];
}

/**
 * Where to correct a finished draft with an amount or date it cannot be
 * assessed on: the first step whose own check finds something.
 */
function faultyStep(draft: Draft) {
  if (!validDate(draft.simulationDate)) return { step: 8 };
  return assessedSteps(draft).find(
    (at) =>
      Object.keys(
        validateStep(
          activePersonDraft({ ...draft, principalStep: undefined, ...at }),
        ),
      ).length,
  );
}

// Until task 240 Safari did not match a typed name such as 中国 and stored
// the text itself. Text that matches no country is left for the field's error.
// Text in an amount that is no number was stored as null: it is unanswered.
function readBack(draft: Draft): Draft {
  const read = (person: PersonTimeline) => ({
    ...person,
    nationality: nationalityFromInput(person.nationality) ?? person.nationality,
    ...(person.familyMaintenance && {
      familyMaintenance: withoutNull(person.familyMaintenance),
    }),
  });
  return {
    ...draft,
    timeline: read(draft.timeline),
    ...(draft.principal && { principal: read(draft.principal) }),
  };
}
const withoutNull = <T extends object>(answers: T): T =>
  Object.fromEntries(
    Object.entries(answers)
      .filter(([, value]) => value !== null)
      .map(([key, value]) => [key, obj(value) ? withoutNull(value) : value]),
  ) as T;

/**
 * Without the blank tax years, such as 0-1 or 200-01, once added while the
 * year of the date was being typed. One with an amount is still refused.
 */
const withoutPartYears = (person: unknown) =>
  obj(person) && Array.isArray(person.incomeYears)
    ? {
        ...person,
        incomeYears: person.incomeYears.filter(
          (row) =>
            !obj(row) ||
            typeof row.taxYear !== 'string' ||
            taxYear(row.taxYear) ||
            (row.earnings ?? row.partnerEarnings ?? row.assumed) !== undefined,
        ),
      }
    : person;

export function decodeUkDraft(
  value: unknown,
  mode: DraftReadMode = false,
): Draft | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const draft = {
    ...value,
    timeline: withoutPartYears((value as Draft).timeline),
    ...((value as Draft).principal !== undefined && {
      principal: withoutPartYears((value as Draft).principal),
    }),
  } as Draft;
  // Check the containers needed to reopen external input in the questionnaire.
  const { timeline, principalScreening } = draft;
  if (
    draft.version !== 1 ||
    !Number.isInteger(draft.step) ||
    draft.step < 0 ||
    draft.step >= steps.length ||
    typeof draft.completed !== 'boolean' ||
    !dateField(draft.simulationDate) ||
    !screeningKeys.every((key) =>
      ['', 'yes', 'no'].includes(draft.screening?.[key]),
    ) ||
    !validTimeline(timeline) ||
    (draft.principal !== undefined && !validTimeline(draft.principal)) ||
    (principalScreening !== undefined &&
      (!principalScreening ||
        !screeningKeys.every((key) =>
          ['', 'yes', 'no'].includes(principalScreening[key]),
        ))) ||
    (draft.principalCompleted !== undefined &&
      typeof draft.principalCompleted !== 'boolean') ||
    (draft.principalStep !== undefined &&
      (!Number.isInteger(draft.principalStep) ||
        draft.principalStep < 0 ||
        draft.principalStep > 7 ||
        !draft.principal ||
        !draft.principalScreening))
  )
    return undefined;
  const read = readBack(draft);
  const step = draft.completed ? unansweredStep(draft) : undefined;
  if (step === undefined && (!draft.completed || assessable(draft)))
    return read;
  if (mode !== 'show-correction') return undefined;
  const at = step === undefined ? faultyStep(draft) : { step };
  return (
    at && {
      ...read,
      completed: false,
      principalStep: undefined,
      ...at,
      ...(at.step === 9 && { principalCompleted: false }),
    }
  );
}

/**
 * Whether a finished questionnaire can be assessed: on its simulation date,
 * with the amounts in the answers it shows. Hidden ones were not checked, nor
 * were those after an answer that ended it early, which nothing reads.
 */
function assessable(draft: Draft) {
  if (simulationScreening(draft).blocked) return true;
  if (!validDate(draft.simulationDate)) return false;
  const { timeline, principal } = activeUkAnswers(draft);
  return [timeline, principal].every(
    (person) => !person || validAmounts(person),
  );
}

type Row = Record<string, unknown>;
// Date inputs hold a full date or nothing yet.
const dateField = (value: unknown) =>
  value === '' || (typeof value === 'string' && validDate(value));
const optional = (value: unknown, check: (value: unknown) => boolean) =>
  value === undefined || check(value);
const amount = (value: unknown) =>
  typeof value === 'number' && Number.isFinite(value);
const oneOf = (values: readonly string[]) => (value: unknown) =>
  values.includes(value as string);
const route = oneOf(Object.keys(routeNames));
const bool = (value: unknown) => typeof value === 'boolean';
const obj = (value: unknown): value is Row =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const nonnegative = (value: unknown) => amount(value) && (value as number) >= 0;
const filingDate = (value: unknown) =>
  typeof value === 'string' && validDate(value);

const childBirth = (value: unknown) =>
  obj(value) &&
  optional(value.bornInUk, bool) &&
  optional(value.birthCertificate, bool) &&
  optional(
    value.filing,
    (filing) =>
      obj(filing) &&
      filingDate(filing.date) &&
      optional(filing.notIndependent, bool) &&
      optional(filing.care, bool) &&
      optional(
        filing.otherParent,
        oneOf([
          'SETTLED_OR_BRITISH',
          'SETTLING_WITH_CHILD',
          'SOLE_SURVIVING_OR_RESPONSIBILITY',
          'SERIOUS_AND_COMPELLING',
          'NONE',
        ]),
      ),
  );

const fiveYearFiling = (value: unknown) =>
  obj(value) &&
  filingDate(value.date) &&
  optional(value.appliedBefore, bool) &&
  optional(value.careEarnings, bool);
const fiveYear = (value: unknown) =>
  obj(value) &&
  fiveYearFiling(value) &&
  optional(value.refused, bool) &&
  optional(
    value.refusedAssumed,
    (assumed) => assumed === true && value.refused === false,
  ) &&
  optional(
    value.filings,
    (filings) => Array.isArray(filings) && filings.every(fiveYearFiling),
  );

const transitionSocs = skilledWorkerTier2TransitionRates.rows.map(
  ({ previousSoc }) => previousSoc,
);
const rowE = (value: unknown) =>
  obj(value) &&
  filingDate(value.date) &&
  optional(value.qualifying, bool) &&
  optional(
    value.transitionSoc,
    (soc) => soc === false || oneOf(transitionSocs)(soc),
  ) &&
  optional(value.weeklyHours, (hours) => nonnegative(hours) && hours !== 0) &&
  optional(value.eligiblePay, nonnegative) &&
  optional(value.eligibleAllowances, nonnegative) &&
  optional(value.cappedPay, nonnegative) &&
  optional(
    value.nationalPayRateId,
    (id) => typeof id === 'string' && isSkilledWorkerNationalRateId(id),
  ) &&
  optional(value.nationalFte, (fte) => nonnegative(fte) && fte !== 0) &&
  optional(value.sameSponsor, bool) &&
  optional(value.payPeriodsMet, bool);

// A tax year as the questionnaire writes it, such as 2025-26.
const taxYear = (value: unknown) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}$/.test(value) &&
  (Number(value.slice(0, 4)) + 1) % 100 === Number(value.slice(5));
const incomeYear = (row: Row, earnings = nonnegative) =>
  taxYear(row.taxYear) &&
  optional(row.earnings, earnings) &&
  optional(row.partnerEarnings, earnings);

const studentFunds = (value: unknown) =>
  obj(value) && !Object.keys(ukStudentFundsInputErrors(value)).length;
const familyMaintenance = (value: unknown) =>
  obj(value) && !Object.keys(familyMaintenanceInputErrors(value)).length;

/** Whether the amounts are ones the questionnaire accepts. */
const validAmounts = (person: PersonTimeline) =>
  person.incomeYears.every((row) => incomeYear({ ...row })) &&
  person.episodes.every(
    (episode) =>
      optional(episode.skilledWorkerRowE, rowE) &&
      optional(episode.studentFunds, studentFunds),
  ) &&
  optional(person.familyMaintenance, familyMaintenance);

/**
 * The answers with an amount each question accepts in place of every number,
 * and of the null left by text that is none: for an unfinished questionnaire,
 * as for the earnings below.
 */
const withAnyAmount = (value: unknown): unknown =>
  amount(value) || value === null
    ? 1
    : obj(value)
      ? Object.fromEntries(
          Object.entries(value).map(([key, item]) => [
            key,
            withAnyAmount(item),
          ]),
        )
      : value;

// The type of every field in each list row, as the questionnaire writes it.
const rowChecks: Record<string, (row: Row) => boolean> = {
  episodes: (row) =>
    route(row.route) &&
    oneOf(['MAIN', 'DEPENDANT'])(row.role) &&
    dateField(row.validFrom) &&
    dateField(row.validTo) &&
    optional(row.recordedTo, dateField) &&
    optional(row.planned, (value) => value === true) &&
    optional(row.socCode, (v) => typeof v === 'string') &&
    optional(row.salary, amount) &&
    optional(row.retainedTier2Application, bool) &&
    optional(row.skilledWorkerRowE, (v) => rowE(withAnyAmount(v))) &&
    optional(row.studentFunds, (v) => studentFunds(withAnyAmount(v))),
  absences: (row) => dateField(row.from) && dateField(row.to),
  // Until it is finished, an amount can be one the questionnaire will ask to
  // correct.
  incomeYears: (row) =>
    incomeYear(row, amount) &&
    optional(row.assumed, (value) => obj(value) && incomeYear(value)),
  benefits: (row) =>
    typeof row.benefitType === 'string' &&
    dateField(row.from) &&
    optional(row.to, dateField),
  relationships: (row) =>
    oneOf(['PARTNER', 'PARENT', 'CHILD'])(row.type) &&
    oneOf(['BRITISH_CITIZEN', 'SETTLED', 'OTHER'])(row.otherPartyStatus),
  criminalRecord: (row) => dateField(row.date),
  immigrationBreaches: (row) =>
    oneOf([
      'OVERSTAYING',
      'CONDITION_BREACH',
      'DECEPTION',
      'FRUSTRATING_CONTROLS',
      'ILLEGAL_ENTRY',
    ])(row.type) && dateField(row.date),
};

function validTimeline(value: unknown): boolean {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const timeline = value as Record<string, unknown>;
  if (
    !dateField(timeline.dateOfBirth) ||
    Object.entries(rowChecks).some(
      ([key, check]) =>
        !Array.isArray(timeline[key]) ||
        !timeline[key].every(
          (row: unknown) =>
            !!row && typeof row === 'object' && check(row as Row),
        ),
    ) ||
    !optional(timeline.takenAsSettledOn, dateField) ||
    !optional(timeline.skilledWorkerSettledChild, bool) ||
    !optional(timeline.skilledWorkerChildBirth, childBirth) ||
    !optional(timeline.skilledWorkerFiveYear, fiveYear) ||
    (timeline.settled !== undefined &&
      (!dateField((timeline.settled as Row)?.date) ||
        !route((timeline.settled as Row)?.route)))
  )
    return false;
  const settled = timeline.settled as Record<string, unknown> | undefined;
  const exception = timeline.englishFifteenYearException as
    Record<string, unknown> | undefined;
  return !(
    typeof timeline.dateOfBirth !== 'string' ||
    typeof timeline.nationality !== 'string' ||
    ![
      'episodes',
      'absences',
      'incomeYears',
      'benefits',
      'relationships',
      'criminalRecord',
      'immigrationBreaches',
    ].every(
      (key) =>
        Array.isArray(timeline[key]) &&
        timeline[key].every(
          (row: unknown) =>
            row !== null && typeof row === 'object' && !Array.isArray(row),
        ),
    ) ||
    !(timeline.episodes as Record<string, unknown>[]).every(
      (episode) =>
        (episode.dependantOf === undefined ||
          ['PARTNER', 'PARENT', 'RELATIVE'].includes(
            episode.dependantOf as string,
          )) &&
        (episode.immigrationSalaryList === undefined ||
          typeof episode.immigrationSalaryList === 'boolean') &&
        (episode.sponsorshipCertificateDate === undefined ||
          (typeof episode.sponsorshipCertificateDate === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(episode.sponsorshipCertificateDate))) &&
        (episode.skilledWorkerSponsorshipException === undefined ||
          ['OPTION_D', 'OPTION_I', 'TEMPORARY_SHORTAGE_LIST'].includes(
            episode.skilledWorkerSponsorshipException as string,
          )) &&
        (episode.resettlementScheme === undefined ||
          Object.keys(resettlementSchemeNames).includes(
            episode.resettlementScheme as string,
          )) &&
        (episode.sustainedActivity === undefined ||
          Object.keys(sustainedActivityNames).includes(
            episode.sustainedActivity as string,
          )) &&
        (episode.globalTalentEndorsement === undefined ||
          [
            'RESEARCH_BODY',
            'ARTS_COUNCIL_ENGLAND',
            'TECH_NATION',
            'PRIZE',
          ].includes(episode.globalTalentEndorsement as string)) &&
        (episode.globalTalentCriteria === undefined ||
          ['EXCEPTIONAL_TALENT', 'EXCEPTIONAL_PROMISE'].includes(
            episode.globalTalentCriteria as string,
          )) &&
        (episode.familyPermission === undefined ||
          ['PARTNER_FIVE_YEAR', 'PARTNER_TEN_YEAR', 'PARENT'].includes(
            episode.familyPermission as string,
          )) &&
        (episode.innovatorSettlementEndorser === undefined ||
          ['NON_LEGACY', 'LEGACY_SAME', 'LEGACY_DIFFERENT'].includes(
            episode.innovatorSettlementEndorser as string,
          )) &&
        (episode.innovatorSettlementCriteria === undefined ||
          (Array.isArray(episode.innovatorSettlementCriteria) &&
            episode.innovatorSettlementCriteria.every((criterion) =>
              [
                'INVESTMENT',
                'CUSTOMERS',
                'RESEARCH_AND_IP',
                'REVENUE',
                'EXPORT_REVENUE',
                'JOBS',
                'JOBS_WITH_SALARY',
              ].includes(criterion),
            ))) &&
        (episode.privateLifeRoute === undefined ||
          ['CHILD', 'YOUNG_ADULT', 'ADULT'].includes(
            episode.privateLifeRoute as string,
          )),
    ) ||
    !(timeline.immigrationBreaches as Record<string, unknown>[]).every(
      (breach) =>
        breach.article31 === undefined || typeof breach.article31 === 'boolean',
    ) ||
    (timeline.asylumSupportRepayment !== undefined &&
      !Object.keys(asylumSupportRepaymentNames).includes(
        timeline.asylumSupportRepayment as string,
      )) ||
    (timeline.protectionStatusRevoked !== undefined &&
      typeof timeline.protectionStatusRevoked !== 'boolean') ||
    (timeline.cashSavings !== undefined &&
      (typeof timeline.cashSavings !== 'number' ||
        !Number.isFinite(timeline.cashSavings) ||
        timeline.cashSavings < 0)) ||
    (timeline.partnerSpecifiedBenefit !== undefined &&
      typeof timeline.partnerSpecifiedBenefit !== 'boolean') ||
    !optional(timeline.familyMaintenance, (value) =>
      familyMaintenance(withAnyAmount(value)),
    ) ||
    (exception !== undefined &&
      (!exception ||
        typeof exception.applicationDate !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(exception.applicationDate) ||
        !['B1', 'B2'].includes(exception.teacherAssessedAgainst as string))) ||
    !['english', 'lifeInTheUk', 'settled'].every(
      (key) =>
        timeline[key] === undefined ||
        (timeline[key] !== null &&
          typeof timeline[key] === 'object' &&
          !Array.isArray(timeline[key])),
    ) ||
    (settled !== undefined &&
      (typeof settled.date !== 'string' || typeof settled.route !== 'string'))
  );
}
