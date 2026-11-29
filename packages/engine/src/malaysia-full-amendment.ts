import { malaysiaA1752 } from '@uk-immigration/policy-data';
import type { CountryColumn } from './country-result';
import {
  assessChildRegistration,
  assessNaturalisation,
  assessWifeRegistration,
} from './malaysia-full-citizenship';
import { MY_FULL_PATHWAYS, myAssessors } from './malaysia-full';
import {
  assemble,
  context,
  info,
  ref,
  type MyCheck,
  type MyContext,
  type MyFullRequest,
  type MyPathway,
  type MyPathwayId,
} from './malaysia-full-shared';

const a = malaysiaA1752.values.constitutionAmendment2025.value;
const act = (locator: string) => ref('SRC-501', locator);

// The routes Act A1752 changes, assessed under the amended text.
const amendedRoutes = {
  'my.cit.naturalisation': {
    assess: assessNaturalisation,
    pending: 'naturalisation',
    discretionary: true,
  },
  'my.cit.wife-registration': {
    assess: assessWifeRegistration,
    pending: 'wife-registration',
    discretionary: false,
  },
  'my.cit.child-registration': {
    assess: assessChildRegistration,
    pending: 'child-registration',
    discretionary: true,
  },
} as const;
type AmendedRoute = keyof typeof amendedRoutes;
const isAmended = (id: MyPathwayId): id is AmendedRoute => id in amendedRoutes;

const statusText = (ctx: MyContext, status: MyCheck['status']) =>
  ({
    MET: ctx.L('满足', 'met'),
    NOT_MET: ctx.L('不满足', 'not met'),
    UNKNOWN: ctx.L('待确认', 'open'),
  })[status];

const counts = (c: MyCheck) => c.kind === 'requirement';

/**
 * One condition under both readings of the saving clause s.12(1) (PD-510):
 * the amended text, or the unamended text for someone born before the Act
 * comes into operation. A condition the readings decide differently is open.
 */
function mergeCheck(
  ctx: MyContext,
  amended: MyCheck,
  old: MyCheck | undefined,
): MyCheck {
  const { L } = ctx;
  const pending = (...lists: (string[] | undefined)[]) => [
    ...new Set([...lists.flatMap((list) => list ?? []), 'PD-510']),
  ];
  // A requirement the amendment adds does not exist under the old text.
  if (!old) {
    if (!counts(amended) || amended.status === 'MET') return amended;
    return {
      ...amended,
      status: 'UNKNOWN',
      explanation:
        amended.explanation +
        L(
          '未修正的条文没有这项要求，保留条款 s.12(1) 适用时不须满足。',
          ' The unamended text has no such requirement, so it does not apply if the saving clause s.12(1) does.',
        ),
      pendingDetails: pending(amended.pendingDetails),
    };
  }
  if (!counts(amended) && !counts(old)) return amended;
  if (amended.status === old.status)
    return amended.explanation === old.explanation
      ? amended
      : {
          ...amended,
          explanation:
            amended.explanation +
            L(
              '按未修正的条文（保留条款 s.12(1) 的较宽读法）结论相同。',
              ' The unamended text (the wider reading of the saving clause s.12(1)) gives the same result.',
            ),
        };
  // The reading under which the condition still decides the route.
  const base = counts(amended) ? amended : old;
  return {
    ...base,
    applicable: undefined,
    kind: 'requirement',
    status: 'UNKNOWN',
    explanation:
      amended.explanation +
      L(
        `未修正的条文为：${old.explanation}按修正后的条文${statusText(ctx, amended.status)}，按未修正的条文${statusText(ctx, old.status)}；保留条款 s.12(1) 是否适用于生效前出生者此后提出的申请，原文未写明。`,
        ` Unamended text: ${old.explanation} Under the amended text this is ${statusText(ctx, amended.status)}, under the unamended text ${statusText(ctx, old.status)}; the saving clause s.12(1) does not say whether it covers later applications by people born before the Act comes into operation.`,
      ),
    pendingDetails: pending(amended.pendingDetails, old.pendingDetails),
  };
}

/** Commencement and the saving clauses, s.1(2) and s.12. */
function saving(ctx: MyContext, pendingHere: boolean) {
  const { L, req } = ctx;
  const answer = req.citizenship?.pendingApplication;
  return info(
    'my.cit.amendment-saving',
    L('修正案的生效与保留条款', 'Commencement and saving clauses'),
    [
      act('s.1(2) p3'),
      act('s.12 p8'),
      ...malaysiaA1752.values.constitutionAmendment2025.sources.slice(1),
    ],
    L(
      `本栏假设 Act A1752 在模拟日期已生效：该法 ${a.royalAssent} 御准、${a.gazetted} 刊宪，法律库仍标"尚未生效"，生效日由最高元首另行公告。`,
      `This column assumes Act A1752 is in force on the simulation date. It received royal assent on ${a.royalAssent} and was gazetted on ${a.gazetted}, but the legal database still lists it as not yet in force; the King appoints the date.`,
    ) +
      (pendingHere
        ? L(
            '所填该路径已有在审申请：生效时仍在审理的申请按未修正的条文处理（s.12(2)），本路径与现行规则一栏相同。',
            ' An application on this route is reported as pending: an application still pending when the Act comes into operation is decided under the unamended text (s.12(2)), so this route is as in the current rules column.',
          )
        : (answer === undefined
            ? L(
                '未填是否已有该路径的在审申请；生效时仍在审理的申请按未修正的条文处理（s.12(2)）。',
                ' Whether an application on this route is pending is not entered; one still pending when the Act comes into operation is decided under the unamended text (s.12(2)).',
              )
            : L(
                '所填没有该路径的在审申请，按修正后的条文评估。',
                ' No application on this route is reported as pending, so the amended text is assessed.',
              )) +
          L(
            '生效前出生者的公民身份按未修正的条文处理（s.12(1)），是否包括此后提出的申请未写明：两种读法结论不同的条件待确认。',
            ' The citizenship status of people born before the Act comes into operation is dealt with under the unamended text (s.12(1)); whether that covers later applications is not stated, so conditions the two readings decide differently are open.',
          )),
    false,
    ['PD-417'],
  );
}

function assessAmended(ctx: MyContext, id: AmendedRoute): MyPathway {
  const route = amendedRoutes[id];
  const old = route.assess(ctx);
  const pendingHere = ctx.req.citizenship?.pendingApplication === route.pending;
  const kept = (pathway: MyPathway) =>
    pathway.checks.filter((c) => c.id !== 'my.cit.constitution-amendment');
  if (pendingHere)
    return assemble(ctx, id, old.title, [...kept(old), saving(ctx, true)], {
      discretionary: route.discretionary,
      time: old.timeStatus && {
        timeStatus: old.timeStatus,
        timeEarliestDate: old.timeEarliestDate,
      },
      assumptions: old.assumptions,
    });
  const amended = route.assess(ctx, true);
  const byId = new Map(old.checks.map((c) => [c.id, c]));
  const sameTime =
    amended.timeStatus === old.timeStatus &&
    amended.timeEarliestDate === old.timeEarliestDate;
  return assemble(
    ctx,
    id,
    amended.title,
    [
      ...kept(amended).map((c) => mergeCheck(ctx, c, byId.get(c.id))),
      saving(ctx, false),
    ],
    {
      discretionary: route.discretionary,
      time: !amended.timeStatus
        ? undefined
        : sameTime
          ? {
              timeStatus: amended.timeStatus,
              timeEarliestDate: amended.timeEarliestDate,
            }
          : { timeStatus: 'UNKNOWN' },
      assumptions: sameTime ? amended.assumptions : [],
    },
  );
}

/**
 * Malaysia once Act A1752 is in force: the citizenship routes it changes
 * under the amended text, every other route as under the current rules.
 */
export function evaluateMalaysiaAmendment(req: MyFullRequest): CountryColumn {
  const ctx = context(req);
  const ids = req.pathways ?? MY_FULL_PATHWAYS;
  return {
    id: malaysiaA1752.ruleSetId,
    title: ctx.L(
      '宪法修正案生效后（Act A1752）',
      'Once the constitutional amendment is in force (Act A1752)',
    ),
    pathways: MY_FULL_PATHWAYS.filter((id) => ids.includes(id)).map((id) =>
      isAmended(id) ? assessAmended(ctx, id) : myAssessors[id](ctx),
    ),
  };
}
