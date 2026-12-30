import { describe, expect, test } from 'vitest';
import {
  adaptUkResult,
  evaluate,
  evaluateAustraliaFull,
  evaluateGermanyFull,
  evaluateGreece,
  evaluateGreeceFull,
  evaluateIreland,
  evaluateIrelandFull,
  evaluateJapanFull,
  evaluateMalaysiaFull,
  evaluatePortugal,
  evaluatePortugalFull,
  evaluateSpain,
  evaluateSpainFull,
  skilledWorkerFiveYearFields,
} from '../src';
import type {
  AuFullRequest,
  DeFullRequest,
  DeFullRoute,
  EsFullInput,
  GrFullRequest,
  ImmigrationEpisode,
  IncomeYear,
  IrelandFullRequest,
  JpFullRequest,
  MyPassPeriod,
  PersonTimeline,
  PtFullRequest,
} from '../src';
import { horizonEnd } from '../src/pilot';
import { recordedEnd } from '../src/residence';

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

  test('Japan', () => {
    type Pr = NonNullable<JpFullRequest['permanentResidence']>;
    const cards = (
      status: NonNullable<Pr['evidence']>['status'],
      route: Pr['routes'][number] = { route: 'teijusha', statusStart: from },
    ) =>
      evaluateJapanFull({
        ...record,
        stayStart: from,
        permanentResidence: { routes: [route], evidence: { status } },
      }).renewedCards;
    const status = { kind: 'engineer' as const, expiresOn: to };
    expect(cards(status)).toEqual([{ to }]);
    expect(cards({ kind: 'engineer' })).toBeUndefined();
    // Two months more while a renewal is pending (Act art. 20(6)).
    const past = { ...status, expiresOn: '2026-11-30' };
    expect(cards(past)).toEqual([{ to: '2026-11-30' }]);
    expect(cards({ ...past, timelyRenewalPending: false })).toBeUndefined();
    expect(cards({ ...status, expiresOn: '2026-10-23' })).toBeUndefined();
    expect(cards({ ...status, valid: false })).toBeUndefined();
    // Another thing than the date decides these.
    expect(cards({ ...status, kind: 'temporary-visitor' })).toBeUndefined();
    expect(cards({ ...status, kind: 'none', valid: true })).toBeUndefined();
    // No status is asked of a permanent resident or a child born in Japan.
    expect(cards({ ...status, kind: 'permanent' })).toBeUndefined();
    expect(
      cards(status, { route: 'child-birth', bornOn: '2026-12-10' }),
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

  describe('United Kingdom', () => {
    const grant = (
      route: ImmigrationEpisode['route'],
      validTo = to,
      validFrom = from,
    ): ImmigrationEpisode => ({ route, role: 'MAIN', validFrom, validTo });
    const person = (
      episodes: ImmigrationEpisode[],
      patch: Partial<PersonTimeline> = {},
    ): PersonTimeline => ({
      dateOfBirth: '1990-01-01',
      nationality: 'CHN',
      episodes,
      absences: [],
      incomeYears: [],
      benefits: [],
      relationships: [],
      criminalRecord: [],
      immigrationBreaches: [],
      ...patch,
    });

    test('the last permission, and the principal’s', () => {
      const run = (timeline: PersonTimeline, principal?: PersonTimeline) =>
        evaluate({ simulationDate, timeline, principal });
      const cards = (...args: Parameters<typeof run>) =>
        run(...args).renewedCards;
      const bno = person([grant('HONG_KONG_BNO')]);
      expect(cards(bno)).toEqual([{ to }]);
      expect(adaptUkResult(run(bno)).renewedCards).toEqual([{ to }]);
      expect(
        cards(person([grant('HONG_KONG_BNO', '2026-12-23')])),
      ).toBeUndefined();
      // A later grant ends the one before it, whatever date that one shows.
      expect(
        cards(
          person([
            grant('SKILLED_WORKER', '2029-12-31'),
            grant('HONG_KONG_BNO', to, '2026-06-01'),
          ]),
        ),
      ).toEqual([{ to }]);
      // No settlement period counts these, so no date takes them as renewed.
      for (const route of [
        'VISIT',
        'SEASONAL_WORKER',
        'UKRAINE_SCHEME',
      ] as const)
        expect(cards(person([grant(route)])), route).toBeUndefined();

      const partner = person(
        [
          {
            ...grant('HONG_KONG_BNO'),
            role: 'DEPENDANT',
            dependantOf: 'PARTNER',
          },
        ],
        { relationships: [{ type: 'PARTNER', otherPartyStatus: 'OTHER' }] },
      );
      const principal = person([grant('HONG_KONG_BNO', '2028-03-31')]);
      expect(cards(partner, principal)).toEqual([{ to }, { to: '2028-03-31' }]);
      // Settled, the principal needs none.
      expect(
        cards(partner, {
          ...principal,
          settled: { date: '2026-06-01', route: 'HONG_KONG_BNO' },
        }),
      ).toEqual([{ to }]);
    });

    test('a permission taken as renewed keeps the end entered', () => {
      // A care worker abroad when it ran out: none applied for before the
      // cut-off is left in the five years from the return (SW 21.2(a)).
      const carer = (patch: Partial<ImmigrationEpisode>) =>
        evaluate({
          simulationDate: '2034-06-01',
          timeline: person(
            [
              {
                ...grant('SKILLED_WORKER', '2045-06-01', '2022-03-24'),
                socCode: '6136',
                salary: 38519,
                ...patch,
              },
            ],
            {
              absences: [{ from: '2026-12-17', to: '2028-01-30' }],
              english: { cefrLevel: 'B2' },
              lifeInTheUk: { passed: true },
            },
          ),
        }).byRuleSet['current-law-2026-11'];
      expect(carer({ recordedTo: '2027-09-20' })).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 10,
        earliestDate: '2038-01-02',
      });
      expect(carer({})?.outcome).toBe('INSUFFICIENT_INFORMATION');
      // Ended by a later grant before that, it did not last until then.
      expect(
        recordedEnd({
          ...grant('SKILLED_WORKER', '2026-11-30'),
          recordedTo: '2027-09-20',
        }),
      ).toBe('2026-11-30');
    });

    describe('Skilled Worker', () => {
      const passed: Partial<PersonTimeline> = {
        english: { cefrLevel: 'B2' },
        lifeInTheUk: { passed: true },
      };
      const worker = (validFrom: string, validTo: string) => ({
        ...grant('SKILLED_WORKER', validTo, validFrom),
        socCode: '2134',
        salary: 60000,
      });
      const law = (
        simulationDate: string,
        timeline: PersonTimeline,
        principal?: PersonTimeline,
      ) => {
        const { outcome, pathwayYears, earliestDate, rules } = evaluate({
          simulationDate,
          timeline,
          principal,
        }).byRuleSet['current-law-2026-11']!;
        const rule = (id: string) => rules.find((r) => r.id === id);
        return { result: [outcome, pathwayYears, earliestDate], rule };
      };

      test('the last day to apply after five years is that of the permission itself (SW 19.2(e)(ii))', () => {
        const on = (date: string, ...episodes: ImmigrationEpisode[]) => {
          const { result, rule } = law(
            date,
            person(episodes, {
              ...passed,
              skilledWorkerFiveYear: { date, refused: false },
            }),
          );
          return { result, window: rule('CL-SW-ONE-OFF') };
        };
        const first = worker('2023-08-01', '2028-07-31');
        const extended = {
          ...first,
          validTo: '2039-08-30',
          recordedTo: '2028-07-31',
        };
        expect(on('2028-08-29', extended).result).toEqual([
          'LIKELY_ELIGIBLE',
          5,
          '2028-08-29',
        ]);
        const late = on('2028-08-30', extended);
        expect(late.result).toEqual(['LIKELY_NOT_ELIGIBLE', 10, '2033-07-04']);
        expect(late.window?.explanation).toContain('2028-08-29 当日或之前');
        // As with the renewal entered as a permission of its own.
        expect(late).toEqual(
          on('2028-08-30', first, worker('2028-08-01', '2039-08-30')),
        );
      });

      test('a permission ending before 2027-01-27 was held then as renewed, if that was granted by then', () => {
        const entered = worker('2023-08-01', '2026-12-31');
        const on = (date: string, episode: ImmigrationEpisode = entered) => {
          const { result, rule } = law(
            date,
            person([episode], {
              ...passed,
              skilledWorkerFiveYear: { date, refused: false },
            }),
          );
          return { result, window: rule('CL-SW-ONE-OFF')! };
        };
        const renewed = (date: string) =>
          on(date, {
            ...entered,
            validTo: '2052-01-01',
            recordedTo: '2026-12-31',
          });
        const both =
          '续期不晚于那天获批的，须在新许可到期当日或之前申请（SW 19.2(e)(ii)(2)–(3)）；那天以后才获批的，须在满期后 28 天内、即 2028-08-29 当日或之前申请';
        const assumed = '这里按那时已经获批、新许可到申请日还没有到期算';
        // The projected date and the same day in a comparison.
        const now = on(simulationDate);
        expect(now.result.slice(1)).toEqual([5, '2028-07-04']);
        const there = renewed('2028-07-04');
        expect(there.result[0]).toBe('LIKELY_ELIGIBLE');
        for (const { window } of [now, there]) {
          expect(window.status).toBe('PASS');
          expect(window.explanation).toContain(both);
          expect(window.explanation).not.toContain(assumed);
        }
        // Later, it takes a renewal granted by then and still valid.
        const later = renewed('2028-08-30');
        expect(later.result).toEqual(['LIKELY_ELIGIBLE', 5, '2028-08-30']);
        expect(later.window.explanation).toContain(assumed);
        // Permission granted by then has ended by 2032-05-11 (SW 18.1).
        expect(renewed('2032-05-11').result[1]).toBe(5);
        const past = renewed('2032-05-12');
        expect(past.result).toEqual(['LIKELY_NOT_ELIGIBLE', 10, '2033-07-04']);
        expect(past.window.explanation).toContain('最晚到 2032-05-11 到期');
        expect(past.window.explanation).not.toContain('2052');
        expect(past.window.sources).toContainEqual({
          srcId: 'SRC-004',
          locator: 'SW 18.1',
        });
        // One that starts after that day was not held on it.
        const gap = law(
          '2028-08-30',
          person([entered, worker('2027-02-15', '2032-12-31')], {
            ...passed,
            skilledWorkerFiveYear: { date: '2028-08-30', refused: false },
          }),
        ).rule('CL-SW-ONE-OFF')!;
        expect(gap.explanation).toContain(
          '5 年合格期于 2032-02-15 满期，须在满期后 28 天内',
        );
      });

      test('a projected filing does not rest on that renewal, as the route given', () => {
        const entered = worker('2022-03-15', '2027-01-20');
        const answers = {
          ...passed,
          absences: [{ from: '2027-02-10', to: '2027-04-20' }],
        };
        const now = law(simulationDate, person([entered], answers));
        expect(now.result).toEqual(['LIKELY_NOT_ELIGIBLE', 10, '2032-02-16']);
        const window = now.rule('CL-SW-ONE-OFF')!;
        expect(window.status).toBe('FAIL');
        // Both cases are still told, and which one counts here.
        expect(window.explanation).toContain(
          '续期不晚于那天获批的，须在新许可到期当日或之前申请（SW 19.2(e)(ii)(2)–(3)）；那天以后才获批的，须在满期后 28 天内、即 2027-04-12 当日或之前申请（SW 19.2(e)(ii)(1)）。推算以后的申请日时按后一种算，不倚仗前一种；预计申请日 2027-04-20 已过期限。',
        );
        expect(window.sources).not.toContainEqual({
          srcId: 'SRC-004',
          locator: 'SW 18.1',
        });
        // On that day itself nothing is projected.
        const renewed = person(
          [{ ...entered, validTo: '2047-04-20', recordedTo: '2027-01-20' }],
          answers,
        );
        const date = '2027-04-20';
        const there = law(date, {
          ...renewed,
          skilledWorkerFiveYear: { date, refused: false },
        });
        expect(there.result).toEqual(['LIKELY_ELIGIBLE', 5, date]);
        expect(there.rule('CL-SW-ONE-OFF')).toMatchObject({
          status: 'PASS',
          explanation: expect.stringContaining('这里按那时已经获批'),
        });
        // A refusal is asked about where it can change the result: on that
        // day, not in a projection past the deadline.
        const asked = (on: string) =>
          skilledWorkerFiveYearFields(renewed, on)?.refused ?? false;
        expect([asked(date), asked('2027-03-01')]).toEqual([true, false]);
      });

      test('the transitional arrangement goes by it in both columns, and says why without absences', () => {
        const carer = (
          absences: PersonTimeline['absences'] = [],
          date = '2034-06-01',
        ) => {
          const { byRuleSet } = evaluate({
            simulationDate: date,
            timeline: person(
              [
                {
                  ...worker('2023-03-24', '2045-06-01'),
                  recordedTo: '2027-09-20',
                  socCode: '6136',
                  salary: 38519,
                },
              ],
              { ...passed, absences },
            ),
          });
          return Object.values(byRuleSet)
            .flatMap(({ rules }) => rules)
            .filter(({ id }) =>
              ['CL-SW-FIVE-YEAR', 'ES-TRANSITIONAL-CARE-WORKER'].includes(id),
            );
        };
        const texts = (rules: ReturnType<typeof carer>) =>
          rules.map(({ explanation }) => explanation);
        const here = carer();
        expect(here.map(({ status }) => status)).toEqual(['FAIL', 'FAIL']);
        for (const text of texts(here)) {
          expect(text).toContain('从 2029-06-01 起');
          expect(text).toContain('2027-09-20 已经到期');
          expect(text).not.toContain('离境');
        }
        // Abroad when it ran out, the period does restart on the return, also
        // on the day it completes.
        for (const date of ['2034-06-01', '2035-01-31'])
          expect(
            texts(carer([{ from: '2027-06-01', to: '2030-01-30' }], date)).at(
              -1,
            ),
            date,
          ).toContain('离境使连续居留中断，5 年合格期要从 2030-01-31 重新起算');
        expect(
          texts(carer([{ from: '2027-06-01', to: '2030-01-30' }]))[0],
        ).toContain('离境超过上限，合格期要从 2030-01-30 重新起算');
      });

      test('a partner’s date can take the principal as settled first', () => {
        const spouse = {
          relationships: [
            { type: 'PARTNER', otherPartyStatus: 'OTHER' } as const,
          ],
        };
        const partner = (validTo: string, validFrom = '2025-02-01') =>
          person(
            [
              {
                ...grant('SKILLED_WORKER', validTo, validFrom),
                role: 'DEPENDANT',
                dependantOf: 'PARTNER',
              },
            ],
            { ...passed, ...spouse },
          );
        const principal = person([worker('2023-08-01', '2028-07-31')], {
          ...passed,
          ...spouse,
        });
        const now = evaluate({
          simulationDate,
          timeline: partner('2028-07-31'),
          principal,
        });
        expect(now.principalSettles).toBe('2028-07-04');
        expect(adaptUkResult(now).principalSettles).toBe('2028-07-04');
        expect(now.byRuleSet['current-law-2026-11']!.earliestDate).toBe(
          '2030-01-04',
        );
        // A date does not rest on a renewal granted by 2027-01-27 either.
        expect(
          evaluate({
            simulationDate,
            timeline: partner('2028-07-31'),
            principal: {
              ...principal,
              episodes: [worker('2023-08-01', '2026-12-31')],
            },
          }).principalSettles,
        ).toBe('2028-07-04');
        // Together with the principal, there is nothing to take first.
        expect(
          evaluate({
            simulationDate,
            timeline: partner('2028-07-31', '2023-08-01'),
            principal,
          }).principalSettles,
        ).toBeUndefined();

        // Nor where ten years of long residence come first.
        const resident = partner('2028-07-31');
        expect(
          evaluate({
            simulationDate,
            timeline: {
              ...resident,
              episodes: [
                grant('STUDENT', '2025-01-31', '2019-04-16'),
                ...resident.episodes,
              ],
            },
            principal,
          }).principalSettles,
        ).toBeUndefined();

        const date = '2030-01-04';
        const later = {
          ...principal,
          episodes: [
            {
              ...worker('2023-08-01', '2041-01-04'),
              recordedTo: '2028-07-31',
            },
          ],
        };
        const settled = {
          ...later,
          takenAsSettledOn: '2028-08-01',
          skilledWorkerFiveYear: { date, refused: false },
        };
        const own = partner('2041-01-04');
        expect(law(date, own, later).result).toEqual([
          'LIKELY_NOT_ELIGIBLE',
          5,
          '2033-07-04',
        ]);
        const met = law(date, own, settled);
        expect(met.result).toEqual(['LIKELY_ELIGIBLE', 5, date]);
        expect(met.rule('CL-SW-PARTNER-5Y')?.explanation).toContain(
          '按主申请人已于 2028-08-01 先定居计算',
        );
        // Only the time is taken: the rest is asked of the principal that day.
        const open = law(date, own, {
          ...settled,
          english: { cefrLevel: 'B1' },
          skilledWorkerFiveYear: undefined,
        });
        expect(open.result[0]).toBe('INSUFFICIENT_INFORMATION');
        // Before it, the date stays, as on the result page.
        expect(
          law('2029-06-01', own, { ...settled, english: { cefrLevel: 'B1' } })
            .result,
        ).toEqual(['LIKELY_NOT_ELIGIBLE', 5, date]);
        expect(open.rule('CL-SW-PARTNER-5Y')).toMatchObject({
          status: 'UNKNOWN',
          explanation: expect.stringMatching(
            /前提是主申请人的「Skilled Worker 5 年定居的一次性申请机会（HC 791）」「定居英语要求」得到满足或确认。$/,
          ),
        });
        const summary = (by: PersonTimeline, on = own) =>
          evaluate({ simulationDate: date, timeline: on, principal: by })
            .byRuleSet['current-law-2026-11']!.summary;
        expect(summary(settled)).toContain(
          '假设主申请人已于 2028-08-01 先定居',
        );
        expect(summary(later)).toBeUndefined();
        // It changes the current rules only.
        const reform = (by: PersonTimeline) =>
          evaluate({ simulationDate: date, timeline: own, principal: by })
            .byRuleSet['earned-settlement-2026-11'];
        expect(reform(settled)).toEqual(reform(later));
        // Not where this person was not yet the partner on that day.
        const newer = partner('2041-01-04', '2028-09-01');
        const rule = (by: PersonTimeline) =>
          law(date, newer, by).rule('CL-SW-PARTNER-5Y');
        expect(rule(settled)).toEqual(rule(later));

        // The questions are for the application on that day, and so are the
        // answers read: a refusal, or no basis left, rules it out.
        const asked = (by: PersonTimeline) =>
          skilledWorkerFiveYearFields(by, date);
        expect(asked(settled)).toMatchObject({
          date: '2028-08-01',
          refused: true,
        });
        expect(asked(later)?.refused).toBeFalsy();
        // Before it, they are for the date itself.
        expect(skilledWorkerFiveYearFields(settled, '2028-07-31')?.date).toBe(
          '2028-07-31',
        );
        // With the box on the renewal unticked, the permission has run out.
        expect(
          asked({ ...settled, episodes: principal.episodes })?.refused,
        ).toBe(true);
        // On that day none can have been refused yet.
        expect(
          asked({
            ...settled,
            episodes: [worker('2021-08-01', '2041-01-04')],
            takenAsSettledOn: '2026-12-24',
          }),
        ).toBeUndefined();
        const notFirst = ['LIKELY_NOT_ELIGIBLE', 5, '2033-07-04'];
        expect(
          law(date, own, {
            ...settled,
            skilledWorkerFiveYear: { date, refused: true },
          }).result,
        ).toEqual(notFirst);
        const carer = (careEarnings?: boolean) =>
          law(date, own, {
            ...settled,
            episodes: [
              { ...settled.episodes[0], socCode: '6135', salary: 40000 },
            ],
            skilledWorkerFiveYear: {
              date,
              refused: false,
              filings: [{ date: '2028-08-01', careEarnings }],
            },
          }).result;
        expect(carer(true)).toEqual(['LIKELY_ELIGIBLE', 5, date]);
        expect(carer(false)).toEqual(notFirst);
        expect(carer()[0]).toBe('INSUFFICIENT_INFORMATION');
        // Or they move it to a new job two weeks later, in time as well.
        const mover = law(date, own, {
          ...settled,
          episodes: [
            {
              ...worker('2023-08-01', '2028-12-31'),
              socCode: '6135',
              salary: 40000,
            },
            worker('2028-08-15', '2041-01-04'),
          ],
          skilledWorkerFiveYear: {
            date,
            refused: false,
            filings: [{ date: '2028-08-01', careEarnings: false }],
          },
        });
        expect(mover.result).toEqual(['LIKELY_ELIGIBLE', 5, date]);
        expect(mover.rule('CL-SW-PARTNER-5Y')?.explanation).toContain(
          '按主申请人已于 2028-08-15 先定居计算',
        );

        // The reform column reads the answer on the same permissions too.
        const transitional = (appliedBefore?: boolean) =>
          evaluate({
            simulationDate: '2031-06-01',
            timeline: {
              ...settled,
              episodes: [
                {
                  ...worker('2025-06-01', '2041-01-04'),
                  recordedTo: '2030-05-31',
                  socCode: '6135',
                },
              ],
              takenAsSettledOn: '2030-06-01',
              skilledWorkerFiveYear: { date: '2030-06-01', appliedBefore },
            },
          }).byRuleSet['earned-settlement-2026-11']!.rules.find(
            ({ id }) => id === 'ES-TRANSITIONAL-CARE-WORKER',
          )!.status;
        expect([true, false, undefined].map(transitional)).toEqual([
          'PASS',
          'FAIL',
          'UNKNOWN',
        ]);
      });

      test('on a day with no permission, that is what the current rules say', () => {
        const scope = (date: string) =>
          law(date, person([worker('2023-08-01', '2028-07-31')], passed)).rule(
            'CL-SCOPE',
          );
        expect(scope('2028-08-30')).toMatchObject({
          status: 'UNKNOWN',
          explanation: expect.stringContaining(
            '2028-08-30 那天没有有效的许可，之前的最后一段到 2028-07-31 到期',
          ),
        });
        // Before the first one, the permission to come is what is assessed.
        expect(scope('2023-07-01')).toMatchObject({
          status: 'PASS',
          explanation: '2023-07-01 还没有取得许可，按你登记的以后的许可推算。',
        });
      });
    });
  });

  test('United Kingdom: a tax year taken as another counts in every rule on earnings', () => {
    const date = '2029-02-01';
    const [last, blank] = [
      { taxYear: '2025-26', earnings: 14000, partnerEarnings: 5000 },
      ['2026-27', '2027-28'],
    ];
    const run = (
      episode: Partial<ImmigrationEpisode>,
      incomeYears: IncomeYear[],
    ) => {
      const { byRuleSet } = evaluate({
        simulationDate: date,
        timeline: {
          dateOfBirth: '1990-01-01',
          nationality: 'CHN',
          episodes: [
            {
              route: 'FAMILY_PARTNER_OR_PARENT',
              role: 'MAIN',
              validFrom: '2024-02-01',
              validTo: '2030-01-31',
              ...episode,
            },
          ],
          absences: [],
          incomeYears,
          cashSavings: 0,
          benefits: [],
          relationships: [
            { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
          ],
          criminalRecord: [],
          immigrationBreaches: [],
        },
      });
      return Object.values(byRuleSet).flatMap(({ rules }) => rules);
    };
    const status = (id: string, ...args: Parameters<typeof run>) =>
      run(...args).find((rule) => rule.id === id)?.status;
    const rows = (patch: Partial<IncomeYear>) => [
      last,
      ...blank.map((taxYear) => ({ taxYear, ...patch })),
    ];
    const family = { familyPermission: 'PARTNER_FIVE_YEAR' } as const;
    const refugee = {
      route: 'PROTECTION_WORK_AND_STUDY',
      validFrom: '2025-04-06',
      sustainedActivity: 'WORK',
    } as const;
    for (const [id, episode] of [
      ['CL-FAMILY-FINANCIAL', family],
      ['ES-PROTECTION-CONTRIBUTION', refugee],
    ] as const) {
      expect(status(id, episode, rows({})), id).toBe('UNKNOWN');
      expect(status(id, episode, rows({ assumed: last })), id).toBe('PASS');
    }
    // Seven years, all but the last two entered.
    const years = ['2021-22', '2022-23', '2023-24', '2024-25'].map(
      (taxYear) => ({ ...last, taxYear }),
    );
    const earned = (patch: Partial<IncomeYear>) =>
      run(family, [...years, ...rows(patch)]).find(
        ({ id }) => id === 'ES-EARNINGS-10Y',
      )!.explanation;
    expect(earned({})).toContain('2 年未填写收入');
    expect(earned({ assumed: last })).not.toContain('未填写');
    // An amount entered comes before it, and the other one still counts: £18,600
    // are needed in all.
    const household = (patch: Partial<IncomeYear>) =>
      status('CL-FAMILY-FINANCIAL', family, rows({ ...patch, assumed: last }));
    expect(household({ earnings: 13600 })).toBe('PASS');
    expect(household({ earnings: 13599 })).toBe('FAIL');
    expect(household({ partnerEarnings: 4599 })).toBe('FAIL');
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
