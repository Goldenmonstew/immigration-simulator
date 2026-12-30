import { describe, expect, test } from 'vitest';
import { evaluateGermanyFull, type DeFullRequest } from '../src/germany-full';
import type { DePermitKind } from '../src/germany';
import type { TitleReview, TitleTrip } from '../src/germany-mobility';

// A trip is judged once (§ 51 AufenthG): what the review of a document says
// and the settlement and naturalisation dates rest on the same answer.

type Row = {
  kind: DePermitKind;
  from: string;
  to?: string;
  renewing?: boolean;
};
const TIME = {
  R01: 'DE-C13',
  R02: 'DE-C15-time',
  R06: 'DE-C28',
  R07: 'DE-C55',
  R08: 'DE-C56-time',
} as const;
type Route = keyof typeof TIME;
const routes = Object.keys(TIME) as Route[];

const permit = (kind: DePermitKind, from: string, to?: string): Row => ({
  kind,
  from,
  ...(to && { to }),
});
const document = (
  row: Row,
  trips?: TitleTrip[],
  more: Partial<TitleReview> = {},
): TitleReview => ({
  kind: row.kind,
  from: row.from,
  validTo: row.to ?? null,
  noOtherLossEvent: true,
  continuingUnder81: !!row.renewing,
  trips,
  ...more,
});
/** Every question about a trip answered: temporary, nothing approved. */
const answered = (
  trip: TitleTrip,
  more: Partial<TitleTrip> = {},
): TitleTrip => ({
  ...trip,
  nonTemporary: false,
  approvedReturnBy: null,
  exception: 'none',
  ...more,
});

const assess = (
  permits: Row[],
  trips: { departed: string; returned: string }[],
  titles?: TitleReview[],
  more: Partial<DeFullRequest> = {},
) => {
  const { pathways } = evaluateGermanyFull({
    simulationDate: '2026-12-30',
    firstEntry: permits[0].from,
    permits,
    trips,
    contributionMonths: 60,
    marriedOn: '2015-01-01',
    trainedInGermany: false,
    mobility: { titles },
    routes: ['R00', ...routes],
    ...more,
  }).columns[0];
  const read = (route: Route) => {
    const p = pathways.find((x) => x.id === `DE-${route}`)!;
    const time = p.checks.find((c) => c.id === TIME[route])!;
    return { p, time, date: p.earliestDate ?? p.timeEarliestDate };
  };
  const current = read('R01').p.checks.find((c) => c.id === 'DE-C63-current')!;
  return {
    /** The review of the permit held on the simulation date. */
    held: current.status,
    current,
    retention: pathways.find((x) => x.id === 'DE-R00')!,
    /** What the trips did, as the timeline has it. */
    travel: pathways[0].checks[0],
    dates: Object.fromEntries(routes.map((r) => [r, read(r).date])),
    met: Object.fromEntries(routes.map((r) => [r, read(r).time.status])),
    time: (route: Route) => read(route).time,
    summary: (route: Route) => read(route).p.summary,
    assumptions: (route: Route) => read(route).p.assumptions.join(''),
  };
};
const noDates = Object.fromEntries(routes.map((r) => [r, undefined]));
const notMet = Object.fromEntries(routes.map((r) => [r, 'NOT_MET']));

// Seven months, over the six of § 51 Abs. 1 Nr. 7.
const long = { departed: '2025-03-01', returned: '2025-10-01' };
const one = permit('skilled', '2022-01-01', '2028-12-31');

describe('the same trip under the document review and in the dates', () => {
  test.each([
    ['blank', undefined],
    ['the day before', '2025-09-14'],
    ['later than the new start', '2026-12-31'],
  ])(
    'a renewal during the trip is lost with the old card, its expiry %s',
    (_, to) => {
      const rows = [
        permit('skilled', '2022-01-01', to),
        permit('skilled', '2025-09-15', '2028-12-31'),
      ];
      const titles = [
        document(rows[0], [answered(long)], { validTo: to }),
        document(rows[1], []),
      ];
      const split = assess(rows, [long], titles);
      expect(split).toMatchObject({
        held: 'NOT_MET',
        dates: noDates,
        met: notMet,
      });
      expect(split.current.explanation).toContain('离境期间续期的');
      const { explanation } = split.time('R01');
      expect(explanation).toContain('请把新许可的生效日填为入境当天');
      expect(explanation).not.toContain('批准过更长返回期限的，请');
      const whole = assess([one], [long], [document(one, [answered(long)])]);
      expect(whole).toMatchObject({
        held: 'NOT_MET',
        dates: noDates,
        met: notMet,
      });
      // The review of a visa says that it is not a renewal.
      expect(
        assess(rows, [long], [titles[0], { ...titles[1], kind: 'visa' }]),
      ).toMatchObject({
        held: 'MET',
        dates: { R01: '2030-10-01', R07: '2030-10-01' },
      });
    },
  );

  test('a visa from the day of return: valid, and the years start again', () => {
    const rows = [
      permit('skilled', '2022-01-01', '2025-06-30'),
      permit('skilled', '2025-10-01', '2028-12-31'),
    ];
    const result = assess(
      rows,
      [long],
      [document(rows[0], [answered(long)]), document(rows[1], [])],
    );
    expect(result).toMatchObject({
      held: 'MET',
      dates: {
        R01: '2030-10-01',
        R02: '2028-10-01',
        R06: '2030-10-01',
        R07: '2030-10-01',
      },
    });
    // An approved date does not reach past the old card (AVwV 51.1.6.7).
    expect(
      assess(
        rows,
        [long],
        [
          document(rows[0], [
            answered(long, { approvedReturnBy: '2025-10-31' }),
          ]),
          document(rows[1], []),
        ],
      ).dates,
    ).toEqual(result.dates);
  });

  test('back by an approved date: the title, and the residence, went on', () => {
    const approved = (approvedReturnBy: string) =>
      assess(
        [one],
        [long],
        [document(one, [answered(long, { approvedReturnBy })])],
      );
    const kept = approved('2025-10-31');
    expect(kept.held).toBe('MET');
    // § 9 Abs. 4 Nr. 2: at most 6 months of it count, so 29 days do not.
    // § 9b Abs. 1 Satz 3: none of its 213 days count. § 12b Abs. 1 Satz 2
    // StAG: habitual residence went on.
    expect(kept.dates).toMatchObject({
      R01: '2027-01-30',
      R06: '2027-08-02',
      R07: '2027-01-01',
    });
    expect(kept.met.R08).toBe('MET');
    expect(kept.assumptions('R07')).toContain('在批准的日期以前返回');
    expect(kept.time('R07').sources).toContainEqual(
      expect.objectContaining({
        srcId: 'SRC-101',
        locator: '§ 12b Abs. 1 Satz 2–3',
      }),
    );
    expect(kept.retention.status).toBe('MET');
    expect(kept.retention.checks[0].explanation).toContain(
      '最晚 2025-10-31 返回（外国人管理局批准的日期）',
    );
    expect(approved('2025-10-01').dates).toEqual(kept.dates);
    // A day late.
    expect(approved('2025-09-30')).toMatchObject({
      held: 'NOT_MET',
      dates: noDates,
      met: notMet,
    });
  });

  test('research: lost, unless spent on EU mobility (Abs. 1a)', () => {
    const row = permit('research', '2022-01-01', '2028-12-31');
    const spent = (exception: 'none' | 'eu-mobility') =>
      assess([row], [long], [document(row, [answered(long, { exception })])]);
    expect(spent('none')).toMatchObject({
      held: 'NOT_MET',
      dates: noDates,
      met: notMet,
    });
    expect(spent('eu-mobility')).toMatchObject({
      held: 'MET',
      travel: { status: 'MET' },
      met: { R02: 'MET' },
      // Residence was interrupted all the same (§ 12b Abs. 1 Satz 1 StAG).
      dates: { R01: '2027-01-30', R07: '2030-10-01' },
    });
  });

  test('settled for 15 years: kept, whatever card is issued on a later trip', () => {
    const again = { departed: '2026-02-01', returned: '2026-10-01' };
    const rows = [
      permit('settlement', '2010-01-01'),
      permit('settlement', '2026-03-01'),
    ];
    const result = assess(
      rows,
      [long, again],
      [
        document(
          rows[0],
          [answered(long), answered(again, { approvedReturnBy: '2026-12-31' })],
          {
            lawfulYears: 16,
            livelihoodSecured: true,
            noDisqualifyingExpulsionInterest: true,
          },
        ),
      ],
      { simulationDate: '2026-01-15' },
    );
    expect(result).toMatchObject({ held: 'MET', dates: { R07: '2030-10-01' } });
    expect(result.travel.explanation).toMatch(
      /^录入的出境都没有使许可失效（§ 51）。/,
    );
  });

  test.each([
    ['5 months outside the EU', '2024-06-01', 'MET', 'MET', '2030-07-01'],
    ['13 months outside the EU', '2025-02-01', 'NOT_MET', 'NOT_MET', undefined],
    ['not answered', undefined, 'UNKNOWN', 'UNKNOWN', undefined],
  ])(
    'EU long-term residence, 18 months away: %s',
    (_, to, held, travel, date) => {
      const away = { departed: '2024-01-01', returned: '2025-07-01' };
      const row = permit('eu-long-term', '2021-01-01');
      const outsideArea = to ? [{ from: away.departed, to }] : undefined;
      const result = assess(
        [row],
        [away],
        [
          document(row, [answered(away, { outsideArea })], {
            priorBlueCardOrQualifyingFamilyTitle: false,
            germanSpouseLivingTogether: false,
            spouseHasQualifyingLongResidence: false,
            lawfulYears: 5,
          }),
        ],
      );
      expect(result).toMatchObject({ held, travel: { status: travel } });
      expect(result.dates.R07).toBe(date);
      expect(
        result.time('R07').explanation.includes('在欧盟以外待了多久'),
      ).toBe(!to);
    },
  );

  test('military service: back within 3 months of the discharge', () => {
    const service = (militaryDischargedOn: string) =>
      assess(
        [one],
        [long],
        [
          document(one, [
            answered(long, { exception: 'military', militaryDischargedOn }),
          ]),
        ],
      );
    expect(service('2025-07-01')).toMatchObject({
      held: 'MET',
      dates: { R01: '2027-01-30', R07: '2027-01-01' },
    });
    expect(service('2025-06-30')).toMatchObject({
      held: 'NOT_MET',
      dates: noDates,
    });
  });

  test('a renewal lost with the old card names the deadline that applied', () => {
    const rows = [
      permit('skilled', '2022-01-01', '2025-06-30'),
      permit('skilled', '2025-07-01', '2028-12-31'),
    ];
    const reason = (more: Partial<TitleTrip>) =>
      assess(
        rows,
        [long],
        [document(rows[0], [answered(long, more)]), document(rows[1], [])],
      ).time('R01').explanation;
    expect(reason({})).toMatch(/^2025-03-01 至 2025-10-01 离境超过 6 个月，/);
    expect(reason({ approvedReturnBy: '2025-09-20' })).toMatch(
      /^2025-03-01 至 2025-10-01 返回晚于批准的日期，许可在 2025-09-20 之后/,
    );
    expect(
      reason({ exception: 'military', militaryDischargedOn: '2025-06-15' }),
    ).toMatch(/^2025-03-01 至 2025-10-01 返回已过期限，许可在 2025-09-15 之后/);
  });

  test('left for good: the title ends that day, in every route', () => {
    const short = { departed: '2025-03-01', returned: '2025-07-20' };
    const left = answered(short, { nonTemporary: true });
    const whole = assess([one], [short], [document(one, [left])]);
    const rows = [
      permit('skilled', '2022-01-01', '2025-05-31'),
      permit('skilled', '2025-06-01', '2028-12-31'),
    ];
    const split = assess(
      rows,
      [short],
      [document(rows[0], [left]), document(rows[1], [])],
    );
    for (const result of [whole, split])
      expect(result).toMatchObject({
        held: 'NOT_MET',
        dates: noDates,
        met: notMet,
        retention: { status: 'NOT_MET' },
      });
    expect(whole.time('R01').explanation).toMatch(
      /^你填了 2025-03-01 的离境属于非暂时性原因，许可在离境当天失效（§ 51）。/,
    );
    expect(whole.travel.explanation).toMatch(
      /^2025-03-01 至 2025-07-20 的出境使所持许可失效（§ 51）/,
    );
    // The next permit starts the years again.
    const next = permit('skilled', '2025-07-20', '2028-12-31');
    expect(
      assess(
        [permit('skilled', '2022-01-01'), next],
        [short],
        [document(permit('skilled', '2022-01-01'), [left]), document(next, [])],
      ),
    ).toMatchObject({
      held: 'MET',
      dates: { R01: '2030-07-20', R06: '2030-07-20', R07: '2030-07-20' },
    });
    // So does one for another purpose, which only a visa can be by then.
    const other = [
      permit('skilled', '2022-01-01'),
      permit('blue-card', '2025-06-01', '2028-12-31'),
    ];
    for (const exception of ['none', undefined] as const)
      expect(
        assess(
          other,
          [short],
          [
            document(other[0], [{ ...left, exception }]),
            document(other[1], []),
          ],
        ),
      ).toMatchObject({ held: 'MET', dates: { R01: '2030-07-20' } });
    // Temporary, or not answered: the short trip changes nothing.
    for (const nonTemporary of [false, undefined])
      expect(
        assess([one], [short], [document(one, [{ ...left, nonTemporary }])])
          .dates,
      ).toMatchObject({ R01: '2027-01-01', R07: '2027-01-01' });
  });

  test('left for good, another permit applied for before: open (PD-757)', () => {
    const away = { departed: '2020-03-01', returned: '2020-07-20' };
    const rows = [
      { ...permit('skilled', '2015-01-01', '2020-04-30'), renewing: true },
      permit('blue-card', '2020-06-01', '2028-12-31'),
    ];
    const on = (simulationDate: string) =>
      assess(
        rows,
        [away],
        [
          document(rows[0], [answered(away, { nonTemporary: true })]),
          document(rows[1], []),
        ],
        { simulationDate },
      );
    // More than five years on the new permit, if it is valid.
    expect(on('2026-12-30')).toMatchObject({
      held: 'UNKNOWN',
      met: { R01: 'UNKNOWN' },
    });
    // The time before the departure is lost in any case.
    expect(on('2024-01-01').met.R01).toBe('NOT_MET');
  });

  test('ended by another event: no date before the next permit', () => {
    const ended = { noOtherLossEvent: false };
    const lost = assess([one], [], [document(one, [], ended)]);
    expect(lost).toMatchObject({
      held: 'NOT_MET',
      dates: noDates,
      met: notMet,
    });
    expect(lost.time('R01').explanation).toMatch(
      /^2022-01-01 生效的技术工人许可已因撤回、废止、驱逐等原因失效（§ 51），/,
    );
    const next = permit('skilled', '2027-03-01');
    expect(
      assess([one, next], [], [document(one, [], ended)]).dates,
    ).toMatchObject({ R01: '2032-03-01', R07: '2032-03-01' });
    // An earlier permit: what came after it stands on its own. For
    // naturalisation the years before may be counted at discretion (PD-128).
    const rows = [
      permit('skilled', '2020-01-01', '2023-12-31'),
      permit('skilled', '2024-01-01', '2028-12-31'),
    ];
    expect(
      assess(rows, [], [document(rows[0], [], ended), document(rows[1], [])]),
    ).toMatchObject({
      held: 'MET',
      dates: { R01: '2029-01-01', R06: '2029-01-01' },
      met: { R07: 'UNKNOWN' },
    });
  });
});

describe('ended by another event: the other settlement routes (§ 51 Abs. 1 Nr. 2–5a)', () => {
  const checks = {
    R09: 'DE-C32-time',
    R10: 'DE-C34-time',
    R11: 'DE-C36-time',
    R12: 'DE-C38-time',
    R14: 'DE-C41-time',
  } as const;
  const since = '2015-01-01';
  const settlement = {
    humanitarianCreditedSince: since,
    continuousBusinessSince: since,
    childPermitSince: since,
    childForeignSchoolDays: 0,
    qualifyingSpousePermitSince: since,
    civilServicePermitSince: since,
  };
  const ended = { noOtherLossEvent: false };
  const time = (
    rows: Row[],
    titles: TitleReview[],
    more: Partial<DeFullRequest> = {},
  ) => {
    const { pathways } = evaluateGermanyFull({
      simulationDate: '2026-12-30',
      firstEntry: since,
      // Fifteen at the first permit, an adult now.
      birthDate: '2000-01-01',
      permits: rows,
      trips: [],
      mobility: { titles },
      settlement,
      routes: Object.keys(checks) as DeFullRequest['routes'],
      ...more,
    }).columns[0];
    return Object.fromEntries(
      Object.entries(checks).map(([route, id]) => [
        route,
        pathways
          .find((p) => p.id === `DE-${route}`)!
          .checks.find((c) => c.id === id)!,
      ]),
    );
  };

  test('the last permit: not met, whatever the dates entered', () => {
    const lost = time([one], [document(one, [], ended)]);
    for (const check of Object.values(lost)) {
      expect(check.status).toBe('NOT_MET');
      expect(check.explanation).toBe(
        '2022-01-01 生效的技术工人许可已因撤回、废止、驱逐等原因失效（§ 51），时间要从下一张许可起重新计算。后面没有录入新的许可，所以这一条现在不满足。',
      );
      expect(check.sources).toContainEqual({
        srcId: 'SRC-100',
        locator: '§ 51 Abs. 1 Nr. 2–5a',
      });
    }
    expect(
      time([one], [document(one, [], ended)], { locale: 'en' }).R10.explanation,
    ).toBe(
      'The permit from 2022-01-01 (a skilled worker permit) ended for another reason, such as withdrawal, revocation or expulsion (§ 51), so the time starts again with the next permit. No later permit is entered, so this is not met now.',
    );
    // Still held: the same dates are enough, and nothing is said of it.
    for (const check of Object.values(time([one], [document(one, [])]))) {
      expect(check.status).toBe('MET');
      expect(check.explanation).not.toContain('§ 51');
    }
    // A permit still to start: counted from it.
    const ahead = time(
      [one, permit('skilled', '2027-03-01')],
      [document(one, [], ended)],
    ).R10;
    expect(ahead.status).toBe('NOT_MET');
    expect(ahead.explanation).toContain('所以从 2027-03-01 起算。');
  });

  test('an asylum procedure since then is no new permit', () => {
    const rows = [
      permit('skilled', since, '2019-12-31'),
      permit('asylum', '2020-01-01'),
    ];
    const claimed = time(rows, [document(rows[0], [], ended)]);
    for (const route of ['R10', 'R11', 'R12', 'R14'] as const) {
      expect(claimed[route].status).toBe('NOT_MET');
      expect(claimed[route].explanation).toMatch(
        /后面没有录入新的许可，所以这一条现在不满足。$/,
      );
    }
  });

  test('an earlier permit: counted from the next one', () => {
    const rows = [
      permit('skilled', since, '2024-05-31'),
      permit('skilled', '2024-06-01', '2028-12-31'),
    ];
    const titles = [document(rows[0], [], ended), document(rows[1], [])];
    const later = time(rows, titles);
    // Three years from 2024-06-01 are not complete, nor five for the child.
    for (const route of ['R10', 'R11', 'R12', 'R14'] as const) {
      expect(later[route].status).toBe('NOT_MET');
      expect(later[route].explanation).toMatch(
        /^2015-01-01 生效的技术工人许可已因撤回、废止、驱逐等原因失效（§ 51），时间要从下一张许可起重新计算。所填的起算日 2015-01-01 早于 2024-06-01 开始的下一张许可，失效以前的时间不计入，所以从 2024-06-01 起算。/,
      );
    }
    // The start the authority confirmed may count only the procedure before
    // the next permit (§ 26 Abs. 4 Satz 3).
    expect(later.R09.status).toBe('UNKNOWN');
    expect(later.R09.explanation).toMatch(
      /^2015-01-01 生效的技术工人许可已因撤回、废止、驱逐等原因失效（§ 51），时间要从下一张许可起重新计算。主管机关确认的起算日 2015-01-01 早于 2024-06-01 开始的下一张许可，/,
    );
    expect(time(rows, titles, { locale: 'en' }).R12.explanation).toMatch(
      /^The permit from 2015-01-01 \(a skilled worker permit\) ended for another reason, such as withdrawal, revocation or expulsion \(§ 51\), so the time starts again with the next permit\. The start you entered, 2015-01-01, is before the next permit, which began on 2024-06-01, and the time before the permit ended does not count, so the count starts on 2024-06-01\./,
    );
    // Three years after it.
    const sooner = time(rows, titles, { simulationDate: '2027-06-01' });
    for (const route of ['R10', 'R12', 'R14'] as const)
      expect(sooner[route].status).toBe('MET');
    // A start after it is taken as it is.
    const after = time(rows, titles, {
      settlement: { ...settlement, continuousBusinessSince: '2024-07-01' },
    }).R10;
    expect(after.status).toBe('NOT_MET');
    expect(after.explanation).not.toContain('§ 51');
  });

  test('humanitarian settlement: an ended permit without a confirmed start', () => {
    const claim = permit('asylum', '2018-01-01', '2019-06-30');
    const subsidiary = permit('subsidiary', '2019-07-01');
    const rows = [claim, subsidiary];
    const titles = [document(claim, []), document(subsidiary, [])];
    const more = {
      firstEntry: claim.from,
      birthDate: '1990-01-01',
      settlement: {},
    };

    expect(time(rows, titles, more).R09.status).toBe('MET');
    const lost = [titles[0], { ...titles[1], ...ended }];
    const check = time(rows, lost, more).R09;
    expect(check.status).toBe('NOT_MET');
    expect(check.explanation).toBe(
      '2019-07-01 生效的辅助保护许可已因撤回、废止、驱逐等原因失效（§ 51），时间要从下一张许可起重新计算。后面没有录入新的许可，所以这一条现在不满足。',
    );
    expect(check.sources).toContainEqual({
      srcId: 'SRC-100',
      locator: '§ 51 Abs. 1 Nr. 2–5a',
    });
    expect(time(rows, lost, { ...more, locale: 'en' }).R09.explanation).toBe(
      'The permit from 2019-07-01 (a subsidiary protection permit) ended for another reason, such as withdrawal, revocation or expulsion (§ 51), so the time starts again with the next permit. No later permit is entered, so this is not met now.',
    );
    const pending = permit('asylum', '2025-01-01');
    expect(
      time([...rows, pending], [...lost, document(pending, [])], more).R09,
    ).toEqual(check);
  });

  test('humanitarian settlement: a confirmed start after withdrawal still needs a later permit', () => {
    const check = (since: string, later: Row[], to = '2024-06-30') => {
      const subsidiary = permit('subsidiary', '2019-07-01', to);
      return time([subsidiary, ...later], [document(subsidiary, [], ended)], {
        firstEntry: '2019-01-01',
        settlement: { humanitarianCreditedSince: since },
      }).R09;
    };
    const start = '2019-01-01';
    expect(
      check(start, [permit('asylum', '2025-01-01')], '2024-12-31'),
    ).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringContaining(
        '后面没有录入新的许可，所以这一条现在不满足。',
      ),
    });
    const future = permit('humanitarian', '2027-03-01');
    const claim = permit('asylum', '2024-07-01', '2025-03-31');
    for (const later of [[future], [claim, future]]) {
      expect(check(start, later)).toMatchObject({
        status: 'NOT_MET',
        explanation: expect.stringContaining(
          '下一张许可的生效日为 2027-03-01。',
        ),
      });
    }
    expect(check(start, [permit('humanitarian', '2024-07-01')]).status).toBe(
      'UNKNOWN',
    );
    const confirmed = check(claim.from, [
      claim,
      permit('humanitarian', '2025-04-01'),
    ]);
    expect(confirmed.status).toBe('NOT_MET');
    expect(confirmed.explanation).not.toContain('撤回');
    // The last claim before the new permit counts, not one refused before it.
    const twice = [
      permit('asylum', '2024-07-01', '2025-05-31'),
      permit('asylum', '2025-07-01', '2025-10-31'),
      permit('humanitarian', '2025-11-01', '2031-10-31'),
    ];
    const on = (since: string, simulationDate: string) => {
      const subsidiary = permit('subsidiary', '2019-07-01', '2024-06-30');
      return time([subsidiary, ...twice], [document(subsidiary, [], ended)], {
        firstEntry: '2019-01-01',
        settlement: { humanitarianCreditedSince: since },
        simulationDate,
      }).R09.status;
    };
    expect(on('2024-07-01', '2029-07-01')).toBe('UNKNOWN');
    expect(on('2025-07-01', '2030-06-30')).toBe('NOT_MET');
    expect(on('2025-07-01', '2030-07-01')).toBe('MET');
  });

  test('humanitarian settlement: a new permit and the procedure preceding it', () => {
    const claim = permit('asylum', '2018-01-01', '2019-06-30');
    const subsidiary = permit('subsidiary', '2019-07-01', '2024-06-30');
    const next = permit('humanitarian', '2024-07-01');
    const second = permit('asylum', '2022-01-01', '2024-06-30');
    const at = (
      rows: Row[],
      simulationDate = '2026-12-30',
      locale?: DeFullRequest['locale'],
    ) =>
      time(
        rows,
        rows.map((row) =>
          document(row, [], row.kind === 'subsidiary' ? ended : {}),
        ),
        {
          simulationDate,
          firstEntry: claim.from,
          birthDate: '1990-01-01',
          settlement: {},
          locale,
        },
      ).R09;

    expect(at([claim, subsidiary, next])).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringContaining(
        '2019-07-01 生效的辅助保护许可已因撤回、废止、驱逐等原因失效（§ 51），时间要从下一张许可起重新计算。从 2024-07-01 起算，2029-07-01 满 5 年。',
      ),
    });
    expect(
      at([claim, subsidiary, next], undefined, 'en').explanation,
    ).toContain(
      'The count starts on 2024-07-01, and the 5 years are complete on 2029-07-01.',
    );
    expect(at([claim, subsidiary, next], '2029-07-01').status).toBe('MET');
    expect(
      at([
        claim,
        { ...subsidiary, to: '2020-12-31' },
        permit('asylum', '2021-01-01'),
        permit('humanitarian', '2027-01-01'),
      ]),
    ).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringContaining('下一张许可的生效日为 2027-01-01。'),
    });
    expect(
      at([claim, { ...subsidiary, to: '2021-12-31' }, second, next]),
    ).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringContaining(
        '从 2022-01-01 起算，2027-01-01 满 5 年。',
      ),
    });
    expect(
      at(
        [claim, { ...subsidiary, to: '2021-12-31' }, second, next],
        '2027-01-01',
      ).status,
    ).toBe('MET');
  });

  test('the child: school days abroad may fall before the next permit', () => {
    const rows = [
      permit('skilled', since, '2021-05-31'),
      permit('skilled', '2021-06-01', '2028-12-31'),
    ];
    const titles = [document(rows[0], [], ended), document(rows[1], [])];
    const child = (childForeignSchoolDays: number) =>
      time(rows, titles, {
        settlement: { ...settlement, childForeignSchoolDays },
      }).R11;
    // Five years on 2026-06-01, and 100 days on 2026-09-09.
    expect(child(100).status).toBe('MET');
    // 300 days on 2027-03-28, unless some were before 2021-06-01.
    expect(child(300).status).toBe('UNKNOWN');
    expect(child(300).explanation).toContain(
      '所填的国外上学天数看不出有多少在 2021-06-01 以后。',
    );
  });
});

describe('answers that are missing or do not agree', () => {
  const blue = permit('blue-card', '2021-01-01', '2028-12-31');

  test('open where an answer would decide it, in the review and the dates', () => {
    // Five years on 2027-01-30 if approved, never if not.
    const open = assess(
      [one],
      [long],
      [document(one, [{ ...long, nonTemporary: false, exception: 'none' }])],
    );
    expect(open).toMatchObject({ held: 'UNKNOWN', dates: noDates });
    expect(open.met).toMatchObject({ R02: 'UNKNOWN', R08: 'UNKNOWN' });
    expect(open.time('R02').pendingDetails).toContain('PD-353');
    expect(open.time('R02').explanation).toMatch(
      /^2025-03-01 至 2025-10-01 的离境可能使许可在 2025-09-01 之后失效（§ 51），是否批准过/,
    );
    // Left for good, with no exception stated.
    const left = assess(
      [one],
      [long],
      [
        document(one, [
          { ...long, nonTemporary: true, approvedReturnBy: null },
        ]),
      ],
    );
    expect(left).toMatchObject({ held: 'UNKNOWN', dates: noDates });
    expect(left.time('R01').explanation).toContain('可能在离境当天失效');
  });

  test('no approval reaches past the card: lost when it runs out (Abs. 1 Nr. 1)', () => {
    const planned = { departed: '2027-01-10', returned: '2027-09-10' };
    const until = (to: string) => {
      const card = permit('skilled', '2023-01-01', to);
      return assess(
        [card],
        [planned],
        [document(card, [{ ...planned, nonTemporary: false }])],
      ).travel.status;
    };
    expect([until('2027-08-01'), until('2028-12-31')]).toEqual([
      'NOT_MET',
      'UNKNOWN',
    ]);
  });

  test('a Blue Card outlasts 7 months, but residence needs the approval', () => {
    const trip = { ...long, nonTemporary: false, exception: 'none' as const };
    const results = [undefined, null, '2025-10-31'].map((approvedReturnBy) =>
      assess([blue], [long], [document(blue, [{ ...trip, approvedReturnBy }])]),
    );
    for (const { held, met } of results)
      expect([held, met.R01]).toEqual(['MET', 'MET']);
    expect(results.map(({ met }) => met.R07)).toEqual([
      'UNKNOWN',
      'NOT_MET',
      'MET',
    ]);
    expect(results[1].dates.R07).toBe('2030-10-01');
    expect(results[0].time('R07').explanation).toMatch(
      /^2025-03-01 至 2025-10-01 的离境超过 6 个月，外国人管理局是否批准过/,
    );
  });

  test('a trip in the travel record only: asked for under the document', () => {
    const missing = assess([one], [long], [document(one, [])]);
    expect(missing).toMatchObject({ held: 'UNKNOWN', dates: noDates });
    expect(missing.current.explanation).toMatch(
      /^2025-03-01 开始的离境没有填在这份文书下面/,
    );
    // A short one needs no answers, and without a review the usual deadline
    // stays final.
    const short = { departed: '2025-03-01', returned: '2025-07-20' };
    const brief = assess([one], [short], [document(one, [])]);
    expect(brief).toMatchObject({ held: 'MET', dates: { R01: '2027-01-01' } });
    expect(brief.assumptions('R07')).not.toContain('在批准的日期以前返回');
    expect(assess([one], [long]).met).toEqual(notMet);
    // On a Blue Card the title is safe, but residence needs the answer.
    const card = assess([blue], [long], [document(blue, [])]);
    expect(card).toMatchObject({
      held: 'MET',
      met: { R01: 'MET', R07: 'UNKNOWN' },
    });
    expect(card.time('R07').explanation).toContain('是否批准过更长的返回期限');
    // So it does for a planned trip, on which nothing is approved yet.
    const planned = { departed: '2027-02-01', returned: '2027-10-01' };
    expect(assess([one], [planned], [document(one, [])])).toMatchObject({
      held: 'MET',
      dates: { R01: '2027-01-01' },
      travel: { status: 'NOT_MET' },
    });
  });

  test('a trip under a document only counts for the dates too', () => {
    const under = [document(one, [answered(long)])];
    expect(assess([one], [], under)).toMatchObject({
      held: 'NOT_MET',
      dates: noDates,
      met: notMet,
    });
    // Not back yet, and still in time on the simulation date.
    expect(
      assess(
        [one],
        [],
        [document(one, [answered({ departed: '2026-12-01' })])],
      ),
    ).toMatchObject({ held: 'MET', dates: noDates });
    // Not back yet, and too late already.
    expect(
      assess(
        [one],
        [],
        [document(one, [answered({ departed: '2026-05-01' })])],
      ),
    ).toMatchObject({ held: 'NOT_MET', dates: noDates });
  });

  test('two dates of return for one trip: open if they decide it', () => {
    const entered = (returned: string) =>
      assess(
        [one],
        [{ departed: long.departed, returned: '2025-08-01' }],
        [document(one, [answered({ ...long, returned })])],
      );
    expect(entered('2025-10-01')).toMatchObject({
      held: 'UNKNOWN',
      dates: noDates,
    });
    expect(entered('2025-08-02')).toMatchObject({
      held: 'MET',
      dates: { R01: '2027-01-01' },
    });
  });
});

describe('abroad on the simulation date', () => {
  const departed = '2025-04-01';
  const card = permit('skilled', '2021-01-01', '2028-12-31');
  const away = (
    returned: string | undefined,
    more: Partial<DeFullRequest> = {},
    trip: TitleTrip = answered(
      { departed },
      { approvedReturnBy: '2026-03-01' },
    ),
    row = card,
  ) =>
    assess(
      [row],
      [],
      [document(row, [{ ...trip, ...(returned && { returned }) }])],
      { simulationDate: '2026-01-15', ...more },
    );

  test('residence goes on only once you are back in time (§ 12b Abs. 1 Satz 2)', () => {
    const planned = away('2026-02-01');
    expect(planned).toMatchObject({
      held: 'MET',
      met: { R01: 'NOT_MET', R07: 'UNKNOWN', R08: 'UNKNOWN' },
      dates: { R01: '2026-05-03', R06: '2026-11-02', R07: undefined },
    });
    expect(planned.time('R07').explanation).toMatch(
      /^2025-04-01 至 2026-02-01 的离境超过 6 个月，模拟日你还没有回来；.+最早 2026-02-01 满足年限。/,
    );
    // A date after the return rests on it.
    expect(planned.summary('R01')).toContain('以 2026-02-01 返回德国为前提');
    expect(planned.assumptions('R01')).toContain(
      '以后的日期以 2026-02-01 返回德国为前提',
    );
    const back = away('2026-02-01', { simulationDate: '2026-02-01' });
    expect(back.met.R07).toBe('MET');
    expect(back.summary('R01')).not.toContain('为前提');
    expect(back.assumptions('R01')).not.toContain('为前提');
    // From the day of leaving, up to and including a date on the day of return.
    const leaving = away('2026-02-01', { simulationDate: departed });
    expect(leaving.assumptions('R01')).toContain(
      '以 2026-02-01 返回德国为前提',
    );
    const later = permit('skilled', '2021-01-20', '2028-12-31');
    const same = away('2026-02-01', { locale: 'en' }, undefined, later);
    expect(same.dates.R07).toBe('2026-02-01');
    expect(same.summary('R07')).toContain(
      'provided you come back to Germany on 2026-02-01',
    );
    // Not for a date reached while away, nor for a trip still to come.
    const early = answered(
      { departed: '2025-12-01' },
      { approvedReturnBy: '2026-08-01' },
    );
    const during = away('2026-07-01', { simulationDate: '2025-12-15' }, early);
    expect(during.dates.R01).toBe('2026-01-01');
    expect(during.summary('R01')).not.toContain('为前提');
    const coming = answered({ departed: '2025-10-01' });
    expect(
      away('2025-11-01', { simulationDate: '2025-09-01' }, coming).summary(
        'R01',
      ),
    ).not.toContain('为前提');
    // Within six months it goes on by itself.
    const short = answered({ departed: '2025-09-01' });
    expect(away('2026-02-01', {}, short).met.R07).toBe('MET');
  });

  test('no date of return: no later date, and the simulation date is not taken for one', () => {
    const open = away(undefined);
    expect(open).toMatchObject({
      held: 'MET',
      travel: { status: 'MET' },
      met: { R01: 'NOT_MET', R07: 'UNKNOWN' },
      dates: noDates,
    });
    expect(open.time('R01').explanation).toMatch(
      /^2025-04-01 离境以后还没有填返回日期，推算不出以后的日期；/,
    );
    expect(open.time('R07').explanation).toMatch(
      /^2025-04-01 至模拟日 2026-01-15 的离境超过 6 个月，模拟日你还没有回来；.+还没有填返回日期/,
    );
    expect(open.travel.explanation).toMatch(
      /^录入的出境到模拟日为止没有使许可失效（§ 51）；还没有回来的，要在下面的期限以前返回。 2025-04-01 至模拟日 2026-01-15（/,
    );
    // Once the title has run out, dates rest on the next one alone.
    const short = answered({ departed: '2025-12-20' });
    const ended = permit('skilled', '2021-01-01', '2025-08-31');
    const next = assess(
      [ended, permit('skilled', '2026-06-01', '2030-05-31')],
      [],
      [document(ended, [answered({ departed })])],
      { simulationDate: '2026-01-15' },
    );
    expect(next.dates.R01).toBe('2031-06-01');
    expect(next.assumptions('R01')).not.toContain('为前提');
    // Nor from a confirmed start, unless the return is entered.
    const confirmed: Partial<DeFullRequest> = {
      firstEntry: undefined,
      citizenship: { countedResidenceSince: '2021-03-01' },
    };
    expect(away(undefined, confirmed, short).dates.R07).toBeUndefined();
    expect(away('2026-02-01', confirmed, short).dates.R07).toBe('2026-03-01');
    // Entered under one of two documents, it is known.
    const approved = answered({ departed }, { approvedReturnBy: '2026-03-01' });
    const known = assess(
      [card],
      [],
      [
        document(card, [approved]),
        document(permit('skilled', '2020-01-01', '2020-12-31'), [
          { ...approved, returned: '2026-02-01' },
        ]),
      ],
      { simulationDate: '2026-01-15' },
    );
    expect(known.dates.R01).toBe('2026-05-03');
    expect(known.summary('R01')).toContain('以 2026-02-01 返回德国为前提');
  });

  test('a return planned too late ends the title only after its deadline', () => {
    const late = answered({ departed: '2025-11-01' });
    const since = (from: string) =>
      away('2026-09-01', {}, late, permit('skilled', from, '2028-12-31'));
    // Five years before leaving. The planned trip interrupts residence.
    expect(since('2020-06-01')).toMatchObject({
      held: 'MET',
      travel: { status: 'NOT_MET' },
      met: { R01: 'MET', R02: 'MET', R06: 'MET', R07: 'NOT_MET' },
      dates: noDates,
    });
    // The days of a trip that ends the title do not count.
    expect(since('2020-12-01')).toMatchObject({
      held: 'MET',
      met: { R01: 'NOT_MET', R06: 'NOT_MET' },
      dates: noDates,
    });
  });

  test('a day late, on a new visa: the years start again, planned or past', () => {
    const rows = [card, permit('skilled', '2025-10-02', '2029-10-01')];
    const late = answered({ departed, returned: '2025-10-02' });
    for (const simulationDate of ['2025-09-15', '2025-12-30'])
      expect(
        assess(rows, [], [document(card, [late]), document(rows[1], [])], {
          simulationDate,
        }).dates.R01,
      ).toBe('2030-10-02');
  });

  test('each day away is judged by the permit held on it', () => {
    const trip = { departed, returned: '2025-12-20' };
    const change = (
      first: Row,
      second: Row,
      on: string,
      more: Partial<TitleReview> = {},
      facts: Partial<TitleTrip> = {},
    ) =>
      assess(
        [first, second],
        [trip],
        [
          document(first, [answered(trip, facts)], more),
          ...(on < second.from ? [] : [document(second, [])]),
        ],
        { simulationDate: on },
      );
    // A Blue Card keeps its twelve months until the other permit starts.
    const blue = permit('blue-card', '2021-01-01', '2025-11-30');
    const other = permit('other', '2025-12-01', '2028-12-31');
    expect(change(blue, other, '2025-11-15')).toMatchObject({
      held: 'MET',
      travel: { status: 'UNKNOWN' },
      met: { R02: 'MET' },
    });
    const open = change(blue, other, '2025-12-10');
    expect(open.held).toBe('UNKNOWN');
    expect(open.time('R01').explanation).toContain(
      '到模拟日已超过它从离境日起算的期限（2025-10-01）',
    );
    expect(open.travel.explanation).toContain(
      '新许可的期限从离境日起算到 2025-10-01',
    );
    // One applied for in time comes after the loss: gone, then open.
    const old = {
      ...permit('skilled', '2020-03-01', '2025-10-31'),
      renewing: true,
    };
    const late = permit('other', '2025-11-20', '2028-12-31');
    const gone = change(old, late, '2025-10-15');
    expect(gone).toMatchObject({ held: 'NOT_MET', dates: noDates });
    expect(gone.time('R01').explanation).toMatch(
      /^2025-04-01 离境，已超过 6 个月，许可在 2025-10-01 之后已经失效（§ 51）；离境期间换成的居留许可是不是有效，法条没有写（PD-757）。/,
    );
    expect(gone.time('R01').explanation).not.toContain('换成了另一种许可');
    expect(gone.travel.explanation).toContain('最晚 2025-10-01 返回');
    expect(change(old, late, '2025-11-20').held).toBe('UNKNOWN');
    // Switched to on the day after the deadline, the old one never lapsed.
    const day = permit('other', '2025-10-02', '2028-12-31');
    const until = { ...old, to: '2025-10-01' };
    expect(change(until, day, '2026-01-15').travel.status).toBe('UNKNOWN');
    // Open from the first of two doubts: the approval, then the switch.
    const unanswered = { approvedReturnBy: undefined };
    expect(change(old, late, '2025-10-15', {}, unanswered)).toMatchObject({
      held: 'UNKNOWN',
      met: { R01: 'UNKNOWN' },
    });
    // Within its own months the new one is valid; only the time before is
    // lost, or open where the approval was not answered.
    const card = permit('blue-card', '2025-11-20', '2028-12-31');
    const kept = change(old, card, '2026-01-15');
    expect(kept).toMatchObject({
      held: 'MET',
      travel: { status: 'NOT_MET' },
      dates: { R01: '2030-12-20', R07: '2030-12-20' },
    });
    expect(kept.time('R01').explanation).toContain(
      '许可在 2025-10-01 之后已经失效（§ 51）。',
    );
    const asked = change(old, card, '2026-01-15', {}, unanswered);
    expect(asked).toMatchObject({ held: 'MET', met: { R01: 'UNKNOWN' } });
    expect(asked.time('R01').pendingDetails).not.toContain('PD-757');
    // A visa for several entries does not lapse on a trip (Abs. 1, 2nd half
    // sentence); the permit renewed from it does.
    const visa = permit('other', '2025-01-01', '2025-11-19');
    const next = permit('other', '2025-11-20', '2028-12-31');
    const several = { kind: 'visa' as const, multipleEntryVisa: true };
    expect(change(visa, next, '2025-11-19', several).held).toBe('MET');
    expect(change(visa, next, '2025-11-20', several).held).toBe('NOT_MET');
  });

  test('still away when a permit starts: it is not taken as a new title', () => {
    const old = {
      ...permit('skilled', '2020-06-01', '2025-10-31'),
      renewing: true,
    };
    const from = (start: string, trip: TitleTrip) => {
      const other = permit('other', start, '2028-12-31');
      return assess(
        [old, other],
        [],
        [document(old, [trip]), document(other, [])],
        { simulationDate: '2026-01-15' },
      );
    };
    const today = from('2026-01-15', answered({ departed }));
    expect(today.held).toBe('UNKNOWN');
    expect(today.time('R01').explanation).toContain(
      '离境期间换成的居留许可是不是有效，法条没有写（PD-757）',
    );
    const settled = permit('settlement', '2026-01-15');
    const both = [document(old, [answered({ departed })]), document(settled)];
    const on = { simulationDate: '2026-01-15' };
    expect(assess([old, settled], [], both, on).met.R01).toBe('UNKNOWN');
    // Left for good, and to start later: no date from it either.
    const moved = answered({ departed }, { nonTemporary: true });
    expect(from('2026-03-01', moved).dates).toEqual(noDates);
    // A permit lost before is not renewed on a later trip.
    const lost = answered({ departed: '2024-01-01', returned: '2024-09-01' });
    const rows = [
      permit('skilled', '2021-01-01', '2025-11-30'),
      permit('skilled', '2025-12-01', '2028-12-31'),
    ];
    const again = assess(
      rows,
      [],
      [
        document(rows[0], [lost, answered({ departed: '2025-11-10' })]),
        document(rows[1], []),
      ],
      { simulationDate: '2026-01-15' },
    );
    expect(again.held).toBe('NOT_MET');
    expect(again.time('R01').explanation).toContain(
      '许可在 2024-07-01 之后已经失效，离境期间续期的许可也一起失效',
    );
  });

  test('a permit switched to is judged on the later trips too', () => {
    const old = {
      ...permit('skilled', '2020-06-01', '2025-10-31'),
      renewing: true,
    };
    const other = permit('other', '2025-11-20', '2028-12-31');
    const trips = [
      { departed, returned: '2025-12-20' },
      { departed: '2026-02-01', returned: '2026-10-15' },
    ].map((trip) => answered(trip));
    expect(
      assess([old, other], [], [document(old, trips), document(other, [])])
        .held,
    ).toBe('NOT_MET');
  });

  test('EU residence away for years: open after one, lost after six', () => {
    const row = permit('eu-long-term', '2010-01-01');
    const trip = answered({ departed: '2020-01-10', returned: '2027-01-01' });
    // Lawfully here for ten years, not with a German: no exception applies.
    const facts = {
      lawfulYears: 10,
      spouseHasQualifyingLongResidence: false,
      germanSpouseLivingTogether: false,
    };
    const on = (simulationDate: string) =>
      assess([row], [], [document(row, [trip], facts)], { simulationDate });
    expect(on('2021-01-10').held).toBe('MET');
    const open = on('2026-01-10');
    expect(open.held).toBe('UNKNOWN');
    expect(open.met).toMatchObject({ R01: 'UNKNOWN', R06: 'UNKNOWN' });
    expect(open.travel.status).toBe('NOT_MET');
    const lost = on('2026-01-11');
    expect(lost).toMatchObject({ held: 'NOT_MET', met: notMet });
    expect(lost.time('R07').explanation).not.toContain('可能');
    // The same without a review.
    const alone = assess(
      [row],
      [{ departed: '2020-01-10', returned: '2027-01-01' }],
      undefined,
      { simulationDate: '2026-01-10' },
    );
    expect(alone.met).toMatchObject({ R01: 'UNKNOWN', R06: 'UNKNOWN' });
  });

  test('settled on a Blue Card: open for the months in doubt, then lost (PD-758)', () => {
    const rows = [
      permit('blue-card', '2014-01-01', '2020-12-31'),
      permit('settlement', '2021-01-01'),
    ];
    const facts = {
      lawfulYears: 11,
      spouseHasQualifyingLongResidence: false,
      germanSpouseLivingTogether: false,
    };
    const on = (simulationDate: string, returned?: string, reviewed = true) => {
      const trip = { departed, ...(returned && { returned }) };
      return assess(
        rows,
        returned ? [{ departed, returned }] : [],
        reviewed ? [document(rows[1], [answered(trip)], facts)] : undefined,
        { simulationDate },
      );
    };
    // Back after 14 months or with no date: the same on the simulation date.
    for (const returned of [undefined, '2026-06-01']) {
      const open = on('2026-01-15', returned);
      expect([open.held, open.met.R01]).toEqual(['UNKNOWN', 'UNKNOWN']);
      for (const { explanation } of [open.current, open.time('R07')])
        expect(explanation).toMatch(/^2025-04-01 至模拟日离境超过 6 个月/);
      const lost = on('2026-04-02', returned);
      expect([lost.held, lost.met.R01]).toEqual(['NOT_MET', 'NOT_MET']);
      expect(lost.current.explanation).not.toContain('PD-758');
    }
    const late = on('2026-01-15', '2026-06-01');
    expect(late.travel.status).toBe('NOT_MET');
    expect(late.travel.explanation).toContain(
      '按法条最晚 2025-10-01 返回，按内政部的说明最晚 2026-04-01 返回',
    );
    // Before the six months are over, and without a review.
    const before = on('2025-09-15', '2026-06-01').travel.explanation;
    expect(before).toContain('最晚 2025-10-01 返回');
    expect(before).not.toContain('内政部');
    const alone = (day: string) => {
      const { met, travel } = on(day, '2026-06-01', false);
      return [met.R01, travel.status];
    };
    expect(alone('2026-01-15')).toEqual(['UNKNOWN', 'NOT_MET']);
    expect(alone('2026-04-02')).toEqual(['NOT_MET', 'NOT_MET']);
  });

  test('protection, still away: the trip is named without a return', () => {
    const trip = answered({ departed: '2026-06-20' });
    const row = permit('protection', '2020-01-01');
    const on = { simulationDate: '2026-07-15' };
    const { explanation } = away(undefined, on, trip, row).time('R06');
    expect(explanation).toContain('2026-06-20 至模拟日 2026-07-15 的出境（');
  });

  test('only a trip in doubt is named as a condition', () => {
    const rows = [
      permit('protection', '2012-01-01', '2018-12-31'),
      permit('protection', '2018-10-01'),
    ];
    const lost = answered({ departed: '2018-01-01', returned: '2018-10-01' });
    const open = answered(
      { departed: '2024-01-01', returned: '2024-08-01' },
      { approvedReturnBy: undefined },
    );
    const { explanation } = assess(
      rows,
      [],
      [document(rows[0], [lost]), document(rows[1], [open])],
    ).time('R06');
    expect(explanation).toContain(
      '出境（2024-01-01 至 2024-08-01）没有使许可失效',
    );
  });

  test('a trip begun after the title was lost asks for no approval', () => {
    const lost = answered({ departed: '2024-01-01', returned: '2024-12-01' });
    const again = answered({ departed }, { approvedReturnBy: undefined });
    const { held, time, assumptions } = assess(
      [card],
      [],
      [document(card, [lost, again])],
      { simulationDate: '2026-01-15' },
    );
    expect(held).toBe('NOT_MET');
    expect(time('R07').explanation).not.toContain('2025-04-01');
    expect(assumptions('R07')).not.toContain('为前提');
    // Nor do dates rest on a return once the title is lost.
    const late = answered({ departed });
    expect(away('2026-09-01', {}, late).assumptions('R01')).not.toContain(
      '为前提',
    );
  });

  test('past the deadline, the texts do not say that you came back', () => {
    const rows = [
      permit('skilled', '2021-01-01', '2025-06-30'),
      permit('skilled', '2025-07-01', '2028-12-31'),
    ];
    const still = (
      approvedReturnBy: string | null,
      second = rows[1],
      locale: DeFullRequest['locale'] = 'zh-CN',
    ) =>
      assess(
        [rows[0], second],
        [],
        [
          document(rows[0], [answered({ departed }, { approvedReturnBy })]),
          document(second, []),
        ],
        { simulationDate: '2026-01-15', locale },
      );
    expect(still('2025-12-01').time('R01').explanation).toMatch(
      /^2025-04-01 离境，到批准的日期还没有返回，许可在 2025-12-01 之后已经失效/,
    );
    expect(still(null).time('R01').explanation).toMatch(
      /^2025-04-01 离境，已超过 6 个月，许可在 2025-10-01 之后已经失效/,
    );
    expect(still(null).travel.explanation).toMatch(
      /^2025-04-01 至模拟日 2026-01-15 的出境超过了返回期限，所持许可在期限届满后失效/,
    );
    const other = permit('other', '2025-07-01', '2028-12-31');
    expect(still(null, other).time('R01').explanation).toContain(
      '到模拟日已超过它从离境日起算的期限',
    );
    // The same with a return planned; before the deadline and once back, the
    // texts say so.
    const planned = (
      simulationDate: string,
      approvedReturnBy: string | null | undefined,
      second = rows[1],
    ) =>
      (['zh-CN', 'en'] as const).map(
        (locale) =>
          assess(
            [rows[0], second],
            [],
            [
              document(rows[0], [
                answered(
                  { departed, returned: '2026-02-01' },
                  { approvedReturnBy },
                ),
              ]),
              document(second, []),
            ],
            { simulationDate, locale },
          ).time('R01').explanation,
      );
    for (const [day, approved, second, zh, en] of [
      [
        '2025-11-30',
        '2025-12-01',
        rows[1],
        '返回晚于批准的日期，许可会在',
        'You come back after the approved date',
      ],
      [
        '2026-01-15',
        '2025-12-01',
        rows[1],
        '2025-04-01 离境，到批准的日期还没有返回，许可在 2025-12-01 之后已经失效',
        'You have not come back by the approved date',
      ],
      [
        '2026-02-01',
        '2025-12-01',
        rows[1],
        '返回晚于批准的日期，许可在 2025-12-01 之后已经失效',
        'You came back after the approved date',
      ],
      [
        '2025-10-01',
        null,
        other,
        '返回时会超过它从离境日起算的期限',
        'and will come back after its deadline',
      ],
      [
        '2026-01-15',
        null,
        other,
        '到模拟日已超过它从离境日起算的期限',
        'and have not come back by its deadline',
      ],
      [
        '2026-02-01',
        null,
        other,
        '返回时已超过它从离境日起算的期限',
        'and came back after its deadline',
      ],
      [
        '2025-10-01',
        undefined,
        rows[1],
        '可能使许可在 2025-10-01 之后失效',
        'may end the permit after 2025-10-01',
      ],
      [
        '2026-01-15',
        undefined,
        rows[1],
        '可能使许可在 2025-10-01 之后失效',
        'may have ended the permit after 2025-10-01',
      ],
    ] as const) {
      const [chinese, english] = planned(day, approved, second);
      expect(chinese, day).toContain(zh);
      expect(english, day).toContain(en);
    }
    for (const result of [
      still('2025-12-01', rows[1], 'en'),
      still(null, other, 'en'),
    ]) {
      expect(result.time('R01').explanation).toContain('have not come back by');
      expect(result.time('R01').explanation).not.toContain('came back after');
    }
  });
});

describe('switched to a longer kind after the old deadline had passed', () => {
  // § 51 Abs. 1 Nr. 7, Abs. 10: six months for the first until 2025-10-01,
  // twelve for the Blue Card from 2025-11-20.
  const trip = { departed: '2025-04-01', returned: '2025-12-20' };
  const old = (renewing: boolean, from = '2020-03-01') => ({
    ...permit('skilled', from, '2025-11-19'),
    ...(renewing && { renewing }),
  });
  const blue = permit('blue-card', '2025-11-20', '2029-11-19');
  const on = (
    simulationDate: string,
    { rows = [old(true), blue], returned = trip.returned } = {},
    facts?: Partial<TitleTrip>,
  ) =>
    assess(
      rows,
      [{ ...trip, returned }],
      facts &&
        rows
          .filter(({ from }) => from <= simulationDate)
          .map((row, i) =>
            document(row, i ? [] : [answered({ ...trip, returned }, facts)]),
          ),
      { simulationDate },
    );

  test.each([true, false])(
    'in the travel record only: open, whether marked as renewing (%s) or not',
    (renewing) => {
      const rows = [old(renewing), blue];
      const now = on('2025-11-21', { rows });
      expect(now.travel.status).toBe('UNKNOWN');
      expect(now.met).toMatchObject({ R01: 'UNKNOWN', R02: 'UNKNOWN' });
      expect(now.time('R01').explanation).toMatch(
        /^2025-04-01 至 2025-12-20 的离境可能使许可在 2025-10-01 之后失效（§ 51），是否批准过更长的返回期限/,
      );
      // The old one is still in time on its last day, and open the next.
      expect(on('2025-10-01', { rows }).met.R01).toBe('MET');
      expect(on('2025-10-02', { rows }).met.R01).toBe('UNKNOWN');
      // Short of five years in any case: the date that is certain.
      const since = [old(renewing, '2021-01-01'), blue];
      expect(on('2025-11-21', { rows: since })).toMatchObject({
        met: { R01: 'NOT_MET' },
        dates: { R01: '2030-12-20' },
      });
    },
  );

  test('nothing approved: lost, and the years start again on the return', () => {
    const none = on('2025-11-21', {}, {});
    expect(none).toMatchObject({
      held: 'MET',
      travel: { status: 'NOT_MET' },
      dates: { R01: '2030-12-20' },
    });
    const until = (approvedReturnBy: string) =>
      on('2025-11-21', {}, { approvedReturnBy }).travel.status;
    expect(until('2025-11-18')).toBe('NOT_MET');
    expect(until('2025-11-19')).toBe('MET');
  });

  test('from the day after the deadline: the old one never lapsed', () => {
    const rows = [
      permit('skilled', '2020-03-01', '2025-10-01'),
      permit('blue-card', '2025-10-02', '2029-10-01'),
    ];
    expect(on('2026-01-15', { rows }).travel.status).toBe('MET');
    const [first, second] = rows;
    const later = [
      { ...first, to: '2025-10-02' },
      { ...second, from: '2025-10-03' },
    ];
    expect(on('2026-01-15', { rows: later }).travel.status).toBe('UNKNOWN');
    // Two days after, it had: the next one is a new title.
    const other = permit('other', '2025-10-03', '2029-10-01');
    const next = on('2026-01-15', { rows: [later[0], other] }, {});
    expect([next.held, next.travel.status]).toEqual(['MET', 'NOT_MET']);
  });

  test('to a shorter kind: the old one is certain until then', () => {
    const rows = [
      permit('blue-card', '2020-03-01', '2025-11-19'),
      permit('other', '2025-11-20', '2029-11-19'),
    ];
    expect(on('2025-11-19', { rows }).met.R02).toBe('MET');
    expect(on('2025-11-20', { rows }).met.R01).toBe('UNKNOWN');
  });

  test('the new one is certain within its own months, open after them', () => {
    const card = (simulationDate: string) =>
      evaluateGermanyFull({
        simulationDate,
        firstEntry: '2020-03-01',
        permits: [old(true), blue],
        trips: [{ ...trip, returned: '2026-05-01' }],
        routes: ['R03'],
      }).columns[0].pathways[0].checks.find((c) => c.id === 'DE-C19-time')!
        .status;
    expect(['2025-11-20', '2026-04-01', '2026-04-02'].map(card)).toEqual([
      'MET',
      'MET',
      'UNKNOWN',
    ]);
  });

  test('lost before the switch, and the new card runs out while away', () => {
    // A renewal applied for on 2025-11-19, a permit from March to June 2026.
    const short = permit('temporary', '2026-03-01', '2026-06-30');
    const away = { rows: [old(true), short], returned: '2026-12-01' };
    expect(on('2026-01-15', away, {})).toMatchObject({
      held: 'NOT_MET',
      met: { R01: 'NOT_MET', R07: 'NOT_MET' },
      travel: { status: 'NOT_MET' },
    });
    const { explanation } = on('2026-01-15', away, {}).travel;
    expect(explanation).toContain('最晚 2025-10-01 返回');
  });

  test('back after the new months as well: both questions are open', () => {
    const late = on('2026-05-01', { returned: '2026-04-15' });
    expect(late.travel.status).toBe('UNKNOWN');
    const { explanation } = late.time('R01');
    expect(explanation).toContain('可能使许可在 2025-10-01 之后失效');
    expect(explanation).toContain('从离境日起算的期限（2026-04-01）');
  });

  test('the usual deadline stays final where nothing suggests an approval', () => {
    // The same permit renewed, and a permanent one replaced by a permit for a
    // time, which takes it as lost.
    const same = permit('skilled', '2025-11-20', '2029-11-19');
    const renewed = on('2026-01-15', { rows: [old(true), same] });
    expect(renewed).toMatchObject({
      travel: { status: 'NOT_MET' },
      dates: noDates,
    });
    const settled = permit('settlement', '2018-01-01');
    const { travel } = on('2026-01-15', { rows: [settled, blue] });
    expect(travel.status).toBe('NOT_MET');
    // Nor where the old card had run out before the new one.
    const ended = permit('skilled', '2020-03-01', '2025-09-10');
    expect(on('2026-01-15', { rows: [ended, blue] }).travel.status).toBe(
      'NOT_MET',
    );
  });
});

describe('which document a trip counts for', () => {
  test('a visa that outlasted a trip is not lost to renewals on a later one', () => {
    const rows = [
      permit('training', '2023-10-16', '2027-07-06'),
      permit('training', '2027-07-07', '2028-02-22'),
      permit('training', '2027-09-04', '2029-12-31'),
    ];
    const first = answered({ departed: '2024-03-10', returned: '2026-01-07' });
    const later = answered({ departed: '2027-04-07', returned: '2027-12-12' });
    const visa = { kind: 'visa' as const, multipleEntryVisa: true };
    const { held } = assess(
      rows,
      [],
      [
        document(rows[0], [first, later], visa),
        document(rows[1], []),
        document(rows[2], []),
      ],
      { simulationDate: '2027-09-04' },
    );
    expect(held).toBe('MET');
  });

  const rows = [
    permit('skilled', '2021-01-01', '2025-12-31'),
    permit('skilled', '2026-01-01', '2028-12-31'),
  ];

  test.each([
    ['no approval', null, '2031-01-01'],
    ['approved', '2025-10-31', undefined],
  ])(
    'made on the earlier card, entered under the current one (%s)',
    (_, approvedReturnBy, date) => {
      const trip = answered(long, { approvedReturnBy });
      const listings = [
        [document(rows[0], [trip]), document(rows[1], [])],
        [document(rows[0], []), document(rows[1], [trip])],
        [document(rows[1], [trip])],
      ].map((titles) => assess(rows, [long], titles));
      for (const { held, dates, met } of listings) {
        expect([held, dates.R07]).toEqual(['MET', date]);
        expect(met.R07).toBe(date ? 'NOT_MET' : 'MET');
        expect(dates).toEqual(listings[0].dates);
      }
    },
  );

  test('a permit that starts on a later trip is new once the title is gone', () => {
    const again = { departed: '2026-01-10', returned: '2026-09-01' };
    const later = [
      permit('skilled', '2022-01-01', '2026-01-31'),
      permit('other', '2026-02-01', '2028-12-31'),
    ];
    // Lost on 2025-09-01, so it was no longer held on the second trip. Of
    // that one the 52 days past its first 6 months do not count.
    for (const titles of [
      [
        document(later[0], [answered(long), answered(again)]),
        document(later[1], []),
      ],
      [document(later[1], [])],
    ])
      expect(assess(later, [long, again], titles)).toMatchObject({
        held: 'MET',
        dates: { R01: '2031-03-25' },
      });
  });

  test('another kind issued while an approved date still ran is no new title', () => {
    const issued = (from: string) => {
      const list = [
        permit('skilled', '2022-01-01'),
        permit('other', from, '2028-12-31'),
      ];
      // Back after the approved date.
      const trip = answered(long, { approvedReturnBy: '2025-09-20' });
      return assess(
        list,
        [long],
        [document(list[0], [trip]), document(list[1], [])],
      ).held;
    };
    expect([issued('2025-09-15'), issued('2025-09-25')]).toEqual([
      'UNKNOWN',
      'MET',
    ]);
  });

  test('the reason given is the trip that ended the permit', () => {
    const first = { departed: '2019-03-01', returned: '2019-10-01' };
    const second = { departed: '2022-02-01', returned: '2022-10-01' };
    const list = [
      permit('skilled', '2018-01-01', '2019-06-30'),
      permit('other', '2019-07-01', '2022-03-31'),
      permit('other', '2022-04-01', '2028-12-31'),
    ];
    const { held, current } = assess(
      list,
      [first, second],
      [
        document(list[0], [answered(first)]),
        document(list[1], [answered(second)]),
        document(list[2], []),
      ],
    );
    expect(held).toBe('NOT_MET');
    expect(current.explanation).toMatch(/^这张许可是在 2022-02-01 开始的/);
  });

  test('titles held side by side keep their own trips', () => {
    const settled = permit('settlement', '2015-01-01');
    const eu = permit('eu-long-term', '2018-01-01');
    const { retention } = assess(
      [settled, eu],
      [long],
      [
        document(settled, [answered(long)], {
          lawfulYears: 11,
          spouseHasQualifyingLongResidence: false,
          germanSpouseLivingTogether: false,
        }),
        document(eu, [answered(long)]),
      ],
    );
    expect(
      retention.checks
        .filter((c) => c.id.startsWith('DE-C64-'))
        .map((c) => c.status),
    ).toEqual(['NOT_MET', 'MET']);
  });

  test.each([
    ['visa', 'skilled', { visaDurationDays: 180 }, 'MET'],
    ['visa', 'skilled', { visaDurationDays: 60 }, 'NOT_MET'],
    ['blue-card-family', 'other', {}, 'MET'],
    ['ict', 'other', {}, 'NOT_MET'],
  ] as const)(
    'a %s is the permit with the same start, listed as %s',
    (kind, listed, more, held) => {
      const row = permit(listed, '2022-01-01', '2028-12-31');
      const result = assess(
        [row],
        [long],
        [
          document(row, [answered(long)], {
            kind,
            multipleEntryVisa: false,
            ...more,
          }),
        ],
      );
      expect(result.held).toBe(held);
      expect(result.dates.R01).toBe(held === 'MET' ? '2027-01-30' : undefined);
    },
  );

  test('the current permit is not among the documents: open, and asked for', () => {
    const other = [
      permit('skilled', '2022-01-01', '2024-05-31'),
      permit('blue-card', '2024-06-01', '2028-12-31'),
    ];
    for (const titles of [
      [document(other[0], [])],
      [document({ ...other[1], from: '2024-06-02' }, [])],
    ]) {
      const { held, current } = assess(other, [], titles);
      expect(held).toBe('UNKNOWN');
      expect(current.explanation).toContain('（2024-06-01 生效）对应的一份');
    }
    expect(assess(other, [], []).held).toBe('NOT_MET');
  });

  test('a Blue Card in the permit records gives EU residence its 24 months', () => {
    const away = { departed: '2024-01-01', returned: '2025-07-01' };
    const after = (kind: DePermitKind) => {
      const list = [
        permit(kind, '2015-01-01', '2020-12-31'),
        permit('eu-long-term', '2021-01-01'),
      ];
      return assess(
        list,
        [away],
        [
          document(list[1], [
            answered(away, {
              outsideArea: [{ from: '2024-01-01', to: '2025-07-01' }],
            }),
          ]),
        ],
      );
    };
    expect(after('blue-card').held).toBe('MET');
    expect(after('skilled').held).toBe('UNKNOWN');
  });
});

describe('what a lapsed permanent title leaves of the time before', () => {
  const work = permit('skilled', '2025-02-01', '2029-01-31');
  const lapsed = { departed: '2024-01-01', returned: '2025-02-01' };
  const all = '此前的时间不再计入定居许可与欧盟长期居留';
  const after = (
    kind: DePermitKind,
    trips = [lapsed],
    locale: DeFullRequest['locale'] = 'zh-CN',
  ) =>
    assess([permit(kind, '2016-01-01'), work], trips, undefined, {
      simulationDate: '2025-06-01',
      locale,
    });

  test('a settlement permit: up to four years, less the trip (§ 9 Abs. 4 Nr. 1)', () => {
    const settled = after('settlement');
    // One year on the new permit completes the five.
    expect(settled.dates).toMatchObject({
      R01: '2026-02-02',
      R06: '2030-02-01',
    });
    const { explanation, sources } = settled.travel;
    expect(explanation).toContain(
      '2024-01-01 离境时持的是定居许可：再申请要求持许可满若干年的定居许可时，此前持许可的时间扣除那次离境后，最多可计 4 年（§ 9 Abs. 4 Nr. 1）。再申请欧盟长期居留时，此前在德国持许可居住的时间最多可计 4 年，条件是许可只因在欧盟以外停留，或在其他欧盟国家取得长期居留身份而失效（§ 9b Abs. 1 Satz 1 Nr. 2）。',
    );
    expect(explanation).not.toContain(all);
    expect(sources).toContainEqual({
      srcId: 'SRC-108',
      locator: 'Nr. 9.4.1–9.4.1.3 (p69)',
    });
    expect(after('settlement', [lapsed], 'en').travel.explanation).toContain(
      'less that trip, counts for up to 4 years (§ 9 Abs. 4 Nr. 1)',
    );
  });

  describe('it holds for every settlement permit (AVwV 9.4.1)', () => {
    // Held from 2020-01-01, away from 2024-01-01 to 2025-02-01: 1,462 days
    // less 396 make 1,066.
    const back = '2025-02-01';
    const checks = {
      R01: 'DE-C13',
      R02: 'DE-C15-time',
      R03: 'DE-C19-time',
      R04: 'DE-C22-time',
      R05: 'DE-C25-time',
      'R05-fast': 'DE-C26-time',
      R09: 'DE-C32-time',
      R10: 'DE-C34-time',
      R11: 'DE-C36-time',
      R12: 'DE-C38-time',
      R14: 'DE-C41-time',
    };
    const on = (
      route: keyof typeof checks,
      kind: DePermitKind,
      simulationDate: string,
      more: Partial<DeFullRequest> = {},
    ) => {
      const [pathway] = evaluateGermanyFull({
        simulationDate,
        firstEntry: '2020-01-01',
        permits: [permit('settlement', '2020-01-01'), permit(kind, back)],
        trips: [lapsed],
        contributionMonths: 60,
        trainedInGermany: false,
        mobility: {},
        routes: [route],
        ...more,
      }).columns[0].pathways;
      const check = pathway.checks.find(({ id }) => id === checks[route])!;
      return {
        status: check.status,
        date: pathway.earliestDate ?? pathway.timeEarliestDate,
        said: check.explanation.startsWith(
          '以前的定居许可因离境失效，此前持许可的时间扣除那次离境后计入 1066 天（§ 9 Abs. 4 Nr. 1）。',
        ),
        cited: check.sources.some(
          ({ srcId, locator }) =>
            srcId === 'SRC-108' && locator === 'Nr. 9.4.1–9.4.1.3 (p69)',
        ),
      };
    };

    test.each([
      // 1,826 and 1,096 days, less 1,066.
      ['R01', 'skilled', '2027-03-02', '2027-03-03'],
      ['R02', 'skilled', '2025-03-02', '2025-03-03'],
      ['R04', 'german-family', '2025-03-02', '2025-03-03'],
      ['R05', 'protection', '2027-03-02', '2027-03-03'],
      ['R05-fast', 'protection', '2025-03-02', '2025-03-03'],
    ] as const)('%s on a %s permit', (route, kind, eve, date) => {
      expect(on(route, kind, eve)).toMatchObject({
        status: 'NOT_MET',
        date,
        cited: true,
      });
      expect(on(route, kind, date).status).toBe('MET');
    });

    const answers = (since: string) => ({
      birthDate: '2009-01-01',
      settlement: {
        childPermitSince: since,
        childForeignSchoolDays: 0,
        continuousBusinessSince: since,
        qualifyingSpousePermitSince: since,
        civilServicePermitSince: since,
      },
    });

    // The same days. The child was sixteen before the return, so eighteen
    // counts, in 2027.
    test.each([
      ['R09', 'humanitarian', '2027-03-02', '2027-03-03'],
      ['R11', 'german-family', '2027-03-02', '2027-03-03'],
      ['R12', 'skilled', '2025-03-02', '2025-03-03'],
      ['R14', 'other', '2025-03-02', '2025-03-03'],
    ] as const)(
      '%s, from the start of a %s permit',
      (route, kind, eve, date) => {
        const said = { said: true, cited: true };
        expect(on(route, kind, eve, answers(back))).toMatchObject({
          status: 'NOT_MET',
          ...said,
        });
        expect(on(route, kind, date, answers(back))).toMatchObject({
          status: 'MET',
          ...said,
        });
        // A start before the trip stands alone, as does one the authority
        // confirmed.
        const alone =
          route === 'R09'
            ? { settlement: { humanitarianCreditedSince: back } }
            : answers('2024-01-01');
        expect(on(route, kind, date, alone)).toMatchObject({
          status: 'NOT_MET',
          said: false,
          cited: false,
        });
      },
    );

    test('not for months of employment or years in business', () => {
      expect(on('R03', 'blue-card', '2025-03-03').cited).toBe(false);
      expect(on('R10', 'other', '2025-03-03', answers(back))).toMatchObject({
        status: 'NOT_MET',
        cited: false,
      });
    });

    test('the asylum procedure between the return and the next permit', () => {
      // The permit starts on 2026-01-01; the procedure counts as well (§ 26
      // Abs. 3, 4).
      const permits = (kind: DePermitKind) => ({
        permits: [
          permit('settlement', '2020-01-01'),
          permit('asylum', back, '2025-12-31'),
          permit(kind, '2026-01-01'),
        ],
      });
      for (const [route, kind] of [
        ['R05', 'protection'],
        ['R09', 'humanitarian'],
      ] as const) {
        expect(on(route, kind, '2027-03-02', permits(kind)).status).toBe(
          'NOT_MET',
        );
        expect(on(route, kind, '2027-03-03', permits(kind)).status).toBe('MET');
      }
    });

    describe('from every stretch before the trip (AVwV 9.4.1.3)', () => {
      // Four years on permits until 2016, then none until 2020.
      const rows = [
        permit('skilled', '2013-01-01', '2016-12-31'),
        permit('blue-card', '2020-01-01', '2021-09-30'),
        permit('settlement', '2021-10-01'),
        permit('skilled', '2024-02-01'),
      ];
      const away = { departed: '2023-01-01', returned: '2024-02-01' };
      const facts = (permits: Row[], trips = [away]) => ({
        firstEntry: permits[0].from,
        permits,
        trips,
      });

      test('an older one counts too, up to four years', () => {
        // 1,461 + 1,097 days less 395 make more than 1,460; without the older
        // one, 702.
        expect(on('R01', 'skilled', '2025-02-01', facts(rows))).toMatchObject({
          status: 'NOT_MET',
          date: '2025-02-02',
        });
        expect(on('R01', 'skilled', '2025-02-02', facts(rows)).status).toBe(
          'MET',
        );
        expect(
          on('R01', 'skilled', '2025-02-02', facts(rows.slice(1))).date,
        ).toBe('2027-03-01');
        // Study counts at half: 730.5 + 702 days.
        const study = [permit('study', '2013-01-01', '2016-12-31')];
        expect(
          on(
            'R01',
            'skilled',
            '2025-02-02',
            facts([...study, ...rows.slice(1)]),
          ).date,
        ).toBe('2025-03-01');
      });

      test('each trip that ended a settlement permit is taken off', () => {
        // Permits for 731 and for 700 days, each stretch ended by a trip.
        const twice = [
          permit('settlement', '2018-01-01'),
          permit('skilled', '2021-02-01', '2021-12-31'),
          permit('settlement', '2022-01-01'),
          permit('german-family', '2023-08-04'),
        ];
        const trips = [
          { departed: '2020-01-01', returned: '2021-02-01' },
          { departed: '2023-01-01', returned: '2023-08-04' },
        ];
        // Less 396 and 214 days that makes 821, and 275 to wait for.
        const more = facts(twice, trips);
        expect(on('R04', 'skilled', '2024-01-01', more)).toMatchObject({
          status: 'NOT_MET',
          date: '2024-05-05',
        });
        expect(on('R04', 'skilled', '2024-05-05', more).status).toBe('MET');
        // Both are named.
        const said = (locale: DeFullRequest['locale']) => {
          const [travel, spouse] = evaluateGermanyFull({
            ...more,
            simulationDate: '2024-01-01',
            settlement: { qualifyingSpousePermitSince: '2023-08-04' },
            mobility: {},
            routes: ['R00', 'R12'],
            locale,
          }).columns[0].pathways;
          return [
            travel.checks[0].explanation,
            spouse.checks.find(({ id }) => id === 'DE-C38-time')!.explanation,
          ];
        };
        const [travel, spouse] = said('zh-CN');
        const off =
          '此前持许可的时间扣除使定居许可失效的 2 次离境（2020-01-01 至 2021-02-01、2023-01-01 至 2023-08-04）后';
        expect(travel).toContain(`${off}，最多可计 4 年（§ 9 Abs. 4 Nr. 1）。`);
        expect(spouse).toContain(`${off}计入 821 天（§ 9 Abs. 4 Nr. 1）。`);
        for (const text of said('en'))
          expect(text).toContain(
            'less the 2 trips that ended a settlement permit (2020-01-01 to 2021-02-01, 2023-01-01 to 2023-08-04), counts for',
          );
      });

      test('only those, not one that ended EU long-term residence', () => {
        // The seven years on which EU long-term residence lapsed counted for
        // nothing in the first place: 731 + 701 days less 214 make 1,218.
        const rows = [
          permit('eu-long-term', '2018-01-01'),
          permit('skilled', '2027-02-01', '2027-12-31'),
          permit('settlement', '2028-01-01'),
          permit('german-family', '2029-08-04'),
        ];
        const trips = [
          { departed: '2020-01-01', returned: '2027-02-01' },
          { departed: '2029-01-01', returned: '2029-08-04' },
        ];
        const [travel, spouse] = evaluateGermanyFull({
          ...facts(rows, trips),
          simulationDate: '2030-01-01',
          settlement: { qualifyingSpousePermitSince: '2029-08-04' },
          mobility: {},
          routes: ['R00', 'R12'],
        }).columns[0].pathways;
        expect(travel.checks[0].explanation).toContain(
          '扣除那次离境后，最多可计 4 年',
        );
        expect(
          spouse.checks.find(({ id }) => id === 'DE-C38-time')!.explanation,
        ).toContain('扣除那次离境后计入 1218 天');
      });
    });

    test('through a change of permit, but not a second loss', () => {
      const then = (kind: DePermitKind, from: string) => ({
        permits: [
          permit('settlement', '2020-01-01'),
          permit('skilled', back, '2025-12-31'),
          permit(kind, from),
        ],
      });
      expect(
        on('R04', 'skilled', '2026-01-15', then('german-family', '2026-01-01')),
      ).toMatchObject({ status: 'NOT_MET', date: '2026-01-31' });
      const lost = {
        ...then('skilled', '2026-02-01'),
        trips: [lapsed, { departed: '2025-06-01', returned: '2026-02-01' }],
      };
      expect(on('R02', 'skilled', '2026-03-10', lost)).toMatchObject({
        status: 'NOT_MET',
        date: '2029-02-01',
      });
      expect(
        on('R12', 'skilled', '2026-03-10', {
          ...lost,
          ...answers('2026-02-01'),
        }),
      ).toMatchObject({ status: 'NOT_MET', said: false });
    });

    describe('four years leave nothing to wait for on the return', () => {
      const long = (kind: DePermitKind, since = back) => ({
        ...answers(since),
        firstEntry: '2012-01-01',
        permits: [permit('settlement', '2012-01-01'), permit(kind, back)],
      });

      test.each([
        ['R02', 'skilled'],
        ['R04', 'german-family'],
        ['R05-fast', 'protection'],
        ['R12', 'skilled'],
        ['R14', 'other'],
      ] as const)('%s on a %s permit', (route, kind) => {
        expect(on(route, kind, back, long(kind)).status).toBe('MET');
        // The day before, that is the date.
        if (route === 'R12' || route === 'R14') return;
        const eve = on(route, kind, '2025-01-31', long(kind));
        expect(eve).toMatchObject({ status: 'NOT_MET', date: back });
      });

      test('five years still take one more', () => {
        expect(on('R01', 'skilled', back, long('skilled'))).toMatchObject({
          status: 'NOT_MET',
          date: '2026-02-02',
        });
      });

      test('but a permit must be held', () => {
        const later = long('skilled', '2025-03-01');
        expect(on('R12', 'skilled', back, later).status).toBe('NOT_MET');
        // Four days back without one.
        const gap = {
          ...long('skilled'),
          permits: [
            permit('settlement', '2012-01-01'),
            permit('skilled', '2025-02-05'),
          ],
        };
        expect(on('R02', 'skilled', '2025-02-03', gap)).toMatchObject({
          status: 'NOT_MET',
          date: '2025-02-05',
        });
      });
    });
  });

  test('any other permit, or another loss since: nothing', () => {
    expect(after('other').travel.explanation).toContain(all);
    const again = { departed: '2026-01-01', returned: '2026-10-01' };
    // In whatever order the trips are entered.
    for (const trips of [
      [lapsed, again],
      [again, lapsed],
    ])
      expect(after('settlement', trips).travel.explanation).toContain(all);
  });

  describe('for a settlement permit after EU long-term residence (PD-760)', () => {
    const back = '2025-02-01';
    const checks = {
      R01: 'DE-C13',
      R02: 'DE-C15-time',
      R04: 'DE-C22-time',
      R05: 'DE-C25-time',
      R09: 'DE-C32-time',
      R11: 'DE-C36-time',
      R12: 'DE-C38-time',
      R14: 'DE-C41-time',
    };
    // Outside Germany for more than six years, so it lapsed in any case.
    const long = { departed: '2018-01-01', returned: back };
    const on = (
      route: keyof typeof checks,
      kind: DePermitKind,
      simulationDate: string,
      { since = '2005-01-01', trip = long, ...more } = {} as {
        since?: string;
        trip?: typeof long;
      } & Partial<DeFullRequest>,
    ) => {
      const [p] = evaluateGermanyFull({
        simulationDate,
        firstEntry: since,
        birthDate: '2009-01-01',
        permits: [
          permit('skilled', since, '2015-12-31'),
          permit('eu-long-term', '2016-01-01'),
          permit(kind, back),
        ],
        trips: [trip],
        contributionMonths: 60,
        trainedInGermany: false,
        mobility: {},
        settlement: {
          childPermitSince: back,
          childForeignSchoolDays: 0,
          qualifyingSpousePermitSince: back,
          civilServicePermitSince: back,
        },
        routes: [route],
        ...more,
      }).columns[0].pathways;
      const check = p.checks.find(({ id }) => id === checks[route])!;
      return { ...check, date: p.earliestDate ?? p.timeEarliestDate };
    };

    // Thirteen years before it less the seven abroad: four years, if at all.
    test.each([
      ['R01', 'skilled', '2026-02-02', '2030-02-01', 5],
      ['R02', 'skilled', back, '2028-02-01', 3],
      ['R04', 'german-family', back, '2028-02-01', 3],
      ['R05', 'protection', '2026-02-02', '2030-02-01', 5],
    ] as const)('%s: both dates', (route, kind, day, certain, years) => {
      const open = on(route, kind, day);
      expect(open).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: expect.arrayContaining(['PD-760']),
      });
      expect(open.explanation).toContain(
        `你以前的欧盟长期居留已因 2018-01-01 至 2025-02-01 的出境失效。此前持许可的时间能不能像定居许可那样计入（最多 4 年），没有定论（§ 9a Abs. 1 Satz 3，PD-760）：计入以后模拟日已满 ${years} 年；不计入的，最早 ${certain}。`,
      );
      expect(JSON.stringify(open.sources)).toContain('Nr. 9a.1.2 (p71)');
      if (day !== back)
        expect(on(route, kind, '2025-11-01')).toMatchObject({
          status: 'NOT_MET',
          date: certain,
          explanation: expect.stringContaining(`计入以后最早 ${day} 满`),
        });
      expect(on(route, kind, certain)).toMatchObject({
        status: 'MET',
        explanation: expect.not.stringContaining('PD-760'),
      });
    });

    test.each([
      ['R09', 'humanitarian', '2026-02-01', '2026-02-02', '2030-02-01'],
      ['R11', 'german-family', undefined, '2027-01-01', '2030-02-01'],
      ['R12', 'skilled', undefined, back, '2028-02-01'],
      ['R14', 'other', undefined, back, '2028-02-01'],
    ] as const)(
      '%s, from the start of a permit',
      (route, kind, eve, day, certain) => {
        expect(on(route, kind, day)).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-760'],
          explanation:
            '你在 2018-01-01 离境时持欧盟长期居留。此前持许可的时间能不能像定居许可那样计入（最多 4 年），没有定论（§ 9a Abs. 1 Satz 3，PD-760）：计入的已经满足，不计入的还没有。',
        });
        expect(on(route, kind, day, { locale: 'en' }).explanation).toMatch(
          /\(§ 9a Abs\. 1 Satz 3, PD-760\): if it does, this is met now; if not, it is not yet\.$/,
        );
        if (eve)
          expect(on(route, kind, eve)).toMatchObject({
            status: 'NOT_MET',
            explanation: expect.stringContaining('所以可能更早满足。'),
          });
        expect(on(route, kind, certain)).toMatchObject({
          status: 'MET',
          explanation: expect.not.stringContaining('PD-760'),
        });
      },
    );

    test('nothing is left where the trip was longer than the time before', () => {
      const short = on('R01', 'skilled', '2025-11-01', { since: '2015-12-01' });
      expect(short.date).toBe('2030-02-01');
      expect(short.explanation).not.toContain('PD-760');
    });

    test('after 13 months it may not have lapsed', () => {
      const trip = { departed: '2024-01-01', returned: back };
      const open = on('R02', 'skilled', back, { trip });
      expect(open.status).toBe('UNKNOWN');
      expect(open.explanation).toContain(
        '你以前的欧盟长期居留可能已因 2024-01-01 至 2025-02-01 的出境失效。',
      );
    });
  });

  test('a settlement permit that may have lapsed: certain either way', () => {
    // Whether a later return was approved is not answered. If it was, the
    // permit is still valid; if not, what it leaves is enough.
    const settlement = permit('settlement', '2016-01-01');
    const now = permit('skilled', '2025-02-01');
    const more = {
      simulationDate: '2025-02-01',
      settlement: { qualifyingSpousePermitSince: '2025-02-01' },
      routes: ['R02', 'R12'] as DeFullRequest['routes'],
    };
    const [skilled, spouse] = evaluateGermanyFull({
      ...more,
      firstEntry: settlement.from,
      permits: [settlement, now],
      trips: [lapsed],
      contributionMonths: 60,
      trainedInGermany: false,
      mobility: {
        titles: [
          document(settlement, [
            answered(lapsed, { approvedReturnBy: undefined }),
          ]),
          document(now, []),
        ],
      },
    }).columns[0].pathways.map((p) =>
      p.checks.find((c) => /^DE-C(15|38)-time$/.test(c.id))!,
    );
    expect(skilled.status).toBe('MET');
    expect(spouse.status).toBe('MET');
    expect(spouse.explanation).toMatch(
      /^以前的定居许可如果已因离境失效，此前持许可的时间扣除那次离境后计入 1460 天/,
    );
  });

  test('EU residence: named with its condition', () => {
    const long = { departed: '2018-01-01', returned: '2025-02-01' };
    const { explanation, sources } = after('eu-long-term', [long]).travel;
    expect(explanation).toContain(
      '再申请欧盟长期居留时，此前在德国持许可居住的时间最多可计 4 年，条件是许可只因在欧盟以外停留，或在其他欧盟国家取得长期居留身份而失效（§ 9b Abs. 1 Satz 1 Nr. 2）。',
    );
    expect(explanation).toContain(
      '再申请定居许可时，此前持许可的时间能不能像定居许可那样计入（最多 4 年），没有定论（§ 9a Abs. 1 Satz 3，PD-760）。',
    );
    expect(explanation).not.toContain(all);
    expect(JSON.stringify(sources)).toContain('§ 9b Abs. 1 Satz 1 Nr. 2');
  });

  describe('for EU long-term residence (§ 9b Abs. 1 Satz 1 Nr. 2)', () => {
    const on = (
      rows: Row[],
      simulationDate: string,
      trips = [lapsed],
      more: { now?: DePermitKind; locale?: DeFullRequest['locale'] } = {},
    ) =>
      assess(
        [...rows, permit(more.now ?? 'skilled', '2025-02-01')],
        trips,
        undefined,
        { simulationDate, locale: more.locale },
      );
    const settled = [permit('settlement', '2016-01-01')];

    test('up to four years, on a condition the answers do not settle', () => {
      // 1,826 days less 1,460, from 2025-02-01. The certain date stays.
      const eve = on(settled, '2026-02-01');
      expect(eve.met.R06).toBe('NOT_MET');
      expect(eve.dates.R06).toBe('2030-02-01');
      expect(eve.time('R06').explanation).toMatch(
        /^你以前的定居许可已因 2024-01-01 至 2025-02-01 的出境失效。如果只因在欧盟以外停留，或在其他欧盟国家取得长期居留身份而失效，此前在德国持许可居住的时间最多计 4 年（§ 9b Abs. 1 Satz 1 Nr. 2）：计入以后最早 2026-02-02 满 5 年；不计入的，最早 2030-02-01。条件：/,
      );
      const day = on(settled, '2026-02-02', [lapsed], { locale: 'en' });
      expect(day.met.R06).toBe('UNKNOWN');
      const { explanation, sources, pendingDetails } = day.time('R06');
      expect(explanation).toMatch(
        /^Your earlier settlement permit lapsed on the trip 2024-01-01 to 2025-02-01\. If that was only because you were outside the EU .* count \(§ 9b Abs\. 1 Satz 1 Nr\. 2\): if it counts, you have the 5 years on the simulation date; if not, from 2030-02-01\./,
      );
      expect(pendingDetails).toContain('PD-353');
      const cited = {
        srcId: 'SRC-108',
        locator: 'Nr. 9b.1.2.1–9b.1.2.2 (p74)',
      };
      expect(sources).toContainEqual(cited);
      const sure = on(settled, '2030-02-01');
      expect(sure.met.R06).toBe('MET');
      expect(sure.time('R06').sources).not.toContainEqual(cited);
    });

    /** The date if it counts. */
    const counted = (rows: Row[], trips = [lapsed], now?: DePermitKind) =>
      on(rows, '2025-11-01', trips, { now })
        .time('R06')
        .explanation.match(/计入以后最早 (\S+) 满/)?.[1];

    test('residence in Germany on permits in all stretches, the trip not taken off', () => {
      // 731 days in two years; the 395 abroad come off under § 9 only.
      const two = [permit('settlement', '2022-01-01')];
      expect(counted(two)).toBe('2028-02-01');
      expect(on(two, '2025-11-01').dates.R01).toBe('2029-03-03');
      // 89 days abroad before that were not in Germany.
      const spring = { departed: '2023-01-01', returned: '2023-04-01' };
      expect(counted(two, [spring, lapsed])).toBe('2028-05-01');
      // Study at half, although a gap followed it (366 days as 183); the
      // asylum procedure not at all.
      const before = (kind: DePermitKind) => [
        permit(kind, '2020-01-01', '2020-12-31'),
        ...two,
      ];
      expect(counted(before('study'))).toBe('2027-08-02');
      expect(counted(before('asylum'), [lapsed], 'protection')).toBe(
        '2028-02-01',
      );
    });

    test('after EU long-term residence too, which may not have lapsed', () => {
      // Lapsed in any case after six years outside Germany: 732 days.
      const long = { departed: '2018-01-01', returned: '2025-02-01' };
      const eu = [permit('eu-long-term', '2016-01-01')];
      expect(counted(eu, [long])).toBe('2028-01-31');
      expect(on(eu, '2025-11-01', [long]).time('R06').explanation).toMatch(
        /^你以前的欧盟长期居留已因 2018-01-01 至 2025-02-01 的出境失效。/,
      );
      // After 13 months it may still be valid, and the two years on it go on.
      // If it is not, the older stretch makes them four.
      const short = [
        permit('skilled', '2012-01-01', '2016-12-31'),
        permit('eu-long-term', '2022-01-01'),
      ];
      const open = on(short, '2026-02-02');
      expect(open.met.R06).toBe('UNKNOWN');
      expect(open.time('R06').explanation).toMatch(
        /^你以前的欧盟长期居留可能已因 2024-01-01 至 2025-02-01 的出境失效。/,
      );
      expect(open.time('R06').explanation).toContain('计入以后模拟日已满 5 年');
    });

    test('not after another loss since', () => {
      const again = { departed: '2025-06-01', returned: '2026-01-01' };
      const rows = [
        ...settled,
        permit('skilled', '2025-02-01'),
        permit('skilled', '2026-01-01'),
      ];
      const late = assess(rows, [lapsed, again], undefined, {
        simulationDate: '2026-06-01',
      });
      expect(late.dates.R06).toBe('2031-01-01');
      expect(late.time('R06').explanation).not.toContain('计入以后');
    });
  });
});

describe('the stay for the asylum procedure is no residence title (PD-759)', () => {
  const asylum = permit('asylum', '2024-01-01');
  const on = (
    trips: TitleTrip[],
    locale?: DeFullRequest['locale'],
    facts: Partial<TitleReview> = {},
    more: Partial<DeFullRequest> = {},
  ) => {
    const { pathways } = evaluateGermanyFull({
      simulationDate: '2026-12-30',
      firstEntry: asylum.from,
      permits: [asylum],
      trips: [],
      mobility: { titles: [document(asylum, trips, facts)] },
      routes: ['R00', 'R01'],
      locale,
      ...more,
    }).columns[0];
    const find = (id: string) =>
      pathways.flatMap((p) => p.checks).find((c) => c.id === id)!;
    return [find('DE-C63-asylum'), find('DE-C63-current')];
  };

  test.each([
    ['ten days', '2025-03-11'],
    ['eight months', '2025-11-01'],
    ['still away', undefined],
  ])('a trip of any length leaves it open: %s', (_, returned) => {
    const trip = answered({ departed: '2025-03-01', returned });
    for (const check of on([trip])) {
      expect(check).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-353', 'PD-759'],
      });
      expect(check.explanation.match(/不是居留许可/g)).toHaveLength(1);
      expect(check.explanation).toMatch(
        /^不能确定 2025-03-01 开始的离境有没有使你在庇护程序中的居留终止（PD-759）。/,
      );
      // A withdrawal takes effect with the decision on it (§ 67 Abs. 1 Nr. 4).
      expect(check.explanation).toContain(
        '到联邦移民与难民局（BAMF）的决定送达时才终止，不是撤回的那一刻',
      );
      const cited = JSON.stringify(check.sources);
      expect(cited).toContain('AsylG § 67');
      expect(cited).not.toMatch(/§§? 51/);
    }
    for (const { explanation } of on([trip], 'en')) {
      expect(explanation).toMatch(
        /^Whether the trip that began on 2025-03-01 ended your stay for the asylum procedure is not certain/,
      );
      expect(explanation).toContain(
        'when the decision of the Federal Office for Migration and Refugees (BAMF) is served on you, not when you withdraw it',
      );
    }
  });

  test('without a trip, or before one, the procedure alone counts', () => {
    const planned = answered({ departed: '2027-01-10' });
    for (const trips of [[], [planned]])
      for (const { status } of on(trips)) expect(status).toBe('MET');
    const [own] = on([]);
    expect(own.explanation).toBe(
      '庇护程序中的居留（Aufenthaltsgestattung）不是居留许可，不适用 § 51；按有没有其他终止事由、期间有没有离境判断。',
    );
  });

  describe('the certificate running out does not end it (AsylG §§ 55, 63, 67)', () => {
    const validTo = '2026-12-01';
    const renew =
      '证明的有效期到 2026-12-01 为止。证明到期不等于居留结束（AsylG §§ 55、67），请到发证明的机关（BAMF 或外国人管理局）换发。';

    test('it goes on, with a reminder to renew the certificate', () => {
      for (const check of on([], 'zh-CN', { validTo })) {
        expect(check.status).toBe('MET');
        expect(check.explanation.endsWith(renew)).toBe(true);
        expect(JSON.stringify(check.sources)).toContain('p17: AsylG § 63');
      }
      for (const check of on([], 'en', { validTo })) {
        expect(check.status).toBe('MET');
        expect(check.explanation).toMatch(
          / Your certificate was valid until 2026-12-01\. Its running out does not end the stay/,
        );
      }
      // The same where the permit records have the date, or no such permit.
      for (const more of [
        { permits: [{ ...asylum, to: validTo }] },
        { permits: [] },
        { permits: undefined, trips: undefined },
      ])
        expect(on([], 'zh-CN', { validTo }, more)[0]).toMatchObject({
          status: 'MET',
          explanation: expect.stringContaining(renew),
        });
      // The document has the newer date.
      const older = { permits: [{ ...asylum, to: '2025-06-01' }] };
      const [valid] = on([], 'zh-CN', { validTo: '2027-02-01' }, older);
      expect(valid.status).toBe('MET');
      expect(valid.explanation).not.toContain('证明');
    });

    test('a trip leaves it open all the same; another event ends it', () => {
      const trip = answered({ departed: '2025-03-01', returned: '2025-03-11' });
      const [away] = on([trip], 'zh-CN', { validTo });
      expect(away.status).toBe('UNKNOWN');
      expect(away.explanation).toMatch(/^不能确定 2025-03-01 开始的离境/);
      expect(away.explanation).toContain(renew);
      const [ended] = on([], 'zh-CN', { validTo, noOtherLossEvent: false });
      expect(ended.status).toBe('NOT_MET');
      expect(ended.explanation).not.toContain(renew);
    });

    test('nor does it cut the procedure short before protection', () => {
      const rows = [
        permit('asylum', '2023-01-01', '2024-06-30'),
        permit('protection', '2024-07-01'),
      ];
      // The last certificate ran out three months before the grant.
      const documents = [
        document(rows[0], [], { validTo: '2024-03-31' }),
        document(rows[1], []),
      ];
      const plain = assess(rows, []);
      expect(plain.dates).toMatchObject({
        R06: '2028-01-01',
        R07: '2028-01-01',
      });
      expect(assess(rows, [], documents).dates).toEqual(plain.dates);
      // The grant has ended the stay for the procedure.
      const [own] = on(
        [],
        'zh-CN',
        {},
        {
          permits: rows,
          mobility: { titles: documents },
        },
      );
      expect(own.status).toBe('NOT_MET');
      expect(own.explanation).not.toContain('证明');
    });
  });

  test('once protection is granted, the review changes no date', () => {
    const rows = [
      permit('asylum', '2023-01-01', '2024-06-30'),
      permit('protection', '2024-07-01'),
    ];
    for (const returned of ['2023-05-10', '2023-12-20']) {
      const trip = { departed: '2023-05-01', returned };
      const plain = assess(rows, [trip]);
      const reviewed = assess(
        rows,
        [trip],
        [document(rows[0], [answered(trip)]), document(rows[1], [])],
      );
      expect(reviewed.held).toBe('MET');
      expect(reviewed.dates).toEqual(plain.dates);
    }
  });
});

describe('a gap between the asylum procedure and the permit (PD-126)', () => {
  // The decision on 2024-06-10, the permit on 2024-08-01: 51 days.
  const claim = permit('asylum', '2022-01-01', '2024-06-10');
  const granted = permit('protection', '2024-08-01');
  const checks = {
    R05: 'DE-C25-time',
    'R05-fast': 'DE-C26-time',
    R06: 'DE-C28',
    R07: 'DE-C55',
    R09: 'DE-C32-time',
  };
  const on = (
    route: keyof typeof checks,
    permits: Row[] = [claim, granted],
    { simulationDate = '2026-01-01', ...more }: Partial<DeFullRequest> = {},
  ) => {
    const [p] = evaluateGermanyFull({
      simulationDate,
      firstEntry: permits[0].from,
      permits,
      trips: [],
      contributionMonths: 60,
      mobility: {},
      routes: [route],
      ...more,
    }).columns[0].pathways;
    return {
      ...p.checks.find(({ id }) => id === checks[route])!,
      date: p.earliestDate ?? p.timeEarliestDate,
      assumptions: p.assumptions.join(''),
    };
  };
  const broken = '2029-08-01';

  test('EU residence and naturalisation count it (§ 9b Abs. 1 Nr. 5, § 25 Abs. 1 Satz 3)', () => {
    for (const route of ['R06', 'R07'] as const) {
      expect(on(route)).toMatchObject({
        date: '2027-01-01',
        assumptions: expect.stringContaining(
          '庇护程序结束到许可签发之间隔了 51 天。',
        ),
      });
      expect(
        on(route, undefined, { simulationDate: '2027-01-01' }).status,
      ).toBe('MET');
      // As without an end, or with the day before the grant.
      for (const to of [undefined, '2024-07-31'])
        expect(on(route, [{ ...claim, to }, granted])).toMatchObject({
          date: '2027-01-01',
          assumptions: expect.not.stringContaining('隔了'),
        });
    }
  });

  test('a refugee’s settlement permit counts the procedure; the gap is open', () => {
    const open = on('R05', undefined, { simulationDate: '2027-01-01' });
    expect(open).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: expect.arrayContaining(['PD-126']),
    });
    expect(open.explanation).toMatch(
      /^庇护程序的时间计入，没有因为等许可签发而中断。结束到签发之间的 51 天计不计入，联邦条文没有写，柏林外国人管理局计入（PD-126）：计入以后模拟日已满 5 年；不计入的，最早 2027-02-21。/,
    );
    const cited = JSON.stringify(open.sources);
    expect(cited).toContain('Nr. 25.1.7, 25.2.3 (p134)');
    expect(cited).toContain('SRC-428');
    expect(on('R05')).toMatchObject({
      status: 'NOT_MET',
      date: '2027-02-21',
      assumptions: expect.stringContaining('难民定居计不计入没有写明'),
    });
    expect(on('R05', undefined, { simulationDate: '2027-02-21' }).status).toBe(
      'MET',
    );
    expect(
      on('R05-fast', undefined, { simulationDate: '2025-02-20' }),
    ).toMatchObject({ status: 'UNKNOWN' });
    // Up to the day before the grant: nothing to say.
    const whole = on('R05', [{ ...claim, to: '2024-07-31' }, granted]);
    expect(whole.date).toBe('2027-01-01');
    expect(JSON.stringify(whole.sources)).not.toContain('SRC-428');
  });

  describe('without the date of the decision, how long the wait was is open', () => {
    const blank = { ...claim, to: undefined };
    const late = permit('protection', '2025-06-12');
    const trip = (departed: string, returned: string, found = false) => ({
      trips: [{ departed, returned, foundWithoutRightElsewhere: found }],
    });

    test('a refugee’s settlement permit: both dates, and how to settle it', () => {
      const at = (simulationDate: string, more: Partial<DeFullRequest> = {}) =>
        on('R05', [blank, late], { simulationDate, ...more });
      expect(at('2026-12-31')).toMatchObject({
        status: 'NOT_MET',
        date: '2030-06-12',
        explanation: expect.stringContaining('最早 2027-01-01 满 5 年'),
      });
      const open = at('2027-01-01');
      expect(open).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: expect.arrayContaining(['PD-126']),
      });
      expect(open.explanation).toMatch(
        /^你没有填认定决定的日期，看不出 2025-06-12 签发许可以前有多久是在等签发。等待的时间计不计入，联邦条文没有写，柏林外国人管理局计入（PD-126）。庇护程序和等待都计入的，模拟日已满 5 年；只从签发日算的，最早 2030-06-12。填上认定决定的日期可以判断等了多久。条件：/,
      );
      expect(at('2027-01-01', { locale: 'en' }).explanation).toMatch(
        /^You left the date of the decision on protection blank, .* you have the 5 years on the simulation date; counting only the time since the grant, from 2030-06-12\. Enter the date of the decision to settle how long it was\./,
      );
      expect(at('2030-06-12').status).toBe('MET');
      // With a renewal that is still pending as well.
      const renewed = { ...late, to: '2026-11-30', renewing: true };
      expect(
        on('R05', [blank, renewed], { simulationDate: '2027-01-01' })
          .explanation,
      ).toContain(
        '庇护程序和等待都计入、其他待确认的几点也成立时，模拟日已满 5 年',
      );
      // The same with a date that was extended, which is not the decision's.
      const extended = { ...claim, renewing: true };
      expect(
        on('R05', [extended, late], { simulationDate: '2027-01-01' }).status,
      ).toBe('UNKNOWN');
      // Another permit from before the decision changes nothing.
      const early = permit('skilled', '2023-01-01', '2025-06-11');
      expect(on('R05', [blank, early, late]).date).toBe('2030-06-12');
    });

    test('nothing depends on it for EU residence and naturalisation', () => {
      for (const route of ['R06', 'R07'] as const)
        expect(
          on(route, [blank, late], { simulationDate: '2027-01-01' }).status,
        ).toBe('MET');
    });

    describe('§ 26 Abs. 4: the same', () => {
      const on09 = (
        simulationDate: string,
        rows: Row[] = [blank, permit('subsidiary', '2025-06-12')],
        more: Partial<DeFullRequest> = {},
      ) => on('R09', rows, { simulationDate, ...more });
      const both = (all: string, since: string) =>
        `庇护程序到签发才结束的，${all} 满 5 年；只从签发日算的，${since} 才满。填上决定的日期可以判断。`;

      test.each([
        ['2026-12-31', 'NOT_MET'],
        ['2027-01-01', 'UNKNOWN'],
        ['2030-06-11', 'UNKNOWN'],
        ['2030-06-12', 'MET'],
      ] as const)('on %s: %s', (day, status) => {
        const { explanation, pendingDetails, ...check } = on09(day);
        expect(check.status).toBe(status);
        expect(explanation.includes(both('2027-01-01', '2030-06-12'))).toBe(
          status !== 'MET',
        );
        // Three years and more of the procedure, if it lasted that long.
        expect(explanation.includes('柏林')).toBe(status !== 'UNKNOWN');
        if (status === 'UNKNOWN') {
          expect(pendingDetails).toEqual(['PD-126']);
          expect(explanation).toMatch(
            /^你没有填庇护程序决定的日期，看不出 2025-06-12 签发许可以前有多久是在等签发，而等待的时间不计入（PD-126）。/,
          );
        }
      });

      test('in English', () => {
        expect(
          on09('2027-01-01', undefined, { locale: 'en' }).explanation,
        ).toMatch(
          /^You left the date of the decision on the asylum claim blank, .* and waiting does not count \(PD-126\)\. If the procedure lasted until the grant, the 5 years are complete on 2027-01-01; counting only the time since the grant, on 2030-06-12\. Enter the date of the decision to settle this\./,
        );
      });

      test('with a certificate that was extended', () => {
        const rows = [
          { ...claim, renewing: true },
          permit('subsidiary', '2025-06-12'),
        ];
        expect(on09('2026-12-31', rows).status).toBe('NOT_MET');
        expect(on09('2027-01-01', rows).status).toBe('UNKNOWN');
        expect(on09('2030-06-12', rows).status).toBe('MET');
      });

      test('no dates where a long trip leaves them open too', () => {
        const long = trip('2025-07-01', '2026-02-01');
        const { status, explanation } = on09('2027-06-01', undefined, long);
        expect(status).toBe('UNKNOWN');
        expect(explanation).not.toContain('你没有填');
      });

      test('with what a settlement permit left', () => {
        // 369 days of it: 732 held less 363 abroad.
        const rows = [
          permit('settlement', '2019-01-01'),
          blank,
          permit('subsidiary', '2024-08-01'),
        ];
        const away = trip('2021-01-01', '2021-12-31');
        const open = on09('2025-12-28', rows, away);
        expect(open.status).toBe('UNKNOWN');
        expect(open.explanation).toContain(both('2025-12-28', '2028-07-29'));
        expect(on09('2025-12-27', rows, away).status).toBe('NOT_MET');
        expect(on09('2028-07-29', rows, away).status).toBe('MET');
      });

      test('with what EU long-term residence may have left (PD-760)', () => {
        // 1,460 days, if at all: complete on 2026-03-02 or 2026-12-02.
        const rows = [
          permit('skilled', '2005-01-01', '2015-12-31'),
          permit('eu-long-term', '2016-01-01'),
          permit('asylum', '2025-03-01'),
          permit('subsidiary', '2025-12-01'),
        ];
        const away = trip('2018-01-01', '2025-02-01');
        expect(on09('2026-03-01', rows, away).status).toBe('NOT_MET');
        for (const day of ['2026-03-02', '2026-12-01', '2026-12-02']) {
          const { status, explanation } = on09(day, rows, away);
          expect(status).toBe('UNKNOWN');
          expect(explanation).toContain(both('2030-03-01', '2030-12-01'));
          expect(explanation).toContain('PD-760');
        }
      });
    });

    test('nor whether a trip was made while waiting', () => {
      // Over six months: a pause during the procedure, a break while waiting.
      const long = trip('2024-07-01', '2025-01-02');
      const rows = [blank, late];
      const day = { ...long, simulationDate: '2027-08-01' };
      expect(on('R06', rows, long).date).toBe('2030-06-12');
      const open = on('R06', rows, day);
      expect(open.status).toBe('UNKNOWN');
      expect(open.explanation).toMatch(
        /^你没有填认定决定的日期，看不出 2024-07-01 至 2025-01-02 的离境是在庇护程序中，还是在获认定以后等签发的时候；等签发时离境超过 6 个月会中断（PD-126）。在程序中的，模拟日已满 5 年；在等签发时的，最早 2030-06-12。填上认定决定的日期可以判断。/,
      );
      // It is a break either way for naturalisation.
      expect(on('R07', rows, long).date).toBe('2030-01-02');
      // Found without a right of residence, perhaps before the decision.
      const found = {
        ...trip('2026-07-15', '2026-07-20', true),
        simulationDate: '2027-01-01',
      };
      const then = [blank, permit('protection', '2026-10-01')];
      expect(on('R06', then, found)).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(
          '没有填认定决定的日期，看不出离境时是不是已经获得保护，填上可以判断',
        ),
      });
      const decided = [{ ...claim, to: '2026-08-01' }, then[1]];
      expect(on('R06', decided, found).status).toBe('MET');
      // Asylum under Art. 16a GG alone is no international protection.
      const art16a = { ...then[1], internationalProtection: false };
      expect(on('R06', [blank, art16a], found).status).toBe('MET');
      // Neither a long trip before the claim nor a short one matters.
      const more = {
        ...day,
        trips: [
          ...long.trips,
          ...trip('2019-01-01', '2019-08-01').trips,
          ...trip('2025-02-01', '2025-02-10').trips,
        ],
      };
      const student = permit('study', '2018-01-01', '2021-12-31');
      expect(on('R06', [student, ...rows], more).explanation).toContain(
        '看不出 2024-07-01 至 2025-01-02 的离境是在庇护程序中，',
      );
    });

    test('only for trips in that time', () => {
      // Before the claim on a student permit, two years at half.
      const study = permit('study', '2020-07-01', '2022-06-30');
      const rows = [study, { ...blank, from: '2022-07-01' }, late];
      const before = {
        ...trip('2021-11-01', '2021-11-10', true),
        simulationDate: '2026-07-01',
      };
      expect(on('R06', rows, before).status).toBe('MET');
      // After the grant the reason is another one.
      const after = {
        ...trip('2025-07-01', '2025-07-10', true),
        simulationDate: '2027-01-01',
      };
      const why = (...rows: Row[]) => on('R06', rows, after).explanation;
      const stated = { ...late, internationalProtection: true };
      expect(why(blank, stated)).toContain('（在 2026-06-12 前开始）');
      expect(why(blank, late)).toContain(
        '（未说明庇护或难民许可是否基于国际保护）',
      );
    });

    test('at most six months of a trip count for the refugee’s permit', () => {
      // 2025-01-02 to 2025-01-31 do not.
      expect(
        on('R05', [blank, late], trip('2024-07-01', '2025-02-01')).explanation,
      ).toContain('庇护程序和等待都计入的，最早 2027-01-31 满 5 年');
    });
  });

  test('however long, for the claim that led to it', () => {
    // § 25 Abs. 1 Satz 3 has no limit: a year and two days, or two years.
    for (const from of ['2025-06-12', '2026-06-12'])
      for (const route of ['R06', 'R07'] as const)
        expect(
          on(route, [claim, permit('protection', from)], {
            simulationDate: '2026-07-01',
          }).date,
        ).toBe('2027-01-01');
    // An earlier claim that failed is not joined to the one that did not.
    const failed = permit('asylum', '2020-01-01', '2021-10-01');
    expect(on('R06', [failed, claim, granted]).date).toBe('2027-01-01');
    // Nor is one before a permit on other grounds.
    expect(on('R06', [claim, permit('other', '2024-08-01')]).date).toBe(broken);
  });

  describe('§ 26 Abs. 4 with something else in between: open (AVwV 26.4.8)', () => {
    // 892 days of the procedure, then five years less those from 2024-08-01.
    const since = permit('humanitarian', '2024-08-01');
    const work = permit('skilled', '2024-06-20', '2024-07-31');
    const said =
      '2022-01-01 开始的庇护程序和 2024-08-01 起的人道许可之间另有别的许可（技术工人许可，2024-06-20 起）。按行政规则 Nr. 26.4.8，庇护程序的时间不论有没有中断都计入；各地做法可能不同，以外国人管理局为准（PD-126）。';
    const at = (
      simulationDate: string,
      rows: Row[] = [claim, work, since],
      more: Partial<DeFullRequest> = {},
    ) => on('R09', rows, { simulationDate, ...more });

    test('another permit: only as far as the procedure decides it', () => {
      expect(at('2027-02-20')).toMatchObject({
        status: 'NOT_MET',
        explanation: `${said}计入以后也还不满 5 年。`,
      });
      const open = at('2027-02-21');
      expect(open).toMatchObject({
        status: 'UNKNOWN',
        explanation: `${said}请提供连续许可、先前庇护程序和出境记录，或主管机关核定折算后的起算日。`,
        pendingDetails: ['PD-126'],
      });
      expect(JSON.stringify(open.sources)).toContain('Nr. 26.4.8 (p151)');
      const met = at('2029-08-01');
      expect(met.status).toBe('MET');
      expect(met.explanation).not.toContain('26.4.8');
      expect(at('2027-02-21', undefined, { locale: 'en' }).explanation).toMatch(
        /^Between the asylum procedure that began on 2022-01-01 and the humanitarian permits held since 2024-08-01 there was another permit \(a skilled worker permit from 2024-06-20\)\. Under the administrative guidelines \(Nr\. 26\.4\.8\) .* the immigration authority decides \(PD-126\)\./,
      );
    });

    test('a break between the permits is the same', () => {
      const rows = [
        claim,
        permit('subsidiary', '2024-06-11', '2024-07-10'),
        since,
      ];
      expect(at('2027-02-20', rows).status).toBe('NOT_MET');
      const open = at('2027-02-21', rows);
      expect(open.status).toBe('UNKNOWN');
      expect(open.explanation).toMatch(
        /^2022-01-01 开始的庇护程序和 2024-08-01 起的人道许可之间许可断过。/,
      );
    });

    test('the last procedure, not one that failed before it', () => {
      const failed = permit('asylum', '2018-01-01', '2019-12-31');
      const rows = [failed, claim, work, since];
      expect(at('2027-02-20', rows).status).toBe('NOT_MET');
      expect(at('2027-02-21', rows)).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(said),
      });
    });

    test('an earlier undated procedure may be the same across other permits', () => {
      const first = permit('asylum', '2019-01-01');
      const latest = permit('asylum', '2022-01-01', '2022-12-31');
      const skilled = permit('skilled', '2021-01-01', '2021-12-31');
      const later = [
        permit('skilled', '2023-01-01', '2023-12-31'),
        permit('humanitarian', '2024-01-01'),
      ];
      const rows = [first, skilled, latest, ...later];
      const today = '2026-12-30';
      expect(at(today, rows)).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-126'],
        explanation: expect.stringContaining(
          '是同一次的，2025-01-01 满 5 年；前一次没有获准的，2028-01-01 才满。请补填前一次的决定日期',
        ),
      });
      expect(at(today, rows, { locale: 'en' }).explanation).toContain(
        'if they are the same, the 5 years are complete on 2025-01-01; if the first was not granted, on 2028-01-01. Enter the date of the first decision',
      );
      const merged = [{ ...first, to: latest.to }, skilled, ...later];
      expect(at(today, merged).status).toBe('UNKNOWN');
      const dated = [{ ...first, to: '2020-12-31' }, ...rows.slice(1)];
      expect(at(today, dated).status).toBe('NOT_MET');
      expect(at('2024-12-31', rows).status).toBe('NOT_MET');
      expect(at('2028-01-01', rows).explanation).not.toContain('是同一次的');
      // Nothing before the first entry: 1,279 days instead of 730.
      const entered = { firstEntry: '2020-07-01' };
      const longer = [
        ...rows.slice(0, 2),
        { ...latest, to: '2023-12-31' },
        permit('skilled', '2024-01-01', '2024-07-31'),
        permit('humanitarian', '2024-08-01'),
      ];
      expect(at('2026-01-29', longer, entered).status).toBe('NOT_MET');
      expect(at('2026-01-30', longer, entered)).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(
          '是同一次的，2026-01-30 满 5 年；前一次没有获准的，2027-08-02 才满。',
        ),
      });
      // All of it before the first entry: nothing to add or to take away.
      const before = [
        permit('asylum', '2020-01-01', '2020-12-31'),
        permit('skilled', '2022-01-01', '2022-12-31'),
        permit('humanitarian', '2023-01-01'),
      ];
      const late = { firstEntry: '2022-01-01' };
      expect(at('2027-12-31', before, late).status).toBe('NOT_MET');
      expect(at('2028-01-01', before, late).status).toBe('MET');
      // Over six months away: the permit itself is open, so no dates.
      const away = at(today, rows, {
        trips: [{ departed: '2024-04-01', returned: '2024-11-10' }],
      });
      expect(away.status).toBe('UNKNOWN');
      expect(away.explanation).not.toContain('是同一次的');
    });

    test('the procedure counts up to the decision', () => {
      // 892 days all the same if the other permit was issued before it.
      const early = [
        claim,
        permit('skilled', '2023-06-01', '2024-07-31'),
        since,
      ];
      expect(at('2027-02-20', early).status).toBe('NOT_MET');
      expect(at('2027-02-21', early).status).toBe('UNKNOWN');
      // Without its date perhaps up to the day before the permit: 943 days.
      const rows = [{ ...claim, to: undefined }, work, since];
      expect(at('2026-12-31', rows).status).toBe('NOT_MET');
      expect(at('2027-01-01', rows).status).toBe('UNKNOWN');
    });

    test('nothing without such a permit, or with a confirmed start', () => {
      expect(
        at('2027-02-21', [claim, { ...work, to: undefined }]),
      ).toMatchObject({
        status: 'NOT_MET',
        explanation: '所填情况未达到此条件。',
      });
      const confirmed = {
        settlement: { humanitarianCreditedSince: '2024-08-01' },
      };
      expect(at('2027-02-21', undefined, confirmed)).toMatchObject({
        status: 'NOT_MET',
        explanation: '所填情况未达到此条件。',
      });
    });

    test('on top of what a settlement permit left', () => {
      // 732 days less 363 abroad, and the 892: 565 are left to wait for.
      const rows = [permit('settlement', '2019-01-01'), claim, work, since];
      const trips = [{ departed: '2021-01-01', returned: '2021-12-31' }];
      expect(at('2026-02-16', rows, { trips }).status).toBe('NOT_MET');
      expect(at('2026-02-17', rows, { trips }).status).toBe('UNKNOWN');
    });
  });

  describe('the procedure entered certificate by certificate', () => {
    const asylum = (from: string, to?: string) => permit('asylum', from, to);
    const four = permit('subsidiary', '2024-08-01');

    test.each([
      [
        'one after the other',
        [
          asylum('2022-01-01', '2022-06-30'),
          asylum('2022-07-01', '2022-12-31'),
          asylum('2023-01-01', '2024-06-10'),
        ],
      ],
      [
        'overlapping',
        [
          asylum('2022-01-01', '2022-08-31'),
          asylum('2022-07-01', '2023-02-28'),
          asylum('2023-01-15', '2024-06-10'),
        ],
      ],
      [
        'one certificate and the whole',
        [
          asylum('2022-01-01', '2024-06-10'),
          asylum('2023-06-01', '2023-11-30'),
        ],
      ],
      [
        'renewed, with another permit meanwhile',
        [
          { ...asylum('2022-01-01', '2022-06-30'), renewing: true },
          asylum('2022-09-01', '2022-12-31'),
          permit('skilled', '2022-10-01', '2022-12-31'),
          asylum('2023-01-01', '2024-06-10'),
        ],
      ],
    ])('%s: as in one row', (_, claims) => {
      for (const route of ['R05', 'R06', 'R07'] as const)
        expect(on(route, [...claims, granted])).toEqual(on(route));
      const work = permit('skilled', '2024-06-20', '2024-07-31');
      for (const simulationDate of ['2027-02-20', '2027-02-21'])
        for (const rest of [[four], [work, four]])
          expect(on('R09', [...claims, ...rest], { simulationDate })).toEqual(
            on('R09', [claim, ...rest], { simulationDate }),
          );
      expect(
        on('R09', [...claims, four], { simulationDate: '2027-02-21' }).status,
      ).toBe('MET');
      // Not joined for a long trip: from the start of all of it.
      const trips = [
        {
          departed: '2024-07-01',
          returned: '2025-01-02',
          foundWithoutRightElsewhere: false,
        },
      ];
      const late = permit('protection', '2025-06-12');
      expect(on('R06', [...claims, late], { trips }).explanation).toMatch(
        /^2022-01-01 开始的庇护程序没有接上/,
      );
    });

    test('after a gap it is another one, and only that counts', () => {
      // 526 days from 2023-01-02 to the decision.
      const claims = [
        asylum('2022-01-01', '2022-12-31'),
        asylum('2023-01-02', '2024-06-10'),
      ];
      expect(on('R05', [...claims, granted]).date).toBe('2028-02-22');
      for (const route of ['R06', 'R07'] as const)
        expect(on(route, [...claims, granted]).date).toBe('2028-01-02');
      const at = (simulationDate: string) =>
        on('R09', [...claims, four], { simulationDate }).status;
      expect(at('2028-02-21')).toBe('NOT_MET');
      expect(at('2028-02-22')).toBe('MET');
    });

    test('without the decision, all but the last row counts for certain', () => {
      const claims = [asylum('2022-01-01', '2022-12-31'), asylum('2023-01-01')];
      const known = '只计 2023-01-01 以前的程序和签发以后的';
      const refugee = [...claims, permit('protection', '2025-06-12')];
      const open = { simulationDate: '2027-01-01' };
      expect(on('R05', refugee).date).toBe('2029-06-12');
      expect(on('R05', refugee, open)).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(`；${known}，最早 2029-06-12。`),
      });
      expect(on('R05', refugee, { ...open, locale: 'en' }).explanation).toMatch(
        /; counting only the procedure before 2023-01-01 and the time since the grant, from 2029-06-12\./,
      );
      const rows = [...claims, permit('subsidiary', '2025-06-12')];
      const at = (simulationDate: string) =>
        on('R09', rows, { simulationDate });
      expect(at('2026-12-31').status).toBe('NOT_MET');
      expect(at('2029-06-11')).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(
          `2027-01-01 满 5 年；${known}，2029-06-12 才满。`,
        ),
      });
      expect(at('2029-06-12').status).toBe('MET');
      // Nor was protection granted by then (§ 9b Abs. 1 Satz 5).
      const trips = [
        {
          departed: '2022-03-01',
          returned: '2022-03-10',
          foundWithoutRightElsewhere: true,
        },
      ];
      expect(on('R06', refugee, { ...open, trips }).status).toBe('MET');
    });
  });

  describe('only the procedure that was granted counts (AsylG § 55 Abs. 3)', () => {
    const first = permit('asylum', '2020-01-01', '2021-12-31');
    const blank = { ...first, to: undefined };
    const then = (kind: DePermitKind = 'skilled') => [
      permit(kind, '2022-01-01', '2022-12-31'),
      permit('asylum', '2023-01-01', '2024-07-31'),
      granted,
    ];
    const both = ['R06', 'R07'] as const;
    const at = (
      route: 'R06' | 'R07',
      rows: Row[],
      simulationDate = '2025-11-01',
      more: Partial<DeFullRequest> = {},
    ) => on(route, rows, { simulationDate, ...more });
    const law = {
      R06: '§ 9b Abs. 1 Satz 1 Nr. 5 AufenthG',
      R07: 'AsylG § 55 Abs. 3',
    };

    test.each(both)('%s: not one before another permit', (route) => {
      const { status, date, explanation, sources } = at(route, [
        first,
        ...then(),
      ]);
      expect([status, date]).toEqual(['NOT_MET', '2027-01-01']);
      expect(explanation).toContain(
        `2020-01-01 至 2021-12-31 的庇护程序没有计入：后面没有填因它签发的庇护、难民或辅助保护许可，按没有获准处理，只计获准的那一次（${law[route]}，PD-126）。和 2023-01-01 开始的是同一次的，请填成一行；获准过的，请补填那张许可。`,
      );
      expect(
        at(route, [first, ...then()], undefined, { locale: 'en' }).explanation,
      ).toMatch(
        /The asylum procedure from 2020-01-01 to 2021-12-31 does not count: .* If it is the same as the one that began on 2023-01-01, enter them in one row; if it was granted, add that permit\./,
      );
      const cited = 'Nr. 20b.1.1.11.2 (p205)';
      expect(JSON.stringify(sources).includes(cited)).toBe(route === 'R07');
      const met = at(route, [first, ...then()], '2027-01-01');
      expect(met.status).toBe('MET');
      expect(JSON.stringify(met)).not.toContain('没有计入');
      expect(JSON.stringify(met)).not.toContain(cited);
      // The same without a later one, and by certificates.
      const alone = at(route, [
        permit('asylum', '2020-01-01', '2020-06-30'),
        permit('asylum', '2020-07-01', '2021-12-31'),
        permit('skilled', '2022-01-01'),
      ]);
      expect(alone.date).toBe('2027-01-01');
      expect(alone.explanation).toContain('2020-01-01 至 2021-12-31 的');
      expect(alone.explanation).not.toContain('同一次');
    });

    test.each(both)('%s: with the permit granted on it, it does', (route) => {
      const rows = [
        first,
        permit('subsidiary', '2022-01-01', '2022-12-31'),
        ...then().slice(1),
      ];
      expect(at(route, rows, '2025-01-01').status).toBe('MET');
      expect(at(route, rows, '2024-12-31').status).not.toBe('MET');
    });

    test.each(both)('%s: open without the date of its decision', (route) => {
      for (const row of [blank, { ...first, renewing: true }]) {
        const open = at(route, [row, ...then()]);
        expect(open).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: expect.arrayContaining(['PD-126']),
        });
        expect(open.explanation).toContain(
          `你没有填 2020-01-01 开始的庇护程序的决定日期，看不出它是没有获准，还是和 2023-01-01 开始的是同一次。只计获准的那一次（${law[route]}，PD-126）：是同一次的，模拟日已满 5 年；前一次没有获准的，最早 2027-01-01。请补填前一次的决定日期；是同一次的，请填成一行；获准过的，请补填那张许可。`,
        );
        expect(open.explanation).not.toContain('没有计入');
      }
      expect(at(route, [blank, ...then()], '2027-01-01').status).toBe('MET');
      expect(
        at(route, [blank, ...then()], undefined, { locale: 'en' }).explanation,
      ).toMatch(
        /if they are the same, you have the 5 years on the simulation date; if the first was not granted, from 2027-01-01\./,
      );
      // From the first entry at the earliest.
      const late = { firstEntry: '2020-12-01' };
      const day = (d: string) => at(route, [blank, ...then()], d, late).status;
      expect(day('2025-11-30')).toBe('NOT_MET');
      expect(day('2025-12-01')).toBe('UNKNOWN');
    });

    test('as one it counts in full, whatever permit was held (§ 9b Abs. 1 Satz 1 Nr. 5)', () => {
      const rows = [blank, ...then('study')];
      // A year at half if it was another one.
      expect(at('R06', rows, '2024-12-01')).toMatchObject({
        status: 'NOT_MET',
        date: '2027-07-03',
        explanation: expect.stringContaining('最早 2025-01-01 满 5 年'),
      });
      expect(at('R06', rows, '2025-01-01').status).toBe('UNKNOWN');
    });

    test('not one that led to protection of its own', () => {
      // Nothing was held in 2020 and 2021.
      const rows = [
        permit('asylum', '2018-01-01'),
        permit('subsidiary', '2019-01-01', '2019-12-31'),
        permit('asylum', '2022-01-01', '2024-07-31'),
        granted,
      ];
      expect(at('R06', rows)).toMatchObject({
        status: 'NOT_MET',
        date: '2027-01-01',
        explanation: expect.stringMatching(/^折算后/),
      });
    });

    test('a refugee’s settlement permit: open where it decides (§ 26 Abs. 3)', () => {
      const rows = [blank, ...then()];
      const open = on('R05', rows, { simulationDate: '2025-11-01' });
      expect(open).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: expect.arrayContaining(['PD-126']),
      });
      expect(open.explanation).toContain(
        '你没有填 2020-01-01 开始的庇护程序的决定日期，看不出它是没有获准，还是和 2023-01-01 开始的是同一次。只计获准的那一次（§ 26 Abs. 3 Satz 1 Nr. 1 AufenthG，PD-126）：是同一次的，模拟日已满 5 年；前一次没有获准的，最早 2028-01-01。请补填前一次的决定日期；是同一次的，请填成一行；获准过的，请补填那张许可。',
      );
      expect(
        on('R05', rows, { simulationDate: '2025-11-01', locale: 'en' })
          .explanation,
      ).toContain(
        'You left the date of the decision on the asylum procedure that began on 2020-01-01 blank, so whether it was not granted or is the same as the one that began on 2023-01-01 cannot be told.',
      );
      // Met either way, or not either way.
      const met = on('R05', rows, { simulationDate: '2028-01-01' });
      expect(met.status).toBe('MET');
      expect(met.explanation).not.toContain('同一次');
      expect(on('R05', rows, { simulationDate: '2024-12-31' }).status).toBe(
        'NOT_MET',
      );
      // With the date of its decision it was another one, as before.
      const dated = on('R05', [first, ...then()], {
        simulationDate: '2025-11-01',
      });
      expect(dated).toMatchObject({ status: 'NOT_MET', date: '2028-01-01' });
      expect(dated.explanation).not.toContain('同一次');
    });

    test.each([
      ['R05', 'study', '2024-06-01', '2025-01-02'],
      ['R05', 'training', '2024-06-01', '2025-01-02'],
      ['R05-fast', 'study', '2022-08-01', '2023-01-02'],
      ['R05-fast', 'training', '2022-08-01', '2023-01-02'],
    ] as const)(
      '%s: a separate procedure before %s does not count',
      (route, kind, simulationDate, date) => {
        const earlier = permit('asylum', '2015-01-01', '2018-12-31');
        const rows = [
          permit(kind, '2019-01-01', '2020-12-31'),
          permit('asylum', '2021-01-01', '2022-06-30'),
          permit('protection', '2022-07-01'),
        ];
        const more = { firstEntry: earlier.from, simulationDate };
        expect(on(route, rows, more)).toMatchObject({
          status: 'NOT_MET',
          date,
        });
        expect(on(route, [earlier, ...rows], more)).toMatchObject({
          status: 'NOT_MET',
          date,
        });

        const undated = [{ ...earlier, to: undefined }, ...rows];
        expect(on(route, undated, more)).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: expect.arrayContaining(['PD-126']),
          explanation: expect.stringContaining(
            `前一次没有获准的，最早 ${date}`,
          ),
        });
        expect(
          on(route, undated, { ...more, simulationDate: date }).status,
        ).toBe('MET');
      },
    );

    test('humanitarian settlement: a separate procedure before study does not count', () => {
      const earlier = permit('asylum', '2015-01-01', '2018-12-31');
      const rows = [
        permit('study', '2019-01-01', '2020-12-31'),
        permit('asylum', '2021-01-01', '2022-06-30'),
        permit('humanitarian', '2022-07-01'),
      ];
      const more = { firstEntry: earlier.from, simulationDate: '2024-06-01' };
      const without = on('R09', rows, more);
      expect(without.status).toBe('NOT_MET');
      expect(on('R09', [earlier, ...rows], more)).toEqual(without);
      expect(
        on('R09', [earlier, ...rows], { ...more, simulationDate: '2026-01-01' })
          .status,
      ).toBe('MET');
    });

    test('§ 26 Abs. 4: the last procedure before the permit, granted or not', () => {
      const four = permit('subsidiary', '2024-08-01');
      const rows = [blank, ...then().slice(0, 2), four];
      const open = on('R09', rows, { simulationDate: '2025-11-01' });
      expect(open).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-126'],
      });
      expect(open.explanation).toBe(
        '你没有填 2020-01-01 开始的庇护程序的决定日期，看不出它是没有获准，还是和 2023-01-01 开始的是同一次。签发许可以前的最后一次庇护程序计入，更早、没有获准的不计（§ 26 Abs. 4 Satz 3，Nr. 26.4.8，PD-126）：是同一次的，2025-01-01 满 5 年；前一次没有获准的，2028-01-01 才满。请补填前一次的决定日期；是同一次的，请填成一行。请提供连续许可、先前庇护程序和出境记录，或主管机关核定折算后的起算日。',
      );
      expect(
        on('R09', rows, { simulationDate: '2025-11-01', locale: 'en' })
          .explanation,
      ).toMatch(
        /^You left the date of the decision on the asylum procedure that began on 2020-01-01 blank, so whether it was not granted or is the same as the one that began on 2023-01-01 cannot be told\. The last asylum procedure before the permit was granted counts, and an earlier one that was not granted does not \(§ 26 Abs\. 4 Satz 3, Nr\. 26\.4\.8, PD-126\): if they are the same, the 5 years are complete on 2025-01-01; if the first was not granted, on 2028-01-01\./,
      );
      expect(on('R09', rows, { simulationDate: '2024-12-31' }).status).toBe(
        'NOT_MET',
      );
      const met = on('R09', rows, { simulationDate: '2028-01-01' });
      expect(met.status).toBe('MET');
      expect(met.explanation).not.toContain('同一次');
      // With the date of its decision, only the last one.
      const dated = [first, ...then().slice(0, 2), four];
      expect(on('R09', dated, { simulationDate: '2025-11-01' })).toMatchObject({
        status: 'NOT_MET',
        explanation: '所填情况未达到此条件。',
      });
    });
  });

  test('the states can differ in how much of the procedure they count (PD-761)', () => {
    const rows = (from: string, to: string) => [
      permit('asylum', from, to),
      permit('subsidiary', '2024-08-01'),
    ];
    const note =
      '庇护程序的时间按 § 26 Abs. 4 Satz 3 全部计入。各州做法可能不同，柏林一般最多计 2 年（PD-761）。';
    for (const [simulationDate, status] of [
      ['2026-01-01', 'NOT_MET'],
      ['2027-06-01', 'MET'],
    ]) {
      const long = on('R09', rows('2022-06-10', '2024-06-10'), {
        simulationDate,
      });
      expect(long.explanation.endsWith(note)).toBe(true);
      expect(JSON.stringify(long.sources)).toContain('SRC-416');
      if (status === 'NOT_MET') expect(long.status).toBe(status);
    }
    expect(
      on('R09', rows('2022-06-10', '2024-06-10'), { locale: 'en' }).explanation,
    ).toMatch(/Berlin usually counts at most 2 years of it \(PD-761\)\.$/);
    // Two years or less make no difference; nor does a confirmed start.
    expect(
      on('R09', rows('2022-06-11', '2024-06-10')).explanation,
    ).not.toContain('柏林');
    expect(
      on('R09', rows('2022-06-10', '2024-06-10'), {
        settlement: { humanitarianCreditedSince: '2022-06-10' },
      }).explanation,
    ).not.toContain('柏林');
  });

  describe('trips while waiting, by the general rules', () => {
    const away = (departed: string, returned: string, found?: boolean) => ({
      departed,
      returned,
      foundWithoutRightElsewhere: found,
    });
    // A wait of a year and two days.
    const rows = [claim, permit('protection', '2025-06-12')];
    const note =
      '等许可签发期间有 2024-06-20 至 2024-06-25 的离境，没有超过 6 个月，单看时间长短不算中断。那时还没有许可，回来时有没有入境资格，从答案看不出（PD-126）。';

    test('up to six months interrupt nothing; the return is an open point', () => {
      const trips = [away('2024-06-20', '2024-06-25', false)];
      for (const [route, date] of [
        ['R05', '2028-01-02'],
        ['R06', '2027-01-01'],
        ['R07', '2027-01-01'],
      ] as const) {
        const { status, explanation, ...then } = on(route, rows, { trips });
        expect([status, then.date]).toEqual(['NOT_MET', date]);
        expect(explanation.endsWith(note)).toBe(true);
        // Said as well where the years are met on that footing.
        const met = on(route, rows, { trips, simulationDate: '2028-01-02' });
        expect(met.status).toBe('MET');
        expect(met.explanation.endsWith(note)).toBe(true);
      }
      const four = [claim, permit('subsidiary', '2025-06-12')];
      const met = on('R09', four, { trips, simulationDate: '2028-01-02' });
      expect(met.status).toBe('MET');
      expect(met.explanation).toContain(note);
      expect(on('R06', rows, { trips, locale: 'en' }).explanation).toMatch(
        / The trip 2024-06-20 to 2024-06-25 while you waited for the permit was no longer than 6 months, so its length does not interrupt the count\. You had no permit yet/,
      );
      // Six months to the day, also from before the decision or past the grant.
      for (const [departed, returned] of [
        ['2024-07-01', '2025-01-01'],
        ['2024-05-01', '2024-07-01'],
        ['2025-06-01', '2025-07-01'],
      ])
        for (const route of ['R06', 'R07'] as const)
          expect(
            on(route, rows, { trips: [away(departed, returned, false)] }).date,
          ).toBe('2027-01-01');
      // No day abroad in the wait: nothing to say.
      for (const [departed, returned] of [
        ['2024-06-01', '2024-06-11'],
        ['2025-06-11', '2025-06-20'],
      ])
        expect(
          on('R06', rows, { trips: [away(departed, returned, false)] })
            .explanation,
        ).not.toContain('等许可签发期间');
    });

    test('they are part of the ten months for EU residence', () => {
      // Four months each: twelve are too many, so none of them count.
      const trips = [
        away('2024-07-01', '2024-11-01', false),
        away('2024-12-01', '2025-04-01', false),
        away('2025-07-01', '2025-11-01', false),
      ];
      const lost = 122 + 120 + 122;
      const first = on('R06', rows, { trips }).date!;
      expect((Date.parse(first) - Date.parse('2027-01-01')) / 864e5).toBe(lost);
    });

    test('protection is recognised by then (§ 9b Abs. 1 Satz 5)', () => {
      const found = (answer?: boolean) =>
        on('R06', rows, {
          trips: [away('2026-06-20', '2026-06-25', answer)],
          simulationDate: '2026-07-01',
        });
      const waiting = [claim, permit('protection', '2026-06-30')];
      const inWait = (answer?: boolean) =>
        on('R06', waiting, {
          trips: [away('2026-06-20', '2026-06-25', answer)],
          simulationDate: '2026-07-01',
        });
      for (const answer of [true, undefined]) {
        expect(found(answer).date).toBe('2031-06-25');
        expect(inWait(answer).date).toBe('2031-06-25');
      }
      expect(inWait(false).date).toBe('2027-01-01');
    });

    describe('and one on which you were found elsewhere', () => {
      const refugee = {
        ...permit('protection', '2027-06-01'),
        internationalProtection: true,
      };
      const waiting = [{ ...claim, to: '2026-06-20' }, refugee];
      const found = away('2026-07-01', '2026-07-20', true);
      const at = (
        route: 'R05' | 'R06' | 'R07',
        trips: ReturnType<typeof away>[],
        more: Partial<DeFullRequest> = {},
      ) => on(route, waiting, { trips, simulationDate: '2027-07-01', ...more });
      const restart = '从返回日重新起算（§ 9b Abs. 1 Satz 5）';
      const listed = (dates: string) => `等许可签发期间有 ${dates} 的离境，`;

      test('breaks the count for EU residence, and nothing else is said', () => {
        const { date, explanation } = at('R06', [found]);
        expect(date).toBe('2031-07-20');
        expect(explanation.endsWith(restart)).toBe(true);
        // It does not for the other routes.
        for (const route of ['R05', 'R07'] as const)
          expect(at(route, [found]).explanation).toContain(
            listed('2026-07-01 至 2026-07-20'),
          );
        // Another trip is still named.
        const other = away('2026-09-01', '2026-09-10', false);
        const both = at('R06', [found, other]).explanation;
        expect(both).toContain(restart);
        expect(both).toContain(listed('2026-09-01 至 2026-09-10'));
      });

      test('unanswered, only the length is said to interrupt nothing', () => {
        const open = at('R06', [
          { ...found, foundWithoutRightElsewhere: undefined },
        ]);
        expect(open.status).toBe('UNKNOWN');
        expect(open.explanation).toContain('单看时间长短不算中断');
        expect(open.explanation).toContain('递交日是 2031-07-20');
        const en = at(
          'R06',
          [
            found,
            away('2026-09-01', '2026-09-10', false),
            away('2026-10-01', '2026-10-10', false),
          ],
          { locale: 'en' },
        );
        expect(en.explanation).toMatch(
          / The trips 2026-09-01 to 2026-09-10, 2026-10-01 to 2026-10-10 while you waited for the permit were no longer than 6 months, so their length does not interrupt the count\./,
        );
      });

      test('for more than six months: from the grant, not from the return', () => {
        const long = away('2026-07-01', '2027-02-01', true);
        for (const answer of [true, false]) {
          const { date, explanation } = at('R06', [
            { ...long, foundWithoutRightElsewhere: answer },
          ]);
          expect(date).toBe('2032-06-01');
          expect(explanation).toContain('所以从 2027-06-01 重新起算');
          expect(explanation).not.toContain('从返回日');
        }
        // As it is where another permit outlasted the trip.
        const card = permit('blue-card', '2026-06-25', '2027-05-31');
        const held = on('R06', [waiting[0], card, refugee], {
          trips: [long],
          simulationDate: '2027-07-01',
        });
        expect(held.date).toBe('2032-02-01');
        expect(held.explanation.endsWith(restart)).toBe(true);
        expect(held.explanation).not.toContain('没有接上');
        // Back after the grant it is the return in any case.
        const past = at('R06', [away('2026-12-01', '2027-06-20', true)]);
        expect(past.date).toBe('2032-06-20');
      });
    });

    test('§ 26 Abs. 4: nothing on coming back after the grant', () => {
      const four = [claim, permit('subsidiary', '2025-06-12')];
      const said = (departed: string, returned: string) =>
        on('R09', four, {
          trips: [away(departed, returned, false)],
        }).explanation.includes('等许可签发期间');
      expect(said('2025-06-01', '2025-06-11')).toBe(true);
      expect(said('2025-06-01', '2025-06-12')).toBe(false);
    });

    test('more than six months interrupt the wait', () => {
      const trips = [away('2024-07-01', '2025-01-02', false)];
      const said = (since: string) =>
        `2022-01-01 开始的庇护程序没有接上 2025-06-12 签发的许可：中间有 2024-07-01 至 2025-01-02 的离境，超过 6 个月。所以从 ${since} 重新起算（PD-126）。`;
      for (const route of ['R05', 'R06'] as const) {
        const { date, explanation } = on(route, rows, { trips });
        expect(date).toBe('2030-06-12');
        expect(explanation.startsWith(said('2025-06-12'))).toBe(true);
        expect(explanation).not.toContain('等许可签发期间');
      }
      // Lawful residence starts again on the return (§ 12b Abs. 1 StAG).
      const { date, explanation } = on('R07', rows, { trips });
      expect(date).toBe('2030-01-02');
      expect(explanation.startsWith(said('2025-01-02'))).toBe(true);
      // Under § 26 Abs. 4 an interruption does not matter as such, so what
      // the authority credits is asked for.
      // The wait may be longer than the procedure before it.
      const brief = permit('asylum', '2024-01-01', '2024-06-10');
      const four = [claim, permit('subsidiary', '2025-06-12')];
      const open = on('R09', four, { trips, simulationDate: '2028-01-02' });
      expect(open.status).toBe('UNKNOWN');
      const later = permit('subsidiary', '2025-09-01');
      expect(on('R09', [brief, later], { trips }).status).toBe('UNKNOWN');
      expect(open.explanation).toBe(
        '请提供连续许可、先前庇护程序和出境记录，或主管机关核定折算后的起算日。',
      );
    });
  });

  describe('whatever other permit was held meanwhile (§ 9b Abs. 1 Satz 1 Nr. 5)', () => {
    const late = permit('protection', '2025-06-12');
    const work = permit('skilled', '2024-06-20', '2025-06-11');
    const between = (other: Row, grant = late) => [claim, other, grant];

    test('a work permit until the grant', () => {
      for (const route of ['R06', 'R07'] as const) {
        expect(on(route, between(work)).date).toBe('2027-01-01');
        const met = on(route, between(work), { simulationDate: '2027-01-01' });
        expect(met.status).toBe('MET');
      }
      // Its days are part of the wait: 366, open for § 26 Abs. 3.
      const { date, explanation } = on('R05', between(work));
      expect(date).toBe('2028-01-02');
      expect(explanation).toContain(
        '结束到签发之间的 366 天计不计入，联邦条文没有写，柏林外国人管理局计入（PD-126）：计入以后最早 2027-01-01 满 5 年；不计入的，最早 2028-01-02。',
      );
    });

    test('in full, but for a temporary purpose (§ 9b Abs. 1 Satz 2)', () => {
      const from = '2024-06-20';
      const date = (kind: DePermitKind, to: string, route: 'R06' | 'R07') =>
        on(route, between(permit(kind, from, to))).date;
      // Study counts at half only outside that time.
      expect(date('study', '2025-06-11', 'R06')).toBe('2027-01-01');
      // 21 days of job seeking do not count, but nothing is interrupted.
      expect(date('job-seeking', '2024-07-10', 'R06')).toBe('2027-01-22');
      expect(date('job-seeking', '2024-07-10', 'R07')).toBe('2027-01-01');
    });

    test('also one issued before the decision', () => {
      const early = permit('skilled', '2023-01-01', '2025-06-11');
      expect(on('R06', between(early)).date).toBe('2027-01-01');
      expect(on('R05', between(early)).date).toBe('2028-01-02');
    });

    test('for the last claim only, and only on protection', () => {
      const failed = permit('asylum', '2020-01-01', '2021-10-01');
      expect(on('R06', [failed, ...between(work)]).date).toBe('2027-01-01');
      const other = permit('other', '2025-06-12');
      expect(on('R06', between(work, other)).date).toBe('2029-06-20');
      // A later grant does not go back to a claim that was granted before it.
      const rows = [
        claim,
        permit('protection', '2024-08-01', '2025-01-31'),
        permit('protection', '2025-06-12'),
      ];
      expect(on('R06', rows).date).toBe('2030-06-12');
    });

    const long = {
      trips: [
        {
          departed: '2024-07-01',
          returned: '2025-02-01',
          foundWithoutRightElsewhere: false,
        },
      ],
    };

    test('and it outlasted more than six months abroad (§ 9b Abs. 1 Satz 3)', () => {
      // A Blue Card lasts 12 months abroad. The 214 days do not count for EU
      // residence, and the 30 past six months not for § 26 Abs. 3.
      const card = permit('blue-card', '2024-06-20', '2025-06-11');
      for (const rows of [
        between(card),
        [{ ...claim, to: undefined }, card, late],
      ]) {
        const { date, explanation } = on('R06', rows, long);
        expect(date).toBe('2027-08-03');
        expect(explanation).toMatch(/^折算后/);
      }
      const settled = on('R05', between(card), long);
      expect(settled.date).toBe('2028-01-02');
      expect(settled.explanation).toContain('计入以后最早 2027-01-31 满 5 年');
      // Naturalisation asks whether a later return was approved instead.
      const lived = on('R07', between(card), long);
      expect(lived.date).toBe('2030-02-01');
      expect(lived.explanation).toContain('所以从 2025-02-01 重新起算');
    });

    test('and may have done so: both dates', () => {
      // A study permit can last abroad under § 51 Abs. 1a.
      const rows = between(permit('study', '2024-06-20', '2025-06-11'));
      expect(on('R06', rows, long).date).toBe('2030-06-12');
      const then = { ...long, simulationDate: '2027-08-03' };
      expect(on('R06', rows, then).status).toBe('UNKNOWN');
      expect(
        on('R06', rows, { ...long, simulationDate: '2027-08-02' }).status,
      ).toBe('NOT_MET');
    });

    test('one issued after such a trip counts as such', () => {
      const from = (kind: DePermitKind, route: 'R05' | 'R06') =>
        on(route, between(permit(kind, '2025-03-01', '2025-06-11')), long);
      expect(from('skilled', 'R06').date).toBe('2030-03-01');
      expect(from('skilled', 'R06').explanation).toContain(
        '所以从 2025-03-01 重新起算',
      );
      // 103 days at half.
      expect(from('study', 'R06').date).toBe('2030-04-22');
      expect(from('skilled', 'R05').date).toBe('2030-06-12');
    });

    test('a trip then: the return is only open without a permit', () => {
      const trip = (departed: string, returned: string) => ({
        trips: [{ departed, returned, foundWithoutRightElsewhere: false }],
      });
      const back = '回来时有没有入境资格';
      const short = trip('2024-12-01', '2024-12-20');
      expect(on('R06', between(work), short).date).toBe('2027-01-01');
      expect(on('R06', between(work), short).explanation).not.toContain(back);
      expect(on('R06', [claim, late], short).explanation).toContain(back);
      // Nor when back after the grant.
      const past = trip('2025-06-01', '2025-06-20');
      expect(on('R06', [claim, late], past).explanation).not.toContain(back);
      // More than six months interrupt it as they do without a permit.
      const { date, explanation } = on(
        'R06',
        between(work),
        trip('2024-07-01', '2025-01-02'),
      );
      expect(date).toBe('2030-06-12');
      expect(explanation).toMatch(/^2022-01-01 开始的庇护程序没有接上/);
    });
  });

  test('§ 26 Abs. 4 counts the procedure whatever came between (AVwV 26.4.8)', () => {
    // A year and two days of waiting, which do not count themselves.
    const long = [claim, permit('subsidiary', '2025-06-12')];
    const status = (simulationDate: string) =>
      on('R09', long, { simulationDate }).status;
    expect(status('2028-01-01')).toBe('NOT_MET');
    expect(status('2028-01-02')).toBe('MET');
    for (const kind of ['subsidiary', 'humanitarian'] as const) {
      const rows = [claim, permit(kind, '2024-08-01')];
      const day = (simulationDate: string) =>
        on('R09', rows, { simulationDate }).status;
      expect(day('2027-02-20')).toBe('NOT_MET');
      expect(day('2027-02-21')).toBe('MET');
    }
  });
});

test('a naturalisation date is certain only if it holds for both answers', () => {
  // Approved, the 26 months abroad count towards the half of § 12b Abs. 1
  // Satz 5, and the next trip goes over it. Not approved, the years start
  // again on the first return.
  const away = { departed: '2021-03-01', returned: '2023-05-01' };
  const next = { departed: '2024-01-01', returned: '2024-06-15' };
  const row = permit('blue-card', '2021-01-01', '2029-12-31');
  const second = permit('skilled', '2023-05-01', '2029-12-31');
  const result = (approvedReturnBy?: string | null) =>
    assess(
      [row, second],
      [away, next],
      [
        document(row, [answered(away, { approvedReturnBy })], {
          validTo: '2023-04-30',
        }),
        document(second, [answered(next)]),
      ],
      { simulationDate: '2025-12-01' },
    ).dates.R07;
  expect(result(null)).toBe('2028-05-01');
  expect(result('2023-05-31')).toBe('2029-06-15');
  expect(result(undefined)).toBe('2029-06-15');
});

test('a permit already lost is not taken as renewed on time', () => {
  const { renewedCards } = evaluateGermanyFull({
    simulationDate: '2026-12-30',
    permits: [one],
    trips: [],
    mobility: { titles: [document(one, [])] },
    routes: ['R10'],
  });
  expect(renewedCards).toEqual([{ to: one.to }]);
  expect(
    evaluateGermanyFull({
      simulationDate: '2026-12-30',
      permits: [one],
      trips: [],
      mobility: { titles: [document(one, [], { noOtherLossEvent: false })] },
      routes: ['R10'],
    }).renewedCards,
  ).toBeUndefined();
});
