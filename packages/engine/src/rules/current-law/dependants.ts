import { textFor } from '../../rule';
import {
  episodeOn,
  nextPermissionFiling,
  permissionChanges,
  timelineAtFiling,
} from '../../residence';
import type { CurrentResidence } from '../../residence';
import type { Lang } from '../../rule';
import type {
  ImmigrationEpisode,
  IsoDate,
  PersonTimeline,
  PrincipalApplication,
  PrincipalNeeds,
  RuleContext,
  RuleId,
  RuleOutcome,
  RuleResult,
} from '../../types';
import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import type { Route } from '@uk-immigration/policy-data';
import { RULE_SET } from './shared';

// Dependants of Hong Kong BN(O), Global Talent and Appendix FM partners
// (contracts §15). Each pathway gives the rule's result and, when it passes,
// the start and years of the candidate.

export interface DependantPathway {
  years: number;
  start?: IsoDate;
  applicationDate?: IsoDate;
  /** P's that the day rests on, unless both apply on the shared route. */
  application?: PrincipalApplication;
  /** P settles first (settlesFirst). */
  settlesOn?: IsoDate;
  /** P could apply on `applicationDate` too: it does not rest on this. */
  alsoTogether?: boolean;
  /** Where P settles first: the day on which both could apply instead. */
  togetherOn?: IsoDate;
  /** P is taken as settled on this day (RuleContext.principal.settling). */
  takenAsSettledOn?: IsoDate;
  result: Omit<RuleResult, 'sources'>;
}

type Holds = (episode: ImmigrationEpisode) => boolean;

/** P's current-law result. */
export const principalLaw = (ctx: RuleContext) =>
  ctx.principal?.result.byRuleSet[RULE_SET];

/**
 * The first day on which P can have applied: the one their result gives, or
 * this one where a look ahead is past it (contracts §23).
 */
export const principalFrom = (ctx: RuleContext): IsoDate | undefined => {
  const due = principalLaw(ctx)?.earliestDate;
  return due && (due > ctx.simulationDate ? due : ctx.simulationDate);
};

/** `date` is today, on which P has not settled yet. */
export const isToday = (ctx: RuleContext, date: IsoDate) =>
  !ctx.projectedFrom && date === ctx.simulationDate;

const holdsOn = (timeline: PersonTimeline, date: IsoDate, holds: Holds) => {
  const episode = episodeOn(timeline, date);
  return !!episode && holds(episode);
};

/**
 * The days after `date` on which P's permission changes, or a trip starts or
 * ends. The last permission recorded is taken as renewed.
 */
const changesAfter = (timeline: PersonTimeline, date: IsoDate) =>
  [
    ...permissionChanges(timeline).slice(0, -1),
    ...timeline.absences.flatMap(({ from, to }) => [from, to]),
  ].filter((day) => day > date);

/**
 * `application` as P can make it from `date` on, if still at all: another
 * route, a gap or a long trip since the day it is for can put it off or end it.
 */
const asFrom = (
  { principal }: RuleContext,
  application: PrincipalApplication,
  date: IsoDate,
): PrincipalApplication | undefined =>
  changesAfter(principal!.timeline, application.day).some((day) => day <= date)
    ? principal!
        .applicationsFrom?.(date)
        .find(({ residence }) => residence === application.residence)
    : { ...application, day: date };

/** P's applications, with those that a later change puts off. */
const theirApplications = (ctx: RuleContext) =>
  (ctx.principal?.applications ?? []).flatMap((application) => [
    application,
    ...changesAfter(ctx.principal!.timeline, application.day).flatMap(
      (change) => {
        const then = asFrom(ctx, application, change);
        return then && then.day > change ? [then] : [];
      },
    ),
  ]);

/** The first day after `from`, and before `due` if any, of one of those. */
export const principalNext = (ctx: RuleContext, from: IsoDate, due?: IsoDate) =>
  theirApplications(ctx)
    .map(({ day }) => day)
    .filter((day) => day > from && (!due || day < due))
    .sort()[0];

/**
 * P's applications by `by`, for a dependant who applies then: the one that
 * leaves the least open first, then the earliest. P has to settle holding
 * permission on the dependant's route, so not one made on another that is
 * recorded for later, except where P can settle on `any`.
 */
export const principalApplications = (
  ctx: RuleContext,
  by: IsoDate,
  any = false,
) =>
  theirApplications(ctx)
    .filter(
      ({ day, route }) =>
        day <= by &&
        (any ||
          !route ||
          route === episodeOn(ctx.timeline, ctx.simulationDate)?.route),
    )
    .sort(
      (a, b) =>
        a.open.length - b.open.length ||
        a.day.localeCompare(b.day) ||
        a.years - b.years,
    );

/**
 * P's first application from `from` on, on whichever route, on a day on which
 * the dependant holds permission as that.
 */
export const firstWhileHeld = (
  { timeline, principal }: RuleContext,
  from: IsoDate,
  holds: Holds,
): PrincipalApplication | undefined =>
  principal!
    .applicationsFrom?.(from)
    .filter(({ day }) => holdsOn(timelineAtFiling(timeline, day), day, holds))
    .sort(
      (a, b) => a.day.localeCompare(b.day) || a.open.length - b.open.length,
    )[0];

/** What P still needs, to have settled when a dependant applies on `by`. */
export const principalOpen = (ctx: RuleContext, by: IsoDate): RuleOutcome[] =>
  principalApplications(ctx, by)[0]?.open ?? [];

/**
 * The first day from P's application to `last` on which it can be made and both
 * held permission on the dependant's route. The last grants are taken as renewed
 * up to `by`, when the dependant applies.
 */
export function bothHold(
  ctx: RuleContext,
  by: IsoDate,
  application: PrincipalApplication,
  principalHolds: Holds,
  holds: Holds,
  last = by,
): IsoDate | undefined {
  const own = timelineAtFiling(ctx.timeline, by);
  const principal = timelineAtFiling(ctx.principal!.timeline, by);
  const settlesOn = [application.day, ...own.episodes.map((e) => e.validFrom)]
    .filter((day) => application.day <= day)
    .flatMap((day) => asFrom(ctx, application, day)?.day ?? [])
    .filter((day) => day <= by && day <= last)
    .sort()
    .find(
      (day) =>
        holdsOn(own, day, holds) && holdsOn(principal, day, principalHolds),
    );
  // Put off since, it is another application.
  return theirApplications(ctx).some(
    ({ residence, day }) =>
      residence === application.residence &&
      day > application.day &&
      !!settlesOn &&
      day <= settlesOn,
  )
    ? undefined
    : settlesOn;
}

/** P settles before the dependant applies. */
export interface SettlesFirst {
  application: PrincipalApplication;
  settlesOn: IsoDate;
}

/**
 * A dependant can also apply once P has settled, on whichever route, if both
 * held permission on the dependant's route then (SW 39.1(b), GT 27.1(b), SETF
 * 12.1(b)). On the dependant's very day only by another route than `shared`,
 * which would be together.
 */
export function settlesFirst(
  ctx: RuleContext,
  by: IsoDate,
  shared: RuleId,
  principalHolds: Holds,
  holds: Holds,
): SettlesFirst | undefined {
  for (const application of principalApplications(ctx, by)) {
    const { residence } = application;
    const settlesOn = bothHold(ctx, by, application, principalHolds, holds);
    if (settlesOn && (settlesOn < by || residence !== shared))
      return { application, settlesOn };
  }
}

/** P taken as settled first, if both held that permission then. */
export function takenAsSettled(
  ctx: RuleContext,
  principalHolds: Holds,
  holds: Holds,
) {
  const { settling, timeline } = ctx.principal ?? {};
  return settling &&
    holdsOn(ctx.timeline, settling.day, holds) &&
    holdsOn(
      timelineAtFiling(timeline!, settling.day),
      settling.day,
      principalHolds,
    )
    ? settling
    : undefined;
}

/** What P's application on `date`, by that residence, still needs. */
export const principalOpenOn = (
  ctx: RuleContext,
  residence: RuleId,
  date: IsoDate,
): PrincipalNeeds => ctx.principal?.openOn?.(residence, date) ?? { open: [] };

export const titlesOf = (rules: { title: string }[], L: Lang) =>
  L(
    rules.map((r) => `「${r.title}」`).join(''),
    rules.map((r) => `“${r.title}”`).join(', '),
  );

/** The end of a sentence that rests on what P still needs. */
export const ifPrincipalMeets = (L: Lang, open: RuleOutcome[]) =>
  open.length
    ? L(
        `，前提是主申请人的${titlesOf(open, L)}得到满足或确认`,
        `, if the principal applicant’s ${titlesOf(open, L)} can be met or confirmed`,
      )
    : '';

/** The status of a result that says so, and the same list as a field. */
export const restsOn = (
  open: RuleOutcome[],
): Pick<RuleResult, 'status' | 'principalNeeds'> =>
  open.length
    ? {
        status: 'UNKNOWN',
        principalNeeds: open.flatMap(({ id, title, status }) =>
          status === 'PASS' ? [] : [{ id, title, status }],
        ),
      }
    : { status: 'PASS' };

/** Why P cannot settle yet, for a text that says so. */
export const principalLacks = (ctx: RuleContext, L: Lang) => {
  const lacks = ctx.principal?.lacks ?? [];
  return lacks.length
    ? L(
        `（${titlesOf(lacks, L)}还没有满足或确认）`,
        ` (${titlesOf(lacks, L)} still to be met or confirmed)`,
      )
    : '';
};

/** The same where P's details are not enough to tell. */
export const principalToConfirm = (ctx: RuleContext, L: Lang) => {
  const lacks = ctx.principal?.lacks ?? [];
  return lacks.length
    ? L(
        `，待确认${titlesOf(lacks, L)}`,
        `; still to confirm: ${titlesOf(lacks, L)}`,
      )
    : '';
};

const SETTLES_BY: Partial<Record<RuleId, [string, string]>> = {
  'CL-SW-RESIDENCE-5Y': [
    `按 ${cl.values.skilledWorkerQualifyingYears.value} 年`,
    `after ${cl.values.skilledWorkerQualifyingYears.value} years`,
  ],
  'CL-SW-RESIDENCE-10Y': [
    `按 ${cl.values.skilledWorkerQualifyingYearsTen.value} 年`,
    `after ${cl.values.skilledWorkerQualifyingYearsTen.value} years`,
  ],
  'CL-LR-RESIDENCE-10Y': ['按长居（Long Residence）', 'under Long Residence'],
  'CL-ANCESTRY-RESIDENCE-5Y': [
    '按以前的 UK Ancestry 许可',
    'on their previous UK Ancestry permission',
  ],
};

/** On which route P settles first, where that is worth saying. */
export const principalSettlesHow = (
  L: Lang,
  { residence }: PrincipalApplication,
) => {
  const how = SETTLES_BY[residence ?? ''];
  return how ? L(how[0], ` ${how[1]}`) : '';
};

/** The route a dependant shares with P, for the texts below. */
interface SharedRoute {
  /** The rule on P's residence. */
  residence: RuleId;
  name: string;
  /** The dependant's permission on it. */
  permission: string;
  /** Settling at the same time as P, and after P. */
  together: string;
  after: string;
}

/** Chinese text has a space after a name that ends in Latin letters. */
const spaced = (name: string) => (/[\w)]$/.test(name) ? `${name} ` : name);

/** The result of a dependant who applies on `date`, once P has settled. */
export function afterPrincipal(
  ctx: RuleContext,
  { residence, name, permission, together, after }: SharedRoute,
  application: PrincipalApplication,
  date: IsoDate,
  {
    age,
    own,
    assumptions,
  }: { age?: string; own: string; assumptions: string[] },
): Omit<RuleResult, 'sources'> {
  const L = textFor(ctx);
  const { day: settles, open } = application;
  const how = principalSettlesHow(L, application);
  const zh = spaced(name);
  const now = isToday(ctx, date);
  const apart =
    application.residence === residence
      ? L(
          `在本人可以递交的那天，主申请人不能同日按 ${zh}路线申请（${together}）`,
          `they cannot apply on the ${name} route on the day this person can (${together})`,
        )
      : L(
          `按这条路线定居，不算与本人同时按 ${zh}路线获批（${together}）`,
          `settling on that route is not being granted settlement on the ${name} route at the same time as this person (${together})`,
        );
  const start = age ? `${age}; the` : 'The';
  const text = now
    ? L(
        `主申请人${how}现在就可以申请定居；${apart}。主申请人定居时仍持有 ${zh}许可的，本人可以在其获批以后申请（${after}）`,
        `${start} principal applicant can apply for settlement${how} now; ${apart}. Once they are settled, having held ${name} permission at that time, this person can apply (${after})`,
      )
    : L(
        `主申请人${how}最早可于 ${settles} 申请定居；${apart}。主申请人先定居、定居时仍持有 ${zh}许可，本人当时持其 ${permission} 许可的，可在主申请人获批以后申请，最早 ${date}（${after}）`,
        `${start} principal applicant can apply for settlement${how} from ${settles}; ${apart}. If they settle first while holding ${name} permission and while this person holds their ${permission} permission, this person can apply once they are settled, from ${date} at the earliest (${after})`,
      );
  return {
    ...restsOn(open),
    // Today P has not settled yet.
    ...(now && { status: 'UNKNOWN' }),
    explanation: L(
      `${age ? `${age}；` : ''}${text}${ifPrincipalMeets(L, open)}；${own}。`,
      `${text}${ifPrincipalMeets(L, open)}. ${own}.`,
    ),
    assumptions: [
      ...assumptions.filter((a) => a !== notYetSettledAssumption(L)),
      L(
        `假设主申请人自 ${settles} 起递交定居申请，在主申请人仍持有 ${zh}许可、本人持其 ${permission} 许可期间获批，且早于本人递交（${after}）。`,
        `This assumes the principal applicant applies for settlement${how} from ${settles} and is granted it while they still hold ${name} permission and this person holds their ${permission} permission, before this person applies (${after}).`,
      ),
    ],
  };
}

/** The same where P is taken as settled first (RuleContext.principal.settling). */
export const takenAsSettledText = (
  L: Lang,
  day: IsoDate,
  {
    name,
    permission,
    after,
  }: Pick<SharedRoute, 'name' | 'permission' | 'after'>,
) =>
  L(
    `按主申请人已于 ${day} 先定居计算（推算最早日期时也这样假设），当时主申请人持有 ${spaced(name)}许可、本人持其 ${permission} 许可（${after}）`,
    `This takes the principal applicant as having settled first, on ${day}, as the projected date does; they then held ${name} permission and this person their ${permission} permission (${after})`,
  );

export const needsPrincipal = (L: Lang, assumptions: string[]) => ({
  status: 'UNKNOWN' as const,
  explanation: L(
    '填写主申请人信息后可判断。',
    'This can be assessed once the principal applicant’s details are provided.',
  ),
  assumptions,
});

export const notYetSettledAssumption = (L: Lang) =>
  L(
    '主申请人尚未定居时，只判断与主申请人同时获批；若其已定居，须在主申请人信息里填写定居日期与路线。',
    'If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them; if they have already settled, enter their settlement date and route in the principal applicant’s details.',
  );

/** Why a dependant cannot settle with P now, as in withoutPrincipalPathway. */
export function principalNotReady(
  ctx: RuleContext,
  onRoute: boolean,
  route: string,
  assumptions: string[],
): Omit<RuleResult, 'sources'> {
  const L = textFor(ctx);
  if (!onRoute) {
    return {
      status: 'UNKNOWN',
      explanation: L(
        `主申请人当前不在 ${spaced(route)}路线上；若其已定居，请填写主申请人的定居日期与路线。`,
        `The principal applicant is not currently on the ${route} route; if they have already settled, enter their settlement date and route.`,
      ),
      assumptions,
    };
  }
  const result = ctx.principal!.result.byRuleSet[RULE_SET];
  return result?.outcome === 'LIKELY_NOT_ELIGIBLE'
    ? {
        status: 'FAIL',
        explanation: L(
          `主申请人目前不能按 ${spaced(route)}路线定居${principalLacks(ctx, L)}，本人不能随其定居。`,
          `The principal applicant cannot currently settle on the ${route} route${principalLacks(ctx, L)}, so this person cannot settle with them.`,
        ),
        assumptions,
      }
    : {
        status: 'UNKNOWN',
        // With a date, P's result rests on another pathway (§16.2).
        explanation: result?.earliestDate
          ? L(
              `主申请人的现行法律结论不是按 ${spaced(route)}路线得出的（例如按 Long Residence），本人随其按 ${spaced(route)}路线定居的时间无法判断。`,
              `The principal applicant’s current-rules result is not on the ${route} route (for example, it is under Long Residence), so when this person could settle with them on the ${route} route cannot be determined.`,
            )
          : L(
              `主申请人的信息不足以判断其能否按 ${spaced(route)}路线定居${principalToConfirm(ctx, L)}。`,
              `The principal applicant’s details are not enough to determine whether they can settle on the ${route} route${principalToConfirm(ctx, L)}.`,
            ),
        assumptions,
      };
}

/** CR 3.2 windows can change with the filing date. Recheck both on one day. */
export function jointApplication<
  T extends { applicationDate?: IsoDate },
  P extends CurrentResidence,
>(
  date: IsoDate,
  ownFrom: (date: IsoDate) => T | undefined,
  principalFrom: (date: IsoDate) => P | undefined,
) {
  for (;;) {
    const own = ownFrom(date);
    if (!own?.applicationDate) return undefined;
    const principal = principalFrom(own.applicationDate);
    if (!principal?.applicationDate) return undefined;
    if (principal.applicationDate === own.applicationDate)
      return { ...own, principal };
    date = principal.applicationDate;
  }
}

/** HK 62.1(b), SW 41A–43, GT 29A–31, SETF 12–14: no qualifying period of the child's own. */
export function childFiling(
  timeline: PersonTimeline,
  from: IsoDate,
  route: Route,
) {
  return nextPermissionFiling(
    timeline,
    from,
    (e) =>
      e.route === route && e.role === 'DEPENDANT' && e.dependantOf === 'PARENT',
  );
}

export const noJointApplication = (L: Lang, assumptions: string[]) => ({
  status: 'FAIL' as const,
  explanation: L(
    '按已申报的许可和行程，无法给出双方都满足条件的同一天申请日。',
    'The recorded permissions and travel do not support a date when both applicants can apply together.',
  ),
  assumptions,
});
