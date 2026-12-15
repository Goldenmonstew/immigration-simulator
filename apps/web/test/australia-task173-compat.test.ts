import {
  evaluateAustraliaFull,
  type CountryResult,
} from '@uk-immigration/engine';
import * as game from '@uk-immigration/game/au';
import { afterEach, expect, test, vi } from 'vitest';
import { auShell } from '../app/australia/game/shell';
import type { AustraliaDraft } from '../lib/australia-draft';
import { presentAustraliaResult } from '../lib/australia-machine';
import { australiaModule as au } from '../lib/australia-module';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import { readWhatIfDraft } from '../lib/whatif';
import task162 from './fixtures/australia-task162-inputs.json';
import {
  assessment,
  bothLocales,
  expectBaseline,
  mergeEqual,
} from './baseline';
import inputs from './fixtures/australia-task173-inputs.json';

afterEach(() => vi.unstubAllGlobals());

const checks = (result: CountryResult) => result.columns[0].pathways[0].checks;
const budgetId = 'AU-FEES-APPLICATION';

test.each(inputs.cases)(
  'baseline au / task 173 engine, draft and share / $name',
  ({ name, raw, link, rewindEvidence }) => {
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
    const output = (locale: 'en' | 'zh-CN') => {
      const [shared, legacy] = ['#s=', '#draft='].map((prefix) => {
        const { draft: linked } = linkedResultDraft(au, prefix + link)!;
        expect(linked?.completed).toBe(true);
        return assessment(au.run(linked!, locale));
      });
      const results = {
        // With the kinds the site adds to every engine result.
        direct: assessment(
          presentAustraliaResult(evaluateAustraliaFull({ ...draft, locale })),
        ),
        saved: assessment(au.run(saved, locale)),
        shared,
        legacy,
      };
      if (!rewindEvidence) return results;

      const compare = au.whatif!;
      const rewind = (value: AustraliaDraft) =>
        compare.apply(value, {
          ...compare.initial(value),
          simulationDate: inputs.evidenceDate,
        });
      const originalLink = readWhatIfDraft(au, '#s=' + link).draft!;
      const newLink = readWhatIfDraft(
        au,
        '#s=' + encodeDraft(au, saved),
      ).draft!;
      expect(au.run(newLink, locale)).toEqual(au.run(saved, locale));
      const oldResult = au.run(rewind(originalLink), locale);
      const restored = au.run(rewind(newLink), locale);
      expect(checks(oldResult).find(({ id }) => id === budgetId)?.status).toBe(
        'UNKNOWN',
      );
      expect(checks(restored).find(({ id }) => id === budgetId)?.status).toBe(
        'MET',
      );
      expect(checks(restored).filter(({ id }) => id !== budgetId)).toEqual(
        checks(oldResult).filter(({ id }) => id !== budgetId),
      );
      return {
        ...results,
        oldComparison: assessment(oldResult),
        restored: assessment(restored),
      };
    };
    expectBaseline(mergeEqual(bothLocales(output)));
  },
);

test('baseline au / task 173 game save and ending links', async () => {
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
  const endings = [previousGame.link, inputs.endingLink].map((link) => {
    const { draft } = linkedResultDraft(au, '#s=' + link)!;
    expect(draft).toEqual(previousGame.draft);
    return au.run(draft!, 'en');
  });
  expect(endings[0]).toEqual(endings[1]);
  expectBaseline(assessment(endings[0]));
});
