import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { ResultPage } from '../components/result-page';
import { SavedScenarios } from '../components/saved-scenarios';
import { t } from '../i18n';
import { readPageResult } from '../lib/page-result';
import { createDraft, draftReducer, type Draft } from '../lib/questionnaire';
import { encodeDraft } from '../lib/share';
import { draftStorage, readScenarios } from '../lib/storage';
import { ukModule as uk } from '../lib/uk-module';
import { countryPath } from '../lib/site-countries';

// Components run outside React: hooks are answered by the mounted instance
// being rendered, and effects run when the test settles it.
interface Instance {
  state(initial: unknown): [unknown, (next: unknown) => void];
  ref(initial: unknown): { current: unknown };
  effect(fn: () => void | (() => void), deps?: readonly unknown[]): void;
}
const hooks: { current?: Instance } = {};
vi.mock('react', async (original) => {
  const actual = await original<typeof import('react')>();
  return {
    ...actual,
    useState: (initial: unknown) => hooks.current!.state(initial),
    useRef: (initial: unknown) => hooks.current!.ref(initial),
    useEffect: (fn: () => void, deps?: unknown[]) =>
      hooks.current!.effect(fn, deps),
    useMemo: (fn: () => unknown) => fn(),
  };
});
vi.mock('../i18n/locale', async (original) => {
  const actual = await original<typeof import('../i18n/locale')>();
  const { t } = await import('../i18n');
  return {
    ...actual,
    useTranslation: () => ({
      locale: 'en',
      setLocale: () => {},
      t: (key: Parameters<typeof t>[0]) => t(key, 'en'),
    }),
  };
});

function mount(render: () => ReactNode) {
  const states: unknown[] = [];
  const refs: { current: unknown }[] = [];
  const effects: { deps?: readonly unknown[]; cleanup?: () => void }[] = [];
  let pending: {
    i: number;
    fn: () => void | (() => void);
    deps?: readonly unknown[];
  }[] = [];
  let si = 0;
  let ri = 0;
  let ei = 0;
  let tree: ReactNode;
  const instance: Instance = {
    state(initial) {
      const i = si++;
      if (!(i in states))
        states[i] = typeof initial === 'function' ? initial() : initial;
      return [
        states[i],
        (next) => {
          states[i] = typeof next === 'function' ? next(states[i]) : next;
        },
      ];
    },
    ref(initial) {
      const i = ri++;
      return (refs[i] ??= { current: initial });
    },
    effect(fn, deps) {
      const i = ei++;
      const old = effects[i];
      if (!old || !deps || deps.some((d, j) => !Object.is(d, old.deps?.[j])))
        pending.push({ i, fn, deps });
    },
  };
  const rerender = () => {
    si = ri = ei = 0;
    hooks.current = instance;
    tree = render();
    hooks.current = undefined;
  };
  return {
    // Render and run effects until nothing changes.
    settle() {
      for (let round = 0; round < 5; round++) {
        rerender();
        if (!pending.length) return;
        const work = pending;
        pending = [];
        for (const { i, fn, deps } of work) {
          effects[i]?.cleanup?.();
          effects[i] = { deps, cleanup: fn() || undefined };
        }
      }
    },
    find(match: (element: ReactElement<Record<string, unknown>>) => boolean) {
      const found: ReactElement<Record<string, unknown>>[] = [];
      const walk = (node: ReactNode) => {
        if (Array.isArray(node)) return node.forEach(walk);
        if (!isValidElement<Record<string, unknown>>(node)) return;
        if (match(node)) found.push(node);
        walk(node.props.children as ReactNode);
      };
      walk(tree);
      return found;
    },
  };
}

const handlers: Record<string, () => void> = {};
const storage = new Map<string, string>();
const location = { hash: '', search: '' };
beforeEach(() => {
  storage.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  vi.stubGlobal('window', {
    location,
    addEventListener: (type: string, fn: () => void) => (handlers[type] = fn),
    removeEventListener: () => {},
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function answered(step: number, screening: Draft['screening']): Draft {
  const draft = createDraft();
  return {
    ...draft,
    step,
    screening,
    timeline: {
      ...draft.timeline,
      dateOfBirth: '1991-08-19',
      nationality: 'CHN',
    },
  };
}

// A finished questionnaire someone else shared.
function otherDraft(dateOfBirth = '1985-03-04'): Draft {
  return {
    ...answered(8, { criminality: 'no', breach: 'no', debt: 'no' }),
    completed: true,
    timeline: {
      ...answered(8, { criminality: 'no', breach: 'no', debt: 'no' }).timeline,
      dateOfBirth,
      episodes: [
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2021-01-01',
          validTo: '2031-01-01',
        },
      ],
    },
  };
}

// The result page and its saved scenarios, as the user sees them.
function openResultPage(hash: string) {
  location.hash = hash;
  const page = mount(() => ResultPage({ country: uk }));
  page.settle();
  const scenarios = mount(() => {
    const [props] = page.find((element) => element.type === SavedScenarios);
    const inner = SavedScenarios(props.props as never) as ReactElement<object>;
    return (inner.type as (props: object) => ReactNode)(inner.props);
  });
  scenarios.settle();
  // The backup card's link: "Load", or "Continue" for an unfinished draft.
  const backupLink = () =>
    scenarios.find((element) =>
      (['scenarios.load', 'scenarios.continue'] as const).some(
        (key) =>
          element.props['aria-label'] ===
          `${t(key, 'en')} ${t('scenarios.beforeShare', 'en')}`,
      ),
    );
  const loadBackup = () => {
    const [link] = backupLink();
    expect(link).toBeDefined();
    (link.props.onClick as () => void)();
    page.settle();
  };
  return { page, scenarios, loadBackup, backupLink };
}

// The status line the result page shows above a shared result.
function notice(hash: string) {
  const { page } = openResultPage(hash);
  const [status] = page.find((element) => element.props.role === 'status');
  return [status.props.children as ReactNode]
    .flat()
    .filter((part) => typeof part === 'string')
    .join('');
}

test.each([
  [
    'only part of the screening answered',
    answered(1, { criminality: 'no', breach: '', debt: '' }),
  ],
  [
    'the screening answered, on the immigration history step',
    answered(2, { criminality: 'no', breach: 'no', debt: 'no' }),
  ],
])(
  'loading the backup of an unfinished draft (%s) restores it where it was (review129-4 #1)',
  (_, local) => {
    draftStorage(uk, local);
    // Watched from the start: only the shared answers are assessed
    // (review129-5), not the unfinished backup shown in its card.
    const run = vi.spyOn(uk, 'run');
    const { loadBackup, backupLink } = openResultPage(
      `#s=${encodeDraft(uk, otherDraft())}`,
    );
    expect(run).toHaveBeenCalledTimes(1);
    expect(run.mock.calls[0][0].timeline.dateOfBirth).toBe('1985-03-04');
    const [link] = backupLink();
    expect(link.props['aria-label']).toBe(
      `${t('scenarios.continue', 'en')} ${t('scenarios.beforeShare', 'en')}`,
    );
    // "Continue" opens the questionnaire, not the result page.
    expect(link.props.href).toBe(countryPath('uk', 'simulate'));
    expect(draftStorage(uk).draft?.timeline.dateOfBirth).toBe('1985-03-04');
    loadBackup();
    expect(draftStorage(uk).draft).toEqual(local);
    expect(run).toHaveBeenCalledTimes(1);
    // The questionnaire reopens on the step the user left.
    const reopened = draftReducer(createDraft(), {
      type: 'restore',
      draft: draftStorage(uk).draft!,
    });
    expect(reopened.step).toBe(local.step);
    expect(reopened.completed).toBe(false);
  },
);

test('a second link opened on the same result page lists and loads the newest backup (review129-4 #2)', () => {
  const local = answered(2, { criminality: 'no', breach: 'no', debt: 'no' });
  draftStorage(uk, local);
  const first = otherDraft('1985-03-04');
  const { page, scenarios, loadBackup, backupLink } = openResultPage(
    `#s=${encodeDraft(uk, first)}`,
  );
  location.hash = `#s=${encodeDraft(uk, otherDraft('1979-12-30'))}`;
  handlers.hashchange();
  page.settle();
  scenarios.settle();
  expect(backupLink()).toHaveLength(1);
  loadBackup();
  expect(draftStorage(uk).draft?.timeline.dateOfBirth).toBe('1985-03-04');
});

test('a link is not imported over the local draft when the backup cannot be saved (review129-4 risk)', () => {
  const local = answered(2, { criminality: 'no', breach: 'no', debt: 'no' });
  draftStorage(uk, local);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (key.includes('scenarios')) throw new Error('QuotaExceededError');
      storage.set(key, value);
    },
  });
  const page = readPageResult(uk, 'en', encodeDraft(uk, otherDraft()));
  expect(page.result).toBeDefined();
  expect(page.backedUp).toBeUndefined();
  expect(page.kept).toBe(true);
  expect(notice(`#s=${encodeDraft(uk, otherDraft())}`)).toBe(
    t('share.viewing', 'en'),
  );
  expect(draftStorage(uk).draft).toEqual(local);
  expect(readScenarios(uk).scenarios).toEqual([]);
});

test('a link is not imported over the local draft when the saved scenarios cannot be read', () => {
  const local = answered(2, { criminality: 'no', breach: 'no', debt: 'no' });
  draftStorage(uk, local);
  storage.set('uk-immigration-scenarios-v1', '{broken');
  const page = readPageResult(uk, 'en', encodeDraft(uk, otherDraft()));
  expect(page.result).toBeDefined();
  expect(page.backedUp).toBeUndefined();
  expect(page.kept).toBe(true);
  expect(notice(`#s=${encodeDraft(uk, otherDraft())}`)).toBe(
    t('share.viewing', 'en'),
  );
  expect(draftStorage(uk).draft).toEqual(local);
  expect(storage.get('uk-immigration-scenarios-v1')).toBe('{broken');
});

test('loading a finished backup returns to its result', () => {
  const local = otherDraft('1970-01-02');
  draftStorage(uk, local);
  const { loadBackup, page } = openResultPage(
    `#s=${encodeDraft(uk, otherDraft())}`,
  );
  loadBackup();
  expect(draftStorage(uk).draft).toEqual(local);
  const [shown] = page.find((element) => element.props.result !== undefined);
  expect(shown).toBeDefined();
});

test('a link is not counted as loaded when its draft cannot be saved (review129-5 risk 1)', () => {
  const local = answered(2, { criminality: 'no', breach: 'no', debt: 'no' });
  draftStorage(uk, local);
  const before = storage.get('uk-immigration-draft-v1');
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (key.includes('draft')) throw new Error('QuotaExceededError');
      storage.set(key, value);
    },
  });
  const page = readPageResult(uk, 'en', encodeDraft(uk, otherDraft()));
  expect(page.result).toBeDefined();
  expect(page.kept).toBe(true);
  expect(page.backedUp).toBeUndefined();
  expect(notice(`#s=${encodeDraft(uk, otherDraft())}`)).toBe(
    t('share.viewing', 'en'),
  );
  expect(storage.get('uk-immigration-draft-v1')).toBe(before);
  // The backup written before the failed import stays, holding the same draft.
  const [backup] = readScenarios(uk).scenarios.filter(
    ({ id }) => id === 'before-share',
  );
  expect(backup.draft).toEqual(local);
});

test('a broken local draft is not replaced by a valid link (review129-5 risk 2)', () => {
  storage.set('uk-immigration-draft-v1', '{broken');
  const page = readPageResult(uk, 'en', encodeDraft(uk, otherDraft()));
  expect(page.result).toBeDefined();
  expect(page.kept).toBe(true);
  expect(notice(`#s=${encodeDraft(uk, otherDraft())}`)).toBe(
    t('share.viewing', 'en'),
  );
  expect(storage.get('uk-immigration-draft-v1')).toBe('{broken');
  expect(readScenarios(uk).scenarios).toEqual([]);
});
