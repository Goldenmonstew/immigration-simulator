import {
  IRELAND_FULL_PATHWAY_TITLES,
  evaluateIrelandFull,
  type CountryPathway,
  type CountryResult,
  type IePermission,
  type IeTrip,
  type IrelandCitizenship,
  type IrelandFamily,
  type IrelandFullPathwayId,
  type IrelandFullRequest,
  type IrelandRegistration,
  type IrelandWorkUpgrade,
  type PilotStatus,
} from '@uk-immigration/engine';
import {
  ireland2026_11,
  irelandFull2026_11,
  type SourceRef,
} from '@uk-immigration/policy-data';
import { addDays, addMonths, firstWeekday } from '../../calendar';
import type { EvaluationAdapter } from '../../content-pack';
import type { GameState, IsoDate, Locale, Progress } from '../../model';
import { ieBalance as b } from './balance';

/**
 * The character's facts, kept as the Irish questionnaire asks for them. The
 * assessment day decides the rest (see ieAnswers): whether the IRP is still
 * valid and which years need residence evidence.
 */
export interface IeTimeline {
  /** The residence permission route first, then naturalisation. */
  pathways: [IrelandFullPathwayId, IrelandFullPathwayId];
  dateOfBirth: IsoDate;
  birthplace: 'elsewhere';
  currentLocation: 'state';
  permissions: IePermission[];
  trips: IeTrip[];
  registration: Omit<IrelandRegistration, 'stage' | 'validPermission'> & {
    irpExpiresOn: IsoDate;
  };
  marriedOn?: IsoDate;
  employmentStart?: IsoDate;
  work?: IrelandWorkUpgrade;
  family?: IrelandFamily;
  citizenship: Omit<IrelandCitizenship, 'residenceEvidence'>;
  /** Game only: the last calendar year the residence proofs were sorted for. */
  proofsThrough?: number;
  /** Game only: fictional net household pay a year, in euros. */
  netIncome: number;
  /** Game only: the IRP lapsed with no renewal filed (the story ends). */
  lapsed?: boolean;
  /** Game only: the day the IRP renewal was filed (it stays pending). */
  renewalFiledOn?: IsoDate;
  /** Game only: the end of the current employment permit (GEP holder). */
  permitExpiresOn?: IsoDate;
  /** Game only: the day a permit renewal was filed with DETE. */
  permitRenewalFiledOn?: IsoDate;
  /** Game only: each move and the day it was reported, if it was. */
  moves?: { movedOn: IsoDate; reportedOn?: IsoDate }[];
}

/** The questionnaire's answers on one assessment day. */
export type IeAnswers = Omit<IrelandFullRequest, 'locale' | 'pathways'> & {
  pathways: IrelandFullPathwayId[];
  /** The family pathway assesses the renewal of the current Stamp 4. */
  familyStage?: 'renewal';
};

export type IeBaseFestival = 'brigid' | 'patrick' | 'bloomsday' | 'halloween';
/** A festival on its customary date, or a late celebration after it. */
export type IeFestival = IeBaseFestival | `${IeBaseFestival}-late`;
export const baseFestival = (festival: IeFestival) =>
  festival.replace(/-late$/, '') as IeBaseFestival;
export type IeState = GameState<IeTimeline, CountryResult, IeFestival>;
/** Progress columns: the residence permission route and naturalisation. */
export type IeColumn = 'stamp' | 'nat';
export type IeOutcome = PilotStatus;

export type IeEffect =
  /** HR writes the employer letter for the Stamp 4 upgrade, dated today. */
  | { type: 'employerLetter' }
  /** Payslips and the Revenue employment record, checked against each other. */
  | { type: 'revenueRecords' }
  /** Residence proofs for every year so far (and joint address proofs). */
  | { type: 'residenceProofs' }
  | { type: 'referees' }
  /** Form 8 signed before a Peace Commissioner. */
  | { type: 'witness' }
  /** The spouse's statutory declaration, before a Peace Commissioner. */
  | { type: 'declaration' }
  /** File the IRP renewal; ISD decides after the game. */
  | { type: 'renewal' }
  /** File the employment permit renewal with DETE; DETE decides after the game. */
  | { type: 'permitRenewal' }
  | { type: 'moved' }
  | { type: 'reportAddress' };

export const full = irelandFull2026_11;
export const timing = ireland2026_11.values;
/** SRC numbers of a parameter's sources, for in-game notes. */
export const src = ({ sources }: { sources: readonly SourceRef[] }) =>
  [...new Set(sources.map((source) => source.srcId))].join(', ');

const pathwayOrder = Object.keys(
  IRELAND_FULL_PATHWAY_TITLES,
) as IrelandFullPathwayId[];

/**
 * The day the game assesses: today once the day has begun. At the end of a
 * quarter the day is still the old one, so the new quarter's first day is used.
 */
export function assessmentDay(input: {
  date: IsoDate;
  day?: { date: IsoDate };
}): IsoDate {
  return input.day && input.day.date >= input.date
    ? input.day.date
    : input.date;
}

/**
 * Away on a trip (the shell keeps the player abroad until the first quarter
 * that starts on or after the return): the trip itself is recorded on return.
 */
export const isAbroad = (state: { trip?: unknown }) => !!state.trip;

/** The questionnaire's answers on `day`, at home or `abroad`. */
export function ieAnswers(
  timeline: IeTimeline,
  day: IsoDate,
  abroad = false,
): IeAnswers {
  const {
    lapsed,
    proofsThrough,
    registration,
    citizenship,
    permissions,
    family,
    permitExpiresOn,
    work,
    ...rest
  } = structuredClone(timeline);
  // Game-only facts are not questionnaire answers.
  for (const key of [
    'netIncome',
    'renewalFiledOn',
    'permitRenewalFiledOn',
    'moves',
  ] as const)
    delete (rest as Partial<IeTimeline>)[key];
  const expiry = registration.irpExpiresOn;
  const first = Number(permissions[0].from.slice(0, 4));
  const years = Array.from(
    { length: Number(day.slice(0, 4)) - first + 1 },
    (_, i) => first + i,
  );
  return {
    ...rest,
    simulationDate: day,
    currentLocation: abroad ? 'elsewhere' : rest.currentLocation,
    // A lapsed permission ends on the IRP's expiry.
    permissions: lapsed
      ? permissions.map((permission) => ({
          ...permission,
          to: permission.to ?? expiry,
        }))
      : permissions,
    // After the expiry a pending renewal is left to the engine (PD-321).
    registration: {
      ...registration,
      validPermission: !lapsed && day <= expiry,
    },
    citizenship: {
      ...citizenship,
      // The engine reads the years of residence claimed from the residence
      // clock (task 130); no other year is named. Each year sorted at home
      // has one strong document (a Revenue employment summary) and one
      // supporting document (a utility bill).
      residenceEvidence: {
        requiredYears: [],
        years: years
          .filter(
            (year) => proofsThrough !== undefined && year <= proofsThrough,
          )
          .map((year) => ({ year, strong: 1, supporting: 1 })),
      },
    },
    ...(family && { family, familyStage: 'renewal' as const }),
    // The employment permit backs the work Stamp only until it ends.
    ...(work && {
      work: {
        ...work,
        validCorrespondingPermission:
          work.validCorrespondingPermission &&
          !lapsed &&
          (!permitExpiresOn || day <= permitExpiresOn),
      },
    }),
  };
}

/** One pathway's request, with only the answers its questions ask for. */
export function ieRequest(
  answers: IeAnswers,
  pathway: IrelandFullPathwayId,
): IrelandFullRequest {
  const { citizenship, marriedOn, employmentStart, work, family, ...common } =
    answers;
  const ordinary = { ...citizenship };
  delete ordinary.spouse;
  delete (common as Partial<typeof common>).familyStage;
  return {
    ...common,
    pathways: [pathway],
    ...(pathway === 'IE-NATURALISATION' && { citizenship: ordinary }),
    ...(pathway === 'IE-SPOUSE' && { citizenship, marriedOn }),
    ...(pathway === 'IE-STAMP4-57' && { employmentStart, work }),
    ...(pathway === 'IE-STAMP4-IRISH-FAMILY' && {
      family: {
        ...family,
        application: { ...family?.application, registrationStage: 'renewal' },
      },
    }),
  };
}

/** Each pathway assessed on its own answers, as the result page does. */
export function evaluateIe(
  timeline: IeTimeline,
  day: IsoDate,
  locale: Locale,
  abroad = false,
): CountryResult {
  const answers = ieAnswers(timeline, day, abroad);
  const result = evaluateIrelandFull({
    simulationDate: day,
    permissions: [],
    trips: [],
    pathways: [],
    locale,
  });
  result.columns[0].pathways = pathwayOrder
    .filter((id) => answers.pathways.includes(id))
    .flatMap(
      (id) =>
        evaluateIrelandFull({ ...ieRequest(answers, id), locale }).columns[0]
          .pathways,
    );
  return result;
}

export const columnPathway = (
  timeline: Pick<IeTimeline, 'pathways'>,
  column: IeColumn,
) => timeline.pathways[column === 'stamp' ? 0 : 1];
export function pathwayOf(
  result: CountryResult,
  timeline: Pick<IeTimeline, 'pathways'>,
  column: IeColumn,
) {
  const id = columnPathway(timeline, column);
  return result.columns[0]?.pathways.find((pathway) => pathway.id === id);
}
export const isGep = (state: { timeline: IeTimeline }) =>
  state.timeline.pathways[0] === 'IE-STAMP4-57';

/**
 * With a renewal pending past the IRP expiry, the engine leaves lawful
 * status open (PD-321). When nothing else is open, ISD checks it on filing.
 */
export function awaitingIsdOnly(
  state: IeState,
  pathway: CountryPathway | undefined,
) {
  return (
    !!state.timeline.registration.renewalPending &&
    pathway?.status === 'UNKNOWN' &&
    pathway.checks
      .filter(
        (check) =>
          (check.kind === 'requirement' || check.kind === 'time') &&
          check.status !== 'MET',
      )
      .every(
        (check) =>
          check.status === 'UNKNOWN' &&
          check.pendingDetails?.includes('PD-321'),
      )
  );
}

/** Online renewal opens this many weeks before the IRP expiry (SRC-384). */
export const renewalOpens = (expiry: IsoDate) =>
  addDays(expiry, -full.registration.value.earlyRenewalWeeks * 7);

/**
 * A quarter's one working day, as the shared calendar sets it: the first
 * Tuesday after the quarter's first week (game.ts beginDay).
 */
export const quarterWorkday = (quarter: IsoDate) =>
  firstWeekday(addDays(quarter, 7), 2);

/** The working day play resumes on after a trip back by `through`. */
export function returnWorkday(state: IeState, through: IsoDate) {
  let quarter = state.date;
  while (quarter < through) quarter = addMonths(quarter, b.monthsPerQuarter);
  return quarterWorkday(quarter);
}

/** The last quarter working day on or before the IRP expiry, if any is left. */
export function lastWorkday(state: IeState) {
  const expiry = state.timeline.registration.irpExpiresOn;
  let quarter = state.date;
  let last: IsoDate | undefined;
  while (quarterWorkday(quarter) <= expiry) {
    last = quarterWorkday(quarter);
    quarter = addMonths(quarter, b.monthsPerQuarter);
  }
  return last;
}

export const today = (state: { date: IsoDate; day?: { date: IsoDate } }) =>
  assessmentDay(state);

/** Whole months from today to the IRP expiry; 0 once it has passed. */
export function visaMonthsLeft(state: IeState): number {
  const day = today(state);
  const to = state.timeline.registration.irpExpiresOn;
  if (to < day) return 0;
  let months = 0;
  while (addMonths(day, months + 1) <= to) months++;
  return months;
}

/** The date each column's time requirement is reached, for the bar. */
function target(state: IeState, column: IeColumn) {
  const { timeline } = state;
  const from = timeline.permissions[0].from;
  if (column === 'nat') {
    const route = timeline.pathways[1] === 'IE-SPOUSE' ? 'spouse' : 'general';
    return {
      from,
      to: addDays(
        from,
        timing.priorResidenceDays.value[route] +
          timing.continuousYears.value * 365,
      ),
    };
  }
  return isGep(state)
    ? {
        from: timeline.employmentStart!,
        to: addMonths(timeline.employmentStart!, timing.stamp4Months.value.gep),
      }
    : { from, to: renewalOpens(timeline.registration.irpExpiresOn) };
}

function progress(state: IeState): Progress<IeColumn, IeOutcome> {
  const day = today(state);
  const entry = (column: IeColumn) => {
    const pathway = pathwayOf(state.result, state.timeline, column);
    const { from, to } = target(state, column);
    const end = Date.parse(
      pathway?.status === 'FUTURE' && pathway.earliestDate
        ? pathway.earliestDate
        : to,
    );
    const start = Date.parse(from);
    const percent =
      pathway?.status === 'MET'
        ? 100
        : ((Date.parse(day) - start) / Math.max(1, end - start)) * 100;
    return {
      outcome: (pathway?.status ?? 'UNKNOWN') as IeOutcome,
      ...(pathway?.status === 'FUTURE' && {
        earliestDate: pathway.earliestDate,
      }),
      percent: Math.round(Math.max(0, Math.min(100, percent))),
    };
  };
  return { stamp: entry('stamp'), nat: entry('nat') };
}

export const ieRules: EvaluationAdapter<
  IeTimeline,
  CountryResult,
  IeEffect,
  IeColumn,
  IeOutcome,
  IeFestival
> = {
  // The game passes its whole state, trip included.
  evaluate: (input) =>
    evaluateIe(
      input.timeline,
      assessmentDay(input),
      input.locale,
      isAbroad(input as { trip?: unknown }),
    ),
  progress,
  route: (state) => state.timeline.pathways[0],
  visaMonthsLeft,
  // Back while the IRP is valid, and, unless a renewal is filed, back by the
  // last working day on or before the expiry, so a day is left to file it.
  canTravel(state, through) {
    const { registration } = state.timeline;
    if (through > registration.irpExpiresOn) return false;
    if (registration.renewalPending) return true;
    const last = lastWorkday(state);
    return !!last && returnWorkday(state, through) <= last;
  },
  recordAbsence(state, trip) {
    state.timeline.trips.push({ departed: trip.from, returned: trip.to });
  },
  earnings: (state) => state.timeline.netIncome,
  promote(state, multiplier) {
    state.timeline.netIncome = Math.round(
      state.timeline.netIncome * multiplier,
    );
    return true;
  },
  // Past the IRP expiry with no renewal filed, the permission has lapsed:
  // no lawful status after the expiry, and the story ends.
  expired(state) {
    const { registration } = state.timeline;
    if (registration.renewalPending || registration.irpExpiresOn >= state.date)
      return false;
    state.timeline.lapsed = true;
    return true;
  },
  applyEffect(state, effect, { setFlags }) {
    const { timeline } = state;
    const day = state.day.date;
    switch (effect.type) {
      case 'employerLetter':
        timeline.work = { ...timeline.work, employerLetterOn: day };
        return true;
      case 'revenueRecords':
        timeline.work = {
          ...timeline.work,
          payslipAndRevenueEvidence: true,
          recordsConsistent: true,
        };
        return true;
      case 'residenceProofs': {
        timeline.proofsThrough = Number(day.slice(0, 4));
        const { jointMonths, jointDocuments } = full.naturalisation.proof.value;
        if (timeline.citizenship.spouse)
          timeline.citizenship.spouse = {
            ...timeline.citizenship.spouse,
            jointAddressEvidenceMonths: jointMonths,
            jointAddressDocuments: jointDocuments,
          };
        if (timeline.family)
          timeline.family.application = {
            ...timeline.family.application,
            familyEvidenceComplete: true,
            addressEvidence: true,
          };
        setFlags(state, ['proofs-sorted']);
        return true;
      }
      case 'referees':
        timeline.citizenship.refereeCount =
          full.naturalisation.identity.value.referees;
        setFlags(state, ['referees-found']);
        return true;
      case 'witness':
        timeline.citizenship.prescribedFormAndWitness = true;
        return true;
      case 'declaration':
        timeline.citizenship.spouse = {
          ...timeline.citizenship.spouse,
          affidavit: true,
        };
        return true;
      case 'renewal':
        timeline.registration.renewalPending = true;
        timeline.renewalFiledOn = day;
        setFlags(state, ['renewal-filed']);
        return true;
      case 'permitRenewal':
        timeline.permitRenewalFiledOn = day;
        setFlags(state, ['permit-renewal-filed']);
        return true;
      // The 48-hour report is counted from the day of the move (flags).
      case 'moved':
        // Abroad, the move waits for the first morning back (afterQuarter),
        // when the new address can be reported.
        if (state.trip) {
          setFlags(state, ['share-move-due']);
          return false;
        }
        timeline.registration.addressCurrent = false;
        timeline.moves = [...(timeline.moves ?? []), { movedOn: day }];
        state.flags = state.flags.filter(
          (flag) => !flag.startsWith('moved-on:'),
        );
        setFlags(state, ['address-report-due', `moved-on:${day}`]);
        return true;
      case 'reportAddress':
        timeline.registration.addressCurrent = true;
        timeline.moves = timeline.moves?.map((move) =>
          move.reportedOn ? move : { ...move, reportedOn: day },
        );
        state.flags = state.flags.filter(
          (flag) =>
            flag !== 'address-report-due' && !flag.startsWith('moved-on:'),
        );
        return true;
    }
  },
};
