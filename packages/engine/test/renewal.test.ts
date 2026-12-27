import { describe, expect, test } from 'vitest';
import {
  evaluateAustraliaFull,
  evaluateGermanyFull,
  evaluateGreece,
  evaluateGreeceFull,
  evaluateIreland,
  evaluateIrelandFull,
  evaluateMalaysiaFull,
  evaluatePortugal,
  evaluatePortugalFull,
  evaluateSpain,
  evaluateSpainFull,
} from '../src';
import type {
  AuFullRequest,
  DeFullRequest,
  DeFullRoute,
  EsFullInput,
  GrFullRequest,
  IrelandFullRequest,
  MyPassPeriod,
  PtFullRequest,
} from '../src';
import { horizonEnd } from '../src/pilot';

// Task 273: what the shared renewal and search helpers must survive.
const simulationDate = '2026-12-24';
const from = '2024-01-10';

test('an end no projection reaches is not renewed after', () => {
  const dates = (to?: string) =>
    [
      evaluatePortugal({
        simulationDate,
        route: 'other',
        trips: [],
        permits: [{ kind: 'temporary', from, to }],
      }),
      evaluateSpain({
        simulationDate,
        route: 'general',
        trips: [],
        permits: [{ from, to }],
      }),
      evaluateGreece({
        simulationDate,
        route: 'general',
        trips: [],
        permits: [{ kind: 'regular', from, to }],
      }),
      evaluateIreland({
        simulationDate,
        trips: [],
        stamp4Route: 'wcatt',
        permissions: [{ kind: 'stamp4', from, to }],
      }),
    ].map(({ pathways }) => pathways.map((p) => [p.status, p.earliestDate]));
  for (const to of ['9999-12-31', '9999-12-30', '2126-01-01'])
    expect(dates(to), to).toEqual(dates());
});

test('a first card years past the search, such as a mistyped one, does not lengthen it', () => {
  expect(horizonEnd(simulationDate, '2027-06-01')).toBe('2037-06-15');
  expect(horizonEnd(simulationDate, '3026-06-01')).toBe(
    horizonEnd(simulationDate),
  );
});

describe('a card already replaced is not renewed once the newer one has ended', () => {
  const old = { from: '2024-03-01', to: '2028-02-29' };
  const newer = { from: '2025-03-01', to: '2026-10-31' };
  const record = { simulationDate, trips: [] };

  test.each([
    [
      'Portugal',
      evaluatePortugal({
        ...record,
        route: 'other',
        permits: [
          { kind: 'temporary', ...old },
          { kind: 'golden-visa', ...newer },
        ],
      }).pathways[1],
    ],
    [
      'Spain',
      evaluateSpain({ ...record, route: 'general', permits: [old, newer] })
        .pathways[0],
    ],
    [
      'Greece',
      evaluateGreece({
        ...record,
        route: 'general',
        permits: [
          { kind: 'regular', ...old },
          { kind: 'investor', ...newer },
        ],
      }).pathways[0],
    ],
    [
      'Ireland',
      evaluateIreland({
        ...record,
        stamp4Route: 'none',
        permissions: [
          { kind: 'stamp4', ...old },
          { kind: 'stamp1', ...newer },
        ],
      }).pathways[0],
    ],
  ])('%s', (_, path) => {
    expect(path).toMatchObject({ status: 'NOT_MET', earliestDate: undefined });
    expect(path.assumptions.join()).not.toContain('卡面到期日');
  });

  test('Malaysia', () => {
    const passes = (to: string) =>
      evaluateMalaysiaFull({
        ...record,
        pathways: ['my.cit.naturalisation'],
        dateOfBirth: '1980-01-01',
        citizenship: { permanentResidentSince: null },
        passes: [
          { kind: 'employment', from: '2020-06-01', to: '2028-05-31' },
          { kind: 'dependant', from: newer.from, to },
        ],
      }).columns[0].pathways[0].timeStatus;
    expect(passes(newer.to)).toBe('NOT_MET');
    // Still running, it is the one renewed.
    expect(passes('2027-02-28')).toBe('UNKNOWN');
  });
});

// Task 283: the result names each card its dates take as renewed on time, for
// a comparison on a later date to do the same.
describe('renewedCards', () => {
  const to = '2028-01-31';
  const card = { from, to };
  const ended = { from, to: '2026-12-23' };
  const record = { simulationDate, trips: [] };

  test('Portugal', () => {
    const cards = (
      permits: PtFullRequest['permits'],
      patch: Partial<PtFullRequest> = {},
    ) =>
      evaluatePortugalFull({ ...record, route: 'other', permits, ...patch })
        .renewedCards;
    expect(cards([{ kind: 'temporary', ...card }])).toEqual([{ to }]);
    // No end date, one that has passed, and a visa, which is not renewed.
    expect(cards([{ kind: 'temporary', from }])).toBeUndefined();
    expect(cards([{ kind: 'temporary', ...ended }])).toBeUndefined();
    expect(cards([{ kind: 'visa', ...card }])).toBeUndefined();

    const golden = [
      { kind: 'golden-visa' as const, from: '2023-01-10', to: '2025-01-09' },
      { kind: 'golden-visa' as const, from: '2025-01-10', to: '2027-01-09' },
    ];
    expect(cards(golden)).toEqual([{ to: '2027-01-09' }]);
    // Renewal out of reach: the days are past making up, or the investment is
    // given up.
    expect(
      cards(golden, {
        trips: [{ departed: '2024-01-12', returned: '2026-02-01' }],
      }),
    ).toBeUndefined();
    expect(
      cards(golden, { investment: { maintenance: 'ended' } }),
    ).toBeUndefined();
    // A trip to come leaves 2028-01-10 to 2030-01-09 short of its days: it is
    // taken as renewed to the end of the card held when that period is over.
    expect(
      cards(golden, {
        trips: [{ departed: '2028-01-12', returned: '2030-02-01' }],
      }),
    ).toEqual([{ to: '2027-01-09', until: '2031-01-09' }]);
  });

  test('Spain: the permits and the EU history', () => {
    const cards = (patch: Partial<EsFullInput>) =>
      evaluateSpainFull({ ...record, targets: ['N', 'L', 'E'], ...patch })
        .renewedCards;
    const history = (
      end: string,
      kind: 'residence' | 'study' = 'residence',
    ) => ({
      residence: {
        periods: [{ from, to: end, territory: 'spain' as const, kind }],
      },
    });
    expect(cards({ permits: [card] })).toEqual([{ to }]);
    expect(cards({ permits: [card], ...history(to) })).toEqual([{ to }]);
    expect(cards({ permits: [card], ...history('2028-03-31') })).toEqual([
      { to },
      { to: '2028-03-31' },
    ]);
    // Each target counts on its own record.
    expect(
      cards({ targets: ['E'], permits: [card], ...history('2028-03-31') }),
    ).toEqual([{ to: '2028-03-31' }]);
    expect(
      cards({
        permits: [{ ...card, study: true }],
        ...history(to, 'study'),
      }),
    ).toBeUndefined();
  });

  test('Greece: the permits and the Greek Blue Card', () => {
    const cards = (patch: Partial<GrFullRequest>) =>
      evaluateGreeceFull({ ...record, ...patch }).renewedCards;
    expect(cards({ permits: [{ kind: 'regular', ...card }] })).toEqual([
      { to },
    ]);
    expect(
      cards({
        permits: [{ kind: 'regular', ...card }],
        blueCardMobility: {
          greekBlueCardFrom: from,
          greekBlueCardThrough: '2028-03-31',
        },
      }),
    ).toEqual([{ to }, { to: '2028-03-31' }]);
    expect(
      cards({ permits: [{ kind: 'temporary', ...card }] }),
    ).toBeUndefined();
    const investor = (retainsInvestment: boolean) =>
      cards({
        pathways: ['GR-LONG-TERM', 'GR-GOLDEN-VISA'],
        permits: [{ kind: 'investor', ...card }],
        goldenVisa: { stage: 'renewal', retainsInvestment },
      });
    expect(investor(true)).toEqual([{ to }]);
    expect(investor(false)).toBeUndefined();

    // The end of a permit still running can be left blank there and entered
    // as that of the card being renewed.
    const renewal = (patch: Partial<GrFullRequest>) =>
      cards({
        pathways: ['GR-WORK'],
        permits: [{ kind: 'regular', from }],
        currentCardExpiresOn: to,
        work: { permit: 'E1', stage: 'renewal' },
        ...patch,
      });
    expect(renewal({})).toEqual([{ to }]);
    expect(
      renewal({
        pathways: ['GR-TEN-YEAR'],
        currentCardExpiresOn: undefined,
        tenYear: { stage: 'renewal', cardExpiresOn: to },
      }),
    ).toEqual([{ to }]);
    expect(
      renewal({
        pathways: ['GR-GOLDEN-VISA'],
        permits: [{ kind: 'investor', from }],
        work: undefined,
        goldenVisa: { stage: 'renewal' },
      }),
    ).toEqual([{ to }]);
    expect(renewal({ currentCardExpiresOn: ended.to })).toBeUndefined();
    // Not when nothing assessed renews it, or the permits decide it.
    expect(renewal({ work: { stage: 'initial' } })).toBeUndefined();
    expect(
      renewal({
        pathways: ['GR-GOLDEN-VISA'],
        permits: [{ kind: 'investor', ...card }],
        work: undefined,
        goldenVisa: { stage: 'renewal', retainsInvestment: false },
      }),
    ).toBeUndefined();
  });

  test('Germany', () => {
    const cards = (patch: Partial<DeFullRequest>) =>
      evaluateGermanyFull({
        ...record,
        firstEntry: from,
        routes: ['R01'],
        ...patch,
      }).renewedCards;
    expect(cards({ permits: [{ kind: 'skilled', ...card }] })).toEqual([
      { to },
    ]);
    // The date can also be the one in the document's review.
    expect(
      cards({
        permits: [{ kind: 'skilled', from }],
        mobility: { titles: [{ kind: 'skilled', from, validTo: to }] },
      }),
    ).toEqual([{ to }]);
    expect(
      cards({ permits: [{ kind: 'opportunity-card', ...card }] }),
    ).toBeUndefined();
    // Away on that day, the permit has lapsed (§ 51 Abs. 1 Nr. 1 AufenthG).
    expect(
      cards({
        permits: [{ kind: 'skilled', ...card }],
        trips: [{ departed: '2028-01-15', returned: '2028-02-15' }],
      }),
    ).toBeUndefined();

    // The routes without a timeline rely on the permit too. They leave the
    // first arrival optional, and trips can be left unanswered.
    const untimed = (
      route: DeFullRoute,
      trips?: DeFullRequest['trips'],
    ): ReturnType<typeof cards> =>
      cards({
        routes: [route],
        firstEntry: undefined,
        permits: [{ kind: 'skilled', ...card }],
        trips,
      });
    for (const route of [
      'R09',
      'R10',
      'R11',
      'R12',
      'R14',
      'R16',
      'R17',
    ] as const) {
      expect(untimed(route), route).toEqual([{ to }]);
      expect(untimed(route, []), route).toEqual([{ to }]);
    }
    // More than 6 months away has ended it (§ 51 Abs. 1 Nr. 7 AufenthG).
    expect(
      untimed('R12', [{ departed: '2025-01-10', returned: '2025-12-01' }]),
    ).toBeUndefined();
    // No condition on the permit held.
    for (const route of ['R13', 'R18'] as const)
      expect(untimed(route, []), route).toBeUndefined();
  });

  test('Ireland: the permissions and the LTR registration', () => {
    const cards = (patch: Partial<IrelandFullRequest>) =>
      evaluateIrelandFull({ ...record, permissions: [], ...patch })
        .renewedCards;
    // EU and WA residence have the date on the card in an answer of their own.
    const held = (
      document: NonNullable<IrelandFullRequest['eu']>['document'],
      nonEuFamily = true,
    ) => ({ role: 'family', nonEuFamily, document }) as const;
    const document = { currentCardExpiresOn: to };
    for (const patch of [
      { pathways: ['IE-EU-PERMANENT'], eu: held(document) },
      { pathways: ['IE-WA-PERMANENT'], wa: held(document) },
    ] satisfies Partial<IrelandFullRequest>[])
      expect(cards(patch)).toEqual([{ to }]);
    for (const eu of [
      held({ currentCardExpiresOn: ended.to }),
      held({ ...document, filedOn: '2026-12-01' }),
      held(document, false),
    ])
      expect(cards({ pathways: ['IE-EU-PERMANENT'], eu })).toBeUndefined();
    expect(
      cards({ pathways: ['IE-NATURALISATION'], eu: held(document) }),
    ).toBeUndefined();
    const registered = (basis: 'gep' | 'ict') => ({
      ltr: { registeredPeriods: [{ from, to: '2028-03-31', basis }] },
    });
    expect(cards({ permissions: [{ kind: 'stamp4', ...card }] })).toEqual([
      { to },
    ]);
    expect(
      cards({
        permissions: [{ kind: 'stamp4', ...card }],
        ...registered('gep'),
      }),
    ).toEqual([{ to }, { to: '2028-03-31' }]);
    expect(
      cards({
        permissions: [{ kind: 'student', ...card }],
        ...registered('ict'),
      }),
    ).toBeUndefined();
  });

  test('Malaysia', () => {
    const cards = (...passes: MyPassPeriod[]) =>
      evaluateMalaysiaFull({ ...record, passes }).renewedCards;
    expect(cards({ kind: 'employment', ...card })).toEqual([{ to }]);
    expect(cards({ kind: 'employment', ...ended })).toBeUndefined();
    // A UNHCR card is no pass.
    expect(cards({ kind: 'unhcr', ...card })).toBeUndefined();
  });

  test('Australia', () => {
    const cards = (...visas: NonNullable<AuFullRequest['visas']>) =>
      evaluateAustraliaFull({ ...record, visas }).renewedCards;
    expect(cards({ subclass: '482', ...card })).toEqual([{ to }]);
    // A permanent visa stays in effect after its travel facility.
    expect(cards({ subclass: '189', ...card })).toBeUndefined();
    expect(cards({ subclass: '485', ...card })).toBeUndefined();
    expect(
      cards(
        { subclass: '482', ...card },
        { subclass: 'bridging-trt', from: '2028-02-01', to: '2028-12-31' },
      ),
    ).toBeUndefined();
    // The Hong Kong streams and the partner route go by the date entered.
    const visas = [{ subclass: '482' as const, ...card }];
    for (const pathway of ['AU-189-HK', 'AU-191-HK', 'AU-PARTNER'] as const)
      expect(
        evaluateAustraliaFull({ ...record, visas, pathway }).renewedCards,
      ).toBeUndefined();
  });
});
