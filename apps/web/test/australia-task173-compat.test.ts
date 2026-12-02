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
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import { readWhatIfDraft } from '../lib/whatif';
import task162 from './fixtures/australia-task162-main.json';
import baseline from './fixtures/australia-task173-main.json';

afterEach(() => vi.unstubAllGlobals());

const digest = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('base64url');

// Hash every check in order, including its explanation, sources and pending IDs.
function fingerprint({ columns, ...rest }: CountryResult) {
  const pathways: Record<string, string> = {};
  const result = digest({
    ...rest,
    columns: columns.map(({ pathways: paths, ...column }) => ({
      ...column,
      pathways: paths.map(({ checks, ...path }) => {
        pathways[`${column.id}/${path.id}`] = digest(
          checks.map(({ id, ...check }) => [id, digest(check)]),
        );
        return path;
      }),
    })),
  });
  return { result, pathways };
}

const checks = (result: CountryResult) => result.columns[0].pathways[0].checks;
const budgetId = 'AU-FEES-APPLICATION';

test.each(baseline.cases)(
  'task 173 matches origin/main for every check on old inputs, drafts and links: $name',
  ({ name, raw, link, outputs }) => {
    const input =
      raw ?? task162.cases.find((sample) => sample.name === name)!.raw;
    const draft = au.decodeDraft(input)!;
    expect(draft).toBeDefined();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'au-immigration-draft-v1' ? JSON.stringify(input) : null,
      setItem: vi.fn(),
    });
    const saved = draftStorage(au).draft!;
    expect(saved).toEqual(draft);
    for (const locale of ['en', 'zh-CN'] as const) {
      const expected = outputs[locale];
      expect(fingerprint(evaluateAustraliaFull({ ...draft, locale }))).toEqual(
        expected.direct,
      );
      expect(fingerprint(au.run(saved, locale))).toEqual(expected.web);
      for (const prefix of ['#s=', '#draft=']) {
        const { draft: linked } = linkedResultDraft(au, prefix + link)!;
        expect(linked?.completed).toBe(true);
        expect(fingerprint(au.run(linked!, locale))).toEqual(expected.web);
      }
      if (!expected.oldComparison) continue;

      const compare = au.whatif!;
      const rewind = (value: AustraliaDraft) =>
        compare.apply(value, {
          ...compare.initial(value),
          simulationDate: baseline.evidenceDate,
        });
      const originalLink = readWhatIfDraft(au, '#s=' + link).draft!;
      const newLink = readWhatIfDraft(
        au,
        '#s=' + encodeDraft(au, saved),
      ).draft!;
      expect(fingerprint(au.run(newLink, locale))).toEqual(expected.web);
      const oldResult = au.run(rewind(originalLink), locale);
      const restored = au.run(rewind(newLink), locale);
      expect(fingerprint(oldResult)).toEqual(expected.oldComparison);
      expect(fingerprint(restored)).toEqual(expected.restored);
      expect(checks(oldResult).find(({ id }) => id === budgetId)?.status).toBe(
        'UNKNOWN',
      );
      expect(checks(restored).find(({ id }) => id === budgetId)?.status).toBe(
        'MET',
      );
      expect(checks(restored).filter(({ id }) => id !== budgetId)).toEqual(
        checks(oldResult).filter(({ id }) => id !== budgetId),
      );
    }
  },
);

test('task 173 reads the origin/main Australia game save and ending links', async () => {
  const { game: previousGame } = task162;
  await game.loadCharacter('nurse');
  vi.stubGlobal('localStorage', {
    getItem: (key: string) =>
      key === previousGame.saveKey ? JSON.stringify(previousGame.save) : null,
    setItem: vi.fn(),
  });
  const state = auShell.previewGameSave('nurse').state;
  expect(state?.ending).toBe('left');
  expect(state?.timeline).toEqual(previousGame.save.timeline);
  for (const link of [previousGame.link, baseline.endingLink]) {
    const { draft } = linkedResultDraft(au, '#s=' + link)!;
    expect(draft).toEqual(previousGame.draft);
    expect(fingerprint(au.run(draft!, 'en'))).toEqual(baseline.game);
  }
});
