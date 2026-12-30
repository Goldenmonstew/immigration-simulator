import {
  isValidElement,
  type FormEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  afterEach,
  assert,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest';
import type { CountryResult } from '@uk-immigration/engine';
import { earnedSettlement2026_11 } from '@uk-immigration/policy-data';
import Link from 'next/link';
import AustraliaSimulatePage from '../app/australia/simulate/page';
import CanadaSimulatePage from '../app/canada/simulate/page';
import GermanySimulatePage from '../app/germany/simulate/page';
import GreeceSimulatePage from '../app/greece/simulate/page';
import IrelandSimulatePage from '../app/ireland/simulate/page';
import JapanSimulatePage from '../app/japan/simulate/page';
import MalaysiaSimulatePage from '../app/malaysia/simulate/page';
import NewZealandSimulatePage from '../app/new-zealand/simulate/page';
import PortugalSimulatePage from '../app/portugal/simulate/page';
import SpainSimulatePage from '../app/spain/simulate/page';
import UnitedStatesSimulatePage from '../app/united-states/simulate/page';
import UkSimulatePage from '../app/uk/simulate/page';
import { UnitedStatesQuestions } from '../app/united-states/simulate/fields';
import { Field } from '../app/simulate/field';
import type { FormKit } from '../app/uk/simulate/form-kit';
import { EpisodesStep } from '../app/uk/simulate/steps/episodes';
import { DateStep } from '../app/uk/simulate/steps/date';
import { IncomeStep } from '../app/uk/simulate/steps/income';
import { PrincipalQuestion } from '../app/uk/simulate/steps/principal';
import { ResultPage } from '../components/result-page';
import { PrincipalAssessment, ResultView } from '../components/result-view';
import { QuestionnaireShell } from '../components/questionnaire-shell';
import { SavedScenarios } from '../components/saved-scenarios';
import { ShareLink } from '../components/share-link';
import { SiteShell } from '../components/site-shell';
import { WhatIfPageContent, WhatIfView } from '../components/whatif-lab';
import { t, type TranslationKey } from '../i18n';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import type { EditAction } from '../lib/machine';
import { japanSteps, type JapanDraft } from '../lib/japan-draft';
import { japanModule as jp } from '../lib/japan-module';
import type { JapanWhatIf } from '../lib/japan-whatif';
import type { NzDraft } from '../lib/new-zealand-draft';
import { newZealandModule as nz } from '../lib/new-zealand-module';
import type { NzWhatIf } from '../lib/new-zealand-whatif';
import { readPageResult } from '../lib/page-result';
import { portugalModule as pt } from '../lib/portugal-module';
import type { PortugalDraft } from '../lib/portugal-draft';
import type { PortugalWhatIf } from '../lib/portugal-whatif';
import {
  activeUkAnswers,
  activePersonDraft,
  createDraft,
  draftReducer,
  taxYearsBefore,
  visibleIncomeYears,
  withoutYearErrors,
  type Draft,
} from '../lib/questionnaire';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import { spainModule as es } from '../lib/spain-module';
import { germanyModule as de } from '../lib/germany-module';
import { canadaModule as ca } from '../lib/canada-module';
import {
  deleteScenario,
  draftStorage,
  forgetDraft,
  readScenarios,
  saveBeforeShare,
  saveDraftFromShare,
  saveScenario,
} from '../lib/storage';
import { ukModule as uk } from '../lib/uk-module';
import { countryPath } from '../lib/site-countries';
import { unitedStatesSteps, type UsDraft } from '../lib/united-states-draft';
import { unitedStatesMachine } from '../lib/united-states-machine';
import { unitedStatesModule as us } from '../lib/united-states-module';
import { readWhatIfDraft, whatIfDraftHash } from '../lib/whatif';
import nzLegacyInputs from './fixtures/new-zealand-legacy-inputs.json';

// Components run outside React: hooks are answered by the mounted instance
// being rendered, and effects run when the test settles it.
interface Instance {
  state(initial: unknown): [unknown, (next: unknown) => void];
  ref(initial: unknown): { current: unknown };
  effect(fn: () => void | (() => void), deps?: readonly unknown[]): void;
}
const hooks: { current?: Instance } = {};
const mounted = new Set<() => void>();
const push = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => location.pathname,
  useRouter: () => ({ push }),
}));
vi.mock('react', async (original) => {
  const actual = await original<typeof import('react')>();
  return {
    ...actual,
    useState: (initial: unknown) => hooks.current!.state(initial),
    useReducer: (
      reducer: (draft: Draft, action: never) => Draft,
      arg: undefined,
      init: () => Draft,
    ) => {
      const [draft, setDraft] = hooks.current!.state(() => init());
      return [
        draft,
        (action: never) =>
          setDraft((previous: Draft) => reducer(previous, action)),
      ];
    },
    useRef: (initial: unknown) => hooks.current!.ref(initial),
    useEffect: (fn: () => void, deps?: unknown[]) =>
      hooks.current!.effect(fn, deps),
    useCallback: (fn: unknown, deps: unknown[]) => {
      const ref = hooks.current!.ref({ fn, deps }) as {
        current: { fn: unknown; deps: unknown[] };
      };
      if (deps.some((value, i) => !Object.is(ref.current.deps[i], value)))
        ref.current = { fn, deps };
      return ref.current.fn;
    },
    useMemo: (fn: () => unknown) => fn(),
  };
});
// Pages render in English unless a test switches the language.
const language = vi.hoisted(() => ({ locale: 'en' as 'en' | 'zh-CN' }));
vi.mock('../i18n/locale', async (original) => {
  const actual = await original<typeof import('../i18n/locale')>();
  const { t } = await import('../i18n');
  return {
    ...actual,
    useTranslation: () => ({
      locale: language.locale,
      setLocale: () => {},
      t: (key: Parameters<typeof t>[0]) => t(key, language.locale),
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
  const unmount = () => {
    effects.forEach(({ cleanup }) => cleanup?.());
    mounted.delete(unmount);
  };
  mounted.add(unmount);
  return {
    unmount,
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

const storage = new Map<string, string>();
const storageSize = () =>
  [...storage].reduce(
    (size, [key, value]) => size + key.length + value.length,
    0,
  );

function writeWithinQuota(key: string, value: string, quota: number) {
  const previous = storage.get(key);
  const growth =
    previous === undefined
      ? key.length + value.length
      : value.length - previous.length;
  if (growth > quota - storageSize())
    throw new DOMException('Full', 'QuotaExceededError');
  storage.set(key, value);
}

const comparisonPrefix = 'uk-immigration-comparison-v1-';
const comparisonKeys = () =>
  [...storage.keys()].filter((key) => key.startsWith(comparisonPrefix));
const comparisonId = (hash: string) =>
  new URLSearchParams(hash.slice(1)).get('compare');
const storageAPI = {
  get length() {
    return storage.size;
  },
  key: (index: number) => [...storage.keys()][index] ?? null,
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.delete(key),
};
const location = new URL('https://example.test/uk/result');
let windowEvents: EventTarget;
let documentEvents: EventTarget;
const focusMain = vi.fn();
beforeEach(() => {
  push.mockClear();
  focusMain.mockClear();
  storage.clear();
  location.pathname = '/uk/result';
  location.hash = '';
  location.search = '';
  vi.stubGlobal('localStorage', storageAPI);
  windowEvents = new EventTarget();
  documentEvents = new EventTarget();
  vi.stubGlobal('window', {
    location,
    addEventListener: windowEvents.addEventListener.bind(windowEvents),
    removeEventListener: windowEvents.removeEventListener.bind(windowEvents),
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    matchMedia: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }),
    history: {
      state: undefined as unknown,
      replaceState(state: unknown) {
        this.state = state;
      },
    },
  });
  vi.stubGlobal('document', {
    visibilityState: 'hidden',
    getElementById: () => ({
      focus: focusMain,
      scrollIntoView: vi.fn(),
      closest: () => null,
    }),
    addEventListener: documentEvents.addEventListener.bind(documentEvents),
    removeEventListener:
      documentEvents.removeEventListener.bind(documentEvents),
  });
});
afterEach(() => {
  for (const unmount of mounted) unmount();
  language.locale = 'en';
  vi.useRealTimers();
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
  page.unmount();
  return [status.props.children as ReactNode]
    .flat()
    .filter((part) => typeof part === 'string')
    .join('');
}

test('UK shared comparison returns to A after another tab saves B without replacing B or the legacy backup', () => {
  const a = otherDraft('1985-03-04');
  const b = otherDraft('1979-12-30');
  const hash = `#s=${encodeDraft(uk, a)}`;
  draftStorage(uk, otherDraft('1970-01-02'));
  const key = 'uk-immigration-scenarios-v1';
  const backup = JSON.stringify([
    {
      id: 'before-share',
      name: t('scenarios.beforeShare', 'en'),
      savedAt: '2026-12-02T12:00:00.000Z',
      draft: otherDraft('1971-01-02'),
    },
  ]);
  storage.set(key, backup);
  const { page } = openResultPage(hash);
  const [compare] = page.find(
    (element) => element.props.children === t('whatif.title', 'en'),
  );
  page.unmount();
  location.href = new URL(compare.props.href as string, location).href;
  const comparison = openComparison(uk);
  expect(
    comparison.view.find(
      (element) => element.props.children === t('share.viewing', 'en'),
    ),
  ).toHaveLength(1);
  const [back] = comparison.lab.find(
    (element) => element.props.children === t('whatif.back', 'en'),
  );
  draftStorage(uk, b);
  location.href = new URL(back.props.href as string, location).href;
  comparison.page.unmount();
  const returned = openResultPage(location.hash);
  const [result] = returned.page.find((element) => element.type === ResultView);
  expect(location.hash).toBe(hash);
  expect(result.props.draft).toEqual(decodeDraft(uk, encodeDraft(uk, a)));
  expect(draftStorage(uk).draft).toEqual(b);
  expect(storage.get(key)).toBe(backup);
  returned.page.unmount();
});

test.each([false, true])(
  'UK share rollback keeps another tab’s new scenario (previous backup: %s)',
  (previousBackup) => {
    const local = answered(2, { criminality: 'no', breach: 'no', debt: 'no' });
    const original = otherDraft('1971-01-02');
    const added = otherDraft('1980-01-02');
    const scenarioKey = 'uk-immigration-scenarios-v1';
    draftStorage(uk, local);
    if (previousBackup) saveBeforeShare(uk, 'Previous backup', original);
    const originalRecord = JSON.parse(storage.get(scenarioKey) ?? '[]')[0];
    const reads = vi.spyOn(localStorage, 'getItem');
    let scenarioReadsBeforeDraftWrite: number | undefined;
    let stagedBackup: unknown;
    let addedRecord: unknown;
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      if (key === 'uk-immigration-draft-v1') {
        scenarioReadsBeforeDraftWrite = reads.mock.calls.filter(
          ([key]) => key === scenarioKey,
        ).length;
        stagedBackup = JSON.parse(storage.get(scenarioKey)!).at(-1).draft;
        saveScenario(uk, 'Other tab', added);
        addedRecord = JSON.parse(storage.get(scenarioKey)!).at(-1);
        throw new DOMException('Unavailable', 'SecurityError');
      }
      storage.set(key, value);
    });

    expect(saveDraftFromShare(uk, 'Before share', otherDraft())).toEqual({
      available: false,
    });
    expect(scenarioReadsBeforeDraftWrite).toBe(1);
    expect(stagedBackup).toEqual(local);
    expect(draftStorage(uk).draft).toEqual(local);
    expect(addedRecord).toMatchObject({ name: 'Other tab' });
    expect(JSON.parse(storage.get(scenarioKey)!)).toEqual(
      previousBackup ? [originalRecord, addedRecord] : [addedRecord],
    );
    expect(readScenarios(uk).scenarios.at(-1)?.draft).toEqual(added);
  },
);

test.each([
  { larger: false, failDraft: true },
  { larger: true, failDraft: true },
  { larger: false, failDraft: false },
  { larger: true, failDraft: false },
])(
  'UK share preserves concurrent scenario edits (larger new backup: $larger, draft write fails: $failDraft)',
  ({ larger, failDraft }) => {
    const small = answered(2, { criminality: 'no', breach: 'no', debt: 'no' });
    const large = otherDraft('1971-01-02');
    const local = larger ? large : small;
    const old = larger ? small : large;
    const next = otherDraft('1990-01-02');
    next.timeline.episodes!.push({
      route: 'STUDENT',
      role: 'MAIN',
      validFrom: '2019-01-01',
      validTo: '2020-12-31',
    });
    const scenarioKey = 'uk-immigration-scenarios-v1';
    const draftKey = 'uk-immigration-draft-v1';
    const quota = 30_000;
    const filler = 'other-tab-filler';
    draftStorage(uk, local);
    const previousDraft = storage.get(draftKey);
    saveBeforeShare(uk, 'Same backup name', old);
    const originalRecord = JSON.parse(storage.get(scenarioKey)!)[0];
    const [toDelete] = saveScenario(
      uk,
      'Delete in other tab',
      otherDraft(),
    ).scenarios.slice(-1);
    let addedRecord: unknown;
    let draftAttempts = 0;
    const write = vi
      .spyOn(localStorage, 'setItem')
      .mockImplementation((key, value) => {
        if (key === draftKey && draftAttempts++ === 0) {
          expect(value.length).toBeGreaterThan(previousDraft!.length);
          expect(deleteScenario(uk, toDelete.id).available).toBe(true);
          expect(
            saveScenario(uk, 'Add in other tab', otherDraft()).available,
          ).toBe(true);
          addedRecord = JSON.parse(storage.get(scenarioKey)!).at(-1);
          expect(readScenarios(uk).scenarios[0].draft).toEqual(old);
          if (!failDraft) writeWithinQuota(key, value, quota);
          writeWithinQuota(
            filler,
            'x'.repeat(quota - storageSize() - filler.length),
            quota,
          );
          expect(storageSize()).toBe(quota);
          if (!failDraft) return;
        }
        if (key === draftKey && failDraft)
          throw new DOMException('Full', 'QuotaExceededError');
        writeWithinQuota(key, value, quota);
      });

    expect(saveDraftFromShare(uk, 'Same backup name', next)).toEqual({
      available: !failDraft,
    });
    expect(write.mock.calls.filter(([key]) => key === draftKey)).toHaveLength(
      failDraft ? 2 : 1,
    );
    write.mockRestore();
    expect(storageSize()).toBeLessThan(quota);
    expect(addedRecord).toMatchObject({ name: 'Add in other tab' });
    expect(JSON.parse(storage.get(scenarioKey)!)).toEqual([
      failDraft
        ? originalRecord
        : expect.objectContaining({ id: 'before-share', draft: local }),
      addedRecord,
    ]);
    expect(draftStorage(uk).draft).toEqual(failDraft ? local : next);
    if (failDraft) expect(storage.get(draftKey)).toBe(previousDraft);
  },
);

test.each([
  'coexist',
  'replace before backup write',
  'replace before draft write',
  'draft write refused',
] as const)('UK share fits at quota through %s', (path) => {
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] });
  const local = otherDraft('1975-01-02');
  const next = otherDraft('1990-01-02');
  const old = otherDraft('1970-01-02');
  const draftKey = 'uk-immigration-draft-v1';
  const scenarioKey = 'uk-immigration-scenarios-v1';
  draftStorage(uk, local);
  saveBeforeShare(uk, 'Old backup', old);
  saveScenario(uk, 'Other scenario', old);
  const [, otherScenario] = JSON.parse(storage.get(scenarioKey)!);
  const stale = whatIfDraftHash(us, us.createDraft());
  const staleKey = `us-immigration-comparison-v${us.version}-${comparisonId(stale)}`;
  const staleRecord = storage.get(staleKey);
  expect(staleRecord).toBeDefined();
  vi.setSystemTime(new Date('2026-12-02T12:15:00Z'));
  const active = whatIfDraftHash(uk, next);
  const activeKey = comparisonPrefix + comparisonId(active);
  // Reserve just enough room for the selected write path.
  const pendingOverhead = '-pending-'.length + 36;
  const backupBytes =
    JSON.stringify({
      id: 'before-share',
      name: 'Old backup',
      savedAt: new Date().toISOString(),
      draft: local,
    }).length +
    pendingOverhead +
    1;
  const nextDraft =
    path === 'replace before draft write'
      ? {
          ...next,
          timeline: {
            ...next.timeline,
            episodes: [...next.timeline.episodes, next.timeline.episodes[0]],
          },
        }
      : next;
  const headroom = {
    coexist: backupBytes + 100,
    'replace before backup write': 0,
    'replace before draft write': backupBytes,
    'draft write refused': 0,
  }[path];
  const fails = path === 'draft write refused';
  const originalScenarios = storage.get(scenarioKey);
  const quota = storageSize() + headroom;
  const beforeDraftWrites: string[][] = [];
  vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
    if (key === draftKey) {
      beforeDraftWrites.push(
        JSON.parse(storage.get(scenarioKey)!).map(
          ({ id }: { id: string }) => id,
        ),
      );
      if (fails) throw new DOMException('Full', 'QuotaExceededError');
    }
    writeWithinQuota(key, value, quota);
  });

  expect(saveDraftFromShare(uk, 'Old backup', nextDraft)).toEqual({
    available: !fails,
  });
  expect(draftStorage(uk).draft).toEqual(fails ? local : nextDraft);
  expect(readScenarios(uk).scenarios.map(({ draft }) => draft)).toEqual([
    fails ? old : local,
    old,
  ]);
  expect(JSON.parse(storage.get(scenarioKey)!)[1]).toEqual(otherScenario);
  expect(storage.has(activeKey)).toBe(true);
  expect(storage.get(staleKey)).toBe(staleRecord);
  if (fails) expect(storage.get(scenarioKey)).toBe(originalScenarios);
  const staged = path === 'coexist' || path === 'replace before draft write';
  expect(
    beforeDraftWrites[0].some((id) => id.startsWith('before-share-pending-')),
  ).toBe(staged);
  expect(beforeDraftWrites.map((ids) => ids.length)).toEqual(
    path === 'replace before draft write' ? [3, 2] : staged ? [3] : [2],
  );
});

test.each([false, true])(
  'another tab leaves a fresh staged UK backup alone (draft unchanged: %s)',
  async (unchanged) => {
    vi.resetModules();
    const otherTab = await import('../lib/storage');
    const draftKey = 'uk-immigration-draft-v1';
    const scenarioKey = 'uk-immigration-scenarios-v1';
    const local = otherDraft('1975-01-02');
    const next = unchanged ? local : otherDraft('1990-01-02');
    const old = otherDraft('1970-01-02');
    draftStorage(uk, local);
    saveBeforeShare(uk, 'Old backup', old);
    let readWhileStaged = false;
    vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      storage.set(key, value);
      if (key === scenarioKey && value.includes('before-share-pending-')) {
        expect(storage.get(draftKey)).toBe(JSON.stringify(local));
        expect(otherTab.readScenarios(uk).scenarios[0].draft).toEqual(old);
        expect(storage.get(scenarioKey)).toBe(value);
        readWhileStaged = true;
      }
    });

    expect(saveDraftFromShare(uk, 'New backup', next)).toEqual({
      available: true,
    });
    expect(readWhileStaged).toBe(true);
    expect(otherTab.draftStorage(uk).draft).toEqual(next);
    expect(otherTab.matchesStoredDraft(uk, next)).toBe(true);
    expect(otherTab.readScenarios(uk).scenarios).toMatchObject([
      { id: 'before-share', name: 'New backup', draft: local },
    ]);
    expect(storage.get(scenarioKey)).not.toContain('before-share-pending-');
  },
);

test.each(
  [false, true].flatMap((committed) =>
    ['read', 'submit', 'edit', 'edit while cleanup refused'].map((recover) => ({
      committed,
      recover,
    })),
  ),
)(
  'UK share recovers a refused cleanup on $recover (draft committed: $committed)',
  async ({ committed, recover }) => {
    const now = new Date('2026-12-02T12:00:00Z');
    vi.useFakeTimers({ now, toFake: ['Date'] });
    const draftKey = 'uk-immigration-draft-v1';
    const scenarioKey = 'uk-immigration-scenarios-v1';
    const local = otherDraft('1975-01-02');
    const next = otherDraft('1990-01-02');
    const old = otherDraft('1970-01-02');
    const edited = otherDraft('1995-01-02');
    draftStorage(uk, local);
    saveBeforeShare(uk, 'Old backup', old);
    saveScenario(uk, 'Other scenario', old);
    let draftAttempted = false;
    const write = vi
      .spyOn(localStorage, 'setItem')
      .mockImplementation((key, value) => {
        if (key === draftKey) {
          draftAttempted = true;
          if (!committed)
            throw new DOMException('Unavailable', 'SecurityError');
        } else if (key === scenarioKey && draftAttempted) {
          throw new DOMException('Unavailable', 'SecurityError');
        }
        storage.set(key, value);
      });

    expect(saveDraftFromShare(uk, 'New backup', next)).toEqual({
      available: committed,
    });
    expect(draftStorage(uk).draft).toEqual(committed ? next : local);
    const staged = JSON.parse(storage.get(scenarioKey)!);
    expect(staged).toHaveLength(3);
    const pendingId = staged.at(-1).id;
    expect(pendingId).toMatch(/^before-share-pending-/);
    expect(JSON.parse(storage.get(draftKey)!).beforeShareCommit).toBe(
      committed ? pendingId : undefined,
    );
    write.mockRestore();

    // Another tab or a reload has no in-memory write outcome to consult.
    vi.resetModules();
    const reloaded = await import('../lib/storage');
    const edit = recover.startsWith('edit');
    if (edit) {
      if (recover === 'edit while cleanup refused') {
        vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
          if (key === scenarioKey)
            throw new DOMException('Unavailable', 'SecurityError');
          storage.set(key, value);
        });
      }
      expect(reloaded.draftStorage(uk, edited).available).toBe(true);
      expect(reloaded.draftStorage(uk).draft).toEqual(edited);
      expect(reloaded.matchesStoredDraft(uk, edited)).toBe(true);
      expect(JSON.parse(storage.get(draftKey)!).beforeShareCommit).toBe(
        committed && recover === 'edit while cleanup refused'
          ? pendingId
          : undefined,
      );
      vi.restoreAllMocks();
    }
    if (!committed) {
      expect(reloaded.readScenarios(uk).scenarios[0].draft).toEqual(old);
      expect(storage.get(scenarioKey)).toContain('before-share-pending-');
    }
    // Only expired, unmarked records can be collected by another tab.
    vi.setSystemTime(now.getTime() + 11 * 60_000);
    if (recover === 'submit') {
      const retry = vi
        .spyOn(localStorage, 'setItem')
        .mockImplementation((key, value) => {
          if (key === draftKey)
            throw new DOMException('Unavailable', 'SecurityError');
          storage.set(key, value);
        });
      expect(
        reloaded.saveDraftFromShare(uk, 'Retry backup', otherDraft()),
      ).toEqual({ available: false });
      retry.mockRestore();
      expect(storage.get(scenarioKey)).not.toContain('before-share-pending-');
    }
    expect(
      reloaded
        .readScenarios(uk)
        .scenarios.map(({ id, name, draft }) => ({ id, name, draft })),
    ).toEqual([
      {
        id: 'before-share',
        name: committed ? 'New backup' : 'Old backup',
        draft: committed ? local : old,
      },
      { id: expect.any(String), name: 'Other scenario', draft: old },
    ]);
    expect(storage.get(scenarioKey)).not.toContain('before-share-pending-');
    expect(reloaded.draftStorage(uk).draft).toEqual(
      edit ? edited : committed ? next : local,
    );
  },
);

test.each([
  'success',
  'backup full',
  'draft full',
  'draft full without backup',
])(
  'editing a UK share keeps the latest local draft until explicit submission (%s)',
  (outcome) => {
    const shared = otherDraft('1985-03-04');
    const local = answered(2, { criminality: 'no', breach: 'no', debt: 'no' });
    draftStorage(uk, otherDraft('1970-01-02'));
    const { page } = openResultPage(`#s=${encodeDraft(uk, shared)}`);
    const [edit] = page.find(
      (element) => element.props.children === t('result.edit', 'en'),
    );
    (edit.props.onNavigate as () => void)();
    location.href = new URL(edit.props.href as string, location).href;
    page.unmount();

    let editing = mount(UkSimulatePage);
    editing.settle();
    const formStatus = (key: Parameters<typeof t>[0]) =>
      editing.find(
        (element) =>
          element.props.role === 'status' &&
          element.props.children === t(key, 'en'),
      );
    expect(formStatus('form.editResult')).toHaveLength(1);
    const submit = () => {
      const [form] = editing.find((element) => element.type === 'form');
      (form.props.onSubmit as (event: { preventDefault: () => void }) => void)({
        preventDefault() {},
      });
      editing.settle();
    };
    for (let i = 0; i < 8; i++) submit();
    expect(push).not.toHaveBeenCalled();
    expect(readScenarios(uk).scenarios).toEqual([]);
    expect(draftStorage(uk).draft?.timeline.dateOfBirth).toBe('1970-01-02');
    editing.unmount();
    editing = mount(UkSimulatePage);
    editing.settle();
    expect(
      editing.find(
        (element) => element.props.children === t('form.results', 'en'),
      ),
    ).toHaveLength(1);

    // This save comes from another tab while the share editor is open.
    draftStorage(uk, local);
    const scenarioKey = 'uk-immigration-scenarios-v1';
    if (outcome !== 'draft full without backup')
      saveBeforeShare(uk, 'Previous backup', otherDraft('1971-01-02'));
    const previousScenarios = storage.get(scenarioKey);
    if (outcome !== 'success') {
      const blocked = outcome === 'backup full' ? 'scenarios' : 'draft';
      vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
        if (key.includes(blocked))
          throw new DOMException('Full', 'QuotaExceededError');
        storage.set(key, value);
      });
    }
    submit();
    if (outcome === 'success') {
      expect(push).toHaveBeenCalledWith(countryPath('uk', 'result'));
      expect(draftStorage(uk).draft).toEqual(
        decodeDraft(uk, encodeDraft(uk, shared)),
      );
      expect(readScenarios(uk).scenarios).toMatchObject([
        { id: 'before-share', draft: local },
      ]);
    } else {
      // Task 203: a failed save still opens this result, as a link.
      const [[opened]] = push.mock.calls as string[][];
      const link = `${countryPath('uk', 'result')}#s=`;
      expect(opened.startsWith(link)).toBe(true);
      expect(decodeDraft(uk, opened.slice(link.length))).toEqual(
        decodeDraft(uk, encodeDraft(uk, shared)),
      );
      expect(formStatus('form.storageUnavailable')).toHaveLength(1);
      expect(draftStorage(uk).draft).toEqual(local);
      expect(storage.get(scenarioKey)).toBe(previousScenarios);
    }
    editing.unmount();
  },
);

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
  'loading a legacy backup of an unfinished draft (%s) restores it where it was (review129-4 #1)',
  (_, local) => {
    saveBeforeShare(uk, t('scenarios.beforeShare', 'en'), local);
    const current = otherDraft('1979-12-30');
    draftStorage(uk, current);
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
    expect(draftStorage(uk).draft).toEqual(current);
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

test('opening A, B, A on the same UK result keeps the existing backup and shows each link', () => {
  const local = answered(2, { criminality: 'no', breach: 'no', debt: 'no' });
  draftStorage(uk, local);
  const legacy = answered(1, { criminality: 'no', breach: '', debt: '' });
  saveBeforeShare(uk, t('scenarios.beforeShare', 'en'), legacy);
  const first = otherDraft('1985-03-04');
  const { page, scenarios, loadBackup, backupLink } = openResultPage(
    `#s=${encodeDraft(uk, first)}`,
  );
  const next = otherDraft('1979-12-30');
  for (const draft of [first, next, first]) {
    location.hash = `#s=${encodeDraft(uk, draft)}`;
    windowEvents.dispatchEvent(new Event('popstate'));
    windowEvents.dispatchEvent(new Event('hashchange'));
    page.settle();
    const [shown] = page.find((element) => element.type === ResultView);
    expect(shown.props.draft).toEqual(decodeDraft(uk, encodeDraft(uk, draft)));
    expect(draftStorage(uk).draft).toEqual(local);
    expect(readScenarios(uk).scenarios[0].draft).toEqual(legacy);
  }
  scenarios.settle();
  expect(backupLink()).toHaveLength(1);
  loadBackup();
  expect(draftStorage(uk).draft).toEqual(legacy);
  page.unmount();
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
  saveBeforeShare(uk, t('scenarios.beforeShare', 'en'), local);
  const { loadBackup, page } = openResultPage(
    `#s=${encodeDraft(uk, otherDraft())}`,
  );
  loadBackup();
  expect(draftStorage(uk).draft).toEqual(local);
  const [shown] = page.find((element) => element.props.result !== undefined);
  expect(shown).toBeDefined();
});

test('viewing a link never attempts to save its draft or a backup (review129-5 risk 1)', () => {
  const local = answered(2, { criminality: 'no', breach: 'no', debt: 'no' });
  draftStorage(uk, local);
  const before = storage.get('uk-immigration-draft-v1');
  const write = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  const page = readPageResult(uk, 'en', encodeDraft(uk, otherDraft()));
  expect(page.result).toBeDefined();
  expect(page.kept).toBe(true);
  expect(page.backedUp).toBeUndefined();
  expect(notice(`#s=${encodeDraft(uk, otherDraft())}`)).toBe(
    t('share.viewing', 'en'),
  );
  expect(storage.get('uk-immigration-draft-v1')).toBe(before);
  expect(write).not.toHaveBeenCalled();
  expect(readScenarios(uk).scenarios).toEqual([]);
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

const earningsId = 'ES-EARNINGS-3Y';
function checkStatus(result: CountryResult | undefined, id: string) {
  return result?.columns
    .flatMap(({ pathways }) => pathways)
    .flatMap(({ checks }) => checks)
    .find((check) => check.id === id)?.status;
}

function sameVisibleEarningsDrafts() {
  const beforeDate = '2026-04-06';
  const draft = { ...otherDraft(), simulationDate: beforeDate };
  const parameters = earnedSettlement2026_11.values;
  draft.timeline.incomeYears = visibleIncomeYears(draft).map((row, index) => ({
    ...row,
    earnings:
      index < parameters.bestYears3Year.value.required
        ? parameters.earningsThreshold3Year.value
        : 0,
  }));
  const hiddenYear = draft.timeline.incomeYears[0].taxYear;
  const shown = { ...draft, simulationDate: '2026-04-05' };
  const other = structuredClone(shown);
  other.timeline.incomeYears[0].earnings = 0;
  const encoded = encodeDraft(uk, shown);
  expect(encodeDraft(uk, other)).toBe(encoded);
  return { shown, other, encoded, beforeDate, hiddenYear };
}

test('the same local comparison link reopens its original draft after another draft with the same visible answers is saved', () => {
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] });
  const { shown, other, beforeDate } = sameVisibleEarningsDrafts();
  draftStorage(uk, shown);
  const { page } = openResultPage('');
  const [compare] = page.find(
    (element) => element.props.children === t('whatif.title', 'en'),
  );
  const hash = new URL(compare.props.href as string, location).hash;
  const status = (draft: Draft) =>
    checkStatus(
      uk.run({ ...draft, simulationDate: beforeDate }, 'en'),
      earningsId,
    );

  expect(status(readWhatIfDraft(uk, hash).draft!)).toBe('MET');
  draftStorage(uk, other);
  const otherHash = whatIfDraftHash(uk, other);
  expect(otherHash).not.toBe(hash);
  const saved = [...storage];
  expect(status(readWhatIfDraft(uk, hash).draft!)).toBe('MET');
  expect(status(readWhatIfDraft(uk, otherHash).draft!)).toBe('NOT_MET');
  expect(status(readWhatIfDraft(uk, hash).draft!)).toBe('MET');
  expect([...storage]).toEqual(saved);
});

test.each([
  'another browser',
  'legacy draft link',
  'public share link',
] as const)(
  'a comparison from %s uses only its link and cannot reshare a local hidden answer',
  async (source) => {
    const { shown, other, encoded, beforeDate, hiddenYear } =
      sameVisibleEarningsDrafts();
    const hash =
      source === 'another browser'
        ? whatIfDraftHash(uk, shown)
        : source === 'legacy draft link'
          ? `#draft=${encoded}`
          : `#s=${encoded}`;
    storage.clear();
    draftStorage(uk, other);
    const saved = [...storage];
    location.href = new URL(countryPath('uk', 'whatif') + hash, location).href;
    const { comparison, lab, controls } = openComparison(uk);
    expect(comparison.props.draft).toEqual(decodeDraft(uk, encoded));
    (
      controls().update as (patch: {
        simulationDate: string;
        sameIncome: boolean;
      }) => void
    )({
      simulationDate: beforeDate,
      // The hidden year stays blank, not taken as the year before.
      sameIncome: false,
    });
    lab.settle();
    const [share] = lab.find((element) => element.type === ShareLink);
    const draft = share.props.draft as Draft;
    expect(checkStatus(uk.run(draft, 'en'), earningsId)).toBe('UNKNOWN');
    const writeText = vi.fn<(url: string) => Promise<void>>(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const sharing = mount(() => ShareLink({ country: uk, draft }));
    sharing.settle();
    const [copy] = sharing.find(
      (element) => element.props.children === t('share.copy', 'en'),
    );
    await (copy.props.onClick as () => Promise<void>)();
    const shared = new URL(writeText.mock.calls[0][0]);
    expect(shared.hash).toMatch(/^#s=[\w-]+$/);
    const sharedDraft = decodeDraft(uk, shared.hash.slice('#s='.length))!;
    expect(
      sharedDraft.timeline.incomeYears.find((row) => row.taxYear === hiddenYear)
        ?.earnings,
    ).toBeUndefined();
    expect([...storage]).toEqual(saved);
  },
);

test.each(['#draft=', '#s='])(
  'opening an unrelated Spanish link (%s) never reads or migrates the old local draft',
  (prefix) => {
    const old = { ...es.createDraft(), simulationDate: '2026-11-23' };
    const legacy: Partial<typeof old> = { ...old };
    delete legacy.longTermCard;
    const key = 'es-immigration-draft-v1';
    storage.set(key, JSON.stringify(legacy));
    const saved = [...storage];
    const shown = { ...old, simulationDate: '2026-11-24' };
    const encoded = encodeDraft(es, shown);
    const getItem = vi.spyOn(localStorage, 'getItem');
    expect(readWhatIfDraft(es, prefix + encoded).draft?.simulationDate).toBe(
      shown.simulationDate,
    );
    expect(getItem).not.toHaveBeenCalledWith(key);
    expect([...storage]).toEqual(saved);
    expect(draftStorage(es).draft?.longTermCard).toEqual({});
    expect([...storage]).not.toEqual(saved);
  },
);

test('invalid comparison links stay empty while a direct visit reads the local draft', () => {
  draftStorage(uk, otherDraft());
  expect(readWhatIfDraft(uk, '#draft=invalid').draft).toBeUndefined();
  expect(readWhatIfDraft(uk, '').draft?.timeline.dateOfBirth).toBe(
    '1985-03-04',
  );
});

function openComparison<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
) {
  const route = WhatIfPageContent({ country });
  const page = mount(() =>
    (route.type as (props: typeof route.props) => ReactNode)(route.props),
  );
  page.settle();
  const [comparison] = page.find((element) => element.type === WhatIfView);
  const view = mount(() =>
    WhatIfView(comparison.props as Parameters<typeof WhatIfView<D, K>>[0]),
  );
  view.settle();
  const [content] = view.find((element) => element.props.before !== undefined);
  const lab = mount(() =>
    (content.type as (props: typeof content.props) => ReactNode)(content.props),
  );
  lab.settle();
  const controls = () =>
    lab.find((element) => element.type === country.whatif.Controls)[0].props;
  return { page, comparison, view, lab, controls };
}

test('reloading the same local result refreshes and reuses its full snapshot', () => {
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] });
  const { shown } = sameVisibleEarningsDrafts();
  draftStorage(uk, shown);
  const reload = () => {
    const { page } = openResultPage('');
    const [link] = page.find(
      (element) => element.props.children === t('whatif.title', 'en'),
    );
    page.unmount();
    return new URL(link.props.href as string, location).hash;
  };
  const hash = reload();
  const writes = vi.spyOn(localStorage, 'setItem');
  vi.setSystemTime(new Date('2026-12-02T12:15:00Z'));
  expect(reload()).toBe(hash);
  expect(comparisonKeys()).toEqual([comparisonPrefix + comparisonId(hash)]);
  expect(writes).toHaveBeenCalledTimes(1);
  expect(JSON.parse(storage.get(comparisonKeys()[0])!).savedAt).toBe(
    Date.now(),
  );
  expect(reload()).toBe(hash);
  expect(writes).toHaveBeenCalledTimes(1);
  expect(readWhatIfDraft(uk, hash).draft).toEqual(shown);
});

test('comparison quota rejection evicts the oldest eligible snapshot and retries once', () => {
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] });
  const old = whatIfDraftHash(uk, otherDraft('1970-01-02'));
  const recent = whatIfDraftHash(uk, otherDraft('1980-01-02'));
  const { shown } = sameVisibleEarningsDrafts();
  vi.setSystemTime(new Date('2026-12-02T12:15:00Z'));
  const writes = vi
    .spyOn(localStorage, 'setItem')
    .mockImplementation((key, value) => {
      if (comparisonKeys().length === 2)
        throw new DOMException('Full', 'QuotaExceededError');
      storage.set(key, value);
    });
  const hash = whatIfDraftHash(uk, shown);
  expect(writes).toHaveBeenCalledTimes(2);
  expect(comparisonKeys()).toEqual([
    comparisonPrefix + comparisonId(recent),
    comparisonPrefix + comparisonId(hash),
  ]);
  expect(storage.has(comparisonPrefix + comparisonId(old))).toBe(false);
  expect(readWhatIfDraft(uk, hash).draft).toEqual(shown);
});

test.each([false, true])(
  'snapshot cleanup keeps the result page’s displayed link (quota rejection: %s)',
  (quotaRejection) => {
    vi.useFakeTimers({
      now: new Date('2026-12-02T12:00:00Z'),
      toFake: ['Date'],
    });
    const { shown } = sameVisibleEarningsDrafts();
    draftStorage(uk, shown);
    const { page } = openResultPage('');
    const displayedLink = () => {
      const [link] = page.find(
        (element) => element.props.children === t('whatif.title', 'en'),
      );
      return new URL(link.props.href as string, location).hash;
    };
    const displayed = displayedLink();
    const key = (hash: string) => comparisonPrefix + comparisonId(hash);
    const otherKeys = Array.from({ length: 5 }, (_, i) =>
      key(whatIfDraftHash(uk, otherDraft(`1980-01-0${i + 1}`))),
    );
    expect(comparisonKeys()).toEqual([key(displayed), ...otherKeys]);
    const unrelatedKey =
      'jp-immigration-comparison-v1-' + comparisonId(displayed);
    storage.set(unrelatedKey, storage.get(key(displayed))!);
    vi.setSystemTime(new Date('2026-12-02T12:15:00Z'));
    if (quotaRejection) {
      vi.spyOn(localStorage, 'setItem').mockImplementation((entry, value) => {
        if (entry.startsWith(comparisonPrefix) && comparisonKeys().length === 6)
          throw new DOMException('Full', 'QuotaExceededError');
        storage.set(entry, value);
      });
    }
    const next = otherDraft('1990-01-02');
    draftStorage(uk, next);
    const [saved] = page.find((element) => element.type === SavedScenarios);
    (saved.props.onLoad as (draft: Draft) => void)(next);
    page.settle();
    expect(comparisonKeys()).toEqual([
      key(displayed),
      ...otherKeys.slice(1),
      key(displayedLink()),
    ]);
    expect(readWhatIfDraft(uk, displayed).draft).toEqual(shown);
    expect(readWhatIfDraft(uk, displayedLink()).draft).toEqual(next);
    expect(storage.has(unrelatedKey)).toBe(true);
    page.unmount();
  },
);

test.each([false, true])(
  'another tab protects a snapshot it reopened (quota rejection: %s)',
  (quotaRejection) => {
    vi.useFakeTimers({
      now: new Date('2026-12-02T12:00:00Z'),
      toFake: ['Date'],
    });
    const { shown, beforeDate } = sameVisibleEarningsDrafts();
    const hash = whatIfDraftHash(uk, shown);
    const key = comparisonPrefix + comparisonId(hash);
    const stale = Array.from(
      { length: 5 },
      (_, i) =>
        comparisonPrefix +
        comparisonId(whatIfDraftHash(uk, otherDraft(`1980-01-0${i + 1}`))),
    );
    const before = JSON.parse(storage.get(key)!);
    vi.setSystemTime(new Date('2026-12-02T12:15:00Z'));
    expect(readWhatIfDraft(uk, hash).draft).toEqual(shown);
    expect(JSON.parse(storage.get(key)!)).toEqual({
      ...before,
      savedAt: Date.now(),
    });

    const writes = vi
      .spyOn(localStorage, 'setItem')
      .mockImplementation((entry, value) => {
        if (quotaRejection && comparisonKeys().length === 6)
          throw new DOMException('Full', 'QuotaExceededError');
        storage.set(entry, value);
      });
    const recent = whatIfDraftHash(uk, otherDraft('1990-01-02'));
    expect(writes).toHaveBeenCalledTimes(quotaRejection ? 2 : 1);
    expect(comparisonKeys()).toEqual([
      key,
      ...stale.slice(1),
      comparisonPrefix + comparisonId(recent),
    ]);
    const status = () =>
      checkStatus(
        uk.run(
          { ...readWhatIfDraft(uk, hash).draft!, simulationDate: beforeDate },
          'en',
        ),
        earningsId,
      );
    expect(status()).toBe('MET');

    writes.mockRestore();
    vi.setSystemTime(new Date('2026-12-02T12:30:00Z'));
    for (let i = 1; i <= 5; i++)
      whatIfDraftHash(uk, otherDraft(`1991-01-0${i}`));
    expect(comparisonKeys()).toHaveLength(6);
    expect(storage.has(key)).toBe(false);
    expect(status()).toBe('UNKNOWN');
  },
);

test.each(['result', 'whatif'])(
  'an open %s renews its snapshot until the page closes',
  (route) => {
    vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z') });
    Object.assign(window, { setInterval, clearInterval });
    const { shown, beforeDate } = sameVisibleEarningsDrafts();
    draftStorage(uk, shown);
    const hash = whatIfDraftHash(uk, shown);
    const key = comparisonPrefix + comparisonId(hash);
    const others = Array.from({ length: 5 }, (_, i) =>
      whatIfDraftHash(uk, otherDraft(`1980-01-0${i + 1}`)),
    );
    const { page } =
      route === 'result'
        ? openResultPage('')
        : ((location.hash = hash), openComparison(uk));

    vi.advanceTimersByTime(15 * 60_000);
    whatIfDraftHash(uk, otherDraft('1990-01-02'));
    expect(storage.has(comparisonPrefix + comparisonId(others[0]))).toBe(false);
    expect(storage.has(key)).toBe(true);
    expect(
      checkStatus(
        uk.run(
          { ...readWhatIfDraft(uk, hash).draft!, simulationDate: beforeDate },
          'en',
        ),
        earningsId,
      ),
    ).toBe('MET');

    page.unmount();
    vi.advanceTimersByTime(15 * 60_000);
    for (let i = 1; i <= 6; i++)
      whatIfDraftHash(uk, otherDraft(`1991-01-0${i}`));
    expect(storage.has(key)).toBe(false);
    expect(
      checkStatus(
        uk.run(
          { ...readWhatIfDraft(uk, hash).draft!, simulationDate: beforeDate },
          'en',
        ),
        earningsId,
      ),
    ).toBe('UNKNOWN');
  },
);

test('quota retry skips a just-read legacy snapshot even if renewing it failed', () => {
  const { shown, encoded, beforeDate } = sameVisibleEarningsDrafts();
  const hash = whatIfDraftHash(uk, shown);
  const key = comparisonPrefix + comparisonId(hash);
  storage.set(key, JSON.stringify({ encoded, draft: shown }));
  const stale =
    comparisonPrefix +
    comparisonId(whatIfDraftHash(uk, otherDraft('1970-01-02')));
  vi.useFakeTimers({
    now: new Date(Date.now() + 15 * 60_000),
    toFake: ['Date'],
  });
  const write = vi
    .spyOn(localStorage, 'setItem')
    .mockImplementation((entry, value) => {
      if (entry === key) throw new DOMException('Unavailable', 'SecurityError');
      if (comparisonKeys().length === 2)
        throw new DOMException('Full', 'QuotaExceededError');
      storage.set(entry, value);
    });
  expect(readWhatIfDraft(uk, hash).draft).toEqual(shown);
  expect(write).toHaveBeenCalledTimes(1);
  whatIfDraftHash(uk, otherDraft('1990-01-02'));
  expect(storage.has(stale)).toBe(false);
  expect(storage.has(key)).toBe(true);
  expect(
    checkStatus(
      uk.run(
        { ...readWhatIfDraft(uk, hash).draft!, simulationDate: beforeDate },
        'en',
      ),
      earningsId,
    ),
  ).toBe('MET');
});

test('a comparison renews its snapshot as soon as its tab becomes visible', () => {
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] });
  const { shown } = sameVisibleEarningsDrafts();
  location.hash = whatIfDraftHash(uk, shown);
  const key = comparisonPrefix + comparisonId(location.hash);
  const { page } = openComparison(uk);
  vi.setSystemTime(new Date('2026-12-02T12:15:00Z'));
  expect(JSON.parse(storage.get(key)!).savedAt).toBeLessThan(Date.now());
  Object.defineProperty(document, 'visibilityState', { value: 'visible' });
  documentEvents.dispatchEvent(new Event('visibilitychange'));
  expect(JSON.parse(storage.get(key)!).savedAt).toBe(Date.now());
  page.unmount();
});

test.each(['before', 'after'])(
  'another tab can write at quota when it opens %s the failed legacy snapshot renewal',
  async (opened) => {
    type Renewal = { key: string; at: number };
    const channels: Channel[] = [];
    class Channel {
      onmessage?: (event: { data: Renewal }) => void;
      constructor() {
        channels.push(this);
      }
      postMessage(data: Renewal) {
        for (const channel of channels)
          if (channel !== this) channel.onmessage?.({ data });
      }
    }
    window.BroadcastChannel = Channel as unknown as typeof BroadcastChannel;
    vi.resetModules();
    const reader = await import('../lib/whatif');
    vi.resetModules();
    const { shown, encoded } = sameVisibleEarningsDrafts();
    const hash = reader.whatIfDraftHash(uk, shown);
    const key = comparisonPrefix + comparisonId(hash);
    storage.set(key, JSON.stringify({ encoded, draft: shown }));
    const stale =
      comparisonPrefix +
      comparisonId(reader.whatIfDraftHash(uk, otherDraft('1970-01-02')));
    vi.useFakeTimers({
      now: new Date(Date.now() + 15 * 60_000),
      toFake: ['Date'],
    });
    vi.spyOn(localStorage, 'setItem').mockImplementation((entry, value) => {
      if (entry === key) throw new DOMException('Unavailable', 'SecurityError');
      if (comparisonKeys().length === 2)
        throw new DOMException('Full', 'QuotaExceededError');
      storage.set(entry, value);
    });
    if (opened === 'after')
      expect(reader.readWhatIfDraft(uk, hash).draft).toEqual(shown);
    const writer = await import('../lib/whatif');
    writer.listenForComparisonRenewals();
    if (opened === 'before')
      expect(reader.readWhatIfDraft(uk, hash).draft).toEqual(shown);
    expect(channels).toHaveLength(2);
    writer.whatIfDraftHash(uk, otherDraft('1990-01-02'));
    expect(storage.has(key)).toBe(true);
    expect(storage.has(stale)).toBe(false);
    expect(reader.readWhatIfDraft(uk, hash).draft).toEqual(shown);
    // Once the reading tab stops renewing, the startup grace also expires.
    vi.setSystemTime(new Date(Date.now() + 11 * 60_000));
    expect(
      comparisonId(writer.whatIfDraftHash(uk, otherDraft('1990-01-03'))),
    ).not.toBeNull();
    expect(storage.has(key)).toBe(false);
  },
);

test.each([false, true])(
  'a fresh tab saves a full snapshot when only legacy snapshots are reclaimable (quota rejection: %s)',
  async (quotaRejection) => {
    vi.resetModules();
    const writer = await import('../lib/whatif');
    const { shown, other: next, encoded } = sameVisibleEarningsDrafts();
    const keys = Array.from(
      { length: 6 },
      (_, i) => `${comparisonPrefix}00000000-0000-0000-0000-00000000000${i}`,
    );
    for (const key of keys)
      storage.set(key, JSON.stringify({ encoded, draft: shown }));
    const writes = vi
      .spyOn(localStorage, 'setItem')
      .mockImplementation((key, value) => {
        if (quotaRejection && comparisonKeys().length === keys.length)
          throw new DOMException('Full', 'QuotaExceededError');
        storage.set(key, value);
      });
    const hash = writer.whatIfDraftHash(uk, next);
    expect(comparisonId(hash)).not.toBeNull();
    expect(writes).toHaveBeenCalledTimes(quotaRejection ? 2 : 1);
    expect(comparisonKeys()).toEqual([
      ...keys.slice(1),
      comparisonPrefix + comparisonId(hash),
    ]);
    writes.mockRestore();
    expect(decodeDraft(uk, encoded)?.timeline.incomeYears).not.toEqual(
      next.timeline.incomeYears,
    );
    expect(writer.readWhatIfDraft(uk, hash).draft).toEqual(next);
  },
);

test.each([false, true])(
  'a fresh tab caps legacy snapshots and keeps the oldest one read at full quota (writer at quota: %s)',
  async (writerAtQuota) => {
    vi.useFakeTimers({
      now: new Date('2026-12-02T12:00:00Z'),
      toFake: ['Date'],
    });
    vi.resetModules();
    const reader = await import('../lib/whatif');
    vi.resetModules();
    const { shown, other: next, encoded } = sameVisibleEarningsDrafts();
    const keys = Array.from(
      { length: 6 },
      (_, i) => `${comparisonPrefix}00000000-0000-0000-0000-00000000000${i}`,
    );
    const legacy = JSON.stringify({ encoded, draft: shown });
    storage.set(keys[0], legacy);
    for (const key of keys.slice(1))
      storage.set(key, JSON.stringify({ encoded, draft: shown }, null, 2));
    const padding = 'quota-padding';
    storage.set(padding, 'x'.repeat(5000));
    const quota = storageSize();
    const writes = vi
      .spyOn(localStorage, 'setItem')
      .mockImplementation((key, value) => writeWithinQuota(key, value, quota));
    const displayed = `#draft=${encoded}&compare=${keys[0].slice(comparisonPrefix.length)}`;
    expect(reader.readWhatIfDraft(uk, displayed).draft).toEqual(shown);
    expect(JSON.parse(storage.get(keys[0])!)).toEqual({
      encoded,
      draft: shown,
      savedAt: Date.now(),
    });
    expect(comparisonKeys()).toEqual([keys[0], ...keys.slice(2)]);
    if (!writerAtQuota) storage.delete(padding);
    const writer = await import('../lib/whatif');
    const hash = writer.whatIfDraftHash(uk, next);
    expect(comparisonId(hash)).not.toBeNull();
    expect(comparisonKeys()).toEqual([
      keys[0],
      ...keys.slice(2),
      comparisonPrefix + comparisonId(hash),
    ]);
    expect(writer.readWhatIfDraft(uk, hash).draft).toEqual(next);
    expect(reader.readWhatIfDraft(uk, displayed).draft).toEqual(shown);
    writes.mockRestore();
  },
);

test('only the published object format restores full comparison answers', () => {
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] });
  const { shown, encoded } = sameVisibleEarningsDrafts();
  const hash = whatIfDraftHash(uk, shown);
  const key = comparisonPrefix + comparisonId(hash);
  storage.set(key, JSON.stringify([encoded, shown, Date.now()]));

  expect(readWhatIfDraft(uk, hash)).toMatchObject({
    draft: decodeDraft(uk, encoded),
  });
  expect(readWhatIfDraft(uk, hash)).not.toHaveProperty('snapshotHash');
  expect(JSON.parse(storage.get(key)!)).toEqual([encoded, shown, Date.now()]);
});

test.each([false, true])(
  'new snapshots can exceed the count limit only while protected (quota rejection: %s)',
  (quotaRejection) => {
    vi.useFakeTimers({
      now: new Date('2026-12-02T12:00:00Z'),
      toFake: ['Date'],
    });
    const hashes = Array.from({ length: 6 }, (_, i) =>
      whatIfDraftHash(uk, otherDraft(`1980-01-0${i + 1}`)),
    );
    const keys = hashes.map((hash) => comparisonPrefix + comparisonId(hash));
    const writes = vi
      .spyOn(localStorage, 'setItem')
      .mockImplementation((key, value) => {
        if (quotaRejection)
          throw new DOMException('Full', 'QuotaExceededError');
        storage.set(key, value);
      });
    const extra = whatIfDraftHash(uk, otherDraft('1990-01-02'));
    expect(writes).toHaveBeenCalledTimes(1);
    expect(comparisonKeys()).toEqual(
      quotaRejection ? keys : [...keys, comparisonPrefix + comparisonId(extra)],
    );
    expect(!!comparisonId(extra)).toBe(!quotaRejection);
    writes.mockRestore();

    vi.setSystemTime(new Date('2026-12-02T12:15:00Z'));
    whatIfDraftHash(uk, otherDraft('1991-01-02'));
    expect(comparisonKeys()).toHaveLength(6);
    expect(storage.has(keys[0])).toBe(false);
  },
);

test.each([2, 3])(
  'comparison reclaims %i expired snapshots to store the full draft',
  (needed) => {
    vi.useFakeTimers({
      now: new Date('2026-12-02T12:00:00Z'),
      toFake: ['Date'],
    });
    const { shown } = sameVisibleEarningsDrafts();
    shown.timeline.incomeYears.push(
      ...Array.from({ length: 35 }, (_, i) => ({
        taxYear: `${1980 + i}-${String(1981 + i).slice(-2)}`,
        earnings: 0,
      })),
    );
    const encoded = encodeDraft(uk, shown);
    const keys = Array.from(
      { length: 3 },
      (_, i) => `${comparisonPrefix}00000000-0000-0000-0000-00000000000${i}`,
    );
    const stale = createDraft();
    const entry = JSON.stringify({
      encoded: encodeDraft(uk, stale),
      draft: stale,
      savedAt: Date.now(),
    });
    for (const key of keys) storage.set(key, entry);
    vi.setSystemTime(new Date('2026-12-02T12:15:00Z'));
    const activeHash = whatIfDraftHash(uk, otherDraft());
    const activeKey = comparisonPrefix + comparisonId(activeHash);
    const entrySize = keys[0].length + entry.length;
    const newSize =
      keys[0].length +
      JSON.stringify({ encoded, draft: shown, savedAt: Date.now() + 1 }).length;
    expect(newSize).toBeGreaterThan(entrySize * (needed - 1));
    const quota = storageSize() + Math.max(0, newSize - entrySize * needed);
    const writes = vi
      .spyOn(localStorage, 'setItem')
      .mockImplementation((key, value) => writeWithinQuota(key, value, quota));

    const hash = whatIfDraftHash(uk, shown);
    expect(comparisonId(hash)).not.toBeNull();
    expect(writes).toHaveBeenCalledTimes(needed + 1);
    expect(comparisonKeys()).toEqual([
      ...keys.slice(needed),
      activeKey,
      comparisonPrefix + comparisonId(hash),
    ]);
    expect(readWhatIfDraft(uk, hash).draft).toEqual(shown);
  },
);

test('comparison falls back to link answers after exhausting expired snapshots', () => {
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] });
  whatIfDraftHash(uk, otherDraft('1970-01-02'));
  whatIfDraftHash(uk, otherDraft('1980-01-02'));
  const { shown, encoded } = sameVisibleEarningsDrafts();
  vi.setSystemTime(new Date('2026-12-02T12:15:00Z'));
  const active = whatIfDraftHash(uk, otherDraft('1990-01-02'));
  const writes = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
    throw new DOMException('Full', 'QuotaExceededError');
  });
  const hash = whatIfDraftHash(uk, shown);
  expect(writes).toHaveBeenCalledTimes(3);
  expect(hash).toBe(`#draft=${encoded}`);
  expect(comparisonKeys()).toEqual([comparisonPrefix + comparisonId(active)]);
  expect(readWhatIfDraft(uk, hash).draft).toEqual(decodeDraft(uk, encoded));
});

function verifyComparison<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  original: D,
  submitted: D,
  restoreDate: Partial<K>,
  checkId: string,
  hidden: (draft: D) => unknown,
) {
  const status = (result?: CountryResult) => checkStatus(result, checkId);
  draftStorage(country, original);
  const before = status(readPageResult(country, 'en').result);
  expect(['MET', 'NOT_MET']).toContain(before);

  // The questionnaire submits the completed edited draft to this storage slot.
  draftStorage(country, submitted);
  location.pathname = countryPath(country.id, 'result');
  const resultPage = mount(() => ResultPage({ country }));
  resultPage.settle();
  const [result] = resultPage.find((element) => element.type === ResultView);
  expect(status(result.props.result as CountryResult)).not.toBe(before);
  const [link] = resultPage.find(
    (element) => element.props.children === t('whatif.title', 'en'),
  );
  expect(link).toBeDefined();
  const url = new URL(link.props.href as string, location);
  const encoded = new URLSearchParams(url.hash.slice(1)).get('draft')!;
  expect(hidden(decodeDraft(country, encoded)!)).toBeUndefined();
  location.href = url.href;
  const { comparison, lab, controls } = openComparison(country);
  expect(hidden(comparison.props.draft as D)).not.toBeUndefined();
  (controls().update as (patch: Partial<K>) => void)(restoreDate);
  lab.settle();
  expect(controls().errors).toEqual({});
  const restored = readPageResult(
    country,
    'en',
    controls().afterDraft as D,
    'preview',
  ).result;
  expect(status(restored)).toBe(before);
  expect(draftStorage(country).draft?.simulationDate).toBe(
    submitted.simulationDate,
  );
  return { restored, share: result.props.share };
}

test.each(['renewal', 'investment'] as const)(
  'Portuguese %s comparison carries legacy housing across the reform date',
  (target) => {
    const ari = target === 'investment';
    const housing = ari ? 'PT-D02-HOUSING' : 'PT-E03';
    const familyHousing = ari
      ? 'PT-D08-FAMILY-HOUSING'
      : 'PT-E06-FAMILY-HOUSING';
    const draft: PortugalDraft = {
      ...pt.createDraft(),
      completed: true,
      simulationDate: '2026-11-23',
      route: 'other',
      permits: [
        {
          kind: ari ? 'golden-visa' : 'temporary',
          from: '2024-01-01',
          to: '2027-01-01',
        },
      ],
      trips: [],
      targets: [target],
      residence: { accommodation: 'documented' },
      renewal: {
        purpose: 'family-reunification',
        familyRefugeeSponsor: { recognised: true, assessedOn: '2026-11-23' },
      },
      investment: {
        operation: 'renew',
        holder: 'family',
        filedBeforeFamilyRule: false,
        familyRefugeeSponsor: { recognised: true, assessedOn: '2026-11-23' },
      },
    };
    // A legacy link can already contain the general housing answer.
    const legacy = encodeDraft({ ...pt, activeAnswers: undefined }, draft);
    location.href = new URL(
      `${countryPath('pt', 'result')}#s=${legacy}`,
      location,
    ).href;
    const page = mount(() => ResultPage({ country: pt }));
    page.settle();
    const [compare] = page.find(
      (element) => element.props.children === t('whatif.title', 'en'),
    );
    expect(decodeDraft(pt, legacy)?.residence.accommodation).toBe('documented');
    expect(
      decodeDraft(pt, encodeDraft(pt, draft))?.residence.accommodation,
    ).toBe('documented');
    const before = readPageResult(pt, 'en', legacy, 'refresh').result;
    expect(checkStatus(before, housing)).toBe('MET');
    expect(checkStatus(before, familyHousing)).toBe('MET');
    location.href = new URL(compare.props.href as string, location).href;
    const { lab, controls } = openComparison(pt);
    (controls().update as (patch: Partial<PortugalWhatIf>) => void)({
      simulationDate: '2025-10-22',
    });
    lab.settle();
    expect(controls().errors).toEqual({});
    const changed = readPageResult(
      pt,
      'en',
      controls().afterDraft as PortugalDraft,
      'preview',
    ).result;
    expect(checkStatus(changed, housing)).toBe('MET');
    expect(checkStatus(changed, familyHousing)).toBeUndefined();
  },
);

const legacyPermanentHousing = [
  ['documented', 'MET', '2026-11-23'],
  ['none', 'NOT_MET', '2026-11-24'],
  ['alternative-proof', 'UNKNOWN', '2026-11-25'],
  [undefined, 'UNKNOWN', '2026-11-26'],
] as const;

test.each(
  legacyPermanentHousing.flatMap(([accommodation, status, simulationDate]) =>
    (['empty', 'existing'] as const).map((local) => ({
      accommodation,
      status,
      local,
      simulationDate,
    })),
  ),
)(
  'task 189 imports and compares Portuguese legacy housing $accommodation with an $local local draft',
  ({ accommodation, status, local, simulationDate }) => {
    const draft: PortugalDraft = {
      ...pt.createDraft(),
      completed: true,
      simulationDate,
      route: 'other',
      targets: ['permanent'],
      permits: [{ kind: 'permanent', from: '2026-11-01' }],
      trips: [],
      residence: { accommodation },
    };
    const legacy = encodeDraft({ ...pt, activeAnswers: undefined }, draft);
    const fresh = encodeDraft(pt, draft);
    expect(decodeDraft(pt, legacy)).toEqual(decodeDraft(pt, fresh));
    expect(decodeDraft(pt, fresh)?.residence.accommodation).toBeUndefined();
    const before = readPageResult(pt, 'en', legacy, 'refresh').result;
    expect(before).toEqual(pt.run(draft, 'en'));
    expect(checkStatus(before, 'PT-B04')).toBeUndefined();

    // Make the shared and local housing answers deliberately different.
    const unrelated: PortugalDraft = {
      ...draft,
      residence: { accommodation: 'none' },
    };
    if (local === 'existing') draftStorage(pt, unrelated);
    const storageKey = 'pt-immigration-draft-v1';
    if (local === 'empty') expect(storage.has(storageKey)).toBe(false);
    location.href = new URL(
      `${countryPath('pt', 'result')}#s=${legacy}`,
      location,
    ).href;
    const page = mount(() => ResultPage({ country: pt }));
    page.settle();
    const saved =
      local === 'existing'
        ? unrelated
        : decodeDraft(pt, legacy, false, 'comparison');
    expect(JSON.parse(storage.get(storageKey)!)).toEqual(saved);
    expect(draftStorage(pt).draft).toEqual(saved);
    const [edit] = page.find(
      (element) => element.props.children === t('result.edit', 'en'),
    );
    const editHash = new URL(edit.props.href as string, location).hash;
    expect(
      linkedResultDraft(pt, editHash, 'comparison')?.draft?.residence
        .accommodation,
    ).toBe(accommodation);
    const [compare] = page.find(
      (element) => element.props.children === t('whatif.title', 'en'),
    );
    location.href = new URL(compare.props.href as string, location).href;
    const { lab, controls } = openComparison(pt);
    const update = (simulationDate: string) => {
      (controls().update as (patch: Partial<PortugalWhatIf>) => void)({
        simulationDate,
      });
      lab.settle();
      expect(controls().errors).toEqual({});
      return pt.run(controls().afterDraft as PortugalDraft, 'en');
    };
    const earlierDate = '2026-10-31';
    const compareEarlier = (input: PortugalDraft, locale: 'en' | 'zh-CN') =>
      pt.run(
        pt.whatif.apply(input, {
          ...pt.whatif.initial(input),
          simulationDate: earlierDate,
        }),
        locale,
      );
    const earlier = update(earlierDate);
    expect(checkStatus(earlier, 'PT-B04')).toBe(status);
    expect(earlier).toEqual(compareEarlier(draft, 'en'));
    expect(update('2026-11-01')).toEqual(
      pt.run({ ...draft, simulationDate: '2026-11-01' }, 'en'),
    );
    expect(update(earlierDate)).toEqual(earlier);
    expect(draftStorage(pt).draft).toEqual(saved);
    if (local === 'empty')
      for (const locale of ['en', 'zh-CN'] as const)
        expect(compareEarlier(draftStorage(pt).draft!, locale)).toEqual(
          compareEarlier(draft, locale),
        );
    location.href = new URL(edit.props.href as string, location).href;
    const render = vi.fn<
      Parameters<
        typeof QuestionnaireShell<PortugalDraft, PortugalWhatIf>
      >[0]['children']
    >(() => null);
    const editor = mount(() =>
      QuestionnaireShell({
        country: pt,
        children: render,
      }),
    );
    editor.settle();
    expect(render.mock.lastCall![0].draft.residence.accommodation).toBe(
      accommodation,
    );
    render.mock.lastCall![0].update({ simulationDate: earlierDate });
    editor.settle();
    expect(pt.run(render.mock.lastCall![0].draft, 'en')).toEqual(earlier);
    for (const prefix of ['#s=', '#draft=']) {
      expect(
        linkedResultDraft(pt, prefix + legacy)?.draft?.residence.accommodation,
      ).toBeUndefined();
      const linked = readWhatIfDraft(pt, prefix + legacy).draft!;
      expect(compareEarlier(linked, 'en')).toEqual(earlier);
      expect(compareEarlier(linked, 'zh-CN')).toEqual(
        compareEarlier(draft, 'zh-CN'),
      );
    }
    const explicit = encodeDraft(
      { ...pt, activeAnswers: undefined },
      { ...draft, permanentOperation: 'retain' },
    );
    expect(
      readWhatIfDraft(pt, '#s=' + explicit).draft?.residence.accommodation,
    ).toBeUndefined();
  },
);

test('UK comparison restores the earnings check after returning to the original date', () => {
  const original = { ...otherDraft(), simulationDate: '2026-04-06' };
  const parameters = earnedSettlement2026_11.values;
  original.timeline.incomeYears = visibleIncomeYears(original).map(
    (row, i) => ({
      ...row,
      earnings:
        i < parameters.bestYears3Year.value.required
          ? parameters.earningsThreshold3Year.value
          : 0,
    }),
  );
  const year = original.timeline.incomeYears[0].taxYear;
  const submitted = {
    ...draftReducer(original, { type: 'date', date: '2026-04-05' }),
    completed: true,
  };
  verifyComparison(
    uk,
    original,
    submitted,
    { simulationDate: original.simulationDate },
    'ES-EARNINGS-3Y',
    (draft) =>
      draft.timeline.incomeYears.find(({ taxYear }) => taxYear === year)
        ?.earnings,
  );
});

test('Japan comparison restores the continuous-stay check after returning to the original filing date', () => {
  const original = {
    ...jp.createDraft(),
    completed: true,
    simulationDate: '2026-11-21',
    applicationDate: '2026-11-20',
    stayStart: '2016-11-20',
    permanentResidence: {
      routes: [
        {
          route: 'general' as const,
          statusStart: '2018-11-01',
          newStatusStart: '2018-11-01',
        },
      ],
      evidence: {},
    },
    naturalisation: { routes: [], evidence: { livelihoodConfirmed: true } },
  };
  verifyComparison(
    jp,
    original,
    { ...original, applicationDate: '2026-11-19' },
    { applicationDate: original.applicationDate },
    'jp.pr.continuous-stay',
    (draft) => draft.naturalisation.evidence.livelihoodConfirmed,
  );
});

test.each([false, true])(
  'Japan result comparison restores dated family stay evidence (simultaneous COE: %s)',
  async (simultaneousCoe) => {
    const filing = '2027-03-31';
    const simulation = '2027-04-02';
    const original: JapanDraft = {
      ...jp.createDraft(),
      completed: true,
      simulationDate: simulation,
      applicationDate: filing,
      familyStay: {
        selected: true,
        simultaneousCoe,
        ...(simultaneousCoe
          ? { intendedStatus: 'transfer', intendedStatusOn: filing }
          : { sponsorStatus: 'transfer', sponsorStatusOn: filing }),
        pending: false,
        pendingOn: simulation,
        pendingForFilingOn: filing,
      },
    };
    const sponsor = 'jp.family-stay.sponsor-status';
    const transition = 'jp.family-stay.pending-transition';
    const submitted = { ...original, applicationDate: '2027-04-01' };
    expect(checkStatus(jp.run(original, 'en'), sponsor)).toBe('MET');
    expect(checkStatus(jp.run(submitted, 'en'), sponsor)).toBe('UNKNOWN');
    expect(
      checkStatus(
        jp.run(
          {
            ...original,
            familyStay: { ...original.familyStay, pending: undefined },
          },
          'en',
        ),
        transition,
      ),
    ).toBe('UNKNOWN');
    const { restored, share } = verifyComparison(
      jp,
      original,
      submitted,
      { applicationDate: filing },
      sponsor,
      (draft) =>
        simultaneousCoe
          ? draft.familyStay?.intendedStatus
          : draft.familyStay?.sponsorStatus,
    );
    expect(checkStatus(restored, sponsor)).toBe('MET');
    expect(checkStatus(restored, transition)).toBe('UNKNOWN');

    assert(isValidElement<{ country: typeof jp; draft: JapanDraft }>(share));
    const writeText = vi.fn<(url: string) => Promise<void>>(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    const sharing = mount(() => ShareLink(share.props));
    sharing.settle();
    const [copy] = sharing.find(
      (element) => element.props.children === t('share.copy', 'en'),
    );
    await (copy.props.onClick as () => Promise<void>)();
    const hash = new URL(writeText.mock.calls[0][0]).hash;
    expect(hash).toMatch(/^#s=[\w-]+$/);
    const encoded = hash.slice('#s='.length);
    const expected = { selected: true, simultaneousCoe };
    expect(
      JSON.parse(Buffer.from(encoded, 'base64url').toString()).draft.familyStay,
    ).toEqual(expected);
    expect(decodeDraft(jp, encoded)?.familyStay).toEqual(expected);
  },
);

test('US comparison restores the issuance check after returning to the original decision date', () => {
  const original = {
    ...us.createDraft(),
    completed: true,
    simulationDate: '2026-11-21',
    step: 10,
    pathway: 'US-FAMILY' as const,
    family: { petitioner: 'lpr' as const, relationship: 'spouse' as const },
    admission: {
      process: 'consular' as const,
      decisionOn: '2026-11-23',
      petitionStatus: 'approved' as const,
      qualifyingBasis: 'cleared' as const,
      visaAtFiling: 'available' as const,
      visaAtDecision: 'available' as const,
      visaAtDecisionByMonth: [
        { month: '2026-12', availability: 'unavailable' as const },
      ],
      homeResidenceAtFiling: 'unmet' as const,
    },
  };
  verifyComparison(
    us,
    original,
    {
      ...original,
      admission: { ...original.admission, decisionOn: '2026-12-01' },
    },
    { decisionOn: original.admission.decisionOn },
    'US-C33-VISA-AND-ENTRY',
    (draft) => draft.admission?.homeResidenceAtFiling,
  );
});

test('New Zealand comparison restores the presence check after returning to the original date', () => {
  const original = {
    ...nz.createDraft(),
    completed: true,
    simulationDate: '2026-11-23',
    goals: ['citizenship' as const],
    answers: {
      dateOfBirth: '1990-01-01',
      firstArrival: '2021-11-22',
      residentVisa: { granted: '2021-11-22', category: 'general' as const },
      trips: [],
      resident: { travel: { currentlyInNz: true } },
      family: { partner: { monthsTogetherAfterBothAdult: 24 } },
    },
  };
  verifyComparison(
    nz,
    original,
    { ...original, simulationDate: '2025-11-21' },
    { date: original.simulationDate },
    'NZ-P3-1-PRESENCE',
    (draft) => draft.answers.family?.partner?.monthsTogetherAfterBothAdult,
  );
});

test('task 170 reopens the local NZ questionnaire and restores both tax answers on the original date', () => {
  const original = nzLegacyInputs.cases.find(({ name }) =>
    name.includes('IRD evidence'),
  )!.draft as NzDraft;
  const id = 'NZ-P2-2';
  location.pathname = countryPath('nz', 'simulate');
  draftStorage(nz, original);
  const render = vi.fn<
    Parameters<typeof QuestionnaireShell<NzDraft, NzWhatIf>>[0]['children']
  >(() => null);
  const open = () => {
    const page = mount(() =>
      QuestionnaireShell({ country: nz, children: render }),
    );
    page.settle();
    return page;
  };
  const fields = () => render.mock.lastCall![0];
  const check = (draft: NzDraft) => checkStatus(nz.run(draft, 'en'), id);

  const first = open();
  expect(check(fields().draft)).toBe('MET');
  fields().update({ simulationDate: '2026-12-23' });
  first.settle();
  expect(check(fields().draft)).toBe('UNKNOWN');
  const exported = encodeDraft(nz, fields().draft);
  const payload = JSON.parse(Buffer.from(exported, 'base64url').toString());
  expect(payload.draft.answers.resident.prv).not.toHaveProperty(
    'taxResidenceConfirmedForWholePeriod',
  );
  expect(payload.draft.answers.resident.prv).not.toHaveProperty(
    'treatyResidentElsewhere',
  );
  first.unmount();

  const reopened = open();
  fields().update({ simulationDate: original.simulationDate });
  reopened.settle();
  expect(check(fields().draft)).toBe('MET');
  expect(fields().draft.answers.resident?.prv).toMatchObject({
    taxResidenceConfirmedForWholePeriod: true,
    treatyResidentElsewhere: false,
  });
  expect(
    check({
      ...decodeDraft(nz, exported)!,
      simulationDate: original.simulationDate,
    }),
  ).toBe('UNKNOWN');
  reopened.unmount();
});

test.each(['none', 'popstate', 'hashchange', 'remount'])(
  'Japanese shared comparison and editing keep their own scenario across another tab save and midnight (extra event: %s)',
  (historyEvent) => {
    const departure = '2026-11-23';
    const returnOn = '2026-11-27';
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date('2026-11-23T23:59:00'));
    window.setTimeout = setTimeout;
    window.clearTimeout = clearTimeout;
    const setVisibility = (state: DocumentVisibilityState) => {
      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        value: state,
      });
      documentEvents.dispatchEvent(new Event('visibilitychange'));
    };
    setVisibility('visible');
    // The old share fixture in japan.spec.ts has dates but no departure answer.
    const draft: JapanDraft = {
      version: 1,
      step: 0,
      completed: true,
      simulationDate: '2026-11-26',
      stayStart: '',
      trips: [],
      permanentResidence: { routes: [], evidence: {} },
      naturalisation: { routes: [], evidence: {} },
      reentry: [{ route: 'deemed', departureOn: departure, returnOn }],
    };
    const hash =
      '#s=' +
      Buffer.from(
        JSON.stringify({
          country: 'jp',
          v: 1,
          draft,
        }),
      ).toString('base64url');
    const navigate = (href: string) => {
      location.href = new URL(href, location).href;
    };
    const jpPath = (part: string) => countryPath('jp', part);
    const first = mount(() => ResultPage({ country: jp }));
    navigate(jpPath('result') + hash);
    first.settle();
    const result = (page: ReturnType<typeof mount>) =>
      page.find((element) => element.type === ResultView)[0]?.props
        .result as CountryResult;
    const summaries = (page: ReturnType<typeof mount>) =>
      result(page)
        .columns.flatMap((column) => column.pathways)
        .map((pathway) => pathway.summary)
        .join(' ');
    const links = (
      page: ReturnType<typeof mount>,
      key: Parameters<typeof t>[0],
    ) => page.find((element) => element.props.children === t(key, 'en'));
    const planned = t('jp.result.plannedDeparture', 'en').replace(
      '{date}',
      departure,
    );
    const actual = t('jp.result.confirmDeparture', 'en').replace(
      '{date}',
      departure,
    );
    expect(summaries(first)).toContain(planned);

    const questionnaire = () => {
      const render = vi.fn<
        Parameters<
          typeof QuestionnaireShell<JapanDraft, JapanWhatIf>
        >[0]['children']
      >(() => null);
      const page = mount(() =>
        QuestionnaireShell({
          country: jp,
          children: render,
        }),
      );
      page.settle();
      const fields = () => render.mock.lastCall![0];
      const submit = () => {
        const [form] = page.find((element) => element.type === 'form');
        (
          form.props.onSubmit as (event: { preventDefault: () => void }) => void
        )({ preventDefault: () => {} });
        page.settle();
      };
      return { page, fields, submit };
    };
    const firstUrl = location.href;
    navigate(jpPath('simulate'));
    const other = questionnaire();
    expect(other.fields().draft.reentry).toEqual(draft.reentry);
    other.fields().update({ reentry: [{ route: 'ordinary' }] });
    other.page.settle();
    other.submit();
    other.submit();
    expect(push).toHaveBeenLastCalledWith(jpPath('result'));
    other.page.unmount();
    const stored = () => storage.get('jp-immigration-draft-v1');
    const saved = stored();
    expect(JSON.parse(saved!).reentry).toEqual([{ route: 'ordinary' }]);
    navigate(firstUrl);
    const skipToMain = () => {
      const url = location.href;
      const shell = mount(() => SiteShell({ children: null }));
      shell.settle();
      const [skip] = links(shell, 'site.skip');
      (skip.props.onClick as () => void)();
      expect(focusMain).toHaveBeenCalled();
      expect(location.href).toBe(url);
      shell.unmount();
    };
    skipToMain();
    expect(summaries(first)).toContain(planned);

    const [compare] = links(first, 'whatif.title');
    first.unmount();
    navigate(compare.props.href as string);
    const comparison = openComparison(jp);
    const returns = () =>
      (
        comparison.controls().knobs as {
          returns: { deemed?: string; ordinary?: string };
        }
      ).returns;
    expect(returns()).toMatchObject({ deemed: returnOn });
    const patchReturns = { deemed: '2026-11-29' };
    (
      comparison.controls().update as (patch: {
        returns: typeof patchReturns;
      }) => void
    )({ returns: patchReturns });
    comparison.lab.settle();
    skipToMain();
    expect(returns()).toEqual(patchReturns);
    expect(stored()).toBe(saved);
    const [back] = links(comparison.lab, 'whatif.back');
    comparison.page.unmount();
    navigate(back.props.href as string);
    let returned = mount(() => ResultPage({ country: jp }));
    returned.settle();
    expect(summaries(returned)).toContain(planned);
    expect(stored()).toBe(saved);

    setVisibility('hidden');
    vi.setSystemTime(new Date('2026-11-24T00:01:00'));
    vi.advanceTimersByTime(60_000);
    if (historyEvent === 'remount') {
      returned.unmount();
      returned = mount(() => ResultPage({ country: jp }));
    } else if (historyEvent !== 'none')
      windowEvents.dispatchEvent(new Event(historyEvent));
    returned.settle();
    expect(summaries(returned)).toContain(planned);
    setVisibility('visible');
    returned.settle();
    expect(summaries(returned)).toContain(actual);
    expect(summaries(returned)).not.toContain(planned);
    expect(stored()).toBe(saved);

    const edit = links(returned, 'result.edit').at(-1)!;
    (edit.props.onNavigate as () => void)();
    returned.unmount();
    navigate(edit.props.href as string);
    window.history.replaceState(undefined, '');
    const editing = questionnaire();
    expect(editing.fields().draft.reentry).toEqual(draft.reentry);
    editing.submit();
    const changed = [{ ...draft.reentry[0], returnOn: '2026-11-28' }];
    editing.fields().update({ reentry: changed });
    editing.page.settle();
    skipToMain();
    editing.page.unmount();
    const reloaded = questionnaire();
    expect(reloaded.fields().draft.reentry).toEqual(changed);
    expect(stored()).toBe(saved);
    reloaded.submit();
    expect(push).toHaveBeenLastCalledWith(jpPath('result'));
    expect(JSON.parse(stored()!).reentry).toEqual(changed);
    navigate(jpPath('result'));
    const final = mount(() => ResultPage({ country: jp }));
    final.settle();
    expect(result(final).columns[0].pathways.map(({ id }) => id)).toEqual([
      'jp.reentry.deemed',
    ]);
  },
);

test.each([false, true])(
  'Japanese local result remount across midnight accounts for another tab saving a new draft: %s',
  (changed) => {
    const departure = '2026-11-23';
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    vi.setSystemTime(new Date('2026-11-23T23:59:00'));
    window.setTimeout = setTimeout;
    window.clearTimeout = clearTimeout;
    const setVisibility = (value: DocumentVisibilityState) => {
      Object.defineProperty(document, 'visibilityState', {
        value,
        configurable: true,
      });
      documentEvents.dispatchEvent(new Event('visibilitychange'));
    };
    const original: JapanDraft = {
      ...jp.createDraft(),
      completed: true,
      simulationDate: '2026-11-26',
      reentry: [
        { route: 'deemed', departureOn: departure, returnOn: '2026-11-27' },
      ],
    };
    const replacement: JapanDraft = {
      ...original,
      reentry: [{ route: 'ordinary' }],
    };
    const storedKey = 'jp-immigration-draft-v1';
    draftStorage(jp, original);
    location.pathname = countryPath('jp', 'result');
    setVisibility('visible');
    const first = mount(() => ResultPage({ country: jp }));
    const pathway = (page: ReturnType<typeof mount>) => {
      const result = page.find((element) => element.type === ResultView)[0]
        ?.props.result as CountryResult;
      return result.columns[0].pathways[0];
    };
    first.settle();
    const planned = t('jp.result.plannedDeparture', 'en').replace(
      '{date}',
      departure,
    );
    const actual = t('jp.result.unconfirmedDeparture', 'en').replace(
      '{date}',
      departure,
    );
    expect(pathway(first).summary).toContain(planned);
    setVisibility('hidden');
    if (changed)
      storageAPI.setItem(
        storedKey,
        JSON.stringify(jp.storedAnswers!.encode(replacement)),
      );
    vi.advanceTimersByTime(120_000);
    first.unmount();
    const remounted = mount(() => ResultPage({ country: jp }));
    remounted.settle();
    if (changed) {
      expect(pathway(remounted).id).toBe('jp.reentry.ordinary');
      setVisibility('visible');
      remounted.settle();
      expect(pathway(remounted).id).toBe('jp.reentry.ordinary');
    } else {
      expect(pathway(remounted).summary).toContain(planned);
      setVisibility('visible');
      remounted.settle();
      expect(pathway(remounted).summary).toContain(actual);
      expect(pathway(remounted).summary).not.toContain(planned);
    }
  },
);

// Task 201: each page says when a link or the saved draft cannot be read.
type AnyCountry = CountryModule<CountryDraft, unknown>;
const finishedJapan = (): JapanDraft => ({
  ...jp.createDraft(),
  completed: true,
  simulationDate: '2026-11-21',
  applicationDate: '2026-11-20',
  stayStart: '2016-11-20',
  permanentResidence: {
    routes: [
      {
        route: 'general',
        statusStart: '2018-11-01',
        newStatusStart: '2018-11-01',
      },
    ],
    evidence: {},
  },
  naturalisation: { routes: [], evidence: { livelihoodConfirmed: true } },
});
const finishedUs = (): UsDraft => ({
  ...us.createDraft(),
  completed: true,
  simulationDate: '2026-11-21',
  step: 10,
  pathway: 'US-FAMILY',
  family: { petitioner: 'lpr', relationship: 'spouse' },
  admission: {
    process: 'consular',
    decisionOn: '2026-11-23',
    petitionStatus: 'approved',
    qualifyingBasis: 'cleared',
    visaAtFiling: 'available',
    visaAtDecision: 'available',
    homeResidenceAtFiling: 'unmet',
  },
});
// A mounted questionnaire, its draft, and an edit of its simulation date.
function shellQuestionnaire<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
) {
  return () => {
    const fields = vi.fn<
      (props: { draft: D; update: (patch: Partial<D>) => void }) => null
    >(() => null);
    const page = mount(() =>
      QuestionnaireShell({ country, children: fields as never }),
    );
    return Object.assign(page, {
      draft: () => fields.mock.lastCall![0].draft as CountryDraft,
      errors: () =>
        (fields.mock.lastCall![0] as unknown as { errors: object }).errors,
      edit: (patch: object) => {
        fields.mock.lastCall![0].update(patch as Partial<D>);
        page.settle();
      },
    });
  };
}
function ukQuestionnaire() {
  const page = mount(UkSimulatePage);
  const form = () =>
    page.find((element) => element.props.form !== undefined)[0].props
      .form as FormKit;
  return Object.assign(page, {
    draft: () => form().draft as CountryDraft,
    errors: () => form().errors as object,
    edit: ({ simulationDate }: { simulationDate: string }) => {
      form().dispatch({ type: 'date', date: simulationDate });
      page.settle();
    },
  });
}
const noticeCountries = [
  {
    country: uk as unknown as AnyCountry,
    finished: otherDraft as () => CountryDraft,
    questionnaire: ukQuestionnaire,
  },
  {
    country: jp as unknown as AnyCountry,
    finished: finishedJapan as () => CountryDraft,
    questionnaire: shellQuestionnaire(jp),
  },
  {
    country: us as unknown as AnyCountry,
    finished: finishedUs as () => CountryDraft,
    questionnaire: shellQuestionnaire(us),
  },
];
// Malformed, from another version, and refused by the country's checks.
function unreadableLinks(country: AnyCountry, draft: CountryDraft) {
  const answers = country.storedAnswers?.encode(draft) ?? draft;
  const link = (v: number, stored: object) =>
    Buffer.from(
      JSON.stringify({ country: country.id, v, draft: stored }),
    ).toString('base64url');
  return [
    'not-a-link',
    link(country.version + 1, answers),
    link(country.version, { ...answers, step: -1 }),
  ];
}
const statuses = (page: ReturnType<typeof mount>) =>
  page
    .find((element) => element.props.role === 'status')
    .map((element) => element.props.children);
function openComparisonView(country: AnyCountry) {
  const route = WhatIfPageContent({ country });
  const page = mount(() =>
    (route.type as (props: typeof route.props) => ReactNode)(route.props),
  );
  page.settle();
  const [comparison] = page.find((element) => element.type === WhatIfView);
  page.unmount();
  const view = mount(() =>
    WhatIfView(comparison.props as Parameters<typeof WhatIfView>[0]),
  );
  view.settle();
  return view;
}

// An unreadable link opens a blank questionnaire whose status says when the
// answers are saved, not that a result is being edited (2922, 2923).
test.each(
  noticeCountries.flatMap((entry) =>
    (['zh-CN', 'en'] as const).map(
      (locale) => [entry.country.id, locale, entry] as const,
    ),
  ),
)(
  'the questionnaire says a #s or #draft link cannot be read, opens blank and says the answers are saved on viewing results, and a valid link still edits its result (%s, %s, task 201)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    const notice = t('share.unreadableForm', locale);
    const editing = t('form.editResult', locale);
    const saved = t('form.saved', locale);
    location.pathname = countryPath(country.id, 'simulate');
    for (const prefix of ['#s=', '#draft=']) {
      for (const link of unreadableLinks(country, finished())) {
        expect(
          linkedResultDraft(country, prefix + link)?.draft,
        ).toBeUndefined();
        location.hash = prefix + link;
        const page = questionnaire();
        page.settle();
        expect(statuses(page)).toEqual([
          notice,
          t('form.saveOnResults', locale),
        ]);
        expect(statuses(page)).not.toContain(editing);
        expect(statuses(page)).not.toContain(saved);
        page.unmount();
      }
      const valid = prefix + encodeDraft(country, finished());
      expect(linkedResultDraft(country, valid)?.draft).toBeDefined();
      location.hash = valid;
      const page = questionnaire();
      page.settle();
      expect(statuses(page)).toEqual([editing]);
      page.unmount();
    }
    expect(storage.size).toBe(0);
  },
);

// review201-1: answers this tab kept for an unreadable link, as a reload or
// a second mount reads them back, do not make the link readable.
test.each(
  noticeCountries.flatMap((entry) =>
    (['zh-CN', 'en'] as const).map(
      (locale) => [entry.country.id, locale, entry] as const,
    ),
  ),
)(
  'reopening an unreadable #s or #draft link in the same tab keeps its notice and the answers entered (%s, %s, review201-1)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    const notice = t('share.unreadableForm', locale);
    location.pathname = countryPath(country.id, 'simulate');
    for (const prefix of ['#s=', '#draft='])
      for (const link of unreadableLinks(country, finished())) {
        location.hash = prefix + link;
        window.history.replaceState(undefined, '');
        const first = questionnaire();
        first.settle();
        first.edit({ simulationDate: '2026-01-05' });
        expect(window.history.state).toMatchObject({
          resultEdit: { hash: location.hash },
        });
        first.unmount();
        // A reload, or the second mount of React's strict mode.
        const reopened = questionnaire();
        reopened.settle();
        expect(statuses(reopened)).toEqual([
          notice,
          t('form.saveOnResults', locale),
        ]);
        expect(reopened.draft().simulationDate).toBe('2026-01-05');
        reopened.unmount();
      }
    expect(storage.size).toBe(0);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the result page says a #s link cannot be read, and a valid link shows its result without it (UK, Japan, US, %s, task 201)',
  (locale) => {
    language.locale = locale;
    const notice = t('share.unreadable', locale);
    for (const { country, finished } of noticeCountries) {
      location.pathname = countryPath(country.id, 'result');
      for (const link of unreadableLinks(country, finished())) {
        expect(readPageResult(country, locale, link)).toEqual({});
        location.hash = '#s=' + link;
        const page = mount(() => ResultPage({ country }));
        page.settle();
        expect(statuses(page)).toEqual([notice]);
        // The notice says it all: there may well be a questionnaire saved.
        expect(
          page.find(
            (element) => element.props.children === t('result.empty', locale),
          ),
        ).toHaveLength(0);
        page.unmount();
      }
      location.hash = '#s=' + encodeDraft(country, finished());
      const page = mount(() => ResultPage({ country }));
      page.settle();
      expect(page.find((element) => element.type === ResultView)).toHaveLength(
        1,
      );
      expect(statuses(page)).not.toContain(notice);
      page.unmount();
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the comparison page says a #s or #draft link cannot be read, and a valid link compares without it (UK, Japan, US, %s, task 201)',
  (locale) => {
    language.locale = locale;
    const notice = t('share.unreadable', locale);
    for (const { country, finished } of noticeCountries) {
      location.pathname = countryPath(country.id, 'whatif');
      for (const prefix of ['#s=', '#draft=']) {
        for (const link of unreadableLinks(country, finished())) {
          expect(readWhatIfDraft(country, prefix + link).draft).toBeUndefined();
          location.hash = prefix + link;
          const view = openComparisonView(country);
          expect(statuses(view)).toEqual([notice]);
          expect(
            view.find(
              (element) => element.props.children === t('whatif.empty', locale),
            ),
          ).toHaveLength(0);
          view.unmount();
        }
        location.hash = prefix + encodeDraft(country, finished());
        const view = openComparisonView(country);
        expect(
          view.find((element) => element.props.before !== undefined),
        ).toHaveLength(1);
        expect(statuses(view)).not.toContain(notice);
        view.unmount();
      }
    }
  },
);

// Task 296: a dependant today or from 2027-09-01, with the principal filled in.
describe.each(['zh-CN', 'en'] as const)(
  'the result page of a dependant’s unfinished answers (%s)',
  (locale) => {
    const partner = (validFrom: string): Draft['timeline']['episodes'][0] => ({
      route: 'SKILLED_WORKER',
      role: 'DEPENDANT',
      dependantOf: 'PARTNER',
      validFrom,
      validTo: '2033-08-31',
    });
    const worker = { ...partner('2024-09-01'), role: 'MAIN' as const };
    const student = {
      ...worker,
      route: 'STUDENT' as const,
      validTo: '2027-08-31',
    };
    const blank = createDraft();
    const adult = {
      ...blank.timeline,
      dateOfBirth: '1990-01-01',
      nationality: 'IND',
    };
    const answers = (
      episodes: Draft['timeline']['episodes'],
      patch: Partial<Draft> = {},
    ): Draft => ({
      ...blank,
      step: 8,
      simulationDate: '2026-12-30',
      screening: { criminality: 'no', breach: 'no', debt: 'no' },
      timeline: { ...adult, episodes },
      principal: { ...adult, episodes: [worker] },
      principalScreening: { criminality: 'no', breach: 'no', debt: 'no' },
      principalCompleted: true,
      ...patch,
    });
    const later = [student, partner('2027-09-01')];

    test.each<[string, Draft, TranslationKey]>([
      [
        'later, with the simulation date cleared',
        answers(later, { simulationDate: '' }),
        'step.date',
      ],
      [
        'today, with the simulation date cleared',
        answers([partner('2024-09-01')], { simulationDate: '' }),
        'step.date',
      ],
      [
        'today, with a visa of the principal’s half filled in',
        answers([partner('2024-09-01')], {
          step: 9,
          principal: { ...adult, episodes: [{ ...worker, validTo: '' }] },
          principalCompleted: false,
        }),
        'step.principal',
      ],
    ])('%s: only says where to go on', (_, draft, title) => {
      language.locale = locale;
      draftStorage(uk, draft);
      const { page } = openResultPage('');
      expect(
        page
          .find(({ type }) => type === 'p')
          .map(({ props }) => props.children),
      ).toContain(
        t('result.returnToStep', locale).replace('{step}', t(title, locale)),
      );
      expect(page.find(({ type }) => type === PrincipalAssessment)).toEqual([]);
      page.unmount();
    });

    test('once finished, the principal is assessed as well', () => {
      language.locale = locale;
      draftStorage(uk, answers(later, { completed: true }));
      const { page } = openResultPage('');
      expect(
        page.find(({ type }) => type === PrincipalAssessment),
      ).toHaveLength(1);
      page.unmount();
    });
  },
);

// Task 296: a student with permission as a Skilled Worker's partner recorded
// from 2027-09-01.
test.each(['zh-CN', 'en'] as const)(
  'the principal of a later dependant is asked for as optional, and stops nobody (%s)',
  (locale) => {
    language.locale = locale;
    const blank = createDraft();
    draftStorage(uk, {
      ...blank,
      step: 9,
      simulationDate: '2026-12-30',
      screening: { criminality: 'no', breach: 'no', debt: 'no' },
      timeline: {
        ...blank.timeline,
        dateOfBirth: '1990-01-01',
        nationality: 'IND',
        episodes: [
          {
            route: 'STUDENT',
            role: 'MAIN',
            validFrom: '2024-09-01',
            validTo: '2027-08-31',
          },
          {
            route: 'SKILLED_WORKER',
            role: 'DEPENDANT',
            dependantOf: 'PARTNER',
            validFrom: '2027-09-01',
            validTo: '2033-08-31',
          },
        ],
      },
    });
    location.pathname = countryPath('uk', 'simulate');
    location.hash = '';
    push.mockClear();
    const page = ukQuestionnaire();
    page.settle();
    const draft = () => page.draft() as Draft;
    const form = () =>
      page.find((element) => element.props.form !== undefined)[0].props
        .form as FormKit;
    const act = (change: () => void) => {
      change();
      page.settle();
    };
    const goOn = () =>
      act(() =>
        form().submit({ preventDefault: () => {} } as unknown as FormEvent),
      );
    /** What the step says of the principal. */
    const said = () => {
      const step = mount(() => PrincipalQuestion({ form: form() }));
      step.settle();
      return step
        .find(({ type }) => type === 'p')
        .map(({ props }) => props.children);
    };
    const hint = t('principal.laterHint', locale).replaceAll(
      '{date}',
      '2027-09-01',
    );
    const says = (key: TranslationKey) => [hint, t(key, locale)];
    expect(said()).toEqual(says('principal.laterEmpty'));
    goOn();
    expect(page.errors()).toEqual({});
    expect(draft().step).toBe(3);
    act(() => form().goTo(9));
    act(() => form().dispatch({ type: 'principal-start' }));
    act(() => form().dispatch({ type: 'principal-return' }));
    expect(said()).toEqual(says('principal.laterIncomplete'));
    // An answer that needs advice ends their part, not the questionnaire as it
    // would for today's dependants.
    act(() => form().dispatch({ type: 'principal-start' }));
    act(() => form().goTo(1));
    act(() => form().screen('criminality', 'yes'));
    expect(draft().principalStep).toBe(1);
    goOn();
    expect(push).not.toHaveBeenCalled();
    expect([draft().principalStep, draft().step]).toEqual([undefined, 9]);
    expect(said()).toEqual(says('principal.laterStopped'));
    goOn();
    expect(draft().step).toBe(3);
    // Taken back, the rest is still to fill in.
    act(() => form().goTo(9));
    act(() => form().dispatch({ type: 'principal-start' }));
    act(() => form().screen('criminality', 'no'));
    act(() => form().dispatch({ type: 'principal-return' }));
    expect(said()).toEqual(says('principal.laterIncomplete'));
    act(() => form().dispatch({ type: 'principal-return', completed: true }));
    expect(said()).toEqual(says('principal.saved'));
    // The last step leads back to them.
    act(() => form().goTo(8));
    const last = mount(() => DateStep({ form: form() }));
    last.settle();
    const [edit] = last.find(
      ({ props }) => props.children === t('principal.edit', locale),
    );
    (edit.props.onClick as () => void)();
    page.settle();
    expect(draft().step).toBe(9);
    page.unmount();
  },
);

// Task 296 (Codex review): a dependant for a year, then on their own visa. Only
// a simulation date before that year makes the principal's answers count.
test.each([
  ['zh-CN', false],
  ['zh-CN', true],
  ['en', false],
  ['en', true],
] as const)(
  'the last step offers the principal its date is the first to ask for (%s, filled in: %s)',
  (locale, fillIn) => {
    language.locale = locale;
    const blank = createDraft();
    const visa = { route: 'SKILLED_WORKER', role: 'MAIN' } as const;
    const adult = {
      ...blank.timeline,
      dateOfBirth: '1990-01-01',
      nationality: 'IND',
    };
    const own = { ...visa, validFrom: '2025-09-01', validTo: '2030-08-31' };
    draftStorage(uk, {
      ...blank,
      step: 2,
      simulationDate: '2026-12-30',
      screening: { criminality: 'no', breach: 'no', debt: 'no' },
      timeline: {
        ...adult,
        episodes: [
          {
            ...visa,
            route: 'STUDENT',
            validFrom: '2023-09-01',
            validTo: '2024-08-31',
          },
          {
            ...visa,
            role: 'DEPENDANT',
            dependantOf: 'PARTNER',
            validFrom: '2024-09-01',
            validTo: '2025-08-31',
          },
          own,
        ],
      },
    });
    location.pathname = countryPath('uk', 'simulate');
    location.hash = '';
    push.mockClear();
    const page = ukQuestionnaire();
    page.settle();
    const draft = () => page.draft() as Draft;
    const form = () =>
      page.find((element) => element.props.form !== undefined)[0].props
        .form as FormKit;
    const act = (change: () => void) => {
      change();
      page.settle();
    };
    const goOn = () =>
      act(() =>
        form().submit({ preventDefault: () => {} } as unknown as FormEvent),
      );
    /** The part on the principal on the last step, if it has one. */
    const offered = () => {
      const last = mount(() => DateStep({ form: form() }));
      last.settle();
      return last.find(({ type }) => type === PrincipalQuestion).length > 0;
    };
    // On today's date none is asked for on the way.
    goOn();
    expect(draft().step).toBe(3);
    act(() => form().goTo(8));
    expect(offered()).toBe(false);
    page.edit({ simulationDate: '2024-06-01' });
    expect(offered()).toBe(true);
    if (fillIn) {
      const part = mount(() => PrincipalQuestion({ form: form() }));
      part.settle();
      expect(
        part
          .find(({ type }) => type === 'p')
          .map(({ props }) => props.children),
      ).toEqual([
        t('principal.laterHint', locale).replaceAll('{date}', '2024-09-01'),
        t('principal.laterEmpty', locale),
      ]);
      const [start] = part.find(({ type }) => type === 'button');
      expect(start.props.children).toBe(t('principal.start', locale));
      act(() => (start.props.onClick as () => void)());
      expect(draft().principalStep).toBe(0);
      act(() =>
        form().dispatch({
          type: 'timeline',
          patch: {
            ...adult,
            episodes: [{ ...own, validFrom: '2023-09-01' }],
          },
        }),
      );
      for (const key of ['criminality', 'breach', 'debt'] as const)
        act(() => form().screen(key, 'no'));
      act(() => form().dispatch({ type: 'principal-return', completed: true }));
      // Back on the last step, which now leads to them like today's.
      expect([draft().step, draft().principalStep]).toEqual([8, undefined]);
      expect(offered()).toBe(false);
    }
    // Filled in or not, the result is one step away.
    goOn();
    expect(push).toHaveBeenCalledWith(countryPath('uk', 'result'));
    expect(draftStorage(uk).draft?.completed).toBe(true);
    expect(!!activeUkAnswers(draftStorage(uk).draft!).principal).toBe(fillIn);
    page.unmount();
  },
);

test.each([
  ['zh-CN', false],
  ['zh-CN', true],
  ['en', false],
  ['en', true],
] as const)(
  'a short gap between two visas is explained beside the later one, and nothing is changed (%s, principal: %s)',
  (locale, principal) => {
    language.locale = locale;
    const blank = createDraft();
    const visas: Draft['timeline'] = {
      ...blank.timeline,
      episodes: [
        ['2016-09-01', '2019-01-31'],
        ['2022-06-01', '2025-05-31'],
        ['2025-08-01', '2030-07-31'],
      ].map(([validFrom, validTo]) => ({
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom,
        validTo,
      })),
    };
    draftStorage(uk, {
      ...blank,
      step: 2,
      timeline: visas,
      ...(principal && {
        step: 9,
        timeline: blank.timeline,
        principal: visas,
        principalScreening: blank.screening,
        principalStep: 2,
      }),
    });
    location.pathname = countryPath('uk', 'simulate');
    location.hash = '';
    const page = ukQuestionnaire();
    page.settle();
    const before = structuredClone(page.draft());
    const form = () =>
      page.find((element) => element.props.form !== undefined)[0].props
        .form as FormKit;
    /** What is said in each period, by its number. */
    const said = () => {
      const step = mount(() => EpisodesStep({ form: form() }));
      step.settle();
      return step
        .find(({ type }) => type === 'fieldset')
        .map((period) => {
          const one = mount(() => period);
          one.settle();
          return one
            .find(({ type, props }) => type === 'p' && props.role === 'status')
            .map(({ props }) => props.children);
        });
    };
    // Over three years lie between the first two.
    expect(said()).toEqual([
      [],
      [],
      [
        locale === 'en'
          ? 'Permission period 2 ended on 2025-05-31, leaving a gap of 61 days before this one starts. The years may have to be counted again from here. If the application for this one was made in the UK before the earlier one expired, was still undecided from that expiry until this one started (including a timely administrative review), was not withdrawn, and the applicant did not leave the UK in that time, the earlier one stayed valid throughout (Immigration Act 1971 s 3C): change “Valid to” in permission period 2 to 2025-07-31, the day before this one starts. Otherwise keep the dates on the documents.'
          : '签证片段 2 到 2025-05-31 为止，与这一段之间空了 61 天，年限可能要从这一段重新算。如果这一段的申请是在原来的许可到期前、在英国境内递交的，从到期到这一段开始一直在等决定（包括及时申请的行政复核）、没有撤回，人也没有离开英国，原来的许可就一直有效（Immigration Act 1971 s 3C），请把签证片段 2 的“有效期结束”改成 2025-07-31，也就是这一段开始的前一天。其他情况照证件上的日期填。',
      ],
    ]);
    expect(page.draft()).toEqual(before);
    form().updateEpisode(1, { validTo: '2025-07-31' });
    page.settle();
    expect(said()).toEqual([[], [], []]);
  },
);

test.each([
  ['zh-CN', false],
  ['zh-CN', true],
  ['en', false],
  ['en', true],
] as const)(
  'the earlier tax years of the refugee work route are asked about as optional, and can be cleared and entered again (%s, principal: %s)',
  (locale, principal) => {
    language.locale = locale;
    const blank = createDraft();
    // Only the last seven tax years are stored: no date has been changed yet.
    const refugee: Draft['timeline'] = {
      ...blank.timeline,
      dateOfBirth: '1988-04-02',
      episodes: [
        {
          route: 'PROTECTION_WORK_AND_STUDY',
          role: 'MAIN',
          validFrom: '2019-01-10',
          validTo: '2030-01-09',
          sustainedActivity: 'WORK',
        },
      ],
      incomeYears: taxYearsBefore('2029-01-10').map((taxYear) => ({
        taxYear,
      })),
    };
    const draft: Draft = {
      ...blank,
      step: 4,
      simulationDate: '2029-01-10',
      timeline: refugee,
      ...(principal && {
        step: 9,
        timeline: blank.timeline,
        principal: refugee,
        principalScreening: blank.screening,
        principalStep: 4,
      }),
    };
    draftStorage(uk, draft);
    location.pathname = countryPath('uk', 'simulate');
    location.hash = '';
    const page = ukQuestionnaire();
    page.settle();
    const step = () => {
      const shown = mount(() =>
        IncomeStep({
          form: page.find((element) => element.props.form !== undefined)[0]
            .props.form as FormKit,
        }),
      );
      shown.settle();
      return shown;
    };
    const found = (match: Parameters<ReturnType<typeof step>['find']>[0]) =>
      step().find(match);
    const box = (whose = 'earnings') =>
      found(
        ({ type, props }) =>
          type === 'input' && props.id === `2019-20-${whose}`,
      )[0].props;
    const type = (value: string, whose?: string) => {
      (box(whose).onChange as (event: object) => void)({ target: { value } });
      page.settle();
      return box(whose).value;
    };
    expect(box().value).toBe('');
    expect(type('5000', 'partner')).toBe(5000);
    for (const [typed, value] of [
      ['30000', 30000],
      ['', ''],
      ['26000', 26000],
    ] as const)
      expect(type(typed)).toBe(value);
    const { timeline } = activePersonDraft(page.draft() as Draft);
    expect(timeline.incomeYears).toEqual([
      ...refugee.incomeYears,
      { taxYear: '2019-20', earnings: 26000, partnerEarnings: 5000 },
    ]);
    // The same as the year above, still blank.
    const copy = found(({ type }) => type === 'button').at(-1)!;
    (copy.props.onClick as () => void)();
    page.settle();
    expect(box().value).toBe('');
    // Said once, between the seven years and the two before them.
    const parts = found(({ type }) => type === 'legend' || type === 'h2').map(
      ({ props }) => props.children,
    );
    expect(parts).toEqual([
      ...taxYearsBefore('2029-01-10'),
      t('income.earlier', locale),
      '2020-21',
      '2019-20',
    ]);
    const hint = found(({ type }) => type === 'p')
      .map(({ props }) => String(props.children))
      .filter((text) => text.includes('Protection Work and Study'));
    expect(hint).toHaveLength(1);
    expect(hint[0]).toContain(
      locale === 'en'
        ? 'personal earnings must reach £12,571 in 3 tax years'
        : '需要 3 个 tax year 的个人年收入达到 £12,571',
    );
    // Seven tax years need no such words.
    page.edit({ simulationDate: '2026-12-30' });
    expect(found(({ type }) => type === 'h2')).toEqual([]);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'a #s link to an unfinished questionnaire is said not to be loaded, with nothing to go back to, and the saved one stays (UK, Japan, US, %s)',
  (locale) => {
    language.locale = locale;
    for (const { country, finished } of noticeCountries) {
      draftStorage(country, finished());
      const saved = new Map(storage);
      const link =
        '#s=' + encodeDraft(country, { ...finished(), completed: false });
      for (const [page, open] of [
        ['result', () => mount(() => ResultPage({ country }))],
        ['whatif', () => openComparisonView(country)],
      ] as const) {
        location.pathname = countryPath(country.id, page);
        location.hash = link;
        const view = open();
        view.settle();
        expect(statuses(view)).toEqual([t('share.unreadable', locale)]);
        // One paragraph, the notice, then the way into the questionnaire.
        expect(view.find((element) => element.type === 'p')).toHaveLength(1);
        expect(
          view.find(
            (element) => element.props.children === t('home.start', locale),
          ),
        ).toHaveLength(1);
        view.unmount();
      }
      expect(storage).toEqual(saved);
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the questionnaire says the saved draft cannot be read and keeps it until edited, and a readable draft opens without it (UK, Japan, US, %s, task 201)',
  (locale) => {
    language.locale = locale;
    const notice = t('form.draftUnreadable', locale);
    for (const { country, finished, questionnaire } of noticeCountries) {
      location.pathname = countryPath(country.id, 'simulate');
      const key = `${country.id}-immigration-draft-v${country.version}`;
      const answers = country.storedAnswers?.encode(finished()) ?? finished();
      for (const saved of [
        '{broken',
        JSON.stringify({ ...answers, step: -1 }),
      ]) {
        storage.set(key, saved);
        expect(draftStorage(country)).toEqual({
          draft: undefined,
          available: true,
          rejected: true,
        });
        const page = questionnaire();
        page.settle();
        expect(statuses(page)).toEqual([notice, t('form.saved', locale)]);
        expect(storage.get(key)).toBe(saved);
        page.unmount();
      }
      draftStorage(country, finished());
      const page = questionnaire();
      page.settle();
      expect(statuses(page)).toEqual([t('form.saved', locale)]);
      page.unmount();
    }
  },
);

const countryLocales = noticeCountries.flatMap((entry) =>
  (['zh-CN', 'en'] as const).map(
    (locale) => [entry.country.id, locale, entry] as const,
  ),
);

// review201-1 risk 3: the saved-draft notice stays only until a save.
test.each(countryLocales)(
  'the unreadable saved-draft notice goes once an edit replaces the draft, and a failed save shows only the storage notice (%s, %s, review201-1)',
  (_, locale, { country, questionnaire }) => {
    language.locale = locale;
    location.pathname = countryPath(country.id, 'simulate');
    const key = `${country.id}-immigration-draft-v${country.version}`;
    storage.set(key, '{broken');
    const page = questionnaire();
    page.settle();
    expect(statuses(page)).toEqual([
      t('form.draftUnreadable', locale),
      t('form.saved', locale),
    ]);
    expect(storage.get(key)).toBe('{broken');
    page.edit({ simulationDate: '2026-01-05' });
    expect(statuses(page)).toEqual([t('form.saved', locale)]);
    expect(draftStorage(country).draft?.simulationDate).toBe('2026-01-05');
    page.unmount();

    storage.set(key, '{broken');
    const failing = questionnaire();
    failing.settle();
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    failing.edit({ simulationDate: '2026-01-06' });
    expect(statuses(failing)).toEqual([t('form.storageUnavailable', locale)]);
    expect(storage.get(key)).toBe('{broken');
    failing.unmount();
  },
);

// review201-1 risk 4: without a link, the result and comparison pages say
// when the saved draft cannot be read.
test.each(countryLocales)(
  'the result and comparison pages say the saved draft cannot be read, and a readable draft shows without it (%s, %s, review201-1)',
  (_, locale, { country, finished }) => {
    language.locale = locale;
    // review201-2: worded for these pages.
    const notice = t('result.draftUnreadable', locale);
    const key = `${country.id}-immigration-draft-v${country.version}`;
    const answers = country.storedAnswers?.encode(finished()) ?? finished();
    for (const saved of ['{broken', JSON.stringify({ ...answers, step: -1 })]) {
      storage.set(key, saved);
      location.pathname = countryPath(country.id, 'result');
      const page = mount(() => ResultPage({ country }));
      page.settle();
      expect(statuses(page)).toEqual([notice]);
      expect(
        page.find(
          (element) => element.props.children === t('result.empty', locale),
        ),
      ).toHaveLength(1);
      page.unmount();
      location.pathname = countryPath(country.id, 'whatif');
      const view = openComparisonView(country);
      expect(statuses(view)).toEqual([notice]);
      expect(
        view.find(
          (element) => element.props.children === t('whatif.empty', locale),
        ),
      ).toHaveLength(1);
      view.unmount();
      expect(storage.get(key)).toBe(saved);
    }
    draftStorage(country, finished());
    location.pathname = countryPath(country.id, 'result');
    const page = mount(() => ResultPage({ country }));
    page.settle();
    expect(page.find((element) => element.type === ResultView)).toHaveLength(1);
    expect(statuses(page)).not.toContain(notice);
    page.unmount();
    location.pathname = countryPath(country.id, 'whatif');
    const view = openComparisonView(country);
    expect(
      view.find((element) => element.props.before !== undefined),
    ).toHaveLength(1);
    expect(statuses(view)).not.toContain(notice);
    view.unmount();
  },
);

// review201-2: the questionnaire form checks each change of a date, month or
// date-and-time input before the field's own handler runs, as React calls
// capture handlers first; a stopped change never reaches the field.
type ChangedInput = { type: string; value: string; id: string };
function change(page: ReturnType<typeof mount>, target: ChangedInput) {
  const [form] = page.find((element) => element.type === 'form');
  let stopped = false;
  (form.props.onChangeCapture as (event: object) => void)({
    target,
    stopPropagation: () => (stopped = true),
  });
  page.settle();
  return stopped;
}
const shellPages = [
  AustraliaSimulatePage,
  CanadaSimulatePage,
  GermanySimulatePage,
  GreeceSimulatePage,
  IrelandSimulatePage,
  JapanSimulatePage,
  MalaysiaSimulatePage,
  NewZealandSimulatePage,
  PortugalSimulatePage,
  SpainSimulatePage,
  UnitedStatesSimulatePage,
].map((Page) => {
  const { country } = (Page() as ReactElement<{ country: AnyCountry }>).props;
  return [country.id, country, shellQuestionnaire(country)] as const;
});
const writeCountries = [
  ['uk', uk as unknown as AnyCountry, ukQuestionnaire] as const,
  ...shellPages,
];

// Task 272: answers of the wrong shape can make a country's checks throw
// (Germany, the US); Greece refuses them (task 273). Either way the draft
// cannot be read; storage is available.
const misshapenAnswers: Record<string, object> = {
  de: { mobility: { titles: 'x' } },
  us: {
    pathway: 'US-FAMILY',
    admission: {
      process: 'consular',
      visaAtFiling: 'unavailable',
      nvcFilingOpensOn: 'x',
    },
  },
  gr: { pathways: ['GR-LONG-TERM'], permits: [null] },
};
const misshapenDrafts = shellPages.flatMap(([id, country, questionnaire]) =>
  misshapenAnswers[id]
    ? (['zh-CN', 'en'] as const).map((locale) => {
        const draft = { ...country.createDraft(), ...misshapenAnswers[id] };
        return [id, locale, { country, questionnaire, draft }] as const;
      })
    : [],
);

test.each(misshapenDrafts)(
  'a %s draft whose answers have the wrong shape is reported as unreadable, not as unavailable storage, and stays until edited (%s, task 272)',
  (id, locale, { country, questionnaire, draft }) => {
    language.locale = locale;
    const key = draftKeyOf(country);
    const saved = JSON.stringify(draft);
    if (id === 'gr') expect(country.decodeDraft(draft)).toBeUndefined();
    else expect(() => country.decodeDraft(draft)).toThrow();
    storage.set(key, saved);
    expect(draftStorage(country)).toEqual({
      draft: undefined,
      available: true,
      rejected: true,
    });
    const notice = t('result.draftUnreadable', locale);
    location.pathname = countryPath(country.id, 'result');
    const result = mount(() => ResultPage({ country }));
    result.settle();
    expect(statuses(result)).toEqual([notice]);
    result.unmount();
    location.pathname = countryPath(country.id, 'whatif');
    const comparison = openComparisonView(country);
    expect(statuses(comparison)).toEqual([notice]);
    comparison.unmount();
    location.pathname = countryPath(country.id, 'simulate');
    const form = questionnaire();
    form.settle();
    expect(statuses(form)).toEqual([
      t('form.draftUnreadable', locale),
      t('form.saved', locale),
    ]);
    expect(storage.get(key)).toBe(saved);
    form.edit({ simulationDate: '2026-01-05' });
    expect(statuses(form)).toEqual([t('form.saved', locale)]);
    expect(draftStorage(country).draft?.simulationDate).toBe('2026-01-05');
    form.unmount();

    // A saved scenario with these answers is marked; the list still shows.
    const scenario = { id: 'a', name: 'A', savedAt: '2026-12-24', draft };
    storage.set(scenariosKeyOf(country), JSON.stringify([scenario]));
    const { scenarios, available } = readScenarios(country);
    expect(available).toBe(true);
    expect(scenarios).toMatchObject([{ name: 'A', invalid: true }]);

    // Storage that refuses to be read is still reported as unavailable.
    storage.set(key, saved);
    vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    const denied = questionnaire();
    denied.settle();
    expect(statuses(denied)).toEqual([t('form.storageUnavailable', locale)]);
    expect(storage.get(key)).toBe(saved);
    denied.unmount();
  },
);

test('a draft that throws while being restored cannot be read; storage is available (task 272)', () => {
  const country: AnyCountry = {
    ...shellPages[0][1],
    restoreStoredDraft: () => {
      throw new TypeError();
    },
  };
  storage.set(draftKeyOf(country), JSON.stringify(country.createDraft()));
  expect(draftStorage(country)).toEqual({
    draft: undefined,
    available: true,
    rejected: true,
  });
});

test.each(misshapenDrafts)(
  'a link with the same %s answers is a link that cannot be read, beside a local draft that cannot be read either (%s, task 272)',
  (_, locale, { country, questionnaire, draft }) => {
    language.locale = locale;
    const saved = JSON.stringify(draft);
    storage.set(draftKeyOf(country), saved);
    const link = Buffer.from(
      JSON.stringify({ country: country.id, v: country.version, draft }),
    ).toString('base64url');
    openLink(country, '#s=' + link);
    const form = questionnaire();
    form.settle();
    expect(statuses(form)).toEqual([
      t('share.unreadableForm', locale),
      t('form.draftUnreadable', locale),
      t('form.saveOnResults', locale),
    ]);
    form.unmount();
    location.pathname = countryPath(country.id, 'result');
    const result = mount(() => ResultPage({ country }));
    result.settle();
    expect(statuses(result)).toEqual([t('share.unreadable', locale)]);
    result.unmount();
    expect(storage.get(draftKeyOf(country))).toBe(saved);
  },
);

/**
 * What is done to the fields with an error once it is shown: the sections
 * they are in, closed by hand, that are opened, and the one moved to.
 */
function watchFields() {
  const done = vi.fn();
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => run());
  vi.spyOn(document, 'getElementById').mockImplementation(
    (id) =>
      ({
        closest: (section: string) => ({
          setAttribute: (name: string) => done(`${section} of ${id}`, name),
        }),
        focus: () => done(id),
      }) as unknown as HTMLElement,
  );
  return done;
}

test('a link with a clearly mistyped year keeps the evidence for other dates on the way to the field (task 296)', () => {
  // The housing counts only on a day before the permanent permit.
  const draft: PortugalDraft = {
    ...pt.createDraft(),
    completed: true,
    simulationDate: '2026-11-23',
    route: 'other',
    targets: ['permanent'],
    permits: [{ kind: 'permanent', from: '2026-11-01' }],
    trips: [],
    birthDate: '0001-01-01',
    residence: { accommodation: 'documented' },
  };
  location.pathname = countryPath('pt', 'result');
  location.hash = `#s=${encodeDraft({ ...pt, activeAnswers: undefined }, draft)}`;
  const page = mount(() => ResultPage({ country: pt }));
  page.settle();
  const [edit] = page.find(({ type }) => type === Link);
  expect(
    linkedResultDraft(
      pt,
      new URL(edit.props.href as string, location).hash,
      'comparison',
    )?.draft?.residence.accommodation,
  ).toBe('documented');
  page.unmount();
});

test.each<
  [
    string,
    AnyCountry,
    () => ReturnType<typeof ukQuestionnaire>,
    CountryDraft,
    string,
  ]
>([
  [
    'Portugal, the end of a permit',
    pt as unknown as AnyCountry,
    shellQuestionnaire(pt),
    {
      ...pt.createDraft(),
      step: 1,
      targets: ['permanent'],
      permits: [{ kind: 'temporary', from: '2024-01-01', to: '9999-12-31' }],
    } as PortugalDraft,
    'pt-permits-0-to',
  ],
  [
    'the UK, the day of a Student application',
    uk as unknown as AnyCountry,
    ukQuestionnaire,
    {
      ...createDraft(),
      step: 2,
      timeline: {
        ...createDraft().timeline,
        episodes: [
          {
            route: 'STUDENT',
            role: 'MAIN',
            validFrom: '2025-09-01',
            validTo: '2028-08-31',
            studentFunds: { appliedOn: '9999-12-31' },
          },
        ],
      },
    } as Draft,
    'episode-0-student-appliedOn',
  ],
])(
  'going on with 9999 in a box that can be left blank says that it can (%s, task 296)',
  (_, country, questionnaire, draft, id) => {
    location.pathname = countryPath(country.id, 'simulate');
    location.hash = '';
    draftStorage(country, draft);
    watchFields();
    const page = questionnaire();
    page.settle();
    const [form] = page.find((element) => element.type === 'form');
    (form.props.onSubmitCapture as (event: object) => void)({
      currentTarget: {
        querySelectorAll: () => [{ id, type: 'date', value: '9999-12-31' }],
      },
      preventDefault: () => {},
      stopPropagation: () => {},
    });
    page.settle();
    expect(page.errors()).toEqual({ [id]: 'error.yearNoEnd' });
    page.unmount();
  },
);

// Task 296: finished before the year was checked. All three ask for the date
// on their first step.
test.each(
  noticeCountries.flatMap((entry) =>
    (['zh-CN', 'en'] as const).map(
      (locale) => [entry.country.id, locale, entry] as const,
    ),
  ),
)(
  'finished %s answers with a clearly mistyped year say so wherever they are opened, and lead to the field (%s)',
  (id, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    const [year, field] =
      id === 'uk'
        ? ['0001-01-01', 'dob']
        : ['9999-12-31', `${id}-simulationDate`];
    const answers = finished();
    const mistyped = (
      id === 'uk'
        ? {
            ...answers,
            timeline: { ...(answers as Draft).timeline, dateOfBirth: year },
          }
        : { ...answers, simulationDate: year }
    ) as CountryDraft;
    const [{ title }] = country.steps(answers);
    const correction = t('result.yearToCorrect', locale)
      .replace('{step}', t(title, locale))
      .replace('{date}', year);
    const said = (page: ReturnType<typeof mount>) =>
      page.find(({ type }) => type === 'p').map(({ props }) => props.children);
    const links = (page: ReturnType<typeof mount>) =>
      page.find(({ type }) => type === Link).map(({ props }) => props.href);
    const simulate = countryPath(country.id, 'simulate');
    const focus = watchFields();
    const key = draftKeyOf(country);
    const link = `#s=${encodeDraft(country, mistyped)}`;
    for (const hash of ['', link]) {
      storage.clear();
      if (!hash) storage.set(key, JSON.stringify(mistyped));
      location.hash = hash;
      location.pathname = countryPath(country.id, 'result');
      const result = mount(() => ResultPage({ country }));
      result.settle();
      expect(said(result)).toContain(correction);
      expect(statuses(result)).toEqual([]);
      expect(result.find(({ type }) => type === ResultView)).toEqual([]);
      const [edit] = links(result) as string[];
      expect(edit.startsWith(simulate)).toBe(true);
      result.unmount();
      location.pathname = countryPath(country.id, 'whatif');
      const comparison = openComparisonView(country);
      expect(said(comparison)).toEqual([correction]);
      expect(links(comparison)).toEqual([simulate + hash]);
      comparison.unmount();
      // From the link of the result page, or the one shared.
      for (const from of new Set([edit.slice(simulate.length), hash])) {
        location.pathname = simulate;
        location.hash = from;
        focus.mockClear();
        const page = questionnaire();
        page.settle();
        expect(page.draft().completed).toBe(false);
        expect(page.draft().step).toBe(0);
        expect(page.errors()).toEqual({ [field]: 'error.year' });
        expect(focus.mock.lastCall).toEqual([field]);
        page.unmount();
      }
    }
    // Among the saved scenarios it is one to correct.
    storage.clear();
    location.hash = '';
    saveScenario(country, 'mistyped', mistyped);
    const list = SavedScenarios({ country, draft: undefined }) as ReactElement<{
      country: AnyCountry;
    }>;
    const cards = mount(() =>
      (list.type as (props: object) => ReactNode)(list.props),
    );
    cards.settle();
    expect(said(cards)).toContain(t('scenarios.needsCorrection', locale));
    cards.unmount();
    // Going on to the results from the last step, it leads back as well.
    const steps = country.steps(answers);
    storage.set(
      key,
      JSON.stringify({
        ...mistyped,
        completed: false,
        step: steps.at(-1)!.step,
      }),
    );
    location.pathname = simulate;
    push.mockClear();
    const page = questionnaire();
    page.settle();
    expect(page.draft().step).toBe(steps.at(-1)!.step);
    expect(page.errors()).toEqual({});
    const [form] = page.find((element) => element.type === 'form');
    (form.props.onSubmit as (event: object) => void)({
      preventDefault: () => {},
    });
    page.settle();
    expect(push).not.toHaveBeenCalled();
    expect(page.draft().step).toBe(0);
    expect(page.errors()).toEqual({ [field]: 'error.year' });
    page.unmount();
  },
);

test.each(writeCountries)(
  'going on from a %s step with errors opens every section with one in it and moves to the first, each time (task 296)',
  (_, country, questionnaire) => {
    location.pathname = countryPath(country.id, 'simulate');
    draftStorage(country, country.createDraft());
    const done = watchFields();
    const page = questionnaire();
    page.settle();
    page.edit({ simulationDate: '' });
    for (let time = 0; time < 2; time++) {
      done.mockClear();
      const [form] = page.find((element) => element.type === 'form');
      (form.props.onSubmit as (event: object) => void)({
        preventDefault: () => {},
      });
      page.settle();
      const ids = Object.keys(page.errors());
      expect(ids.length).toBeGreaterThan(0);
      expect(done.mock.calls).toEqual([
        ...ids.map((id) => [`details of ${id}`, 'open']),
        [ids[0]],
      ]);
    }
    page.unmount();
  },
);

test.each(writeCountries)(
  'going on from a %s step with a clearly mistyped year stops there, beside the first such box, and nothing saved is touched (task 296)',
  (_, country, questionnaire) => {
    location.pathname = countryPath(country.id, 'simulate');
    const key = `${country.id}-immigration-draft-v${country.version}`;
    const focus = watchFields();
    const page = questionnaire();
    page.settle();
    page.edit({ simulationDate: '2026-01-05' });
    const saved = storage.get(key);
    /** Whether “continue” was stopped before the step itself is checked. */
    const stopped = (...inputs: object[]) => {
      const [form] = page.find((element) => element.type === 'form');
      const event = {
        currentTarget: { querySelectorAll: () => inputs },
        preventDefault: vi.fn(),
        stopPropagation: vi.fn(),
      };
      (form.props.onSubmitCapture as (event: object) => void)(event);
      page.settle();
      expect(event.preventDefault.mock.calls).toEqual(
        event.stopPropagation.mock.calls,
      );
      return event.stopPropagation.mock.calls.length > 0;
    };
    const fine = [
      { id: 'a', type: 'date', value: '1900-01-01' },
      { id: 'b', type: 'date', value: '2100-12-31' },
      { id: 'c', type: 'month', value: '2029-01' },
      { id: 'd', type: 'date', value: '' },
      { id: 'e', type: 'text', value: '0019-01-05' },
      { id: 'f', type: 'number', value: '2205' },
    ];
    expect(stopped(...fine)).toBe(false);
    expect(page.errors()).toEqual({});
    for (const [type, value] of [
      ['date', '0019-01-05'],
      ['date', '1899-12-31'],
      ['date', '2101-01-01'],
      ['month', '0202-01'],
      ['datetime-local', '2205-01-05T10:00'],
    ]) {
      focus.mockClear();
      const wrong = { id: 'born', type, value };
      expect(
        stopped(...fine, wrong, { ...wrong, id: 'left' }),
        `${type} ${value}`,
      ).toBe(true);
      expect(page.errors()).toEqual({
        born: 'error.year',
        left: 'error.year',
      });
      expect(focus.mock.calls).toEqual([
        ['details of born', 'open'],
        ['details of left', 'open'],
        ['born'],
      ]);
    }
    expect(page.draft().simulationDate).toBe('2026-01-05');
    expect(storage.get(key)).toBe(saved);
    page.unmount();
  },
);

test.each(writeCountries)(
  'a %s date, month or date and time with a year of more than four digits is stopped with a message on its field, and the saved draft still reads (review201-2)',
  (_, country, questionnaire) => {
    location.pathname = countryPath(country.id, 'simulate');
    const key = `${country.id}-immigration-draft-v${country.version}`;
    const page = questionnaire();
    page.settle();
    page.edit({ simulationDate: '2026-01-05' });
    const saved = storage.get(key);
    const id = `${country.id}-answer`;
    for (const [type, value] of [
      ['date', '12026-01-05'],
      ['date', '275760-12-31'],
      ['month', '12026-01'],
      ['datetime-local', '12026-01-05T10:00'],
    ]) {
      expect(change(page, { type, value, id }), `${type} ${value}`).toBe(true);
      expect(page.errors()).toEqual({ [id]: 'form.yearDigits' });
    }
    expect(page.draft().simulationDate).toBe('2026-01-05');
    expect(storage.get(key)).toBe(saved);
    expect(draftStorage(country).rejected).toBeUndefined();
    // A four-digit year goes on to the field, whose write clears the message.
    expect(change(page, { type: 'date', value: '2026-02-01', id })).toBe(false);
    page.edit({ simulationDate: '2026-02-01' });
    expect(page.errors()).toEqual({});
    page.unmount();
  },
);

test('free text shaped like a long year is not checked, so a German job id 12345-01 is saved (review201-2)', () => {
  location.pathname = countryPath('de', 'simulate');
  const page = shellQuestionnaire(de as never)();
  page.settle();
  const id = 'de-route-R03-blueCard-employment-0-jobId';
  expect(change(page, { type: 'text', value: '12345-01', id })).toBe(false);
  expect(page.errors()).toEqual({});
  page.edit({
    mobility: { blueCard: { employment: [{ jobId: '12345-01' }] } },
  });
  expect(storage.get('de-immigration-draft-v1')).toContain(
    '"jobId":"12345-01"',
  );
  expect(draftStorage(de).draft?.mobility?.blueCard).toMatchObject({
    employment: [{ jobId: '12345-01' }],
  });
  page.unmount();
});

test('a Canadian trip can be removed while a later saved trip still has a five-digit year (review201-2)', () => {
  location.pathname = countryPath('ca', 'simulate');
  const key = 'ca-immigration-draft-v1';
  const legacy = { departed: '12026-01-01', returned: '12026-01-10' };
  const draft = {
    ...ca.createDraft(),
    answers: {
      trips: [{ departed: '2024-01-01', returned: '2024-01-10' }, legacy],
    },
  };
  storage.set(key, JSON.stringify(draft));
  expect(draftStorage(ca).rejected).toBeUndefined();
  const page = shellQuestionnaire(ca)();
  page.settle();
  page.edit({ answers: { trips: [legacy] } });
  expect(page.draft()).toMatchObject({ answers: { trips: [legacy] } });
  expect(JSON.parse(storage.get(key)!).answers.trips).toEqual([legacy]);
  page.unmount();
});

// review201-2 risk 2: loading a saved scenario that cannot be read keeps the
// notice; loading one that can be read replaces the page as before.
test.each(countryLocales)(
  'a saved scenario that cannot be loaded keeps the unreadable-draft notice on the result page (%s, %s, review201-2)',
  (_, locale, { country, finished }) => {
    language.locale = locale;
    const notice = t('result.draftUnreadable', locale);
    storage.set(
      `${country.id}-immigration-draft-v${country.version}`,
      '{broken',
    );
    location.pathname = countryPath(country.id, 'result');
    const page = mount(() => ResultPage({ country }));
    page.settle();
    expect(statuses(page)).toEqual([notice]);
    const load = (draft?: CountryDraft) => {
      const [scenarios] = page.find(
        (element) => element.type === SavedScenarios,
      );
      (scenarios.props.onLoad as (draft?: CountryDraft) => void)(draft);
      page.settle();
    };
    load(undefined);
    expect(statuses(page)).toEqual([notice]);
    load(finished());
    expect(page.find((element) => element.type === ResultView)).toHaveLength(1);
    expect(statuses(page)).not.toContain(notice);
    page.unmount();
  },
);

// review201-3 risk 1: a browser without month inputs shows the US month
// question as a text box, but the page still gave it type month.
test('a month box a browser shows as text is still checked by the type the page gave it (review201-3)', () => {
  location.pathname = countryPath('us', 'simulate');
  const page = shellQuestionnaire(us)();
  page.settle();
  const id = 'us-admission-visaAtFilingByMonth-0-month';
  const shownAs = (given: string) => ({
    type: 'text',
    getAttribute: (name: string) => (name === 'type' ? given : null),
    id,
  });
  expect(change(page, { ...shownAs('month'), value: '12026-01' })).toBe(true);
  expect(page.errors()).toEqual({ [id]: 'form.yearDigits' });
  expect(change(page, { ...shownAs('month'), value: '2026-01' })).toBe(false);
  page.edit({ simulationDate: '2026-01-05' });
  expect(page.errors()).toEqual({});
  // A real text box keeps its free text.
  expect(change(page, { ...shownAs('text'), value: '12345-01' })).toBe(false);
  expect(page.errors()).toEqual({});
  page.unmount();
});

// Every id is a shown, enabled date input, as a row moved up to the id of a
// removed one, or another question, still is.
function datesShown() {
  vi.spyOn(document, 'getElementById').mockImplementation(
    () =>
      ({
        type: 'date',
        getAttribute: () => 'date',
        disabled: false,
      }) as unknown as HTMLElement,
  );
}

// review201-4 risk 1: a year message explains only the change it stopped;
// the next change written to the draft takes every such message away.
test.each(noticeCountries.map((entry) => [entry.country.id, entry] as const))(
  'the next change written to the %s draft clears every year message (review201-4)',
  (_, { country, questionnaire }) => {
    location.pathname = countryPath(country.id, 'simulate');
    const page = questionnaire();
    page.settle();
    datesShown();
    const ids = ['0-from', '1-from', 'other'].map(
      (name) => `${country.id}-${name}`,
    );
    for (const id of ids)
      expect(change(page, { type: 'date', value: '12026-01-05', id })).toBe(
        true,
      );
    expect(Object.keys(page.errors())).toEqual(ids);
    page.edit({ simulationDate: '2026-01-05' });
    expect(page.errors()).toEqual({});
    page.unmount();
  },
);

test('removing an earlier US trip whose date was stopped clears the message instead of leaving it on the trip moved up (review201-4)', () => {
  location.pathname = countryPath('us', 'simulate');
  const later = { departed: '2025-03-01', returned: '2025-03-10' };
  storage.set(
    'us-immigration-draft-v1',
    JSON.stringify({
      ...us.createDraft(),
      trips: [{ departed: '2024-01-01', returned: '2024-01-10' }, later],
    }),
  );
  const page = shellQuestionnaire(us)();
  page.settle();
  datesShown();
  // The first trip's departure keeps its date; the message is beside it.
  const id = 'us-trips-0-departed';
  expect(change(page, { type: 'date', value: '12024-01-01', id })).toBe(true);
  expect(page.errors()).toEqual({ [id]: 'form.yearDigits' });
  // Removing the first trip moves the second up to the same id.
  page.edit({ trips: [later] });
  expect(page.draft()).toMatchObject({ trips: [later] });
  expect(page.errors()).toEqual({});
  page.unmount();
});

// review201-4 risk 2 and review201-5: a browser without month inputs shows
// the US month question as a text box. The answer is the month once the text
// is a whole month, and unanswered until then; meanwhile the field notes the
// format, and its input points to that note.
test('a US month typed into a text box is the answer once whole and unanswered until then, with a format note meanwhile (review201-4, review201-5)', () => {
  let month: string | undefined;
  let errors: Record<string, TranslationKey> = {};
  const dispatch = vi.fn((action: EditAction) => {
    month = (action as { value: string | null }).value ?? undefined;
    // As in the questionnaire, a write clears the year messages.
    errors = withoutYearErrors(errors);
  });
  const id = 'us-row-month';
  const question = mount(() => {
    const [element] = UnitedStatesQuestions({
      questions: [
        {
          id,
          label: 'Month',
          required: true,
          type: 'month',
          state: month ? 'answered' : 'unanswered',
          ...(month && { value: month }),
        },
      ],
      errors,
      dispatch,
    }) as unknown as ReactElement<object>[];
    return (element.type as (props: object) => ReactNode)(element.props);
  });
  question.settle();
  const input = () =>
    question.find((element) => element.type === 'input')[0].props;
  const note = () =>
    question.find((element) => element.type === Field)[0].props.error;
  const type = (value: string) => {
    (input().onChange as (event: object) => void)({ target: { value } });
    question.settle();
  };
  const expectPartial = (text: string) => {
    expect(month).toBeUndefined();
    expect(input().value).toBe(text);
    expect(note()).toBe('us.error.monthFormat');
    expect(input()['aria-invalid']).toBe(true);
    expect(input()['aria-describedby']).toBe(`${id}-error`);
  };
  for (const partial of ['2', '2026', '2026-', '2026-1', '2026-13']) {
    type(partial);
    expectPartial(partial);
  }
  // Partial text is never written, only an unanswered month.
  expect(dispatch.mock.calls.map(([action]) => action)).toEqual(
    Array(5).fill({ type: 'set', id, value: null }),
  );
  type('2026-01');
  expect(dispatch).toHaveBeenLastCalledWith({
    type: 'set',
    id,
    value: '2026-01',
  });
  expect(input().value).toBe('2026-01');
  expect(note()).toBeUndefined();
  expect(input()['aria-invalid']).toBeUndefined();
  // review201-5 risk 1: a whole month changed into partial text is no longer
  // the answer, so the draft does not keep the old month.
  type('2026-0');
  expectPartial('2026-0');
  type('2026-02');
  expect(month).toBe('2026-02');
  type('');
  expect(dispatch).toHaveBeenLastCalledWith({ type: 'set', id, value: null });
  expect(input().value).toBe('');
  expect(note()).toBeUndefined();
  // review201-5 risk 2: after a year message, text that is no longer a year
  // of more than four digits shows the format note instead.
  errors = { [id]: 'form.yearDigits' };
  question.settle();
  expect(note()).toBe('form.yearDigits');
  type('12026');
  expect(errors).toEqual({});
  expectPartial('12026');
  // A browser with month inputs only ever gives whole months, written at once.
  type('2027-02');
  expect(dispatch).toHaveBeenLastCalledWith({
    type: 'set',
    id,
    value: '2027-02',
  });
  expect(t('us.error.monthFormat', 'zh-CN')).toBe('请按 YYYY-MM 填写月份。');
  expect(t('us.error.monthFormat', 'en')).toBe('Enter the month as YYYY-MM.');
  question.unmount();
});

// Task 269: choosing to enter a number (or date) before typing it is kept by
// the field; the draft stays unanswered until something is entered.
test('a US number with a stated alternative keeps "enter a number" in the field, not in the draft (task 269)', () => {
  let value: string | undefined;
  const dispatch = vi.fn((action: EditAction) => {
    value = (action as { value: string | null }).value ?? undefined;
  });
  const id = 'us-family-cspaAge';
  const question = mount(() => {
    const [element] = UnitedStatesQuestions({
      questions: [
        {
          id,
          label: 'Age',
          required: false,
          type: 'number',
          integer: false,
          min: 0,
          alternatives: [{ value: 'pending', label: 'Pending' }],
          state: value === undefined ? 'unanswered' : 'answered',
          ...(value !== undefined && { value }),
        },
      ],
      errors: {},
      dispatch,
    }) as unknown as ReactElement<object>[];
    return (element.type as (props: object) => ReactNode)(element.props);
  });
  question.settle();
  const select = () =>
    question.find((element) => element.type === 'select')[0].props;
  const input = () =>
    question.find((element) => element.type === 'input')[0]?.props;
  const choose = (mode: string) => {
    (select().onChange as (event: object) => void)({ target: { value: mode } });
    question.settle();
  };
  const type = (text: string) => {
    (input()!.onChange as (event: object) => void)({ target: { value: text } });
    question.settle();
  };
  expect(input()).toBeUndefined();
  choose('entered');
  expect(dispatch).not.toHaveBeenCalled();
  expect(select().id).toBe(`${id}-mode`);
  expect(input()!.id).toBe(id);
  type('12');
  expect(dispatch).toHaveBeenLastCalledWith({ type: 'set', id, value: '12' });
  // Emptying the box clears the answer but keeps the box.
  type('');
  expect(dispatch).toHaveBeenLastCalledWith({ type: 'set', id, value: null });
  expect(input()!.id).toBe(id);
  choose('pending');
  expect(dispatch).toHaveBeenLastCalledWith({
    type: 'set',
    id,
    value: 'pending',
  });
  expect(input()).toBeUndefined();
  // Back to entering a number clears the stated alternative.
  choose('entered');
  expect(dispatch).toHaveBeenLastCalledWith({ type: 'set', id, value: null });
  expect(input()!.id).toBe(id);
  choose('');
  expect(input()).toBeUndefined();
  expect(dispatch).toHaveBeenCalledTimes(5);
  // A reopened draft's number, emptied to type another, keeps the box too.
  value = '12';
  question.settle();
  expect(input()!.value).toBe('12');
  type('');
  expect(value).toBeUndefined();
  expect(input()!.id).toBe(id);
  type('13');
  expect(input()!.value).toBe('13');
  question.unmount();
});

// review201-5 risk 1: a month left unanswered by partial text stops the
// questionnaire at that required month, where the old month would have passed.
test('a US month row left unanswered stops the questionnaire at that month (review201-5)', () => {
  const draft = (row: object): UsDraft => {
    const finished = finishedUs();
    return {
      ...finished,
      admission: {
        ...finished.admission,
        visaAtDecisionByMonth: [{ availability: 'unavailable', ...row }],
      },
    } as UsDraft;
  };
  const monthErrors = (answers: UsDraft) =>
    unitedStatesSteps(answers).flatMap(({ step }) =>
      Object.entries(us.validateStep({ ...answers, step })).filter(([key]) =>
        key.endsWith('visaAtDecisionByMonth-0-month'),
      ),
    );
  expect(monthErrors(draft({ month: '2026-12' }))).toEqual([]);
  expect(monthErrors(draft({}))).toEqual([
    [
      expect.stringContaining('visaAtDecisionByMonth-0-month'),
      'us.error.required',
    ],
  ]);
});

// Task 204 (review201-6 suggestion 1): a month text box submitted with partial
// text is stopped as unanswered, but the field keeps noting the format, as the
// box is not empty. An emptied box asks for an answer; a year or duplicate
// message still comes first. The error itself, the summary and the jump to the
// field are unchanged, and the partial text is never saved or shared.
test.each(['en', 'zh-CN'] as const)(
  'a US month text box submitted with partial text keeps the format note in %s (task 204)',
  (locale) => {
    language.locale = locale;
    location.pathname = countryPath('us', 'simulate');
    vi.stubGlobal('requestAnimationFrame', (run: () => void) => run());
    const jump = vi.spyOn(document, 'getElementById');
    const step = 10;
    const kept = { month: '2026-01', availability: 'unavailable' };
    const unanswered = { availability: 'unavailable' };
    const finished = finishedUs();
    storage.set(
      'us-immigration-draft-v1',
      JSON.stringify({
        ...finished,
        completed: false,
        step,
        admission: {
          ...finished.admission,
          visaAtDecisionByMonth: [kept, unanswered],
        },
      }),
    );
    type Shown = {
      draft: UsDraft;
      errors: Record<string, TranslationKey>;
    };
    let latest: Shown | undefined;
    // Each row's month question, as the US step renders it.
    const page = mount(() =>
      QuestionnaireShell({
        country: us,
        children: ({ draft, errors, update }) => {
          latest = { draft, errors };
          const day = '2026-11-21';
          const dispatch = (action: EditAction) =>
            update({
              admission: unitedStatesMachine.applyEdit(draft, action, day)
                .admission,
            });
          const table = unitedStatesMachine
            .getQuestions(draft, step, locale, day)
            .flatMap(({ questions }) => questions)
            .find(({ id }) => id === 'us-admission-visaAtDecisionByMonth');
          const rows = table?.type === 'list' ? table.rows : [];
          return rows.map((row) => {
            const [element] = UnitedStatesQuestions({
              questions: (row.type === 'group' ? row.children : []).filter(
                ({ id }) => id.endsWith('-month'),
              ),
              errors,
              dispatch,
            }) as unknown as ReactElement<object>[];
            return (element.type as (props: object) => ReactNode)(
              element.props,
            );
          });
        },
      }),
    );
    page.settle();
    const id = 'us-admission-visaAtDecisionByMonth-1-month';
    const input = () =>
      page.find(
        (element) => element.type === 'input' && element.props.id === id,
      )[0].props;
    // The text shown beside the field.
    const note = () => {
      const [field] = page.find(
        (element) => element.type === Field && element.props.id === id,
      );
      const view = mount(() => Field(field.props as never));
      view.settle();
      const [shown] = view.find(
        (element) => element.props.id === `${id}-error`,
      );
      view.unmount();
      return shown?.props.children;
    };
    const type = (value: string) => {
      (input().onChange as (event: object) => void)({ target: { value } });
      page.settle();
    };
    const submit = () => {
      jump.mockClear();
      const [form] = page.find((element) => element.type === 'form');
      (form.props.onSubmit as (event: object) => void)({ preventDefault() {} });
      page.settle();
    };
    const summary = () =>
      page.find((element) => element.props.role === 'alert')[0]?.props.children;
    const [monthFormat, required] = {
      en: ['Enter the month as YYYY-MM.', 'Answer this question.'],
      'zh-CN': ['请按 YYYY-MM 填写月份。', '请回答这一项。'],
    }[locale];
    // The submission stops at the unanswered month and jumps to it, as before.
    const expectStopped = (shown: string) => {
      expect(latest!.errors).toEqual({ [id]: 'us.error.required' });
      expect(push).not.toHaveBeenCalled();
      expect(jump).toHaveBeenCalledWith(id);
      expect(summary()).toBe(t('form.fixErrors', locale));
      expect(note()).toBe(shown);
      expect(input()['aria-invalid']).toBe(true);
      expect(input()['aria-describedby']).toBe(`${id}-error`);
    };

    type('2026-0');
    expect(note()).toBe(monthFormat);
    submit();
    expectStopped(monthFormat);
    expect(input().value).toBe('2026-0');
    // The partial text is not in the saved draft or in either link.
    const answers = [kept, unanswered];
    expect(
      (draftStorage(us).draft as UsDraft).admission?.visaAtDecisionByMonth,
    ).toEqual(answers);
    for (const key of ['s', 'draft'])
      expect(
        linkedResultDraft(us, `#${key}=${encodeDraft(us, latest!.draft)}`)
          ?.draft?.admission?.visaAtDecisionByMonth,
      ).toEqual(answers);
    // Another partial text keeps the note; an emptied box asks for an answer.
    type('2026-13');
    submit();
    expectStopped(monthFormat);
    type('');
    expect(note()).toBe(required);
    submit();
    expectStopped(required);

    // A year of more than four digits is noted first.
    type('2026-0');
    expect(note()).toBe(monthFormat);
    expect(
      change(page, {
        type: 'text',
        getAttribute: (name: string) => (name === 'type' ? 'month' : null),
        id,
        value: '12026-0',
      } as ChangedInput),
    ).toBe(true);
    expect(latest!.errors).toEqual({ [id]: 'form.yearDigits' });
    expect(note()).toBe(t('form.yearDigits', locale));

    // A repeated month is noted first, also once changed into partial text.
    type('2026-01');
    expect(latest!.errors).toEqual({});
    submit();
    expect(latest!.errors).toEqual({ [id]: 'us.error.duplicate' });
    type('2026-0');
    expect(note()).toBe(t('us.error.duplicate', locale));
    submit();
    expectStopped(monthFormat);
    page.unmount();
  },
);

// A US list remounts its rows when it grows or shrinks, so a row moved up does
// not show month text typed in another row but not yet written (review201-4).
test('US list rows take new keys when a row is removed, so the row moved up starts without unwritten text (review201-4)', () => {
  const rowKeys = (rows: object[]) => {
    const finished = finishedUs();
    const draft = {
      ...finished,
      admission: { ...finished.admission, visaAtDecisionByMonth: rows },
    } as UsDraft;
    const table = unitedStatesMachine
      .getQuestions(draft, 10, 'en', '2026-11-21')
      .flatMap(({ questions }) => questions)
      .find(({ id }) => id === 'us-admission-visaAtDecisionByMonth')!;
    const question = mount(() => {
      const [element] = UnitedStatesQuestions({
        questions: [table],
        errors: {},
        dispatch: () => {},
      }) as unknown as ReactElement<object>[];
      return (element.type as (props: object) => ReactNode)(element.props);
    });
    question.settle();
    const [list] = question.find(
      (element) =>
        element.props.question === table && typeof element.type === 'function',
    );
    question.unmount();
    const shown = mount(() =>
      (list.type as (props: object) => ReactNode)(list.props),
    );
    shown.settle();
    const keys = shown
      .find((element) => element.type === 'fieldset')
      .map((element) => element.key);
    shown.unmount();
    return keys;
  };
  const before = rowKeys([{ month: '2026-01' }, { month: '2026-02' }]);
  const after = rowKeys([{ month: '2026-02' }]);
  expect(before).toEqual(['2-0', '2-1']);
  expect(after).toEqual(['1-0']);
  expect(before).not.toContain(after[0]);
});

// Task 203: finishing a questionnaire opened from a link keeps the local
// draft it replaces as the backup scenario, in every country.
const draftKeyOf = (country: AnyCountry) =>
  `${country.id}-immigration-draft-v${country.version}`;
const scenariosKeyOf = (country: AnyCountry) =>
  `${country.id}-immigration-scenarios-v${country.version}`;
// A readable local draft, not yet finished.
function localDraft(country: AnyCountry) {
  draftStorage(country, {
    ...country.createDraft(),
    simulationDate: '2026-01-05',
  });
  const local = draftStorage(country).draft;
  expect(local).toBeDefined();
  return local!;
}
// "Continue" on each step, then "View results"; returns the page opened.
function complete(page: ReturnType<typeof mount>) {
  for (let i = 0; i < 20 && !push.mock.calls.length; i++) {
    const [form] = page.find((element) => element.type === 'form');
    (form.props.onSubmit as (event: object) => void)({ preventDefault() {} });
    page.settle();
  }
  expect(push).toHaveBeenCalledTimes(1);
  return push.mock.calls[0][0] as string;
}
// The result page the questionnaire goes to, with its saved scenarios.
function openSavedResult(country: AnyCountry, hash = '') {
  location.pathname = countryPath(country.id, 'result');
  location.hash = hash;
  const page = mount(() => ResultPage({ country }));
  page.settle();
  const scenarios = mount(() => {
    const [props] = page.find((element) => element.type === SavedScenarios);
    const inner = SavedScenarios(props.props as never) as ReactElement<object>;
    return (inner.type as (props: object) => ReactNode)(inner.props);
  });
  scenarios.settle();
  const shown = () =>
    page.find((element) => element.type === ResultView)[0]?.props.draft;
  return { page, scenarios, shown };
}
function openLink(country: AnyCountry, hash: string) {
  push.mockClear();
  location.pathname = countryPath(country.id, 'simulate');
  location.hash = hash;
  window.history.replaceState(undefined, '');
}

test.each(countryLocales)(
  'finishing a %s questionnaire opened from a #s or #draft link keeps the local draft as the backup, which the result page restores (%s, task 203)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    const name = t('scenarios.beforeShare', locale);
    for (const prefix of ['#s=', '#draft=']) {
      storage.clear();
      const local = localDraft(country);
      openLink(country, prefix + encodeDraft(country, finished()));
      const form = questionnaire();
      form.settle();
      expect(statuses(form)).toEqual([t('form.editResult', locale)]);
      expect(complete(form)).toBe(countryPath(country.id, 'result'));
      expect(statuses(form)).toEqual([t('form.editResult', locale)]);
      form.unmount();
      const saved = draftStorage(country).draft;
      expect(saved).toMatchObject({
        completed: true,
        simulationDate: finished().simulationDate,
      });
      expect(
        readScenarios(country).scenarios.map(({ id, name, draft }) => ({
          id,
          name,
          draft,
        })),
      ).toEqual([{ id: 'before-share', name, draft: local }]);

      const { page, scenarios, shown } = openSavedResult(country);
      expect(shown()).toEqual(saved);
      const restore = scenarios.find(
        (element) =>
          element.props['aria-label'] ===
          `${t('scenarios.continue', locale)} ${name}`,
      );
      expect(restore).toHaveLength(1);
      expect(restore[0].props.href).toBe(countryPath(country.id, 'simulate'));
      (restore[0].props.onClick as () => void)();
      expect(draftStorage(country).draft).toEqual(local);
      scenarios.unmount();
      page.unmount();
    }
  },
);

test.each(countryLocales)(
  'finishing a %s questionnaire from a link without a local draft saves it with no backup (%s, task 203)',
  async (_, locale, { country, finished }) => {
    language.locale = locale;
    for (const prefix of ['#s=', '#draft=']) {
      storage.clear();
      // A new page holds no draft in memory either.
      vi.resetModules();
      const steps = (
        { jp: japanSteps, us: unitedStatesSteps } as Record<string, unknown>
      )[country.id];
      const Page = steps
        ? (await import('../components/questionnaire-shell')).QuestionnaireShell
        : (await import('../app/uk/simulate/page')).default;
      openLink(country, prefix + encodeDraft(country, finished()));
      const form = mount(() =>
        (Page as (props: object) => ReactNode)({
          country,
          steps,
          children: () => null,
        }),
      );
      form.settle();
      expect(complete(form)).toBe(countryPath(country.id, 'result'));
      form.unmount();
      expect(JSON.parse(storage.get(draftKeyOf(country))!)).toMatchObject({
        completed: true,
        simulationDate: finished().simulationDate,
      });
      expect(storage.has(scenariosKeyOf(country))).toBe(false);
    }
  },
);

test.each(countryLocales)(
  'a %s questionnaire opened from a link says the local draft cannot be read, and finishing it replaces that draft with no backup and opens the result (%s, task 203)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    const rejected = t('form.draftUnreadable', locale);
    for (const prefix of ['#s=', '#draft=']) {
      storage.clear();
      storage.set(draftKeyOf(country), '{broken');
      expect(draftStorage(country).rejected).toBe(true);
      for (const link of unreadableLinks(country, finished())) {
        openLink(country, prefix + link);
        const form = questionnaire();
        form.settle();
        expect(statuses(form)).toEqual([
          t('share.unreadableForm', locale),
          rejected,
          t('form.saveOnResults', locale),
        ]);
        form.unmount();
      }
      openLink(country, prefix + encodeDraft(country, finished()));
      const form = questionnaire();
      form.settle();
      expect(statuses(form)).toEqual([rejected, t('form.editResult', locale)]);
      expect(storage.get(draftKeyOf(country))).toBe('{broken');
      expect(complete(form)).toBe(countryPath(country.id, 'result'));
      form.unmount();
      const saved = draftStorage(country).draft;
      expect(saved).toMatchObject({
        completed: true,
        simulationDate: finished().simulationDate,
      });
      expect(storage.has(scenariosKeyOf(country))).toBe(false);
      const { page, scenarios, shown } = openSavedResult(country);
      expect(shown()).toEqual(saved);
      expect(statuses(page)).toEqual([]);
      scenarios.unmount();
      page.unmount();
    }
  },
);

// The text of each status line, with any parts joined.
const statusTexts = (page: ReturnType<typeof mount>) =>
  statuses(page).map((children) =>
    [children]
      .flat()
      .filter((part) => typeof part === 'string')
      .join(''),
  );

// Answers from a link that could not be saved open as that link, beside the
// unchanged local draft; the questionnaire said why.
function openUnsavedResult(
  country: AnyCountry,
  locale: 'zh-CN' | 'en',
  form: ReturnType<typeof mount> & { draft: () => CountryDraft },
  problem: TranslationKey = 'form.storageUnavailable',
) {
  const opened = complete(form);
  expect(statuses(form)).toContain(t(problem, locale));
  const answers = encodeDraft(country, { ...form.draft(), completed: true });
  form.unmount();
  expect(opened).toBe(countryPath(country.id, 'result') + '#s=' + answers);
  const result = openSavedResult(country, '#s=' + answers);
  expect(result.shown()).toEqual(
    decodeDraft(country, answers, 'show-correction', 'comparison'),
  );
  expect(result.shown()).toMatchObject({
    completed: true,
    simulationDate: form.draft().simulationDate,
  });
  expect(statusTexts(result.page)).toEqual([t('share.viewing', locale)]);
  return result;
}

test.each(countryLocales)(
  'without storage, a %s questionnaire opened from a link says so, and finishing it opens its result as a link with the viewing and storage notices (%s, task 203)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    const refuse = () => {
      throw new DOMException('Denied', 'SecurityError');
    };
    vi.stubGlobal('localStorage', {
      get length() {
        return refuse();
      },
      key: refuse,
      getItem: refuse,
      setItem: refuse,
      removeItem: refuse,
    });
    const unavailable = t('form.storageUnavailable', locale);
    for (const link of unreadableLinks(country, finished())) {
      openLink(country, '#s=' + link);
      const form = questionnaire();
      form.settle();
      expect(statuses(form)).toEqual([
        t('share.unreadableForm', locale),
        unavailable,
      ]);
      form.unmount();
    }
    for (const prefix of ['#s=', '#draft=']) {
      openLink(country, prefix + encodeDraft(country, finished()));
      const form = questionnaire();
      form.settle();
      expect(statuses(form)).toEqual([unavailable]);
      const { page, scenarios } = openUnsavedResult(country, locale, form);
      expect(
        scenarios.find(
          (element) =>
            element.props.children === t('scenarios.unavailable', locale),
        ),
      ).toHaveLength(1);
      scenarios.unmount();
      page.unmount();
    }
    expect(storage.size).toBe(0);
  },
);

test.each(countryLocales)(
  'when storage refuses writes, finishing a %s questionnaire from a link keeps the local draft and opens this result as a link (%s, task 203)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    for (const prefix of ['#s=', '#draft=']) {
      storage.clear();
      vi.restoreAllMocks();
      const local = localDraft(country);
      const before = new Map(storage);
      vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
        throw new DOMException('Full', 'QuotaExceededError');
      });
      openLink(country, prefix + encodeDraft(country, finished()));
      const form = questionnaire();
      form.settle();
      expect(statuses(form)).toEqual([t('form.editResult', locale)]);
      const { page, scenarios } = openUnsavedResult(country, locale, form);
      expect(statuses(form)).toEqual([t('form.storageUnavailable', locale)]);
      expect(storage).toEqual(before);
      expect(draftStorage(country).draft).toEqual(local);
      expect(readScenarios(country).scenarios).toEqual([]);
      scenarios.unmount();
      page.unmount();
    }
  },
);

// Task 276: a damaged list of saved scenarios cannot take the backup, so the
// local draft stays and the pages name the damaged content, not the storage.
test.each(countryLocales)(
  'when the saved scenarios are damaged, finishing a %s questionnaire from a link opens this result as a link and says what is damaged, and nothing stored changes (%s, task 276)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    localDraft(country);
    const oldDraft = storage.get(draftKeyOf(country));
    storage.set(scenariosKeyOf(country), '{broken');
    openLink(country, '#s=' + encodeDraft(country, finished()));
    const form = questionnaire();
    form.settle();
    expect(statuses(form)).toEqual([t('form.editResult', locale)]);
    const problem = 'scenarios.unreadable';
    const opened = openUnsavedResult(country, locale, form, problem);
    expect(statuses(form)).toEqual([t(problem, locale)]);
    const notices = () =>
      (
        [
          problem,
          'scenarios.unavailable',
          'scenarios.empty',
          'scenarios.saved',
        ] as const
      ).filter(
        (key) =>
          opened.scenarios.find(
            (element) => element.props.children === t(key, locale),
          ).length,
      );
    expect(notices()).toEqual([problem]);
    // Saving this result as a scenario is refused as well.
    const [save] = opened.scenarios.find((element) => element.type === 'form');
    (save.props.onSubmit as (event: object) => void)({ preventDefault() {} });
    opened.scenarios.settle();
    expect(notices()).toEqual([problem]);
    expect(storage.get(scenariosKeyOf(country))).toBe('{broken');
    expect(storage.get(draftKeyOf(country))).toBe(oldDraft);
    opened.scenarios.unmount();
    opened.page.unmount();
  },
);

// Task 282: the card can delete the damaged list, and only that. Every country
// shows the same card.
test('the card of a damaged scenario list offers to delete it, after which scenarios save again and a link can replace the local draft (task 282)', () => {
  const [{ country, questionnaire }] = noticeCountries;
  const list = scenariosKeyOf(country);
  const otherList = scenariosKeyOf(jp as unknown as AnyCountry);
  const confirm = vi.fn(() => false);
  Object.assign(window, { confirm });
  const local = otherDraft('1970-01-02');
  draftStorage(uk, local);
  const draft = storage.get(draftKeyOf(country));
  storage.set(otherList, '{broken');

  const shows = (
    card: ReturnType<typeof mount>,
    key: TranslationKey,
  ): ReactElement<Record<string, unknown>>[] =>
    card.find((element) => element.props.children === t(key, 'en'));
  const remove = 'scenarios.deleteUnreadable';
  // A list that can be read has no such button, nor has unavailable storage.
  const readable = openSavedResult(country);
  expect(shows(readable.scenarios, 'scenarios.empty')).toHaveLength(1);
  expect(shows(readable.scenarios, remove)).toEqual([]);
  readable.scenarios.unmount();
  readable.page.unmount();
  storage.set(list, '{broken');
  const reads = vi.spyOn(localStorage, 'getItem').mockImplementation(() => {
    throw new DOMException('Denied', 'SecurityError');
  });
  const denied = openSavedResult(country);
  expect(shows(denied.scenarios, 'scenarios.unavailable')).toHaveLength(1);
  expect(shows(denied.scenarios, remove)).toEqual([]);
  denied.scenarios.unmount();
  denied.page.unmount();
  reads.mockRestore();

  const { page, scenarios } = openSavedResult(country);
  const press = () => {
    (shows(scenarios, remove)[0].props.onClick as () => void)();
    scenarios.settle();
  };
  press();
  expect(confirm).toHaveBeenCalledExactlyOnceWith(
    t('scenarios.confirmDeleteUnreadable', 'en'),
  );
  expect(storage.get(list)).toBe('{broken');
  expect(shows(scenarios, 'scenarios.unreadable')).toHaveLength(1);

  confirm.mockReturnValue(true);
  press();
  expect(storage.has(list)).toBe(false);
  expect(storage.get(draftKeyOf(country))).toBe(draft);
  expect(storage.get(otherList)).toBe('{broken');
  expect(shows(scenarios, 'scenarios.unreadable')).toEqual([]);
  expect(shows(scenarios, remove)).toEqual([]);
  expect(shows(scenarios, 'scenarios.empty')).toHaveLength(1);

  const [save] = scenarios.find((element) => element.type === 'form');
  (save.props.onSubmit as (event: object) => void)({ preventDefault() {} });
  scenarios.settle();
  expect(shows(scenarios, 'scenarios.saved')).toHaveLength(1);
  expect(readScenarios(uk).scenarios.map(({ draft }) => draft)).toEqual([
    local,
  ]);
  scenarios.unmount();
  page.unmount();

  const linked = otherDraft('1979-12-30');
  openLink(country, '#s=' + encodeDraft(uk, linked));
  const form = questionnaire();
  form.settle();
  expect(complete(form)).toBe(countryPath(country.id, 'result'));
  form.unmount();
  expect(draftStorage(uk).draft?.timeline.dateOfBirth).toBe('1979-12-30');
  expect(
    readScenarios(uk).scenarios.find(({ id }) => id === 'before-share')?.draft,
  ).toEqual(local);
});

test.each(countryLocales)(
  'when storage refuses writes, finishing a %s questionnaire without a link keeps the old local draft and opens this result as a link (%s, task 203)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    const old = localDraft(country);
    const oldDraft = storage.get(draftKeyOf(country));
    draftStorage(country, finished());
    location.pathname = countryPath(country.id, 'simulate');
    location.hash = '';
    const form = questionnaire();
    form.settle();
    expect(statuses(form)).toEqual([t('form.saved', locale)]);
    // Storage still holds the old draft; this tab's answers no longer save.
    storage.set(draftKeyOf(country), oldDraft!);
    const before = new Map(storage);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    const { page, scenarios } = openUnsavedResult(country, locale, form);
    expect(statuses(form)).toEqual([t('form.storageUnavailable', locale)]);
    expect(storage).toEqual(before);
    expect(draftStorage(country).draft).toEqual(old);
    scenarios.unmount();
    page.unmount();
  },
);

// review203-1 risk 1: with nothing saved and every write refused, the
// answers left in this tab's memory are not taken for a saved draft.
test.each(countryLocales)(
  'when storage holds no draft and refuses writes, finishing a %s questionnaire without a link opens this result as a link beside no saved draft (%s, review203-1)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    draftStorage(country, finished());
    location.pathname = countryPath(country.id, 'simulate');
    location.hash = '';
    const form = questionnaire();
    form.settle();
    storage.delete(draftKeyOf(country));
    expect(storage.size).toBe(0);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    const { page, scenarios } = openUnsavedResult(country, locale, form);
    expect(storage.size).toBe(0);
    scenarios.unmount();
    page.unmount();
  },
);

// review203-1 risk 2: a link holding the local draft's own answers, such as
// one the result page has just loaded as the local draft, is edited like
// that draft; a link with other answers still keeps a backup.
test.each(countryLocales)(
  'editing a %s link that holds the local draft’s own answers saves the edit with no backup (%s, review203-1)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    // The UK result page never loads a link as the local draft.
    if (country.id === 'uk') draftStorage(country, finished());
    const shared = '#s=' + encodeDraft(country, finished());
    const { page, scenarios } = openSavedResult(country, shared);
    expect(statusTexts(page)).toEqual([
      t(country.id === 'uk' ? 'share.viewing' : 'share.loaded', locale),
    ]);
    const local = draftStorage(country).draft!;
    expect(local).toMatchObject({ completed: true });
    const [edit] = page.find(
      (element) => element.props.children === t('result.edit', locale),
    );
    const href = edit.props.href as string;
    expect(href.startsWith(countryPath(country.id, 'simulate') + '#s=')).toBe(
      true,
    );
    (edit.props.onNavigate as () => void)();
    scenarios.unmount();
    page.unmount();
    openLink(country, href.slice(href.indexOf('#')));
    const form = questionnaire();
    form.settle();
    expect(statuses(form)).toEqual([t('form.editResult', locale)]);
    expect(complete(form)).toBe(countryPath(country.id, 'result'));
    form.unmount();
    expect(draftStorage(country).draft).toMatchObject({
      completed: true,
      simulationDate: local.simulationDate,
    });
    expect(storage.has(scenariosKeyOf(country))).toBe(false);
    expect(storage.get(draftKeyOf(country))).not.toContain('beforeShareCommit');
  },
);

// review203-2 risk 1: answers edited from a link that could not be loaded
// are kept in memory only once written, so with nothing saved and every
// write refused the edited result still opens beside no saved draft.
test.each(countryLocales)(
  'when storage holds no draft and refuses writes, a %s link edited from its result page opens the edit as a link beside no saved draft (%s, review203-2)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    // A new page: nothing saved and nothing in memory.
    forgetDraft(country);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    const shared = openSavedResult(
      country,
      '#s=' + encodeDraft(country, finished()),
    );
    expect(statusTexts(shared.page)).toEqual([t('share.viewing', locale)]);
    const [edit] = shared.page.find(
      (element) => element.props.children === t('result.edit', locale),
    );
    const href = edit.props.href as string;
    (edit.props.onNavigate as () => void)();
    shared.scenarios.unmount();
    shared.page.unmount();
    openLink(country, href.slice(href.indexOf('#')));
    const form = questionnaire();
    form.settle();
    form.edit({ simulationDate: '2026-11-22' });
    expect(form.draft().simulationDate).toBe('2026-11-22');
    const { page, scenarios } = openUnsavedResult(country, locale, form);
    expect(storage.size).toBe(0);
    scenarios.unmount();
    page.unmount();
  },
);

// review203-2 risk 2: an Australian link leaves out a visitor confirmation
// date the assessment does not use, which the local draft keeps; the answers
// are compared as a link carries them, so editing the local draft through its
// own #draft link still makes no backup.
test.each(['zh-CN', 'en'] as const)(
  'editing an Australian partner draft through its own #draft link, which leaves out an unused confirmation date, makes no backup (%s, review203-2)',
  (locale) => {
    language.locale = locale;
    const [, au, questionnaire] = shellPages.find(([id]) => id === 'au')!;
    vi.spyOn(au, 'validateStep').mockReturnValue({});
    const date = '2026-12-03';
    draftStorage(au, {
      ...au.createDraft(),
      completed: true,
      simulationDate: date,
      pathway: 'AU-PARTNER',
      firstArrival: '2020-01-01',
      trips: [],
      locationAtApplication: 'onshore',
      permissibleOnshoreVisa: true,
      noFurtherStay: 'waiver-pending',
      partnerApplication: { stream: 'onshore', lodged: '2026-12-01' },
      partner: { stream: 'onshore', onshoreStatus: 'substantive' },
      visas: [
        {
          subclass: '601',
          from: '2026-11-29',
          visitorApplicationDate: '2026-11-28',
          visitorWaiver: 'not-waived',
          visitorWaiverConfirmedOn: [date],
        },
      ],
    } as CountryDraft);
    type Visas = { visas?: { visitorWaiverConfirmedOn?: string[] }[] };
    const local = draftStorage(au).draft!;
    expect((local as Visas).visas?.[0].visitorWaiverConfirmedOn).toEqual([
      date,
    ]);
    const hash = `#draft=${encodeDraft(au, local)}`;
    expect(
      (decodeDraft(au, hash.slice('#draft='.length)) as Visas).visas?.[0]
        .visitorWaiverConfirmedOn ?? [],
    ).toEqual([]);
    const { page, scenarios } = openSavedResult(au);
    const [edit] = page.find(
      (element) => element.props.children === t('result.edit', locale),
    );
    expect(edit.props.href).toBe(countryPath('au', 'simulate') + hash);
    (edit.props.onNavigate as () => void)();
    scenarios.unmount();
    page.unmount();
    openLink(au, hash);
    const form = questionnaire();
    form.settle();
    expect(complete(form)).toBe(countryPath('au', 'result'));
    form.unmount();
    expect(storage.has(scenariosKeyOf(au))).toBe(false);
    expect(storage.get(draftKeyOf(au))).not.toContain('beforeShareCommit');
  },
);

// review203-2 risk 2: a link holding the local draft's answers with its
// fields written in another order is the same answers.
test.each(['zh-CN', 'en'] as const)(
  'a UK #s link with the local draft’s answers in another field order makes no backup (%s, review203-2)',
  (locale) => {
    language.locale = locale;
    draftStorage(uk, otherDraft());
    const local = draftStorage(uk).draft!;
    const reordered = Object.fromEntries(
      Object.entries(local).reverse(),
    ) as Draft;
    const encoded = encodeDraft(uk, reordered);
    expect(encoded).not.toBe(encodeDraft(uk, local));
    openLink(uk as unknown as AnyCountry, '#s=' + encoded);
    const form = ukQuestionnaire();
    form.settle();
    expect(statuses(form)).toEqual([t('form.editResult', locale)]);
    expect(complete(form)).toBe(countryPath('uk', 'result'));
    form.unmount();
    expect(draftStorage(uk).draft).toMatchObject({
      completed: true,
      timeline: local.timeline,
    });
    expect(storage.has('uk-immigration-scenarios-v1')).toBe(false);
  },
);

// review203-3 risk 1: a link the result page could not save is not kept in
// memory as the local draft while storage can be read, so reopening it, or
// finishing it unchanged, still shows it beside no saved draft. When storage
// cannot be read at all, memory keeps it as before.
test.each(countryLocales)(
  'when storage holds no draft and refuses writes, a %s link reopened on the result page or finished unchanged still shows beside no saved draft (%s, review203-3)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    // A new page: nothing saved and nothing in memory.
    forgetDraft(country);
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('Full', 'QuotaExceededError');
    });
    const hash = '#s=' + encodeDraft(country, finished());
    for (const opening of ['first', 'again']) {
      const { page, scenarios } = openSavedResult(country, hash);
      expect(statusTexts(page), opening).toEqual([t('share.viewing', locale)]);
      scenarios.unmount();
      page.unmount();
    }
    const shared = openSavedResult(country, hash);
    const [edit] = shared.page.find(
      (element) => element.props.children === t('result.edit', locale),
    );
    const href = edit.props.href as string;
    (edit.props.onNavigate as () => void)();
    shared.scenarios.unmount();
    shared.page.unmount();
    openLink(country, href.slice(href.indexOf('#')));
    const form = questionnaire();
    form.settle();
    const { page, scenarios } = openUnsavedResult(country, locale, form);
    scenarios.unmount();
    page.unmount();
    expect(storage.size).toBe(0);

    const refuse = () => {
      throw new DOMException('Denied', 'SecurityError');
    };
    vi.stubGlobal('localStorage', {
      getItem: refuse,
      setItem: refuse,
      removeItem: refuse,
    });
    forgetDraft(country);
    const unreadable = openSavedResult(country, hash);
    expect(statusTexts(unreadable.page)).toEqual([t('share.viewing', locale)]);
    unreadable.scenarios.unmount();
    unreadable.page.unmount();
    // The UK result page never loads a link as the local draft.
    expect(draftStorage(country).draft?.simulationDate).toBe(
      country.id === 'uk' ? undefined : finished().simulationDate,
    );
  },
);

// Editing a finished result outside the UK opens the questionnaire through
// the local draft's own #draft link; that edit replaces the draft as any edit
// does, as editing a UK result without a link does.
test.each(countryLocales)(
  'editing the %s local draft through its own #draft link saves the edit with no backup (%s, task 203)',
  (_, locale, { country, finished, questionnaire }) => {
    language.locale = locale;
    draftStorage(country, finished());
    const local = draftStorage(country).draft!;
    const hash = `#draft=${encodeDraft(country, local)}`;
    const { page, scenarios } = openSavedResult(country);
    const [edit] = page.find(
      (element) => element.props.children === t('result.edit', locale),
    );
    if (country.id === 'uk') {
      // A UK result is edited without a link; its #draft link still counts.
      expect(edit.props.href).toBe(countryPath('uk', 'simulate'));
    } else {
      expect(edit.props.href).toBe(countryPath(country.id, 'simulate') + hash);
      (edit.props.onNavigate as () => void)();
    }
    scenarios.unmount();
    page.unmount();
    openLink(country, hash);
    const form = questionnaire();
    form.settle();
    expect(complete(form)).toBe(countryPath(country.id, 'result'));
    form.unmount();
    expect(draftStorage(country).draft).toMatchObject({
      completed: true,
      simulationDate: local.simulationDate,
    });
    expect(storage.has(scenariosKeyOf(country))).toBe(false);
    expect(storage.get(draftKeyOf(country))).not.toContain('beforeShareCommit');
  },
);

test.each(shellPages.filter(([id]) => id !== 'jp' && id !== 'us'))(
  'finishing a %s questionnaire opened from a link keeps the local draft as the backup (task 203)',
  (_, country, questionnaire) => {
    vi.spyOn(country, 'validateStep').mockReturnValue({});
    const local = localDraft(country);
    const shared = { ...country.createDraft(), simulationDate: '2026-02-01' };
    openLink(country, '#s=' + encodeDraft(country, shared));
    const form = questionnaire();
    form.settle();
    expect(statuses(form)).toEqual([t('form.editResult', 'en')]);
    expect(complete(form)).toBe(countryPath(country.id, 'result'));
    form.unmount();
    // Stored as given: the answers are not a real finished questionnaire.
    expect(JSON.parse(storage.get(draftKeyOf(country))!)).toMatchObject({
      completed: true,
      simulationDate: '2026-02-01',
    });
    expect(
      readScenarios(country).scenarios.map(({ id, name, draft }) => ({
        id,
        name,
        draft,
      })),
    ).toEqual([
      {
        id: 'before-share',
        name: t('scenarios.beforeShare', 'en'),
        draft: local,
      },
    ]);
  },
);
