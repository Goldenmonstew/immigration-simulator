import type { IsoDate } from './types';

// Dates are 'YYYY-MM-DD' strings, compared as strings and computed in UTC.

// eslint-disable-next-line no-restricted-syntax -- milliseconds per day, not a policy number
const MS_PER_DAY = 86_400_000;
// UK tax years run from 6 April to 5 April.
const TAX_YEAR_START = '04-06';

function parts(d: IsoDate): [number, number, number] {
  const [y, m, day] = d.split('-').map(Number);
  return [y, m, day];
}

function toMs(d: IsoDate): number {
  const [y, m, day] = parts(d);
  return Date.UTC(y, m - 1, day);
}

function fromMs(ms: number): IsoDate {
  return new Date(ms).toISOString().slice(0, 10);
}

export function addDays(d: IsoDate, n: number): IsoDate {
  return fromMs(toMs(d) + n * MS_PER_DAY);
}

/** Calendar months; the day is clamped to the end of the target month. */
export function addMonths(d: IsoDate, n: number): IsoDate {
  const [y, m, day] = parts(d);
  return fromMs(monthsLater(y, m, day, n));
}

function monthsLater(y: number, m: number, day: number, n: number): number {
  const total = y * 12 + (m - 1) + n;
  const year = Math.floor(total / 12);
  const month = total - year * 12;
  // A day past the end of the month rolls over; keep the month's last day.
  return Math.min(
    Date.UTC(year, month, day),
    Date.UTC(year, month + 1, 1) - MS_PER_DAY,
  );
}

// Day numbers count days from 1970-01-01. Loops that test many windows use
// them instead of date strings, which are slow to parse and build (task 236).

export function toDay(d: IsoDate): number {
  return toMs(d) / MS_PER_DAY;
}

export function fromDay(day: number): IsoDate {
  return fromMs(day * MS_PER_DAY);
}

/**
 * addMonths(d, n) as a day number for any n. Parses `d` once and keeps each
 * answer, as callers ask for the same few months many times.
 */
export function monthsFrom(d: IsoDate): (n: number) => number {
  const [y, m, day] = parts(d);
  const answers = new Map<number, number>();
  return (n) => {
    let answer = answers.get(n);
    if (answer === undefined) {
      answer = monthsLater(y, m, day, n) / MS_PER_DAY;
      answers.set(n, answer);
    }
    return answer;
  };
}

/** addMonths on a day number. */
export function addMonthsToDay(day: number, n: number): number {
  const date = new Date(day * MS_PER_DAY);
  const [y, m] = [date.getUTCFullYear(), date.getUTCMonth() + 1];
  return monthsLater(y, m, date.getUTCDate(), n) / MS_PER_DAY;
}

/** The first day of the month after the one containing `day`. */
export function nextMonthStart(day: number): number {
  const date = new Date(day * MS_PER_DAY);
  return (
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1) / MS_PER_DAY
  );
}

export function addYears(d: IsoDate, n: number): IsoDate {
  return addMonths(d, n * 12);
}

/** Days from `from` to `to`; 1 for consecutive days. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toMs(to) - toMs(from)) / MS_PER_DAY);
}

/** Whole years from `from` to `to` (age when `from` is the date of birth). */
export function fullYears(from: IsoDate, to: IsoDate): number {
  const [fy, fm, fd] = parts(from);
  const [ty, tm, td] = parts(to);
  return ty - fy - (tm < fm || (tm === fm && td < fd) ? 1 : 0);
}

/** English text for fullYears: "1 full year", "3 full years". */
export function fullYearsEn(from: IsoDate, to: IsoDate): string {
  const n = fullYears(from, to);
  return `${n} full year${n === 1 ? '' : 's'}`;
}

/** Days of [aFrom, aTo] inside [bFrom, bTo], both inclusive. */
export function overlapDays(
  aFrom: IsoDate,
  aTo: IsoDate,
  bFrom: IsoDate,
  bTo: IsoDate,
): number {
  const from = aFrom > bFrom ? aFrom : bFrom;
  const to = aTo < bTo ? aTo : bTo;
  return from > to ? 0 : daysBetween(from, to) + 1;
}

/** '2025-26' for any date from 2025-04-06 to 2026-04-05. */
export function taxYearOf(d: IsoDate): string {
  const y = Number(d.slice(0, 4));
  const start = d.slice(5) >= TAX_YEAR_START ? y : y - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

/** The `count` tax years immediately before the one containing `d`, oldest first. */
export function taxYearsBefore(d: IsoDate, count: number): string[] {
  const first = Number(taxYearOf(d).slice(0, 4)) - count;
  return Array.from({ length: count }, (_, i) =>
    taxYearOf(`${first + i}-${TAX_YEAR_START}`),
  );
}

/**
 * The tax years that start on or after `from` and end before the one
 * containing `d`, oldest first.
 */
export function taxYearsFrom(from: IsoDate, d: IsoDate): string[] {
  const y = Number(taxYearOf(from).slice(0, 4));
  const first = from === `${y}-${TAX_YEAR_START}` ? y : y + 1;
  const count = Number(taxYearOf(d).slice(0, 4)) - first;
  return count > 0 ? taxYearsBefore(d, count) : [];
}
