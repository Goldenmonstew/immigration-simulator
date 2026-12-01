import { expect, test } from 'vitest';
import {
  japanFull2026_11,
  japanRevocation2027_04,
} from '@uk-immigration/policy-data';
import { prEvidence } from './japan-pr-fixture';
import {
  evaluateJapanFull,
  japanRevocationAnswersAsOf,
  japanRevocationEvidenceKeys,
} from '../src';
import type { JpFullRequest, JpPrCommonEvidence } from '../src';

const reformId = japanRevocation2027_04.ruleSetId;
const from = japanRevocation2027_04.values.effectiveFrom.value;
const holder = {
  ...prEvidence,
  status: { kind: 'permanent' },
  revocationDuties: 'no-applicable-breach',
  otherPublicChargeIssues: 'none',
} satisfies JpPrCommonEvidence;

const base = {
  simulationDate: '2027-04-01',
  stayStart: '2017-04-01',
  dateOfBirth: '1990-05-01',
  trips: [],
  locale: 'en',
} satisfies JpFullRequest;

function request(
  evidence: JpPrCommonEvidence,
  extra: Partial<JpFullRequest> = {},
) {
  return {
    ...base,
    permanentResidence: {
      routes: [{ route: 'general', statusStart: '2022-04-01' }],
      evidence,
    },
    ...extra,
  } satisfies JpFullRequest;
}

const run = (evidence: JpPrCommonEvidence, extra?: Partial<JpFullRequest>) =>
  evaluateJapanFull(request(evidence, extra));

function reform(evidence: JpPrCommonEvidence, extra?: Partial<JpFullRequest>) {
  const column = run(evidence, extra).columns.find((c) => c.id === reformId);
  return column!.pathways[0];
}

const condition = (pathway: ReturnType<typeof reform>, id: string) =>
  pathway.checks.find((c) => c.id === `jp.pr.${id}`)!;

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
    ['jp.pr.revocation-duties', 'afterApproval', 'UNKNOWN'],
    ['jp.pr.revocation-public-charges', 'afterApproval', 'UNKNOWN'],
    ['jp.pr.revocation-conviction', 'afterApproval', 'MET'],
    ['jp.pr.revocation-outcome', 'afterApproval', 'UNKNOWN'],
  ]);
  expect(next.summary).toContain(`apply from ${from}`);
  expect(next.summary).toContain(
    'The filing date does not establish the grant date.',
  );
  expect(next.pendingDetails).toContain('PD-505');
});

test('the current-law column is identical with or without the reform-only answers', () => {
  const plain = run({
    ...holder,
    tax: 'unpaid',
    criminalHistory: 'custody',
  });
  const answered = run({
    ...holder,
    tax: 'unpaid',
    criminalHistory: 'custody',
    unpaidReason: 'no-intent-to-pay',
    listedOffenceSentence: 'while-permanent-from-reform',
    revocationEvidenceOn: { listedOffenceSentence: from },
  });
  expect(answered.columns[0]).toEqual(plain.columns[0]);
  expect(answered.columns[1]).not.toEqual(plain.columns[1]);
});

test.each([
  [
    'en',
    'The currently known record shows no item 9 ground. After a grant, the assessment depends on the facts during permanent residence at that time.',
  ],
  ['zh-CN', '当前已知记录未显示第9号事由。获批后按届时持永住期间的事实判断。'],
] as const)(
  'item 9 for an applicant with no criminal record is limited to what is known in %s (SRC-630 第2の3, SRC-631 Q11)',
  (locale, explanation) => {
    const check = condition(
      reform({ ...prEvidence, criminalHistory: 'none' }, { locale }),
      'revocation-conviction',
    );
    expect(check).toMatchObject({
      kind: 'afterApproval',
      status: 'MET',
      explanation: expect.stringContaining(explanation),
    });
  },
);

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

test('the current-law-only evaluation keeps the current policy check date and full column', () => {
  const req = request(prEvidence);
  expect(evaluateJapanFull(req, undefined, { currentLawOnly: true })).toEqual({
    policyAsOf: japanFull2026_11.asOf,
    columns: [evaluateJapanFull(req).columns[0]],
  });
});

test.each([
  [{ tax: 'unpaid' }, undefined, 'UNKNOWN'],
  [{ tax: 'late-paid' }, undefined, 'UNKNOWN'],
  [{ pension: 'unpaid' }, 'unavoidable', 'MET'],
  [{ publicHealthInsurance: 'unpaid' }, 'instalments-kept', 'MET'],
  [{ tax: 'unpaid' }, 'livelihood-protection-equivalent', 'MET'],
  [{ tax: 'unpaid' }, 'employer-withheld', 'MET'],
  [{ tax: 'unpaid' }, 'no-intent-to-pay', 'UNKNOWN'],
  [{ tax: 'late-paid' }, 'resolved-before-permanent', 'MET'],
  [{ tax: undefined, pension: 'unpaid' }, 'instalments-kept', 'UNKNOWN'],
  [{ tax: undefined }, undefined, 'UNKNOWN'],
] as const)(
  'item 8 public charges with %o and reason %s is %s (SRC-630 第2の2 p5–p7)',
  (payments, unpaidReason, expected) => {
    const item = condition(
      reform({ ...holder, ...payments, unpaidReason }),
      'revocation-public-charges',
    );
    expect(item.status).toBe(expected);
    if (expected === 'UNKNOWN') expect(item.pendingDetails).toEqual(['PD-504']);
  },
);

test.each([undefined, 'reported'] as const)(
  'on-time personal payments do not settle item 8 when other obligations are %s (SRC-630 第2の2(1))',
  (otherPublicChargeIssues) => {
    const item = condition(
      reform({ ...holder, otherPublicChargeIssues }),
      'revocation-public-charges',
    );
    expect(item).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-504'],
    });
    expect(item.explanation).toContain(
      'knowingly failing to make a required filing',
    );
    expect(item.explanation).toContain(
      'a company the person effectively runs or manages',
    );
  },
);

test('pre-grant arrears or duty failures do not establish an after-grant ground (SRC-630 第2の1、第2の2 注2)', () => {
  const pathway = reform({
    ...prEvidence,
    residenceCardDutiesCompliant: false,
    tax: 'unpaid',
    unpaidReason: 'no-intent-to-pay',
  });
  for (const id of ['revocation-duties', 'revocation-public-charges'])
    expect(condition(pathway, id)).toMatchObject({
      kind: 'afterApproval',
      status: 'UNKNOWN',
      pendingDetails: ['PD-505'],
    });
});

test.each([
  [false, undefined, 'UNKNOWN', ['PD-503']],
  [true, undefined, 'UNKNOWN', ['PD-503']],
  [false, 'no-applicable-breach', 'MET', undefined],
  [false, 'ended-before-reform', 'UNKNOWN', ['PD-502']],
  [false, 'confirmed-from-reform', 'NOT_MET', undefined],
] as const)(
  'item 8 duties with old answer %s and scoped finding %s (SRC-441 第23条; SRC-630 第2の1)',
  (
    residenceCardDutiesCompliant,
    revocationDuties,
    expected,
    pendingDetails,
  ) => {
    const item = condition(
      reform({ ...holder, residenceCardDutiesCompliant, revocationDuties }),
      'revocation-duties',
    );
    expect(item.status).toBe(expected);
    expect(item.pendingDetails).toEqual(pendingDetails);
    expect(item.explanation).toContain('A justified reason such as illness');
    expect(item.explanation).toContain(
      'carrying a residence card can replace carrying a passport',
    );
    expect(item.explanation).toContain(
      `under ${japanRevocation2027_04.values.residenceCardCarryAge.value} are exempt from carrying either`,
    );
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
      ...holder,
      criminalHistory,
      listedOffenceSentence,
    }).checks.find((c) => c.id === 'jp.pr.revocation-conviction')!;
    expect(check.status).toBe(expected);
    if (listedOffenceSentence === 'while-permanent-before-reform')
      expect(check.pendingDetails).toEqual(['PD-500']);
  },
);

test('a permanent resident gets a retention pathway whose unmet ground leaves conversion or revocation undetermined (SRC-441 第22条の6)', () => {
  const kept = reform(holder);
  expect(kept.id).toBe('jp.pr.retention');
  expect(kept.status).toBe('MET');
  expect(kept.travelDate).toBeNull();
  expect(kept.earliestDate).toBeUndefined();
  expect(condition(kept, 'revocation-outcome').applicable).toBe(false);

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
  expect(outcome.explanation).toContain('If the Minister proposes revocation');
  expect(outcome.explanation).toContain('For either limb of item 8');
  expect(outcome.explanation).toContain('Long-Term Resident');
  expect(outcome.explanation).toContain('as a spouse must change');
  expect(outcome.explanation).toContain(
    'A child holding that status is unaffected.',
  );

  expect(
    reform({ ...holder, revocationDuties: 'confirmed-from-reform' }).status,
  ).toBe('NOT_MET');
});

test('Article 22-6 is undetermined when an old record leaves both grounds unresolved', () => {
  const item = condition(
    reform({ ...holder, criminalHistory: 'custody', tax: 'unpaid' }),
    'revocation-outcome',
  );
  expect(item.applicable).toBeUndefined();
  expect(item).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-504', 'PD-506'],
  });
  expect(item.explanation).toContain('At least one ground is undetermined');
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
    expect(pathway.status).toBe('NOT_APPLICABLE');
    for (const id of [
      'jp.pr.revocation-duties',
      'jp.pr.revocation-public-charges',
      'jp.pr.revocation-conviction',
      'jp.pr.revocation-outcome',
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
  expect(condition(pathway, 'revocation-outcome').applicable).toBe(false);
  expect(duties.explanation).toContain('Special permanent residents');
});

test.each([prEvidence.status, holder.status])(
  'Japanese citizenship excludes all reform checks with status record %o (SRC-631 Q1)',
  (status) => {
    const pathway = reform({
      ...holder,
      status,
      japaneseCitizen: true,
      revocationDuties: 'confirmed-from-reform',
      criminalHistory: 'custody',
      listedOffenceSentence: 'while-permanent-from-reform',
    });
    expect(pathway.status).toBe('NOT_APPLICABLE');
    for (const id of [
      'revocation-duties',
      'revocation-public-charges',
      'revocation-conviction',
      'revocation-outcome',
    ]) {
      expect(condition(pathway, id)).toMatchObject({
        applicable: false,
        explanation: expect.stringContaining('Japanese nationals'),
        sources: expect.arrayContaining([
          expect.objectContaining({ srcId: 'SRC-631', locator: 'Q1' }),
        ]),
      });
    }
    expect(pathway.checks.some((c) => c.status === 'UNKNOWN')).toBe(false);
    expect(pathway.pendingDetails).toEqual([]);
  },
);

test.each(['instalments-kept', 'resolved-before-permanent'] as const)(
  'earlier assessment needs its own other public-charge evidence even with arrears reason %s (SRC-630 第2の2)',
  (unpaidReason) => {
    const evidence = {
      ...holder,
      tax: 'late-paid',
      unpaidReason,
    } satisfies JpPrCommonEvidence;
    const simulationDate = '2027-04-10';
    const id = 'revocation-public-charges';
    expect(condition(reform(evidence, { simulationDate }), id).status).toBe(
      'MET',
    );
    const earlier = reform(evidence, { simulationDate, applicationDate: from });
    expect(condition(earlier, id)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-504'],
    });
    expect(condition(earlier, 'revocation-duties').status).toBe('UNKNOWN');
    expect(condition(earlier, 'revocation-conviction').status).toBe('UNKNOWN');
  },
);

test('earlier assessment keeps answers known to precede commencement or the grant (SRC-441 第22条の4第1項第8・9号)', () => {
  const evidence = {
    ...holder,
    revocationDuties: 'ended-before-reform',
    criminalHistory: 'custody',
    listedOffenceSentence: 'while-permanent-before-reform',
    tax: 'late-paid',
    unpaidReason: 'resolved-before-permanent',
  } satisfies JpPrCommonEvidence;
  const simulationDate = '2027-04-10';
  const answers = japanRevocationAnswersAsOf(evidence, {
    simulationDate,
    applicationDate: from,
  });
  expect(answers).toEqual({
    ...evidence,
    otherPublicChargeIssues: undefined,
  });
  const earlier = reform(evidence, { simulationDate, applicationDate: from });
  expect(condition(earlier, 'revocation-duties').pendingDetails).toEqual([
    'PD-502',
  ]);
  expect(condition(earlier, 'revocation-conviction').pendingDetails).toEqual([
    'PD-500',
  ]);
  const beforeGrant = reform(
    {
      ...evidence,
      listedOffenceSentence: 'before-permanent',
    },
    { simulationDate, applicationDate: from },
  );
  expect(condition(beforeGrant, 'revocation-conviction').status).toBe('MET');
});

test('an older record without a cutoff establishes no ground only at its simulation date', () => {
  const evidence = {
    ...holder,
    criminalHistory: 'custody',
    listedOffenceSentence: 'not-listed',
  } satisfies JpPrCommonEvidence;
  const simulationDate = '2027-04-10';
  for (const [applicationDate, expected] of [
    [simulationDate, 'MET'],
    [from, 'UNKNOWN'],
    ['2027-04-11', 'UNKNOWN'],
  ]) {
    const original = reform(evidence, { simulationDate, applicationDate });
    expect(condition(original, 'revocation-duties').status).toBe(expected);
    expect(condition(original, 'revocation-conviction').status).toBe(expected);
    const noHistory = reform(
      { ...evidence, criminalHistory: 'none' },
      { simulationDate, applicationDate },
    );
    expect(condition(noHistory, 'revocation-conviction').status).toBe(expected);
  }
});

const early = '2027-04-02';
const middle = '2027-04-03';
const late = '2027-04-10';
const evidenceDateOrders = [
  // Order, S, A, E, valid absence, valid reported fact.
  ['S < A < E', early, middle, late, false, false],
  ['S < E < A', early, late, middle, false, false],
  ['A < S < E', middle, early, late, false, false],
  ['A < E < S', late, early, middle, true, false],
  ['E < S < A', middle, late, early, false, true],
  ['E < A < S', late, middle, early, false, true],
  ['S = A < E', early, early, late, false, false],
  ['S = E < A', early, late, early, false, true],
  ['A = E < S', late, early, early, true, true],
  ['S < A = E', early, late, late, false, false],
  ['A < S = E', late, early, late, true, false],
  ['E < S = A', late, late, early, false, true],
  ['S = A = E', early, early, early, true, true],
] as const;

const evidenceKinds = [
  [
    'no ground',
    {
      revocationDuties: 'no-applicable-breach',
      otherPublicChargeIssues: 'none',
      unpaidReason: 'instalments-kept',
      listedOffenceSentence: 'not-listed',
    },
    'custody',
    'MET',
  ],
  [
    'reported ground',
    {
      revocationDuties: 'confirmed-from-reform',
      otherPublicChargeIssues: 'reported',
      unpaidReason: 'no-intent-to-pay',
      listedOffenceSentence: 'while-permanent-from-reform',
    },
    'custody',
    'NOT_MET',
  ],
  ['no criminal record', { criminalHistory: 'none' }, 'none', 'MET'],
] as const;

test.each(
  evidenceDateOrders.flatMap(
    ([order, simulationDate, applicationDate, evidenceOn, absent, present]) =>
      evidenceKinds.map(([kind, answers, criminalHistory, status]) => ({
        order,
        kind,
        answers,
        criminalHistory,
        status,
        simulationDate,
        applicationDate,
        evidenceOn,
        valid: kind === 'reported ground' ? present : absent,
      })),
  ),
)('$kind with $order (SRC-630 第2の1–3)', (row) => {
  const inputs: JpPrCommonEvidence = row.answers;
  const keys = japanRevocationEvidenceKeys.filter((key) => key in inputs);
  const evidence: JpPrCommonEvidence = {
    ...holder,
    tax: 'unpaid',
    criminalHistory: row.criminalHistory,
    ...row.answers,
    revocationEvidenceOn: Object.fromEntries(
      Object.keys(row.answers).map((key) => [key, row.evidenceOn]),
    ),
  };
  const dates = {
    simulationDate: row.simulationDate,
    applicationDate: row.applicationDate,
  };
  const projected = japanRevocationAnswersAsOf(evidence, dates);
  for (const key of keys) {
    expect(projected[key]).toBe(row.valid ? evidence[key] : undefined);
    expect(evidence[key]).toBe(inputs[key]);
    expect(evidence.revocationEvidenceOn).toHaveProperty(key, row.evidenceOn);
  }
  const path = reform(evidence, dates);
  const expected = row.valid ? row.status : 'UNKNOWN';
  expect(condition(path, 'revocation-conviction').status).toBe(expected);
  if (row.kind !== 'no criminal record')
    expect(condition(path, 'revocation-duties').status).toBe(expected);
  if (row.kind === 'no ground')
    expect(condition(path, 'revocation-public-charges').status).toBe(expected);
  const undated: JpPrCommonEvidence = {
    ...evidence,
    revocationEvidenceOn: undefined,
  };
  expect(
    evaluateJapanFull(request(undated, dates), undefined, {
      currentLawOnly: true,
    }).columns[0],
  ).toEqual(run(evidence, dates).columns[0]);
});

test('retention checks each answer against its own evidence date (SRC-630 第2の1–3)', () => {
  const applicationDate = '2027-04-02';
  const later = '2027-04-10';
  const evidence = {
    ...holder,
    criminalHistory: 'custody',
    listedOffenceSentence: 'while-permanent-from-reform',
    tax: 'unpaid',
    unpaidReason: 'instalments-kept',
    revocationEvidenceOn: {
      revocationDuties: applicationDate,
      otherPublicChargeIssues: applicationDate,
      unpaidReason: later,
      listedOffenceSentence: later,
    },
  } satisfies JpPrCommonEvidence;

  const earlier = reform(evidence, { simulationDate: later, applicationDate });
  expect(condition(earlier, 'revocation-duties').status).toBe('MET');
  expect(condition(earlier, 'revocation-public-charges').status).toBe('MET');
  expect(condition(earlier, 'revocation-conviction').status).toBe('UNKNOWN');
  expect(condition(earlier, 'revocation-outcome').pendingDetails).toEqual([
    'PD-506',
  ]);

  const current = reform(evidence, { simulationDate: later });
  expect(condition(current, 'revocation-duties').status).toBe('UNKNOWN');
  expect(condition(current, 'revocation-public-charges').status).toBe(
    'UNKNOWN',
  );
  expect(condition(current, 'revocation-conviction').status).toBe('NOT_MET');
});

test('a post-commencement fact cannot be confirmed at a pre-commencement assessment (SRC-441 第22条の4第1項第8・9号)', () => {
  const assessmentDate = '2027-03-31';
  const evidence = {
    ...holder,
    revocationDuties: 'confirmed-from-reform',
    criminalHistory: 'custody',
    listedOffenceSentence: 'while-permanent-from-reform',
    revocationEvidenceOn: {
      revocationDuties: assessmentDate,
      listedOffenceSentence: assessmentDate,
    },
  } satisfies JpPrCommonEvidence;
  const filtered = japanRevocationAnswersAsOf(evidence, {
    simulationDate: '2027-04-10',
    applicationDate: assessmentDate,
  });
  expect(filtered.revocationDuties).toBeUndefined();
  expect(filtered.listedOffenceSentence).toBeUndefined();
  const after = reform(evidence, { simulationDate: from });
  expect(condition(after, 'revocation-duties').status).toBe('UNKNOWN');
  expect(condition(after, 'revocation-conviction').status).toBe('UNKNOWN');
});

test('before the effective date the column says the rules do not apply yet', () => {
  const before = reform(prEvidence, {
    simulationDate: '2026-12-01',
    applicationDate: '2026-12-01',
  });
  expect(before.summary).toContain('do not apply before then');
  const zh = reform(prEvidence, { locale: 'zh-CN' });
  expect(zh.summary).toContain(`${from} 起本栏的规则已经施行`);
});

test('the reform note uses the return day for residence timing without moving filing-date checks', () => {
  const result = reform(prEvidence, {
    simulationDate: '2027-03-31',
    trips: [
      { departed: '2027-03-28', returned: '2027-04-05', departure: 'deemed' },
    ],
  });
  expect(result.summary).toContain(
    'checks use your planned return on 2027-04-05',
  );
  expect(result.summary).toContain('Filing-date checks use 2027-03-31.');
  expect(result.summary).toContain(
    'Residence timing uses the return date, 2027-04-05.',
  );
  expect(result.summary).toContain(`The new rules apply from ${from}`);
});

test.each([
  ['2026-09-30', false, false],
  ['2026-09-30', true, true],
  ['2026-12-01', false, true],
] as const)(
  'SRC-114 section 6 and the application notice preserve both columns for a filing on %s, pending = %s',
  (simulationDate, pendingOnIncomeReviewDate, incomeReviewApplies) => {
    const { filingsFrom, pendingOn } =
      japanFull2026_11.values.incomeReview.value;
    for (const locale of ['zh-CN', 'en'] as const) {
      const [current, next] = run(
        {
          ...prEvidence,
          pendingOnIncomeReviewDate,
          householdIncomeConfirmed: true,
          publicBurdenConfirmedAcceptable: true,
        },
        { simulationDate, locale },
      ).columns.map((column) => column.pathways[0]);
      for (const id of ['household-income', 'public-burden']) {
        expect(condition(next, id)).toEqual(condition(current, id));
        expect(condition(next, id).applicable === false).toBe(
          !incomeReviewApplies,
        );
      }
      const note = condition(next, 'reform-requirements');
      expect(note.explanation).toContain(
        locale === 'zh-CN'
          ? `自 ${filingsFrom} 起、${pendingOn} 前递交且在改定日仍在审`
          : `filed from ${filingsFrom} before ${pendingOn} and still pending on that date`,
      );
      expect(note.explanation).toContain(
        locale === 'zh-CN'
          ? `自 ${pendingOn} 起、完整新版施行前递交的案件，沿用旧版主体，收入和公共负担适用新版`
          : `filed from ${pendingOn} before the full revision takes effect, follow the earlier guideline except for income and public burdens, for which revised sections 2-4(2) and 2-5(7) apply`,
      );
      expect(note.sources).toContainEqual(
        expect.objectContaining({
          srcId: 'SRC-114',
          locator: 'ガイドラインの適用について',
        }),
      );
    }
  },
);
