import {
  currentLaw2026_11 as cl,
  ROUTE_GROUPS,
  routeNames,
} from '@uk-immigration/policy-data';
import { addDays, addYears, fullYears } from '../../dates';
import {
  applicationLocationIssue,
  episodeOn,
  finalGrant,
  permissionChanges,
  replaceSuperseded,
  settledBy,
  timelineAtFiling,
} from '../../residence';
import type { CurrentResidence } from '../../residence';
import { nameIn, textFor } from '../../rule';
import type { Lang } from '../../rule';
import type { Route, SourceRef } from '@uk-immigration/policy-data';
import type {
  ImmigrationEpisode,
  IsoDate,
  PersonTimeline,
  Rule,
  RuleContext,
  RuleResult,
} from '../../types';

export const RULE_SET = 'current-law-2026-11';

/** Uses permission start dates as the order of grants in the timeline. */
export function lastPermissionBefore(
  episodes: ImmigrationEpisode[],
  date: IsoDate,
): ImmigrationEpisode | undefined {
  return episodes
    .filter((e) => e.validFrom < date)
    .sort((a, b) => b.validFrom.localeCompare(a.validFrom))[0];
}

export const isSkilledWorker = (e: ImmigrationEpisode) =>
  e.route === 'SKILLED_WORKER' && e.role === 'MAIN';

// SW 21.2(a)–(h), GT 11.3(a)–(h). Waiting time under SW 21.2(i) is not
// modelled.
const SW_QUALIFYING_ROUTES: Route[] = [
  'SKILLED_WORKER',
  'GLOBAL_TALENT',
  'INNOVATOR_FOUNDER',
  'MINISTER_OF_RELIGION',
  'INTERNATIONAL_SPORTSPERSON',
  'SCALE_UP',
  'OVERSEAS_BUSINESS_REPRESENTATIVE',
  'TIER_1',
];
export const countsForSkilledWorker = (e: ImmigrationEpisode) =>
  e.role === 'MAIN' && SW_QUALIFYING_ROUTES.includes(e.route);

// "Qualifying period" in SRC-057: as the partner of a person on any of these.
const PARTNER_QUALIFYING_ROUTES: Route[] = SW_QUALIFYING_ROUTES.filter(
  (route) => route !== 'OVERSEAS_BUSINESS_REPRESENTATIVE',
);

// Routes whose dependent children are taken by the main applicant's own route.
const CHILD_ROUTES: Route[] = [
  ...SW_QUALIFYING_ROUTES,
  'UK_ANCESTRY',
  'FAMILY_PARTNER_OR_PARENT',
  'FAMILY_AND_PRIVATE_LIFE',
  'STUDENT',
  'GRADUATE',
  'HIGH_POTENTIAL_INDIVIDUAL',
  'GLOBAL_BUSINESS_MOBILITY',
  'TEMPORARY_WORKER',
];

/**
 * A dependent partner or child by the route the principal is on at the time:
 * settling with them as a Skilled Worker or Global Talent takes permission last
 * granted as their partner or child, on whichever route (SW 39.2(a), GT
 * 27.2(a)), and so it does for the child of an Appendix FM partner (SETF 10.3,
 * para 298(ii)(a)). A partner's only where that time counts for them
 * (SRC-057). A Hong Kong BN(O) dependant has to be on that route (HK 57.2).
 * Where the principal could settle on the dependant's route before leaving it,
 * the dependant can still follow them on that one.
 */
export function onPrincipalsRoute(
  person: PersonTimeline,
  {
    timeline: principal,
    applications = [],
  }: NonNullable<RuleContext['principal']>,
  simulationDate: IsoDate,
): PersonTimeline {
  const { settled, takenAsSettledOn } = principal;
  // The last permission recorded is taken as renewed, for both.
  const [last, own] = [principal, person]
    .map(finalGrant)
    .map((e) => (e && e.validTo >= simulationDate ? e : undefined));
  const heldOn = (date: IsoDate) =>
    episodeOn(principal, date) ??
    (last && last.validTo < date ? last : undefined);
  const theirsOn = (date: IsoDate) => {
    if (settled?.date && settled.date <= date) return settled.route;
    const held = heldOn(date);
    return held?.role === 'MAIN' ? held.route : undefined;
  };
  const couldSettle = [
    ...applications.map(({ day }) => day),
    ...(takenAsSettledOn ? [takenAsSettledOn] : []),
  ].map((day) => ({ day, route: theirsOn(day) }));
  const changes = [...permissionChanges(principal), settled?.date ?? ''].sort();
  return {
    ...person,
    episodes: person.episodes.flatMap((e) => {
      const held = e.heldAs ?? { route: e.route, from: e.validFrom };
      const child = e.dependantOf === 'PARENT';
      const shared: Route[] =
        e.role !== 'DEPENDANT'
          ? []
          : child && CHILD_ROUTES.includes(held.route)
            ? ['SKILLED_WORKER', 'GLOBAL_TALENT', 'FAMILY_PARTNER_OR_PARENT']
            : e.dependantOf === 'PARTNER' &&
                PARTNER_QUALIFYING_ROUTES.includes(held.route)
              ? ['SKILLED_WORKER', 'GLOBAL_TALENT']
              : [];
      const routeOn = (date: IsoDate) => {
        const theirs = theirsOn(date);
        return theirs &&
          shared.includes(theirs) &&
          !couldSettle.some(
            ({ day, route }) => day < date && route === held.route,
          )
          ? theirs
          : held.route;
      };
      const starts = [
        e.validFrom,
        ...changes.filter(
          (day) =>
            day > e.validFrom &&
            (day <= e.validTo || e === own) &&
            routeOn(day) !== routeOn(addDays(day, -1)),
        ),
      ];
      return starts.map((from, i) => {
        const route = routeOn(from);
        const validTo = starts[i + 1]
          ? addDays(starts[i + 1], -1)
          : from > e.validTo
            ? (episodeOn(principal, from)?.validTo ?? from)
            : e.validTo;
        return {
          ...e,
          route,
          validFrom: from,
          validTo,
          ...((route !== held.route || from !== held.from) && { heldAs: held }),
        };
      });
    }),
  };
}

/** The grant held on `date`, where they settle by another route than it says. */
export const heldOtherwise = (timeline: PersonTimeline, date: IsoDate) => {
  const held = episodeOn(timeline, date);
  return held?.heldAs && held.heldAs.route !== held.route
    ? { ...held, heldAs: held.heldAs }
    : undefined;
};

/** Why their own permission is enough for that, if it is on another route. */
export function byPrincipalsRoute(ctx: RuleContext) {
  const held = heldOtherwise(ctx.timeline, ctx.simulationDate);
  if (!held || !ctx.principal) return undefined;
  const L = textFor(ctx);
  const [own, theirs] = [held.heldAs.route, held.route].map((route) =>
    nameIn(L, routeNames[route]),
  );
  const fiveYear = onFiveYearFamilyChild(ctx);
  const source =
    held.route === 'SKILLED_WORKER'
      ? { srcId: 'SRC-004', locator: 'SW 39.2(a)' }
      : held.route === 'GLOBAL_TALENT'
        ? { srcId: 'SRC-021', locator: 'GT 27.2(a)' }
        : fiveYear
          ? { srcId: 'SRC-029', locator: 'para 298(ii)' }
          : { srcId: 'SRC-022', locator: 'SETF 10.3' };
  const partner = held.dependantOf === 'PARTNER';
  const adultAge = cl.values.settlementMinorAge.value;
  const settled = settledBy(ctx.principal.timeline, ctx.simulationDate);
  return {
    text:
      L(
        `登记的是${spaced(own)}随行许可，主申请人${settled ? '定居时' : ''}持${spaced(theirs)}许可：随主申请人定居`,
        `The permission recorded as a dependant is on ${own}, while the principal applicant ${settled ? 'held' : 'holds'} ${theirs} permission${settled ? ' when they settled' : ''}: settling with them takes `,
      ) +
      (fiveYear
        ? L(
            `，未满 ${adultAge} 岁的只要求有过限期许可，没有限定路线（para 298(ii)(a)），不用先换到主申请人的路线；已满 ${adultAge} 岁的要持有或持有过 Appendix FM 的子女许可（para 298(ii)(b)）。`,
            `limited leave on whichever route for a child under ${adultAge} (para 298(ii)(a)), so there is no need to switch to theirs first, and Appendix FM permission as a child, held now or before, from ${adultAge} on (para 298(ii)(b)).`,
          )
        : L(
            `只要求最近一次获批的是作为其${partner ? '伴侣' : '子女'}的许可，没有限定路线（${source.locator}），所以不用先换到主申请人的路线。`,
            `permission last granted as their ${partner ? 'partner' : 'child'}, without naming a route (${source.locator}), so there is no need to switch to theirs first.`,
          )),
    sources: [
      source,
      ...(partner
        ? [
            {
              srcId: 'SRC-057',
              locator: 'Qualifying period, Dependent Partners',
            },
          ]
        : []),
    ],
  };
}

/** They could sponsor a partner under Appendix FM on `date` (E-LTRP.1.2). */
const canSponsorPartner = (person: PersonTimeline, date: IsoDate) => {
  const held = episodeOn(person, date);
  return (
    !!settledBy(person, date) ||
    (!!held &&
      (isProtection(held) ||
        (held.role === 'MAIN' && held.route === 'STATELESS')))
  );
};

/**
 * Of a partner's earlier time: what is known to count, also what was left out
 * whether it was as a partner, or all that may count (`countsForPartner`).
 */
export type PartnerTime = 'KNOWN' | 'UNSAID' | 'POSSIBLE';

/**
 * Time towards the 5 years of a dependent partner of `principal`, whichever of
 * those routes they were on (SW 42.1, GT 30.1), or on Appendix FM as their
 * spouse (SRC-790), if their record shows that they could sponsor it. On
 * “Other” permission they may have, as with leave under Appendix EU.
 */
export const countsForPartner =
  (principal: PersonTimeline, time: PartnerTime = 'KNOWN') =>
  (e: ImmigrationEpisode): boolean =>
    e.role === 'DEPENDANT'
      ? PARTNER_QUALIFYING_ROUTES.includes(e.route) &&
        (e.dependantOf ? e.dependantOf === 'PARTNER' : time !== 'KNOWN')
      : e.route === 'FAMILY_PARTNER_OR_PARENT' &&
        (e.familyPermission
          ? e.familyPermission !== 'PARENT'
          : time !== 'KNOWN') &&
        (canSponsorPartner(principal, e.validFrom) ||
          (time === 'POSSIBLE' &&
            episodeOn(principal, e.validFrom)?.route === 'OTHER'));

/** A partner's route, and what other earlier time leaves open on it. */
export interface PartnerRoute<T> {
  route?: T;
  /** Only by that time could it be complete today. */
  toConfirm?: true;
  /** Only by that time does it have a day. */
  undated?: true;
  note: string;
}

/** A dependent partner's route `by` the earlier time that counts. */
export function partnerRoute<T extends { applicationDate?: IsoDate }>(
  ctx: RuleContext,
  paragraph: string,
  by: (time: PartnerTime) => T | undefined,
): PartnerRoute<T> {
  const { timeline, simulationDate, projectedFrom, principal } = ctx;
  const route = by('KNOWN');
  if (!principal) return { route, note: '' };
  const day = route?.applicationDate;
  const L = textFor(ctx);
  const sure = countsForPartner(principal.timeline);
  const sooner = (time: PartnerTime) => {
    const maybe = countsForPartner(principal.timeline, time);
    const other = timeline.episodes.some((e) => maybe(e) && !sure(e))
      ? by(time)
      : undefined;
    const first = other?.applicationDate;
    return first && (!day || first < day) ? { route: other, first } : undefined;
  };
  const unsaid = sooner('UNSAID');
  if (unsaid && unsaid.first <= (projectedFrom ?? simulationDate))
    return {
      route: unsaid.route,
      toConfirm: true,
      note:
        L(
          `以前有一段许可没有写明是不是伴侣许可，须确认是不是作为同一主申请人的伴侣持有（${paragraph}）：是的话，现在就可能满足年限。`,
          `The answers do not say whether earlier permission was as a partner. Check whether it was as the same main applicant’s partner (${paragraph}): if so, the years may be complete already.`,
        ) +
        (day
          ? L(
              `只算写明的，最早是 ${day}。`,
              ` Counting only what is known to be, the first day is ${day}.`,
            )
          : ''),
    };
  const change = day
    ? L('日期可能更早', 'the date may be earlier')
    : L('可能排得出日期', 'there may be a date');
  if (unsaid)
    return {
      route,
      ...(!day && { undated: true }),
      note: L(
        `以前有一段许可没有写明是不是伴侣许可，没有计入；补填它的种类以后，${change}。`,
        ` Earlier permission is not counted, as the answers do not say whether it was as a partner; once its type is filled in, ${change}.`,
      ),
    };
  // Also where the kind of that permission was left out.
  const possible = countsForPartner(principal.timeline, 'POSSIBLE');
  const kind = timeline.episodes.some(
    (e) => e.role === 'MAIN' && !e.familyPermission && possible(e),
  )
    ? L(
        '以前那段 Appendix FM 许可的种类也没有写明，还要确认是作为同一主申请人的伴侣持有的（SRC-790）。',
        ' The type of the earlier Appendix FM permission was left out too: check that it was as the same main applicant’s partner (SRC-790).',
      )
    : '';
  return {
    route,
    note: sooner('POSSIBLE')
      ? L(
          `以前的 Appendix FM 许可没有计入：主申请人那时的许可选的是"其他"，看不出能不能担保。那段许可属于 E-LTRP.1.2(d)–(e)、GEN.1.3(d)–(e)（SRC-024）所列、可以担保的种类的，${change}。${kind}`,
          ` Earlier Appendix FM permission is not counted: the main applicant’s permission then was entered as “Other”, which does not show whether they could sponsor it. If it was of a kind listed in E-LTRP.1.2(d)–(e) and GEN.1.3(d)–(e) (SRC-024), which can sponsor a partner, ${change}.${kind}`,
        )
      : '',
  };
}

/** `result` by that route, with what is left open. */
export const withOpenTime = (
  result: Omit<RuleResult, 'sources'>,
  { toConfirm, undated, note }: PartnerRoute<unknown>,
): Omit<RuleResult, 'sources'> =>
  toConfirm
    ? { status: 'UNKNOWN', explanation: note, assumptions: result.assumptions }
    : {
        ...result,
        ...(undated && { status: 'UNKNOWN' }),
        explanation: result.explanation + note,
      };

/**
 * A long trip across a switch of routes restarts the period over both. The
 * present route alone, with fewer days abroad, can be complete sooner.
 */
export const soonerPeriod = (
  whole: CurrentResidence | undefined,
  alone: CurrentResidence | undefined,
) =>
  alone?.applicationDate &&
  (!whole?.applicationDate || alone.applicationDate < whole.applicationDate)
    ? alone
    : whole;

export const partnerPeriodSources = [
  {
    srcId: 'SRC-057',
    locator: 'Qualifying period, Dependent Partners',
  },
  { srcId: 'SRC-790', locator: '5-year permission requirement: partners' },
  { srcId: 'SRC-024', locator: 'E-LTRP.1.2' },
];

/** What a dependent partner's 5 years are taken to be. */
export const partnerPeriodAssumption = (
  L: Lang,
  period: string,
  relationship: string,
) => {
  const names = PARTNER_QUALIFYING_ROUTES.map((r) => nameIn(L, routeNames[r]));
  return L(
    `只计连续的 dependent partner 许可：主申请人在${names.join('、')}路线上时的都合并计入（${period}，SRC-057），假设都是作为同一主申请人的伴侣。以前持有的 Appendix FM 配偶或伴侣许可也计入（SRC-790），假设就是由这位主申请人担保的，由前任担保的不能算；他的记录还要显示当时可以担保：已经定居，或持有保护身份、无国籍许可（SRC-024 E-LTRP.1.2）。Appendix Relationship with Partner（${relationship}）未核对。`,
    `Only continuous dependent partner permission is counted, with the main applicant on any of these routes: ${names.join(', ')} (${period}, SRC-057). All of it is assumed to be as the same main applicant’s partner. Earlier Appendix FM permission as a spouse or partner counts too (SRC-790), assuming that this main applicant sponsored it: permission sponsored by a former partner does not count. Their record also has to show that they could sponsor it then: settled, or with protection status or permission as a stateless person (SRC-024 E-LTRP.1.2). Appendix Relationship with Partner (${relationship}) is not checked.`,
  );
};

/**
 * For an adjoining permission entered as "Other" and so left out of a period
 * that is not complete: two routes that count had no option of their own before.
 */
export const olderRouteHint = (
  residence: CurrentResidence | undefined,
  simulationDate: IsoDate,
  L: Lang,
) =>
  residence?.before?.route === 'OTHER' &&
  residence.before.role === 'MAIN' &&
  residence.applicationDate !== simulationDate
    ? [
        L(
          `截至 ${residence.before.validTo} 的许可选的是"其他"，没有计入。若是 Tier 1（Entrepreneur、Investor、General）或 Representative of an Overseas Business，请改选对应的选项，这段时间就会计入。`,
          `The permission up to ${residence.before.validTo} was entered as “Other” and is not counted. If it was Tier 1 (Entrepreneur, Investor or General) or Representative of an Overseas Business, choose that option instead and the time will count.`,
        ),
      ]
    : [];

export function onSkilledWorker(
  timeline: PersonTimeline,
  date: IsoDate,
): boolean {
  const current = episodeOn(timeline, date);
  return current !== undefined && isSkilledWorker(current);
}

/** Main applicant on `route` on `date`. */
const onMain = (timeline: PersonTimeline, date: IsoDate, route: Route) => {
  const current = episodeOn(timeline, date);
  return current?.route === route && current.role === 'MAIN';
};

export const onHongKongBno = (timeline: PersonTimeline, date: IsoDate) =>
  onMain(timeline, date, 'HONG_KONG_BNO');

export const onGlobalTalent = (timeline: PersonTimeline, date: IsoDate) =>
  onMain(timeline, date, 'GLOBAL_TALENT');

export const onUkAncestry = (timeline: PersonTimeline, date: IsoDate) =>
  onMain(timeline, date, 'UK_ANCESTRY');

export const onInnovatorFounder = (timeline: PersonTimeline, date: IsoDate) =>
  onMain(timeline, date, 'INNOVATOR_FOUNDER');

export const onPrivateLife = (timeline: PersonTimeline, date: IsoDate) =>
  onMain(timeline, date, 'FAMILY_AND_PRIVATE_LIFE');

/** Appendix FM partner on the date (any kind but PARENT, contracts §12.8). */
export function onFamilyPartner(timeline: PersonTimeline, date: IsoDate) {
  return (
    onMain(timeline, date, 'FAMILY_PARTNER_OR_PARENT') &&
    episodeOn(timeline, date)!.familyPermission !== 'PARENT'
  );
}

/** Appendix FM partner on the 10-year route on the date. */
export const onFamilyPartnerTenYear = (
  timeline: PersonTimeline,
  date: IsoDate,
) =>
  onFamilyPartner(timeline, date) &&
  episodeOn(timeline, date)!.familyPermission === 'PARTNER_TEN_YEAR';

export const isFiveYearPartnerGrant = (episode: ImmigrationEpisode) =>
  episode.route === 'FAMILY_PARTNER_OR_PARENT' &&
  episode.role === 'MAIN' &&
  episode.familyPermission === 'PARTNER_FIVE_YEAR';

export const hasFamilyPartnerFiveYear = (timeline: PersonTimeline) =>
  timeline.episodes.some(isFiveYearPartnerGrant);

/** Appendix FM partner on the 5-year route on the date. */
export const onFamilyPartnerFiveYear = (
  timeline: PersonTimeline,
  date: IsoDate,
) =>
  onFamilyPartner(timeline, date) &&
  episodeOn(timeline, date)!.familyPermission === 'PARTNER_FIVE_YEAR';

/** The episode on `date` if it is a dependant one on `route`. */
const dependantOn = (timeline: PersonTimeline, date: IsoDate, route: Route) => {
  const current = episodeOn(timeline, date);
  return current?.route === route && current.role === 'DEPENDANT'
    ? current
    : undefined;
};

export const minorOn = (timeline: PersonTimeline, date: IsoDate) =>
  fullYears(timeline.dateOfBirth, date) < cl.values.settlementMinorAge.value;

/**
 * Hong Kong BN(O) dependant on `date` (contracts §15.3): OWN = a partner or a
 * child aged 18 or over, assessed on their own 5 years (HK 62.1); CHILD =
 * under 18 (HK 57); RELATIVE = adult dependant relative (HK 59.1).
 */
export function hongKongBnoDependant(
  timeline: PersonTimeline,
  date: IsoDate,
): 'OWN' | 'CHILD' | 'RELATIVE' | undefined {
  const of = dependantOn(timeline, date, 'HONG_KONG_BNO')?.dependantOf;
  if (of === 'PARTNER') return 'OWN';
  if (of === 'PARENT') return minorOn(timeline, date) ? 'CHILD' : 'OWN';
  return of === 'RELATIVE' ? 'RELATIVE' : undefined;
}

/** Global Talent dependent partner or child on `date` (GT 25–34). */
export function globalTalentDependant(
  timeline: PersonTimeline,
  date: IsoDate,
): 'PARTNER' | 'PARENT' | undefined {
  const of = dependantOn(timeline, date, 'GLOBAL_TALENT')?.dependantOf;
  return of === 'PARTNER' || of === 'PARENT' ? of : undefined;
}

/** Child of an Appendix FM partner or parent on `date`. */
export const onFamilyChild = (timeline: PersonTimeline, date: IsoDate) =>
  dependantOn(timeline, date, 'FAMILY_PARTNER_OR_PARENT')?.dependantOf ===
  'PARENT';

/**
 * The Appendix FM permission the principal settles from: their current one,
 * the one on the day a comparison takes them as settled first (contracts
 * §24), or the last one before settling on that route.
 */
export function principalFamilyPermission(
  ctx: RuleContext,
): ImmigrationEpisode['familyPermission'] | 'NOT_ON_ROUTE' {
  const { timeline: p, settling } = ctx.principal!;
  const settled = settledBy(p, ctx.simulationDate);
  if (!settled) {
    const current = settling
      ? episodeOn(timelineAtFiling(p, settling.day), settling.day)
      : episodeOn(p, ctx.simulationDate);
    return current?.route === 'FAMILY_PARTNER_OR_PARENT' &&
      current.role === 'MAIN'
      ? current.familyPermission
      : 'NOT_ON_ROUTE';
  }
  if (settled.route !== 'FAMILY_PARTNER_OR_PARENT') return 'NOT_ON_ROUTE';
  return p.episodes
    .filter(
      (e) =>
        e.route === 'FAMILY_PARTNER_OR_PARENT' &&
        e.role === 'MAIN' &&
        e.validFrom <= settled.date,
    )
    .sort((a, b) => (a.validFrom < b.validFrom ? -1 : 1))
    .at(-1)?.familyPermission;
}

/**
 * The child of a 5-year route partner, who settles under Part 8 para 298
 * (last sentence of D-LTRC.1.1, contracts §16.5). Needs the principal.
 */
export function onFiveYearFamilyChild(ctx: RuleContext): boolean {
  return (
    ctx.principal !== undefined &&
    onFamilyChild(ctx.timeline, ctx.simulationDate) &&
    principalFamilyPermission(ctx) === 'PARTNER_FIVE_YEAR'
  );
}

/**
 * The paragraph that takes nationality as meeting English for settlement.
 * 5-year partners (E-ILRP.1.6) and their children (Part 8 para 298(vii)) come
 * under Appendix KoLL; the rest, the 10-year family route included (SETF 5.2,
 * 15.2), under Appendix English Language.
 */
export const nationalityEnglishSource = (ctx: RuleContext): SourceRef =>
  onFamilyPartnerFiveYear(ctx.timeline, ctx.simulationDate) ||
  onFiveYearFamilyChild(ctx)
    ? { srcId: 'SRC-025', locator: 'KoLL 2.2(a)(i), 4.8–4.10' }
    : { srcId: 'SRC-014', locator: 'EL 4.1' };

// Refugee status or humanitarian protection under current law, whichever
// Earned Settlement protection route the user entered (contracts §14.3).
export const PROTECTION_ROUTES: Route[] = [
  'CORE_PROTECTION',
  'PROTECTION_WORK_AND_STUDY',
  'SAFE_AND_LEGAL',
  'LEGACY_SAFE_AND_LEGAL',
];

export const isProtection = (e: ImmigrationEpisode) =>
  e.role === 'MAIN' && PROTECTION_ROUTES.includes(e.route);

/** STP 1.3: permission currently held or last granted, even if expired. */
export function protectionPermission(timeline: PersonTimeline, date: IsoDate) {
  const permission =
    episodeOn(timeline, date) ?? lastPermissionBefore(timeline.episodes, date);
  return permission && isProtection(permission) ? permission : undefined;
}

export const onProtection = (timeline: PersonTimeline, date: IsoDate) =>
  protectionPermission(timeline, date) !== undefined;

// Routes modelled for main applicants only: their dependants are out of scope.
export const MAIN_ONLY_ROUTES: Route[] = [
  'HONG_KONG_BNO',
  'GLOBAL_TALENT',
  'FAMILY_PARTNER_OR_PARENT',
  ...PROTECTION_ROUTES,
  'UK_ANCESTRY',
  'INNOVATOR_FOUNDER',
  'FAMILY_AND_PRIVATE_LIFE',
];

/**
 * `timeline` with the answers that the length of a period turns on, where left
 * out, as the shortest period has them (contracts §23).
 */
export const withShortestPeriods = (
  timeline: PersonTimeline,
): PersonTimeline => ({
  ...timeline,
  episodes: timeline.episodes.map((e) => ({
    ...e,
    // Also where the endorsement is given but not its criteria (GT 11.1–11.2).
    globalTalentEndorsement: 'PRIZE',
    familyPermission: e.familyPermission ?? 'PARTNER_FIVE_YEAR',
    privateLifeRoute: e.privateLifeRoute ?? 'YOUNG_ADULT',
  })),
});

/** In Chinese text, a name that starts with a Latin letter takes a space. */
export const spaced = (name: string) =>
  /^[A-Za-z]/.test(name) ? ` ${name}` : name;

export const isSkilledWorkerDependant = (e: ImmigrationEpisode) =>
  e.route === 'SKILLED_WORKER' && e.role === 'DEPENDANT';

export const isSkilledWorkerPartner = (e: ImmigrationEpisode) =>
  isSkilledWorkerDependant(e) && e.dependantOf === 'PARTNER';

/** SW 39.1(b)(i): the current partner already held partner permission when P settled. */
export function hasSettledSkilledWorkerPartner(
  timeline: PersonTimeline,
  principal: PersonTimeline,
  date: IsoDate,
): boolean {
  const settled = principal.settled;
  return (
    settled?.route === 'SKILLED_WORKER' &&
    settled.date !== '' &&
    settled.date <= date &&
    onSkilledWorkerPartner(timeline, date) &&
    onSkilledWorkerPartner(timeline, settled.date)
  );
}

export function onSkilledWorkerPartner(
  timeline: PersonTimeline,
  date: IsoDate,
): boolean {
  const current = episodeOn(timeline, date);
  return current !== undefined && isSkilledWorkerPartner(current);
}

export function onSkilledWorkerChild(
  timeline: PersonTimeline,
  date: IsoDate,
): boolean {
  const current = episodeOn(timeline, date);
  return (
    current !== undefined &&
    isSkilledWorkerDependant(current) &&
    current.dependantOf === 'PARENT'
  );
}

export function selectsSkilledWorkerSettledChild(
  timeline: PersonTimeline,
  date: IsoDate,
): boolean {
  return (
    timeline.skilledWorkerSettledChild === true &&
    !onSkilledWorkerChild(timeline, date)
  );
}

/** A dependant on `date`, or a child settling as one from other permission. */
export const settlesWithPrincipal = (timeline: PersonTimeline, date: IsoDate) =>
  episodeOn(timeline, date)?.role === 'DEPENDANT' ||
  selectsSkilledWorkerSettledChild(timeline, date);

/**
 * The permission on which someone would settle with a main applicant, whose
 * details are then asked for (contracts §23): today's, if held as a dependant,
 * or the first recorded for later on which either column reads them.
 */
export function permissionWithPrincipal(
  person: PersonTimeline,
  date: IsoDate,
): ImmigrationEpisode | undefined {
  const timeline = replaceSuperseded(person);
  const current = episodeOn(timeline, date);
  if (current?.role === 'DEPENDANT') return current;
  return timeline.episodes
    .filter(
      ({ role, route, validFrom }) =>
        role === 'DEPENDANT' &&
        validFrom > date &&
        (route === 'HONG_KONG_BNO'
          ? hongKongBnoDependant(timeline, validFrom) !== 'OWN'
          : ROUTE_GROUPS[route].some((group) =>
              ['CORE_PERMISSION', 'FAMILY_AND_PRIVATE_LIFE'].includes(group),
            )),
    )
    .sort((a, b) => a.validFrom.localeCompare(b.validFrom))[0];
}

/** SW 39.1(b)(ii) is an alternative to the permission held at P's settlement. */
export function usesSkilledWorkerChildBirth(
  timeline: PersonTimeline,
  principal: PersonTimeline | undefined,
  date: IsoDate,
): boolean {
  const settled = principal && settledBy(principal, date);
  return (
    settled?.route === 'SKILLED_WORKER' &&
    settled.date !== '' &&
    (timeline.skilledWorkerSettledChild === true ||
      onSkilledWorkerChild(timeline, date)) &&
    !(
      onSkilledWorkerChild(timeline, date) &&
      onSkilledWorkerChild(timeline, settled.date)
    ) &&
    (!timeline.dateOfBirth || timeline.dateOfBirth <= settled.date)
  );
}

export function skilledWorkerChildBirthFields(
  timeline: PersonTimeline,
  principal: PersonTimeline | undefined,
  date: IsoDate,
) {
  const birth = usesSkilledWorkerChildBirth(timeline, principal, date);
  const evidence =
    birth &&
    timeline.skilledWorkerChildBirth?.bornInUk === true &&
    !!timeline.dateOfBirth &&
    timeline.dateOfBirth < principal!.settled!.date;
  const filing = timeline.skilledWorkerChildBirth?.filing;
  return {
    birth,
    evidence,
    confirmedFiling: evidence && filing?.date === date ? filing : undefined,
    care:
      evidence &&
      fullYears(timeline.dateOfBirth, date) <
        cl.values.settlementMinorAge.value,
  };
}

export const crResidenceSources = [
  { srcId: 'SRC-008', locator: 'CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3' },
  // Travel days are not absences (A1#17).
  { srcId: 'SRC-057', locator: 'Count whole days' },
];

/** Explain when the declared travel prevents confirming an in-country filing. */
export function applicationPresence(
  timeline: PersonTimeline,
  date: IsoDate,
  L: Lang,
): Omit<RuleResult, 'sources'> | undefined {
  const issue = applicationLocationIssue(timeline, date);
  if (issue === 'FAIL') {
    return {
      status: 'FAIL',
      explanation: L(
        `已申报的行程显示申请日 ${date} 在英国境外。此路线要求申请时人在英国。`,
        `The travel record places the applicant outside the UK on ${date}. This route requires the applicant to be in the UK when applying.`,
      ),
    };
  }
  if (issue === 'UNKNOWN') {
    return {
      status: 'UNKNOWN',
      explanation: L(
        `申报的行程无法确定 ${date} 递交申请时是否在英国。`,
        `The travel record does not establish whether the applicant was in the UK when applying on ${date}.`,
      ),
    };
  }
  return undefined;
}

export const absenceAssumption = (L: Lang) =>
  L(
    '缺席按 CR 3.1–3.2 计算，只计出境与返英之间在境外度过的整天；旧许可规则按许可起始日推定，CR 3.4 的豁免理由未建模。',
    'Absences follow CR 3.1–3.2 and count only whole days abroad between departure and return. The permission start date is used to infer whether the old permission rules apply. CR 3.4 exemptions are outside the model.',
  );

const SECTION_3C = 'Immigration Act 1971 section 3C';

/**
 * What a filing day that rests on section 3C assumes: the application still
 * pending on the day counted back from, and no other permission taken up.
 * `principal`: theirs, for a dependant who applies with them.
 */
export function section3CAssumptions(
  timeline: PersonTimeline,
  residence: CurrentResidence | undefined,
  L: Lang,
  principal = false,
): string[] {
  if (!residence?.reliesOnSection3C) return [];
  const { applicationDate, referenceDate } = residence;
  const [next] = timeline.episodes
    .filter((e) => e.validFrom > applicationDate!)
    .sort((a, b) => a.validFrom.localeCompare(b.validFrom));
  const route = next && nameIn(L, routeNames[next.route]);
  return [
    principal
      ? L(
          `共同递交日以主申请人在其许可有效期内递交有效定居申请为前提。假设主申请人留在英国，其申请在 ${referenceDate} 仍待决定且未撤回，原许可按 ${SECTION_3C} 延续至该参考日。`,
          `The joint filing date assumes the principal applicant makes a valid settlement application while their permission is valid and stays in the UK. Their application must still be pending and not withdrawn on ${referenceDate} for ${SECTION_3C} to extend their permission to that reference date.`,
        )
      : L(
          `此日期以在许可到期前有效递交定居申请为前提。假设你留在英国，申请在 ${referenceDate} 仍待决定且未撤回，原许可按 ${SECTION_3C} 延续至该参考日。`,
          `This date assumes you make a valid settlement application before your permission expires, stay in the UK, and the application is still pending and has not been withdrawn on ${referenceDate}, so ${SECTION_3C} extends your permission to that reference date.`,
        ),
    ...(next
      ? [
          principal
            ? L(
                `主申请人登记的 ${next.validFrom} 起的${spaced(route!)}许可当作还没有取得：递交定居申请以后、决定以前，假设主申请人不再申请别的许可。`,
                `The ${route} permission recorded for the principal applicant from ${next.validFrom} is taken as not granted yet: between applying for settlement and the decision, they are assumed to apply for no other permission.`,
              )
            : L(
                `你登记的 ${next.validFrom} 起的${spaced(route!)}许可当作还没有取得：递交定居申请以后、决定以前，假设你不再申请别的许可。`,
                `The ${route} permission you recorded from ${next.validFrom} is taken as not granted yet: between applying for settlement and the decision, you are assumed to apply for no other permission.`,
              ),
        ]
      : []),
  ];
}

/** `rule`, with the basis of section 3C in its sources where its day rests on it. */
export const citingSection3C = (rule: Rule): Rule => ({
  ...rule,
  evaluate: (ctx) => {
    const result = rule.evaluate(ctx);
    return result.assumptions?.some((text) => text.includes(SECTION_3C))
      ? {
          ...result,
          sources: [
            ...result.sources,
            { srcId: 'SRC-055', locator: 's 3C(1)–(3)' },
            { srcId: 'SRC-057', locator: 'Time spent on 3C or 3D leave' },
          ],
        }
      : result;
  },
});

export function residenceAssumptions(
  timeline: PersonTimeline,
  applied: IsoDate,
  residence: CurrentResidence | undefined,
  L: Lang,
): string[] {
  if (!residence) return [];
  const { start, completion, referenceDate, deductedDays } = residence;
  const ordered = [...timeline.episodes].sort((a, b) =>
    a.validFrom.localeCompare(b.validFrom),
  );
  let coveredTo = ordered[0]?.validTo;
  const hasGap = ordered.slice(1).some((episode) => {
    const gap = episode.validFrom > addDays(coveredTo, 1);
    if (episode.validTo > coveredTo) coveredTo = episode.validTo;
    return gap;
  });
  return [
    ...(referenceDate !== applied && residence.applicationDate === applied
      ? [
          L(
            `按 CR 1.1 从 ${referenceDate} 回溯检查，合格期于 ${completion} 满期。申请日仍为 ${applied}。`,
            `Under CR 1.1 the period is assessed as of ${referenceDate} and completes on ${completion}. The application date remains ${applied}.`,
          ),
        ]
      : []),
    ...section3CAssumptions(timeline, residence, L),
    ...(deductedDays
      ? [
          L(
            `自 ${start} 起的连续期按 CR 4.2 扣除 ${deductedDays} 天无许可空档。`,
            `The continuous period from ${start} excludes ${deductedDays} days without permission under CR 4.2.`,
          ),
        ]
      : []),
    ...(hasGap
      ? [
          L(
            '许可记录的空档按无许可处理。CR 4.1(d)(i)、(ii)、(iv) 所需的递交和审批资料未收集，不能据此保留连续性。符合 CR 4.3 的 2020 年宽限期按已申报行程判断。',
            'Gaps in the permission record are treated as time without permission. The dates and decisions needed to confirm CR 4.1(d)(i), (ii) and (iv) are unavailable. Declared travel is used to assess the 2020 grace period under CR 4.3.',
          ),
        ]
      : []),
  ];
}

export function residenceCompleted(
  residence: CurrentResidence,
  applied: IsoDate,
  years: number,
  L: Lang,
): string {
  return residence.completion > applied
    ? L(
        `于 ${residence.completion} 满 ${years} 年，落在 ${applied} 申请的 CR 1.1 参考期内`,
        `${years} years completed on ${residence.completion}, within the CR 1.1 reference window for ${applied}`,
      )
    : L(`已满 ${years} 年`, `${years} years completed`);
}

export function residencePending(
  residence: CurrentResidence,
  years: number,
  L: Lang,
): string {
  if (!residence.applicationDate) {
    return L(
      '按已申报的许可和行程，无法给出满足居留要求的申请日',
      'the recorded permissions and travel do not support an application date for the residence requirement',
    );
  }
  return L(
    `预计 ${residence.completion} 满 ${years} 年，按 CR 1.1 最早于 ${residence.applicationDate} 满足申请的居留年限条件`,
    `expected to complete ${years} years on ${residence.completion}; the earliest projected application date for the residence requirement is ${residence.applicationDate} under CR 1.1`,
  );
}

/**
 * When `years` from `start` are complete, on a route with its own provision for
 * them, or what the permissions recorded for later leave of that day: `counted`
 * is the start of the years that do get complete, if any do.
 */
export function completesFrom(
  start: IsoDate,
  years: number,
  counted: IsoDate | undefined,
  L: Lang,
): string {
  const due = addYears(start, years);
  if (counted === start)
    return L(`${due} 满 ${years} 年`, `${years} years are completed on ${due}`);
  const again = counted && addYears(counted, years);
  return L(
    `登记的许可在 ${due} 满 ${years} 年以前有空档或转到别的路线，${again ? `从 ${counted} 重新起算，${again} 满 ${years} 年` : '连续期间会中断'}`,
    `the recorded permissions have a gap or change to another route before ${years} years are completed on ${due}, ${again ? `so the period starts again on ${counted} and is completed on ${again}` : 'which breaks the continuous period'}`,
  );
}
