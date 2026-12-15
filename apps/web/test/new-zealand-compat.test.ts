import {
  evaluateNewZealandFull,
  type CountryPathway,
  type CountryResult,
} from '@uk-immigration/engine';
import { loadCharacter } from '@uk-immigration/game/nz';
import { afterEach, expect, test, vi } from 'vitest';
import { gameDraft, nzShell } from '../app/new-zealand/game/shell';
import type { NzDraft } from '../lib/new-zealand-draft';
import { newZealandModule as nz } from '../lib/new-zealand-module';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import { assessment, expectBaseline, mergeEqual } from './baseline';
import inputs from './fixtures/new-zealand-legacy-inputs.json';

afterEach(() => vi.unstubAllGlobals());

function checkUnconfirmedBasis(pathways: CountryPathway[], status = 'UNKNOWN') {
  const prv = pathways.find(({ id }) => id === 'NZ-PRV');
  expect(prv?.status).toBe(status);
  for (const [id, pd] of [
    ['NZ-P2-1', 'PD-545'],
    ['NZ-P2-2', 'PD-546'],
  ]) {
    expect(prv?.checks.find((check) => check.id === id)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: [pd],
    });
  }
}

const conflictChanges: Record<string, readonly string[]> = {
  'NZ-TRAVEL': ['NZ-P1-4'],
  'NZ-PRV': ['NZ-P2-1', 'NZ-P2-2'],
  'NZ-CITIZENSHIP': ['NZ-P3-1-STATUS', 'NZ-P3-1-PRESENCE'],
};
function checkMixedReturns(pathways: CountryPathway[]) {
  for (const [id, changed] of Object.entries(conflictChanges)) {
    const path = pathways.find((path) => path.id === id);
    if (!path) continue;
    expect(path.status, id).toBe('UNKNOWN');
    expect(path.earliestDate, id).toBeUndefined();
    for (const id of changed)
      expect(
        path.checks.find((check) => check.id === id),
        id,
      ).toMatchObject({
        status: 'UNKNOWN',
        sources: expect.arrayContaining([
          expect.objectContaining({ srcId: 'SRC-705' }),
        ]),
        pendingDetails: expect.arrayContaining(['PD-563']),
      });
    if (id === 'NZ-PRV')
      expect(path.checks.some(({ id }) => id === 'NZ-RV-FORMER')).toBe(false);
  }
}

test.each(inputs.cases)(
  'baseline nz / engine, old draft and share / $name',
  ({ name, draft: stored, link, laterLink, unconfirmedBasis }) => {
    const draft = stored as NzDraft;
    const check = (result: CountryResult) => {
      const { pathways } = result.columns[0];
      if (unconfirmedBasis && pathways.some(({ id }) => id === 'NZ-PRV'))
        checkUnconfirmedBasis(
          pathways,
          name === 'other visas with filled evidence' ? 'NOT_MET' : undefined,
        );
      if (name === 'mixed return records on one departure')
        checkMixedReturns(pathways);
      return assessment(result);
    };
    const direct = check(
      evaluateNewZealandFull({
        ...draft.answers,
        simulationDate: draft.simulationDate,
        locale: 'en',
      }),
    );
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'nz-immigration-draft-v1' ? JSON.stringify(stored) : null,
    });
    const saved = draftStorage(nz).draft;
    expect(saved?.completed).toBe(true);
    const shares = (encoded: string) => {
      const [shared, legacy] = ['#s=', '#draft='].map((prefix) => {
        const draft = linkedResultDraft(nz, prefix + encoded)?.draft;
        expect(draft?.completed).toBe(true);
        return check(nz.run(draft!, 'en'));
      });
      return { shared, legacy };
    };
    const later = laterLink && shares(laterLink);
    expectBaseline(
      mergeEqual({
        direct,
        saved: check(nz.run(saved!, 'en')),
        ...shares(link),
        ...(later && { laterShared: later.shared, laterLegacy: later.legacy }),
      }),
    );
  },
);

test('task 179 changes only the checks that depend on resolving a second same-day departure', () => {
  const draft = inputs.cases.find(
    ({ name }) => name === 'mixed return records on one departure',
  )!.draft as NzDraft;
  const open = draft.answers.trips!.find(
    ({ returned }) => returned === undefined,
  )!;
  const closed = { departed: open.departed, returned: open.departed };
  const legacy = {
    ...draft,
    answers: { ...draft.answers, trips: [open, closed] },
  };
  const confirmed = {
    ...draft,
    answers: {
      ...draft.answers,
      trips: [{ ...open, laterSameDayDeparture: true }, closed],
    },
  };
  const expectedStatuses = {
    'NZ-P1-4': 'NOT_MET',
    'NZ-P2-1': 'MET',
    'NZ-P2-2': 'MET',
    'NZ-P3-1-STATUS': 'UNKNOWN',
    'NZ-P3-1-PRESENCE': 'MET',
    'NZ-RV-FORMER': 'UNKNOWN',
  };
  for (const locale of ['en', 'zh-CN'] as const) {
    const checks = (input: NzDraft) =>
      nz.run(input, locale).columns[0].pathways.flatMap((path) => path.checks);
    checkMixedReturns(nz.run(legacy, locale).columns[0].pathways);
    const original = checks(legacy);
    const updated = checks(confirmed);
    const changed = updated.filter(({ id }) => id in expectedStatuses);
    expect(
      Object.fromEntries(changed.map(({ id, status }) => [id, status])),
    ).toEqual(expectedStatuses);
    for (const check of changed)
      expect(check.pendingDetails ?? []).not.toContain('PD-563');
    expect(updated.filter(({ id }) => !(id in expectedStatuses))).toEqual(
      original.filter(({ id }) => !(id in expectedStatuses)),
    );
    const raw = encodeDraft(nz, confirmed);
    for (const prefix of ['#s=', '#draft=']) {
      const shared = linkedResultDraft(nz, prefix + raw)?.draft;
      expect(shared?.completed).toBe(true);
      expect(checks(shared!)).toEqual(updated);
    }
  }
});

const { noFamily } = inputs;
test.each(noFamily.dates)(
  'baseline nz / family home after changing the application date to %s',
  (date) => {
    const original = noFamily.draft as NzDraft;
    const [column] = evaluateNewZealandFull({
      ...original.answers,
      resident: {
        ...original.answers.resident,
        prv: {
          ...original.answers.resident?.prv,
          includedFamilyDaysPeriodEnd: original.simulationDate,
        },
      },
      simulationDate: date,
      locale: 'en',
    }).columns;
    const direct = column.pathways.filter(({ id }) => id === 'NZ-PRV');
    expect(direct).toHaveLength(1);

    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'nz-immigration-draft-v1' ? JSON.stringify(original) : null,
    });
    const restored = [
      draftStorage(nz).draft,
      ...['#s=', '#draft='].map(
        (prefix) => linkedResultDraft(nz, prefix + noFamily.link)?.draft,
      ),
    ];
    const [saved, shared, legacy] = restored.map((draft) => {
      expect(draft?.completed).toBe(true);
      const moved = nz.whatif.apply(draft!, {
        ...nz.whatif.initial(draft!),
        date,
      });
      const result = nz.run(moved, 'en');
      const shared = linkedResultDraft(
        nz,
        '#s=' + encodeDraft(nz, moved),
      )?.draft;
      expect(
        shared?.answers.resident?.prv?.includedFamilyDaysInTwoYears,
      ).toEqual([]);
      expect(nz.run(shared!, 'en')).toEqual(result);
      return assessment(result);
    });
    expectBaseline(
      mergeEqual({
        direct: assessment({ columns: [{ ...column, pathways: direct }] }),
        saved,
        shared,
        legacy,
      }),
    );
  },
);

test.each(inputs.games)(
  'baseline nz / game save and old and current ending links / $id',
  async ({ id, key, save, link }) => {
    const character = id as 'nurse' | 'partner';
    await loadCharacter(character);
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => (name === key ? JSON.stringify(save) : null),
    });
    const restored = nzShell.previewGameSave(character).state!;
    // Reading a save back recomputes only its assessment.
    const { result, ...state } = restored;
    expect(save).toMatchObject(state);
    const draft = linkedResultDraft(nz, '#s=' + link)?.draft;
    expect(draft?.completed).toBe(true);
    // Old game links used the same envelope and fields as ordinary drafts.
    const oldResult = nz.run(draft!, 'en');
    checkUnconfirmedBasis(oldResult.columns[0].pathways, 'NOT_MET');
    const nextLink = encodeDraft(nz, gameDraft(restored));
    const next = linkedResultDraft(nz, '#s=' + nextLink)?.draft;
    expect(next?.answers.resident?.prv?.australianPrvBasis).toBe('other');
    expectBaseline(
      mergeEqual({
        state: assessment(result),
        oldEnding: assessment(oldResult),
        newEnding: assessment(nz.run(next!, 'en')),
      }),
    );
  },
);
