import {
  irelandFull2026_11 as full,
  irelandLtrTimelineSources,
  irelandLtrRenewalGapSource,
  irelandLtrPendingRenewalSource,
} from '@uk-immigration/policy-data/ireland';
import { addDays, addYears, daysBetween } from '../dates';
import { covidPermissionExpiry } from '../ireland';
import { HORIZON_YEARS, cardToRenew, renewedAfter } from '../pilot';
import type { IsoDate } from '../types';
import { all, character, mergePeriods, permissionValidity, registeredMonths } from './common';
import type {
  IrelandAssessment,
  IrelandCharacter,
  IrelandRegistration,
  IrelandResidencePeriod,
} from './common';
import { undueBurden } from './work';
import type { IrelandBurden } from './work';

const p = full.ltr.value;
const covidNotices = full.naturalisation.covidExtensions.value;
const covidExpiryCap = covidNotices[covidNotices.length - 1].expiringTo;

type LtrBasis =
  | 'gep'
  | 'csep'
  | 'legacy-employment'
  | 'employment-stamp4'
  | 'hosting'
  | 'hosting-stamp4'
  | 'public-sho-registrar'
  | 'multi-site-doctor'
  | 'ict'
  | 'other-excluded'
  | 'uncertain';

interface LtrRegistration extends IrelandResidencePeriod {
  /** Evidence applies to the original registration and assessed extension days. */
  covidExtensionEvidence?: {
    from: IsoDate;
    to: IsoDate;
    covered: boolean;
    /** Last assessed extension day. Older answers did not record this. */
    through?: IsoDate;
  };
  renewalGapEvidence?: RegistrationWindow & {
    registrationFrom: IsoDate;
    registrationTo: IsoDate;
    answer: (typeof LTR_RENEWAL_GAP_ANSWERS)[number];
  };
}

export const LTR_RENEWAL_GAP_ANSWERS = [
  'returned-on-new-permission',
  'in-state-without-permission',
  'in-state-unregistered-permission',
  'in-state-awaiting-renewal',
] as const;

interface LtrPrincipalRegistration extends LtrRegistration {
  basis: LtrBasis;
  /** Evidence of the qualifying underlying grant and corresponding Stamp/IRP. */
  evidence?: boolean;
}

interface LtrDependantRegistration extends LtrRegistration {
  /** When lawful residence as this principal's spouse or dependant began, or none. */
  dependentResidenceEvidence?: IrelandResidencePeriod & { starts: IsoDate | false };
}

export interface IrelandLtr {
  registeredPeriods?: LtrPrincipalRegistration[];
  councilRegisteredOn?: IsoDate;
  historicPublicDoctorEvidence?: boolean;
  employment?: 'employed' | 'self-employed' | 'unemployed';
  canContinueEmployment?: boolean;
  termsComplied?: boolean;
  pastBreachUnderReview?: boolean;
  /** On renewal, confirm the applicant's current LTR grant as principal or dependant. */
  validPermission?: boolean;
  residenceAndApplicationEvidence?: boolean;
  character?: IrelandCharacter;
  burden?: IrelandBurden;
  family?: {
    eligibleDependentRelationship?: boolean;
    principalHoldsLtr?: boolean;
    principalQualifyingPeriods?: LtrRegistration[];
    dependentRegisteredPeriods?: LtrDependantRegistration[];
  };
  /** If the applicant already holds LTR, provide post-grant conditions and renewal evidence. */
  maintenance?: {
    largestCalendarYearAbsenceDays?: number;
    tripsPermittedOrExceptionConfirmed?: boolean;
    workEffortsAndResidence?: boolean;
    /** Residence and, for principal applicants, work evidence from the previous LTR grant. */
    previousGrantYearsEvidence?: boolean;
    renewal?: boolean;
  };
  approvalLetterOn?: IsoDate;
  feePaidOn?: IsoDate;
  familyOrRenewalFeeConfirmed?: boolean;
}

export function ltrDependentResidenceStart(period: Partial<LtrDependantRegistration>) {
  const evidence = period.dependentResidenceEvidence;
  if (evidence && evidence.from === period.from && evidence.to === (period.to || undefined))
    return evidence.starts;
  return undefined;
}

type RegistrationWindow = { from: IsoDate; to: IsoDate };
interface LtrEvidenceScope {
  automatic?: RegistrationWindow;
  pending?: RegistrationWindow;
  dependentResidence?: boolean;
  readsAutomatic?: boolean;
}

export function ltrRenewalGapEvidence(
  period: Partial<LtrRegistration>,
  scope: LtrEvidenceScope | undefined,
) {
  if (!scope?.pending) return undefined;
  const evidence = period.renewalGapEvidence;
  if (
    evidence &&
    evidence.registrationFrom === period.from &&
    evidence.registrationTo === period.to &&
    evidence.from === scope.pending.from &&
    evidence.to === scope.pending.to
  )
    return {
      registrationFrom: evidence.registrationFrom,
      registrationTo: evidence.registrationTo,
      from: evidence.from,
      to: evidence.to,
      answer: evidence.answer,
    };
  return undefined;
}

export function ltrCovidCoverage(
  period: Partial<LtrRegistration>,
  scope: LtrEvidenceScope | undefined,
) {
  if (!scope?.readsAutomatic || !scope.automatic) return undefined;
  const evidence = period.covidExtensionEvidence;
  if (
    !evidence?.through ||
    evidence.from !== period.from ||
    evidence.to !== period.to ||
    evidence.through < scope.automatic.from
  )
    return undefined;
  const through = evidence.through < scope.automatic.to
    ? evidence.through
    : scope.automatic.to;
  return { from: evidence.from, to: evidence.to, covered: evidence.covered, through };
}

function principalPeriodFacts(data: IrelandLtr, period: LtrPrincipalRegistration) {
  let { from, evidence } = period;
  if (period.basis === 'public-sho-registrar') {
    evidence = all(
      evidence,
      data.historicPublicDoctorEvidence,
      from < p.doctorTransition ? true : undefined,
      data.councilRegisteredOn ? true : undefined,
    );
    if (data.councilRegisteredOn && data.councilRegisteredOn > from)
      from = data.councilRegisteredOn;
  }
  if (
    evidence !== false &&
    (period.basis === 'multi-site-doctor' || period.basis === 'uncertain')
  )
    evidence = undefined;
  return { from, evidence };
}

function registrationWindows(
  period: LtrRegistration & { basis?: LtrBasis },
  timeline: readonly (LtrRegistration & { basis?: LtrBasis })[],
  day: IsoDate,
): LtrEvidenceScope {
  const expiry = period.to;
  if (
    !period.from || !expiry || expiry < period.from || expiry >= day ||
    expiry < covidNotices[0].expiringFrom || expiry > covidExpiryCap
  )
    return {};
  const from = addDays(expiry, 1);
  if (from >= day) return {};
  let nextStart: IsoDate | undefined;
  for (const next of timeline) {
    if (!next.from || (next.to && next.to < next.from)) continue;
    const sameBasis = next.basis === period.basis;
    // Contained evidence of the same permission does not replace it. A
    // covering record already supplies the days after the shorter record.
    if (
      sameBasis && next.from <= period.from && (!next.to || next.to > expiry)
    )
      return {};
    if (
      next.from <= period.from ||
      (sameBasis && next.to && next.to <= expiry)
    )
      continue;
    if (nextStart === undefined || next.from < nextStart) nextStart = next.from;
  }
  if (nextStart && nextStart <= from) return {};
  const lastDay = addDays(nextStart && nextStart < day ? nextStart : day, -1);
  const end = covidPermissionExpiry(expiry, day);
  const to = end < lastDay ? end : lastDay;
  return {
    automatic: to >= from ? { from, to } : undefined,
    // SRC-398 and SRC-567: registration and lawful presence on a renewal
    // receipt are distinct. The latter's LTR treatment is open (PD-555).
    pending: end === covidExpiryCap && lastDay > covidExpiryCap
      ? { from: addDays(covidExpiryCap, 1), to: lastDay }
      : undefined,
  };
}

const overlaps = (range: IrelandResidencePeriod, other: RegistrationWindow) =>
  range.from <= other.to && (!range.to || range.to >= other.from);

function ltrWindows(
  period: LtrRegistration,
  scope: LtrEvidenceScope,
  from = period.from,
) {
  if (!from || (period.to && from > period.to)) return [];
  return [{ from, to: period.to }, scope.automatic, scope.pending].filter(
    (range) => range !== undefined,
  );
}

/** The engine and questionnaire use the same windows for each dated answer. */
export function ltrEvidenceScopes(
  data: IrelandLtr,
  day: IsoDate,
  paths: { principal?: boolean; family?: boolean },
) {
  const scopes = {
    registeredPeriods: new Map<object, LtrEvidenceScope>(),
    principalQualifyingPeriods: new Map<object, LtrEvidenceScope>(),
    dependentRegisteredPeriods: new Map<object, LtrEvidenceScope>(),
  };
  if (paths.principal) {
    const timeline = data.registeredPeriods ?? [];
    for (const period of timeline) {
      if (
        !period.basis || period.basis === 'ict' ||
        period.basis === 'other-excluded'
      )
        continue;
      const { from, evidence } = principalPeriodFacts(data, period);
      if (evidence === false || (period.to && from > period.to)) continue;
      const scope = registrationWindows(period, timeline, day);
      scopes.registeredPeriods.set(period, { ...scope, readsAutomatic: !!scope.automatic });
    }
  }
  if (!paths.family) return scopes;

  const sponsor = data.family?.principalQualifyingPeriods;
  const dependant = data.family?.dependentRegisteredPeriods;
  if (!sponsor?.length || !dependant?.length) return scopes;

  const lastDay = addDays(day, -1);
  const sponsorPlans = sponsor.map((period) => ({
    period,
    scope: registrationWindows(period, sponsor, day),
  }));
  const sponsorWindows = mergePeriods(
    sponsorPlans.flatMap(({ period, scope }) => ltrWindows(period, scope)),
    lastDay,
  );
  const dependantWindows = mergePeriods(
    dependant.flatMap((period) => {
      const scope = registrationWindows(period, dependant, day);
      const relevant = (range?: IrelandResidencePeriod) =>
        !!range && sponsorWindows.some((other) => overlaps(range, other));
      if (!ltrWindows(period, scope).some(relevant)) return [];

      const starts = ltrDependentResidenceStart(period);
      const from = starts && starts > period.from ? starts : period.from;
      const windows = starts === false ? [] : ltrWindows(period, scope, from);
      const automatic = windows.length && relevant(scope.automatic)
        ? scope.automatic
        : undefined;
      scopes.dependentRegisteredPeriods.set(period, {
        dependentResidence: true,
        automatic,
        pending: windows.length && relevant(scope.pending) ? scope.pending : undefined,
        readsAutomatic: !!starts && !!automatic,
      });
      return windows;
    }),
    lastDay,
  );
  for (const { period, scope } of sponsorPlans) {
    const relevant = (range?: IrelandResidencePeriod) =>
      !!range && dependantWindows.some((other) => overlaps(range, other));
    const automatic = relevant(scope.automatic) ? scope.automatic : undefined;
    scopes.principalQualifyingPeriods.set(period, {
      automatic,
      pending: relevant(scope.pending) ? scope.pending : undefined,
      readsAutomatic: !!automatic,
    });
  }
  return scopes;
}

function addExtension(
  period: LtrRegistration,
  scope: LtrEvidenceScope | undefined,
  qualified: boolean,
  certain: IrelandResidencePeriod[],
  possible: IrelandResidencePeriod[],
) {
  if (!scope?.automatic) return false;
  const { from, to } = scope.automatic;
  const coverage = ltrCovidCoverage(period, scope);
  if (coverage?.covered && qualified) certain.push({ from, to: coverage.through });
  const possibleFrom = coverage?.covered === false
    ? addDays(coverage.through, 1)
    : from;
  if (possibleFrom > to) return false;
  possible.push({ from: possibleFrom, to });
  return true;
}

function reckonableMonths(
  certain: readonly IrelandResidencePeriod[],
  possible: readonly IrelandResidencePeriod[],
  day: IsoDate,
) {
  return registeredMonths(certain, day, p.months) === true
    ? true
    : registeredMonths(possible, day, p.months) === false
      ? false
      : undefined;
}

function covidDetail(a: IrelandAssessment, considered: boolean) {
  return considered
    ? a.L(
        ' 按各公告的生效时间核对 COVID 自动延期，延期沿用原许可条件。仅凭未确认的延期才可能达到门槛时，结果为待确认（PD-555）。',
        ' COVID automatic extensions follow each notice and the terms of the original permission. If the threshold can only be reached using unconfirmed extension time, the result is unknown (PD-555).',
      )
    : '';
}

type RenewalGapFacts = { possible: RegistrationWindow[]; excluded: boolean; receipt: boolean };

function addRenewalGap(
  facts: RenewalGapFacts,
  period: LtrRegistration,
  scope: LtrEvidenceScope | undefined,
) {
  if (!scope?.pending) return;
  const answer = ltrRenewalGapEvidence(period, scope)?.answer;
  if (answer === undefined || answer === 'in-state-awaiting-renewal') {
    facts.possible.push(scope.pending);
    facts.receipt ||= answer === 'in-state-awaiting-renewal';
  } else {
    facts.excluded = true;
  }
}

function pendingRenewalDetail(
  a: IrelandAssessment,
  relevant: boolean,
  excluded: boolean,
  receipt: boolean,
) {
  const exclusion = excluded ? a.L(
    ' 已确认整段离境后持新许可返爱，或留境但无有效合格 IRP／护照章且未凭续签回执等候的登记空档，不计入 LTR。',
    ' A confirmed gap spent abroad before returning with a new permission, or in Ireland without a valid qualifying IRP or passport stamp and without a pending renewal receipt, is excluded from LTR.',
  ) : '';
  if (relevant && receipt) return exclusion + a.L(
    ' 最后一次自动延期后的登记空档可能决定门槛。符合司法部声明条件的雇员可凭续签回执合法留境等候，但 ISD 未说明这段时间能否计入 LTR（PD-555）。',
    ' A registration gap after the final automatic extension may determine the outcome. Employees covered by the Department of Justice statement can stay lawfully while awaiting renewal with a receipt. ISD has not specified whether that wait counts for LTR (PD-555).',
  );
  if (!relevant) return exclusion;
  return exclusion + a.L(
        ' 门槛可能取决于最后一次自动延期结束后的登记空档。现有资料无法区分凭及时递交的 IRP 续签回执留境等候处理，或离境后持新许可返回。等候期间能否计入 LTR 也待确认（PD-555）。',
        ' The threshold may depend on a registration gap after the final automatic extension. The answers cannot distinguish staying in Ireland while awaiting a timely IRP renewal with a receipt from leaving and returning with a new permission. Whether time spent awaiting renewal counts for LTR is also unknown (PD-555).',
      );
}

/**
 * The first day the registration counted for certain reaches the LTR months
 * (SRC-398 Conditions and Eligibility; ltr.months), as the other Irish
 * clocks count it: one without an end continues, the last one is renewed
 * when its date passes, and one with another after it stops there. Partial
 * months of split periods count once they certainly make up a month.
 * Registration yet to start counts from its start, within the horizon of
 * the other Irish clocks.
 */
function reachedOn(certain: readonly IrelandResidencePeriod[], day: IsoDate) {
  const reached = (date: IsoDate) =>
    registeredMonths(certain, date, p.months) === true;
  let late = addYears(day, HORIZON_YEARS);
  if (!reached(late)) return undefined;
  let early = day;
  while (daysBetween(early, late) > 1) {
    const middle = addDays(early, Math.floor(daysBetween(early, late) / 2));
    if (reached(middle)) late = middle;
    else early = middle;
  }
  return late;
}

const excludedBasis = ({ basis }: LtrPrincipalRegistration) =>
  basis === 'ict' || basis === 'other-excluded';

/**
 * The principal's last registration, when projections take it as renewed on
 * time: the date on the IRP is when to renew it (task 273). On an excluded
 * basis its renewal would not count either.
 */
export const ltrCardToRenew = (data: IrelandLtr, day: IsoDate) =>
  cardToRenew(data.registeredPeriods ?? [], day, (p) => !excludedBasis(p));

function principalResidence(a: IrelandAssessment, data: IrelandLtr) {
  const certain: IrelandResidencePeriod[] = [];
  const possible: IrelandResidencePeriod[] = [];
  const gap: RenewalGapFacts = { possible: [], excluded: false, receipt: false };
  const scopes = ltrEvidenceScopes(data, a.day, { principal: true }).registeredPeriods;
  let specialStatus: boolean | undefined;
  let special = false;
  let consideredExtensions = false;
  // Why no date can be projected: evidence left blank.
  let evidenceBlank = false;
  const timeline = data.registeredPeriods ?? [];
  const renewed = ltrCardToRenew(data, a.day);
  for (const period of timeline) {
    if (excludedBasis(period)) continue;
    const { from, evidence } = principalPeriodFacts(data, period);
    // A Multi-Site doctor or uncertain basis stays unconfirmed either way.
    const confirmable =
      period.basis !== 'multi-site-doctor' && period.basis !== 'uncertain';
    evidenceBlank ||= confirmable && period.evidence === undefined &&
      evidence === undefined;
    // Registration from the assessment day on counts towards the projection
    // only (the months on the day end the day before); C02 reads what has
    // started.
    if (
      period.from < a.day &&
      (period.basis === 'hosting' ||
        period.basis === 'hosting-stamp4' ||
        period.basis === 'public-sho-registrar' ||
        period.basis === 'multi-site-doctor')
    ) {
      special = true;
      specialStatus =
        evidence === true || specialStatus === true ? true : evidence;
    }
    const to = period === renewed ? undefined : period.to;
    if (evidence === true) certain.push({ from, to });
    if (evidence !== false) possible.push({ from, to });
    const scope = scopes.get(period);
    if (addExtension(period, scope, evidence === true, certain, possible))
      consideredExtensions = true;
    addRenewalGap(gap, period, scope);
  }
  const met = data.registeredPeriods === undefined
    ? undefined
    : reckonableMonths(certain, possible, a.day);
  const pendingRenewal = met === false && gap.possible.length > 0 &&
    registeredMonths([...possible, ...gap.possible], a.day, p.months) !== false;
  // Short on the assessment day with nothing left to confirm: the day the
  // registration counted for certain gets there. Time that only unconfirmed
  // registration, extensions or a gap would make up later stays unknown and
  // undated, as on the residence clocks.
  const short = met === false && !pendingRenewal;
  const reached = short ? reachedOn(certain, a.day) : undefined;
  // Counting unconfirmed time too may get there sooner. Only said; the date
  // and status stay those of the time counted for certain.
  const sooner = reached && reachedOn([...possible, ...gap.possible], a.day);
  // A sooner date that rests on the gap after the last extension is open on
  // PD-555 as well.
  const soonerByGap = !!sooner && sooner < reached && gap.possible.length > 0 &&
    reachedOn(possible, a.day) !== sooner;
  // Not reached for certain: partial months of split confirmed registration
  // may still make up the last month, with no settled count (PD-335), or
  // only unconfirmed time may.
  const horizon = addYears(a.day, HORIZON_YEARS);
  const partial = short && !reached &&
    registeredMonths(certain, horizon, p.months) === undefined;
  const unconfirmed = short && !reached && !partial && registeredMonths(
    [...possible, ...gap.possible],
    horizon,
    p.months,
  ) !== false;
  const residenceCheck = a.timeRequirement(
    'C01',
    pendingRenewal || partial || unconfirmed ? undefined : met,
    a.L(
      `须累计 ${p.months} 个月合格 Stamp 1／4 登记；按 IRP 或护照章有效期去重，空档不计。ICT、家庭等基础不可替代合格就业许可（PD-335）。`,
      `Accumulate ${p.months} months of qualifying Stamp 1 or 4 registration, deduplicating IRP or stamp periods and excluding gaps. ICT, family and other excluded bases do not substitute for employment permission (PD-335).`,
    ) + covidDetail(a, consideredExtensions) +
    pendingRenewalDetail(a, pendingRenewal, gap.excluded, gap.receipt) +
    (reached
      ? a.L(
          ` 按所填登记计算（未填结束日的视为继续），最早 ${reached} 满 ${p.months} 个月。`,
          ` Counting the registration as entered, with no end date taken as continuing, the ${p.months} months are complete on ${reached}.`,
        ) + (renewed ? renewedAfter(a.L, renewed.to) : '') +
        (sooner && sooner < reached
          ? a.L(
              ` 算上尚未确认的登记、延期或空档，最早可能在 ${sooner} 满足。`,
              ` Counting registration, extensions or gaps not yet confirmed as well, they may be complete as early as ${sooner}.`,
            )
          : '')
      : partial
        ? a.L(
            ` 按所填登记，已确认的登记日后能否满 ${p.months} 个月，取决于分段登记的零头天数怎样折成整月；折算口径未定（PD-335），结果待确认。`,
            ` Counting the registration as entered, whether the confirmed registration later makes up the ${p.months} months depends on how the partial months of split periods are counted, which is not settled (PD-335), so the result is unknown.`,
          )
      : unconfirmed
        ? a.L(
            ` 日后只有算上尚未确认的登记、延期或空档才可能满 ${p.months} 个月，结果待确认。`,
            ` Only registration, extensions or gaps not yet confirmed could make up the ${p.months} months later, so the result is unknown.`,
          )
        : '') +
    (short && !reached && evidenceBlank
      ? a.L(
          ' 有登记未答是否有该许可及对应 Stamp／IRP 的证明，只算作未确认时段，不用于推算日期；有证明的请答「是」。',
          ' Registration with no answer on evidence of the grant and matching stamp or IRP counts only as unconfirmed time and is not used for the date. Answer Yes where you have the evidence.',
        )
      : ''),
    ['PD-335', ...(consideredExtensions || pendingRenewal ? ['PD-555'] : [])],
    reached,
  );
  // Listed although C01 is not unknown: the date it gives stands.
  if (soonerByGap) residenceCheck.pendingDetails = ['PD-555'];
  if (consideredExtensions)
    residenceCheck.sources = [
      ...residenceCheck.sources,
      ...irelandLtrTimelineSources,
    ];
  if (pendingRenewal) residenceCheck.sources.push(irelandLtrPendingRenewalSource);
  if (gap.excluded) residenceCheck.sources.push(irelandLtrRenewalGapSource);
  if (special)
    a.add(
      'C02',
      specialStatus,
      a.L(
        `Hosting Agreement 时段可按符合条件的组合计。旧公立医院医师须确认 ${p.doctorTransition} 前的过渡依据及 Medical Council 注册日。多地点 GEP 医生的许可算不算，ISD 没有写明。`,
        `Qualifying Hosting Agreement combinations may count. Historic public hospital doctors need evidence of the transition before ${p.doctorTransition} and their Medical Council registration date. ISD does not say whether Multi-Site GEP doctors’ permissions count.`,
      ),
      ['PD-335'],
      false,
    );
}

function familyTimeline(
  timeline: readonly LtrDependantRegistration[],
  scopes: ReadonlyMap<object, LtrEvidenceScope>,
  dependant: boolean,
) {
  const certain: IrelandResidencePeriod[] = [];
  const possible: IrelandResidencePeriod[] = [];
  const gap: RenewalGapFacts = { possible: [], excluded: false, receipt: false };
  let consideredExtensions = false;
  let hasDependantEvidence = false;
  for (const period of timeline) {
    const scope = scopes.get(period);
    const starts = scope?.dependentResidence ? ltrDependentResidenceStart(period) : undefined;
    const from = starts && starts > period.from ? starts : period.from;
    if (starts !== undefined) hasDependantEvidence = true;
    if (starts === false || (period.to && from > period.to)) continue;
    const qualified = !dependant || !!starts;
    if (qualified) certain.push({ from, to: period.to });
    possible.push({ from, to: period.to });
    if (addExtension(period, scope, qualified, certain, possible))
      consideredExtensions = true;
    addRenewalGap(gap, period, scope);
  }
  return { certain, possible, gap, consideredExtensions, hasDependantEvidence };
}

function overlappingRegistrations(
  dependent: readonly IrelandResidencePeriod[],
  principal: readonly IrelandResidencePeriod[],
  day: IsoDate,
) {
  const overlaps: IrelandResidencePeriod[] = [];
  for (const applicant of dependent) {
    for (const sponsor of principal) {
      const from = applicant.from > sponsor.from ? applicant.from : sponsor.from;
      const to = [applicant.to ?? day, sponsor.to ?? day].sort()[0];
      if (from <= to) overlaps.push({ from, to });
    }
  }
  return overlaps;
}

export function longTermResidence(
  a: IrelandAssessment,
  family: boolean,
  data: IrelandLtr,
  inState: boolean | undefined,
  renewal: boolean,
  registration: IrelandRegistration | undefined,
) {
  const { add, L, day } = a;
  if (!family && !renewal) {
    principalResidence(a, data);
    add(
      'C03',
      all(
        inState,
        data.validPermission,
        data.employment === undefined
          ? undefined
          : data.employment === 'employed',
        data.canContinueEmployment,
      ),
      L(
        '在共和国合法递交，并在办理中及之后持续受雇。自雇不符合主申要求。',
        'File while lawfully in the State and remain employed during and after the application. Self-employment does not qualify for the principal route.',
      ),
    );
  }
  const validPermission = all(
    data.validPermission,
    registration?.validPermission === undefined ? true : permissionValidity(registration),
  );
  add(
    'C04',
    renewal ? all(
      validPermission,
      data.pastBreachUnderReview ? undefined : data.termsComplied ?? true,
      registration?.passportValid ?? true,
      registration?.addressCurrent ?? true,
      registration?.checklistComplete ?? true,
    ) : all(
      data.validPermission,
      data.pastBreachUnderReview ? undefined : data.termsComplied,
      data.residenceAndApplicationEvidence,
    ),
    renewal ? L(
      '核对现有 LTR 许可、登记和当前许可所附条件。上一许可期的证明见「LTR 获批后居住和续期」一项。',
      'Check the existing LTR permission, registration and any conditions of the current grant. See "LTR residence after grant and renewal" for evidence from the previous grant.',
    ) : L(
      '核对有效许可、历次合规、表格、护照与登记、就业／依亲和实际居住材料。',
      'Check permission, compliance, form, passports and registration, work or dependency and actual residence evidence.',
    ),
    ['PD-321', 'PD-335'],
  );
  if (!renewal || data.burden) add(
    'C05',
    undueBurden(data.burden, true),
    L(
      'PRSI 给付与非保险福利分开。非保险或经收入评估福利须按个案核对（PD-333）。',
      'Distinguish PRSI-based payments from non-contributory benefits. Non-contributory or means-tested benefits need individual review (PD-333).',
    ),
    ['PD-333'],
  );
  if (!renewal || data.character) add(
    'C06',
    character(data.character),
    L(
      '须如实披露定罪和未决起诉。等待庭审期间暂缓；其他影响由 ISD 判断。',
      'Disclose convictions and pending prosecutions. A pending trial puts the case on hold. ISD assesses other effects.',
    ),
  );
  if (family) {
    const f = data.family;
    let qualifyingHistory: boolean | undefined = renewal ? true : undefined;
    let consideredExtensions = false;
    let pendingRenewal = false;
    let excludedGap = false;
    let receipt = false;
    let showDependantEvidence = false;
    if (
      !renewal &&
      f?.dependentRegisteredPeriods &&
      f.principalQualifyingPeriods
    ) {
      const scopes = ltrEvidenceScopes(data, day, { family: true });
      const dependent = familyTimeline(f.dependentRegisteredPeriods, scopes.dependentRegisteredPeriods, true);
      const principal = familyTimeline(f.principalQualifyingPeriods, scopes.principalQualifyingPeriods, false);
      consideredExtensions =
        dependent.consideredExtensions || principal.consideredExtensions;
      excludedGap = dependent.gap.excluded || principal.gap.excluded;
      receipt = dependent.gap.receipt || principal.gap.receipt;
      qualifyingHistory = reckonableMonths(
        overlappingRegistrations(dependent.certain, principal.certain, day),
        overlappingRegistrations(dependent.possible, principal.possible, day),
        day,
      );
      pendingRenewal = qualifyingHistory === false &&
        (dependent.gap.possible.length > 0 || principal.gap.possible.length > 0) &&
        registeredMonths(
          overlappingRegistrations(
            [...dependent.possible, ...dependent.gap.possible],
            [...principal.possible, ...principal.gap.possible],
            day,
          ),
          day,
          p.months,
        ) !== false;
      showDependantEvidence = dependent.hasDependantEvidence || qualifyingHistory === undefined ||
        pendingRenewal;
      if (pendingRenewal) qualifyingHistory = undefined;
    }
    const familyCheck = add(
      'C07',
      all(
        inState,
        renewal ? validPermission : data.validPermission,
        f?.eligibleDependentRelationship,
        f?.principalHoldsLtr,
        qualifyingHistory,
      ),
      renewal ? L(
        '核对依亲关系仍适用及担保人仍持 LTR Stamp 4。上一许可期的居住证明见「LTR 获批后居住和续期」一项（PD-335）。',
        'Check that the family relationship still qualifies and that the principal still holds LTR Stamp 4. See "LTR residence after grant and renewal" for residence evidence from the previous grant (PD-335).',
      ) : L(
        `主申请人须持 LTR Stamp 4，家属在同一合格期间合法登记累计 ${p.months} 个月，且在境内递交（PD-335）。`,
        `The principal must hold LTR Stamp 4. The dependant needs ${p.months} months of lawful overlapping registration and must apply in the State (PD-335).`,
      ) + (showDependantEvidence ? L(
        ' 只计算家属以该主申请人的配偶或受抚养家属身份在爱尔兰合法居住的时段。缺少该身份的时段证明且会影响门槛时，结果为待确认。',
        ' Only lawful residence in Ireland as this principal’s spouse or dependant counts. If missing evidence of that status could affect the threshold, the result is unknown.',
      ) : '') + covidDetail(a, consideredExtensions) +
      pendingRenewalDetail(a, pendingRenewal, excludedGap, receipt),
      ['PD-335', ...(consideredExtensions || pendingRenewal ? ['PD-555'] : [])],
    );
    if (showDependantEvidence)
      familyCheck.sources = [...familyCheck.sources, {
        srcId: 'SRC-398',
        locator: 'Introduction; Can my spouse/dependent apply for Long Term Residence?, item 2',
      }];
    if (consideredExtensions)
      familyCheck.sources = [...familyCheck.sources, ...irelandLtrTimelineSources];
    if (pendingRenewal) familyCheck.sources.push(irelandLtrPendingRenewalSource);
    if (excludedGap) familyCheck.sources.push(irelandLtrRenewalGapSource);
  }
  const m = data.maintenance;
  if (m || renewal) {
    const hasTravelEvidence = m?.largestCalendarYearAbsenceDays !== undefined ||
      m?.tripsPermittedOrExceptionConfirmed !== undefined;
    const travel =
      m?.largestCalendarYearAbsenceDays === undefined
        ? m?.tripsPermittedOrExceptionConfirmed
        : m.largestCalendarYearAbsenceDays <= p.travelDays
          ? m.tripsPermittedOrExceptionConfirmed
          : m.tripsPermittedOrExceptionConfirmed === true
            ? true
            : undefined;
    add(
      'C08',
      all(
        renewal && !hasTravelEvidence ? true : travel,
        renewal ? family || (m?.workEffortsAndResidence ?? true) : m?.workEffortsAndResidence,
        renewal ? m?.previousGrantYearsEvidence : true,
      ),
      L(
        `主申准许通常 ${p.grantYears} 年。获批后一般每历年出境不超过 ${p.travelDays} 日，并核原因、就业努力与续期材料（PD-334、PD-335）。`,
        `The principal grant usually lasts ${p.grantYears} years. After grant, general guidance allows ${p.travelDays} days absent per calendar year. Check the purpose, employment efforts and renewal evidence (PD-334, PD-335).`,
      ),
      ['PD-334', 'PD-335'],
      renewal,
    );
  }
  const deadline =
    data.approvalLetterOn && addDays(data.approvalLetterOn, p.payDays);
  const feeKnown =
    (!family && !renewal) || data.familyOrRenewalFeeConfirmed === true;
  add(
    'C09',
    !feeKnown || !deadline
      ? undefined
      : data.feePaidOn
        ? data.feePaidOn >= data.approvalLetterOn! && data.feePaidOn <= deadline
        : day > deadline
          ? false
          : undefined,
    L(
      feeKnown
        ? `批准费 €${p.fee}，在批准信后 ${p.payDays} 日内支付${deadline ? `（${deadline}）` : ''}，IRP 登记费另核。`
        : '家属和续期的批准费按来函确认（PD-335）。',
      feeKnown
        ? `Approval fee €${p.fee}, due within ${p.payDays} days of the letter${deadline ? ` (${deadline})` : ''}. Check the IRP fee separately.`
        : 'Confirm the approval fee for dependants or renewals from the official letter (PD-335).',
    ),
    !feeKnown ? ['PD-335'] : undefined,
    false,
  );
  add(
    'C10',
    true,
    L(
      'LTR 没有独立语言、公民考试、体检、私保或住房面积门槛。住址仍用于居住与登记。',
      'LTR has no separate language, civics, medical exam, private insurance or housing size requirement. Address is used as evidence and for registration.',
    ),
    undefined,
    false,
  );
}
