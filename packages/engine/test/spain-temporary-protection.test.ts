import { expect, test } from 'vitest';
import { evaluateSpainFull } from '../src';
import type { EsEuPeriod, EsFullInput, EsResidenceFacts } from '../src';

// Task 142: Ukraine temporary protection (Decision 2022/382, in force
// 2022-03-04 and extended to 2028-03-04, SRC-542). SRC-541 Instrucción
// sexta.2 (p8) counts it in full for national long-term residence;
// for EU status, Directive 2003/109 art. 3.2.b (SRC-331) excludes people still
// holding it at filing, and past periods after a change of status are
// unconfirmed; nationality has no guidance (PD-435).
const residence: EsResidenceFacts = { tripDetails: [] };
const tp: EsEuPeriod = {
  from: '2022-04-01',
  to: '2025-06-30',
  territory: 'spain',
  kind: 'temporary-protection',
};
const after: EsEuPeriod = {
  from: '2025-07-01',
  territory: 'spain',
  kind: 'residence',
};
const ids = ['ES-NATIONALITY', 'ES-LONG-TERM', 'ES-LONG-TERM-EU'];
const run = (input: Partial<EsFullInput>, simulationDate = '2027-04-02') => {
  const paths = evaluateSpainFull({
    simulationDate,
    targets: ['N', 'L', 'E'],
    route: 'ibero',
    ...input,
  }).columns[0].pathways;
  return ids.map((id) => paths.find((p) => p.id === id)!);
};
const row = (
  p: ReturnType<typeof run>[number],
  id: string,
): { status?: string; pendingDetails?: string[] } =>
  p.checks.find((c) => c.id === id) ?? {};
const has = (p: ReturnType<typeof run>[number], id: string) =>
  p.checks.some((c) => c.id === id);

test('temporary protection counts for L, leaves past periods for E unconfirmed, and makes N unknown when it changes the outcome', () => {
  const [n, l, e] = run({ residence: { ...residence, periods: [tp, after] } });
  expect(row(l, 'ES-L01-PERMIT').status).toBe('MET');
  expect(row(l, 'ES-L15').status).toBe('MET');
  // Whether past protection counts for EU status changes the outcome here (review142-2).
  expect(row(e, 'ES-E01').status).toBe('UNKNOWN');
  expect(row(e, 'ES-E11').pendingDetails).toEqual(['PD-435']);
  expect(row(e, 'ES-E10').status).toBe('MET');
  // Two years under the Ibero-American period: met only if protection counts.
  expect(row(n, 'ES-N01').status).toBe('UNKNOWN');
  expect(row(n, 'ES-N01-TP').pendingDetails).toEqual(['PD-435']);
  expect(n.pendingDetails).toContain('PD-435');
});

test('the same record entered as step-one permits gives the same findings', () => {
  const periods = run({ residence: { ...residence, periods: [tp, after] } });
  const permits = run({
    permits: [
      { from: tp.from, to: tp.to, temporaryProtection: true },
      { from: after.from },
    ],
    trips: [],
    residence,
  });
  for (const [i, id] of [
    [0, 'ES-N01'],
    [0, 'ES-N01-TP'],
    [1, 'ES-L01-PERMIT'],
    [1, 'ES-L15'],
    [2, 'ES-E01'],
    [2, 'ES-E10'],
  ] as const)
    expect(row(permits[i], id).status, id).toBe(row(periods[i], id).status);
});

// review142-1 item 1: a mark in either record applies to all three routes.
test('a temporary protection mark in only one of the two records applies to N, L and E (review142-1)', () => {
  const plain = { from: '2022-04-01', to: '2025-05-31' };
  const later = { from: '2025-06-01' };
  const spain = (kind: EsEuPeriod['kind'], p: typeof plain | typeof later) =>
    ({ ...p, territory: 'spain', kind }) as EsEuPeriod;
  // Marked only in the step-one permits: E treats the span as protection.
  const [, , e] = run({
    permits: [{ ...plain, temporaryProtection: true }, later],
    trips: [],
    residence: {
      ...residence,
      periods: [spain('residence', plain), spain('residence', later)],
    },
  });
  expect(row(e, 'ES-E01').status).toBe('UNKNOWN');
  expect(has(e, 'ES-E11')).toBe(true);
  expect(row(e, 'ES-E10').status).toBe('MET');
  // Marked only in the EU period list: N must not treat it as ordinary residence.
  const [n, l] = run({
    permits: [plain, later],
    trips: [],
    residence: {
      ...residence,
      periods: [
        spain('temporary-protection', plain),
        spain('residence', later),
      ],
    },
  });
  expect(row(n, 'ES-N01').status).toBe('UNKNOWN');
  expect(has(n, 'ES-N01-TP')).toBe(true);
  expect(row(l, 'ES-L15').status).toBe('MET');
});

test('conflicting classifications of the same span are unconfirmed on every route (review142-1)', () => {
  const span = { from: '2022-04-01', to: '2025-05-31' };
  const paths = run({
    permits: [{ ...span, temporaryProtection: true }, { from: '2025-06-01' }],
    trips: [],
    residence: {
      ...residence,
      periods: [
        { ...span, territory: 'spain', kind: 'study' },
        { from: '2025-06-01', territory: 'spain', kind: 'residence' },
      ],
    },
  });
  for (const p of paths) {
    expect(row(p, 'ES-TP-RECORDS').status, p.id).toBe('UNKNOWN');
    expect(p.status, p.id).not.toBe('MET');
    expect(p.pendingDetails, p.id).toContain('PD-435');
  }
});

// review142-1 item 2: Directive 2003/109 art. 3.2.b looks at the basis of stay at filing.
test('a person holding temporary protection on the filing day does not qualify for E (review142-1)', () => {
  const periods: EsEuPeriod[] = [
    {
      from: '2021-01-01',
      to: '2026-05-31',
      territory: 'spain',
      kind: 'residence',
    },
    { from: '2026-06-01', territory: 'spain', kind: 'temporary-protection' },
  ];
  const [, , e] = run({ residence: { ...residence, periods } }, '2026-06-15');
  expect(row(e, 'ES-E10').status).toBe('NOT_MET');
  expect(e.status).toBe('NOT_MET');
});

// review142-1 item 3: the instruction date is not a hard cut-off.
test('before SEM 2/2026, temporary protection is unknown only where counting it changes L (review142-1)', () => {
  // Ordinary residence completes five years before a future protection period.
  const [, l] = run(
    {
      permits: [
        { from: '2020-01-01', to: '2026-06-30' },
        { from: '2026-07-01', temporaryProtection: true },
      ],
      trips: [],
      residence,
    },
    '2026-06-21',
  );
  const [, plain] = run(
    { permits: [{ from: '2020-01-01' }], trips: [], residence },
    '2026-06-21',
  );
  expect(row(l, 'ES-L01-PERMIT').status).toBe('MET');
  expect(row(l, 'ES-L15').status).toBe('MET');
  expect(row(l, 'ES-L11')).toEqual(row(plain, 'ES-L11'));
  // Here the five years depend on the protection period.
  const record = {
    permits: [
      { from: '2021-06-01', to: '2022-03-31' },
      { from: '2022-04-01', to: '2025-06-30', temporaryProtection: true },
      { from: '2025-07-01' },
    ],
    trips: [],
    residence,
  };
  const [, before] = run(record, '2026-06-21');
  expect(row(before, 'ES-L01-PERMIT').status).toBe('UNKNOWN');
  expect(row(before, 'ES-L15').status).toBe('UNKNOWN');
  expect(before.pendingDetails).toContain('PD-435');
  const [, onDay] = run(record, '2026-06-22');
  expect(row(onDay, 'ES-L01-PERMIT').status).toBe('MET');
});

// review142-1 item 4: only the span the Council decision covers is temporary protection.
test('temporary protection before Decision 2022/382 took effect does not count (review142-1)', () => {
  const [, l] = run(
    {
      residence: {
        ...residence,
        periods: [{ ...tp, from: '2021-06-01' }, after],
      },
    },
    '2026-07-03',
  );
  expect(row(l, 'ES-L01-PERMIT').status).toBe('NOT_MET');
});

test('a candidate date relying on protection beyond the published 2028-03-04 extension is unknown (review142-1)', () => {
  const [, l] = run(
    {
      permits: [{ from: '2023-09-01', temporaryProtection: true }],
      trips: [],
      residence,
    },
    '2026-11-23',
  );
  expect(l.pathwayCompletionDate).toBeUndefined();
  expect(l.status).toBe('UNKNOWN');
  expect(row(l, 'ES-L15').status).toBe('UNKNOWN');
});

// review142-1 risk: another failed condition must not hide the dispute.
test('the protection dispute is shown even when another condition already fails nationality (review142-1)', () => {
  const [n] = run(
    {
      permits: [
        { from: tp.from, to: tp.to, temporaryProtection: true },
        { from: after.from },
      ],
      trips: [{ departed: '2026-01-10', returned: '2026-01-20' }],
      residence,
      nationality: { integrationDecision: false },
    },
    '2026-11-23',
  );
  expect(n.status).toBe('NOT_MET');
  expect(has(n, 'ES-N01-TP')).toBe(true);
});

test('a permit followed by protection is not taken as renewed, however the protection is read (task 273)', () => {
  const permits = [{ from: '2025-07-01', to: '2027-06-30' }];
  const last = (rows: EsFullInput['permits']) =>
    run({ permits: rows, trips: [], residence }, '2026-12-24').map((p) =>
      p.assumptions.join(),
    );
  for (const text of last(permits)) expect(text).toContain('2027-06-30');
  for (const text of last([
    ...permits,
    { from: '2027-07-01', temporaryProtection: true },
  ]))
    expect(text).not.toContain('2027-06-30');
});

test('nationality is assessed normally when counting temporary protection makes no difference', () => {
  const [n] = run(
    {
      residence: {
        ...residence,
        periods: [
          { ...tp, from: '2022-03-04', to: '2023-06-30' },
          { ...after, from: '2023-07-01' },
        ],
      },
    },
    '2026-11-23',
  );
  expect(row(n, 'ES-N01').status).toBe('MET');
  expect(has(n, 'ES-N01-TP')).toBe(false);
});

test('existing period categories keep their meaning', () => {
  const as = (kind: EsEuPeriod['kind']) =>
    run(
      {
        residence: {
          ...residence,
          periods: [{ ...tp, from: '2021-11-01', kind }, after],
        },
      },
      '2026-11-23',
    );
  // International protection still counts for both L and E.
  const [, lp, ep] = as('protection');
  expect(row(lp, 'ES-L01-PERMIT').status).toBe('MET');
  expect(row(ep, 'ES-E01').status).not.toBe('NOT_MET');
  expect(has(ep, 'ES-E10')).toBe(false);
  // A temporary-only stay is still left out and makes N and L unknown.
  const [n, l, e] = as('temporary-only');
  expect(row(l, 'ES-L01-PERMIT').status).toBe('UNKNOWN');
  expect(row(n, 'ES-N01').status).toBe('UNKNOWN');
  expect(row(e, 'ES-E01').status).toBe('NOT_MET');
  expect(has(l, 'ES-L15')).toBe(false);
});

// review142-2: one day-by-day protection timeline from both records.
const ordinary: EsEuPeriod = {
  from: '2021-01-01',
  to: '2026-05-31',
  territory: 'spain',
  kind: 'residence',
};
test('protection entered only in the permit list reaches E on the filing day (review142-2)', () => {
  const [, , e] = run(
    {
      permits: [
        { from: ordinary.from, to: ordinary.to },
        { from: '2026-06-01', temporaryProtection: true },
      ],
      trips: [],
      residence: { ...residence, periods: [ordinary] },
    },
    '2026-06-15',
  );
  expect(row(e, 'ES-E10').status).toBe('NOT_MET');
  expect(e.status).toBe('NOT_MET');
});

test('protection entered only in the EU history reaches N and L (review142-2)', () => {
  const [, l] = run({
    permits: [{ from: '2025-06-01' }],
    trips: [],
    residence: {
      ...residence,
      periods: [
        { ...tp, to: '2025-05-31' },
        { from: '2025-06-01', territory: 'spain', kind: 'residence' },
      ],
    },
  });
  expect(row(l, 'ES-L01-PERMIT').status).toBe('MET');
  // Met on the simulation date, not pushed to 2030 by a missing protection span.
  expect(l.pathwayCompletionDate).toBe('2027-04-02');
  expect(row(l, 'ES-L15').status).toBe('MET');
});

test('after the published extension, E reads the same timeline whichever record holds it (review142-2)', () => {
  const permits = [{ from: tp.from, temporaryProtection: true }];
  const periods: EsEuPeriod[] = [
    { from: tp.from, territory: 'spain', kind: 'temporary-protection' },
  ];
  const only = run({ permits, trips: [], residence }, '2028-03-05');
  const both = run(
    { permits, trips: [], residence: { ...residence, periods } },
    '2028-03-05',
  );
  expect(row(only[2], 'ES-E10').status).toBe('UNKNOWN');
  expect(row(both[2], 'ES-E10').status).toBe('UNKNOWN');
});

test('a classification conflict on the filing day leaves E10 unconfirmed (review142-2)', () => {
  const [, , e] = run(
    {
      permits: [
        { from: ordinary.from, to: ordinary.to },
        { from: '2026-06-01', temporaryProtection: false },
      ],
      trips: [],
      residence: {
        ...residence,
        periods: [
          ordinary,
          {
            from: '2026-06-01',
            territory: 'spain',
            kind: 'temporary-protection',
          },
        ],
      },
    },
    '2026-06-15',
  );
  expect(row(e, 'ES-TP-RECORDS').status).toBe('UNKNOWN');
  expect(row(e, 'ES-E10').status).toBe('UNKNOWN');
  expect(e.status).not.toBe('NOT_MET');
});

test('before an extension is published, candidate dates use the period then in force (review142-2)', () => {
  // On 2026-07-15 only Decision 2025/1460 (to 2027-03-04) was published.
  const [, l] = run(
    {
      permits: [{ from: '2022-04-01', temporaryProtection: true }],
      trips: [],
      residence,
    },
    '2026-07-15',
  );
  expect(l.pathwayCompletionDate).toBeUndefined();
  expect(row(l, 'ES-L15').status).toBe('UNKNOWN');
});

test('past protection makes E unknown only when counting it changes the result (review142-2)', () => {
  // Five ordinary years alone: counting earlier protection does not matter.
  const [, , e] = run({
    residence: {
      ...residence,
      periods: [
        {
          from: '2022-03-04',
          to: '2022-03-31',
          territory: 'spain',
          kind: 'temporary-protection',
        },
        { from: '2022-04-01', territory: 'spain', kind: 'residence' },
      ],
    },
  });
  expect(row(e, 'ES-E01').status).not.toBe('UNKNOWN');
  expect(has(e, 'ES-E11')).toBe(false);
});

// review142-3: simulation dates before Decision 2022/382 existed.
test('a simulation before 2022-03-04 without protection records evaluates as before (review142-3)', () => {
  const [n, l, e] = run(
    { permits: [{ from: '2015-01-01' }], trips: [], residence },
    '2021-06-15',
  );
  expect(row(n, 'ES-N01').status).toBe('MET');
  // Applications before RD 1155/2024 took effect stay a transition check, as on main.
  expect(l.checks.map((c) => c.id)).toEqual(['ES-TRANSITION']);
  expect(e.checks.map((c) => c.id)).toEqual(['ES-TRANSITION']);
});

test('a simulation before 2022-03-04 ignores protection marks entered for later dates (review142-3)', () => {
  const [n] = run(
    {
      permits: [
        { from: '2015-01-01', to: '2022-03-31' },
        { from: '2022-04-01', temporaryProtection: true },
      ],
      trips: [],
      residence,
    },
    '2021-06-15',
  );
  expect(row(n, 'ES-N01').status).toBe('MET');
  expect(has(n, 'ES-N01-TP')).toBe(false);
});

// review142-3 risk 2: ES-E11 is about past protection after a change of status.
test('ES-E11 is not shown when protection is still held on the filing day (review142-3)', () => {
  const [, , e] = run({
    permits: [{ from: '2022-04-01', temporaryProtection: true }],
    trips: [],
    residence,
  });
  expect(row(e, 'ES-E10').status).toBe('NOT_MET');
  expect(has(e, 'ES-E11')).toBe(false);
});
