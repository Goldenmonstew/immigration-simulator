import { australiaFull2026_11 as au } from '@uk-immigration/policy-data/australia';
import { en, zhCN } from '../i18n/countries/australia';
import type { PolicyRuleSet } from './policy';

// Rule-set metadata for the result columns: what each column assesses, its
// status and when it applies. The policy page adds the parameters, conditions
// and changelog in australia-policy.ts, so a changelog entry leaves this alone.
export const australiaRuleSets: PolicyRuleSet[] = [
  {
    id: au.ruleSetId,
    title: { 'zh-CN': zhCN['au.policy.title'], en: en['au.policy.title'] },
    kind: 'LAW',
    status: 'CURRENT_LAW',
    sources: [
      { srcId: 'SRC-200', locator: 'Volumes 1–3, Schedules 1, 2, 4, 5, 6D, 8' },
      { srcId: 'SRC-069', locator: 'ss 41, 46, 48, 82, 104' },
      { srcId: 'SRC-211', locator: 's 501' },
      { srcId: 'SRC-061', locator: 'ss 21–28' },
    ],
  },
];
