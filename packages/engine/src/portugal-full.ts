import { portugalFull2026_11 } from '@uk-immigration/policy-data/portugal';
import type { CountryCheck } from './country-result';
import { addYears } from './dates';
import { renewedCards } from './pilot';
import { evaluatePortugal, ptGoldenVisaToRenew } from './portugal';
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
  longTermResidence,
  ordinaryRenewal,
  permanentResidence,
  ptLongTermTrips,
  ptProtectionInterrupted,
} from './portugal-full-residence';
import type { PtFullRequest, PtFullResult } from './portugal-full-types';
import type { IsoDate } from './types';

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
  const { pathways, renewedCard } = timeResult(timed, renewal?.card);
  const [asOfNow, permanent, longTerm, investment] = pathways;
  // An application already filed is judged on its filing day, so a renewal
  // filed later does not help it.
  const nationality =
    renewal && pending && pending < renewal.since
      ? timeResult(timed).pathways[0]
      : asOfNow;
  // EU long-term resident status does not take postings for absences, and
  // counts a protected person's residence again once it was interrupted.
  const protectionFrom = ptProtectionInterrupted(request)?.from;
  const longTermTime =
    protectionFrom || request.longTerm?.acceptedWorkPostings?.length
      ? timeResult(
          { ...request, trips: ptLongTermTrips(request), protectionFrom },
          renewal?.card,
        ).pathways[2]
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
          longTermResidence(ctx, longTermTime),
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
