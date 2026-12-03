import type { CountryDraft, CountryModule } from './country-module';

export type ComparisonCountry = Pick<
  CountryModule<CountryDraft, never>,
  'id' | 'version'
>;

export function comparisonKey(country: ComparisonCountry, id = '') {
  return `${country.id}-immigration-comparison-v${country.version}-${id}`;
}

export const comparisonIdPattern = /^[a-f0-9-]{36}$/;
const comparisonKeyPattern =
  /^([a-z]+-immigration-comparison-v\d+-)[a-f0-9-]{36}$/;

interface ComparisonSnapshot {
  encoded: string;
  draft: unknown;
  // Refreshed when a result displays the link or a comparison reads it.
  savedAt?: number;
  compact?: true;
}

export function readSnapshot(key: string): ComparisonSnapshot | undefined {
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

// Allow time to switch tabs and open a displayed link. Expiry lets a closed
// tab's snapshots be collected without waiting for an unload event.
export const comparisonReadGraceMs = 10 * 60 * 1000;
const failedRenewals = new Map<string, number>();
let renewalChannel: BroadcastChannel | undefined;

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

export function comparisonSnapshots(prefix?: string) {
  return Array.from({ length: localStorage.length }, (_, i) =>
    localStorage.key(i),
  )
    .filter(
      (key): key is string =>
        !!key &&
        (prefix === undefined
          ? comparisonKeyPattern.test(key)
          : key.startsWith(prefix) &&
            comparisonIdPattern.test(key.slice(prefix.length))),
    )
    .map((key) => {
      const snapshot = readSnapshot(key);
      return { key, snapshot, savedAt: snapshotTime(snapshot) };
    })
    .sort((a, b) => a.savedAt - b.savedAt);
}

export function comparisonEvictor(
  snapshots: ReturnType<typeof comparisonSnapshots>,
  now: number,
  ...keep: (string | undefined)[]
) {
  const cutoff = now - comparisonReadGraceMs;
  for (const [key, at] of failedRenewals)
    if (at <= cutoff) failedRenewals.delete(key);
  const candidates = snapshots.filter(
    ({ key, savedAt }) => savedAt <= cutoff && !keep.includes(key),
  );
  return (allowLegacy: boolean) => {
    const index = candidates.findIndex(({ key }) => {
      // Another tab may have renewed the snapshot since the initial scan.
      if ((failedRenewals.get(key) ?? 0) > cutoff) return false;
      const current = readSnapshot(key);
      return (
        (allowLegacy || current?.savedAt !== undefined) &&
        snapshotTime(current) <= cutoff
      );
    });
    if (index < 0) return false;
    localStorage.removeItem(candidates[index].key);
    candidates.splice(index, 1);
    return true;
  };
}

export function isStorageQuotaError(error: unknown) {
  return error instanceof DOMException && error.name === 'QuotaExceededError';
}

// Scan only after a write hits quota. Prefer expired, timestamped snapshots
// to legacy entries whose last read time is unknown.
export function writeReclaimingSnapshots(
  key: string,
  value: string,
  reclaim?: () => boolean,
) {
  while (true) {
    try {
      localStorage.setItem(key, value);
      return;
    } catch (error) {
      if (!isStorageQuotaError(error)) throw error;
      if (!reclaim) {
        listenForComparisonRenewals();
        const prefix = comparisonKeyPattern.exec(key)?.[1];
        const evict = comparisonEvictor(
          comparisonSnapshots(prefix),
          Date.now(),
          key,
        );
        reclaim = () => evict(false) || evict(true);
      }
      if (!reclaim()) throw error;
    }
  }
}

export function touchSnapshot(
  key: string,
  snapshot: ComparisonSnapshot,
  now: number,
  reclaim?: () => boolean,
) {
  const savedAt = snapshotTime(snapshot);
  if (savedAt >= now && !snapshot.compact) return;
  try {
    const { encoded, draft } = snapshot;
    const value = JSON.stringify({
      encoded,
      draft,
      savedAt: Math.max(savedAt, now),
    });
    writeReclaimingSnapshots(key, value, reclaim);
  } catch {
    // Still protect the snapshot if storage rejects the renewal.
    failedRenewals.set(key, now);
    listenForComparisonRenewals()?.postMessage({ key, at: now });
  }
}
