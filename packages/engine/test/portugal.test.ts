import { describe, expect, test } from 'vitest';
import { evaluatePortugal } from '../src';
import type { PtPathwayId, PtRequest } from '../src';

// A temporary residence permit from 2020-03-15, renewed on time.
const base: PtRequest = {
  simulationDate: '2024-01-01',
  permits: [{ kind: 'temporary', from: '2020-03-15' }],
  trips: [],
  route: 'other',
};

function pathway(req: Partial<PtRequest>, id: PtPathwayId) {
  const result = evaluatePortugal({ ...base, ...req });
  const found = result.pathways.find((p) => p.id === id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
}

describe('naturalisation, current law (Lei 37/81 art. 6, 15)', () => {
  test('10 years for other nationals, from the day after the start', () => {
    // 2020-03-15 not counted; 10 years end on 2030-03-15 (art. 279 b–c).
    const p = pathway({}, 'PT-NATURALISATION');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2030-03-16');
  });

  test('7 years for Portuguese-speaking nationals', () => {
    const p = pathway({ route: 'cplp' }, 'PT-NATURALISATION');
    expect(p.earliestDate).toBe('2027-03-16');
  });

  test('EU citizens: 7 years, but their EU registration is not modelled', () => {
    const p = pathway({ route: 'eu' }, 'PT-NATURALISATION');
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    expect(p.summary).toContain('art. 15 n.º 2');
    expect(p.summary).toContain('2027-03-16');
  });

  test('4 years for stateless people', () => {
    expect(
      pathway(
        { route: 'stateless', simulationDate: '2024-03-15' },
        'PT-NATURALISATION',
      ).earliestDate,
    ).toBe('2024-03-16');
    const met = pathway(
      { route: 'stateless', simulationDate: '2024-03-16' },
      'PT-NATURALISATION',
    );
    expect(met.status).toBe('MET');
    expect(met.checks[0].met).toBe(true);
  });

  test('from 29 February the years end on the last day of February', () => {
    const p = pathway(
      { route: 'cplp', permits: [{ kind: 'temporary', from: '2020-02-29' }] },
      'PT-NATURALISATION',
    );
    expect(p.earliestDate).toBe('2027-03-01');
  });

  test('from 28 February, 29 February of a leap year is the day after', () => {
    // review71-1: 2021-02-28 + 7 years ends on 2028-02-28.
    const p = pathway(
      {
        route: 'cplp',
        simulationDate: '2026-11-22',
        permits: [{ kind: 'temporary', from: '2021-02-28' }],
      },
      'PT-NATURALISATION',
    );
    expect(p.earliestDate).toBe('2028-02-29');
  });

  test('periods with a gap add up within the 9-year interval', () => {
    const permits: PtRequest['permits'] = [
      { kind: 'temporary', from: '2016-01-01', to: '2018-12-31' },
      { kind: 'temporary', from: '2020-01-01' },
    ];
    const p = pathway(
      { route: 'cplp', simulationDate: '2023-01-01', permits },
      'PT-NATURALISATION',
    );
    // 1,095 days from 2016-01-02 to 2018-12-31, plus 1,462 from 2020-01-02
    // to 2024-01-02, make 2,557: the most days 7 years can have.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2024-01-03');
    // Counting the 6 months after the card expired (to 2019-06-30), 1,276
    // + 1,280 days reach 2,556 on 2023-07-05.
    expect(p.summary).toContain('2023-07-05');
    expect(p.pendingDetails).toContain('PD-145');
    // On 2024-01-02 the 2,556 days are the fewest 7 years can have.
    const edge = pathway(
      { route: 'cplp', simulationDate: '2024-01-02', permits },
      'PT-NATURALISATION',
    );
    expect(edge.status).toBe('UNKNOWN');
    expect(edge.checks[0].met).toBeUndefined();
    expect(edge.summary).toContain('2024-01-03');
  });

  test('periods outside the 12-year interval no longer count', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [
          { kind: 'temporary', from: '2010-01-01', to: '2014-12-31' },
          { kind: 'temporary', from: '2020-01-01' },
        ],
      },
      'PT-NATURALISATION',
    );
    // Only 10 unbroken years from 2020-01-01 reach it.
    expect(p.earliestDate).toBe('2030-01-02');
    expect(p.summary).not.toContain('2030-01-01');
  });

  test('a residence visa before the permit is uncertain (PD-140)', () => {
    const p = pathway(
      {
        route: 'cplp',
        simulationDate: '2026-06-01',
        permits: [
          { kind: 'visa', from: '2019-06-01', to: '2019-09-30' },
          { kind: 'temporary', from: '2019-10-01' },
        ],
      },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-10-02');
    expect(p.summary).toContain('2026-06-02');
  });

  test('met today only with the visa: unknown, with the sure date', () => {
    // review71-1: 7 years from 2019-08-01 counting the visa, from
    // 2019-12-01 without it.
    const p = pathway(
      {
        route: 'cplp',
        simulationDate: '2026-11-22',
        permits: [
          { kind: 'visa', from: '2019-08-01', to: '2019-11-30' },
          { kind: 'temporary', from: '2019-12-01' },
        ],
      },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    expect(p.checks[0].met).toBeUndefined();
    expect(p.summary).toContain('2026-12-02');
    expect(p.summary).toContain('模拟日可能已经满足');
  });

  test('absences make the date uncertain (PD-144)', () => {
    const p = pathway(
      {
        route: 'cplp',
        trips: [{ departed: '2022-05-01', returned: '2022-05-15' }],
      },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    expect(p.summary).toContain('2027-03-16');
    expect(p.summary).toContain('合计 13 天');
    expect(p.pendingDetails).toContain('PD-144');
    // English tells one trip and one day from more.
    const trips = [
      { departed: '2022-05-01', returned: '2022-05-03' },
      { departed: '2022-06-01', returned: '2022-06-04' },
    ];
    for (const [n, text] of [
      [1, 'you have 1 trip abroad, 1 day in all;'],
      [2, 'you have 2 trips abroad, 3 days in all;'],
    ] as const)
      expect(
        pathway(
          { route: 'cplp', locale: 'en', trips: trips.slice(0, n) },
          'PT-NATURALISATION',
        ).summary,
      ).toContain(text);
  });

  test('trips only inside an uncounted gap leave the result alone', () => {
    // review71-1: 4 years to 2020-12-31 and 5 from 2021-11-01 make 7.
    const req: Partial<PtRequest> = {
      route: 'cplp',
      simulationDate: '2026-11-22',
      permits: [
        { kind: 'temporary', from: '2017-01-01', to: '2020-12-31' },
        { kind: 'temporary', from: '2021-11-01' },
      ],
    };
    expect(pathway(req, 'PT-NATURALISATION').status).toBe('MET');
    const inGap = pathway(
      { ...req, trips: [{ departed: '2021-03-01', returned: '2021-03-21' }] },
      'PT-NATURALISATION',
    );
    expect(inGap.status).toBe('MET');
    expect(inGap.pendingDetails).not.toContain('PD-144');
    const counted = pathway(
      { ...req, trips: [{ departed: '2019-03-01', returned: '2019-03-21' }] },
      'PT-NATURALISATION',
    );
    expect(counted.status).toBe('UNKNOWN');
    expect(counted.summary).toContain('合计 19 天');
  });

  test('a trip covering the filing day makes it uncertain (PD-144)', () => {
    // review71-5: away from 2026-11-22; filing on 11-22 and 11-23 agree.
    const abroad = (simulationDate: string) =>
      pathway(
        {
          simulationDate,
          permits: [{ kind: 'temporary', from: '2015-01-01' }],
          trips: [{ departed: '2026-11-21', returned: '2026-12-01' }],
        },
        'PT-NATURALISATION',
      );
    for (const day of ['2026-11-22', '2026-11-23']) {
      const p = abroad(day);
      expect(p.status).toBe('UNKNOWN');
      expect(p.checks[0].met).toBeUndefined();
      expect(p.pendingDetails).toContain('PD-144');
    }
    // Leaving on the filing day itself: still in Portugal that day.
    const leaving = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'temporary', from: '2015-01-01' }],
        trips: [{ departed: '2026-11-22', returned: '2026-12-01' }],
      },
      'PT-NATURALISATION',
    );
    expect(leaving.status).toBe('MET');
  });

  test('legal residence is needed on the application day', () => {
    // The card expired on 2025-12-31; the 6 months after it ended on
    // 2026-06-30.
    const p = pathway(
      {
        route: 'stateless',
        simulationDate: '2026-11-22',
        permits: [{ kind: 'temporary', from: '2018-01-01', to: '2025-12-31' }],
      },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('NOT_MET');
  });

  test('card just expired and abroad on the filing day: both named', () => {
    // Task 75: the summary names the grace (PD-145) and the trip (PD-144).
    const p = pathway(
      {
        route: 'cplp',
        simulationDate: '2026-11-22',
        permits: [{ kind: 'temporary', from: '2018-11-01', to: '2026-10-31' }],
        trips: [{ departed: '2026-11-21', returned: '2026-12-01' }],
      },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('PD-145');
    expect(p.summary).toContain('1 次出境');
    expect(p.pendingDetails).toEqual(
      expect.arrayContaining(['PD-144', 'PD-145']),
    );
  });

  test('within 6 months of a card expiring: unknown (PD-145)', () => {
    // review71-1: the right of residence lasts to 2027-04-30.
    const p = pathway(
      {
        route: 'cplp',
        simulationDate: '2026-11-22',
        permits: [{ kind: 'temporary', from: '2018-11-01', to: '2026-10-31' }],
      },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.checks[0].met).toBeUndefined();
    expect(p.pendingDetails).toContain('PD-145');
  });
});

describe('naturalisation, application pending on 2026-05-19 (LO 1/2026 art. 7)', () => {
  // review71-1: a permit from 2021-07-01, applied for naturalisation on
  // 2026-05-01.
  const pending: Partial<PtRequest> = {
    simulationDate: '2026-11-22',
    permits: [{ kind: 'temporary', from: '2021-07-01' }],
    pendingApplication: '2026-05-01',
  };

  test('permit time alone is short: ask for the residence application', () => {
    const p = pathway(pending, 'PT-NATURALISATION');
    expect(p.status).toBe('UNKNOWN');
    expect(p.checks[0].met).toBeUndefined();
    expect(p.summary).toContain('请填写');
  });

  test('the earlier text counts from the residence application', () => {
    const p = pathway(
      { ...pending, residenceApplied: '2021-03-01' },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('MET');
    expect(p.checks[0].met).toBe(true);
    // 5 years before 2026-05-01, from the day after 2021-04-30.
    expect(
      pathway(
        { ...pending, residenceApplied: '2021-04-30' },
        'PT-NATURALISATION',
      ).status,
    ).toBe('MET');
  });

  test('met on the record but with a trip: worded as the record alone', () => {
    // Task 75: the summary matches the unknown status.
    const p = pathway(
      {
        ...pending,
        residenceApplied: '2021-03-01',
        trips: [{ departed: '2023-05-01', returned: '2023-05-15' }],
      },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('仅按居留记录计算，递交时已满 5 年');
    expect(p.pendingDetails).toContain('PD-144');
  });

  test('resting on the grace after the card: its trips are named too', () => {
    // review75-1: card to 2026-04-30, away 2026-05-02 to 05-07, applied on
    // 2026-05-12.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'temporary', from: '2020-05-01', to: '2026-04-30' }],
        pendingApplication: '2026-05-12',
        trips: [{ departed: '2026-05-01', returned: '2026-05-08' }],
      },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('1 次出境');
    expect(p.pendingDetails).toEqual(
      expect.arrayContaining(['PD-144', 'PD-145']),
    );
  });

  test('one day short: a new application falls under the current law', () => {
    const p = pathway(
      { ...pending, residenceApplied: '2021-05-01' },
      'PT-NATURALISATION',
    );
    expect(p.checks[0].met).toBe(false);
    // 10 years from 2021-07-01 under the current law.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2031-07-02');
    expect(p.checks).toHaveLength(2);
  });

  test('applied before LO 1/2024 came into force: not modelled', () => {
    const p = pathway(
      { ...pending, pendingApplication: '2024-03-01' },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('2024-04-01');
    expect(p.pendingDetails).toContain('PD-143');
  });

  test('applied on the day the law came into force: unclear (PD-143)', () => {
    const p = pathway(
      { ...pending, pendingApplication: '2026-05-19' },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.pendingDetails).toContain('PD-143');
  });

  test('applied after it: the current law', () => {
    const p = pathway(
      { ...pending, pendingApplication: '2026-06-01' },
      'PT-NATURALISATION',
    );
    expect(p.status).toBe('NOT_MET');
    expect(p.summary).toContain('2026-05-19');
    // A new application: 10 years from 2021-07-01.
    expect(p.summary).toContain('2031-07-02');
  });
});

// Task 252: art. 6 n.º 1 asks for the years "no momento do pedido".
describe('naturalisation, application made under the current law', () => {
  // 7 years from 2019-12-01 are complete on 2026-12-02.
  const filed: Partial<PtRequest> = {
    simulationDate: '2027-01-05',
    route: 'cplp',
    permits: [{ kind: 'temporary', from: '2019-12-01' }],
    pendingApplication: '2026-12-02',
  };
  const nationality = (req: Partial<PtRequest>) =>
    pathway({ ...filed, ...req }, 'PT-NATURALISATION');

  test('the years count up to the filing date, not to the assessment', () => {
    const met = nationality({});
    expect(met.status).toBe('MET');
    expect(met.checks.map((c) => c.met)).toEqual([true]);
    expect(met.assumptions).toHaveLength(2);
    // Two months or one day short, waiting never makes up for it.
    for (const pendingApplication of ['2026-10-01', '2026-12-01'])
      for (const simulationDate of ['2026-12-01', '2027-01-05', '2030-01-05']) {
        const short = nationality({ pendingApplication, simulationDate });
        expect(short.status).toBe('NOT_MET');
        expect(short.summary).toContain('等待审理的时间不计');
        // The second check is about a new application.
        expect(short.checks.map((c) => c.met)).toEqual([
          false,
          simulationDate > '2026-12-01',
        ]);
      }
    const short = nationality({
      pendingApplication: '2026-10-01',
      simulationDate: '2026-11-01',
    });
    expect(short.summary).toContain('最早递交日是 2026-12-02');
  });

  test('nothing after the filing date changes it', () => {
    // The permit ran out, or a trip was made, while waiting.
    const permits = [
      { kind: 'temporary' as const, from: '2019-12-01', to: '2026-12-20' },
    ];
    expect(nationality({ permits, simulationDate: '2028-01-05' }).status).toBe(
      'MET',
    );
    const trips = [{ departed: '2026-12-10', returned: '2026-12-20' }];
    expect(nationality({ trips }).status).toBe('MET');
    const before = nationality({
      trips: [{ departed: '2025-12-10', returned: '2025-12-20' }],
    });
    expect(before.status).toBe('UNKNOWN');
    expect(before.summary).toContain('仅按居留记录计算，递交时已满 7 年');
    expect(before.pendingDetails).toContain('PD-144');
  });

  test('resting on the months after a card expired stays unknown', () => {
    const p = nationality({
      permits: [{ kind: 'temporary', from: '2019-12-01', to: '2026-11-15' }],
      simulationDate: '2028-01-05',
    });
    expect(p.status).toBe('UNKNOWN');
    expect(p.checks.map((c) => c.met)).toEqual([undefined]);
    expect(p.pendingDetails).toContain('PD-145');
  });

  test('stateless applicants: four years on the filing date', () => {
    const stateless = (pendingApplication: string) =>
      nationality({
        route: 'stateless',
        permits: [{ kind: 'temporary', from: '2022-12-01' }],
        pendingApplication,
      });
    expect(stateless('2026-12-02').status).toBe('MET');
    const short = stateless('2026-12-01');
    expect(short.status).toBe('NOT_MET');
    expect(short.checks[0].sources).toContainEqual({
      srcId: 'SRC-470',
      locator: 'RNP art. 27(2)(b), p42',
    });
  });

  test('EU citizens stay unknown, whatever the permits show', () => {
    const p = nationality({ route: 'eu', pendingApplication: '2026-10-01' });
    expect(p.status).toBe('UNKNOWN');
    expect(p.checks.map((c) => c.met)).toEqual([undefined]);
    expect(p.summary).toContain('仅按居留许可计算，递交时不满 7 年');
  });

  test('not yet filed: the earliest date is projected as before', () => {
    const p = nationality({
      pendingApplication: undefined,
      simulationDate: '2026-10-01',
    });
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-12-02');
    expect(p.checks).toHaveLength(1);
  });
});

describe('permanent residence (Lei 23/2007 art. 80)', () => {
  test('5 years of temporary residence', () => {
    const p = pathway({}, 'PT-PERMANENT');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2025-03-16');
    expect(
      pathway({ simulationDate: '2026-11-22' }, 'PT-PERMANENT').status,
    ).toBe('MET');
  });

  test('golden visa and study permits are temporary residence', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'study', from: '2019-09-01', to: '2021-08-31' },
          { kind: 'golden-visa', from: '2021-09-01' },
        ],
      },
      'PT-PERMANENT',
    );
    expect(p.earliestDate).toBe('2024-09-02');
  });

  test('a gap within 6 months of expiry: met today only if bridged', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'temporary', from: '2018-01-01', to: '2020-12-31' },
          { kind: 'temporary', from: '2021-03-01' },
        ],
      },
      'PT-PERMANENT',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    expect(p.summary).toContain('2026-03-02');
    expect(p.pendingDetails).toContain('PD-145');
  });

  test('a longer gap starts the years again', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'temporary', from: '2018-01-01', to: '2020-01-31' },
          { kind: 'temporary', from: '2021-03-01' },
        ],
      },
      'PT-PERMANENT',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-03-02');
  });

  test('6 months away may cancel the permit but leaves the date', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'temporary', from: '2020-03-15', to: '2022-03-14' },
          { kind: 'temporary', from: '2022-03-15' },
        ],
        trips: [{ departed: '2021-01-10', returned: '2021-07-11' }],
      },
      'PT-PERMANENT',
    );
    expect(p.earliestDate).toBe('2025-03-16');
    expect(p.checks[1].met).toBe(false);
    expect(p.summary).toContain('2020-03-15');
  });

  test('just under 6 months raises no warning', () => {
    const p = pathway(
      { trips: [{ departed: '2021-01-10', returned: '2021-07-10' }] },
      'PT-PERMANENT',
    );
    expect(p.checks[1].met).toBe(true);
  });

  test('a trip across a renewal counts within each permit', () => {
    // review71-1: away 2024-04-02 to 2024-06-30 and 2024-07-01 to
    // 2024-11-30, under 6 months on each permit.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [
          { kind: 'temporary', from: '2022-07-01', to: '2024-06-30' },
          { kind: 'temporary', from: '2024-07-01' },
        ],
        trips: [{ departed: '2024-04-01', returned: '2024-12-01' }],
      },
      'PT-PERMANENT',
    );
    expect(p.checks[1].met).toBe(true);
  });

  test('8 months in all over one permit', () => {
    const p = pathway(
      {
        permits: [{ kind: 'temporary', from: '2020-03-15', to: '2022-03-14' }],
        simulationDate: '2021-06-01',
        trips: [
          { departed: '2020-05-01', returned: '2020-09-15' },
          { departed: '2021-01-10', returned: '2021-05-20' },
        ],
      },
      'PT-PERMANENT',
    );
    // 136 + 129 = 265 days abroad: more than 8 months can have.
    expect(p.checks[1].met).toBe(false);
  });

  test('planned trips are a forecast, not a breach on the simulation date', () => {
    // Task 75: away from 2027-01-11, 6 months on 2027-07-10.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        trips: [{ departed: '2027-01-10', returned: '2027-07-20' }],
      },
      'PT-PERMANENT',
    );
    expect(p.status).toBe('MET');
    expect(p.checks[1].met).toBe(true);
    expect(p.summary).toContain('2027-07-10');
    // Holding permanent residence: 24 months away on 2029-01-01.
    const held = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'permanent', from: '2022-01-01' }],
        trips: [{ departed: '2027-01-01', returned: '2029-02-01' }],
      },
      'PT-PERMANENT',
    );
    expect(held.status).toBe('NOT_APPLICABLE');
    expect(held.checks[0].met).toBe(true);
    expect(held.summary).toContain('2029-01-01');
  });

  test('permanent residence for investment is not cancelled for absences', () => {
    // review75-2: DR 84/2007 art. 65-K; Lei 56/2023 art. 42 n.º 4.
    const req: Partial<PtRequest> = {
      permits: [
        { kind: 'golden-visa', from: '2020-10-01', to: '2022-09-30' },
        { kind: 'golden-visa', from: '2022-10-01', to: '2024-09-30' },
        { kind: 'golden-visa', from: '2024-10-01', to: '2026-09-30' },
        { kind: 'ari-permanent', from: '2026-10-01' },
      ],
      trips: [{ departed: '2027-01-10', returned: '2029-01-20' }],
    };
    for (const simulationDate of ['2026-11-22', '2029-01-11']) {
      const p = pathway({ ...req, simulationDate }, 'PT-PERMANENT');
      expect(p.status).toBe('NOT_APPLICABLE');
      expect(p.checks[0].met).toBe(true);
      expect(p.summary).not.toContain('2029-01-10');
    }
  });

  test('from the switch to permanent residence for investment, no renewal', () => {
    // review75-3: the same record before and after 2026-10-01.
    const permits: PtRequest['permits'] = [
      { kind: 'golden-visa', from: '2020-10-01', to: '2022-09-30' },
      { kind: 'golden-visa', from: '2022-10-01', to: '2024-09-30' },
      { kind: 'golden-visa', from: '2024-10-01', to: '2026-09-30' },
      { kind: 'ari-permanent', from: '2026-10-01' },
    ];
    // Renewal opens 90 days before 2026-09-30.
    const before = pathway(
      { simulationDate: '2026-07-01', permits },
      'PT-GOLDEN-VISA',
    );
    expect(before.status).toBe('FUTURE');
    expect(before.earliestDate).toBe('2026-07-02');
    for (const simulationDate of ['2026-10-01', '2026-11-22'])
      expect(
        pathway({ simulationDate, permits }, 'PT-GOLDEN-VISA').status,
      ).toBe('NOT_APPLICABLE');
  });

  test('a switch recorded before renewal opens makes renewal unnecessary', () => {
    // review75-4: renewal would open on 2026-07-02; the switch is 06-15.
    const permits: PtRequest['permits'] = [
      { kind: 'golden-visa', from: '2020-10-01', to: '2022-09-30' },
      { kind: 'golden-visa', from: '2022-10-01', to: '2024-09-30' },
      { kind: 'golden-visa', from: '2024-10-01', to: '2026-09-30' },
      { kind: 'ari-permanent', from: '2026-06-15' },
    ];
    const p = pathway(
      { simulationDate: '2026-06-01', permits },
      'PT-GOLDEN-VISA',
    );
    expect(p.status).toBe('NOT_APPLICABLE');
    expect(p.summary).toContain('2026-06-15');
    expect(p.summary).toContain('2026-07-02');
    // Also with days still short in the period that runs past the renewal.
    expect(
      pathway(
        {
          simulationDate: '2026-06-01',
          permits,
          trips: [{ departed: '2025-10-05', returned: '2026-12-01' }],
        },
        'PT-GOLDEN-VISA',
      ),
    ).toEqual(p);
  });

  test('the latest permanent residence decides, not the row order', () => {
    // review75-4: ordinary from 2021-01-01, for investment from 2026-01-01.
    const ordinary = {
      kind: 'permanent' as const,
      from: '2021-01-01',
      to: '2025-12-31',
    };
    const investment = { kind: 'ari-permanent' as const, from: '2026-01-01' };
    for (const permits of [
      [ordinary, investment],
      [investment, ordinary],
    ]) {
      const p = pathway(
        {
          simulationDate: '2026-11-22',
          permits,
          trips: [{ departed: '2022-01-01', returned: '2024-02-01' }],
        },
        'PT-PERMANENT',
      );
      expect(p.summary).toContain('2026-01-01');
      expect(p.checks[0].met).toBe(true);
    }
  });

  test('a golden visa forecast names the unconfirmed limit (PD-146)', () => {
    // review75-1: 6 months away on 2027-07-10 during the ARI card.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [
          { kind: 'golden-visa', from: '2025-08-10', to: '2027-08-10' },
        ],
        trips: [{ departed: '2027-01-10', returned: '2027-07-20' }],
      },
      'PT-PERMANENT',
    );
    expect(p.checks[1].met).toBe(true);
    expect(p.summary).toContain('2027-07-10');
    expect(p.summary).toContain('对黄金签证是否适用不明');
  });

  test('for the golden visa the absence rule is uncertain (PD-146)', () => {
    const p = pathway(
      {
        permits: [{ kind: 'golden-visa', from: '2020-03-15' }],
        trips: [{ departed: '2021-01-10', returned: '2021-07-11' }],
      },
      'PT-PERMANENT',
    );
    expect(p.checks[1].met).toBeUndefined();
    expect(p.earliestDate).toBe('2025-03-16');
  });

  test('not met when temporary residence ended', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'temporary', from: '2022-01-01', to: '2025-12-31' }],
      },
      'PT-PERMANENT',
    );
    expect(p.status).toBe('NOT_MET');
    expect(p.checks[0].met).toBe(false);
  });

  test('a residence visa does not count', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'visa', from: '2019-06-01', to: '2020-03-14' },
          { kind: 'temporary', from: '2020-03-15' },
        ],
      },
      'PT-PERMANENT',
    );
    expect(p.earliestDate).toBe('2025-03-16');
  });

  test('permanent residence held: absences of 24 months (art. 85 n.º 2 b)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [
          { kind: 'temporary', from: '2016-01-01', to: '2021-12-31' },
          { kind: 'permanent', from: '2022-01-01' },
        ],
        trips: [{ departed: '2023-01-01', returned: '2025-01-03' }],
      },
      'PT-PERMANENT',
    );
    expect(p.status).toBe('NOT_APPLICABLE');
    expect(p.checks[0].met).toBe(false);
    const fine = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'permanent', from: '2022-01-01' }],
      },
      'PT-PERMANENT',
    );
    expect(fine.checks[0].met).toBe(true);
  });

  test('an expired permanent card does not end permanent residence', () => {
    // review71-1: the permit has no time limit (art. 76 n.º 1–2).
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [
          { kind: 'temporary', from: '2016-10-01', to: '2021-09-30' },
          { kind: 'permanent', from: '2021-10-01', to: '2026-09-30' },
        ],
      },
      'PT-PERMANENT',
    );
    expect(p.status).toBe('NOT_APPLICABLE');
  });

  test('EU citizens fall outside the foreigners law (art. 4 n.º 2 a)', () => {
    // review71-1: a French citizen with no permits.
    for (const id of [
      'PT-PERMANENT',
      'PT-EU-LONG-TERM',
      'PT-GOLDEN-VISA',
    ] as const)
      expect(pathway({ route: 'eu', permits: [] }, id).status).toBe(
        'NOT_APPLICABLE',
      );
    expect(
      pathway({ route: 'eu', permits: [] }, 'PT-EU-LONG-TERM').summary,
    ).toContain('art. 125 n.º 1');
  });
});

test('EEA and Swiss citizens also fall outside the foreigners law', () => {
  // review71-2: a Norwegian with only a free-movement registration.
  for (const id of [
    'PT-PERMANENT',
    'PT-EU-LONG-TERM',
    'PT-GOLDEN-VISA',
  ] as const)
    expect(pathway({ route: 'eea', permits: [] }, id).status).toBe(
      'NOT_APPLICABLE',
    );
  // Not EU nationals for naturalisation: 10 years, registration not modelled.
  const p = pathway({ route: 'eea', permits: [] }, 'PT-NATURALISATION');
  expect(p.status).toBe('UNKNOWN');
  expect(p.summary).toContain('10 年');
  expect(p.summary).toContain('art. 15 n.º 2');
});

describe('EU long-term residence (Lei 23/2007 art. 125–126)', () => {
  test('5 years immediately before applying', () => {
    const p = pathway({}, 'PT-EU-LONG-TERM');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2025-03-16');
  });

  test('an absence just under 6 months keeps continuity', () => {
    const p = pathway(
      { trips: [{ departed: '2022-01-10', returned: '2022-07-10' }] },
      'PT-EU-LONG-TERM',
    );
    expect(p.earliestDate).toBe('2025-03-16');
  });

  test('6 months or more: count again once it leaves the 5 years', () => {
    const p = pathway(
      { trips: [{ departed: '2022-01-10', returned: '2022-07-11' }] },
      'PT-EU-LONG-TERM',
    );
    // Away from 2022-01-11 to 2022-07-10; the 5 years from the day after
    // 2022-07-11 end on 2027-07-11.
    expect(p.earliestDate).toBe('2027-07-12');
    expect(p.checks[1].met).toBe(false);
  });

  test('absences between the fewest and most days of 10 months', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        trips: [
          { departed: '2022-04-30', returned: '2022-10-01' },
          { departed: '2023-01-31', returned: '2023-07-04' },
        ],
      },
      'PT-EU-LONG-TERM',
    );
    // 153 + 153 = 306 days abroad: 10 months have 303 to 306 days, so the
    // simulation date is met only on a generous reading.
    expect(p.checks[2].met).toBeUndefined();
    expect(p.status).toBe('UNKNOWN');
    // From 2027-05-05 the 5 years start on 2022-05-04: 150 + 153 = 303.
    expect(p.summary).toContain('2027-05-05');
  });

  test('study counts at half (art. 126 n.º 3)', () => {
    const permits: PtRequest['permits'] = [
      { kind: 'study', from: '2019-01-01', to: '2022-12-31' },
      { kind: 'temporary', from: '2023-01-01' },
    ];
    // For 2026-01-02 the 1,827 days from 2021-01-01 need 3,654 half days:
    // 1,097 work days give 2,194, and 1,460 of the 1,461 study days the rest.
    const p = pathway(
      { simulationDate: '2024-01-01', permits },
      'PT-EU-LONG-TERM',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-01-02');
    // review71-1: met on 2026-11-22.
    const met = pathway(
      { simulationDate: '2026-11-22', permits },
      'PT-EU-LONG-TERM',
    );
    expect(met.status).toBe('MET');
    expect(met.checks[0].met).toBe(true);
  });

  test('within 6 months of a card expiring: unknown (PD-145)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'temporary', from: '2019-01-01', to: '2026-10-31' }],
      },
      'PT-EU-LONG-TERM',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.pendingDetails).toContain('PD-145');
  });

  test('EU long-term resident status already held (art. 130–131)', () => {
    // review71-2: a 7-month stay in Spain does not lose the status.
    const req: Partial<PtRequest> = {
      simulationDate: '2026-11-22',
      permits: [
        { kind: 'temporary', from: '2020-01-01', to: '2021-12-31' },
        { kind: 'temporary', from: '2022-01-01', to: '2025-01-01' },
        { kind: 'eu-long-term', from: '2025-01-02' },
      ],
      trips: [{ departed: '2025-03-01', returned: '2025-10-01' }],
    };
    const p = pathway(req, 'PT-EU-LONG-TERM');
    expect(p.status).toBe('NOT_APPLICABLE');
    expect(p.earliestDate).toBeUndefined();
    expect(p.summary).toContain('2025-01-02');
    expect(p.checks[0].met).toBe(true);
    // The permanent residence node no longer calls it an art. 76 permit.
    const permanent = pathway(req, 'PT-PERMANENT');
    expect(permanent.status).not.toBe('NOT_APPLICABLE');
    expect(permanent.summary).not.toContain('art. 76');
    expect(permanent.summary).toContain('欧盟长期居民');
    // 12 months away may lose it outside the EU; 6 years away loses it.
    const year = pathway(
      { ...req, trips: [{ departed: '2025-03-01', returned: '2026-03-02' }] },
      'PT-EU-LONG-TERM',
    );
    expect(year.checks[0].met).toBeUndefined();
    // An expired card does not end the status (art. 130 n.º 2).
    expect(
      pathway(
        {
          simulationDate: '2026-11-22',
          permits: [
            { kind: 'eu-long-term', from: '2020-01-01', to: '2025-01-01' },
          ],
        },
        'PT-EU-LONG-TERM',
      ).status,
    ).toBe('NOT_APPLICABLE');
  });

  test('the months after a study permit are no permit to apply with', () => {
    // review71-2: work to 2026-03-31, then study to 2026-10-31.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [
          { kind: 'temporary', from: '2021-04-01', to: '2026-03-31' },
          { kind: 'study', from: '2026-04-01', to: '2026-10-31' },
        ],
      },
      'PT-EU-LONG-TERM',
    );
    expect(p.status).toBe('NOT_MET');
  });

  test('continuous study counts the same as one card or two', () => {
    // review71-4: the first card's grace must not count study days in full.
    // For 2027-01-02 the 1,827 days from 2022-01-01 need 3,654 half days:
    // 1,097 work days give 2,194, and 1,460 of the 1,461 study days the rest.
    const work = { kind: 'temporary' as const, from: '2024-01-01' };
    const one = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [
          { kind: 'study', from: '2020-01-01', to: '2023-12-31' },
          work,
        ],
      },
      'PT-EU-LONG-TERM',
    );
    const two = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [
          { kind: 'study', from: '2020-01-01', to: '2021-12-31' },
          { kind: 'study', from: '2022-01-01', to: '2023-12-31' },
          work,
        ],
      },
      'PT-EU-LONG-TERM',
    );
    expect(one.status).toBe('FUTURE');
    expect(one.earliestDate).toBe('2027-01-02');
    expect(two.status).toBe(one.status);
    expect(two.earliestDate).toBe(one.earliestDate);
    expect(two.summary).toBe(one.summary);
  });

  test('a trip under way on the simulation date counts so far', () => {
    // review71-4: 20 days abroad by 2026-11-22; 6 months on 2027-05-01.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'temporary', from: '2019-01-01' }],
        trips: [{ departed: '2026-11-01', returned: '2027-07-01' }],
      },
      'PT-EU-LONG-TERM',
    );
    expect(p.status).toBe('MET');
    expect(p.checks[1].met).toBe(true);
    expect(p.summary).toContain('2027-05-01');
  });

  test('each planned trip gets its own loss forecast', () => {
    // review75-1: a past year away must not hide the next one.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'eu-long-term', from: '2019-01-01' }],
        trips: [
          { departed: '2021-01-01', returned: '2022-02-01' },
          { departed: '2027-01-01', returned: '2033-02-01' },
        ],
      },
      'PT-EU-LONG-TERM',
    );
    expect(p.checks[0].met).toBeUndefined();
    expect(p.summary).toContain('2028-01-01');
    expect(p.summary).toContain('2033-01-01');
    expect(p.summary).toContain('art. 129 n.º 9');
    expect(p.summary).toContain('art. 131 n.º 6');
  });

  test('a planned trip is followed past the calculation horizon', () => {
    // review75-3: 6 years on 2037-01-01, after 2036-11-22.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'eu-long-term', from: '2019-01-01' }],
        trips: [{ departed: '2031-01-01', returned: '2037-02-01' }],
      },
      'PT-EU-LONG-TERM',
    );
    expect(p.summary).toContain('2032-01-01');
    expect(p.summary).toContain('2037-01-01');
  });

  test('every planned trip that reaches 12 months is listed', () => {
    // review75-2: 12 months on 2028-01-01 and 2030-01-01, 6 years on
    // 2035-01-01.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'eu-long-term', from: '2019-01-01' }],
        trips: [
          { departed: '2027-01-01', returned: '2028-02-01' },
          { departed: '2029-01-01', returned: '2035-02-01' },
        ],
      },
      'PT-EU-LONG-TERM',
    );
    expect(p.summary).toContain('2028-01-01、2030-01-01');
    expect(p.summary).toContain('2035-01-01');
  });

  test('a newer study permit ends the grace of the work permit before', () => {
    // review71-3: on 2026-11-22 only the study permit is held.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [
          { kind: 'temporary', from: '2021-09-01', to: '2023-08-31' },
          { kind: 'temporary', from: '2023-09-01', to: '2026-08-31' },
          { kind: 'study', from: '2026-09-01', to: '2028-08-31' },
        ],
      },
      'PT-EU-LONG-TERM',
    );
    expect(p.status).toBe('NOT_MET');
  });

  test('planned trips are a forecast, not a loss on the simulation date', () => {
    // review71-3: away from 2027-01-02, 6 years on 2033-01-01.
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'eu-long-term', from: '2025-01-01' }],
        trips: [{ departed: '2027-01-01', returned: '2033-01-03' }],
      },
      'PT-EU-LONG-TERM',
    );
    expect(p.status).toBe('NOT_APPLICABLE');
    expect(p.checks[0].met).toBe(true);
    expect(p.summary).toContain('2033-01-01');
    // Task 75: 12 months away on 2028-01-01 comes first, and may lose it
    // outside the EU; the exceptions are named.
    expect(p.summary).toContain('2028-01-01');
    expect(p.summary).toContain('art. 131 n.º 2–3');
    // The same 6 years already behind you: lost.
    const lost = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'eu-long-term', from: '2015-01-01' }],
        trips: [{ departed: '2016-01-01', returned: '2022-01-03' }],
      },
      'PT-EU-LONG-TERM',
    );
    expect(lost.checks[0].met).toBe(false);
  });

  test('a study permit holder cannot apply', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permits: [{ kind: 'study', from: '2015-01-01' }],
      },
      'PT-EU-LONG-TERM',
    );
    expect(p.status).toBe('NOT_MET');
  });
});

// Task 264: cards that ended from 2020-02-22 to 2025-06-30 (DL 85-B/2025) keep
// the right of residence until 2026-04-15, others for six months (PD-145).
describe('the time after a card ended', () => {
  const years = [
    'PT-NATURALISATION',
    'PT-PERMANENT',
    'PT-EU-LONG-TERM',
  ] as const;
  const at = (simulationDate: string, permits: PtRequest['permits']) =>
    years.map(
      (id) => pathway({ route: 'cplp', simulationDate, permits }, id).status,
    );
  const card = (from: string, to?: string) => ({
    kind: 'temporary' as const,
    from,
    to,
  });
  const study = (from: string) => ({
    kind: 'study' as const,
    from,
    to: '2022-08-31',
  });

  test.each([
    ['2018-01-01', '2020-02-21', '2023-01-01', 'FUTURE', 'FUTURE'],
    ['2018-01-01', '2020-02-22', '2023-01-01', 'UNKNOWN', 'UNKNOWN'],
    ['2019-12-01', '2025-06-30', '2026-04-15', 'UNKNOWN', 'UNKNOWN'],
    ['2019-12-01', '2025-06-30', '2026-04-16', 'UNKNOWN', 'UNKNOWN'],
    // One day without it breaks the five years; the seven add up.
    ['2019-12-01', '2025-06-30', '2026-04-17', 'UNKNOWN', 'FUTURE'],
    ['2019-12-01', '2025-07-01', '2026-04-16', 'FUTURE', 'FUTURE'],
    ['2019-12-01', '2025-07-01', '2026-01-02', 'UNKNOWN', 'UNKNOWN'],
    ['2019-12-01', '2025-07-01', '2026-01-03', 'UNKNOWN', 'FUTURE'],
  ])(
    'a card from %s to %s and the next from %s: nationality %s, the others %s',
    (from, to, next, nationality, others) => {
      expect(at('2026-12-22', [card(from, to), card(next)])).toEqual([
        nationality,
        others,
        others,
      ]);
    },
  );

  test('with no new card, the right of residence has to cover the day itself', () => {
    const last = (to: string, day: string) => at(day, [card('2018-01-01', to)]);
    const [open, over] = ['UNKNOWN', 'NOT_MET'].map((x) => [x, x, x]);
    expect(last('2025-06-30', '2026-04-15')).toEqual(open);
    expect(last('2025-06-30', '2026-04-16')).toEqual(over);
    expect(last('2025-07-01', '2026-01-01')).toEqual(open);
    expect(last('2025-07-01', '2026-01-02')).toEqual(over);
    // The card before does not lend its longer time to the one after it.
    const renewed = [
      card('2018-01-01', '2023-08-31'),
      card('2023-09-01', '2025-08-31'),
    ];
    expect(at('2026-02-28', renewed)).toEqual(open);
    expect(at('2026-03-01', renewed)).toEqual(over);
  });

  // Each date's five years are 1,827 days, or 3,654 half days. Study gives
  // 1,096, the gap one for each of its days, and work two for each day.
  test.each([
    // Within six months: 122 days, then 1,218 days of work.
    ['2023-01-01', '2026-05-02', '2026-05-03', '2028-01-02'],
    // 731 days, then 914 days of work.
    ['2024-09-01', '2027-03-03', '2027-03-04', '2029-09-02'],
  ])(
    'the time after a study card counts at half for EU status: work from %s',
    (workFrom, before, day, sure) => {
      const record = [study('2019-09-01'), card(workFrom)];
      const eu = (simulationDate: string) =>
        pathway({ simulationDate, permits: record }, 'PT-EU-LONG-TERM');
      expect(eu(before)).toMatchObject({
        status: 'FUTURE',
        earliestDate: sure,
        summary: expect.stringContaining(`也可能提前到 ${day}`),
      });
      expect(eu(day).status).toBe('UNKNOWN');
    },
  );

  test('the time after a study card counts in full elsewhere, but is no permit to apply for EU status with', () => {
    const record = [study('2019-09-01'), card('2024-09-01')];
    expect(at('2026-12-22', record)).toEqual(['UNKNOWN', 'UNKNOWN', 'FUTURE']);
    // Whatever the years (art. 125 n.º 2 a).
    for (const day of ['2022-10-01', '2026-04-15'])
      expect(at(day, [study('2010-01-01')]), day).toEqual([
        'UNKNOWN',
        'UNKNOWN',
        'NOT_MET',
      ]);
  });

  test('an application already made is judged on the day it was made', () => {
    // Under the earlier law, five years with the card ended in 2025.
    const filed = (to: string, pendingApplication: string) =>
      pathway(
        {
          route: 'cplp',
          simulationDate: '2026-11-22',
          permits: [card('2019-12-01', to)],
          residenceApplied: '2019-06-01',
          pendingApplication,
        },
        'PT-NATURALISATION',
      );
    expect(filed('2025-06-30', '2026-04-15').status).toBe('UNKNOWN');
    expect(filed('2025-06-30', '2026-04-16').status).toBe('NOT_MET');
    expect(filed('2025-07-01', '2026-01-01').status).toBe('UNKNOWN');
    expect(filed('2025-07-01', '2026-01-02').status).toBe('NOT_MET');
    // Under the current law, seven years with the gap to the next card.
    const renewed = (to: string) =>
      pathway(
        {
          route: 'cplp',
          simulationDate: '2026-12-20',
          permits: [card('2019-10-01', to), card('2026-04-16')],
          pendingApplication: '2026-12-10',
        },
        'PT-NATURALISATION',
      );
    expect(renewed('2025-06-30')).toMatchObject({
      status: 'UNKNOWN',
      summary: expect.stringContaining('递交时可能已经有 7 年合法居留'),
    });
    expect(renewed('2025-07-01').status).toBe('NOT_MET');
  });

  test('the summary opens with the conclusion and says who recognises what', () => {
    const text = (
      locale: 'zh-CN' | 'en',
      id: PtPathwayId,
      ...permits: PtRequest['permits']
    ) =>
      pathway(
        { route: 'cplp', simulationDate: '2026-12-22', locale, permits },
        id,
      ).summary;
    const special = [card('2021-01-01', '2024-03-01'), card('2025-06-01')];
    expect(text('zh-CN', 'PT-PERMANENT', ...special)).toBe(
      '模拟日可能已经持临时居留许可满 5 年，要看居留卡到期后的时间算不算。AIMA 承认在 2020-02-22 至 2025-06-30 到期的居留卡，居留权保持到 2026-04-15，但没有说这段时间算不算永久居留要求的持有年限（PD-145）。AIMA 的居留年限证明（certidão de contagem do tempo de residência）上写有它算的年数，只能在葡萄牙境内上网申请：certidao.aima.gov.pt。不算的话，最早是 2030-06-02。',
    );
    expect(text('en', 'PT-PERMANENT', ...special)).toBe(
      'You may already have held temporary residence for 5 years on the simulation date, depending on whether the time after a card ended counts. AIMA says the right of residence lasts until 2026-04-15 for cards that ended between 2020-02-22 and 2025-06-30, but not whether that time counts toward the years permanent residence requires (PD-145). AIMA’s certificate (certidão de contagem do tempo de residência) shows the time it counts; it can only be requested online, from within Portugal, at certidao.aima.gov.pt. If it does not count, the earliest date is 2030-06-02.',
    );
    // Six months for a card that ended later; nationality also counts the
    // visa here.
    expect(
      text(
        'zh-CN',
        'PT-NATURALISATION',
        { kind: 'visa', from: '2019-11-01', to: '2020-02-29' },
        card('2020-03-01', '2026-10-01'),
      ),
    ).toBe(
      '模拟日可能已经有 7 年合法居留，要看居留卡到期后的时间算不算（另外计入居留签证期间，PD-140）。AIMA 承认居留卡到期后 6 个月内居留权还在，但没有说这段时间算不算入籍要求的合法居留（PD-145）。AIMA 的居留年限证明（certidão de contagem do tempo de residência）上写有它算的年数，只能在葡萄牙境内上网申请：certidao.aima.gov.pt。不算的话，现在还不满足。',
    );
  });
});

// Task 264, round 1: visas that ended from 2020-02-22 on were accepted until
// 2025-06-30 (DL 41-A/2024), which only nationality might count (PD-140).
describe('the date on the last card (task 273)', () => {
  const dates = (simulationDate: string, permits: PtRequest['permits']) =>
    (['PT-NATURALISATION', 'PT-PERMANENT', 'PT-EU-LONG-TERM'] as const).map(
      (id) => pathway({ simulationDate, permits }, id).earliestDate,
    );
  const ari = (from: string, to?: string) => ({
    kind: 'golden-visa' as const,
    from,
    to,
  });

  test('it is when to renew: the projection goes on after it', () => {
    const permits = [
      ari('2024-03-01', '2026-02-28'),
      ari('2026-03-01', '2028-02-29'),
    ];
    const renewed = ['2034-03-02', '2029-03-02', '2029-03-02'];
    expect(dates('2026-12-24', permits)).toEqual(renewed);
    expect(dates('2026-12-24', [permits[0], ari('2026-03-01')])).toEqual(
      renewed,
    );
    const at = { simulationDate: '2026-12-24', permits };
    for (const id of ['PT-NATURALISATION', 'PT-PERMANENT'] as const) {
      expect(pathway(at, id).assumptions.at(-1)).toContain(
        '最后一张许可的卡面到期日（2028-02-29）之后当作按时续期来推算。',
      );
      expect(pathway({ ...at, locale: 'en' }, id).assumptions.at(-1)).toContain(
        'After the date on the last card (2028-02-29)',
      );
    }
    // The renewal window still goes by the date on the card.
    const renewal = pathway(at, 'PT-GOLDEN-VISA');
    expect(renewal.earliestDate).toBe('2027-12-01');
    expect(renewal.assumptions.join()).not.toContain('卡面到期日');
  });

  test('a first card still to start is renewed as well', () => {
    expect(
      dates('2026-12-24', [
        { kind: 'temporary', from: '2027-01-10', to: '2029-01-09' },
      ]).slice(1),
    ).toEqual(['2032-01-11', '2032-01-11']);
  });

  test('a card with another after it ends on its date', () => {
    const permits = [
      ari('2024-03-01', '2027-02-28'),
      ari('2027-06-01', '2029-05-31'),
    ];
    expect(dates('2026-12-24', permits).slice(1)).toEqual([
      '2032-06-02',
      '2032-06-02',
    ]);
  });

  test('nor is a card that has ended, or a residence visa', () => {
    const ended = pathway(
      {
        simulationDate: '2027-01-10',
        permits: [ari('2024-01-10', '2026-06-30')],
      },
      'PT-PERMANENT',
    );
    expect(ended.status).toBe('NOT_MET');
    expect(ended.assumptions.join()).not.toContain('卡面到期日');
    expect(
      pathway(
        {
          route: 'cplp',
          simulationDate: '2026-12-24',
          permits: [{ kind: 'visa', from: '2026-12-01', to: '2027-03-31' }],
        },
        'PT-NATURALISATION',
      ),
    ).toMatchObject({ status: 'NOT_MET', possibleDate: undefined });
  });

  describe('a golden visa, whose renewal is checked on its own', () => {
    // Renewal is applied for from 2026-10-11 to 2026-12-10. The two years from
    // 2026-01-10 need 14 days in Portugal.
    const permits = [
      ari('2023-01-10', '2025-01-09'),
      ari('2025-01-10', '2027-01-09'),
    ];
    const years = [
      'PT-NATURALISATION',
      'PT-PERMANENT',
      'PT-EU-LONG-TERM',
    ] as const;
    const at = (
      simulationDate: string,
      trips: PtRequest['trips'],
      id: PtPathwayId,
      locale?: 'en',
    ) => pathway({ simulationDate, permits, trips, locale }, id);
    const renewed =
      '最后一张许可的卡面到期日（2027-01-09）之后当作按时续期来推算。';
    const late =
      '黄金签证没有在期限内申请续期，这个日期以 AIMA 仍给续期为前提。';

    test('in time and with the days: renewed, if that is granted', () => {
      const open = at('2026-11-01', [], 'PT-PERMANENT');
      expect(open.earliestDate).toBe('2028-01-11');
      expect(open.assumptions.at(-1)).toContain(
        renewed + '这以黄金签证续期获准为前提。',
      );
    });

    // The days short are of a period that runs past the card, as told in the
    // tests on the stays below.
    test.each([
      ['on time', []],
      ['the days short', [{ departed: '2025-02-01', returned: '2027-05-01' }]],
    ])(
      'past the deadline, %s: still renewed, saying that it is late',
      (_, trips) => {
        const day = '2026-12-24';
        expect(at(day, trips, 'PT-GOLDEN-VISA').status).toBe('UNKNOWN');
        expect(at(day, trips, 'PT-PERMANENT').earliestDate).toBe('2028-01-11');
        for (const id of years)
          expect(at(day, trips, id).assumptions.at(-1), id).toContain(
            renewed + late,
          );
        expect(
          at(day, trips, 'PT-PERMANENT', 'en').assumptions.at(-1),
        ).toContain(
          'The golden visa’s renewal was not applied for in time, so this date depends on AIMA still renewing it.',
        );
      },
    );

    test.each([
      [
        'the first year is over with 3 days',
        '2026-11-01',
        [{ departed: '2023-01-12', returned: '2024-02-01' }],
      ],
      [
        'the next two years are over with 3 days',
        '2026-11-01',
        [{ departed: '2024-01-12', returned: '2026-02-01' }],
      ],
      [
        'the same past the deadline',
        '2026-12-24',
        [{ departed: '2024-01-12', returned: '2026-02-01' }],
      ],
    ])('%s: it ends on the date on the card', (_, day, trips) => {
      expect(at(day, trips, 'PT-GOLDEN-VISA').status).toBe('NOT_MET');
      for (const id of years) {
        const p = at(day, trips, id);
        expect(p, id).toMatchObject({
          status: 'NOT_MET',
          earliestDate: undefined,
        });
        expect(p.assumptions.at(-1)).toContain(
          '按录入的出境，黄金签证的最低停留天数到卡面到期日（2027-01-09）已补不够，续期无望，只算到那天。',
        );
        expect(p.assumptions.at(-1)).not.toContain('当作按时续期来推算');
      }
      expect(at(day, trips, 'PT-PERMANENT', 'en').assumptions.at(-1)).toContain(
        'can no longer be met by the date on the card (2027-01-09)',
      );
    });

    test('with the next card on record, the deadline of the one before is no bar', () => {
      expect(
        pathway(
          {
            simulationDate: '2026-12-24',
            permits: [...permits, ari('2027-01-10', '2029-01-09')],
          },
          'PT-NATURALISATION',
        ),
      ).toMatchObject({
        earliestDate: '2033-01-11',
        assumptions: expect.arrayContaining([
          expect.stringContaining('这以黄金签证续期获准为前提'),
        ]),
      });
    });

    // Filed, or with AIMA's receipt or payment proof of that day, which is not
    // the filing day when it comes after the deadline.
    test.each([
      ['filedOn', '递交日期', ''],
      [
        'receiptIssuedOn',
        '回执签发日',
        '，是否逾期看实际递交日（art. 78 n.º 1）',
      ],
      [
        'paymentProofIssuedOn',
        '缴费凭证签发日',
        '，是否逾期看实际递交日（art. 78 n.º 1）',
      ],
    ] as const)(
      'a renewal filed in time is checked on that day: %s',
      (date, name, depends) => {
        const renewal = (day: string, simulationDate = '2026-12-24') =>
          pathway(
            { simulationDate, permits, renewal: { [date]: day } },
            'PT-GOLDEN-VISA',
          );
        for (const day of ['2026-10-11', '2026-12-10']) {
          const filed = renewal(day);
          expect(filed.status, day).toBe('MET');
          expect(filed.checks[0].met).toBe(true);
          expect(filed.summary).toMatch(
            new RegExp(`^按所填日期 ${day}，续期已在期限内递交`),
          );
        }
        // After the card has ended too, while AIMA decides.
        expect(renewal('2026-11-20', '2027-01-20').checks[0].met).toBe(true);
        // Too early is open, the regulation not saying what becomes of it, and
        // too late, the law only fining it. What is still to come, or was filed
        // for this card itself before it began, leaves its renewal to be filed.
        const decides = '能不能续以 AIMA 的决定为准。';
        for (const [day, told, toFile] of [
          [
            '2024-12-01',
            `，这一期限已过；按所填答案还没有递交，${decides}`,
            true,
          ],
          [
            '2026-10-10',
            `条例写的续期窗口是到期前 90 天至 30 天，按卡面到期日 2027-01-09 为 2026-10-11 至 2026-12-10；所填日期 2026-10-10 早了 1 天，${decides}条例只写“可以”在这段时间申请（DR 84/2007 art. 63 n.º 16），没有写提早递交的怎么处理；法律只规定最晚在到期前 30 天申请（art. 78 n.º 1）。`,
            false,
          ],
          [
            '2026-12-11',
            `，所填的${name} 2026-12-11 晚于这一期限${depends}，${decides}`,
            false,
          ],
          [
            '2026-12-25',
            `，这一期限已过；按所填答案还没有递交，${decides}`,
            true,
          ],
        ] as const) {
          const path = renewal(day);
          expect(path, day).toMatchObject({
            status: 'UNKNOWN',
            renewalWindow: undefined,
            summary: expect.stringContaining(told),
          });
          expect(path.summary.includes('续期平台'), day).toBe(toFile);
        }
        // Early is open before the period and in it too, while it can still be
        // filed in time.
        for (const simulationDate of ['2026-10-10', '2026-12-10']) {
          const path = renewal('2026-10-10', simulationDate);
          expect(path, simulationDate).toMatchObject({
            status: 'UNKNOWN',
            renewalWindow: { from: '2026-10-11', to: '2026-12-10' },
            summary: expect.stringContaining(
              '；所填日期 2026-10-10 早了 1 天，',
            ),
          });
          expect(path.checks[0].met).toBeUndefined();
        }
        // A paper from after the period tells of this renewal, not one from
        // long before it; the filing date itself goes first.
        const both = (dates: object) =>
          pathway(
            { simulationDate: '2026-12-24', permits, renewal: dates },
            'PT-GOLDEN-VISA',
          ).summary;
        expect(
          both({
            receiptIssuedOn: '2025-03-01',
            paymentProofIssuedOn: '2026-12-20',
          }),
        ).toContain('所填的缴费凭证签发日 2026-12-20 晚于这一期限，');
        // Either of them within the period is enough.
        expect(
          both({
            receiptIssuedOn: '2026-12-20',
            paymentProofIssuedOn: '2026-12-10',
          }),
        ).toContain('按所填日期 2026-12-10，续期已在期限内递交');
        expect(
          both({
            filedOn: '2026-10-01',
            receiptIssuedOn: '2025-03-01',
            paymentProofIssuedOn: '2026-12-20',
          }),
        ).toContain('；所填日期 2026-10-01 早了 10 天，');
        // The projections say so once the period is over.
        for (const [day, told] of [
          [
            '2026-10-10',
            '黄金签证的续期递交得早于可以申请的时间，这个日期以 AIMA 给续期为前提。',
          ],
          ['2026-11-20', '这以黄金签证续期获准为前提。'],
          [
            '2026-12-20',
            depends
              ? `黄金签证续期的${name}晚于期限，是否逾期看实际递交日，这个日期以 AIMA 给续期为前提。`
              : late,
          ],
        ])
          expect(
            pathway(
              {
                simulationDate: '2026-12-24',
                permits,
                renewal: { [date]: day },
              },
              'PT-PERMANENT',
            ).assumptions.at(-1),
            day,
          ).toContain(renewed + told);
      },
    );

    // A paper comes after the filing, so it does not tell when that was once
    // the day itself is given.
    test.each(['receiptIssuedOn', 'paymentProofIssuedOn'] as const)(
      'the filing date counts alone, without a look at the paper: %s',
      (paper) => {
        for (const [filedOn, issuedOn, status, told] of [
          [
            '2026-10-10',
            '2026-10-13',
            'UNKNOWN',
            '；所填日期 2026-10-10 早了 1 天，',
          ],
          [
            '2026-12-11',
            '2026-12-10',
            'UNKNOWN',
            '，所填的递交日期 2026-12-11 晚于这一期限，',
          ],
          [
            '2026-10-11',
            '2026-12-20',
            'MET',
            '按所填日期 2026-10-11，续期已在期限内递交',
          ],
          // Not filed yet on the simulation date.
          ['2026-12-25', '2026-10-13', 'UNKNOWN', '；按所填答案还没有递交，'],
          // One for the renewal of the card before leaves it to the paper.
          [
            '2025-01-09',
            '2026-10-13',
            'MET',
            '按所填日期 2026-10-13，续期已在期限内递交',
          ],
        ] as const)
          expect(
            pathway(
              {
                simulationDate: '2026-12-24',
                permits,
                renewal: { filedOn, [paper]: issuedOn },
              },
              'PT-GOLDEN-VISA',
            ),
            filedOn,
          ).toMatchObject({
            status,
            summary: expect.stringContaining(told),
          });
      },
    );

    test('filed in time, days short in a period then still running are to be confirmed', () => {
      const filed = (simulationDate: string) =>
        pathway(
          {
            simulationDate,
            permits,
            trips: [{ departed: '2025-02-01', returned: '2026-12-20' }],
            renewal: { filedOn: '2026-11-20' },
          },
          'PT-GOLDEN-VISA',
        );
      const open = filed('2026-12-24');
      expect(open).toMatchObject({
        status: 'UNKNOWN',
        renewalWindow: undefined,
      });
      expect(open.checks.map((c) => c.met)).toEqual([true, undefined]);
      expect(open.summary).toContain(
        '2026-01-10 至 2028-01-09 这一期递交续期时还没结束，到递交那天（2026-11-20）在葡萄牙 0 天，还差 14 天，2027-01-02 才住满。条例没有写续期时要不要先住满还没结束的一期。',
      );
      // Making them up after filing leaves the same question.
      expect(filed('2027-01-02')).toMatchObject({ status: 'UNKNOWN' });
    });
  });

  describe('a golden visa period the trips entered leave short to its end', () => {
    // The card runs to 2027-06-14; the next ones to 2029-06-14, 2031-06-14.
    const dates = (departed: string, returned: string, locale?: 'en') => {
      const request = {
        simulationDate: '2026-12-26',
        permits: [ari('2025-06-15', '2027-06-14')],
        trips: [{ departed, returned }],
        locale,
      };
      const [renewal, ...others] = (
        [
          'PT-GOLDEN-VISA',
          'PT-PERMANENT',
          'PT-EU-LONG-TERM',
          'PT-NATURALISATION',
        ] as const
      ).map((id) => pathway(request, id));
      return {
        renewal,
        years: others.map((p) => p.earliestDate ?? p.sureDate),
        notes: others.map((p) => p.assumptions.at(-1)),
      };
    };

    test('running at this renewal: counted to the end of the next card', () => {
      const { renewal, years, notes } = dates('2025-07-01', '2028-07-01');
      expect(renewal).toMatchObject({
        status: 'UNKNOWN',
        renewalWindow: { from: '2027-03-16', to: '2027-05-15' },
      });
      expect(renewal.checks[1].note).toContain('到这一期结束也住不满');
      expect(years).toEqual([undefined, undefined, undefined]);
      for (const note of notes)
        expect(note).toContain(
          '这以黄金签证续期获准为前提。按录入的出境，黄金签证 2026-06-15 至 2028-06-14 这一期住不满 14 天，此后续期无望，按续期推算只算到 2029-06-14。',
        );
      // Five years within that card still count.
      expect(
        pathway(
          {
            simulationDate: '2026-12-26',
            permits: [
              ari('2023-06-15', '2025-06-14'),
              ari('2025-06-15', '2027-06-14'),
            ],
            trips: [{ departed: '2025-07-01', returned: '2028-07-01' }],
          },
          'PT-PERMANENT',
        ).earliestDate,
      ).toBe('2028-06-16');
    });

    test('a later one: counted to the end of the card it ends in', () => {
      const { renewal, years, notes } = dates('2028-06-20', '2030-06-20', 'en');
      expect(renewal.status).toBe('FUTURE');
      expect(years).toEqual(['2030-06-16', undefined, undefined]);
      for (const note of notes)
        expect(note).toContain(
          'the golden visa’s period from 2028-06-15 to 2030-06-14 stays short of 14 days, so later renewals are not to be expected and it is taken as renewed only to 2031-06-14.',
        );
      // One day more in Portugal, and it has its days: 15 to 28 June 2028.
      expect(dates('2028-06-28', '2030-06-20').years[2]).toBe('2035-06-16');
    });

    test('past the deadline as well: both are said', () => {
      const late = pathway(
        {
          simulationDate: '2027-05-20',
          permits: [ari('2025-06-15', '2027-06-14')],
          trips: [{ departed: '2025-07-01', returned: '2028-07-01' }],
        },
        'PT-PERMANENT',
      );
      expect(late.assumptions.at(-1)).toMatch(
        /黄金签证没有在期限内申请续期，这个日期以 AIMA 仍给续期为前提。按录入的出境，黄金签证 2026-06-15 至 2028-06-14 这一期住不满/,
      );
    });
  });

  test('student permits are renewed, traineeships and volunteers noted', () => {
    const p = pathway(
      {
        simulationDate: '2026-12-24',
        permits: [{ kind: 'study', from: '2024-09-01', to: '2027-08-31' }],
      },
      'PT-PERMANENT',
    );
    expect(p.earliestDate).toBe('2029-09-02');
    expect(p.assumptions.at(-1)).toContain('志愿者许可不能续期');
  });

  test('an ordinary permit after study may be one to look for work, with its own limit', () => {
    const last = (
      before: PtRequest['permits'][number]['kind'],
      kind: PtRequest['permits'][number]['kind'],
      locale?: 'en',
    ) =>
      pathway(
        {
          simulationDate: '2026-12-24',
          locale,
          permits: [
            { kind: before, from: '2023-09-01', to: '2026-08-31' },
            { kind, from: '2026-09-01', to: '2027-08-31' },
          ],
        },
        'PT-PERMANENT',
      ).assumptions.at(-1);
    expect(last('study', 'temporary')).toContain(
      '学习或研究结束后找工作或创业用的许可最长 1 年（Lei 23/2007 art. 122 n.º 1 p），有雇佣或服务合同才能续期（DR 84/2007 art. 63 n.º 15），没有的不适用这样的推算。',
    );
    expect(last('study', 'temporary', 'en')).toContain('lasts 1 year at most');
    for (const text of [
      last('temporary', 'temporary'),
      last('study', 'study'),
      last('study', 'golden-visa'),
    ])
      expect(text).not.toContain('找工作');
  });
});

describe('the time after a residence visa ended', () => {
  const visa = (from: string, to: string) => ({
    kind: 'visa' as const,
    from,
    to,
  });
  const card = (from: string) => ({ kind: 'temporary' as const, from });
  const nationality = (
    simulationDate: string,
    permits: PtRequest['permits'],
    locale: 'zh-CN' | 'en' = 'zh-CN',
  ) =>
    pathway(
      { route: 'cplp', simulationDate, permits, locale },
      'PT-NATURALISATION',
    );

  test('it reaches the first card, from 2020-02-22 to 2025-06-30', () => {
    // The first card starts on 2020-12-01; the visa alone is not enough.
    const ended = (to: string) =>
      nationality('2027-01-10', [visa('2019-10-25', to), card('2020-12-01')]);
    expect(ended('2020-02-21')).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2027-12-02',
    });
    expect(ended('2020-02-22')).toMatchObject({
      status: 'UNKNOWN',
      summary:
        '模拟日可能已经有 7 年合法居留，要看签证到期后的时间算不算（另外计入居留签证期间，PD-140）。AIMA 承认在 2020-02-22 及以后到期的签证，有效到 2025-06-30，但没有说这段时间算不算入籍要求的合法居留（PD-140）。AIMA 的居留年限证明（certidão de contagem do tempo de residência）上写有它算的年数，只能在葡萄牙境内上网申请：certidao.aima.gov.pt。不算的话，最早是 2027-12-02。',
    });
  });

  test('it ends on 2025-06-30 when the first card comes later', () => {
    // 171 days to 2025-06-30, then 2,385 from 2025-09-02: 2,556 days, the
    // fewest seven years can have.
    const p = nationality(
      '2026-12-18',
      [visa('2025-01-10', '2025-05-09'), card('2025-09-01')],
      'en',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.summary).toContain(
      'It could be as early as 2032-03-14, depending on whether the time after your visa ended counts',
    );
    expect(p.summary).toContain(
      'AIMA says visas that ended on or after 2020-02-22 stayed valid until 2025-06-30, but not whether that time counts',
    );
  });

  test('next to time after a card, both are named', () => {
    const { summary } = nationality('2027-01-10', [
      visa('2020-01-01', '2020-04-30'),
      { ...card('2020-12-01'), to: '2024-03-01' },
      card('2025-06-01'),
    ]);
    expect(summary).toContain('要看签证和居留卡到期后的时间算不算');
    expect(summary).toContain('（PD-145、PD-140）');
  });

  test('permanent and EU long-term residence count from the first card', () => {
    const permits = [visa('2021-01-01', '2021-04-30'), card('2022-02-01')];
    for (const simulationDate of ['2026-12-18', '2027-02-02'])
      for (const id of ['PT-PERMANENT', 'PT-EU-LONG-TERM'] as const)
        expect(pathway({ simulationDate, permits }, id), id).toEqual(
          pathway({ simulationDate, permits: permits.slice(1) }, id),
        );
  });
});

describe('golden visa (ARI) renewal and minimum stays', () => {
  const card = {
    permits: [
      { kind: 'golden-visa' as const, from: '2024-01-10', to: '2026-01-09' },
    ],
  };

  test('no golden visa: not applicable', () => {
    expect(pathway({}, 'PT-GOLDEN-VISA').status).toBe('NOT_APPLICABLE');
  });

  test('no expiry entered: unknown', () => {
    const p = pathway(
      { permits: [{ kind: 'golden-visa', from: '2024-01-10' }] },
      'PT-GOLDEN-VISA',
    );
    expect(p.status).toBe('UNKNOWN');
  });

  test('renewal from 90 to 30 days before expiry', () => {
    const p = pathway(
      { ...card, simulationDate: '2025-06-01' },
      'PT-GOLDEN-VISA',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2025-10-11');
    expect(p.summary).toContain('2025-12-10');
    // The investment is kept for 5 years from the grant.
    expect(p.summary).toContain('2029-01-10');
    // Where to file, until it is filed.
    const portal =
      '黄金签证的续期申请和缴费，AIMA 从 2026-02-16 起只在它的续期平台（Portal de Renovações，portal-renovacoes.aima.gov.pt）办理。';
    expect(p.summary).toContain(`续期后每次 2 年。${portal}`);
    expect(p.checks[0].note).toContain(portal);
    expect(p.checks[0].sources.map(({ srcId }) => srcId)).toContain('SRC-878');
    const filed = pathway(
      {
        ...card,
        simulationDate: '2025-12-20',
        renewal: { filedOn: '2025-12-01' },
      },
      'PT-GOLDEN-VISA',
    );
    expect(filed.status).toBe('MET');
    expect(filed.summary).not.toContain('续期平台');
    expect(filed.checks[0].sources.map(({ srcId }) => srcId)).not.toContain(
      'SRC-878',
    );
    expect(
      pathway({ ...card, simulationDate: '2025-12-10' }, 'PT-GOLDEN-VISA')
        .status,
    ).toBe('MET');
    expect(
      pathway({ ...card, simulationDate: '2025-12-11' }, 'PT-GOLDEN-VISA'),
    ).toMatchObject({
      status: 'UNKNOWN',
      sureDate: undefined,
      renewalWindow: undefined,
    });
  });

  // Task 293: DL 85-B/2025 kept cards that ended by 2025-06-30 valid, and AIMA
  // renews golden visas on its portal alone, those that ended from 2020-02-22
  // on too (FAQ n.º 21).
  test('past the deadline: a fine, and what AIMA says of cards that ended', () => {
    const renewal = (
      to: string,
      filedOn?: string,
      locale?: 'en',
      simulationDate = '2027-04-01',
    ) => {
      const p = pathway(
        {
          simulationDate,
          permits: [
            {
              kind: 'golden-visa',
              from: `${+to.slice(0, 4) - 2}${to.slice(4)}`,
              to,
            },
          ],
          renewal: { filedOn },
          locale,
        },
        'PT-GOLDEN-VISA',
      );
      expect(p.status, to).toBe('UNKNOWN');
      expect(p.checks.map((c) => c.met)).toEqual([undefined, true]);
      return {
        note: p.checks[0].note!,
        sources: p.checks[0].sources.map((s) => `${s.srcId} ${s.locator}`),
      };
    };
    const fine = 'SRC-123 art. 201 (p130)';
    const decree = 'SRC-546 DL 85-B/2025 art. 2(1), p2';
    const portal = [
      'SRC-878 Portal de Renovações: AIMA disponibiliza renovação de ARI',
      'SRC-481 FAQ 21',
    ];
    // Filed late already: not where to file.
    const early = renewal('2025-06-30', '2026-03-02');
    expect(early.note).toMatch(
      /^许可到期日是 2025-06-30，须在到期前 30 天（2025-05-31）前申请续期，所填的递交日期 2026-03-02 晚于这一期限，能不能续以 AIMA 的决定为准。逾期申请的，法律规定可以罚款，没有说不受理（art. 201）。这张卡的效力由法令延长到 2025-10-15，之后凭续期缴费凭证继续接受（DL 85-B\/2025 art. 2）。投资须/,
    );
    expect(early.sources).toEqual(expect.arrayContaining([fine, decree]));
    expect(early.sources).not.toContain(portal[0]);
    // Filed before its period: no fine for that, and the decree still told.
    const ahead = renewal('2025-06-30', '2025-03-31');
    expect(ahead.note).toMatch(
      /^条例写的续期窗口是到期前 90 天至 30 天，按卡面到期日 2025-06-30 为 2025-04-01 至 2025-05-31；所填日期 2025-03-31 早了 1 天，能不能续以 AIMA 的决定为准。条例只写“可以”.*法律只规定最晚在到期前 30 天申请（art\. 78 n\.º 1）。这张卡的效力由法令延长到 2025-10-15，/,
    );
    expect(ahead.sources).toContain(decree);
    expect(ahead.sources).not.toContain(fine);
    // From the first and last day of the decree to the day beyond each.
    for (const [to, onPortal, byDecree] of [
      ['2020-02-21', false, false],
      ['2020-02-22', true, true],
      ['2025-06-30', true, true],
      ['2025-07-01', true, false],
      ['2027-01-01', true, false],
    ] as const) {
      const { note, sources } = renewal(to);
      expect(note).toContain(
        '这一期限已过；按所填答案还没有递交，能不能续以 AIMA 的决定为准。逾期申请的，法律规定可以罚款',
      );
      expect(note.includes('法令'), to).toBe(byDecree);
      expect(note.includes('续期平台'), to).toBe(onPortal);
      expect(sources).toContain(fine);
      expect(sources.includes(decree), to).toBe(byDecree);
      expect(
        sources.filter((source) => portal.includes(source)),
        to,
      ).toEqual(onPortal ? portal : []);
    }
    // The day before the portal opened, the note says from when.
    expect(
      renewal('2026-02-14', undefined, undefined, '2026-02-15').note,
    ).toContain('AIMA 从 2026-02-16 起只在它的续期平台');
    expect(renewal('2025-06-30', undefined, 'en').note).toMatch(
      /^The permit expires on 2025-06-30 and renewal had to be applied for by 2025-05-31, 30 days before; that has passed; by your answers the renewal has not been filed yet, and whether it is renewed is for AIMA to decide\. The law allows a fine for a late application and does not say that it is refused \(art\. 201\)\. A decree kept this card valid until 2025-10-15, and after that it is accepted with proof that the renewal has been paid for \(DL 85-B\/2025 art\. 2\)\. From 2026-02-16 AIMA takes golden visa renewals, and the fees for them, only on its renewals portal \(Portal de Renovações, portal-renovacoes\.aima\.gov\.pt\)\. The investment/,
    );
  });

  test('7 days in the first year', () => {
    const away = (returned: string) =>
      pathway(
        {
          ...card,
          simulationDate: '2025-11-01',
          trips: [{ departed: '2024-01-12', returned }],
        },
        'PT-GOLDEN-VISA',
      );
    // 366 days from 2024-01-10 to 2025-01-09; away from 2024-01-13.
    const ok = away('2025-01-05'); // 358 days away, 8 in Portugal
    expect(ok.status).toBe('MET');
    expect(ok.checks[1].met).toBe(true);
    const short = away('2025-01-07'); // 360 days away, 6 in Portugal
    expect(short.status).toBe('NOT_MET');
    expect(short.checks[1].met).toBe(false);
    expect(short.summary).toContain('2024-01-10 至 2025-01-09 在葡萄牙 6 天');
  });

  test('only days up to the simulation date count as spent', () => {
    // 3 days to 2025-01-12, then 8 from 2025-10-25 to 2025-11-01: 11 of 14,
    // reached on 2025-11-04 staying on.
    const p = pathway(
      {
        ...card,
        simulationDate: '2025-11-01',
        trips: [{ departed: '2025-01-12', returned: '2025-10-25' }],
      },
      'PT-GOLDEN-VISA',
    );
    // The period runs to 2027-01-09, past the renewal.
    expect(p.status).toBe('UNKNOWN');
    expect(p.checks.map((c) => c.met)).toEqual([true, undefined]);
    expect(p.checks[1].note).toBe(
      '最低停留待确认：2025-01-10 至 2027-01-09 这一期续期时还没结束，截至模拟日在葡萄牙 11 天，还差 3 天，2025-11-04 才住满。条例没有写续期时要不要先住满还没结束的一期，等到 2025-11-04 再递交更稳妥。',
    );
  });

  test('complete by the time renewal opens: only a matter of time', () => {
    // Back on 2025-09-01 with 3 days before leaving: 14 on 2025-09-11.
    const p = pathway(
      {
        ...card,
        simulationDate: '2025-06-01',
        trips: [{ departed: '2025-01-12', returned: '2025-09-01' }],
      },
      'PT-GOLDEN-VISA',
    );
    expect(p).toMatchObject({ status: 'FUTURE', earliestDate: '2025-10-11' });
    expect(p.checks[1].met).toBe(false);
    expect(p.checks[1].note).toBe(
      '最低停留尚未满足：2025-01-10 至 2027-01-09 截至模拟日在葡萄牙 3 天，还差 11 天，按之后一直在葡萄牙推算 2025-09-11 达到。',
    );
    // On the day it opens; a day later it is open.
    const back = (returned: string) =>
      pathway(
        {
          ...card,
          simulationDate: '2025-06-01',
          trips: [{ departed: '2025-01-12', returned }],
        },
        'PT-GOLDEN-VISA',
      ).status;
    expect(back('2025-10-01')).toBe('FUTURE');
    expect(back('2025-10-02')).toBe('UNKNOWN');
  });

  test('days short in a period that runs past the renewal: to be confirmed', () => {
    // review71: the period to 2027-11-30 is still running at the deadline,
    // 2026-10-31. 2025-12-01, 12-02 and the return day make 3 days; staying
    // on, 14 come 11 days after returning.
    const back = (returned: string) =>
      pathway(
        {
          simulationDate: returned,
          permits: [
            { kind: 'golden-visa', from: '2024-12-01', to: '2026-11-30' },
          ],
          trips: [{ departed: '2025-12-02', returned }],
        },
        'PT-GOLDEN-VISA',
      );
    const late = back('2026-10-28'); // 14 days on 2026-11-08
    expect(late).toMatchObject({
      status: 'UNKNOWN',
      earliestDate: undefined,
      sureDate: '2026-09-01',
      renewalWindow: { from: '2026-09-01', to: '2026-10-31' },
    });
    expect(late.checks.map((c) => c.met)).toEqual([true, undefined]);
    expect(late.summary).toContain(
      '2025-12-01 至 2027-11-30 这一期续期时还没结束，按录入的出境，到续期期限 2026-10-31 在葡萄牙 6 天，还差 8 天，2026-11-08 才住满。条例没有写续期时要不要先住满还没结束的一期，想稳妥可以在期限前住满。',
    );
    // Making the days up by the deadline changes the advice, not the result.
    const onDeadline = back('2026-10-20'); // 14 days on 2026-10-31
    expect(onDeadline).toMatchObject({
      status: 'UNKNOWN',
      sureDate: late.sureDate,
      renewalWindow: late.renewalWindow,
    });
    expect(onDeadline.summary).toContain(
      '截至模拟日在葡萄牙 3 天，还差 11 天，2026-10-31 才住满。条例没有写续期时要不要先住满还没结束的一期，等到 2026-10-31 再递交更稳妥。',
    );
    expect(back('2026-10-21').summary).toContain('想稳妥可以在期限前住满');
  });

  test('a week in Portugal every year', () => {
    // Card and permanent residence as for someone who stays: each period that
    // is over has its days, and the last one has half of them so far.
    const p = (id: PtPathwayId, simulationDate: string, permits: number) =>
      pathway(
        {
          simulationDate,
          permits: [
            { kind: 'golden-visa', from: '2023-06-15', to: '2025-06-14' },
            { kind: 'golden-visa', from: '2025-06-15', to: '2027-06-14' },
          ].slice(0, permits) as PtRequest['permits'],
          trips: [2023, 2024, 2025, 2026].map((year) => ({
            departed: `${year}-07-08`,
            returned: `${year + 1}-07-02`,
          })),
        },
        id,
      );
    for (const [day, permits, window] of [
      ['2024-12-26', 1, { from: '2025-03-16', to: '2025-05-15' }],
      ['2026-12-26', 2, { from: '2027-03-16', to: '2027-05-15' }],
    ] as const) {
      const renewal = p('PT-GOLDEN-VISA', day, permits);
      expect(renewal, day).toMatchObject({
        status: 'UNKNOWN',
        sureDate: window.from,
        renewalWindow: window,
      });
      expect(renewal.summary).toContain('在葡萄牙 7 天，还差 7 天');
      expect(p('PT-PERMANENT', day, permits).earliestDate).toBe('2028-06-16');
    }
  });

  test('past the deadline, the stays are those of the day it is filed', () => {
    const late = (
      to: string,
      trips: PtRequest['trips'],
      filedOn?: string,
      locale?: 'en',
    ) => {
      const { status, checks } = pathway(
        {
          simulationDate: '2026-12-26',
          permits: [{ kind: 'golden-visa', from: '2022-03-01', to }],
          trips,
          renewal: { filedOn },
          locale,
        },
        'PT-GOLDEN-VISA',
      );
      return { status, met: checks[1].met, note: checks[1].note };
    };
    // Away for most of the period from 2025-03-01, still running: as of today,
    // or of the day it was filed. 14 days are there on 2026-12-31.
    const away = [{ departed: '2025-03-05', returned: '2026-12-22' }];
    expect(late('2026-02-28', away)).toMatchObject({
      status: 'UNKNOWN',
      met: undefined,
      note: '最低停留待确认：2025-03-01 至 2027-02-28 这一期续期时还没结束，截至模拟日在葡萄牙 10 天，还差 4 天，2026-12-30 才住满。条例没有写续期时要不要先住满还没结束的一期。',
    });
    expect(late('2026-02-28', away, '2026-06-01').note).toBe(
      '最低停留待确认：2025-03-01 至 2027-02-28 这一期递交续期时还没结束，到递交那天（2026-06-01）在葡萄牙 5 天，还差 9 天，2026-12-30 才住满。条例没有写续期时要不要先住满还没结束的一期。',
    );
    // Over between the end of the card and the filing, the next one too.
    const gone = [{ departed: '2023-03-05', returned: '2026-12-22' }];
    expect(late('2024-02-29', gone, '2026-06-01')).toMatchObject({
      status: 'UNKNOWN',
      met: undefined,
      note: '最低停留待确认：2023-03-01 至 2025-02-28 在葡萄牙 5 天，少于 14 天，这一期在卡面到期以后、递交续期（2026-06-01）以前结束。条例没有写逾期续期时要不要算这一期。',
    });
    expect(late('2024-02-29', gone).note).toContain(
      '这一期在卡面到期以后、模拟日以前结束。',
    );
    expect(late('2024-02-29', gone, undefined, 'en').note).toBe(
      'Minimum stay to be confirmed: 5 days in Portugal from 2023-03-01 to 2025-02-28, fewer than 14; this period ended after the date on the card and before the simulation date. The regulation does not say whether it counts for a late renewal.',
    );
    // Filed before that period was over, or over by the end of the card.
    expect(late('2024-02-29', gone, '2025-02-28').note).toContain(
      '这一期递交续期时还没结束，到递交那天（2025-02-28）在葡萄牙 5 天',
    );
    expect(late('2025-02-28', gone, '2026-06-01')).toMatchObject({
      status: 'NOT_MET',
      met: false,
    });
    // With its days, there is nothing to ask.
    expect(late('2024-02-29', [], '2026-06-01').met).toBe(true);
  });

  // Task 296: either can be issued after the filing, whose own day decides
  // whether that was late (Lei 23/2007 arts. 78 n.º 1, 201).
  test.each([
    ['receiptIssuedOn', '回执', 'receipt'],
    ['paymentProofIssuedOn', '缴费凭证', 'payment proof'],
  ] as const)(
    'a paper from after the deadline is told by its name, not as the filing: %s',
    (date, zh, en) => {
      const told = (
        [from, to]: [string, string],
        day: string,
        departed?: string,
        id: PtPathwayId = 'PT-GOLDEN-VISA',
      ) =>
        ([undefined, 'en'] as const).map((locale) =>
          pathway(
            {
              simulationDate: '2026-12-26',
              permits: [{ kind: 'golden-visa', from, to }],
              trips: departed ? [{ departed, returned: '2026-12-22' }] : [],
              renewal: { [date]: day },
              locale,
            },
            id,
          ),
        );
      const card: [string, string] = ['2025-01-10', '2027-01-09'];
      expect(told(card, '2026-12-11').map((p) => p.checks[0].note)).toEqual([
        expect.stringContaining(
          `（2026-12-10）前申请续期，所填的${zh}签发日 2026-12-11 晚于这一期限，是否逾期看实际递交日（art. 78 n.º 1），能不能续以 AIMA 的决定为准。逾期申请的，法律规定可以罚款，没有说不受理（art. 201）。`,
        ),
        expect.stringContaining(
          `by 2026-12-10, 30 days before; the ${en} you entered was issued later, on 2026-12-11, but whether the renewal is late depends on the day it was filed (art. 78 n.º 1), and whether it is renewed is for AIMA to decide. The law allows a fine`,
        ),
      ]);
      expect(
        told(card, '2026-12-11', undefined, 'PT-PERMANENT').map((p) =>
          p.assumptions.at(-1),
        ),
      ).toEqual([
        expect.stringContaining(
          `黄金签证续期的${zh}签发日晚于期限，是否逾期看实际递交日，这个日期以 AIMA 给续期为前提。`,
        ),
        expect.stringContaining(
          `The ${en} for renewing the golden visa was issued after the deadline, but whether the renewal is late depends on the day it was filed, so this date depends on AIMA renewing it.`,
        ),
      ]);
      // The stays are counted to that day: of a period still running, of one
      // over since the card ended, and with all their days.
      for (const [to, departed, inChinese, inEnglish] of [
        [
          '2026-02-28',
          '2025-03-05',
          `2025-03-01 至 2027-02-28 这一期续期时还没结束，到${zh}签发日（2026-06-01）在葡萄牙 5 天，`,
          `the period from 2025-03-01 to 2027-02-28 was still running when the ${en} was issued; by that day (2026-06-01) you had 5 days in Portugal, `,
        ],
        [
          '2024-02-29',
          '2023-03-05',
          `这一期在卡面到期以后、${zh}签发日（2026-06-01）以前结束。`,
          `this period ended after the date on the card and before the ${en} was issued (2026-06-01).`,
        ],
        [
          '2026-02-28',
          undefined,
          `到${zh}签发日为止，已开始的停留期都已住满。`,
          `Every stay period begun by the day the ${en} was issued has its days.`,
        ],
      ] as const)
        expect(
          told(['2022-03-01', to], '2026-06-01', departed).map(
            (p) => p.checks[1].note,
          ),
        ).toEqual([
          expect.stringContaining(inChinese),
          expect.stringContaining(inEnglish),
        ]);
    },
  );

  test('a period over by the end of the card, though not by the deadline', () => {
    // A first card of one year: the next one covers the two years from
    // 2025-01-10 and is renewed by 2026-12-10.
    const back = (returned: string) =>
      pathway(
        {
          simulationDate: '2026-11-01',
          permits: [
            { kind: 'golden-visa', from: '2024-01-10', to: '2025-01-09' },
            { kind: 'golden-visa', from: '2025-01-10', to: '2027-01-09' },
          ],
          trips: [{ departed: '2025-01-12', returned }],
        },
        'PT-GOLDEN-VISA',
      );
    // With 3 days before leaving, 14 on 2027-01-09, the last day.
    expect(back('2026-12-30').status).toBe('UNKNOWN');
    const short = back('2026-12-31');
    expect(short.status).toBe('NOT_MET');
    expect(short.renewalWindow).toBeUndefined();
    expect(short.summary).toContain('2025-01-10 至 2027-01-09 在葡萄牙 13 天');
  });

  test('14 days per 2-year period, not per year (art. 65-C)', () => {
    // review75-1: 12 days in the year from 2023-01-10, but plenty in the 2
    // years from it; AIMA's FAQ n.º 24 also counts 2-year periods.
    const p = pathway(
      {
        simulationDate: '2025-11-01',
        permits: [
          { kind: 'golden-visa', from: '2022-01-10', to: '2024-01-09' },
          { kind: 'golden-visa', from: '2024-01-10', to: '2026-01-09' },
        ],
        trips: [{ departed: '2023-01-12', returned: '2024-01-01' }],
      },
      'PT-GOLDEN-VISA',
    );
    expect(p.status).toBe('MET');
    expect(p.checks[1].met).toBe(true);
    // review75-1: 8 days in the year from 2024-09-01, renewing in 2026.
    const renewal = pathway(
      {
        simulationDate: '2026-07-01',
        permits: [
          { kind: 'golden-visa', from: '2022-09-01', to: '2024-08-31' },
          { kind: 'golden-visa', from: '2024-09-01', to: '2026-09-01' },
        ],
        trips: [{ departed: '2024-09-08', returned: '2025-09-01' }],
      },
      'PT-GOLDEN-VISA',
    );
    expect(renewal.status).toBe('MET');
  });

  test('a period starting on the expiry day belongs to the next card', () => {
    // Task 75: a card valid to the second anniversary of the grant
    // (2026-01-10) is renewed by 2025-12-11; the year from 2026-01-10 is
    // not part of it.
    const p = pathway(
      {
        simulationDate: '2025-11-01',
        permits: [
          { kind: 'golden-visa', from: '2024-01-10', to: '2026-01-10' },
        ],
      },
      'PT-GOLDEN-VISA',
    );
    expect(p.status).toBe('MET');
    expect(p.checks[1].met).toBe(true);
    expect(p.summary).toContain('2025-10-12');
    expect(p.summary).toContain('2025-12-11');
  });

  test('a period starting after the renewal deadline is not required', () => {
    // review75-2: renewed late, the card to 2029-01-12 is renewed by
    // 2028-12-13; the period from 2029-01-10 belongs to the next card.
    const p = pathway(
      {
        simulationDate: '2028-11-01',
        permits: [
          { kind: 'golden-visa', from: '2024-01-10', to: '2026-01-10' },
          { kind: 'golden-visa', from: '2027-01-12', to: '2029-01-12' },
        ],
      },
      'PT-GOLDEN-VISA',
    );
    expect(p.status).toBe('MET');
    expect(p.summary).toContain('2028-12-13');
  });

  test('the renewed card in force is used', () => {
    const p = pathway(
      {
        simulationDate: '2027-11-01',
        permits: [
          { kind: 'golden-visa', from: '2024-01-10', to: '2026-01-09' },
          { kind: 'golden-visa', from: '2026-01-10', to: '2028-01-09' },
        ],
      },
      'PT-GOLDEN-VISA',
    );
    expect(p.status).toBe('MET');
    expect(p.summary).toContain('2028-01-09');
  });
});

test('English text', () => {
  const result = evaluatePortugal({ ...base, route: 'cplp', locale: 'en' });
  expect(result.policyAsOf).toBe('2026-11-22');
  expect(result.pathways.map((p) => p.id)).toEqual([
    'PT-NATURALISATION',
    'PT-PERMANENT',
    'PT-EU-LONG-TERM',
    'PT-GOLDEN-VISA',
  ]);
  expect(result.pathways[0].summary).toBe(
    'The earliest application date with 7 years of legal residence is 2027-03-16.',
  );

  // One day, then two: abroad, or in Portugal for the golden visa's stays.
  for (const [n, days] of [
    [1, '1 day'],
    [2, '2 days'],
  ] as const) {
    const en = (req: Partial<PtRequest>, id: PtPathwayId) =>
      pathway({ locale: 'en', ...req }, id);
    const trips = [{ departed: '2022-05-01', returned: `2022-05-0${n + 2}` }];
    expect(en({ trips }, 'PT-EU-LONG-TERM').checks[2].text).toContain(
      `${days} abroad since`,
    );
    const permits = [{ kind: 'permanent' as const, from: '2021-01-01' }];
    expect(en({ permits, trips }, 'PT-PERMANENT').checks[0].text).toContain(
      `(${days} abroad in the worst 3 years;`,
    );
    const stay = (departed: string, returned: string) =>
      en(
        {
          simulationDate: '2025-11-01',
          permits: [
            { kind: 'golden-visa', from: '2024-01-10', to: '2026-01-09' },
          ],
          trips: [{ departed, returned }],
        },
        'PT-GOLDEN-VISA',
      ).summary;
    expect(stay(`2024-01-${9 + n}`, '2025-01-10')).toContain(
      `${days} in Portugal from 2024-01-10 to 2025-01-09, fewer than 7`,
    );
    expect(stay(`2025-01-${9 + n}`, '2025-11-15')).toContain(
      `is still running at the renewal; up to the simulation date you have ${days} in Portugal, ${14 - n} short of 14, complete only on 2025-11-${28 - n}.`,
    );
    expect(stay(`2025-01-${9 + n}`, '2025-12-09')).toContain(
      `with the trips entered, by the renewal deadline of 2025-12-10 you have ${n + 2} days in Portugal, ${12 - n} short of 14`,
    );
  }
});

test('the golden visa renewal window names its archived regulation text (PD-149)', () => {
  // review112g-3: DR 9/2018 art. 2 added art. 63 n.º 16, archived as SRC-472.
  for (const locale of ['zh-CN', 'en'] as const) {
    const p = pathway(
      {
        simulationDate: '2026-07-01',
        locale,
        permits: [
          { kind: 'golden-visa', from: '2020-10-01', to: '2022-09-30' },
          { kind: 'golden-visa', from: '2022-10-01', to: '2024-09-30' },
          { kind: 'golden-visa', from: '2024-10-01', to: '2026-09-30' },
        ],
      },
      'PT-GOLDEN-VISA',
    );
    expect(p.checks[0].sources.map(({ srcId }) => srcId)).toContain('SRC-472');
    const note = p.assumptions!.find((text) => text.includes('PD-149'))!;
    expect(note).toContain('DR 9/2018');
    expect(note).not.toMatch(/未存档|not archived/);
  }
});

test.each([
  ['2026-12-23', [{ kind: 'temporary', from: '2026-12-23' }], '2036-12-24'],
  ['2026-12-24', [{ kind: 'temporary', from: '2026-12-24' }], '2036-12-25'],
  ['2027-06-01', [{ kind: 'temporary', from: '2027-06-01' }], '2037-06-02'],
  [
    '2027-04-01, after a residence visa',
    [
      { kind: 'visa', from: '2026-12-01', to: '2027-03-31' },
      { kind: 'temporary', from: '2027-04-01' },
    ],
    '2037-04-02',
  ],
] as const)(
  'ten years from a first card starting on %s have a date (task 273)',
  (_, permits, date) => {
    const p = pathway(
      { simulationDate: '2026-12-24', permits: [...permits] },
      'PT-NATURALISATION',
    );
    expect(p).toMatchObject({ status: 'FUTURE', earliestDate: date });
  },
);

describe('no valid residence permit on the filing day (task 273)', () => {
  const run = (req: Partial<PtRequest>) => {
    const p = pathway(
      { simulationDate: '2026-12-24', ...req },
      'PT-NATURALISATION',
    );
    return { ...p, met: p.checks.map((c) => c.met) };
  };
  const temporary = (from: string, to?: string) =>
    ({ kind: 'temporary', from, to }) as const;
  const reason = '递交当天没有有效的居留许可';

  test('under the current law the reason is the permit, not the years', () => {
    const permits = [
      temporary('2012-01-01', '2025-12-31'),
      temporary('2026-09-01'),
    ];
    const p = run({ permits, pendingApplication: '2026-07-15' });
    expect(p.met).toEqual([false, true]);
    expect(p.summary).toContain(reason);
    expect(p.summary).not.toContain('不满 10 年');
    // Short while holding one: the years.
    const short = run({
      permits: [temporary('2020-01-01')],
      pendingApplication: '2026-07-15',
    });
    expect(short.summary).toContain('递交时不满 10 年合法居留');
    expect(short.summary).not.toContain(reason);
  });

  test('under the earlier law no application date is asked for once a first permit was held', () => {
    const permits = [
      temporary('2018-10-01', '2025-09-30'),
      temporary('2026-09-01'),
    ];
    const pendingApplication = '2026-05-10';
    const p = run({ permits, pendingApplication });
    for (const answer of [
      p,
      run({ permits, pendingApplication, residenceApplied: '2018-01-10' }),
    ]) {
      expect(answer.summary).toContain(reason);
      expect(answer.summary).not.toContain('请填写这个日期');
      expect(answer.summary).not.toContain('不满 5 年');
      expect(answer.met).toEqual([false, false]);
      expect(answer).toMatchObject({ status: p.status });
    }
    // Before the first permit, that date can still cover the filing day.
    const first = { permits: [temporary('2026-06-10')], pendingApplication };
    expect(run(first).summary).toContain('请填写这个日期');
    expect(run({ ...first, residenceApplied: '2020-01-10' }).status).toBe(
      'MET',
    );
  });

  test('so is a simulation date without one', () => {
    const p = run({ permits: [temporary('2012-01-01', '2025-12-31')] });
    expect(p.status).toBe('NOT_MET');
    expect(p.summary).toContain('模拟日没有有效的居留许可');
    // A date is given, or free movement leaves permits no say.
    for (const answer of [
      run({ permits: [temporary('2030-01-01')] }),
      run({ permits: [], route: 'eu' }),
      run({ permits: [], route: 'eu', pendingApplication: '2026-07-15' }),
    ])
      expect(answer.summary).not.toContain('没有有效');
  });
});
