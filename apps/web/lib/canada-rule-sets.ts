import { canadaFull2026_11 as ca } from '@uk-immigration/policy-data/canada';
import { en, zhCN } from '../i18n/countries/canada';
import type { PolicyRuleSet } from './policy';

// Rule-set metadata for the result columns: what each column assesses, its
// status and when it applies. The policy page adds the parameters, conditions
// and changelog in canada-policy.ts, so a changelog entry leaves this alone.
export const canadaRuleSets: PolicyRuleSet[] = [
  {
    id: ca.ruleSetId,
    title: { 'zh-CN': zhCN['ca.policy.title'], en: en['ca.policy.title'] },
    kind: 'LAW',
    status: 'CURRENT_LAW',
    sources: [
      { srcId: 'SRC-075', locator: 'IRPA s.28' },
      { srcId: 'SRC-074', locator: 'Citizenship Act s.5' },
      { srcId: 'SRC-260', locator: 'Citizenship Act; Citizenship Regulations' },
      { srcId: 'SRC-261', locator: 'IRPA; IRPR' },
    ],
  },
];
