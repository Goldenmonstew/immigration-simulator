import {
  evaluateNewZealand,
  evaluateNewZealandFull,
  type CountryPathway,
  type CountryResult,
  type NzFullRequest,
  type NzRequest,
} from '@uk-immigration/engine';
import { addMonths } from '../../calendar';
import type { EvaluationAdapter } from '../../content-pack';
import type { GameState, IsoDate, Locale, Progress } from '../../model';
import { nzBalance as b } from './balance';

/** The assessed answers, as the New Zealand questionnaire stores them. */
export type NzTimeline = Omit<
  NzFullRequest,
  'simulationDate' | 'locale' | 'trips'
> &
  Pick<NzRequest, 'dateOfBirth' | 'firstArrival' | 'residentVisa' | 'trips'> & {
    /** The last travel day printed on the resident visa. */
    travelConditionsEnd: IsoDate;
    /**
     * The day an application went in at a counter in town. The engine reads
     * the simulation date as the filing date, so the story's last assessment
     * is made on that day. Not a questionnaire answer.
     */
    filedOn?: IsoDate;
  };
export type NzFestival = 'waitangi' | 'pasifika' | 'matariki' | 'ap-show';
export type NzState = GameState<NzTimeline, CountryResult, NzFestival>;
/** Progress columns: the permanent resident visa and citizenship by grant. */
export type NzColumn = 'prv' | 'cit';
/**
 * The engine's statuses, plus two for the bars only. Before an application
 * goes in its fee is unpaid, so the result page shows the pathway as not met;
 * the bar says what is left once the fee is paid with the application: the
 * time requirement (`TIME_ONLY`), or nothing (`READY_TO_FILE`).
 */
export type NzOutcome =
  CountryPathway['status'] | 'TIME_ONLY' | 'READY_TO_FILE';
/** The game has no effects of its own; the core's town effects suffice. */
export type NzEffect = never;

/** The pathways the game follows, as the questionnaire's goals select them. */
export const nzPathways: Record<NzColumn, string> = {
  prv: 'NZ-PRV',
  cit: 'NZ-CITIZENSHIP',
};

export const pathwayOf = (result: CountryResult, column: NzColumn) =>
  result.columns[0]?.pathways.find(({ id }) => id === nzPathways[column]);

export const travelEnd = (state: { timeline: NzTimeline }) =>
  state.timeline.travelConditionsEnd;

/** Months from the day being played to the end of the travel conditions. */
function visaMonthsLeft(state: NzState): number {
  const to = travelEnd(state);
  const today = state.day.date;
  if (to < today) return 0;
  let months = 0;
  while (addMonths(today, months + 1) <= to) months++;
  return months;
}

/**
 * The day the game shows its assessment for: the day an application went
 * in, else the day being played (the quarter's start until its first day).
 * The engine reads the simulation date as the filing date, and rolling
 * presence years can be met one day and not the next (SRC-072 RV2.5), so the
 * bars, their gaps, the counters and the ending link all read this day.
 */
export const assessedOn = (state: {
  date: IsoDate;
  timeline: NzTimeline;
  day?: { date: IsoDate };
}) =>
  state.timeline.filedOn ??
  (state.day && state.day.date > state.date ? state.day.date : state.date);

/** Both characters hold ordinary resident visas granted through their story. */
export function gameAnswers(timeline: NzTimeline): Omit<NzTimeline, 'filedOn'> {
  const answers = { ...timeline };
  delete answers.filedOn;
  return {
    ...answers,
    resident: {
      ...answers.resident,
      prv: { ...answers.resident?.prv, australianPrvBasis: 'other' },
    },
  };
}

/** The answers as an application reads them: its fee paid with it. */
const withFee = (timeline: NzTimeline): NzTimeline => ({
  ...timeline,
  common: { ...timeline.common, requiredFeePaid: true },
});

/**
 * Presence alone, from the engine's time core: the full assessment gives no
 * date while other conditions are open (citizenship waits on PD-224).
 */
export const timeProjection = (
  state: Pick<NzState, 'timeline' | 'date' | 'day'>,
) =>
  evaluateNewZealand({
    ...gameAnswers(state.timeline),
    simulationDate: assessedOn(state),
  }).pathways;

function progress(state: NzState): Progress<NzColumn, NzOutcome> {
  const time = timeProjection(state);
  const filed = filingToday(state);
  const start = Date.parse(state.timeline.residentVisa.granted);
  const entry = (column: NzColumn) => {
    const pathway = pathwayOf(currentResult(state), column);
    if (!pathway) return { outcome: 'UNKNOWN' as const, percent: 0 };
    // The label is the pathway's outcome, as the result page shows it, unless
    // only the fee paid with the application stands between the two.
    const asFiled = pathwayOf(filed, column);
    const outcome: NzOutcome =
      pathway.status === asFiled?.status
        ? pathway.status
        : asFiled?.status === 'FUTURE'
          ? 'TIME_ONLY'
          : asFiled?.status === 'MET'
            ? 'READY_TO_FILE'
            : pathway.status;
    const date =
      outcome === 'TIME_ONLY'
        ? asFiled?.earliestDate
        : outcome === 'FUTURE'
          ? pathway.earliestDate
          : undefined;
    const presence = time.find(({ id }) => id === pathway.id);
    const met = outcome === 'MET' || outcome === 'READY_TO_FILE';
    // The shared bars draw only with a date: the label's, the day the
    // pathway was met, or, while it has neither, its presence count's. Labels
    // without a date in their wording leave it out.
    const shown =
      date ?? (met ? asFiled?.earliestDate : presence?.earliestDate);
    const label = { outcome, ...(shown && { earliestDate: shown }) };
    if (met) return { ...label, percent: 100 };
    // The bar fills towards that date, or the presence projection's.
    const target =
      date ??
      (presence?.status === 'FUTURE' ? presence.earliestDate : undefined);
    if (target) {
      const elapsed =
        (Date.parse(assessedOn(state)) - start) / (Date.parse(target) - start);
      // Rounded down: a day short is not a full bar.
      return {
        ...label,
        percent: Math.floor(Math.max(0, Math.min(100, elapsed * 100))),
      };
    }
    return { ...label, percent: presence?.status === 'MET' ? 100 : 0 };
  };
  return { prv: entry('prv'), cit: entry('cit') };
}

const promotions = (state: NzState) =>
  state.flags.filter((flag) => /^promotion-\d+$/.test(flag)).length;

export const nzRules: EvaluationAdapter<
  NzTimeline,
  CountryResult,
  NzEffect,
  NzColumn,
  NzOutcome,
  NzFestival
> = {
  // The engine assesses all ten pathways; keep the two the game follows.
  // The shared game asks on the quarter's first day (see currentResult).
  evaluate({ date, timeline, locale }) {
    const result = evaluateNewZealandFull({
      ...gameAnswers(timeline),
      simulationDate: timeline.filedOn ?? date,
      locale,
    });
    for (const column of result.columns)
      column.pathways = column.pathways.filter(({ id }) =>
        Object.values(nzPathways).includes(id),
      );
    return result;
  },
  progress,
  route: (state) => state.timeline.residentVisa.category,
  visaMonthsLeft,
  // RV1.5: the resident visa expires if its holder is overseas when the
  // travel conditions end, so every trip must be back by then.
  canTravel: (state, through) => through <= travelEnd(state),
  recordAbsence(state, trip) {
    state.timeline.trips.push({ departed: trip.from, returned: trip.to });
  },
  // Whole dollars each quarter.
  earnings: (state) =>
    Math.round(
      ((b.salaries[state.characterId] ?? 0) *
        b.promotionMultiplier ** promotions(state)) /
        b.quartersPerYear,
    ) * b.quartersPerYear,
  // The core records the promotion flag that `earnings` counts.
  promote: () => true,
};

// A screen asks for the same day's assessment many times; keep the last few.
const results = new Map<string, CountryResult>();
function resultOn(timeline: NzTimeline, date: IsoDate, locale: Locale) {
  const key = JSON.stringify([date, locale, timeline]);
  let result = results.get(key);
  if (!result) {
    if (results.size >= 16) results.clear();
    result = nzRules.evaluate({ date, timeline, locale });
    results.set(key, result);
  }
  return result;
}

/** The assessment for the day being played (see assessedOn). */
export const currentResult = (state: NzState) =>
  resultOn(state.timeline, assessedOn(state), state.locale);

/** The same day's assessment for an application lodged with its fee. */
export const filingToday = (state: NzState) =>
  resultOn(withFee(state.timeline), assessedOn(state), state.locale);
