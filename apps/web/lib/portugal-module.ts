import { t } from '../i18n';
import type { CountryModule } from './country-module';
import { today } from './dates';
import {
  activePortugalAnswers,
  decodePortugalDraft,
  portugalComparisonAnswers,
  portugalStepList,
  restoreStoredPortugalDraft,
  validatePortugalStep,
  type PortugalDraft,
} from './portugal-draft';
import {
  assessesRefugeeSponsor,
  portugalMachine,
  portugalResult,
} from './portugal-machine';
import { portugalPolicy } from './portugal-policy';
import { portugalWhatIf, type PortugalWhatIf } from './portugal-whatif';

// The town game presents its own assessment through the same function.
export { portugalPathwayView } from './portugal-machine';

// New drafts and results are the machine's (portugal-machine.ts); this module
// adds the site's links, what-if and policy page.
export const portugalModule: CountryModule<PortugalDraft, PortugalWhatIf> = {
  id: 'pt',
  version: portugalMachine.version,
  scenarioLinks: true,
  createDraft: () => portugalMachine.createDraft({ today: today() }),
  activeAnswers: activePortugalAnswers,
  comparisonAnswers: portugalComparisonAnswers,
  restoreStoredDraft: restoreStoredPortugalDraft,
  steps: portugalStepList,
  validateStep: validatePortugalStep,
  decodeDraft: decodePortugalDraft,
  resultNotes: (_draft, result) => ({
    notices:
      result && assessesRefugeeSponsor(result)
        ? ['pt.result.refugeeSponsorTiming']
        : [],
  }),
  incompleteResultMessage(_draft, locale) {
    return t('pt.result.finishQuestionnaire', locale);
  },
  run: portugalResult,
  // The free-movement date is when the permanent right is acquired. Other
  // routes give the earliest application date under the shared label.
  earliestLabel: {
    'PT-FREE-MOVEMENT-PERMANENT': 'pt.result.permanentRightDate',
  },
  whatif: portugalWhatIf,
  policy: portugalPolicy,
};
