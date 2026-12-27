import type { IncomeYear, PersonTimeline } from './types';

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
