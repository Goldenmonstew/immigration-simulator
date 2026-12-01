import { describe, expect, test } from 'vitest';
import { evaluateIrelandDraftBill, evaluateIrelandFull } from '../src';
import type {
  CountryPathway,
  IrelandCitizenship,
  IrelandFullPathwayId,
  IrelandFullRequest,
} from '../src';

// The 2026 draft bill column (General Scheme, SRC-098; task 151).
const day = '2026-11-23';
const base: IrelandFullRequest = {
  simulationDate: day,
  permissions: [{ kind: 'stamp4', from: '2021-01-01' }],
  trips: [],
  marriedOn: '2023-11-23',
  dateOfBirth: '1985-01-01',
  currentLocation: 'state',
  locale: 'en',
};
const answered: IrelandCitizenship = {
  draftScheduleOffence: false,
  draftWelfare: 'none',
  draftStateDebt: false,
};

function draft(
  id: IrelandFullPathwayId,
  request: Partial<IrelandFullRequest> = {},
): CountryPathway {
  return evaluateIrelandDraftBill({ ...base, ...request, pathways: [id] })
    .columns[0].pathways[0];
}
function current(
  id: IrelandFullPathwayId,
  request: Partial<IrelandFullRequest> = {},
): CountryPathway {
  return evaluateIrelandFull({ ...base, ...request, pathways: [id] }).columns[0]
    .pathways[0];
}
const status = (pathway: CountryPathway, id: string) =>
  pathway.checks.find((check) => check.id === id)?.status;
const check = (pathway: CountryPathway, id: string) =>
  pathway.checks.find((item) => item.id === id);

describe('ordinary naturalisation under the draft bill', () => {
  test('two years continuous plus six of the ten before: the earliest date moves to 2029-01-02', () => {
    // Current law: 1 year plus 4 of the 8 before it, met on the simulation date.
    expect(status(current('IE-NATURALISATION'), 'IE-NAT-PRIOR')).toBe('MET');
    const pathway = draft('IE-NATURALISATION');
    // From 2027-01-02 back ten years holds 2020-02-29 and 2024-02-29:
    // 2190 + 2 days, the stamp from 2021-01-01 reaching them on 2027-01-01.
    expect(pathway).toMatchObject({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2029-01-02',
    });
    expect(status(pathway, 'IE-NAT-CONTINUOUS')).toBe('MET');
    expect(status(pathway, 'IE-NAT-PRIOR')).toBe('NOT_MET');
    expect(check(pathway, 'IE-NAT-PRIOR')?.title).toContain(
      'in the 10 years before that (2014-11-23 to 2024-11-22); 2190 days are needed',
    );
    expect(pathway.summary).toContain('2028-12-31');
    expect(pathway.summary).toContain('PD-490');
    expect(pathway.pendingDetails).toEqual(
      expect.arrayContaining(['PD-490', 'PD-491', 'PD-492', 'PD-496']),
    );
  });

  test('absences: more than 100 days in either year exceeds both modelled readings', () => {
    const short = [{ departed: '2025-07-01', returned: '2025-07-12' }];
    const long = [{ departed: '2025-01-01', returned: '2025-04-15' }];
    const old = {
      permissions: [{ kind: 'stamp4' as const, from: '2010-01-01' }],
    };
    // A short trip is fine under s15C now, uncertain in two years (PD-491).
    expect(
      status(
        current('IE-NATURALISATION', { ...old, trips: short }),
        'IE-NAT-ABSENCES',
      ),
    ).toBe('MET');
    const uncertain = draft('IE-NATURALISATION', { ...old, trips: short });
    expect(status(uncertain, 'IE-NAT-ABSENCES')).toBe('UNKNOWN');
    expect(check(uncertain, 'IE-NAT-ABSENCES')?.pendingDetails).toEqual([
      'PD-491',
    ]);
    expect(uncertain.timeStatus).toBe('UNKNOWN');
    // 103 days in the earlier of the two years: outside today's final year,
    // but over s15C's allowance in that year of the draft's two.
    expect(
      status(
        current('IE-NATURALISATION', { ...old, trips: long }),
        'IE-NAT-ABSENCES',
      ),
    ).toBe('MET');
    const over = check(
      draft('IE-NATURALISATION', { ...old, trips: long }),
      'IE-NAT-ABSENCES',
    );
    expect(over).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringContaining('exceeds both modelled allowances'),
    });
    expect(over?.explanation).toContain('the legal allowance is still to be confirmed');
    expect(over?.explanation).toContain('the Minister to accept exceptional circumstances');
    expect(status(draft('IE-NATURALISATION', old), 'IE-NAT-ABSENCES')).toBe(
      'MET',
    );
  });

  test('temporary protection is left out on both readings', () => {
    const permissions = [
      {
        kind: 'temporary-protection' as const,
        from: '2020-03-15',
        to: '2026-06-30',
      },
      { kind: 'stamp4-tpts' as const, from: '2026-07-01' },
    ];
    // Current law: the wider reading counts it (PD-460).
    const now = current('IE-NATURALISATION', { permissions });
    expect(status(now, 'IE-NAT-PRIOR')).toBe('UNKNOWN');
    expect(now.pendingDetails).toContain('PD-460');
    const pathway = draft('IE-NATURALISATION', { permissions });
    expect(status(pathway, 'IE-NAT-CONTINUOUS')).toBe('NOT_MET');
    expect(status(pathway, 'IE-NAT-PRIOR')).toBe('NOT_MET');
    expect(pathway.pendingDetails).toContain('PD-496');
    expect(pathway.pendingDetails).not.toContain('PD-460');
    expect(pathway.assumptions.join(' ')).toContain('Head 9');
  });

  test('registration exemption evidence does not make temporary protection reckonable', () => {
    const from = '2018-01-01';
    const permissions = [{ kind: 'temporary-protection' as const, from }];
    const evidence: Partial<IrelandFullRequest> = {
      registration: { basis: 'exempt' },
      citizenship: {
        residence: [{ from, basis: 'reckonable' }],
        unregisteredResidenceEvidence: [{ from, to: day }],
      },
    };
    for (const id of ['IE-NATURALISATION', 'IE-SPOUSE'] as const) {
      const withoutEvidence = { permissions, marriedOn: from };
      const withEvidence = { ...withoutEvidence, ...evidence };
      const original = draft(id, withoutEvidence);
      const withOverlap = draft(id, withEvidence);
      const law = current(id, withEvidence);
      const independent = draft(id, {
        ...withEvidence,
        permissions: [...permissions, { kind: 'stamp4', from }],
      });
      for (const checkId of ['IE-NAT-CONTINUOUS', 'IE-NAT-PRIOR']) {
        expect(status(original, checkId)).toBe('NOT_MET');
        expect(status(withOverlap, checkId)).toBe('NOT_MET');
        expect(status(law, checkId)).toBe('MET');
        // An independently reckonable permission still covers the same days.
        expect(status(independent, checkId)).toBe('MET');
      }
    }
  });

  test('the transition information distinguishes the new periods from the s16A saving', () => {
    for (const id of ['IE-NATURALISATION', 'IE-SPOUSE'] as const) {
      const transition = check(draft(id), 'IE-DRAFT-COMMENCEMENT');
      expect(transition).toMatchObject({
        status: 'UNKNOWN',
        kind: 'information',
        pendingDetails: ['PD-490'],
        sources: [{ srcId: 'SRC-098', locator: expect.stringContaining('Head 5') }],
      });
      const explanation = transition?.explanation;
      expect(explanation).toContain('different provisions may start on different dates');
      expect(explanation).toContain('do not say which periods apply');
      expect(explanation).toContain('s16A changes do not apply to applications already filed');
    }
  });

  test('self-sufficiency, offences, language and civics', () => {
    const blank = draft('IE-NATURALISATION');
    for (const id of [
      'IE-DRAFT-INCOME',
      'IE-DRAFT-WELFARE',
      'IE-DRAFT-DEBTS',
      'IE-DRAFT-OFFENCES',
      'IE-DRAFT-LANGUAGE',
      'IE-DRAFT-CIVICS',
    ])
      expect(status(blank, id)).toBe('UNKNOWN');
    expect(check(blank, 'IE-DRAFT-COMMENCEMENT')).toMatchObject({
      status: 'UNKNOWN',
      kind: 'information',
      pendingDetails: ['PD-490'],
    });
    const met = draft('IE-NATURALISATION', { citizenship: answered });
    expect(status(met, 'IE-DRAFT-WELFARE')).toBe('MET');
    expect(status(met, 'IE-DRAFT-DEBTS')).toBe('MET');
    expect(status(met, 'IE-DRAFT-OFFENCES')).toBe('MET');
    // The minimum income and the standards are not prescribed yet.
    expect(status(met, 'IE-DRAFT-INCOME')).toBe('UNKNOWN');
    expect(status(met, 'IE-DRAFT-LANGUAGE')).toBe('UNKNOWN');
    expect(status(met, 'IE-DRAFT-CIVICS')).toBe('UNKNOWN');
    expect(met.status).toBe('UNKNOWN');
    for (const welfare of ['within-limit', 'over-limit'] as const)
      expect(
        status(
          draft('IE-NATURALISATION', {
            citizenship: { ...answered, draftWelfare: welfare },
          }),
          'IE-DRAFT-WELFARE',
        ),
      ).toBe('UNKNOWN');
    const stillReceiving = check(
      draft('IE-NATURALISATION', { citizenship: { draftWelfare: 'over-limit' } }),
      'IE-DRAFT-WELFARE',
    );
    expect(stillReceiving?.explanation).toContain('whether s15(4) allows the Minister to grant while payments continue is unclear');
    const debt = draft('IE-NATURALISATION', {
      citizenship: { ...answered, draftStateDebt: true },
    });
    expect(status(debt, 'IE-DRAFT-DEBTS')).toBe('NOT_MET');
    expect(debt.status).toBe('NOT_MET');
    const offence = draft('IE-NATURALISATION', {
      citizenship: { ...answered, draftScheduleOffence: true },
    });
    expect(status(offence, 'IE-DRAFT-OFFENCES')).toBe('NOT_MET');
    expect(offence.notChecked?.join(' ')).toContain('PD-497');
  });
});

describe('spouse naturalisation under the draft bill', () => {
  test('five years of marriage, two years continuous and three of the five before', () => {
    const now = current('IE-SPOUSE');
    expect(status(now, 'IE-SPOUSE-MARRIAGE')).toBe('MET');
    const pathway = draft('IE-SPOUSE');
    expect(status(pathway, 'IE-SPOUSE-MARRIAGE')).toBe('NOT_MET');
    expect(check(pathway, 'IE-SPOUSE-MARRIAGE')?.title).toContain('2028-11-23');
    expect(status(pathway, 'IE-NAT-CONTINUOUS')).toBe('MET');
    expect(status(pathway, 'IE-NAT-PRIOR')).toBe('MET');
    expect(pathway).toMatchObject({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2028-11-23',
    });
  });

  test('no self-sufficiency condition; offences, language and civics apply', () => {
    const pathway = draft('IE-SPOUSE', { citizenship: answered });
    const ids = pathway.checks.map(({ id }) => id);
    expect(ids).not.toContain('IE-DRAFT-INCOME');
    expect(ids).not.toContain('IE-DRAFT-WELFARE');
    expect(ids).not.toContain('IE-DRAFT-DEBTS');
    expect(status(pathway, 'IE-DRAFT-OFFENCES')).toBe('MET');
    expect(status(pathway, 'IE-DRAFT-LANGUAGE')).toBe('UNKNOWN');
    expect(status(pathway, 'IE-DRAFT-CIVICS')).toBe('UNKNOWN');
  });

  test('a marriage waiver projects only the remaining residence conditions', () => {
    const request: Partial<IrelandFullRequest> = {
      marriedOn: '2026-11-23',
      permissions: [{ kind: 'stamp4', from: '2025-11-29' }],
      citizenship: {
        spouse: { waiver: 'granted', waivedConditions: ['marriage'] },
      },
    };
    expect(draft('IE-SPOUSE', request)).toMatchObject({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2030-11-30',
    });
    const uncertain = draft('IE-SPOUSE', {
      ...request,
      citizenship: {
        spouse: { ...request.citizenship?.spouse, postingUnconfirmed: true },
      },
    });
    expect(uncertain.timeStatus).toBe('UNKNOWN');
    expect(uncertain.timeEarliestDate).toBeUndefined();
  });
});

test('the column lists other selected pathways as not assessed in it', () => {
  const result = evaluateIrelandDraftBill({
    ...base,
    pathways: ['IE-NATURALISATION', 'IE-PROTECTION', 'IE-STAMP5'],
  });
  expect(result.columns).toHaveLength(1);
  expect(result.columns[0].id).toBe('ie.general-scheme-2026-09');
  expect(result.columns[0].title).toContain('not law');
  expect(
    result.columns[0].pathways.map(({ id, status }) => `${id} ${status}`),
  ).toEqual([
    'IE-NATURALISATION UNKNOWN',
    'IE-DRAFT-OTHER-CITIZENSHIP NOT_APPLICABLE',
    'IE-DRAFT-NOT-COVERED NOT_APPLICABLE',
  ]);
  expect(result.columns[0].pathways[1].summary).toContain('refugees');
  expect(result.columns[0].pathways[2].summary).toContain('Stamp 5');
});

test('the current law column ignores the draft bill answers', () => {
  for (const id of ['IE-NATURALISATION', 'IE-SPOUSE'] as const)
    for (const citizenship of [
      answered,
      {
        draftScheduleOffence: true,
        draftWelfare: 'over-limit',
        draftStateDebt: true,
      } as const,
    ])
      expect(
        evaluateIrelandFull({ ...base, citizenship, pathways: [id] }),
      ).toEqual(evaluateIrelandFull({ ...base, pathways: [id] }));
});

test.each([
  ['zh-CN', '是否需要定罪仍待确认', '复核后仍被认定无权入境或居住', '事后发现本人原本无权行使该权利'],
  ['en', 'still to be confirmed, including whether a conviction is required', 'still found to have no right to enter or reside after review', 'later found not to have been entitled to exercise that right'],
] as const)('review151-2: the draft states the pending Schedule 1 standard and Head 9 exclusions in %s', (locale, offence, review, right) => {
  for (const id of ['IE-NATURALISATION', 'IE-SPOUSE'] as const) {
    const pathway = draft(id, { locale });
    expect(check(pathway, 'IE-DRAFT-OFFENCES')).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining(offence),
      pendingDetails: ['PD-495'],
    });
    const exclusions = pathway.notChecked?.find((line) => line.includes('PD-496'));
    expect(exclusions).toContain(review);
    expect(exclusions).toContain(right);
    expect(current(id, { locale }).notChecked ?? []).toEqual([]);
  }
});

test('Chinese wording for the draft column', () => {
  const zh = evaluateIrelandDraftBill({
    ...base,
    locale: 'zh-CN',
    pathways: ['IE-NATURALISATION'],
  }).columns[0];
  expect(zh.title).toBe('修法草案（General Scheme 2026，尚未立法）');
  expect(zh.pathways[0].summary).toContain('尚未立法');
  expect(check(zh.pathways[0], 'IE-NAT-ABSENCES')?.title).toContain('PD-491');
});
