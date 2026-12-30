import {
  activeFamilyMaintenance,
  activeSkilledWorkerFiveYear,
  activeSkilledWorkerRowE,
  activeUkStudentFunds,
  addDays,
  addMonths,
  bnoCriminalityText,
  conflictingSevereDisabilityPremiums,
  continuousRun,
  evaluate,
  evaluateUkStudentFunds,
  excessPremiumCounts,
  familyMaintenanceFields,
  hasFamilyPartnerFiveYear,
  hasSettledSkilledWorkerPartner,
  onSkilledWorkerChild,
  onProtection,
  permissionWithPrincipal,
  skilledWorkerChildBirthFields,
  skilledWorkerFiveYearFields,
  skilledWorkerSettlementFields,
  usesSkilledWorkerChildBirth,
} from '@uk-immigration/engine';
import {
  currentLaw2026_11,
  incomeSupportPremiums,
  ROUTE_GROUPS,
  ukStudentFunds,
} from '@uk-immigration/policy-data';
import type {
  IncomeYear,
  ImmigrationEpisode,
  Locale,
  PersonTimeline,
  SimulationResult,
} from '@uk-immigration/engine';
import { t, type TranslationKey } from '../i18n';
import { displayedRuleSets, policyAsOf } from './uk-policy';
import { countries } from './country-names';
import { MAX_DATE, today, validDate } from './dates';

// Existing UK pages and tests import these from the questionnaire.
export { MAX_DATE, today, validDate };

export const steps = [
  'basic',
  'screening',
  'episodes',
  'absences',
  'income',
  'benefits',
  'relationships',
  'english',
  'date',
  // Append to preserve the step numbers in version 1 drafts.
  'principal',
] as const;
export const shortCircuitKeys = ['criminality'] as const;
export const screeningKeys = ['criminality', 'breach', 'debt'] as const;
export type ScreeningKey = (typeof screeningKeys)[number];
type Screening = Record<ScreeningKey, '' | 'yes' | 'no'> & {
  // Version 1 drafts may retain this obsolete answer; it is ignored.
  protection?: '' | 'yes' | 'no';
};

export interface Draft {
  version: 1;
  step: number;
  completed: boolean;
  simulationDate: string;
  screening: Screening;
  timeline: PersonTimeline;
  principal?: PersonTimeline;
  principalScreening?: Screening;
  principalStep?: number;
  principalCompleted?: boolean;
}

const emptyScreening = (): Screening => ({
  criminality: '',
  breach: '',
  debt: '',
});

export function currentEpisode(draft: Draft) {
  return draft.timeline.episodes
    .filter(
      (episode) =>
        episode.validFrom <= draft.simulationDate &&
        draft.simulationDate <= episode.validTo,
    )
    .sort((a, b) => (a.validFrom < b.validFrom ? 1 : -1))[0];
}

// An application takes six months in the example the official guidance gives
// (SRC-057, Overstaying exceptions). Some take longer, so up to a year may
// have been spent waiting; after that, the person has more likely been away.
const LONGEST_WAIT_MONTHS = 12;

/**
 * The gap before an episode, where short enough to have been spent waiting for
 * its decision. The permission before it may have stayed valid until then
 * (Immigration Act 1971 s 3C, SRC-055), while its papers give the earlier
 * date.
 */
export function gapBefore(episodes: ImmigrationEpisode[], index: number) {
  const { validFrom } = episodes[index];
  const previous = episodes
    .filter((episode) => episode.validFrom < validFrom)
    .sort((a, b) => (a.validTo < b.validTo ? 1 : -1))[0];
  if (!validDate(validFrom) || !previous || !validDate(previous.validTo))
    return undefined;
  const { validTo } = previous;
  const until = addDays(validFrom, -1);
  if (until <= validTo || until > addMonths(validTo, LONGEST_WAIT_MONTHS))
    return undefined;
  return {
    previous: episodes.indexOf(previous),
    validTo,
    until,
    days: (Date.parse(until) - Date.parse(validTo)) / 86_400_000,
  };
}

export function needsPrincipal(draft: Draft): boolean {
  return (
    draft.timeline.skilledWorkerSettledChild === true ||
    currentEpisode(draft)?.role === 'DEPENDANT'
  );
}

/**
 * The permission recorded for later that they would settle on with a principal,
 * where the simulation date itself does not need one: the principal's answers
 * then only serve to project dates from it on (contracts §23).
 */
export function laterDependant(draft: Draft): ImmigrationEpisode | undefined {
  return needsPrincipal(draft)
    ? undefined
    : permissionWithPrincipal(draft.timeline, draft.simulationDate);
}

/**
 * The principal whose answers count. Those that only serve a later date are
 * optional: they count once finished, or once an answer has ended their part.
 */
export function activePrincipal(draft: Draft): PersonTimeline | undefined {
  return needsPrincipal(draft) ||
    (laterDependant(draft) &&
      (draft.principalCompleted || screeningRisk(draft.principalScreening)))
    ? draft.principal
    : undefined;
}

export function canChooseSettledWorkerChild(draft: Draft): boolean {
  return !onSkilledWorkerChild(draft.timeline, draft.simulationDate);
}

export function activePersonDraft(draft: Draft): Draft {
  return draft.principalStep === undefined
    ? draft
    : {
        ...draft,
        step: draft.principalStep,
        timeline: draft.principal!,
        screening: draft.principalScreening!,
      };
}

export function stepSequence(draft: Draft): number[] {
  if (draft.principalStep !== undefined) return [0, 1, 2, 3, 4, 5, 6, 7];
  const principal = needsPrincipal(draft) || laterDependant(draft);
  return [0, 1, 2, ...(principal ? [9] : []), 3, 4, 5, 6, 7, 8];
}

/** The tax year a date falls in, as the year it starts in. */
const taxYearOf = (date: string) =>
  Number(date.slice(0, 4)) - (date.slice(5) < '04-06' ? 1 : 0);

export function taxYearsBefore(date: string, count = 7): string[] {
  // Typed digit by digit, 2029 is first reported as 0002, 0020 and 0202.
  if (!validDate(date) || date.startsWith('0')) return [];
  const current = taxYearOf(date);
  return Array.from({ length: count }, (_, index) => {
    const start = current - index - 1;
    return `${start}-${String(start + 1).slice(-2)}`;
  });
}

export function createDraft(): Draft {
  const simulationDate = today();
  return {
    version: 1,
    step: 0,
    completed: false,
    simulationDate,
    screening: emptyScreening(),
    timeline: {
      dateOfBirth: '',
      nationality: '',
      episodes: [],
      absences: [],
      incomeYears: taxYearsBefore(simulationDate).map((taxYear) => ({
        taxYear,
      })),
      benefits: [],
      relationships: [],
      criminalRecord: [],
      immigrationBreaches: [],
    },
  };
}

export type Action =
  | { type: 'restore'; draft: Draft }
  | { type: 'step'; step: number }
  | { type: 'timeline'; patch: Partial<PersonTimeline>; principal?: boolean }
  | {
      type: 'episode';
      index: number;
      patch: Partial<ImmigrationEpisode>;
      principal?: boolean;
    }
  | { type: 'screening'; key: ScreeningKey; answer: Screening[ScreeningKey] }
  | { type: 'date'; date: string }
  | { type: 'principal-start' }
  | { type: 'principal-return'; completed?: boolean };

export function draftReducer(state: Draft, action: Action): Draft {
  const editingPrincipal = state.principalStep !== undefined;
  switch (action.type) {
    case 'restore': {
      if (!action.draft.completed) return action.draft;
      const restored = { ...action.draft, principalStep: undefined };
      // Drafts saved before the country list (task 49) may hold a code it
      // does not accept: reopen that person's basic details to correct it.
      // An unfinished principal sends the final step back to them.
      const own = !validNationality(restored.timeline.nationality);
      const principal =
        needsPrincipal(restored) &&
        restored.principalCompleted &&
        !validNationality(restored.principal?.nationality ?? '');
      if (!own && !principal)
        return { ...restored, step: stepSequence(restored).at(-1)! };
      return {
        ...restored,
        completed: false,
        ...(principal && { principalCompleted: false }),
        ...(own
          ? { step: 0 }
          : { step: 9, ...(restored.principal && { principalStep: 0 }) }),
      };
    }
    case 'step':
      return {
        ...state,
        [editingPrincipal ? 'principalStep' : 'step']: action.step,
      };
    case 'principal-start':
      return {
        ...state,
        completed: false,
        principalStep: 0,
        principal:
          state.principal ??
          draftReducer(createDraft(), {
            type: 'date',
            date: state.simulationDate,
          }).timeline,
        principalScreening: state.principalScreening ?? emptyScreening(),
      };
    case 'principal-return':
      return {
        ...state,
        principalStep: undefined,
        principalCompleted: action.completed ?? state.principalCompleted,
      };
    case 'timeline': {
      const person =
        editingPrincipal || action.principal ? 'principal' : 'timeline';
      const timeline = {
        ...state[person]!,
        // A comparison worked it out from the principal's answers, other than
        // those about the application on that day.
        ...(person === 'principal' &&
          !('skilledWorkerFiveYear' in action.patch) && {
            takenAsSettledOn: undefined,
          }),
        ...action.patch,
        // Nor does an edit keep the years it took as the same as another.
        ...(action.patch.incomeYears && {
          incomeYears: action.patch.incomeYears.map((row) => ({
            ...row,
            assumed: undefined,
          })),
        }),
      };
      return {
        ...state,
        completed: false,
        [person]: {
          ...timeline,
          ...(!hasFamilyPartnerFiveYear(timeline) && {
            cashSavings: undefined,
            partnerSpecifiedBenefit: undefined,
          }),
        },
        ...(editingPrincipal && { principalCompleted: false }),
      };
    }
    case 'episode': {
      const timeline = action.principal
        ? state.principal!
        : activePersonDraft(state).timeline;
      return draftReducer(state, {
        type: 'timeline',
        principal: action.principal,
        patch: {
          episodes: timeline.episodes.map((episode, index) => {
            if (index !== action.index) return episode;
            const routeChanged =
              action.patch.route !== undefined &&
              action.patch.route !== episode.route;
            const roleChanged =
              action.patch.role !== undefined &&
              action.patch.role !== episode.role;
            const startChanged =
              action.patch.validFrom !== undefined &&
              action.patch.validFrom !== episode.validFrom;
            const previous = episode.studentFunds;
            const next = action.patch.studentFunds;
            return {
              ...episode,
              ...action.patch,
              // A legacy GBP figure does not say whether it was converted.
              // Keep its original filing date when the user changes it.
              ...(next &&
                previous?.appliedOn &&
                previous.appliedOn !== next.appliedOn &&
                previous.cashAmountBasis === undefined &&
                next.cashAmountBasis === undefined &&
                next.cashAmountOn === undefined &&
                (next.cash ?? 0) > 0 && {
                  studentFunds: { ...next, cashAmountOn: previous.appliedOn },
                }),
              // The retained Tier 2 answer belongs to this permission, like
              // its Row E answers: a new route or role clears it (task 197),
              // and so does a new start date (task 200).
              ...(routeChanged && {
                socCode: undefined,
                salary: undefined,
                immigrationSalaryList: undefined,
                skilledWorkerRowE: undefined,
                retainedTier2Application: undefined,
                resettlementScheme: undefined,
                sustainedActivity: undefined,
              }),
              ...(roleChanged && {
                dependantOf: undefined,
                immigrationSalaryList: undefined,
                skilledWorkerRowE: undefined,
                retainedTier2Application: undefined,
              }),
              ...(startChanged && { retainedTier2Application: undefined }),
              // From a comparison link: the end typed here is the grant's own.
              ...(action.patch.validTo !== undefined && {
                recordedTo: undefined,
              }),
              ...(startChanged && { planned: undefined }),
              ...('socCode' in action.patch &&
                action.patch.socCode !== episode.socCode && {
                  skilledWorkerRowE: undefined,
                }),
              ...(routeChanged &&
                action.patch.route !== 'HONG_KONG_BNO' &&
                episode.dependantOf === 'RELATIVE' && {
                  dependantOf: undefined,
                }),
              ...((routeChanged || roleChanged) && {
                globalTalentEndorsement: undefined,
                globalTalentCriteria: undefined,
                familyPermission: undefined,
                innovatorSettlementCriteria: undefined,
                innovatorSettlementEndorser: undefined,
                privateLifeRoute: undefined,
              }),
            };
          }),
        },
      });
    }
    case 'screening':
      return {
        // An answer about the person, as any other.
        ...draftReducer(state, {
          type: 'timeline',
          patch:
            action.key === 'breach' && action.answer === 'no'
              ? { immigrationBreaches: [] }
              : {},
        }),
        [editingPrincipal ? 'principalScreening' : 'screening']: {
          ...(editingPrincipal ? state.principalScreening : state.screening),
          [action.key]: action.answer,
        },
      };
    case 'date': {
      const withIncomeWindow = (timeline: PersonTimeline) => ({
        ...timeline,
        incomeYears: [
          ...timeline.incomeYears,
          ...visibleIncomeYears({
            ...state,
            timeline,
            simulationDate: action.date,
          }).filter((row) => !timeline.incomeYears.includes(row)),
        ],
      });
      return {
        ...state,
        completed: false,
        simulationDate: action.date,
        timeline: withIncomeWindow(state.timeline),
        ...(state.principal && {
          principal: withIncomeWindow(state.principal),
        }),
      };
    }
  }
}

/**
 * A comparison's assumptions count only on a day that needs them (contracts
 * §24): on one the permission entered still covers, or once a later one is
 * entered, its end is as entered, and before the day assumed the principal has
 * not settled. Not in the reducer: a date being typed passes through others.
 */
export function neededAssumptions(draft: Draft): Draft {
  if (
    ![draft.timeline, draft.principal].some(
      (timeline) =>
        timeline?.takenAsSettledOn ||
        timeline?.episodes.some(({ recordedTo }) => recordedTo),
    )
  )
    return draft;
  const date = draft.simulationDate;
  const onDate = ({
    takenAsSettledOn: settled,
    ...timeline
  }: PersonTimeline): PersonTimeline => ({
    ...timeline,
    ...(settled && settled <= date && { takenAsSettledOn: settled }),
    episodes: timeline.episodes.map(({ recordedTo, ...episode }) =>
      recordedTo
        ? date <= recordedTo ||
          timeline.episodes.some((e) => e.validFrom > episode.validFrom)
          ? { ...episode, validTo: recordedTo }
          : { ...episode, recordedTo }
        : episode,
    ),
  });
  return {
    ...draft,
    timeline: onDate(draft.timeline),
    ...(draft.principal && { principal: onDate(draft.principal) }),
  };
}

/**
 * How many tax years are asked about: seven or, for someone working on
 * Protection Work and Study, every complete one since that permission began,
 * which is all its rule can count (ES-PROTECTION-CONTRIBUTION).
 */
function incomeYearCount({ timeline, simulationDate }: Draft): number {
  if (
    !validDate(simulationDate) ||
    timeline.episodes.some(
      ({ validFrom, validTo }) => !validDate(validFrom) || !validDate(validTo),
    )
  )
    return 7;
  const { episodes } = continuousRun(
    timeline,
    simulationDate,
    ({ route }) => route === 'PROTECTION_WORK_AND_STUDY',
  );
  const current = episodes.at(-1);
  if (current?.role !== 'MAIN' || current.sustainedActivity !== 'WORK')
    return 7;
  // Never from before birth, however the start was mistyped.
  const [, from] = [timeline.dateOfBirth, episodes[0].validFrom].sort();
  const first = taxYearOf(from) + (from.slice(5) === '04-06' ? 0 : 1);
  return Math.max(7, taxYearOf(simulationDate) - first);
}

/** The tax years asked about, latest first, with what was filled in. */
export function visibleIncomeYears(draft: Draft): IncomeYear[] {
  const { incomeYears } = draft.timeline;
  return taxYearsBefore(draft.simulationDate, incomeYearCount(draft)).map(
    (taxYear) =>
      incomeYears.find((row) => row.taxYear === taxYear) ?? { taxYear },
  );
}

// Keep only the given answers that are present.
function answered<T extends object>(values: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value !== undefined),
  ) as Partial<T>;
}

// The episode's follow-up questions, each shown for its route and role.
function activeEpisode(
  episode: ImmigrationEpisode,
  assessesStudentFunds: boolean,
  rowE: ImmigrationEpisode['skilledWorkerRowE'],
  shareRetainedTier2: boolean,
): ImmigrationEpisode {
  const {
    dependantOf,
    globalTalentEndorsement,
    globalTalentCriteria,
    familyPermission,
    innovatorSettlementEndorser,
    innovatorSettlementCriteria,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    studentFunds,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    skilledWorkerRowE,
    retainedTier2Application,
    privateLifeRoute,
    resettlementScheme,
    sustainedActivity,
    socCode,
    salary,
    immigrationSalaryList,
    ...rest
  } = episode;
  const main = episode.role === 'MAIN';
  const is = (route: ImmigrationEpisode['route']) => episode.route === route;
  const talent = is('GLOBAL_TALENT') && main;
  const innovator = is('INNOVATOR_FOUNDER') && main;
  return {
    ...rest,
    ...answered({
      skilledWorkerRowE: rowE,
      retainedTier2Application: shareRetainedTier2
        ? retainedTier2Application
        : undefined,
      studentFunds: assessesStudentFunds
        ? activeUkStudentFunds(episode)
        : undefined,
      dependantOf:
        !main && (dependantOf !== 'RELATIVE' || is('HONG_KONG_BNO'))
          ? dependantOf
          : undefined,
      globalTalentEndorsement: talent ? globalTalentEndorsement : undefined,
      globalTalentCriteria:
        talent &&
        (globalTalentEndorsement === 'ARTS_COUNCIL_ENGLAND' ||
          globalTalentEndorsement === 'TECH_NATION')
          ? globalTalentCriteria
          : undefined,
      familyPermission:
        is('FAMILY_PARTNER_OR_PARENT') && main ? familyPermission : undefined,
      innovatorSettlementEndorser: innovator
        ? innovatorSettlementEndorser
        : undefined,
      innovatorSettlementCriteria: innovator
        ? innovatorSettlementCriteria
        : undefined,
      privateLifeRoute:
        is('FAMILY_AND_PRIVATE_LIFE') && main ? privateLifeRoute : undefined,
      resettlementScheme: is('SAFE_AND_LEGAL') ? resettlementScheme : undefined,
      sustainedActivity: is('PROTECTION_WORK_AND_STUDY')
        ? sustainedActivity
        : undefined,
      socCode: is('SKILLED_WORKER') ? socCode : undefined,
      salary: is('SKILLED_WORKER') ? salary : undefined,
      immigrationSalaryList:
        is('SKILLED_WORKER') && main ? immigrationSalaryList : undefined,
    }),
  };
}

const activeScreening = ({ criminality, breach, debt }: Screening) => ({
  criminality,
  breach,
  debt,
});

/**
 * The answers the questionnaire currently shows. Answers it hides (a step or
 * question whose condition no longer holds, income outside the tax years
 * before the simulation date) stay in the local draft for when they apply
 * again, but are not shared or assessed.
 */
export function activeUkAnswers(draft: Draft): Draft {
  const person = (
    timeline: PersonTimeline,
    screening: Screening | undefined,
    principal: boolean,
    assessesPerson: boolean,
  ): PersonTimeline => {
    const {
      settled,
      asylumSupportRepayment,
      protectionStatusRevoked,
      cashSavings,
      partnerSpecifiedBenefit,
      skilledWorkerSettledChild,
      skilledWorkerChildBirth,
      skilledWorkerFiveYear,
      familyMaintenance,
      takenAsSettledOn,
      ...rest
    } = timeline;
    const partner = hasFamilyPartnerFiveYear(timeline);
    const protectionRoute = timeline.episodes.some((episode) =>
      ROUTE_GROUPS[episode.route].some((group) => group === 'PROTECTION'),
    );
    const years = visibleIncomeYears({ ...draft, timeline }).map(
      (row) => row.taxYear,
    );
    const child = principal
      ? undefined
      : skilledWorkerChildBirthFields(
          timeline,
          draft.principal,
          draft.simulationDate,
        );
    const filing = child?.evidence
      ? skilledWorkerChildBirth?.filing
      : undefined;
    const filingFields =
      filing &&
      skilledWorkerChildBirthFields(timeline, draft.principal, filing.date);
    const settlement = skilledWorkerSettlementQuestions(
      timeline,
      draft.simulationDate,
      screening,
    );
    return {
      ...rest,
      episodes: timeline.episodes.map((episode) =>
        activeEpisode(
          episode,
          assessesPerson,
          settlement?.applies && settlement.current === episode
            ? activeSkilledWorkerRowE(timeline, episode, draft.simulationDate)
            : undefined,
          !!settlement?.retainedTier2Grants.includes(episode),
        ),
      ),
      incomeYears: timeline.incomeYears.filter((row) =>
        years.includes(row.taxYear),
      ),
      immigrationBreaches:
        screening?.breach === 'yes'
          ? timeline.immigrationBreaches.map(({ article31, ...breach }) =>
              breach.type === 'ILLEGAL_ENTRY' && article31 !== undefined
                ? { ...breach, article31 }
                : breach,
            )
          : [],
      ...answered({
        skilledWorkerSettledChild:
          principal || !canChooseSettledWorkerChild(draft)
            ? undefined
            : skilledWorkerSettledChild,
        skilledWorkerChildBirth:
          child?.birth && skilledWorkerChildBirth
            ? answered({
                bornInUk: skilledWorkerChildBirth.bornInUk,
                birthCertificate: child.evidence
                  ? skilledWorkerChildBirth.birthCertificate
                  : undefined,
                filing:
                  filing && filingFields?.evidence
                    ? {
                        ...filing,
                        care: filingFields.care ? filing.care : undefined,
                      }
                    : undefined,
              })
            : undefined,
        settled: principal ? settled : undefined,
        takenAsSettledOn: principal ? takenAsSettledOn : undefined,
        skilledWorkerFiveYear:
          skilledWorkerFiveYear &&
          skilledWorkerFiveYearQuestions(
            timeline,
            draft.simulationDate,
            screening,
          )
            ? activeSkilledWorkerFiveYear(timeline, draft.simulationDate)
            : undefined,
        asylumSupportRepayment: protectionRoute
          ? asylumSupportRepayment
          : undefined,
        protectionStatusRevoked: onProtection(timeline, draft.simulationDate)
          ? protectionStatusRevoked
          : undefined,
        cashSavings: partner ? cashSavings : undefined,
        partnerSpecifiedBenefit: partner ? partnerSpecifiedBenefit : undefined,
        familyMaintenance:
          assessesPerson && familyMaintenance
            ? activeFamilyMaintenance(timeline, draft.simulationDate)
            : undefined,
      }),
    };
  };
  const { principalScreening, principalCompleted, ...applicant } = draft;
  const principal = activePrincipal(draft);
  // The step being edited in the principal's answers is not an answer.
  delete applicant.principalStep;
  delete applicant.principal;
  return {
    ...applicant,
    screening: activeScreening(draft.screening),
    timeline: person(
      draft.timeline,
      draft.screening,
      false,
      !simulationScreening(draft).blocked,
    ),
    ...(principal &&
      answered({
        principal: person(
          principal,
          principalScreening,
          true,
          !screeningRisk(principalScreening),
        ),
        principalScreening:
          principalScreening && activeScreening(principalScreening),
        principalCompleted,
      })),
  };
}

export function assessesSettledWorkerDependant(draft: Draft): boolean {
  return (
    !!draft.principal &&
    (usesSkilledWorkerChildBirth(
      draft.timeline,
      draft.principal,
      draft.simulationDate,
    ) ||
      hasSettledSkilledWorkerPartner(
        draft.timeline,
        draft.principal,
        draft.simulationDate,
      ))
  );
}

/** An answer that ends the questionnaire: it needs regulated advice. */
export function screeningRisk(screening?: Screening) {
  return shortCircuitKeys.some((key) => screening?.[key] === 'yes');
}

export function skilledWorkerSettlementQuestions(
  timeline: PersonTimeline,
  date: string,
  screening?: Screening,
) {
  if (
    screeningRisk(screening) ||
    !validDate(date) ||
    timeline.episodes.some(
      ({ validFrom, validTo }) => !validDate(validFrom) || !validDate(validTo),
    )
  )
    return undefined;
  return skilledWorkerSettlementFields(timeline, date);
}

/** The HC 791 questions on the date step, with the guards of the row E ones. */
export function skilledWorkerFiveYearQuestions(
  timeline: PersonTimeline,
  date: string,
  screening?: Screening,
) {
  if (
    screeningRisk(screening) ||
    !validDate(date) ||
    timeline.episodes.some(
      ({ validFrom, validTo }) => !validDate(validFrom) || !validDate(validTo),
    )
  )
    return undefined;
  return skilledWorkerFiveYearFields(timeline, date);
}

/** That principal, unless an answer means they need advice first. */
export function assessedPrincipal(draft: Draft) {
  return screeningRisk(draft.principalScreening)
    ? undefined
    : activePrincipal(draft);
}

export function simulationScreening(draft: Draft) {
  const applicantRisk = screeningRisk(draft.screening);
  const principalRisk =
    needsPrincipal(draft) &&
    !!draft.principal &&
    screeningRisk(draft.principalScreening);
  const principalOnly =
    !applicantRisk && principalRisk && assessesSettledWorkerDependant(draft);
  return {
    blocked: (applicantRisk || principalRisk) && !principalOnly,
    blockedByPrincipal: !applicantRisk && principalRisk,
    principalOnly,
  };
}

export function runSimulation(
  draft: Draft,
  locale: Locale = 'zh-CN',
): SimulationResult {
  const { blocked, blockedByPrincipal, principalOnly } =
    simulationScreening(draft);
  if (blocked) {
    // The Home Office has said how its new requirement will apply to Hong Kong
    // BN(O). The screening can stop before the route is known.
    const route = currentEpisode(
      blockedByPrincipal ? { ...draft, timeline: draft.principal! } : draft,
    )?.route;
    const bno =
      !route || route === 'HONG_KONG_BNO'
        ? `${locale === 'en' ? ' ' : ''}${route ? '' : t('screening.ifBno', locale)}${bnoCriminalityText((zh, en) => (locale === 'en' ? en : zh), false)}`
        : '';
    // The screening does not collect details needed for CriminalEvent entries.
    return {
      policyAsOf,
      byRuleSet: {},
      shortCircuit: {
        reason: 'CRIMINALITY',
        message: `${blockedByPrincipal ? t('principal.prefix', locale) : ''}${t('screening.message', locale)}${bno}`,
      },
    };
  }
  // A principal for later who needs advice does not stop the applicant's own
  // result. The engine then says that nothing is projected from them; it only
  // reads that there is a criminal record, of which no details are asked.
  const principalNeedsAdvice =
    !!laterDependant(draft) && screeningRisk(draft.principalScreening);
  const result = evaluate({
    locale,
    ruleSetIds: displayedRuleSets
      .filter((ruleSet) => !principalOnly || ruleSet.kind === 'LAW')
      .map((ruleSet) => ruleSet.id),
    simulationDate: draft.simulationDate,
    timeline: {
      ...draft.timeline,
      incomeYears: visibleIncomeYears(draft),
      governmentDebt: { outstanding: draft.screening.debt === 'yes' },
    },
    ...(draft.principal && {
      principal: principalNeedsAdvice
        ? {
            ...createDraft().timeline,
            criminalRecord: [{ date: draft.simulationDate }],
          }
        : {
            ...draft.principal,
            incomeYears: visibleIncomeYears({
              ...draft,
              timeline: draft.principal,
            }),
            ...(draft.principalScreening?.debt && {
              governmentDebt: {
                outstanding: draft.principalScreening.debt === 'yes',
              },
            }),
          },
    }),
  });
  if (principalOnly) {
    for (const { id, kind } of displayedRuleSets) {
      if (kind === 'ANNOUNCED') {
        result.byRuleSet[id] = {
          outcome: 'REQUIRES_REGULATED_REVIEW',
          rules: [],
          assumptions: [],
        };
      }
    }
    result.shortCircuit = {
      reason: 'CRIMINALITY',
      message: t('screening.settledWorkerPartner', locale),
    };
  }
  // The Student application check is separate from settlement and game saves.
  const studentFundsChecks = evaluateUkStudentFunds(
    draft.timeline.episodes,
    locale,
  );
  return {
    ...result,
    policyAsOf,
    ...(studentFundsChecks.length && { studentFundsChecks }),
  };
}

export function runPrincipalSimulation(
  draft: Draft,
  locale: Locale = 'zh-CN',
): SimulationResult | undefined {
  if (!draft.principal) return undefined;
  return runSimulation(
    {
      ...draft,
      timeline: draft.principal,
      screening: draft.principalScreening ?? {
        ...emptyScreening(),
        debt: draft.principal.governmentDebt?.outstanding ? 'yes' : 'no',
      },
      principal: undefined,
      principalScreening: undefined,
    },
    locale,
  );
}

/**
 * The principal's own result under current law on the day a comparison takes
 * them as settled first (`takenAsSettledOn`, contracts §24).
 */
const principalOnSettling = (active: Draft, locale?: Locale) =>
  runPrincipalSimulation(
    { ...active, simulationDate: active.principal!.takenAsSettledOn! },
    locale,
  )?.byRuleSet[currentLaw2026_11.ruleSetId];

/**
 * Whether they meet everything that day on another route than the 5 years of a
 * Skilled Worker, the only one an earlier refusal bars: then it has no bearing.
 */
export function settlesDespiteRefusal(draft: Draft): boolean {
  const law = principalOnSettling(activeUkAnswers(draft));
  return (
    law?.outcome === 'LIKELY_ELIGIBLE' &&
    !law.decidedBy?.includes('CL-SW-RESIDENCE-5Y')
  );
}

/**
 * What to say where a comparison takes the principal as settled first
 * (`takenAsSettledOn`, contracts §24): by which residence rule, where their own
 * result on that day tells, and what it rests on. A refusal before it only bars
 * a 5-year Skilled Worker application, which has questions of its own.
 */
export function principalSettledFirst(draft: Draft, locale: Locale): string {
  const active = activeUkAnswers(draft);
  const principal = active.principal!;
  const law = principalOnSettling(active, locale);
  const complete =
    law?.rules.filter(
      ({ id, status }) => /^CL-.*-RESIDENCE/.test(id) && status === 'PASS',
    ) ?? [];
  const by =
    complete.length > 1
      ? complete.find(
          ({ id }) =>
            law!.outcome === 'LIKELY_ELIGIBLE' && law!.decidedBy?.includes(id),
        )
      : complete[0];
  const refusable =
    by?.id === 'CL-SW-RESIDENCE-5Y' &&
    skilledWorkerFiveYearQuestions(
      principal,
      active.simulationDate,
      active.principalScreening,
    )?.refused;
  return t(
    refusable
      ? 'principal.takenAsSettledUnrefused'
      : 'principal.takenAsSettled',
    locale,
  )
    .replace('{date}', principal.takenAsSettledOn!)
    .replace(
      '{by}',
      by
        ? t('principal.takenAsSettledBy', locale).replace('{title}', by.title)
        : '',
    );
}

export type Errors = Record<string, TranslationKey>;

const validNationality = (code: string) =>
  countries.some((c) => c.code === code);

const dateInputTypes = ['date', 'month', 'datetime-local'];
// The type the page gave an input: a browser without month inputs shows one
// as a text box and reports its type as text.
const givenType = (input: HTMLInputElement) =>
  input.getAttribute?.('type') ?? input.type;

// Some browsers still let a date, month or date-and-time input take a year
// of more than four digits. Each questionnaire form checks those inputs'
// changes before the field's own handler: such a value is not written, the
// answer keeps its previous value, and the field says why. Other inputs,
// such as free text, are not checked.
export function keepFourDigitYears(
  event: { target: EventTarget; stopPropagation(): void },
  setErrors: (update: (errors: Errors) => Errors) => void,
) {
  const input = event.target as HTMLInputElement;
  if (!dateInputTypes.includes(givenType(input))) return;
  if (!/^\d{5,}-/.test(input.value)) return;
  event.stopPropagation();
  setErrors((errors) => ({ ...errors, [input.id]: 'form.yearDigits' }));
}

// Nobody living was born before 1900, no question is about anyone further
// back, and no permission or plan reaches past 2100.
export const wrongYear = (date?: string) =>
  !!date && /^\d{4}-/.test(date) && (date < '1900' || date >= '2101');

/**
 * Once the errors of a step are shown: opens the collapsed sections with one
 * in them, also those closed by hand since it was first shown, and moves to
 * the first.
 */
export function goToErrors(ids: string[]) {
  requestAnimationFrame(() => {
    const fields = ids.map((id) => document.getElementById(id));
    for (const field of fields)
      field?.closest('details')?.setAttribute('open', '');
    fields[0]?.focus();
  });
}

// Each questionnaire form checks the years of its date inputs before the step
// itself is: a clearly mistyped one keeps the page there, its field says why
// and takes the focus. Only here, and not while it is typed: 2029 is first
// reported as 0002, 0020 and 0202, and answers saved before with such a year
// are still read and assessed.
export function stopAtWrongYears(
  event: {
    currentTarget: HTMLFormElement;
    preventDefault(): void;
    stopPropagation(): void;
  },
  setErrors: (errors: Errors) => void,
) {
  const ids = Array.from(event.currentTarget.querySelectorAll('input'))
    .filter(
      (input) =>
        dateInputTypes.includes(givenType(input)) && wrongYear(input.value),
    )
    .map(({ id }) => id);
  if (!ids.length) return;
  event.preventDefault();
  event.stopPropagation();
  setErrors(Object.fromEntries(ids.map((id) => [id, 'error.year'])));
  goToErrors(ids);
}

// A year message explains only the change it stopped. The next change written
// to the draft, such as removing a row or answering another question, takes
// every such message away.
export function withoutYearErrors(errors: Errors): Errors {
  const kept = Object.entries(errors).filter(
    ([, key]) => key !== 'form.yearDigits',
  );
  return kept.length === Object.keys(errors).length
    ? errors
    : Object.fromEntries(kept);
}

export function ukStudentFundsInputErrors(value: object): Errors {
  const errors: Errors = {};
  for (const [key, answer] of Object.entries(value)) {
    if (answer === undefined) continue;
    switch (key) {
      case 'applicationKind':
        if (
          !(
            ukStudentFunds.exemptions.applicationKinds as readonly unknown[]
          ).includes(answer)
        )
          errors[key] = 'error.required';
        break;
      case 'studyType':
        if (
          !(ukStudentFunds.course.types as readonly unknown[]).includes(answer)
        )
          errors[key] = 'error.required';
        break;
      case 'cashAmountBasis':
        if (
          !(ukStudentFunds.cash.amountBases as readonly unknown[]).includes(
            answer,
          )
        )
          errors[key] = 'error.required';
        break;
      case 'cashAmountOn':
      case 'appliedOn':
      case 'residenceFrom':
      case 'cashFrom':
      case 'cashThrough':
      case 'cashEvidenceOn':
      case 'loanLetterOn':
        if (typeof answer !== 'string' || !validDate(answer))
          errors[key] = 'error.date';
        break;
      case 'courseMonths':
      case 'outstandingFees':
      case 'accommodationDeposit':
      case 'cash':
      case 'officialSponsorship':
      case 'studentLoan':
        if (
          typeof answer !== 'number' ||
          !Number.isFinite(answer) ||
          answer < 0 ||
          (key === 'courseMonths' && answer === 0)
        )
          errors[key] =
            key === 'courseMonths'
              ? 'studentFunds.monthsError'
              : 'error.number';
        break;
    }
  }
  return errors;
}

export function familyMaintenanceInputErrors(value: object): Errors {
  const errors: Errors = {};
  const count = (input: unknown) =>
    typeof input === 'number' && Number.isSafeInteger(input) && input >= 0;
  for (const [key, answer] of Object.entries(value)) {
    if (answer === undefined) continue;
    switch (key) {
      case 'applicationDate':
      case 'decisionDate':
        if (typeof answer !== 'string' || !validDate(answer))
          errors[key] = 'error.date';
        break;
      case 'weeklyNetIncome':
      case 'cashSavings':
      case 'weeklyHousing':
      case 'weeklyCouncilTax':
        if (
          typeof answer !== 'number' ||
          answer < 0 ||
          !Number.isSafeInteger(Math.round(answer * 100)) ||
          Math.round(answer * 100) / 100 !== answer
        )
          errors[key] = 'benefits.maintenance.moneyError';
        break;
      case 'dependentChildren':
        if (!count(answer)) errors[key] = 'benefits.maintenance.countError';
        break;
      case 'adultCoupleWithOnlyChildDependants':
      case 'premiumsConfirmed':
      case 'evidence':
      case 'accommodation':
        if (typeof answer !== 'boolean') errors[key] = 'error.required';
        break;
      case 'premiumCounts':
        if (!answer || typeof answer !== 'object' || Array.isArray(answer)) {
          errors[key] = 'error.required';
          break;
        }
        for (const [premium, units] of Object.entries(answer)) {
          if (!(incomeSupportPremiums as readonly string[]).includes(premium))
            errors[key] = 'error.required';
          else if (units !== undefined && !count(units))
            errors[`premium-${premium}`] = 'benefits.maintenance.countError';
        }
        break;
      default:
        errors[key] = 'error.required';
    }
  }
  return errors;
}

export function validateStep(draft: Draft): Errors {
  const errors: Errors = {};
  const date = (id: string, value: string) => {
    if (!validDate(value)) errors[id] = 'error.date';
  };
  const range = (
    prefix: string,
    from: string,
    to: string,
    optionalEnd = false,
  ) => {
    date(`${prefix}-from`, from);
    if (to || !optionalEnd) date(`${prefix}-to`, to);
    if (validDate(from) && validDate(to) && to < from)
      errors[`${prefix}-to`] = 'error.range';
  };
  const amount = (id: string, value: number | undefined) => {
    if (value !== undefined && (!Number.isFinite(value) || value < 0))
      errors[id] = 'error.number';
  };
  const { timeline, simulationDate } = draft;
  const validateRowE = (
    episode: ImmigrationEpisode,
    i: number,
    person: PersonTimeline,
    principal = false,
  ) => {
    const rowE = skilledWorkerSettlementQuestions(
      person,
      simulationDate,
      principal ? draft.principalScreening : draft.screening,
    );
    if (!rowE?.qualifying || rowE.current !== episode) return;
    const prefix = `${principal ? 'principal-' : ''}episode-${i}-row-e`;
    const fields = rowE.confirmed!;
    amount(`${prefix}-eligiblePay`, fields.eligiblePay);
    if (rowE.acceptsAllowances)
      amount(`${prefix}-eligibleAllowances`, fields.eligibleAllowances);
    if (rowE.cappedPay) amount(`${prefix}-cappedPay`, fields.cappedPay);
    const { weeklyHours, nationalFte } = fields;
    if (weeklyHours !== undefined && !(weeklyHours > 0))
      errors[`${prefix}-weeklyHours`] = 'error.positive';
    if (rowE.nationalFte && nationalFte !== undefined && !(nationalFte > 0))
      errors[`${prefix}-nationalFte`] = 'error.positive';
  };
  const validateMaintenance = (person: PersonTimeline, principal = false) => {
    const { applies, confirmed, usesMaintenance } = familyMaintenanceFields(
      person,
      simulationDate,
    );
    if (!applies) return;
    const prefix = `${principal ? 'principal-' : ''}family-maintenance-`;
    const proposedDecision =
      draft.step === 8 && usesMaintenance
        ? activeFamilyMaintenance(person, simulationDate)?.decisionDate
        : undefined;
    if (
      proposedDecision &&
      validDate(proposedDecision) &&
      proposedDecision < simulationDate
    )
      errors[`${prefix}decisionDate`] =
        'benefits.maintenance.decisionBeforeApplication';
    if (!confirmed) return;
    const {
      decisionDate,
      adultCoupleWithOnlyChildDependants,
      dependentChildren,
      premiumsConfirmed,
      premiumCounts,
      ...visible
    } = confirmed;
    const visibleAnswers = {
      ...visible,
      decisionDate,
      adultCoupleWithOnlyChildDependants,
      ...(adultCoupleWithOnlyChildDependants === true && {
        dependentChildren,
        premiumsConfirmed,
        premiumCounts,
      }),
    };
    for (const [key, error] of Object.entries(
      familyMaintenanceInputErrors(visibleAnswers),
    ))
      errors[`${prefix}${key}`] = error;
    // The engine reads the counts only when the maintenance basis decides
    // the result, so the rate and count checks apply only then.
    if (adultCoupleWithOnlyChildDependants === true && usesMaintenance) {
      if (conflictingSevereDisabilityPremiums(premiumCounts))
        for (const tier of ['severeDisabilityLower', 'severeDisabilityHigher'])
          errors[`${prefix}premium-${tier}`] ??=
            'benefits.maintenance.severeDisabilityError';
      for (const { premium, perChild } of excessPremiumCounts(
        premiumCounts,
        dependentChildren,
      ))
        errors[`${prefix}premium-${premium}`] ??=
          premium === 'family'
            ? 'benefits.maintenance.premiumFamilyError'
            : premium === 'carer'
              ? 'benefits.maintenance.premiumCarerError'
              : perChild
                ? 'benefits.maintenance.premiumChildError'
                : 'benefits.maintenance.premiumOnceError';
    }
  };
  switch (draft.step) {
    case 0:
      date('dob', timeline.dateOfBirth);
      if (
        timeline.dateOfBirth > today() ||
        timeline.dateOfBirth > draft.simulationDate
      )
        errors.dob = 'error.dob';
      if (!validNationality(timeline.nationality))
        errors.nationality = 'error.nationality';
      if (draft.principalStep !== undefined && timeline.settled)
        date('principal-settled-date', timeline.settled.date);
      break;
    case 1:
      for (const key of screeningKeys)
        if (!draft.screening[key]) errors[key] = 'error.required';
      if (draft.screening.breach === 'yes') {
        if (!timeline.immigrationBreaches.length)
          errors.breaches = 'breaches.required';
        timeline.immigrationBreaches.forEach((breach, i) =>
          date(`breach-${i}-date`, breach.date),
        );
      }
      break;
    case 2:
      timeline.episodes.forEach((episode, i) => {
        range(`episode-${i}`, episode.validFrom, episode.validTo);
        if (episode.role === 'DEPENDANT' && !episode.dependantOf)
          errors[`episode-${i}-dependantOf`] = 'error.required';
        const studentFunds = activeUkStudentFunds(episode);
        if (studentFunds)
          for (const [key, error] of Object.entries(
            ukStudentFundsInputErrors(studentFunds),
          ))
            errors[`episode-${i}-student-${key}`] = error;
        if (episode.route === 'SKILLED_WORKER') {
          if (episode.socCode && !/^\d{4}$/.test(episode.socCode))
            errors[`episode-${i}-soc`] = 'error.soc';
          amount(`episode-${i}-salary`, episode.salary);
          if (episode.skilledWorkerRowE) validateRowE(episode, i, timeline);
        }
      });
      break;
    case 3:
      timeline.absences.forEach((absence, i) =>
        range(`absence-${i}`, absence.from, absence.to),
      );
      break;
    case 4:
      if (
        hasFamilyPartnerFiveYear(timeline) &&
        timeline.cashSavings !== undefined &&
        (!Number.isInteger(timeline.cashSavings) || timeline.cashSavings < 0)
      )
        errors['cash-savings'] = 'error.savings';
      visibleIncomeYears(draft).forEach((row) => {
        amount(`${row.taxYear}-earnings`, row.earnings);
        amount(`${row.taxYear}-partner`, row.partnerEarnings);
      });
      break;
    case 5:
      validateMaintenance(timeline);
      timeline.benefits.forEach((benefit, i) =>
        range(`benefit-${i}`, benefit.from, benefit.to ?? '', true),
      );
      break;
    case 8:
      date('simulationDate', draft.simulationDate);
      if (
        validDate(draft.simulationDate) &&
        timeline.dateOfBirth > draft.simulationDate
      )
        errors.simulationDate = 'error.dob';
      if (validDate(simulationDate)) {
        validateMaintenance(timeline);
        const principal = assessedPrincipal(draft);
        if (principal) validateMaintenance(principal, true);
        timeline.episodes.forEach((episode, i) => {
          if (episode.skilledWorkerRowE) validateRowE(episode, i, timeline);
        });
        principal?.episodes.forEach((episode, i) => {
          if (episode.skilledWorkerRowE)
            validateRowE(episode, i, principal, true);
        });
      }
      break;
    case 9:
      if (!draft.principalCompleted && !laterDependant(draft))
        errors.principal = 'principal.required';
      break;
  }
  return errors;
}
