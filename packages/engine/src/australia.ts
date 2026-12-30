import {
  auPublicCriteria,
  australia2026_11 as au,
} from '@uk-immigration/policy-data/australia';
import { addDays, addMonths, addYears, daysBetween } from './dates';
import {
  Days,
  HORIZON_YEARS,
  afterYears,
  cardToRenew,
  renewedAfter,
} from './pilot';
import type {
  PilotCheck,
  PilotPathway,
  PilotResult,
  PilotStatus,
} from './pilot';
import { textFor } from './rule';
import type { IsoDate, Locale } from './types';

// Australia pilot (phase 17): dates the Migration Regulations and the
// Citizenship Act fix by time alone. Points-tested entry visas are out of scope.

export const AU_PERMANENT_SUBCLASSES = [
  '189',
  '190',
  '191',
  '186',
  '801',
  '100',
  '155',
  'other-permanent',
] as const;
export const AU_TEMPORARY_SUBCLASSES = [
  '491',
  '494',
  '482',
  '457',
  '485',
  '820',
  '309',
  'bridging-trt',
  'bridging',
  ...auPublicCriteria.visitorNoFurtherStay.value.subclasses,
  'other-temporary',
] as const;

export type AuSubclass =
  | (typeof AU_PERMANENT_SUBCLASSES)[number]
  | (typeof AU_TEMPORARY_SUBCLASSES)[number];

export interface AuVisa {
  subclass: AuSubclass;
  /** First day in effect. */
  from: IsoDate;
  /**
   * Last day in effect, or of the travel facility for a permanent visa with
   * none after it; absent = still in effect.
   */
  to?: IsoDate;
  /** Last day of the original visa when a comparison assumes renewal. */
  originalExpiry?: IsoDate;
  /** Date this visitor visa application was made, rather than when it was granted. */
  visitorApplicationDate?: IsoDate;
  /** Condition 8503 only: general under reg 2.05(4) or (4AB), skilled under (4AA). */
  visitorWaiver?: 'not-waived' | 'waived-general' | 'waived-skilled';
  /** Date of the official waiver approval. */
  visitorWaiverDate?: IsoDate;
  /** Lodgement dates for which the applicant confirmed no waiver was granted. */
  visitorWaiverConfirmedOn?: IsoDate[];
}

/** Left Australia on `departed`, came back on `returned`. */
export interface AuTrip {
  departed: IsoDate;
  returned: IsoDate;
}

export interface AuRequest {
  simulationDate: IsoDate;
  dateOfBirth: IsoDate;
  /** First arrival in Australia; absent = not yet arrived. */
  firstArrival?: IsoDate;
  visas: AuVisa[];
  trips: AuTrip[];
  /**
   * 186 TRT: worked full time in Australia for an approved sponsor, in the
   * visa's occupation, throughout every 457/482 (or related bridging visa)
   * period after arriving, with no unpaid leave.
   */
  sponsoredFullTime?: boolean;
  /**
   * Born in Australia, or an Australian citizen at any time before applying:
   * s22(1)(a) and (b) do not apply (s22(2)).
   */
  citizenshipPartialExemption?: boolean;
  /** Combined 820/801 (onshore) or 309/100 (offshore) partner application. */
  partnerApplication?: {
    lodged: IsoDate;
    stream: 'onshore' | 'offshore';
    /** Long-term partner relationship (reg 1.03) when the application was made. */
    longTermRelationship: boolean;
  };
  /**
   * Hong Kong streams of subclasses 189 and 191: holds a Hong Kong or British
   * National (Overseas) passport, with a 457, 482 or 485 visa granted as the
   * primary applicant (Sch 1 items 1137(4L)(e), (4M), 1139(3)(ca), (3A)).
   */
  hongKong?: {
    /**
     * From this day on, not living, working or studying outside designated
     * regional areas (191.231(2)); absent = not so.
     */
    regionalSince?: IsoDate;
  };
  locale?: Locale;
}

export type AuPathwayId =
  | 'AU-191'
  | 'AU-189-HK'
  | 'AU-191-HK'
  | 'AU-186-TRT'
  | 'AU-PARTNER'
  | 'AU-RRV'
  | 'AU-CITIZENSHIP';

export type AuStatus = PilotStatus;
export type AuCheck = PilotCheck;
export type AuPathway = PilotPathway<AuPathwayId>;
export type AuResult = PilotResult<AuPathwayId>;

const v = au.values;
const PERMANENT = new Set<AuSubclass>(AU_PERMANENT_SUBCLASSES);
// Also the temporary visas taken as renewed on time after the date on them
// (task 278): the holder can be granted another 482 on a new nomination, with
// no limit on how many (SRC-200 Sch 1 item 1240(3), 482.212, 482.511). The
// others count only up to that date:
// - 485: not granted again, except a second one after regional study
//   (485.211(b)–(d), 485.232–485.235);
// - 491, 494: 5 years from grant, to lead to a 191 after 3 (491.511, 494.511,
//   Sch 1 item 1139(3)(c));
// - 600, 601, 651: a visitor's stay (600.215, 600.511, 601.511, 651.511), with
//   no further stay if applied for from 28 November 2026 (SRC-560);
// - bridging visas: until the application behind them is over (010.511,
//   020.511, 030.511);
// - 820, 309: until the 801 or 100 is decided (820.511, 309.511);
// - other-temporary: a mix of visas that no date here builds on. A special
//   purpose visa, which the questionnaire leaves out, ends with the status it
//   comes from (SRC-069 s 33(5)).
const TRT_VISAS = new Set<AuSubclass>(['457', '482']);
// Visas the Hong Kong streams build on (Sch 1 items 1137(4M), 1139(3A)).
const HK_VISAS = new Set<AuSubclass>(['457', '482', '485']);
const BRIDGING = new Set<AuSubclass>(['bridging-trt', 'bridging']);
/** Most days `n` calendar years can span (leap days included). */
const longestYears = (n: number) => n * 365 + Math.ceil(n / 4);
// Permanent visas whose travel facility is 5 years from grant (x.511).
const FIVE_YEAR_FACILITY = new Set<AuSubclass>([
  '189',
  '190',
  '191',
  '186',
  '801',
  '100',
]);

export function evaluateAustralia(req: AuRequest): AuResult {
  return evaluateAustraliaTimeline(req).result;
}

export interface AuCitizenshipResidence {
  atApplication: boolean;
  previousYear: boolean;
}

/**
 * The dates for one filing day. The visas are those held on `answerDate`: the
 * date on the last of them does not end it for a later filing day either.
 */
export function evaluateAustraliaTimeline(
  req: AuRequest,
  answerDate = req.simulationDate,
) {
  const L = textFor(req);
  const sim = req.simulationDate;
  const days = new Days(
    addYears(sim, -v.rrvWindowYears.value),
    addYears(sim, HORIZON_YEARS),
  );
  const flags = () => new Array<boolean>(days.count).fill(false);

  // Departure and return days count as days in Australia (SRC-066; SRC-068
  // p6 text). The SOP p6 example counts the departure day as away (PD-084).
  const away = flags();
  const awayFromDeparture = flags();
  const departing = flags();
  for (const trip of req.trips) {
    days.mark(awayFromDeparture, trip.departed, addDays(trip.returned, -1));
    days.mark(away, addDays(trip.departed, 1), addDays(trip.returned, -1));
    days.mark(departing, trip.departed, trip.departed);
  }
  const arrived = (i: number) =>
    !!req.firstArrival && days.date(i) >= req.firstArrival;
  const present = (i: number) => arrived(i) && !away[i];

  /** In Australia at the end of `d`, from the full trip history. */
  const inAustraliaAtEnd = (d: IsoDate) =>
    !!req.firstArrival &&
    d >= req.firstArrival &&
    !req.trips.some((trip) => trip.departed <= d && d < trip.returned);

  // With dates only, a visa starting on a departure day may have come after
  // leaving: it is taken to start once you have left, and the visa it
  // replaces is held while you are still in Australia that day.
  const departsOn = (d: IsoDate) =>
    req.trips.some((trip) => trip.departed === d);
  // Migration Act s82(2)–(3): a later substantive visa ends a substantive
  // visa, and any later visa ends a bridging visa (visas starting the same
  // day are taken in the order entered).
  const sorted = [...req.visas].sort((a, b) => (a.from < b.from ? -1 : 1));
  // The date on the last visa is not when the stay ends: a 457 or 482 is
  // renewed, and a permanent visa stays in effect in Australia. For a
  // permanent visa with none after it, the date may also have passed.
  const latest = sorted.at(-1);
  const passed =
    latest?.to && latest.to < answerDate && PERMANENT.has(latest.subclass)
      ? latest.to
      : undefined;
  const card = passed
    ? latest
    : cardToRenew(
        req.visas,
        answerDate,
        ({ subclass }) => TRT_VISAS.has(subclass) || PERMANENT.has(subclass),
      );
  const visas = sorted.map((x, n) => {
    const next = sorted
      .slice(n + 1)
      .find((o) => BRIDGING.has(x.subclass) || !BRIDGING.has(o.subclass));
    const replaced =
      next && (departsOn(next.from) ? next.from : addDays(next.from, -1));
    // Replaced only if still in effect when the next visa starts.
    const isReplaced = !!next && (!x.to || next.from <= x.to);
    const entered = x === card && !isReplaced ? x.to : undefined;
    const isPermanent = PERMANENT.has(x.subclass);
    // The last day of a permanent visa's travel facility: the date entered on
    // the last visa, within the 5 years from grant of those that have them.
    const fiveYears = FIVE_YEAR_FACILITY.has(x.subclass)
      ? afterYears(x.from, v.travelFacilityYears.value)
      : undefined;
    const facility =
      isPermanent && entered && (!fiveYears || entered <= fiveYears)
        ? entered
        : fiveYears && addDays(fiveYears, -1);
    const to = isReplaced ? replaced : entered ? undefined : x.to;
    const row = {
      ...x,
      to,
      replacedBy: isReplaced ? next : undefined,
      left: undefined as IsoDate | undefined,
      // The date on that last visa: a 457 or 482 is renewed after it, and a
      // permanent visa stays in effect.
      expiry: isPermanent ? undefined : entered,
      travelUntil: isPermanent && entered ? facility : undefined,
    };
    if (!facility) return row;
    // s82(5)–(6): it ends the visa if you are outside Australia when it runs
    // out without a new visa having started, or when you leave after it.
    if (
      !inAustraliaAtEnd(facility) &&
      (!next || next.from > facility) &&
      (!x.to || x.to >= facility)
    )
      return { ...row, to: facility, replacedBy: undefined };
    const left = req.trips
      .map((trip) => trip.departed)
      .filter((d) => d > facility)
      .sort()[0];
    if (left && (!to || left <= to))
      return { ...row, to: left, replacedBy: undefined, left };
    return row;
  });
  // Each kind of visa held on a day, and held from before the day (so also
  // while still in Australia when leaving that day).
  const held = () => ({ on: flags(), before: flags() });
  const permanent = held();
  const temporary = held();
  const visa = held();
  const trtVisa = held();
  const mark = ({ on, before }: ReturnType<typeof held>, x: AuVisa) => {
    days.mark(on, x.from, x.to);
    if (!x.to || x.to > x.from) days.mark(before, addDays(x.from, 1), x.to);
  };
  // Days with a moment when you were outside Australia without a permanent
  // visa: the day one ended on leaving (s82(6)), and the first day of one
  // that started while you were abroad (after leaving, while away or before
  // returning) without directly replacing your previous permanent visa.
  const gap = flags();
  let lastSubstantive: AuSubclass | undefined;
  visas.forEach((x, n) => {
    mark(visa, x);
    mark(PERMANENT.has(x.subclass) ? permanent : temporary, x);
    if (x.left) days.mark(gap, x.left, x.left);
    // A permanent visa replaced after leaving by a temporary one.
    if (
      PERMANENT.has(x.subclass) &&
      x.replacedBy &&
      !PERMANENT.has(x.replacedBy.subclass) &&
      x.to === x.replacedBy.from
    )
      days.mark(gap, x.to, x.to);
    const previous = visas
      .slice(0, n)
      .filter((p) => PERMANENT.has(p.subclass))
      .at(-1);
    const abroad =
      !inAustraliaAtEnd(x.from) ||
      req.trips.some((trip) => trip.returned === x.from);
    if (
      PERMANENT.has(x.subclass) &&
      !!req.firstArrival &&
      x.from > req.firstArrival &&
      abroad &&
      previous?.replacedBy !== sorted[n]
    )
      days.mark(gap, x.from, x.from);
    // 186.226(1)(d): a bridging visa for a 457, 482, 186 or 187 application
    // counts when the last substantive visa was a 457 or 482.
    if (
      TRT_VISAS.has(x.subclass) ||
      (x.subclass === 'bridging-trt' &&
        lastSubstantive &&
        TRT_VISAS.has(lastSubstantive))
    )
      mark(trtVisa, x);
    if (!BRIDGING.has(x.subclass)) lastSubstantive = x.subclass;
  });
  /** Held while in Australia on day `i` (on a departure day, before leaving). */
  const beforeLeaving = ({ on, before }: ReturnType<typeof held>, i: number) =>
    departing[i] ? before[i] : on[i];
  // Citizenship Act s5(1)(a)–(b): outside Australia, a permanent visa makes
  // you a permanent resident only if you held one when you last left.
  const resident = flags();
  let leftAsResident = arrived(0) && permanent.on[0];
  const today = days.index(sim);
  let permanentAtApplication = false;
  for (let i = 0; i < days.count; i++) {
    const inAustralia = present(i);
    if (inAustralia) leftAsResident = beforeLeaving(permanent, i);
    const holdsPR = leftAsResident && (inAustralia || permanent.on[i]);
    resident[i] = holdsPR && !gap[i];
    if (i === today) permanentAtApplication = holdsPR;
  }
  const sums = {
    // 155.212(2)(b): days also on a temporary or bridging visa do not count.
    rrv: days.sums(
      (i) =>
        beforeLeaving(permanent, i) &&
        !beforeLeaving(temporary, i) &&
        present(i),
    ),
    unlawful: days.sums((i) => present(i) && !beforeLeaving(visa, i)),
    notResident: days.sums((i) => !resident[i]),
    away: days.sums((i) => away[i]),
    awayFromDeparture: days.sums((i) => awayFromDeparture[i]),
  };
  /** Continuous runs of flagged days, as [first, last] dates. */
  const runs = (flag: (i: number) => boolean) => {
    const list: [IsoDate, IsoDate][] = [];
    for (let i = 0; i < days.count; i++) {
      if (!flag(i)) continue;
      const first = i;
      while (i + 1 < days.count && flag(i + 1)) i++;
      list.push([days.date(first), days.date(i)]);
    }
    return list;
  };

  /** First date from the simulation date on which `ok` holds. */
  const firstDate = (ok: (d: IsoDate) => boolean): IsoDate | undefined => {
    for (let i = days.index(sim); i < days.count; i++) {
      const d = days.date(i);
      if (ok(d)) return d;
    }
    return undefined;
  };

  const projection = L(
    '最早日期假设模拟日之后一直在澳（已录入的未来出境除外），签证按录入的起止日。',
    'Projected dates assume you stay in Australia after the simulation date (apart from trips you entered) and that each visa runs for the dates entered.',
  );
  // What that assumes about the date on the last visa.
  const expiry = visas.find((x) => x.expiry)?.expiry;
  const renewal = expiry ? renewedAfter(L, expiry) : '';
  const travelUntil = visas.find((x) => x.travelUntil)?.travelUntil;
  const travelFacility = travelUntil
    ? L(
        `永久签证的旅行便利到期（${travelUntil}）不影响在澳大利亚境内的永久居民身份，之后仍按持有这份签证推算；到期时在境外，或到期后离境的，按签证从那时起终止（s82(5)–(6)），除非另填了新的永久签证。`,
        ` The end of your permanent visa’s travel facility (${travelUntil}) does not affect your permanent resident status in Australia, so the visa is taken as still held after it. If you are outside Australia then, or leave after it, the visa is taken to end at that point (s82(5)–(6)) unless you entered a new permanent visa.`,
      ) +
      (passed
        ? L(
            '签证已被取消或已放弃的不适用。',
            ' This does not apply if the visa was cancelled or given up.',
          )
        : '')
    : '';

  const pathways: AuPathway[] = [];
  const statusOf = (earliest?: IsoDate): AuStatus =>
    !earliest ? 'NOT_MET' : earliest === sim ? 'MET' : 'FUTURE';

  const permanentNow = visas
    .filter((x) => PERMANENT.has(x.subclass) && x.from <= sim)
    .filter((x) => !x.to || x.to >= sim);
  const alreadyPermanent = L(
    '模拟日已持永久签证，不需要这条转永居路径。',
    'You already hold a permanent visa on the simulation date, so this pathway is not needed.',
  );

  // ---------- Subclass 191 ----------
  {
    const title = L(
      '191 永居（地区临时签证转永居）',
      'Subclass 191 permanent residence (from a regional provisional visa)',
    );
    const current = visas
      .filter(
        (x) => (x.subclass === '491' || x.subclass === '494') && x.from <= sim,
      )
      .filter((x) => !x.to || x.to >= sim)
      .at(-1);
    const notChecked = [
      L(
        '遵守签证条件，包括地区居住与工作的条件 8579（191.221）',
        'Complying with your visa conditions, including condition 8579 on living and working in regional areas (191.221)',
      ),
      L(
        '3 个相关财年的 ATO 税务评估通知；没有最低收入要求（191.222；SRC-063）',
        'ATO notices of assessment for 3 relevant income years; there is no minimum income (191.222; SRC-063)',
      ),
      L(
        '健康、品格等公共利益条件',
        'Health, character and other public interest criteria',
      ),
    ];
    if (!current || permanentNow.length) {
      pathways.push({
        id: 'AU-191',
        title,
        status: 'NOT_APPLICABLE',
        summary: permanentNow.length
          ? alreadyPermanent
          : L(
              '模拟日没有持有 491 或 494 签证。',
              'You do not hold a subclass 491 or 494 visa on the simulation date.',
            ),
        checks: [],
        notChecked,
        assumptions: [],
      });
    } else {
      const due = afterYears(current.from, v.regionalProvisionalYears.value);
      const reachable = !current.to || current.to >= due;
      const earliest = reachable ? (due > sim ? due : sim) : undefined;
      pathways.push({
        id: 'AU-191',
        title,
        status: statusOf(earliest),
        earliestDate: earliest,
        summary: reachable
          ? L(
              `持当前 ${current.subclass} 签证满 3 年的日期是 ${due}，届时须仍持有该签证。`,
              `You will have held your current subclass ${current.subclass} visa for 3 years on ${due}; you must still hold it then.`,
            )
          : L(
              `当前 ${current.subclass} 签证在 ${current.to} 到期，早于持满 3 年的 ${due}。`,
              `Your current subclass ${current.subclass} visa ends on ${current.to}, before you would have held it for 3 years on ${due}.`,
            ),
        checks: [
          {
            text: L(
              `已持有当前 ${current.subclass} 签证满 3 年（${due} 满）`,
              `Held the current subclass ${current.subclass} visa for 3 years (on ${due})`,
            ),
            met: sim >= due,
            sources: v.regionalProvisionalYears.sources,
          },
        ],
        notChecked,
        assumptions: [],
      });
    }
  }

  // ---------- Hong Kong streams of subclasses 189 and 191 ----------
  if (req.hongKong) {
    const current = visas
      .filter((x) => HK_VISAS.has(x.subclass) && x.from <= sim)
      .filter((x) => !x.to || x.to >= sim)
      .at(-1);
    const streams = [
      {
        id: 'AU-189-HK' as const,
        title: L(
          '189 永居（香港类别）',
          'Subclass 189 permanent residence (Hong Kong stream)',
        ),
        years: v.hongKongIndependentYears,
        regional: undefined as { since?: IsoDate } | undefined,
        residenceSource: { srcId: 'SRC-062', locator: '189.242' },
        conditionsSource: '189.241',
      },
      {
        id: 'AU-191-HK' as const,
        title: L(
          '191 永居（香港地区类别）',
          'Subclass 191 permanent residence (Hong Kong (Regional) stream)',
        ),
        years: v.hongKongRegionalYears,
        regional: { since: req.hongKong.regionalSince },
        residenceSource: { srcId: 'SRC-062', locator: '191.232' },
        conditionsSource: '191.231(1)',
      },
    ];
    for (const s of streams) {
      const n = s.years.value;
      const notChecked = [
        L(
          `遵守所持签证的条件（${s.conditionsSource}）`,
          `Complying with the conditions of your visa (${s.conditionsSource})`,
        ),
        L(
          '健康、品格等公共利益条件；递交时的英语水平与第二期签证费',
          'Health, character and other public interest criteria; English and the second instalment of the visa charge',
        ),
      ];
      const assumptions = [
        L(
          '你已确认持香港特区或 BN(O) 护照，且当前这份 457／482／485 签证是作为主申请人获批、自生效起准许停留 5 年的签证（2020-07-09 起获批的；更早获批的须不准许在 2025-07-08 之后停留，Sch 1 item 1137(4M)(c)、1139(3A)(c)）；本计算不核对。',
          'You have confirmed that you hold a Hong Kong or BN(O) passport and that your current 457, 482 or 485 visa was granted to you as the primary applicant and allows a 5-year stay from when it came into effect (granted from 9 July 2020; one granted earlier must not allow a stay after 8 July 2025, Sch 1 items 1137(4M)(c), 1139(3A)(c)); this calculator does not check it.',
        ),
        L(
          `这份签证最晚在生效后 ${v.hongKongVisaYears.value} 年到期；${v.hongKongNewVisaFrom.value} 前生效的旧签证最晚到 ${v.hongKongOldVisaUntil.value}（Sch 1 item 1137(4M)(c)、1139(3A)(c)，以生效日代替获批日）。到期日留空或被后续签证取代的也按此计；递交时须仍持有这份签证。`,
          `This visa ends ${v.hongKongVisaYears.value} years after it came into effect at the latest; one in effect before ${v.hongKongNewVisaFrom.value} ends by ${v.hongKongOldVisaUntil.value} (Sch 1 items 1137(4M)(c), 1139(3A)(c), taking the first day in effect for the grant date). This also applies when no end date is entered or a later visa replaces it; you must still hold it when applying.`,
        ),
        L(
          `"连续通常居住"法规没有定义：从首次入境起算，年限内有出境记录的输出 UNKNOWN，摘要给出不计出境时的日期（PD-108）。`,
          `"Usually resident for a continuous period" is not defined: it is counted from your first arrival, and any trip in those years makes the result unknown, with the date ignoring trips in the summary (PD-108).`,
        ),
        projection,
      ];
      if (permanentNow.length || !current) {
        pathways.push({
          id: s.id,
          title: s.title,
          status: 'NOT_APPLICABLE',
          summary: permanentNow.length
            ? alreadyPermanent
            : L(
                '模拟日没有持有 457、482 或 485 签证。',
                'You do not hold a subclass 457, 482 or 485 visa on the simulation date.',
              ),
          checks: [],
          notChecked,
          assumptions: [],
        });
        continue;
      }
      // Held the current visa for the years, and still hold it then. The
      // confirmed 5-year stay ends it at the latest.
      const heldDue = afterYears(current.from, n);
      // Granted from 9 July 2020: 5 years; earlier: to 8 July 2025 at most
      // (the first day in effect stands for the grant date).
      const cap =
        current.from >= v.hongKongNewVisaFrom.value
          ? addDays(afterYears(current.from, v.hongKongVisaYears.value), -1)
          : v.hongKongOldVisaUntil.value;
      // The stream builds on this very visa, so one renewed after it does not
      // count (Sch 1 items 1137(4L)(e), 1139(3)(ca)).
      const to = current.expiry ?? current.to;
      let end = to && to < cap ? to : cap;
      if (current.originalExpiry && current.originalExpiry < end)
        end = current.originalExpiry;
      const holding = (d: IsoDate) => d >= heldDue && end >= d;
      // Usually resident in Australia throughout the years before applying.
      const resident = (d: IsoDate) =>
        !!req.firstArrival && req.firstArrival <= addYears(d, -n);
      const tripsIn = (d: IsoDate) =>
        req.trips.filter(
          (t) => t.departed <= addDays(d, -1) && t.returned >= addYears(d, -n),
        );
      // 191: no time outside designated regional areas in the years before.
      const since = s.regional?.since;
      const regionalOk = (d: IsoDate) =>
        !s.regional || (!!since && since <= addYears(d, -n));
      const noRegion = !!s.regional && !since;
      const earliest = noRegion
        ? undefined
        : firstDate(
            (d) =>
              d >= v.hongKongStreamsFrom.value &&
              holding(d) &&
              resident(d) &&
              regionalOk(d),
          );
      const unsure = !!earliest && tripsIn(earliest).length > 0;
      const trips = earliest ? tripsIn(earliest) : [];
      pathways.push({
        id: s.id,
        title: s.title,
        status: unsure ? 'UNKNOWN' : statusOf(earliest),
        earliestDate: unsure ? undefined : earliest,
        summary: noRegion
          ? L(
              `191 香港地区类别要求递交前 ${n} 年没有在非指定地区居住、工作或学习（191.231(2)）；没有填写从哪天起只在指定地区，按不符合处理。不符合的可看 189 香港类别。`,
              `The Hong Kong (Regional) stream needs you not to have lived, worked or studied outside designated regional areas in the ${n} years before applying (191.231(2)); with no date from which you have been only in those areas, it is taken as not met. Otherwise see the subclass 189 Hong Kong stream.`,
            )
          : earliest
            ? (unsure
                ? L(
                    `不计出境时，持签证与居住满 ${n} 年的候选递交日是 ${earliest}。`,
                    `Ignoring trips, the candidate application date with ${n} years of holding the visa and living in Australia is ${earliest}.`,
                  )
                : earliest === sim
                  ? L(
                      `模拟日已满足香港类别的时间条件。`,
                      'You meet the time requirements for the Hong Kong stream on the simulation date.',
                    )
                  : L(
                      `满足香港类别时间条件的最早递交日是 ${earliest}，届时须仍持有当前 ${current.subclass} 签证${s.regional ? '，并一直只在指定地区' : ''}。`,
                      `The earliest application date that meets the time requirements for the Hong Kong stream is ${earliest}; you must still hold your current subclass ${current.subclass} visa then${s.regional ? ' and stay only in designated regional areas' : ''}.`,
                    )) +
              (unsure
                ? L(
                    `这 ${n} 年里有 ${trips.length} 次出境，法规没有说多少出境仍算"连续通常居住"（PD-108）。`,
                    ` You have ${trips.length} trips abroad in those years; the rules do not say how much time away still counts as usually resident (PD-108).`,
                  )
                : '')
            : end < heldDue
              ? L(
                  `当前 ${current.subclass} 签证在 ${end} 到期，早于持满 ${n} 年的 ${heldDue}。`,
                  `Your current subclass ${current.subclass} visa ends on ${end}, before you would have held it for ${n} years on ${heldDue}.`,
                )
              : L(
                  `按现有记录，10 年内达不到 ${n} 年的持签与居住要求。`,
                  `With your record you will not meet the ${n}-year visa and residence requirements within 10 years.`,
                ),
        checks: [
          {
            text:
              current.originalExpiry && sim > current.originalExpiry
                ? L(
                    `原签证已于 ${current.originalExpiry} 到期，香港类别要求递交时仍持有用来计算持签年限的同一份签证。`,
                    `The original visa expired on ${current.originalExpiry}, and the Hong Kong stream requires you to still hold the same visa when you apply.`,
                  )
                : L(
                    `持当前 ${current.subclass} 签证满 ${n} 年（${heldDue}），递交时仍持有`,
                    `Held your current subclass ${current.subclass} visa for ${n} years (on ${heldDue}) and still hold it when applying`,
                  ),
            met: holding(sim),
            sources: s.years.sources.filter((x) => x.locator.startsWith('Sch')),
          },
          {
            text: L(
              `递交前 ${n} 年一直通常居住在澳洲`,
              `Usually resident in Australia throughout the ${n} years before applying`,
            ),
            met: !resident(sim)
              ? false
              : tripsIn(sim).length
                ? undefined
                : true,
            sources: [s.residenceSource],
          },
          ...(!s.regional
            ? []
            : [
                {
                  text: L(
                    `递交前 ${n} 年没有在非指定地区居住、工作或学习${since ? `（自 ${since} 起只在指定地区）` : ''}`,
                    `Not living, working or studying outside designated regional areas in the ${n} years before applying${since ? ` (only in those areas since ${since})` : ''}`,
                  ),
                  met: regionalOk(sim),
                  sources: [{ srcId: 'SRC-062', locator: '191.231(2)' }],
                },
              ]),
        ],
        notChecked,
        assumptions,
        ...(unsure ? { pendingDetails: ['PD-108'] } : {}),
      });
    }
  }

  // ---------- Subclass 186 Temporary Residence Transition ----------
  {
    const title = L(
      '186 雇主担保永居（临时居民过渡类别）',
      'Subclass 186 Temporary Residence Transition stream',
    );
    const notChecked = [
      L(
        '须是 457／482 的主签证持有人（SRC-064）',
        'Being the primary holder of the 457 or 482 visa (SRC-064)',
      ),
      L(
        '雇主提名已获批，并在获批后 6 个月内递交（186.223）',
        'An approved nomination, with the application made within 6 months of approval (186.223)',
      ),
      L('Competent English（186.222）', 'Competent English (186.222)'),
      L(
        '健康、品格等公共利益条件',
        'Health, character and other public interest criteria',
      ),
    ];
    const birthday45 = afterYears(req.dateOfBirth, v.trtMaxAge.value);
    const longest = longestYears(v.trtHeldYears.value);
    const trtRuns = runs((i) => trtVisa.on[i]);
    const workRuns = runs((i) => beforeLeaving(trtVisa, i) && present(i));
    // PD-085: one continuous period of 2 calendar years in the window meets
    // it; separate periods need the most days 2 years can have.
    const total = (d: IsoDate, list: [IsoDate, IsoDate][]) => {
      const from = addYears(d, -v.trtWindowYears.value);
      const to = addDays(d, -1);
      let count = 0;
      let whole = false;
      for (const [a, b] of list) {
        const first = a > from ? a : from;
        const last = b < to ? b : to;
        if (first > last) continue;
        count += daysBetween(first, last) + 1;
        if (afterYears(first, v.trtHeldYears.value) <= addDays(last, 1))
          whole = true;
      }
      return { days: count, met: whole || count >= longest };
    };
    const holds = (d: IsoDate) => trtVisa.on[days.index(d)];
    const ready = (d: IsoDate, work: boolean) =>
      holds(d) && total(d, trtRuns).met && (!work || total(d, workRuns).met);
    const work = !!req.sponsoredFullTime;
    if (
      !trtVisa.on.slice(days.index(sim)).some(Boolean) ||
      permanentNow.length
    ) {
      pathways.push({
        id: 'AU-186-TRT',
        title,
        status: 'NOT_APPLICABLE',
        summary: permanentNow.length
          ? alreadyPermanent
          : L(
              '模拟日及之后没有 457、482 签证或相关的 bridging visa。',
              'You have no subclass 457 or 482 visa, or a related bridging visa, on or after the simulation date.',
            ),
        checks: [],
        notChecked,
        assumptions: [],
      });
    } else {
      const reached = firstDate((d) => ready(d, work));
      const visaReached = work ? firstDate((d) => ready(d, false)) : reached;
      const earliest = reached && reached < birthday45 ? reached : undefined;
      const status: AuStatus = !earliest
        ? 'NOT_MET'
        : !work
          ? 'UNKNOWN'
          : statusOf(earliest);
      const summary = !visaReached
        ? L(
            '按录入的签证，达不到申请时持 457／482（或相关 bridging visa）且 3 年内合计满 2 年。',
            'With the visas entered, you will not both hold a 457/482 (or related bridging) visa when applying and have a total of 2 years on one within 3 years.',
          )
        : !reached
          ? L(
              `持签条件在 ${visaReached} 满足，但入境后在澳全职受雇，3 年内达不到 2 年。`,
              `The visa requirements are met on ${visaReached}, but you will not have 2 years of full-time work in Australia after arriving within 3 years.`,
            )
          : !earliest
            ? L(
                `${work ? '时间条件' : '持签时长'}到 ${reached} 才满足，届时已满 45 岁（${birthday45}）；只有文书列明的豁免类别可以申请。`,
                `The ${work ? 'time' : 'visa'} requirements are only met on ${reached}, after you turn 45 on ${birthday45}; only exempt classes in a legislative instrument can apply.`,
              )
            : !work
              ? L(
                  `持签条件在 ${earliest} 满足；你没有确认一直全职为担保雇主工作，全职受雇满 2 年（186.227）须另算，本页没有给出最早日期。`,
                  `The visa requirements are met on ${earliest}; you have not confirmed full-time work for your sponsor throughout, so count your 2 years of full-time sponsored work (186.227) separately. No earliest date is given.`,
                )
              : earliest === sim
                ? L(
                    `模拟日已满足持签与全职受雇的时间条件；须在 ${birthday45} 满 45 岁之前递交。`,
                    `You meet the visa and full-time work time requirements on the simulation date; apply before you turn 45 on ${birthday45}.`,
                  )
                : L(
                    `满足持签与全职受雇时间条件的最早日期是 ${earliest}；须在 ${birthday45} 满 45 岁之前递交。`,
                    `The earliest date meeting the visa and full-time work time requirements is ${earliest}; apply before you turn 45 on ${birthday45}.`,
                  );
      const held = total(sim, trtRuns);
      const worked = total(sim, workRuns);
      pathways.push({
        id: 'AU-186-TRT',
        title,
        status,
        earliestDate: work ? earliest : undefined,
        summary,
        checks: [
          {
            text: L(
              `前 3 年持 457／482（含相关 bridging visa）合计 ${held.days} 天（需连续满 2 年，或分段合计 ${longest} 天）`,
              `${held.days} days on a 457/482 (or related bridging) visa in the past 3 years (2 continuous years, or ${longest} days in separate periods)`,
            ),
            met: held.met,
            sources: [
              ...v.trtHeldYears.sources,
              { srcId: 'SRC-069', locator: 's82(2)–(3)' },
            ],
          },
          {
            text: work
              ? L(
                  `前 3 年在澳全职受雇于担保雇主 ${worked.days} 天（按你的回答，出境期间不计，同上计法）`,
                  `${worked.days} days of full-time sponsored work in Australia in the past 3 years (your answer, without time outside Australia, counted the same way)`,
                )
              : L(
                  '全职受雇于担保雇主满 2 年：你没有确认，本页未计算',
                  '2 years of full-time sponsored work: not confirmed, so not counted here',
                ),
            met: work ? worked.met : undefined,
            sources: [
              { srcId: 'SRC-062', locator: '186.227(1)' },
              v.trtHeldYears.sources[2],
            ],
          },
          {
            text: L(
              '递交时持 457／482 或相关 bridging visa',
              'Holding a 457/482 or related bridging visa when applying',
            ),
            met: holds(sim),
            sources: [
              { srcId: 'SRC-064', locator: 'Eligibility → Have this visa' },
            ],
          },
          {
            text: L(
              `申请时未满 45 岁（${birthday45} 满 45 岁）`,
              `Under 45 when applying (you turn 45 on ${birthday45})`,
            ),
            met: sim < birthday45,
            sources: v.trtMaxAge.sources,
          },
        ],
        notChecked,
        assumptions: [
          L(
            '"合计 2 年"：窗口内连续一段满 2 个日历年即可；分成多段时按 2 年最多的天数（731 天）计，门槛最多比按 730 天多一天，若那天已不持合格签证，日期会更晚（PD-085）。',
            '"A total of 2 years": one continuous period of 2 calendar years in the window is enough; separate periods are counted against the most days 2 years can have (731), at most one day more than 730, though the date moves further if you no longer hold a qualifying visa that day (PD-085).',
          ),
          L(
            '全职受雇只计入境后在澳的日子；出境期间（包括可能计入的境外带薪假）一律不计。',
            'Full-time work counts only days in Australia after you arrived; time outside Australia, including paid leave that might count, is left out.',
          ),
          L(
            '"相关 bridging visa" 指因申请 457、482、186 或 187 而获发、且上一份实质签证是 457／482 的 bridging visa（186.226(1)(d)）。',
            'A "related bridging visa" is one granted for a 457, 482, 186 or 187 application when your last substantive visa was a 457 or 482 (186.226(1)(d)).',
          ),
          projection + renewal,
        ],
        pendingDetails: ['PD-085'],
      });
    }
  }

  // ---------- Partner visa permanent stage ----------
  {
    const title = L(
      '伴侣签永久阶段（801／100）',
      'Partner visa permanent stage (subclass 801 or 100)',
    );
    const p = req.partnerApplication;
    if (!p || permanentNow.length) {
      pathways.push({
        id: 'AU-PARTNER',
        title,
        status: 'NOT_APPLICABLE',
        summary: permanentNow.length
          ? alreadyPermanent
          : L(
              '没有录入伴侣签申请。',
              'You have not entered a partner visa application.',
            ),
        checks: [],
        notChecked: [],
        assumptions: [],
      });
    } else {
      const temporary = p.stream === 'onshore' ? '820' : '309';
      const permanentVisa = p.stream === 'onshore' ? '801' : '100';
      const due = p.longTermRelationship
        ? p.lodged
        : afterYears(p.lodged, v.partnerWaitYears.value);
      const earliest = due > sim ? due : sim;
      pathways.push({
        id: 'AU-PARTNER',
        title,
        status: statusOf(earliest),
        earliestDate: earliest,
        summary: p.longTermRelationship
          ? L(
              `递交时已是长期伴侣关系，${permanentVisa} 不受递交满 2 年的限制。`,
              `You were in a long-term partner relationship when you applied, so the 2-year wait for the ${permanentVisa} does not apply.`,
            )
          : L(
              `${permanentVisa} 永久阶段自 ${due}（递交满 2 年）起评估；移民局也可能更早拒签，或因特殊情形更早批准。`,
              `The ${permanentVisa} permanent stage is assessed from ${due}, 2 years after you applied; the department can refuse earlier, or approve earlier in special circumstances.`,
            ),
        checks: [
          {
            text: p.longTermRelationship
              ? L(
                  '递交时已是长期伴侣关系：以配偶或事实伴侣身份满 3 年；有双方共同的受抚养子女（不含继子女）时满 2 年',
                  'A long-term partner relationship when applying: 3 years as spouses or de facto partners, or 2 years with a dependent child of you both (not a step-child)',
                )
              : L(
                  `递交满 2 年（${due} 满）`,
                  `2 years since you applied (on ${due})`,
                ),
            met: sim >= due,
            sources: v.partnerWaitYears.sources,
          },
        ],
        notChecked: [
          L(
            `届时仍持 ${temporary} 签证，仍与担保伴侣保持关系并受其担保`,
            `Still holding the ${temporary} visa, still in the relationship and sponsored by your partner`,
          ),
          ...(p.stream === 'offshore'
            ? [
                L(
                  '担保伴侣持有或曾持有永久人道签证，且获签前你们已是配偶或事实伴侣、并已告知移民局时，也不受 2 年限制（100.221(6)）',
                  'The 2-year wait also does not apply if your sponsoring partner holds or held a permanent humanitarian visa and, before it was granted, you were already spouses or de facto partners and the department was told (100.221(6))',
                ),
              ]
            : []),
          L(
            '健康、品格等公共利益条件',
            'Health, character and other public interest criteria',
          ),
        ],
        assumptions: [],
      });
    }
  }

  // ---------- Resident Return visa ----------
  {
    const title = L(
      '回头签 RRV（155，5 年旅行便利）',
      'Resident Return visa (subclass 155, 5-year travel facility)',
    );
    const notChecked = [
      L(
        '不满 2 年时按与澳洲的实质联系申请（155.212(3)、(3A)），最多给 1 年旅行便利',
        'Applying on substantial ties instead (155.212(3), (3A)), which gives at most a 1-year travel facility',
      ),
      L(
        '前永久居民、前公民申请 RRV（155.211(b)–(c)）',
        'RRV applications by former permanent residents or former citizens (155.211(b)–(c))',
      ),
      L('公共利益条件 4021', 'Public interest criterion 4021'),
    ];
    if (!permanentNow.length) {
      pathways.push({
        id: 'AU-RRV',
        title,
        status: 'NOT_APPLICABLE',
        summary: L(
          '模拟日没有持有永久签证。',
          'You do not hold a permanent visa on the simulation date.',
        ),
        checks: [],
        notChecked,
        assumptions: [],
      });
    } else {
      const inAustralia = (d: IsoDate) =>
        days.total(
          sums.rrv,
          addYears(d, -v.rrvWindowYears.value),
          addDays(d, -1),
        );
      const earliest = firstDate(
        (d) =>
          permanent.on[days.index(d)] &&
          inAustralia(d) >= v.rrvPresenceDays.value,
      );
      const latest = permanentNow[permanentNow.length - 1];
      const facility = !FIVE_YEAR_FACILITY.has(latest.subclass)
        ? L(
            '当前永久签证的旅行便利期以签证通知或 VEVO 为准（RRV 取决于获批时符合的条件，155.511）；',
            'Check the travel facility on your current permanent visa in your grant notice or VEVO (for an RRV it depends on the criteria it was granted under, 155.511).',
          )
        : L(
            `当前永久签证的旅行便利自 ${latest.from} 起 5 年，约到 ${addYears(latest.from, v.travelFacilityYears.value)}（以签证通知或 VEVO 为准）；`,
            `The travel facility on your current permanent visa runs 5 years from ${latest.from}, to about ${addYears(latest.from, v.travelFacilityYears.value)} (check your grant notice or VEVO).`,
          );
      pathways.push({
        id: 'AU-RRV',
        title,
        status: statusOf(earliest),
        earliestDate: earliest,
        summary:
          facility +
          L(
            '此后出境，须持 RRV 才能以永久居民身份返澳。' +
              (earliest === sim
                ? '前 5 年内已以永久签证持有人身份在澳满 730 天。'
                : earliest
                  ? `5 年内在澳满 730 天的最早递交日是 ${earliest}。`
                  : '按现有记录达不到 5 年内在澳 730 天。'),
            ' After that you need an RRV to come back as a permanent resident.' +
              (earliest === sim
                ? ' You already have 730 days in Australia as a permanent visa holder in the past 5 years.'
                : earliest
                  ? ` The earliest application date with 730 days in Australia in 5 years is ${earliest}.`
                  : ' With your record you will not reach 730 days in Australia in 5 years.'),
          ),
        checks: [
          {
            text: L(
              `前 5 年以永久签证持有人身份在澳 ${inAustralia(sim)} 天（需 730 天）`,
              `${inAustralia(sim)} days in Australia as a permanent visa holder in the past 5 years (730 needed)`,
            ),
            met: inAustralia(sim) >= v.rrvPresenceDays.value,
            sources: [
              ...v.rrvPresenceDays.sources,
              { srcId: 'SRC-069', locator: 's82(2)–(6)' },
            ],
          },
        ],
        notChecked,
        assumptions: [
          L(
            '入境日与出境日都计为在澳（SRC-066）。同时持有 bridging visa 等临时签证的日子不计（155.212(2)(b)）；较早的临时实质签证在永久签证生效时已终止（s82(2)）。',
            'Arrival and departure days both count as days in Australia (SRC-066). Days when you also held a bridging or other temporary visa do not count (155.212(2)(b)); an earlier temporary substantive visa ends when a permanent visa comes into effect (s82(2)).',
          ),
          L(
            '出境当天生效的签证视为离境后才生效；在旅行便利期满后离境的当天递交，按离境前递交计。',
            'A visa starting on a departure day is taken to start after you left; applying on the day you leave after the travel facility ends is taken to be before leaving.',
          ),
          projection + travelFacility,
        ],
      });
    }
  }

  // ---------- Citizenship by conferral ----------
  {
    const title = L(
      '入籍（一般居住要求）',
      'Citizenship by conferral (general residence requirement)',
    );
    const notChecked = [
      L(
        '入籍考试、英语基础知识、品格，以及打算在澳居住或保持联系（s21(2)(d)–(h)）',
        'The citizenship test, basic English, character, and intending to live in or keep close ties with Australia (s21(2)(d)–(h))',
      ),
      L(
        '决定时仍是永久居民（s21(2)(b)(ii)）；4 年内曾被监禁或依法院命令收治（s22(1C)）',
        'Still being a permanent resident at the decision (s21(2)(b)(ii)); any time in prison or court-ordered psychiatric confinement in the 4 years (s22(1C))',
      ),
      L(
        '一般居住要求的部长裁量（s22(4A)–(11)）、特殊居住要求（s22A–22C）与国防服役要求（s23），以及 SCV 444 持有人、部分新西兰 189 签证持有人的特殊起算（SRC-067）',
        'Ministerial discretion over the general residence requirement (s22(4A)–(11)); the special residence requirement (s22A–22C); the defence service requirement (s23); and the special start dates for SCV 444 holders and some New Zealand 189 visa holders (SRC-067)',
      ),
    ];
    if (!visas.some((x) => PERMANENT.has(x.subclass))) {
      pathways.push({
        id: 'AU-CITIZENSHIP',
        title,
        status: 'NOT_APPLICABLE',
        summary: L(
          '记录中没有永久签证；入籍须先以永久居民身份在澳满 12 个月。',
          'Your record has no permanent visa; you need 12 months as a permanent resident before citizenship.',
        ),
        checks: [],
        notChecked,
        assumptions: [],
      });
    } else {
      const adult = afterYears(req.dateOfBirth, v.citizenshipMinAge.value);
      const fourYears =
        req.firstArrival &&
        afterYears(req.firstArrival, v.citizenshipResidenceYears.value);
      const facts = (d: IsoDate, absences: number[]) => {
        const start = addYears(d, -v.citizenshipResidenceYears.value);
        const recent = addMonths(d, -v.citizenshipPermanentMonths.value);
        return {
          absent: days.total(absences, start, addDays(d, -1)),
          unlawful: days.total(sums.unlawful, start, addDays(d, -1)),
          notResident: days.total(sums.notResident, recent, d),
          recentAbsent: days.total(absences, recent, addDays(d, -1)),
        };
      };
      const exempt = req.citizenshipPartialExemption === true;
      const ok = (absences: number[]) => (d: IsoDate) => {
        const f = facts(d, absences);
        return (
          d >= adult &&
          (exempt ||
            (!!fourYears &&
              d >= fourYears &&
              f.absent <= v.citizenshipAbsenceDays.value &&
              f.unlawful === 0)) &&
          f.notResident === 0 &&
          f.recentAbsent <= v.citizenshipRecentAbsenceDays.value
        );
      };
      const earliest = firstDate(ok(sums.away));
      // PD-084: the SOP p6 example counts each departure day as away.
      const example = firstDate(ok(sums.awayFromDeparture));
      const f = facts(sim, sums.away);
      pathways.push({
        id: 'AU-CITIZENSHIP',
        title,
        status: statusOf(earliest),
        earliestDate: earliest,
        summary:
          (earliest === sim
            ? L(
                '模拟日已满足一般居住要求。',
                'You meet the general residence requirement on the simulation date.',
              )
            : earliest
              ? L(
                  `满足一般居住要求的最早递交日是 ${earliest}。`,
                  `The earliest application date that meets the general residence requirement is ${earliest}.`,
                )
              : L(
                  '按现有记录，10 年内达不到一般居住要求。',
                  'With your record you will not meet the general residence requirement within 10 years.',
                )) +
          (example === earliest
            ? ''
            : L(
                `按 SOP 示例的计法（出境当天算不在澳），${example ? `最早为 ${example}` : '10 年内达不到'}（PD-084）。`,
                ` Counting each departure day as away, as in the SOP example, ${example ? `the earliest date is ${example}` : 'it is not met within 10 years'} (PD-084).`,
              )),
        checks: [
          {
            text: L(
              `年满 18 岁（${adult}）`,
              `Aged 18 or over (from ${adult})`,
            ),
            met: sim >= adult,
            sources: v.citizenshipMinAge.sources,
          },
          ...[
            {
              text: fourYears
                ? L(
                    `首次入境满 4 年（${fourYears}）`,
                    `4 years since you first arrived (on ${fourYears})`,
                  )
                : L(
                    '首次入境满 4 年（尚未入境）',
                    '4 years since you first arrived (not arrived yet)',
                  ),
              met: !!fourYears && sim >= fourYears,
              sources: v.citizenshipResidenceYears.sources,
            },
            {
              text: L(
                `前 4 年出境合计 ${f.absent} 天（上限 365 天）`,
                `${f.absent} days outside Australia in the past 4 years (365 at most)`,
              ),
              met: f.absent <= v.citizenshipAbsenceDays.value,
              sources: v.citizenshipAbsenceDays.sources,
            },
            {
              text: L(
                `前 4 年在澳期间一直持有签证（无签证 ${f.unlawful} 天）`,
                `A visa throughout your time in Australia in the past 4 years (${f.unlawful} days without one)`,
              ),
              met: f.unlawful === 0,
              sources: [{ srcId: 'SRC-061', locator: 's22(1)(b)' }],
            },
          ].map((c) =>
            exempt
              ? {
                  text: L(
                    `在澳大利亚出生或曾是澳大利亚公民，此项不适用（s22(2)）：${c.text}`,
                    `Does not apply if you were born in Australia or were an Australian citizen before (s22(2)): ${c.text}`,
                  ),
                  met: true,
                  sources: [
                    ...c.sources,
                    { srcId: 'SRC-061', locator: 's22(2)' },
                    { srcId: 'SRC-068', locator: 'p16 §6.1' },
                  ],
                }
              : c,
          ),
          {
            text: L(
              '前 12 个月及递交日一直是永久居民',
              'A permanent resident throughout the past 12 months and on the application date',
            ),
            met: f.notResident === 0,
            sources: [
              ...v.citizenshipPermanentMonths.sources,
              { srcId: 'SRC-061', locator: 's5(1)' },
              { srcId: 'SRC-061', locator: 's21(2)(b)(i)' },
              { srcId: 'SRC-069', locator: 's82(2)–(6)' },
            ],
          },
          {
            text: L(
              `前 12 个月出境合计 ${f.recentAbsent} 天（上限 90 天）`,
              `${f.recentAbsent} days outside Australia in the past 12 months (90 at most)`,
            ),
            met: f.recentAbsent <= v.citizenshipRecentAbsenceDays.value,
            sources: v.citizenshipRecentAbsenceDays.sources,
          },
        ],
        notChecked,
        assumptions: [
          L(
            '出境日与入境日都计为在澳（SRC-068 p6 正文）。同页示例把出境当天算作不在澳，两者不同时，摘要另列按示例算出的日期（PD-084）。',
            'Departure and arrival days both count as days in Australia (SRC-068 p6 text). The example on the same page counts the departure day as away; where that changes the date, the summary also gives the date counted that way (PD-084).',
          ),
          L(
            '离境时已持永久签证、且新旧永久签证之间没有空档的，在境外换发的新永久签证仍连续算永久居民；旧签证先终止、新签证后获发的，空档当天不算。离境时没有永久签证的，在境外获发的永久签证要等持签入境后才算（s5(1)）。出境当天生效的签证视为离境后才生效。',
            'If you held a permanent visa when you left and the new one granted abroad follows it with no gap, you stay a permanent resident; where the old visa ended before the new one was granted, the day of the gap does not count. If you held none when you left, a permanent visa granted abroad counts only once you enter Australia on it (s5(1)). A visa starting on a departure day is taken to start after you left.',
          ),
          ...(travelFacility
            ? []
            : [
                L(
                  '155 和其他永久签证的旅行便利期不推算：若在其期满后离境，永居可能已终止（s82(5)–(6)），请以签证通知或 VEVO 为准。',
                  'The travel facility of a 155 or other permanent visa is not worked out: leaving after it ends may have ended your permanent visa (s82(5)–(6)), so check your grant notice or VEVO.',
                ),
              ]),
          projection + travelFacility,
        ],
        pendingDetails: example === earliest ? undefined : ['PD-084'],
      });
    }
  }

  return {
    result: { policyAsOf: au.asOf, pathways },
    /** The date on the last 457 or 482, when it is taken as renewed. */
    renewedAfter: expiry,
    /**
     * `entered`: a lodgement day that was entered assumes no renewal. Unknown
     * after a cancellation (`cancelled`) that may be of the permanent visa
     * taken as held past its date.
     */
    holdsSubstantiveVisaOn: (
      date: IsoDate,
      entered: boolean,
      cancelled: boolean,
    ) => {
      const holds = visas.some((visa) => {
        const to = (entered && visa.expiry) || visa.to;
        return (
          !BRIDGING.has(visa.subclass) &&
          visa.from <= date &&
          (!to || date <= to)
        );
      });
      return holds && cancelled && passed && date > passed ? undefined : holds;
    },
    citizenshipResidence: {
      atApplication: permanentAtApplication,
      previousYear:
        days.total(
          sums.notResident,
          addMonths(sim, -v.citizenshipPermanentMonths.value),
          addDays(sim, -1),
        ) === 0,
    },
  };
}
