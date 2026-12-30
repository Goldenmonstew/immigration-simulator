import { germany2026_11 as de } from '@uk-immigration/policy-data/germany';
import type { SourceRef } from '@uk-immigration/policy-data';
import { addDays, addMonths, addYears, daysBetween } from './dates';
import {
  Days,
  HORIZON_YEARS,
  afterYears,
  cardToRenew,
  monthSpan,
  renewedAfter,
} from './pilot';
import type {
  PilotCheck,
  PilotPathway,
  PilotResult,
  PilotStatus,
  RenewedCard,
} from './pilot';
import { textFor } from './rule';
import type { IsoDate, Locale } from './types';

// Germany pilot (phase 19, task 69): Niederlassungserlaubnis (AufenthG § 9,
// § 18c, § 26 Abs. 3, § 28 Abs. 2), Daueraufenthalt-EU (§§ 9a, 9b), losing
// a title on long trips (§ 51) and Einbürgerung (StAG §§ 9, 10, 12b).
// Income, language, housing and the other conditions are not checked.

/**
 * study: university study (§ 16b); training: vocational training (§ 16a);
 * skilled: skilled worker (§§ 18a, 18b); research: researcher (§ 18d); blue-card:
 * Blaue Karte EU (§ 18g); german-family: family of a German (§ 28); other:
 * any other permit for a lasting purpose; temporary: a permit for a
 * temporary purpose (such as au pair); job-seeking: looking for work after
 * study, research or training in Germany (§ 20); opportunity-card: the
 * job-search Chancenkarte (§ 20a Abs. 5 Satz 1); follow-up-card: the
 * Folge-Chancenkarte (Satz 2); protection:
 * asylum or refugee status (§ 25 Abs. 1, Abs. 2 Satz 1); subsidiary:
 * subsidiary protection (§ 25 Abs. 2 Satz 2); resettlement: admission by
 * federal order (§ 23 Abs. 2); integration: § 23 Abs. 1, § 25a, § 25b;
 * humanitarian: § 22, § 23a, § 25 Abs. 3, Abs. 4 Satz 2, Abs. 5;
 * temporary-humanitarian: temporary protection or a temporary stay (§ 24,
 * § 25 Abs. 4 Satz 1); asylum:
 * Aufenthaltsgestattung while the asylum claim is decided; settlement:
 * Niederlassungserlaubnis; eu-long-term: Daueraufenthalt-EU. A national
 * visa is entered as the permit it was issued for.
 */
export const DE_PERMIT_KINDS = [
  'study',
  'training',
  'skilled',
  'research',
  'blue-card',
  'german-family',
  'other',
  'temporary',
  'job-seeking',
  'opportunity-card',
  'follow-up-card',
  'protection',
  'subsidiary',
  'resettlement',
  'integration',
  'humanitarian',
  'temporary-humanitarian',
  'asylum',
  'settlement',
  'eu-long-term',
] as const;
export type DePermitKind = (typeof DE_PERMIT_KINDS)[number];

/**
 * Unlimited titles (§ 9 Abs. 1 Satz 1, § 9a Abs. 1 Satz 1): the date on the
 * card only concerns the document, so they have no end date.
 */
export const DE_UNLIMITED_KINDS: readonly DePermitKind[] = [
  'settlement',
  'eu-long-term',
];

// Titles that end for good (SRC-100): § 20 after 18 months, or 12 and 6 more
// (Abs. 2 Satz 2–4); the opportunity card after a year, the follow-up card
// after 2 more (§ 20a Abs. 5 Satz 1, 2, 6); permits for a temporary purpose,
// which have a longest term or cannot be extended (§ 9a Abs. 3 Nr. 5; e.g.
// § 16d Abs. 1, § 17, § 19 Abs. 4, § 19e Abs. 2); § 24 with the Council's
// decision (Abs. 1) and § 25 Abs. 4 Satz 1 with its reason. The asylum
// procedure is no permit. The others are extended (§ 8 Abs. 1).
const FIXED_TERM: readonly DePermitKind[] = [
  'job-seeking',
  'opportunity-card',
  'follow-up-card',
  'temporary',
  'temporary-humanitarian',
  'asylum',
];

/** The last permit, when projections take it as renewed on time (cardToRenew). */
export const dePermitToRenew = (permits: readonly DePermit[], on: IsoDate) =>
  cardToRenew(
    permits,
    on,
    ({ kind }) =>
      !DE_UNLIMITED_KINDS.includes(kind) && !FIXED_TERM.includes(kind),
  );

export const DE_SETTLEMENT_ROUTES = [
  'general',
  'skilled',
  'blue-card',
  'german-family',
  'refugee',
] as const;
export type DeSettlementRoute = (typeof DE_SETTLEMENT_ROUTES)[number];

export const DE_NATURALISATION_ROUTES = ['general', 'spouse'] as const;
export type DeNaturalisationRoute = (typeof DE_NATURALISATION_ROUTES)[number];

export interface DePermit {
  kind: DePermitKind;
  from: IsoDate;
  /** Last day of validity; absent = runs until the next permit starts. */
  to?: IsoDate;
  /**
   * Renewal or a new permit applied for before `to`: the permit continues
   * until the next one starts (§ 81 Abs. 4 Satz 1).
   */
  renewing?: boolean;
  /**
   * `protection`: the permit rests on refugee status, i.e. international
   * protection (§ 2 Abs. 13), not only on asylum under Art. 16a GG; absent =
   * not stated.
   */
  internationalProtection?: boolean;
  /** Known to be a national visa, so not a renewal of the permit before it. */
  visa?: boolean;
}

/** Left Germany on `departed`, came back on `returned`. */
export interface DeTrip {
  departed: IsoDate;
  returned: IsoDate;
  /**
   * Found in another member state without a right of residence there
   * (§ 9b Abs. 1 Satz 5, for holders of international protection only);
   * absent = not found.
   */
  foundWithoutRightElsewhere?: boolean;
}

export interface DeRequest {
  simulationDate: IsoDate;
  /** First arrival in Germany: permits count only from here. */
  firstEntry: IsoDate;
  permits: DePermit[];
  trips: DeTrip[];
  settlementRoute: DeSettlementRoute;
  /** Months of pension contributions by the simulation date; absent = not entered. */
  contributionMonths?: number;
  /**
   * Months employed on a Blue Card (§ 18g) with contributions for them, by
   * the simulation date (route `blue-card`); absent = not entered.
   */
  blueCardEmploymentMonths?: number;
  /** Vocational training or a degree completed in Germany (§ 18c Abs. 1 Satz 2). */
  trainedInGermany?: boolean;
  /** German at B1 (§ 18c Abs. 2 Satz 3). */
  germanB1?: boolean;
  /** German at C1 (§ 26 Abs. 3 Satz 3). */
  germanC1?: boolean;
  naturalisationRoute: DeNaturalisationRoute;
  /** Married to, or in a registered partnership with, a German since (route `spouse`). */
  marriedOn?: IsoDate;
  /** The spouse became German on this date; absent = German throughout. */
  spouseGermanSince?: IsoDate;
  locale?: Locale;
}

export type DePathwayId =
  'DE-SETTLEMENT' | 'DE-EU-LONG-TERM' | 'DE-NATURALISATION' | 'DE-TRAVEL';
export type DePathway = PilotPathway<DePathwayId>;
export interface DeResult extends PilotResult<DePathwayId> {
  renewedCard?: RenewedCard;
  /**
   * What a settlement permit that lapsed abroad leaves for another one (§ 9
   * Abs. 4 Nr. 1): the days that count, and the day of leaving that ended it.
   */
  priorSettlement?: {
    departed: IsoDate;
    days: number;
    /** The trips taken off. */
    trips: DeTrip[];
    /** It was EU long-term residence: whether that counts is open (PD-760). */
    open: boolean;
    /** The trip did end it; otherwise it may have. */
    certain: boolean;
  };
}

const v = de.values;
type Verdict = 'yes' | 'maybe' | 'no';

/**
 * § 51 Abs. 1 Nr. 7, Abs. 9 Satz 1 Nr. 3, Abs. 10: months away after which a
 * title lapses, for EU long-term residence outside the EU.
 */
export const lapseMonths = (kind: DePermitKind, afterBlueCard = false) =>
  kind === 'eu-long-term'
    ? afterBlueCard
      ? v.euLapseBlueCardMonths.value
      : v.euLapseMonths.value
    : kind === 'blue-card'
      ? v.blueCardLapseMonths.value
      : v.lapseMonths.value;

/**
 * Whether the settlement permit held on `on` may rest on § 18c Abs. 2, which
 * is for holders of a Blue Card: the permit before it was one, or unknown if
 * none was entered. A limited permit after it shows that it was taken as
 * lapsed. `permits` are sorted by start.
 */
export const settledFromBlueCard = (
  permits: readonly DePermit[],
  on: IsoDate,
) => {
  const others = permits.filter((p) => p.kind !== 'settlement');
  const later = others.find((p) => p.from > on);
  if (later && later.kind !== 'eu-long-term') return false;
  const before = others.filter((p) => p.from <= on).at(-1);
  return before && before.kind === 'blue-card';
};

/**
 * Why such a permit may or may not have outlasted a trip (PD-758), up to the
 * simulation date if you are not back by then.
 */
export const guidanceReason = (
  departed: IsoDate,
  returned?: IsoDate,
): [string, string] => {
  const law = v.lapseMonths.value;
  const guidance = v.blueCardLapseMonths.value;
  return [
    `${departed} 至${returned ? ` ${returned} ` : '模拟日'}离境超过 ${law} 个月、没有超过 ${guidance} 个月，这张定居许可是不是还有效，法条和内政部的说明写得不一样（PD-758）。它之前持的是欧盟蓝卡，可能是按 § 18c Abs. 2 取得的（看卡上注明的法律依据）：§ 51 Abs. 10 的 ${guidance} 个月没有列这一类，按法条是 ${law} 个月；内政部的说明 Nr. 18g.V.2（p153）写也按 ${guidance} 个月。`,
    `The trip ${departed} to ${returned ?? 'the simulation date'} lasts more than ${law} and no more than ${guidance} months, and the law and the ministry’s guidance differ on whether this settlement permit is still valid after it (PD-758). The permit before it was an EU Blue Card, so it may have been issued under § 18c Abs. 2 (see the legal basis on the card): the ${guidance} months in § 51 Abs. 10 do not cover that permit, which leaves ${law} months under the law, while the ministry’s guidance (Nr. 18g.V.2, p153) gives it ${guidance} months as well.`,
  ];
};

type Absence = { departed: IsoDate; returned?: IsoDate };

/** What the per-document review found about a trip (§ 51 Abs. 1 Nr. 6, 7). */
export interface TripReview {
  nonTemporary?: boolean;
  /** A later date the authority set; null = none, absent = not answered. */
  approvedReturnBy?: IsoDate | null;
  /**
   * Habitual residence went on through it (§ 12b Abs. 1 Satz 2–3 StAG);
   * absent = answers are missing.
   */
  resident?: boolean;
  /**
   * The first day without the title, and the first on which it may be gone.
   * Both: ended, then switched to another kind (PD-757).
   */
  lost?: IsoDate;
  doubt?: IsoDate;
  /** Then, the start of a permit issued on the trip that is certainly held. */
  again?: IsoDate;
  /**
   * Still away, with no date of return entered: the trip is judged up to the
   * simulation date, which stands in for it.
   */
  ongoing?: boolean;
}

/**
 * The permits that share the fate of the title held when leaving on `trip`,
 * and the `next` one, a new title. § 51 Abs. 1 Nr. 6 and 7 look at the
 * absence, not at the card (SRC-107 Nr. 18g.V.2), so a renewal is lost with
 * the title, and one already lost cannot be renewed from abroad: only a visa
 * brings you back (SRC-108 Nr. 71.1.4.1), and it is entered from the day you
 * arrived. `limit` is the last day to come back on a kind of title. A permit of
 * another kind is `switched`: whether the time away before it counts is not
 * stated (PD-757). `permits` are sorted by start, `trips` are all of them.
 */
export function followTitle<T extends DePermit>(
  permits: readonly T[],
  trip: Absence,
  held: DePermitKind,
  limit: (kind: DePermitKind) => IsoDate,
  trips: readonly Absence[],
) {
  const under = (t: Absence, d: IsoDate) =>
    t.departed < d && (!t.returned || d < t.returned);
  const taken: T[] = [];
  let kind = held;
  let switched: T | undefined;
  let next: T | undefined;
  for (const [i, p] of permits.entries()) {
    if (p.from <= trip.departed) continue;
    const before = permits[i - 1];
    const away = under(trip, p.from);
    const same = p.kind === kind;
    const unbroken =
      DE_UNLIMITED_KINDS.includes(before.kind) ||
      !before.to ||
      addDays(before.to, 1) >= p.from;
    // Entered as a renewal or as applied for in time, so not a visa for the
    // way back. That holds on this trip and on a later long one; on a short
    // one the authority in Germany had issued it, which makes a new title.
    const follows = before.renewing || (same && unbroken);
    const renewed =
      follows &&
      (away ||
        (same &&
          trips.some(
            (t) =>
              under(t, p.from) &&
              (!t.returned ||
                t.returned > addMonths(t.departed, lapseMonths(kind))),
          )));
    const replaced =
      away &&
      p.from <= addDays(limit(kind), 1) &&
      (before.renewing || unbroken);
    // The asylum procedure is no title, so none carries over from or to it.
    const asylum = (p.kind === 'asylum') !== (kind === 'asylum');
    if (p.visa || asylum || !(renewed || replaced)) {
      next = p;
      break;
    }
    if (!same) switched = p;
    kind = p.kind;
    taken.push(p);
  }
  return { taken, kind, switched, next };
}

const aufenthG = (locator: string, section: string): SourceRef => ({
  srcId: 'SRC-100',
  locator,
  url: `https://www.gesetze-im-internet.de/aufenthg_2004/__${section}.html`,
});
const stAG = (locator: string, section: string): SourceRef => ({
  srcId: 'SRC-101',
  locator,
  url: `https://www.gesetze-im-internet.de/stag/__${section}.html`,
});

// Permits under Chapter 2 Section 5 (humanitarian): their settlement permit
// is under § 26, not § 9.
const SECTION_5: DePermitKind[] = [
  'protection',
  'subsidiary',
  'resettlement',
  'integration',
  'humanitarian',
  'temporary-humanitarian',
];

// Titles for a lasting purpose: not study, training, a temporary purpose,
// another humanitarian permit or the asylum procedure. § 23 Abs. 2 is the
// one Section 5 permit kept for EU long-term residence (§ 9a Abs. 3 Nr. 1).
const TITLES: DePermitKind[] = [
  'skilled',
  'research',
  'blue-card',
  'german-family',
  'other',
  'protection',
  'subsidiary',
  'resettlement',
  'settlement',
  'eu-long-term',
];

export const KIND_NAMES: Record<DePermitKind, [string, string]> = {
  study: ['学习许可', 'a study permit'],
  training: ['职业培训许可', 'a vocational training permit'],
  skilled: ['技术工人许可', 'a skilled worker permit'],
  research: ['研究许可', 'a research permit'],
  'blue-card': ['欧盟蓝卡', 'an EU Blue Card'],
  'german-family': ['德国人家属许可', 'a permit as family of a German'],
  other: ['居留许可', 'a residence permit'],
  temporary: ['临时目的的许可', 'a permit for a temporary purpose'],
  'job-seeking': ['求职许可', 'a job-seeking permit'],
  'opportunity-card': ['找工作用的机会卡', 'a job-search opportunity card'],
  'follow-up-card': ['后续机会卡', 'a follow-up opportunity card'],
  protection: ['庇护或难民许可', 'an asylum or refugee permit'],
  subsidiary: ['辅助保护许可', 'a subsidiary protection permit'],
  resettlement: ['联邦接收的居留许可', 'a permit on federal admission'],
  integration: ['融入类人道居留许可', 'a humanitarian permit for integration'],
  humanitarian: ['人道居留许可', 'a humanitarian residence permit'],
  'temporary-humanitarian': [
    '临时保护或临时停留许可',
    'a temporary protection or temporary stay permit',
  ],
  asylum: ['庇护程序中的居留', 'leave to remain while claiming asylum'],
  settlement: ['定居许可', 'a settlement permit'],
  'eu-long-term': ['欧盟长期居留', 'EU long-term residence'],
};

const ROUTE_NAMES: Record<DeSettlementRoute, [string, string]> = {
  general: ['一般路径（§ 9）', 'the general route (§ 9)'],
  skilled: [
    '技术工人路径（§ 18c Abs. 1）',
    'the skilled worker route (§ 18c Abs. 1)',
  ],
  'blue-card': [
    '欧盟蓝卡路径（§ 18c Abs. 2）',
    'the EU Blue Card route (§ 18c Abs. 2)',
  ],
  'german-family': [
    '德国人家属路径（§ 28 Abs. 2）',
    'the route for family of a German (§ 28 Abs. 2)',
  ],
  refugee: [
    '庇护权人与难民路径（§ 26 Abs. 3）',
    'the asylum and refugee route (§ 26 Abs. 3)',
  ],
};

/** How a settlement route counts time. */
interface SettlementRule {
  /** Count in full, at half; hold one of `hold` on the day. */
  full: DePermitKind[];
  half: DePermitKind[];
  hold: DePermitKind[];
  years: number;
  /** Months of contributions, or of Blue Card employment. */
  months?: number;
  what: [string, string];
  sources: SourceRef[];
}

/**
 * The days from the end entered for an asylum procedure to the permit that
 * followed it, however many: the stay is deemed permitted until the permit is
 * granted (§ 25 Abs. 1 Satz 3, Abs. 2 Satz 3; PD-126).
 */
export function grantGap(claim: DePermit, next: DePermit | undefined) {
  return claim.kind === 'asylum' && claim.to && !claim.renewing && next
    ? Math.max(0, daysBetween(addDays(claim.to, 1), next.from))
    : 0;
}

/** The time abroad taken off what a settlement permit leaves. */
export const takenOff = (trips: DeTrip[]) => {
  const list = (to: string, sep: string) =>
    [...trips]
      .sort((a, b) => (a.departed < b.departed ? -1 : 1))
      .map((t) => t.departed + to + t.returned)
      .join(sep);
  return trips.length > 1
    ? [
        `使定居许可失效的 ${trips.length} 次离境（${list(' 至 ', '、')}）`,
        `the ${trips.length} trips that ended a settlement permit (${list(' to ', ', ')})`,
      ]
    : ['那次离境', 'that trip'];
};

/** No date of the decision, so when the wait for the permit began is open. */
export const undated = (claim: DePermit) => !claim.to || !!claim.renewing;

/**
 * The asylum procedure that `last`, the latest row entered for it, belongs to.
 * The certificate is renewed every few months, so rows that follow on or
 * overlap are one. Before a gap it was another, which does not count (AVwV
 * 26.4.8).
 */
export const procedure = (last: DePermit, permits: DePermit[]) => {
  const rows = [...permits].sort((a, b) => (a.from < b.from ? 1 : -1));
  let { from, to } = last;
  rows.forEach((p, i) => {
    if (p.kind !== 'asylum' || p.from >= from) return;
    const end = undated(p) ? addDays(rows[i - 1].from, -1) : p.to!;
    if (addDays(end, 1) < from) return;
    from = p.from;
    if (to && end > to) to = end;
  });
  return { ...last, from, to, latest: last.from };
};
type Procedure = ReturnType<typeof procedure>;

/**
 * The same, taking an earlier row without an end as part of it although
 * another permit came between, back to the protection last granted before.
 * Without the decision on that row, whether it is or was another procedure
 * that was not granted is open (PD-126).
 */
export const wholeProcedure = (latest: DePermit, permits: DePermit[]) => {
  const granted =
    permits
      .filter(
        (p) =>
          (p.kind === 'protection' || p.kind === 'subsidiary') &&
          p.from < latest.from,
      )
      .map((p) => p.from)
      .sort()
      .at(-1) ?? '';
  return procedure(
    latest,
    permits.filter((p) => p.kind === 'asylum' && p.from > granted),
  );
};

/** What counts for certain without the date of the decision. */
export const certainText = ({ from, latest }: Procedure, locale?: Locale) =>
  latest > from
    ? textFor({ locale })(
        `只计 ${latest} 以前的程序和签发以后的`,
        `counting only the procedure before ${latest} and the time since the grant`,
      )
    : textFor({ locale })(
        '只从签发日算的',
        'counting only the time since the grant',
      );

/** Trips with a day abroad while waiting for the permit. */
export const waitingTrips = (
  claim: DePermit,
  next: DePermit | undefined,
  trips: DeTrip[],
) =>
  trips.filter(({ departed, returned }) => {
    const { to } = claim;
    if (!to || !next || !grantGap(claim, next)) return false;
    const first = addDays(departed > to ? departed : to, 1);
    return first < (returned < next.from ? returned : next.from);
  });

/** Any of more than 6 months interrupts the wait (§ 12b Abs. 1 Satz 1 StAG). */
export const interrupts = ({ departed, returned }: DeTrip) =>
  returned > addMonths(departed, v.naturalisationAbsenceMonths.value);

/** How the shorter ones are taken, and what is open about them. */
export const waitingText = (trips: DeTrip[], locale?: Locale) => {
  const months = v.naturalisationAbsenceMonths.value;
  const [plural, were, its] =
    trips.length > 1 ? ['s', 'were', 'their'] : ['', 'was', 'its'];
  const zh = trips.map((t) => `${t.departed} 至 ${t.returned}`).join('、');
  const en = trips.map((t) => `${t.departed} to ${t.returned}`).join(', ');
  return textFor({ locale })(
    `等许可签发期间有 ${zh} 的离境，没有超过 ${months} 个月，单看时间长短不算中断。那时还没有许可，回来时有没有入境资格，从答案看不出（PD-126）。`,
    `The trip${plural} ${en} while you waited for the permit ${were} no longer than ${months} months, so ${its} length does not interrupt the count. You had no permit yet, and whether you were entitled to come back cannot be told from the answers (PD-126).`,
  );
};

const grantSources: SourceRef[] = [
  aufenthG('§ 25 Abs. 1 Satz 3, Abs. 2 Satz 3', '25'),
  { srcId: 'SRC-108', locator: 'Nr. 25.1.7, 25.2.3 (p134)' },
  {
    srcId: 'SRC-428',
    locator:
      'Voraussetzungen: Besitz der Aufenthaltserlaubnis seit 3 oder 5 Jahren',
  },
];

/** EU long-term residence is on a par with a settlement permit (PD-760). */
export const equalTitles: SourceRef[] = [
  aufenthG('§ 9a Abs. 1 Satz 3', '9a'),
  { srcId: 'SRC-108', locator: 'Nr. 9a.1.2 (p71)' },
];

function settlementRule(req: DeRequest): SettlementRule {
  switch (req.settlementRoute) {
    case 'general':
      return {
        full: [
          ...TITLES,
          'temporary',
          'job-seeking',
          'opportunity-card',
          'follow-up-card',
          'integration',
          'humanitarian',
          'temporary-humanitarian',
        ],
        half: ['study', 'training'],
        // § 20 job seeking does not rule out § 9; § 20a Abs. 6 rules it out
        // on a job-search opportunity card, even one issued again, but not on
        // a follow-up card (BMI 20a.5.7, 20a.6.1).
        hold: [
          ...TITLES.filter((k) => !SECTION_5.includes(k)),
          'job-seeking',
          'follow-up-card',
        ],
        years: v.generalYears.value,
        months: v.generalContributionMonths.value,
        what: [
          `持居留许可满 ${v.generalYears.value} 年（学习或职业培训期间折半，每次出境最多计 ${v.abroadCreditMonths.value} 个月）`,
          `${v.generalYears.value} years holding residence permits (study or vocational training at half, at most ${v.abroadCreditMonths.value} months counted for each trip abroad)`,
        ],
        sources: [
          ...v.generalYears.sources,
          ...v.abroadCreditMonths.sources,
          ...v.priorSettlementCreditYears.sources,
          aufenthG('§ 16b Abs. 4 Satz 2', '16b'),
          aufenthG('§ 16a Abs. 1 Satz 3', '16a'),
          aufenthG('§ 20a Abs. 6', '20a'),
          {
            srcId: 'SRC-107',
            locator: 'Nr. 20a.5.7, 20a.6.1–20a.6.2 (p200–p201)',
          },
        ],
      };
    case 'skilled': {
      const years = req.trainedInGermany
        ? v.skilledTrainedYears
        : v.skilledYears;
      return {
        full: ['skilled', 'research', 'blue-card'],
        half: [],
        hold: ['skilled', 'research', 'blue-card'],
        years: years.value,
        months: req.trainedInGermany
          ? v.skilledTrainedContributionMonths.value
          : v.skilledContributionMonths.value,
        what: [
          `持技术工人、研究许可或欧盟蓝卡满 ${years.value} 年`,
          `${years.value} years holding a skilled worker or research permit or an EU Blue Card`,
        ],
        sources: [...years.sources, ...v.priorSettlementCreditYears.sources],
      };
    }
    case 'blue-card': {
      const months = req.germanB1 ? v.blueCardB1Months : v.blueCardMonths;
      return {
        full: ['blue-card'],
        half: [],
        hold: ['blue-card'],
        years: 0,
        months: months.value,
        what: ['模拟日持有欧盟蓝卡', 'Holding an EU Blue Card'],
        sources: months.sources,
      };
    }
    case 'german-family':
      return {
        full: ['german-family'],
        half: [],
        hold: ['german-family'],
        years: v.germanFamilyYears.value,
        what: [
          `持德国人家属许可满 ${v.germanFamilyYears.value} 年`,
          `${v.germanFamilyYears.value} years holding a permit as family of a German`,
        ],
        sources: [
          ...v.germanFamilyYears.sources,
          ...v.priorSettlementCreditYears.sources,
        ],
      };
    case 'refugee': {
      const years = req.germanC1 ? v.refugeeC1Years : v.refugeeYears;
      return {
        // Only the preceding procedure marked in the claim timeline counts.
        full: ['protection'],
        half: ['study', 'training'],
        hold: ['protection'],
        years: years.value,
        what: [
          `持庇护或难民许可满 ${years.value} 年（此前的庇护程序计入，学习或职业培训期间折半，每次出境最多计 ${v.abroadCreditMonths.value} 个月）`,
          `${years.value} years holding an asylum or refugee permit (the asylum procedure before it counts, study or vocational training at half, at most ${v.abroadCreditMonths.value} months counted for each trip abroad)`,
        ],
        sources: [
          ...years.sources,
          ...v.abroadCreditMonths.sources,
          ...v.priorSettlementCreditYears.sources,
        ],
      };
    }
  }
}

interface Exit {
  trip: DeTrip;
  kind: DePermitKind;
  /** The last day to come back. */
  by: IsoDate;
  /** `by` is the day the title itself expired (§ 51 Abs. 1 Nr. 1). */
  expires?: boolean;
  /** Back after the old permit's expiry while a renewal is pending. */
  pendingRenewal?: boolean;
  /**
   * Away too long on a study or research permit: it does not lapse for study
   * or research in another member state under Directive (EU) 2016/801
   * (§ 51 Abs. 1a Satz 2).
   */
  mobility?: boolean;
  /**
   * A study permit that ran out before you came back: lapsed then even under
   * EU student mobility, which spares only Nr. 6 and 7 (§ 51 Abs. 1 Nr. 1).
   */
  studyEnd?: IsoDate;
  /** Left at a time when earlier trips may already have ended the title. */
  after?: Exit[];
  /** EU long-term residence: the last day if the time was outside the EU. */
  euBy?: IsoDate;
  /** Later permits that share the fate of the title held when leaving. */
  taken: DePermit[];
  /** The last of them of another kind than the one before it. */
  switched?: DePermit;
  /** Back past the months of a permit switched to while away (PD-757). */
  open?: boolean;
  /** Its last day in time, counted from the day you left. */
  limit?: IsoDate;
  /**
   * On a settlement permit that may rest on § 18c Abs. 2, back after the
   * law's months but within those of the ministry's guidance (PD-758).
   */
  guided?: boolean;
  /** Lapsed within those months, with no permit entered before it. */
  unlisted?: boolean;
  /** What the per-document review says of the trip. */
  review?: TripReview;
  /** Left for good, so the title ended that day (§ 51 Abs. 1 Nr. 6). */
  left?: boolean;
  /** Past the months, but kept by an exception under the review. */
  exempt?: boolean;
  /** Past the months, and the review lacks answers that could keep it. */
  unanswered?: boolean;
  /** The first permit after those, a new title. */
  next?: DePermit;
  lapses: boolean;
  unsure: boolean;
}

/** What a conditional date may rest on beyond the certain reading. */
export type Cond =
  | 'lapse'
  | 'return'
  | 'pending'
  | 'permit'
  | 'grant'
  | 'absence'
  | 'credit'
  | 'humanitarian'
  | 'found'
  | 'departure'
  | 'same';
export type Allow = ReadonlySet<Cond>;
const NONE: Allow = new Set();
interface Needed {
  all: Cond[];
  any: Cond[];
}
/**
 * The readings `meets` needs on `d`: `all` it fails without, then `any`
 * one of the rest that is enough with them ("C, and A or B"). When no
 * single one is enough, every reading is listed.
 */
export const needed = (
  conds: Cond[],
  meets: (d: IsoDate, allow: Allow) => boolean,
  d: IsoDate,
): Needed => {
  const all = conds.filter(
    (c) => !meets(d, new Set(conds.filter((x) => x !== c))),
  );
  if (all.length && meets(d, new Set(all))) return { all, any: [] };
  const any = conds.filter(
    (c) => !all.includes(c) && meets(d, new Set([...all, c])),
  );
  return any.length ? { all, any } : { all: conds, any: [] };
};
export function evaluateGermany(req: DeRequest): DeResult {
  return evaluateGermanyTimeline(req);
}

/** Confirmed dates supplied only by the full assessment. The timeline still
 * checks the title, trips and subsequent breaks on each projected date. */
export function evaluateGermanyTimeline(
  req: DeRequest,
  confirmed: {
    employmentWindows?: { from: IsoDate; until: IsoDate }[];
    countedResidenceSince?: IsoDate;
    /** By departure. The usual deadline is final for a trip not in it. */
    trips?: ReadonlyMap<IsoDate, TripReview>;
    /** Starts of permits ended by an event other than a trip or expiry. */
    ended?: readonly IsoDate[];
  } = {},
): DeResult {
  const L = textFor(req);
  const N = ([zh, en]: [string, string]) => L(zh, en);
  const sim = req.simulationDate;
  const first = [
    sim,
    req.firstEntry,
    ...req.permits.map((p) => p.from),
    ...req.trips.map((t) => t.departed),
  ].sort()[0];
  const days = new Days(addDays(first, -1), addYears(sim, HORIZON_YEARS));

  // The title held each day: a later permit replaces an earlier one, so a
  // permit ends when the next one starts, whatever its printed expiry, and
  // one without an end date runs until then. Time before
  // the first arrival is not residence in Germany, even on a national visa
  // (§ 6 Abs. 3 Satz 3 counts lawful residence with it).
  const kinds = new Array<DePermitKind | undefined>(days.count).fill(undefined);
  const sorted = [...req.permits].sort((a, b) =>
    a.from < b.from ? -1 : a.from > b.from ? 1 : 0,
  );
  const clear = (from: number, to: number) => {
    for (let i = Math.max(0, from); i <= Math.min(days.count - 1, to); i++)
      kinds[i] = undefined;
  };
  // A renewal applied for before expiry keeps the permit until the decision
  // (§ 81 Abs. 4 Satz 1). With no later permit entered the decision is still
  // pending: for settlement and EU long-term residence whether that time
  // counts depends on the renewal being granted; for naturalisation it is
  // lawful residence (PD-124).
  const pending = new Array<boolean>(days.count).fill(false);
  const renewed = dePermitToRenew(req.permits, sim);
  sorted.forEach((p, n) => {
    const next = sorted.slice(n + 1).find((q) => q.from > p.from);
    const cut = next && addDays(next.from, -1);
    const end =
      DE_UNLIMITED_KINDS.includes(p.kind) || p.renewing || p === renewed
        ? undefined
        : p.to;
    const to = end && (!cut || end < cut) ? end : cut;
    const a = Math.max(0, days.index(p.from));
    const b = Math.min(days.count - 1, to ? days.index(to) : days.count - 1);
    for (let i = a; i <= b; i++) kinds[i] = p.kind;
    if (p.renewing && p.to && !next && !DE_UNLIMITED_KINDS.includes(p.kind))
      days.mark(pending, addDays(p.to, 1));
  });
  clear(0, days.index(req.firstEntry) - 1);
  const kindAt = (i: number) =>
    i >= 0 && i < days.count ? kinds[i] : undefined;
  // Days abroad run from the day after leaving to the day before coming
  // back: travel days count as days in Germany (PD-120).
  const tripOn = new Array<number>(days.count).fill(-1);
  req.trips.forEach((t, n) => {
    const a = Math.max(0, days.index(addDays(t.departed, 1)));
    const b = Math.min(days.count - 1, days.index(addDays(t.returned, -1)));
    for (let i = a; i <= b; i++) tripOn[i] = n;
  });
  // The renewal is assumed for the counts, not for coming back from a trip
  // under way when the date on the permit passes (§ 51 Abs. 1 Nr. 1).
  const printedEnd =
    renewed && !renewed.renewing ? days.index(renewed.to) : undefined;
  // The asylum procedure up to the permit granted on it: until the decision,
  // and waiting for the permit after it, whatever else was held then (§ 9b
  // Abs. 1 Satz 1 Nr. 5, § 25 Abs. 1 Satz 3, Abs. 2 Satz 3; PD-126). `open`
  // without the date of the decision: either.
  const phase = new Array<'claim' | 'wait' | 'open' | undefined>(
    days.count,
  ).fill(undefined);
  const protection = ({ kind }: DePermit) =>
    kind === 'protection' || kind === 'subsidiary';
  // Only the procedure that led to the permit counts (§ 9b Abs. 1 Satz 1 Nr. 5
  // AufenthG, § 55 Abs. 3 AsylG). An earlier row without an end may be of the
  // `whole` of it, or another that was not granted.
  const claims = sorted.filter(protection).flatMap((grant) => {
    const before = sorted.filter((p) => p.from < grant.from);
    const { from: granted = '' } = before.filter(protection).at(-1) ?? {};
    const rows = before.filter((p) => p.kind === 'asylum' && p.from > granted);
    const latest = rows.at(-1);
    return latest
      ? [
          {
            claim: procedure(latest, before),
            whole: wholeProcedure(latest, before),
            grant,
          },
        ]
      : [];
  });
  const maybe = new Array<boolean>(days.count).fill(false);
  /** When protection was granted, before the permit on it. */
  const recognisedFrom = new Map<DePermit, IsoDate>();
  for (const { claim, whole, grant } of claims) {
    const end = days.index(grant.from);
    const decided = end - grantGap(claim, grant);
    recognisedFrom.set(grant, days.date(decided));
    const from = claim.from > req.firstEntry ? claim.from : req.firstEntry;
    const open = undated(claim) ? days.index(claim.latest) : end;
    for (let i = days.index(from); i < end; i++)
      phase[i] = i >= open ? 'open' : i < decided ? 'claim' : 'wait';
    if (whole.from < claim.from)
      days.mark(
        maybe,
        whole.from > req.firstEntry ? whole.from : req.firstEntry,
        addDays(claim.from, -1),
      );
  }
  const unclear = claims.filter((c) => c.whole.from < c.claim.from).at(-1);
  const last = claims.at(-1);
  const waiting = last ? waitingTrips(last.claim, last.grant, req.trips) : [];
  const noDate = claims.filter(({ claim }) => undated(claim)).at(-1);
  // Back without a permit.
  const waited = waiting.filter(
    (t) => !interrupts(t) && !kinds[days.index(t.returned)],
  );
  const waitedText = (trips = waited) =>
    trips.length ? L('。', '. ') + waitingText(trips, req.locale) : '';
  const gapDays = phase.filter((p) => p === 'wait').length;
  const gapNote = gapDays
    ? [
        L(
          `庇护程序结束到许可签发之间隔了 ${gapDays} 天。认定以后到签发以前的居留视为准许（§ 25 Abs. 1 Satz 3、Abs. 2 Satz 3），不算中断，这期间另持别的许可的也一样：欧盟长期居留（§ 9b Abs. 1 Satz 1 Nr. 5）和入籍计入这段时间，难民定居计不计入没有写明（PD-126）。期间有超过 ${v.naturalisationAbsenceMonths.value} 个月的离境的，仍按中断计；那时另持的许可没有因此失效的，欧盟长期居留和难民定居不按中断计。`,
          `${gapDays} days lie between the end of the asylum procedure and the permit. From recognition until the permit is granted the stay is deemed permitted (§ 25 Abs. 1 Satz 3, Abs. 2 Satz 3), so they break nothing, whatever other permit was held then: they count for EU long-term residence (§ 9b Abs. 1 Satz 1 Nr. 5) and naturalisation, while for a refugee’s settlement permit it is not stated (PD-126). A trip of more than ${v.naturalisationAbsenceMonths.value} months in between still breaks the count, though not for EU long-term residence or a refugee’s settlement permit if another permit you held then did not lapse.`,
        ),
      ]
    : [];

  // § 51: the title held when leaving and the last day to come back. It
  // lapses when that day passes (AVwV 51.1.6.6), not on leaving, and only a
  // later permit replaces it. Trips are taken in order, so a later trip
  // sees the title an earlier one ended.
  const exits = new Array<Exit | undefined>(req.trips.length);
  const order = req.trips
    .map((_, n) => n)
    .sort((a, b) => (req.trips[a].departed < req.trips[b].departed ? -1 : 1));
  // Undetermined lapses so far: whether the title still exists after `from`
  // depends on that trip, until a later permit starts.
  const undetermined: { exit: Exit; from: IsoDate; until?: IsoDate }[] = [];
  /**
   * When a trip's own lapse is undetermined, the deadline after which the
   * title may be gone: study or research mobility (§ 51 Abs. 1a), a permit
   * switched to while away (PD-757), a settlement permit after a Blue Card
   * (PD-758), missing answers, or EU long-term residence away past the EU
   * limit. Not for a trip that only left after an earlier undetermined one.
   */
  const ownDoubtFrom = (e: Exit) =>
    e.review?.doubt
      ? addDays(e.review.doubt, -1)
      : e.guided
        ? e.limit
        : e.mobility || e.open
          ? e.by
          : e.euBy && e.trip.returned > e.euBy
            ? e.euBy
            : undefined;
  /**
   * The first day a title held in turn on a trip was past its months, and the
   * start of the last one if you came back within its own.
   */
  const pastMonths = (
    titles: { kind: DePermitKind; from: IsoDate }[],
    returned: IsoDate,
    limit: (kind: DePermitKind) => IsoDate,
  ): TripReview => {
    const last = titles.at(-1)!;
    return {
      doubt: titles.flatMap(({ kind, from }, i) => {
        const to = titles[i + 1] ? addDays(titles[i + 1].from, -1) : returned;
        const until = limit(kind);
        return to > until ? [until < from ? from : addDays(until, 1)] : [];
      })[0],
      again: returned <= limit(last.kind) ? last.from : undefined,
    };
  };
  const ongoing = (trip: DeTrip) =>
    !!confirmed.trips?.get(trip.departed)?.ongoing;
  // Not over when a later permit starts, if no date of return is entered.
  const absences = req.trips.map((t): Absence =>
    ongoing(t) ? { departed: t.departed } : t,
  );
  for (const n of order) {
    const trip = req.trips[n];
    const kind = kindAt(days.index(trip.departed));
    if (!kind || kind === 'asylum') continue;
    const afterBlueCard = req.permits.some(
      (p) => p.kind === 'blue-card' && p.from < trip.departed,
    );
    const entered = confirmed.trips?.get(trip.departed);
    const left = entered?.lost === trip.departed;
    const limit = (k: DePermitKind) => {
      const usual = addMonths(trip.departed, lapseMonths(k, afterBlueCard));
      const approved = entered?.approvedReturnBy ?? '';
      return entered?.nonTemporary
        ? trip.departed
        : approved > usual
          ? approved
          : usual;
    };
    // The title is followed through the permits that started while you were
    // away: a renewal does not start its months again. A switch only matters
    // to a trip past the months of either kind.
    const { taken, next, ...after } = followTitle(
      sorted,
      absences[n],
      kind,
      limit,
      absences,
    );
    const inTime = [kind, after.kind].every((k) => trip.returned <= limit(k));
    const last = inTime ? kind : after.kind;
    const switched = inTime ? undefined : after.switched;
    // Without a review the usual deadline is final, unless a permit started on
    // the trip after the one held had run past its own: a later date may have
    // been approved. One issued after a permanent title takes that as lost.
    const started =
      !!next && next.from < trip.returned && !DE_UNLIMITED_KINDS.includes(kind);
    const review =
      entered ??
      (switched || started
        ? pastMonths(
            [{ kind, from: trip.departed }, ...taken],
            trip.returned,
            limit,
          )
        : undefined);
    // The trips do not show how much time was spent outside the EU; the
    // review of a trip over the limit does.
    const reviewed =
      review && (review.lost || review.doubt || trip.returned > limit(kind));
    let exit: Exit;
    if (kind === 'eu-long-term' && !switched && !reviewed) {
      const euBy = limit(kind);
      const by = addYears(trip.departed, v.euLapseYears.value);
      exit = {
        trip,
        kind,
        by,
        euBy,
        taken,
        next,
        lapses: trip.returned > by,
        unsure: trip.returned > euBy && trip.returned <= by,
      };
    } else {
      const months = limit(last);
      // Past the law's months for a settlement permit but within those of the
      // ministry's guidance, on the return or today (PD-758).
      const guidance = limit('blue-card');
      const fromBlueCard =
        kind === 'settlement' &&
        !switched &&
        (trip.returned <= guidance || (sim > months && sim <= guidance)) &&
        settledFromBlueCard(sorted, trip.departed);
      const gone = review?.lost ?? review?.doubt;
      const deadline = gone
        ? addDays(gone, -1)
        : review && trip.returned > months
          ? trip.returned
          : fromBlueCard && trip.returned > guidance
            ? guidance
            : months;
      // A title that runs out while you are away has lapsed by then (§ 51
      // Abs. 1 Nr. 1); neither the 6 months nor an approved date reach past
      // it (AVwV 51.1.6.7).
      let k = days.index(trip.departed);
      while (k + 1 < days.count && kinds[k + 1] && k !== printedEnd) k++;
      const end =
        !DE_UNLIMITED_KINDS.includes(last) && k < days.count - 1
          ? days.date(k)
          : undefined;
      const expires =
        !!end &&
        (end < deadline ||
          ((!!switched || !!review?.doubt) &&
            !review?.lost &&
            end < trip.returned));
      const by = expires ? end! : deadline;
      const late = trip.returned > by;
      // Coming back after the simulation date and the old expiry with the
      // renewal still pending: the permit only continues until the decision
      // (§ 81 Abs. 4), so the months are a conditional limit (PD-124). A return
      // by the simulation date, still pending then, was on the old permit.
      const pendingRenewal =
        trip.returned > sim && !!pending[days.index(trip.returned)];
      // § 51 Abs. 1a Satz 2: study (§ 16b) and research (§ 18d) permits.
      const mobile =
        !review && !switched && (kind === 'study' || kind === 'research');
      const studyEnd =
        mobile && !expires && end && end < trip.returned ? end : undefined;
      const mobility = mobile && !expires && !studyEnd && late;
      const again =
        review?.again && sorted.find((p) => p.from === review.again);
      const open = !!switched && !expires && late && !again;
      const guided = late && fromBlueCard === true;
      const unanswered =
        late &&
        !expires &&
        !guided &&
        !!review?.doubt &&
        !review.lost &&
        (!open || review.doubt < switched.from);
      const lapses =
        late &&
        (!!review?.lost ||
          (!mobility &&
            !open &&
            !unanswered &&
            !(guided && trip.returned <= guidance)));
      exit = {
        trip,
        kind,
        by,
        expires,
        pendingRenewal: pendingRenewal && !open,
        mobility,
        studyEnd,
        taken,
        switched,
        open,
        guided,
        limit: months,
        unlisted: lapses && fromBlueCard === undefined,
        review,
        left,
        exempt: !late && trip.returned > months,
        unanswered,
        next: again || next,
        lapses,
        unsure:
          !lapses &&
          ((pendingRenewal && !late) ||
            mobility ||
            open ||
            guided ||
            unanswered),
      };
    }
    const prior = undetermined.filter(
      (u) => trip.departed > u.from && (!u.until || trip.departed <= u.until),
    );
    if (prior.length && !exit.lapses) {
      exit.after = prior.map((u) => u.exit);
      exit.unsure = true;
    }
    const from = ownDoubtFrom(exit);
    if (from)
      undetermined.push({
        exit,
        from,
        until: next && addDays(next.from, -1),
      });
    exits[n] = exit;
    if (exit.lapses) {
      const until = exit.open ? switched : exit.next;
      clear(
        days.index(exit.by) + 1,
        until ? days.index(until.from) - 1 : days.count - 1,
      );
    }
  }
  // Ended by another event (§ 51 Abs. 1 Nr. 2–5a) on a day not entered: no
  // longer held on the simulation date, or when the next permit starts.
  const ended = sorted.filter(
    (p) => p.from <= sim && confirmed.ended?.includes(p.from),
  );
  for (const p of ended) {
    const next = sorted.find((q) => q.from > p.from);
    const last = next ? days.index(next.from) - 1 : days.count - 1;
    clear(next && next.from <= sim ? last : days.index(sim), last);
  }

  // EU long-term residence lapses after its months outside the EU, which the
  // trips do not show: after that deadline whether it is still held is
  // unknown until a later permit starts.
  const doubt = new Array<boolean>(days.count).fill(false);
  const doubtful: Exit[] = [];
  // The same after a study permit that may have lapsed or not (§ 51 Abs. 1a).
  const doubtFrom = ownDoubtFrom;
  for (const n of order) {
    const e = exits[n];
    const from = e && doubtFrom(e);
    if (!e || !from) continue;
    doubtful.push(e);
    const until = e.next && addDays(e.next.from, -1);
    if (e.open && e.unanswered) {
      // The one switched to is certain again within its own months.
      const { from: start } = e.switched!;
      days.mark(doubt, addDays(from, 1), addDays(start, -1));
      days.mark(doubt, [start, addDays(e.limit!, 1)].sort()[1], until);
    } else days.mark(doubt, addDays(from, 1), until);
  }
  /**
   * More than six months abroad end the wait for the permit, unless another
   * title was held from leaving to coming back (§ 9b Abs. 1 Satz 3).
   */
  const endsWait = (t: DeTrip, lapsed = true) => {
    const from = days.index(t.departed);
    return (
      interrupts(t) &&
      kinds
        .slice(from, days.index(t.returned) + 1)
        .some((k, i) => !k || k === 'asylum' || (lapsed && doubt[from + i]))
    );
  };
  const endedWait = waiting.filter((t) => endsWait(t));
  /** Where the stretch the permit is in does not go back to the procedure. */
  const claimText = (run: number[], [long] = endedWait) => {
    const since = last ? run[days.index(last.grant.from)] : -1;
    if (!last || !long || since <= days.index(last.claim.from)) return '';
    const months = v.naturalisationAbsenceMonths.value;
    return L(
      `${last.claim.from} 开始的庇护程序没有接上 ${last.grant.from} 签发的许可：中间有 ${long.departed} 至 ${long.returned} 的离境，超过 ${months} 个月。所以从 ${days.date(since)} 重新起算（PD-126）。请核对庇护程序的结束日期和中间的记录。`,
      `The asylum procedure that began on ${last.claim.from} is not joined to the permit granted on ${last.grant.from}: you were abroad in between for more than ${months} months (${long.departed} to ${long.returned}). So the count starts again on ${days.date(since)} (PD-126). Check the end date of the asylum procedure and what you entered in between.`,
    );
  };
  /** Where the count starts again after a procedure that led to no permit. */
  const failedText = (run: number[], law: string) => {
    const eve = run[simIndex] - 1;
    if (eve < 0 || kinds[eve] !== 'asylum' || phase[eve]) return '';
    const day = days.date(eve);
    const row = sorted.filter((p) => p.from <= day).at(-1)!;
    const { from } = procedure(row, sorted);
    const to = undated(row) ? undefined : row.to;
    const next = sorted.find((p) => p.kind === 'asylum' && p.from > day);
    return L(
      `${from} ${to ? `至 ${to} ` : '开始'}的庇护程序没有计入：后面没有填因它签发的庇护、难民或辅助保护许可，按没有获准处理，只计获准的那一次（${law}，PD-126）。${next ? `和 ${next.from} 开始的是同一次的，请填成一行；` : ''}获准过的，请补填那张许可。`,
      `The asylum procedure ${to ? `from ${from} to ${to}` : `that began on ${from}`} does not count: no asylum, refugee or subsidiary protection permit granted on it is entered, so it is taken as not granted, and only the one that was granted counts (${law}, PD-126). ${next ? `If it is the same as the one that began on ${next.from}, enter them in one row; if` : 'If'} it was granted, add that permit.`,
    );
  };
  /** Still away on the simulation date, with or without a planned return. */
  const notBack = (trip: DeTrip) => ongoing(trip) || trip.returned > sim;
  const tripText = ({ trip }: { trip: DeTrip }) =>
    ongoing(trip)
      ? L(
          `${trip.departed} 至模拟日 ${sim}`,
          `${trip.departed} to the simulation date`,
        )
      : L(
          `${trip.departed} 至 ${trip.returned}`,
          `${trip.departed} to ${trip.returned}`,
        );
  const heldText = (e: Exit) =>
    L(
      `出境时持${N(KIND_NAMES[e.kind])}${e.switched ? `，${e.switched.from} 起换成${N(KIND_NAMES[e.switched.kind])}` : ''}`,
      `holding ${N(KIND_NAMES[e.kind])} when you left${e.switched ? `, then ${N(KIND_NAMES[e.switched.kind])} from ${e.switched.from}` : ''}`,
    );
  // A permit renewed or switched to while away looks valid on its card, so
  // the checks say why it is not, or may not be.
  const leftForGood = exits.flatMap((e) => (e?.lapses && e.left ? [e] : []));
  const lostRenewals = exits.flatMap((e) =>
    e?.lapses && !e.left && !e.expires && e.taken.length ? [e] : [],
  );
  const switches = doubtful.filter((e) => e.open && !e.lapses);
  const guided = doubtful.filter((e) => e.guided);
  const unanswered = doubtful.filter((e) => e.unanswered);
  const unlisted = exits.flatMap((e) => (e?.unlisted ? [e] : []));
  const cards = lostRenewals.length > 0 || switches.length > 0;
  /** What is not answered about a trip that may have ended the title. */
  const missing = (e: Exit) =>
    e.kind === 'eu-long-term'
      ? L(
          '在欧盟以外待了多久、有没有适用的例外',
          'how long you were outside the EU, or whether an exception applies,',
        )
      : L(
          '是否批准过更长的返回期限、有没有适用的例外',
          'whether a later date for coming back was approved, or an exception applies,',
        );
  // Each hint only where it was not answered.
  const hints = [
    ...([...lostRenewals, ...switches, ...guided].some(
      (e) => e.review?.approvedReturnBy === undefined,
    )
      ? [
          L(
            '外国人管理局批准过更长返回期限的，请在"逐份文书存续核查"的出境记录里填写批准的日期',
            'If the immigration authority approved a later date for coming back, enter it for that trip in the “Per-document retention review”.',
          ),
        ]
      : []),
    ...(cards
      ? [
          L(
            '在境外重新办了国家签证再回来的，请把新许可的生效日填为入境当天',
            'If you came back on a new national visa obtained abroad, enter the day you arrived as the start of the new permit.',
          ),
        ]
      : []),
  ];
  const awayText = [
    ...leftForGood.map((e) =>
      L(
        `你填了 ${e.trip.departed} 的离境属于非暂时性原因，许可在离境当天失效（§ 51）${
          e.open
            ? `；离境期间换成的${N(KIND_NAMES[e.switched!.kind])}是不是有效，法条没有写（PD-757）`
            : e.taken.length
              ? '，离境期间续期的许可也一起失效'
              : ''
        }。`,
        `You entered that you left on ${e.trip.departed} for a reason that was not temporary, so the permit ended that day (§ 51)${
          e.open
            ? `; the law does not say whether ${N(KIND_NAMES[e.switched!.kind])} issued while you were away is valid (PD-757)`
            : e.taken.length
              ? ', and the permit renewed while you were away ended with it'
              : ''
        }.`,
      ),
    ),
    ...lostRenewals.map((e) => {
      const term =
        e.kind === 'eu-long-term'
          ? L(`${v.euLapseYears.value} 年`, `${v.euLapseYears.value} years`)
          : L(`${lapseMonths(e.kind)} 个月`, `${lapseMonths(e.kind)} months`);
      const late = e.by < sim;
      const still = late && notBack(e.trip);
      const [came, were] = still
        ? ['have not come', 'have been']
        : late
          ? ['came', 'were']
          : ['come', 'are'];
      const after = still ? 'by' : 'after';
      // The review can give another deadline than the usual one.
      const [zh, en] =
        e.by === e.review?.approvedReturnBy
          ? [
              still ? '到批准的日期还没有返回' : '返回晚于批准的日期',
              `You ${came} back ${after} the approved date`,
            ]
          : e.review && e.by !== addMonths(e.trip.departed, lapseMonths(e.kind))
            ? [
                still ? '过了期限还没有返回' : '返回已过期限',
                `You ${came} back ${after} the deadline`,
              ]
            : [
                still ? `已超过 ${term}` : `离境超过 ${term}`,
                `You ${were} away for more than ${term}`,
              ];
      // What became of a permit that started while you were away.
      const [alsoZh, alsoEn] = e.open
        ? [
            `（§ 51）；离境期间换成的${N(KIND_NAMES[e.switched!.kind])}是不是有效，法条没有写（PD-757）`,
            ` (§ 51); the law does not say whether ${N(KIND_NAMES[e.switched!.kind])} issued while you were away is valid (PD-757)`,
          ]
        : e.switched
          ? ['（§ 51）', ' (§ 51)']
          : [
              '，离境期间续期的许可也一起失效（§ 51）',
              late
                ? ', and the permit renewed while you were away lapsed with it (§ 51)'
                : ', and the permit renewed while you are away lapses with it (§ 51)',
            ];
      return late
        ? L(
            `${still ? `${e.trip.departed} 离境，` : `${tripText(e)} `}${zh}，许可在 ${e.by} 之后已经失效${alsoZh}。`,
            `${en} (${tripText(e)}), so the permit had already lapsed after ${e.by}${alsoEn}.`,
          )
        : L(
            `${tripText(e)} ${zh}，许可会在 ${e.by} 之后失效${alsoZh}。`,
            `${en} (${tripText(e)}), so the permit lapses after ${e.by}${alsoEn}.`,
          );
    }),
    ...switches.map((e) => {
      const [zh, en] = !notBack(e.trip)
        ? ['返回时已', 'came back after']
        : e.limit! < sim
          ? ['到模拟日已', 'have not come back by']
          : ['返回时会', 'will come back after'];
      return L(
        `${tripText(e)} 离境期间换成了另一种许可（${heldText(e)}），${zh}超过它从离境日起算的期限（${e.limit}），但换许可以前的离境时间算不算进去，法条没有写（PD-757）。`,
        `On the trip ${tripText(e)} you changed to another kind of permit (${heldText(e)}) and ${en} its deadline counted from the day you left (${e.limit}), but the law does not say whether the time away before the change counts (PD-757).`,
      );
    }),
    ...guided.map(({ trip, lapses }) =>
      N(
        guidanceReason(
          trip.departed,
          lapses || ongoing(trip) ? undefined : trip.returned,
        ),
      ),
    ),
    ...unanswered.map((e) =>
      // From the day of leaving: for good, where only an exception helps.
      e.by < e.trip.departed
        ? L(
            `你填了 ${e.trip.departed} 的离境属于非暂时性原因，许可可能在离境当天失效（§ 51），有没有适用的例外还没有填。请在"逐份文书存续核查"的出境记录里补上。`,
            `You entered that you left on ${e.trip.departed} for a reason that was not temporary, so the permit may have ended that day (§ 51): whether an exception applies is not answered. Complete the answers for that trip in the “Per-document retention review”.`,
          )
        : L(
            `${tripText(e)} 的离境可能使许可在 ${e.by} 之后失效（§ 51），${missing(e)}还没有答全。请在"逐份文书存续核查"的出境记录里补上。`,
            `The trip ${tripText(e)} ${e.by < sim ? 'may have ended' : 'may end'} the permit after ${e.by} (§ 51): ${missing(e)} is not fully answered. Complete the answers for that trip in the “Per-document retention review”.`,
          ),
    ),
    ...unlisted.map((e) =>
      L(
        `${tripText(e)} 离境超过 ${v.lapseMonths.value} 个月，定居许可按失效处理（§ 51）；它如果是由欧盟蓝卡转来的，请把之前的蓝卡也填进许可记录，结果可能不同（PD-758）。`,
        `The trip ${tripText(e)} lasts more than ${v.lapseMonths.value} months, so the settlement permit is taken as lapsed (§ 51); if it replaced an EU Blue Card, enter that card in the permit history too, since the result may then differ (PD-758).`,
      ),
    ),
    ...(hints.length ? [hints.join(L('；', ' ')) + L('。', '')] : []),
  ].join(L('', ' '));
  // Kept or lost on the answers about a trip, and not on its length alone.
  const answered = exits.some((e) => e && (e.left || e.exempt || e.unanswered));
  const awaySources: SourceRef[] = [
    aufenthG('§ 51 Abs. 1 Nr. 7, Abs. 9–10', '51'),
    ...(answered
      ? [
          aufenthG('§ 51 Abs. 1 Nr. 6, Abs. 1a–4, 7', '51'),
          { srcId: 'SRC-108', locator: 'Nr. 51.1.5–51.1.6 (p235–p236)' },
        ]
      : []),
    ...(guided.length || unlisted.length
      ? [aufenthG('§ 18c Abs. 2', '18c')]
      : []),
    ...(cards
      ? [aufenthG('§ 71 Abs. 1–2', '71'), aufenthG('§ 81 Abs. 4 Satz 1', '81')]
      : []),
    { srcId: 'SRC-107', locator: 'Nr. 18g.V.2 (p153)' },
    ...(cards ? [{ srcId: 'SRC-108', locator: 'Nr. 71.1.4.1 (p321)' }] : []),
  ];
  // Away on the simulation date on a title still held: later dates rest on
  // the return, and there are none until one is entered.
  const simIndex = days.index(sim);
  const underWay = req.trips.find((t) => t.departed <= sim && notBack(t));
  const noReturn =
    underWay && ongoing(underWay) && kindAt(simIndex) ? underWay : undefined;
  const reasons = [
    ...ended.map((p) =>
      L(
        `${p.from} 生效的${N(KIND_NAMES[p.kind])}已因撤回、废止、驱逐等原因失效（§ 51），时间要从下一张许可起重新计算。`,
        `The permit from ${p.from} (${N(KIND_NAMES[p.kind])}) ended for another reason, such as withdrawal, revocation or expulsion (§ 51), so the time starts again with the next permit.`,
      ),
    ),
    ...(awayText ? [awayText] : []),
  ].join(L('', ' '));
  const noReturnText =
    noReturn &&
    L(
      `${noReturn.departed} 离境以后还没有填返回日期，推算不出以后的日期；请在"逐份文书存续核查"的出境记录里填计划返回的日期。`,
      `No date of return is entered for the trip that began on ${noReturn.departed}, so later dates cannot be worked out; enter the planned date for that trip in the “Per-document retention review”.`,
    );
  const reasonSources = [
    ...(ended.length ? [aufenthG('§ 51 Abs. 1 Nr. 2–5a', '51')] : []),
    ...(awayText ? awaySources : []),
  ];
  /** A time check, led by that reason, and any `more`, when it is not met. */
  const explained = (check: PilotCheck, more = ''): PilotCheck => {
    const why = [reasons, more, noReturnText].filter(Boolean).join(L('', ' '));
    return why && check.met !== true
      ? {
          ...check,
          text: L(
            `${why}条件：${check.text}`,
            `${why} Requirement: ${check.text}`,
          ),
          sources: [...check.sources, ...reasonSources],
        }
      : check;
  };
  const openDetails = [
    ...(doubtful.some((e) => e.open) ? ['PD-757'] : []),
    ...(guided.length ? ['PD-758'] : []),
    ...(unanswered.length ? ['PD-353'] : []),
  ];
  /** Why holding the title on day `k` is uncertain. */
  const doubtText = (k: number) => {
    const e = doubtful.filter((x) => doubtFrom(x)! < days.date(k)).at(-1)!;
    const earlier = e.after
      ? L(
          `之前 ${e.after.map(tripText).join('、')} 的出境也可能已使其失效。`,
          ` The earlier trip${e.after.length > 1 ? 's' : ''} ${e.after.map(tripText).join(', ')} may already have ended it.`,
        )
      : '';
    if (e.mobility)
      return L(
        `你的${N(KIND_NAMES[e.kind])}可能已因 ${tripText(e)} 的出境失效：若这段时间是按欧盟学生或研究人员流动（指令 2016/801）在其他成员国学习或研究，许可不失效（§ 51 Abs. 1a Satz 2），否则在 ${e.by} 之后失效，本计算无法判断（见"出境与居留失效"）。${earlier}`,
        `Your ${N(KIND_NAMES[e.kind]).replace(/^an? /, '')} may have lapsed on the trip ${tripText(e)}: it does not lapse if you were studying or doing research in another member state under Directive (EU) 2016/801 (§ 51 Abs. 1a Satz 2), otherwise it lapsed after ${e.by}, which this calculator cannot tell (see “Trips abroad and loss of residence”).${earlier}`,
      );
    if (e.unanswered)
      return L(
        `你持有的${N(KIND_NAMES[e.kind])}可能已因 ${tripText(e)} 的出境失效：${missing(e)}还没有答全（PD-353，见"出境与居留失效"）。${earlier}`,
        `Your ${N(KIND_NAMES[e.kind]).replace(/^an? /, '')} may have lapsed on the trip ${tripText(e)}: ${missing(e)} is not fully answered (PD-353, see “Trips abroad and loss of residence”).${earlier}`,
      );
    if (e.left)
      return L(
        `你在 ${e.trip.departed} 因非暂时性原因离境，当时的许可在离境当天失效；离境期间换成的${N(KIND_NAMES[e.switched!.kind])}是不是有效，法条没有写（PD-757，见"出境与居留失效"）。${earlier}`,
        `You left on ${e.trip.departed} for a reason that was not temporary, which ended the permit held then; the law does not say whether ${N(KIND_NAMES[e.switched!.kind])} issued while you were away is valid (PD-757, see “Trips abroad and loss of residence”).${earlier}`,
      );
    if (e.open)
      return L(
        `你${heldText(e)}，这张许可可能已因 ${tripText(e)} 的出境失效：返回时已超过它从离境日起算的期限，但换许可以前的离境时间算不算，法条没有写（PD-757，见"出境与居留失效"）。${earlier}`,
        `You were ${heldText(e)}, and that permit may have lapsed on the trip ${tripText(e)}: you came back after its deadline counted from the day you left, but the law does not say whether the time away before the change counts (PD-757, see “Trips abroad and loss of residence”).${earlier}`,
      );
    if (e.guided)
      return L(
        `你持有的定居许可可能已因 ${tripText(e)} 的出境失效：按法条已失效，按内政部的说明还有效（PD-758，见"出境与居留失效"）。${earlier}`,
        `Your settlement permit may have lapsed on the trip ${tripText(e)}: it has under the law, but not under the ministry’s guidance (PD-758, see “Trips abroad and loss of residence”).${earlier}`,
      );
    return L(
      `你持有的欧盟长期居留可能已因 ${tripText(e)} 的出境失效：这段时间若都在欧盟以外，许可在 ${e.euBy} 之后失效（§ 51 Abs. 9 Satz 1 Nr. 3），在其他欧盟国家的不失效，本计算无法判断（见"出境与居留失效"）。${earlier}`,
      `Your EU long-term residence may have lapsed on the trip ${tripText(e)}: if all of that time was outside the EU it lapsed after ${e.euBy} (§ 51 Abs. 9 Satz 1 Nr. 3); time in other EU countries does not count against it, which this calculator cannot tell (see “Trips abroad and loss of residence”).${earlier}`,
    );
  };
  /** "If C, and A or B, it could be d", with every reading it rests on. */
  const conditional = (
    d: IsoDate,
    n: Needed,
    phrase: Partial<Record<Cond, [string, string]>>,
  ) => {
    const say = (cs: Cond[], i: 0 | 1) => cs.map((c) => phrase[c]![i]);
    const zh = [...say(n.all, 0)];
    const en = [...say(n.all, 1)];
    if (n.any.length) {
      zh.push(say(n.any, 0).join(n.all.length ? '或' : '，或'));
      en.push(
        (n.all.length ? 'either ' : '') +
          say(n.any, 1).join(n.all.length ? ' or ' : ', or '),
      );
    }
    return L(
      `若${zh.join('，且')}，最早 ${d}。`,
      ` If ${en.join(', and ')}, it could be ${d}.`,
    );
  };
  const lapsePhrase: [string, string] = [
    `出境（${doubtful.map(tripText).join('、')}）没有使许可失效（见"出境与居留失效"）`,
    `the trip ${doubtful.map(tripText).join(', ')} did not end your title (see “Trips abroad and loss of residence”)`,
  ];
  const pendingPhrase: [string, string] = [
    '尚待决定的续期获批（许可到期后的等待期间才计入，§ 81 Abs. 4，PD-124）',
    'the renewal being decided is granted (only then does the wait after the permit ran out count, § 81 Abs. 4, PD-124)',
  ];
  const doubtCheck = (k: number) =>
    explained({
      text: openDetails.length
        ? L(
            '模拟日所持的许可没有因离境失效',
            'The title you hold on the simulation date did not lapse on a trip',
          )
        : L(
            '模拟日所持的欧盟长期居留仍有效（离开欧盟的期间未超过期限）',
            'The EU long-term residence you hold is still valid on the simulation date (time outside the EU within the limit)',
          ),
      met: doubt[k] ? undefined : true,
      sources: [
        ...(openDetails.length ? v.lapseMonths.sources : []),
        ...v.euLapseMonths.sources,
        ...v.euLapseBlueCardMonths.sources,
      ],
    });

  /**
   * Half days counted each day towards a holding period (`weight`: 2 in
   * full, 1 at half, 0 breaks it) and the first day of the unbroken stretch
   * each day belongs to (-1 = broken). A trip that ended the title breaks
   * the stretch; days abroad on other trips count while `abroad` allows. The
   * title lapses when the deadline passes, not on leaving (AVwV 51.1.6.6), so
   * a trip under way that will end it counts for nothing, but breaks nothing
   * up to the simulation date.
   */
  const count = (
    weight: (k: DePermitKind) => number,
    abroad: (n: number, i: number) => boolean,
    /** Take trips that may have ended the title as having ended it. */
    lapsed = false,
    /** Kinds that count for nothing but do not break the stretch. */
    pause: (k: DePermitKind) => boolean = () => false,
    /** Trips that break the stretch although the title survived them. */
    breaks: (n: number) => boolean = () => false,
    /**
     * What a day waiting for the permit on protection counts, where the
     * asylum procedure before it counts in full; an open one as if waiting.
     */
    waited?: number,
    /** Taking a long trip on an open day as made while waiting. */
    strict = false,
    /** Taking an earlier procedure without an end as the same one. */
    same = false,
  ) => {
    const phaseAt = (i: number) =>
      waited === undefined
        ? undefined
        : (phase[i] ?? (same && maybe[i] ? 'claim' : undefined));
    const run = new Array<number>(days.count).fill(-1);
    const sums = [0];
    // A trip that breaks the stretch does so even without a full day
    // abroad: the stretch starts again on the day of return.
    const restarts = new Set(
      req.trips.flatMap((t, n) => (breaks(n) ? [days.index(t.returned)] : [])),
    );
    const ending = req.trips.map((t) => endsWait(t, lapsed));
    let over = false;
    for (let i = 0; i < days.count; i++) {
      const n = tripOn[i];
      const on = phaseAt(i);
      const wait = on === 'wait' || (strict && on === 'open');
      // Once the wait has ended, only another title counts, and only as such.
      over = !!on && (over || (wait && n >= 0 && ending[n]));
      const k = over && kinds[i] === 'asylum' ? undefined : kinds[i];
      if (on && !over) {
        if (n < 0 || !breaks(n)) {
          const before = run[i - 1] ?? -1;
          const starts = restarts.has(i) || (before < 0 && !phaseAt(i - 1));
          run[i] = starts ? i : before;
        }
        const counts =
          run[i] >= 0 && (n < 0 || abroad(n, i)) && !(k && pause(k));
        sums.push(sums[i] + (counts ? (on === 'claim' ? 2 : waited!) : 0));
        continue;
      }
      const w = k ? weight(k) : 0;
      const e = n >= 0 ? exits[n] : undefined;
      const paused = !!k && pause(k);
      const ends = !!e && (e.lapses || (lapsed && doubtful.includes(e)));
      const running = ends && e.trip === underWay && i <= simIndex;
      const broken =
        (w === 0 && !paused) ||
        (ends && !running) ||
        (n >= 0 && breaks(n)) ||
        (lapsed && doubt[i]);
      if (!broken)
        run[i] = i > 0 && run[i - 1] >= 0 && !restarts.has(i) ? run[i - 1] : i;
      sums.push(
        sums[i] +
          (broken || paused || running || (n >= 0 && !abroad(n, i)) ? 0 : w),
      );
    }
    return { run, sums };
  };
  type Count = ReturnType<typeof count>;
  /** The latest start of a stretch ending the day before `k` worth `need`. */
  const stretch = (c: Count, k: number, need: number) => {
    const r = c.run[k - 1];
    // A stretch that starts again on `k` (a trip broke it) leaves nothing
    // before `k`.
    if (r < 0 || c.run[k] === k || c.sums[k] - c.sums[r] < need)
      return undefined;
    let lo = r;
    let hi = k - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (c.sums[k] - c.sums[mid] >= need) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };
  // Trips that ended a settlement permit or EU long-term residence, or may
  // have, by departure: some of the time before them can count again.
  const permanentLost = order.flatMap((n) => {
    const e = exits[n];
    return e &&
      DE_UNLIMITED_KINDS.includes(e.kind) &&
      (e.lapses || doubtful.includes(e))
      ? [e]
      : [];
  });
  const lostBefore = (d: IsoDate) =>
    permanentLost.filter((e) => e.trip.returned <= d).at(-1);
  /** The first day `c` runs again after the trip. */
  const runsAgain = (c: Count, { trip }: Exit) => {
    let i = days.index(trip.returned);
    while (i < days.count && c.run[i] !== i) i++;
    return i;
  };
  const complete = (d: IsoDate, years: number) =>
    d === sim
      ? L(
          `模拟日已满 ${years} 年`,
          `you have the ${years} years on the simulation date`,
        )
      : L(`最早 ${d} 满 ${years} 年`, `you have the ${years} years from ${d}`);
  const besides = (what: Cond, { all }: Needed) =>
    all.some((c) => c !== what)
      ? L(
          '、其他待确认的几点也成立时，',
          ' and the other open points go your way',
        )
      : '';
  /**
   * The date with earlier time counted and the certain one without it, as the
   * latter is not shown while the rest is open.
   */
  const eitherWay = (
    what: Cond,
    why: Needed,
    years: number,
    counted: IsoDate,
    not?: IsoDate,
  ) =>
    L(
      `计入以后${besides(what, why)}${complete(counted, years)}${not ? `；不计入的，最早 ${not}` : ''}。`,
      `if it counts${besides(what, why)}, ${complete(counted, years)}${not ? `; if not, from ${not}` : ''}.`,
    );
  /** Whether an earlier procedure without a decision is the same: both dates. */
  const sameText = (
    law: string,
    why: Needed | undefined,
    years: number,
    counted: IsoDate | undefined,
    not?: IsoDate,
  ) => {
    if (!unclear || !why || ![...why.all, ...why.any].includes('same'))
      return '';
    const { whole, claim } = unclear;
    return L(
      `你没有填 ${whole.from} 开始的庇护程序的决定日期，看不出它是没有获准，还是和 ${claim.from} 开始的是同一次。只计获准的那一次（${law}，PD-126）：是同一次${besides('same', why) || '的，'}${complete(counted!, years)}${not ? `；前一次没有获准的，最早 ${not}` : ''}。请补填前一次的决定日期；是同一次的，请填成一行；获准过的，请补填那张许可。`,
      `You left the date of the decision on the asylum procedure that began on ${whole.from} blank, so whether it was not granted or is the same as the one that began on ${claim.from} cannot be told. Only the one that was granted counts (${law}, PD-126): if they are the same${besides('same', why)}, ${complete(counted!, years)}${not ? `; if the first was not granted, from ${not}` : ''}. Enter the date of the first decision; if they are the same, enter them in one row; if it was granted, add that permit.`,
    );
  };
  const samePhrase: [string, string] = unclear
    ? [
        `${unclear.whole.from} 开始的庇护程序和 ${unclear.claim.from} 开始的是同一次（没有填前一次的决定日期，PD-126）`,
        `the asylum procedures that began on ${unclear.whole.from} and ${unclear.claim.from} are the same (the date of the first decision was left blank, PD-126)`,
      ]
    : ['', ''];
  // § 9 Abs. 4 Nr. 2: each trip that did not end the title counts for at
  // most 6 months.
  const creditUntil = req.trips.map((t) =>
    addMonths(t.departed, v.abroadCreditMonths.value),
  );
  const firstDate = (ok: (d: IsoDate) => boolean): IsoDate | undefined => {
    for (let i = simIndex; i < (noReturn ? simIndex + 1 : days.count); i++) {
      const d = days.date(i);
      if (ok(d)) return d;
    }
    return undefined;
  };
  // Met on the simulation date only under an uncertain reading: unknown,
  // even when a later date is certain.
  const statusOf = (earliest?: IsoDate, possible?: IsoDate): PilotStatus =>
    earliest === sim
      ? 'MET'
      : possible && (possible === sim || !earliest)
        ? 'UNKNOWN'
        : earliest
          ? 'FUTURE'
          : 'NOT_MET';
  const dateOf = (status: PilotStatus, earliest?: IsoDate) =>
    status === 'MET' || status === 'FUTURE' ? earliest : undefined;
  const held = kindAt(days.index(sim));
  // Taken as renewed on time, the last permit's renewal is not waited for.
  const undecided = (k: number) => !renewed && pending[k];
  // Not when a trip has ended it before.
  const renewedCard =
    renewed && kindAt(days.index(renewed.to) + 1)
      ? { to: renewed.to }
      : undefined;
  const projection =
    L(
      '最早日期假设模拟日之后一直在德国（已录入的未来出境除外）。新许可生效时之前的许可即结束（不论卡上的到期日）；没有到期日的许可一直延续到下一张许可生效。',
      'Projected dates assume you stay in Germany after the simulation date (apart from trips you entered). A new permit ends the one before it, whatever that card’s expiry date; a permit without an end date lasts until the next one starts.',
    ) +
    (underWay && !ongoing(underWay)
      ? L(
          `模拟日时你还没有从这次离境返回，以后的日期以 ${underWay.returned} 返回德国为前提。`,
          ` You are not back from a trip on the simulation date, so later dates rest on your coming back on ${underWay.returned}.`,
        )
      : '') +
    (renewedCard ? renewedAfter(L, renewedCard.to) : '');
  const counting = L(
    '年限按日历计：从许可生效日（在首次入境前生效的，从首次入境日）起算，到对应的周年日（或月份对应日）满足；若起点当天不计入，晚 1 天（BGB § 187，PD-120）。出入境当天按在德国计。',
    'Periods are calendar periods: counted from the day a permit starts (or your first arrival, if later) and met on the anniversary (or the same day of the month); if the first day does not count, it is one day later (BGB § 187, PD-120). The days you leave and come back count as days in Germany.',
  );
  const gaps = L(
    '录入的许可之间有空档即中断（§ 85 允许不计 1 年以内的中断，属裁量，PD-124）。到期前已申请续期的请勾选"到期前已申请续期"：录入了续期后的新许可，等待期间照常计入；还在等待决定的，定居许可与欧盟长期居留依赖等待期间的结果为待确认，入籍则按合法居留计入（§ 81 Abs. 4，PD-124）。',
    'Any gap between the permits you entered breaks continuity (§ 85 lets gaps of up to a year be disregarded at discretion, PD-124). If you applied to renew before expiry, tick “Renewal or a new permit applied for before it ran out”: once the new permit is entered the wait counts; while the decision is pending, settlement and EU long-term results that rely on the wait are uncertain, while for naturalisation it counts as lawful residence (§ 81 Abs. 4, PD-124).',
  );
  const lapse = L(
    '导致许可失效的出境（§ 51，见"出境与居留失效"）使计时归零；失效后要等录入的下一张许可生效才重新起算。',
    'A trip that ended your title (§ 51, see “Trips abroad and loss of residence”) resets the count, which starts again only when the next permit you entered begins.',
  );
  const pathways: DePathway[] = [];
  let priorSettlement: DeResult['priorSettlement'];

  // ---------- Niederlassungserlaubnis ----------
  {
    const route = req.settlementRoute;
    const rule = settlementRule(req);
    const routeName = N(ROUTE_NAMES[route]);
    const weightOf = (rule: SettlementRule) => (k: DePermitKind) =>
      rule.full.includes(k) ? 2 : rule.half.includes(k) ? 1 : 0;
    const settleWeight = weightOf(rule);
    const settleAbroad = (n: number, i: number) =>
      days.date(i) <= creditUntil[n];
    // Certain: a trip that may have ended the title did; a later date when
    // it did not is shown separately.
    const never = () => false;
    const waited = route === 'refugee' ? 0 : undefined;
    const settleCount = (lapsed: boolean, same = false) =>
      count(
        settleWeight,
        settleAbroad,
        lapsed,
        never,
        never,
        waited,
        false,
        same,
      );
    const c = settleCount(true);
    const notLapsed = doubtful.length ? settleCount(false) : c;
    // § 9 Abs. 4 Nr. 1: when a settlement permit lapsed abroad, all the time
    // any permit was held before, less the time abroad that ended one (AVwV
    // 9.4.1.3), counts for up to 4 years (365 days each, BGB § 191) once you
    // hold a permit again, towards every settlement permit that asks for
    // years holding one (AVwV 9.4.1). `every` counts any permit in the same
    // reading as `c`.
    const anyWeight =
      route === 'general'
        ? settleWeight
        : weightOf(settlementRule({ ...req, settlementRoute: 'general' }));
    // Whether EU long-term residence that lapsed counts the same is `open`
    // (§ 9a Abs. 1 Satz 3, PD-760).
    const creditsOf = (every: Count, lapsed: boolean) =>
      permanentLost
        .filter((e) => lapsed || e.lapses)
        .map((e, i, ended) => {
          const { departed } = e.trip;
          const open = e.kind !== 'settlement';
          // The trips up to this one that ended a settlement permit, or for an
          // open credit either title.
          const trips = ended
            .slice(0, i + 1)
            .flatMap((x) => (open || x.kind === 'settlement' ? [x.trip] : []));
          const abroad = trips.reduce(
            (sum, t) => sum + daysBetween(t.departed, t.returned) - 1,
            0,
          );
          return {
            departed,
            trips,
            open,
            certain: e.lapses,
            back: runsAgain(every, e),
            credit: Math.max(
              0,
              Math.min(
                2 * v.priorSettlementCreditYears.value * v.daysPerYear.value,
                every.sums[days.index(departed) + 1] - 2 * abroad,
              ),
            ),
          };
        });
    const anyPermit =
      route === 'general' ? c : count(anyWeight, settleAbroad, true);
    const prior = creditsOf(anyPermit, true)
      .filter(({ back }) => back === anyPermit.run[simIndex])
      .at(-1);
    priorSettlement =
      prior && prior.credit > 1
        ? {
            departed: prior.departed,
            days: Math.floor(prior.credit / 2),
            trips: prior.trips,
            open: prior.open,
            certain: prior.certain,
          }
        : undefined;
    // § 16b Abs. 4 Satz 2: no § 9 while studying. § 16a Abs. 1 Satz 3: none
    // in in-company training either, unless you held a § 18a or § 18b permit
    // before it; school-based training (Abs. 2) and some temporary permits
    // differ, so those are uncertain (PD-122).
    const holdsOK = (k: number, allow: Allow): boolean => {
      const kd = kinds[k];
      if (!kd) return false;
      const held =
        (!doubt[k] || allow.has('lapse')) &&
        (!undecided(k) || allow.has('pending'));
      if (rule.hold.includes(kd)) return held;
      if (route !== 'general') return false;
      if (kd === 'temporary') return held && allow.has('permit');
      if (kd !== 'training') return false;
      const since = req.permits
        .filter((p) => p.kind === 'training' && p.from <= days.date(k))
        .map((p) => p.from)
        .sort()
        .at(-1);
      const prior = req.permits.some(
        (p) => p.kind === 'skilled' && !!since && p.from < since,
      );
      return held && (prior || allow.has('permit'));
    };
    // § 26 Abs. 3 counts the asylum procedure. Whether the days until the
    // permit count too is not stated; they break nothing (PD-126).
    const grants = days.sums(
      (i) =>
        (phase[i] === 'wait' || phase[i] === 'open') &&
        (tripOn[i] < 0 || settleAbroad(tripOn[i], i)),
    );
    const timeWith = (c: Count, every: Count, lapsed: boolean) => {
      const credits = new Map<number, ReturnType<typeof creditsOf>[number]>();
      // Until another title is lost, however often the kind of permit changes
      // in between. The asylum procedure may come first.
      for (const one of creditsOf(every, lapsed))
        for (let i = one.back; every.run[i] === one.back; i++)
          if (c.run[i] > days.index(one.departed)) credits.set(c.run[i], one);
      return (d: IsoDate, allow: Allow): boolean => {
        const k = days.index(d);
        if (k < 1 || c.run[k] < 0 || !holdsOK(k, allow)) return false;
        // On a Blue Card only holding it is timed; the months come from the
        // employment you entered.
        if (route === 'blue-card') return true;
        // On its first day a stretch has only the credit, which can be enough
        // (AVwV 9.4.1.3).
        const r = c.run[k - 1] < 0 ? k : c.run[k - 1];
        const { credit = 0, open = false } = credits.get(r) ?? {};
        const have =
          c.sums[k] -
          c.sums[r] +
          (open && !allow.has('credit') ? 0 : credit) +
          (allow.has('grant') ? 2 * (grants[k] - grants[r]) : 0);
        return have >= 2 * daysBetween(addYears(d, -rule.years), d);
      };
    };
    const sureTime = timeWith(c, anyPermit, true);
    const lenientTime =
      notLapsed === c
        ? sureTime
        : timeWith(notLapsed, count(anyWeight, settleAbroad), false);
    // For a refugee, an earlier procedure without a decision may be the same
    // one as that before the permit (§ 26 Abs. 3 Satz 1 Nr. 1, PD-126).
    const asOne = route === 'refugee' && !!unclear;
    const sameSure = asOne
      ? timeWith(settleCount(true, true), anyPermit, true)
      : sureTime;
    const sameLenient =
      asOne && doubtful.length
        ? timeWith(
            settleCount(false, true),
            count(anyWeight, settleAbroad),
            false,
          )
        : sameSure;
    // What a permanent title that lapsed leaves can be more than going on
    // with one that did not.
    const timeOK = (d: IsoDate, allow: Allow) => {
      const [sure, lenient] = allow.has('same')
        ? [sameSure, sameLenient]
        : [sureTime, lenientTime];
      return sure(d, allow) || (allow.has('lapse') && lenient(d, allow));
    };
    const euLost =
      route !== 'blue-card' &&
      permanentLost.some((e) => e.kind === 'eu-long-term');
    const conds: Cond[] = [
      'lapse',
      'pending',
      'permit',
      ...(euLost ? (['credit'] as const) : []),
      ...(route === 'refugee' && grants.at(-1) ? (['grant'] as const) : []),
      ...(asOne ? (['same'] as const) : []),
    ];
    const all: Allow = new Set(conds);
    const time = (d: IsoDate): Verdict =>
      timeOK(d, NONE) ? 'yes' : timeOK(d, all) ? 'maybe' : 'no';
    const need = rule.months;
    const entered =
      route === 'blue-card'
        ? req.blueCardEmploymentMonths
        : req.contributionMonths;
    // The months are assumed to continue every month after the simulation
    // date; Blue Card employment only while holding the card, from the start
    // of the unbroken Blue Card stretch if that is later (§ 18c Abs. 2).
    const countedBy = (d: IsoDate): IsoDate | undefined => {
      if (need === undefined || entered === undefined) return undefined;
      const r = route === 'blue-card' ? c.run[days.index(d)] : -1;
      const from = r >= 0 && days.date(r) > sim ? days.date(r) : sim;
      if (route === 'blue-card' && from === sim && confirmed.employmentWindows)
        return sim;
      return addMonths(from, Math.max(0, need - entered));
    };
    const missing = need !== undefined && entered === undefined;
    const meets = (d: IsoDate, allow: Allow) => {
      const by = countedBy(d);
      return (
        timeOK(d, allow) &&
        (!by || d >= by) &&
        (route !== 'blue-card' ||
          !confirmed.employmentWindows ||
          confirmed.employmentWindows.some(
            ({ from, until }) => from <= d && d < until,
          ))
      );
    };
    const timeEarliest = firstDate((d) => time(d) !== 'no');
    const earliest = missing ? undefined : firstDate((d) => meets(d, NONE));
    const possible = missing ? undefined : firstDate((d) => meets(d, all));
    const phrase: Partial<Record<Cond, [string, string]>> = {
      credit: [
        `以前的欧盟长期居留也像定居许可那样折算（此前持许可的时间最多计 ${v.priorSettlementCreditYears.value} 年；§ 9a Abs. 1 Satz 3，没有定论，PD-760）`,
        `the EU long-term residence you held before counts like a settlement permit (up to ${v.priorSettlementCreditYears.value} years of the time you held permits before; § 9a Abs. 1 Satz 3, not settled, PD-760)`,
      ],
      grant: noDate
        ? [
            '庇护程序和等许可签发的时间都计入（没有填认定决定的日期，PD-126）',
            'both the asylum procedure and the wait for the permit count (the date of the decision was left blank, PD-126)',
          ]
        : [
            `庇护程序结束到许可签发之间的 ${gapDays} 天也计入（联邦条文没有写，柏林外国人管理局把其他准许的居留也计入，PD-126）`,
            `the ${gapDays} days between the end of the asylum procedure and the permit count too (the federal text does not say; the Berlin immigration office counts other permitted residence as well, PD-126)`,
          ],
      lapse: lapsePhrase,
      pending: pendingPhrase,
      same: samePhrase,
      permit: [
        '你当时所持的许可不排除定居许可（学校职业培训 § 16a Abs. 2 不排除；企业内培训、§ 16d、§ 16f 等排除，PD-122）',
        'the permit you hold then does not rule out a settlement permit (school-based training under § 16a Abs. 2 does not; in-company training, § 16d, § 16f and others do, PD-122)',
      ],
    };
    /** Why a settlement date is met only on an uncertain reading. */
    const reason = (d: IsoDate, test: (d: IsoDate, allow: Allow) => boolean) =>
      conditional(d, needed(conds, test, d), phrase);
    const status: PilotStatus = missing
      ? timeEarliest
        ? 'UNKNOWN'
        : 'NOT_MET'
      : statusOf(earliest, possible);
    const length =
      route === 'blue-card'
        ? L('持有欧盟蓝卡', 'holding an EU Blue Card')
        : L(`${rule.years} 年`, `${rule.years} years`);
    const counted =
      route === 'blue-card'
        ? L(
            `符合 § 18g 条件就业并缴费的月数（需 ${need} 个月）`,
            `your months of employment meeting the § 18g criteria with contributions (${need} needed)`,
          )
        : L(
            `已缴的养老保险月数（需 ${need} 个月）`,
            `your months of pension contributions (${need} needed)`,
          );
    const now = time(sim);
    const whyTime =
      timeEarliest && time(timeEarliest) === 'maybe'
        ? needed(conds, timeOK, timeEarliest)
        : undefined;
    const lost = timeEarliest ? lostBefore(timeEarliest) : undefined;
    const timeNeeds = whyTime ? [...whyTime.all, ...whyTime.any] : [];
    const sureOn = whyTime && firstDate((d) => time(d) === 'yes');
    const grantText = !timeNeeds.includes('grant')
      ? ''
      : noDate
        ? L(
            `你没有填认定决定的日期，看不出 ${noDate.grant.from} 签发许可以前有多久是在等签发。等待的时间计不计入，联邦条文没有写，柏林外国人管理局计入（PD-126）。庇护程序和等待都计入${besides('grant', whyTime!) || '的，'}${complete(timeEarliest!, rule.years)}${sureOn ? `；${certainText(noDate.claim)}，最早 ${sureOn}` : ''}。填上认定决定的日期可以判断等了多久。`,
            `You left the date of the decision on protection blank, so how much of the time before the permit was granted on ${noDate.grant.from} was spent waiting for it cannot be told. Whether the wait counts is not stated in federal law; the Berlin immigration office counts it (PD-126). If the procedure and the wait both count${besides('grant', whyTime!)}, ${complete(timeEarliest!, rule.years)}${sureOn ? `; ${certainText(noDate.claim, 'en')}, from ${sureOn}` : ''}. Enter the date of the decision to settle how long it was.`,
          )
        : L(
            `庇护程序的时间计入，没有因为等许可签发而中断。结束到签发之间的 ${gapDays} 天计不计入，联邦条文没有写，柏林外国人管理局计入（PD-126）：`,
            `The time of the asylum procedure counts, and waiting for the permit did not interrupt it. Whether the ${gapDays} days between its end and the permit count is not stated in federal law; the Berlin immigration office counts them (PD-126): `,
          ) + eitherWay('grant', whyTime!, rule.years, timeEarliest!, sureOn);
    const creditText =
      lost && timeNeeds.includes('credit')
        ? L(
            `你以前的欧盟长期居留${lost.lapses ? '' : '可能'}已因 ${tripText(lost)} 的出境失效。此前持许可的时间能不能像定居许可那样计入（最多 ${v.priorSettlementCreditYears.value} 年），没有定论（§ 9a Abs. 1 Satz 3，PD-760）：`,
            `Your earlier EU long-term residence ${lost.lapses ? '' : 'may have '}lapsed on the trip ${tripText(lost)}. Whether the time you held permits before counts as it does for a settlement permit, for up to ${v.priorSettlementCreditYears.value} years, is not settled (§ 9a Abs. 1 Satz 3, PD-760): `,
          ) + eitherWay('credit', whyTime!, rule.years, timeEarliest!, sureOn)
        : '';
    const notChecked: Record<DeSettlementRoute, string> = {
      general: L(
        '生计、德语 B1、法律与社会知识（入籍课程）、住房、公共安全、就业许可（§ 9 Abs. 2 Satz 1 Nr. 2、4–9）；育儿或居家护理的中断折算缴费月、夫妻一方满足缴费（Nr. 3、§ 9 Abs. 3）',
        'Livelihood, German at B1, knowledge of the legal and social order, housing, public safety and permission to work (§ 9 Abs. 2 Satz 1 Nr. 2, 4–9); counting breaks for childcare or home care towards contributions, and one spouse meeting them for both (Nr. 3, § 9 Abs. 3)',
      ),
      skilled: L(
        '有符合 §§ 18a、18b、18d、18g 的工作岗位，德语 B1，生计、住房、公共安全等（§ 18c Abs. 1 Satz 1 Nr. 2、4、5）；是否在德完成职业培训或学业按你的勾选',
        'A job that fits §§ 18a, 18b, 18d or 18g, German at B1, livelihood, housing, public safety and so on (§ 18c Abs. 1 Satz 1 Nr. 2, 4, 5); whether you completed training or a degree in Germany is taken from your answer',
      ),
      'blue-card': L(
        '所填月数是否都符合 § 18g 的条件（薪资门槛等）且同期缴费，基本德语（A1；勾选 B1 时按较短期限），生计、住房、公共安全等（§ 18c Abs. 2）',
        'Whether the months you entered all met the § 18g criteria (salary threshold and so on) with contributions for them, basic German (A1; the shorter period with B1 as you answered), livelihood, housing, public safety and so on (§ 18c Abs. 2)',
      ),
      'german-family': L(
        '与德国人的家庭共同生活在德国持续、没有驱逐利益、德语 B1（§ 28 Abs. 2 Satz 1）',
        'That family life with the German continues in Germany, no interest in expulsion, and German at B1 (§ 28 Abs. 2 Satz 1)',
      ),
      refugee: L(
        'BAMF 未通知撤销保护、生计大部分有保障、德语 A2（3 年路径须 C1 并且生计基本有保障，C1 按你的勾选）以及 § 9 Abs. 2 Satz 1 Nr. 4–6、8、9（§ 26 Abs. 3）；辅助保护与其他人道类居留（§ 26 Abs. 4，裁量）不在本路径',
        'BAMF not reporting grounds to withdraw protection, livelihood mostly secured, German at A2 (C1 and livelihood largely secured for the 3-year route; C1 is taken from your answer), and § 9 Abs. 2 Satz 1 Nr. 4–6, 8, 9 (§ 26 Abs. 3); subsidiary protection and other humanitarian permits (§ 26 Abs. 4, at discretion) are not this route',
      ),
    };
    const checks: PilotCheck[] = [
      explained(
        {
          text:
            (route === 'blue-card'
              ? L(rule.what[0], rule.what[1])
              : L(
                  `${rule.what[0]}，当天仍持有可申请的许可`,
                  `${rule.what[1]}, still holding a permit you can apply on`,
                )) + (route === 'refugee' ? waitedText() : ''),
          met: now === 'yes' ? true : now === 'maybe' ? undefined : false,
          sources: [
            ...rule.sources,
            ...(creditText ? equalTitles : []),
            ...(route === 'refugee' && grants.at(-1) ? grantSources : []),
          ],
        },
        [
          creditText,
          grantText,
          route === 'refugee' && claimText(c.run),
          sameText(
            `§ 26 Abs. 3 Satz ${req.germanC1 ? 3 : 1} Nr. 1 AufenthG`,
            whyTime,
            rule.years,
            timeEarliest,
            sureOn,
          ),
        ]
          .filter(Boolean)
          .join(L('', ' ')),
      ),
    ];
    if (need !== undefined)
      checks.push({
        text:
          route === 'blue-card'
            ? entered === undefined
              ? L(
                  `符合 § 18g 条件就业并缴费满 ${need} 个月（未填写月数）`,
                  `${need} months of employment meeting the § 18g criteria with contributions (not entered)`,
                )
              : L(
                  `符合 § 18g 条件就业并缴费满 ${need} 个月（已填 ${entered} 个月）`,
                  `${need} months of employment meeting the § 18g criteria with contributions (${entered} entered)`,
                )
            : entered === undefined
              ? L(
                  `养老保险缴费满 ${need} 个月（未填写缴费月数）`,
                  `${need} months of pension contributions (not entered)`,
                )
              : L(
                  `养老保险缴费满 ${need} 个月（已缴 ${entered} 个月）`,
                  `${need} months of pension contributions (${entered} paid)`,
                ),
        met: entered === undefined ? undefined : entered >= need,
        sources:
          route === 'general'
            ? v.generalContributionMonths.sources
            : route === 'skilled'
              ? req.trainedInGermany
                ? v.skilledTrainedContributionMonths.sources
                : v.skilledContributionMonths.sources
              : [
                  ...rule.sources,
                  { srcId: 'SRC-107', locator: 'Nr. 18c.2.1.3 (p118)' },
                ],
      });
    const assumptions = [
      counting,
      route === 'general' || route === 'refugee'
        ? L(
            `学习或职业培训期间按一半计（§ 9 Abs. 4 Nr. 3，按半天精确折算，PD-121）；未导致许可失效的每次出境最多计 ${v.abroadCreditMonths.value} 个月（§ 9 Abs. 4 Nr. 2）。`,
            `Study or vocational training counts at half (§ 9 Abs. 4 Nr. 3, worked out in half days, PD-121); each trip abroad that did not end your permit counts for at most ${v.abroadCreditMonths.value} months (§ 9 Abs. 4 Nr. 2).`,
          )
        : route === 'blue-card'
          ? L(
              `就业月数按你填写的截至模拟日、符合 § 18g 条件并缴费的月数（按柏林外国人管理局的说明，也包括持其他许可期间的这类就业，联邦条文未明，PD-123）；之后只在持蓝卡期间按每月 1 个月累计（其他许可下的就业将来是否符合 § 18g 无法判断），假设一直以蓝卡就业并缴费；中间有失业或换雇主空档的，空档前后的月数能否合计未明（PD-123）。递交当天须仍持蓝卡。${req.germanB1 ? '按你勾选的 B1 德语用较短期限。' : ''}`,
              `Employment months are the months meeting the § 18g criteria with contributions that you entered for the simulation date (following the Berlin immigration office, these include such employment under another permit; the federal text does not say, PD-123). After it a month is added only for each month on the Blue Card, since whether future work on another permit meets § 18g cannot be told, assuming you stay employed with contributions. Whether months either side of a gap between jobs add up is not settled (PD-123). You must still hold the Blue Card when applying.${req.germanB1 ? ' The shorter period follows your answer that you have German at B1.' : ''}`,
            )
          : L(
              `该路径的条文没有引用 § 9 Abs. 4：学习期间不计，每次出境按 § 9 Abs. 4 Nr. 2 类推最多计 ${v.abroadCreditMonths.value} 个月（PD-122）。`,
              `This route does not refer to § 9 Abs. 4: study does not count, and each trip abroad counts for at most ${v.abroadCreditMonths.value} months by analogy with § 9 Abs. 4 Nr. 2 (PD-122).`,
            ),
      lapse,
      gaps,
      L(
        '入境用的国家签证按其目的录入为同类许可，入境后的期间计入（§ 6 Abs. 3 Satz 3）。',
        'A national visa entered as the permit it was issued for counts from your arrival (§ 6 Abs. 3 Satz 3).',
      ),
    ];
    if (route === 'general')
      assumptions.push(
        L(
          `出境时持定居许可而失效的，此前各段持许可的时间合计，减去使定居许可失效的出境时间后最多计 ${v.priorSettlementCreditYears.value} 年（§ 9 Abs. 4 Nr. 1，AVwV 9.4.1.3，每年按 ${v.daysPerYear.value} 天，PD-121）。持学习许可（§ 16b）时不能取得；持职业培训许可（§ 16a）的，只有此前持过技术工人许可才能取得，持临时目的许可的另看具体条款；持找工作用的机会卡（§ 20a，含再次签发的）时不能取得，持后续机会卡可以，两者的期间都计入（§ 20a Abs. 6，BMI 20a.5.7、20a.6.1–20a.6.2）；持第 5 节人道许可（含庇护、难民、辅助保护）的，定居许可按 § 26 办理，不走本路径（PD-122）。`,
          `If a settlement permit lapsed abroad, all the time permits were held before, less the time abroad that ended a settlement permit, counts for up to ${v.priorSettlementCreditYears.value} years (§ 9 Abs. 4 Nr. 1, AVwV 9.4.1.3, ${v.daysPerYear.value} days a year, PD-121). You cannot get it on a study permit (§ 16b); on a vocational training permit (§ 16a) only if you held a skilled worker permit before, on a permit for a temporary purpose it depends on the section, and on a job-search opportunity card (§ 20a, one issued again included) you cannot get it while on a follow-up card you can, time on both counting (§ 20a Abs. 6, BMI 20a.5.7, 20a.6.1–20a.6.2); with a Section 5 humanitarian permit (asylum, refugee and subsidiary protection included) the settlement permit is under § 26, not this route (PD-122).`,
        ),
      );
    if (route !== 'general' && route !== 'blue-card')
      assumptions.push(
        L(
          `出境时持定居许可而失效的，此前各段持任何居留许可的时间合计，减去使定居许可失效的出境时间后最多计 ${v.priorSettlementCreditYears.value} 年；这一条适用于各种定居许可，不限 § 9（§ 9 Abs. 4 Nr. 1，AVwV 9.4.1–9.4.1.3，每年按 ${v.daysPerYear.value} 天，PD-121、PD-122）。`,
          `If a settlement permit lapsed abroad, all the time any permit was held before, less the time abroad that ended a settlement permit, counts for up to ${v.priorSettlementCreditYears.value} years; this holds for every settlement permit, not only under § 9 (§ 9 Abs. 4 Nr. 1, AVwV 9.4.1–9.4.1.3, ${v.daysPerYear.value} days a year, PD-121, PD-122).`,
        ),
      );
    if (route === 'refugee')
      assumptions.push(
        L(
          '庇护程序期间从你录入的"庇护程序中"开始日计；按欧盟程序条例，提出、登记、正式递交哪一天算申请未核实（PD-126）。',
          'The asylum procedure counts from the start date you entered for it; which of making, registering or lodging the claim counts under the EU procedures regulation is not settled (PD-126).',
        ),
        ...gapNote,
      );
    if (route === 'general' || route === 'skilled')
      assumptions.push(
        L(
          '缴费月数按你填写的截至模拟日的数字，之后假设每月都缴费。',
          'Contribution months are the number you entered for the simulation date; after it every month is assumed to be paid.',
        ),
      );
    assumptions.push(projection);
    const title = L(
      '定居许可（Niederlassungserlaubnis）',
      'Settlement permit (Niederlassungserlaubnis)',
    );
    if ((held === 'eu-long-term' || held === 'settlement') && doubt[simIndex])
      pathways.push({
        id: 'DE-SETTLEMENT',
        title,
        status: 'UNKNOWN',
        summary:
          doubtText(simIndex) +
          (held === 'settlement'
            ? L(
                '仍有效的话，你已持有定居许可；已失效的话，须重新取得居留许可后再计时。',
                ' If it is still valid you already hold a settlement permit; if it has lapsed, the count starts again with a new residence permit.',
              )
            : L(
                '仍有效的话，它可以与定居许可并持，本计算不计算并持的情形；已失效的话，须重新取得居留许可后再计时。',
                ' If it is still valid it can be held together with a settlement permit, which this calculator does not work out; if it has lapsed, the count starts again with a new residence permit.',
              )),
        checks: [doubtCheck(simIndex)],
        notChecked: [],
        assumptions: [],
        ...(openDetails.length && { pendingDetails: openDetails }),
      });
    else if (held === 'settlement' || held === 'eu-long-term')
      pathways.push({
        id: 'DE-SETTLEMENT',
        title,
        status: 'NOT_APPLICABLE',
        summary:
          held === 'settlement'
            ? L(
                '模拟日你已持有定居许可。',
                'You already hold a settlement permit on the simulation date.',
              )
            : L(
                '模拟日你持有欧盟长期居留。它可以与定居许可并持，两者的出境失效规则不同（§ 51 Abs. 1 Nr. 7 与 Abs. 9），本计算不计算并持的情形。',
                'You hold EU long-term residence on the simulation date. It can be held together with a settlement permit, and the two lapse differently on trips abroad (§ 51 Abs. 1 Nr. 7 and Abs. 9); this calculator does not work out holding both.',
              ),
        checks: [],
        notChecked: [],
        assumptions: [],
      });
    // Section 5 permits settle under § 26 (Abs. 3 for asylum and refugee
    // status, otherwise Abs. 4 at discretion), not under § 9 (PD-122).
    else if (route === 'general' && held && SECTION_5.includes(held))
      pathways.push({
        id: 'DE-SETTLEMENT',
        title,
        status: 'NOT_APPLICABLE',
        summary:
          held === 'protection'
            ? L(
                '模拟日你持有庇护或难民许可（第 5 节）。这类许可的定居许可按 § 26 办理，不适用一般路径 § 9：请改选"庇护权人或难民"路径（§ 26 Abs. 3）。',
                'You hold asylum or refugee status (Section 5) on the simulation date. Its settlement permit is under § 26, not the general route § 9: choose the asylum and refugee route (§ 26 Abs. 3) instead.',
              )
            : L(
                `模拟日你持有${N(KIND_NAMES[held])}（第 5 节）。这类许可的定居许可按 § 26 Abs. 4 办理（属裁量，本计算不计算${held === 'resettlement' ? '；按 § 23 Abs. 2 接收的，也可按接收承诺直接发定居许可' : ''}），不适用一般路径 § 9。`,
                `You hold ${N(KIND_NAMES[held])} (Section 5) on the simulation date. Its settlement permit is under § 26 Abs. 4 (at discretion, not worked out by this calculator${held === 'resettlement' ? '; on admission under § 23 Abs. 2 it can also be granted directly as promised' : ''}), not the general route § 9.`,
              ),
        checks: [
          {
            text: L(
              '模拟日所持许可不属于第 5 节（人道居留）',
              'The permit held on the simulation date is not under Section 5 (humanitarian)',
            ),
            met: false,
            sources: [aufenthG('§ 26 Abs. 3 Satz 1, Abs. 4 Satz 1', '26')],
          },
        ],
        notChecked: [],
        assumptions: [],
        pendingDetails: ['PD-122'],
      });
    else
      pathways.push({
        id: 'DE-SETTLEMENT',
        title,
        status,
        earliestDate: dateOf(status, earliest),
        summary: missing
          ? timeEarliest
            ? time(timeEarliest) === 'maybe'
              ? L(
                  `按${routeName}，${length}的条件只在下述待确认的情形下满足；请同时填写${counted}。`,
                  `On ${routeName}, ${route === 'blue-card' ? 'holding the Blue Card' : `the ${length} held`} is met only in the uncertain case below; enter ${counted} as well.`,
                ) + reason(timeEarliest, timeOK)
              : L(
                  `按${routeName}，${length}的条件最早 ${timeEarliest} 满足；请填写${counted}，才能确认。`,
                  `On ${routeName}, ${route === 'blue-card' ? 'holding the Blue Card' : `the ${length} held`} is met from ${timeEarliest}; enter ${counted} to confirm the date.`,
                )
            : L(
                `按${routeName}和现有记录，10 年内达不到${length}的条件；月数也未填写。`,
                `On ${routeName}, with your record ${route === 'blue-card' ? 'you will not hold a Blue Card' : `the time held will not reach ${length}`} within 10 years; the months were not entered either.`,
              )
          : (earliest === sim
              ? L(
                  `按${routeName}，模拟日已满足定居许可的时间条件。`,
                  `On ${routeName}, you meet the time requirements for a settlement permit on the simulation date.`,
                )
              : earliest
                ? L(
                    `按${routeName}，确定满足定居许可时间条件的最早日期是 ${earliest}${countedBy(earliest) === earliest && earliest !== timeEarliest ? '（由所填月数决定）' : ''}。`,
                    `On ${routeName}, the earliest date that certainly meets the time requirements for a settlement permit is ${earliest}${countedBy(earliest) === earliest && earliest !== timeEarliest ? ' (set by the months you entered)' : ''}.`,
                  )
                : possible
                  ? L(
                      `按${routeName}，只在下述待确认的读法下满足定居许可的时间条件。`,
                      `On ${routeName}, the time requirements for a settlement permit are met only on the uncertain reading below.`,
                    )
                  : L(
                      `按${routeName}和现有记录，10 年内达不到定居许可的时间条件。`,
                      `On ${routeName}, with your record you will not meet the time requirements for a settlement permit within 10 years.`,
                    )) +
            (possible && (!earliest || possible < earliest)
              ? reason(possible, meets)
              : ''),
        checks,
        notChecked: [
          notChecked[route],
          L(
            '其他路径：§ 18c 定居者的配偶（§ 9 Abs. 3a）、自雇（§ 21 Abs. 4）、子女（§ 35）、公务员（§ 19c Abs. 4）、高素质人才（§ 18c Abs. 3）',
            'Other routes: spouses of § 18c settlement permit holders (§ 9 Abs. 3a), the self-employed (§ 21 Abs. 4), children (§ 35), civil servants (§ 19c Abs. 4) and highly qualified people (§ 18c Abs. 3)',
          ),
        ],
        assumptions,
        pendingDetails: [
          'PD-120',
          ...(route === 'general' || route === 'refugee'
            ? ['PD-121', 'PD-122']
            : ['PD-122']),
          ...(route === 'blue-card' ? ['PD-123'] : []),
          ...(creditText ? ['PD-760'] : []),
          'PD-124',
          ...(route === 'refugee' ? ['PD-126'] : []),
          ...openDetails,
        ],
      });
  }

  // ---------- Daueraufenthalt-EU (§§ 9a, 9b) ----------
  {
    const years = v.euLongTermYears.value;
    const prior = v.euPriorResidenceCreditYears;
    // Up to 10 months of 30 days (BGB § 191) all count; up to the most days
    // 10 calendar months can span only on the generous reading (PD-125).
    const totalMin = v.euTotalAbsenceMonths.value * v.daysPerMonth.value;
    const totalMax = monthSpan(v.euTotalAbsenceMonths.value)[1];
    // Study and vocational training count at half (§ 9b Abs. 1 Nr. 4);
    // temporary purposes count for nothing (Satz 2), § 20 job seeking, § 24
    // temporary protection and § 25 Abs. 4 Satz 1 temporary stays taken as
    // such (PD-155), but they do not wipe out the time before them; § 24
    // and § 25 Abs. 4 Satz 1 time counted is shown as the other reading.
    // Other humanitarian time counts, § 9a Abs. 3 Nr. 1 only bars applying
    // on it; the asylum procedure counts as far as it led to the permit
    // (Nr. 5, see `phase`).
    const weight = (counted: boolean) => (k: DePermitKind) =>
      k === 'study' || k === 'training'
        ? 1
        : k === 'asylum' ||
            k === 'temporary' ||
            k === 'job-seeking' ||
            k === 'opportunity-card' ||
            k === 'follow-up-card' ||
            (k === 'temporary-humanitarian' && !counted)
          ? 0
          : 2;
    const pause = (counted: boolean) => (k: DePermitKind) =>
      k === 'temporary' ||
      k === 'job-seeking' ||
      k === 'opportunity-card' ||
      k === 'follow-up-card' ||
      (k === 'temporary-humanitarian' && !counted);
    const short = req.trips.map(
      (t) => t.returned <= addMonths(t.departed, v.euSingleAbsenceMonths.value),
    );
    // § 9b Abs. 1 Satz 5: for an application from its start date, leaving
    // breaks the count of a person granted international protection (§ 2
    // Abs. 13: refugee or subsidiary protection, not Art. 16a GG asylum
    // alone) who was found in another member state without a right of
    // residence; the time away does not count. A trip is `sure` to break
    // it, or `open` when it began before that date (no transitional rule),
    // the finding was not answered or the kind of protection was not
    // stated: then only the certain reading breaks it (PD-157).
    const foundFrom = v.euProtectionFoundFrom.value;
    const protectedOn = (d: IsoDate): boolean | undefined => {
      const held = req.permits.filter(
        (p) => (recognisedFrom.get(p) ?? p.from) <= d && protection(p),
      );
      if (
        held.some(
          (p) => p.kind === 'subsidiary' || p.internationalProtection === true,
        )
      )
        return true;
      return held.some((p) => p.internationalProtection === undefined) ||
        openOn(d)
        ? undefined
        : false;
    };
    // Perhaps not decided by then, as the date was left blank.
    const openOn = (d: IsoDate) =>
      claims.some(
        ({ claim, grant }) =>
          undated(claim) &&
          claim.latest <= d &&
          d < grant.from &&
          grant.internationalProtection !== false,
      );
    const foundState = req.trips.map((t) => {
      const shielded = protectedOn(t.departed);
      if (shielded === false || t.foundWithoutRightElsewhere === false)
        return 'no';
      return shielded && t.foundWithoutRightElsewhere && t.departed >= foundFrom
        ? 'sure'
        : 'open';
    });
    const anyFoundOpen = foundState.includes('open');
    const foundReason = (n: number): [string, string] => {
      const t = req.trips[n];
      return t.foundWithoutRightElsewhere === undefined
        ? [
            '未回答是否在他国被发现无居留权',
            'whether you were found was not answered',
          ]
        : protectedOn(t.departed) !== undefined
          ? [`在 ${foundFrom} 前开始`, `it began before ${foundFrom}`]
          : openOn(t.departed)
            ? [
                '没有填认定决定的日期，看不出离境时是不是已经获得保护，填上可以判断',
                'the date of the decision was left blank, so whether you had protection when you left cannot be told; enter it to settle this',
              ]
            : [
                '未说明庇护或难民许可是否基于国际保护',
                'whether the asylum or refugee permit rests on international protection was not stated',
              ];
    };
    const openTrips = req.trips
      .map((t, n) => ({ t, n }))
      .filter(({ n }) => foundState[n] === 'open');
    // Short trips count; other trips that did not end the title pause the
    // count (§ 9b Abs. 1 Satz 3).
    const openLong = req.trips.filter(
      (t, n) =>
        interrupts(t) && tripOn.some((x, i) => x === n && phase[i] === 'open'),
    );
    const reading = (
      lapsed: boolean,
      counted: boolean,
      breaks: (n: number) => boolean,
      strict: boolean,
      same: boolean,
    ) => {
      // The time up to the permit counts as well (§ 9b Abs. 1 Satz 1 Nr. 5).
      const withTrips = count(
        weight(counted),
        (n) => short[n],
        lapsed,
        pause(counted),
        breaks,
        2,
        strict,
        same,
      );
      // § 9b Abs. 1 Satz 1 Nr. 2: residence before a permanent title lapsed
      // abroad, in Germany and with a permit, so neither trips nor the asylum
      // procedure. By the run it is added to.
      const ended = permanentLost.filter((e) => lapsed || e.lapses);
      const before = ended.length
        ? count(weight(counted), () => false, lapsed, pause(counted)).sums
        : [];
      const credits = new Map(
        ended.map((e) => [
          runsAgain(withTrips, e),
          Math.min(
            2 * prior.value * v.daysPerYear.value,
            before[days.index(e.trip.departed) + 1],
          ),
        ]),
      );
      return {
        withTrips,
        paused: count(
          weight(counted),
          () => false,
          lapsed,
          pause(counted),
          breaks,
          2,
          strict,
          same,
        ),
        credits,
      };
    };
    const hasTemporaryProtection = req.permits.some(
      (p) => p.kind === 'temporary-humanitarian',
    );
    type Reading = ReturnType<typeof reading>;
    const readings = new Map<string, Reading>();
    // Certain: a trip that may have ended the title did, § 24 or § 25 Abs. 4
    // Satz 1 time does not count, and every trip with a finding breaks.
    const cutOf = (allow: Allow, d: IsoDate) =>
      d < foundFrom ? 'none' : allow.has('found') ? 'sure' : 'all';
    const breaksOn = (allow: Allow, d: IsoDate) => {
      const cut = cutOf(allow, d);
      return (n: number) =>
        cut === 'none'
          ? false
          : cut === 'sure'
            ? foundState[n] === 'sure'
            : foundState[n] !== 'no';
    };
    const readingFor = (allow: Allow, d: IsoDate, lapsed: boolean) => {
      const counted = allow.has('humanitarian') && hasTemporaryProtection;
      const strict = !allow.has('grant');
      const same = allow.has('same');
      const key = `${lapsed},${counted},${cutOf(allow, d)},${strict},${same}`;
      if (!readings.has(key))
        readings.set(
          key,
          reading(lapsed, counted, breaksOn(allow, d), strict, same),
        );
      return readings.get(key)!;
    };
    // A trip that breaks the count on that reading, left on `d` and back on
    // a later day: filing that day before leaving keeps the count, after
    // leaving it does not (review140-3).
    const leavesOn = (allow: Allow, d: IsoDate) =>
      req.trips.some(
        (t, n) => t.departed === d && t.returned > d && breaksOn(allow, d)(n),
      );
    const shortAway = days.sums((i) => tripOn[i] >= 0 && short[tripOn[i]]);
    const judge = (r: Reading, d: IsoDate, credited: boolean): Verdict => {
      const k = days.index(d);
      const kd = kinds[k];
      // You cannot apply on a study, training, temporary or humanitarian
      // permit (§ 9a Abs. 3 Nr. 1, 4, 5).
      if (k < 1 || !kd || !TITLES.includes(kd) || r.withTrips.run[k] < 0)
        return 'no';
      const credit = credited && r.credits.get(r.withTrips.run[k - 1]);
      const need = 2 * daysBetween(addYears(d, -years), d) - (credit || 0);
      const start = stretch(r.withTrips, k, need);
      const absent = start === undefined ? 0 : shortAway[k] - shortAway[start];
      if (
        stretch(r.paused, k, need) !== undefined ||
        (start !== undefined && absent <= totalMin)
      )
        return 'yes';
      return start !== undefined && absent <= totalMax ? 'maybe' : 'no';
    };
    const conds: Cond[] = [
      'lapse',
      'pending',
      'absence',
      'humanitarian',
      ...(anyFoundOpen ? (['found'] as const) : []),
      ...(foundState.some(
        (s, n) => s !== 'no' && req.trips[n].returned > req.trips[n].departed,
      )
        ? (['departure'] as const)
        : []),
      ...(permanentLost.length ? (['credit'] as const) : []),
      ...(openLong.length ? (['grant'] as const) : []),
      ...(unclear ? (['same'] as const) : []),
    ];
    const all: Allow = new Set(conds);
    const meets = (d: IsoDate, allow: Allow) => {
      if (leavesOn(allow, d) && !allow.has('departure')) return false;
      if (undecided(days.index(d)) && !allow.has('pending')) return false;
      // What a permanent title that lapsed leaves can be more than going on
      // with one that did not.
      const got = (
        allow.has('lapse') && doubtful.length ? [false, true] : [true]
      ).map((lapsed) =>
        judge(readingFor(allow, d, lapsed), d, allow.has('credit')),
      );
      return (
        got.includes('yes') || (allow.has('absence') && got.includes('maybe'))
      );
    };
    const verdict = (d: IsoDate): Verdict =>
      meets(d, NONE) ? 'yes' : meets(d, all) ? 'maybe' : 'no';
    const earliest = firstDate((d) => verdict(d) === 'yes');
    const possible = firstDate((d) => verdict(d) !== 'no');
    const why =
      possible && (!earliest || possible < earliest)
        ? needed(conds, meets, possible)
        : undefined;
    const lost = possible ? lostBefore(possible) : undefined;
    const lostTitle: [string, string] =
      lost?.kind === 'settlement'
        ? ['定居许可', 'settlement permit']
        : ['欧盟长期居留', 'EU long-term residence'];
    const longTrips = [
      openLong.map((t) => `${t.departed} 至 ${t.returned}`).join('、'),
      openLong.map((t) => `${t.departed} to ${t.returned}`).join(', '),
    ];
    const phrase: Partial<Record<Cond, [string, string]>> = {
      credit: [
        `以前的${lostTitle[0]}只因在欧盟以外停留，或在其他欧盟国家取得长期居留身份而失效（此前在德国持许可居住的时间最多计 ${prior.value} 年，§ 9b Abs. 1 Satz 1 Nr. 2）`,
        `your earlier ${lostTitle[1]} lapsed only because you were outside the EU or became a long-term resident of another EU country (up to ${prior.value} years of your earlier residence in Germany on permits then count, § 9b Abs. 1 Satz 1 Nr. 2)`,
      ],
      grant: [
        `认定决定在 ${longTrips[0]} 的离境以后才作出（没有填决定的日期，PD-126）`,
        `the decision on protection came only after the trip ${longTrips[1]} (its date was left blank, PD-126)`,
      ],
      same: samePhrase,
      lapse: lapsePhrase,
      pending: pendingPhrase,
      absence: [
        `出境合计按 ${v.euTotalAbsenceMonths.value} 个日历月的较宽口径（最多 ${totalMax} 天）全部计入（超过上限时怎样扣除，条文未写明，PD-125）`,
        `all of your absences count under a generous reading of ${v.euTotalAbsenceMonths.value} calendar months (up to ${totalMax} days; how time over the limit is taken off is not stated, PD-125)`,
      ],
      humanitarian: [
        '临时保护（§ 24）或临时停留（§ 25 Abs. 4 Satz 1）的期间也计入 5 年（条文没有写明，PD-155）',
        'time on temporary protection (§ 24) or a temporary stay (§ 25 Abs. 4 Satz 1) also counts towards the 5 years (the law does not say, PD-155)',
      ],
      departure: [
        '在离境之前递交（当天递交与离境的先后会改变结论）',
        'you apply before leaving that day (whether you apply before or after leaving on the same day changes the result)',
      ],
      found: [
        `${openTrips.map(({ t, n }) => `${tripText({ trip: t })} 的出境（${foundReason(n)[0]}）`).join('、')}不按 § 9b Abs. 1 Satz 5 中断计时（PD-157）`,
        `the trip${openTrips.length > 1 ? 's' : ''} ${openTrips.map(({ t, n }) => `${tripText({ trip: t })} (${foundReason(n)[1]})`).join(', ')} did not break the count under § 9b Abs. 1 Satz 5 (PD-157)`,
      ],
    };
    // Trips that certainly broke the count for an application on the
    // simulation date are named in the time check.
    const sureTrips = req.trips.filter(
      (t, n) =>
        sim >= foundFrom &&
        foundState[n] === 'sure' &&
        // Then the count starts again on the grant (`claimText`).
        !endedWait.includes(t),
    );
    const pastTrips = sureTrips.filter(
      (t) => t.departed < sim || t.returned === sim,
    );
    const leavingTrips = req.trips.filter(
      (t, n) =>
        sim >= foundFrom &&
        foundState[n] !== 'no' &&
        t.departed === sim &&
        t.returned > sim,
    );
    const plannedTrips = sureTrips.filter((t) => t.departed > sim);
    const list = (trips: DeTrip[], sep: string, to: string) =>
      trips.map((t) => `${t.departed}${to}${t.returned}`).join(sep);
    const breakText =
      (pastTrips.length
        ? L(
            `；${list(pastTrips, '、', ' 至 ')} 的出境在他国被发现无居留权，计时中断、从返回日重新起算（§ 9b Abs. 1 Satz 5）`,
            `; the trip${pastTrips.length > 1 ? 's' : ''} ${list(pastTrips, ', ', ' to ')}, on which you were found in another member state without a right of residence, broke the count, which starts again on the day you came back (§ 9b Abs. 1 Satz 5)`,
          )
        : '') +
      (leavingTrips.length
        ? L(
            `；模拟日当天离境的 ${list(leavingTrips, '、', ' 至 ')} 出境可能按 § 9b Abs. 1 Satz 5 中断计时：当天递交与离境的先后会改变结论`,
            `; you leave on the simulation date for the trip${leavingTrips.length > 1 ? 's' : ''} ${list(leavingTrips, ', ', ' to ')}, which may break the count under § 9b Abs. 1 Satz 5: whether you apply before or after leaving that day changes the result`,
          )
        : '') +
      (plannedTrips.length
        ? L(
            `；计划中的 ${list(plannedTrips, '、', ' 至 ')} 出境标明在他国被发现无居留权，出发后的递交日按从返回日重新起算判断（§ 9b Abs. 1 Satz 5）`,
            `; the planned trip${plannedTrips.length > 1 ? 's' : ''} ${list(plannedTrips, ', ', ' to ')}, marked as found in another member state without a right of residence, would start the count again on the day you come back for applications after leaving (§ 9b Abs. 1 Satz 5)`,
          )
        : '');
    const already = held === 'eu-long-term';
    // Holding it on the simulation date depends on where a trip was spent.
    const unsureHeld = already && doubt[simIndex];
    // § 9a Abs. 3 Nr. 1: not while holding another humanitarian permit.
    const humanitarian =
      held === 'integration' ||
      held === 'humanitarian' ||
      held === 'temporary-humanitarian'
        ? held
        : undefined;
    // Where the time abroad was spent, and whether you became a long-term
    // resident elsewhere, was not asked.
    const creditText =
      lost && why && [...why.all, ...why.any].includes('credit')
        ? L(
            `你以前的${lostTitle[0]}${lost.lapses ? '' : '可能'}已因 ${tripText(lost)} 的出境失效。如果只因在欧盟以外停留，或在其他欧盟国家取得长期居留身份而失效，此前在德国持许可居住的时间最多计 ${prior.value} 年（§ 9b Abs. 1 Satz 1 Nr. 2）：`,
            `Your earlier ${lostTitle[1]} ${lost.lapses ? '' : 'may have '}lapsed on the trip ${tripText(lost)}. If that was only because you were outside the EU or became a long-term resident of another EU country, up to ${prior.value} years of your earlier residence in Germany on permits count (§ 9b Abs. 1 Satz 1 Nr. 2): `,
          ) + eitherWay('credit', why, years, possible!, earliest)
        : '';
    const euLaw = '§ 9b Abs. 1 Satz 1 Nr. 5 AufenthG';
    const undatedText =
      why && [...why.all, ...why.any].includes('grant')
        ? L(
            `你没有填认定决定的日期，看不出 ${longTrips[0]} 的离境是在庇护程序中，还是在获认定以后等签发的时候；等签发时离境超过 ${v.naturalisationAbsenceMonths.value} 个月会中断（PD-126）。在程序中${besides('grant', why) || '的，'}${complete(possible!, years)}${earliest ? `；在等签发时的，最早 ${earliest}` : ''}。填上认定决定的日期可以判断。`,
            `You left the date of the decision on protection blank, so whether the trip ${longTrips[1]} was made during the asylum procedure or while you waited for the permit cannot be told; more than ${v.naturalisationAbsenceMonths.value} months abroad while waiting interrupt the count (PD-126). If during the procedure${besides('grant', why)}, ${complete(possible!, years)}${earliest ? `; if while waiting, from ${earliest}` : ''}. Enter the date of the decision to settle this.`,
          )
        : '';
    const status = unsureHeld
      ? 'UNKNOWN'
      : already || humanitarian
        ? 'NOT_APPLICABLE'
        : statusOf(earliest, possible);
    const now = verdict(sim);
    pathways.push({
      id: 'DE-EU-LONG-TERM',
      title: L(
        '欧盟长期居留（Daueraufenthalt-EU）',
        'EU long-term residence (Daueraufenthalt-EU)',
      ),
      status,
      earliestDate: dateOf(status, earliest),
      summary: unsureHeld
        ? doubtText(simIndex) +
          L(
            '仍有效的话不需要再申请；已失效的话，须重新取得居留许可后再计时。',
            ' If it is still valid there is nothing to apply for; if it has lapsed, the count starts again with a new residence permit.',
          )
        : already
          ? L(
              '模拟日你已持有欧盟长期居留。',
              'You already hold EU long-term residence on the simulation date.',
            )
          : humanitarian
            ? L(
                `模拟日你持有${N(KIND_NAMES[humanitarian])}（第 5 节）：持这类许可时不能取得欧盟长期居留（§ 9a Abs. 3 Nr. 1），获国际保护或按 § 23 Abs. 2 接收的除外。`,
                `You hold ${N(KIND_NAMES[humanitarian])} (Section 5) on the simulation date: EU long-term residence cannot be granted while you hold one (§ 9a Abs. 3 Nr. 1), unless you have international protection or were admitted under § 23 Abs. 2.`,
              )
            : (earliest === sim
                ? L(
                    '模拟日递交已满足欧盟长期居留的时间条件。',
                    'Applying on the simulation date meets the time requirements for EU long-term residence.',
                  )
                : earliest
                  ? L(
                      `确定满足欧盟长期居留时间条件的最早递交日是 ${earliest}。`,
                      `The earliest application date that certainly meets the time requirements for EU long-term residence is ${earliest}.`,
                    )
                  : possible
                    ? L(
                        '只在下述待确认的读法下满足欧盟长期居留的时间条件。',
                        'The time requirements for EU long-term residence are met only on the uncertain reading below.',
                      )
                    : L(
                        '按现有记录，10 年内达不到欧盟长期居留的时间条件。',
                        'With your record you will not meet the time requirements for EU long-term residence within 10 years.',
                      )) + (why ? conditional(possible!, why, phrase) : ''),
      checks: unsureHeld
        ? [doubtCheck(simIndex)]
        : humanitarian
          ? [
              {
                text: L(
                  '模拟日所持许可不是第 5 节的人道居留许可（国际保护除外）',
                  'The permit held on the simulation date is not a Section 5 humanitarian permit (international protection aside)',
                ),
                met: false,
                sources: [aufenthG('§ 9a Abs. 3 Nr. 1', '9a')],
              },
            ]
          : already
            ? []
            : [
                explained(
                  {
                    text:
                      L(
                        `折算后在德持居留许可满 ${years} 年（学习或职业培训期间折半，临时目的、§ 20 求职、§ 20a 机会卡、临时保护与临时停留的期间不计；单次不超过 ${v.euSingleAbsenceMonths.value} 个月、合计不超过 ${v.euTotalAbsenceMonths.value} 个月的出境计入），递交当天持长期目的的许可`,
                        `${years} years in Germany with a residence title (study or vocational training at half, time for a temporary purpose, § 20 job seeking, a § 20a opportunity card, temporary protection or a temporary stay not counted; absences of up to ${v.euSingleAbsenceMonths.value} months each and ${v.euTotalAbsenceMonths.value} months in all count), holding a permit for a lasting purpose on the application day`,
                      ) +
                      breakText +
                      waitedText(
                        waited.filter(
                          (t) => foundState[req.trips.indexOf(t)] !== 'sure',
                        ),
                      ),
                    met:
                      now === 'yes'
                        ? true
                        : now === 'maybe'
                          ? undefined
                          : false,
                    sources: [
                      ...v.euLongTermYears.sources,
                      ...v.euSingleAbsenceMonths.sources,
                      aufenthG(
                        '§ 9b Abs. 1 Satz 1 Nr. 4, Nr. 5, Satz 2, Satz 3, Satz 4',
                        '9b',
                      ),
                      aufenthG('§ 9a Abs. 3 Nr. 1, Nr. 4, Nr. 5', '9a'),
                      ...(foundState.some((s) => s !== 'no')
                        ? [
                            ...v.euProtectionFoundFrom.sources,
                            aufenthG('§ 2 Abs. 13', '2'),
                          ]
                        : []),
                      ...(creditText ? prior.sources : []),
                    ],
                  },
                  [
                    claimText(readingFor(NONE, sim, true).withTrips.run),
                    sameText(euLaw, why, years, possible, earliest) ||
                      failedText(
                        readingFor(NONE, sim, true).withTrips.run,
                        euLaw,
                      ),
                    undatedText,
                    creditText,
                  ]
                    .filter(Boolean)
                    .join(L('', ' ')),
                ),
              ],
      notChecked:
        already || humanitarian
          ? []
          : [
              L(
                '生计、德语 B1、法律与社会知识、住房、公共安全（§ 9a Abs. 2 Satz 1 Nr. 2–6）',
                'Livelihood, German at B1, knowledge of the legal and social order, housing and public safety (§ 9a Abs. 2 Satz 1 Nr. 2–6)',
              ),
              L(
                '因工作外派的出境（§ 9b Abs. 1 Satz 1 Nr. 1 a）、欧盟自由流动期间（Nr. 3），以及欧盟蓝卡持有人在其他成员国的期间与较宽的出境限度（§ 9b Abs. 2）',
                'Absences on a posting abroad for work (§ 9b Abs. 1 Satz 1 Nr. 1 a), time with EU free movement rights (Nr. 3), and Blue Card holders’ time in other member states with their wider absence limits (§ 9b Abs. 2)',
              ),
            ],
      assumptions:
        already || humanitarian
          ? []
          : [
              L(
                '以递交日判断（AVwV 9a.2.1.1.1），从递交日往回数，不含递交当天。',
                'Judged on the application date (AVwV 9a.2.1.1.1), counting back from it and not including it.',
              ),
              counting,
              L(
                `学习或职业培训期间按一半计（§ 9b Abs. 1 Nr. 4，按半天精确折算，PD-121）；临时目的的许可（如互惠生）、§ 20 求职许可与 § 20a 机会卡期间不计，持有时也不能申请（§ 9a Abs. 3 Nr. 5、§ 9b Abs. 1 Satz 2；§ 20 不得超期延长，按临时目的处理，PD-122、PD-155）；临时保护（§ 24）和临时停留（§ 25 Abs. 4 Satz 1）同样按临时目的不计，计入后的日期另列（PD-155）；这些不计的期间不中断此前的计算（§ 9b Abs. 1 Satz 2–4，PD-155）；其他人道居留许可持有时不能申请（§ 9a Abs. 3 Nr. 1，§ 23 Abs. 2 除外），其期间照常计入；获国际保护（庇护、难民或辅助保护）的，获准的那一次庇护程序从你录入的开始日起全部计入，更早、没有获准的不计（Nr. 5，PD-126）。`,
                `Study or vocational training counts at half (§ 9b Abs. 1 Nr. 4, worked out in half days, PD-121); time on a permit for a temporary purpose (such as au pair), a § 20 job-seeking permit or a § 20a opportunity card does not count, and you cannot apply while holding one (§ 9a Abs. 3 Nr. 5, § 9b Abs. 1 Satz 2; § 20 cannot be extended beyond its period, so it is taken as temporary, PD-122, PD-155); temporary protection (§ 24) and temporary stays (§ 25 Abs. 4 Satz 1) are taken as temporary purposes too, with the date if they count shown as well (PD-155); time that does not count does not break the time before it (§ 9b Abs. 1 Satz 2–4, PD-155); you cannot apply on another humanitarian permit (§ 9a Abs. 3 Nr. 1, § 23 Abs. 2 aside), though its time counts; with international protection (asylum, refugee or subsidiary protection), the asylum procedure that led to it counts in full from the start date you entered, and an earlier one that was not granted does not (Nr. 5, PD-126).`,
              ),
              ...gapNote,
              L(
                `单次出境按离境日起 ${v.euSingleAbsenceMonths.value} 个日历月判断；计入期间内这类出境合计不超过 ${totalMin} 天（BGB § 191 每月按 ${v.daysPerMonth.value} 天）算全部计入，否则按不计入（计时暂停、不中断）处理，${totalMin}–${totalMax} 天之间的较宽读法另列（PD-125）。更长但未导致失效的出境计时暂停（§ 9b Abs. 1 Satz 3）。`,
                `A single absence is measured as ${v.euSingleAbsenceMonths.value} calendar months from the day you left. If these absences total no more than ${totalMin} days in the counted period (${v.daysPerMonth.value}-day months, BGB § 191) they all count; otherwise they are treated as not counted (the count pauses but is not broken), with the generous reading for ${totalMin}–${totalMax} days shown separately (PD-125). Longer absences that did not end your title pause the count (§ 9b Abs. 1 Satz 3).`,
              ),
              ...(foundState.some((s) => s !== 'no')
                ? [
                    L(
                      `获国际保护后在其他成员国被发现、在当地没有居留权的出境：递交日在 ${foundFrom} 或之后的，计时在这次出境中断，从返回日重新起算，境外期间不计（§ 9b Abs. 1 Satz 5）；${foundFrom} 前开始的这类出境按中断给出确定日期，不中断的日期另列（PD-157）。`,
                      `A trip after international protection was granted on which you were found in another member state without a right of residence: for an application on or after ${foundFrom} it breaks the count, which starts again on the day you came back, and the time away does not count (§ 9b Abs. 1 Satz 5). Such a trip begun before ${foundFrom} is taken as breaking the count, with the date if it does not shown as well (PD-157).`,
                    ),
                  ]
                : []),
              lapse,
              gaps,
              projection,
            ],
      pendingDetails:
        already || humanitarian
          ? unsureHeld && openDetails.length
            ? openDetails
            : undefined
          : [
              'PD-120',
              'PD-121',
              'PD-122',
              'PD-124',
              'PD-125',
              'PD-126',
              ...(anyFoundOpen ? ['PD-157'] : []),
              ...openDetails,
            ],
    });
  }

  // ---------- Einbürgerung (StAG §§ 9, 10, 12b) ----------
  {
    const route = req.naturalisationRoute;
    const years = v.naturalisationYears.value[route];
    // § 12b Abs. 1 Satz 5: more than half the years abroad (365-day years,
    // BGB § 191) within the years before ends habitual residence; it starts
    // again after the trip that went over (PD-127).
    const half = (years * v.daysPerYear.value) / 2;
    const away = days.sums((i) => tripOn[i] >= 0);
    const reviews = req.trips.map((t) => confirmed.trips?.get(t.departed));
    const overlong = req.trips.map(
      (t) =>
        t.returned > addMonths(t.departed, v.naturalisationAbsenceMonths.value),
    );
    const longTrip = overlong.map((long, n) => long && !reviews[n]?.resident);
    const wentOn = overlong.some((long, n) => long && !longTrip[n]);
    // Satz 2 asks that you have come back in time, so until then residence
    // through a longer trip is open.
    const awaited = (d: IsoDate) =>
      req.trips.some(
        (t, n) =>
          overlong[n] &&
          !longTrip[n] &&
          t.departed < d &&
          (ongoing(t) ? d <= t.returned : d < t.returned),
      );
    // Long trips that interrupt residence unless a later return was approved.
    // The reason is given above where the title itself is in doubt.
    const unapproved = req.trips.flatMap((trip, n) =>
      longTrip[n] && reviews[n] && reviews[n].resident === undefined
        ? [{ trip }]
        : [],
    );
    const unapprovedText = unapproved
      .filter(({ trip }) => !unanswered.some((e) => e.trip === trip))
      .map((x) =>
        L(
          `${tripText(x)} 的离境超过 ${v.naturalisationAbsenceMonths.value} 个月，外国人管理局是否批准过更长的返回期限还没有答全；在批准的期限内返回的，惯常居住不中断（§ 12b）。`,
          `The trip ${tripText(x)} lasts more than ${v.naturalisationAbsenceMonths.value} months, and whether the immigration authority approved a later date for coming back is not fully answered; back by that date, habitual residence is not interrupted (§ 12b).`,
        ),
      )
      .join(L('', ' '));
    const marriedIndex =
      route === 'spouse' && req.marriedOn ? days.index(req.marriedOn) : 0;
    // Lawful habitual residence: any title, the asylum procedure once
    // international protection was granted (AsylG § 55 Abs. 3), with the days
    // until the permit (§ 25 Abs. 1 Satz 3 AufenthG). The first day
    // of the unbroken stretch each day belongs to, and how many days of all
    // stretches (while married, for spouses) lie before each day. With
    // `lapsed`, a title a trip may have ended is taken as ended: no lawful
    // residence until the next permit.
    const runsWith = (lapsed: boolean, same: boolean) => {
      const run = new Array<number>(days.count).fill(-1);
      let start = -1;
      let cut = -1;
      for (let i = 0; i < days.count; i++) {
        const k = kinds[i];
        const n = tripOn[i];
        const lawful =
          !!phase[i] ||
          (same && maybe[i]) ||
          (!!k && k !== 'asylum' && !(lapsed && doubt[i]));
        const interrupted =
          n >= 0 &&
          (n === cut ||
            (longTrip[n] &&
              (lapsed || !unapproved.some((x) => x.trip === req.trips[n]))));
        if (!lawful || interrupted) {
          start = -1;
          continue;
        }
        if (start < 0) start = i;
        const from = Math.max(
          start,
          days.index(addYears(days.date(i), -years)) + 1,
        );
        if (n >= 0 && away[i + 1] - away[from] > half) {
          cut = n;
          start = -1;
          continue;
        }
        run[i] = start;
      }
      return { run, lived: days.sums((i) => run[i] >= 0 && i >= marriedIndex) };
    };
    type Runs = ReturnType<typeof runsWith>;
    const runsIf = (same: boolean) => {
      const sure = runsWith(true, same);
      return {
        sure,
        notLapsed:
          doubtful.length || unapproved.length ? runsWith(false, same) : sure,
      };
    };
    const asEntered = runsIf(false);
    const asOne = unclear ? runsIf(true) : asEntered;
    // § 12b Abs. 2: earlier residence, all stretches together (AH-StAG
    // Nr. 12b.2.1–12b.2.2), may be counted, up to 3 years (2 for spouses, and
    // only while married: AH-StAG Nr. 9.1 Rdn. 5), at discretion (PD-128).
    const cap = v.priorResidenceCreditYears.value[route];
    const credit = (R: Runs, r: number) =>
      Math.min(cap * v.daysPerYear.value, R.lived[r]);
    // When naturalised you must hold a title not listed in § 10 Abs. 1
    // Satz 1 Nr. 2 (study, training, § 20, § 20a, § 22, § 23a, § 24, § 25 Abs. 3–5
    // and others; § 23, § 25a and § 25b are not on it); whether a temporary
    // permit is listed depends on its section, and holding EU long-term
    // residence may be uncertain after a long trip.
    const holdsOK = (k: number, allow: Allow): boolean => {
      const kd = kinds[k];
      if (!kd) return false;
      const held =
        (!doubt[k] || allow.has('lapse')) &&
        (!undecided(k) || allow.has('pending'));
      if (TITLES.includes(kd) || kd === 'integration') return held;
      return kd === 'temporary' && held && allow.has('permit');
    };
    const confirmedDue =
      confirmed.countedResidenceSince &&
      afterYears(confirmed.countedResidenceSince, years);
    const residenceOK = (d: IsoDate, allow: Allow): boolean => {
      const k = days.index(d);
      if (k < 1 || !holdsOK(k, allow)) return false;
      if (awaited(d) && !allow.has('return')) return false;
      const met = (R: Runs) => {
        if (R.run[k] < 0) return false;
        if (confirmedDue && R.run[k] === R.run[simIndex])
          return d >= confirmedDue;
        const r = R.run[k - 1];
        if (r < 0) return false;
        const need = daysBetween(addYears(d, -years), d);
        return (
          k - r >= need || (allow.has('credit') && k - r + credit(R, r) >= need)
        );
      };
      // Certain only if it holds for both: residence that went on through a
      // long trip can go over the half of Satz 5 later and start again then.
      const { sure, notLapsed } = allow.has('same') ? asOne : asEntered;
      return met(notLapsed) && (allow.has('lapse') || met(sure));
    };
    const conds: Cond[] = [
      'lapse',
      'return',
      'pending',
      'permit',
      'credit',
      ...(unclear ? (['same'] as const) : []),
    ];
    const all: Allow = new Set(conds);
    // Married for 2 years to someone German throughout them and on the day
    // (AH-StAG Nr. 9.1 Rdn. 6).
    const marriage =
      route === 'spouse' && req.marriedOn
        ? req.spouseGermanSince && req.spouseGermanSince > req.marriedOn
          ? req.spouseGermanSince
          : req.marriedOn
        : undefined;
    const marriedFrom =
      marriage && afterYears(marriage, v.spouseMarriageYears.value);
    const married = (d: IsoDate) =>
      route !== 'spouse' || (!!marriedFrom && d >= marriedFrom);
    const meets = (d: IsoDate, allow: Allow) =>
      married(d) && residenceOK(d, allow);
    const earliest = firstDate((d) => meets(d, NONE));
    const possible = firstDate((d) => meets(d, all));
    const status = statusOf(earliest, possible);
    const now: Verdict = residenceOK(sim, NONE)
      ? 'yes'
      : residenceOK(sim, all)
        ? 'maybe'
        : 'no';
    const awaitedText =
      underWay && awaited(sim)
        ? L(
            `${tripText({ trip: underWay })} 的离境超过 ${v.naturalisationAbsenceMonths.value} 个月，模拟日你还没有回来；按期实际返回以后，惯常居住才算没有中断（§ 12b）。`,
            `The trip ${tripText({ trip: underWay })} lasts more than ${v.naturalisationAbsenceMonths.value} months and you are not back on the simulation date; habitual residence counts as uninterrupted only once you have come back in time (§ 12b).`,
          ) +
          (earliest
            ? L(
                `按你填的日期返回，最早 ${earliest} 满足年限。`,
                ` If you come back on the date you entered, the years are met from ${earliest}.`,
              )
            : '')
        : '';
    const turbo = v.turboAbolishedFrom.value;
    const fiveFrom = v.fiveYearsFrom.value;
    const asylum = req.permits.some((p) => p.kind === 'asylum');
    const why =
      possible && (!earliest || possible < earliest)
        ? needed(conds, meets, possible)
        : undefined;
    const phrase: Partial<Record<Cond, [string, string]>> = {
      same: samePhrase,
      lapse: unapproved.length
        ? [
            `外国人管理局批准过更长的返回期限（${unapproved.map(tripText).join('、')}，§ 12b Abs. 1 Satz 2）${doubtful.length ? `，${lapsePhrase[0]}` : ''}`,
            `the immigration authority approved a later date for coming back (${unapproved.map(tripText).join(', ')}, § 12b Abs. 1 Satz 2)${doubtful.length ? ` and ${lapsePhrase[1]}` : ''}`,
          ]
        : lapsePhrase,
      return: [
        '按期实际返回德国（§ 12b Abs. 1 Satz 2–3）',
        'you actually come back to Germany in time (§ 12b Abs. 1 Satz 2–3)',
      ],
      pending: [
        '只凭等待中的续期申请也算持有 § 10 Abs. 1 Satz 1 Nr. 2 要求的许可（有争议），且模拟日之后续期获批或申请仍在等待（§ 81 Abs. 4，PD-124）',
        'holding only a pending renewal application counts as holding the permit § 10 Abs. 1 Satz 1 Nr. 2 requires (which is disputed), and after the simulation date the renewal is granted or still pending (§ 81 Abs. 4, PD-124)',
      ],
      permit: [
        '你当时所持的临时目的许可不在 § 10 Abs. 1 Satz 1 Nr. 2 的清单内（如互惠生按 § 19c 不在，§ 16f 语言课程、§ 19 ICT 卡在，PD-122）',
        'the temporary permit you hold then is not on the list in § 10 Abs. 1 Satz 1 Nr. 2 (au pair under § 19c is not; § 16f language courses and the § 19 ICT card are, PD-122)',
      ],
      credit: [
        `国籍机关酌情决定把以前各段居住合计最多 ${cap} 年计入${route === 'spouse' ? '（只计婚后的居住）' : ''}（§ 12b Abs. 2，PD-128）`,
        `the nationality authority decides, at its discretion, to count your earlier residence, up to ${cap} years in all${route === 'spouse' ? ' and only while married' : ''} (§ 12b Abs. 2, PD-128)`,
      ],
    };
    const needs = why && [...why.all, ...why.any];
    const asylumLaw = 'AsylG § 55 Abs. 3';
    const otherText =
      now !== 'yes' &&
      (sameText(asylumLaw, why, years, possible, earliest) ||
        failedText(asEntered.sure.run, asylumLaw));
    // Both dates, as the certain one is not shown while the rest is open.
    const creditText = needs?.includes('credit')
      ? L(
          `你以前的居住中断过，国籍机关可以酌情把它计入，合计最多 ${cap} 年${route === 'spouse' ? '，只计婚后的' : ''}（PD-128）：`,
          `Your earlier residence was interrupted, and the nationality authority may count it at its discretion, up to ${cap} years in all${route === 'spouse' ? ' and only while married' : ''} (PD-128): `,
        ) +
        eitherWay('credit', why!, years, possible!, earliest) +
        // Which permit the residence was taken up again on was not asked.
        L(
          '按 § 37 AufenthG（返回权）重新取得居留的，必须计入，不由国籍机关酌情（Nr. 12b.2.1）。',
          ' If you took up residence again under § 37 AufenthG (right of return), it must be counted, without discretion (Nr. 12b.2.1).',
        )
      : '';
    pathways.push({
      id: 'DE-NATURALISATION',
      title: L('入籍（Einbürgerung）', 'Naturalisation (Einbürgerung)'),
      status,
      earliestDate: dateOf(status, earliest),
      summary:
        (earliest === sim
          ? L(
              `模拟日已有 ${years} 年合法惯常居住。`,
              `You have ${years} years of lawful habitual residence on the simulation date.`,
            )
          : earliest
            ? L(
                `确定满足入籍时间条件的最早日期是 ${earliest}。`,
                `The earliest date that certainly meets the time requirements for naturalisation is ${earliest}.`,
              )
            : possible
              ? L(
                  '只在下述待确认的情形下满足入籍的时间条件。',
                  'The time requirements for naturalisation are met only in the uncertain case below.',
                )
              : L(
                  `按现有记录，10 年内达不到入籍的时间条件。`,
                  `With your record you will not meet the time requirements for naturalisation within 10 years.`,
                )) +
        (why ? conditional(possible!, why, phrase) : '') +
        (route === 'general'
          ? L(
              `3 年快速入籍（§ 10 Abs. 3）自 ${turbo} 起取消，一般须满 ${years} 年。`,
              ` The 3-year fast track (§ 10 Abs. 3) was abolished from ${turbo}; the general requirement is ${years} years.`,
            )
          : ''),
      checks: [
        explained(
          {
            text:
              L(
                `入籍前 ${years} 年合法惯常居住不中断（单次出境不超过 ${v.naturalisationAbsenceMonths.value} 个月不中断），入籍时持 § 10 Abs. 1 Satz 1 Nr. 2 清单以外的许可`,
                `${years} years of lawful habitual residence without interruption before naturalisation (absences of up to ${v.naturalisationAbsenceMonths.value} months do not interrupt it), holding a title not listed in § 10 Abs. 1 Satz 1 Nr. 2 when naturalised`,
              ) + waitedText(),
            met: now === 'yes' ? true : now === 'maybe' ? undefined : false,
            sources: [
              ...v.naturalisationYears.sources,
              ...v.naturalisationAbsenceMonths.sources,
              stAG('§ 10 Abs. 1 Satz 1 Nr. 2', '10'),
              stAG('§ 12b Abs. 1 Satz 5', '12b'),
              ...(unapproved.length || wentOn
                ? [
                    stAG('§ 12b Abs. 1 Satz 2–3', '12b'),
                    {
                      srcId: 'SRC-106',
                      locator: 'Nr. 12b.1.2–12b.1.3 Rdn. 19–21 (p97–p98)',
                    },
                  ]
                : []),
              { srcId: 'SRC-106', locator: 'Nr. 12b.1.5 Rdn. 23 (p98)' },
              ...(creditText ? v.priorResidenceCreditYears.sources : []),
              { srcId: 'SRC-105', locator: 'BT-Drs. 20/9044 (p40)' },
              ...(asylum
                ? [
                    {
                      srcId: 'SRC-103',
                      locator: 'AsylG § 55 Abs. 3',
                      url: 'https://www.gesetze-im-internet.de/asylvfg_1992/__55.html',
                    },
                  ]
                : []),
              ...(otherText
                ? [
                    { srcId: 'SRC-106', locator: 'Nr. 4.3.1 Rdn. 6 d (p11)' },
                    { srcId: 'SRC-107', locator: 'Nr. 20b.1.1.11.2 (p205)' },
                  ]
                : []),
            ],
          },
          [
            unapprovedText,
            awaitedText,
            claimText(asEntered.sure.run, waiting.filter(interrupts)),
            otherText,
            creditText,
          ]
            .filter(Boolean)
            .join(L('', ' ')),
        ),
        ...(route === 'spouse'
          ? [
              {
                text: marriedFrom
                  ? L(
                      `与德国人结婚（或登记伴侣关系）满 ${v.spouseMarriageYears.value} 年，配偶在这 ${v.spouseMarriageYears.value} 年里和入籍时都是德国人（${marriedFrom} 起）`,
                      `Married to, or in a registered partnership with, a German for ${v.spouseMarriageYears.value} years, your spouse being German throughout them and when you are naturalised (from ${marriedFrom})`,
                    )
                  : L(
                      `与德国人结婚（或登记伴侣关系）满 ${v.spouseMarriageYears.value} 年（未填结婚日期）`,
                      `Married to, or in a registered partnership with, a German for ${v.spouseMarriageYears.value} years (no date entered)`,
                    ),
                met: marriedFrom ? sim >= marriedFrom : undefined,
                sources: v.spouseMarriageYears.sources,
              },
            ]
          : []),
      ],
      notChecked: [
        L(
          '身份与国籍已查明、宪法与历史责任声明、生计、无犯罪记录、德语 B1、入籍考试（§ 10 Abs. 1 Satz 1 Nr. 1、1a、3、5–7）',
          'Identity and nationality established, the declarations on the constitution and historical responsibility, livelihood, no criminal convictions, German at B1 and the naturalisation test (§ 10 Abs. 1 Satz 1 Nr. 1, 1a, 3, 5–7)',
        ),
        L(
          '外国人管理局准许的更长出境期限、因服兵役超期（§ 12b Abs. 1 Satz 2、3），以及因迟交续期申请造成的合法性中断可不计（§ 12b Abs. 3）',
          'A longer absence allowed by the immigration authority or overstayed for military service (§ 12b Abs. 1 Satz 2, 3), and gaps in lawful status from a late renewal application being disregarded (§ 12b Abs. 3)',
        ),
        ...(route === 'spouse'
          ? [
              L(
                '3 年内长期分居的年限相应延长（AH-StAG Nr. 9.1 Rdn. 4）；婚姻满 3 年时可因公共利益缩短居住年限（§ 9 Abs. 1 Satz 2，裁量）；配偶去世或离婚后 1 年内的情形（§ 9 Abs. 2）',
                'A longer period after living apart for a long time (AH-StAG Nr. 9.1 Rdn. 4); a shorter residence period in the public interest once married for 3 years (§ 9 Abs. 1 Satz 2, at discretion); the year after the German spouse dies or the marriage ends (§ 9 Abs. 2)',
              ),
            ]
          : []),
      ],
      assumptions: [
        L(
          `以入籍日判断（AH-StAG Nr. 10.1.0 Rdn. 1），从该日往回数，不含当天；${years} 年按日历计（PD-120）。${route === 'general' ? `一般 ${years} 年自 StARModG 施行日 ${fiveFrom} 起适用；` : ''}3 年快速入籍（§ 10 Abs. 3）自 ${turbo} 起取消（BGBl. 2025 I Nr. 256，没有过渡条款，PD-129）。`,
          `Judged on the naturalisation date (AH-StAG Nr. 10.1.0 Rdn. 1), counting back from it and not including it; the ${years} years are calendar years (PD-120). ${route === 'general' ? `The general ${years} years apply from ${fiveFrom}, when the StARModG came into force; the` : 'The'} 3-year fast track (§ 10 Abs. 3) was abolished from ${turbo} (BGBl. 2025 I Nr. 256, with no transitional provision, PD-129).`,
        ),
        L(
          `首次入境后的所有居留许可（含学习、培训）都算合法居留，到期前已申请续期、等待决定的期间也算（§ 81 Abs. 4，PD-124），庇护程序只计获得国际保护（庇护、难民或辅助保护）的那一次（AsylG § 55 Abs. 3，PD-126）。单次不超过 ${v.naturalisationAbsenceMonths.value} 个月的出境不中断（§ 12b Abs. 1 Satz 1）；更长的出境中断${wentOn ? '（在批准的日期以前返回、或服完法定兵役后按期返回的除外，Satz 2–3）' : ''}，回德后从返回日重新起算；所需年限内出境合计超过其一半（每年按 ${v.daysPerYear.value} 天）也中断，从越过一半的那次出境返回后重新起算（§ 12b Abs. 1 Satz 5，PD-127）。`,
          `Every residence permit after your first arrival (study and training included) is lawful residence, and so is the wait for a renewal applied for before expiry (§ 81 Abs. 4, PD-124); of asylum procedures only the one that led to international protection (asylum, refugee or subsidiary protection) counts (AsylG § 55 Abs. 3, PD-126). Absences of up to ${v.naturalisationAbsenceMonths.value} months do not interrupt residence (§ 12b Abs. 1 Satz 1); a longer absence interrupts it${wentOn ? ' (not if you were back by an approved date, or in time after compulsory military service, Satz 2–3)' : ''} and the count starts again on the day you came back; so do absences totalling more than half the years required (${v.daysPerYear.value}-day years) within those years, starting again after the trip that went over half (§ 12b Abs. 1 Satz 5, PD-127).`,
        ),
        ...gapNote,
        gaps,
        ...(sim < fiveFrom
          ? [
              L(
                `模拟日早于 ${fiveFrom}：当时适用 StARModG 之前的旧法，年限不同；本计算只按现行法计算。`,
                `The simulation date is before ${fiveFrom}: the law before the StARModG applied then, with different periods; this calculator uses current law only.`,
              ),
            ]
          : sim < turbo
            ? [
                L(
                  `模拟日早于 ${turbo}：当时还有 3 年路径（须特别融入成绩与 C1 德语），本计算只按现行法计算；${turbo} 前已递交、尚未决定的 3 年申请如何处理，法律没有规定（PD-129）。`,
                  `The simulation date is before ${turbo}: a 3-year route then existed (with special integration achievements and German at C1); this calculator uses current law only, and the law does not say what happens to 3-year applications made before ${turbo} and still undecided (PD-129).`,
                ),
              ]
            : []),
        projection,
      ],
      pendingDetails: [
        'PD-120',
        ...(needs?.includes('permit') ? ['PD-122'] : []),
        'PD-124',
        ...(needs?.includes('same') ? ['PD-126'] : []),
        'PD-127',
        ...(needs?.includes('credit') ? ['PD-128'] : []),
        'PD-129',
        ...new Set([...openDetails, ...(unapproved.length ? ['PD-353'] : [])]),
      ],
    });
  }

  // ---------- Trips abroad and loss of a title (§ 51) ----------
  {
    const title = L(
      '出境与居留失效（§ 51）',
      'Trips abroad and loss of residence (§ 51)',
    );
    const relevant = exits.filter((e) => e !== undefined);
    const lapsed = relevant.filter((e) => e.lapses);
    const onLeaving = lapsed.some((e) => e.left);
    const unsure = relevant.filter((e) => e.unsure);
    // A later trip over the EU limit may end the title on its own too.
    const euUnsure = unsure.filter(
      (e) => e.euBy && (!e.after || e.trip.returned > e.euBy),
    );
    const renewalUnsure = unsure.filter((e) => e.pendingRenewal);
    const mobilityUnsure = unsure.filter((e) => e.mobility);
    const afterUnsure = unsure.filter((e) => e.after);
    // Back by the simulation date while the renewal was still pending.
    const backPending = (e: Exit) =>
      e.trip.returned <= sim && !!pending[days.index(e.trip.returned)];
    const notChecked = [
      L(
        '出于非临时原因出境（如迁居国外）的，许可在出境时即失效（§ 51 Abs. 1 Nr. 6），取决于本人意图，无法计算',
        'Leaving for a reason that is not temporary (such as moving abroad) ends the title when you leave (§ 51 Abs. 1 Nr. 6); this depends on your intentions and cannot be worked out',
      ),
      L(
        '外国人管理局准许的更长返回期限（Nr. 7，持定居许可的通常会准许，Abs. 4）；合法居留满 15 年的定居许可持有人、与德国人共同生活的配偶（Abs. 2）、服兵役（Abs. 3）、持德国难民旅行证件（Abs. 7）的例外；蓝卡持有人家属的 12 个月（Abs. 10）；多次入境或超过 90 天的签证不按 Nr. 7 失效',
        'A longer deadline set by the immigration authority (Nr. 7; usually given to settlement permit holders, Abs. 4); the exceptions for settlement permit holders with 15 years of lawful residence, spouses living with a German (Abs. 2), military service (Abs. 3) and holders of a German refugee travel document (Abs. 7); 12 months for Blue Card holders’ family (Abs. 10); multiple-entry visas and visas for more than 90 days do not lapse under Nr. 7',
      ),
    ];
    if (relevant.length === 0) {
      pathways.push({
        id: 'DE-TRAVEL',
        title,
        status: 'NOT_APPLICABLE',
        summary: L(
          '没有持居留许可期间的出境记录。',
          'You entered no trips abroad while holding a residence title.',
        ),
        checks: [],
        notChecked,
        assumptions: [],
      });
    } else {
      const trip = tripText;
      const overdue = lapsed.some((e) => ongoing(e.trip));
      // Not all of the time before is lost where the title that lapsed last
      // was a settlement permit or EU long-term residence.
      const last = [...lapsed]
        .sort((a, b) => (a.trip.departed < b.trip.departed ? -1 : 1))
        .at(-1);
      const credit = v.priorSettlementCreditYears;
      const euCredit = v.euPriorResidenceCreditYears;
      const [offZh, offEn] = takenOff(
        lapsed.flatMap((e) => (e.kind === 'settlement' ? [e.trip] : [])),
      );
      const euRemains = L(
        `再申请欧盟长期居留时，此前在德国持许可居住的时间最多可计 ${euCredit.value} 年，条件是许可只因在欧盟以外停留，或在其他欧盟国家取得长期居留身份而失效（§ 9b Abs. 1 Satz 1 Nr. 2）。`,
        ` For EU long-term residence, up to ${euCredit.value} years of your earlier residence in Germany on permits count if the title lapsed only because you were outside the EU or became a long-term resident of another EU country (§ 9b Abs. 1 Satz 1 Nr. 2).`,
      );
      const [remains, remainsSources]: [string, SourceRef[]] =
        last?.kind === 'settlement'
          ? [
              L(
                `回德须重新取得许可。${last.trip.departed} 离境时持的是定居许可：再申请要求持许可满若干年的定居许可时，此前持许可的时间扣除${offZh}后，最多可计 ${credit.value} 年（§ 9 Abs. 4 Nr. 1）。`,
                `you need a new title to come back. You held a settlement permit when you left on ${last.trip.departed}: for another one that asks for years holding a permit, the time you held permits before, less ${offEn}, counts for up to ${credit.value} years (§ 9 Abs. 4 Nr. 1).`,
              ) + euRemains,
              [...credit.sources, ...euCredit.sources],
            ]
          : last?.kind === 'eu-long-term'
            ? [
                L(
                  `回德须重新取得许可。${last.trip.departed} 离境时持的是欧盟长期居留：再申请定居许可时，此前持许可的时间能不能像定居许可那样计入（最多 ${credit.value} 年），没有定论（§ 9a Abs. 1 Satz 3，PD-760）。`,
                  `you need a new title to come back. You held EU long-term residence when you left on ${last.trip.departed}: whether the time you held permits before counts towards a settlement permit as it does after one, for up to ${credit.value} years, is not settled (§ 9a Abs. 1 Satz 3, PD-760).`,
                ) + euRemains,
                [...equalTitles, ...euCredit.sources],
              ]
            : [
                L(
                  '此前的时间不再计入定居许可与欧盟长期居留，回德须重新取得许可。',
                  'earlier time no longer counts for a settlement permit or EU long-term residence, and you need a new title to come back.',
                ),
                [],
              ];
      /** Instead, for a trip decided by the answers of the document review. */
      const reviewedText = (e: Exit) => {
        const text =
          e.by < e.trip.departed
            ? L(
                `${trip(e)}（${heldText(e)}）：离境属于非暂时性原因，许可在离境当天失效${e.lapses ? '' : '，除非有适用的例外'}（§ 51 Abs. 1 Nr. 6）`,
                `${trip(e)} (${heldText(e)}): you left for a reason that was not temporary, so the title ended that day${e.lapses ? '' : ' unless an exception applies'} (§ 51 Abs. 1 Nr. 6)`,
              )
            : e.exempt
              ? L(
                  `${trip(e)}（${heldText(e)}）：按逐份文书核查的回答，许可不因这次离境失效`,
                  `${trip(e)} (${heldText(e)}): on your answers in the per-document review, the title did not lapse on this trip`,
                )
              : e.unanswered
                ? L(
                    `${trip(e)}（${heldText(e)}）：最晚 ${e.by} 返回，批准过更长期限或有适用例外的除外（还没有答全）`,
                    `${trip(e)} (${heldText(e)}): back by ${e.by}, unless a later date was approved or an exception applies (not fully answered)`,
                  )
                : undefined;
        return text && { text };
      };
      pathways.push({
        id: 'DE-TRAVEL',
        title,
        status: lapsed.length ? 'NOT_MET' : unsure.length ? 'UNKNOWN' : 'MET',
        earliestDate: lapsed.length || unsure.length ? undefined : sim,
        summary: lapsed.length
          ? L(
              `${lapsed.map(trip).join('、')} 的出境${onLeaving ? '使所持许可失效' : `${overdue ? '超过了返回期限' : '返回日晚于期限'}，所持许可在期限届满后失效`}（§ 51）：${remains}`,
              `${onLeaving ? 'The' : 'For the'} trip${lapsed.length > 1 ? 's' : ''} ${lapsed.map(trip).join(', ')} ${onLeaving ? `end${lapsed.length > 1 ? '' : 's'} the title held` : `${overdue ? 'the deadline for coming back has passed' : 'the return is after the deadline'}, so the title lapses once the deadline has passed`} (§ 51): ${remains}`,
            ) + (awayText && L(awayText, ` ${awayText}`))
          : unsure.length
            ? [
                euUnsure.length &&
                  L(
                    `${euUnsure.map(trip).join('、')} 持欧盟长期居留离开德国较久：若这段时间都在欧盟以外，许可会在期限届满后失效（§ 51 Abs. 9 Satz 1 Nr. 3）；在其他欧盟国家的不失效，本计算无法判断。`,
                    `On EU long-term residence you are away ${euUnsure.map(trip).join(', ')}: if all of that time is outside the EU the title lapses once the deadline has passed (§ 51 Abs. 9 Satz 1 Nr. 3); time in other EU countries does not count against it, which this calculator cannot tell.`,
                  ),
                renewalUnsure.length &&
                  L(
                    `${renewalUnsure.map(trip).join('、')} 的返回日在原许可到期之后，续期还在等待决定：原许可只延续到决定作出（§ 81 Abs. 4）。续期获批或申请仍在等待的话，按检查项里的期限判断（一般 ${v.lapseMonths.value} 个月，欧盟蓝卡 ${v.blueCardLapseMonths.value} 个月）；否则许可在到期后已失效（§ 51 Abs. 1 Nr. 1），本计算无法判断。`,
                    `For ${renewalUnsure.map(trip).join(', ')} you come back after the old permit ran out while the renewal is pending: the permit only continues until the decision (§ 81 Abs. 4). If the renewal is granted or still pending, the limit in the check below applies (usually ${v.lapseMonths.value} months, ${v.blueCardLapseMonths.value} on an EU Blue Card); otherwise the permit lapsed when it ran out (§ 51 Abs. 1 Nr. 1), which this calculator cannot tell.`,
                  ),
                mobilityUnsure.length &&
                  L(
                    `${mobilityUnsure.map(trip).join('、')} 持学习或研究许可在外超过期限：若这段时间是按欧盟学生或研究人员流动（指令 2016/801）在其他成员国学习或研究，许可不失效（§ 51 Abs. 1a Satz 2）；否则许可在期限后失效，本计算无法判断。`,
                    `On a study or research permit you are away past the limit for ${mobilityUnsure.map(trip).join(', ')}: it does not lapse if you were studying or doing research in another member state under Directive (EU) 2016/801 (§ 51 Abs. 1a Satz 2); otherwise it lapsed after the limit, which this calculator cannot tell.`,
                  ),
                awayText,
                afterUnsure.length &&
                  L(
                    `${afterUnsure.map(trip).join('、')} 出境时是否仍持有许可，取决于之前那次出境是否已使许可失效，本计算无法判断。`,
                    `Whether you still held the title when you left for ${afterUnsure.map(trip).join(', ')} depends on whether an earlier trip had ended it, which this calculator cannot tell.`,
                  ),
              ]
                .filter(Boolean)
                .join(L('', ' '))
            : relevant.some((e) => ongoing(e.trip))
              ? L(
                  '录入的出境到模拟日为止没有使许可失效（§ 51）；还没有回来的，要在下面的期限以前返回。',
                  'None of the trips you entered has ended a title by the simulation date (§ 51); if you are not back yet, come back by the deadline below.',
                )
              : relevant.some((e) => e.exempt)
                ? L(
                    '录入的出境都没有使许可失效（§ 51）。',
                    'None of the trips you entered ended a title (§ 51).',
                  )
                : L(
                    '录入的出境都在期限内返回，许可不因长期出境（§ 51 Abs. 1 Nr. 7）失效。',
                    'You come back in time from every trip you entered, so no title lapses for a long absence (§ 51 Abs. 1 Nr. 7).',
                  ),
        checks: relevant.map((e) =>
          e.euBy && !e.after
            ? {
                text: L(
                  `${trip(e)}（持欧盟长期居留）：${e.by} 前返回德国；若在欧盟以外，须 ${e.euBy} 前返回`,
                  `${trip(e)} (on EU long-term residence): back in Germany by ${e.by}, or by ${e.euBy} if outside the EU`,
                ),
                met: e.lapses ? false : e.unsure ? undefined : true,
                sources: [
                  ...v.euLapseMonths.sources,
                  ...v.euLapseYears.sources,
                  ...(e === last ? remainsSources : []),
                ],
              }
            : {
                text: e.after
                  ? L(
                      `${trip(e)}（出境时是否仍持有${N(KIND_NAMES[e.kind])}，取决于之前 ${e.after.map(trip).join('、')} 的出境）：仍持有的话，最晚 ${e.euBy ?? e.by} 返回${e.euBy ? `（在欧盟以内的，${e.by} 前）` : ''}`,
                      `${trip(e)} (whether you still held ${N(KIND_NAMES[e.kind])} when you left depends on the earlier trip${e.after.length > 1 ? 's' : ''} ${e.after.map(trip).join(', ')}): if you did, back by ${e.euBy ?? e.by}${e.euBy ? ` (${e.by} if within the EU)` : ''}`,
                    )
                  : e.pendingRenewal
                    ? L(
                        `${trip(e)}（${heldText(e)}，到期后续期待决定）：续期获批或申请仍在等待的话，最晚 ${e.by} 返回`,
                        `${trip(e)} (${heldText(e)}, renewal pending after it ran out): if the renewal is granted or still pending, back by ${e.by}`,
                      )
                    : e.expires
                      ? L(
                          `${trip(e)}（${heldText(e)}）：许可 ${e.by} 到期、没有录入续期，最晚当天返回`,
                          `${trip(e)} (${heldText(e)}): the permit expires on ${e.by} with no renewal entered, so back by that day`,
                        )
                      : e.studyEnd
                        ? L(
                            `${trip(e)}（${heldText(e)}）：最晚 ${e.by} 返回；即使按欧盟学生或研究人员流动在其他成员国学习或研究，也须在许可 ${e.studyEnd} 到期前返回（§ 51 Abs. 1 Nr. 1、Abs. 1a Satz 2）`,
                            `${trip(e)} (${heldText(e)}): back by ${e.by}; even under EU student or researcher mobility in another member state, back before the permit ran out on ${e.studyEnd} (§ 51 Abs. 1 Nr. 1, Abs. 1a Satz 2)`,
                          )
                        : e.mobility
                          ? L(
                              `${trip(e)}（${heldText(e)}）：最晚 ${e.by} 返回，按欧盟学生或研究人员流动在其他成员国学习或研究的除外（§ 51 Abs. 1a Satz 2）`,
                              `${trip(e)} (${heldText(e)}): back by ${e.by}, unless you were studying or doing research in another member state under EU student or researcher mobility (§ 51 Abs. 1a Satz 2)`,
                            )
                          : e.guided
                            ? L(
                                `${trip(e)}（${heldText(e)}）：按法条最晚 ${e.limit} 返回，按内政部的说明最晚 ${addMonths(e.trip.departed, lapseMonths('blue-card'))} 返回（PD-758）`,
                                `${trip(e)} (${heldText(e)}): back by ${e.limit} under the law, by ${addMonths(e.trip.departed, lapseMonths('blue-card'))} under the ministry’s guidance (PD-758)`,
                              )
                            : e.open && !e.lapses
                              ? L(
                                  `${trip(e)}（${heldText(e)}）：新许可的期限从离境日起算到 ${e.limit}，换许可以前的离境时间算不算待确认（PD-757）`,
                                  `${trip(e)} (${heldText(e)}): the new permit’s deadline counted from the day you left is ${e.limit}; whether the time away before the change counts is not settled (PD-757)`,
                                )
                              : backPending(e)
                                ? L(
                                    `${trip(e)}（${heldText(e)}，返回时续期仍待决定）：§ 51 的返回期限为 ${e.by}；原许可在续期决定前延续（§ 81 Abs. 4），返回时仍在等待`,
                                    `${trip(e)} (${heldText(e)}, renewal still pending when you came back): the § 51 limit is ${e.by}; the permit continued until the decision (§ 81 Abs. 4), which was still pending when you came back`,
                                  )
                                : L(
                                    `${trip(e)}（${heldText(e)}）：最晚 ${e.by} 返回${e.by === e.review?.approvedReturnBy ? '（外国人管理局批准的日期）' : ''}`,
                                    `${trip(e)} (${heldText(e)}): back by ${e.by}${e.by === e.review?.approvedReturnBy ? ', the date the immigration authority approved' : ''}`,
                                  ),
                ...(!e.after && reviewedText(e)),
                met: e.lapses ? false : e.unsure ? undefined : true,
                sources: [
                  ...((e.switched ?? e).kind === 'blue-card'
                    ? v.blueCardLapseMonths.sources
                    : (e.switched ?? e).kind === 'eu-long-term'
                      ? [...v.euLapseMonths.sources, ...v.euLapseYears.sources]
                      : v.lapseMonths.sources),
                  ...(e.open ||
                  e.guided ||
                  e.unlisted ||
                  e.left ||
                  e.exempt ||
                  e.unanswered ||
                  (e.lapses && !e.expires && e.taken.length)
                    ? awaySources
                    : []),
                  ...(e.pendingRenewal || backPending(e)
                    ? [aufenthG('§ 81 Abs. 4 Satz 1', '81')]
                    : []),
                  ...(e.mobility || e.studyEnd
                    ? [aufenthG('§ 51 Abs. 1 Nr. 1, Abs. 1a Satz 2', '51')]
                    : []),
                  ...(e.expires
                    ? [
                        aufenthG('§ 51 Abs. 1 Nr. 1', '51'),
                        { srcId: 'SRC-108', locator: 'Nr. 51.1.6.7 (p236)' },
                      ]
                    : []),
                  ...(e === last ? remainsSources : []),
                ],
              },
        ),
        notChecked,
        assumptions: [
          L(
            `期限从离境日起按日历月计，对应日当天返回仍算按时（BGB §§ 187、188，PD-120）；一般 ${v.lapseMonths.value} 个月，欧盟蓝卡 ${v.blueCardLapseMonths.value} 个月；欧盟长期居留离开欧盟 ${v.euLapseMonths.value} 个月（之前持过蓝卡的 ${v.euLapseBlueCardMonths.value} 个月）或离开德国 ${v.euLapseYears.value} 年。出境期间许可本身到期、又没有录入续期的，以到期日为最晚返回日（§ 51 Abs. 1 Nr. 1）。失效的许可在期限届满后不再算持有，直到录入的下一张许可生效。未来的出境按你填写的返回日判断。`,
            `Deadlines run in calendar months from the day you left, and coming back on the same day of the month is still in time (BGB §§ 187, 188, PD-120): usually ${v.lapseMonths.value} months, ${v.blueCardLapseMonths.value} on an EU Blue Card; EU long-term residence lapses after ${v.euLapseMonths.value} months outside the EU (${v.euLapseBlueCardMonths.value} after a Blue Card) or ${v.euLapseYears.value} years outside Germany. If the permit itself expires while you are away and no renewal is entered, its expiry is the last day to come back (§ 51 Abs. 1 Nr. 1). A lapsed title is no longer held after the deadline until the next permit you entered begins. Future trips are judged by the return date you entered.`,
          ),
        ],
        pendingDetails: ['PD-120', ...openDetails],
      });
    }
  }

  return { policyAsOf: de.asOf, pathways, renewedCard, priorSettlement };
}
