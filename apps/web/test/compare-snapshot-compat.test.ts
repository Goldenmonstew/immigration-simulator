import { createHash } from 'node:crypto';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Locale } from '@uk-immigration/engine';
import { australiaModule } from '../lib/australia-module';
import { canadaModule } from '../lib/canada-module';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import { germanyModule } from '../lib/germany-module';
import { greeceModule } from '../lib/greece-module';
import { irelandModule } from '../lib/ireland-module';
import { japanModule } from '../lib/japan-module';
import { malaysiaModule } from '../lib/malaysia-module';
import { newZealandModule } from '../lib/new-zealand-module';
import { readPageResult } from '../lib/page-result';
import { portugalModule } from '../lib/portugal-module';
import { encodeDraft } from '../lib/share';
import { spainModule } from '../lib/spain-module';
import { ukModule } from '../lib/uk-module';
import { unitedStatesModule } from '../lib/united-states-module';
import { readWhatIfDraft } from '../lib/whatif';
import baseline from './fixtures/compare-snapshot-main.json';

type SampleModule = CountryModule<CountryDraft, never>;
const countries = {
  au: australiaModule,
  ca: canadaModule,
  de: germanyModule,
  es: spainModule,
  gr: greeceModule,
  ie: irelandModule,
  jp: japanModule,
  my: malaysiaModule,
  nz: newZealandModule,
  pt: portugalModule,
  uk: ukModule,
  us: unitedStatesModule,
} as unknown as Record<string, SampleModule>;

const storage = new Map<string, string>();
beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] });
  storage.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const locales = ['en', 'zh-CN'] as const;
// Task 180 changes only this citation label in older German comparisons.
const digest = (value: unknown) =>
  createHash('sha256')
    .update(
      JSON.stringify(value ?? null, (_, entry) =>
        entry?.srcId === 'SRC-107' &&
        entry.locator === 'Nr. 18c.1.1.5, Druckseite 116'
          ? { ...entry, locator: 'Nr. 18c.1.1.5, Druckseite 117' }
          : entry,
      ),
    )
    .digest('hex');

function resultOutput(
  country: SampleModule,
  locale: Locale,
  encoded: string | null,
) {
  const { result, ...state } = readPageResult(country, locale, encoded);
  expect(result?.columns.some(({ pathways }) => pathways.length)).toBe(true);
  return { state: digest(state), result: digest(result) };
}

function comparisonOutput(country: SampleModule, locale: Locale, hash: string) {
  const { draft, resultHash } = readWhatIfDraft(country, hash);
  expect(draft?.completed).toBe(true);
  const before = readPageResult(country, locale, draft!).result;
  expect(before?.columns.some(({ pathways }) => pathways.length)).toBe(true);
  const controls = country.whatif;
  const knobs = controls.initial(draft!);
  const afterDraft = controls.apply(draft!, knobs);
  const errors = controls.validate(afterDraft, knobs);
  const after = Object.keys(errors).length
    ? undefined
    : readPageResult(country, locale, afterDraft, 'preview').result;
  return {
    draft: digest(draft),
    resultHash: digest(resultHash),
    share: digest(encodeDraft(country, draft!)),
    before: digest(before),
    after: digest({ errors, after }),
  };
}

function outputs(country: SampleModule, encoded: string, snapshotId: string) {
  const shared = '#s=' + encoded;
  const legacy = '#draft=' + encoded;
  return Object.fromEntries(
    locales.map((locale) => [
      locale,
      {
        localResult: resultOutput(country, locale, null),
        sharedResult: resultOutput(country, locale, encoded),
        localComparison: comparisonOutput(country, locale, ''),
        sharedComparison: comparisonOutput(country, locale, shared),
        legacyComparison: comparisonOutput(country, locale, legacy),
        savedComparison: comparisonOutput(
          country,
          locale,
          legacy + '&compare=' + snapshotId,
        ),
      },
    ]),
  );
}

// Old storage and links, along with each output above, were generated on
// origin/main (f1757bcb) before making the changes in task 176.
test.each(baseline.cases)(
  '$id opens origin/main drafts, shares and comparison snapshots in both languages',
  ({ id, draft, encoded, snapshotId, expected }) => {
    const country = countries[id];
    storage.set(
      `${id}-immigration-draft-v${country.version}`,
      JSON.stringify(draft),
    );
    storage.set(
      `${id}-immigration-comparison-v${country.version}-${snapshotId}`,
      JSON.stringify({ encoded, draft }),
    );
    const actual = outputs(country, encoded, snapshotId);
    for (const locale of locales) {
      const expectedOutputs: Record<string, string> = expected[locale];
      for (const [kind, output] of Object.entries(actual[locale])) {
        expect(digest(output), `${locale} ${kind}`).toBe(expectedOutputs[kind]);
      }
    }
  },
);
