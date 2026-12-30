import {
  earnedSettlement2026_11 as es,
  PARAMETERS,
  RULE_SET_IDS,
} from '@uk-immigration/policy-data';
import type { RuleSetId } from '@uk-immigration/policy-data';
import {
  assess,
  bnoFilingDate,
  withHeldPrincipal,
  withSettling,
} from './aggregate';
import { addDays } from './dates';
import { withAskedFiveYear } from './rules/current-law/skilled-worker';
import { adultIllegalEntry, bnoCriminalityText } from './rules/es-requirements';
import { renewedCards } from './pilot';
import {
  episodeOn,
  finalGrant,
  notePlanned,
  replaceSuperseded,
  settledBy,
} from './residence';
import {
  esCurrentGroup,
  esRouteOn,
  legacyUkrsArrival,
  outsideFrameworkRequirementsText,
} from './rules/es-residence';
import { textFor } from './rule';
import { RULES } from './rules';
import { LR_EXCLUDED } from './rules/current-law/long-residence';
import {
  hasSettledSkilledWorkerPartner,
  onPrincipalsRoute,
  permissionWithPrincipal,
  settlesWithPrincipal,
  usesSkilledWorkerChildBirth,
} from './rules/current-law/shared';
import type {
  Absence,
  ForDependants,
  IsoDate,
  PersonTimeline,
  RuleContext,
  RuleSet,
  RuleSetRegistry,
  SimulationRequest,
  SimulationResult,
} from './types';

export const RULE_SETS: Record<RuleSetId, RuleSet> = {
  'current-law-2026-11': {
    id: 'current-law-2026-11',
    kind: 'LAW',
    status: 'CURRENT_LAW',
    sources: [{ srcId: 'SRC-004', locator: 'Appendix Skilled Worker' }],
  },
  'earned-settlement-2026-11': {
    id: 'earned-settlement-2026-11',
    kind: 'ANNOUNCED',
    status: 'ANNOUNCED_NOT_IN_FORCE',
    sources: [{ srcId: 'SRC-001', locator: 'p46' }],
  },
};

type ShortCircuit = NonNullable<SimulationResult['shortCircuit']>;

/** The latest `asOf` of these rule sets' parameter files, skipping any without one. */
const latestAsOf = (ids: readonly RuleSetId[]) =>
  ids
    .flatMap((id) => PARAMETERS[id]?.asOf ?? [])
    .sort()
    .at(-1);

function shortCircuitOf(ctx: RuleContext): ShortCircuit | undefined {
  const { timeline, simulationDate } = ctx;
  const L = textFor(ctx);
  if (timeline.criminalRecord.length > 0) {
    if (esRouteOn(timeline, simulationDate) === 'HONG_KONG_BNO') {
      return {
        reason: 'CRIMINALITY',
        message: L(
          `申报了犯罪记录。${bnoCriminalityText(L)}新要求生效前，现行规则按 Part Suitability 的具体情形判断。请咨询受监管的移民顾问。`,
          `A criminal record has been declared. ${bnoCriminalityText(L)} Before the new requirement takes effect, the outcome depends on the circumstances under Part Suitability of the current rules. Please seek advice from a regulated immigration adviser.`,
        ),
      };
    }
    return {
      reason: 'CRIMINALITY',
      message: L(
        '申报了犯罪记录。Earned Settlement 公布的一般标准是：英国境内的成年犯罪记录会导致拒绝；海外定罪须核对有关行为在英国是否也构成犯罪，法律体系有差异时保留酌情处理。未成年时的犯罪也按个案酌情处理（SRC-001 p12、PD-017）。现行规则按 Part Suitability 的具体情形判断，请咨询受监管的移民顾问。',
        'A criminal record has been declared. Under the announced general Earned Settlement standard, an adult criminal record in the UK leads to refusal. Overseas convictions depend on whether the conduct is also an offence in the UK, with discretion for differences between legal systems. Offences committed as a minor can also be considered on a discretionary basis (SRC-001 p12, PD-017). Under the current rules, the outcome depends on the circumstances under Part Suitability. Please seek advice from a regulated immigration adviser.',
      ),
    };
  }
  const group = esCurrentGroup(timeline, simulationDate);
  // On a protection route illegal entry adds 10 years (Table 2, p48) and is
  // assessed; elsewhere its consequence is inconsistent (PD-044). Legacy Safe
  // and Legal Routes are protection routes under current law: they fall
  // through to OUTSIDE_FRAMEWORK, which stops only Earned Settlement (§16.3).
  if (
    adultIllegalEntry(timeline) &&
    group !== 'PROTECTION' &&
    esRouteOn(timeline, simulationDate) !== 'LEGACY_SAFE_AND_LEGAL'
  ) {
    return {
      reason: 'IMMIGRATION_BREACH',
      message: L(
        `申报了成年后的非法入境。Earned Settlement 对非法入境的后果前后说法不一（${es.values.pathwayYears20.value} 年路径或额外加 ${es.values.illegalEntryAdditionalYears.value} 年，PD-044），现行规则下也可能涉及拒绝理由；本工具不作结论，请咨询受监管的移民顾问。`,
        `Illegal entry as an adult has been declared. Earned Settlement is inconsistent about its consequences (the ${es.values.pathwayYears20.value}-year pathway, or an extra ${es.values.illegalEntryAdditionalYears.value} years; PD-044), and under the current rules it may also be a ground for refusal. This tool does not reach a conclusion: please seek advice from a regulated immigration adviser.`,
      ),
    };
  }
  // Chapter 7 and Table 2 do not cover refugees' dependants (PD-067).
  if (
    group === 'PROTECTION' &&
    episodeOn(timeline, simulationDate)?.role === 'DEPENDANT'
  ) {
    return {
      reason: 'PROTECTION',
      message: L(
        '当前以 dependant 身份持保护类路线许可。Earned Settlement 的难民定居路径（SRC-001 Chapter 7、Table 2）没有说明难民的 dependant 如何定居（PD-067），本工具不作结论，请咨询受监管的移民顾问。',
        'The current permission is on a protection route as a dependant. The Earned Settlement refugee pathways (SRC-001 Chapter 7, Table 2) do not say how refugees’ dependants settle (PD-067). This tool does not reach a conclusion: please seek advice from a regulated immigration adviser.',
      ),
    };
  }
  if (group === 'OUTSIDE_FRAMEWORK') {
    return {
      reason: 'OUTSIDE_FRAMEWORK',
      // A UK Resettlement Scheme arrival before 2027-04-06 is Legacy Safe and
      // Legal; its English level is inconsistent (PD-045).
      message: legacyUkrsArrival(timeline, simulationDate)
        ? L(
            '当前路线属 Legacy Safe and Legal Routes（2027-04-06 前经 UK Resettlement Scheme 抵达），不在 Earned Settlement 框架内，继续按该群体现有的定居安排（SRC-001 p25–p26）；强化的犯罪记录要求仍适用。英语等级原文不一致（PD-045）：框架外群体一般须 B2（p25–p26），第 7 章又说 UK Resettlement Scheme 难民只需 A2（p37、p39）。',
            'The current route is a Legacy Safe and Legal Route (arrival through the UK Resettlement Scheme before 2027-04-06), outside the Earned Settlement framework, and keeps the existing settlement arrangements for that group (SRC-001 p25–p26). The strengthened criminality requirements still apply. The English level is inconsistent (PD-045): groups outside the framework generally need B2 (p25–p26), while Chapter 7 says UK Resettlement Scheme refugees only need A2 (p37, p39).',
          )
        : L(
            '当前路线不在 Earned Settlement 框架内，继续按该群体现有的定居安排（SRC-001 p25–p26）。',
            'The current route is outside the Earned Settlement framework and keeps the existing settlement arrangements for that group (SRC-001 p25–p26). ',
          ) +
          outsideFrameworkRequirementsText(
            esRouteOn(timeline, simulationDate),
            L,
          ),
    };
  }
  return undefined;
}

/** `registry` defaults to the production rule sets; tests pass their own (contracts §13.3). */
export const evaluate = (
  request: SimulationRequest,
  registry: RuleSetRegistry = { ruleSets: RULE_SETS, rules: RULES },
): SimulationResult => assessAll(request, registry).result;

/** Whoever leaves on that date, with a day to be back, as leaving a day later. */
function leavingLater(request: SimulationRequest): SimulationRequest {
  const { timeline, principal, simulationDate } = request;
  const on = (person: PersonTimeline): PersonTimeline => ({
    ...person,
    absences: person.absences.map((trip) =>
      leavesOn(trip, simulationDate)
        ? { ...trip, from: addDays(simulationDate, 1) }
        : trip,
    ),
  });
  return {
    ...request,
    timeline: on(timeline),
    ...(principal && { principal: on(principal) }),
  };
}

const leavesOn = ({ from, to }: Absence, date: IsoDate) =>
  from === date && to > date;

/** `away`: for a dependant who could not have applied before they both leave. */
function assessAll(
  request: SimulationRequest,
  registry: RuleSetRegistry,
  away = false,
): { result: SimulationResult } & ForDependants {
  const ids =
    request.ruleSetIds ?? (Object.keys(registry.ruleSets) as RuleSetId[]);
  const { simulationDate, locale } = request;
  // Only the HC 791 answers the questionnaire asks on the simulation date.
  const asked = (person: PersonTimeline) =>
    withAskedFiveYear(replaceSuperseded(person), simulationDate);
  const timeline = notePlanned(asked(request.timeline), simulationDate);
  const principal = request.principal && asked(request.principal);
  const currentLaw = RULES['current-law-2026-11'];
  const dependant = settlesWithPrincipal(timeline, simulationDate);
  const asIfAway =
    [timeline, principal].some((person) =>
      person?.absences.some((trip) => leavesOn(trip, simulationDate)),
    ) &&
    (away ||
      evaluate({
        ...leavingLater(request),
        ruleSetIds: ['current-law-2026-11'],
      }).byRuleSet['current-law-2026-11']!.outcome === 'LIKELY_NOT_ELIGIBLE');
  // The principal is assessed as a main applicant: their own principal, if any,
  // is not followed.
  const theirs = principal &&
    (dependant || permissionWithPrincipal(timeline, simulationDate)) && {
      timeline: notePlanned(principal, simulationDate),
      ...assessAll(
        { timeline: principal, simulationDate, ruleSetIds: ids, locale },
        registry,
        asIfAway,
      ),
    };
  const law = withHeldPrincipal(
    currentLaw,
    withSettling(currentLaw, {
      timeline: theirs
        ? onPrincipalsRoute(timeline, theirs, simulationDate)
        : timeline,
      simulationDate,
      locale,
      asIfAway,
      ...(theirs && { principal: theirs }),
    }),
  );
  // The reform counts time by their own permission.
  const ctx = { ...law, timeline };
  // The dependant's own short circuit first, then the principal's, unless they
  // would only settle with them on a permission recorded for later.
  const ownRisk = shortCircuitOf(ctx);
  const fromPrincipal = dependant
    ? ctx.principal?.result.shortCircuit
    : undefined;
  const assessChildIndependently = usesSkilledWorkerChildBirth(
    law.timeline,
    principal,
    simulationDate,
  );
  const assessDependantIndependently =
    (fromPrincipal?.reason === 'CRIMINALITY' ||
      fromPrincipal?.reason === 'IMMIGRATION_BREACH') &&
    ctx.principal &&
    (assessChildIndependently ||
      hasSettledSkilledWorkerPartner(
        law.timeline,
        ctx.principal.timeline,
        simulationDate,
      ));
  const shortCircuit =
    ownRisk ??
    (fromPrincipal && {
      ...fromPrincipal,
      message:
        assessDependantIndependently && assessChildIndependently
          ? textFor(ctx)(
              '主申请人的筛查需要专业复核。现行 Skilled Worker 子女定居按子女本人评估（SW 38.1、39.1(b)(ii)）。',
              'The principal applicant’s screening requires regulated review. Current Skilled Worker child settlement is assessed on the child’s own circumstances (SW 38.1 and 39.1(b)(ii)).',
            )
          : assessDependantIndependently
            ? textFor(ctx)(
                '主申请人的筛查需要专业复核。现行 Skilled Worker 伴侣定居按伴侣本人评估（SW 38.1、39.1(b)）。',
                'The principal applicant’s screening requires regulated review. Current Skilled Worker partner settlement is assessed on the partner’s own circumstances (SW 38.1 and 39.1(b)).',
              )
            : textFor(ctx)(
                `主申请人：${fromPrincipal.message}`,
                `Principal applicant: ${fromPrincipal.message}`,
              ),
    });
  // Protection dependants and outside-framework routes only stop the Earned
  // Settlement (announced) columns; current law is still assessed.
  const lawStopped =
    (!assessDependantIndependently || !!ownRisk) &&
    (shortCircuit?.reason === 'CRIMINALITY' ||
      shortCircuit?.reason === 'IMMIGRATION_BREACH');
  // Hong Kong BN(O) settles under current law, so the announced column judges
  // English on the day that column has for it, also when another route comes
  // first there. Recorded for later, it is named with that day (contracts §23).
  const filingDate = lawStopped ? undefined : bnoFilingDate(currentLaw, law);
  const byRuleSet: SimulationResult['byRuleSet'] = {};
  let principalSettles: IsoDate | undefined;
  let forDependants: ForDependants | undefined;
  for (const id of ids) {
    const { kind } = registry.ruleSets[id];
    const stopped = kind === 'ANNOUNCED' ? shortCircuit : lawStopped;
    const { assessment, ...found } = assess(
      kind,
      registry.rules[id],
      kind === 'ANNOUNCED' ? ctx : law,
      filingDate,
      () => {
        const { earliestDate, decidedBy } =
          byRuleSet['current-law-2026-11'] ??
          assess('LAW', currentLaw, law).assessment;
        return !!earliestDate && !!decidedBy?.includes('CL-LR-RESIDENCE-10Y');
      },
    );
    if (!stopped) {
      principalSettles ??= found.principalSettles;
      if (id === 'current-law-2026-11') forDependants = found.forDependants;
    }
    if (stopped) {
      delete assessment.pathwayYears;
      delete assessment.earliestDate;
      delete assessment.pathwayCompletionDate;
      delete assessment.publicFundsReassessmentDate;
      delete assessment.shorterPathwaysNotUsed;
      delete assessment.decidedBy;
      delete assessment.summary;
      assessment.outcome = 'REQUIRES_REGULATED_REVIEW';
    }
    byRuleSet[id] = assessment;
  }
  // A projected filing after the final permission takes it as renewed
  // (timelineAtFiling), unless it is on a route no period counts.
  const continued = [timeline, ctx.principal?.timeline].map((person) => {
    const last =
      person && !settledBy(person, simulationDate) && finalGrant(person);
    return last &&
      last.validTo >= simulationDate &&
      !LR_EXCLUDED.includes(last.route)
      ? { to: last.validTo }
      : undefined;
  });
  const result = {
    // Synthetic rule sets in tests have no parameter file; with no file at
    // all, every parameter file counts (contracts §16.4).
    policyAsOf: latestAsOf(ids) ?? latestAsOf(RULE_SET_IDS)!,
    byRuleSet,
    ...renewedCards(continued),
    ...(principalSettles && { principalSettles }),
    ...(shortCircuit && { shortCircuit }),
  };
  return { result, ...forDependants };
}
