import { describe, expect, test } from 'vitest';
import { addDays } from '../src/dates';
import { evaluatePortugal } from '../src/portugal';
import {
  PT_PERMIT_KINDS,
  evaluatePortugalFull,
  ptAsksProtectionApplication,
  ptAsksProtectionContinuity,
  ptAsksProtectionGrant,
  ptConditionsOn,
  ptLapsedCard,
  ptPresumedCrimeBar,
  ptRenewedLate,
  ptTitleBeforeGrant,
} from '../src/portugal-entry';
import type {
  PtFullRequest,
  PtNationalityCrime,
  PtPermit,
  PtPermitKind,
  PtTrip,
} from '../src/portugal-entry';

const A = 'PT-NATURALISATION';
const B = 'PT-PERMANENT';
const C = 'PT-EU-LONG-TERM';
const D = 'PT-GOLDEN-VISA';
const E = 'PT-TEMPORARY-RENEWAL';
const G = 'PT-PARTNER-NATIONALITY';

const card = (kind: PtPermitKind, from: string, to?: string): PtPermit => ({
  kind,
  from,
  to,
});
const trip = (departed: string, returned: string): PtTrip => ({
  departed,
  returned,
});

// Nothing but the permits and trips is answered.
const blank: PtFullRequest = {
  simulationDate: '2026-12-26',
  route: 'other',
  permits: [],
  trips: [],
};
const twoCards = [
  card('temporary', '2024-03-01', '2026-02-28'),
  card('temporary', '2026-03-01', '2029-02-28'),
];
const goldenVisa = [
  card('golden-visa', '2023-06-15', '2025-06-14'),
  card('golden-visa', '2025-06-15', '2027-06-14'),
];

const pathway = (id: string, request: Partial<PtFullRequest>) =>
  evaluatePortugalFull({ ...blank, ...request }).columns[0].pathways.find(
    (path) => path.id === id,
  )!;
const check = (id: string, rule: string, request: Partial<PtFullRequest>) =>
  pathway(id, request).checks.find((item) => item.id === rule);
const time = (id: string, request: Partial<PtFullRequest>) => {
  const { timeStatus, timeEarliestDate } = pathway(id, request);
  return [timeStatus, timeEarliestDate];
};
const met = ['MET', undefined];
const none = [undefined, undefined];

describe('the date time alone gives, with nothing else answered', () => {
  test.each<[string, Partial<PtFullRequest>, string, string, string]>([
    [
      'two cards',
      { permits: twoCards },
      '2034-03-02',
      '2029-03-02',
      '2029-03-02',
    ],
    [
      'seven months away',
      { permits: twoCards, trips: [trip('2025-02-01', '2025-09-02')] },
      '2034-03-02',
      '2029-03-02',
      '2030-09-03',
    ],
    [
      'study first',
      {
        permits: [
          card('study', '2022-09-01', '2024-08-31'),
          card('temporary', '2024-09-01', '2026-08-31'),
          card('temporary', '2026-09-01', '2029-08-31'),
        ],
      },
      '2032-09-02',
      '2027-09-02',
      '2028-09-03',
    ],
    [
      'nine months between two cards',
      {
        permits: [
          card('temporary', '2023-03-01', '2025-02-28'),
          card('temporary', '2025-12-01', '2028-11-30'),
        ],
      },
      '2033-12-03',
      '2030-12-02',
      '2030-12-02',
    ],
  ])('%s', (_, request, nationality, permanent, longTerm) => {
    expect(time(A, request)).toEqual(['FUTURE', nationality]);
    expect(time(B, request)).toEqual(['FUTURE', permanent]);
    expect(time(C, request)).toEqual(['FUTURE', longTerm]);
    for (const id of [A, B, C])
      expect(pathway(id, request).earliestDate, id).toBeUndefined();
  });

  test('a golden visa: the renewal period and permanent residence', () => {
    const request = {
      permits: goldenVisa,
      trips: [
        trip('2023-06-25', '2024-08-01'),
        trip('2024-08-16', '2026-07-01'),
        trip('2026-07-16', '2027-05-01'),
      ],
    };
    expect(pathway(D, request).renewalWindow).toEqual({
      from: '2027-03-16',
      to: '2027-05-15',
    });
    expect(time(B, request)).toEqual(['FUTURE', '2028-06-16']);
  });

  test('what the date leaves open is said in the time check', () => {
    const away = {
      permits: twoCards,
      trips: [trip('2025-02-01', '2025-09-02')],
    };
    expect(check(A, 'PT-A02', away)?.explanation).toContain(
      '国籍法没有规定离境怎么算，以登记机关认定为准（PD-144）。',
    );
    expect(
      check(A, 'PT-A02', { ...away, locale: 'en' })?.explanation,
    ).toContain(
      'the nationality law does not say how absences count, so the registry’s finding decides (PD-144).',
    );
    const gap = {
      permits: [
        card('temporary', '2023-03-01', '2025-02-28'),
        card('temporary', '2025-12-01', '2028-11-30'),
      ],
    };
    expect(check(A, 'PT-A02', gap)?.explanation).toContain('2033-03-02');
    expect(check(B, 'PT-B01', gap)?.explanation).toContain('2028-03-02');
    expect(check(C, 'PT-C01', gap)?.explanation).toContain('2028-03-02');
  });

  test('with a trip, years still to come leave nationality open, not failed', () => {
    const trips = [trip('2025-02-01', '2025-09-02')];
    for (const permits of [twoCards, goldenVisa]) {
      expect(pathway(A, { permits, trips }).status).toBe('UNKNOWN');
      expect(check(A, 'PT-A02', { permits, trips })?.status).toBe('NOT_MET');
    }
    const nationality: PtFullRequest['nationality'] = {
      newLanguageAccepted: true,
      cultureAccepted: true,
      civicsAccepted: true,
      declaration: 'completed',
      declarationReadAloud: true,
      crime: { record: 'none' },
      security: 'clear',
      sanctions: 'clear',
      meansSources: ['employment'],
      meansEvidenceAvailable: true,
      means: { incomeBeforeFilingEur: 24000, monthlyStandardEur: 1000 },
    };
    const complete: Partial<PtFullRequest> = {
      simulationDate: '2027-01-04',
      permits: twoCards,
      birthDate: '1990-01-01',
      nationality,
    };
    expect(pathway(A, complete)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2034-03-02',
    });
    expect(pathway(A, { ...complete, trips }).status).toBe('UNKNOWN');
    expect(time(A, { ...complete, trips })).toEqual(['FUTURE', '2034-03-02']);
    expect(
      pathway(A, {
        ...complete,
        trips,
        nationality: { ...nationality, sanctions: 'barred' },
      }).status,
    ).toBe('NOT_MET');
  });

  test('met today only if the months between two cards count: the later date', () => {
    const permits = [
      card('temporary', '2016-11-01', '2019-10-31'),
      card('temporary', '2020-01-01', '2021-12-31'),
      card('temporary', '2022-03-01', '2024-12-31'),
      card('temporary', '2025-01-01', '2027-12-31'),
    ];
    for (const [id, date] of [
      // With the gaps, 3,653 days have to add up (PD-141).
      [A, '2027-03-05'],
      [B, '2027-03-02'],
      [C, '2027-03-02'],
    ]) {
      expect(time(id, { permits }), id).toEqual(['FUTURE', date]);
      expect(pathway(id, { permits }).status, id).toBe('UNKNOWN');
    }
  });

  test('met on the simulation date: no date', () => {
    const request = {
      permits: [card('temporary', '2015-01-01', '2028-12-31')],
    };
    for (const id of [A, B, C]) expect(time(id, request), id).toEqual(met);
    // By the permits alone the years are there; what the trip does to them is
    // for the registry to say (PD-144).
    const away = { ...request, trips: [trip('2024-02-01', '2024-03-01')] };
    expect(time(A, away)).toEqual(['UNKNOWN', undefined]);
    expect(check(A, 'PT-A02', away)?.status).toBe('UNKNOWN');
    expect(pathway(A, away).status).toBe('UNKNOWN');
    for (const id of [B, C]) expect(time(id, away), id).toEqual(met);
  });

  test('never met, or only if the months after a card count: nothing', () => {
    // Too few days between long trips for 5 years with 10 months away at most.
    const trips = Array.from({ length: 12 }, (_, i) =>
      trip(`${2025 + i}-02-01`, `${2025 + i}-07-20`),
    );
    expect(time(C, { permits: twoCards, trips })).toEqual(none);
    const ended = { permits: [card('temporary', '2021-10-01', '2026-09-30')] };
    for (const id of [B, C]) {
      expect(time(id, { permits: [] }), id).toEqual(none);
      expect(pathway(id, ended).status, id).toBe('UNKNOWN');
      expect(time(id, ended), id).toEqual(none);
    }
    expect(time(A, { permits: [] })).toEqual(none);
  });

  test('EU nationals and an application under way: no date', () => {
    for (const route of ['eu', 'eea'] as const)
      for (const id of [A, B, C, D, E])
        expect(
          pathway(id, { route, permits: goldenVisa }),
          `${route} ${id}`,
        ).not.toHaveProperty('timeEarliestDate');
    const pending = { permits: twoCards, pendingApplication: '2026-10-01' };
    const trips = [trip('2025-02-01', '2025-09-02')];
    expect(time(A, pending)).toEqual(none);
    expect(time(A, { ...pending, trips })).toEqual(none);
    // Nor before the day it is to be made on.
    const [later] = evaluatePortugal({
      ...blank,
      permits: twoCards,
      trips,
      pendingApplication: '2027-02-01',
    }).pathways;
    expect(later.possibleDate).toBe('2034-03-02');
    expect(later.sureDate).toBeUndefined();
  });

  test('a minor waits for adulthood as well', () => {
    const permits = [card('temporary', '2016-01-01', '2028-12-31')];
    const birthDate = '2010-05-01';
    expect(time(A, { permits, birthDate })).toEqual(['FUTURE', '2028-05-01']);
    expect(
      time(A, {
        permits,
        birthDate,
        trips: [trip('2024-02-01', '2024-03-01')],
      }),
    ).toEqual(['FUTURE', '2028-05-01']);
    expect(time(A, { permits: twoCards, birthDate })).toEqual([
      'FUTURE',
      '2034-03-02',
    ]);
    // Adulthood does not help where the years are never reached.
    expect(time(A, { permits: [], birthDate })).toEqual(none);
  });

  test('a wait known from the answers alone is a date too', () => {
    // Three years of marriage; once they are over, there is no wait to tell.
    const partner = {
      kind: 'marriage',
      current: true,
      portuguesePartner: true,
      partnerPortugueseSince: '1990-01-01',
      registrationAccepted: true,
    } as const;
    const since = (relationshipFrom: string) =>
      time(G, { partner: { ...partner, relationshipFrom } });
    expect(since('2025-01-01')).toEqual(['FUTURE', '2028-01-02']);
    expect(since('2023-01-01')).toEqual(none);
    // Five years from the application for protection, whatever the cards say.
    const longTerm = {
      basis: 'international-protection',
      qualifyingProtectionGranted: true,
      protectionContinuityVerified: true,
      protectionApplicationDate: '2023-05-01',
    } as const;
    expect(time(C, { permits: twoCards, longTerm })).toEqual([
      'FUTURE',
      '2028-05-02',
    ]);
  });

  test('EU long-term status on an EU Blue Card, from the day after the years', () => {
    const blueCard = {
      issuedByPortugal: true,
      staysVerified: true,
      continuousQualifyingEuFrom: '2023-01-15',
      continuousPortugueseBlueCardFrom: '2023-01-15',
      euAbsences: [],
    };
    const longTerm = { basis: 'blue-card', blueCard } as const;
    expect(time(C, { longTerm })).toEqual(['FUTURE', '2028-01-16']);
  });

  test('time abroad counts alike on a permit and on protection (PD-147)', () => {
    const dates = (...trips: PtTrip[]) => {
      const protection = {
        basis: 'international-protection',
        qualifyingProtectionGranted: true,
        protectionContinuityVerified: true,
        protectionApplicationDate: '2024-03-01',
        // At once: the permits count from the first.
        protectionGrantedOn: '2024-03-01',
      } as const;
      const request = { permits: twoCards, trips };
      return [
        pathway(C, request).timeEarliestDate,
        pathway(C, { ...request, longTerm: protection }).timeEarliestDate,
      ];
    };
    // Six months to the day of return, which is a day in Portugal, are not
    // six months away.
    expect(dates(trip('2025-02-01', '2025-08-01'))).toEqual([
      '2029-03-02',
      '2029-03-02',
    ]);
    // Six months away interrupt either; the years start again (PD-726).
    expect(dates(trip('2025-02-01', '2025-08-02'))).toEqual([
      '2030-08-03',
      '2030-08-03',
    ]);
    // A trip before the residence began is no part of it, nor is the day of
    // applying, on which a trip under way reaches six months.
    for (const outside of [
      trip('2023-06-01', '2024-01-10'),
      trip('2028-09-02', '2029-03-10'),
    ])
      expect(dates(outside), outside.departed).toEqual([
        '2029-03-02',
        '2029-03-02',
      ]);
    // 152 days and 151 are 303, the fewest ten months can have; one more is
    // open.
    const first = trip('2025-02-01', '2025-07-04');
    expect(dates(first, trip('2026-02-01', '2026-07-03'))).toEqual([
      '2029-03-02',
      '2029-03-02',
    ]);
    const [permit, protection] = dates(first, trip('2026-02-01', '2026-07-04'));
    expect(permit).not.toBe('2029-03-02');
    expect(protection).toBe(permit);
  });

  describe('protection: since the application, or on permits as anyone (PD-726)', () => {
    const applied = (
      protectionApplicationDate: string,
      request: Partial<PtFullRequest>,
      longTerm: PtFullRequest['longTerm'] = {},
    ) => {
      const all: PtFullRequest = {
        ...blank,
        ...request,
        longTerm: {
          basis: 'international-protection',
          qualifyingProtectionGranted: true,
          protectionContinuityVerified: true,
          protectionApplicationDate,
          ...longTerm,
        },
      };
      const { status, explanation, pendingDetails } = check(C, 'PT-C01', all)!;
      return {
        time: time(C, all),
        status,
        explanation,
        pendingDetails,
        asks: ptAsksProtectionGrant(all),
      };
    };
    const away = [trip('2021-05-01', '2022-01-10')];
    const asBefore = '须核对最终获保护的申请起点、期间连续性及出境。';

    test('time abroad never brings the date forward', () => {
      // On permits held since the grant, whether or not the continuity was
      // checked.
      for (const protectionContinuityVerified of [undefined, false]) {
        const dates = (...trips: PtTrip[]) =>
          applied(
            '2022-03-01',
            { permits: [card('temporary', '2023-06-01')], trips },
            { protectionContinuityVerified, protectionGrantedOn: '2023-05-20' },
          ).time[1];
        expect(dates()).toBe('2028-06-02');
        expect(dates(trip('2024-02-01', '2024-09-01'))).toBe('2029-09-02');
      }
      // On a permit held from before the application, which needs no date of
      // the grant: earlier than five years from the application.
      const permits = [card('temporary', '2022-01-01')];
      for (const trips of [[], [trip('2027-02-01', '2027-10-01')]])
        expect(applied('2023-03-01', { permits, trips }).time).toEqual([
          'FUTURE',
          '2027-01-02',
        ]);
      expect(applied('2023-03-01', { permits }).explanation).toBe(
        '满足欧盟长期居民时间条件的最早递交日是 2027-01-02。从获得保护的那次申请（2023-03-01）算起，最早 2028-03-02 满 5 年。按居留许可算，递交前 5 年要一直合法居留（Lei 23/2007 art. 126 n.º 1 a、n.º 4）。',
      );
    });

    test('the wait is open whatever was entered for it', () => {
      const since = card('temporary', '2023-06-01', '2028-05-31');
      for (const wait of [
        [],
        [card('temporary', '2019-06-01', '2023-05-31')],
        [card('study', '2019-06-01', '2023-05-31')],
      ]) {
        const request = { permits: [...wait, since], trips: away };
        const asked = applied('2019-03-01', request);
        expect(asked).toMatchObject({ time: none, status: 'UNKNOWN' });
        expect(asked.pendingDetails).toContain('PD-726');
        // The first sentence says what to do.
        expect(asked.explanation).toMatch(
          /^最早可能是 2027-01-11，请补答获得保护的日期。/,
        );
        expect(asked.explanation).toContain(
          '获得保护以前的等候时间算不算，法律没有写（PD-726）；如果算，以后也一直合法居留，最早可能是 2027-01-11。',
        );
        const told = applied('2019-03-01', request, {
          protectionGrantedOn: '2023-06-01',
        });
        expect(told).toMatchObject({
          time: ['FUTURE', '2028-06-02'],
          status: 'NOT_MET',
        });
        expect(told.explanation).toBe(
          '满足欧盟长期居民时间条件的最早递交日是 2028-06-02。从获得保护的那次申请（2019-03-01）算起的居留，被 2021-05-01 至 2022-01-10 的离境打断（单次满 6 个月），不能再从申请日算起。按居留许可算，递交前 5 年要一直合法居留（Lei 23/2007 art. 126 n.º 1 a、n.º 4）。获得保护以后的居留许可从 2023-06-01 起；这以前的等候时间算不算，法律没有写（PD-726），如果算，最早可能是 2027-01-11。',
        );
      }
    });

    test('it lasts until the first permit begun after the grant', () => {
      const protectionGrantedOn = '2023-05-20';
      const dates = (...permits: PtPermit[]) => {
        const { time, explanation } = applied(
          '2019-03-01',
          { permits, trips: away },
          { protectionGrantedOn },
        );
        return [time[1], explanation.includes('最早可能是 2027-01-11')];
      };
      const since = card('temporary', '2024-07-01');
      // Months between the two do not break the wait, nor does a permit begun
      // before the grant and still held on that day end it.
      for (const wait of [
        [],
        [card('temporary', '2019-06-01', '2024-06-30')],
        [card('temporary', '2023-05-19', '2024-06-30')],
        [card('study', '2019-06-01', '2025-06-30')],
      ]) {
        expect(dates(...wait, since)).toEqual(['2029-07-02', true]);
        // Nor without time abroad, where its continuity was not confirmed.
        expect(
          applied(
            '2019-03-01',
            { permits: [...wait, since] },
            { protectionGrantedOn, protectionContinuityVerified: false },
          ),
        ).toMatchObject({ time: ['FUTURE', '2029-07-02'], status: 'UNKNOWN' });
      }
      // The first one of several counts, from the day of the grant on.
      expect(
        dates(card('temporary', '2023-05-20', '2024-06-30'), since),
      ).toEqual(['2028-05-21', true]);
      // With none but those of the wait, whether they end or not, there is no
      // date: taking the last as renewed gives none either.
      for (const to of [undefined, '2024-06-30', '2027-06-30'])
        expect(dates(card('temporary', '2019-06-01', to))).toEqual([
          undefined,
          true,
        ]);
      // One held from before the application counts throughout.
      expect(dates(card('temporary', '2018-03-01'))).toEqual([
        '2027-01-11',
        false,
      ]);
    });

    test('a permit begun in it is open wherever it reaches', () => {
      const result = (permits: PtPermit[], protectionGrantedOn?: string) =>
        applied(
          '2023-03-01',
          { permits },
          { protectionGrantedOn, protectionContinuityVerified: false },
        );
      // One from the day of the application is, one from the day before not.
      expect(result([card('temporary', '2023-03-01')]).time).toEqual(none);
      expect(result([card('temporary', '2023-02-28')]).time).toEqual([
        'FUTURE',
        '2028-02-29',
      ]);
      // Beside a study permit from before the application, which counts at
      // half and is none to apply with.
      const study = card('study', '2019-09-01', '2027-08-31');
      const work = card('temporary', '2023-06-01', '2027-05-31');
      expect(result([study])).toMatchObject({ time: none, status: 'NOT_MET' });
      expect(result([study, work])).toMatchObject({
        time: none,
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          /^模拟日可能已经满足欧盟长期居民的时间条件，请补答获得保护的日期。/,
        ),
      });
      expect(result([study, work], '2023-05-20').time).toEqual(met);
      // Over a gap between those since the grant.
      const since = [
        card('temporary', '2025-08-01', '2026-07-31'),
        card('temporary', '2027-09-01'),
      ];
      const long = card('temporary', '2024-01-01', '2028-12-31');
      const alone = result(since, '2025-07-10');
      expect(alone.time).toEqual(['FUTURE', '2032-09-02']);
      expect(alone.explanation).not.toContain('最早可能是');
      const beside = result([long, ...since], '2025-07-10');
      expect(beside.time).toEqual(['FUTURE', '2032-09-02']);
      expect(beside.explanation).toContain(
        '（PD-726），如果算，最早可能是 2028-03-02。',
      );
    });

    // Items 2 and 3.
    test('a permit from before the application counts with its renewals', () => {
      const from = '2022-01-01';
      for (const permits of [
        [card('temporary', from)],
        [card('temporary', from, '2026-12-31')],
        // The next card begins the day after, or on the last day.
        ...['2023-12-31', '2024-01-01'].map((to) => [
          card('temporary', from, to),
          card('temporary', '2024-01-01', '2025-12-31'),
          card('temporary', '2026-01-01', '2027-12-31'),
        ]),
      ])
        for (const protectionContinuityVerified of [true, false, undefined]) {
          const { time, explanation } = applied(
            '2023-03-01',
            { permits },
            { protectionContinuityVerified },
          );
          expect(time).toEqual(['FUTURE', '2027-01-02']);
          // No answer can bring that forward.
          expect(explanation).not.toContain('补答');
          expect(explanation).not.toContain('PD-726');
        }
      // One begun earlier, or later, may have been given for the wait.
      for (const next of ['2023-12-30', '2024-01-02']) {
        const permits = [
          card('temporary', from, '2023-12-31'),
          card('temporary', next),
        ];
        expect(applied('2023-03-01', { permits })).toMatchObject({
          time: ['FUTURE', '2028-03-02'],
          explanation: expect.stringContaining('如果算，以后也一直合法居留，'),
        });
        const unverified = { protectionContinuityVerified: false };
        expect(applied('2023-03-01', { permits }, unverified)).toMatchObject({
          time: none,
          status: 'UNKNOWN',
        });
      }
    });

    test('an answer is said to bring the date forward only where it can', () => {
      const first = card('temporary', '2022-01-01', '2024-06-30');
      const next = card('temporary', '2024-03-01');
      const result = (
        permits: PtPermit[],
        protectionGrantedOn?: string,
        more: PtFullRequest['longTerm'] = {},
        trips: PtTrip[] = [],
      ) => {
        const { time, explanation } = applied(
          '2023-03-01',
          { permits, trips },
          { protectionGrantedOn, ...more },
        );
        return [time[1], /请([^。]*)，日期可能会提前。/.exec(explanation)?.[1]];
      };
      // The day of the grant: where a permit covers all of the wait.
      expect(result([first, next])).toEqual([
        '2028-03-02',
        '补答获得保护的日期',
      ]);
      expect(result([first, next], '2024-02-01')).toEqual([
        '2027-01-02',
        undefined,
      ]);
      const later = card('temporary', '2024-08-01');
      const study = card('study', '2024-03-01');
      for (const second of [later, study])
        expect(result([first, second])).toEqual(['2028-03-02', undefined]);
      expect(result([first, later], '2024-06-30')[0]).toBe('2028-03-02');
      // The permits since the grant: where nothing before it is open.
      expect(result([first], '2024-07-01')).toEqual([
        '2028-03-02',
        '把获得保护（2024-07-01）以后发的居留许可都填进居留记录（依据庇护法签发的，类型选“获得国际保护后的居留许可”，其余照实际类型填）',
      ]);
      expect(result([first], '2024-07-02')).toEqual(['2028-03-02', undefined]);
      // The continuity: not where the absences leave it open anyway.
      const unchecked = { protectionContinuityVerified: undefined };
      expect(result([later], '2024-07-20', unchecked)).toEqual([
        '2029-08-02',
        '补答居留连续性是否已核实',
      ]);
      expect(
        result([later], '2024-07-20', unchecked, [
          trip('2023-04-30', '2023-10-01'),
          trip('2024-01-31', '2024-07-03'),
        ]),
      ).toEqual(['2029-08-02', undefined]);
      // An earlier date is one however far it is from the possible one: here
      // that takes the weeks after the first card too (PD-145).
      const gap = [
        card('temporary', '2021-12-01', '2022-12-15'),
        card('temporary', '2023-01-10', '2024-06-30'),
        next,
      ];
      expect(result(gap)).toEqual(['2028-03-02', '补答获得保护的日期']);
      expect(result(gap, '2024-02-01')[0]).toBe('2028-01-11');
    });

    // Item 6.
    test('the question on a renewal is asked with the wait', () => {
      const request = (processedBetweenCards?: boolean, ...trips: PtTrip[]) =>
        applied(
          '2020-10-25',
          {
            permits: [
              card('temporary', '2022-09-01', '2025-08-30'),
              card('temporary', '2026-05-30'),
            ],
            trips,
            renewal: { processedBetweenCards },
          },
          {
            protectionGrantedOn: '2022-05-26',
            protectionContinuityVerified: false,
          },
        );
      const time = ['FUTURE', '2031-05-31'];
      expect(request()).toMatchObject({
        time,
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          /^模拟日可能已经满足欧盟长期居民的时间条件，请补答旧卡到期后、新卡开始前续期是不是一直在办理。能确定的最早日期是 2031-05-31。/,
        ),
      });
      const no = request(false);
      expect(no).toMatchObject({ time, status: 'NOT_MET' });
      expect(no.explanation).not.toContain('最早可能是');
      const yes = request(true);
      expect(yes).toMatchObject({ time, status: 'UNKNOWN' });
      expect(yes.explanation).not.toContain('补答');
      // With a certain date still to come, it is told after the possible one,
      // which no answer makes certain.
      const { explanation } = request(
        undefined,
        trip('2021-08-01', '2022-03-10'),
      );
      expect(explanation).toMatch(
        /^满足欧盟长期居民时间条件的最早递交日是 2031-05-31。从获得保护的那次申请/,
      );
      expect(explanation).toMatch(
        /居留卡到期后的时间也算（PD-433），最早可能是 2027-03-11。旧卡到期后、新卡开始前续期是不是一直在办理，请在问卷里补答。$/,
      );
    });

    test('after it, a gap between permits is one', () => {
      const request = (processedBetweenCards: boolean) => ({
        permits: [
          card('temporary', '2020-06-01', '2025-08-31'),
          card('temporary', '2026-06-01'),
        ],
        trips: [trip('2020-08-01', '2021-03-10')],
        renewal: { processedBetweenCards },
      });
      const granted = { protectionGrantedOn: '2020-05-20' };
      const refused = applied('2019-03-01', request(false), granted);
      expect(refused).toMatchObject({
        time: ['FUTURE', '2031-06-02'],
        status: 'NOT_MET',
      });
      expect(refused.explanation).not.toContain('PD-726');
      expect(refused.explanation).not.toContain('都填进居留记录');
      // A renewal under way all the while may count (PD-433).
      expect(applied('2019-03-01', request(true), granted)).toMatchObject({
        time: ['FUTURE', '2031-06-02'],
        status: 'UNKNOWN',
        pendingDetails: expect.arrayContaining(['PD-433']),
      });
    });

    test('what else the earliest day takes is told with it', () => {
      const granted = { protectionGrantedOn: '2023-06-01' };
      const gap = applied(
        '2019-03-01',
        {
          permits: [
            card('temporary', '2023-06-01', '2025-08-31'),
            card('temporary', '2025-12-01'),
          ],
          trips: away,
        },
        granted,
      );
      expect(gap.time).toEqual(['FUTURE', '2030-12-02']);
      expect(gap.explanation).toContain(
        '如果算，居留卡到期后的时间也算（PD-145），最早可能是 2027-01-11。',
      );
      // 306 days, the most ten months can have.
      expect(
        applied(
          '2021-12-01',
          {
            permits: [card('temporary', '2024-06-01')],
            trips: [
              trip('2022-04-30', '2022-10-01'),
              trip('2023-01-31', '2023-07-04'),
            ],
          },
          granted,
        ).explanation,
      ).toContain(
        '如果算，出境合计按 10 个月的较宽口径算（PD-147），模拟日就已经满足。',
      );
    });

    // Task 290.
    test('a last permit from before the grant is told, to check the dates', () => {
      const told = (permits: PtPermit[], protectionGrantedOn?: string) => {
        const request = {
          permits,
          longTerm: {
            basis: 'international-protection' as const,
            qualifyingProtectionGranted: true,
            protectionApplicationDate: '2019-03-01',
            protectionGrantedOn,
          },
        };
        const { explanation } = applied(
          '2019-03-01',
          { permits, trips: away },
          { protectionGrantedOn },
        );
        const from = ptTitleBeforeGrant(request)?.from;
        expect(explanation.includes('请核对日期和许可类型')).toBe(!!from);
        return from;
      };
      const card = (from: string): PtPermit => ({ kind: 'temporary', from });
      expect(told([card('2023-06-01')], '2023-06-10')).toBe('2023-06-01');
      expect(
        applied(
          '2019-03-01',
          { permits: [card('2023-06-01')], trips: away },
          { protectionGrantedOn: '2023-06-10' },
        ).explanation,
      ).toMatch(
        /^最早可能是 2027-01-11，请把获得保护（2023-06-10）以后发的居留许可都填进居留记录（依据庇护法签发的，类型选“获得国际保护后的居留许可”，其余照实际类型填）。录入的最后一张居留许可从 2023-06-01 起，早于获得保护的日期；保护的居留许可在获批以后才发，请核对日期和许可类型。/,
      );
      // Not every permit issued since is one for protection.
      expect(
        applied(
          '2019-03-01',
          { permits: [card('2023-06-01')], trips: away, locale: 'en' },
          { protectionGrantedOn: '2023-06-10' },
        ).explanation,
      ).toContain(
        'please enter every residence permit issued since protection was granted (2023-06-10) in your residence record, as permits for international protection where they were issued under the asylum law and as their actual type otherwise.',
      );
      // Not with one from the day of the grant, or without that day.
      for (const [permits, day] of [
        [[card('2023-06-10')], '2023-06-10'],
        [[card('2022-01-10'), card('2023-07-01')], '2023-06-10'],
        [[card('2023-06-01')], undefined],
        [[], '2023-06-10'],
        // Nor for one from before the application, or held while waiting.
        [[card('2018-06-01')], '2023-06-10'],
        [[{ kind: 'protection-pending', from: '2019-06-01' }], '2023-06-10'],
      ] as [PtPermit[], string | undefined][])
        expect(told(permits, day)).toBeUndefined();
    });

    test('with no permit entered since, no date but what to enter', () => {
      const result = applied(
        '2019-03-01',
        { trips: away },
        { protectionGrantedOn: '2023-05-20' },
      );
      expect(result).toMatchObject({ time: none, status: 'UNKNOWN' });
      expect(result.explanation).toMatch(
        /^最早可能是 2027-01-11，请把获得保护（2023-05-20）以后发的居留许可都填进居留记录（依据庇护法签发的，类型选“获得国际保护后的居留许可”，其余照实际类型填）。/,
      );
    });

    test('five years after the return, the permits decide as well', () => {
      const trips = [trip('2017-05-01', '2018-01-10')];
      const on = (...permits: PtPermit[]) =>
        applied(
          '2015-03-01',
          { permits, trips },
          { protectionGrantedOn: '2018-05-10' },
        );
      expect(on(card('temporary', '2018-06-01'))).toMatchObject({
        time: met,
        status: 'MET',
      });
      const without = on();
      expect(without).toMatchObject({ time: none, status: 'UNKNOWN' });
      expect(without.explanation).toMatch(
        /^模拟日可能已经满足欧盟长期居民的时间条件，请把获得保护（2018-05-10）以后/,
      );
      // A permit for part of them: open today, and certain later.
      const part = on(card('temporary', '2022-06-01'));
      expect(part).toMatchObject({
        time: ['FUTURE', '2027-06-02'],
        status: 'UNKNOWN',
      });
      expect(part.explanation).toMatch(
        /^模拟日可能已经满足欧盟长期居民的时间条件，要看等候保护的时间算不算。能确定的最早日期是 2027-06-02。/,
      );
    });

    test('the date says which time abroad it waits for', () => {
      const permits = [card('temporary', '2022-01-01')];
      const granted = { protectionGrantedOn: '2021-12-20' };
      // Of 161 and 171 days, 29 have to be more than five years back.
      const total = applied(
        '2021-12-01',
        {
          permits,
          trips: [
            trip('2022-05-01', '2022-10-10'),
            trip('2023-05-01', '2023-10-20'),
          ],
        },
        granted,
      );
      expect(total.time).toEqual(['FUTURE', '2027-06-01']);
      expect(total.explanation).toContain(
        '被合计超过 10 个月的离境打断，不能再从申请日算起。',
      );
      expect(total.explanation).toContain(
        '最早递交日是 2027-06-01，那时计入的期间里离境合计才降回 10 个月以内。',
      );
      const single = applied(
        '2021-12-01',
        { permits, trips: [trip('2022-05-01', '2022-11-10')] },
        granted,
      );
      expect(single.explanation).toContain(
        '最早递交日是 2027-11-11，那时计入的期间里才不再有单次满 6 个月的离境。',
      );
      // Said of protection alone, whose residence the absences interrupt.
      const [first, second] = [
        trip('2022-05-01', '2022-10-10'),
        trip('2023-05-01', '2023-10-20'),
      ];
      expect(
        check(C, 'PT-C01', { permits, trips: [first, second] })?.explanation,
      ).not.toContain('那时计入的期间');
      // Not where the years themselves are complete only then.
      expect(
        applied(
          '2019-03-01',
          { permits: [card('temporary', '2023-06-01')], trips: away },
          { protectionGrantedOn: '2023-06-01' },
        ).explanation,
      ).not.toContain('那时计入的期间');
    });

    test('only the trips that interrupt it are named', () => {
      expect(
        applied('2019-03-01', {
          trips: [
            // After today, too short, and before the application.
            trip('2028-08-01', '2029-06-01'),
            trip('2023-03-01', '2023-10-01'),
            ...away,
            trip('2020-02-01', '2020-05-01'),
            trip('2017-01-01', '2018-06-01'),
          ],
        }).explanation,
      ).toContain(
        '算起的居留，被 2021-05-01 至 2022-01-10、2023-03-01 至 2023-10-01 的离境打断',
      );
    });

    test('a trip still to come is told once, with the wait or without', () => {
      const planned = trip('2027-02-01', '2027-10-01');
      for (const from of ['2022-01-01', '2023-06-01']) {
        const { explanation } = applied('2023-03-01', {
          permits: [card('temporary', from)],
          trips: [planned],
        });
        expect(explanation.split('按已录入的出境，2027-08-01')).toHaveLength(2);
      }
    });

    test('a gap covered by the time after a card is told as such', () => {
      const { time, explanation } = applied(
        '2019-03-01',
        {
          permits: [
            card('temporary', '2022-01-10', '2024-06-30'),
            card('temporary', '2024-10-01'),
          ],
          trips: away,
        },
        { protectionGrantedOn: '2022-01-05' },
      );
      expect(time).toEqual(['FUTURE', '2029-10-02']);
      expect(explanation).toContain(
        '也可能提前到 2027-01-11，要看居留卡到期后的时间算不算。',
      );
      expect(explanation).not.toContain('PD-726');
    });

    test('study counts at half, as on any permit', () => {
      const request = {
        permits: [
          card('study', '2022-02-01', '2025-01-31'),
          card('temporary', '2025-02-01'),
        ],
        trips: away,
      };
      const result = applied('2019-03-01', request, {
        protectionGrantedOn: '2022-01-20',
      });
      expect(result.time).toEqual(time(C, request));
    });

    test('a posting for work does not interrupt it', () => {
      const result = applied(
        '2021-01-01',
        { trips: away },
        { acceptedWorkPostings: away },
      );
      expect(result).toMatchObject({ status: 'MET', explanation: asBefore });
    });

    test('whether its continuity was checked matters until it is interrupted', () => {
      const unchecked = { protectionContinuityVerified: undefined };
      const early = applied(
        '2023-03-01',
        { permits: [card('temporary', '2023-06-01')] },
        unchecked,
      ).explanation;
      // Five years on the permit are certain, whichever it is.
      expect(early).toMatch(
        /^满足欧盟长期居民时间条件的最早递交日是 2028-06-02。请补答居留连续性是否已核实，日期可能会提前。/,
      );
      expect(early).toContain(
        '从获得保护的那次申请（2023-03-01）算起，最早 2028-03-02 满 5 年，但要居留一直没有中断。',
      );
      // Its answer can bring a date the permits give forward.
      expect(
        applied(
          '2022-03-01',
          { permits: [card('temporary', '2023-06-01')] },
          { ...unchecked, protectionGrantedOn: '2023-05-20' },
        ).explanation,
      ).toMatch(
        /^满足欧盟长期居民时间条件的最早递交日是 2028-06-02。请补答居留连续性是否已核实，日期可能会提前。/,
      );
      expect(applied('2021-03-01', {}, unchecked)).toMatchObject({
        time: none,
        status: 'UNKNOWN',
        explanation: expect.stringContaining('已经满 5 年，但要居留一直'),
      });
      expect(
        applied('2021-03-01', {}, { protectionContinuityVerified: false })
          .explanation,
      ).toContain('居留连续性没有核实，不能从获得保护的那次申请');
      // It may serve though the permits entered do not.
      expect(
        applied(
          '2022-03-01',
          { permits: [card('temporary', '2023-06-01', '2024-05-31')] },
          { ...unchecked, protectionGrantedOn: '2023-06-01' },
        ),
      ).toMatchObject({ time: none, status: 'UNKNOWN' });
      // Between the fewest and the most days of ten months.
      const trips = [
        trip('2022-04-30', '2022-10-01'),
        trip('2023-01-31', '2023-07-04'),
      ];
      const band = applied('2021-12-01', { trips }).explanation;
      expect(band).toContain('可能被离境打断：合计是不是超过 10 个月');
      expect(band).not.toContain('补答居留连续性');
      expect(band).toContain('没有打断的话，已经满 5 年。按居留许可算');
      // Nor does a yes settle that, so it is asked only where a no would rule
      // the date out: not while the wait may count as well.
      const unsettled = applied('2021-12-01', { trips }, unchecked);
      expect(unsettled.status).toBe('UNKNOWN');
      expect(unsettled.explanation).not.toContain('补答居留连续性');
      const ended = {
        permits: [card('international-protection', '2023-06-01', '2024-05-31')],
        trips,
      };
      expect(applied('2021-12-01', ended, unchecked).explanation).toContain(
        '请补答居留连续性是否已核实',
      );
      expect(
        applied('2021-12-01', ended, { protectionContinuityVerified: false })
          .status,
      ).toBe('NOT_MET');
      expect(
        applied('2021-05-01', { trips: away }, unchecked).explanation,
      ).not.toContain('居留连续性');
    });

    test('only for someone granted protection who applies on it', () => {
      const request = {
        permits: [card('temporary', '2023-06-01')],
        trips: away,
      };
      const granted = (qualifyingProtectionGranted?: boolean) =>
        applied('2019-03-01', request, { qualifyingProtectionGranted });
      expect(granted()).toMatchObject({
        time: none,
        explanation: asBefore,
        asks: false,
      });
      const ordinary = applied('2019-03-01', request, { basis: 'ordinary' });
      expect(ordinary).toMatchObject({
        time: ['FUTURE', '2028-06-02'],
        asks: false,
      });
      expect(ordinary.explanation).not.toContain('按居留许可算');
      expect(granted(false)).toEqual(ordinary);
      // The pathway is not for EU nationals, whatever the claim.
      expect(
        applied('2019-03-01', { ...request, route: 'eu' }).explanation,
      ).toMatch(/^外国人法不适用于欧盟/);
    });

    test('the years since the application stay where they serve', () => {
      const trips = [trip('2022-05-01', '2022-07-10')];
      expect(applied('2021-12-01', { trips })).toMatchObject({
        time: none,
        status: 'MET',
        explanation: asBefore,
        asks: false,
      });
      expect(applied('2023-03-01', { trips })).toMatchObject({
        time: ['FUTURE', '2028-03-02'],
        status: 'NOT_MET',
        explanation: asBefore,
        asks: false,
      });
      // Permits that may complete five years sooner are only told, until the
      // day of the grant is known.
      const permits = [
        card('temporary', '2021-06-01', '2023-01-31'),
        card('temporary', '2023-01-01'),
      ];
      const open = applied('2022-06-01', { permits });
      expect(open).toMatchObject({
        time: ['FUTURE', '2027-06-02'],
        status: 'NOT_MET',
        asks: true,
      });
      expect(open.explanation).toContain('模拟日就已经满足');
      expect(
        applied(
          '2022-06-01',
          { permits },
          { protectionGrantedOn: '2022-12-15' },
        ).time,
      ).toEqual(met);
    });

    test('the day of the grant is asked only where it can matter', () => {
      const asks = (
        permits: PtPermit[],
        trips: PtTrip[] = [],
        longTerm?: PtFullRequest['longTerm'],
      ) => applied('2023-03-01', { permits, trips }, longTerm).asks;
      const unverified = { protectionContinuityVerified: false };
      const since = [card('temporary', '2023-06-01')];
      // Not while the years since the application are complete first, though
      // the permits end before.
      expect(asks(since)).toBe(false);
      expect(asks([card('temporary', '2023-06-01', '2025-07-31')])).toBe(false);
      expect(asks(since, [], unverified)).toBe(true);
      expect(asks(since, [], { protectionContinuityVerified: undefined })).toBe(
        false,
      );
      expect(asks(since, [trip('2024-02-01', '2024-09-01')])).toBe(true);
      // Nor for a trip after the five years, short enough; one that will
      // interrupt them matters to a later date.
      expect(asks(since, [trip('2028-06-01', '2028-11-30')])).toBe(false);
      expect(asks(since, [trip('2028-06-01', '2028-12-02')])).toBe(true);
      // Permits from before it may complete them sooner, but one that begins
      // as such a permit ends is its renewal whatever that day is.
      const before = card('temporary', '2022-06-01', '2023-12-31');
      expect(asks([before, card('temporary', '2023-12-01')])).toBe(true);
      expect(asks([before, card('temporary', '2024-01-01')])).toBe(false);
      // Without a permit since the application, it tells none apart: what is
      // missing are the permits.
      for (const permits of [
        [],
        [card('temporary', '2022-06-01', '2024-05-31')],
        [card('visa', '2023-03-10', '2023-07-01')],
      ]) {
        const result = applied('2023-03-01', { permits }, unverified);
        expect(result.asks).toBe(false);
        expect(result.explanation).not.toContain('补答获得保护的日期');
      }
      const none = { permits: [] };
      expect(applied('2023-03-01', none, unverified).explanation).toMatch(
        /^最早可能是 2028-03-02，请把获得保护以后发的居留许可都填进居留记录（依据庇护法签发的，类型选“获得国际保护后的居留许可”，其余照实际类型填）。/,
      );
      expect(
        applied('2023-03-01', { ...none, locale: 'en' }, unverified)
          .explanation,
      ).toContain(
        'please enter every residence permit issued since protection was granted in your residence record, as permits for international protection where they were issued under the asylum law and as their actual type otherwise.',
      );
      // Nor with the permits of the wait entered as such, while one follows on
      // from another.
      const wait = card('protection-pending', '2023-05-01', '2023-12-31');
      const next = card('temporary', '2024-02-01', '2025-01-31');
      expect(asks([wait, next], [], unverified)).toBe(true);
      const renewed = [wait, next, card('temporary', '2025-02-01')];
      expect(asks(renewed, [], unverified)).toBe(false);
      // Nor to keep the status or replace its card.
      expect(
        ptAsksProtectionGrant({
          ...blank,
          permits: since,
          longTerm: {
            operation: 'retain',
            basis: 'international-protection',
            qualifyingProtectionGranted: true,
            protectionApplicationDate: '2023-03-01',
          },
        }),
      ).toBe(false);
    });
  });

  // Task 293: with five years on permits whatever the day of the claim, its
  // dates changed nothing, but without them the result stayed open.
  describe('the dates of the claim are asked only where they can matter', () => {
    const own = (from: string, to?: string) =>
      card('international-protection', from, to);
    const held = [own('2019-06-01', '2024-05-31'), own('2024-06-01')];
    const claim = (
      permits: PtPermit[],
      longTerm: PtFullRequest['longTerm'] = {},
      trips: PtTrip[] = [],
    ): PtFullRequest => ({
      ...blank,
      permits,
      trips,
      longTerm: {
        basis: 'international-protection',
        qualifyingProtectionGranted: true,
        ...longTerm,
      },
    });
    const asks = (...args: Parameters<typeof claim>) =>
      ptAsksProtectionApplication(claim(...args));

    test('not with five years on the permit for protection', () => {
      expect(asks(held)).toBe(false);
      expect(pathway(C, claim(held))).toMatchObject({ timeStatus: 'MET' });
      expect(check(C, 'PT-C01', claim(held))).toMatchObject({
        status: 'MET',
        title: expect.stringContaining(
          '临时居留、黄金签证、国际保护或永久居留许可',
        ),
      });
      // No answer to any of the three questions changes a word.
      for (const protectionApplicationDate of ['2018-03-01', '2026-01-01'])
        for (const protectionContinuityVerified of [undefined, true, false])
          for (const protectionGrantedOn of [undefined, '2026-06-01']) {
            const answered = claim(held, {
              protectionApplicationDate,
              protectionContinuityVerified,
              protectionGrantedOn,
            });
            expect(ptAsksProtectionGrant(answered)).toBe(false);
            expect(pathway(C, answered)).toEqual(pathway(C, claim(held)));
          }
    });

    test('while they are short, but not where all start again after a trip', () => {
      expect(asks([])).toBe(true);
      expect(asks([own('2021-12-26')])).toBe(true);
      expect(asks([own('2021-12-25')])).toBe(false);
      // Six months away interrupt the years since any claim as well.
      const away = [trip('2023-01-01', '2023-08-01')];
      expect(asks(held, {}, away)).toBe(false);
      expect(time(C, claim(held, {}, away))).toEqual(['FUTURE', '2028-08-02']);
      expect(asks([own('2023-08-02')], {}, away)).toBe(true);
      // After a trip to come, the card is taken as renewed by then.
      const ending = [own('2021-12-25', '2026-12-31')];
      const planned = [trip('2027-02-01', '2027-02-20')];
      expect(asks(ending, {}, planned)).toBe(false);
      // The certain date is the same for all, but 304 days away may be within
      // ten months, and then a claim before the permit serves sooner.
      const away304 = [
        trip('2022-01-10', '2022-06-12'),
        trip('2022-07-01', '2022-12-01'),
      ];
      expect(asks([own('2022-01-05')], {}, away304)).toBe(true);
      expect(asks([own('2021-12-25')], {}, away304)).toBe(false);
      expect(check(C, 'PT-C01', claim([own('2021-12-26')]))).toMatchObject({
        status: 'UNKNOWN',
        explanation:
          '须核对最终获保护的申请起点、期间连续性及出境。 (PD-145, PD-147)',
      });
    });

    // An ordinary permit begun in the wait may be the one held for it. Either
    // way five years on it are enough: as a permit, or since the application.
    test('nor with five years on ordinary permits, unbroken since any claim', () => {
      const cards = [
        card('temporary', '2020-06-01', '2022-05-31'),
        card('temporary', '2022-06-01', '2025-05-31'),
        card('temporary', '2025-06-01', '2028-05-31'),
      ];
      const whole = [card('golden-visa', '2021-12-25')];
      // Study counts at half, a year here, and the other permit in full.
      const studied = [
        card('study', '2020-06-01', '2022-05-31'),
        card('temporary', '2022-06-01'),
      ];
      for (const permits of [cards, whole, studied]) {
        expect(asks(permits)).toBe(false);
        expect(check(C, 'PT-C01', claim(permits))).toMatchObject({
          status: 'MET',
          explanation: '模拟日已满足欧盟长期居民的时间条件。',
        });
        for (const protectionApplicationDate of [
          '2019-05-01',
          '2020-06-01',
          '2023-01-01',
        ])
          expect(
            pathway(C, claim(permits, { protectionApplicationDate })),
          ).toEqual(pathway(C, claim(permits)));
      }
      // Absences are added up over the five years before each day alone.
      const apart = ['2011', '2017', '2019'].map((year) =>
        trip(`${year}-01-01`, `${year}-06-01`),
      );
      expect(asks(cards, {}, apart)).toBe(false);
      // The date an absence moves is the same, and so is every word.
      const since = { protectionApplicationDate: '2018-03-01' };
      const away = [trip('2023-01-01', '2023-08-01')];
      expect(pathway(C, claim(held, since, away))).toEqual(
        pathway(C, claim(held, {}, away)),
      );
      // A day short of them, or with more study among them.
      expect(asks([card('temporary', '2021-12-26')])).toBe(true);
      expect(
        asks([
          card('study', '2020-06-01', '2025-05-31'),
          card('temporary', '2025-06-01'),
        ]),
      ).toBe(true);
    });

    test('where one of those may be that of the wait, and makes a difference', () => {
      const temporary = [
        card('temporary', '2020-06-01', '2023-05-31'),
        card('temporary', '2023-06-01'),
      ];
      const status = (
        longTerm: PtFullRequest['longTerm'],
        trips: PtTrip[] = [],
      ) => check(C, 'PT-C01', claim(temporary, longTerm, trips))?.status;
      // An absence before the permits interrupts the years since a claim made
      // before it, and leaves them to the permits.
      const away = [trip('2019-01-01', '2019-10-01')];
      expect(asks(temporary, {}, away)).toBe(true);
      expect(status({}, away)).toBe('UNKNOWN');
      expect(status({ protectionApplicationDate: '2018-12-01' }, away)).toBe(
        'UNKNOWN',
      );
      expect(status({ protectionApplicationDate: '2019-11-01' }, away)).toBe(
        'MET',
      );
      // Perhaps one of ten months in all does too: 304 days may be more.
      const perhaps = [
        trip('2018-01-10', '2018-06-12'),
        trip('2018-07-01', '2018-12-01'),
      ];
      expect(asks(temporary, {}, perhaps)).toBe(true);
      // So does an answer that the residence was broken.
      const broken = { protectionContinuityVerified: false };
      expect(asks(temporary, broken)).toBe(true);
      expect(
        status({ ...broken, protectionApplicationDate: '2019-11-01' }),
      ).toBe('UNKNOWN');
      expect(
        status({ ...broken, protectionApplicationDate: '2020-06-02' }),
      ).toBe('MET');
      // One begun beside a permit from before the claim, with less than five
      // years since it.
      const beside = card('temporary', '2023-05-01');
      expect(asks([temporary[0], beside])).toBe(true);
      // Not once that of the wait is entered as such.
      const wait = card('protection-pending', '2022-01-01', '2023-05-31');
      expect(asks([...temporary, wait], broken, away)).toBe(false);
    });

    test('and then give a certain date for later too', () => {
      const permits = [card('temporary', '2023-06-01')];
      const dated = (longTerm: PtFullRequest['longTerm'] = {}) =>
        time(
          C,
          claim(permits, {
            protectionApplicationDate: '2023-03-01',
            ...longTerm,
          }),
        );
      expect(dated()).toEqual(['FUTURE', '2028-06-02']);
      expect(dated({ protectionContinuityVerified: false })).toEqual(none);
      // On that day it is met whatever the claim, as said now.
      const then = { ...claim(permits), simulationDate: '2028-06-02' };
      expect(check(C, 'PT-C01', then)?.status).toBe('MET');
      // An absence to come that interrupts them all moves it for all.
      const trips = [trip('2027-01-10', '2027-08-01')];
      expect(
        time(
          C,
          claim(permits, { protectionApplicationDate: '2023-03-01' }, trips),
        ),
      ).toEqual(none);
    });

    test('time while a renewal is processed may count, as for anyone (PD-433)', () => {
      const lapsed = claim([own('2020-06-01', '2026-05-31')], {
        protectionApplicationDate: '2019-03-01',
        protectionContinuityVerified: false,
      });
      expect(check(C, 'PT-C01', lapsed)?.status).toBe('NOT_MET');
      const renewal = { filedOn: '2026-04-01' };
      expect(check(C, 'PT-C01', { ...lapsed, renewal })?.status).toBe(
        'UNKNOWN',
      );
    });

    // Once the day of the claim is there, a yes or a no may give the same.
    test('the continuity since it only where yes and no differ', () => {
      const whole = (...args: Parameters<typeof claim>) =>
        ptAsksProtectionContinuity(claim(...args));
      const since = { protectionApplicationDate: '2021-05-01' };
      const away = [trip('2022-02-01', '2022-10-05')];
      const permit = [own('2023-06-01')];
      expect(asks(permit, since, away)).toBe(true);
      expect(whole(permit, since, away)).toBe(false);
      for (const protectionContinuityVerified of [undefined, true, false])
        expect(
          time(
            C,
            claim(permit, { ...since, protectionContinuityVerified }, away),
          ),
        ).toEqual(['FUTURE', '2028-06-02']);
      // Asked with the day of the claim while that is blank, and for one not
      // interrupted. Where ten months of absence may interrupt it, a yes leaves
      // that open, and a no matters only if nothing else keeps it so.
      expect(whole(permit, {}, away)).toBe(true);
      expect(whole(permit, since)).toBe(true);
      const generous = [
        trip('2022-04-30', '2022-10-01'),
        trip('2023-01-31', '2023-07-04'),
      ];
      const december = { protectionApplicationDate: '2021-12-01' };
      expect(whole(permit, december, generous)).toBe(false);
      const ended = [own('2023-06-01', '2024-05-31')];
      expect(whole(ended, december, generous)).toBe(true);
      // Not where the permits are complete no later than the claim.
      const before = [own('2022-01-01')];
      const later = { protectionApplicationDate: '2022-03-01' };
      expect(asks(before, later)).toBe(true);
      expect(whole(before, later)).toBe(false);
      // An absence to come can make it matter after its return.
      const held = [card('temporary', '2021-01-01')];
      const claimed = { protectionApplicationDate: '2020-12-01' };
      expect(whole(held, claimed)).toBe(false);
      // Nor is it where the day of the claim is not.
      expect(whole([own('2021-12-25')], since)).toBe(false);
      expect(whole(permit, { ...since, basis: 'ordinary' })).toBe(false);
      // One to come that a yes would not make certain is not promised sooner.
      const gap = {
        ...claim(
          [own('2023-06-01', '2025-07-31'), card('temporary', '2026-03-01')],
          { protectionApplicationDate: '2022-03-01' },
          generous.map(({ departed, returned }) =>
            trip(addDays(departed, 60), addDays(returned, 60)),
          ),
        ),
        renewal: { processedBetweenCards: false },
      };
      expect(time(C, gap)).toEqual(['FUTURE', '2031-03-02']);
      expect(ptAsksProtectionContinuity(gap)).toBe(true);
      expect(check(C, 'PT-C01', gap)!.explanation).not.toContain('补答');
      // Then nothing says to answer it.
      const told = (...args: Parameters<typeof claim>) =>
        check(C, 'PT-C01', claim(...args))!.explanation;
      expect(told(permit, since, away)).not.toContain('居留连续性');
      expect(told(permit, since)).toContain('请补答居留连续性是否已核实');
    });

    // What is known of the claim bears on the years since it, not on those on
    // permits, so it cannot rule the years out alone.
    describe('what is not answered leaves the years open', () => {
      const cards = [
        card('temporary', '2020-06-01', '2022-05-31'),
        card('temporary', '2022-06-01', '2025-05-31'),
        card('temporary', '2025-06-01', '2028-05-31'),
      ];
      // Nine months away before the permits, and in the last five years.
      const before = [trip('2019-01-10', '2019-10-12')];
      const within = [trip('2024-01-10', '2024-10-12')];
      const unbroken = [undefined, true, false];
      const status = (...args: Parameters<typeof claim>) =>
        unbroken.map(
          (protectionContinuityVerified) =>
            check(
              C,
              'PT-C01',
              claim(
                args[0],
                { ...args[1], protectionContinuityVerified },
                args[2],
              ),
            )!.status,
        );
      const all = <T>(value: T) => unbroken.map(() => value);

      test('the day of the claim', () => {
        for (const qualifyingProtectionGranted of [true, undefined]) {
          const blankDay = { qualifyingProtectionGranted };
          expect(status(cards, blankDay, before)).toEqual(all('UNKNOWN'));
          expect(status([], blankDay)).toEqual(all('UNKNOWN'));
          // No day of it completes five years unbroken by then.
          expect(status(cards, blankDay, within)).toEqual(all('NOT_MET'));
        }
        // Some day of it may: after an absence that would interrupt it, for one
        // whose study permit is told apart from that of the wait...
        const waiting = (from: string, to: string) =>
          card('protection-pending', from, to);
        const studied = [
          card('study', '2014-08-21'),
          waiting('2014-11-02', '2019-04-25'),
        ];
        const long = [trip('2016-09-03', '2017-08-17')];
        expect(status(studied, {}, long)).toEqual([
          'UNKNOWN',
          'UNKNOWN',
          'NOT_MET',
        ]);
        // ...early enough to make up for study at half...
        const half = [
          card('study', '2021-06-09'),
          waiting('2026-08-14', '2028-07-22'),
        ];
        expect(status(half)).toEqual(all('UNKNOWN'));
        // ...or a second one, after an earlier grant that has ended.
        const again = [
          card('temporary', '2020-06-27', '2023-05-12'),
          own('2022-09-24', '2024-03-23'),
        ];
        expect(status(again, {}, [trip('2019-01-10', '2019-10-12')])).toEqual(
          all('UNKNOWN'),
        );
        // None of them is still to come, though a permit entered is: with the
        // wait told apart, every day until now leaves it to the permits.
        const awaited = {
          permits: [
            waiting('2021-01-22', '2022-06-06'),
            card('temporary', '2022-06-07', '2027-01-30'),
            card('study', '2027-01-31'),
          ],
          trips: within,
        };
        expect(
          check(C, 'PT-C01', claim(awaited.permits, {}, awaited.trips)),
        ).toEqual(check(C, 'PT-C01', awaited));
        // Every day gives the same now, though not after an absence to come:
        // the next card begins before this one ends.
        const next = [
          card('temporary', '2019-06-01', '2026-12-31'),
          card('temporary', '2026-12-28'),
        ];
        const planned = [trip('2027-02-01', '2027-03-01')];
        expect(asks(next, {}, planned)).toBe(true);
        expect(status(next, {}, planned)).toEqual(['MET', 'MET', 'UNKNOWN']);
      });

      test('whether protection was granted', () => {
        const open = (
          protectionApplicationDate: string,
          permits = cards,
          trips = before,
        ) =>
          status(
            permits,
            {
              qualifyingProtectionGranted: undefined,
              protectionApplicationDate,
            },
            trips,
          );
        expect(open('2018-06-01')).toEqual(all('UNKNOWN'));
        // The permits hold for both answers, unless the residence was broken
        // since a claim made before them.
        expect(open('2021-01-01')).toEqual(all('MET'));
        expect(open('2019-12-01')).toEqual(['MET', 'MET', 'UNKNOWN']);
        // For neither are the years complete.
        const since = [card('temporary', '2023-06-01')];
        expect(open('2023-03-01', since, [])).toEqual(all('NOT_MET'));
        expect(open('2021-03-01', since, [])).toEqual(all('UNKNOWN'));
      });

      test('not granted, the claim is out of it', () => {
        const refused = { qualifyingProtectionGranted: false };
        for (const [permits, trips] of [
          [cards, before],
          [cards, within],
          [[card('temporary', '2023-06-01')], []],
          [[], []],
        ] as const) {
          const request = { permits: [...permits], trips: [...trips] };
          const plain = check(C, 'PT-C01', request);
          for (const protectionApplicationDate of [undefined, '2018-06-01'])
            for (const protectionContinuityVerified of unbroken) {
              const answered = claim(
                request.permits,
                {
                  ...refused,
                  protectionApplicationDate,
                  protectionContinuityVerified,
                },
                request.trips,
              );
              expect(check(C, 'PT-C01', answered)).toEqual(plain);
              expect(ptAsksProtectionApplication(answered)).toBe(false);
              expect(ptAsksProtectionContinuity(answered)).toBe(false);
            }
        }
        expect(status(cards, refused, before)).toEqual(all('MET'));
      });
    });

    test('for a first application on this basis alone', () => {
      expect(asks([], { basis: 'ordinary' })).toBe(false);
      expect(asks([], { basis: 'blue-card' })).toBe(false);
      for (const operation of ['replace', 'retain', 'recover'] as const)
        expect(asks([], { operation })).toBe(false);
      expect(asks([card('eu-long-term', '2025-01-10')])).toBe(false);
    });
  });

  test('before the new law, a minor of age only under it gets no date', () => {
    const request = {
      simulationDate: '2026-04-01',
      permits: [card('temporary', '2019-01-01', '2028-12-31')],
      emancipation: 'none' as const,
    };
    expect(time(A, { ...request, birthDate: '2008-05-10' })).toEqual([
      'FUTURE',
      '2026-05-10',
    ]);
    // The five years of the earlier law do not serve an application then.
    expect(time(A, { ...request, birthDate: '2008-07-01' })).toEqual(none);
  });

  test('conditions answered as not met leave the date', () => {
    const request: Partial<PtFullRequest> = {
      permits: twoCards,
      nationality: { declaration: 'refused' },
      residence: { statusCancellation: 'barred', accommodation: 'none' },
    };
    for (const [id, date] of [
      [A, '2034-03-02'],
      [B, '2029-03-02'],
      [C, '2029-03-02'],
    ]) {
      expect(pathway(id, request).status, id).toBe('NOT_MET');
      expect(time(id, request), id).toEqual(['FUTURE', date]);
    }
  });

  test('a pathway with its own date gives no second one', () => {
    const request: Partial<PtFullRequest> = {
      permits: twoCards,
      residence: {
        means: { officialAssessment: 'clear' },
        accommodation: 'documented',
        language: { kind: 'accepted' },
        criminalSentence: {
          scope: 'complete',
          permanentWindowVerified: true,
          totalYears: 0,
        },
        generalRefusal: { review: 'clear' },
      },
    };
    expect(pathway(B, request)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2029-03-02',
    });
    expect(time(B, request)).toEqual(none);
  });
});

// Task 290: a study permit is none to apply with for EU long-term resident
// status; whether a card that ended still is, AIMA has not said (PD-145). The
// explanation used to give the months of absence as the reason.
describe('an ended card beside a study permit', () => {
  const study = card('study', '2017-09-01', '2027-08-31');
  const work = card('temporary', '2022-01-01', '2026-10-31');
  const reason = (permits: PtPermit[], trips: PtTrip[] = []) =>
    check(C, 'PT-C01', { permits, trips })!;

  test('says what is not certain', () => {
    const { status, explanation, sources } = reason([study, work]);
    expect(status).toBe('UNKNOWN');
    expect(explanation).toContain(
      '模拟日可能已经满足欧盟长期居民的时间条件，要看到期的居留卡还能不能用来申请。AIMA 承认居留卡到期后 6 个月内居留权还在，但没有说这时能不能凭它申请欧盟长期居民（PD-145）；那天持有的学习类许可不能用来申请（art. 125 n.º 2 a）。不能的话，现在还不满足。',
    );
    expect(explanation).not.toContain('较宽口径');
    expect(sources.map(({ locator }) => locator)).toContain(
      'Esclarecimento: Direito de Residência',
    );
    // A date to come, beside a certain one.
    expect(
      reason([
        card('study', '2022-06-01'),
        card('temporary', '2022-06-01', '2027-05-31'),
        card('temporary', '2028-06-01'),
      ]).explanation,
    ).toMatch(
      /^满足欧盟长期居民时间条件的最早递交日是 2028-06-01。也可能提前到 2027-06-03，要看到期的居留卡还能不能用来申请。/,
    );
  });

  test('says it with what else is not', () => {
    // 306 days, the most ten months can have.
    expect(
      reason(
        [study, work],
        [trip('2023-04-30', '2023-10-01'), trip('2025-01-31', '2025-07-04')],
      ).explanation,
    ).toContain(
      '要看到期的居留卡还能不能用来申请（另外出境合计按 10 个月的较宽口径，PD-147）。',
    );
    // A month between two cards.
    expect(
      reason([
        card('study', '2025-09-01', '2027-08-31'),
        card('temporary', '2021-10-01', '2025-07-31'),
        card('temporary', '2025-09-01', '2026-10-31'),
      ]).explanation,
    ).toContain(
      '要看居留卡到期后的时间算不算（另外到期的居留卡还要能用来申请）。',
    );
    // A permit held while a claim for protection was decided.
    expect(
      reason([
        card('protection-pending', '2021-06-01', '2023-08-31'),
        card('study', '2023-09-01', '2027-08-31'),
        card('temporary', '2023-09-01', '2026-10-31'),
      ]).explanation,
    ).toContain(
      '前提是等候国际保护决定期间的许可也算，到期的居留卡还能用来申请（PD-145）；',
    );
  });

  test('the months of absence stay the reason where they are', () => {
    expect(
      reason(
        [card('temporary', '2018-01-01')],
        [trip('2023-04-30', '2023-10-01'), trip('2025-01-31', '2025-07-04')],
      ).explanation,
    ).toContain('若出境合计按 10 个月的较宽口径，模拟日可能已经满足');
  });
});

// Task 290: Lei 37/81 art. 15 n.º 1 takes permits under the asylum law as legal
// residence; Lei 23/2007 art. 80 n.º 1 a asks for temporary residence.
describe('the permit held while a claim for protection is decided', () => {
  const pending = (from: string, to?: string) =>
    card('protection-pending', from, to);
  const temporary = (from: string, to?: string) => card('temporary', from, to);
  const reason = (id: string, rule: string, permits: PtPermit[]) =>
    check(id, rule, { permits })!.explanation;
  const times = (...permits: PtPermit[]) =>
    [A, B, C].map((id) => time(id, { permits })[1]);

  test('counts for nationality, not for permanent residence', () => {
    const since = temporary('2023-06-01');
    const permits = [pending('2019-06-01', '2023-05-31'), since];
    expect(time(A, { permits })).toEqual(['FUTURE', '2029-06-02']);
    expect(time(B, { permits })).toEqual(['FUTURE', '2028-06-02']);
    expect(reason(B, 'PT-B01', permits)).toBe(
      '持临时居留许可满 5 年的最早递交日是 2028-06-02。等候国际保护决定期间的许可（autorização de residência provisória）不是临时居留许可（autorização de residência temporária），没有计入（art. 74 n.º 1、art. 80 n.º 1 a）。',
    );
    const { sources } = check(A, 'PT-A02', { permits })!;
    expect(sources.map(({ srcId }) => srcId)).toContain('SRC-691');
    expect(pathway(A, { permits }).assumptions.join()).toContain('（PD-743）');
    // Entered as temporary residence, as before there was another way to.
    const before = [temporary('2019-06-01', '2023-05-31'), since];
    expect(time(A, { permits: before })).toEqual(['FUTURE', '2029-06-02']);
    for (const id of [B, C]) expect(time(id, { permits: before })).toEqual(met);
    // Not said where temporary residence covers it, or the years are there.
    for (const covered of [
      [temporary('2022-01-01'), pending('2023-06-01', '2023-11-30')],
      [pending('2019-06-01', '2020-12-31'), temporary('2021-01-01')],
    ])
      expect(reason(B, 'PT-B01', covered)).not.toContain('没有计入');
  });

  test('is open for EU long-term resident status', () => {
    expect(
      check(C, 'PT-C01', {
        permits: [pending('2019-06-01', '2023-05-31'), temporary('2023-06-01')],
      }),
    ).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringMatching(
        /^模拟日可能已经满足欧盟长期居民的时间条件，前提是等候国际保护决定期间的许可也算；法律没有写这种许可算不算（PD-726）。不算的话，最早是 2028-06-02。/,
      ),
      pendingDetails: expect.arrayContaining(['PD-726']),
    });
    const wait = pending('2023-01-01', '2025-06-30');
    expect(times(wait, temporary('2025-07-01'))[2]).toBe('2030-07-02');
    expect(reason(C, 'PT-C01', [wait, temporary('2025-07-01')])).toBe(
      '满足欧盟长期居民时间条件的最早递交日是 2030-07-02。也可能提前到 2028-01-02，前提是等候国际保护决定期间的许可也算；法律没有写这种许可算不算（PD-726）。',
    );
    // With a month between two cards, which has its own doubt.
    expect(
      reason(C, 'PT-C01', [
        wait,
        temporary('2025-07-01', '2026-08-31'),
        temporary('2026-10-01'),
      ]),
    ).toContain(
      '也可能提前到 2028-01-02，前提是等候国际保护决定期间的许可也算，居留卡到期后的时间也算（PD-145）；',
    );
    // It counts in full if at all, though a study permit runs on.
    const study = card('study', '2021-09-01', '2027-08-31');
    expect(
      reason(C, 'PT-C01', [
        study,
        pending('2022-09-01', '2026-08-31'),
        temporary('2026-09-01'),
      ]),
    ).toContain('也可能提前到 2027-03-04，前提是');
  });

  test('while it is the last one, the decision is still to come', () => {
    for (const to of [undefined, '2027-03-31']) {
      const permits = [pending('2024-03-01', to)];
      expect(times(...permits)).toEqual(['2034-03-02', undefined, undefined]);
      expect(pathway(A, { permits }).assumptions.at(-1)).toMatch(
        /这样推算假设获得保护，之后接着持有居留许可。$/,
      );
      // Neither status can be applied for on it.
      expect(check(B, 'PT-B01', { permits })!.status).toBe('NOT_MET');
      expect(check(C, 'PT-C01', { permits })).toMatchObject({
        status: 'NOT_MET',
        explanation: expect.stringContaining(
          '获得保护以后，从提出保护申请那天算起（art. 126 n.º 1 a）。',
        ),
      });
    }
    // Not with another title to come, or running beside it.
    for (const permits of [
      [pending('2024-03-01'), temporary('2027-06-01')],
      [temporary('2024-03-01'), pending('2026-06-01')],
    ])
      expect(pathway(A, { permits }).assumptions.join()).not.toContain(
        '假设获得保护',
      );
  });

  test('leaves no gap after the card before it', () => {
    // Only the two months after the second card are in doubt for nationality.
    const explanation = reason(A, 'PT-A02', [
      temporary('2017-01-01', '2023-06-30'),
      pending('2023-07-01', '2024-12-31'),
      temporary('2025-01-01', '2025-09-30'),
      temporary('2025-12-01'),
    ]);
    expect(explanation).toContain(
      '也可能提前到 2027-01-02，要看居留卡到期后的时间算不算。AIMA 承认居留卡到期后 6 个月内居留权还在，但没有说',
    );
  });

  test('ends with the next title where no end is given', () => {
    // Two months between the cards after it are none of its time.
    const after = [
      temporary('2023-06-01', '2026-05-31'),
      temporary('2026-08-01'),
    ];
    expect(times(pending('2019-06-01'), ...after)).toEqual(
      times(pending('2019-06-01', '2023-05-31'), ...after),
    );
  });

  test('replaces no card and stops no renewal', () => {
    const view = (...permits: PtPermit[]) => {
      const { renewedCards, columns } = evaluatePortugalFull({
        ...blank,
        permits,
      });
      return {
        renewedCards,
        late: ptRenewedLate({ ...blank, permits }),
        lapsed: ptLapsedCard({ ...blank, permits }),
        dates: columns[0].pathways.map((path) => [
          path.timeStatus,
          path.timeEarliestDate,
          path.renewalWindow,
        ]),
      };
    };
    for (const [cards, wait] of [
      // Beside a card still running, begun later than it.
      [
        [temporary('2023-01-01', '2028-12-31')],
        pending('2026-06-01', '2026-11-30'),
      ],
      [
        [card('golden-visa', '2023-06-15', '2027-06-14')],
        pending('2026-06-01', '2026-12-31'),
      ],
      // After one whose renewal may still be under way, or was until the next.
      [
        [temporary('2021-01-01', '2026-10-31')],
        pending('2026-08-01', '2026-11-30'),
      ],
      [
        [
          temporary('2020-01-01', '2025-08-31'),
          temporary('2026-06-01', '2029-05-31'),
        ],
        pending('2025-08-15', '2025-08-31'),
      ],
    ] as const)
      expect(view(...cards, wait)).toEqual(view(...cards));
    // Dates are looked for as far from a card still to come as without it.
    const planned = temporary('2032-02-01');
    expect(times(pending('2025-03-01'), planned)[1]).toBe('2037-02-02');
    // With no other card to renew, it is the one.
    expect(
      view(
        temporary('2019-01-01', '2023-12-31'),
        pending('2024-01-01', '2027-02-28'),
      ).renewedCards,
    ).toEqual([{ to: '2027-02-28' }]);
  });

  test('counts under the earlier nationality law too', () => {
    const request = {
      pendingApplication: '2026-03-01',
      permits: [pending('2020-01-10', '2023-05-31'), temporary('2023-06-01')],
    };
    expect(time(A, request)).toEqual(met);
    for (const filed of [
      request,
      {
        pendingApplication: '2026-06-01',
        permits: [pending('2015-01-10', '2023-05-31'), temporary('2023-06-01')],
      },
    ])
      expect(pathway(A, filed).assumptions.join()).toContain('（PD-743）');
    // Told with what else is open, here and under the current law.
    const trips = [trip('2022-01-01', '2022-02-01')];
    for (const pendingApplication of ['2026-03-01', '2026-06-01', undefined])
      expect(
        check(A, 'PT-A02', {
          pendingApplication,
          permits: [
            pending('2015-01-10', '2023-05-31'),
            temporary('2023-06-01'),
          ],
          trips,
        }),
      ).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: expect.arrayContaining(['PD-743']),
      });
  });

  test('is always the wait where the status rests on protection', () => {
    const applied = (
      permits: PtPermit[],
      longTerm: PtFullRequest['longTerm'] = {},
    ) => ({
      ...blank,
      permits,
      longTerm: {
        basis: 'international-protection' as const,
        qualifyingProtectionGranted: true,
        protectionContinuityVerified: true,
        protectionApplicationDate: '2023-03-01',
        ...longTerm,
      },
    });
    // Begun as a permit from before the application ends, it is no renewal.
    const [first, next] = [
      temporary('2022-01-01', '2023-12-31'),
      temporary('2024-07-01'),
    ];
    const granted = { protectionGrantedOn: '2024-06-10' };
    expect(
      time(
        C,
        applied([first, pending('2024-01-01', '2024-06-30'), next], granted),
      ),
    ).toEqual(['FUTURE', '2028-03-02']);
    expect(
      time(
        C,
        applied([first, temporary('2024-01-01', '2024-06-30'), next], granted),
      ),
    ).toEqual(['FUTURE', '2027-01-02']);
    // Begun after the grant, it does not end the wait.
    const unverified = {
      protectionContinuityVerified: false,
      protectionGrantedOn: '2023-05-20',
    };
    expect(
      time(C, applied([pending('2023-06-01', '2024-06-30'), next], unverified)),
    ).toEqual(['FUTURE', '2029-07-02']);
    // Once it is entered as one, no other permit is taken for that of the wait:
    // a renewal counts though it overlaps the card before it, and so does a
    // permit begun in the wait, without the day of the grant.
    const wait = pending('2023-05-01', '2024-06-30');
    const overlapping = [first, temporary('2023-12-10')];
    expect(time(C, applied(overlapping))).toEqual(['FUTURE', '2028-03-02']);
    expect(time(C, applied([...overlapping, wait]))).toEqual([
      'FUTURE',
      '2027-01-02',
    ]);
    const unsure = { protectionContinuityVerified: false };
    expect(time(C, applied([wait, next], unsure))).toEqual([
      'FUTURE',
      '2029-07-02',
    ]);
    const told = (permits: PtPermit[], longTerm = {}) =>
      check(C, 'PT-C01', {
        ...applied(permits, { ...unsure, ...longTerm }),
        renewal: { processedBetweenCards: false },
      })!.explanation;
    // That day is asked for only where it still changes something: without a
    // permit since, or for days without one after it.
    expect(told([wait, next])).toMatch(
      /^满足欧盟长期居民时间条件的最早递交日是 2029-07-02。居留连续性没有核实/,
    );
    const since2019 = { protectionApplicationDate: '2019-03-01' };
    const whole = pending('2019-06-01', '2024-06-30');
    for (const others of [
      [next],
      // One that ended while the wait went on leaves no day without a permit.
      [temporary('2020-01-01', '2021-12-31'), next],
    ])
      expect(told([whole, ...others], since2019)).toMatch(
        /^模拟日可能已经满足欧盟长期居民的时间条件，要看等候保护的时间算不算。能确定的最早日期是 2029-07-02。/,
      );
    expect(told([wait])).toMatch(/^最早可能是 2028-03-02，请把获得保护以后发/);
    const gap = [
      pending('2019-06-01', '2021-06-30'),
      temporary('2021-07-01', '2025-07-31'),
      temporary('2026-09-01'),
    ];
    expect(told(gap, since2019)).toMatch(
      /^模拟日可能已经满足欧盟长期居民的时间条件，请补答获得保护的日期。能确定的最早日期是 2031-09-02。/,
    );
    expect(
      told(gap, { ...since2019, protectionGrantedOn: '2021-06-15' }),
    ).toMatch(
      /^满足欧盟长期居民时间条件的最早递交日是 2031-09-02。居留连续性没有核实/,
    );
    // The question is there for the one with a gap alone, and only once the
    // renewal is known not to fill it.
    const asks = (permits: PtPermit[], processedBetweenCards?: boolean) =>
      ptAsksProtectionGrant({
        ...applied(permits, { ...unsure, ...since2019 }),
        renewal: { processedBetweenCards },
      });
    expect(asks(gap, false)).toBe(true);
    expect(asks(gap)).toBe(false);
    expect(asks([whole, next])).toBe(false);
    expect(asks([pending('2019-01-01', '2020-12-31'), next])).toBe(false);
  });
});

// Task 290: Lei 23/2007 applies to beneficiaries of protection and their
// families only to fill gaps (art. 4 n.º 2 b–c), and Lei 27/2008 art. 65 gives
// beneficiaries the rights of foreigners resident in Portugal. Neither says
// whether their permit is a temporary one.
describe('the permit issued for international protection', () => {
  const permit = (from: string, to?: string) =>
    card('international-protection', from, to);
  const temporary = (from: string, to?: string) => card('temporary', from, to);
  const times = (permits: PtPermit[]) =>
    [A, B, C].map((id) => time(id, { permits }));
  const why =
    '外国人法对国际保护受益人及其家属只作补充适用（art. 4 n.º 2 b、c），庇护法又让受益人享有在葡外国人的权利（Lei 27/2008 art. 65）；两部法律都没有写这种许可算不算临时居留许可（PD-744）。';

  test('counts for nationality and the EU status, not for certain for permanent residence', () => {
    const permits = [permit('2021-06-01', '2026-05-31'), permit('2026-06-01')];
    expect(times(permits)).toEqual([['FUTURE', '2031-06-02'], none, met]);
    expect(pathway(A, { permits }).assumptions.join()).toContain(
      '获得国际保护后的居留许可由庇护法规定（Lei 27/2008 art. 67）',
    );
    const { status, explanation, pendingDetails, sources } = check(
      B,
      'PT-B01',
      { permits },
    )!;
    expect(status).toBe('UNKNOWN');
    expect(explanation).toContain(
      `模拟日可能已经持临时居留许可满 5 年，要看获得国际保护后的居留许可算不算。${why}不算的话，现在还不满足。`,
    );
    expect(pendingDetails).toContain('PD-744');
    expect(sources.map(({ locator }) => locator)).toEqual(
      expect.arrayContaining([
        'art. 4 n.º 2 b)–c) (p31)',
        'Lei 27/2008 arts. 65, 67 (pp29–30)',
      ]),
    );
    // As before there was another way to enter it.
    expect(
      times([temporary('2021-06-01', '2026-05-31'), temporary('2026-06-01')]),
    ).toEqual([['FUTURE', '2031-06-02'], met, met]);
  });

  test('the date without it is given beside the possible one', () => {
    const reason = (...permits: PtPermit[]) =>
      check(B, 'PT-B01', { permits })!.explanation;
    const since = temporary('2025-01-01');
    expect(reason(permit('2020-01-01', '2024-12-31'), since)).toContain(
      `${why}不算的话，最早是 2030-01-02。`,
    );
    expect(reason(permit('2022-06-01', '2024-12-31'), since)).toBe(
      `持临时居留许可满 5 年的最早递交日是 2030-01-02。也可能提前到 2027-06-02，要看获得国际保护后的居留许可算不算。${why}`,
    );
    expect(reason(permit('2023-06-01'))).toBe(
      `最早可能是 2028-06-02，要看获得国际保护后的居留许可算不算。${why}不算的话，10 年内达不到。`,
    );
    // With the months after a card that ended, which have their own doubt.
    expect(
      reason(permit('2020-01-01', '2025-08-31'), permit('2025-12-01')),
    ).toContain(
      '要看获得国际保护后的居留许可算不算（另外居留卡到期后的时间也要算，PD-145）。',
    );
    // Where temporary residence is enough, it says nothing of this.
    expect(
      reason(permit('2015-01-01', '2016-12-31'), temporary('2017-01-01')),
    ).toBe('模拟日已持临时居留许可满 5 年。');
  });

  // Art. 85 n.º 2 a speaks of temporary permits, and the asylum law has its own
  // grounds for losing protection (Lei 27/2008 art. 41), with no such limit.
  test('whether time abroad may cancel it is unclear', () => {
    const risk = (permits: PtPermit[], ...trips: PtTrip[]) =>
      check(B, 'PT-B01-CANCELLATION-RISK', { permits, trips })!;
    const doubt = '；这一上限对获得国际保护后的居留许可是否适用不明，PD-744）';
    const early = trip('2022-01-01', '2022-09-01');
    const late = trip('2025-01-01', '2025-09-01');
    const own = [permit('2021-06-01', '2024-05-31'), permit('2024-06-01')];
    const over = risk(own, early);
    expect(over).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-146', 'PD-744'],
      explanation: expect.stringContaining(
        `2021-06-01 起的许可期内出境合计 242 天，许可可能被注销（不自动失效，不改变最早递交日${doubt}。`,
      ),
    });
    expect(over.sources.map(({ locator }) => locator)).toContain(
      'art. 4 n.º 2 b)–c) (p31)',
    );
    const planned = risk(own, trip('2027-03-01', '2027-12-01'));
    expect(planned.status).toBe('MET');
    expect(planned.explanation).toContain('许可可能被注销');
    expect(planned.explanation).toContain(doubt);
    expect(risk(own)).toMatchObject({
      status: 'MET',
      explanation: '按已录入的出境，没有达到上限。',
    });
    // Where the limit certainly applies, that permit is the one named.
    for (const permits of [
      [
        permit('2021-06-01', '2024-05-31'),
        temporary('2024-06-01', '2027-05-31'),
      ],
      [temporary('2021-06-01', '2024-05-31'), permit('2024-06-01')],
    ]) {
      const { from } = permits.find(({ kind }) => kind === 'temporary')!;
      const both = risk(permits, early, late);
      expect(both.status).toBe('NOT_MET');
      expect(both.explanation).toMatch(new RegExp(`^${from} 起的许可期内`));
      expect(both.explanation).not.toContain('是否适用不明');
    }
  });

  test('ends and is renewed like a card, under its own law', () => {
    const view = (kind: PtPermitKind) => {
      const permits = [
        card(kind, '2016-01-01', '2020-12-31'),
        card(kind, '2022-06-01', '2025-09-30'),
        card(kind, '2026-06-01', '2028-05-31'),
      ];
      const request = { ...blank, permits };
      const { renewedCards, columns } = evaluatePortugalFull(request);
      return {
        renewedCards,
        late: ptRenewedLate(request).map(({ from }) => from),
        lapsed: ptLapsedCard({ ...request, permits: permits.slice(0, 2) })?.to,
        nationality: columns[0].pathways[0].timeEarliestDate,
      };
    };
    expect(view('international-protection')).toEqual(view('temporary'));
    expect(view('temporary').renewedCards).toEqual([{ to: '2028-05-31' }]);
    // The renewal of temporary residence is not its way.
    for (const only of [
      permit('2024-01-01', '2027-03-31'),
      card('protection-pending', '2024-01-01', '2027-03-31'),
    ])
      expect(check(E, 'PT-E01', { permits: [only] })).toMatchObject({
        status: 'NOT_MET',
        explanation: expect.stringContaining('都不走这条路径。'),
      });
    expect(
      check(E, 'PT-E01', {
        permits: [permit('2024-01-01'), temporary('2023-01-01', '2027-03-31')],
      })!.explanation,
    ).toContain('常规窗口');
  });

  test('under the earlier nationality law there is no application to ask for', () => {
    const filed = (permits: PtPermit[]) =>
      check(A, 'PT-A02', { pendingApplication: '2026-03-01', permits })!;
    for (const only of [
      permit('2022-01-01'),
      card('protection-pending', '2022-01-01'),
    ])
      expect(filed([only])).toMatchObject({
        status: 'NOT_MET',
        explanation: expect.not.stringContaining('请填写这个日期再算'),
      });
    expect(filed([temporary('2022-01-01')]).explanation).toContain(
      '请填写这个日期再算',
    );
  });

  describe('where the status rests on protection', () => {
    const claim = (
      protectionApplicationDate: string,
      permits: PtPermit[],
      more: Partial<PtFullRequest> = {},
    ) => ({
      ...blank,
      permits,
      ...more,
      longTerm: {
        basis: 'international-protection' as const,
        qualifyingProtectionGranted: true,
        protectionContinuityVerified: false,
        protectionApplicationDate,
        ...more.longTerm,
      },
    });
    const c01 = (request: PtFullRequest) => check(C, 'PT-C01', request)!;

    test('ends the wait, so the day of the grant is not asked', () => {
      const applied = (protectionGrantedOn?: string) =>
        claim(
          '2019-03-01',
          [
            card('protection-pending', '2019-06-01', '2023-05-31'),
            permit('2023-06-01'),
          ],
          {
            trips: [trip('2021-05-01', '2022-01-10')],
            longTerm: {
              protectionContinuityVerified: true,
              protectionGrantedOn,
            },
          },
        );
      const untold = c01(applied());
      expect(time(C, applied())).toEqual(['FUTURE', '2028-06-02']);
      expect(untold.explanation).toContain(
        '获得保护以后的居留许可从 2023-06-01 起；这以前的等候时间算不算，法律没有写（PD-726），如果算，最早可能是 2027-01-11。',
      );
      expect(untold.explanation).not.toMatch(/请补答|请把/);
      expect(ptAsksProtectionGrant(applied())).toBe(false);
      for (const day of ['2019-03-01', '2023-05-20', '2024-01-01'])
        expect(c01(applied(day))).toEqual(untold);
    });

    // Granted on 2021-10-20: an ordinary card came first, then this permit.
    test('a card issued between the grant and this permit counts, so the day is asked', () => {
      const request = (protectionGrantedOn?: string) =>
        claim(
          '2020-03-01',
          [temporary('2021-11-01', '2021-12-31'), permit('2022-01-01')],
          { longTerm: { protectionGrantedOn } },
        );
      expect(ptAsksProtectionGrant(request())).toBe(true);
      expect(c01(request())).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          /^模拟日可能已经满足欧盟长期居民的时间条件，请补答获得保护的日期。能确定的最早日期是 2027-01-02。/,
        ),
      });
      // Which permit is the first since the grant is not known until then.
      expect(c01(request()).explanation).not.toContain(
        '获得保护以后的居留许可从',
      );
      expect(c01(request('2021-10-20')).status).toBe('MET');
      expect(c01(request('2021-11-01')).status).toBe('MET');
      // A later day leaves that card in the wait, and one after this permit
      // cannot be right.
      for (const day of ['2021-11-02', '2022-01-01', '2022-03-01']) {
        expect(c01(request(day)).status).toBe('UNKNOWN');
        expect(c01(request(day)).explanation).toContain(
          '获得保护以后的居留许可从 2022-01-01 起；',
        );
      }
      expect(ptTitleBeforeGrant(request('2022-01-01'))).toBeUndefined();
      const late = request('2022-03-01');
      for (const permits of [
        late.permits,
        [...late.permits, temporary('2024-01-01')],
      ])
        expect(ptTitleBeforeGrant({ ...late, permits })).toMatchObject({
          kind: 'international-protection',
          from: '2022-01-01',
        });
      // One begun the same day tells it as well.
      const together = claim('2020-03-01', [
        temporary('2022-01-01'),
        permit('2022-01-01'),
      ]);
      expect(ptAsksProtectionGrant(together)).toBe(false);
      expect(c01(together).explanation).toContain(
        '获得保护以后的居留许可从 2022-01-01 起；',
      );
      expect(c01(together).explanation).not.toContain('请补答');
    });

    test('a study permit from before it may come from after the grant too', () => {
      // It alone holds between two of these permits, at half time.
      const request = (protectionGrantedOn?: string) =>
        claim(
          '2019-03-01',
          [
            card('study', '2020-06-01'),
            permit('2020-09-01', '2024-08-31'),
            permit('2024-10-01'),
          ],
          { longTerm: { protectionGrantedOn } },
        );
      expect(c01(request('2020-05-20')).status).toBe('MET');
      expect(c01(request())).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          /^模拟日可能已经满足欧盟长期居民的时间条件，请补答获得保护的日期。能确定的最早日期是 2029-10-02。/,
        ),
      });
    });

    test('one from an earlier grant tells nothing of this claim', () => {
      const earlier = claim(
        '2019-03-01',
        [permit('2015-01-01', '2018-12-31'), temporary('2023-06-01')],
        { trips: [trip('2021-05-01', '2022-01-10')] },
      );
      expect(ptAsksProtectionGrant(earlier)).toBe(true);
      expect(time(C, earlier)).toEqual(none);
    });
  });
});

// Task 290: art. 85 n.º 2 a limits time abroad within the validity of each
// permit, and a renewal is another permit. Without the days of the renewals,
// every way they may have fallen counts, none longer than its law allows.
// Task 293: Lei 67/2003 is a law of its own. The foreigners law does not apply
// to beneficiaries (art. 4 n.º 2 b) and bars them from the EU status (art. 125
// n.º 2 b); whether their time counts once another permit follows is not said.
describe('the title for temporary protection', () => {
  const title = (from: string, to?: string) =>
    card('temporary-protection', from, to);
  const temporary = (from: string, to?: string) => card('temporary', from, to);
  const today = '2026-12-30';
  const first = title('2022-04-01', '2023-03-31');
  const work = temporary('2025-09-01', '2027-08-31');
  const at = (permits: PtPermit[], more: Partial<PtFullRequest> = {}) => ({
    simulationDate: today,
    permits,
    ...more,
  });
  const told = (id: string, rule: string, request: Partial<PtFullRequest>) =>
    check(id, rule, request)!.explanation;

  test('held still: nothing for certain, and no application on it', () => {
    const held = at([first]);
    for (const id of [A, B, C]) {
      expect(pathway(id, held).status, id).toBe('NOT_MET');
      expect(time(id, held), id).toEqual(none);
    }
    expect(told(A, 'PT-A02', held)).toBe(
      '按现有记录，10 年内达不到 10 年的合法居留。持临时保护证件的时间没有计入：国籍法没有写它算不算（PD-755）。',
    );
    expect(told(B, 'PT-B01', held)).toContain(
      '持临时保护证件的时间没有计入，持这种证件也不能申请永久居留（art. 4 n.º 2 b）；换成临时居留许可以后，以前的时间算不算没有写（PD-755）。',
    );
    expect(told(C, 'PT-C01', held)).toContain(
      '持临时保护证件的时间没有计入，持这种证件也不能申请欧盟长期居民（art. 125 n.º 2 b）；换成别的许可以后，以前的时间算不算没有写（PD-756）。',
    );
    // The record bars it, whatever is answered.
    for (const currentCategory of [undefined, 'qualifying'] as const)
      expect(
        check(C, 'PT-C01-CATEGORY', { ...held, longTerm: { currentCategory } }),
      ).toMatchObject({
        status: 'NOT_MET',
        explanation:
          '记录里评估日持的是临时保护证件，持这种证件不能申请欧盟长期居民（art. 125 n.º 2 b），要先换成别的居留许可。',
      });
    // From its first day to its last.
    for (const [simulationDate, status] of [
      ['2022-03-31', 'MET'],
      ['2022-04-01', 'NOT_MET'],
      ['2027-03-04', 'NOT_MET'],
      ['2027-03-05', 'MET'],
    ])
      expect(
        check(C, 'PT-C01-CATEGORY', {
          ...held,
          simulationDate,
          longTerm: { currentCategory: 'qualifying' },
        })!.status,
        simulationDate,
      ).toBe(status);
    // Extended for all at once, not renewed; nor cancelled for time abroad.
    expect(told(E, 'PT-E01', held)).toContain(
      '记录里评估日持的是临时保护证件。这种证件不用自己申请续期，由部长会议决议统一延长，现在到 2027-03-04',
    );
    expect(
      check(B, 'PT-B01-CANCELLATION-RISK', {
        ...held,
        trips: [trip('2024-01-01', '2024-12-01')],
      })!.status,
    ).toBe('MET');
    expect(evaluatePortugalFull({ ...blank, ...held })).not.toHaveProperty(
      'renewedCards',
    );
  });

  test('before another permit: that permit for certain, all of it perhaps', () => {
    const changed = at([first, work]);
    expect([A, B, C].map((id) => time(id, changed)[1])).toEqual([
      '2035-09-02',
      '2030-09-02',
      '2030-09-02',
    ]);
    expect(told(A, 'PT-A02', changed)).toContain(
      '也可能提前到 2032-04-02，要看持临时保护证件的时间算不算。国籍法说的合法居留，',
    );
    // A residence permit comes with it, under two names.
    expect(told(A, 'PT-A02', changed)).toContain(
      '给予临时保护就给予居留许可（Portaria 105-A/2022），都没有写这段时间算不算（PD-755）。',
    );
    expect(told(B, 'PT-B01', changed)).toContain(
      '部令（Portaria 105-A/2022）称为 autorização de residência provisória，gov.pt 称为 autorização de residência temporária；永久居留要求的是后一种（art. 80 n.º 1 a）。',
    );
    for (const [id, rule, law] of [
      [B, 'PT-B01', '外国人法不适用于临时保护受益人（art. 4 n.º 2 b）'],
      [C, 'PT-C01', '持这种证件的人不能申请（art. 125 n.º 2 b）'],
    ]) {
      expect(told(id, rule, changed)).toContain(
        `也可能提前到 2027-04-02，要看换证以前持临时保护证件的时间算不算。${law}`,
      );
      // Five years with it leave the day open, not met.
      const on = (simulationDate: string) =>
        check(id, rule, { ...changed, simulationDate })!;
      expect(on('2027-04-01').status).toBe('NOT_MET');
      expect(on('2027-04-02')).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          /^模拟日可能已经.*不算的话，最早是 2030-09-02。/,
        ),
      });
    }
    expect(check(C, 'PT-C01-CATEGORY', changed)!.status).toBe('UNKNOWN');
    // Time abroad interrupts it for the EU status alone.
    const away = { ...changed, trips: [trip('2024-01-10', '2024-08-20')] };
    expect(told(C, 'PT-C01', away)).toContain('也可能提前到 2029-08-21');
    expect(told(B, 'PT-B01', away)).toContain('也可能提前到 2027-04-02');
  });

  test('is valid to 2027-03-04 whatever the date on it, or to the next permit', () => {
    const possible = (...permits: PtPermit[]) =>
      /(?:提前到|最早可能是) (\S+?)，/.exec(
        told(B, 'PT-B01', at(permits)),
      )?.[1];
    for (const to of [undefined, '2023-03-31', '2025-08-31', '2027-03-04'])
      expect(possible(title('2022-04-01', to), work), to).toBe('2027-04-02');
    // The day after it ends, and one later.
    const next = (from: string) => temporary(from, '2029-12-31');
    expect(possible(first, next('2027-03-05'))).toBe('2027-04-02');
    expect(possible(first, next('2027-03-06'))).toBeUndefined();
    // Unless it says a later one.
    expect(
      possible(title('2022-04-01', '2028-03-04'), next('2027-06-01')),
    ).toBe('2027-06-01');
    expect(pathway(B, at([first])).assumptions.at(-1)).toContain(
      '临时保护证件上的日期早于 2027-03-04 的，按部长会议决议延长到那天计。它和别的居留许可不能同时持有，前一张算到后一张开始的前一天。欧盟已决定把临时保护再延到 2028-03-04，',
    );
    // That permit ends it for good: nothing fills the days after it.
    const gap = at(
      [
        first,
        temporary('2023-06-01', '2024-05-31'),
        temporary('2026-06-01', '2029-05-31'),
      ],
      { renewal: { processedBetweenCards: false } },
    );
    expect(told(B, 'PT-B01', gap)).toMatch(
      /^持临时居留许可满 5 年的最早递交日是 2031-06-02。持临时保护证件的时间没有计入，/,
    );
    // Five years are complete on it on 2027-03-02: still no application.
    const early = {
      permits: [title('2022-03-01')],
      simulationDate: '2027-03-03',
    };
    for (const [id, rule] of [
      [B, 'PT-B01'],
      [C, 'PT-C01'],
    ])
      expect(check(id, rule, early)!.status, id).toBe('NOT_MET');
  });

  // Until refugee status is granted, its holders stay under Lei 67/2003 (arts.
  // 19, 21 n.º 1), and to change to another regime they have to give it up.
  test('ends the permit before it, whatever the date on that one', () => {
    const before = [
      temporary('2019-03-01'),
      temporary('2019-03-01', '2027-08-31'),
      card('international-protection', '2019-03-01', '2027-08-31'),
      card('protection-pending', '2019-03-01'),
      card('protection-pending', '2019-03-01', '2027-08-31'),
    ];
    for (const earlier of before) {
      const label = `${earlier.kind} ${earlier.to}`;
      const held = at([earlier, first]);
      for (const id of [A, B, C])
        expect(time(id, held), `${label} ${id}`).toEqual(none);
      expect(
        evaluatePortugalFull({ ...blank, ...held }),
        label,
      ).not.toHaveProperty('renewedCards');
      // A permit since then counts on its own for certain.
      expect(time(B, at([earlier, first, work])), label).toEqual([
        'FUTURE',
        '2030-09-02',
      ]);
    }
    // Nor is any of it renewed under the foreigners law, or asked about.
    const replaced = at([temporary('2019-03-01', '2026-08-31'), first]);
    expect(check(E, 'PT-E01', replaced)).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringMatching(/^记录里评估日持的是临时保护证件。/),
    });
    expect(ptLapsedCard({ ...blank, ...replaced })).toBeUndefined();
    // Begun on the same day, another permit is the one held.
    const same = at([title('2020-03-01'), temporary('2020-03-01')]);
    expect(time(B, same)).toEqual(['MET', undefined]);
    expect(check(C, 'PT-C01-CATEGORY', same)!.status).toBe('UNKNOWN');
  });

  test('leaves no time after the card before it to apply in', () => {
    // Its right of residence would have run to 2027-03-31.
    const ended = temporary('2020-01-01', '2026-09-30');
    expect(check(B, 'PT-B01', at([ended]))!.status).toBe('UNKNOWN');
    const held = at([ended, title('2026-11-01')]);
    for (const [id, rule] of [
      [B, 'PT-B01'],
      [C, 'PT-C01'],
    ])
      expect(check(id, rule, held)!.status, id).toBe('NOT_MET');
    // Nor after the date on a card it replaced years before.
    const replaced = [temporary('2018-01-01', '2027-08-31'), first];
    const later = temporary('2028-01-01');
    expect(told(A, 'PT-A02', at([...replaced, later]))).toContain(
      '最早可能是 2028-10-31，要看持临时保护证件的时间算不算',
    );
  });

  test('is given up once protection has been granted', () => {
    const category = (longTerm: PtFullRequest['longTerm']) =>
      check(C, 'PT-C01-CATEGORY', at([first], { longTerm }))!.status;
    const granted = {
      basis: 'international-protection',
      qualifyingProtectionGranted: true,
      currentCategory: 'qualifying',
    } as const;
    expect(category(granted)).toBe('MET');
    expect(category({ ...granted, qualifyingProtectionGranted: false })).toBe(
      'NOT_MET',
    );
  });

  test('nationality may be applied for on it, if its time counts', () => {
    const request = at(
      [temporary('2019-03-01', '2022-02-28'), title('2022-03-01')],
      {
        route: 'cplp',
      },
    );
    expect(check(A, 'PT-A02', request)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-140', 'PD-141', 'PD-142', 'PD-755'],
      explanation: expect.stringMatching(
        /^模拟日可能已经有 7 年合法居留，要看持临时保护证件的时间算不算。.*不算的话，现在还不满足。/,
      ),
    });
    // An application made before the law changed, on five years.
    expect(
      told(A, 'PT-A02', { ...request, pendingApplication: '2026-05-01' }),
    ).toContain('递交时的 5 年合法居留待确认（计入临时保护的时间，PD-755）。');
  });

  test('stands beside the other uncertain time', () => {
    // The card before it ended weeks earlier, and a refugee's permit follows.
    const after = at([temporary('2020-01-01', '2021-12-31'), first, work]);
    for (const [id, rule, pd] of [
      [A, 'PT-A02', 'PD-755'],
      [B, 'PT-B01', 'PD-755'],
      [C, 'PT-C01', 'PD-756'],
    ])
      expect(told(id, rule, { ...after, simulationDate: today }), id).toContain(
        `（另外计入临时保护的时间，${pd}）`,
      );
    const refugee = at([first, card('international-protection', '2024-06-01')]);
    expect(told(B, 'PT-B01', refugee)).toContain(
      '最早可能是 2027-04-02，要看获得国际保护后的居留许可算不算（另外计入临时保护的时间，PD-755）。',
    );
    expect(time(C, refugee)).toEqual(['FUTURE', '2029-06-02']);
    expect(told(C, 'PT-C01', refugee)).toContain('也可能提前到 2027-04-02');
  });
});

describe('time abroad across renewals', () => {
  const risk = (
    simulationDate: string,
    permits: PtPermit[],
    ...trips: PtTrip[]
  ) =>
    check(B, 'PT-B01-CANCELLATION-RISK', { simulationDate, permits, trips })!;
  const none = { status: 'MET', explanation: '按已录入的出境，没有达到上限。' };
  const temporary = (from: string, to?: string) => card('temporary', from, to);
  const golden = (from: string, to?: string) => card('golden-visa', from, to);
  const cited = ({ sources }: { sources: { locator: string }[] }) =>
    sources.map(({ locator }) => locator);
  const settle =
    '填上续期卡的起止日，换卡的日子就确定了；没有换过的，填上这张的到期日。';

  test('across the renewal of a first card left without its end', () => {
    // Two years at most (art. 75 n.º 1), so it was renewed by 2026-01-01.
    const first = temporary('2024-01-01');
    const away = trip('2025-10-01', '2026-04-03');
    const open = risk('2026-06-01', [first], away);
    expect(open).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-146'],
    });
    expect(open.explanation).toContain(
      `2024-01-01 起的许可到模拟日可能已经换过卡，哪天换的没有填。按不同的换卡日算，一张许可期内最多可能出境 183 天，许可可能被注销（不自动失效，不改变最早递交日）。${settle}`,
    );
    expect(cited(open)).toEqual(
      expect.arrayContaining([
        'Lei 23/2007 art. 75(1), p65',
        'art. 107 n.º 1 (p82)',
        'DL 85-B/2025 art. 2(1), p2',
      ]),
    );
    // So does the end of the card, where it was not renewed.
    expect(
      risk('2026-06-01', [temporary('2024-01-01', '2026-12-31')], away).status,
    ).toBe('NOT_MET');
    // Entered, the renewal settles it either way.
    for (const [renewal, status] of [
      ['2026-01-01', 'MET'],
      ['2025-10-01', 'NOT_MET'],
    ])
      expect(
        risk('2026-06-01', [first, temporary(renewal)], away).status,
        renewal,
      ).toBe(status);
  });

  test('over the years a golden visa is taken as renewed', () => {
    const away = [
      trip('2027-02-01', '2027-07-05'),
      trip('2030-06-10', '2030-11-05'),
    ];
    const renewed = {
      ...golden('2025-01-01', '2034-12-31'),
      recordedTo: '2026-12-31',
    };
    // 301 days in all, but no two years hold both (art. 90-A n.º 2).
    expect(risk('2031-01-03', [renewed], ...away)).toMatchObject(none);
    const each = ['2025', '2027', '2029', '2031'].map((year) =>
      golden(`${year}-01-01`, `${Number(year) + 1}-12-31`),
    );
    expect(risk('2031-01-03', each, ...away)).toMatchObject(none);
    // Two years that may hold both leave it open.
    expect(
      risk('2031-01-03', [renewed], trip('2028-11-10', '2029-04-10'), away[1]),
    ).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining('最多可能出境 297 天'),
    });
  });

  test('after the day the law last extended cards to', () => {
    // SRC-546 art. 2 n.º 1: a card that ended by 2025-06-30, to 2025-10-15.
    const old = temporary('2022-04-01');
    expect(
      risk('2026-12-20', [old], trip('2026-05-01', '2026-12-05')),
    ).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining('最多可能出境 217 天'),
    });
    // Until then it may still be the first card, and is taken as that.
    const away = trip('2024-05-01', '2024-12-05');
    for (const [day, status] of [
      ['2025-10-15', 'NOT_MET'],
      ['2025-10-16', 'UNKNOWN'],
    ])
      expect(risk(day, [old], away).status, day).toBe(status);
    // One that had ended before 2020-02-22 was not extended.
    expect(
      risk(
        '2021-06-01',
        [temporary('2018-02-23')],
        trip('2018-05-01', '2019-01-10'),
      ).status,
    ).toBe('NOT_MET');
    expect(
      risk(
        '2021-06-01',
        [temporary('2018-02-22')],
        trip('2018-05-01', '2019-01-10'),
      ).status,
    ).toBe('UNKNOWN');
    // One permit can hold more than its own years that way.
    const apart = [
      trip('2020-01-10', '2020-06-01'),
      trip('2025-05-01', '2025-09-20'),
    ];
    const status = (from: string) =>
      risk('2026-06-01', [temporary(from)], ...apart).status;
    expect(status('2019-06-01')).toBe('UNKNOWN');
    const later = apart.map(({ departed, returned }) =>
      trip(
        `${Number(departed.slice(0, 4)) + 7}${departed.slice(4)}`,
        `${Number(returned.slice(0, 4)) + 7}${returned.slice(4)}`,
      ),
    );
    expect(
      risk('2033-06-01', [temporary('2026-06-01')], ...later),
    ).toMatchObject(none);
  });

  // Task 293: DL 85-B/2025 kept cards that ended in its range valid to
  // 2025-10-15, but does not say whether art. 85 n.º 2 counts that time.
  describe('after the date on a card a decree extended', () => {
    const today = '2026-12-30';
    // Nine weeks away every summer.
    const summers = [2021, 2022, 2023, 2024, 2025, 2026].map((year) =>
      trip(`${year}-07-01`, `${year}-09-02`),
    );
    const old = temporary('2021-06-01', '2024-05-31');

    test('counts only perhaps, and both sums are told', () => {
      const next = temporary('2025-09-10', '2028-09-09');
      const open = risk(today, [old, next], ...summers);
      expect(open).toMatchObject({
        status: 'UNKNOWN',
        explanation:
          '2021-06-01 起的许可，按卡面日期（2024-05-31 到期）算，期内出境 186 天，没有达到上限；法令延长了它的效力（DL 85-B/2025），算到新卡开始前一天（2025-09-09）是 310 天，许可可能被注销（不自动失效，不改变最早递交日）。延长的时间算不算许可的有效期，法律没有写（PD-146）。 (PD-146)',
      });
      expect(cited(open)).toContain('DL 85-B/2025 art. 2(1), p2');
      // Without a newer card, to the day the decree set.
      const alone = check(B, 'PT-B01-CANCELLATION-RISK', {
        simulationDate: today,
        permits: [old],
        trips: summers,
        locale: 'en',
      })!;
      expect(alone.explanation).toBe(
        'By the date on the card (2024-05-31), you were abroad 186 days during the permit from 2021-06-01, within the limits. A decree kept it valid for longer (DL 85-B/2025): counted to the end of that time (2025-10-15), it is 310 days, and the permit may then be cancelled (it does not lapse by itself, and the earliest application date is unchanged). The law does not say whether that time is part of the permit’s validity (PD-146). (PD-146)',
      );
      // Between the fewest and the most days eight months can have.
      const band = trip('2024-07-01', '2024-08-28');
      expect(risk(today, [old], ...summers.slice(0, 3), band)).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining('是 243 天，许可可能被注销'),
      });
      // Renewed soon after, nothing is added.
      expect(
        risk(today, [old, temporary('2024-06-20')], ...summers),
      ).toMatchObject(none);
      // Too long by the card alone, the permit may be cancelled all the same.
      const long = risk(today, [old, next], trip('2022-01-01', '2022-10-01'));
      expect(long.status).toBe('NOT_MET');
      expect(cited(long)).not.toContain('DL 85-B/2025 art. 2(1), p2');
    });

    test('six months away at once are named as such', () => {
      const away = trip('2024-10-01', '2025-05-20');
      expect(risk(today, [old], away)).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(
          '期内出境 0 天，没有达到上限；法令延长了它的效力（DL 85-B/2025），算到延长的止日（2025-10-15）是 230 天，其中一次满 6 个月，许可可能被注销',
        ),
      });
      // Only so far as the simulation date, and to 2025-10-15.
      expect(risk('2025-03-31', [old], away)).toMatchObject(none);
      expect(risk('2025-04-01', [old], away).status).toBe('UNKNOWN');
      const after = (returned: string) =>
        risk(today, [old], trip('2025-04-15', returned)).status;
      expect(after('2025-10-16')).toBe('UNKNOWN');
      expect(after('2025-10-15')).toBe('MET');
    });

    test('for cards that ended in its range alone', () => {
      const early = trip('2020-03-10', '2020-10-01');
      const late = trip('2025-03-01', '2025-09-20');
      for (const [to, away, status] of [
        ['2020-02-21', early, 'MET'],
        ['2020-02-22', early, 'UNKNOWN'],
        ['2025-06-30', late, 'UNKNOWN'],
        ['2025-07-01', late, 'MET'],
      ] as const)
        expect(
          risk(today, [temporary(`${+to.slice(0, 4) - 2}-08-01`, to)], away)
            .status,
          to,
        ).toBe(status);
      // Nor for one a comparison takes as renewed on that day, or to one.
      const renewed = { ...old, recordedTo: old.to };
      for (const to of [undefined, '2025-05-31'])
        expect(
          risk(
            '2025-09-30',
            [{ ...renewed, to }],
            trip('2024-03-01', '2024-08-20'),
            trip('2025-06-10', '2025-09-20'),
          ),
          to,
        ).toMatchObject(none);
      expect(
        risk('2025-06-30', [old], trip('2024-03-01', '2024-09-20')).status,
      ).toBe('UNKNOWN');
    });

    test('a golden visa keeps its own doubt', () => {
      const { explanation } = risk(
        today,
        [golden('2021-06-01', '2023-05-31')],
        trip('2023-06-10', '2024-06-10'),
      );
      expect(explanation).toContain(
        '（不自动失效，不改变最早递交日；这一上限对黄金签证是否适用不明，PD-146）。延长的时间算不算',
      );
    });
  });

  // How long a permit lasts at most, and where that is read.
  test.each<[PtPermitKind, string | undefined, string, string]>([
    ['temporary', undefined, '2027-12-31', 'Lei 23/2007 art. 75(1), p65'],
    // A renewal, where another runs up to it, but not after a gap.
    ['temporary', '2025-12-31', '2028-12-31', 'Lei 23/2007 art. 75(1), p65'],
    ['temporary', '2025-12-30', '2027-12-31', 'Lei 23/2007 art. 75(1), p65'],
    // A secondary school student's, new or renewed: the form has one kind.
    ['study', undefined, '2026-12-31', 'art. 92 n.º 2 (p76)'],
    ['study', '2025-12-31', '2026-12-31', 'art. 92 n.º 2 (p76)'],
    ['golden-visa', undefined, '2027-12-31', 'art. 90-A n.º 2 (p72)'],
    // Under subsidiary protection: refugees have five, and the form one kind.
    ...([undefined, '2025-12-31'] as const).map(
      (before): [PtPermitKind, string | undefined, string, string] => [
        'international-protection',
        before,
        '2028-12-31',
        'Lei 27/2008 art. 67 n.º 2 (p29)',
      ],
    ),
  ])('%s, after one to %s: one permit to %s', (kind, before, end, source) => {
    const permits = [
      ...(before ? [card(kind, '2024-06-01', before)] : []),
      card(kind, '2026-01-01'),
    ];
    const away = trip('2026-02-01', '2026-10-20');
    const last = risk(end, permits, away);
    expect(last.explanation).toContain(
      '2026-01-01 起的许可期内出境合计 260 天',
    );
    const next = risk(addDays(end, 1), permits, away);
    expect(next.status).toBe('UNKNOWN');
    expect(next.explanation).toContain(
      '2026-01-01 起的许可到模拟日可能已经换过卡',
    );
    expect(cited(next)).toContain(source);
    if (kind === 'temporary' || kind === 'study')
      expect(last.status).toBe('NOT_MET');
  });

  test('a permit may last longer than the first of its kind does for certain', () => {
    // In higher education three years, and so may a relative's first permit.
    const [one, two] = [
      trip('2026-03-01', '2026-07-10'),
      trip('2028-08-01', '2028-12-10'),
    ];
    for (const kind of ['study', 'temporary'] as const) {
      const open = [card(kind, '2026-01-01')];
      expect(risk('2030-01-01', open, one, two).status, kind).toBe('UNKNOWN');
      expect(
        risk('2030-01-01', open, one, trip('2029-07-15', '2029-11-23')),
        kind,
      ).toMatchObject(none);
    }
    // A refugee's five.
    const protection = [card('international-protection', '2026-01-01')];
    expect(
      risk('2032-06-01', protection, one, trip('2030-08-01', '2030-12-10'))
        .status,
    ).toBe('UNKNOWN');
    expect(
      risk('2032-06-01', protection, one, trip('2031-07-15', '2031-11-23')),
    ).toMatchObject(none);
    // From its first day, here one abroad: 11, 169 and 62 days.
    expect(
      risk(
        '2029-06-01',
        [temporary('2026-01-01')],
        trip('2025-12-21', '2026-01-12'),
        trip('2028-02-01', '2028-07-20'),
        trip('2028-10-01', '2028-12-03'),
      ),
    ).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining('最多可能出境 242 天'),
    });
  });

  test('for protection, a permit from three years on may be another', () => {
    const permits = [card('international-protection', '2023-01-10')];
    const away = trip('2025-10-15', '2026-05-15');
    const open = risk('2026-12-01', permits, away);
    expect(open).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-146', 'PD-744'],
    });
    expect(open.explanation).toContain(
      `2023-01-10 起的许可到模拟日可能已经换过卡，哪天换的没有填。按不同的换卡日算，一张许可期内最多可能出境 211 天，许可可能被注销（不自动失效，不改变最早递交日；这一上限对获得国际保护后的居留许可是否适用不明，PD-744）。${settle}`,
    );
    expect(cited(open)).toEqual(
      expect.arrayContaining([
        'Lei 27/2008 art. 67 n.º 2 (p29)',
        'Lei 27/2008 art. 67 n.º 1 (p29)',
      ]),
    );
    expect(
      risk(
        '2026-12-01',
        [...permits, card('international-protection', '2026-01-10')],
        away,
      ),
    ).toMatchObject(none);
  });

  const astride = trip('2026-10-01', '2027-04-03');

  test.each<PtPermitKind>([
    'temporary',
    'study',
    'golden-visa',
    'international-protection',
  ])('%s: counts apart on each side of a date entered', (kind) => {
    const first = card(kind, '2024-01-01', '2026-12-31');
    const entered = [first, card(kind, '2027-01-01')];
    // As a comparison leaves it once the card is taken as renewed.
    const renewed = { ...first, to: undefined, recordedTo: '2026-12-31' };
    const long = trip('2027-06-01', '2028-01-20');
    for (const [day, ...trips] of [
      ['2032-04-04', astride],
      ['2027-12-20', astride, long],
      ['2028-11-01', astride, long],
      ['2033-04-04', astride, long],
    ] as [string, ...PtTrip[]][])
      expect(risk(day, [renewed], ...trips)).toEqual(
        risk(day, entered, ...trips),
      );
    expect(risk('2032-04-04', [renewed], astride)).toMatchObject(none);
    expect(risk('2027-12-20', [renewed], astride, long).explanation).toContain(
      '2027-01-01 起的许可期内出境合计',
    );
    // The projections add the renewal as a permit of its own.
    expect(risk('2026-12-01', [first], astride)).toMatchObject(none);
  });

  const summers = (from: number, to: number, returned: string) =>
    Array.from({ length: to - from + 1 }, (_, i) =>
      trip(`${from + i}-06-01`, `${from + i}-${returned}`),
    );

  test('years of short absences add up only within one permit', () => {
    const spread = summers(2027, 2035, '08-15');
    expect(
      risk('2036-06-01', [temporary('2026-01-01')], ...spread),
    ).toMatchObject(none);
    // As entered, a card with both its dates is one.
    expect(
      risk('2036-06-01', [temporary('2026-01-01', '2036-05-31')], ...spread)
        .status,
    ).toBe('NOT_MET');
  });

  test('a forecast tells a renewal on a day known from a later one', () => {
    const held = temporary('2025-01-01', '2026-12-31');
    expect(
      risk('2026-12-01', [held], ...summers(2027, 2033, '08-15')),
    ).toMatchObject(none);
    // Enough within the first renewal, which can last to 2029-12-31.
    expect(
      risk('2026-12-01', [held], ...summers(2027, 2029, '09-15')).explanation,
    ).toBe(
      '按已录入的计划出境，2027-01-01 起的许可期内出境在 2029-07-06 达到上限，许可可能被注销（不自动失效，不改变最早递交日）。',
    );
    const after = risk(
      '2026-12-01',
      [held],
      trip('2030-02-01', '2030-07-01'),
      trip('2031-02-01', '2031-07-01'),
    );
    expect(after.status).toBe('MET');
    expect(after.explanation).toBe(
      '按已录入的计划出境，到 2031-05-08 一张许可期内的出境可能达到上限，许可可能被注销（不自动失效，不改变最早递交日）。2027-01-01 起的许可到时可能已经换过卡，要看是哪天换的。',
    );
    expect(cited(after)).toContain('Lei 23/2007 art. 75(1), p65');
    // Both at once, each told for its own day.
    expect(
      risk(
        '2027-12-01',
        [temporary('2026-01-01')],
        trip('2027-01-01', '2027-05-01'),
        trip('2027-06-01', '2027-10-03'),
        trip('2029-02-01', '2029-05-01'),
      ),
    ).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringMatching(
        /^2026-01-01 起的许可期内出境合计 242 天，许可可能被注销.*按已录入的计划出境，到 2029-02-\d\d 一张许可期内的出境可能达到上限/,
      ),
    });
  });
});

describe('the renewal period', () => {
  const window = (
    simulationDate: string,
    request: Partial<PtFullRequest> = {},
  ) =>
    pathway(D, { simulationDate, permits: goldenVisa, ...request })
      .renewalWindow;
  const open = { from: '2027-03-16', to: '2027-05-15' };

  test('of a golden visa: from 90 to 30 days before the date on the card', () => {
    expect(window('2026-12-26')).toEqual(open);
    expect(window('2027-05-15')).toEqual(open);
    expect(window('2027-05-16')).toBeUndefined();
  });

  test('of a golden visa: only a stay over by then can close it', () => {
    // The period from 2026-06-15 runs past the renewal: it has its days on
    // 2027-04-12, on 2027-05-16 or not at all.
    for (const returned of ['2027-04-01', '2027-05-05', '2028-12-01']) {
      const trips = [trip('2026-06-16', returned)];
      expect(window('2026-12-26', { trips }), returned).toEqual(open);
      expect(window('2027-04-20', { trips }), returned).toEqual(open);
      expect(time(B, { permits: goldenVisa, trips }), returned).toEqual([
        'FUTURE',
        '2028-06-16',
      ]);
    }
    // The one from 2024-06-15 is over with two days.
    const trips = [trip('2024-06-16', '2026-06-20')];
    expect(window('2026-12-26', { trips })).toBeUndefined();
    expect(time(B, { permits: goldenVisa, trips })).toEqual(none);
  });

  test('of a golden visa: a stay to be confirmed leaves the renewal open', () => {
    const trips = [trip('2026-06-16', '2027-05-05')];
    const on = (simulationDate: string) => {
      const path = pathway(D, { permits: goldenVisa, trips, simulationDate });
      const status = (id: string) =>
        path.checks.find((item) => item.id === id)?.status;
      return [
        path.status,
        path.timeStatus,
        path.timeEarliestDate,
        status('PT-D07-WINDOW'),
        status('PT-D07-STAY'),
      ];
    };
    expect(on('2026-12-26')).toEqual([
      'UNKNOWN',
      'FUTURE',
      '2027-03-16',
      'NOT_MET',
      'UNKNOWN',
    ]);
    expect(on('2027-04-20')).toEqual([
      'UNKNOWN',
      'UNKNOWN',
      undefined,
      'MET',
      'UNKNOWN',
    ]);
  });

  test.each(['filedOn', 'receiptIssuedOn', 'paymentProofIssuedOn'] as const)(
    'of a golden visa: over once filed (%s)',
    (key) => {
      const renewal = { [key]: '2027-04-10' };
      expect(window('2027-04-15', { renewal })).toBeUndefined();
    },
  );

  test('of a golden visa: only with the investment kept', () => {
    const kept = { maintenance: 'maintained' } as const;
    expect(window('2026-12-26', { investment: kept })).toEqual(open);
    for (const investment of [
      { maintenance: 'ended' },
      { investmentReview: 'barred' },
    ] as const)
      expect(window('2026-12-26', { investment })).toBeUndefined();
  });

  test('of a golden visa: needs the date on the card, and the renewal', () => {
    expect(
      window('2026-12-26', { permits: [card('golden-visa', '2025-06-15')] }),
    ).toBeUndefined();
    // The card is still to come.
    expect(
      window('2024-06-15', {
        permits: [goldenVisa[1]],
        investment: { operation: 'renew' },
      }),
    ).toBeUndefined();
    expect(
      window('2026-12-26', { investment: { operation: 'grant' } }),
    ).toBeUndefined();
    expect(window('2026-12-26', { route: 'eu' })).toBeUndefined();
  });

  test('of a golden visa: not before the card begins', () => {
    // Ninety days before 2026-07-30 is 2026-05-01.
    const permits = [
      card('golden-visa', '2024-05-14', '2026-05-13'),
      card('golden-visa', '2026-05-14', '2026-07-30'),
    ];
    expect(window('2026-05-20', { permits })).toEqual({
      from: '2026-05-14',
      to: '2026-06-30',
    });
    const [periodCheck] = pathway(D, {
      simulationDate: '2026-05-20',
      permits,
    }).checks;
    expect(periodCheck.explanation).toContain('2026-05-14 至 2026-06-30');
    // Thirty days or less leave no day for it.
    const brief = {
      simulationDate: '2026-05-20',
      permits: [
        card('golden-visa', '2024-05-14', '2026-05-13'),
        card('golden-visa', '2026-05-14', '2026-06-12'),
      ],
    };
    expect(pathway(D, brief).renewalWindow).toBeUndefined();
    expect(check(D, 'PT-D07-WINDOW', brief)).toMatchObject({
      status: 'UNKNOWN',
      title: '在续期期间内（最晚 2026-05-13）',
    });
    expect(check(D, 'PT-D07-WINDOW', brief)?.explanation).toContain(
      '而这张许可 2026-05-14 才生效，没有一天可以按时递交；按所填答案还没有递交，能不能续以 AIMA 的决定为准。',
    );
    // Late whenever it was filed, so a receipt leaves nothing open there.
    const received = { ...brief, renewal: { receiptIssuedOn: '2026-05-18' } };
    expect(check(D, 'PT-D07-WINDOW', received)?.explanation).toContain(
      '没有一天可以按时递交，能不能续以 AIMA 的决定为准。',
    );
    expect(pathway(B, received).assumptions.at(-1)).toContain(
      '黄金签证没有在期限内申请续期，',
    );
    const [, , , ahead] = evaluatePortugal({
      ...blank,
      permits: [card('golden-visa', '2027-02-01', '2027-02-20')],
    }).pathways;
    expect(ahead).toMatchObject({ id: D, status: 'UNKNOWN' });
    expect(ahead.renewalWindow).toBeUndefined();
    // A date from before it belongs to the renewal of the card before.
    expect(
      window('2026-05-20', { permits, renewal: { filedOn: '2026-05-05' } }),
    ).toBeDefined();
  });

  test('of an ordinary permit', () => {
    const permits = [card('temporary', '2024-03-01', '2027-02-28')];
    const renewal = (
      simulationDate: string,
      request: Partial<PtFullRequest> = {},
    ) => pathway(E, { simulationDate, permits, ...request }).renewalWindow;
    const days = { from: '2026-11-30', to: '2027-01-29' };
    // It opened before the simulation date.
    expect(renewal('2026-12-26')).toEqual(days);
    expect(renewal('2026-08-01')).toEqual(days);
    expect(renewal('2027-01-30')).toBeUndefined();
    // Filed once any of the three dates falls within it, by the assessment.
    for (const key of [
      'filedOn',
      'receiptIssuedOn',
      'paymentProofIssuedOn',
    ] as const) {
      const filed = (date: string) =>
        renewal('2026-12-26', { renewal: { [key]: date } });
      expect(filed('2026-11-30'), key).toBeUndefined();
      expect(filed('2026-12-26'), key).toBeUndefined();
      expect(filed('2026-11-29'), key).toEqual(days);
      expect(filed('2026-12-27'), key).toEqual(days);
    }
    // Not before a card of less than ninety days begins, nor by a receipt for
    // the card before it.
    const short = {
      permits: [
        card('temporary', '2024-11-01', '2026-10-31'),
        card('temporary', '2026-11-01', '2027-01-15'),
      ],
    };
    const late = { from: '2026-11-01', to: '2026-12-16' };
    expect(renewal('2026-11-20', short)).toEqual(late);
    expect(
      renewal('2026-11-20', {
        ...short,
        renewal: { receiptIssuedOn: '2026-10-20' },
      }),
    ).toEqual(late);
    expect(
      check(E, 'PT-E01', { simulationDate: '2026-11-20', ...short })
        ?.explanation,
    ).toContain('2026-11-01 至 2026-12-16');
    // One of thirty days or less leaves no day for it, even planned ahead.
    const brief = [card('temporary', '2027-02-01', '2027-02-20')];
    expect(renewal('2027-02-02', { permits: brief })).toBeUndefined();
    expect(
      check(E, 'PT-E01', { simulationDate: '2027-02-02', permits: brief })
        ?.explanation,
    ).toContain(
      '续期最晚 2027-01-21 递交，而这张许可 2027-02-01 才生效，没有一天可以按时递交；按所填答案还没有递交，能不能续以 AIMA 的决定为准。逾期申请的，',
    );
    // Late whenever it was filed, so a receipt leaves nothing open there.
    expect(
      check(E, 'PT-E01', {
        simulationDate: '2027-02-02',
        permits: brief,
        renewal: { receiptIssuedOn: '2027-02-02' },
      })?.explanation,
    ).toContain(
      '没有一天可以按时递交，能不能续以 AIMA 的决定为准。逾期申请的，',
    );
    expect(
      renewal('2026-12-26', {
        permits: [...permits, ...brief],
        renewal: { filedOn: '2027-02-05' },
      }),
    ).toBeUndefined();
    expect(renewal('2026-12-26', { permits: [] })).toBeUndefined();
    expect(
      renewal('2026-12-26', { permits: [card('temporary', '2024-03-01')] }),
    ).toBeUndefined();
    expect(renewal('2026-12-26', { route: 'eea' })).toBeUndefined();
  });

  test('of a permit that cannot be renewed: none', () => {
    const ordinary = [card('temporary', '2024-03-01', '2027-02-28')];
    const has = (request: Partial<PtFullRequest>) => [
      'renewalWindow' in pathway(D, { permits: goldenVisa, ...request }),
      'renewalWindow' in pathway(E, { permits: ordinary, ...request }),
    ];
    for (const request of [
      { renewal: { residencePermitCancelled: true } },
      { residence: { statusCancellation: 'barred' } },
      { renewal: { servingSentence: true, expulsionOrdered: true } },
    ] as const)
      expect(has(request), JSON.stringify(request)).toEqual([false, false]);
    for (const request of [
      {
        renewal: { residencePermitCancelled: false },
        residence: { statusCancellation: 'pending' },
      },
      { renewal: { servingSentence: true, expulsionOrdered: false } },
      { renewal: { servingSentence: true } },
    ] as const)
      expect(has(request), JSON.stringify(request)).toEqual([true, true]);
  });
});

// Task 296: the summary of a result shows the first sentence alone.
const cancelledPermit = {
  zh: '按所填答案，许可已被注销，不能续期：注销后证件要收回（art. 85 n.º 5）。',
  en: 'By your answer the permit has been cancelled, so it cannot be renewed: its card is seized (art. 85 n.º 5).',
  cited: 'Lei 62/2026 art. 4 (art. 85 n.º 5, p9)',
  ordinary: ['PT-E01'],
  golden: 'PT-D08',
};
test.each([
  [
    'cancelled, by the question on the renewal',
    { renewal: { residencePermitCancelled: true } },
    cancelledPermit,
  ],
  [
    'cancelled, by the finding',
    { residence: { statusCancellation: 'barred' } },
    cancelledPermit,
  ],
  [
    'of someone serving a sentence whose expulsion has been ordered',
    { renewal: { servingSentence: true, expulsionOrdered: true } },
    {
      zh: '按所填答案，正在服刑并已被判附加驱逐，不能续期（art. 79 n.º 1）。',
      en: 'By your answers you are serving a sentence and your expulsion has been ordered, so the permit cannot be renewed (art. 79 n.º 1).',
      cited: 'art. 79 n.º 1 (p67)',
      ordinary: ['PT-E01', 'PT-E05'],
      golden: 'PT-D08-CRIME',
    },
  ],
] satisfies [string, Partial<PtFullRequest>, typeof cancelledPermit][])(
  'a permit %s is said first not to be renewed',
  (_, answer, told) => {
    // In the renewal window, and after it.
    for (const [to, window] of [
      ['2027-02-28', 'MET'],
      ['2026-06-30', 'UNKNOWN'],
    ]) {
      const ordinary = { permits: [card('temporary', '2024-07-01', to)] };
      const golden = { permits: [card('golden-visa', '2024-07-01', to)] };
      for (const [id, rule, permits] of [
        ...told.ordinary.map((rule) => [E, rule, ordinary] as const),
        [D, told.golden, golden] as const,
      ]) {
        expect(check(id, rule, { ...permits, ...answer })).toMatchObject({
          status: 'NOT_MET',
          explanation: told.zh,
          sources: expect.arrayContaining([
            { srcId: 'SRC-123', locator: told.cited },
          ]),
        });
        expect(
          check(id, rule, { ...permits, ...answer, locale: 'en' })!.explanation,
        ).toBe(told.en);
        expect(check(id, rule, permits)!.explanation).not.toContain('不能续期');
      }
      // Ahead of the other conditions, for the summary folds the later ones.
      const conditions = (request: Partial<PtFullRequest>) =>
        pathway(D, request)
          .checks.map(({ id }) => id)
          .filter((id) => !id.startsWith('PT-D07-'));
      const usual = conditions(golden);
      expect(usual[0]).toBe('PT-D02');
      expect(conditions({ ...golden, ...answer })).toEqual([
        told.golden,
        ...usual.filter((id) => id !== told.golden),
      ]);
      // The dates keep their status, and send no one to apply.
      const dates = check(D, 'PT-D07-WINDOW', { ...golden, ...answer })!;
      expect(dates.status).toBe(window);
      expect(dates.explanation).toContain(`${told.zh}这一项只核对日期。`);
      expect(dates.sources.map(({ srcId }) => srcId)).not.toContain('SRC-878');
      expect(
        check(D, 'PT-D07-STAY', { ...golden, ...answer })!.explanation,
      ).not.toContain('不能续期');
    }
  },
);

test('a permit both cancelled and held by someone to be expelled is said to be cancelled', () => {
  const both = {
    renewal: {
      residencePermitCancelled: true,
      servingSentence: true,
      expulsionOrdered: true,
    },
  };
  const permits = [card('temporary', '2024-07-01', '2027-02-28')];
  expect(check(E, 'PT-E01', { permits, ...both })!.explanation).toBe(
    cancelledPermit.zh,
  );
  const golden = pathway(D, { permits: goldenVisa, ...both }).checks;
  expect(golden[0].explanation).toContain(cancelledPermit.zh);
  expect(golden.find(({ id }) => !id.startsWith('PT-D07-'))!.id).toBe('PT-D08');
});

describe('the conditions on a later day', () => {
  const statusOn = (
    id: Parameters<typeof ptConditionsOn>[1],
    rule: string,
    date: string,
    request: Partial<PtFullRequest>,
  ) =>
    ptConditionsOn({ ...blank, permits: twoCards, ...request }, id, date).find(
      (item) => item.id === rule,
    )?.status;

  test('sentences are counted back five years from that day', () => {
    const request: Partial<PtFullRequest> = {
      residence: {
        criminalSentence: {
          scope: 'complete',
          permanentWindowVerified: true,
          convictions: [
            {
              date: '2022-06-01',
              years: 2,
              fallsUnderPortugueseRule: true,
              suspended: false,
            },
          ],
        },
      },
    };
    expect(check(B, 'PT-B02', { permits: twoCards, ...request })?.status).toBe(
      'NOT_MET',
    );
    expect(statusOn(B, 'PT-B02', '2027-06-01', request)).toBe('NOT_MET');
    expect(statusOn(B, 'PT-B02', '2027-06-02', request)).toBe('MET');
    // A permanent card on record for later does not turn it into a renewal.
    const planned = [...twoCards, card('permanent', '2027-03-01')];
    expect(
      statusOn(B, 'PT-B02', '2027-06-01', { ...request, permits: planned }),
    ).toBe('NOT_MET');
  });

  test('a total of sentences was all passed by the assessment', () => {
    const request: Partial<PtFullRequest> = {
      residence: {
        criminalSentence: {
          scope: 'complete',
          permanentWindowVerified: true,
          totalYears: 2,
        },
      },
    };
    expect(statusOn(B, 'PT-B02', '2031-12-26', request)).toBe('NOT_MET');
    expect(statusOn(B, 'PT-B02', '2031-12-27', request)).toBe('MET');
  });

  test.each<
    [Parameters<typeof ptConditionsOn>[1], string, Partial<PtFullRequest>]
  >([
    [
      A,
      'PT-A-STATELESS',
      { route: 'stateless', nationality: { statelessRecognized: false } },
    ],
    [A, 'PT-A06', { nationality: { declaration: 'refused' } }],
    [A, 'PT-A07', { nationality: { crime: { review: 'barred' } } }],
    [A, 'PT-A08', { nationality: { security: 'barred' } }],
    [A, 'PT-A09', { nationality: { sanctions: 'barred' } }],
    [B, 'PT-B01-TITLE', { residence: { statusCancellation: 'barred' } }],
    [
      B,
      'PT-B02-GENERAL',
      { residence: { generalRefusal: { review: 'barred' } } },
    ],
    [C, 'PT-C01-TITLE', { residence: { statusCancellation: 'barred' } }],
    [C, 'PT-C01-CATEGORY', { longTerm: { currentCategory: 'study' } }],
    [
      C,
      'PT-C02',
      {
        longTerm: {
          basis: 'international-protection',
          protectionWithdrawal: 'barred',
        },
      },
    ],
    [C, 'PT-C08', { longTerm: { publicOrder: 'barred' } }],
    [G, 'PT-G03-CRIME', { nationality: { crime: { review: 'barred' } } }],
    [G, 'PT-G03-SECURITY', { nationality: { security: 'barred' } }],
    [G, 'PT-G03-SANCTIONS', { nationality: { sanctions: 'barred' } }],
  ])('%s: %s', (id, rule, request) => {
    expect(statusOn(id, rule, '2029-03-02', request)).toBe('NOT_MET');
  });

  // The answer is on the permit held at the assessment, 2026-12-26 here.
  test('the category answered ends with the permit it was given for', () => {
    const titled = [
      card('temporary-protection', '2022-03-10', '2023-03-09'),
      card('temporary', '2027-03-01'),
    ];
    const category = (
      date: string,
      permits: PtPermit[],
      currentCategory: NonNullable<
        PtFullRequest['longTerm']
      >['currentCategory'],
    ) =>
      statusOn(C, 'PT-C01-CATEGORY', date, {
        permits,
        longTerm: { currentCategory },
      });
    for (const [answer, then] of [
      ['temporary-protection', 'UNKNOWN'],
      [undefined, 'UNKNOWN'],
      ['qualifying', 'MET'],
    ] as const) {
      expect(category('2027-02-28', titled, answer)).toBe('NOT_MET');
      expect(category('2027-03-01', titled, answer)).toBe(then);
      expect(category('2032-03-02', titled, answer)).toBe(then);
    }
    const study = card('study', '2024-09-01', '2027-08-31');
    const work = card('temporary', '2027-09-01');
    expect(category('2027-08-31', [study, work], 'study')).toBe('NOT_MET');
    expect(category('2032-09-02', [study, work], 'study')).toBe('UNKNOWN');
    // A renewal is of the same kind, as is a permit begun by the assessment.
    const title = card('temporary-protection', '2022-03-10');
    const kinds = [study, title, card('temporary', '2026-12-26')];
    for (const [held, answer] of [
      [kinds[0], 'study'],
      [kinds[1], 'temporary-protection'],
      [kinds[2], 'seasonal'],
    ] as const) {
      const renewal = card(held.kind, '2027-09-01');
      for (const permits of [[held], [held, renewal]])
        expect(category('2027-09-01', permits, answer), held.kind).toBe(
          'NOT_MET',
        );
    }
    // Changed for another that bars it, whatever was answered.
    const later = card('study', '2027-09-01');
    for (const held of [title, card('temporary', '2024-09-01', '2027-08-31')])
      for (const answer of [
        'qualifying',
        'temporary-protection',
        'seasonal',
        undefined,
      ] as const)
        expect(category('2027-09-01', [held, later], answer)).toBe('NOT_MET');
    // Temporary protection leaves none to apply with once it ends either.
    const begun = [study, card('temporary-protection', '2027-01-10')];
    expect(category('2027-06-01', begun, 'qualifying')).toBe('NOT_MET');
    // And back to one held before the assessment.
    const changed = [card('study', '2020-09-01', '2024-08-31'), kinds[2]];
    expect(category('2023-01-01', changed, 'qualifying')).toBe('NOT_MET');
    // A visa is no title to apply with. Begun on the same day as the title for
    // temporary protection, another permit is the one held.
    expect(
      category('2032-09-02', [study, card('visa', '2027-09-01')], 'study'),
    ).toBe('NOT_MET');
    const both = [work, card('temporary-protection', '2027-09-01')];
    for (const permits of [both, [...both].reverse()])
      expect(category('2032-09-02', [study, ...permits], 'study')).toBe(
        'UNKNOWN',
      );
    // On the day of the assessment it stays the answer.
    expect(
      check(C, 'PT-C01-CATEGORY', {
        permits: titled,
        longTerm: { currentCategory: 'temporary-protection' },
      })?.status,
    ).toBe('NOT_MET');
  });

  test('a serious conviction with every fact stated is presumed a bar', () => {
    const conviction: PtNationalityCrime = {
      record: 'conviction',
      final: true,
      imprisonment: true,
      effective: true,
      years: 4,
      punishableInPortugal: true,
      category: 'specified-serious-offence',
    };
    expect(ptPresumedCrimeBar(conviction)).toBe(true);
    expect(ptPresumedCrimeBar({ ...conviction, review: 'pending' })).toBe(true);
    for (const key of Object.keys(conviction) as (keyof PtNationalityCrime)[])
      expect(ptPresumedCrimeBar({ ...conviction, [key]: undefined }), key).toBe(
        false,
      );
    for (const change of [
      { record: 'none' },
      { final: false },
      { imprisonment: false },
      { effective: false },
      { years: 3 },
      { punishableInPortugal: false },
      { category: 'other' },
      { suspendedOrRehabilitationUnclear: true },
      { review: 'clear' },
    ] as const)
      expect(
        ptPresumedCrimeBar({ ...conviction, ...change }),
        JSON.stringify(change),
      ).toBe(false);
    expect(ptPresumedCrimeBar()).toBe(false);
    // The presumption can be rebutted, so the check itself stays open.
    expect(
      check(A, 'PT-A07', { nationality: { crime: conviction } })?.status,
    ).toBe('UNKNOWN');
  });
});

test('EU long-term status needs a title that has not been cancelled', () => {
  const title = (request: Partial<PtFullRequest>) =>
    check(C, 'PT-C01-TITLE', { permits: twoCards, ...request });
  for (const [statusCancellation, status] of [
    ['clear', 'MET'],
    ['barred', 'NOT_MET'],
    ['pending', 'UNKNOWN'],
  ] as const) {
    const residence = { statusCancellation };
    expect(title({ residence })).toMatchObject({
      status,
      title: check(B, 'PT-B01-TITLE', { permits: twoCards, residence })?.title,
      sources: [
        {
          srcId: 'SRC-123',
          locator: 'arts. 85(1)–(2), 126(1)(a), pp69, 101',
        },
      ],
    });
  }
  expect(
    title({ residence: { statusCancellation: 'pending' } })?.pendingDetails,
  ).toEqual(['PD-146']);
  // Unlike for permanent residence, time abroad alone does not raise it.
  const trips = [trip('2025-02-01', '2025-09-02')];
  expect(check(B, 'PT-B01-TITLE', { permits: twoCards, trips })).toBeDefined();
  const residence = { accommodation: 'documented' } as const;
  expect(title({ trips, residence })).toBeUndefined();
});

test('convictions over the limit fail, whatever else is not answered', () => {
  const status = (
    id: string,
    rule: string,
    years: number,
    rest: NonNullable<
      NonNullable<PtFullRequest['residence']>['criminalSentence']
    > = {},
  ) =>
    check(id, rule, {
      permits: twoCards,
      residence: {
        criminalSentence: {
          ...rest,
          convictions: [
            {
              date: '2025-01-01',
              years,
              fallsUnderPortugueseRule: true,
              suspended: false,
            },
          ],
        },
      },
    })?.status;
  for (const rest of [
    undefined,
    { scope: 'uncertain' },
    { scope: 'complete', permanentWindowVerified: false },
  ] as const) {
    // More than a year for permanent residence and for a renewal alike.
    expect(status(B, 'PT-B02', 1.5, rest)).toBe('NOT_MET');
    expect(status(E, 'PT-E05', 1.5, rest)).toBe('NOT_MET');
    expect(status(B, 'PT-B02', 1, rest)).toBe('UNKNOWN');
  }
  expect(
    status(B, 'PT-B02', 1, {
      scope: 'complete',
      permanentWindowVerified: true,
    }),
  ).toBe('MET');
});

test('a total over the limit fails likewise, beside an empty list as well', () => {
  type Sentence = NonNullable<
    NonNullable<PtFullRequest['residence']>['criminalSentence']
  >;
  const status = (id: string, rule: string, criminalSentence: Sentence) =>
    check(id, rule, { permits: twoCards, residence: { criminalSentence } })
      ?.status;
  const dated = { permanentWindowVerified: true };
  for (const list of [{}, { convictions: [] }]) {
    const over = { totalYears: 3, ...list };
    expect(status(E, 'PT-E05', over)).toBe('NOT_MET');
    expect(status(B, 'PT-B02', { ...over, ...dated })).toBe('NOT_MET');
    // Undated, it may be of sentences the five years no longer reach.
    expect(status(B, 'PT-B02', { ...over, scope: 'complete' })).toBe('UNKNOWN');
    const within = { totalYears: 1, ...list, ...dated };
    expect(status(B, 'PT-B02', within)).toBe('UNKNOWN');
    expect(status(B, 'PT-B02', { ...within, scope: 'complete' })).toBe('MET');
  }
  const complete = { scope: 'complete', ...dated } as const;
  expect(status(B, 'PT-B02', complete)).toBe('UNKNOWN');
  expect(status(B, 'PT-B02', { ...complete, convictions: [] })).toBe('MET');
});

test.each(['filedOn', 'receiptIssuedOn', 'paymentProofIssuedOn'] as const)(
  'an ordinary renewal is in time when %s shows it',
  (key) => {
    // The card ends on 2027-02-28, so its period ends on 2027-01-29.
    const status = (date: string) =>
      check(E, 'PT-E01', {
        simulationDate: '2027-02-10',
        permits: [card('temporary', '2024-03-01', '2027-02-28')],
        renewal: { residencePermitCancelled: false, [key]: date },
      })?.status;
    expect(status('2027-01-15')).toBe('MET');
    expect(status('2027-01-29')).toBe('MET');
    expect(status('2027-01-30')).toBe('UNKNOWN');
  },
);

test('time is met for a free-movement right only while it is kept', () => {
  const absent = (...absences: PtTrip[]) => {
    const path = pathway('PT-FREE-MOVEMENT-PERMANENT', {
      route: 'eu',
      freeMovement: { permanentRightAcquiredOn: '2018-01-01', absences },
    });
    const kept = path.checks.find((item) => item.id === 'PT-F02-RETENTION');
    return [kept?.status, path.timeStatus];
  };
  expect(absent()).toEqual(['MET', 'MET']);
  expect(absent(trip('2022-01-01', '2024-01-01'))).toEqual(['MET', 'MET']);
  expect(absent(trip('2022-01-01', '2025-01-01'))).toEqual([
    'NOT_MET',
    undefined,
  ]);
});

test('a child is told the day from which age allows naturalisation', () => {
  const request = {
    birthDate: '2018-06-16',
    permits: [card('temporary', '2025-08-27', '2027-08-26')],
  };
  expect(time(A, request)).toEqual(['FUTURE', '2036-06-16']);
  expect(check(A, 'PT-A01', request)).toMatchObject({
    status: 'NOT_MET',
    explanation: '2036-06-16 满 18 岁，在那之前不能递交。',
  });
});

test('nationality needs a permit that has not been cancelled', () => {
  const title = (request: Partial<PtFullRequest>) =>
    check(A, 'PT-A02-TITLE', { permits: twoCards, ...request });
  const finding = (statusCancellation: 'clear' | 'barred' | 'pending') => ({
    residence: { statusCancellation },
  });
  const cancelled = { renewal: { residencePermitCancelled: true } };
  expect(title(finding('clear'))?.status).toBe('MET');
  for (const request of [finding('barred'), cancelled]) {
    expect(title(request)?.status).toBe('NOT_MET');
    expect(title({ ...request, route: 'stateless' })?.status).toBe('NOT_MET');
    expect(pathway(A, { permits: twoCards, ...request })).toMatchObject({
      status: 'NOT_MET',
      timeEarliestDate: '2034-03-02',
    });
  }
  expect(title(finding('pending'))).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-146'],
  });
  // Only once an answer raises it, and only for an application under the
  // current law that rests on a permit.
  expect(title({})).toBeUndefined();
  expect(
    title({ renewal: { residencePermitCancelled: false } }),
  ).toBeUndefined();
  for (const request of [
    { route: 'eu' },
    { route: 'eea' },
    { pendingApplication: '2026-10-01' },
    { simulationDate: '2026-04-01' },
  ] as const)
    expect(
      title({ ...finding('barred'), ...request }),
      JSON.stringify(request),
    ).toBeUndefined();
  // A minor still waits for adulthood, the check before it.
  expect(
    time(A, {
      permits: [card('temporary', '2016-01-01', '2028-12-31')],
      birthDate: '2010-05-01',
      ...finding('clear'),
    }),
  ).toEqual(['FUTURE', '2028-05-01']);
});

test('either answer that the permit was cancelled counts wherever it is held', () => {
  const ordinary = [card('temporary', '2024-03-01', '2027-02-28')];
  const statuses = (request: Partial<PtFullRequest>) => [
    check(B, 'PT-B01-TITLE', { permits: twoCards, ...request })?.status,
    check(C, 'PT-C01-TITLE', { permits: twoCards, ...request })?.status,
    check(D, 'PT-D08', { permits: goldenVisa, ...request })?.status,
    check(E, 'PT-E01', { permits: ordinary, ...request })?.status,
  ];
  const cancelled = { residencePermitCancelled: true };
  const kept = { residencePermitCancelled: false };
  for (const request of [
    { renewal: cancelled },
    { residence: { statusCancellation: 'barred' } },
    { renewal: cancelled, residence: { statusCancellation: 'clear' } },
    { renewal: kept, residence: { statusCancellation: 'barred' } },
  ] as const)
    expect(statuses(request), JSON.stringify(request)).toEqual([
      'NOT_MET',
      'NOT_MET',
      'NOT_MET',
      'NOT_MET',
    ]);
  expect(statuses({ renewal: kept }).slice(0, 2)).toEqual(['MET', 'MET']);
  // A finding still to come leaves the title open.
  expect(
    statuses({ renewal: kept, residence: { statusCancellation: 'pending' } }),
  ).toEqual(['UNKNOWN', 'UNKNOWN', 'UNKNOWN', 'MET']);
});

describe('an end of 9999-12-31, entered for a permit without a time limit', () => {
  const far = '9999-12-31';

  test.each(PT_PERMIT_KINDS)('%s: nothing fails', (kind) => {
    for (const permits of [
      [card(kind, '2020-01-01', far)],
      [card(kind, '2020-01-01', far), card('temporary', '2021-01-01')],
      [
        card('temporary', '2020-01-01', '2021-12-31'),
        card(kind, '2022-01-01', far),
      ],
    ]) {
      const request = { ...blank, permits };
      expect(() => ptLapsedCard(request)).not.toThrow();
      expect(evaluatePortugal(request).pathways).toHaveLength(4);
      expect(evaluatePortugalFull(request).columns[0].pathways).toHaveLength(7);
      for (const id of [A, B, C, G] as const)
        expect(ptConditionsOn(request, id, '2029-03-02').length).not.toBe(0);
    }
  });

  test('a newer card does not come after a gap', () => {
    const permits = [
      card('temporary', '2020-01-01', far),
      card('temporary', '2021-01-01'),
    ];
    expect(ptRenewedLate({ ...blank, permits })).toEqual([]);
    expect(time(B, { permits })).toEqual(met);
  });

  test('it is no date to renew by', () => {
    const golden = { permits: [card('golden-visa', '2023-06-15', far)] };
    expect(pathway(D, golden)).toMatchObject({ status: 'UNKNOWN' });
    expect(check(D, 'PT-D07-STAY', golden)?.explanation).toContain(
      '续期时间按当前黄金签证许可卡上的到期日算',
    );
    expect(pathway(D, golden).renewalWindow).toBeUndefined();
    const ordinary = {
      permits: [card('temporary', '2023-06-15', far)],
      renewal: { residencePermitCancelled: false },
    };
    expect(pathway(E, ordinary).renewalWindow).toBeUndefined();
    expect(time(E, ordinary)).toEqual(none);
  });
});
