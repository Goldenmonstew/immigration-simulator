import { createHash } from 'node:crypto';
import {
  evaluateNewZealandFull,
  type CountryPathway,
} from '@uk-immigration/engine';
import { loadCharacter } from '@uk-immigration/game/nz';
import { afterEach, expect, test, vi } from 'vitest';
import { gameDraft, nzShell } from '../app/new-zealand/game/shell';
import type { NzDraft } from '../lib/new-zealand-draft';
import { newZealandModule as nz } from '../lib/new-zealand-module';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { readStoredDraft } from '../lib/storage';
import legacy from './fixtures/new-zealand-task161-main.json';
import baseline from './fixtures/new-zealand-task170-main.json';

afterEach(() => vi.unstubAllGlobals());

const digest = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);

interface Fingerprint {
  path: string;
  checks: Partial<Record<string, string>>;
}
type PathFingerprints = Partial<Record<string, Fingerprint>>;
const conflictChanges: Record<string, readonly string[]> = {
  'NZ-TRAVEL': ['NZ-P1-4'],
  'NZ-PRV': ['NZ-P2-1', 'NZ-P2-2'],
  'NZ-CITIZENSHIP': ['NZ-P3-1-STATUS', 'NZ-P3-1-PRESENCE'],
};
const formerCheck = 'NZ-RV-FORMER';

function expectMain(
  pathways: CountryPathway[],
  expected: PathFingerprints,
  mixedReturns = false,
) {
  expect(pathways.map(({ id }) => id)).toEqual(Object.keys(expected));
  for (const { id, checks, ...path } of pathways) {
    const main = expected[id]!;
    const changed = mixedReturns ? conflictChanges[id] : undefined;
    if (changed) {
      expect(path.status, id).toBe('UNKNOWN');
      expect(path.earliestDate, id).toBeUndefined();
    } else {
      expect(digest({ id, ...path }), id).toBe(main.path);
    }
    const expectedIds = Object.keys(main.checks).filter(
      (key) => !(mixedReturns && id === 'NZ-PRV' && key === formerCheck),
    );
    expect(
      checks.map((check) => check.id),
      id,
    ).toEqual(expectedIds);
    for (const check of checks) {
      if (changed?.includes(check.id)) {
        expect(check, check.id).toMatchObject({
          status: 'UNKNOWN',
          sources: expect.arrayContaining([
            expect.objectContaining({ srcId: 'SRC-705' }),
          ]),
          pendingDetails: expect.arrayContaining(['PD-563']),
        });
      } else {
        expect(digest(check), `${id}/${check.id}`).toBe(main.checks[check.id]);
      }
    }
  }
}

test.each(baseline.cases)(
  'task 170 matches origin/main for each old engine input, local draft and link: $name',
  ({ name, draft, link, direct, shared }) => {
    const original = (draft ??
      [...legacy.cases, ...legacy.reviewCases].find(
        (sample) => sample.name === name,
      )!.draft) as NzDraft;
    const mixedReturns = name === 'mixed return records on one departure';
    expectMain(
      evaluateNewZealandFull({
        ...original.answers,
        simulationDate: original.simulationDate,
        locale: 'en',
      }).columns[0].pathways,
      direct,
      mixedReturns,
    );
    const stored = readStoredDraft(nz, original);
    expect(stored?.completed).toBe(true);
    expectMain(nz.run(stored!, 'en').columns[0].pathways, shared, mixedReturns);
    for (const prefix of ['#s=', '#draft=']) {
      const draft = linkedResultDraft(nz, prefix + link)?.draft;
      expect(draft?.completed).toBe(true);
      expectMain(
        nz.run(draft!, 'en').columns[0].pathways,
        shared,
        mixedReturns,
      );
    }
  },
);

test.each(baseline.games)(
  'task 170 preserves the origin/main $id game save and ending links',
  async ({ id, state, oldLink, regenerated }) => {
    const { key, save, link } = legacy.games.find((game) => game.id === id)!;
    const character = id as 'nurse' | 'partner';
    await loadCharacter(character);
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => (name === key ? JSON.stringify(save) : null),
    });
    const restored = nzShell.previewGameSave(character).state!;
    expect(digest(restored)).toBe(state);
    for (const [encoded, results] of [
      [link, oldLink],
      [encodeDraft(nz, gameDraft(restored)), regenerated],
    ] as const) {
      const draft = linkedResultDraft(nz, '#s=' + encoded)?.draft;
      expect(draft?.completed).toBe(true);
      expectMain(
        nz.run(draft!, 'en').columns[0].pathways,
        Object.fromEntries(results.map((path) => [path.id, path])),
      );
    }
  },
);
