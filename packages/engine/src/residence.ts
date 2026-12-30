import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import {
  addDays,
  addMonthsToDay,
  addYears,
  daysBetween,
  fromDay,
  monthsFrom,
  nextMonthStart,
  overlapDays,
  toDay,
} from './dates';
import type {
  Absence,
  ImmigrationEpisode,
  IsoDate,
  PersonTimeline,
} from './types';

/** The episode valid on `date`; the most recent one if they overlap. */
export function episodeOn(
  timeline: PersonTimeline,
  date: IsoDate,
): ImmigrationEpisode | undefined {
  return timeline.episodes
    .filter((e) => e.validFrom <= date && date <= e.validTo)
    .sort((a, b) => (a.validFrom < b.validFrom ? 1 : -1))[0];
}

/**
 * A further grant replaces the earlier permission (SRC-059): an earlier grant
 * ends the day before a later one starts and does not resume after it
 * (review33a-4).
 */
export function replaceSuperseded(timeline: PersonTimeline): PersonTimeline {
  const episodes = timeline.episodes.map((e) => {
    const next = timeline.episodes
      .map((later) => later.validFrom)
      .filter((from) => from > e.validFrom && from <= e.validTo)
      .sort()[0];
    return next ? { ...e, validTo: addDays(next, -1) } : e;
  });
  return episodes.every((e, i) => e === timeline.episodes[i])
    ? timeline
    : { ...timeline, episodes };
}

/** The person's settlement, if granted on or before `date`. */
export function settledBy(
  timeline: PersonTimeline,
  date: IsoDate,
): PersonTimeline['settled'] {
  const { settled } = timeline;
  return settled && settled.date <= date ? settled : undefined;
}

/** File after arrival on a recorded return day; departure time is unknown. */
export function applicationLocationIssue(
  timeline: PersonTimeline,
  date: IsoDate,
): 'FAIL' | 'UNKNOWN' | undefined {
  if (
    timeline.absences.some(
      (a) => a.from && a.to && a.from < date && date < a.to,
    )
  ) {
    return 'FAIL';
  }
  if (
    timeline.absences.some(
      (a) =>
        a.from === date ||
        (!a.from && (!a.to || date < a.to)) ||
        (!a.to && date >= a.from),
    )
  ) {
    return 'UNKNOWN';
  }
}

export function nextKnownApplicationDate(
  timeline: PersonTimeline,
  from: IsoDate,
): IsoDate | undefined {
  if (!applicationLocationIssue(timeline, from)) return from;
  return timeline.absences
    .flatMap(({ to }) => (to && to >= from ? [to, addDays(to, 1)] : []))
    .sort()
    .find((date) => !applicationLocationIssue(timeline, date));
}

// Consecutive permissions with at most this many uncovered days between them
// count as continuous (engine assumption, PD-053).
const MAX_GAP_DAYS = 1;

export interface Run {
  /** Oldest first; empty when the episode on the date does not count. */
  episodes: ImmigrationEpisode[];
  /** The adjoining earlier episode that does not count, if that ended the run. */
  stoppedAt?: ImmigrationEpisode;
}

type Counts = (episode: ImmigrationEpisode) => boolean;
type AllowsGap = (from: IsoDate, to: IsoDate) => boolean;

export function permissionChanges(
  ...timelines: (PersonTimeline | undefined)[]
): IsoDate[] {
  return [
    ...new Set(
      timelines.flatMap((timeline) =>
        (timeline?.episodes ?? []).flatMap((e) => [
          e.validFrom,
          addDays(e.validTo, 1),
        ]),
      ),
    ),
  ].sort();
}

/**
 * The first day from `from` on for which `due` gives that day or an earlier
 * one. By the day it gives, the permissions recorded for later can have a gap
 * or change to another route that starts the period again, so it is asked anew
 * on that day; on a day without any, at the next change of permission.
 */
export function firstDue(
  timeline: PersonTimeline,
  from: IsoDate,
  due: (day: IsoDate) => IsoDate | undefined,
): IsoDate | undefined {
  const next = due(from);
  if (next && next <= from) return from;
  const day = next ?? permissionChanges(timeline).find((date) => date > from);
  return day && firstDue(timeline, day, due);
}

/** The grant that ends last, once each one ends before the next starts (replaceSuperseded). */
export function finalGrant(
  timeline: PersonTimeline,
): ImmigrationEpisode | undefined {
  const lastDay = timeline.episodes
    .map((e) => e.validTo)
    .sort()
    .at(-1);
  return lastDay ? episodeOn(timeline, lastDay) : undefined;
}

/**
 * The end a grant was recorded with, also once it is taken as renewed. A later
 * grant can have ended it before that (replaceSuperseded).
 */
export const recordedEnd = ({ validTo, recordedTo }: ImmigrationEpisode) =>
  recordedTo && recordedTo < validTo ? recordedTo : validTo;

/** `timeline` with the grants that start after `simulationDate` noted. */
export function notePlanned(
  timeline: PersonTimeline,
  simulationDate: IsoDate,
): PersonTimeline {
  return {
    ...timeline,
    episodes: timeline.episodes.map((e) =>
      e.validFrom > simulationDate ? { ...e, planned: true } : e,
    ),
  };
}

/**
 * For a projected filing after the final grant, assume renewal of that grant
 * only, for as long as the period can still be completed after the filing (CR
 * 1.1(b)); up to the filing itself, that would move it on by a day.
 */
export function timelineAtFiling(
  timeline: PersonTimeline,
  date: IsoDate,
): PersonTimeline {
  const last = finalGrant(timeline);
  if (!last || date <= last.validTo) return timeline;
  const validTo = addDays(
    date,
    cl.values.continuousResidenceReferenceDays.value,
  );
  return {
    ...timeline,
    episodes: timeline.episodes.map((e) =>
      e === last ? { ...e, validTo, recordedTo: recordedEnd(e) } : e,
    ),
  };
}

/** Between consecutive grant boundaries episodeOn selects the same permission. */
export function effectivePeriods(timeline: PersonTimeline) {
  const changes = permissionChanges(timeline);
  return changes.flatMap((from, i) => {
    const permission = episodeOn(timeline, from);
    return permission
      ? [{ from, to: addDays(changes[i + 1], -1), permission }]
      : [];
  });
}

/** First in-country filing on a matching grant, with any route-specific maturity date. */
export function nextPermissionFiling(
  timeline: PersonTimeline,
  notBefore: IsoDate,
  appliesOn: Counts,
  periodFrom?: (date: IsoDate) => { start: IsoDate; completion: IsoDate },
) {
  const periods = effectivePeriods(timeline);
  for (const period of periods) {
    // Only the last recorded permission may be projected as renewed.
    const last = period === periods.at(-1);
    if ((!last && period.to < notBefore) || !appliesOn(period.permission))
      continue;
    const qualifying = periodFrom?.(period.from);
    const earliest = later(
      notBefore,
      later(period.from, qualifying?.completion ?? period.from),
    );
    if (!last && earliest > period.to) continue;
    const applicationDate = nextKnownApplicationDate(timeline, earliest);
    if (applicationDate && (last || applicationDate <= period.to)) {
      return { start: qualifying?.start ?? period.from, applicationDate };
    }
  }
}

/** The consecutive episodes satisfying `counts` that end with the one on `date`. */
export function continuousRun(
  timeline: PersonTimeline,
  date: IsoDate,
  counts: Counts,
  allowsGap: AllowsGap = (from, to) => daysBetween(from, to) < MAX_GAP_DAYS,
): Run {
  return runThrough(effectivePeriods(timeline), date, counts, allowsGap);
}

function runThrough(
  periods: ReturnType<typeof effectivePeriods>,
  date: IsoDate,
  counts: Counts,
  allowsGap: AllowsGap,
): Run {
  const episodes: ImmigrationEpisode[] = [];
  const index = periods.findIndex((p) => p.from <= date && date <= p.to);
  for (let i = index; i >= 0; i--) {
    const { from, to, permission } = periods[i];
    if (i < index) {
      const gapFrom = addDays(to, 1);
      const gapTo = addDays(periods[i + 1].from, -1);
      if (gapFrom <= gapTo && !allowsGap(gapFrom, gapTo)) break;
    }
    if (!counts(permission)) {
      return i === index ? { episodes } : { episodes, stoppedAt: permission };
    }
    episodes.unshift({ ...permission, validFrom: from, validTo: to });
  }
  return { episodes };
}

interface AbsenceLimit {
  maxDays: number;
  windowMonths: number;
  /** Long Residence only (SRC-008 CR 3.3). */
  legacy?: { before: IsoDate; maxSingleDays: number; maxTotalDays: number };
}

const calendarLimit = {
  maxDays: cl.values.continuousResidenceMaxAbsenceDays.value,
  windowMonths: cl.values.continuousResidenceWindowMonths.value,
};

const longResidenceLimit: AbsenceLimit = {
  ...calendarLimit,
  legacy: {
    before: cl.values.longResidenceLegacyAbsenceBefore.value,
    maxSingleDays: cl.values.longResidenceLegacyMaxSingleAbsenceDays.value,
    maxTotalDays: cl.values.longResidenceLegacyMaxTotalAbsenceDays.value,
  },
};

const earlier = (a: IsoDate, b: IsoDate) => (a < b ? a : b);
const later = (a: IsoDate, b: IsoDate) => (a > b ? a : b);

function unionAbsences(absences: Absence[]): Absence[] {
  const merged: Absence[] = [];
  for (const absence of [...absences].sort((a, b) =>
    a.from.localeCompare(b.from),
  )) {
    const last = merged.at(-1);
    if (last && absence.from <= last.to) last.to = later(last.to, absence.to);
    else merged.push({ ...absence });
  }
  return merged;
}

/** CR 3.1: travel days are excluded before clipping or splitting a trip. */
function wholeDayTrips(trips: Absence[]): Absence[] {
  return trips
    .filter(({ from, to }) => from && to && daysBetween(from, to) > 1)
    .map(({ from, to }) => ({ from: addDays(from, 1), to: addDays(to, -1) }));
}

function wholeDayAbsences(trips: Absence[]): Absence[] {
  return unionAbsences(wholeDayTrips(trips));
}

/** Absence dates as day numbers (toDay), both inclusive. */
interface AbsenceDays {
  from: number;
  to: number;
  /** For the rolling limit: see peaksOf. Worked out on first use. */
  peaks?: [day: number, windowStart: number][];
}

const absenceDayList = (absences: Absence[]): AbsenceDays[] =>
  absences.map(({ from, to }) => ({ from: toDay(from), to: toDay(to) }));

/** Days of `a` inside [from, to], both inclusive. */
const overlap = (a: AbsenceDays, from: number, to: number) =>
  Math.max(0, Math.min(a.to, to) - Math.max(a.from, from) + 1);

function absenceDays(absences: AbsenceDays[], from: number, to: number) {
  return absences.reduce((days, a) => days + overlap(a, from, to), 0);
}

/** The first day of the rolling window of `months` that ends on `day`. */
const windowStart = (day: number, months: number) =>
  addMonthsToDay(day, -months) + 1;

/**
 * Within one month the left edge advances by at most a day per day. While
 * abroad the count can only fall when the left edge jumps at a month
 * boundary, so it peaks on a month end or the trip end (A4#1).
 */
function peaksOf({ from, to }: AbsenceDays, months: number) {
  const peaks: [number, number][] = [];
  for (
    let month = nextMonthStart(from);
    month <= to;
    month = nextMonthStart(month)
  ) {
    peaks.push([month - 1, windowStart(month - 1, months)]);
  }
  peaks.push([to, windowStart(to, months)]);
  return peaks;
}

/** Exported for the equivalence test only. */
export function exceedsRollingLimit(
  absences: AbsenceDays[],
  start: number,
  date: number,
  { maxDays, windowMonths }: AbsenceLimit,
  checkFrom = start,
): boolean {
  if (absenceDays(absences, start, date) <= maxDays) return false;
  const exceeds = (peak: number, from: number) =>
    absenceDays(absences, Math.max(start, from), peak) > maxDays;
  // Check each peak from `checkFrom`, and `date` while still abroad.
  return absences.some((a) => {
    const first = Math.max(a.from, checkFrom);
    const end = Math.min(a.to, date);
    return (
      first <= end &&
      ((a.peaks ??= peaksOf(a, windowMonths)).some(
        ([day, from]) => first <= day && day <= end && exceeds(day, from),
      ) ||
        (end < a.to && exceeds(end, windowStart(end, windowMonths))))
    );
  });
}

/**
 * Earned Settlement projection (PD-054): restart after the trip that broke
 * continuity. Absences count both the departure and the return day.
 */
export function restartAfterAbsences(
  start: IsoDate,
  date: IsoDate,
  absences: Absence[],
): IsoDate {
  const relevant = absences
    .filter((a) => a.to >= start && a.from <= date)
    .sort((a, b) => (a.from < b.from ? -1 : 1));
  // No window here starts before `start`, so the trips can be cut there. An
  // unknown departure ('') sorts first, so it starts there too.
  const days = absenceDayList(
    relevant.map((a) => ({ from: later(a.from, start), to: a.to })),
  );
  let from = start;
  for (const absence of relevant) {
    if (absence.to < from) continue;
    if (
      exceedsRollingLimit(
        days,
        toDay(from),
        toDay(earlier(absence.to, date)),
        calendarLimit,
        toDay(later(from, absence.from)),
      )
    ) {
      from = addDays(absence.to, 1);
    }
  }
  return from;
}

/**
 * CR 3.2 follows the permission in force during the absence. Use the entered
 * permission start as the proxy for the date of grant.
 */
function partitionByPermission(timeline: PersonTimeline, absences: Absence[]) {
  const cutoff = cl.values.continuousResidenceLegacyPermissionBefore.value;
  const fixed: Absence[] = [];
  const rolling: Absence[] = [];
  const changes = permissionChanges(timeline);
  for (const absence of absences) {
    const boundaries = [
      absence.from,
      ...changes.filter((d) => absence.from < d && d <= absence.to),
      addDays(absence.to, 1),
    ];
    for (let i = 0; i < boundaries.length - 1; i++) {
      const from = boundaries[i];
      const permission = episodeOn(timeline, from);
      const periods =
        permission && permission.validFrom < cutoff ? fixed : rolling;
      periods.push({ from, to: addDays(boundaries[i + 1], -1) });
    }
  }
  return { fixed, rolling };
}

/**
 * `anniversary(months)` is the day `months` after the application.
 * Exported for the equivalence test only.
 */
export function exceedsFixedLimit(
  absences: AbsenceDays[],
  start: number,
  date: number,
  anniversary: (months: number) => number,
) {
  const { maxDays, windowMonths } = calendarLimit;
  if (absenceDays(absences, start, date) <= maxDays) return false;
  // CR 3.2: each fixed window ends on an anniversary of the application.
  let months = date > anniversary(0) ? windowMonths : 0;
  let end = anniversary(months);
  while (end >= start) {
    months -= windowMonths;
    const previous = anniversary(months);
    const from = Math.max(start, previous + 1);
    if (absenceDays(absences, from, Math.min(end, date)) > maxDays) return true;
    end = previous;
  }
  return false;
}

/** CR 2.1(d), 4.1(d)(v), 4.3: lawful presence during the August grace period. */
export function countedGracePeriod(
  timeline: PersonTimeline,
  from: IsoDate,
  to: IsoDate,
) {
  const graceFrom = cl.values.continuousResidenceGracePeriodFrom.value;
  return (
    from >= graceFrom &&
    to <= cl.values.continuousResidenceGracePeriodTo.value &&
    !!episodeOn(timeline, addDays(graceFrom, -1)) &&
    !timeline.absences.some(
      (a) => a.from && a.to && overlapDays(a.from, a.to, from, to) > 0,
    )
  );
}

function gapTreatment(
  timeline: PersonTimeline,
  trips: Absence[],
  gap: Absence,
  longResidence: boolean,
  reference: IsoDate,
) {
  if (countedGracePeriod(timeline, gap.from, gap.to)) return 'COUNT';
  // CR 4.1(d)(iii), CR 4.2 and LR 11.2: the travel itself must also
  // satisfy the absence limits, checked on the selected qualifying period.
  // Another record leaving or returning inside the gap puts the applicant in
  // the UK without permission, which breaks the run (review33a-4).
  const inGap = (day: IsoDate) => gap.from <= day && day <= gap.to;
  if (
    longResidence &&
    !trips.some((a) => inGap(a.from) || inGap(a.to)) &&
    trips.some(
      (a) =>
        a.from < gap.from &&
        gap.to < a.to &&
        a.to <= reference &&
        episodeOn(timeline, a.from) &&
        episodeOn(timeline, a.to),
    )
  )
    return 'DEDUCT';
  // CR 4.1(d)(i), (ii), (iv) require application or decision facts the
  // timeline does not capture. A hole in the declared permissions breaks the run.
  return 'BREAK';
}

export interface CurrentResidence {
  start: IsoDate;
  before?: ImmigrationEpisode;
  completion: IsoDate;
  applicationDate?: IsoDate;
  referenceDate: IsoDate;
  deductedDays: number;
  reliesOnSection3C?: true;
}

/** Compute both the CR 1.1 reference date and the separate application date. */
export function currentResidence(
  timeline: PersonTimeline,
  application: IsoDate,
  counts: Counts,
  years: number,
  {
    longResidence = false,
    appliesOn = counts,
    notBefore = application,
    ancestryExpiry,
    countedTrips = timeline.absences,
    checkLocation = true,
    endsOn,
  }: {
    longResidence?: boolean;
    appliesOn?: Counts;
    notBefore?: IsoDate;
    ancestryExpiry?: IsoDate;
    countedTrips?: Absence[];
    checkLocation?: boolean;
    /** The permission held on the day the period is counted back from. */
    endsOn?: Counts;
  } = {},
): CurrentResidence | undefined {
  const trips = timeline.absences
    .filter((a) => a.from && a.to && a.from <= a.to)
    .sort((a, b) => a.from.localeCompare(b.from));
  const wholeDays = wholeDayTrips(countedTrips);
  const absences = unionAbsences(wholeDays);
  const limits: AbsenceLimit = longResidence
    ? longResidenceLimit
    : calendarLimit;
  const legacy = limits.legacy && {
    ...limits.legacy,
    lastDay: toDay(limits.legacy.before) - 1,
  };
  // CR 3.3: classify each departure before excluding travel days. Keep each
  // departure for the single-trip cap; only totals merge overlapping days.
  const olderTrips = legacy
    ? wholeDayTrips(countedTrips.filter((a) => a.from < legacy.before))
    : [];
  const older = unionAbsences(olderTrips);
  const { fixed, rolling } = legacy
    ? {
        fixed: [],
        rolling: wholeDayAbsences(
          countedTrips.filter((a) => a.from >= legacy.before),
        ),
      }
    : partitionByPermission(timeline, absences);
  // asOf checks the limits for many starts and filing dates; convert once.
  const [olderTripDays, olderDays, fixedDays, rollingDays] = [
    olderTrips,
    older,
    fixed,
    rolling,
  ].map(absenceDayList);
  const treatment = (from: IsoDate, to: IsoDate, reference: IsoDate) =>
    gapTreatment(timeline, trips, { from, to }, longResidence, reference);
  const periods = effectivePeriods(timeline);
  const runAt = (date: IsoDate) =>
    runThrough(
      periods,
      date,
      counts,
      (from, to) => treatment(from, to, date) !== 'BREAK',
    );
  const asOf = (
    run: Run,
    reference: IsoDate,
    applied: IsoDate,
  ): CurrentResidence => {
    const first = run.episodes[0].validFrom;
    const [firstDay, referenceDay] = [first, reference].map(toDay);
    const anniversary = monthsFrom(applied);
    const breaks = (start: number, end = referenceDay) => {
      if (legacy) {
        if (
          olderTripDays.some(
            (a) => overlap(a, start, end) > legacy.maxSingleDays,
          ) ||
          absenceDays(olderDays, start, Math.min(end, legacy.lastDay)) >
            legacy.maxTotalDays
        )
          return true;
      }
      return (
        exceedsFixedLimit(fixedDays, start, end, anniversary) ||
        exceedsRollingLimit(rollingDays, start, end, limits)
      );
    };
    // Trimming the left edge only removes absence days. Find the first start
    // that fits all limits, including when an older trip straddles that edge.
    let start = first;
    if (breaks(firstDay)) {
      let day = firstDay;
      let end = referenceDay;
      while (day < end) {
        const mid = day + Math.floor((end - day) / 2);
        if (breaks(mid)) day = mid + 1;
        else end = mid;
      }
      start = fromDay(day);
      // A trip that breaks continuity on its own cannot provide the start
      // of the new period while the applicant is still on that same trip.
      for (const trip of wholeDays) {
        if (
          trip.from <= start &&
          start <= trip.to &&
          breaks(
            toDay(later(first, trip.from)),
            toDay(earlier(reference, trip.to)),
          )
        ) {
          start = addDays(trip.to, 1);
        }
      }
    }
    let deductedDays = 0;
    for (let i = 1; i < run.episodes.length; i++) {
      const from = addDays(run.episodes[i - 1].validTo, 1);
      const to = addDays(run.episodes[i].validFrom, -1);
      if (from <= to && treatment(from, to, reference) === 'DEDUCT') {
        deductedDays += overlapDays(from, to, start, reference);
      }
    }
    return {
      start,
      before: run.stoppedAt,
      completion: addDays(addYears(start, years), deductedDays),
      applicationDate: applied,
      referenceDate: reference,
      deductedDays,
    };
  };
  // CR 1.1(d) uses an historical reference for a current application.
  if (ancestryExpiry) {
    const run = runAt(ancestryExpiry);
    if (!run.episodes.length) return undefined;
    // The residence is fixed at the expiry; the filing can wait for a
    // declared return to the UK (UKA 10.2(d)), and up to a year for the fixed
    // windows of CR 3.2, which end on the day of the year it is made on.
    const filing = (from: IsoDate) =>
      checkLocation ? nextKnownApplicationDate(timeline, from) : from;
    let applied = filing(notBefore);
    const last = applied && addYears(applied, 1);
    while (applied && applied <= last!) {
      const result = asOf(run, ancestryExpiry, applied);
      if (result.completion <= ancestryExpiry) return result;
      applied = fixed.length ? filing(addDays(applied, 1)) : undefined;
    }
    return undefined;
  }
  const run = runAt(application);
  if (!run.episodes.length) return undefined;
  const advance = cl.values.continuousResidenceReferenceDays.value;
  /**
   * An application made in time extends the permission held at filing until it
   * is decided (SRC-055 s 3C(1)–(2)), and that counts as time on the same route
   * (SRC-057), so the day counted back from (CR 1.1(b)) can lie past its end:
   * unless the applicant leaves the UK by then (s 3C(3)). What is recorded
   * after a break or a change of route is taken as not granted while the
   * application is pending; a next grant on the same route stays as recorded.
   */
  const underSection3C = (before?: IsoDate): CurrentResidence | undefined => {
    for (const [i, { from, to, permission }] of periods.entries()) {
      const next = periods[i + 1];
      const goesOn =
        next?.from === addDays(to, 1) &&
        next.permission.route === permission.route &&
        next.permission.role === permission.role;
      if (goesOn || !appliesOn(permission)) continue;
      const extended = runAt(to);
      const firstReference = later(
        addDays(to, 1),
        addYears(extended.episodes[0].validFrom, years),
      );
      for (
        let applied = later(
          later(notBefore, from),
          addDays(firstReference, -advance),
        );
        applied <= to && (!before || applied < before);
        applied = addDays(applied, 1)
      ) {
        const abroadBy = (reference: IsoDate) =>
          timeline.absences.some(
            (a) =>
              (!a.from || a.from <= reference) && (!a.to || a.to > applied),
          );
        let reference = firstReference;
        while (reference <= addDays(applied, advance) && !abroadBy(reference)) {
          const result = asOf(extended, reference, applied);
          if (result.completion <= reference)
            return { ...result, reliesOnSection3C: true };
          reference = result.completion;
        }
      }
    }
  };
  const earliestStart = timeline.episodes
    .filter(counts)
    .map((e) => e.validFrom)
    .sort()[0];
  const firstReference = addYears(earliestStart, years);
  const lastRecorded = timeline.episodes
    .map((e) => e.validTo)
    .sort()
    .at(-1)!;
  const lastPermission = episodeOn(timeline, lastRecorded)!;
  const renewal = appliesOn(lastPermission) && counts(lastPermission);
  const lastRun = renewal ? runAt(lastRecorded) : undefined;
  const fixedWindowsMatter =
    absenceDays(
      fixedDays,
      toDay(earliestStart),
      fixedDays.at(-1)?.to ?? toDay(application),
    ) > calendarLimit.maxDays;
  const changes = permissionChanges(timeline);
  const referenceChanges = [
    ...changes,
    ...absences.flatMap((a) => [a.from, a.to]),
    // CR 4.1(d)(iii) can apply only once the applicant has returned.
    ...trips.map((a) => a.to),
  ].sort();
  let firstPossibleReference = firstReference;
  let applied = later(notBefore, addDays(firstReference, -advance));
  while (applied <= lastRecorded || renewal) {
    if (checkLocation) {
      const next = nextKnownApplicationDate(timeline, applied);
      if (!next) break;
      applied = next;
      if (applied > lastRecorded && !renewal) break;
    }
    const permission =
      applied <= lastRecorded ? episodeOn(timeline, applied) : lastPermission;
    if (!permission || !appliesOn(permission)) {
      const change = changes.find((day) => day > applied);
      if (!change) break;
      applied = change;
      continue;
    }
    const end = addDays(applied, advance);
    const lastReference =
      applied <= lastRecorded ? earlier(end, lastRecorded) : end;
    let reference = later(applied, firstPossibleReference);
    while (reference <= lastReference) {
      const qualifying = reference > lastRecorded ? lastRun! : runAt(reference);
      const start = qualifying.episodes[0]?.validFrom;
      let completion = start && addYears(start, years);
      let ends = true;
      if (completion && completion <= reference) {
        const result = asOf(qualifying, reference, applied);
        if (result.completion <= reference) {
          const held =
            reference > lastRecorded
              ? lastPermission
              : episodeOn(timeline, reference);
          if (!endsOn || !held || endsOn(held))
            return underSection3C(applied) ?? result;
          ends = false;
        }
        completion = result.completion;
      }
      // Between recorded changes the completion date is stable. Recheck
      // each reference during travel, when the number of absent days changes.
      // A period complete in another permission than `endsOn` waits for the
      // next change of permission.
      const change = referenceChanges.find((day) => day > reference);
      reference = !ends
        ? (change ?? addDays(lastReference, 1))
        : absences.some((a) => a.from <= reference && reference < a.to)
          ? addDays(reference, 1)
          : completion && change
            ? earlier(completion, change)
            : (completion ?? change ?? addDays(reference, 1));
      // CR 3.2 fixed windows have to be recalculated for the next filing.
      if (!fixedWindowsMatter) firstPossibleReference = reference;
    }
    if (
      lastReference === lastRecorded &&
      firstPossibleReference > lastRecorded
    ) {
      applied = addDays(lastRecorded, 1);
      continue;
    }
    applied = later(
      addDays(applied, 1),
      addDays(firstPossibleReference, -advance),
    );
  }
  return (
    underSection3C() ?? {
      ...asOf(run, application, application),
      applicationDate: undefined,
    }
  );
}
