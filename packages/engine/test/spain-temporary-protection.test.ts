import { expect, test } from 'vitest';
import { evaluateSpainFull } from '../src';
import type { EsEuPeriod, EsFullInput, EsResidenceFacts } from '../src';

// Task 142: Ukraine temporary protection (Decision 2022/382). SRC-541
// Instrucción sexta.2 (p8) counts it in full for national long-term
// residence; Directive 2003/109 art. 3.2.b (SRC-331) excludes it from EU
// status; nationality has no guidance (PD-435).
const residence: EsResidenceFacts = { tripDetails: [] };
const tp: EsEuPeriod = {
  from: '2021-11-01',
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
const run = (input: Partial<EsFullInput>, simulationDate = '2026-11-23') => {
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

test('temporary protection counts for L, not for E, and makes N unknown when it changes the outcome', () => {
  const [n, l, e] = run({ residence: { ...residence, periods: [tp, after] } });
  expect(row(l, 'ES-L01-PERMIT').status).toBe('MET');
  expect(row(l, 'ES-L15').status).toBe('MET');
  expect(row(e, 'ES-E01').status).toBe('NOT_MET');
  expect(row(e, 'ES-E10').status).toBe('MET');
  // Two years under the Ibero-American period: met only if protection counts.
  expect(row(n, 'ES-N01').status).toBe('UNKNOWN');
  expect(row(n, 'ES-N01-TP').pendingDetails).toEqual(['PD-435']);
  expect(n.pendingDetails).toContain('PD-435');
});

test('the same record entered as step-one permits gives the same N and L findings, and E still excludes it', () => {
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

test('nationality is assessed normally when counting temporary protection makes no difference', () => {
  const [n] = run({
    residence: {
      ...residence,
      periods: [
        { ...tp, from: '2022-03-01', to: '2023-06-30' },
        { ...after, from: '2023-07-01' },
      ],
    },
  });
  expect(row(n, 'ES-N01').status).toBe('MET');
  expect(n.checks.some((c) => c.id === 'ES-N01-TP')).toBe(false);
});

test('before the SEM 2/2026 instruction, temporary protection leaves L time unknown', () => {
  // Five years back from 2026-06-22 start on 2021-06-22.
  const periods = [{ ...tp, from: '2021-03-01' }, after];
  const [, l] = run({ residence: { ...residence, periods } }, '2026-06-21');
  expect(row(l, 'ES-L01-PERMIT').status).toBe('UNKNOWN');
  expect(row(l, 'ES-L15').status).toBe('UNKNOWN');
  expect(l.pendingDetails).toContain('PD-435');
  const [, onDay] = run({ residence: { ...residence, periods } }, '2026-06-22');
  expect(row(onDay, 'ES-L01-PERMIT').status).toBe('MET');
});

test('existing period categories keep their meaning', () => {
  const as = (kind: EsEuPeriod['kind']) =>
    run({ residence: { ...residence, periods: [{ ...tp, kind }, after] } });
  // International protection still counts for both L and E.
  const [, lp, ep] = as('protection');
  expect(row(lp, 'ES-L01-PERMIT').status).toBe('MET');
  expect(row(ep, 'ES-E01').status).not.toBe('NOT_MET');
  expect(ep.checks.some((c) => c.id === 'ES-E10')).toBe(false);
  // A temporary-only stay is still left out and makes N and L unknown.
  const [n, l, e] = as('temporary-only');
  expect(row(l, 'ES-L01-PERMIT').status).toBe('UNKNOWN');
  expect(row(n, 'ES-N01').status).toBe('UNKNOWN');
  expect(row(e, 'ES-E01').status).toBe('NOT_MET');
  expect(l.checks.some((c) => c.id === 'ES-L15')).toBe(false);
});
