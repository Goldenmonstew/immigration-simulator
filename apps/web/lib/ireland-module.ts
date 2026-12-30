import { t } from '../i18n';
import type { CountryModule } from './country-module';
import { today } from './dates';
import {
  activeIrelandAnswers,
  decodeIrelandDraft,
  irelandSteps,
  restoreStoredIrelandDraft,
  validateIrelandStep,
  type IrelandDraft,
} from './ireland-draft';
import { irelandMachine, irelandResult } from './ireland-machine';
import { irelandPolicy } from './ireland-policy';
import { irelandWhatIf, type IrelandWhatIf } from './ireland-whatif';

// The town game presents its own assessment through the same function.
export { presentIrelandResult } from './ireland-machine';

// The questionnaire, assessment and result are the machine's
// (ireland-machine.ts); this module adds the site's links, what-if and policy
// page.
export const irelandModule: CountryModule<IrelandDraft, IrelandWhatIf> = {
  id: 'ie',
  version: irelandMachine.version,
  scenarioLinks: true,
  createDraft: () => irelandMachine.createDraft({ today: today() }),
  activeAnswers: activeIrelandAnswers,
  restoreStoredDraft: restoreStoredIrelandDraft,
  steps: irelandSteps,
  validateStep: validateIrelandStep,
  decodeDraft: decodeIrelandDraft,
  resultNotes: () => ({ notices: ['ie.result.draftBillNotice'] }),
  incompleteResultMessage(_draft, locale) {
    return t('ie.result.finishQuestionnaire', locale);
  },
  run: irelandResult,
  whatif: irelandWhatIf,
  policy: irelandPolicy,
};
