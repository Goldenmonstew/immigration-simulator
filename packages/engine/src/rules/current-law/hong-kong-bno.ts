import {
  currentLaw2026_11 as cl,
  routeNames,
} from '@uk-immigration/policy-data';
import { addDays, addYears } from '../../dates';
import { episodeOn, currentResidence, settledBy } from '../../residence';
import type { CurrentResidence } from '../../residence';
import { defineRule, nameIn, textFor } from '../../rule';
import type { Route, SourceRef } from '@uk-immigration/policy-data';
import type { ImmigrationEpisode, IsoDate, RuleContext } from '../../types';
import {
  PROTECTION_ROUTES,
  crResidenceSources,
  residenceAssumptions,
  residenceCompleted,
  residencePending,
  RULE_SET,
  absenceAssumption,
  hongKongBnoDependant,
  lastPermissionBefore,
  minorOn,
  onHongKongBno,
  spaced,
} from './shared';
import { exemptAgeFrom, settlementEnglish, settlementKol } from './english';
import {
  askedOn,
  principalApplicationDate,
  principalSettlesBy,
} from './skilled-worker';
import {
  DependantPathway,
  childFiling,
  ifPrincipalMeets,
  jointApplication,
  noJointApplication,
  needsPrincipal,
  notYetSettledAssumption,
  principalNotReady,
  principalOpenOn,
  restsOn,
} from './dependants';

/**
 * HK 62.1(b): is this "a route under which a person can settle"? The guidance
 * lists some routes and refers to the Immigration Rules for the others
 * (SRC-861 p54–p55). UNSURE time is not counted, but the result says that it
 * might be (PD-069).
 */
const CAN_SETTLE: Record<Route, 'YES' | 'NO' | 'UNSURE'> = {
  HONG_KONG_BNO: 'YES',
  // Listed on p54.
  SKILLED_WORKER: 'YES',
  GLOBAL_TALENT: 'YES',
  INNOVATOR_FOUNDER: 'YES',
  MINISTER_OF_RELIGION: 'YES',
  INTERNATIONAL_SPORTSPERSON: 'YES',
  OVERSEAS_BUSINESS_REPRESENTATIVE: 'YES',
  TIER_1: 'YES',
  UK_ANCESTRY: 'YES',
  FAMILY_PARTNER_OR_PARENT: 'YES',
  FAMILY_AND_PRIVATE_LIFE: 'YES',
  BEREAVED_PARTNER: 'YES',
  DOMESTIC_ABUSE_VICTIM: 'YES',
  // Not listed, but the Rules have settlement provisions (ROUTE_SOURCES).
  SCALE_UP: 'YES',
  STATELESS: 'YES',
  SAFE_AND_LEGAL: 'YES',
  CORE_PROTECTION: 'YES',
  PROTECTION_WORK_AND_STUDY: 'YES',
  LEGACY_SAFE_AND_LEGAL: 'YES',
  // Private Life as a child or young adult (listed on p54).
  GREW_UP_IN_UK: 'YES',

  // Ruled out on p55.
  STUDENT: 'NO',
  YOUTH_MOBILITY: 'NO',
  LEAVE_OUTSIDE_THE_RULES: 'NO',
  // Temporary routes, or "not a route to settlement" (ROUTE_SOURCES).
  GRADUATE: 'NO',
  HIGH_POTENTIAL_INDIVIDUAL: 'NO',
  VISIT: 'NO',
  GLOBAL_BUSINESS_MOBILITY: 'NO',
  SEASONAL_WORKER: 'NO',
  UKRAINE_SCHEME: 'NO',

  OTHER: 'UNSURE',
  // HM Armed Forces leads to settlement, International Armed Forces does not.
  ARMED_FORCES: 'UNSURE',
  // An International Agreement Worker can settle, and so can a domestic worker
  // who entered under the rules before 2012-04-06.
  TEMPORARY_WORKER: 'UNSURE',
  OVERSEAS_DOMESTIC_WORKER: 'UNSURE',
  // No matching provision in the archived Rules.
  AFGHAN_SCHEMES: 'UNSURE',
  WINDRUSH: 'UNSURE',
  UNACCOMPANIED_ASYLUM_SEEKING_CHILD: 'UNSURE',
  CHILD_IN_LOCAL_AUTHORITY_CARE: 'UNSURE',
};

const temporary = [{ srcId: 'SRC-001', locator: 'p24' }];
const protection = [{ srcId: 'SRC-023', locator: 'STP 1.3, 3.1' }];

/** Where CAN_SETTLE comes from for the routes the guidance does not name. */
const ROUTE_SOURCES: Partial<Record<Route, SourceRef[]>> = {
  SCALE_UP: [
    { srcId: 'SRC-007', locator: 'p31, APP SCU1' },
    { srcId: 'SRC-004', locator: 'SW 21.2(h)' },
  ],
  STATELESS: [{ srcId: 'SRC-716', locator: 'APP S1' }],
  SAFE_AND_LEGAL: protection,
  CORE_PROTECTION: protection,
  PROTECTION_WORK_AND_STUDY: protection,
  LEGACY_SAFE_AND_LEGAL: protection,
  GREW_UP_IN_UK: [
    { srcId: 'SRC-028', locator: 'PL 14.1' },
    { srcId: 'SRC-001', locator: 'p26' },
  ],
  GRADUATE: [{ srcId: 'SRC-034', locator: 'Introduction' }],
  HIGH_POTENTIAL_INDIVIDUAL: [{ srcId: 'SRC-035', locator: 'Introduction' }],
  VISIT: temporary,
  GLOBAL_BUSINESS_MOBILITY: temporary,
  SEASONAL_WORKER: temporary,
  UKRAINE_SCHEME: temporary,
  TEMPORARY_WORKER: [
    {
      srcId: 'SRC-057',
      locator:
        'Who must meet the continuous residence requirement? International Agreement Worker',
    },
  ],
  OVERSEAS_DOMESTIC_WORKER: [
    {
      srcId: 'SRC-057',
      locator: 'Qualifying period, Domestic Worker in a Private Household',
    },
  ],
  ARMED_FORCES: [{ srcId: 'SRC-060', locator: 'APP HMAF1' }],
};

/** What an UNSURE route can include that does lead to settlement. */
const SETTLING_EXAMPLES: Partial<Record<Route, [string, string]>> = {
  OTHER: [
    'Representative of an Overseas Business 或 Tier 1，SRC-861 p54；这两类有单独的选项，请改选',
    'Representative of an Overseas Business or Tier 1, SRC-861 p54; both have an option of their own, so choose that instead',
  ],
  TEMPORARY_WORKER: [
    'International Agreement Worker，SRC-057',
    'an International Agreement Worker, SRC-057',
  ],
  OVERSEAS_DOMESTIC_WORKER: [
    '按旧规则入境的 Domestic Worker in a Private Household，SRC-057',
    'a Domestic Worker in a Private Household who entered under the earlier rules, SRC-057',
  ],
};

/**
 * In any role: HK 62.1(b) does not leave out dependants, unlike SW 21.2 ("not
 * as a dependant").
 */
const countsForHongKongBno = (e: ImmigrationEpisode) =>
  CAN_SETTLE[e.route] === 'YES';

/**
 * Start of the continuous permission on routes that lead to settlement (any
 * role) ending on the simulation date, while on Hong Kong BN(O) (HK 62.1,
 * HK 63.1); `before` is the adjoining earlier permission that does not count,
 * if any.
 */
export function hongKongBnoResidence(
  { timeline, simulationDate }: RuleContext,
  notBefore?: IsoDate,
): CurrentResidence | undefined {
  // Dependants other than a child under 18 also need the 5 years (HK 62.1(b)).
  const kind = hongKongBnoDependant(timeline, simulationDate);
  if (
    !onHongKongBno(timeline, simulationDate) &&
    (kind === undefined ||
      (kind === 'CHILD' && (!notBefore || minorOn(timeline, notBefore))))
  ) {
    return undefined;
  }
  const period = (counts: (e: ImmigrationEpisode) => boolean) =>
    currentResidence(
      timeline,
      simulationDate,
      counts,
      cl.values.hongKongBnoQualifyingYears.value,
      {
        // HK 62.1(a): the most recent grant on the Hong Kong BN(O) route, in
        // any capacity, so a child who takes their own BN(O) permission before
        // filing keeps the date (review33a-5).
        appliesOn: (e) => e.route === 'HONG_KONG_BNO',
        notBefore,
        allowSection3C: true,
      },
    );
  const whole = period(countsForHongKongBno);
  // A long trip across the switch to BN(O) restarts the whole period. The
  // BN(O) permission alone, with fewer days abroad, can be complete sooner.
  const bno = period((e) => e.route === 'HONG_KONG_BNO');
  return bno?.applicationDate &&
    (!whole?.applicationDate || bno.applicationDate < whole.applicationDate)
    ? bno
    : whole;
}

/** HK 57.1, 62.1(b), 63.1: from adulthood the child can qualify independently. */
export function adultChildResidence(ctx: RuleContext) {
  const birthday = addYears(
    ctx.timeline.dateOfBirth,
    cl.values.settlementMinorAge.value,
  );
  // fullYears can reach the new age on 1 March for a leap-day birth.
  return hongKongBnoResidence(
    ctx,
    minorOn(ctx.timeline, birthday) ? addDays(birthday, 1) : birthday,
  );
}

export const clHkbnoResidence5Y = defineRule(
  {
    id: 'CL-HKBNO-RESIDENCE-5Y',
    ruleSetId: RULE_SET,
    title: `Hong Kong BN(O) 定居的 ${cl.values.hongKongBnoQualifyingYears.value} 年连续居留`,
    titleEn: `${cl.values.hongKongBnoQualifyingYears.value} years of continuous residence for Hong Kong BN(O) settlement`,
    sources: [
      { srcId: 'SRC-020', locator: 'HK 57.1' },
      { srcId: 'SRC-020', locator: 'HK 62.1' },
      { srcId: 'SRC-020', locator: 'HK 63.1' },
      { srcId: 'SRC-861', locator: 'p54–p55' },
      ...crResidenceSources,
    ],
    pendingDetails: ['PD-069'],
  },
  (ctx) => {
    const L = textFor(ctx);
    const years = cl.values.hongKongBnoQualifyingYears.value;
    const child =
      hongKongBnoDependant(ctx.timeline, ctx.simulationDate) === 'CHILD';
    const run = child ? adultChildResidence(ctx) : hongKongBnoResidence(ctx);
    if (!run) {
      return {
        status: 'FAIL',
        explanation: L(
          '当前不是须满 5 年的 Hong Kong BN(O) 许可（主申请人、伴侣、已满 18 岁的子女或 adult dependant relative）。',
          'Current permission is not Hong Kong BN(O) permission that needs the 5 years (main applicant, partner, child aged 18 or over, or adult dependant relative).',
        ),
      };
    }
    const { start, before, referenceDate } = run;
    const completed = run.applicationDate === ctx.simulationDate;
    const rn = (route: Route) => nameIn(L, routeNames[route]);
    const others = ctx.timeline.episodes.filter(
      (e) =>
        e.route !== 'HONG_KONG_BNO' &&
        countsForHongKongBno(e) &&
        start <= e.validTo &&
        e.validFrom <= referenceDate,
    );
    const names = [...new Set(others.map((e) => rn(e.route)))].join(
      L('、', ', '),
    );
    // Permission left out because of its route. It no longer matters once the
    // 5 years are complete.
    const left =
      before && !completed && !countsForHongKongBno(before)
        ? before
        : undefined;
    const example = left && SETTLING_EXAMPLES[left.route];
    const assumptions = [
      ...(child
        ? [
            L(
              '预计递交时已成年，按本人的连续居留、英语和 Life in the UK 条件评估（HK 57.1、60.1–63.1）。',
              'At the projected filing date the applicant is an adult. Their own residence, English and Life in the UK requirements apply (HK 57.1, 60.1–63.1).',
            ),
          ]
        : []),
      ...(others.some((e) => e.role === 'DEPENDANT')
        ? [
            L(
              '以前作为受养人（dependant）持有的许可也计入：HK 62.1(b) 没有排除受养人，同一套规则要排除时会写明（例如 SW 21.2 的 "not as a dependant"）。官方没有直接答复过这一问（PD-069）。',
              'Permission held earlier as a dependant counts too: HK 62.1(b) does not leave dependants out, and the Rules say so where they do (for example SW 21.2, “not as a dependant”). No official answer deals with this directly (PD-069).',
            ),
          ]
        : []),
      ...(others.some((e) => PROTECTION_ROUTES.includes(e.route))
        ? [
            L(
              '计入的保护类许可按 STP 1.3 所列的处理；2022-06-28 及以后申请庇护而获 humanitarian protection 的，STP 1.3(b) 没有列明（PD-073）。',
              'The protection permission counted is taken to be one listed in STP 1.3; humanitarian protection following an asylum application made on or after 2022-06-28 is not listed in STP 1.3(b) (PD-073).',
            ),
          ]
        : []),
      ...(left
        ? [
            CAN_SETTLE[left.route] === 'NO'
              ? L(
                  `截至 ${left.validTo} 的许可（${rn(left.route)}）不计入这 ${years} 年：不是可以定居的路线（HK 62.1(b)，SRC-861 p54–p55）。`,
                  `The permission up to ${left.validTo} (${rn(left.route)}) does not count towards the ${years} years: it was not on a route that leads to settlement (HK 62.1(b), SRC-861 p54–p55).`,
                )
              : L(
                  `截至 ${left.validTo} 的许可（${rn(left.route)}）没有计入这 ${years} 年，因为不能确定它是不是可以定居的路线。若是${example ? `（例如 ${example[0]}）` : ''}，实际日期可能更早（PD-069）。`,
                  `The permission up to ${left.validTo} (${rn(left.route)}) is not counted towards the ${years} years, because it is not clear whether that route leads to settlement. If it does${example ? ` (for example ${example[1]})` : ''}, the actual date may be earlier (PD-069).`,
                ),
          ]
        : []),
      ...(ctx.timeline.absences.length > 0 ? [absenceAssumption(L)] : []),
      ...residenceAssumptions(ctx.timeline, ctx.simulationDate, run, L),
    ];
    const held = others.length
      ? L(
          `自 ${start} 起连续持可以定居的路线的许可（Hong Kong BN(O)，并计入${spaced(names)}）`,
          `Continuous permission since ${start} on routes that lead to settlement (Hong Kong BN(O), with ${names} counted as well)`,
        )
      : L(
          `自 ${start} 起连续持 Hong Kong BN(O) 许可`,
          `Continuous Hong Kong BN(O) permission since ${start}`,
        );
    const reached = completed
      ? residenceCompleted(run, ctx.simulationDate, years, L)
      : residencePending(run, years, L);
    return {
      status: completed ? 'PASS' : 'FAIL',
      explanation: L(
        `${held}，${reached}（HK 62.1(b)）。`,
        `${held}: ${reached} (HK 62.1(b)).`,
      ),
      sources: [
        ...clHkbnoResidence5Y.meta.sources,
        ...[...others, ...(left ? [left] : [])].flatMap(
          (e) => ROUTE_SOURCES[e.route] ?? [],
        ),
      ],
      assumptions,
    };
  },
);

/**
 * The day P can settle on this route, as HK 57.3(a) and HK 59.1(a) require.
 * P's own result can rest on another route that comes first; the residence and
 * the language requirements then give the day for this one (contracts §23).
 */
function principalDate(ctx: RuleContext): IsoDate | undefined {
  const { timeline, result } = ctx.principal!;
  const { simulationDate } = ctx;
  const due = principalApplicationDate(ctx, 'CL-HKBNO-RESIDENCE-5Y');
  if (due || !result.byRuleSet[RULE_SET]?.decidedBy) return due;
  const own = { timeline, simulationDate };
  const date = hongKongBnoResidence(own)?.applicationDate;
  if (!date) return undefined;
  const language = [settlementEnglish, settlementKol].map(
    (requirement) => requirement(own, date).status,
  );
  // As in P's own result: the exemption at 65 comes first, and what is missing
  // or falls short leaves a day to come open.
  const from = language.includes('FAIL') ? exemptAgeFrom(own) : undefined;
  const exempt = from && hongKongBnoResidence(own, from)?.applicationDate;
  if (exempt) return exempt;
  return date > askedOn(ctx) || language.every((status) => status === 'PASS')
    ? date
    : undefined;
}

/** HK 57.1–57.3, HK 59.1: a child under 18 or an adult dependant relative. */
export function hongKongBnoDependantPathway(
  ctx: RuleContext,
): DependantPathway | undefined {
  const { timeline, simulationDate, principal } = ctx;
  const kind = hongKongBnoDependant(timeline, simulationDate);
  if (kind !== 'CHILD' && kind !== 'RELATIVE') return undefined;
  const L = textFor(ctx);
  const years = cl.values.hongKongBnoQualifyingYears.value;
  const settled = principal && settledBy(principal.timeline, simulationDate);
  const assumptions = [
    kind === 'CHILD'
      ? L(
          '另一位父母须同时获批定居、已定居或为英国公民，除非主申请人是唯一在世的父母或负唯一抚养责任等（HK 57.4）；照护安排（HK 58.1、CHI 2.1）按满足处理。按申请日年龄判断：若到预计日期时已满 18 岁，届时须本人满 5 年（HK 62.1(b)）。',
          'The other parent must be granted settlement at the same time, already be settled or be a British citizen, unless the principal applicant is the sole surviving parent, has sole responsibility or similar (HK 57.4); the care arrangements (HK 58.1, CHI 2.1) are assumed to be met. Age is taken on the date of application: if the child is 18 or over by the projected date, they will need 5 years of their own then (HK 62.1(b)).',
        )
      : L(
          '与主申请人的亲属关系（父母、祖父母、兄弟姐妹或子女，HK 59.1）按申报处理。',
          'The family relationship with the principal applicant (parent, grandparent, brother, sister, son or daughter, HK 59.1) is taken as declared.',
        ),
    ...(settled ? [] : [notYetSettledAssumption(L)]),
  ];
  if (!principal) return { years, result: needsPrincipal(L, assumptions) };
  if (settled) {
    if (kind === 'CHILD') {
      return {
        years,
        start: addYears(simulationDate, -years),
        result: {
          status: 'PASS',
          explanation: L(
            `未满 ${cl.values.settlementMinorAge.value} 岁（HK 57.1）；主申请人已于 ${settled.date} 定居（或已成为英国公民），子女可申请定居（HK 57.3(b)），本人没有居留年限要求（HK 62.1(b)）。`,
            `Under ${cl.values.settlementMinorAge.value} (HK 57.1); the principal applicant settled (or became a British citizen) on ${settled.date}, so the child can apply for settlement (HK 57.3(b)) and has no residence requirement of their own (HK 62.1(b)).`,
          ),
          assumptions,
        },
      };
    }
    const own = hongKongBnoResidence(ctx)!;
    if (!own.applicationDate) {
      return {
        years,
        result: {
          status: 'FAIL',
          explanation: residencePending(own, years, L),
          assumptions,
        },
      };
    }
    const last = lastPermissionBefore(
      principal.timeline.episodes,
      settled.date,
    );
    if (
      last?.route !== 'HONG_KONG_BNO' ||
      (last.role !== 'MAIN' && last.dependantOf !== 'PARTNER')
    ) {
      return {
        years,
        start: own.start,
        applicationDate: own.applicationDate,
        result: {
          status: 'UNKNOWN',
          explanation: L(
            '现有资料未能确认主申请人定居前最后获批的是 BN(O) Status Holder、BN(O) Adult Child 或其伴侣许可（HK 59.1(b)）。若主申请人是英国公民，可独立满足 HK 59.1(c)；问卷无法确认其公民身份。',
            'The information provided does not confirm that the principal applicant’s last grant before settlement was as a BN(O) Status Holder, BN(O) Adult Child or their partner (HK 59.1(b)). British citizenship independently meets HK 59.1(c); the questionnaire does not establish whether the principal is a British citizen.',
          ),
          assumptions,
        },
      };
    }
    return {
      years,
      start: own.start,
      applicationDate: own.applicationDate,
      result: {
        status: 'PASS',
        explanation: L(
          `主申请人于 ${settled.date} 定居，定居前最后一次许可为 BN(O) Status Holder、BN(O) Adult Child 或其伴侣许可（HK 59.1(b)）。成年受养亲属本人也须满 ${years} 年连续居留（HK 62.1(b)），${own.applicationDate} 起可申请。`,
          `The principal applicant settled on ${settled.date} and their last grant before settlement was as a BN(O) Status Holder, BN(O) Adult Child or their partner (HK 59.1(b)). The adult dependant relative also needs ${years} years of continuous residence of their own (HK 62.1(b)), so they can apply from ${own.applicationDate}.`,
        ),
        assumptions,
      },
    };
  }
  // P must be the BN(O) main applicant or their partner (HK 57.3, HK 59.1(a)).
  const current = episodeOn(principal.timeline, simulationDate);
  const onRoute =
    current?.route === 'HONG_KONG_BNO' &&
    (current.role === 'MAIN' || current.dependantOf === 'PARTNER');
  const due = onRoute ? principalDate(ctx) : undefined;
  if (!due) {
    return {
      years,
      result: principalNotReady(ctx, onRoute, 'Hong Kong BN(O)', assumptions),
    };
  }
  const joint = jointApplication(
    due > simulationDate ? due : simulationDate,
    (from) =>
      kind === 'RELATIVE'
        ? hongKongBnoResidence(ctx, from)
        : childFiling(timeline, from, 'HONG_KONG_BNO'),
    (from) =>
      hongKongBnoResidence(
        { timeline: principal.timeline, simulationDate },
        from,
      ),
  );
  const adult = cl.values.settlementMinorAge.value;
  const [together, after] =
    kind === 'CHILD' ? ['57.3(a)', '57.3(b)'] : ['59.1(a)', '59.1(b)'];
  const otherRouteFirst = !principalSettlesBy(ctx, 'CL-HKBNO-RESIDENCE-5Y');
  if (
    !joint?.applicationDate ||
    (kind === 'CHILD' && !minorOn(timeline, joint.applicationDate))
  ) {
    const result = noJointApplication(L, assumptions);
    // P can still settle on the other route while the child is under 18.
    const from =
      otherRouteFirst && principal.result.byRuleSet[RULE_SET]?.earliestDate;
    if (kind === 'CHILD' && from && minorOn(timeline, from)) {
      result.explanation += L(
        `主申请人 ${from} 起可以按另一条路线（例如 Long Residence）申请定居；获批以后，子女只要还没满 ${adult} 岁，就可以申请（HK ${after}）。`,
        ` The principal applicant can apply for settlement on another route, such as Long Residence, from ${from}; once they are settled, the child can apply while still under ${adult} (HK ${after}).`,
      );
    }
    return { years, result };
  }
  const { applicationDate } = joint;
  const pending = principalOpenOn(
    ctx,
    'CL-HKBNO-RESIDENCE-5Y',
    applicationDate,
  ).open;
  if (otherRouteFirst) {
    assumptions.push(
      L(
        `主申请人按另一条路线（例如 Long Residence）可以更早定居。这里按其 BN(O) 路线的日期推算，因为一同申请时，主申请人须同时按 BN(O) 路线获批（HK ${together}）；主申请人先按另一条路线定居的，本人可在其定居后再申请（HK ${after}），可能更早。`,
        `The principal applicant could settle earlier on another route, such as Long Residence. Their Hong Kong BN(O) date is used here, because applying together requires them to be granted settlement on that route at the same time (HK ${together}); if they settle on the other route first, this person can apply after that (HK ${after}), possibly earlier.`,
      ),
    );
  }
  if (joint.principal.reliesOnSection3C) {
    const reference = joint.principal.referenceDate;
    assumptions.push(
      L(
        `共同递交日以主申请人在其许可有效期内递交有效定居申请为前提。假设主申请人留在英国，其申请在 ${reference} 仍待决定且未撤回，原许可按 Immigration Act 1971 section 3C 延续至该参考日。`,
        `The joint filing date assumes the principal applicant makes a valid settlement application while their permission is valid and stays in the UK. Their application must still be pending and not withdrawn on ${reference} for Immigration Act 1971 section 3C to extend their permission to that reference date.`,
      ),
    );
  }
  if (kind === 'CHILD') {
    return {
      years,
      start: addYears(applicationDate, -years),
      applicationDate,
      result: {
        ...restsOn(pending),
        explanation: L(
          `未满 ${cl.values.settlementMinorAge.value} 岁（HK 57.1）；随主申请人定居：主申请人可于 ${applicationDate} 申请，届时可一同申请（HK 57.3(a)）${ifPrincipalMeets(L, pending)}；子女本人没有居留年限要求（HK 62.1(b)）。`,
          `Under ${cl.values.settlementMinorAge.value} (HK 57.1); settling with the principal applicant, who can apply on ${applicationDate}, when they can apply together (HK 57.3(a))${ifPrincipalMeets(L, pending)}; the child has no residence requirement of their own (HK 62.1(b)).`,
        ),
        assumptions,
      },
    };
  }
  return {
    years,
    start: joint.start,
    applicationDate,
    result: {
      ...restsOn(pending),
      explanation: L(
        `随主申请人同时获批定居（HK 59.1(a)）：主申请人与本人最早可于 ${applicationDate} 一同申请${ifPrincipalMeets(L, pending)}；本人也须满 ${years} 年连续居留（HK 62.1(b)）。`,
        `Settling at the same time as the principal applicant (HK 59.1(a)): the earliest joint application date is ${applicationDate}${ifPrincipalMeets(L, pending)}; this person also needs ${years} years of continuous residence (HK 62.1(b)).`,
      ),
      assumptions,
    },
  };
}

export const clHkbnoDependant = defineRule(
  {
    id: 'CL-HKBNO-DEPENDANT',
    ruleSetId: RULE_SET,
    title: 'Hong Kong BN(O) 子女或 adult dependant relative 随主申请人定居',
    titleEn:
      'Hong Kong BN(O) child or adult dependant relative settling with the principal applicant',
    sources: [
      { srcId: 'SRC-020', locator: 'HK 57.1' },
      { srcId: 'SRC-020', locator: 'HK 57.2' },
      { srcId: 'SRC-020', locator: 'HK 57.3' },
      { srcId: 'SRC-020', locator: 'HK 57.4' },
      { srcId: 'SRC-020', locator: 'HK 58.1' },
      { srcId: 'SRC-020', locator: 'HK 59.1' },
      { srcId: 'SRC-020', locator: 'HK 62.1' },
    ],
    pendingDetails: [],
  },
  (ctx) => {
    const L = textFor(ctx);
    const age = cl.values.settlementMinorAge.value;
    const held = episodeOn(ctx.timeline, ctx.simulationDate);
    return (
      hongKongBnoDependantPathway(ctx)?.result ?? {
        status: 'FAIL',
        explanation:
          held?.route === 'HONG_KONG_BNO' && held.dependantOf === 'PARENT'
            ? L(
                `已满 ${age} 岁，不能再按未满 ${age} 岁的子女申请（HK 57.1）。`,
                `Aged ${age} or over, so an application as a child under ${age} is no longer possible (HK 57.1).`,
              )
            : L(
                '当前不是 Hong Kong BN(O) 未满 18 岁子女或 adult dependant relative 的 dependant 许可。',
                'Current permission is not as a Hong Kong BN(O) dependent child under 18 or adult dependant relative.',
              ),
      }
    );
  },
);
