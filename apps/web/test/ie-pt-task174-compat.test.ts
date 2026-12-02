import { createHash } from 'node:crypto';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import {
  evaluateIrelandFull,
  evaluatePortugalFull,
  type CountryResult,
  type Locale,
} from '@uk-immigration/engine';
import { ieCountry, ieShell } from '../app/ireland/game/shell';
import { ptCountry, ptShell } from '../app/portugal/game/shell';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import { irelandRequest, type IrelandDraft } from '../lib/ireland-draft';
import { irelandModule as ie } from '../lib/ireland-module';
import type { PortugalDraft } from '../lib/portugal-draft';
import { portugalModule as pt } from '../lib/portugal-module';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import oldIreland from './fixtures/ireland-task163-main.json';
import oldPortugal from './fixtures/portugal-task164-main.json';
import main from './fixtures/ie-pt-task174-main.json';

const locales = ['en', 'zh-CN'] as const;
const fragments = ['#s=', '#draft='] as const;
const gap = { from: '2017-02-01', to: '2021-09-30' };
const afterGap = { from: '2023-03-01' };
const denied = {
  ...gap,
  covidExtensionEvidence: { ...gap, covered: false, through: '2022-05-31' },
};
const irelandBase = JSON.parse(oldIreland.cases[0].saved) as IrelandDraft;
const irelandCases = [
  ...oldIreland.cases.map(({ name, saved }) => [name, JSON.parse(saved) as IrelandDraft] as const),
  ['denied automatic extension before a long gap', {
    ...irelandBase,
    simulationDate: '2023-03-02',
    ltr: {
      ...irelandBase.ltr,
      registeredPeriods: [
        { ...denied, basis: 'gep', evidence: true },
        { ...afterGap, basis: 'gep', evidence: true },
      ],
      family: {
        ...irelandBase.ltr?.family,
        principalQualifyingPeriods: [denied, afterGap],
        dependentRegisteredPeriods: [
          { ...denied, dependentResidenceEvidence: { ...gap, starts: gap.from } },
          { ...afterGap, dependentResidenceEvidence: { ...afterGap, starts: afterGap.from } },
        ],
      },
    },
  }],
] satisfies readonly (readonly [string, IrelandDraft])[];

const bothRenewals = oldPortugal.cases.find(({ name }) => name === 'both-renewals')!.draft as PortugalDraft;
const exempt = {
  ...bothRenewals,
  renewal: {
    ...bothRenewals.renewal,
    familyRefugeeSponsor: { recognised: true, assessedOn: bothRenewals.renewal.filedOn },
  },
  investment: {
    ...bothRenewals.investment,
    familyRefugeeSponsor: { recognised: true, assessedOn: bothRenewals.simulationDate },
  },
};
const portugalCases = [
  ...oldPortugal.cases.map(({ name, draft }) => [name, draft as PortugalDraft] as const),
  ['ordinary refugee exemption', { ...exempt, targets: ['renewal'] }],
  ['ARI refugee exemption', { ...exempt, targets: ['investment'] }],
  ['ARI refugee exemption inferred from the card', {
    ...exempt,
    completed: false,
    targets: ['investment'],
    permits: [...exempt.permits!, { kind: 'golden-visa', from: '2024-01-23' }],
    investment: { ...exempt.investment, operation: undefined },
  }],
  ['both refugee exemptions', { ...exempt, targets: ['investment', 'renewal'] }],
  ['ordinary exemption alongside a permanent application', {
    ...exempt, targets: ['renewal', 'permanent'], permanentOperation: 'grant',
  }],
  ['ordinary exemption alongside ARI without an exemption', {
    ...exempt, targets: ['renewal', 'investment'], investment: bothRenewals.investment,
  }],
] satisfies readonly (readonly [string, PortugalDraft])[];

const fingerprint = (result: CountryResult) =>
  createHash('sha256').update(JSON.stringify(result)).digest('hex');

const ieDirect = (draft: IrelandDraft, locale: Locale) =>
  draft.pathways.map((path) =>
    evaluateIrelandFull({ ...irelandRequest(draft, path), locale }),
  );
const ptDirect = (draft: PortugalDraft, locale: Locale) => [
  evaluatePortugalFull({
    ...draft, route: draft.route!, permits: draft.permits ?? [], trips: draft.trips ?? [], locale,
  }),
];

afterEach(() => vi.unstubAllGlobals());
beforeAll(async () => {
  await ieCountry.game.loadCharacter('gep');
  await ptCountry.game.loadCharacter('worker');
});

type MainCase = (typeof main.portugal)[number];

function compareMain<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  [name, draft]: readonly [string, D],
  baseline: MainCase[],
  direct: (draft: D, locale: Locale) => CountryResult[],
  filtersAccommodation = false,
) {
  const old = baseline.find((entry) => entry.name === name)!;
  const saved = JSON.stringify(draft);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) =>
      key === `${country.id}-immigration-draft-v1` ? saved : null,
    setItem: vi.fn(),
  });
  const stored = draftStorage(country).draft!;
  expect(stored).toEqual(JSON.parse(saved));
  expect(locales.map((locale) => fingerprint(country.run(stored, locale)))).toEqual(old.local);
  expect(locales.map((locale) => direct(draft, locale).map(fingerprint))).toEqual(old.direct);

  for (const prefix of fragments) {
    const shared = linkedResultDraft(country, prefix + old.link)?.draft;
    expect(shared?.completed).toBe(draft.completed);
    if (filtersAccommodation)
      expect(shared).toMatchObject({ residence: { accommodation: 'documented' } });
    expect(locales.map((locale) => fingerprint(country.run(shared!, locale)))).toEqual(old.shared);
  }

  const current = encodeDraft(country, stored);
  if (filtersAccommodation) {
    const payload = JSON.parse(Buffer.from(old.link, 'base64url').toString('utf8'));
    expect(payload.draft.residence.accommodation).toBe('documented');
    delete payload.draft.residence.accommodation;
    expect(JSON.parse(Buffer.from(current, 'base64url').toString('utf8'))).toEqual(payload);
    const read = linkedResultDraft(country, '#s=' + current)!.draft!;
    expect(locales.map((locale) => fingerprint(country.run(read, locale)))).toEqual(old.shared);
  } else {
    expect(current).toBe(old.link);
  }
}

// The origin/main commit recorded in the fixture provided both locales' complete
// engine and selected-path results, including all check fields and source references.
test.each(irelandCases.map((entry) => ({ name: entry[0], entry })))(
  'task 174 preserves origin/main Irish checks and old drafts and links: $name',
  ({ entry }) => compareMain(ie, entry, main.ireland, ieDirect),
);

const noHousingUse = [
  'ordinary refugee exemption',
  'ARI refugee exemption',
  'ARI refugee exemption inferred from the card',
  'both refugee exemptions',
];

test.each(portugalCases.map((entry) => ({ name: entry[0], entry })))(
  'task 174 preserves origin/main Portuguese checks and reads old drafts and links: $name',
  ({ name, entry }) => compareMain(pt, entry, main.portugal, ptDirect, noHousingUse.includes(name)),
);

test('task 174 reads origin/main Irish and Portuguese game saves and result links', () => {
  const storage = new Map(Object.entries(main.game.storage));
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: vi.fn(),
  });
  expect(ieShell.previewGameSave('gep').state).toEqual(ieCountry.game.newGame('gep', 4, 'en'));
  expect(ptShell.previewGameSave('worker').state).toEqual(ptCountry.game.newGame('worker', 4, 'en'));
  const { ieHref, ptHref } = main.game;
  const ieDraft = linkedResultDraft(ie, ieHref.slice(ieHref.indexOf('#')))!.draft!;
  const ptDraft = linkedResultDraft(pt, ptHref.slice(ptHref.indexOf('#')))!.draft!;
  expect(ieDraft.completed).toBe(true);
  expect(ptDraft.completed).toBe(true);
  expect(locales.map((locale) => fingerprint(ie.run(ieDraft, locale)))).toEqual(main.game.ie);
  expect(locales.map((locale) => fingerprint(pt.run(ptDraft, locale)))).toEqual(main.game.pt);
});
