import {
  evaluateCanadaFull,
  type CaFullPathwayId,
  type CaFullRequest,
  type CaFullResult,
  type Locale,
} from '@uk-immigration/engine';
import { canadaFull2026_11 } from '@uk-immigration/policy-data';
import { addDays, addMonths, dayMs, quarterWorkday } from '../../calendar';
import type { EvaluationAdapter } from '../../content-pack';
import type { GameState, IsoDate, Progress } from '../../model';
import { caBalance as b } from './balance';

type Answers = Omit<CaFullRequest, 'simulationDate' | 'locale'>;
type Atlantic = NonNullable<CaFullRequest['atlantic']>;
type WorkPeriod = NonNullable<Atlantic['workHistory']>[number];

/**
 * The questionnaire answers, plus the game's own facts about the character.
 * `caRequest` drops the game fields before the engine sees the timeline.
 */
export type CaTimeline = Answers & {
  /** The first route (residency obligation or initial PR), then citizenship. */
  goals: [CaFullPathwayId, 'CA-CITIZENSHIP'];
  /** First arrival in Canada; the progress bars start here. */
  arrived: IsoDate;
  /** The document the top bar counts down: a PR card or a work permit. */
  document: { kind: 'pr-card' | 'work-permit'; expires: IsoDate };
  /** Annual pay before tax, a fictional individual fact. */
  annualIncome: number;
  /** The current job, recorded as work experience up to the day before. */
  job?: Omit<WorkPeriod, 'to'>;
  /**
   * The day of each step the player took in town. Each joins the answers
   * from that day (caRequest), so the quarter's assessment, made on its first
   * day, takes a step from the same quarter only in the next one.
   */
  filed?: {
    /** Signed and paid for the citizenship application. */
    citizenship?: IsoDate;
    /** Filed the Atlantic application with its fees. */
    aip?: IsoDate;
    offer?: IsoDate;
    settlementPlan?: IsoDate;
    /** The day each tax year's return was filed. */
    taxReturns?: Record<string, IsoDate>;
    /** Each sitting of the citizenship test, the oldest first. */
    tests?: TestSitting[];
    /** CELPIP results replaced by a retake, the oldest first. */
    earlierLanguage?: NonNullable<Atlantic['language']>[];
    /**
     * The issue day of the citizen's police certificate for her stays home:
     * the start of the quarter after the request (a game setting).
     */
    citizenPolice?: IsoDate;
  };
  /** The day of the last assessment of a story that ended in town. */
  endedOn?: IsoDate;
};
type TestSitting = { on: IsoDate; passed: boolean };
export type CaFestival =
  'heritage-day' | 'victoria-day' | 'canada-day' | 'thanksgiving';
export type CaState = GameState<CaTimeline, CaFullResult, CaFestival>;
/** Progress columns: the character's PR route, then citizenship. */
export type CaColumn = 'pr' | 'cit';
type CaPathway = CaFullResult['columns'][number]['pathways'][number];
/**
 * The route's outcome, or for citizenship the step reached once it is met:
 * ready to apply, applied with the test and oath still to come, or a citizen
 * after the oath.
 */
export type CaOutcome = CaPathway['status'] | 'READY' | 'FILED' | 'CITIZEN';

export type CaEffect =
  /** File last year's income tax return. */
  | { type: 'taxReturn' }
  /** An approved English test, at the level the Atlantic offer needs. */
  | { type: 'languageTest' }
  | { type: 'jobOffer' }
  | { type: 'settlementPlan' }
  /**
   * Requests made this quarter: the certificates are issued at the start of
   * the next one (a game setting), whenever the letters are read.
   */
  | { type: 'endorsementRequest' }
  | { type: 'policeRequest' }
  /** The letters arrive. */
  | { type: 'endorsement' }
  | { type: 'policeCertificate' }
  /** Ask for a police certificate covering the stays home so far. */
  | { type: 'citizenPoliceRequest' }
  /** Sign and pay for the citizenship application. */
  | { type: 'signCitizenship' }
  | { type: 'citizenshipTest'; passed: boolean }
  /** File the Atlantic PR application with its fees. */
  | { type: 'fileAip' };

const values = canadaFull2026_11.values;
const fees = values.federalFees.value;
const aip = values.atlanticWork.value;

/** Federal fees for one adult filing alone: processing, right of PR, biometrics. */
export const aipFee = fees.economicAdult + fees.right + fees.biometric;
/** Years a language test result stays valid (SRC-268). */
export const languageYears = values.eeProcedure.value.testYears;
/** Chances to pass the citizenship test (SRC-263). */
export const testAttempts = values.citTestFormat.value.attempts;
/** Adult citizenship fees: processing plus the right of citizenship fee. */
export const citizenshipFee =
  values.citAdultProcessingFee.value + values.citRightFee.value;

const gameFields = [
  'goals',
  'arrived',
  'document',
  'annualIncome',
  'job',
  'filed',
  'endedOn',
];

/** The test answer for these sittings: three chances to pass (SRC-263). */
export function testAnswer(sittings: TestSitting[]) {
  return {
    outcome: sittings.some((sitting) => sitting.passed)
      ? ('passed' as const)
      : sittings.length < testAttempts
        ? ('retry' as const)
        : ('finally-failed' as const),
    attemptsUsed: sittings.length,
  };
}

/**
 * Every sitting of the citizenship test so far. Saves made before sittings
 * were recorded kept only the last outcome; their sittings are counted from
 * the diary log and dated to this quarter.
 */
export function testSittings(state: CaState): TestSitting[] {
  const recorded = state.timeline.filed?.tests;
  if (recorded) return recorded;
  const count = state.log.filter(
    (entry) => entry.kind === 'action' && entry.id === 'cit-test',
  ).length;
  const passed = state.timeline.residence?.test?.outcome === 'passed';
  return Array.from({ length: count }, (_, index) => ({
    on: state.date,
    passed: passed && index === count - 1,
  }));
}

/** Stays home that no police certificate covers yet (CA-R15). */
export const uncoveredStays = (timeline: CaTimeline) =>
  (timeline.residence?.policeStays ?? []).filter(
    (stay) =>
      !stay.certificateOrExceptionAccepted &&
      !(
        timeline.filed?.citizenPolice && stay.to < timeline.filed.citizenPolice
      ),
  );

/** Whether a tax year's return is filed, before the game or in it. */
export const taxFiled = (timeline: CaTimeline, year: number) =>
  timeline.residence?.taxYears?.[year] === 'filed' ||
  !!timeline.filed?.taxReturns?.[year];

/**
 * The engine request for this timeline on a date, without the locale. What
 * the player did on a later day (a job offer, a settlement plan, a CELPIP
 * result, a tax return, a test sitting, a signing or a filing) and
 * certificates issued later are left out, so the game and its result page
 * link read the same answers.
 */
export function caRequest(
  timeline: CaTimeline,
  date: IsoDate,
): Omit<CaFullRequest, 'locale'> {
  const answers = Object.fromEntries(
    Object.entries(timeline).filter(([key]) => !gameFields.includes(key)),
  ) as Answers;
  const { job, filed = {}, document } = timeline;
  const by = (day?: IsoDate): day is IsoDate => !!day && day <= date;
  const later = (day?: IsoDate) => !!day && day > date;
  // The latest CELPIP result on the day, an earlier one if a retake is later.
  const languageOn = (results: Atlantic['language'][]) => {
    const result = results.filter((item) => by(item?.resultDate)).at(-1);
    return result ? { language: result } : {};
  };
  // Past a work permit's end the work stops, the funds exemption goes with
  // it (SRC-270 aip-funds), and whether the overstay is noncompliance is for
  // an officer (SRC-261 IRPA ss.39–42).
  const lapsed = document.kind === 'work-permit' && document.expires < date;
  const request: Omit<CaFullRequest, 'locale'> = {
    ...answers,
    simulationDate: date,
  };
  if (answers.atlantic) {
    const {
      language,
      offer,
      settlementPlanGivenToEmployer,
      endorsement,
      ...atlantic
    } = answers.atlantic;
    request.atlantic = {
      ...atlantic,
      ...languageOn([...(filed.earlierLanguage ?? []), language]),
      ...(by(endorsement?.issued) && { endorsement }),
      ...(offer && !later(filed.offer) && { offer }),
      ...(settlementPlanGivenToEmployer !== undefined &&
        !later(filed.settlementPlan) && { settlementPlanGivenToEmployer }),
      ...(job && {
        workHistory: [
          { ...job, to: lapsed ? document.expires : addDays(date, -1) },
        ],
      }),
      ...(lapsed && {
        workingInCanada: false,
        fundsExemptionAuthorization: false,
      }),
      ...(by(filed.aip) && { applicationDate: filed.aip }),
    };
  }
  const stays = answers.federal?.principal?.foreignStays;
  if (stays?.some((stay) => later(stay.certificateIssued)))
    request.federal = {
      ...request.federal,
      principal: {
        ...request.federal?.principal,
        foreignStays: stays.map(({ certificateIssued, ...stay }) => ({
          ...stay,
          ...(!later(certificateIssued) && { certificateIssued }),
        })),
      },
    };
  if (lapsed)
    request.federal = {
      ...request.federal,
      protectionAndCompliance: 'under-review',
    };
  const returns = Object.entries(filed.taxReturns ?? {}).filter(([, day]) =>
    by(day),
  );
  if (returns.length)
    request.residence = {
      ...request.residence,
      taxYears: {
        ...request.residence?.taxYears,
        ...Object.fromEntries(returns.map(([year]) => [year, 'filed'])),
      },
    };
  const certificate = filed.citizenPolice;
  const policeStays = request.residence?.policeStays;
  if (policeStays && by(certificate))
    request.residence = {
      ...request.residence,
      policeStays: policeStays.map((stay) =>
        stay.to < certificate
          ? { ...stay, certificateOrExceptionAccepted: true }
          : stay,
      ),
    };
  const sittings = filed.tests?.filter((sitting) => by(sitting.on));
  if (sittings?.length)
    request.residence = { ...request.residence, test: testAnswer(sittings) };
  if (by(filed.citizenship))
    request.residence = {
      ...request.residence,
      signingDate: filed.citizenship,
      citizenshipFeesPaid: true,
    };
  if (by(filed.aip))
    request.federal = {
      ...request.federal,
      // IRCC asks for the biometrics after receipt (SRC-270 aip-program,
      // After you apply): the filing pays for them and leaves them to do.
      principal: {
        ...request.federal?.principal,
        biometrics: request.federal?.principal?.biometrics ?? 'pending',
      },
      applications: {
        'CA-AIP': {
          filedOn: filed.aip,
          signed: true,
          allFamilyDeclared: true,
          changesReported: true,
          validIdentityAndTravelDocuments: true,
          applicationEvidenceComplete: true,
          processingFeesPaid: true,
          paymentOn: filed.aip,
          biometricPayers: 1,
          amountPaidIncludingBiometrics: aipFee,
        },
      },
    };
  return request;
}

const evaluate = (timeline: CaTimeline, date: IsoDate, locale: Locale) =>
  evaluateCanadaFull({ ...caRequest(timeline, date), locale });
/** The quarter's first day, or the day a story ended in town. */
export const assessedOn = (state: { date: IsoDate; timeline: CaTimeline }) =>
  state.timeline.endedOn ?? state.date;

/**
 * The assessment the progress bars and their details show. It is the
 * quarter's, except once every citizenship test chance has been used without
 * a pass after that assessment: the result is final that day (SRC-263), so
 * both show the day's assessment, which includes it (review133-2, -3).
 */
export function shownAssessment(state: CaState): CaFullResult {
  const sittings = testSittings(state);
  return testAnswer(sittings).outcome === 'finally-failed' &&
    sittings.some((sitting) => sitting.on > assessedOn(state))
    ? evaluate(state.timeline, state.day.date, state.locale)
    : state.result;
}
/** The date of `shownAssessment`. */
export const shownAssessedOn = (state: CaState) =>
  shownAssessment(state) === state.result ? assessedOn(state) : state.day.date;

export const pathwayOf = (
  result: CaFullResult,
  id: CaFullPathwayId,
): CaPathway | undefined =>
  result.columns[0]?.pathways.find((pathway) => pathway.id === id);
export const columnPathway = (timeline: CaTimeline, column: CaColumn) =>
  column === 'pr' ? timeline.goals[0] : timeline.goals[1];

const filing = (timeline: CaTimeline) =>
  timeline.goals[0] === 'CA-AIP' ? 'aip' : 'citizenship';

/** The timeline as if the application were filed (or signed) today. */
export function filedToday(state: CaState): CaTimeline {
  return {
    ...state.timeline,
    filed: {
      ...state.timeline.filed,
      [filing(state.timeline)]: state.day.date,
    },
  };
}

/**
 * Steps IRCC schedules after receipt. For Atlantic applicants this is the
 * medical exam on instruction (SRC-266). The engine already marks a
 * citizenship test still to come as a step after filing (SRC-262a). The
 * biometrics come after receipt too, but share CA-R26 with the police
 * certificates; filingToday takes them as given instead.
 */
const afterFiling: Record<string, string> = {
  'CA-AIP': 'CA-R24',
};
/**
 * The character's route if filed (or signed) today, assessed on the day, so
 * day counts and document validity are checked for that day.
 */
export function filingToday(
  state: CaState,
  locale: Locale = state.locale,
): CaPathway | undefined {
  const timeline = filedToday(state);
  const aip = filing(timeline) === 'aip';
  // The biometrics IRCC asks for after receipt are taken as given, so that
  // CA-R26 checks the police certificates alone.
  if (aip)
    timeline.federal = {
      ...timeline.federal,
      principal: {
        ...timeline.federal?.principal,
        biometrics: 'provided-for-pr',
      },
    };
  return pathwayOf(
    evaluate(timeline, state.day.date, locale),
    aip ? 'CA-AIP' : 'CA-CITIZENSHIP',
  );
}
/** Whether every requirement except the post-filing step is met if filed today. */
export function readyToFile(state: CaState, locale: Locale = state.locale) {
  const pathway = filingToday(state, locale);
  return !!pathway?.checks.every(
    (check) =>
      check.advisory ||
      check.status === 'MET' ||
      check.id === afterFiling[pathway.id],
  );
}

/** The level each language skill needs for the offered job (SRC-270). */
export function offerLanguageLevel(teer: number) {
  return teer <= values.eeWork.value.skilledTeerMax
    ? aip.higherLanguage
    : aip.otherLanguage;
}

/** A quarter's one workday, when offices open (as the shared calendar plays it). */
const workdayOf = quarterWorkday;
/** The start of the last coming quarter whose workday is on or before a date. */
function lastQuarterBy(state: CaState, date: IsoDate): IsoDate | undefined {
  let last: IsoDate | undefined;
  for (
    let quarter = addMonths(state.date, b.monthsPerQuarter);
    workdayOf(quarter) <= date;
    quarter = addMonths(quarter, b.monthsPerQuarter)
  )
    last = quarter;
  return last;
}
/**
 * The quarters a trip must be over by, one for each date the Atlantic
 * application must be filed by: the end of the work permit, and of an
 * endorsement certificate that is valid or coming. Each is the last quarter
 * with a workday on or before that date; `null` when today is that last
 * workday, so no trip may leave it unused.
 */
function filingQuarters(state: CaState): (IsoDate | null | undefined)[] {
  const { document, atlantic } = state.timeline;
  const endorsement = atlantic?.endorsement;
  const workday = workdayOf(state.date);
  return [
    document.kind === 'work-permit' ? document.expires : undefined,
    endorsement && !endorsement.revoked && endorsement.expires >= state.day.date
      ? endorsement.expires
      : undefined,
  ].map((deadline) => {
    if (!deadline) return undefined;
    const last = lastQuarterBy(state, deadline);
    if (last) return last;
    return state.day.date <= workday && workday <= deadline ? null : undefined;
  });
}

/** Months to the end of the status document, rounded down. */
function visaMonthsLeft(state: CaState): number {
  const to = state.timeline.document.expires;
  if (to < state.date) return 0;
  let months = 0;
  while (addMonths(state.date, months + 1) <= to) months++;
  return months;
}

/**
 * The physical presence count (CA-R03, CA-R08; SRC-074 s.5(1)(c), SRC-075
 * s.28). Its own earliest date is the one the result page's time row gives.
 */
export const presenceCheck = (pathway?: CaPathway) =>
  pathway?.checks.find((check) => check.timeBaseline);

function progress(state: CaState): Progress<CaColumn, CaOutcome> {
  const start = Date.parse(state.timeline.arrived);
  const entry = (column: CaColumn) => {
    const pathway = pathwayOf(
      shownAssessment(state),
      columnPathway(state.timeline, column),
    );
    if (!pathway) return { outcome: 'UNKNOWN' as const, percent: 0 };
    // The label is the route's outcome, as the result page shows it. The bar
    // fills with the presence clock or, for initial PR, the requirements met.
    const outcome = pathway.status;
    const label = {
      outcome,
      ...(outcome === 'FUTURE' &&
        pathway.earliestDate && { earliestDate: pathway.earliestDate }),
    };
    if (outcome === 'MET') return { ...label, percent: 100 };
    const time = presenceCheck(pathway);
    if (time?.earliestDate) {
      const target = Date.parse(time.earliestDate);
      const elapsed = (Date.parse(state.date) - start) / (target - start);
      return {
        ...label,
        percent: Math.round(Math.max(0, Math.min(100, elapsed * 100))),
      };
    }
    if (time) return { ...label, percent: time.status === 'MET' ? 100 : 0 };
    const required = pathway.checks.filter((check) => !check.advisory);
    const met = required.filter((check) => check.status === 'MET').length;
    return {
      ...label,
      percent:
        outcome === 'NOT_MET' || outcome === 'NOT_APPLICABLE'
          ? 0
          : Math.round((met / required.length) * 100),
    };
  };
  // A met citizenship route is not yet citizenship: say which step it is at.
  // Ready when the assessment the details show is met, or lacks only the
  // fees, which are paid with the application (CA-R17; review133-3).
  const cit = entry('cit');
  const shown = pathwayOf(
    shownAssessment(state),
    columnPathway(state.timeline, 'cit'),
  );
  const feesOnly =
    shown?.status === 'UNKNOWN' &&
    shown.checks.every(
      (check) =>
        check.advisory || check.status === 'MET' || check.id === 'CA-R17',
    );
  const applied = state.flags.includes('cit-applied');
  // An application that has finally failed no longer fills the bar.
  const failed =
    applied && (cit.outcome === 'NOT_MET' || cit.outcome === 'NOT_APPLICABLE');
  const step: CaOutcome | undefined =
    state.ending === 'settled' && state.flags.includes('cit-ceremony-invited')
      ? 'CITIZEN'
      : // Applied, unless the assessment is already a final failure, such
        // as every test chance used (review133-1).
        applied && !failed
        ? 'FILED'
        : !failed && (cit.outcome === 'MET' || feesOnly)
          ? 'READY'
          : undefined;
  return {
    pr: entry('pr'),
    cit: step
      ? { outcome: step, percent: 100 }
      : failed
        ? { ...cit, percent: 0 }
        : cit,
  };
}

export const caRules: EvaluationAdapter<
  CaTimeline,
  CaFullResult,
  CaEffect,
  CaColumn,
  CaOutcome,
  CaFestival
> = {
  evaluate: (state) =>
    evaluate(state.timeline, assessedOn(state), state.locale),
  progress,
  route: (state) => state.timeline.goals[0],
  visaMonthsLeft,
  // A trip must end before the work permit does, and before the PR card does
  // as a game setting (a PRTD would also do, SRC-265). It lasts until
  // the first quarter that starts after it ends, so it must also be over by
  // the quarters holding the last workdays to file (filingQuarters).
  canTravel: (state, through) =>
    through <= state.timeline.document.expires &&
    filingQuarters(state).every(
      (last) => last === undefined || (last !== null && through <= last),
    ),
  recordAbsence(state, trip) {
    state.timeline.trips = [
      ...(state.timeline.trips ?? []),
      { departed: trip.from, returned: trip.to },
    ];
    // A trip home is one stay in that country, from the day of leaving
    // Canada until the day of coming back. Citizenship needs its police
    // certificate for 183 days or more in a row (SRC-262 CIT 0002 Q16);
    // the engine checks the lookback and age.
    const stay = { from: trip.from, to: addDays(trip.to, -1) };
    const days = (Date.parse(stay.to) - Date.parse(stay.from)) / dayMs + 1;
    if (days >= values.citPoliceSingleStayDays.value) {
      const residence = (state.timeline.residence ??= {});
      residence.policeStays = [...(residence.policeStays ?? []), stay];
    }
    // The Atlantic application lists every stay abroad; the engine finds
    // those of six months or more that need a certificate (SRC-266).
    const principal = state.timeline.federal?.principal;
    if (principal?.foreignStays)
      principal.foreignStays = [
        ...principal.foreignStays,
        { from: trip.from, until: trip.to, currentCountry: false },
      ];
  },
  earnings: (state) => state.timeline.annualIncome,
  promote(state, multiplier) {
    state.timeline.annualIncome = Math.round(
      state.timeline.annualIncome * multiplier,
    );
    return true;
  },
  // A PR card's expiry does not end PR status (SRC-265); a work permit's
  // does. caRequest writes the lapse into the answers for any later day.
  expired: (state) =>
    state.timeline.document.kind === 'work-permit' &&
    state.timeline.document.expires < state.date,
  applyEffect(state, effect, { setFlags }) {
    const date = state.date;
    const today = state.day.date;
    const atlantic = (state.timeline.atlantic ??= {});
    const principal = ((state.timeline.federal ??= {}).principal ??= {});
    const filed = (state.timeline.filed ??= {});
    switch (effect.type) {
      case 'taxReturn':
        filed.taxReturns = {
          ...filed.taxReturns,
          [Number(today.slice(0, 4)) - 1]: today,
        };
        setFlags(state, ['quarter-tax-filed']);
        return true;
      case 'languageTest': {
        const level = offerLanguageLevel(
          atlantic.offer?.teer ?? state.timeline.job!.teer,
        );
        if (atlantic.language)
          filed.earlierLanguage = [
            ...(filed.earlierLanguage ?? []),
            atlantic.language,
          ];
        atlantic.language = {
          test: 'CELPIP-General',
          resultDate: state.day.date,
          levels: {
            listening: level,
            speaking: level,
            reading: level,
            writing: level,
          },
        };
        setFlags(state, ['language-tested', 'quarter-exam-passed']);
        return true;
      }
      case 'jobOffer':
        atlantic.offer = {
          noc: state.timeline.job?.noc,
          teer: state.timeline.job?.teer,
          hoursPerWeek: 40,
          permanent: true,
          continuousPaidNonseasonal: true,
          eligibleNamedEmployer: true,
          applicantAndPartnerOwnershipPercent: 0,
          ableAndLikelyToAccept: true,
          genuine: true,
        };
        filed.offer = today;
        setFlags(state, ['job-offer']);
        return true;
      case 'settlementPlan':
        atlantic.settlementPlanGivenToEmployer = true;
        filed.settlementPlan = today;
        setFlags(state, ['settlement-plan']);
        return true;
      case 'endorsementRequest': {
        const issued = addMonths(date, b.monthsPerQuarter);
        atlantic.endorsement = {
          province: 'NS',
          issued,
          expires: addMonths(issued, b.endorsementMonths),
          revoked: false,
        };
        return true;
      }
      // A new certificate covers the stays the last one did not.
      case 'policeRequest':
        principal.foreignStays = (principal.foreignStays ?? []).map((stay) =>
          stay.certificateIssued &&
          (!stay.until || stay.certificateIssued >= stay.until)
            ? stay
            : {
                ...stay,
                certificateIssued: addMonths(date, b.monthsPerQuarter),
              },
        );
        return true;
      // Saves from before requests were recorded get the certificates as the
      // letters are read, as they used to.
      case 'endorsement':
        if (!atlantic.endorsement || atlantic.endorsement.expires < date)
          atlantic.endorsement = {
            province: 'NS',
            issued: date,
            expires: addMonths(date, b.endorsementMonths),
            revoked: false,
          };
        state.flags = state.flags.filter(
          (flag) => flag !== 'endorsement-requested',
        );
        return true;
      case 'policeCertificate':
        // Requests record their issue day when made, so the letter only
        // tells of it; a stay without one was never asked for. Only a save
        // from before that, with no issue day at all, gets one here.
        if (!principal.foreignStays?.some((stay) => stay.certificateIssued))
          principal.foreignStays = (principal.foreignStays ?? []).map(
            (stay) => ({ ...stay, certificateIssued: date }),
          );
        setFlags(state, ['police-certificate']);
        return true;
      case 'citizenPoliceRequest':
        filed.citizenPolice = addMonths(date, b.monthsPerQuarter);
        return true;
      case 'signCitizenship':
        state.timeline.filed = filedToday(state).filed;
        setFlags(state, ['cit-applied', 'quarter-cit-applied']);
        return true;
      case 'citizenshipTest':
        filed.tests = [
          ...testSittings(state),
          { on: today, passed: effect.passed },
        ];
        if (effect.passed)
          setFlags(state, ['cit-test-passed', 'quarter-cit-test-passed']);
        return true;
      case 'fileAip':
        state.timeline.filed = filedToday(state).filed;
        return true;
    }
  },
};
