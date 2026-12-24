import { usFormEn, usFormZh } from '../i18n/countries/united-states-form';
import type { PolicyRuleSet } from './policy';

// Rule-set metadata for the result column: what it assesses, its status and
// when it applies. The policy page adds the parameters, conditions and
// changelog in united-states-policy.ts, so a changelog entry leaves this
// alone.
export const unitedStatesRuleSets: PolicyRuleSet[] = [
  {
    id: 'us.current-law-2026-11',
    title: {
      'zh-CN': usFormZh['us.policy.title'],
      en: usFormEn['us.policy.title'],
    },
    kind: 'LAW',
    status: 'CURRENT_LAW',
    sources: [
      {
        srcId: 'SRC-079',
        locator: '8 U.S.C. (Immigration and Nationality Act)',
      },
      { srcId: 'SRC-080', locator: '8 CFR' },
      { srcId: 'SRC-081', locator: 'USCIS Policy Manual' },
    ],
  },
];
