import {
  breachTypeNames,
  currentLaw2026_11 as cl,
  earnedSettlement2026_11 as es,
  settlementEnglishNationalities,
} from '@uk-immigration/policy-data';
import { fullYears } from '../dates';
import { episodeOn } from '../residence';
import { defineRule, nameIn, textFor } from '../rule';
import { nationalityEnglishSource } from './current-law/shared';
import {
  esProtectionRouteOn,
  esRouteOn,
  legacyUkrsArrival,
  monthIn,
  outsideFrameworkRequirementDetails,
  outsideFrameworkRequirementsText,
  ukrsRefugeeOn,
} from './es-residence';
import type { Lang } from '../rule';
import type { CefrLevel } from '@uk-immigration/policy-data';
import type {
  IsoDate,
  PersonTimeline,
  RuleContext,
  RuleResult,
} from '../types';

// Mandatory requirements that apply to every Earned Settlement pathway
// (SRC-001 p8–p9, p46 "All mandatory requirements apply to all settlement
// pathways").

const RULE_SET = 'earned-settlement-2026-11';

// SRC-001 p41 and SRC-037, 39721 Answer ¶2 (PD-004).
export const historicalEventsAssumption = (
  L: Lang,
  event: 'breach' | 'publicFunds',
) =>
  event === 'breach'
    ? L(
        '按决定日规则整体回看，假设实施前的违规也按新规则计入；违规是否追溯仍待确认（SRC-001 p41、SRC-037 答复第 2 段、PD-004）。',
        'The scenario applies the rules as at the decision date and assumes breaches before implementation are counted under the new rules. Retroactive treatment remains unsettled (SRC-001 p41, SRC-037 answer paragraph 2, PD-004).',
      )
    : L(
        '按决定日规则整体回看，假设实施前领取的 public funds 也纳入回看期；是否追溯仍待确认（SRC-001 p41、SRC-037 答复第 2 段、PD-004）。',
        'The scenario applies the rules as at the decision date and assumes public funds received before implementation count in the lookback. Retroactive treatment remains unsettled (SRC-001 p41, SRC-037 answer paragraph 2, PD-004).',
      );

export function isAdultOn(timeline: PersonTimeline, date: IsoDate): boolean {
  return fullYears(timeline.dateOfBirth, date) >= es.values.adultAge.value;
}

/** Under 18 or 65 and over: exempt from earnings, English and Life in the UK. */
export function ageExemptOn(timeline: PersonTimeline, date: IsoDate): boolean {
  const age = fullYears(timeline.dateOfBirth, date);
  return age < es.values.adultAge.value || age >= es.values.exemptionAge.value;
}

export const childDependantAssumption = (L: Lang) =>
  L(
    '当前以父母的 dependant 身份持证，即视为"保留 child-dependant 身份"（retain child-dependant status）；原文未说明认定标准（PD-059）。',
    'Current permission as a parent’s dependant is treated as retaining child-dependant status; the response does not say how this is determined (PD-059).',
  );

/** Current permission is as the principal's child (SRC-001 p29–p30). */
export function childDependantOn(
  timeline: PersonTimeline,
  date: IsoDate,
): boolean {
  const episode = episodeOn(timeline, date);
  return episode?.role === 'DEPENDANT' && episode.dependantOf === 'PARENT';
}

export const CEFR_ORDER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

export function meetsCefr(level: CefrLevel, required: string): boolean {
  const order: readonly string[] = CEFR_ORDER;
  return order.indexOf(level) >= order.indexOf(required);
}

/**
 * Nationals of these countries meet the English requirement, whatever its
 * level (SRC-014 EL 4.1, SRC-025 KoLL 2.2(a)(i)).
 */
export const nationalityMeetsEnglish = ({ nationality }: PersonTimeline) =>
  settlementEnglishNationalities.includes(nationality);

export const nationalityProofAssumption = (L: Lang) =>
  L(
    '假设可提交有效的护照、旅行证件或规则接受的其他国籍证明。',
    'Assumes a valid passport, travel document or other proof of nationality accepted under the rules can be provided.',
  );

export const esHighestTalent = defineRule(
  {
    id: 'ES-HIGHEST-TALENT',
    ruleSetId: RULE_SET,
    title: 'Highest Talent Group 资格',
    titleEn: 'Highest Talent Group eligibility',
    sources: [
      { srcId: 'SRC-001', locator: 'p23 note 10; p46 Table 1 note 16' },
    ],
    pendingDetails: ['PD-011'],
  },
  (ctx) => ({
    status: 'UNKNOWN',
    explanation: textFor(ctx)(
      `Table 1 将 Highest Talent Group 列为 ${es.values.pathwayYears3.value} 年路径的独立入口。资格标准仍待 MAC 报告审查，持 high talent permission 本身不足以确认资格。`,
      `Table 1 lists the Highest Talent Group as a separate route to the ${es.values.pathwayYears3.value}-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility.`,
    ),
    pendingDetails: ['PD-011'],
  }),
);

/**
 * How the new criminality requirement will apply to Hong Kong BN(O)
 * settlement. The answers cover this route only (SRC-864); its start date and
 * offences committed under 18 are open (PD-729).
 */
export const bnoCriminalityText = (L: Lang, cited = true) =>
  L(
    `新的犯罪记录要求以后也适用于 BN(O) 定居，生效日期还没有公布：犯罪时已满 ${es.values.adultAge.value} 岁、在英国被定罪的会被拒，监禁与非监禁刑、社区令、有条件警告、有条件或无条件释放和罚款都算，获签时已经披露过的也一样；普通警告（simple caution）不算。在境外被定罪的仍按现行规则审理，与 2019 年香港民主抗议有关的定罪推定不妨碍定居${cited ? '（SRC-864）' : ''}。`,
    `The new criminality requirement will also apply to BN(O) settlement, from a date that has not been given. A conviction in the UK for an offence committed at ${es.values.adultAge.value} or over will lead to refusal, whether it brought a custodial or non-custodial sentence, a community order, a conditional caution, an absolute or conditional discharge or a fine, and even if it was disclosed when the visa was granted; simple cautions do not count. Convictions overseas are still considered under the current rules, with a presumption that those connected to the 2019 Hong Kong pro-democracy protests do not prevent settlement${cited ? ' (SRC-864)' : ''}.`,
  );

export const esCriminality = defineRule(
  {
    id: 'ES-CRIMINALITY',
    ruleSetId: RULE_SET,
    title: '无犯罪记录',
    titleEn: 'No criminal record',
    sources: [{ srcId: 'SRC-001', locator: 'p12' }],
    pendingDetails: ['PD-017', 'PD-027', 'PD-028', 'PD-729'],
  },
  (ctx) => {
    const { timeline, simulationDate } = ctx;
    const L = textFor(ctx);
    const route = esRouteOn(timeline, simulationDate);
    const detail = outsideFrameworkRequirementDetails(route);
    if (detail) {
      return {
        status: 'UNKNOWN',
        explanation: outsideFrameworkRequirementsText(route, L),
        sources: [
          { srcId: 'SRC-001', locator: 'p12, No criminality requirement' },
          {
            srcId: 'SRC-001',
            locator: 'p25–p26, Which routes are outside the framework',
          },
          ...(detail === 'PD-051'
            ? [{ srcId: 'SRC-001', locator: 'p34, Bereaved partners' }]
            : []),
        ],
        pendingDetails: [detail === 'PD-051' ? 'PD-027' : detail],
      };
    }
    const events = timeline.criminalRecord;
    if (route === 'HONG_KONG_BNO') {
      const sources = [
        { srcId: 'SRC-864', locator: '41729, Answer ¶1–2' },
        { srcId: 'SRC-864', locator: '42557, Answer ¶1–3' },
        { srcId: 'SRC-863', locator: '50506, Answer ¶2' },
      ];
      if (events.length === 0) {
        return {
          status: 'PASS',
          explanation:
            L('未申报犯罪记录。', 'No criminal record declared. ') +
            bnoCriminalityText(L),
          sources,
        };
      }
      const adult = events.some((e) => isAdultOn(timeline, e.date));
      return {
        status: 'UNKNOWN',
        explanation: adult
          ? L(
              `申报了成年后的犯罪记录。${bnoCriminalityText(L)}申报没有说明在哪里被定罪、受了什么处罚，需由受监管顾问判断（PD-729）。`,
              `An adult criminal record was declared. ${bnoCriminalityText(L)} The declaration does not say where the conviction was or what it brought, so this needs a regulated adviser’s assessment (PD-729).`,
            )
          : L(
              `申报的犯罪记录都发生在 ${es.values.adultAge.value} 岁以前。${bnoCriminalityText(L)}更早犯的罪怎么算，答复没有说，需由受监管顾问判断（PD-729）。`,
              `Every declared criminal record is from before age ${es.values.adultAge.value}. ${bnoCriminalityText(L)} The answers do not say how earlier offences are treated, so this needs a regulated adviser’s assessment (PD-729).`,
            ),
        sources,
        pendingDetails: ['PD-729'],
      };
    }
    if (events.length === 0) {
      return {
        status: 'PASS',
        explanation: L('未申报犯罪记录。', 'No criminal record declared.'),
      };
    }
    if (events.some((e) => isAdultOn(timeline, e.date))) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          '申报了成年后的犯罪记录。记录发生的司法辖区及海外定罪对应的行为在英国是否构成犯罪尚不明确，需由受监管顾问判断。',
          'An adult criminal record was declared. The jurisdiction and whether the conduct behind any overseas conviction is an offence in the UK are unknown and need a regulated adviser’s assessment.',
        ),
        pendingDetails: ['PD-017'],
      };
    }
    return {
      status: 'UNKNOWN',
      explanation: L(
        `申报的犯罪记录都发生在 ${es.values.adultAge.value} 岁以前。原文对未成年时的犯罪保留酌情拒绝的空间，需由受监管顾问判断。`,
        `Every declared criminal record is from before age ${es.values.adultAge.value}. The response leaves room for discretionary refusal for offences committed as a minor; this needs a regulated adviser’s assessment.`,
      ),
      pendingDetails: ['PD-017'],
    };
  },
);

export const esDebt = defineRule(
  {
    id: 'ES-DEBT',
    ruleSetId: RULE_SET,
    title: '无未清偿的政府债务',
    titleEn: 'No outstanding government debt',
    sources: [
      { srcId: 'SRC-001', locator: 'p12' },
      { srcId: 'SRC-001', locator: 'p29' },
    ],
    pendingDetails: ['PD-018'],
  },
  ({ timeline, simulationDate, locale }) => {
    const L = textFor({ locale });
    if (
      childDependantOn(timeline, simulationDate) &&
      !isAdultOn(timeline, simulationDate)
    ) {
      return {
        status: 'PASS',
        explanation: L(
          `申请日未满 ${es.values.adultAge.value} 岁的 child dependant 豁免政府债务要求。`,
          `A child dependant under ${es.values.adultAge.value} on the date of application is exempt from the government debt requirement.`,
        ),
        sources: [{ srcId: 'SRC-001', locator: 'p29' }],
      };
    }
    if (!timeline.governmentDebt) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          '未填写是否有欠政府的债务（NHS 债务、税款与 National Insurance 欠款、欠 Home Office 的诉讼费用等）。',
          'Government debt not provided (NHS debt, unpaid tax and National Insurance, litigation costs owed to the Home Office and similar).',
        ),
      };
    }
    if (timeline.governmentDebt.outstanding) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          '申报有未清偿的政府债务。申报未区分债务类别或还款计划。列明的未清偿债务会影响定居，其他债务及非 asylum support 债务按计划偿还时的处理仍待确认。须偿还的 asylum support 有单独的还款规定。',
          'Outstanding government debt was declared. The declaration does not distinguish debt types or repayment plans. Listed unpaid debts affect settlement, and treatment of other debts or repayment plans for debt other than asylum support remains unsettled. Repayable asylum support has separate repayment rules.',
        ),
        sources: [
          {
            srcId: 'SRC-001',
            locator: 'p12 and note 4, No government debt requirement',
          },
          { srcId: 'SRC-001', locator: 'p8 note 1; p39, No debt' },
        ],
        pendingDetails: ['PD-018'],
      };
    }
    return {
      status: 'PASS',
      explanation: L(
        '申报无未清偿的政府债务。',
        'No outstanding government debt declared.',
      ),
      assumptions: [
        L(
          '"无政府债务"按用户申报判断；正在按还款计划偿还的非 asylum support 债务是否满足要求，原文未说明（PD-018）。',
          '“No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).',
        ),
      ],
    };
  },
);

/**
 * English met by nationality. The announced B2 does not mention it; HC 1691
 * raised the level and left it as it was (SRC-007 p43, APP EL1–EL3), so it is
 * taken to continue (PD-732).
 */
function englishByNationality(ctx: RuleContext, bno: boolean) {
  const L = textFor(ctx);
  const { nationality } = ctx.timeline;
  const b2 = es.values.settlementEnglishLevel.value;
  const fromMonth = es.values.hongKongBnoEnglishB2FromMonth.value;
  const rules = [
    ...(bno ? [{ srcId: 'SRC-020', locator: 'HK 60.2' }] : []),
    nationalityEnglishSource(ctx),
  ];
  const basis = rules.map(({ locator }) => locator).join(L('、', ', '));
  // Hong Kong BN(O) stays under the current requirement until that month.
  const announced = !bno
    ? {
        source: { srcId: 'SRC-001', locator: 'p21' },
        text: L(
          'Earned Settlement 只写了定居英语的等级、现有豁免保留（SRC-001 p21）',
          'Earned Settlement sets the level and keeps the existing exemptions (SRC-001 p21)',
        ),
      }
    : ctx.simulationDate >= fromMonth
      ? {
          source: { srcId: 'SRC-862', locator: '50352, Answer ¶1–3' },
          text: L(
            `内政部预计 ${monthIn(L, fromMonth)}起 BN(O) 定居要 ${b2}、现有豁免保留（SRC-862）`,
            `The Home Office expects BN(O) settlement to need ${b2} from ${monthIn(L, fromMonth)} and keeps the existing exemptions (SRC-862)`,
          ),
        }
      : undefined;
  return {
    status: 'PASS' as const,
    explanation: L(
      `申报的国籍 ${nationality} 可满足英语要求，不用另外证明等级（${basis}）。`,
      `The declared nationality ${nationality} satisfies the English requirement, so no level has to be proved (${basis}).`,
    ),
    sources: [...rules, ...(announced ? [announced.source] : [])],
    assumptions: [
      nationalityProofAssumption(L),
      ...(announced
        ? [
            L(
              `现行规则按国籍认可英语，不分等级（${basis}）。${announced.text}，没有提到按国籍认可；这里按它继续适用处理（PD-732）。`,
              `The current rules accept nationality as meeting the English requirement, whatever the level (${basis}). ${announced.text}, without mentioning nationality; it is taken to continue (PD-732).`,
            ),
          ]
        : []),
    ],
  };
}

/**
 * Hong Kong BN(O) keeps B1 until the month from which the Home Office expects
 * B2. Which day of that month is not known, so B1 alone is open in it (PD-728).
 */
function bnoEnglish(level: CefrLevel | undefined, date: IsoDate, L: Lang) {
  const b1 = cl.values.hongKongBnoSettlementEnglish.value;
  const b2 = es.values.settlementEnglishLevel.value;
  const fromMonth = es.values.hongKongBnoEnglishB2FromMonth.value;
  const month = date.slice(0, fromMonth.length);
  const required = month < fromMonth ? b1 : b2;
  const from = monthIn(L, fromMonth);
  const change = monthIn(L, es.values.hongKongBnoEnglishRulesChangeMonth.value);
  const expected = L(
    `内政部预计 ${change}修改规则，${from}起递交的 BN(O) 定居申请要 ${b2}，在那之前仍是 ${b1}（SRC-862）。`,
    ` The Home Office expects to change the rules in ${change}, so that BN(O) settlement applications from ${from} need ${b2}; until then ${b1} applies (SRC-862).`,
  );
  const sources = [
    { srcId: 'SRC-862', locator: '52172, Answer ¶1–2' },
    { srcId: 'SRC-862', locator: '50352, Answer ¶1–3' },
    { srcId: 'SRC-863', locator: '50506, Answer ¶2' },
    { srcId: 'SRC-020', locator: 'HK 60.1' },
  ];
  if (!level) {
    return {
      status: 'UNKNOWN' as const,
      explanation:
        (month === fromMonth
          ? L(
              `未填写英语水平；没有说是当月的哪一天，${date} 递交 BN(O) 定居要 ${b1} 还是 ${b2} 还不能确定（PD-728）。`,
              `English level not provided; the day in that month has not been given, so whether an application for BN(O) settlement on ${date} needs ${b1} or ${b2} cannot be settled yet (PD-728).`,
            )
          : L(
              `未填写英语水平；${date} 递交 BN(O) 定居要 CEFR ${required}。`,
              `English level not provided; an application for BN(O) settlement on ${date} needs CEFR ${required}.`,
            )) + expected,
      sources,
    };
  }
  if (month === fromMonth) {
    const enough = meetsCefr(level, b2);
    const open = meetsCefr(level, b1) !== enough;
    const status: RuleResult['status'] = open
      ? 'UNKNOWN'
      : enough
        ? 'PASS'
        : 'FAIL';
    return {
      status,
      explanation: [
        L(`英语 ${level}。`, `English at ${level}.`),
        expected,
        open
          ? L(
              `没有说是当月的哪一天，所以 ${date} 递交时 ${b1} 够不够还不能确定（PD-728）。`,
              ` The day in that month has not been given, so whether ${b1} is enough on ${date} cannot be settled yet (PD-728).`,
            )
          : L(
              `没有说是当月的哪一天；${date} 递交不管要 ${b1} 还是 ${b2}，${level} 都${enough ? '够' : '不够'}。`,
              ` The day in that month has not been given; whether an application on ${date} needs ${b1} or ${b2}, ${level} is ${enough ? 'enough' : 'not enough'}.`,
            ),
      ].join(''),
      sources,
      ...(open && { pendingDetails: ['PD-728'] }),
    };
  }
  return meetsCefr(level, required)
    ? {
        status: 'PASS' as const,
        explanation:
          L(
            `英语 ${level}，达到 ${date} 递交 BN(O) 定居时的 ${required}。`,
            `English at ${level}, which meets the ${required} for an application for BN(O) settlement on ${date}.`,
          ) + expected,
        sources,
      }
    : {
        status: 'FAIL' as const,
        explanation:
          L(
            `英语 ${level}，低于 ${date} 递交 BN(O) 定居时的 ${required}。`,
            `English at ${level}, below the ${required} for an application for BN(O) settlement on ${date}.`,
          ) + expected,
        sources,
      };
}

export const esEnglishB2 = defineRule(
  {
    id: 'ES-ENGLISH-B2',
    ruleSetId: RULE_SET,
    title: `定居英语要求（${es.values.settlementEnglishLevel.value}；UKRS 难民 ${es.values.ukrsEnglishLevel.value}）`,
    titleEn: `English for settlement (${es.values.settlementEnglishLevel.value}; ${es.values.ukrsEnglishLevel.value} for UK Resettlement Scheme refugees)`,
    sources: [{ srcId: 'SRC-001', locator: 'p21' }],
    pendingDetails: [
      'PD-019',
      'PD-027',
      'PD-028',
      'PD-045',
      'PD-051',
      'PD-728',
      'PD-732',
    ],
  },
  (ctx) => {
    const { timeline, simulationDate } = ctx;
    const L = textFor(ctx);
    const ukrs = ukrsRefugeeOn(timeline, simulationDate);
    const required = ukrs
      ? es.values.ukrsEnglishLevel.value
      : es.values.settlementEnglishLevel.value;
    // UK Resettlement Scheme refugees need A2 (p21 note 7, p37, p39, p47).
    const ukrsSources = ukrs
      ? {
          sources: [
            { srcId: 'SRC-001', locator: 'p21' },
            { srcId: 'SRC-001', locator: 'p37' },
            { srcId: 'SRC-001', locator: 'p39' },
            { srcId: 'SRC-001', locator: 'p47' },
          ],
        }
      : {};
    const ukrsNote = ukrs
      ? L(
          `经 UK Resettlement Scheme 入境的难民只需 ${required}（p37、p39）。`,
          ` Refugees admitted through the UK Resettlement Scheme need ${required} only (p37, p39).`,
        )
      : '';
    if (ageExemptOn(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          `申请日未满 ${es.values.adultAge.value} 岁或已满 ${es.values.exemptionAge.value} 岁，豁免英语要求。`,
          `Under ${es.values.adultAge.value} or aged ${es.values.exemptionAge.value} or over on the date of application: exempt from the English requirement.`,
        ),
      };
    }
    const { english } = timeline;
    const exempt = english && 'exempt' in english;
    const arrival = legacyUkrsArrival(timeline, simulationDate);
    if (arrival && !exempt) {
      const b2 = es.values.settlementEnglishLevel.value;
      const sources = [
        { srcId: 'SRC-001', locator: 'p25' },
        { srcId: 'SRC-001', locator: 'p26' },
        { srcId: 'SRC-001', locator: 'p37' },
        { srcId: 'SRC-001', locator: 'p39' },
      ];
      // Only which of the two levels applies is open (PD-045).
      if (english && meetsCefr(english.cefrLevel, b2)) {
        const a2 = es.values.ukrsEnglishLevel.value;
        return {
          status: 'PASS',
          explanation: L(
            `${arrival} 经 UK Resettlement Scheme 抵达，属 Legacy Safe and Legal Routes。要达到 ${b2} 还是 ${a2}，原文前后不一；英语 ${english.cefrLevel}，两种都够。`,
            `Arrived through the UK Resettlement Scheme on ${arrival}, so on the Legacy Safe and Legal Routes. The response is inconsistent on whether ${b2} or ${a2} is needed; English at ${english.cefrLevel} is enough for both.`,
          ),
          sources,
        };
      }
      if (nationalityMeetsEnglish(timeline))
        return englishByNationality(ctx, false);
      return {
        status: 'UNKNOWN',
        explanation: L(
          `${arrival} 经 UK Resettlement Scheme 抵达，属 Legacy Safe and Legal Routes。框架外群体一般须达 ${es.values.settlementEnglishLevel.value}，第 7 章又说 UK Resettlement Scheme 难民只需 ${es.values.ukrsEnglishLevel.value}，原文不一致。`,
          `Arrived through the UK Resettlement Scheme on ${arrival}, so on the Legacy Safe and Legal Routes. Groups outside the framework generally need ${es.values.settlementEnglishLevel.value}, while Chapter 7 says UK Resettlement Scheme refugees need ${es.values.ukrsEnglishLevel.value} only; the response is inconsistent.`,
        ),
        sources,
        pendingDetails: ['PD-045'],
      };
    }
    const route = esRouteOn(timeline, simulationDate);
    const detail = outsideFrameworkRequirementDetails(route);
    if (
      !detail &&
      nationalityMeetsEnglish(timeline) &&
      !(exempt || (english && meetsCefr(english.cefrLevel, required)))
    )
      return englishByNationality(ctx, route === 'HONG_KONG_BNO');
    if (route === 'HONG_KONG_BNO' && !exempt)
      return bnoEnglish(english?.cefrLevel, simulationDate, L);
    const schemeMissing =
      route === 'SAFE_AND_LEGAL' &&
      !episodeOn(timeline, simulationDate)?.resettlementScheme;
    if (detail && !exempt) {
      return {
        status: 'UNKNOWN',
        explanation: outsideFrameworkRequirementsText(route, L),
        sources: [
          {
            srcId: 'SRC-001',
            locator: 'p25–p26, Which routes are outside the framework',
          },
          ...(detail === 'PD-051'
            ? [{ srcId: 'SRC-001', locator: 'p34, Bereaved partners' }]
            : []),
        ],
        pendingDetails: [detail],
      };
    }
    if (!english) {
      return {
        status: 'UNKNOWN',
        explanation: schemeMissing
          ? L(
              '请补充英语水平和安置计划。经 UK Resettlement Scheme 入境适用较低的英语等级。',
              'Provide the English level and resettlement scheme. The UK Resettlement Scheme uses a lower English standard.',
            )
          : L(
              `未填写英语水平。Earned Settlement 要求 CEFR ${required}（现有豁免保留）。${ukrsNote}`,
              `English level not provided. Earned Settlement requires CEFR ${required} (existing exemptions are retained).${ukrsNote}`,
            ),
        ...(schemeMissing
          ? {
              sources: [{ srcId: 'SRC-001', locator: 'p39, English language' }],
            }
          : ukrsSources),
      };
    }
    if ('exempt' in english) {
      return {
        status: 'PASS',
        explanation: L(
          '申报因身心状况豁免英语要求。',
          'Exempt from the English requirement because of a physical or mental condition, as declared.',
        ),
        assumptions: [
          L(
            '身心状况豁免按用户申报，未核实认定标准。',
            'The physical or mental condition exemption is taken as declared; the criteria are not checked.',
          ),
        ],
      };
    }
    if (
      schemeMissing &&
      meetsCefr(english.cefrLevel, es.values.ukrsEnglishLevel.value) &&
      !meetsCefr(english.cefrLevel, required)
    ) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          `英语 ${english.cefrLevel} 达到英国安置计划（UKRS）的 ${es.values.ukrsEnglishLevel.value} 要求，其他指定 Safe and Legal 路线要求 ${required}。请补充安置计划。`,
          `English at ${english.cefrLevel} meets the ${es.values.ukrsEnglishLevel.value} standard for the UK Resettlement Scheme, but other designated Safe and Legal routes require ${required}. Provide the resettlement scheme to assess this requirement.`,
        ),
        sources: [{ srcId: 'SRC-001', locator: 'p39, English language' }],
      };
    }
    return meetsCefr(english.cefrLevel, required)
      ? {
          status: 'PASS',
          explanation: L(
            `英语 ${english.cefrLevel}，达到 ${required}。${ukrsNote}`,
            `English at ${english.cefrLevel}, which meets ${required}.${ukrsNote}`,
          ),
          ...ukrsSources,
        }
      : {
          status: 'FAIL',
          explanation: L(
            `英语 ${english.cefrLevel}，低于 Earned Settlement 要求的 ${required}。这是强制要求，不能用收入或其他贡献抵消。${ukrsNote}`,
            `English at ${english.cefrLevel}, below the ${required} required by Earned Settlement. This is a mandatory requirement and cannot be offset by earnings or other contributions.${ukrsNote}`,
          ),
          ...ukrsSources,
        };
  },
);

export const esKol = defineRule(
  {
    id: 'ES-KOL',
    ruleSetId: RULE_SET,
    title: '通过 Life in the UK 考试',
    titleEn: 'Pass the Life in the UK test',
    sources: [{ srcId: 'SRC-001', locator: 'p21' }],
    pendingDetails: ['PD-020', 'PD-021'],
  },
  ({ timeline, simulationDate, locale }) => {
    const L = textFor({ locale });
    if (ageExemptOn(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          `申请日未满 ${es.values.adultAge.value} 岁或已满 ${es.values.exemptionAge.value} 岁，豁免 Life in the UK 考试。`,
          `Under ${es.values.adultAge.value} or aged ${es.values.exemptionAge.value} or over on the date of application: exempt from the Life in the UK test.`,
        ),
      };
    }
    if (ukrsRefugeeOn(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          '经 UK Resettlement Scheme 入境的难民在出现适合 A2 水平的考试版本前，暂免 Life in the UK 考试（p21 注 8、p39）。',
          'Refugees admitted through the UK Resettlement Scheme are exempt from the Life in the UK test until a version suitable for A2 English is available (p21 note 8, p39).',
        ),
        sources: [
          { srcId: 'SRC-001', locator: 'p21' },
          { srcId: 'SRC-001', locator: 'p39' },
        ],
        assumptions: [
          L(
            'A2 版 Life in the UK 考试推出后，这一豁免可能改变；推出时间未公布（PD-021）。',
            'This exemption may change once an A2 version of the Life in the UK test is available; no date has been given (PD-021).',
          ),
        ],
      };
    }
    const kol = timeline.lifeInTheUk;
    if (!kol) {
      if (
        esRouteOn(timeline, simulationDate) === 'SAFE_AND_LEGAL' &&
        !episodeOn(timeline, simulationDate)?.resettlementScheme
      ) {
        return {
          status: 'UNKNOWN',
          explanation: L(
            '请补充安置计划或是否已通过 Life in the UK 考试。经 UK Resettlement Scheme 入境的难民在适用的考试版本推出前暂免考试。',
            'Provide the resettlement scheme or whether the Life in the UK test has been passed. Refugees admitted through the UK Resettlement Scheme are exempt until a suitable version is available.',
          ),
          sources: [
            { srcId: 'SRC-001', locator: 'p21 note 8; p39, English language' },
          ],
        };
      }
      return {
        status: 'UNKNOWN',
        explanation: L(
          '未填写是否已通过 Life in the UK 考试。',
          'You haven’t indicated whether you passed the Life in the UK test.',
        ),
      };
    }
    return 'exempt' in kol
      ? {
          status: 'PASS',
          explanation: L(
            '申报因身心状况豁免 Life in the UK 考试。',
            'Exempt from the Life in the UK test because of a physical or mental condition, as declared.',
          ),
          assumptions: [
            L(
              '身心状况豁免按用户申报，未核实认定标准。',
              'The physical or mental condition exemption is taken as declared; the criteria are not checked.',
            ),
          ],
        }
      : {
          status: 'PASS',
          explanation: L(
            '已通过 Life in the UK 考试。',
            'Passed the Life in the UK test.',
          ),
        };
  },
);

/** Adult illegal entry, which short-circuits (PD-044). */
export function adultIllegalEntry(timeline: PersonTimeline): boolean {
  return timeline.immigrationBreaches.some(
    (b) => b.type === 'ILLEGAL_ENTRY' && isAdultOn(timeline, b.date),
  );
}

export const esBreach = defineRule(
  {
    id: 'ES-BREACH',
    ruleSetId: RULE_SET,
    title: '成年后无 qualifying immigration breach',
    titleEn: 'No qualifying immigration breach as an adult',
    sources: [{ srcId: 'SRC-001', locator: 'p13' }],
    pendingDetails: ['PD-004', 'PD-015', 'PD-016', 'PD-044', 'PD-065'],
  },
  ({ timeline, simulationDate, locale }) => {
    const L = textFor({ locale });
    // On a protection route illegal entry adds 10 years instead
    // (ES-PROTECTION-PATHWAY, Table 2 p48), so it is not a breach here.
    const protection = esProtectionRouteOn(timeline, simulationDate);
    const adult = timeline.immigrationBreaches.filter(
      (b) =>
        isAdultOn(timeline, b.date) &&
        !(protection && b.type === 'ILLEGAL_ENTRY'),
    );
    const minorNote = timeline.immigrationBreaches.some(
      (b) => !isAdultOn(timeline, b.date),
    )
      ? L(
          `未满 ${es.values.adultAge.value} 岁时的违规不计入（p13）。`,
          ` Breaches before age ${es.values.adultAge.value} do not count (p13).`,
        )
      : '';
    const illegalNote =
      protection && adultIllegalEntry(timeline)
        ? L(
            `成年后非法入境在保护类路线上按 Table 2 额外加 ${es.values.illegalEntryAdditionalYears.value} 年，见"难民定居路径与年限"，不在此计入。`,
            ` On a protection route illegal entry as an adult adds ${es.values.illegalEntryAdditionalYears.value} years under Table 2 (see the refugee settlement pathway) and is not counted here.`,
          )
        : '';
    if (adultIllegalEntry(timeline) && !protection) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          `成年后非法入境。第 1 章暗示进入 ${es.values.pathwayYears20.value} 年路径，第 7 章又说无论走哪条路线都额外加 ${es.values.illegalEntryAdditionalYears.value} 年，原文不一致，需由受监管顾问判断。${minorNote}`,
          `Illegal entry as an adult. Chapter 1 implies the ${es.values.pathwayYears20.value}-year pathway, while Chapter 7 says an extra ${es.values.illegalEntryAdditionalYears.value} years is added whatever the route; the response is inconsistent, and this needs a regulated adviser’s assessment.${minorNote}`,
        ),
        pendingDetails: ['PD-044'],
      };
    }
    if (adult.length > 0) {
      const types = [...new Set(adult.map((b) => b.type))].map((t) =>
        nameIn(L, breachTypeNames[t]),
      );
      return {
        status: 'FAIL',
        explanation: L(
          `成年后有 qualifying immigration breach（${types.join('、')}）。按计入实施前违规的假设，不论收入多高都进入 ${es.values.pathwayYears20.value} 年路径。${minorNote}${illegalNote}`,
          `Qualifying immigration breach as an adult (${types.join(', ')}). Assuming pre-implementation breaches count, the ${es.values.pathwayYears20.value}-year pathway applies however high the earnings.${minorNote}${illegalNote}`,
        ),
        assumptions: [
          historicalEventsAssumption(L, 'breach'),
          L(
            `${es.values.pathwayYears20.value} 年按在 qualifying route 上的连续居留计算，违规不设时效（PD-016）。`,
            `The ${es.values.pathwayYears20.value} years count continuous residence on a qualifying route; breaches do not expire (PD-016).`,
          ),
          ...(protection
            ? [
                L(
                  `Table 2 只规定非法入境的后果；其他 qualifying breach 按第 1 章与 Table 1"所有路径适用"进入 ${es.values.pathwayYears20.value} 年路径（叠加非法入境的 ${es.values.illegalEntryAdditionalYears.value} 年），自当前保护类路线的合格期起点起算（PD-065）。`,
                  `Table 2 only sets out the consequence of illegal entry; other qualifying breaches lead to the ${es.values.pathwayYears20.value}-year pathway under Chapter 1 and Table 1 (“apply to all”), plus ${es.values.illegalEntryAdditionalYears.value} years for any illegal entry, counted from the start of the qualifying period on the current protection route (PD-065).`,
                ),
              ]
            : []),
        ],
      };
    }
    return {
      status: 'PASS',
      explanation: L(
        `成年后无 qualifying immigration breach。${minorNote}${illegalNote}`,
        `No qualifying immigration breach as an adult.${minorNote}${illegalNote}`,
      ),
    };
  },
);
