import {
  evaluateAustraliaFull,
  type CountryResult,
} from '@uk-immigration/engine';
import * as game from '@uk-immigration/game/au';
import { afterEach, expect, test, vi } from 'vitest';
import { auShell } from '../app/australia/game/shell';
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
  return assessment(result);
}

test.each(inputs.cases)(
  'baseline au / task 162 engine, draft and share / $name',
  (sample) => {
    const expectedDraft = (sample.draft ?? sample.raw) as AustraliaDraft;
    const locale = sample.locale as 'en' | 'zh-CN';
    const direct = checkBudget(
      evaluateAustraliaFull({ ...expectedDraft, locale }),
      sample.feeStatuses,
    );
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === draftKey ? JSON.stringify(sample.raw) : null,
      setItem: vi.fn(),
    });
    const saved = draftStorage(au).draft;
    expect(saved).toEqual(expectedDraft);
    const [shared, legacy] = ['#s=', '#draft='].map((prefix) => {
      const draft = linkedResultDraft(au, prefix + sample.link)?.draft;
      expect(draft?.completed).toBe(true);
      return checkBudget(au.run(draft!, locale), sample.feeStatuses);
    });
    expectBaseline(
      mergeEqual({
        direct,
        saved: checkBudget(au.run(saved!, locale), sample.feeStatuses),
        shared,
        legacy,
      }),
    );
  },
);

test('baseline au / task 162 game save and ending link', async () => {
  const old = inputs.game;
  await game.loadCharacter('nurse');
  vi.stubGlobal('localStorage', {
    getItem: (key: string) =>
      key === old.saveKey ? JSON.stringify(old.save) : null,
    setItem: vi.fn(),
  });
  const state = auShell.previewGameSave('nurse').state;
  expect(state?.ending).toBe('left');
  expect(state?.timeline).toEqual(old.save.timeline);
  const linked = linkedResultDraft(au, '#s=' + old.link)?.draft;
  expect(linked).toEqual(old.draft);
  expectBaseline(assessment(au.run(linked!, 'en')));
});
