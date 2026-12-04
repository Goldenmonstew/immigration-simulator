import {
  familyMaintenanceSavingsWeeks,
  incomeSupportPeriods,
  incomeSupportPremiumLimits,
  incomeSupportPremiumOverlaps,
  incomeSupportPremiums,
} from '@uk-immigration/policy-data';
import type { IncomeSupportPremium } from '@uk-immigration/policy-data';
import { textFor } from '../../rule';
import type {
  FamilyMaintenanceAnswers,
  RuleContext,
  RuleResult,
} from '../../types';

// SRC-781 and SRC-782, Schedule 3, Income Support Schedule 2
// paragraph 15(5)(b)(i)–(ii): alternative rates for the same couple.
export function conflictingSevereDisabilityPremiums(
  counts: FamilyMaintenanceAnswers['premiumCounts'],
): boolean {
  return (
    (counts?.severeDisabilityLower ?? 0) > 0 &&
    (counts?.severeDisabilityHigher ?? 0) > 0
  );
}

/** Premium counts above the limit for the equivalent household (PD-621). */
export function excessPremiumCounts(
  counts: FamilyMaintenanceAnswers['premiumCounts'],
  dependentChildren: number | undefined,
) {
  return incomeSupportPremiums.flatMap((premium) => {
    const { max, perChild, needsChild, sources } =
      incomeSupportPremiumLimits[premium];
    // A child premium counts per qualifying child; the family premium needs one.
    const childless = needsChild === true && dependentChildren === 0;
    const limit = perChild
      ? dependentChildren === undefined
        ? undefined
        : max * dependentChildren
      : childless
        ? 0
        : max;
    const count = counts?.[premium] ?? 0;
    return limit !== undefined && count > limit
      ? [
          {
            premium,
            count,
            max: limit,
            perChild: perChild === true,
            usesChildren: perChild === true || childless,
            sources,
          },
        ]
      : [];
  });
}

/**
 * Income Support Schedule 2 paras. 5–6: premiums that do not apply in
 * addition to the higher premium they are entered with.
 */
function premiumOverlaps(
  counts: FamilyMaintenanceAnswers['premiumCounts'],
  rates: Record<IncomeSupportPremium, number>,
) {
  const entered = (premium: IncomeSupportPremium) =>
    (counts?.[premium] ?? 0) > 0;
  const { highestOnly, notWithPensioner, unsettledWithPensioner } =
    incomeSupportPremiumOverlaps;
  const competing = highestOnly.filter(entered);
  const kept = competing.reduce<IncomeSupportPremium | undefined>(
    (best, premium) =>
      best !== undefined && rates[best] >= rates[premium] ? best : premium,
    undefined,
  );
  if (kept === undefined) return { dropped: [], unsettled: [] };
  const withPensioner = (premiums: readonly IncomeSupportPremium[]) =>
    kept === 'pensioner' ? premiums.filter(entered) : [];
  return {
    dropped: [
      ...competing.filter((premium) => premium !== kept),
      ...withPensioner(notWithPensioner),
    ].map((premium) => ({ premium, over: kept })),
    unsettled: withPensioner(unsettledWithPensioner),
  };
}

const premiumNames: Record<IncomeSupportPremium, string> = {
  family: 'family premium',
  pensioner: 'pensioner premium',
  disability: 'disability premium',
  enhancedDisability: 'enhanced disability premium',
  severeDisabilityLower: 'severe disability premium (lower rate)',
  severeDisabilityHigher: 'severe disability premium (higher rate)',
  disabledChild: 'disabled child premium',
  enhancedDisabledChild: 'enhanced disability premium for a child',
  carer: 'carer premium',
};

const premiumSources = [
  { srcId: 'SRC-781', locator: 'pp33–34, Sch. 3, para. 15(5)(b)(i)–(ii)' },
  { srcId: 'SRC-782', locator: 'pp33–34, Sch. 3, para. 15(5)(b)(i)–(ii)' },
];

const sources = [
  {
    srcId: 'SRC-024',
    locator: 'E-ILRP.1.3(1A), E-LTRP.3.1(c), 3.3–3.4, 3.7(c), 3.9',
  },
  { srcId: 'SRC-053', locator: '¶11–12B, ¶18–20' },
  { srcId: 'SRC-054', locator: 'pp9–10, 12–19, 22–26' },
];

const money = (pence: number) => `£${(pence / 100).toFixed(2)}`;

/** Appendix FM settlement using the specified-benefit alternative. */
export function familyMaintenance(
  ctx: Pick<RuleContext, 'simulationDate' | 'locale'>,
  benefitBasis: string,
  answers: FamilyMaintenanceAnswers | undefined,
): { result: RuleResult; usedAnswers?: FamilyMaintenanceAnswers } {
  if (answers) return assessDatedFamilyMaintenance(answers, ctx);
  const L = textFor(ctx);
  const result: RuleResult = {
    status: 'UNKNOWN',
    explanation: L(
      `伴侣申报领取指定福利（${benefitBasis}、E-LTRP.3.3(b)）。请为本次模拟递交日填写供养与住宿资料。`,
      `Your partner declares receipt of a specified benefit (${benefitBasis}, E-LTRP.3.3(b)). Provide maintenance and accommodation details for this simulated application date.`,
    ),
    pendingDetails: ['PD-075'],
    sources,
  };
  return { result };
}

function assessDatedFamilyMaintenance(
  answers: FamilyMaintenanceAnswers,
  ctx: Pick<RuleContext, 'locale' | 'simulationDate'>,
): { result: RuleResult; usedAnswers: FamilyMaintenanceAnswers } {
  const L = textFor(ctx);
  const unknown = (explanation: string, details = ['PD-075']): RuleResult => ({
    status: 'UNKNOWN',
    explanation,
    pendingDetails: details,
    sources,
  });
  const {
    applicationDate,
    decisionDate,
    adultCoupleWithOnlyChildDependants,
    dependentChildren,
    premiumCounts,
    premiumsConfirmed,
    weeklyNetIncome,
    cashSavings,
    weeklyHousing,
    weeklyCouncilTax,
    evidence,
    accommodation,
  } = answers;
  const evidenceFailure = L(
    '已确认无法满足指定福利或财务证据要求。',
    'You confirmed that the specified benefit or financial evidence requirement cannot be met.',
  );
  const accommodationFailure = L(
    '已确认住宿不满足要求。',
    'You confirmed that the accommodation requirement is not met.',
  );
  // Keep the answers needed to reproduce the result without disclosing unused
  // amounts or evidence about another application in a shared link.
  const usedAnswers: FamilyMaintenanceAnswers = { applicationDate };
  const finish = (result: RuleResult) => ({ result, usedAnswers });
  if (evidence === false || accommodation === false) {
    const failures = [];
    if (evidence === false) {
      usedAnswers.evidence = false;
      failures.push(evidenceFailure);
    }
    if (accommodation === false) {
      usedAnswers.accommodation = false;
      failures.push(accommodationFailure);
    }
    return finish({ status: 'FAIL', explanation: failures.join(' '), sources });
  }
  usedAnswers.decisionDate = decisionDate;
  if (!decisionDate || decisionDate < ctx.simulationDate) {
    return finish(
      unknown(
        L(
          '请填写本次申请的实际或拟定决定日。Income Support 按决定日费率比较。',
          'Enter the actual or expected decision date for this application. The Income Support comparison uses the rates on that date.',
        ),
      ),
    );
  }

  const period = incomeSupportPeriods.find(
    ({ from, until }) => from <= decisionDate && decisionDate < until,
  );
  if (!period) {
    return finish(
      unknown(
        L(
          `决定日 ${decisionDate} 缺少可确定的 Income Support 费率（PD-620）。`,
          `No confirmed Income Support rate applies in the calculator on the decision date ${decisionDate} (PD-620).`,
        ),
        ['PD-075', 'PD-620'],
      ),
    );
  }
  usedAnswers.adultCoupleWithOnlyChildDependants =
    adultCoupleWithOnlyChildDependants;
  if (
    adultCoupleWithOnlyChildDependants === true &&
    conflictingSevereDisabilityPremiums(premiumCounts)
  ) {
    usedAnswers.premiumCounts = {
      severeDisabilityLower: premiumCounts?.severeDisabilityLower,
      severeDisabilityHigher: premiumCounts?.severeDisabilityHigher,
    };
    return finish({
      ...unknown(
        L(
          '同一伴侣家庭的 severe disability premium 只能用一个档次。请核对适用档次。',
          'Use only one severe disability premium rate for the couple. Check which rate applies.',
        ),
        ['PD-075', 'PD-621'],
      ),
      sources: [...sources, ...premiumSources],
    });
  }
  const excess =
    adultCoupleWithOnlyChildDependants === true
      ? excessPremiumCounts(premiumCounts, dependentChildren)
      : [];
  if (excess.length > 0) {
    // Share only what reproduces this result: the counts above their limit
    // and the number of dependent children when a limit depends on it.
    usedAnswers.premiumCounts = {};
    for (const { premium, count } of excess)
      usedAnswers.premiumCounts[premium] = count;
    if (excess.some(({ usesChildren }) => usesChildren))
      usedAnswers.dependentChildren = dependentChildren;
    const zh = excess
      .map(
        ({ premium, count, max }) =>
          `${premiumNames[premium]} 填了 ${count} 项，最多 ${max} 项`,
      )
      .join('；');
    const en = excess
      .map(
        ({ premium, count, max }) =>
          `${premiumNames[premium]}: ${count} entered, at most ${max}`,
      )
      .join('; ');
    return finish({
      ...unknown(
        L(
          `同等家庭的 premium 项数超过上限（${zh}）。family premium 须有符合条件的受抚养子女，只计一次；carer premium 按申请人和伴侣中符合条件者各计一项；子女 premium 按每名符合条件的受抚养子女计一项；其他 premium 只计一次。请核对项数后再比较供养金额（PD-621）。`,
          `Premium counts exceed what the equivalent household can include (${en}). The family premium needs a qualifying dependent child and counts once. The carer premium counts once for each of the applicant and partner who qualifies. A child premium counts once for each qualifying dependent child, and any other premium counts once. Check the counts before the maintenance comparison (PD-621).`,
        ),
        ['PD-075', 'PD-621'],
      ),
      sources: [...sources, ...excess.flatMap((entry) => entry.sources)],
    });
  }
  const overlaps = premiumOverlaps(premiumCounts, period.premiums);
  if (
    adultCoupleWithOnlyChildDependants === true &&
    overlaps.unsettled.length
  ) {
    usedAnswers.premiumCounts = { pensioner: premiumCounts?.pensioner };
    for (const premium of overlaps.unsettled)
      usedAnswers.premiumCounts[premium] = premiumCounts?.[premium];
    return finish({
      ...unknown(
        L(
          'Income Support Regulations 附表 2 第 6(2) 段规定 enhanced disability premium 不与 pensioner premium 同时适用，原文未说明是否包括子女的 enhanced disability premium。两项同时填写时无法确定周基准（PD-640）。',
          'Income Support Regulations Schedule 2 paragraph 6(2) stops an enhanced disability premium applying in addition to a pensioner premium, but does not say whether this covers a child’s enhanced disability premium. With both entered, the weekly amount cannot be settled (PD-640).',
        ),
        ['PD-075', 'PD-640'],
      ),
      sources: [...sources, { srcId: 'SRC-811', locator: 'Sch. 2 para. 6(2)' }],
    });
  }
  if (adultCoupleWithOnlyChildDependants === true) {
    usedAnswers.dependentChildren = dependentChildren;
    usedAnswers.premiumsConfirmed = premiumsConfirmed;
    if (premiumsConfirmed === true) usedAnswers.premiumCounts = premiumCounts;
  }
  if (
    adultCoupleWithOnlyChildDependants !== true ||
    dependentChildren === undefined ||
    premiumsConfirmed !== true
  ) {
    return finish(
      unknown(
        L(
          '请核对同等英国家庭的构成、可计子女数和所有适用的 Income Support premiums。家庭档无法确定时保留待确认（PD-621）。',
          'Confirm the equivalent British household, qualifying children and all applicable Income Support premiums. If the household rate cannot be established it remains unknown (PD-621).',
        ),
        ['PD-075', 'PD-621'],
      ),
    );
  }
  Object.assign(usedAnswers, {
    weeklyNetIncome,
    cashSavings,
    weeklyHousing,
    weeklyCouncilTax,
  });
  if (
    weeklyNetIncome === undefined ||
    cashSavings === undefined ||
    weeklyHousing === undefined ||
    weeklyCouncilTax === undefined
  ) {
    return finish(
      unknown(
        L(
          '请填写当期可计周净收入、合规储蓄、每周住房成本及 Council Tax。没有该项时填 0。',
          'Enter current eligible weekly net income, qualifying savings, weekly housing costs and Council Tax. Enter zero for any amount that does not apply.',
        ),
      ),
    );
  }
  Object.assign(usedAnswers, { evidence, accommodation });

  // SRC-054 pp9–10, 12–13: express the weekly amounts in whole pence,
  // rounding the savings conversion down before the comparison.
  const pence = (amount: number) => Math.round(amount * 100);
  const savingsPerWeek = Math.floor(
    pence(cashSavings) / familyMaintenanceSavingsWeeks.value,
  );
  const housing = pence(weeklyHousing) + pence(weeklyCouncilTax);
  const available = pence(weeklyNetIncome) + savingsPerWeek - housing;
  const dropped = new Set(overlaps.dropped.map(({ premium }) => premium));
  const baseline =
    period.couple +
    dependentChildren * period.child +
    incomeSupportPremiums.reduce(
      (total, key) =>
        dropped.has(key)
          ? total
          : total + (premiumCounts?.[key] ?? 0) * period.premiums[key],
      0,
    );
  const amountPasses = available >= baseline;
  const comparison = L(
    `每周净收入 ${money(pence(weeklyNetIncome))} 加合规储蓄周等值 ${money(savingsPerWeek)}，扣除住房成本和 Council Tax 共 ${money(housing)} 后余 ${money(available)}。${amountPasses ? '达到' : '低于'} ${decisionDate} 同等英国家庭的 Income Support 周基准 ${money(baseline)}。`,
    `Weekly net income of ${money(pence(weeklyNetIncome))} plus ${money(savingsPerWeek)} in weekly qualifying savings, less ${money(housing)} for housing and Council Tax, leaves ${money(available)}. This ${amountPasses ? 'meets' : 'is below'} the equivalent British household’s weekly Income Support amount of ${money(baseline)} on ${decisionDate}.`,
  );
  const overlapNote = overlaps.dropped.length
    ? L(
        `按 Income Support Regulations 附表 2 第 5–6 段，${overlaps.dropped.map(({ premium, over }) => `${premiumNames[premium]} 不与 ${premiumNames[over]} 叠加`).join('；')}，周基准只计金额较高的一项。`,
        `Under Income Support Regulations Schedule 2 paragraphs 5–6, the ${overlaps.dropped.map(({ premium, over }) => `${premiumNames[premium]} does not apply in addition to the ${premiumNames[over]}`).join(' and the ')}, so the weekly amount counts only the higher premium.`,
      )
    : undefined;
  const evidenceNote =
    evidence === true
      ? L(
          '已确认可提供指定福利及财务证据。',
          'Specified benefit and financial evidence are confirmed.',
        )
      : L(
          '指定福利及财务证据仍待确认。',
          'Specified benefit and financial evidence still need to be confirmed.',
        );
  const accommodationNote =
    accommodation === true
      ? L(
          '已确认可证明住宿符合要求。',
          'Adequate accommodation evidence is confirmed.',
        )
      : L(
          '住宿条件及凭证仍待确认。',
          'Adequate accommodation and its evidence still need to be confirmed.',
        );
  const status = !amountPasses
    ? 'FAIL'
    : evidence === true && accommodation === true
      ? 'PASS'
      : 'UNKNOWN';
  return finish({
    status,
    explanation: [comparison, overlapNote, evidenceNote, accommodationNote]
      .filter(Boolean)
      .join(' '),
    ...(status === 'UNKNOWN' && { pendingDetails: ['PD-075'] }),
    sources: [
      ...sources,
      { srcId: 'SRC-780', locator: 'pp7–8' },
      period.source,
      ...(overlapNote ? incomeSupportPremiumOverlaps.sources : []),
    ],
  });
}
