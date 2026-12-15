import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import { describe, expect, test } from 'vitest';
import {
  addDays,
  addMonths,
  addMonthsToDay,
  fromDay,
  monthsFrom,
  nextMonthStart,
  overlapDays,
  toDay,
} from '../src/dates';
import {
  exceedsFixedLimit,
  exceedsRollingLimit,
  restartAfterAbsences,
} from '../src/residence';
import type { Absence, IsoDate } from '../src/types';

// Task 236 moved the absence limits from date strings to day numbers. The
// string versions they replaced are kept here as the reference.

const DAY_MS = 86_400_000;
const limit = {
  maxDays: cl.values.continuousResidenceMaxAbsenceDays.value,
  windowMonths: cl.values.continuousResidenceWindowMonths.value,
};

function addMonthsBefore(d: IsoDate, n: number): IsoDate {
  const [y, m, day] = d.split('-').map(Number);
  const total = y * 12 + (m - 1) + n;
  const year = Math.floor(total / 12);
  const month = total - year * 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay)))
    .toISOString()
    .slice(0, 10);
}

const earlier = (a: IsoDate, b: IsoDate) => (a < b ? a : b);
const later = (a: IsoDate, b: IsoDate) => (a > b ? a : b);

const absenceDaysBefore = (
  absences: readonly Absence[],
  from: IsoDate,
  to: IsoDate,
) =>
  absences.reduce((days, a) => days + overlapDays(a.from, a.to, from, to), 0);

function rollingBefore(
  absences: readonly Absence[],
  start: IsoDate,
  date: IsoDate,
  checkFrom = start,
): boolean {
  const { maxDays, windowMonths } = limit;
  if (absenceDaysBefore(absences, start, date) <= maxDays) return false;
  return absences.some(({ from, to }) => {
    const end = earlier(to, date);
    let month = `${later(from, checkFrom).slice(0, 7)}-01`;
    let day = later(from, checkFrom);
    while (day <= end) {
      month = addMonthsBefore(month, 1);
      const peak = earlier(end, addDays(month, -1));
      const windowStart = later(
        start,
        addDays(addMonthsBefore(peak, -windowMonths), 1),
      );
      if (absenceDaysBefore(absences, windowStart, peak) > maxDays) return true;
      day = month;
    }
    return false;
  });
}

function fixedBefore(
  absences: readonly Absence[],
  start: IsoDate,
  date: IsoDate,
  application: IsoDate,
) {
  const { maxDays, windowMonths } = limit;
  if (absenceDaysBefore(absences, start, date) <= maxDays) return false;
  let months = date > application ? windowMonths : 0;
  let end = addMonthsBefore(application, months);
  while (end >= start) {
    months -= windowMonths;
    const from = later(start, addDays(addMonthsBefore(application, months), 1));
    if (absenceDaysBefore(absences, from, earlier(end, date)) > maxDays)
      return true;
    end = addMonthsBefore(application, months);
  }
  return false;
}

function restartBefore(
  start: IsoDate,
  date: IsoDate,
  absences: readonly Absence[],
): IsoDate {
  const relevant = absences
    .filter((a) => a.to >= start && a.from <= date)
    .sort((a, b) => (a.from < b.from ? -1 : 1));
  let from = start;
  for (const absence of relevant) {
    if (absence.to < from) continue;
    if (
      rollingBefore(
        relevant,
        from,
        earlier(absence.to, date),
        later(from, absence.from),
      )
    )
      from = addDays(absence.to, 1);
  }
  return from;
}

const dayList = (absences: readonly Absence[]) =>
  absences.map(({ from, to }) => ({ from: toDay(from), to: toDay(to) }));
const rolling = (
  absences: readonly Absence[],
  start: IsoDate,
  date: IsoDate,
  checkFrom = start,
) =>
  exceedsRollingLimit(
    dayList(absences),
    toDay(start),
    toDay(date),
    limit,
    toDay(checkFrom),
  );
const fixed = (
  absences: readonly Absence[],
  start: IsoDate,
  date: IsoDate,
  application: IsoDate,
) =>
  exceedsFixedLimit(
    dayList(absences),
    toDay(start),
    toDay(date),
    monthsFrom(application),
  );

const iso = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);
const dayOf = (d: IsoDate) => Date.parse(d) / DAY_MS;

// Mulberry32, as in random.test.ts: each case is reproducible from its seed.
function integers(seed: number) {
  let state = seed;
  return (min: number, max: number) => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    const r = ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    return min + Math.floor(r * (max - min + 1));
  };
}

/**
 * One to four trips in order from 2015, half of them near the 180-day limit,
 * with a start near the first trip, a date after it, a later check start at
 * times, and a filing date around the date that is 29 February at times.
 */
function randomCase(int: (min: number, max: number) => number) {
  let day = dayOf('2015-01-01') + int(0, 2000);
  const absences = Array.from({ length: int(1, 4) }, () => {
    const from = day + int(0, 400);
    const to = from + (int(0, 1) ? int(0, 400) : int(150, 200));
    day = to + 1;
    return { from: iso(from), to: iso(to) };
  });
  const start = dayOf(absences[0].from) + int(-400, 200);
  const date = start + int(0, day - start + 400);
  const near = iso(date + int(-60, 60));
  const leapYear = 4 * Math.round(Number(near.slice(0, 4)) / 4);
  return {
    absences,
    start: iso(start),
    date: iso(date),
    checkFrom: iso(int(0, 1) ? start : start + int(0, 600)),
    application: int(0, 4) ? near : `${leapYear}-02-29`,
  };
}

describe('absence limits on day numbers (task 236)', () => {
  test('addMonths and the day-number helpers agree with the string arithmetic', () => {
    const wrong: string[] = [];
    for (const [first, last] of [
      ['1999-01-01', '2032-12-31'],
      ['2099-01-01', '2101-12-31'],
    ]) {
      for (let day = dayOf(first); day <= dayOf(last); day++) {
        const d = iso(day);
        const nextMonth = dayOf(addMonthsBefore(`${d.slice(0, 7)}-01`, 1));
        if (toDay(d) !== day || fromDay(day) !== d) wrong.push(`day ${d}`);
        if (nextMonthStart(day) !== nextMonth) wrong.push(`next month ${d}`);
        // One monthsFrom for all n, twice over, as it keeps its answers.
        const months = monthsFrom(d);
        for (const n of [0, -24, -12, -1, 1, 12, 0, -12]) {
          const expected = addMonthsBefore(d, n);
          if (
            addMonths(d, n) !== expected ||
            addMonthsToDay(day, n) !== dayOf(expected) ||
            months(n) !== dayOf(expected)
          )
            wrong.push(`${d} ${n}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  test('the rolling and fixed limits answer as the string versions', () => {
    const int = integers(0x236);
    const answers = { rolling: [0, 0], fixed: [0, 0] };
    for (let i = 0; i < 3000; i++) {
      const c = randomCase(int);
      const r = rollingBefore(c.absences, c.start, c.date, c.checkFrom);
      const f = fixedBefore(c.absences, c.start, c.date, c.application);
      expect(
        [
          rolling(c.absences, c.start, c.date, c.checkFrom),
          fixed(c.absences, c.start, c.date, c.application),
        ],
        JSON.stringify(c),
      ).toEqual([r, f]);
      answers.rolling[Number(r)]++;
      answers.fixed[Number(f)]++;
    }
    // Both answers come up often enough for the comparison to mean something.
    for (const counts of Object.values(answers))
      expect(Math.min(...counts)).toBeGreaterThan(300);
  });

  test('restartAfterAbsences answers as the string version', () => {
    const int = integers(0x2360);
    let restarted = 0;
    for (let i = 0; i < 1500; i++) {
      const { absences, start, date } = randomCase(int);
      // Raw trips may overlap, or have no departure date.
      const trips = int(0, 2)
        ? absences
        : [{ from: int(0, 1) ? '' : absences[0].to, to: date }, ...absences];
      const expected = restartBefore(start, date, trips);
      expect(
        restartAfterAbsences(start, date, trips),
        JSON.stringify(trips),
      ).toBe(expected);
      if (expected !== start) restarted++;
    }
    expect(restarted).toBeGreaterThan(300);
  });

  test('fixed windows for a 29 February filing end on 28 February in other years', () => {
    // Windows run 2026-03-01 to 2027-02-28 and 2027-03-01 to 2028-02-29.
    const inFirst = [{ from: '2026-09-01', to: '2027-02-28' }];
    const split = [{ from: '2026-09-02', to: '2027-03-01' }];
    for (const [absences, exceeds] of [
      [inFirst, true],
      [split, false],
    ] as const) {
      const args = [[...absences], '2020-01-01', '2028-03-10'] as const;
      expect(fixed(...args, '2028-02-29')).toBe(exceeds);
      expect(fixedBefore(...args, '2028-02-29')).toBe(exceeds);
    }
  });

  test('a rolling window ending on 28 February starts on 29 February of the leap year before', () => {
    // The window ending 2029-02-28 holds 180 days of the second trip.
    const trip = { from: '2028-09-02', to: '2029-02-28' };
    for (const [day, exceeds] of [
      ['2028-02-29', true],
      ['2028-02-28', false],
    ] as const) {
      const absences = [{ from: day, to: day }, trip];
      expect(rolling(absences, '2027-01-01', '2029-03-15')).toBe(exceeds);
      expect(rollingBefore(absences, '2027-01-01', '2029-03-15')).toBe(exceeds);
    }
  });

  test('a window ending on its last day holds the 181st day', () => {
    // 180 days from 2025-01-01, then one more day a year on or later.
    const trip = { from: '2025-01-01', to: addDays('2025-01-01', 179) };
    for (const [day, exceeds] of [
      ['2025-12-31', true],
      ['2026-01-01', false],
    ] as const) {
      const absences = [trip, { from: day, to: day }];
      expect(rolling(absences, '2024-01-01', '2026-06-30')).toBe(exceeds);
      expect(rollingBefore(absences, '2024-01-01', '2026-06-30')).toBe(exceeds);
    }
    // CR 3.2 windows end on the filing anniversary, 30 June.
    const late = { from: '2025-07-01', to: addDays('2025-07-01', 179) };
    for (const [day, exceeds] of [
      ['2026-06-30', true],
      ['2025-06-30', false],
    ] as const) {
      const args = [[late, { from: day, to: day }], '2024-01-01'] as const;
      expect(fixed(...args, '2026-06-30', '2026-06-30')).toBe(exceeds);
      expect(fixedBefore(...args, '2026-06-30', '2026-06-30')).toBe(exceeds);
    }
  });
});
