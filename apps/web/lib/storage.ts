import type { CountryResult, Locale } from '@uk-immigration/engine';
import type { CountryDraft, CountryModule } from './country-module';

import {
  isStorageQuotaError,
  writeReclaimingSnapshots,
} from './comparison-storage';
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

// Compare the draft used for a result with the actual saved answers without restoring them.
export function matchesStoredDraft<D extends CountryDraft>(
  country: DraftModule<D>,
  draft?: D,
) {
  const key = storageKey(country, 'draft');
  try {
    const saved = localStorage.getItem(key);
    if (saved !== null)
      return (
        !!draft &&
        saved === JSON.stringify(country.storedAnswers?.encode(draft) ?? draft)
      );
  } catch {
    // Storage is unavailable; draftStorage uses the in-memory copy.
  }
  return JSON.stringify(memoryDrafts.get(key)) === JSON.stringify(draft);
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

function writeDraft<D extends CountryDraft>(
  country: DraftModule<D>,
  key: string,
  draft: D,
) {
  localStorage.setItem(
    key,
    JSON.stringify(country.storedAnswers?.encode(draft) ?? draft),
  );
}

function cacheDraft(key: string, draft: CountryDraft) {
  memoryDrafts.set(key, draft);
  memoryResults.delete(key);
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
    cacheDraft(key, next);
  }
  let available = true;
  try {
    if (next) {
      writeDraft(country, key, next);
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

interface ScenarioEntry<D extends CountryDraft> {
  scenario: SavedScenario<D>;
  json?: string;
}

// The array has already passed JSON.parse and each item is an object.
// Take each record from the original text, skipping brackets inside strings.
function scenarioTexts(text: string) {
  const records: string[] = [];
  let depth = 0;
  let start = 0;
  for (const { 0: token, index } of text.matchAll(
    /"(?:[^"\\]|\\.)*"|[[\]{}]/g,
  )) {
    if (token === '[' || token === '{') {
      if (depth++ === 1) start = index;
    } else if (token === ']' || token === '}') {
      if (--depth === 1) records.push(text.slice(start, index + 1));
    }
  }
  return records;
}

function restoreScenarioDraft<D extends CountryDraft>(
  country: DraftModule<D>,
  { id, draft: stored }: SavedScenario<D>,
): D | undefined {
  try {
    const answers = readStoredDraft(country, stored);
    if (!answers) return undefined;
    // The backup made before opening a link keeps its progress as saved.
    const draft =
      country.restoreStoredDraft?.(answers, id !== BEFORE_SHARE_ID) ?? answers;
    return needsCorrection(country, stored, draft) ? undefined : draft;
  } catch {
    return undefined;
  }
}

function readScenarioEntries<D extends CountryDraft>(
  country: DraftModule<D>,
  { migrate = false, recover = false } = {},
): { entries: ScenarioEntry<D>[]; raw: string | null } | undefined {
  try {
    const key = storageKey(country, 'scenarios');
    const raw = localStorage.getItem(key);
    const saved = raw || '[]';
    const scenarios = JSON.parse(saved);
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
      return undefined;
    const texts = scenarioTexts(saved);
    if (recover) {
      const records = (scenarios as SavedScenario<D>[]).map(
        (scenario, index) => ({
          scenario,
          json: texts[index],
        }),
      );
      const pending = records.filter(
        ({ scenario: { id } }) =>
          id.startsWith(PENDING_BEFORE_SHARE_PREFIX) &&
          !activePendingBackups.has(id),
      );
      if (pending.length) {
        const draft = localStorage.getItem(storageKey(country, 'draft'));
        const fingerprint =
          draft === null ? undefined : draftFingerprint(draft);
        const committed = pending
          .filter(
            ({ scenario: { id } }) =>
              fingerprint && id.endsWith('-' + fingerprint),
          )
          .at(-1);
        const entries = records.filter((entry) => !pending.includes(entry));
        localStorage.setItem(
          key,
          scenarioListJSON(
            country,
            committed ? promotePendingBackup(entries, committed) : entries,
          ),
        );
        return readScenarioEntries(country, { migrate });
      }
    }
    let changed = false;
    const entries = (scenarios as SavedScenario<D>[]).map((stored, index) => {
      const { id, name, savedAt } = stored;
      if (id.startsWith(PENDING_BEFORE_SHARE_PREFIX))
        return { scenario: stored, json: texts[index] };
      const draft = restoreScenarioDraft(country, stored);
      if (!draft)
        return {
          scenario: {
            id,
            name,
            savedAt,
            draft: {} as D,
            invalid: true as const,
          },
          json: texts[index],
        };
      const scenario = { id, name, savedAt, draft };
      // A standalone read persists corrections to the drafts it restored.
      // Save, delete and backup carry forward each untouched record as stored.
      if (migrate) {
        const encoded = country.storedAnswers?.encode(draft) ?? draft;
        if (JSON.stringify(encoded) !== JSON.stringify(stored.draft)) {
          changed = true;
          return {
            scenario,
            json: JSON.stringify({ ...stored, draft: encoded }),
          };
        }
      }
      return { scenario, json: texts[index] };
    });
    if (changed) localStorage.setItem(key, scenarioListJSON(country, entries));
    return { entries, raw };
  } catch {
    return undefined;
  }
}

export function readScenarios<D extends CountryDraft>(country: DraftModule<D>) {
  return scenarioState(
    readScenarioEntries(country, { migrate: true, recover: true })?.entries,
  );
}

function scenarioState<D extends CountryDraft>(entries?: ScenarioEntry<D>[]) {
  return {
    scenarios:
      entries
        ?.map(({ scenario }) => scenario)
        .filter(({ id }) => !id.startsWith(PENDING_BEFORE_SHARE_PREFIX)) ?? [],
    available: entries !== undefined,
  };
}

function scenarioListJSON<D extends CountryDraft>(
  country: DraftModule<D>,
  entries: ScenarioEntry<D>[],
) {
  const records = entries.map(
    ({ scenario, json }) => json ?? scenarioJSON(country, scenario),
  );
  return '[' + records.join(',') + ']';
}

function scenarioJSON<D extends CountryDraft>(
  country: DraftModule<D>,
  scenario: SavedScenario<D>,
) {
  const draft = country.storedAnswers?.encode(scenario.draft) ?? scenario.draft;
  return JSON.stringify({ ...scenario, draft });
}

function writeScenarios<D extends CountryDraft>(
  country: DraftModule<D>,
  entries: ScenarioEntry<D>[],
) {
  try {
    localStorage.setItem(
      storageKey(country, 'scenarios'),
      scenarioListJSON(country, entries),
    );
    return scenarioState(entries);
  } catch {
    return {
      ...scenarioState(readScenarioEntries(country)?.entries),
      available: false,
    };
  }
}

export function saveScenario<D extends CountryDraft>(
  country: DraftModule<D>,
  name: string,
  draft: D,
) {
  const stored = readScenarioEntries(country);
  if (!stored) return { scenarios: [], available: false };
  return writeScenarios(country, [
    ...stored.entries,
    {
      scenario: {
        id: crypto.randomUUID(),
        name,
        savedAt: new Date().toISOString(),
        draft,
      },
    },
  ]);
}

// The local draft a share link is about to replace is kept in one fixed
// saved scenario, overwritten each time; it is read back like any other.
export const BEFORE_SHARE_ID = 'before-share';
const PENDING_BEFORE_SHARE_PREFIX = `${BEFORE_SHARE_ID}-pending-`;
const activePendingBackups = new Set<string>();

// Fingerprint the serialized draft without storing a second copy of it.
function draftFingerprint(draft: string) {
  let hash = 0xcbf29ce484222325n;
  for (let i = 0; i < draft.length; i++)
    hash = BigInt.asUintN(
      64,
      (hash ^ BigInt(draft.charCodeAt(i))) * 0x100000001b3n,
    );
  return hash.toString(16).padStart(16, '0');
}

function beforeShareScenario<D extends CountryDraft>(name: string, draft: D) {
  return {
    id: BEFORE_SHARE_ID,
    name,
    savedAt: new Date().toISOString(),
    draft,
  };
}

const isBeforeShare = ({ scenario }: ScenarioEntry<CountryDraft>) =>
  scenario.id === BEFORE_SHARE_ID;

function withBeforeShare<D extends CountryDraft>(
  entries: ScenarioEntry<D>[],
  backup?: ScenarioEntry<D>,
) {
  if (!backup) return entries.filter((item) => !isBeforeShare(item));
  return entries.some(isBeforeShare)
    ? entries.map((item) => (isBeforeShare(item) ? backup : item))
    : [...entries, backup];
}

export function saveBeforeShare<D extends CountryDraft>(
  country: DraftModule<D>,
  name: string,
  draft: D,
) {
  const stored = readScenarioEntries(country);
  if (!stored) return false;
  const scenario = beforeShareScenario(name, draft);
  return writeScenarios(country, withBeforeShare(stored.entries, { scenario }))
    .available;
}

function promotePendingBackup<D extends CountryDraft>(
  entries: ScenarioEntry<D>[],
  pending: ScenarioEntry<D>,
) {
  const { scenario, json } = pending;
  return withBeforeShare(entries, {
    scenario: { ...scenario, id: BEFORE_SHARE_ID },
    json: json?.replace(
      JSON.stringify(scenario.id),
      JSON.stringify(BEFORE_SHARE_ID),
    ),
  });
}

// Use the mainline replacement only if the two backups would not fit.
function replaceBeforeShareAndWriteDraft<D extends CountryDraft>(
  country: DraftModule<D>,
  backup: ScenarioEntry<D> & { json: string },
  next: string,
) {
  const original = readScenarioEntries(country);
  if (!original) return false;
  const key = storageKey(country, 'scenarios');
  const list = scenarioListJSON(
    country,
    withBeforeShare(original.entries, backup),
  );
  localStorage.setItem(key, list);
  try {
    localStorage.setItem(storageKey(country, 'draft'), next);
    return true;
  } catch {
    const current = readScenarioEntries(country);
    if (current?.raw === list) {
      if (original.raw === null) localStorage.removeItem(key);
      else localStorage.setItem(key, original.raw);
    } else if (
      current &&
      current.entries.find(isBeforeShare)?.json === backup.json
    ) {
      localStorage.setItem(
        key,
        scenarioListJSON(
          country,
          withBeforeShare(
            current.entries,
            original.entries.find(isBeforeShare),
          ),
        ),
      );
    }
    return false;
  }
}

export function saveDraftFromShare<D extends CountryDraft>(
  country: DraftModule<D>,
  name: string,
  next: D,
) {
  const previous = draftStorage(country);
  if (!previous.available || previous.rejected) return false;
  const draftKey = storageKey(country, 'draft');
  const scenariosKey = storageKey(country, 'scenarios');
  try {
    const original = readScenarioEntries(country, { recover: true });
    if (!previous.draft) {
      writeDraft(country, draftKey, next);
      cacheDraft(draftKey, next);
      return true;
    }
    if (!original) return false;

    const nextJSON = JSON.stringify(
      country.storedAnswers?.encode(next) ?? next,
    );
    const scenario = beforeShareScenario(name, previous.draft);
    const pendingId =
      PENDING_BEFORE_SHARE_PREFIX +
      crypto.randomUUID() +
      '-' +
      draftFingerprint(nextJSON);
    const record = scenarioJSON(country, scenario);
    const pending = record.replace(
      JSON.stringify(BEFORE_SHARE_ID),
      JSON.stringify(pendingId),
    );
    const raw = original.raw || '[]';
    const end = raw.lastIndexOf(']');
    const comma = original.entries.length ? ',' : '';
    const staged = raw.slice(0, end) + comma + pending + raw.slice(end);
    let committed = false;
    let stagedBackup = false;
    let quotaExceeded = false;
    activePendingBackups.add(pendingId);
    try {
      writeReclaimingSnapshots(scenariosKey, staged);
      stagedBackup = true;
      if (localStorage.getItem(draftKey) !== nextJSON)
        writeReclaimingSnapshots(draftKey, nextJSON);
      committed = true;
    } catch (error) {
      quotaExceeded = isStorageQuotaError(error);
    } finally {
      activePendingBackups.delete(pendingId);
    }

    if (stagedBackup) {
      try {
        const current = readScenarioEntries(country);
        if (!current) {
          if (committed) cacheDraft(draftKey, next);
          return committed;
        }
        const backup = current.entries.find(
          ({ scenario }) => scenario.id === pendingId,
        );
        if (backup) {
          if (!committed && current.raw === staged) {
            if (original.raw === null) localStorage.removeItem(scenariosKey);
            else localStorage.setItem(scenariosKey, original.raw);
          } else {
            const entries = current.entries.filter((entry) => entry !== backup);
            localStorage.setItem(
              scenariosKey,
              scenarioListJSON(
                country,
                committed ? promotePendingBackup(entries, backup) : entries,
              ),
            );
          }
        }
      } catch {
        // Leave the pending record for the next read or submission.
        quotaExceeded = false;
      }
    }
    if (!committed && quotaExceeded)
      committed = replaceBeforeShareAndWriteDraft(
        country,
        { scenario, json: record },
        nextJSON,
      );
    if (committed) cacheDraft(draftKey, next);
    return committed;
  } catch {
    return false;
  }
}

export function deleteScenario<D extends CountryDraft>(
  country: DraftModule<D>,
  id: string,
) {
  const stored = readScenarioEntries(country);
  if (!stored) return { scenarios: [], available: false };
  return writeScenarios(
    country,
    stored.entries.filter(({ scenario }) => scenario.id !== id),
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
