import type {
  CountryCheck,
  CountryPathway,
  CountryResult,
  Locale,
} from '@uk-immigration/engine';
import { expect } from 'vitest';
import { figures } from '../../../packages/engine/test/helpers';

// Vitest also prints the country and baseline type from the test name.
export function expectBaseline(value: unknown) {
  expect(
    value,
    'Baseline changed. Review the difference and run pnpm baselines:update.',
  ).toMatchSnapshot();
}

// The id and status, the other statuses, dates and fee the item holds, and in
// brackets the dates and the numbers above 10 its texts state. The wording is
// left out, and with it whether a text repeats the pending-detail ids.
function line(
  id: string,
  status: string,
  item: object,
  ...texts: (string | undefined)[]
) {
  const facts = Object.entries(item)
    .filter(
      ([key, value]) =>
        key !== 'status' && /status|date|fee/i.test(key) && value !== undefined,
    )
    .sort()
    .map(
      ([key, value]) =>
        `, ${key} ${typeof value === 'string' ? value : JSON.stringify(value)}`,
    );
  const stated = figures(texts.join(' ').replace(/PD-\d+/g, ' '));
  return (
    `${id}: ${status}${facts.join('')}` +
    (stated.length ? ` [${stated.join(', ')}]` : '')
  );
}

export function checkLine(check: CountryCheck) {
  const { id, applicable, status, pendingDetails = [] } = check;
  return line(
    id,
    // The result page shows "not applicable" in place of the status.
    [applicable === false ? 'NOT_APPLICABLE' : status, ...pendingDetails].join(
      ' ',
    ),
    check,
    check.title,
    check.explanation,
  );
}

const pathwayLines = (pathway: CountryPathway) => [
  line(pathway.id, pathway.status, pathway, pathway.title, pathway.summary),
  ...pathway.checks.map((check) => `${pathway.id} / ${checkLine(check)}`),
];

/** An assessment as one line per pathway and per check, by column. */
export const assessment = ({ columns }: Pick<CountryResult, 'columns'>) =>
  Object.fromEntries(
    columns.map(({ id, pathways }) => [id, pathways.flatMap(pathwayLines)]),
  );

/** Both languages state the same statuses, dates and figures: keep one copy. */
export function bothLocales<T>(output: (locale: Locale) => T): T {
  const english = output('en');
  expect(output('zh-CN'), 'zh-CN differs from en').toEqual(english);
  return english;
}

/** Entries with the same output share one copy, stored under all their names. */
export function mergeEqual(outputs: Record<string, unknown>) {
  const merged = new Map<string, { names: string[]; output: unknown }>();
  for (const [name, output] of Object.entries(outputs)) {
    const key = JSON.stringify(output);
    const entry = merged.get(key) ?? { names: [], output };
    entry.names.push(name);
    merged.set(key, entry);
  }
  return Object.fromEntries(
    [...merged.values()].map(({ names, output }) => [names.join(', '), output]),
  );
}

/** The answers a share link carries. */
export const linkAnswers = (encoded: string) =>
  JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')).draft;
