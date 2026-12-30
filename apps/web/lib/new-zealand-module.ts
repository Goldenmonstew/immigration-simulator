import type { TranslationKey } from '../i18n';
import type { CountryModule } from './country-module';
import { today } from './dates';
import {
  activeNzAnswers,
  decodeNzDraft,
  decodeStoredNzDraft,
  nzStepDefinitions,
  nzSteps,
  restoreStoredNzDraft,
  validateNzStep,
  type NzDraft,
} from './new-zealand-draft';
import {
  newZealandEarliestLabel,
  newZealandMachine,
  newZealandResult,
} from './new-zealand-machine';
import { newZealandPolicy } from './new-zealand-policy';
import { nzWhatIf, type NzWhatIf } from './new-zealand-whatif';

// The town game presents its own assessment through the same function.
export { presentNewZealandResult } from './new-zealand-machine';

// The questionnaire, assessment and result are the machine's
// (new-zealand-machine.ts); this module adds the site's links, what-if and
// policy page.
export const newZealandModule: CountryModule<NzDraft, NzWhatIf> = {
  id: 'nz',
  version: 1,
  scenarioLinks: true,
  createDraft: () => newZealandMachine.createDraft({ today: today() }),
  activeAnswers: activeNzAnswers,
  steps: nzSteps,
  validateStep: validateNzStep,
  decodeDraft: decodeNzDraft,
  decodeStoredDraft: decodeStoredNzDraft,
  restoreStoredDraft: restoreStoredNzDraft,
  stepTitle: (step) =>
    `nz.step.${nzStepDefinitions[step].key}` as TranslationKey,
  run: newZealandResult,
  earliestLabel: newZealandEarliestLabel,
  whatif: nzWhatIf,
  policy: newZealandPolicy,
};
