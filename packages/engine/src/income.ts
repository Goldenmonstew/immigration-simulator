import { taxYearOf, taxYearsBefore } from './dates';
import type { IncomeYear, IsoDate, PersonTimeline } from './types';

/**
 * The income of a tax year. What was not entered is taken as a comparison
 * assumes it, if it does (`assumed`, contracts §24).
 */
export function incomeOf(
  { incomeYears }: PersonTimeline,
  taxYear: string,
): IncomeYear | undefined {
  const row = incomeYears.find((year) => year.taxYear === taxYear);
  return row?.assumed
    ? {
        taxYear,
        earnings: row.earnings ?? row.assumed.earnings,
        partnerEarnings: row.partnerEarnings ?? row.assumed.partnerEarnings,
      }
    : row;
}

/**
 * `person` as a filing on a later `date` reads their income: the tax years not
 * over on `from`, left blank, are taken as the last one that was, where that
 * one is filled in (contracts §24).
 */
export function withIncomeCarried(
  person: PersonTimeline,
  from: IsoDate,
  date: IsoDate,
): PersonTimeline {
  const assumed = incomeOf(person, taxYearsBefore(from, 1)[0]);
  const [first, last] = [from, date].map((day) =>
    Number(taxYearOf(day).slice(0, 4)),
  );
  if (last <= first || !hasIncome(assumed)) return person;
  const later = taxYearsBefore(date, last - first);
  const known = person.incomeYears.filter(
    (row) => !later.includes(row.taxYear) || hasIncome(row),
  );
  return {
    ...person,
    incomeYears: [
      ...known,
      ...later
        .filter((taxYear) => !known.some((row) => row.taxYear === taxYear))
        .map((taxYear) => ({ taxYear, assumed })),
    ],
  };
}

const hasIncome = (income: IncomeYear | undefined): income is IncomeYear =>
  income?.earnings !== undefined || income?.partnerEarnings !== undefined;
