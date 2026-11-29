import {
  DE_PROCEDURE_CHECKS,
  evaluateGermanyFull,
  type CountryPathway,
  type CountryResult,
  type DeFullRequest,
  type DeFullRoute,
} from '@uk-immigration/engine';
import { germanyFull2026_11 } from '@uk-immigration/policy-data';
import { addDays, addMonths, firstWeekday } from '../../calendar';
import type { EvaluationAdapter } from '../../content-pack';
import type { GameState, IsoDate, Progress } from '../../model';
import { deBalance as b } from './balance';

type Full = Omit<DeFullRequest, 'simulationDate' | 'locale'>;
type Mobility = NonNullable<Full['mobility']>;
type TitleReview = NonNullable<Mobility['titles']>[number];
type Permit = NonNullable<Full['permits']>[number];

/** The assessed answers, as the Germany questionnaire stores them. */
export type DeTimeline = Full & {
  routes: DeFullRoute[];
  firstEntry: IsoDate;
  permits: Permit[];
  trips: NonNullable<Full['trips']>;
  common: NonNullable<Full['common']>;
  settlement: NonNullable<Full['settlement']>;
  mobility: Mobility & { titles: TitleReview[] };
  citizenship: NonNullable<Full['citizenship']>;
  fees: NonNullable<Full['fees']>;
};
export type DeFestival =
  'weihnachtsmarkt' | 'maifest' | 'fete-de-la-musique' | 'st-martin';
export type DeState = GameState<DeTimeline, CountryResult, DeFestival>;
/** Progress columns: the character's settlement and naturalisation routes. */
export type DeColumn = 'settle' | 'nat';
export type DeOutcome = CountryPathway['status'];

export type DeEffect =
  /** The B1 certificate from the in-game exam. */
  | { type: 'german' }
  /** The Leben in Deutschland test with this many correct answers. */
  | { type: 'orientationTest'; correct: number }
  /**
   * A Blue Card extension applied for before the card ends: only the filing
   * is recorded, and the card is deemed to continue until the decision
   * (SRC-100 § 81 Abs. 4). The game does not decide the application.
   */
  | { type: 'extension' }
  /** A quarter of Blue Card employment with contributions, less months abroad. */
  | { type: 'payroll' }
  | { type: 'salary'; annualEur: number };

const values = germanyFull2026_11.values;
const naturalisationRoutes: readonly DeFullRoute[] = [
  'R07',
  'R08',
  'R16',
  'R17',
];

export function pathwayOf(
  result: CountryResult,
  timeline: DeTimeline,
  column: DeColumn,
) {
  const route = timeline.routes.find(
    (id) => naturalisationRoutes.includes(id) === (column === 'nat'),
  );
  return result.columns[0]?.pathways.find(({ id }) => id === `DE-${route}`);
}

/** The permit held on a date: the latest one issued by then. */
export const currentPermit = (state: {
  timeline: DeTimeline;
  date: IsoDate;
}): Permit =>
  state.timeline.permits
    .filter((permit) => permit.from <= state.date)
    .sort((a, c) => c.from.localeCompare(a.from))[0];

/** The document review for the permit held on a date (SRC-100 § 51). */
export const currentTitle = (
  state: { timeline: DeTimeline; date: IsoDate },
  date = state.date,
): TitleReview => {
  const permit = currentPermit({ ...state, date });
  return state.timeline.mobility.titles.find(
    (title) => title.from === permit.from,
  )!;
};

/** A timely extension application is waiting for a decision. */
export const extensionPending = (state: {
  timeline: DeTimeline;
  date: IsoDate;
}) => !!currentPermit(state).renewing;

/** Months to the end of the current permit, rounded down. */
function visaMonthsLeft(state: DeState): number {
  const to = currentPermit(state).to;
  if (!to || to < state.date) return 0;
  let months = 0;
  while (addMonths(state.date, months + 1) <= to) months++;
  return months;
}

/**
 * The timeline as it stood on the assessment date. An extension application
 * carries the day it was filed, after the quarter's first day, so it joins
 * the assessment in the next quarter, as trips do on return.
 */
export function timelineOn(timeline: DeTimeline, date: IsoDate): DeTimeline {
  const filedOn = timeline.mobility.blueCard?.applicationOn;
  if (!filedOn || filedOn <= date) return timeline;
  const unfiled = structuredClone(timeline);
  delete unfiled.mobility.blueCard!.applicationOn;
  for (const permit of unfiled.permits) delete permit.renewing;
  for (const title of unfiled.mobility.titles) delete title.continuingUnder81;
  return unfiled;
}

/**
 * Saves made before the livelihood question changed record the livelihood
 * as confirmed. The office has not assessed it, as when a new game starts
 * (PD-341), so a continued save assesses and shares as a new one does.
 * Saves made before the § 35a question (SRC-101) lack its answer; the
 * characters have no withdrawal or finding, as in a new game.
 */
export function restoreTimeline(_id: string, timeline: DeTimeline): DeTimeline {
  let restored = timeline;
  if (!restored.citizenship.naturalisationBar)
    restored = {
      ...restored,
      citizenship: {
        ...restored.citizenship,
        naturalisationBar: { kind: 'none' },
      },
    };
  if (!('livelihoodConfirmed' in restored.common)) return restored;
  const common = { ...restored.common };
  delete common.livelihoodConfirmed;
  common.livelihoodAuthority ??= 'pending';
  return { ...restored, common };
}

/**
 * The engine's projected date for the time conditions. It is the earliest
 * date of a pathway that only waits for time, and otherwise appears in the
 * pathway summary (`按现有记录测算的时间条件日期为 …`).
 */
export const timeDate = (pathway?: CountryPathway) =>
  pathway?.earliestDate ?? pathway?.summary?.match(/\d{4}-\d{2}-\d{2}/)?.[0];

function progress(state: DeState): Progress<DeColumn, DeOutcome> {
  const start = Date.parse(state.timeline.firstEntry);
  const entry = (column: DeColumn) => {
    const pathway = pathwayOf(state.result, state.timeline, column);
    const date = timeDate(pathway);
    const target = date && Date.parse(date);
    const percent =
      pathway?.status === 'MET' || !!officePending(state, column)
        ? 100
        : target && target > start
          ? ((Date.parse(state.date) - start) / (target - start)) * 100
          : 0;
    return {
      outcome: pathway?.status ?? 'UNKNOWN',
      ...(date && { earliestDate: date }),
      percent: Math.round(Math.max(0, Math.min(100, percent))),
    };
  };
  return { settle: entry('settle'), nat: entry('nat') };
}

/**
 * Unpaid months that home visits take from the period [from, to), counting a
 * trip under way. A trip is unpaid for its own length in whole months (a
 * three-month visit is three months), and each of those months is settled in
 * the period that holds the day it ends (for the last, the day back), so a
 * month ending on a quarter's first day is that quarter's. Pay and the Blue
 * Card employment months use the same result.
 */
function monthsAbroad(state: DeState, from: IsoDate, to: IsoDate) {
  const trips = [
    ...state.timeline.trips.map((trip) => [trip.departed, trip.returned]),
    ...(state.trip ? [[state.trip.from, state.trip.to]] : []),
  ];
  let months = 0;
  for (const [departed, returned] of trips)
    for (let k = 1; addMonths(departed, k) <= returned; k++) {
      const end = addMonths(departed, k);
      if (end >= from && end < to) months++;
    }
  return months;
}

/**
 * The checks the authority confirms when an application is made, if they are
 * all that is open. For settlement: the household livelihood, which the
 * office assesses and the game has no full household budget for (PD-341), the
 * local housing standard, for which the game has no local figure (PD-348),
 * and the Blue Card pay check for a year
 * whose salary threshold is not yet in the parameter table (PD-350). For
 * naturalisation, while an extension is pending: DE-C55. The waiting period
 * counts as lawful residence; whether the § 81 Abs. 4 continuation alone
 * meets the title requirement of StAG § 10 Abs. 1 Satz 1 Nr. 2 on the day
 * is disputed (PD-124). The game does not assume that is the only reason.
 */
export function officePending(
  state: DeState,
  column: DeColumn = 'settle',
): string[] | undefined {
  const pathway = pathwayOf(state.result, state.timeline, column);
  if (pathway?.status !== 'UNKNOWN') return;
  const office =
    column === 'nat'
      ? extensionPending(state)
        ? ['DE-C55']
        : []
      : [
          'DE-C03',
          'DE-C10',
          ...(state.date.slice(0, 4) in values.blueCardStandardPay.value
            ? []
            : ['DE-C21-pay']),
        ];
  const open = pathway.checks.filter(
    (check) =>
      check.status !== 'MET' &&
      !DE_PROCEDURE_CHECKS.has(check.id) &&
      !/^DE-C(6[5-9]|7[01])(-|$)/.test(check.id),
  );
  if (!open.length || open.some((check) => !office.includes(check.id))) return;
  return open.map((check) => check.id);
}

export const deRules: EvaluationAdapter<
  DeTimeline,
  CountryResult,
  DeEffect,
  DeColumn,
  DeOutcome,
  DeFestival
> = {
  evaluate: ({ date, timeline, locale }) =>
    evaluateGermanyFull({
      ...timelineOn(timeline, date),
      simulationDate: date,
      locale,
    }),
  progress,
  route: (state) => state.timeline.routes[0],
  visaMonthsLeft,
  // Play resumes at the first quarter start on or after the return. Until an
  // application is in, that quarter's workday, when the Ausländerbehörde is
  // open, must still fall before the card ends.
  canTravel: (state, through) => {
    const to = currentPermit(state).to;
    if (!to || through > to) return false;
    if (extensionPending(state)) return true;
    let back = state.date;
    while (back < through) back = addMonths(back, b.monthsPerQuarter);
    return firstWeekday(addDays(back, 7), 2) <= to;
  },
  // A home visit is an ordinary, temporary absence: no other ground for the
  // permit to lapse, and back within the ordinary period (SRC-100 § 51 Abs. 1 Nr. 6–7).
  recordAbsence(state, trip) {
    state.timeline.trips.push({ departed: trip.from, returned: trip.to });
    currentTitle(state, trip.from).trips!.push({
      departed: trip.from,
      returned: trip.to,
      nonTemporary: false,
      exception: 'none',
    });
  },
  // Called at the quarter's end. Home visits are unpaid leave: the quarter's
  // pay drops by the trip months settled in it, as the employment months do.
  earnings(state) {
    const card = state.timeline.mobility.blueCard;
    const raises = state.flags.filter((flag) =>
      /^promotion-\d+$/.test(flag),
    ).length;
    const annual =
      card?.countableAnnualGross ??
      (b.salary[state.characterId] ?? 0) * b.promotionMultiplier ** raises;
    const away = monthsAbroad(
      state,
      state.date,
      addMonths(state.date, b.monthsPerQuarter),
    );
    return (
      (annual * Math.max(0, b.monthsPerQuarter - away)) / b.monthsPerQuarter
    );
  },
  promote(state, multiplier) {
    const card = state.timeline.mobility.blueCard;
    if (card?.countableAnnualGross)
      card.countableAnnualGross = Math.round(
        card.countableAnnualGross * multiplier,
      );
    return true;
  },
  // A lapse without a timely extension application ends this story. The
  // ending's assessment shows it: no current card, title or lawful residence.
  expired(state) {
    const to = currentPermit(state).to;
    if (!to || to >= state.date || extensionPending(state)) return false;
    const card = state.timeline.mobility.blueCard;
    if (card) card.cardHeldAtDecision = false;
    currentTitle(state).continuingUnder81 = false;
    state.timeline.citizenship.lawfulHabitualResidence = false;
    return true;
  },
  applyEffect(state, effect, { setFlags }) {
    const { common, citizenship } = state.timeline;
    switch (effect.type) {
      case 'german':
        common.provenGerman = 'B1';
        citizenship.germanEvidence = 'B1';
        setFlags(state, ['german-b1', 'quarter-exam-passed']);
        return true;
      case 'orientationTest': {
        const best = Math.max(effect.correct, common.orientationScore ?? 0);
        common.orientationScore = best;
        citizenship.knowledge = { kind: 'lid', correct: best };
        setFlags(state, ['orientation-test']);
        return true;
      }
      case 'extension': {
        currentPermit(state).renewing = true;
        currentTitle(state).continuingUnder81 = true;
        state.timeline.mobility.blueCard!.applicationOn = state.day.date;
        setFlags(state, ['extension-filed', 'quarter-visa-renewed']);
        return true;
      }
      case 'payroll': {
        const card = state.timeline.mobility.blueCard;
        if (!card) return false;
        const end = addMonths(state.date, b.monthsPerQuarter);
        const away = monthsAbroad(state, state.date, end);
        state.timeline.blueCardEmploymentMonths =
          (state.timeline.blueCardEmploymentMonths ?? 0) +
          Math.max(0, b.monthsPerQuarter - away);
        return true;
      }
      // A raise in force from this quarter, which is assessed from its first
      // day and paid at its end: the letter's figure, unless promotions
      // already pay more.
      case 'salary': {
        const card = state.timeline.mobility.blueCard;
        if (card)
          card.countableAnnualGross = Math.max(
            card.countableAnnualGross ?? 0,
            effect.annualEur,
          );
        return true;
      }
    }
  },
};
