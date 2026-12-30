import {
  adaptUkResult,
  RULES,
  RULE_SETS,
  type CountryResult,
  type Locale,
  type PersonTimeline,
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
  steps,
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

/**
 * Whether time entered as Other would bring the current-law date forward if it
 * was one of the two older visas that had no option of their own at first. The
 * engine says so too, among assumptions easily missed.
 */
function otherWouldCount(draft: Draft, result: CountryResult): boolean {
  const people = [draft.timeline, draft.principal];
  if (!people.some((p) => p?.episodes.some(({ route }) => route === 'OTHER')))
    return false;
  const asOlder = (person: PersonTimeline): PersonTimeline => ({
    ...person,
    episodes: person.episodes.map((episode) =>
      episode.route === 'OTHER' ? { ...episode, route: 'TIER_1' } : episode,
    ),
  });
  const law = currentLaw2026_11.ruleSetId;
  const { earliestDate } =
    runSimulation(
      activeUkAnswers({
        ...draft,
        timeline: asOlder(draft.timeline),
        ...(draft.principal && { principal: asOlder(draft.principal) }),
      }),
    ).byRuleSet[law] ?? {};
  const now = result.columns.find(({ id }) => id === law)?.pathways[0]
    ?.earliestDate;
  return !!earliestDate && !!now && earliestDate < now;
}

export const ukModule: CountryModule<Draft, WhatIf> = {
  id: 'uk',
  version: 1,
  scenarioLinks: true,
  createDraft: () => createDraft(),
  activeAnswers: activeUkAnswers,
  validateStep,
  decodeDraft: decodeUkDraft,
  stepTitle: (step) => `step.${steps[step]}`,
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
    if (draft && result && otherWouldCount(draft, result))
      notices.push('result.olderVisaNotice');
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
