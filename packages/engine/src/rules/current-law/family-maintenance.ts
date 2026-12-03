import {
  familyMaintenanceSavingsWeeks,
  incomeSupportPeriods,
  incomeSupportPremiums,
} from '@uk-immigration/policy-data';
import { textFor } from '../../rule';
import type { PersonTimeline, RuleContext, RuleResult } from '../../types';
import { hasFamilyPartnerFiveYear } from './shared';

export function usesFamilyMaintenance(timeline: PersonTimeline): boolean {
  return (
    timeline.partnerSpecifiedBenefit === true &&
    hasFamilyPartnerFiveYear(timeline)
  );
}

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
  ctx: RuleContext,
  benefitBasis: string,
): RuleResult {
  const L = textFor(ctx);
  const unknown = (explanation: string, details = ['PD-075']): RuleResult => ({
    status: 'UNKNOWN',
    explanation,
    pendingDetails: details,
    sources,
  });
  const answers = ctx.timeline.familyMaintenance;
  if (!answers || answers.applicationDate !== ctx.simulationDate) {
    return unknown(
      L(
        `伴侣申报领取指定福利（${benefitBasis}、E-LTRP.3.3(b)）。请为本次模拟递交日填写供养与住宿资料。`,
        `Your partner declares receipt of a specified benefit (${benefitBasis}, E-LTRP.3.3(b)). Provide maintenance and accommodation details for this simulated application date.`,
      ),
    );
  }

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
  if (!decisionDate || decisionDate < applicationDate) {
    return unknown(
      L(
        '请填写本次申请的实际或拟定决定日。Income Support 按决定日费率比较。',
        'Enter the actual or expected decision date for this application. The Income Support comparison uses the rates on that date.',
      ),
    );
  }

  const period = incomeSupportPeriods.find(
    ({ from, until }) => from <= decisionDate && decisionDate < until,
  );
  if (!period) {
    return unknown(
      L(
        `决定日 ${decisionDate} 缺少可确定的 Income Support 费率（PD-620）。`,
        `No confirmed Income Support rate applies in the calculator on the decision date ${decisionDate} (PD-620).`,
      ),
      ['PD-075', 'PD-620'],
    );
  }
  if (
    adultCoupleWithOnlyChildDependants !== true ||
    dependentChildren === undefined ||
    premiumsConfirmed !== true
  ) {
    return unknown(
      L(
        '请核对同等英国家庭的构成、可计子女数和所有适用的 Income Support premiums。家庭档无法确定时保留待确认（PD-621）。',
        'Confirm the equivalent British household, qualifying children and all applicable Income Support premiums. If the household rate cannot be established it remains unknown (PD-621).',
      ),
      ['PD-075', 'PD-621'],
    );
  }
  if (
    weeklyNetIncome === undefined ||
    cashSavings === undefined ||
    weeklyHousing === undefined ||
    weeklyCouncilTax === undefined
  ) {
    return unknown(
      L(
        '请填写当期可计周净收入、合规储蓄、每周住房成本及 Council Tax。没有该项时填 0。',
        'Enter current eligible weekly net income, qualifying savings, weekly housing costs and Council Tax. Enter zero for any amount that does not apply.',
      ),
    );
  }

  // SRC-054 pp9–10, 12–13: express the weekly amounts in whole pence,
  // rounding the savings conversion down before the comparison.
  const pence = (amount: number) => Math.round(amount * 100);
  const savingsPerWeek = Math.floor(
    pence(cashSavings) / familyMaintenanceSavingsWeeks.value,
  );
  const housing = pence(weeklyHousing) + pence(weeklyCouncilTax);
  const available = pence(weeklyNetIncome) + savingsPerWeek - housing;
  const baseline =
    period.couple +
    dependentChildren * period.child +
    incomeSupportPremiums.reduce(
      (total, key) =>
        total + (premiumCounts?.[key] ?? 0) * period.premiums[key],
      0,
    );
  const amountPasses = available >= baseline;
  const comparison = L(
    `每周净收入 ${money(pence(weeklyNetIncome))} 加合规储蓄周等值 ${money(savingsPerWeek)}，扣除住房成本和 Council Tax 共 ${money(housing)} 后余 ${money(available)}。${amountPasses ? '达到' : '低于'} ${decisionDate} 同等英国家庭的 Income Support 周基准 ${money(baseline)}。`,
    `Weekly net income of ${money(pence(weeklyNetIncome))} plus ${money(savingsPerWeek)} in weekly qualifying savings, less ${money(housing)} for housing and Council Tax, leaves ${money(available)}. This ${amountPasses ? 'meets' : 'is below'} the equivalent British household’s weekly Income Support amount of ${money(baseline)} on ${decisionDate}.`,
  );
  const evidenceNote =
    evidence === true
      ? L(
          '已确认可提供指定福利及财务证据。',
          'Specified benefit and financial evidence are confirmed.',
        )
      : evidence === false
        ? L(
            '已确认无法满足指定福利或财务证据要求。',
            'You confirmed that the specified benefit or financial evidence requirement cannot be met.',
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
      : accommodation === false
        ? L(
            '已确认住宿不满足要求。',
            'You confirmed that the accommodation requirement is not met.',
          )
        : L(
            '住宿条件及凭证仍待确认。',
            'Adequate accommodation and its evidence still need to be confirmed.',
          );
  const status =
    !amountPasses || evidence === false || accommodation === false
      ? 'FAIL'
      : evidence === true && accommodation === true
        ? 'PASS'
        : 'UNKNOWN';
  return {
    status,
    explanation: `${comparison} ${evidenceNote} ${accommodationNote}`,
    ...(status === 'UNKNOWN' && { pendingDetails: ['PD-075'] }),
    sources: [
      ...sources,
      { srcId: 'SRC-780', locator: 'pp7–8' },
      period.source,
    ],
  };
}
