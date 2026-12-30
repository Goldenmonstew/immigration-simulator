import {
  portugal2026_11,
  portugalFull2026_11,
} from '@uk-immigration/policy-data/portugal';
import type { SourceRef } from '@uk-immigration/policy-data';
import type { CountryCheck, CountryPathway } from './country-result';
import { addDays, addYears } from './dates';
import {
  ptCardEnd,
  ptIsRenewed,
  ptIsTemporaryProtection,
  ptIsTitle,
  ptNextTitle,
  ptOnTemporaryProtection,
  ptResidenceRightEnds,
  ptRenewalFiling,
  ptRenewalPeriod,
} from './portugal';
import type { PtPathway } from './portugal';
import type {
  PtFamilyRenewalEvidence,
  PtFullPathway,
  PtFullRequest,
  PtMeansEvidence,
  PtOfficialReview,
} from './portugal-full-types';
import { textFor } from './rule';
import type { IsoDate } from './types';

export const time = portugal2026_11.values;
export const p = portugalFull2026_11.values;
export type Verdict = boolean | undefined;

/** The day an applicant comes of age. */
export const ptAdultOn = ({ birthDate }: Pick<PtFullRequest, 'birthDate'>) =>
  birthDate && addYears(birthDate, p.adulthood.value);

type InvestmentProcedureInput = Pick<
  PtFullRequest,
  'simulationDate' | 'investment'
> &
  Partial<Pick<PtFullRequest, 'permits'>>;

type ResidenceOperationInput = Pick<PtFullRequest, 'simulationDate'> &
  Partial<Pick<PtFullRequest, 'permits'>>;

export function ptPermanentProcedure({
  simulationDate,
  permits = [],
  permanentOperation,
}: ResidenceOperationInput & Pick<PtFullRequest, 'permanentOperation'>) {
  const currentAri = permits.some(
    (card) => card.kind === 'ari-permanent' && card.from <= simulationDate,
  );
  const hasPermanent = currentAri || permits.some(
    (card) => card.kind === 'permanent' && card.from <= simulationDate,
  );
  return { operation: permanentOperation ?? (hasPermanent ? 'retain' : 'grant'), hasPermanent, currentAri };
}

export function ptLongTermProcedure({
  simulationDate,
  permits = [],
  longTerm,
}: ResidenceOperationInput & Pick<PtFullRequest, 'longTerm'>) {
  const hasStatus = permits.some(
    (card) => card.kind === 'eu-long-term' && card.from <= simulationDate,
  );
  return { operation: longTerm?.operation ?? (hasStatus ? 'retain' : 'grant'), hasStatus };
}

/**
 * The latest residence title begun by the simulation date, if one that ends and
 * is renewed: not that for temporary protection.
 */
export function currentTemporaryCard({
  simulationDate: at,
  permits = [],
}: ResidenceOperationInput) {
  const latest = permits
    .filter(
      (card) =>
        (ptIsTitle(card) || ptIsTemporaryProtection(card)) && card.from <= at,
    )
    .sort((a, b) => b.from.localeCompare(a.from))[0];
  return latest && ptIsRenewed(latest) ? latest : undefined;
}

/** The ordinary card for the renewal and any filing date that belongs to it. */
export function ordinaryRenewalCard({
  simulationDate: at,
  permits = [],
  renewal,
}: ResidenceOperationInput & Pick<PtFullRequest, 'renewal'>) {
  const heldOn = (day: IsoDate) =>
    permits
      .filter(
        (card) =>
          (card.kind === 'temporary' || card.kind === 'study') &&
          card.from <= day,
      )
      .sort((a, b) => b.from.localeCompare(a.from))[0];
  const current = heldOn(at);
  const entered = renewal?.filedOn;
  // Art. 78(1) sets the deadline for the card being renewed (SRC-123, p66).
  const previousFiling =
    entered && current && entered < current.from ? entered : undefined;
  const filedCard = entered && !previousFiling ? heldOn(entered) : undefined;
  return {
    card: filedCard ?? current,
    filedOn: filedCard ? entered : undefined,
    previousFiling,
  };
}

/**
 * That card, when it had ended by a simulation date on or after AIMA's notice:
 * it stays valid in Portugal if its renewal is still being processed (SRC-845).
 */
export function ptLapsedCard(req: ResidenceOperationInput) {
  const card = currentTemporaryCard(req);
  return req.simulationDate >= p.pendingRenewalCardFrom.value &&
    card?.to &&
    card.to < req.simulationDate
    ? card
    : undefined;
}

/**
 * Temporary cards whose holder got the next title only after the right of
 * residence had run out, unless AIMA was processing the renewal throughout
 * (SRC-845). Cards that ended before the extensions of 2020 keep the six
 * months alone (PD-145).
 */
export function ptRenewedLate({
  simulationDate: at,
  permits = [],
}: ResidenceOperationInput) {
  if (at < p.pendingRenewalCardFrom.value) return [];
  return permits.filter((card) => {
    if (
      !ptIsRenewed(card) ||
      !card.to ||
      card.to < p.expiredPermitRenewal.value.expiredFrom ||
      card.to >= at
    )
      return false;
    const next = ptNextTitle(permits, card);
    return (
      !!next && next <= at && next > addDays(ptResidenceRightEnds(card.to), 1)
    );
  });
}

/**
 * The permit held has been cancelled: two questions ask, the one on the
 * renewal and the one on the authority's finding, and either can say so.
 */
export const permitCancelled = ({ renewal, residence }: PtFullRequest) =>
  renewal?.residencePermitCancelled === true ||
  residence?.statusCancellation === 'barred';

/** Whether it has been kept, by the question on the renewal. */
export const permitKept = (req: PtFullRequest): Verdict =>
  permitCancelled(req)
    ? false
    : compare(req.renewal?.residencePermitCancelled, (cancelled) => !cancelled);

/**
 * The temporary card AIMA is still deciding whether to renew, and since when:
 * the day it was filed, AIMA's receipt or its payment proof. A title begun
 * later shows that it has decided.
 */
export function cardUnderRenewal(req: PtFullRequest) {
  const { simulationDate: at, renewal } = req;
  const card = currentTemporaryCard(req);
  if (!card || permitCancelled(req)) return undefined;
  const since = [
    renewal?.filedOn,
    renewal?.receiptIssuedOn,
    renewal?.paymentProofIssuedOn,
  ]
    .filter((date) => date && date >= card.from && date <= at)
    .sort()[0];
  return since ? { card, since } : undefined;
}

export function ptInvestmentProcedure(req: InvestmentProcedureInput) {
  const { permits = [], simulationDate: at, investment } = req;
  const card = permits.some(
    (permit) => permit.kind === 'golden-visa' && permit.from <= at,
  );
  const permanentCard = permits.some(
    (permit) => permit.kind === 'ari-permanent' && permit.from <= at,
  );
  const operation =
    investment?.operation ??
    (permanentCard ? 'replace-permanent' : card ? 'renew' : 'grant');
  return { operation, card, permanentCard };
}

export function ptRefugeeSponsorOnDate(
  answer: PtFamilyRenewalEvidence['familyRefugeeSponsor'],
  date: IsoDate | undefined,
): Verdict {
  return date !== undefined && answer?.assessedOn === date
    ? answer.recognised
    : undefined;
}

/** The art. 101 answers used by a family reunification renewal. */
export function ptFamilyRenewalEvidenceUse(
  req: InvestmentProcedureInput &
    Pick<PtFullRequest, 'renewal'> &
    Partial<Pick<PtFullRequest, 'route'>>,
  procedure: 'investment' | 'renewal',
) {
  const { simulationDate: at, investment, renewal, route } = req;
  const from = p.familyRenewalIntegrationFrom.value;
  const ari = procedure === 'investment';
  const evidence = ari ? investment : renewal;
  const ordinary = !ari && renewal?.purpose === 'family-reunification';
  const { card, previousFiling } = ordinary ? ordinaryRenewalCard(req) : {};
  const filedOn = ordinary && !previousFiling ? renewal?.filedOn : undefined;
  const date = filedOn ?? at;
  // Arts. 8–9 of Lei 61/2025 (SRC-689 p9) turn on when the renewal began.
  const end =
    card &&
    !filedOn &&
    (renewal?.receiptIssuedOn || renewal?.paymentProofIssuedOn) &&
    !ptOnTemporaryProtection({ permits: req.permits ?? [], simulationDate: at })
      ? ptCardEnd(card, at)
      : undefined;
  const proof =
    card && end
      ? ptRenewalFiling(renewal, card, ptRenewalPeriod(card, end), at)
      : undefined;
  const usesFilingVersion =
    ari &&
    at >= from &&
    investment?.holder === 'family' &&
    ptInvestmentProcedure(req).operation === 'renew';
  const applies = ari
    ? usesFilingVersion
      ? compare(
          investment?.filedBeforeFamilyRule,
          (filedBefore) => !filedBefore,
        )
      : false
    : ordinary && (proof?.day ?? date) >= from;
  const assessmentDate =
    applies === true &&
    route !== undefined &&
    route !== 'eu' &&
    route !== 'eea' &&
    date <= at
      ? date
      : undefined;
  const refugee = ptRefugeeSponsorOnDate(
    evidence?.familyRefugeeSponsor,
    assessmentDate,
  );
  const requiresIntegration =
    applies === true && evidence?.familyNotAttributable !== true;
  return {
    applies,
    usesFilingVersion,
    assessmentDate,
    refugee,
    requiresIntegration,
    requiresHousingAndMeans: requiresIntegration && refugee !== true,
  };
}

export function all(...facts: Verdict[]): Verdict {
  return facts.includes(false)
    ? false
    : facts.includes(undefined)
      ? undefined
      : true;
}

export function any(...facts: Verdict[]): Verdict {
  return facts.includes(true)
    ? true
    : facts.includes(undefined)
      ? undefined
      : false;
}

export function reviewed(review?: PtOfficialReview): Verdict {
  return review === 'clear' ? true : review === 'barred' ? false : undefined;
}

export function compare<T>(
  value: T | undefined,
  predicate: (value: T) => boolean,
): Verdict {
  return value === undefined ? undefined : predicate(value);
}

export function src(srcId: string, locator: string, url?: string): SourceRef {
  return url ? { srcId, locator, url } : { srcId, locator };
}

/**
 * Nominal monthly household amount under Portaria 1563/2007 art. 2, from the
 * minimum wage on a date, and the same after an ordinary employee's social
 * security share. Undefined when the household or that year's wage is unknown.
 */
export function householdReference(
  e:
    | Pick<PtMeansEvidence, 'region' | 'otherAdults' | 'dependantChildren'>
    | undefined,
  on: IsoDate,
) {
  const floor = p.minimumWage2026.value;
  if (
    !e?.region ||
    e.otherAdults === undefined ||
    e.dependantChildren === undefined ||
    on < floor.from ||
    on >= floor.until
  )
    return undefined;
  const wage =
    e.region === 'mainland'
      ? floor.mainland
      : e.region === 'madeira'
        ? p.madeiraMinimumWage.value
        : p.azoresMinimumWage.value;
  const gross =
    wage *
    (p.householdWeights.value.firstAdult +
      e.otherAdults * p.householdWeights.value.otherAdult +
      e.dependantChildren * p.householdWeights.value.dependant);
  return {
    gross,
    net: gross * (1 - p.employeeSocialSecurityRate.value),
    sources: [
      ...p.minimumWage2026.sources,
      ...p.employeeSocialSecurityRate.sources,
      ...(e.region === 'madeira'
        ? p.madeiraMinimumWage.sources
        : e.region === 'azores'
          ? p.azoresMinimumWage.sources
          : []),
    ],
  };
}

export function fullContext(req: PtFullRequest) {
  const L = textFor(req);
  const at = req.simulationDate;
  const check = (
    id: string,
    result: Verdict,
    zh: string,
    en: string,
    sources: SourceRef[],
    pd: string[] = [],
    detail?: string,
    note = '',
  ): CountryCheck => {
    const title = L(zh, en);
    const explanation =
      (detail ??
        (result === undefined
          ? L(
              `待确认：缺少「${zh}」所需资料或主管机关结论。`,
              `Pending: evidence or an authority finding for “${en}” is missing.`,
            )
          : result
            ? L(`已满足「${zh}」。`, `The evidence satisfies “${en}”.`)
            : L(
                `未满足「${zh}」。`,
                `The evidence does not satisfy “${en}”.`,
              ))) + note;
    return {
      id: `PT-${id}`,
      title,
      status: result === undefined ? 'UNKNOWN' : result ? 'MET' : 'NOT_MET',
      explanation:
        result === undefined && pd.length
          ? `${explanation} (${pd.join(', ')})`
          : explanation,
      sources,
      ...(result === undefined && pd.length ? { pendingDetails: pd } : {}),
    };
  };

  /** The permit an application rests on has not been cancelled, by either answer. */
  const titleCheck = (id: string, sources: SourceRef[]) =>
    check(
      id,
      !permitCancelled(req) && req.residence?.statusCancellation
        ? reviewed(req.residence.statusCancellation)
        : permitKept(req),
      '居留许可没有被注销',
      'Residence permit not cancelled',
      sources,
      ['PD-146'],
    );

  /** What a renewal is told once the permit held has been cancelled. */
  const cancelled = permitCancelled(req)
    ? {
        note: L(
          '按所填答案，许可已被注销，不能续期：注销后证件要收回（art. 85 n.º 5）。',
          'By your answer the permit has been cancelled, so it cannot be renewed: its card is seized (art. 85 n.º 5).',
        ),
        sources: [src('SRC-123', 'Lei 62/2026 art. 4 (art. 85 n.º 5, p9)')],
      }
    : undefined;
  /** The same, serving a sentence with an expulsion ordered. */
  const expulsion =
    req.renewal?.servingSentence && req.renewal.expulsionOrdered
      ? {
          note: L(
            '按所填答案，正在服刑并已被判附加驱逐，不能续期（art. 79 n.º 1）。',
            'By your answers you are serving a sentence and your expulsion has been ordered, so the permit cannot be renewed (art. 79 n.º 1).',
          ),
          sources: [src('SRC-123', 'art. 79 n.º 1 (p67)')],
        }
      : undefined;

  const pilotChecks = (pilot: PtPathway, ids: string[]) =>
    pilot.checks.map((c, index) =>
      check(
        ids[index],
        c.met,
        c.text,
        c.text,
        c.sources,
        c.pending ?? pilot.pendingDetails,
        c.note ?? pilot.summary,
      ),
    );

  const pathway = (
    id: string,
    title: string,
    checks: CountryCheck[],
    options: {
      timeChecks?: CountryCheck[];
      pilot?: PtPathway;
      /** Time state from a chosen alternate calculation or stage. */
      timing?: Pick<PtPathway, 'earliestDate' | 'sureDate'> & {
        status: CountryPathway['status'];
      };
      waits?: { check: CountryCheck; until: IsoDate }[];
      notes?: CountryCheck[];
      applicable?: Verdict;
      renewalWindow?: PtFullPathway['renewalWindow'];
      /** A reading of the law the assessment rests on, with its pending detail. */
      reading?: { text: string; pendingDetail: string };
    } = {},
  ): PtFullPathway => {
    const timing = options.timing ?? options.pilot;
    const waits = options.waits ?? [];
    const timed = timing?.earliestDate ?? timing?.sureDate;
    // Time still to pass does not count against the pathway, even where the
    // law leaves something about its date open.
    const applicableChecks = [
      ...checks,
      ...(timed && timed > at ? [] : (options.timeChecks ?? [])),
    ];
    const dates = waits.map(({ until }) => until);
    if (timed) dates.push(timed);
    const earliestDate = dates.sort().at(-1);
    const status =
      options.applicable === false || timing?.status === 'NOT_APPLICABLE'
        ? 'NOT_APPLICABLE'
        : applicableChecks.some((c) => c.status === 'NOT_MET') ||
            timing?.status === 'NOT_MET'
          ? 'NOT_MET'
          : applicableChecks.some((c) => c.status === 'UNKNOWN') ||
              timing?.status === 'UNKNOWN'
            ? 'UNKNOWN'
            : timing?.status === 'FUTURE' || waits.length
              ? 'FUTURE'
              : 'MET';
    const allChecks = [
      ...(options.timeChecks ?? []),
      ...checks,
      ...waits.map((wait) => wait.check),
      ...(options.notes ?? []),
    ];
    // What time alone gives while other requirements are open or not met:
    // nothing when the time result fails, or is open without a sure date. On
    // that date itself, what the law leaves open is open still.
    const timeKnown = timing
      ? timing.status === 'MET' || !!timed
      : waits.length > 0;
    const timeAlone =
      !timeKnown || (status !== 'UNKNOWN' && status !== 'NOT_MET')
        ? {}
        : earliestDate && earliestDate > at
          ? { timeStatus: 'FUTURE' as const, timeEarliestDate: earliestDate }
          : {
              timeStatus:
                timing?.status === 'UNKNOWN'
                  ? ('UNKNOWN' as const)
                  : ('MET' as const),
            };
    const pendingDetails = [
      ...new Set([
        ...(options.pilot?.pendingDetails ?? []),
        ...allChecks.flatMap((c) => c.pendingDetails ?? []),
        ...(options.reading ? [options.reading.pendingDetail] : []),
      ]),
    ];
    const summary =
      (timing?.status === 'FUTURE' || waits.length) && status !== 'FUTURE'
        ? L(
            '下列时间项为居留时间预测。完整资格同时取决于其他条件。',
            'The time checks below provide a residence projection. Full eligibility also depends on the other requirements.',
          )
        : status === 'MET'
          ? L(
              '所选手续的实体条件已满足。',
              'The substantive requirements for the selected procedure are met.',
            )
          : status === 'FUTURE'
            ? L(
                '其他实体条件已满足，仍需达到时间条件。',
                'The other substantive requirements are met, and the time requirement is still outstanding.',
              )
            : status === 'NOT_APPLICABLE'
              ? L(
                  '当前身份或手续不适用此路径。',
                  'This pathway does not apply to the current status or procedure.',
                )
              : status === 'NOT_MET'
                ? L(
                    '至少一项实体条件未满足。',
                    'At least one substantive requirement is not met.',
                  )
                : L(
                    '至少一项实体条件待确认。',
                    'At least one substantive requirement needs confirmation.',
                  );
    return {
      id,
      title,
      status,
      summary,
      checks: allChecks,
      earliestDate:
        status === 'MET'
          ? (earliestDate ?? at)
          : status === 'FUTURE'
            ? earliestDate
            : undefined,
      ...timeAlone,
      ...(status !== 'NOT_APPLICABLE' &&
        !cancelled &&
        !expulsion &&
        options.renewalWindow && { renewalWindow: options.renewalWindow }),
      assumptions: [
        ...(options.pilot?.assumptions ?? []),
        ...(options.reading ? [options.reading.text] : []),
      ],
      ...(pendingDetails.length ? { pendingDetails } : {}),
    };
  };

  return {
    req,
    L,
    at,
    check,
    titleCheck,
    cancelled,
    expulsion,
    pilotChecks,
    pathway,
  };
}
export type PtFullContext = ReturnType<typeof fullContext>;

export function nationalityLaw(at: IsoDate, pending?: IsoDate) {
  if (pending && pending > at) return 'uncertain';
  const filed = pending ?? at;
  if (filed < time.oldTextFrom.value || pending === time.lawInForce.value)
    return 'uncertain';
  return filed < time.lawInForce.value ? 'old' : 'new';
}

/**
 * Whether the nationality regulation as amended by DL 234/2026 governs the
 * assessment: from its start, for every application under the current law,
 * filed before that date or not (DL 234/2026 arts. 10–12).
 */
export function ptAmendedNationalityRegulation(at: IsoDate, pending?: IsoDate) {
  return (
    nationalityLaw(at, pending) === 'new' &&
    at >= p.nationalityRegulationFrom.value
  );
}
