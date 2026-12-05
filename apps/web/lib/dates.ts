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
