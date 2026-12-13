import type { TranslationKey } from '../i18n';
import { en, zhCN } from '../i18n/countries/ireland';
import type { PolicyRuleSet } from './policy';

// Rule-set metadata for the result columns: what each column assesses, its
// status and when it applies. The policy page adds the parameters, conditions
// and changelog in ireland-policy.ts, so a changelog entry leaves this alone.
const title = (key: keyof typeof zhCN) => ({ 'zh-CN': zhCN[key], en: en[key] });

export const irelandRuleSets: PolicyRuleSet[] = [
  {
    id: 'ie.current-law-2026-11',
    title: title('ie.policy.title'),
    kind: 'LAW',
    status: 'CURRENT_LAW',
    sources: [
      { srcId: 'SRC-091', locator: 'ss14–18, 15A–16A' },
      { srcId: 'SRC-383', locator: 'Immigration Act 2004 ss4–5, 9, 19' },
      { srcId: 'SRC-390', locator: 'S.I. 548/2015' },
      { srcId: 'SRC-392', locator: 'S.I. 728/2020' },
    ],
  },
  // A draft at pre-legislative scrutiny: announced, not law, no commencement
  // date (SRC-098 Head 2(2); PD-490).
  {
    id: 'ie.general-scheme-2026-09',
    title: title('ie.policy.draftTitle'),
    kind: 'ANNOUNCED',
    status: 'ANNOUNCED_NOT_IN_FORCE',
    sources: [
      {
        srcId: 'SRC-098',
        locator: 'General Scheme Heads 2, 5–9 and Schedule 1 (p4–p22)',
      },
    ],
  },
];

/**
 * Short titles for the time checks, whose engine title is a full sentence:
 * the policy page lists the rules under them and the result uses them.
 */
export const irelandTimeRuleTitles: Record<string, TranslationKey> = {
  'IE-NAT-CONTINUOUS': 'ie.policy.rule.natContinuous',
  'IE-NAT-ABSENCES': 'ie.policy.rule.natAbsences',
  'IE-NAT-PRIOR': 'ie.policy.rule.natPrior',
  'IE-SPOUSE-MARRIAGE': 'ie.policy.rule.spouseMarriage',
  'IE-STAMP4-WORK-TIME': 'ie.policy.rule.stamp4WorkTime',
  'IE-FAMILY-LEGACY-TIME': 'ie.policy.rule.familyLegacyTime',
  'IE-WCATT-TIME': 'ie.policy.rule.wcattTime',
};

/** Draft bill column titles that differ from the current law's. */
export const irelandDraftTimeRuleTitles: Record<string, TranslationKey> = {
  'IE-NAT-ABSENCES': 'ie.policy.rule.draftAbsences',
};
