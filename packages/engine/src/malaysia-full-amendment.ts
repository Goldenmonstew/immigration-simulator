import { malaysiaA1752 } from '@uk-immigration/policy-data';
import type { CountryColumn } from './country-result';
import {
  assessChildRegistration,
  assessNaturalisation,
  assessWifeRegistration,
  pendingRegistrationOath,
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
import type { IsoDate } from './types';

const a = malaysiaA1752.values.constitutionAmendment2025.value;
const act = (locator: string) => ref('SRC-501', locator);

// The routes Act A1752 changes, assessed under the amended text, with the
// answers that report an application on that route already pending.
const amendedRoutes = {
  'my.cit.naturalisation': {
    assess: assessNaturalisation,
    pending: 'pendingNaturalisation',
    filedOn: 'pendingNaturalisationOn',
    discretionary: true,
  },
  'my.cit.wife-registration': {
    assess: assessWifeRegistration,
    pending: 'pendingWife',
    filedOn: 'pendingWifeOn',
    discretionary: false,
  },
  'my.cit.child-registration': {
    assess: assessChildRegistration,
    pending: 'pendingChild',
    filedOn: 'pendingChildOn',
    discretionary: true,
  },
} as const;
type AmendedRoute = keyof typeof amendedRoutes;
const isAmended = (id: MyPathwayId): id is AmendedRoute => id in amendedRoutes;

// Conditions checked on the application date (the oath is at registration).
const onApplicationDate = ['my.cit.age', 'my.cit.residence'];
const registrationOath = 'my.cit.renunciation-oath';

const statusText = (ctx: MyContext, status: MyCheck['status']) =>
  ({
    MET: ctx.L('满足', 'met'),
    NOT_MET: ctx.L('不满足', 'not met'),
    UNKNOWN: ctx.L('待确认', 'open'),
  })[status];

const counts = (c: MyCheck) => c.kind === 'requirement';
const withPd510 = (...lists: (string[] | undefined)[]) => [
  ...new Set([...lists.flatMap((list) => list ?? []), 'PD-510']),
];

/**
 * Information that differs between the texts, or exists under one only:
 * both are given with PD-510. For what follows a grant, s.12 does not say
 * which text applies at all.
 */
function bothTexts(
  ctx: MyContext,
  amended: MyCheck,
  old: MyCheck | undefined,
  afterGrant: boolean,
): MyCheck {
  const { L } = ctx;
  return {
    ...amended,
    status: 'UNKNOWN',
    explanation:
      L('按修正后的条文：', 'Under the amended text: ') +
      amended.explanation +
      (old
        ? L(
            `按未修正的条文：${old.explanation}`,
            ` Under the unamended text: ${old.explanation}`,
          )
        : L(
            '未修正的条文没有这一项。',
            ' The unamended text has no such provision.',
          )) +
      (afterGrant
        ? L(
            's.12 没有写明获批后发生的事实适用哪一种条文。',
            ' Section 12 does not say which text applies to what happens after the grant.',
          )
        : L(
            '保留条款 s.12(1) 是否适用于生效前出生者此后提出的申请，原文未写明。',
            ' The saving clause s.12(1) does not say whether it covers later applications by people born before the Act comes into operation.',
          )),
    pendingDetails: withPd510(amended.pendingDetails, old?.pendingDetails),
  };
}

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
  if (!counts(amended) && !(old && counts(old)))
    return old?.explanation === amended.explanation
      ? amended
      : bothTexts(ctx, amended, old, amended.id === 'my.cit.after-grant');
  // A requirement the amendment adds does not exist under the old text.
  if (!old) {
    if (amended.status === 'MET') return amended;
    return {
      ...amended,
      status: 'UNKNOWN',
      explanation:
        amended.explanation +
        L(
          '未修正的条文没有这项要求，保留条款 s.12(1) 适用时不须满足。',
          ' The unamended text has no such requirement, so it does not apply if the saving clause s.12(1) does.',
        ),
      pendingDetails: withPd510(amended.pendingDetails),
    };
  }
  if (amended.status === old.status)
    return amended.explanation === old.explanation
      ? amended
      : {
          ...amended,
          explanation:
            amended.explanation +
            L(
              `按未修正的条文（保留条款 s.12(1) 的较宽读法，PD-510）：${old.explanation}此项同样${statusText(ctx, old.status)}。`,
              ` Under the unamended text (the wider reading of the saving clause s.12(1), PD-510): ${old.explanation} This is also ${statusText(ctx, old.status)}.`,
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
    pendingDetails: withPd510(amended.pendingDetails, old.pendingDetails),
  };
}

function dateText({ L }: MyContext, p: MyPathway) {
  if (p.timeEarliestDate)
    return L(
      `年限最早日期为 ${p.timeEarliestDate}`,
      `the earliest date for meeting the time requirements is ${p.timeEarliestDate}`,
    );
  if (p.timeStatus === 'NOT_MET')
    return p.id === 'my.cit.child-registration'
      ? L(
          '无可申请日期（已超出年龄上限）',
          'there is no eligible application date (over the age limit)',
        )
      : L('无可申请日期', 'there is no eligible application date');
  return L('日期待确认', 'the date is open');
}

/** Commencement and the saving clauses, s.1(2) and s.12. */
function saving(
  ctx: MyContext,
  pending: boolean | undefined,
  filedOn: IsoDate | undefined,
  dates?: { amended: MyPathway; old: MyPathway },
) {
  const { L } = ctx;
  const c = info(
    'my.cit.amendment-saving',
    L('修正案的生效与保留条款', 'Commencement and saving clauses'),
    [
      act('s.1(2) p3'),
      act('s.12 p8'),
      ...malaysiaA1752.values.constitutionAmendment2025.sources.slice(1),
    ],
    L(
      `本栏假设 Act A1752 在模拟日期已生效，且各条同日生效（该法允许分别指定）：该法 ${a.royalAssent} 御准、${a.gazetted} 刊宪，法律库仍标"尚未生效"，生效日由最高元首另行公告。`,
      `This column assumes Act A1752 is in force on the simulation date, every section on the same day (the Act allows different dates). It received royal assent on ${a.royalAssent} and was gazetted on ${a.gazetted}, but the legal database still lists it as not yet in force; the King appoints the date.`,
    ) +
      (pending
        ? L(
            '所填该路径已有在审申请：修正案生效前已递交、生效时仍在审理的申请按未修正的条文处理（s.12(2)），',
            ' An application on this route is reported as pending: one made before the Act comes into operation and still pending then is decided under the unamended text (s.12(2)),',
          ) +
          (filedOn
            ? L(
                `按所填递交日 ${filedOn} 评估，不随模拟日期变化。`,
                ` assessed on the filing date entered, ${filedOn}, whatever the simulation date.`,
              )
            : L(
                '未填递交日，以申请日为准的条件待确认。',
                ' No filing date is entered, so conditions checked on the application date are open.',
              ))
        : (pending === undefined
            ? L(
                '未填是否已有该路径的在审申请。生效前已递交、生效时仍在审理的申请按未修正的条文，以原递交日评估（s.12(2)）。以申请日为准的条件和年限待确认。',
                ' Whether an application on this route is pending is not entered. One made before the Act comes into operation and still pending then is assessed under the unamended text on its filing date (s.12(2)). Conditions and timing that depend on the application date are open.',
              )
            : L(
                '所填没有该路径的在审申请，按修正后的条文评估。',
                ' No application on this route is reported as pending, so the amended text is assessed.',
              )) +
          L(
            '生效前出生者的公民身份按未修正的条文处理（s.12(1)），是否包括此后提出的申请未写明：两种读法结论不同的条件待确认。',
            ' The citizenship status of people born before the Act comes into operation is dealt with under the unamended text (s.12(1)); whether that covers later applications is not stated, so conditions the two readings decide differently are open.',
          ) +
          (dates
            ? L(
                `若没有在审申请，两种读法的年限日期不同。按修正后的条文，${dateText(ctx, dates.amended)}。按未修正的条文，${dateText(ctx, dates.old)}。因此年限日期待确认。`,
                ` If no application is pending, the two readings date the time requirements differently. Under the amended text, ${dateText(ctx, dates.amended)}. Under the unamended text, ${dateText(ctx, dates.old)}. The date is therefore open.`,
              )
            : '')),
    false,
    dates ? ['PD-417', 'PD-510'] : ['PD-417'],
  );
  return c;
}

const kept = (pathway: MyPathway) =>
  pathway.checks.filter((c) => c.id !== 'my.cit.constitution-amendment');

function openApplicationDate(check: MyCheck, explanation: string): MyCheck {
  return {
    ...check,
    status: 'UNKNOWN',
    explanation: check.explanation + explanation,
  };
}

/**
 * An application pending when the Act comes into operation (s.12(2)): the
 * unamended text on the date it was filed. What follows the grant is given
 * under both texts.
 */
function assessPending(
  ctx: MyContext,
  id: AmendedRoute,
  filedOn: IsoDate | undefined,
): MyPathway {
  const route = amendedRoutes[id];
  const filed = filedOn
    ? context({ ...ctx.req, applicationDate: filedOn })
    : ctx;
  const old = route.assess(filed);
  const amended = route.assess(filed, true);
  const after = (p: MyPathway) =>
    p.checks.find((c) => c.id === 'my.cit.after-grant');
  const afterGrant = after(amended);
  const checks = kept(old)
    .filter((c) => c.id !== 'my.cit.after-grant')
    .map((c) => {
      if (c.id === registrationOath && id !== 'my.cit.naturalisation')
        return pendingRegistrationOath(filed, filedOn);
      if (!filedOn && counts(c) && onApplicationDate.includes(c.id))
        return openApplicationDate(
          c,
          ctx.L(
            '未填在审申请的递交日，无法按递交日核对。',
            ' The pending application’s filing date is not entered, so this cannot be checked on that date.',
          ),
        );
      return c;
    });
  return assemble(
    filed,
    id,
    old.title,
    [
      ...checks,
      ...(afterGrant ? [mergeCheck(ctx, afterGrant, after(old))] : []),
      saving(ctx, true, filedOn),
    ],
    {
      discretionary: route.discretionary,
      time: !old.timeStatus
        ? undefined
        : filedOn
          ? {
              timeStatus: old.timeStatus,
              timeEarliestDate: old.timeEarliestDate,
            }
          : { timeStatus: 'UNKNOWN' },
      assumptions: filedOn ? old.assumptions : [],
    },
  );
}

function assessAmended(ctx: MyContext, id: AmendedRoute): MyPathway {
  const route = amendedRoutes[id];
  const answers = ctx.req.citizenship;
  const pending = answers?.[route.pending];
  if (pending) return assessPending(ctx, id, answers?.[route.filedOn]);
  const old = route.assess(ctx);
  const amended = route.assess(ctx, true);
  const byId = new Map(old.checks.map((c) => [c.id, c]));
  const sameTime =
    amended.timeStatus === old.timeStatus &&
    amended.timeEarliestDate === old.timeEarliestDate;
  const showTime = pending === false && sameTime;
  const checks = kept(amended).map((c) => {
    const merged = mergeCheck(ctx, c, byId.get(c.id));
    // A pending application could instead be assessed on an earlier filing
    // date under the unamended text (SRC-501 s.12(2) p8).
    if (
      pending === undefined &&
      counts(merged) &&
      onApplicationDate.includes(c.id)
    )
      return openApplicationDate(
        merged,
        ctx.L(
          '未填是否已有在审申请。以上按模拟日期核对。若适用 s.12(2)，须按原递交日重新核对，此项待确认。',
          ' Whether an application is pending is not entered. The explanation above uses the simulation date. If s.12(2) applies, the filing date must be used instead, so this condition is open.',
        ),
      );
    return merged;
  });
  return assemble(
    ctx,
    id,
    amended.title,
    [
      ...checks,
      saving(ctx, pending, undefined, sameTime ? undefined : { amended, old }),
    ],
    {
      discretionary: route.discretionary,
      time: !amended.timeStatus
        ? undefined
        : showTime
          ? {
              timeStatus: amended.timeStatus,
              timeEarliestDate: amended.timeEarliestDate,
            }
          : { timeStatus: 'UNKNOWN' },
      assumptions: showTime ? amended.assumptions : [],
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
