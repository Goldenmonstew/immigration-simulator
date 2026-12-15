import {
  evaluatePortugalFull,
  type CountryResult,
  type Locale,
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
}

// Retain the art. 101 expectations and the restored general housing checks.
// The task 174 test stores the baselines of these drafts.
test.each(inputs.cases)(
  'task 164 keeps the art. 101 and housing statuses of old drafts / $name',
  ({ draft: captured, changed }) => {
    const draft = captured as PortugalDraft;
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'pt-immigration-draft-v1' ? JSON.stringify(draft) : null,
      setItem: vi.fn(),
    });
    const stored = draftStorage(pt).draft;
    expect(stored).toEqual(draft);
    for (const locale of ['en', 'zh-CN'] as const) {
      const direct = evaluatePortugalFull({
        ...draft,
        route: draft.route!,
        permits: draft.permits!,
        trips: draft.trips!,
        locale,
      });
      checkStatuses(direct, changed);
      checkStatuses(pt.run(stored!, locale), changed);
    }
  },
);

// These links are older than the ones in the task 174 test: they still carry
// family answers to questions that are no longer asked. The cases without a
// link have the same one there.
test.each(inputs.cases.filter(({ link }) => link))(
  'baseline pt / task 164 older share / $name',
  ({ name, draft, link, changed }) => {
    // A new link leaves those answers out.
    const answers = linkAnswers(link!);
    for (const key of [
      'familyHousing',
      'familyMeasures',
      'familyKnowledgeAccepted',
      'familyMeansWithoutSupport',
    ])
      delete answers[name.startsWith('ari-') ? 'investment' : 'renewal'][key];
    expect(linkAnswers(encodeDraft(pt, draft as PortugalDraft))).toEqual(
      answers,
    );
    const output = (locale: Locale) => {
      const [shared, legacy] = ['#s=', '#draft='].map((prefix) => {
        const read = linkedResultDraft(pt, prefix + link)?.draft;
        expect(read?.completed).toBe(draft.completed);
        const result = pt.run(read!, locale);
        checkStatuses(result, changed);
        return assessment(result);
      });
      return { shared, legacy };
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
