import { newZealandFull2026_11 as full } from '@uk-immigration/policy-data/new-zealand';
import { en, zhCN } from '../i18n/countries/new-zealand';
import type { PolicyRuleSet } from './policy';

// Rule-set metadata for the result column: what it assesses, its status and
// its sources. The policy page adds the parameters, conditions and changelog
// in new-zealand-policy.ts, so a changelog entry leaves this alone.
export const newZealandRuleSets: PolicyRuleSet[] = [
  {
    id: full.ruleSetId,
    title: { 'zh-CN': zhCN['nz.policy.title'], en: en['nz.policy.title'] },
    kind: 'LAW',
    status: 'CURRENT_LAW',
    sources: [
      { srcId: 'SRC-070', locator: 's8' },
      { srcId: 'SRC-071', locator: 'ss71, 73–74' },
      { srcId: 'SRC-072', locator: 'RV1–RV4, R5.66' },
      { srcId: 'SRC-230', locator: 'R2, R5' },
    ],
  },
];
