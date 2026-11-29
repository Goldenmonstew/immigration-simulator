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

const reformId = japanRevocation2027_04.ruleSetId;
const from = japanRevocation2027_04.values.effectiveFrom.value;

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
      t('policy.IN_FORCE_FUTURE_VERSION.effectiveFrom', locale).replace(
        '{date}',
        from,
      ),
    );
    expect(html).toContain(t('jp.result.reformNotice', locale));
    expect(html).toContain(t('country.check.afterApproval', locale));
  },
);

test('naturalisation alone shows only the current-law column and no reform notice', () => {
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
  expect(jp.run(d, 'en').columns.map((c) => c.id)).toEqual([
    japanFull2026_11.ruleSetId,
  ]);
  expect(jp.resultNotes!(d).notices).toEqual([]);
});

test('the reform questions appear only on the paths that use them, and hidden answers stay out of shares and assessment', () => {
  const page = (d: JapanDraft) =>
    withLocale(
      'en',
      JapanSimulatePage().props.children({
        draft: { ...d, step: 3 },
        errors: {},
        update: () => {},
      }),
    );
  const plain = draft(prEvidence);
  expect(page(plain)).not.toContain(t('jp.field.listedOffenceSentence', 'en'));
  expect(page(plain)).not.toContain(t('jp.field.unpaidReason', 'en'));

  const answered = draft({
    ...prEvidence,
    criminalHistory: 'custody',
    tax: 'unpaid',
    listedOffenceSentence: 'while-permanent-before-reform',
    unpaidReason: 'unavoidable',
  });
  const html = page(answered);
  expect(html).toContain(t('jp.field.listedOffenceSentence', 'en'));
  expect(html).toContain(t('jp.field.unpaidReason', 'en'));
  expect(html).toContain(
    `>${japanOptionLabel(t('jp.option.while-permanent-before-reform', 'en'))}</option>`,
  );
  expect(html).not.toContain('{revocationFrom}');
  const shared = decodeDraft(jp, encodeDraft(jp, answered))!;
  expect(shared.permanentResidence.evidence).toMatchObject({
    listedOffenceSentence: 'while-permanent-before-reform',
    unpaidReason: 'unavoidable',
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
  expect(page(changed)).not.toContain(t('jp.field.unpaidReason', 'en'));
  const sharedChanged = decodeDraft(jp, encodeDraft(jp, changed))!;
  expect(sharedChanged.permanentResidence.evidence).not.toHaveProperty(
    'unpaidReason',
  );
  expect(sharedChanged.permanentResidence.evidence).not.toHaveProperty(
    'listedOffenceSentence',
  );
  expect(reformCheck(changed, 'jp.pr.revocation-public-charges')?.status).toBe(
    'MET',
  );
  expect(reformCheck(changed, 'jp.pr.revocation-conviction')?.status).toBe(
    'MET',
  );
});

test('an old share without the reform answers keeps its current-law result and leaves the new conditions undetermined', () => {
  const old = draft({
    ...prEvidence,
    criminalHistory: 'custody',
    tax: 'unpaid',
  });
  const answered = draft({
    ...old.permanentResidence.evidence,
    listedOffenceSentence: 'while-permanent-from-reform',
    unpaidReason: 'no-intent-to-pay',
  });
  const opened = readPageResult(jp, 'en', encodeDraft(jp, old)).result!;
  expect(opened.columns[0]).toEqual(jp.run(answered, 'en').columns[0]);
  const reform = opened.columns[1].pathways[0].checks;
  for (const id of [
    'jp.pr.revocation-public-charges',
    'jp.pr.revocation-conviction',
  ])
    expect(reform.find((c) => c.id === id)?.status).toBe('UNKNOWN');
});

test.each([
  ['not-a-choice', 'listedOffenceSentence'],
  ['later', 'unpaidReason'],
] as const)(
  'an invalid value %s for %s is rejected on readback',
  (value, name) => {
    const bad = draft({
      ...prEvidence,
      criminalHistory: 'custody',
      tax: 'unpaid',
      [name]: value,
    } as JapanDraft['permanentResidence']['evidence']);
    expect(decodeDraft(jp, encodeDraft(jp, bad))).toBeUndefined();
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
