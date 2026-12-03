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
import { expectBaseline, fingerprint } from './baseline';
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
  return fingerprint(result);
}

// Retain the art. 101 expectations for legacy cases with no refugee answer.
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
    const encoded = encodeDraft(pt, stored!);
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
    if (answerGroup) {
      const { draft: payload } = JSON.parse(
        Buffer.from(encoded, 'base64url').toString('utf8'),
      );
      for (const key of [
        'familyHousing',
        'familyMeasures',
        'familyKnowledgeAccepted',
        'familyMeansWithoutSupport',
      ])
        expect(payload[answerGroup] ?? {}).not.toHaveProperty(key);
    }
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
    expectBaseline({
      encoded: fingerprint(encoded),
      en: output('en'),
      'zh-CN': output('zh-CN'),
    });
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
  expectBaseline({
    en: fingerprint(pt.run(draft!, 'en')),
    'zh-CN': fingerprint(pt.run(draft!, 'zh-CN')),
  });
});
