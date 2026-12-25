import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import {
  evaluateIrelandFull,
  evaluatePortugalFull,
  type Locale,
} from '@uk-immigration/engine';
import { ieCountry, ieShell } from '../app/ireland/game/shell';
import { ptCountry, ptShell } from '../app/portugal/game/shell';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import { irelandRequest, type IrelandDraft } from '../lib/ireland-draft';
import { irelandModule as ie } from '../lib/ireland-module';
import type { PortugalDraft } from '../lib/portugal-draft';
import {
  portugalModule as pt,
  portugalPathwayView,
} from '../lib/portugal-module';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import oldIreland from './fixtures/ireland-task163-inputs.json';
import oldPortugal from './fixtures/portugal-task164-inputs.json';
import {
  assessment,
  bothLocales,
  expectBaseline,
  mergeEqual,
} from './baseline';
import inputs from './fixtures/ie-pt-task174-inputs.json';

const fragments = ['#s=', '#draft='] as const;
const gap = { from: '2017-02-01', to: '2021-09-30' };
const afterGap = { from: '2023-03-01' };
const denied = {
  ...gap,
  covidExtensionEvidence: { ...gap, covered: false, through: '2022-05-31' },
};
const irelandBase = JSON.parse(oldIreland.cases[0].saved) as IrelandDraft;
const irelandCases = [
  ...oldIreland.cases.map(
    ({ name, saved }) => [name, JSON.parse(saved) as IrelandDraft] as const,
  ),
  [
    'denied automatic extension before a long gap',
    {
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
            {
              ...denied,
              dependentResidenceEvidence: { ...gap, starts: gap.from },
            },
            {
              ...afterGap,
              dependentResidenceEvidence: {
                ...afterGap,
                starts: afterGap.from,
              },
            },
          ],
        },
      },
    },
  ],
] satisfies readonly (readonly [string, IrelandDraft])[];

const bothRenewals = oldPortugal.cases.find(
  ({ name }) => name === 'both-renewals',
)!.draft as PortugalDraft;
const exempt = {
  ...bothRenewals,
  renewal: {
    ...bothRenewals.renewal,
    familyRefugeeSponsor: {
      recognised: true,
      assessedOn: bothRenewals.renewal.filedOn,
    },
  },
  investment: {
    ...bothRenewals.investment,
    familyRefugeeSponsor: {
      recognised: true,
      assessedOn: bothRenewals.simulationDate,
    },
  },
};
const portugalCases = [
  ...oldPortugal.cases.map(
    ({ name, draft }) => [name, draft as PortugalDraft] as const,
  ),
  ['ordinary refugee exemption', { ...exempt, targets: ['renewal'] }],
  ['ARI refugee exemption', { ...exempt, targets: ['investment'] }],
  [
    'ARI refugee exemption inferred from the card',
    {
      ...exempt,
      completed: false,
      targets: ['investment'],
      permits: [
        ...exempt.permits!,
        { kind: 'golden-visa', from: '2024-01-23' },
      ],
      investment: { ...exempt.investment, operation: undefined },
    },
  ],
  [
    'both refugee exemptions',
    { ...exempt, targets: ['investment', 'renewal'] },
  ],
  [
    'ordinary exemption alongside a permanent application',
    {
      ...exempt,
      targets: ['renewal', 'permanent'],
      permanentOperation: 'grant',
    },
  ],
  [
    'ordinary exemption alongside ARI without an exemption',
    {
      ...exempt,
      targets: ['renewal', 'investment'],
      investment: bothRenewals.investment,
    },
  ],
] satisfies readonly (readonly [string, PortugalDraft])[];

const ieDirect = (draft: IrelandDraft, locale: Locale) =>
  Object.fromEntries(
    draft.pathways.map((path) => [
      `direct ${path}`,
      assessment(
        evaluateIrelandFull({ ...irelandRequest(draft, path), locale }),
      ),
    ]),
  );
function ptDirect(draft: PortugalDraft, locale: Locale) {
  const { columns } = evaluatePortugalFull({
    ...draft,
    route: draft.route!,
    permits: draft.permits ?? [],
    trips: draft.trips ?? [],
    locale,
  });
  // With the kinds the site adds to every engine result.
  for (const column of columns)
    column.pathways = column.pathways.map((pathway) =>
      portugalPathwayView(pathway, locale),
    );
  return { direct: assessment({ columns }) };
}

afterEach(() => vi.unstubAllGlobals());
beforeAll(async () => {
  await ieCountry.game.loadCharacter('gep');
  await ptCountry.game.loadCharacter('worker');
});

type LegacyCase = (typeof inputs.portugal)[number];

const linkAnswers = (link: string) =>
  JSON.parse(Buffer.from(link, 'base64url').toString('utf8'));

function replayLegacy<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  [name, draft]: readonly [string, D],
  cases: LegacyCase[],
  direct: (draft: D, locale: Locale) => Record<string, unknown>,
  /** Answers a new link carries besides, to questions shown since. */
  added?: object,
) {
  const old = cases.find((entry) => entry.name === name)!;
  const saved = JSON.stringify(draft);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) =>
      key === `${country.id}-immigration-draft-v1` ? saved : null,
    setItem: vi.fn(),
  });
  const stored = draftStorage(country).draft!;
  expect(stored).toEqual(JSON.parse(saved));
  const assess = (draft: D) =>
    bothLocales((locale) => assessment(country.run(draft, locale)));
  const [shared, legacy] = fragments.map((prefix) => {
    const draftFromLink = linkedResultDraft(country, prefix + old.link)?.draft;
    expect(draftFromLink?.completed).toBe(draft.completed);
    return assess(draftFromLink!);
  });

  // General renewal housing (art. 78(2)(b)) remains in the Portuguese links.
  const link = encodeDraft(country, stored);
  if (added) {
    const before = linkAnswers(old.link);
    expect(linkAnswers(link)).toEqual({
      ...before,
      draft: { ...before.draft, ...added },
    });
  } else expect(link).toBe(old.link);
  expectBaseline(
    mergeEqual({
      saved: assess(stored),
      shared,
      legacy,
      ...bothLocales((locale) => direct(draft, locale)),
    }),
  );
}

test.each(irelandCases.map((entry) => ({ name: entry[0], entry })))(
  'baseline ie / engine, old draft and share / $name',
  ({ entry }) => replayLegacy(ie, entry, inputs.ireland, ieDirect),
);

test.each(portugalCases.map((entry) => ({ name: entry[0], entry })))(
  'baseline pt / task 174 engine, old draft and share / $name',
  ({ name, entry }) =>
    replayLegacy(
      pt,
      entry,
      inputs.portugal,
      ptDirect,
      // Renewing the investment asks when it was filed too (task 273), so the
      // date left from an ordinary renewal goes along. It changes no result.
      name === 'ARI refugee exemption'
        ? { renewal: { filedOn: bothRenewals.renewal.filedOn } }
        : undefined,
    ),
);

test('baseline ie and pt / task 174 game saves and ending links', () => {
  const storage = new Map(Object.entries(inputs.game.storage));
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: vi.fn(),
  });
  expect(ieShell.previewGameSave('gep').state).toEqual(
    ieCountry.game.newGame('gep', 4, 'en'),
  );
  expect(ptShell.previewGameSave('worker').state).toEqual(
    ptCountry.game.newGame('worker', 4, 'en'),
  );
  const { ieHref, ptHref } = inputs.game;
  const ieDraft = linkedResultDraft(
    ie,
    ieHref.slice(ieHref.indexOf('#')),
  )!.draft!;
  const ptDraft = linkedResultDraft(
    pt,
    ptHref.slice(ptHref.indexOf('#')),
  )!.draft!;
  expect(ieDraft.completed).toBe(true);
  expect(ptDraft.completed).toBe(true);
  expectBaseline({
    ie: bothLocales((locale) => assessment(ie.run(ieDraft, locale))),
    pt: bothLocales((locale) => assessment(pt.run(ptDraft, locale))),
  });
});
