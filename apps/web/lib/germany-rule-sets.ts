import { germanyFull2026_11 as de } from '@uk-immigration/policy-data/germany';
import { deFormEn, deFormZh } from '../i18n/countries/germany-form';
import type { PolicyRuleSet } from './policy';

// Rule-set metadata for the result column: what it assesses, its status and
// sources. The policy page adds the parameters, conditions and changelog in
// germany-policy.ts, so a changelog entry leaves this alone.
export const germanyRuleSets: PolicyRuleSet[] = [
  {
    id: de.ruleSetId,
    title: {
      'zh-CN': deFormZh['de.policy.title'],
      en: deFormEn['de.policy.title'],
    },
    kind: 'LAW',
    status: 'CURRENT_LAW',
    sources: [
      {
        srcId: 'SRC-100',
        locator: 'AufenthG §§ 9, 9a–9c, 18c, 21, 26, 28, 31, 35, 51',
      },
      { srcId: 'SRC-101', locator: 'StAG §§ 8–12b, 16, 38, 40a' },
      { srcId: 'SRC-422', locator: 'FreizügG/EU §§ 2–6' },
    ],
  },
];
