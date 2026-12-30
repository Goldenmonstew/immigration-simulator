import { t } from '../i18n';
import type { CountryModule } from './country-module';
import {
  activeGermanyAnswers,
  decodeGermanyDraft,
  germanySteps,
  readGermanyAnswers,
  restoreStoredGermanyDraft,
  storeGermanyAnswers,
  validateGermanyStep,
  type GermanyDraft,
} from './germany-draft';
import { germanyMachine, germanyResult } from './germany-machine';
import { germanyPolicy } from './germany-policy';
import { germanyWhatIf, type GermanyWhatIf } from './germany-whatif';
import { today } from './dates';

const createDraft = () => germanyMachine.createDraft({ today: today() });

// The questionnaire, assessment and result are the machine's
// (germany-machine.ts); this module adds the site's links, what-if and policy
// page.
export const germanyModule: CountryModule<GermanyDraft, GermanyWhatIf> = {
  id: 'de',
  version: germanyMachine.version,
  scenarioLinks: true,
  createDraft,
  storedAnswers: { encode: storeGermanyAnswers, decode: readGermanyAnswers },
  activeAnswers: activeGermanyAnswers,
  // A saved draft that a share link would reject starts over.
  restoreStoredDraft: (draft, forResult) =>
    restoreStoredGermanyDraft(draft, forResult) ?? createDraft(),
  steps: germanySteps,
  validateStep: validateGermanyStep,
  decodeDraft: decodeGermanyDraft,
  incompleteResultMessage(_draft, locale) {
    return t('de.result.finishQuestionnaire', locale);
  },
  run: germanyResult,
  // The time conditions are projected; other conditions are assessed on the
  // simulation date. It is not a date from which one may apply.
  earliestLabel: 'de.result.earliest',
  whatif: germanyWhatIf,
  policy: germanyPolicy,
};
