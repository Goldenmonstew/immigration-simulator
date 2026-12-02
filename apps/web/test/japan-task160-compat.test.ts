import { createHash } from 'node:crypto';
import { evaluateJapanFull } from '@uk-immigration/engine';
import { expect, test } from 'vitest';
import type { JapanDraft } from '../lib/japan-draft';
import { japanModule as jp } from '../lib/japan-module';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { readStoredDraft } from '../lib/storage';
import baseline from './fixtures/japan-task160-main.json';

const hash = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex');

// Captured before implementing family stay, when HEAD and origin/main both
// pointed to baseline.main. Also compare complete results, including all text
// and source references, in both languages.
test.each(baseline.cases)(
  'task 160 matches origin/main for every old Japan check: $name',
  ({ input, stored, link, expected, checks }) => {
    const raw = input as JapanDraft;
    expect(encodeDraft(jp, raw)).toBe(link);
    const variants = [
      raw,
      readStoredDraft(jp, stored),
      linkedResultDraft(jp, '#s=' + link)?.draft,
      linkedResultDraft(jp, '#draft=' + link)?.draft,
    ];
    for (const locale of ['en', 'zh-CN'] as const) {
      expect(hash(evaluateJapanFull({ ...raw, locale }))).toBe(
        expected[locale].engine,
      );
      for (const draft of variants) {
        expect(draft?.completed).toBe(true);
        const result = jp.run(draft!, locale);
        const currentChecks = Object.fromEntries(
          result.columns.flatMap((column) =>
            column.pathways.map((path) => [
              column.id + '/' + path.id,
              path.checks.map(({ id, status }) => id + '=' + status).join(' '),
            ]),
          ),
        );
        expect(currentChecks).toEqual(checks);
        expect(hash(result)).toBe(expected[locale].result);
      }
    }
  },
);
