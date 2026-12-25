import { describe, expect, test } from 'vitest';
import {
  evaluateGreece,
  evaluateIreland,
  evaluateMalaysiaFull,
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

describe('a card already replaced is not renewed once the newer one has ended', () => {
  const old = { from: '2024-03-01', to: '2028-02-29' };
  const newer = { from: '2025-03-01', to: '2026-10-31' };
  const record = { simulationDate, trips: [] };

  test.each([
    [
      'Portugal',
      evaluatePortugal({
        ...record,
        route: 'other',
        permits: [
          { kind: 'temporary', ...old },
          { kind: 'golden-visa', ...newer },
        ],
      }).pathways[1],
    ],
    [
      'Spain',
      evaluateSpain({ ...record, route: 'general', permits: [old, newer] })
        .pathways[0],
    ],
    [
      'Greece',
      evaluateGreece({
        ...record,
        route: 'general',
        permits: [
          { kind: 'regular', ...old },
          { kind: 'investor', ...newer },
        ],
      }).pathways[0],
    ],
    [
      'Ireland',
      evaluateIreland({
        ...record,
        stamp4Route: 'none',
        permissions: [
          { kind: 'stamp4', ...old },
          { kind: 'stamp1', ...newer },
        ],
      }).pathways[0],
    ],
  ])('%s', (_, path) => {
    expect(path).toMatchObject({ status: 'NOT_MET', earliestDate: undefined });
    expect(path.assumptions.join()).not.toContain('卡面到期日');
  });

  test('Malaysia', () => {
    const passes = (to: string) =>
      evaluateMalaysiaFull({
        ...record,
        pathways: ['my.cit.naturalisation'],
        dateOfBirth: '1980-01-01',
        citizenship: { permanentResidentSince: null },
        passes: [
          { kind: 'employment', from: '2020-06-01', to: '2028-05-31' },
          { kind: 'dependant', from: newer.from, to },
        ],
      }).columns[0].pathways[0].timeStatus;
    expect(passes(newer.to)).toBe('NOT_MET');
    // Still running, it is the one renewed.
    expect(passes('2027-02-28')).toBe('UNKNOWN');
  });
});
