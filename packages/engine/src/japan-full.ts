import {
  japanFamilyStay2027_04,
  japanFull2026_11,
  japanRevocation2027_04,
} from '@uk-immigration/policy-data/japan';
import { japanCovidVisaLandingOn, type JpTrip } from './japan';
import { assessJapanNaturalisation } from './japan-full-naturalisation';
import type { JpFullNaturalisationRequest } from './japan-full-naturalisation';
import { assessJapanPr, japanStatusToRenew } from './japan-full-pr';
import type { JpFullPrRequest } from './japan-full-pr';
import { assessJapanReentry } from './japan-full-reentry';
import {
  assessJapanFamilyStay,
  japanFamilyStaySelected,
  type JpFamilyStayEvidence,
} from './japan-full-family-stay';
import { japanRevocationColumns } from './japan-full-revocation';
import type {
  JpFullReentryRequest,
  JpTripConflict,
} from './japan-full-reentry';
import { filingContext } from './japan-full-shared';
import type { JpFullContext, JpFullResult } from './japan-full-shared';
import { renewedCards } from './pilot';
import {
  isJapanReturnComparison,
  japanCovidLandingWithheld,
  japanDepartureByRoute,
  japanTripAnswerFields,
  japanTripDeparture,
  japanTripDepartureConflict,
  japanTripOccurrences,
  sameJapanTrip,
  type JpItineraries,
} from './japan-trip-answers';

export interface JpFullRequest extends JpFullContext {
  /** A no-trips comparison can retain matched history as evidence for re-entry. */
  tripsForReentryOnly?: boolean;
  familyStay?: JpFamilyStayEvidence;
  permanentResidence?: JpFullPrRequest;
  naturalisation?: JpFullNaturalisationRequest;
  reentry?: JpFullReentryRequest[];
}

export function japanHasCovidPrRoute(
  req: Pick<JpFullRequest, 'permanentResidence' | 'tripsForReentryOnly'>,
) {
  return (
    !req.tripsForReentryOnly &&
    !!req.permanentResidence?.routes.some(({ route }) => route !== 'child-birth')
  );
}

const labels = {
  stayExpiry: ['在留届满日', 'expiry of stay'],
  renewalPending: ['出境时续期是否仍待决', 'renewal status at departure'],
  renewalDecisionOn: ['续期处分日', 'renewal decision date'],
  specialPermanentResident: [
    '出境时的特別永住者身份',
    'special permanent resident status at departure',
  ],
  newLandingOn: ['实际重新上陆日', 'actual new landing date'],
  departure: [
    '出境方式及みなし出境声明',
    'departure method and deemed re-entry declaration',
  ],
  reentryPermit: [
    '返日时普通许可的效力与证件记录',
    'ordinary permit validity on return and the permit record',
  ],
} as const satisfies Record<JpTripConflict['field'], readonly [string, string]>;

function discrepancy(
  field: JpTripConflict['field'],
  values: (string | boolean)[] = [],
): JpTripConflict {
  const [zh, en] = labels[field];
  const dates = values.filter((value) => typeof value === 'string').join(' / ');
  return {
    field,
    notice: [
      `同一趟行程的${zh}记录不一致${dates ? `（${dates}）` : ''}。请核对两处记录。`,
      `The records for this trip disagree about ${en}${dates ? ` (${dates})` : ''}. Check both records.`,
    ],
  };
}

// Answers recorded differently for the same trip in the history and its routes.
export function japanTripConflicts(
  req: JpFullContext,
  trip: JpTrip,
  routes: JpItineraries['reentry'],
) {
  const conflicts: JpTripConflict[] = [];
  for (const [historyKey, routeKey] of japanTripAnswerFields) {
    const answers = [
      trip[historyKey],
      ...routes.map((route) => route[routeKey]),
    ];
    // Comparisons saved before the original itinerary was retained have a second expiry.
    if (historyKey === 'stayExpiry') {
      answers.push(trip.reentryStayExpiry);
      for (const route of routes)
        if (route.route === 'deemed') answers.push(route.historyStayExpiry);
    }
    const known = [...new Set(answers.filter((answer) => answer != null))];
    if (known.length > 1) conflicts.push(discrepancy(historyKey, known));
    else if (
      historyKey === 'stayExpiry' &&
      known.length &&
      routes.some(
        (route) =>
          route.stayIndefinite === true ||
          route.specialPermanentResident === true,
      )
    )
      conflicts.push(discrepancy(historyKey, known));
  }
  if (
    routes.length &&
    trip.newLandingOn &&
    trip.newLandingOn !== trip.returned &&
    !conflicts.some(({ field }) => field === 'newLandingOn')
  )
    conflicts.push(
      discrepancy('newLandingOn', [trip.returned, trip.newLandingOn]),
    );
  if (japanTripDepartureConflict(trip, routes))
    conflicts.push(discrepancy('departure'));
  // The permit record of the ordinary route used gives its own validity on return.
  const method = japanTripDeparture(trip, routes);
  const used = routes.find(
    (route) => japanDepartureByRoute[route.route] === method,
  );
  if (used?.route === 'ordinary' && trip.reentryPermit !== undefined) {
    const valid = assessJapanReentry(req, { ...used, returnOn: trip.returned })
      .permitValidOnReturn;
    if (valid !== undefined && valid !== trip.reentryPermit)
      conflicts.push(discrepancy('reentryPermit'));
  }
  return conflicts;
}

/** Match raw answers before applying a comparison's alternative return date. */
export function evaluateJapanFull(
  req: JpFullRequest,
  itineraries = japanTripOccurrences(req),
  { currentLawOnly = false }: { currentLawOnly?: boolean } = {},
): JpFullResult {
  const { date, L } = filingContext(req);
  const travel = new Map<
    JpFullReentryRequest,
    ReturnType<typeof assessJapanReentry>['pathway']
  >();
  const conflictNotices: string[] = [];
  const readsCovidEvidence = japanHasCovidPrRoute(req);
  const trips = itineraries.trips.map((original) => {
    const trip: JpTrip = { ...original, assessedReturn: undefined };
    const matches = itineraries.reentry.filter((route) =>
      sameJapanTrip(trip, route),
    );
    const conflicts = japanTripConflicts(req, trip, matches);
    // SRC-110 art. 20(6), SRC-116 Q61: a pending decision date is unknown.
    if (trip.stayExpiry && trip.renewalPending && !trip.renewalDecisionOn)
      trip.renewalDecisionOn = null;
    const method = japanTripDeparture(trip, matches);
    // Selecting a route for assessment alone does not establish how the traveller left.
    const used = matches.find(
      (route) => japanDepartureByRoute[route.route] === method,
    );
    trip.departure = method;
    const visaLanding = readsCovidEvidence && !conflicts.length
      ? japanCovidVisaLandingOn(trip, req.simulationDate)
      : undefined;
    if (used) {
      // The trip's actual return reads the trip's landing, including one a
      // compared return does not take.
      const evidence = assessJapanReentry(
        req,
        {
          ...used,
          returnOn: trip.returned,
          newLandingOn: visaLanding ?? trip.newLandingOn,
          occurrence: original.occurrence,
        },
        { conflicts, departure: method, permitOnReturn: trip.reentryPermit },
      );
      trip.assessedReturn = {
        continued: evidence.validity,
        explanation: evidence.returnCheck.explanation,
        permitExpiresOn: evidence.verifiedLimit,
      };
      // A comparison is assessed on its own, without the trip's landing.
      if (
        !conflicts.length &&
        !isJapanReturnComparison(used) &&
        original.occurrence.returned === used.occurrence.returned &&
        trip.returned === (used.returnOn ?? used.newLandingOn)
      )
        travel.set(used, evidence.pathway);
    }
    if (conflicts.length) {
      const explanation = conflicts.map(({ notice }) => L(...notice)).join(' ');
      if (!req.tripsForReentryOnly) conflictNotices.push(explanation);
      trip.assessedReturn = { explanation, conflicting: true };
      if (conflicts.some(({ field }) => field === 'departure'))
        trip.departure = undefined;
    } else if (visaLanding) {
      trip.newLandingOn = visaLanding;
    }
    for (const route of matches) {
      if (travel.has(route)) continue;
      const sameReturn =
        trip.returned === (route.returnOn ?? route.newLandingOn);
      const permit =
        original.departure === 'permit' && sameReturn
          ? original.reentryPermit
          : undefined;
      // The same test decides which routes take the landing once it is written.
      const assessedRoute =
        visaLanding &&
        !conflicts.length &&
        !japanCovidLandingWithheld(
          trip,
          matches,
          route,
          visaLanding,
          req.simulationDate,
        )
          ? { ...route, newLandingOn: visaLanding }
          : route;
      travel.set(
        route,
        assessJapanReentry(req, assessedRoute, {
          conflicts,
          permitOnReturn: permit,
          departure: method,
        }).pathway,
      );
    }
    return trip;
  });
  const history = { ...req, trips: req.tripsForReentryOnly ? [] : trips };
  const prEvidence = req.permanentResidence?.evidence ?? {};
  const prAssessments =
    req.permanentResidence?.routes.map((route) =>
      assessJapanPr(history, route, prEvidence),
    ) ?? [];
  const familyStay =
    !currentLawOnly && japanFamilyStaySelected(req)
      ? assessJapanFamilyStay(req)
      : undefined;
  // Only a pathway that asks for the status held takes it as renewed.
  const statusEnds =
    prAssessments.some(({ pathway }) =>
      pathway.checks.some(
        ({ id, applicable }) =>
          id === 'jp.pr.lawful-filing-status' &&
          applicable !== false &&
          pathway.status !== 'NOT_APPLICABLE',
      ),
    ) && japanStatusToRenew(prEvidence.status, date);
  const reform = currentLawOnly
    ? []
    : japanRevocationColumns(history, prAssessments, prEvidence, familyStay);
  return {
    // The later of the displayed columns' check dates (docs/versioning.md §5).
    policyAsOf: familyStay
      ? japanFamilyStay2027_04.asOf
      : reform.length
        ? japanRevocation2027_04.asOf
        : japanFull2026_11.asOf,
    columns: [
      {
        id: japanFull2026_11.ruleSetId,
        title: L('日本现行及已公布规则', 'Japan’s current and published rules'),
        pathways: [
          ...prAssessments.map(({ pathway }) => pathway),
          ...(req.naturalisation?.routes.map((route) => {
            const assessment = assessJapanNaturalisation(
              history,
              route,
              req.naturalisation?.evidence ?? {},
            );
            for (const notice of conflictNotices)
              if (!assessment.summary?.includes(notice))
                assessment.summary = [assessment.summary, notice]
                  .filter(Boolean)
                  .join(' ');
            return assessment;
          }) ?? []),
          ...itineraries.reentry.map(
            (route) =>
              travel.get(route) ?? assessJapanReentry(req, route).pathway,
          ),
        ],
      },
      ...reform,
    ].filter((column) => !familyStay || column.pathways.length > 0),
    ...renewedCards([statusEnds ? { to: statusEnds } : undefined]),
  };
}
