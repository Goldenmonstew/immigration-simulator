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
import { draftStorage } from '../lib/storage';
import baseline from './fixtures/new-zealand-task161-main.json';
import noFamilyBaseline from './fixtures/new-zealand-task161-no-family-main.json';

afterEach(() => vi.unstubAllGlobals());

const digest = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 16);

function expectMain(
  pathways: CountryPathway[],
  expected: {
    id: string;
    path: string;
    checks: Partial<Record<string, string>>;
  }[],
  changes: boolean,
  pathStatus = 'UNKNOWN',
) {
  expect(pathways.map(({ id }) => id)).toEqual(expected.map(({ id }) => id));
  pathways.forEach(({ id, checks, ...path }, index) => {
    const main = expected[index];
    const changed = changes && id === 'NZ-PRV';
    if (changed) expect(path.status).toBe(pathStatus);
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
        expect(digest(check), `${id}/${check.id}`).toBe(main.checks[check.id]);
      }
    }
  });
}

const casesWithUnconfirmedBasis = [
  'all paths with missing evidence',
  'resident with no trips',
  'answered onshore during a listed trip',
  'answered overseas on arrival day',
  'resident visa expires overseas',
  'legacy Australian citizenship basis',
  'legacy Australian travel variation basis',
  'other visas with filled evidence',
];

test.each([
  ...baseline.cases.map((sample) => ({
    ...sample,
    changed: casesWithUnconfirmedBasis.includes(sample.name),
  })),
  ...baseline.reviewCases,
])(
  'task 161 matches origin/main per check, old draft and old link: $name',
  ({ name, draft: stored, link, direct, web, changed }) => {
    const draft = stored as NzDraft;
    const results = evaluateNewZealandFull({
      ...draft.answers,
      simulationDate: draft.simulationDate,
      locale: 'en',
    }).columns[0].pathways;
    expectMain(
      direct.length === 1
        ? results.filter(({ id }) => id === 'NZ-PRV')
        : results,
      direct,
      changed,
      name === 'other visas with filled evidence' ? 'NOT_MET' : undefined,
    );
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'nz-immigration-draft-v1' ? JSON.stringify(stored) : null,
    });
    const saved = draftStorage(nz).draft;
    expect(saved?.completed).toBe(true);
    expectMain(nz.run(saved!, 'en').columns[0].pathways, web, changed);
    for (const prefix of ['#s=', '#draft=']) {
      const shared = linkedResultDraft(nz, prefix + link)?.draft;
      expect(shared?.completed).toBe(true);
      expectMain(nz.run(shared!, 'en').columns[0].pathways, web, changed);
    }
  },
);

test.each(noFamilyBaseline.dates)(
  'task 161 keeps the origin/main family home result with no included family after changing the application date to $date',
  ({ date, direct, web }) => {
    const original = noFamilyBaseline.draft as NzDraft;
    const results = evaluateNewZealandFull({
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
    }).columns[0].pathways;
    expectMain(
      results.filter(({ id }) => id === 'NZ-PRV'),
      [direct],
      false,
    );

    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'nz-immigration-draft-v1' ? JSON.stringify(original) : null,
    });
    const restored = [
      draftStorage(nz).draft,
      ...['#s=', '#draft='].map(
        (prefix) =>
          linkedResultDraft(nz, prefix + noFamilyBaseline.link)?.draft,
      ),
    ];
    for (const draft of restored) {
      expect(draft?.completed).toBe(true);
      const moved = nz.whatif.apply(draft!, {
        ...nz.whatif.initial(draft!),
        date,
      });
      expectMain(nz.run(moved, 'en').columns[0].pathways, [web], false);
      const shared = linkedResultDraft(
        nz,
        '#s=' + encodeDraft(nz, moved),
      )?.draft;
      expect(
        shared?.answers.resident?.prv?.includedFamilyDaysInTwoYears,
      ).toEqual([]);
      expectMain(nz.run(shared!, 'en').columns[0].pathways, [web], false);
    }
  },
);

test.each(baseline.games)(
  'task 161 reads the origin/main $id game save and preserves the known basis in its next ending link',
  async ({ id, key, save, state, link, web }) => {
    const character = id as 'nurse' | 'partner';
    await loadCharacter(character);
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => (name === key ? JSON.stringify(save) : null),
    });
    const restored = nzShell.previewGameSave(character).state!;
    expect(digest(restored)).toBe(state);
    const draft = linkedResultDraft(nz, '#s=' + link)?.draft;
    expect(draft?.completed).toBe(true);
    // Old game links used the same envelope and fields as ordinary drafts.
    expectMain(nz.run(draft!, 'en').columns[0].pathways, web, true, 'NOT_MET');
    const nextLink = encodeDraft(nz, gameDraft(restored));
    const next = linkedResultDraft(nz, '#s=' + nextLink)?.draft;
    expect(next?.answers.resident?.prv?.australianPrvBasis).toBe('other');
    expectMain(nz.run(next!, 'en').columns[0].pathways, web, false);
  },
);
