import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import {
  japanFull2026_11,
  japanRevocation2027_04,
} from '@uk-immigration/policy-data';
import { prEvidence } from '../../../packages/engine/test/japan-pr-fixture';
import JapanPolicyPage from '../app/japan/policy/page';
import JapanSimulatePage from '../app/japan/simulate/page';
import { ResultView } from '../components/result-view';
import { WhatIfView } from '../components/whatif-lab';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import type { JapanDraft } from '../lib/japan-draft';
import { japanOptionLabel } from '../lib/japan-fields';
import { japanModule as jp } from '../lib/japan-module';
import { readPageResult } from '../lib/page-result';
import { decodeDraft, encodeDraft } from '../lib/share';
import { readStoredDraft } from '../lib/storage';

const reformId = japanRevocation2027_04.ruleSetId;
const from = japanRevocation2027_04.values.effectiveFrom.value;
const holder = {
  ...prEvidence,
  status: { kind: 'permanent' },
  revocationDuties: 'no-applicable-breach',
  otherPublicChargeIssues: 'none',
} satisfies JapanDraft['permanentResidence']['evidence'];
const reformAnswers = [
  'listedOffenceSentence',
  'unpaidReason',
  'revocationDuties',
  'otherPublicChargeIssues',
] as const;

function draft(evidence: JapanDraft['permanentResidence']['evidence']) {
  return {
    ...jp.createDraft(),
    simulationDate: '2027-04-01',
    completed: true,
    step: 4,
    stayStart: '2012-04-01',
    permanentResidence: {
      routes: [
        {
          route: 'general',
          statusStart: '2020-04-01',
          newStatusStart: '2020-04-01',
        },
      ],
      evidence,
    },
  } satisfies JapanDraft;
}

const withLocale = (locale: 'zh-CN' | 'en', node: React.ReactNode) =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );

const questionnaire = (d: JapanDraft) =>
  withLocale(
    'en',
    JapanSimulatePage().props.children({
      draft: { ...d, step: 3 },
      errors: {},
      update: () => {},
    }),
  );

const reformCheck = (d: JapanDraft, id: string) =>
  jp
    .run(d, 'en')
    .columns.find((c) => c.id === reformId)
    ?.pathways[0].checks.find((c) => c.id === id);

test.each(['zh-CN', 'en'] as const)(
  'the result page shows both columns with their own titles and badges in %s',
  (locale) => {
    const d = draft(prEvidence);
    const result = jp.run(d, locale);
    expect(result.columns.map((c) => c.id)).toEqual([
      japanFull2026_11.ruleSetId,
      reformId,
    ]);
    const html = withLocale(
      locale,
      <ResultView country={jp} result={result} draft={d} />,
    );
    expect(html).toContain(`id="${reformId}-heading"`);
    expect(html).toContain(result.columns[1].title);
    expect(html).toContain(
      t('jp.policy.enactedFrom', locale).replace('{date}', from),
    );
    expect(html).toContain(t('jp.result.reformNotice', locale));
    expect(html).toContain(t('country.check.afterApproval', locale));
  },
);

test.each(['zh-CN', 'en'] as const)(
  'naturalisation alone has only the full-width current-law column, badges and date in %s',
  (locale) => {
    const d: JapanDraft = {
      ...jp.createDraft(),
      simulationDate: '2027-04-01',
      completed: true,
      stayStart: '2012-04-01',
      dateOfBirth: '1990-05-01',
      naturalisation: {
        routes: [{ route: 'general', homeMajorityAge: 18 }],
        evidence: {},
      },
    };
    const result = jp.run(d, locale);
    expect(result.columns.map((c) => c.id)).toEqual([
      japanFull2026_11.ruleSetId,
    ]);
    for (const html of [
      withLocale(locale, <ResultView country={jp} result={result} draft={d} />),
      withLocale(locale, <WhatIfView country={jp} draft={d} />),
    ]) {
      expect(html).toContain(`id="${japanFull2026_11.ruleSetId}-heading"`);
      expect(html).toContain('style="grid-template-columns:minmax(0, 1fr)"');
      expect(html).toContain(`dateTime="${japanFull2026_11.asOf}"`);
      expect(html).not.toContain(t('jp.result.reformNotice', locale));
      expect(html).not.toContain(
        t('jp.policy.enactedFrom', locale).replace('{date}', from),
      );
      expect(html).not.toContain(`id="${reformId}-heading"`);
    }
  },
);

test('the reform questions appear only on the paths that use them, and hidden answers stay out of shares and assessment', () => {
  const plain = draft({ ...prEvidence, tax: 'unpaid' });
  expect(questionnaire(plain)).not.toContain(
    t('jp.field.listedOffenceSentence', 'en'),
  );
  expect(questionnaire(plain)).not.toContain(t('jp.field.unpaidReason', 'en'));
  expect(questionnaire(plain)).not.toContain(
    t('jp.field.otherPublicChargeIssues', 'en'),
  );
  expect(questionnaire(plain)).not.toContain(
    t('jp.field.revocationDuties', 'en'),
  );

  const answered = draft({
    ...holder,
    criminalHistory: 'custody',
    tax: 'unpaid',
    listedOffenceSentence: 'while-permanent-before-reform',
    unpaidReason: 'livelihood-protection-equivalent',
    revocationEvidenceOn: {
      revocationDuties: from,
      otherPublicChargeIssues: from,
      listedOffenceSentence: from,
      unpaidReason: from,
    },
  });
  const html = questionnaire(answered);
  expect(html).toContain(t('jp.field.listedOffenceSentence', 'en'));
  expect(html).toContain(t('jp.field.unpaidReason', 'en'));
  expect(html).toContain(t('jp.field.otherPublicChargeIssues', 'en'));
  expect(html).toContain(t('jp.field.revocationDuties', 'en'));
  for (const hint of [
    'jp.form.unpaidReasonHint',
    'jp.form.listedOffenceHint',
  ] as const)
    expect(html).toContain(japanOptionLabel(t(hint, 'en')));
  expect(html).toContain(
    `>${japanOptionLabel(t('jp.option.while-permanent-before-reform', 'en'))}</option>`,
  );
  expect(html).not.toContain('{revocationFrom}');
  const shared = decodeDraft(jp, encodeDraft(jp, answered))!;
  expect(shared.permanentResidence.evidence).toMatchObject({
    listedOffenceSentence: 'while-permanent-before-reform',
    unpaidReason: 'livelihood-protection-equivalent',
    revocationDuties: holder.revocationDuties,
    otherPublicChargeIssues: holder.otherPublicChargeIssues,
  });
  expect(reformCheck(shared, 'jp.pr.revocation-conviction')?.status).toBe(
    'UNKNOWN',
  );
  expect(reformCheck(shared, 'jp.pr.revocation-public-charges')?.status).toBe(
    'MET',
  );

  // Answers kept locally after the triggering answer changes are not shared or assessed.
  const changed = draft({
    ...answered.permanentResidence.evidence,
    criminalHistory: 'fine',
    tax: 'on-time',
    unpaidReason: 'no-intent-to-pay',
    listedOffenceSentence: 'while-permanent-from-reform',
  });
  expect(questionnaire(changed)).not.toContain(
    t('jp.field.unpaidReason', 'en'),
  );
  const sharedChanged = decodeDraft(jp, encodeDraft(jp, changed))!;
  expect(sharedChanged.permanentResidence.evidence).not.toHaveProperty(
    'unpaidReason',
  );
  expect(sharedChanged.permanentResidence.evidence).not.toHaveProperty(
    'listedOffenceSentence',
  );
  expect(
    sharedChanged.permanentResidence.evidence.revocationEvidenceOn,
  ).toEqual({
    revocationDuties: from,
    otherPublicChargeIssues: from,
  });
  expect(reformCheck(changed, 'jp.pr.revocation-public-charges')?.status).toBe(
    'MET',
  );
  expect(reformCheck(changed, 'jp.pr.revocation-conviction')?.status).toBe(
    'MET',
  );
});

test.each([
  { protectionRecognition: 'refugee' },
  { protectionRecognition: 'complementary-protection' },
  { status: { kind: 'special-permanent' } },
  { japaneseCitizen: true, status: prEvidence.status },
  { japaneseCitizen: true },
] satisfies JapanDraft['permanentResidence']['evidence'][])(
  'excluded respondents %o are neither asked for reform answers nor included in the shared payload',
  (excluded) => {
    const answers = draft({
      ...holder,
      criminalHistory: 'custody',
      tax: 'unpaid',
      listedOffenceSentence: 'while-permanent-from-reform',
      unpaidReason: 'no-intent-to-pay',
      ...excluded,
    });
    const html = questionnaire(answers);
    const encoded = encodeDraft(jp, answers);
    const envelope = JSON.parse(
      atob(encoded.replaceAll('-', '+').replaceAll('_', '/')),
    );
    const shared = decodeDraft(jp, encoded);
    expect(shared).toBeDefined();
    for (const key of reformAnswers) {
      expect(html).not.toContain(t(`jp.field.${key}`, 'en'));
      expect(envelope.draft.permanentResidence.evidence).not.toHaveProperty(
        key,
      );
      expect(shared!.permanentResidence.evidence).not.toHaveProperty(key);
      expect(answers.permanentResidence.evidence[key]).toBeDefined();
    }
    expect(shared!.permanentResidence.evidence).toMatchObject({
      criminalHistory: 'custody',
      tax: 'unpaid',
    });
    expect(reformCheck(answers, 'jp.pr.revocation-outcome')?.applicable).toBe(
      false,
    );
    if (excluded.japaneseCitizen) {
      const result = jp.run(shared!, 'en');
      for (const column of result.columns)
        expect(column.pathways[0].status).toBe('NOT_APPLICABLE');
      for (const id of ['duties', 'public-charges', 'conviction', 'outcome']) {
        expect(reformCheck(shared!, `jp.pr.revocation-${id}`)).toMatchObject({
          applicable: false,
          explanation: expect.stringContaining('Japanese nationals'),
        });
      }
    }
  },
);

test('an old share without the reform answers keeps its current-law result and leaves the new conditions undetermined', () => {
  const old = draft({
    ...prEvidence,
    status: { kind: 'permanent' },
    criminalHistory: 'custody',
    tax: 'unpaid',
  });
  const answered = draft({
    ...old.permanentResidence.evidence,
    revocationDuties: 'confirmed-from-reform',
    otherPublicChargeIssues: 'none',
    listedOffenceSentence: 'while-permanent-from-reform',
    unpaidReason: 'no-intent-to-pay',
  });
  const encoded = encodeDraft(jp, old);
  const shared = decodeDraft(jp, encoded)!;
  for (const key of reformAnswers)
    expect(shared.permanentResidence.evidence).not.toHaveProperty(key);
  const opened = readPageResult(jp, 'en', encoded).result!;
  expect(opened.columns[0]).toEqual(jp.run(answered, 'en').columns[0]);
  const reform = opened.columns[1].pathways[0].checks;
  for (const id of [
    'jp.pr.revocation-duties',
    'jp.pr.revocation-public-charges',
    'jp.pr.revocation-conviction',
    'jp.pr.revocation-outcome',
  ])
    expect(reform.find((c) => c.id === id)?.status).toBe('UNKNOWN');
});

test.each([
  ['not-a-choice', 'listedOffenceSentence'],
  ['later', 'unpaidReason'],
  ['later', 'revocationDuties'],
  ['later', 'otherPublicChargeIssues'],
] as const)(
  'an invalid value %s for %s is rejected on readback',
  (value, name) => {
    const bad = draft({
      ...holder,
      criminalHistory: 'custody',
      tax: 'unpaid',
      [name]: value,
    } as JapanDraft['permanentResidence']['evidence']);
    expect(decodeDraft(jp, encodeDraft(jp, bad))).toBeUndefined();
  },
);

test.each([
  [
    'an impossible calendar date',
    { revocationEvidenceOn: { revocationDuties: '2027-04-31' } },
  ],
  [
    'a non-string criminal-history date',
    { revocationEvidenceOn: { criminalHistory: 20270402 } },
  ],
  [
    'an unknown field',
    { revocationEvidenceOn: { criminalRecord: '2027-04-02' } },
  ],
  ['an array', { revocationEvidenceOn: [] }],
  ['an invalid legacy date', { revocationLegacySimulationDate: '2027-04-31' }],
])(
  'rejects evidence dates with %s from local drafts and shares',
  (_name, invalidEvidence) => {
    const d = draft(holder);
    const raw = {
      ...d,
      permanentResidence: {
        ...d.permanentResidence,
        evidence: {
          ...d.permanentResidence.evidence,
          ...invalidEvidence,
        },
      },
    };
    const link = Buffer.from(
      JSON.stringify({ country: 'jp', v: jp.version, draft: raw }),
    ).toString('base64url');
    expect(readStoredDraft(jp, raw)).toBeUndefined();
    expect(decodeDraft(jp, link)).toBeUndefined();
  },
);

test('a permanent resident sees a retention pathway with no filing date', () => {
  const d = draft({ ...prEvidence, status: { kind: 'permanent' } });
  const result = jp.run(d, 'en');
  const pathway = result.columns[1].pathways[0];
  expect(pathway.id).toBe('jp.pr.retention');
  expect(pathway.summary).not.toContain(
    t('jp.result.hypotheticalFiling', 'en').split('{date}')[0],
  );
  const html = withLocale(
    'en',
    <ResultView country={jp} result={result} draft={d} />,
  );
  expect(html).toContain(t('jp.pr.retention', 'en'));
});

test('the retention comparison actually changes the date used for the new grounds', () => {
  const d = {
    ...draft({ ...holder, revocationDuties: 'confirmed-from-reform' }),
    simulationDate: '2027-03-31',
  };
  const knobs = jp.whatif.initial(d);
  const after = jp.whatif.apply(d, { ...knobs, applicationDate: '2027-04-02' });
  expect(jp.run(d, 'en').columns[1].pathways[0]).toMatchObject({
    id: 'jp.pr.retention',
    status: 'NOT_APPLICABLE',
    summary: expect.stringContaining('retention assessment is for 2027-03-31'),
  });
  expect(jp.run(after, 'en').columns[1].pathways[0]).toMatchObject({
    status: 'UNKNOWN',
    summary: expect.stringContaining('retention assessment is for 2027-04-02'),
  });
  const html = withLocale('en', <WhatIfView country={jp} draft={d} />);
  expect(html).toContain(t('jp.whatif.retentionDate', 'en'));
});

test('retention comparison preserves undated reform answers without assuming they cover the earlier date', () => {
  const original = {
    ...draft({
      ...holder,
      revocationDuties: 'confirmed-from-reform',
      criminalHistory: 'custody',
      listedOffenceSentence: 'while-permanent-from-reform',
      tax: 'unpaid',
      unpaidReason: 'instalments-kept',
    }),
    simulationDate: '2027-04-10',
  };
  const knobs = {
    ...jp.whatif.initial(original),
    applicationDate: '2027-04-02',
  };
  const compared = jp.whatif.apply(original, knobs);
  expect(jp.whatif.validate(compared, knobs)).toEqual({});
  for (const key of reformAnswers)
    expect(compared.permanentResidence.evidence[key]).toBe(
      original.permanentResidence.evidence[key],
    );
  expect(
    compared.permanentResidence.evidence.revocationEvidenceOn,
  ).toBeUndefined();

  for (const id of ['duties', 'conviction']) {
    const checkId = `jp.pr.revocation-${id}`;
    expect(reformCheck(original, checkId)?.status).toBe('NOT_MET');
    expect(reformCheck(compared, checkId)?.status).toBe('UNKNOWN');
  }
  expect(reformCheck(original, 'jp.pr.revocation-public-charges')?.status).toBe(
    'MET',
  );
  expect(reformCheck(compared, 'jp.pr.revocation-public-charges')?.status).toBe(
    'UNKNOWN',
  );
  expect(reformCheck(compared, 'jp.pr.revocation-outcome')).toMatchObject({
    status: 'UNKNOWN',
    explanation: expect.stringContaining('At least one ground is undetermined'),
    pendingDetails: ['PD-503', 'PD-504', 'PD-506'],
  });
  expect(jp.run(compared, 'en').columns[1].pathways[0]).toMatchObject({
    status: 'UNKNOWN',
    summary: expect.stringContaining('retention assessment is for 2027-04-02'),
  });

  const reopened = decodeDraft(jp, encodeDraft(jp, compared))!;
  expect(jp.run(reopened, 'en')).toEqual(jp.run(compared, 'en'));
});

test.each(['2027-03-31', '2027-04-10'])(
  'older drafts and shares with simulation date %s recheck evidence on readback',
  (simulationDate) => {
    const legacy = {
      ...draft({
        ...holder,
        revocationDuties: 'confirmed-from-reform',
        criminalHistory: 'custody',
        listedOffenceSentence: 'while-permanent-from-reform',
        tax: 'unpaid',
        unpaidReason: 'instalments-kept',
      }),
      simulationDate,
      applicationDate: '2027-04-02',
    };
    const raw = jp.storedAnswers!.encode(legacy);
    // Bypass the current share writer to reproduce links saved before the fix.
    const encoded = Buffer.from(
      JSON.stringify({ country: 'jp', v: jp.version, draft: raw }),
    ).toString('base64url');
    const expected = {
      ...legacy,
      permanentResidence: {
        ...legacy.permanentResidence,
        evidence: { ...legacy.permanentResidence.evidence },
      },
    };
    for (const key of reformAnswers)
      delete expected.permanentResidence.evidence[key];
    for (const restored of [
      readStoredDraft(jp, raw),
      decodeDraft(jp, encoded),
    ]) {
      expect(restored?.completed).toBe(true);
      expect(
        restored!.permanentResidence.evidence.revocationEvidenceOn,
      ).toBeUndefined();
      for (const key of reformAnswers)
        expect(restored!.permanentResidence.evidence[key]).toBe(
          legacy.permanentResidence.evidence[key],
        );
      expect(jp.run(restored!, 'en').columns[0]).toEqual(
        jp.run(expected, 'en').columns[0],
      );
      for (const id of ['duties', 'conviction', 'outcome'])
        expect(reformCheck(restored!, `jp.pr.revocation-${id}`)?.status).toBe(
          'UNKNOWN',
        );
      expect(
        reformCheck(restored!, 'jp.pr.revocation-outcome')?.explanation,
      ).not.toContain('A ground has been identified');
    }
    expect(readPageResult(jp, 'en', encoded).result).toEqual(
      jp.run(expected, 'en'),
    );
  },
);

test('the comparison page recalculates both columns', () => {
  const d = draft({
    ...prEvidence,
    tax: 'unpaid',
    unpaidReason: 'no-intent-to-pay',
  });
  const before = jp.run(d, 'en');
  const knobs = jp.whatif.initial(d);
  const after = jp.run(
    jp.whatif.apply(d, { ...knobs, applicationDate: '2026-12-01' }),
    'en',
  );
  expect(after.columns.map((c) => c.id)).toEqual(
    before.columns.map((c) => c.id),
  );
  expect(before.columns[1].pathways[0].summary).toContain('apply from');
  expect(after.columns[1].pathways[0].summary).toContain(
    'do not apply before then',
  );
  const html = withLocale('en', <WhatIfView country={jp} draft={d} />);
  expect(html).toContain(before.columns[1].title);
  expect(html).toContain(t('jp.result.reformNotice', 'en'));
});

test('the policy page lists the reform rule set, its rules and changelog entry with source links', () => {
  const policy = jp.policy;
  expect(policy.ruleSets.map((s) => s.id)).toEqual([
    japanFull2026_11.ruleSetId,
    reformId,
  ]);
  expect(policy.rules[reformId].map((r) => r.id)).toContain(
    'jp.pr.revocation-conviction',
  );
  const entry = policy.changelog.find(
    (c) => c.title === t('jp.policy.revocationChange'),
  )!;
  expect(entry.date).toBe(from);
  for (const id of ['SRC-441', 'SRC-555', 'SRC-630', 'SRC-631'])
    expect(policy.sourceUrls[id]).toMatch(/^https:\/\/(www\.moj|laws\.e-gov)/);
  const html = renderToStaticMarkup(<JapanPolicyPage />);
  expect(html).toContain(t('jp.policy.revocationTitle'));
  expect(html).toContain(t('jp.policy.revocationChange'));
});

test.each(['zh-CN', 'en'] as const)(
  'family stay appears in the reform result, comparison and policy page in %s',
  (locale) => {
    const d = {
      ...jp.createDraft(),
      simulationDate: from,
      completed: true,
      familyStay: {
        selected: true,
        sponsorStatus: 'ikuseiShuro',
        sponsorStatusOn: from,
      },
    } satisfies JapanDraft;
    const { result } = readPageResult(
      jp,
      locale,
      encodeDraft(jp, d),
      'refresh',
    );
    expect(result?.columns.map(({ id }) => id)).toEqual([reformId]);
    const html = withLocale(
      locale,
      <ResultView country={jp} result={result!} draft={d} />,
    );
    expect(html).toContain(t('jp.family-stay', locale));
    expect(html).toContain(t('jp.result.familyStayReformNotice', locale));
    expect(html).not.toContain(t('jp.result.reformNotice', locale));
    expect(html).not.toContain(japanFull2026_11.ruleSetId + '-heading');
    expect(withLocale(locale, <WhatIfView country={jp} draft={d} />)).toContain(
      t('jp.whatif.familyStayDateEvidence', locale),
    );
    const policy = withLocale(locale, <JapanPolicyPage />);
    expect(policy).toContain(t('jp.policy.familyStayChange', locale));
    expect(policy).toContain(jp.policy.sourceUrls['SRC-672']);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'family stay PD-540 and the permanent residence reform notice coexist in %s',
  (locale) => {
    const applicationDate = '2027-03-31';
    const simulationDate = '2027-04-02';
    const pr = { ...draft(holder), applicationDate, simulationDate };
    const combined: JapanDraft = {
      ...pr,
      familyStay: {
        selected: true,
        sponsorStatus: 'transfer',
        sponsorStatusOn: applicationDate,
        pending: true,
        pendingForFilingOn: applicationDate,
        pendingOn: simulationDate,
      },
    };
    const { result } = readPageResult(
      jp,
      locale,
      encodeDraft(jp, combined),
      'refresh',
    );
    const prResult = jp.run(pr, locale);
    expect(result?.columns[0]).toEqual(prResult.columns[0]);
    expect(result?.columns[1].pathways.slice(0, -1)).toEqual(
      prResult.columns[1].pathways,
    );
    const family = result?.columns[1].pathways.at(-1);
    expect(family).toMatchObject({
      id: 'jp.family-stay',
      status: 'UNKNOWN',
      pendingDetails: ['PD-540'],
    });
    expect(
      family?.checks
        .filter(({ kind }) => kind === 'requirement')
        .map(({ status }) => status),
    ).toEqual(['MET', 'UNKNOWN']);
    const html = withLocale(
      locale,
      <ResultView country={jp} result={result!} draft={combined} />,
    );
    for (const key of [
      'jp.result.reformNotice',
      'jp.result.familyStayReformNotice',
    ] as const)
      expect(html).toContain(t(key, locale));
    const transitionTitle = family!.checks[1].title;
    expect(html).toContain(transitionTitle);
    expect(html).toContain('PD-540');
    const policy = withLocale(locale, <JapanPolicyPage />);
    expect(policy).toContain(transitionTitle);
  },
);
