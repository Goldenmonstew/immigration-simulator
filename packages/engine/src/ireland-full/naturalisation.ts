import {
  ireland2026_11 as pilot,
  irelandBill2026,
  irelandFull2026_11 as full,
} from '@uk-immigration/policy-data/ireland';
import { addDays, addYears, daysBetween } from '../dates';
import {
  covidExtensions,
  evaluateIrelandTimeline,
  IE_CURRENT_CLOCK,
  permissionValidity,
  RECKONABLE,
} from '../ireland';
import type { IeRequest, IeResidenceDays, IeResult, IeSpouseWaiverCondition, IeTrip } from '../ireland';
import { Days } from '../pilot';
import type { IsoDate } from '../types';
import { ageAtLeast, all, covers, mergePeriods } from './common';
import type {
  IrelandAssessment,
  IrelandCharacter,
  IrelandResidencePeriod,
  IrelandRegistration,
} from './common';

const p = full.naturalisation;

type Place = 'state' | 'northern-ireland' | 'elsewhere';
type IdentityDocument =
  | 'validPassport'
  | 'irp'
  | 'licence'
  | 'servicesCard'
  | 'ppsLetter'
  | 'euId'
  | 'protectionId';

export interface IrelandCitizenship {
  entitlement?:
    'none' | 'already-citizen' | 'birth-descent-or-fbr' | 'uncertain';
  recognisedEarlyMarriage?: boolean;
  character?: IrelandCharacter;
  vetting?: 'completed' | 'authorised' | 'outstanding' | 'pending-review';
  vettingRequired?: boolean;
  intendToReside?: Place;
  willingToDeclare?: boolean;
  declarationCompleted?: boolean;
  approvedAlternativeDeclaration?: boolean;
  identityDocuments?: IdentityDocument[];
  passportExpiredOn?: IsoDate;
  alternativeIdentityEvidence?: boolean;
  birthCertificateOrAcceptedAlternative?: boolean;
  prescribedFormAndWitness?: boolean;
  refereeCount?: number;
  /** One row per calendar year of residence claimed. Count distinct eligible documents in the applicant's name. */
  residenceEvidence?: {
    /** Other years ISD names, checked as well as the years of residence claimed. */
    requiredYears: number[];
    years: { year: number; strong: number; supporting: number }[];
    affidavit?: boolean;
  };
  applicationFeePrepared?: boolean;
  approved?: boolean;
  certificateFeePaid?: boolean;
  certificateIssuedOn?: IsoDate;
  survivorFeeConditions?: boolean;
  additionalEvidence?: {
    requestedOn: IsoDate;
    deadline?: IsoDate;
    suppliedOn?: IsoDate;
  };
  addressUpdated?: boolean;
  /**
   * Aged 18 to 23 on filing, came to Ireland legally with family, at
   * secondary school or went straight on to third level here, and dependent
   * on parents for accommodation and living expenses (SRC-095).
   */
  dependentYoungAdult?: boolean;
  /**
   * Read only by the 2026 Bill column for ordinary naturalisation (SRC-826
   * s4(a)(iv): s15(1)(cb)): owes a debt to a Minister of the Government or
   * has an unpaid fine.
   */
  draftStateDebt?: boolean;
  /** Actual legal and factual residence. Record permission validity and trips separately. */
  residence?: (IrelandResidencePeriod & {
    basis: 'reckonable' | 'excluded' | 'uncertain';
  })[];
  /** Verified dates of reckonable legal residence without an IRP, including any trip being supported. */
  unregisteredResidenceEvidence?: (IrelandResidencePeriod & { to: IsoDate })[];
  spouse?: {
    relationship?: 'spouse' | 'civil-partner' | 'de-facto' | 'ended';
    irishCitizen?: boolean;
    recognised?: boolean;
    livingTogether?: boolean;
    affidavit?: boolean;
    jointAddressEvidenceMonths?: number;
    jointAddressDocuments?: number;
    /** Validated s15A(4) periods with an Irish citizen spouse in the public service abroad. */
    postingPeriods?: IrelandResidencePeriod[];
    postingUnconfirmed?: boolean;
    waiver?: 'none' | 'pending' | 'denied' | 'granted';
    waivedConditions?: IeSpouseWaiverCondition[];
  };
  minor?: {
    authorisedRepresentative?: boolean;
    listedSeriousOffence?: boolean;
    backgroundFormPrepared?: boolean;
    characterWaived?: boolean;
    declarationWaived?: boolean;
    naturalisedParentCertificateOn?: IsoDate;
    relationshipAndConsentEvidence?: boolean;
    childResidenceAndSchoolEvidence?: boolean;
    parentRouteWaiverGranted?: boolean;
  };
  association?: {
    qualifyingRelationship?: boolean;
    relativeEligibleAtRelevantDate?: boolean;
    waiverGranted?: boolean;
    evidence?: {
      residenceYears: number;
      taxResident: boolean;
      currentlyResident: boolean;
      /** Visits in the applicable lookback. */
      visits: number;
      residentFamily: boolean;
      significantContribution: boolean;
      nfqLevel?: number;
      juniorCertificate: boolean;
      leavingCertificate: boolean;
      irishInsurance: boolean;
      prsiContributions: number;
      irishPension: boolean;
      fullIrishLicence: boolean;
      activeIrishBank: boolean;
    };
  };
  protection?: {
    kind?:
      | 'convention-refugee'
      | 'programme-refugee'
      | 'stateless'
      | 'subsidiary'
      | 'pending'
      | 'none';
    grantOn?: IsoDate;
    validRecognition?: boolean;
    identityEvidence?: {
      nationalPassportUnavailable?: boolean;
      certifiedIrishTravelDocument?: boolean;
      refugeeStatusLetter?: boolean;
      /** The official passport affidavit is complete and signed before a legal witness. */
      witnessedPassportAffidavit?: boolean;
    };
    certificationFeeExemptionConfirmed?: boolean;
    /** Confirm an official decision waiving the residence requirements. */
    waiverGranted?: boolean;
    waiverPending?: boolean;
    /** Omit for a decision waiving both residence requirements. */
    waivedResidenceConditions?: ('continuous' | 'prior')[];
  };
  publicService?: {
    qualifyingIrishPublicAppointment?: boolean;
    residesAbroadDuringService?: boolean;
    appointmentEvidence?: boolean;
    waiverGranted?: boolean;
  };
}

export type IrelandNaturalisationPath =
  | 'IE-NATURALISATION'
  | 'IE-SPOUSE'
  | 'IE-MINOR-BORN-IN-STATE'
  | 'IE-MINOR-NATURALISED-PARENT'
  | 'IE-IRISH-ASSOCIATIONS'
  | 'IE-PROTECTION'
  | 'IE-PUBLIC-SERVICE';

function identityScore(c: IrelandCitizenship, day: IsoDate) {
  const params = p.identity.value;
  if (!c.identityDocuments && !c.passportExpiredOn) return undefined;
  const expiredDays = c.passportExpiredOn
    ? daysBetween(c.passportExpiredOn, day)
    : undefined;
  const documents = new Set(c.identityDocuments ?? []);
  const knownPoints = [...documents].reduce((sum, doc) => sum + params[doc], 0);
  if (knownPoints >= params.minimum) return knownPoints;
  if (
    expiredDays === params.expiredBoundaryDays &&
    !documents.has('validPassport')
  )
    return undefined;
  return (
    knownPoints +
    (expiredDays === undefined ||
    expiredDays < 0 ||
    documents.has('validPassport')
      ? 0
      : expiredDays < params.expiredBoundaryDays
        ? params.expiredRecent
        : params.expiredOlder)
  );
}

function tripPeriods(trips: IeTrip[]) {
  return trips.map((trip) => ({
    from: addDays(trip.departed, 1),
    to: addDays(trip.returned, -1),
  }));
}

function residenceWithTrips(
  c: IrelandCitizenship,
  req: IeRequest,
  /** s15 and s15A only: confirmed COVID-19 extensions cover trips (PD-461). */
  covid: boolean,
) {
  let residence = c.residence;
  if (!residence || !req.trips.length) return residence;
  const day = req.simulationDate;
  const away = mergePeriods(tripPeriods(req.trips), day);
  const ranges = mergePeriods(residence.filter(({ basis }) => basis !== 'excluded'), day);
  const permissions = [
    ...permissionValidity(req.permissions),
    ...(covid
      ? covidExtensions(req.permissions, day).filter(({ confirmed }) => confirmed)
      : []),
  ];
  const reckonable = permissions.filter(({ kind }) => RECKONABLE.includes(kind));
  const excluded = [
    ...residence.filter(({ basis }) => basis === 'excluded'),
    ...permissions.filter(({ kind }) => kind === 'ni-residence'),
  ];
  const supported = away.map(({ from, to }) => {
    const departed = addDays(from, -1);
    const returned = addDays(to, 1);
    return covers(reckonable, departed, returned) ||
      covers(c.unregisteredResidenceEvidence ?? [], departed, returned);
  });

  // A merged residence period does not itself establish legal cover while abroad.
  for (const [i, { from, to }] of away.entries()) {
    if (supported[i] || !covers(ranges, addDays(from, -1), addDays(to, 1))) continue;
    residence = residence.flatMap((period): NonNullable<IrelandCitizenship['residence']> => {
      if (period.basis !== 'reckonable' || period.from > to ||
        (period.to && period.to < from)) return [period];
      return [
        ...(period.from < from ? [{ ...period, to: addDays(from, -1) }] : []),
        {
          from: period.from > from ? period.from : from,
          to: period.to && period.to < to ? period.to : to,
          basis: 'uncertain',
        },
        ...(!period.to || period.to > to ? [{ ...period, from: addDays(to, 1) }] : []),
      ];
    });
  }
  const confirmed = residence.filter(({ basis }) => basis === 'reckonable');
  const gaps: NonNullable<IrelandCitizenship['residence']> = [];
  for (let i = 1; i < ranges.length; i++) {
    const departed = ranges[i - 1].to;
    const returned = ranges[i].from;
    const from = addDays(departed, 1);
    const to = addDays(returned, -1);
    const trip = away.findIndex((period) => period.from <= from && period.to >= to);
    if (
      trip === -1 ||
      excluded.some(
        (period) => period.from <= to && (!period.to || period.to >= from),
      )
    ) continue;
    // Travel explains the physical gap. Count it as legally covered only
    // when reckonable residence on both sides and legal cover throughout agree.
    const basis = covers(confirmed, departed, departed) &&
      covers(confirmed, returned, returned) &&
      supported[trip]
      ? 'reckonable'
      : 'uncertain';
    gaps.push({ from, to, basis });
  }
  return [...residence, ...gaps];
}

function periodDays(periods: IrelandResidencePeriod[], from: IsoDate, to: IsoDate) {
  return mergePeriods(periods, to).reduce(
    (sum, range) =>
      sum +
      Math.max(
        0,
        daysBetween(range.from > from ? range.from : from, range.to) + 1,
      ),
    0,
  );
}

function absenceDays(trips: IeTrip[], from: IsoDate, to: IsoDate) {
  return periodDays(tripPeriods(trips), from, to);
}

function confirmedResidenceDays(periods: IrelandResidencePeriod[], trips: IeTrip[], through: IsoDate) {
  return mergePeriods(periods, through).reduce(
    (sum, { from, to }) => sum + daysBetween(from, addDays(to, 1)) - absenceDays(trips, from, to),
    0,
  );
}

function finalYearResidence(
  day: IsoDate,
  residence: IrelandCitizenship['residence'],
  trips: IeTrip[],
  continuousYears: number,
) {
  if (!residence) return undefined;
  const from = addYears(day, -continuousYears);
  const through = addDays(day, -1);
  const confirmed = residence.filter(({ basis }) => basis === 'reckonable');
  const possible = residence.filter(({ basis }) => basis !== 'excluded');
  const away = absenceDays(trips, from, through);
  const { absenceDays: ordinary, exceptionalDays } = pilot.values;
  if (away > ordinary.value + exceptionalDays.value ||
    !covers(possible, from, through))
    return false;
  if (away > ordinary.value || !covers(confirmed, from, through))
    return undefined;
  return true;
}

function discretionaryResidence(
  a: IrelandAssessment,
  residence: IrelandCitizenship['residence'],
  trips: IeTrip[],
  waived: boolean | undefined,
) {
  const continuous = finalYearResidence(
    a.day, residence, trips, pilot.values.continuousYears.value,
  );
  a.add(
    'A04',
    waived === true ? true : continuous === false && waived === undefined ? undefined : continuous,
    a.L(
      '核对递交前一年的连续合法居住，或适用的正式部长豁免。酌情路径的居住口径须按个案确认（PD-325）。',
      'Check continuous lawful residence in the year before filing, or a formal ministerial waiver. Confirm how residence is assessed for discretionary cases (PD-325).',
    ),
    ['PD-323', 'PD-325'],
  );
}

function minorResidence(
  a: IrelandAssessment,
  residence: IrelandCitizenship['residence'],
  trips: IeTrip[],
) {
  const { priorYears, windowYears, from: effective } = p.minor.value;
  const v = pilot.values;
  const from = addYears(a.day, -v.continuousYears.value);
  const previousStart = addYears(from, -windowYears);
  const previousEnd = addDays(from, -1);
  const days = new Days(previousStart, a.day);
  const count = (
    includeUncertain: boolean,
    deductTrips: boolean,
    begin: IsoDate,
    end: IsoDate,
  ) => {
    const flags = new Array<boolean>(days.count).fill(false);
    for (const period of residence ?? []) {
      if (
        period.basis === 'reckonable' ||
        (includeUncertain && period.basis === 'uncertain')
      )
        days.mark(flags, period.from, period.to);
    }
    if (deductTrips) {
      for (const trip of trips) {
        for (
          let i = Math.max(0, days.index(trip.departed) + 1);
          i < Math.min(days.count, days.index(trip.returned));
          i++
        )
          flags[i] = false;
      }
    }
    return days.total(
      days.sums((i) => flags[i]),
      begin,
      end,
    );
  };
  const priorDays = daysBetween(addYears(from, -priorYears), from);
  const away = absenceDays(trips, from, addDays(a.day, -1));
  const lastNeeded = daysBetween(from, a.day) + 1;
  const lower = count(false, true, previousStart, previousEnd);
  const upper = count(true, false, previousStart, previousEnd);
  const permitted = count(false, false, from, a.day);
  const possible = count(true, false, from, a.day);
  a.add(
    'A04',
    !residence || a.day < effective
      ? undefined
      : all(
          permitted === lastNeeded
            ? true
            : possible === lastNeeded
              ? undefined
              : false,
          away <= v.absenceDays.value
            ? true
            : away <= v.absenceDays.value + v.exceptionalDays.value
              ? undefined
              : false,
          lower >= priorDays ? true : upper < priorDays ? false : undefined,
        ),
    a.L(
      `递交前连续居住自 ${from} 起，缺席 ${away} 天。此前 ${windowYears} 年累计已确认 ${lower} 天，需 ${priorYears} 年（本窗口按 ${priorDays} 天）。官方没有写明 ISD 未列出的许可算不算、此前几年的出境要不要扣、闰日怎样加；递交前一年缺席 ${v.absenceDays.value + 1} 至 ${v.absenceDays.value + v.exceptionalDays.value} 天的，由部长酌情认定。`,
      `The continuous period starts on ${from}, with ${away} days absent. ${lower} days are confirmed in the preceding ${windowYears} years. The ${priorYears}-year requirement is ${priorDays} days in this window. It is not stated whether permissions that ISD does not list count, whether trips in the earlier years are deducted or how 29 February is counted; an absence of ${v.absenceDays.value + 1} to ${v.absenceDays.value + v.exceptionalDays.value} days in the year before filing is for the Minister to decide.`,
    ),
    ['PD-110', 'PD-111', 'PD-112', 'PD-113', 'PD-114', 'PD-323'],
  );
}

function spouseClock(
  req: IeRequest,
  s: NonNullable<IrelandCitizenship['spouse']>,
  evidence: Parameters<typeof evaluateIrelandTimeline>[1],
  counted: Parameters<typeof evaluateIrelandTimeline>[2],
  timingWaivers: readonly IeSpouseWaiverCondition[],
) {
  const postings = mergePeriods(s.postingPeriods ?? [], req.simulationDate);
  const trips = req.trips.flatMap((trip) => {
    let from = addDays(trip.departed, 1);
    const segments: IeTrip[] = [];
    for (const posting of postings) {
      if (posting.to < from || posting.from >= trip.returned) continue;
      if (posting.from > from)
        segments.push({ departed: addDays(from, -1), returned: posting.from });
      from = addDays(posting.to, 1);
    }
    if (from < trip.returned)
      segments.push({ departed: addDays(from, -1), returned: trip.returned });
    return segments;
  });
  return evaluateIrelandTimeline({
    ...req,
    stamp4Route: 'none',
    trips,
    permissions: [
      ...req.permissions,
      ...postings.map((period) => ({
        ...period,
        kind: 'ni-residence' as const,
      })),
    ],
  }, evidence, counted, timingWaivers).pathways[1];
}

/**
 * The residence an application claims: the year before filing and, unless
 * waived, `need` days within the earlier window. Proof of residence is due
 * for each year of residency claimed (SRC-381 Proof of residency; SRC-095
 * Residency Proofs – What you need to show), read as calendar years.
 */
interface EvidenceClaim {
  /** The year before filing, or undefined when waived. */
  final?: { from: IsoDate; to: IsoDate };
  prior?: { from: IsoDate; to: IsoDate; need: number };
  /** The days the residence clock counts, when there is one. */
  counted?: IeResidenceDays;
  /**
   * Otherwise reckonable residence as the residence checks count it; only
   * these days can be proved (s16A(1)). Undefined counts every day.
   */
  reckonable?: IrelandResidencePeriod[];
  /** Residence that may be reckonable; defaults to `reckonable`. */
  possible?: IrelandResidencePeriod[];
  /** Days outside the State: trips, and Northern Ireland for s15. */
  absent?: IrelandResidencePeriod[];
}

const yearOf = (date: IsoDate) => Number(date.slice(0, 4));

function residenceEvidence(
  evidence: NonNullable<IrelandCitizenship['residenceEvidence']>,
  claim: EvidenceClaim | undefined,
  day: IsoDate,
) {
  const n = p.proof.value;
  const current = yearOf(day);
  const yearMet = (year: number, projected: boolean) => {
    // A year still to come is part of the projection.
    if (projected && year > current) return true;
    const record = evidence.years.find((item) => item.year === year);
    if (!record) return undefined;
    if (
      record.strong === 0 ||
      record.strong * n.strong + record.supporting * n.supporting < n.minimum
    )
      return false;
    // SRC-095 Guide (The 150-Point Rule) accepts strong documents alone;
    // SRC-381 (Proof of residency) asks for one Type A and one Type B (PD-322).
    return record.supporting > 0 ? true : undefined;
  };
  const start = claim?.prior?.from ?? claim?.final?.from;
  const end = claim?.final?.to ?? claim?.prior?.to;
  // Days on reckonable residence; trip days are absences.
  const days = claim?.counted?.days ?? (start && end ? new Days(start, end) : undefined);
  const absent = new Array<boolean>(days?.count ?? 0).fill(false);
  if (days && !claim?.counted)
    for (const period of claim?.absent ?? []) days.mark(absent, period.from, period.to);
  const flags = (periods: IrelandResidencePeriod[] | undefined) => {
    const held = new Array<boolean>(days?.count ?? 0).fill(!periods);
    if (!days) return [0];
    for (const period of periods ?? []) days.mark(held, period.from, period.to);
    return days.sums((i) => held[i] && !absent[i]);
  };
  const sure = claim?.counted?.sure ?? flags(claim?.reckonable);
  const maybe = claim?.counted?.maybe ?? flags(claim?.possible ?? claim?.reckonable);
  const away = claim?.counted?.away ?? days?.sums((i) => absent[i]) ?? [0];
  const within = (year: number, from: IsoDate, to: IsoDate) =>
    [from > `${year}-01-01` ? from : `${year}-01-01`, to < `${year}-12-31` ? to : `${year}-12-31`] as const;
  const presentIn = (sums: number[], year: number, from: IsoDate, to: IsoDate) =>
    days!.total(sums, ...within(year, from, to));
  const finalYears: number[] = [];
  // A year spent wholly abroad within the permitted absences: the guides do
  // not say whether it needs its own evidence (PD-322).
  const absentYears: number[] = [];
  if (claim?.final) {
    const { from, to } = claim.final;
    for (let y = yearOf(from); y <= yearOf(to); y++) {
      finalYears.push(y);
      const [first, last] = within(y, from, to);
      if (
        presentIn(away, y, from, to) === daysBetween(first, last) + 1 &&
        yearMet(y, true) === undefined
      )
        absentYears.push(y);
    }
  }
  let covered = 0;
  let possible = 0;
  let total = 0;
  const need = claim?.prior?.need ?? 0;
  const priorYears: number[] = [];
  if (claim?.prior) {
    const { from, to } = claim.prior;
    for (let y = yearOf(from); y <= yearOf(to); y++) {
      const counted = presentIn(maybe, y, from, to);
      if (!counted) continue;
      priorYears.push(y);
      total += counted;
      const met = yearMet(y, true);
      if (met === true) covered += presentIn(sure, y, from, to);
      if (met !== false) possible += counted;
    }
  }
  const listed = evidence.requiredYears.map((year) => yearMet(year, false));
  const met =
    !claim && !listed.length
      ? undefined
      : all(
          ...finalYears.map((year) => yearMet(year, true)),
          !claim?.prior
            ? true
            : covered >= need
              ? true
              : // Only failed evidence fails here; a shortfall in residence
                // itself is for the residence checks.
                possible < need && total >= need
                ? false
                : undefined,
          ...listed,
        );
  const sorted = (years: number[]) => [...new Set(years)].sort((x, y) => x - y);
  const missing = sorted([
    ...finalYears.filter(
      (year) => yearMet(year, true) === undefined && !absentYears.includes(year) &&
        !evidence.years.some((item) => item.year === year),
    ),
    ...evidence.requiredYears.filter(
      (year) => !evidence.years.some((item) => item.year === year),
    ),
  ]);
  // Filled in but strong documents only: the two ISD guides differ (PD-322).
  const strongOnly = sorted(
    [...finalYears, ...priorYears, ...evidence.requiredYears].filter((year) =>
      evidence.years.some((item) => item.year === year) &&
      yearMet(year, false) === undefined,
    ),
  );
  return { met, finalYears, covered, need, missing, strongOnly, absentYears };
}

/** Conditions the 2026 Bill adds to s15 and s15A (SRC-826 ss4–7, 11). */
function draftConditions(
  a: IrelandAssessment,
  isSpouse: boolean,
  c: IrelandCitizenship,
) {
  const { add, L } = a;
  const { sufficientResources, stage } = irelandBill2026.values;
  const { supportWindowYears: years, supportMonths: months } =
    sufficientResources.value;
  add(
    'DRAFT-IMMIGRATION-HISTORY',
    undefined,
    L(
      '法案要求有令人满意的移民记录（satisfactory immigration history），但没有写怎样才算，由部长按个案判断（PD-495）。这一条在法案颁布时生效。',
      'The Bill requires a satisfactory immigration history but does not say what that means; the Minister judges each case (PD-495). This condition starts when the Bill is enacted.',
    ),
    ['PD-495'],
  );
  // s15 only: the Bill gives s15A no resources or debt condition.
  if (!isSpouse) {
    add(
      'DRAFT-RESOURCES',
      undefined,
      L(
        `须有足够的资源，现在和以后都不会成为国家社会救助的不合理负担。部长可以考虑：收入是否达到规定的最低额；现在是否领取规定的福利或住房支持；递交前 ${years} 年内领过的，合计是否不超过 ${months} 个月。数额和清单都没有公布，部长也可以豁免（PD-493）。这一条由部长令另定生效日。`,
        `You must have sufficient resources not to be, or be likely to become, an unreasonable burden on the State’s social assistance. The Minister may look at whether your income reaches a prescribed minimum, whether you receive prescribed welfare payments or housing support now, and whether any in the ${years} years before filing came to no more than ${months} months. No amount or list is published yet, and the Minister may waive the condition (PD-493). It starts on a date set by ministerial order.`,
      ),
      ['PD-490', 'PD-493'],
    );
    const debt = c.draftStateDebt;
    add(
      'DRAFT-DEBTS',
      // Clear of debt, the condition is met whenever it starts. With a debt,
      // it matters only once the order is made, and the Minister may waive it.
      debt === false ? true : undefined,
      L(
        `不得欠任何政府部长的款项（例如欠税、须退还的社会福利多付款），也不得有未缴的法院罚款。${debt ? '你答有：这一条一旦生效就不满足，除非已还清或获部长豁免。' : ''}这一条由部长令另定生效日${debt === false ? '。' : '（PD-490）。'}`,
        `You must not owe a debt to any Minister of the Government (such as unpaid tax or a welfare overpayment to be repaid) or have an unpaid court fine. ${debt ? 'You answered yes: once this starts it is not met, unless you have paid or the Minister waives it. ' : ''}The condition starts on a date set by ministerial order${debt === false ? '.' : ' (PD-490).'}`,
      ),
      ['PD-490'],
    );
  }
  add(
    'DRAFT-LANGUAGE',
    undefined,
    L(
      '须有足够的爱尔兰语或英语能力。标准和证明方式由部长规定，尚未公布；以爱尔兰手语或其他手语为主要语言的人可以另作规定，部长也可以豁免（PD-494）。这一条由部长令另定生效日。',
      'You must have adequate proficiency in Irish or English. The standard and how to show it will be prescribed by the Minister and are not published yet; people whose primary language is Irish Sign Language or another sign language may have their own rules, and the Minister may waive the condition (PD-494). It starts on a date set by ministerial order.',
    ),
    ['PD-490', 'PD-494'],
  );
  add(
    'DRAFT-CIVICS',
    undefined,
    L(
      '须了解国家、国家机构、民主价值和公民的权利义务，达到规定的标准。标准和证明方式尚未公布，部长可以豁免（PD-494）。这一条由部长令另定生效日。',
      'You must show knowledge and understanding of the State, its institutions, its democratic values and citizens’ rights and duties to a prescribed standard. The standard and how to show it are not published yet, and the Minister may waive the condition (PD-494). It starts on a date set by ministerial order.',
    ),
    ['PD-490', 'PD-494'],
  );
  add(
    'DRAFT-COMMENCEMENT',
    undefined,
    L(
      `法案还没有成为法律，颁布日未定。颁布时就生效的有：居住${isSpouse ? '与婚姻' : ''}年限、缺席天数、移民记录和不计入的期间；${isSpouse ? '语言和公民知识' : '资源、欠款与罚款、语言和公民知识'}由部长令另定日期。法案没有写已递交的申请怎么办；部长 ${stage.value.secondStageOn} 在众议院口头说，已递交的按旧制审理，但这不是条文（PD-490）。本栏假设递交时法案已按现文本颁布，等部长令的几项按待确认显示。`,
      `The Bill is not law and has no enactment date. On enactment the ${isSpouse ? 'residence and marriage periods' : 'residence periods'}, absences, immigration history and excluded residence start; ${isSpouse ? 'language and civics' : 'resources, debts and fines, language and civics'} start on dates set by ministerial order. The Bill does not say what happens to applications already made. The Minister told the Dáil on ${stage.value.secondStageOn} that they will be considered under the old system, but that is not in the text (PD-490). This column assumes the Bill has been enacted as it stands by the filing date, and shows the conditions awaiting an order as to be confirmed.`,
    ),
    ['PD-490'],
    false,
  );
}

export function naturalisation(
  a: IrelandAssessment,
  route: IrelandNaturalisationPath,
  req: IeRequest,
  c: IrelandCitizenship,
  dob: IsoDate | undefined,
  birthplace: Place | undefined,
  location: Place | undefined,
  registration: IrelandRegistration | undefined,
  legacy: { result: IeResult; counted: Partial<Record<'general' | 'spouse', IeResidenceDays>> } | undefined,
) {
  const { add, L, day } = a;
  const isSpouse = route === 'IE-SPOUSE';
  const isMinor = route === 'IE-MINOR-BORN-IN-STATE';
  const parent = route === 'IE-MINOR-NATURALISED-PARENT';
  const associated = route === 'IE-IRISH-ASSOCIATIONS';
  const protection = route === 'IE-PROTECTION';
  const publicService = route === 'IE-PUBLIC-SERVICE';
  const periods = req.naturalisationClock ?? IE_CURRENT_CLOCK;
  const draftBill = periods.draftBill === true;
  const exemptRegistration = registration?.basis === 'exempt';
  const unregistered = c.unregisteredResidenceEvidence;
  const residence = residenceWithTrips(
    exemptRegistration && c.residence === undefined && unregistered !== undefined
      ? { ...c, residence: unregistered.map((period) => ({ ...period, basis: 'reckonable' })) }
      : c,
    req,
    route === 'IE-NATURALISATION' || isSpouse,
  );
  const adultAge = ageAtLeast(dob, day, p.age.value.adult);
  const appropriateAge =
    isMinor || parent
      ? adultAge === undefined
        ? undefined
        : !adultAge
      : associated || publicService
        ? adultAge === false
          ? c.minor?.authorisedRepresentative
          : adultAge
        : adultAge === false && c.recognisedEarlyMarriage
          ? undefined
          : adultAge;
  const applies =
    c.entitlement === 'already-citizen' ||
    c.entitlement === 'birth-descent-or-fbr'
      ? false
      : c.entitlement === 'none'
        ? true
        : undefined;
  add(
    'A01',
    all(appropriateAge, applies),
    L(
      '核对递交日年龄与是否已是爱尔兰公民或可循出生、血统或 FBR。获承认的特殊未满龄婚姻须个案核实（PD-320）。',
      'Check age on filing and whether citizenship or a birth, descent or FBR route already applies. A recognised marriage below full age needs individual confirmation (PD-320).',
    ),
    ['PD-320'],
  );
  const minorAge = ageAtLeast(dob, day, p.age.value.minorCharacter);
  const minorNeedsCharacter =
    minorAge === true
      ? true
      : minorAge === false
        ? c.minor?.listedSeriousOffence
        : undefined;
  const needsCharacter = isMinor ? minorNeedsCharacter : true;
  if (needsCharacter !== false) {
    const facts = c.character;
    const waived = isMinor && c.minor?.characterWaived === true;
    const known =
      waived || (facts?.officialFinding === true && facts.disclosed === true)
        ? true
        : facts?.officialFinding === false || facts?.disclosed === false
          ? false
          : facts?.record === 'none' && facts.disclosed === true
            ? true
            : undefined;
    add(
      'A02',
      needsCharacter === undefined && known !== true ? undefined : known,
      L(
        '按自报核对如实披露与已有正式品格认定。有定罪、调查或在审事项时由 ISD 个案判断。',
        'Check truthful disclosure and any official character finding. ISD assesses convictions, investigations and pending cases individually.',
      ),
    );
  }
  if (
    c.vettingRequired !== false &&
    (day >= p.proof.value.vettingFrom || c.vettingRequired === true) &&
    needsCharacter !== false
  ) {
    add(
      'A03',
      c.vetting === 'completed'
        ? true
        : c.vetting === 'outstanding'
          ? false
          : undefined,
      L(
        '核对 Garda e-vetting 的授权、递交和审查状态。未决安全或未成年人流程须确认。',
        'Check Garda e-vetting authorisation, submission and review. Outstanding security checks or a minor’s procedure may need confirmation.',
      ),
      isMinor ? ['PD-324'] : undefined,
      false,
    );
  }

  const spouse = c.spouse;
  const posted =
    isSpouse &&
    spouse?.postingPeriods?.some(
      (period) => period.from <= day && (!period.to || day <= period.to),
    );
  const waiver =
    isSpouse && spouse?.waiver === 'granted'
      ? (spouse.waivedConditions ?? [])
      : [];
  let claim: EvidenceClaim | undefined;
  if (route === 'IE-NATURALISATION' || isSpouse) {
    const timingWaivers = draftBill ? waiver : [];
    const spouseWithoutDate = isSpouse && !req.marriedOn;
    const clockRequest = spouseWithoutDate ? { ...req, marriedOn: day } : req;
    const evidence = exemptRegistration && (residence !== undefined || !req.permissions.length)
      ? {
          possible: residence?.filter(({ basis }) => basis !== 'excluded'),
          confirmed: (residence ?? []).filter(({ basis }) => basis === 'reckonable')
            .flatMap(({ from, to }) => (unregistered ?? []).map((period) => ({
              from: period.from > from ? period.from : from,
              to: to && to < period.to ? to : period.to,
            }))),
          projectOngoing: residence?.some(({ basis, from, to }) =>
            basis === 'reckonable' && from <= day && to === undefined,
          ) && covers(unregistered ?? [], day, day),
        }
      : undefined;
    // The days the clock counts, reused for the residence evidence.
    const counted: NonNullable<Parameters<typeof evaluateIrelandTimeline>[2]> = {};
    let original;
    if (isSpouse && spouse?.postingPeriods?.length)
      original = spouseClock(clockRequest, spouse, evidence, counted, timingWaivers);
    else if (evidence || spouseWithoutDate || timingWaivers.length)
      original = evaluateIrelandTimeline(clockRequest, evidence, counted, timingWaivers).pathways[isSpouse ? 1 : 0];
    else {
      original = legacy!.result.pathways[isSpouse ? 1 : 0];
      Object.assign(counted, legacy!.counted);
    }
    const clock = { ...original, checks: [...original.checks] };
    const waivedIndexes = ['marriage', 'continuous', 'continuous', 'prior'].map(
      (condition) => isSpouse && waiver.some((item) => item === condition),
    );
    if (
      isSpouse &&
      original.checks.length &&
      (spouseWithoutDate ||
        waivedIndexes.includes(true) ||
        spouse?.waiver === 'pending' ||
        spouse?.postingUnconfirmed === true)
    ) {
      clock.checks = original.checks.map((check, i) =>
        waivedIndexes[i]
          ? {
              ...check,
              met: true,
              text: L(
                '主管机关已豁免此条件。',
                'The competent authority has waived this condition.',
              ),
            }
          : spouseWithoutDate && i === 0
            ? {
                ...check,
                met: undefined,
                text: L(
                  '缺少婚姻或民事伴侣登记日期。',
                  'Enter the marriage or civil partnership date.',
                ),
              }
            : check.met === true
              ? check
              : spouse?.waiver === 'pending' || spouse?.postingUnconfirmed
                ? { ...check, met: undefined }
                : check,
      );
      if (
        !draftBill ||
        (spouseWithoutDate && !waiver.includes('marriage')) ||
        spouse?.waiver === 'pending' ||
        spouse?.postingUnconfirmed
      ) {
        clock.status = clock.checks.some((check) => check.met === false)
          ? 'NOT_MET'
          : clock.checks.some((check) => check.met === undefined)
            ? 'UNKNOWN'
            : 'MET';
        if (draftBill) clock.earliestDate = clock.status === 'MET' ? day : undefined;
      }
      clock.summary = L(
        '配偶入籍计时已按录入的外派或豁免资料核对。',
        'Spouse residence timing reflects the posting or waiver information entered.',
      );
    }
    if (draftBill && waiver.length) {
      const note = L(
        '本栏的时间预测假设已获批的豁免也适用于法案改后的年限。法案没有改 s15A(2) 的豁免条文，也没有写已获批的豁免是否继续有效（PD-498）。',
        'This timing projection assumes a waiver already granted also covers the periods the Bill changes. The Bill leaves the waiver power in s15A(2) as it is and does not say whether a waiver already granted carries over (PD-498).',
      );
      clock.summary = `${clock.summary} ${note}`;
      clock.pendingDetails = [...(clock.pendingDetails ?? []), 'PD-498'];
    }
    // Evidence covers the residence up to the projected filing date
    // (SRC-091 s15(1)(c), s15A(1)(e)–(f)).
    const filing =
      clock.status === 'FUTURE' && clock.earliestDate ? clock.earliestDate : day;
    const kind = isSpouse ? 'spouse' : 'general';
    const from = addYears(filing, -periods.continuousYears.value);
    const priorFrom = addYears(from, -periods.priorWindowYears.value[kind]);
    // As for the prior residence period, each 29 February adds a day.
    let need = periods.priorResidenceDays.value[kind];
    for (let y = yearOf(priorFrom); y <= yearOf(from); y++) {
      const leap = addDays(`${y}-02-28`, 1);
      if (leap.endsWith('-29') && leap >= priorFrom && leap < from) need++;
    }
    claim = {
      final: waiver.includes('continuous') ? undefined : { from, to: addDays(filing, -1) },
      prior: waiver.includes('prior')
        ? undefined
        : { from: priorFrom, to: addDays(from, -1), need },
      // The same reading as the clock on this filing date (PD-462).
      counted: counted[kind]?.young &&
        filing >= counted[kind].young.from &&
        filing < counted[kind].young.until
        ? { ...counted[kind], maybe: counted[kind].young.maybe }
        : counted[kind],
    };
    const ids = ['NAT-CONTINUOUS', 'NAT-ABSENCES', 'NAT-PRIOR'];
    const clockDetails = [
      ...(!draftBill && req.permissions.some(({ kind }) => kind === 'temporary-protection')
        ? ['PD-460']
        : []),
      ...(covidExtensions(req.permissions, day).length ? ['PD-461'] : []),
      ...(!isSpouse && req.dependentYoungAdultBorn ? ['PD-462'] : []),
    ];
    const pending = [
      ['PD-114', 'PD-321', ...(evidence ? ['PD-323'] : []), ...clockDetails],
      ['PD-111'],
      [
        'PD-112',
        'PD-113',
        'PD-114',
        ...(draftBill ? ['PD-492'] : []),
        ...(evidence ? ['PD-323'] : []),
        ...clockDetails,
      ],
    ];
    a.time(
      clock,
      isSpouse ? ['SPOUSE-MARRIAGE', ...ids] : ids,
      isSpouse
        ? [[], ...pending.map((items) => ['PD-115', ...items])]
        : pending,
    );
    const eligibleLocation =
      location === undefined
        ? undefined
        : location === 'state' || (isSpouse && location === 'northern-ireland');
    const exempt =
      registration?.basis === 'exempt' ||
      (isSpouse && location === 'northern-ireland');
    const identity = exempt
      ? true
      : registration?.renewalPending && registration.validPermission !== true
        ? undefined
        : registration?.validPermission;
    add(
      'A04',
      waiver.includes('continuous') || posted
        ? true
        : isSpouse &&
            (spouse?.waiver === 'pending' || spouse?.postingUnconfirmed) &&
            all(eligibleLocation, identity) !== true
          ? undefined
          : all(eligibleLocation, identity),
      L(
        '核对实际居住地及递交时的合法身份；续期待决时需确认正式延续（PD-321）。',
        'Check actual residence and lawful status on filing. A pending renewal may need evidence of extension (PD-321).',
      ),
      ['PD-321'],
    );
    const intent = c.intendToReside;
    add(
      'A05',
      posted || waiver.includes('intent')
        ? true
        : intent === undefined ||
            (isSpouse &&
              (spouse?.postingUnconfirmed || spouse?.waiver === 'pending'))
          ? undefined
          : intent === 'state' || (isSpouse && intent === 'northern-ireland'),
      L(
        isSpouse
          ? '计划继续居住于爱尔兰岛；合格外派或批准豁免可改变适用性。'
          : '计划善意继续居住于爱尔兰共和国。',
        isSpouse
          ? 'Intend to remain on the island of Ireland. A qualifying posting or granted waiver can change applicability.'
          : 'Intend in good faith to continue residing in the State.',
      ),
    );
    if (draftBill) draftConditions(a, isSpouse, c);
  }
  if (isMinor) minorResidence(a, residence, req.trips);

  const declarationRequired = !isMinor || minorAge === true;
  if (declarationRequired) {
    add(
      'A06',
      (isMinor && c.minor?.declarationWaived) || c.declarationCompleted
        ? true
        : c.willingToDeclare,
      c.approvedAlternativeDeclaration
        ? L(
            '部长已准许以其他方式作声明。仍需核对意愿，并按获准方式完成。',
            'The Minister approved an alternative way to make the declaration. Check willingness and complete it by that method.',
          )
        : L(
            '核对是否愿作效忠声明、守法并尊重民主价值。获批后按指定方式完成。',
            'Check willingness to declare fidelity, observe the law and respect democratic values. Complete the declaration as directed after approval.',
          ),
      isMinor ? ['PD-324'] : undefined,
    );
  }
  const points = identityScore(c, day);
  const protectedKind = c.protection?.kind;
  const refugee =
    protectedKind === 'convention-refugee' ||
    protectedKind === 'programme-refugee';
  const refugeeIdentity = c.protection?.identityEvidence;
  const refugeeEvidenceMet =
    refugee && refugeeIdentity
      ? all(
          c.protection?.validRecognition,
          refugeeIdentity.nationalPassportUnavailable,
          refugeeIdentity.certifiedIrishTravelDocument,
          refugeeIdentity.refugeeStatusLetter,
          refugeeIdentity.witnessedPassportAffidavit,
        )
      : undefined;
  const identityMet =
    points !== undefined && points >= p.identity.value.minimum
      ? true
      : refugee && refugeeIdentity
        ? refugeeEvidenceMet
        : points === undefined || c.alternativeIdentityEvidence
          ? undefined
          : false;
  const form8 =
    route === 'IE-NATURALISATION' ||
    isSpouse ||
    protection ||
    publicService ||
    (associated && adultAge === true);
  const referees =
    form8 && day >= p.identity.value.formFrom
      ? c.refereeCount === undefined
        ? undefined
        : c.refereeCount >= p.identity.value.referees
      : true;
  add(
    'A07',
    all(
      identityMet,
      referees,
      c.birthCertificateOrAcceptedAlternative,
      c.prescribedFormAndWitness,
    ),
    refugee &&
      refugeeIdentity &&
      (points === undefined || points < p.identity.value.minimum)
      ? L(
          '难民无法取得本国护照时，核对经认证的爱尔兰旅行证件、难民认定信和见证后的护照宣誓书。出生证明、表格、见证及适用推荐人仍需核对。',
          'For a refugee unable to obtain a national passport, check the certified Irish-issued travel document, refugee status letter and witnessed passport affidavit. Also check birth evidence, prescribed form, witnesses and applicable referees.',
        )
      : L(
          `身份分 ${points ?? '待确认'}，门槛 ${p.identity.value.minimum}；同时核对出生证明、表格、见证及适用推荐人（PD-322）。`,
          `Identity score ${points ?? 'unconfirmed'}, minimum ${p.identity.value.minimum}. Also check birth evidence, prescribed form, witnesses and applicable referees (PD-322).`,
        ),
    ['PD-322'],
  );
  if (isMinor) {
    // s15B(1)(c): the year before filing and 2 years in the 8 before it.
    const { priorYears, windowYears } = p.minor.value;
    const from = addYears(day, -pilot.values.continuousYears.value);
    claim = {
      final: { from, to: addDays(day, -1) },
      prior: {
        from: addYears(from, -windowYears),
        to: addDays(from, -1),
        need: daysBetween(addYears(from, -priorYears), from),
      },
      reckonable: residence?.filter(({ basis }) => basis === 'reckonable'),
      possible: residence?.filter(({ basis }) => basis !== 'excluded'),
      absent: tripPeriods(req.trips),
    };
  } else if (protection) {
    // Refugees: the year before filing and the years before it since
    // recognition (SRC-095 Reckonable Residence for Refugees).
    const n = p.refugee.value;
    const data = c.protection;
    const years = day < n.changedOn ? n.previousYears : n.currentYears;
    const from = addYears(day, -n.continuousYears);
    const priorFrom = addYears(from, -(years - n.continuousYears));
    const grant = data?.grantOn;
    const waived = (condition: 'continuous' | 'prior') =>
      data?.waiverGranted === true &&
      (data.waivedResidenceConditions?.includes(condition) ?? true);
    const afterGrant = (periods: IrelandResidencePeriod[] | undefined) =>
      periods
        ?.filter(({ to }) => !grant || !to || to >= grant)
        .map((period) => ({ ...period, from: grant && period.from < grant ? grant : period.from }));
    // A20 counts all reckonable residence after recognition before the final
    // year, not only the years just before it.
    claim = {
      final: waived('continuous') ? undefined : { from, to: addDays(day, -1) },
      prior: waived('prior')
        ? undefined
        : {
            from: grant && grant < priorFrom ? grant : priorFrom,
            to: addDays(from, -1),
            need: daysBetween(priorFrom, from),
          },
      reckonable: afterGrant(residence?.filter(({ basis }) => basis === 'reckonable')),
      possible: afterGrant(residence?.filter(({ basis }) => basis !== 'excluded')),
      absent: tripPeriods(req.trips),
    };
  } else if (parent || associated || publicService) {
    // Discretionary routes check the year before filing (PD-325).
    const waived = parent
      ? c.minor?.parentRouteWaiverGranted
      : associated
        ? c.association?.waiverGranted
        : c.publicService?.waiverGranted;
    claim = waived === true
      ? {}
      : {
          final: { from: addYears(day, -pilot.values.continuousYears.value), to: addDays(day, -1) },
          absent: tripPeriods(req.trips),
        };
  }
  const evidence = c.residenceEvidence;
  const proof = evidence && residenceEvidence(evidence, claim, day);
  const finalYears = proof?.finalYears.join(', ') || '—';
  const list = (years: number[] | undefined) =>
    years?.length ? years.join(', ') : undefined;
  const missing = list(proof?.missing);
  const strongOnly = list(proof?.strongOnly);
  const absent = list(proof?.absentYears);
  // The continuous period before filing: one year now, two under the Bill.
  const finalSpan = periods.continuousYears.value;
  const finalZh = finalSpan === 1 ? '一年' : ` ${finalSpan} 年`;
  add(
    'A08',
    proof?.met === false && evidence?.affidavit ? undefined : proof?.met,
    L(
      `每个申报年份至少一件强证明并达 ${p.proof.value.minimum} 分。递交前${finalZh}涉及 ${finalYears} 年` +
        (claim?.prior
          ? `；此前期间有合格证明的可计居住 ${proof?.covered ?? 0} 天，需 ${proof?.need ?? claim.prior.need} 天`
          : '') +
        (missing ? `；缺 ${missing} 年的资料` : '') +
        (strongOnly ? `；${strongOnly} 年只有强证明、没有辅助证明，两份 ISD 指引口径不同，待确认` : '') +
        (absent ? `；${absent} 年在递交前${finalZh}内全部处于出境期，是否需单列证明待确认` : '') +
        '。宣誓书、北爱或替代材料待 ISD 确认（PD-322）。',
      `Each year of residence claimed needs strong evidence and at least ${p.proof.value.minimum} points. ${finalSpan === 1 ? 'The year before filing spans' : `The ${finalSpan} years before filing span`} ${finalYears}` +
        (claim?.prior
          ? `; evidenced reckonable residence covers ${proof?.covered ?? 0} of the ${proof?.need ?? claim.prior.need} days needed before it`
          : '') +
        (missing ? `; evidence for ${missing} is missing` : '') +
        (strongOnly ? `; ${strongOnly} has strong documents only and no supporting document, on which two ISD guides differ` : '') +
        (absent ? `; within the ${finalSpan === 1 ? 'year' : `${finalSpan} years`} before filing, ${absent} falls wholly within a trip abroad, and whether it needs its own evidence is unconfirmed` : '') +
        '. ISD assesses affidavits and alternative or Northern Ireland evidence (PD-322).',
    ),
    ['PD-322'],
  );
  const fees = p.fee.value;
  add(
    'A09',
    day < fees.from ? undefined : c.applicationFeePrepared,
    day < fees.from
      ? L(
          '所选日期的递交费用待确认（PD-339）。',
          'The application fee on the selected historical date requires confirmation (PD-339).',
        )
      : L(`递交费 €${fees.apply}。`, `Application fee €${fees.apply}.`),
    ['PD-339'],
    false,
  );
  const recognisedFeeExemption =
    c.protection?.certificationFeeExemptionConfirmed === true ||
    (protection && c.protection?.validRecognition === true && refugee);
  const certificationFee =
    day < fees.from
      ? undefined
      : recognisedFeeExemption
        ? fees.exempt
        : protection && protectedKind !== 'none' && protectedKind !== 'pending'
          ? undefined
          : c.survivorFeeConditions === true || adultAge === false
            ? fees.minorOrSurvivor
            : adultAge === true &&
                (!isSpouse || c.survivorFeeConditions === false)
              ? fees.adult
              : undefined;
  add(
    'A10',
    certificationFee === undefined
      ? undefined
      : certificationFee === fees.exempt
        ? true
        : c.approved
          ? c.certificateFeePaid
          : undefined,
    certificationFee === undefined
      ? L(
          '发证费依据保护身份、年龄或遗属资格待确认（PD-323、PD-339）。',
          'Confirm the certification fee using protection status, age or survivor eligibility (PD-323, PD-339).',
        )
      : L(
          `发证费 €${certificationFee}，签发证书时取得国籍${c.certificateIssuedOn ? `（${c.certificateIssuedOn}）` : ''}。`,
          `Certification fee €${certificationFee}. Citizenship takes effect on issue${c.certificateIssuedOn ? ` (${c.certificateIssuedOn})` : ''}.`,
        ),
    ['PD-323', 'PD-339'],
    false,
  );
  // The Bill adds language, civics and resources conditions of its own.
  if (!draftBill) add(
    'A11',
    true,
    L(
      '入籍没有独立的语言、公民知识考试、固定收入、体检、私保或住房面积门槛；居住与关系证明另核。',
      'Naturalisation has no standalone language, civics test, fixed income, medical exam, private insurance or housing size requirement. Residence and relationship evidence are checked separately.',
    ),
    undefined,
    false,
  );
  const additional = c.additionalEvidence;
  const deadline =
    additional &&
    (additional.deadline ??
      addDays(additional.requestedOn, p.proof.value.replyDays));
  add(
    'A12',
    all(
      c.addressUpdated,
      !deadline
        ? true
        : additional.suppliedOn
          ? additional.suppliedOn <= deadline
          : day > deadline
            ? false
            : undefined,
    ),
    L(
      `核对补件${deadline ? `截止日 ${deadline}` : '和截止日'}。换地址的，在 ISD 的 Customer Service Portal 提交更改个人资料的申请，附一份新地址的居住证明。最终入籍由部长决定。`,
      `Check additional evidence${deadline ? ` due ${deadline}` : ' and its deadline'}. To change your address, submit a change of personal details query on ISD’s Customer Service Portal with one proof of residence at the new address. The Minister makes the final naturalisation decision.`,
    ),
    undefined,
    false,
  );

  if (isSpouse) {
    const relationship = spouse?.relationship;
    const qualifies =
      relationship === undefined
        ? undefined
        : relationship === 'spouse' || relationship === 'civil-partner';
    const joint =
      spouse?.jointAddressEvidenceMonths === undefined ||
      spouse.jointAddressDocuments === undefined
        ? undefined
        : spouse.jointAddressEvidenceMonths >= p.proof.value.jointMonths &&
          spouse.jointAddressDocuments >= p.proof.value.jointDocuments;
    add(
      'A13',
      all(
        qualifies,
        spouse?.irishCitizen,
        spouse?.recognised,
        spouse?.livingTogether,
        spouse?.affidavit,
        joint,
      ),
      L(
        `需有效婚姻或民事伴侣、同住与配偶声明，核对最近 ${p.proof.value.jointMonths} 个月及 ${p.proof.value.jointDocuments} 份不同同址证明。`,
        `A recognised marriage or civil partnership, cohabitation and spouse declaration are required. Check ${p.proof.value.jointDocuments} different joint address documents for the last ${p.proof.value.jointMonths} months.`,
      ),
    );
    if (
      spouse?.postingPeriods?.length ||
      spouse?.postingUnconfirmed ||
      (spouse?.waiver && spouse.waiver !== 'none')
    ) {
      add(
        'A14',
        spouse?.postingUnconfirmed || spouse?.waiver === 'pending'
          ? undefined
          : spouse?.waiver !== 'denied',
        L(
          '合格公共服务外派可计入 s15A；严重伤害豁免只适用于法条列明的条件，须有部长决定。',
          'Qualifying public service abroad counts under s15A. The serious-harm waiver covers only specified conditions and requires a ministerial decision.',
        ),
        undefined,
        false,
      );
    }
  }
  if (isMinor) {
    add(
      'A15',
      all(
        day >= p.minor.value.from,
        birthplace === undefined ? undefined : birthplace === 'state',
        adultAge === undefined ? undefined : !adultAge,
        c.minor?.authorisedRepresentative,
        applies,
      ),
      L(
        '出生于共和国、递交时未成年，且由获授权者代办；先核出生或血统国籍。',
        'Born in the State, below full age on filing and represented by an authorised applicant. Check citizenship by birth or descent first.',
      ),
    );
    const backgroundAge = ageAtLeast(dob, day, p.age.value.minorForm);
    add(
      'A16',
      all(
        minorNeedsCharacter === false || c.minor?.characterWaived
          ? true
          : minorNeedsCharacter,
        backgroundAge === false ? true : c.minor?.backgroundFormPrepared,
        minorAge === false || c.minor?.declarationWaived
          ? true
          : c.willingToDeclare,
      ),
      L(
        `品格及声明按 s15B 的 ${p.age.value.minorCharacter} 岁界线分流；背景表从 ${p.age.value.minorForm} 岁适用。较小儿童若有法列严重事项仍需核查（PD-324）。`,
        `Apply the s15B age ${p.age.value.minorCharacter} boundary for character and declaration. The background form applies from age ${p.age.value.minorForm}. Specified serious offences can still trigger review for younger children (PD-324).`,
      ),
      ['PD-324'],
    );
  }
  if (parent) {
    const m = c.minor;
    add(
      'A17',
      all(
        m?.naturalisedParentCertificateOn
          ? m.naturalisedParentCertificateOn <= day
          : undefined,
        m?.authorisedRepresentative,
        m?.relationshipAndConsentEvidence,
        m?.childResidenceAndSchoolEvidence,
      ),
      L(
        '核对父母入籍证书签发日、Form 9、亲子授权及子女居住材料。',
        'Check the parent’s naturalisation certificate date, Form 9, parental authority and the child’s residence evidence.',
      ),
    );
    discretionaryResidence(a, residence, req.trips, m?.parentRouteWaiverGranted);
  }
  if (associated) {
    const data = c.association;
    discretionaryResidence(a, residence, req.trips, data?.waiverGranted);
    add(
      'A18',
      all(data?.qualifyingRelationship, data?.relativeEligibleAtRelevantDate),
      L(
        '核对血缘、姻亲、收养或民事伴侣关联，以及关联人在相关日期的爱尔兰国籍或资格。',
        'Check the relationship by blood, affinity, adoption or civil partnership and the relative’s Irish citizenship or entitlement at the relevant date.',
      ),
    );
    const e = data?.evidence;
    const n = p.association.value;
    const scores = e && [
      Math.min(n.residenceMax, e.residenceYears * n.residencePoints) +
        (e.taxResident ? n.taxPoints : 0) +
        (!e.currentlyResident
          ? Math.min(n.visitMax, e.visits * n.visitPoints)
          : 0),
      e.residentFamily ? n.residentFamily : 0,
      (e.significantContribution ? n.contribution : 0) +
        (e.nfqLevel !== undefined &&
        e.nfqLevel >= n.minNfq &&
        e.nfqLevel <= n.maxNfq
          ? n.qualification
          : 0) +
        (Number(e.juniorCertificate) + Number(e.leavingCertificate)) *
          n.qualification,
      (e.irishInsurance ? n.insurance : 0) +
        Math.min(
          n.prsiMax,
          Math.floor(e.prsiContributions / n.prsiBatch) * n.prsiPoints,
        ) +
        (e.irishPension ? n.pension : 0) +
        (e.fullIrishLicence ? n.licence : 0) +
        (e.activeIrishBank ? n.bank : 0),
    ];
    const strong = scores?.filter(
      (score, i) => score >= n.maxByCategory[i] * n.minimumShare,
    ).length;
    add(
      'A19',
      data?.waiverGranted,
      L(
        `关联证据有 ${strong ?? '待确认'} 类达到各自半数。指引指标为至少 ${n.requiredCategories} 类；豁免由部长判断（PD-325）。`,
        `${strong ?? 'An unknown number of'} evidence categories reach half of their available points. Guidance uses at least ${n.requiredCategories} such categories. The Minister decides the waiver (PD-325).`,
      ),
      ['PD-325'],
    );
  }
  if (protection) {
    const n = p.refugee.value;
    const data = c.protection;
    const years = day < n.changedOn ? n.previousYears : n.currentYears;
    const grant = data?.grantOn;
    const finalYearStarts = addYears(day, -n.continuousYears);
    const priorYears = years - n.continuousYears;
    const earliestPriorStart = addYears(finalYearStarts, -priorYears);
    const afterRecognition = grant ? residence?.map((period) => ({
      ...period,
      from: period.from < grant ? grant : period.from,
    })) : undefined;
    const continuous = all(
      location === undefined ? undefined : location === 'state',
      grant && grant > finalYearStarts
        ? false
        : finalYearResidence(day, afterRecognition, req.trips, n.continuousYears),
    );
    let prior: boolean | undefined;
    if (grant && grant > earliestPriorStart) {
      prior = false;
    } else if (afterRecognition) {
      const through = addDays(finalYearStarts, -1);
      const needed = daysBetween(earliestPriorStart, finalYearStarts);
      const confirmed = afterRecognition.filter(({ basis }) => basis === 'reckonable');
      const possible = afterRecognition.filter(({ basis }) => basis !== 'excluded');
      prior = confirmedResidenceDays(confirmed, req.trips, through) >= needed
        ? true
        : confirmedResidenceDays(possible, req.trips, through) < needed
          ? false
          : undefined;
    }
    const waived = (condition: 'continuous' | 'prior') =>
      data?.waiverGranted === true && (data.waivedResidenceConditions?.includes(condition) ?? true);
    const residenceCondition = (condition: 'continuous' | 'prior', meets: boolean | undefined) =>
      waived(condition) || meets === true ? true : data?.waiverPending ? undefined : meets;
    const residenceMet = all(
      residenceCondition('continuous', continuous),
      residenceCondition('prior', prior),
    );
    const met =
      refugee
        ? all(data?.validRecognition, grant ? grant <= day : undefined, residenceMet)
        : protectedKind === 'none' || protectedKind === 'pending'
          ? false
          : protectedKind === 'stateless' && waived('continuous') && waived('prior')
            ? data?.validRecognition
            : undefined;
    add(
      'A20',
      met,
      L(
        `难民通常须有递交前连续 ${n.continuousYears} 年居住，并在此前累计 ${priorYears} 年。认定日之后的可计居住才计入；按正式决定核对各项豁免（PD-323）。`,
        `Refugees ordinarily need ${n.continuousYears} continuous year of residence before filing and ${priorYears} years in total before that. Count reckonable residence from recognition and check any formal waiver by condition (PD-323).`,
      ),
      ['PD-323'],
    );
  }
  if (publicService) {
    const data = c.publicService;
    discretionaryResidence(a, residence, req.trips, data?.waiverGranted);
    add(
      'A21',
      all(
        data?.qualifyingIrishPublicAppointment,
        data?.residesAbroadDuringService,
        data?.appointmentEvidence,
        data?.waiverGranted,
      ),
      L(
        '核对本人爱尔兰公共服务任命和境外居住；部长是否豁免须看决定（PD-325）。',
        'Check the applicant’s Irish public appointment and residence abroad. The Minister decides any waiver (PD-325).',
      ),
      ['PD-325'],
    );
  }
  return applies;
}
