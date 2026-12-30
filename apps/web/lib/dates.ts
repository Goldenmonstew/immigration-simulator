// Date helpers shared by every questionnaire. They import nothing, so country
// drafts and questionnaire machines can use them without the UK questionnaire
// and its dictionaries.

export function today(): string {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function validDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}

// The last date with a four-digit year, the only years validDate accepts.
// Date inputs take it as max: some browsers otherwise let the year run longer.
export const MAX_DATE = '9999-12-31';

// A date, month or time with a year that is clearly mistyped, or stands for
// something else, as 9999 does for "no end". Nobody living was born before
// 1900, no question is about anyone further back, and no permission or plan
// reaches past 2100.
export const wrongYear = (date?: string) =>
  !!date && /^\d{4}-/.test(date) && (date < '1900' || date >= '2101');

/** Typed to the end, with a year that can be right: a day to work with. */
export const enteredDate = (value: string) =>
  validDate(value) && !wrongYear(value);
