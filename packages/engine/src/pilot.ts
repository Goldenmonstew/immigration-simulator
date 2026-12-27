import type { SourceRef } from '@uk-immigration/policy-data';
import { addDays, addMonths, addYears, daysBetween } from './dates';
import type { Lang } from './rule';
import type { IsoDate } from './types';

// Shared shapes and day counting for the country pilots (phase 17 on):
// each pilot works out the dates other countries' rules fix by time alone.

export type PilotStatus =
  'MET' | 'FUTURE' | 'NOT_MET' | 'UNKNOWN' | 'NOT_APPLICABLE';

/** One requirement checked on the simulation date. */
export interface PilotCheck {
  text: string;
  /** Absent = cannot tell from the answers. */
  met?: boolean;
  sources: SourceRef[];
}

export interface PilotPathway<Id extends string = string> {
  id: Id;
  title: string;
  status: PilotStatus;
  /** MET: the simulation date; FUTURE: the first later date all checks pass. */
  earliestDate?: IsoDate;
  summary: string;
  checks: PilotCheck[];
  /** Requirements this pilot does not check. */
  notChecked: string[];
  assumptions: string[];
  pendingDetails?: string[];
}

export interface PilotResult<Id extends string = string> {
  policyAsOf: IsoDate;
  pathways: PilotPathway<Id>[];
}

// Engine search limits for projected dates, not policy numbers. A period as
// long as the search itself is met on the anniversary or a little later: the
// next day, or the next open one after the year-end closures.
export const HORIZON_YEARS = 10;
const HORIZON_MARGIN_DAYS = 14;

/**
 * The last day searched: that long after `on`, or after `start` when the time
 * to count only starts then (task 273). A start past the search itself, such
 * as a mistyped year, does not lengthen it.
 */
export const horizonEnd = (on: IsoDate, start = on) => {
  const end = addYears(on, HORIZON_YEARS);
  return addDays(
    start > on && start <= end ? addYears(start, HORIZON_YEARS) : end,
    HORIZON_MARGIN_DAYS,
  );
};

/** A permit or card with its dates; without `to` it is renewed on time. */
export interface DatedTitle {
  from: IsoDate;
  to?: IsoDate;
  /** A renewal added by withRenewal, never one that was entered. */
  assumed?: true;
}

/** The start of the first of `titles` still running on `on` or starting later. */
export const firstStart = (titles: readonly DatedTitle[], on: IsoDate) =>
  titles
    .filter((t) => !t.to || t.to >= on)
    .map((t) => t.from)
    .sort()
    .at(0);

/**
 * The last card entered, if it is still running on `on` or starts later. The
 * date on it is when to renew, not when the stay ends, so projections take it
 * as renewed on time (task 273). A newer card replaces the ones before it,
 * whatever date they show: once it has ended, none of them is renewed instead.
 * `renewable` is false for a title the law does not renew or caps, and
 * undefined for a row that is no title and replaces none. An end no projection
 * reaches, such as 9999-12-31 for none at all, needs no renewal.
 */
export function cardToRenew<T extends DatedTitle>(
  titles: readonly T[],
  on: IsoDate,
  renewable: (title: T) => boolean | undefined,
) {
  const last = titles
    .filter((t) => renewable(t) !== undefined)
    .reduce<T | undefined>(
      (a, b) =>
        !a || b.from > a.from || (b.from === a.from && (!b.to || b.to > a.to!))
          ? b
          : a,
      undefined,
    );
  return last?.to &&
    last.to >= on &&
    last.to < addYears(on, 2 * HORIZON_YEARS) &&
    renewable(last)
    ? (last as T & { to: IsoDate })
    : undefined;
}

/** `titles`, with the renewal of that card added as the next one. */
export function withRenewal<T extends DatedTitle>(
  titles: T[],
  on: IsoDate,
  renewable: (title: T) => boolean | undefined,
): T[] {
  const card = cardToRenew(titles, on, renewable);
  return card
    ? [
        ...titles,
        { ...card, from: addDays(card.to, 1), to: undefined, assumed: true },
      ]
    : titles;
}

/** What a projection assumes after the date on that card. */
export const renewedAfter = (L: Lang, expiry: IsoDate) =>
  L(
    `最后一张许可的卡面到期日（${expiry}）之后当作按时续期来推算。`,
    ` After the date on the last card (${expiry}), it is taken as renewed on time.`,
  );

/** A card that projections take as renewed on time. */
export interface RenewedCard {
  /** The date on it. */
  to: IsoDate;
  /** The last day they take it as renewed to; absent, there is none. */
  until?: IsoDate;
}

/** The card that withRenewal added a renewal of, if it did. */
export function renewedCard(
  titles: readonly DatedTitle[],
): RenewedCard | undefined {
  const renewal = titles.find((t) => t.assumed);
  return (
    renewal && {
      to: addDays(renewal.from, -1),
      ...(renewal.to && { until: renewal.to }),
    }
  );
}

/** The same for a result: each date once, and no field when there is none. */
export function renewedCards(cards: Iterable<RenewedCard | undefined>): {
  renewedCards?: RenewedCard[];
} {
  const byDate = new Map<IsoDate, RenewedCard>();
  for (const card of cards) if (card) byDate.set(card.to, card);
  return byDate.size ? { renewedCards: [...byDate.values()] } : {};
}

/** renewedAfter for titles that withRenewal may have added to. */
export function renewalNote(L: Lang, titles: readonly DatedTitle[]) {
  const card = renewedCard(titles);
  return card ? renewedAfter(L, card.to) : '';
}

/**
 * What stands in the way of renewing a golden visa, whose renewal is checked
 * on its own (task 273).
 */
export interface GoldenVisaBar {
  /** The date on the card. */
  expiry: IsoDate;
  /**
   * What can no longer be put right, so that projections end with the card:
   * the days to spend in the country, or an investment given up. Absent, a
   * condition is not met yet and they still take the card as renewed.
   */
  lost?: 'stays' | 'investment';
}

/** What projections make of a golden visa taken as renewed, or lost. */
export const goldenVisaNote = (L: Lang, bar?: GoldenVisaBar) =>
  !bar
    ? L(
        '这以黄金签证续期获准为前提。',
        ' This depends on the renewal of the golden visa being granted.',
      )
    : bar.lost === 'stays'
      ? L(
          `按录入的出境，黄金签证的最低停留天数到卡面到期日（${bar.expiry}）已补不够，续期无望，只算到那天。`,
          ` With the trips entered, the minimum stays for the golden visa can no longer be met by the date on the card (${bar.expiry}), so it is not taken as renewed and counts only to that date.`,
        )
      : bar.lost
        ? L(
            `黄金签证的投资没有维持，续期无望，只算到卡面到期日（${bar.expiry}）。`,
            ` The golden visa’s investment has not been kept, so the card is not taken as renewed and counts only to the date on it (${bar.expiry}).`,
          )
        : L(
            '黄金签证的续期现在还有条件没满足，这个日期以续期获准为前提。',
            ' Some conditions for renewing the golden visa are not met yet, so this date depends on the renewal being granted.',
          );

/**
 * The `n`th anniversary of `d`; from 29 February, 1 March in a year
 * without one.
 */
export const afterYears = (d: IsoDate, n: number) => {
  const date = addYears(d, n);
  return date.slice(5) === d.slice(5) ? date : addDays(date, 1);
};

/** Daily flags from `start` with prefix sums, for window counts. */
export class Days {
  readonly count: number;
  constructor(
    readonly start: IsoDate,
    end: IsoDate,
  ) {
    this.count = daysBetween(start, end) + 1;
  }
  index(d: IsoDate): number {
    return daysBetween(this.start, d);
  }
  date(i: number): IsoDate {
    return addDays(this.start, i);
  }
  /** Prefix sums of `flag` over every day. */
  sums(flag: (i: number) => boolean): number[] {
    const sums = [0];
    for (let i = 0; i < this.count; i++) sums.push(sums[i] + (flag(i) ? 1 : 0));
    return sums;
  }
  /** Days flagged in [from, to], both inclusive. */
  total(sums: number[], from: IsoDate, to: IsoDate): number {
    const a = Math.max(0, this.index(from));
    const b = Math.min(this.count - 1, this.index(to));
    return a > b ? 0 : sums[b + 1] - sums[a];
  }
  /** Flag each day of [from, to] (to absent = to the end). */
  mark(flags: boolean[], from: IsoDate, to?: IsoDate): void {
    const a = Math.max(0, this.index(from));
    const b = Math.min(this.count - 1, to ? this.index(to) : this.count - 1);
    for (let i = a; i <= b; i++) flags[i] = true;
  }
}

/**
 * Fewest and most days `n` consecutive calendar months can span, over two
 * years that include a leap year.
 */
export function monthSpan(n: number): [number, number] {
  const spans = Array.from({ length: 24 }, (_, m) => {
    const start = addMonths('2023-01-01', m);
    return daysBetween(start, addMonths(start, n));
  });
  return [Math.min(...spans), Math.max(...spans)];
}
