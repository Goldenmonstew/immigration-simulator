import type { IsoDate } from './model';

export const dayMs = 86_400_000;
export const addDays = (date: IsoDate, days: number): IsoDate =>
  new Date(Date.parse(date) + days * dayMs).toISOString().slice(0, 10);

export function addMonths(date: IsoDate, months: number): IsoDate {
  const [year, month, day] = date.split('-').map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const last = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(day, last));
  return target.toISOString().slice(0, 10);
}

export function firstWeekday(date: IsoDate, weekday: number): IsoDate {
  const delta = (weekday - new Date(date).getUTCDay() + 7) % 7;
  return addDays(date, delta || 7);
}

/** A quarter's one workday: the first Tuesday after its first week. */
export const quarterWorkday = (start: IsoDate): IsoDate =>
  firstWeekday(addDays(start, 7), 2);

/**
 * A quarter's three playable days, as the shared game plays them: the
 * workday, the weekend after it, and the special day. A scheduled special day
 * (a festival) on or before that weekend moves on by whole weeks; one that
 * then falls outside the quarter gives way to the quarter's last day, and
 * `onSchedule` is false.
 */
export function quarterDays(
  start: IsoDate,
  monthsPerQuarter: number,
  scheduled?: IsoDate,
) {
  const workday = quarterWorkday(start);
  const weekend = firstWeekday(workday, 6);
  const end = addMonths(start, monthsPerQuarter);
  let special = scheduled ?? addDays(end, -1);
  while (special >= start && special <= weekend) special = addDays(special, 7);
  const onSchedule = special > weekend && special < end;
  return {
    workday,
    weekend,
    special: onSchedule ? special : addDays(end, -1),
    onSchedule,
  };
}
