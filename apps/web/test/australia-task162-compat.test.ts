import {
  evaluateAustraliaFull,
  type CountryResult,
  type Locale,
} from '@uk-immigration/engine';
import { afterEach, expect, test, vi } from 'vitest';
import type { AustraliaDraft } from '../lib/australia-draft';
import { australiaModule as au } from '../lib/australia-module';
import { linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import { assessment, expectBaseline, mergeEqual } from './baseline';
import inputs from './fixtures/australia-task162-inputs.json';

afterEach(() => vi.unstubAllGlobals());
const draftKey = 'au-immigration-draft-v1';
const feePendingIds = ['PD-551', 'PD-552', 'PD-553', 'PD-554'];

function checkBudget(
  result: CountryResult,
  statuses: Partial<Record<string, string>>,
) {
  for (const { id, checks, pendingDetails } of result.columns[0].pathways) {
    const fees = checks.filter(({ id }) => id.startsWith('AU-FEES-'));
    const feePending = fees.flatMap(
      ({ pendingDetails }) => pendingDetails ?? [],
    );
    for (const pd of feePendingIds)
      expect(pendingDetails?.includes(pd) ?? false, id).toBe(
        feePending.includes(pd),
      );
    for (const [key, status] of Object.entries(statuses)) {
      const [path, check] = key.split('/');
      if (id === path)
        expect(fees.find(({ id }) => id === check)?.status, key).toBe(status);
    }
  }
}

// The task 173 test stores the baselines of these drafts.
test.each(inputs.cases)(
  'task 162 keeps the fee statuses of old drafts / $name',
  (sample) => {
    const draft = (sample.draft ?? sample.raw) as AustraliaDraft;
    const locale = sample.locale as Locale;
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === draftKey ? JSON.stringify(sample.raw) : null,
      setItem: vi.fn(),
    });
    const saved = draftStorage(au).draft;
    expect(saved).toEqual(draft);
    checkBudget(
      evaluateAustraliaFull({ ...draft, locale }),
      sample.feeStatuses,
    );
    checkBudget(au.run(saved!, locale), sample.feeStatuses);
  },
);

// These links are older than the ones in the task 173 test: they carry answers
// that are no longer asked, or a draft from before versions. The cases without
// a link have the same one there.
test.each(inputs.cases.filter(({ link }) => link))(
  'baseline au / task 162 older share / $name',
  ({ link, locale, feeStatuses }) => {
    const [shared, legacy] = ['#s=', '#draft='].map((prefix) => {
      const draft = linkedResultDraft(au, prefix + link)?.draft;
      expect(draft?.completed).toBe(true);
      const result = au.run(draft!, locale as Locale);
      checkBudget(result, feeStatuses);
      return assessment(result);
    });
    expectBaseline(mergeEqual({ shared, legacy }));
  },
);
