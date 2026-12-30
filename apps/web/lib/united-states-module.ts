import type { CountryModule } from './country-module';
import { today } from './dates';
import {
  activeUnitedStatesAnswers,
  decodeUnitedStatesDraft,
  unitedStatesSteps,
  validateUnitedStatesStep,
  type UsDraft,
} from './united-states-draft';
import { usStepDefinitions } from './united-states-fields';
import {
  unitedStatesMachine,
  unitedStatesResult,
} from './united-states-machine';
import { unitedStatesPolicy } from './united-states-policy';
import {
  unitedStatesWhatIf,
  type UnitedStatesWhatIf,
} from './united-states-whatif';

// The town game presents its own assessment through the same function.
export {
  pathwayOutcome,
  presentUnitedStatesResult,
} from './united-states-machine';

// New drafts and results are the machine's (united-states-machine.ts); this
// module adds the site's links, what-if and policy page.
export const unitedStatesModule: CountryModule<UsDraft, UnitedStatesWhatIf> = {
  id: 'us',
  version: unitedStatesMachine.version,
  scenarioLinks: true,
  // The date is the planned return for US-TRAVEL and the earliest filing
  // date elsewhere, whatever the approval stage.
  earliestLabel: {
    'US-TRAVEL': 'us.result.returnDate',
    'US-NATURALIZATION': 'us.result.filingDate',
    'US-SPOUSE': 'us.result.filingDate',
    'US-MILITARY': 'us.result.filingDate',
    'US-CONDITIONS': 'us.result.filingDate',
    'US-FAMILY': 'us.result.filingDate',
    'US-EMPLOYMENT': 'us.result.filingDate',
    'US-ADJUSTMENT': 'us.result.filingDate',
    'US-HUMANITARIAN': 'us.result.filingDate',
  },
  createDraft: () => unitedStatesMachine.createDraft({ today: today() }),
  activeAnswers: activeUnitedStatesAnswers,
  steps: unitedStatesSteps,
  validateStep: validateUnitedStatesStep,
  decodeDraft: decodeUnitedStatesDraft,
  stepTitle: (step) => `us.step.${usStepDefinitions[step].title}`,
  run: unitedStatesResult,
  whatif: unitedStatesWhatIf,
  policy: unitedStatesPolicy,
};
