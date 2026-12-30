import {
  currentLaw2026_11 as cl,
  routeNames,
} from '@uk-immigration/policy-data';
import { addMonths } from '../../dates';
import {
  continuousRun,
  currentResidence,
  episodeOn,
  recordedEnd,
  timelineAtFiling,
} from '../../residence';
import type { CurrentResidence } from '../../residence';
import { defineRule, nameIn, textFor } from '../../rule';
import type { Lang } from '../../rule';
import type { Route, SourceRef } from '@uk-immigration/policy-data';
import type {
  ImmigrationEpisode,
  IsoDate,
  PersonTimeline,
  RuleContext,
} from '../../types';
import {
  applicationPresence,
  crResidenceSources,
  residenceAssumptions,
  residenceCompleted,
  residencePending,
  RULE_SET,
  spaced,
} from './shared';

// LR 11.1(a): permission on any route counts except these. Short-term Student
// (English language) is not a separate route here.
export const LR_EXCLUDED: Route[] = [
  'VISIT',
  'SEASONAL_WORKER',
  'UKRAINE_SCHEME',
];

/**
 * That the route is to close, for a date that rests on it. No day has been
 * given, and no transition for those part of the way (PD-003, PD-024).
 */
export const longResidenceCloses = (
  L: Lang,
): { sources: SourceRef[]; assumption: string } => ({
  sources: [
    { srcId: 'SRC-001', locator: 'p23' },
    { srcId: 'SRC-001', locator: 'p41–p44' },
    { srcId: 'SRC-003', locator: 'cols 1423–1424' },
  ],
  assumption: L(
    `政府已宣布改革后取消长居路线：在学生、毕业生等临时路线上的时间，不会再因为合法居留满 ${cl.values.longResidenceQualifyingYears.value} 年就能定居（SRC-001 p23）。从哪天起还没有公布：规则分几批改，第一批 2027 年 1 月生效，2027、2028 年还会继续改（SRC-003 cols 1423–1424，PD-003）。已经公布的过渡安排只给护工、部分医疗与教育岗位和 2024 年 4 月前的技术工作者，没有提到已经在累计长居年限的人（SRC-001 p42–p44，PD-024）；没有另定过渡规则的，申请通常按作出决定那天有效的规则处理（SRC-001 p41）。`,
    `The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because ${cl.values.longResidenceQualifyingYears.value} years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).`,
  ),
});

// As granted, whichever route a dependant settles on (onPrincipalsRoute).
const grantOf = (e: ImmigrationEpisode) =>
  e.heldAs ?? { route: e.route, from: e.validFrom };

/** LR 11.4: granted (approximated by its start) before 2024-04-11. */
const isEarlierGrant = (e: ImmigrationEpisode) =>
  grantOf(e).from < cl.values.longResidenceCurrentRouteGrantedFrom.value;

/** Whether LR 11.4 applies on `date`, and not a renewal taken for granted. */
export const heldOnEarlierGrant = (timeline: PersonTimeline, date: IsoDate) => {
  const held = episodeOn(timeline, date);
  return !!held && isEarlierGrant(held) && recordedEnd(held) >= date;
};

/** LR 11.3–11.4: from 12 months on the current route, but for earlier grants. */
export function currentRouteFrom({
  timeline,
  simulationDate,
}: RuleContext): { route: Route; since: IsoDate; from: IsoDate } | undefined {
  const current = episodeOn(timeline, simulationDate);
  if (!current || isEarlierGrant(current)) return undefined;
  const { route } = grantOf(current);
  const since = continuousRun(
    timeline,
    simulationDate,
    (e) => grantOf(e).route === route,
  ).episodes[0].validFrom;
  return {
    route,
    since,
    from: addMonths(since, cl.values.longResidenceCurrentRouteMonths.value),
  };
}

/** The same for the filing day `date`, when a later grant can be held. */
const routeHeldFrom = ({ timeline, ...ctx }: RuleContext, date: IsoDate) =>
  currentRouteFrom({
    ...ctx,
    timeline: timelineAtFiling(timeline, date),
    simulationDate: date,
  });

/** Start of the continuous lawful residence for Long Residence. */
export function longResidence(
  ctx: RuleContext,
  checkLocation = true,
  currentRoute = true,
  notBefore = ctx.simulationDate,
): CurrentResidence | undefined {
  const residence = currentResidence(
    ctx.timeline,
    ctx.simulationDate,
    (e) => !LR_EXCLUDED.includes(e.route),
    cl.values.longResidenceQualifyingYears.value,
    { longResidence: true, checkLocation, notBefore },
  );
  const date = currentRoute ? residence?.applicationDate : undefined;
  const from = date && routeHeldFrom(ctx, date)?.from;
  return from && from > date
    ? longResidence(ctx, checkLocation, currentRoute, from)
    : residence;
}

/**
 * The ten years are complete (scope check). LR 11.3 only moves the filing
 * date, so it is left to the residence rule and the projection (review54-1).
 */
export function longResidenceMet(ctx: RuleContext): boolean {
  const residence = longResidence(ctx, false, false);
  return residence?.applicationDate === ctx.simulationDate;
}

export const clLrResidence10Y = defineRule(
  {
    id: 'CL-LR-RESIDENCE-10Y',
    ruleSetId: RULE_SET,
    title: `Long Residence 连续合法居留 ${cl.values.longResidenceQualifyingYears.value} 年`,
    titleEn: `Long Residence: ${cl.values.longResidenceQualifyingYears.value} years of continuous lawful residence`,
    sources: [
      { srcId: 'SRC-005', locator: 'LR 11.1' },
      { srcId: 'SRC-005', locator: 'LR 11.2' },
      { srcId: 'SRC-005', locator: 'LR 11.3' },
      { srcId: 'SRC-005', locator: 'LR 11.4' },
      ...crResidenceSources,
      { srcId: 'SRC-008', locator: 'CR 3.3' },
    ],
    pendingDetails: [],
  },
  (ctx) => {
    const L = textFor(ctx);
    const presence = applicationPresence(ctx.timeline, ctx.simulationDate, L);
    if (presence)
      return {
        ...presence,
        sources: [{ srcId: 'SRC-005', locator: 'LR 9.3' }],
      };
    const years = cl.values.longResidenceQualifyingYears.value;
    const residence = longResidence(ctx);
    const currentRoute = currentRouteFrom(ctx);
    // A grant recorded for later can be on another route by then: the twelve
    // months on that one can put the day off.
    const filing = residence?.applicationDate;
    const laterRoute = filing ? routeHeldFrom(ctx, filing) : undefined;
    const complete = longResidence(ctx, true, false)?.applicationDate;
    const rn = (r: Route) => nameIn(L, routeNames[r]);
    const assumptions = [
      L(
        `连续合法居留计入${rn('STUDENT')}、${rn('GRADUATE')}等临时路线，不计${LR_EXCLUDED.map(rn).join('、')}（LR 11.1(a)）；符合 CR 4.2 的已识别空档予以扣除。LR 11.2(a) 的 immigration bail 等未建模。`,
        `Continuous lawful residence includes temporary routes such as ${rn('STUDENT')} and ${rn('GRADUATE')}, but not ${LR_EXCLUDED.map(rn).join(', ')} (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.`,
      ),
      ...(currentRoute && currentRoute.from > ctx.simulationDate
        ? [
            L(
              `当前许可自 ${cl.values.longResidenceCurrentRouteGrantedFrom.value} 起获批（以许可起始日近似获批日），须在当前路线（${rn(currentRoute.route)}，自 ${currentRoute.since} 起）满 ${cl.values.longResidenceCurrentRouteMonths.value} 个月，即 ${currentRoute.from} 起才可申请（LR 11.3–11.4）。`,
              `The current permission was granted on or after ${cl.values.longResidenceCurrentRouteGrantedFrom.value} (its start is used as the grant date), so ${cl.values.longResidenceCurrentRouteMonths.value} months on the current route (${rn(currentRoute.route)}, since ${currentRoute.since}) are needed: applications from ${currentRoute.from} (LR 11.3–11.4).`,
            ),
          ]
        : []),
      ...(laterRoute &&
      laterRoute.since > ctx.simulationDate &&
      laterRoute.from > complete!
        ? [
            L(
              `只看 ${years} 年的话 ${complete} 就可以申请，但登记的许可自 ${laterRoute.since} 起是${spaced(rn(laterRoute.route))}，须在那条路线满 ${cl.values.longResidenceCurrentRouteMonths.value} 个月，即 ${laterRoute.from} 起才可申请（LR 11.3）。`,
              `On the ${years} years alone an application could be made from ${complete}, but the recorded permission is on ${rn(laterRoute.route)} from ${laterRoute.since}, and ${cl.values.longResidenceCurrentRouteMonths.value} months on that route are needed: applications from ${laterRoute.from} (LR 11.3).`,
            ),
          ]
        : []),
      ...(ctx.timeline.absences.length > 0
        ? [
            L(
              `${cl.values.longResidenceLegacyAbsenceBefore.value} 前开始的缺席整趟按 CR 3.3 的 ${cl.values.longResidenceLegacyMaxSingleAbsenceDays.value} 天单次上限；只有分界前且落在所选合格期内的天数计入 ${cl.values.longResidenceLegacyMaxTotalAbsenceDays.value} 天累计上限。自分界日起开始的行程按 CR 3.1；只计出境与返英之间的整天。`,
              `Absences starting before ${cl.values.longResidenceLegacyAbsenceBefore.value} are subject to the CR 3.3 limit of ${cl.values.longResidenceLegacyMaxSingleAbsenceDays.value} days per trip. Only days before the cut-off and within the selected qualifying period count towards the ${cl.values.longResidenceLegacyMaxTotalAbsenceDays.value}-day total. Trips beginning on or after the cut-off follow CR 3.1; only whole days abroad between departure and return count.`,
            ),
          ]
        : []),
    ];
    if (!residence) {
      return {
        status: 'FAIL',
        explanation: L(
          `${ctx.simulationDate} 当日没有计入 Long Residence 的许可。`,
          `No permission counting towards Long Residence on ${ctx.simulationDate}.`,
        ),
        assumptions,
      };
    }
    assumptions.push(
      ...residenceAssumptions(ctx.timeline, ctx.simulationDate, residence, L),
    );
    const { start } = residence;
    return residence.applicationDate === ctx.simulationDate
      ? {
          status: 'PASS',
          explanation: L(
            `自 ${start} 起连续合法居留，${residenceCompleted(residence, ctx.simulationDate, years, L)}。`,
            `Continuous lawful residence since ${start}: ${residenceCompleted(residence, ctx.simulationDate, years, L)}.`,
          ),
          assumptions,
        }
      : {
          status: 'FAIL',
          explanation: L(
            `自 ${start} 起连续合法居留，${residencePending(residence, years, L)}。`,
            `Continuous lawful residence since ${start}: ${residencePending(residence, years, L)}.`,
          ),
          assumptions,
        };
  },
);
