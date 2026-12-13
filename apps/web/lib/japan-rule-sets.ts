import {
  japan2026_11,
  japanFull2026_11,
  japanRevocation2027_04,
} from '@uk-immigration/policy-data/japan';
import { en, zhCN } from '../i18n/countries/japan';
import type { PolicyRuleSet } from './policy';

const title = (key: keyof typeof zhCN) => ({
  'zh-CN': zhCN[key],
  en: en[key],
});

// Rule-set metadata for the result columns: what each column assesses, its
// status and when it applies. The policy page adds the parameters, conditions
// and changelog in japan-policy.ts, so a changelog entry leaves this alone.
// The second column is enacted law that takes effect later.
export const japanRuleSets: PolicyRuleSet[] = [
  {
    id: japanFull2026_11.ruleSetId,
    title: title('jp.policy.title'),
    kind: 'LAW',
    status: 'CURRENT_LAW',
    sources: [
      { srcId: 'SRC-110', locator: '第22条、第26条、第26条の2、第61条の2の15' },
      { srcId: 'SRC-111', locator: '第5–10条' },
      ...japan2026_11.values.prStayYears.sources,
    ],
  },
  {
    id: japanRevocation2027_04.ruleSetId,
    title: title('jp.policy.revocationTitle'),
    kind: 'LAW',
    status: 'IN_FORCE_FUTURE_VERSION',
    effectiveFrom: japanRevocation2027_04.values.effectiveFrom.value,
    effectiveFromStatus: title('jp.policy.enactedFrom'),
    sources: [
      {
        srcId: 'SRC-441',
        locator: '第22条第2項、第22条の4第1項第8・9号、第22条の6、附則第25条',
      },
      ...japanRevocation2027_04.values.effectiveFrom.sources,
      { srcId: 'SRC-630', locator: '第1–第4 (p2–p11)' },
      { srcId: 'SRC-631', locator: 'Q1–Q17' },
    ],
  },
];
