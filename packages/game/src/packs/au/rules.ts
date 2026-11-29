import {
  evaluateAustralia,
  evaluateAustraliaFull,
  type AuFullRequest,
  type AuTrip,
  type AuVisa,
  type CountryPathway,
  type CountryResult,
} from '@uk-immigration/engine';
import { auRegionalParameters } from '@uk-immigration/policy-data';
import { addDays, addMonths, firstWeekday } from '../../calendar';
import type { EvaluationAdapter } from '../../content-pack';
import type { GameState, IsoDate, Locale, Progress } from '../../model';
import { auBalance as b } from './balance';

/** The permanent residence route each character is assessed on. */
export type AuRoute = 'AU-191' | 'AU-191-HK';
/** The assessed answers, as the Australian questionnaire stores them. */
export type AuTimeline = Omit<
  AuFullRequest,
  | 'simulationDate'
  | 'locale'
  | 'pathway'
  | 'visas'
  | 'trips'
  | 'regional'
  | 'publicInterest'
> & {
  pathway: AuRoute;
  /** The current temporary visa is the last entry. */
  visas: AuVisa[];
  trips: AuTrip[];
  regional: NonNullable<AuFullRequest['regional']>;
  publicInterest: NonNullable<AuFullRequest['publicInterest']>;
  /** What the player did in the game, by day; not a questionnaire answer. */
  records: AuRecords;
};
/**
 * Evidence the player gathers in the game. Like the other countries' games,
 * what is done during a quarter joins the assessment from the next quarter.
 */
export interface AuRecords {
  /** Tax returns lodged in the game: the income year and the day lodged. */
  notices: { year: number; lodged: IsoDate }[];
  /** The day police certificates were applied for; they arrive later. */
  police?: IsoDate;
  /** The day of the visa medical; Home Affairs assesses the result. */
  medical?: IsoDate;
  /** The day the 191 went in. */
  lodged?: IsoDate;
  /** Moves the player did not choose, and the day each was reported (8578). */
  addresses: { moved: IsoDate; notified: IsoDate }[];
}
/** The questionnaire's answers, as the result page reads them. */
export type AuAnswers = Omit<AuTimeline, 'records'>;
export type AuFestival =
  'australia-day' | 'anzac-day' | 'footy-final' | 'show-day';
export type AuState = GameState<AuTimeline, CountryResult, AuFestival>;
/** One progress column: the character's permanent residence route. */
export type AuColumn = 'pr';
export type AuOutcome = CountryPathway['status'];

export type AuEffect =
  /** Lodge the last income year's tax return; its notice follows. */
  | { type: 'taxReturn' }
  /** The visa medical: done, with the result for Home Affairs to assess. */
  | { type: 'health' }
  /** Police certificates applied for; they arrive by the next quarter. */
  | { type: 'police' };

export const pathwayOf = (result: CountryResult) =>
  result.columns[0]?.pathways[0];
export const currentVisa = (state: { timeline: AuTimeline }) =>
  state.timeline.visas.at(-1)!;

/**
 * The income year that ended most recently before `date`, named by the year
 * it ends in (SRC-200 191.111 "income year").
 */
export function lastIncomeYear(date: IsoDate): number {
  const year = Number(date.slice(0, 4));
  return `${year}-${auRegionalParameters.incomeYearEnd.value}` < date
    ? year
    : year - 1;
}

/**
 * The answers as they stand at a quarter's start: the game's records count
 * once done before it.
 */
export function answersAt(
  { records, ...timeline }: AuTimeline,
  quarterStart: IsoDate,
): AuAnswers {
  const answers = structuredClone(timeline);
  if (records.police && records.police < quarterStart)
    answers.publicInterest.policeDocuments = 'supplied';
  const years = records.notices
    .filter(({ lodged }) => lodged < quarterStart)
    .map(({ year }) => year);
  if (years.length)
    answers.regional.assessmentYears = [
      ...new Set([...(answers.regional.assessmentYears ?? []), ...years]),
    ].sort((a, b) => a - b);
  return answers;
}

/** Every income year with a notice, received or still to come. */
export const noticeYears = ({ regional, records }: AuTimeline) => [
  ...(regional.assessmentYears ?? []),
  ...records.notices.map(({ year }) => year),
];

/** What an assessment reads: a saved game, or a new one before its first day. */
type Assessed = {
  date: IsoDate;
  timeline: AuTimeline;
  locale: Locale;
  day?: { date: IsoDate };
};

/**
 * The date the game assesses on. Like the shared game, the quarter's start,
 * unless the current visa has ended before the day being played: then the
 * lapse counts from that day, so a festival after the visa's end date does
 * not show the visa or the route as still in effect. A lodged 191 is
 * assessed on the day it went in.
 */
export function assessedOn(state: Omit<Assessed, 'locale'>): IsoDate {
  const { lodged } = state.timeline.records;
  if (lodged) return lodged;
  const day = state.day?.date;
  return day && day > state.date && currentVisa(state).to! < day
    ? day
    : state.date;
}

/** The assessment on a given day, with the evidence held at the quarter's start. */
export const resultOn = (state: Assessed, date: IsoDate) =>
  evaluateAustraliaFull({
    ...answersAt(state.timeline, state.date),
    simulationDate: date,
    locale: state.locale,
  });

const evaluate = (state: Assessed) => resultOn(state, assessedOn(state));

/**
 * The day the service centre and the progress detail assess on: the day
 * being played, or the assessment date if that is later (a quarter that has
 * just begun, or the day a 191 went in).
 */
export const assessedToday = (state: AuState): IsoDate =>
  [assessedOn(state), state.day.date].sort().at(-1)!;

/** The assessment for the day being played. */
export const currentResult = (state: AuState): CountryResult =>
  assessedOn(state) === state.date ? state.result : evaluate(state);

/** The time requirement alone, from the time engine the full engine reuses. */
export function timeDate(
  state: AuState,
  date = assessedOn(state),
): IsoDate | undefined {
  const { timeline } = state;
  return evaluateAustralia({
    simulationDate: date,
    dateOfBirth: timeline.dateOfBirth!,
    firstArrival: timeline.firstArrival,
    visas: timeline.visas,
    trips: timeline.trips,
    ...(timeline.pathway === 'AU-191-HK' && {
      hongKong: {
        regionalSince: timeline.regional.hongKongOnlySince ?? undefined,
      },
    }),
  }).pathways.find((pathway) => pathway.id === timeline.pathway)?.earliestDate;
}

/** Months from the day being played to the end of the current visa, rounded down. */
function visaMonthsLeft(state: AuState): number {
  const to = currentVisa(state).to;
  const today = state.day.date;
  if (!to || to < today) return 0;
  let months = 0;
  while (addMonths(today, months + 1) <= to) months++;
  return months;
}

/**
 * The first workday after a trip ending on `through`. The shared game brings
 * the player home at the first quarter start on or after the return date and
 * plays that quarter from its workday, the first Tuesday after its first week
 * (game.ts beginDay); the government service centre opens only on workdays.
 */
export function workdayAfter(state: AuState, through: IsoDate): IsoDate {
  let quarter = state.date;
  while (quarter < through) quarter = addMonths(quarter, b.monthsPerQuarter);
  return firstWeekday(addDays(quarter, 7), 2);
}

function progress(state: AuState): Progress<AuColumn, AuOutcome> {
  const pathway = pathwayOf(currentResult(state));
  const start = Date.parse(currentVisa(state).from);
  const earliestDate = pathway?.earliestDate ?? timeDate(state);
  const target = earliestDate && Date.parse(earliestDate);
  const percent =
    pathway?.status === 'MET'
      ? 100
      : target && target > start
        ? ((Date.parse(assessedOn(state)) - start) / (target - start)) * 100
        : 0;
  return {
    pr: {
      outcome: pathway?.status ?? 'UNKNOWN',
      ...(earliestDate && { earliestDate }),
      percent: Math.round(Math.max(0, Math.min(100, percent))),
    },
  };
}

export const auRules: EvaluationAdapter<
  AuTimeline,
  CountryResult,
  AuEffect,
  AuColumn,
  AuOutcome,
  AuFestival
> = {
  evaluate,
  progress,
  route: (state) => state.timeline.pathway,
  visaMonthsLeft,
  // Back before the visa ends, in time for a workday on which to lodge.
  canTravel: (state, through) =>
    workdayAfter(state, through) <= currentVisa(state).to!,
  recordAbsence(state, trip) {
    state.timeline.trips.push({ departed: trip.from, returned: trip.to });
  },
  // Salaries are game settings; each promotion multiplies the base once.
  earnings: (state) =>
    b.salary[state.characterId] *
    b.promotionMultiplier **
      state.flags.filter((flag) => /^promotion-\d+$/.test(flag)).length,
  promote: () => true,
  expired: (state) => currentVisa(state).to! < state.date,
  applyEffect(state, effect, { setFlags }) {
    const { records } = state.timeline;
    switch (effect.type) {
      case 'taxReturn': {
        const lodged = state.day.date;
        const year = lastIncomeYear(lodged);
        records.notices.push({ year, lodged });
        setFlags(state, [`tax-lodged-${year}`]);
        return true;
      }
      case 'health':
        records.medical = state.day.date;
        setFlags(state, ['medical-done']);
        return true;
      case 'police':
        records.police = state.day.date;
        setFlags(state, ['police-applied']);
        return true;
    }
  },
};
