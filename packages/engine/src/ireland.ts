import {
  ireland2026_11 as ie,
  irelandFull2026_11 as ieFull,
  irelandGeneralScheme2026,
} from '@uk-immigration/policy-data';
import type { Parameter } from '@uk-immigration/policy-data';
import { addDays, addMonths, addYears, daysBetween } from './dates';
import { Days, HORIZON_YEARS, afterYears } from './pilot';
import type { PilotPathway, PilotResult, PilotStatus } from './pilot';
import { textFor } from './rule';
import type { IsoDate, Locale } from './types';

// Ireland pilot (phase 19, task 68): naturalisation (Irish Nationality and
// Citizenship Act 1956 s15, s15C, s16A), naturalisation as the spouse or
// civil partner of an Irish citizen (s15A), and ISD policy on Stamp 4
// upgrades and Stamp 5. Character, intention to reside, the ceremony and the
// 2026 draft bill's longer periods are out of scope.

/**
 * stamp1-csep: Stamp 1 or 1H on a Critical Skills Employment Permit, a
 * researcher's Hosting Agreement or a Multi-Site GEP as a hospital doctor
 * (the 21-month group); stamp1-gep: Stamp 1 on a General Employment Permit
 * (the 57-month group with ICT); stamp1: other Stamp 1, such as a business
 * or a working holiday; stamp1g-graduate: Third Level Graduate Programme;
 * stamp1g-spouse: spouse or partner of an employment permit holder (CSEP,
 * GEP, Multi-Site GEP doctor) or researcher; stamp1g-ict: spouse or partner
 * of an ICT permit holder; stamp3-family: Stamp 3 granted under family
 * reunification as such a spouse or partner, before moving to 1G; stamp4d: Stamp 4D or
 * 4S; student: Stamp 2 or 2A; protection-applicant: waiting for an
 * international protection decision; ni-residence: lawful residence in
 * Northern Ireland (s15A only); temporary-protection: a permission under
 * the Temporary Protection Directive (IPA 2026 s237(8)); stamp4-tpts: Stamp 4
 * under the Temporary Protection Transition Scheme, from the grant letter
 * (SRC-566); parent-covered: a dependent child's residence covered by a
 * parent's permission (SRC-569 Form 8 p5); other: the rest.
 */
export const IE_PERMISSION_KINDS = [
  'stamp1',
  'stamp1-csep',
  'stamp1-gep',
  'stamp1-ict',
  'stamp1g-graduate',
  'stamp1g-spouse',
  'stamp1g-ict',
  'stamp1a',
  'stamp0',
  'stamp3',
  'stamp3-family',
  'stamp4',
  'stamp4d',
  'stamp4-eufam',
  'stamp4-tpts',
  'stamp5',
  'student',
  'protection-applicant',
  'ni-residence',
  'temporary-protection',
  'parent-covered',
  'other',
] as const;
export type IePermissionKind = (typeof IE_PERMISSION_KINDS)[number];

/**
 * csep: 21 months (CSEP, researcher, Multi-Site GEP doctor); gep: 57 months
 * (GEP, ICT); spouse-1g: 5 years on Stamp 1G; wcatt: Stamp 5.
 */
export const IE_STAMP4_ROUTES = [
  'none',
  'csep',
  'gep',
  'spouse-1g',
  'wcatt',
] as const;
export type IeStamp4Route = (typeof IE_STAMP4_ROUTES)[number];

export interface IePermission {
  kind: IePermissionKind;
  from: IsoDate;
  /** Last day of validity; absent = renewed on time. */
  to?: IsoDate;
  /** stamp4-tpts: the date the permission was registered (IRP). */
  registeredOn?: IsoDate;
}

/** Left Ireland on `departed`, came back on `returned`. */
export interface IeTrip {
  departed: IsoDate;
  returned: IsoDate;
}

export interface IeRequest {
  simulationDate: IsoDate;
  permissions: IePermission[];
  trips: IeTrip[];
  /** Married to, or civil partner of, an Irish citizen since this date. */
  marriedOn?: IsoDate;
  stamp4Route: IeStamp4Route;
  /** Routes csep and gep: started work in the State on that permit. */
  employmentStart?: IsoDate;
  /**
   * Ordinary naturalisation: born on this date and a dependent young adult
   * (SRC-095 Reckonable Residence for Young Adults; SRC-569 Form 8 p5).
   */
  dependentYoungAdultBorn?: IsoDate;
  /** The periods s15 and s15A use; the current law when absent. */
  naturalisationClock?: IeNaturalisationClock;
  locale?: Locale;
}

/** Residence and marriage periods for naturalisation (s15(1)(c), s15A(1)(c), (e)–(f)). */
export interface IeNaturalisationClock {
  continuousYears: Parameter<number>;
  priorWindowYears: Parameter<{ general: number; spouse: number }>;
  priorResidenceDays: Parameter<{ general: number; spouse: number }>;
  marriageYears: Parameter<number>;
  /**
   * The 2026 General Scheme (SRC-098): s15C's absence allowance is not
   * extended to the longer period (PD-491), and temporary protection is
   * excluded (Head 9, PD-496).
   */
  draftBill?: true;
}

export type IePathwayId = 'IE-NATURALISATION' | 'IE-SPOUSE' | 'IE-STAMP4';
export type IePathway = PilotPathway<IePathwayId>;
export type IeResult = PilotResult<IePathwayId>;
export type IeSpouseWaiverCondition = 'marriage' | 'continuous' | 'prior' | 'intent';

const v = ie.values;
const gs = irelandGeneralScheme2026.values;
export const IE_CURRENT_CLOCK: IeNaturalisationClock = {
  continuousYears: v.continuousYears,
  priorWindowYears: v.priorWindowYears,
  priorResidenceDays: v.priorResidenceDays,
  marriageYears: v.marriageYears,
};
export const IE_DRAFT_BILL_CLOCK: IeNaturalisationClock = {
  continuousYears: gs.continuousYears,
  priorWindowYears: gs.priorWindowYears,
  priorResidenceDays: gs.priorResidenceDays,
  marriageYears: gs.marriageYears,
  draftBill: true,
};
type Verdict = 'yes' | 'maybe' | 'no';

// Reckonable for naturalisation: residence in the State on a valid
// permission (s15(1)(c)) that s16A(1) and ISD's "Time That Does Not Count"
// (Stamp 2 and 2A, no permission, awaiting a protection decision) leave in.
// Stamp 1A mixes training with work, so the study exclusion (s16A(1)(b))
// may reach it; `other` is unknown (PD-114).
export const RECKONABLE: IePermissionKind[] = [
  'stamp0',
  'stamp1',
  'stamp1-csep',
  'stamp1-gep',
  'stamp1-ict',
  'stamp1g-graduate',
  'stamp1g-spouse',
  'stamp1g-ict',
  'stamp3',
  'stamp3-family',
  'stamp4',
  'stamp4d',
  'stamp4-eufam',
  'stamp4-tpts',
  'stamp5',
];
// Temporary protection: the Department says it does not count, s16A(1)
// does not list it (PD-460), so only the wider reading counts it.
// Records that are not themselves a permission to remain.
const NOT_PERMISSIONS: IePermissionKind[] = [
  'protection-applicant',
  'ni-residence',
  'parent-covered',
];
const UNCERTAIN: IePermissionKind[] = [
  'stamp1a',
  'other',
  'temporary-protection',
];
// Counted towards Stamp 5 by SRC-097's list; Stamp 0, 1A, 4 EUFam, ICT
// Stamp 1 and ICT family 1G are listed as not counting; `other` is
// uncertain, the list being indicative (PD-114).
const WCATT: IePermissionKind[] = [
  'stamp1',
  'stamp1-csep',
  'stamp1-gep',
  'stamp1g-graduate',
  'stamp1g-spouse',
  'stamp3',
  'stamp3-family',
  'stamp4',
  'stamp4d',
  'stamp5',
];

export function permissionValidity(permissions: IePermission[]): IePermission[] {
  // An open-ended permission is renewed until the next one starts. An Irish
  // permission can still cover the days before and after a stay in Northern Ireland.
  return permissions.map((permission) => {
    const next = permissions
      .filter(
        (other) =>
          other.from > permission.from &&
          (permission.kind === 'ni-residence' || other.kind !== 'ni-residence'),
      )
      .map((other) => other.from)
      .sort()[0];
    return { ...permission, to: permission.to ?? (next && addDays(next, -1)) };
  });
}

/** A COVID-19 extension of a permission, and whether it is confirmed. */
export interface IeExtension extends IePermission {
  to: IsoDate;
  /** A later permission follows straight on (SRC-568 PQ 488, PD-461). */
  confirmed: boolean;
}

/** The same notice windows apply to naturalisation and Long Term Residency (SRC-567). */
export function covidPermissionExpiry(
  expiry: IsoDate,
  day: IsoDate,
  includeInferred = true,
): IsoDate {
  let end = expiry;
  let extended = false;
  for (const notice of ieFull.naturalisation.covidExtensions.value) {
    if (notice.published > day || (!includeInferred && 'inferred' in notice))
      continue;
    const inWindow = end >= notice.expiringFrom && end <= notice.expiringTo;
    if ('months' in notice) {
      if (inWindow) {
        end = addMonths(end, notice.months);
        extended = true;
      }
    } else if (
      inWindow ||
      (notice.previous && extended && end < notice.extendedTo)
    ) {
      if (notice.extendedTo > end) end = notice.extendedTo;
      extended = true;
    }
  }
  return end;
}

/**
 * COVID-19 automatic renewals (SRC-567), for the s15 and s15A clocks only:
 * each notice applies from the day it was published. A permission replaced
 * before its expiry is not extended. The extension runs to the day before
 * the next permission; it is confirmed when that permission follows straight
 * on, and otherwise counts on the wider reading only (PD-461).
 */
export function covidExtensions(
  permissions: IePermission[],
  sim: IsoDate,
): IeExtension[] {
  if (sim < ieFull.naturalisation.covidExtensions.value[0].published) return [];
  const valid = permissionValidity(permissions).filter(
    ({ kind }) => kind !== 'ni-residence',
  );
  return valid.flatMap((p) => {
    const expiry = p.to;
    if (!expiry) return [];
    if (valid.some((q) => q !== p && q.from > p.from && q.from <= expiry))
      return [];
    const end = covidPermissionExpiry(expiry, sim);
    if (end <= expiry) return [];
    const next = valid
      .filter(({ from }) => from > expiry)
      .map(({ from }) => from)
      .sort()[0];
    const to = next && next <= end ? addDays(next, -1) : end;
    // Confirmed only by a valid permission that has started by the
    // simulation date: a reckonable Stamp or a renewal of the same one.
    const confirmed =
      !!next &&
      next <= addDays(end, 1) &&
      next <= sim &&
      valid.some(
        (q) =>
          q.from === next &&
          (RECKONABLE.includes(q.kind) ||
            (q.kind === p.kind && !NOT_PERMISSIONS.includes(q.kind))),
      );
    return to > expiry
      ? [{ kind: p.kind, from: addDays(expiry, 1), to, confirmed }]
      : [];
  });
}

export function evaluateIreland(req: IeRequest): IeResult {
  return evaluateIrelandTimeline(req);
}

type EvidencePeriod = Pick<IePermission, 'from' | 'to'>;
const unregisteredResidenceSource = {
  srcId: 'SRC-095',
  locator: 'Guide: Reckonable Residence for Citizens of an EEA country, Switzerland or the UK',
};
const temporaryProtectionDraftSource = {
  srcId: 'SRC-098',
  locator: 'Head 9 subhead 1(b): new s16A(1)(e)–(f) (p18)',
};

/**
 * Prefix sums of the days the naturalisation clock counts: reckonable
 * residence on a strict reading (absences out), on the wide reading, and
 * days absent.
 */
export interface IeResidenceDays {
  days: Days;
  sure: number[];
  maybe: number[];
  away: number[];
  /** The wider reading for a dependent young adult filing from `from` until before `until` (PD-462). */
  young?: { maybe: number[]; from: IsoDate; until: IsoDate };
}

/** The full assessment can also count documented residence without a Stamp. */
export function evaluateIrelandTimeline(
  req: IeRequest,
  residenceEvidence?: {
    confirmed: EvidencePeriod[];
    possible?: EvidencePeriod[];
    projectOngoing?: boolean;
  },
  /** Filled with the days each naturalisation clock counts. */
  counted?: Partial<Record<'general' | 'spouse', IeResidenceDays>>,
  spouseWaivers: readonly IeSpouseWaiverCondition[] = [],
): IeResult {
  const L = textFor(req);
  const sim = req.simulationDate;
  const clock = req.naturalisationClock ?? IE_CURRENT_CLOCK;
  const draftBill = clock.draftBill === true;
  // The draft bill excludes temporary protection outright (Head 9, PD-496).
  const uncertain = draftBill
    ? UNCERTAIN.filter((kind) => kind !== 'temporary-protection')
    : UNCERTAIN;
  const first = [
    addYears(
      sim,
      -(clock.continuousYears.value + clock.priorWindowYears.value.general),
    ),
    ...req.permissions.map((p) => p.from),
  ].sort()[0];
  // From the earliest permission, so that time before a gap can be added up.
  const days = new Days(addDays(first, -1), addYears(sim, HORIZON_YEARS));
  const flags = () => new Array<boolean>(days.count).fill(false);
  const byKind = Object.fromEntries(
    IE_PERMISSION_KINDS.map((k) => [k, flags()]),
  ) as Record<IePermissionKind, boolean[]>;
  for (const p of permissionValidity(req.permissions)) {
    days.mark(byKind[p.kind], p.from, p.to);
  }
  // Naturalisation also counts the COVID-19 extensions: confirmed ones as
  // the permission, the rest on the wider reading only (PD-461).
  const extensions = covidExtensions(req.permissions, sim);
  const natByKind = Object.fromEntries(
    IE_PERMISSION_KINDS.map((k) => [k, [...byKind[k]]]),
  ) as Record<IePermissionKind, boolean[]>;
  const unconfirmed = flags();
  const lastNotice = ieFull.naturalisation.covidExtensions.value.at(-1)!;
  const extensionEnd = 'extendedTo' in lastNotice ? lastNotice.extendedTo : '';
  for (const p of extensions)
    if (p.confirmed || (draftBill && p.kind === 'temporary-protection'))
      days.mark(natByKind[p.kind], p.from, p.to);
    else if ([...RECKONABLE, ...uncertain].includes(p.kind))
      days.mark(unconfirmed, p.from, p.to);
  const withoutStamp = residenceEvidence ? flags() : [];
  const possibleWithoutStamp = residenceEvidence ? flags() : [];
  for (const { from, to } of residenceEvidence?.confirmed ?? []) {
    days.mark(withoutStamp, from, to && to < sim ? to : sim);
  }
  if (residenceEvidence && residenceEvidence.possible === undefined) {
    days.mark(possibleWithoutStamp, first, sim);
  }
  for (const { from, to } of residenceEvidence?.possible ?? []) {
    days.mark(possibleWithoutStamp, from, to && to < sim ? to : sim);
  }
  if (residenceEvidence?.projectOngoing) {
    days.mark(withoutStamp, addDays(sim, 1), undefined);
  }
  // Departure and return days are not absences (s15C(5); ISD guide).
  const away = flags();
  for (const t of req.trips)
    days.mark(away, addDays(t.departed, 1), addDays(t.returned, -1));
  // Away from the island of Ireland (s15A): a trip spanning a whole period
  // of residence in Northern Ireland records a move within the island, so
  // its days there are not absences; any other trip, including one from
  // Northern Ireland, leaves the island (s15C(2)–(3)).
  const ni = byKind['ni-residence'];
  const niPeriods: [number, number][] = [];
  for (let i = 0; i < days.count; i++)
    if (ni[i] && (i === 0 || !ni[i - 1])) niPeriods.push([i, i]);
    else if (ni[i]) niPeriods[niPeriods.length - 1][1] = i;
  const offIsland = flags();
  for (const t of req.trips) {
    const move = niPeriods.some(
      ([a, b]) => days.index(t.departed) <= a && days.index(t.returned) > b,
    );
    for (
      let i = Math.max(0, days.index(t.departed) + 1);
      i <= Math.min(days.count - 1, days.index(t.returned) - 1);
      i++
    )
      if (!(move && ni[i])) offIsland[i] = true;
  }
  const holds = (kinds: IePermissionKind[]) => (i: number) =>
    kinds.some((k) => byKind[k][i]);
  const natHolds = (kinds: IePermissionKind[]) => (i: number) =>
    kinds.some((k) => natByKind[k][i]);
  const sums = {
    leap: days.sums((i) => days.date(i).endsWith('-02-29')),
  };
  const covered = (s: number[], from: IsoDate, to: IsoDate) =>
    days.total(s, from, to) === daysBetween(from, to) + 1;
  const firstDate = (ok: (d: IsoDate) => boolean): IsoDate | undefined => {
    for (let i = days.index(sim); i < days.count; i++) {
      const d = days.date(i);
      if (ok(d)) return d;
    }
    return undefined;
  };
  /**
   * The status and its date from the first date met on a sure reading and
   * the first on a wider one: unknown when the simulation date itself, or
   * only a later date, depends on the wider reading.
   */
  const outcome = (earliest?: IsoDate, possible?: IsoDate) => {
    const status: PilotStatus =
      earliest === sim
        ? 'MET'
        : possible === sim || (!earliest && possible)
          ? 'UNKNOWN'
          : earliest
            ? 'FUTURE'
            : 'NOT_MET';
    return {
      status,
      earliestDate:
        status === 'MET' || status === 'FUTURE' ? earliest : undefined,
    };
  };
  /**
   * For each day held on `flag`, the first day of the unbroken stretch it is
   * in; -1 when not held.
   */
  const stretchStart = (flag: (i: number) => boolean) => {
    const start: number[] = [];
    for (let i = 0; i < days.count; i++)
      start.push(!flag(i) ? -1 : i > 0 && start[i - 1] >= 0 ? start[i - 1] : i);
    return start;
  };
  const projection = L(
    '最早日期假设模拟日之后一直在爱尔兰（已录入的未来出境除外），没有到期日的许可都按时续期。',
    'Projected dates assume you stay in Ireland after the simulation date (apart from trips you entered) and that permissions without an end date are renewed on time.',
  );
  const has = (kinds: IePermissionKind[]) =>
    req.permissions.some((p) => kinds.includes(p.kind));
  const pathways: IePathway[] = [];
  const draft = v.draftBill.value;

  // ---------- Naturalisation, s15 and s15A ----------
  const naturalise = (
    id: 'IE-NATURALISATION' | 'IE-SPOUSE',
    notBefore?: IsoDate,
  ) => {
    const route = id === 'IE-SPOUSE' ? 'spouse' : 'general';
    const waiveContinuous = route === 'spouse' && spouseWaivers.includes('continuous');
    const waivePrior = route === 'spouse' && spouseWaivers.includes('prior');
    // Living in Northern Ireland: residence in the island of Ireland for
    // s15A only, and no residence in the State even on an unexpired Irish
    // permission (s15(1)(c)).
    const inState = (kinds: IePermissionKind[], possible = false) => {
      const held = natHolds(kinds);
      return (i: number) => ni[i]
        ? route === 'spouse'
        : held(i) || (possible && unconfirmed[i]) ||
          // Generic evidence cannot establish an independent residence basis
          // for days covered by temporary protection (SRC-098, Head 9).
          (!(draftBill && natByKind['temporary-protection'][i]) &&
            (withoutStamp[i] === true || (possible && possibleWithoutStamp[i] === true)));
    };
    const reckonable = inState(RECKONABLE);
    const sure = days.sums(reckonable);
    const maybe = days.sums(inState([...RECKONABLE, ...uncertain], true));
    // A dependent young adult aged 18 to 23 on filing: student time may
    // count at the Minister's discretion (SRC-095, SRC-569; PD-462).
    const born = route === 'general' ? req.dependentYoungAdultBorn : undefined;
    const youngMaybe = born
      ? days.sums(
          inState([...RECKONABLE, ...uncertain, 'student', 'parent-covered'], true),
        )
      : maybe;
    const youngOn = (d: IsoDate) =>
      !!born &&
      d >= addYears(born, ieFull.naturalisation.age.value.adult) &&
      d < addYears(born, ieFull.naturalisation.age.value.dependentStudentMax + 1);
    const absent = route === 'spouse' ? offIsland : away;
    const absentSums = days.sums((i) => absent[i]);
    const sureHome = days.sums((i) => reckonable(i) && !absent[i]);
    if (counted)
      counted[route] = {
        days,
        sure: sureHome,
        maybe,
        away: absentSums,
        ...(born && {
          young: {
            maybe: youngMaybe,
            from: addYears(born, ieFull.naturalisation.age.value.adult),
            until: addYears(
              born,
              ieFull.naturalisation.age.value.dependentStudentMax + 1,
            ),
          },
        }),
      };
    const windowYears = clock.priorWindowYears.value[route];
    const priorDays = clock.priorResidenceDays.value[route];
    const year = clock.continuousYears.value;
    const maxAway = v.absenceDays.value + v.exceptionalDays.value;
    // s15C allows absences in one year's continuous residence; the draft
    // does not say how they apply to two (PD-491): none allowed on the
    // strict reading, s15C's allowance in each year on the wide one.
    const allowedAway = draftBill ? 0 : v.absenceDays.value;
    const yearsEn = year === 1 ? `${year} year` : `${year} years`;
    const periodEn = year === 1 ? 'the year' : `the ${year} years`;
    const facts = (d: IsoDate) => {
      const from = addYears(d, -year);
      const to = addDays(d, -1);
      const away = days.total(absentSums, from, to);
      let yearAway = away;
      if (draftBill) {
        yearAway = 0;
        // Count backwards from filing so clamping a leap-day anniversary
        // cannot shorten the last year.
        for (let k = year; k > 0; k--)
          yearAway = Math.max(
            yearAway,
            days.total(absentSums, addYears(d, -k), addDays(addYears(d, 1 - k), -1)),
          );
      }
      const priorFrom = addYears(from, -windowYears);
      const priorTo = addDays(from, -1);
      const wideSums = youngOn(d) ? youngMaybe : maybe;
      return {
        from,
        to,
        priorFrom,
        priorTo,
        // The whole year and the application day on a reckonable permission.
        sure: covered(sure, from, d),
        maybe: covered(wideSums, from, d),
        away,
        yearAway,
        // Strict: days abroad left out; wide: uncertain permissions in.
        strict: days.total(sureHome, priorFrom, priorTo),
        wide: days.total(wideSums, priorFrom, priorTo),
        need: priorDays + days.total(sums.leap, priorFrom, priorTo),
      };
    };
    const verdict = (d: IsoDate): Verdict => {
      const f = facts(d);
      if (
        (notBefore && d < notBefore) ||
        (!waiveContinuous && (!f.maybe || f.yearAway > maxAway)) ||
        (!waivePrior && f.wide < priorDays)
      )
        return 'no';
      return (waiveContinuous || (f.sure && f.away <= allowedAway)) &&
        (waivePrior || f.strict >= f.need)
        ? 'yes'
        : 'maybe';
    };
    const earliest = firstDate((d) => verdict(d) === 'yes');
    const possible = firstDate((d) => verdict(d) !== 'no');
    const f = facts(sim);
    const p = possible && facts(possible);
    const tp = has(['temporary-protection']);
    const covid = extensions.length > 0;
    // What the wider reading adds: uncertain permissions (PD-114),
    // temporary protection (PD-460), unconfirmed COVID-19 extensions
    // (PD-461), the young adult discretion (PD-462).
    const widerCauses = (d: IsoDate) => [
      ...(has(['stamp1a', 'other']) ? ['PD-114'] : []),
      ...(tp && !draftBill ? ['PD-460'] : []),
      ...(extensions.some(({ confirmed }) => !confirmed) ? ['PD-461'] : []),
      ...(youngOn(d) && has(['student', 'parent-covered']) ? ['PD-462'] : []),
    ];
    const wider =
      p && (!earliest || possible < earliest)
        ? [
            !waiveContinuous && p.away > allowedAway &&
              (draftBill
                ? L(
                    `那 ${year} 年缺席 ${p.away} 天，草案没有写两年连续居住能否缺席（PD-491）`,
                    `${p.away} days absent in those ${year} years; the draft does not say whether two years’ continuous residence allows absences (PD-491)`,
                  )
                : L(
                    `那 ${year} 年缺席 ${p.away} 天，须部长认定例外情况（PD-111）`,
                    `${p.away} days absent in that year, which needs the Minister to accept exceptional circumstances (PD-111)`,
                  )),
            !waiveContinuous && !p.sure &&
              (residenceEvidence ? L(
                '可计的合法居住证明待确认（PD-323）',
                'evidence of reckonable lawful residence needs confirmation (PD-323)',
              ) : widerCauses(possible).length > 0 && L(
                `计入了待确认的期间（${widerCauses(possible).join('、')}）`,
                `counting periods still to be confirmed (${widerCauses(possible).join(', ')})`,
              )),
            !waivePrior && p.strict < p.need &&
              L(
                `此前 ${windowYears} 年按较宽口径计（计入待确认的期间、不扣出境、闰日不另加天，${[...widerCauses(possible), 'PD-112', 'PD-113'].join('、')}）`,
                `the ${windowYears} years before that counted widely (periods to be confirmed in, days abroad not deducted, no extra day for 29 February; ${[...widerCauses(possible), 'PD-112', 'PD-113'].join(', ')})`,
              ),
          ].filter((s) => s !== false)
        : [];
    const spouse = id === 'IE-SPOUSE';
    const now = spouse
      ? L(
          `模拟日已满足配偶入籍的居住时间条件（${year} 年连续居住，此前 ${windowYears} 年内累计 ${priorDays} 天）。`,
          `You meet the residence requirements for naturalisation as a spouse or civil partner on the simulation date (${year} ${year === 1 ? 'year’s' : 'years’'} continuous residence, and ${priorDays} days in the ${windowYears} years before it).`,
        )
      : L(
          `模拟日已满足入籍的居住时间条件（${year} 年连续居住，此前 ${windowYears} 年内累计 ${priorDays} 天）。`,
          `You meet the residence requirements for naturalisation on the simulation date (${year} ${year === 1 ? 'year’s' : 'years’'} continuous residence, and ${priorDays} days in the ${windowYears} years before it).`,
        );
    return {
      ...outcome(earliest, possible),
      summary:
        (earliest === sim
          ? now
          : earliest
            ? L(
                `满足居住时间条件的最早递交日是 ${earliest}。`,
                `The earliest application date that meets the residence requirements is ${earliest}.`,
              )
            : possible
              ? L(
                  '按严格读法，10 年内达不到居住时间条件。',
                  'On a strict reading you will not meet the residence requirements within 10 years.',
                )
              : L(
                  '按现有记录，10 年内达不到居住时间条件。',
                  'With your record you will not meet the residence requirements within 10 years.',
                )) +
        (wider.length
          ? L(
              `按较宽读法最早 ${possible}：${wider.join('；')}。`,
              ` On a wider reading it could be ${possible}: ${wider.join('; ')}.`,
            )
          : '') +
        (draftBill
          ? L(
              '本栏按 2026 年修法草案（General Scheme，尚未立法）的年限计算，生效日与过渡安排未定（PD-490）。',
              ' This column uses the periods in the 2026 draft bill (General Scheme, not yet law); its commencement and transitional rules are not set (PD-490).',
            )
          : spouse
          ? L(
              `另：2026 年的修法草案（General Scheme，尚在立法前审查、未成为法律）拟改为婚姻满 ${draft.spouseMarriageYears} 年、${draft.spouseContinuousYears} 年连续居住加此前 ${draft.spouseWindowYears} 年内累计 ${draft.spouseTotalYears} 年；本结果按现行法（PD-119）。`,
              ` Note: the 2026 draft bill (General Scheme, still at pre-legislative scrutiny and not law) would require ${draft.spouseMarriageYears} years of marriage, ${draft.spouseContinuousYears} years’ continuous residence and ${draft.spouseTotalYears} years in the ${draft.spouseWindowYears} years before that; this result follows the current law (PD-119).`,
            )
          : L(
              `另：2026 年的修法草案（General Scheme，尚在立法前审查、未成为法律）拟改为 ${draft.continuousYears} 年连续居住加此前 ${draft.windowYears} 年内累计 ${draft.totalYears} 年；本结果按现行法（PD-119）。`,
              ` Note: the 2026 draft bill (General Scheme, still at pre-legislative scrutiny and not law) would require ${draft.continuousYears} years’ continuous residence and ${draft.totalYears} years in the ${draft.windowYears} years before that; this result follows the current law (PD-119).`,
            )),
      checks: [
        {
          text: residenceEvidence ? L(
            `核对递交前 ${year} 年（${f.from} 至 ${f.to}）及递交当天的可计合法居住，包括经核实的免登记居住。`,
            `Check reckonable lawful residence in the ${yearsEn} before filing (${f.from} to ${f.to}) and on the filing date, including verified residence without registration.`,
          ) : L(
            `递交前 ${year} 年（${f.from} 至 ${f.to}）每天都持计入入籍的许可${spouse ? '或在北爱尔兰合法居住' : ''}，递交当天也是（${born ? '学生 Stamp 2／2A 与父母许可覆盖的期间按受扶养青年的酌情规则待确认（PD-462）' : '学生 Stamp 2／2A 不计'}；等待国际保护决定的期间不计；${tp ? (draftBill ? '临时保护按草案 Head 9 不计（PD-496）；' : '临时保护按部门口径不计、法条尚未写明（PD-460）；') : ''}许可之间的空档不计${covid ? '，新冠自动延期期间按原许可计入（PD-461）' : ''}）`,
            `A reckonable permission${spouse ? ' or lawful residence in Northern Ireland' : ''} on every day of ${periodEn} before applying (${f.from} to ${f.to}) and on the application day (${born ? 'student Stamp 2 or 2A and time covered by a parent’s permission are to be confirmed under the young adult discretion (PD-462)' : 'student Stamp 2 or 2A does not count'}; time waiting for a protection decision does not count; ${tp ? (draftBill ? 'temporary protection does not count under Head 9 of the draft (PD-496); ' : 'temporary protection does not count on the Department’s position, which the law does not yet state (PD-460); ') : ''}gaps between permissions do not count${covid ? ', but COVID-19 automatic extensions count as the permission extended (PD-461)' : ''})`,
          ),
          met: f.sure ? true : f.maybe ? undefined : false,
          sources: [
            clock.continuousYears.sources[spouse ? 1 : 0],
            { srcId: 'SRC-091', locator: 's16A(1) (p26)' },
            { srcId: 'SRC-093', locator: 's295(b) (s16A(1)(d))' },
            {
              srcId: 'SRC-095',
              locator:
                'Guide: Time That Does Not Count; Permissions that do not count',
            },
            ...(residenceEvidence ? [unregisteredResidenceSource] : []),
            ...(tp && draftBill ? [temporaryProtectionDraftSource] : []),
          ],
        },
        draftBill
          ? {
              text: L(
                `这 ${year} 年里不在境内 ${f.away} 天，出入境当天不算。两年连续居住期的法定缺席额度仍待确认（PD-491）。模拟的严格口径要求零缺席，较宽口径逐年套用 s15C：每年 ${v.absenceDays.value} 天，再多 ${v.exceptionalDays.value} 天须部长认定例外情况。${f.yearAway > maxAway ? '本次有一年超过模拟额度，两种模拟口径均未通过。' : ''}`,
                `${f.away} days absent in those ${year} years, excluding departure and return days. For the two-year period, the legal allowance is still to be confirmed (PD-491). The strict model allows zero days and the wider model applies s15C each year: ${v.absenceDays.value} days, with up to ${v.exceptionalDays.value} more days for the Minister to accept exceptional circumstances.${f.yearAway > maxAway ? ' The absence in one year exceeds both modelled allowances.' : ''}`,
              ),
              met:
                f.away <= allowedAway
                  ? true
                  : f.yearAway <= maxAway
                    ? undefined
                    : false,
              sources: [
                clock.continuousYears.sources[spouse ? 1 : 0],
                ...v.absenceDays.sources,
                v.exceptionalDays.sources[0],
              ],
            }
          : {
              text: L(
                `这 ${year} 年里不在境内 ${f.away} 天（出入境当天不算；${v.absenceDays.value} 天以内满足，再多 ${v.exceptionalDays.value} 天以内须部长认定例外情况，超过 ${maxAway} 天不符合）`,
                `${f.away} days absent in that year (departure and return days not included; up to ${v.absenceDays.value} days is fine, up to ${v.exceptionalDays.value} more needs the Minister to accept exceptional circumstances, over ${maxAway} does not qualify)`,
              ),
              met:
                f.away <= v.absenceDays.value
                  ? true
                  : f.away <= maxAway
                    ? undefined
                    : false,
              sources: [...v.absenceDays.sources, v.exceptionalDays.sources[0]],
            },
        {
          text: residenceEvidence ? L(
            `此前 ${windowYears} 年（${f.priorFrom} 至 ${f.priorTo}）已确认可计居住 ${f.strict} 天，所需为 ${f.need} 天（较宽口径 ${f.wide} 天）。`,
            `${f.strict} confirmed days of reckonable residence in the preceding ${windowYears} years (${f.priorFrom} to ${f.priorTo}); ${f.need} days are needed (${f.wide} on the wide reading).`,
          ) : L(
            `此前 ${windowYears} 年（${f.priorFrom} 至 ${f.priorTo}）持计入许可且在境内 ${f.strict} 天，须 ${priorDays} 天、期间每个 2 月 29 日另加 1 天，共 ${f.need} 天（较宽口径 ${f.wide} 天）`,
            `${f.strict} days on a reckonable permission and in Ireland in the ${windowYears} years before that (${f.priorFrom} to ${f.priorTo}); ${priorDays} days are needed plus one for each 29 February in them, ${f.need} in all (${f.wide} on the wide reading)`,
          ),
          met:
            f.strict >= f.need ? true : f.wide >= priorDays ? undefined : false,
          sources: [
            clock.priorWindowYears.sources[spouse ? 1 : 0],
            clock.priorResidenceDays.sources[spouse ? 2 : 1],
            ...(residenceEvidence ? [unregisteredResidenceSource] : []),
            ...(tp && draftBill ? [temporaryProtectionDraftSource] : []),
          ],
        },
      ],
      assumptions: [
        draftBill ? L(
          `${year} 年从递交日往回数到 ${year} 年前的同一日，不含递交当天；递交当天须持有效许可。"递交日"具体指哪一天法条没有定义（PD-110）。`,
          `The ${year} years are counted back from the application date to the same date ${year} years earlier, not including the application day; you need a valid permission on the application day. The law does not define which day is the "date of the application" (PD-110).`,
        ) : L(
          `${year} 年从递交日往回数到上一年的同一日，不含递交当天（ISD 示例：2025-11-11 递交，看 2024-11-11 至 2025-11-10）；递交当天须持有效许可。"递交日"具体指哪一天法条没有定义（PD-110）。官方计算器把递交当天也算 1 天，本计算不这样算。`,
          'The year is counted back from the application date to the same date a year earlier, not including the application day (ISD example: applying on 2025-11-11, check 2024-11-11 to 2025-11-10); you need a valid permission on the application day. The law does not define which day is the "date of the application" (PD-110). The official calculator also counts the application day; this calculator does not.',
        ),
        L(
          `出入境当天不算缺席（s15C(5)："day" 不含不足一日；ISD 指南）。许可到期后到续期前的空档不计入，连续${draftBill ? '居住' : '一年'}因此中断（ISD 指南）。凡在境内持有效许可、不属 s16A(1) 与 ISD"Time That Does Not Count"所列情形（学生 Stamp 2／2A、无许可、等待保护决定）的居住都计入，包括 Stamp 4 EUFam、4D 与 ICT 许可持有人配偶的 1G；Stamp 1A 兼有培训，可能落入学习类排除，与"其他"一样待确认（PD-114）。住在北爱尔兰的日子不算在国家居住，即使爱尔兰许可尚未到期。此前几年里的出境是否减少"累计居住"法条和指南都没写：严格读法扣除，较宽读法不扣（PD-112）；闰日按期间内的 2 月 29 日各加 1 天，较宽读法不加（PD-113）。`,
          `Departure and return days are not absences (s15C(5): a "day" does not include part of a day; ISD guide). A gap after a permission expires and before it is renewed does not count and breaks the continuous ${draftBill ? 'period' : 'year'} (ISD guide). Residence in the State on any valid permission that s16A(1) and ISD’s "Time That Does Not Count" (student Stamp 2 or 2A, no permission, awaiting a protection decision) leave in counts, Stamp 4 EUFam, 4D and 1G for partners of ICT permit holders included; Stamp 1A combines training with work and may fall under the study exclusion, so like "other" it is uncertain (PD-114). Days living in Northern Ireland are not residence in the State, even on an unexpired Irish permission. Whether trips abroad reduce the "total residence" in the earlier years is not stated: the strict reading deducts them, the wide one does not (PD-112); the strict reading adds a day for each 29 February in the period, the wide one does not (PD-113).`,
        ),
        ...(spouse
          ? [
              L(
                '配偶路径按"爱尔兰岛"（含北爱尔兰）计算：录入为"在北爱尔兰合法居住"的期间计入（只用于配偶路径）。出境记录覆盖整段北爱尔兰居住的，视为岛内搬迁，这段时间不算缺席；住在北爱尔兰期间离开爱尔兰岛的出行照常算缺席（s15C(2)–(3)）；只是去北爱尔兰的短途行程也按缺席计（较严，PD-115）。',
                'The spouse route counts residence in the island of Ireland (Northern Ireland included): periods entered as "lawful residence in Northern Ireland" count (for this route only). A trip spanning a whole period of residence in Northern Ireland is taken as a move within the island, so that time is not an absence; trips off the island while living in Northern Ireland are absences as usual (s15C(2)–(3)); short visits to Northern Ireland also count as absences (stricter, PD-115).',
              ),
            ]
          : []),
        ...(residenceEvidence ? [L(
          draftBill && tp
            ? '截至模拟日的免登记居住按证据实际覆盖的日期计入。与临时保护重叠的日期须有独立的可计居住依据（PD-496）。'
            : '截至模拟日的免登记居住按证据实际覆盖的日期计入。',
          draftBill && tp
            ? 'Through the simulation date, residence without registration counts for the dates covered by evidence. Dates overlapping temporary protection require an independent basis for reckonable residence (PD-496).'
            : 'Through the simulation date, residence without registration counts for the dates covered by evidence.',
        )] : []),
        ...(residenceEvidence?.projectOngoing ? [L(
          '免登记居住的预测以继续合法居住为前提，实际递交时须提供届时的居住证明。',
          'The projection assumes lawful residence continues. Provide up-to-date residence evidence when you apply.',
        )] : []),
        ...(draftBill
          ? [
              L(
                `草案把连续居住改为 ${year} 年，但没有修改只针对一年连续居住的 s15C 缺席规则：本栏严格读法不给缺席额度，较宽读法每一年各按 s15C 的 ${v.absenceDays.value} 天加 ${v.exceptionalDays.value} 天计（PD-491）。累计年数按每年 365 天折算，严格读法每个 2 月 29 日另加 1 天（PD-492）。`,
                `The draft makes continuous residence ${year} years but does not amend s15C, whose absence rule covers one year’s continuous residence: the strict reading here allows no absences, the wider one applies s15C’s ${v.absenceDays.value} days plus ${v.exceptionalDays.value} to each year (PD-491). Total residence is converted at 365 days a year, with a day added for each 29 February on the strict reading (PD-492).`,
              ),
            ]
          : []),
        ...(tp && draftBill
          ? [
              L(
                '修法草案 Head 9 拟在 s16A(1) 写入：按 IPA 2026 s237(8) 或 2015 年法 s60(6) 获得的许可（临时保护）期间不计入。本栏两种读法都不计（PD-496）。临时保护过渡计划的 Stamp 4 自批准信日期起计入。',
                'Head 9 of the draft would add to s16A(1) that time on a permission under s237(8) of the 2026 Act or s60(6) of the 2015 Act (temporary protection) does not count. This column leaves it out on both readings (PD-496). Stamp 4 under the Transition Scheme counts from the date of the grant letter.',
              ),
            ]
          : tp
          ? [
              L(
                '司法、内政与移民部明确表示临时保护期间不计入入籍的 reckonable residence（2026-02-10、2026-10-01 的议会书面答复，2026-09-30 新闻稿），按此口径申请很可能被拒；但 1956 年法 s16A(1) 尚未写明这一排除，修法草案拟写入，并拟不适用于修法生效前已递交的申请（General Scheme Head 9）。因此严格读法不计、较宽读法计入，这段居住决定结论时为待确认（PD-460）。临时保护过渡计划的 Stamp 4 自批准信日期起计入。',
                'The Department of Justice, Home Affairs and Migration says time on temporary protection is not reckonable residence for naturalisation (Dáil written answers of 2026-02-10 and 2026-10-01; press release of 2026-09-30), so an application relying on it is likely to be refused. But s16A(1) of the 1956 Act does not yet state the exclusion; the draft bill would add it and not apply it to applications already made before it takes effect (General Scheme Head 9). The strict reading leaves it out and the wider one counts it, so where it decides the result, the result is to be confirmed (PD-460). Stamp 4 under the Transition Scheme counts from the date of the grant letter.',
              ),
            ]
          : []),
        ...(covid
          ? [
              L(
                `新冠疫情期间许可自动延期：各次公告自公布之日起，按原条件续期覆盖期内到期的许可，最后一次续至 ${extensionEnd}。你的许可到期后未接上新许可的日子，按原许可计入，最多到下一段许可开始前一天；司法部长的议会答复与 ISD 写明原许可计入时延期期间也计入，前提是没有不应续期的理由。延期后紧接着续上了许可的，按已确认计入；没有接上的，只在较宽读法里计入（PD-461）。`,
                `COVID-19 automatic extensions: from the day each notice was published, permissions due to expire in its window were renewed on the same terms, the last to ${extensionEnd}. Days after a permission of yours expired and before the next one began count as that permission did, up to the day before the next one; the Minister’s parliamentary answers and ISD say this applies where the permission counted and there was no reason not to renew it. Where a new permission followed straight on, the extension counts as confirmed; otherwise it counts on the wider reading only (PD-461).`,
              ),
            ]
          : []),
        ...(born
          ? [
              L(
                `受扶养青年：递交时 ${ieFull.naturalisation.age.value.adult} 至 ${ieFull.naturalisation.age.value.dependentStudentMax} 岁、未成年时随家庭合法来到爱尔兰并在境内读书的，ISD 写有限的学生 Stamp 2／2A 期间可由部长酌情考虑，Form 8 写受扶养子女可由父母的许可覆盖；这些期间只在较宽读法里计入，决定结论时为待确认（PD-462）。`,
                `Dependent young adult: for applicants aged ${ieFull.naturalisation.age.value.adult} to ${ieFull.naturalisation.age.value.dependentStudentMax} on filing who came to Ireland legally as children with their family and studied here, ISD says limited periods of student Stamp 2 or 2A may be considered at the Minister’s discretion, and Form 8 says a dependent child may be covered by a parent’s permission; that time counts on the wider reading only, so where it decides the result, the result is to be confirmed (PD-462).`,
              ),
            ]
          : []),
        projection,
      ],
      pendingDetails: [
        'PD-110',
        draftBill ? 'PD-491' : 'PD-111',
        'PD-112',
        'PD-113',
        ...(has(uncertain) ? ['PD-114'] : []),
        ...(tp ? [draftBill ? 'PD-496' : 'PD-460'] : []),
        ...(covid ? ['PD-461'] : []),
        ...(born ? ['PD-462'] : []),
        ...(spouse ? ['PD-115'] : []),
        ...(residenceEvidence ? ['PD-323'] : []),
        ...(draftBill ? ['PD-490', 'PD-492'] : ['PD-119']),
      ],
    };
  };

  pathways.push({
    id: 'IE-NATURALISATION',
    title: L(
      '入籍（naturalisation，1956 年法 s15）',
      'Naturalisation (1956 Act s15)',
    ),
    ...naturalise('IE-NATURALISATION'),
    notChecked: [
      L(
        '成年、良好品格、继续居住的意愿、效忠声明与入籍仪式（s15(1)(a)、(b)、(d)、(e)），以及部长的绝对裁量',
        'Full age, good character, intention to keep living in the State, the declaration of fidelity and the citizenship ceremony (s15(1)(a), (b), (d), (e)), and the Minister’s absolute discretion',
      ),
      L(
        '各年居住证明材料、费用；难民与无国籍人（s16，部长裁量与政策年限）和在境内出生的未成年人（s15B）不在范围内',
        'Proof of residence for each year and fees; refugees and stateless people (s16, ministerial discretion and policy periods) and minors born in the State (s15B) are out of scope',
      ),
    ],
  });

  // ---------- Spouse or civil partner, s15A ----------
  {
    const title = L(
      '爱尔兰公民的配偶或民事伴侣入籍（s15A）',
      'Naturalisation as the spouse or civil partner of an Irish citizen (s15A)',
    );
    if (!req.marriedOn) {
      pathways.push({
        id: 'IE-SPOUSE',
        title,
        status: 'NOT_APPLICABLE',
        summary: L(
          '没有填写与爱尔兰公民结婚或登记民事伴侣的日期。',
          'You did not enter a date of marriage or civil partnership with an Irish citizen.',
        ),
        checks: [],
        notChecked: [],
        assumptions: [],
      });
    } else {
      const marriageYears = clock.marriageYears;
      const since = afterYears(req.marriedOn, marriageYears.value);
      const result = naturalise('IE-SPOUSE', spouseWaivers.includes('marriage') ? undefined : since);
      pathways.push({
        id: 'IE-SPOUSE',
        title,
        ...result,
        checks: [
          {
            text: L(
              `与爱尔兰公民结婚或登记民事伴侣满 ${marriageYears.value} 年（${since} 起）`,
              `Married to, or in a civil partnership with, an Irish citizen for ${marriageYears.value} years (from ${since} on)`,
            ),
            met: sim >= since,
            sources: marriageYears.sources,
          },
          ...result.checks,
        ],
        notChecked: [
          L(
            '同住并由配偶提交声明、婚姻在爱尔兰法下有效存续（s15A(1)(c)、(d)），成年、良好品格、继续居住的意愿与入籍仪式',
            'Living together with your spouse’s affidavit, and a marriage recognised as subsisting (s15A(1)(c), (d)); full age, good character, intention to keep living in the island of Ireland and the ceremony',
          ),
          L(
            '随配偶在公共服务岗位外派期间的境外居住（s15A(4)）',
            'Residence abroad with a spouse in the public service (s15A(4))',
          ),
        ],
      });
    }
  }

  // ---------- Stamp 4 upgrade and Stamp 5 (ISD policy) ----------
  {
    const route = req.stamp4Route;
    const policy = L(
      '这是司法部移民服务署（ISD）的行政政策，不是法条，以 ISD 页面为准。',
      'This is Immigration Service Delivery (ISD) policy, not statute; ISD’s pages are what count.',
    );
    if (route === 'none') {
      pathways.push({
        id: 'IE-STAMP4',
        title: L('Stamp 4／Stamp 5', 'Stamp 4 or Stamp 5'),
        status: 'NOT_APPLICABLE',
        summary: L(
          '你选择了不计算 Stamp 4 升级或 Stamp 5。',
          'You chose not to work out a Stamp 4 upgrade or Stamp 5.',
        ),
        checks: [],
        notChecked: [],
        assumptions: [],
      });
    } else if (route === 'csep' || route === 'gep') {
      const months = v.stamp4Months.value[route];
      const title = L(
        'Stamp 4 升级（雇佣许可、Hosting Agreement 持有人）',
        'Stamp 4 upgrade (employment permit and Hosting Agreement holders)',
      );
      const start = req.employmentStart;
      if (!start) {
        pathways.push({
          id: 'IE-STAMP4',
          title,
          status: 'UNKNOWN',
          summary: L(
            '请填写在爱尔兰凭该许可开始工作的日期，才能算出升级时间。',
            'Enter the date you started work in Ireland on that permit to work out the upgrade date.',
          ),
          checks: [],
          notChecked: [],
          assumptions: [],
        });
      } else {
        // The permits for this route; the two groups are not
        // interchangeable (SRC-096), so the other group's Stamp 1 never
        // counts, not even before the move to this route's permit.
        const kinds: IePermissionKind[] =
          route === 'csep' ? ['stamp1-csep'] : ['stamp1-gep', 'stamp1-ict'];
        const otherGroup: IePermissionKind[] =
          route === 'csep' ? ['stamp1-gep', 'stamp1-ict'] : ['stamp1-csep'];
        const permit = holds(kinds);
        // Work started under another permission counts until the move to
        // Stamp 1, from the employment permit's validity (SRC-096).
        const lawful = holds(
          IE_PERMISSION_KINDS.filter(
            (k) =>
              k !== 'ni-residence' &&
              k !== 'protection-applicant' &&
              !otherGroup.includes(k),
          ),
        );
        const from0 = Math.max(0, days.index(start));
        let moved = from0;
        while (moved < days.count && !permit(moved)) moved++;
        const held = (i: number) =>
          permit(i) || (i >= from0 && i < moved && lawful(i));
        const heldSums = days.sums(held);
        const stretch = stretchStart(held);
        // Calendar days in the months from the start of work.
        const span = daysBetween(start, addMonths(start, months));
        /** Counted from the start of work, or from the end of a later gap in the permit. */
        const countFrom = (d: IsoDate) => {
          const s = stretch[days.index(d)];
          return s < 0
            ? undefined
            : start > days.date(s)
              ? start
              : days.date(s);
        };
        // The 57-month rule's earliest sourced date: GEP from ISD's 2024
        // notice, ICT from the last change of the archived page listing it,
        // when ICT time is within the months needed. The earlier rule is not
        // modelled (PD-116).
        const ictSums = days.sums((i) => byKind['stamp1-ict'][i]);
        const usesIct = (d: IsoDate) =>
          days.total(ictSums, addMonths(d, -months), d) > 0;
        const ruleFor = (d: IsoDate) =>
          route !== 'gep'
            ? undefined
            : usesIct(d)
              ? v.ictRuleFrom.value
              : v.gepRuleFrom.value;
        const verdict = (d: IsoDate): Verdict => {
          const from = countFrom(d);
          // Renewing as Stamp 4: residing in the State on the permit on the
          // application day (SRC-096), not living in Northern Ireland.
          const i = days.index(d);
          if (!from || !permit(i) || ni[i]) return 'no';
          // From the 29th–31st into a shorter month: that month's last day
          // or the 1st of the next (PD-116).
          const end = addMonths(from, months);
          if (d >= (end.slice(8) === from.slice(8) ? end : addDays(end, 1))) {
            const rule = ruleFor(d);
            return rule && d < rule ? 'maybe' : 'yes';
          }
          // A month-end start, or the time on both sides of a gap added up.
          return d >= end ||
            (d > start && days.total(heldSums, start, addDays(d, -1)) >= span)
            ? 'maybe'
            : 'no';
        };
        const earliest = firstDate((d) => verdict(d) === 'yes');
        const possible = firstDate((d) => verdict(d) !== 'no');
        const ruleFrom = possible && ruleFor(possible);
        const ruleBound = !!ruleFrom && !!possible && possible < ruleFrom;
        const ictRule = !!possible && usesIct(possible);
        const missing =
          sim > start
            ? daysBetween(start, sim) -
              days.total(heldSums, start, addDays(sim, -1))
            : 0;
        const now = verdict(sim);
        pathways.push({
          id: 'IE-STAMP4',
          title,
          ...outcome(earliest, possible),
          summary:
            (earliest === sim
              ? L(
                  `模拟日已满 ${months} 个月；何时能递交续为 Stamp 4，以 ISD 的续期安排为准。`,
                  `You have completed ${months} months on the simulation date; when you can apply to renew as Stamp 4 follows ISD’s renewal arrangements.`,
                )
              : earliest
                ? ruleBound
                  ? L(
                      `按 ${months} 个月规则满足的最早日期是 ${earliest}。`,
                      `The earliest date under the ${months}-month rule is ${earliest}.`,
                    )
                  : L(
                      `满 ${months} 个月的最早日期是 ${earliest}。`,
                      `The earliest date you complete ${months} months is ${earliest}.`,
                    )
                : L(
                    `按现有记录，10 年内达不到凭该许可受雇满 ${months} 个月。`,
                    `With your record you will not complete ${months} months on that permit within 10 years.`,
                  )) +
            (possible && possible !== earliest
              ? L(
                  ruleBound
                    ? `已存档的来源中，${months} 个月规则对${ictRule ? '公司内调（ICT）' : 'General Employment Permit'}最早见于 ${ruleFrom}（${ictRule ? 'ISD 升级页现行文本的修改日' : 'ISD 通告'}），此前的规则本计算没有收录：${possible} 起按当时的规则是否已满足待确认（PD-116）。`
                    : countFrom(possible) === start
                      ? `若从月末起算按当月最后一天届满，最早 ${possible}（PD-116）。`
                      : `若许可空档前后的受雇时间可以累加，最早 ${possible}（PD-116）。`,
                  ruleBound
                    ? ` In the archived sources the ${months}-month rule first covers ${ictRule ? 'intra-company transfers' : 'General Employment Permits'} on ${ruleFrom} (${ictRule ? 'the date ISD’s upgrade page was last changed to its current text' : 'ISD’s notice'}); this calculator does not have the earlier rule, so whether you qualified under it from ${possible} is uncertain (PD-116).`
                    : countFrom(possible) === start
                      ? ` If months from a month-end start end on the last day of the month, it could be ${possible} (PD-116).`
                      : ` If the time on both sides of a gap in the permit can be added up, it could be ${possible} (PD-116).`,
                )
              : '') +
            (missing > 0
              ? L(
                  `自 ${start} 起有 ${missing} 天没有该许可，这些天不计入。`,
                  ` Since ${start} there are ${missing} days without that permit, which do not count.`,
                )
              : '') +
            L(policy, ` ${policy}`),
          checks: [
            {
              text:
                route === 'csep'
                  ? L(
                      `凭 Critical Skills Employment Permit、研究员 Hosting Agreement 或 NCHD 医生的多地点 General Employment Permit（Stamp 1 或 1H），自 ${start} 开始受雇满 ${months} 个月，其间每天都持该许可（转为 Stamp 1 之前凭其他合法许可工作的日子也算，如学生许可、毕业生 1G；GEP、ICT 的 Stamp 1、庇护申请期间与北爱尔兰居住不算），递交当天在爱尔兰居住并持该许可`,
                      `${months} months from starting work on ${start} on a Critical Skills Employment Permit, a researcher’s Hosting Agreement or a Multi-Site General Employment Permit as a non-consultant hospital doctor (Stamp 1 or 1H), holding it every day since (before moving to Stamp 1, days worked on another valid permission such as a student permission or graduate 1G also count; not Stamp 1 on a GEP or ICT, time awaiting a protection decision or living in Northern Ireland), and residing in Ireland on it on the application day`,
                    )
                  : L(
                      `凭 General Employment Permit 或公司内调（ICT）的 Stamp 1，自 ${start} 开始受雇满 ${months} 个月，其间每天都持该许可（转为 Stamp 1 之前凭其他合法许可工作的日子也算，如学生许可、毕业生 1G；CSEP 一类的 Stamp 1、庇护申请期间与北爱尔兰居住不算），递交当天在爱尔兰居住并持该许可`,
                      `${months} months from starting work on ${start} on a General Employment Permit or an Intra-Company Transfer (Stamp 1), holding it every day since (before moving to Stamp 1, days worked on another valid permission such as a student permission or graduate 1G also count; not Stamp 1 in the Critical Skills group, time awaiting a protection decision or living in Northern Ireland), and residing in Ireland on it on the application day`,
                    ),
              met: now === 'yes' ? true : now === 'maybe' ? undefined : false,
              sources: [
                ...v.stamp4Months.sources,
                {
                  srcId: 'SRC-094',
                  locator: 's18(h) (p10); Schedule Part 1 "month" (p14)',
                },
              ],
            },
          ],
          notChecked: [
            L(
              '仍凭该许可受雇，以及续期所需文件',
              'Still being employed on that permit, and the documents for renewal',
            ),
          ],
          assumptions: [
            L(
              `"满 ${months} 个月"按日历月计、开始受雇当天算第一天（Interpretation Act 2005 s18(h)、附表"month"），开始日期以 Revenue 的 Employment Detail Summary 为准；先持其他许可、后转 Stamp 1 的，按该雇佣许可的有效期起算（ISD）。`,
              `"${months} months" are calendar months with the first day of work counted (Interpretation Act 2005 s18(h) and Schedule "month"); the start date is the one in Revenue’s Employment Detail Summary, and if you moved to Stamp 1 from another permission it runs from the validity of that employment permit (ISD).`,
            ),
            L(
              '只计持该许可（Stamp 1 或 1H，57 个月一类含 ICT）的日子，转 Stamp 1 之前凭其他许可工作的日子也计入（ISD 按雇佣许可的有效期起算），递交当天须持该许可；开始工作后许可有空档的，确定日期从空档后重新起算，空档前后能否累加没有写明，累加后的日期另列（PD-116）。21 个月与 57 个月两类不可互换（ISD）：21 个月只计 CSEP 一类的 Stamp 1，57 个月只计 GEP、ICT 的 Stamp 1，另一类的时间在两条路线上都不计；同一类内换雇主怎样计没有写明。',
              'Only days holding that permit (Stamp 1 or 1H, with ICT in the 57-month group) count, plus days worked on another permission before moving to Stamp 1 (ISD counts from the employment permit’s validity), and you hold the permit on the application day. After a gap in the permit since starting work, the definite date counts again from the end of the gap; whether time on both sides can be added up is not stated, so that date is shown separately (PD-116). The 21-month and 57-month groups are not interchangeable (ISD): 21 months count only Stamp 1 in the Critical Skills group and 57 months only Stamp 1 on a GEP or ICT, so the other group’s time counts on neither route; a change of employer within a group is not covered.',
            ),
            projection,
          ],
          pendingDetails: ['PD-116'],
        });
      }
    } else if (route === 'spouse-1g') {
      const years = v.spouse1gYears.value;
      // 5 years in Ireland on a family reunification permission (FAQ 30):
      // Stamp 1G as a spouse or partner, and the Stamp 3 these spouses held
      // under family reunification before moving to 1G; not while living in
      // Northern Ireland.
      const family = holds(['stamp1g-spouse', 'stamp1g-ict', 'stamp3-family']);
      const held = (i: number) => !ni[i] && family(i);
      const heldSums = days.sums(held);
      const verdict = (d: IsoDate): Verdict => {
        const from = addYears(d, -years);
        if (covered(heldSums, from, d)) return 'yes';
        // Time on both sides of a gap added up (PD-118).
        return held(days.index(d)) &&
          days.total(heldSums, days.date(0), addDays(d, -1)) >=
            daysBetween(from, d)
          ? 'maybe'
          : 'no';
      };
      const earliest = firstDate((d) => verdict(d) === 'yes');
      const possible = firstDate((d) => verdict(d) !== 'no');
      const now = verdict(sim);
      pathways.push({
        id: 'IE-STAMP4',
        title: L(
          '家庭团聚的配偶或伴侣（Stamp 3／1G）转 Stamp 4',
          'Stamp 4 for spouses and partners on family reunification (Stamp 3 or 1G)',
        ),
        ...outcome(earliest, possible),
        summary:
          (earliest === sim
            ? L(
                `模拟日已作为配偶或伴侣在家庭团聚许可下连续满 ${years} 年；ISD 要求满期后在下一次网上续期时申请 Stamp 4。`,
                `You have been on a family reunification permission as a spouse or partner for ${years} years on the simulation date; ISD has you apply for Stamp 4 at your next online renewal after that.`,
              )
            : earliest
              ? L(
                  `作为配偶或伴侣在家庭团聚许可下连续满 ${years} 年的最早日期是 ${earliest}；ISD 要求满期后在下一次网上续期时申请 Stamp 4。`,
                  `The earliest date you will have been on a family reunification permission as a spouse or partner for ${years} years is ${earliest}; ISD has you apply for Stamp 4 at your next online renewal after that.`,
                )
              : L(
                  `按现有记录，10 年内达不到作为配偶或伴侣在家庭团聚许可下连续 ${years} 年。`,
                  `With your record you will not be on a family reunification permission as a spouse or partner for ${years} years in a row within 10 years.`,
                )) +
          (possible && possible !== earliest
            ? L(
                `若空档前后的时间可以累加，最早 ${possible}（PD-118）。`,
                ` If time on both sides of a gap can be added up, it could be ${possible} (PD-118).`,
              )
            : '') +
          L(policy, ` ${policy}`),
        checks: [
          {
            text: L(
              `${addYears(sim, -years)} 起每天都作为雇佣许可持有人（CSEP、GEP、ICT 等）或研究员的配偶、伴侣持家庭团聚许可（Stamp 1G，或家庭团聚下所持的 Stamp 3）并住在爱尔兰，递交当天仍持有（毕业生计划的 1G 与住在北爱尔兰的日子不计）`,
              `A family reunification permission (Stamp 1G, or Stamp 3 held under family reunification) as the spouse or partner of an employment permit holder (CSEP, GEP, ICT and so on) or researcher and living in Ireland on every day since ${addYears(sim, -years)} and on the application day (graduate programme 1G and days living in Northern Ireland do not count)`,
            ),
            met: now === 'yes' ? true : now === 'maybe' ? undefined : false,
            sources: v.spouse1gYears.sources,
          },
        ],
        notChecked: [
          L(
            '配偶或伴侣仍持雇佣许可或 Hosting Agreement，以及按家庭团聚政策获批',
            'Your spouse or partner still holding an employment permit or Hosting Agreement, and your grant under the family reunification policy',
          ),
        ],
        assumptions: [
          L(
            '"5 年"按 ISD 家庭团聚 FAQ 第 30 问计"在家庭团聚许可下满 5 年"：配偶、伴侣类的 Stamp 1G（与毕业生计划的 1G 分开），以及这些配偶、伴侣在改发 1G 之前于家庭团聚下所持的 Stamp 3（2024-05-15 通告写明其家庭团聚许可原为 Stamp 3，旧卡可用到下次续期）；其他原因的 Stamp 3 不计；FAQ 写的是在爱尔兰满 5 年，住在北爱尔兰的日子不计。按连续持有计，许可之间有空档时，空档前后能否累加没写，累加后的日期另列（PD-118）。',
            '"5 years" follows ISD’s family reunification FAQ 30, "5 years or more … on a family reunification permission": Stamp 1G as a spouse or partner (apart from graduate programme 1G), and the Stamp 3 these spouses and partners held under family reunification before moving to 1G (the 2024-05-15 notice says their family reunification permission was Stamp 3, with the old card kept until the next renewal); Stamp 3 for other reasons does not count; the FAQ speaks of 5 years in Ireland, so days living in Northern Ireland do not count. It is taken as held without a break; after a gap, whether time on both sides can be added up is not stated, so that date is shown separately (PD-118).',
          ),
          projection,
        ],
        pendingDetails: ['PD-118'],
      });
    } else {
      const months = v.wcattMonths.value;
      // Legal residence in the State: not while living in Northern Ireland.
      // Transition Scheme Stamp 4 runs from the grant letter. Stamp 5 goes by
      // passport stamps or IRP (SRC-097): only a recorded registration date
      // starts the strict count. The 90-day deadline and the under-16
      // exemption (SRC-566 Policy §§11.1–11.2, p14) are no evidence, so
      // without a date the whole permission counts on the wider reading only
      // (PD-463).
      // Each scheme row is judged on its own registration date, its end
      // inferred as for any permission; the strict days are then merged.
      const schemeAge =
        ieFull.naturalisation.temporaryProtection.value.schemeRegistrationAge;
      const registered = flags();
      let preRegistration = false;
      for (const row of permissionValidity(req.permissions)) {
        if (row.kind !== 'stamp4-tpts') continue;
        if (row.registeredOn !== row.from) preRegistration = true;
        if (row.registeredOn && (!row.to || row.registeredOn <= row.to))
          days.mark(
            registered,
            row.registeredOn > row.from ? row.registeredOn : row.from,
            row.to,
          );
      }
      const wcattHeld = holds(WCATT);
      const counts = (i: number) => wcattHeld(i) || registered[i];
      const uncertainWcatt = holds([
        ...WCATT,
        'stamp4-tpts',
        'other',
        'temporary-protection',
      ]);
      // What the wider reading adds, by cause.
      const wcattWider = { zh: [] as string[], en: [] as string[], ids: [] as string[] };
      const widerCause = (zh: string, en: string, id: string) => {
        wcattWider.zh.push(zh);
        wcattWider.en.push(en);
        wcattWider.ids.push(id);
      };
      if (has(['other'])) widerCause('"其他"类许可计入', 'counting "other" permissions', 'PD-114');
      if (has(['temporary-protection'])) widerCause('临时保护计入', 'counting temporary protection', 'PD-460');
      if (preRegistration)
        widerCause('过渡计划 Stamp 4 登记前的日子计入', 'counting the scheme Stamp 4 before registration', 'PD-463');
      // A break in the time that may count for Stamp 5, with such time on
      // both sides, a student permission included (PD-118).
      let seen = false;
      let broken = false;
      let gap = false;
      for (let i = 0; i < days.count && !gap; i++) {
        const held = !ni[i] && uncertainWcatt(i);
        if (held && broken) gap = true;
        else if (held) seen = true;
        else if (seen) broken = true;
      }
      if (gap)
        widerCause('空档前后的居留可以累加', 'adding up residence on both sides of a gap', 'PD-118');
      const sure = days.sums((i) => !ni[i] && counts(i));
      const wide = (i: number) => !ni[i] && uncertainWcatt(i);
      const wideSums = days.sums(wide);
      const verdict = (d: IsoDate): Verdict => {
        const from = addMonths(d, -months);
        if (covered(sure, from, d)) return 'yes';
        // Uncertain permissions in, or time on both sides of a gap added up
        // (PD-114, PD-118).
        return wide(days.index(d)) &&
          days.total(wideSums, days.date(0), addDays(d, -1)) >=
            daysBetween(from, d)
          ? 'maybe'
          : 'no';
      };
      const earliest = firstDate((d) => verdict(d) === 'yes');
      const possible = firstDate((d) => verdict(d) !== 'no');
      const from = addMonths(sim, -months);
      const now = verdict(sim);
      // Applications from outside the State are not accepted (SRC-097
      // application form p1): after a trip under way, from the return day.
      let back = earliest ? days.index(earliest) : 0;
      while (earliest && back < days.count && away[back]) back++;
      const filing = earliest && days.date(back);
      // Nor from people without a residence permission (same page): the
      // return day must pass the same check as applying that day.
      const onReturn = filing && filing !== earliest ? verdict(filing) : 'yes';
      // Pending on the return day: an "other" permission with no gap, or a
      // real gap between permissions.
      const otherOnly =
        !!filing && covered(wideSums, addMonths(filing, -months), filing);
      pathways.push({
        id: 'IE-STAMP4',
        title: L(
          'Stamp 5（without condition as to time）',
          'Stamp 5 (without condition as to time)',
        ),
        ...outcome(earliest, possible),
        summary:
          (earliest === sim
            ? L(
                `模拟日已有连续 ${months} 个月的合法居留。`,
                `You have ${months} months of legal residence without a break on the simulation date.`,
              )
            : earliest
              ? L(
                  `连续 ${months} 个月合法居留的最早日期是 ${earliest}。`,
                  `The earliest date with ${months} months of legal residence without a break is ${earliest}.`,
                )
              : L(
                  `按现有记录，10 年内达不到连续 ${months} 个月的合法居留。`,
                  `With your record you will not have ${months} months of legal residence without a break within 10 years.`,
                )) +
          // No sentence without a named cause.
          (possible && possible !== earliest && wcattWider.ids.length
            ? L(
                `若${wcattWider.zh.join('、')}，最早 ${possible}（${wcattWider.ids.join('、')}）。`,
                ` ${wcattWider.en.join(', or ').replace(/^./, (c) => c.toUpperCase())}, it could be ${possible} (${wcattWider.ids.join(', ')}).`,
              )
            : '') +
          (onReturn === 'maybe' && otherOnly
            ? L(
                `按已录入的出行，你那天在境外；${filing} 回到爱尔兰时持的是"其他"类许可或临时保护，它能否计入 Stamp 5 待确认：若计入，最早 ${filing} 回到爱尔兰后递交（PD-114）。`,
                ` By your recorded trips you are abroad that day, and when you are back on ${filing} you hold an "other" permission or temporary protection, which may or may not count for Stamp 5: if it does, the earliest filing date is ${filing} (PD-114).`,
              )
            : onReturn === 'maybe'
              ? L(
                  `按已录入的出行，你那天在境外；${filing} 回到爱尔兰时许可之间有空档，空档前后能否累加没写：若可累加，最早 ${filing} 回到爱尔兰后递交（PD-118）。`,
                  ` By your recorded trips you are abroad that day, and when you are back on ${filing} there is a gap between your permissions; whether time on both sides can be added up is not stated, but if it can, the earliest filing date is ${filing} (PD-118).`,
                )
              : onReturn === 'no'
                ? L(
                    `按已录入的出行，你那天在境外；${filing} 回到爱尔兰时，按录入的许可已不再连续持有可计入 Stamp 5 的有效许可。ISD 不受理在境外或没有居留许可时递交的申请，本计算不给出递交日期。`,
                    ` By your recorded trips you are abroad that day, and when you are back on ${filing} the permissions you entered no longer give an unbroken permission that counts for Stamp 5; ISD does not accept applications from outside the State or without a residence permission, so this calculator gives no filing date.`,
                  )
                : filing && filing !== earliest
                  ? L(
                      `按已录入的出行，你那天在境外；ISD 不受理在境外递交的申请，最早 ${filing} 回到爱尔兰后递交。`,
                      ` By your recorded trips you are abroad that day; ISD does not accept applications from outside the State, so the earliest filing date is ${filing}, when you are back.`,
                    )
                  : filing
                    ? L(
                        '须在爱尔兰境内、持有效居留许可时递交。',
                        ' You must be in Ireland and hold a residence permission when you apply.',
                      )
                    : '') +
          L(policy, ` ${policy}`),
        checks: [
          {
            text: L(
              `递交前 ${months} 个月（${from} 起）每天都持可计入 Stamp 5 的许可，递交当天仍持有（计入 Stamp 1、1H、1G、3、4、4D、4S；不计 Stamp 0、1A、4 EUFam、ICT 的 Stamp 1、ICT 家属的 1G 与学生许可）`,
              `A permission that counts for Stamp 5 on every day of the ${months} months before applying (from ${from}) and on the application day (Stamp 1, 1H, 1G, 3, 4, 4D and 4S count; Stamp 0, 1A, 4 EUFam, ICT Stamp 1, ICT family 1G and student permissions do not)`,
            ),
            met: now === 'yes' ? true : now === 'maybe' ? undefined : false,
            sources: [
              ...v.wcattMonths.sources,
              {
                srcId: 'SRC-097',
                locator: 'Application form p1',
                url: 'https://www.irishimmigration.ie/wp-content/uploads/2026/02/Without-Conditions-as-to-Time-Stamp-5-editable-23-02-2026.pdf',
              },
            ],
          },
        ],
        notChecked: [
          L(
            '良好品格、没有成为国家负担、遵守以往许可的条件',
            'Good character, not being a burden on the State, and having kept to the conditions of earlier permissions',
          ),
        ],
        assumptions: [
          L(
            `${months} 个月按连续持有计，住在北爱尔兰的日子不算在国家合法居留；许可之间有空档时，空档前后能否累加没写，累加后的日期另列（PD-118）。"其他"类许可与临时保护是否计入待确认（PD-114、PD-460）。`,
            `The ${months} months are taken as held without a break, and days living in Northern Ireland are not legal residence in the State; after a gap, whether residence on both sides can be added up is not stated, so that date is shown separately (PD-118). Whether "other" permissions and temporary protection count is uncertain (PD-114, PD-460).`,
          ),
          ...(preRegistration
            ? [
                L(
                  `临时保护过渡计划的 Stamp 4 自批准信日期起算；Stamp 5 凭护照印章或 IRP 计算居住期，过渡计划的登记期限与未满 ${schemeAge} 岁的登记豁免都不能证明批准信之后的日子可计入。填了 IRP 登记日期的，严格读法自登记日期起计；没填的，整段过渡计划 Stamp 4 只在较宽读法里计入（PD-463）。`,
                  `Stamp 4 under the Temporary Protection Transition Scheme runs from the grant letter. Stamp 5 counts residence by passport stamps or IRP, and neither the scheme’s registration deadline nor the exemption for children under ${schemeAge} shows that the days after the letter count. With an IRP registration date, the strict reading counts from that date; without one, the whole scheme Stamp 4 counts on the wider reading only (PD-463).`,
                ),
              ]
            : []),
          L(
            'ISD 不受理在境外或没有有效居留许可时递交的申请（申请表 p1）：满期那天按已录入的出行在境外的，最早递交日顺延到回到爱尔兰当天，那天还须持有效许可。',
            'ISD does not accept applications from people outside the State or without a residence permission (application form p1): if your recorded trips have you abroad on the date the months are complete, the earliest filing date moves to the day you are back, when you also need a valid permission.',
          ),
          L(
            `"每年在境外不超过 ${v.wcattAbsenceMonths.value} 个月"是获批后 Stamp 5 的居住条件，不用于判断能否申请；申请前的出境是否减少 ${months} 个月没有写，本计算不扣除（PD-117）。`,
            `"No more than ${v.wcattAbsenceMonths.value} months abroad in a year" is a condition of Stamp 5 once granted, not of applying for it; whether trips before applying reduce the ${months} months is not stated, and this calculator does not deduct them (PD-117).`,
          ),
          projection,
        ],
        pendingDetails: [
          ...(has(['other']) ? ['PD-114'] : []),
          ...(has(['temporary-protection']) ? ['PD-460'] : []),
          ...(preRegistration ? ['PD-463'] : []),
          'PD-117',
          'PD-118',
        ],
      });
    }
  }

  return { policyAsOf: ie.asOf, pathways };
}
