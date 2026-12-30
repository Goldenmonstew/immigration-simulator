import { t } from '../i18n';
import type { CountryModule } from './country-module';
import {
  AUSTRALIA_DRAFT_VERSION,
  australiaSteps,
  comparisonAustraliaAnswers,
  decodeAustraliaDraft,
  sharedAustraliaAnswers,
  validateAustraliaStep,
  type AustraliaDraft,
} from './australia-draft';
import { australiaMachine, australiaResult } from './australia-machine';
import { australiaPolicy } from './australia-policy';
import { australiaWhatIf, type AustraliaWhatIf } from './australia-whatif';
import { today } from './dates';

// The town game presents its own assessment through the same function.
export { presentAustraliaResult } from './australia-machine';

// The questionnaire, assessment and result are the machine's
// (australia-machine.ts); this module adds the site's links, what-if and
// policy page.
export const australiaModule: CountryModule<AustraliaDraft, AustraliaWhatIf> = {
  id: 'au',
  version: AUSTRALIA_DRAFT_VERSION,
  scenarioLinks: true,
  createDraft: () => australiaMachine.createDraft({ today: today() }),
  activeAnswers: comparisonAustraliaAnswers,
  shareAnswers: sharedAustraliaAnswers,
  steps: australiaSteps,
  validateStep: validateAustraliaStep,
  decodeDraft: decodeAustraliaDraft,
  incompleteResultMessage(_draft, locale) {
    return t('au.result.finishQuestionnaire', locale);
  },
  run: australiaResult,
  earliestLabel: 'au.result.earliest',
  resultNotes: () => ({ notices: ['au.result.timing'] }),
  whatif: australiaWhatIf,
  policy: australiaPolicy,
};
