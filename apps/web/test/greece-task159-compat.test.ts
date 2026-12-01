import { evaluateGreeceFull } from '@uk-immigration/engine';
import { afterEach, expect, test, vi } from 'vitest';
import type { GreeceDraft } from '../lib/greece-draft';
import { goldenVisaSections } from '../lib/greece-fields';
import { greeceModule as gr } from '../lib/greece-module';
import { linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import baseline from './fixtures/greece-task159-main.json';
import gv04Baseline from './fixtures/greece-gv04-main.json';

afterEach(() => vi.unstubAllGlobals());

function statuses(result: ReturnType<typeof evaluateGreeceFull>) {
  return Object.fromEntries(
    result.columns[0].pathways.map(({ id, checks }) => [
      id,
      Object.fromEntries(checks.map(({ id, status }) => [id, status])),
    ]),
  );
}

type ExpectedChanges = Partial<
  Record<
    'GV-03' | 'GV-04' | 'GV-10' | 'GV-11' | 'GV-12' | 'C-05' | 'GV-06',
    string
  >
>;

function expectInvestorDetails(
  result: ReturnType<typeof evaluateGreeceFull>,
  details?: Partial<
    Record<string, { pendingDetails: string[]; deadline?: string }>
  >,
) {
  if (!details) return;
  const investor = result.columns[0].pathways.find(
    ({ id }) => id === 'GR-GOLDEN-VISA',
  );
  for (const [id, expected] of Object.entries(details)) {
    const check = investor!.checks.find((check) => check.id === id)!;
    expect(check.pendingDetails ?? [], id).toEqual(expected!.pendingDetails);
    if (expected!.deadline)
      expect(check.explanation, id).toContain(expected!.deadline);
  }
}

function expected(
  mainChecks: Partial<Record<string, string>>,
  changes?: ExpectedChanges,
) {
  return Object.fromEntries(
    Object.entries(mainChecks).map(([path, checks]) => [
      path,
      {
        ...Object.fromEntries(
          checks!.split(' ').map((check) => check.split('=')),
        ),
        ...(path === 'GR-GOLDEN-VISA' && changes),
      },
    ]),
  );
}

// The fixture holds results, stored drafts and encoded fragments produced by
// origin/main. Changes enumerate the intentional Β.5 exceptions per sample.
test.each(baseline.cases)(
  'task 159 keeps every old Greek check status for $name',
  ({
    draft,
    link,
    checks,
    changes,
    engineChecks,
    engineChanges,
    investorDetails,
  }) => {
    const { completed, step, version, ...input } = draft as GreeceDraft;
    expect({ completed, step, version }).toEqual({
      completed: true,
      step: 5,
      version: 1,
    });
    const direct = evaluateGreeceFull({ ...input, locale: 'en' });
    expect(statuses(direct)).toEqual(
      expected(engineChecks ?? checks, engineChanges ?? changes),
    );
    expectInvestorDetails(direct, investorDetails);

    const webChecks = expected(checks, changes);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'gr-immigration-draft-v1' ? JSON.stringify(draft) : null,
      setItem: vi.fn(),
    });
    const saved = draftStorage(gr).draft;
    expect(saved).toEqual(draft);
    const storedResult = gr.run(saved!, 'en');
    expect(statuses(storedResult)).toEqual(webChecks);
    expectInvestorDetails(storedResult, investorDetails);
    for (const fragment of ['#s=', '#draft=']) {
      const shared = linkedResultDraft(gr, fragment + link)?.draft;
      expect(shared?.completed).toBe(true);
      const sharedResult = gr.run(shared!, 'en');
      expect(statuses(sharedResult)).toEqual(webChecks);
      expectInvestorDetails(sharedResult, investorDetails);
    }
  },
);

const shortLet = [
  'short-let-or-short-sublet',
  'sharing-economy-short-let',
  'short-sublet',
];
const shortLetStatus = {
  'other-zone-two-properties': 'UNKNOWN',
  'fully-paid-by-lock-in-cutoff': 'MET',
  'high-zone-replacement': 'UNKNOWN',
  'late-replacement': 'NOT_MET',
  'missing-deposit-date': 'UNKNOWN',
  'initial-filing-before-completion': 'UNKNOWN',
};

const investorCheck = (
  draft: GreeceDraft,
  locale: 'en' | 'zh-CN',
  id: string,
) =>
  gr
    .run(draft, locale)
    .columns[0].pathways[0].checks.find((check) => check.id === id);

test('review159-4 old links cover every property use choice and a blank answer', () => {
  const field = goldenVisaSections({
    simulationDate: '2026-11-23',
  }).gvUse?.find(({ name }) => name === 'use');
  expect(field?.type === 'choice' && [null, ...field.options]).toEqual(
    gv04Baseline.uses,
  );
});

test.each(
  gv04Baseline.rows.flatMap(({ name, cells }) =>
    cells.map((cell, i) => ({ name, use: gv04Baseline.uses[i], ...cell })),
  ),
)(
  'review159-4 GV-04 from origin/main link: $name × $use',
  ({ name, use, link, status, currentStatus, pendingDetails }) => {
    const draft = linkedResultDraft(gr, '#s=' + link)?.draft;
    expect(draft?.completed).toBe(true);
    expect(draft?.goldenVisa?.use).toBe(use ?? undefined);
    for (const locale of ['en', 'zh-CN'] as const) {
      const check = investorCheck(draft!, locale, 'GV-04');
      if (use && shortLet.includes(use))
        expect(check?.status).toBe(
          shortLetStatus[name as keyof typeof shortLetStatus],
        );
      else
        expect(check).toEqual({
          ...gv04Baseline.checks[locale],
          status: currentStatus ?? status,
          ...(currentStatus && {
            sources: [
              ...gv04Baseline.checks[locale].sources,
              expect.objectContaining({
                srcId: 'SRC-550',
                locator: 'Circular 1/2026, Clarification 7(α), p. 12',
              }),
            ],
          }),
          ...(pendingDetails && { pendingDetails }),
        });
    }
  },
);

test.each(['long-tourist-sublet-with-services', 'business-office'] as const)(
  'review159-5 accepts %s after full payment and closing without a deposit',
  (use) => {
    const row = gv04Baseline.rows.find(
      ({ name }) => name === 'fully-paid-by-lock-in-cutoff',
    )!;
    const { link } = row.cells[gv04Baseline.uses.indexOf(use)];
    const original = JSON.parse(
      Buffer.from(link, 'base64url').toString('utf8'),
    );
    Object.assign(original.draft.goldenVisa, {
      closingDate: '2024-08-30',
      acquisition: 'purchase',
      title: 'sole',
      registeredTransferEvidence: true,
      e9DeclarationCopy: true,
      fullyPaidAndConditionsReleased: true,
      payment: 'bank-transfer',
      payer: 'applicant',
      notarialEvidence: true,
    });
    const draft = linkedResultDraft(
      gr,
      '#s=' + Buffer.from(JSON.stringify(original)).toString('base64url'),
    )?.draft;
    expect(draft?.completed).toBe(true);
    expect(draft?.goldenVisa).not.toHaveProperty('depositPercent');
    expect(draft?.goldenVisa).not.toHaveProperty('depositDate');
    for (const locale of ['en', 'zh-CN'] as const)
      for (const id of ['GV-03', 'GV-04', 'GV-10'])
        expect(investorCheck(draft!, locale, id)?.status, id).toBe('MET');
  },
);

test.each([
  [false, 'NOT_MET'],
  [true, 'MET'],
] as const)(
  'review159-4 completing lock-in evidence (%s) changes GV-10 and only the short-let use',
  (preliminaryContractByCutoff, expectedStatus) => {
    for (const [i, { link }] of gv04Baseline.rows[0].cells.entries()) {
      const draft = linkedResultDraft(gr, '#s=' + link)!.draft!;
      const updated = {
        ...draft,
        goldenVisa: { ...draft.goldenVisa, preliminaryContractByCutoff },
      };
      expect(investorCheck(updated, 'en', 'GV-10')?.status).toBe(
        expectedStatus,
      );
      const use = gv04Baseline.uses[i];
      const check = investorCheck(updated, 'en', 'GV-04');
      if (use && shortLet.includes(use))
        expect(check?.status).toBe(expectedStatus);
      else expect(check).toEqual(investorCheck(draft, 'en', 'GV-04'));
    }
  },
);
