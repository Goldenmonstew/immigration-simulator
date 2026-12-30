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
  activePersonDraft,
  activeUkAnswers,
  createDraft,
  currentEpisode,
  runPrincipalSimulation,
  runSimulation,
  steps,
  validateStep,
  type Draft,
} from './questionnaire';
import { ukSourceUrls } from './sources';
import { assessedSteps, decodeUkDraft } from './uk-draft';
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
 * The permissions entered as Other that would bring the current-law date
 * forward if they were one of the two older visas that had no option of their
 * own at first: the fewest that give the earliest date. The engine says so
 * too, among assumptions easily missed.
 */
function othersThatWouldCount(draft: Draft, result: CountryResult) {
  const law = currentLaw2026_11.ruleSetId;
  const now = result.columns.find(({ id }) => id === law)?.pathways[0]
    ?.earliestDate;
  if (!now) return [];
  const others = (person: 'timeline' | 'principal') =>
    (draft[person]?.episodes ?? [])
      .filter(({ route }) => route === 'OTHER')
      .sort((a, b) => b.validFrom.localeCompare(a.validFrom))
      .map((episode) => ({ person, episode }));
  const [own, principal] = [others('timeline'), others('principal')];
  const dateWith = (changed: typeof own) => {
    const asOlder = (person: PersonTimeline): PersonTimeline => ({
      ...person,
      episodes: person.episodes.map((episode) =>
        changed.some((other) => other.episode === episode)
          ? { ...episode, route: 'TIER_1' }
          : episode,
      ),
    });
    return runSimulation(
      activeUkAnswers({
        ...draft,
        timeline: asOlder(draft.timeline),
        ...(draft.principal && { principal: asOlder(draft.principal) }),
      }),
    ).byRuleSet[law]?.earliestDate;
  };
  // What counts runs back from the date: the latest of each person's, one more
  // at a time.
  let best = { date: now, changed: [] as typeof own };
  for (let i = 0; i <= own.length; i++)
    for (let j = 0; j <= principal.length; j++) {
      const changed = [...own.slice(0, i), ...principal.slice(0, j)];
      const date = changed.length ? dateWith(changed) : now;
      if (date && date < best.date) best = { date, changed };
    }
  // Without each one that date does not need, such as one held after it.
  return best.changed
    .reduce((needed, other) => {
      const rest = needed.filter((one) => one !== other);
      return dateWith(rest) === best.date ? rest : needed;
    }, best.changed)
    .sort((a, b) => a.episode.validFrom.localeCompare(b.episode.validFrom));
}

export const ukModule: CountryModule<Draft, WhatIf> = {
  id: 'uk',
  version: 1,
  scenarioLinks: true,
  createDraft: () => createDraft(),
  activeAnswers: activeUkAnswers,
  steps: (draft) =>
    assessedSteps(draft).map((at) => ({
      ...at,
      title: `step.${steps[at.step]}`,
    })),
  validateStep: (draft) => validateStep(activePersonDraft(draft)),
  decodeDraft: decodeUkDraft,
  stepTitle: (step) => `step.${steps[step]}`,
  // Hidden answers are not assessed.
  run: (draft, locale) =>
    ukResult(runSimulation(activeUkAnswers(draft), locale), locale),
  principal(draft, locale) {
    const result = runPrincipalSimulation(activeUkAnswers(draft), locale);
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
    const others = draft && result ? othersThatWouldCount(draft, result) : [];
    if (others.length) notices.push('result.olderVisaNotice');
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
    return {
      notices,
      dependant: episode?.role === 'DEPENDANT',
      periods: others.map(({ person, episode }) => ({
        principal: person === 'principal',
        from: episode.validFrom,
        to: episode.validTo,
      })),
    };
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
