import { createHash } from 'node:crypto';
import {
  evaluateNewZealandFull,
  type CountryResult,
} from '@uk-immigration/engine';
import { loadCharacter } from '@uk-immigration/game/nz';
import { afterEach, expect, test, vi } from 'vitest';
import { nzShell } from '../app/new-zealand/game/shell';
import type { NzDraft } from '../lib/new-zealand-draft';
import { newZealandModule as nz } from '../lib/new-zealand-module';
import { linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import baseline from './fixtures/new-zealand-task161-main.json';

afterEach(() => vi.unstubAllGlobals());

const digest = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);

function expectMain(
  result: CountryResult,
  expected: (typeof baseline.cases)[number]['direct'],
  changes: boolean,
) {
  expect(result.columns[0].pathways.map(({ id }) => id)).toEqual(
    expected.map(({ id }) => id),
  );
  result.columns[0].pathways.forEach(({ id, checks, ...path }, index) => {
    const main = expected[index];
    const changed = changes && id === 'NZ-PRV';
    if (changed) expect(path.status).toBe('UNKNOWN');
    else expect(digest(path), id).toBe(main.path);
    expect(
      checks.map(({ id }) => id),
      id,
    ).toEqual(Object.keys(main.checks));
    for (const check of checks) {
      if (changed && (check.id === 'NZ-P2-1' || check.id === 'NZ-P2-2')) {
        expect(check.status, check.id).toBe('UNKNOWN');
        expect(check.pendingDetails).toEqual([
          check.id === 'NZ-P2-1' ? 'PD-545' : 'PD-546',
        ]);
      } else {
        expect(digest(check), `${id}/${check.id}`).toBe(
          (main.checks as Record<string, string>)[check.id],
        );
      }
    }
  });
}

test.each(baseline.cases)(
  'task 161 matches origin/main per check, old draft and old link: $name',
  ({ name, draft: stored, link, direct, web }) => {
    const draft = stored as NzDraft;
    const changed = name.startsWith('legacy Australian');
    expectMain(
      evaluateNewZealandFull({
        ...draft.answers,
        simulationDate: draft.simulationDate,
        locale: 'en',
      }),
      direct,
      changed,
    );
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'nz-immigration-draft-v1' ? JSON.stringify(stored) : null,
    });
    const saved = draftStorage(nz).draft;
    expect(saved?.completed).toBe(true);
    expectMain(nz.run(saved!, 'en'), web, changed);
    for (const prefix of ['#s=', '#draft=']) {
      const shared = linkedResultDraft(nz, prefix + link)?.draft;
      expect(shared?.completed).toBe(true);
      expectMain(nz.run(shared!, 'en'), web, changed);
    }
  },
);

test.each(baseline.games)(
  'task 161 reads the origin/main $id game save and ending link',
  async ({ id, key, save, state, link, web }) => {
    const character = id as 'nurse' | 'partner';
    await loadCharacter(character);
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => (name === key ? JSON.stringify(save) : null),
    });
    expect(digest(nzShell.previewGameSave(character).state)).toBe(state);
    const draft = linkedResultDraft(nz, '#s=' + link)?.draft;
    expect(draft?.completed).toBe(true);
    expectMain(
      nz.run(draft!, 'en'),
      web as (typeof baseline.cases)[number]['web'],
      false,
    );
  },
);
