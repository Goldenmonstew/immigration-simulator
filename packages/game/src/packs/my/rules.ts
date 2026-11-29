import {
  evaluateMalaysiaFull,
  type CountryResult,
  type MyFullRequest,
  type MyPassPeriod,
  type MyPathwayId,
  type MyTrip,
  type PilotStatus,
} from '@uk-immigration/engine';
import { malaysiaFull2026_11 } from '@uk-immigration/policy-data';
import { addDays, addMonths, firstWeekday } from '../../calendar';
import type { EvaluationAdapter } from '../../content-pack';
import type { GameState, IsoDate, Progress } from '../../model';
import { myBalance as b } from './balance';

/** The answers the engine reads, without the evaluation date and locale. */
export type MyRequest = Omit<
  MyFullRequest,
  'simulationDate' | 'locale' | 'applicationDate'
>;

/**
 * Facts the player changes on a given day. They join the assessment from
 * that day: a quarter's assessment is dated its first day, so something done
 * mid-quarter counts from the next quarter, as trips do on return.
 */
export type MyRecord =
  /** A Malaysian income tax return filed for a tax year. */
  | { kind: 'tax-filed'; on: IsoDate; year: number }
  /** That year's tax settled after the return. */
  | { kind: 'tax-paid'; on: IsoDate; year: number }
  /** A citizen agreed to give their MyKad copy as a referee. */
  | { kind: 'referee'; on: IsoDate; npc: string }
  /** A citizen agreed to sponsor the permanent residence application. */
  | { kind: 'sponsor'; on: IsoDate }
  | { kind: 'salary'; on: IsoDate; rm: number }
  /** The community class's Malay conversation test. */
  | { kind: 'malay'; on: IsoDate };

/** The assessed answers, as the Malaysian questionnaire sends them. */
export type MyTimeline = Omit<MyRequest, 'pathways' | 'passes' | 'trips'> & {
  /** The permanent residence route first, then the long-term pass. */
  pathways: [MyPathwayId, MyPathwayId];
  passes: MyPassPeriod[];
  trips: MyTrip[];
  records: MyRecord[];
};
export type MyFestival = 'new-year' | 'labour-day' | 'merdeka' | 'malaysia-day';
export type MyState = GameState<MyTimeline, CountryResult, MyFestival>;
/** Progress columns: permanent residence and the long-term pass. */
export type MyColumn = 'pr' | 'pass';
/**
 * READY: only checks the authorities make in each case are still open.
 * FUTURE_RENEWAL: the time requirement's date assumes the pass is renewed
 * without a break, which the game does not grant.
 */
export type MyOutcome = PilotStatus | 'READY' | 'FUTURE_RENEWAL';

export type MyEffect =
  | { type: 'taxReturn' }
  | { type: 'taxPayment' }
  | { type: 'referee'; npc: string }
  | { type: 'sponsor' }
  | { type: 'salary'; rm: number }
  | { type: 'malayTest' }
  /** A renewal filed; the office's decision is not simulated. */
  | { type: 'renewal' };

export const values = malaysiaFull2026_11.values;

/**
 * The most recent tax years paid without a gap (RP-T asks for the last
 * years, SRC-525). Counting starts from last year, or from the year before
 * while last year's return is still to come: the game has no filing deadline
 * from a source, so a missing last year does not end the run on its own.
 */
function paidYears(records: MyRecord[], date: IsoDate) {
  const paid = new Set(
    records.flatMap((item) => (item.kind === 'tax-paid' ? [item.year] : [])),
  );
  let year = Number(date.slice(0, 4)) - 1;
  if (!paid.has(year)) year--;
  let count = 0;
  while (paid.has(year - count)) count++;
  return count;
}

/** The answers as they stood on `date`, with every record made by then. */
export function requestOn(timeline: MyTimeline, date: IsoDate): MyRequest {
  const { records, ...request }: MyTimeline = structuredClone(timeline);
  const known = records.filter((item) => item.on <= date);
  if (request.rpt) request.rpt.taxYearsPaid = paidYears(known, date);
  for (const record of known)
    switch (record.kind) {
      case 'tax-filed':
        request.evidence = { ...request.evidence, malaysianTaxReturns: true };
        break;
      case 'tax-paid':
        break;
      case 'referee':
        request.citizenReferees = (request.citizenReferees ?? 0) + 1;
        break;
      case 'sponsor':
        request.was = { ...request.was, citizenSponsor: true };
        break;
      case 'salary':
        request.work = { ...request.work, basicMonthlySalaryRm: record.rm };
        break;
      case 'malay':
        request.language = { ...request.language, malay: 'moderate' };
        break;
    }
  return request;
}

/** The pass held now: the last one entered. */
export const currentPass = (state: { timeline: MyTimeline }) =>
  state.timeline.passes.at(-1)!;

export function pathwayOf(
  result: CountryResult,
  timeline: MyTimeline,
  column: MyColumn,
) {
  const id = timeline.pathways[column === 'pr' ? 0 : 1];
  return result.columns[0]?.pathways.find((pathway) => pathway.id === id);
}

/**
 * Requirements the authorities decide in each case and the game cannot
 * settle: the discretion to grant (PD-400), the prohibited-class and police
 * screening (PD-415) and, for a fully foreign national, the regulator's
 * recognition, whose form is not published (PD-408).
 */
export const authorityChecks = [
  'my.pr.discretion',
  'my.pr.prohibited-classes',
  'my.pr.field-recognition',
];

/** Every requirement is met except those the authorities decide. */
export function readyToFile(state: MyState) {
  const pathway = pathwayOf(state.result, state.timeline, 'pr');
  if (pathway?.status === 'MET') return true;
  return (
    pathway?.status === 'UNKNOWN' &&
    pathway.checks.every(
      (check) =>
        check.kind !== 'requirement' ||
        check.applicable === false ||
        check.status === 'MET' ||
        (check.status === 'UNKNOWN' && authorityChecks.includes(check.id)),
    )
  );
}

/** The day being played, or once the story is over, its ending date. */
const today = (state: MyState) => (state.ending ? state.date : state.day.date);

/** Whole months from today to the pass's last day; 0 for less than one. */
function visaMonthsLeft(state: MyState): number {
  const to = currentPass(state).to;
  const day = today(state);
  if (to < day) return 0;
  let months = 0;
  while (addMonths(day, months + 1) <= to) months++;
  return months;
}
export const passExpired = (state: MyState) =>
  currentPass(state).to < today(state);

/**
 * A quarter's one working day, as the shared calendar sets it: the first
 * Tuesday after the quarter's first week (see beginDay in game.ts).
 */
export const quarterWorkday = (quarter: IsoDate) =>
  firstWeekday(addDays(quarter, 7), 2);

function progress(state: MyState): Progress<MyColumn, MyOutcome> {
  const start = Date.parse(state.timeline.passes[0].from);
  const entry = (column: MyColumn) => {
    const pathway = pathwayOf(state.result, state.timeline, column);
    const ready = column === 'pr' && readyToFile(state);
    const earliestDate = pathway?.timeEarliestDate ?? pathway?.earliestDate;
    const target = earliestDate && Date.parse(earliestDate);
    const percent =
      pathway?.status === 'MET' || ready
        ? 100
        : target && target > start
          ? ((Date.parse(state.date) - start) / (target - start)) * 100
          : 0;
    return {
      outcome: (ready && pathway?.status !== 'MET'
        ? 'READY'
        : pathway?.timeStatus === 'FUTURE'
          ? pathway.assumptions?.length
            ? 'FUTURE_RENEWAL'
            : 'FUTURE'
          : (pathway?.status ?? 'UNKNOWN')) as MyOutcome,
      ...(earliestDate && { earliestDate }),
      percent: Math.round(Math.max(0, Math.min(100, percent))),
    };
  };
  return { pr: entry('pr'), pass: entry('pass') };
}

/** The basic monthly salary on this quarter’s first day. */
function salaryOn(state: MyState) {
  return requestOn(state.timeline, state.date).work?.basicMonthlySalaryRm;
}

export const myRules: EvaluationAdapter<
  MyTimeline,
  CountryResult,
  MyEffect,
  MyColumn,
  MyOutcome,
  MyFestival
> = {
  evaluate: ({ date, timeline, locale }) =>
    evaluateMalaysiaFull({
      ...requestOn(timeline, date),
      simulationDate: date,
      locale,
    }),
  progress,
  route: (state) => state.timeline.pathways[0],
  visaMonthsLeft,
  // The pass must still be valid on the way back. A trip also lasts until the
  // first quarter that starts on or after the return day, so that quarter's
  // one workday must fall within the pass too, or no day is left to file a
  // renewal or the permanent residence application while it is valid.
  canTravel: (state, through) => {
    const to = currentPass(state).to;
    if (through > to) return false;
    let back = state.date;
    while (back < through) back = addMonths(back, b.monthsPerQuarter);
    return quarterWorkday(back) <= to;
  },
  recordAbsence(state, trip) {
    state.timeline.trips.push({
      departed: trip.from,
      returned: trip.to,
      reason: 'other',
    });
  },
  earnings: (state) =>
    (salaryOn(state) ?? 0) * 12 + (b.householdIncome[state.characterId] ?? 0),
  // A promotion raises the basic salary from the next quarter.
  promote(state, multiplier) {
    const salary = requestOn(state.timeline, '9999-12-31').work
      ?.basicMonthlySalaryRm;
    if (salary === undefined) return false;
    state.timeline.records.push({
      kind: 'salary',
      on: addMonths(state.date, b.monthsPerQuarter),
      rm: Math.round(salary * multiplier),
    });
    return true;
  },
  // Passes are recorded with their last day, so a lapse needs no change to
  // the timeline: no pass covers the days after it. A renewal filed in time
  // is neither assumed granted nor treated as a lapse: no source says whether
  // the old pass holds meanwhile, so the story stops on the pass's last day,
  // the last day the facts are known, with the decision pending.
  expired(state) {
    const { to } = currentPass(state);
    if (to >= state.date) return false;
    if (!state.flags.includes('renewal-filed')) return true;
    state.date = to;
    return 'decision-pending';
  },
  applyEffect(state, effect, { setFlags }) {
    const on = state.day.date;
    const records = state.timeline.records;
    switch (effect.type) {
      case 'taxReturn': {
        const year = Number(on.slice(0, 4)) - 1;
        records.push({ kind: 'tax-filed', on, year });
        setFlags(state, [`tax-filed-${year}`]);
        return true;
      }
      case 'taxPayment': {
        const year = Number(on.slice(0, 4)) - 1;
        records.push({ kind: 'tax-paid', on, year });
        setFlags(state, [`tax-paid-${year}`]);
        return true;
      }
      case 'referee':
        records.push({ kind: 'referee', on, npc: effect.npc });
        setFlags(state, [`referee-${effect.npc}`]);
        return true;
      case 'sponsor':
        records.push({ kind: 'sponsor', on });
        setFlags(state, ['pr-sponsor']);
        return true;
      // The review letter raises pay from the next quarter.
      case 'salary':
        records.push({
          kind: 'salary',
          on: addMonths(state.date, b.monthsPerQuarter),
          rm: effect.rm,
        });
        return true;
      case 'malayTest':
        records.push({ kind: 'malay', on });
        setFlags(state, ['malay-passed', 'quarter-exam-passed']);
        return true;
      case 'renewal':
        setFlags(state, ['renewal-filed']);
        return true;
    }
  },
};
