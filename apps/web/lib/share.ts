import type {
  CountryDraft,
  CountryModule,
  DraftReadMode,
} from './country-module';

type ShareModule<D extends CountryDraft> = Pick<
  CountryModule<D, never>,
  | 'id'
  | 'version'
  | 'decodeDraft'
  | 'activeAnswers'
  | 'shareAnswers'
  | 'comparisonAnswers'
  | 'storedAnswers'
>;
type AnswerScope = 'active' | 'comparison';

// Size limits for answers read from links and local storage, far above any
// real questionnaire: the largest game character's link is about 4,300
// characters, nests 7 levels and holds a few hundred values. Input over a
// limit is an invalid draft, so a crafted link cannot tie up the page.
export const MAX_LINK_LENGTH = 100_000;
export const MAX_LIST_ROWS = 1000;
const MAX_DEPTH = 32;
const MAX_VALUES = 20_000;

export function withinSizeLimits(value: unknown): boolean {
  let values = 0;
  const fits = (item: unknown, depth: number): boolean => {
    if (++values > MAX_VALUES) return false;
    if (!item || typeof item !== 'object') return true;
    if (depth >= MAX_DEPTH) return false;
    if (Array.isArray(item))
      return (
        item.length <= MAX_LIST_ROWS &&
        item.every((child) => fits(child, depth + 1))
      );
    return Object.values(item).every((child) => fits(child, depth + 1));
  };
  return fits(value, 0);
}

// Older scripts could share a main draft with its local backup commit marker.
export function stripBeforeShareCommit(value: unknown): unknown {
  if (value && typeof value === 'object' && 'beforeShareCommit' in value) {
    const answers: Record<string, unknown> = { ...value };
    delete answers.beforeShareCommit;
    return answers;
  }
  return value;
}

export function encodeDraft<D extends CountryDraft>(
  country: ShareModule<D>,
  draft: D,
): string {
  const active = country.shareAnswers?.(draft) ?? country.activeAnswers?.(draft) ?? draft;
  const envelope = {
    country: country.id,
    v: country.version,
    draft: country.storedAnswers?.encode(active) ?? active,
  };
  const bytes = new TextEncoder().encode(JSON.stringify(envelope));
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join(
    '',
  );
  return btoa(binary)
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}

export function decodeDraft<D extends CountryDraft>(
  country: ShareModule<D>,
  encoded: string,
  mode: DraftReadMode = false,
  scope: AnswerScope = 'active',
): D | undefined {
  try {
    if (encoded.length > MAX_LINK_LENGTH || !/^[A-Za-z0-9_-]+$/.test(encoded))
      return undefined;
    const binary = atob(encoded.replaceAll('-', '+').replaceAll('_', '/'));
    const bytes = Uint8Array.from(binary, (character) =>
      character.charCodeAt(0),
    );
    const value = JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(bytes),
    ) as Record<string, unknown> | null;
    if (!value || typeof value !== 'object' || !withinSizeLimits(value))
      return undefined;
    if ('country' in value || 'v' in value) {
      if (value.country !== country.id || value.v !== country.version)
        return undefined;
      // An unfinished questionnaire's link is never completed on opening.
      const finished =
        !!value.draft &&
        (value.draft as Partial<CountryDraft>).completed === true;
      const draft = country.decodeDraft(
        stripBeforeShareCommit(value.draft),
        mode === 'show-correction' && !finished ? false : mode,
      );
      if (!draft) return undefined;
      return scope === 'comparison' && country.comparisonAnswers
        ? country.comparisonAnswers(draft)
        : (country.activeAnswers?.(draft) ?? draft);
    }
    // Before country envelopes, only UK questionnaires produced share links.
    // Australia also reads its earlier single-page form, which had no version.
    if (country.id === 'uk' || (country.id === 'au' && !('version' in value)))
      return country.decodeDraft(stripBeforeShareCommit(value));
    return undefined;
  } catch {
    return undefined;
  }
}

// Result actions carry the assessed answers in the fragment, including when
// opened in a new tab. Only a shared result links back to its share URL.
export function linkedResultDraft<D extends CountryDraft>(
  country: ShareModule<D>,
  hash: string,
  scope: AnswerScope = 'active',
) {
  const params = new URLSearchParams(hash.slice(1));
  const shared = params.get('s');
  const encoded = shared ?? params.get('draft');
  if (encoded === null) return undefined;
  return {
    draft: decodeDraft(country, encoded, false, scope),
    resultHash: shared === null ? '' : hash,
  };
}

// A history traversal can deliver both events for the same fragment.
export function watchScenarioHash(open: (hash: string) => void) {
  const { pathname } = window.location;
  let traversedHash: string | undefined;
  const changed = (event: Event) => {
    if (window.location.pathname !== pathname) return;
    const { hash } = window.location;
    const paired = event.type === 'hashchange' && hash === traversedHash;
    traversedHash = event.type === 'popstate' ? hash : undefined;
    if (!paired) open(hash);
  };
  window.addEventListener('hashchange', changed);
  window.addEventListener('popstate', changed);
  return () => {
    window.removeEventListener('hashchange', changed);
    window.removeEventListener('popstate', changed);
  };
}

// Keep any inactive local questionnaire answers out of the link itself.
let pendingEdit: { hash: string; draft: CountryDraft } | undefined;

export function rememberResultEdit(hash: string, draft: CountryDraft) {
  pendingEdit = { hash, draft };
}

export function takeResultEdit(hash: string) {
  const edit = pendingEdit;
  pendingEdit = undefined;
  return edit?.hash === hash ? edit.draft : undefined;
}

export function readResultEdit(hash: string): unknown {
  const edit = window.history.state?.resultEdit;
  return edit?.hash === hash ? stripBeforeShareCommit(edit.draft) : undefined;
}

export function storeResultEdit<D extends CountryDraft>(
  country: ShareModule<D>,
  hash: string,
  draft: D,
) {
  window.history.replaceState(
    {
      ...window.history.state,
      resultEdit: {
        hash,
        draft: country.storedAnswers?.encode(draft) ?? draft,
      },
    },
    '',
  );
}
