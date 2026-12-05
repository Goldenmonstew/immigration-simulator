import type { CountryModule } from './country-module';
import {
  activeCanadaAnswers,
  CANADA_DRAFT_VERSION,
  decodeCanadaDraft,
  validateCanadaStep,
  type CanadaDraft,
} from './canada-draft';
import {
  canadaEarliestLabel,
  canadaMachine,
  canadaResult,
} from './canada-machine';
import { canadaPolicy } from './canada-policy';
import { canadaWhatIf, type CanadaWhatIf } from './canada-whatif';
import { today } from './dates';

// The town game presents its own assessment through the same function.
export { presentCanadaResult } from './canada-machine';

// The questionnaire, assessment and result are the machine's
// (canada-machine.ts); this module adds the site's links, what-if and policy
// page.
export const canadaModule: CountryModule<CanadaDraft, CanadaWhatIf> = {
  id: 'ca',
  version: CANADA_DRAFT_VERSION,
  scenarioLinks: true,
  createDraft: () => canadaMachine.createDraft({ today: today() }),
  activeAnswers: activeCanadaAnswers,
  validateStep: validateCanadaStep,
  decodeDraft: decodeCanadaDraft,
  run: canadaResult,
  earliestLabel: canadaEarliestLabel,
  whatif: canadaWhatIf,
  policy: canadaPolicy,
};
