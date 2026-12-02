import type { CountryResult, Locale } from '@uk-immigration/engine';
import type { CountryDraft, CountryModule } from './country-module';
import { decodeDraft } from './share';
import {
  draftStorage,
  getRememberedResult,
  hasDraft,
  rememberResult,
  resultDeviceDay,
  saveBeforeShare,
} from './storage';
import { t } from '../i18n';

export interface ResultPageState<D> {
  draft?: D;
  result?: CountryResult;
  correction?: string;
  shared?: boolean;
  // The local draft the link replaced was kept as a saved scenario.
  backedUp?: true;
  // The link is shown beside a local draft it did not replace.
  kept?: true;
}

export function readPageResult<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  locale: Locale,
  source: D | string | null = null,
  mode: 'result' | 'preview' | 'refresh' = 'result',
): ResultPageState<D> {
  const shared = typeof source === 'string';
  function assess(draft?: D): ResultPageState<D> {
    if (!draft) return {};
    // Only a finished questionnaire is assessed; a link is never completed here.
    if (draft.completed !== true) {
      if (country.incompleteResultMessage) {
        return {
          draft: shared ? undefined : draft,
          correction: country.incompleteResultMessage(draft, locale),
        };
      }
      // UK comparison edits clear the completion flag. The comparison and
      // its saved card can preview them once they would pass as finished.
      if (
        shared ||
        mode !== 'preview' ||
        country.id !== 'uk' ||
        !country.decodeDraft({ ...draft, completed: true })
      )
        return {};
    }
    const deviceDay = resultDeviceDay(country);
    const cached =
      !shared && getRememberedResult(country, draft, locale, deviceDay);
    const result = cached || country.run(draft, locale);
    // A scenario link can open or reopen while another tab owns the local draft.
    const opening = shared && mode !== 'refresh';
    const importing = opening && (!country.scenarioLinks || !hasDraft(country));
    // A link carries only the answers shown; opening one made from the local
    // draft keeps that draft and the answers it hides. The questionnaire's
    // step and completion flag are not answers.
    const answers = (value: D) =>
      JSON.stringify({
        ...(country.activeAnswers?.(value) ?? value),
        step: 0,
        completed: true,
      });
    const stored = importing ? draftStorage(country) : undefined;
    const local = stored?.draft;
    // A saved draft that cannot be read is kept, as the questionnaire keeps it.
    const replacing =
      importing &&
      !stored?.rejected &&
      (!local || answers(local) !== answers(draft));
    // The draft it replaces, with its hidden answers, is kept first.
    const backedUp =
      replacing &&
      !!local &&
      saveBeforeShare(country, t('scenarios.beforeShare', locale), local);
    // Without a backup the local draft stays, as when a link opens beside it;
    // a link whose draft cannot be saved is not loaded either.
    const imported =
      replacing &&
      (!local || backedUp) &&
      draftStorage(country, draft).available;
    if (!cached && (importing || source === null))
      rememberResult(country, draft, result, locale, deviceDay);
    // Opened beside a local draft it did not replace. A link with the local
    // draft's own answers counts as loaded; a refresh keeps the notice the
    // page already shows.
    const sameAnswers = importing && !stored?.rejected && !replacing;
    const kept = opening && !imported && !sameAnswers;
    return {
      draft,
      result,
      shared,
      ...(imported && backedUp && { backedUp }),
      ...(kept && { kept }),
    };
  }

  if (source === null) return assess(draftStorage(country).draft);
  if (!shared) return assess(country.restoreStoredDraft?.(source) ?? source);
  try {
    return assess(decodeDraft(country, source, 'show-correction'));
  } catch {
    // A malformed external scenario must not replace the saved draft.
    return {};
  }
}
