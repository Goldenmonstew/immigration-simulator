import {
  currentLaw2026_11 as cl,
  earnedSettlement2026_11 as es,
  ROUTE_GROUPS,
  routeGroupNames,
  routeNames,
} from '@uk-immigration/policy-data';
import type { Route, RouteGroup } from '@uk-immigration/policy-data';
import { fullYears, fullYearsEn } from '../dates';
import { continuousRun, episodeOn, restartAfterAbsences } from '../residence';
import type { Run } from '../residence';
import { defineRule, nameIn, textFor } from '../rule';
import type { Lang } from '../rule';
import type { IsoDate, PersonTimeline, RuleContext } from '../types';

// Which routes count towards Earned Settlement and how long the person has
// been on them (SRC-001 Chapter 4, p22–p26).

const RULE_SET = 'earned-settlement-2026-11';

export function groupsOf(route: Route): readonly RouteGroup[] {
  return ROUTE_GROUPS[route];
}

/**
 * Work routes on neither list in the response (p23, p24). It only says that
 * Tier 1 (Investor) itself is not affected by the reforms (p27; PD-747).
 */
const isOlderWorkRoute = (route: Route) =>
  route === 'TIER_1' || route === 'OVERSEAS_BUSINESS_REPRESENTATIVE';

/**
 * The arrival date of a UK Resettlement Scheme refugee who arrived before
 * the legacy cut-off: Legacy Safe and Legal Routes, outside the framework
 * (SRC-001 p26 note 13). The arrival is the start of the continuous Safe and
 * Legal permission.
 */
export function legacyUkrsArrival(
  timeline: PersonTimeline,
  date: IsoDate,
): IsoDate | undefined {
  const episode = episodeOn(timeline, date);
  if (
    episode?.route !== 'SAFE_AND_LEGAL' ||
    episode.resettlementScheme !== 'UK_RESETTLEMENT_SCHEME'
  ) {
    return undefined;
  }
  const arrival = continuousRun(
    timeline,
    date,
    (e) => e.route === 'SAFE_AND_LEGAL',
  ).episodes[0].validFrom;
  return arrival < es.values.legacySafeAndLegalArrivalsBefore.value
    ? arrival
    : undefined;
}

/**
 * The route the person is on for Earned Settlement on `date`: the episode's
 * route, except that a legacy UK Resettlement Scheme arrival is on
 * LEGACY_SAFE_AND_LEGAL.
 */
export function esRouteOn(
  timeline: PersonTimeline,
  date: IsoDate,
): Route | undefined {
  const episode = episodeOn(timeline, date);
  if (!episode) return undefined;
  return legacyUkrsArrival(timeline, date)
    ? 'LEGACY_SAFE_AND_LEGAL'
    : episode.route;
}

/**
 * On Safe and Legal through the UK Resettlement Scheme (not legacy): A2
 * English, Life in the UK test exempt for now (SRC-001 p21, p37, p39).
 */
export function ukrsRefugeeOn(
  timeline: PersonTimeline,
  date: IsoDate,
): boolean {
  return (
    esRouteOn(timeline, date) === 'SAFE_AND_LEGAL' &&
    episodeOn(timeline, date)?.resettlementScheme === 'UK_RESETTLEMENT_SCHEME'
  );
}

/** The protection route the person is on, if any (SRC-001 Chapter 7). */
export function esProtectionRouteOn(
  timeline: PersonTimeline,
  date: IsoDate,
): Route | undefined {
  const route = esRouteOn(timeline, date);
  return route && groupsOf(route).includes('PROTECTION') ? route : undefined;
}

/** A month parameter, 'YYYY-MM', in the locale: 2028 年 3 月 / March 2028. */
export function monthIn(L: Lang, month: string): string {
  const [year, number] = month.split('-').map(Number);
  return L(
    `${year} 年 ${number} 月`,
    new Intl.DateTimeFormat('en-GB', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(`${month}-01T00:00:00Z`)),
  );
}

/** Applicability of strengthened requirements under SRC-001 p25–p26, p33–p34. */
export function outsideFrameworkRequirementDetails(route: Route | undefined) {
  switch (route) {
    case 'BEREAVED_PARTNER':
      return 'PD-051';
    case 'UNACCOMPANIED_ASYLUM_SEEKING_CHILD':
    case 'CHILD_IN_LOCAL_AUTHORITY_CARE':
    case 'GREW_UP_IN_UK':
    case 'DOMESTIC_ABUSE_VICTIM':
      return 'PD-027';
    case 'AFGHAN_SCHEMES':
    case 'WINDRUSH':
      return 'PD-028';
    default:
      return undefined;
  }
}

export function outsideFrameworkRequirementsText(
  route: Route | undefined,
  L: Lang,
) {
  const detail = outsideFrameworkRequirementDetails(route);
  if (detail === 'PD-051') {
    return L(
      '丧偶伴侣仍须满足适用的 suitability 与 character 要求。强化犯罪记录要求的适用细节与英语标准待定（PD-027、PD-051）。',
      'Bereaved partners still need to meet the applicable suitability and character requirements. How the strengthened criminality requirements apply and which English standard is required remain unsettled (PD-027, PD-051).',
    );
  }
  if (route === 'HONG_KONG_BNO') {
    const b1 = cl.values.hongKongBnoSettlementEnglish.value;
    const b2 = es.values.settlementEnglishLevel.value;
    const from = monthIn(L, es.values.hongKongBnoEnglishB2FromMonth.value);
    const years = cl.values.hongKongBnoQualifyingYears.value;
    return L(
      `BN(O) 没有收入等贡献要求，在英国连续居留满 ${years} 年可以申请定居（SRC-863）。定居英语预计 ${from}起要 ${b2}，在那之前仍是 ${b1}（SRC-862）；新的犯罪记录要求也会适用，日期还没有公布（SRC-864）。现有豁免保留。`,
      `BN(O) has no earnings or other contribution requirements; settlement can be applied for after ${years} years of continuous residence in the UK (SRC-863). Settlement English is expected to rise to ${b2} from ${from} and stays at ${b1} until then (SRC-862). The new criminality requirement will also apply, from a date not yet given (SRC-864). Existing exemptions are kept.`,
    );
  }
  return detail
    ? L(
        `强化犯罪记录与英语要求如何适用于该群体仍待公布（${detail}）。`,
        `How the strengthened criminality and English requirements apply to this group remains unsettled (${detail}).`,
      )
    : L(
        '强化的犯罪记录与 B2 英语要求仍适用，除非有现有豁免或保障。',
        'The strengthened criminality and B2 English requirements still apply, unless an existing exemption or protection applies.',
      );
}

export const esRouteGroup = defineRule(
  {
    id: 'ES-ROUTE-GROUP',
    ruleSetId: RULE_SET,
    title: '当前路线计入定居',
    titleEn: 'Current route counts towards settlement',
    sources: [
      { srcId: 'SRC-001', locator: 'p23' },
      { srcId: 'SRC-001', locator: 'p24' },
      { srcId: 'SRC-001', locator: 'p25' },
      { srcId: 'SRC-001', locator: 'p26' },
    ],
    pendingDetails: [
      'PD-022',
      'PD-023',
      'PD-747',
      'PD-027',
      'PD-028',
      'PD-045',
      'PD-051',
    ],
  },
  ({ timeline, simulationDate, locale }) => {
    const L = textFor({ locale });
    const route = esRouteOn(timeline, simulationDate);
    if (!route) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          `未填写 ${simulationDate} 当日有效的签证。`,
          `No permission valid on ${simulationDate} provided.`,
        ),
      };
    }
    const groups = groupsOf(route);
    const rn = nameIn(L, routeNames[route]);
    const arrival = legacyUkrsArrival(timeline, simulationDate);
    if (arrival) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          `经 UK Resettlement Scheme 于 ${arrival} 抵达，早于 ${es.values.legacySafeAndLegalArrivalsBefore.value}，属 Legacy Safe and Legal Routes（p26 注 13）：不在 Earned Settlement 框架内，继续按现有安排 ${cl.values.protectionQualifyingYears.value} 年定居；但强化的犯罪记录与英语要求仍适用，除非有现有豁免或保障。`,
          `Arrived through the UK Resettlement Scheme on ${arrival}, before ${es.values.legacySafeAndLegalArrivalsBefore.value}, so on the Legacy Safe and Legal Routes (p26 note 13): outside the Earned Settlement framework, keeping settlement after ${cl.values.protectionQualifyingYears.value} years under the existing arrangements. The strengthened criminality and English requirements still apply, unless an existing exemption or protection applies.`,
        ),
        sources: [{ srcId: 'SRC-001', locator: 'p26' }],
        assumptions: [
          L(
            `${es.values.legacySafeAndLegalArrivalsBefore.value} 前抵达的 UK Resettlement Scheme 难民须达 B2 还是 A2 英语，原文前后不一（PD-045）。`,
            `Whether UK Resettlement Scheme refugees who arrived before ${es.values.legacySafeAndLegalArrivalsBefore.value} need English at B2 or A2 is inconsistent in the response (PD-045).`,
          ),
        ],
      };
    }
    if (groups.includes('OUTSIDE_FRAMEWORK')) {
      const detail = outsideFrameworkRequirementDetails(route);
      return {
        status: 'UNKNOWN',
        explanation:
          L(
            `当前路线"${rn}"不在 Earned Settlement 框架内，继续按该群体现有的定居安排。`,
            `The current route, ${rn}, is outside the Earned Settlement framework and keeps the existing settlement arrangements for that group. `,
          ) + outsideFrameworkRequirementsText(route, L),
        ...(detail === 'PD-051' && {
          sources: [
            { srcId: 'SRC-001', locator: 'p26' },
            { srcId: 'SRC-001', locator: 'p34, Bereaved partners' },
          ],
        }),
        ...(route === 'HONG_KONG_BNO' && {
          sources: [
            { srcId: 'SRC-001', locator: 'p25' },
            { srcId: 'SRC-863', locator: '45761, Answer ¶1' },
            { srcId: 'SRC-863', locator: '50506, Answer ¶1–2' },
            { srcId: 'SRC-862', locator: '52172, Answer ¶1–2' },
            { srcId: 'SRC-864', locator: '42557, Answer ¶1–3' },
          ],
        }),
        ...(detail && { pendingDetails: [detail] }),
      };
    }
    if (groups.includes('PROTECTION')) {
      return {
        status: 'PASS',
        explanation: L(
          `当前路线"${rn}"属保护类分组，计入定居，按难民定居路径（Table 2）计算；保护类时间不能与工作、家庭路线的时间合并（p25）。`,
          `The current route, ${rn}, is in the Protection group and counts towards settlement under the refugee pathways (Table 2); time on protection routes cannot be combined with time on work or family routes (p25).`,
        ),
        sources: [
          { srcId: 'SRC-001', locator: 'p25' },
          { srcId: 'SRC-001', locator: 'p47' },
          { srcId: 'SRC-001', locator: 'p48' },
        ],
      };
    }
    if (route === 'LEAVE_OUTSIDE_THE_RULES') {
      return {
        status: 'UNKNOWN',
        explanation: L(
          'Leave Outside the Rules 被列为不计入定居，但原文承认部分 LOTR 是否本意通向定居并不清楚，政府将另行公布做法。',
          'Leave Outside the Rules is listed as not counting towards settlement, but the response accepts it is unclear whether some LOTR was intended to lead to settlement; the government will set out its approach separately.',
        ),
        pendingDetails: ['PD-022'],
      };
    }
    if (groups.length === 0) {
      return {
        status: 'UNKNOWN',
        explanation:
          L(
            '当前路线不在原文的"计入"或"不计入"清单中，无法判断是否计入定居。',
            'The current route is on neither the “counting” nor the “not counting” list in the response, so whether it counts towards settlement cannot be determined.',
          ) +
          (route === 'TIER_1'
            ? L(
                '原文只写明 Tier 1 (Investor) 不受这次改革影响（p27）。',
                ' The response only says that Tier 1 (Investor) is not affected by the reforms (p27).',
              )
            : ''),
        ...(route === 'TIER_1' && {
          sources: ['p23', 'p24', 'p27'].map((locator) => ({
            srcId: 'SRC-001',
            locator,
          })),
        }),
        pendingDetails: [isOlderWorkRoute(route) ? 'PD-747' : 'PD-023'],
      };
    }
    if (groups.includes('NOT_COUNTING')) {
      return {
        status: 'FAIL',
        explanation: L(
          `当前路线"${rn}"是临时路线，不计入定居；转入计入的路线后才开始累计。`,
          `The current route, ${rn}, is a temporary route and does not count towards settlement; time starts to count only after switching to a counting route.`,
        ),
      };
    }
    const groupNames = groups
      .map((g) => nameIn(L, routeGroupNames[g]))
      .join(' / ');
    return {
      status: 'PASS',
      explanation:
        L(
          `当前路线"${rn}"属${groupNames}分组，计入定居。`,
          `The current route, ${rn}, is in the ${groupNames} group${groups.length > 1 ? 's' : ''} and counts towards settlement.`,
        ) +
        (groups.includes('FAMILY_AND_PRIVATE_LIFE')
          ? L(
              `${nameIn(L, routeGroupNames.FAMILY_AND_PRIVATE_LIFE)}路线只能走 ${es.values.pathwayYears10.value} 年或 ${es.values.pathwayYears20.value} 年路径。`,
              ` Family and Private Life routes can only use the ${es.values.pathwayYears10.value}-year or ${es.values.pathwayYears20.value}-year pathways.`,
            )
          : ''),
    };
  },
);

/** PROTECTION or OUTSIDE_FRAMEWORK for the route on `date` (see esRouteOn). */
export function esCurrentGroup(
  timeline: PersonTimeline,
  date: IsoDate,
): 'PROTECTION' | 'OUTSIDE_FRAMEWORK' | undefined {
  const route = esRouteOn(timeline, date);
  if (!route) return undefined;
  const groups = groupsOf(route);
  if (groups.includes('OUTSIDE_FRAMEWORK')) return 'OUTSIDE_FRAMEWORK';
  if (groups.includes('PROTECTION')) return 'PROTECTION';
  return undefined;
}

// Time on one kind of route cannot be combined with another (p25): work and
// family routes, human-rights routes (Family and Private Life), protection.
// Within protection only the same route counts: time on Core Protection does
// not count towards Protection Work and Study (p38, p40 Individual B).
type Kind = 'WORK_OR_FAMILY' | 'HUMAN_RIGHTS' | 'PROTECTION';

function kindOf(route: Route): Kind | undefined {
  const groups = groupsOf(route);
  if (
    groups.length === 0 ||
    groups.includes('NOT_COUNTING') ||
    groups.includes('OUTSIDE_FRAMEWORK')
  ) {
    return undefined;
  }
  if (groups.includes('PROTECTION')) return 'PROTECTION';
  if (groups.includes('FAMILY_AND_PRIVATE_LIFE')) return 'HUMAN_RIGHTS';
  return 'WORK_OR_FAMILY';
}

/**
 * Whether the reform assesses someone alike on both days: on their own or as a
 * dependant, by time on permission that counts together, and with the same
 * pathways open to it (`hasShortPathways`).
 */
export function esSameBasisOn(
  timeline: PersonTimeline,
  a: IsoDate,
  b: IsoDate,
): boolean {
  const [p, q] = [a, b].map((day) => episodeOn(timeline, day));
  if (!p || !q) return false;
  const [x, y] = [a, b].map((day) => esRouteOn(timeline, day)!);
  const isTenYear = (e: PersonTimeline['episodes'][number]) =>
    e.familyPermission === 'PARTNER_TEN_YEAR';
  return (
    p.role === q.role &&
    isTenYear(p) === isTenYear(q) &&
    (kindOf(x) === 'PROTECTION' ? x === y : kindOf(x) === kindOf(y))
  );
}

interface QualifyingResidence {
  /** Start of the qualifying period after any restart. */
  start: IsoDate;
  run: Run;
  /** Earlier start if the adjoining permission can be combined under pending policy. */
  possibleStart?: IsoDate;
}

const isUnclassifiedFamilyPermission = (
  e: PersonTimeline['episodes'][number],
) =>
  e.route === 'FAMILY_PARTNER_OR_PARENT' &&
  e.familyPermission !== 'PARTNER_FIVE_YEAR';

/** The qualifying residence on `date`, or undefined if the current route does not count. */
export function esQualifyingResidence({
  timeline,
  simulationDate,
}: RuleContext): QualifyingResidence | undefined {
  const route = esRouteOn(timeline, simulationDate);
  const kind = route && kindOf(route);
  if (!kind) return undefined;
  const counts = (e: PersonTimeline['episodes'][number]) =>
    kind === 'PROTECTION' ? e.route === route : kindOf(e.route) === kind;
  const run = continuousRun(timeline, simulationDate, counts);
  const start = restartAfterAbsences(
    run.episodes[0].validFrom,
    simulationDate,
    timeline.absences,
  );
  const previous = run.stoppedAt;
  if (!previous) return { start, run };
  // Whether this time counts is still open (PD-022, PD-747).
  const undecided = (e: PersonTimeline['episodes'][number]) =>
    e.route === 'LEAVE_OUTSIDE_THE_RULES' ||
    (kind === 'WORK_OR_FAMILY' && isOlderWorkRoute(e.route));
  const canCombine = undecided(previous)
    ? undecided
    : route === 'FAMILY_AND_PRIVATE_LIFE' &&
        isUnclassifiedFamilyPermission(previous)
      ? isUnclassifiedFamilyPermission
      : route === 'CORE_PROTECTION' &&
          previous.route === 'PROTECTION_WORK_AND_STUDY'
        ? (e: PersonTimeline['episodes'][number]) =>
            e.route === 'PROTECTION_WORK_AND_STUDY'
        : undefined;
  if (!canCombine) return { start, run };
  const combined = continuousRun(
    timeline,
    simulationDate,
    (e) => counts(e) || canCombine(e),
  );
  const possibleStart = restartAfterAbsences(
    combined.episodes[0].validFrom,
    simulationDate,
    timeline.absences,
  );
  return { start, run, ...(possibleStart < start && { possibleStart }) };
}

/** Why the run starts where it does: [explanation, is it an assumption]. */
function whyRunStarts(
  timeline: PersonTimeline,
  { episodes, stoppedAt }: Run,
  L: Lang,
): [string, boolean] | undefined {
  const first = episodes[0];
  if (!stoppedAt) {
    return timeline.episodes.some((e) => e.validFrom < first.validFrom)
      ? [
          L(
            `${first.validFrom} 之前的许可与之不连续（空隙超过 1 天），按连续居留中断处理（PD-053）。`,
            `Earlier permission is not continuous with the permission from ${first.validFrom} (a gap of more than 1 day), so continuous residence is treated as broken (PD-053).`,
          ),
          true,
        ]
      : undefined;
  }
  const { route } = stoppedAt;
  if (
    route === 'LEAVE_OUTSIDE_THE_RULES' ||
    (kindOf(first.route) === 'WORK_OR_FAMILY' && isOlderWorkRoute(route)) ||
    (first.route === 'FAMILY_AND_PRIVATE_LIFE' &&
      isUnclassifiedFamilyPermission(stoppedAt))
  )
    return undefined;
  const rn = nameIn(L, routeNames[route]);
  if (kindOf(route) === 'PROTECTION' && kindOf(first.route) === 'PROTECTION') {
    return [
      L(
        `此前在"${rn}"路线的时间不计入当前保护类路线的合格期，自 ${first.validFrom} 转入起重新起算（p38；p40 Individual B）。`,
        `Earlier time on ${rn} does not count towards the qualifying period of the current protection route; the count restarts from the move on ${first.validFrom} (p38; p40 Individual B).`,
      ),
      false,
    ];
  }
  if (kindOf(route) || isOlderWorkRoute(route)) {
    return [
      L(
        `此前的"${rn}"路线与当前路线属不同类型（工作 / 家庭、人权、保护），时间不能合并，自 ${first.validFrom} 转入起重新起算。`,
        `The earlier ${rn} permission is a different kind of route from the current one (work / family, human rights, protection); the time cannot be combined, and the count restarts from the switch on ${first.validFrom}.`,
      ),
      false,
    ];
  }
  if (groupsOf(route).length === 0) {
    return [
      L(
        `此前在"${rn}"路线的时间是否计入未定，按不计入处理（PD-023）；若将来计入，日期可能提前。`,
        `Whether the earlier time on ${rn} counts is not settled; it is treated as not counting (PD-023). If it later counts, the date may come earlier.`,
      ),
      true,
    ];
  }
  return [
    L(
      `此前在"${rn}"路线的时间不计入定居；本工具假设不计入路线的时间同时打断连续居留，而不只是从合格期中扣除（PD-053）。`,
      `The earlier time on ${rn} does not count towards settlement; this tool assumes that time on a non-counting route also breaks continuous residence, rather than only being deducted from the qualifying period (PD-053).`,
    ),
    true,
  ];
}

export const esResidence = defineRule(
  {
    id: 'ES-RESIDENCE',
    ruleSetId: RULE_SET,
    title: '计入定居的连续居留',
    titleEn: 'Continuous residence counting towards settlement',
    sources: [
      { srcId: 'SRC-001', locator: 'p22' },
      { srcId: 'SRC-001', locator: 'p23' },
      { srcId: 'SRC-001', locator: 'p24' },
      { srcId: 'SRC-001', locator: 'p25' },
      { srcId: 'SRC-008', locator: 'CR 3.1' },
    ],
    pendingDetails: [
      'PD-022',
      'PD-023',
      'PD-025',
      'PD-053',
      'PD-054',
      'PD-064',
      'PD-747',
    ],
  },
  (ctx) => {
    const { timeline, simulationDate } = ctx;
    const L = textFor(ctx);
    const current = esRouteOn(timeline, simulationDate);
    if (!current) {
      return {
        status: 'UNKNOWN',
        explanation: L(
          `未填写 ${simulationDate} 当日有效的签证，无法计算居留。`,
          `No permission valid on ${simulationDate} provided, so residence cannot be calculated.`,
        ),
      };
    }
    const residence = esQualifyingResidence(ctx);
    if (!residence) {
      const groups = groupsOf(current);
      const rn = nameIn(L, routeNames[current]);
      if (current === 'HONG_KONG_BNO') {
        const years = cl.values.hongKongBnoQualifyingYears.value;
        return {
          status: 'UNKNOWN',
          explanation: L(
            `BN(O) 不在 Earned Settlement 框架内，仍是连续居留满 ${years} 年可以申请定居（SRC-863）；怎么算、哪天满，见现行规则栏。`,
            `BN(O) is outside the Earned Settlement framework and still leads to settlement after ${years} years of continuous residence (SRC-863); the current law column shows how the period is counted and when it is complete.`,
          ),
          sources: [
            { srcId: 'SRC-863', locator: '45761, Answer ¶1' },
            { srcId: 'SRC-863', locator: '50506, Answer ¶1' },
          ],
        };
      }
      if (
        groups.includes('NOT_COUNTING') &&
        current !== 'LEAVE_OUTSIDE_THE_RULES'
      ) {
        return {
          status: 'FAIL',
          explanation: L(
            `当前路线"${rn}"不计入定居，这段时间都不计入。`,
            `The current route, ${rn}, does not count towards settlement, so no time on it counts.`,
          ),
        };
      }
      return groups.includes('OUTSIDE_FRAMEWORK')
        ? {
            status: 'UNKNOWN',
            explanation: L(
              `当前路线"${rn}"不在 Earned Settlement 框架内，不按本框架计算居留。`,
              `The current route, ${rn}, is outside the Earned Settlement framework, so residence is not calculated under it.`,
            ),
          }
        : {
            status: 'UNKNOWN',
            explanation: L(
              `当前路线"${rn}"是否计入定居未定，无法计算居留。`,
              `Whether the current route, ${rn}, counts towards settlement is not settled, so residence cannot be calculated.`,
            ),
            pendingDetails: [
              current === 'LEAVE_OUTSIDE_THE_RULES'
                ? 'PD-022'
                : isOlderWorkRoute(current)
                  ? 'PD-747'
                  : 'PD-023',
            ],
          };
    }
    const { start, run, possibleStart } = residence;
    const previous = run.stoppedAt;
    const conditionalStart = L(
      `按自 ${start} 起算作条件推算。`,
      `The conditional projection counts residence from ${start}.`,
    );
    if (
      current === 'CORE_PROTECTION' &&
      previous?.route === 'PROTECTION_WORK_AND_STUDY'
    ) {
      return {
        status: 'UNKNOWN',
        explanation:
          L(
            `自 ${run.episodes[0].validFrom} 起从 Protection Work and Study 回到 Core Protection。原文只说 Core Protection 的时间不计入 Protection Work and Study，没有说回到 Core Protection 后此前的时间如何计入。`,
            `Back on Core Protection from Protection Work and Study since ${run.episodes[0].validFrom}. The response only says that time on Core Protection does not count towards Protection Work and Study; it does not say how earlier time counts after moving back to Core Protection.`,
          ) +
          L('', ' ') +
          conditionalStart,
        sources: [{ srcId: 'SRC-001', locator: 'p38' }],
        pendingDetails: ['PD-064'],
      };
    }
    // A later absence restart makes earlier, adjoining permission immaterial.
    if (possibleStart && previous?.route === 'LEAVE_OUTSIDE_THE_RULES') {
      return {
        status: 'UNKNOWN',
        explanation:
          L(
            '紧接此前的 Leave Outside the Rules 是否计入合格期仍待公布。条件推算暂不计入该段许可。',
            'Whether the adjoining Leave Outside the Rules counts towards settlement is still to be set out. The conditional projection excludes that permission. ',
          ) + conditionalStart,
        sources: [{ srcId: 'SRC-001', locator: 'p24 note 12' }],
        pendingDetails: ['PD-022'],
      };
    }
    if (possibleStart && previous && isOlderWorkRoute(previous.route)) {
      const rn = nameIn(L, routeNames[previous.route]);
      const tier1 = previous.route === 'TIER_1';
      return {
        status: 'UNKNOWN',
        explanation:
          L(
            `紧接此前的"${rn}"许可是否计入合格期，政府回应没有写：计入与不计入的两份清单都没有列出${tier1 ? '，只说 Tier 1 (Investor) 这条路线本身不受改革影响' : '这条路线'}。条件推算暂不计入该段许可。`,
            `The response does not say whether the adjoining ${rn} permission counts towards settlement: neither the list of routes that count nor the list of those that do not has it${tier1 ? ', and it only says that the Tier 1 (Investor) route itself is not affected by the reforms' : ''}. The conditional projection excludes that permission. `,
          ) + conditionalStart,
        sources: [
          { srcId: 'SRC-001', locator: 'p23 notes 9–10' },
          { srcId: 'SRC-001', locator: 'p24' },
          ...(tier1 ? [{ srcId: 'SRC-001', locator: 'p27' }] : []),
        ],
        pendingDetails: ['PD-747'],
      };
    }
    if (
      possibleStart &&
      current === 'FAMILY_AND_PRIVATE_LIFE' &&
      previous &&
      isUnclassifiedFamilyPermission(previous)
    ) {
      return {
        status: 'UNKNOWN',
        explanation:
          L(
            '此前 Appendix FM 许可是否归入可与 Private Life 合并的人权路线仍待确认。',
            'Whether the previous Appendix FM permission falls in the human-rights group and can be combined with Private Life remains unsettled. ',
          ) + conditionalStart,
        sources: [
          {
            srcId: 'SRC-001',
            locator: 'p23 note 9; p25, Combining time on different routes',
          },
        ],
        pendingDetails: ['PD-025'],
      };
    }
    const notes: string[] = [];
    const assumptions: string[] = [];
    const why = whyRunStarts(timeline, run, L);
    if (why) {
      notes.push(why[0]);
      if (why[1]) assumptions.push(why[0]);
    }
    if (start > run.episodes[0].validFrom) {
      notes.push(
        L(
          `有缺席在任意 ${cl.values.continuousResidenceWindowMonths.value} 个月内超过 ${cl.values.continuousResidenceMaxAbsenceDays.value} 天，连续居留中断，自 ${start} 重新起算。`,
          `Absences exceed ${cl.values.continuousResidenceMaxAbsenceDays.value} days in a ${cl.values.continuousResidenceWindowMonths.value}-month period, so continuous residence is broken and restarts from ${start}.`,
        ),
      );
    }
    if (timeline.absences.length > 0) {
      assumptions.push(
        L(
          `Earned Settlement 的缺席口径未公布。本模拟沿用现行 Appendix Continuous Residence CR 3.1 的上限（任意 ${cl.values.continuousResidenceWindowMonths.value} 个月不超过 ${cl.values.continuousResidenceMaxAbsenceDays.value} 天），并作为模拟假设把出境与入境当日都计入缺席；Home Office 对现行规则的指引只计在英国境外的整天（SRC-057）（PD-054）。`,
          `How absences count under Earned Settlement has not been published. The simulator applies the current Appendix Continuous Residence CR 3.1 limit (no more than ${cl.values.continuousResidenceMaxAbsenceDays.value} days in any ${cl.values.continuousResidenceWindowMonths.value}-month period) and, as a modelling assumption, counts both travel dates as absence. Home Office guidance on the current rules counts only whole days spent outside the UK (SRC-057) (PD-054).`,
        ),
      );
    }
    return {
      status: 'PASS',
      explanation: [
        // A trip still under way restarts the count on a later day (`notes`).
        start > simulationDate
          ? L(
              `截至 ${simulationDate}，计入定居的连续居留为 0 年。`,
              `Continuous residence counting towards settlement: 0 full years by ${simulationDate}.`,
            )
          : L(
              `计入定居的连续居留自 ${start} 起，截至 ${simulationDate} 满 ${fullYears(start, simulationDate)} 年。`,
              `Continuous residence counting towards settlement since ${start}: ${fullYearsEn(start, simulationDate)} by ${simulationDate}.`,
            ),
        ...notes,
      ].join(L('', ' ')),
      assumptions,
    };
  },
);
