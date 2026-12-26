import { ptFormEn, ptFormZh } from '../i18n/countries/portugal-form';
import type { PolicyRuleSet } from './policy';

// Rule-set metadata for the result column: what it assesses, its status and
// its sources. The policy page adds the parameters, conditions and changelog
// in portugal-policy.ts, so a changelog entry leaves this alone.
export const portugalRuleSets: PolicyRuleSet[] = [
  {
    id: 'pt.current-law',
    title: {
      'zh-CN': ptFormZh['pt.policy.title'],
      en: ptFormEn['pt.policy.title'],
    },
    kind: 'LAW',
    status: 'CURRENT_LAW',
    sources: [
      { srcId: 'SRC-120', locator: 'Lei 37/81 arts. 3, 6, 9–10, 15' },
      {
        srcId: 'SRC-123',
        locator: 'Lei 23/2007 arts. 75–91, 98–103, 121-I, 125–131',
      },
      { srcId: 'SRC-478', locator: 'Lei 37/2006 arts. 2–3, 6–17, 21–24, 29' },
    ],
  },
];
