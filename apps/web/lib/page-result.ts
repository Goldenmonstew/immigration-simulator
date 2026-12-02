import type { CountryResult, Locale } from '@uk-immigration/engine';
import type { CountryDraft, CountryModule } from './country-module';
import { decodeDraft, encodeDraft } from './share';
import {
  draftStorage,
  getRememberedResult,
  hasDraft,
  rememberResult,
  resultDeviceDay,
  saveBeforeShare,
  savedDraftRevision,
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

// FNV-1a keeps both identifiers compact without storing the answers twice.
function contentId(value: string) {
  let hash = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(value)) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(byte)) * 0x100000001b3n);
  }
  return hash.toString(16);
}

function importedShareRevision(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function readPageResult<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  locale: Locale,
  source: D | string | null = null,
  mode: 'result' | 'preview' | 'refresh' = 'result',
): ResultPageState<D> {
  const shared = typeof source === 'string';
  function assess(
    draft?: D,
    importRecord?: { key: string; revision: string | null },
  ): ResultPageState<D> {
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
    const opening = shared && mode !== 'refresh' && !importRecord?.revision;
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
    const saved =
      replacing && (!local || backedUp)
        ? draftStorage(country, draft)
        : undefined;
    const imported = saved?.available === true;
    if (!cached && (importing || source === null))
      rememberResult(country, draft, result, locale, deviceDay);
    // Opened beside a local draft it did not replace. A link with the local
    // draft's own answers counts as loaded; a refresh keeps the notice the
    // page already shows.
    const sameAnswers = importing && !stored?.rejected && !replacing;
    const savedValue = sameAnswers ? stored?.savedValue : saved?.savedValue;
    if (importRecord && savedValue !== undefined) {
      try {
        localStorage.setItem(importRecord.key, contentId(savedValue));
      } catch {
        // The current result is still usable if storage rejects the record.
      }
    }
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
    const draft = decodeDraft(country, source, 'show-correction');
    // UK comparison links re-encode legacy shares. Use their canonical content
    // to identify the same import across both URLs and all tabs.
    const key =
      country.id === 'uk' && mode === 'result' && draft?.completed
        ? `uk-immigration-import-v${country.version}-${contentId(encodeDraft(country, draft))}`
        : undefined;
    if (!key) return assess(draft);
    const previous = importedShareRevision(key);
    if (previous !== null) {
      const revision = savedDraftRevision(country);
      if (
        revision === null ||
        (revision !== undefined && contentId(revision) !== previous)
      )
        return readPageResult(country, locale);
    }
    return assess(draft, { key, revision: previous });
  } catch {
    // A malformed external scenario must not replace the saved draft.
    return {};
  }
}
