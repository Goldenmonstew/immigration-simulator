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
  compact?: true;
}

function readSnapshot(key: string): ComparisonSnapshot | undefined {
  const raw = localStorage.getItem(key);
  if (raw === null) return undefined;
  try {
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved)) return saved ?? undefined;
    const [encoded, draft, savedAt] = saved;
    return { encoded, draft, savedAt, compact: true };
  } catch {
    return undefined;
  }
}

function snapshotTime(snapshot: ComparisonSnapshot | undefined) {
  const savedAt = snapshot?.savedAt ?? 0;
  return Number.isFinite(savedAt) ? savedAt : 0;
}

const maxComparisonSnapshots = 6;
// Allow time to switch tabs and open a displayed link. Expiry lets a closed
// tab's snapshots be collected without waiting for an unload event.
const comparisonReadGraceMs = 10 * 60 * 1000;
const failedRenewals = new Map<string, number>();
let renewalChannel: BroadcastChannel | undefined;
let legacyQuotaGraceUntil: number | undefined;

export function listenForComparisonRenewals() {
  if (
    !renewalChannel &&
    typeof window !== 'undefined' &&
    window.BroadcastChannel
  ) {
    renewalChannel = new window.BroadcastChannel(
      'immigration-comparison-renewals',
    );
    renewalChannel.onmessage = ({
      data,
    }: MessageEvent<{ key: string; at: number }>) => {
      failedRenewals.set(
        data.key,
        Math.max(data.at, failedRenewals.get(data.key) ?? 0),
      );
    };
  }
  return renewalChannel;
}

function touchSnapshot(key: string, snapshot: ComparisonSnapshot, now: number) {
  if (snapshotTime(snapshot) >= now) return;
  try {
    // The tuple saves enough space on field names to add a timestamp to a
    // legacy snapshot at full quota. Another tab can see the renewal immediately.
    const renewed =
      snapshot.savedAt === undefined || snapshot.compact
        ? [snapshot.encoded, snapshot.draft, now]
        : { ...snapshot, savedAt: now };
    localStorage.setItem(key, JSON.stringify(renewed));
  } catch {
    // Still protect the snapshot if storage rejects the renewal.
    failedRenewals.set(key, now);
    listenForComparisonRenewals()?.postMessage({ key, at: now });
  }
}

export function watchComparisonSnapshot(
  country: ComparisonCountry,
  hash?: string,
) {
  listenForComparisonRenewals();
  if (!hash) return;
  const id = comparisonId(hash);
  if (!id) return;
  const key = comparisonKey(country, id);
  const encoded = new URLSearchParams(hash.slice(1)).get('draft');
  const renew = () => {
    try {
      const snapshot = readSnapshot(key);
      if (snapshot && snapshot.encoded === encoded)
        touchSnapshot(key, snapshot, Date.now());
    } catch {
      // Site storage may have become unavailable while the page was open.
    }
  };
  const visible = () => {
    if (document.visibilityState === 'visible') renew();
  };
  const timer = window.setInterval(renew, comparisonReadGraceMs / 3);
  document.addEventListener('visibilitychange', visible);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', visible);
  };
}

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
    const legacyQuotaGrace =
      now < (legacyQuotaGraceUntil ??= now + comparisonReadGraceMs);
    for (const [key, at] of failedRenewals)
      if (at <= cutoff) failedRenewals.delete(key);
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
          legacy: !!saved && saved.savedAt === undefined,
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
        !failedRenewals.has(entry.key) &&
        entry.savedAt <= cutoff,
    );
    let count = snapshots.length;
    const evictOldest = (allowLegacy: boolean) => {
      const candidate = evictable.findIndex(({ key, legacy }) => {
        if (legacy && !allowLegacy) return false;
        // A different tab may have read the snapshot since the scan above.
        return (
          !failedRenewals.has(key) && snapshotTime(readSnapshot(key)) <= cutoff
        );
      });
      if (candidate < 0) return false;
      localStorage.removeItem(evictable[candidate].key);
      evictable.splice(candidate, 1);
      return true;
    };
    if (existing?.match) {
      touchSnapshot(key, existing.match, now);
    } else {
      const savedAt = Math.max(now, (snapshots.at(-1)?.savedAt ?? 0) + 1);
      const value = JSON.stringify({ encoded, draft: storedDraft, savedAt });
      try {
        localStorage.setItem(key, value);
      } catch (error) {
        // Prefer a confirmed expired timestamp to an unrenewed legacy entry.
        if (
          !(error instanceof DOMException) ||
          error.name !== 'QuotaExceededError' ||
          !(evictOldest(!legacyQuotaGrace) || evictOldest(true))
        )
          throw error;
        count--;
        localStorage.setItem(key, value);
      }
      count++;
    }
    // Recently read snapshots may temporarily take the count above the limit.
    while (count > maxComparisonSnapshots && evictOldest(true)) count--;
    return `${hash}&compare=${id}`;
  } catch {
    return hash;
  }
}

export function readWhatIfDraft<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  hash: string,
) {
  const linked = linkedResultDraft(country, hash, 'comparison');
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
        return { ...linked, draft: local, snapshotHash: hash };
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
