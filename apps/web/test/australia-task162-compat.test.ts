import { createHash } from 'node:crypto';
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
import baseline from './fixtures/australia-task162-main.json';

afterEach(() => vi.unstubAllGlobals());
const draftKey = 'au-immigration-draft-v1';
const digest = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('base64url');
const feePendingIds = ['PD-551', 'PD-552', 'PD-553', 'PD-554'];

type Baseline = {
  header: string;
  pathways: Partial<
    Record<
      string,
      {
        summary: string;
        checks: string;
        budgets: Partial<
          Record<string, { main: string; expected?: string; status?: string[] }>
        >;
      }
    >
  >;
};

// The main fixture hashes every field, including the explanation, sources,
// deadlines and pending details. Only the intentional fee changes have an
// expected hash in addition to their main hash.
function expectResult(result: CountryResult, expected: Baseline) {
  const {
    columns: [column],
    ...rest
  } = result;
  const { pathways, ...header } = column;
  expect(digest({ rest, header })).toBe(expected.header);
  expect(pathways.map(({ id }) => id)).toEqual(Object.keys(expected.pathways));
  for (const { id, checks, ...summary } of pathways) {
    const prior = expected.pathways[id]!;
    const comparable = { ...summary };
    const feePending = checks
      .filter(({ id }) => id.startsWith('AU-FEES-'))
      .flatMap(({ pendingDetails }) => pendingDetails ?? []);
    for (const pd of feePendingIds)
      expect(summary.pendingDetails?.includes(pd) ?? false, id).toBe(
        feePending.includes(pd),
      );
    if (feePending.length && summary.pendingDetails) {
      const unchanged = summary.pendingDetails.filter(
        (pd) => !feePendingIds.includes(pd),
      );
      if (unchanged.length) comparable.pendingDetails = unchanged;
      else delete comparable.pendingDetails;
    }
    expect(digest(comparable), id).toBe(prior.summary);
    const other = {};
    const budgetIds = [];
    for (const { id: checkId, ...output } of checks) {
      if (checkId.startsWith('AU-FEES-')) {
        budgetIds.push(checkId);
        const fee = prior.budgets[checkId]!;
        expect(digest(output), `${id} ${checkId}`).toBe(
          fee.expected ?? fee.main,
        );
        if (fee.status) expect(output.status, checkId).toBe(fee.status[1]);
      } else {
        Object.assign(other, { [checkId]: digest(output) });
      }
    }
    expect(budgetIds, id).toEqual(Object.keys(prior.budgets));
    expect(digest(other), id).toBe(prior.checks);
  }
}

test.each(baseline.cases)(
  'task 162 preserves origin/main outputs for $name except verified budgets',
  (sample) => {
    const expectedDraft = (sample.draft ?? sample.raw) as AustraliaDraft;
    const locale = sample.locale as 'en' | 'zh-CN';
    expectResult(
      evaluateAustraliaFull({ ...expectedDraft, locale }),
      sample.direct,
    );
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === draftKey ? JSON.stringify(sample.raw) : null,
      setItem: vi.fn(),
    });
    const saved = draftStorage(au).draft;
    expect(saved).toEqual(expectedDraft);
    expectResult(au.run(saved!, locale), sample.web);
    for (const prefix of ['#s=', '#draft=']) {
      const shared = linkedResultDraft(au, prefix + sample.link)?.draft;
      expect(shared?.completed).toBe(true);
      expectResult(au.run(shared!, locale), sample.web);
    }
  },
);

test('task 162 opens an Australia game save and ending link created on origin/main', async () => {
  const old = baseline.game;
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
  expectResult(au.run(linked!, 'en'), old.web);
});
