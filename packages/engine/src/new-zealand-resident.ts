import type { SourceRef } from '@uk-immigration/policy-data';
import {
  newZealand2026_11,
  nzResidentParameters as p,
} from '@uk-immigration/policy-data/new-zealand';
import type { CountryCheck, CountryPathway } from './country-result';
import { addDays, addMonths, addYears, daysBetween } from './dates';
import {
  all,
  any,
  atLeast,
  atMost,
  createNzContext,
  not,
  type NzContext,
  type NzDependantAnswers,
} from './new-zealand-checks';
import {
  newZealandTimeline,
  nzMixedReturnDepartures,
  nzTripAwayOn,
  type NzPathway,
  type NzTimeline,
  type NzTrip,
} from './new-zealand';
import { Days, HORIZON_YEARS, afterYears } from './pilot';

const time = newZealand2026_11.values;
const travel = p.travel.value;
const commitment = p.commitment.value;
const grant = p.citizenship.value;
const conviction = p.conviction.value;
const ref = (id: string, locator: string): SourceRef[] => [
  { srcId: id, locator },
];

type Commitment =
  'tax' | 'investment' | 'legacy-investment' | 'business' | 'base';

interface TravelEvidence {
  action?: 'initial' | 'variation' | 'subsequent';
  firstEntryClass?: 'standard' | 'pacific-quota' | 'aip-child';
  parentFirstEntry?: 'completed' | { deadline: string };
  parentTravelEnd?: string;
  /** Location when the visa was granted, including grants on a departure day. */
  grantLocation?: 'onshore' | 'offshore';
  /** First entry on this visa, including a confirmed return after a same-day grant. Null means no entry yet. */
  firstResidentEntry?: string | null;
  /** Current location if an open trip has no return date yet. */
  currentlyInNz?: boolean;
  passportCoversInitialConditions?: boolean;
  restrictedEntry?: boolean;
  variationBasis?:
    | 'ordinary'
    | 'australian'
    | 'partner'
    | 'secondment'
    | 'old-investor'
    | 'aip'
    | 'held-investment'
    | 'held-business';
  previouslyUsedAustralianVariation?: boolean;
  nzCitizenPartnerSupportsInWriting?: boolean;
  sameOngoingSponsoredPartnership?: boolean;
  genuineCohabitationMonths?: number;
  employerConfirmsSecondmentAndResidence?: boolean;
  /** Total including the period applied for. */
  totalSecondmentYears?: number;
  /** RV3.20.15, RV4.20.15: the day the qualifying investment was made. */
  investmentMadeOn?: string;
  /** Held at the qualifying amount since then, within the rules for funds. */
  investmentKeptToDate?: boolean;
  /** RV3.20.20, RV4.20.20: founded, purchased or the qualifying share bought. */
  businessAcquiredOn?: string;
  businessTradingMonths?: number;
  businessAccountsCertified?: boolean;
  taxConfirmedForAnnualVariation?: boolean;
  conditionsCompliedWithToDate?: boolean;
  /** The principal's underlying eligibility or confirmed varied travel end, RV1.20. */
  principalQualifiesForTravel?: boolean;
  /** Facts at the date of expiry, distinct from today's circumstances. */
  atExpiry?: {
    eligibleForPrv?: boolean;
    /** INZ-confirmed or independently established eligibility at expiry. */
    variation?: 'none' | '14-days' | '12-months' | '24-months';
    secondmentQualified?: boolean;
    noEntryRestrictions?: boolean;
    conditionsCompliedWith?: boolean;
    taxResidenceConfirmed?: boolean;
  };
  filipinoDairyExceptionClaimed?: boolean;
}

interface PrvEvidence {
  category?:
    | 'ordinary'
    | 'migrant-investor'
    | 'parent-retirement'
    | 'active-investor-plus';
  /** For a former holder, the day their resident visa ceased to be valid. */
  expiredOn?: string;
  role?: 'principal' | 'linked' | 'independent' | 'independent-review';
  australianPrvBasis?: 'on-arrival' | 'other';
  australianPrvGrantedOn?: string;
  australianPrvVerifiedOn?: string;
  australianPrvLapsedOn?: string;
  firstAustralianPrvVisaOn?: string;
  principalHoldsPrv?: boolean;
  /** Completion confirmed by INZ, or no such conditions. */
  conditions?:
    'none' | 'confirmed' | 'compliant-pending' | 'outstanding' | 'breached';
  deportationLiability?: 'none' | 'liable' | 'suspended';
  furtherPoliceEvidence?:
    'not-requested' | 'provided' | 'requested-outstanding';
  formerResidentIssue?:
    'none' | 'false-identity' | 'deportation-notice' | 'other-adverse';
  /** Additional claimed routes; an empty list explicitly rules all four out. */
  otherCommitments?: Commitment[];
  taxResidenceConfirmedForWholePeriod?: boolean;
  taxResidencePeriodEnd?: string;
  treatyResidentElsewhere?: boolean;
  treatyResidencePeriodEnd?: string;
  qualifyingNzInvestmentNzd?: number;
  investmentMonthsAfterGrant?: number;
  oldBusinessInvestorConditionsMet?: boolean;
  businessFoundedOrPurchased?: boolean;
  businessSharePercent?: number;
  successfulBusinessMonthsImmediatelyBeforeApplication?: number;
  successfulBusinessPeriodEnd?: string;
  goingConcernAccountsCertified?: boolean;
  goingConcernAccountsPeriodEnd?: string;
  /** An empty list confirms the original resident visa included no family. */
  includedFamilyDaysInTwoYears?: number[];
  includedFamilyDaysPeriodEnd?: string;
  homePurchasedOn?: string;
  stillOwnAndOccupyFamilyHome?: boolean;
  qualifyingEmploymentMonthsInTwoYears?: number;
  qualifyingEmploymentPeriodEnd?: string;
}

export const nzPrvWindowEnds = {
  taxResidenceConfirmedForWholePeriod: 'taxResidencePeriodEnd',
  treatyResidentElsewhere: 'treatyResidencePeriodEnd',
  successfulBusinessMonthsImmediatelyBeforeApplication:
    'successfulBusinessPeriodEnd',
  goingConcernAccountsCertified: 'goingConcernAccountsPeriodEnd',
  includedFamilyDaysInTwoYears: 'includedFamilyDaysPeriodEnd',
  qualifyingEmploymentMonthsInTwoYears: 'qualifyingEmploymentPeriodEnd',
} as const;

// SRC-676 RV2.5.20(a)(i): the window applies to each included person's days.
export function nzPrvFamilyDaysAreWindowed(value: unknown): boolean {
  return Array.isArray(value) && value.length > 0;
}

export function nzWindowMatches(
  windowEnd: unknown,
  on: string,
  answeredOn = on,
) {
  return (windowEnd ?? answeredOn) === on;
}

interface CitizenshipEvidence {
  ageAtDecision?: number;
  parentCitizenOrAboutToBe?: boolean;
  fullCapacity?: boolean;
  capacityException?: 'referred' | 'granted' | 'declined';
  entitlementConfirmed?: boolean;
  /** Resident visas granted on each arrival as an Australian citizen or permanent resident (R5.30.1). */
  australianBasis?:
    'none' | 'australian-citizen' | 'australian-permanent-resident';
  /** First resident visa granted on arrival on that basis. */
  firstAustralianResidentVisaOn?: string;
  presenceException?: 'none' | 'exceptional' | 'realm' | 'crown-service';
  exceptionalResidentDaysInWindow?: number;
  specialPresenceAcceptedByDia?: boolean;
  character?:
    | 'clear'
    | 'old-conviction'
    | 'pending-charge'
    | 'protection-order-in-force'
    | 'protection-order-discharged'
    | 'other-adverse';
  /** Most serious unshielded prison term; includes the possible term of an indefinite sentence. */
  longestPrisonYears?: number;
  lastShortSentenceOrParoleOn?: string;
  lastNonCustodialConvictionOn?: string;
  demeritPoints?: number;
  ministerialConvictionException?: 'requested' | 'granted';
  overseasMonthsRecent?: number;
  overseasMonthsLong?: number;
  foreignPoliceEvidence?:
    'provided' | 'not-requested' | 'requested-outstanding';
  understandsResponsibilities?: boolean;
  testExemptionConfirmed?: boolean;
  english?:
    'evidenced' | 'waived' | 'interview' | 'waiver-requested' | 'insufficient';
  residenceIntent?:
    | 'nz-or-realm'
    | 'documented-overseas-service'
    | 'accompany-citizen-in-service'
    | 'long-trip'
    | 'emigrate';
  identityDocumentsAndWitness?: boolean;
  oath?: 'willing' | 'exempt' | 'unwilling';
  feeCategory?: 'standard' | 'samoa-s7a';
}

export interface NzResidentAnswers {
  travel?: TravelEvidence;
  prv?: PrvEvidence;
  citizenship?: CitizenshipEvidence;
}

export function nzAustralianPrvApplies(
  record: {
    nonPrincipal?: unknown;
    residentVisa?: { category?: unknown };
    permanentResidentVisa?: string;
  },
  evidence: { role?: unknown; category?: unknown },
  on: string,
) {
  return (
    !hasDate(record.permanentResidentVisa, on) &&
    (evidence.category === undefined || evidence.category === 'ordinary') &&
    (record.residentVisa?.category === undefined ||
      record.residentVisa.category === 'general') &&
    (evidence.role === 'principal' ||
      evidence.role === 'independent' ||
      (evidence.role === undefined && record.nonPrincipal !== true))
  );
}

export function nzAustralianPrvDatesApply(evidence: {
  australianPrvBasis?: unknown;
}) {
  return evidence.australianPrvBasis === 'on-arrival';
}

const isLinkedPrv = (
  record: { nonPrincipal?: unknown },
  evidence: { role?: unknown },
) =>
  evidence.role === 'linked' ||
  (record.nonPrincipal === true && !evidence.role);

const isInvestorPrv = (
  record: { residentVisa?: { category?: string } },
  evidence: { category?: unknown },
) =>
  evidence.category === 'active-investor-plus' ||
  evidence.category === 'migrant-investor' ||
  evidence.category === 'parent-retirement' ||
  (record.residentVisa?.category?.startsWith('aip-') ?? false);

export function nzPrvCommitmentsApply(
  record: {
    nonPrincipal?: unknown;
    residentVisa?: { category?: string };
    permanentResidentVisa?: string;
  },
  evidence: { role?: unknown; category?: unknown },
  on: string,
) {
  return (
    !hasDate(record.permanentResidentVisa, on) &&
    !isLinkedPrv(record, evidence) &&
    !isInvestorPrv(record, evidence)
  );
}

export function nzTravelUsesPrvCommitments(
  travel: { action?: unknown; variationBasis?: unknown },
  record: { nonPrincipal?: unknown },
  evidence: { role?: unknown },
) {
  return (
    travel.action === 'variation' &&
    (travel.variationBasis === 'partner' ||
      travel.variationBasis === 'secondment') &&
    !isLinkedPrv(record, evidence) &&
    (evidence.role
      ? evidence.role !== 'independent-review'
      : record.nonPrincipal === false)
  );
}

// The Australian basis questions matter to every variation: whether the
// visa is still valid (RV3.1), whether the holder qualifies for a permanent
// resident visa (RV3.20.5, RV3.20.10) and when the current resident visa was
// granted (RV3.20.1).
export function nzTravelUsesAustralianBasis(travel: { action?: unknown }) {
  return travel.action === 'variation';
}

type CommitmentCounts = [number | undefined, number | undefined];

const hasDate = (d: string | undefined, by: string) =>
  d === undefined ? undefined : d <= by;

export const nzAlreadyHoldsPrv = (granted: string | undefined, on: string) =>
  hasDate(granted, on) === true;

export const nzJointPrvIncludesMember = (relation: unknown) =>
  relation === 'partner' || relation === 'child';

export const nzJointPrvAssessesMemberRole = (role: unknown) =>
  !!role && role !== 'independent-review';

function inferFirstResidentDay(
  req: NzContext['time'],
  t: TravelEvidence,
  openTripMayCoverGrant: boolean,
) {
  const granted = req.residentVisa?.granted;
  if (!granted) return undefined;
  if (t.grantLocation === 'onshore') return granted;
  if (req.firstArrival && req.firstArrival > granted) return req.firstArrival;
  const trip = req.trips?.find(
    (trip) =>
      (trip.departed === granted && trip.returned !== granted) ||
      nzTripAwayOn(trip, granted),
  );
  if (trip) {
    if (trip.departed < granted || t.grantLocation === 'offshore')
      return trip.returned;
    // R5.66.5(b): on the departure day either ordering is possible.
    if (
      t.firstResidentEntry === granted ||
      t.firstResidentEntry === trip.returned
    )
      return t.firstResidentEntry;
    return undefined;
  }
  // Without a return after grant, the current absence could already have begun at grant.
  if (
    openTripMayCoverGrant &&
    !req.trips?.some(
      ({ returned }) =>
        returned !== undefined &&
        granted < returned &&
        returned <= req.simulationDate,
    )
  )
    return undefined;
  if (t.grantLocation === 'offshore')
    return req.firstArrival === granted ||
      req.trips?.some((trip) => trip.returned === granted)
      ? granted
      : undefined;
  return req.firstArrival && req.trips ? granted : undefined;
}

function residentRecord(
  ctx: NzContext,
  a: NzResidentAnswers,
  answeredOn = ctx.date,
) {
  const mixedReturns = nzMixedReturnDepartures(ctx.time.trips);
  // Conflicting movements cannot establish absence, re-entry or presence.
  const req = mixedReturns.size ? { ...ctx.time, trips: undefined } : ctx.time;
  const t = a.travel ?? {};
  const granted = req.residentVisa?.granted;
  const trips = req.trips;
  const tripOnDate = trips?.find(
    (trip) =>
      trip.departed <= ctx.date &&
      (trip.returned === undefined || ctx.date <= trip.returned),
  );
  // A completed-trip list alone cannot tell us whether the person has left again.
  const given =
    not(ctx.answers.residenceFiling?.filingFromOverseas) ?? t.currentlyInNz;
  // The answer speaks for the day it was given. For an application on a
  // later date the listed trips say where the person is, as projected dates
  // assume (nzLocationOn).
  const answeredInNz =
    answeredOn === ctx.date
      ? given
      : nzLocationOn(trips ?? [], answeredOn, given, ctx.date);
  const onshore =
    answeredInNz ??
    (tripOnDate
      ? tripOnDate.departed === ctx.date || tripOnDate.returned === ctx.date
      : req.firstArrival && req.firstArrival >= ctx.date
        ? req.firstArrival === ctx.date
        : undefined);
  const openTrip = onshore === false && !tripOnDate;
  let deadline =
    granted && t.firstEntryClass === 'standard'
      ? addDays(afterYears(granted, time.firstEntryYears.value), -1)
      : undefined;
  if (granted && t.firstEntryClass === 'pacific-quota')
    deadline = addDays(addMonths(granted, travel.quotaEntryMonths), -1);
  if (t.firstEntryClass === 'aip-child')
    deadline =
      typeof t.parentFirstEntry === 'object'
        ? t.parentFirstEntry.deadline
        : undefined;
  // R5.66.1(c), R5.66.5(c), RV1.5(b): an unused offshore visa would already
  // have lapsed the day after its first-entry deadline.
  const expiredOn = a.prv?.expiredOn;
  const lapsedAfterFirstEntryWindow =
    deadline &&
    expiredOn &&
    expiredOn <= ctx.date &&
    expiredOn > addDays(deadline, 1);
  const inferredFirst = inferFirstResidentDay(
    req,
    t,
    onshore !== true && !tripOnDate && !lapsedAfterFirstEntryWindow,
  );
  const first =
    t.firstResidentEntry === null
      ? undefined
      : (t.firstResidentEntry ?? inferredFirst);
  const entryValid =
    first && granted
      ? first === granted ||
        (t.firstEntryClass === 'aip-child' &&
          t.parentFirstEntry === 'completed') ||
        (deadline === undefined ? undefined : first <= deadline)
      : undefined;
  const end =
    req.travelConditionsEnd ??
    (t.firstEntryClass === 'aip-child'
      ? t.parentTravelEnd
      : first &&
        req.residentVisa &&
        addDays(
          afterYears(first, time.travelYears.value[req.residentVisa.category]),
          -1,
        ));
  const tripLapse =
    first &&
    end &&
    trips
      ?.filter(({ departed, returned }) =>
        returned === undefined
          ? departed <= ctx.date && first <= ctx.date
          : returned > first && returned > end,
      )
      .map((trip) => addDays(trip.departed > end ? trip.departed : end, 1))
      .filter(
        (date) =>
          !req.permanentResidentVisa || req.permanentResidentVisa >= date,
      )
      .sort()[0];
  const offshoreAfterEnd = end && end < ctx.date && openTrip;
  const datedLapse = expiredOn ?? tripLapse;
  const lapse =
    offshoreAfterEnd && datedLapse && datedLapse > ctx.date
      ? undefined
      : datedLapse;
  // RV1.5 establishes loss of status in either expiry scenario. The open
  // trip could have started before OR after travel conditions ended.
  const expired =
    lapse && lapse <= ctx.date
      ? true
      : offshoreAfterEnd
        ? true
        : trips &&
            first &&
            end &&
            (ctx.date <= end || onshore === true || tripOnDate)
          ? false
          : undefined;
  const entered =
    t.firstResidentEntry === null
      ? false
      : all(entryValid, hasDate(first, ctx.date));
  // If the visa lapsed strictly after the first possible expiry day, it
  // lapsed on departure, fixing the start of the current absence.
  const departureEstablishedByLapse =
    openTrip &&
    !hasDate(req.permanentResidentVisa, ctx.date) &&
    end &&
    lapse &&
    lapse <= ctx.date &&
    lapse > addDays(end, 1);
  const knownPresence =
    onshore === true || !!tripOnDate || departureEstablishedByLapse;
  // Count each NZ day once even if the travel history contains overlapping trips.
  const residentDays = (from: string, until: string) => {
    if (!trips || !first || entryValid !== true || !knownPresence)
      return undefined;
    let count = 0;
    for (let d = from; d < until; d = addDays(d, 1)) {
      if (
        d >= first &&
        (!lapse ||
          d < lapse ||
          (req.permanentResidentVisa && d >= req.permanentResidentVisa)) &&
        !trips.some((trip) => nzTripAwayOn(trip, d))
      )
        count++;
    }
    return count;
  };
  const portions = (on: string): [number, number] | undefined => {
    const split = addDays(on, -time.prvPeriodDays.value);
    const recent = residentDays(split, on);
    const earlier = residentDays(addDays(on, -time.prvHeldDays.value), split);
    return recent === undefined || earlier === undefined
      ? undefined
      : [recent, earlier];
  };
  const standardTimeline =
    knownPresence &&
    !openTrip &&
    (first === granted || t.firstEntryClass === 'standard') &&
    first !== undefined &&
    first === inferredFirst &&
    t.firstEntryClass !== 'pacific-quota' &&
    t.firstEntryClass !== 'aip-child' &&
    datedLapse === tripLapse;
  return {
    first,
    granted,
    deadline,
    entryValid,
    end,
    lapse,
    expired,
    entered,
    onshore,
    answeredInNz,
    trips,
    mixedReturns,
    portions,
    residentDays,
    standardTimeline,
  };
}
type ResidentRecord = ReturnType<typeof residentRecord>;

const tripChecks = new Set([
  'NZ-P1-1',
  'NZ-P1-1-TRAVEL',
  'NZ-P1-2',
  'NZ-P1-3',
  'NZ-P1-4',
  'NZ-P2-1',
  'NZ-P2-2',
  'NZ-P2-3',
  'NZ-P2-6',
  'NZ-P3-1-STATUS',
  'NZ-P3-1-PRESENCE',
]);
const tripConflictSource = ref(
  'SRC-705',
  'Tell us what you need → I would like to request',
);
function tripConflictExplanation(ctx: NzContext, dates: ReadonlySet<string>) {
  const departures = [...dates].sort().join(', ');
  return ctx.L(
    `同一离境日同时记为未返境和已返境（${departures}）。请按 INZ 出入境记录核对返境日。`,
    `The same departure has records both with and without a return (${departures}). Verify the return date against INZ arrival and departure records.`,
  );
}

function explainTripConflict(
  ctx: NzContext,
  record: ResidentRecord,
  path: CountryPathway,
): CountryPathway {
  if (!record.mixedReturns.size) return path;
  const affected = path.checks.filter(
    (check) => check.status === 'UNKNOWN' && tripChecks.has(check.id),
  );
  if (!affected.length) return path;
  const explanation = tripConflictExplanation(ctx, record.mixedReturns);
  return {
    ...path,
    checks: path.checks.map((check) =>
      affected.includes(check)
        ? {
            ...check,
            explanation: `${check.explanation} ${explanation}`,
            sources: [...check.sources, ...tripConflictSource],
            pendingDetails: [...(check.pendingDetails ?? []), 'PD-563'],
          }
        : check,
    ),
    pendingDetails: [...(path.pendingDetails ?? []), 'PD-563'],
  };
}

function formerReview(ctx: NzContext, a: PrvEvidence) {
  const issue = a.formerResidentIssue;
  const clear =
    issue === undefined || issue === 'other-adverse'
      ? undefined
      : issue === 'none';
  return ctx.check(
    'NZ-RV-FORMER',
    '前居民签证记录',
    'Former resident record',
    clear,
    ref('SRC-230', 'RV1.25(a)–(f), RV1.25.1'),
    '核对虚假身份、驱逐通知、欺诈、行政错误、定罪及其他不利信息。须结合案情裁决的事项保留待确认。',
    'Check identity, deportation notices, deception, grant errors, convictions and other adverse information. Other adverse findings require an individual INZ decision.',
    'PD-221',
  );
}

function furtherPolice(ctx: NzContext, evidence: PrvEvidence) {
  const status = evidence.furtherPoliceEvidence;
  return ctx.check(
    'NZ-RV-POLICE',
    '再次居民申请的无犯罪证明',
    'Police evidence for further residence',
    status === undefined ? undefined : status !== 'requested-outstanding',
    ref('SRC-240', 'A5.5(b), police and other character evidence'),
    '再次居民申请通常免主动提交无犯罪证明；若签证官已要求，须提交所要求的证明。',
    'A further residence applicant does not routinely file fresh police certificates. Supply any evidence the officer has requested.',
  );
}

function filingFee(ctx: NzContext, citizenship = false) {
  return ctx.check(
    'NZ-FILING-FEE',
    '递交时应缴的申请费',
    'Required fee at lodgement',
    ctx.requiredFeePaid,
    citizenship
      ? ref('SRC-231', 'pp9, 37: receipt of a complete application and fee')
      : ref('SRC-230', 'RV1.10.10(c)(iii), (d)(vi)'),
    '确认本次申请应缴的费用已支付，或无需缴费。',
    'Confirm payment of the fee due for this application, or that no fee is due.',
  );
}

function residentFilingChecks(ctx: NzContext) {
  return [
    ctx.check(
      'NZ-IDENTITY',
      '居民申请身份文件',
      'Identity evidence for residence',
      ctx.identityDocumentsComplete,
      ref('SRC-230', 'RV1.10.10(c)–(d)'),
      '核对各位申请人按递交方式所需的身份文件与照片。',
      'Confirm the identity documents and photographs required for each applicant and the filing method.',
    ),
    ctx.dependantEligibility(),
    filingFee(ctx),
  ];
}

function currentCompliance(ctx: NzContext, a: NzResidentAnswers) {
  return (
    a.travel?.conditionsCompliedWithToDate ??
    (a.prv?.conditions
      ? a.prv.conditions === 'breached'
        ? false
        : a.prv.conditions === 'outstanding'
          ? undefined
          : true
      : ctx.time.conditions === 'none' || ctx.time.conditions === 'met'
        ? true
        : undefined)
  );
}

// The basis NZ-PRV is read on: as answered, or with it unconfirmed either
// reading.
type PrvReading = 'answered' | 'general' | 'arrival';

// RV3.5's two 12-month portions before a date, in calendar months (SRC-230
// RV3.5, RV3.5.1); Visa Pak 588 counts days only for RV2.
function annualPortions(on: string) {
  const yearBefore = addMonths(on, -travel.annualMonths);
  return [
    [yearBefore, on],
    [addMonths(yearBefore, -travel.annualMonths), yearBefore],
  ] as const;
}

function partnerVariation(t: TravelEvidence, sponsored: boolean | undefined) {
  return all(
    t.nzCitizenPartnerSupportsInWriting,
    any(sponsored, atLeast(t.genuineCohabitationMonths, travel.annualMonths)),
  );
}

// RV3.20.15–RV3.20.20 and RV4.20.15–RV4.20.20, from the day investment and
// business no longer show commitment for a permanent resident visa: travel
// conditions or a further resident visa for those whose resident visa was
// granted, and who had made the investment or acquired the business, before
// the approval date limit. Undefined for any other basis.
function heldCommitment(ctx: NzContext, t: TravelEvidence, chapter: 3 | 4) {
  const investment = t.variationBasis === 'held-investment';
  if (!investment && t.variationBasis !== 'held-business') return undefined;
  const from = p.commitmentSuspendedFrom.value;
  const limit = p.commitmentApprovedBefore.value;
  const before = (day: string | undefined) =>
    day === undefined ? undefined : day < limit;
  const kept = investment
    ? all(
        before(t.investmentMadeOn),
        t.investmentKeptToDate,
        t.investmentMadeOn === undefined
          ? undefined
          : addMonths(t.investmentMadeOn, commitment.investmentMonths) <=
              ctx.date,
      )
    : all(
        before(t.businessAcquiredOn),
        atLeast(t.businessTradingMonths, commitment.businessMonths),
        t.businessAccountsCertified,
      );
  const open = ctx.date >= from;
  const amount = `NZ$${commitment.investmentNzd.toLocaleString('en')}`;
  return {
    met: open && all(before(ctx.time.residentVisa?.granted), kept),
    // The instructions do not say which grant counts for someone who has held
    // more than one resident visa.
    readings:
      open && kept !== false
        ? [
            {
              pd: 'PD-661',
              text: ctx.L(
                `居民签证是否在 ${limit} 前获批，按问卷「居民签证（Resident Visa）」一项填写的获批日期判断。持有过多张居民签证时，原文没有说明以哪一张为准（PD-661）。`,
                `Whether the resident visa was granted before ${limit} uses the date granted entered under Resident visa in the questionnaire. The instructions do not say which visa counts if you have held more than one (PD-661).`,
              ),
            },
          ]
        : [],
    conditions: investment
      ? ctx.L(
          `「已在新西兰投资」这一依据（RV${chapter}.20.15）自 ${from} 起可用：居民签证在 ${limit} 前获批，在那之前已投入至少 ${amount} 的合格投资，并从投入之日起连续持有至少 ${commitment.investmentMonths} 个月到申请日。`,
          `An investment already held can be the basis (RV${chapter}.20.15) from ${from}: the resident visa was granted, and at least ${amount} of qualifying investment made, before ${limit}, and the investment has been held without a break for at least ${commitment.investmentMonths} months up to the application.`,
        )
      : ctx.L(
          `「已在新西兰经营企业」这一依据（RV${chapter}.20.20）自 ${from} 起可用：居民签证在 ${limit} 前获批，在那之前已在新西兰创办或收购企业、或买入 ${commitment.businessSharePercent}% 以上股份，申请时企业已成功经营至少 ${commitment.businessMonths} 个月，最近账目经新西兰特许会计师核证为持续经营。`,
          `A business already held can be the basis (RV${chapter}.20.20) from ${from}: the resident visa was granted, and the New Zealand business established, bought or at least ${commitment.businessSharePercent}% of its shares purchased, before ${limit}, the business has been trading successfully for at least ${commitment.businessMonths} months, and a New Zealand chartered accountant certifies its latest accounts as a going concern.`,
        ),
  };
}

function travelPath(
  ctx: NzContext,
  a: NzResidentAnswers,
  r: ResidentRecord,
  // NZ-PRV's own assessment, and the same assessment of other answers: on
  // an Australian basis where it applies.
  permanent: CountryPathway,
  old: NzPathway | undefined,
  prvWith: (answers: NzResidentAnswers, reading?: PrvReading) => CountryPathway,
  australian: ReturnType<typeof australianPrvEvidence>,
): CountryPathway {
  const t = a.travel ?? {};
  const pr = a.prv ?? {};
  // Without a chosen action the first-entry checks are shown, but only the
  // first entry decides: it is required for a variation or a later visa too.
  const unsure = t.action === undefined;
  const action = t.action ?? 'initial';
  const checks: CountryCheck[] = [];
  const finish = () =>
    ctx.path(
      'NZ-TRAVEL',
      '居民签证旅行条件',
      'Resident visa travel conditions',
      checks,
      unsure
        ? ['NZ-P1-FEE', 'NZ-P1-1-TRAVEL', 'NZ-P1-1-PASSPORT']
        : ['NZ-P1-FEE'],
    );
  if (hasDate(ctx.time.permanentResidentVisa, ctx.date))
    return {
      id: 'NZ-TRAVEL',
      title: ctx.L('居民签证旅行条件', 'Resident visa travel conditions'),
      checks: [],
      assumptions: [],
      status: 'NOT_APPLICABLE',
      summary: ctx.L(
        '已持永久居民签证，可无限次往返。',
        'A permanent resident visa allows unrestricted travel.',
      ),
    };
  const initial = action === 'initial';
  const plannedEntry = r.first && r.first > ctx.date ? r.first : undefined;
  const awaitingFirstEntry =
    (plannedEntry && r.entryValid !== false) ||
    (t.firstResidentEntry === null && (!r.deadline || ctx.date <= r.deadline));
  // A visa issued on arrival on an Australian basis is granted on entering
  // (R5.30.1), so its confirmed record shows the resident entry a variation
  // or a later visa needs.
  const arrivalEntry = initial ? undefined : australian?.confirmedFirst;
  const firstEntryMet =
    initial && awaitingFirstEntry
      ? undefined
      : arrivalEntry
        ? hasDate(arrivalEntry, ctx.date)
        : r.entered;
  checks.push(
    ctx.check(
      'NZ-P1-1',
      '首次居民入境',
      'First resident entry',
      firstEntryMet,
      arrivalEntry
        ? ref('SRC-678', 'R5.30.1')
        : ref('SRC-072', 'R5.66(c), R5.66.1, R5.66.5(b)–(c); RV1.5(b), (d)'),
      arrivalEntry
        ? `凭澳大利亚身份到埠获发居民签证，即在 ${arrivalEntry} 以居民身份入境。`
        : `核对抵新日或境内获签日${r.first ?? '（待确认）'}与境外获批首入期限${r.deadline ?? '（见签证或父母条件）'}。若获签与出入境同日，或行程可能覆盖获签日，须确认获签时的所在地或实际首次凭居民签入境的日期。再次申请须曾以居民身份入境。`,
      arrivalEntry
        ? `A resident visa issued on arrival on an Australian basis means you entered as a resident on ${arrivalEntry}.`
        : `Check the arrival or onshore grant date ${r.first ?? '(unconfirmed)'} against the offshore first-entry deadline ${r.deadline ?? '(see the visa or parent’s conditions)'}. If the holder travelled on the grant day or may have been overseas at grant, confirm the location at grant or the first entry on this visa. A further application requires prior resident entry.`,
      'PD-222',
    ),
  );
  if (initial) {
    const travelDate = plannedEntry ?? ctx.date;
    const travelPeriodValid = all(
      not(r.expired),
      r.end === undefined ? undefined : travelDate <= r.end,
      !r.lapse || travelDate < r.lapse,
    );
    checks.push(
      ctx.check(
        'NZ-P1-1-TRAVEL',
        '多次往返条件',
        'Multiple-entry conditions',
        all(firstEntryMet, travelPeriodValid),
        ref('SRC-072', 'R5.66.5(a)–(c); RV1.5(a)–(b)'),
        firstEntryMet === false
          ? '错过首次居民入境期限的签证，其多次往返条件从未生效。'
          : `首次居民入境后，按签证与行程核对旅行条件末日 ${r.end ?? '待确认'}。末日后仍在境内的居民可继续居留，离境或在境外到期会使签证失效。`,
        firstEntryMet === false
          ? 'If the first-entry deadline is missed, the multiple-entry conditions on this visa never take effect.'
          : `After first resident entry, check the last travel day: ${r.end ?? 'unknown'}. After this day the holder may remain onshore. Leaving without valid travel conditions, or being overseas at expiry, ends the visa.`,
        firstEntryMet === undefined ? 'PD-222' : undefined,
      ),
    );
    // Currency of the passport is a condition of the original grant.
    checks.push(
      ctx.check(
        'NZ-P1-1-PASSPORT',
        '获签时旅行证件期限',
        'Travel document at initial grant',
        t.passportCoversInitialConditions,
        ref('SRC-072', 'R5.66.1(e)'),
        '获批时旅行证件须覆盖初始旅行条件期限。',
        'The travel document must cover the proposed initial travel period at grant.',
      ),
    );
    if (unsure)
      checks.push(
        ctx.check(
          'NZ-P1-ACTION',
          '要办理的旅行事项',
          'Travel action to assess',
          undefined,
          [
            ...ref('SRC-072', 'R5.66.5'),
            ...ref('SRC-230', 'RV3.1, RV3.5, RV4.1'),
          ],
          '请选择要办理的事项：首次入境只核对现有旅行条件；变更旅行条件按 RV3 核对在境时间与变更依据；签证失效后再次申请按 RV4 核对。',
          'Choose the action: a first entry checks the current travel conditions only; a variation is assessed under RV3 on time in New Zealand and its basis; a new resident visa after expiry is assessed under RV4.',
          'PD-221',
        ),
      );
    const path = finish();
    if (
      !unsure &&
      plannedEntry &&
      r.entryValid &&
      travelPeriodValid &&
      t.passportCoversInitialConditions
    )
      return {
        ...path,
        status: 'FUTURE',
        earliestDate: plannedEntry,
        assumptions: old?.assumptions ?? [],
      };
    return {
      ...path,
      assumptions:
        firstEntryMet === false ||
        t.firstEntryClass === 'aip-child' ||
        t.firstEntryClass === 'pacific-quota'
          ? []
          : (old?.assumptions ?? []),
      ...(path.status === 'MET' ? { earliestDate: ctx.date } : {}),
    };
  }
  const linked = pr.role === 'linked';
  const roleKnown = pr.role
    ? pr.role !== 'independent-review'
    : ctx.time.nonPrincipal === false;
  const eligiblePrincipal = t.principalQualifiesForTravel;
  const usesPrv = nzTravelUsesPrvCommitments(t, ctx.time, pr);
  const cannotGetPrv = (path: CountryPathway) =>
    !usesPrv || path.status === 'UNKNOWN' ? undefined : path.status !== 'MET';
  // RV3.20.5, RV3.20.10 need the holder not to qualify for a permanent
  // resident visa today, which can rest on how NZ-PRV reads their claimed
  // commitments; kept below only where the result turns on them.
  let readings = usesPrv ? commitmentReadings(ctx, pr) : [];
  const held = linked
    ? undefined
    : heldCommitment(ctx, t, action === 'variation' ? 3 : 4);
  const complies = currentCompliance(ctx, a);
  const restricted = t.restrictedEntry;
  if (action === 'variation') {
    // RV3.5: the first day in New Zealand as a resident at least 12 months
    // back, and enough days there as a resident in at least one of the two
    // 12-month portions of the 24 months before applying (RV3.5.1,
    // RV3.5.5), counted across visas (RV1.15.5). These are calendar months:
    // Visa Pak 588 counts days only for RV2. On an Australian basis the
    // verified record of the visas issued on arrival gives a portion's days;
    // without it, the days on the questionnaire's resident visa are a floor
    // and the days in New Zealand a ceiling.
    const inPortion = (onArrival: boolean, days: number) =>
      any(
        ...annualPortions(ctx.date).map(([from, until]) => {
          const general = r.residentDays(from, until);
          if (!onArrival) return atLeast(general, days);
          const verified = australian
            ? australian.residentDays(from, until)
            : undefined;
          const floor = australian
            ? australian.residentDaysAtLeast(from, until)
            : undefined;
          // Days on the questionnaire's visa before the current grant and
          // verified days on the current visa from it do not overlap.
          const grant = pr.australianPrvGrantedOn;
          const joined =
            australian && grant && from < grant && grant < until
              ? (r.residentDays(from, grant) ?? 0) +
                (australian.residentDaysAtLeast(grant, until) ?? 0)
              : 0;
          return Math.max(verified ?? 0, floor ?? 0, general ?? 0, joined) >=
            days
            ? true
            : verified !== undefined || presenceIn(ctx, r, from, until) < days
              ? false
              : undefined;
        }),
      );
    // The first day as a resident is the earliest known one, or as early as
    // the first arrival where an unrecorded visa issued on arrival could
    // precede it.
    const yearBack = (day: string | undefined) =>
      day === undefined
        ? undefined
        : addMonths(day, travel.annualMonths) <= ctx.date;
    // Met from a known first day; not met only where even the earliest it
    // could be is too recent, which an unknown earliest day never is.
    const firstDay = (
      known: string | undefined,
      earliest: string | undefined,
    ) =>
      yearBack(known) ||
      (earliest !== undefined && yearBack(earliest) === false
        ? false
        : undefined);
    const ordinaryOn = (onArrival: boolean, first: boolean | undefined) =>
      all(
        first,
        any(
          inPortion(onArrival, time.prvPortionDays.value),
          all(
            inPortion(onArrival, time.prvTaxPortionDays.value),
            t.taxConfirmedForAnnualVariation,
          ),
        ),
      );
    const earliest = (one: string | undefined, other: string | undefined) =>
      one && (!other || one < other) ? one : other;
    const firstResident = earliest(australian?.confirmedFirst, r.first);
    // Without the date of the first visa issued on arrival, or with the basis
    // unconfirmed, an unrecorded earlier one could go back to the first
    // arrival, and without that too, to an unknown day.
    const { firstArrival } = ctx.time;
    const earliestResident =
      australian?.first === undefined
        ? firstArrival && earliest(firstArrival, firstResident)
        : firstResident;
    const ordinaryGeneral = ordinaryOn(false, firstDay(r.first, r.first));
    // With the basis unconfirmed only what both readings give is kept.
    const ordinary =
      australian === undefined
        ? ordinaryGeneral
        : australian
          ? ordinaryOn(true, firstDay(firstResident, earliestResident))
          : ordinaryOn(true, firstDay(r.first, earliestResident)) ===
              ordinaryGeneral
            ? ordinaryGeneral
            : undefined;
    // The route the 12 months rest on, read as `ordinary` is: the days in New
    // Zealand (RV3.5.1), else tax residence with fewer days (RV3.5.5);
    // unnamed where the readings rest on different routes (task 228).
    const routeOn = (onArrival: boolean, first: boolean | undefined) =>
      all(first, inPortion(onArrival, time.prvPortionDays.value))
        ? 'presence'
        : ordinaryOn(onArrival, first)
          ? 'tax'
          : undefined;
    const routeGeneral = routeOn(false, firstDay(r.first, r.first));
    const route =
      australian === undefined
        ? routeGeneral
        : australian
          ? routeOn(true, firstDay(firstResident, earliestResident))
          : routeOn(true, firstDay(r.first, earliestResident)) === routeGeneral
            ? routeGeneral
            : undefined;
    const annualZh =
      route === 'presence'
        ? `在境天数支持 ${travel.annualMonths} 个月（RV3.5.1）。`
        : route === 'tax'
          ? `税务居民身份支持 ${travel.annualMonths} 个月（RV3.5.5）。`
          : `在境或税务证明支持 ${travel.annualMonths} 个月。`;
    const annualEn =
      route === 'presence'
        ? `presence supports ${travel.annualMonths} months (RV3.5.1).`
        : route === 'tax'
          ? `tax residence supports ${travel.annualMonths} months (RV3.5.5).`
          : `presence or tax residence supports ${travel.annualMonths} months.`;
    // RV3.20.1: only for a resident visa held because of Australian status
    // (a), unless held for over 24 months, counted in calendar months from
    // the grant of the current one (b). A visa is issued on each arrival on
    // that basis (R5.30.1), so the current one is the latest; a grant after
    // the application date cannot be it, nor one whose visa lapsed before
    // then (the next was issued on return), and with the basis unconfirmed
    // the grant is not known.
    const lapsedOn = pr.australianPrvLapsedOn;
    const recordLapsed = !!lapsedOn && lapsedOn <= ctx.date;
    // Nor one the holder was overseas on after its last verified day, coming
    // back before applying: it may have ended in between (SRC-575) and a new
    // one been issued on return.
    // The record runs from the grant: a verified day before it, left from
    // an earlier visa, says nothing of this one.
    const grantedOn = pr.australianPrvGrantedOn;
    const verifiedOn =
      grantedOn &&
      pr.australianPrvVerifiedOn &&
      pr.australianPrvVerifiedOn >= grantedOn
        ? pr.australianPrvVerifiedOn
        : undefined;
    const knownTo = verifiedOn ?? grantedOn;
    const returnedSince = knownTo
      ? r.trips
          ?.map((trip) => trip.returned)
          .filter(
            (returned): returned is string =>
              returned !== undefined &&
              returned > knownTo &&
              returned <= ctx.date,
          )
          .sort()
          .at(-1)
      : undefined;
    const mayBeReplaced = !recordLapsed && returnedSince !== undefined;
    const currentGrant =
      australian &&
      !recordLapsed &&
      !mayBeReplaced &&
      grantedOn &&
      grantedOn <= ctx.date
        ? grantedOn
        : undefined;
    const inAustralianPeriod =
      currentGrant && currentGrant <= ctx.date
        ? ctx.date <= addMonths(currentGrant, travel.extendedMonths)
        : undefined;
    const notUsedBefore =
      t.previouslyUsedAustralianVariation === undefined
        ? undefined
        : !t.previouslyUsedAustralianVariation;
    // RV3.20.1(b)(i) sends those who have held a resident visa for over 24
    // months elsewhere without saying whether time before the current visa
    // counts (PD-545): open for a resident before it whose first resident
    // day is over 24 months back.
    const heldSince = (day: string | undefined) =>
      australian &&
      currentGrant &&
      day &&
      day < currentGrant &&
      ctx.date > addMonths(day, travel.extendedMonths)
        ? day
        : undefined;
    // A resident before the current visa on the record, or possibly so from
    // the first arrival without the date of the first visa issued on arrival,
    // or from an unknown day without either.
    const heldConfirmed = heldSince(firstResident);
    const heldFrom = heldConfirmed ?? heldSince(earliestResident);
    const heldUnknown =
      !heldFrom &&
      !!australian &&
      !!currentGrant &&
      currentGrant <= ctx.date &&
      earliestResident === undefined;
    const heldBefore = !!heldFrom || heldUnknown;
    const australianVariation = all(
      inAustralianPeriod,
      notUsedBefore,
      heldBefore ? undefined : true,
    );
    const basis = t.variationBasis;
    // RV3.20.5(a)(i) needs the current resident visa to have been granted on
    // the partnership, which one issued on arrival on an Australian basis was
    // not; unconfirmed, only what both readings give is kept.
    const sponsored = australian
      ? false
      : australian === null && t.sameOngoingSponsoredPartnership
        ? undefined
        : t.sameOngoingSponsoredPartnership;
    // The other requirements of RV3.20.5 and RV3.20.10.
    const special =
      basis === 'partner'
        ? partnerVariation(t, sponsored)
        : basis === 'secondment'
          ? all(
              t.employerConfirmsSecondmentAndResidence,
              atMost(t.totalSecondmentYears, travel.maximumSecondmentYears),
            )
          : undefined;
    const unrestricted = restricted === undefined ? undefined : !restricted;
    // Whether a longer period is available, and the months NZ-P1-3 gives
    // for it: 24 under a special provision, otherwise 12.
    const longer = (extended: boolean | undefined, annual = ordinary) => {
      const long = all(
        unrestricted,
        complies,
        roleKnown
          ? linked
            ? eligiblePrincipal
            : any(annual, extended)
          : undefined,
      );
      const months =
        extended && long
          ? travel.extendedMonths
          : annual && long
            ? travel.annualMonths
            : undefined;
      return { long, months };
    };
    const changes = (
      one: ReturnType<typeof longer>,
      other: ReturnType<typeof longer>,
    ) => one.long !== other.long || one.months !== other.months;
    // Two readings give the same period if they do whether the provision
    // turns out to apply or not, where either leaves that open.
    const sameOutcome = (
      one: boolean | undefined,
      other: boolean | undefined,
    ) =>
      [true, false].every(
        (applies) => !changes(longer(one ?? applies), longer(other ?? applies)),
      );
    // With the basis unconfirmed, a partner or secondment variation is read
    // on each basis: whether the holder qualifies for a permanent resident
    // visa (RV3.20.5, RV3.20.10) and, for a partner, whether the current visa
    // can have been granted on the partnership (RV3.20.5(a)(i)).
    const specialOn = (onArrival: boolean) =>
      basis === 'partner'
        ? partnerVariation(
            t,
            onArrival ? false : t.sameOngoingSponsoredPartnership,
          )
        : special;
    const prvPaths =
      australian === null && usesPrv
        ? {
            general: prvWith(a, 'general'),
            arrival: prvWith(a, 'arrival'),
          }
        : undefined;
    const prvOn = prvPaths && {
      general: cannotGetPrv(prvPaths.general),
      arrival: cannotGetPrv(prvPaths.arrival),
    };
    const readOn = prvOn && {
      general: all(prvOn.general, specialOn(false)),
      arrival: all(prvOn.arrival, specialOn(true)),
    };
    let extended: boolean | undefined;
    switch (basis) {
      case 'ordinary':
        extended = false;
        break;
      case 'old-investor':
        // RV3.15: the first day as a resident at least 24 calendar months
        // before applying (SRC-230); Visa Pak 588's days are for RV2 only.
        extended = r.first
          ? addMonths(r.first, travel.extendedMonths) <= ctx.date
          : undefined;
        break;
      case 'australian':
        // Another resident visa cannot give it; unconfirmed, only what both
        // readings give is kept.
        extended =
          australian === undefined
            ? false
            : australian || australianVariation === false
              ? australianVariation
              : undefined;
        break;
      case 'partner':
      case 'secondment':
        extended = readOn
          ? sameOutcome(readOn.general, readOn.arrival)
            ? readOn.general
            : undefined
          : all(cannotGetPrv(permanent), special);
        break;
      case 'held-investment':
      case 'held-business':
        extended = held?.met;
        break;
    }
    const { long, months } = longer(extended);
    // RV3.1: a resident visa can be varied only while valid, in New Zealand
    // or outside it with current travel conditions. One issued on arrival on
    // an Australian basis ends on departure unless its travel conditions
    // were varied (SRC-575), so its own record decides; in New Zealand the
    // holder has one either way (R5.30.1). With the basis unconfirmed only
    // what both readings give is kept.
    const validGeneral = r.expired === undefined ? undefined : !r.expired;
    // An entered actual lapse with the holder overseas since settles it too,
    // without a verified record: a new one is issued only on arrival.
    // (Away from leaving until the return, so on the day of leaving too.)
    const lapsedAway =
      !!lapsedOn &&
      lapsedOn <= ctx.date &&
      !!r.trips?.some(
        (trip) =>
          trip.departed <= lapsedOn &&
          trip.departed <= ctx.date &&
          (trip.returned === undefined || ctx.date < trip.returned),
      );
    const validOnArrival =
      r.onshore === true
        ? true
        : australian && australian.expired !== undefined
          ? !australian.expired
          : australian && lapsedAway
            ? false
            : undefined;
    const valid =
      australian === undefined
        ? validGeneral
        : australian
          ? validOnArrival
          : validGeneral === validOnArrival
            ? validGeneral
            : undefined;
    const validityOpen =
      australian !== undefined &&
      valid === undefined &&
      any(r.onshore, long) !== false;
    // With the basis of the resident visa unconfirmed (PD-545), whether the
    // holder qualifies for a permanent resident visa, or whether the
    // Australian provision applies, is open; so is the latter for a visa
    // issued on arrival without a usable grant date for the latest one.
    // Noted where the longer period or its months turn on the provision.
    const turnsOn = (provision: boolean | undefined) =>
      valid !== false && changes(longer(provision), longer(false));
    // Where the two readings of a partner or secondment variation differ, say
    // which part turns on the basis: permanent residence, or the
    // partnership route.
    // Both readings can be open for another reason too; the basis still
    // matters where the checks it decides read differently and the period
    // turns on the provision.
    const basisChecksDiffer =
      !!prvPaths &&
      ['NZ-P2-1', 'NZ-P2-2', 'NZ-P2-6'].some(
        (id) =>
          prvPaths.general.checks.find((check) => check.id === id)?.status !==
          prvPaths.arrival.checks.find((check) => check.id === id)?.status,
      );
    const readingsDiffer =
      !!prvOn &&
      !!readOn &&
      valid !== false &&
      (!sameOutcome(readOn.general, readOn.arrival) ||
        (readOn.general === undefined &&
          readOn.arrival === undefined &&
          basisChecksDiffer &&
          changes(longer(true), longer(false))));
    const prvDiffers =
      !!prvOn &&
      !sameOutcome(
        all(prvOn.general, specialOn(false)),
        all(prvOn.arrival, specialOn(false)),
      );
    const routeDiffers =
      !!prvOn &&
      basis === 'partner' &&
      !sameOutcome(
        all(prvOn.arrival, specialOn(false)),
        all(prvOn.arrival, specialOn(true)),
      );
    const openNote =
      australian === null && usesPrv
        ? readingsDiffer &&
          (prvDiffers || !routeDiffers) &&
          ctx.L(
            '按公民伴侣或外派依据变更，须不符合永久居民签证条件；所依据的居民签证是否凭澳大利亚身份到埠获发尚未确认，是否符合永居条件待定。',
            'The partner and secondment provisions need you not to qualify for a permanent resident visa. Whether your resident visa was issued on arrival on an Australian basis is not confirmed, so this is open.',
          )
        : basis === 'australian' &&
          australian !== undefined &&
          inAustralianPeriod === undefined &&
          turnsOn(notUsedBefore) &&
          (australian === null
            ? ctx.L(
                `按澳大利亚依据变更的 ${travel.extendedMonths} 个月只适用于凭澳大利亚身份获发的居民签证，自最近一张到埠签证获批日起算；所依据的居民签证是否这样获发尚未确认，特别期限能否适用待定。`,
                `The Australian provision's ${travel.extendedMonths} months apply only to a resident visa held because of Australian status, from the grant of the latest one issued on arrival. Whether yours was issued that way is not confirmed, so the special period is open.`,
              )
            : recordLapsed
              ? ctx.L(
                  `按澳大利亚依据变更的 ${travel.extendedMonths} 个月自最近一张到埠签证的获批日起算；所填的到埠签证已于 ${lapsedOn} 失效，若返境时另获新签，其获批日未填，特别期限能否适用待定。`,
                  `The Australian provision's ${travel.extendedMonths} months run from the grant of your latest visa issued on arrival. The visa you entered ended on ${lapsedOn}; if a new one was issued when you came back, its grant is not given, so the special period is open.`,
                )
              : mayBeReplaced
                ? ctx.L(
                    `按澳大利亚依据变更的 ${travel.extendedMonths} 个月自最近一张到埠签证的获批日起算；${verifiedOn ? `所填的到埠签证只核实到 ${verifiedOn}，此后` : '所填的到埠签证未核实，获批后'}曾在境外，直到 ${returnedSince} 返境，可能已在此期间失效、返境时另获新签，特别期限能否适用待定。`,
                    `The Australian provision's ${travel.extendedMonths} months run from the grant of your latest visa issued on arrival. ${verifiedOn ? `The visa you entered is verified only to ${verifiedOn}, and you were overseas after that` : 'The visa you entered is not verified, and you were overseas after its grant'}, coming back on ${returnedSince}, so it may have ended in between and a new one been issued on return; the special period is open.`,
                  )
                : ctx.L(
                    `按澳大利亚依据变更的 ${travel.extendedMonths} 个月自最近一张到埠签证的获批日起算；这一日期未填或晚于递交日，特别期限能否适用待定。`,
                    `The Australian provision's ${travel.extendedMonths} months run from the grant of your latest visa issued on arrival. That date is not given or is after the application date, so the special period is open.`,
                  ));
    // A reading is kept only if the result turns on it, that is if the longer
    // period or its months change when the routes it covers do not count
    // (PD-660: investment, including the former Business Investor category,
    // and business; PD-661: the newer investment route and business).
    // Counting them for a visa approved on or after the approval date limit
    // cannot change it: such a visa cannot have been held 24 months
    // (RV2.5(a)) before the suspension. A visa no longer valid cannot be
    // varied at all (RV3.1), so then none is kept.
    readings = readings.filter(({ pd }) => {
      if (valid === false) return false;
      const routes: Commitment[] =
        pd === 'PD-660'
          ? ['investment', 'legacy-investment', 'business']
          : ['investment', 'business'];
      const without = prvWith({
        ...a,
        prv: {
          ...pr,
          otherCommitments: pr.otherCommitments?.filter(
            (method) => !routes.includes(method),
          ),
        },
      });
      return changes(longer(all(cannotGetPrv(without), special)), {
        long,
        months,
      });
    });
    if (held && valid !== false) readings = held.readings;
    // A visa issued on arrival that has lapsed, with the holder overseas:
    // say so rather than the general rule.
    const arrivalLapsed = valid === false && !!australian;
    const validCheck = ctx.check(
      'NZ-P1-2',
      '有效居民签证与旅行变更',
      'Valid residence and variation',
      all(valid, any(r.onshore, long)),
      arrivalLapsed
        ? [
            ...ref('SRC-230', 'RV3.1, RV3.5, RV3.10, RV3.15'),
            ...ref('SRC-575', 'While you are in New Zealand → Travel'),
          ]
        : ref('SRC-230', 'RV3.1, RV3.5, RV3.10, RV3.15'),
      arrivalLapsed
        ? `凭澳大利亚身份到埠获发的居民签证已于 ${lapsedOn} 失效，递交时你在境外，不能再变更旅行条件。`
        : `境内有效居民至少可变更 ${travel.shortDays} 天；境外须无禁令、持续履约并符合较长期限。一般延长 ${travel.annualMonths} 个月。`,
      arrivalLapsed
        ? `The resident visa issued on arrival on an Australian basis ended on ${lapsedOn}, and you are overseas when applying, so its travel conditions cannot be varied.`
        : `A resident in NZ can obtain at least ${travel.shortDays} days. Offshore applicants need a longer provision, continuing compliance and no ban. The ordinary extension is ${travel.annualMonths} months.`,
    );
    checks.push(
      validityOpen
        ? {
            ...validCheck,
            explanation: `${validCheck.explanation} ${
              australian === null
                ? ctx.L(
                    '签证是否仍有效，取决于所依据的居民签证是否凭澳大利亚身份到埠获发：这样获发的签证离境即失效，除非旅行条件已获变更；这一点尚未确认。',
                    'Whether your resident visa is still valid depends on whether it was issued on arrival on an Australian basis, as such a visa ends on departure unless its travel conditions were varied. That is not confirmed.',
                  )
                : ctx.L(
                    '凭澳大利亚身份到埠获发的签证离境即失效，除非旅行条件已获变更；已核实的记录不足以确认它在递交日仍有效。',
                    'A visa issued on arrival on an Australian basis ends on departure unless its travel conditions were varied, and the verified record does not show it is still valid on the application date.',
                  )
            }`,
            sources: [
              ...validCheck.sources,
              ...ref('SRC-575', 'While you are in New Zealand → Travel'),
            ],
            pendingDetails: [
              ...new Set([...(validCheck.pendingDetails ?? []), 'PD-545']),
            ],
          }
        : validCheck,
    );
    // A visa no longer valid cannot be varied for any period (RV3.1); a new
    // resident visa after expiry is assessed under RV4. While its validity is
    // open, no period is confirmed either.
    // While the visa's validity is open, a period is stated as a condition.
    const ifValid = valid === undefined && months !== undefined;
    // RV3.20.1's period runs from the current resident visa grant; the other
    // special provisions (RV3.15, RV3.20.5, RV3.20.10) say nothing of it
    // (task 227).
    const fromGrant = basis === 'australian';
    const longerCheck = ctx.check(
      'NZ-P1-3',
      '较长及特别旅行期限',
      'Longer or special travel period',
      all(valid, long),
      valid === false
        ? australian
          ? [
              ...ref('SRC-230', 'RV3.1'),
              ...ref('SRC-575', 'While you are in New Zealand → Travel'),
              ...ref('SRC-678', 'R5.30.1'),
            ]
          : ref('SRC-230', 'RV3.1, RV4.1')
        : [
            ...ref('SRC-230', 'RV3.5, RV3.15, RV3.20.1–.10'),
            ...ref('SRC-822', 'RV3.20.15–RV3.20.20, pp9–10'),
          ],
      valid === false
        ? australian
          ? `凭澳大利亚身份到埠获发的居民签证已于 ${lapsedOn} 失效，不能再变更旅行条件，也就没有较长或特别期限；回到新西兰时可凭澳大利亚身份另获居民签证。`
          : '居民签证已失效，不能再变更旅行条件，也就没有较长或特别期限；须按 RV4 再次申请居民签证。'
        : restricted === true
          ? `受入境禁令限制，仅在境内可批 ${travel.shortDays} 天。`
          : `${ifValid ? '签证在递交日是否仍有效尚未确认（见「有效居民签证与旅行变更」一项）；若仍有效，' : ''}${
              extended && long
                ? `特别条款支持 ${travel.extendedMonths} 个月${fromGrant ? '，澳洲条款从当前居民签获批日起算' : ''}。`
                : ordinary && long
                  ? annualZh
                  : '核对在境天数、税务、旧投资类、澳籍或澳永居首次变更、公民伴侣或海外外派的书面证明。AIP 单独适用 RV3.15 待确认。'
            }`,
      valid === false
        ? australian
          ? `The resident visa issued on arrival on an Australian basis ended on ${lapsedOn}, so its travel conditions cannot be varied for any period. A new resident visa can be granted on your next arrival on that basis.`
          : 'The resident visa is no longer valid, so its travel conditions cannot be varied for any period. Apply again for a resident visa under RV4.'
        : restricted === true
          ? `An entry restriction permits only ${travel.shortDays} days and only onshore.`
          : ifValid
            ? `Whether the visa is still valid on the application date is not confirmed (see "Valid residence and variation"). If it is, ${
                extended && long
                  ? `the special provision supports ${travel.extendedMonths} months${fromGrant ? '; the Australian period runs from the current resident visa grant' : ''}.`
                  : annualEn
              }`
            : extended && long
              ? `The special provision supports ${travel.extendedMonths} months${fromGrant ? '; the Australian period runs from the current resident visa grant' : ''}.`
              : ordinary && long
                ? annualEn.charAt(0).toUpperCase() + annualEn.slice(1)
                : 'Check presence, tax residence, legacy investment, first Australian variation, written partner support or documented secondment. RV3.15 does not expressly cover AIP.',
      'PD-221',
    );
    // Whether the resident time on an earlier visa issued on arrival counts
    // for RV3.5, with the basis unconfirmed or the first such visa not
    // dated, where it changes the period.
    const ordinaryKnown =
      australian === null
        ? ordinaryGeneral
        : australian
          ? ordinaryOn(true, firstDay(firstResident, firstResident))
          : undefined;
    // Also where the special period is open too and the 12 months stay open
    // for this reason, so that neither period is left unexplained.
    const ordinaryNote =
      ordinary === undefined &&
      ordinaryKnown !== undefined &&
      valid !== false &&
      (changes(longer(extended, ordinaryKnown), longer(extended)) ||
        (extended === undefined &&
          changes(longer(false, ordinaryKnown), longer(false)))) &&
      (australian === null
        ? ctx.L(
            '一般 12 个月变更按首次居民在境日和跨签证的居民在境日判断；所依据的居民签证是否凭澳大利亚身份到埠获发尚未确认，可计入的居民时间因此待定。',
            'The 12-month variation counts the first day as a resident and the days as a resident across visas. Whether your resident visa was issued on arrival on an Australian basis is not confirmed, so the resident time that counts is open.',
          )
        : earliestResident
          ? ctx.L(
              `「首次以居民身份在新西兰的日期」未填，而你在 ${earliestResident} 已首次入境；首次居民在境日可能更早，一般 12 个月变更待定。`,
              `"First day in New Zealand as a resident" is not given and you first arrived on ${earliestResident}, so your first day as a resident may be earlier and the 12-month variation is open.`,
            )
          : ctx.L(
              '「首次以居民身份在新西兰的日期」和首次入境日都未填；首次居民在境日可能更早，一般 12 个月变更待定。',
              'Neither "First day in New Zealand as a resident" nor your first arrival is given, so your first day as a resident may be earlier and the 12-month variation is open.',
            ));
    // Whether the partnership route of RV3.20.5(a)(i) counts, with the basis
    // unconfirmed, where it changes the period.
    const sponsoredNote =
      readingsDiffer &&
      routeDiffers &&
      ctx.L(
        '按公民伴侣依据，「本次居民签证凭这段伴侣关系获批」一项只适用于不是凭澳大利亚身份到埠获发的居民签证；所依据的居民签证是否这样获发尚未确认，这一项能否适用待定。',
        'The route for a resident visa granted on this partnership does not cover one issued on arrival on an Australian basis. Whether yours was issued that way is not confirmed, so that route is open.',
      );
    const validityNote =
      valid === undefined &&
      long !== false &&
      months === undefined &&
      ctx.L(
        '须签证在递交日仍有效，这一点尚未确认（见「有效居民签证与旅行变更」一项）。',
        'This needs the visa to be valid on the application date, which is not confirmed (see "Valid residence and variation").',
      );
    const heldBeforeNote =
      basis === 'australian' &&
      heldBefore &&
      turnsOn(all(inAustralianPeriod, notUsedBefore)) &&
      (heldConfirmed
        ? ctx.L(
            `RV3.20.1 写明已持有居民签证超过 ${travel.extendedMonths} 个月者改按 RV3.5、RV3.10 或永居申请，但没有说明当前签证之前所持签证的时间是否计入；你在当前到埠签证之前已是居民（${heldFrom} 起），特别期限能否适用待定。`,
            `RV3.20.1 sends those who have held a resident visa for over ${travel.extendedMonths} months to RV3.5, RV3.10 or a permanent resident visa, without saying whether time before the current visa counts. You were a resident before your current visa issued on arrival (from ${heldFrom}), so the special period is open.`,
          )
        : heldFrom
          ? ctx.L(
              `RV3.20.1 写明已持有居民签证超过 ${travel.extendedMonths} 个月者改按 RV3.5、RV3.10 或永居申请；「首次以居民身份在新西兰的日期」未填，而你在 ${heldFrom} 已首次入境，当前到埠签证之前可能已是居民，特别期限能否适用待定。`,
              `RV3.20.1 sends those who have held a resident visa for over ${travel.extendedMonths} months to RV3.5, RV3.10 or a permanent resident visa. "First day in New Zealand as a resident" is not given and you first arrived on ${heldFrom}, so you may have been a resident before your current visa and the special period is open.`,
            )
          : ctx.L(
              `RV3.20.1 写明已持有居民签证超过 ${travel.extendedMonths} 个月者改按 RV3.5、RV3.10 或永居申请；「首次以居民身份在新西兰的日期」和首次入境日都未填，当前到埠签证之前可能已是居民，特别期限能否适用待定。`,
              `RV3.20.1 sends those who have held a resident visa for over ${travel.extendedMonths} months to RV3.5, RV3.10 or a permanent resident visa. Neither "First day in New Zealand as a resident" nor your first arrival is given, so you may have been a resident before your current visa and the special period is open.`,
            ));
    const heldNote =
      valid !== false &&
      restricted !== true &&
      held?.met !== true &&
      held?.conditions;
    const notes = [
      validityNote,
      openNote,
      ordinaryNote,
      sponsoredNote,
      heldBeforeNote,
      heldNote,
    ].filter(Boolean);
    const basisPending =
      notes.some(
        (note) => note && note !== validityNote && note !== heldNote,
      ) ||
      ((validityNote || ifValid) && validityOpen);
    checks.push(
      withCommitmentReadings(
        {
          ...longerCheck,
          explanation: [longerCheck.explanation, ...notes].join(' '),
          ...(basisPending && {
            pendingDetails: [
              ...new Set([...(longerCheck.pendingDetails ?? []), 'PD-545']),
            ],
          }),
        },
        readings,
      ),
    );
    // Failure to qualify for a longer duration does not block an onshore variation.
  } else {
    const elapsed =
      r.lapse && r.lapse <= ctx.date
        ? daysBetween(r.lapse, ctx.date)
        : undefined;
    const within = (months: number) =>
      r.lapse ? ctx.date < addMonths(r.lapse, months) : undefined;
    const expiry = t.atExpiry;
    const variation =
      expiry?.variation === undefined
        ? undefined
        : expiry.variation === '14-days'
          ? atMost(elapsed, travel.shortDays)
          : expiry.variation === '12-months'
            ? within(travel.annualMonths)
            : expiry.variation === '24-months'
              ? within(travel.extendedMonths)
              : false;
    const special =
      t.variationBasis === 'partner'
        ? partnerVariation(t, t.sameOngoingSponsoredPartnership)
        : t.variationBasis === 'secondment'
          ? all(
              expiry?.secondmentQualified,
              t.employerConfirmsSecondmentAndResidence,
              atMost(t.totalSecondmentYears, travel.maximumSecondmentYears),
              within(travel.extendedMonths),
            )
          : held
            ? held.met
            : t.variationBasis === undefined
              ? undefined
              : false;
    // At expiry, a 12-month variation can also be established from actual
    // recorded trips, under RV3.5 in calendar months as for a variation.
    // Current compliance, character and tax answers cannot prove their
    // historical values.
    const atLapse = (days: number) =>
      r.lapse
        ? any(
            ...annualPortions(r.lapse).map(([from, until]) =>
              atLeast(r.residentDays(from, until), days),
            ),
          )
        : undefined;
    const calculatedAnnual = all(
      expiry?.conditionsCompliedWith,
      expiry?.noEntryRestrictions,
      r.first && r.lapse
        ? addMonths(r.first, travel.annualMonths) <= r.lapse
        : undefined,
      any(
        atLapse(time.prvPortionDays.value),
        all(
          atLapse(time.prvTaxPortionDays.value),
          expiry?.taxResidenceConfirmed,
        ),
      ),
      within(travel.annualMonths),
    );
    const variationAtExpiry =
      expiry?.variation === undefined ? calculatedAnnual : variation;
    const basis = linked
      ? eligiblePrincipal
      : !roleKnown
        ? undefined
        : any(
            variationAtExpiry,
            all(expiry?.eligibleForPrv, within(travel.extendedMonths)),
            special,
          );
    readings = held?.readings ?? [];
    const heldNote = held && held.met !== true ? held.conditions : '';
    checks.push(
      withCommitmentReadings(
        ctx.check(
          'NZ-P1-4',
          '失效后的再次居民签证',
          'Second or subsequent residence',
          all(
            r.expired,
            basis,
            complies,
            restricted === undefined ? undefined : !restricted,
          ),
          [
            ...ref('SRC-230', 'RV4.1, RV4.5, RV4.10, RV4.15, RV4.20'),
            ...ref('SRC-822', 'RV4.20.15–RV4.20.20, pp11–12'),
          ],
          `须为旅行原因失效且未违反附加条件，失效时符合的变更至今有效、当时符合永居且距今未满 ${travel.extendedMonths} 个月，或符合特别条款。${heldNote}`,
          `The visa must have expired through travel, without a breach. A variation available at expiry must still run, PRV eligibility at expiry must be less than ${travel.extendedMonths} months ago, or a special provision must apply.${heldNote && ' ' + heldNote}`,
          'PD-221',
        ),
        readings,
      ),
    );
    const character = ctx.character();
    checks.push(
      t.filipinoDairyExceptionClaimed && character.status !== 'MET'
        ? ctx.check(
            character.id,
            '特定历史奶农品格条款',
            'Historical dairy-worker character exception',
            undefined,
            [...character.sources, ...ref('SRC-230', 'RV4.20.10')],
            '须核实菲律宾奶农历史签证、后续披露及其他品格条件。',
            'INZ must verify the historical Filipino dairy visas, later disclosures and remaining character grounds.',
            'PD-221',
          )
        : character,
    );
    checks.push(formerReview(ctx, pr), furtherPolice(ctx, pr));
  }
  const fee =
    action === 'variation'
      ? p.residentFeeReference.value.variation
      : p.residentFeeReference.value.subsequent;
  checks.push(
    ...residentFilingChecks(ctx),
    ...(action === 'subsequent' ? ctx.residenceFilingChecks('subsequent') : []),
    ctx.check(
      'NZ-P1-FEE',
      '旅行申请费用',
      'Travel application fee',
      undefined,
      p.residentFeeReference.sources,
      `官方费用审查表参考 NZ$${fee}，递交费率须查询 INZ。`,
      `Official review reference NZ$${fee}. Confirm the filing charge with INZ.`,
      'PD-225',
    ),
  );
  const path = ctx.path(
    'NZ-TRAVEL',
    '居民签证旅行条件',
    'Resident visa travel conditions',
    checks,
    ['NZ-P1-FEE', 'NZ-P1-3'],
  );
  return {
    ...path,
    assumptions: [...path.assumptions, ...readings.map(({ text }) => text)],
  };
}

// The ways to show commitment that RV2.5 suspends.
const suspendable = (method: Commitment) =>
  method === 'investment' ||
  method === 'legacy-investment' ||
  method === 'business';

function commitmentMet(
  pr: PrvEvidence,
  first: string | undefined,
  granted: string | undefined,
  on: string,
  counts: CommitmentCounts | undefined,
  legacyDaysMet?: boolean,
  answeredOn = on,
  // Only these ways, leaving out the days in each part (the projected dates
  // count those).
  only?: readonly string[],
) {
  const inWindow = <K extends keyof typeof nzPrvWindowEnds>(key: K) =>
    nzWindowMatches(pr[nzPrvWindowEnds[key]], on, answeredOn)
      ? pr[key]
      : undefined;
  // RV2.5 Note: RV2.5.10 and RV2.5.15 are suspended for applications made
  // from this date (decided under the instructions then applicable, SRC-071
  // s72(1)). RV2.5.10(a)(ii) and RV2.5.15(a) also need a resident visa
  // approved before the earlier date.
  const available = on < p.commitmentSuspendedFrom.value;
  const approvedInTime =
    granted === undefined
      ? undefined
      : granted < p.commitmentApprovedBefore.value;
  const ordinary = only
    ? false
    : (legacyDaysMet ??
      all(
        atLeast(counts?.[0], time.prvPortionDays.value),
        atLeast(counts?.[1], time.prvPortionDays.value),
      ));
  const alternatives = pr.otherCommitments?.map((method) => {
    if (only && !only.includes(method)) return false;
    switch (method) {
      case 'tax':
        return all(
          only ? true : atLeast(counts?.[0], time.prvTaxPortionDays.value),
          only ? true : atLeast(counts?.[1], time.prvTaxPortionDays.value),
          inWindow('taxResidenceConfirmedForWholePeriod'),
          not(inWindow('treatyResidentElsewhere')),
        );
      case 'legacy-investment':
        return all(available, pr.oldBusinessInvestorConditionsMet);
      case 'investment':
        return all(
          available,
          approvedInTime,
          atLeast(pr.qualifyingNzInvestmentNzd, commitment.investmentNzd),
          atLeast(pr.investmentMonthsAfterGrant, commitment.investmentMonths),
        );
      case 'business':
        return all(
          available,
          approvedInTime,
          any(
            pr.businessFoundedOrPurchased,
            atLeast(pr.businessSharePercent, commitment.businessSharePercent),
          ),
          atLeast(
            inWindow('successfulBusinessMonthsImmediatelyBeforeApplication'),
            commitment.businessMonths,
          ),
          inWindow('goingConcernAccountsCertified'),
        );
      case 'base': {
        const familyDays = nzPrvFamilyDaysAreWindowed(
          pr.includedFamilyDaysInTwoYears,
        )
          ? inWindow('includedFamilyDaysInTwoYears')
          : pr.includedFamilyDaysInTwoYears;
        const home =
          pr.homePurchasedOn && first
            ? pr.homePurchasedOn >= first &&
              pr.homePurchasedOn <=
                addMonths(first, commitment.homePurchaseMonths) &&
              pr.homePurchasedOn <= on
            : undefined;
        return all(
          familyDays?.every((days) => days >= time.prvPortionDays.value),
          atLeast(counts?.[0], time.prvTaxPortionDays.value),
          any(
            all(home, pr.stillOwnAndOccupyFamilyHome),
            atLeast(
              inWindow('qualifyingEmploymentMonthsInTwoYears'),
              commitment.employmentMonths,
            ),
          ),
        );
      }
    }
  });
  return any(ordinary, ...(alternatives ?? [undefined]));
}

// How the result reads RV2.5.10 and RV2.5.15 where the instructions leave
// the case open, for an application made on `on`: stated in the assumptions
// and listed as pending details of NZ-P2-2 when a claimed commitment depends
// on it.
function commitmentReadings(
  ctx: NzContext,
  pr: PrvEvidence,
  on = ctx.date,
): { pd: string; text: string }[] {
  const claimed = (...methods: Commitment[]) =>
    methods.some((method) => pr.otherCommitments?.includes(method));
  const suspended = p.commitmentSuspendedFrom.value;
  const notes: { pd: string; text: string }[] = [];
  if (claimed('investment', 'legacy-investment', 'business') && on < suspended)
    notes.push({
      pd: 'PD-660',
      text: ctx.L(
        `投资与经营方式按递交时适用的条文判断（SRC-071 s72(1)）：${suspended} 前递交的申请按暂停前的条文核对。递交时适用的 RV2.5 本身已写明这两种方式自 ${suspended} 起暂停，原文没有直说此前递交、该日及以后才决定的申请能否仍用投资或经营方式（PD-660）。`,
        `Investment and business are assessed under the instructions in force when the application is made (SRC-071 s72(1)): an application made before ${suspended} is checked against the instructions before the suspension. The RV2.5 in force at that time already says both routes are suspended from ${suspended}, and it does not say expressly whether an application made earlier but decided on or after that date can still rely on investment or a business (PD-660).`,
      ),
    });
  // The approval date only matters while the routes are open.
  if (claimed('investment', 'business') && on < suspended)
    notes.push({
      pd: 'PD-661',
      text: ctx.L(
        '新投资方式与经营的获批日界限按问卷「居民签证（Resident Visa）」一项填写的获批日期判断。持有过多张居民签证，或签证的批准（approved）与签发（granted）不在同一天时，原文没有说明以哪一天为准（PD-661）。',
        'The approval date limit for the newer investment route and business uses the date granted entered under Resident visa in the questionnaire. The instructions do not say which date applies if you have held more than one resident visa, or if a visa was approved and granted on different days (PD-661).',
      ),
    });
  return notes;
}

// The readings' pending details on NZ-P2-2, whatever its status.
function withCommitmentReadings(
  check: CountryCheck,
  readings: { pd: string }[],
): CountryCheck {
  if (!readings.length) return check;
  return {
    ...check,
    pendingDetails: [
      ...new Set([
        ...(check.pendingDetails ?? []),
        ...readings.map(({ pd }) => pd),
      ]),
    ],
  };
}

function attachedConditions(
  ctx: NzContext,
  a: PrvEvidence,
  forCitizenship: boolean,
) {
  if (hasDate(ctx.time.permanentResidentVisa, ctx.date)) return true;
  if (a.conditions === 'none' || a.conditions === 'confirmed') return true;
  if (a.conditions === 'outstanding' || a.conditions === 'breached')
    return false;
  if (a.conditions === 'compliant-pending') return undefined;
  return ctx.time.conditions === 'none'
    ? true
    : ctx.time.conditions === 'outstanding'
      ? false
      : ctx.time.conditions === 'met' && forCitizenship
        ? true
        : undefined;
}

// SRC-073: a Religious Worker gets a permanent resident visa only 5 years
// after their first day in New Zealand as a resident.
function religiousYearsPending(ctx: NzContext, r: ResidentRecord) {
  return (
    ctx.time.residentVisa?.category === 'religious-worker' &&
    !!r.first &&
    ctx.date < afterYears(r.first, time.religiousWorkerYears.value)
  );
}

// Days in New Zealand after the first arrival on any visa, in the two
// portions before the application: at most the days there as a resident,
// on either basis of the resident visa.
function presenceIn(
  ctx: NzContext,
  r: ResidentRecord,
  from: string,
  until: string,
) {
  const { firstArrival } = ctx.time;
  let count = 0;
  for (let on = from; on < until; on = addDays(on, 1))
    if (
      (firstArrival === undefined || on >= firstArrival) &&
      !r.trips?.some((trip) => nzTripAwayOn(trip, on))
    )
      count++;
  return count;
}

function presenceAtMost(ctx: NzContext, r: ResidentRecord): [number, number] {
  const split = addDays(ctx.date, -time.prvPeriodDays.value);
  return [
    presenceIn(ctx, r, split, ctx.date),
    presenceIn(ctx, r, addDays(ctx.date, -time.prvHeldDays.value), split),
  ];
}

// RV2.5(b) counts from the first day in New Zealand as a resident, which is
// no earlier than the first arrival on any visa (a visa issued on arrival is
// first held on arriving, R5.30.1). Until that is far enough back the
// requirement is unmet whatever the basis of the resident visa.
const arrivedTooRecently = ({ time: { firstArrival }, date }: NzContext) =>
  firstArrival !== undefined &&
  daysBetween(firstArrival, date) < time.prvFirstDayDays.value;

function australianPrvTimeline(
  ctx: NzContext,
  pr: PrvEvidence,
  r: ResidentRecord,
) {
  const { date } = ctx;
  const { trips } = r;
  const granted = pr.australianPrvGrantedOn;
  const verified = pr.australianPrvVerifiedOn;
  const lapse = pr.australianPrvLapsedOn;
  const abroadAt = (on: string) =>
    trips?.some((trip) => nzTripAwayOn(trip, on));
  const recordKnown =
    granted !== undefined &&
    verified !== undefined &&
    granted <= verified &&
    !abroadAt(granted) &&
    (!lapse || (granted <= lapse && lapse <= verified));
  // A verified lapse ends the holding period. A recorded absence spanning
  // that lapse and the assessment date rules out re-entry in the meantime.
  const stillAwayAfterLapse =
    lapse !== undefined &&
    lapse <= date &&
    trips?.some((trip) => trip.departed <= lapse && nzTripAwayOn(trip, date));
  const latestKnown =
    recordKnown && granted <= date && (date <= verified || stillAwayAfterLapse);
  const expired = latestKnown ? (hasDate(lapse, date) ?? false) : undefined;
  const first = pr.firstAustralianPrvVisaOn;
  const firstKnown =
    first !== undefined && (!granted || first <= granted) && !abroadAt(first);
  const confirmedFirst = firstKnown ? first : recordKnown ? granted : undefined;
  const sameVisaHolding = latestKnown
    ? all(
        daysBetween(granted, expired && lapse ? lapse : date) >=
          time.prvHeldDays.value,
        !expired ||
          (lapse !== undefined &&
            daysBetween(lapse, date) <=
              p.formerResident.value.ordinaryGraceDays),
        daysBetween(confirmedFirst ?? granted, date) >=
          time.prvFirstDayDays.value,
      )
    : undefined;
  // RV2.5(a)(ii) describes a recently expired qualifying visa. The manual
  // does not say how it applies when the person has since been issued a new
  // visa. A previous grant cannot qualify if its latest possible expiry is
  // outside the grace period or its earliest possible start is too recent.
  const priorVisaUnresolved =
    latestKnown &&
    sameVisaHolding === false &&
    daysBetween(granted, date) <= p.formerResident.value.ordinaryGraceDays &&
    (!firstKnown || daysBetween(first, granted) >= time.prvHeldDays.value);
  const hasEarlierResidence =
    firstKnown &&
    (first === granted || trips?.some((trip) => trip.returned === granted));
  // RV1.15.5 counts verified periods as a resident, including travel days.
  const residentDays = (from: string, until: string) => {
    if (
      !trips ||
      !recordKnown ||
      (addDays(until, -1) > verified && !stillAwayAfterLapse) ||
      (!hasEarlierResidence && from < granted)
    )
      return undefined;
    let count = 0;
    for (let on = from; on < until; on = addDays(on, 1)) {
      if (
        on < (confirmedFirst ?? granted) ||
        (lapse && on > lapse) ||
        (on === lapse && !trips.some((trip) => trip.departed === on))
      )
        continue;
      const inNz = nzLocationOn(trips, date, r.answeredInNz, on);
      if (inNz === undefined) return undefined;
      if (inNz) count++;
    }
    return count;
  };
  const split = addDays(date, -time.prvPeriodDays.value);
  const recent = residentDays(split, date);
  const earlier = residentDays(addDays(date, -time.prvHeldDays.value), split);
  return {
    expired,
    confirmedFirst,
    first: firstKnown ? first : undefined,
    holding: arrivedTooRecently(ctx)
      ? false
      : priorVisaUnresolved
        ? undefined
        : sameVisaHolding,
    holdingPending: priorVisaUnresolved ? 'PD-547' : 'PD-545',
    counts: [recent, earlier] as CommitmentCounts,
    residentDays,
    // The verified days inside a window are a floor for it: without an
    // earlier resident record those before the grant are unknown, and those
    // after the verified day are too.
    residentDaysAtLeast: (from: string, until: string) => {
      const known = residentDays(from, until);
      if (known !== undefined || !recordKnown) return known;
      const start = !hasEarlierResidence && from < granted ? granted : from;
      const end = until > addDays(verified, 1) ? addDays(verified, 1) : until;
      return start < end ? residentDays(start, end) : undefined;
    },
  };
}

function prvPath(
  ctx: NzContext,
  a: NzResidentAnswers,
  r: ResidentRecord,
  old?: NzPathway,
  australian?: ReturnType<typeof australianPrvTimeline> | null,
  answeredOn = ctx.date,
): CountryPathway {
  const pr = a.prv ?? {};
  const checks: CountryCheck[] = [];
  const finish = () =>
    ctx.path('NZ-PRV', '永久居民签证', 'Permanent Resident Visa', checks, [
      'NZ-P2-7',
    ]);
  if (nzAlreadyHoldsPrv(ctx.time.permanentResidentVisa, ctx.date))
    return {
      id: 'NZ-PRV',
      title: ctx.L('永久居民签证', 'Permanent Resident Visa'),
      checks: [],
      assumptions: [],
      status: 'NOT_APPLICABLE' as const,
      summary: ctx.L(
        '已持永久居民签证。',
        'You already hold a Permanent Resident Visa.',
      ),
    };
  const linked = isLinkedPrv(ctx.time, pr);
  const unclearRole =
    pr.role === 'independent-review' ||
    (!pr.role && ctx.time.nonPrincipal !== false);
  const investor = isInvestorPrv(ctx.time, pr);
  const standardTimeChecks =
    r.standardTimeline && r.expired === false ? old?.checks : undefined;
  const fromPilot = (locator: string) =>
    standardTimeChecks?.find((check) =>
      check.sources.some((source) => source.locator === locator),
    )?.met;
  const holdingEnd = r.expired && r.lapse ? r.lapse : ctx.date;
  const held =
    fromPilot('RV2.5(a)(i)') ??
    (r.granted
      ? daysBetween(r.granted, holdingEnd) >= time.prvHeldDays.value
      : undefined);
  const grace =
    r.expired && r.lapse
      ? investor
        ? ctx.date <=
          addMonths(r.lapse, p.formerResident.value.investorGraceMonths)
        : daysBetween(r.lapse, ctx.date) <=
          p.formerResident.value.ordinaryGraceDays
      : r.expired === false
        ? true
        : undefined;
  const roleEligible = unclearRole
    ? undefined
    : linked
      ? pr.principalHoldsPrv
      : true;
  checks.push(
    ctx.check(
      'NZ-P2-6',
      '原申请身份与首次居民入境',
      'Original application role and first resident entry',
      all(
        australian?.confirmedFirst
          ? hasDate(australian.confirmedFirst, ctx.date)
          : r.entered,
        roleEligible,
      ),
      ref('SRC-072', 'RV1.5(d), RV1.20(b), RV1.20.1–.20; R5.66.5(b)'),
      '随同者通常随原主申获永居，无需自行满足在境天数。离异、保护令、主申定罪、死亡或入籍时，核对独立评估或子女的监护及居住证明。',
      'Linked applicants normally qualify through their original principal. For separation, protection orders, convictions, death or citizenship, verify independent assessment or the child’s custody and household.',
      'PD-222',
    ),
  );
  if (!linked) {
    if (investor) {
      checks.push(
        ctx.check(
          'NZ-P2-3',
          '投资类居民持签期',
          'Investor residence period',
          all(held, grace),
          ref('SRC-072', 'RV2.10(a)–(b)'),
          `投资、父母退休或 AIP 申请人须持居民签满 ${time.prvHeldDays.value} 天，若已失效须在 ${p.formerResident.value.investorGraceMonths} 个自然月内申请。`,
          `Migrant investors, Parent Retirement and AIP holders need ${time.prvHeldDays.value} days on residence; former holders must apply within ${p.formerResident.value.investorGraceMonths} calendar months.`,
        ),
      );
    } else if (nzPrvCommitmentsApply(ctx.time, pr, ctx.date)) {
      checks.push(
        ctx.check(
          'NZ-P2-1',
          '连续持签与首次居民入境期',
          'Continuous residence visa and first resident day',
          australian === undefined
            ? all(
                held,
                grace,
                fromPilot('RV2.5(b)') ??
                  (r.first
                    ? daysBetween(r.first, ctx.date) >=
                      time.prvFirstDayDays.value
                    : undefined),
              )
            : australian
              ? australian.holding
              : arrivedTooRecently(ctx)
                ? false
                : undefined,
          australian === undefined
            ? [...time.prvHeldDays.sources, ...p.formerResident.sources]
            : [
                ...ref('SRC-676', 'RV2.5(a)–(b)'),
                ...ref('SRC-677', 'RV3.20.1(a)–(b)'),
                ...ref('SRC-678', 'R5.30.1'),
                ...ref('SRC-575', 'While you are in New Zealand → Travel'),
                ...time.prvHeldDays.sources,
                ...p.formerResident.sources,
              ],
          australian === undefined
            ? `持签和首次居民入境分别满 ${time.prvHeldDays.value} 天。曾持有人须在签证失效前满足持签期；${p.formerResident.value.ordinaryGraceDays} 天宽限从实际失效日起算，缺该日期时待确认。`
            : australian === null
              ? arrivedTooRecently(ctx)
                ? `首次入境新西兰距今不足 ${time.prvFirstDayDays.value} 天，无论所依据的居民签证是否凭澳大利亚身份到埠获发，首次居民入境期都未满。`
                : '请确认本次永居申请所依据的居民签证是否凭澳大利亚身份到埠获发。'
              : arrivedTooRecently(ctx)
                ? `首次入境新西兰距今不足 ${time.prvFirstDayDays.value} 天，首次居民入境期未满；任何前一张居民签证都补不足这段时间。`
                : `须连续持有同一张到埠居民签证满 ${time.prvHeldDays.value} 天；离境失效后重新获签，从新签证获批日起算。曾持有人按实际失效日核对持签期及 ${p.formerResident.value.ordinaryGraceDays} 天宽限。`,
          australian === undefined
            ? `Check ${time.prvHeldDays.value} days on the visa and since first resident entry. A former holder must meet the holding period before expiry. The ${p.formerResident.value.ordinaryGraceDays}-day grace period needs the actual lapse date.`
            : australian === null
              ? arrivedTooRecently(ctx)
                ? `You first arrived in New Zealand less than ${time.prvFirstDayDays.value} days ago, so the period since your first day as a resident is not met, however your resident visa was issued.`
                : 'Confirm whether the resident visa you are relying on was issued on arrival on an Australian basis.'
              : arrivedTooRecently(ctx)
                ? `You first arrived in New Zealand less than ${time.prvFirstDayDays.value} days ago, so the period since your first day as a resident is not met, and no earlier visa can make it up.`
                : `You must have held the same resident visa issued on arrival for ${time.prvHeldDays.value} days continuously. If it lapsed and you received a new visa, count from the new grant. For former holders, the actual lapse date determines the holding period and the ${p.formerResident.value.ordinaryGraceDays}-day grace period.`,
          australian === undefined
            ? undefined
            : (australian?.holdingPending ?? 'PD-545'),
        ),
      );
      const oldPortions = standardTimeChecks?.filter((check) =>
        check.sources.some((source) => source.locator === 'RV2.5.1'),
      );
      const legacyDaysMet = oldPortions?.length
        ? all(...oldPortions.map((check) => check.met))
        : undefined;
      const needsCounts =
        !oldPortions?.length ||
        (legacyDaysMet !== true &&
          pr.otherCommitments?.some(
            (method) => method === 'tax' || method === 'base',
          ));
      const counts =
        australian === undefined
          ? needsCounts
            ? r.portions(ctx.date)
            : undefined
          : australian?.counts;
      const commitmentWith = (
        days: CommitmentCounts | undefined,
        first: string | undefined,
      ) =>
        commitmentMet(
          pr,
          first,
          ctx.time.residentVisa?.granted,
          ctx.date,
          days,
          australian === undefined ? legacyDaysMet : undefined,
          answeredOn,
        );
      let commitment = commitmentWith(
        counts,
        australian === undefined ? r.first : australian?.first,
      );
      // Resident days not verified on a visa issued on arrival, or with the
      // basis unconfirmed, are at most the days in New Zealand: too few even
      // then leaves the commitments unmet (the result only rises with them).
      const most =
        australian === undefined ? undefined : presenceAtMost(ctx, r);
      const bounded =
        most &&
        commitment === undefined &&
        commitmentWith(
          most.map((days, i) => counts?.[i] ?? days) as CommitmentCounts,
          australian?.first,
        ) === false;
      if (bounded) commitment = false;
      // With the basis unconfirmed only what both readings give is kept.
      if (
        australian === null &&
        commitmentMet(
          pr,
          r.first,
          ctx.time.residentVisa?.granted,
          ctx.date,
          r.portions(ctx.date),
          undefined,
          answeredOn,
        ) !== commitment
      )
        commitment = undefined;
      const details =
        (australian === undefined
          ? oldPortions?.map((check) => check.text).join(' / ')
          : undefined) ??
        // Where the ceiling decided it, an unknown portion shows its ceiling.
        (bounded && commitment === false
          ? most
              .map(
                (ceiling, i) =>
                  counts?.[i] ?? ctx.L(`至多 ${ceiling}`, `at most ${ceiling}`),
              )
              .join(', ')
          : counts?.some((days) => days !== undefined)
            ? counts
                .map((days) => days ?? ctx.L('待确认', 'unknown'))
                .join(', ')
            : undefined);
      // RV3.20.15–RV3.20.20 and RV4.20.15–RV4.20.20 take the place of the two
      // suspended ways.
      const instead =
        ctx.date >= p.commitmentSuspendedFrom.value &&
        commitment !== true &&
        pr.otherCommitments?.some((method) => suspendable(method));
      checks.push(
        withCommitmentReadings(
          ctx.check(
            'NZ-P2-2',
            '对新西兰的承诺证明',
            'Commitment to New Zealand',
            commitment,
            [
              ...ref('SRC-072', 'RV2.5.1–RV2.5.20; RV1.15.5, RV1.15.10'),
              ...p.commitmentApprovedBefore.sources,
              ...p.commitmentSuspendedFrom.sources,
              ...(instead
                ? ref(
                    'SRC-822',
                    'RV3.20.15–RV3.20.20, pp9–10; RV4.20.15–RV4.20.20, pp11–12',
                  )
                : []),
              ...ref('SRC-247', 'Becoming a New Zealand tax resident'),
              ...(australian === undefined ? [] : ref('SRC-679', 'RV1.15.5')),
            ],
            `两个区间各需 ${time.prvPortionDays.value} 天（${details ?? '待填写'}）。${australian === undefined ? '' : '可合计各张居民签证下已核实的实际在境日。'}未达时可选择税务居民、投资、经营或安家，以 IRD 证明、合规投资、认证账目或家庭及工作证据核对。新投资方式（RV2.5.10(a)(ii)）和经营（RV2.5.15）只适用于 ${p.commitmentApprovedBefore.value} 前获批居民签证的人；${p.commitmentSuspendedFrom.value} 起递交的申请不能再用投资（含旧商业投资类别）或经营方式，此前递交的按递交时的条文审理。${instead ? `在 ${p.commitmentApprovedBefore.value} 前已获居民签证、并已有合格投资或企业的，可改为申请 ${travel.extendedMonths} 个月旅行条件（RV3.20.15、RV3.20.20）；签证已失效的，可再次申请居民签证（RV4.20.15、RV4.20.20）。` : ''}`,
            `Each portion needs ${time.prvPortionDays.value} resident days (${details ?? 'unknown'}). ${australian === undefined ? '' : 'Verified days physically in New Zealand as a resident can count across visas. '}Alternative evidence is confirmed tax residence, qualifying investment, certified business accounts, or family and work/home records. The newer investment route (RV2.5.10(a)(ii)) and business (RV2.5.15) count only if your resident visa was approved before ${p.commitmentApprovedBefore.value}. Applications made on or after ${p.commitmentSuspendedFrom.value} can no longer rely on investment (including the former Business Investor category) or a business; earlier applications are decided under the instructions in force when they were made.${instead ? ` If your resident visa was granted, and you had a qualifying investment or business, before ${p.commitmentApprovedBefore.value}, you can apply instead for ${travel.extendedMonths} months of travel conditions (RV3.20.15, RV3.20.20) or, once the visa has expired, for a further resident visa (RV4.20.15, RV4.20.20).` : ''}`,
            australian !== undefined && (!counts || counts.includes(undefined))
              ? 'PD-546'
              : 'PD-222',
          ),
          commitmentReadings(ctx, pr),
        ),
      );
    }
    let conditions = attachedConditions(ctx, pr, false);
    if (religiousYearsPending(ctx, r)) conditions = false;
    checks.push(
      ctx.check(
        'NZ-P2-4',
        '居民签证附加条件',
        'Conditions on residence',
        conditions,
        ref('SRC-072', 'RV2.5(d), RV2.10(b)(iii)'),
        '须已满足全部 s49/s50 条件。投资、担保或工作条件期满时应核对 INZ 书面确认，可免费申请解除。',
        'All s49/s50 conditions must be fulfilled. Verify INZ confirmation of investment, sponsorship or work conditions; removal is free.',
        'PD-222',
      ),
    );
  }
  checks.push(
    ...residentFilingChecks(ctx),
    ctx.character(),
    furtherPolice(ctx, pr),
    ctx.check(
      'NZ-P2-5',
      '驱逐责任与体检豁免',
      'Deportation liability and medical exemption',
      all(
        not(a.travel?.restrictedEntry),
        pr.deportationLiability === undefined
          ? undefined
          : pr.deportationLiability === 'none',
      ),
      ref('SRC-230', 'RV2.1(b)–(d)'),
      '入境禁令、现行驱逐责任或责任暂停期阻止通常申请。永久居民签证无需重新体检或英语测试。',
      'An entry ban, deportation liability or its suspension bars ordinary application. No fresh medical examination or English test is required.',
    ),
  );
  if (australian ? australian.expired : r.expired)
    checks.push(formerReview(ctx, pr));
  checks.push(
    ctx.check(
      'NZ-P2-7',
      '永久居民申请费用',
      'Permanent residence fee',
      undefined,
      p.residentFeeReference.sources,
      `官方费用审查表参考 NZ$${p.residentFeeReference.value.permanent}。独立递表须另付，递交时向 INZ 核对。`,
      `Official review reference NZ$${p.residentFeeReference.value.permanent}. Separate applications attract separate charges; confirm with INZ.`,
      'PD-225',
    ),
  );
  const path = finish();
  // Keep the original standard-route projection only if non-time conditions are known.
  const onlyTime = checks
    .filter((c) => !['NZ-P2-1', 'NZ-P2-2', 'NZ-P2-7'].includes(c.id))
    .every((c) => c.status === 'MET');
  if (
    australian === undefined &&
    !investor &&
    !linked &&
    onlyTime &&
    r.standardTimeline &&
    r.expired === false &&
    old?.status === 'FUTURE' &&
    pr.otherCommitments?.length === 0
  )
    return {
      ...path,
      status: 'FUTURE' as const,
      earliestDate: old.earliestDate,
      assumptions: old.assumptions,
    };
  return {
    ...path,
    ...(path.status === 'MET' ? { earliestDate: ctx.date } : {}),
    assumptions: [
      ...path.assumptions,
      ...(checks.some((check) => check.id === 'NZ-P2-2')
        ? commitmentReadings(ctx, pr).map(({ text }) => text)
        : []),
    ],
  };
}

function assessPrv(
  ctx: NzContext,
  answers: NzResidentAnswers,
  mainApplicant = false,
  answeredOn = ctx.date,
) {
  const record = residentRecord(ctx, answers, answeredOn);
  const projection = standardProjection(ctx, record);
  const australian = mainApplicant
    ? australianPrvEvidence(ctx, answers, record)
    : undefined;
  const path = prvPath(
    ctx,
    answers,
    record,
    projection?.result.pathways.find((p) => p.id === 'NZ-PRV'),
    australian,
    answeredOn,
  );
  return {
    path: explainTripConflict(ctx, record, path),
    timeDate: prvTimeDateOf(
      ctx,
      answers,
      record,
      projection,
      path,
      australian,
      answeredOn,
    ),
  };
}

function australianPrvEvidence(
  ctx: NzContext,
  answers: NzResidentAnswers,
  record: ResidentRecord,
) {
  const pr = answers.prv ?? {};
  if (!nzAustralianPrvApplies(ctx.time, pr, ctx.date)) return undefined;
  if (nzAustralianPrvDatesApply(pr))
    return australianPrvTimeline(ctx, pr, record);
  if (pr.australianPrvBasis === 'other') return undefined;
  // R5.30.1 grants this visa at arrival. Use only the historical grant and
  // entry record to exclude that basis, independently of other pathways.
  const { residentVisa, firstArrival } = ctx.time;
  const { grantLocation, firstResidentEntry } = answers.travel ?? {};
  const granted = residentVisa?.granted;
  const otherVisa =
    grantLocation === 'offshore' ||
    (granted !== undefined &&
      ((firstArrival !== undefined && granted < firstArrival) ||
        firstResidentEntry === null ||
        (firstResidentEntry !== undefined && granted < firstResidentEntry)));
  return otherVisa ? undefined : null;
}

function includedPrv(ctx: NzContext, member: NzDependantAnswers, date: string) {
  const application = member.prvApplication;
  if (!application || !nzJointPrvAssessesMemberRole(application.prv?.role))
    return undefined;
  const person = createNzContext(
    {
      ...application,
      dateOfBirth: member.dateOfBirth,
      simulationDate: date,
      locale: ctx.locale,
    },
    { ...member, dependants: [], requiredFeePaid: ctx.requiredFeePaid },
  );
  return assessPrv(
    person,
    {
      travel: application.travel,
      prv: {
        ...application.prv,
        principalHoldsPrv: any(
          application.prv?.principalHoldsPrv,
          application.linkedToJointPrincipal,
        ),
      },
    },
    false,
    ctx.date,
  );
}

// The principal and the given members assessed for a joint application made
// on `date`, with the answers read as given; where each person is on that
// day comes from their listed trips (residentRecord).
function jointPrvOn(
  ctx: NzContext,
  resident: NzResidentAnswers,
  members: NzDependantAnswers[],
  date: string,
) {
  const later = createNzContext(
    { ...ctx.time, simulationDate: date },
    ctx.answers,
  );
  return [
    assessPrv(later, resident, true, ctx.date).path,
    ...members.map((member) => includedPrv(ctx, member, date)?.path),
  ];
}

// A joint application can be filed for its time requirements once everyone
// assessed in their own right meets theirs: the latest of the principal's
// date and each such member's own date or MET today. Linked members follow
// their original principal and do not move it, whatever their other answers
// (RV1.20). An own date can rest on investment or a business before their
// suspension (RV2.5 Note), or on parts counted back from that date
// (RV2.5.1), so with members assessed in their own right the latest date is
// given only if the principal and each of them still meet the time
// requirements on it; no later date is looked for.
function jointPrvPath(
  ctx: NzContext,
  resident: NzResidentAnswers,
  principal: CountryPathway,
  principalTimeDate: string | undefined,
): CountryPathway {
  if (principal.status === 'NOT_APPLICABLE') return principal;
  const members = (ctx.answers.dependants ?? []).filter((person) =>
    nzJointPrvIncludesMember(person.relation),
  );
  const assessed = members.map((member) => includedPrv(ctx, member, ctx.date));
  const inOwnRight = assessed.map(
    (own, index) =>
      !!own && !isLinkedPrv({}, members[index].prvApplication?.prv ?? {}),
  );
  const dates = assessed.map((own, index) =>
    !own || !inOwnRight[index] || own.path.status === 'MET'
      ? ctx.date
      : own.path.status === 'FUTURE'
        ? own.path.earliestDate
        : own.timeDate,
  );
  const jointDate =
    principalTimeDate && dates.every((date) => date)
      ? dates.reduce<string>(
          (latest, date) => (date! > latest ? date! : latest),
          principalTimeDate,
        )
      : undefined;
  // NZ-P2-1 (RV2.5(a)(i), (b)) and NZ-P2-2 (RV2.5.1–RV2.5.20), or NZ-P2-3
  // for investors (RV2.10).
  const timeMet = (path: CountryPathway | undefined) => {
    const time = path?.checks.filter(({ id }) =>
      ['NZ-P2-1', 'NZ-P2-2', 'NZ-P2-3'].includes(id),
    );
    return !!time?.length && time.every(({ status }) => status === 'MET');
  };
  const timeDate =
    jointDate &&
    (jointDate <= ctx.date ||
      !inOwnRight.includes(true) ||
      jointPrvOn(
        ctx,
        resident,
        members.filter((_, index) => inOwnRight[index]),
        jointDate,
      ).every(timeMet))
      ? jointDate
      : undefined;
  return withTimeDate(
    ctx,
    jointPrvResult(
      ctx,
      resident,
      principal,
      members,
      assessed.map((own) => own?.path),
    ),
    timeDate,
  );
}

function jointPrvResult(
  ctx: NzContext,
  resident: NzResidentAnswers,
  principal: CountryPathway,
  members: NzDependantAnswers[],
  individual: (CountryPathway | undefined)[],
): CountryPathway {
  const filing = ctx.residenceFilingChecks('permanent');
  // How the claimed commitments of the principal and of each member assessed
  // in their own right (RV1.20, RV2.5) are read, for a joint application made
  // on `on`.
  const prv = resident.prv ?? {};
  const shown = (path: CountryPathway | undefined) =>
    !!path?.checks.some((check) => check.id === 'NZ-P2-2');
  const memberReadings = (index: number, on = ctx.date) =>
    shown(individual[index])
      ? commitmentReadings(ctx, members[index].prvApplication?.prv ?? {}, on)
      : [];
  const readingsOn = (on: string) => {
    const all = [
      ...(shown(principal) ? commitmentReadings(ctx, prv, on) : []),
      ...members.flatMap((_, index) => memberReadings(index, on)),
    ];
    return all.filter(
      (reading, index) =>
        all.findIndex(({ pd }) => pd === reading.pd) === index,
    );
  };
  const readings = readingsOn(ctx.date);
  const firstPartner = members.findIndex(
    (member) => member.relation === 'partner',
  );
  const memberChecks = members.map((member, index) => {
    const own = individual[index];
    const mixedReturns = own?.pendingDetails?.includes('PD-563')
      ? nzMixedReturnDepartures(member.prvApplication?.trips)
      : undefined;
    const tripConflict = mixedReturns && own?.status === 'UNKNOWN';
    const partner = member.relation === 'partner';
    const id =
      partner && index === firstPartner
        ? 'NZ-P2-PARTNER'
        : `NZ-P2-${partner ? 'PARTNER' : 'CHILD'}-${index + 1}`;
    const detail =
      own?.status === 'FUTURE'
        ? own.earliestDate
        : own?.checks
            .filter((c) => own.decidedBy?.includes(c.id) && c.status !== 'MET')
            .map((c) => c.title)
            .join(', ');
    const check = ctx.check(
      id,
      partner
        ? '同表伴侣的永久居民资格'
        : `同表子女的永久居民资格（随行人 ${index + 1}）`,
      partner
        ? 'Permanent residence eligibility of the included partner'
        : `Permanent residence eligibility of child (family member ${index + 1})`,
      !own || own.status === 'UNKNOWN' ? undefined : own.status === 'MET',
      [
        ...ref(
          'SRC-072',
          'RV1.20(a)–(b), RV1.20.5 and examples; RV2.5, RV2.10',
        ),
        ...(tripConflict ? tripConflictSource : []),
      ],
      `核对本人原居民签的申请角色。独立获签者按自己的首入、持签、承诺和附加条件判断。原随同者按与原主申的关系核对。${detail ? '个人评估：' + detail + '。' : ''}`,
      `Check this member’s original residence role. Independently granted residents qualify on their own entry, residence, commitment and conditions. Linked members qualify through their original principal.${detail ? ' Individual assessment: ' + detail + '.' : ''}`,
      tripConflict ? 'PD-563' : 'PD-222',
    );
    // A member's readings are listed on their condition, as the principal's
    // are on NZ-P2-2.
    return withCommitmentReadings(
      tripConflict
        ? {
            ...check,
            explanation: `${check.explanation} ${tripConflictExplanation(ctx, mixedReturns)}`,
          }
        : check,
      memberReadings(index),
    );
  });
  const jointPath = ctx.path(
    principal.id,
    '永久居民签证',
    'Permanent Resident Visa',
    [...principal.checks, ...filing, ...memberChecks],
    ['NZ-P2-7'],
  );
  // Keep how everyone's claimed commitments were read in every outcome.
  const statedReadings = readings.map(({ text }) => text);
  const joint = {
    ...jointPath,
    assumptions: [...jointPath.assumptions, ...statedReadings],
  };
  // A joint application made on a projected date from the suspension on is
  // not read as an earlier filing: drop those readings and their details.
  const filedOn = (path: CountryPathway, on: string): CountryPathway => {
    const kept = readingsOn(on).map(({ pd }) => pd);
    const dropped = readings.filter(({ pd }) => !kept.includes(pd));
    if (!dropped.length) return path;
    const texts = dropped.map(({ text }) => text);
    const pds = dropped.map(({ pd }) => pd);
    const without = (list?: string[]) => {
      const left = list?.filter((pd) => !pds.includes(pd));
      return left?.length ? left : undefined;
    };
    return {
      ...path,
      assumptions: path.assumptions.filter((text) => !texts.includes(text)),
      checks: path.checks.map((check) =>
        check.pendingDetails?.some((pd) => pds.includes(pd))
          ? { ...check, pendingDetails: without(check.pendingDetails) }
          : check,
      ),
      pendingDetails: without(path.pendingDetails) ?? [],
    };
  };
  const results = [principal, ...individual];
  if (
    filing.some((condition) => condition.status === 'NOT_MET') ||
    results.some((result) => result?.status === 'NOT_MET')
  )
    return joint;
  const allDatesKnown =
    filing.every((condition) => condition.status === 'MET') &&
    results.every((result) => result?.earliestDate);
  const date = results.reduce(
    (latest, result) =>
      result?.earliestDate && result.earliestDate > latest
        ? result.earliestDate
        : latest,
    ctx.date,
  );
  if (date === ctx.date || !members.length) {
    if (!allDatesKnown)
      return { ...joint, status: 'UNKNOWN', earliestDate: undefined };
    return {
      ...joint,
      status: date === ctx.date ? 'MET' : 'FUTURE',
      earliestDate: date,
      assumptions: [...new Set([...principal.assumptions, ...statedReadings])],
    };
  }

  // Recheck the whole application on the first date everyone could file together.
  const projected = jointPrvOn(ctx, resident, members, date);
  if (!allDatesKnown || projected.some((result) => result?.status !== 'MET')) {
    // Once any child ages out or a resident's expiry grace ends, waiting longer cannot help.
    const agedOut = projected[0]?.checks.some(
      (c) => c.id === 'NZ-DEPENDANTS' && c.status === 'NOT_MET',
    );
    const pastGrace = projected.some(
      (result, index) =>
        results[index]?.earliestDate &&
        result?.checks.some(
          (c) =>
            (c.id === 'NZ-P2-1' || c.id === 'NZ-P2-3') &&
            c.status === 'NOT_MET',
        ),
    );
    // RV2.5 Note: the principal, or a member assessed in their own right,
    // shows commitment only through routes that cannot be used for an
    // application made on the projected date.
    const commitment = (path: CountryPathway | undefined) =>
      path?.checks.find((check) => check.id === 'NZ-P2-2')?.status;
    const suspendedOnly = (
      claimed: Commitment[] | undefined,
      today: CountryPathway | undefined,
      onDate: CountryPathway | undefined,
      // Their assessment today with only the routes kept.
      keeping: (kept: Commitment[]) => CountryPathway | undefined,
    ) =>
      !!claimed?.some(suspendable) &&
      commitment(today) === 'MET' &&
      // ...and the projection fails on it: reassessed on the projected date
      // their commitment is not met either.
      !!onDate &&
      commitment(onDate) !== 'MET' &&
      commitment(keeping(claimed.filter((method) => !suspendable(method)))) !==
        'MET';
    const relying =
      agedOut || pastGrace || date < p.commitmentSuspendedFrom.value
        ? []
        : [
            suspendedOnly(
              prv.otherCommitments,
              principal,
              projected[0],
              (kept) =>
                assessPrv(
                  ctx,
                  { ...resident, prv: { ...prv, otherCommitments: kept } },
                  true,
                ).path,
            ) && ctx.L('主申请人', 'the principal applicant'),
            ...members.map((member, index) => {
              const application = member.prvApplication;
              return (
                !!application &&
                suspendedOnly(
                  application.prv?.otherCommitments,
                  individual[index],
                  projected[index + 1],
                  (kept) =>
                    includedPrv(
                      ctx,
                      {
                        ...member,
                        prvApplication: {
                          ...application,
                          prv: { ...application.prv, otherCommitments: kept },
                        },
                      },
                      ctx.date,
                    )?.path,
                ) &&
                (member.relation === 'partner'
                  ? ctx.L('同表伴侣', 'the included partner')
                  : ctx.L(
                      `同表子女（随行人 ${index + 1}）`,
                      `the included child (family member ${index + 1})`,
                    ))
              );
            }),
          ].filter((who): who is string => !!who);
    const who = ctx.L(
      relying.join('、'),
      relying.length > 1
        ? `${relying.slice(0, -1).join(', ')} and ${relying.at(-1)} show`
        : `${relying[0]} shows`,
    );
    const suspended = p.commitmentSuspendedFrom.value;
    const forecast = ctx.check(
      'NZ-P2-JOINT-DATE',
      '预测日的同表申请资格',
      'Joint application eligibility on the projected date',
      agedOut || pastGrace ? false : undefined,
      [
        ...ref('SRC-230', 'R2.1.30–35'),
        ...ref('SRC-072', 'RV1.20, RV2.5, RV2.10'),
        ...(relying.length ? p.commitmentSuspendedFrom.sources : []),
      ],
      agedOut
        ? `到 ${date}，已有子女不符合该年龄段的随行条件。`
        : pastGrace
          ? `到 ${date}，先达标的申请人已超过签证失效宽限期。`
          : relying.length
            ? `到 ${date}，${who}只靠投资（含旧商业投资类别）或经营方式表明对新西兰的承诺，这些方式在 ${suspended} 起递交的申请中不能再用，所以无法确认所有申请人在该日同时满足永居条件。`
            : `根据所填资料，无法确认所有申请人在 ${date} 同时满足永居条件。`,
      agedOut
        ? `By ${date}, a child no longer meets the inclusion requirements for their age.`
        : pastGrace
          ? `By ${date}, an applicant who qualified earlier is outside the visa expiry grace period.`
          : relying.length
            ? `By ${date}, ${who} commitment only through investment (including the former Business Investor category) or a business, which cannot be used for applications made on or after ${suspended}, so it cannot be established that all applicants qualify together on that date.`
            : `The evidence does not establish that all applicants qualify together on ${date}.`,
      'PD-222',
    );
    return filedOn(
      {
        ...joint,
        checks: [...joint.checks, forecast],
        decidedBy: [...(joint.decidedBy ?? []), forecast.id],
        pendingDetails: [
          ...new Set([
            ...(joint.pendingDetails ?? []),
            ...(forecast.pendingDetails ?? []),
          ]),
        ],
        summary: forecast.explanation,
        status: forecast.status,
        earliestDate: undefined,
      },
      date,
    );
  }
  return filedOn(
    {
      ...joint,
      status: 'FUTURE',
      earliestDate: date,
      assumptions: [
        ...new Set(results.flatMap((result) => result?.assumptions ?? [])),
      ],
    },
    date,
  );
}

// The s9A conviction bars and a protection order against the applicant are
// assessed separately, so one pending answer does not hide the other.
function citizenshipCharacter(ctx: NzContext, c: CitizenshipEvidence) {
  // Clean Slate convictions are omitted from the questionnaire.
  const recent = (date: string | undefined, years: number) =>
    date !== undefined && date <= ctx.date && ctx.date < addYears(date, years);
  const barred =
    atLeast(c.longestPrisonYears, conviction.permanentBarYears) ||
    recent(c.lastShortSentenceOrParoleOn, conviction.custodialBarYears) ||
    recent(c.lastNonCustodialConvictionOn, conviction.otherBarYears);
  const exceptionPending =
    barred && c.ministerialConvictionException === 'requested';
  const convictions =
    barred && c.ministerialConvictionException !== 'granted'
      ? exceptionPending
        ? undefined
        : false
      : true;
  // SRC-231 pp15–16: an aggressor in family violence does not meet good
  // character until any protection order against them is discharged; after
  // that it is a judgement.
  const orderInForce = c.character === 'protection-order-in-force';
  const review =
    orderInForce ||
    c.character !== 'clear' ||
    atLeast(c.demeritPoints, conviction.demeritsForReview) ||
    (c.lastShortSentenceOrParoleOn &&
      c.lastShortSentenceOrParoleOn <= ctx.date) ||
    (c.lastNonCustodialConvictionOn &&
      c.lastNonCustodialConvictionOn <= ctx.date) ||
    (c.longestPrisonYears !== undefined && c.longestPrisonYears > 0)
      ? undefined
      : true;
  return {
    met: all(convictions, orderInForce ? false : true, review),
    orderInForce,
    exceptionPending,
  };
}

// Where the applicant is on a day: abroad inside a listed trip, in New
// Zealand on a departure or return day and outside every trip. The answer
// "in New Zealand now" speaks only for the day it was given; an answer
// "abroad" (or none) that no listed trip covers leaves that day and later
// ones unknown, and the days since the last listed return before it.
// Listed trips decide over the answer.
export function nzLocationOn(
  trips: readonly NzTrip[],
  answeredOn: string,
  answeredInNz: boolean | undefined,
  on: string,
): boolean | undefined {
  if (
    trips.some(
      (trip) =>
        nzTripAwayOn(trip, on) &&
        (trip.returned !== undefined || on <= answeredOn),
    )
  )
    return false;
  if (trips.some((t) => t.departed === on || t.returned === on)) return true;
  if (trips.some((trip) => nzTripAwayOn(trip, on))) return undefined;
  const covered = trips.some(
    (t) =>
      t.departed === answeredOn ||
      t.returned === answeredOn ||
      nzTripAwayOn(t, answeredOn),
  );
  if (answeredInNz === true || covered) return true;
  if (on >= answeredOn) return undefined;
  const lastReturn = trips
    .map((t) => t.returned)
    .filter((d): d is string => d !== undefined && d < answeredOn)
    .sort()
    .at(-1);
  return lastReturn !== undefined && on <= lastReturn ? true : undefined;
}

// Every day present from the first resident visa on arrival counts: each
// arrival brings a new one (R5.30.1) and departures end it (SRC-575), so no
// travel conditions lapse. Days after the simulation date assume no trips
// beyond those listed. A count over an unknown day is unknown.
function australianPresence(
  ctx: NzContext,
  r: ResidentRecord,
  start: string | undefined,
  entitledOn: (on: string) => boolean | undefined,
) {
  const { trips } = r;
  if (!trips || !start) return undefined;
  const window = time.citizenshipWindowYears.value;
  const range = new Days(
    addDays(addYears(ctx.date, -window), -1),
    addYears(ctx.date, HORIZON_YEARS),
  );
  const where = (i: number) =>
    nzLocationOn(trips, ctx.date, r.answeredInNz, range.date(i));
  const present = range.sums(
    (i) => range.date(i) >= start && where(i) === true,
  );
  const unknown = range.sums(
    (i) => range.date(i) >= start && where(i) === undefined,
  );
  const count = (from: string, until: string) =>
    range.total(unknown, from, addDays(until, -1)) > 0
      ? undefined
      : range.total(present, from, addDays(until, -1));
  const met = (on: string) => {
    const years = Array.from({ length: window }, (_, i) =>
      count(addYears(on, -i - 1), addYears(on, -i)),
    );
    if (!years.every((n) => n !== undefined)) return undefined;
    return (
      years.every((n) => n >= time.citizenshipYearDays.value) &&
      years.reduce((sum, n) => sum + n, 0) >= time.citizenshipTotalDays.value
    );
  };
  let earliest: string | undefined;
  for (
    let on = addDays(ctx.date, 1);
    !earliest && on <= addYears(ctx.date, HORIZON_YEARS);
    on = addDays(on, 1)
  )
    if (met(on) === true && entitledOn(on) === true) earliest = on;
  return { count, met: met(ctx.date), earliest };
}

// s8(2)(a) for an Australian applicant on a given day. SRC-231 p8: an
// Australian citizen clearly meets it; so does an Australian permanent
// resident issued a resident visa, which is granted on each arrival and
// expires on departure (SRC-575). Before the first one the basis does not
// exist yet; on a listed trip abroad the reading is open (PD-470). A
// permanent resident visa, or an answer confirming the entitlement, is
// another basis on any day.
function australianEntitlementAt(
  ctx: NzContext,
  r: ResidentRecord,
  c: CitizenshipEvidence,
  on: string,
): boolean | undefined {
  if (c.entitlementConfirmed !== undefined) return c.entitlementConfirmed;
  if (
    c.australianBasis === 'australian-citizen' ||
    hasDate(ctx.time.permanentResidentVisa, on)
  )
    return true;
  const first = c.firstAustralianResidentVisaOn;
  if (!first) return undefined;
  if (first > on) return false;
  if (r.mixedReturns.size) return undefined;
  // Abroad, or not known to be in New Zealand: open (PD-470).
  return nzLocationOn(ctx.time.trips ?? [], ctx.date, r.answeredInNz, on)
    ? true
    : undefined;
}

function citizenshipPath(
  ctx: NzContext,
  a: NzResidentAnswers,
  r: ResidentRecord,
  old?: NzPathway,
  presenceDate?: string,
) {
  const c = a.citizenship ?? {};
  const dob = ctx.time.dateOfBirth;
  const adultAge = time.citizenshipMinAge.value;
  const reviewThrough = addMonths(ctx.date, grant.possibleDecisionMonths);
  const crosses =
    dob &&
    [grant.childReviewAge, adultAge].some(
      (threshold) =>
        ctx.date < afterYears(dob, threshold) &&
        afterYears(dob, threshold) <= reviewThrough,
    );
  const age = c.ageAtDecision ?? (crosses ? undefined : ctx.age);
  const young = age === undefined ? undefined : age < grant.childReviewAge;
  const minor = age === undefined ? undefined : age < adultAge;
  const checks: CountryCheck[] = [];
  const australian =
    c.australianBasis === 'australian-citizen' ||
    c.australianBasis === 'australian-permanent-resident';
  const australianPr = c.australianBasis === 'australian-permanent-resident';
  // SRC-231 p8: Australian citizens clearly meet s8(2)(a), as do Australian
  // permanent residents issued a resident visa. That visa ends on departure
  // (SRC-575); abroad without other residence the reading is open (PD-470).
  const entitled = australian
    ? australianEntitlementAt(ctx, r, c, ctx.date)
    : r.expired === true && !hasDate(ctx.time.permanentResidentVisa, ctx.date)
      ? false
      : (c.entitlementConfirmed ??
        (hasDate(ctx.time.permanentResidentVisa, ctx.date)
          ? true
          : all(r.entered, not(r.expired))));
  checks.push(
    ctx.check(
      'NZ-P3-1-STATUS',
      '无限期居留及附加条件',
      'Indefinite residence and visa conditions',
      all(entitled, attachedConditions(ctx, a.prv ?? {}, true)),
      [...ref('SRC-070', 's8(2)(a), s8(3)'), ...ref('SRC-231', 'p8')],
      '须有无限期居留权，签证条件已履行或取消；可在居民签证阶段申请。澳大利亚公民及获发居民签证的澳大利亚永久居民符合此项。',
      'Indefinite residence and fulfilled or cancelled visa conditions are required. A resident visa can qualify, as can Australian citizenship or Australian permanent residence with a resident visa.',
      australianPr ? 'PD-470' : undefined,
    ),
  );
  const presenceChecks = (
    r.standardTimeline && !australian ? old : undefined
  )?.checks.filter((check) =>
    check.sources.some(
      (source) =>
        source.srcId === 'SRC-070' && source.locator.startsWith('s8(2)(b)'),
    ),
  );
  let standard =
    presenceChecks && presenceChecks.length > 0
      ? all(...presenceChecks.map((check) => check.met))
      : undefined;
  const onArrival = australian
    ? australianPresence(ctx, r, c.firstAustralianResidentVisaOn, (on) =>
        australianEntitlementAt(ctx, r, c, on),
      )
    : undefined;
  const days = australian
    ? (from: string, until: string) => onArrival?.count(from, until)
    : r.residentDays;
  if (australian) standard = onArrival?.met;
  // Special first-entry rules and a missing DOB can bypass the pilot's standard adult branch.
  else if (standard === undefined && r.entryValid === true) {
    const years = Array.from(
      { length: time.citizenshipWindowYears.value },
      (_, i) => days(addYears(ctx.date, -i - 1), addYears(ctx.date, -i)),
    );
    if (years.every((n) => n !== undefined))
      standard =
        years.every((n) => n >= time.citizenshipYearDays.value) &&
        years.reduce((sum, n) => sum + n, 0) >= time.citizenshipTotalDays.value;
  }
  const childException = all(minor, c.parentCitizenOrAboutToBe);
  let special: boolean | undefined;
  if (c.presenceException === 'none') special = false;
  else if (c.presenceException === 'exceptional')
    special = all(
      atLeast(
        c.exceptionalResidentDaysInWindow ??
          days(addMonths(ctx.date, -grant.exceptionalPresenceMonths), ctx.date),
        grant.exceptionalPresenceDays,
      ),
      c.specialPresenceAcceptedByDia,
    );
  else if (c.presenceException) special = c.specialPresenceAcceptedByDia;
  const presence = any(standard, childException, special);
  checks.push(
    ctx.check(
      'NZ-P3-1-PRESENCE',
      '在境或法定例外',
      'Presence or statutory exception',
      presence,
      [
        ...time.citizenshipTotalDays.sources,
        ...time.citizenshipYearDays.sources,
        ...ref('SRC-231', 'pp7–11; s8(4)–(7)'),
      ],
      (presenceChecks ?? []).map((check) => check.text).join('。') +
        ` 标准路径按 DIA 在惠灵顿收到完整申请并缴费的日期计算。父母入籍的子女、王国领地或 Crown Service 可用替代依据；例外情形须近 ${grant.exceptionalPresenceMonths} 个月至少 ${grant.exceptionalPresenceDays} 天且获认可。`,
      (presenceChecks ?? []).map((check) => check.text).join('. ') +
        ` Use the Wellington receipt date of a complete paid application. A citizen parent, Realm residence or Crown service may qualify. Exceptional circumstances require at least ${grant.exceptionalPresenceDays} days in ${grant.exceptionalPresenceMonths} months and acceptance by DIA.`,
      'PD-223',
    ),
  );
  checks.push(
    ctx.check(
      'NZ-P3-2',
      '批准日年龄与完全行为能力',
      'Age at decision and full capacity',
      age === undefined
        ? undefined
        : any(
            minor,
            c.fullCapacity,
            c.capacityException === 'referred'
              ? undefined
              : c.capacityException === 'granted',
          ),
      ref('SRC-231', 'pp6–7, 23; ss8(1), 9(1)(a), 9(1)(c)'),
      '按批准日年龄判断。成人须有完全行为能力，或已获部长特许；已转呈而尚未决定时待确认。',
      'Assess age at decision. Adults need full capacity or a ministerial grant. A pending referral requires an individual decision.',
      'PD-223',
    ),
  );
  const character = citizenshipCharacter(ctx, c);
  checks.push(
    ctx.check(
      'NZ-P3-3',
      '入籍品格及刑事禁止期',
      'Citizenship character and conviction bars',
      any(young, character.met),
      p.conviction.sources,
      `须披露未受 Clean Slate 保护的定罪、未决指控、针对申请人本人签发的保护令（申请人是受保护的一方不算）及违章记录。监禁满 ${conviction.permanentBarYears} 年、近 ${conviction.custodialBarYears} 年较短监禁或假释、近 ${conviction.otherBarYears} 年非监禁定罪受 s9A 限制；其他不利信息须个案裁定。` +
        (character.exceptionPending
          ? '定罪受 s9A 限制，部长例外申请待决。'
          : '') +
        (character.orderInForce
          ? '针对申请人本人的保护令仍有效，解除前不符合品格要求（SRC-231 p15）。'
          : ''),
      `Disclose unshielded convictions, charges, protection orders made against the applicant (not orders protecting them) and infringements. Section 9A covers terms of ${conviction.permanentBarYears}+ years, shorter sentences or parole within ${conviction.custodialBarYears} years, and non-custodial convictions within ${conviction.otherBarYears} years. Other adverse records require review.` +
        (character.exceptionPending
          ? ' A s9A conviction bar applies and the ministerial exception is pending.'
          : '') +
        (character.orderInForce
          ? ' A protection order against the applicant is still in force; good character is not met until it is discharged (SRC-231 p15).'
          : ''),
      'PD-223',
    ),
  );
  const overseasTrigger =
    (c.overseasMonthsRecent ?? 0) > conviction.overseasRecentMonths ||
    (c.overseasMonthsLong ?? 0) > conviction.overseasLongMonths;
  const police =
    c.foreignPoliceEvidence === 'requested-outstanding'
      ? false
      : c.foreignPoliceEvidence === 'provided' ||
          c.foreignPoliceEvidence === 'not-requested' ||
          (!overseasTrigger &&
            c.overseasMonthsRecent !== undefined &&
            c.overseasMonthsLong !== undefined)
        ? true
        : undefined;
  checks.push(
    ctx.check(
      'NZ-P3-3-POLICE',
      '海外无犯罪证明',
      'Overseas police clearances',
      any(young, police),
      ref('SRC-232', 'Character requirements → Police clearances'),
      `近 ${conviction.overseasRecentYears} 年在一国超过 ${conviction.overseasRecentMonths} 个月或近 ${conviction.overseasLongYears} 年超过 ${conviction.overseasLongMonths} 个月，DIA 可要求当地证明。`,
      `DIA may request clearance for more than ${conviction.overseasRecentMonths} months in a country in the last ${conviction.overseasRecentYears} years, or over ${conviction.overseasLongMonths} months in the last ${conviction.overseasLongYears} years.`,
      'PD-223',
    ),
  );
  const exemption = any(
    minor,
    age === undefined || age === grant.testExemptAge
      ? undefined
      : age > grant.testExemptAge,
    c.testExemptionConfirmed,
    c.english === 'waived',
    c.fullCapacity === false,
  );
  // The projected date, on the same count as presence today.
  const projected = australian
    ? onArrival?.earliest
    : old?.status === 'FUTURE'
      ? old.earliestDate
      : undefined;
  const testDate = projected && presence !== true ? projected : ctx.date;
  const test =
    testDate < p.citizenshipTestReviewFrom.value || exemption === true
      ? true
      : undefined;
  checks.push(
    ctx.check(
      'NZ-P3-4',
      '公民责任声明与考试',
      'Citizenship declaration and test',
      all(any(young, c.understandsResponsibilities), test),
      [
        ...ref('SRC-231', 'p18, s8(2)(d)'),
        ...p.citizenshipTestReviewFrom.sources,
      ],
      `当前由申请人确认理解责任与特权。官方拟于 ${p.citizenshipTestReviewFrom.value.slice(0, 4)} 年底实施考试，本评估从该年下半年起提示实施日及考试费待定。`,
      `Applicants currently confirm that they understand their responsibilities and privileges. DIA announced a test for late ${p.citizenshipTestReviewFrom.value.slice(0, 4)}. This assessment flags the second half of that year pending a start date and fee.`,
      'PD-224',
    ),
  );
  const english =
    c.english === 'evidenced' || c.english === 'waived'
      ? true
      : c.english === 'insufficient'
        ? false
        : undefined;
  checks.push(
    ctx.check(
      'NZ-P3-5',
      '日常英语沟通',
      'Everyday spoken English',
      any(young, english),
      ref('SRC-231', 'pp18–19, s8(2)(e), s8(8)'),
      '按日常独立沟通、已认可证据或已批豁免判断。面试或困难豁免申请仍待裁定。',
      'Evidence of independent everyday English or an approved waiver qualifies. A pending interview or hardship waiver needs a decision.',
      'PD-223',
    ),
  );
  const intent =
    c.residenceIntent === 'emigrate'
      ? false
      : c.residenceIntent === 'nz-or-realm' ||
          c.residenceIntent === 'documented-overseas-service'
        ? true
        : undefined;
  checks.push(
    ctx.check(
      'NZ-P3-6',
      '继续居住意图',
      'Intention to reside',
      intent,
      ref('SRC-231', 'pp20–21, s8(2)(f), s8(9)(b)'),
      '继续在新西兰或王国领地居住，或有符合条文的政府、国际机构、NZ 雇主服务证明。随同公民伴侣海外公职或长期出境须核对证据。',
      'Intend to reside in NZ or the Realm, or document qualifying Crown, international or NZ employment. DIA assesses accompanying a citizen partner in service or a prolonged absence.',
      'PD-223',
    ),
  );
  checks.push(
    ctx.check(
      'NZ-P3-7-IDENTITY',
      '身份文件与见证人',
      'Identity documents and witness',
      c.identityDocumentsAndWitness,
      ref('SRC-231', 'p36; Establishing identity'),
      '确认身份材料及合格见证人齐备；替代材料须经 DIA 认可。',
      'Confirm the identity evidence and a qualified witness. Alternative documents must be accepted by DIA.',
      'PD-223',
    ),
  );
  checks.push(
    filingFee(ctx, true),
    ctx.check(
      'NZ-P3-7-OATH',
      '获批后的宣誓',
      'Oath after approval',
      any(
        young,
        c.fullCapacity === false,
        c.oath === undefined ? undefined : c.oath !== 'unwilling',
      ),
      ref('SRC-231', 'pp29–32; Regulation 7(3)'),
      `通常须在收到批准通知 ${grant.oathYears} 年内宣誓或确认，否则批准失效。已获豁免者除外。`,
      `Normally take the oath or affirmation within ${grant.oathYears} year of written advice or the grant lapses. Approved exemptions apply.`,
    ),
  );
  const fee =
    c.feeCategory === 'samoa-s7a'
      ? p.grantFee.value.samoa7A
      : ctx.age === undefined
        ? undefined
        : ctx.age < adultAge
          ? p.grantFee.value.child
          : p.grantFee.value.adult;
  const feeKnown =
    c.feeCategory !== undefined &&
    fee !== undefined &&
    ctx.date >= p.grantFeeEffective.value;
  checks.push(
    ctx.check(
      'NZ-P3-7-FEE',
      '入籍申请费',
      'Citizenship application fee',
      feeKnown ? true : undefined,
      p.grantFee.sources,
      feeKnown
        ? `按递交年龄及类别，已公布申请费 NZ$${fee}。`
        : '须确认递交年龄、类别及该日适用费率。',
      feeKnown
        ? `Published filing fee for the age and category: NZ$${fee}.`
        : 'Confirm filing age, category and applicable fee.',
      'PD-225',
    ),
  );
  const path = ctx.path(
    'NZ-CITIZENSHIP',
    '归化入籍',
    'Citizenship by grant',
    checks,
    ['NZ-P3-7-OATH', 'NZ-P3-7-FEE'],
  );
  // The date presence alone is met (s8(2)(b)), on the same count as the
  // projected date: from the first resident visa on arrival for an
  // Australian basis, otherwise the standard projection.
  const timeDate =
    presence === true
      ? undefined
      : australian
        ? onArrival?.earliest
        : presenceDate;
  if (
    (australian
      ? projected !== undefined
      : r.standardTimeline && old?.status === 'FUTURE') &&
    presence === false &&
    checks
      .filter(
        (item) =>
          !['NZ-P3-1-PRESENCE', 'NZ-P3-7-OATH', 'NZ-P3-7-FEE'].includes(
            item.id,
          ),
      )
      .every((item) => item.status === 'MET')
  )
    return {
      ...path,
      status: 'FUTURE' as const,
      earliestDate: projected,
      assumptions: australian
        ? [
            ctx.L(
              `从首次到埠获发居民签证之日（${c.firstAustralianResidentVisaOn}）起，每个在新西兰的日子都计入，出入境当天按在境计；之后假定不再出境，已填的行程照计。`,
              `Every day in New Zealand from the first resident visa on arrival (${c.firstAustralianResidentVisaOn}) counts, including arrival and departure days. Later days assume no trips beyond those listed.`,
            ),
          ]
        : old!.assumptions,
    };
  return withTimeDate(
    ctx,
    {
      ...path,
      ...(path.status === 'MET' ? { earliestDate: ctx.date } : {}),
    },
    timeDate,
  );
}

function standardProjection(ctx: NzContext, record: ResidentRecord) {
  return ctx.history && record.standardTimeline && record.first
    ? newZealandTimeline(ctx.history, record.first)
    : undefined;
}

// A pathway met today gives today, whatever the route. Otherwise only the
// standard projection (RV2.5, RV2.5.1) gives a date for the time
// requirements alone: investors, linked applicants, residents on arrival from
// Australia and an expired visa have none. The Australian basis is the one
// prvPath assessed (`australian`), only ever for the principal. With
// commitment shown by investment or a business (RV2.5.10–RV2.5.15), only the
// days on the visa and since the first resident day remain (RV2.5(a)(i),
// (b)); confirmed tax residence counts the parts at its own days (RV2.5.5).
// The days in each part are counted back from the application date, so a
// base or the ordinary days met today still take the standard date.
function prvTimeDateOf(
  ctx: NzContext,
  answers: NzResidentAnswers,
  record: ResidentRecord,
  projection: NzTimeline | undefined,
  path: CountryPathway,
  australian: ReturnType<typeof australianPrvEvidence>,
  answeredOn = ctx.date,
) {
  if (path.status === 'MET') return ctx.date;
  const pr = answers.prv ?? {};
  if (
    australian !== undefined ||
    isInvestorPrv(ctx.time, pr) ||
    isLinkedPrv(ctx.time, pr) ||
    record.expired !== false
  )
    return undefined;
  const status = (id: string) => path.checks.find((c) => c.id === id)?.status;
  const held = status('NZ-P2-1');
  const shown = status('NZ-P2-2');
  if (!held || !shown) return undefined;
  // A Religious Worker's 5 years are not in either check; the projected
  // dates below include them.
  if (held === 'MET' && shown === 'MET' && !religiousYearsPending(ctx, record))
    return ctx.date;
  const shownBy = (ways: string[]) =>
    shown === 'MET' &&
    commitmentMet(
      pr,
      record.first,
      ctx.time.residentVisa?.granted,
      ctx.date,
      undefined,
      undefined,
      answeredOn,
      ways,
    ) === true;
  // Investment and business must still be open on the date applied for
  // (RV2.5 Note; SRC-071 s72(1)).
  const heldDate = projection?.prvHeldDate;
  return heldDate &&
    heldDate < p.commitmentSuspendedFrom.value &&
    shownBy(['investment', 'business', 'legacy-investment'])
    ? heldDate
    : shownBy(['tax'])
      ? projection?.prvTaxDate
      : projection?.prvTimeDate;
}

// A pathway that other requirements keep from a date also shows the later
// date its time requirements alone are met.
function withTimeDate(
  ctx: NzContext,
  path: CountryPathway,
  date: string | undefined,
): CountryPathway {
  return date &&
    date > ctx.date &&
    (path.status === 'NOT_MET' || path.status === 'UNKNOWN')
    ? { ...path, timeStatus: 'FUTURE', timeEarliestDate: date }
    : path;
}

export function residentPathways(
  ctx: NzContext,
  answers: NzResidentAnswers,
): CountryPathway[] {
  const record = residentRecord(ctx, answers);
  const pilot = standardProjection(ctx, record);
  const find = (id: NzPathway['id']) =>
    pilot?.result.pathways.find((item) => item.id === id);
  const australian = australianPrvEvidence(ctx, answers, record);
  // On an Australian basis only where it applies (R5.30.1), as NZ-PRV is;
  // with the basis unconfirmed, either reading can be taken.
  const prvWith = (a: NzResidentAnswers, reading: PrvReading = 'answered') =>
    reading === 'general' ||
    (reading === 'answered' && australian === undefined)
      ? prvPath(ctx, a, record, find('NZ-PRV'))
      : prvPath(
          ctx,
          a,
          record,
          undefined,
          reading === 'arrival'
            ? australianPrvTimeline(
                ctx,
                { ...a.prv, australianPrvBasis: 'on-arrival' },
                record,
              )
            : australian,
        );
  const principal = prvWith(answers);
  const explain = (path: CountryPathway) =>
    explainTripConflict(ctx, record, path);
  return [
    explain(
      travelPath(
        ctx,
        answers,
        record,
        principal,
        find('NZ-TRAVEL'),
        prvWith,
        australian,
      ),
    ),
    jointPrvPath(
      ctx,
      answers,
      explain(principal),
      prvTimeDateOf(ctx, answers, record, pilot, principal, australian),
    ),
    explain(
      citizenshipPath(
        ctx,
        answers,
        record,
        find('NZ-CITIZENSHIP'),
        pilot?.citizenshipTimeDate,
      ),
    ),
  ];
}
