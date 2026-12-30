import {
  clearJapanPrFilingEvidence,
  clearJapanTalentMaintenance,
  isJapanReturnComparison,
  japanCovidReentryApplies,
  japanCovidReentryEvidence,
  japanCovidReentryNeedsSpecialStatus,
  japanCovidReentryReadsDates,
  japanCovidLandingWithheld,
  japanCovidVisaLandingOn,
  japanHasCovidPrRoute,
  japanTripAnswerFields,
  japanTripConflicts,
  japanTripDeparture,
  japanTripDepartureConflict,
  japanTripOccurrences,
  japanFamilyStayInstitution,
  japanFamilyStayInstitutionCriteriaBinding,
  japanFamilyStayInstitutionEvidence,
  japanFamilyStayJointCourseDecision,
  japanFamilyStayJoining,
  japanFamilyStayNeedsInstitutionReconfirmation,
  japanFamilyStayOldIntern,
  japanFamilyStayPendingEvidence,
  japanFamilyStaySelected,
  japanFamilyStaySponsorFields,
  japanFamilyStaySponsorOn,
  japanFamilyStayStudentCriteria,
  japanFamilyStayStudentCriteriaDate,
  japanFamilyStayValidDecision,
  japanOrdinaryFiling,
  japanRevocationAnswerKeys,
  japanRevocationEvidenceKeys,
  japanRevocationExclusion,
  japanTalentHistoricalDate,
  nextCounterFilingDay,
  japanTripReturnOn,
  jpStayLimit,
  sameJapanTrip,
  shareJapanTripAnswers,
  type JpFullRequest,
  type JpFullNaturalisationRoute,
  type JpFullPrRoute,
  type JpFullReentryRequest,
  type JpPrCommonEvidence,
  type JpNaturalisationEvidence,
} from '@uk-immigration/engine/japan';
import { readJapanAnswers } from './japan-stored-answers';
import type { TranslationKey } from '../i18n';
import type { CountryDraft, DraftReadMode } from './country-module';
import { enteredDate, validDate } from './dates';
import type { Restored } from './machine';
import {
  basicFields,
  familyStayFields,
  tripList,
  prRouteFields,
  natRouteFields,
  travelRouteFields,
  prStatusSections,
  prFilingSections,
  natSections,
  hiddenJapanPrAnswer,
  type JapanField,
} from './japan-fields';

interface JapanReturnRecord {
  // A return entered as a past fact in the questionnaire, independent of what-if dates.
  recordedReturnOn?: string;
}

// A scope locks a draft to permanent residence or naturalisation routes (the
// pathway id prefixes); the user still chooses routes within it.
export const japanScopes = ['jp.pr', 'jp.nat'] as const;
export type JapanScope = (typeof japanScopes)[number];

// Scopes in their fixed order, or undefined if any is unknown or repeated.
export function japanScopeList(value: unknown) {
  if (!Array.isArray(value)) return undefined;
  const scope = japanScopes.filter((id) => value.includes(id));
  return scope.length === value.length ? scope : undefined;
}

export interface JapanDraft
  extends CountryDraft, Omit<JpFullRequest, 'locale'> {
  /** The machine's scope; web drafts never have one. */
  scope?: JapanScope[];
  answerFormat?: 'explicit';
  hypotheticalFiling?: true;
  trips: (JpFullRequest['trips'][number] & JapanReturnRecord)[];
  permanentResidence: { routes: JpFullPrRoute[]; evidence: JpPrCommonEvidence };
  naturalisation: {
    routes: JpFullNaturalisationRoute[];
    evidence: JpNaturalisationEvidence;
  };
  reentry: (JpFullReentryRequest &
    JapanReturnRecord & {
      // Null records an explicit "to confirm"; older drafts can omit the question.
      alreadyDeparted?: boolean | null;
      declarationForDepartureOn?: string;
    })[];
}

// `today` is the device's date: the new draft's simulation date.
export function createJapanDraft(
  today: string,
  scope?: readonly JapanScope[],
): JapanDraft {
  const scopes = scope && japanScopeList(scope);
  if (scope && !scopes?.length) throw new Error('Invalid Japan scope');
  return {
    version: 1,
    answerFormat: 'explicit',
    step: 0,
    completed: false,
    simulationDate: today,
    stayStart: '',
    trips: [],
    permanentResidence: { routes: [], evidence: {} },
    naturalisation: { routes: [], evidence: {} },
    reentry: [],
    ...(scopes && { scope: scopes }),
  };
}

type Dates = Pick<JapanDraft, 'simulationDate' | 'applicationDate'>;
type Ordinary = Extract<JpFullReentryRequest, { route: 'ordinary' }>;
export const requestedDay = (draft: Dates) =>
  draft.applicationDate ?? draft.simulationDate;

export function changedJapanAnswer(previous: unknown, next: unknown) {
  return previous !== undefined && previous !== '' && previous !== next;
}

export function ordinaryFilingDays(draft: Dates, route: Ordinary) {
  const requested = requestedDay(draft);
  if (!validDate(requested)) return undefined;
  return japanOrdinaryFiling(route, draft.simulationDate, requested);
}

export function residenceFilingDay(draft: Dates) {
  const requested = requestedDay(draft);
  return enteredDate(requested)
    ? nextCounterFilingDay(requested).date
    : undefined;
}

// Legacy shares contain bare booleans for the originally requested date.
export function ordinaryAnswersForDate(
  draft: Dates,
  route: Ordinary,
  previous = draft,
  original = route,
): Ordinary {
  const days = ordinaryFilingDays(draft, route);
  const recorded = ordinaryFilingDays(previous, original);
  if (route.lawfulStatus !== undefined) {
    if (
      changedJapanAnswer(
        original.lawfulStatusOn ?? recorded?.statusEvidenceOn,
        days?.statusDate,
      )
    )
      route = { ...route, lawfulStatus: undefined, lawfulStatusOn: undefined };
    else if (days && days.statusEvidenceOn !== days.statusDate)
      route = { ...route, lawfulStatusOn: days.statusDate };
  }
  if (
    route.inJapanWhenApplying !== undefined ||
    route.excludedStatusOrDetention !== undefined
  ) {
    if (
      changedJapanAnswer(
        original.filingEvidenceOn ?? recorded?.filingEvidenceOn,
        days?.date,
      )
    )
      route = {
        ...route,
        inJapanWhenApplying: undefined,
        excludedStatusOrDetention: undefined,
        filingEvidenceOn: undefined,
      };
    else if (days && days.filingEvidenceOn !== days.date)
      route = { ...route, filingEvidenceOn: days.date };
  }
  return route;
}

function hasUndatedRevocationAnswers(e: JpPrCommonEvidence) {
  return japanRevocationEvidenceKeys.some(
    (key) =>
      e[key] !== undefined && e.revocationEvidenceOn?.[key] === undefined,
  );
}

export function datedJapanAnswers(
  draft: JapanDraft,
  previous = draft,
): JapanDraft {
  const family = draft.familyStay;
  if (
    draft !== previous &&
    family?.studentInstitution !== undefined &&
    family.studentInstitutionCriteriaOn === undefined &&
    family.studentInstitution === previous.familyStay?.studentInstitution
  ) {
    const jointCourseDecision = japanFamilyStayJointCourseDecision(draft);
    // A legacy joint COE answer was confirmed under the filing-date criteria.
    const leavingJointCourseDecision =
      japanFamilyStayJointCourseDecision(previous) &&
      !jointCourseDecision &&
      japanFamilyStayNeedsInstitutionReconfirmation(previous);
    const date = leavingJointCourseDecision
      ? previous.applicationDate
      : (japanFamilyStayStudentCriteria(draft) !==
            japanFamilyStayStudentCriteria(previous) ||
            japanFamilyStayNeedsInstitutionReconfirmation(draft)) &&
          japanFamilyStayInstitution(previous) === family.studentInstitution
        ? (japanFamilyStayInstitutionCriteriaBinding(
            previous,
            family.studentInstitution,
          ) ??
          (jointCourseDecision
            ? japanFamilyStayStudentCriteriaDate(previous)
            : undefined))
        : undefined;
    if (date && validDate(date))
      draft = {
        ...draft,
        familyStay: { ...family, studentInstitutionCriteriaOn: date },
      };
  }
  const prEvidence = draft.permanentResidence.evidence;
  if (
    draft.simulationDate !== previous.simulationDate &&
    validDate(previous.simulationDate) &&
    prEvidence.revocationLegacySimulationDate === undefined &&
    hasUndatedRevocationAnswers(prEvidence)
  )
    draft = {
      ...draft,
      permanentResidence: {
        ...draft.permanentResidence,
        evidence: {
          ...prEvidence,
          revocationLegacySimulationDate: previous.simulationDate,
        },
      },
    };
  const reentry = draft.reentry.map((route) => {
    // Older comparisons sometimes kept only the independently recorded return.
    if (
      route.recordedReturnOn &&
      validDate(route.recordedReturnOn) &&
      route.recordedReturnOn !== route.returnOn &&
      !isJapanReturnComparison(route)
    )
      route = { ...route, comparisonHistoryReturnOn: route.recordedReturnOn };
    if (route.route !== 'ordinary') return route;
    if (changedJapanAnswer(requestedDay(previous), requestedDay(draft)))
      route = { ...route, onlineConcurrentEligibleApplication: undefined };
    return ordinaryAnswersForDate(draft, route, previous);
  });
  if (reentry.some((route, i) => route !== draft.reentry[i]))
    draft = { ...draft, reentry };
  if (!hasJapanResidenceRoute(draft)) return draft;
  const day = residenceFilingDay(draft);
  if (
    !changedJapanAnswer(
      previous.residenceEvidenceOn ?? requestedDay(previous),
      day,
    )
  ) {
    return day !== (draft.residenceEvidenceOn ?? requestedDay(draft))
      ? { ...draft, residenceEvidenceOn: day }
      : draft;
  }
  const pr = draft.permanentResidence;
  const nat = draft.naturalisation;
  return {
    ...draft,
    residenceEvidenceOn: day,
    permanentResidence: {
      ...pr,
      routes: pr.routes.map((route) => {
        const next = clearJapanTalentMaintenance(route);
        if (
          (next.route === 'hsp70' ||
            next.route === 'hsp80' ||
            next.route === 'j-skip') &&
          changedJapanAnswer(requestedDay(previous), requestedDay(draft))
        ) {
          const past = day && japanTalentHistoricalDate(next.route, day);
          return {
            ...next,
            current: changedJapanAnswer(next.current?.on, day)
              ? undefined
              : next.current,
            historical: changedJapanAnswer(next.historical?.on, past)
              ? undefined
              : next.historical,
          };
        }
        return next;
      }),
      evidence: clearJapanPrFilingEvidence(pr.evidence),
    },
    naturalisation: {
      ...nat,
      routes: nat.routes.map((route) =>
        route.route === 'spouse'
          ? { ...route, stillJapaneseSpouse: undefined }
          : route,
      ),
      evidence: {
        ...nat.evidence,
        inJapan: undefined,
        lawfulDomicile: undefined,
      },
    },
  };
}

export function withJapanFilingDate(
  draft: JapanDraft,
  applicationDate: string | undefined,
  simulationDate: string,
  today: string,
): JapanDraft {
  return datedJapanAnswers(
    clearUnconfirmedJapanDeclaration(
      {
        ...draft,
        simulationDate,
        applicationDate,
        hypotheticalFiling:
          applicationDate === draft.applicationDate
            ? draft.hypotheticalFiling
            : undefined,
      },
      today,
    ),
    draft,
  );
}

export function hasJapanResidenceRoute(draft: JapanDraft): boolean {
  return !!(
    draft.permanentResidence.routes.length || draft.naturalisation.routes.length
  );
}

export function japanAssessmentItineraries(draft: JapanDraft, today: string) {
  const deemed = draft.reentry.find((route) => route.route === 'deemed');
  return japanTripOccurrences(
    draft,
    deemed?.departureOn
      ? {
          route: deemed,
          departed: japanDepartureStatus(draft, deemed, today).departed,
        }
      : undefined,
  );
}

// Trips the concession group covers once a permanent residence route reads it.
function japanCovidHistoryTrips(draft: JapanDraft, today: string) {
  const { trips, reentry } = japanAssessmentItineraries(
    clearUnconfirmedJapanDeclaration(draft, today),
    today,
  );
  return trips.map((trip) => {
    const matches = reentry.filter((route) => sameJapanTrip(trip, route));
    const resolved = {
      ...trip,
      departure: japanTripDepartureConflict(trip, matches)
        ? undefined
        : japanTripDeparture(trip, matches),
    };
    if (!japanCovidReentryApplies(resolved, draft.simulationDate))
      return undefined;
    // As in the assessment, only agreeing answers for the trip infer a landing.
    return {
      trip: resolved,
      infersLanding: () => !japanTripConflicts(draft, trip, matches).length,
    };
  });
}

export function japanCovidHistoryRows(
  draft: JapanDraft,
  today: string,
): boolean[] {
  return japanHasCovidPrRoute(draft)
    ? japanCovidHistoryTrips(draft, today).map(Boolean)
    : [];
}

// SRC-805 p1: once no permanent residence route reads the concession, a
// confirmed visa landing stays on the trip as its explicit landing date.
function withJapanCovidLanding(draft: JapanDraft, today: string): JapanDraft {
  if (draft.tripsForReentryOnly || japanHasCovidPrRoute(draft)) return draft;
  const landings = japanCovidHistoryTrips(draft, today).map((covered) =>
    covered?.infersLanding()
      ? japanCovidVisaLandingOn(covered.trip, draft.simulationDate)
      : undefined,
  );
  if (!landings.some(Boolean)) return draft;
  return {
    ...draft,
    trips: draft.trips.map((trip, i) =>
      landings[i] ? { ...trip, newLandingOn: landings[i] } : trip,
    ),
  };
}

// Once no residence route keeps the trip history in the assessment, a route
// for the same trip takes the history's own shared answers where it has none,
// so its assessment stays the same. Disagreeing records share nothing.
function withJapanTripAnswersOnRoutes(
  draft: JapanDraft,
  today: string,
): JapanDraft {
  if (hasJapanResidenceRoute(draft)) return draft;
  const { trips, reentry } = japanAssessmentItineraries(
    clearUnconfirmedJapanDeclaration(draft, today),
    today,
  );
  const routes = draft.reentry.map((route) => {
    const i = draft.trips.findIndex((trip) => sameJapanTrip(trip, route));
    if (i < 0) return route;
    const matches = reentry.filter((other) => sameJapanTrip(trips[i], other));
    if (japanTripConflicts(draft, trips[i], matches).length) return route;
    let next = route;
    for (const [historyKey, travelKey] of japanTripAnswerFields) {
      const answer = draft.trips[i][historyKey];
      if (answer == null || route[travelKey] != null) continue;
      // As in the assessment, a compared return does not take the landing the
      // concession infers from the trip's own return, read with the answers
      // its routes share. The trip's own dates show the return, as when the
      // answers are shared: without a residence route the routes alone may
      // no longer confirm the departure.
      if (
        historyKey === 'newLandingOn' &&
        japanCovidLandingWithheld(
          { ...trips[i], occurrence: undefined },
          matches,
          route,
          answer,
          draft.simulationDate,
        )
      )
        continue;
      next = { ...next, [travelKey]: answer };
    }
    return next;
  });
  return routes.some((route, i) => route !== draft.reentry[i])
    ? { ...draft, reentry: routes }
    : draft;
}

// After a route is removed, the remaining routes keep what they read before:
// the concession landing and, without a residence route, the history answers.
export function keepJapanRemovedAnswers(
  draft: JapanDraft,
  today: string,
): JapanDraft {
  // The records are compared as of the simulation date, so none is filled
  // until it is a valid date.
  if (!validDate(draft.simulationDate)) return draft;
  return withJapanTripAnswersOnRoutes(
    withJapanCovidLanding(draft, today),
    today,
  );
}

// While no permanent residence route reads the concession, a landing date the
// user clears or changes replaces the hidden answer, so it is not filled again.
export function withoutHiddenJapanCovidAnswer(
  draft: JapanDraft,
  trip: JapanDraft['trips'][number],
) {
  if (!trip.covidReentry || japanHasCovidPrRoute(draft)) return trip;
  const next = { ...trip };
  delete next.covidReentry;
  return next;
}

function hasRecordedJapanReturn(
  draft: JapanDraft,
  route: JapanDraft['reentry'][number],
  asOf: string,
) {
  const duringTrip = (on?: string) =>
    !!on &&
    validDate(on) &&
    !!route.departureOn &&
    route.departureOn <= on &&
    on <= asOf;
  const hasReturnFact = (
    record: JapanReturnRecord & { newLandingOn?: string },
  ) => duringTrip(record.newLandingOn) || duringTrip(record.recordedReturnOn);
  if (hasReturnFact(route)) return true;
  if (
    hasJapanResidenceRoute(draft) &&
    draft.trips.some(
      (trip) => sameJapanTrip(trip, route) && hasReturnFact(trip),
    )
  )
    return true;
  return draft.reentry.some(
    (other) =>
      sameJapanTrip(
        { departed: other.departureOn, returned: japanTripReturnOn(other) },
        route,
      ) && hasReturnFact(other),
  );
}

// `today` is the device's date: a departure not yet due by then is a plan.
export function japanDepartureStatus(
  draft: JapanDraft,
  route: JapanDraft['reentry'][number],
  today: string,
) {
  const { departureOn, alreadyDeparted } = route;
  const asOf = draft.simulationDate < today ? draft.simulationDate : today;
  const due = !!departureOn && departureOn <= asOf;
  const legacyDateOnly =
    draft.answerFormat === undefined && alreadyDeparted === undefined;
  const actualDeclaration =
    due &&
    !legacyDateOnly &&
    alreadyDeparted !== false &&
    route.route === 'deemed' &&
    typeof route.declaredIntentAtDeparture === 'boolean' &&
    route.declarationForDepartureOn === departureOn;
  const recordedReturn = due && hasRecordedJapanReturn(draft, route, asOf);
  const departed =
    due &&
    (alreadyDeparted ??
      (actualDeclaration ||
        (legacyDateOnly && departureOn < asOf) ||
        recordedReturn));
  const pending = due && !legacyDateOnly && !departed && departureOn < today;
  return {
    date: departureOn,
    departed,
    conflictingReturn: alreadyDeparted === false && recordedReturn,
    actualDeclaration,
    askIfDeparted: due && (departureOn === asOf || !legacyDateOnly),
    hint: departed
      ? 'jp.result.confirmDeparture'
      : pending
        ? 'jp.result.unconfirmedDeparture'
        : 'jp.result.plannedDeparture',
  } as const;
}

// A date-tagged answer from an older draft could still describe a planned departure.
export function clearUnconfirmedJapanDeclaration(
  draft: JapanDraft,
  today: string,
): JapanDraft {
  const deemed = Array.isArray(draft.reentry)
    ? draft.reentry.find((route) => route?.route === 'deemed')
    : undefined;
  if (
    deemed?.declaredIntentAtDeparture === undefined ||
    japanDepartureStatus(draft, deemed, today).actualDeclaration
  )
    return draft;
  return {
    ...draft,
    reentry: draft.reentry.map((route) =>
      route === deemed
        ? {
            ...deemed,
            declaredIntentAtDeparture: undefined,
            declarationForDepartureOn: undefined,
          }
        : route,
    ),
  };
}

const titles = [
  'jp.form.step0',
  'jp.form.step1',
  'jp.form.step2',
  'jp.form.step3',
  'jp.form.step4',
  'jp.form.step5',
  'jp.form.step6',
] as const;
// A scoped draft shows only the steps of its scope.
const scopedSteps: Record<JapanScope, number[]> = {
  'jp.pr': [0, 1, 2, 3, 4],
  'jp.nat': [0, 1, 5],
};

// A scoped draft as its scope reads it: routes and answers outside the scope
// (the other side, re-entry and family stay) are left out. A draft without
// any is returned as it is.
export function scopedJapanDraft(draft: JapanDraft): JapanDraft {
  const { scope } = draft;
  if (!scope) return draft;
  const outside = (key: 'permanentResidence' | 'naturalisation') =>
    !scope.includes(key === 'permanentResidence' ? 'jp.pr' : 'jp.nat') &&
    (draft[key].routes.length > 0 ||
      Object.keys(draft[key].evidence).length > 0);
  const pr = outside('permanentResidence');
  const nat = outside('naturalisation');
  if (!pr && !nat && !draft.reentry.length && draft.familyStay === undefined)
    return draft;
  const next: JapanDraft = { ...draft, reentry: [] };
  delete next.familyStay;
  if (pr) next.permanentResidence = { routes: [], evidence: {} };
  if (nat) next.naturalisation = { routes: [], evidence: {} };
  return next;
}

export function japanSteps(draft: JapanDraft) {
  return titles.flatMap((title, step) => {
    const enabled =
      step === 0 ||
      (step === 1
        ? hasJapanResidenceRoute(draft)
        : step <= 4
          ? draft.permanentResidence.routes.length
          : step === 5
            ? draft.naturalisation.routes.length
            : draft.reentry.length);
    const scoped =
      !draft.scope ||
      draft.scope.some((scope) => scopedSteps[scope].includes(step));
    return enabled && scoped ? [{ step, title }] : [];
  });
}

function activeJapanPrEvidence({
  revocationEvidenceOn,
  revocationLegacySimulationDate,
  ...answers
}: JpPrCommonEvidence): JpPrCommonEvidence {
  const evidence: JpPrCommonEvidence = answers;
  const dates = { ...revocationEvidenceOn };
  for (const key of japanRevocationAnswerKeys) {
    if (!hiddenJapanPrAnswer(key, evidence)) continue;
    delete evidence[key];
    delete dates[key];
  }
  if (
    evidence.criminalHistory === undefined ||
    japanRevocationExclusion(evidence)
  )
    delete dates.criminalHistory;
  if (Object.keys(dates).length) evidence.revocationEvidenceOn = dates;
  if (
    revocationLegacySimulationDate !== undefined &&
    !japanRevocationExclusion(evidence) &&
    hasUndatedRevocationAnswers(evidence)
  )
    evidence.revocationLegacySimulationDate = revocationLegacySimulationDate;
  return evidence;
}

// Keep dated family stay answers here so a local comparison can change dates back.
export function activeJapanAnswers(draft: JapanDraft): JapanDraft {
  draft = datedJapanAnswers(draft);
  if (draft.familyStay && !japanFamilyStaySelected(draft)) {
    draft = { ...draft };
    delete draft.familyStay;
  }
  const visible = japanSteps(draft).map(({ step }) => step);
  const history = visible.includes(1);
  const trips = history ? draft.trips : [];
  const deemed = draft.reentry.find((route) => route.route === 'deemed');
  return {
    ...draft,
    stayStart: history ? draft.stayStart : '',
    trips: trips.map((trip) => {
      if (
        trip.reentryStayExpiry === undefined ||
        (deemed && sameJapanTrip(trip, deemed))
      )
        return trip;
      const active = { ...trip };
      delete active.reentryStayExpiry;
      return active;
    }),
    permanentResidence: visible.includes(2)
      ? {
          ...draft.permanentResidence,
          evidence: activeJapanPrEvidence(draft.permanentResidence.evidence),
        }
      : { routes: [], evidence: {} },
    naturalisation: visible.includes(5)
      ? draft.naturalisation
      : { routes: [], evidence: {} },
    reentry: draft.reentry.map((route) => {
      if (trips.some((trip) => sameJapanTrip(trip, route))) return route;
      const active = { ...route };
      // The original return distinguishes trips leaving on the same day even
      // when a hypothetical return now coincides with a different record.
      const anotherRecordOnDeparture =
        route.departureOn &&
        (trips.some((trip) => trip.departed === route.departureOn) ||
          draft.reentry.some(
            (other) =>
              other !== route && other.departureOn === route.departureOn,
          ));
      if (!anotherRecordOnDeparture && route.departureOn) {
        // The departure date stands on its own. Keep the return hypothetical
        // even when no other record needs its original date for matching.
        if (route.returnOn && isJapanReturnComparison(route))
          active.hypotheticalReturn = true;
        delete active.comparisonHistoryReturnOn;
      }
      if (active.route === 'deemed') delete active.historyStayExpiry;
      return active;
    }),
  };
}

// A share keeps the dated answers or has no route reading the concession, so
// only the assessment needs the device's date.
export function japanCovidTrips(
  draft: JapanDraft,
  scope: 'share',
): JapanDraft['trips'];
export function japanCovidTrips(
  draft: JapanDraft,
  scope: 'assessment',
  today: string,
): JapanDraft['trips'];
export function japanCovidTrips(
  draft: JapanDraft,
  scope: 'assessment' | 'share',
  today?: string,
) {
  if (!draft.trips.some((trip) => trip.covidReentry)) return draft.trips;
  const keepDatedAnswers = scope === 'share' && japanHasCovidPrRoute(draft);
  const visible =
    keepDatedAnswers || scope === 'share'
      ? []
      : japanCovidHistoryRows(draft, today!);
  // The assessment reads each trip with the answers its routes share.
  const shared = shareJapanTripAnswers(
    draft.trips,
    draft.reentry,
    draft.simulationDate,
  ).trips;
  return draft.trips.map((trip, i) => {
    if (!trip.covidReentry) return trip;
    // A hidden answer stays local, except where it keeps the landing it
    // inferred from a compared return in the assessment and in links.
    const matches = draft.reentry.filter((route) => sameJapanTrip(trip, route));
    // Disagreeing landings are not shared, so none is kept back from a route.
    const landing = matches.every(
      (route) =>
        route.newLandingOn == null ||
        route.newLandingOn === shared[i].newLandingOn,
    )
      ? shared[i].newLandingOn
      : undefined;
    // As when the answers are shared, a route that records the landing
    // itself is not kept from it.
    const withheld = matches.some(
      (route) =>
        route.newLandingOn !== landing &&
        japanCovidLandingWithheld(
          shared[i],
          matches,
          route,
          landing,
          draft.simulationDate,
        ),
    );
    const evidence = keepDatedAnswers
      ? trip.covidReentry
      : visible[i] || withheld
        ? japanCovidReentryEvidence(trip)
        : undefined;
    const result = { ...trip };
    if (
      !evidence ||
      (!evidence.visaReturn &&
        !evidence.permitExpiredOn &&
        !evidence.visaAppliedOn)
    )
      delete result.covidReentry;
    else if (!japanCovidReentryReadsDates(evidence.visaReturn)) {
      const { forDepartureOn, forReturnOn, visaReturn } = evidence;
      result.covidReentry = { forDepartureOn, forReturnOn, visaReturn };
    }
    if (
      trip.departure === 'permit' &&
      !draft.reentry.some((route) => sameJapanTrip(trip, route))
    ) {
      // Status at departure may be needed again when the bound return is restored.
      const original =
        keepDatedAnswers && evidence?.forDepartureOn === trip.departed
          ? {
              ...trip,
              returned: evidence.forReturnOn,
              reentryPermit:
                evidence.forReturnOn === trip.returned
                  ? trip.reentryPermit
                  : undefined,
            }
          : undefined;
      const needsStatus = original
        ? japanCovidReentryApplies(original, original.returned) &&
          japanCovidReentryNeedsSpecialStatus(original)
        : visible[i] && japanCovidReentryNeedsSpecialStatus(trip);
      if (!needsStatus) delete result.specialPermanentResident;
    }
    return result;
  });
}

export function shareJapanAnswers(draft: JapanDraft): JapanDraft {
  const active = activeJapanAnswers(draft);
  active.trips = japanCovidTrips(active, 'share');
  const evidence = active.familyStay;
  const fields = japanFamilyStaySponsorFields(active);
  if (!evidence || !fields) return active;
  const sponsorStatus = japanFamilyStaySponsorOn(active);
  const pendingEvidence = japanFamilyStayPendingEvidence(active);
  const decisionOn = japanFamilyStayValidDecision(active);
  const oldInternChange = japanFamilyStayOldIntern(active);
  const course = japanFamilyStayInstitutionEvidence(active);
  // A versioned confirmation can be reused if the disposition date changes back.
  const studentInstitution =
    course?.studentInstitutionCriteriaOn !== undefined
      ? course.studentInstitution
      : japanFamilyStayInstitution(active);
  const joiningFromAbroad = japanFamilyStayJoining(active);
  return {
    ...active,
    familyStay: {
      selected: true,
      ...(evidence.simultaneousCoe !== undefined && {
        simultaneousCoe: evidence.simultaneousCoe,
      }),
      ...(sponsorStatus !== undefined && {
        [fields.status]: sponsorStatus,
        [fields.on]: evidence[fields.on],
      }),
      ...pendingEvidence,
      ...(decisionOn !== undefined && {
        decisionOn,
        decisionForFilingOn: evidence.decisionForFilingOn,
      }),
      ...(oldInternChange !== undefined && {
        oldInternChange,
        oldInternForFilingOn: evidence.oldInternForFilingOn,
      }),
      ...(studentInstitution !== undefined && {
        studentInstitution,
        studentInstitutionOn: evidence.studentInstitutionOn,
        studentInstitutionForIntended: evidence.studentInstitutionForIntended,
        studentInstitutionCriteriaOn: evidence.studentInstitutionCriteriaOn,
      }),
      ...(joiningFromAbroad !== undefined && {
        joiningFromAbroad,
        joiningForFilingOn: evidence.joiningForFilingOn,
      }),
    },
  };
}

type Errors = Record<string, TranslationKey>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

// The same field definitions describe safe persisted values and the questions shown to users.
// An unfinished draft can contain blank required fields, including a row just added.
function checkFields(
  fields: JapanField[],
  record: object,
  prefix: string,
  required: boolean,
  errors: Errors,
  simulationDate?: string,
) {
  const answers = record as Record<string, unknown>;
  for (const field of fields) {
    const id = `${prefix}-${field.name}`;
    const value = answers[field.name];
    if (
      value === undefined ||
      (value === '' &&
        field.required &&
        (field.type === 'date' || field.type === 'status-date'))
    ) {
      if (required && field.required) errors[id] = 'jp.form.required';
      continue;
    }
    switch (field.type) {
      case 'list':
        if (!Array.isArray(value)) {
          errors[id] = 'jp.form.required';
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
              simulationDate,
            );
          else errors[id] = 'jp.form.required';
        });
        break;
      case 'group':
        if (isRecord(value)) {
          if (
            field.name === 'covidReentry' &&
            [value.forDepartureOn, value.forReturnOn].some(
              (date) => typeof date !== 'string' || !validDate(date),
            )
          )
            errors[id] = 'jp.error.date';
          checkFields(
            field.fields,
            value,
            id,
            required,
            errors,
            simulationDate,
          );
        } else errors[id] = 'jp.form.required';
        break;
      case 'choice':
        if (!field.options.some((option) => value === option))
          errors[id] = 'jp.form.required';
        break;
      case 'boolean':
        if (field.name === 'alreadyDeparted' && value === null) break;
        if (typeof value !== 'boolean') errors[id] = 'jp.form.required';
        break;
      case 'notice':
      case 'status-date':
      case 'date':
        // Shared comparisons can store a pending trip decision as null.
        if (
          id.startsWith('jp-trips-') &&
          field.name === 'renewalDecisionOn' &&
          value === null
        )
          break;
        if (field.type === 'notice' && value === null) break;
        if (field.type === 'status-date' && value === 'none') break;
        if (typeof value !== 'string' || !validDate(value))
          errors[id] = 'jp.error.date';
        else if (
          simulationDate &&
          value > simulationDate &&
          (field.actualDate === true ||
            (field.actualDate && answers[field.actualDate] === true))
        )
          errors[id] = 'jp.error.futureFact';
        break;
      case 'period':
      case 'number':
      case 'integer':
        if (field.type === 'period' && value === 'indefinite') break;
        if (
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          (required && value < 0)
        )
          errors[id] = 'jp.form.numberError';
        else if (
          required &&
          field.type !== 'number' &&
          !Number.isSafeInteger(value)
        )
          errors[id] = 'jp.form.integerError';
        break;
    }
  }
}

function checkTripRenewals(draft: JapanDraft, step: number, errors: Errors) {
  const records = [
    ...draft.trips.map((trip, index) => ({
      departed: trip.departed,
      returned: trip.returned,
      pending: trip.renewalPending,
      decision: trip.renewalDecisionOn,
      pendingField: `jp-trips-${index}-renewalPending`,
      decisionField: `jp-trips-${index}-renewalDecisionOn`,
      step: 1,
    })),
    ...draft.reentry.map((route) => ({
      departed: route.departureOn,
      returned: japanTripReturnOn(route),
      pending: route.timelyRenewalPending,
      decision: route.renewalDecisionOn,
      pendingField: `jp-travel-${route.route}-timelyRenewalPending`,
      decisionField: `jp-travel-${route.route}-renewalDecisionOn`,
      step: 6,
    })),
  ];
  // Check the entered answers themselves, even when conflicting copies cannot be shared.
  for (const decided of records) {
    if (
      !decided.decision ||
      !validDate(decided.decision) ||
      !decided.departed ||
      !validDate(decided.departed) ||
      decided.decision >= decided.departed
    )
      continue;
    for (const pending of records) {
      if (pending.pending !== true) continue;
      if (
        decided !== pending &&
        (!decided.returned ||
          !validDate(decided.returned) ||
          pending.departed !== decided.departed ||
          pending.returned !== decided.returned)
      )
        continue;
      if (decided.step === step)
        errors[decided.decisionField] ??= 'jp.error.renewalBeforeDeparture';
      if (pending.step === step)
        errors[pending.pendingField] ??= 'jp.error.renewalBeforeDeparture';
    }
  }
}

function checkStep(
  stored: JapanDraft,
  step: number,
  submitting: boolean,
  today: string,
  checkActualDates = submitting,
) {
  const errors: Errors = {};
  const draft = checkActualDates ? activeJapanAnswers(stored) : stored;
  const { permanentResidence: pr, naturalisation: nat } = draft;
  const { trips, reentry } =
    checkActualDates && (step === 1 || step === 6)
      ? shareJapanTripAnswers(
          japanCovidTrips(draft, 'assessment', today),
          draft.reentry,
          draft.simulationDate,
        )
      : draft;
  const asOf =
    checkActualDates && validDate(draft.simulationDate)
      ? draft.simulationDate
      : undefined;
  if (asOf && (step === 0 || step === 6)) {
    const ordinary = reentry.find((route) => route.route === 'ordinary');
    const requested = draft.applicationDate ?? asOf;
    if (
      ordinary?.permit?.effectiveOn &&
      validDate(ordinary.permit.effectiveOn) &&
      validDate(requested) &&
      japanOrdinaryFiling(ordinary, asOf, requested).afterEffectiveDate
    )
      errors[
        step === 0
          ? 'jp-applicationDate'
          : 'jp-travel-ordinary-permit-effectiveOn'
      ] = 'jp.error.filingAfterPermit';
  }
  const fields = (definitions: JapanField[], values: object, prefix: string) =>
    checkFields(definitions, values, prefix, submitting, errors, asOf);
  const order = (id: string, start?: string, end?: string) => {
    if (start && end && validDate(start) && validDate(end) && end < start)
      errors[id] ??= 'jp.error.order';
  };
  switch (step) {
    case 0:
      fields(basicFields(hasJapanResidenceRoute(draft)), draft, 'jp');
      if (draft.familyStay)
        fields(familyStayFields, draft.familyStay, 'jp-family-stay');
      if (
        submitting &&
        !pr.routes.length &&
        !nat.routes.length &&
        !reentry.length &&
        !japanFamilyStaySelected(draft)
      )
        errors['jp-routes'] = 'jp.form.routeError';
      break;
    case 1:
      fields([tripList], { trips }, 'jp');
      if (!submitting) break;
      trips.forEach((trip, i) => {
        const prefix = 'jp-trips-' + i + '-';
        order(prefix + 'returned', trip.departed, trip.returned);
        order(prefix + 'newLandingOn', trip.departed, trip.newLandingOn);
        if (trip.renewalPending && !trip.stayExpiry)
          errors[prefix + 'stayExpiry'] = 'jp.error.date';
        const limit =
          trip.stayExpiry &&
          validDate(trip.stayExpiry) &&
          jpStayLimit({
            stayExpiry: trip.stayExpiry,
            renewalPending: trip.renewalPending ?? true,
          });
        if (limit && validDate(trip.departed) && trip.departed > limit)
          errors[prefix + 'stayExpiry'] =
            trip.renewalPending !== false
              ? 'jp.error.specialPeriod'
              : 'jp.error.order';
        if (
          trips
            .slice(0, i)
            .some(
              (previous) =>
                trip.departed < previous.returned &&
                previous.departed < trip.returned,
            )
        )
          errors[prefix + 'departed'] = 'jp.error.overlap';
      });
      break;
    case 2:
      for (const route of pr.routes) {
        const prefix = 'jp-pr-' + route.route;
        fields(prRouteFields[route.route], route, prefix);
        if (
          submitting &&
          (route.route === 'general' ||
            route.route === 'international-protection')
        ) {
          if (
            route.statusStart === 'none' &&
            route.newStatusStart &&
            route.newStatusStart !== 'none'
          )
            errors[prefix + '-newStatusStart'] ??= 'jp.error.newWithoutOld';
          else if (
            route.newStatusStart &&
            validDate(route.statusStart) &&
            validDate(route.newStatusStart) &&
            route.newStatusStart < route.statusStart
          )
            errors[prefix + '-newStatusStart'] ??= 'jp.error.newBeforeOld';
          route.excluded?.forEach((row, i) =>
            order(prefix + '-excluded-' + i + '-to', row.from, row.to),
          );
        }
      }
      break;
    case 3:
    case 4:
      for (const section of Object.values(
        step === 3 ? prStatusSections : prFilingSections,
      ))
        fields(section, pr.evidence, 'jp-pr');
      if (submitting && step === 3)
        for (const key of ['affiliationNotices', 'addressNotices'] as const)
          pr.evidence[key]?.forEach((row, i) =>
            order(
              'jp-pr-' + key + '-' + i + '-notifiedOn',
              row.eventOn,
              row.notifiedOn ?? undefined,
            ),
          );
      break;
    case 5:
      for (const route of nat.routes) {
        fields(natRouteFields[route.route], route, 'jp-nat-' + route.route);
        if (
          submitting &&
          route.route === 'general' &&
          route.homeMajorityAge !== undefined &&
          (!Number.isInteger(route.homeMajorityAge) ||
            route.homeMajorityAge < 1 ||
            route.homeMajorityAge > 99)
        )
          errors['jp-nat-general-homeMajorityAge'] = 'jp.error.age';
      }
      for (const section of Object.values(natSections))
        fields(section, nat.evidence, 'jp-nat');
      break;
    case 6:
      for (const route of reentry) {
        const prefix = 'jp-travel-' + route.route;
        fields(travelRouteFields[route.route], route, prefix);
        if (
          route.hypotheticalReturn !== undefined &&
          route.hypotheticalReturn !== true
        )
          errors[prefix + '-returnOn'] = 'jp.error.date';
        if (
          route.comparisonHistoryReturnOn !== undefined &&
          route.comparisonHistoryReturnOn !== '' &&
          (typeof route.comparisonHistoryReturnOn !== 'string' ||
            !validDate(route.comparisonHistoryReturnOn))
        )
          errors[prefix + '-returnOn'] = 'jp.error.date';
        if (route.route === 'deemed') {
          const departure = japanDepartureStatus(draft, route, today);
          if (checkActualDates && departure.conflictingReturn)
            errors[prefix + '-alreadyDeparted'] = 'jp.error.departureConflict';
          if (
            route.declaredIntentAtDeparture !== undefined &&
            !departure.departed
          )
            errors[prefix + '-declaredIntentAtDeparture'] =
              'jp.form.declarationError';
        }
        if (!submitting) continue;
        order(prefix + '-returnOn', route.departureOn, route.returnOn);
        order(prefix + '-newLandingOn', route.departureOn, route.newLandingOn);
        if (route.route !== 'deemed' && route.permit) {
          order(
            prefix + '-permit-expiresOn',
            route.permit.effectiveOn,
            route.permit.expiresOn,
          );
          order(
            prefix + '-permit-extendedUntil',
            route.permit.expiresOn,
            route.permit.extendedUntil,
          );
        }
      }
      break;
  }
  if (checkActualDates && (step === 1 || step === 6))
    checkTripRenewals(draft, step, errors);
  return errors;
}

export function validateJapanStep(draft: JapanDraft, today: string) {
  return checkStep(draft, draft.step, true, today);
}

// The machine's check of a step: a step the draft does not show has none.
export function japanStepErrors(
  draft: JapanDraft,
  step: number,
  today: string,
): Errors {
  return japanSteps(draft).some((item) => item.step === step)
    ? checkStep(draft, step, true, today)
    : {};
}

// Older local results and saved scenarios can be opened without questionnaire submission.
export function invalidJapanFactStep(draft: JapanDraft, today: string) {
  for (const step of japanSteps(draft)) {
    const errors = Object.values(
      checkStep(draft, step.step, false, today, true),
    );
    if (errors.includes('jp.error.departureConflict'))
      return {
        ...step,
        reason: 'departure-conflict',
        message: 'jp.error.departureConflict',
      } as const;
    if (errors.includes('jp.error.filingAfterPermit'))
      return {
        ...step,
        reason: 'filing-after-permit',
        message: 'jp.error.filingAfterPermit',
      } as const;
    if (errors.includes('jp.error.futureFact'))
      return {
        ...step,
        reason: 'future-fact-date',
        message: 'jp.result.correctFutureFact',
      } as const;
    if (errors.includes('jp.error.renewalBeforeDeparture'))
      return {
        ...step,
        reason: 'renewal-before-departure',
        message: 'jp.result.correctRenewalAtDeparture',
      } as const;
  }
}

export function restoreStoredJapanDraft(
  draft: JapanDraft,
  forResult: boolean,
  fromLink: boolean,
  today: string,
): JapanDraft {
  let confirmed = datedJapanAnswers(
    clearUnconfirmedJapanDeclaration(draft, today),
  );
  // Older forms could store permit validity without recording the departure method.
  if (
    confirmed.trips.some(
      (trip) => !trip.departure && trip.reentryPermit !== undefined,
    )
  ) {
    confirmed = {
      ...confirmed,
      trips: confirmed.trips.map((trip) => {
        if (trip.departure || trip.reentryPermit === undefined) return trip;
        const next = { ...trip };
        delete next.reentryPermit;
        return next;
      }),
    };
  }
  // Older travel-only drafts could be saved on the shared trip-history step.
  if (
    confirmed.step === 1 &&
    confirmed.reentry.length &&
    !hasJapanResidenceRoute(confirmed)
  )
    confirmed = { ...confirmed, step: 6 };
  // Drafts saved after removing a route kept answers it no longer shows. A
  // link shares no hidden answers, so none fills a gap.
  if (!fromLink) confirmed = keepJapanRemovedAnswers(confirmed, today);
  // An unsubmitted questionnaire stays editable. A saved or shared result must
  // satisfy the same visible steps as a new submission, including old answers.
  if (!forResult && !confirmed.completed) return confirmed;
  const invalid = japanSteps(confirmed).find(
    ({ step }) => Object.keys(checkStep(confirmed, step, true, today)).length,
  );
  const completed = !invalid;
  const step = invalid?.step ?? confirmed.step;
  return confirmed.completed === completed && confirmed.step === step
    ? confirmed
    : { ...confirmed, completed, step };
}

function validRoutes(value: unknown, definitions: object) {
  if (!Array.isArray(value)) return false;
  const selected = new Set<string>();
  return value.every((route) => {
    if (
      !isRecord(route) ||
      typeof route.route !== 'string' ||
      !Object.hasOwn(definitions, route.route) ||
      selected.has(route.route)
    )
      return false;
    selected.add(route.route);
    return true;
  });
}

export function decodeJapanDraft(
  value: unknown,
  mode: DraftReadMode,
  today: string,
): JapanDraft | undefined {
  return readJapanDraft(value, mode, false, today);
}

// Local drafts and saved plans clear an unconfirmed declaration on any day,
// as restoring them always has; a link drops it once departure is asked.
export function decodeStoredJapanDraft(
  value: unknown,
  mode: DraftReadMode,
  today: string,
): JapanDraft | undefined {
  return readJapanDraft(value, mode, true, today);
}

function readJapanDraft(
  value: unknown,
  mode: DraftReadMode,
  stored: boolean,
  today: string,
): JapanDraft | undefined {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    (value.answerFormat !== undefined && value.answerFormat !== 'explicit') ||
    (value.hypotheticalFiling !== undefined &&
      value.hypotheticalFiling !== true) ||
    typeof value.step !== 'number' ||
    !Number.isInteger(value.step) ||
    value.step < 0 ||
    value.step >= titles.length ||
    typeof value.completed !== 'boolean' ||
    typeof value.simulationDate !== 'string' ||
    typeof value.stayStart !== 'string' ||
    (value.tripsForReentryOnly !== undefined &&
      typeof value.tripsForReentryOnly !== 'boolean') ||
    (value.familyStay !== undefined && !isRecord(value.familyStay)) ||
    !Array.isArray(value.trips) ||
    !value.trips.every(isRecord) ||
    !isRecord(value.permanentResidence) ||
    !isRecord(value.permanentResidence.evidence) ||
    !validRoutes(value.permanentResidence.routes, prRouteFields) ||
    !isRecord(value.naturalisation) ||
    !isRecord(value.naturalisation.evidence) ||
    !validRoutes(value.naturalisation.routes, natRouteFields) ||
    !validRoutes(value.reentry, travelRouteFields)
  )
    return undefined;
  const dates = value.permanentResidence.evidence.revocationEvidenceOn;
  const legacyDate =
    value.permanentResidence.evidence.revocationLegacySimulationDate;
  if (
    (legacyDate !== undefined &&
      (typeof legacyDate !== 'string' || !validDate(legacyDate))) ||
    (dates !== undefined &&
      (!isRecord(dates) ||
        !Object.entries(dates).every(
          ([key, day]) =>
            japanRevocationEvidenceKeys.some((field) => field === key) &&
            typeof day === 'string' &&
            validDate(day),
        )))
  )
    return undefined;
  let draft = readJapanAnswers(value as unknown as JapanDraft);
  // Share links and the web's own drafts never carry a machine scope.
  if (draft.scope !== undefined) {
    draft = { ...draft };
    delete draft.scope;
  }
  // Discard older declarations when the departure still needs confirmation.
  const deemed = draft.reentry.find((route) => route.route === 'deemed');
  if (
    stored ||
    (deemed && japanDepartureStatus(draft, deemed, today).askIfDeparted)
  )
    draft = clearUnconfirmedJapanDeclaration(draft, today);
  // Validate containers before checking date relationships across their rows.
  if (
    titles.some((_, i) => Object.keys(checkStep(draft, i, false, today)).length)
  )
    return undefined;
  const restored = restoreStoredJapanDraft(draft, !!mode, !stored, today);
  if (!japanSteps(restored).some(({ step }) => step === restored.step))
    return undefined;
  if (
    !restored.completed &&
    mode !== 'show-correction' &&
    (mode || draft.completed)
  )
    return undefined;
  return restored;
}

// ---------- Drafts the iOS app stored ----------

type Answers = Record<string, unknown>;

// Keeps what the step checks accept and drops each other answer, listing its
// question id. A list or group whose every answer was dropped is unanswered.
function cleanFields(
  fields: JapanField[],
  record: Answers,
  prefix: string,
  dropped: Set<string>,
): Answers {
  const next = { ...record };
  for (const field of fields) {
    const value = next[field.name];
    if (
      value === undefined ||
      (value === '' &&
        field.required &&
        (field.type === 'date' || field.type === 'status-date'))
    )
      continue;
    const kept = cleanField(field, value, `${prefix}-${field.name}`, dropped);
    if (kept === undefined) delete next[field.name];
    else next[field.name] = kept;
  }
  return next;
}

function cleanField(
  field: JapanField,
  value: unknown,
  id: string,
  dropped: Set<string>,
): unknown {
  const drop = () => {
    dropped.add(id);
    return undefined;
  };
  switch (field.type) {
    case 'list': {
      if (!Array.isArray(value)) return drop();
      const rows = value.flatMap((row, i) => {
        if (isRecord(row))
          return [cleanFields(field.fields, row, `${id}-${i}`, dropped)];
        dropped.add(`${id}-${i}`);
        return [];
      });
      return rows.length || !value.length ? rows : undefined;
    }
    case 'group': {
      if (
        !isRecord(value) ||
        (field.name === 'covidReentry' &&
          [value.forDepartureOn, value.forReturnOn].some(
            (date) => typeof date !== 'string' || !validDate(date),
          ))
      )
        return drop();
      const record = cleanFields(field.fields, value, id, dropped);
      return Object.keys(record).length || !Object.keys(value).length
        ? record
        : undefined;
    }
    case 'choice':
      return field.options.some((option) => option === value) ? value : drop();
    case 'boolean':
      return typeof value === 'boolean' ||
        (field.name === 'alreadyDeparted' && value === null)
        ? value
        : drop();
    case 'notice':
    case 'status-date':
    case 'date':
      if (
        value === null &&
        (field.type === 'notice' ||
          (id.startsWith('jp-trips-') && field.name === 'renewalDecisionOn'))
      )
        return value;
      if (field.type === 'status-date' && value === 'none') return value;
      return typeof value === 'string' && validDate(value) ? value : drop();
    case 'period':
    case 'number':
    case 'integer':
      if (field.type === 'period' && value === 'indefinite') return value;
      return typeof value === 'number' && Number.isFinite(value)
        ? value
        : drop();
  }
}

// Routes the questionnaire offers, once each, with their answers cleaned.
function cleanRoutes<R>(
  value: unknown,
  definitions: Record<string, JapanField[]>,
  group: string,
  dropped: Set<string>,
) {
  const seen = new Set<string>();
  // Routes not in a list are dropped with the question choosing them.
  if (value !== undefined && !Array.isArray(value)) dropped.add('jp-routes');
  return (Array.isArray(value) ? value : []).flatMap((route) => {
    if (
      !isRecord(route) ||
      typeof route.route !== 'string' ||
      !Object.hasOwn(definitions, route.route) ||
      seen.has(route.route)
    ) {
      dropped.add('jp-routes');
      return [];
    }
    seen.add(route.route);
    const prefix = `jp-${group}-${route.route}`;
    const next = cleanFields(definitions[route.route], route, prefix, dropped);
    // A comparison's own return records are checked with the return date.
    for (const key of ['hypotheticalReturn', 'comparisonHistoryReturnOn']) {
      const record = next[key];
      if (
        record === undefined ||
        (key === 'hypotheticalReturn'
          ? record === true
          : record === '' || (typeof record === 'string' && validDate(record)))
      )
        continue;
      delete next[key];
      dropped.add(`${prefix}-returnOn`);
    }
    return [next as R];
  });
}

const prEvidenceFields = Object.values({
  ...prStatusSections,
  ...prFilingSections,
}).flat();
const natEvidenceFields = Object.values(natSections).flat();

function cleanEvidence(
  value: unknown,
  fields: JapanField[],
  prefix: string,
  dropped: Set<string>,
) {
  if (value === undefined) return {};
  if (!isRecord(value)) {
    dropped.add(prefix);
    return {};
  }
  return cleanFields(fields, value, prefix, dropped);
}

function cleanJapanDraft(
  value: Answers,
  today: string,
  dropped: Set<string>,
): JapanDraft {
  const draft = cleanFields(basicFields(true), value, 'jp', dropped);
  if (typeof draft.simulationDate !== 'string') {
    dropped.add('jp-simulationDate');
    draft.simulationDate = today;
  }
  if (typeof draft.stayStart !== 'string') {
    dropped.add('jp-stayStart');
    draft.stayStart = '';
  }
  if (
    draft.hypotheticalFiling !== undefined &&
    draft.hypotheticalFiling !== true
  ) {
    dropped.add('jp-applicationDate');
    delete draft.hypotheticalFiling;
  }
  if (
    draft.tripsForReentryOnly !== undefined &&
    typeof draft.tripsForReentryOnly !== 'boolean'
  ) {
    dropped.add('jp-tripsForReentryOnly');
    delete draft.tripsForReentryOnly;
  }
  if (draft.familyStay !== undefined) {
    if (isRecord(draft.familyStay))
      draft.familyStay = cleanFields(
        familyStayFields,
        draft.familyStay,
        'jp-family-stay',
        dropped,
      );
    else {
      dropped.add('jp-family-stay');
      delete draft.familyStay;
    }
  }
  if (draft.trips !== undefined && !Array.isArray(draft.trips))
    dropped.add('jp-trips');
  draft.trips =
    (cleanField(tripList, draft.trips ?? [], 'jp-trips', dropped) as
      Answers[] | undefined) ?? [];
  // A side that is not a record is dropped whole.
  const side = (key: string, prefix: string): Answers => {
    const answers = value[key];
    if (isRecord(answers)) return answers;
    if (answers !== undefined) dropped.add(prefix);
    return {};
  };
  const pr = side('permanentResidence', 'jp-pr');
  const prEvidence = cleanEvidence(
    pr.evidence,
    prEvidenceFields,
    'jp-pr',
    dropped,
  ) as JpPrCommonEvidence & Answers;
  // A reform answer goes with the day it was given for.
  const dates = prEvidence.revocationEvidenceOn as unknown;
  if (dates !== undefined) {
    // Dates not in a record date no answer.
    if (!isRecord(dates))
      for (const key of japanRevocationEvidenceKeys)
        if (prEvidence[key] !== undefined) {
          dropped.add(`jp-pr-${key}`);
          delete prEvidence[key];
        }
    const kept: Answers = {};
    for (const [key, day] of Object.entries(isRecord(dates) ? dates : {})) {
      if (!japanRevocationEvidenceKeys.some((field) => field === key)) continue;
      if (typeof day === 'string' && validDate(day)) kept[key] = day;
      else {
        dropped.add(`jp-pr-${key}`);
        delete prEvidence[key];
      }
    }
    if (Object.keys(kept).length) prEvidence.revocationEvidenceOn = kept;
    else delete prEvidence.revocationEvidenceOn;
  }
  const legacy = prEvidence.revocationLegacySimulationDate;
  if (
    legacy !== undefined &&
    (typeof legacy !== 'string' || !validDate(legacy))
  )
    delete prEvidence.revocationLegacySimulationDate;
  draft.permanentResidence = {
    routes: cleanRoutes(pr.routes, prRouteFields, 'pr', dropped),
    evidence: prEvidence,
  };
  const nat = side('naturalisation', 'jp-nat');
  draft.naturalisation = {
    routes: cleanRoutes(nat.routes, natRouteFields, 'nat', dropped),
    evidence: cleanEvidence(nat.evidence, natEvidenceFields, 'jp-nat', dropped),
  };
  draft.reentry = cleanRoutes(
    value.reentry,
    travelRouteFields,
    'travel',
    dropped,
  );
  return draft as unknown as JapanDraft;
}

// Answers outside the scope are dropped: other routes, their evidence and
// the routes the scope does not offer (re-entry and family stay).
function withinScope(
  value: Answers,
  scope: readonly JapanScope[],
  dropped: Set<string>,
): Answers {
  const next = { ...value };
  const side = (key: string, group: string) => {
    const answers = next[key];
    if (!isRecord(answers)) return;
    const routes = Array.isArray(answers.routes) ? answers.routes : [];
    if (routes.length) dropped.add('jp-routes');
    for (const route of routes)
      if (
        isRecord(route) &&
        Object.keys(route).some((name) => name !== 'route')
      )
        dropped.add(`jp-${group}-${route.route}`);
    if (isRecord(answers.evidence) && Object.keys(answers.evidence).length)
      dropped.add(`jp-${group}`);
    next[key] = { routes: [], evidence: {} };
  };
  if (!scope.includes('jp.pr')) side('permanentResidence', 'pr');
  if (!scope.includes('jp.nat')) side('naturalisation', 'nat');
  if (Array.isArray(next.reentry) && next.reentry.length) {
    dropped.add('jp-routes');
    for (const route of next.reentry)
      if (
        isRecord(route) &&
        Object.keys(route).some((name) => name !== 'route')
      )
        dropped.add(`jp-travel-${route.route}`);
    next.reentry = [];
  }
  const family = next.familyStay;
  if (family !== undefined) {
    if (isRecord(family) && family.selected === true) dropped.add('jp-routes');
    if (
      !isRecord(family) ||
      Object.keys(family).some((name) => name !== 'selected')
    )
      dropped.add('jp-family-stay');
    delete next.familyStay;
  }
  return next;
}

/**
 * Read a draft the iOS app stored, keeping its scope. A draft the web's own
 * reader accepts is intact. Otherwise answers that no longer fit, and
 * answers outside the scope, are dropped and listed, and a finished draft
 * that fails a step is reopened. Nothing is restored from another version,
 * an unknown answer format or scope, or a value with no answers.
 */
export function restoreJapanDraft(
  value: unknown,
  today: string,
): Restored<JapanDraft> {
  const scope =
    isRecord(value) && value.scope !== undefined
      ? japanScopeList(value.scope)
      : undefined;
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    (value.answerFormat !== undefined && value.answerFormat !== 'explicit') ||
    (value.scope !== undefined && !scope?.length) ||
    !(
      Array.isArray(value.trips) ||
      Array.isArray(value.reentry) ||
      isRecord(value.permanentResidence) ||
      isRecord(value.naturalisation)
    )
  )
    return { status: 'unreadable', dropped: [] };
  const dropped = new Set<string>();
  const given = scope ? withinScope(value, scope, dropped) : value;
  const scoped = (draft: JapanDraft): JapanDraft =>
    scope ? { ...draft, scope } : draft;
  const intact = decodeStoredJapanDraft(given, false, today);
  if (intact)
    return {
      status: dropped.size ? 'partial' : 'intact',
      draft: scoped(intact),
      dropped: [...dropped],
    };
  const cleaned = cleanJapanDraft(given, today, dropped);
  cleaned.completed = value.completed === true;
  cleaned.step = japanSteps(cleaned).some(({ step }) => step === value.step)
    ? (value.step as number)
    : 0;
  const restored =
    decodeStoredJapanDraft(cleaned, false, today) ??
    decodeStoredJapanDraft({ ...cleaned, completed: false }, false, today);
  return restored
    ? { status: 'partial', draft: scoped(restored), dropped: [...dropped] }
    : { status: 'unreadable', dropped: [] };
}
