import { portugalFull2026_11 } from '@uk-immigration/policy-data/portugal';
import type { CountryCheck } from './country-result';
import { addDays, addYears } from './dates';
import { renewedCards } from './pilot';
import {
  evaluatePortugal,
  ptGoldenVisaToRenew,
  ptIsTemporaryProtection,
  ptIsTitle,
  ptWithRenewal,
} from './portugal';
import type { PtPathway, PtPermit, PtRequest } from './portugal';
import {
  cardUnderRenewal,
  fullContext,
  p,
  ptAdultOn,
  ptInvestmentProcedure,
  ptLapsedCard,
  ptLongTermProcedure,
  ptPermanentProcedure,
  ptRenewedLate,
  time,
} from './portugal-full-common';
import { freeMovementResidence } from './portugal-full-free-movement';
import { investmentResidence } from './portugal-full-investment';
import {
  naturalisation,
  partnerNationality,
} from './portugal-full-nationality';
import {
  datesDiffer,
  eitherWay,
  longTermResidence,
  ordinaryRenewal,
  permanentResidence,
  protectionYears,
  ptLongTermTrips,
  ptProtection,
} from './portugal-full-residence';
import type { PtFullRequest, PtFullResult } from './portugal-full-types';
import type { IsoDate } from './types';

/** Works out the time results, with what is known of the renewals. */
function timing(request: PtFullRequest) {
  const late = ptRenewedLate(request);
  const processed = request.renewal?.processedBetweenCards;
  /** The time results, with a card whose renewal is still being decided. */
  const timeResult = (req: PtRequest, card?: PtPermit) => {
    const renewing = [...(card ? [card] : []), ...(processed ? late : [])];
    const time = evaluatePortugal(req, renewing);
    if (processed !== undefined || !late.length) return time;
    // Without an answer, the question comes up only where it matters.
    const asked = evaluatePortugal(req, renewing, late).pathways;
    const same = (a: PtPathway, b: PtPathway) =>
      a.status === b.status && a.possibleDate === b.possibleDate;
    return {
      ...time,
      pathways: time.pathways.map((path, i) =>
        same(path, asked[i]) &&
        same(path.onceAdult ?? path, asked[i].onceAdult ?? asked[i])
          ? path
          : asked[i],
      ),
    };
  };
  const renewal = ptLapsedCard(request) && cardUnderRenewal(request);
  return { timeResult, renewal };
}

/**
 * The years for EU long-term resident status, with these dates of protection.
 * It does not take postings for absences, nor the wait for protection for
 * certain residence.
 */
function longTermYears(
  request: PtFullRequest,
  protection?: PtRequest['protection'],
) {
  const { timeResult, renewal } = timing(request);
  const broken = request.longTerm?.protectionContinuityVerified === false;
  return timeResult(
    {
      ...request,
      trips: ptLongTermTrips(request),
      protection: protection && { ...protection, broken },
    },
    renewal?.card,
  ).pathways[2];
}

/** Days to try the application on: what it leaves before or after matters. */
const claimDays = ({ permits, trips }: PtFullRequest) => {
  const [firstTrip] = trips.map(({ departed }) => departed).sort();
  return [
    ...permits.map(({ from }) => from),
    ...(firstTrip ? [firstTrip] : []),
  ];
};
/** Before the years that end on the simulation date, with study at half. */
const beforeYears = ({ simulationDate }: PtFullRequest) =>
  addYears(simulationDate, -2 * time.longTermYears.value - 1);

/**
 * Whether an answer on protection matters to a first application: on the
 * simulation date, or after the trips entered for later, as the result may be
 * looked at for a day after them.
 */
function nowOrLater(
  request: PtFullRequest,
  matters: (request: PtFullRequest) => boolean,
) {
  if (ptLongTermProcedure(request).operation !== 'grant') return false;
  const later = request.trips
    .map(({ returned }) => returned)
    .filter((day) => day > request.simulationDate)
    .sort()
    .at(-1);
  return (
    matters(request) ||
    (!!later &&
      matters({
        ...request,
        simulationDate: later,
        permits: ptWithRenewal(request),
      }))
  );
}

/**
 * Whether the years for EU long-term resident status can depend on the day of
 * the application that led to protection. No answer gives a sooner date than a
 * permit held all along, so not where the permits entered give that one
 * whatever the day. What can make a difference is which of them began before
 * it, and which absences came after. One that led to no protection never does.
 */
export const ptAsksProtectionApplication = (request: PtFullRequest) =>
  request.longTerm?.basis === 'international-protection' &&
  request.longTerm.qualifyingProtectionGranted !== false &&
  nowOrLater(request, (req) => {
    const best = eitherWay(
      longTermYears({
        ...req,
        permits: [{ kind: 'temporary', from: beforeYears(req) }],
      }),
    );
    return (
      !req.permits.length ||
      claimDays(req).some((appliedOn) =>
        datesDiffer(eitherWay(longTermYears(req, { appliedOn })), best),
      )
    );
  });

/**
 * Whether they can depend on the residence since that application being
 * unbroken: yes and no give different dates. Nothing tells that before the
 * day of the application is entered, so until then it is asked with it, and
 * never without it.
 */
export function ptAsksProtectionContinuity(
  request: PtFullRequest,
  asksApplication = ptAsksProtectionApplication(request),
) {
  if (!asksApplication) return false;
  const protection = ptProtection(request);
  return (
    !protection ||
    nowOrLater(request, (req) => {
      const [yes, no] = [true, false].map((protectionContinuityVerified) => {
        const longTerm = { ...req.longTerm, protectionContinuityVerified };
        const answered = { ...req, longTerm };
        return eitherWay(
          longTermYears(answered, protection),
          protectionYears(answered)!,
        );
      });
      return datesDiffer(yes, no);
    })
  );
}

/**
 * Whether they can depend on the day protection was granted: its earliest day
 * and none give different dates.
 */
export function ptAsksProtectionGrant(request: PtFullRequest) {
  const protection = ptProtection(request);
  if (!protection) return false;
  const { appliedOn } = protection;
  return nowOrLater(request, (req) => {
    const [known, unknown] = [appliedOn, undefined].map((grantedOn) =>
      eitherWay(
        longTermYears(req, { appliedOn, grantedOn }),
        protectionYears(req)!,
      ),
    );
    return datesDiffer(known, unknown);
  });
}

/**
 * What the claim for protection is to the years for EU long-term resident
 * status: nothing, where they go by the permits as for anyone; the dates they
 * may be counted from; or, with its day or whether protection was granted not
 * answered, only whether some answer completes them on the simulation date.
 */
function claimReading(request: PtFullRequest) {
  if (!ptAsksProtectionApplication(request)) return undefined;
  const protection = ptProtection(request);
  if (protection) return { protection };
  const { simulationDate: at, permits, longTerm } = request;
  // The dates the permits give, as if it was not granted. Any they may be
  // complete on, they may be with a grant.
  const asIs = eitherWay(longTermYears(request));
  const answered = longTerm?.protectionApplicationDate;
  // Before it all; the last day with the years since then complete, which has
  // the fewest absences after it; and beside each permit, begun after it or not.
  const days = answered
    ? [answered]
    : [
        beforeYears(request),
        addDays(addYears(at, -time.longTermYears.value), -1),
        ...claimDays(request),
        ...permits.map(({ from }) => addDays(from, 1)),
      ].filter((day) => day <= at);
  let matters = false;
  for (const protectionApplicationDate of days) {
    const claimed = {
      ...request,
      longTerm: {
        ...longTerm,
        qualifyingProtectionGranted: true,
        protectionApplicationDate,
      },
    };
    const reading = eitherWay(
      longTermYears(claimed, ptProtection(claimed)),
      protectionYears(claimed)!,
    );
    if (!datesDiffer(reading, asIs)) continue;
    if ([reading.sure, reading.possible].includes(at))
      return { possible: true };
    matters = true;
  }
  return matters ? { possible: false } : undefined;
}

/** Evaluate the selected procedure in each Portuguese pathway as of the simulation date. */
export function evaluatePortugalFull(request: PtFullRequest): PtFullResult {
  const ctx = fullContext(request);
  // For a historical simulation, evaluate the earlier law on its own filing
  // date. The legacy time-only entry point only switches on a pending filing.
  const pending =
    request.pendingApplication ??
    (request.simulationDate >= time.oldTextFrom.value &&
    request.simulationDate < time.lawInForce.value
      ? request.simulationDate
      : undefined);
  const adultOn = ptAdultOn(request);
  const timed = {
    ...request,
    pendingApplication: pending,
    adultOn: adultOn && adultOn > request.simulationDate ? adultOn : undefined,
  };
  const { timeResult, renewal } = timing(request);
  const { pathways, renewedCard } = timeResult(timed, renewal?.card);
  const [asOfNow, permanent, longTerm, investment] = pathways;
  // An application already filed is judged on its filing day, so a renewal
  // filed later does not help it.
  const nationality =
    renewal && pending && pending < renewal.since
      ? timeResult(timed).pathways[0]
      : asOfNow;
  const claim = claimReading(request);
  const longTermTime =
    claim?.protection || request.longTerm?.acceptedWorkPostings?.length
      ? longTermYears(request, claim?.protection)
      : longTerm;
  const permanentPath = permanentResidence(ctx, permanent);
  const investmentPath = investmentResidence(ctx, investment, permanentPath);
  // The time results know only the dates and stays of a golden visa. Tell them
  // when another condition for renewing it is not met: an investment given up
  // ends it with the card, the others can still be put right.
  const goldenVisa = ptGoldenVisaToRenew(request);
  if (
    goldenVisa &&
    !request.goldenVisaBar &&
    investmentPath.status === 'NOT_MET' &&
    ptInvestmentProcedure(request).operation === 'renew'
  )
    return evaluatePortugalFull({
      ...request,
      goldenVisaBar: {
        expiry: goldenVisa.to,
        lost: investmentPath.checks.some(
          (c) => c.id === 'PT-D07' && c.status === 'NOT_MET',
        )
          ? 'investment'
          : undefined,
      },
    });
  return {
    policyAsOf: portugalFull2026_11.asOf,
    columns: [
      {
        id: 'pt.current-law',
        title: ctx.L('葡萄牙适用法律', 'Applicable Portuguese law'),
        pathways: [
          naturalisation(ctx, nationality),
          permanentPath,
          longTermResidence(ctx, longTermTime, claim),
          investmentPath,
          ordinaryRenewal(ctx),
          freeMovementResidence(ctx),
          partnerNationality(ctx),
        ],
      },
    ],
    ...renewedCards([renewedCard]),
  };
}

/** The kind of the permit held on `day`, by the record: the latest begun. */
const kindOn = (permits: PtPermit[], day: IsoDate) =>
  permits
    .filter(
      (permit) =>
        (ptIsTitle(permit) || ptIsTemporaryProtection(permit)) &&
        permit.from <= day,
    )
    .sort((a, b) =>
      a.from === b.from
        ? Number(ptIsTitle(a)) - Number(ptIsTitle(b))
        : a.from < b.from
          ? -1
          : 1,
    )
    .at(-1)?.kind;

/**
 * The residence category as answered for the simulation date, on another
 * `date`. It is that of the permit held, so it stays while that is of the same
 * kind. By another, the record tells of study and temporary protection, which
 * bar the application (art. 125 n.º 2 a–b), and an answer that barred it ends.
 */
export function ptCategoryOn(
  {
    permits,
    simulationDate,
    longTerm,
  }: Pick<PtFullRequest, 'permits' | 'simulationDate' | 'longTerm'>,
  date: IsoDate,
) {
  const answer = longTerm?.currentCategory;
  const kind = kindOn(permits, date);
  if (kind === kindOn(permits, simulationDate)) return answer;
  return kind === 'study' || kind === 'temporary-protection'
    ? kind
    : answer === 'qualifying'
      ? answer
      : undefined;
}

/**
 * The conditions of a pathway other than time as they stand on `date`, to see
 * whether one of them bars the application on a date worked out from time
 * alone. The years are not counted again: a blank stands in for the time
 * result, and the time checks mean nothing.
 */
export function ptConditionsOn(
  request: PtFullRequest,
  pathwayId:
    | 'PT-NATURALISATION'
    | 'PT-PERMANENT'
    | 'PT-EU-LONG-TERM'
    | 'PT-PARTNER-NATIONALITY',
  date: IsoDate,
): CountryCheck[] {
  // The sentences known only by their total were passed by the assessment.
  // Once that day is outside the years art. 80(1)(b) looks back on, none of
  // them counts, as for a conviction entered with its date.
  const sentence = request.residence?.criminalSentence;
  const spent =
    !!sentence?.totalYears &&
    request.simulationDate < addYears(date, -p.permanentCrimeWindowYears.value);
  const ctx = fullContext({
    ...request,
    ...(spent && {
      residence: {
        ...request.residence,
        criminalSentence: { ...sentence, totalYears: 0 },
      },
    }),
    simulationDate: date,
    // The procedure stays the one of the assessment, whatever starts by then.
    permanentOperation: ptPermanentProcedure(request).operation,
    longTerm: {
      ...request.longTerm,
      currentCategory: ptCategoryOn(request, date),
      operation: ptLongTermProcedure(request).operation,
    },
  });
  if (pathwayId === 'PT-PARTNER-NATIONALITY')
    return partnerNationality(ctx).checks;
  const blank: PtPathway = {
    id: pathwayId,
    title: '',
    status: 'UNKNOWN',
    summary: '',
    checks: [],
    notChecked: [],
    assumptions: [],
  };
  const pathway = {
    'PT-NATURALISATION': naturalisation,
    'PT-PERMANENT': permanentResidence,
    'PT-EU-LONG-TERM': longTermResidence,
  }[pathwayId];
  return pathway(ctx, blank).checks;
}
