import { expect, test } from 'vitest';
import { japanRevocation2027_04 } from '@uk-immigration/policy-data';
import { prEvidence } from './japan-pr-fixture';
import { evaluateJapanFull } from '../src';
import type { JpFullRequest, JpPrCommonEvidence } from '../src';

const reformId = japanRevocation2027_04.ruleSetId;
const from = japanRevocation2027_04.values.effectiveFrom.value;

const base = {
  simulationDate: '2027-04-01',
  stayStart: '2017-04-01',
  dateOfBirth: '1990-05-01',
  trips: [],
  locale: 'en',
} satisfies JpFullRequest;

function run(evidence: JpPrCommonEvidence, extra: Partial<JpFullRequest> = {}) {
  return evaluateJapanFull({
    ...base,
    permanentResidence: {
      routes: [{ route: 'general', statusStart: '2022-04-01' }],
      evidence,
    },
    ...extra,
  });
}

function reform(evidence: JpPrCommonEvidence, extra?: Partial<JpFullRequest>) {
  const column = run(evidence, extra).columns.find((c) => c.id === reformId);
  return column!.pathways[0];
}

const status = (pathway: ReturnType<typeof reform>, id: string) =>
  pathway.checks.find((c) => c.id === id)?.status;

test('the reform column repeats the filing assessment and adds the after-approval grounds (SRC-441 第22条の4第1項第8・9号)', () => {
  const result = run(prEvidence);
  expect(result.columns.map((c) => c.id)).toEqual([
    'jp.current-law-2026-11',
    reformId,
  ]);
  const [current, next] = result.columns.map((c) => c.pathways[0]);
  expect(next.id).toBe(current.id);
  expect(next.status).toBe(current.status);
  expect(next.earliestDate).toBe(current.earliestDate);
  // Every current-law check is carried over unchanged, in the same order.
  expect(next.checks.slice(0, current.checks.length)).toEqual(current.checks);
  const added = next.checks.slice(current.checks.length);
  expect(added.map((c) => [c.id, c.kind, c.status])).toEqual([
    ['jp.pr.reform-requirements', 'information', 'MET'],
    ['jp.pr.revocation-duties', 'afterApproval', 'MET'],
    ['jp.pr.revocation-public-charges', 'afterApproval', 'MET'],
    ['jp.pr.revocation-conviction', 'afterApproval', 'MET'],
    ['jp.pr.revocation-outcome', 'afterApproval', 'MET'],
  ]);
  expect(next.summary).toContain(`apply from ${from}`);
});

test('the current-law column is identical with or without the reform-only answers', () => {
  const plain = run({
    ...prEvidence,
    tax: 'unpaid',
    criminalHistory: 'custody',
  });
  const answered = run({
    ...prEvidence,
    tax: 'unpaid',
    criminalHistory: 'custody',
    unpaidReason: 'no-intent-to-pay',
    listedOffenceSentence: 'while-permanent-from-reform',
  });
  expect(answered.columns[0]).toEqual(plain.columns[0]);
  expect(answered.columns[1]).not.toEqual(plain.columns[1]);
});

test('no reform column without a permanent residence route', () => {
  const result = evaluateJapanFull({
    ...base,
    naturalisation: {
      routes: [{ route: 'general', homeMajorityAge: 18 }],
      evidence: {},
    },
  });
  expect(result.columns.map((c) => c.id)).toEqual(['jp.current-law-2026-11']);
});

test.each([
  [{ tax: 'unpaid' }, undefined, 'UNKNOWN'],
  [{ tax: 'late-paid' }, undefined, 'UNKNOWN'],
  [{ pension: 'unpaid' }, 'unavoidable', 'MET'],
  [{ publicHealthInsurance: 'unpaid' }, 'instalments-kept', 'MET'],
  [{ tax: 'unpaid' }, 'employer-withheld', 'MET'],
  [{ tax: 'unpaid' }, 'no-intent-to-pay', 'NOT_MET'],
  [{ tax: undefined }, undefined, 'UNKNOWN'],
] as const)(
  'item 8 public charges with %o and reason %s is %s (SRC-630 第2の2 p5–p7)',
  (payments, unpaidReason, expected) => {
    const pathway = reform({ ...prEvidence, ...payments, unpaidReason });
    expect(status(pathway, 'jp.pr.revocation-public-charges')).toBe(expected);
    expect(pathway.status).toBe(reform({ ...prEvidence, ...payments }).status);
  },
);

test.each([
  ['none', undefined, 'MET'],
  ['fine', undefined, 'MET'],
  ['traffic-penalty', undefined, 'MET'],
  ['other', undefined, 'UNKNOWN'],
  ['custody', undefined, 'UNKNOWN'],
  ['custody', 'not-listed', 'MET'],
  ['custody', 'before-permanent', 'MET'],
  ['custody', 'while-permanent-before-reform', 'UNKNOWN'],
  ['custody', 'while-permanent-from-reform', 'NOT_MET'],
] as const)(
  'item 9 with history %s and sentence %s is %s (SRC-441 第9号, SRC-631 Q11)',
  (criminalHistory, listedOffenceSentence, expected) => {
    const check = reform({
      ...prEvidence,
      criminalHistory,
      listedOffenceSentence,
    }).checks.find((c) => c.id === 'jp.pr.revocation-conviction')!;
    expect(check.status).toBe(expected);
    if (listedOffenceSentence === 'while-permanent-before-reform')
      expect(check.pendingDetails).toEqual(['PD-500']);
  },
);

test('a permanent resident gets a retention pathway whose unmet ground leaves conversion or revocation undetermined (SRC-441 第22条の6)', () => {
  const holder = { ...prEvidence, status: { kind: 'permanent' as const } };
  const kept = reform(holder);
  expect(kept.id).toBe('jp.pr.retention');
  expect(kept.status).toBe('MET');
  expect(kept.travelDate).toBeNull();
  expect(kept.earliestDate).toBeUndefined();

  const converted = reform({
    ...holder,
    criminalHistory: 'custody',
    listedOffenceSentence: 'while-permanent-from-reform',
  });
  expect(converted.status).toBe('NOT_MET');
  const outcome = converted.checks.find(
    (c) => c.id === 'jp.pr.revocation-outcome',
  )!;
  expect(outcome.kind).toBe('information');
  expect(outcome.status).toBe('UNKNOWN');
  expect(outcome.pendingDetails).toEqual(['PD-501']);
  expect(outcome.explanation).toContain('Long-Term Resident');

  expect(
    reform({ ...holder, residenceCardDutiesCompliant: false }).status,
  ).toBe('NOT_MET');
});

test.each(['refugee', 'complementary-protection'] as const)(
  'recognition as %s excludes the revocation grounds (SRC-441 第22条の4第1項本文)',
  (protectionRecognition) => {
    const pathway = reform({
      ...prEvidence,
      status: { kind: 'permanent' },
      protectionRecognition,
      residenceCardDutiesCompliant: false,
    });
    expect(pathway.status).toBe('MET');
    for (const id of [
      'jp.pr.revocation-duties',
      'jp.pr.revocation-public-charges',
      'jp.pr.revocation-conviction',
    ])
      expect(pathway.checks.find((c) => c.id === id)?.applicable).toBe(false);
  },
);

test('special permanent residents are outside the scheme (SRC-631 Q1)', () => {
  const pathway = reform({
    ...prEvidence,
    status: { kind: 'special-permanent' },
    residenceCardDutiesCompliant: false,
  });
  const duties = pathway.checks.find(
    (c) => c.id === 'jp.pr.revocation-duties',
  )!;
  expect(duties.applicable).toBe(false);
  expect(duties.explanation).toContain('Special permanent residents');
});

test('before the effective date the column says the rules do not apply yet', () => {
  const before = reform(prEvidence, {
    simulationDate: '2026-12-01',
    applicationDate: '2026-12-01',
  });
  expect(before.summary).toContain('they do not apply before then');
  const zh = reform(prEvidence, { locale: 'zh-CN' });
  expect(zh.summary).toContain(`${from} 起本栏的规则已经施行`);
});
