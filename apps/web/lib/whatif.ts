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

function comparisonKey(
  country: Pick<CountryModule<CountryDraft, never>, 'id' | 'version'>,
  id: string,
) {
  return `${country.id}-immigration-comparison-v${country.version}-${id}`;
}

// The URL carries only active answers and an opaque reference to this exact
// local snapshot. A later questionnaire submission uses a different slot.
export function whatIfDraftHash<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  draft: D,
) {
  const encoded = encodeDraft(country, draft);
  const hash = `#draft=${encoded}`;
  try {
    const id = crypto.randomUUID();
    localStorage.setItem(
      comparisonKey(country, id),
      JSON.stringify({
        encoded,
        draft: country.storedAnswers?.encode(draft) ?? draft,
      }),
    );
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
  const id = params.get('compare');
  if (!id || !/^[a-f0-9-]{36}$/.test(id)) return linked;
  try {
    const saved = localStorage.getItem(comparisonKey(country, id));
    if (saved !== null) {
      const { encoded, draft } = JSON.parse(saved);
      if (encoded === params.get('draft')) {
        const local = readStoredDraft(country, draft);
        if (local) return { ...linked, draft: local };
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
