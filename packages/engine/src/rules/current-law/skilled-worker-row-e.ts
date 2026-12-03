import {
  currentLaw2026_11 as cl,
  goingRates,
  nationalPayScaleBelowRqf6Occupations,
  nationalPayScaleOccupations,
  skilledWorkerTier2TransitionRates,
  skilledWorkerNationalRates,
} from '@uk-immigration/policy-data';
import type { SkilledWorkerNationalRate } from '@uk-immigration/policy-data';
import type { ImmigrationEpisode, IsoDate } from '../../types';
import { isSkilledWorker } from './shared';

const cutoff = cl.values.skilledWorkerTier2SalaryTransitionBefore.value;
const asheTables = ['2', '2aa', '2a'];

export function skilledWorkerRowEFields(
  episode: ImmigrationEpisode,
  date: IsoDate,
) {
  const applies =
    isSkilledWorker(episode) &&
    episode.validFrom <= date &&
    date <= episode.validTo;
  const { socCode, skilledWorkerRowE } = episode;
  const confirmed =
    applies && skilledWorkerRowE?.date === date ? skilledWorkerRowE : undefined;
  const qualifying = confirmed?.qualifying === true;
  // Keep a prior date and answer together for comparison and editing.
  const hasPositiveAnswer = skilledWorkerRowE?.qualifying === true;
  const rates = qualifiesForTransitionTable(socCode, date);
  const national = nationalPayScaleOccupations.rows.some(
    (r) => r.socCode === socCode,
  )
    ? '3'
    : nationalPayScaleBelowRqf6Occupations.occupations.some(
          (r) => r.socCode === socCode,
        )
      ? '3a'
      : undefined;
  const ashe = asheTables
    .map((table) =>
      goingRates.rows.find(
        (rate) => rate.table === table && rate.socCode === socCode,
      ),
    )
    .find((rate) => rate !== undefined);
  const fallback = !rates.some(
    (rate) => rate.previousSoc === skilledWorkerRowE?.transitionSoc,
  );
  const nationalRates: SkilledWorkerNationalRate[] =
    hasPositiveAnswer && fallback && national && socCode
      ? skilledWorkerNationalRates(socCode)
      : [];
  const selectedNationalRate: SkilledWorkerNationalRate | undefined =
    nationalRates.find(({ id }) => id === skilledWorkerRowE?.nationalPayRateId);
  return {
    applies,
    confirmed,
    qualifying,
    acceptsAllowances: hasPositiveAnswer && date < cutoff,
    rates,
    national,
    ashe,
    nationalRates,
    selectedNationalRate,
    nationalFte:
      !!selectedNationalRate && selectedNationalRate.basisHours === undefined,
    sameSponsor:
      hasPositiveAnswer && fallback && !national && ashe?.table === '2a',
    cappedPay:
      hasPositiveAnswer &&
      (skilledWorkerRowE?.weeklyHours ?? 0) >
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
  episode: ImmigrationEpisode,
  date: IsoDate,
) {
  const { skilledWorkerRowE: answer } = episode;
  if (!answer || !skilledWorkerRowEFields(episode, date).applies)
    return undefined;
  const fields = skilledWorkerRowEFields(episode, answer.date);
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
