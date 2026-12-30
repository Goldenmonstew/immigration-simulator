import { t } from '../i18n';
import type { CountryModule } from './country-module';
import { today } from './dates';
import {
  decodeJapanDraft,
  decodeStoredJapanDraft,
  japanSteps,
  restoreStoredJapanDraft,
  shareJapanAnswers,
  validateJapanStep,
  type JapanDraft,
} from './japan-draft';
import {
  japanFactCorrection,
  japanMachine,
  japanResult,
  japanResultNotices,
} from './japan-machine';
import { readJapanAnswers, storeJapanAnswers } from './japan-stored-answers';
import { japanPolicy } from './japan-policy';
import { japanWhatIf, type JapanWhatIf } from './japan-whatif';

// The web's Japan module rests on the questionnaire machine: new drafts and
// the result come from it, with the device's date.
export const japanModule: CountryModule<JapanDraft, JapanWhatIf> = {
  id: 'jp',
  version: 1,
  scenarioLinks: true,
  createDraft: () => japanMachine.createDraft({ today: today() }),
  storedAnswers: { encode: storeJapanAnswers, decode: readJapanAnswers },
  activeAnswers: shareJapanAnswers,
  restoreStoredDraft: (draft, forResult = false) =>
    restoreStoredJapanDraft(draft, forResult, false, today()),
  steps: japanSteps,
  validateStep: (draft) => validateJapanStep(draft, today()),
  decodeDraft: (value, mode = false) => decodeJapanDraft(value, mode, today()),
  decodeStoredDraft: (value, mode = false) =>
    decodeStoredJapanDraft(value, mode, today()),
  incompleteResultMessage(draft, locale) {
    return (
      japanFactCorrection(draft, locale, today())?.message ??
      t('jp.result.finishQuestionnaire', locale)
    );
  },
  run: (draft, locale) => japanResult(draft, locale, today()),
  resultNotes: (_draft, result) => ({ notices: japanResultNotices(result) }),
  whatif: japanWhatIf,
  policy: japanPolicy,
};
