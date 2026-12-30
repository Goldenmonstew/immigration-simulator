import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { readPageResult } from '../lib/page-result';
import {
  createDraft,
  draftReducer,
  runSimulation,
  type Draft,
} from '../lib/questionnaire';
import { encodeDraft } from '../lib/share';
import { draftStorage, readScenarios } from '../lib/storage';
import { ukModule as uk, ukResult } from '../lib/uk-module';
import { applyWhatIf, initialWhatIf } from '../lib/uk-whatif';

const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

// A finished questionnaire: a Skilled Worker partner who later became the
// main applicant, assessed on a date in the main applicant period.
function switchedDraft(): Draft {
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
      dateOfBirth: '1991-08-19',
      nationality: 'CHN',
      episodes: [
        {
          route: 'SKILLED_WORKER',
          role: 'DEPENDANT',
          dependantOf: 'PARTNER',
          validFrom: '2021-01-01',
          validTo: '2023-12-31',
        },
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2024-01-01',
          validTo: '2031-01-01',
          salary: 55000,
          socCode: '2134',
        },
      ],
    },
  };
}

test('your own UK link opened after only stepping back keeps hidden income (review129-2 #1)', () => {
  const filled = switchedDraft();
  filled.timeline.incomeYears = filled.timeline.incomeYears.map((row) =>
    row.taxYear === '2025-26' ? { ...row, earnings: 43210 } : row,
  );
  const earlier = {
    ...draftReducer(filled, { type: 'date', date: '2025-11-28' }),
    completed: true,
  };
  const link = encodeDraft(uk, earlier);
  // Back in the questionnaire, the user only presses "previous".
  draftStorage(uk, draftReducer(earlier, { type: 'step', step: 7 }));
  expect(readPageResult(uk, 'en', link).result).toBeDefined();
  const back = draftReducer(draftStorage(uk).draft!, {
    type: 'date',
    date: '2026-11-28',
  });
  expect(
    back.timeline.incomeYears.find((row) => row.taxYear === '2025-26')
      ?.earnings,
  ).toBe(43210);
});

test('a UK comparison dated back into the partner period keeps both columns and its link (review129-2 #2)', () => {
  const draft = switchedDraft();
  expect(readPageResult(uk, 'en', draft).result).toBeDefined();
  const compared = applyWhatIf(draft, {
    ...initialWhatIf(draft),
    simulationDate: '2023-06-01',
  });
  const preview = readPageResult(uk, 'en', compared, 'preview');
  // The same assessment as on main, where the comparison was not re-checked.
  const expected = ukResult(runSimulation(compared, 'en'), 'en');
  expect(preview.result).toEqual(expected);
  expect(preview.result!.columns).toHaveLength(2);
  expect(
    preview.result!.columns.map((column) =>
      column.pathways.map((pathway) => pathway.status),
    ),
  ).toEqual(EXPECTED_STATUSES);
  const shared = readPageResult(
    uk,
    'en',
    encodeDraft(uk, { ...compared, completed: true }),
  );
  expect(shared.result).toEqual(expected);
});

// Fixed from main's result for the same comparison: without principal
// details both columns ask for more information.
const EXPECTED_STATUSES = [
  ['INSUFFICIENT_INFORMATION'],
  ['INSUFFICIENT_INFORMATION'],
];

test('a finished UK draft with a blank simulation date is not assessed (review129-2 risk 1)', () => {
  const run = vi.spyOn(uk, 'run');
  const blank = { ...switchedDraft(), simulationDate: '' };
  storage.set('uk-immigration-draft-v1', JSON.stringify(blank));
  // It goes back to the date with every answer kept.
  const reopened = { ...blank, completed: false, step: 8 };
  expect(draftStorage(uk).draft).toEqual(reopened);
  expect(readPageResult(uk, 'en')).toEqual({
    draft: reopened,
    correction: expect.stringContaining('“Simulation date”'),
  });
  storage.set(
    'uk-immigration-scenarios-v1',
    JSON.stringify([
      { id: 'a', name: 'A', savedAt: '2026-11-29', draft: blank },
    ]),
  );
  expect(readScenarios(uk).scenarios[0].invalid).toBe(true);
  expect(readPageResult(uk, 'en', encodeDraft(uk, blank))).toEqual({});
  expect(run).not.toHaveBeenCalled();
  // A questionnaire in progress may still have no date yet.
  expect(uk.decodeDraft({ ...blank, completed: false })).toBeDefined();
});
