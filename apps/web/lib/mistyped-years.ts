import type { TranslationKey } from '../i18n';
import type { CountryDraft, CountryModule } from './country-module';
import { wrongYear } from './dates';

type Asked<D extends CountryDraft> = Pick<
  CountryModule<D, never>,
  'steps' | 'validateStep'
>;
type Path = readonly string[];
type Errors = Record<string, TranslationKey>;

// Every date a draft holds with such a year, and where.
function wrongDates(value: unknown, at: Path = []): [Path, string][] {
  if (typeof value === 'string') return wrongYear(value) ? [[at, value]] : [];
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, item]) =>
    wrongDates(item, [...at, key]),
  );
}

function withAnswer<T>(value: T, [key, ...rest]: Path, answer: unknown): T {
  if (key === undefined) return answer as T;
  const copy = (Array.isArray(value) ? [...value] : { ...value }) as Record<
    string,
    unknown
  >;
  copy[key] = withAnswer(copy[key], rest, answer);
  return copy as T;
}

/**
 * The dates with a clearly mistyped year that the step a draft is at asks for:
 * the field, what it holds and what to say there. The questionnaire's own
 * checks tell which field a date belongs to, by what they report when it is no
 * date at all. A hidden answer is not reported, nor is it assessed. The checks
 * never see such a year itself, which date arithmetic cannot always follow.
 */
function wrongYearsOn<D extends CountryDraft>(country: Asked<D>, draft: D) {
  const wrong = wrongDates(draft);
  if (!wrong.length) return [];
  const usual = wrong.reduce(
    (answers, [path, date]) =>
      withAnswer(answers, path, `2000${date.slice(4)}`),
    draft,
  );
  // Undefined where the checks cannot go on: a step can work with a date that
  // only an earlier one asks for, or that is never left out.
  const report = (path: Path, answer: unknown) => {
    try {
      return country.validateStep(withAnswer(usual, path, answer));
    } catch {
      return undefined;
    }
  };
  const before = country.validateStep(usual);
  return wrong.flatMap(([path, date]) => {
    // No date, sorting before and after every other: its own field reports
    // both, one it is only compared with one of them.
    const [early, late] = ['-', 'x'].map((none) => report(path, none) ?? {});
    const id = Object.keys(early).find(
      (id) => late[id] && (early[id] !== before[id] || late[id] !== before[id]),
    );
    if (id === undefined) return [];
    const mayBeBlank = [undefined, ''].some((none) => {
      const left = report(path, none);
      return left && !left[id];
    });
    const message: TranslationKey =
      date.startsWith('9999') && mayBeBlank ? 'error.yearNoEnd' : 'error.year';
    return [{ id, date, message }];
  });
}

/** What to say beside each of them on the step a draft is at. */
export const yearErrors = <D extends CountryDraft>(
  country: Asked<D>,
  draft: D,
): Errors =>
  Object.fromEntries(
    wrongYearsOn(country, draft).map(({ id, message }) => [id, message]),
  );

/**
 * The first step of a finished questionnaire that asks for one: the draft
 * reopened there, its errors, and the date and step to name elsewhere.
 */
export function mistypedYear<D extends CountryDraft>(
  country: Asked<D>,
  draft: D,
):
  | { draft: D; errors: Errors; date: string; title: TranslationKey }
  | undefined {
  if (!draft.completed || !wrongDates(draft).length) return undefined;
  for (const { title, ...at } of country.steps(draft)) {
    const reopened = { ...draft, completed: false, ...at };
    const [first] = wrongYearsOn(country, reopened);
    if (first)
      return {
        draft: reopened,
        errors: yearErrors(country, reopened),
        date: first.date,
        title,
      };
  }
  return undefined;
}
