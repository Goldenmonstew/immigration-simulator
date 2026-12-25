import type { SourceRef } from '@uk-immigration/policy-data';
import {
  japan2026_11 as jp,
  japanFull2026_11,
} from '@uk-immigration/policy-data/japan';
import {
  addDays,
  addMonths,
  addYears,
  daysBetween,
  overlapDays,
} from './dates';
import { afterYears, horizonEnd, monthSpan } from './pilot';
import type {
  PilotCheck,
  PilotPathway,
  PilotResult,
  PilotStatus,
} from './pilot';
import {
  japanTripOccurrence,
  type JapanDeparture,
  type JpTripOccurrence,
} from './japan-trip-answers';
import { textFor } from './rule';
import type { IsoDate, Locale } from './types';

// Japan pilot (phase 19, task 70): permanent residence (永住許可, Immigration
// Control Act art. 22 and the agency's guidelines), naturalisation (帰化,
// Nationality Act art. 5 and 7) and the re-entry permits that keep a stay
// unbroken (art. 26, 26-2). Points, income, tax and conduct are out of scope.

export const JP_PR_ROUTES = [
  'general',
  'spouse',
  'child',
  'child-birth',
  'teijusha',
  'refugee',
  'hsp70',
  'hsp80',
] as const;
export type JpPrRoute = (typeof JP_PR_ROUTES)[number];

export const JP_NATURALISATION_ROUTES = ['general', 'spouse'] as const;
export type JpNaturalisationRoute = (typeof JP_NATURALISATION_ROUTES)[number];

/** Left Japan on `departed`, came back on `returned`. */
export interface JpTrip {
  departed: IsoDate;
  returned: IsoDate;
  /** Resolved by the questionnaire for this assessment, including a same-day departure answer. */
  occurrence?: JpTripOccurrence;
  /**
   * Left on a regular re-entry permit (再入国許可) and came back while it was
   * valid. With an explicit ordinary departure, false means the permit
   * had expired by return. Older records may only have this flag.
   */
  reentryPermit?: boolean;
  /**
   * Last day of the period of stay held when leaving; absent = it did not
   * end before the return (a permanent resident has none).
   */
  stayExpiry?: IsoDate;
  /** Return under the previous status, evaluated for this trip by the full questionnaire. */
  assessedReturn?: {
    continued?: boolean;
    explanation: string;
    conflicting?: true;
    permitExpiresOn?: IsoDate;
  };
  /** Expiry retained by older saved comparisons. */
  reentryStayExpiry?: IsoDate;
  /**
   * A renewal or change of status was applied for before `stayExpiry` and
   * was still pending when leaving (art. 20(6), FAQ Q61). Omitted = unknown.
   */
  renewalPending?: boolean;
  /** Decision on the timely renewal or change application. Null means the date is still unknown. */
  renewalDecisionOn?: IsoDate | null;
  /** Landing under a new status, reported for this return (SRC-116). */
  newLandingOn?: IsoDate;
  /**
   * How the traveller left (SRC-116; SRC-110 art. 61-2-15(4) for Japanese
   * refugee travel documents).
   * A blank answer in the full questionnaire means the method is unknown.
   */
  departure?: JapanDeparture;
  /** Special permanent resident status at departure (SRC-442 art. 23(2)). */
  specialPermanentResident?: boolean;
  /** Date-bound visa landing and evidence for the PR concession (SRC-805). */
  covidReentry?: {
    forDepartureOn: IsoDate;
    forReturnOn: IsoDate;
    permitExpiredOn?: IsoDate;
    visaAppliedOn?: IsoDate;
    visaReturn?: 'covid-valid-visa' | 'not-both';
  };
}

/** Both days included. */
export interface JpPeriod {
  from: IsoDate;
  to: IsoDate;
}

export type JpPrRequest =
  | {
      route: 'general';
      /**
       * First day on a work or residence status, held since; 'none' = no
       * such status held yet (such as only Specified Skilled Worker (i)).
       */
      statusStart: IsoDate | 'none';
      /**
       * The same under the 2026-10-01 guideline, which no longer counts
       * Intra-company Transferee and others as work statuses; absent = as
       * `statusStart`, 'none' = no such status held yet.
       */
      newStatusStart?: IsoDate | 'none';
      /**
       * Stays that do not count towards the 10 years, such as temporary
       * Designated Activities (2026-10-01 guideline 第5).
       */
      excluded?: JpPeriod[];
    }
  | {
      route: 'teijusha' | 'refugee' | 'hsp70' | 'hsp80';
      /**
       * teijusha: first day as 定住者; refugee: recognition date; hsp: first
       * day with the points, kept since.
       */
      statusStart: IsoDate;
    }
  /** Spouse of a Japanese national or permanent resident. */
  | { route: 'spouse'; marriedLifeFrom: IsoDate }
  /**
   * Born in Japan, acquiring status after birth (art. 22-2) rather than
   * changing it.
   */
  | { route: 'child-birth'; bornOn: IsoDate }
  | { route: 'child' };

export type JpNaturalisationRequest =
  | {
      route: 'general';
      dateOfBirth: IsoDate;
      /**
       * Age of majority under the home country's law (art. 5(1)(ii));
       * absent = the user confirmed it is no higher than Japan's age.
       */
      homeMajorityAge?: number;
    }
  /** Spouse of a Japanese national: the day the marriage was registered. */
  | { route: 'spouse'; marriedOn: IsoDate };

export interface JpRequest {
  simulationDate: IsoDate;
  /** First day of the current stay in Japan (the landing date). */
  stayStart: IsoDate;
  trips: JpTrip[];
  pr: JpPrRequest;
  naturalisation: JpNaturalisationRequest;
  locale?: Locale;
}

export type JpPathwayId = 'JP-PR' | 'JP-NATURALISATION';
export type JpPathway = PilotPathway<JpPathwayId>;
export type JpResult = PilotResult<JpPathwayId>;

const v = jp.values;
const specialDeemedYears =
  japanFull2026_11.values.reentry.value.specialPermanentDeemedYears;
const pastOrdinaryDeemedTerm = (t: JpTrip) =>
  t.returned > addYears(t.departed, v.deemedReentryYears.value);
const specialDeemedSource = { srcId: 'SRC-442', locator: '第23条第2項' };
/** English count: "1 trip", "3 trips". */
const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
type Verdict = 'yes' | 'maybe' | 'no';
/** old: the 2026-02-24 guideline; new: the 2026-10-01 one. */
type Guideline = 'old' | 'new';
const NEW_GUIDELINE = 'https://www.moj.go.jp/isa/10_00279.html';

/** A period that must have passed, as it stands on one date. */
interface Need {
  years: number;
  /** A stay in Japan, rather than a marriage. */
  stay: boolean;
  /** maybe: met only on an unsettled reading. */
  state: Verdict;
  text: string;
  sources: SourceRef[];
  qualificationStart?: IsoDate | 'none';
  continuityUnconfirmed?: boolean;
  qualificationContinuityUnconfirmed?: boolean;
  missingPreBreakStarts?: JpTrip[];
}

/**
 * SRC-110 art. 20(6), SRC-116 Q61: only an application still pending at
 * expiry extends the original stay until the decision or the special-period
 * cap, whichever comes first.
 */
export function jpStayLimit(
  t: Pick<JpTrip, 'stayExpiry' | 'renewalPending'>,
  decisionOn?: IsoDate,
): IsoDate | undefined {
  const { stayExpiry, renewalPending } = t;
  if (
    !stayExpiry ||
    !renewalPending ||
    (decisionOn && decisionOn <= stayExpiry)
  )
    return stayExpiry;
  const specialEnd = addMonths(stayExpiry, v.renewalPendingMonths.value);
  return decisionOn && decisionOn < specialEnd ? decisionOn : specialEnd;
}

// SRC-110 art. 20(6), SRC-116 Q61: a return inside the special period
// can preserve the stay only if a timely application was pending.
const latestStayLimit = (t: JpTrip) =>
  jpStayLimit(
    { stayExpiry: t.stayExpiry, renewalPending: t.renewalPending ?? true },
    t.renewalDecisionOn ?? undefined,
  );

export function jpStayExpiryConflict(history?: IsoDate, reentry?: IsoDate) {
  if (!history || !reentry || history === reentry) return;
  return [
    `同一趟行程的共同出境记录填写的在留届满日为 ${history}，みなし再入国记录填写的是 ${reentry}。请核对两处记录。`,
    `The trip history gives ${history} as the expiry of stay, and the deemed re-entry record gives ${reentry}. Check both records to confirm the expiry date.`,
  ] as const;
}

// SRC-116, 再入国許可 paras 2–4. Different dates do not establish how this return was made.
export const jpReturnOnPreviousStatus = (
  returned?: IsoDate,
  newLandingOn?: IsoDate,
) =>
  !newLandingOn ? true : newLandingOn === returned ? false : undefined;

export function jpNewLandingNote(
  on: IsoDate,
  returned: boolean,
): [string, string] {
  return !returned
    ? [
        `若于 ${on} 以新身份上陆，原在留将中断。`,
        ` Landing under a new status on ${on} would end the previous stay.`,
      ]
    : [
        `本次于 ${on} 以新身份上陆，原在留中断。`,
        ` You landed under a new status on ${on}, ending the previous stay.`,
      ];
}

const missingPermission = (t: JpTrip, departure = t.departure) =>
  !departure || (departure === 'permit' && t.reentryPermit === undefined);
const reentryTerms = japanFull2026_11.values.reentry.value;
// The permit was already effective at departure. Even the special permanent
// resident extension cannot outlast this bound (SRC-110 art. 26(5), SRC-442 art. 23(1)).
const latestPossibleReentry = (t: JpTrip) =>
  addYears(t.departed, reentryTerms.specialPermanentExtendedYears);
const latestOrdinaryReentry = (t: JpTrip) =>
  addYears(t.departed, reentryTerms.ordinaryExtendedYears);

export function jpTripLapses(
  t: JpTrip,
  departure = t.departure,
  specialResident = t.specialPermanentResident,
): boolean | undefined {
  // SRC-116, 再入国許可 paras 2–4 and 永住者の在留資格について p5.
  if (t.assessedReturn)
    return t.assessedReturn.continued === undefined ? undefined : !t.assessedReturn.continued;
  const previousStatus = jpReturnOnPreviousStatus(t.returned, t.newLandingOn);
  if (previousStatus === false) return true;
  if (departure === 'none') return true;
  // SRC-110 art. 61-2-15(3–6): the document and any separate entry limit
  // must cover this return. The departure method alone does not confirm that.
  if (departure === 'refugee-travel-document') return undefined;
  if (departure === 'permit' && t.reentryPermit === false) return true;
  const expiryConflict = jpStayExpiryConflict(t.stayExpiry, t.reentryStayExpiry);
  const stayLimit = expiryConflict ? undefined : latestStayLimit(t);
  if (stayLimit && t.returned > stayLimit) return true;
  // SRC-110 art. 26-2(2); SRC-442 art. 23(2) substitutes two years.
  if (departure === 'deemed' && pastOrdinaryDeemedTerm(t)) {
    if (
      specialResident === false ||
      t.returned > addYears(t.departed, specialDeemedYears)
    )
      return true;
    if (specialResident === undefined) return undefined;
  }
  if (missingPermission(t, departure))
    return t.returned > latestPossibleReentry(t) ? true : undefined;
  if (
    expiryConflict ||
    (t.stayExpiry &&
      t.returned > t.stayExpiry &&
      (t.renewalPending === undefined || t.renewalDecisionOn === null))
  )
    return undefined;
  return previousStatus === true ? false : undefined;
}

/** Which completed trips may need the PR-only concession checked. */
export function japanCovidReentryApplies(t: JpTrip, asOf: IsoDate): boolean {
  const { permitExpiryFrom, permitExpiryThrough } = v.covidPrContinuity.value;
  if (
    !t.departed ||
    !t.returned ||
    t.departed >= t.returned ||
    t.departed > permitExpiryThrough ||
    t.returned <= permitExpiryFrom ||
    !(t.occurrence ?? japanTripOccurrence(asOf, t.departed, t.returned))
      .returned
  )
    return false;
  if (t.departure === 'permit') {
    if (t.reentryPermit === true || latestPossibleReentry(t) < permitExpiryFrom)
      return false;
    // SRC-116 Q58, Q60–61 and SRC-805 p1: even the latest permitted
    // expiry must reach the start of the concession window.
    if (covidOrdinaryPermitWithinStay(t, permitExpiryFrom) !== false)
      return true;
    // Keep conflicting evidence visible so the declared dates can be checked.
    const evidence = japanCovidReentryEvidence(t);
    const expiry = evidence?.permitExpiredOn;
    return !!expiry &&
      japanCovidReentryReadsDates(evidence?.visaReturn) &&
      covidOrdinaryPermitWithinStay(t, expiry) === false;
  }
  if (t.departure !== 'deemed') return false;
  return deemedReentryExpiryBounds(t).some(([earliest, latest]) =>
    latest >= permitExpiryFrom &&
      earliest <= permitExpiryThrough &&
      earliest < t.returned,
  );
}

function deemedReentryExpiryBounds(t: JpTrip) {
  // SRC-442 art. 23(2) substitutes its own term without the ordinary stay limit.
  const specialEnd = addYears(t.departed, specialDeemedYears);
  const special = [specialEnd, specialEnd] as const;
  if (t.specialPermanentResident === true) return [special];
  const termEnd = addYears(t.departed, v.deemedReentryYears.value);
  const expiry = t.stayExpiry ?? t.reentryStayExpiry;
  const lastStay = latestStayLimit({ ...t, stayExpiry: expiry });
  // SRC-110 art. 26-2(2): an earlier stay expiry can end the permit.
  // Without that date, departure and the statutory term bound the possibilities.
  const firstStay =
    (t.renewalPending && t.renewalDecisionOn ? lastStay : expiry) ?? t.departed;
  const ordinary = [
    firstStay < termEnd ? firstStay : termEnd,
    lastStay && lastStay < termEnd ? lastStay : termEnd,
  ] as const;
  return t.specialPermanentResident === false ? [ordinary] : [ordinary, special];
}

export function japanCovidReentryEvidence(t: JpTrip) {
  const evidence = t.covidReentry;
  return evidence?.forDepartureOn === t.departed &&
    evidence.forReturnOn === t.returned
    ? evidence
    : undefined;
}

export const japanCovidReentryReadsDates = (visaReturn: unknown) =>
  visaReturn !== 'not-both';

// SRC-116 Q58, Q60–61; SRC-110 art. 20(6), 26(3–5). An ordinary
// permit cannot extend past the stay, including an applicable special period.
function covidOrdinaryPermitWithinStay(t: JpTrip, expiry: IsoDate) {
  const stay = t.stayExpiry ?? t.reentryStayExpiry;
  if (!stay || expiry <= stay) return true;
  const latest = latestStayLimit({ ...t, stayExpiry: stay });
  if (latest && expiry > latest) return false;
  return t.renewalPending === true && t.renewalDecisionOn ? true : undefined;
}

const covidOrdinaryPermitStayUnconfirmed = (t: JpTrip, expiry?: IsoDate) =>
  t.departure === 'permit' && expiry !== undefined &&
  covidOrdinaryPermitWithinStay(t, expiry) === undefined;

const ordinaryPermitStaySources: SourceRef[] = [
  {
    srcId: 'SRC-116',
    locator: 'Q58',
    url: 'https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html#q59',
  },
  {
    srcId: 'SRC-116',
    locator: 'Q60',
    url: 'https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html#q61',
  },
  {
    srcId: 'SRC-116',
    locator: 'Q61',
    url: 'https://www.moj.go.jp/isa/immigration/faq/kanri_qa.html#q62',
  },
];

export function japanCovidReentryNeedsSpecialStatus(t: JpTrip) {
  const evidence = japanCovidReentryEvidence(t);
  const expiry = evidence?.permitExpiredOn;
  return (
    t.departure === 'permit' &&
    japanCovidReentryReadsDates(evidence?.visaReturn) &&
    !!expiry &&
    expiry > latestOrdinaryReentry(t) &&
    expiry <= latestPossibleReentry(t) &&
    covidOrdinaryPermitWithinStay(t, expiry) !== false
  );
}

function covidPermitDateConflict(t: JpTrip, expiry: IsoDate) {
  const recorded = t.assessedReturn?.permitExpiresOn;
  if ((recorded && expiry !== recorded) || expiry < t.departed) return true;
  if (t.departure === 'permit')
    return expiry > latestPossibleReentry(t) ||
      covidOrdinaryPermitWithinStay(t, expiry) === false ||
      (japanCovidReentryNeedsSpecialStatus(t) && t.specialPermanentResident === false);
  return !deemedReentryExpiryBounds(t).some(
    ([earliest, latest]) => expiry >= earliest && expiry <= latest,
  );
}

// Null means the historical deeming is ruled out. Undefined means it is unconfirmed.
function covidPrDeeming(t: JpTrip, filingOn: IsoDate) {
  const terms = v.covidPrContinuity.value;
  if (filingOn < terms.firstNoticeOn || t.returned > filingOn) return null;
  const evidence = japanCovidReentryEvidence(t);
  const expiry = evidence?.permitExpiredOn;
  const applied = evidence?.visaAppliedOn;
  if (!japanCovidReentryReadsDates(evidence?.visaReturn)) return null;
  // SRC-805 p1: a late visa application excludes the concession
  // independently of whether the permit's expiry is known or disputed.
  if (applied && (applied > terms.visaApplicationThrough || applied > t.returned))
    return null;
  if (expiry && covidPermitDateConflict(t, expiry)) return undefined;
  if (
    expiry &&
    (expiry < terms.permitExpiryFrom ||
      expiry > terms.permitExpiryThrough ||
      expiry >= t.returned)
  )
    return null;
  if (
    evidence?.visaReturn !== 'covid-valid-visa' ||
    !expiry ||
    !applied ||
    covidOrdinaryPermitStayUnconfirmed(t, expiry) ||
    (japanCovidReentryNeedsSpecialStatus(t) &&
      t.specialPermanentResident === undefined) ||
    filingOn < terms.revisedNoticeOn ||
    t.assessedReturn?.conflicting
  )
    return undefined;
  return true;
}

// SRC-805 p1 describes a break followed by entry on a valid visa. The actual
// landing is shared; the deemed continuity applies only to the PR guideline.
export function japanCovidVisaLandingOn(t: JpTrip, asOf: IsoDate) {
  if (
    !t.newLandingOn &&
    !t.assessedReturn?.conflicting &&
    japanCovidReentryEvidence(t)?.visaReturn === 'covid-valid-visa' &&
    japanCovidReentryApplies(t, asOf)
  )
    return t.returned;
}

function lapseAfterCovidDeeming(
  t: JpTrip,
  filingOn: IsoDate,
  lapse: boolean | undefined,
) {
  const deemed = covidPrDeeming(t, filingOn);
  if (deemed === true) return lapse === false ? undefined : false;
  if (deemed === undefined && lapse !== false) return undefined;
  return lapse;
}

/** PR guidelines can deem residence continuous even though the old status lapsed. */
export function jpPrTripLapses(t: JpTrip, filingOn: IsoDate, asOf: IsoDate) {
  const lapse = jpTripLapses(t);
  if (!japanCovidReentryApplies(t, asOf)) return lapse;
  return lapseAfterCovidDeeming(t, filingOn, lapse);
}

const metOf = (state: Verdict) =>
  state === 'yes' ? true : state === 'no' ? false : undefined;

const listed = new Set(v.nationalHolidays.value);
const listedYears = new Set(
  v.nationalHolidays.value.map((d) => d.slice(0, 4)),
);
const dayOfWeek = (d: IsoDate) => new Date(`${d}T00:00:00Z`).getUTCDay();
/**
 * National holidays by the holidays law (art. 2, 3) for a year with no
 * almanac list: those sure without the equinoxes, and those once the
 * predicted equinoxes are added.
 */
const byLaw = (year: string) => {
  const monday = (month: string, nth: number) => {
    let d = `${year}-${month}-01`;
    while (dayOfWeek(d) !== 1) d = addDays(d, 1);
    return addDays(d, 7 * (nth - 1));
  };
  const base = [
    ...v.fixedHolidays.value.map((md) => `${year}-${md}`),
    ...Object.entries(v.mondayHolidays.value).map(([m, n]) => monday(m, n)),
  ];
  // Substitute day after a Sunday holiday (art. 3(2)) and a day between
  // two holidays (art. 3(3)).
  const withRest = (days: IsoDate[]) => {
    const set = new Set(days);
    for (const d of days) {
      if (dayOfWeek(d) === 0) {
        let x = addDays(d, 1);
        while (days.includes(x)) x = addDays(x, 1);
        set.add(x);
      }
      if (days.includes(addDays(d, 2)) && !days.includes(addDays(d, 1)))
        set.add(addDays(d, 1));
    }
    return set;
  };
  return {
    sure: withRest(base),
    withEquinox: withRest([
      ...base,
      ...v.predictedEquinoxes.value.filter((d) => d.startsWith(year)),
    ]),
  };
};
const lawYears = new Set(
  v.predictedEquinoxes.value.map((d) => d.slice(0, 4)),
);
/**
 * Offices closed on `d` (休日法 第1条): maybe for a day that is a holiday
 * only if the predicted equinox holds, or any weekday in a year neither
 * listed nor predicted.
 */
export const jpOfficeClosed = (d: IsoDate): Verdict => {
  const md = d.slice(5);
  const year = d.slice(0, 4);
  if (
    [0, 6].includes(dayOfWeek(d)) ||
    md >= v.yearEndClosureFrom.value ||
    md <= v.yearEndClosureTo.value
  )
    return 'yes';
  if (listedYears.has(year)) return listed.has(d) ? 'yes' : 'no';
  if (!lawYears.has(year)) return 'maybe';
  const law = byLaw(year);
  return law.sure.has(d) ? 'yes' : law.withEquinox.has(d) ? 'maybe' : 'no';
};

export function evaluateJapan(req: JpRequest): JpResult {
  // The original time calculator asked only about a valid ordinary permit.
  const trips = req.pr.route === 'child-birth'
    ? req.trips
    : req.trips.map((trip) => {
        const newLandingOn = japanCovidVisaLandingOn(trip, req.simulationDate);
        return newLandingOn ? { ...trip, newLandingOn } : trip;
      });
  return evaluateJapanTimeline({ ...req, trips }, true);
}

export function japanTripInProgress<T extends JpTrip>(trips: T[], date: IsoDate) {
  return trips.find((trip) => trip.departed < date && date < trip.returned);
}

export function evaluateJapanTimeline(
  req: JpRequest,
  legacyTimeOnly = false,
  sim = req.simulationDate,
  prResidenceOnly = false,
): JpResult {
  const journeys = req.trips.map((t) => ({
    ...t,
    occurrence:
      t.occurrence ??
      japanTripOccurrence(req.simulationDate, t.departed, t.returned),
  }));
  type Journey = (typeof journeys)[number];
  const L = textFor(req);
  // Filing projections move the calculation date, but never the boundary between facts and plans.
  const planned = (on: IsoDate) => on > req.simulationDate;
  const assessmentDayZh = sim === req.simulationDate ? '模拟日' : `拟递交日（${sim}）`;
  const assessmentDayEn = sim === req.simulationDate ? 'the simulation date' : `the proposed filing date (${sim})`;
  const switchDate = v.newGuidelineFrom.value;
  const lastOld = addDays(switchDate, -1);
  const guideline = (d: IsoDate): Guideline => (d < switchDate ? 'old' : 'new');
  const reached = (d: IsoDate, from: IsoDate, years: number): Verdict =>
    d >= afterYears(from, years) ? 'yes' : 'no';

  // The old time calculator assumed the ordinary deemed term (PD-136).
  const departureOf = (t: JpTrip) => {
    if (t.departure || !legacyTimeOnly) return t.departure;
    return t.reentryPermit ? 'permit' : 'deemed';
  };
  const specialResidentOf = (t: JpTrip) =>
    t.specialPermanentResident ?? (legacyTimeOnly ? false : undefined);
  const lapseOf = (t: JpTrip) =>
    jpTripLapses(t, departureOf(t), specialResidentOf(t));
  const lapses = new Map(journeys.map((trip) => [trip, lapseOf(trip)]));
  const lapsed = journeys.filter((t) => lapses.get(t) === true);
  const uncertainTrips = journeys.filter((t) => lapses.get(t) === undefined);
  /** First day of the stay, counting the specified lapses before `d`. */
  const stayFrom = (d: IsoDate, trips = lapsed, start = req.stayStart) =>
    trips.reduce(
      (s, t) => (t.departed < d && t.returned > s ? t.returned : s),
      start,
    );
  // The ten years last start again on returning from a lapse, or after stays
  // that do not count towards them.
  const lastStart = [
    ...lapsed.map((t) => t.returned),
    ...(req.pr.route === 'general' ? (req.pr.excluded ?? []) : []).map((p) =>
      addDays(p.to, 1),
    ),
  ].reduce((a, b) => (b > a ? b : a), req.stayStart);
  const horizon = daysBetween(sim, horizonEnd(sim, lastStart));
  /** Abroad all day on `d`: applications are made in person in Japan. */
  const abroad = (d: IsoDate) =>
    journeys.some((t) => t.departed < d && d < t.returned);
  // On a trip under way on the simulation date, the checks describe the
  // planned return, as the projected dates do.
  const ongoing = japanTripInProgress(journeys, sim);
  const at = ongoing ? ongoing.returned : sim;
  const expectedAbroad = planned(sim) || !ongoing?.occurrence.departed;
  const forecast = ongoing
    ? sim === req.simulationDate
      ? L(
          `${expectedAbroad ? '按行程计划，模拟日将在境外' : '模拟日在境外'}，检查项按计划返回日 ${at} 计算。`,
          ` ${expectedAbroad ? 'You expect to be' : 'You are'} abroad on the simulation date. The checks use your planned return on ${at}.`,
        )
      : L(
          `${expectedAbroad ? '按行程计划，拟递交日' : '拟递交日'} ${sim} ${expectedAbroad ? '将在' : '在'}境外，检查项按${ongoing.occurrence.returned ? '实际' : '计划'}返回日 ${at} 计算。`,
          ` ${expectedAbroad ? 'You expect to be' : 'You were'} abroad on the proposed filing date ${sim}. The checks use your ${ongoing.occurrence.returned ? 'recorded' : 'planned'} return on ${at}.`,
        )
    : '';
  /**
   * Trips under way on any day of [from, to], travel days included; a lapse
   * is left out, since the stay counted starts on its return.
   */
  const tripsTouching = (from: IsoDate, to: IsoDate) =>
    journeys.filter(
      (t) => !lapsed.includes(t) && t.departed <= to && t.returned >= from,
    );
  /** Trips touching the `years` before `d`. */
  const tripsBefore = (d: IsoDate, years: number) =>
    tripsTouching(addYears(d, -years), addDays(d, -1));
  // A future simulation can include a trip the traveller still identifies as a plan.
  const projectedTripCount = (d: IsoDate, counted: Journey[]) =>
    planned(d) ||
    counted.some(
      (trip) =>
        !trip.occurrence.departed ||
        (!trip.occurrence.returned && trip.returned <= d),
    );
  /** Trips with a whole day abroad in [from, to]. */
  const tripsIn = (from: IsoDate, to: IsoDate) =>
    journeys.filter(
      (t) => addDays(t.departed, 1) <= to && addDays(t.returned, -1) >= from,
    );
  /** Whole days abroad in [from, to]: travel days count as days in Japan. */
  const daysAbroad = (from: IsoDate, to: IsoDate) =>
    journeys.reduce(
      (n, t) =>
        n +
        overlapDays(addDays(t.departed, 1), addDays(t.returned, -1), from, to),
      0,
    );
  const firstDate = (
    ok: (d: IsoDate) => boolean,
    from: IsoDate = sim,
  ): IsoDate | undefined => {
    for (let i = daysBetween(sim, from); i <= horizon; i++) {
      const d = addDays(sim, i);
      if (ok(d)) return d;
    }
    return undefined;
  };
  // A date reached only on an uncertain reading is not the earliest date.
  const statusOf = (earliest?: IsoDate, possible?: IsoDate): PilotStatus =>
    possible !== earliest
      ? 'UNKNOWN'
      : !earliest
        ? 'NOT_MET'
        : earliest === sim
          ? 'MET'
          : 'FUTURE';
  const departureNote = (t: Journey) => {
    const methods = {
      none: [
        !t.occurrence.departed ? '不持再入国许可' : '未持再入国许可',
        ' without re-entry permission',
      ],
      permit: ['持普通再入国许可', ' on an ordinary re-entry permit'],
      deemed: ['使用みなし再入国许可', ' under deemed re-entry'],
      'refugee-travel-document': [
        '持難民旅行証明書',
        ' on a Japanese refugee travel document',
      ],
    };
    const method = departureOf(t);
    const [zh, en] = method ? methods[method] : ['', ''];
    return !t.occurrence.departed
      ? L(
          `计划于 ${t.departed} ${zh}出境。`,
          ` You plan to leave${en} on ${t.departed}.`,
        )
      : L(`于 ${t.departed} ${zh}出境。`, ` You left${en} on ${t.departed}.`);
  };
  const lapseReason = (t: Journey) => {
    if (t.assessedReturn)
      return L(
        t.assessedReturn.explanation,
        ' ' + t.assessedReturn.explanation,
      );
    if (t.newLandingOn === t.returned)
      return L(...jpNewLandingNote(t.newLandingOn, t.occurrence.returned));
    if (t.departure === 'none') return '';
    if (t.departure === 'permit' && t.reentryPermit === false)
      return !t.occurrence.returned
        ? L(
            '按计划返日时，普通许可将不再有效。',
            ' The ordinary permit would no longer be valid on the planned return date.',
          )
        : L(
            '返日时普通许可已失效。',
            ' The ordinary permit was no longer valid on return.',
          );
    const limit = jpStayExpiryConflict(t.stayExpiry, t.reentryStayExpiry)
      ? undefined
      : latestStayLimit(t);
    if (limit && t.returned > limit) {
      if (t.renewalDecisionOn && t.renewalPending)
        return planned(t.renewalDecisionOn)
          ? L(
              `若于 ${t.renewalDecisionOn} 作出续期处分，原在留最迟至 ${limit}。`,
              ` If the renewal decision is made on ${t.renewalDecisionOn}, the previous stay would end by ${limit}.`,
            )
          : L(
              `续期处分日为 ${t.renewalDecisionOn}，原在留最迟至 ${limit}。`,
              ` The renewal decision was on ${t.renewalDecisionOn}. The last possible day of the previous stay is ${limit}.`,
            );
      return t.renewalPending === undefined
        ? L(
            `即使有待决的按期续期申请，原在留最迟至 ${limit}。`,
            ` Even with a timely pending renewal, the last possible day of the previous stay is ${limit}.`,
          )
        : L(
            `原在留最迟至 ${limit}${t.renewalPending ? `（含按期续期待决的 ${v.renewalPendingMonths.value} 个月）` : ''}。`,
            ` The previous period of stay runs until ${limit}${t.renewalPending ? `, including the ${v.renewalPendingMonths.value} months allowed for a pending renewal` : ''}.`,
          );
    }
    if (missingPermission(t, departureOf(t)))
      return L(
        `从出境日起算，许可最迟至 ${latestPossibleReentry(t)}。`,
        ` Counting from departure, the latest possible permit expiry is ${latestPossibleReentry(t)}.`,
      );
    const years =
      specialResidentOf(t) === false
        ? v.deemedReentryYears.value
        : specialDeemedYears;
    return L(
      `本次适用的みなし再入国期限最长为 ${years} 年。`,
      ` The applicable deemed re-entry period is at most ${count(years, 'year')}.`,
    );
  };
  const lapseNote = (t: Journey, reason = lapseReason(t)) => {
    const restart = !t.occurrence.returned
      ? L(
          `若按计划于 ${t.returned} 返日，连续在留将从该日重新起算。`,
          ` If you return as planned on ${t.returned}, your unbroken stay would restart on that date.`,
        )
      : L(
          `连续在留从返日的 ${t.returned} 重新起算。`,
          ` The unbroken stay restarted on return on ${t.returned}.`,
        );
    return departureNote(t) + reason + restart;
  };
  const continuitySources: SourceRef[] = [];
  if (journeys.some((trip) => trip.departure === 'refugee-travel-document'))
    continuitySources.push({ srcId: 'SRC-110', locator: '第61条の2の15第3–6項' });
  if (
    journeys.some(
      (t) => departureOf(t) === 'deemed' && pastOrdinaryDeemedTerm(t),
    )
  )
    continuitySources.push(specialDeemedSource);
  if (
    uncertainTrips.some((t) =>
      t.assessedReturn || missingPermission(t, departureOf(t)) ||
      jpStayExpiryConflict(t.stayExpiry, t.reentryStayExpiry),
    )
  )
    continuitySources.push(
      {
        srcId: 'SRC-116',
        locator: '再入国許可 本文第2–4段',
      },
      ...v.deemedReentryYears.sources,
    );
  const needsRenewalEvidence = (t: JpTrip) =>
    (t.renewalPending === undefined || t.renewalDecisionOn === null) &&
    t.stayExpiry && t.returned > t.stayExpiry;
  if (uncertainTrips.some(needsRenewalEvidence))
    continuitySources.push(...v.renewalPendingMonths.sources);
  const uncertainTripNotes = (t: Journey) => {
    const lapseNotes: string[] = [];
    lapseNotes.push(
      departureNote(t),
      !t.occurrence.returned
        ? L(
            `计划于 ${t.returned} 返日。`,
            ` You plan to return on ${t.returned}.`,
          )
        : L(`于 ${t.returned} 返日。`, ` You returned on ${t.returned}.`),
    );
    if (t.assessedReturn) {
      lapseNotes.push(
        L(t.assessedReturn.explanation, ` ${t.assessedReturn.explanation}`),
      );
      return lapseNotes;
    }
    const departure = departureOf(t);
    const expiryConflict = jpStayExpiryConflict(
      t.stayExpiry,
      t.reentryStayExpiry,
    );
    if (expiryConflict) lapseNotes.push(L(...expiryConflict));
    if (t.newLandingOn && t.newLandingOn !== t.returned)
      lapseNotes.push(
        L(
          `填写的重新上陆日 ${t.newLandingOn} 与返日日期不同，请核对返日身份。`,
          ` The new landing date entered, ${t.newLandingOn}, differs from the return date. Check the status for this return.`,
        ),
      );
    if (!departure)
      lapseNotes.push(
        L(
          `请核对${!t.occurrence.departed ? '计划使用的出境方式' : '出境记录中的出境方式'}（无、みなし再入国、普通再入国许可或難民旅行証明書）。若持普通许可，还须核对它是否覆盖返日日期。如再入国许可和難民旅行証明書都不能覆盖本次返日，连续在留从返日重新起算。`,
          ` ${!t.occurrence.departed ? 'Check the planned departure method' : 'Check the departure record to confirm the method used'} (none, deemed re-entry, an ordinary re-entry permit or a Japanese refugee travel document). An ordinary permit must cover the return date. If neither re-entry permission nor a refugee travel document covers the return, the stay starts again on return.`,
        ),
      );
    else if (departure === 'permit' && t.reentryPermit === undefined)
      lapseNotes.push(
        L(
          `请核对普通再入国许可在${!t.occurrence.returned ? '计划' : ''}返日时是否仍有效。若许可失效，连续在留从返日重新起算。`,
          ` Check whether the ordinary re-entry permit ${!t.occurrence.returned ? 'will still be valid on the planned return date' : 'was still valid on return'}. If the permit does not cover the return date, the stay starts again on return.`,
        ),
      );
    else if (
      departure === 'deemed' &&
      specialResidentOf(t) === undefined &&
      pastOrdinaryDeemedTerm(t)
    )
      lapseNotes.push(
        L(
          '请确认出境时的特別永住者身份，才能判断返日是否在みなし再入国期限内。',
          ` Confirm whether you ${!t.occurrence.departed ? 'will be' : 'were'} a special permanent resident at departure to determine whether the deemed re-entry period covers the return date.`,
        ),
      );
    else if (departure === 'refugee-travel-document') {
      lapseNotes.push(
        L(
          '请在同一行程的難民旅行証明書路径填写证件有效期和另行指定的入境期限，以核对返日时的效力。',
          ' Enter the document validity and any separate entry deadline on the refugee travel document route for this trip to confirm coverage on return.',
        ),
      );
      return lapseNotes;
    }
    if (expiryConflict) return lapseNotes;
    if (needsRenewalEvidence(t) && t.renewalPending === true)
      lapseNotes.push(
        L(
          '请核对按期续期申请的处分日，以确认原在留是否覆盖返日日期。',
          ' Check the decision date for the timely renewal application to confirm whether the previous stay covers the return date.',
        ),
      );
    else if (needsRenewalEvidence(t))
      lapseNotes.push(
        L(
          '对于这趟行程，请确认出境时是否有按期提出且仍待决定的更新或变更申请。能否接续之前的在留取决于这项证据。',
          ` For this trip, confirm whether a timely renewal or change application ${!t.occurrence.departed ? 'will be' : 'was'} pending at departure to determine whether the earlier stay counts.`,
        ),
      );
    return lapseNotes;
  };
  const lapseNotes = [
    ...lapsed.map((t) => lapseNote(t)),
    ...uncertainTrips.flatMap(uncertainTripNotes),
  ];
  const projection = L(
    '最早日期假设模拟日之后一直在日本（已录入的未来出境除外），在留资格按时更新，婚姻等身份持续。',
    'Projected dates assume you stay in Japan after the simulation date (apart from trips you entered), renew your status on time and stay married where that counts.',
  );
  const anniversary = L(
    '年限按周年计：起算日 N 年后的同一天起算满足（2 月 29 日起算的取 3 月 1 日）；按民法初日不算入的严格读法可能晚一天，审查实际怎么数没有公开。须本人在日本递交，整天在境外的日子不作为递交日（PD-130）。',
    'Years run to the anniversary: N years after the start date counts as met (from 29 February, 1 March). On the strict Civil Code reading, which leaves out the first day, it could be a day later; how the authorities count is not published. You apply in person in Japan, so a day spent wholly abroad is not an application date (PD-130).',
  );
  const renewalAssumption = journeys.some((t) => t.renewalDecisionOn !== undefined)
    ? L(
        `同趟行程有按期续期申请时，特别期间截至处分日与原期限届满后 ${v.renewalPendingMonths.value} 个月中的较早日。处分日待核且影响返日判断时，连续性待确认。`,
        ` For a matching trip with a timely renewal, the special period ends at the earlier of the decision and ${v.renewalPendingMonths.value} months after the original expiry. Continuity is unconfirmed if it depends on a missing decision date.`,
      )
    : L(
        `出境时有待决的按期续期申请，按获准且在原期限届满后 ${v.renewalPendingMonths.value} 个月内返回估算。`,
        ` For a timely renewal pending at departure, the projection assumes approval and allows up to ${v.renewalPendingMonths.value} months after the original expiry.`,
      );
  const reentry = L(
    `既未使用再入国许可也未持難民旅行証明書出境，或持普通许可出境但逾期返日的，在留从返日重新起算。使用みなし再入国许可，通常须在出境后 ${v.deemedReentryYears.value} 年内返回。特別永住者为 ${specialDeemedYears} 年（含届满日）。如有在留期限，须同时核对。${renewalAssumption}未填在留期限时，假设它没有先到期（PD-136）。`,
    `If you leave without re-entry permission or a Japanese refugee travel document, or your ordinary permit expires before return, the stay starts again when you return. With deemed re-entry you must return within ${count(v.deemedReentryYears.value, 'year')} of departure, or ${count(specialDeemedYears, 'year')} for a special permanent resident, including the anniversary. Any applicable period of stay must also cover the return.${renewalAssumption} A blank period of stay is assumed not to have ended before return (PD-136).`,
  ) + (legacyTimeOnly && journeys.some((t) => !t.departure)
    ? L(
        '旧版时间计算中，未填出境方式的行程根据普通许可是否标为有效区分普通和みなし。',
        ' For trips without a departure method, the original time calculator assumes an ordinary permit if marked valid and deemed re-entry otherwise.',
      )
    : '');
  const inJapan = (sources: SourceRef[]): PilotCheck[] =>
    abroad(sim)
      ? [
          {
            text:
              sim === req.simulationDate
                ? L(
                    '模拟日在日本（须本人在日本递交）',
                    'In Japan on the simulation date (you apply in person in Japan)',
                  )
                : L(
                    `拟递交日 ${sim} 在日本（须本人在日本递交）`,
                    `In Japan on the proposed filing date ${sim} (you apply in person in Japan)`,
                  ),
            met: false,
            sources,
          },
        ]
      : [];
  /**
   * When `d` is (or may be) a closed day, the next open day on which `ok`
   * (the pathway's own test: in Japan, requirements met) also holds. ISA
   * counters take filings on working days; naturalisation is filed in
   * person at the Legal Affairs Bureau.
   */
  const filingNote = (
    d: IsoDate,
    ok: (x: IsoDate) => boolean,
    office: 'isa' | 'bureau',
    candidate = false,
  ) => {
    // Full permanent residence checks the evidence again on the counter day.
    if (office === 'isa' && !legacyTimeOnly) return '';
    const state = jpOfficeClosed(d);
    if (state === 'no') return '';
    // Only a day that passed the checks, within the search horizon.
    const end = addDays(sim, horizon);
    let open: IsoDate | undefined;
    for (let x = addDays(d, 1); !open && x <= end; x = addDays(x, 1))
      if (jpOfficeClosed(x) !== 'yes' && ok(x)) open = x;
    const where = !open
      ? L(
          '之后可递交的开放日超出本计算的 10 年范围',
          'the next open day you could file on is beyond the 10 years the calculator looks ahead',
        )
      : office === 'isa'
        ? L(
            `窗口在平日受理，最早可在 ${open} 递交（SRC-112、SRC-119）`,
            `the counters take filings on working days, so you can file from ${open} (SRC-112, SRC-119)`,
          )
        : L(
            `之后最早的开放日是 ${open}；帰化须本人到法务局递交，实际日期以法务局的安排为准（SRC-112、SRC-117 Q10）`,
            `the next open day is ${open}; naturalisation is filed in person at the Legal Affairs Bureau, so the actual date depends on the bureau (SRC-112, SRC-117 Q10)`,
          );
    return (
      (candidate
        ? L(`若候选日期 ${d} 成立：`, ` If the candidate date ${d} holds:`)
        : '') +
      (state === 'yes'
        ? L(
            `${d} 是行政机关休日，${where}。`,
            ` ${d} is a day the offices are closed; ${where}.`,
          )
        : L(
            `${d} 按国立天文台的预测是春分日或秋分日（或因此成为休日），若正式公布为休日，${where}。`,
            ` ${d} is a predicted equinox day (or a holiday because of one); if it is confirmed as a holiday, ${where}.`,
          )) +
      (open && jpOfficeClosed(open) === 'maybe'
        ? L(
            `${open} 按国立天文台的预测历推算，若正式公布为休日，则顺延到其后的开放日（PD-130）。`,
            ` ${open} rests on the predicted calendar; if it is confirmed as a holiday, it moves to the next open day (PD-130).`,
          )
        : '')
    );
  };
  const pathways: JpPathway[] = [];

  // ---------- Permanent residence (art. 22, guidelines) ----------
  if (req.pr.route === 'child-birth') {
    // Born in Japan: apply to acquire the status within the days after
    // birth (art. 22-2(2), (4)); the guideline's years are for a change.
    const born = req.pr.bornOn;
    const days = v.birthAcquisitionDays.value;
    const raw = addDays(born, days);
    // A deadline on a closed day moves to the next day (休日法 第2条):
    // at least past the days surely closed; a day that may be closed (the
    // equinox of a year not yet listed) leaves it open until an open day.
    let deadline = raw;
    while (jpOfficeClosed(deadline) === 'yes')
      deadline = addDays(deadline, 1);
    const exact = jpOfficeClosed(deadline) === 'no';
    let latest = deadline;
    while (latest < sim && jpOfficeClosed(latest) !== 'no')
      latest = addDays(latest, 1);
    // Counting the birth day as the first of the days (a city's example)
    // ends a day earlier; where that changes the answer, it is uncertain
    // (PD-130).
    let early = addDays(raw, -1);
    while (jpOfficeClosed(early) === 'yes') early = addDays(early, 1);
    // The child's first trip abroad after birth. Leaving within the days a
    // newborn may stay without a status, and without a re-entry permit,
    // needs no application: the child lands anew on return (art. 22-2(1),
    // FAQ Q28). With a permit the child must already hold a status, so the
    // filing is in Japan before leaving (PD-160).
    const first = journeys
      .filter((t) => t.departed >= born)
      .sort((a, b) => (a.departed < b.departed ? -1 : 1))[0];
    const noStatusUntil = addDays(born, v.birthStayWithoutStatusDays.value);
    const leaves = first && first.departed <= noStatusUntil ? first : undefined;
    const plannedDeparture = leaves && !leaves.occurrence.departed;
    const childLeavesZh = plannedDeparture ? '孩子计划于' : '孩子于';
    const childLeavesEn = plannedDeparture ? 'The child plans to leave' : 'The child left';
    const noNeed = leaves?.departure === 'none';
    // Either permit needs a status first (FAQ Q28 excludes both).
    const unsaid = !!leaves && !leaves.departure;
    // Q28 does not address the separate refugee travel document (art. 61-2-15(4)).
    const refugeeDocument = leaves?.departure === 'refugee-travel-document';
    const departureQuestion = refugeeDocument
      ? L(
          `${childLeavesZh} ${leaves.departed} 持難民旅行証明書出境。入管厅 Q&A Q28 没有说明这种情况下是否须在离日前申请取得在留资格，请向地方出入国在留管理局确认（PD-160）。`,
          `${childLeavesEn} on ${leaves.departed} on a Japanese refugee travel document. ISA Q&A Q28 does not specify whether the child must apply to acquire status before leaving on this document. Confirm with the regional immigration services bureau (PD-160).`,
        )
      : unsaid
        ? L(
            `${childLeavesZh} ${leaves.departed} 出境（出生后 ${v.birthStayWithoutStatusDays.value} 日内），但没有选择出境方式。请在共同出境记录中注明有无使用再入国许可或難民旅行証明書，以核对是否须在离日前申请取得在留资格（入管厅 Q&A Q28，PD-160）。`,
            `${childLeavesEn} on ${leaves.departed} (within ${v.birthStayWithoutStatusDays.value} days of birth). Record whether the child uses re-entry permission, a Japanese refugee travel document or neither, so the filing requirement before departure can be assessed (ISA Q&A Q28, PD-160).`,
          )
        : undefined;
    const out =
      leaves &&
      (leaves.departure === 'permit' || leaves.departure === 'deemed') &&
      leaves.departed <= deadline
        ? leaves
        : undefined;
    const lastDay = out && out.departed < deadline ? out.departed : deadline;
    const canFile = (x: IsoDate) =>
      x <= lastDay && jpOfficeClosed(x) !== 'yes' && !abroad(x);
    let fileOn: IsoDate | undefined = sim < born ? born : sim;
    while (fileOn && !canFile(fileOn))
      fileOn = fileOn < lastDay ? addDays(fileOn, 1) : undefined;
    const timeStatus: PilotStatus =
      sim < born
        ? 'FUTURE'
        : sim <= early
          ? 'MET'
          : sim <= deadline
            ? 'UNKNOWN'
            : exact || latest < sim
              ? 'NOT_MET'
              : 'UNKNOWN';
    // A permit with no day left to file before leaving: without a status
    // the child could not have had one, so how it returns is unclear
    // (PD-160).
    const stranded = !!out && !fileOn && sim <= deadline;
    // The only day left before leaving is a predicted holiday: if it is
    // confirmed, there is none (PD-130, PD-160).
    let sureOn = fileOn;
    while (sureOn && !(canFile(sureOn) && jpOfficeClosed(sureOn) === 'no'))
      sureOn = sureOn < lastDay ? addDays(sureOn, 1) : undefined;
    const onlyPredicted = !!out && !!fileOn && !sureOn;
    const status: PilotStatus = noNeed
      ? 'NOT_APPLICABLE'
      : departureQuestion || stranded || onlyPredicted
        ? 'UNKNOWN'
        : timeStatus;
    const when = L(
      `出生之日起 ${days} 日为 ${raw}${deadline === raw ? '' : `，遇行政机关休日顺延至 ${deadline}`}${early === deadline ? '' : `；若连出生当天算作第 1 天，到 ${early} 为止，按这一天递交更稳妥（PD-130）`}${exact ? '' : lawYears.has(deadline.slice(0, 4)) ? `；${deadline} 是否为春分日或秋分日（或因此成为休日）要到前一年 2 月才正式公布，期限可能再顺延（PD-130）` : `；本计算没有收录 ${deadline.slice(0, 4)} 年的国民の祝日，期限可能再顺延（PD-130）`}`,
      `${days} days from birth is ${raw}${deadline === raw ? '' : `, moved to ${deadline} past days the offices are closed`}${early === deadline ? '' : `; counting the birth day as the first, it ends on ${early}, the safer day to file by (PD-130)`}${exact ? '' : lawYears.has(deadline.slice(0, 4)) ? `; whether ${deadline} is an equinox day (or a holiday because of one) is fixed only in February of the year before, so it may move later still (PD-130)` : `; the calculator does not cover national holidays for ${deadline.slice(0, 4)}, so it may move later still (PD-130)`}`,
    );
    const late = L(
      '已持有其他在留资格的，可改选"实子等（在留资格变更）"按在留年限计算；还没有在留资格的，请尽快联系地方出入国在留管理局。',
      ' If the child already holds another status, choose the child route for a change of status, which counts years of stay; if the child has no status yet, contact the regional immigration services bureau promptly.',
    );
    pathways.push({
      id: 'JP-PR',
      title: L('永住许可（永住許可）', 'Permanent residence (永住許可)'),
      status,
      earliestDate:
        status === 'MET' ? sim : status === 'FUTURE' ? born : undefined,
      summary: noNeed
        ? L(
            `${childLeavesZh} ${leaves.departed} 出境，在出生后 ${v.birthStayWithoutStatusDays.value} 日内（到 ${noStatusUntil}）且不持再入国许可。按此行程，无需申请取得在留资格，返日时须重新办理上陆（入管法第22条の2第1項，入管厅 Q&A Q28），本路线不适用。`,
            `${childLeavesEn} on ${leaves.departed}, within ${v.birthStayWithoutStatusDays.value} days of birth (by ${noStatusUntil}) and without a re-entry permit. This itinerary requires no application to acquire status. The child must obtain new landing permission on return (art. 22-2(1), ISA Q&A Q28), so this route does not apply.`,
          )
        : departureQuestion
          ? departureQuestion
          : onlyPredicted
            ? L(
                `${childLeavesZh} ${out.departed} 出境。出境前唯一可递交的日子 ${fileOn} 按国立天文台的预测是休日；若正式公布为休日，出境前就没有能递交的开放日，而持许可出境须在出境前已取得在留资格，待确认（PD-130、PD-160）。`,
                `${childLeavesEn} on ${out.departed}. The only filing day before departure, ${fileOn}, is a predicted holiday; if it is confirmed, no open day is left before leaving, and leaving on a permit needs the status granted first, so it is uncertain (PD-130, PD-160).`,
              ) + late
            : stranded
              ? L(
                  `${childLeavesZh} ${out.departed} 持再入国许可（或みなし再入国许可）出境，但出境前的申请期限（${when}）内没有能在日本递交的日子；没有在留资格就无法持再入国许可出境，返回方式不明，待确认（PD-160）。`,
                  `${childLeavesEn} on ${out.departed} on a re-entry or deemed re-entry permit, but there is no day before that within the time allowed (${when}) to file in Japan; without a status the child could not hold a permit, so how it returns is unclear (PD-160).`,
                ) + late
              : status === 'NOT_MET'
                ? L(
                    `${assessmentDayZh}${planned(sim) ? '将超过' : '已超过'}出生后取得在留资格的申请期限（${when}）。`,
                    `The time to apply to acquire status after birth (${when}) ${planned(sim) ? 'will have passed' : 'has passed'} by ${assessmentDayEn}.`,
                  ) + late
                : status === 'UNKNOWN' && sim <= deadline
                  ? L(
                      `出生之日起 ${days} 日按初日不算入到 ${deadline}；若连出生当天算作第 1 天，到 ${early} 为止。入管厅没有写明哪一种，${assessmentDayZh}在这两种期限之间，待确认（PD-130）。`,
                      `${days} days from birth run to ${deadline} if the birth day is left out, or to ${early} if it counts as the first day; the agency does not say which, and ${assessmentDayEn} falls between them, so it is uncertain (PD-130).`,
                    )
                  : status === 'UNKNOWN'
                    ? L(
                        `出生后取得在留资格的申请期限至少到 ${deadline}（${when}），${assessmentDayZh}是否仍在期限内待确认。`,
                        `The time to apply to acquire status after birth runs at least to ${deadline} (${when}); whether ${assessmentDayEn} is still within it is uncertain.`,
                      ) + late
                    : L(
                        `在日本出生的，可在申请期限内申请取得永住者资格，不必等在留年限（${when}）${status === 'MET' ? `；${assessmentDayZh}在期限内` : `；出生后（${born} 起）才能递交`}。`,
                        `Born in Japan, you can apply to acquire permanent resident status within the time allowed, without waiting for years of stay (${when})${status === 'MET' ? `; ${assessmentDayEn} falls within it` : `; you can apply from the birth (${born})`}.`,
                      ) +
                      (out
                        ? L(
                            `${childLeavesZh} ${out.departed} 持${out.departure === 'deemed' ? 'みなし再入国许可' : '再入国许可'}出境；持许可出境须在出境前已取得在留资格，须在出境前递交并获许可。`,
                            ` ${childLeavesEn} on ${out.departed} on a ${out.departure === 'deemed' ? 'deemed re-entry permit' : 're-entry permit'}; leaving on a permit needs the status granted before leaving, so file and have it granted before that.`,
                          ) +
                          (fileOn === out.departed
                            ? L(
                                '可递交的第一个开放日就是出境当天；持再入国许可出境须在出境前取得在留资格，当天才递交可能来不及（PD-160）。',
                                ' The first open day to file is the day of departure; leaving on a permit needs the status granted before leaving, so filing that day may be too late (PD-160).',
                              )
                            : '')
                        : '') +
                      filingNote(status === 'MET' ? sim : born, canFile, 'isa'),
      checks: [
        {
          text: L(
            `在申请期限内（${born} 至 ${deadline}${early === deadline ? '' : `；含出生日计到 ${early}`}${exact ? '' : ' 或更晚'}）递交取得在留资格的申请`,
            `Apply to acquire status within the time allowed (${born} to ${deadline}${early === deadline ? '' : `; ${early} counting the birth day`}${exact ? '' : ' or later'})`,
          ),
          met:
            status === 'UNKNOWN' || status === 'NOT_APPLICABLE'
              ? undefined
              : status === 'MET',
          sources: [
            ...v.birthAcquisitionDays.sources,
            ...v.birthStayWithoutStatusDays.sources,
            ...(refugeeDocument ? [{ srcId: 'SRC-110', locator: '第61条の2の15第4項' }] : []),
            ...v.yearEndClosureFrom.sources,
            ...v.nationalHolidays.sources,
          ],
        },
      ],
      notChecked: [
        L(
          '父母是否为日本人、永住者或特別永住者，以及永住是否合于日本国利益等其他要件（入管法第22条第2項、第22条の2第4項）',
          'Whether a parent is a Japanese national, permanent resident or special permanent resident, and the other requirements such as permanent residence being in Japan’s interest (art. 22(2), 22-2(4))',
        ),
      ],
      assumptions: [
        L(
          `${days} 日从出生次日起算（民法初日不算入），到出生后第 ${days} 天为止；落在行政机关休日（周六、周日、国民の祝日与 ${v.yearEndClosureFrom.value} 至 ${v.yearEndClosureTo.value}）的顺延到其后第一个开放日。国民の祝日按国立天文台暦要項收录 ${v.nationalHolidays.value[0].slice(0, 4)}–${v.nationalHolidays.value.at(-1)!.slice(0, 4)} 年；之后的年份按祝日法第2、3条推算，春分日、秋分日只有国立天文台的预测，期限取决于它们时待确认；更早的年份未收录，期限之后的日期待确认。窗口只在平日受理，永住申请不在网上申请范围内（PD-130）。`,
          `The ${days} days run from the day after birth (the Civil Code leaves out the first day), up to the ${days}th day after birth; a deadline on a day the offices are closed (Saturdays, Sundays, national holidays and ${v.yearEndClosureFrom.value} to ${v.yearEndClosureTo.value}) moves to the next open day. National holidays are listed from the National Astronomical Observatory almanac for ${v.nationalHolidays.value[0].slice(0, 4)}–${v.nationalHolidays.value.at(-1)!.slice(0, 4)}; later years follow the holidays law (art. 2, 3), with only predicted equinox days, so a result that turns on one is uncertain; earlier years are not listed, so dates after a deadline there are uncertain. Counters take filings on working days only, and permanent residence cannot be applied for online (PD-130).`,
        ),
      ],
      pendingDetails: ['PD-130', ...(leaves ? ['PD-160'] : [])],
    });
  } else {
    const pr = req.pr;
    const special = pr.route !== 'general';
    const covidTrips = journeys.filter((t) =>
      (!legacyTimeOnly || t.covidReentry) &&
        japanCovidReentryApplies(t, req.simulationDate),
    );
    const lapseWithoutConcession = (t: Journey) => lapses.get(t);
    const covidSources = v.covidPrContinuity.sources;
    const covidAnswerMissing = (t: JpTrip) =>
      japanCovidReentryEvidence(t)?.visaReturn === undefined;
    const covidDatesMissing = (t: JpTrip) => {
      const evidence = japanCovidReentryEvidence(t);
      return !evidence?.permitExpiredOn || !evidence.visaAppliedOn;
    };
    const covidExpiryConflicts = (t: JpTrip) => {
      const evidence = japanCovidReentryEvidence(t);
      const expiry = evidence?.permitExpiredOn;
      return japanCovidReentryReadsDates(evidence?.visaReturn) &&
        expiry !== undefined && covidPermitDateConflict(t, expiry);
    };
    const covidStayLimitUnconfirmed = (t: JpTrip) =>
      covidOrdinaryPermitStayUnconfirmed(t, japanCovidReentryEvidence(t)?.permitExpiredOn);
    const covidAnswerPrompt = L(
      '请回答是否因新冠未能按期返日且持有效签证入境。若两项都是，请补填中断前的连续在留开始日（SRC-805）。',
      'Answer whether COVID prevented your timely return and whether you entered on a valid visa. If both are true, enter the start date of your unbroken stay before this break (SRC-805).',
    );
    const covidDatesPrompt = L(
      '请补填缺少的许可届满日或签证申请日（SRC-805）。',
      'Enter the missing permit expiry or visa application date (SRC-805).',
    );
    const covidConflictPrompt = L(
      '所填许可届满日与许可期限、在留期限或同趟记录冲突。请核对出境日及证件上的届满日（SRC-110、SRC-442、SRC-116）。',
      'The expiry date conflicts with the permit term, period of stay or another trip record. Check your departure date and the expiry shown on the permit (SRC-110, SRC-442, SRC-116).',
    );
    const covidStayLimitPrompt = L(
      '许可届满日晚于所填在留期限。请核对是否按期申请续期或变更，并补填缺少的入管处分日（SRC-110、SRC-116）。',
      'The permit expiry is later than the declared period of stay. Check whether a timely renewal or change was pending and enter the decision date if missing (SRC-110, SRC-116).',
    );
    const prLapses = (d: IsoDate, t: Journey) =>
      covidTrips.includes(t)
        ? lapseAfterCovidDeeming(t, d, lapseWithoutConcession(t))
        : lapseWithoutConcession(t);
    const prStayFrom = (
      d: IsoDate,
      possibleLapse: boolean,
      start = req.stayStart,
    ) =>
      stayFrom(
        d,
        journeys.filter((t) => {
          const lapse = prLapses(d, t);
          return lapse === true || (possibleLapse && lapse === undefined);
        }),
        start,
      );
    const needsFrom = (d: IsoDate, stay: IsoDate): Need[] => {
      const g = guideline(d);
      const stayNeed = (years: number, sources: SourceRef[]): Need => ({
        years,
        stay: true,
        state: reached(d, stay, years),
        text: L(
          `自 ${stay} 起在日本连续在留满 ${years} 年`,
          `${count(years, 'year')} of unbroken stay in Japan since ${stay}`,
        ),
        sources,
      });
      switch (pr.route) {
        case 'general': {
          const years = v.prStayYears.value;
          // Excluded stays (第5の1): counting again after them is sure;
          // under the new guideline, leaving them out of an unbroken stay
          // may be enough, and the old guideline does not mention them
          // (PD-134).
          const excluded = (pr.excluded ?? []).filter(
            (p) => p.from < d && p.to >= stay,
          );
          const restart = excluded.reduce((s, p) => {
            const after = addDays(p.to, 1);
            return after > s ? after : s;
          }, stay);
          const excludedDays = excluded.reduce(
            (n, p) => n + overlapDays(p.from, p.to, stay, addDays(d, -1)),
            0,
          );
          const lenient =
            g === 'new'
              ? addDays(afterYears(stay, years), excludedDays)
              : afterYears(stay, years);
          // No status the guideline counts: its 5 years cannot start
          // (SRC-113 1(3)ア, SRC-114 注2).
          const start =
            g === 'new'
              ? (pr.newStatusStart ?? pr.statusStart)
              : pr.statusStart;
          const none = start === 'none';
          const from = none || start < stay ? stay : start;
          const statusYears = v.prStatusYears.value;
          return [
            excluded.length
              ? {
                  years,
                  stay: true,
                  state:
                    reached(d, restart, years) === 'yes'
                      ? 'yes'
                      : d >= lenient
                        ? 'maybe'
                        : 'no',
                  text: L(
                    `自 ${stay} 起在日本连续在留满 ${years} 年，其中 ${excludedDays} 天属不计入 ${years} 年的期间（按其后重新起算，自 ${restart} 起）`,
                    `${years} years of unbroken stay in Japan since ${stay}, ${excludedDays} days of it not counting towards the ${years} years (counting again after them, since ${restart})`,
                  ),
                  sources: [
                    ...v.prStayYears.sources,
                    {
                      srcId: 'SRC-114',
                      locator: '第5の1 (p12)',
                      url: `${NEW_GUIDELINE}#midashi05`,
                    },
                  ],
                }
              : stayNeed(years, v.prStayYears.sources),
            {
              years: statusYears,
              stay: true,
              qualificationStart: start,
              state: none ? 'no' : reached(d, from, statusYears),
              text: none
                ? g === 'new'
                  ? L(
                      `其中以新版指南认可的就労资格或居住资格连续在留满 ${statusYears} 年：目前持有的资格（如企業内転勤）新版不认可，尚未起算`,
                      `Of that, ${statusYears} years in a row on a status the new guideline counts as work or residence: your current status (such as Intra-company Transferee) does not count, so they have not started`,
                    )
                  : L(
                      `其中以就労资格或居住资格连续在留满 ${statusYears} 年：目前持有的资格（如技能実習、特定技能1号）不算，尚未起算`,
                      `Of that, ${statusYears} years in a row on a work or residence status: your current status (such as Technical Intern Training or Specified Skilled Worker (i)) does not count, so they have not started`,
                    )
                : g === 'new'
                  ? L(
                      `其中自 ${from} 起以新版指南认可的就労资格或居住资格连续在留满 ${statusYears} 年`,
                      `Of that, ${statusYears} years in a row since ${from} on a status the new guideline counts as work or residence`,
                    )
                  : L(
                      `其中自 ${from} 起以就労资格或居住资格连续在留满 ${statusYears} 年`,
                      `Of that, ${statusYears} years in a row on a work or residence status since ${from}`,
                    ),
              sources: v.prStatusYears.sources,
            },
          ];
        }
        case 'spouse': {
          const years = v.spouseMarriageYears.value[g];
          return [
            {
              years,
              stay: false,
              state: reached(d, pr.marriedLifeFrom, years),
              text: L(
                `自 ${pr.marriedLifeFrom} 起实际婚姻生活满 ${years} 年`,
                `${years} years of married life since ${pr.marriedLifeFrom}`,
              ),
              sources: v.spouseMarriageYears.sources,
            },
            stayNeed(v.spouseStayYears.value[g], v.spouseStayYears.sources),
          ];
        }
        case 'child':
          return [
            stayNeed(v.childStayYears.value[g], v.childStayYears.sources),
          ];
        default: {
          const from = pr.statusStart > stay ? pr.statusStart : stay;
          const need = (
            years: number,
            sources: SourceRef[],
            zh: string,
            en: string,
          ): Need => ({
            years,
            stay: true,
            // SRC-113 2(3), SRC-114 第3の3: recognition is the earliest
            // start date for residence, not a status the stay must maintain.
            qualificationStart:
              prResidenceOnly || pr.route === 'refugee' ? undefined : pr.statusStart,
            state: reached(d, from, years),
            text: L(
              `自 ${from} 起${zh}满 ${years} 年`,
              `${count(years, 'year')} ${en} since ${from}`,
            ),
            sources,
          });
          return [
            pr.route === 'teijusha'
              ? need(
                  v.teijushaYears.value,
                  v.teijushaYears.sources,
                  '以定住者资格连续在留',
                  'in a row as a long-term resident (定住者)',
                )
              : pr.route === 'refugee'
                ? need(
                    v.refugeeYears.value,
                    v.refugeeYears.sources,
                    '（认定后）连续在留',
                    'of unbroken stay after recognition',
                  )
                : need(
                    v.highlySkilledYears.value[pr.route],
                    v.highlySkilledYears.sources,
                    '保持所需点数连续在留',
                    'of unbroken stay keeping the points',
                  ),
          ];
        }
      }
    };
    const needs = (d: IsoDate): Need[] => {
      // A return that kept the previous status leaves nothing for SRC-805 to deem continuous.
      const affected = covidTrips.filter((t) => {
        const deemed = covidPrDeeming(t, d);
        return deemed === true ||
          (deemed === undefined && lapseWithoutConcession(t) !== false);
      });
      const ordinaryStay = stayFrom(d);
      const stay = affected.length ? prStayFrom(d, false) : ordinaryStay;
      const current = needsFrom(d, stay);
      const confirmedBreaks = affected.filter((t) =>
        lapseWithoutConcession(t) !== false && covidPrDeeming(t, d) === true,
      );
      const ordinary = affected.length
        ? needsFrom(d, stayFrom(d, confirmedBreaks, ordinaryStay))
        : current;
      const missingStarts = affected.filter((t) =>
        lapseWithoutConcession(t) !== false &&
        stay <= t.returned &&
        t.departed < req.stayStart && req.stayStart <= t.returned &&
        (covidAnswerMissing(t) || covidDatesMissing(t) || confirmedBreaks.includes(t) ||
          covidExpiryConflicts(t) || covidStayLimitUnconfirmed(t)),
      );
      const ifLapsed = affected.length
        ? prStayFrom(d, true, stay)
        : stayFrom(d, uncertainTrips, stay);
      const afterLapse = needsFrom(d, ifLapsed);
      const needsPermitSources = affected.some((t) =>
        covidExpiryConflicts(t) || japanCovidReentryNeedsSpecialStatus(t),
      );
      const needsStayLimitSources = affected.some((t) => {
        const expiry = japanCovidReentryEvidence(t)?.permitExpiredOn;
        const stay = t.stayExpiry ?? t.reentryStayExpiry;
        return t.departure === 'permit' && expiry && stay && expiry > stay;
      });
      return current.map((need, i) => {
        if (affected.length && need.stay) {
          need = {
            ...need,
            sources: [
              ...need.sources,
              ...covidSources,
              ...(needsPermitSources ? japanFull2026_11.values.reentry.sources : []),
              ...(needsStayLimitSources ? ordinaryPermitStaySources : []),
            ],
          };
          const qualifiedOn = need.qualificationStart;
          // SRC-805 deems residence continuous. Status and points requirements
          // can depend on maintaining a particular qualification (PD-636).
          if (
            qualifiedOn !== undefined &&
            need.state === 'yes' &&
            ordinary[i].state !== 'yes'
          )
            need = {
              ...need,
              state: 'maybe',
              continuityUnconfirmed: true,
              qualificationContinuityUnconfirmed: true,
              text: need.text + L(
                '。指定资格或点数年限能否计入中断前的期间待确认（PD-636）',
                '. Counting the pre-break period towards the required status or points duration needs confirmation (PD-636)',
              ),
            };
          const possibleStarts = need.state === 'no'
            ? missingStarts.filter((t) =>
                pr.route === 'refugee'
                  ? reached(d, pr.statusStart, need.years) === 'yes'
                  : qualifiedOn === undefined ||
                    (qualifiedOn !== 'none' && qualifiedOn <= t.departed &&
                      reached(d, qualifiedOn, need.years) === 'yes'),
              )
            : [];
          if (possibleStarts.length)
            need = {
              ...need,
              state: 'maybe',
              continuityUnconfirmed: true,
              missingPreBreakStarts: possibleStarts,
              text:
                need.text +
                (possibleStarts.some(covidAnswerMissing)
                  ? L('。', '. ') + covidAnswerPrompt
                  : possibleStarts.some(covidDatesMissing)
                    ? L('。', '. ') + covidDatesPrompt
                    : possibleStarts.some(covidExpiryConflicts)
                      ? L('。', '. ') + covidConflictPrompt
                      : possibleStarts.some(covidStayLimitUnconfirmed)
                        ? L('。', '. ') + covidStayLimitPrompt
                        : L(
                            '。请补填此次中断前在日本连续在留的开始日（SRC-805）',
                            '. Enter the start of your unbroken stay in Japan before this break (SRC-805)',
                          )),
            };
        }
        if (ifLapsed === stay) return need;
        const other = afterLapse[i];
        const uncertain =
          need.continuityUnconfirmed || need.state !== other.state;
        if (need.state === other.state && need.text === other.text) return need;
        return {
          ...need,
          state: uncertain ? 'maybe' : need.state,
          continuityUnconfirmed: uncertain,
          text: L(
            `若在留接续，需${need.text}。若在留中断，需${other.text}。`,
            `If the stay is continuous, the requirement is ${need.text}. If there is a break, the requirement is ${other.text}.`,
          ),
          sources: [...need.sources, ...continuitySources],
        };
      });
    };
    /** Years of stay checked for absences under the old guideline. */
    const stayYears = (d: IsoDate) =>
      Math.max(
        ...needs(d)
          .filter((n) => n.stay)
          .map((n) => n.years),
      );
    const oldTrips = (d: IsoDate) => {
      const years = stayYears(d);
      if (!covidTrips.length) return tripsBefore(d, years);
      const from = addYears(d, -years);
      return journeys.filter(
        (t) =>
          prLapses(d, t) !== true &&
          t.departed <= addDays(d, -1) &&
          t.returned >= from,
      );
    };
    const years = v.absenceWindowYears.value;
    const projectedAbsences = (d: IsoDate) =>
      projectedTripCount(
        d,
        guideline(d) === 'old'
          ? oldTrips(d)
          : journeys.filter(
              (trip) => trip.departed < d && trip.returned >= addYears(d, -years),
            ),
      );
    const months = v.singleAbsenceMonths.value;
    const total = v.totalAbsenceMonths.value;
    // Neither "half a year" nor "2 years 6 months" is given in days: in
    // calendar months they span these days (PD-131).
    const [halfMin, halfMax] = monthSpan(months);
    const [totalMin, totalMax] = monthSpan(total);
    const absences = (d: IsoDate) => {
      const from = addYears(d, -years);
      const to = addDays(d, -1);
      // A trip still under way on `d` counts only as far as `d`.
      const trips = tripsIn(from, to).map((t) =>
        t.returned > d ? { ...t, returned: d } : t,
      );
      return {
        // Half a year whatever the reading: enough whole days abroad, all
        // of them in the window.
        long: trips.filter(
          (t) =>
            daysBetween(t.departed, t.returned) - 1 >= halfMax &&
            addDays(t.departed, 1) >= from,
        ),
        // Not under half a year on every reading, travel days included.
        maybeLong: trips.filter(
          (t) => daysBetween(t.departed, t.returned) + 1 >= halfMin,
        ),
        days: daysAbroad(from, to),
        // With departure and return days counted as days abroad.
        withTravel: journeys.reduce(
          (n, t) => n + overlapDays(t.departed, t.returned, from, to),
          0,
        ),
      };
    };
    const verdict = (d: IsoDate): Verdict => {
      const states = needs(d).map((n) => n.state);
      if (abroad(d) || states.includes('no')) return 'no';
      if (states.includes('maybe')) return 'maybe';
      if (guideline(d) === 'old') return oldTrips(d).length ? 'maybe' : 'yes';
      const a = absences(d);
      return a.maybeLong.length || a.withTravel >= totalMin ? 'maybe' : 'yes';
    };
    const earliest = firstDate((d) => verdict(d) === 'yes');
    const possible = firstDate((d) => verdict(d) !== 'no');
    const status = statusOf(earliest, possible);
    const applies = special
      ? L(
          '这一出境标准写在一般路径下，是否也适用于本特例没有写明（PD-133）。',
          ' The guideline sets this test under the general route; whether it also applies here is not stated (PD-133).',
        )
      : '';
    /** Why the date `d` is uncertain. */
    const reason = (d: IsoDate) => {
      const conditions = needs(d);
      if (conditions.some((n) => n.state === 'maybe'))
        return guideline(d) === 'new'
          ? L(
              '但其中有不计入 10 年的期间；新版指南不计入这些期间，但没有说之前与之后的在留能否接续计算（PD-134）。',
              ' but part of the stay does not count towards the 10 years; the new guideline leaves it out but does not say whether the stay before and after it can be added together (PD-134).',
            )
          : L(
              `但其中有你标为不计入 10 年的期间；截至 ${lastOld}（含当日）递交适用的指南没有写这些期间是否计入（PD-134）。`,
              ` but it includes stays you marked as not counting towards the 10 years; the guideline for applications up to ${lastOld} does not say whether they count (PD-134).`,
            );
      const projected = projectedAbsences(d);
      if (guideline(d) === 'old')
        return L(
          `但${projected ? '按所填行程预计，' : ''}前 ${stayYears(d)} 年里有 ${oldTrips(d).length} 次出境，截至 ${lastOld}（含当日）递交适用的指南没有出境天数标准（PD-132）。`,
          ` but you ${projected ? 'would have' : 'have'} ${count(oldTrips(d).length, 'trip')} abroad in the ${count(stayYears(d), 'year')} before it, and the guideline for applications up to ${lastOld} does not specify a numerical limit on absences (PD-132).`,
        );
      const a = absences(d);
      return (
        L(
          `但${projected ? '按所填行程预计，' : ''}前 ${years} 年里${a.maybeLong.length ? `有 ${a.maybeLong.length} 次单次可能达到 ${months} 个月的出境、` : ''}出境合计 ${a.days} 天（连出入境当天 ${a.withTravel} 天）；${switchDate} 起的指南对无合理理由单次出境 ${months} 个月以上或合计 ${total} 个月以上的原则上消极评价，是否有合理理由个案判断（PD-131）。`,
          ` but in the ${years} years before it you ${projected ? 'would have' : 'have'} ${a.maybeLong.length ? `${count(a.maybeLong.length, 'trip')} that may reach ${months} months and ` : ''}${a.days} days abroad in all (${a.withTravel} with travel days); from ${switchDate} the guideline counts against you, unless there is a reasonable reason, one absence of ${months} months or more or ${total} months in total (PD-131).`,
        ) + applies
      );
    };
    const timingNeedsEvidence =
      status === 'UNKNOWN' &&
      needs(possible!).some((need) => need.continuityUnconfirmed);
    const shown = timingNeedsEvidence ? undefined : possible ?? earliest;
    const newDate =
      shown && shown < switchDate
        ? firstDate((d) => verdict(d) === 'yes', switchDate)
        : undefined;
    // An uncertain result has already named this date as the earliest.
    const repeated = status === 'UNKNOWN' && !!newDate && newDate === earliest;
    const version =
      shown && shown < switchDate
        ? L(
            `${shown} 按截至 ${lastOld}（含当日）递交适用的 2026-02-24 版指南计算；${switchDate} 起递交适用 2026-10-01 版${repeated ? '' : newDate ? `，最早 ${newDate}` : '，10 年内达不到'}。`,
            ` ${shown} follows the 2026-02-24 guideline, which covers applications up to ${lastOld}; from ${switchDate} the 2026-10-01 guideline applies${repeated ? '' : newDate ? `, with ${newDate} the earliest date` : ', which you will not meet within 10 years'}.`,
          )
        : '';
    const a = absences(at);
    const absenceChecks: PilotCheck[] =
      guideline(at) === 'old'
        ? [
            {
              text: oldTrips(at).length
                ? L(
                    `前 ${stayYears(at)} 年有 ${oldTrips(at).length} 次出境；截至 ${lastOld}（含当日）递交适用的指南没有出境天数标准`,
                    `${count(oldTrips(at).length, 'trip')} abroad in the past ${count(stayYears(at), 'year')}; the guideline for applications up to ${lastOld} does not specify a numerical limit on absences`,
                  )
                : L(
                    `前 ${stayYears(at)} 年没有出境`,
                    `No trips abroad in the past ${count(stayYears(at), 'year')}`,
                  ),
              met: oldTrips(at).length ? undefined : true,
              sources: [{ srcId: 'SRC-113', locator: '1(3)ア, 2' }],
            },
          ]
        : [
            {
              text: L(
                `前 ${years} 年没有单次 ${months} 个月以上的出境（${months} 个月即 ${halfMin}–${halfMax} 天）`,
                `No absence of ${months} months or more in the past ${years} years (${months} months, ${halfMin}–${halfMax} days)`,
              ),
              met: !a.maybeLong.length
                ? true
                : a.long.length && !special
                  ? false
                  : undefined,
              sources: v.singleAbsenceMonths.sources,
            },
            {
              text: L(
                `前 ${years} 年出境合计 ${a.days} 天，连出入境当天 ${a.withTravel} 天（合计达到 ${total} 个月，即 ${totalMin}–${totalMax} 天的，原则上消极评价）`,
                `${a.days} days abroad in the past ${years} years, ${a.withTravel} with travel days (${total} months in total, ${totalMin}–${totalMax} days, counts against you)`,
              ),
              met:
                a.withTravel < totalMin
                  ? true
                  : a.days >= totalMax && !special
                    ? false
                    : undefined,
              sources: v.totalAbsenceMonths.sources,
            },
          ];

    if (projectedAbsences(at)) {
      const projection = L(
        `按所填行程推算至 ${at}，`,
        `Projected through ${at} from the itinerary: `,
      );
      for (const item of absenceChecks) item.text = projection + item.text;
    }

    const assessmentNeeds = needs(at);
    const enteredPrStart = pr.route === 'refugee' && pr.statusStart > req.stayStart
      ? pr.statusStart
      : req.stayStart;
    const assessmentTrips = covidTrips.filter(
      (t) =>
        t.returned <= at &&
        at >= v.covidPrContinuity.value.firstNoticeOn &&
        (lapseWithoutConcession(t) !== false || covidPrDeeming(t, at) === true),
    );
    const ordinaryNotes = assessmentTrips.length
      ? [
          ...lapsed.filter((t) => !assessmentTrips.includes(t)).map((t) => lapseNote(t)),
          ...uncertainTrips
            .filter((t) => !assessmentTrips.includes(t))
            .flatMap(uncertainTripNotes),
        ]
      : lapseNotes;
    const covidNotes = assessmentTrips.map((t) => {
      const deemed = covidPrDeeming(t, at);
      const heading = L(`返日 ${t.returned}。`, ` Returned on ${t.returned}.`);
      const needsPreBreakStart = assessmentNeeds.some((need) =>
        need.missingPreBreakStarts?.includes(t),
      );
      if (deemed === true && lapseWithoutConcession(t) !== false)
        return (
          heading +
          (needsPreBreakStart
            ? L(
                '此次行程符合永住的新冠特例。请将连续在留开始日改填为中断前的起点，以核对能接续的年限。',
                ' This trip qualifies for the COVID concession for permanent residence. Enter your pre-break start date to assess how much residence can carry over.',
              )
            : enteredPrStart > t.departed
              ? L(
                  `此次行程符合永住的新冠特例。现有资料按 ${enteredPrStart} 起算在留。`,
                  ` This trip qualifies for the COVID concession for permanent residence. The known stay is counted from ${enteredPrStart}.`,
                )
              : L(
                  `按永住指南的新冠特例，此次中断期间视为连续在留，起算日为 ${enteredPrStart}。`,
                  ` Under the COVID concession for the permanent residence guideline, the break counts as continuous residence, using the start date of ${enteredPrStart}.`,
                )) +
          L(
            '申请时须另交申立書（参考様式２）。原在留资格、归化住所条件及其他审查仍按各自规则核对（SRC-805）。',
            ' Submit the additional statement (reference form 2) with the application. The previous status, naturalisation domicile and other requirements follow their own rules (SRC-805).',
          )
        );
      const procedure = L(
        '简化在留資格認定証明書与原永住者的特别上陆许可，是当时重新入境的手续。永住计入中断须符合连续在留通知（SRC-805、SRC-806、SRC-807）。',
        ' The simplified Certificate of Eligibility and special landing permission for former permanent residents were procedures for entering Japan anew. Counting a break for permanent residence requires the separate continuity notice (SRC-805, SRC-806, SRC-807).',
      );
      const permitConflict = covidExpiryConflicts(t) ? L('', ' ') + covidConflictPrompt : '';
      const permitIssue = permitConflict ||
        (covidStayLimitUnconfirmed(t) ? L('', ' ') + covidStayLimitPrompt : '');
      return deemed === null
        ? heading +
            permitConflict +
            procedure +
            (lapseWithoutConcession(t) === true
              ? lapseNote(t)
              : uncertainTripNotes(t).join(''))
        : heading +
            permitIssue +
            (japanCovidReentryNeedsSpecialStatus(t) && t.specialPermanentResident === undefined
              ? L(
                  '请确认出境时是否为特別永住者，以核对普通许可的最长期限（SRC-110、SRC-442）。',
                  ' Confirm whether you were a special permanent resident at departure to check the maximum ordinary permit term (SRC-110, SRC-442).',
                )
              : '') +
            L(
              '永住的新冠连续在留特例待确认。请核对未能按期返日的原因、许可有效期满日、用于本次入境的签证申请日和入境时的签证效力。历史版本或相互矛盾的记录需另行核对（PD-635）。',
              ' The COVID continuity concession for permanent residence is unconfirmed. Check why you could not return on time, when the permit expired, when you applied for the visa and whether it was valid on entry. Historical versions and conflicting records require confirmation (PD-635).',
            ) +
            (needsPreBreakStart && covidAnswerMissing(t)
              ? L('', ' ') + covidAnswerPrompt
              : needsPreBreakStart && covidDatesMissing(t)
                ? L('', ' ') + covidDatesPrompt
                : '') +
            procedure;
    });
    pathways.push({
      id: 'JP-PR',
      title: L('永住许可（永住許可）', 'Permanent residence (永住許可)'),
      status,
      earliestDate: status === 'UNKNOWN' ? undefined : earliest,
      summary:
        (status === 'MET'
          ? L(
              `${assessmentDayZh}${planned(sim) ? '预计' : '已'}满足永住许可的时间条件。`,
              `You ${planned(sim) ? 'would meet' : 'meet'} the time requirements for permanent residence on ${assessmentDayEn}.`,
            ) + filingNote(sim, (x) => verdict(x) === 'yes', 'isa')
          : status === 'FUTURE'
            ? L(
                `最早满足永住许可时间条件的日期是 ${earliest}。`,
                `The earliest date that meets the time requirements for permanent residence is ${earliest}.`,
              ) + filingNote(earliest!, (x) => verdict(x) === 'yes', 'isa')
            : timingNeedsEvidence
              ? L(
                  '出境前的在留能否计入仍待确认，暂时无法确定最早日期。',
                  'Confirm whether the stay before departure counts to establish the earliest date.',
                )
              : status === 'UNKNOWN'
                ? L(
                    `按年限计算的候选日期是 ${possible}，`,
                    `Counting years alone, the candidate date is ${possible},`,
                  ) +
                  reason(possible!) +
                  (earliest
                    ? L(
                        `不受这一点影响的最早日期是 ${earliest}。`,
                        ` The earliest date without this doubt is ${earliest}.`,
                      )
                    : '') +
                  filingNote(possible!, (x) => verdict(x) !== 'no', 'isa', true)
                : L(
                    '按现有记录，10 年内达不到永住许可的时间条件。',
                    'With your record you will not meet the time requirements for permanent residence within 10 years.',
                  )) +
        version +
        (pr.route === 'general' && pr.statusStart === 'none'
          ? L(
              `截至 ${lastOld}（含当日）递交适用的旧版指南不把你目前的资格（如技能実習、特定技能1号）算作就労资格，换成认可的资格后才开始计 ${v.prStatusYears.value} 年（PD-134）。`,
              ` Up to ${lastOld} the old guideline does not count your current status (such as Technical Intern Training or Specified Skilled Worker (i)) as a work status, so its ${v.prStatusYears.value} years start only once you hold one it counts (PD-134).`,
            )
          : '') +
        (pr.route === 'general' &&
        (pr.newStatusStart ?? pr.statusStart) === 'none'
          ? L(
              `${switchDate} 起递交适用的新版指南不把你目前的资格（如企業内転勤）算作就労资格，换成认可的资格后才开始计 ${v.prStatusYears.value} 年（PD-134）。`,
              ` From ${switchDate} the new guideline does not count your current status (such as Intra-company Transferee) as a work status, so its ${v.prStatusYears.value} years start only once you hold one it counts (PD-134).`,
            )
          : '') +
        [...ordinaryNotes, ...covidNotes].join('') +
        forecast,
      checks: [
        ...assessmentNeeds.map((n) => ({
          text: n.text,
          met: metOf(n.state),
          sources: n.sources,
        })),
        ...absenceChecks,
        ...inJapan([
          { srcId: 'SRC-110', locator: '第22条第1項' },
          { srcId: 'SRC-119', locator: '申請提出者' },
        ]),
      ],
      notChecked: [
        L(
          '素行善良、独立生计与收入水平、纳税与年金等公的义务、现有在留资格是否为最长在留期间（入管法第22条第2項，指南的其他条目）',
          'Good conduct, independent livelihood and income, taxes, pensions and other public duties, and whether your current status has the longest period of stay (art. 22(2) and the rest of the guidelines)',
        ),
        L(
          '你填写的资格、点数或婚姻是否符合该特例（如就労资格与居住资格的范围、高度人才点数、"实子等"的范围），以及新冠期间未能按时再入国的特例',
          'Whether the status, points or marriage you entered qualify for the route (such as which statuses count as work or residence statuses, the highly skilled points, who counts as a child), and the COVID exception for missed re-entry',
        ),
      ],
      assumptions: [
        L(
          `按递交日选指南：截至 ${lastOld}（含当日）递交适用 2026-02-24 版，${switchDate} 起适用 2026-10-01 版（配偶者婚姻 ${v.spouseMarriageYears.value.old} 年改 ${v.spouseMarriageYears.value.new} 年、在留 ${v.spouseStayYears.value.old} 年改 ${v.spouseStayYears.value.new} 年，实子等 ${v.childStayYears.value.old} 年改 ${v.childStayYears.value.new} 年，并新增出境标准）。旧版没有出境天数标准，期间内有出境的待确认（PD-132）。`,
          `The guideline depends on the application date: up to and including ${lastOld} the 2026-02-24 version, from ${switchDate} the 2026-10-01 version (spouses ${v.spouseMarriageYears.value.old} → ${v.spouseMarriageYears.value.new} years of marriage and ${v.spouseStayYears.value.old} → ${v.spouseStayYears.value.new} years of stay, children ${v.childStayYears.value.old} → ${v.childStayYears.value.new} years, and a new test for absences). The old version does not specify a numerical limit on absences, so trips in the period leave the date uncertain (PD-132).`,
        ),
        L(
          `新版出境标准看递交日前 ${years} 年，出入境当天按在日本计。单次：${months} 个日历月是 ${halfMin}–${halfMax} 天，境外整天 ${halfMax} 天以上且整段在这 ${years} 年内的算达到，连出入境当天也不满 ${halfMin} 天的算未达到，其间与跨窗口的长行程待确认；合计：连出入境当天也少于 ${totalMin} 天算未达到 ${total} 个月，境外整天 ${totalMax} 天及以上算达到，其间待确认；模拟日仍在境外时，检查项按计划返回日计算。达到的原则上消极评价，有合理理由的个案判断，结果待确认（PD-131）。`,
          `The new absence test looks at the ${years} years before applying, with departure and return days counted as days in Japan. A single absence: ${months} calendar months are ${halfMin}–${halfMax} days, so ${halfMax} or more whole days abroad, all inside those ${years} years, reaches it, and under ${halfMin} days even counting travel days does not; anything between, or a long trip that started before the window, is uncertain. The total: under ${totalMin} days even counting travel days is short of ${total} months, ${totalMax} or more whole days abroad reaches it, and anything between is uncertain; while you are abroad on the simulation date, the checks are worked out for the planned return. Reaching it counts against you unless there is a reasonable reason, decided case by case, so the result is uncertain (PD-131).`,
        ),
        anniversary,
        reentry,
        ...(pr.route === 'general'
          ? [
              L(
                `就労资格或居住资格的范围由你自行确认：${switchDate} 起递交的，就労资格不含技能実習、育成就労、特定技能1号、企業内転勤与部分特定活動。特例性、临时性的特定活動（如继续就职活动、难民认定申请中）不计入 10 年，请作为不计入期间填写；按其后重新起算的日期作为确定日期，只扣除这些天数的日期待确认（PD-134）。`,
                `Check yourself that your status counts as a work or residence status: for applications from ${switchDate} work statuses exclude Technical Intern Training, Employment for Skill Development, Specified Skilled Worker (i), Intra-company Transferee and some Designated Activities. Exceptional, temporary Designated Activities (such as continued job hunting or a pending refugee claim) do not count towards the 10 years: enter them as excluded stays. Counting again after them gives the sure date; only leaving out those days is uncertain (PD-134).`,
              ),
            ]
          : []),
        ...(pr.route === 'spouse'
          ? [
              L(
                '婚姻年限从你填写的开始实际婚姻生活的日期起算；指南写的是"实体婚姻生活"，以登记日还是同居日起算没有写明（PD-135）。',
                'Married life runs from the date you entered for when married life began; the guideline says "married life in substance" and does not say whether it starts at registration or when you began living together (PD-135).',
              ),
            ]
          : []),
        projection,
      ],
      pendingDetails: [
        'PD-130',
        'PD-131',
        'PD-132',
        ...(special ? ['PD-133'] : ['PD-134']),
        ...(pr.route === 'spouse' ? ['PD-135'] : []),
        'PD-136',
        ...(assessmentTrips.length ? ['PD-635'] : []),
        ...(assessmentNeeds.some((need) => need.qualificationContinuityUnconfirmed) ? ['PD-636'] : []),
      ],
    });
  }

  // ---------- Naturalisation (Nationality Act art. 5, 7) ----------
  {
    const nat = req.naturalisation;
    const practiceYears = v.naturalisationPracticeYears.value;
    const practiceFrom = v.naturalisationPracticeFrom.value;
    /** Art. 7, second form: years since the wedding and of domicile. */
    const married = (d: IsoDate) =>
      nat.route === 'spouse' &&
      d >=
        afterYears(nat.marriedOn, v.spouseNaturalisationMarriageYears.value) &&
      d >= afterYears(stayFrom(d), v.spouseNaturalisationDomicileYears.value);
    // Art. 5(1)(ii): Japan's age (20 before 2022-04-01, MOJ Q9) and an
    // adult under the home country's law, on the application day.
    const japanAge = (d: IsoDate) =>
      d < v.naturalisationAgeFrom.value
        ? v.naturalisationAgeBefore.value
        : v.naturalisationAge.value;
    const ageOn = (d: IsoDate) =>
      Math.max(
        japanAge(d),
        nat.route === 'general' ? (nat.homeMajorityAge ?? 0) : 0,
      );
    const adultOn = (d: IsoDate) =>
      nat.route === 'general' ? afterYears(nat.dateOfBirth, ageOn(d)) : d;
    /** Adult from the 2022-04-01 age, for an application before it. */
    const adultLater =
      nat.route === 'general'
        ? afterYears(
            nat.dateOfBirth,
            Math.max(v.naturalisationAge.value, nat.homeMajorityAge ?? 0),
          )
        : sim;
    // An application before 2022-04-01 that meets the later age but not the
    // age then may have been decided after the change (PD-161).
    const youngBefore = (d: IsoDate) =>
      nat.route === 'general' &&
      d < v.naturalisationAgeFrom.value &&
      d < adultOn(d) &&
      d >= adultLater;
    /** When the later age is met, no earlier than the date it applies. */
    const laterFrom =
      adultLater > v.naturalisationAgeFrom.value
        ? adultLater
        : v.naturalisationAgeFrom.value;
    // Art. 7 applies to a spouse on the application day.
    const legal = (d: IsoDate) => {
      const stay = stayFrom(d);
      return nat.route === 'general'
        ? d >= afterYears(stay, v.naturalisationYears.value) && d >= adultOn(d)
        : d >= nat.marriedOn &&
            (d >= afterYears(stay, v.spouseNaturalisationYears.value) ||
              married(d));
    };
    const practice = (d: IsoDate) =>
      d >= afterYears(stayFrom(d), practiceYears);
    /** Years the law counts on `d`. */
    const legalYears = (d: IsoDate) =>
      nat.route === 'general'
        ? v.naturalisationYears.value
        : married(d)
          ? v.spouseNaturalisationDomicileYears.value
          : v.spouseNaturalisationYears.value;
    // The 10-year practice is certain only for general applications reviewed
    // from its start; earlier ones may still be pending then (PD-137).
    const verdict = (d: IsoDate): Verdict => {
      if (abroad(d)) return 'no';
      if (!legal(d))
        return youngBefore(d) &&
          d >= afterYears(stayFrom(d), v.naturalisationYears.value)
          ? 'maybe'
          : 'no';
      if (!practice(d))
        return nat.route === 'general' && d >= practiceFrom ? 'no' : 'maybe';
      return tripsBefore(d, practiceYears).length ? 'maybe' : 'yes';
    };
    const earliest = firstDate((d) => verdict(d) === 'yes');
    const possible = firstDate((d) => verdict(d) !== 'no');
    const status = statusOf(earliest, possible);
    const legalDate = firstDate((d) => !abroad(d) && legal(d));
    const practiceDate = firstDate(
      (d) => !abroad(d) && legal(d) && practice(d),
    );
    const stay = stayFrom(at);
    const tripNote = (d: IsoDate) => {
      const n = practice(d) ? practiceYears : legalYears(d);
      const found = tripsBefore(d, n);
      const days = daysAbroad(addYears(d, -n), addDays(d, -1));
      const projected = projectedTripCount(d, found);
      return found.length
        ? L(
            `${projected ? '按所填行程预计，' : ''}这 ${n} 年里有 ${found.length} 次出境、合计 ${days} 天；法律与官方说明都没有"引き続き"允许多少出境的标准（PD-138）。`,
            ` In the ${count(n, 'year')} before it you ${projected ? 'would have' : 'have'} ${count(found.length, 'trip')} abroad, ${days} days in all; neither the law nor official guidance says how much absence "continuous" allows (PD-138).`,
          )
        : '';
    };
    // Trips in the 10 years leave even that date a candidate (PD-138).
    const practiceLine = practiceDate
      ? tripsBefore(practiceDate, practiceYears).length
        ? L(
            `按年限计算的候选日是 ${practiceDate}，但这 ${practiceYears} 年里的出境仍待确认（PD-138）`,
            `counting years alone the candidate date is ${practiceDate}, though trips in those ${practiceYears} years remain uncertain (PD-138)`,
          )
        : L(`最早 ${practiceDate}`, `the earliest date is ${practiceDate}`)
      : L('10 年内达不到', 'you will not meet it within 10 years');
    const practiceNote = (d: IsoDate) =>
      practice(d)
        ? ''
        : nat.route === 'general'
          ? L(
              `${practiceFrom} 起法务省在帰化审查中原则要求在留 ${practiceYears} 年以上；此前递交、届时尚未审结的申请是否适用没有说明，若适用，${practiceLine}（PD-137）。`,
              ` From ${practiceFrom} the Ministry of Justice in principle requires ${practiceYears} years of stay in its review; whether this applies to applications made earlier and still pending then is not stated, and if it does, ${practiceLine} (PD-137).`,
            )
          : L(
              `${practiceFrom} 起法务省在帰化审查中原则要求在留 ${practiceYears} 年以上，是否也适用于日本人配偶者没有说明；若适用，${practiceLine}（PD-137）。`,
              ` From ${practiceFrom} the Ministry of Justice in principle requires ${practiceYears} years of stay in its review; whether this also applies to spouses of Japanese nationals is not stated, and if it does, ${practiceLine} (PD-137).`,
            );
    const main =
      status === 'MET'
        ? L(
            `${assessmentDayZh}${planned(sim) ? '预计' : '已'}满足帰化的时间条件。`,
            `You ${planned(sim) ? 'would meet' : 'meet'} the time requirements for naturalisation on ${assessmentDayEn}.`,
          ) + filingNote(sim, (x) => verdict(x) === 'yes', 'bureau')
        : status === 'FUTURE'
          ? L(
              `最早满足帰化时间条件的日期是 ${earliest}。`,
              `The earliest date that meets the time requirements for naturalisation is ${earliest}.`,
            ) + filingNote(earliest!, (x) => verdict(x) === 'yes', 'bureau')
          : status === 'UNKNOWN'
            ? L(
                `按年限计算的候选日期是 ${possible}。`,
                `Counting years alone, the candidate date is ${possible}.`,
              ) +
              (youngBefore(possible!)
                ? L(
                    `按 ${possible} 递交适用 ${japanAge(possible!)} 岁，${planned(possible!) ? '届时将' : '那时已'}满 ${v.naturalisationAge.value} 岁但未满 ${japanAge(possible!)} 岁；${v.naturalisationAgeFrom.value} 起改为 ${v.naturalisationAge.value} 岁，此前递交、之后才审结的申请按哪个年龄审没有写明（PD-161）。`,
                    ` For filing on ${possible}, the age threshold is ${japanAge(possible!)} and you ${planned(possible!) ? 'would be' : 'were'} ${v.naturalisationAge.value} or over but not yet ${japanAge(possible!)}; from ${v.naturalisationAgeFrom.value} it is ${v.naturalisationAge.value}, and which age applies to an application made before and decided after that is not stated (PD-161).`,
                  )
                : '') +
              practiceNote(possible!) +
              tripNote(possible!) +
              filingNote(possible!, (x) => verdict(x) !== 'no', 'bureau', true)
            : L(
                '按现有记录，10 年内达不到帰化的时间条件。',
                'With your record you will not meet the time requirements for naturalisation within 10 years.',
              );
    let lawOnly = '';
    if (
      nat.route === 'general' &&
      legalDate &&
      (!possible || legalDate < possible)
    ) {
      // SRC-111 art. 5(1)(i), SRC-117 Q9: the domicile must be continuous
      // and lawful. Check whether the same date still holds after a lapse.
      const ifLapsed = stayFrom(legalDate, uncertainTrips, stayFrom(legalDate));
      const timing =
        legalDate >= afterYears(ifLapsed, v.naturalisationYears.value)
          ? L(
              `按年限最早 ${legalDate}`,
              `which by years alone is from ${legalDate}`,
            )
          : L(
              '在留连续性未明，法定住所年限的最早日期待确认',
              'and the earliest date meeting the domicile requirement depends on confirmation of continuity',
            );
      lawOnly = L(
        `国籍法本身只要求住所 ${v.naturalisationYears.value} 年、年满 ${japanAge(legalDate)} 岁并达到本国法的成年年龄（按 ${ageOn(legalDate)} 岁计），${timing}；${practiceFrom} 起法务省在审查中原则要求在留 ${practiceYears} 年以上，例外个案判断（PD-137）。`,
        ` The Nationality Act itself asks only for ${v.naturalisationYears.value} years of domicile, age ${japanAge(legalDate)} and adulthood under your home country's law (taken as ${ageOn(legalDate)}), ${timing}; from ${practiceFrom} the Ministry of Justice in principle requires ${practiceYears} years of stay in its review, with exceptions decided case by case (PD-137).`,
      );
    }
    /** A period reached on the simulation date, unless trips cloud it. */
    const continuous = (ok: boolean, n: number) =>
      !ok ? false : tripsBefore(at, n).length ? undefined : true;
    const practiceCheck: PilotCheck = {
      text:
        nat.route === 'general'
          ? L(
              `按 ${practiceFrom} 起的审查运用，自 ${stay} 起原则在留满 ${practiceYears} 年`,
              `Under the review practice from ${practiceFrom}, in principle ${practiceYears} years of stay since ${stay}`,
            )
          : L(
              `若 ${practiceFrom} 起的审查运用也适用于配偶者：自 ${stay} 起在留满 ${practiceYears} 年`,
              `If the review practice from ${practiceFrom} also applies to spouses: ${practiceYears} years of stay since ${stay}`,
            ),
      met: practice(at)
        ? continuous(true, practiceYears)
        : nat.route === 'general' && at >= practiceFrom
          ? false
          : undefined,
      sources: [
        ...v.naturalisationPracticeYears.sources,
        ...v.naturalisationPracticeFrom.sources,
      ],
    };
    const checks: PilotCheck[] = [
      ...(nat.route === 'general'
        ? [
            {
              text: L(
                `自 ${stay} 起在日本连续有住所满 ${v.naturalisationYears.value} 年`,
                `${v.naturalisationYears.value} years of continuous domicile in Japan since ${stay}`,
              ),
              met: continuous(
                at >= afterYears(stay, v.naturalisationYears.value),
                v.naturalisationYears.value,
              ),
              sources: [...v.naturalisationYears.sources, ...continuitySources],
            },
            {
              text:
                L(`按 ${at} 递交：`, `Applying on ${at}: `) +
                (nat.homeMajorityAge
                  ? L(
                      `年满 ${japanAge(at)} 岁并达到本国法的成年年龄 ${nat.homeMajorityAge} 岁（${adultOn(at)} 起）`,
                      `aged ${japanAge(at)} and an adult under your home country's law at ${nat.homeMajorityAge} (from ${adultOn(at)})`,
                    )
                  : L(
                      `年满 ${japanAge(at)} 岁（${adultOn(at)} 起；你确认本国法的成年年龄不高于此）`,
                      `aged ${japanAge(at)} or over (from ${adultOn(at)}; you confirmed your home country's age of majority is no higher)`,
                    )) +
                (at < v.naturalisationAgeFrom.value
                  ? L(
                      `；${v.naturalisationAgeFrom.value} 起递交为 ${v.naturalisationAge.value} 岁（满足自 ${laterFrom} 起）`,
                      `; applying from ${v.naturalisationAgeFrom.value} the age is ${v.naturalisationAge.value} (met from ${laterFrom})`,
                    )
                  : ''),
              met:
                at >= adultOn(at) ? true : youngBefore(at) ? undefined : false,
              sources: [
                ...v.naturalisationAge.sources,
                ...v.naturalisationAgeFrom.sources,
              ],
            },
          ]
        : [
            {
              text: L(
                `国籍法第 7 条：递交时是日本国民的配偶者（${nat.marriedOn} 登记结婚），且自 ${stay} 起在日本连续有住所或居所满 ${v.spouseNaturalisationYears.value} 年，或结婚满 ${v.spouseNaturalisationMarriageYears.value} 年且连续有住所满 ${v.spouseNaturalisationDomicileYears.value} 年`,
                `Nationality Act art. 7: a spouse of a Japanese national when applying (married on ${nat.marriedOn}), with ${v.spouseNaturalisationYears.value} years of continuous domicile or residence in Japan since ${stay}, or ${v.spouseNaturalisationMarriageYears.value} years married with ${v.spouseNaturalisationDomicileYears.value} year of continuous domicile`,
              ),
              met: continuous(legal(at), legalYears(at)),
              sources: v.spouseNaturalisationYears.sources,
            },
          ]),
      practiceCheck,
      ...inJapan([
        {
          srcId: 'SRC-117',
          locator: 'Q10',
          url: 'https://www.moj.go.jp/MINJI/minji78.html#a10',
        },
      ]),
    ];

    pathways.push({
      id: 'JP-NATURALISATION',
      title: L('帰化（入籍）', 'Naturalisation (帰化)'),
      status,
      earliestDate: status === 'UNKNOWN' ? undefined : earliest,
      summary: main + lawOnly + lapseNotes.join('') + forecast,
      checks,
      notChecked: [
        L(
          '素行、生计、放弃原国籍（重国籍防止）、宪法遵守（国籍法第5条第1項第3–6号），日语能力与"融入日本社会"的其他事项，以及 2026-04 起延长的纳税与社保缴纳审查期间',
          'Conduct, livelihood, giving up your current nationality, respect for the Constitution (art. 5(1)(iii)–(vi)), Japanese language and the other parts of "integration into Japanese society", and the longer review of tax and social insurance payments from 2026-04',
        ),
        L(
          '第 6、8 条的其他简易情形（如在日本出生、日本国民之子）',
          'The other simplified cases in art. 6 and 8 (such as being born in Japan or a child of a Japanese national)',
        ),
      ],
      assumptions: [
        L(
          '住所与在留都从你填写的本次在留开始日起算，不区分住所与居所；住所须合法，即一直持有在留资格（PD-139）。',
          'Domicile and stay both run from the start of your current stay as entered, without telling domicile from residence; domicile must be lawful, that is on a valid status throughout (PD-139).',
        ),
        L(
          `${practiceFrom} 起的审查运用原则要求在留 ${practiceYears} 年：一般帰化在这天起递交的按 ${practiceYears} 年计；此前递交的、以及日本人配偶者是否适用没有说明，只满足国籍法的日期待确认（PD-137）。`,
          `The review practice from ${practiceFrom} in principle requires ${practiceYears} years of stay: general applications made from that day are counted with ${practiceYears} years; whether it applies to earlier applications or to spouses of Japanese nationals is not stated, so a date meeting only the Nationality Act is uncertain (PD-137).`,
        ),
        L(
          `法律与官方说明都没有出境天数标准：前 ${practiceYears} 年内有出境的，连续在留与住所都待确认（PD-138）。`,
          `There is no limit on absences in the law or official guidance: trips in the past ${practiceYears} years leave both the unbroken stay and domicile uncertain (PD-138).`,
        ),
        anniversary,
        reentry,
        projection,
      ],
      pendingDetails: [
        'PD-130',
        'PD-136',
        'PD-137',
        'PD-138',
        'PD-139',
        ...(youngBefore(at) || (possible && youngBefore(possible))
          ? ['PD-161']
          : []),
      ],
    });
  }

  return { policyAsOf: jp.asOf, pathways };
}
