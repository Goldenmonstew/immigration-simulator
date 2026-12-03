import type { ComponentType } from 'react';
import type { CountryCheck, CountryPathway } from '@uk-immigration/engine';
import type { TranslationKey } from '../i18n';
import type { CountryDraft, CountryModule } from './country-module';
import { encodeDraft, linkedResultDraft } from './share';
import { draftStorage, readStoredDraft } from './storage';

export interface WhatIfTarget {
  focus: string;
  ruleId?: string;
  assessment?: Pick<CountryPathway, 'earliestDate'>;
}

export interface WhatIfControlsProps<D, K> {
  afterDraft: D;
  knobs: K;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<K>) => void;
}

export interface CountryWhatIf<D, K> {
  focusControls: Record<string, string>;
  focusForRule: (id: string, pathwayId: string) => string | undefined;
  initial: (draft: D, target?: WhatIfTarget) => K;
  apply: (draft: D, knobs: K) => D;
  validate: (afterDraft: D, knobs: K) => Record<string, TranslationKey>;
  Controls: ComponentType<WhatIfControlsProps<D, K>>;
  // The conditions the comparison groups list; every condition when unset.
  compared?: (check: CountryCheck) => boolean;
  // Also list conditions the engine leaves out after the change as no longer
  // applicable.
  listRemoved?: boolean;
  // A shared result may carry evidence needed only after changing a control.
  sharedAnswers?(draft: D): D;
}

export function parseWhatIfFocus(
  controls: Record<string, string>,
  value: string | null,
): string | undefined {
  return value && Object.hasOwn(controls, value) ? value : undefined;
}

type ComparisonCountry = Pick<
  CountryModule<CountryDraft, never>,
  'id' | 'version'
>;

function comparisonKey(country: ComparisonCountry, id = '') {
  return `${country.id}-immigration-comparison-v${country.version}-${id}`;
}

const comparisonIdPattern = /^[a-f0-9-]{36}$/;

function comparisonId(hash: string) {
  const id = new URLSearchParams(hash.slice(1)).get('compare');
  return id && comparisonIdPattern.test(id) ? id : undefined;
}

interface ComparisonSnapshot {
  encoded: string;
  draft: unknown;
  // Refreshed when a result displays the link or a comparison reads it.
  savedAt?: number;
}

function readSnapshot(key: string): ComparisonSnapshot | undefined {
  const raw = localStorage.getItem(key);
  if (raw === null) return undefined;
  try {
    return JSON.parse(raw) ?? undefined;
  } catch {
    return undefined;
  }
}

function snapshotTime(snapshot: ComparisonSnapshot | undefined) {
  const savedAt = snapshot?.savedAt ?? 0;
  return Number.isFinite(savedAt) ? savedAt : 0;
}

function touchSnapshot(key: string, snapshot: ComparisonSnapshot, now: number) {
  if (snapshotTime(snapshot) >= now) return;
  try {
    localStorage.setItem(key, JSON.stringify({ ...snapshot, savedAt: now }));
  } catch {
    // A failed timestamp write does not invalidate an otherwise readable draft.
  }
}

const maxComparisonSnapshots = 6;
// Allow time to switch tabs and open a displayed link. Expiry lets a closed
// tab's snapshots be collected without waiting for an unload event.
const comparisonReadGraceMs = 10 * 60 * 1000;

// The URL carries only active answers and an opaque reference to this exact
// local snapshot. A later questionnaire submission uses a different slot.
export function whatIfDraftHash<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  draft: D,
  displayedHash = '',
) {
  const encoded = encodeDraft(country, draft);
  const hash = `#draft=${encoded}`;
  try {
    const now = Date.now();
    const cutoff = now - comparisonReadGraceMs;
    const prefix = comparisonKey(country);
    const displayedId = comparisonId(displayedHash);
    const displayedKey = displayedId && comparisonKey(country, displayedId);
    const storedDraft = country.storedAnswers?.encode(draft) ?? draft;
    const draftJSON = JSON.stringify(storedDraft);
    const snapshots = Array.from({ length: localStorage.length }, (_, i) =>
      localStorage.key(i),
    )
      .filter(
        (key): key is string =>
          !!key?.startsWith(prefix) &&
          comparisonIdPattern.test(key.slice(prefix.length)),
      )
      .map((key) => {
        const saved = readSnapshot(key);
        return {
          key,
          match:
            saved?.encoded === encoded &&
            JSON.stringify(saved.draft) === draftJSON
              ? saved
              : undefined,
          savedAt: snapshotTime(saved),
        };
      })
      .sort((a, b) => a.savedAt - b.savedAt);
    const existing = snapshots.filter(({ match }) => match).at(-1);
    const id = existing?.key.slice(prefix.length) ?? crypto.randomUUID();
    const key = comparisonKey(country, id);
    const evictable = snapshots.filter(
      (entry) =>
        entry.key !== key &&
        entry.key !== displayedKey &&
        entry.savedAt <= cutoff,
    );
    let count = snapshots.length;
    let candidate = 0;
    const evictOldest = () => {
      while (candidate < evictable.length) {
        const { key } = evictable[candidate++];
        // A different tab may have read the snapshot since the scan above.
        if (snapshotTime(readSnapshot(key)) > cutoff) continue;
        localStorage.removeItem(key);
        return true;
      }
      return false;
    };
    if (existing?.match) {
      touchSnapshot(key, existing.match, now);
    } else {
      const savedAt = Math.max(now, (snapshots.at(-1)?.savedAt ?? 0) + 1);
      const value = JSON.stringify({ encoded, draft: storedDraft, savedAt });
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        if (
          !(error instanceof DOMException) ||
          error.name !== 'QuotaExceededError' ||
          !evictOldest()
        )
          throw error;
        count--;
        localStorage.setItem(key, value);
      }
      count++;
    }
    // Recently read snapshots may temporarily take the count above the limit.
    while (count > maxComparisonSnapshots && evictOldest()) count--;
    return `${hash}&compare=${id}`;
  } catch {
    return hash;
  }
}

export function readWhatIfDraft<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  hash: string,
) {
  const linked = linkedResultDraft(country, hash);
  if (!linked) return { draft: draftStorage(country).draft, resultHash: '' };
  if (linked.resultHash) return linked;
  const params = new URLSearchParams(hash.slice(1));
  const id = comparisonId(hash);
  if (!id) return linked;
  try {
    const key = comparisonKey(country, id);
    const saved = readSnapshot(key);
    if (saved && saved.encoded === params.get('draft')) {
      const local = readStoredDraft(country, saved.draft);
      if (local) {
        touchSnapshot(key, saved, Date.now());
        return { ...linked, draft: local };
      }
    }
  } catch {
    // A missing or unreadable snapshot leaves only the answers in the link.
  }
  return linked;
}

// Keep the clicked path in its own country and tab, outside the URL.
const pendingTargets = new Map<string, WhatIfTarget>();
export function rememberWhatIfTarget(countryId: string, target: WhatIfTarget) {
  pendingTargets.set(countryId, target);
}
export function takeWhatIfTarget(
  countryId: string,
  focus: string | undefined,
): WhatIfTarget | undefined {
  const target = pendingTargets.get(countryId);
  pendingTargets.delete(countryId);
  return focus ? (target?.focus === focus ? target : { focus }) : undefined;
}

export function diffPathways(
  before?: CountryPathway,
  after?: CountryPathway,
  compared: (check: CountryCheck) => boolean = () => true,
  listRemoved = false,
) {
  const becameMet: CountryPathway['checks'] = [];
  const becameUnmet: CountryPathway['checks'] = [];
  const stillUnmet: CountryPathway['checks'] = [];
  const becameInapplicable: CountryPathway['checks'] = [];
  for (const check of after?.checks ?? []) {
    const previous = before?.checks.find((item) => item.id === check.id);
    if (check.applicable === false) {
      if (previous && previous.applicable !== false)
        becameInapplicable.push(check);
      continue;
    }
    if (!compared(check)) continue;
    if (check.status === 'MET') {
      if (previous?.status !== 'MET' || previous.applicable === false)
        becameMet.push(check);
    } else if (
      !previous ||
      previous.status === 'MET' ||
      (previous.status === 'UNKNOWN' && check.status === 'NOT_MET')
    ) {
      becameUnmet.push(check);
    } else {
      stillUnmet.push(check);
    }
  }
  if (listRemoved)
    for (const check of before?.checks ?? [])
      if (
        check.applicable !== false &&
        !after?.checks.some((item) => item.id === check.id)
      )
        becameInapplicable.push(check);
  return {
    becameMet,
    becameUnmet,
    stillUnmet,
    becameInapplicable,
    changed: JSON.stringify(before) !== JSON.stringify(after),
  };
}
