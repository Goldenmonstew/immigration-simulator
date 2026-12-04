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

/** Screen with the current SOC. The applicant confirms the actual historical
 * sponsorship separately under SW 24.3 row E. */
export function couldMatchRowEOccupation(soc: string | undefined) {
  const historicalCodes: readonly string[] =
    cl.values.skilledWorkerSettlementRowEOccupations.value;
  return (
    soc !== undefined &&
    (historicalCodes.includes(soc) ||
      skilledWorkerTier2TransitionRates.rows.some(
        ({ previousSoc, currentSocs }) =>
          historicalCodes.includes(previousSoc) && currentSocs.includes(soc),
      ))
  );
}

export function rowEFields(
  timeline: PersonTimeline,
  episode: ImmigrationEpisode,
  date: IsoDate,
  couldUseRetainedGrant: () => boolean,
) {
  const { socCode, skilledWorkerRowE } = episode;
  const from = addYears(date, -cl.values.skilledWorkerQualifyingYears.value);
  // The timeline groups Tier 2 (General) and Skilled Worker together.
  const possibleTier2 = (grant: ImmigrationEpisode) =>
    isSkilledWorker(grant) &&
    (!grant.sponsorshipCertificateDate ||
      grant.sponsorshipCertificateDate <= closure);
  const candidates = effectivePeriods(timeline).filter(
    ({ from: start, to, permission }) =>
      start <= date && to >= from && possibleTier2(permission),
  );
  const runStart = candidates.length
    ? continuousRun(timeline, date, countsForSkilledWorker, (from, to) =>
        countedGracePeriod(timeline, from, to),
      ).episodes[0].validFrom
    : date;
  const possible = candidates.filter(({ from }) => from >= runStart);
  const legacy = possible.filter(
    ({ permission }) =>
      permission.validFrom <= closure ||
      permission.sponsorshipCertificateDate !== undefined,
  );
  // SRC-792 Implementation retained pre-closure applications. A later
  // permission start alone does not tell us when the application was made.
  const materialRetained =
    possible.length > 0 &&
    legacy.every(
      ({ permission }) =>
        permission.validFrom === closure &&
        !permission.sponsorshipCertificateDate,
    ) &&
    couldUseRetainedGrant();
  const qualifyingPeriods = materialRetained ? possible : legacy;
  // Later windows cannot add work already covered by a No. A newly
  // effective grant can provide Tier 2 work outside that confirmation.
  const carriesNo =
    skilledWorkerRowE?.qualifying === false &&
    skilledWorkerRowE.date >= closure &&
    skilledWorkerRowE.date < date &&
    qualifyingPeriods.every(({ from }) => from <= skilledWorkerRowE.date);
  const qualifyingNo =
    skilledWorkerRowE?.qualifying === false &&
    (skilledWorkerRowE.date === date || carriesNo);
  const retainedTier2Grants =
    materialRetained && !qualifyingNo
      ? new Set(possible.map(({ permission }) => permission))
      : new Set<ImmigrationEpisode>();
  const retained = [...retainedTier2Grants];
  const confirmedRetained = retained.some(
    (grant) => grant.retainedTier2Application === true,
  );
  const retainedTier2Unconfirmed =
    !confirmedRetained &&
    retained.some((grant) => grant.retainedTier2Application === undefined);
  const datedEvidence = skilledWorkerRowE?.date === date || carriesNo;
  const applies = materialRetained
    ? confirmedRetained ||
      qualifyingNo ||
      // Previously supplied evidence can resolve a comparison even if the
      // grant question is now unanswered. Keep it editable and shareable.
      (retainedTier2Unconfirmed &&
        datedEvidence &&
        skilledWorkerRowE?.qualifying === true)
    : legacy.length > 0;
  const confirmed = applies && datedEvidence ? skilledWorkerRowE : undefined;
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
    retainedTier2Grants,
    retainedTier2Unconfirmed,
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
