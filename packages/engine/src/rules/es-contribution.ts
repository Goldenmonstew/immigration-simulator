import {
  annexCOccupations,
  currentLaw2026_11 as cl,
  earnedSettlement2026_11 as es,
  publicFundsBenefits,
} from '@uk-immigration/policy-data';
import type {
  Benefit,
  BestYears,
  SourceRef,
} from '@uk-immigration/policy-data';
import { addDays, addYears, taxYearOf, taxYearsBefore } from '../dates';
import { incomeOf } from '../income';
import { continuousRun, episodeOn } from '../residence';
import { defineRule, textFor } from '../rule';
import type { Lang } from '../rule';
import type {
  BenefitEpisode,
  ImmigrationEpisode,
  IncomeYear,
  IsoDate,
  PersonTimeline,
  RuleContext,
} from '../types';
import {
  ageExemptOn,
  childDependantAssumption,
  childDependantOn,
} from './es-requirements';
import {
  esProtectionRouteOn,
  esQualifyingResidence,
  esRouteOn,
  groupsOf,
} from './es-residence';
import { settlesWithPrincipal } from './current-law/shared';

// Contribution: earnings, British connection, public funds and public service
// (SRC-001 Chapter 2, p14–p19; Table 1 p46).

const RULE_SET = 'earned-settlement-2026-11';

export function gbp(amount: number): string {
  return `£${amount.toLocaleString('en-GB')}`;
}

/** First day the lookback no longer reaches `lastUse` (SRC-001 p18). */
export function publicFundsClearDate(lastUse: IsoDate, years: number): IsoDate {
  let clears = addDays(addYears(lastUse, years), 1);
  // The backward calculation can clamp a leap day to 28 February.
  while (addYears(clears, -years) <= lastUse) clears = addDays(clears, 1);
  return clears;
}

const earningsAssumption = (L: Lang) =>
  L(
    '收入按英国 tax year 的税前收入汇总，各年统一按现行门槛比较。以申请日前的完整 tax year 为基准，若回看边界上的收入归属能改变结论，则保留待定（PD-005 / PD-006 / PD-007）。',
    'Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).',
  );

/** The tax year the first permission recorded starts in, unless with it. */
function firstYearOf({ episodes }: PersonTimeline) {
  const from = episodes.map((e) => e.validFrom).sort()[0];
  const taxYear = from && taxYearOf(addDays(from, -1));
  return taxYear && taxYearOf(from) === taxYear ? { from, taxYear } : undefined;
}

/**
 * Whether `income` is that of the year of the arrival, not a full one, and
 * below the minimum: later tax years are then not taken as the same.
 */
export const isShortFirstYear = (
  timeline: PersonTimeline,
  { taxYear, earnings = 0, partnerEarnings = 0 }: IncomeYear,
) =>
  firstYearOf(timeline)?.taxYear === taxYear &&
  earnings < es.values.earningsThresholdMinimum.value &&
  earnings + partnerEarnings < es.values.householdEarningsThreshold.value;

/** The income of a tax year as the reform's pathways count it. */
export function esIncomeOf(
  timeline: PersonTimeline,
  taxYear: string,
): IncomeYear | undefined {
  const row = timeline.incomeYears.find((year) => year.taxYear === taxYear);
  return row?.assumed && isShortFirstYear(timeline, row.assumed)
    ? { ...row, assumed: undefined }
    : incomeOf(timeline, taxYear);
}

/** The earnings given for a tax year, as a sentence lists them. */
export const earningsGiven = (
  L: Lang,
  { earnings, partnerEarnings }: IncomeYear,
) =>
  [
    earnings !== undefined && L(`本人 ${gbp(earnings)}`, gbp(earnings)),
    partnerEarnings !== undefined &&
      L(
        `伴侣 ${gbp(partnerEarnings)}`,
        `${gbp(partnerEarnings)} for the partner`,
      ),
  ]
    .filter((amount) => amount !== false)
    .join(L('，', ', '));

/** What later tax years are taken as (withIncomeCarried), where `years` has any. */
function carriedAssumption(
  { timeline, locale }: RuleContext,
  years: string[],
): string[] {
  const L = textFor({ locale });
  const assumed = timeline.incomeYears.find(
    (row) =>
      row.assumed && row.earnings === undefined && years.includes(row.taxYear),
  )?.assumed;
  if (!assumed) return [];
  const { taxYear } = assumed;
  const amounts = earningsGiven(L, assumed);
  const first = firstYearOf(timeline);
  if (isShortFirstYear(timeline, assumed))
    return [
      L(
        `登记的第一段许可从 ${first!.from} 开始，${taxYear} 税年不满十二个月，那一年的收入（${amounts}）又低于最低收入要求，所以不拿它推算以后各税年，收入要另外确认；可以按全年的收入另算一次。`,
        `The first permission recorded starts on ${first!.from}, so ${taxYear} was not a full year. Its earnings (${amounts}) are below the minimum and are not taken for later tax years, which are left to be confirmed; try it again with the earnings of a full year.`,
      ),
    ];
  return [
    L(
      `以后各税年的收入按 ${taxYear} 税年推算：${amounts}。收入变了，日期也会变。`,
      `Earnings in later tax years are taken as those of ${taxYear}: ${amounts}. If they change, so does the date.`,
    ),
    ...(first?.taxYear === taxYear
      ? [
          L(
            `登记的第一段许可从 ${first.from} 开始，${taxYear} 税年不满十二个月，这样推算会偏低；可以按全年的收入另算一次。`,
            `The first permission recorded starts on ${first.from}, so ${taxYear} was not a full year and this estimate is likely to be too low; try it again with the earnings of a full year.`,
          ),
        ]
      : []),
  ];
}

/** Best years (SRC-001 p16–p17): compare completed tax years and check the window edges. */
function bestYears(
  ctx: RuleContext,
  threshold: number,
  { required, window }: BestYears,
  household: boolean,
) {
  const { timeline, simulationDate, locale, principal } = ctx;
  const years = taxYearsBefore(simulationDate, window);
  const current = episodeOn(timeline, simulationDate);
  // PD-056 models a partner dependant assessed with their recorded principal.
  const modelledCouple =
    principal &&
    current?.role === 'DEPENDANT' &&
    current.dependantOf === 'PARTNER';
  const householdThreshold = es.values.householdEarningsThreshold.value;
  const yearStatus = (taxYear: string) => {
    const income = esIncomeOf(timeline, taxYear);
    const own = income?.earnings;
    if (own !== undefined && own >= threshold) return 'OWN';
    if (
      household &&
      (own ?? 0) + (income?.partnerEarnings ?? 0) >= householdThreshold
    ) {
      return modelledCouple ? 'HOUSEHOLD' : 'PD-010';
    }
    return own === undefined ? 'MISSING' : 'BELOW';
  };
  const results = years.map(yearStatus);
  const passes = (result: ReturnType<typeof yearStatus>) =>
    result === 'OWN' || result === 'HOUSEHOLD';
  const met = results.filter(passes).length;
  const withPartner = results.filter((result) => result === 'HOUSEHOLD').length;
  const unconfirmed = results.filter((result) => result === 'PD-010').length;
  const missing = results.filter((result) => result === 'MISSING').length;
  const currentTaxYear = taxYearOf(simulationDate);
  const aligned = taxYearOf(addDays(simulationDate, -1)) !== currentTaxYear;
  const currentResult = yearStatus(currentTaxYear);
  const currentCouldCount =
    !aligned && (passes(currentResult) || currentResult === 'PD-010');
  const recorded = met + unconfirmed;
  const possible = recorded + missing;
  const oldestCouldCount =
    !aligned && (passes(results[0]) || results[0] === 'PD-010');
  const boundaryMatters =
    (oldestCouldCount &&
      ((met === required && passes(results[0])) || recorded === required)) ||
    (recorded === required - 1 && currentCouldCount);
  const canMeet = possible + Number(currentCouldCount) >= required;
  const inputMissing =
    canMeet && recorded + Number(currentCouldCount) < required;
  const householdMatters =
    met < required &&
    canMeet &&
    (unconfirmed > 0 || (currentCouldCount && currentResult === 'PD-010'));
  // The questionnaire records completed tax years only: the current part
  // year could still supply the one missing qualifying year (PD-006).
  const currentUnrecorded =
    !aligned &&
    currentResult === 'MISSING' &&
    met < required &&
    recorded === required - 1;
  const pendingDetails = [
    ...(boundaryMatters || currentUnrecorded ? ['PD-006'] : []),
    ...(householdMatters ? ['PD-010'] : []),
  ];
  const status =
    met >= required && !boundaryMatters
      ? 'PASS'
      : inputMissing || pendingDetails.length
        ? 'UNKNOWN'
        : 'FAIL';
  const L = textFor({ locale });
  const explanation =
    L(
      `${years[0]} 至 ${years[years.length - 1]} 这 ${window} 个 tax year 中，有 ${met} 年收入达到 ${gbp(threshold)}`,
      `Earnings reached ${gbp(threshold)} in ${met} of the ${window} tax years ${years[0]} to ${years[years.length - 1]}`,
    ) +
    (household && withPartner > 0
      ? L(
          `（其中 ${withPartner} 年靠与伴侣合计达到 ${gbp(householdThreshold)}）`,
          ` (${withPartner} of them through combined household earnings of ${gbp(householdThreshold)})`,
        )
      : '') +
    L(`，需要 ${required} 年`, `; ${required} needed`) +
    (missing > 0
      ? L(
          `；${missing} 年未填写收入`,
          `; earnings not provided for ${missing} year${missing === 1 ? '' : 's'}`,
        )
      : '') +
    L('。', '.') +
    (boundaryMatters
      ? L(
          '回看期跨越 tax year 边界。边界税年的收入归属可改变达标年数，年度汇总无法确定归属（PD-006）。',
          ' The lookback crosses tax-year boundaries. Earnings at the edges can change the number of qualifying years, and annual totals cannot establish when they were earned (PD-006).',
        )
      : '') +
    (householdMatters
      ? L(
          `若可合计伴侣收入，部分年份可达 ${gbp(householdThreshold)}。合计须符合 eligible couple 条件，关系真实且持续，并且只有一方依赖另一方的收入。政府对内政委员会报告 Recommendation 3 的回应（HC 801）另说，按收入取得的路径主申请人仍须达到相应的个人门槛，未写明是否包括最低收入门槛（PD-010）。`,
          ` Combined earnings could reach ${gbp(householdThreshold)} in some years. Combining earnings requires an eligible couple in a genuine and subsisting relationship, with only one partner relying on the other’s earnings. The government response to Recommendation 3 of the Home Affairs Committee report (HC 801) adds that where access to a pathway is based on earnings, the principal applicant must still meet the relevant individual threshold, without saying whether this includes the minimum earnings threshold (PD-010).`,
        )
      : '') +
    (currentUnrecorded
      ? L(
          `当期 ${currentTaxYear} 税年尚未结束，问卷只收已结束税年的收入。若按申请日前的滚动年度计算，当期收入可能补足缺少的一年，暂定为待定（PD-006）。`,
          ` The current ${currentTaxYear} tax year is not over, and the questionnaire records completed tax years only. If the years run back from the application date, current earnings could supply the one missing year, so this is left open (PD-006).`,
        )
      : '');
  return {
    status,
    explanation,
    withPartner,
    householdMatters,
    carried: carriedAssumption(ctx, years),
    ...(!inputMissing && pendingDetails.length > 0 && { pendingDetails }),
  } as const;
}

// The government response to the Home Affairs Committee (SRC-813), cited
// where the result text refers to it (review205-2).
const RESPONSE_REC_3: SourceRef = {
  srcId: 'SRC-813',
  locator: 'Appendix 4, Recommendation 3 Response, p12',
};
const RESPONSE_REC_12: SourceRef = {
  srcId: 'SRC-813',
  locator: 'Appendix 4, Recommendation 12 Response, p18',
};

function earningsRule(
  id: string,
  title: string,
  titleEn: string,
  threshold: number,
  years: BestYears,
  sources: SourceRef[],
  pendingDetails: string[],
) {
  return defineRule(
    { id, ruleSetId: RULE_SET, title, titleEn, sources, pendingDetails },
    (ctx) => {
      const { status, explanation, carried, pendingDetails } = bestYears(
        ctx,
        threshold,
        years,
        false,
      );
      return {
        status,
        explanation,
        ...(pendingDetails && { pendingDetails }),
        assumptions: [earningsAssumption(textFor(ctx)), ...carried],
      };
    },
  );
}

const EARNINGS_SOURCES: SourceRef[] = [
  { srcId: 'SRC-001', locator: 'p15' },
  { srcId: 'SRC-001', locator: 'p16, How earnings will be assessed' },
  { srcId: 'SRC-001', locator: 'p46' },
];

export const esEarnings3Y = earningsRule(
  'ES-EARNINGS-3Y',
  `${es.values.pathwayYears3.value} 年路径收入：${es.values.bestYears3Year.value.window} 年中 ${es.values.bestYears3Year.value.required} 年达到 ${gbp(es.values.earningsThreshold3Year.value)}`,
  `${es.values.pathwayYears3.value}-year pathway earnings: ${gbp(es.values.earningsThreshold3Year.value)} in ${es.values.bestYears3Year.value.required} of ${es.values.bestYears3Year.value.window} years`,
  es.values.earningsThreshold3Year.value,
  es.values.bestYears3Year.value,
  EARNINGS_SOURCES,
  ['PD-005', 'PD-006', 'PD-007', 'PD-008', 'PD-011'],
);

export const esEarnings5Y = earningsRule(
  'ES-EARNINGS-5Y',
  `${es.values.pathwayYears5.value} 年路径收入：${es.values.bestYears5Year.value.window} 年中 ${es.values.bestYears5Year.value.required} 年达到 ${gbp(es.values.earningsThreshold5Year.value)}`,
  `${es.values.pathwayYears5.value}-year pathway earnings: ${gbp(es.values.earningsThreshold5Year.value)} in ${es.values.bestYears5Year.value.required} of ${es.values.bestYears5Year.value.window} years`,
  es.values.earningsThreshold5Year.value,
  es.values.bestYears5Year.value,
  EARNINGS_SOURCES,
  ['PD-005', 'PD-006', 'PD-007', 'PD-008'],
);

export const esEarnings10Y = defineRule(
  {
    id: 'ES-EARNINGS-10Y',
    ruleSetId: RULE_SET,
    title: `最低收入：${es.values.bestYears10Year.value.window} 年中 ${es.values.bestYears10Year.value.required} 年达到 ${gbp(es.values.earningsThresholdMinimum.value)}（或家庭合计 ${gbp(es.values.householdEarningsThreshold.value)}）`,
    titleEn: `Minimum earnings: ${gbp(es.values.earningsThresholdMinimum.value)} in ${es.values.bestYears10Year.value.required} of ${es.values.bestYears10Year.value.window} years (or ${gbp(es.values.householdEarningsThreshold.value)} combined household earnings)`,
    sources: [
      ...EARNINGS_SOURCES,
      { srcId: 'SRC-001', locator: 'p17' },
      { srcId: 'SRC-001', locator: 'p29' },
    ],
    pendingDetails: [
      'PD-005',
      'PD-006',
      'PD-007',
      'PD-008',
      'PD-009',
      'PD-010',
      'PD-041',
      'PD-042',
      'PD-059',
    ],
  },
  (ctx) => {
    const { timeline, simulationDate } = ctx;
    const L = textFor(ctx);
    if (ageExemptOn(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          `申请日未满 ${es.values.adultAge.value} 岁或已满 ${es.values.exemptionAge.value} 岁，豁免最低收入要求。`,
          `Under ${es.values.adultAge.value} or aged ${es.values.exemptionAge.value} or over on the date of application: exempt from the minimum earnings requirement.`,
        ),
      };
    }
    // Adult children over the age limit cannot settle as dependants at all
    // (ES-DEPENDANT-PATHWAY, p30).
    if (childDependantOn(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          '保留 child-dependant 身份的成年子女随家庭定居，不需满足个人收入要求。',
          'An adult child retaining child-dependant status settles with the family and does not need to meet the individual earnings requirement.',
        ),
        sources: [{ srcId: 'SRC-001', locator: 'p29' }],
        assumptions: [childDependantAssumption(L)],
      };
    }
    if (timeline.earningsExemptHealth) {
      return {
        status: 'PASS',
        explanation: L(
          '申报因身心状况无法满足最低收入要求，适用豁免。',
          'A physical or mental condition that prevents meeting the minimum earnings requirement has been declared, so the exemption applies.',
        ),
        assumptions: [
          L(
            '身心状况豁免按用户申报，未核实认定标准（PD-009）。',
            'The physical or mental condition exemption is taken as declared; the criteria are not checked (PD-009).',
          ),
        ],
      };
    }
    const { withPartner, householdMatters, carried, ...result } = bestYears(
      ctx,
      es.values.earningsThresholdMinimum.value,
      es.values.bestYears10Year.value,
      true,
    );
    const assumptions = [
      earningsAssumption(L),
      ...carried,
      L(
        `最低收入按政府对咨询的回应（CP 1707）第 16 页与 Table 1 的"申请前 ${es.values.bestYears10Year.value.window} 年中 ${es.values.bestYears10Year.value.required} 年"计算；第 15 页另有"至少 3 年"的说法（PD-041）。`,
        `Minimum earnings are calculated as “${es.values.bestYears10Year.value.required} of the ${es.values.bestYears10Year.value.window} years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).`,
      ),
    ];
    if (withPartner > 0) {
      assumptions.push(
        L(
          '已录入主申请人的伴侣 dependant 按本人申报的同一税年合计收入评估。假设关系真实且持续，主申请人无须依赖伴侣收入（p17；PD-010、PD-056）。',
          'For a partner dependant assessed with their principal, combined earnings are taken as declared for the same tax year. This assumes a genuine and subsisting relationship and that the principal does not need to rely on the dependant’s earnings (p17; PD-010, PD-056).',
        ),
      );
    }
    return {
      ...result,
      ...(householdMatters && {
        sources: [...esEarnings10Y.meta.sources, RESPONSE_REC_3],
      }),
      assumptions,
    };
  },
);

export const esBritishConnection = defineRule(
  {
    id: 'ES-BRITISH-CONNECTION',
    ruleSetId: RULE_SET,
    title: `British connection（${es.values.pathwayYears5.value} 年路径）`,
    titleEn: `British connection (${es.values.pathwayYears5.value}-year pathway)`,
    sources: [
      { srcId: 'SRC-001', locator: 'p18, British Connection' },
      { srcId: 'SRC-001', locator: 'p50, Annex A' },
      { srcId: 'SRC-024', locator: 'E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c)' },
    ],
    pendingDetails: [],
  },
  ({ timeline, simulationDate, locale }) => {
    const L = textFor({ locale });
    const current = episodeOn(timeline, simulationDate);
    if (current?.route === 'UK_ANCESTRY') {
      return {
        status: 'PASS',
        explanation: L(
          `持 UK Ancestry 签证，属 recognised British connection，可走 ${es.values.pathwayYears5.value} 年路径。`,
          `Holds a UK Ancestry visa, a recognised British connection: the ${es.values.pathwayYears5.value}-year pathway is available.`,
        ),
      };
    }
    if (
      current?.route === 'FAMILY_PARTNER_OR_PARENT' &&
      current.familyPermission === 'PARTNER_TEN_YEAR'
    ) {
      return {
        status: 'FAIL',
        explanation: L(
          `Appendix FM ${cl.values.familyPartnerQualifyingYearsTen.value} 年伴侣路线依据 Article 8 ECHR，不属 core permission（p23 注 9），只能走 ${es.values.pathwayYears10.value} 年或 ${es.values.pathwayYears20.value} 年路径，不走这条 ${es.values.pathwayYears5.value} 年路径（p50）。`,
          `The ${cl.values.familyPartnerQualifyingYearsTen.value}-year Appendix FM partner route rests on Article 8 ECHR and is not core permission (p23 note 9), so only the ${es.values.pathwayYears10.value}-year or ${es.values.pathwayYears20.value}-year pathways apply, not this ${es.values.pathwayYears5.value}-year pathway (p50).`,
        ),
        sources: [
          { srcId: 'SRC-001', locator: 'p23 fn 9' },
          { srcId: 'SRC-001', locator: 'p50, Annex A' },
        ],
      };
    }
    if (current?.route === 'FAMILY_PARTNER_OR_PARENT') {
      const sponsors = timeline.relationships.filter(({ type }) => {
        if (current.role === 'DEPENDANT')
          return current.dependantOf === 'PARENT' && type === 'PARENT';
        if (current.familyPermission === 'PARENT') return type === 'CHILD';
        if (current.familyPermission) return type === 'PARTNER';
        // Older timelines may predate familyPermission.
        return type === 'PARTNER' || type === 'CHILD';
      });
      const british = sponsors.some(
        (r) => r.otherPartyStatus === 'BRITISH_CITIZEN',
      );
      if (
        sponsors.length === 0 ||
        (british &&
          sponsors.some((r) => r.otherPartyStatus !== 'BRITISH_CITIZEN'))
      ) {
        return {
          status: 'UNKNOWN',
          explanation: L(
            '已填资料无法确认当前家庭许可所依据的家庭成员是否为 British citizen。',
            'The information provided does not establish whether the family member on whom the current family permission is based is a British citizen.',
          ),
        };
      }
      if (british) {
        return {
          status: 'PASS',
          explanation: L(
            `家庭许可所依据的家庭成员为 British citizen，属 recognised British connection，可走 ${es.values.pathwayYears5.value} 年路径。`,
            `The family member on whom the family permission is based is a British citizen, a recognised British connection for the ${es.values.pathwayYears5.value}-year pathway.`,
          ),
          ...(!current.familyPermission &&
            current.role === 'MAIN' && {
              assumptions: [
                L(
                  '未申报家庭许可类别，按已录入的伴侣或子女关系推定许可依据。',
                  'The family permission category was not provided, so its basis is inferred from the recorded partner or child relationship.',
                ),
              ],
            }),
        };
      }
    }
    return {
      status: 'FAIL',
      explanation: L(
        `不属于 British citizen 家属路线或 UK Ancestry，不走这条 ${es.values.pathwayYears5.value} 年路径。`,
        `Not on a British citizen family route or UK Ancestry, so this ${es.values.pathwayYears5.value}-year pathway does not apply.`,
      ),
    };
  },
);

function namesOf(types: string[], L: Lang): string {
  return [...new Set(types)]
    .map(
      (t) =>
        [
          ...publicFundsBenefits.publicFunds,
          ...publicFundsBenefits.notPublicFunds,
        ].find((b) => b.benefitType === t)?.name ?? t,
    )
    .join(L('、', ', '));
}

const isIn = (list: Benefit[]) => (t: string) =>
  list.some((b) => b.benefitType === t);
const isPublicFund = isIn(publicFundsBenefits.publicFunds);
const isIgnoredBenefit = isIn(publicFundsBenefits.notPublicFunds);

export const esPublicFunds = defineRule(
  {
    id: 'ES-PUBLIC-FUNDS',
    ruleSetId: RULE_SET,
    title: `申请前 ${es.values.publicFundsLookbackYears.value} 年未使用 public funds`,
    titleEn: `No public funds in the ${es.values.publicFundsLookbackYears.value} years before applying`,
    sources: [
      { srcId: 'SRC-001', locator: 'p18, Public Funds' },
      { srcId: 'SRC-001', locator: 'p19, Individual D' },
      { srcId: 'SRC-006', locator: '#benefits-open-to-new-claims' },
      {
        srcId: 'SRC-006',
        locator: '#contributory-benefits-and-statutory-payments',
      },
    ],
    pendingDetails: ['PD-013', 'PD-014', 'PD-031', 'PD-047', 'PD-066'],
  },
  ({ timeline, simulationDate, locale, principal }) => {
    const L = textFor({ locale });
    const years = es.values.publicFundsLookbackYears.value;
    const protection = esProtectionRouteOn(timeline, simulationDate);
    if (protection === 'SAFE_AND_LEGAL') {
      return {
        status: 'PASS',
        explanation: L(
          `经 designated Safe and Legal Routes 入境的难民豁免"定居前 ${years} 年未使用 public funds"的要求（p37、p47）。`,
          `Refugees admitted through designated Safe and Legal Routes are exempt from the requirement not to have used public funds in the ${years} years before settlement (p37, p47).`,
        ),
        sources: [
          { srcId: 'SRC-001', locator: 'p37' },
          { srcId: 'SRC-001', locator: 'p47' },
        ],
      };
    }
    if (protection === 'CORE_PROTECTION') {
      return {
        status: 'PASS',
        explanation: L(
          `Core Protection 的 ${es.values.protectionPathwayYearsCore.value} 年路径豁免申请前 ${years} 年未使用 public funds 的要求（p39）。`,
          `The ${es.values.protectionPathwayYearsCore.value}-year Core Protection pathway is exempt from the requirement to have avoided public funds for the ${years} years before applying (p39).`,
        ),
        sources: [
          { srcId: 'SRC-001', locator: 'p39' },
          { srcId: 'SRC-001', locator: 'p47' },
        ],
      };
    }
    const pws = protection === 'PROTECTION_WORK_AND_STUDY';
    const startOfWindow = (date: IsoDate) => addYears(date, -years);
    const from = startOfWindow(simulationDate);
    const overlapsWindow = (b: BenefitEpisode) =>
      b.from <= simulationDate && (b.to ?? simulationDate) >= from;
    const inWindow = timeline.benefits.filter(overlapsWindow);
    const used = inWindow.filter((b) => isPublicFund(b.benefitType));
    const unlisted = inWindow.filter(
      (b) => !isPublicFund(b.benefitType) && !isIgnoredBenefit(b.benefitType),
    );
    const ignored = inWindow.filter((b) => isIgnoredBenefit(b.benefitType));
    const assumptions =
      inWindow.length > 0
        ? [
            ...(pws
              ? [
                  L(
                    '难民哪些福利可不计入、对最弱势者的保障措施，将在实施前公布；目前先按现行 public funds 定义判断（PD-031）。',
                    'Which benefits may be disregarded for refugees, and the safeguards for the most vulnerable, are to be set out before implementation; the current public funds definition is used for now (PD-031).',
                  ),
                ]
              : []),
            L(
              'specified public funds 先按现行 public funds 定义（SRC-006）判断；政府将另定纳入范围与弱势群体的保障或豁免。政府对内政委员会报告 Recommendation 12 的回应（HC 801）说，获准使用 public funds 的情形（如为防止赤贫或保护儿童福利）可能适用豁免与保障，条件未公布，问卷不问是否获准（PD-013）。',
              'Specified public funds are judged by the current public funds definition (SRC-006) for now; the government will set the scope, and protections or exemptions for vulnerable groups, separately. The government response to Recommendation 12 of the Home Affairs Committee report (HC 801) says exemptions and safeguards may apply where access to public funds was permitted, such as to prevent destitution or protect a child’s welfare; the conditions have not been published, and the questionnaire does not ask whether access was permitted (PD-013).',
            ),
          ]
        : [];
    const ignoredNote =
      ignored.length > 0
        ? L(
            `${namesOf(
              ignored.map((b) => b.benefitType),
              L,
            )} 属缴费型福利或法定支付，不算 public funds。`,
            ` Contributory benefits or statutory payments, not public funds: ${namesOf(
              ignored.map((b) => b.benefitType),
              L,
            )}.`,
          )
        : '';
    // The PD-013 assumption cites Recommendation 12 (SRC-813).
    const withRec12 = (sources: SourceRef[]) =>
      inWindow.length > 0 ? [...sources, RESPONSE_REC_12] : sources;
    if (used.length > 0) {
      const names = namesOf(
        used.map((b) => b.benefitType),
        L,
      );
      if (timeline.earningsExemptHealth) {
        return {
          status: 'UNKNOWN',
          explanation: L(
            `回看期内领过 ${names}。已申报影响最低收入的身心状况，是否适用 public funds 的弱势群体豁免尚待公布（PD-013）。`,
            `Received ${names} in the lookback period. A health condition affecting minimum earnings has been declared, and the public funds exemption criteria for vulnerable groups are still to be published (PD-013).`,
          ),
          sources: withRec12([
            { srcId: 'SRC-001', locator: 'p18, Public Funds' },
            { srcId: 'SRC-041', locator: 'p4, questions 8–9' },
          ]),
          pendingDetails: pws ? ['PD-013', 'PD-031'] : ['PD-013'],
          assumptions,
        };
      }
      const ongoing = used.some((b) => !b.to);
      const lastUse = used
        .map((b) => b.to ?? simulationDate)
        .sort()
        .at(-1)!;
      const clears = publicFundsClearDate(lastUse, years);
      const fallback = es.values.pathwayYears20.value;
      return {
        status: 'FAIL',
        explanation:
          L(
            `${from} 以来领取过 ${names}，属 public funds。${pws ? `Protection Work and Study 的 ${es.values.protectionPathwayYearsWorkAndStudy.value} 年路径要求申请前 ${years} 年未使用 public funds，否则只能走 ${fallback} 年路径（p39）。` : `短于 ${fallback} 年的路径要求申请前 ${years} 年未使用 specified public funds。`}`,
            `Public funds received since ${from}: ${names}. ${pws ? `The ${es.values.protectionPathwayYearsWorkAndStudy.value}-year Protection Work and Study pathway requires no use of public funds in the ${years} years before applying; otherwise only the ${fallback}-year pathway is available (p39).` : `Pathways shorter than ${fallback} years require no use of specified public funds in the ${years} years before applying.`}`,
          ) +
          (ongoing
            ? ''
            : L(
                `若此后不再使用，自 ${clears} 起回看期内不再有 public funds，可按较短路径重新评估。`,
                ` If they are not used again, the lookback contains no public funds from ${clears}, and the shorter pathways can be reassessed.`,
              )) +
          ignoredNote,
        sources: withRec12(
          pws
            ? [
                { srcId: 'SRC-001', locator: 'p39' },
                { srcId: 'SRC-006', locator: '#benefits-open-to-new-claims' },
              ]
            : esPublicFunds.meta.sources,
        ),
        assumptions: [
          ...assumptions,
          ...(pws
            ? [
                L(
                  `${fallback} 年按政府对咨询的回应（CP 1707）第 25、38 页的"转入新路线重新起算"，自 Protection Work and Study 的合格期起点起算，不含此前的 Core Protection 时间（PD-066）。`,
                  `Following the rule on pages 25 and 38 of the government response to the consultation (CP 1707) that the count restarts on moving to a new route, the ${fallback} years count from the start of the qualifying period on Protection Work and Study, without earlier Core Protection time (PD-066).`,
                ),
              ]
            : []),
        ],
      };
    }
    if (unlisted.length > 0) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          `${namesOf(
            unlisted.map((b) => b.benefitType),
            L,
          )} 不在现行 public funds 指引的两张清单中，无法判断是否算 public funds。${ignoredNote}`,
          `Not on either list in the current public funds guidance: ${namesOf(
            unlisted.map((b) => b.benefitType),
            L,
          )}. Whether it counts as public funds cannot be determined.${ignoredNote}`,
        ),
        sources: withRec12(esPublicFunds.meta.sources),
        pendingDetails: ['PD-013'],
        assumptions,
      };
    }
    // Not that of someone they would only later be a dependant of.
    const principalUsed =
      settlesWithPrincipal(timeline, simulationDate) &&
      principal?.timeline.benefits.some(
        (b) => overlapsWindow(b) && isPublicFund(b.benefitType),
      );
    if (principalUsed) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          '本人未领取 public funds，但已录入的主申请人在回看期内领过。原文未说明家庭成员领取是否影响本人的定居（PD-014）。',
          'The recorded principal received public funds in the lookback period. The response does not say whether benefits received by a family member affect this applicant’s settlement (PD-014).',
        ),
        pendingDetails: ['PD-014'],
      };
    }
    const qualifyingRun = continuousRun(
      timeline,
      simulationDate,
      (e) =>
        groupsOf(esRouteOn(timeline, e.validFrom) ?? e.route).some(
          (group) => group !== 'NOT_COUNTING' && group !== 'OUTSIDE_FRAMEWORK',
        ),
      () => false,
    );
    // Individual D (p19) concerns someone who has claimed: with no recorded
    // use at all, the p18 lookback is simply met.
    const everUsed = timeline.benefits.some(
      (b) => b.from <= simulationDate && isPublicFund(b.benefitType),
    );
    if (
      everUsed &&
      (!qualifyingRun.episodes.length ||
        qualifyingRun.episodes[0].validFrom > from)
    ) {
      return {
        status: 'UNKNOWN',
        explanation:
          L(
            `申报记录没有覆盖自 ${from} 起的整个回看期。正文按申请日前 ${years} 年检查福利，案例 D 则要求连续在 qualifying route 上，具体口径尚待明确（PD-047）。`,
            `The recorded qualifying permissions do not cover the entire lookback from ${from}. The main text checks the ${years} years before applying, while Individual D calls for continuous time on a qualifying route. The precise requirement is still open (PD-047).`,
          ) + ignoredNote,
        sources: withRec12(esPublicFunds.meta.sources),
        pendingDetails: ['PD-047'],
        assumptions,
      };
    }
    return {
      status: 'PASS',
      explanation: L(
        `申请前 ${years} 年内未领取 public funds。${ignoredNote}`,
        `No public funds received in the ${years} years before applying.${ignoredNote}`,
      ),
      sources: withRec12(esPublicFunds.meta.sources),
      assumptions,
    };
  },
);

const inAnnexC = (e: ImmigrationEpisode) =>
  annexCOccupations.occupations.some((o) => o.socCode === e.socCode);

export const esPublicService = defineRule(
  {
    id: 'ES-PUBLIC-SERVICE',
    ruleSetId: RULE_SET,
    title: `公共服务职业满 ${es.values.pathwayYears5.value} 年（${es.values.pathwayYears5.value} 年路径）`,
    titleEn: `${es.values.pathwayYears5.value} years in public service occupations (${es.values.pathwayYears5.value}-year pathway)`,
    sources: [
      { srcId: 'SRC-001', locator: 'p16' },
      { srcId: 'SRC-001', locator: 'p46 fn 17' },
      ...annexCOccupations.sources,
    ],
    pendingDetails: ['PD-012'],
  },
  (ctx) => {
    const { timeline, simulationDate } = ctx;
    const L = textFor(ctx);
    const current = episodeOn(timeline, simulationDate);
    const years = es.values.pathwayYears5.value;
    if (!current || !inAnnexC(current)) {
      const completedService =
        current &&
        timeline.episodes.some((episode) => {
          if (!inAnnexC(episode) || episode.validFrom >= current.validFrom)
            return false;
          const beforeSwitch = addDays(current.validFrom, -1);
          const end =
            episode.validTo < beforeSwitch ? episode.validTo : beforeSwitch;
          const since = continuousRun(timeline, end, inAnnexC).episodes[0]
            ?.validFrom;
          return (
            since !== undefined && addYears(since, years) <= addDays(end, 1)
          );
        });
      if (completedService) {
        return {
          status: 'UNKNOWN',
          explanation: L(
            `曾连续从事 Annex C 公共服务职业满 ${years} 年，现已转出。原文未说明离开合格岗位后能否使用这条路径（PD-012）。`,
            `Completed ${years} continuous years in Annex C public service before leaving. The response does not say whether this pathway is available after leaving an eligible job (PD-012).`,
          ),
          pendingDetails: ['PD-012'],
        };
      }
      return {
        status: 'FAIL',
        explanation: L(
          `当前工作不在 Annex C 公共服务职业表中，不走这条 ${es.values.pathwayYears5.value} 年路径。`,
          `The current job is not in the Annex C public service occupations list, so this ${es.values.pathwayYears5.value}-year pathway does not apply.`,
        ),
      };
    }
    const title = annexCOccupations.occupations.find(
      (o) => o.socCode === current.socCode,
    )?.title;
    const since = continuousRun(timeline, simulationDate, inAnnexC).episodes[0]
      .validFrom;
    if (addYears(since, years) <= simulationDate) {
      return {
        status: 'PASS',
        explanation: L(
          `自 ${since} 起连续从事 Annex C 公共服务职业（${title}），已满 ${years} 年。`,
          `In an Annex C public service occupation (${title}) continuously since ${since}: ${years} years completed.`,
        ),
      };
    }
    const residence = esQualifyingResidence(ctx);
    if (residence && since <= residence.start) {
      return {
        status: 'PASS',
        explanation: L(
          `整个合格期（自 ${residence.start} 起）都在 Annex C 公共服务职业（${title}），可走 ${es.values.pathwayYears5.value} 年路径。`,
          `The whole qualifying period (since ${residence.start}) has been in an Annex C public service occupation (${title}): the ${es.values.pathwayYears5.value}-year pathway is available.`,
        ),
      };
    }
    return {
      status: 'UNKNOWN',
      explanation: L(
        `合格期中途才转入 Annex C 公共服务职业（${title}，自 ${since} 起），原文未说明换入合格职业前的年份如何计算。`,
        `Switched into an Annex C public service occupation (${title}, since ${since}) partway through the qualifying period; the response does not say how the years before the switch count.`,
      ),
      pendingDetails: ['PD-012'],
    };
  },
);
