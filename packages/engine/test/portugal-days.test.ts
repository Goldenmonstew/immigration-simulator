import { describe, expect, test } from 'vitest';
import { addDays, addYears, fromDay, toDay } from '../src/dates';
import { HORIZON_YEARS, afterYears } from '../src/pilot';
import { evaluatePortugal } from '../src/portugal';
import type { PtPermit, PtRequest } from '../src/portugal';
import {
  DaySet,
  inAnyPermit,
  yearsBefore,
  yearsFrom,
  yearsThrough,
} from '../src/portugal-days';

// Mulberry32: the same cases on every run.
function random(seed: number) {
  let a = seed;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return (from: number, to: number) =>
    from + Math.floor(next() * (to - from + 1));
}

/** The same rule on date strings: the first of the `n` years before `d`. */
function yearsBeforeInDates(d: string, n: number) {
  const last = addDays(d, -1);
  const start = addYears(last, -n);
  const next = addDays(start, 1);
  return addYears(next, n) <= last ? next : start;
}

describe('a permit among renewals on days not known', () => {
  test('the last day of its years, on every day of 9 years', () => {
    for (let d = '2020-01-01'; d <= '2028-12-31'; d = addDays(d, 1))
      for (const n of [2, 3, 4, 5])
        expect(fromDay(yearsThrough(toDay(d), n)), `${n} years from ${d}`).toBe(
          addDays(afterYears(d, n), -1),
        );
  });

  test('the same as going through every permit there can be', () => {
    const int = random(290);
    for (let i = 0; i < 400; i++) {
      const from = int(0, 12);
      const to = from + int(10, 90);
      const away = new DaySet(
        Array.from({ length: int(0, 6) }, () => {
          const start = int(-5, to + 5);
          return { from: start, to: start + int(0, 25) };
        }),
      );
      // The first may last less than a renewal, and some to a day set by law.
      const years = int(3, 30);
      const first = int(2, years);
      const [extendedFrom, through] = [int(0, 60), int(0, 100)];
      const validTo = (start: number) =>
        start === from
          ? start + first
          : Math.max(start + years, start >= extendedFrom ? through : 0);
      const by = int(from, to + 10);
      const limit = int(1, 25);
      let most = 0;
      let reached: number | undefined;
      for (let start = from; start <= to; start++)
        for (let end = start; end <= Math.min(validTo(start), to); end++) {
          const days = away.count(start, end);
          if (end <= by) most = Math.max(most, days);
          if (days >= limit) reached = Math.min(reached ?? end, end);
        }
      expect(
        inAnyPermit(away, { from, to }, validTo, by, limit),
        `case ${i}`,
      ).toEqual({ most, reached });
    }
  });
});

describe('years in day numbers', () => {
  test('the same as on date strings, on every day of 34 years', () => {
    for (let d = '1999-01-01'; d <= '2032-12-31'; d = addDays(d, 1))
      for (const n of [3, 4, 5, 7, 10]) {
        const day = toDay(d);
        const start = yearsBefore(day, n);
        expect(fromDay(start), `${n} years before ${d}`).toBe(
          yearsBeforeInDates(d, n),
        );
        // The two ways of counting agree: complete that day, not the day
        // before.
        const complete = yearsFrom(day, n);
        expect(yearsBefore(complete, n), d).toBeGreaterThanOrEqual(day);
        expect(yearsBefore(complete - 1, n), d).toBeLessThan(day);
      }
  });

  test.each([
    ['2021-10-01', 5, '2026-10-02'],
    ['2024-02-29', 4, '2028-03-01'],
    ['2024-02-29', 5, '2029-03-01'],
    ['2023-02-28', 5, '2028-02-29'],
    ['2023-03-01', 5, '2028-03-02'],
  ])('from %s, %i years are complete on %s', (from, n, date) => {
    expect(fromDay(yearsFrom(toDay(from), n))).toBe(date);
  });
});

test('a set of days gives the same as a flag for each day', () => {
  const pick = random(280);
  const LAST = 60;
  const everyDay = Array.from({ length: LAST + 1 }, (_, day) => day);
  /** The unbroken runs of `days`. */
  const runs = (days: number[]) => {
    const starts = days.filter((d) => !days.includes(d - 1));
    const ends = days.filter((d) => !days.includes(d + 1));
    return starts.map((from, i) => ({ from, to: ends[i] }));
  };
  for (let i = 0; i < 400; i++) {
    // Some parts overlap, touch, or end before they start.
    const parts = () =>
      Array.from({ length: pick(0, 5) }, () => {
        const from = pick(0, LAST);
        return { from, to: Math.min(LAST, from + pick(-3, 20)) };
      });
    const [a, b] = [parts(), parts()];
    const inA = (d: number) => a.some((p) => p.from <= d && d <= p.to);
    const inB = (d: number) => b.some((p) => p.from <= d && d <= p.to);
    const [x, y] = [new DaySet(a), new DaySet(b)];
    for (const [name, set, flag] of [
      ['a', x, inA],
      ['or', x.or(y), (d: number) => inA(d) || inB(d)],
      ['and', x.and(y), (d: number) => inA(d) && inB(d)],
      ['except', x.except(y), (d: number) => inA(d) && !inB(d)],
    ] as const) {
      const days = everyDay.filter(flag);
      const what = `${name} ${JSON.stringify([a, b])}`;
      expect(set.stretches, what).toEqual(runs(days));
      const day = pick(0, LAST);
      expect(!!set.at(day), what).toBe(flag(day));
      const [from, to] = [pick(-2, LAST), pick(0, LAST + 2)];
      const inRange = days.filter((d) => d >= from && d <= to);
      expect(set.count(from, to), what).toBe(inRange.length);
      const n = pick(1, 30);
      expect(set.nth(n, from), what).toBe(days.filter((d) => d >= from)[n - 1]);
    }
  }
});

/**
 * Naturalisation as the law puts it, one day at a time: on the application
 * day a permit is held, and the years before it are unbroken, or periods with
 * gaps add up to them within the interval (Lei 37/81 art. 15 n.º 3).
 */
function firstDayByDay(permits: PtPermit[], sim: string) {
  const [years, interval] = [10, 12];
  // The most days 10 years can have, with three leap days.
  const most = 10 * 365 + 3;
  const counted: string[] = [];
  // How many of those are older than the interval.
  let old = 0;
  let start = '';
  const end = addYears(sim, HORIZON_YEARS);
  for (let d = addYears(sim, -interval - 1); d <= end; d = addDays(d, 1)) {
    if (!permits.some((p) => p.from <= d && (!p.to || d <= p.to))) {
      start = '';
      continue;
    }
    // The first day of a period is not counted (Código Civil art. 279 b).
    const first = !start;
    if (first) start = d;
    if (d >= sim) {
      if (start <= yearsBeforeInDates(d, years)) return { d, added: false };
      while (counted[old] < addYears(d, -interval)) old++;
      if (counted[old] < start && counted.length - old >= most)
        return { d, added: true };
    }
    if (!first) counted.push(d);
  }
  return undefined;
}

test('the date of naturalisation is the one found day by day', () => {
  const pick = random(281);
  const sim = '2026-12-26';
  const found = { calendar: 0, added: 0, none: 0 };
  for (let i = 0; i < 60; i++) {
    const permits: PtPermit[] = [];
    let from = addDays(sim, -pick(1500, 5200));
    for (let k = pick(1, 4); k > 0; k--) {
      const to = k > 1 ? addDays(from, pick(300, 1500)) : undefined;
      permits.push({ kind: 'temporary', from, to });
      if (to) from = addDays(to, pick(0, 2) ? pick(1, 500) : 1);
    }
    const expected = firstDayByDay(permits, sim);
    const [{ earliestDate, sureDate }] = evaluatePortugal({
      simulationDate: sim,
      route: 'other',
      permits,
      trips: [],
    }).pathways;
    expect(earliestDate ?? sureDate, JSON.stringify(permits)).toBe(expected?.d);
    found[!expected ? 'none' : expected.added ? 'added' : 'calendar']++;
  }
  expect(found.calendar).toBeGreaterThan(5);
  expect(found.added).toBeGreaterThan(5);
});

describe('counts at their limits', () => {
  const pathway = (
    index: number,
    request: Pick<PtRequest, 'permits'> & Partial<PtRequest>,
  ) =>
    evaluatePortugal({
      simulationDate: '2026-12-26',
      route: 'other',
      trips: [],
      ...request,
    }).pathways[index];

  test('an odd half day of study takes a whole day of the permit before', () => {
    // Five years and the day they start on are 3,654 half days: 2,910 since
    // 2023, 365 of study, and 379 left, which take 190 days up to 2021-12-31.
    const longTerm = pathway(2, {
      permits: [
        { kind: 'temporary', from: '2018-01-01', to: '2021-12-31' },
        { kind: 'study', from: '2022-01-01', to: '2022-12-31' },
        { kind: 'temporary', from: '2023-01-01' },
      ],
    });
    expect(longTerm.checks[1].text).toContain('自 2021-06-25 起');
  });

  test('the months after a card do not turn study days into full ones', () => {
    const longTerm = pathway(2, {
      permits: [
        { kind: 'temporary', from: '2021-06-01', to: '2022-06-30' },
        { kind: 'study', from: '2022-01-01', to: '2023-12-31' },
        { kind: 'temporary', from: '2024-01-01' },
      ],
    });
    expect(longTerm.earliestDate).toBeDefined();
    expect(longTerm.possibleDate).toBe(longTerm.earliestDate);
  });

  test('three years have 1,096 days at most', () => {
    const permanent = pathway(1, {
      permits: [{ kind: 'permanent', from: '2015-01-01' }],
      trips: [{ departed: '2019-06-01', returned: '2023-06-01' }],
    });
    expect(permanent.checks[0].text).toContain('最多的 3 年里出境 1096 天');
  });

  test('eight months in all are reached on the 245th day abroad', () => {
    // 121 days on the first trip, and the 124th of the second.
    const permanent = pathway(1, {
      permits: [{ kind: 'temporary', from: '2026-01-01', to: '2028-12-31' }],
      trips: [
        { departed: '2027-01-01', returned: '2027-05-03' },
        { departed: '2027-07-01', returned: '2027-12-01' },
      ],
    });
    expect(permanent.summary).toContain('在 2027-11-02 达到上限');
  });
});
