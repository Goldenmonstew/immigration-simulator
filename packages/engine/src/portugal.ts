import {
  portugal2026_11 as pt,
  portugalFull2026_11,
  portugalTimeCertificateSources,
} from '@uk-immigration/policy-data/portugal';
import type { SourceRef } from '@uk-immigration/policy-data';
import { addDays, addMonths, addYears, fromDay, toDay } from './dates';
import {
  HORIZON_YEARS,
  afterYears,
  cardToRenew,
  firstStart,
  goldenVisaNote,
  horizonEnd,
  monthSpan,
  renewalNote,
  renewedCard,
  withRenewal,
} from './pilot';
import type {
  DatedTitle,
  GoldenVisaBar,
  PilotCheck,
  PilotPathway,
  PilotResult,
  PilotStatus,
  RenewedCard,
} from './pilot';
import {
  DaySet,
  daysAbroad,
  inAnyPermit,
  sameDayBefore,
  timeAbroad,
  yearsBefore,
  yearsFrom,
  yearsThrough,
} from './portugal-days';
import type { Stretch } from './portugal-days';
import { textFor } from './rule';
import type { Lang } from './rule';
import type { IsoDate, Locale } from './types';

// Portugal pilot (phase 19, task 71): naturalisation (Lei 37/81 art. 6, 15 as
// amended by LO 1/2026, and the earlier text for applications pending when it
// came into force), permanent residence (Lei 23/2007 art. 80), EU long-term
// residence (art. 125–126) and the golden visa (ARI, art. 90-A) minimum stays
// and renewal. Language, income, criminal record and investment are out of
// scope.

/**
 * temporary: ordinary temporary residence (work, family and others);
 * golden-visa: residence for investment (ARI); study: study, unpaid
 * traineeship or volunteering; visa: a residence visa before the first
 * permit; protection-pending: the provisional permit held while a claim for
 * international protection is decided (Lei 27/2008 art. 27 n.º 1);
 * international-protection: the permit issued once refugee status or
 * subsidiary protection is granted, to the family too (Lei 27/2008 art. 67);
 * temporary-protection: the title for people displaced by the war in Ukraine
 * (Lei 67/2003 art. 10);
 * permanent: permanent residence (art. 76); ari-permanent: permanent
 * residence for investment, from a golden visa (DR 84/2007 art. 65-K);
 * eu-long-term: EU long-term resident status (art. 125–131).
 */
export const PT_PERMIT_KINDS = [
  'temporary',
  'golden-visa',
  'study',
  'visa',
  'protection-pending',
  'international-protection',
  'temporary-protection',
  'permanent',
  'ari-permanent',
  'eu-long-term',
] as const;
export type PtPermitKind = (typeof PT_PERMIT_KINDS)[number];

/**
 * cplp: a Portuguese-speaking country; eu: an EU member state; eea: another
 * EEA state or Switzerland (free movement, but not EU for naturalisation).
 */
export const PT_NATIONALITY_ROUTES = [
  'cplp',
  'eu',
  'eea',
  'other',
  'stateless',
] as const;
export type PtNationalityRoute = (typeof PT_NATIONALITY_ROUTES)[number];

export interface PtPermit extends DatedTitle {
  kind: PtPermitKind;
  /**
   * The date on the card, once `to` no longer gives it because the permit is
   * taken as renewed (contract §6). Never asked for.
   */
  recordedTo?: IsoDate;
}

/** Left Portugal on `departed`, came back on `returned`. */
export interface PtTrip {
  departed: IsoDate;
  returned: IsoDate;
}

export interface PtRequest {
  simulationDate: IsoDate;
  permits: PtPermit[];
  trips: PtTrip[];
  route: PtNationalityRoute;
  /**
   * A naturalisation application made on this date and still pending when
   * LO 1/2026 came into force.
   */
  pendingApplication?: IsoDate;
  /** The first temporary residence permit was applied for on this date. */
  residenceApplied?: IsoDate;
  /**
   * Dates that show when the renewal of the card held was filed: the filing
   * itself or, without it, AIMA's receipt or its payment proof.
   */
  renewal?: {
    filedOn?: IsoDate;
    receiptIssuedOn?: IsoDate;
    paymentProofIssuedOn?: IsoDate;
  };
  /**
   * Set by the calculator: the day a minor who applies for nationality comes
   * of age. When it is the simulation date, it is that day being judged.
   */
  adultOn?: IsoDate;
  /**
   * Set by the calculator, for EU long-term resident status: the application
   * that led to international protection, and the day it was granted. Whether
   * the wait for it counts is not settled (PD-726). `broken` is an answer that
   * the residence since that application was.
   */
  protection?: { appliedOn: IsoDate; grantedOn?: IsoDate; broken?: boolean };
  /**
   * Set by the calculator: why the golden visa held cannot be renewed as
   * things stand.
   */
  goldenVisaBar?: GoldenVisaBar & {
    /** What projections say of it, if not the usual note. */
    note?: string;
  };
  locale?: Locale;
}

export type PtPathwayId =
  'PT-NATURALISATION' | 'PT-PERMANENT' | 'PT-EU-LONG-TERM' | 'PT-GOLDEN-VISA';
export interface PtCheck extends PilotCheck {
  /** What the full model says under the check, if not the whole summary. */
  note?: string;
  /** Its own pending details, if not all of the pathway's. */
  pending?: string[];
}
export interface PtPathway extends PilotPathway<PtPathwayId> {
  checks: PtCheck[];
  /** The first date met under an uncertain reading, up to the sure one. */
  possibleDate?: IsoDate;
  /**
   * With the status UNKNOWN: the date the years are complete for sure, or, for
   * naturalisation, by the residence permits alone when there are trips. For a
   * golden visa, the first day of its renewal period.
   */
  sureDate?: IsoDate;
  /**
   * For a minor with the years there before coming of age: the result on that
   * day, unless it is this one with that day for its date.
   */
  onceAdult?: PtPathway;
  /**
   * For EU long-term resident status on international protection: what the
   * explanation takes from here (protectionTime in portugal-full-residence).
   */
  protection?: {
    /**
     * The possible date counts the wait for protection, up to its first
     * permit, and what `also` names.
     */
    wait?: {
      /**
       * The first permit begun once protection was granted. Unknown without
       * the day of the grant, unless its own permit is the first begun since
       * the application.
       */
      until?: IsoDate;
      also: string;
      /**
       * Without `until`: works out the dates for the best answer to what is
       * missing. That is the day of the grant or, where it is known or no
       * permit has begun since the application, the permits since.
       */
      atBest: () => PtPathway;
      /** Whether a question on the renewal of a card is unanswered. */
      asksRenewal: boolean;
    };
    /** What the sure date waits for besides the permits. */
    why: string;
    /** What the trips entered for later will interrupt. */
    planned: string;
  };
  /** The days a golden visa can still be renewed on, the last one included. */
  renewalWindow?: { from: IsoDate; to: IsoDate };
}
export interface PtResult extends PilotResult<PtPathwayId> {
  pathways: PtPathway[];
  renewedCard?: RenewedCard;
}

const v = pt.values;
const {
  expiredPermitRenewal,
  pendingRenewalCardFrom,
  temporaryPermitYears,
  temporaryRenewalYears,
} = portugalFull2026_11.values;
type Verdict = 'yes' | 'maybe' | 'no';
/** Why time after a card or visa ended may count: see `accepted` below. */
type Ground = 'months' | 'extended' | 'renewal' | 'visa';

// Kinds of residence title each count rests on.
const TITLES: PtPermitKind[] = [
  'temporary',
  'golden-visa',
  'study',
  'international-protection',
  'permanent',
  'ari-permanent',
  'eu-long-term',
];
// The temporary residence permits of the foreigners law (art. 74 n.º 1).
const TEMPORARY: PtPermitKind[] = ['temporary', 'golden-visa', 'study'];
// Permits that end and are renewed.
const RENEWED: PtPermitKind[] = [...TEMPORARY, 'international-protection'];
const FULL: PtPermitKind[] = [
  'temporary',
  'golden-visa',
  'international-protection',
  'permanent',
  'ari-permanent',
  'eu-long-term',
];

/**
 * The permit held while a claim for international protection is decided: the
 * current text, and the one before it for claims made by 2026-09-11.
 */
const provisionalPermit: SourceRef[] = [
  { srcId: 'SRC-691', locator: 'Lei 27/2008 art. 27 n.º 1 (p32)' },
  { srcId: 'SRC-690', locator: 'Lei 27/2008 art. 27 n.º 1 (p21)' },
];
/** The permit for international protection, and the rights that go with it. */
const protectionPermit: SourceRef[] = [
  { srcId: 'SRC-690', locator: 'Lei 27/2008 arts. 65, 67 (pp29–30)' },
];
/** A relative's permit lasts as long as that of the resident. */
const relativesPermit: SourceRef = {
  srcId: 'SRC-123',
  locator: 'art. 107 n.º 1 (p82)',
};
/** The foreigners law applies to its holders only to fill gaps. */
const protectionScope: SourceRef[] = [
  { srcId: 'SRC-123', locator: 'art. 4 n.º 2 b)–c) (p31)' },
];
/** What the title for temporary protection is, and that it stands alone. */
const temporaryProtectionTitle: SourceRef[] = [
  {
    srcId: 'SRC-873',
    locator: 'Lei 67/2003 arts. 7, 10 (p3), 21 n.º 1 (p5)',
  },
  { srcId: 'SRC-876', locator: 'Pergunta 9' },
];
/** The residence permit that comes with it. */
const temporaryProtectionPermit: SourceRef = {
  srcId: 'SRC-875',
  locator: 'Portaria 105-A/2022, preâmbulo e art. 2 (p1)',
};
/** Its beneficiaries cannot have EU long-term resident status. */
const temporaryProtectionBar: SourceRef = {
  srcId: 'SRC-123',
  locator: 'art. 125 n.º 2 b) (p100), art. 126 n.º 2 (p101)',
};

const later = (a: IsoDate, b: IsoDate) => (a > b ? a : b);
const earlier = (a: IsoDate, b: IsoDate) => (a < b ? a : b);
/** English count: "1 trip", "3 trips". */
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// Cards that ended in this range keep the right of residence for longer.
const { expiredFrom, expiredUntil } = expiredPermitRenewal.value;
const extended = (to: IsoDate) => to >= expiredFrom && to <= expiredUntil;
/** The range, and the day until which they were valid. */
const extension = {
  from: toDay(expiredFrom),
  to: toDay(expiredUntil),
  through: toDay(expiredPermitRenewal.value.acceptedUntil),
  source: { srcId: 'SRC-546', locator: 'DL 85-B/2025 art. 2(1), p2' },
};

/**
 * The last day of the right of residence after a temporary card ended on
 * `to`, with no renewal under way (SRC-126, SRC-546).
 */
export const ptResidenceRightEnds = (to: IsoDate) =>
  extended(to)
    ? v.residenceRightExtendedUntil.value
    : addMonths(to, v.residenceRightMonths.value);

/**
 * Whether it is a residence title, which replaces the one before it: a visa is
 * not, nor is the permit held while a claim for protection is decided.
 */
export const ptIsTitle = ({ kind }: PtPermit) => TITLES.includes(kind);
/** Whether it is one that ends and is renewed. */
export const ptIsRenewed = ({ kind }: PtPermit) => RENEWED.includes(kind);

/** Whether it is the title for temporary protection. */
export const ptIsTemporaryProtection = ({ kind }: PtPermit) =>
  kind === 'temporary-protection';
/** The last day that title is valid with no other permit to replace it. */
const temporaryProtectionEnds = ({ to = '' }: PtPermit) =>
  later(to, v.temporaryProtectionUntil.value);

/**
 * Whether the permit held on the simulation date is the title for temporary
 * protection, with which one cannot apply for the EU status (art. 125 n.º 2 b)
 * or permanent residence (art. 4 n.º 2 b).
 */
export const ptOnTemporaryProtection = ({
  permits,
  simulationDate: on,
}: Pick<PtRequest, 'permits' | 'simulationDate'>) =>
  permits.some(
    (title) =>
      ptIsTemporaryProtection(title) &&
      title.from <= on &&
      on <= temporaryProtectionEnds(title) &&
      !permits.some(
        (p) => ptIsTitle(p) && p.from >= title.from && p.from <= on,
      ),
  );

type PermitsOnDate = Pick<
  PtRequest,
  'permits' | 'simulationDate' | 'goldenVisaBar'
>;

/**
 * Which rows can be the card to renew: a residence title or, with none of those
 * running or to come on that date, the permit held while a claim for protection
 * is decided.
 */
export const ptRenewalCard = ({
  permits,
  simulationDate,
}: Pick<PtRequest, 'permits' | 'simulationDate'>) => {
  const titled = permits.some(
    (p) => ptIsTitle(p) && (!p.to || p.to >= simulationDate),
  );
  return (permit: PtPermit) =>
    ptIsTitle(permit) || (permit.kind === 'protection-pending' && !titled);
};

/**
 * Temporary permits are renewable (SRC-123 art. 75 n.º 1, p65), golden visas
 * (art. 90-A n.º 2, p72) and student permits (arts. 91 n.º 2, 92 n.º 2, p73,
 * p76) included. A residence visa is not: it lasts four months and is extended
 * by 90 days at most (art. 58 n.º 2, p57; art. 72 n.º 1 c, p64). Permits
 * without a time limit need no renewal. The permit held while a claim for
 * protection is decided is renewed until the decision (SRC-691 art. 27 n.º 1,
 * p32), the one issued after it for as long again (SRC-690 art. 67, p29). The
 * title for temporary protection replaces the card before it and is extended
 * for all at once (PD-755).
 */
const renewable = (req: PermitsOnDate) => {
  const isCard = ptRenewalCard(req);
  return (permit: PtPermit) =>
    isCard(permit) || ptIsTemporaryProtection(permit)
      ? [...RENEWED, 'protection-pending'].includes(permit.kind) &&
        !(req.goldenVisaBar?.lost && permit.kind === 'golden-visa')
      : undefined;
};

/**
 * The end of a card. One that no projection reaches, such as 9999-12-31
 * entered for a permit without a time limit, is none (see cardToRenew).
 */
export const ptCardEnd = ({ to }: PtPermit, on: IsoDate) =>
  to && to < addYears(on, 2 * HORIZON_YEARS) ? to : undefined;

/** The permits with the last temporary card renewed when it ends. */
export const ptWithRenewal = (req: PermitsOnDate) =>
  withRenewal(req.permits, req.simulationDate, renewable(req));

/**
 * The golden visa cards, and the one held: each renewal replaces the card
 * before it, so the latest started by the simulation date, else the first one
 * to come.
 */
function goldenVisas({ permits, simulationDate }: PermitsOnDate) {
  const cards = permits
    .filter((p) => p.kind === 'golden-visa' && !p.assumed)
    .sort((a, b) => (a.from < b.from ? -1 : 1));
  const held =
    cards.filter((p) => p.from <= simulationDate).at(-1) ?? cards.at(0);
  return { cards, held };
}

/** The golden visa held, when projections take it as renewed. */
export function ptGoldenVisaToRenew(req: PermitsOnDate) {
  const card = cardToRenew(req.permits, req.simulationDate, renewable(req));
  return card === goldenVisas(req).held ? card : undefined;
}

/**
 * When the renewal of a card that ends on `end` can be filed: from 90 to 30
 * days before (PD-149), though not before the card begins. One of 30 days or
 * less opens after its deadline: no day is left.
 */
export const ptRenewalPeriod = ({ from }: PtPermit, end: IsoDate) => ({
  opens: later(addDays(end, -v.renewalWindowDays.value), from),
  deadline: addDays(end, -v.renewalDeadlineDays.value),
});

/**
 * When the renewal of a card was filed, by what the answers show by `on`, `by`
 * being which. The filing date counts alone; without one for this card, AIMA's
 * receipt or its payment proof does. One paper within the period is enough, and
 * one from after it goes before one from ahead of it, which may be left from
 * the renewal before.
 */
export function ptRenewalFiling(
  renewal: PtRequest['renewal'],
  card: PtPermit,
  { opens, deadline }: { opens: IsoDate; deadline: IsoDate },
  on: IsoDate,
) {
  const told = (by: keyof NonNullable<PtRequest['renewal']>) => {
    const day = renewal?.[by];
    return day && day >= card.from ? [{ by, day }] : [];
  };
  const filed = told('filedOn');
  const dates = (
    filed.length
      ? filed
      : [...told('receiptIssuedOn'), ...told('paymentProofIssuedOn')]
  ).filter(({ day }) => day <= on);
  const inTime = dates.find(({ day }) => day >= opens && day <= deadline);
  if (inTime) return { ...inTime, when: 'in time' as const };
  const shown = dates.find(({ day }) => day > deadline) ?? dates[0];
  return shown
    ? {
        ...shown,
        when: shown.day < opens ? ('early' as const) : ('late' as const),
      }
    : undefined;
}

type PtFiling = NonNullable<ReturnType<typeof ptRenewalFiling>>;

/** The paper that shows a renewal was filed, when its own date is not given. */
const ptFilingPaper = (L: Lang, { by }: PtFiling) =>
  by === 'receiptIssuedOn'
    ? L('回执', 'receipt')
    : by === 'paymentProofIssuedOn'
      ? L('缴费凭证', 'payment proof')
      : undefined;

/**
 * What is said of a date after the deadline. A paper can be issued after the
 * filing, whose own day decides whether that was late (arts. 78 n.º 1, 201).
 */
export function ptFiledLate(L: Lang, filing: PtFiling) {
  const paper = ptFilingPaper(L, filing);
  return paper
    ? L(
        `所填的${paper}签发日 ${filing.day} 晚于这一期限，是否逾期看实际递交日（art. 78 n.º 1）`,
        `the ${paper} you entered was issued later, on ${filing.day}, but whether the renewal is late depends on the day it was filed (art. 78 n.º 1)`,
      )
    : L(
        `所填的递交日期 ${filing.day} 晚于这一期限`,
        `the filing date you entered, ${filing.day}, is later`,
      );
}

/**
 * What is said of a renewal filed before its period, first in one sentence: the
 * summary of a result shows no more. The rules set no bar to it, nor is it
 * among the grounds for rejecting outright (DR 84/2007 art. 51 n.º 10; PD-149).
 */
export function ptFiledEarly(L: Lang, day: IsoDate, expiry: IsoDate) {
  const [first, last] = [
    v.renewalWindowDays.value,
    v.renewalDeadlineDays.value,
  ];
  const opens = addDays(expiry, -first);
  const deadline = addDays(expiry, -last);
  const ahead = toDay(opens) - toDay(day);
  return [
    L(
      `条例写的续期窗口是到期前 ${first} 天至 ${last} 天，按卡面到期日 ${expiry} 为 ${opens} 至 ${deadline}；所填日期 ${day} 早了 ${ahead} 天，能不能续以 AIMA 的决定为准。`,
      `The regulation’s renewal window is ${first} to ${last} days before the permit expires, ${opens} to ${deadline} for one that expires on ${expiry}; the date you entered, ${day}, is ${plural(ahead, 'day')} early, and whether it is renewed is for AIMA to decide.`,
    ),
    L(
      `条例只写“可以”在这段时间申请（DR 84/2007 art. 63 n.º 16），没有写提早递交的怎么处理；法律只规定最晚在到期前 ${last} 天申请（art. 78 n.º 1）。`,
      `The regulation only says that renewal may be applied for in that window (DR 84/2007 art. 63 n.º 16), not what happens to an earlier application; the law only sets the latest day, ${last} days before expiry (art. 78 n.º 1).`,
    ),
  ];
}

/**
 * The day the first newer residence title starts, or that for temporary
 * protection.
 */
export const ptNextTitle = (
  permits: PtPermit[],
  card: PtPermit,
): IsoDate | undefined =>
  permits
    .filter(
      (p) => (ptIsTitle(p) || ptIsTemporaryProtection(p)) && p.from > card.from,
    )
    .map((p) => p.from)
    .sort()[0];

export function evaluatePortugal(
  req: PtRequest,
  /**
   * In the full model, the ended cards whose renewal AIMA is still deciding,
   * or was until the next card.
   */
  renewing: PtPermit[] = [],
  /** Cards that may belong there: the question has not been answered. */
  asked: PtPermit[] = [],
): PtResult {
  const L = textFor(req);
  const sim = req.simulationDate;
  const simDay = toDay(sim);
  const pending = req.pendingApplication;
  const today =
    req.adultOn === sim
      ? L('成年那天', 'on the day you come of age')
      : L('模拟日', 'on the simulation date');
  const permits = ptWithRenewal(req);
  // Free movement: outside the foreigners law (art. 4 n.º 2 a).
  const eu = req.route === 'eu' || req.route === 'eea';
  const longest = Math.max(
    v.oldIntervalYears.value,
    ...Object.values(v.nationalityIntervalYears.value),
  );
  const first = pending && pending < sim ? pending : sim;
  // Time on a residence visa is not relied on (PD-140). A permit held while a
  // claim for protection is decided brings only nationality nearer, so a title
  // still to come sets how far to look.
  const end = horizonEnd(
    sim,
    firstStart(permits.filter(ptIsTitle), sim) ??
      firstStart(
        permits.filter((p) => p.kind !== 'visa'),
        sim,
      ),
  );
  // Days outside these are not looked at.
  const firstDay = toDay(addYears(first, -longest)) - 1;
  const finalDay = toDay(end);
  const daysOf = (parts: Stretch[]) =>
    new DaySet(
      parts.map(({ from, to }) => ({
        from: Math.max(from, firstDay),
        to: Math.min(to, finalDay),
      })),
    );
  /**
   * The last day a permit counts: permanent residence and EU long-term
   * resident status have no time limit whatever the card says (art. 76
   * n.º 1–2, art. 129 n.º 9, art. 131 n.º 6); one without an end date lasts until its
   * renewal (the next one of the same kind) starts. The permit held while a
   * claim for protection is decided ends with the next title as well. That for
   * temporary protection is held beside no other title: whichever begins later
   * ends the one before it (PD-755).
   */
  const lastDay = (permit: PtPermit) => {
    if (
      permit.kind === 'permanent' ||
      permit.kind === 'ari-permanent' ||
      permit.kind === 'eu-long-term'
    )
      return end;
    /** The day before the first of these to begin after it. */
    const before = (these: (p: PtPermit) => boolean) => {
      const next = permits
        .filter((p) => these(p) && p.from > permit.from)
        .map((p) => p.from)
        .sort()[0];
      return next ? addDays(next, -1) : undefined;
    };
    const displaced = ptIsTemporaryProtection(permit);
    const own = displaced
      ? temporaryProtectionEnds(permit)
      : (permit.to ??
        before(
          (p) =>
            p.kind === permit.kind ||
            (permit.kind === 'protection-pending' && ptIsTitle(p)),
        ) ??
        end);
    const replaced = before(
      (p) => ptIsTemporaryProtection(p) || (displaced && ptIsTitle(p)),
    );
    return replaced ? earlier(own, replaced) : own;
  };
  const holding = (kinds: PtPermitKind[], of = permits) =>
    daysOf(
      of
        .filter((p) => kinds.includes(p.kind))
        .map((p) => ({ from: toDay(p.from), to: toDay(lastDay(p)) })),
    );
  const titled = holding(TITLES);
  // The wait for a decision on international protection has a permit of its
  // own, under the asylum law: legal residence for nationality, but not
  // temporary residence, and open for the EU status (PD-726).
  const awaiting = holding(['protection-pending']);
  const awaited = awaiting.stretches.length > 0;
  // Once it is granted there is another, which may be no temporary residence
  // permit either (PD-744).
  const protectedDays = holding(['international-protection']);
  // Temporary protection has a law of its own. No law says whether its time
  // counts once another permit follows, so it only perhaps does.
  const displaced = holding(['temporary-protection']).except(titled);
  const hasDisplaced = displaced.stretches.length > 0;
  const displacedSources = hasDisplaced
    ? [
        ...temporaryProtectionTitle,
        ...v.temporaryProtectionUntil.sources,
        ...v.temporaryProtectionEuUntil.sources,
      ]
    : [];
  /** That time as one more thing a reading takes. */
  const displacedToo = (pd: string) =>
    L(
      `计入临时保护的时间，${pd}`,
      `counting time under temporary protection, ${pd}`,
    );
  /** Nothing is entered to follow the wait: the decision is still to come. */
  const stillAwaiting = !!awaiting.except(titled).at(finalDay);
  // The right of residence goes on for a time after a temporary card expires
  // (SRC-126, SRC-546), or for as long as its renewal is being processed
  // (SRC-845); how that time counts is uncertain (PD-145, PD-433). It keeps
  // continuity, but is a permit to apply with only after a permit other than
  // study and until a newer permit replaces it.
  const lapses: (Stretch & { ground: Ground; study: boolean })[] = [];
  const toApply: (Stretch & { ground: Ground })[] = [];
  for (const permit of permits) {
    // A card that outlasts the search leaves no time after it to count, nor
    // does one that temporary protection replaced before its date.
    if (
      !permit.to ||
      permit.to >= end ||
      permit.to > lastDay(permit) ||
      !ptIsRenewed(permit)
    )
      continue;
    const from = toDay(permit.to) + 1;
    const kept = renewing.includes(permit) || asked.includes(permit);
    const right = kept ? finalDay : toDay(ptResidenceRightEnds(permit.to));
    const next = ptNextTitle(permits, permit);
    const until = next ? Math.min(toDay(next) - 1, right) : right;
    const study = permit.kind === 'study';
    const ground = kept
      ? 'renewal'
      : extended(permit.to)
        ? 'extended'
        : 'months';
    if (!study) toApply.push({ from, to: until, ground });
    lapses.push({
      from,
      // The first months need no such cut: a newer card's own run past them.
      to: Math.max(
        until,
        toDay(addMonths(permit.to, v.residenceRightMonths.value)),
      ),
      ground,
      study,
    });
  }
  const graceToApply = daysOf(toApply);
  // The grace only fills days without a valid permit: on other days the
  // permit held decides how the day counts.
  const valid = titled.or(displaced);
  const grace = daysOf(lapses.filter((x) => !x.study)).except(valid);
  const studyGrace = daysOf(lapses.filter((x) => x.study)).except(valid);
  const lapsed = grace.or(studyGrace);
  /** The grounds on which time after a card ended counts from `a` to `b`. */
  const groundsIn = (a: number, b: number, days = lapsed) => [
    ...new Set(
      lapses
        .filter(
          ({ from, to }) => days.count(Math.max(a, from), Math.min(b, to)) > 0,
        )
        .map(({ ground }) => ground),
    ),
  ];
  // Departure and return days count as days in Portugal (PD-146).
  const tripDays = req.trips.map(daysAbroad);
  const away = daysOf(tripDays);
  /** The first day some trip from `from` on has kept you abroad `months`. */
  // Without `to`, a recorded trip is followed to its return, past the
  // horizon.
  const awayDates = (from: IsoDate, months: number, to?: IsoDate, after = '') =>
    req.trips
      .map((t) => {
        const a = later(addDays(t.departed, 1), from);
        const d = addMonths(addDays(a, -1), months);
        const b = addDays(t.returned, -1);
        return d <= (to ? earlier(b, to) : b) ? d : '';
      })
      .filter((d) => d > after)
      .sort();
  const awayFor = (from: IsoDate, months: number, to = end) =>
    awayDates(from, months, to)[0] as IsoDate | undefined;
  /** The earlier of two optional dates. */
  const sooner = (a?: IsoDate, b?: IsoDate) =>
    a && b ? earlier(a, b) : (a ?? b);
  const firstOf = (a?: number, b?: number) =>
    a && b ? Math.min(a, b) : (a ?? b);
  const dateOf = (day?: number) => (day ? fromDay(day) : undefined);
  /**
   * From the first date met for sure and the first met under an uncertain
   * reading: met on the simulation date only under that reading is unknown.
   */
  const statusOf = (earliest?: IsoDate, possible?: IsoDate): PilotStatus =>
    earliest === sim
      ? 'MET'
      : possible === sim
        ? 'UNKNOWN'
        : earliest
          ? 'FUTURE'
          : possible
            ? 'UNKNOWN'
            : 'NOT_MET';
  /** The date under an uncertain reading, when it comes before the sure one. */
  const maybeNote = (
    earliest: IsoDate | undefined,
    possible: IsoDate | undefined,
    zh: string,
    en: string,
    pds: string[],
  ) =>
    !possible || (earliest && possible >= earliest)
      ? ''
      : possible === sim
        ? L(
            `${zh}，${today}可能已经满足，原文未写明（${pds.join('、')}）。`,
            ` ${en}, you may already qualify ${today}; the rules do not say (${pds.join(', ')}).`,
          )
        : L(
            `${zh}，最早可能是 ${possible}，原文未写明（${pds.join('、')}）。`,
            ` ${en}, it could be as early as ${possible}; the rules do not say (${pds.join(', ')}).`,
          );
  // What AIMA accepts about the time after a card or visa ends. It has not
  // said whether that time counts.
  const accepted: Record<
    Ground,
    { text: string; pending: string; sources: SourceRef[] }
  > = {
    extended: {
      text: L(
        `在 ${expiredFrom} 至 ${expiredUntil} 到期的居留卡，居留权保持到 ${v.residenceRightExtendedUntil.value}`,
        `the right of residence lasts until ${v.residenceRightExtendedUntil.value} for cards that ended between ${expiredFrom} and ${expiredUntil}`,
      ),
      pending: 'PD-145',
      sources: v.residenceRightExtendedUntil.sources,
    },
    months: {
      text: L(
        `居留卡到期后 ${v.residenceRightMonths.value} 个月内居留权还在`,
        `the right of residence lasts ${v.residenceRightMonths.value} months after a card ends`,
      ),
      pending: 'PD-145',
      sources: v.residenceRightMonths.sources,
    },
    renewal: {
      text: L(
        '续期办理期间居留卡在葡萄牙境内继续有效',
        'a card stays valid in Portugal while its renewal is being processed',
      ),
      pending: 'PD-433',
      sources: pendingRenewalCardFrom.sources,
    },
    visa: {
      text: L(
        `在 ${expiredFrom} 及以后到期的签证，有效到 ${v.visaAcceptedUntil.value}`,
        `visas that ended on or after ${expiredFrom} stayed valid until ${v.visaAcceptedUntil.value}`,
      ),
      pending: 'PD-140',
      sources: v.visaAcceptedUntil.sources,
    },
  };
  const lapseSources = (grounds: Ground[]) =>
    grounds.length
      ? [
          ...new Set(grounds.flatMap((ground) => accepted[ground].sources)),
          ...portugalTimeCertificateSources,
        ]
      : [];
  /** An uncertain reading that counts time after a card or visa ended. */
  interface LapseReading {
    grounds: Ground[];
    /** Whether it counts time under temporary protection. */
    displaced?: boolean;
    /** Its other open points, that time included. */
    also: string[];
    /** The years in question. */
    counts: string;
  }
  const sentences = (...parts: string[]) =>
    parts.filter(Boolean).join(L('', ' '));
  const certificate = L(
    'AIMA 的居留年限证明（certidão de contagem do tempo de residência）上写有它算的年数，只能在葡萄牙境内上网申请：certidao.aima.gov.pt。',
    'AIMA’s certificate (certidão de contagem do tempo de residência) shows the time it counts; it can only be requested online, from within Portugal, at certidao.aima.gov.pt.',
  );
  /** Open points besides the main one, in brackets. */
  const besides = (points: string[]) =>
    points.length
      ? L(`（另外${points.join('；')}）`, ` (also ${points.join('; ')})`)
      : '';
  /**
   * The conclusion (`may`) of such a reading, what AIMA accepts and leaves
   * open, how to see what it counts, and what holds without that time.
   */
  const lapseNote = (
    may: string,
    { grounds, also, counts }: LapseReading,
    otherwise = '',
  ) => {
    const facts = grounds.map((ground) => accepted[ground]);
    const pds = [...new Set(facts.map(({ pending }) => pending))];
    const ended = !grounds.includes('visa')
      ? ['居留卡', 'a card']
      : grounds.length === 1
        ? ['签证', 'your visa']
        : ['签证和居留卡', 'your visa and a card'];
    return sentences(
      may +
        (asked.length
          ? L(
              '，要看旧卡到期后、新卡开始前续期是不是一直在办理，请在问卷里补答',
              ', depending on whether the renewal was being processed the whole time between your cards; please answer this in the questionnaire',
            )
          : L(
              `，要看${ended[0]}到期后的时间算不算`,
              `, depending on whether the time after ${ended[1]} ended counts`,
            )) +
        besides(also) +
        L('。', '.'),
      L(
        `AIMA 承认${facts.map(({ text }) => text).join('，也承认')}，但没有说这段时间算不算${counts}（${pds.join('、')}）。`,
        `AIMA says ${facts.map(({ text }) => text).join(' and that ')}, but not whether that time counts toward ${counts} (${pds.join(', ')}).`,
      ),
      certificate,
      otherwise,
    );
  };
  /** The summary of a pathway whose uncertain date rests on such time. */
  const lapseSummary = (
    met: string,
    reading: LapseReading,
    sure: string,
    earliest?: IsoDate,
    possible?: IsoDate,
  ) =>
    possible === sim
      ? lapseNote(
          L(`${today}可能已经${met}`, `You may already ${met} ${today}`),
          reading,
          earliest
            ? L(
                `不算的话，最早是 ${earliest}。`,
                `If it does not count, the earliest date is ${earliest}.`,
              )
            : L(
                '不算的话，现在还不满足。',
                'If it does not count, you do not qualify yet.',
              ),
        )
      : sentences(
          earliest ? sure : '',
          lapseNote(
            L(
              `${earliest ? '也可能提前到' : '最早可能是'} ${possible}`,
              `It could be as early as ${possible}`,
            ),
            reading,
          ),
        );
  /** The same where it rests on something else: `takes` says on what. */
  const openSummary = (
    met: string,
    takes: string,
    ifNot: string,
    sure: string,
    earliest?: IsoDate,
    possible?: IsoDate,
  ) =>
    possible === sim
      ? sentences(
          L(
            `${today}可能已经${met}${takes}`,
            `You may already ${met} ${today}${takes}`,
          ),
          earliest
            ? L(
                `${ifNot}，最早是 ${earliest}。`,
                `${ifNot}, the earliest date is ${earliest}.`,
              )
            : L(
                `${ifNot}，现在还不满足。`,
                `${ifNot}, you do not qualify yet.`,
              ),
        )
      : sentences(
          earliest ? sure : '',
          L(
            `${earliest ? '也可能提前到' : '最早可能是'} ${possible}${takes}`,
            `It could be as early as ${possible}${takes}`,
          ),
          earliest
            ? ''
            : L(
                `${ifNot}，${HORIZON_YEARS} 年内达不到。`,
                `${ifNot}, you will not get there within ${HORIZON_YEARS} years.`,
              ),
        );
  const projection = L(
    '最早日期假设模拟日之后一直在葡萄牙（已录入的未来出境除外），没有到期日的许可都按时续期。',
    'Projected dates assume you stay in Portugal after the simulation date (apart from trips you entered) and that permits without an end date are renewed on time.',
  );
  // Study permits cover traineeships, renewed once at most, and volunteering,
  // not renewed (SRC-123 art. 93 n.º 2, p76; art. 94 n.º 2, p77).
  const residenceProjection =
    projection +
    renewalNote(L, permits) +
    (req.goldenVisaBar?.lost ||
    permits.some((p) => p.assumed && p.kind === 'golden-visa')
      ? (req.goldenVisaBar?.note ?? goldenVisaNote(L, req.goldenVisaBar))
      : '') +
    (permits.some((p) => p.assumed && p.kind === 'study')
      ? L(
          '学习类许可中，实习许可最多续一次，志愿者许可不能续期（Lei 23/2007 art. 93 n.º 2、art. 94 n.º 2），不适用这样的推算。',
          ' Among study permits, one for a traineeship can be renewed once at most and one for volunteering not at all (Lei 23/2007 art. 93 n.º 2, art. 94 n.º 2), so this does not hold for them.',
        )
      : '') +
    // The form has no kind for a permit to look for work, so it is entered as
    // an ordinary one after study.
    (permits.some((p) => p.assumed && p.kind === 'temporary') &&
    permits.some((p) => p.kind === 'study')
      ? L(
          `学习或研究结束后找工作或创业用的许可最长 ${v.jobSearchYears.value} 年（Lei 23/2007 art. 122 n.º 1 p），有雇佣或服务合同才能续期（DR 84/2007 art. 63 n.º 15），没有的不适用这样的推算。`,
          ` A permit to look for work or start a business after study or research lasts ${plural(v.jobSearchYears.value, 'year')} at most (Lei 23/2007 art. 122 n.º 1 p) and is renewed only with an employment or service contract (DR 84/2007 art. 63 n.º 15), so this does not hold without one.`,
        )
      : '') +
    (hasDisplaced
      ? L(
          `临时保护证件上的日期早于 ${v.temporaryProtectionUntil.value} 的，按部长会议决议延长到那天计。它和别的居留许可不能同时持有，前一张算到后一张开始的前一天。欧盟已决定把临时保护再延到 ${v.temporaryProtectionEuUntil.value}，葡萄牙公布延长证件效力的决议以前，这里不往后算。`,
          ` A temporary protection title with a date before ${v.temporaryProtectionUntil.value} is taken as valid until then, as the Council of Ministers extended it. It is not held together with another residence permit: the earlier of the two ends the day before the later one begins. The EU has decided to extend temporary protection to ${v.temporaryProtectionEuUntil.value}; until Portugal extends the titles too, that time is left out.`,
        )
      : '');
  const notForEu = (id: PtPathwayId, title: string, extra = '') => ({
    id,
    title,
    status: 'NOT_APPLICABLE' as const,
    summary: L(
      `外国人法不适用于欧盟、欧洲经济区国家以及与欧盟有人员自由流动协定的国家（如瑞士）的国民（art. 4 n.º 2 a）${extra}；这些国民按自由流动制度登记居留。`,
      `The foreigners law does not apply to nationals of the EU, the EEA or a country with a free movement agreement with the EU such as Switzerland (art. 4 n.º 2 a)${extra}; they register their residence under the free movement rules.`,
    ),
    checks: [],
    notChecked: [],
    assumptions: [],
  });
  const pathways: PtPathway[] = [];

  // ---------- Naturalisation (Lei 37/81 art. 6 n.º 1 b, art. 15) ----------
  {
    // The earlier text also counts the wait from the application for the
    // first temporary residence permit, once granted (old art. 15 n.º 4).
    const appliedOn = req.residenceApplied;
    const granted =
      appliedOn &&
      req.permits
        .filter((p) => TEMPORARY.includes(p.kind) && p.from >= appliedOn)
        .map((p) => p.from)
        .sort()[0];
    const applied = daysOf(
      appliedOn && granted
        ? [{ from: toDay(appliedOn), to: toDay(granted) - 1 }]
        : [],
    );
    const visa = holding(['visa']);
    // Visas were accepted for a time after they ended too (SRC-853), which only
    // nationality might count (PD-140). No cut where a card follows: its own
    // time after it ends runs longer.
    const visaGrace = daysOf(
      permits.flatMap(({ kind, to }) =>
        kind === 'visa' && to && to >= expiredFrom
          ? [{ from: toDay(to) + 1, to: toDay(v.visaAcceptedUntil.value) }]
          : [],
      ),
    );
    const count = (held: DaySet) => ({
      held,
      // Each period of residence starts counting the day after (art. 279 b).
      counted: new DaySet(
        held.stretches.map(({ from, to }) => ({ from: from + 1, to })),
      ),
      // Days abroad while resident.
      away: away.and(held),
    });
    type Count = ReturnType<typeof count>;
    interface Assessment {
      verdict: Verdict;
      /** Start of the period the verdict rests on. */
      from: number;
    }
    /**
     * Legal residence on `d` and `years` of it within the `interval` years
     * before (art. 15 n.º 3). One unbroken stretch is counted by the
     * calendar; periods with gaps are added up in days, and a total between
     * the fewest and most days `years` years can have is uncertain (PD-141).
     */
    const assess = (
      years: number,
      interval: number,
      extra = new DaySet([]),
    ) => {
      const sure = count(titled.or(awaiting, extra));
      // Residence visas are listed in art. 15 n.º 1, but the count now
      // starts with the residence title (PD-140), and temporary protection is
      // in none of the laws it names (PD-755); the time after a visa or a card
      // ended is uncertain too (PD-140, PD-145).
      const withVisa = count(sure.held.or(visa, displaced));
      const maybe = count(withVisa.held.or(lapsed, visaGrace));
      const onVisa = visa.except(sure.held);
      const onDisplaced = displaced.except(sure.held);
      const visaEnded = visaGrace.except(withVisa.held.or(lapsed));
      const [fewest, most] = monthSpan(years * 12);
      /** The days of residence in the interval before `d`. */
      const daysBefore = (c: Count, d: number) =>
        c.counted.count(sameDayBefore(d, interval), d - 1);
      const judge = (c: Count, d: number): Assessment => {
        const unbroken = yearsBefore(d, years);
        const stretch = c.held.at(d);
        if (!stretch) return { verdict: 'no', from: unbroken };
        if (stretch.from <= unbroken) return { verdict: 'yes', from: unbroken };
        // Without earlier periods in the interval, the calendar decides.
        const from = sameDayBefore(d, interval);
        if (!c.counted.count(from, stretch.from - 1))
          return { verdict: 'no', from: unbroken };
        const n = daysBefore(c, d);
        return {
          verdict: n >= most ? 'yes' : n >= fewest ? 'maybe' : 'no',
          from,
        };
      };
      /** The first day from the simulation date with one of `verdicts`. */
      const firstWith = (c: Count, ...verdicts: Verdict[]) => {
        let d = simDay;
        while (d <= finalDay) {
          if (verdicts.includes(judge(c, d).verdict)) return d;
          // A day adds one at most, so what is short takes as many days.
          d += Math.max(1, fewest - daysBefore(c, d));
        }
        return undefined;
      };
      return {
        sure,
        maybe,
        firstWith,
        at: (d: number): Assessment => {
          const a = judge(sure, d);
          if (a.verdict !== 'no') return a;
          const b = judge(maybe, d);
          return {
            verdict: b.verdict === 'no' ? 'no' : 'maybe',
            from: b.from,
          };
        },
        /** What a verdict on `d` takes when it needs such time. */
        reading: (d: number): LapseReading => {
          const { verdict, from } = judge(maybe, d);
          const needed =
            verdict !== 'no' && judge(withVisa, d).verdict === 'no';
          return {
            grounds: needed
              ? [
                  ...groundsIn(from, d, lapsed.except(awaiting)),
                  ...(visaEnded.count(from, d) > 0 ? ['visa' as const] : []),
                ]
              : [],
            displaced: onDisplaced.count(from, d) > 0,
            also: [
              ...(onDisplaced.count(from, d) > 0
                ? [displacedToo('PD-755')]
                : []),
              ...(onVisa.count(from, d) > 0
                ? [
                    L(
                      '计入居留签证期间，PD-140',
                      'counting time on a residence visa, PD-140',
                    ),
                  ]
                : []),
              ...(verdict === 'maybe'
                ? [
                    L(
                      '按较宽的年天换算，PD-141',
                      'converting years to days generously, PD-141',
                    ),
                  ]
                : []),
            ],
            counts: L(
              '入籍要求的合法居留',
              'the legal residence nationality requires',
            ),
          };
        },
      };
    };
    /**
     * Trips abroad on days of counted residence from `from` up to and
     * including the filing day `d`: being here counts for legal residence
     * (art. 15 n.º 1, PD-144).
     */
    const tripsUpTo = (c: Count, from: number, d: number) => ({
      count: tripDays.filter(
        (t) => c.away.count(Math.max(t.from, from), Math.min(t.to, d)) > 0,
      ).length,
      absent: c.away.count(from, d),
    });

    const inForce = v.lawInForce.value;
    const oldFrom = v.oldTextFrom.value;
    const law: 'before' | 'old' | 'unclear' | 'new' = !pending
      ? 'new'
      : pending < oldFrom
        ? 'before'
        : pending < inForce
          ? 'old'
          : pending === inForce
            ? 'unclear'
            : 'new';
    /**
     * The record on the day a pending application was made. The requirements
     * must hold then (art. 6 n.º 1, "no momento do pedido"), so time spent
     * waiting for the decision does not count.
     */
    const onFiling = (
      { sure, maybe, at, reading }: ReturnType<typeof assess>,
      d: number,
    ) => {
      const { verdict, from } = at(d);
      const span = tripsUpTo(verdict === 'maybe' ? maybe : sure, from, d);
      const absence = verdict !== 'no' && span.count ? span : undefined;
      return {
        verdict,
        /** Legally resident that day, for all the permits can tell. */
        resident: eu || !!maybe.held.at(d),
        absence,
        // Trips make a verdict met on the calendar uncertain (PD-144).
        trips: verdict === 'yes' && !!absence,
        ...reading(d),
      };
    };
    // Why an application fell short, whatever the years counted before.
    const unlawful = {
      zh: '递交当天没有有效的居留许可，不符合递交时须合法居留的要求',
      en: 'you held no valid residence permit on that day, though legal residence is required when applying',
    };
    /** The residence an application was made with, unless it fell short. */
    const whenFiled = (
      filed: ReturnType<typeof onFiling>,
      n: number,
      certain: boolean,
    ) =>
      filed.verdict === 'maybe'
        ? filed.grounds.length
          ? lapseNote(
              L(
                `递交时可能已经有 ${n} 年合法居留`,
                `you may have had ${n} years of legal residence when you applied`,
              ),
              filed,
              L(
                `不算的话，递交时不满 ${n} 年。`,
                'If it does not count, you fell short when you applied.',
              ),
            )
          : filed.displaced
            ? L(
                `递交时的 ${n} 年合法居留待确认（${filed.also.join('；')}）。`,
                `whether you had ${n} years of legal residence when you applied is uncertain (${filed.also.join('; ')}).`,
              )
            : L(
                `递交时的 ${n} 年合法居留待确认（居留签证或年天换算，PD-140、PD-141）。`,
                `whether you had ${n} years of legal residence when you applied is uncertain (time on a residence visa, or converting years to days, PD-140, PD-141).`,
              )
        : certain
          ? L(
              `递交时已有 ${n} 年合法居留。`,
              `you had ${n} years of legal residence when you applied.`,
            )
          : L(
              `仅按居留记录计算，递交时已满 ${n} 年合法居留。`,
              `counting your residence record alone, you had ${n} years of legal residence when you applied.`,
            );
    const absenceNote = (span?: ReturnType<typeof tripsUpTo>) =>
      span
        ? L(
            `计入的期间里有 ${span.count} 次出境、合计 ${span.absent} 天；国籍法没有规定离境怎么算，以登记机关认定为准（PD-144）。`,
            ` In the counted period you have ${plural(span.count, 'trip')} abroad, ${plural(span.absent, 'day')} in all; the nationality law does not say how absences count, so the registry’s finding decides (PD-144).`,
          )
        : '';
    // Permits under the asylum law, which art. 15 n.º 1 names too.
    const asylumNotes = [
      ...(awaited
        ? [
            L(
              '等候国际保护决定期间的许可（autorização de residência provisória）由庇护法规定（Lei 27/2008 art. 27 n.º 1），法条把庇护法的许可也列为合法居留（art. 15 n.º 1），所以计入。申请受理以前只有准许停留的声明，许可到期后到下一张生效以前也可能有空档，这两段时间算不算没有写明，没有计入（PD-743）。',
              'The permit held while a claim for international protection is decided (autorização de residência provisória) is one the asylum law provides for (Lei 27/2008 art. 27 n.º 1), and the text lists permits under the asylum law as legal residence too (art. 15 n.º 1), so it counts. Before a claim is accepted there is only a declaration that you may stay, and there can be a gap between that permit and the next; the text does not say whether that time counts, so it is left out (PD-743).',
            ),
          ]
        : []),
      ...(protectedDays.stretches.length
        ? [
            L(
              '获得国际保护后的居留许可由庇护法规定（Lei 27/2008 art. 67），按 art. 15 n.º 1 同样是合法居留，所以计入。',
              'The permit for international protection is one the asylum law provides for (Lei 27/2008 art. 67), so it is legal residence too under art. 15 n.º 1 and counts.',
            ),
          ]
        : []),
    ];
    const asylumSources = [
      ...(awaited ? provisionalPermit : []),
      ...(protectedDays.stretches.length ? protectionPermit : []),
      ...displacedSources,
    ];
    const asylumPending = [
      ...(awaited ? ['PD-743'] : []),
      ...(hasDisplaced ? ['PD-755'] : []),
    ];
    const years = v.nationalityYears.value[req.route];
    const interval = v.nationalityIntervalYears.value[req.route];
    const current = assess(years, interval);
    const earliestDay = current.firstWith(current.sure, 'yes');
    const possibleDay = firstOf(
      current.firstWith(current.sure, 'yes', 'maybe'),
      current.firstWith(current.maybe, 'yes', 'maybe'),
    );
    const earliest = dateOf(earliestDay);
    const possible = dateOf(possibleDay);
    const span =
      earliestDay &&
      tripsUpTo(current.sure, current.at(earliestDay).from, earliestDay);
    const trips = !!span && span.count > 0;
    // A status resting on an uncertain reading (PD-140, PD-141, PD-145)
    // also names the trips in that reading's period (PD-144).
    const maybeSpan =
      !trips &&
      possibleDay &&
      possible !== earliest &&
      (!earliest || possible === sim)
        ? tripsUpTo(current.maybe, current.at(possibleDay).from, possibleDay)
        : undefined;
    const absence = trips ? span : maybeSpan?.count ? maybeSpan : undefined;
    const unsure = trips || eu;
    const nowAt = current.at(simDay);
    // Trips make a verdict met on the calendar uncertain (PD-144).
    const now =
      nowAt.verdict === 'yes' &&
      tripsUpTo(current.sure, nowAt.from, simDay).count > 0
        ? 'maybe'
        : nowAt.verdict;
    const newStatus: PilotStatus = unsure
      ? 'UNKNOWN'
      : statusOf(earliest, possible);
    const euNote = eu
      ? L(
          `欧盟、欧洲经济区与瑞士公民按自由流动制度登记居留，不持外国人法的居留许可，表单也无法录入这类登记；它怎么计入 ${years} 年，本计算没有建模（art. 15 n.º 2，PD-140）。`,
          `EU, EEA and Swiss citizens register their residence under the free movement rules rather than holding permits under the foreigners law, and the form cannot record that registration; how it counts towards the ${years} years is not modelled (art. 15 n.º 2, PD-140). `,
        )
      : '';
    const open =
      possibleDay && possible !== earliest
        ? current.reading(possibleDay)
        : undefined;
    const grounds = open?.grounds ?? [];
    const sureDate =
      earliest === sim && !unsure
        ? L(
            `${today}已有 ${years} 年合法居留（${interval} 年内累计）。`,
            `You have ${years} years of legal residence (within ${interval} years) ${today}.`,
          )
        : earliest
          ? unsure
            ? L(
                `仅按居留许可计算的候选递交日是 ${earliest}。`,
                `Counting residence permits alone, the candidate application date is ${earliest}.`,
              )
            : L(
                `合法居留满 ${years} 年的最早递交日是 ${earliest}。`,
                `The earliest application date with ${years} years of legal residence is ${earliest}.`,
              )
          : (eu || current.maybe.held.at(simDay)
              ? ''
              : L(
                  `${today}没有有效的居留许可，而递交当天须合法居留。`,
                  `You hold no valid residence permit ${today}, and legal residence is required when applying. `,
                )) +
            L(
              `按现有记录，${HORIZON_YEARS} 年内达不到 ${years} 年的合法居留。`,
              `With your record you will not reach ${years} years of legal residence within ${HORIZON_YEARS} years.`,
            );
    const newSummary =
      euNote +
      (open && grounds.length
        ? lapseSummary(
            L(
              `有 ${years} 年合法居留`,
              `have ${years} years of legal residence`,
            ),
            open,
            sureDate,
            earliest,
            possible,
          )
        : open?.displaced
          ? openSummary(
              L(
                `有 ${years} 年合法居留`,
                `have ${years} years of legal residence`,
              ),
              L(
                `，要看持临时保护证件的时间算不算${besides(open.also.slice(1))}。国籍法说的合法居留，指持外国人法或庇护法规定的证件（art. 15 n.º 1）；临时保护由另一部法律规定（Lei 67/2003），给予临时保护就给予居留许可（Portaria 105-A/2022），都没有写这段时间算不算（PD-755）。${certificate}`,
                `, depending on whether time on a temporary protection title counts${besides(open.also.slice(1))}. Legal residence for nationality means a title under the foreigners law or the asylum law (art. 15 n.º 1). Temporary protection has a law of its own (Lei 67/2003), and granting it means granting a residence permit (Portaria 105-A/2022); neither says whether that time counts (PD-755). ${certificate}`,
              ),
              L('不算的话', 'If it does not count'),
              sureDate,
              earliest,
              possible,
            )
          : sureDate +
            maybeNote(
              earliest,
              possible,
              '若把居留签证期间计入，或分段累计时按较宽的年天换算',
              'Counting time on a residence visa, or converting years to days generously when periods are added up',
              ['PD-140', 'PD-141'],
            )) +
      (hasDisplaced && !open?.displaced
        ? L(
            '持临时保护证件的时间没有计入：国籍法没有写它算不算（PD-755）。',
            ' Time on a temporary protection title is not counted: the nationality law does not say whether it counts (PD-755).',
          )
        : '') +
      absenceNote(absence);
    const newSources = [
      ...v.nationalityYears.sources,
      ...v.nationalityIntervalYears.sources,
      { srcId: 'SRC-120', locator: 'art. 15 n.º 1–2 (p5, p14)' },
      { srcId: 'SRC-122', locator: 'fundamentação D.5' },
      ...asylumSources,
      ...(open?.displaced && !grounds.length
        ? [temporaryProtectionPermit, ...portugalTimeCertificateSources]
        : []),
    ];
    const newCheck = {
      text: L(
        `递交当天合法居留，且前 ${interval} 年内累计合法居留满 ${years} 年（自居留证件起算，中断的期间可以相加）`,
        `Legal residence on the application day, and ${years} years of legal residence within the ${interval} years before (counted from the residence title; periods with gaps add up)`,
      ),
      // EU registration is not modelled (PD-140).
      met:
        now === 'yes' && !eu ? true : now === 'no' && !eu ? false : undefined,
      sources: [...newSources, ...lapseSources(grounds)],
    };
    const common = {
      id: 'PT-NATURALISATION' as const,
      title: L('入籍（naturalização）', 'Naturalisation (naturalização)'),
      notChecked: [
        L(
          '成年；葡萄牙语言与文化、历史和国家象征的测试或证书，公民权利义务知识，庄严声明（art. 6 n.º 1 a、c–e）',
          'Being an adult; the test or certificate on Portuguese language, culture, history and national symbols, knowledge of rights and duties, and the solemn declaration (art. 6 n.º 1 a, c–e)',
        ),
        L(
          '刑事记录、安全威胁、国际制裁与生计能力（art. 6 n.º 1 f–i）',
          'Criminal record, security threats, international sanctions and means of subsistence (art. 6 n.º 1 f–i)',
        ),
        L(
          '婚姻、在葡出生的子女、后裔等其他途径（art. 3、art. 6 n.º 2、8），"葡语国家"的范围，以及欧盟公民按欧盟居留制度登记的期间怎么证明（art. 15 n.º 2）',
          'Other routes such as marriage, children born in Portugal and descendants (art. 3, art. 6 n.º 2, 8), which countries count as Portuguese-speaking, and how EU citizens prove residence registered under the EU rules (art. 15 n.º 2)',
        ),
      ],
    };
    const counting = [
      L(
        '法条：合法居留指持外国人法规定的证件、签证或许可在葡萄牙的人（art. 15 n.º 1），"自申请居留许可之日起算"的旧 art. 15 n.º 4 已废止。判决理由：宪法法院认为取得居留证件即开始计算（D.5）。本计算的假设：按录入的许可生效日起算；居留签证期间、签证或居留卡到期后官方仍承认的时间不作为满足条件的依据，计入后的日期另列（PD-140、PD-145）。递交当天须合法居留。',
        'The law: legal residence means being in Portugal on a title, visa or permit under the foreigners law (art. 15 n.º 1), and old art. 15 n.º 4, counting from the residence application, was repealed. The Constitutional Court’s reasoning: the count starts when the residence title is obtained (D.5). The calculator’s assumption: the count starts on the permit dates you entered; time on a residence visa, and time still recognised after a visa or card ends, are not relied on, and the date counting them is shown separately (PD-140, PD-145). You must be legally resident on the application day.',
      ),
      L(
        `连续居留按日历计：起算日当天不计，满 ${years} 年对应日的次日起可以递交（Código Civil art. 279，PD-142）。有空档时把 ${interval} 年内各段（每段起算日不计）的天数相加，按以递交日为终点的 ${interval} 年计（PD-141）。`,
        `Unbroken residence is counted by the calendar: the start day does not count, and you can apply from the day after the same date ${years} years on (Código Civil art. 279, PD-142). With gaps, the days of each period (without its start day) within ${interval} years are added up, taking the ${interval} years as those ending on the application date (PD-141).`,
      ),
    ];
    const newAssumptions = [
      ...counting,
      ...asylumNotes,
      residenceProjection +
        (stillAwaiting
          ? L(
              '等候国际保护决定期间的许可只续到最终决定为止（Lei 27/2008 art. 27 n.º 1），这样推算假设获得保护，之后接着持有居留许可。',
              ' The permit held while a claim for international protection is decided is renewed only until the final decision (Lei 27/2008 art. 27 n.º 1); this assumes that protection is granted and residence permits follow.',
            )
          : ''),
    ];
    const newPending = [
      'PD-140',
      'PD-141',
      'PD-142',
      ...asylumPending,
      ...(absence ? ['PD-144'] : []),
      ...(possible &&
      (!earliest || possible < earliest) &&
      (grounds.length || !open?.displaced)
        ? ['PD-145']
        : []),
      ...(grounds.includes('renewal') ? ['PD-433'] : []),
    ];

    const { adultOn } = req;
    /**
     * The result on the day a minor comes of age, the first to apply on. By
     * then a permit can have ended, and residence and trips can have entered
     * or left the interval. `certain` is whether the years before are.
     */
    const onceAdult = (certain: boolean) => {
      if (!adultOn) return undefined;
      const [then] = evaluatePortugal(
        {
          ...req,
          simulationDate: adultOn,
          pendingApplication: pending && adultOn,
          permits,
        },
        renewing,
        asked,
      ).pathways;
      return (
        certain
          ? then.status === 'MET'
          : then.status === 'UNKNOWN' && then.sureDate === adultOn
      )
        ? undefined
        : then;
    };

    if (law === 'new' && pending && pending <= sim) {
      const filed = onFiling(current, toDay(pending));
      const met =
        eu || filed.trips || filed.verdict === 'maybe'
          ? undefined
          : filed.verdict === 'yes';
      pathways.push({
        ...common,
        status: met ? 'MET' : met === false ? 'NOT_MET' : 'UNKNOWN',
        possibleDate: met === false ? possible : undefined,
        summary:
          euNote +
          L(
            `申请在 ${pending} 递交（${inForce} 起递交的适用现行法）：`,
            `The application was made on ${pending} (the current law applies from ${inForce}): `,
          ) +
          (filed.verdict === 'no'
            ? L(
                `${eu ? '仅按居留许可计算，' : ''}${filed.resident ? `递交时不满 ${years} 年合法居留` : unlawful.zh}，递交后等待审理的时间不计。`,
                `${eu ? 'counting residence permits alone, ' : ''}${filed.resident ? `you did not have ${years} years of legal residence when you applied` : unlawful.en}, and the time since then does not count.`,
              )
            : whenFiled(filed, years, met === true)) +
          absenceNote(filed.absence) +
          // Short: when a new application could be made.
          (met === false
            ? L('重新递交的申请：', ' For a new application: ') + newSummary
            : ''),
        checks: [
          {
            text: L(
              `递交日（${pending}）当天合法居留，且前 ${interval} 年内累计合法居留满 ${years} 年（自居留证件起算，中断的期间可以相加）`,
              `Legal residence on the application date (${pending}), and ${years} years of legal residence within the ${interval} years before (counted from the residence title; periods with gaps add up)`,
            ),
            met,
            sources: [
              ...newSources,
              ...lapseSources(filed.grounds),
              // A stateless applicant proves the years with the application.
              ...(req.route === 'stateless'
                ? [
                    { srcId: 'SRC-470', locator: 'RNP art. 27(2)(b), p42' },
                    {
                      srcId: 'SRC-820',
                      locator: 'RNP arts. 20-A(3)(f), 27(2)(b), pp8, 12',
                    },
                  ]
                : [{ srcId: 'SRC-120', locator: 'art. 6 n.º 1 (p2, p9)' }]),
            ],
          },
          ...(met === false ? [newCheck] : []),
        ],
        assumptions:
          met === false ? newAssumptions : [...counting, ...asylumNotes],
        pendingDetails:
          met === false
            ? newPending
            : [
                'PD-140',
                'PD-141',
                'PD-142',
                ...asylumPending,
                ...(filed.absence ? ['PD-144'] : []),
                ...(filed.verdict === 'maybe' ? ['PD-145'] : []),
                ...(filed.grounds.includes('renewal') ? ['PD-433'] : []),
              ],
      });
    } else if (law === 'new') {
      pathways.push({
        ...common,
        onceAdult:
          !eu && adultOn && earliest && earliest < adultOn
            ? onceAdult(newStatus !== 'UNKNOWN')
            : undefined,
        status: newStatus,
        earliestDate: newStatus === 'UNKNOWN' ? undefined : earliest,
        possibleDate: possible,
        sureDate:
          newStatus === 'UNKNOWN' && !eu && !pending ? earliest : undefined,
        summary:
          (pending
            ? L(
                `${inForce} 起递交的申请适用现行法。`,
                `Applications made from ${inForce} fall under the current law. `,
              )
            : '') + newSummary,
        checks: [newCheck],
        assumptions: newAssumptions,
        pendingDetails: newPending,
      });
    } else if (law === 'before') {
      pathways.push({
        ...common,
        status: 'UNKNOWN',
        summary: L(
          `申请在 ${pending} 递交，早于 LO 1/2024 施行（${oldFrom}），适用更早的文本，本计算没有建模（PD-143）。`,
          `The application was made on ${pending}, before LO 1/2024 came into force (${oldFrom}), so an even earlier text applies; the calculator does not model it (PD-143).`,
        ),
        checks: [],
        assumptions: [],
        pendingDetails: ['PD-143'],
      });
    } else {
      const oldYears = v.oldNationalityYears.value;
      const oldInterval = v.oldIntervalYears.value;
      const at = pending as IsoDate;
      const old = onFiling(assess(oldYears, oldInterval, applied), toDay(at));
      // Short on permit time alone: the residence application may make it up,
      // but not for a filing day without a permit after the first was granted.
      const granted = req.permits.some(
        (p) => TEMPORARY.includes(p.kind) && p.from <= at,
      );
      // Permits under the asylum law have no such application.
      const underAsylumLaw = req.permits.some(
        (p) => p.from <= at && p.kind.includes('protection'),
      );
      const ask =
        old.verdict === 'no' &&
        !appliedOn &&
        (granted ? old.resident : !underAsylumLaw);
      // Short anyway: a new application falls under the current law, which
      // decides the status when the earlier text clearly applied.
      const showNew = old.verdict === 'no' && !ask;
      const fallback = law === 'old' && showNew;
      const met = law === 'old' && old.verdict === 'yes' && !old.trips;
      pathways.push({
        ...common,
        // Only while this text still applies: see naturalisation() for later.
        onceAdult:
          met && adultOn && adultOn > sim && adultOn < inForce
            ? onceAdult(true)
            : undefined,
        status: fallback ? newStatus : met ? 'MET' : 'UNKNOWN',
        earliestDate:
          fallback && newStatus !== 'UNKNOWN' ? earliest : undefined,
        possibleDate: showNew ? possible : undefined,
        summary:
          (law === 'unclear'
            ? L(
                `申请恰在 ${inForce}（新法施行当天）递交，适用旧法还是现行法没有明文（PD-143）。按旧法，`,
                `The application was made on ${inForce}, the day the new law came into force; whether the earlier or the current text applies is not stated (PD-143). Under the earlier text, `,
              )
            : L(
                `申请在 ${at} 递交、${inForce} 仍在审理，适用旧法：`,
                `The application was made on ${at} and was pending on ${inForce}, so the earlier text applies: `,
              )) +
          (old.verdict !== 'no'
            ? whenFiled(old, oldYears, law === 'old' && !old.trips)
            : ask
              ? L(
                  `仅按许可生效日计算，递交时不满 ${oldYears} 年；旧法从申请首张临时居留许可之日起算，请填写这个日期再算。`,
                  `counting from the permit start alone, you had less than ${oldYears} years when you applied; the earlier text counts from the application for your first temporary residence permit, so enter that date and try again.`,
                )
              : L(
                  `${old.resident ? `递交时不满 ${oldYears} 年合法居留` : unlawful.zh}。重新递交的申请适用现行法：`,
                  `${old.resident ? `you did not have ${oldYears} years of legal residence when you applied` : unlawful.en}. A new application falls under the current law: `,
                ) + newSummary) +
          absenceNote(old.absence),
        checks: [
          {
            text: L(
              `递交日（${at}）当天合法居留，且前 ${oldInterval} 年内累计合法居留满 ${oldYears} 年（旧法；获批的临时居留可自申请之日起算）`,
              `Legal residence on the application date (${at}), and ${oldYears} years of it within the ${oldInterval} years before (earlier text; an approved temporary residence permit counts from its application)`,
            ),
            met:
              old.verdict === 'yes' && !old.trips
                ? true
                : old.verdict !== 'no' || ask
                  ? undefined
                  : false,
            sources: [
              ...v.oldNationalityYears.sources,
              ...v.oldIntervalYears.sources,
              { srcId: 'SRC-121', locator: 'art. 15 n.º 1 (p12)' },
              ...asylumSources,
              ...v.lawInForce.sources,
              ...lapseSources(old.grounds),
            ],
          },
          ...(fallback ? [newCheck] : []),
        ],
        assumptions: [
          L(
            `旧法从申请首张临时居留许可之日起算（以获批为前提）；填了申请日期的，从该日到许可生效前一天计入。起算日当天不计（Código Civil art. 279，PD-142）；有空档时把 ${oldInterval} 年内各段的天数相加（PD-141）。`,
            `The earlier text counts from the application for the first temporary residence permit, once granted; if you entered that date, the time from it to the day before the permit started counts. The start day does not count (Código Civil art. 279, PD-142); with gaps, the days of each period within ${oldInterval} years are added up (PD-141).`,
          ),
          ...(showNew ? newAssumptions : asylumNotes),
        ],
        pendingDetails: [
          ...(showNew
            ? newPending
            : ['PD-140', 'PD-141', 'PD-142', ...asylumPending]),
          ...(law === 'unclear' ? ['PD-143'] : []),
          ...(old.absence ? ['PD-144'] : []),
          ...(old.verdict === 'maybe' ? ['PD-145'] : []),
          ...(old.grounds.includes('renewal') ? ['PD-433'] : []),
        ],
      });
    }
  }

  // ---------- Permanent residence (Lei 23/2007 art. 80) ----------
  {
    const years = v.permanentYears.value;
    const title = L(
      '永久居留（autorização de residência permanente）',
      'Permanent residence (autorização de residência permanente)',
    );
    // Neither has a time limit: the latest started by the simulation date.
    const permanent = req.permits
      .filter(
        (p) =>
          (p.kind === 'permanent' || p.kind === 'ari-permanent') &&
          p.from <= sim,
      )
      .sort((a, b) => (a.from < b.from ? -1 : 1))
      .at(-1);
    if (eu) {
      pathways.push(notForEu('PT-PERMANENT', title));
    } else if (permanent?.kind === 'ari-permanent') {
      // Permanent residence for investment is not cancelled for absences
      // (art. 85 n.º 2 b, 3 and 4 do not apply).
      pathways.push({
        id: 'PT-PERMANENT',
        title,
        status: 'NOT_APPLICABLE',
        summary: L(
          `记录中已有 ${permanent.from} 起的投资类永久居留（由黄金签证转来），许可本身没有期限；因出境注销的 art. 85 n.º 2 b 与 n.º 3–4 不适用于这一许可。`,
          `Your record has permanent residence for investment from ${permanent.from} (from a golden visa); the permit has no time limit, and art. 85 n.º 2 b and n.º 3–4, on cancelling it for time abroad, do not apply to it.`,
        ),
        checks: [
          {
            text: L(
              '投资类永久居留不因出境被注销',
              'Permanent residence for investment is not cancelled for time abroad',
            ),
            met: true,
            sources: [
              {
                srcId: 'SRC-125',
                locator: 'Decreto Regulamentar 84/2007 art. 65.º-K',
              },
              {
                srcId: 'SRC-123',
                locator: 'Lei 56/2023 art. 42 n.º 4 (p38–p39)',
                url: 'https://files.diariodarepublica.pt/1s/2023/10/19400/0000200050.pdf',
              },
              {
                srcId: 'SRC-126',
                locator:
                  'Autorização de Residência para Atividade de Investimento Permanente',
              },
            ],
          },
        ],
        notChecked: [],
        assumptions: [],
      });
    } else if (permanent) {
      // Art. 85 n.º 2 b: 24 months in a row, or 30 within any 3 years.
      const windowYears = v.permanentAbsenceWindowYears.value;
      const [fewest, most] = monthSpan(v.permanentAbsenceTotalMonths.value);
      const from = toDay(permanent.from);
      // Checked with trips up to the simulation date; planned trips that
      // would reach a limit later are a forecast.
      let worst = 0;
      let reached: number | undefined;
      // Only a day abroad adds to the total of the years up to it.
      for (const trip of away.stretches)
        for (let d = Math.max(trip.from, from); d <= trip.to; d++) {
          const total = away.count(
            Math.max(sameDayBefore(d, windowYears) + 1, from),
            d,
          );
          if (d <= simDay) worst = Math.max(worst, total);
          if (total >= most) reached ??= d;
        }
      const breach = sooner(
        awayFor(permanent.from, v.permanentAbsenceMonths.value),
        dateOf(reached),
      );
      pathways.push({
        id: 'PT-PERMANENT',
        title,
        status: 'NOT_APPLICABLE',
        summary:
          L(
            `记录中已有 ${permanent.from} 起的永久居留，许可本身没有期限，卡面到期只需换发（art. 76 n.º 1–2）。`,
            `Your record has permanent residence from ${permanent.from}; the permit itself has no time limit, and an expired card only needs renewing (art. 76 n.º 1–2).`,
          ) +
          (breach && breach > sim
            ? L(
                `按已录入的计划出境，${breach} 起出境达到上限，许可可能被注销（art. 85 n.º 2 b，不自动失效）。`,
                ` With the trips you plan, your time abroad reaches the limit on ${breach}, and the permit may then be cancelled (art. 85 n.º 2 b; it does not lapse by itself).`,
              )
            : ''),
        checks: [
          {
            text: L(
              `没有连续 ${v.permanentAbsenceMonths.value} 个月、或任意 ${windowYears} 年内累计 ${v.permanentAbsenceTotalMonths.value} 个月的出境（最多的 ${windowYears} 年里出境 ${worst} 天；超过时许可可被注销，art. 85 n.º 2 b）`,
              `No absence of ${v.permanentAbsenceMonths.value} months in a row, or ${v.permanentAbsenceTotalMonths.value} months within any ${windowYears} years (${plural(worst, 'day')} abroad in the worst ${windowYears} years; beyond that the permit may be cancelled, art. 85 n.º 2 b)`,
            ),
            met:
              breach && breach <= sim
                ? false
                : worst >= fewest
                  ? undefined
                  : true,
            sources: [
              ...v.permanentAbsenceMonths.sources,
              { srcId: 'SRC-123', locator: 'art. 76 n.º 1–2 (p65)' },
            ],
          },
        ],
        notChecked: [
          L(
            '注销须"无正当理由"，在境外从事职业、经营、文化或社会活动的不注销（art. 85 n.º 2、4）',
            'Cancellation needs absence "without good reason", and does not apply to time abroad in professional, business, cultural or social activity (art. 85 n.º 2, 4)',
          ),
        ],
        assumptions: [
          L(
            '月数没有换算成天数的规定：超过最多天数算超过，介于最少与最多天数之间待确认；出入境当天按在葡萄牙计（PD-146）。',
            'Months have no day count in the law: beyond the most days they can have counts as over, and between the fewest and most it is uncertain; departure and return days count as days in Portugal (PD-146).',
          ),
        ],
        pendingDetails: ['PD-146'],
      });
    } else {
      const temporary = holding(TEMPORARY);
      // Holding temporary residence for the years and on the application day:
      // the first stretch that lasts until its years are complete, and a day
      // of it `toApply` on.
      const firstHeld = (held: DaySet, toApply = held) => {
        for (const { from, to } of held.stretches) {
          const complete = Math.max(simDay, yearsFrom(from, years));
          const d = toApply.nth(1, complete);
          if (d && d <= to) return d;
        }
        return undefined;
      };
      // Time under temporary protection perhaps counts, but one cannot apply
      // on it (PD-755).
      const maybeHeld = temporary.or(lapsed, protectedDays);
      const possibleDay = firstHeld(maybeHeld.or(displaced), maybeHeld);
      const earliest = dateOf(firstHeld(temporary));
      const possible = dateOf(possibleDay);
      const status = statusOf(earliest, possible);
      const openFrom =
        possibleDay && possible !== earliest
          ? yearsBefore(possibleDay, years)
          : undefined;
      const grounds =
        possibleDay && openFrom ? groundsIn(openFrom, possibleDay) : [];
      const onDisplaced =
        !!possibleDay &&
        !!openFrom &&
        displaced.count(openFrom, possibleDay) > 0;
      // Or the permit for international protection (PD-744).
      const onProtection =
        !!possibleDay &&
        !!openFrom &&
        protectedDays.except(temporary).count(openFrom, possibleDay) > 0;
      const heldFor = L(
        `持临时居留许可满 ${years} 年`,
        `have held temporary residence for ${years} years`,
      );
      const sureDate =
        earliest === sim
          ? L(
              `模拟日已持临时居留许可满 ${years} 年。`,
              `You have held temporary residence for ${years} years on the simulation date.`,
            )
          : earliest
            ? L(
                `持临时居留许可满 ${years} 年的最早递交日是 ${earliest}。`,
                `The earliest application date after ${years} years of temporary residence is ${earliest}.`,
              )
            : L(
                `按现有记录，${HORIZON_YEARS} 年内达不到持临时居留许可满 ${years} 年。`,
                `With your record you will not reach ${years} years of temporary residence within ${HORIZON_YEARS} years.`,
              );
      // Art. 85 n.º 2 a: within each temporary permit's validity, and that of
      // the permit for international protection in case it is one.
      const [fewest, most] = monthSpan(v.temporaryAbsenceTotalMonths.value);
      // How many years a row without an end is one permit for certain, the
      // first and a renewal, and how many any permit of its kind can last. A
      // relative's first permit lasts as long as the resident's.
      const terms = ({ kind }: PtPermit) => {
        if (kind === 'temporary')
          return {
            first: temporaryPermitYears.value,
            renewal: temporaryRenewalYears.value,
            longest: temporaryRenewalYears.value,
            sources: [...temporaryRenewalYears.sources, relativesPermit],
          };
        // One kind in the form for secondary school and higher education, and
        // for subsidiary protection and refugees.
        const [shorter, longer] =
          kind === 'study'
            ? [v.secondaryStudyPermitYears, v.higherStudyPermitYears]
            : kind === 'international-protection'
              ? [v.subsidiaryProtectionPermitYears, v.refugeePermitYears]
              : [v.goldenVisaRenewalYears, v.goldenVisaRenewalYears];
        return {
          first: shorter.value,
          renewal: shorter.value,
          longest: longer.value,
          sources: [...shorter.sources, ...longer.sources],
        };
      };
      /**
       * The last day a permit can be valid: for that long or, where it may have
       * ended in the range of DL 85-B/2025, to the day that extended it to.
       */
      const validTo = (start: number, years: number) => {
        const last = yearsThrough(start, years);
        return start <= extension.to && last >= extension.from
          ? Math.max(last, extension.through)
          : last;
      };
      /**
       * A card that ended in that range was valid to the same day or, when that
       * came sooner, to its next title.
       */
      const { acceptedUntil } = expiredPermitRenewal.value;
      const extendedTo = (p: PtPermit) => {
        if (!p.to || !extended(p.to)) return undefined;
        const next = ptNextTitle(permits, p);
        return next && next <= acceptedUntil
          ? addDays(next, -1)
          : acceptedUntil;
      };
      // Each permit entered with its end is one. A row without an end, or that
      // projections or a comparison take as renewed, stands for its renewals
      // too, which began on days not known: it is one permit for certain only
      // to `first`.
      interface Row {
        p: PtPermit;
        from: IsoDate;
        to: IsoDate;
        first: IsoDate;
        /** The last day a decree kept a card entered with its end valid. */
        through?: IsoDate;
      }
      const rows = permits.filter(ptIsRenewed).flatMap((p): Row[] => {
        const to = lastDay(p);
        const open = (from: IsoDate, renewal: boolean) => ({
          p,
          from,
          to,
          first: fromDay(
            validTo(toDay(from), terms(p)[renewal ? 'renewal' : 'first']),
          ),
        });
        if (p.recordedTo && p.recordedTo >= p.from && p.recordedTo < to)
          return [
            { p, from: p.from, to: p.recordedTo, first: p.recordedTo },
            open(addDays(p.recordedTo, 1), true),
          ];
        // It is a renewal itself where one of its kind runs up to it.
        return p.to && !p.assumed && to < end
          ? [{ p, from: p.from, to, first: to, through: extendedTo(p) }]
          : [
              open(
                p.from,
                permits.some(
                  (q) =>
                    q.kind === p.kind &&
                    q.from < p.from &&
                    lastDay(q) >= addDays(p.from, -1),
                ),
              ),
            ];
      });
      // Checked with trips up to the simulation date; planned trips that
      // would reach a limit later are a forecast.
      const cards = rows.map((row) => {
        const { p, from, to, first, through } = row;
        const start = toDay(from);
        const renewed = to > first;
        const alone = away.nth(most, start);
        const any = renewed
          ? inAnyPermit(
              away,
              { from: start, to: toDay(to) },
              (day) => validTo(day, terms(p).longest),
              simDay,
              most,
            )
          : undefined;
        const breach = sooner(
          awayFor(from, v.temporaryAbsenceMonths.value, to),
          dateOf(
            alone && alone <= toDay(earlier(first, to)) ? alone : any?.reached,
          ),
        );
        // It may have been renewed by now, and then on a day not known.
        const unsure = renewed && sim > first;
        const absent = unsure
          ? any!.most
          : away.count(start, toDay(earlier(to, sim)));
        const over = !!breach && breach <= sim;
        const near = !over && absent >= fewest;
        const card = {
          ...row,
          breach,
          unsure,
          absent,
          over,
          near,
          /** Set where it is only too long with the time a decree added. */
          decree: undefined as
            { through: IsoDate; onCard: number; single: boolean } | undefined,
        };
        if (over || near || !through) return card;
        // Within the limits by the date on the card. Whether the time it was
        // valid for after that counts too, the decree does not say.
        const until = earlier(through, sim);
        const days = away.count(start, toDay(until));
        const single = !!awayFor(from, v.temporaryAbsenceMonths.value, until);
        if (!single && days < fewest) return card;
        return {
          ...card,
          absent: days,
          over: single || days >= most,
          near: !single && days < most,
          decree: { through, onCard: absent, single },
        };
      });
      const flagged = cards.filter((x) => x.over || x.near);
      // Whether the general limit applies to these two is unclear.
      const unclear = ({ kind }: PtPermit) =>
        kind === 'golden-visa'
          ? L(
              '；这一上限对黄金签证是否适用不明，PD-146',
              '; whether this limit applies to the golden visa is unconfirmed, PD-146',
            )
          : kind === 'international-protection'
            ? L(
                '；这一上限对获得国际保护后的居留许可是否适用不明，PD-744',
                '; whether this limit applies to the permit for international protection is unconfirmed, PD-744',
              )
            : '';
      const over = flagged.filter((x) => x.over);
      const certain = over.find((x) => !unclear(x.p) && !x.unsure && !x.decree);
      const worst = certain ?? over[0] ?? flagged[0];
      const planned = cards
        .filter((x) => x.breach && x.breach > sim)
        .sort((a, b) => ((a.breach ?? '') < (b.breach ?? '') ? -1 : 1))[0];
      const ofProtection = [worst, planned].some(
        (x) => x?.p.kind === 'international-protection',
      );
      /** Reached once a renewal has come, on a day not known. */
      const later = !!planned?.breach && planned.breach > planned.first;
      const unknownDays = [
        ...(worst?.unsure ? [worst] : []),
        ...(later ? [planned] : []),
      ].flatMap(({ p, from }) => [
        ...terms(p).sources,
        ...(from <= expiredUntil ? [extension.source] : []),
      ]);
      const decree = worst?.decree;
      const aside = (p: PtPermit) =>
        L(
          `（不自动失效，不改变最早递交日${unclear(p)}）。`,
          ` (it does not lapse by itself, and the earliest application date is unchanged${unclear(p)}).`,
        );
      const pds = [
        ...new Set(grounds.map((ground) => accepted[ground].pending)),
      ];
      const alsoCounted = [
        ...(pds.length
          ? [
              L(
                `居留卡到期后的时间也要算，${pds.join('、')}`,
                `time after a card ended must count too, ${pds.join(', ')}`,
              ),
            ]
          : []),
        ...(onDisplaced ? [displacedToo('PD-755')] : []),
      ];
      const held = sentences(
        onProtection
          ? openSummary(
              heldFor,
              L(
                `，要看获得国际保护后的居留许可算不算${alsoCounted.length ? `（另外${alsoCounted.join('；')}）` : ''}。外国人法对国际保护受益人及其家属只作补充适用（art. 4 n.º 2 b、c），庇护法又让受益人享有在葡外国人的权利（Lei 27/2008 art. 65）；两部法律都没有写这种许可算不算临时居留许可（PD-744）。`,
                `, depending on whether the permit for international protection counts${alsoCounted.length ? ` (${alsoCounted.join('; ')})` : ''}. The foreigners law applies to beneficiaries of international protection and their families only to fill gaps (art. 4 n.º 2 b–c), while the asylum law gives beneficiaries the rights of foreigners resident in Portugal (Lei 27/2008 art. 65); neither says whether this permit is a temporary residence permit (PD-744).`,
              ),
              L('不算的话', 'If it does not count'),
              sureDate,
              earliest,
              possible,
            )
          : grounds.length
            ? lapseSummary(
                heldFor,
                {
                  grounds,
                  also: onDisplaced ? [displacedToo('PD-755')] : [],
                  counts: L(
                    '永久居留要求的持有年限',
                    'the years permanent residence requires',
                  ),
                },
                sureDate,
                earliest,
                possible,
              )
            : onDisplaced
              ? openSummary(
                  heldFor,
                  L(
                    '，要看换证以前持临时保护证件的时间算不算。外国人法不适用于临时保护受益人（art. 4 n.º 2 b）。随临时保护给予的居留许可，部令（Portaria 105-A/2022）称为 autorização de residência provisória，gov.pt 称为 autorização de residência temporária；永久居留要求的是后一种（art. 80 n.º 1 a）。换成临时居留许可以后，以前的时间算不算没有写（PD-755）。',
                    ', depending on whether time on a temporary protection title before the change counts. The foreigners law does not apply to beneficiaries of temporary protection (art. 4 n.º 2 b). The residence permit that comes with temporary protection is called an autorização de residência provisória in the ordinance (Portaria 105-A/2022) and an autorização de residência temporária on gov.pt; permanent residence requires the latter (art. 80 n.º 1 a). Nothing says whether that time counts once a temporary residence permit follows (PD-755).',
                  ),
                  L('不算的话', 'If it does not count'),
                  sureDate,
                  earliest,
                  possible,
                )
              : sureDate,
        hasDisplaced && !onDisplaced
          ? L(
              '持临时保护证件的时间没有计入，持这种证件也不能申请永久居留（art. 4 n.º 2 b）；换成临时居留许可以后，以前的时间算不算没有写（PD-755）。',
              'Time on a temporary protection title is not counted, and you cannot apply for permanent residence on one (art. 4 n.º 2 b). Once you change to a temporary residence permit, nothing says whether the time before counts (PD-755).',
            )
          : '',
        req.permits.some((p) => p.kind === 'eu-long-term' && p.from <= sim)
          ? L(
              '记录中已有欧盟长期居民身份（另一种没有期限的身份，见下一项）；国内永久居留仍按 art. 80 另算。',
              'Your record already has EU long-term resident status (another status without a time limit, see below); national permanent residence is still worked out under art. 80.',
            )
          : '',
        earliest !== sim && awaiting.except(temporary).stretches.length
          ? L(
              '等候国际保护决定期间的许可（autorização de residência provisória）不是临时居留许可（autorização de residência temporária），没有计入（art. 74 n.º 1、art. 80 n.º 1 a）。',
              'The permit held while a claim for international protection is decided (autorização de residência provisória) is not a temporary residence permit (autorização de residência temporária), so it is not counted (art. 74 n.º 1, art. 80 n.º 1 a).',
            )
          : '',
      );
      const absences = sentences(
        !worst
          ? ''
          : decree
            ? L(
                `${worst.from} 起的许可，按卡面日期（${worst.to} 到期）算，期内出境 ${decree.onCard} 天，没有达到上限；法令延长了它的效力（DL 85-B/2025），算到${decree.through === acceptedUntil ? '延长的止日' : '新卡开始前一天'}（${decree.through}）是 ${worst.absent} 天${decree.single ? `，其中一次满 ${v.temporaryAbsenceMonths.value} 个月` : ''}，许可可能被注销${aside(worst.p)}延长的时间算不算许可的有效期，法律没有写（PD-146）。`,
                `By the date on the card (${worst.to}), you were abroad ${plural(decree.onCard, 'day')} during the permit from ${worst.from}, within the limits. A decree kept it valid for longer (DL 85-B/2025): counted to ${decree.through === acceptedUntil ? 'the end of that time' : 'the day before your next card'} (${decree.through}), it is ${plural(worst.absent, 'day')}${decree.single ? `, ${v.temporaryAbsenceMonths.value} months of them in a row` : ''}, and the permit may then be cancelled${aside(worst.p)} The law does not say whether that time is part of the permit’s validity (PD-146).`,
              )
            : worst.unsure
              ? L(
                  `${worst.from} 起的许可到模拟日可能已经换过卡，哪天换的没有填。按不同的换卡日算，一张许可期内最多可能出境 ${worst.absent} 天，许可可能被注销${aside(worst.p)}填上续期卡的起止日，换卡的日子就确定了；没有换过的，填上这张的到期日。`,
                  `The permit from ${worst.from} may have been renewed by the simulation date, on a day you have not entered. Depending on that day, you may have been abroad up to ${worst.absent} days during one permit, which may then be cancelled${aside(worst.p)} Enter the start and end of each renewed card, and the days of renewal are known; if it was not renewed, enter the date it ends.`,
                )
              : L(
                  `${worst.from} 起的许可期内出境合计 ${worst.absent} 天，许可可能被注销`,
                  `During the permit from ${worst.from} you were abroad ${worst.absent} days in all, so the permit may be cancelled`,
                ) + aside(worst.p),
        !planned
          ? ''
          : later
            ? L(
                `按已录入的计划出境，到 ${planned.breach} 一张许可期内的出境可能达到上限，许可可能被注销${aside(planned.p)}${planned.from} 起的许可到时可能已经换过卡，要看是哪天换的。`,
                `With the trips you plan, time abroad during one permit may reach the limit by ${planned.breach}, and that permit may then be cancelled${aside(planned.p)} The permit from ${planned.from} may have been renewed by then, so it depends on the day.`,
              )
            : L(
                `按已录入的计划出境，${planned.from} 起的许可期内出境在 ${planned.breach} 达到上限，许可可能被注销`,
                `With the trips you plan, time abroad during the permit from ${planned.from} reaches the limit on ${planned.breach}, and the permit may then be cancelled`,
              ) + aside(planned.p),
      );
      pathways.push({
        id: 'PT-PERMANENT',
        title,
        status,
        earliestDate: status === 'UNKNOWN' ? undefined : earliest,
        possibleDate: possible,
        sureDate: status === 'UNKNOWN' ? earliest : undefined,
        summary: sentences(held, absences),
        checks: [
          {
            text: L(
              `递交前 ${years} 年一直持临时居留许可（含黄金签证、学习），递交当天仍持有`,
              `Temporary residence (golden visa and study included) throughout the ${years} years before applying and on the application day`,
            ),
            met: earliest === sim ? true : possible === sim ? undefined : false,
            note: held,
            sources: [
              ...new Set([
                ...v.permanentYears.sources,
                { srcId: 'SRC-123', locator: 'art. 74 n.º 1 (p65)' },
                {
                  srcId: 'SRC-126',
                  locator: 'Autorização de Residência Permanente (art. 80.º)',
                  url: 'https://aima.gov.pt/pt/viver/autorizacao-de-residencia-permanente-art-80-o',
                },
                ...v.residenceRightMonths.sources,
                ...lapseSources(grounds),
              ]),
              ...(onProtection || hasDisplaced ? protectionScope : []),
              ...(onProtection ? protectionPermit : []),
              ...displacedSources,
              ...(onDisplaced
                ? [
                    temporaryProtectionPermit,
                    {
                      srcId: 'SRC-877',
                      locator: 'Regime de proteção temporária',
                    },
                  ]
                : []),
            ],
          },
          {
            text: L(
              `每张临时居留许可的有效期内没有连续 ${v.temporaryAbsenceMonths.value} 个月或累计 ${v.temporaryAbsenceTotalMonths.value} 个月的出境（超过时许可可被注销）`,
              `No absence of ${v.temporaryAbsenceMonths.value} months in a row or ${v.temporaryAbsenceTotalMonths.value} months in all during any temporary permit (beyond that the permit may be cancelled)`,
            ),
            met: certain ? false : flagged.length ? undefined : true,
            note:
              absences ||
              L(
                '按已录入的出境，没有达到上限。',
                'The trips you entered do not reach the limits.',
              ),
            pending: ['PD-146', ...(ofProtection ? ['PD-744'] : [])],
            sources: [
              ...v.temporaryAbsenceMonths.sources,
              ...v.temporaryAbsenceTotalMonths.sources,
              ...new Set(unknownDays),
              ...(decree ? [extension.source] : []),
              ...(ofProtection ? protectionScope : []),
            ],
          },
        ],
        notChecked: [
          L(
            '近 5 年刑期、生计、住房、基础葡萄牙语（art. 80 n.º 1 b–e）',
            'Prison sentences in the last 5 years, means of subsistence, accommodation and basic Portuguese (art. 80 n.º 1 b–e)',
          ),
          L(
            '注销须"无正当理由"，在境外从事职业、经营、文化或社会活动的不注销（art. 85 n.º 2、4）；2023 年 10 月起停收的房产类黄金签证旧案的特别规则（Lei 56/2023 art. 42）',
            'Cancellation needs absence "without good reason", and does not apply to time abroad in professional, business, cultural or social activity (art. 85 n.º 2, 4); special rules for real estate golden visas no longer accepted since October 2023 (Lei 56/2023 art. 42)',
          ),
        ],
        assumptions: [
          L(
            `学习、黄金签证许可都是临时居留许可（art. 74 n.º 1），居留签证期间不计。起算日当天不计，满 ${years} 年对应日的次日起可以递交（Código Civil art. 279，PD-142）；许可之间有空档即重新起算；居留卡到期后仍有居留权的时间不作为满足条件的依据，计入后的日期另列（PD-145）。`,
            `Study and golden visa permits are temporary residence permits (art. 74 n.º 1); time on a residence visa does not count. The start day does not count, so you can apply from the day after the same date ${years} years on (Código Civil art. 279, PD-142); a gap between permits starts the count again. Time after a card ends while the right of residence goes on is not relied on, and the date counting it is shown separately (PD-145).`,
          ),
          L(
            '出境只作注销风险提示（"可以"注销，art. 85 n.º 2），按每张许可的有效期分开计：月数没有换算成天数的规定，介于最少与最多天数之间的待确认；出入境当天按在葡萄牙计；对黄金签证是否适用不明（PD-146）。',
            'Absences are only a cancellation risk (the permit "may" be cancelled, art. 85 n.º 2), counted separately for each permit: months have no day count in the law, so totals between the fewest and most days are uncertain; departure and return days count as days in Portugal; whether this applies to the golden visa is unclear (PD-146).',
          ),
          residenceProjection,
        ],
        pendingDetails: [
          'PD-142',
          'PD-145',
          'PD-146',
          ...(grounds.includes('renewal') ? ['PD-433'] : []),
          ...(onProtection ? ['PD-744'] : []),
          ...(hasDisplaced ? ['PD-755'] : []),
        ],
      });
    }
  }

  // ---------- EU long-term residence (Lei 23/2007 art. 125–126) ----------
  {
    const years = v.longTermYears.value;
    const title = L(
      '欧盟长期居民（estatuto de residente de longa duração）',
      'EU long-term resident status (estatuto de residente de longa duração)',
    );
    const longTerm = req.permits.find(
      (p) => p.kind === 'eu-long-term' && p.from <= sim,
    );
    if (eu) {
      pathways.push(
        notForEu(
          'PT-EU-LONG-TERM',
          title,
          L(
            '，这一身份只给第三国国民（art. 125 n.º 1）',
            ', and this status is only for third-country nationals (art. 125 n.º 1)',
          ),
        ),
      );
    } else if (longTerm) {
      // Loss (art. 131 n.º 1 c, e): 12 months in a row outside the EU, or 6
      // years in a row outside Portugal; trips do not say where you went.
      const lossYears = v.longTermLossYears.value;
      const lossMonths = v.longTermLossEuMonths.value;
      // Checked with trips up to the simulation date; planned trips that
      // would reach a limit later are a forecast.
      const lostAll = awayFor(longTerm.from, lossYears * 12);
      const lostEu = awayFor(longTerm.from, lossMonths);
      // Each limit each planned trip reaches, whatever happened before.
      const nextAll = awayDates(longTerm.from, lossYears * 12, undefined, sim);
      const nextEu = awayDates(longTerm.from, lossMonths, undefined, sim);
      pathways.push({
        id: 'PT-EU-LONG-TERM',
        title,
        status: 'NOT_APPLICABLE',
        summary:
          L(
            `记录中已有 ${longTerm.from} 起的欧盟长期居民身份，身份是永久的（art. 129 n.º 9），卡面到期不会失去身份，只需换发（art. 130 n.º 2、art. 131 n.º 6）。`,
            `Your record has EU long-term resident status from ${longTerm.from}; the status is permanent (art. 129 n.º 9), and an expired card does not end it, it only needs renewing (art. 130 n.º 2, art. 131 n.º 6).`,
          ) +
          (nextEu.length || nextAll.length
            ? L(
                `按已录入的计划出境，${[
                  nextEu.length
                    ? `${nextEu.join('、')} 离开葡萄牙满 ${lossMonths} 个月，若这段时间在欧盟以外会失去身份（出境记录分不出是否在欧盟内，待确认）`
                    : '',
                  nextAll.length
                    ? `${nextAll.join('、')} 离开葡萄牙满 ${lossYears} 年，会失去身份`
                    : '',
                ]
                  .filter(Boolean)
                  .join(
                    '；',
                  )}。有特殊或例外理由（例如在原籍国从事职业、经营、文化或社会活动）的缺席不失去身份（art. 131 n.º 2–3）。`,
                ` With the trips you plan, ${[
                  nextEu.length
                    ? `you will have been away from Portugal ${lossMonths} months on ${nextEu.join(', ')}, and lose the status if that time is outside the EU (trips do not say, so this is uncertain)`
                    : '',
                  nextAll.length
                    ? `you will have been away from Portugal ${lossYears} years on ${nextAll.join(', ')} and lose the status`
                    : '',
                ]
                  .filter(Boolean)
                  .join(
                    '; ',
                  )}. Absences for specific or exceptional reasons, such as professional, business, cultural or social activity in your country of origin, do not lose the status (art. 131 n.º 2–3).`,
              )
            : ''),
        checks: [
          {
            text: L(
              `没有离开葡萄牙连续 ${lossYears} 年，也没有离开欧盟连续 ${lossMonths} 个月（出境记录分不出是否在欧盟内；超过时失去身份，art. 131 n.º 1 c、e）`,
              `No absence from Portugal of ${lossYears} years in a row, nor from the EU of ${lossMonths} months in a row (trips do not say whether you stayed in the EU; beyond that the status is lost, art. 131 n.º 1 c, e)`,
            ),
            met:
              lostAll && lostAll <= sim
                ? false
                : lostEu && lostEu <= sim
                  ? undefined
                  : true,
            sources: [
              ...v.longTermLossEuMonths.sources,
              ...v.longTermLossYears.sources,
              {
                srcId: 'SRC-123',
                locator:
                  'art. 129 n.º 9 (p102), art. 130 n.º 2 (p102), art. 131 n.º 6 (p103)',
              },
            ],
          },
        ],
        notChecked: [
          L(
            '有特殊或例外理由的缺席不失去身份（art. 131 n.º 2–3）',
            'Absences for specific or exceptional reasons do not lose the status (art. 131 n.º 2–3)',
          ),
        ],
        assumptions: [
          L(
            '检查只看模拟日以前的出境，计划中的出境只在摘要里预告；按离境日起的日历月、年判断，出入境当天按在葡萄牙计（PD-146）。',
            'The check looks only at time abroad up to the simulation date, and planned trips are shown as a forecast in the summary; measured in calendar months and years from the day you left, with departure and return days counted as days in Portugal (PD-146).',
          ),
        ],
        pendingDetails: ['PD-146'],
      });
    } else {
      const [totalMin, totalMax] = monthSpan(
        v.longTermTotalAbsenceMonths.value,
      );
      // Full permits count in full and study at half (art. 126 n.º 3,
      // worked out in half days, PD-147). For a last day `to`, the start of
      // the shortest unbroken stretch ending there worth `need` half days:
      // going back from it, permit by permit, until they are found.
      const halfCredit = (full: DaySet, half: DaySet) => {
        const latestFirst = [
          ...full.stretches.map((part) => ({ ...part, worth: 2 })),
          ...half.except(full).stretches.map((part) => ({ ...part, worth: 1 })),
        ].sort((a, b) => b.from - a.from);
        return (to: number, need: number): number | undefined => {
          let last = to;
          let left = need;
          for (const part of latestFirst) {
            if (part.from > last) continue;
            // A day without either breaks the stretch.
            if (part.to < last) return undefined;
            const start = last + 1 - Math.ceil(left / part.worth);
            if (start >= part.from) return start;
            left -= (last + 1 - part.from) * part.worth;
            last = part.from - 1;
          }
          return undefined;
        };
      };
      const titles = permits
        .filter((p) => TITLES.includes(p.kind))
        .sort((x, y) => (x.from < y.from ? -1 : 1));
      // The wait for protection may count, and so may a permit begun in it
      // (PD-726). It lasts from the application to the first permit begun once
      // protection is granted; without the day of the grant, its end is not
      // known. What counts for certain are the permits begun since the grant,
      // and those from before the application with any that begins as one of
      // them ends, on its last day or the next. Once a permit of the wait is
      // entered as one, no other is taken for it. The permit for protection
      // does not tell as much: beside it alone, one entered as temporary may
      // well be that of the wait.
      const { protection } = req;
      const toldApart = permits.some(
        ({ kind }) => kind === 'protection-pending',
      );
      const grantedOn = protection?.grantedOn;
      const issued = titles.filter(
        (p) => !p.assumed && protection && p.from >= protection.appliedOn,
      );
      // Its own permit comes after the grant, so the wait is over by then. One
      // of another kind may have been issued in between.
      const own = issued.find((p) => p.kind === 'international-protection');
      const grantedBy = sooner(grantedOn, own?.from);
      const settled =
        grantedBy &&
        titles.find((p) => !p.assumed && p.from >= grantedBy)?.from;
      const certain = titles.reduce<PtPermit[]>(
        (held, p) =>
          !protection ||
          toldApart ||
          p.from < protection.appliedOn ||
          (settled && p.from >= settled) ||
          held
            .map(lastDay)
            .some((last) => p.from === last || p.from === addDays(last, 1))
            ? [...held, p]
            : held,
        [],
      );
      const full = holding(FULL, certain);
      const study = holding(['study'], certain);
      const unsureStudy = holding(['study']).except(holding(TITLES, certain));
      const waiting = daysOf(
        protection
          ? [
              {
                from: toDay(protection.appliedOn),
                to: settled ? toDay(settled) - 1 : finalDay,
              },
            ]
          : [],
      )
        .except(holding(TITLES, certain))
        .or(holding(FULL).or(awaiting).except(full));
      const sureFrom = halfCredit(full, study);
      // The time after a temporary card expires is uncertain (PD-145); after
      // a study card it counts at half, as the card did.
      // Time under temporary protection perhaps counts once another permit
      // follows (PD-756).
      const maybeFrom = halfCredit(
        full.or(grace, waiting, displaced),
        study.or(studyGrace, unsureStudy),
      );
      const single = v.longTermSingleAbsenceMonths.value;
      const abroad = timeAbroad(req.trips, single);
      // Trips count up to the day before applying.
      const absences = (start: number, to: number) => ({
        start,
        ...abroad.within(start, to),
      });
      // A permit begun in the wait may be the one held for it. That makes no
      // difference once the years since the application are complete too, with
      // nothing known to have broken them: one of the wait counts in those, any
      // other as a permit (art. 126 n.º 1 a). The days before a return hold the
      // most absences.
      const every = holding(FULL);
      const everyFrom = halfCredit(every, holding(['study']));
      const claimed =
        protection && !protection.broken
          ? toDay(protection.appliedOn)
          : undefined;
      const interrupted =
        claimed &&
        req.trips
          .map(({ returned }) => toDay(returned))
          .sort((a, b) => a - b)
          .find((day) => {
            const { long, absent } = abroad.within(
              Math.max(claimed, yearsBefore(day, years)),
              day - 1,
            );
            return long > 0 || absent > totalMin;
          });
      const eitherWay = new DaySet(
        claimed
          ? [
              {
                from: yearsFrom(claimed, years),
                to: interrupted ?? finalDay,
              },
            ]
          : [],
      );
      /** Whether a title held on `d` counts for certain. */
      const heldOn = (d: number) => (eitherWay.at(d) ? every : full).at(d);
      // A trip entered for later that will reach the single absence limit.
      const breach = dateOf(
        abroad.long
          .map(({ reached }) => reached)
          .filter((d) => d >= simDay)
          .sort((a, b) => a - b)[0],
      );
      /**
       * The absences over the years before `d`, where those are complete: for
       * sure, and with the uncertain time.
       */
      const facts = (d: number) => {
        const to = d - 1;
        const need = 2 * (d - yearsBefore(d, years));
        // A study permit holder cannot apply (art. 125 n.º 2 a).
        const holds = heldOn(d);
        const sureStart =
          holds && (eitherWay.at(d) ? everyFrom : sureFrom)(to, need);
        // Nor can one whose claim for protection is still being decided.
        const maybeStart =
          holds || graceToApply.at(d) || (protection && waiting.at(d))
            ? maybeFrom(to, need)
            : undefined;
        const over = (start?: number) =>
          start ? absences(start, to) : undefined;
        const sure = over(sureStart);
        return {
          sure,
          maybe: maybeStart === sureStart ? sure : over(maybeStart),
        };
      };
      const judge = (a?: ReturnType<typeof absences>): Verdict =>
        !a || a.long || a.absent > totalMax
          ? 'no'
          : a.absent <= totalMin
            ? 'yes'
            : 'maybe';
      const verdict = (d: number): Verdict => {
        const f = facts(d);
        const sure = judge(f.sure);
        return sure === 'yes'
          ? 'yes'
          : sure === 'maybe' || judge(f.maybe) !== 'no'
            ? 'maybe'
            : 'no';
      };
      let earliestDay: number | undefined;
      let possibleDay: number | undefined;
      // However its days count, the years take no less from the start of a
      // stretch. After that, a day at a time until the absences allow it.
      for (const { from, to } of full.or(
        study,
        unsureStudy,
        lapsed,
        waiting,
        displaced,
      ).stretches)
        for (
          let d = Math.max(simDay, yearsFrom(from, years));
          d <= to && !earliestDay;
          d++
        ) {
          // Only a day on a permit to apply with can still be the sure one.
          if (possibleDay && !heldOn(d)) continue;
          const answer = verdict(d);
          if (answer === 'yes') earliestDay = d;
          if (answer !== 'no') possibleDay ??= d;
        }
      const earliest = dateOf(earliestDay);
      const possible = dateOf(possibleDay);
      const status = statusOf(earliest, possible);
      // What the uncertain date takes: time after a card ended, unless only
      // the absences are too long for a sure answer.
      const open =
        possibleDay && possible !== earliest ? facts(possibleDay) : undefined;
      const grounds =
        possibleDay && open?.maybe && judge(open.sure) === 'no'
          ? groundsIn(open.maybe.start, possibleDay)
          : [];
      // Holding a study permit, one could apply that day only on what a card
      // that ended still gives.
      const onEnded =
        possibleDay &&
        open &&
        !full.at(possibleDay) &&
        !lapsed.at(possibleDay) &&
        !(protection && waiting.at(possibleDay))
          ? toApply.find(
              ({ from, to }) => from <= possibleDay && possibleDay <= to,
            )?.ground
          : undefined;
      // Or the wait for protection, with what else that day takes.
      const openFrom = open?.maybe?.start;
      const waits =
        possibleDay &&
        openFrom &&
        waiting.or(unsureStudy).count(openFrom, possibleDay)
          ? { from: openFrom, to: possibleDay }
          : undefined;
      const onDisplaced =
        !!possibleDay &&
        !!openFrom &&
        displaced.except(waiting).count(openFrom, possibleDay) > 0;
      const alsoOpen = (() => {
        if (!waits) return '';
        const pds = lapsed.except(waiting).count(waits.from, waits.to)
          ? [...new Set(grounds.map((ground) => accepted[ground].pending))]
          : [];
        return (
          (pds.length
            ? L(
                `，居留卡到期后的时间也算（${pds.join('、')}）`,
                `, and time after a card ended does too (${pds.join(', ')})`,
              )
            : '') +
          (onDisplaced
            ? L(
                '，临时保护的时间也算（PD-756）',
                ', and time under temporary protection does too (PD-756)',
              )
            : '') +
          (onEnded
            ? L(
                `，到期的居留卡还能用来申请（${accepted[onEnded].pending}）`,
                `, and a card that has ended can still be used to apply (${accepted[onEnded].pending})`,
              )
            : '') +
          (judge(open?.maybe) === 'maybe'
            ? L(
                `，出境合计按 ${v.longTermTotalAbsenceMonths.value} 个月的较宽口径算（PD-147）`,
                `, and the ${v.longTermTotalAbsenceMonths.value} months of absence are read generously (PD-147)`,
              )
            : '')
        );
      })();
      const wait = (() => {
        if (!protection || !waits) return undefined;
        const first = issued[0];
        const bestAnswer: Partial<PtRequest> =
          grantedOn || !first
            ? {
                permits: [
                  ...req.permits,
                  {
                    kind: 'international-protection',
                    from: grantedOn ?? protection.appliedOn,
                  },
                ],
              }
            : {
                protection: { ...protection, grantedOn: protection.appliedOn },
              };
        return {
          until:
            grantedOn || first?.from === own?.from
              ? settled || undefined
              : undefined,
          atBest: () =>
            evaluatePortugal(
              { ...req, ...bestAnswer },
              renewing,
              asked,
            ).pathways.find(({ id }) => id === 'PT-EU-LONG-TERM')!,
          asksRenewal: asked.length > 0,
          also: alsoOpen,
        };
      })();
      // What the sure date waits for once the permits are there. Told of
      // protection, whose residence the absences interrupted.
      const dayBefore =
        protection && earliestDay && earliestDay > simDay
          ? facts(earliestDay - 1).sure
          : undefined;
      const why = !dayBefore
        ? ''
        : dayBefore.long
          ? L(
              `，那时计入的期间里才不再有单次满 ${single} 个月的离境`,
              `, when no absence of ${single} months or more is left in the period counted`,
            )
          : L(
              `，那时计入的期间里离境合计才降回 ${v.longTermTotalAbsenceMonths.value} 个月以内`,
              `, when the absences in the period counted are back within ${v.longTermTotalAbsenceMonths.value} months in all`,
            );
      const f = facts(simDay);
      const ofProtection = protectedDays.stretches.length > 0;
      const shown =
        f.sure ?? f.maybe ?? absences(yearsBefore(simDay, years), simDay - 1);
      const since = fromDay(shown.start);
      const sureDate =
        earliest === sim
          ? L(
              '模拟日已满足欧盟长期居民的时间条件。',
              'You meet the time requirements for EU long-term resident status on the simulation date.',
            )
          : earliest
            ? L(
                `满足欧盟长期居民时间条件的最早递交日是 ${earliest}${why}。`,
                `The earliest application date that meets the time requirements for EU long-term resident status is ${earliest}${why}.`,
              )
            : L(
                `按现有记录，${HORIZON_YEARS} 年内达不到欧盟长期居民的时间条件。`,
                `With your record you will not meet the time requirements for EU long-term resident status within ${HORIZON_YEARS} years.`,
              ) +
              (stillAwaiting && !protection
                ? L(
                    '记录里最后只有等候国际保护决定期间的许可；获得保护以后，从提出保护申请那天算起（art. 126 n.º 1 a）。',
                    ' The last permit in your record is the one held while a claim for international protection is decided; once protection is granted, the years count from the day of that claim (art. 126 n.º 1 a).',
                  )
                : '');
      const metTime = L(
        '满足欧盟长期居民的时间条件',
        'meet the time requirements for EU long-term resident status',
      );
      const cardOpen = onEnded
        ? [
            L(
              '到期的居留卡还要能用来申请',
              'a card that has ended must still be usable to apply',
            ),
          ]
        : [];
      const absencesOpen =
        judge(open?.maybe) === 'maybe'
          ? [
              L(
                `出境合计按 ${v.longTermTotalAbsenceMonths.value} 个月的较宽口径，PD-147`,
                `reading the ${v.longTermTotalAbsenceMonths.value} months of absence generously, PD-147`,
              ),
            ]
          : [];
      const resident =
        // Without protection as the ground, only the permit held while a claim
        // for it was decided is open that way.
        waits && !protection
          ? openSummary(
              metTime,
              L(
                `，前提是等候国际保护决定期间的许可也算${alsoOpen}；法律没有写这种许可算不算（PD-726）。`,
                `, if the permit held while a claim for international protection was decided counts${alsoOpen}; the law does not say whether that permit counts (PD-726).`,
              ),
              L('不算的话', 'If it does not count'),
              sureDate,
              earliest,
              possible,
            )
          : open && grounds.length
            ? lapseSummary(
                metTime,
                {
                  grounds,
                  also: [
                    ...(onDisplaced ? [displacedToo('PD-756')] : []),
                    ...cardOpen,
                    ...absencesOpen,
                  ],
                  counts: L(
                    '欧盟长期居民要求的连续合法居留',
                    'the continuous legal residence EU long-term resident status requires',
                  ),
                },
                sureDate,
                earliest,
                possible,
              )
            : onDisplaced
              ? openSummary(
                  metTime,
                  L(
                    `，要看换证以前持临时保护证件的时间算不算${besides([...cardOpen, ...absencesOpen])}。持这种证件的人不能申请（art. 125 n.º 2 b）；换成别的许可以后，以前的时间算不算没有写，法律只写明季节工、派遣、外交等身份的时间不算（art. 126 n.º 2）（PD-756）。`,
                    `, depending on whether time on a temporary protection title before the change counts${besides([...cardOpen, ...absencesOpen])}. Its holders cannot apply (art. 125 n.º 2 b). Nothing says whether that time counts once another permit follows: the law leaves out only time as a seasonal or posted worker, a diplomat and the like (art. 126 n.º 2) (PD-756).`,
                  ),
                  L('不算的话', 'If it does not count'),
                  sureDate,
                  earliest,
                  possible,
                )
              : onEnded
                ? openSummary(
                    metTime,
                    L(
                      `，要看到期的居留卡还能不能用来申请${absencesOpen.length ? `（另外${absencesOpen[0]}）` : ''}。AIMA 承认${accepted[onEnded].text}，但没有说这时能不能凭它申请欧盟长期居民（${accepted[onEnded].pending}）；那天持有的学习类许可不能用来申请（art. 125 n.º 2 a）。`,
                      `, depending on whether a card that has ended can still be used to apply${absencesOpen.length ? ` (also ${absencesOpen[0]})` : ''}. AIMA says ${accepted[onEnded].text}, but not whether you can apply for the status on it (${accepted[onEnded].pending}); the study permit held that day cannot be used (art. 125 n.º 2 a).`,
                    ),
                    L('不能的话', 'If it cannot'),
                    sureDate,
                    earliest,
                    possible,
                  )
                : sureDate +
                  maybeNote(
                    earliest,
                    possible,
                    `若出境合计按 ${v.longTermTotalAbsenceMonths.value} 个月的较宽口径`,
                    `Reading the ${v.longTermTotalAbsenceMonths.value} months of absence generously`,
                    ['PD-147'],
                  );
      const notCounted =
        hasDisplaced && !onDisplaced
          ? L(
              '持临时保护证件的时间没有计入，持这种证件也不能申请欧盟长期居民（art. 125 n.º 2 b）；换成别的许可以后，以前的时间算不算没有写（PD-756）。',
              'Time on a temporary protection title is not counted, and you cannot apply for EU long-term resident status on one (art. 125 n.º 2 b). Once you change to another permit, nothing says whether the time before counts (PD-756).',
            )
          : '';
      const planned = breach
        ? L(
            `按已录入的出境，${breach} 离开葡萄牙满 ${single} 个月，之后递交的，这次出境会打断连续居留（art. 126 n.º 4）。`,
            `With the trips you entered, you will have been away ${single} months on ${breach}; after that, this absence breaks continuous residence for an application (art. 126 n.º 4).`,
          )
        : '';
      const { long, absent } = shown;
      pathways.push({
        id: 'PT-EU-LONG-TERM',
        title,
        status,
        earliestDate: status === 'UNKNOWN' ? undefined : earliest,
        possibleDate: possible,
        sureDate: status === 'UNKNOWN' ? earliest : undefined,
        summary: sentences(resident, notCounted, planned),
        ...(protection && { protection: { wait, why, planned } }),
        checks: [
          {
            text: L(
              `递交前 ${years} 年一直持临时居留、黄金签证${ofProtection ? '、国际保护' : ''}或永久居留许可（学习、无薪实习、志愿期间按一半计），递交当天不是学习类许可`,
              `Temporary residence, golden visa${ofProtection ? ', international protection' : ''} or permanent residence throughout the ${years} years before applying (study, unpaid traineeship or volunteering at half), and not a study permit on the application day`,
            ),
            met: f.sure ? true : f.maybe ? undefined : false,
            note: sentences(resident, notCounted),
            sources: [
              ...v.longTermYears.sources,
              {
                srcId: 'SRC-123',
                locator: 'art. 125 n.º 2 a) (p100), art. 126 n.º 3 (p101)',
              },
              {
                srcId: 'SRC-126',
                locator: 'Estatuto de residente de longa duração (art. 125.º)',
                url: 'https://aima.gov.pt/pt/viver/aquisicao-do-estatuto-de-residente-de-longa-duracao-erld-art-125-o',
              },
              ...lapseSources(grounds),
              ...(onEnded ? accepted[onEnded].sources : []),
              ...(hasDisplaced
                ? [temporaryProtectionBar, ...displacedSources]
                : []),
              ...(waits && !protection
                ? [
                    { srcId: 'SRC-123', locator: 'art. 3 n.º 1 v) (p29)' },
                    ...provisionalPermit,
                  ]
                : []),
            ],
          },
          {
            text: L(
              `自 ${since} 起每次出境都短于 ${v.longTermSingleAbsenceMonths.value} 个月`,
              `Every absence since ${since} shorter than ${v.longTermSingleAbsenceMonths.value} months`,
            ),
            met: long === 0,
            note: sentences(
              long
                ? L(
                    `有 ${long} 次出境达到 ${single} 个月，会打断连续居留（art. 126 n.º 4）。`,
                    `${long === 1 ? '1 trip reaches' : `${long} trips reach`} ${single} months, which breaks continuous residence (art. 126 n.º 4).`,
                  )
                : planned
                  ? ''
                  : L(
                      `这段时间里没有达到 ${single} 个月的出境。`,
                      `No trip in this period reaches ${single} months.`,
                    ),
              planned,
            ),
            sources: v.longTermSingleAbsenceMonths.sources,
          },
          {
            text: L(
              `自 ${since} 起出境合计 ${absent} 天（不超过 ${v.longTermTotalAbsenceMonths.value} 个月，即 ${totalMin}–${totalMax} 天以内）`,
              `${plural(absent, 'day')} abroad since ${since} (${v.longTermTotalAbsenceMonths.value} months at most, ${totalMin}–${totalMax} days)`,
            ),
            met:
              absent <= totalMin ? true : absent > totalMax ? false : undefined,
            note:
              absent <= totalMin
                ? L(
                    `合计没有超过 ${v.longTermTotalAbsenceMonths.value} 个月。`,
                    `The total is within ${v.longTermTotalAbsenceMonths.value} months.`,
                  )
                : absent > totalMax
                  ? L(
                      `合计超过 ${v.longTermTotalAbsenceMonths.value} 个月，会打断连续居留（art. 126 n.º 4）。`,
                      `The total is over ${v.longTermTotalAbsenceMonths.value} months, which breaks continuous residence (art. 126 n.º 4).`,
                    )
                  : L(
                      `是否超过 ${v.longTermTotalAbsenceMonths.value} 个月要看怎么换算成天数，原文未写明。`,
                      `Whether that is over ${v.longTermTotalAbsenceMonths.value} months depends on how they convert to days, which the law does not say.`,
                    ),
            pending: ['PD-147'],
            sources: v.longTermTotalAbsenceMonths.sources,
          },
        ],
        notChecked: [
          L(
            '稳定收入、医疗保险、住房、基础葡萄牙语（art. 126 n.º 1 b–e）',
            'Stable income, health insurance, accommodation and basic Portuguese (art. 126 n.º 1 b–e)',
          ),
          L(
            '国际保护自庇护申请日起算（art. 126 n.º 1 a），临时保护、季节工、派遣与外交身份不能申请（art. 125 n.º 2），因工作派遣的出境照计（art. 126 n.º 5）',
            'International protection counted from the asylum application (art. 126 n.º 1 a), temporary protection, seasonal and posted workers and diplomatic status being excluded (art. 125 n.º 2), and absences for posted work still counting (art. 126 n.º 5)',
          ),
          L(
            '取得后离开欧盟连续 12 个月或离开葡萄牙连续 6 年会失去身份（art. 131）',
            'Losing the status after 12 months in a row outside the EU or 6 years in a row outside Portugal (art. 131)',
          ),
        ],
        assumptions: [
          L(
            `${years} 年从递交日往回数，起算日当天不计（Código Civil art. 279，PD-142）；出入境当天按在葡萄牙计。单次出境按离境日起的日历月判断，合计出境没有换算成天数的规定（PD-147）。`,
            `The ${years} years are counted back from the application date, and the start day does not count (Código Civil art. 279, PD-142); departure and return days count as days in Portugal. A single absence is measured in calendar months from the day you left, and total absence has no day count in the law (PD-147).`,
          ),
          L(
            `学习等期间按一半计，按半天精确折算（art. 126 n.º 3，PD-147）；折半使计入期间超过 ${years} 年时，出境上限按整段期间检查。合法居民指持居留证件的人（art. 3 n.º 1 v），居留签证期间不计；许可之间有空档即中断；居留卡到期后仍有居留权的时间不作为满足条件的依据，计入后的日期另列，学习卡到期后的也按一半计（PD-145）。`,
            `Study and similar time counts at half, worked out in half days (art. 126 n.º 3, PD-147); when that makes the counted period longer than ${years} years, the absence limits are checked over all of it. A legal resident holds a residence title (art. 3 n.º 1 v), so time on a residence visa does not count; any gap between permits breaks continuity. Time after a card ends while the right of residence goes on is not relied on, and the date counting it is shown separately, at half after a study card (PD-145).`,
          ),
          residenceProjection,
        ],
        pendingDetails: [
          'PD-142',
          'PD-145',
          'PD-147',
          ...(grounds.includes('renewal') || onEnded === 'renewal'
            ? ['PD-433']
            : []),
          ...(waits ? ['PD-726'] : []),
          ...(hasDisplaced ? ['PD-756'] : []),
        ],
      });
    }
  }

  // ---------- Golden visa (ARI, art. 90-A; DR 84/2007 art. 65-C) ----------
  {
    const title = L(
      '黄金签证（ARI）的最低停留与续期',
      'Golden visa (ARI): minimum stays and renewal',
    );
    const { cards, held: current } = goldenVisas(req);
    const expiry = current && ptCardEnd(current, sim);
    // From the day permanent residence for investment starts, the temporary
    // golden visa is no longer renewed (DR 84/2007 art. 65-K).
    const ariPermanent = req.permits.find(
      (p) => p.kind === 'ari-permanent' && p.from <= sim,
    );
    const notRenewed = (from: IsoDate, zh = '', en = '') => ({
      id: 'PT-GOLDEN-VISA' as const,
      title,
      status: 'NOT_APPLICABLE' as const,
      summary: L(
        `记录中 ${from} 起是投资类永久居留${zh}，临时黄金签证不再续期。`,
        `Your record has permanent residence for investment from ${from}${en}, so the temporary golden visa is no longer renewed.`,
      ),
      checks: [],
      notChecked: [],
      assumptions: [],
    });
    if (eu) {
      pathways.push(notForEu('PT-GOLDEN-VISA', title));
    } else if (ariPermanent) {
      pathways.push(notRenewed(ariPermanent.from));
    } else if (!current || !expiry) {
      pathways.push({
        id: 'PT-GOLDEN-VISA',
        title,
        status: current ? 'UNKNOWN' : 'NOT_APPLICABLE',
        summary: current
          ? L(
              '续期时间按当前黄金签证许可卡上的到期日算：还没有填的，请填写；当作已按时续期的，新卡的到期日现在还不知道。',
              'The renewal dates are worked out from the expiry date on your current golden visa card. Enter it if you have not; if the card is taken as renewed on time, the date on the new one is not known yet.',
            )
          : L(
              '记录中没有黄金签证（投资居留许可）。',
              'Your record has no golden visa (residence permit for investment).',
            ),
        checks: [],
        notChecked: [],
        assumptions: [],
      });
    } else {
      const granted = cards[0].from;
      const period = ptRenewalPeriod(current, expiry);
      const { opens, deadline } = period;
      // A renewal filed in time is checked on that day, and is not past the
      // deadline later on. Whether one filed early is accepted is open.
      const filing = ptRenewalFiling(req.renewal, current, period, sim);
      const inTime = filing?.when === 'in time' ? filing.day : undefined;
      const early =
        filing?.when === 'early'
          ? ptFiledEarly(L, filing.day, expiry)
          : undefined;
      const brief = opens > deadline;
      // After it, the law allows a fine and does not say that the application is
      // refused (art. 201), so whether it is accepted is open (PD-149).
      const passed = !inTime && (sim > deadline || brief);
      const filed = early ? undefined : filing?.day;
      // A receipt or payment proof goes by its own name, not as the filing.
      const paper = filing && ptFilingPaper(L, filing);
      const issued = paper && L(`${paper}签发日`, `the ${paper} was issued`);
      /** The day the renewal is filed, or the first it still can be. */
      const judged = filed ?? later(opens, sim);
      // Minimum stays from the grant: the first year, then each later period
      // of 2 years (art. 65-C; AIMA's FAQ n.º 24 says the same). One over by
      // the end of the card must be met. The rules do not say whether one
      // still running when the renewal is filed must be, nor one over between
      // the end of the card and a late filing, so short of its days it is open
      // (PD-148).
      // Trips are counted as entered; a period not yet met gets the day it
      // would be, staying on after them.
      const firstYears = v.goldenVisaFirstPeriodYears.value;
      const laterYears = v.goldenVisaLaterPeriodYears.value;
      const stays = (() => {
        const periods = [
          {
            from: granted,
            to: addDays(afterYears(granted, firstYears), -1),
            need: v.goldenVisaFirstPeriodDays.value,
          },
        ];
        for (let n = firstYears; afterYears(granted, n) < end; n += laterYears)
          periods.push({
            from: afterYears(granted, n),
            to: addDays(afterYears(granted, n + laterYears), -1),
            need: v.goldenVisaLaterPeriodDays.value,
          });
        type Period = (typeof periods)[number];
        type Stay = Period & { stayed: number };
        let short: Stay | undefined;
        let open: (Stay & { by: IsoDate; date?: IsoDate }) | undefined;
        let pending: (Stay & { date: IsoDate }) | undefined;
        /** The first period after the card the trips entered leave short. */
        let lost: Period | undefined;
        for (const p of periods) {
          const from = toDay(p.from);
          const inPortugal = new DaySet([{ from, to: toDay(p.to) }]).except(
            away,
          );
          const stayed = (to: IsoDate) => inPortugal.count(from, toDay(to));
          /** The day the days of the period are complete. */
          const date = dateOf(inPortugal.nth(p.need, from));
          if (!date && p.to <= expiry) {
            short ??= { ...p, stayed: stayed(p.to) };
            continue;
          }
          if (!date) lost ??= p;
          if (p.from >= judged) continue;
          if (!date || date > judged) {
            // Counted to the deadline when it is still short then.
            const by =
              filed ?? (passed || (date && date <= deadline) ? sim : deadline);
            open ??= { ...p, stayed: stayed(by), by, date };
          } else if (date > sim) pending = { ...p, stayed: stayed(sim), date };
        }
        return { short, open, pending, lost };
      })();
      const status: PilotStatus = stays.short
        ? 'NOT_MET'
        : passed || early || stays.open
          ? 'UNKNOWN'
          : opens > sim
            ? 'FUTURE'
            : 'MET';
      const lateNote = early
        ? L(
            '黄金签证的续期递交得早于可以申请的时间，这个日期以 AIMA 给续期为前提。',
            ' The golden visa’s renewal was filed before its period, so this date depends on AIMA renewing it.',
          )
        : paper && !brief
          ? L(
              `黄金签证续期的${issued}晚于期限，是否逾期看实际递交日，这个日期以 AIMA 给续期为前提。`,
              ` The ${paper} for renewing the golden visa was issued after the deadline, but whether the renewal is late depends on the day it was filed, so this date depends on AIMA renewing it.`,
            )
          : L(
              '黄金签证没有在期限内申请续期，这个日期以 AIMA 仍给续期为前提。',
              ' The golden visa’s renewal was not applied for in time, so this date depends on AIMA still renewing it.',
            );
      // The projections above took it as renewed if that is granted. Say so
      // when it is late, and end them with the card that is held when a period
      // is over short of its days.
      if (ptGoldenVisaToRenew(req)) {
        const again = (change: Partial<PtRequest>) =>
          evaluatePortugal({ ...req, ...change }, renewing, asked);
        if (stays.short)
          return again({ goldenVisaBar: { expiry, lost: 'stays' } });
        if (stays.lost) {
          const { from, to, need } = stays.lost;
          const next = addDays(expiry, 1);
          let last = expiry;
          while (last < to)
            last = addDays(
              afterYears(addDays(last, 1), v.goldenVisaRenewalYears.value),
              -1,
            );
          return again({
            permits: [
              ...req.permits,
              { kind: 'golden-visa', from: next, to: last, assumed: true },
            ],
            goldenVisaBar: {
              expiry: last,
              lost: 'stays',
              note:
                (passed && !req.goldenVisaBar
                  ? lateNote
                  : goldenVisaNote(L, req.goldenVisaBar)) +
                L(
                  `按录入的出境，黄金签证 ${from} 至 ${to} 这一期住不满 ${need} 天，此后续期无望，按续期推算只算到 ${last}。`,
                  ` With the trips entered, the golden visa’s period from ${from} to ${to} stays short of ${need} days, so later renewals are not to be expected and it is taken as renewed only to ${last}.`,
                ),
            },
          });
        }
        if (passed && !req.goldenVisaBar)
          return again({ goldenVisaBar: { expiry, note: lateNote } });
      }
      // A switch recorded before renewal is possible makes it unnecessary.
      const switchOn = req.permits
        .filter((p) => p.kind === 'ari-permanent')
        .map((p) => p.from)
        .sort()[0];
      const switchFirst =
        status !== 'NOT_MET' && opens > sim && !!switchOn && switchOn <= opens;
      const kept = afterYears(granted, v.goldenVisaInvestmentYears.value);
      const shortText = (p: {
        from: IsoDate;
        to: IsoDate;
        stayed: number;
        need: number;
      }) =>
        L(
          `${p.from} 至 ${p.to} 在葡萄牙 ${p.stayed} 天，少于 ${p.need} 天`,
          `${plural(p.stayed, 'day')} in Portugal from ${p.from} to ${p.to}, fewer than ${p.need}`,
        );
      const openText = (p: {
        from: IsoDate;
        to: IsoDate;
        stayed: number;
        need: number;
        by: IsoDate;
        date?: IsoDate;
      }) => {
        // Over since the card ended, before a late renewal.
        if (p.to < judged)
          return L(
            `${shortText(p)}，这一期在卡面到期以后、${filed ? `${issued ?? '递交续期'}（${filed}）` : '模拟日'}以前结束。条例没有写逾期续期时要不要算这一期`,
            `${shortText(p)}; this period ended after the date on the card and before ${filed ? `${issued ?? 'the renewal was filed'} (${filed})` : 'the simulation date'}. The regulation does not say whether it counts for a late renewal`,
          );
        const soon = !!p.date && p.date <= deadline;
        return L(
          `${p.from} 至 ${p.to} 这一期${filed && !paper ? '递交' : ''}续期时还没结束，${filed ? `到${issued ?? '递交那天'}（${filed}）` : p.by === sim ? '截至模拟日' : `按录入的出境，到续期期限 ${deadline} `}在葡萄牙 ${p.stayed} 天，还差 ${p.need - p.stayed} 天，${p.date ? `${p.date} 才住满` : '到这一期结束也住不满'}。条例没有写续期时要不要先住满还没结束的一期${filed || passed ? '' : soon ? `，等到 ${p.date} 再递交更稳妥` : '，想稳妥可以在期限前住满'}`,
          `the period from ${p.from} to ${p.to} ${filed ? `was still running when ${issued ?? 'the renewal was filed'}` : 'is still running at the renewal'}; ${filed ? `by that day (${filed}) you had` : p.by === sim ? 'up to the simulation date you have' : `with the trips entered, by the renewal deadline of ${deadline} you have`} ${plural(p.stayed, 'day')} in Portugal, ${p.need - p.stayed} short of ${p.need}, ${p.date ? `complete only on ${p.date}` : 'and not complete by the end of the period either'}. The regulation does not say whether a period still running must be met before renewal${filed || passed ? '' : soon ? `; it is safer to apply from ${p.date}` : '; to be safe, complete it by the deadline'}`,
        );
      };
      const pendingText = (p: {
        from: IsoDate;
        to: IsoDate;
        stayed: number;
        need: number;
        date: IsoDate;
      }) =>
        L(
          `${p.from} 至 ${p.to} 截至模拟日在葡萄牙 ${p.stayed} 天，还差 ${p.need - p.stayed} 天，按之后一直在葡萄牙推算 ${p.date} 达到`,
          `${plural(p.stayed, 'day')} in Portugal from ${p.from} up to the simulation date, ${p.need - p.stayed} short of ${p.need} for the period to ${p.to}; staying on, you reach it on ${p.date}`,
        );
      const portal = v.goldenVisaPortalFrom;
      // Where to file, while it is still to be done.
      const onPortal = !filing && expiry >= expiredFrom;
      const portalNote = onPortal
        ? L(
            `黄金签证的续期申请和缴费，AIMA 从 ${portal.value} 起只在它的续期平台（Portal de Renovações，portal-renovacoes.aima.gov.pt）办理。`,
            `From ${portal.value} AIMA takes golden visa renewals, and the fees for them, only on its renewals portal (Portal de Renovações, portal-renovacoes.aima.gov.pt).`,
          )
        : '';
      const decreeNote =
        passed && extended(expiry)
          ? L(
              `这张卡的效力由法令延长到 ${expiredPermitRenewal.value.acceptedUntil}，之后凭续期缴费凭证继续接受（DL 85-B/2025 art. 2）。`,
              `A decree kept this card valid until ${expiredPermitRenewal.value.acceptedUntil}, and after that it is accepted with proof that the renewal has been paid for (DL 85-B/2025 art. 2).`,
            )
          : '';
      const windowNote = inTime
        ? L(
            `按所填日期 ${inTime}，续期已在期限内递交（${opens} 至 ${deadline}，到期日 ${expiry}），续期后每次 ${v.goldenVisaRenewalYears.value} 年。`,
            `By the date you entered (${inTime}), the renewal was filed within its period (${opens} to ${deadline}; the permit expires on ${expiry}); each renewal lasts ${v.goldenVisaRenewalYears.value} years.`,
          )
        : early
          ? sentences(...early, decreeNote)
          : passed
            ? sentences(
                L(
                  `许可到期日是 ${expiry}，须在到期前 ${v.renewalDeadlineDays.value} 天（${deadline}）前申请续期，${brief ? `而这张许可 ${current.from} 才生效，没有一天可以按时递交` : filing ? ptFiledLate(L, filing) : '这一期限已过'}${filing ? '' : '；按所填答案还没有递交'}，能不能续以 AIMA 的决定为准。`,
                  `The permit expires on ${expiry} and renewal had to be applied for by ${deadline}, ${v.renewalDeadlineDays.value} days before; ${brief ? `this permit only begins on ${current.from}, which leaves no day to apply in time` : filing ? ptFiledLate(L, filing) : 'that has passed'}${filing ? '' : '; by your answers the renewal has not been filed yet'}, and whether it is renewed is for AIMA to decide.`,
                ),
                L(
                  '逾期申请的，法律规定可以罚款，没有说不受理（art. 201）。',
                  'The law allows a fine for a late application and does not say that it is refused (art. 201).',
                ),
                decreeNote,
                portalNote,
              )
            : sentences(
                L(
                  `续期申请在 ${opens} 至 ${deadline} 之间递交（到期日 ${expiry}），续期后每次 ${v.goldenVisaRenewalYears.value} 年。`,
                  `Apply to renew from ${opens} to ${deadline} (the permit expires on ${expiry}); each renewal lasts ${v.goldenVisaRenewalYears.value} years.`,
                ),
                portalNote,
              );
      const stayNote = stays.short
        ? L(
            `最低停留不足：${shortText(stays.short)}，续期可能被拒。`,
            `Minimum stay not met: ${shortText(stays.short)}, so renewal may be refused.`,
          )
        : stays.open
          ? L(
              `最低停留待确认：${openText(stays.open)}。`,
              `Minimum stay to be confirmed: ${openText(stays.open)}.`,
            )
          : stays.pending
            ? L(
                `最低停留尚未满足：${pendingText(stays.pending)}。`,
                `Minimum stay not yet met: ${pendingText(stays.pending)}.`,
              )
            : '';
      const investmentNote = L(
        `投资须自 ${granted} 起维持 ${v.goldenVisaInvestmentYears.value} 年（到 ${kept}），本计算不检查投资。`,
        `The investment must be kept for ${v.goldenVisaInvestmentYears.value} years from ${granted} (to ${kept}); this calculator does not check it.`,
      );
      pathways.push(
        switchFirst
          ? notRenewed(
              switchOn,
              `，早于可以续期的 ${opens}`,
              `, before renewal becomes possible on ${opens}`,
            )
          : {
              id: 'PT-GOLDEN-VISA',
              title,
              status,
              earliestDate:
                status === 'FUTURE'
                  ? opens
                  : status === 'MET'
                    ? sim
                    : undefined,
              sureDate: status === 'UNKNOWN' && !passed ? opens : undefined,
              renewalWindow:
                status === 'NOT_MET' || passed || inTime
                  ? undefined
                  : { from: opens, to: deadline },
              summary: sentences(windowNote, stayNote, investmentNote),
              checks: [
                {
                  text: brief
                    ? L(
                        `在续期期间内（最晚 ${deadline}）`,
                        `Within the renewal period (by ${deadline})`,
                      )
                    : L(
                        `在续期期间内（${opens} 至 ${deadline}）`,
                        `Within the renewal period (${opens} to ${deadline})`,
                      ),
                  met: passed || early ? undefined : !!inTime || sim >= opens,
                  note: sentences(windowNote, investmentNote),
                  pending: ['PD-149'],
                  sources: [
                    ...v.renewalDeadlineDays.sources,
                    ...v.renewalWindowDays.sources,
                    ...v.goldenVisaRenewalYears.sources,
                    ...(passed && !early
                      ? [{ srcId: 'SRC-123', locator: 'art. 201 (p130)' }]
                      : []),
                    ...(passed && extended(expiry) ? [extension.source] : []),
                    ...(onPortal ? portal.sources : []),
                  ],
                },
                {
                  text: L(
                    `最低停留：第 1 年在葡萄牙至少 ${v.goldenVisaFirstPeriodDays.value} 天，此后每 ${v.goldenVisaLaterPeriodYears.value} 年至少 ${v.goldenVisaLaterPeriodDays.value} 天（连续或分段，截至模拟日）`,
                    `Minimum stays: at least ${v.goldenVisaFirstPeriodDays.value} days in Portugal in the first year, then ${v.goldenVisaLaterPeriodDays.value} days in each ${v.goldenVisaLaterPeriodYears.value}-year period (in one go or not, up to the simulation date)`,
                  ),
                  met:
                    stays.open && !stays.short
                      ? undefined
                      : !stays.short && !stays.pending,
                  note:
                    stayNote ||
                    L(
                      `到${filed ? (issued ?? '递交那天') : '模拟日'}为止，已开始的停留期都已住满。`,
                      `Every stay period begun by the ${filed ? (issued ? `day ${issued}` : 'day of filing') : 'simulation date'} has its days.`,
                    ),
                  pending: ['PD-148'],
                  sources: [
                    ...v.goldenVisaFirstPeriodDays.sources,
                    ...v.goldenVisaLaterPeriodDays.sources,
                  ],
                },
              ],
              notChecked: [
                L(
                  '投资金额与是否仍维持（art. 3 n.º 1 d、art. 90-A n.º 2），续期的其他条件（art. 78 n.º 2），家属许可；2023 年 10 月起停收的房产类旧案（Lei 56/2023 art. 42）',
                  'The investment amount and whether it is kept (art. 3 n.º 1 d, art. 90-A n.º 2), other renewal conditions (art. 78 n.º 2) and family members; real estate golden visas no longer accepted since October 2023 (Lei 56/2023 art. 42)',
                ),
              ],
              assumptions: [
                L(
                  '授予日按第一张黄金签证卡的生效日；第 1 年和之后每 2 年一期从授予日起按日历计（AIMA 常见问题第 24 问同样按 2 年期），截至模拟日只算实际停留，未满的期间按之后一直在葡萄牙推算达到的日期。到许可到期时已经结束的期间必须住满；续期时还没结束的一期，条例没有写要不要先住满，没住满的列为待确认。出入境当天按在葡萄牙计。条例的期间划分沿用首张 1 年的旧制，与现行首张 2 年的卡怎么对应没写（PD-148）。',
                  'The grant date is taken as the start of your first golden visa card; the first year and each later 2-year period run from it by the calendar (AIMA’s FAQ n.º 24 also uses 2-year periods). Only days up to the simulation date count as spent, and a period not yet met gets the date it would be met if you stay on. A period over by the time the permit expires must be met; the regulation does not say whether one still running at the renewal must be, so one not met by then is to be confirmed. Departure and return days count as days in Portugal. The regulation’s periods follow the old one-year first card, and how they fit today’s two-year first card is not stated (PD-148).',
                ),
                L(
                  `到期前 ${v.renewalDeadlineDays.value} 天是法律期限（art. 78 n.º 1）；最早到期前 ${v.renewalWindowDays.value} 天见条例 art. 63 n.º 16，由 DR 9/2018 第 2 条加入（PD-149）。`,
                  `${v.renewalDeadlineDays.value} days before expiry is the legal deadline (art. 78 n.º 1); the earliest date, ${v.renewalWindowDays.value} days before, is in art. 63 n.º 16 of the regulation, added by DR 9/2018 art. 2 (PD-149).`,
                ),
                projection,
              ],
              pendingDetails: ['PD-148', 'PD-149'],
            },
      );
    }
  }

  return {
    policyAsOf: pt.asOf,
    pathways,
    renewedCard: renewedCard(permits),
  };
}
