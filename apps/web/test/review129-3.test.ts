import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readPageResult } from '../lib/page-result';
import { createDraft, draftReducer, type Draft } from '../lib/questionnaire';
import { encodeDraft } from '../lib/share';
import { draftStorage, readScenarios, saveScenario } from '../lib/storage';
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
test('opening your own comparison share keeps the earlier draft and named scenario (review129-3)', () => {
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
  expect(page.kept).toBe(true);
  expect(page.draft?.simulationDate).toBe('2025-11-28');
  expect(draftStorage(uk).draft).toEqual(local);
  expect(readScenarios(uk).scenarios).toMatchObject([
    { name: 'Mine', draft: local },
  ]);
  expect(earnings(draftStorage(uk).draft!)).toBe(43210);
});

test('opening a current or pre-envelope UK share on a clean device leaves storage empty', async () => {
  vi.resetModules();
  const { readPageResult } = await import('../lib/page-result');
  const { ukModule } = await import('../lib/uk-module');
  const { encodeDraft } = await import('../lib/share');
  const { draftStorage } = await import('../lib/storage');
  const draft = filledDraft();
  const legacy = Buffer.from(JSON.stringify(draft)).toString('base64url');
  for (const link of [encodeDraft(ukModule, draft), legacy]) {
    const { result, kept } = readPageResult(ukModule, 'en', link);
    expect(kept).toBe(true);
    expect(result).toEqual(ukModule.run(draft, 'en'));
    expect(storage.size).toBe(0);
    expect(draftStorage(ukModule).draft).toBeUndefined();
  }
});
