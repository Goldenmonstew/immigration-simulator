import type { ComponentType, ReactNode } from 'react';
import type {
  CountryCheck,
  CountryPathway,
  RenewedCard,
} from '@uk-immigration/engine';
import type { TranslationKey } from '../i18n';
import {
  comparisonEvictor,
  comparisonIdPattern,
  comparisonKey,
  comparisonReadGraceMs,
  comparisonSnapshots,
  listenForComparisonRenewals,
  readSnapshot,
  touchSnapshot,
  writeReclaimingSnapshots,
  type ComparisonCountry,
} from './comparison-storage';
import type { CountryDraft, CountryModule } from './country-module';
import type { DatedMachine } from './dated-questions';
import type { EditAction, Question } from './machine';
import {
  encodeDraft,
  linkedResultDraft,
  stripBeforeShareCommit,
} from './share';
import { draftStorage, readStoredDraft } from './storage';

export { listenForComparisonRenewals } from './comparison-storage';

export interface WhatIfTarget {
  focus: string;
  ruleId?: string;
  assessment?: Pick<CountryPathway, 'earliestDate' | 'timeEarliestDate'>;
}

export interface WhatIfControlsProps<D, K> {
  afterDraft: D;
  knobs: K;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<K>) => void;
  // The questions the date asks again, to show under it.
  dated?: ReactNode;
}

export interface CountryWhatIf<D, K> {
  focusControls: Record<string, string>;
  // The control a rule turns on, unless the answers leave it nothing to change.
  focusForRule: (
    id: string,
    pathwayId: string,
    draft?: D,
  ) => string | undefined;
  initial: (draft: D, target?: WhatIfTarget) => K;
  // The control that sets the date compared, where it is not simulationDate. A
  // link to it from the result page fills in the date given there.
  dateKnob?: keyof K;
  // `renewed`: cards whose date has passed on the compared date, to answer as
  // the questionnaire would once they were renewed on time.
  // `settles`: take the principal as settled on that day (UK).
  apply: (
    draft: D,
    knobs: K,
    renewed?: readonly RenewedCard[],
    settles?: string,
  ) => D;
  // That a card's date has passed, in the words of the questionnaire.
  cardDatePassed?: TranslationKey;
  // What else to say of taking them as renewed.
  renewedNote?: (draft: D) => TranslationKey | undefined;
  validate: (afterDraft: D, knobs: K) => Record<string, TranslationKey>;
  // The date boxes beside the date compared: the key each shows its error
  // under, and its date.
  dates?: (knobs: K, afterDraft: D) => [string, string | undefined][];
  Controls: ComponentType<WhatIfControlsProps<D, K>>;
  // To ask again, for the date compared, the questions whose answers held for
  // the questionnaire's alone (contracts §24). `asks` picks them, by whether
  // they were left blank there and the answers on the date; when unset, all
  // but the blank ones.
  dated?: {
    machine: DatedMachine<D>;
    Questions: ComponentType<{
      questions: Question[];
      errors: Record<string, TranslationKey>;
      dispatch: (action: EditAction) => void;
    }>;
    asks?: (id: string, blank: boolean, moved: D) => boolean;
  };
  // The conditions the comparison groups list; every condition when unset.
  compared?: (check: CountryCheck) => boolean;
  // Also list conditions the engine leaves out after the change as no longer
  // applicable.
  listRemoved?: boolean;
}

interface DatedRow {
  from: string;
  to?: string;
}

/**
 * The last card of a record, if it is a renewed one. It is the last to start,
 * as in the engine: of two records only one may end with the renewed card.
 * `isCard` tells it from rows that replace no card.
 */
export function renewedRow<T extends DatedRow>(
  rows: readonly T[] = [],
  renewed: readonly RenewedCard[],
  isCard: (row: T) => boolean = () => true,
): T | undefined {
  const last = rows
    .filter(isCard)
    .sort(
      (a, b) =>
        a.from.localeCompare(b.from) ||
        (a.to ?? '9999').localeCompare(b.to ?? '9999'),
    )
    .at(-1);
  return renewed.some(({ to }) => to === last?.to) ? last : undefined;
}

/**
 * `rows` with that card renewed. A blank date means renewed on time, so it
 * keeps one only where the projections end the renewals too.
 */
export function renewRow<T extends DatedRow>(
  rows: T[] | undefined,
  renewed: readonly RenewedCard[],
  isCard?: (row: T) => boolean,
): T[] | undefined {
  const last = renewedRow(rows, renewed, isCard);
  const until = renewed.find(({ to }) => to === last?.to)?.until;
  return rows?.map((row) => (row === last ? { ...row, to: until } : row));
}

/** The same card's date in another answer, cleared: the new card has its own. */
export const withoutRenewed = <T extends object | undefined>(
  record: T,
  key: keyof NonNullable<T>,
  renewed: readonly RenewedCard[],
): T =>
  record && renewed.some(({ to }) => to === (record as NonNullable<T>)[key])
    ? { ...record, [key]: undefined }
    : record;

export function parseWhatIfFocus(
  controls: Record<string, string>,
  value: string | null,
): string | undefined {
  return value && Object.hasOwn(controls, value) ? value : undefined;
}

function comparisonId(hash: string) {
  const id = new URLSearchParams(hash.slice(1)).get('compare');
  return id && comparisonIdPattern.test(id) ? id : undefined;
}

const maxComparisonSnapshots = 6;
let legacyQuotaGraceUntil: number | undefined;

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
    const legacyQuotaGrace =
      now < (legacyQuotaGraceUntil ??= now + comparisonReadGraceMs);
    const prefix = comparisonKey(country);
    const displayedId = comparisonId(displayedHash);
    const displayedKey = displayedId
      ? comparisonKey(country, displayedId)
      : undefined;
    const storedDraft = country.storedAnswers?.encode(draft) ?? draft;
    const draftJSON = JSON.stringify(storedDraft);
    const snapshots = comparisonSnapshots(prefix);
    const existing = snapshots
      .filter(
        ({ snapshot }) =>
          snapshot?.encoded === encoded &&
          JSON.stringify(snapshot.draft) === draftJSON,
      )
      .at(-1);
    const id = existing?.key.slice(prefix.length) ?? crypto.randomUUID();
    const key = comparisonKey(country, id);
    const evictOldest = comparisonEvictor(snapshots, now, key, displayedKey);
    let count = snapshots.length;
    const evictAndCount = (allowLegacy: boolean) => {
      if (!evictOldest(allowLegacy)) return false;
      count--;
      return true;
    };
    const reclaim = () =>
      evictAndCount(!legacyQuotaGrace) ||
      (legacyQuotaGrace && evictAndCount(true));
    if (existing?.snapshot) {
      touchSnapshot(key, existing.snapshot, now, reclaim);
    } else {
      const savedAt = Math.max(now, (snapshots.at(-1)?.savedAt ?? 0) + 1);
      const value = JSON.stringify({ encoded, draft: storedDraft, savedAt });
      writeReclaimingSnapshots(key, value, reclaim);
      count++;
    }
    // Recently read snapshots may temporarily take the count above the limit.
    while (count > maxComparisonSnapshots && evictAndCount(true)) {
      // Each pass removes one expired snapshot.
    }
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
      const local = readStoredDraft(
        country,
        stripBeforeShareCommit(saved.draft),
      );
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
