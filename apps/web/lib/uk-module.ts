import {
  adaptUkResult,
  RULES,
  RULE_SETS,
  type Locale,
  type SimulationResult,
} from '@uk-immigration/engine';
import {
  currentLaw2026_11,
  PARAMETERS,
  policyChangelog,
  ROUTE_GROUPS,
} from '@uk-immigration/policy-data';
import { ukWhatIf } from '../app/uk/whatif/controls';
import type { TranslationKey } from '../i18n';
import type { CountryModule } from './country-module';
import { ruleSetTitle } from './policy';
import {
  activeUkAnswers,
  createDraft,
  currentEpisode,
  needsPrincipal,
  runPrincipalSimulation,
  runSimulation,
  validateStep,
  type Draft,
} from './questionnaire';
import { ukSourceUrls } from './sources';
import { decodeUkDraft } from './uk-draft';
import { allRuleSets, displayedRuleSets } from './uk-policy';
import type { WhatIf } from './uk-whatif';

export function ukResult(result: SimulationResult, locale: Locale) {
  const adapted = adaptUkResult(result, locale, RULE_SETS);
  if (adapted.shortCircuit && !adapted.columns.length) return adapted;
  // Keep both selected headings visible even when a preview lacks an assessment.
  adapted.columns = displayedRuleSets.map((set) => {
    const column = adapted.columns.find((item) => item.id === set.id);
    return (
      column ?? { id: set.id, title: ruleSetTitle(set, locale), pathways: [] }
    );
  });
  return adapted;
}

export const ukModule: CountryModule<Draft, WhatIf> = {
  id: 'uk',
  version: 1,
  scenarioLinks: true,
  createDraft: () => createDraft(),
  activeAnswers: activeUkAnswers,
  validateStep,
  decodeDraft: decodeUkDraft,
  // Hidden answers are not assessed.
  run: (draft, locale) =>
    ukResult(runSimulation(activeUkAnswers(draft), locale), locale),
  principal(draft, locale) {
    const result =
      needsPrincipal(draft) &&
      runPrincipalSimulation(activeUkAnswers(draft), locale);
    return result ? ukResult(result, locale) : undefined;
  },
  resultNotes(draft, result) {
    const episode = draft && currentEpisode(draft);
    const notices: TranslationKey[] = ['policy.hypothesis'];
    if (
      episode &&
      ROUTE_GROUPS[episode.route].some((group) => group === 'PROTECTION')
    )
      notices.push('result.protectionNotice');
    // A Skilled Worker main applicant's earliest filing under current law is
    // before HC 791 applies (SRC-814 Implementation, p6; review215-1).
    const reform =
      currentLaw2026_11.values.skilledWorkerEarnedSettlementFrom.value;
    if (
      result?.columns.some(({ id, pathways }) =>
        pathways.some(
          (pathway) =>
            id === currentLaw2026_11.ruleSetId &&
            pathway.decidedBy?.includes('CL-SW-RESIDENCE-5Y') &&
            !!pathway.earliestDate &&
            pathway.earliestDate < reform,
        ),
      )
    )
      notices.push('result.swHc791Notice');
    return { notices, dependant: episode?.role === 'DEPENDANT' };
  },
  advice: {
    text: 'result.adviceText',
    sourceId: 'SRC-016',
    linkLabel: 'result.adviceLink',
  },
  whatif: ukWhatIf,
  policy: {
    ruleSets: allRuleSets,
    displayedRuleSets,
    parameters: PARAMETERS,
    rules: Object.fromEntries(
      allRuleSets.map((set) => [
        set.id,
        RULES[set.id].map((rule) => rule.meta),
      ]),
    ),
    changelog: policyChangelog,
    sourceUrls: ukSourceUrls,
  },
};
