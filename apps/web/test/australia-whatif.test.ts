import { afterEach, expect, test, vi } from 'vitest';
import type { AustraliaDraft } from '../lib/australia-draft';
import { australiaModule as au } from '../lib/australia-module';
import { encodeDraft } from '../lib/share';
import { readWhatIfDraft, whatIfDraftHash } from '../lib/whatif';

afterEach(() => vi.unstubAllGlobals());

const readShare = (draft: AustraliaDraft) =>
  readWhatIfDraft(au, '#s=' + encodeDraft(au, draft)).draft!;

test('all-pathway comparisons use the original visa for Hong Kong holding periods', () => {
  const expires = '2026-12-31';
  const draft: AustraliaDraft = {
    ...au.createDraft(),
    simulationDate: expires,
    firstArrival: '2023-01-01',
    trips: [],
    visas: [{ subclass: '482', from: '2023-01-01', to: expires }],
    hongKongPassport: true,
    hongKongPrimaryVisaTerms: true,
    regional: { hongKongOnlySince: '2023-01-01' },
  };
  const whatif = au.whatif!;
  const knobs = { ...whatif.initial(draft), simulationDate: '2027-01-01' };
  const renewed = whatif.apply(draft, knobs, [{ to: expires }]);
  const paths = (value: AustraliaDraft, locale: 'en' | 'zh-CN' = 'en') =>
    au.run(value, locale).columns[0].pathways;
  const held = (value: AustraliaDraft, route: string) =>
    paths(value)
      .find(({ id }) => id === route)!
      .checks.find(({ id }) => id === route + '-time-held');
  expect(held(draft, 'AU-191-HK')?.status).toBe('MET');
  for (const route of ['AU-189-HK', 'AU-191-HK']) {
    const pathway = paths(renewed).find(({ id }) => id === route)!;
    expect(pathway.status).toBe('NOT_MET');
    expect(held(renewed, route)?.status).toBe('NOT_MET');
    expect(held(renewed, route)?.explanation).toContain(expires);
  }
  expect(held(renewed, 'AU-186-TRT')?.status).toBe('MET');
});

test.each([false, true] as const)(
  'local and shared comparisons restore a dated paper fee answer (%s) when returning to its date',
  (exempt) => {
    const evidenceDate = '2026-12-01';
    const draft: AustraliaDraft = {
      ...au.createDraft(),
      completed: true,
      pathway: 'AU-RRV',
      step: 1,
      simulationDate: '2026-12-02',
      rrv: { status: 'current-pr' },
      fees: {
        pacificRegionalPassport: false,
        paperReturnApplication: true,
        paperReturnChargeExemption: {
          paperReturnChargeExempt: exempt,
          paperReturnChargeEvidenceDate: evidenceDate,
        },
      },
    };
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    const local = readWhatIfDraft(au, whatIfDraftHash(au, draft)).draft!;
    expect(local).toEqual(draft);
    const compare = au.whatif!;
    const knobs = compare.initial(local);
    const share = readShare(draft);
    const budget = (value: AustraliaDraft) =>
      au
        .run(value, 'en')
        .columns[0].pathways[0].checks.find(
          ({ id }) => id === 'AU-FEES-APPLICATION',
        )!;
    expect(budget(compare.apply(local, knobs)).status).toBe('UNKNOWN');
    expect(share.fees?.paperReturnChargeExemption).toEqual(
      draft.fees?.paperReturnChargeExemption,
    );
    expect(budget(compare.apply(share, knobs)).status).toBe('UNKNOWN');
    const restored = compare.apply(local, {
      ...knobs,
      simulationDate: evidenceDate,
    });
    expect(restored.fees?.paperReturnChargeExemption).toEqual(
      draft.fees?.paperReturnChargeExemption,
    );
    expect(budget(restored).status).toBe('MET');
    expect(budget(restored).explanation).toContain(
      exempt ? 'AUD 1,475' : 'AUD 1,555',
    );
    expect(budget(restored)).toEqual(
      budget({ ...draft, simulationDate: evidenceDate }),
    );
    expect(
      budget(compare.apply(share, { ...knobs, simulationDate: evidenceDate })),
    ).toEqual(budget(restored));
  },
);

test.each(
  (['onshore', 'offshore'] as const).flatMap((stream) =>
    ['2026-11-24', '2027-06-30', '2027-07-01'].map(
      (simulationDate) => [stream, simulationDate] as const,
    ),
  ),
)(
  'local and shared comparisons restore the %s standard partner fee after sharing on %s',
  (stream, simulationDate) => {
    const evidenceDate = '2026-11-30';
    const key =
      stream === 'onshore'
        ? 'partnerOnshoreStandardFeeConfirmedOn'
        : 'partnerOffshoreStandardFeeConfirmedOn';
    const draft: AustraliaDraft = {
      ...au.createDraft(),
      completed: true,
      pathway: 'AU-PARTNER',
      step: 5,
      simulationDate,
      partner: { stream },
      fees: {
        pacificRegionalPassport: false,
        additionalAdults: 0,
        additionalMinors: 0,
        partnerCategory: 'ordinary',
        [key]: evidenceDate,
      },
    };
    const compare = au.whatif!;
    const knobs = compare.initial(draft);
    const share = readShare(draft);
    const budget = (value: AustraliaDraft) =>
      au
        .run(value, 'en')
        .columns[0].pathways[0].checks.find(
          ({ id }) => id === 'AU-FEES-APPLICATION',
        )!;
    const unchanged = compare.apply(draft, knobs);
    expect(budget(compare.apply(share, knobs))).toEqual(budget(unchanged));
    expect(share.fees?.[key]).toBe(evidenceDate);
    const restored = compare.apply(draft, {
      ...knobs,
      simulationDate: evidenceDate,
    });
    expect(restored.fees?.[key]).toBe(evidenceDate);
    expect(budget(restored).status).toBe('MET');
    expect(budget(restored)).toEqual(
      budget({ ...draft, simulationDate: evidenceDate }),
    );
    // Sharing the changed comparison too must preserve the original date.
    const reshared = readShare(compare.apply(share, knobs));
    expect(
      budget(
        compare.apply(reshared, { ...knobs, simulationDate: evidenceDate }),
      ),
    ).toEqual(budget(restored));
  },
);
