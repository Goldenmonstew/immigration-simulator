import { createHash } from 'node:crypto';
import { evaluateJapanFull, type CountryResult } from '@uk-immigration/engine';
import { loadCharacter } from '@uk-immigration/game/jp';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { jpShell } from '../app/japan/game/shell';
import type { JapanDraft } from '../lib/japan-draft';
import { japanModule as jp } from '../lib/japan-module';
import { readPageResult } from '../lib/page-result';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { readStoredDraft } from '../lib/storage';
import old from './fixtures/japan-task160-main.json';
import baseline from './fixtures/japan-task172-main.json';

const hash = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');
const family = 'jp.family-stay';
const transition = 'jp.family-stay.pending-transition';

beforeAll(() =>
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] }),
);
afterAll(() => vi.useRealTimers());

function stableResult(result: CountryResult) {
  return {
    ...result,
    columns: result.columns.map((column) => ({
      ...column,
      pathways: column.pathways.map((pathway) =>
        pathway.id === family
          ? {
              ...pathway,
              status: undefined,
              summary: undefined,
              pendingDetails: undefined,
              checks: pathway.checks.filter(({ id }) => id !== transition),
            }
          : pathway,
      ),
    })),
  };
}

// Captured in an origin/main archive at baseline.main with task 169's
// SRC-115 page correction applied. Only the family transition and its roll-up may differ.
test.each(baseline.cases)(
  'task 172 matches origin/main for unchanged Japan checks: $name',
  ({ name, input, stored, link, expected }) => {
    const reused = old.cases.find((item) => item.name === name);
    const raw = (input ?? reused!.input) as JapanDraft;
    const mainLink = link ?? reused!.link;
    expect(encodeDraft(jp, raw)).toBe(mainLink);
    const variants = [
      raw,
      readStoredDraft(jp, stored ?? reused!.stored),
      linkedResultDraft(jp, '#s=' + mainLink)?.draft,
      linkedResultDraft(jp, '#draft=' + mainLink)?.draft,
    ];
    for (const variant of variants) expect(variant?.completed).toBe(true);
    for (const locale of ['en', 'zh-CN'] as const) {
      const results = [
        evaluateJapanFull({ ...raw, locale }),
        ...variants.map((draft) => jp.run(draft!, locale)),
      ];
      for (const [index, result] of results.entries()) {
        const main = expected[locale][Math.min(index, 3)];
        if ('full' in main) {
          expect(hash(result)).toBe(main.full);
          continue;
        }
        expect(hash(stableResult(result))).toBe(main.stable);
        const familyPaths = result.columns.flatMap(({ pathways }) =>
          pathways.filter(({ id }) => id === family),
        );
        expect(familyPaths).toHaveLength(main.transition.length);
        familyPaths.forEach((pathway, i) => {
          const [mainStatus, mainTransition] = main.transition[i];
          expect([pathway.status, mainStatus]).toEqual([
            'UNKNOWN',
            name === 'pending, excluded at filing'
              ? 'NOT_MET'
              : name === 'legacy no disposition date'
                ? 'MET'
                : 'UNKNOWN',
          ]);
          expect(
            pathway.checks.find(({ id }) => id === transition)?.status,
          ).toBe('UNKNOWN');
          expect(mainTransition).toBe(
            name === 'legacy no disposition date' ? null : 'UNKNOWN',
          );
        });
      }
    }
  },
);

test('task 172 opens the origin/main Japan game save and its ending link', async () => {
  const { save, state, link, result } = baseline.game;
  vi.stubGlobal('localStorage', {
    getItem: (key: string) =>
      key === 'jp-immigration-life-v3:engineer' ? JSON.stringify(save) : null,
  });
  try {
    await loadCharacter('engineer');
    expect(hash(jpShell.previewGameSave('engineer').state)).toBe(state);
    const page = readPageResult(jp, 'zh-CN', link, 'result');
    expect(page.correction).toBeUndefined();
    expect(page.draft?.completed).toBe(true);
    expect(hash(page.result)).toBe(result);
  } finally {
    vi.unstubAllGlobals();
  }
});
