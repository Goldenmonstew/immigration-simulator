import {
  currentLaw2026_11 as cl,
  goingRates,
  nationalPayScaleBelowRqf6Occupations,
  nationalPayScaleOccupations,
  skilledWorkerTier2TransitionRates,
  skilledWorkerNationalRates,
} from '@uk-immigration/policy-data';
import type { SkilledWorkerNationalRate } from '@uk-immigration/policy-data';
import { addYears } from '../../dates';
import {
  continuousRun,
  countedGracePeriod,
  effectivePeriods,
  episodeOn,
} from '../../residence';
import type { ImmigrationEpisode, IsoDate, PersonTimeline } from '../../types';
import { countsForSkilledWorker, isSkilledWorker } from './shared';

const cutoff = cl.values.skilledWorkerTier2SalaryTransitionBefore.value;
const closure = cl.values.skilledWorkerTier2ClosureDate.value;
const asheTables = ['2', '2aa', '2a'];

export function skilledWorkerRowEFields(
  timeline: PersonTimeline,
  episode: ImmigrationEpisode,
  date: IsoDate,
) {
  const { socCode, skilledWorkerRowE } = episode;
  const current =
    isSkilledWorker(episode) && episodeOn(timeline, date) === episode;
  const from = current
    ? addYears(date, -cl.values.skilledWorkerQualifyingYears.value)
    : date;
  // The timeline groups Tier 2 (General) and Skilled Worker together.
  // A pre-closure CoS can support a later grant; a known post-closure CoS
  // rules it out. Without a CoS date the model uses the grant start.
  const couldBeTier2 = (grant: ImmigrationEpisode) =>
    isSkilledWorker(grant) &&
    grant.validFrom <= date &&
    grant.validTo >= from &&
    (grant.sponsorshipCertificateDate ?? grant.validFrom) <= closure;
  const candidates =
    current && timeline.episodes.some(couldBeTier2)
      ? effectivePeriods(timeline).filter(
          ({ from: start, to, permission }) =>
            start <= date && to >= from && couldBeTier2(permission),
        )
      : [];
  const runStart = candidates.length
    ? continuousRun(timeline, date, countsForSkilledWorker, (from, to) =>
        countedGracePeriod(timeline, from, to),
      ).episodes[0].validFrom
    : date;
  const possible = candidates.filter(({ from }) => from >= runStart);
  const applies = possible.length > 0;
  // Later windows cannot add pre-closure work already covered by a No.
  // A saved application can still produce a new grant after closure.
  const carriesNo =
    skilledWorkerRowE?.qualifying === false &&
    skilledWorkerRowE.date >= closure &&
    skilledWorkerRowE.date < date &&
    possible.every(({ from }) => from <= skilledWorkerRowE.date);
  const confirmed =
    applies && (skilledWorkerRowE?.date === date || carriesNo)
      ? skilledWorkerRowE
      : undefined;
  const qualifying = confirmed?.qualifying === true;
  const rates = qualifying ? qualifiesForTransitionTable(socCode, date) : [];
  const national = !qualifying
    ? undefined
    : nationalPayScaleOccupations.rows.some((r) => r.socCode === socCode)
      ? '3'
      : nationalPayScaleBelowRqf6Occupations.occupations.some(
            (r) => r.socCode === socCode,
          )
        ? '3a'
        : undefined;
  const ashe = qualifying
    ? asheTables
        .map((table) =>
          goingRates.rows.find(
            (rate) => rate.table === table && rate.socCode === socCode,
          ),
        )
        .find((rate) => rate !== undefined)
    : undefined;
  const fallback = !rates.some(
    (rate) => rate.previousSoc === confirmed?.transitionSoc,
  );
  const nationalRates: SkilledWorkerNationalRate[] =
    qualifying && fallback && national && socCode
      ? skilledWorkerNationalRates(socCode)
      : [];
  const selectedNationalRate: SkilledWorkerNationalRate | undefined =
    nationalRates.find(({ id }) => id === confirmed?.nationalPayRateId);
  return {
    applies,
    confirmed,
    qualifying,
    acceptsAllowances: qualifying && date < cutoff,
    rates,
    national,
    ashe,
    nationalRates,
    selectedNationalRate,
    nationalFte:
      !!selectedNationalRate && selectedNationalRate.basisHours === undefined,
    sameSponsor: qualifying && fallback && !national && ashe?.table === '2a',
    cappedPay:
      qualifying &&
      (confirmed?.weeklyHours ?? 0) >
        cl.values.skilledWorkerGeneralSalaryWeeklyHours.value,
  };
}

function qualifiesForTransitionTable(soc: string | undefined, date: IsoDate) {
  return soc && date < cutoff
    ? skilledWorkerTier2TransitionRates.rows.filter((rate) =>
        rate.currentSocs.some((code) => code === soc),
      )
    : [];
}

/** Keep inactive subanswers in the local draft and in the dated answer only
 * when they would be read again at its original date for this occupation. */
export function activeSkilledWorkerRowE(
  timeline: PersonTimeline,
  episode: ImmigrationEpisode,
  date: IsoDate,
) {
  const { skilledWorkerRowE: answer } = episode;
  if (
    answer?.qualifying === undefined ||
    !isSkilledWorker(episode) ||
    episodeOn(timeline, date) !== episode
  )
    return undefined;
  const fields = skilledWorkerRowEFields(timeline, episode, answer.date);
  if (!fields.applies) return undefined;
  if (!fields.qualifying)
    return { date: answer.date, qualifying: answer.qualifying };
  return {
    ...answer,
    transitionSoc: fields.rates.length ? answer.transitionSoc : undefined,
    eligibleAllowances: fields.acceptsAllowances
      ? answer.eligibleAllowances
      : undefined,
    cappedPay: fields.cappedPay ? answer.cappedPay : undefined,
    nationalPayRateId: fields.selectedNationalRate?.id,
    nationalFte: fields.nationalFte ? answer.nationalFte : undefined,
    sameSponsor: fields.sameSponsor ? answer.sameSponsor : undefined,
  };
}
