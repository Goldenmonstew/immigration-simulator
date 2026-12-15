import { evaluateJapanFull, type CountryResult } from '@uk-immigration/engine';
import { loadCharacter } from '@uk-immigration/game/jp';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { jpShell } from '../app/japan/game/shell';
import type { JapanDraft } from '../lib/japan-draft';
import { japanModule as jp } from '../lib/japan-module';
import { readPageResult } from '../lib/page-result';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { readStoredDraft } from '../lib/storage';
import {
  assessment,
  bothLocales,
  expectBaseline,
  linkAnswers,
  mergeEqual,
} from './baseline';
import inputs from './fixtures/japan-task172-inputs.json';

const family = 'jp.family-stay';
const transition = 'jp.family-stay.pending-transition';

beforeAll(() =>
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] }),
);
afterAll(() => vi.useRealTimers());

// The nine task 160 inputs and their original links are included in this table.
test.each(inputs.cases)(
  'baseline jp / engine, old draft and share / $name',
  ({ input, stored, link, pendingTransition }) => {
    const raw = input as JapanDraft;
    const variants = {
      input: raw,
      saved: readStoredDraft(jp, stored),
      shared: linkedResultDraft(jp, '#s=' + link)?.draft,
      legacy: linkedResultDraft(jp, '#draft=' + link)?.draft,
    };
    for (const draft of Object.values(variants))
      expect(draft?.completed).toBe(true);
    for (const original of [variants.shared!, variants.legacy!]) {
      const encoded = encodeDraft(jp, original);
      const reopened = linkedResultDraft(jp, '#s=' + encoded)?.draft;
      expect(reopened?.completed).toBe(true);
      for (const locale of ['en', 'zh-CN'] as const)
        expect(jp.run(reopened!, locale)).toEqual(jp.run(original, locale));
    }
    const checkResult = (result: CountryResult) => {
      if (pendingTransition) {
        const paths = result.columns.flatMap(({ pathways }) =>
          pathways.filter(({ id }) => id === family),
        );
        expect(paths.length).toBeGreaterThan(0);
        for (const path of paths) {
          expect(path.status).toBe('UNKNOWN');
          expect(path.checks.find(({ id }) => id === transition)?.status).toBe(
            'UNKNOWN',
          );
        }
      }
      return assessment(result);
    };
    const output = (locale: 'en' | 'zh-CN') => ({
      engine: checkResult(evaluateJapanFull({ ...raw, locale })),
      ...Object.fromEntries(
        Object.entries(variants).map(([kind, draft]) => [
          kind,
          checkResult(jp.run(draft!, locale)),
        ]),
      ),
    });
    expect(linkAnswers(encodeDraft(jp, raw))).toEqual(linkAnswers(link));
    expectBaseline(mergeEqual(bothLocales(output)));
  },
);

test('baseline jp / game save and ending link', async () => {
  const { save, link } = inputs.game;
  vi.stubGlobal('localStorage', {
    getItem: (key: string) =>
      key === 'jp-immigration-life-v3:engineer' ? JSON.stringify(save) : null,
  });
  try {
    await loadCharacter('engineer');
    // Reading a save back recomputes only its assessment.
    const { result, ...state } = jpShell.previewGameSave('engineer').state!;
    expect(save).toMatchObject(state);
    const page = readPageResult(jp, 'zh-CN', link, 'result');
    expect(page.correction).toBeUndefined();
    expect(page.draft?.completed).toBe(true);
    expect(page.result).toBeDefined();
    expectBaseline(
      mergeEqual({
        state: assessment(result),
        result: assessment(page.result!),
      }),
    );
  } finally {
    vi.unstubAllGlobals();
  }
});
