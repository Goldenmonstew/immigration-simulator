import type { CountryResult, Locale } from '@uk-immigration/engine';
import type { CountryDraft, CountryModule } from './country-module';
import { mistypedYear } from './mistyped-years';
import { decodeDraft } from './share';
import {
  draftStorage,
  forgetDraft,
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
  // The correction is a clearly mistyped year in a finished questionnaire,
  // which the questionnaire opens at, also from a link.
  mistyped?: true;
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
      // The answers in a link are not loaded: there is nothing to go back to.
      if (shared) return {};
      if (country.incompleteResultMessage)
        return {
          draft,
          correction: country.incompleteResultMessage(draft, locale),
        };
      if (country.stepTitle && mode !== 'preview')
        return {
          draft,
          correction: t('result.returnToStep', locale).replace(
            '{step}',
            t(country.stepTitle(draft.step), locale),
          ),
        };
      // UK comparison edits clear the completion flag. The comparison and
      // its saved card can preview them once they would pass as finished.
      if (
        mode !== 'preview' ||
        country.id !== 'uk' ||
        !country.decodeDraft({ ...draft, completed: true })
      )
        return {};
    }
    // Nothing is worked out from such a year. A comparison's own dates can lie
    // past it, and those typed there are checked there.
    const mistyped =
      mode === 'preview' ? undefined : mistypedYear(country, draft);
    if (mistyped)
      return {
        draft,
        shared,
        mistyped: true,
        correction: t('result.yearToCorrect', locale)
          .replace('{step}', t(mistyped.title, locale))
          .replace('{date}', mistyped.date),
      };
    const deviceDay = resultDeviceDay(country);
    const cached =
      !shared && getRememberedResult(country, draft, locale, deviceDay);
    const result = cached || country.run(draft, locale);
    // A scenario link can open or reopen while another tab owns the local draft.
    const opening = shared && mode !== 'refresh';
    const importing = opening && country.id !== 'uk' && !hasDraft(country);
    // Compare the current assessment answers when deciding if a saved draft
    // matches the link. Step and completion are not answers.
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
    const loading = replacing && (!local || backedUp);
    const imported = loading && draftStorage(country, draft).available;
    // Nor is it kept in memory as the local draft while storage can be read;
    // when it cannot, memory is all this tab has.
    if (loading && !imported && stored?.available) forgetDraft(country);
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
    return assess(decodeDraft(country, source, 'show-correction', 'comparison'));
  } catch {
    // A malformed external scenario must not replace the saved draft.
    return {};
  }
}
