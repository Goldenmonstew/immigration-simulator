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
} from '../../residence';
import type { ImmigrationEpisode, IsoDate, PersonTimeline } from '../../types';
import { countsForSkilledWorker, isSkilledWorker } from './shared';

const cutoff = cl.values.skilledWorkerTier2SalaryTransitionBefore.value;
const closure = cl.values.skilledWorkerTier2ClosureDate.value;
const asheTables = ['2', '2aa', '2a'];

export function rowEGoingRateTables(
  socCode: string | undefined,
  date: IsoDate,
) {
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
  return { rates, national, ashe };
}

export function rowEFields(
  timeline: PersonTimeline,
  episode: ImmigrationEpisode,
  date: IsoDate,
  tables: ReturnType<typeof rowEGoingRateTables>,
  belowFloor: boolean,
) {
  const { skilledWorkerRowE } = episode;
  const from = addYears(date, -cl.values.skilledWorkerQualifyingYears.value);
  const runStart = continuousRun(
    timeline,
    date,
    countsForSkilledWorker,
    (from, to) => countedGracePeriod(timeline, from, to),
  ).episodes[0].validFrom;
  const workPeriods = effectivePeriods(timeline).filter(
    ({ from, permission }) =>
      from >= runStart && from <= date && isSkilledWorker(permission),
  );
  const hasOldCos = (grant: ImmigrationEpisode) =>
    grant.sponsorshipCertificateDate !== undefined &&
    grant.sponsorshipCertificateDate <= closure;
  // SRC-792 Implementation preserves applications made before closure.
  // Only the first post-closure grant in this run can be a retained application.
  const firstAfterClosure = workPeriods.find(
    ({ permission }) => permission.validFrom > closure,
  )?.permission;
  const inWindow = workPeriods.filter(({ to }) => to >= from);
  const retainedTier2Grant = inWindow.some(
    ({ permission }) =>
      permission === firstAfterClosure && !hasOldCos(permission),
  )
    ? firstAfterClosure
    : undefined;
  const qualifyingPeriods = inWindow.filter(
    ({ permission }) =>
      permission.validFrom <= closure ||
      hasOldCos(permission) ||
      (permission === retainedTier2Grant &&
        permission.retainedTier2Application === true),
  );
  const applies = qualifyingPeriods.length > 0;
  // A later window cannot add work already covered by a No. Check for newly
  // effective grants that may supply Tier 2 work outside that confirmation.
  const carriesNo =
    skilledWorkerRowE?.qualifying === false &&
    skilledWorkerRowE.date >= closure &&
    skilledWorkerRowE.date < date &&
    qualifyingPeriods.every(({ from }) => from <= skilledWorkerRowE.date);
  const confirmed =
    applies && (skilledWorkerRowE?.date === date || carriesNo)
      ? skilledWorkerRowE
      : undefined;
  const qualifying = confirmed?.qualifying === true;
  // SW 24.3 row E concerns actual Tier 2 work. The current SOC selects the
  // going rate only after the applicant confirms the historical sponsorship.
  const { socCode } = episode;
  const { rates, national, ashe } = qualifying
    ? tables
    : { rates: [], national: undefined, ashe: undefined };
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
    retainedTier2Grant,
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
      !belowFloor &&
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
export function filterRowEEvidence(
  answer: NonNullable<ImmigrationEpisode['skilledWorkerRowE']>,
  fields: ReturnType<typeof rowEFields>,
) {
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
