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
import { expectBaseline, fingerprint as digest } from './baseline';
import inputs from './fixtures/compare-snapshot-inputs.json';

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
function resultOutput(
  country: SampleModule,
  locale: Locale,
  encoded: string | null,
) {
  const { result, ...state } = readPageResult(country, locale, encoded);
  if (country.id === 'uk' && encoded) {
    expect(state.kept).toBe(true);
    // The old fixture opens a share matching the local draft. Its only
    // intentional output change is the notice that it is being viewed.
    delete state.kept;
  }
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

// Replay legacy local snapshots with no expiry timestamp.
test.each(inputs.cases)(
  'baseline $id / result and comparison snapshot compatibility',
  ({ id, draft, encoded, snapshotId }) => {
    const country = countries[id];
    const hash = `#draft=${encoded}&compare=${snapshotId}`;
    storage.set(
      `${id}-immigration-draft-v${country.version}`,
      JSON.stringify(draft),
    );
    const snapshotKey = `${id}-immigration-comparison-v${country.version}-${snapshotId}`;
    storage.set(snapshotKey, JSON.stringify({ encoded, draft }));
    const firstRead = readWhatIfDraft(country, hash);
    expect(firstRead).toMatchObject({ snapshotHash: hash });
    // The previous reader accesses these properties directly on parsed JSON.
    expect(JSON.parse(storage.get(snapshotKey)!)).toEqual({
      encoded,
      draft,
      savedAt: Date.now(),
    });
    expect(readWhatIfDraft(country, hash)).toEqual(firstRead);
    expectBaseline(outputs(country, encoded, snapshotId));
  },
);
