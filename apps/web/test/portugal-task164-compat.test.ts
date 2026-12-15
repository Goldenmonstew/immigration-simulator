import {
  evaluatePortugalFull,
  type CountryResult,
} from '@uk-immigration/engine';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import { ptCountry, ptShell } from '../app/portugal/game/shell';
import type { PortugalDraft } from '../lib/portugal-draft';
import { portugalModule as pt } from '../lib/portugal-module';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import {
  assessment,
  bothLocales,
  expectBaseline,
  linkAnswers,
  mergeEqual,
} from './baseline';
import inputs from './fixtures/portugal-task164-inputs.json';

afterEach(() => vi.unstubAllGlobals());

function checkStatuses(
  result: CountryResult,
  changes: Record<string, string | undefined> = {},
) {
  const changedChecks = result.columns[0].pathways
    .flatMap(({ checks }) => checks)
    .filter(({ id }) => Object.hasOwn(changes, id));
  expect(
    Object.fromEntries(changedChecks.map(({ id, status }) => [id, status])),
  ).toEqual(changes);
  return assessment(result);
}

// Retain the art. 101 expectations and the restored general housing checks.
test.each(inputs.cases)(
  'baseline pt / task 164 engine, old draft and share / $name',
  ({ name, draft: captured, link, changed }) => {
    const draft = captured as PortugalDraft;
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'pt-immigration-draft-v1' ? JSON.stringify(draft) : null,
      setItem: vi.fn(),
    });
    const stored = draftStorage(pt).draft;
    expect(stored).toEqual(draft);
    // A new link carries the answers of the old one, except the family answers
    // to questions that four of the cases are no longer asked.
    const answers = linkAnswers(link);
    const answerGroup = ['historical-ordinary', 'ordinary-art-101-4'].includes(
      name,
    )
      ? 'renewal'
      : [
            'ari-family-renewal-pre-reform',
            'ari-family-renewal-version-unknown',
          ].includes(name)
        ? 'investment'
        : undefined;
    if (answerGroup)
      for (const key of [
        'familyHousing',
        'familyMeasures',
        'familyKnowledgeAccepted',
        'familyMeansWithoutSupport',
      ])
        delete answers[answerGroup][key];
    expect(linkAnswers(encodeDraft(pt, stored!))).toEqual(answers);
    const shared = ['#s=', '#draft='].map(
      (prefix) => linkedResultDraft(pt, prefix + link)?.draft,
    );
    for (const read of shared) expect(read?.completed).toBe(draft.completed);
    const output = (locale: 'en' | 'zh-CN') => {
      const direct = evaluatePortugalFull({
        ...draft,
        route: draft.route!,
        permits: draft.permits!,
        trips: draft.trips!,
        locale,
      });
      return {
        direct: checkStatuses(direct, changed),
        saved: checkStatuses(pt.run(stored!, locale), changed),
        shared: checkStatuses(pt.run(shared[0]!, locale), changed),
        legacy: checkStatuses(pt.run(shared[1]!, locale), changed),
      };
    };
    expectBaseline(mergeEqual(bothLocales(output)));
  },
);

beforeAll(() => ptCountry.game.loadCharacter('worker'));

test('baseline pt / task 164 game save and ending link', () => {
  const storage = new Map(Object.entries(inputs.game.storage));
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, data: string) => storage.set(key, data),
  });
  expect(ptShell.previewGameSave('worker').state).toEqual(
    ptCountry.game.newGame('worker', 4, 'en'),
  );

  const { href } = inputs.game;
  const draft = linkedResultDraft(pt, href.slice(href.indexOf('#')))?.draft;
  expect(draft?.completed).toBe(true);
  expectBaseline(bothLocales((locale) => assessment(pt.run(draft!, locale))));
});
