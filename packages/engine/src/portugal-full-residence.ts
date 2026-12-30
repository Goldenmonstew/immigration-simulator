import { portugalFamilyRefugeeSource } from '@uk-immigration/policy-data/portugal';
import { addDays, addMonths, addYears, toDay } from './dates';
import { monthSpan } from './pilot';
import { timeAbroad, yearsBefore } from './portugal-days';
import {
  all,
  any,
  cardUnderRenewal,
  compare,
  currentTemporaryCard,
  householdReference,
  ordinaryRenewalCard,
  p,
  permitKept,
  ptFamilyRenewalEvidenceUse,
  ptLongTermProcedure,
  ptPermanentProcedure,
  reviewed,
  src,
  time,
} from './portugal-full-common';
import type { PtFullContext, Verdict } from './portugal-full-common';
import { basicPortugueseLevel } from './portugal-full-nationality';
import {
  ptCardEnd,
  ptFiledEarly,
  ptFiledLate,
  ptIsTitle,
  ptOnTemporaryProtection,
  ptRenewalFiling,
  ptRenewalPeriod,
} from './portugal';
import type { PtPathway, PtPermit, PtRequest, PtTrip } from './portugal';
import type {
  PtFamilyRenewalEvidence,
  PtFullRequest,
  PtResidenceEvidence,
} from './portugal-full-types';
import type { IsoDate } from './types';

export const foreignLaw = (locator: string) => src('SRC-123', locator);
export const residenceReg = (locator: string) => src('SRC-471', locator);
export const aimaPermanent = (locator: string) =>
  src(
    'SRC-126',
    locator,
    'https://aima.gov.pt/pt/viver/autorizacao-de-residencia-permanente-art-80-o',
  );
export const aimaLongTerm = (locator: string) =>
  src(
    'SRC-126',
    locator,
    'https://aima.gov.pt/pt/viver/aquisicao-do-estatuto-de-residente-de-longa-duracao-erld-art-125-o',
  );
const aimaProtection = (locator: string) =>
  src(
    'SRC-730',
    locator,
    'https://aima.gov.pt/media/pages/documents/65bdef72e3-1738778874/pi_portugues.pdf',
  );
export const isFreeMovement = (ctx: PtFullContext) =>
  ctx.req.route === 'eu' || ctx.req.route === 'eea';

export function means(
  ctx: PtFullContext,
  id: string,
  routeSource: ReturnType<typeof src>,
  standard?: 'permanent' | 'long-term' | 'employment-renewal',
) {
  const { req, at, L, check } = ctx;
  const e = req.residence?.means;
  const employment = standard === 'employment-renewal';
  const months = employment
    ? p.purposeMeans.value.ordinaryMonths
    : p.residenceMeansMonths.value;
  const coverage = employment
    ? e?.supportedMonths !== undefined && e.supportedMonths >= months
      ? true
      : undefined
    : standard
      ? compare(e?.supportedMonths, (n) => n >= months)
      : undefined;
  const solidarity =
    standard === 'long-term'
      ? compare(e?.solidarityReliance, (value) => !value)
      : true;
  const net = e?.confirmedMonthlyMinimumEur;
  const amount =
    net === undefined
      ? undefined
      : compare(e?.monthlyEligibleEur, (n) => n >= net);
  const confirmed = reviewed(e?.officialAssessment);
  const reference = householdReference(e, at);
  const referenceText =
    reference === undefined
      ? ''
      : L(
          ` 家庭名义月参考 EUR ${reference.gross.toFixed(2)}；普通雇员扣社保示例 EUR ${reference.net.toFixed(2)}。`,
          ` Nominal monthly household reference: EUR ${reference.gross.toFixed(2)}. Ordinary employee example after social security: EUR ${reference.net.toFixed(2)}.`,
        );
  const minimumText =
    net === undefined
      ? ''
      : L(
          ` 已确认的个案月净额门槛 EUR ${net.toFixed(2)}。`,
          ` Confirmed individual net monthly threshold: EUR ${net.toFixed(2)}.`,
        );
  const result =
    confirmed === false || coverage === false || solidarity === false
      ? false
      : confirmed === true
        ? true
        : e?.officialAssessment === 'pending' || !standard
          ? undefined
          : all(amount, coverage, solidarity, e?.stable);
  return check(
    id,
    result,
    '稳定生计与可计入资金',
    'Stable means and countable resources',
    [
      routeSource,
      ...p.householdWeights.sources,
      ...(standard && !employment
        ? p.residenceMeansMonths.sources
        : p.purposeMeans.sources),
      src('SRC-475', 'Montante / Forma de comprovar'),
      ...(reference?.sources ?? []),
    ],
    ['PD-385', ...(id.startsWith('E') ? ['PD-395'] : [])],
    (employment
      ? L(
          `按已确认的个案净额门槛和稳定性核对。${months} 个月的覆盖可用于判定，较短期间须另行核实。`,
          `Use the confirmed individual net threshold and stability of resources. Evidence covering ${months} months can be assessed here. Confirm shorter periods individually.`,
        )
      : standard
        ? L(
            `资源须至少保障 ${months} 个月，并按个案核实可计收入、净额及稳定性。`,
            `Resources must cover at least ${months} months. Confirm countable income, net amounts and stability for this case.`,
          )
        : L(
            '按许可目的核对可用资源、收入证据与减免。',
            'Confirm available resources, income evidence and relief for the particular permit purpose.',
          )) +
      (standard === 'long-term'
        ? L(
            ' 须可维持生活而无须依赖团结子系统。',
            ' Resources must suffice without relying on the solidarity subsystem.',
          )
        : '') +
      referenceText +
      minimumText,
  );
}

export function housing(
  ctx: PtFullContext,
  id: string,
  sources: ReturnType<typeof src>[],
) {
  const evidence = ctx.req.residence?.accommodation;
  return ctx.check(
    id,
    evidence === 'documented' ? true : evidence === 'none' ? false : undefined,
    '葡萄牙住房与合法占用证明',
    'Portuguese accommodation and evidence of lawful occupancy',
    sources,
    ['PD-386'],
  );
}

export function health(
  ctx: PtFullContext,
  id: string,
  sources: ReturnType<typeof src>[],
) {
  const evidence = ctx.req.residence?.healthCoverage;
  return ctx.check(
    id,
    evidence === 'sns-proof' || evidence === 'valid-insurance'
      ? true
      : evidence === 'none'
        ? false
        : undefined,
    '有效医保或 SNS 覆盖证明',
    'Valid health insurance or proof of SNS coverage',
    sources,
    ['PD-390'],
  );
}

export function compliance(value: PtResidenceEvidence['tax']): Verdict {
  return value === 'compliant' ||
    value === 'recognized-arrangement' ||
    value === 'exempt'
    ? true
    : value === 'arrears'
      ? false
      : undefined;
}

function basicPortuguese(ctx: PtFullContext, id: string, longTerm: boolean) {
  const proof = ctx.req.residence?.language;
  const guideline = longTerm ? aimaLongTerm : aimaPermanent;
  let result: Verdict;
  switch (proof?.kind) {
    case 'accepted':
    case 'ciple':
    case 'portuguese-school':
      result = true;
      break;
    case 'pla':
      result = all(proof.recognized, basicPortugueseLevel(proof.level));
      break;
    case 'basic-course':
      result = proof.recognized === true ? true : undefined;
      break;
    case 'foreign-portuguese-school':
      result = !longTerm && proof.recognized === true ? true : undefined;
      break;
    case 'none':
      result = !longTerm && !proof.accommodationRequested ? false : undefined;
      break;
  }
  return ctx.check(
    id,
    result,
    '基础葡语证明',
    'Evidence of basic Portuguese',
    [
      foreignLaw(longTerm ? 'art. 126(1)(e), p101' : 'art. 80(1)(e), p67'),
      residenceReg(
        longTerm ? 'DR 84/2007 art. 74(1)(g)' : 'DR 84/2007 art. 64(1)(e)',
      ),
      guideline('Documentos necessários · português básico'),
      ...p.basicPortuguese.sources,
    ],
    ['PD-387'],
  );
}

export function generalRefusal(
  ctx: PtFullContext,
  id: string,
  permanent = false,
) {
  const e = ctx.req.residence?.generalRefusal;
  const bounds = p.generalRefusal.value;
  const noTrigger = all(
    compare(e?.sisAlert, (value) => !value),
    compare(e?.ucfeExclusion, (value) => !value),
    compare(
      e?.longestFinalPortuguesePrisonYears,
      (n) => n <= bounds.prisonYears,
    ),
    compare(
      e?.comparablePortugueseConvictions,
      (n) => n < bounds.repeatedSentences,
    ),
  );
  const result = e?.review
    ? reviewed(e.review)
    : permanent && noTrigger === false
      ? undefined
      : noTrigger;
  return ctx.check(
    id,
    result,
    '没有 SIS、葡萄牙判刑或 UCFE 方面的拒绝事由',
    'No ground for refusal from SIS, Portuguese convictions or UCFE',
    [
      ...p.generalRefusal.sources,
      foreignLaw('Lei 62/2026 art. 2 (Lei 23/2007 arts. 81–82)'),
    ],
    ['PD-388'],
  );
}

function sentencing(ctx: PtFullContext, permanent: boolean): Verdict {
  const e = ctx.req.residence?.criminalSentence;
  if (!e) return undefined;
  const dated = !permanent || e.permanentWindowVerified === true;
  const maximum = permanent
    ? p.permanentPrisonYears.value
    : p.renewalPrisonYears.value;
  const from = addYears(ctx.at, -p.permanentCrimeWindowYears.value);
  let total = 0;
  let open = e.scope !== 'complete' || !dated;
  // A total stands beside a list confirmed as empty, and says nothing about
  // the permanent route until its dates have been checked.
  if (!e.convictions?.length) {
    if (e.totalYears === undefined) open ||= !e.convictions;
    else if (dated) total = e.totalYears;
  }
  for (const conviction of e.convictions ?? []) {
    if (conviction.date > ctx.at || (permanent && conviction.date < from))
      continue;
    if (conviction.fallsUnderPortugueseRule === false) continue;
    if (
      conviction.fallsUnderPortugueseRule !== true ||
      conviction.suspended === undefined ||
      (conviction.suspended &&
        conviction.expresslyCountedSuspendedOffence !== true)
    ) {
      open = true;
    } else {
      total += conviction.years;
    }
  }
  // Sentences over the limit are enough by themselves, whatever the rest of
  // the record holds. To be within it, the record has to be known in full.
  return total > maximum ? false : open ? undefined : true;
}

export function aimaFees(
  ctx: PtFullContext,
  id: string,
  fees: {
    entries: [string, string, number[]][];
    sources: ReturnType<typeof src>[];
    statutoryExemption?: Verdict;
  },
) {
  const { req, at, L, check } = ctx;
  const e = req.residence?.fees;
  const dates = p.aimaFeeDates.value;
  const confirmedExempt =
    fees.statutoryExemption === true || e?.exemption === 'confirmed';
  const fromTable = dates.from <= at && at < dates.until;
  const detail = confirmedExempt
    ? L(
        '已确认适用费目免缴。',
        'The applicable charges are confirmed as exempt.',
      )
    : !fromTable
      ? L(
          '评估日期没有对应的已归档 AIMA 费表。',
          'There is no archived AIMA fee table for the assessment date.',
        )
      : fees.entries
          .map(([zh, en, table]) => {
            const [left, right] = table;
            const applicable =
              e?.column === 'left'
                ? left
                : e?.column === 'right'
                  ? right
                  : undefined;
            const values =
              applicable === undefined
                ? `${left.toFixed(2)} / ${right.toFixed(2)}`
                : applicable.toFixed(2);
            return `${L(zh, en)} EUR ${values}`;
          })
          .join(' · ') +
        L(
          '。实际费目、渠道及叠加费用以 DUC 为准。',
          '. Confirm the applicable items, channel and combinations against the DUC payment notice.',
        );
  return check(
    id,
    confirmedExempt
      ? true
      : !fromTable ||
          e?.exemption === 'unresolved' ||
          (fees.statutoryExemption === undefined && id === 'C09-FEE') ||
          !e?.column ||
          !fees.entries.length
        ? undefined
        : e.paid,
    '费用与缴付情况',
    'Charges and payment status',
    [...fees.sources, ...p.aimaFeeDates.sources],
    ['PD-398'],
    detail,
  );
}

/** Whether an answer says if the permit held was cancelled. */
const titleAnswered = ({ req }: PtFullContext) =>
  req.residence?.statusCancellation !== undefined ||
  req.renewal?.residencePermitCancelled !== undefined;

export function permanentResidence(ctx: PtFullContext, pilot: PtPathway) {
  const { req, L, check, titleCheck, pathway, pilotChecks } = ctx;
  const e = req.residence;
  const converting = req.investment?.operation === 'convert';
  const { operation, hasPermanent, currentAri } = ptPermanentProcedure(req);
  const ari =
    currentAri ||
    converting ||
    req.permits.some(
      (card) =>
        card.kind === 'golden-visa' &&
        card.from <= ctx.at &&
        (!card.to || card.to >= ctx.at),
    );
  const fees = p.aimaOrdinaryFees.value;
  const investFees = p.aimaInvestmentFees.value;
  const cancellation = e?.statusCancellation
    ? reviewed(e.statusCancellation)
    : undefined;
  const documents = check(
    'B06',
    all(
      e?.travelDocumentValid,
      e?.criminalRecordAvailable,
      compliance(e?.tax),
      compliance(e?.socialSecurity),
    ),
    '旅行文件、刑事记录及税社保证明',
    'Travel document, criminal record, tax and social security evidence',
    [
      residenceReg('DR 84/2007 art. 64(1)(a), (d), (4)'),
      aimaPermanent('Documentos para o atendimento'),
    ],
    ['PD-388'],
  );
  const issues = pilotChecks(
    pilot,
    hasPermanent ? ['B07-ABSENCE'] : ['B01', 'B01-CANCELLATION-RISK'],
  );
  const fee = aimaFees(ctx, 'B07-FEE', {
    entries:
      operation === 'replace'
        ? [['换卡', 'Replacement', ari ? investFees.replace : fees.replace]]
        : ari
          ? [
              [
                '投资类永久卡',
                'Permanent investment card',
                investFees.permanent,
              ],
            ]
          : [
              ['审理', 'Analysis', fees.analysis],
              ['首次永久卡', 'First permanent card', fees.permanent],
            ],
    sources: ari ? p.aimaInvestmentFees.sources : p.aimaOrdinaryFees.sources,
  });
  if (operation !== 'grant')
    return pathway(
      pilot.id,
      pilot.title,
      [
        check(
          'B07',
          all(hasPermanent, cancellation),
          '永久许可持有及正式注销决定',
          'Permanent title and formal cancellation decision',
          [
            foreignLaw('arts. 76, 85, pp65, 69'),
            residenceReg('DR 84/2007 arts. 65, 65-K'),
          ],
          ['PD-146', 'PD-394'],
        ),
      ],
      {
        applicable: !isFreeMovement(ctx),
        notes: [
          ...issues,
          ...(operation === 'replace'
            ? [
                check(
                  'B07-REPLACE-DOCUMENTS',
                  all(e?.criminalRecordAvailable, e?.travelDocumentValid),
                  '永久卡换发资料',
                  'Permanent-card replacement evidence',
                  [
                    residenceReg('DR 84/2007 art. 65'),
                    aimaPermanent('Documentos'),
                  ],
                  ['PD-394'],
                ),
                fee,
              ]
            : []),
        ],
      },
    );

  const timeChecks = issues.length
    ? issues
    : [
        check(
          'B01',
          pilot.status === 'NOT_APPLICABLE' ? false : undefined,
          '合资格临时许可与持有期限',
          'Qualifying temporary title and holding period',
          time.permanentYears.sources,
          ['PD-145'],
          pilot.summary,
        ),
      ];
  const reviewCancellation =
    titleAnswered(ctx) ||
    (timeChecks[1]?.status !== undefined && timeChecks[1].status !== 'MET')
      ? [titleCheck('B01-TITLE', [foreignLaw('arts. 80(1)(a), 85(1)–(2)')])]
      : [];
  return pathway(
    pilot.id,
    L('葡萄牙永久居留', 'Portuguese permanent residence'),
    [
      ...reviewCancellation,
      check(
        'B02',
        sentencing(ctx, true),
        '近年在葡刑期没有超过上限',
        'Recent prison sentences in Portugal within the limit',
        [
          ...p.permanentCrimeWindowYears.sources,
          ...p.permanentPrisonYears.sources,
        ],
        ['PD-388'],
        L(
          `核对最近 ${p.permanentCrimeWindowYears.value} 年在葡居住期间的适用刑期。单一或累计超过 ${p.permanentPrisonYears.value} 年触发门槛。`,
          `Check qualifying sentences during the last ${p.permanentCrimeWindowYears.value} years of residence in Portugal. The threshold is more than ${p.permanentPrisonYears.value} year in a single sentence or cumulatively.`,
        ),
      ),
      means(ctx, 'B03', foreignLaw('art. 80(1)(c), p67'), 'permanent'),
      housing(ctx, 'B04', [
        foreignLaw('art. 80(1)(d), p67'),
        residenceReg('DR 84/2007 art. 64(1)(c)'),
      ]),
      basicPortuguese(ctx, 'B05', false),
      generalRefusal(ctx, 'B02-GENERAL', true),
    ],
    {
      pilot,
      timeChecks: timeChecks.slice(0, 1),
      notes: [...timeChecks.slice(1), documents, fee],
    },
  );
}

/**
 * The first day with `n` years complete from `from`, itself not counted
 * (Código Civil art. 279, PD-142).
 */
const yearsCompleteOn = (from: IsoDate, n: number) =>
  addDays(addYears(from, n), 1);

/**
 * Whether the absences over the years before a day, or since `from` within
 * them, leave the residence continuous: counted as for an ordinary permit.
 */
function continuity(
  trips: PtTrip[],
  limits: { years: number; singleMonths: number; totalMonths: number },
  from?: IsoDate,
) {
  const abroad = timeAbroad(trips, limits.singleMonths);
  const [fewest, most] = monthSpan(limits.totalMonths);
  return (at: IsoDate): Verdict => {
    const day = toDay(at);
    const start = yearsBefore(day, limits.years);
    const { long, absent } = abroad.within(
      from ? Math.max(toDay(from), start) : start,
      day - 1,
    );
    return long || absent > most ? false : absent <= fewest ? true : undefined;
  };
}

type ProtectionInput = Pick<
  PtFullRequest,
  'simulationDate' | 'permits' | 'trips' | 'longTerm'
>;
type ProtectionYears = NonNullable<ReturnType<typeof protectionYears>>;

/**
 * The trips that are absences for EU long-term resident status: not those
 * accepted as postings for work (art. 126(5)).
 */
export const ptLongTermTrips = ({
  trips,
  longTerm,
}: Pick<PtFullRequest, 'trips' | 'longTerm'>) =>
  trips.filter(
    (trip) =>
      !longTerm?.acceptedWorkPostings?.some(
        (posting) =>
          posting.departed === trip.departed &&
          posting.returned === trip.returned,
      ),
  );

/** From the application for protection, as art. 126(1)(a) and (4) count it. */
const protectionContinuity = (req: ProtectionInput) =>
  continuity(
    ptLongTermTrips(req),
    {
      years: time.longTermYears.value,
      singleMonths: time.longTermSingleAbsenceMonths.value,
      totalMonths: time.longTermTotalAbsenceMonths.value,
    },
    req.longTerm?.protectionApplicationDate,
  );

/**
 * The five years since the application that led to international protection,
 * while nothing interrupts the residence (art. 126(1)(a), (4)). The years
 * before each day are looked at, up to the simulation date or the day they
 * are first complete; they hold the most absences on a day of return.
 */
export function protectionYears(req: ProtectionInput) {
  const { simulationDate: at, longTerm: e } = req;
  const protection = ptProtection(req);
  if (!protection) return undefined;
  const from = protection.appliedOn;
  const complete = yearsCompleteOn(from, time.longTermYears.value);
  const until = complete > at ? complete : at;
  const trips = ptLongTermTrips(req);
  const unbroken = all(
    ...trips
      .map(({ returned }) => returned)
      .filter((day) => day < until)
      .concat(until)
      .map(protectionContinuity(req)),
  );
  const reached = (trip: PtTrip) =>
    addMonths(trip.departed, time.longTermSingleAbsenceMonths.value);
  return {
    from,
    complete,
    /** The first day they can serve, today included. */
    until,
    unbroken,
    /** Whether they do on that day. */
    serve: all(unbroken, e?.protectionContinuityVerified),
    /** The absences that interrupt it alone; without one, all together. */
    long: trips
      .filter(
        (trip) =>
          reached(trip) < trip.returned &&
          reached(trip) < until &&
          trip.returned > from,
      )
      .sort((a, b) => a.departed.localeCompare(b.departed)),
  };
}

/**
 * The certain date by the earlier of the two ways, the years since the
 * application where they serve and those on permits, and the possible one
 * where that comes sooner. Without the first, those on permits alone.
 */
export function eitherWay(
  pilot: PtPathway,
  { until, serve }: Partial<Pick<ProtectionYears, 'until' | 'serve'>> = {},
) {
  const first = (...dates: (IsoDate | false | undefined)[]) =>
    dates.filter((date) => !!date).sort()[0] as IsoDate | undefined;
  const sure = first(pilot.earliestDate ?? pilot.sureDate, serve && until);
  const possible = first(pilot.possibleDate, serve === undefined && until);
  return {
    sure,
    possible: possible && (!sure || possible < sure) ? possible : undefined,
  };
}

/** Whether two answers give different dates. */
export const datesDiffer = (
  a: ReturnType<typeof eitherWay>,
  b: ReturnType<typeof eitherWay>,
) => a.sure !== b.sure || a.possible !== b.possible;

/** The dates of the protection granted, where the application rests on it. */
export function ptProtection({ longTerm: e }: Pick<PtFullRequest, 'longTerm'>) {
  return e?.basis === 'international-protection' &&
    e.qualifyingProtectionGranted &&
    e.protectionApplicationDate
    ? {
        appliedOn: e.protectionApplicationDate,
        grantedOn: e.protectionGrantedOn,
      }
    : undefined;
}

/** The titles begun since `from`, in order, and the first for protection. */
function issuedSince(permits: PtPermit[], from: IsoDate) {
  const issued = permits
    .filter((p) => ptIsTitle(p) && p.from >= from)
    .sort((a, b) => a.from.localeCompare(b.from));
  return {
    issued,
    own: issued.find((p) => p.kind === 'international-protection'),
  };
}

/**
 * The permit for protection or, with none entered, the last title, where it
 * begins after the application but before the grant. That permit is issued only
 * after it (Lei 27/2008 art. 67 n.º 1–2), so a date or the kind may be wrong,
 * or it is still to be entered.
 */
export function ptTitleBeforeGrant({
  permits,
  longTerm,
}: Pick<PtFullRequest, 'permits' | 'longTerm'>) {
  const { appliedOn, grantedOn } = ptProtection({ longTerm }) ?? {};
  if (!appliedOn || !grantedOn) return undefined;
  const { issued, own } = issuedSince(permits, appliedOn);
  const title = own ?? issued.at(-1);
  return title && title.from < grantedOn ? title : undefined;
}

/**
 * The time result of a protected person whose years since the application do
 * not serve for certain, or may be complete sooner on residence permits, as
 * anyone's (art. 126(1)(a), PD-726): the earlier of the two ways.
 */
function protectionTime(
  { req, at, L, check }: PtFullContext,
  pilot: PtPathway,
  counted: ProtectionYears,
) {
  const { from, complete, unbroken, serve, long } = counted;
  const years = time.longTermYears.value;
  const single = time.longTermSingleAbsenceMonths.value;
  const total = time.longTermTotalAbsenceMonths.value;
  const verified = req.longTerm?.protectionContinuityVerified;
  const onPermits = pilot.earliestDate ?? pilot.sureDate;
  const { sure, possible } = eitherWay(pilot, counted);
  // With the years since the application for certain, what may come sooner is
  // only told.
  const status =
    sure === at
      ? 'MET'
      : serve
        ? 'FUTURE'
        : possible === at || (possible && !sure)
          ? 'UNKNOWN'
          : sure
            ? 'FUTURE'
            : 'NOT_MET';
  const { wait, why = '', planned = '' } = pilot.protection ?? {};
  const grantedOn = req.longTerm?.protectionGrantedOn;
  // The first sentence stands alone in the list of what is missing: the
  // conclusion, and what to answer or enter. Once a date is certain, only what
  // can bring it forward is asked there.
  const open = status === 'UNKNOWN';
  const sooner = (date?: IsoDate) => !sure || (!!date && date < sure);
  const best = wait && !wait.until && eitherWay(wait.atBest(), counted);
  const asksGrant =
    best &&
    (open
      ? best.sure !== sure || best.possible !== possible
      : sooner(best.sure));
  const before = asksGrant && ptTitleBeforeGrant(req);
  const listed = (
    separator: string,
    ...parts: (string | false | undefined)[]
  ) => parts.filter((part) => !!part).join(separator);
  const asksContinuity =
    serve === undefined &&
    verified === undefined &&
    (open || unbroken) &&
    datesDiffer(
      eitherWay(pilot, { ...counted, serve: unbroken }),
      eitherWay(pilot, { ...counted, serve: false }),
    );
  const todo = listed(
    L('，', ' and '),
    asksContinuity &&
      L(
        '补答居留连续性是否已核实',
        'answer whether the continuity of residence has been verified',
      ),
    asksGrant &&
      (grantedOn || !issuedSince(req.permits, from).issued.length
        ? L(
            `把获得保护${grantedOn ? `（${grantedOn}）` : ''}以后发的居留许可都填进居留记录（依据庇护法签发的，类型选“获得国际保护后的居留许可”，其余照实际类型填）`,
            `enter every residence permit issued since protection was granted${grantedOn ? ` (${grantedOn})` : ''} in your residence record, as permits for international protection where they were issued under the asylum law and as their actual type otherwise`,
          )
        : L('补答获得保护的日期', 'enter the date protection was granted')),
    open &&
      wait?.asksRenewal &&
      L(
        '补答旧卡到期后、新卡开始前续期是不是一直在办理',
        'answer whether the renewal was being processed the whole time between your cards',
      ),
  );
  const matters = listed(
    L('、', ' and '),
    wait && L('等候保护的时间算不算', 'whether the wait for protection counts'),
    unbroken === undefined &&
      serve === undefined &&
      L('离境合计怎么换算成天数', 'how the months of absence convert to days'),
  );
  /** Whether what the permits alone give says it all. */
  const asPermits =
    !wait &&
    (status === 'UNKNOWN' ? !todo && !matters : !sure || sure === onPermits);
  const conclusion =
    status === 'UNKNOWN' && !asPermits
      ? (possible === at
          ? L(
              '模拟日可能已经满足欧盟长期居民的时间条件',
              'You may already meet the time requirements for EU long-term resident status on the simulation date',
            )
          : L(
              `最早可能是 ${possible}`,
              `It could be as early as ${possible}`,
            )) +
        (todo
          ? L(`，请${todo}。`, `: please ${todo}.`)
          : L(`，要看${matters}。`, `, depending on ${matters}.`)) +
        (sure
          ? L(
              `能确定的最早日期是 ${sure}。`,
              ` The earliest date that is certain is ${sure}.`,
            )
          : '')
      : (asPermits
          ? pilot.summary
          : L(
              `满足欧盟长期居民时间条件的最早递交日是 ${sure}${sure === onPermits ? why : ''}。`,
              `The earliest application date that meets the time requirements for EU long-term resident status is ${sure}${sure === onPermits ? why : ''}.`,
            )) +
        (todo && status === 'FUTURE'
          ? L(
              `请${todo}，日期可能会提前。`,
              ` Please ${todo}: the date may then come earlier.`,
            )
          : '');
  const since = L(
    `从获得保护的那次申请（${from}）算起`,
    `Counted from the application that led to protection (${from})`,
  );
  const then =
    complete > at
      ? L(
          `最早 ${complete} 满 ${years} 年`,
          `${years} years are complete on ${complete}`,
        )
      : L(`已经满 ${years} 年`, `${years} years are complete`);
  const zh = long.map((t) => `${t.departed} 至 ${t.returned}`).join('、');
  const en = long.map((t) => `from ${t.departed} to ${t.returned}`).join(', ');
  const sinceApplication =
    unbroken === false
      ? long.length
        ? L(
            `${since}的居留，被 ${zh} 的离境打断（单次满 ${single} 个月），不能再从申请日算起。`,
            `${since}, the residence is interrupted by the time abroad ${en} (${single} months or more at once), so it no longer counts from there.`,
          )
        : L(
            `${since}的居留，被合计超过 ${total} 个月的离境打断，不能再从申请日算起。`,
            `${since}, the residence is interrupted by more than ${total} months abroad in all, so it no longer counts from there.`,
          )
      : verified === false
        ? L(
            `居留连续性没有核实，不能从获得保护的那次申请（${from}）算起。`,
            `The continuity of residence has not been verified, so it does not count from the application that led to protection (${from}).`,
          )
        : !unbroken
          ? L(
              `${since}的居留可能被离境打断：合计是不是超过 ${total} 个月，要看怎么换算成天数，原文未写明（PD-147）。没有打断的话，${then}。`,
              `${since}, the residence may be interrupted by the time abroad: whether it is over ${total} months in all depends on how they convert to days, which the law does not say (PD-147). If it is not, ${then}.`,
            )
          : verified
            ? L(`${since}，${then}。`, `${since}, ${then}.`)
            : L(
                `${since}，${then}，但要居留一直没有中断。`,
                `${since}, ${then}, provided nothing has interrupted the residence.`,
              );
  const couldBe =
    pilot.possibleDate === at
      ? L('模拟日就已经满足', 'you already meet them on the simulation date')
      : L(
          `最早可能是 ${pilot.possibleDate}`,
          `it could be as early as ${pilot.possibleDate}`,
        );
  return {
    timing: {
      status,
      earliestDate: status === 'UNKNOWN' ? undefined : sure,
      sureDate: status === 'UNKNOWN' ? sure : undefined,
    } as const,
    check: check(
      'C01',
      status === 'MET' ? true : status === 'UNKNOWN' ? undefined : false,
      '连续合法居留时间',
      'Continuous lawful residence',
      [
        foreignLaw('arts. 125, 126(2), (4)–(5), pp100–101'),
        foreignLaw('art. 3 n.º 1 v) (p29)'),
        aimaProtection('Q11, p9'),
        ...(pilot.checks[0]?.sources ?? []),
      ],
      pilot.pendingDetails,
      listed(
        L('', ' '),
        conclusion,
        before &&
          L(
            `录入的最后一张居留许可从 ${before.from} 起，早于获得保护的日期；保护的居留许可在获批以后才发，请核对日期和许可类型。`,
            `The last residence permit you entered begins on ${before.from}, before protection was granted; the permit for protection is issued only after the grant, so please check the dates and the type of permit.`,
          ),
        sinceApplication,
        L(
          `按居留许可算，递交前 ${years} 年要一直合法居留（Lei 23/2007 art. 126 n.º 1 a、n.º 4）。`,
          `On residence permits, you need lawful residence throughout the ${years} years before applying (Lei 23/2007 art. 126 n.º 1 a and n.º 4).`,
        ),
        wait
          ? wait.until
            ? L(
                `获得保护以后的居留许可从 ${wait.until} 起；这以前的等候时间算不算，法律没有写（PD-726），如果算${wait.also}，${couldBe}。`,
                `Your residence permits since protection was granted begin on ${wait.until}. The law does not say whether the wait before that counts (PD-726); if it does${wait.also}, ${couldBe}.`,
              )
            : L(
                `获得保护以前的等候时间算不算，法律没有写（PD-726）；如果算，以后也一直合法居留${wait.also}，${couldBe}。`,
                `The law does not say whether the wait before protection was granted counts (PD-726); if it does, and you have resided lawfully since${wait.also}, ${couldBe}.`,
              )
          : !asPermits && pilot.possibleDate !== onPermits && pilot.summary,
        !open &&
          wait?.asksRenewal &&
          L(
            '旧卡到期后、新卡开始前续期是不是一直在办理，请在问卷里补答。',
            'Please answer in the questionnaire whether the renewal was being processed the whole time between your cards.',
          ),
        !asPermits && (wait || pilot.possibleDate === onPermits) && planned,
      ),
    ),
  };
}

function blueCardTime(ctx: PtFullContext, at: IsoDate) {
  const e = ctx.req.longTerm?.blueCard;
  const rule = p.blueCard.value;
  return at < rule.from
    ? undefined
    : all(
        e?.issuedByPortugal,
        compare(
          e?.continuousPortugueseBlueCardFrom,
          (date) => at >= yearsCompleteOn(date, rule.portugalYears),
        ),
        compare(
          e?.continuousQualifyingEuFrom,
          (date) => at >= yearsCompleteOn(date, rule.euYears),
        ),
        e?.staysVerified === true ? true : undefined,
        e?.euAbsences &&
          continuity(e.euAbsences, {
            years: rule.euYears,
            singleMonths: rule.singleAbsenceMonths,
            totalMonths: rule.totalAbsenceMonths,
          })(at),
      );
}

function longTermLoss(ctx: PtFullContext, hasStatus: boolean): Verdict {
  const { req, at } = ctx;
  const e = req.longTerm;
  if (!hasStatus) return false;
  if (e?.lossReview) return reviewed(e.lossReview);
  const issued = req.permits
    .filter((card) => card.kind === 'eu-long-term' && card.from <= at)
    .sort((a, b) => b.from.localeCompare(a.from))[0].from;
  if (e?.lossReason && e.lossReason !== 'none' && e.lossReason !== 'absence')
    return false;
  const portugalLimit = time.longTermLossYears.value;
  const euLimit =
    e?.formerBlueCard === true
      ? p.blueCard.value.lossEuMonths
      : time.longTermLossEuMonths.value;
  const breaches = (trips: PtTrip[], deadline: (date: IsoDate) => IsoDate) =>
    trips.some((trip) => {
      const start = trip.departed < issued ? issued : trip.departed;
      return (
        start < at && deadline(start) <= at && trip.returned > deadline(start)
      );
    });
  const portugal = breaches(req.trips, (d) => addYears(d, portugalLimit));
  const eu = breaches(e?.euAbsences ?? [], (d) => addMonths(d, euLimit));
  if (portugal || eu || e?.lossReason === 'absence')
    return e?.lossException === 'clear'
      ? true
      : e?.lossException === 'barred'
        ? false
        : undefined;
  if (
    e?.euAbsences === undefined &&
    breaches(req.trips, (d) => addMonths(d, time.longTermLossEuMonths.value))
  )
    return undefined;
  return e?.lossReason === 'none' ? true : undefined;
}

export function longTermResidence(
  ctx: PtFullContext,
  pilot: PtPathway,
  /**
   * Where the years can depend on the claim for protection: the dates they may
   * be counted from or, with an answer on it missing, whether they may be
   * complete on the simulation date.
   */
  claim?: { protection?: PtRequest['protection']; possible?: boolean },
) {
  const { req, at, L, check, titleCheck, pathway, pilotChecks } = ctx;
  const e = req.longTerm;
  const r = req.residence;
  const { operation, hasStatus } = ptLongTermProcedure(req);
  const protectedStatus =
    e?.qualifyingProtectionGranted === true
      ? true
      : e?.qualifyingProtectionGranted === false || e?.basis === 'ordinary'
        ? false
        : undefined;
  const fees = p.aimaLongTermFees.value;
  const fee = aimaFees(ctx, 'C09-FEE', {
    entries:
      operation === 'replace'
        ? [['换卡', 'Replacement card', fees.card]]
        : [
            ['分析', 'Analysis', fees.analysis],
            ['发卡', 'Card issue', fees.card],
          ],
    sources: p.aimaLongTermFees.sources,
    statutoryExemption: protectedStatus,
  });
  const resource = means(
    ctx,
    'C04',
    foreignLaw('art. 126(1)(b), (6), p101'),
    'long-term',
  );
  const coverage = health(ctx, 'C05', [
    foreignLaw('art. 126(1)(c), p101'),
    residenceReg('DR 84/2007 art. 74(1)(d)'),
    aimaLongTerm('Documentos necessários'),
  ]);
  const accommodation = housing(ctx, 'C06', [
    foreignLaw('art. 126(1)(d), p101'),
    residenceReg('DR 84/2007 art. 74(1)(c)'),
  ]);
  const documents = check(
    'C09',
    all(
      r?.travelDocumentValid,
      compliance(r?.tax),
      compliance(r?.socialSecurity),
      reviewed(e?.memberStateChecks),
    ),
    '旅行文件、税社保及成员国核验',
    'Travel documentation, compliance and member-state verification',
    [
      foreignLaw('arts. 129(2)–(4), 130, p102'),
      residenceReg('DR 84/2007 art. 74'),
    ],
    ['PD-389'],
  );
  if (operation === 'recover') {
    return pathway(
      pilot.id,
      pilot.title,
      [
        check(
          'C10',
          compare(e?.lossReason, (reason) => reason === 'absence'),
          '仅因法定缺席丧失身份',
          'Status lost only because of a statutory absence',
          [
            foreignLaw('art. 131(4)–(5), p103'),
            ...p.longTermRecoveryDecisionMonths.sources,
          ],
          ['PD-147'],
          L(
            `符合缺席恢复分支的申请，法定决定时间为 ${p.longTermRecoveryDecisionMonths.value} 个月。`,
            `The statutory decision period for this absence-based recovery application is ${p.longTermRecoveryDecisionMonths.value} months.`,
          ),
        ),
        resource,
        coverage,
        accommodation,
      ],
      { applicable: !isFreeMovement(ctx), notes: [documents, fee] },
    );
  }
  if (operation !== 'grant')
    return pathway(
      pilot.id,
      pilot.title,
      [
        check(
          'C10',
          longTermLoss(ctx, hasStatus),
          '长期居民身份保持及例外',
          'Retention of long-term resident status and exceptions',
          [
            foreignLaw('arts. 129(9), 130(2), 131(1)–(6), pp102–103'),
            ...p.blueCard.sources,
          ],
          ['PD-147', 'PD-389'],
        ),
      ],
      {
        applicable: !isFreeMovement(ctx),
        notes: [
          ...(hasStatus ? pilotChecks(pilot, ['C10-PILOT-ABSENCE']) : []),
          ...(operation === 'replace' ? [documents, fee] : []),
        ],
      },
    );

  const blue = e?.basis === 'blue-card';
  const protection = e?.basis === 'international-protection';
  // The years since the application for protection are enough where they
  // serve, and no others may be complete sooner.
  const since =
    claim?.protection && !isFreeMovement(ctx) ? protectionYears(req) : undefined;
  const counted =
    since &&
    (!since.serve || (pilot.possibleDate && pilot.possibleDate < since.until))
      ? protectionTime(ctx, pilot, since)
      : undefined;
  const protectionEligibleOn =
    e?.protectionApplicationDate &&
    yearsCompleteOn(e.protectionApplicationDate, time.longTermYears.value);
  const continuous = protectionContinuity(req);
  const protectionFacts = all(
    e?.qualifyingProtectionGranted,
    e?.protectionContinuityVerified,
    continuous(at),
  );
  const selectedTime = blue
    ? check(
        'C01',
        compare(e?.blueCard?.issuedByPortugal, (value) => value),
        '合资格的葡萄牙蓝卡身份',
        'Qualifying Portuguese EU Blue Card status',
        [foreignLaw('arts. 121-I, 125–126'), ...p.blueCard.sources],
        ['PD-389'],
      )
    : claim && !counted
      ? check(
          'C01',
          claim.protection
            ? all(
                protectionFacts,
                compare(protectionEligibleOn, (date) => at >= date),
              )
            : claim.possible
              ? undefined
              : false,
          '获保护申请起算的连续合法居留',
          'Continuous lawful residence from the successful protection application',
          [foreignLaw('arts. 125, 126(2), (4)–(5), pp100–101')],
          ['PD-145', 'PD-147'],
          L(
            '须核对最终获保护的申请起点、期间连续性及出境。',
            'Verify the application that led to protection, the continuity of residence and absences.',
          ),
        )
      : undefined;
  const rule = p.blueCard.value;
  const card = e?.blueCard;
  const blueEligibleOn =
    card?.continuousPortugueseBlueCardFrom && card.continuousQualifyingEuFrom
      ? [
          yearsCompleteOn(
            card.continuousPortugueseBlueCardFrom,
            rule.portugalYears,
          ),
          yearsCompleteOn(card.continuousQualifyingEuFrom, rule.euYears),
        ].sort()[1]
      : undefined;
  const blueCheck = blue
    ? check(
        'C03',
        blueCardTime(ctx, at),
        '蓝卡欧盟累计及葡萄牙蓝卡年限',
        'EU Blue Card qualifying residence and Portuguese Blue Card period',
        p.blueCard.sources,
        ['PD-389'],
        L(
          `核对欧盟 ${rule.euYears} 年、紧接申请前持葡萄牙蓝卡 ${rule.portugalYears} 年，离开欧盟单次少于 ${rule.singleAbsenceMonths} 个月且合计不超过 ${rule.totalAbsenceMonths} 个月。混合许可须确认其可计时间。`,
          `Check ${rule.euYears} EU years, ${rule.portugalYears} immediately preceding years on a Portuguese Blue Card, and absences from the EU shorter than ${rule.singleAbsenceMonths} months each and no more than ${rule.totalAbsenceMonths} in total. Confirm how mixed permits count.`,
        ),
      )
    : undefined;
  const waits = [];
  if (
    blueCheck &&
    blueEligibleOn &&
    blueEligibleOn > at &&
    at >= rule.from &&
    blueCardTime(ctx, blueEligibleOn) === true
  ) {
    waits.push({ check: blueCheck, until: blueEligibleOn });
  }
  if (
    protection &&
    selectedTime &&
    protectionEligibleOn &&
    protectionEligibleOn > at &&
    protectionFacts === true &&
    continuous(protectionEligibleOn) === true
  ) {
    waits.push({ check: selectedTime, until: protectionEligibleOn });
  }
  // Granted protection by the answers, it is no longer the permit held.
  const displaced = !protectedStatus && ptOnTemporaryProtection(req);
  const category = check(
    'C01-CATEGORY',
    displaced
      ? false
      : compare(e?.currentCategory, (category) => category === 'qualifying'),
    '申请时属于合资格的第三国居留类别',
    'Qualifying third-country residence category on application',
    [foreignLaw('art. 125(1)–(2), pp100–101')],
    ['PD-147'],
    displaced
      ? L(
          '记录里评估日持的是临时保护证件，持这种证件不能申请欧盟长期居民（art. 125 n.º 2 b），要先换成别的居留许可。',
          'On the assessment date you hold a temporary protection title, and its holders cannot apply for EU long-term resident status (art. 125 n.º 2 b); you need to change to another residence permit first.',
        )
      : undefined,
  );
  // Without a valid title the residence is not lawful either.
  const title = titleAnswered(ctx)
    ? [
        titleCheck('C01-TITLE', [
          foreignLaw('arts. 85(1)–(2), 126(1)(a), pp69, 101'),
        ]),
      ]
    : [];
  const baseTime = counted
    ? [counted.check]
    : pilotChecks(pilot, ['C01', 'C01-SINGLE-ABSENCE', 'C01-TOTAL-ABSENCE']);
  if (!baseTime.length)
    baseTime.push(
      check(
        'C01',
        undefined,
        '连续合法居留时间',
        'Continuous lawful residence',
        time.longTermYears.sources,
        ['PD-147'],
        pilot.summary,
      ),
    );
  return pathway(
    pilot.id,
    pilot.title,
    [
      ...title,
      category,
      ...(selectedTime && !waits.some(({ check }) => check === selectedTime)
        ? [selectedTime]
        : []),
      ...(protection
        ? [
            check(
              'C02',
              reviewed(e?.protectionWithdrawal),
              '国际保护没有被撤销或拒绝续予',
              'International protection not withdrawn or refused renewal',
              [foreignLaw('art. 127(3), p102; Lei 27/2008 art. 41(1)(a)–(b)')],
              ['PD-147'],
            ),
          ]
        : []),
      ...(blueCheck && !waits.some(({ check }) => check === blueCheck)
        ? [blueCheck]
        : []),
      resource,
      coverage,
      accommodation,
      basicPortuguese(ctx, 'C07', true),
      check(
        'C08',
        reviewed(e?.publicOrder),
        '没有公序或公共安全方面的障碍',
        'No public order or public security bar',
        [foreignLaw('art. 127(1)–(2), p101')],
        ['PD-388'],
      ),
    ],
    {
      applicable: !isFreeMovement(ctx),
      waits,
      ...(selectedTime
        ? {}
        : { pilot, timing: counted?.timing, timeChecks: baseTime }),
      notes: [documents, fee],
    },
  );
}

export function renewalCrime(ctx: PtFullContext, id: string) {
  const e = ctx.req.renewal;
  const { expulsion } = ctx;
  return ctx.check(
    id,
    all(
      sentencing(ctx, false),
      compare(e?.contumacia, (value) => value !== 'active'),
      reviewed(e?.publicOrder),
      compare(e?.euRestrictiveMeasure, (value) => !value),
      e?.servingSentence
        ? compare(e.expulsionOrdered, (value) => !value)
        : true,
    ),
    '续期刑期、公序、安全、制裁与 contumácia',
    'Renewal sentences, public order, security, sanctions and contumácia',
    [
      ...p.renewalPrisonYears.sources,
      foreignLaw('arts. 77(3), 78(2)(d), (3)–(5), 79, pp66–67'),
      ...(expulsion?.sources ?? []),
    ],
    ['PD-388'],
    expulsion?.note,
  );
}

// Lei 61/2025 art. 101: a family reunification renewal in a
// procedure started from its entry into force (applies) must show the
// art. 101(1)(a) housing, the integration measures, knowledge of Portuguese
// and constitutional values and means without social support, unless AIMA
// accepts a cause not attributable to the family (n.º 4). A humanitarian
// exemption (n.º 5) covers the measures only. When the version is unknown
// (applies undefined) both checks stay pending (PD-441). Under n.º 2,
// reunification with a refugee is exempt from the two n.º 1 conditions.
export function familyRenewal(
  ctx: PtFullContext,
  id: string,
  e: PtFamilyRenewalEvidence | undefined,
  use: ReturnType<typeof ptFamilyRenewalEvidenceUse>,
) {
  const {
    applies,
    assessmentDate,
    refugee,
    requiresIntegration,
    requiresHousingAndMeans,
  } = use;
  if (applies === false) return [];
  // The standard presupposes proof of own or rented housing, recorded in the
  // general accommodation answer.
  const proof = requiresHousingAndMeans ? ctx.req.residence?.accommodation : undefined;
  const housing = !requiresHousingAndMeans
    ? true
    : proof === 'none' || e?.familyHousing === 'not-met'
      ? false
      : proof === 'documented' && e?.familyHousing === 'meets'
        ? true
        : undefined;
  const means = requiresHousingAndMeans ? e?.familyMeansWithoutSupport : true;
  const housingResult =
    assessmentDate === undefined ? housing : any(housing, refugee);
  const meansResult =
    assessmentDate === undefined ? means : any(means, refugee);
  const met = !requiresIntegration
    ? true
    : all(
        e?.familyMeasures === undefined
          ? undefined
          : e.familyMeasures !== 'not-completed',
        e?.familyKnowledgeAccepted,
        meansResult,
      );
  const sources =
    assessmentDate === undefined
      ? p.familyRenewalIntegrationFrom.sources
      : [
          ...p.familyRenewalIntegrationFrom.sources,
          portugalFamilyRefugeeSource,
        ];
  const pendingSponsor = ctx.L(
    ` 须按模拟采用的参考日期（${assessmentDate}）确认是否属于葡萄牙认可的难民的家庭团聚，才能判断豁免。`,
    ` Confirm whether the case concerns reunification with a refugee recognised by Portugal on the reference date used by this simulation (${assessmentDate}) to determine whether the exemption applies.`,
  );
  const housingDependsOnSponsor =
    assessmentDate !== undefined && refugee === undefined && housing !== true;
  const meansDependsOnSponsor =
    assessmentDate !== undefined &&
    refugee === undefined &&
    means !== true &&
    met === undefined;
  const version =
    applies === undefined
      ? ctx.L(
          ' 未答本次续期是否在 Lei 61/2025 施行前递交，适用版本待确认。',
          ' Whether this renewal was filed before Lei 61/2025 came into force is not answered, so the applicable version is pending.',
        )
      : '';
  return [
    {
      ...ctx.check(
        `${id}-HOUSING`,
        applies ? housingResult : undefined,
        '家庭团聚续期的住房标准',
        'Family reunification renewal: housing standard',
        sources,
        housingDependsOnSponsor ? ['PD-441', 'PD-560'] : ['PD-441'],
        refugee === true
          ? ctx.L(
              '属于葡萄牙认可的难民的家庭团聚，按 art. 101(2) 免除第 1 款的住房标准。',
              'Reunification with a refugee recognised by Portugal is exempt from the housing standard in paragraph 1 under art. 101(2).',
            )
          : ctx.L(
              '须有自有或租赁住房的证明，且住房按同地区可比家庭的通常标准、符合安全卫生的一般规定（art. 101(1)(a)）；具体标准由部长令（portaria）规定，尚未找到已公布的部长令，以 AIMA 的认定为准。',
              'Proof of own or rented housing that is normal for a comparable family in the same region and meets the general safety and health rules (art. 101(1)(a)); a portaria sets the standard and none has been found published, so AIMA’s finding decides.',
            ) +
              version +
              (housingDependsOnSponsor ? pendingSponsor : ''),
      ),
      ...(refugee === true && { applicable: false }),
    },
    ctx.check(
      id,
      applies ? met : undefined,
      refugee === true
        ? '家庭团聚续期的融入条件'
        : '家庭团聚续期的融入条件与不计社会救助的生计',
      refugee === true
        ? 'Family reunification renewal: integration conditions'
        : 'Family reunification renewal: integration conditions and means without social support',
      sources,
      meansDependsOnSponsor ? ['PD-441', 'PD-560'] : ['PD-441'],
      ctx.L(
        '融入措施由 decreto regulamentar 规定（art. 101(3)），尚未找到已公布的条例；对葡语与宪法原则价值的认识是第 4 款另列的要求，原文没有定出标准。以 AIMA 的认定为准；人道豁免（n.º 5）只免融入措施。',
        'A decreto regulamentar sets the integration measures (art. 101(3)) and none has been found published; knowledge of Portuguese and constitutional values is a separate requirement in n.º 4 with no stated standard. AIMA’s finding decides; a humanitarian exemption (n.º 5) covers the measures only.',
      ) +
        version +
        (refugee === true
          ? ctx.L(
              ' 第 1 款的生计条件按 art. 101(2) 豁免。',
              ' Art. 101(2) exempts this case from the means requirement in paragraph 1.',
            )
          : meansDependsOnSponsor
            ? pendingSponsor
            : ''),
    ),
  ];
}

export function ordinaryRenewal(ctx: PtFullContext) {
  const { req, at, L, check, pathway } = ctx;
  const barred = ctx.cancelled ?? ctx.expulsion;
  const e = req.renewal;
  const r = req.residence;
  // The title for temporary protection is extended for all at once.
  const displaced = ptOnTemporaryProtection(req);
  const {
    card: ordinaryCard,
    filedOn,
    previousFiling,
  } = ordinaryRenewalCard(req);
  const card = displaced ? undefined : ordinaryCard;
  const end = card && ptCardEnd(card, at);
  const period = end ? ptRenewalPeriod(card, end) : undefined;
  const { opens, deadline } = period ?? {};
  // Without the filing date, a receipt or payment proof can show it was in time.
  const filing =
    card &&
    period &&
    ptRenewalFiling(e, card, period, filedOn && filedOn > at ? filedOn : at);
  const early =
    end && filing?.when === 'early'
      ? ptFiledEarly(L, filing.day, end)
      : undefined;
  const date = filing?.when === 'in time' ? filing.day : (filedOn ?? at);
  const inWindow =
    opens && deadline ? date >= opens && date <= deadline : undefined;
  const late = !early && deadline && date > deadline;
  // Only what has been filed can be turned down. A late renewal still to be
  // filed is for AIMA to decide, as with a golden visa (PD-149).
  const answer = e?.lateSubmissionAccepted;
  const lateAccepted =
    (answer && !previousFiling) || filing ? answer : undefined;
  const permitUsable = all(
    permitKept(req),
    e?.servingSentence ? compare(e.expulsionOrdered, (value) => !value) : true,
  );
  // Whether AIMA takes one filed before the window is open too (PD-149).
  const valid = all(
    permitUsable,
    early ? undefined : late ? lateAccepted : inWindow,
  );
  const state = !card
    ? 'NOT_MET'
    : valid === true
      ? 'MET'
      : valid === undefined
        ? 'UNKNOWN'
        : opens && date < opens && !filedOn && permitUsable !== false
          ? permitUsable === true
            ? 'FUTURE'
            : 'UNKNOWN'
          : 'NOT_MET';
  const purpose =
    e?.purpose === 'study'
      ? e.studyInterruptionAccepted === true
        ? true
        : all(
            e.purposeEvidence,
            e.studyEnrolled,
            e.studyProgress,
            e.feesAndInternshipEvidence,
          )
      : e?.purpose && e.purpose !== 'other'
        ? e.purposeEvidence
        : undefined;
  const fees = e?.purpose === 'blue-card' ? p.aimaBlueFees : p.aimaOrdinaryFees;
  const familyRule = ptFamilyRenewalEvidenceUse(req, 'renewal');
  // DL 85-B/2025 art. 2: a card that ended in its range is accepted until
  // acceptedUntil (inclusive), then with AIMA's payment proof for proofDays.
  // A proof for any other card has no stated validity (PD-442).
  const expired = p.expiredPermitRenewal.value;
  // The decree applies only from its entry into force, proof or not.
  const inForce = at >= expired.from;
  const inRange =
    !!card?.to &&
    card.to >= expired.expiredFrom &&
    card.to <= expired.expiredUntil;
  const proof = e?.paymentProofIssuedOn;
  const receipt = e?.receiptIssuedOn;
  const receiptEnds =
    receipt &&
    (e?.receiptExtendedThrough ?? addDays(receipt, p.renewalReceiptDays.value));
  // AIMA's notice that a card stays valid in Portugal during its renewal.
  const noticed = at >= p.pendingRenewalCardFrom.value;
  const notice = L(
    `AIMA ${p.pendingRenewalCardFrom.value} 说明：续期办理期间，居留卡在葡萄牙境内继续有效。`,
    `AIMA said on ${p.pendingRenewalCardFrom.value} that a residence card stays valid in Portugal while its renewal is being processed.`,
  );
  const cardKept = noticed && !!cardUnderRenewal(req);
  const notes = [
    ...(receipt && receiptEnds
      ? [
          check(
            'E01-RECEIPT',
            receipt <= at && (at <= receiptEnds || cardKept),
            '续期待决期间回执与居留卡的效力',
            'Effect of the receipt and the card while the renewal is pending',
            [
              ...p.renewalReceiptDays.sources,
              ...(cardKept ? p.pendingRenewalCardFrom.sources : []),
            ],
            ['PD-145'],
            L(
              `续期回执自 ${receipt} 起与居留卡效力相同，到 ${receiptEnds} 为止。`,
              `The renewal receipt has the card’s effects from ${receipt} until ${receiptEnds}.`,
            ) +
              (cardKept
                ? L(
                    `${notice}这以续期还没有决定、居留许可没有被取消为前提。说明没有引用法条，也没有说这段时间算不算永久居留要求的年限（PD-433）。`,
                    ` ${notice} This holds while the renewal is undecided and the permit has not been cancelled. AIMA cites no article and does not say whether this time counts toward the years needed for permanent residence (PD-433).`,
                  )
                : ''),
          ),
        ]
      : []),
    ...(inForce && (inRange || proof)
      ? [
          check(
            'E01-PAYMENT-PROOF',
            !inRange
              ? undefined
              : at <= expired.acceptedUntil
                ? true
                : proof
                  ? proof <= at && at <= addDays(proof, expired.proofDays)
                  : undefined,
            '过期卡的过渡效力与 AIMA 续期缴费凭证',
            'Transitional acceptance of an expired card and AIMA’s renewal payment proof',
            [
              ...p.expiredPermitRenewal.sources,
              ...(noticed ? p.pendingRenewalCardFrom.sources : []),
            ],
            inRange ? [] : ['PD-442'],
            (inRange
              ? L(
                  `卡在 ${expired.expiredFrom} 至 ${expired.expiredUntil} 之间到期：接受至 ${expired.acceptedUntil}（含），此后凭 AIMA 续期缴费凭证，自签发起 ${expired.proofDays} 天有效。`,
                  `The card ended between ${expired.expiredFrom} and ${expired.expiredUntil}: it is accepted until ${expired.acceptedUntil} (inclusive), then with AIMA’s renewal payment proof, valid ${expired.proofDays} days from issue.`,
                )
              : L(
                  'DL 85-B/2025 的缴费凭证期限写在所列期间到期的卡之下；其他卡的缴费凭证效力待确认。',
                  'DL 85-B/2025 sets the payment proof’s validity for cards that ended in the listed period; for other cards it is pending.',
                )) +
              (noticed
                ? L(
                    `这里只看这部法令的期限。${notice}`,
                    ` This looks only at the decree’s time limits. ${notice}`,
                  )
                : ''),
          ),
        ]
      : []),
    ...(!previousFiling && e?.releasedOn && e.filedOn
      ? [
          check(
            'E01-RELEASE',
            e.filedOn >= e.releasedOn &&
              e.filedOn <= addDays(e.releasedOn, p.renewalReleaseDays.value),
            '出狱后续期的免罚期限',
            'Post-release renewal deadline for the fine exception',
            p.renewalReleaseDays.sources,
            ['PD-395'],
          ),
        ]
      : []),
    check(
      'E06-DOCUMENTS',
      all(r?.travelDocumentValid, r?.criminalRecordAvailable),
      '旅行文件和葡萄牙犯罪记录查询',
      'Travel document and Portuguese criminal-record check',
      [residenceReg('DR 84/2007 art. 63(1), (15)')],
      ['PD-395'],
    ),
    aimaFees(ctx, 'E07', {
      entries: [
        ['分析', 'Analysis', fees.value.analysis],
        ['续卡', 'Renewal card', fees.value.renew],
      ],
      sources: fees.sources,
    }),
  ];
  // Those of the asylum law are renewed under it.
  const underAsylumLaw =
    !card &&
    !displaced &&
    req.permits.some(
      ({ kind }) =>
        kind === 'protection-pending' || kind === 'international-protection',
    );
  const sentences = (...parts: string[]) =>
    parts.filter(Boolean).join(L('', ' '));
  // Where AIMA takes the renewal of the card held, by the date on it, while it
  // is still to be filed.
  const held = permitUsable !== false && currentTemporaryCard(req) === card;
  const overdue = late && held;
  const announced = p.endedPermitRenewalAnnounced;
  const where =
    !held || !end || filing
      ? ''
      : end > expired.expiredUntil
        ? L(
            `${expired.expiredUntil} 以后到期的居留许可，AIMA 在 ${announced.value} 公告：在它的续期平台（Portal de Renovações，portal-renovacoes.aima.gov.pt）申请。`,
            `For a permit that ends after ${expired.expiredUntil}, AIMA announced on ${announced.value}: apply on its renewals portal (Portal de Renovações, portal-renovacoes.aima.gov.pt).`,
          )
        : late && inRange
          ? L(
              `${expired.expiredFrom} 至 ${expired.expiredUntil} 到期的居留许可，AIMA 后来在 ${announced.value} 公告：收到它的续期通知的，按通知办理；还没有收到的，在 services.aima.gov.pt/RAR/reqrenew 申请。`,
              `For a permit that ended between ${expired.expiredFrom} and ${expired.expiredUntil}, AIMA announced later, on ${announced.value}: follow its renewal notice if you have received one, and otherwise apply at services.aima.gov.pt/RAR/reqrenew.`,
            )
          : '';
  const whereToFile =
    where &&
    sentences(
      where,
      L(
        '葡语国家共同体（CPLP）居留许可另在 services.aima.gov.pt/CPLP 办理。',
        'CPLP residence permits are renewed separately, at services.aima.gov.pt/CPLP.',
      ),
    );
  // In one sentence with the window: the summary of a result shows no more.
  const outcome = !overdue
    ? ''
    : (filing && (filedOn || opens! <= deadline)
        ? L('，', '; ') + ptFiledLate(L, filing)
        : opens! > deadline
          ? ''
          : L('，这一期限已过', ', which has passed')) +
      (lateAccepted === undefined
        ? (filing
            ? ''
            : L(
                '；按所填答案还没有递交',
                '; by your answers the renewal has not been filed yet',
              )) +
          L(
            '，能不能续以 AIMA 的决定为准',
            ', and whether it is renewed is for AIMA to decide',
          )
        : lateAccepted
          ? L(
              '，按所填答案 AIMA 已经受理这份续期申请',
              ', and by your answer AIMA has accepted the application',
            )
          : L(
              '，按所填答案 AIMA 没有受理这份续期申请',
              ', and by your answer AIMA did not accept the application',
            ));
  const filingNote = !overdue
    ? whereToFile ||
      L(
        '逾期或例外请核对正式受理。',
        'Verify formal acceptance for late filings and exceptions.',
      )
    : lateAccepted
      ? ''
      : sentences(
          L(
            '逾期申请的，法律规定可以罚款，没有说不受理（art. 201）。',
            'The law allows a fine for a late application and does not say that it is refused (art. 201).',
          ),
          ...(lateAccepted === undefined
            ? [
                answer === false
                  ? L(
                      '没有填这张卡续期的递交日期，按还没有递交算。',
                      'No filing date is entered for this card, so it is taken as not filed yet.',
                    )
                  : '',
                whereToFile,
              ]
            : []),
        );
  const previousFilingNote = previousFiling
    ? L(
        `所填的递交日 ${previousFiling} 是上一张卡的续期递交日，请填写当前这张卡的续期递交日。`,
        `The filing date you entered, ${previousFiling}, is for renewing your previous card, so enter the filing date for your current card.`,
      )
    : '';
  const window = check(
    'E01',
    !card ? false : state === 'UNKNOWN' ? undefined : valid,
    '临时许可及续期窗口',
    'Temporary title and renewal window',
    [
      foreignLaw('arts. 75, 78(1), (7), 79, 81-A, pp65–69'),
      ...time.renewalDeadlineDays.sources,
      src(
        'SRC-472',
        'DR 9/2018 art. 2 (DR 84/2007 art. 63(16))',
        'https://files.diariodarepublica.pt/1s/2018/09/17500/0471804757.pdf',
      ),
      ...(underAsylumLaw
        ? [
            src(
              'SRC-690',
              'Lei 27/2008 arts. 27 n.º 1, 67 n.º 1–3 (pp21, 29–30)',
            ),
          ]
        : []),
      ...(displaced ? time.temporaryProtectionUntil.sources : []),
      ...(card && barred ? barred.sources : []),
      ...(overdue && !lateAccepted ? [foreignLaw('art. 201 (p130)')] : []),
      ...(whereToFile ? announced.sources : []),
    ],
    ['PD-145', 'PD-149'],
    displaced
      ? L(
          `记录里评估日持的是临时保护证件。这种证件不用自己申请续期，由部长会议决议统一延长，现在到 ${time.temporaryProtectionUntil.value}（Lei 67/2003 art. 7 n.º 2、RCM 53-A/2026），不走这条路径。`,
          `On the assessment date you hold a temporary protection title. It is not renewed on application: the Council of Ministers extends them all, now until ${time.temporaryProtectionUntil.value} (Lei 67/2003 art. 7 n.º 2, RCM 53-A/2026), so it does not go this way.`,
        )
      : underAsylumLaw
        ? L(
            '记录里没有按外国人法续期的临时居留许可。获得国际保护后的居留许可按庇护法续期（Lei 27/2008 art. 67 n.º 1–3），等候国际保护决定期间的许可续到最终决定为止（art. 27 n.º 1），都不走这条路径。',
            'Your record has no temporary residence permit that is renewed under the foreigners law. The permit for international protection is renewed under the asylum law (Lei 27/2008 art. 67 n.º 1–3), and the one held while a claim is decided until the final decision (art. 27 n.º 1), so neither goes this way.',
          )
        : card && barred
          ? barred.note
          : early
            ? sentences(previousFilingNote, ...early)
            : card && opens && deadline
              ? sentences(
                  previousFilingNote,
                  (opens > deadline
                    ? L(
                        `按卡面日期，续期最晚 ${deadline} 递交，而这张许可 ${card.from} 才生效，没有一天可以按时递交`,
                        `By the date on this card, the renewal is due by ${deadline}, but the permit only begins on ${card.from}, which leaves no day to file in time`,
                      )
                    : L(
                        `按卡面日期的常规窗口为 ${opens} 至 ${deadline}`,
                        `The ordinary window for this card is ${opens} to ${deadline}`,
                      )) +
                    outcome +
                    L('。', '.'),
                  filingNote,
                )
              : previousFilingNote || undefined,
  );
  return pathway(
    'PT-TEMPORARY-RENEWAL',
    L('一般临时居留续期', 'Ordinary temporary residence renewal'),
    [
      means(
        ctx,
        'E02',
        foreignLaw('art. 78(2)(a), p66'),
        e?.purpose === 'employment' ? 'employment-renewal' : undefined,
      ),
      // Art. 101(4) concerns its own conditions. Ordinary renewal must
      // also satisfy art. 78(2)(b) and provide the art. 63(1)(c) proof.
      housing(ctx, 'E03', [
        foreignLaw('art. 78(2)(b), p66'),
        residenceReg('DR 84/2007 art. 63(1)(c)'),
      ]),
      check(
        'E04',
        all(compliance(r?.tax), compliance(r?.socialSecurity)),
        '税务与社保合规',
        'Tax and social security compliance',
        [
          foreignLaw('art. 78(2)(c), p66'),
          residenceReg('DR 84/2007 art. 63(3)–(4)'),
        ],
        ['PD-395'],
      ),
      renewalCrime(ctx, 'E05'),
      generalRefusal(ctx, 'E05-GENERAL'),
      check(
        'E06',
        purpose,
        '维持原许可目的及相应证明',
        'Continuing to meet the original permit purpose',
        [
          foreignLaw('arts. 78(2), 91(1)(d)'),
          residenceReg('DR 84/2007 art. 63(1)–(11), (15)'),
        ],
        ['PD-395'],
      ),
      ...familyRenewal(ctx, 'E06-FAMILY', e, familyRule),
      ...(e?.purpose === 'study'
        ? [
            health(ctx, 'E06-STUDY-HEALTH', [
              residenceReg('DR 84/2007 art. 63'),
              foreignLaw('art. 91(1)(d)'),
            ]),
          ]
        : []),
    ],
    {
      applicable: !isFreeMovement(ctx),
      timing: {
        status: state,
        earliestDate: state === 'FUTURE' ? opens || undefined : undefined,
      },
      timeChecks: [window],
      notes,
      renewalWindow:
        opens &&
        deadline &&
        at <= deadline &&
        opens <= deadline &&
        (filing?.when !== 'in time' || filing.day > at)
          ? { from: opens, to: deadline }
          : undefined,
    },
  );
}
