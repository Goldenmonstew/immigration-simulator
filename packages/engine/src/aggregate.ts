import {
  currentLaw2026_11 as cl,
  earnedSettlement2026_11 as es,
  publicFundsBenefits,
  routeNames,
} from '@uk-immigration/policy-data';
import type { CefrLevel, Route, RouteGroup } from '@uk-immigration/policy-data';
import { TAX_YEAR_START, addDays, addYears, taxYearOf } from './dates';
import { lastIncome, withIncomeCarried } from './income';
import {
  continuousRun,
  episodeOn,
  firstDue,
  nextKnownApplicationDate,
  permissionChanges,
  settledBy,
  timelineAtFiling,
} from './residence';
import { nameIn, runRule, textFor } from './rule';
import type { Lang } from './rule';
import {
  ageExempt,
  bnoB2Reminder,
  clEnglish,
  englishNeeded,
  exemptAgeFrom,
  fifteenYearsFrom,
  mayBeExcepted,
  settlementEnglish,
  settlementKol,
} from './rules/current-law/english';
import type { SettlementLanguageRoute } from './rules/current-law/english';
import {
  CEFR_ORDER,
  esHighestTalent,
  historicalEventsAssumption,
  isAdultOn,
  meetsCefr,
} from './rules/es-requirements';
import {
  familyChildPathway,
  familyFiveYearStart,
  familyTenYearResidence,
  globalTalentDependantPathway,
  globalTalentQualifying,
  hongKongBnoDependant,
  hongKongBnoDependantPathway,
  hongKongBnoResidence,
  innovatorFounderResidence,
  longResidence,
  privateLifeQualifying,
  protectionFiling,
  onFamilyPartner,
  onHongKongBno,
  onProtection,
  onSkilledWorker,
  onSkilledWorkerChild,
  onSkilledWorkerPartner,
  skilledWorkerChildFiling,
  skilledWorkerPartnerRoute,
  ukAncestryResidence,
} from './rules/current-law';
import {
  applicationPresence,
  byPrincipalsRoute,
  heldOtherwise,
  minorOn,
  protectionPermission,
  spaced,
  usesSkilledWorkerChildBirth,
  permissionWithPrincipal,
  selectsSkilledWorkerSettledChild,
  withShortestPeriods,
} from './rules/current-law/shared';
import {
  principalOpenOn,
  restsOn,
  titlesOf,
} from './rules/current-law/dependants';
import {
  familyFiveYearFiling,
  formerFamilyChildAssumption,
} from './rules/current-law/family';
import { adultChildResidence } from './rules/current-law/hong-kong-bno';
import {
  pendingOnJointDay,
  principalPeriodStart,
  principalSkilledWorkerRoute,
  SALARY_RULES,
  fiveYearBasis,
  firstSkilledWorkerFiling,
  skilledWorkerFiling,
  skilledWorkerFiveYearReformed,
  skilledWorkerResidence,
  underEarnedSettlementRules,
  takenAsSettledNote,
} from './rules/current-law/skilled-worker';
import {
  currentLawApplicationPresence,
  isTemporary,
  scopeOfLater,
} from './rules/current-law/scope';
import {
  heldOnEarlierGrant,
  longResidenceCloses,
} from './rules/current-law/long-residence';
import {
  earningsGiven,
  isShortFirstYear,
  publicFundsClearDate,
} from './rules/es-contribution';
import {
  esDependantSettlement,
  principalAssumption,
} from './rules/es-dependant';
import {
  illegalEntryExtraYears,
  protectionBaseYears,
  protectionWorkEarnings,
} from './rules/es-protection';
import {
  esProtectionRouteOn,
  esQualifyingResidence,
  esRouteOn,
  esSameBasisOn,
  groupsOf,
} from './rules/es-residence';
import type {
  ForDependants,
  ImmigrationEpisode,
  IsoDate,
  PersonTimeline,
  PrincipalApplication,
  PrincipalNeeds,
  PrincipalShort,
  Rule,
  RuleContext,
  RuleId,
  RuleOutcome,
  RuleSet,
  SettlementAssessment,
} from './types';

// Turns rule outcomes into a pathway, an outcome and an earliest date. Not a
// rule itself: the rules say what holds, this says what it adds up to.

/** One way to settle: every rule must pass and `years` of residence from `start`. */
interface Candidate {
  years: number;
  start?: IsoDate;
  /** Earned Settlement: earlier start if pending residence policy allows it. */
  possibleStart?: IsoDate;
  /** When set, the residence calculation has already resolved CR 1.1. */
  applicationDate?: IsoDate;
  rules: RuleOutcome[];
  /**
   * The display-only residence rule that gives `start` (contracts §12.4,
   * §16.1): part of `decidedBy`, not of the candidate's status.
   */
  residence?: RuleId;
  /** Earned Settlement 3 and 5-year pathways: the requirement naming it. */
  entry?: RuleId;
  /** Earned Settlement: what public funds or a breach leave (p13, p18, p46). */
  fallback?: true;
  /** Current law: the day a dependant's principal is taken to settle on first. */
  settlesFirst?: IsoDate;
  /** They could apply together with the dependant too. */
  alsoTogether?: boolean;
  /** What they have left to confirm today, as the summary names it. */
  principalAsks?: string;
  /**
   * A route that waits for an exemption (contracts §23) or, for Earned
   * Settlement, for earnings, with its rules as on that later day.
   */
  waits?: true;
  /** On another route, by a permission recorded for later (recordedRoutes). */
  recorded?: {
    from: IsoDate;
    route: Route;
    /** The principal's, not one the dependant takes up (onPrincipalsRoute). */
    theirs: boolean;
    /** Its checks as on that day, without English and Life in the UK. */
    rules: RuleOutcome[];
  };
  /** With `recorded`: the day it was found on, which it is read as of. */
  ctx?: RuleContext;
  /** What a dependant's principal still needs on a day that rests on them. */
  principalNeeds?: (date: IsoDate) => PrincipalNeeds | undefined;
}

type Decision = Pick<
  SettlementAssessment,
  'outcome' | 'pathwayYears' | 'earliestDate' | 'decidedBy'
> & {
  /** Start of the residence the earliest date was projected from. */
  projectedFrom?: IsoDate;
  projectedCandidate?: Candidate;
};

function statusOf(c: Candidate): RuleOutcome['status'] {
  if (c.rules.some((r) => r.status === 'FAIL')) return 'FAIL';
  if (c.rules.some((r) => r.status === 'UNKNOWN')) return 'UNKNOWN';
  return 'PASS';
}

const dueOf = (c: Candidate) =>
  'applicationDate' in c
    ? c.applicationDate
    : c.start && addYears(c.start, c.years);

/** Whether two assessments mean the same route by these candidates. */
const sameRoute = (a: Candidate, b: Candidate) =>
  a.residence === b.residence && a.rules[0].id === b.rules[0].id;

/** It rests on something that the principal is known to lack by then. */
const lackedByPrincipal = (c: Candidate) =>
  c.rules.some((r) => r.principalNeeds?.some((n) => n.status === 'FAIL'));

/**
 * A route only open once the principal has settled or meets what they are
 * known to lack, or one that waits with something left to confirm on that
 * day: another one open then comes first.
 */
const leavesOpen = (c: Candidate) =>
  (!!c.settlesFirst && !c.alsoTogether) ||
  lackedByPrincipal(c) ||
  (!!c.waits && statusOf(c) !== 'PASS');

/** The rule ids `c` rests on; toAssessment puts them in `rules` order. */
const basisOf = (c: Candidate): RuleId[] => [
  ...c.rules.map((r) => r.id),
  ...(c.residence ? [c.residence] : []),
];

/**
 * - Some candidate passes with enough residence → LIKELY_ELIGIBLE (shortest).
 * - Otherwise some candidate with enough residence is only UNKNOWN →
 *   POTENTIALLY_ELIGIBLE (with that pathway) if every unknown is a pending
 *   detail, else INSUFFICIENT_INFORMATION (no pathway).
 * - Otherwise LIKELY_NOT_ELIGIBLE, with the earliest date of the candidates
 *   that have not failed, assuming circumstances stay the same. A candidate
 *   that `yields` is only used when no other is left (contracts §23).
 * - Without a date, one that is only UNKNOWN and has no day of its own counts
 *   like those of the second step.
 * Whenever a pathway is given, `decidedBy` names its candidate (§16.1).
 */
function decide(
  candidates: Candidate[],
  simulationDate: IsoDate,
  canProject = (candidate: Candidate) => statusOf(candidate) !== 'FAIL',
  yields: (candidate: Candidate) => boolean = () => false,
): Decision {
  const met = (c: Candidate) => {
    const due = dueOf(c);
    return due !== undefined && due <= simulationDate;
  };
  const byYears = (a: Candidate, b: Candidate) => a.years - b.years;

  const now = candidates
    .filter((c) => statusOf(c) === 'PASS' && met(c))
    .sort(byYears)[0];
  if (now) {
    return {
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: now.years,
      earliestDate: simulationDate,
      decidedBy: basisOf(now),
    };
  }

  const open = candidates.filter((c) => statusOf(c) === 'UNKNOWN');
  const undecided = (maybe: Candidate[]): Decision | undefined => {
    if (!maybe.length) return undefined;
    const unknown = maybe.flatMap((c) =>
      c.rules.filter((r) => r.status === 'UNKNOWN'),
    );
    const [shortest] = maybe.sort(byYears);
    // A pathway is only shown when the user has given everything they can.
    return unknown.every((r) => r.pendingDetails?.length)
      ? {
          outcome: 'POTENTIALLY_ELIGIBLE',
          pathwayYears: shortest.years,
          decidedBy: basisOf(shortest),
        }
      : { outcome: 'INSUFFICIENT_INFORMATION' };
  };
  const today = undecided(
    open.filter(
      (c) =>
        met(c) ||
        (c.possibleStart &&
          addYears(c.possibleStart, c.years) <= simulationDate),
    ),
  );
  if (today) return today;

  const next = candidates
    .filter((c) => dueOf(c) && canProject(c))
    .sort((a, b) => {
      const [da, db] = [dueOf(a)!, dueOf(b)!];
      return (
        Number(yields(a)) - Number(yields(b)) ||
        da.localeCompare(db) ||
        Number(leavesOpen(a)) - Number(leavesOpen(b)) ||
        a.years - b.years
      );
    })[0];
  return next
    ? {
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: next.years,
        earliestDate: dueOf(next),
        decidedBy: basisOf(next),
        projectedFrom: next.start,
        projectedCandidate: next,
      }
    : (undecided(open.filter((c) => !dueOf(c))) ?? {
        outcome: 'LIKELY_NOT_ELIGIBLE',
      });
}

/** What a projected date rests on; `needs` where the English is known to fall short by then. */
function projection(
  projectedFrom: IsoDate | undefined,
  L: Lang,
  needs?: string,
): string[] {
  if (!projectedFrom) return [];
  return [
    needs
      ? L(
          `这个日期按"自 ${projectedFrom} 起持续居留、收入等状况不变"推算，不是对未来的保证。现在填的英语不够，到那天还要${needs}。`,
          `This date is projected on the basis that residence continues from ${projectedFrom} and that earnings and other circumstances stay the same; it is not a guarantee about the future. The English level given is not enough: by then you also need ${needs}.`,
        )
      : L(
          `这个日期按"自 ${projectedFrom} 起持续居留、收入等状况不变、其余要求届时仍满足"推算，不是对未来的保证。`,
          `This date is projected on the basis that residence continues from ${projectedFrom}, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.`,
        ),
  ];
}

function toAssessment(
  { projectedFrom, decidedBy, outcome, pathwayYears, earliestDate }: Decision,
  rules: RuleOutcome[],
  assumptions: string[],
  L: Lang,
  needs?: string,
): SettlementAssessment {
  return {
    outcome,
    ...(pathwayYears !== undefined && { pathwayYears }),
    ...(earliestDate !== undefined && { earliestDate }),
    ...(decidedBy && {
      decidedBy: rules.map((r) => r.id).filter((id) => decidedBy.includes(id)),
    }),
    rules,
    assumptions: [
      ...new Set([
        ...assumptions,
        ...rules.flatMap((r) => r.assumptions ?? []),
        ...projection(projectedFrom, L, needs),
      ]),
    ],
  };
}

const esBaseAssumption = (L: Lang) =>
  L(
    'Earned Settlement 已公布、尚未生效，按"假设在申请日适用"评估；规则依据为政府回应文件（SRC-001），不是已生效的 Immigration Rules（PD-001）。首批规则修改预计 2026 年 12 月起提交、2027 年 1 月生效，2027–2028 年继续修改（SRC-002 col 593；SRC-003 cols 1423–1424），具体生效日以届时的 Statement of Changes 为准（PD-003）。',
    'Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).',
  );

// Table 1 (p46), plus asylum support repayment, a minimum requirement for
// every applicant (p8 note 1).
const ES_MANDATORY = [
  'ES-CRIMINALITY',
  'ES-DEBT',
  'ES-ENGLISH-B2',
  'ES-KOL',
  'ES-ROUTE-GROUP',
  'ES-RESIDENCE',
  'ES-ASYLUM-SUPPORT',
];

// A dependant's one pathway: the mandatory requirements (with the exemptions
// inside the rules, p29–p30), the minimum income and the principal's pathway.
// ES-PUBLIC-FUNDS and ES-BREACH feed ES-DEPENDANT-PATHWAY (PD-062).
const ES_DEPENDANT_PATHWAY = [
  ...ES_MANDATORY,
  'ES-EARNINGS-10Y',
  'ES-DEPENDANT-PATHWAY',
];
const ES_DEPENDANT_RULES = [
  ...ES_DEPENDANT_PATHWAY,
  'ES-PUBLIC-FUNDS',
  'ES-BREACH',
];

/**
 * Hong Kong BN(O) is exempt from the framework and its contribution
 * requirements, but not from those on settlement generally (SRC-863). Its
 * column always short-circuits, so there is no pathway to choose.
 */
const ES_BNO_RULES = ES_MANDATORY.filter((id) => id !== 'ES-ASYLUM-SUPPORT');

// Rules only for protection routes (contracts §11).
const ES_PROTECTION_ONLY = [
  'ES-PROTECTION-PATHWAY',
  'ES-PROTECTION-CONTRIBUTION',
];

/**
 * Table 2 lists asylum support repayment for Protection Work and Study and
 * Core Protection only, not for Safe and Legal (PD-068).
 */
const protectionMandatory = (route: Route) =>
  route === 'SAFE_AND_LEGAL'
    ? ES_MANDATORY.filter((id) => id !== 'ES-ASYLUM-SUPPORT')
    : ES_MANDATORY;

/**
 * What a protection route runs: no earnings, British connection, public
 * service or transitional rules (Table 2).
 */
function protectionRuleIds(route: Route): string[] {
  return [
    ...protectionMandatory(route),
    'ES-BREACH',
    'ES-PUBLIC-FUNDS',
    'ES-PROTECTION-PATHWAY',
    ...(route === 'PROTECTION_WORK_AND_STUDY'
      ? ['ES-PROTECTION-CONTRIBUTION']
      : []),
  ];
}

/**
 * Table 2 (p47–p48): one pathway per protection route, plus the 20 years
 * left after public funds or a breach (p13, p39). Illegal entry adds 10
 * years to each (p38, p48).
 */
function protectionCandidates(
  route: Route,
  pick: (...ids: string[]) => RuleOutcome[],
  ctx: RuleContext,
): Candidate[] {
  const mandatory = [
    ...pick(...protectionMandatory(route)),
    ...pick('ES-PROTECTION-PATHWAY'),
  ];
  const extra = illegalEntryExtraYears(ctx);
  const base = protectionBaseYears(route) + extra;
  const fallback = es.values.pathwayYears20.value + extra;
  const candidates: Candidate[] =
    route === 'SAFE_AND_LEGAL'
      ? [
          { years: base, rules: [...mandatory, ...pick('ES-BREACH')] },
          { years: fallback, fallback: true, rules: mandatory },
        ]
      : route === 'PROTECTION_WORK_AND_STUDY'
        ? [
            {
              years: base,
              rules: [
                ...mandatory,
                ...pick(
                  'ES-BREACH',
                  'ES-PUBLIC-FUNDS',
                  'ES-PROTECTION-CONTRIBUTION',
                ),
              ],
            },
            ...(pick('ES-BREACH', 'ES-PUBLIC-FUNDS').some(
              (rule) => rule.status === 'FAIL',
            )
              ? [{ years: fallback, fallback: true as const, rules: mandatory }]
              : []),
          ]
        : [{ years: base, rules: mandatory }];
  const { start, possibleStart } = esQualifyingResidence(ctx) ?? {};
  return candidates.map((c) => ({ ...c, start, possibleStart }));
}

/** What turns on the applicant's age, for every pathway (SRC-001 p21, p29). */
const ES_AGE_RULES = ['ES-DEBT', 'ES-ENGLISH-B2', 'ES-KOL'];

/** The years of earnings before the application (SRC-001 p15–p16, p38). */
const ES_EARNINGS_RULES = [
  'ES-EARNINGS-3Y',
  'ES-EARNINGS-5Y',
  'ES-EARNINGS-10Y',
  'ES-PROTECTION-CONTRIBUTION',
];

/** Those that ask for the minimum, not for more. */
const ES_MINIMUM_RULES = ['ES-EARNINGS-10Y', 'ES-PROTECTION-CONTRIBUTION'];

/**
 * What names a pathway: the earnings, or the job or permission held in the
 * years before the application.
 */
const ES_ENTRY_RULES = [
  ...ES_EARNINGS_RULES,
  'ES-BRITISH-CONNECTION',
  'ES-PUBLIC-SERVICE',
  'ES-TRANSITIONAL-CARE-WORKER',
  'ES-TRANSITIONAL-HEALTH-EDUCATION',
];

/** An Earned Settlement pathway as on the first day it can be used. */
interface EarnedPath extends Candidate {
  /** The day its years are complete, or today if they are already. */
  completion: IsoDate;
  /** Its rules on that day; `rules` are as on `applicationDate`. */
  atCompletion: RuleOutcome[];
  /**
   * Where a tax year not over on `applicationDate` leaves its earnings open
   * (PD-006): the day from which the completed ones are enough.
   */
  enoughFrom?: IsoDate;
}

/**
 * Earnings too low on the day of `ctx` are not taken to rise because the years
 * to come are blank: the last tax year was not filled in. The minimum can still
 * be met where that one was only part of the first year here.
 */
function staysShort(
  { timeline, simulationDate }: RuleContext,
  today: RuleOutcome,
  then: RuleOutcome,
): boolean {
  const last = lastIncome(timeline, simulationDate);
  return (
    today.status === 'FAIL' &&
    then.status === 'UNKNOWN' &&
    !then.pendingDetails &&
    !(
      ES_MINIMUM_RULES.includes(today.id) &&
      !!last &&
      isShortFirstYear(timeline, last)
    )
  );
}

/** `ruleList` for a later day than that of `ctx`, with earnings that stay so. */
const knownSoFar = (ctx: RuleContext, ruleList: Rule[]): Rule[] =>
  ruleList.map((rule) =>
    ['ES-EARNINGS-3Y', 'ES-EARNINGS-5Y', 'ES-EARNINGS-10Y'].includes(
      rule.meta.id,
    )
      ? {
          ...rule,
          evaluate: (later) => {
            const [today, then] = [ctx, later].map((on) => runRule(rule, on));
            return staysShort(ctx, today, then) ? today : then;
          },
        }
      : rule,
  );

/**
 * `candidates` as assessments on their own days find them, with circumstances
 * unchanged (contracts §24): the day the years of each are complete, by the
 * permissions and trips recorded for later. Where something falls short on
 * that day, the first later one on which nothing does (`laterDays`). `dueOn`
 * is the day one is complete by the permission held on the day asked about.
 */
function earnedPaths(
  ctx: RuleContext,
  ruleList: Rule[],
  candidates: Candidate[],
  dueOn: (
    ctx: RuleContext,
    candidate: Candidate,
  ) => { start: IsoDate; due: IsoDate } | undefined,
): EarnedPath[] {
  const { timeline, simulationDate } = ctx;
  const on = (day: IsoDate) =>
    day === simulationDate ? ctx : onLater(ctx, day);
  const completeFrom = (candidate: Candidate, day: IsoDate) =>
    firstDue(timeline, day, (then) => dueOn(on(then), candidate)?.due);
  // A child can be an adult by then, with other requirements (p29).
  const adultBy = (day: IsoDate) =>
    isAdultOn(timeline, day) && !isAdultOn(timeline, simulationDate);
  const rulesOn = (candidate: Candidate, day: IsoDate) =>
    candidate.rules.map((rule) => {
      if (
        ![...ES_AGE_RULES, ...ES_ENTRY_RULES].includes(rule.id) &&
        !(rule.id === 'ES-DEPENDANT-PATHWAY' && adultBy(day))
      )
        return rule;
      const then = runRule(
        ruleList.find(({ meta }) => meta.id === rule.id)!,
        on(day),
      );
      return staysShort(ctx, rule, then) ? rule : then;
    });
  const isOpen = (rules: RuleOutcome[]) =>
    rules.every((rule) => rule.status !== 'FAIL');
  const complete = candidates.flatMap((candidate) => {
    const completion = completeFrom(candidate, simulationDate);
    return completion ? [{ candidate, completion }] : [];
  });
  const latest = complete
    .map(({ completion }) => completion)
    .sort()
    .at(-1);
  return complete.map(({ candidate, completion }) => {
    const atCompletion = rulesOn(candidate, completion);
    // A gap recorded for after that can start the years again.
    const later = isOpen(atCompletion)
      ? completion
      : laterDays(ctx, completion, latest)
          .map((day) => completeFrom(candidate, day))
          .filter((day) => day !== undefined)
          .sort()
          .find((day) => isOpen(rulesOn(candidate, day)));
    const applicationDate = later ?? completion;
    const rules = later ? rulesOn(candidate, later) : atCompletion;
    const open = rules.find((rule) => rule.pendingDetails?.includes('PD-006'));
    return {
      ...candidate,
      // An earlier start left open (PD-022) is for what is possible today.
      possibleStart: undefined,
      start: dueOn(on(applicationDate), candidate)!.start,
      applicationDate,
      rules,
      ...(applicationDate > completion && { waits: true as const }),
      completion,
      atCompletion,
      enoughFrom:
        open &&
        laterDays(ctx, applicationDate).find((day) =>
          rulesOn(candidate, day).some(
            ({ id, status }) => id === open.id && status === 'PASS',
          ),
        ),
    };
  });
}

/**
 * The days after `from` on which a pathway can find something else: the start
 * of each tax year while its look-back still has years already over today, a
 * change of permission recorded for later, and the 65th birthday, if in sight
 * or by `until`.
 */
function laterDays(
  ctx: RuleContext,
  from: IsoDate,
  until?: IsoDate,
): IsoDate[] {
  const [first, last] = [from, ctx.simulationDate].map((day) =>
    Number(taxYearOf(day).slice(0, 4)),
  );
  const { window } = es.values.bestYears10Year.value;
  return [
    ...Array.from(
      { length: Math.max(0, last + window - first) },
      (_, i) => `${first + 1 + i}-${TAX_YEAR_START}`,
    ),
    ...permissionChanges(ctx.timeline),
    // An unfinished questionnaire can lack the date of birth.
    (ctx.timeline.dateOfBirth && exemptAgeFrom(ctx, until)) || '',
  ]
    .filter((day) => day > from)
    .sort();
}

/**
 * `rules` with `id` failed for want of time, until `earliestDate`. A rule
 * that is itself unsettled stays `UNKNOWN` with its pending details; only
 * the note on the date is added (review205-2).
 */
function showProjected(
  rules: RuleOutcome[],
  id: string,
  decision: Decision,
  note: string,
): RuleOutcome[] {
  return decision.projectedFrom
    ? rules.map((r) =>
        r.id === id
          ? {
              ...r,
              status: r.status === 'UNKNOWN' ? r.status : ('FAIL' as const),
              explanation: r.explanation + note,
            }
          : r,
      )
    : rules;
}

/**
 * `rules` as on the days the pathways are for: those of `selected` on its own,
 * and what names another one where its years are complete. Each that finds
 * something else than today, or looks back at other tax years, says which day
 * it is and what was different.
 */
function showOnTheDay(
  ctx: RuleContext,
  rules: RuleOutcome[],
  paths: EarnedPath[],
  selected: EarnedPath | undefined,
): RuleOutcome[] {
  const L = textFor(ctx);
  const { simulationDate } = ctx;
  const ruleOf = (list: RuleOutcome[] | undefined, id: RuleId) =>
    list?.find((rule) => rule.id === id);
  return rules.map((rule) => {
    const mine = ruleOf(selected?.rules, rule.id);
    const other =
      mine || !ES_ENTRY_RULES.includes(rule.id)
        ? undefined
        : paths.filter((path) => ruleOf(path.rules, rule.id)).at(-1);
    const then = mine ?? ruleOf(other?.atCompletion, rule.id);
    if (
      !then ||
      then.explanation === rule.explanation ||
      (then.status === rule.status &&
        ![...ES_EARNINGS_RULES, 'ES-DEPENDANT-PATHWAY'].includes(rule.id))
    )
      return rule;
    const before = mine && ruleOf(selected!.atCompletion, rule.id);
    return {
      ...then,
      explanation: [
        mine
          ? L(
              `按预计申请日 ${selected!.applicationDate} 判断：${then.explanation}`,
              `Assessed for the projected application on ${selected!.applicationDate}: ${then.explanation}`,
            )
          : L(
              `按 ${other!.years} 年路径满期的 ${other!.completion} 判断：${then.explanation}`,
              `Assessed for ${other!.completion}, when the ${other!.years} years are complete: ${then.explanation}`,
            ),
        before?.status === 'FAIL' && then.status !== 'FAIL'
          ? L(
              `${selected!.completion} 还没有满足或确认：${before.explanation}`,
              `Not yet met or confirmed on ${selected!.completion}: ${before.explanation}`,
            )
          : '',
        mine?.pendingDetails?.includes('PD-006') && selected!.enoughFrom
          ? L(
              `只算已结束的税年的话，${selected!.enoughFrom} 起就够。`,
              `Counting completed tax years only, it is enough from ${selected!.enoughFrom}.`,
            )
          : '',
        // What has changed since, unless it was only not filled in.
        then.status === 'FAIL' &&
        (rule.status === 'PASS' || rule.pendingDetails)
          ? L(
              `${simulationDate} 时${rule.status === 'PASS' ? '是够的' : '可能够'}：${rule.explanation}到那天，较早的几年已经不在回看的范围里。`,
              `On ${simulationDate} it ${rule.status === 'PASS' ? 'is' : 'may be'} enough: ${rule.explanation} By then the earlier years are no longer in the period looked at.`,
            )
          : '',
      ]
        .filter(Boolean)
        .join(L('', ' ')),
    };
  });
}

/**
 * What a principal with a projected day still has to confirm for it, for a
 * dependant who applies on `date`: not what they are exempt from by then, nor
 * their residence, which makes the day itself conditional.
 */
function principalToConfirm(
  { principal, simulationDate, locale }: RuleContext,
  ruleList: Rule[],
  date?: IsoDate,
): RuleOutcome[] {
  const theirs = principal!.result.byRuleSet['earned-settlement-2026-11']!;
  if (!date || theirs.outcome !== 'LIKELY_NOT_ELIGIBLE') return [];
  const then = {
    timeline: personOn(principal!.timeline, simulationDate, date),
    simulationDate: date,
    locale,
  };
  return theirs.rules.filter(
    ({ id, status }) =>
      status === 'UNKNOWN' &&
      theirs.decidedBy?.includes(id) &&
      id !== 'ES-RESIDENCE' &&
      runRule(
        ruleList.find(({ meta }) => meta.id === id)!,
        then,
      ).status !== 'PASS',
  );
}

function assessDependant(
  ctx: RuleContext,
  ruleList: Rule[],
  rules: RuleOutcome[],
): SettlementAssessment {
  const L = textFor(ctx);
  const assumptions = [esBaseAssumption(L)];
  const current = episodeOn(ctx.timeline, ctx.simulationDate);
  if (!ctx.principal || !current?.dependantOf) {
    return toAssessment(
      { outcome: 'INSUFFICIENT_INFORMATION' },
      rules,
      assumptions,
      L,
    );
  }
  const pathway = rules.filter((r) => ES_DEPENDANT_PATHWAY.includes(r.id));
  const settlement = esDependantSettlement(ctx);
  if (!settlement) {
    const unknown = pathway.filter((r) => r.status === 'UNKNOWN');
    return toAssessment(
      {
        outcome: pathway.some((r) => r.status === 'FAIL')
          ? 'LIKELY_NOT_ELIGIBLE'
          : unknown.every((r) => r.pendingDetails?.length)
            ? 'POTENTIALLY_ELIGIBLE'
            : 'INSUFFICIENT_INFORMATION',
      },
      rules,
      assumptions,
      L,
    );
  }
  const dueOn = (then: RuleContext) => {
    const on = esDependantSettlement(then);
    if (
      !on ||
      !esSameBasisOn(then.timeline, ctx.simulationDate, then.simulationDate) ||
      !principalKeeps(then, ctx.simulationDate)
    )
      return undefined;
    const own = addYears(on.start, on.years);
    return {
      start: on.start,
      due: own > on.familyEligible ? own : on.familyEligible,
    };
  };
  const candidate = {
    years: settlement.years,
    rules: pathway,
    applicationDate: dueOn(ctx)!.due,
  };
  const today = decide([candidate], ctx.simulationDate, () => false);
  const [path] =
    today.outcome === 'LIKELY_NOT_ELIGIBLE'
      ? earnedPaths(ctx, ruleList, [candidate], dueOn)
      : [];
  const decision = path ? decide([path], ctx.simulationDate) : today;
  const onTheDay = path
    ? showOnTheDay(ctx, rules, [path], decision.earliestDate ? path : undefined)
    : rules;
  const open = principalToConfirm(ctx, ruleList, decision.earliestDate);
  const shown = showProjected(
    open.length
      ? onTheDay.map((rule) =>
          rule.id === 'ES-DEPENDANT-PATHWAY'
            ? {
                ...rule,
                ...restsOn(open),
                explanation:
                  rule.explanation +
                  L(
                    `前提是主申请人的${titlesOf(open, L)}得到满足或确认。`,
                    ` It depends on the principal applicant’s ${titlesOf(open, L)} being met or confirmed.`,
                  ),
              }
            : rule,
        )
      : onTheDay,
    'ES-DEPENDANT-PATHWAY',
    decision,
    L(
      `截至 ${ctx.simulationDate} 尚未满期。`,
      ` Not yet completed by ${ctx.simulationDate}.`,
    ),
  );
  const routeGroupPassed =
    rules.find((r) => r.id === 'ES-ROUTE-GROUP')?.status === 'PASS';
  const principalDate =
    settlement.familyEligible > ctx.simulationDate
      ? settlement.familyEligible
      : ctx.simulationDate;
  const explained =
    decision.earliestDate && decision.earliestDate > principalDate
      ? shown.map((rule) =>
          rule.id === 'ES-DEPENDANT-PATHWAY'
            ? {
                ...rule,
                assumptions: rule.assumptions?.map((note) =>
                  note === principalAssumption(L)
                    ? principalAssumption(L, {
                        date: principalDate,
                        years: settlement.years,
                      })
                    : note,
                ),
              }
            : rule,
        )
      : shown;
  // The dependant's pathway follows the principal's (SRC-001 p18, p29–p31):
  // a conditional principal date makes the dependant's date conditional too.
  const conditional =
    settlement.conditional && decision.earliestDate
      ? decision.earliestDate
      : undefined;
  const { earliestDate, projectedFrom, ...rest } = decision;
  if (conditional) {
    assumptions.push(
      L(
        `主申请人的路径日期只是条件满期日，随行申请的 ${decision.pathwayYears} 年路径同样按条件于 ${conditional} 满期。`,
        `The principal applicant's pathway date is only a conditional completion, so the dependant's ${decision.pathwayYears}-year pathway also completes conditionally on ${conditional}.`,
      ),
    );
  }
  if (settlement.publicFundsReassessmentDate) {
    assumptions.push(
      L(
        `主申请人若不再领取所计入的 public funds，自 ${settlement.publicFundsReassessmentDate} 起可按较短路径重新评估，随行申请随之重评。`,
        `If the principal applicant receives no further counted public funds, shorter pathways can be reassessed from ${settlement.publicFundsReassessmentDate}, and the dependant with them.`,
      ),
    );
  }
  return {
    ...toAssessment(
      conditional ? rest : { ...rest, earliestDate, projectedFrom },
      explained,
      assumptions,
      L,
    ),
    ...(conditional && { pathwayCompletionDate: conditional }),
    ...(settlement.publicFundsReassessmentDate && {
      publicFundsReassessmentDate: settlement.publicFundsReassessmentDate,
    }),
    ...(routeGroupPassed &&
      settlement.routeGroup && { routeGroup: settlement.routeGroup }),
  };
}

/**
 * Family and Private Life only qualifies for the 10 and 20-year pathways (p23;
 * SRC-813 Recommendation 13 Response, p19); so does the Article 8 based
 * 10-year Appendix FM partner route (p23 note 9 excludes Article 8 cases from
 * core permission).
 */
function hasShortPathways({ timeline, simulationDate }: RuleContext): boolean {
  const current = episodeOn(timeline, simulationDate);
  const route = esRouteOn(timeline, simulationDate);
  return (
    !(route && groupsOf(route).includes('FAMILY_AND_PRIVATE_LIFE')) &&
    current?.familyPermission !== 'PARTNER_TEN_YEAR'
  );
}

function assessEarnedSettlement(
  ctx: RuleContext,
  ruleList: Rule[],
  filingDate = ctx.simulationDate,
): SettlementAssessment {
  const current = episodeOn(ctx.timeline, ctx.simulationDate);
  if (current?.route === 'HONG_KONG_BNO') {
    const L = textFor(ctx);
    const filing = {
      ...ctx,
      simulationDate: filingDate,
      timeline: timelineAtFiling(ctx.timeline, filingDate),
    };
    return toAssessment(
      { outcome: 'REQUIRES_REGULATED_REVIEW' },
      ruleList
        .filter((rule) => ES_BNO_RULES.includes(rule.meta.id))
        .map((rule) =>
          runRule(
            rule,
            ['ES-ENGLISH-B2', 'ES-KOL'].includes(rule.meta.id) ? filing : ctx,
          ),
        ),
      [esBaseAssumption(L)],
      L,
    );
  }
  // A dependant settles with the principal (p29–p31).
  if (current?.role === 'DEPENDANT') {
    return assessDependant(
      ctx,
      ruleList,
      ruleList
        .filter((rule) => ES_DEPENDANT_RULES.includes(rule.meta.id))
        .map((rule) => runRule(rule, ctx)),
    );
  }
  const protection = esProtectionRouteOn(ctx.timeline, ctx.simulationDate);
  const route = esRouteOn(ctx.timeline, ctx.simulationDate);
  const groups = route ? groupsOf(route) : [];
  const rules = ruleList
    .filter((rule) =>
      protection
        ? protectionRuleIds(protection).includes(rule.meta.id)
        : rule.meta.id !== 'ES-DEPENDANT-PATHWAY' &&
          !ES_PROTECTION_ONLY.includes(rule.meta.id),
    )
    .map((rule) => runRule(rule, ctx));
  // The eligibility criteria are pending (PD-011), so expose the independent
  // talent route without using it to select a candidate or project a date.
  if (groups.includes('HIGH_TALENT')) rules.push(runRule(esHighestTalent, ctx));
  const pick = (...ids: string[]) =>
    ids.map((id) => rules.find((r) => r.id === id)!);
  if (protection) {
    const L = textFor(ctx);
    return finishEarnedSettlement(
      ctx,
      ruleList,
      rules,
      protectionCandidates(protection, pick, ctx),
      [
        esBaseAssumption(L),
        L(
          '难民定居路径的多项细则（路线推出时间、已有时间如何计入、public funds 与偿还安排、Article 31）将在实施前公布；本结果仅帮助理解已公布的政策，具体情况请咨询受监管的移民顾问。',
          'Many details of the refugee settlement pathways (when the routes start, how existing time counts, public funds and repayment, Article 31) will be set out before implementation. This result only helps to understand the announced policy; for your own case, please seek advice from a regulated immigration adviser.',
        ),
      ],
      'PROTECTION',
    );
  }
  const mandatory = pick(...ES_MANDATORY);
  const standard = [...mandatory, ...pick('ES-BREACH', 'ES-PUBLIC-FUNDS')];
  const v = es.values;
  const fiveYearRoutes = [
    'ES-EARNINGS-5Y',
    'ES-BRITISH-CONNECTION',
    'ES-PUBLIC-SERVICE',
    'ES-TRANSITIONAL-CARE-WORKER',
    'ES-TRANSITIONAL-HEALTH-EDUCATION',
  ];
  const { start, possibleStart } = esQualifyingResidence(ctx) ?? {};
  const candidates: Candidate[] = [
    ...(hasShortPathways(ctx)
      ? [
          {
            years: v.pathwayYears3.value,
            entry: 'ES-EARNINGS-3Y',
            rules: [...standard, ...pick('ES-EARNINGS-3Y')],
          },
          ...fiveYearRoutes.map((id) => ({
            years: v.pathwayYears5.value,
            entry: id,
            rules: [...standard, ...pick(id)],
          })),
        ]
      : []),
    {
      years: v.pathwayYears10.value,
      rules: [...standard, ...pick('ES-EARNINGS-10Y')],
    },
    {
      years: v.pathwayYears20.value,
      fallback: true as const,
      rules: [...mandatory, ...pick('ES-EARNINGS-10Y')],
    },
  ].map((c) => ({ ...c, start, possibleStart }));

  const L = textFor(ctx);
  const assumptions = [esBaseAssumption(L)];
  if (
    pick(
      'ES-TRANSITIONAL-CARE-WORKER',
      'ES-TRANSITIONAL-HEALTH-EDUCATION',
    ).some((r) => r.status === 'PASS')
  ) {
    assumptions.push(
      L(
        '原文未规定同时符合过渡安排与标准路径时如何取舍；本结果取满足条件的最短路径，申请人可能可以选择更有利的安排，需咨询受监管顾问。',
        'The response does not say how to choose when someone qualifies for both a transitional arrangement and a standard pathway; this result takes the shortest pathway whose conditions are met. The applicant may be able to choose a more favourable arrangement and should seek regulated advice.',
      ),
    );
  }
  // Pre April 2024 cohort (p44): no change to the pathway, only a note.
  const skilledWorkerFrom = continuousRun(
    ctx.timeline,
    ctx.simulationDate,
    (e) => e.route === 'SKILLED_WORKER' && e.role === 'MAIN',
  ).episodes[0]?.validFrom;
  if (
    skilledWorkerFrom &&
    skilledWorkerFrom < v.preApril2024CohortBefore.value
  ) {
    assumptions.push(
      L(
        `自 ${skilledWorkerFrom} 起连续持 Skilled Worker 许可，早于 ${v.preApril2024CohortBefore.value}，属"2024 年 4 月前群体"：可按现有薪资条件续签至 2035 年（p44，具体日期未定，PD-040）；本工具按标准路径计算定居年限。`,
        `Continuous Skilled Worker permission since ${skilledWorkerFrom}, before ${v.preApril2024CohortBefore.value}, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.`,
      ),
    );
  }
  return finishEarnedSettlement(
    ctx,
    ruleList,
    rules,
    candidates,
    assumptions,
    groups[0],
  );
}

function finishEarnedSettlement(
  ctx: RuleContext,
  ruleList: Rule[],
  rules: RuleOutcome[],
  candidates: Candidate[],
  assumptions: string[],
  routeGroup: RouteGroup | undefined,
): SettlementAssessment {
  const L = textFor(ctx);
  const today = decide(candidates, ctx.simulationDate, () => false);
  // Nothing for today: each pathway as on its own day. The one that public
  // funds or a breach leave is only for those they bar from the others.
  const barred = rules.some(
    (r) =>
      ['ES-PUBLIC-FUNDS', 'ES-BREACH'].includes(r.id) && r.status === 'FAIL',
  );
  const earned =
    today.outcome === 'LIKELY_NOT_ELIGIBLE'
      ? earnedPaths(
          ctx,
          ruleList,
          candidates.filter((c) => barred || !c.fallback),
          (then, { years, entry }) => {
            const start =
              esSameBasisOn(
                then.timeline,
                ctx.simulationDate,
                then.simulationDate,
              ) &&
              (!entry || hasShortPathways(then)) &&
              esQualifyingResidence(then)?.start;
            return start ? { start, due: addYears(start, years) } : undefined;
          },
        )
      : undefined;
  // On Protection Work and Study the longer pathway is for those public funds
  // or a breach still bar on the day it gives (p39). With only the
  // contribution short by then, whether it is open is not said (PD-083).
  const pws =
    esProtectionRouteOn(ctx.timeline, ctx.simulationDate) ===
    'PROTECTION_WORK_AND_STUDY';
  const longer = pws ? earned?.find((path) => path.fallback) : undefined;
  const onLonger = longer && onLater(ctx, longer.applicationDate!);
  const [funds, breach, contribution] = onLonger
    ? ['ES-PUBLIC-FUNDS', 'ES-BREACH', 'ES-PROTECTION-CONTRIBUTION'].map((id) =>
        runRule(
          ruleList.find(({ meta }) => meta.id === id)!,
          onLonger,
        ),
      )
    : [];
  const unbarred =
    funds?.status !== 'FAIL' &&
    breach?.status !== 'FAIL' &&
    contribution?.status === 'FAIL'
      ? longer
      : undefined;
  const paths = earned?.filter((path) => path !== unbarred);
  // Of the pathways of the same length, first one with nothing left open.
  const toConfirm = (c: Candidate) => Number(statusOf(c) !== 'PASS');
  const decision = paths
    ? decide(
        [...paths].sort((a, b) => toConfirm(a) - toConfirm(b)),
        ctx.simulationDate,
      )
    : today;
  const residenceUnknown =
    rules.find((r) => r.id === 'ES-RESIDENCE')?.status === 'UNKNOWN';
  const used = paths?.find((path) => path === decision.projectedCandidate);
  const selected =
    used ??
    candidates.find(
      (c) =>
        decision.decidedBy?.every((id) => basisOf(c).includes(id)) &&
        c.years === decision.pathwayYears,
    );
  const due = selected && dueOf(selected);
  const completion = due && due > ctx.simulationDate ? due : undefined;
  const fundsFail = rules.some(
    (r) => r.id === 'ES-PUBLIC-FUNDS' && r.status === 'FAIL',
  );
  if (fundsFail) assumptions.push(historicalEventsAssumption(L, 'publicFunds'));
  const reassessment = fundsFail ? publicFundsReassessment(ctx) : undefined;
  const shorterPathMayReopen =
    reassessment &&
    (paths ?? candidates).some(
      (c) =>
        c.years < (decision.pathwayYears ?? Infinity) &&
        c.rules.some((r) => r.id === 'ES-PUBLIC-FUNDS') &&
        c.rules.every(
          (r) =>
            r.status !== 'FAIL' ||
            r.id === 'ES-PUBLIC-FUNDS' ||
            // English and Life in the UK can be met later, including at 65
            // (p21). The age exemption for debt only applies to children (p29).
            (ES_AGE_RULES.includes(r.id) && r.id !== 'ES-DEBT'),
        ),
    );
  const conditionalCompletion =
    completion &&
    (residenceUnknown || (shorterPathMayReopen && reassessment < completion))
      ? completion
      : undefined;
  const { earliestDate, projectedFrom, ...rest } = decision;
  const reportedDate = conditionalCompletion ?? earliestDate;
  if (
    onLonger &&
    selected === longer &&
    decision.pathwayYears === es.values.pathwayYears20.value &&
    reportedDate &&
    contribution?.status === 'UNKNOWN' &&
    !contribution.pendingDetails &&
    episodeOn(onLonger.timeline, onLonger.simulationDate)?.sustainedActivity ===
      'WORK'
  ) {
    const { missing } = protectionWorkEarnings(onLonger);
    assumptions.push(
      L(
        `税年 ${missing.join('、')} 的收入尚未填写，如果补填后发现到那天只有持续贡献不达标，${reportedDate} 这个日期就不成立（PD-083）。`,
        `Earnings are missing for tax year${missing.length === 1 ? '' : 's'} ${missing.join(', ')}, and the projected date of ${reportedDate} does not apply if the figures show that sustained contribution is the only requirement still holding up the application on that date (PD-083).`,
      ),
    );
  }
  // Why each shorter candidate was not used (task 49): its failed, or else
  // still unknown, requirements that the selected pathway does not share.
  const shorterPathwaysNotUsed = (
    paths?.map((path) => ({ ...path, rules: path.atCompletion })) ?? candidates
  )
    .filter((c) => c.years < (decision.pathwayYears ?? -Infinity))
    .flatMap((c) => {
      const status = statusOf(c);
      const ids = c.rules
        .filter(
          (r) => r.status === status && !decision.decidedBy?.includes(r.id),
        )
        .map((r) => r.id);
      return status === 'PASS' || ids.length === 0
        ? []
        : [
            {
              years: c.years,
              ...(c.entry && { entry: c.entry }),
              status,
              ruleIds: rules.map((r) => r.id).filter((id) => ids.includes(id)),
            },
          ];
    });
  if (conditionalCompletion) {
    assumptions.push(
      L(
        `按自 ${selected!.start} 起持续居留及其余要求届时满足的假设，所选 ${decision.pathwayYears} 年路径于 ${conditionalCompletion} 满期。`,
        `On the assumption that residence continues from ${selected!.start} and the remaining requirements are met then, the selected ${decision.pathwayYears}-year pathway completes on ${conditionalCompletion}.`,
      ),
    );
  }
  if (reassessment) {
    assumptions.push(
      L(
        `若不再领取所计入的 public funds，自 ${reassessment} 起可按较短路径重新评估。`,
        `If no further counted public funds are received, shorter pathways can be reassessed from ${reassessment}.`,
      ),
    );
  }
  // Not enough residence yet for the pathway the date was projected from:
  // ES-RESIDENCE shows that as the failing rule.
  const onTheDay = paths ? showOnTheDay(ctx, rules, paths, used) : rules;
  const shown =
    residenceUnknown || !used || used.completion <= ctx.simulationDate
      ? onTheDay
      : showProjected(
          onTheDay,
          'ES-RESIDENCE',
          decision,
          (used.start !== candidates[0].start
            ? L(
                `以后登记的许可有空档、换了不能合并的路线，或离境太久，居留自 ${used.start} 重新起算。`,
                ` A gap, a route that cannot be combined or a long absence recorded for later restarts the count on ${used.start}.`,
              )
            : '') +
            L(
              `${used.years} 年路径的居留还不够，${used.completion} 满 ${used.years} 年。`,
              ` Not enough residence yet for the ${used.years}-year pathway; ${used.years} years are completed on ${used.completion}.`,
            ),
        );
  // A breach is not time-limited (PD-016), so only public funds can stop
  // barring them.
  const why =
    unbarred &&
    L(
      `按已填的收入推算，${unbarred.years} 年路径本来给的日期是 ${unbarred.applicationDate}，到那天 public funds 已不再挡住申请，只剩持续贡献不达标；政策没有说明仅贡献不达标时能否按 ${unbarred.years} 年定居（PD-083），所以这里不给日期。`,
      `Projected on the earnings recorded, the ${unbarred.years}-year pathway would give ${unbarred.applicationDate}, but by then public funds no longer stand in the way and only sustained contribution falls short; the policy does not say whether the ${unbarred.years}-year pathway is open where only the contribution falls short (PD-083), so no date is given here.`,
    );
  const checked = why
    ? shown.map((rule) =>
        rule.id === 'ES-PROTECTION-CONTRIBUTION'
          ? {
              ...rule,
              explanation: [why, rule.explanation].join(L('', ' ')),
              sources: [
                ...rule.sources,
                { srcId: 'SRC-001', locator: 'p39' },
                { srcId: 'SRC-038', locator: 'Answer ¶2' },
              ],
            }
          : rule,
      )
    : shown;
  return {
    ...toAssessment(
      conditionalCompletion ? rest : { ...rest, earliestDate, projectedFrom },
      checked,
      assumptions,
      L,
    ),
    ...(conditionalCompletion && {
      pathwayCompletionDate: conditionalCompletion,
    }),
    ...(reassessment && { publicFundsReassessmentDate: reassessment }),
    ...(shorterPathwaysNotUsed.length > 0 && { shorterPathwaysNotUsed }),
    ...(rules.find((r) => r.id === 'ES-ROUTE-GROUP')?.status === 'PASS' && {
      routeGroup,
    }),
  };
}

// SRC-001 p18 and p39. The lookback includes the anniversary of the last use.
function publicFundsReassessment({ timeline, simulationDate }: RuleContext) {
  const years = es.values.publicFundsLookbackYears.value;
  const from = addYears(simulationDate, -years);
  const used = timeline.benefits.filter(
    (b) =>
      b.from <= simulationDate &&
      (b.to ?? simulationDate) >= from &&
      publicFundsBenefits.publicFunds.some(
        (entry) => entry.benefitType === b.benefitType,
      ),
  );
  if (used.some((b) => !b.to)) return undefined;
  const lastUse = used
    .map((b) => b.to!)
    .sort()
    .at(-1);
  return lastUse && publicFundsClearDate(lastUse, years);
}

// Settlement as the child of a parent who may have settled already.
const CHILD_RULES = [
  'CL-HKBNO-DEPENDANT',
  'CL-SW-CHILD',
  'CL-GT-DEPENDANT',
  'CL-FAMILY-CHILD',
];

const LANGUAGE_RULES = ['CL-ENGLISH', 'CL-KOL'];
const isLanguage = ({ id }: RuleOutcome) => LANGUAGE_RULES.includes(id);

const restsOnPrincipal = (c: Candidate) =>
  c.rules.some(({ id }) => DEPENDANT_RULES.includes(id));

/** Nothing has failed but English and Life in the UK. */
const isOpen = (c: Candidate) =>
  c.rules.every((r) => isLanguage(r) || r.status !== 'FAIL');

// The salary for settlement under SW 24.3.
const SW_SALARY_RULES = ['CL-SW-SALARY', 'CL-SW-GOING-RATE'];

// Settlement with the principal; each says on which day.
const DEPENDANT_RULES = [...CHILD_RULES, 'CL-SW-PARTNER-5Y'];

// The routes they are for.
const DEPENDANT_ROUTES: Route[] = [
  'SKILLED_WORKER',
  'GLOBAL_TALENT',
  'HONG_KONG_BNO',
  'FAMILY_PARTNER_OR_PARENT',
];

// Their years turn on an answer: which endorsement, route or basis it was.
const PERIOD_RULES = [
  'CL-GT-RESIDENCE',
  'CL-FAMILY-RESIDENCE',
  'CL-PRIVATE-LIFE-RESIDENCE',
];

/** Whether both permissions lead to settlement by the same rules. */
const sameBasis = (a: ImmigrationEpisode, b?: ImmigrationEpisode) =>
  (
    [
      'route',
      'role',
      'dependantOf',
      'familyPermission',
      'globalTalentEndorsement',
      'globalTalentCriteria',
      'privateLifeRoute',
    ] as const
  ).every((key) => a[key] === b?.[key]);

/** Without a day of its own: the check to fill in or confirm for one. */
const undecidedDay = (c: Candidate) =>
  dueOf(c) || c.rules.some((r) => !isLanguage(r) && r.status === 'FAIL')
    ? undefined
    : c.rules.find(
        (r) =>
          r.status === 'UNKNOWN' &&
          [...DEPENDANT_RULES, ...PERIOD_RULES].includes(r.id),
      );

// Current-law Skilled Worker rules that apply to filings from the HC 791 date.
const HC791_RULES = ['CL-SW-FIVE-YEAR', 'CL-SW-ONE-OFF', 'CL-SW-RESIDENCE-10Y'];

const clBaseAssumption = (L: Lang) =>
  L(
    '现行规则只建模 Skilled Worker 主申请人及其 dependent partner / child（Appendix Skilled Worker、Appendix Children）、Hong Kong BN(O) 主申请人及其 dependant（Appendix Hong Kong British National (Overseas)）、Global Talent 主申请人及其 dependent partner / child（Appendix Global Talent）、Appendix FM 伴侣（10 年路线按 Appendix Settlement Family Life，5 年路线按 Appendix FM）及其子女（10 年路线按 Appendix Settlement Family Life，5 年路线按 Immigration Rules Part 8 第 298 段）、持 refugee status 或 humanitarian protection 的主申请人（Appendix Settlement Protection）、UK Ancestry 主申请人（Appendix UK Ancestry）、Innovator Founder 主申请人（Appendix Innovator Founder）、Private Life 主申请人（Appendix Private Life）与 Long Residence（Appendix Long Residence）；Part Suitability、STP 2.1 的 suitability、担保方仍获批准（SW 24.1–24.2）等其他要求未建模。',
    'The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.',
  );

/** The result under current law and the routes it chose from. */
interface CurrentLaw {
  assessment: SettlementAssessment;
  /** SimulationResult.principalSettles. */
  principalSettles?: IsoDate;
  forDependants?: ForDependants;
  /** Those with a filing date and no failed requirement other than language. */
  routes: () => FilingRoute[];
  /** All of them, and what each rule found on the day it is for. */
  candidates: Candidate[];
  rules: RuleOutcome[];
  /** On Hong Kong BN(O): the day to settle on it, whichever route comes first. */
  bnoDate?: IsoDate;
}

/** A candidate with a filing date, as the note on another route reads it. */
interface FilingRoute {
  candidate: Candidate;
  /** What the reader calls it, e.g. "Long Residence". */
  name: string;
  /** Settlement as Hong Kong BN(O). */
  bno: boolean;
  /** PrincipalApplication.route. */
  route?: Route;
  /** The day it could be filed: today once its date has come. */
  day: IsoDate;
  /** Its English and Life in the UK requirements on that day, if any. */
  language: RuleOutcome[];
  /** The English level needed on that day, if any. */
  level: () => CefrLevel | undefined;
  /** The 15-year exception may apply on that day. */
  excepted: boolean;
  /** Its other requirements that are still unknown, the principal's by name. */
  unconfirmed: string[];
  /** All that it still needs on that day. */
  open: RuleOutcome[];
  /**
   * The first day the principal can settle, where the two cannot apply
   * together on `day` (SW 39.1(b)).
   */
  settlesFirst?: IsoDate;
}

/** The level it needs, below every level where it needs none. */
const rank = (r: FilingRoute) => CEFR_ORDER.indexOf(r.level()!);

const byDay = (a: FilingRoute, b: FilingRoute) =>
  a.day.localeCompare(b.day) || rank(a) - rank(b);

const lacksLanguage = ({ language }: FilingRoute) =>
  language.some((rule) => rule.status === 'FAIL');

const lacks = ({ language }: FilingRoute, id: RuleId) =>
  language.some((r) => r.id === id && r.status !== 'PASS');

/**
 * What a route still takes in English and Life in the UK, without the latter
 * where it is `said` already.
 */
const needsOf = (L: Lang, route: FilingRoute, said = false) =>
  [
    lacks(route, 'CL-ENGLISH') &&
      L(`达到 ${route.level()}`, `${route.level()} English`),
    !said &&
      lacks(route, 'CL-KOL') &&
      L('通过 Life in the UK', 'the Life in the UK test'),
  ]
    .filter(Boolean)
    .join(L(' 并', ' and '));

/**
 * That several routes a note tells about all need Life in the UK, before it
 * compares their English levels: said of one, the others would seem not to.
 * Not of a route on which the 15-year exception may cover it (KOL 1.1(d)).
 */
const testForAll = (L: Lang, routes: FilingRoute[]) => {
  const names = routes
    .filter((r) => lacks(r, 'CL-KOL') && !r.excepted)
    .map((r) => r.name);
  if (names.length < 2) return '';
  const last = names.at(-1)!;
  // Chinese text has a space next to a name in Latin letters.
  const [head, tail] = [/^\w/, /[\w)]$/].map(
    (latin) => (name: string) => (latin.test(name) ? ' ' : ''),
  );
  const zh = names.slice(0, -1).join('、');
  return L(
    `${zh}${tail(zh)}和${head(last)}${last}${tail(last)}都要通过 Life in the UK，这一项还没有填。`,
    `${names.slice(0, -1).join(', ')} and ${last} ${names.length > 2 ? 'all' : 'both'} need the Life in the UK test, which is not filled in. `,
  );
};

/** What the principal and they still take for them to apply on the day of `route`. */
const ifBothMeet = (
  L: Lang,
  theirs: string,
  route: FilingRoute,
  day: string,
) => {
  const years = cl.values.settlementEnglishExceptionYears.value;
  const own = route.excepted
    ? L(
        `适用满 ${years} 年的英语例外`,
        `the ${years}-year exception to the English requirement`,
      )
    : needsOf(L, route);
  // What else the principal has to confirm is in the premise, if any.
  const others = route.settlesFirst
    ? []
    : route.candidate.rules
        .flatMap(({ principalNeeds = [] }) => principalNeeds)
        .filter(({ id }) => !LANGUAGE_RULES.includes(id));
  const rest =
    ifSettledFirst(L, route) +
    (others.length
      ? L(
          `；还要确认：主申请人的${titlesOf(others, L)}`,
          `. Still to confirm for the principal applicant: ${titlesOf(others, L)}`,
        )
      : '');
  const both = `${theirs}${own && `、你${own}`}`;
  return L(
    `主申请人${both}${/\w$/.test(both) ? ' ' : ''}的话，你${day}就可以递交${rest}。`,
    `If the principal applicant has ${theirs}${own && ` and you have ${own}`}, you could apply ${day}${rest}.`,
  );
};

/** The end of a sentence on a route open once the principal has settled. */
const ifSettledFirst = (L: Lang, { settlesFirst }: FilingRoute) =>
  settlesFirst
    ? L(
        `；前提是主申请人先按时定居（推算 ${settlesFirst} 起可以申请）`,
        `, provided the principal applicant settles first, in time (they can apply from ${settlesFirst})`,
      )
    : '';

/**
 * One or two short sentences on another route, or a later day, that compares
 * better on English or Life in the UK (contracts §23), and the routes they
 * are about. `then` is on an exemption or a route that is not affected by the
 * English level expected on Hong Kong BN(O): what is said of that comes before.
 * `selected` is undefined where the result has no date, `routesFrom` gives the
 * routes as seen on a later day. `onDate`: `text` is what the date itself
 * takes. With nothing better to follow, that is left out where it takes the
 * principal's as well (`withTheirs`).
 */
function otherRouteNote(
  ctx: RuleContext,
  selected: FilingRoute | undefined,
  unsorted: FilingRoute[],
  onBno: boolean,
  routesFrom: (date: IsoDate) => FilingRoute[],
  withTheirs: boolean,
):
  | { text: string; then?: string; routes: FilingRoute[]; onDate?: true }
  | undefined {
  const { timeline, simulationDate } = ctx;
  const L = textFor(ctx);
  const age = cl.values.settlementExemptionAge.value;
  // Chinese text has a space next to a name in Latin letters, and before a
  // date unless a bracket comes first.
  const gap = ({ name }: FilingRoute) => (/^\w/.test(name) ? ' ' : '');
  const dated = ({ name, day }: FilingRoute) =>
    `${name}${name.endsWith('）') ? '' : ' '}${day}`;
  const others = [...unsorted].sort(byDay);
  const premise = (r: FilingRoute) => ifSettledFirst(L, r);
  const isSelected = (r: FilingRoute) => r.name === selected?.name;
  // What the principal has to confirm is in the premise.
  const confirm = (r: FilingRoute, said: string[] = []) => {
    const titles = r.settlesFirst
      ? []
      : r.unconfirmed.filter((title) => !said.includes(title));
    return titles.length
      ? L(
          `；还要确认：${titles.join('、')}`,
          `. Still to confirm: ${titles.join(', ')}`,
        )
      : '';
  };
  // Routes known to fall short, in order: a later one is worth naming only if
  // it needs a lower level. Those that gave way to the selected one or to none
  // are earlier than it.
  const lacking = others.filter(lacksLanguage);
  const easierOnly = (routes: FilingRoute[]) =>
    routes.filter((r, i) => routes.slice(0, i).every((o) => rank(r) < rank(o)));
  const useful = easierOnly(
    lacking.filter((r) => !selected || r.day < selected.day),
  );
  /** What it takes to apply on each of `routes`, which come in order. */
  const choices = (routes: FilingRoute[], test: string) => {
    const options = routes.map((r, i) => {
      const open = premise(r) + confirm(r);
      if (i && rank(r) < rank(routes[i - 1]))
        return L(
          `只到 ${r.level()} 的话，${dated(r)} 起可以递交${open}`,
          `with only ${r.level()}, under ${r.name} from ${r.day}${open}`,
        );
      const now = r.day === simulationDate;
      return L(
        `${needsOf(L, r, !!test)} 的话，${now ? `${r.name}${gap(r)}现在` : `${dated(r)} `}就可以递交${open}`,
        i
          ? `with ${needsOf(L, r, !!test)}, under ${r.name} from ${r.day}${open}`
          : `With ${needsOf(L, r, !!test)} you could apply under ${r.name} ${now ? 'now' : `from ${r.day}`}${open}`,
      );
    });
    return `${test}${options.join(L('；', '; '))}${L('。', '.')}`;
  };
  if (useful.length && !(selected && lacksLanguage(selected))) {
    const test = testForAll(L, [...useful, ...(selected ? [selected] : [])]);
    const { english } = timeline;
    const level = selected?.level();
    const years = cl.values.settlementEnglishExceptionYears.value;
    const text = choices(useful, test);
    if (!selected) return { routes: useful, text };
    const exempt = ageExempt(timeline, selected.day);
    if (
      !exempt &&
      level &&
      english &&
      'cefrLevel' in english &&
      meetsCefr(english.cefrLevel, level)
    )
      return {
        routes: useful,
        text:
          text +
          L(
            `按现行规则，${selected.name}${gap(selected)}有 ${level} 就够，所以这里按它算。`,
            ` Under the current rules ${level} is enough for ${selected.name}, so this result uses it.`,
          ),
      };
    return {
      routes: useful,
      text,
      then: exempt
        ? L(
            `${selected.day} 时你已满 ${age} 岁，免英语和 Life in the UK，所以这里按这一天算${premise(selected)}。`,
            `You will be ${age} by ${selected.day} and exempt from English and Life in the UK, so this result uses that day${premise(selected)}.`,
          )
        : !level
          ? L(
              `${selected.name}${gap(selected)}没有英语要求，所以这里按它算。`,
              `${selected.name} has no English requirement, so this result uses it.`,
            )
          : L(
              `${selected.day} 时你在英国已满 ${years} 年，有 A2 英语证书的话可能适用英语要求的例外，所以这里按这一天算。`,
              `By ${selected.day} you will have ${years} years in the UK and, with an A2 English certificate, may come under an exception to the English requirement, so this result uses that day.`,
            ),
    };
  }
  if (!selected) return undefined;
  const missing = selected.language.filter((r) => r.status !== 'PASS');
  if (!missing.length) return undefined;
  // The first day from the age of 65 on which they are known to be in the UK.
  const birthday = exemptAgeFrom(ctx);
  const exemptFrom = birthday && nextKnownApplicationDate(timeline, birthday);
  // What can help, earliest first: a filing from the age of 65 or after 15
  // years, a route that meets both already, or one that needs a lower level.
  // The selected route
  // can have a last day to apply (SW 19.2(e)(ii)), so the routes open at 65
  // are those seen on that day. Of several, one with nothing left to confirm
  // comes first, then the selected one.
  const [aged] = exemptFrom
    ? routesFrom(exemptFrom).sort(
        (a, b) =>
          a.day.localeCompare(b.day) ||
          Number(!!a.settlesFirst) - Number(!!b.settlesFirst) ||
          Number(!!a.unconfirmed.length) - Number(!!b.unconfirmed.length) ||
          Number(isSelected(b)) - Number(isSelected(a)),
      )
    : [];
  const later = others.filter(
    (r) => r.day > simulationDate && !ageExempt(timeline, r.day),
  );
  const met = later.find((r) => r.language.every((l) => l.status === 'PASS'));
  const easier =
    onBno && !timeline.english
      ? later.find((r) => rank(r) < rank(selected))
      : undefined;
  const waited = later.find((r) => r.candidate.waits && r.excepted);
  const [first] = [met, easier, aged, waited]
    .filter((r) => r !== undefined)
    .sort((a, b) => a.day.localeCompare(b.day));
  if (!first) {
    if (!lacksLanguage(selected)) return undefined;
    const routes = withTheirs
      ? useful
      : [
          ...useful,
          selected,
          ...easierOnly([
            selected,
            ...lacking.filter((r) => r.day > selected.day),
          ]).slice(1),
        ];
    return routes.length
      ? {
          routes: routes.filter((r) => r !== selected),
          text: choices(routes, testForAll(L, routes)),
          onDate: true,
        }
      : undefined;
  }
  if (first === easier)
    return {
      routes: [easier],
      text:
        testForAll(L, [selected, easier]) +
        L(
          `英语还没有填：${selected.name}${gap(selected)}要 ${selected.level()}；${easier.name}${gap(easier)}只要 ${easier.level()}，${easier.day} 起可以递交。`,
          `English is not filled in: ${selected.name} needs ${selected.level()}; ${easier.name} needs only ${easier.level()}, with applications from ${easier.day}.`,
        ),
    };
  const missingText = L(
    `按${gap(selected)}${selected.name}，`,
    `Under ${selected.name}, `,
  ).concat(
    missing
      .map(({ id }) =>
        id === 'CL-KOL'
          ? L('Life in the UK 还没有填', 'Life in the UK is not filled in')
          : timeline.english
            ? L(
                `英语不够（要 ${selected.level()}）`,
                `your English is below the ${selected.level()} needed`,
              )
            : L(
                `英语还没有填（要 ${selected.level()}）`,
                `your English is not filled in (${selected.level()} needed)`,
              ),
      )
      .join(L('，', ' and ')),
  );
  const years = cl.values.settlementEnglishExceptionYears.value;
  const exemption =
    first === aged
      ? L(
          `你已满 ${age} 岁，免英语和 Life in the UK`,
          `you will be ${age} or over and exempt from English and Life in the UK`,
        )
      : first === waited &&
        L(
          `你在英国已满 ${years} 年，有 A2 英语证书的话可能适用英语要求的例外`,
          `you will have ${years} years in the UK and, with an A2 English certificate, may come under an exception to the English requirement`,
        );
  if (exemption && isSelected(first)) {
    // The result says what it leaves open on this route.
    const open = premise(first) + confirm(first, selected.unconfirmed);
    return {
      routes: [],
      onDate: true,
      text: `${missingText}${L('。', '.')}`,
      then: L(
        `等到 ${first.day} 再递交的话，${exemption}${open}。`,
        `If you wait until ${first.day} to apply, ${exemption}${open}.`,
      ),
    };
  }
  const why = exemption
    ? L(`那时${exemption}`, `by then ${exemption}`)
    : !first.language.length
      ? L(
          '不要求英语和 Life in the UK',
          'it requires neither English nor Life in the UK',
        )
      : first.language.some((r) => r.id === 'CL-ENGLISH')
        ? L(
            '英语和 Life in the UK 都已满足',
            'you meet both English and Life in the UK',
          )
        : L(
            '没有英语要求，Life in the UK 已满足',
            'it has no English requirement, and you meet Life in the UK',
          );
  return {
    routes: [first],
    onDate: true,
    text: `${missingText}${L('。', '.')}`,
    then: L(
      `另有一条路线：${first.name}，${first.day} 起可以递交，${why}${premise(first)}${confirm(first)}。`,
      `You could instead apply under ${first.name} from ${first.day}: ${why}${premise(first)}${confirm(first)}.`,
    ),
  };
}

/** `ctx` with the principal's result as if they met what `short` still takes. */
const ifPrincipalCould = (
  ctx: RuleContext,
  { law }: PrincipalShort,
  applications?: PrincipalApplication[],
): RuleContext => {
  const { timeline, result, openOn, applicationsFrom } = ctx.principal!;
  return {
    ...ctx,
    principal: {
      timeline,
      result: {
        ...result,
        byRuleSet: { ...result.byRuleSet, 'current-law-2026-11': law },
      },
      applications,
      openOn,
      applicationsFrom,
    },
  };
};

/**
 * `ctx` where the principal could apply today but for the English, and so has
 * no date, or that of their exemption at 65, or where there is only something
 * for them to confirm today (contracts §23). For a dependant
 * whose own day is still to come, they are taken as able to: what it takes is
 * then the premise of that date, as for a principal whose own day is to come.
 * On Hong Kong BN(O) the day of the exemption stays.
 */
export function withHeldPrincipal(
  rules: Rule[],
  ctx: RuleContext,
): RuleContext {
  const { principal, simulationDate } = ctx;
  const short = principal?.short ?? principal?.waiting;
  // One taken as settled first by a comparison waits for nothing (§24).
  if (
    !principal ||
    principal.settling ||
    !short ||
    short.application.day > simulationDate
  )
    return ctx;
  const { timeline, result } = principal;
  const due = result.byRuleSet['current-law-2026-11']?.earliestDate;
  if (
    due &&
    (!ageExempt(timeline, due) ||
      episodeOn(timeline, simulationDate)?.route === 'HONG_KONG_BNO')
  )
    return ctx;
  const able = ifPrincipalCould(ctx, short, principal.applications);
  const { earliestDate, decidedBy } = assessCurrentLaw(able, rules).assessment;
  return earliestDate && decidedBy?.some((id) => DEPENDANT_RULES.includes(id))
    ? able
    : ctx;
}

/**
 * For a dependant whose principal is known to fall short on English or Life in
 * the UK: the day they could apply if the principal met it, where that is
 * earlier than on any route of `others` (contracts §23). `selected` is the
 * route of their own result, and `rests` whether that is on the principal's day.
 */
function principalNote(
  ctx: RuleContext,
  ruleList: Rule[],
  selected: FilingRoute | undefined,
  others: FilingRoute[],
  rests: boolean,
): string | undefined {
  const { simulationDate, principal } = ctx;
  if (!principal?.short) return undefined;
  const { timeline, short } = principal;
  const [met] = assessCurrentLaw(
    ifPrincipalCould(ctx, short, [short.application]),
    ruleList,
  )
    .routes()
    .filter(({ candidate }) =>
      candidate.rules.some(({ id }) => DEPENDANT_RULES.includes(id)),
    )
    .sort((a, b) => a.day.localeCompare(b.day));
  if (!met) return undefined;
  const L = textFor(ctx);
  const own = needsOf(L, met);
  // One of theirs is enough where it takes no more of them.
  const enough = (r: FilingRoute) =>
    r.day <= met.day && (r === selected || !lacksLanguage(r) || !!own);
  if ((selected && enough(selected)) || others.some(enough)) return undefined;
  const now = met.day === simulationDate;
  const age = cl.values.settlementExemptionAge.value;
  const { residence, needs } = short.application;
  // Applying together, they need the level of that day, not of their own.
  const then = met.settlesFirst
    ? undefined
    : principalOpenOn(ctx, residence ?? '', met.day).needs;
  return (
    ifBothMeet(
      L,
      then ?? needs!,
      met,
      now ? L('现在', 'now') : L(` ${met.day} `, `from ${met.day}`),
    ) +
    (selected && rests && ageExempt(timeline, selected.day)
      ? L(
          `${selected.day} 时主申请人已满 ${age} 岁，免英语和 Life in the UK，所以这里按这一天算。`,
          ` The principal applicant will be ${age} by ${selected.day} and exempt from English and Life in the UK, so this result uses that day.`,
        )
      : '')
  );
}

/**
 * `person` on a later `date`, circumstances unchanged (contracts §24): the
 * income of the last tax year goes on, and a last recorded permission that has
 * run out by then is renewed for twice the longest period, which starts again
 * after a long trip (as in a comparison).
 */
function personOn(
  person: PersonTimeline,
  from: IsoDate,
  date: IsoDate,
): PersonTimeline {
  const timeline = withIncomeCarried(person, from, date);
  return timeline.episodes.every((e) => e.validTo < date)
    ? timelineAtFiling(
        timeline,
        addYears(date, 2 * cl.values.longResidenceQualifyingYears.value),
      )
    : timeline;
}

/**
 * `ctx` on a later `date`. The principal keeps the result of the day it is for:
 * they can still apply on `date`, or have settled on the day projected for them.
 */
function onLater(ctx: RuleContext, date: IsoDate): RuleContext {
  const { principal } = ctx;
  const on = (person: PersonTimeline) =>
    personOn(person, ctx.simulationDate, date);
  return {
    ...ctx,
    timeline: on(ctx.timeline),
    simulationDate: date,
    ...(principal && {
      principal: { ...principal, timeline: on(principal.timeline) },
    }),
  };
}

/** The same under current law, still projected from the date it is for. */
function contextOn(
  ctx: RuleContext,
  rules: Rule[],
  date: IsoDate,
): RuleContext {
  return withSettling(rules, {
    ...onLater(ctx, date),
    projectedFrom: ctx.projectedFrom ?? ctx.simulationDate,
  });
}

/**
 * `ctx` with the application of a principal taken as settled first
 * (`takenAsSettledOn`, contracts §24): the first day from then on that any
 * route gives them, and what of it is still to be met or confirmed. The route
 * itself is not told: it does not matter to the dependant.
 */
export function withSettling(rules: Rule[], ctx: RuleContext): RuleContext {
  const { principal, simulationDate, projectedFrom, locale } = ctx;
  const from = principal?.timeline.takenAsSettledOn;
  if (!principal || !from || from > simulationDate) return ctx;
  const [settling] = assessCurrentLaw(
    {
      timeline: timelineAtFiling(principal.timeline, from),
      simulationDate: from,
      projectedFrom,
      locale,
    },
    rules,
  )
    .routes()
    .filter(({ day }) => day <= simulationDate)
    .map((route) => applicationOf(textFor(ctx), route))
    .sort(
      (a, b) =>
        a.day.localeCompare(b.day) ||
        a.open.length - b.open.length ||
        a.years - b.years,
    );
  return settling ? { ...ctx, principal: { ...principal, settling } } : ctx;
}

const applicationOf = (L: Lang, route: FilingRoute): PrincipalApplication => ({
  day: route.day,
  years: route.candidate.years,
  residence: route.candidate.residence,
  route: route.route,
  open: route.open,
  needs: lacksLanguage(route) ? needsOf(L, route) : undefined,
});

/** A permission recorded for later, as a sentence names it. */
const recordedAs = (L: Lang, { recorded }: Candidate) => {
  const { from, route, theirs } = recorded!;
  const name = nameIn(L, routeNames[route]);
  return theirs
    ? L(
        `主申请人登记的 ${from} 起的${spaced(name)}许可`,
        `the ${name} permission recorded for the principal applicant from ${from}`,
      )
    : L(
        `你登记的 ${from} 起的${spaced(name)}许可`,
        `the ${name} permission you recorded from ${from}`,
      );
};

/** Whether a regulated adviser has to look at the principal first. */
const principalStopped = ({ principal }: RuleContext) =>
  principal?.result.byRuleSet['current-law-2026-11']?.outcome ===
  'REQUIRES_REGULATED_REVIEW';

/**
 * The routes on permissions recorded for later that start before `best`, as an
 * assessment on the day each starts finds them (contracts §23): those that are
 * not in `candidates`, or only from a later day.
 */
function recordedRoutes(
  ctx: RuleContext,
  ruleList: Rule[],
  candidates: Candidate[],
  best?: IsoDate,
): Candidate[] {
  const { timeline, simulationDate } = ctx;
  const held = episodeOn(timeline, simulationDate);
  const found: Candidate[] = [];
  for (const from of permissionChanges(timeline)) {
    const next = episodeOn(timeline, from);
    if (
      from <= simulationDate ||
      (best && from >= best) ||
      !next ||
      // Only renewed since today, not taken up again.
      (sameBasis(next, held) &&
        sameBasis(next, episodeOn(timeline, addDays(from, -1))))
    )
      continue;
    const on = contextOn(ctx, ruleList, from);
    // Nor what is not covered then either.
    if (runRule(ruleList[0], on).status !== 'PASS') continue;
    const then = assessCurrentLaw(on, ruleList);
    for (const candidate of then.candidates) {
      if (principalStopped(ctx) && restsOnPrincipal(candidate)) continue;
      // Open then only at best, or by the shortest period: no day to give.
      const undecided =
        !!candidate.principalAsks ||
        candidate.rules.some(
          (r) => r.status === 'UNKNOWN' && PERIOD_RULES.includes(r.id),
        );
      const due = undecided ? undefined : dueOf(candidate);
      const day = due && (due > from ? due : from);
      const known = [...candidates, ...found].filter((c) =>
        sameRoute(c, candidate),
      );
      if (
        day
          ? known.some((c) => dueOf(c) && dueOf(c)! <= day)
          : !undecided || !isOpen(candidate) || known.length
      )
        continue;
      // The principal's change of route, unless their own follows by that day.
      const { heldAs } = next;
      const own = heldAs
        ? timeline.episodes.find(
            (e) =>
              !e.heldAs &&
              e.route === next.route &&
              e.validFrom > from &&
              e.validFrom <= (day ?? from),
          )
        : undefined;
      const theirs = !!heldAs && heldAs.from < from && !own;
      found.push({
        ...candidate,
        applicationDate: day,
        ctx: on,
        recorded: {
          from: own?.validFrom ?? from,
          route: heldAs && !own && !theirs ? heldAs.route : next.route,
          theirs,
          rules: then.rules.filter(
            (r) => basisOf(candidate).includes(r.id) && !isLanguage(r),
          ),
        },
      });
    }
  }
  return found;
}

/** `atBest`: with what was left out as it helps most, to see what may be open. */
function assessCurrentLaw(
  ctx: RuleContext,
  ruleList: Rule[],
  atBest = false,
): CurrentLaw {
  const L = textFor(ctx);
  const [scopeRule, ...others] = ruleList;
  const found = runRule(scopeRule, ctx);
  // Looking ahead, Long Residence can still be open while on a route that is
  // not modelled (contracts §23).
  const outside = found.status !== 'PASS' && !ctx.projectedFrom;
  // Today's permission cannot be assessed; one recorded for later still can.
  const [later] = outside
    ? recordedRoutes(ctx, ruleList, [])
        .filter((c) => dueOf(c) && isOpen(c))
        // What Long Residence gives by today's permission is said with it.
        .filter(
          (c) =>
            c.residence !== 'CL-LR-RESIDENCE-10Y' ||
            found.status === 'FAIL' ||
            !episodeOn(ctx.timeline, ctx.simulationDate),
        )
        .sort((a, b) => dueOf(a)!.localeCompare(dueOf(b)!))
    : [];
  const nothingToday = later && scopeOfLater(ctx, found);
  if (outside && !nothingToday) {
    const rules = [
      {
        ...found,
        explanation:
          found.explanation +
          (later
            ? L(
                `按${recordedAs(L, later)}推算，最早是 ${dueOf(later)}，那时还要满足那条路线的其他条件。`,
                ` Projected on ${recordedAs(L, later)}, the earliest day is ${dueOf(later)}, when the other requirements of that route must be met too.`,
              )
            : ''),
      },
    ];
    return {
      assessment: toAssessment(
        {
          outcome:
            found.status === 'FAIL'
              ? 'LIKELY_NOT_ELIGIBLE'
              : 'INSUFFICIENT_INFORMATION',
        },
        rules,
        [clBaseAssumption(L)],
        L,
      ),
      routes: () => [],
      candidates: [],
      rules,
    };
  }
  const scope = { ...found, ...nothingToday };
  const location = currentLawApplicationPresence(ctx);
  // A child abroad today, with a parent settled by the day of the return: they
  // need no residence of their own, so that day decides.
  const returned =
    location && nextKnownApplicationDate(ctx.timeline, ctx.simulationDate);
  const childBack =
    returned &&
    ctx.principal &&
    settledBy(ctx.principal.timeline, returned) &&
    episodeOn(ctx.timeline, ctx.simulationDate)?.dependantOf === 'PARENT'
      ? returned
      : undefined;
  const sw = onSkilledWorker(ctx.timeline, ctx.simulationDate);
  const hk = onHongKongBno(ctx.timeline, ctx.simulationDate);
  const gt = globalTalentQualifying(ctx);
  const family = onFamilyPartner(ctx.timeline, ctx.simulationDate);
  const familyTen = familyTenYearResidence(ctx);
  const familyFive = familyFiveYearStart(ctx);
  const familyFiling = familyFive ? familyFiveYearFiling(ctx) : undefined;
  const protection = onProtection(ctx.timeline, ctx.simulationDate);
  const ancestry = ukAncestryResidence(ctx);
  const innovator = innovatorFounderResidence(ctx);
  const swFiling = skilledWorkerFiling(ctx);
  // HC 791 decides the 5-year filing: SW 23A.3 and the one-off window
  // instead of SW 24.3, with 10 years as the other Skilled Worker period.
  const swReformed =
    sw &&
    (skilledWorkerFiveYearReformed(ctx) ||
      (!!swFiling?.applicationDate &&
        underEarnedSettlementRules(swFiling.applicationDate)));
  // A 5-year filing before the reform date that fails the earlier salary
  // rules (review215-1): settlement after 10 years under HC 791 remains.
  const swOldSalaryFails =
    sw &&
    !swReformed &&
    (swFiling === undefined
      ? !!skilledWorkerResidence(ctx)?.applicationDate
      : !!swFiling.requirements?.some(
          (r) => SALARY_RULES.includes(r.id) && r.status === 'FAIL',
        ));
  const swBasis = swReformed ? fiveYearBasis(ctx) : undefined;
  const swTenYears = cl.values.skilledWorkerQualifyingYearsTen.value;
  const swTenFiling =
    swReformed || swOldSalaryFails
      ? skilledWorkerFiling(ctx, undefined, swTenYears)
      : undefined;
  const swTenDate = (
    swTenFiling ??
    (swOldSalaryFails
      ? skilledWorkerResidence(ctx, undefined, swTenYears)
      : undefined)
  )?.applicationDate;
  const swTen =
    swReformed ||
    (swOldSalaryFails && !!swTenDate && underEarnedSettlementRules(swTenDate));
  // Where no filing day is left, the checks of the first one rule it out, not
  // today's, which can still be open (task 293).
  const ruledOut = (years: number) => {
    const filing = firstSkilledWorkerFiling(ctx, years);
    return filing?.requirements?.some(
      (r) => SALARY_RULES.includes(r.id) && r.status === 'FAIL',
    )
      ? filing
      : undefined;
  };
  const lrResidence = longResidence(ctx);
  const swPartner = skilledWorkerPartnerRoute(ctx);
  const swPartnerResidence = swPartner.route;
  const swChildFiling = skilledWorkerChildFiling(ctx);
  const swChildDate = swChildFiling?.applicationDate;
  // On the principal's own period, whichever route they settle on.
  const childYears =
    swChildFiling?.principalYears ??
    (
      swChildFiling?.application ??
      (swChildFiling?.takenAsSettledOn
        ? ctx.principal!.settling!
        : principalSkilledWorkerRoute(ctx))
    ).years;
  // The principal's qualifying period, which the child settles with
  // (review221-1 risk, review221-2 risk 1); a settled principal has none to
  // project.
  const swChildStart =
    (swChildFiling && principalPeriodStart(ctx, swChildFiling)) ??
    (swChildDate && addYears(swChildDate, -childYears));
  const mayBeHere =
    applicationPresence(ctx.timeline, ctx.simulationDate, L)?.status ===
      'UNKNOWN' && !ctx.asIfAway;
  const privateLife = privateLifeQualifying(ctx);
  // Dependants (contracts §15).
  const hkKind = hongKongBnoDependant(ctx.timeline, ctx.simulationDate);
  const hkDependant = hongKongBnoDependantPathway(ctx);
  // Abroad today and 18 by the return: an adult from the first day they can
  // apply, as an assessment on that day finds.
  const adultBack =
    hkKind === 'CHILD' && !!returned && !minorOn(ctx.timeline, returned);
  // Or with no day to settle with the parent on.
  const afterMajority =
    hkKind === 'CHILD' && (!hkDependant?.start || adultBack)
      ? adultChildResidence(ctx)
      : undefined;
  const hkOwn = afterMajority ?? hongKongBnoResidence(ctx);
  const gtDependant = globalTalentDependantPathway(ctx);
  const familyChild = familyChildPathway(ctx);
  // How a dependant's day rests on the principal settling before them.
  const withPrincipal =
    swPartnerResidence ?? swChildFiling ?? gtDependant ?? familyChild;
  /** What the principal still needs on the day that one on `date` rests on. */
  const principalNeeds = (date: IsoDate): PrincipalNeeds | undefined => {
    const { principal, simulationDate } = ctx;
    if (!principal || settledBy(principal.timeline, simulationDate))
      return undefined;
    if (withPrincipal?.takenAsSettledOn) return principal.settling;
    if (withPrincipal?.application) return withPrincipal.application;
    const worker = swPartnerResidence ?? swChildFiling;
    const needs = principalOpenOn(
      ctx,
      worker
        ? `CL-SW-RESIDENCE-${worker.principalYears}Y`
        : gtDependant
          ? 'CL-GT-RESIDENCE'
          : familyChild
            ? 'CL-FAMILY-RESIDENCE'
            : 'CL-HKBNO-RESIDENCE-5Y',
      date,
    );
    return worker ? { ...needs, open: pendingOnJointDay(ctx, worker) } : needs;
  };
  const afterPrincipal = {
    settlesFirst: withPrincipal?.takenAsSettledOn ?? withPrincipal?.settlesOn,
    alsoTogether: withPrincipal?.alsoTogether,
    principalNeeds,
  };
  const theirDate =
    ctx.principal?.result.byRuleSet['current-law-2026-11']?.earliestDate;
  // The first day the principal could apply from the age of 65, if not today.
  const theirWait =
    ctx.principal &&
    !ageExempt(ctx.principal.timeline, ctx.simulationDate) &&
    ctx.principal.applications
      ?.map(({ day }) => day)
      .filter((day) => ageExempt(ctx.principal!.timeline, day))
      .sort()[0];
  // In scope as a partner or child only with the principal (CL-SCOPE).
  const partner =
    ctx.principal !== undefined &&
    onSkilledWorkerPartner(ctx.timeline, ctx.simulationDate);
  const childBirth = usesSkilledWorkerChildBirth(
    ctx.timeline,
    ctx.principal?.timeline,
    ctx.simulationDate,
  );
  const child =
    selectsSkilledWorkerSettledChild(ctx.timeline, ctx.simulationDate) ||
    (ctx.principal !== undefined &&
      onSkilledWorkerChild(ctx.timeline, ctx.simulationDate));
  // The HC 791 rules only for a 5-year filing under HC 791.
  const runs = (id: string) =>
    (!HC791_RULES.includes(id) ||
      (id === 'CL-SW-RESIDENCE-10Y' ? swTen : swReformed)) &&
    (id === 'CL-SW-PARTNER-5Y'
      ? partner
      : id === 'CL-SW-CHILD'
        ? child
        : id.startsWith('CL-SW-')
          ? sw
          : id === 'CL-HKBNO-RESIDENCE-5Y'
            ? hkOwn !== undefined
            : id === 'CL-HKBNO-DEPENDANT'
              ? hkDependant !== undefined
              : id === 'CL-GT-DEPENDANT'
                ? gtDependant !== undefined
                : id === 'CL-FAMILY-CHILD'
                  ? familyChild !== undefined
                  : id.startsWith('CL-GT-')
                    ? gt !== undefined
                    : id === 'CL-FAMILY-RESIDENCE'
                      ? family
                      : id === 'CL-FAMILY-RELATIONSHIP'
                        ? familyTen !== undefined || familyFive !== undefined
                        : id === 'CL-FAMILY-FINANCIAL'
                          ? familyFive !== undefined
                          : id.startsWith('CL-PROTECTION-')
                            ? protection
                            : id.startsWith('CL-ANCESTRY-')
                              ? ancestry
                              : id.startsWith('CL-INNOVATOR-')
                                ? innovator
                                : id === 'CL-PRIVATE-LIFE-RESIDENCE'
                                  ? privateLife !== undefined
                                  : true);
  const routeToday = episodeOn(ctx.timeline, ctx.simulationDate)?.route;
  const anyRoute = byPrincipalsRoute(ctx);
  const rules = [
    {
      ...scope,
      ...location,
      // Without a route of their own, how to settle is still to be said.
      ...(location &&
        routeToday &&
        isTemporary(routeToday) && {
          explanation: [scope.explanation, location.explanation].join(
            L('', ' '),
          ),
          sources: [...scope.sources, ...location.sources],
        }),
    },
    ...others
      .filter((rule) => runs(rule.meta.id))
      .map((rule) => runRule(rule, ctx))
      .map((rule) =>
        DEPENDANT_RULES.includes(rule.id) && anyRoute
          ? {
              ...rule,
              assumptions: [...(rule.assumptions ?? []), anyRoute.text],
              sources: [...rule.sources, ...anyRoute.sources],
            }
          : rule,
      ),
  ];
  const pick = (...ids: string[]) =>
    ids.map((id) => rules.find((r) => r.id === id)!);
  const rulesAtFiling = (ids: RuleId[], date: IsoDate) => {
    const timeline = timelineAtFiling(ctx.timeline, date);
    const filing = {
      ...ctx,
      simulationDate: date,
      // A projected filing cannot reuse the questionnaire's dated confirmations.
      timeline: withIncomeCarried(
        date === ctx.simulationDate || !timeline.familyMaintenance
          ? timeline
          : { ...timeline, familyMaintenance: undefined },
        ctx.simulationDate,
        date,
      ),
    };
    return ids.map((id) =>
      runRule(
        ruleList.find((r) => r.meta.id === id)!,
        filing,
      ),
    );
  };
  // CL-ENGLISH applies the current route's level (none for Skilled Worker
  // before 2027-03-26, B1 for Hong Kong BN(O)); the Long Residence candidate
  // is checked against its own level (LR 13.1).
  const [english, kol] = pick('CL-ENGLISH', 'CL-KOL');
  const englishOn = (
    rule: RuleOutcome,
    date: IsoDate,
    override?: SettlementLanguageRoute,
    on = ctx,
  ) => ({
    ...rule,
    // The BN(O) result can cite the expected B2; another level does not.
    sources: clEnglish.meta.sources,
    ...settlementEnglish(on, date, override),
  });
  const lrLanguage = [
    englishOn(english, ctx.simulationDate, 'LONG_RESIDENCE'),
    { ...kol, ...settlementKol(ctx, ctx.simulationDate, 'LONG_RESIDENCE') },
  ];
  const adultChecks = afterMajority?.applicationDate
    ? rulesAtFiling(['CL-ENGLISH', 'CL-KOL'], afterMajority.applicationDate)
    : undefined;
  // Under CR 1.1(d), residence and English use different dates (UKA 15.1–16.1).
  const historicAncestry =
    ancestry !== undefined && ancestry.referenceDate < ctx.simulationDate;
  const ancestryLanguage = historicAncestry
    ? [
        englishOn(english, ctx.simulationDate, 'UK_ANCESTRY'),
        { ...kol, ...settlementKol(ctx, ctx.simulationDate, 'UK_ANCESTRY') },
      ]
    : [english, kol];
  const refugeeFiling = protection ? protectionFiling(ctx) : undefined;
  const swFive =
    swFiling ??
    (sw ? ruledOut(cl.values.skilledWorkerQualifyingYears.value) : undefined);
  const swTenDay = swTenFiling ?? (swTen ? ruledOut(swTenYears) : undefined);
  const candidates: Candidate[] = [
    ...(sw
      ? [
          {
            years: cl.values.skilledWorkerQualifyingYears.value,
            // Rows A and B count from the permission in their jobs
            // (review221-1 suggestion).
            start:
              (swBasis?.rowsAB && swBasis.occupationStart) || swFive?.start,
            applicationDate: swFive?.applicationDate,
            // Salary checks come from the filing date; English and Life in
            // the UK are rechecked for the projected date below (A6#6).
            rules: [
              ...(swFive?.requirements?.filter((r) =>
                SALARY_RULES.includes(r.id),
              ) ??
                (swReformed
                  ? pick('CL-SW-FIVE-YEAR')
                  : pick(...SW_SALARY_RULES))),
              // The window and a refusal as of the simulation date; a later
              // filing is held to the window in skilledWorkerFiling.
              ...(swReformed ? pick('CL-SW-ONE-OFF') : []),
              ...pick('CL-ENGLISH', 'CL-KOL'),
            ],
            residence: 'CL-SW-RESIDENCE-5Y',
          },
        ]
      : []),
    ...(swTen
      ? [
          {
            years: swTenYears,
            start: swTenDay?.start,
            applicationDate: swTenDay?.applicationDate,
            rules: [
              ...(swTenDay?.requirements?.filter((r) =>
                SALARY_RULES.includes(r.id),
              ) ?? pick(...SW_SALARY_RULES)),
              ...pick('CL-ENGLISH', 'CL-KOL'),
              // Unsettled routes in the period (PD-652) keep it open.
              ...pick('CL-SW-RESIDENCE-10Y').filter(
                (r) => r.status === 'UNKNOWN',
              ),
            ],
            residence: 'CL-SW-RESIDENCE-10Y',
          },
        ]
      : []),
    // A main applicant, partner or adult child on their own 5 years (HK 62.1).
    ...(hk || hkKind === 'OWN' || afterMajority?.applicationDate
      ? [
          {
            years: cl.values.hongKongBnoQualifyingYears.value,
            start: hkOwn?.start,
            applicationDate: hkOwn?.applicationDate,
            rules: adultChecks ?? pick('CL-ENGLISH', 'CL-KOL'),
            residence: 'CL-HKBNO-RESIDENCE-5Y',
          },
        ]
      : []),
    ...(
      [
        ['CL-HKBNO-DEPENDANT', hkDependant],
        ['CL-GT-DEPENDANT', gtDependant],
        ['CL-FAMILY-CHILD', familyChild],
      ] as const
    ).flatMap(([id, pathway]) =>
      pathway
        ? [
            {
              years: pathway.years,
              start: pathway.start,
              ...(pathway.applicationDate && {
                applicationDate: pathway.applicationDate,
              }),
              ...afterPrincipal,
              rules: pick(id, 'CL-ENGLISH', 'CL-KOL'),
              // An adult dependant relative also needs their own 5 years.
              ...(hkKind === 'RELATIVE' &&
                id === 'CL-HKBNO-DEPENDANT' && {
                  residence: 'CL-HKBNO-RESIDENCE-5Y',
                }),
            },
          ]
        : [],
    ),
    ...(gt
      ? [
          {
            // Without the endorsement neither the years nor the start are
            // known, and the UNKNOWN CL-GT-RESIDENCE keeps the outcome
            // insufficient (contracts §12.4). With it, the years come from
            // the start like the other residence rules.
            years:
              gt.period?.years ??
              cl.values.globalTalentQualifyingYearsShort.value,
            start: gt.residence?.start,
            applicationDate: gt.residence?.applicationDate,
            rules: gt.period
              ? pick('CL-ENGLISH', 'CL-KOL')
              : pick('CL-GT-RESIDENCE', 'CL-ENGLISH', 'CL-KOL'),
            residence: 'CL-GT-RESIDENCE',
          },
        ]
      : []),
    // The 5-year or 10-year family partner route; otherwise (not provided)
    // the UNKNOWN CL-FAMILY-RESIDENCE, like CL-GT-RESIDENCE.
    ...(familyFive
      ? [
          {
            years: cl.values.familyPartnerQualifyingYearsFive.value,
            start: familyFiling?.start,
            applicationDate: familyFiling?.applicationDate,
            rules: pick(
              'CL-FAMILY-RELATIONSHIP',
              'CL-FAMILY-FINANCIAL',
              'CL-ENGLISH',
              'CL-KOL',
            ),
            residence: 'CL-FAMILY-RESIDENCE',
          },
        ]
      : []),
    ...(familyTen
      ? [
          {
            years: cl.values.familyPartnerQualifyingYearsTen.value,
            start: familyTen.start,
            applicationDate: familyTen.applicationDate,
            rules: pick('CL-FAMILY-RELATIONSHIP', 'CL-ENGLISH', 'CL-KOL'),
            residence: 'CL-FAMILY-RESIDENCE',
          },
        ]
      : family && !familyFive
        ? [
            {
              years: cl.values.familyPartnerQualifyingYearsTen.value,
              rules: pick('CL-FAMILY-RESIDENCE', 'CL-ENGLISH', 'CL-KOL'),
            },
          ]
        : []),
    // Appendix Settlement Protection sets no English or Life in the UK
    // requirement (PD-072).
    ...(protection
      ? [
          {
            years: cl.values.protectionQualifyingYears.value,
            start: refugeeFiling?.start,
            applicationDate: refugeeFiling?.applicationDate,
            rules: pick('CL-PROTECTION-STATUS'),
            residence: 'CL-PROTECTION-RESIDENCE-5Y',
          },
        ]
      : []),
    ...(ancestry
      ? [
          {
            years: cl.values.ukAncestryQualifyingYears.value,
            start: ancestry.start,
            applicationDate: ancestry.applicationDate,
            rules: [
              ...ancestryLanguage,
              ...(mayBeHere ? pick('CL-ANCESTRY-RESIDENCE-5Y') : []),
            ],
            residence: 'CL-ANCESTRY-RESIDENCE-5Y',
          },
        ]
      : []),
    // No English requirement for a main applicant's settlement (INNF 15–21).
    ...(innovator
      ? [
          {
            years: cl.values.innovatorFounderQualifyingYears.value,
            start: innovator.start,
            applicationDate: innovator.applicationDate,
            rules: pick('CL-INNOVATOR-ENDORSEMENT', 'CL-KOL'),
            residence: 'CL-INNOVATOR-RESIDENCE-3Y',
          },
        ]
      : []),
    // Like Global Talent: without the basis of the permission the UNKNOWN
    // CL-PRIVATE-LIFE-RESIDENCE keeps the outcome insufficient.
    ...(privateLife
      ? [
          {
            years:
              privateLife.period?.years ??
              cl.values.privateLifeQualifyingYearsTen.value,
            start: privateLife.residence?.start,
            applicationDate: privateLife.residence?.applicationDate,
            rules: privateLife.period
              ? pick('CL-ENGLISH', 'CL-KOL')
              : pick('CL-PRIVATE-LIFE-RESIDENCE', 'CL-ENGLISH', 'CL-KOL'),
            residence: 'CL-PRIVATE-LIFE-RESIDENCE',
          },
        ]
      : []),
    ...(partner
      ? [
          {
            years: cl.values.skilledWorkerQualifyingYears.value,
            // Keep the joint date while the principal only has evidence
            // to confirm on that day.
            ...((pick('CL-SW-PARTNER-5Y')[0].status === 'PASS' ||
              swPartner.toConfirm ||
              pendingOnJointDay(ctx, swPartnerResidence).length > 0 ||
              !!swPartnerResidence?.application ||
              !!swPartnerResidence?.takenAsSettledOn) && {
              start: swPartnerResidence?.start,
              applicationDate: swPartnerResidence?.applicationDate,
              ...afterPrincipal,
            }),
            rules: pick('CL-SW-PARTNER-5Y', 'CL-ENGLISH', 'CL-KOL'),
          },
        ]
      : []),
    // A child settles with the principal, on the principal's 5 or 10 years
    // (task 221, risk 2).
    ...(child
      ? [
          {
            years: childBirth ? 0 : childYears,
            start: swChildStart,
            applicationDate: childBirth ? ctx.simulationDate : swChildDate,
            ...(!childBirth && afterPrincipal),
            rules: pick('CL-SW-CHILD', 'CL-ENGLISH', 'CL-KOL'),
          },
        ]
      : []),
    // With a day for it: it does not wait for an answer that would not help.
    ...(lrResidence?.applicationDate
      ? [
          {
            years: cl.values.longResidenceQualifyingYears.value,
            start: lrResidence.start,
            applicationDate: lrResidence.applicationDate,
            rules: [
              ...lrLanguage,
              ...(mayBeHere ? pick('CL-LR-RESIDENCE-10Y') : []),
            ],
            residence: 'CL-LR-RESIDENCE-10Y',
          },
        ]
      : []),
  ];
  const asked = (needs: { title: string }[]) =>
    L(
      `主申请人的${titlesOf(needs, L)}`,
      `the principal applicant’s ${titlesOf(needs, L)}`,
    );
  // A route with no day of its own can still be open today: by the shortest
  // period, where the answer it turns on was left out, or if the principal had
  // settled, who can today or has only something to confirm. It then waits for
  // that answer like any other open today; the rest have no day that can be
  // worked out (contracts §23).
  const waiting = atBest
    ? []
    : candidates.flatMap((candidate) => {
        const answer = undecidedDay(candidate)?.id;
        return answer ? [{ candidate, answer }] : [];
      });
  if (waiting.length) {
    const { principal, simulationDate } = ctx;
    const settles =
      principal &&
      !settledBy(principal.timeline, simulationDate) &&
      principal.result.byRuleSet['current-law-2026-11']?.outcome !==
        'LIKELY_NOT_ELIGIBLE' &&
      episodeOn(principal.timeline, simulationDate)?.route;
    const open = assessCurrentLaw(
      {
        ...ctx,
        timeline: withShortestPeriods(ctx.timeline),
        ...(settles && {
          principal: {
            ...principal,
            timeline: {
              ...withShortestPeriods(principal.timeline),
              settled: { date: simulationDate, route: settles },
            },
          },
        }),
      },
      ruleList,
      true,
    )
      .routes()
      .filter(({ day }) => day <= simulationDate)
      .flatMap(({ candidate }) => basisOf(candidate));
    for (const { candidate, answer } of waiting) {
      if (!open.includes(answer)) continue;
      candidate.applicationDate = simulationDate;
      if (DEPENDANT_RULES.includes(answer))
        candidate.principalAsks = principal?.lacks?.length
          ? asked(principal.lacks)
          : L('主申请人的信息', 'the principal applicant’s details');
    }
  }
  const languageRoute = ({ residence }: Candidate) =>
    residence === 'CL-LR-RESIDENCE-10Y'
      ? 'LONG_RESIDENCE'
      : residence === 'CL-ANCESTRY-RESIDENCE-5Y' && historicAncestry
        ? 'UK_ANCESTRY'
        : undefined;
  const languageAt = (
    rule: RuleOutcome,
    candidate: Candidate,
    date: IsoDate,
  ) => {
    const { ctx: on = ctx } = candidate;
    const override = languageRoute(candidate);
    if (rule.id === 'CL-ENGLISH') return englishOn(rule, date, override, on);
    if (rule.id === 'CL-KOL') {
      return { ...rule, ...settlementKol(on, date, override) };
    }
    return rule;
  };
  const isOnBno = ({ timeline, simulationDate }: RuleContext) =>
    episodeOn(timeline, simulationDate)?.route === 'HONG_KONG_BNO';
  const onBno = isOnBno(ctx);
  const filingDay = (candidate: Candidate) => {
    const due = dueOf(candidate)!;
    return due > ctx.simulationDate ? due : ctx.simulationDate;
  };
  const languageOf = (candidate: Candidate) =>
    candidate.rules
      .filter(isLanguage)
      .map((rule) => languageAt(rule, candidate, filingDay(candidate)));
  const openOn = (candidate: Candidate, day: IsoDate) =>
    [
      ...candidate.rules.filter((rule) => !isLanguage(rule)),
      ...candidate.rules
        .filter(isLanguage)
        .map((rule) => languageAt(rule, candidate, day)),
    ].filter((rule) => rule.status !== 'PASS');
  /** Known to fall short on English or Life in the UK on its date. */
  const isShort = (candidate: Candidate) =>
    languageOf(candidate).some((rule) => rule.status === 'FAIL');
  /** What the summary calls a candidate's route. */
  const nameOf = ({ years, residence, ctx: on = ctx }: Candidate) => {
    const other =
      residence === 'CL-LR-RESIDENCE-10Y'
        ? L('长居', 'Long Residence')
        : residence === 'CL-ANCESTRY-RESIDENCE-5Y'
          ? nameIn(L, routeNames.UK_ANCESTRY)
          : undefined;
    const current =
      episodeOn(on.timeline, on.simulationDate) ??
      protectionPermission(on.timeline, on.simulationDate);
    const bno = current?.route === 'HONG_KONG_BNO' && !other;
    // A child born in the UK can settle without permission of their own
    // (SW 39.1(b)(ii)).
    const name =
      other ??
      (bno
        ? 'BN(O)'
        : nameIn(L, routeNames[current?.route ?? 'SKILLED_WORKER']));
    return {
      bno,
      route: other ? undefined : current?.route,
      // Only Skilled Worker has a period of 5 years and one of 10.
      name: residence?.startsWith('CL-SW-')
        ? L(`${name}（${years} 年）`, `${name} (${years} years)`)
        : name,
    };
  };
  /** A dated candidate as `otherRouteNote` reads it. */
  const filingRoute = (candidate: Candidate): FilingRoute => {
    const { rules, ctx: on = ctx } = candidate;
    const day = filingDay(candidate);
    return {
      candidate,
      ...nameOf(candidate),
      day,
      language: languageOf(candidate),
      level: () =>
        rules.some((rule) => rule.id === 'CL-ENGLISH')
          ? englishNeeded(on, day, languageRoute(candidate))
          : undefined,
      excepted: !languageRoute(candidate) && mayBeExcepted(on, day),
      unconfirmed: rules
        .filter((rule) => !isLanguage(rule) && rule.status === 'UNKNOWN')
        .map(({ id, title, principalNeeds }) =>
          DEPENDANT_RULES.includes(id) && candidate.principalAsks
            ? candidate.principalAsks
            : principalNeeds
              ? asked(principalNeeds)
              : title,
        ),
      open: openOn(candidate, day),
      settlesFirst: candidate.alsoTogether ? undefined : candidate.settlesFirst,
    };
  };
  // Dependants ask for the same few days again and again.
  const known = new Map<IsoDate, FilingRoute[]>();
  const routesFrom = (from: IsoDate) => {
    const found =
      known.get(from) ??
      assessCurrentLaw(contextOn(ctx, ruleList, from), ruleList).routes();
    known.set(from, found);
    return found;
  };
  // One recorded for later can be open before the first of these on which
  // nobody falls short.
  if (!ctx.projectedFrom && !atBest)
    candidates.push(
      ...recordedRoutes(
        ctx,
        ruleList,
        candidates,
        candidates
          .filter((c) => isOpen(c) && dueOf(c))
          .filter((c) => !isShort(c) && !lackedByPrincipal(c))
          .map((c) => dueOf(c)!)
          .sort()[0],
      ),
    );
  // A route known to fall short on English or Life in the UK on its date can
  // wait for the exemption at 65, and one for a partner or child for the
  // 15-year exception, on Hong Kong BN(O) or where the principal waits for 65:
  // the first day it is open from then on, as an assessment on that day finds
  // (contracts §23).
  const short = candidates.filter((c) => dueOf(c) && isShort(c));
  if (short.length && !ctx.projectedFrom) {
    // Every route open to the principal before that falls short.
    const principalWaits =
      !!theirDate &&
      !!theirWait &&
      ctx.principal!.applications!.every(
        ({ day, needs }) => day >= theirWait || needs,
      );
    // Or by the day on which both could apply if the principal did not settle
    // first.
    const together = withPrincipal?.togetherOn ?? '';
    // An exemption can be more than ten years away, but no later than the
    // latest route that does not fall short, which can be after a long trip,
    // or than that day, or than ten years after a principal who waits.
    const until = [
      ...candidates.map(
        (c) => (isOpen(c) && !short.includes(c) && dueOf(c)) || '',
      ),
      together,
      principalWaits
        ? addYears(theirWait, cl.values.longResidenceQualifyingYears.value)
        : '',
    ]
      .sort()
      .at(-1);
    const fifteenYears = fifteenYearsFrom(ctx, until);
    for (const exempt of [
      exemptAgeFrom(ctx, until),
      short.some((c) => isOnBno(c.ctx ?? ctx)) ||
      principalWaits ||
      (fifteenYears && fifteenYears <= together)
        ? fifteenYears
        : undefined,
    ]) {
      const from = exempt && nextKnownApplicationDate(ctx.timeline, exempt);
      const on = from ? contextOn(ctx, ruleList, from) : undefined;
      for (const later of on ? assessCurrentLaw(on, ruleList).routes() : []) {
        const { candidate, day } = later;
        const own = short.find((c) => sameRoute(c, candidate));
        if (own && dueOf(own)! < day && !lacksLanguage(later))
          candidates.push({
            ...candidate,
            applicationDate: day,
            waits: true,
            ...(own.recorded && { ctx: on, recorded: own.recorded }),
          });
      }
    }
  }
  // The child's own rule on the day of the return. English and Life in the UK
  // are read on that day as for any other date to come.
  let failedBack: RuleOutcome | undefined;
  for (const candidate of childBack ? candidates : []) {
    const today = candidate.rules.find((r) => CHILD_RULES.includes(r.id));
    if (!today || candidate.waits) continue;
    const [back] = rulesAtFiling([today.id], childBack!);
    if (back.status === 'FAIL') failedBack = back;
    Object.assign(candidate, {
      start: undefined,
      applicationDate: childBack,
      rules: candidate.rules.map((r) => (r === today ? back : r)),
    });
  }
  // A UK Ancestry holder's location is shown with CL-ANCESTRY-RESIDENCE-5Y
  // (UKA 10.2(d)) instead.
  const mayBeToday = location
    ? location.status === 'UNKNOWN' && !ctx.asIfAway
    : !!ancestry && mayBeHere;
  // Here themselves, on a day with a principal who leaves today: whether the
  // principal applied before leaving is just as open.
  const principalLocation =
    !location && !ctx.asIfAway && ctx.principal
      ? currentLawApplicationPresence({
          ...ctx,
          timeline: ctx.principal.timeline,
          principal: undefined,
        })
      : undefined;
  // Their days with that principal still to come.
  const joint =
    principalLocation?.status === 'UNKNOWN'
      ? candidates.filter(
          (c) => restsOnPrincipal(c) && (dueOf(c) ?? '') > ctx.simulationDate,
        )
      : [];
  const theirsMayBeToday = joint.length > 0;
  const principalReturnMissing =
    principalLocation?.status === 'UNKNOWN' &&
    !settledBy(ctx.principal!.timeline, ctx.simulationDate) &&
    ctx.principal!.timeline.absences.some(
      ({ from, to }) => from === ctx.simulationDate && !to,
    );
  // An issue with today's filing still allows a forecast on a known future day.
  const filingCandidates =
    location || mayBeToday || theirsMayBeToday
      ? candidates.flatMap((candidate) => {
          const date = dueOf(candidate);
          // Here themselves, they can still apply today on their own.
          if (!location && !mayBeToday && (!date || date <= ctx.simulationDate))
            return [candidate];
          if (!date || date <= ctx.simulationDate) return [];
          let checked = candidate;
          if (
            !(ctx.principal && restsOnPrincipal(candidate)) &&
            candidate.residence !== 'CL-SW-RESIDENCE-5Y' &&
            candidate.residence !== 'CL-SW-RESIDENCE-10Y'
          ) {
            // Residence has already checked presence on the filing date. Verify the
            // other rules on its effective grant, preserving today's displayed results.
            const ids = candidate.rules
              .map((r) => r.id)
              .filter((id) => id !== candidate.residence);
            const atFiling = rulesAtFiling(ids, date);
            checked = {
              ...candidate,
              rules:
                candidate.residence === 'CL-LR-RESIDENCE-10Y' ||
                candidate.residence === 'CL-ANCESTRY-RESIDENCE-5Y'
                  ? atFiling.map((rule) => languageAt(rule, candidate, date))
                  : atFiling,
            };
          } else if (location?.status !== 'FAIL') {
            // A dependant's joint date, or a Skilled Worker filing after the
            // trip that starts today: recheck English and Life in the UK on
            // that date, which can bring an age exemption (review33b-2).
            checked = {
              ...candidate,
              rules: candidate.rules.map((rule) =>
                languageAt(rule, candidate, date),
              ),
            };
          }
          // What the principal still needs does not hang on this trip.
          const open = checked.rules.some(
            (r) =>
              r.status === 'FAIL' ||
              (r.status === 'UNKNOWN' && !DEPENDANT_RULES.includes(r.id)),
          );
          return (mayBeToday || theirsMayBeToday) && open ? [] : [checked];
        })
      : candidates;
  const routes = (list = filingCandidates) =>
    list.filter((c) => dueOf(c) && isOpen(c)).map(filingRoute);
  // Known to fall short on those, a route still has a date: the day the rest
  // is met (contracts §23). Not where, with enough English, the result would
  // be for today: a later date on another route would hide it.
  const englishFirst = filingCandidates.some(
    (c) =>
      isOpen(c) && isShort(c) && !!dueOf(c) && dueOf(c)! <= ctx.simulationDate,
  );
  const canProject = (c: Candidate) =>
    isOpen(c) &&
    dueOf(c)! > ctx.simulationDate &&
    !(englishFirst && isShort(c));
  // A route on which nobody falls short comes first. Where that is only
  // because of an exemption by then, at 65 or after 15 years, it does so on
  // Hong Kong BN(O) alone, which needs less English than the other routes.
  const exemptByThen = (c: Candidate) =>
    c.rules.some((r) => r.id === 'CL-ENGLISH') &&
    (ageExempt(ctx.timeline, dueOf(c)!) ||
      (!languageRoute(c) && mayBeExcepted(c.ctx ?? ctx, dueOf(c)!)));
  const settles = filingCandidates.some(
    (c) =>
      canProject(c) &&
      !isShort(c) &&
      !lackedByPrincipal(c) &&
      (isOnBno(c.ctx ?? ctx) || !exemptByThen(c)),
  );
  const decision = decide(
    filingCandidates,
    ctx.simulationDate,
    canProject,
    (c) => settles && isShort(c),
  );
  // Today's location can be unknown even when a later filing is supported.
  // Keep that date and its route for simultaneous dependant applications.
  if (mayBeToday) decision.outcome = 'INSUFFICIENT_INFORMATION';
  const withPrincipalToday =
    theirsMayBeToday &&
    ['LIKELY_NOT_ELIGIBLE', 'INSUFFICIENT_INFORMATION'].includes(
      decision.outcome,
    );
  if (withPrincipalToday) decision.outcome = 'INSUFFICIENT_INFORMATION';
  const projected = decision.projectedCandidate;
  const date = decision.earliestDate;
  const assessedThen = (rule: RuleOutcome) => ({
    ...rule,
    explanation: L(
      `按预计申请日 ${date} 判断：${rule.explanation}`,
      `Assessed for the projected application on ${date}: ${rule.explanation}`,
    ),
  });
  const isPay = ({ id }: RuleOutcome) => SW_SALARY_RULES.includes(id);
  const tooLow = (rule: RuleOutcome) => isPay(rule) && rule.status === 'FAIL';
  // Skilled Worker settlement that would come no later, but for pay known to
  // be too low by then and not today: its checks give the reason.
  const [forPay] =
    decision.outcome === 'LIKELY_NOT_ELIGIBLE' && !rules.some(tooLow)
      ? candidates.filter(
          (c) => c.rules.some(tooLow) && (!date || dueOf(c)! <= date),
        )
      : [];
  // With the years complete already, today's pay can be what is in the way.
  const yearsComplete = rules.some(
    (r) => r.id === projected?.residence && r.status === 'PASS',
  );
  // A route that waits rests on its rules as on that day, and a Skilled Worker
  // filing on the salary of that day (CL-SW-FIVE-YEAR says so itself).
  const current = rules.map((rule) => {
    const then = projected?.rules.find((r) => r.id === rule.id);
    if (then && !isLanguage(rule) && (projected!.waits || isPay(rule))) {
      if (DEPENDANT_RULES.includes(rule.id)) return then;
      const shown = assessedThen(then);
      return isPay(rule) && yearsComplete && rule.status !== 'PASS'
        ? {
            ...shown,
            explanation:
              shown.explanation +
              L(
                `${ctx.simulationDate} 还没有满足或确认：${rule.explanation}`,
                ` Not yet met or confirmed on ${ctx.simulationDate}: ${rule.explanation}`,
              ),
          }
        : shown;
    }
    const low = isPay(rule) && forPay?.rules.find((r) => r.id === rule.id);
    if (!low) return rule;
    const { name, day } = filingRoute(forPay);
    return {
      ...low,
      explanation: L(
        `按${name}最早的申请日 ${day} 判断：${low.explanation}`,
        `Assessed for ${day}, the first day to apply as a ${name}: ${low.explanation}`,
      ),
    };
  });
  const shown =
    (partner || child) &&
    decision.decidedBy?.includes(partner ? 'CL-SW-PARTNER-5Y' : 'CL-SW-CHILD')
      ? showProjected(
          current,
          partner ? 'CL-SW-PARTNER-5Y' : 'CL-SW-CHILD',
          decision,
          L(
            `截至 ${ctx.simulationDate} 尚未满期。`,
            ` Not yet completed by ${ctx.simulationDate}.`,
          ),
        )
      : current;
  const assumptions = [
    clBaseAssumption(L),
    L(
      `适用 Appendix Continuous Residence 的路线可在合格居留期满前最多 ${cl.values.continuousResidenceReferenceDays.value} 天递交（CR 1.1(b)）。估算使用已申报的许可。申请日超出最后一段已录入许可时，假设合格许可连续续接，亦假设递交时满足其余条件。问卷没有决定日供计算。`,
      `For routes under Appendix Continuous Residence, you can apply up to ${cl.values.continuousResidenceReferenceDays.value} days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.`,
    ),
  ];
  // Where that day is the date given, it is said below.
  const adultDateGiven =
    decision.projectedCandidate?.residence === 'CL-HKBNO-RESIDENCE-5Y';
  for (const rule of adultChecks ?? []) {
    if (rule.status !== 'PASS' && !adultDateGiven)
      assumptions.push(
        L(
          `按成年后的候选日 ${afterMajority!.applicationDate} 核对：${rule.explanation}`,
          `On the prospective adult filing date of ${afterMajority!.applicationDate}: ${rule.explanation}`,
        ),
      );
  }
  if (failedBack) {
    assumptions.push(
      L(
        `按返英那天 ${childBack} 核对：${failedBack.explanation}`,
        `On the day of the return, ${childBack}: ${failedBack.explanation}`,
      ),
    );
  }
  if (lrLanguage[0].status !== english.status) {
    assumptions.push(
      L(
        `Long Residence 10 年路径的英语按 LR 13.1 单独核对，以模拟日期 ${ctx.simulationDate} 为准：${lrLanguage[0].explanation}`,
        `English for the 10-year Long Residence pathway is checked separately under LR 13.1, as of the simulation date, ${ctx.simulationDate}. ${lrLanguage[0].explanation}`,
      ),
    );
  }
  // A completed historic UK Ancestry period held back by its own English or
  // Life in the UK requirement (UKA 15.1–16.1).
  if (
    historicAncestry &&
    ancestry?.applicationDate &&
    !decision.decidedBy?.includes('CL-ANCESTRY-RESIDENCE-5Y')
  ) {
    // Checked on the filing date, which can follow a return to the UK.
    const filingDate = ancestry.applicationDate;
    const atFiling = [
      englishOn(english, filingDate, 'UK_ANCESTRY'),
      { ...kol, ...settlementKol(ctx, filingDate, 'UK_ANCESTRY') },
    ];
    for (const rule of atFiling.filter((r) => r.status !== 'PASS'))
      assumptions.push(
        L(
          `按此前的 UK Ancestry 许可定居时，以 ${filingDate} 为准：${rule.explanation}`,
          `For settlement on the previous UK Ancestry permission, as of ${filingDate}: ${rule.explanation}`,
        ),
      );
  }
  let selectedRules = shown;
  if (projected && date) {
    const projectedRules = projected.rules.map((rule) =>
      languageAt(rule, projected, date),
    );
    for (const rule of projectedRules.filter((r) => r.status !== 'PASS')) {
      assumptions.push(
        L(
          `预计申请日 ${date} 仍待满足或确认：${rule.explanation}`,
          `Still to be met or confirmed for the projected application on ${date}. ${rule.explanation}`,
        ),
      );
    }
    selectedRules = shown.map((rule) => {
      const projectedRule = projectedRules.find((r) => r.id === rule.id);
      // The joint date can be a later one than the rule gives on its own.
      if (projectedRule && rule.id === 'CL-HKBNO-DEPENDANT')
        return projectedRule;
      if (rule.id !== 'CL-ENGLISH' && rule.id !== 'CL-KOL') return rule;
      return projectedRule ? assessedThen(projectedRule) : rule;
    });
  } else if (decision.decidedBy?.includes('CL-ANCESTRY-RESIDENCE-5Y')) {
    selectedRules = shown.map(
      (rule) => ancestryLanguage.find((r) => r.id === rule.id) ?? rule,
    );
  } else if (decision.decidedBy?.includes('CL-LR-RESIDENCE-10Y')) {
    selectedRules = shown.map(
      (rule) => lrLanguage.find((r) => r.id === rule.id) ?? rule,
    );
  }
  // Shown as today's location, not as what it found.
  const awayToday = ({ id }: RuleOutcome) =>
    !!location &&
    id !== 'CL-LR-RESIDENCE-10Y' &&
    (candidates.some((c) => c.residence === id) ||
      DEPENDANT_RULES.includes(id));
  const displayed = location
    ? selectedRules.map((rule) => {
        if (!awayToday(rule)) return rule;
        return {
          ...rule,
          ...location,
          sources: [...rule.sources, ...location.sources],
          pendingDetails: undefined,
        };
      })
    : withPrincipalToday ||
        (principalReturnMissing &&
          decision.outcome === 'INSUFFICIENT_INFORMATION')
      ? selectedRules.map((rule) => {
          if (!DEPENDANT_RULES.includes(rule.id)) return rule;
          const returning =
            withPrincipalToday &&
            joint.some((c) => c.rules.some(({ id }) => id === rule.id));
          const noReturn =
            principalReturnMissing && !date && rule.status === 'UNKNOWN';
          if (!returning && !noReturn) return rule;
          const travel = L(
            `主申请人申报的行程无法确定其 ${ctx.simulationDate} 递交申请时是否在英国。`,
            `The principal applicant’s travel record does not establish whether they were in the UK when applying on ${ctx.simulationDate}.`,
          );
          const next = noReturn
            ? L(
                '请补填主申请人的返回日期。',
                'Enter the principal applicant’s return date.',
              )
            : date &&
              L(
                '如果主申请人已在出境前递交，预计日期可能更早。',
                'If the principal applicant applied before leaving, the projected date could be earlier.',
              );
          return {
            ...rule,
            status: 'UNKNOWN' as const,
            explanation: [
              travel,
              next,
              (!noReturn || ctx.principal!.lacks?.length) && rule.explanation,
            ]
              .filter(Boolean)
              .join(L('', ' ')),
            sources: [...rule.sources, ...principalLocation!.sources],
            pendingDetails: returning ? undefined : rule.pendingDetails,
          };
        })
      : selectedRules;
  const route = projected && filingRoute(projected);
  const otherRoutes = routes(filingCandidates.filter((c) => c !== projected));
  const notYet = decision.outcome === 'LIKELY_NOT_ELIGIBLE';
  // What the principal still needs, where a dependant's date rests on them.
  const theirs =
    projected && !projected.waits
      ? projected.principalNeeds?.(date!)
      : undefined;
  const onPrincipal =
    notYet &&
    principalNote(
      ctx,
      ruleList,
      route,
      otherRoutes,
      date === theirDate &&
        !!decision.decidedBy?.some((id) => DEPENDANT_RULES.includes(id)),
    );
  const note =
    route || notYet
      ? otherRouteNote(
          ctx,
          route,
          otherRoutes,
          onBno,
          routesFrom,
          !!theirs?.needs,
        )
      : undefined;
  // What the date itself takes gives way to an earlier day with the principal.
  const other = note?.onDate && !note.then && onPrincipal ? undefined : note;
  // CL-ENGLISH shows the Hong Kong BN(O) level unless another route decided;
  // the note can also be about BN(O).
  const restsOnBno =
    route?.bno ??
    (onBno &&
      (decision.decidedBy?.some((id) => id.startsWith('CL-HKBNO-')) ?? true));
  // Without a date to give, or with another route's, the first day it is open
  // as Hong Kong BN(O); none while a dependant's day is still to be settled.
  const bnoOpen = candidates.some(
    (c) =>
      c.rules.some((r) => r.id === 'CL-HKBNO-DEPENDANT') &&
      !dueOf(c) &&
      statusOf(c) !== 'FAIL',
  );
  const bnoDate =
    restsOnBno && date
      ? date
      : onBno && !bnoOpen
        ? routes(candidates)
            .filter((r) => r.bno)
            .map((r) => r.day)
            .sort()[0]
        : undefined;
  const reminder = [
    ...(restsOnBno ? [bnoDate ?? ctx.simulationDate] : []),
    ...(other?.routes ?? []).filter((r) => r.bno).map((r) => r.day),
  ]
    .map((day) => bnoB2Reminder(ctx, day))
    .find(Boolean);
  const settledFirst = withPrincipal?.takenAsSettledOn;
  // That the date itself takes the principal's English, and theirs with it.
  const onTheirs =
    theirs?.needs &&
    ifBothMeet(L, theirs.needs, route!, L(` ${date} `, `from ${date}`));
  // Without them the date would be read as the first there is.
  const undated = candidates.flatMap((c) => {
    const check = notYet && undecidedDay(c);
    const { name, bno } = nameOf(c);
    return check
      ? [{ route: L(bno ? ` ${name} ` : name, name), check, candidate: c }]
      : [];
  });
  // The first route that would have come before the date, or before one open but
  // for the English, if something known not to be met or the permissions and
  // trips recorded did not rule it out, with the checks that say why. Not where
  // that is the principal's English.
  const first = date ?? otherRoutes.map(({ day }) => day).sort()[0];
  const [lost] =
    !notYet || onPrincipal
      ? []
      : candidates.flatMap((candidate) => {
          const { residence, start, years } = candidate;
          const due = dueOf(candidate);
          const complete = due ?? (start && addYears(start, years));
          if (
            (due ? isOpen(candidate) : projected?.recorded) ||
            (first && complete && complete >= first) ||
            residence === 'CL-LR-RESIDENCE-10Y' ||
            undecidedDay(candidate)
          )
            return [];
          const failed = candidate.rules.filter(
            (r) => !isLanguage(r) && r.status === 'FAIL',
          );
          // Without a day for the Skilled Worker residence itself, the checks on
          // the day only repeat that.
          const worked =
            residence === 'CL-SW-RESIDENCE-10Y' ? swTenFiling : swFiling;
          const why =
            failed.length && (due || !worked)
              ? failed
              : rules.filter((r) => r.id === residence);
          return why.some(awayToday) ? [] : [{ candidate, why }];
        });
  // The checks of a route recorded for later, which is not held yet: of the one
  // the date rests on, of any that no date can be worked out for, and why
  // another is not open.
  const recordedChecks = [
    projected,
    ...undated.map(({ candidate }) => candidate),
    lost?.candidate,
  ].flatMap((c) =>
    (c?.recorded?.rules ?? [])
      .filter(
        ({ id }) =>
          c !== lost?.candidate || lost!.why.some((rule) => rule.id === id),
      )
      .map((rule) => {
        const then = c!.rules.find((r) => r.id === rule.id) ?? rule;
        if (
          c === projected &&
          ![c!.residence, ...DEPENDANT_RULES].includes(rule.id)
        )
          return assessedThen(then);
        const { from, route, theirs } = c!.recorded!;
        const name = nameIn(L, routeNames[route]);
        const today = displayed.find((r) => r.id === rule.id);
        return {
          ...then,
          status: then.status === 'UNKNOWN' ? then.status : ('FAIL' as const),
          explanation:
            L(
              `${theirs ? '主申请人' : '你'}登记的${spaced(name)}许可 ${from} 才开始，按那时判断：${then.explanation}`,
              `The ${name} permission ${theirs ? 'recorded for the principal applicant' : 'you recorded'} starts on ${from}; assessed as of that day: ${then.explanation}`,
            ) +
            (today
              ? L(
                  `按现在的许可判断：${today.explanation}`,
                  ` On your present permission: ${today.explanation}`,
                )
              : ''),
        };
      }),
  );
  const closing = longResidenceCloses(L);
  const checks = (
    recordedChecks.length
      ? ruleList.flatMap(
          ({ meta }) =>
            [...recordedChecks, ...displayed].find((r) => r.id === meta.id) ??
            [],
        )
      : displayed
  ).map((rule) =>
    rule.id === 'CL-LR-RESIDENCE-10Y' && decision.decidedBy?.includes(rule.id)
      ? {
          ...rule,
          sources: [...rule.sources, ...closing.sources],
          assumptions: [...(rule.assumptions ?? []), closing.assumption],
        }
      : rule,
  );
  // Without a route of their own to settle on, what that date takes comes first.
  const heldThen = episodeOn(
    (projected?.ctx ?? ctx).timeline,
    (projected?.ctx ?? ctx).simulationDate,
  );
  const byLongResidence =
    projected?.residence === 'CL-LR-RESIDENCE-10Y' &&
    !!heldThen &&
    isTemporary(heldThen.route);
  // How a sentence on one of these starts. Of permissions that can be on the
  // same route, it says which.
  const settling = (c: Candidate, about: RuleOutcome[]) => {
    const { name, bno } = nameOf(c);
    const joint = about.some(({ id }) => DEPENDANT_RULES.includes(id));
    const [zh, en] = c.recorded
      ? [recordedAs(L, c), `on ${recordedAs(L, c)}`]
      : [projected, ...undated.map((u) => u.candidate)].some((o) => o?.recorded)
        ? heldOtherwise(ctx.timeline, ctx.simulationDate) && joint
          ? [
              `主申请人现在的${name}许可`,
              `on the ${name} permission they hold now`,
            ]
          : [
              `现在的${bno ? ' BN(O) ' : name}许可`,
              `on your present ${name} permission`,
            ]
        : [
            `${bno ? ' BN(O) ' : name}${name.endsWith('）') ? '' : '路线'}`,
            `under ${name}`,
          ];
    return L(
      `按${zh}${joint ? '随主申请人' : ''}定居`,
      `settling ${joint ? 'with the principal applicant ' : ''}${en}`,
    );
  };
  const theirUndated =
    notYet &&
    date &&
    !undated.length &&
    ctx.principal &&
    !settledBy(ctx.principal.timeline, ctx.simulationDate) &&
    candidates.some((c) =>
      c.rules.some((r) => DEPENDANT_RULES.includes(r.id)),
    ) &&
    ctx.principal.undated;
  const summary = [
    settledFirst &&
      (decision.decidedBy?.some((id) => DEPENDANT_RULES.includes(id)) ??
        true) &&
      takenAsSettledNote(
        L,
        settledFirst,
        gtDependant
          ? 'GT 27.1(b)'
          : familyChild
            ? 'SETF 12.1(b)'
            : 'SW 39.1(b)',
      ),
    projected?.recorded &&
      L(
        `这个日期按${recordedAs(L, projected)}推算。`,
        `This date rests on ${recordedAs(L, projected)}.`,
      ),
    byLongResidence &&
      L(
        `${projected.recorded ? '' : '这个日期'}按长居推算：到 ${date} 要一直有合法许可、中间不断开${
          heldOnEarlierGrant(ctx.timeline, date!)
            ? `。那天的签证是 ${cl.values.longResidenceCurrentRouteGrantedFrom.value} 以前获批的，不用在上面满 ${cl.values.longResidenceCurrentRouteMonths.value} 个月（LR 11.4）`
            : `，递交那天在当时的签证上满 ${cl.values.longResidenceCurrentRouteMonths.value} 个月`
        }。政府已宣布改革后取消长居路线，还没有公布从哪天起。`,
        `${projected.recorded ? 'It' : 'This date'} is projected under Long Residence: you need lawful permission throughout until ${date}, without a break${
          heldOnEarlierGrant(ctx.timeline, date!)
            ? `. The visa held that day was granted before ${cl.values.longResidenceCurrentRouteGrantedFrom.value}, so ${cl.values.longResidenceCurrentRouteMonths.value} months on it are not needed (LR 11.4)`
            : `, and ${cl.values.longResidenceCurrentRouteMonths.value} months on the visa held on the day you apply`
        }. The government has announced that the reform will close that route and has not said from when.`,
      ),
    // Next to the level it is about, not after an exemption from it.
    ...(other?.then
      ? other.onDate && onTheirs
        ? [onTheirs, reminder, other.then, onPrincipal]
        : [other.text, reminder, other.then, onPrincipal || onTheirs]
      : [other?.text, onPrincipal || onTheirs, reminder]),
    // They can also wait for the exemption, as their own result says.
    onTheirs &&
      theirWait &&
      L(
        `主申请人等到 ${theirWait} 再递交的话，已满 ${cl.values.settlementExemptionAge.value} 岁，免英语和 Life in the UK。`,
        `If the principal applicant waits until ${theirWait} to apply, they will be ${cl.values.settlementExemptionAge.value} or over and exempt from English and Life in the UK.`,
      ),
    ...undated.map(({ check, candidate }) =>
      L(
        `${settling(candidate, [check])}，还排不出日期，原因见「${check.title}」一项。`,
        `No date can be worked out yet for ${settling(candidate, [check])}; see “${check.title}” for why.`,
      ),
    ),
    lost &&
      L(
        `${settling(lost.candidate, lost.why)}，条件不满足，原因见${titlesOf(lost.why, L)}${lost.why.length > 1 ? '两项' : '一项'}。`,
        `The requirements for ${settling(lost.candidate, lost.why)} are not met; see ${titlesOf(lost.why, L)} for why.`,
      ),
    theirUndated &&
      L(
        `主申请人按${theirUndated}路线定居，还排不出日期；补齐主申请人的信息以后，你随主申请人定居的日期可能更早。`,
        `No date can be worked out yet for the principal applicant settling under ${theirUndated}; with their details complete, you may be able to settle with them earlier.`,
      ),
  ]
    .filter(Boolean)
    .join(L('', ' '));
  const assessment = {
    ...toAssessment(
      decision,
      checks,
      assumptions,
      L,
      route && lacksLanguage(route) ? needsOf(L, route) : undefined,
    ),
    ...(summary && { summary }),
  };
  // Today, with something else left to confirm, English would not give a date.
  const [held] = notYet
    ? otherRoutes
        .filter(
          (r) =>
            lacksLanguage(r) &&
            (!date || r.day < date) &&
            (r.day > ctx.simulationDate || !r.unconfirmed.length),
        )
        .sort(byDay)
    : [];
  const [today] =
    notYet || date
      ? []
      : routes()
          .filter((r) => r.day === ctx.simulationDate && !lacksLanguage(r))
          .sort((a, b) => a.open.length - b.open.length);
  const could = (r: FilingRoute): PrincipalShort => ({
    law: {
      ...assessment,
      outcome:
        r.day === ctx.simulationDate
          ? 'LIKELY_ELIGIBLE'
          : 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: r.candidate.years,
      earliestDate: r.day,
      decidedBy: basisOf(r.candidate),
    },
    application: applicationOf(L, r),
  });
  // Without a date, the route with the least that has failed, then with the
  // least open; the residence itself only where nothing else is missing.
  const [closest] = date
    ? []
    : candidates
        .filter((c) => !c.recorded)
        .map((c) => ({
          open: openOn(c, ctx.simulationDate),
          residence: rules.filter(
            (r) => r.id === c.residence && r.status !== 'PASS',
          ),
        }))
        .sort((a, b) => {
          const [x, y] = [a, b].map(({ open, residence }) => {
            const all = [...open, ...residence];
            return [
              all.filter((r) => r.status === 'FAIL').length,
              all.length,
            ] as const;
          });
          return x[0] - y[0] || x[1] - y[1];
        });
  return {
    assessment,
    // A dependant's date can rest on the principal settling first.
    principalSettles:
      !settledFirst &&
      projected &&
      decision.decidedBy?.some((id) => DEPENDANT_RULES.includes(id))
        ? projected.settlesFirst
        : undefined,
    forDependants: {
      applications: routes().map((r) => applicationOf(L, r)),
      short: held && could(held),
      waiting: today && could(today),
      openOn: (residence, day) => {
        // One that waits has its rules as on its own day.
        const own = filingCandidates
          .filter((c) => c.residence === residence && dueOf(c)! <= day)
          .sort((a, b) => dueOf(a)!.localeCompare(dueOf(b)!))
          .at(-1);
        return own
          ? applicationOf(L, filingRoute({ ...own, applicationDate: day }))
          : { open: [] };
      },
      applicationsFrom: (day) =>
        routesFrom(day).map((r) => applicationOf(L, r)),
      lacks: closest?.open.length
        ? closest.open
        : location?.status === 'UNKNOWN' &&
            ctx.timeline.absences.some(
              ({ from, to }) => from === ctx.simulationDate && !to,
            )
          ? undefined
          : closest?.residence,
      undated: undated.find((u) => !u.candidate.recorded)?.route,
    },
    routes,
    candidates: filingCandidates,
    rules,
    bnoDate,
  };
}

/** What turns on the permission held, for the reform. */
const ES_PERMISSION_RULES: RuleId[] = [
  'ES-ROUTE-GROUP',
  'ES-RESIDENCE',
  'ES-DEPENDANT-PATHWAY',
];

/**
 * Whether the principal's result of `day` still holds on the day of the context:
 * not once their time counts apart, nor with another route or a gap recorded
 * for after they could first apply, as they had not settled by then.
 */
function principalKeeps(
  { principal, simulationDate }: RuleContext,
  day: IsoDate,
): boolean {
  const { timeline, result } = principal!;
  const { earliestDate, pathwayCompletionDate } =
    result.byRuleSet['earned-settlement-2026-11'] ?? {};
  const first = earliestDate ?? pathwayCompletionDate ?? day;
  const held = episodeOn(timeline, first);
  return (
    esSameBasisOn(timeline, day, simulationDate) &&
    permissionChanges(timeline)
      .filter((change) => change > first && change <= simulationDate)
      .map((change) => episodeOn(timeline, change))
      .every((then) =>
        (['route', 'role', 'familyPermission', 'socCode'] as const).every(
          (key) => then?.[key] === held?.[key],
        ),
      )
  );
}

/** `ctx` on a later `date`, with the principal assessed anew where that differs. */
function earnedOnLater(
  ctx: RuleContext,
  ruleList: Rule[],
  date: IsoDate,
): RuleContext {
  const then = onLater(ctx, date);
  const { principal, locale } = then;
  if (!principal || principalKeeps(then, ctx.simulationDate)) return then;
  const { timeline, result } = principal;
  return {
    ...then,
    principal: {
      ...principal,
      result: {
        ...result,
        byRuleSet: {
          ...result.byRuleSet,
          'earned-settlement-2026-11': earnedSettlement(
            { timeline, simulationDate: date, locale },
            knownSoFar({ ...ctx, timeline: ctx.principal!.timeline }, ruleList),
          ),
        },
      },
    },
  };
}

/** The reform's assessment, also by permission recorded for later. */
const earnedSettlement = (
  ctx: RuleContext,
  ruleList: Rule[],
  filingDate?: IsoDate,
) =>
  onLaterBasis(
    ctx,
    ruleList,
    assessEarnedSettlement(ctx, ruleList, filingDate),
  );

/**
 * `now` is the reform's assessment by the permission held. By one recorded for
 * later they can be a dependant, or no longer be one, or be on a route whose
 * time counts apart, and so can the principal: then the assessment on the day
 * it starts, if that gives the first date. Without any, what leaves that one
 * open (contracts §23).
 */
function onLaterBasis(
  ctx: RuleContext,
  ruleList: Rule[],
  now: SettlementAssessment,
): SettlementAssessment {
  const { timeline, simulationDate, principal } = ctx;
  // Something can still be confirmed for today, unless they are not here yet.
  if (
    now.outcome !== 'LIKELY_NOT_ELIGIBLE' &&
    timeline.episodes.some((e) => e.validFrom <= simulationDate)
  )
    return now;
  const L = textFor(ctx);
  const later = permissionChanges(timeline, principal?.timeline).flatMap(
    (from) => {
      if (from <= simulationDate) return [];
      const on = onLater(ctx, from);
      const held = episodeOn(on.timeline, from);
      const theirs =
        held?.role === 'DEPENDANT' && on.principal
          ? episodeOn(on.principal.timeline, from)
          : undefined;
      const mine =
        held && !esSameBasisOn(on.timeline, simulationDate, from)
          ? held
          : undefined;
      const other =
        theirs && !principalKeeps(on, simulationDate) ? theirs : undefined;
      if (
        !held ||
        (!mine && !other) ||
        ![held, theirs].some((e) => e?.validFrom === from) ||
        // No settlement by it here, or not assessed: with a refugee (PD-067).
        groupsOf(esRouteOn(on.timeline, from)!).some((group) =>
          ['NOT_COUNTING', 'OUTSIDE_FRAMEWORK'].includes(group),
        ) ||
        (held.role === 'DEPENDANT' && esProtectionRouteOn(on.timeline, from))
      )
        return [];
      const assessed = earnedOnLater(ctx, ruleList, from);
      const then = assessEarnedSettlement(assessed, knownSoFar(ctx, ruleList));
      // What leaves it without a day: no years to go by from the principal,
      // unless that is said for today already, or something on their own
      // permission to confirm first.
      const statusIn = (list: RuleOutcome[]) =>
        list.find(({ id }) => id === 'ES-DEPENDANT-PATHWAY')?.status;
      const open =
        held.role === 'DEPENDANT' && !esDependantSettlement(assessed)
          ? (statusIn(then.rules) === 'UNKNOWN' ||
              statusIn(now.rules) !== 'FAIL') &&
            'ES-DEPENDANT-PATHWAY'
          : then.rules.find(
              ({ id, status }) =>
                id !== 'ES-DEPENDANT-PATHWAY' &&
                ES_PERMISSION_RULES.includes(id) &&
                status === 'UNKNOWN',
            )?.id;
      const date =
        then.earliestDate ??
        then.pathwayCompletionDate ??
        // Complete by then, with something else to confirm.
        (open || then.outcome === 'LIKELY_NOT_ELIGIBLE' ? undefined : from);
      const nameOf = ({ route }: ImmigrationEpisode) =>
        nameIn(L, routeNames[route]);
      const starts = (e: ImmigrationEpisode) =>
        e === held
          ? L(
              `你登记的${spaced(nameOf(e))}许可 ${e.validFrom} 才开始，按那时判断：`,
              `The ${nameOf(e)} permission you recorded starts on ${e.validFrom}; assessed as of that day: `,
            )
          : L(
              `主申请人登记的${spaced(nameOf(e))}许可 ${e.validFrom} 才开始，按那时判断：`,
              `The ${nameOf(e)} permission recorded for the principal applicant starts on ${e.validFrom}; assessed as of that day: `,
            );
      const together =
        mine &&
        mine.route === theirs?.route &&
        mine.validFrom === theirs.validFrom;
      // The one that waits for that permission.
      const key = then.rules.some(({ id }) => id === 'ES-DEPENDANT-PATHWAY')
        ? 'ES-DEPENDANT-PATHWAY'
        : 'ES-RESIDENCE';
      const rules = then.rules.map((rule) => {
        const today = now.rules.find(({ id }) => id === rule.id);
        if (
          !ES_PERMISSION_RULES.includes(rule.id) ||
          (rule.id !== key && today?.explanation === rule.explanation)
        )
          return rule;
        const waits = rule.id === key;
        // What turns on their own permission alone stays as it is.
        if (!waits && !mine) return today ?? rule;
        const met = today?.status === 'PASS';
        return {
          ...rule,
          ...(rule.status === 'PASS' &&
            (waits || !met) && { status: 'FAIL' as const }),
          explanation: [
            starts(waits && other && held.validFrom !== from ? other : held) +
              rule.explanation,
            // Why this is not the principal's own result for today.
            waits &&
              other &&
              other.validFrom !== from &&
              L(
                `主申请人 ${other.validFrom} 起持${spaced(nameOf(other))}许可，这里按那时的路线算。`,
                `The principal applicant holds ${nameOf(other)} permission from ${other.validFrom}; this goes by the route held then.`,
              ),
            today &&
              !met &&
              L(
                `按现在的许可判断：${today.explanation}`,
                `On your present permission: ${today.explanation}`,
              ),
          ]
            .filter(Boolean)
            .join(L('', ' ')),
        };
      });
      const recorded = [
        mine &&
          L(
            `你登记的 ${mine.validFrom} 起的${spaced(nameOf(mine))}许可`,
            `the ${nameOf(mine)} permission you recorded from ${mine.validFrom}`,
          ),
        other &&
          !together &&
          L(
            `主申请人登记的 ${other.validFrom} 起的${spaced(nameOf(other))}许可`,
            `the ${nameOf(other)} permission recorded for the principal applicant from ${other.validFrom}`,
          ),
      ]
        .filter(Boolean)
        .join(L('、', ' and '));
      return [{ recorded, then: { ...then, rules }, open, date }];
    },
  );
  const own = now.earliestDate ?? now.pathwayCompletionDate;
  const [first] = later
    .filter(({ date }) => date && (!own || date < own))
    .sort((a, b) => a.date!.localeCompare(b.date!));
  if (first) {
    const { recorded, then, date } = first;
    return {
      ...then,
      outcome: 'LIKELY_NOT_ELIGIBLE',
      ...(!then.pathwayCompletionDate && { earliestDate: date }),
      summary: L(
        `这个日期按${recorded}推算。`,
        `This date rests on ${recorded}.`,
      ),
    };
  }
  if (own) return now;
  const undecided = later.find(({ open }) => open);
  if (!undecided) {
    // Today's checks do not show that the earnings stay below the minimum.
    const [short] = later.flatMap(({ recorded, then }) =>
      then.rules
        .filter(
          ({ id, status }) => id === 'ES-EARNINGS-10Y' && status === 'FAIL',
        )
        .map(({ title }) => ({ recorded, title })),
    );
    const income = lastIncome(timeline, simulationDate);
    const given = income && earningsGiven(L, income);
    return short
      ? {
          ...now,
          summary: L(
            `按${short.recorded}也没有日期：${given ? `以后各税年的收入按 ${income.taxYear} 税年推算（${given}），` : ''}不满足「${short.title}」。收入变了，结果也会变。`,
            `There is no date on ${short.recorded} either: ${given ? `with earnings in later tax years taken as those of ${income.taxYear} (${given}), ` : ''}“${short.title}” is not met. If the earnings change, so does the result.`,
          ),
        }
      : now;
  }
  const { recorded, then, open } = undecided;
  const rule = then.rules.find(({ id }) => id === open)!;
  return {
    ...now,
    rules: [...now.rules.filter(({ id }) => id !== open), rule],
    summary: L(
      `按${recorded}，还排不出日期，原因见「${rule.title}」一项。`,
      `No date can be worked out yet on ${recorded}; see “${rule.title}” for why.`,
    ),
  };
}

/**
 * Where the reform gives no date, that a route recorded for later is outside its
 * framework (SRC-001 p25–p26, ES-ROUTE-GROUP): from then on this column is not
 * the one to look at (contracts §23).
 */
function outsideFrameworkLater(
  ctx: RuleContext,
  { earliestDate, pathwayCompletionDate }: SettlementAssessment,
  bnoDate?: IsoDate,
): string | undefined {
  const { timeline, simulationDate } = ctx;
  const next = permissionChanges(timeline).find((day) => {
    const route = day > simulationDate && esRouteOn(timeline, day);
    return route && groupsOf(route).includes('OUTSIDE_FRAMEWORK');
  });
  if (!next || earliestDate || pathwayCompletionDate) return undefined;
  const L = textFor(ctx);
  const route = esRouteOn(timeline, next)!;
  const name = nameIn(L, routeNames[route]);
  return (
    L(
      `你登记的 ${next} 起的${spaced(name)}许可不在改革框架内：换过去以后仍按这条路线现有的安排定居，不适用这一栏的年限和收入要求。`,
      `The ${name} permission you recorded from ${next} is outside the reform: once you hold it, you settle under the existing arrangements for that route, and the periods and income requirements in this column do not apply.`,
    ) +
    (route === 'HONG_KONG_BNO' && bnoDate
      ? L(
          `按 BN(O) 推算，最早是 ${bnoDate}，那时还要满足那条路线的其他条件。`,
          ` On Hong Kong BN(O) the earliest day is ${bnoDate}, when the other requirements of that route must be met too.`,
        )
      : '')
  );
}

/**
 * The day current law gives for settlement as Hong Kong BN(O): now, or the first
 * on such permission recorded for later (contracts §23).
 */
export function bnoFilingDate(
  rules: Rule[],
  ctx: RuleContext,
): IsoDate | undefined {
  const { timeline, simulationDate } = ctx;
  const onBno = (day: IsoDate) =>
    episodeOn(timeline, day)?.route === 'HONG_KONG_BNO';
  if (onBno(simulationDate)) return assessCurrentLaw(ctx, rules).bnoDate;
  return permissionChanges(timeline)
    .filter((day) => day > simulationDate && onBno(day))
    .flatMap(
      (day) =>
        assessCurrentLaw(contextOn(ctx, rules, day), rules).bnoDate ?? [],
    )
    .sort()[0];
}

/**
 * Where the reform gives no date, that time on the permission held, or on one
 * recorded for later, does not count for it (SRC-001 p24), and that the date
 * under current law rests on Long Residence, which is to close (p23).
 */
function notCounting(
  ctx: RuleContext,
  { earliestDate, pathwayCompletionDate, outcome }: SettlementAssessment,
  onLongResidence: () => boolean,
): string | undefined {
  const { timeline, simulationDate } = ctx;
  const started = timeline.episodes.some((e) => e.validFrom <= simulationDate);
  // Not where something is still to be filled in or confirmed for today.
  if (
    earliestDate ||
    pathwayCompletionDate ||
    (started && outcome !== 'LIKELY_NOT_ELIGIBLE')
  )
    return undefined;
  const from = [simulationDate, ...permissionChanges(timeline)].find((day) => {
    const route = day >= simulationDate && esRouteOn(timeline, day);
    return route && groupsOf(route).includes('NOT_COUNTING');
  });
  if (!from) return undefined;
  const L = textFor(ctx);
  const name = nameIn(L, routeNames[episodeOn(timeline, from)!.route]);
  const worker = nameIn(L, routeNames.SKILLED_WORKER);
  return (
    (from === simulationDate
      ? L(
          `${name}许可的时间在改革后不计入定居，所以这一栏没有日期：换到计入的签证（例如${spaced(worker)}）以后，才从那天起算。`,
          `Time on ${name} permission does not count towards settlement after the reform, so this column has no date: the count only starts on the day of a switch to a visa that counts, such as ${worker}.`,
        )
      : L(
          `你登记的 ${from} 起的${spaced(name)}许可在改革后不计入定居${started ? '，本工具按合格期在那天断开来算' : ''}：换到计入的签证（例如${spaced(worker)}）以后，才从那天起算。`,
          `Time on the ${name} permission you recorded from ${from} does not count towards settlement after the reform${started ? ', and this tool takes the qualifying period as broken off then' : ''}: the count only starts on the day of a switch to a visa that counts, such as ${worker}.`,
        )) +
    (onLongResidence()
      ? L(
          '现行法律一栏的日期靠的是长居路线，改革会取消这条路线。',
          ' The date in the current law column rests on the Long Residence route, which the reform will close.',
        )
      : '')
  );
}

/**
 * That settling with a main applicant, on a permission recorded for later than
 * today and before `date`, is not projected: without their details, or where
 * they need a review.
 */
function withPrincipalLater(
  ctx: RuleContext,
  date?: IsoDate,
): string | undefined {
  const { timeline, simulationDate, principal } = ctx;
  const later = permissionWithPrincipal(timeline, simulationDate);
  if (
    !later ||
    !DEPENDANT_ROUTES.includes(later.route) ||
    later.validFrom <= simulationDate ||
    (date && later.validFrom >= date) ||
    (principal && !principalStopped(ctx))
  )
    return undefined;
  const L = textFor(ctx);
  const name = nameIn(L, routeNames[later.route]);
  return principal
    ? L(
        `按你登记的 ${later.validFrom} 起的${spaced(name)}许可随主申请人定居，这里没有推算：主申请人的情况要先由受监管的移民顾问判断。`,
        `Settling with the main applicant on the ${name} permission you recorded from ${later.validFrom} is not projected here: a regulated immigration adviser has to look at their circumstances first.`,
      )
    : L(
        `按你登记的 ${later.validFrom} 起的${spaced(name)}许可随主申请人定居，填写主申请人的信息后才能推算。`,
        `Settling with the main applicant on the ${name} permission you recorded from ${later.validFrom} can only be projected once their details are filled in.`,
      );
}

/**
 * Assesses `rules` the way rule sets of this `kind` are aggregated (contracts
 * §13.2). `filingDate`: for Hong Kong BN(O), its `bnoFilingDate`.
 */
export function assess(
  kind: RuleSet['kind'],
  rules: Rule[],
  ctx: RuleContext,
  filingDate?: IsoDate,
  onLongResidence = () => false,
): Pick<CurrentLaw, 'assessment' | 'principalSettles' | 'forDependants'> {
  if (kind !== 'ANNOUNCED') {
    const law = assessCurrentLaw(ctx, rules);
    const { assessment } = law;
    const note = withPrincipalLater(ctx, assessment.earliestDate);
    const formerChild = formerFamilyChildAssumption(ctx);
    return note || formerChild
      ? {
          ...law,
          assessment: {
            ...assessment,
            ...(note && {
              summary: [assessment.summary, note]
                .filter(Boolean)
                .join(textFor(ctx)('', ' ')),
            }),
            ...(formerChild && {
              assumptions: [...assessment.assumptions, formerChild],
            }),
          },
        }
      : law;
  }
  const assessment = earnedSettlement(ctx, rules, filingDate);
  const summary = [
    notCounting(ctx, assessment, onLongResidence),
    assessment.summary,
    outsideFrameworkLater(ctx, assessment, filingDate),
  ]
    .filter(Boolean)
    .join(textFor(ctx)('', ' '));
  return { assessment: { ...assessment, ...(summary && { summary }) } };
}
