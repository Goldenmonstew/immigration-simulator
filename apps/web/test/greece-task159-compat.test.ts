import { evaluateGreeceFull } from '@uk-immigration/engine';
import { afterEach, expect, test, vi } from 'vitest';
import { greeceRequest, type GreeceDraft } from '../lib/greece-draft';
import { goldenVisaSections } from '../lib/greece-fields';
import { greeceModule as gr } from '../lib/greece-module';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import { expectBaseline, fingerprint } from './baseline';
import inputs from './fixtures/greece-task159-inputs.json';
import gv04Inputs from './fixtures/greece-gv04-inputs.json';
import review159Inputs from './fixtures/greece-review159-6-inputs.json';

afterEach(() => vi.unstubAllGlobals());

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

function checkInvestorStatuses(
  result: ReturnType<typeof evaluateGreeceFull>,
  changes: ExpectedChanges | undefined,
) {
  const investor = result.columns[0].pathways.find(
    ({ id }) => id === 'GR-GOLDEN-VISA',
  );
  for (const [id, status] of Object.entries(changes ?? {}))
    expect(investor?.checks.find((check) => check.id === id)?.status, id).toBe(
      status,
    );
}

test.each(inputs.cases)(
  'baseline gr / task 159 engine, old draft and share / $name',
  ({ draft, link, changes, engineChanges, investorDetails }) => {
    const { completed, step, version, ...input } = draft as GreeceDraft;
    expect({ completed, step, version }).toEqual({
      completed: true,
      step: 5,
      version: 1,
    });
    const direct = evaluateGreeceFull({ ...input, locale: 'en' });
    checkInvestorStatuses(direct, engineChanges ?? changes);
    expectInvestorDetails(direct, investorDetails);

    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'gr-immigration-draft-v1' ? JSON.stringify(draft) : null,
      setItem: vi.fn(),
    });
    const saved = draftStorage(gr).draft;
    expect(saved).toEqual(draft);
    const check = (draft: GreeceDraft) => {
      const result = gr.run(draft, 'en');
      checkInvestorStatuses(result, changes);
      expectInvestorDetails(result, investorDetails);
      return fingerprint(result);
    };
    const [shared, legacy] = ['#s=', '#draft='].map((fragment) => {
      const draft = linkedResultDraft(gr, fragment + link)?.draft;
      expect(draft?.completed).toBe(true);
      return check(draft!);
    });
    expectBaseline({
      direct: fingerprint(direct),
      saved: check(saved!),
      shared,
      legacy,
    });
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
  const field = goldenVisaSections().gvUse?.find(({ name }) => name === 'use');
  expect(field?.type === 'choice' && [null, ...field.options]).toEqual(
    gv04Inputs.uses,
  );
});

test.each(
  gv04Inputs.rows.flatMap(({ name, cells }) =>
    cells.map((cell, i) => ({ name, use: gv04Inputs.uses[i], ...cell })),
  ),
)(
  'baseline gr / GV-04 property-use share / $name × $use',
  ({ name, use, link, status, pendingDetails }) => {
    const draft = linkedResultDraft(gr, '#s=' + link)?.draft;
    expect(draft?.completed).toBe(true);
    expect(draft?.goldenVisa?.use).toBe(use ?? undefined);
    const output = (['en', 'zh-CN'] as const).map((locale) => {
      const check = investorCheck(draft!, locale, 'GV-04');
      expect(check?.status).toBe(
        use && shortLet.includes(use)
          ? shortLetStatus[name as keyof typeof shortLetStatus]
          : status,
      );
      if (pendingDetails && !(use && shortLet.includes(use)))
        expect(check?.pendingDetails).toEqual(pendingDetails);
      if (
        use === 'long-tourist-sublet-with-services' ||
        use === 'business-office'
      )
        expect(check?.sources).toContainEqual(
          expect.objectContaining({
            srcId: 'SRC-550',
            locator: 'Circular 1/2026, Clarification 7(α), p. 12',
          }),
        );
      return [locale, fingerprint(check)];
    });
    expectBaseline(Object.fromEntries(output));
  },
);

test.each(['long-tourist-sublet-with-services', 'business-office'] as const)(
  'review159-5 accepts %s after full payment and closing without a deposit',
  (use) => {
    const row = gv04Inputs.rows.find(
      ({ name }) => name === 'fully-paid-by-lock-in-cutoff',
    )!;
    const { link } = row.cells[gv04Inputs.uses.indexOf(use)];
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
    for (const [i, { link }] of gv04Inputs.rows[0].cells.entries()) {
      const draft = linkedResultDraft(gr, '#s=' + link)!.draft!;
      const updated = {
        ...draft,
        goldenVisa: { ...draft.goldenVisa, preliminaryContractByCutoff },
      };
      expect(investorCheck(updated, 'en', 'GV-10')?.status).toBe(
        expectedStatus,
      );
      const use = gv04Inputs.uses[i];
      const check = investorCheck(updated, 'en', 'GV-04');
      if (use && shortLet.includes(use))
        expect(check?.status).toBe(expectedStatus);
      else expect(check).toEqual(investorCheck(draft, 'en', 'GV-04'));
    }
  },
);

test.each(review159Inputs.cases)(
  'baseline gr / investor draft, old and current shares / $name',
  ({ name, draft: captured, link }) => {
    const draft = captured as GreeceDraft;
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'gr-immigration-draft-v1' ? JSON.stringify(draft) : null,
      setItem: vi.fn(),
    });
    const stored = draftStorage(gr).draft;
    expect(stored).toEqual(draft);
    const fresh = encodeDraft(gr, stored!);
    const sharedAnswers = JSON.parse(
      Buffer.from(link, 'base64url').toString('utf8'),
    ).draft;
    const withNewInitialChecks =
      name === 'initial-current' || name === 'initial-earlier-completed';
    const needsLockIn = name === 'crossing-renewal-transition-without-lock-in';
    const assess = (input: GreeceDraft | undefined) => {
      expect(input?.completed).toBe(true);
      const request = greeceRequest(input!);
      expect(request.goldenVisa).toEqual(sharedAnswers.goldenVisa);
      expect(request.overseasInvestorMandate).toEqual(
        sharedAnswers.overseasInvestorMandate,
      );

      return Object.fromEntries(
        (['en', 'zh-CN'] as const).map((locale) => {
          const result = gr.run(input!, locale);
          const path = result.columns[0].pathways.find(
            ({ id }) => id === 'GR-GOLDEN-VISA',
          );
          if (withNewInitialChecks || name === 'initial-before-code')
            expect(path?.checks.find(({ id }) => id === 'GV-11')?.status).toBe(
              'UNKNOWN',
            );
          if (withNewInitialChecks) {
            expect(path?.status).toBe('UNKNOWN');
            expect(path?.checks.find(({ id }) => id === 'GV-12')?.status).toBe(
              'UNKNOWN',
            );
            const answered = {
              ...input!,
              goldenVisa: {
                ...input!.goldenVisa,
                investorNationality: 'other-nationality',
                protectionStatus: 'no-protection',
              } as const,
            };
            for (const id of ['GV-11', 'GV-12'])
              expect(investorCheck(answered, locale, id)?.status, id).toBe(
                'MET',
              );
          }
          if (needsLockIn) {
            expect(path).toMatchObject({
              status: 'UNKNOWN',
              pendingDetails: ['PD-308'],
            });
            expect(path?.earliestDate).toBeUndefined();
            const answered = {
              ...input!,
              goldenVisa: {
                ...input!.goldenVisa,
                preliminaryContractByCutoff: true,
              },
            };
            for (const id of ['GV-04', 'GV-10']) {
              expect(
                path?.checks.find((check) => check.id === id),
                id,
              ).toMatchObject({
                status: 'UNKNOWN',
                pendingDetails: ['PD-308'],
              });
              expect(investorCheck(answered, locale, id)?.status, id).toBe(
                'MET',
              );
            }
          }
          return [locale, fingerprint(result)];
        }),
      );
    };
    expectBaseline({
      saved: assess(stored),
      shared: assess(linkedResultDraft(gr, '#s=' + link)?.draft),
      legacy: assess(linkedResultDraft(gr, '#draft=' + link)?.draft),
      newShare: assess(linkedResultDraft(gr, '#s=' + fresh)?.draft),
      encoded: fingerprint(fresh),
    });
  },
);
