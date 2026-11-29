import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { t } from '../i18n';
import { readPageResult } from '../lib/page-result';
import { createDraft, draftReducer, type Draft } from '../lib/questionnaire';
import { encodeDraft } from '../lib/share';
import {
  draftStorage,
  loadScenario,
  readScenarios,
  saveScenario,
} from '../lib/storage';
import { ukModule as uk } from '../lib/uk-module';
import { applyWhatIf, initialWhatIf } from '../lib/uk-whatif';

const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
});
afterEach(() => vi.unstubAllGlobals());

// A finished Skilled Worker questionnaire with 2025–26 earnings.
function filledDraft(dateOfBirth = '1991-08-19'): Draft {
  const dated = draftReducer(createDraft(), {
    type: 'date',
    date: '2026-11-28',
  });
  return {
    ...dated,
    completed: true,
    step: 8,
    screening: { criminality: 'no', breach: 'no', debt: 'no' },
    timeline: {
      ...dated.timeline,
      dateOfBirth,
      nationality: 'CHN',
      episodes: [
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2021-01-01',
          validTo: '2031-01-01',
          salary: 55000,
          socCode: '2134',
        },
      ],
      incomeYears: dated.timeline.incomeYears.map((row) =>
        row.taxYear === '2025-26' ? { ...row, earnings: 43210 } : row,
      ),
    },
  };
}

const earnings = (draft: Draft) =>
  draft.timeline.incomeYears.find((row) => row.taxYear === '2025-26')?.earnings;
const backup = () =>
  readScenarios(uk).scenarios.filter((item) => item.id === 'before-share');

test('opening your own comparison link keeps the earlier draft as a saved scenario (review129-3)', () => {
  const local = filledDraft();
  draftStorage(uk, local);
  saveScenario(uk, 'Mine', local);
  const compared = applyWhatIf(local, {
    ...initialWhatIf(local),
    simulationDate: '2025-11-28',
  });
  const page = readPageResult(
    uk,
    'en',
    encodeDraft(uk, { ...compared, completed: true }),
  );
  expect(page.result).toBeDefined();
  expect(page.backedUp).toBe(true);
  // The link replaces the local draft, as opening a link always has.
  expect(draftStorage(uk).draft?.simulationDate).toBe('2025-11-28');
  const [saved] = backup();
  expect(saved.name).toBe(t('scenarios.beforeShare', 'en'));
  expect(saved.draft).toEqual(local);
  expect(readScenarios(uk).scenarios.map((item) => item.name)).toEqual([
    'Mine',
    t('scenarios.beforeShare', 'en'),
  ]);
  const restored = loadScenario(uk, saved)!;
  expect(earnings(restored)).toBe(43210);
  expect(earnings(draftStorage(uk).draft!)).toBe(43210);
});

test("opening someone else's link keeps the local draft as the saved backup", () => {
  const local = filledDraft();
  draftStorage(uk, local);
  const other = { ...filledDraft('1985-03-04'), simulationDate: '2026-10-01' };
  expect(readPageResult(uk, 'zh-CN', encodeDraft(uk, other)).backedUp).toBe(
    true,
  );
  const [saved] = backup();
  expect(saved.name).toBe(t('scenarios.beforeShare', 'zh-CN'));
  expect(saved.draft).toEqual(local);
});

test('opening two links in turn keeps only the draft from before the latest one', () => {
  draftStorage(uk, filledDraft());
  const first = filledDraft('1985-03-04');
  const second = filledDraft('1979-12-30');
  readPageResult(uk, 'en', encodeDraft(uk, first));
  readPageResult(uk, 'en', encodeDraft(uk, second));
  const saved = backup();
  expect(saved).toHaveLength(1);
  expect(saved[0].draft.timeline.dateOfBirth).toBe('1985-03-04');
  expect(draftStorage(uk).draft?.timeline.dateOfBirth).toBe('1979-12-30');
});

test('opening a link without a local draft, or your own unchanged link, makes no backup', async () => {
  // Fresh modules hold no draft in memory from the tests above.
  vi.resetModules();
  const { readPageResult } = await import('../lib/page-result');
  const { ukModule } = await import('../lib/uk-module');
  const { encodeDraft } = await import('../lib/share');
  const { readScenarios } = await import('../lib/storage');
  const link = encodeDraft(ukModule, filledDraft());
  expect(readPageResult(ukModule, 'en', link).backedUp).toBeUndefined();
  expect(readPageResult(ukModule, 'en', link).backedUp).toBeUndefined();
  expect(readScenarios(ukModule).scenarios).toEqual([]);
});
