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
import { encodeDraft, linkedResultDraft, readResultEdit } from '../lib/share';
import { spainModule } from '../lib/spain-module';
import { BEFORE_SHARE_ID, draftStorage, readScenarios } from '../lib/storage';
import { ukModule } from '../lib/uk-module';
import { unitedStatesModule } from '../lib/united-states-module';
import { readWhatIfDraft } from '../lib/whatif';
import {
  assessment,
  bothLocales,
  expectBaseline,
  linkAnswers,
  mergeEqual,
} from './baseline';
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
  return { state, result: assessment(result!) };
}

function comparisonOutput(country: SampleModule, locale: Locale, hash: string) {
  const { draft, resultHash } = readWhatIfDraft(country, hash);
  expect(draft?.completed).toBe(true);
  // Only a shared result link is kept, to lead back to that result.
  expect(resultHash).toBe(hash.startsWith('#s=') ? hash : '');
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
    draft,
    share: linkAnswers(encodeDraft(country, draft!)),
    before: assessment(before!),
    errors,
    after: after && assessment(after),
  };
}

function outputs(country: SampleModule, encoded: string, snapshotId: string) {
  const shared = '#s=' + encoded;
  const legacy = '#draft=' + encoded;
  const pages = bothLocales((locale) => ({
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
  }));
  return mergeEqual(
    Object.fromEntries(
      Object.entries(pages).flatMap(([page, output]) =>
        Object.entries(output).map(([part, value]) => [
          `${page}.${part}`,
          value,
        ]),
      ),
    ),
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

test.each(inputs.cases)(
  '$id ignores a legacy share commit marker in links and comparison snapshots',
  ({ id, draft, encoded, snapshotId }) => {
    const country = countries[id];
    const beforeShareCommit = `${BEFORE_SHARE_ID}-pending-test`;
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
    const marked = Buffer.from(
      JSON.stringify({
        ...payload,
        draft: { ...payload.draft, beforeShareCommit },
      }),
    ).toString('base64url');
    const snapshotKey = `${id}-immigration-comparison-v${country.version}-${snapshotId}`;
    const legacy = `#draft=${encoded}`;
    const comparison = `&compare=${snapshotId}`;
    storage.set(snapshotKey, JSON.stringify({ encoded, draft }));
    const snapshotOutputs = locales.map((locale) =>
      comparisonOutput(country, locale, legacy + comparison),
    );
    storage.set(
      snapshotKey,
      JSON.stringify({
        encoded: marked,
        draft: { ...draft, beforeShareCommit },
      }),
    );

    for (const [index, locale] of locales.entries()) {
      const clean = readPageResult(country, locale, encoded, 'refresh');
      expect(
        clean.result?.columns.some(({ pathways }) => pathways.length),
      ).toBe(true);
      const shared = readPageResult(country, locale, marked, 'refresh');
      expect(shared.draft).not.toHaveProperty('beforeShareCommit');
      expect(shared).toEqual(clean);
      expect(comparisonOutput(country, locale, `#draft=${marked}`)).toEqual(
        comparisonOutput(country, locale, legacy),
      );
      const hash = `#draft=${marked}${comparison}`;
      const reopened = readWhatIfDraft(country, hash);
      expect(reopened).toHaveProperty('snapshotHash', hash);
      expect(reopened.draft).not.toHaveProperty('beforeShareCommit');
      expect(comparisonOutput(country, locale, hash)).toEqual(
        snapshotOutputs[index],
      );
    }

    const scenariosKey = `${id}-immigration-scenarios-v${country.version}`;
    const pending = JSON.stringify([
      {
        id: beforeShareCommit,
        name: 'Pending backup',
        savedAt: new Date().toISOString(),
        draft,
      },
    ]);
    storage.set(scenariosKey, pending);
    for (const fragment of ['s', 'draft']) {
      const hash = `#${fragment}=${marked}`;
      const linked = linkedResultDraft(country, hash)?.draft;
      expect(linked?.completed).toBe(true);
      expect(linked).toEqual(
        linkedResultDraft(country, `#${fragment}=${encoded}`)?.draft,
      );
      expect(draftStorage(country, linked).available).toBe(true);
      const draftKey = `${id}-immigration-draft-v${country.version}`;
      expect(JSON.parse(storage.get(draftKey)!)).not.toHaveProperty(
        'beforeShareCommit',
      );
      expect(readScenarios(country)).toEqual({
        scenarios: [],
        available: true,
      });
      expect(storage.get(scenariosKey)).toBe(pending);

      vi.stubGlobal('window', {
        history: {
          state: {
            resultEdit: { hash, draft: { ...draft, beforeShareCommit } },
          },
        },
      });
      expect(readResultEdit(hash)).toEqual(draft);
    }
  },
);

test('a bare UK link ignores a legacy share commit marker', () => {
  const { draft } = inputs.cases.find(({ id }) => id === 'uk')!;
  const open = (value: object) =>
    readPageResult(
      countries.uk,
      'en',
      Buffer.from(JSON.stringify(value)).toString('base64url'),
      'refresh',
    );
  const clean = open(draft);
  expect(clean.result?.columns.some(({ pathways }) => pathways.length)).toBe(
    true,
  );
  expect(
    open({ ...draft, beforeShareCommit: 'before-share-pending-test' }),
  ).toEqual(clean);
});
