import { addMonths, addMonthsToDay, toDay } from './dates';
import type { PtTrip } from './portugal';

// Portugal's time rules look for the first day on which some years are
// complete, up to ten years ahead. Asking that of every day with date strings
// took some 300 ms where JavaScript runs without a JIT compiler, as in the iOS
// app (task 280). So the days of permits and trips are kept as unbroken
// stretches of day numbers (toDay in dates.ts): the years follow from the day
// a stretch began, and only numbers are compared.

/** The days from `from` to `to`, both included. */
export interface Stretch {
  from: number;
  to: number;
}

/** A set of days. */
export class DaySet {
  /** Its unbroken stretches, in order, with a day or more between them. */
  readonly stretches: readonly Stretch[];

  /** The days in any of `parts`; one that ends before it starts has none. */
  constructor(parts: readonly Stretch[]) {
    const stretches: Stretch[] = [];
    for (const { from, to } of parts
      .filter((part) => part.from <= part.to)
      .sort((a, b) => a.from - b.from)) {
      const last = stretches.at(-1);
      if (last && from <= last.to + 1) last.to = Math.max(last.to, to);
      else stretches.push({ from, to });
    }
    this.stretches = stretches;
  }

  /** The stretch that `day` is part of. */
  at(day: number): Stretch | undefined {
    return this.stretches.find(({ from, to }) => from <= day && day <= to);
  }

  /** How many of its days are in [from, to], both included. */
  count(from: number, to: number): number {
    let days = 0;
    for (const stretch of this.stretches)
      days += Math.max(
        0,
        Math.min(stretch.to, to) - Math.max(stretch.from, from) + 1,
      );
    return days;
  }

  /** The `n`th of its days from `from` on. */
  nth(n: number, from: number): number | undefined {
    let left = n;
    for (const stretch of this.stretches) {
      const start = Math.max(stretch.from, from);
      const days = stretch.to - start + 1;
      if (days >= left) return start + left - 1;
      left -= Math.max(0, days);
    }
    return undefined;
  }

  /** Its days and those of `others`. */
  or(...others: DaySet[]): DaySet {
    return new DaySet([this, ...others].flatMap(({ stretches }) => stretches));
  }

  /** Its days that are in `other` too. */
  and(other: DaySet): DaySet {
    return new DaySet(
      this.stretches.flatMap((a) =>
        other.stretches.map((b) => ({
          from: Math.max(a.from, b.from),
          to: Math.min(a.to, b.to),
        })),
      ),
    );
  }

  /** Its days that are not in `other`. */
  except(other: DaySet): DaySet {
    const { stretches } = other;
    // What lies before, between and after the stretches of the other.
    return this.and(
      new DaySet(
        [undefined, ...stretches].map((before, i) => ({
          from: before ? before.to + 1 : -Infinity,
          to: stretches[i] ? stretches[i].from - 1 : Infinity,
        })),
      ),
    );
  }
}

/** The days of a trip abroad: you are in Portugal on those you leave and return. */
export const daysAbroad = ({ departed, returned }: PtTrip): Stretch => ({
  from: toDay(departed) + 1,
  to: toDay(returned) - 1,
});

/**
 * Time abroad where residence must not be interrupted, whichever title it
 * rests on (Lei 23/2007 art. 126(4), PD-147). One absence is measured in
 * calendar months from the day you left, all of them together in days.
 */
export function timeAbroad(trips: readonly PtTrip[], singleMonths: number) {
  const away = new DaySet(trips.map(daysAbroad));
  /** The trips that reach the single limit, and the day they do. */
  const long = trips
    .map((trip) => ({
      reached: toDay(addMonths(trip.departed, singleMonths)),
      to: daysAbroad(trip).to,
    }))
    .filter(({ reached, to }) => reached <= to);
  return {
    long,
    /** A trip still under way on `to` is judged by its length so far. */
    within: (from: number, to: number) => ({
      long: long.filter((t) => t.reached <= to && t.to >= from).length,
      absent: away.count(from, to),
    }),
  };
}

const addYears = (day: number, n: number) => addMonthsToDay(day, n * 12);

/**
 * The first day with `n` years complete from `start`: the day a period starts
 * is not counted, and it ends with the same date `n` years on, or the end of
 * February without one (Código Civil art. 279 b–c, PD-142).
 */
export const yearsFrom = (start: number, n: number) => addYears(start, n) + 1;

/** The latest start with `n` years complete on `day`. */
export function yearsBefore(day: number, n: number): number {
  const start = addYears(day - 1, -n);
  return yearsFrom(start + 1, n) <= day ? start + 1 : start;
}

/** The day `n` years before `day`, or the end of February without one. */
export const sameDayBefore = (day: number, n: number) => addYears(day, -n);

/**
 * The last day of `n` years from `start`: the one before the same date, or
 * before 1 March without one, as with afterYears.
 */
export function yearsThrough(start: number, n: number): number {
  const same = addYears(start, n);
  return addYears(same, -n) === start ? same - 1 : same;
}

/**
 * The days away that one permit can hold within `row`, where the days its
 * renewals began on are not known: the most of them up to `by`, and the first
 * day they come to `limit`. A permit from `start` is valid to `validTo(start)`
 * at most and may be shorter, so another can begin on any day.
 */
export function inAnyPermit(
  away: DaySet,
  row: Stretch,
  validTo: (start: number) => number,
  by: number,
  limit: number,
) {
  let most = 0;
  let reached: number | undefined;
  // One that begins on a day at home holds no more than one from the next day
  // away does.
  for (const trip of away.stretches)
    for (
      let start = Math.max(trip.from, row.from);
      start <= Math.min(trip.to, row.to);
      start++
    ) {
      const end = Math.min(validTo(start), row.to);
      if (start <= by)
        most = Math.max(most, away.count(start, Math.min(end, by)));
      const day = away.nth(limit, start);
      if (day && day <= end) reached = Math.min(reached ?? day, day);
    }
  return { most, reached };
}
