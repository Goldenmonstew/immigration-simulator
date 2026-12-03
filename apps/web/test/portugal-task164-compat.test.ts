import { createHash } from 'node:crypto';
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
import baseline from './fixtures/portugal-task164-main.json';

afterEach(() => vi.unstubAllGlobals());

function fingerprint(result: CountryResult, changed: readonly string[]) {
  return result.columns[0].pathways.map((path) => {
    const changes = path.checks.some(
      ({ id }) =>
        id !== 'PT-E03' && id !== 'PT-D02-HOUSING' && changed.includes(id),
    );
    const unchanged = {
      ...path,
      checks: path.checks.filter((check) => !changed.includes(check.id)),
      // The changed art. 101 checks can affect the summary. The restored
      // general housing check is MET in these fixtures.
      ...(changes && {
        status: null,
        summary: null,
        earliestDate: null,
        pendingDetails: null,
      }),
    };
    return {
      id: path.id,
      unchanged: createHash('sha256')
        .update(JSON.stringify(unchanged))
        .digest('hex'),
    };
  });
}

function compareMain(
  result: CountryResult,
  main: ReturnType<typeof fingerprint>,
  changes: Record<string, string | undefined>,
) {
  expect(fingerprint(result, Object.keys(changes))).toEqual(main);
  const changedChecks = result.columns[0].pathways
    .flatMap(({ checks }) => checks)
    .filter(({ id }) => Object.hasOwn(changes, id));
  expect(
    Object.fromEntries(changedChecks.map(({ id, status }) => [id, status])),
  ).toEqual(changes);
}

// All stored answers, share fragments and fingerprints are from an isolated
// export of origin/main. The only handwritten expectations are the changed
// art. 101 check statuses and the restored general renewal housing checks.
test.each(baseline.cases)(
  'task 164 keeps every unaffected Portuguese check from origin/main: $name',
  ({ name, draft: captured, link, changed, main }) => {
    const draft = captured as PortugalDraft;
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'pt-immigration-draft-v1' ? JSON.stringify(draft) : null,
      setItem: vi.fn(),
    });
    const stored = draftStorage(pt).draft;
    expect(stored).toEqual(draft);
    const inactiveRenewal = [
      'historical-ordinary',
      'ordinary-art-101-4',
    ].includes(name);
    const inactiveAri = [
      'ari-family-renewal-pre-reform',
      'ari-family-renewal-version-unknown',
    ].includes(name);
    if (inactiveRenewal || inactiveAri) {
      const old = JSON.parse(Buffer.from(link, 'base64url').toString('utf8'));
      const evidence = inactiveRenewal
        ? old.draft.renewal
        : old.draft.investment;
      for (const key of [
        'familyHousing',
        'familyMeasures',
        'familyKnowledgeAccepted',
        'familyMeansWithoutSupport',
      ])
        delete evidence[key];
      expect(encodeDraft(pt, stored!)).toBe(
        Buffer.from(JSON.stringify(old), 'utf8').toString('base64url'),
      );
    } else {
      expect(encodeDraft(pt, stored!)).toBe(link);
    }
    const shared = ['#s=', '#draft='].map(
      (prefix) => linkedResultDraft(pt, prefix + link)?.draft,
    );
    for (const read of shared) expect(read?.completed).toBe(draft.completed);
    for (const entry of main) {
      const locale = entry.locale as 'en' | 'zh-CN';
      compareMain(
        evaluatePortugalFull({
          ...draft,
          route: draft.route!,
          permits: draft.permits!,
          trips: draft.trips!,
          locale,
        }),
        entry.direct,
        changed,
      );
      for (const read of [stored, ...shared])
        compareMain(pt.run(read!, locale), entry.local, changed);
    }
  },
);

beforeAll(() => ptCountry.game.loadCharacter('worker'));

test('task 164 reads an origin/main Portuguese game save and ending result link', () => {
  const storage = new Map(Object.entries(baseline.game.storage));
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, data: string) => storage.set(key, data),
  });
  expect(ptShell.previewGameSave('worker').state).toEqual(
    ptCountry.game.newGame('worker', 4, 'en'),
  );

  const { href, main } = baseline.game;
  const draft = linkedResultDraft(pt, href.slice(href.indexOf('#')))?.draft;
  expect(draft?.completed).toBe(true);
  for (const entry of main)
    compareMain(
      pt.run(draft!, entry.locale as 'en' | 'zh-CN'),
      entry.result,
      {},
    );
});
