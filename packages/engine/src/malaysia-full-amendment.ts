import { malaysiaA1752 } from '@uk-immigration/policy-data';
import type { CountryColumn } from './country-result';
import { addDays } from './dates';
import {
  assessChildRegistration,
  assessNaturalisation,
  assessWifeRegistration,
  couldMeetResidenceAtFiling,
  futureRegistrationOath,
} from './malaysia-full-citizenship';
import { MY_FULL_PATHWAYS, myAssessors } from './malaysia-full';
import {
  assemble,
  age,
  birthday,
  context,
  info,
  ref,
  timing,
  v,
  type MyCheck,
  type MyContext,
  type MyFullRequest,
  type MyPathway,
  type MyPathwayId,
} from './malaysia-full-shared';
import type { IsoDate } from './types';

const a = malaysiaA1752.values.constitutionAmendment2025.value;
const act = (locator: string) => ref('SRC-501', locator);

// SRC-501 s.12(2) p8: only applications pending before commencement are
// saved. The amendment column assumes the Act is already in force on the
// simulation date, so a filing on that date or later is a new application.
export function isMalaysiaFilingOnOrAfterSimulation(
  filedOn: IsoDate | undefined,
  simulationDate: IsoDate,
): boolean {
  return (
    typeof filedOn === 'string' && filedOn !== '' && filedOn >= simulationDate
  );
}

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
  pending: boolean | 'on-or-after' | undefined,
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
      (pending === true
        ? L(
            '所填该路径已有在审申请：修正案生效前已递交、生效时仍在审理的申请按未修正的条文处理（s.12(2)），',
            ' An application on this route is reported as pending: one made before the Act comes into operation and still pending then is decided under the unamended text (s.12(2)),',
          ) +
          (filedOn
            ? L(
                `以申请日为准的条件按原递交日 ${filedOn} 核对。`,
                ` requirements tied to the application date are checked on the original filing date, ${filedOn}.`,
              )
            : L(
                '未填递交日。只有模拟日以前的所有可能递交日结论一致，才给出确定的申请日条件结论。',
                ' No filing date is entered. A requirement tied to the application date gets a definite result only if it is the same on every possible filing date before the simulation date.',
              ))
        : (pending === undefined
            ? L(
                '未填是否已有该路径的在审申请。生效前已递交、生效时仍在审理的申请按未修正的条文，以原递交日核对申请日条件（s.12(2)）。只有在各种情形下结论相同时，才给出确定结果。',
                ' Whether an application on this route is pending is not entered. One made before the Act comes into operation and still pending then is assessed under the unamended text, using its original filing date for requirements tied to that date (s.12(2)). A result is definite only when it agrees across the possible cases.',
              )
            : pending === 'on-or-after'
              ? L(
                  `原递交日 ${filedOn} 在模拟日当天或之后。本栏假设修正案在模拟日已生效，s.12(2) 仅保留生效日前已递交且届时仍在审理的申请，因此按新申请评估。`,
                  ` The original filing date, ${filedOn}, is on or after the simulation date. This column assumes the amendment is already in force on the simulation date. Section 12(2) only saves applications filed before commencement and still pending then, so this is assessed as a new application.`,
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
                `按新申请评估时，两种读法的年限日期不同。按修正后的条文，${dateText(ctx, dates.amended)}。按未修正的条文，${dateText(ctx, dates.old)}。因此年限日期待确认。`,
                ` For a new application, the two readings date the time requirements differently. Under the amended text, ${dateText(ctx, dates.amended)}. Under the unamended text, ${dateText(ctx, dates.old)}. The date is therefore open.`,
              )
            : '')),
    false,
    dates ? ['PD-417', 'PD-510'] : ['PD-417'],
  );
  return c;
}

const kept = (pathway: MyPathway) =>
  pathway.checks.filter((c) => c.id !== 'my.cit.constitution-amendment');

function checkWithoutFilingDate(
  ctx: MyContext,
  check: MyCheck,
  status: MyCheck['status'],
): MyCheck {
  return {
    ...check,
    status,
    explanation:
      check.explanation +
      (status === 'UNKNOWN'
        ? ctx.L(
            '未填在审申请的递交日，无法确认原递交日是否满足。',
            ' The pending application’s filing date is not entered, so the result on that date needs confirmation.',
          )
        : ctx.L(
            `未填在审申请的递交日。按模拟日以前的所有可能递交日核对，此项均${statusText(ctx, status)}。`,
            ` The pending application’s filing date is not entered. This requirement is ${statusText(ctx, status)} on every possible filing date before the simulation date.`,
          )),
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
  const simulationDate = ctx.req.simulationDate;
  const filed = { ...ctx, date: filedOn || addDays(simulationDate, -1) };
  const old = route.assess(filed);
  const amended = route.assess({ ...ctx, date: simulationDate }, true);
  const naturalisation = id === 'my.cit.naturalisation';
  const child = id === 'my.cit.child-registration';
  const born = ctx.req.dateOfBirth;
  const yearsAtSimulation = age(born, simulationDate);
  const after = (p: MyPathway) =>
    p.checks.find((c) => c.id === 'my.cit.after-grant');
  const afterGrant =
    child && yearsAtSimulation !== undefined && yearsAtSimulation >= a.newMinAge
      ? undefined
      : after(amended);
  const checks = kept(old)
    .filter((c) => c.id !== 'my.cit.after-grant')
    .map((c) => {
      if (c.id === registrationOath && !naturalisation)
        return futureRegistrationOath(ctx, simulationDate);
      if (filedOn && onApplicationDate.includes(c.id))
        return {
          ...c,
          explanation:
            ctx.L(
              `按原递交日 ${filedOn} 核对。`,
              `Checked on the original filing date, ${filedOn}. `,
            ) + c.explanation,
        };
      if (!filedOn && c.id === 'my.cit.age') {
        // Age increases with time. A child still under the ceiling will have
        // been under it earlier; a naturalisation applicant still too young
        // cannot have met the minimum sooner (SRC-500 Arts. 15(2), 19(1)).
        const definite = c.status === (child ? 'MET' : 'NOT_MET');
        return checkWithoutFilingDate(ctx, c, definite ? c.status : 'UNKNOWN');
      }
      if (!filedOn && c.id === 'my.cit.residence')
        return checkWithoutFilingDate(
          ctx,
          c,
          couldMeetResidenceAtFiling(filed, naturalisation)
            ? 'UNKNOWN'
            : 'NOT_MET',
        );
      return c;
    });
  const timedChecks = checks.filter((c) => onApplicationDate.includes(c.id));
  const adult = born && birthday(born, v.naturalisation.value.minAge);
  const missedTime =
    timedChecks.some((c) => c.status === 'NOT_MET') ||
    (!filedOn &&
      naturalisation &&
      adult !== undefined &&
      !couldMeetResidenceAtFiling(filed, true, adult));
  const time = missedTime
    ? timing(null, filed.date)
    : timedChecks.every((c) => c.status === 'MET')
      ? { timeStatus: 'MET' as const, timeEarliestDate: filedOn }
      : timing(undefined, filed.date);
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
      requirementsUnmet: missedTime,
      time,
    },
  );
}

function assessAmended(ctx: MyContext, id: AmendedRoute): MyPathway {
  const route = amendedRoutes[id];
  const answers = ctx.req.citizenship;
  const pending = answers?.[route.pending];
  const filedOn = answers?.[route.filedOn];
  const onOrAfter =
    pending &&
    isMalaysiaFilingOnOrAfterSimulation(filedOn, ctx.req.simulationDate);
  if (pending && !onOrAfter) return assessPending(ctx, id, filedOn);
  const old = route.assess(ctx);
  const amended = route.assess(ctx, true);
  const existing =
    pending === undefined ? assessPending(ctx, id, undefined) : undefined;
  const byId = new Map(old.checks.map((c) => [c.id, c]));
  const sameTimeStatus = amended.timeStatus === old.timeStatus;
  const sameTimeDate = amended.timeEarliestDate === old.timeEarliestDate;
  const sameTime = sameTimeStatus && sameTimeDate;
  const agreedTimeStatus = existing
    ? sameTimeStatus && amended.timeStatus === existing.timeStatus
    : sameTime;
  const timeStatus = agreedTimeStatus ? amended.timeStatus : 'UNKNOWN';
  const timeEarliestDate =
    sameTime &&
    (!existing || amended.timeEarliestDate === existing.timeEarliestDate)
      ? amended.timeEarliestDate
      : undefined;
  const checks = kept(amended).map((c) => {
    if (c.id === registrationOath && id !== 'my.cit.naturalisation') {
      // The prior oath is the same under both texts. If the pending answer
      // is missing, allow registration in either scenario's date range.
      const earliest =
        existing && ctx.req.simulationDate < ctx.date
          ? ctx.req.simulationDate
          : ctx.date;
      return futureRegistrationOath(ctx, earliest);
    }
    const merged = mergeCheck(ctx, c, byId.get(c.id));
    if (!existing || !onApplicationDate.includes(c.id)) return merged;
    const filed = existing.checks.find((item) => item.id === c.id)!;
    if (merged.status === filed.status && merged.kind === filed.kind)
      return merged;
    const base = counts(merged) ? merged : filed;
    return {
      ...base,
      status: merged.status === filed.status ? merged.status : 'UNKNOWN',
      explanation:
        merged.explanation +
        ctx.L(
          `若已有在审申请，按保留条款 s.12(2) 核对：${filed.explanation}此情形${statusText(ctx, filed.status)}。`,
          ` If an application is pending, under saving clause s.12(2): ${filed.explanation} In that case this is ${statusText(ctx, filed.status)}.`,
        ),
    };
  });
  return assemble(
    ctx,
    id,
    amended.title,
    [
      ...checks,
      saving(
        ctx,
        onOrAfter ? 'on-or-after' : pending,
        filedOn,
        sameTime ? undefined : { amended, old },
      ),
    ],
    {
      discretionary: route.discretionary,
      requirementsUnmet:
        amended.status === 'NOT_MET' &&
        old.status === 'NOT_MET' &&
        (!existing || existing.status === 'NOT_MET'),
      time: timeStatus && {
        timeStatus,
        ...(timeEarliestDate && { timeEarliestDate }),
      },
      assumptions: timeEarliestDate ? amended.assumptions : [],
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
