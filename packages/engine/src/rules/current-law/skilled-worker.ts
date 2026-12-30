import {
  currentLaw2026_11 as cl,
  goingRates,
  healthAndCareAsheOccupations,
  immigrationSalaryListHc590,
  immigrationSalaryListOccupations,
  nationalPayScaleBelowRqf6Occupations,
  nationalPayScaleOccupations,
  skilledWorkerTier2TransitionRates,
  skilledWorkerNationalPaySource,
  table3DirectPayOccupations,
} from '@uk-immigration/policy-data';
import { addDays, addMonths, addYears, fullYears } from '../../dates';
import {
  applicationLocationIssue,
  continuousRun,
  episodeOn,
  finalGrant,
  currentResidence,
  permissionChanges,
  recordedEnd,
  replaceSuperseded,
  settledBy,
  timelineAtFiling,
} from '../../residence';
import type { CurrentResidence } from '../../residence';
import { defineRule, runRule, textFor } from '../../rule';
import type { Lang } from '../../rule';
import { gbp } from '../es-contribution';
import { clEnglish, clKol } from './english';
import { skilledWorkerChildBirth } from './skilled-worker-child-birth';
import {
  filterRowEEvidence,
  rowEFields,
  rowEGoingRateTables,
} from './skilled-worker-row-e';
import {
  bothHold,
  childFiling,
  ifPrincipalMeets,
  isToday,
  jointApplication,
  noJointApplication,
  principalApplications,
  principalFrom,
  principalNext,
  principalLacks,
  principalLaw,
  principalOpen,
  principalSettlesHow,
  principalToConfirm,
  restsOn,
  takenAsSettled,
  takenAsSettledText,
} from './dependants';
import type { SettlesFirst } from './dependants';
import type { GoingRate } from '@uk-immigration/policy-data';
import type {
  ImmigrationEpisode,
  IsoDate,
  PersonTimeline,
  PrincipalApplication,
  Rule,
  RuleContext,
  RuleId,
  RuleOutcome,
  RuleResult,
  SkilledWorkerFiveYear,
  SkilledWorkerFiveYearFiling,
} from '../../types';
import {
  crResidenceSources,
  residenceAssumptions,
  residenceCompleted,
  residencePending,
  section3CAssumptions,
  RULE_SET,
  absenceAssumption,
  countsForPartner,
  countsForSkilledWorker,
  isSkilledWorker,
  isSkilledWorkerDependant,
  isSkilledWorkerPartner,
  olderRouteHint,
  partnerPeriodAssumption,
  partnerPeriodSources,
  soonerPeriod,
  onSkilledWorker,
  onSkilledWorkerChild,
  onSkilledWorkerPartner,
  usesSkilledWorkerChildBirth,
  selectsSkilledWorkerSettledChild,
} from './shared';

/**
 * Start of the continuous SW 21.2 period ending on the simulation date, while
 * on Skilled Worker.
 */
export function skilledWorkerResidence(
  { timeline, simulationDate }: RuleContext,
  notBefore?: IsoDate,
  years = cl.values.skilledWorkerQualifyingYears.value,
): CurrentResidence | undefined {
  if (!onSkilledWorker(timeline, simulationDate)) return undefined;
  return currentResidence(
    timeline,
    simulationDate,
    countsForSkilledWorker,
    years,
    { appliesOn: isSkilledWorker, notBefore },
  );
}

export const clSwResidence5Y = defineRule(
  {
    id: 'CL-SW-RESIDENCE-5Y',
    ruleSetId: RULE_SET,
    title: `Skilled Worker 定居的 ${cl.values.skilledWorkerQualifyingYears.value} 年连续合格居留`,
    titleEn: `${cl.values.skilledWorkerQualifyingYears.value} years of continuous qualifying residence for Skilled Worker settlement`,
    sources: [
      { srcId: 'SRC-004', locator: 'SW 21.1' },
      { srcId: 'SRC-004', locator: 'SW 21.2' },
      { srcId: 'SRC-004', locator: 'SW 22.1' },
      { srcId: 'SRC-814', locator: 'APP SW11, SW 21.1(a), SW 21.4, pp16–17' },
      ...crResidenceSources,
    ],
    pendingDetails: [],
  },
  (ctx) => {
    const reformed =
      onSkilledWorker(ctx.timeline, ctx.simulationDate) &&
      skilledWorkerFiveYearReformed(ctx);
    // Rows A and B count Skilled Worker permission in their jobs only
    // (SW 21.2–21.3); the SW 21.4 routes are for rows C and D (review221-1
    // suggestion).
    const basis = reformed ? fiveYearBasis(ctx) : undefined;
    return swResidence(
      ctx,
      cl.values.skilledWorkerQualifyingYears.value,
      [],
      reformed,
      basis?.rowsAB ? basis : undefined,
    );
  },
);

/**
 * SW 21.1 and SW 22.1 over `years`, on the SW 21.2 routes, which HC 791
 * renumbers SW 21.4 (`hc791`). On rows A and B under HC 791 (`rowsAB`), the
 * period is Skilled Worker permission in their jobs, from its start.
 */
function swResidence(
  ctx: RuleContext,
  years: number,
  notes: string[] = [],
  hc791 = false,
  rowsAB?: { date: IsoDate; occupationStart: IsoDate },
): Omit<RuleResult, 'sources'> {
  const L = textFor(ctx);
  const continuous = skilledWorkerResidence(ctx, undefined, years);
  const paragraph = hc791 && !rowsAB ? 'SW 21.4' : 'SW 21.2';
  const assumptions = [
    rowsAB
      ? L(
          `${REFORM_FROM} 起递交、适用 SW 23A.3 rows A、B 的申请，${years} 年合格期只计相应职业的 Skilled Worker 主申请人许可（SW 21.2–21.3），其他路线与职业的时间不计入。`,
          `For applications from ${REFORM_FROM} on rows A and B of SW 23A.3, the ${years}-year period counts only Skilled Worker permission as a main applicant in the jobs those rows require (SW 21.2–21.3); time on other routes or in other jobs does not count.`,
        )
      : L(
          `连续期合并 ${paragraph} 列出的 Skilled Worker、Global Talent、Innovator Founder、T2 Minister of Religion、International Sportsperson、Representative of an Overseas Business、Tier 1（Graduate Entrepreneur 除外）、Scale-up 主申请人许可；${paragraph}(i) 的等待决定期间未建模。`,
          `The continuous period combines main applicant permission on the routes listed in ${paragraph}: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under ${paragraph}(i) is not modelled.`,
        ),
    ...(rowsAB ? [] : olderRouteHint(continuous, ctx.simulationDate, L)),
    ...notes,
    ...(ctx.timeline.absences.length > 0 ? [absenceAssumption(L)] : []),
  ];
  const later =
    rowsAB && continuous && rowsAB.occupationStart > continuous.start
      ? addYears(rowsAB.occupationStart, years)
      : undefined;
  const residence =
    later && rowsAB
      ? {
          ...continuous!,
          start: rowsAB.occupationStart,
          completion: later,
          applicationDate: rowsAB.date,
          referenceDate: later > rowsAB.date ? later : rowsAB.date,
        }
      : continuous;
  const subject = rowsAB
    ? L(
        '所需职业（rows A、B）的 Skilled Worker 许可',
        'Skilled Worker permission in the jobs rows A and B require',
      )
    : L(
        '可计入 Skilled Worker 定居的许可',
        'permission counting towards Skilled Worker settlement',
      );
  if (!residence) {
    return {
      status: 'FAIL',
      explanation: L(
        '当前不是 Skilled Worker 主申请人许可。',
        'Current permission is not as a Skilled Worker main applicant.',
      ),
      assumptions,
    };
  }
  assumptions.push(
    ...residenceAssumptions(ctx.timeline, ctx.simulationDate, residence, L),
  );
  const { start } = residence;
  return residence.applicationDate === ctx.simulationDate
    ? {
        status: 'PASS',
        explanation: L(
          `自 ${start} 起连续持${subject}（${paragraph}），${residenceCompleted(residence, ctx.simulationDate, years, L)}。`,
          `Continuous ${subject} (${paragraph}) since ${start}: ${residenceCompleted(residence, ctx.simulationDate, years, L)}.`,
        ),
        assumptions,
      }
    : {
        status: 'FAIL',
        explanation: L(
          `自 ${start} 起连续持${subject}（${paragraph}），${residencePending(residence, years, L)}。`,
          `Continuous ${subject} (${paragraph}) since ${start}: ${residencePending(residence, years, L)}.`,
        ),
        assumptions,
      };
}

type SalaryRow = 'A' | 'B' | 'C' | 'D';

const SALARY_THRESHOLDS = {
  A: cl.values.skilledWorkerGeneralSalaryThreshold,
  B: cl.values.skilledWorkerSettlementSalaryRowB,
  C: cl.values.skilledWorkerSettlementSalaryRowC,
  D: cl.values.skilledWorkerSettlementSalaryRowD,
};

const rowESources = [
  ...cl.values.skilledWorkerSettlementSalaryRowE.sources,
  ...cl.values.skilledWorkerTier2SalaryTransitionBefore.sources,
  skilledWorkerTier2TransitionRates.source,
  { srcId: 'SRC-004', locator: 'SW 14.1–14.5, SW 24.4' },
  { srcId: 'SRC-050', locator: '§22.4–22.5' },
];

const rowEHistorySources = [
  ...cl.values.skilledWorkerSettlementRowEOccupations.sources,
  ...cl.values.skilledWorkerTier2ClosureDate.sources,
  { srcId: 'SRC-008', locator: 'CR 1.1' },
];

// Preserve equality at the published rate when proration introduces a
// floating-point discrepancy smaller than a penny.
const meetsRate = (pay: number, rate: number) =>
  pay >= rate || rate - pay <= Number.EPSILON * rate;

function belowRowEFloor(salary: number | undefined, date: IsoDate) {
  return (
    salary !== undefined &&
    date >= cl.values.skilledWorkerTier2SalaryTransitionBefore.value &&
    !meetsRate(salary, cl.values.skilledWorkerSettlementSalaryRowE.value)
  );
}

function rowEStatus(
  ctx: RuleContext,
  facts: NonNullable<ReturnType<typeof settlementSalaryRows>>,
  fields: ReturnType<typeof rowEFields>,
  going: boolean,
): RuleResult | undefined {
  const { current, first, pre2024 } = facts;
  if (!fields.qualifying) return undefined;
  const answers = fields.confirmed!;
  const L = textFor(ctx);
  const sources = going
    ? [
        ...rowESources,
        { srcId: 'SRC-004', locator: 'SW 6.1(d)–(f)' },
        { srcId: 'SRC-017', locator: 'Tables 2, 2aa and 2a' },
        skilledWorkerNationalPaySource,
      ]
    : rowESources;
  const result = (status: RuleResult['status'], explanation: string) => ({
    status,
    explanation,
    sources: fields.retainedTier2Grants.some(
      (grant) => grant.retainedTier2Application === true,
    )
      ? [...sources, ...cl.values.skilledWorkerTier2ClosureDate.sources]
      : sources,
  });
  const { weeklyHours, payPeriodsMet } = answers;
  const allowances = fields.acceptsAllowances ? answers.eligibleAllowances : 0;
  const eligiblePay =
    answers.eligiblePay === undefined
      ? undefined
      : answers.eligiblePay + (allowances ?? 0);
  const basis = cl.values.goingRateWeeklyHours.value;
  let pay = eligiblePay;
  let threshold: number = cl.values.skilledWorkerSettlementSalaryRowE.value;
  let branch = 'SW 24.3 row E';
  if (going) {
    if (payPeriodsMet === false)
      return result(
        'FAIL',
        L(
          '申报的工资支付周期不满足 SW 14.3B。',
          'The declared pay periods do not meet SW 14.3B.',
        ),
      );
    const transitional = fields.rates.find(
      (rate) => rate.previousSoc === answers.transitionSoc,
    );
    const pre2025 =
      (first.sponsorshipCertificateDate ?? first.validFrom) <
      cl.values.skilledWorkerPre2025RulesBefore.value;
    const ashe = fields.ashe;
    const openNationalPay =
      current.socCode === cl.values.skilledWorkerTable3aOpenOccupation.value;
    const national = fields.selectedNationalRate;
    const needsOldRules = fields.national === '3a' || national?.pre2025Only;
    const factor =
      national?.basisHours !== undefined
        ? weeklyHours === undefined
          ? undefined
          : weeklyHours / national.basisHours
        : answers.nationalFte;
    const table2aUnavailable =
      fields.sameSponsor &&
      (ctx.simulationDate >=
        cl.values.skilledWorkerPre2024ApplicationsBefore.value ||
        pre2024 === false ||
        answers.sameSponsor === false);
    if (table2aUnavailable)
      return result(
        'FAIL',
        L(
          '不满足 Appendix Skilled Occupations Table 2a 的旧规期限或同一担保方条件。',
          'The earlier-rules deadline or same-sponsor requirement for Appendix Skilled Occupations Table 2a is not met.',
        ),
      );
    const fallback =
      national &&
      factor !== undefined &&
      (!needsOldRules || pre2025 || openNationalPay)
        ? national.annual * factor
        : !transitional &&
            !fields.national &&
            ashe &&
            rateIsAvailable(ashe, facts) &&
            (ashe.table !== '2a' || answers.sameSponsor === true) &&
            weeklyHours
          ? ashe.goingRate * (weeklyHours / basis)
          : undefined;
    const transitionRate =
      transitional && weeklyHours
        ? transitional.goingRate * (weeklyHours / basis)
        : undefined;
    const unresolvedTransition =
      fields.rates.length > 0 && answers.transitionSoc === undefined;
    if (
      unresolvedTransition &&
      weeklyHours &&
      pay !== undefined &&
      fallback !== undefined
    ) {
      // If every lawful rate yields the same result, missing history cannot change it.
      const possible = [
        fallback,
        ...fields.rates.map((rate) => rate.goingRate * (weeklyHours / basis)),
      ];
      const status = salaryStatus(
        possible.map((rate) => (meetsRate(pay!, rate) ? 'PASS' : 'FAIL')),
      );
      if (
        (status === 'FAIL' && allowances !== undefined) ||
        (status === 'PASS' && payPeriodsMet === true)
      )
        return result(
          status,
          L(
            '按已填薪资，SW 14.5(c) 过渡表与普通表得出的结果相同。',
            'On the declared pay, the SW 14.5(c) transition table and the ordinary table give the same result.',
          ),
        );
    }
    const chosenRate = unresolvedTransition
      ? undefined
      : transitional
        ? transitionRate
        : fallback;
    if (chosenRate === undefined)
      return result(
        'UNKNOWN',
        L(
          '请确认当前 SOC、担保工时及适用表格所需资料。过渡期内还须核实 SW 14.5(c)；如适用全国薪级，请选择对应地区、岗位及薪级，并补充所需的全职比例。',
          'Confirm the current SOC, sponsored hours and evidence required by the applicable table. During the transition, check SW 14.5(c). For national pay scales, select the nation, job and pay band, and provide the full-time equivalent where required.',
        ),
      );
    threshold = chosenRate;
    branch = transitional
      ? 'SW 14.5(c)'
      : national
        ? `Appendix Skilled Occupations Table ${national.table} (${national.label[ctx.locale ?? 'zh-CN']})`
        : `Appendix Skilled Occupations Table ${ashe!.table}`;
  } else {
    pay = fields.cappedPay
      ? answers.cappedPay
      : weeklyHours
        ? eligiblePay
        : undefined;
    if (fields.cappedPay && eligiblePay !== undefined)
      pay =
        pay === undefined
          ? eligiblePay < threshold
            ? eligiblePay
            : undefined
          : Math.min(pay, eligiblePay);
    // After the allowance transition neither deductions nor the hours cap
    // can raise eligible pay above the sponsored salary.
    if (
      current.salary !== undefined &&
      belowRowEFloor(current.salary, ctx.simulationDate)
    )
      pay = Math.min(eligiblePay ?? current.salary, current.salary);
  }

  if (pay === undefined)
    return result(
      'UNKNOWN',
      L(
        '请填写按 SW 14.1–14.5 计算的可计年薪及担保工时。',
        'Enter eligible annual pay and sponsored hours under SW 14.1–14.5.',
      ),
    );
  const met = meetsRate(pay, threshold);
  if (!met && allowances === undefined)
    return result(
      'UNKNOWN',
      L(
        '请确认递交日可计入的 SW 14.5(a) 津贴金额。若没有合资格津贴，请填写 0。',
        'Confirm the amount of eligible SW 14.5(a) allowances on the filing date. Enter zero if none qualify.',
      ),
    );
  if (going && met && payPeriodsMet !== true)
    return result(
      'UNKNOWN',
      L(
        '须满足 SW 14.3B 按支付周期核查工资的条件。',
        'The pay-period requirements in SW 14.3B must be met.',
      ),
    );
  const minimum = gbp(threshold);
  return result(
    met ? 'PASS' : 'FAIL',
    L(
      `可计年薪 ${gbp(pay)}，${met ? '达到' : '低于'} ${branch} 门槛 ${minimum}。`,
      `Eligible annual pay of ${gbp(pay)} ${met ? 'meets' : 'is below'} the ${branch} threshold of ${minimum}.`,
    ),
  );
}

function missingRowE(
  ctx: RuleContext,
  current: ImmigrationEpisode,
  fields: ReturnType<typeof rowEFields>,
  affected: boolean,
): RuleResult | undefined {
  if (!affected) return undefined;
  const L = textFor(ctx);
  if (!fields.applies || fields.confirmed?.qualifying === false)
    return undefined;
  return {
    status: 'UNKNOWN',
    explanation:
      current.skilledWorkerRowE?.qualifying !== undefined && !fields.confirmed
        ? L(
            '请按本次定居递交日重新确认 row E 的合格期及薪资资料。',
            'Confirm row E qualifying-period and pay evidence for this settlement filing date.',
          )
        : L(
            '请确认定居合格期是否包含 row E 所列的 Tier 2 (General) 担保工作。',
            'Confirm whether the settlement qualifying period included sponsored Tier 2 (General) work listed in row E.',
          ),
    sources: rowEHistorySources,
  };
}

const inTable = (rows: { socCode: string }[], soc: string | undefined) =>
  soc !== undefined && rows.some((r) => r.socCode === soc);

/** The SOC was on the list but every entry was removed by the CoS date. */
function removedByCos(episode: ImmigrationEpisode): boolean {
  const entries = immigrationSalaryListOccupations.entries.filter(
    (entry) => entry.socCode === episode.socCode,
  );
  return (
    entries.length > 0 &&
    episode.sponsorshipCertificateDate !== undefined &&
    entries.every(
      (entry) =>
        entry.removalDate !== undefined &&
        episode.sponsorshipCertificateDate! >= entry.removalDate,
    )
  );
}

/**
 * No CoS date, and the grant started on or after a removal date for the SOC,
 * so a CoS on or after the removal cannot be ruled out (a grant starting
 * earlier had its CoS before the removal).
 */
function removalUnknown(episode: ImmigrationEpisode): boolean {
  return (
    episode.sponsorshipCertificateDate === undefined &&
    immigrationSalaryListOccupations.entries.some(
      (entry) =>
        entry.socCode === episode.socCode &&
        entry.removalDate !== undefined &&
        episode.validFrom >= entry.removalDate,
    )
  );
}

function wasSponsoredOnIsl(
  episode: ImmigrationEpisode,
  previous?: ImmigrationEpisode,
): boolean | undefined {
  if (episode.immigrationSalaryList !== undefined) {
    return episode.immigrationSalaryList;
  }
  if (underHc791SalaryList(episode)) return hc791SalaryList(episode, previous);
  const earlier = earlierSalaryList(episode, previous);
  // Without a CoS date, a grant starting from the deletion may have been
  // made under HC 791, where SW 11.1 can count the job through the previous
  // grant: open unless both readings agree (review221-2 problem 3b).
  return afterSalaryListDeletion(episode) &&
    hc791SalaryList(episode, previous) !== earlier
    ? undefined
    : earlier;
}

/** The list conditions for a CoS issued before the HC 791 deletion. */
function earlierSalaryList(
  episode: ImmigrationEpisode,
  previous?: ImmigrationEpisode,
): boolean | undefined {
  // Options D and I are the points for a job on the Immigration Salary List
  // (SW 4.2), so a confirmed one settles it (review33b-1), unless they come
  // from the SW 11.2 continuation after removal, where the SW 24.3 salary row
  // is unclear (review53-2).
  if (
    episode.skilledWorkerSponsorshipException === 'OPTION_D' ||
    episode.skilledWorkerSponsorshipException === 'OPTION_I'
  )
    return removedByCos(episode) || removalUnknown(episode) ? undefined : true;
  if (!episode.socCode) return undefined;
  // The list in force for the CoS (task 221 follow-up findings 1–2): open
  // where the versions that may apply give different answers, as without a
  // CoS date the start cannot exclude the earlier version (review221-3
  // problem 2).
  const [first, ...others] = listVersions(episode).map((version) =>
    listedUnder(version, episode, previous),
  );
  return others.every((other) => other === first) ? first : undefined;
}

/**
 * The list conditions for `episode` under one version of the list: HC 590's
 * text (SRC-060 APP ISL1), also for the HC 217 version, which only renamed
 * two entries (SRC-816 APP ISL1–ISL2), or SRC-019; the earlier Shortage
 * Occupation List is not held.
 */
function listedUnder(
  version: ListVersion,
  episode: ImmigrationEpisode,
  previous?: ImmigrationEpisode,
): boolean | undefined {
  if (version === 'SOL') return undefined;
  if (version === 'HC590' || version === 'HC217') {
    const listed = immigrationSalaryListHc590.entries.filter(
      (entry) => entry.socCode === episode.socCode,
    );
    return !listed.length ? false : listed.some(wholeUk) ? true : undefined;
  }
  const entries = immigrationSalaryListOccupations.entries.filter(
    (entry) => entry.socCode === episode.socCode,
  );
  const eligible = entries.filter(
    (entry) =>
      !entry.removalDate ||
      !episode.sponsorshipCertificateDate ||
      episode.sponsorshipCertificateDate < entry.removalDate,
  );
  // SW 11.2: a job removed by the CoS date still counts when the previous
  // Skilled Worker grant was for it on the list (or that is unconfirmed) and
  // this one continues the same job for the same sponsor, which the
  // questionnaire does not record.
  if (eligible.length === 0)
    return removedByCos(episode) &&
      !!previous &&
      previous.socCode === episode.socCode &&
      wasSponsoredOnIsl(previous) !== false
      ? undefined
      : false;
  if (
    eligible.some(
      (entry) =>
        wholeUk(entry) &&
        (!entry.removalDate ||
          (episode.sponsorshipCertificateDate ?? episode.validFrom) <
            entry.removalDate),
    )
  )
    return true;
  return undefined;
}

/** A list entry for all jobs in the SOC code across the UK. */
const wholeUk = (entry: { criteria?: string; nations: string }) =>
  entry.criteria === 'all jobs' &&
  entry.nations === 'England, Scotland, Wales and Northern Ireland';

type ListVersion = 'SOL' | 'HC590' | 'HC217' | 'SRC019';

/**
 * The list in force for a CoS issued on `day` (SW 24.3 rows B and D, SW
 * 11.1(a)): before 2024-04-04 the earlier Shortage Occupation List (SRC-060
 * APP SOL1); then Appendix Immigration Salary List as HC 590 inserted it
 * (SRC-060 APP ISL1); from 2024-10-08 as HC 217 amended it, renaming two
 * entries only (SRC-816 APP ISL1–ISL2); and from 2025-07-22 as HC 997
 * substituted it, on SRC-019 (SRC-817 APP ISL1). This tool does not hold
 * the first.
 */
const versionOn = (day: IsoDate): ListVersion =>
  day < cl.values.skilledWorkerPre2024RulesBefore.value
    ? 'SOL'
    : day < cl.values.skilledWorkerIslHc217From.value
      ? 'HC590'
      : day < cl.values.skilledWorkerIslVersionFrom.value
        ? 'HC217'
        : 'SRC019';

/**
 * The list before each version. HC 217's version is HC 590's list with two
 * entries renamed, so the list before either is the earlier Shortage
 * Occupation List (review225-1 risk).
 */
const EARLIER_LIST: Record<ListVersion, ListVersion | undefined> = {
  SOL: undefined,
  HC590: 'SOL',
  HC217: 'SOL',
  SRC019: 'HC217',
};

/** Where each version of the list is set out, to cite (task 226). */
const LIST_SOURCES: Record<ListVersion, string[]> = {
  SOL: ['SRC-060 APP SOL1'],
  HC590: ['SRC-060 APP ISL1'],
  HC217: ['SRC-060 APP ISL1', 'SRC-816 APP ISL1–ISL2'],
  SRC019: ['SRC-019'],
};

/**
 * The versions a grant may have been sponsored under: the one for its CoS
 * date, or, without one, the one in force on its start and the list before
 * it, as the start cannot exclude an earlier CoS (review221-3 problem 2).
 * HC 791's deletion is a boundary too (SRC-814 Implementation p5): from it
 * the version in force has no list (SW 11.1–11.2, read by hc791SalaryList),
 * so the list before it is SRC-019 alone (task 228).
 */
function listVersions(episode: ImmigrationEpisode): ListVersion[] {
  if (episode.sponsorshipCertificateDate)
    return [versionOn(episode.sponsorshipCertificateDate)];
  if (afterSalaryListDeletion(episode)) return ['SRC019'];
  const version = versionOn(episode.validFrom);
  const earlier = EARLIER_LIST[version];
  return earlier ? [earlier, version] : [version];
}

/**
 * The list versions that leave a grant's list status open: one this tool
 * does not hold, or, without a CoS date, two that differ for its job.
 */
function openList(episode?: ImmigrationEpisode) {
  if (
    !episode ||
    episode.immigrationSalaryList !== undefined ||
    episode.skilledWorkerSponsorshipException === 'OPTION_D' ||
    episode.skilledWorkerSponsorshipException === 'OPTION_I'
  )
    return undefined;
  const versions = listVersions(episode);
  if (versions.includes('SOL')) return versions;
  // A start on or after a removal date leaves SRC-019 open by itself; the
  // general note asks for the CoS date (review225-1 suggestion 1).
  if (removalUnknown(episode)) return undefined;
  const [first, ...others] = versions.map((version) =>
    listedUnder(version, episode),
  );
  return others.some((other) => other !== first) ? versions : undefined;
}

/** The name of a version of the list, in Chinese and English. */
function listName(version: ListVersion): [string, string] {
  const { skilledWorkerPre2024RulesBefore, skilledWorkerIslHc217From } =
    cl.values;
  const from = cl.values.skilledWorkerIslVersionFrom.value;
  const names: Record<ListVersion, [string, string]> = {
    SOL: [
      `${skilledWorkerPre2024RulesBefore.value} 前的 Appendix Shortage Occupation List（SRC-060 APP SOL1）`,
      `the Appendix Shortage Occupation List before ${skilledWorkerPre2024RulesBefore.value} (SRC-060 APP SOL1)`,
    ],
    HC590: [
      'HC 590 插入的清单（SRC-060 APP ISL1）',
      'the list as HC 590 inserted it (SRC-060 APP ISL1)',
    ],
    HC217: [
      `${skilledWorkerIslHc217From.value} 起 HC 217 修改后的版本（只改了 2112、5235 两条的职业名称，职业与 HC 590 插入的清单相同；SRC-816 APP ISL1–ISL2、SRC-060 APP ISL1）`,
      `the version as amended by HC 217 from ${skilledWorkerIslHc217From.value} (only the 2112 and 5235 entries renamed, the same occupations as HC 590 inserted; SRC-816 APP ISL1–ISL2, SRC-060 APP ISL1)`,
    ],
    SRC019: [
      `${from} 起的版本（SRC-019）`,
      `the version from ${from} (SRC-019)`,
    ],
  };
  return names[version];
}

/**
 * What a grant made, or possibly made, under HC 791 meets SW 11.1–11.2 on,
 * when SW 24.3 rows B and D apply (review221-3 suggestion): SW 11.2 for a
 * care worker job, otherwise the previous Skilled Worker grant's
 * sponsorship and the job's SOC code (SW 11.1).
 */
function hc791ListBasis(
  L: Lang,
  current: ImmigrationEpisode,
  previous?: ImmigrationEpisode,
) {
  if (
    cl.values.skilledWorkerCareOccupations.value.includes(current.socCode ?? '')
  )
    return L(
      '最近一次许可按 HC 791 获批（或无法排除），care worker 岗位按 SW 11.2 计入清单条件（SRC-814 APP SW9），SW 24.3 按 rows B／D 计。',
      'The latest grant was made under HC 791 (or this cannot be ruled out); a care worker job meets the list condition under SW 11.2 (SRC-814 APP SW9), so SW 24.3 uses rows B / D.',
    );
  if (!previous) return undefined;
  const versions = listVersions(previous);
  const how =
    previous.immigrationSalaryList === true
      ? L('已确认在当时的清单上', 'is confirmed as on the list at the time')
      : previous.skilledWorkerSponsorshipException === 'OPTION_D' ||
          previous.skilledWorkerSponsorshipException === 'OPTION_I'
        ? L('已确认按 Option D／I 获批', 'is confirmed under Option D or I')
        : versions.length > 1
          ? L(
              `未填 CoS 签发日，但按其起始日可能适用的 ${versions.map((v) => listName(v)[0]).join('与 ')}都列有其岗位`,
              `has no CoS date, but its job was on both versions that may apply from its start, ${versions.map((v) => listName(v)[1]).join(' and ')}`,
            )
          : L(
              `按其 CoS 签发日在当时的清单上（${listName(versions[0])[0]}）`,
              `was on the list in force for its CoS (${listName(versions[0])[1]})`,
            );
  const job =
    previous.socCode === current.socCode
      ? L('这次保持同一 SOC 代码', 'this one keeps its SOC code')
      : L(
          '这次的岗位在清单删除前列在 Appendix Immigration Salary List 上',
          'this job was on Appendix Immigration Salary List before its deletion',
        );
  return L(
    `最近一次许可按 HC 791 获批（或无法排除）：上一段 Skilled Worker 许可${how}，${job}，满足 SW 11.1（SRC-814 APP SW9），SW 24.3 按 rows B／D 计。`,
    `The latest grant was made under HC 791 (or this cannot be ruled out): the previous Skilled Worker grant ${how}, and ${job}, which meets SW 11.1 (SRC-814 APP SW9), so SW 24.3 uses rows B / D.`,
  );
}

/**
 * Why the list status of `episode` (the latest grant, or the previous one
 * for SW 11.1(a)) stays open: it was, or may have been, sponsored under a
 * list this tool does not hold, or, without a CoS date, under one of two
 * versions that differ for its job.
 */
function openListNote(
  L: Lang,
  episode: ImmigrationEpisode | undefined,
  previous: boolean,
) {
  const versions = openList(episode);
  if (!episode || !versions) return undefined;
  const { skilledWorkerPre2024RulesBefore } = cl.values;
  if (versions.length === 1)
    return previous
      ? L(
          `上一段许可在 ${skilledWorkerPre2024RulesBefore.value} 前获批，当时适用的是 Appendix Shortage Occupation List（SRC-060 APP SOL1、APP ISL1），SW 11.1 同样涵盖，本工具未收录；请在上一段许可确认其岗位是否在当时的清单上。`,
          ` The previous grant was made before ${skilledWorkerPre2024RulesBefore.value}, under the Appendix Shortage Occupation List then in force (SRC-060 APP SOL1, APP ISL1), which SW 11.1 also covers and this tool does not hold; confirm for that grant whether its job was on the list at the time.`,
        )
      : L(
          `最近一次许可在 ${skilledWorkerPre2024RulesBefore.value} 前获批（按 CoS 签发日，未填时按许可起始日），当时适用的是 Appendix Shortage Occupation List（SRC-060 APP SOL1、APP ISL1），SW 24.3 row D 同样涵盖，本工具未收录；请确认最近一次许可的岗位是否在当时的清单上。`,
          `The latest grant was made before ${skilledWorkerPre2024RulesBefore.value} (by its CoS date, or its start without one), under the Appendix Shortage Occupation List then in force (SRC-060 APP SOL1, APP ISL1), which SW 24.3 row D also covers and this tool does not hold; confirm whether the job for that grant was on the list at the time.`,
        );
  // Either the earlier one is not held, or the two differ for the job.
  const unheld = versions[0] === 'SOL';
  return L(
    `${previous ? '上一段许可' : '最近一次许可'}未填 CoS 签发日。清单按 CoS 签发当时的版本判断，仅凭许可起始日 ${episode.validFrom} 不能确定适用的是 ${versions.map((v) => listName(v)[0]).join('还是 ')}，${unheld ? '前者本工具未收录' : `两版对 SOC ${episode.socCode} 的结论不同`}。请补填 CoS 签发日，或确认这段许可的岗位是否在当时的清单上。`,
    `${previous ? ' The CoS date for the previous grant' : 'The CoS date for the latest grant'} is blank. The list is the version in force when the CoS was issued, and the start on ${episode.validFrom} does not settle whether that was ${versions.map((v) => listName(v)[1]).join(' or ')}; ${unheld ? 'this tool does not hold the former' : `the two give different results for SOC ${episode.socCode}`}. Add the CoS date, or confirm whether the job for that grant was on the list at the time.`,
  );
}

/** HC 791 decides the list conditions for a CoS issued from its date. */
const underHc791SalaryList = (episode: ImmigrationEpisode) =>
  !!episode.sponsorshipCertificateDate &&
  episode.sponsorshipCertificateDate >=
    cl.values.skilledWorkerIslDeletedFrom.value;

/** A grant that may have been made after the deletion (CoS, or start without one). */
const afterSalaryListDeletion = (episode: ImmigrationEpisode) =>
  (episode.sponsorshipCertificateDate ?? episode.validFrom) >=
  cl.values.skilledWorkerIslDeletedFrom.value;

/**
 * The SW 24.3 rows for these facts: rows B and D need a job meeting the list
 * conditions (`isl`), rows C and D SW 4.2(b) (`lowerRows`), and Table 3
 * health and education jobs row D.
 */
function salaryRowsFor(
  table3: boolean,
  lowerRows: boolean | undefined,
  isl: boolean | undefined,
): SalaryRow[] {
  if (table3) return ['D'];
  const rows: SalaryRow[] = [];
  if (lowerRows !== true) {
    if (isl !== true) rows.push('A');
    if (isl !== false) rows.push('B');
  }
  if (lowerRows !== false) {
    if (isl !== true) rows.push('C');
    if (isl !== false) rows.push('D');
  }
  return rows;
}

/**
 * HC 791 SW 11.1–11.2 (SRC-814 APP SW9), which SW 24.3 rows B and D now
 * refer to (APP SW14–SW15): a care worker job meets SW 11.2, as its grant
 * met SW 6.1B; otherwise a job once on the list (or on the earlier Shortage
 * Occupation List) counts when the previous Skilled Worker grant was
 * sponsored on the list (SW 11.1(a)) and the job keeps its SOC code or was
 * on the list before the deletion (SW 11.1(b)).
 */
function hc791SalaryList(
  episode: ImmigrationEpisode,
  previous?: ImmigrationEpisode,
): boolean | undefined {
  const soc = episode.socCode;
  if (!soc) return undefined;
  if (cl.values.skilledWorkerCareOccupations.value.includes(soc)) return true;
  // Points options D and I rest on SW 11.1 or SW 11.2 for a grant made under
  // HC 791 (APP SW4–SW5). For an earlier grant read as if made under it
  // (PD-655), they show only that its own job was on the list, not that the
  // previous grant was (task 221, risk 5).
  if (
    underHc791SalaryList(episode) &&
    (episode.skilledWorkerSponsorshipException === 'OPTION_D' ||
      episode.skilledWorkerSponsorshipException === 'OPTION_I')
  )
    return true;
  if (!previous) return false;
  // A previous grant made after the deletion was not literally "listed in
  // Appendix Immigration Salary List under the applicable rules at that time"
  // (SW 11.1(a)); whether a chain of continuations counts is unsettled
  // (PD-656). Before it, the list then in force decides, and stays open
  // where this tool does not hold it (listVersion; review221-1 problem 5,
  // review221-2 problem 3a).
  const before = afterSalaryListDeletion(previous)
    ? undefined
    : wasSponsoredOnIsl(previous);
  if (before === false) return false;
  const entries = immigrationSalaryListOccupations.entries.filter(
    (entry) => entry.socCode === soc,
  );
  // Not on SRC-019, the list as it stood before the deletion, but possibly on
  // the earlier Shortage Occupation List: SW 11.1(b) is then the previous
  // grant's SOC code (task 221, problem 4).
  if (!entries.length)
    return previous.socCode === undefined
      ? undefined
      : previous.socCode === soc
        ? before
        : false;
  return before && entries.some(wholeUk) ? true : undefined;
}

/** HC 590 implementation retained the old rules where the CoS predated the change. */
function underPre2024Rules(first: ImmigrationEpisode): boolean | undefined {
  const cutoff = cl.values.skilledWorkerPre2024RulesBefore.value;
  if (first.sponsorshipCertificateDate)
    return first.sponsorshipCertificateDate < cutoff;
  return first.validFrom < cutoff ? true : undefined;
}

function settlementSalaryRows({
  timeline,
  simulationDate,
  locale,
}: RuleContext) {
  const current = episodeOn(timeline, simulationDate);
  if (!current || !isSkilledWorker(current)) return undefined;
  const L = textFor({ locale });
  // SW 4.2(b)(ii): held continuously since the old-rules grant. Unlike the
  // residence run, no day without permission is tolerated.
  const run = continuousRun(
    timeline,
    simulationDate,
    isSkilledWorker,
    () => false,
  ).episodes;
  const first = run[0];
  const pre2024 = underPre2024Rules(first);
  const transitional =
    simulationDate < cl.values.skilledWorkerPre2024ApplicationsBefore.value &&
    pre2024;
  const soc = current.socCode;
  const table3 = inTable(nationalPayScaleOccupations.rows, soc);
  const ashe = inTable(healthAndCareAsheOccupations.occupations, soc);
  // SW 11.1(a), SW 11.2(a): the most recent permission before this grant,
  // whether or not a gap separates them, as a Skilled Worker; continuity
  // only matters for SW 4.2(b)(ii) (review221-3 problem 3).
  const mostRecent = timeline.episodes
    .filter((e) => e !== current && e.validFrom < current.validFrom)
    .sort((a, b) => a.validFrom.localeCompare(b.validFrom))
    .at(-1);
  const previous =
    mostRecent && isSkilledWorker(mostRecent) ? mostRecent : undefined;
  // HC 791's transitional provision turns on the CoS of a permission
  // application; a settlement application has none (PD-655). Three readings:
  // by the latest grant's CoS (as above); by this application's date with
  // SW 11.1(a)'s "most recent permission" being the latest grant itself,
  // assessed under the rules at that time, which gives the same; or by this
  // application's date with the previous grant as "most recent", as if the
  // latest grant were made under HC 791. A "yes" or "no" answer is a fact
  // about the latest grant and is read the same three ways for SW 24.3
  // (settlementSalary; review215-2 risk 2, review215-3 decision 2);
  // elsewhere it stands. Where the third reading cannot be established it
  // stays open, as when the question is left blank (review215-3 decision 1).
  // A "no" for a care worker job is not taken to meet SW 6.1B, so SW 11.2 is
  // not assumed for it.
  const answered = current.immigrationSalaryList;
  const byCos = wasSponsoredOnIsl(current, previous);
  const careJob = cl.values.skilledWorkerCareOccupations.value.includes(
    soc ?? '',
  );
  const reread =
    simulationDate >= cl.values.skilledWorkerIslDeletedFrom.value &&
    !afterSalaryListDeletion(current);
  const byFiling = !reread
    ? byCos
    : answered === false && careJob
      ? false
      : hc791SalaryList(current, previous);
  const isl = answered ?? (byCos === byFiling ? byCos : undefined);
  const chain =
    answered === undefined &&
    !!previous &&
    afterSalaryListDeletion(previous) &&
    !careJob &&
    (underHc791SalaryList(current) || byFiling !== byCos);
  // PD-655: the readings differ, or the third is open while the first is not.
  // A Table 3 job uses row D whatever its list status (SW 24.3), so no
  // reading can change its result (task 226, review226-1 suggestion 1).
  const islPending = table3
    ? []
    : [
        ...(byCos !== undefined && byFiling !== byCos ? ['PD-655'] : []),
        ...(isl === undefined && chain ? ['PD-656'] : []),
      ];
  const hc791List =
    isl === undefined &&
    (underHc791SalaryList(current) || islPending.length > 0);
  const sameJobAfterRemoval =
    isl === undefined &&
    !hc791List &&
    removedByCos(current) &&
    previous !== undefined &&
    previous.socCode === current.socCode;
  const confirmedOption =
    current.skilledWorkerSponsorshipException === 'OPTION_D' ||
    current.skilledWorkerSponsorshipException === 'OPTION_I';
  const optionWithoutCosDate = confirmedOption && removalUnknown(current);
  const lowerRows = ashe || transitional;
  // The versions of the list the latest grant may have been sponsored under,
  // and where they are set out (task 226).
  const versions = listVersions(current);
  const listCitations = [
    ...new Set(versions.flatMap((version) => LIST_SOURCES[version])),
  ];
  // Without a CoS date, a grant starting on or after the deletion may have
  // been made on an earlier CoS under the list then in force (SRC-019, task
  // 228), or under HC 791 SW 11.1–11.2; the start cannot settle which (task
  // 227).
  const deletionOpen =
    !current.sponsorshipCertificateDate && afterSalaryListDeletion(current);
  const assumptions: string[] = [];
  // The PD-655 readings are explained with their results (settlementSalary).
  if (
    !table3 &&
    isl !== false &&
    answered === undefined &&
    !islPending.includes('PD-655')
  ) {
    assumptions.push(
      hc791List
        ? [
            L(
              `最近一次许可在 HC 791 删除 Appendix Immigration Salary List 之后获批（或无法排除）。按 SW 11.1，须岗位曾在清单上、上一段 Skilled Worker 许可按清单岗位担保，SW 24.3 才按 rows B／D 计；这一点待确认（SRC-814 APP SW9、APP SW14–SW15）。`,
              `The latest grant was made after HC 791 deleted Appendix Immigration Salary List (or this cannot be ruled out). Under SW 11.1, SW 24.3 uses rows B / D only if the job was once on the list and the previous Skilled Worker grant was sponsored on it; this is to be confirmed (SRC-814 APP SW9, APP SW14–SW15).`,
            ),
            ...(islPending.includes('PD-656')
              ? [
                  L(
                    `上一段许可也在删除清单之后获批；它是否算"按当时规则列在清单上的岗位"（SW 11.1(a)），原文未写明（PD-656）。`,
                    ` The previous grant was also made after the deletion; whether it counts as a job "listed in Appendix Immigration Salary List under the applicable rules at that time" (SW 11.1(a)) is not stated (PD-656).`,
                  ),
                ]
              : []),
            // The list versions matter only for a previous grant made before
            // the deletion (hc791SalaryList).
            ...(afterSalaryListDeletion(current) &&
            previous &&
            !afterSalaryListDeletion(previous)
              ? [openListNote(L, previous, true) ?? '']
              : []),
          ].join('')
        : sameJobAfterRemoval
          ? L(
              `SOC ${soc} 在最近一次许可的 CoS 签发当日或之前已移出 ISL，上一段许可是同一 SOC。若上一段按当时的 ISL（或旧 Shortage Occupation List）担保、这次是同一 sponsor 的同一岗位续签，SW 11.2 视为满足 Option D／I 的清单条件；问卷没有 sponsor 信息，这一点和 SW 24.3 是否按 ISL 薪资行计都待确认。`,
              `SOC ${soc} was removed from the ISL on or before the CoS date for the latest grant, and the previous grant was for the same SOC. If that grant was sponsored on the ISL (or the earlier Shortage Occupation List) and this one continues the same job for the same sponsor, SW 11.2 treats the list condition for Option D or I as met; the questionnaire does not record the sponsor, so that, and whether SW 24.3 then uses the ISL salary rows, are to be confirmed.`,
            )
          : optionWithoutCosDate
            ? L(
                `最近一次许可已确认按 Option D／I 获批，但未填 CoS 签发日；SOC ${soc} 的清单条目有移除日，无法判断按 SW 11.1 还是 SW 11.2 获批，SW 24.3 是否按 ISL 薪资行计待确认。请填写 CoS 签发日。`,
                `The latest grant is confirmed under Option D or I, but the CoS date is missing. The list entry for SOC ${soc} has a removal date, so whether the grant relied on SW 11.1 or SW 11.2, and so whether SW 24.3 uses the ISL salary rows, is to be confirmed. Please add the CoS date.`,
              )
            : isl && confirmedOption
              ? L(
                  '最近一次许可已确认按 Option D／I 获批，这两项是 ISL 岗位的积分项（SW 4.2），且岗位在 CoS 签发时仍在清单上，按 ISL 计。',
                  'The latest grant is confirmed under Option D or I, the points for a job on the ISL (SW 4.2), and the job was still listed on the CoS date, so it counts as ISL.',
                )
              : isl && afterSalaryListDeletion(current)
                ? (hc791ListBasis(L, current, previous) ??
                  L(
                    '按最近一次许可的 CoS 签发日（未填时以早于移除日的许可起始日佐证）和 Appendix Immigration Salary List 上适用全英国及该 SOC 全部岗位的条目判断 ISL。',
                    'ISL is assessed for the latest grant from its CoS issue date (or a permission start before removal) and the Appendix Immigration Salary List entry covering all jobs in that SOC across the UK.',
                  ))
                : isl && versions.every((v) => v === 'HC590' || v === 'HC217')
                  ? L(
                      `按最近一次许可的 CoS 签发日（未填时按许可起始日），以 HC 590 插入的 Appendix Immigration Salary List（SRC-060 APP ISL1）中适用全英国及该 SOC 全部岗位的条目判断 ISL。这份清单适用于 ${cl.values.skilledWorkerPre2024RulesBefore.value} 起、${cl.values.skilledWorkerIslVersionFrom.value} 前签发的 CoS，其间 HC 217 自 ${cl.values.skilledWorkerIslHc217From.value} 起只改了 2112、5235 两条的职业名称（SRC-816 APP ISL1–ISL2）。`,
                      `ISL is assessed for the latest grant from its CoS issue date (or its start without one) and the entry covering all jobs in that SOC across the UK on Appendix Immigration Salary List as HC 590 inserted it (SRC-060 APP ISL1). That list applies to a CoS issued on or after ${cl.values.skilledWorkerPre2024RulesBefore.value} and before ${cl.values.skilledWorkerIslVersionFrom.value}; HC 217 only renamed the 2112 and 5235 entries from ${cl.values.skilledWorkerIslHc217From.value} (SRC-816 APP ISL1–ISL2).`,
                    )
                  : isl && versions.length > 1
                    ? L(
                        `最近一次许可未填 CoS 签发日。仅凭许可起始日 ${current.validFrom} 不能确定适用的是 ${versions.map((v) => listName(v)[0]).join('还是 ')}，但两版都有适用全英国及该 SOC 全部岗位的条目，按 ISL 计。`,
                        `The CoS date for the latest grant is blank. The start on ${current.validFrom} does not settle whether the list was ${versions.map((v) => listName(v)[1]).join(' or ')}, but both have an entry covering all jobs in that SOC across the UK, so it counts as ISL.`,
                      )
                    : isl
                      ? L(
                          '按最近一次许可的 CoS 签发日（未填时以早于移除日的许可起始日佐证）和 Appendix Immigration Salary List 上适用全英国及该 SOC 全部岗位的条目判断 ISL。',
                          'ISL is assessed for the latest grant from its CoS issue date (or a permission start before removal) and the Appendix Immigration Salary List entry covering all jobs in that SOC across the UK.',
                        )
                      : (!afterSalaryListDeletion(current) &&
                          openListNote(L, current, false)) ||
                        (deletionOpen
                          ? L(
                              `最近一次许可未填 CoS 签发日，起始日 ${current.validFrom} 在 HC 791 删除清单（${cl.values.skilledWorkerIslDeletedFrom.value}）当日或之后：可能凭删除前签发的 CoS 按当时的清单（SRC-019）获批，也可能按 HC 791 的 SW 11.1–11.2 获批，仅凭起始日不能确定，ISL 资格待确认。请补填 CoS 签发日，或确认最近一次许可的担保记录（SW 24.3 rows B/D，${[...listCitations, 'SRC-814 APP SW9', 'APP SW14–SW15'].join('、')}）。`,
                              `The CoS date for the latest grant is blank, and it started on ${current.validFrom}, on or after HC 791 deleted the list (${cl.values.skilledWorkerIslDeletedFrom.value}). It may have been made on a CoS issued before the deletion, under the list then in force (SRC-019), or under HC 791 SW 11.1–11.2; the start alone cannot settle which, so its ISL status is to be confirmed. Add the CoS date, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, ${[...listCitations, 'SRC-814 APP SW9', 'APP SW14–SW15'].join(', ')}).`,
                            )
                          : L(
                              `最近一次许可的 ISL 资格待确认。请核对 CoS 签发日、岗位和工作地区，或确认最近一次许可的担保记录（SW 24.3 rows B/D，${listCitations.join('、')}）。`,
                              `ISL status for the most recent permission is unconfirmed. Check the CoS issue date, job and UK nation, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, ${listCitations.join(', ')}).`,
                            )),
    );
  }
  // The note just added on an open list status, dropped where the status
  // cannot change the result (settlementSalary).
  const islOpen = isl === undefined ? assumptions.at(-1) : undefined;
  if (!table3 && ashe && transitional !== true) {
    assumptions.push(
      L(
        `SOC ${soc} 属 Health and Care ASHE 职业列表，按 SW A1.1(a)–(m) 假设其担保、雇用或服务安排符合要求。`,
        `SOC ${soc} is on the Health and Care ASHE list. The sponsorship, employment or service arrangements are assumed to meet SW A1.1(a)–(m).`,
      ),
    );
  }
  if (!table3 && !ashe && transitional !== false) {
    assumptions.push(
      transitional
        ? L(
            '连续 Skilled Worker 许可的首段按过渡日前的规则获批，且申请日在过渡期限内（SW 4.2(b)(ii)）。',
            'The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).',
          )
        : L(
            '连续 Skilled Worker 许可的首段是否按旧规则获批待确认（SW 4.2(b)(ii)）。',
            'It is unconfirmed whether the first grant in the continuous Skilled Worker period was made under the earlier rules (SW 4.2(b)(ii)).',
          ),
    );
  }
  return {
    current,
    first,
    pre2024,
    table3,
    isl,
    islPending,
    islOpen,
    // The third reading cannot be established (review215-3 decision 1).
    thirdReadingOpen: islPending.includes('PD-655') && byFiling === undefined,
    lowerRows,
    rows: salaryRowsFor(table3, lowerRows, isl),
    assumptions,
  };
}

type SalaryFacts = NonNullable<ReturnType<typeof settlementSalaryRows>>;

function settlementRowEFields(ctx: RuleContext, current: ImmigrationEpisode) {
  return rowEFields(
    ctx.timeline,
    current,
    ctx.simulationDate,
    rowEGoingRateTables(current.socCode, ctx.simulationDate),
    belowRowEFloor(current.salary, ctx.simulationDate),
  );
}

export function skilledWorkerSettlementFields(
  timeline: PersonTimeline,
  simulationDate: IsoDate,
) {
  const ctx = { timeline, simulationDate };
  const facts = settlementSalaryRows(ctx);
  return (
    facts && {
      current: facts.current,
      ...settlementRowEFields(ctx, facts.current),
    }
  );
}

export function activeSkilledWorkerRowE(
  timeline: PersonTimeline,
  episode: ImmigrationEpisode,
  date: IsoDate,
) {
  const answer = episode.skilledWorkerRowE;
  if (answer?.qualifying === undefined || episodeOn(timeline, date) !== episode)
    return undefined;
  const fields = skilledWorkerSettlementFields(timeline, answer.date);
  return fields?.current === episode
    ? filterRowEEvidence(answer, fields)
    : undefined;
}

function settlementSalaryCheck(going: boolean) {
  return (ctx: RuleContext) => {
    const result = settlementSalary(ctx, going);
    // HC 791 keeps SW 24.3 for settlement after 10 years (APP SW13).
    return onSkilledWorker(ctx.timeline, ctx.simulationDate) &&
      skilledWorkerFiveYearReformed(ctx)
      ? {
          ...result,
          assumptions: [
            ...(result.assumptions ?? []),
            textFor(ctx)(
              `${REFORM_FROM} 起递交的申请，SW 24.3 只用于满 ${TEN} 年的定居（SRC-814 APP SW13）；${FIVE} 年的薪资要求见 SW 23A.3。`,
              `For applications from ${REFORM_FROM}, SW 24.3 applies to settlement after ${TEN} years only (SRC-814 APP SW13); SW 23A.3 sets the salary for ${FIVE} years.`,
            ),
          ],
        }
      : result;
  };
}

function settlementSalary(
  ctx: RuleContext,
  going: boolean,
): Omit<RuleResult, 'sources'> & { sources?: RuleResult['sources'] } {
  const facts = settlementSalaryRows(ctx);
  if (!facts) {
    return {
      status: 'FAIL' as const,
      explanation: textFor(ctx)(
        '当前不是 Skilled Worker 主申请人许可。',
        'Current permission is not as a Skilled Worker main applicant.',
      ),
    };
  }
  const fields = settlementRowEFields(ctx, facts.current);
  const confirmed = rowEStatus(ctx, facts, fields, going);
  if (confirmed) return confirmed;
  const check = going ? ordinaryGoingRate : ordinarySalary;
  let ordinary = check(ctx, facts);
  // Each list reading is assessed (PD-655, PD-656): UNKNOWN only where their
  // results may differ, otherwise their common result (review215-2 risk 1).
  // Where one side is itself open, the rows are merged as for a blank answer
  // (review215-3 decision 1).
  if (facts.islPending.length) {
    const L = textFor(ctx);
    const [listed, unlisted, merged] = [true, false, undefined].map((isl) =>
      check(ctx, {
        ...facts,
        isl,
        rows: salaryRowsFor(facts.table3, facts.lowerRows, isl),
      }),
    );
    const decided =
      listed.status !== 'UNKNOWN' && unlisted.status !== 'UNKNOWN';
    const differ = listed.status !== unlisted.status;
    if (differ)
      ordinary = {
        ...(decided ? ordinary : merged),
        status: 'UNKNOWN',
        ...(decided &&
          ordinary.status !== 'UNKNOWN' && {
            explanation: L(
              `按清单岗位：${listed.explanation}不按清单岗位：${unlisted.explanation}`,
              `As a list job: ${listed.explanation} Otherwise: ${unlisted.explanation}`,
            ),
          }),
        pendingDetails: facts.islPending,
      };
    // The readings agree: say so rather than give one side's row basis
    // (review215-3 decision 6).
    else if (decided)
      ordinary = {
        ...listed,
        explanation:
          listed.explanation === unlisted.explanation
            ? listed.explanation
            : L(
                `各读法结论相同。按清单岗位：${listed.explanation}不按清单岗位：${unlisted.explanation}`,
                `All readings give the same result. As a list job: ${listed.explanation} Otherwise: ${unlisted.explanation}`,
              ),
      };
    else ordinary = merged;
    if (facts.islPending.includes('PD-655'))
      ordinary = {
        ...ordinary,
        assumptions: [
          ...(ordinary.assumptions ?? []),
          salaryListReadings(
            L,
            differ
              ? decided
                ? 'differ'
                : 'maybe'
              : decided
                ? 'agree'
                : 'open',
            facts.thirdReadingOpen,
          ),
        ],
      };
  }
  // An open list status is only noted where it can change the SW 24.3
  // result, the general salary or the going rate (task 221 follow-up).
  if (facts.islOpen && !listMatters(ctx, facts))
    ordinary = {
      ...ordinary,
      assumptions: ordinary.assumptions?.filter((a) => a !== facts.islOpen),
    };
  // Without Row E evidence, known Tier 2 work can change either check.
  // The general salary floor can rule out a pass after the allowance cutoff.
  // SW 14.4(d) uses all sponsored hours, so ordinary pay cannot clear it in advance.
  const affected =
    ordinary.status !== 'UNKNOWN' &&
    (going ||
      ordinary.status !== 'FAIL' ||
      !belowRowEFloor(facts.current.salary, ctx.simulationDate));
  return missingRowE(ctx, facts.current, fields, affected) ?? ordinary;
}

/**
 * Whether the rows for a list job and for another job give different
 * results, for the general salary or the going rate (SW 24.3); an open
 * result either way may still turn on it.
 */
function listMatters(ctx: RuleContext, facts: SalaryFacts) {
  return [ordinarySalary, ordinaryGoingRate].some((check) => {
    const [listed, unlisted] = [true, false].map(
      (isl) =>
        check(ctx, {
          ...facts,
          isl,
          rows: salaryRowsFor(facts.table3, facts.lowerRows, isl),
        }).status,
    );
    return listed !== unlisted || listed === 'UNKNOWN';
  });
}

/** The three PD-655 readings of the list deletion for a settlement application. */
function salaryListReadings(
  L: Lang,
  results: 'differ' | 'maybe' | 'agree' | 'open',
  thirdOpen: boolean,
) {
  const deleted = cl.values.skilledWorkerIslDeletedFrom.value;
  return (
    L(
      `最近一次许可的 CoS 在 ${deleted} 前签发，本次定居申请在该日或之后递交。HC 791 的过渡规定按许可申请的 CoS 签发日分界，定居申请没有 CoS，可有三种读法：按最近一次许可的 CoS 签发日分界，沿用当时的判断；在定居申请当日套用 HC 791 的 SW 11.1，"最近一次许可"即这段许可本身，按当时的规则看它是否在清单上，结论同前；把"最近一次许可"读作这段许可之前的上一段 Skilled Worker 许可，则须上一段按清单岗位担保。原文未说定居申请按哪一种（SRC-814 Implementation p5、APP SW9）。`,
      `The CoS for the latest grant was issued before ${deleted}, and this settlement application is made on or after that date. HC 791's transitional provision divides applications by the CoS date; a settlement application has none, so there are three readings: by the CoS date of the latest grant, the earlier assessment stands; applying HC 791 SW 11.1 on the date of the settlement application, the "most recent permission" is the latest grant itself, judged on the list under the rules at that time, which gives the same; reading "most recent permission" as the Skilled Worker grant before the latest one, that grant must have been sponsored on the list. HC 791 does not say which applies to settlement (SRC-814 Implementation p5, APP SW9).`,
    ) +
    (results === 'differ' || results === 'maybe'
      ? thirdOpen
        ? L(
            '按第三种读法，上一段许可是否按清单岗位担保无法确定，各读法结论可能不同（PD-655）。',
            ' Under the third reading, whether the previous grant was sponsored on the list cannot be established, so the readings may give different results (PD-655).',
          )
        : results === 'maybe'
          ? L(
              '各读法结论可能不同（PD-655）。',
              ' The readings may give different results (PD-655).',
            )
          : L(
              '各读法结论不同（PD-655）。',
              ' The readings give different results (PD-655).',
            )
      : results === 'agree'
        ? L(
            '各读法结论相同，按该结论。',
            ' All readings give the same result, which is used.',
          )
        : '')
  );
}

function salaryStatus(statuses: RuleResult['status'][]): RuleResult['status'] {
  return statuses.every((status) => status === statuses[0])
    ? statuses[0]
    : 'UNKNOWN';
}

export const clSwSalary = defineRule(
  {
    id: 'CL-SW-SALARY',
    ruleSetId: RULE_SET,
    title: 'Skilled Worker 定居薪资（general salary）',
    titleEn: 'Skilled Worker settlement salary (general salary)',
    sources: [
      { srcId: 'SRC-004', locator: 'SW 24.2' },
      { srcId: 'SRC-004', locator: 'SW 24.3' },
      { srcId: 'SRC-004', locator: 'SW 4.2(b)' },
      { srcId: 'SRC-004', locator: 'SW 11.1–11.3' },
      { srcId: 'SRC-004', locator: 'SW A1.1' },
      { srcId: 'SRC-017', locator: 'Table 3' },
      immigrationSalaryListOccupations.source,
    ],
    pendingDetails: ['PD-655', 'PD-656'],
  },
  settlementSalaryCheck(false),
);

/** The word for the job held on the day of `ctx`: none for a filing to come. */
const nowIn = (ctx: RuleContext) =>
  ctx.projectedFrom || filingContexts.has(ctx)
    ? ''
    : textFor(ctx)('当前', 'current ');

function ordinarySalary(
  ctx: RuleContext,
  facts: SalaryFacts,
): Omit<RuleResult, 'sources'> {
  const L = textFor(ctx);
  const now = nowIn(ctx);
  const {
    current: { salary, socCode },
    rows,
    assumptions,
  } = facts;
  if (salary === undefined) {
    return {
      status: 'UNKNOWN',
      explanation: L(
        `未填写${now} Skilled Worker 工作的年薪。`,
        `Salary for the ${now}Skilled Worker job not provided.`,
      ),
      assumptions,
    };
  }
  const thresholds = rows
    .map((row) => `row ${row}: ${gbp(SALARY_THRESHOLDS[row].value)}`)
    .join(L('；', '; '));
  const status = salaryStatus(
    rows.map((row) =>
      salary >= SALARY_THRESHOLDS[row].value ? 'PASS' : 'FAIL',
    ),
  );
  if (status === 'UNKNOWN' || (!socCode && status === 'FAIL')) {
    return {
      status: 'UNKNOWN',
      explanation: L(
        `${now}年薪 ${gbp(salary)}。核对职业代码、最近一次担保及旧规资格后，才能确定 SW 24.3 的一般薪资门槛（${thresholds}）。`,
        `${now ? 'Current salary' : 'The salary'} is ${gbp(salary)}. Check the occupation code, most recent sponsorship and transitional eligibility to determine the general salary threshold under SW 24.3 (${thresholds}).`,
      ),
      assumptions,
    };
  }
  return {
    status,
    explanation: L(
      `${now}年薪 ${gbp(salary)}，${status === 'PASS' ? '达到' : '低于'} SW 24.3 的一般薪资门槛（${thresholds}）。`,
      `The ${now}salary of ${gbp(salary)} ${status === 'PASS' ? 'meets' : 'is below'} the general salary threshold under SW 24.3 (${thresholds}).`,
    ),
    assumptions,
  };
}

// Going-rate tables for each SW 24.3 row, in lookup order (row D's Table 3
// occupations use the national pay scales in Tables 3–5, not extracted).
const GOING_RATE_TABLES: Record<SalaryRow, GoingRate['table'][]> = {
  A: ['1', '1a'],
  B: ['1', '1a'],
  C: ['2', '2aa', '2a'],
  D: ['2', '2aa', '2a'],
};

/** SW 6.1 and SRC-017 Tables 1a, 2aa and 2a. */
function rateIsAvailable(
  rate: GoingRate,
  facts: NonNullable<ReturnType<typeof settlementSalaryRows>>,
) {
  const { first, current, isl, pre2024 } = facts;
  if (rate.table === '2a') return pre2024 === true;
  if (rate.table !== '1a' && rate.table !== '2aa') return true;
  const exception = current.skilledWorkerSponsorshipException;
  return (
    first.validFrom < cl.values.skilledWorkerPre2025RulesBefore.value ||
    (rate.table === '2aa' && pre2024 === true) ||
    isl === true ||
    exception === 'TEMPORARY_SHORTAGE_LIST' ||
    exception === (rate.table === '1a' ? 'OPTION_D' : 'OPTION_I')
  );
}

export const clSwGoingRate = defineRule(
  {
    id: 'CL-SW-GOING-RATE',
    ruleSetId: RULE_SET,
    title: 'Skilled Worker 定居薪资（going rate）',
    titleEn: 'Skilled Worker settlement salary (going rate)',
    sources: [
      { srcId: 'SRC-004', locator: 'SW 24.3' },
      { srcId: 'SRC-004', locator: 'SW 6.1–6.1A, SW 11.1–11.3' },
      { srcId: 'SRC-004', locator: 'SW 14.4' },
      goingRates.source,
      { srcId: 'SRC-017', locator: 'Table 3, going rate column' },
      immigrationSalaryListOccupations.source,
    ],
    pendingDetails: ['PD-655', 'PD-656'],
  },
  settlementSalaryCheck(true),
);

function ordinaryGoingRate(
  ctx: RuleContext,
  facts: SalaryFacts,
): Omit<RuleResult, 'sources'> {
  const L = textFor(ctx);
  const now = nowIn(ctx);
  const {
    current: { socCode, salary },
    rows,
    table3,
  } = facts;
  if (socCode === undefined) {
    return {
      status: 'UNKNOWN',
      explanation: L(
        `未填写${now} Skilled Worker 工作的 SOC 2020 职业代码，无法查 going rate。`,
        `SOC 2020 code for the ${now}Skilled Worker job not provided, so the going rate cannot be looked up.`,
      ),
    };
  }
  if (table3) {
    const directlyListed = table3DirectPayOccupations[socCode];
    const payBasis =
      directlyListed === 'SOME_JOBS'
        ? L(
            '部分岗位由 Table 3 直接列金额，其余须查 Table 4',
            'Table 3 lists amounts for some jobs; the others use Table 4',
          )
        : directlyListed === 'ALL_JOBS'
          ? L(
              'Table 3 按岗位、地区和薪级列出金额',
              'Table 3 lists amounts by job, nation and grade',
            )
          : L(
              '薪级须查 Table 4 / 5',
              'The relevant pay band is in Table 4 / 5',
            );
    return {
      status: 'UNKNOWN',
      explanation: L(
        `SOC ${socCode}：${payBasis}，本工具无法核对适用的 going rate（SRC-017 Tables 3–5）。`,
        `SOC ${socCode}: ${payBasis}. This tool cannot check the applicable going rate (SRC-017 Tables 3–5).`,
      ),
    };
  }
  if (salary === undefined) {
    return {
      status: 'UNKNOWN',
      explanation: L(
        `未填写${now} Skilled Worker 工作的年薪。`,
        `Salary for the ${now}Skilled Worker job not provided.`,
      ),
    };
  }
  const assumptions = [
    L(
      `going rate 按每周 ${cl.values.goingRateWeeklyHours.value} 小时的全额年薪比较，未按实际工时折算（SW 14.4；SRC-017 Table 1 引言）。`,
      `The going rate is compared as the full annual salary for a ${cl.values.goingRateWeeklyHours.value}-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).`,
    ),
  ];
  const rates = rows.map((row) =>
    GOING_RATE_TABLES[row]
      .map((table) =>
        goingRates.rows.find((r) => r.table === table && r.socCode === socCode),
      )
      .find((rate) => rate && rateIsAvailable(rate, facts)),
  );
  if (rates.some((rate) => rate?.table === '2a')) {
    assumptions.push(
      L(
        'Table 2a 还要求为同一 sponsor 工作（SW 6.1(f)），本工具未核对。',
        'Table 2a also requires working for the same sponsor (SW 6.1(f)); this tool does not check this.',
      ),
    );
  }
  const status = salaryStatus(
    rates.map((rate) =>
      !rate ? 'UNKNOWN' : salary >= rate.goingRate ? 'PASS' : 'FAIL',
    ),
  );
  const thresholds = rates
    .flatMap((rate, index) =>
      rate
        ? [`row ${rows[index]}, Table ${rate.table}: ${gbp(rate.goingRate)}`]
        : [],
    )
    .join(L('；', '; '));
  return {
    status,
    explanation:
      status === 'UNKNOWN'
        ? L(
            `无法确定 SOC ${socCode} 适用的 going rate。请核对 SW 24.3 的薪资行、职业代码与许可记录；Table 1a / 2aa 可按旧规资格或适用的 Option D / I、Temporary Shortage List 担保例外（SW 6.1）。`,
            `The going rate for SOC ${socCode} cannot be confirmed. Check the row under SW 24.3, the occupation and the permission history; Tables 1a / 2aa allow transitional eligibility or the applicable Option D / I or Temporary Shortage List sponsorship exception (SW 6.1).`,
          )
        : L(
            `SOC ${socCode} 的 going rate（${thresholds}）；${now}年薪 ${gbp(salary)}，${status === 'PASS' ? '已达到' : '低于要求'}。`,
            `The going rate for SOC ${socCode} (${thresholds}); the ${now}salary of ${gbp(salary)} ${status === 'PASS' ? 'meets it' : 'is below it'}.`,
          ),
    assumptions,
  };
}

// ---------- HC 791: settlement after 5 or 10 years (SRC-814) ----------

const REFORM_FROM = cl.values.skilledWorkerEarnedSettlementFrom.value;
const FIVE = cl.values.skilledWorkerQualifyingYears.value;
const TEN = cl.values.skilledWorkerQualifyingYearsTen.value;
const MONTHS = cl.values.skilledWorkerCareEarningsMonths.value;

/** HC 791 decides a Skilled Worker settlement application made on `date`. */
export const underEarnedSettlementRules = (date: IsoDate) =>
  date >= REFORM_FROM;

/** The contexts skilledWorkerFiling checks a filing date in. */
const filingContexts = new WeakSet<RuleContext>();

/**
 * The 5-year filing seen from `ctx`: the day the 5-year candidate files on
 * (skilledWorkerFiling), which a failing salary or the one-off window can
 * move to a later grant or period (task 221, risk 4). Otherwise, and in the
 * contexts skilledWorkerFiling checks, the simulation date or the later day
 * the period completes, assuming the last grant is renewed. The answers for a
 * day being checked are the ones given for it (`answered`), also where that
 * renewal moves it on.
 */
function atFiveYearFiling(ctx: RuleContext) {
  const projected = skilledWorkerResidence(ctx)?.applicationDate;
  const date =
    (filingContexts.has(ctx)
      ? undefined
      : skilledWorkerFiling(ctx)?.applicationDate) ??
    (projected && projected > ctx.simulationDate
      ? projected
      : ctx.simulationDate);
  const filing = {
    ...ctx,
    timeline: timelineAtFiling(ctx.timeline, date),
    simulationDate: date,
  };
  return {
    filing,
    residence: skilledWorkerResidence(filing),
    answered: filingContexts.has(ctx) ? ctx.simulationDate : date,
  };
}

/** Whether HC 791 decides the 5-year filing seen from `ctx`. */
export const skilledWorkerFiveYearReformed = (ctx: RuleContext) =>
  underEarnedSettlementRules(atFiveYearFiling(ctx).filing.simulationDate);

/**
 * The SW 23A.3 rows of the 5-year filing seen from `ctx` under HC 791, and
 * whether they are rows A and B only, whose period is Skilled Worker
 * permission in their jobs (SW 21.2–21.3) from `occupationStart`.
 */
export function fiveYearBasis(ctx: RuleContext) {
  const { filing, residence } = atFiveYearFiling(ctx);
  const date = filing.simulationDate;
  if (!underEarnedSettlementRules(date) || !residence?.applicationDate)
    return undefined;
  const basis = fiveYearRows(filing, settlementSalaryRows(filing)!);
  return {
    ...basis,
    date,
    rowsAB: !basis.rows.some((row) => row === 'C' || row === 'D'),
  };
}

/**
 * The SW 21.2(a) and row A answers given for a filing on `date` (task 189
 * design), for the first date answered or another one (review221-7). The
 * refusal is one answer for every date (`refused`).
 */
const answersOn = (
  answers: SkilledWorkerFiveYear | undefined,
  date: IsoDate,
): SkilledWorkerFiveYearFiling | undefined =>
  answers?.date === date
    ? answers
    : answers?.filings?.find((entry) => entry.date === date);

/** `ctx` without the HC 791 answers. */
const unanswered = (ctx: RuleContext): RuleContext =>
  ctx.timeline.skilledWorkerFiveYear
    ? {
        ...ctx,
        timeline: { ...ctx.timeline, skilledWorkerFiveYear: undefined },
      }
    : ctx;

type Maybe = boolean | undefined;
const and3 = (...values: Maybe[]): Maybe =>
  values.includes(false)
    ? false
    : values.includes(undefined)
      ? undefined
      : true;

/**
 * SW 21.2(a), as the dates of a grant settle it: was it applied for before
 * `cutoff`? One that started before it was. A CoS assigned on or after it
 * (SW 1.2(d)), or a previous permission running up to the grant that itself
 * started on or after it, rules that out.
 */
export const appliedForBefore = (
  timeline: PersonTimeline,
  e: ImmigrationEpisode,
  cutoff: IsoDate,
): Maybe =>
  e.validFrom < cutoff
    ? true
    : (e.sponsorshipCertificateDate !== undefined &&
          e.sponsorshipCertificateDate >= cutoff) ||
        (episodeOn(timeline, addDays(e.validFrom, -1))?.validFrom ?? '') >=
          cutoff
      ? false
      : undefined;

/**
 * The grants among `grants` that `appliedForBefore` leaves open. Without an
 * answer or an older CoS date, one still to start on the simulation date
 * (`planned`) is not taken as applied for before `cutoff`; `undecided` ones
 * may have been. `missingCos` is the first of those without a CoS date.
 */
export function openGrants(
  timeline: PersonTimeline,
  grants: ImmigrationEpisode[],
  cutoff: IsoDate,
) {
  const open = grants.filter(
    (e) => appliedForBefore(timeline, e, cutoff) === undefined,
  );
  const planned = open.filter(
    (e) => e.planned && !e.sponsorshipCertificateDate,
  );
  const undecided = open.filter((e) => !planned.includes(e));
  return {
    open,
    planned,
    undecided,
    missingCos: undecided.find((e) => !e.sponsorshipCertificateDate),
  };
}

/**
 * For a grant without a CoS date that starts more than 3 months after
 * `cutoff`. The start date on a CoS is no later than that after the
 * application (SW 5.1(c)), so it points to a later one, but permission can
 * start later than the job where the decision is slow.
 */
export function lateStartHint(
  L: Lang,
  { validFrom }: ImmigrationEpisode,
  cutoff: IsoDate,
): string | undefined {
  const months = cl.values.skilledWorkerCertificateStartMonths.value;
  return validFrom >= addMonths(cutoff, months)
    ? L(
        `CoS（担保证书）上的开工日不得晚于申请后 ${months} 个月（SRC-004 SW 5.1(c)），而这段许可 ${validFrom} 才开始，多半不是 ${cutoff} 前申请的；请补填它的 CoS 签发日，或在问卷问到这一点时直接回答。`,
        ` The start date on a CoS (certificate of sponsorship) is no more than ${months} months after the application (SRC-004 SW 5.1(c)), and this permission only started on ${validFrom}, so it was probably not applied for before ${cutoff}. Add its CoS issue date, or answer the question when the questionnaire asks it.`,
      )
    : undefined;
}

/**
 * SW 23A.3 rows. B3 = the whole period in Table 3 jobs (SW 21.3); B3A = the
 * whole period in Table 3a jobs under the transitional arrangement
 * (SW 21.2(b)(ii)); BM = row B for a period mixing the two (PD-654).
 */
type FiveYearRow = 'A' | 'B3' | 'B3A' | 'BM' | 'C' | 'D';

/**
 * SW 21.2–21.4 and SW 23A.3: the rows that can apply to a 5-year filing on
 * `filing.simulationDate`, with whether the period includes a grant applied
 * for before the SW 21.2(a) cut-off. `answered`: the day the answers read are
 * for.
 */
function fiveYearRows(
  filing: RuleContext,
  facts: SalaryFacts,
  answered = filing.simulationDate,
) {
  const { timeline, simulationDate: date } = filing;
  const residence = skilledWorkerResidence(filing)!;
  const cutoff = cl.values.skilledWorkerTransitionalApplicationsBefore.value;
  const answer = answersOn(
    timeline.skilledWorkerFiveYear,
    answered,
  )?.appliedBefore;
  const care = (soc: string) =>
    cl.values.skilledWorkerCareOccupations.value.includes(soc);
  const table3 = (soc: string) =>
    inTable(nationalPayScaleOccupations.rows, soc);
  const table3a = (soc: string) =>
    inTable(nationalPayScaleBelowRqf6Occupations.occupations, soc);
  /**
   * Rows A and B need the 5-year continuous period as Skilled Worker
   * permission in their jobs (SW 21.2–21.3). CR 1.1 on a run of those
   * permissions only, counted back from a day up to 28 days after the
   * application (CR 1.1(b)), checks the jobs, the gaps and the absences in
   * it together (review221-2 problem 1; task 221 problem 2). A grant
   * without a SOC code counts only on the lenient run, which leaves the row
   * open. SW 21.2(a) is read over the period counted back from the
   * earliest day the run allows.
   */
  const inJobs = (job: (soc: string) => boolean, last = job) => {
    const period = (lenient: boolean) => {
      const fits =
        (test: (soc: string) => boolean) => (e: ImmigrationEpisode) =>
          isSkilledWorker(e) &&
          (e.socCode === undefined ? lenient : test(e.socCode));
      // SW 21.2(b)(i): the last grant of the period is the one held on the
      // day it is counted back from (CR 1.1(b)), not only on the
      // application (review221-7 problem); any such day in the 28 days will
      // do (review221-8 risk 1).
      const run = currentResidence(timeline, date, fits(job), FIVE, {
        appliesOn: fits(last),
        endsOn: fits(last),
      });
      return run?.applicationDate === date ? run : undefined;
    };
    const facts = (found: CurrentResidence) => {
      const back = addYears(found.referenceDate, -FIVE);
      const from = found.start > back ? found.start : back;
      const held = timeline.episodes.filter(
        (e) => isSkilledWorker(e) && e.validFrom <= found.referenceDate,
      );
      // A grant that ran out before the period starts is not in it: the
      // renewal assumed after it takes an application still to be made
      // (task 285).
      const grants = held.filter((e) => recordedEnd(e) >= from);
      const lapsed = grants.length
        ? undefined
        : {
            from,
            end: held.map(recordedEnd).sort().at(-1)!,
            // Otherwise the five years just reach back past its end.
            restarted: found.start >= back,
          };
      const { open, planned, undecided, missingCos } = openGrants(
        timeline,
        grants,
        cutoff,
      );
      const fromDates: Maybe = grants.some((e) =>
        appliedForBefore(timeline, e, cutoff),
      )
        ? true
        : open.length
          ? undefined
          : false;
      // The answer comes first; without one, a grant still to start is not
      // taken as applied for before the cut-off.
      const onlyPlanned =
        fromDates === undefined && answer === undefined && !undecided.length;
      const [start] = planned.map((e) => e.validFrom).sort();
      return {
        period: found,
        fromDates,
        before: onlyPlanned ? false : (fromDates ?? answer),
        grants,
        lapsed,
        planned: onlyPlanned
          ? { from, start, restarted: from === found.start && from > start }
          : undefined,
        missingCos,
      };
    };
    const strict = period(false);
    const lenient = period(true);
    if (strict) {
      const own = facts(strict);
      // A period reaching back over a grant without a SOC code may meet
      // SW 21.2(a) where the later one without it cannot: open until the
      // code is added (review221-5 risk 2).
      const wider =
        own.before === false && lenient && lenient.start < strict.start
          ? facts(lenient)
          : undefined;
      return wider && wider.before !== false
        ? { status: undefined as Maybe, ...wider }
        : { status: true as Maybe, ...own };
    }
    if (lenient) return { status: undefined as Maybe, ...facts(lenient) };
    return {
      status: false as Maybe,
      period: undefined as CurrentResidence | undefined,
      fromDates: false as Maybe,
      before: false,
      grants: [] as ImmigrationEpisode[],
      lapsed: undefined,
      planned: undefined,
      missingCos: undefined,
    };
  };
  // SW 21.2(b)(i): the latest job a care worker, earlier ones care worker or
  // Table 3 / 3a health and education jobs; (ii) Table 3a jobs.
  const careRun = inJobs(
    (soc) => care(soc) || table3(soc) || table3a(soc),
    care,
  );
  const table3Run = inJobs(table3);
  const table3aRun = inJobs(table3a);
  const rowA = and3(careRun.status, careRun.before);
  const rowB3 = table3Run.status;
  const rowB3a = and3(table3aRun.status, table3aRun.before);
  // Table 3 and Table 3a jobs in one period are literally neither SW 21.3
  // nor SW 21.2(b)(ii) (PD-654): row B stays possible.
  const healthRun =
    rowB3 === false && table3aRun.status === false
      ? inJobs((soc) => table3(soc) || table3a(soc))
      : undefined;
  // A missing SOC code that could complete the mix keeps it possible
  // (review221-3 risk).
  const mixed = healthRun !== undefined && healthRun.status !== false;
  const rows: FiveYearRow[] = [];
  if (rowA !== false) rows.push('A');
  if (rowB3 !== false) rows.push('B3');
  if (rowB3a !== false) rows.push('B3A');
  if (mixed) rows.push('BM');
  if (rowA !== true && rowB3 !== true && rowB3a !== true) {
    if (facts.lowerRows !== false) rows.push('C');
    if (facts.lowerRows !== true) rows.push('D');
  }
  // The period of the possible rows A and B: their own 5 years start with
  // the permission in their jobs, or with the residence if later.
  const inTheJobs = [
    rows.includes('A') && careRun.period,
    rows.includes('B3') && table3Run.period,
    rows.includes('B3A') && table3aRun.period,
    mixed && healthRun?.period,
  ].filter((run) => !!run);
  const jobStart = inTheJobs.map(({ start }) => start).sort()[0];
  // The row met only by counting back from a later day, for the text.
  const met = [
    rowA === true && careRun.period,
    rowB3 === true && table3Run.period,
    rowB3a === true && table3aRun.period,
  ].find((run) => !!run);
  return {
    rows,
    mixed,
    /** The period in the jobs of a row, where it rests on section 3C. */
    pending: inTheJobs.find((run) => run.reliesOnSection3C),
    // Only a missing SOC code leaves the mix open.
    mixedOpen: mixed && healthRun?.status === undefined,
    countedFrom:
      met && met.referenceDate > date && met.start > residence.start
        ? met.start
        : undefined,
    occupationStart:
      jobStart && jobStart > residence.start ? jobStart : residence.start,
    // The jobs of SW 21.2(b) without the SW 21.2(a) application date: rows
    // C and D apply only if rows A and B are read to require it (PD-653).
    afterCutoff:
      (careRun.status === true && careRun.before === false) ||
      (table3aRun.status === true && table3aRun.before === false),
    // Rows A and B3A ruled out because no recorded permission is left in the
    // period.
    lapsed: careRun.lapsed ?? table3aRun.lapsed,
    // Or because the permission in it has not started yet.
    planned:
      rowA === false && rowB3a === false
        ? (careRun.planned ?? table3aRun.planned)
        : undefined,
    // The first grant whose CoS date could settle the question.
    missingCos: careRun.missingCos ?? table3aRun.missingCos,
    applicationUnknown:
      rowA !== true &&
      rowB3a !== true &&
      ((careRun.status !== false && careRun.before === undefined) ||
        (table3aRun.status !== false && table3aRun.before === undefined)),
    asksApplied:
      (careRun.status !== false && careRun.fromDates === undefined) ||
      (table3aRun.status !== false && table3aRun.fromDates === undefined),
    // The grants the SW 21.2(a) question is about.
    appliedGrants: (careRun.status !== false ? careRun : table3aRun).grants,
  };
}

/**
 * The SW 21.2(a) answer for a filing on `on` about exactly `grants`, so that
 * the reform column reads it for the same filing and the same grants the
 * questionnaire asked about (review221-5 problem): on that day, or for a
 * principal taken as settled by then, on the day they applied.
 */
export function appliedBeforeAnswer(
  timeline: PersonTimeline,
  on: IsoDate,
  grants: ImmigrationEpisode[],
) {
  const { simulationDate: date } = fiveYearFilingFrom(timeline, on);
  const answer = answersOn(timeline.skilledWorkerFiveYear, date)?.appliedBefore;
  const filing = {
    timeline: timelineAtFiling(timeline, date),
    simulationDate: date,
  };
  const facts =
    answer !== undefined && skilledWorkerResidence(filing)
      ? settlementSalaryRows(filing)
      : undefined;
  if (!facts) return undefined;
  // A grant by its start and job: the projection to a filing after the last
  // recorded day extends that grant's end (review221-6 problem).
  const key = (list: ImmigrationEpisode[]) =>
    list
      .map((e) => `${e.validFrom}/${e.socCode ?? ''}`)
      .sort()
      .join();
  return key(fiveYearRows(filing, facts).appliedGrants) === key(grants)
    ? answer
    : undefined;
}

const ROW_BASIS: Record<FiveYearRow, [string, string]> = {
  A: [
    'row A，过渡安排下的 care worker（SW 21.2(b)(i)）',
    'row A, care worker under the transitional arrangement (SW 21.2(b)(i))',
  ],
  B3: [
    'row B，合格期全部为 Table 3 职业（SW 21.3）',
    'row B, the whole period in Table 3 jobs (SW 21.3)',
  ],
  B3A: [
    'row B，过渡安排下合格期全部为 Table 3a 职业（SW 21.2(b)(ii)）',
    'row B, the whole period in Table 3a jobs under the transitional arrangement (SW 21.2(b)(ii))',
  ],
  BM: [
    'row B 待定，合格期混有 Table 3 与 Table 3a 职业，字面上不属 SW 21.3 或 SW 21.2(b)(ii)（PD-654）',
    'row B to be confirmed, as the period mixes Table 3 and Table 3a jobs, literally neither SW 21.3 nor SW 21.2(b)(ii) (PD-654)',
  ],
  C: ['row C，满足 SW 4.2(b)', 'row C, meets SW 4.2(b)'],
  D: ['row D，其余情形', 'row D, all other cases'],
};

// Going-rate tables named in each SW 23A.3 row, in lookup order. Row B and
// the Table 3 and 3a occupations of rows C and D use the national pay scales
// (Tables 3 to 5; task 221, suggestion 1).
const FIVE_YEAR_TABLES: Record<'A' | 'C' | 'D', GoingRate['table'][]> = {
  A: ['2aa', '1a'],
  C: ['2', '2aa', '2a'],
  D: ['1', '1a'],
};

const worst = (statuses: RuleResult['status'][]): RuleResult['status'] =>
  statuses.includes('FAIL')
    ? 'FAIL'
    : statuses.includes('UNKNOWN')
      ? 'UNKNOWN'
      : 'PASS';

/** One SW 23A.3 row: general salary, going rate and, in row A, earnings. */
function fiveYearRow(
  row: FiveYearRow,
  filing: RuleContext,
  facts: SalaryFacts,
  answered: IsoDate,
  late: boolean | undefined,
  L: Lang,
) {
  const { salary, socCode } = facts.current;
  const date = filing.simulationDate;
  const threshold = (
    row === 'C' || row === 'D'
      ? cl.values.skilledWorkerFiveYearSalary
      : cl.values.skilledWorkerTransitionalSalary
  ).value;
  const statuses: RuleResult['status'][] = [
    salary === undefined ? 'UNKNOWN' : salary >= threshold ? 'PASS' : 'FAIL',
  ];
  const parts = [
    salary === undefined
      ? L(
          `未填年薪，一般薪资门槛 ${gbp(threshold)}`,
          `salary not provided, against a general salary of ${gbp(threshold)}`,
        )
      : L(
          `年薪 ${gbp(salary)}，${salary >= threshold ? '达到' : '低于'}一般薪资门槛 ${gbp(threshold)}`,
          `salary of ${gbp(salary)} ${salary >= threshold ? 'meets' : 'is below'} the general salary of ${gbp(threshold)}`,
        ),
  ];
  let table: GoingRate['table'] | undefined;
  if (
    row === 'B3' ||
    row === 'B3A' ||
    row === 'BM' ||
    (row !== 'A' &&
      (inTable(nationalPayScaleOccupations.rows, socCode) ||
        inTable(nationalPayScaleBelowRqf6Occupations.occupations, socCode)))
  ) {
    statuses.push('UNKNOWN');
    parts.push(
      L(
        'going rate 按 Appendix Skilled Occupations Tables 3–5 的全国薪级，本工具无法核对',
        'the going rate follows the national pay scales in Tables 3 to 5 of Appendix Skilled Occupations, which this tool cannot check',
      ),
    );
  } else {
    const rate =
      socCode === undefined
        ? undefined
        : FIVE_YEAR_TABLES[row]
            .map((name) =>
              goingRates.rows.find(
                (r) => r.table === name && r.socCode === socCode,
              ),
            )
            .find((r) => r && (row === 'A' || rateIsAvailable(r, facts)));
    table = rate?.table;
    const below = !!rate && salary !== undefined && salary < rate.goingRate;
    statuses.push(
      !rate || salary === undefined ? 'UNKNOWN' : below ? 'FAIL' : 'PASS',
    );
    parts.push(
      rate
        ? L(
            `${below ? '低于 ' : ''}going rate（Table ${rate.table}）${gbp(rate.goingRate)}`,
            `${below ? 'below the ' : ''}going rate (Table ${rate.table}) ${gbp(rate.goingRate)}`,
          )
        : L(
            `无法确定 SOC ${socCode ?? '（未填）'} 适用的 going rate`,
            `the going rate for SOC ${socCode ?? '(not provided)'} cannot be confirmed`,
          ),
    );
  }
  if (row === 'A') {
    const earnings = answersOn(
      filing.timeline.skilledWorkerFiveYear,
      answered,
    )?.careEarnings;
    const amount = gbp(cl.values.skilledWorkerCareEarnings.value);
    statuses.push(
      earnings === undefined ? 'UNKNOWN' : earnings ? 'PASS' : 'FAIL',
    );
    parts.push(
      earnings === undefined && late
        ? L(
            `${FIVE} 年申请的期限已过，所以没有再问 ${MONTHS} 个月的收入（SW 19.2(e)(ii)）`,
            `the deadline for applying after ${FIVE} years has passed, so earnings over ${MONTHS} months are not asked about (SW 19.2(e)(ii))`,
          )
        : earnings === undefined
          ? L(
              `截至 ${date} 的 ${MONTHS} 个月内（自雇的，在该日前最近一个完整的 financial year 内）来自担保方的收入，经适用的调整后是否达到 ${amount} 的要求待确认（SW 23A.5–23A.7）`,
              `whether earnings from the sponsor in the ${MONTHS} months to ${date} (if self-employed, in the last full financial year before that date) reach ${amount} is to be confirmed, after any adjustment that applies (SW 23A.5–23A.7)`,
            )
          : L(
              `截至 ${date} 的 ${MONTHS} 个月内（自雇的，在该日前最近一个完整的 financial year 内）来自担保方的收入，经适用的调整后${earnings ? '达到' : '仍未达到'} ${amount} 的要求（SW 23A.5–23A.7）`,
              `earnings from the sponsor in the ${MONTHS} months to ${date} (if self-employed, in the last full financial year before that date) ${earnings ? 'reach' : 'do not reach'} ${amount}${earnings ? '' : ', even'} after any adjustment that applies (SW 23A.5–23A.7)`,
            ),
    );
  }
  const [zh, en] = ROW_BASIS[row];
  return {
    status: worst(statuses),
    table,
    text: L(`${zh}：${parts.join('，')}`, `${en}: ${parts.join(', ')}`),
  };
}

const hc791 = (locator: string) => ({ srcId: 'SRC-814', locator });

const notOnSkilledWorker = (L: Lang) => ({
  status: 'FAIL' as const,
  explanation: L(
    '当前不是 Skilled Worker 主申请人许可。',
    'Current permission is not as a Skilled Worker main applicant.',
  ),
});

const beforeReform = (L: Lang, date: IsoDate) => ({
  status: 'PASS' as const,
  explanation: L(
    `申请日 ${date} 早于 ${REFORM_FROM}，按此前的 Rules 审理，不适用 HC 791 的 ${FIVE} 年条件（SRC-814 Implementation）。`,
    `The application on ${date} is before ${REFORM_FROM} and is decided under the earlier rules, so the HC 791 conditions for ${FIVE} years do not apply (SRC-814 Implementation).`,
  ),
});

const noFiveYearDate = (L: Lang) => ({
  status: 'FAIL' as const,
  explanation: L(
    `按已申报的许可和行程，无法给出 ${FIVE} 年合格期的申请日。`,
    `The recorded permissions and travel do not support an application date for a ${FIVE}-year qualifying period.`,
  ),
});

const FIVE_YEAR_SOURCES = [
  hc791('APP SW11, SW 21.1–21.4, pp16–17'),
  hc791('APP SW12, SW 23A.1–23A.7, pp17–19'),
  hc791('Implementation, p6'),
  { srcId: 'SRC-815', locator: '§5.3–5.10, p3' },
  goingRates.source,
  { srcId: 'SRC-017', locator: 'Tables 3 and 3a' },
];

export const clSwFiveYear: Rule = defineRule(
  {
    id: 'CL-SW-FIVE-YEAR',
    ruleSetId: RULE_SET,
    title: `Skilled Worker ${FIVE} 年定居的依据与薪资（HC 791）`,
    titleEn: `Basis and salary for Skilled Worker settlement after ${FIVE} years (HC 791)`,
    sources: FIVE_YEAR_SOURCES,
    pendingDetails: ['PD-653', 'PD-654'],
  },
  (ctx) => {
    const L = textFor(ctx);
    if (!onSkilledWorker(ctx.timeline, ctx.simulationDate))
      return notOnSkilledWorker(L);
    const { filing, residence, answered } = atFiveYearFiling(ctx);
    const date = filing.simulationDate;
    if (!underEarnedSettlementRules(date)) return beforeReform(L, date);
    if (!residence?.applicationDate) return noFiveYearDate(L);
    // With the five years complete already, today's pay is what puts the
    // filing off (skilledWorkerFiling), as in CL-SW-SALARY.
    const { simulationDate } = ctx;
    const today = { ...ctx };
    filingContexts.add(today);
    const now =
      date > simulationDate &&
      skilledWorkerResidence(ctx)?.applicationDate === simulationDate
        ? clSwFiveYear.evaluate(today)
        : undefined;
    const facts = settlementSalaryRows(filing)!;
    const {
      rows,
      applicationUnknown,
      mixed,
      mixedOpen,
      afterCutoff,
      countedFrom,
      lapsed,
      planned,
      missingCos,
      pending: pendingApplication,
    } = fiveYearRows(filing, facts, answered);
    const { late: outOfTime } = oneOffFacts(ctx);
    const results = rows.map((row) =>
      fiveYearRow(row, filing, facts, answered, outOfTime, L),
    );
    const cutoff = cl.values.skilledWorkerTransitionalApplicationsBefore.value;
    const rowsStatus = salaryStatus(results.map((r) => r.status));
    // PD-653: read the other way, the SW 21.2(b) jobs make rows A and B the
    // relevant rows, which fail SW 21.2(a), so a pass or an open result is
    // in doubt; the explanation and the PD go together (review215-2).
    const doubtful = afterCutoff && rowsStatus !== 'FAIL';
    const status = doubtful ? 'UNKNOWN' : rowsStatus;
    const pending = [
      ...(doubtful ? ['PD-653'] : []),
      ...(mixed && rowsStatus === 'UNKNOWN' ? ['PD-654'] : []),
    ];
    const projected =
      date === ctx.simulationDate
        ? ''
        : L(
            `按预计申请日 ${date}：`,
            `For the projected application on ${date}: `,
          );
    const texts = results.map((r) => r.text);
    const barred = lapsed
      ? L(
          `${lapsed.restarted ? `离境超过上限，合格期要从 ${lapsed.from} 重新起算` : `合格期只算递交前的 ${FIVE} 年，从 ${lapsed.from} 起`}；原许可到 ${lapsed.end} 已经到期，以后的许可都不是 ${cutoff} 前申请的`,
          `${lapsed.restarted ? `absences over the limit restart the qualifying period on ${lapsed.from}` : `only the ${FIVE} years before the application count, from ${lapsed.from}`}. The original permission had expired by then, on ${lapsed.end}, and no later one is applied for before ${cutoff}`,
        )
      : planned &&
        L(
          `${planned.restarted ? `离境超过上限，合格期要从 ${planned.from} 重新起算，其中` : '合格期内'} ${planned.start} 起的许可${planned.start > ctx.simulationDate ? '' : '，在问卷的模拟日期那天'}还没有开始，不算 ${cutoff} 前申请的`,
          `${planned.restarted ? `absences over the limit restart the qualifying period on ${planned.from}, and the permission in it from` : 'the permission in the qualifying period from'} ${planned.start} ${planned.start > ctx.simulationDate ? 'has not started yet' : 'had not started on the simulation date of the questionnaire'}, so it is not treated as applied for before ${cutoff}`,
        );
    const late =
      applicationUnknown && missingCos
        ? lateStartHint(L, missingCos, cutoff)
        : undefined;
    return {
      status,
      explanation:
        projected +
        (results.length === 1
          ? L(`${texts[0]}。`, `${texts[0]}.`)
          : L(
              `职业或过渡资格未能确定，可能适用：${texts.join('；')}。`,
              `The occupation or transitional eligibility is unconfirmed. Possible rows: ${texts.join('; ')}.`,
            )) +
        (barred
          ? L(
              `不能凭过渡安排按 ${FIVE} 年申请的原因：${barred}，而过渡安排（care worker 与 Table 3a 职业）要求合格期内有 ${cutoff} 前申请获批的许可（SW 21.2(a)）。${rowsStatus === 'PASS' ? '' : `不符合上面所列条件的，须满 ${TEN} 年（SW 21.1(b)）。`}`,
              ` Why the ${FIVE}-year transitional arrangement does not apply: ${barred}, while the arrangement (care workers and Table 3a jobs) needs a permission in the period that was applied for before ${cutoff} (SW 21.2(a)).${rowsStatus === 'PASS' ? '' : ` Unless the conditions above are met, ${TEN} years are needed (SW 21.1(b)).`}`,
            )
          : '') +
        (late
          ? L(
              `过渡安排（care worker 与 Table 3a 职业）要求合格期内有 ${cutoff} 前申请获批的许可（SW 21.2(a)）。${late}`,
              ` The transitional arrangement (care workers and Table 3a jobs) needs a permission in the period that was applied for before ${cutoff} (SW 21.2(a)).${late}`,
            )
          : '') +
        (mixedOpen
          ? L(
              '合格期有许可未填 SOC 2020 代码，补填后才能确定是否混有 Table 3 与 Table 3a 职业。',
              ' A grant in the period has no SOC 2020 code; once it is added, whether the period mixes Table 3 and Table 3a jobs can be settled.',
            )
          : '') +
        (doubtful
          ? L(
              `合格期为 SW 21.2(b) 所列职业，但不含 ${cutoff} 前申请获批的许可（SW 21.2(a)）。若 rows A、B 只看职业条件，它们仍是适用的行、因 SW 21.2(a) 不满足而不能按 ${FIVE} 年申请；若以 SW 21.2(a) 为前提，则按上面的 rows C、D 判断。${rowsStatus === 'PASS' ? '原文两种读法结论不同' : `前一种读法不能按 ${FIVE} 年申请，后一种读法还要待上面各项确认`}（PD-653）。`,
              ` The period is in the jobs of SW 21.2(b) but includes no grant applied for before ${cutoff} (SW 21.2(a)). If rows A and B turn on the jobs alone, they remain the relevant rows and SW 21.2(a) bars the ${FIVE}-year route; if they require SW 21.2(a), rows C and D above apply. ${rowsStatus === 'PASS' ? 'The two readings differ here' : 'The first reading bars the route, and the second still depends on the items above'} (PD-653).`,
            )
          : '') +
        (now && now.status !== 'PASS'
          ? L(
              `${simulationDate} 还没有满足或确认：${now.explanation}`,
              ` Not yet met or confirmed on ${simulationDate}: ${now.explanation}`,
            )
          : ''),
      ...(pending.length && { pendingDetails: pending }),
      ...((countedFrom || late) && {
        sources: [
          ...FIVE_YEAR_SOURCES,
          ...(countedFrom ? [{ srcId: 'SRC-008', locator: 'CR 1.1' }] : []),
          ...(late ? [{ srcId: 'SRC-004', locator: 'SW 5.1(c)' }] : []),
        ],
      }),
      assumptions: [
        L(
          `${REFORM_FROM} 起递交的申请，${FIVE} 年合格期只适用于 SW 23A.3 所列情形，其余为 ${TEN} 年（SW 21.1）。SW 23A.1–23A.2 的担保方要求本工具未核对；going rate 按每周 ${cl.values.goingRateWeeklyHours.value} 小时的全额年薪比较。`,
          `For applications from ${REFORM_FROM}, the ${FIVE}-year qualifying period applies only in the cases in SW 23A.3, and ${TEN} years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a ${cl.values.goingRateWeeklyHours.value}-hour week.`,
        ),
        ...(countedFrom
          ? [
              L(
                `合格期可从申请日后最多 ${cl.values.continuousResidenceReferenceDays.value} 天内对申请人最有利的一天倒数计算（SRC-008 CR 1.1(b)）；这里自 ${countedFrom} 起计 ${FIVE} 年，此前的许可不在合格期内。`,
                `The qualifying period can be counted back from the most beneficial day up to ${cl.values.continuousResidenceReferenceDays.value} days after the application (SRC-008 CR 1.1(b)); here the ${FIVE} years count from ${countedFrom}, so earlier permission is outside the period.`,
              ),
            ]
          : []),
        ...section3CAssumptions(filing.timeline, pendingApplication, L),
        ...(rows.includes('A')
          ? [
              L(
                'care worker 按 Health and Care ASHE salary job 查 Table 2aa（SW 4.2(b)(i)），假设其担保、雇用或服务安排符合 SW A1.1(a)–(m)。',
                'For a care worker, Table 2aa is used for a Health and Care ASHE salary job (SW 4.2(b)(i)), assuming the sponsorship, employment or service arrangements meet SW A1.1(a)–(m).',
              ),
            ]
          : []),
        ...(applicationUnknown
          ? [
              L(
                `合格期内是否有许可是在 ${cutoff} 之前申请获批的，无法由许可起始日与 CoS 签发日确定（SW 21.2(a)）。${missingCos && !late ? `可补填 ${missingCos.validFrom} 起那段许可的 CoS 签发日：不早于 ${cutoff} 签发的，就不是那之前申请的（SW 1.2(d)）。` : ''}`,
                `Whether the period includes a grant applied for before ${cutoff} cannot be established from the permission start and CoS dates (SW 21.2(a)).${missingCos && !late ? ` You can add the CoS issue date for the permission from ${missingCos.validFrom}: if it was issued on or after ${cutoff}, the application was not made before then (SW 1.2(d)).` : ''}`,
              ),
            ]
          : []),
        ...(results.some((r) => r.table === '2a')
          ? [
              L(
                'Table 2a 还要求为同一 sponsor 工作（SW 6.1(f)），本工具未核对。',
                'Table 2a also requires working for the same sponsor (SW 6.1(f)); this tool does not check this.',
              ),
            ]
          : []),
      ],
    };
  },
);

/**
 * The last day a permission granted by the reform date can run to: its
 * certificate starts within months of the application (SW 5.1(c)) and lasts
 * for years at most, the permission some days longer (SW 18.1).
 */
const RENEWAL_LAST_DAY = addDays(
  addYears(
    addMonths(REFORM_FROM, cl.values.skilledWorkerCertificateStartMonths.value),
    cl.values.skilledWorkerCertificateMaxYears.value,
  ),
  cl.values.skilledWorkerGrantDaysAfterCos.value,
);

/**
 * SW 19.2(e)(ii): the last day to apply for a period completed on
 * `completion`, from the permission recorded as held on the reform date. One
 * that ended before that date and is taken as renewed (contracts §24) was held
 * then as renewed, if that was granted by then (SRC-815 §5.12), to an end not
 * known here (`renewed`). A `certain` deadline does not rest on that: it is
 * the one for a renewal granted later.
 */
function oneOffDeadline(
  timeline: PersonTimeline,
  completion: IsoDate,
  certain = false,
) {
  const after = addDays(
    completion,
    cl.values.skilledWorkerOneOffWindowDays.value,
  );
  const last = finalGrant(timeline);
  const held =
    episodeOn(timeline, REFORM_FROM) ??
    (last && isSkilledWorker(last) && last.validFrom <= REFORM_FROM
      ? last
      : undefined);
  // Its own end: a renewal taken after it is another permission.
  const own = held && recordedEnd(held);
  const renewed = !!own && own < REFORM_FROM;
  const end = renewed ? RENEWAL_LAST_DAY : own;
  return end && completion <= end && end > after
    ? { date: renewed && certain ? after : end, held: true, renewed, after }
    : { date: after, held: false, renewed: false, after };
}

/**
 * SW 19.2(e)(ii) for a filing on `basis`. "Completes the 5-year qualifying
 * period" may mean the continuous residence first reaching 5 years
 * (`first`) or, on rows A and B of SW 21.2, the period in those jobs
 * reaching 5 years (`occupation`, kept where its deadline is later). HC 791
 * does not say which (PD-662; review221-1 problem 1).
 */
function oneOffDeadlines(
  timeline: PersonTimeline,
  residence: CurrentResidence,
  basis: ReturnType<typeof fiveYearRows>,
  certain?: boolean,
) {
  const first = oneOffDeadline(timeline, residence.completion, certain);
  const completion = addYears(basis.occupationStart, FIVE);
  const occupation =
    (basis.rows.includes('A') || basis.rows.includes('B3A')) &&
    completion > residence.completion
      ? { ...oneOffDeadline(timeline, completion, certain), completion }
      : undefined;
  return {
    first,
    occupation:
      occupation && occupation.date > first.date ? occupation : undefined,
  };
}

/** The date the result is for; a filing after it is projected (contracts §24). */
export const askedOn = ({ projectedFrom, simulationDate }: RuleContext) =>
  projectedFrom ?? simulationDate;

/**
 * The SW 19.2(e) facts for the 5-year filing seen from `ctx` (on Skilled
 * Worker, under HC 791). The refusal answer is read only where it can
 * change the result: not for a period entirely in Table 3 jobs (SW 21.3),
 * not after the deadline on every reading, and only for a simulation date
 * after the reform date, before which no application made on or after it
 * can be refused. A projected filing is held to the `certain` deadline, as in
 * missesOneOffWindow.
 */
function oneOffFacts(ctx: RuleContext, certain = false) {
  const { filing, residence } = atFiveYearFiling(ctx);
  const date = filing.simulationDate;
  if (!underEarnedSettlementRules(date) || !residence?.applicationDate)
    return { date, residence };
  const basis = fiveYearRows(filing, settlementSalaryRows(filing)!);
  const { rows } = basis;
  const exempt = rows.length === 1 && rows[0] === 'B3';
  const { first: deadline, occupation } = oneOffDeadlines(
    ctx.timeline,
    residence,
    basis,
    certain || date > askedOn(ctx),
  );
  const lateFirst = date > deadline.date;
  const late = lateFirst && (!occupation || date > occupation.date);
  return {
    date,
    residence,
    rows,
    exempt,
    deadline,
    occupation: occupation && {
      ...occupation,
      start: basis.occupationStart,
    },
    late,
    mixedOpen: basis.mixedOpen,
    // Late on the first reading only (PD-662).
    readingsDiffer: lateFirst && !late,
    readsRefusal: askedOn(ctx) > REFORM_FROM && !exempt && !late,
  };
}

/**
 * Outside the SW 19.2(e) one-off opportunity on any reading, on a basis that
 * cannot be SW 21.3: a refusal confirmed (SW 19.2(e)(i)), which only a later
 * SW 21.3 date escapes (review221-2 risk 2), or applying after the deadline
 * (SW 19.2(e)(ii)). `timeline` is as recorded, before any renewal is
 * assumed. A projected date does not rest on one granted by the reform date.
 */
function missesOneOffWindow(
  timeline: PersonTimeline,
  filing: RuleContext,
  residence: CurrentResidence,
  refused: boolean,
  projected: boolean,
) {
  const basis = fiveYearRows(filing, settlementSalaryRows(filing)!);
  if (basis.rows.some((row) => row === 'B3' || row === 'BM')) return false;
  if (refused) return true;
  const { first, occupation } = oneOffDeadlines(
    timeline,
    residence,
    basis,
    projected,
  );
  return filing.simulationDate > (occupation ?? first).date;
}

const ONE_OFF_SOURCES = [
  hc791('APP SW10, SW 19.2(e)–(f), pp15–16'),
  hc791('APP SW11, SW 21.3, p16'),
  hc791('Implementation, p6'),
  { srcId: 'SRC-815', locator: '§5.11–5.13, pp3–4' },
];

/** A refusal that would bar the filing, but cannot have happened yet. */
const refusalToCome = (
  ctx: RuleContext,
  { date, exempt, late }: ReturnType<typeof oneOffFacts>,
) => askedOn(ctx) <= REFORM_FROM && date > REFORM_FROM && !exempt && !late;

/**
 * On a result that projects a 5-year filing past the reform date before a
 * refusal can be asked about: it takes none to have happened (contracts §24).
 */
const notRefusedAssumption = (L: Lang, date: IsoDate, principal = false) =>
  L(
    `${principal ? '主申请人' : ''}推算在 ${date} 按 ${FIVE} 年申请定居，这里假设到那时${principal ? '主申请人' : ''}没有 Skilled Worker 定居申请被拒过：${REFORM_FROM} 起递交的申请被拒过的，不能再按 ${FIVE} 年申请（SW 19.2(e)(i)）。`,
    `${principal ? 'The principal applicant is' : 'You are'} projected to apply for settlement after ${FIVE} years on ${date}. This assumes that none of ${principal ? 'their' : 'your'} Skilled Worker settlement applications has been refused by then: after a refusal of one made on or after ${REFORM_FROM}, a ${FIVE}-year application is no longer possible (SW 19.2(e)(i)).`,
  );

export const clSwOneOff = defineRule(
  {
    id: 'CL-SW-ONE-OFF',
    ruleSetId: RULE_SET,
    title: `Skilled Worker ${FIVE} 年定居的一次性申请机会（HC 791）`,
    titleEn: `One-off opportunity for Skilled Worker settlement after ${FIVE} years (HC 791)`,
    sources: ONE_OFF_SOURCES,
    pendingDetails: ['PD-654', 'PD-662'],
  },
  (ctx) => {
    const L = textFor(ctx);
    if (!onSkilledWorker(ctx.timeline, ctx.simulationDate))
      return notOnSkilledWorker(L);
    const facts = oneOffFacts(ctx);
    const { date, residence, rows, deadline, late, occupation } = facts;
    if (!underEarnedSettlementRules(date)) return beforeReform(L, date);
    if (!residence?.applicationDate || !rows || !deadline)
      return noFiveYearDate(L);
    const exempt = L(
      '合格期全部为 Table 3 职业时，不受这一期限限制（SW 21.3、SW 19.2(e)）',
      'a period entirely in Table 3 jobs is not subject to this (SW 21.3, SW 19.2(e))',
    );
    if (facts.exempt)
      return {
        status: 'PASS',
        explanation: L(`${exempt}。`, `As ${exempt}.`),
      };
    // One answer for every filing date (review221-7).
    const refused = facts.readsRefusal
      ? ctx.timeline.skilledWorkerFiveYear?.refused
      : false;
    const windowText = (d: ReturnType<typeof oneOffDeadline>) =>
      d.held
        ? d.renewed
          ? L(
              `填写的许可在 ${REFORM_FROM} 以前到期，当作已经续期：续期不晚于那天获批的，须在新许可到期当日或之前申请（SW 19.2(e)(ii)(2)–(3)）；那天以后才获批的，须在满期后 ${cl.values.skilledWorkerOneOffWindowDays.value} 天内、即 ${d.after} 当日或之前申请（SW 19.2(e)(ii)(1)）`,
              `the permission entered ends before ${REFORM_FROM} and is taken as renewed. If the renewal is granted by that day, the last day to apply is the day the new permission expires (SW 19.2(e)(ii)(2)–(3)); if it is granted later, the application must be made within ${cl.values.skilledWorkerOneOffWindowDays.value} days, by ${d.after} (SW 19.2(e)(ii)(1))`,
            ) +
            (date <= d.after
              ? ''
              : d.date === d.after
                ? L(
                    '。推算以后的申请日时按后一种算，不倚仗前一种',
                    '. A projected date goes by the second case and does not rest on the first',
                  )
                : date > d.date
                  ? L(
                      `。新许可最晚到 ${d.date} 到期（SW 5.1(c)、SW 18.1）`,
                      `. The new permission expires by ${d.date} at the latest (SW 5.1(c), SW 18.1)`,
                    )
                  : L(
                      '。这里按那时已经获批、新许可到申请日还没有到期算',
                      '. Here it is taken as granted by then and as still valid on the day of the application',
                    ))
          : L(
              `${REFORM_FROM} 当日持有的许可于 ${d.date} 到期，须在到期当日或之前申请（SW 19.2(e)(ii)(2)–(3)）`,
              `the permission held on ${REFORM_FROM} expires on ${d.date}, the last day to apply (SW 19.2(e)(ii)(2)–(3))`,
            )
        : L(
            `须在满期后 ${cl.values.skilledWorkerOneOffWindowDays.value} 天内、即 ${d.date} 当日或之前申请（SW 19.2(e)(ii)(1)）`,
            `the application must be made within ${cl.values.skilledWorkerOneOffWindowDays.value} days, by ${d.date} (SW 19.2(e)(ii)(1))`,
          );
    const lateFirst = late || facts.readingsDiffer;
    // SW 21.3 may exempt a Table 3 period or a mixed one (PD-654).
    const mayBeExempt = rows.includes('B3') || rows.includes('BM');
    const refusal = (article: string) =>
      L(
        `已有 ${REFORM_FROM} 起递交的 Skilled Worker 定居申请被拒，不能再按 ${FIVE} 年申请（SW 19.2(e)(i)）`,
        `${article} Skilled Worker settlement application made on or after ${REFORM_FROM} has been refused, so a ${FIVE}-year application is no longer possible (SW 19.2(e)(i))`,
      );
    // A confirmed refusal without SW 21.3 is the reason on its own: no
    // deadline to meet (review221-2 suggestion).
    const parts =
      refused === true && !mayBeExempt
        ? [refusal('A')]
        : [
            L(
              `${FIVE} 年合格期于 ${residence.completion} 满期，${windowText(deadline)}；${date === ctx.simulationDate ? '申请日' : '预计申请日'} ${date} ${lateFirst ? '已过期限' : '在期限内'}`,
              `The ${FIVE}-year qualifying period completes on ${residence.completion}, and ${windowText(deadline)}; the ${date === ctx.simulationDate ? '' : 'projected '}application on ${date} is ${lateFirst ? 'after the deadline' : 'in time'}`,
            ),
            ...(facts.readingsDiffer && occupation
              ? [
                  L(
                    `但若"满 ${FIVE} 年"指申请所依据的 rows A、B 职业合格期（自 ${occupation.start} 起，${occupation.completion} 满期），则${windowText(occupation)}，${date} 在期限内；原文未写明指哪一个（PD-662）`,
                    `but if completing the period means the period in the jobs of rows A and B the application relies on (from ${occupation.start}, completing on ${occupation.completion}), ${windowText(occupation)}, and ${date} is in time; HC 791 does not say which is meant (PD-662)`,
                  ),
                ]
              : []),
            ...(refused === true
              ? [refusal('a')]
              : refused === undefined
                ? [
                    L(
                      `须确认 ${REFORM_FROM} 起递交的 Skilled Worker 定居申请是否被拒过（SW 19.2(e)(i)）`,
                      `whether a Skilled Worker settlement application made on or after ${REFORM_FROM} has been refused is to be confirmed (SW 19.2(e)(i))`,
                    ),
                  ]
                : []),
          ];
    const failed = late || refused === true;
    // Only the reading of a mixed period keeps it open (task 221, risk 3).
    const mixedOnly = failed && rows.includes('BM') && !rows.includes('B3');
    // Only the reading of the window keeps it open (PD-662).
    const windowOpen = facts.readingsDiffer && !failed;
    const status: RuleResult['status'] =
      failed && mayBeExempt
        ? 'UNKNOWN'
        : failed
          ? 'FAIL'
          : refused === undefined || windowOpen
            ? 'UNKNOWN'
            : 'PASS';
    return {
      status,
      explanation:
        L(`${parts.join('；')}。`, `${parts.join('; ')}.`) +
        (mayBeExempt && failed
          ? mixedOnly
            ? facts.mixedOpen
              ? L(
                  '合格期可能混有 Table 3 与 Table 3a 职业（有许可未填 SOC 2020 代码），是否属 SW 21.3、因而不受这一期限限制，原文未写明（PD-654）。',
                  ' The period may mix Table 3 and Table 3a jobs (a grant has no SOC 2020 code); HC 791 does not say whether that is SW 21.3, which would lift this limit (PD-654).',
                )
              : L(
                  '合格期混有 Table 3 与 Table 3a 职业，是否属 SW 21.3、因而不受这一期限限制，原文未写明（PD-654）。',
                  ' The period mixes Table 3 and Table 3a jobs; HC 791 does not say whether that is SW 21.3, which would lift this limit (PD-654).',
                )
            : L(`若${exempt}。`, ` Unless ${exempt}.`)
          : failed
            ? L(
                `之后可按 ${TEN} 年合格期申请（SW 21.1(b)）。`,
                ` Settlement after ${TEN} years remains possible (SW 21.1(b)).`,
              )
            : ''),
      ...(mixedOnly && { pendingDetails: ['PD-654'] }),
      ...(windowOpen && refused === false && { pendingDetails: ['PD-662'] }),
      ...(deadline.renewed &&
        deadline.date > deadline.after &&
        late && {
          sources: [
            ...ONE_OFF_SOURCES,
            { srcId: 'SRC-004', locator: 'SW 5.1(c)' },
            { srcId: 'SRC-004', locator: 'SW 18.1' },
          ],
        }),
      assumptions: [
        L(
          '期限不因 Part Suitability 对逾期居留的豁免而延长（SW 19.2(f)）。',
          'The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).',
        ),
        ...(refusalToCome(ctx, facts) ? [notRefusedAssumption(L, date)] : []),
      ],
    };
  },
);

export const clSwResidence10Y = defineRule(
  {
    id: 'CL-SW-RESIDENCE-10Y',
    ruleSetId: RULE_SET,
    title: `Skilled Worker 定居的 ${TEN} 年连续合格居留（HC 791）`,
    titleEn: `${TEN} years of continuous qualifying residence for Skilled Worker settlement (HC 791)`,
    sources: [
      hc791('APP SW11, SW 21.1(b), SW 21.4, pp16–17'),
      hc791('APP SW13, SW 24.1 heading, p19'),
      hc791('Implementation, p6'),
      { srcId: 'SRC-004', locator: 'SW 22.1' },
      ...crResidenceSources,
    ],
    pendingDetails: ['PD-652'],
  },
  (ctx) => {
    const L = textFor(ctx);
    const result = swResidence(
      ctx,
      TEN,
      [
        textFor(ctx)(
          `${REFORM_FROM} 起递交、不适用 SW 23A.3 的申请须满 ${TEN} 年（SW 21.1(b)），薪资按 SW 24.3。HC 791 只对 SW 23A.3 rows C、D 写明连续期可由哪些路线组成（SW 21.4），${TEN} 年合格期未写明；这里沿用 SW 21.4 所列路线（PD-652）。`,
          `Applications from ${REFORM_FROM} to which SW 23A.3 does not apply need ${TEN} years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the ${TEN}-year period; the SW 21.4 routes are used here (PD-652).`,
        ),
      ],
      true,
    );
    // PD-652: Skilled Worker time alone is not in doubt; other SW 21.4
    // routes are, where counting them changes the application date.
    const routes = skilledWorkerResidence(ctx, undefined, TEN);
    if (!routes) return result;
    const own = currentResidence(
      ctx.timeline,
      ctx.simulationDate,
      isSkilledWorker,
      TEN,
      { appliesOn: isSkilledWorker },
    );
    if (own?.applicationDate === routes.applicationDate) return result;
    return {
      ...result,
      status: 'UNKNOWN',
      pendingDetails: ['PD-652'],
      explanation:
        result.explanation +
        (own?.applicationDate
          ? L(
              `只计 Skilled Worker 许可时，最早于 ${own.applicationDate} 满足 ${TEN} 年。`,
              ` Counting Skilled Worker permission only, ${TEN} years are met from ${own.applicationDate}.`,
            )
          : L(
              `只计 Skilled Worker 许可时，按已申报的许可无法满 ${TEN} 年。`,
              ` Counting Skilled Worker permission only, the recorded permissions do not reach ${TEN} years.`,
            )) +
        L(
          `其他 SW 21.4 路线是否计入 ${TEN} 年合格期原文未写明，结论因此不同（PD-652）。`,
          ` HC 791 does not say whether the other SW 21.4 routes count towards the ${TEN}-year period, and the result depends on it (PD-652).`,
        ),
    };
  },
);

/**
 * The HC 791 questions for an application on `date` (questionnaire, sharing
 * and engine): a refusal since the reform date where CL-SW-ONE-OFF reads it
 * (oneOffFacts), one answer for every filing date, and, when the 5-year
 * period is complete, the SW 21.2(a) application date and the row A
 * earnings for each filing the engine checks from `date`, in order: the
 * first one here, the ones it moves on to in `later` (review221-3 problem 1;
 * review221-7). Each shows the answers given for its own date (`confirmed`).
 */
export function skilledWorkerFiveYearFields(
  timeline: PersonTimeline,
  date: IsoDate,
) {
  const from = fiveYearFilingFrom(timeline, date);
  const first = firstFiveYearQuestions(from);
  if (!first) return undefined;
  const { granted, filing, asked, ...fields } = first;
  const stored = timeline.skilledWorkerFiveYear;
  const answersFor = (on: IsoDate) => {
    const own = answersOn(stored, on);
    const values = own && pickDated(own);
    return values && Object.keys(values).length
      ? { date: on, ...values }
      : undefined;
  };
  // The filings the engine moves on to as the answers for each date are
  // added, wherever they were given (review221-7 risk 2). The refusal is
  // left out: confirmed, it closes rows A and B(ii) on every date, so the
  // dated answers cannot change the result, and they stay asked for when it
  // is not.
  const later: (Questions & {
    date: IsoDate;
    confirmed?: SkilledWorkerFiveYearFiling;
  })[] = [];
  let answers: SkilledWorkerFiveYear | undefined =
    filing && answersFor(fields.date);
  let previous = fields.date;
  while (answers) {
    const next = atFiveYearFiling({
      timeline: { ...granted, skilledWorkerFiveYear: answers },
      simulationDate: from.simulationDate,
    }).filing;
    if (
      next.simulationDate <= previous ||
      !underEarnedSettlementRules(next.simulationDate)
    )
      break;
    const questions = asked(next);
    if (!questions.appliedBefore && !questions.careEarnings) break;
    const confirmed = answersFor(next.simulationDate);
    later.push({ ...questions, date: next.simulationDate, confirmed });
    answers = confirmed && {
      ...answers,
      filings: [...(answers.filings ?? []), confirmed],
    };
    previous = next.simulationDate;
  }
  return {
    ...fields,
    confirmed: stored && {
      ...answersFor(fields.date),
      date: fields.date,
      refused: stored.refused,
    },
    later,
  };
}

/**
 * `timeline` with only the SW 21.2(a) and row A answers the questionnaire
 * asks on `date`, the ones evaluate reads (review221-8 problem). Before the
 * 5-year period is complete it asks none (task 189), so the answers given
 * for the projected filing count only once the simulation date reaches it;
 * they stay stored and shared (review221-7). The refusal, one answer for
 * every date, is kept.
 */
export function withAskedFiveYear(
  timeline: PersonTimeline,
  date: IsoDate,
): PersonTimeline {
  const stored = timeline.skilledWorkerFiveYear;
  const entries = stored ? [stored, ...(stored.filings ?? [])] : [];
  if (!stored || !entries.some((entry) => Object.keys(pickDated(entry)).length))
    return timeline;
  const fields = skilledWorkerFiveYearFields(timeline, date);
  const groups = fields ? [fields, ...fields.later] : [];
  const asked = (entry: SkilledWorkerFiveYearFiling) => {
    const group = groups.find((each) => each.date === entry.date);
    return pickDated({
      appliedBefore: group?.appliedBefore ? entry.appliedBefore : undefined,
      careEarnings: group?.careEarnings ? entry.careEarnings : undefined,
    });
  };
  const filings = (stored.filings ?? []).flatMap((entry) => {
    const values = asked(entry);
    return Object.keys(values).length ? [{ date: entry.date, ...values }] : [];
  });
  return {
    ...timeline,
    skilledWorkerFiveYear: {
      date: stored.date,
      ...(stored.refused !== undefined && { refused: stored.refused }),
      ...asked(stored),
      ...(filings.length && { filings }),
    },
  };
}

type Questions = { appliedBefore: boolean; careEarnings: boolean };

/**
 * Where the questions look for a filing from: `date`, or for a principal a
 * comparison takes as settled by then, the day they applied (contracts §24).
 */
const fiveYearFilingFrom = (
  timeline: PersonTimeline,
  date: IsoDate,
): RuleContext => {
  const settled = timeline.takenAsSettledOn;
  return settled && settled <= date
    ? { timeline: timelineAtFiling(timeline, settled), simulationDate: settled }
    : { timeline, simulationDate: date };
};

const pickDated = ({
  appliedBefore,
  careEarnings,
}: Omit<SkilledWorkerFiveYearFiling, 'date'>) => ({
  ...(appliedBefore !== undefined && { appliedBefore }),
  ...(careEarnings !== undefined && { careEarnings }),
});

/**
 * The questions for the first filing the engine checks from `date`, found
 * without the answers, so that answering does not change which are asked
 * (review221-2 problem 2): the filing the candidate uses (review221-1
 * problem 3) when the 5-year period is complete on `date`; a projection
 * before it completes asks the refusal only (task 189).
 */
function firstFiveYearQuestions({
  timeline,
  simulationDate: date,
}: RuleContext) {
  // The permissions as evaluate reads them: a further grant replaces the
  // earlier one (task 221, problem 1).
  const granted = replaceSuperseded(timeline);
  if (!onSkilledWorker(granted, date)) return undefined;
  const ctx = unanswered({ timeline: granted, simulationDate: date });
  const filing =
    skilledWorkerResidence(ctx)?.applicationDate === date
      ? atFiveYearFiling(ctx).filing
      : undefined;
  const first = filing?.simulationDate ?? date;
  if (!underEarnedSettlementRules(first)) return undefined;
  const asked = (on: RuleContext): Questions => {
    const basis = fiveYearRows(on, settlementSalaryRows(on)!);
    return {
      appliedBefore: basis.asksApplied,
      // Out of time on every reading, they no longer change anything.
      careEarnings: basis.rows.includes('A') && !oneOffFacts(on).late,
    };
  };
  const fields = {
    refused: !!oneOffFacts(ctx).readsRefusal,
    ...(filing ? asked(filing) : { appliedBefore: false, careEarnings: false }),
  };
  if (!fields.refused && !fields.appliedBefore && !fields.careEarnings)
    return undefined;
  return { ...fields, date: first, granted, filing, asked };
}

/**
 * The HC 791 answers kept on `date` for the result page and both links:
 * while any HC 791 question is asked on it (task 189), all of them, each
 * with its own filing date, so that they survive a change of simulation
 * date, also for a filing after the last recorded grant (review221-7;
 * review221-8 risk 2). evaluate reads only those asked on the simulation
 * date (`withAskedFiveYear`).
 */
export function activeSkilledWorkerFiveYear(
  timeline: PersonTimeline,
  date: IsoDate,
): PersonTimeline['skilledWorkerFiveYear'] {
  const stored = timeline.skilledWorkerFiveYear;
  if (!stored || !firstFiveYearQuestions(fiveYearFilingFrom(timeline, date)))
    return undefined;
  const filings = (stored.filings ?? []).flatMap((entry) => {
    const values = pickDated(entry);
    return Object.keys(values).length ? [{ date: entry.date, ...values }] : [];
  });
  const own = pickDated(stored);
  return stored.refused !== undefined ||
    Object.keys(own).length ||
    filings.length
    ? {
        date: stored.date,
        ...(stored.refused !== undefined && { refused: stored.refused }),
        ...(stored.refusedAssumed && { refusedAssumed: true }),
        ...own,
        ...(filings.length && { filings }),
      }
    : undefined;
}

/**
 * P's current-law result rests on the candidate whose residence rule is
 * `residence`, so P settles on that route (contracts §16.2).
 */
export const principalSettlesBy = (ctx: RuleContext, residence: RuleId) =>
  ctx.principal?.result.byRuleSet[RULE_SET]?.decidedBy?.includes(residence) ??
  false;

/** The date the principal can apply on the route the dependant relies on. */
export function principalApplicationDate(
  ctx: RuleContext,
  residence: RuleId,
): IsoDate | undefined {
  if (!principalSettlesBy(ctx, residence)) return undefined;
  return ctx.principal?.result.byRuleSet[RULE_SET]?.earliestDate;
}

/**
 * The Skilled Worker period P settles on: 10 years when P's result rests on
 * CL-SW-RESIDENCE-10Y (HC 791), otherwise 5.
 */
export const principalSkilledWorkerRoute = (ctx: RuleContext) =>
  principalSettlesBy(ctx, 'CL-SW-RESIDENCE-10Y')
    ? {
        residence: 'CL-SW-RESIDENCE-10Y',
        years: cl.values.skilledWorkerQualifyingYearsTen.value,
      }
    : {
        residence: 'CL-SW-RESIDENCE-5Y',
        years: cl.values.skilledWorkerQualifyingYears.value,
      };

/**
 * SW 24.2–24.3, 39.1(a): P must qualify on the actual (possibly joint)
 * filing day. From the HC 791 date a 5-year filing needs SW 23A.3 instead and
 * must fall within the SW 19.2(e) window; `years` 10 is the SW 21.1(b) period.
 */
export function skilledWorkerFiling(
  ctx: RuleContext,
  jointFrom?: IsoDate,
  years = cl.values.skilledWorkerQualifyingYears.value,
) {
  // The rules and the aggregation all ask for P's own 5-year filing in one
  // context (atFiveYearFiling), so it is searched once.
  if (jointFrom || years !== FIVE) return searchFiling(ctx, jointFrom, years);
  if (!ownFilings.has(ctx)) ownFilings.set(ctx, searchFiling(ctx));
  return ownFilings.get(ctx);
}

type Filing = (CurrentResidence & { requirements?: RuleOutcome[] }) | undefined;
const ownFilings = new WeakMap<RuleContext, Filing>();

/**
 * The first day the years are complete, whatever it still takes: where
 * skilledWorkerFiling finds none, what rules it out on that day.
 */
export const firstSkilledWorkerFiling = (ctx: RuleContext, years: number) =>
  searchFiling(ctx, undefined, years, true);

function searchFiling(
  ctx: RuleContext,
  jointFrom?: IsoDate,
  years = cl.values.skilledWorkerQualifyingYears.value,
  first = false,
): Filing {
  let residence = skilledWorkerResidence(ctx, jointFrom, years);
  if (!residence?.applicationDate) return residence;
  const reformed = (date: IsoDate) =>
    years === cl.values.skilledWorkerQualifyingYears.value &&
    underEarnedSettlementRules(date);
  const changes = permissionChanges(ctx.timeline);
  // HC 791: once the 5 years have moved past a change, rows A and B can
  // apply to the later period (SW 21.2–21.3); with CR 1.1(b) that is up to
  // 28 days earlier (task 221, problem 2).
  const retries = [
    ...changes,
    ...changes
      .map((day) =>
        addDays(
          addYears(day, years),
          -cl.values.continuousResidenceReferenceDays.value,
        ),
      )
      .filter(reformed),
  ].sort();
  const current = episodeOn(ctx.timeline, ctx.simulationDate);
  const newGrant = changes.some((day) => {
    if (day <= ctx.simulationDate) return false;
    const effective = episodeOn(ctx.timeline, day);
    return effective && effective !== current;
  });
  const location = applicationLocationIssue(ctx.timeline, ctx.simulationDate);
  // With no other grant to come, the first date stands, whatever it still takes.
  const only =
    !jointFrom &&
    !newGrant &&
    !location &&
    !reformed(residence.applicationDate) &&
    !(
      current?.skilledWorkerRowE?.qualifying === true &&
      skilledWorkerSettlementFields(ctx.timeline, ctx.simulationDate)?.applies
    );
  // A date recovered from an uncertain departure needs every requirement.
  // Otherwise only a recorded grant's salary failing blocks the date: English
  // and Life in the UK can still be met by then (A6#6), and missing evidence
  // keeps a dependant's result UNKNOWN (pendingOnJointDay).
  const blocks = (r: RuleOutcome) =>
    location === 'UNKNOWN'
      ? r.status !== 'PASS'
      : r.status === 'FAIL' && SALARY_RULES.includes(r.id);
  // A refusal confirmed, one answer for every filing date (CL-SW-ONE-OFF;
  // review221-7).
  const refused =
    ctx.timeline.skilledWorkerFiveYear?.refused === true &&
    askedOn(ctx) > REFORM_FROM;
  while (residence?.applicationDate) {
    const date = residence.applicationDate;
    const filing = {
      ...ctx,
      timeline: timelineAtFiling(ctx.timeline, date),
      simulationDate: date,
    };
    filingContexts.add(filing);
    const requirements = (
      reformed(date)
        ? [clSwFiveYear, clEnglish, clKol]
        : [clSwSalary, clSwGoingRate, clEnglish, clKol]
    ).map((rule) => runRule(rule, filing));
    if (
      first ||
      only ||
      (!requirements.some(blocks) &&
        !(
          reformed(date) &&
          missesOneOffWindow(
            ctx.timeline,
            filing,
            residence,
            refused,
            date > askedOn(ctx),
          )
        ))
    )
      return { ...residence, requirements };
    const change = retries.find((d) => d > date);
    if (!change) break;
    residence = skilledWorkerResidence(ctx, change, years);
  }
}

/** The salary requirements of a Skilled Worker filing (SW 24.3 or SW 23A.3). */
export const SALARY_RULES = [
  'CL-SW-SALARY',
  'CL-SW-GOING-RATE',
  'CL-SW-FIVE-YEAR',
];

/** The day P and a dependant can both apply, and P's filing on it. */
interface Joint {
  applicationDate?: IsoDate;
  principal?: CurrentResidence & { requirements?: RuleOutcome[] };
  /** The length of the period P applies on. */
  principalYears?: number;
}

/** P settles before the dependant applies (SW 39.1(b)). */
interface AfterPrincipal extends SettlesFirst {
  /** Within the one-off window (SW 19.2(e)). */
  principalWindow: boolean;
  /** P's deadline on the wider reading of SW 19.2(e)(ii)(1) (PD-662). */
  principalWider?: IsoDate;
}

/** A dependant's first day: together with P, or after them. */
type DependantFiling = Joint &
  Partial<AfterPrincipal> & {
    /** P could apply on that day too: it does not rest on settling first. */
    alsoTogether?: boolean;
    /** Where P settles first: the day on which both could apply instead. */
    togetherOn?: IsoDate;
    /** A comparison takes P as settled on this day. */
    takenAsSettledOn?: IsoDate;
  };

const isAfterPrincipal = <T extends DependantFiling>(
  filing: T,
): filing is T & AfterPrincipal => !!filing.application;

/**
 * P's requirements still to be met or confirmed on the joint filing day, with
 * whether a refusal bars them from the 5 years (SW 19.2(e)(i)).
 */
export function pendingOnJointDay(
  ctx: RuleContext,
  { applicationDate: date, principal, principalYears }: Joint = {},
): RuleOutcome[] {
  if (!date || !principal) return [];
  const rules = principal.requirements ?? [];
  const oneOff =
    principalYears === FIVE && underEarnedSettlementRules(date)
      ? [runRule(clSwOneOff, principalOn(ctx, date))]
      : [];
  return [
    ...rules.filter((r) => SALARY_RULES.includes(r.id)),
    ...oneOff,
    ...rules.filter((r) => !SALARY_RULES.includes(r.id)),
  ].filter((r) => r.status !== 'PASS');
}

/** P's own context on the date of `ctx`. */
const principalOf = (ctx: RuleContext): RuleContext => ({
  timeline: ctx.principal!.timeline,
  simulationDate: ctx.simulationDate,
  projectedFrom: ctx.projectedFrom,
  locale: ctx.locale,
});

/** P's own context on the day of a filing of theirs. */
const principalOn = (ctx: RuleContext, date: IsoDate): RuleContext => ({
  ...principalOf(ctx),
  timeline: timelineAtFiling(ctx.principal!.timeline, date),
  simulationDate: date,
  ...(date > askedOn(ctx) && { projectedFrom: askedOn(ctx) }),
});

/** That a dependant's day takes P's 5-year filing as not barred by a refusal. */
const principalNotRefused = (ctx: RuleContext, filing: DependantFiling) => {
  const date =
    filing.application?.residence === 'CL-SW-RESIDENCE-5Y'
      ? filing.application.day
      : filing.principalYears === FIVE
        ? filing.applicationDate
        : undefined;
  return date &&
    underEarnedSettlementRules(date) &&
    refusalToCome(ctx, oneOffFacts(principalOn(ctx, date)))
    ? [notRefusedAssumption(textFor(ctx), date, true)]
    : [];
};

const pendingJoint = (
  L: Lang,
  date: IsoDate,
  pending: RuleOutcome[],
  assumptions: string[],
): Omit<RuleResult, 'sources'> => {
  const titles = pending.map((r) => `「${r.title}」`).join('');
  const titlesEn = pending.map((r) => `“${r.title}”`).join(', ');
  return {
    ...restsOn(pending),
    explanation: L(
      `可在 ${date} 与主申请人一同申请，前提是主申请人当日的${titles}得到满足或确认（SW 39.1(a)）。`,
      `They could apply together with the principal applicant on ${date} if the principal applicant’s ${titlesEn} can be met or confirmed for that day (SW 39.1(a)).`,
    ),
    assumptions,
  };
};

/**
 * SW 39.1(b): P has settled. Met when P settled from Skilled Worker
 * permission and the dependant then held permission as P's partner or child.
 * The alternative in SW 39.1(b)(ii) is checked in the child rule.
 */
function settledPrincipal(ctx: RuleContext):
  | {
      met: boolean | undefined;
      date: IsoDate;
      explanation: string;
      /** Only assumed: P's requirements still to be met or confirmed. */
      open?: RuleOutcome[];
    }
  | undefined {
  const settled =
    ctx.principal && settledBy(ctx.principal.timeline, ctx.simulationDate);
  if (!settled) return takenAsSettledFirst(ctx);
  const L = textFor(ctx);
  const now = episodeOn(ctx.timeline, ctx.simulationDate)!;
  const who = now.dependantOf === 'PARTNER' ? 'partner' : 'child';
  if (settled.route !== 'SKILLED_WORKER') {
    return {
      met: false,
      date: settled.date,
      explanation: L(
        `主申请人 ${settled.date} 定居时持有的不是 Skilled Worker 许可，不能按 SW 39.1(b) 作为其 Skilled Worker dependant 定居。`,
        `The principal applicant did not hold Skilled Worker permission when they settled on ${settled.date}, so settlement as their Skilled Worker dependant under SW 39.1(b) is not possible.`,
      ),
    };
  }
  const then = episodeOn(ctx.timeline, settled.date);
  if (
    then &&
    isSkilledWorkerDependant(then) &&
    then.dependantOf === undefined
  ) {
    return {
      met: undefined,
      date: settled.date,
      explanation: L(
        '主申请人定居时，本人的 Skilled Worker dependant 许可未注明家属身份（SW 39.1(b)）。',
        'The relationship on the Skilled Worker dependant permission held when the principal settled is unavailable (SW 39.1(b)).',
      ),
    };
  }
  return then &&
    isSkilledWorkerDependant(then) &&
    then.dependantOf === now.dependantOf
    ? {
        met: true,
        date: settled.date,
        explanation: L(
          `主申请人已于 ${settled.date} 作为 Skilled Worker 定居，当时本人持有其 dependent ${who} 许可（SW 39.1(b)）`,
          `The principal applicant settled as a Skilled Worker on ${settled.date}, when this person held permission as their dependent ${who} (SW 39.1(b))`,
        ),
      }
    : {
        met: false,
        date: settled.date,
        explanation: L(
          `主申请人 ${settled.date} 作为 Skilled Worker 定居时，本人未持有其 Skilled Worker dependent ${who} 许可，不能按 SW 39.1(b) 定居。`,
          `When the principal applicant settled as a Skilled Worker on ${settled.date}, this person did not hold permission as their Skilled Worker dependent ${who}, so settlement under SW 39.1(b) is not possible.`,
        ),
      };
}

const isSkilledWorkerChild = (e: ImmigrationEpisode) =>
  isSkilledWorkerDependant(e) && e.dependantOf === 'PARENT';

/**
 * A comparison takes P as settled before the dependant, as the projected date
 * does (contracts §24), on whichever route P comes first by. Only the time is
 * assumed: what else P needs on that day stays `open` until met or confirmed.
 */
function takenAsSettledFirst(ctx: RuleContext) {
  const child = onSkilledWorkerChild(ctx.timeline, ctx.simulationDate);
  const settling = takenAsSettled(
    ctx,
    isSkilledWorker,
    child ? isSkilledWorkerChild : isSkilledWorkerPartner,
  );
  if (!settling) return undefined;
  return {
    met: true,
    date: settling.day,
    open: settling.open,
    explanation: takenAsSettledText(textFor(ctx), settling.day, {
      name: 'Skilled Worker',
      permission: `dependent ${child ? 'child' : 'partner'}`,
      after: 'SW 39.1(b)',
    }),
  };
}

/** On a dependant's result that rests on it (contracts §24). */
export const takenAsSettledNote = (L: Lang, date: IsoDate, paragraph: string) =>
  L(
    `这里假设主申请人已于 ${date} 先定居（${paragraph}），推算最早日期时也这样假设。主申请人自己的评估仍按还没有定居算，日期可能不同。`,
    `This takes the principal applicant as having settled first, on ${date} (${paragraph}), as the projected date does. Their own assessment still takes them as not settled, so its date can differ.`,
  );

const settledPrincipalAssumption = (L: Lang) =>
  L(
    '主申请人尚未定居时，只判断与主申请人同时获批（SW 39.1(a)）；若其已定居，须在主申请人信息里填写定居日期与路线（SW 39.1(b)）。',
    'If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them (SW 39.1(a)); if they have already settled, enter their settlement date and route in the principal applicant’s details (SW 39.1(b)).',
  );

/** Why a dependant cannot settle with P under SW 39.1(a). */
function withoutPrincipalPathway(
  ctx: RuleContext,
  who: string,
  assumptions: string[],
): Omit<RuleResult, 'sources'> {
  const { simulationDate, principal } = ctx;
  const L = textFor(ctx);
  const principalOnSw = onSkilledWorker(principal!.timeline, simulationDate);
  if (!principalOnSw) {
    return {
      status: 'UNKNOWN',
      explanation: L(
        '主申请人当前不是 Skilled Worker 主申请人许可；若其已作为 Skilled Worker 定居，请填写主申请人的定居日期与路线（SW 39.1(b)）。',
        'The principal applicant does not currently hold Skilled Worker permission as a main applicant; if they have already settled as a Skilled Worker, enter their settlement date and route (SW 39.1(b)).',
      ),
      assumptions,
    };
  }
  return principal!.result.byRuleSet[RULE_SET]?.outcome ===
    'LIKELY_NOT_ELIGIBLE'
    ? {
        status: 'FAIL',
        explanation: L(
          `主申请人目前不能作为 Skilled Worker 定居${principalLacks(ctx, L)}，${who} 不能按 SW 39.1(a) 随其定居。`,
          `The principal applicant cannot currently settle as a Skilled Worker${principalLacks(ctx, L)}, so the ${who} cannot settle with them under SW 39.1(a).`,
        ),
        assumptions,
      }
    : {
        status: 'UNKNOWN',
        explanation: L(
          `主申请人的信息不足以判断其能否作为 Skilled Worker 定居${principalToConfirm(ctx, L)}。`,
          `The principal applicant’s details are not enough to determine whether they can settle as a Skilled Worker${principalToConfirm(ctx, L)}.`,
        ),
        assumptions,
      };
}

/**
 * The dependent partner's first day on their own continuous dependant period
 * (SW 42.1, SW 43.1) from the day P can settle on: together with P as a Skilled
 * Worker (SW 39.1(a)), or after P has settled on whichever route comes first
 * (SW 39.1(b)). Undefined where P has no such day.
 */
export function skilledWorkerPartnerResidence(
  ctx: RuleContext,
  unsaid = false,
): (CurrentResidence & DependantFiling) | undefined {
  const { timeline, simulationDate } = ctx;
  if (!ctx.principal || !onSkilledWorkerPartner(timeline, simulationDate)) {
    return undefined;
  }
  const settled = settledPrincipal(ctx);
  if (settled && !settled.met) return undefined;
  const counts = countsForPartner(ctx.principal.timeline, unsaid);
  const onRoute = (e: ImmigrationEpisode) =>
    isSkilledWorkerDependant(e) && counts(e);
  const ownFrom = (notBefore?: IsoDate) => {
    const period = (which: typeof counts) =>
      currentResidence(
        timeline,
        simulationDate,
        which,
        cl.values.skilledWorkerQualifyingYears.value,
        { notBefore, appliesOn: isSkilledWorkerPartner },
      );
    return soonerPeriod(period(counts), period(onRoute));
  };
  if (settled) {
    const own = ownFrom();
    return own && settled.open
      ? { ...own, takenAsSettledOn: settled.date }
      : own;
  }
  return withPrincipal(ctx, ownFrom, onRoute);
}

/**
 * A dependant's first day once P can settle. Together with P where P can apply
 * on it too, by the period P's result rests on and with no more left open than
 * on P's own day; otherwise after P has settled, on whichever route; or
 * failing both a later day together.
 */
function withPrincipal<T extends { applicationDate?: IsoDate }>(
  ctx: RuleContext,
  ownFrom: (notBefore: IsoDate) => T | undefined,
  holds: (episode: ImmigrationEpisode) => boolean,
  from = principalFrom(ctx),
): (T & DependantFiling) | undefined {
  if (!from) return undefined;
  const { residence, years } = principalSkilledWorkerRoute(ctx);
  const filing = (date: IsoDate, principalYears: number) =>
    skilledWorkerFiling(principalOf(ctx), date, principalYears);
  const later = jointApplication(from, ownFrom, (date) => filing(date, years));
  const own = ownFrom(from);
  const day = own?.applicationDate;
  if (own && day) {
    const together = (principalYears: number) => {
      const principal = filing(day, principalYears);
      const joint = { ...own, principal, principalYears };
      return principal?.applicationDate === day &&
        pendingOnJointDay(ctx, joint).length <= principalOpen(ctx, day).length
        ? joint
        : undefined;
    };
    const joint = principalSettlesBy(ctx, residence)
      ? together(years)
      : undefined;
    if (joint) return joint;
    const either = together(FIVE) ?? together(TEN);
    const first = principalSettlesFirst(ctx, day, holds);
    if (first)
      return {
        ...own,
        ...first,
        alsoTogether: !!either,
        togetherOn: later?.applicationDate,
      };
    if (either) return either;
  }
  // Or from the next day on which P can apply, if that is before.
  const next = principalNext(ctx, from, later?.applicationDate);
  return (
    (next && withPrincipal(ctx, ownFrom, holds, next)) ||
    (later && { ...later, principalYears: years })
  );
}

/** P is on Skilled Worker and has a day to settle on. */
const principalHasDay = (ctx: RuleContext) =>
  onSkilledWorker(ctx.principal!.timeline, ctx.simulationDate) &&
  !!principalLaw(ctx)?.earliestDate;

/** An application as a Skilled Worker, not under Long Residence, say. */
const asSkilledWorker = ({ residence }: PrincipalApplication) =>
  !!residence?.startsWith('CL-SW-');

/**
 * SW 39.1(b): P, not settled yet, settles on whichever route, holding Skilled
 * Worker permission, while the dependant holds permission as theirs, before
 * the dependant applies on `by`. After 5 years as a Skilled Worker P may apply
 * on any day from the earliest filing to the window's deadline, so permission
 * held on any of those days will do (review215-2 risk 3).
 */
function principalSettlesFirst(
  ctx: RuleContext,
  by: IsoDate,
  holds: (episode: ImmigrationEpisode) => boolean,
): AfterPrincipal | undefined {
  const ways = principalApplications(ctx, by).map((application) => {
    // SW 19.2(e) binds P only for a 5-year filing under HC 791 that is not
    // SW 21.3: a filing before the HC 791 date, or a period entirely in
    // Table 3 jobs, has no window to cut the check short (review215-3
    // decision 4).
    const facts =
      application.residence === 'CL-SW-RESIDENCE-5Y' &&
      underEarnedSettlementRules(application.day)
        ? oneOffFacts(principalOf(ctx), true)
        : undefined;
    const principalWindow = !!facts && !facts.exempt;
    const until = (deadline?: IsoDate) =>
      !principalWindow
        ? undefined
        : deadline && deadline > application.day
          ? deadline
          : application.day;
    return {
      application,
      principalWindow,
      first: until(facts?.deadline?.date),
      wider: until(facts?.occupation?.date),
    };
  });
  const settles = (application: PrincipalApplication, last?: IsoDate) => {
    const on = bothHold(ctx, by, application, isSkilledWorker, holds, last);
    // On the dependant's very day by another route only: that is together.
    return on && (on < by || !asSkilledWorker(application)) ? on : undefined;
  };
  for (const { application, principalWindow, first } of ways) {
    const settlesOn = settles(application, first);
    if (settlesOn) return { application, settlesOn, principalWindow };
  }
  // P may apply up to the later deadline where the readings of "completes
  // the 5-year qualifying period" differ (PD-662; review221-4 risk 2).
  for (const { application, principalWindow, first, wider } of ways) {
    const settlesOn =
      wider && wider > first! ? settles(application, wider) : undefined;
    if (settlesOn)
      return { application, settlesOn, principalWindow, principalWider: wider };
  }
}

/**
 * What a dependant's result says where P settles first (SW 39.1(b)), and what
 * it assumes.
 */
function settlesFirstTexts(
  ctx: RuleContext,
  { application, principalWindow, principalWider }: AfterPrincipal,
  date: IsoDate,
) {
  const L = textFor(ctx);
  const settles = application.day;
  const child = onSkilledWorkerChild(ctx.timeline, ctx.simulationDate);
  const who = child ? 'child' : 'partner';
  const whoZh = child ? '子女' : '伴侣';
  const how = principalSettlesHow(L, application);
  const asWorker = asSkilledWorker(application);
  const afterFive = application.residence === 'CL-SW-RESIDENCE-5Y';
  const basis = child ? 'SW 41A.1' : 'SW 42.1';
  // Review215-2 suggestion 2: no joint day may be because of the window or
  // because P's salary fails SW 23A.3 on the partner's date, so the reason is
  // put neutrally; the window is named only when P's earliest filing is itself
  // under HC 791 and not SW 21.3 (review215-3 decision 4).
  const apart = !asWorker
    ? L(
        `按这条路线定居，不算与${whoZh}同时作为 Skilled Worker 获批（SW 39.1(a)）`,
        `Settling on that route is not being granted settlement as a Skilled Worker at the same time as the ${who} (SW 39.1(a))`,
      )
    : afterFive && !child && underEarnedSettlementRules(date)
      ? L(
          `在伴侣满 ${FIVE} 年的日期同日申请，不能满足 HC 791 的条件（SW 39.1(a)）`,
          `Applying on the same day once the partner completes ${FIVE} years would not meet the HC 791 requirements (SW 39.1(a))`,
        )
      : L(
          `在${whoZh}可以递交的那天，主申请人不能同日作为 Skilled Worker 申请（SW 39.1(a)）`,
          `The principal cannot apply as a Skilled Worker on the day the ${who} can (SW 39.1(a))`,
        );
  // The permission is held in P's window only on its wider reading (PD-662;
  // review221-4 risk 2).
  const wider = principalWider
    ? L(
        `。从主申请人最早可递交日到较早的期限，${whoZh}都没有 dependent ${who} 许可；只有"满 ${FIVE} 年"指主申请人申请所依据的职业合格期时，主申请人才能在 ${principalWider} 当日或之前、${whoZh}持有许可期间递交，原文未写明指哪一个（PD-662）`,
        `. From the principal's earliest filing to the earlier deadline the ${who} holds no dependent ${who} permission; only if completing the period means the period in the jobs the principal's application relies on can the principal apply by ${principalWider}, while the ${who} holds permission, and HC 791 does not say which is meant (PD-662)`,
      )
    : '';
  return {
    text:
      (isToday(ctx, date)
        ? L(
            `主申请人${how}现在就可以申请定居；${apart}。主申请人定居时仍持有 Skilled Worker 许可的，${whoZh}可以在其获批以后申请（SW 39.1(b)、${basis}）`,
            `The principal applicant can apply for settlement${how} now. ${apart}. Once they are settled, having held Skilled Worker permission at that time, the ${who} can apply (SW 39.1(b), ${basis})`,
          )
        : L(
            `主申请人${how}最早可于 ${settles} 申请定居；${apart}。主申请人先定居、${asWorker ? '' : '定居时仍持有 Skilled Worker 许可，'}${whoZh}当时持有其 dependent ${who} 许可的，${child ? '可在主申请人获批以后' : `可在本人满 ${FIVE} 年后于 ${date} `}申请${child ? `，最早 ${date}` : ''}（SW 39.1(b)、${basis}）`,
            `The principal applicant can apply for settlement${how} from ${settles}. ${apart}. If the principal settles first while ${asWorker ? '' : 'holding Skilled Worker permission and while '}the ${who} holds permission as their dependent ${who}, the ${who} can apply ${child ? `once they are settled, from ${date} at the earliest` : `from ${date} once their own ${FIVE} years are complete`} (SW 39.1(b), ${basis})`,
          )) + wider,
    assumption: L(
      `假设主申请人自 ${settles} 起${principalWindow ? '、在 HC 791 的一次性期限（SW 19.2(e)）内' : ''}递交定居申请，在${asWorker ? '' : '主申请人仍持有 Skilled Worker 许可、'}${whoZh}持有其 dependent ${who} 许可期间获批，且早于${whoZh}递交（SW 39.1(b)）。`,
      `This assumes the principal applicant applies for settlement${how} from ${settles}${principalWindow ? ', within the HC 791 one-off window (SW 19.2(e)),' : ''} and is granted it while ${asWorker ? '' : 'they still hold Skilled Worker permission and '}the ${who} holds permission as their dependent ${who}, before the ${who} applies (SW 39.1(b)).`,
    ),
  };
}

export const clSwPartner5Y = defineRule(
  {
    id: 'CL-SW-PARTNER-5Y',
    ruleSetId: RULE_SET,
    title: `Skilled Worker dependent partner 连续 ${cl.values.skilledWorkerQualifyingYears.value} 年并与主申请人一同定居`,
    titleEn: `${cl.values.skilledWorkerQualifyingYears.value} continuous years as a Skilled Worker dependent partner, settling with the principal applicant`,
    sources: [
      { srcId: 'SRC-004', locator: 'SW 39.1' },
      { srcId: 'SRC-004', locator: 'SW 38.1–38.2' },
      { srcId: 'SRC-004', locator: 'SW 42.1' },
      { srcId: 'SRC-004', locator: 'SW 43.1' },
      ...partnerPeriodSources,
      ...crResidenceSources,
    ],
    pendingDetails: ['PD-662'],
  },
  (ctx) => {
    const { timeline, simulationDate, principal } = ctx;
    const L = textFor(ctx);
    const years = cl.values.skilledWorkerQualifyingYears.value;
    if (!onSkilledWorkerPartner(timeline, simulationDate)) {
      return {
        status: 'FAIL',
        explanation: L(
          '当前不是 Skilled Worker 的 dependent partner 许可。',
          'Current permission is not as a Skilled Worker dependent partner.',
        ),
      };
    }
    if (!principal) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          '填写主申请人信息后可判断。',
          'This can be assessed once the principal applicant’s details are provided.',
        ),
      };
    }
    const settled = settledPrincipal(ctx);
    const residence = skilledWorkerPartnerResidence(ctx);
    const assumptions = [
      partnerPeriodAssumption(L, 'SW 42.1', 'SW 39.3'),
      ...(settled || residence?.settlesOn
        ? []
        : [settledPrincipalAssumption(L)]),
      ...(timeline.absences.length > 0 ? [absenceAssumption(L)] : []),
    ];
    const applicationDate = residence?.applicationDate;
    if (!applicationDate || applicationDate > simulationDate) {
      const possible = skilledWorkerPartnerResidence(ctx, true);
      if (
        possible?.applicationDate &&
        (!applicationDate || possible.applicationDate < applicationDate) &&
        (!residence || possible.start < residence.start)
      ) {
        return {
          status: 'UNKNOWN',
          explanation: L(
            '较早的许可没有填是不是以伴侣身份持有，须确认是否为同一主申请人的伴侣许可（SW 42.1）。',
            'Earlier permissions do not say whether they were as a partner. Check whether they were as the same principal applicant’s partner (SW 42.1).',
          ),
          assumptions,
        };
      }
    }
    assumptions.push(
      ...residenceAssumptions(timeline, simulationDate, residence, L),
    );
    if (settled) {
      if (settled.met && !residence?.applicationDate) {
        return {
          status: 'FAIL',
          explanation: residencePending(residence!, years, L),
          assumptions,
        };
      }
      const open = settled.open ?? [];
      return settled.met
        ? {
            ...restsOn(open),
            explanation: L(
              `${settled.explanation}；伴侣本人的 dependent partner 合格期为 ${years} 年，可从 ${residence!.applicationDate} 起申请（SW 42.1）${ifPrincipalMeets(L, open)}。`,
              `${settled.explanation}; the dependant partner can apply from ${residence!.applicationDate} based on their own ${years}-year qualifying period (SW 42.1)${ifPrincipalMeets(L, open)}.`,
            ),
            assumptions,
          }
        : {
            status: settled.met === false ? 'FAIL' : 'UNKNOWN',
            explanation: settled.explanation,
            assumptions,
          };
    }
    if (!residence) {
      return principalHasDay(ctx)
        ? noJointApplication(L, assumptions)
        : withoutPrincipalPathway(ctx, 'dependent partner', assumptions);
    }
    assumptions.push(...principalNotRefused(ctx, residence));
    if (isAfterPrincipal(residence)) {
      const date = residence.applicationDate!;
      const { open } = residence.application;
      const { text, assumption } = settlesFirstTexts(ctx, residence, date);
      assumptions.push(assumption);
      return {
        ...restsOn(open),
        // Today the principal has not settled yet.
        ...((residence.principalWider || isToday(ctx, date)) && {
          status: 'UNKNOWN',
        }),
        explanation: `${text}${ifPrincipalMeets(L, open)}${L('。', '.')}`,
        ...(residence.principalWider && { pendingDetails: ['PD-662'] }),
        assumptions,
      };
    }
    assumptions.push(
      ...section3CAssumptions(principal.timeline, residence.principal, L, true),
    );
    const pending = pendingOnJointDay(ctx, residence);
    if (pending.length)
      return pendingJoint(L, residence.applicationDate!, pending, assumptions);
    // The principal may be on the 10-year route (task 221, risk 2).
    const principalYears = residence.principalYears!;
    const periods =
      principalYears === years
        ? L(
            `按本人与主申请人各自的 ${years} 年合格期`,
            `based on their respective ${years}-year qualifying periods`,
          )
        : L(
            `按本人 ${years} 年、主申请人 ${principalYears} 年的合格期`,
            `based on their own ${years}-year and the principal applicant’s ${principalYears}-year qualifying periods`,
          );
    return {
      status: 'PASS',
      explanation: L(
        `与主申请人一同定居：${periods}，可从 ${residence.applicationDate} 起一同申请（SW 39.1(a)、SW 42.1）。`,
        `Settling with the principal applicant: they can apply from ${residence.applicationDate}, ${periods} (SW 39.1(a), SW 42.1).`,
      ),
      assumptions,
    };
  },
);

/**
 * Where the principal's qualifying period starts for a joint filing: with
 * rows A and B of SW 23A.3 only, at the Skilled Worker permission in their
 * jobs (SW 21.2–21.3), as on the principal's own page (review221-2 risk 1).
 */
export function principalPeriodStart(
  ctx: RuleContext,
  { principal, principalYears }: Joint,
) {
  if (!principal) return undefined;
  const date = principal.applicationDate!;
  if (principalYears !== FIVE || !underEarnedSettlementRules(date))
    return principal.start;
  const filing = {
    timeline: timelineAtFiling(ctx.principal!.timeline, date),
    simulationDate: date,
    locale: ctx.locale,
  };
  const { rows, occupationStart } = fiveYearRows(
    filing,
    settlementSalaryRows(filing)!,
  );
  return rows.some((row) => row === 'C' || row === 'D')
    ? principal.start
    : occupationStart;
}

/** A child has no qualifying period and can apply with the principal. */
export function skilledWorkerChildFiling(
  ctx: RuleContext,
): DependantFiling | undefined {
  if (
    !ctx.principal ||
    !onSkilledWorkerChild(ctx.timeline, ctx.simulationDate)
  ) {
    return undefined;
  }
  const settled = settledPrincipal(ctx);
  if (settled)
    return settled.met
      ? {
          applicationDate: settled.date,
          ...(settled.open && { takenAsSettledOn: settled.date }),
        }
      : undefined;
  return withPrincipal(
    ctx,
    (notBefore) => childFiling(ctx.timeline, notBefore, 'SKILLED_WORKER'),
    isSkilledWorkerChild,
  );
}

export const clSwChild = defineRule(
  {
    id: 'CL-SW-CHILD',
    ruleSetId: RULE_SET,
    title: 'Skilled Worker dependent child 与主申请人一同定居',
    titleEn:
      'Skilled Worker dependent child settling with the principal applicant',
    sources: [
      { srcId: 'SRC-004', locator: 'SW 39.1' },
      { srcId: 'SRC-004', locator: 'SW 41A.1' },
      { srcId: 'SRC-018', locator: 'CHI 1.1' },
      { srcId: 'SRC-018', locator: 'CHI 1.2' },
      { srcId: 'SRC-018', locator: 'CHI 1A.1' },
      { srcId: 'SRC-018', locator: 'CHI 2.1' },
    ],
    pendingDetails: ['PD-662'],
  },
  (ctx) => {
    const { timeline, simulationDate, principal } = ctx;
    const L = textFor(ctx);
    const currentChild = onSkilledWorkerChild(timeline, simulationDate);
    if (
      !currentChild &&
      !selectsSkilledWorkerSettledChild(timeline, simulationDate)
    ) {
      return {
        status: 'FAIL',
        explanation: L(
          '当前不是 Skilled Worker 的 dependent child 许可。',
          'Current permission is not as a Skilled Worker dependent child.',
        ),
      };
    }
    if (!principal) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          '填写主申请人信息后可判断。',
          'This can be assessed once the principal applicant’s details are provided.',
        ),
      };
    }
    const settled = currentChild ? settledPrincipal(ctx) : undefined;
    if (
      usesSkilledWorkerChildBirth(timeline, principal.timeline, simulationDate)
    ) {
      const verdict = skilledWorkerChildBirth(ctx);
      // A failed birth branch cannot rule out unconfirmed permission at P's settlement.
      return verdict.status === 'FAIL' && settled && settled.met === undefined
        ? { ...verdict, status: 'UNKNOWN', explanation: settled.explanation }
        : verdict;
    }
    if (!currentChild) {
      const grant = settledBy(principal.timeline, simulationDate);
      if (!grant?.date)
        return {
          status: 'UNKNOWN',
          explanation: L(
            '请填写主申请人的实际定居日期与路线（SW 39.1(b)(ii)）。',
            'Enter the principal’s actual settlement date and route (SW 39.1(b)(ii)).',
          ),
        };
      if (
        grant.route === 'SKILLED_WORKER' &&
        onSkilledWorkerChild(timeline, grant.date)
      )
        return {
          status: 'UNKNOWN',
          explanation: L(
            '本人曾在主申请人定居时持有其子女许可。当前未持该许可，须按 SW 39.1(b)(i)、SW 39.2 与 CHI 1.2 单独核实。',
            'The child held permission as the principal’s child at settlement. With no current permission as their child, check SW 39.1(b)(i), SW 39.2 and CHI 1.2 separately.',
          ),
        };
      return {
        status: 'FAIL',
        explanation: L(
          '申报的主申请人路线或子女出生日期不符合 SW 39.1(b)(ii)。',
          'The declared principal’s route or the child’s birth date does not meet SW 39.1(b)(ii).',
        ),
      };
    }
    const minor =
      fullYears(timeline.dateOfBirth, simulationDate) <
      cl.values.settlementMinorAge.value;
    const assumptions = [
      L(
        '假设子女未 leading an independent life（CHI 1A.1）。',
        'The child is assumed not to be leading an independent life (CHI 1A.1).',
      ),
      ...(minor
        ? [
            L(
              '假设子女有符合英国法律的照护与住宿安排（CHI 2.1）。',
              'The child is assumed to have care and accommodation arrangements that comply with UK law (CHI 2.1).',
            ),
          ]
        : []),
      L(
        '只看申请日当天的 Skilled Worker dependent child 许可，假设是同一主申请人的子女；另一位家长须同时获批定居、已定居或为英国公民，除非主申请人负唯一抚养责任等（CHI 4.3，经 SW 39.4），本工具未核对。',
        'Only the Skilled Worker dependent child permission on the date of application is checked, assuming the child is the same principal applicant’s; the other parent must be granted settlement at the same time, already be settled or be a British citizen, unless the principal applicant has sole responsibility or similar (CHI 4.3, via SW 39.4); this tool does not check this.',
      ),
      ...(!settled ? [settledPrincipalAssumption(L)] : []),
    ];
    const age = minor
      ? L(
          `申请日未满 ${cl.values.settlementMinorAge.value} 岁（CHI 1.1）`,
          `Under ${cl.values.settlementMinorAge.value} on the date of application (CHI 1.1)`,
        )
      : L(
          `申请日已满 ${cl.values.settlementMinorAge.value} 岁，但当前持有的是 dependent child 许可（CHI 1.2(a)）`,
          `Aged ${cl.values.settlementMinorAge.value} or over on the date of application, but currently holding dependent child permission (CHI 1.2(a))`,
        );
    if (settled) {
      const open = settled.open ?? [];
      return settled.met
        ? {
            ...restsOn(open),
            explanation: L(
              `${age}；${settled.explanation}，子女可申请定居${ifPrincipalMeets(L, open)}。`,
              `${age}; ${settled.explanation}, so the child can apply for settlement${ifPrincipalMeets(L, open)}.`,
            ),
            assumptions,
          }
        : { status: 'FAIL', explanation: settled.explanation, assumptions };
    }
    const filing = skilledWorkerChildFiling(ctx);
    const date = filing?.applicationDate;
    if (!date) {
      return principalHasDay(ctx)
        ? noJointApplication(L, assumptions)
        : withoutPrincipalPathway(ctx, 'dependent child', assumptions);
    }
    assumptions.push(...principalNotRefused(ctx, filing));
    if (isAfterPrincipal(filing)) {
      const { open } = filing.application;
      const { text, assumption } = settlesFirstTexts(ctx, filing, date);
      return {
        ...restsOn(open),
        // Today the principal has not settled yet.
        ...((filing.principalWider || isToday(ctx, date)) && {
          status: 'UNKNOWN',
        }),
        explanation: L(
          `${age}；${text}${ifPrincipalMeets(L, open)}；子女本人没有居留年限要求。`,
          `${age}. ${text}${ifPrincipalMeets(L, open)}. The child has no residence requirement of their own.`,
        ),
        ...(filing.principalWider && { pendingDetails: ['PD-662'] }),
        assumptions: [
          ...assumptions.filter((a) => a !== settledPrincipalAssumption(L)),
          assumption,
        ],
      };
    }
    assumptions.push(
      ...section3CAssumptions(
        ctx.principal!.timeline,
        filing.principal,
        L,
        true,
      ),
    );
    const pending = pendingOnJointDay(ctx, filing);
    if (pending.length) return pendingJoint(L, date, pending, assumptions);
    return {
      status: 'PASS',
      explanation: L(
        `${age}；随主申请人定居：可在 ${date} 与主申请人一同申请（SW 39.1(a)、SW 41A.1）；子女本人没有居留年限要求。`,
        `${age}; settling with the principal applicant: they can apply together on ${date} (SW 39.1(a), SW 41A.1); the child has no residence requirement of their own.`,
      ),
      assumptions,
    };
  },
);
