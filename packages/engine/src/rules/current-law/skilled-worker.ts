import {
  currentLaw2026_11 as cl,
  goingRates,
  healthAndCareAsheOccupations,
  immigrationSalaryListOccupations,
  nationalPayScaleOccupations,
  skilledWorkerTier2TransitionRates,
  skilledWorkerNationalPaySource,
  table3DirectPayOccupations,
} from '@uk-immigration/policy-data';
import { fullYears } from '../../dates';
import {
  applicationLocationIssue,
  continuousRun,
  episodeOn,
  currentResidence,
  permissionChanges,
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
  childFiling,
  jointApplication,
  noJointApplication,
} from './dependants';
import type { GoingRate } from '@uk-immigration/policy-data';
import type {
  ImmigrationEpisode,
  PersonTimeline,
  IsoDate,
  RuleContext,
  RuleId,
  RuleOutcome,
  RuleResult,
} from '../../types';
import {
  crResidenceSources,
  residenceAssumptions,
  residenceCompleted,
  residencePending,
  RULE_SET,
  absenceAssumption,
  countsForSkilledWorker,
  isSkilledWorker,
  isSkilledWorkerDependant,
  isSkilledWorkerPartner,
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
): CurrentResidence | undefined {
  if (!onSkilledWorker(timeline, simulationDate)) return undefined;
  return currentResidence(
    timeline,
    simulationDate,
    countsForSkilledWorker,
    cl.values.skilledWorkerQualifyingYears.value,
    { appliesOn: isSkilledWorker, notBefore },
  );
}

export const clSwResidence5Y = defineRule(
  {
    id: 'CL-SW-RESIDENCE-5Y',
    ruleSetId: RULE_SET,
    title: 'Skilled Worker 定居的 5 年连续合格居留',
    titleEn: `${cl.values.skilledWorkerQualifyingYears.value} years of continuous qualifying residence for Skilled Worker settlement`,
    sources: [
      { srcId: 'SRC-004', locator: 'SW 21.1' },
      { srcId: 'SRC-004', locator: 'SW 21.2' },
      { srcId: 'SRC-004', locator: 'SW 22.1' },
      ...crResidenceSources,
    ],
    pendingDetails: [],
  },
  (ctx) => {
    const L = textFor(ctx);
    const years = cl.values.skilledWorkerQualifyingYears.value;
    const residence = skilledWorkerResidence(ctx);
    const assumptions = [
      L(
        '连续期合并 SW 21.2 列出的 Skilled Worker、Global Talent、Innovator Founder、T2 Minister of Religion、International Sportsperson、Scale-up 主申请人许可；Representative of an Overseas Business 与 Tier 1 本工具无法填写，不计入；SW 21.2(i) 的等待决定期间未建模。',
        'The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson and Scale-up. Representative of an Overseas Business and Tier 1 cannot be entered in this tool and are not counted; time awaiting a decision under SW 21.2(i) is not modelled.',
      ),
      ...(ctx.timeline.absences.length > 0 ? [absenceAssumption(L)] : []),
    ];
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
            `自 ${start} 起连续持可计入 Skilled Worker 定居的许可（SW 21.2），${residenceCompleted(residence, ctx.simulationDate, years, L)}。`,
            `Continuous permission counting towards Skilled Worker settlement (SW 21.2) since ${start}: ${residenceCompleted(residence, ctx.simulationDate, years, L)}.`,
          ),
          assumptions,
        }
      : {
          status: 'FAIL',
          explanation: L(
            `自 ${start} 起连续持可计入 Skilled Worker 定居的许可（SW 21.2），${residencePending(residence, years, L)}。`,
            `Continuous permission counting towards Skilled Worker settlement (SW 21.2) since ${start}: ${residencePending(residence, years, L)}.`,
          ),
          assumptions,
        };
  },
);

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
    sources: fields.retainedTier2Grants.size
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
  if (fields.retainedTier2Unconfirmed) {
    return {
      status: 'UNKNOWN',
      explanation: L(
        '请确认合格期内的许可是否基于关闭前递交的 Tier 2 (General) 申请获批。',
        'Confirm whether a permission in the qualifying period was granted on a Tier 2 (General) application made before the route closed.',
      ),
      sources: [
        ...rowEHistorySources,
        { srcId: 'SRC-004', locator: 'SW 14.4, SW 14.5(c), SW 24.4(a)' },
      ],
    };
  }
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
  // Options D and I are the points for a job on the Immigration Salary List
  // (SW 4.2), so a confirmed one settles it (review33b-1), unless they come
  // from the SW 11.2 continuation after removal, where the SW 24.3 salary row
  // is unclear (review53-2).
  if (
    episode.skilledWorkerSponsorshipException === 'OPTION_D' ||
    episode.skilledWorkerSponsorshipException === 'OPTION_I'
  )
    return removedByCos(episode) || removalUnknown(episode) ? undefined : true;
  const entries = immigrationSalaryListOccupations.entries.filter(
    (entry) => entry.socCode === episode.socCode,
  );
  if (!episode.socCode) return undefined;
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
      previous?.socCode === episode.socCode &&
      wasSponsoredOnIsl(previous) !== false
      ? undefined
      : false;
  if (
    eligible.some(
      (entry) =>
        entry.criteria === 'all jobs' &&
        entry.nations === 'England, Scotland, Wales and Northern Ireland' &&
        (!entry.removalDate ||
          (episode.sponsorshipCertificateDate ?? episode.validFrom) <
            entry.removalDate),
    )
  )
    return true;
  return undefined;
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
  const previous = run.filter((e) => e.validFrom < current.validFrom).at(-1);
  const isl = wasSponsoredOnIsl(current, previous);
  const sameJobAfterRemoval =
    isl === undefined &&
    removedByCos(current) &&
    previous !== undefined &&
    previous.socCode === current.socCode;
  const confirmedOption =
    current.skilledWorkerSponsorshipException === 'OPTION_D' ||
    current.skilledWorkerSponsorshipException === 'OPTION_I';
  const optionWithoutCosDate = confirmedOption && removalUnknown(current);
  const lowerRows = ashe || transitional;
  const assumptions: string[] = [];
  if (!table3 && isl !== false && current.immigrationSalaryList === undefined) {
    assumptions.push(
      sameJobAfterRemoval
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
            : isl
              ? L(
                  '按最近一次许可的 CoS 签发日（未填时以早于移除日的许可起始日佐证）和 SRC-019 上适用全英国及该 SOC 全部岗位的条目判断 ISL。',
                  'ISL is assessed for the latest grant from its CoS issue date (or a permission start before removal) and the SRC-019 entry covering all jobs in that SOC across the UK.',
                )
              : L(
                  '最近一次许可的 ISL 资格待确认。请核对 CoS 签发日、岗位和工作地区，或确认最近一次许可的担保记录（SW 24.3 rows B/D，SRC-019）。',
                  'ISL status for the most recent permission is unconfirmed. Check the CoS issue date, job and UK nation, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, SRC-019).',
                ),
    );
  }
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
  const rows: SalaryRow[] = table3 ? ['D'] : [];
  if (!table3) {
    if (lowerRows !== true) {
      if (isl !== true) rows.push('A');
      if (isl !== false) rows.push('B');
    }
    if (lowerRows !== false) {
      if (isl !== true) rows.push('C');
      if (isl !== false) rows.push('D');
    }
  }
  return { current, first, pre2024, table3, isl, rows, assumptions };
}

type SalaryFacts = NonNullable<ReturnType<typeof settlementSalaryRows>>;

function settlementRowE(ctx: RuleContext, facts: SalaryFacts) {
  const { current } = facts;
  const { salary } = current;
  const ordinary = {
    salary: ordinarySalary(ctx, facts),
    going: ordinaryGoingRate(ctx, facts),
  };
  const belowFloor = belowRowEFloor(salary, ctx.simulationDate);
  const tables = rowEGoingRateTables(current.socCode, ctx.simulationDate);
  const annualRates = [...tables.rates, ...(tables.ashe ? [tables.ashe] : [])];
  const canCheckGoing = tables.national !== undefined || annualRates.length > 0;
  // Screen a possible retained grant using the declared pay and a working
  // week up to the SW 14.3 benchmark. This is only for deciding what to ask.
  // Once Row E is confirmed, SW 14.4 uses all actual sponsored hours.
  const hoursFactor =
    cl.values.skilledWorkerGeneralSalaryWeeklyHours.value /
    cl.values.goingRateWeeklyHours.value;
  const possibleImpact = {
    salary:
      salary !== undefined &&
      ordinary.salary.status !== (belowFloor ? 'FAIL' : 'PASS'),
    going:
      salary !== undefined &&
      canCheckGoing &&
      (ordinary.going.status === 'PASS'
        ? tables.national !== undefined ||
          annualRates.some(
            ({ goingRate }) => !meetsRate(salary, goingRate * hoursFactor),
          )
        : salary > 0 ||
          ctx.simulationDate <
            cl.values.skilledWorkerTier2SalaryTransitionBefore.value),
  };
  // Previously confirmed, dated evidence still needs to be checked against
  // the filing date, even if the ordinary pay screen now gives matching results.
  const hasDatedEvidence = current.skilledWorkerRowE?.qualifying === true;
  const fields = rowEFields(
    ctx.timeline,
    current,
    ctx.simulationDate,
    possibleImpact.salary || possibleImpact.going || hasDatedEvidence,
    tables,
    belowFloor,
  );
  const rowE = {
    salary: rowEStatus(ctx, facts, fields, false),
    going: rowEStatus(ctx, facts, fields, true),
  };
  const affected = {
    salary: rowE.salary
      ? rowE.salary.status !== ordinary.salary.status
      : ordinary.salary.status !== 'UNKNOWN' &&
        (possibleImpact.salary || (hasDatedEvidence && !belowFloor)),
    going: rowE.going
      ? rowE.going.status !== ordinary.going.status
      : ordinary.going.status !== 'UNKNOWN' &&
        (possibleImpact.going || hasDatedEvidence),
  };
  const questions =
    fields.retainedTier2Unconfirmed &&
    !affected.salary &&
    !affected.going &&
    // An ordinary UNKNOWN can still be resolved by confirming Row E and
    // supplying the missing pay evidence.
    !(possibleImpact.salary && ordinary.salary.status === 'UNKNOWN') &&
    !(possibleImpact.going && ordinary.going.status === 'UNKNOWN')
      ? { ...fields, retainedTier2Grants: new Set<ImmigrationEpisode>() }
      : fields;
  return { questions, ordinary, rowE, affected };
}

export function skilledWorkerSettlementFields(
  timeline: PersonTimeline,
  simulationDate: IsoDate,
) {
  const ctx = { timeline, simulationDate };
  const facts = settlementSalaryRows(ctx);
  return (
    facts && { current: facts.current, ...settlementRowE(ctx, facts).questions }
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
    const { questions, ordinary, rowE, affected } = settlementRowE(ctx, facts);
    const check = going ? 'going' : 'salary';
    const confirmed = rowE[check];
    if (confirmed && !questions.retainedTier2Unconfirmed) return confirmed;
    return (
      missingRowE(ctx, facts.current, questions, affected[check]) ??
      ordinary[check]
    );
  };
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
    pendingDetails: [],
  },
  settlementSalaryCheck(false),
);

function ordinarySalary(
  ctx: RuleContext,
  facts: SalaryFacts,
): Omit<RuleResult, 'sources'> {
  const L = textFor(ctx);
  const {
    current: { salary, socCode },
    rows,
    assumptions,
  } = facts;
  if (salary === undefined) {
    return {
      status: 'UNKNOWN',
      explanation: L(
        '未填写当前 Skilled Worker 工作的年薪。',
        'Salary for the current Skilled Worker job not provided.',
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
        `当前年薪 ${gbp(salary)}。核对职业代码、最近一次担保及旧规资格后，才能确定 SW 24.3 的一般薪资门槛（${thresholds}）。`,
        `Current salary is ${gbp(salary)}. Check the occupation code, most recent sponsorship and transitional eligibility to determine the general salary threshold under SW 24.3 (${thresholds}).`,
      ),
      assumptions,
    };
  }
  return {
    status,
    explanation: L(
      `当前年薪 ${gbp(salary)}，${status === 'PASS' ? '达到' : '低于'} SW 24.3 的一般薪资门槛（${thresholds}）。`,
      `The current salary of ${gbp(salary)} ${status === 'PASS' ? 'meets' : 'is below'} the general salary threshold under SW 24.3 (${thresholds}).`,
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
    pendingDetails: [],
  },
  settlementSalaryCheck(true),
);

function ordinaryGoingRate(
  ctx: RuleContext,
  facts: SalaryFacts,
): Omit<RuleResult, 'sources'> {
  const L = textFor(ctx);
  const {
    current: { socCode, salary },
    rows,
    table3,
  } = facts;
  if (socCode === undefined) {
    return {
      status: 'UNKNOWN',
      explanation: L(
        '未填写当前 Skilled Worker 工作的 SOC 2020 职业代码，无法查 going rate。',
        'SOC 2020 code for the current Skilled Worker job not provided, so the going rate cannot be looked up.',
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
        '未填写当前 Skilled Worker 工作的年薪。',
        'Salary for the current Skilled Worker job not provided.',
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
            `SOC ${socCode} 的 going rate（${thresholds}）；当前年薪 ${gbp(salary)}，${status === 'PASS' ? '已达到' : '低于要求'}。`,
            `The going rate for SOC ${socCode} (${thresholds}); the current salary of ${gbp(salary)} ${status === 'PASS' ? 'meets it' : 'is below it'}.`,
          ),
    assumptions,
  };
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

/** SW 24.2–24.3, 39.1(a): P must qualify on the actual (possibly joint) filing day. */
export function skilledWorkerFiling(
  ctx: RuleContext,
  jointFrom?: IsoDate,
): (CurrentResidence & { requirements?: RuleOutcome[] }) | undefined {
  let residence = skilledWorkerResidence(ctx, jointFrom);
  if (!residence?.applicationDate) return residence;
  const changes = permissionChanges(ctx.timeline);
  const current = episodeOn(ctx.timeline, ctx.simulationDate);
  const newGrant = changes.some((day) => {
    if (day <= ctx.simulationDate) return false;
    const effective = episodeOn(ctx.timeline, day);
    return effective && effective !== current;
  });
  const location = applicationLocationIssue(ctx.timeline, ctx.simulationDate);
  if (
    !jointFrom &&
    !newGrant &&
    !location &&
    !(
      current?.skilledWorkerRowE?.qualifying === true &&
      skilledWorkerSettlementFields(ctx.timeline, ctx.simulationDate)?.applies
    )
  )
    return residence;
  // A date recovered from an uncertain departure needs every requirement.
  // Otherwise only a recorded grant's salary failing blocks the date: English
  // and Life in the UK can still be met by then (A6#6), and missing evidence
  // keeps a dependant's result UNKNOWN (pendingOnJointDay).
  const blocks = (r: RuleOutcome) =>
    location === 'UNKNOWN'
      ? r.status !== 'PASS'
      : r.status === 'FAIL' &&
        (r.id === 'CL-SW-SALARY' || r.id === 'CL-SW-GOING-RATE');
  while (residence?.applicationDate) {
    const date = residence.applicationDate;
    const filing = {
      ...ctx,
      timeline: timelineAtFiling(ctx.timeline, date),
      simulationDate: date,
    };
    const requirements = [clSwSalary, clSwGoingRate, clEnglish, clKol].map(
      (rule) => runRule(rule, filing),
    );
    if (!requirements.some(blocks)) return { ...residence, requirements };
    const change = changes.find((d) => d > date);
    if (!change) break;
    residence = skilledWorkerResidence(ctx, change);
  }
}

/** P's requirements still to be met or confirmed on the joint filing day. */
export const pendingOnJointDay = (joint?: {
  applicationDate?: IsoDate;
  principal?: { requirements?: RuleOutcome[] };
}) => joint?.principal?.requirements?.filter((r) => r.status !== 'PASS') ?? [];

const pendingJoint = (
  L: Lang,
  date: IsoDate,
  pending: RuleOutcome[],
  assumptions: string[],
): Omit<RuleResult, 'sources'> => {
  const titles = pending.map((r) => `「${r.title}」`).join('');
  const titlesEn = pending.map((r) => `“${r.title}”`).join(', ');
  return {
    status: 'UNKNOWN',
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
function settledPrincipal(
  ctx: RuleContext,
):
  { met: boolean | undefined; date: IsoDate; explanation: string } | undefined {
  const settled =
    ctx.principal && settledBy(ctx.principal.timeline, ctx.simulationDate);
  if (!settled) return undefined;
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

const settledPrincipalAssumption = (L: Lang) =>
  L(
    '主申请人尚未定居时，只判断与主申请人同时获批（SW 39.1(a)）；若其已定居，须在主申请人信息里填写定居日期与路线（SW 39.1(b)）。',
    'If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them (SW 39.1(a)); if they have already settled, enter their settlement date and route in the principal applicant’s details (SW 39.1(b)).',
  );

/** Why a dependant cannot settle with P under SW 39.1(a). */
function withoutPrincipalPathway(
  { simulationDate, principal, locale }: RuleContext,
  who: string,
  assumptions: string[],
): Omit<RuleResult, 'sources'> {
  const L = textFor({ locale });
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
  const result = principal!.result.byRuleSet[RULE_SET];
  const pending = result?.rules.filter((r) => r.status === 'UNKNOWN') ?? [];
  return result?.outcome === 'LIKELY_NOT_ELIGIBLE'
    ? {
        status: 'FAIL',
        explanation: L(
          `主申请人目前不能作为 Skilled Worker 定居，${who} 不能按 SW 39.1(a) 随其定居。`,
          `The principal applicant cannot currently settle as a Skilled Worker, so the ${who} cannot settle with them under SW 39.1(a).`,
        ),
        assumptions,
      }
    : {
        status: 'UNKNOWN',
        // With decidedBy, P's result rests on another pathway (§16.2).
        explanation: result?.decidedBy
          ? L(
              `主申请人的现行法律结论不是按 Skilled Worker 路线得出的（例如按 Long Residence），${who} 随其按 SW 39.1(a) 定居的时间无法判断。`,
              `The principal applicant’s current-rules result is not on the Skilled Worker route (for example, it is under Long Residence), so when the ${who} could settle with them under SW 39.1(a) cannot be determined.`,
            )
          : L(
              `主申请人的信息不足以判断其能否作为 Skilled Worker 定居${pending.length ? `，待确认${pending.map((r) => `「${r.title}」`).join('')}` : ''}。`,
              `The principal applicant’s details are not enough to determine whether they can settle as a Skilled Worker${pending.length ? `; still to confirm: ${pending.map((r) => `“${r.title}”`).join(', ')}` : ''}.`,
            ),
        assumptions,
      };
}

/**
 * The start the dependent partner can apply 5 years after: their own
 * continuous dependant period (SW 42.1, SW 43.1), but not before P completes
 * the Skilled Worker period (SW 39.1(a)). Undefined unless P has a Skilled
 * Worker pathway.
 */
export function skilledWorkerPartnerResidence(
  ctx: RuleContext,
  counts = isSkilledWorkerPartner,
):
  | (CurrentResidence & { principal?: { requirements?: RuleOutcome[] } })
  | undefined {
  const { timeline, simulationDate } = ctx;
  if (!ctx.principal || !onSkilledWorkerPartner(timeline, simulationDate)) {
    return undefined;
  }
  const settled = settledPrincipal(ctx);
  const principalDate = settled
    ? settled.date
    : principalApplicationDate(ctx, 'CL-SW-RESIDENCE-5Y');
  if (settled ? !settled.met : !principalDate) return undefined;
  const ownFrom = (notBefore?: IsoDate) =>
    currentResidence(
      timeline,
      simulationDate,
      counts,
      cl.values.skilledWorkerQualifyingYears.value,
      { notBefore, appliesOn: isSkilledWorkerPartner },
    );
  return settled
    ? ownFrom()
    : jointApplication(principalDate!, ownFrom, (notBefore) =>
        skilledWorkerFiling(
          {
            timeline: ctx.principal!.timeline,
            simulationDate,
            locale: ctx.locale,
          },
          notBefore,
        ),
      );
}

export const clSwPartner5Y = defineRule(
  {
    id: 'CL-SW-PARTNER-5Y',
    ruleSetId: RULE_SET,
    title: 'Skilled Worker dependent partner 连续 5 年并与主申请人一同定居',
    titleEn: `${cl.values.skilledWorkerQualifyingYears.value} continuous years as a Skilled Worker dependent partner, settling with the principal applicant`,
    sources: [
      { srcId: 'SRC-004', locator: 'SW 39.1' },
      { srcId: 'SRC-004', locator: 'SW 38.1–38.2' },
      { srcId: 'SRC-004', locator: 'SW 42.1' },
      { srcId: 'SRC-004', locator: 'SW 43.1' },
      ...crResidenceSources,
    ],
    pendingDetails: [],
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
    const assumptions = [
      L(
        `只计连续的 Skilled Worker dependent partner 许可，假设填报的伴侣许可都属于同一主申请人；Appendix Relationship with Partner（SW 39.3）未核对。`,
        'Only continuous Skilled Worker dependent partner permission is counted, assuming the declared partner permissions were with the same principal applicant; Appendix Relationship with Partner (SW 39.3) is not checked.',
      ),
      ...(settled ? [] : [settledPrincipalAssumption(L)]),
      ...(timeline.absences.length > 0 ? [absenceAssumption(L)] : []),
    ];
    const residence = skilledWorkerPartnerResidence(ctx);
    const applicationDate = residence?.applicationDate;
    if (!applicationDate || applicationDate > simulationDate) {
      const possible = skilledWorkerPartnerResidence(
        ctx,
        (e) =>
          isSkilledWorkerDependant(e) &&
          (e.dependantOf === undefined || e.dependantOf === 'PARTNER'),
      );
      if (
        possible?.applicationDate &&
        (!applicationDate || possible.applicationDate < applicationDate) &&
        (!residence || possible.start < residence.start)
      ) {
        return {
          status: 'UNKNOWN',
          explanation: L(
            '较早的 Skilled Worker dependant 许可未注明家属身份，须确认是否为同一主申请人的伴侣许可（SW 42.1）。',
            'Earlier Skilled Worker dependant permissions do not specify the relationship. Check whether they were as the same principal applicant’s partner (SW 42.1).',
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
      return settled.met
        ? {
            status: 'PASS',
            explanation: L(
              `${settled.explanation}；伴侣本人的 dependent partner 合格期为 ${years} 年，可从 ${residence!.applicationDate} 起申请（SW 42.1）。`,
              `${settled.explanation}; the dependant partner can apply from ${residence!.applicationDate} based on their own ${years}-year qualifying period (SW 42.1).`,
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
      return principalApplicationDate(ctx, 'CL-SW-RESIDENCE-5Y')
        ? noJointApplication(L, assumptions)
        : withoutPrincipalPathway(ctx, 'dependent partner', assumptions);
    }
    const pending = pendingOnJointDay(residence);
    if (pending.length)
      return pendingJoint(L, residence.applicationDate!, pending, assumptions);
    return {
      status: 'PASS',
      explanation: L(
        `与主申请人一同定居：按本人与主申请人各自的 ${years} 年合格期，可从 ${residence.applicationDate} 起一同申请（SW 39.1(a)、SW 42.1）。`,
        `Settling with the principal applicant: they can apply from ${residence.applicationDate}, based on their respective ${years}-year qualifying periods (SW 39.1(a), SW 42.1).`,
      ),
      assumptions,
    };
  },
);

/** A child has no qualifying period and can apply with the principal. */
export function skilledWorkerChildFiling(ctx: RuleContext) {
  if (
    !ctx.principal ||
    !onSkilledWorkerChild(ctx.timeline, ctx.simulationDate)
  ) {
    return undefined;
  }
  const settled = settledPrincipal(ctx);
  if (settled)
    return settled.met ? { applicationDate: settled.date } : undefined;
  const due = principalApplicationDate(ctx, 'CL-SW-RESIDENCE-5Y');
  if (!due) return undefined;
  const { timeline, simulationDate, locale } = ctx;
  return jointApplication(
    due,
    (notBefore) => childFiling(timeline, notBefore, 'SKILLED_WORKER'),
    (notBefore) =>
      skilledWorkerFiling(
        { timeline: ctx.principal!.timeline, simulationDate, locale },
        notBefore,
      ),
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
    pendingDetails: [],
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
      return settled.met
        ? {
            status: 'PASS',
            explanation: L(
              `${age}；${settled.explanation}，子女可申请定居。`,
              `${age}; ${settled.explanation}, so the child can apply for settlement.`,
            ),
            assumptions,
          }
        : { status: 'FAIL', explanation: settled.explanation, assumptions };
    }
    const filing = skilledWorkerChildFiling(ctx);
    const date = filing?.applicationDate;
    if (!date) {
      return principalApplicationDate(ctx, 'CL-SW-RESIDENCE-5Y')
        ? noJointApplication(L, assumptions)
        : withoutPrincipalPathway(ctx, 'dependent child', assumptions);
    }
    const pending = pendingOnJointDay(filing);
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
