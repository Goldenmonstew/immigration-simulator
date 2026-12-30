import {
  currentLaw2026_11 as cl,
  ROUTE_GROUPS,
  routeNames,
} from '@uk-immigration/policy-data';
import { episodeOn } from '../../residence';
import { defineRule, nameIn, textFor } from '../../rule';
import type { Route, SourceRef } from '@uk-immigration/policy-data';
import type {
  ImmigrationEpisode,
  RuleContext,
  RuleOutcome,
  RuleResult,
} from '../../types';
import {
  MAIN_ONLY_ROUTES,
  RULE_SET,
  applicationPresence,
  byPrincipalsRoute,
  globalTalentDependant,
  hongKongBnoDependant,
  isSkilledWorkerDependant,
  onFamilyChild,
  onFamilyPartner,
  onFamilyPartnerFiveYear,
  onFamilyPartnerTenYear,
  onGlobalTalent,
  onHongKongBno,
  onInnovatorFounder,
  onFiveYearFamilyChild,
  onPrivateLife,
  onProtection,
  onSkilledWorker,
  onSkilledWorkerChild,
  onSkilledWorkerPartner,
  onUkAncestry,
  selectsSkilledWorkerSettledChild,
} from './shared';
import { ukAncestryResidence } from './ancestry';
import { CAN_SETTLE, ROUTE_SOURCES, SETTLING_EXAMPLES } from './hong-kong-bno';
import { LR_EXCLUDED, longResidence, longResidenceMet } from './long-residence';

/** The route is still assessed when its applicant cannot file on this day. */
export function currentLawApplicationPresence(
  ctx: RuleContext,
): RuleResult | undefined {
  const { timeline, simulationDate } = ctx;
  const presence = applicationPresence(timeline, simulationDate, textFor(ctx));
  if (!presence) return undefined;
  if (selectsSkilledWorkerSettledChild(timeline, simulationDate))
    return {
      ...presence,
      sources: [{ srcId: 'SRC-004', locator: 'SW 37.2(d)' }],
    };
  // STP 1.3 admits the last protection grant even after it has expired.
  if (onProtection(timeline, simulationDate)) {
    return {
      ...presence,
      sources: [{ srcId: 'SRC-023', locator: 'STP 1.2(c)' }],
    };
  }
  const current = episodeOn(timeline, simulationDate);
  if (!current) return undefined;
  const source =
    current.route === 'SKILLED_WORKER'
      ? {
          srcId: 'SRC-004',
          locator: current.role === 'MAIN' ? 'SW 19.2(d)' : 'SW 37.2(d)',
        }
      : onFamilyPartnerFiveYear(timeline, simulationDate)
        ? { srcId: 'SRC-024', locator: 'R-ILRP.1.1(a), E-ILRP.1.2' }
        : current.route === 'HONG_KONG_BNO'
          ? { srcId: 'SRC-020', locator: 'HK 55.2(e)' }
          : current.route === 'GLOBAL_TALENT'
            ? {
                srcId: 'SRC-021',
                locator: current.role === 'MAIN' ? 'GT 8.2(d)' : 'GT 25.2(d)',
              }
            : onInnovatorFounder(timeline, simulationDate)
              ? { srcId: 'SRC-027', locator: 'INNF 15.2(d)' }
              : onPrivateLife(timeline, simulationDate)
                ? { srcId: 'SRC-028', locator: 'PL 11.2(d)' }
                : onFamilyPartnerTenYear(timeline, simulationDate)
                  ? { srcId: 'SRC-022', locator: 'SETF 1.2(d)' }
                  : ctx.principal &&
                      onFamilyChild(timeline, simulationDate) &&
                      !onFiveYearFamilyChild(ctx)
                    ? { srcId: 'SRC-022', locator: 'SETF 10.2(d)' }
                    : // CR 1.1(d): settlement on previous UK Ancestry permission.
                      !onUkAncestry(timeline, simulationDate) &&
                        ukAncestryResidence(ctx)
                      ? { srcId: 'SRC-026', locator: 'UKA 10.2(d)' }
                      : isTemporary(current.route)
                        ? { srcId: 'SRC-005', locator: 'LR 9.3' }
                        : undefined;
  return source && { ...presence, sources: [source] };
}

/**
 * Permission that does not itself lead to settlement, but for a few cases, and
 * counts towards Long Residence (SRC-001 p24). Whether Leave Outside the Rules
 * leads to it turns on why it was granted.
 */
export const isTemporary = (route: Route) =>
  ROUTE_GROUPS[route].some((group) => group === 'NOT_COUNTING') &&
  !LR_EXCLUDED.includes(route) &&
  route !== 'LEAVE_OUTSIDE_THE_RULES';

/**
 * On a route with no settlement requirements modelled (contracts §23): whether
 * it leads to settlement, and what Long Residence makes of the time on it.
 */
function otherRoute(
  ctx: RuleContext,
  { route, role }: ImmigrationEpisode,
): Omit<RuleResult, 'sources'> & { sources: SourceRef[] } {
  const L = textFor(ctx);
  const rn = (r: Route) => nameIn(L, routeNames[r]);
  const dependant = role === 'DEPENDANT';
  const held = L(
    // One name ends in 许可 itself.
    dependant
      ? `${rn(route)}随行家属的许可`
      : `${rn(route).replace(/许可$/, '')}许可`,
    `${rn(route)} permission${dependant ? ' as a dependant' : ''}`,
  );
  const years = cl.values.longResidenceQualifyingYears.value;
  const excluded = LR_EXCLUDED.map(rn);
  const counted = { srcId: 'SRC-005', locator: 'LR 11.1' };
  const temporary = { srcId: 'SRC-001', locator: 'p24' };
  if (LR_EXCLUDED.includes(route))
    return {
      status: 'FAIL',
      explanation: L(
        `${held}不能定居，持有期间也不计入长居（Long Residence），以前的时间会因此断开（LR 11.1(a)）。换到计入的签证以后，再从那天起算。`,
        `${held} does not lead to settlement, and time on it does not count towards Long Residence either, which breaks off the time before (LR 11.1(a)). The count starts on the day of a switch to a visa that counts.`,
      ),
      sources: [temporary, counted],
    };
  if (isTemporary(route)) {
    const examples = SETTLING_EXAMPLES[route];
    const others = ctx.timeline.episodes.some(
      (e) => e.validFrom > ctx.simulationDate && e.route !== route,
    );
    return {
      status: 'PASS',
      explanation: L(
        `${held}本身不能直接定居${examples ? `（少数例外：${examples[0]}，本工具还没有收录）` : ''}。可以靠长居（Long Residence）：在英国连续合法居留满 ${years} 年，持${rn(route)}等多数许可的时间都计入，只有${excluded.join('、')}的不计入；也可以以后换到能定居的签证，按那条路线的条件定居。这里按长居${others ? '和你登记的以后的许可' : ''}推算。`,
        `${held} does not itself lead to settlement${examples ? ` (with a few exceptions, such as ${examples[1]}, which this tool does not cover yet)` : ''}. You can settle under Long Residence: it takes ${years} years of continuous lawful residence in the UK, and time on ${rn(route)} and most other permission counts, though not time on ${excluded.slice(0, -1).join(', ')} or ${excluded.at(-1)}. Or you can switch later to a visa that leads to settlement and meet the requirements of that route. Projected here under Long Residence${others ? ' and on the permission you recorded for later' : ''}.`,
      ),
      sources: [
        temporary,
        counted,
        ...((examples && ROUTE_SOURCES[route]) ?? []),
      ],
    };
  }
  const date = longResidence(ctx)?.applicationDate;
  const settles = CAN_SETTLE[route] === 'YES';
  const parent = route === 'FAMILY_PARTNER_OR_PARENT';
  return {
    status: 'UNKNOWN',
    explanation:
      (!settles
        ? L(
            `${route === 'OTHER' ? '你选的是"其他"许可，' : held}能不能定居要看具体是哪一种，本工具判断不了。`,
            `${route === 'OTHER' ? 'The permission given is “Other”: whether it' : `Whether ${held}`} leads to settlement depends on the kind, which this tool cannot tell.`,
          )
        : dependant
          ? L(
              `本工具还没有收录${rn(route)}随行家属的定居条件，所以判断不了今天能不能申请。`,
              `This tool does not cover the settlement requirements for dependants on ${rn(route)} yet, so it cannot tell whether you can apply today.`,
            )
          : L(
              `${parent ? '以父母身份持有的 Appendix FM 许可' : held}可以定居，但本工具还没有收录这条路线的条件，所以判断不了今天能不能申请。`,
              `${parent ? 'Permission as a parent under Appendix FM' : held} can lead to settlement, but this tool does not cover the requirements of that route yet, so it cannot tell whether you can apply today.`,
            )) +
      (date
        ? L(
            `只看长居（Long Residence，连续合法居留满 ${years} 年）的话，最早是 ${date}，另有英语和 Life in the UK 的要求；政府已宣布改革后取消长居路线，还没有公布从哪天起。`,
            ` On Long Residence alone (${years} years of continuous lawful residence), the earliest day is ${date}, with English and Life in the UK requirements as well; the government has announced that the reform will close that route and has not said from when.`,
          )
        : ''),
    sources: [
      ...(ROUTE_SOURCES[route] ?? [{ srcId: 'SRC-861', locator: 'p54–p55' }]),
      ...(date ? [counted, { srcId: 'SRC-001', locator: 'p23' }] : []),
    ],
  };
}

/**
 * In place of `clScope` for someone who can settle on a permission recorded for
 * later (contracts §23), where today there is nothing to settle on: on a route
 * whose time does not count, or before the first permission.
 */
export function scopeOfLater(
  ctx: RuleContext,
  today: RuleOutcome,
): Partial<RuleOutcome> | undefined {
  const { timeline, simulationDate } = ctx;
  const L = textFor(ctx);
  if (today.status === 'FAIL')
    return {
      status: 'PASS',
      explanation:
        today.explanation +
        L(
          '这里按你登记的以后的许可推算。',
          ' Projected here on the permission you recorded for later.',
        ),
    };
  if (timeline.episodes.some((e) => e.validFrom <= simulationDate))
    return undefined;
  return {
    status: 'PASS',
    explanation: L(
      `${simulationDate} 还没有取得许可，按你登记的以后的许可推算。`,
      `No permission has been granted yet on ${simulationDate}; projected on the permission you recorded for later.`,
    ),
  };
}

export const clScope = defineRule(
  {
    id: 'CL-SCOPE',
    ruleSetId: RULE_SET,
    title: '在现行规则的建模范围内',
    titleEn: 'Within the scope of the modelled current rules',
    sources: [
      { srcId: 'SRC-004', locator: 'SW 21.1' },
      { srcId: 'SRC-004', locator: 'SW 39.1' },
      { srcId: 'SRC-004', locator: 'SW 41A.1' },
      { srcId: 'SRC-005', locator: 'LR 11.1' },
      { srcId: 'SRC-020', locator: 'HK 62.1' },
      { srcId: 'SRC-021', locator: 'GT 11.1' },
      { srcId: 'SRC-022', locator: 'SETF 1.3' },
      { srcId: 'SRC-023', locator: 'STP 1.3' },
      { srcId: 'SRC-026', locator: 'UKA 13.1' },
      { srcId: 'SRC-027', locator: 'INNF 18.1' },
      { srcId: 'SRC-028', locator: 'PL 14.1' },
      { srcId: 'SRC-020', locator: 'HK 57.1' },
      { srcId: 'SRC-021', locator: 'GT 27.1' },
      { srcId: 'SRC-022', locator: 'SETF 12.1' },
      { srcId: 'SRC-024', locator: 'D-LTRC.1.1' },
      { srcId: 'SRC-029', locator: 'para 298' },
    ],
    pendingDetails: [],
  },
  (ctx) => {
    const { timeline, simulationDate } = ctx;
    const L = textFor(ctx);
    const rn = (r: Route) => nameIn(L, routeNames[r]);
    const current = episodeOn(timeline, simulationDate);
    if (selectsSkilledWorkerSettledChild(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          '按已定居 Skilled Worker 的子女分支评估（SW 39.1(b)、Appendix Children）。',
          'Assessed as the child of an already settled Skilled Worker (SW 39.1(b), Appendix Children).',
        ),
      };
    }
    if (onHongKongBno(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          '当前持 Hong Kong BN(O) 主申请人许可（BN(O) Status Holder 或 BN(O) Adult Child），按 Appendix Hong Kong British National (Overseas) 与 Appendix Long Residence 评估。',
          'Currently holds Hong Kong BN(O) permission as the main applicant (BN(O) Status Holder or BN(O) Adult Child); assessed under Appendix Hong Kong British National (Overseas) and Appendix Long Residence.',
        ),
      };
    }
    if (onGlobalTalent(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          '当前持 Global Talent 主申请人许可，按 Appendix Global Talent 与 Appendix Long Residence 评估。',
          'Currently holds Global Talent permission as the main applicant; assessed under Appendix Global Talent and Appendix Long Residence.',
        ),
      };
    }
    if (onProtection(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: current
          ? L(
              '当前以主申请人身份持 refugee status 或 humanitarian protection 的许可，按 Appendix Settlement Protection 与 Appendix Long Residence 评估。',
              'Currently holds permission with refugee status or humanitarian protection as the main applicant; assessed under Appendix Settlement Protection and Appendix Long Residence.',
            )
          : L(
              '最后获批的是主申请人保护许可，按 STP 1.3 纳入 Appendix Settlement Protection 评估。',
              'The last grant was protection permission as a main applicant and is assessed under Appendix Settlement Protection (STP 1.3).',
            ),
      };
    }
    if (onUkAncestry(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          '当前持 UK Ancestry 主申请人许可，按 Appendix UK Ancestry 与 Appendix Long Residence 评估。',
          'Currently holds UK Ancestry permission as the main applicant; assessed under Appendix UK Ancestry and Appendix Long Residence.',
        ),
      };
    }
    if (ukAncestryResidence(ctx)) {
      return {
        status: 'PASS',
        explanation: L(
          '曾持有可计入定居的 UK Ancestry 主申请人许可，按 Appendix UK Ancestry 与 Appendix Long Residence 评估（CR 1.1(d)）。',
          'Previous UK Ancestry main applicant permission qualifies for assessment under Appendix UK Ancestry and Appendix Long Residence (CR 1.1(d)).',
        ),
      };
    }
    if (onInnovatorFounder(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          '当前持 Innovator Founder 主申请人许可，按 Appendix Innovator Founder 与 Appendix Long Residence 评估。',
          'Currently holds Innovator Founder permission as the main applicant; assessed under Appendix Innovator Founder and Appendix Long Residence.',
        ),
      };
    }
    if (onPrivateLife(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          '当前持 Appendix Private Life 主申请人许可，按 Appendix Private Life 与 Appendix Long Residence 评估。',
          'Currently holds Appendix Private Life permission as the main applicant; assessed under Appendix Private Life and Appendix Long Residence.',
        ),
      };
    }
    if (onFamilyPartner(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          '当前持 Appendix FM 的伴侣许可，按伴侣的定居要求与 Appendix Long Residence 评估。',
          'Currently holds permission as a partner under Appendix FM; assessed under the partner settlement requirements and Appendix Long Residence.',
        ),
      };
    }
    if (onSkilledWorker(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: L(
          '当前持 Skilled Worker 主申请人许可，按 Appendix Skilled Worker 与 Appendix Long Residence 评估。',
          'Currently holds Skilled Worker permission as the main applicant; assessed under Appendix Skilled Worker and Appendix Long Residence.',
        ),
      };
    }
    const anyRoute = byPrincipalsRoute(ctx);
    if (anyRoute)
      return {
        status: 'PASS',
        explanation:
          anyRoute.text +
          L(
            '这里按主申请人的路线与 Appendix Long Residence 评估。',
            ' Assessed on their route and under Appendix Long Residence.',
          ),
        sources: anyRoute.sources,
      };
    const partner = onSkilledWorkerPartner(timeline, simulationDate);
    if (partner && ctx.principal) {
      return {
        status: 'PASS',
        explanation: L(
          '当前持 Skilled Worker 的 dependent partner 许可，按 Appendix Skilled Worker 的伴侣定居要求（SW 38–SW 46）与 Appendix Long Residence 评估。',
          'Currently holds Skilled Worker permission as a dependent partner; assessed under the partner settlement requirements of Appendix Skilled Worker (SW 38–SW 46) and Appendix Long Residence.',
        ),
      };
    }
    const child = onSkilledWorkerChild(timeline, simulationDate);
    if (child && ctx.principal) {
      return {
        status: 'PASS',
        explanation: L(
          '当前持 Skilled Worker 的 dependent child 许可，按 Appendix Skilled Worker 的子女定居要求（SW 38–SW 46、Appendix Children）与 Appendix Long Residence 评估。',
          'Currently holds Skilled Worker permission as a dependent child; assessed under the child settlement requirements of Appendix Skilled Worker (SW 38–SW 46, Appendix Children) and Appendix Long Residence.',
        ),
      };
    }
    // Dependants of contracts §15; only a Hong Kong BN(O) partner or adult
    // child is assessed without the principal.
    const hkDependant = hongKongBnoDependant(timeline, simulationDate);
    if (hkDependant === 'OWN') {
      return {
        status: 'PASS',
        explanation: L(
          '当前持 Hong Kong BN(O) 的 dependant 许可（伴侣或已满 18 岁的子女），按本人在 Appendix Hong Kong BN(O) 的定居要求（HK 55–HK 64）与 Appendix Long Residence 评估。',
          'Currently holds Hong Kong BN(O) permission as a dependant (partner, or child aged 18 or over); assessed on their own under the settlement requirements of Appendix Hong Kong BN(O) (HK 55–HK 64) and Appendix Long Residence.',
        ),
      };
    }
    if (hkDependant && ctx.principal) {
      return {
        status: 'PASS',
        explanation: L(
          `当前持 Hong Kong BN(O) 的 dependant 许可（${hkDependant === 'CHILD' ? '未满 18 岁的子女，HK 57' : 'adult dependant relative，HK 59.1'}），按 Appendix Hong Kong BN(O) 与 Appendix Long Residence 评估。`,
          `Currently holds Hong Kong BN(O) permission as a dependant (${hkDependant === 'CHILD' ? 'child under 18, HK 57' : 'adult dependant relative, HK 59.1'}); assessed under Appendix Hong Kong BN(O) and Appendix Long Residence.`,
        ),
      };
    }
    const gtDependant = globalTalentDependant(timeline, simulationDate);
    if (gtDependant && ctx.principal) {
      return {
        status: 'PASS',
        explanation: L(
          `当前持 Global Talent 的 dependent ${gtDependant === 'PARTNER' ? 'partner' : 'child'} 许可，按 Appendix Global Talent 的 dependant 定居要求（GT 25–GT 34）与 Appendix Long Residence 评估。`,
          `Currently holds Global Talent permission as a dependent ${gtDependant === 'PARTNER' ? 'partner' : 'child'}; assessed under the dependant settlement requirements of Appendix Global Talent (GT 25–GT 34) and Appendix Long Residence.`,
        ),
      };
    }
    if (ctx.principal && onFamilyChild(timeline, simulationDate)) {
      return {
        status: 'PASS',
        explanation: onFiveYearFamilyChild(ctx)
          ? L(
              '当前持 Appendix FM 5 年路线伴侣的 dependent child 许可，按 Immigration Rules Part 8 第 298 段的子女定居要求（D-LTRC.1.1 末句）与 Appendix Long Residence 评估。',
              'Currently holds permission as the dependent child of a partner on the 5-year Appendix FM route; assessed under the child settlement requirements of paragraph 298 of Part 8 of the Immigration Rules (last sentence of D-LTRC.1.1) and Appendix Long Residence.',
            )
          : L(
              '当前持 Appendix FM 伴侣或父母的 dependent child 许可，按 Appendix Settlement Family Life 的子女定居要求（SETF 10–SETF 17）与 Appendix Long Residence 评估。',
              'Currently holds permission as the dependent child of an Appendix FM partner or parent; assessed under the child settlement requirements of Appendix Settlement Family Life (SETF 10–SETF 17) and Appendix Long Residence.',
            ),
      };
    }
    if (longResidenceMet(ctx)) {
      return {
        status: 'PASS',
        explanation: L(
          '按 CR 1.1 核对已满足 Long Residence 的连续合法居留年限，按 Appendix Long Residence 评估。',
          'Meets the continuous lawful residence period under CR 1.1 and is assessed under Appendix Long Residence.',
        ),
      };
    }
    if (
      current?.role === 'DEPENDANT' &&
      MAIN_ONLY_ROUTES.includes(current.route)
    ) {
      const modelled =
        hkDependant !== undefined ||
        gtDependant !== undefined ||
        onFamilyChild(timeline, simulationDate);
      // Routes whose dependants are modelled (contracts §15).
      const withDependants =
        current.route === 'HONG_KONG_BNO' ||
        current.route === 'GLOBAL_TALENT' ||
        current.route === 'FAMILY_PARTNER_OR_PARENT';
      if (modelled || (withDependants && !current.dependantOf)) {
        return {
          status: 'UNKNOWN',
          explanation: modelled
            ? L(
                `当前持${rn(current.route)}的 dependant 许可；填写主申请人信息后可判断。`,
                `Currently holds ${rn(current.route)} permission as a dependant; this can be assessed once the principal applicant’s details are provided.`,
              )
            : L(
                `当前持${rn(current.route)}的 dependant 许可，未填写是作为主申请人的伴侣、子女还是亲属随行。`,
                `Currently holds ${rn(current.route)} permission as a dependant; not provided whether this is as the principal applicant’s partner, child or relative.`,
              ),
        };
      }
    }
    if (!current) {
      const ended = timeline.episodes
        .map((e) => e.validTo)
        .filter((to) => to < simulationDate)
        .sort()
        .at(-1);
      return {
        status: 'UNKNOWN',
        explanation: L(
          `${simulationDate} 那天没有有效的许可${ended ? `，之前的最后一段到 ${ended} 到期` : ''}。现行规则要看申请那天持有哪条路线的许可，所以无法判断。`,
          `No permission is held on ${simulationDate}${ended ? `: the last one before it expired on ${ended}` : ''}. The current rules depend on the route of the permission held on the application date, so this cannot be assessed.`,
        ),
      };
    }
    if (isSkilledWorkerDependant(current)) {
      return {
        status: 'UNKNOWN',
        explanation:
          partner || child
            ? L(
                `当前持 Skilled Worker 的 dependent ${partner ? 'partner' : 'child'} 许可；填写主申请人信息后可按 SW 38–SW 46 判断。`,
                `Currently holds Skilled Worker permission as a dependent ${partner ? 'partner' : 'child'}; this can be assessed under SW 38–SW 46 once the principal applicant’s details are provided.`,
              )
            : L(
                '当前持 Skilled Worker 的 dependant 许可，未填写是作为主申请人的伴侣还是子女随行。',
                'Currently holds Skilled Worker permission as a dependant; not provided whether this is as the principal applicant’s partner or child.',
              ),
      };
    }
    return otherRoute(ctx, current);
  },
);
