import {
  addYears,
  familyFiveYearStart,
  familyIncomeThreshold,
  incomeOf,
  type IncomeYear,
  type PersonTimeline,
  type RenewedCard,
} from '@uk-immigration/engine';
import {
  type CefrLevel,
  currentLaw2026_11,
  earnedSettlement2026_11,
} from '@uk-immigration/policy-data';
import {
  type Action,
  type Draft,
  draftReducer,
  neededAssumptions,
  needsPrincipal,
  screeningRisk,
  settlesDespiteRefusal,
  skilledWorkerFiveYearQuestions,
  taxYearsBefore,
  validDate,
  visibleIncomeYears,
} from './questionnaire';
import { renewedRow, type WhatIfTarget } from './whatif';

export const focusControls = {
  english: 'whatif-english',
  income: 'whatif-earnings',
  date: 'whatif-date',
  life: 'whatif-life',
  publicFunds: 'whatif-public-funds',
} as const;
type WhatIfFocus = keyof typeof focusControls;
export function focusForRule(id: string): WhatIfFocus | undefined {
  if (id === 'ES-ENGLISH-B2' || id === 'CL-ENGLISH') return 'english';
  if (
    id.startsWith('ES-EARNINGS-') ||
    id === 'ES-PROTECTION-CONTRIBUTION' ||
    id === 'CL-FAMILY-FINANCIAL'
  )
    return 'income';
  if (id === 'ES-PUBLIC-FUNDS') return 'publicFunds';
  if (
    id === 'ES-RESIDENCE' ||
    /^CL-.+-RESIDENCE.*$/.test(id) ||
    id === 'ES-PROTECTION-PATHWAY' ||
    // A dependant's date comes from the principal's as well as their own time.
    id === 'ES-DEPENDANT-PATHWAY' ||
    /^CL-(SW-(PARTNER-5Y|CHILD)|FAMILY-CHILD|(HKBNO|GT)-DEPENDANT)$/.test(id)
  )
    return 'date';
  if (id === 'ES-KOL' || id === 'CL-KOL') return 'life';
  return undefined;
}

export interface WhatIf {
  simulationDate: string;
  /** The last tax year the questionnaire asked about, if it was filled in. */
  lastIncome?: string;
  /** Take later ones, left blank, as the same (contracts §24). */
  sameIncome: boolean;
  incomeEnabled: boolean;
  incomeYears: number;
  earnings: number | undefined;
  english: PersonTimeline['english'];
  lifeInTheUk: PersonTimeline['lifeInTheUk'];
  noPublicFunds: boolean;
  noAbsences: boolean;
  /** One extra trip abroad to try out (playtest #1). */
  trip?: { from: string; to: string };
  /**
   * Whether a Skilled Worker settlement application under HC 791 was refused
   * (SW 19.2(e)(i)), a dependant's principal's: the questionnaire's answer, or
   * one given here. Unset, the questionnaire had no reason to ask.
   */
  refused?: 'no' | 'yes' | 'unknown';
  /** Whom that is about: another date can turn on the other one's. */
  refusedOf: Refusee;
  /** The answers to the other questions the date asks, each with that date. */
  answers?: { date: string; action: Action }[];
}

type Refusee = 'timeline' | 'principal';

const refuseeOf = (draft: Draft): Refusee =>
  needsPrincipal(draft) ? 'principal' : 'timeline';

/**
 * Whether the questionnaire asks on that date if this person was refused. With
 * a principal chosen here as refused, they may not settle first any more, and
 * not be asked on it: the question stays, to take it back. It is not asked
 * where they settle first by a route it has no bearing on.
 */
function asksRefusal(
  draft: Draft,
  person: Refusee,
  { refused, refusedOf }: Partial<WhatIf>,
): boolean {
  const timeline = draft[person];
  if (!timeline) return false;
  const principal = person === 'principal';
  if (principal && timeline.takenAsSettledOn && settlesDespiteRefusal(draft))
    return false;
  return (
    !!skilledWorkerFiveYearQuestions(
      timeline,
      draft.simulationDate,
      principal ? draft.principalScreening : draft.screening,
    )?.refused ||
    (principal &&
      refusedOf === person &&
      refused === 'yes' &&
      !timeline.takenAsSettledOn)
  );
}

/** Whose refusal the comparison turns on, if it does. */
export function refusalAskedOf(
  draft: Draft,
  whatIf: Partial<WhatIf>,
): Refusee | undefined {
  const person = refuseeOf(draft);
  return asksRefusal(draft, person, whatIf) ? person : undefined;
}

/** What the questionnaire was told of this person, if it had to ask. */
function refusalEntered(draft: Draft, person: Refusee): WhatIf['refused'] {
  const answers = draft[person]?.skilledWorkerFiveYear;
  // From the link of another comparison, not an answer.
  if (answers?.refusedAssumed) return undefined;
  if (answers?.refused !== undefined) return answers.refused ? 'yes' : 'no';
  return asksRefusal(draft, person, {}) ? 'unknown' : undefined;
}

/** Both dates filled in, departure first: only then does the trip count. */
export function validTrip(trip: { from: string; to: string }): boolean {
  return validDate(trip.from) && validDate(trip.to) && trip.from <= trip.to;
}

/** Whole days away: travel days do not count (SRC-057, A1#17). */
export function tripDays(trip: { from: string; to: string }): number {
  const days =
    (Date.parse(`${trip.to}T00:00:00Z`) -
      Date.parse(`${trip.from}T00:00:00Z`)) /
    86_400_000;
  return Math.max(0, Math.round(days) - 1);
}

const hasIncome = (income: IncomeYear | undefined) =>
  income?.earnings !== undefined || income?.partnerEarnings !== undefined;

export function initialWhatIf(draft: Draft, target?: WhatIfTarget): WhatIf {
  const [asked] = taxYearsBefore(draft.simulationDate);
  const initial: WhatIf = {
    simulationDate: draft.simulationDate,
    lastIncome: [draft.timeline, draft.principal].some(
      (person) => person && hasIncome(incomeOf(person, asked)),
    )
      ? asked
      : undefined,
    sameIncome: true,
    incomeEnabled: false,
    incomeYears: 7,
    earnings:
      visibleIncomeYears(draft)[0]?.earnings ??
      earnedSettlement2026_11.values.earningsThresholdMinimum.value,
    english: draft.timeline.english,
    lifeInTheUk: draft.timeline.lifeInTheUk,
    noPublicFunds: false,
    noAbsences: false,
    refused: refusalEntered(draft, refuseeOf(draft)),
    refusedOf: refuseeOf(draft),
  };
  if (
    target?.focus === 'english' &&
    (!initial.english || 'cefrLevel' in initial.english)
  ) {
    const levels: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    const current = initial.english?.cefrLevel;
    initial.english = {
      cefrLevel: current
        ? levels[Math.min(levels.indexOf(current) + 1, levels.length - 1)]
        : (earnedSettlement2026_11.values.settlementEnglishLevel
            .value as CefrLevel),
    };
  }
  if (target?.focus === 'income') {
    initial.incomeEnabled = true;
    const values = earnedSettlement2026_11.values;
    if (target.ruleId === 'CL-FAMILY-FINANCIAL') {
      // Reuse the engine's transitional/child calculation, without duplicating policy.
      const context = {
        timeline: draft.timeline,
        simulationDate: draft.simulationDate,
      };
      if (familyFiveYearStart(context))
        initial.earnings = familyIncomeThreshold(context).threshold;
    } else {
      initial.earnings =
        target.ruleId === 'ES-EARNINGS-3Y'
          ? values.earningsThreshold3Year.value
          : target.ruleId === 'ES-EARNINGS-5Y'
            ? values.earningsThreshold5Year.value
            : values.earningsThresholdMinimum.value;
    }
  }
  return initial;
}

/**
 * The last permission continued without a gap past `date`, as projected filings
 * take it. Its end is an assumption: every permission has one here, and this
 * one lies past any filing the current rules can be projected to from then,
 * even where the ten years restart after a later trip.
 * As there, the end entered is kept for rules on the grant itself (SW 21.2(a)).
 */
function continuedPast(
  date: string,
  person: PersonTimeline,
  renewed: readonly RenewedCard[],
): PersonTimeline {
  const last = renewedRow(
    person.episodes.map((episode) => ({
      from: episode.validFrom,
      to: episode.validTo,
      episode,
    })),
    renewed,
  )?.episode;
  const end = addYears(
    date,
    currentLaw2026_11.values.longResidenceQualifyingYears.value * 2,
  );
  return {
    ...person,
    episodes: person.episodes.map((episode) =>
      episode === last
        ? {
            ...episode,
            validTo: end,
            recordedTo: episode.recordedTo ?? episode.validTo,
          }
        : episode,
    ),
  };
}

/**
 * A Skilled Worker permission still to start when the questions were answered
 * was not applied for years before that, also once it has started (SW
 * 21.2(a)).
 */
const plannedAfter = (
  date: string,
  person: PersonTimeline,
): PersonTimeline => ({
  ...person,
  episodes: person.episodes.map((episode) =>
    episode.route === 'SKILLED_WORKER' && episode.validFrom > date
      ? { ...episode, planned: true }
      : episode,
  ),
});

/** Whether the date needs tax years after the last one filled in. */
export const needsLaterIncome = ({ lastIncome, simulationDate }: WhatIf) =>
  !!lastIncome && taxYearsBefore(simulationDate)[0] > lastIncome;

/**
 * Those years, left blank, taken as the same as it while `sameIncome`:
 * circumstances unchanged, as in projected dates (contracts §24).
 */
function withLaterIncome(
  person: PersonTimeline,
  { lastIncome, sameIncome }: WhatIf,
): PersonTimeline {
  const last = sameIncome ? incomeOf(person, lastIncome!) : undefined;
  const assumed = hasIncome(last) ? last : undefined;
  return {
    ...person,
    incomeYears: person.incomeYears.map((row) =>
      row.taxYear <= lastIncome! || (sameIncome && hasIncome(row))
        ? row
        : { ...row, assumed },
    ),
  };
}

export function applyWhatIf(
  questionnaire: Draft,
  whatIf: WhatIf,
  renewed: readonly RenewedCard[] = [],
  principalSettles?: string,
): Draft {
  // A principal the questionnaire did not need can be left unfinished: there
  // is none to go by then, also on a date that does need one.
  const entered =
    questionnaire.principal &&
    !questionnaire.principalCompleted &&
    !screeningRisk(questionnaire.principalScreening) &&
    !needsPrincipal(questionnaire)
      ? {
          ...questionnaire,
          principal: undefined,
          principalScreening: undefined,
        }
      : questionnaire;
  const answeredOn = entered.simulationDate;
  const stored =
    whatIf.simulationDate > answeredOn
      ? {
          ...entered,
          timeline: plannedAfter(answeredOn, entered.timeline),
          ...(entered.principal && {
            principal: plannedAfter(answeredOn, entered.principal),
          }),
        }
      : entered;
  // The principal's permission is a record of its own.
  const draft = renewed.length
    ? {
        ...stored,
        timeline: continuedPast(
          whatIf.simulationDate,
          stored.timeline,
          renewed,
        ),
        ...(stored.principal && {
          principal: continuedPast(
            whatIf.simulationDate,
            stored.principal,
            renewed,
          ),
        }),
      }
    : stored;
  const moved =
    draft.simulationDate === whatIf.simulationDate
      ? draft
      : neededAssumptions(
          draftReducer(draft, { type: 'date', date: whatIf.simulationDate }),
        );
  const dated = needsLaterIncome(whatIf)
    ? {
        ...moved,
        timeline: withLaterIncome(moved.timeline, whatIf),
        ...(moved.principal && {
          principal: withLaterIncome(moved.principal, whatIf),
        }),
      }
    : moved;
  const years = visibleIncomeYears(dated)
    .slice(0, whatIf.incomeYears)
    .map((row) => row.taxYear);
  const changed: Draft = {
    ...dated,
    timeline: {
      ...dated.timeline,
      incomeYears: whatIf.incomeEnabled
        ? dated.timeline.incomeYears.map((row) =>
            years.includes(row.taxYear)
              ? { ...row, earnings: whatIf.earnings }
              : row,
          )
        : dated.timeline.incomeYears,
      english: whatIf.english,
      lifeInTheUk: whatIf.lifeInTheUk,
      benefits: whatIf.noPublicFunds ? [] : dated.timeline.benefits,
      absences: [
        ...(whatIf.noAbsences ? [] : dated.timeline.absences),
        ...(whatIf.trip && validTrip(whatIf.trip) ? [whatIf.trip] : []),
      ],
    },
  };
  // Those for a five-year filing are kept by its own date, whichever date is
  // compared; the others hold one date at a time.
  const answered = (whatIf.answers ?? [])
    .filter(
      ({ date, action }) =>
        date === whatIf.simulationDate ||
        (action.type === 'timeline' && 'skilledWorkerFiveYear' in action.patch),
    )
    .reduce((draft, { action }) => draftReducer(draft, action), changed);
  const next: Draft = {
    ...answered,
    ...(principalSettles &&
      answered.principal && {
        principal: {
          ...answered.principal,
          takenAsSettledOn: principalSettles,
        },
      }),
  };
  const asked = refusalAskedOf(next, whatIf);
  if (!asked) return next;
  const person = next[asked]!;
  const answers = person.skilledWorkerFiveYear;
  const given =
    whatIf.refusedOf === asked
      ? whatIf.refused
      : refusalEntered(entered, asked);
  // Not asked before, on a later date none is assumed, as in projected dates.
  const assumed =
    !given && (whatIf.simulationDate > answeredOn || !!answers?.refusedAssumed);
  const refused = given ?? (assumed ? 'no' : 'unknown');
  return {
    ...next,
    [asked]: {
      ...person,
      skilledWorkerFiveYear: {
        date: whatIf.simulationDate,
        ...answers,
        refused: refused === 'unknown' ? undefined : refused === 'yes',
        refusedAssumed: assumed || undefined,
      },
    },
  };
}
