import type { CountryResult, Locale } from '@uk-immigration/engine';
import type { CountryDraft, CountryModule } from './country-module';

import { today } from './questionnaire';
import { withinSizeLimits } from './share';

type DraftModule<D extends CountryDraft> = Pick<
  CountryModule<D, never>,
  | 'id'
  | 'version'
  | 'createDraft'
  | 'decodeDraft'
  | 'decodeStoredDraft'
  | 'restoreStoredDraft'
  | 'storedAnswers'
  | 'incompleteResultMessage'
>;
type StorageCountry = Pick<DraftModule<CountryDraft>, 'id' | 'version'>;

function storageKey(country: StorageCountry, kind: 'draft' | 'scenarios') {
  return `${country.id}-immigration-${kind}-v${country.version}`;
}

const memoryDrafts = new Map<string, CountryDraft>();
const memoryResults = new Map<
  string,
  {
    result: CountryResult;
    locale: Locale;
    draftJSON: string;
    deviceDay?: string;
  }
>();

// Checking for an existing draft must not restore or migrate its contents.
export function hasDraft(country: StorageCountry) {
  const key = storageKey(country, 'draft');
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return memoryDrafts.has(key);
  }
}

// Saved drafts are external data: they pass the size limits of a link and
// the country's share checks before anything reads them. A finished draft that no longer passes reopens
// at the step to correct where the country supports it, otherwise it is
// rejected. Stored answers are read in the format a share link carries.
export function readStoredDraft<D extends CountryDraft>(
  country: Pick<DraftModule<D>, 'decodeDraft' | 'decodeStoredDraft'>,
  value: unknown,
): D | undefined {
  if (!withinSizeLimits(value)) return undefined;
  const decode = country.decodeStoredDraft ?? country.decodeDraft;
  const finished =
    !!value &&
    typeof value === 'object' &&
    (value as Partial<CountryDraft>).completed === true;
  return finished
    ? (decode(value, 'show-correction') ?? decode(value))
    : decode(value);
}

function parseJSON(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

// A finished draft read back as unfinished needs correction. Countries that
// explain this on the result page reopen it; others do not assess or load it.
function needsCorrection<D extends CountryDraft>(
  country: DraftModule<D>,
  stored: unknown,
  read: D,
) {
  return (
    !country.incompleteResultMessage &&
    (stored as Partial<CountryDraft>).completed === true &&
    read.completed !== true
  );
}

// A single storage boundary handles unavailable storage and invalid JSON.
export function draftStorage<D extends CountryDraft>(
  country: DraftModule<D>,
  next?: D,
): {
  draft: D | undefined;
  available: boolean;
  // A saved draft exists but was not read: it stays until the user replaces it.
  rejected?: true;
} {
  const key = storageKey(country, 'draft');
  let draft = memoryDrafts.get(key) as D | undefined;
  if (next) {
    draft = next;
    memoryDrafts.set(key, next);
    memoryResults.delete(key);
  }
  let available = true;
  try {
    if (next) {
      localStorage.setItem(
        key,
        JSON.stringify(country.storedAnswers?.encode(next) ?? next),
      );
      return { draft, available };
    }
    const saved = localStorage.getItem(key);
    if (saved !== null) {
      // Broken JSON, another version or an invalid draft is not assessed,
      // nor replaced by an older draft held in memory.
      const answers = readStoredDraft(country, parseJSON(saved));
      if (!answers) return { draft: undefined, available, rejected: true };
      draft = country.restoreStoredDraft?.(answers) ?? answers;
      memoryDrafts.set(key, draft);
      // Keep the corrections made on reading, such as a reopened step.
      const read = JSON.stringify(
        country.storedAnswers?.encode(draft) ?? draft,
      );
      if (read !== saved) localStorage.setItem(key, read);
      return { draft, available };
    }
  } catch {
    available = false;
  }
  if (!next && draft && country.restoreStoredDraft) {
    draft = country.restoreStoredDraft(draft);
    memoryDrafts.set(key, draft);
  }
  return { draft, available };
}

export function resultDeviceDay(country: StorageCountry) {
  return country.id === 'jp' ? today() : undefined;
}

export function rememberResult(
  country: StorageCountry,
  draft: CountryDraft,
  result: CountryResult,
  locale: Locale,
  deviceDay = resultDeviceDay(country),
): void {
  memoryResults.set(storageKey(country, 'draft'), {
    result,
    locale,
    deviceDay,
    draftJSON: JSON.stringify(draft),
  });
}
export function getRememberedResult(
  country: StorageCountry,
  draft: CountryDraft,
  locale: Locale,
  deviceDay = resultDeviceDay(country),
): CountryResult | undefined {
  const cached = memoryResults.get(storageKey(country, 'draft'));
  return cached?.locale === locale &&
    cached.deviceDay === deviceDay &&
    cached.draftJSON === JSON.stringify(draft)
    ? cached.result
    : undefined;
}

export interface SavedScenario<D extends CountryDraft> {
  id: string;
  name: string;
  savedAt: string;
  draft: D;
  // The saved draft failed the share checks. It is kept as stored, unread,
  // and is neither assessed nor loaded.
  invalid?: true;
}

export function readScenarios<D extends CountryDraft>(
  country: DraftModule<D>,
): {
  scenarios: SavedScenario<D>[];
  available: boolean;
} {
  try {
    const key = storageKey(country, 'scenarios');
    const saved = localStorage.getItem(key);
    const scenarios = saved ? JSON.parse(saved) : [];
    if (
      !Array.isArray(scenarios) ||
      scenarios.some(
        (item) =>
          !item ||
          typeof item.id !== 'string' ||
          typeof item.name !== 'string' ||
          typeof item.savedAt !== 'string',
      )
    )
      return { scenarios: [], available: false };
    // Each scenario is read on its own; one that fails is marked, not dropped.
    let oversized = false;
    for (const scenario of scenarios as SavedScenario<D>[]) {
      try {
        const answers = readStoredDraft(country, scenario.draft);
        // The backup made before opening a link keeps its progress as saved.
        const asSaved = scenario.id === BEFORE_SHARE_ID;
        const draft =
          answers &&
          (country.restoreStoredDraft?.(answers, !asSaved) ?? answers);
        if (!draft || needsCorrection(country, scenario.draft, draft))
          scenario.invalid = true;
        else scenario.draft = draft;
      } catch {
        scenario.invalid = true;
      }
      // An oversized draft is not walked again, not even to write it back:
      // it is shown from a placeholder and the stored text stays as it was.
      if (scenario.invalid && !withinSizeLimits(scenario.draft)) {
        scenario.draft = {} as D;
        oversized = true;
      }
    }
    const read = scenarioJSON(country, scenarios);
    if (saved && !oversized && read !== saved) localStorage.setItem(key, read);
    return { scenarios, available: true };
  } catch {
    return { scenarios: [], available: false };
  }
}

function scenarioJSON<D extends CountryDraft>(
  country: DraftModule<D>,
  scenarios: SavedScenario<D>[],
) {
  const codec = country.storedAnswers;
  return JSON.stringify(
    scenarios.map(({ invalid, ...item }) =>
      codec && !invalid ? { ...item, draft: codec.encode(item.draft) } : item,
    ),
  );
}

function writeScenarios<D extends CountryDraft>(
  country: DraftModule<D>,
  scenarios: SavedScenario<D>[],
) {
  try {
    localStorage.setItem(
      storageKey(country, 'scenarios'),
      scenarioJSON(country, scenarios),
    );
    return { scenarios, available: true };
  } catch {
    return { ...readScenarios(country), available: false };
  }
}

export function saveScenario<D extends CountryDraft>(
  country: DraftModule<D>,
  name: string,
  draft: D,
) {
  const stored = readScenarios(country);
  if (!stored.available) return stored;
  return writeScenarios(country, [
    ...stored.scenarios,
    {
      id: crypto.randomUUID(),
      name,
      savedAt: new Date().toISOString(),
      draft,
    },
  ]);
}

// The local draft a share link is about to replace is kept in one fixed
// saved scenario, overwritten each time; it is read back like any other.
export const BEFORE_SHARE_ID = 'before-share';

export function saveBeforeShare<D extends CountryDraft>(
  country: DraftModule<D>,
  name: string,
  draft: D,
) {
  const stored = readScenarios(country);
  if (!stored.available) return false;
  const backup = {
    id: BEFORE_SHARE_ID,
    name,
    savedAt: new Date().toISOString(),
    draft,
  };
  const replaced = stored.scenarios.some(({ id }) => id === BEFORE_SHARE_ID);
  return writeScenarios(
    country,
    replaced
      ? stored.scenarios.map((item) =>
          item.id === BEFORE_SHARE_ID ? backup : item,
        )
      : [...stored.scenarios, backup],
  ).available;
}

export function deleteScenario<D extends CountryDraft>(
  country: DraftModule<D>,
  id: string,
) {
  const stored = readScenarios(country);
  if (!stored.available) return stored;
  return writeScenarios(
    country,
    stored.scenarios.filter((scenario) => scenario.id !== id),
  );
}

export function loadScenario<D extends CountryDraft>(
  country: DraftModule<D>,
  scenario: SavedScenario<D>,
): D | undefined {
  // An invalid scenario leaves the current draft in place.
  if (scenario.invalid) return undefined;
  // The backup made before opening a link returns to its own step, finished
  // or not.
  if (scenario.id === BEFORE_SHARE_ID) {
    draftStorage(country, scenario.draft);
    return scenario.draft;
  }
  // What-if share links can contain drafts marked incomplete after an edit.
  // Marked complete, it must pass the same checks as a finished draft.
  const next = country.restoreStoredDraft
    ? country.restoreStoredDraft(scenario.draft, true)
    : readStoredDraft(country, { ...scenario.draft, completed: true });
  if (!next || needsCorrection(country, { completed: true }, next))
    return undefined;
  draftStorage(country, next);
  return next;
}
