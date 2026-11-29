import {
  evaluateSpain,
  evaluateSpainFull,
  type CountryResult,
  type EsFullTarget,
  type EsNationalityFacts,
  type EsNationalityRoute,
  type EsPermit,
  type EsResidenceFacts,
  type EsTrip,
} from '@uk-immigration/engine';
import { spainFull2026_11 } from '@uk-immigration/policy-data';
import { addDays, addMonths, firstWeekday } from '../../calendar';
import type { EvaluationAdapter } from '../../content-pack';
import type { GameState, IsoDate, Locale, Progress, Text } from '../../model';
import { esBalance as b } from './balance';
import { esActions, esPlaces } from './town';

const values = spainFull2026_11.values;

/** The assessed answers, as the Spanish questionnaire stores them. */
export interface EsTimeline {
  targets: EsFullTarget[];
  timeRecordsComplete: boolean;
  /** Residence permits in order; the last one is the current card. */
  permits: EsPermit[];
  trips: EsTrip[];
  route: EsNationalityRoute;
  nationality: EsNationalityFacts;
  residence: EsResidenceFacts;
  /**
   * Game only: the day each step was taken in town. The questionnaire's
   * answers take the steps done by the assessment date (see filingAnswers).
   */
  steps: {
    dele?: IsoDate;
    ccse?: IsoDate;
    /** A paid CCSE sitting failed on this day: one free retake follows. */
    ccseRetakeFrom?: IsoDate;
    papers?: IsoDate;
    moves: { movedOn: IsoDate; registeredOn?: IsoDate }[];
    /** The application that went in, and its day; it ends the story. */
    filed?: { on: IsoDate; kind: 'lt' | 'nat' };
  };
}
export type EsFestival = 'reis' | 'falles' | 'sant-joan' | 'nou-octubre';
export type EsState = GameState<EsTimeline, CountryResult, EsFestival>;
/** Progress columns: national long-term residence and nationality. */
export type EsColumn = 'lt' | 'nat';
/**
 * The engine's statuses, plus one for the nationality bar only: the residence
 * period is all that is left, besides the 790-026 fee paid with the
 * application (the result page shows this as not met).
 */
export type EsOutcome =
  CountryResult['columns'][number]['pathways'][number]['status'] | 'TIME_ONLY';

export type EsEffect =
  /** An in-game DELE A2 pass, recorded as the certificate. */
  | { type: 'dele' }
  /** An in-game CCSE pass, certified on the day of the exam. */
  | { type: 'ccse' }
  /** An in-game CCSE fail. */
  | { type: 'ccse-failed' }
  /** Foreign criminal record and birth certificate, legalised and translated. */
  | { type: 'papers' }
  /** A change of address, to register again in the padrón. */
  | { type: 'moved' }
  | { type: 'padron' }
  /** The application handed in, on the day. */
  | { type: 'filed'; kind: 'lt' | 'nat' };

const pathwayIds: Record<EsColumn, string> = {
  lt: 'ES-LONG-TERM',
  nat: 'ES-NATIONALITY',
};
export function pathwayOf(result: CountryResult, column: EsColumn) {
  return result.columns[0]?.pathways.find(
    (pathway) => pathway.id === pathwayIds[column],
  );
}

/**
 * The last day of the free CCSE retake, if the day being played falls in it:
 * a failed or missed first sitting may be retaken within
 * `nationalityCcseRetakeMonths` without a new registration (SRC-335).
 */
export function freeCcseRetake(state: EsState): IsoDate | undefined {
  const from = state.timeline.steps.ccseRetakeFrom;
  if (!from) return undefined;
  const until = addMonths(from, values.nationalityCcseRetakeMonths.value);
  return state.day.date >= from && state.day.date <= until ? until : undefined;
}

/** The current residence card: the last permit in the record. */
export const currentPermit = (state: { timeline: EsTimeline }) =>
  state.timeline.permits.at(-1)!;

/**
 * The questionnaire's answers on an assessment date: steps taken later in the
 * quarter count from the next one. The 790-026 nationality fee is paid with
 * the application (SRC-323, SRC-334), so it reads as paid only once one went
 * in, on that day.
 */
export function filingAnswers(timeline: EsTimeline, date: IsoDate) {
  const { steps, ...answers } = timeline;
  const by = (day?: IsoDate): day is IsoDate => !!day && day <= date;
  const n = answers.nationality;
  const move = steps.moves.filter(({ movedOn }) => by(movedOn)).at(-1);
  const filed = steps.filed && by(steps.filed.on) ? steps.filed : undefined;
  return {
    ...answers,
    nationality: {
      ...n,
      ...(by(steps.dele) && {
        deleEvidence: 'dele' as const,
        deleLevel: 'A2' as const,
      }),
      ...(by(steps.ccse) && {
        ccse: { verifiedPass: true, issued: steps.ccse },
      }),
      ...(by(steps.papers) && {
        criminalRecords: {
          ...n.criminalRecords,
          originRecordOrLawfulAlternative: true,
        },
      }),
      documents: {
        ...n.documents,
        ...(by(steps.papers) && {
          birthRecord: true,
          foreignDocumentFormalities: true,
        }),
        // The padrón shows the latest address only once it is registered.
        ...(move && !by(move.registeredOn) && { address: false }),
      },
      // The 790-026 goes with a nationality application only.
      ...(filed?.kind === 'nat'
        ? { feePaid: true, feePaidOn: filed.on }
        : { feePaid: false }),
    },
    // Long-term residence pays the 790-052 fee (SRC-325), charged when it goes
    // in. When that was in working days after admission is not known.
    residence:
      filed?.kind === 'lt'
        ? {
            ...answers.residence,
            fee: {
              ...answers.residence.fee,
              paid: true,
              amount: values.applicationFeeEur.value,
            },
          }
        : answers.residence,
  };
}

/**
 * The last day to file long-term residence after the card ends (SRC-083 art.
 * 184.2); a deadline on a Saturday or Sunday moves to the Monday (SRC-090 art.
 * 30.2). The game has no local holiday calendar.
 */
export function lateFilingDeadline(to: IsoDate): IsoDate {
  let day = addMonths(to, values.longTermLateMonths.value);
  while ([0, 6].includes(new Date(`${day}T00:00:00Z`).getUTCDay()))
    day = addDays(day, 1);
  return day;
}

/** What an assessment reads: a saved game, or a new one before its first day. */
type Assessed = {
  date: IsoDate;
  timeline: EsTimeline;
  locale: Locale;
  day?: { date: IsoDate };
};

/**
 * The date the game assesses on: the day the application went in; otherwise
 * the quarter's start, unless the card ran out before the day being played,
 * so the card does not show as still in effect.
 */
export function assessmentDate(state: Omit<Assessed, 'locale'>): IsoDate {
  if (state.timeline.steps.filed) return state.timeline.steps.filed.on;
  const day = state.day?.date;
  return day && day > state.date && currentPermit(state).to! < day
    ? day
    : state.date;
}

const evaluate = (input: Assessed) => {
  const date = assessmentDate(input);
  return evaluateSpainFull({
    ...filingAnswers(input.timeline, date),
    simulationDate: date,
    locale: input.locale,
  });
};

/** The assessment for the day being played. */
export const currentResult = (state: EsState): CountryResult =>
  state.timeline.steps.filed || assessmentDate(state) === state.date
    ? state.result
    : evaluate(state);

// The immigration office and the civil registry keep the same hours.
const office = esPlaces.find(({ id }) => id === 'visa')!.hours!;
const library = esPlaces.find(({ id }) => id === 'library')!.hours!;
const closes = `${Math.floor(office.closes / 60)}:${String(office.closes % 60).padStart(2, '0')}`;
const minutesOf = (id: string) => esActions.find((a) => a.id === id)!.minutes;

/**
 * Whether an application can still go in today before the office closes.
 * Long-term residence needs a cita previa first, tried once a day at the
 * library; nationality goes straight to the civil registry.
 */
function fileableToday(state: EsState, kind: 'lt' | 'nat') {
  if (!office.dayKinds!.includes(state.day.kind)) return false;
  let minute = Math.max(state.day.minute, office.opens);
  if (kind === 'lt' && !state.flags.includes('cita-booked')) {
    if (state.day.done.includes('cita-previa')) return false;
    minute = Math.max(minute, library.opens) + minutesOf('cita-previa');
  }
  return (
    minute + minutesOf(kind === 'lt' ? 'settle' : 'naturalise') <= office.closes
  );
}

/**
 * Whether this game still has an office day for an application due by
 * `deadline`. Each quarter opens the offices on its working day only (the
 * first Tuesday after its first week, game.ts beginDay): a later quarter's
 * working day may still come in time ('later'), or today is the last one,
 * with what is left to do still fitting before closing ('today'), or none is
 * left ('none').
 */
function officeDaysBefore(
  state: EsState,
  deadline: IsoDate,
  kind: 'lt' | 'nat',
) {
  const next = addMonths(state.date, b.monthsPerQuarter);
  if (firstWeekday(addDays(next, 7), 2) <= deadline) return 'later';
  return state.day.date <= deadline && fileableToday(state, kind)
    ? 'today'
    : 'none';
}

/**
 * Once the card has expired on the day being played: whether this game has
 * no chance left to file long-term residence, as the late window has ended
 * or no office day with time for an appointment and the filing is left.
 */
export function ltFilingClosed(state: EsState): boolean {
  const to = currentPermit(state).to!;
  if (to >= state.day.date) return false;
  const deadline = lateFilingDeadline(to);
  return (
    state.day.date > deadline ||
    officeDaysBefore(state, deadline, 'lt') === 'none'
  );
}

/**
 * As the card's end nears in play or has passed: what can still be filed,
 * on which of this game's days, and when the story ends otherwise (see
 * `expired`). Nothing while a later quarter still has an office day before
 * the card ends.
 */
export function cardNotice(state: EsState): Text | undefined {
  const to = currentPermit(state).to!;
  const next = addMonths(state.date, b.monthsPerQuarter);
  if (to >= state.day.date) {
    const days = officeDaysBefore(state, to, 'nat');
    if (days === 'later') return undefined;
    let endsOn = next;
    while (endsOn <= to) endsOn = addMonths(endsOn, b.monthsPerQuarter);
    const lt = {
      zhCN: `${endsOn} 时长期居留若还不满足条件，故事会以居留卡过期收场。`,
      en: `If long-term residence is still not met on ${endsOn}, the story ends then with the lapsed card.`,
    };
    return days === 'today'
      ? {
          zhCN: `居留卡 ${to} 到期，今天是到期前本局最后一个外国人办公室和民事登记处开门的工作日（${closes} 关门）：入籍只能在居留卡到期前递交，快进或跳过今天就会错过。${lt.zhCN}`,
          en: `Your residence card ends on ${to}, and today is the last working day this game has the immigration office and civil registry open before then (they close at ${closes}). Nationality must be filed while the card is valid, so fast-forwarding or skipping today misses it. ${lt.en}`,
        }
      : {
          zhCN: `居留卡 ${to} 到期，到期前本局已没有可递交的工作日，入籍递不了了。${lt.zhCN}`,
          en: `Your residence card ends on ${to}, and this game has no working day left before then on which nationality can be filed. ${lt.en}`,
        };
  }
  const deadline = lateFilingDeadline(to);
  const months = values.longTermLateMonths.value;
  const period = `（到期后 ${months} 个月，遇周末顺延；SRC-083 art. 184.2，SRC-090 art. 30.2）`;
  const periodEn = ` (${months} months after expiry, moved past a weekend; SRC-083 art. 184.2, SRC-090 art. 30.2)`;
  let endsOn = next;
  if (state.day.date > deadline)
    return {
      zhCN: `居留卡已于 ${to} 过期，入籍已不能递交，长期居留的递交期也已于 ${deadline} 截止${period}：故事会在 ${endsOn} 以居留卡过期收场。`,
      en: `Your residence card expired on ${to}: nationality can no longer be filed, and the late filing period for long-term residence ended on ${deadline}${periodEn}. The story ends on ${endsOn} with the lapsed card.`,
    };
  if (pathwayOf(currentResult(state), 'lt')?.status !== 'MET')
    return {
      zhCN: `居留卡已于 ${to} 过期，入籍已不能递交，长期居留的条件也不满足：故事会在 ${endsOn} 以居留卡过期收场。`,
      en: `Your residence card expired on ${to}: nationality can no longer be filed, and long-term residence is not met either. The story ends on ${endsOn} with the lapsed card.`,
    };
  while (endsOn <= deadline) endsOn = addMonths(endsOn, b.monthsPerQuarter);
  const days = officeDaysBefore(state, deadline, 'lt');
  if (days === 'today')
    return {
      zhCN: `居留卡已于 ${to} 过期，入籍已不能递交；长期居留的递交期到 ${deadline}${period}，但本局在那之前只剩今天这一个外国人办公室开门的工作日（${closes} 关门，需先有 cita previa）。快进或跳过今天，就会错过本局最后一次递交机会，故事会在 ${endsOn} 以居留卡过期收场。`,
      en: `Your residence card expired on ${to}: nationality can no longer be filed, but long-term residence can be filed until ${deadline}${periodEn}. Today is the last day this game has the immigration office open before then (it closes at ${closes}; you need a cita previa). Fast-forward or skip today and you miss the last chance to apply: the story ends on ${endsOn} with the lapsed card.`,
    };
  if (days === 'none')
    return {
      zhCN: `居留卡已于 ${to} 过期，入籍已不能递交；长期居留的法定递交期到 ${deadline}${period}，但本局在那之前已没有可递交的工作日（外国人办公室只在每季的工作日开到 ${closes}，递交前要先抢到 cita previa，每天只能试一次）：故事会在 ${endsOn} 以居留卡过期收场。`,
      en: `Your residence card expired on ${to}: nationality can no longer be filed, and although the late filing period for long-term residence runs until ${deadline}${periodEn}, this game has no working day left before then on which it can be filed (the immigration office opens only on each quarter's working day, until ${closes}, and filing needs a cita previa first, tried once a day). The story ends on ${endsOn} with the lapsed card.`,
    };
  return {
    zhCN: `居留卡已于 ${to} 过期，入籍已不能递交；长期居留的递交期到 ${deadline}${period}。到时还没递交，故事会在 ${endsOn} 以居留卡过期收场。`,
    en: `Your residence card expired on ${to}: nationality can no longer be filed, but long-term residence can be filed until ${deadline}${periodEn}. If it is not filed by then, the story ends on ${endsOn} with the lapsed card.`,
  };
}

/** Months to the end of the current card from the day being played. */
function visaMonthsLeft(state: EsState): number {
  const to = currentPermit(state).to;
  const today = state.day.date;
  if (!to || to < today) return 0;
  let months = 0;
  while (addMonths(today, months + 1) <= to) months++;
  return months;
}

/**
 * The first working day of play after a trip ending on `through`. The shared
 * game resumes at the first quarter start on or after the return and plays it
 * from its workday, the first Tuesday after its first week (game.ts beginDay);
 * the immigration office and the civil registry open only on workdays.
 */
function workdayAfter(state: EsState, through: IsoDate): IsoDate {
  let quarter = state.date;
  while (quarter < through) quarter = addMonths(quarter, b.monthsPerQuarter);
  return firstWeekday(addDays(quarter, 7), 2);
}

/**
 * The shared quarter settlement ends the balcony flat's lease when the balance
 * runs low (game.ts). That is a move too, made as play resumes in the new
 * quarter (after a trip still under way, on return), so the padrón needs
 * updating as after leaving the flat by hand. It runs at every quarter's end
 * before the assessment and any ending, which the shared `afterQuarter` hook
 * would miss.
 */
function settleLeaseEnd(state: EsState) {
  const lease = state.log.find(
    (entry) =>
      entry.id === 'brighter-home-return' &&
      entry.year === state.year &&
      entry.quarter === state.quarter,
  );
  if (lease) {
    lease.text = {
      zhCN: '账户余额不够在留足生活储备的同时再付下一季房租，你退掉带阳台的公寓，搬回原来的住处，押金回到账户，额外房租停止。住址变了，记得更新 padrón。',
      en: 'The balance cannot pay next quarter’s rent and still keep the household reserve, so you give up the flat with a balcony and move back to your old place. The deposit comes back and the extra rent stops. A new address means updating the padrón.',
    };
    if (!state.flags.includes('lease-ended')) state.flags.push('lease-ended');
  }
  if (!state.flags.includes('lease-ended')) return;
  if (state.trip && state.trip.to > state.date) return;
  state.flags = state.flags.filter((flag) => flag !== 'lease-ended');
  state.timeline.steps.moves.push({ movedOn: state.date });
  if (!state.flags.includes('padron-due')) state.flags.push('padron-due');
}

// A home visit is an ordinary, lawful trip outside the EU.
function recordAbsence(
  state: { timeline: EsTimeline },
  trip: { from: IsoDate; to: IsoDate },
) {
  const dates = { departed: trip.from, returned: trip.to };
  state.timeline.trips.push(dates);
  state.timeline.residence.tripDetails = [
    ...(state.timeline.residence.tripDetails ?? []),
    { ...dates, reason: 'ordinary', irregularExit: false, outsideEu: true },
  ];
}

/**
 * The first day the nationality residence period (SRC-084 art. 22) was met
 * on the record: the engine's own time check (evaluateSpain), searched from
 * the first permit rather than from the assessment date.
 */
function residenceMetOn(state: EsState): IsoDate | undefined {
  const { permits, trips, route } = state.timeline;
  return evaluateSpain({
    simulationDate: permits[0].from,
    permits,
    trips,
    route,
  }).pathways[1].earliestDate;
}

function progress(state: EsState): Progress<EsColumn, EsOutcome> {
  const start = Date.parse(state.timeline.permits[0].from);
  const result = currentResult(state);
  const entry = (column: EsColumn) => {
    const pathway = pathwayOf(result, column);
    const open =
      pathway?.checks.filter(
        ({ id, status }) => status !== 'MET' && pathway.decidedBy?.includes(id),
      ) ?? [];
    const timeOnly =
      column === 'nat' &&
      !state.timeline.steps.filed &&
      !!pathway?.pathwayCompletionDate &&
      open.some(({ id }) => id === 'ES-N15') &&
      open.every(
        ({ id, status }) =>
          id === 'ES-N15' || (id === 'ES-N01' && status === 'NOT_MET'),
      );
    // The engine's candidate date for the residence period alone. Once the
    // period is met, the engine dates it from the assessment date, so the bar
    // takes the day it was first met instead.
    const earliestDate = timeOnly
      ? open.some(({ id }) => id === 'ES-N01')
        ? pathway.pathwayCompletionDate
        : residenceMetOn(state)
      : (pathway?.earliestDate ?? pathway?.pathwayCompletionDate);
    const target = earliestDate && Date.parse(earliestDate);
    const percent =
      pathway?.status === 'MET'
        ? 100
        : target && target > start
          ? ((Date.parse(state.date) - start) / (target - start)) * 100
          : 0;
    return {
      outcome: timeOnly
        ? ('TIME_ONLY' as const)
        : (pathway?.status ?? ('UNKNOWN' as const)),
      ...(earliestDate && { earliestDate }),
      percent: Math.round(Math.max(0, Math.min(100, percent))),
    };
  };
  return { lt: entry('lt'), nat: entry('nat') };
}

export const esRules: EvaluationAdapter<
  EsTimeline,
  CountryResult,
  EsEffect,
  EsColumn,
  EsOutcome,
  EsFestival
> = {
  evaluate,
  progress,
  visaMonthsLeft,
  // Back with a valid card, in time for a working day on which to apply.
  canTravel: (state, through) =>
    workdayAfter(state, through) <= currentPermit(state).to!,
  earnings: (state) =>
    (b.salary[state.characterId] ?? 0) *
    b.promotionMultiplier **
      state.flags.filter((flag) => /^promotion-\d+$/.test(flag)).length,
  // The core records the promotion flag that `earnings` counts.
  promote: () => true,
  recordAbsence,
  // A lapsed card ends the story, unless long-term residence can still be
  // filed in the late window the engine allows (SRC-083 art. 184.2). Once
  // that window has passed, the ending records it as closed. Called at every
  // quarter's end, it first records a move out of an ended lease.
  expired(state) {
    settleLeaseEnd(state);
    const to = currentPermit(state).to!;
    if (to >= state.date) return false;
    // The shared game records a trip ending now only after this check.
    const checked = { ...state, timeline: structuredClone(state.timeline) };
    if (state.trip && state.trip.to <= state.date)
      recordAbsence(checked, state.trip);
    if (pathwayOf(evaluate(checked), 'lt')?.status === 'MET') return false;
    if (state.date > lateFilingDeadline(to))
      state.timeline.residence.filingWindowAccepted = false;
    return true;
  },
  // Steps carry the day they are taken, as trips do.
  applyEffect(state, effect, { setFlags }) {
    const steps = state.timeline.steps;
    const day = state.day.date;
    switch (effect.type) {
      case 'dele':
        steps.dele = day;
        setFlags(state, ['dele-passed', 'quarter-exam-passed']);
        return true;
      case 'ccse':
        steps.ccse = day;
        delete steps.ccseRetakeFrom;
        setFlags(state, ['ccse-passed', 'quarter-exam-passed']);
        return true;
      // A failed free retake needs a new registration; a failed paid one
      // leaves a free retake.
      case 'ccse-failed':
        if (freeCcseRetake(state)) delete steps.ccseRetakeFrom;
        else steps.ccseRetakeFrom = day;
        return false;
      case 'papers':
        steps.papers = day;
        setFlags(state, ['papers-ready']);
        return true;
      case 'moved':
        steps.moves.push({ movedOn: day });
        setFlags(state, ['padron-due']);
        return true;
      case 'padron':
        steps.moves.at(-1)!.registeredOn = day;
        state.flags = state.flags.filter((flag) => flag !== 'padron-due');
        return true;
      case 'filed':
        steps.filed = { on: day, kind: effect.kind };
        return true;
    }
  },
};
