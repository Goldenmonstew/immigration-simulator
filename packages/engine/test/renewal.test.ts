import { expect, test } from 'vitest';
import {
  evaluateGreece,
  evaluateIreland,
  evaluatePortugal,
  evaluateSpain,
} from '../src';
import { horizonEnd } from '../src/pilot';

// Task 273: what the shared renewal and search helpers must survive.
const simulationDate = '2026-12-24';
const from = '2024-01-10';

test('an end no projection reaches is not renewed after', () => {
  const dates = (to?: string) =>
    [
      evaluatePortugal({
        simulationDate,
        route: 'other',
        trips: [],
        permits: [{ kind: 'temporary', from, to }],
      }),
      evaluateSpain({
        simulationDate,
        route: 'general',
        trips: [],
        permits: [{ from, to }],
      }),
      evaluateGreece({
        simulationDate,
        route: 'general',
        trips: [],
        permits: [{ kind: 'regular', from, to }],
      }),
      evaluateIreland({
        simulationDate,
        trips: [],
        stamp4Route: 'wcatt',
        permissions: [{ kind: 'stamp4', from, to }],
      }),
    ].map(({ pathways }) => pathways.map((p) => [p.status, p.earliestDate]));
  for (const to of ['9999-12-31', '9999-12-30', '2126-01-01'])
    expect(dates(to), to).toEqual(dates());
});

test('a first card years past the search, such as a mistyped one, does not lengthen it', () => {
  expect(horizonEnd(simulationDate, '2027-06-01')).toBe('2037-06-15');
  expect(horizonEnd(simulationDate, '3026-06-01')).toBe(
    horizonEnd(simulationDate),
  );
});
