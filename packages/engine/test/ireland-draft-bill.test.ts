import { describe, expect, test } from 'vitest';
import { evaluateIrelandDraftBill, evaluateIrelandFull } from '../src';
import { addDays } from '../src/dates';
import type {
  CountryPathway,
  IrelandCitizenship,
  IrelandFullPathwayId,
  IrelandFullRequest,
} from '../src';

// The 2026 Citizenship Bill column (No. 122 of 2026, SRC-826; tasks 151, 257).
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
const answered: IrelandCitizenship = { draftStateDebt: false };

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

describe('ordinary naturalisation under the Bill', () => {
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
      expect.arrayContaining(['PD-111', 'PD-490', 'PD-492', 'PD-496']),
    );
  });

  // s8 (p11) applies s15C to the two years and leaves its days alone: 70 in
  // all, and up to 30 more that the Minister may accept. Each trip is `days`
  // full days, one in each of the two years.
  test.each([
    [30, 30, 'MET'],
    [35, 35, 'MET'],
    [35, 36, 'UNKNOWN'],
    [50, 50, 'UNKNOWN'],
    [50, 51, 'NOT_MET'],
    [60, 60, 'NOT_MET'],
  ] as const)(
    'absences of %i and %i days in the two years are counted together: %s',
    (first, second, expected) => {
      const trip = (departed: string, days: number) => ({
        departed,
        returned: addDays(departed, days + 1),
      });
      const request = {
        permissions: [{ kind: 'stamp4' as const, from: '2010-01-01' }],
        trips: [trip('2025-01-10', first), trip('2026-01-10', second)],
      };
      for (const id of ['IE-NATURALISATION', 'IE-SPOUSE'] as const) {
        const pathway = draft(id, { ...request, marriedOn: '2015-01-01' });
        const absences = check(pathway, 'IE-NAT-ABSENCES');
        expect(absences).toMatchObject({
          status: expected,
          explanation: expect.stringContaining(
            `${first + second} days absent in those 2 years in total`,
          ),
        });
        expect(absences?.pendingDetails?.includes('PD-111') ?? false).toBe(
          expected === 'UNKNOWN',
        );
        expect(pathway.timeStatus).toBe(expected === 'NOT_MET' ? 'FUTURE' : expected);
        // The current law counts the final year alone.
        expect(
          status(current(id, { ...request, marriedOn: '2015-01-01' }), 'IE-NAT-ABSENCES'),
        ).toBe('MET');
      }
    },
  );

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
    expect(pathway.pendingDetails).not.toContain('PD-460');
    expect(check(pathway, 'IE-NAT-CONTINUOUS')?.sources).toContainEqual({
      srcId: 'SRC-826',
      locator: 's9(c): new s16A(1)(e) (p12)',
    });
    expect(pathway.assumptions.join(' ')).toContain('Section 9 of the Bill');
    // The Bill has no exception for applications already made.
    expect(now.assumptions.join(' ')).toContain(
      'no exception written for applications already made',
    );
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

  // s11(3) (p13): four conditions wait for a ministerial order, the rest
  // starts on enactment; the Bill has no transitional provision.
  test('commencement says what starts when and that applications already made are not covered', () => {
    for (const id of ['IE-NATURALISATION', 'IE-SPOUSE'] as const) {
      const commencement = check(draft(id), 'IE-DRAFT-COMMENCEMENT');
      expect(commencement).toMatchObject({
        status: 'UNKNOWN',
        kind: 'information',
        pendingDetails: ['PD-490'],
      });
      expect(commencement?.sources.map(({ srcId }) => srcId)).toEqual([
        'SRC-826',
        'SRC-826',
        'SRC-827',
      ]);
      const explanation = commencement?.explanation;
      expect(explanation).toContain('The Bill is not law');
      expect(explanation).toContain(
        id === 'IE-NATURALISATION'
          ? 'resources, debts and fines, language and civics start on dates set by ministerial order'
          : '; language and civics start on dates set by ministerial order',
      );
      expect(explanation).toContain('does not say what happens to applications already made');
      expect(explanation).toContain('but that is not in the text');
    }
  });

  test('immigration history, resources, language and civics stay to be confirmed; no debt is met', () => {
    const pathway = draft('IE-NATURALISATION', { citizenship: answered });
    expect(
      pathway.checks
        .filter(({ id }) => id.startsWith('IE-DRAFT-'))
        .map((item) => [item.id, item.status, item.pendingDetails]),
    ).toEqual([
      ['IE-DRAFT-IMMIGRATION-HISTORY', 'UNKNOWN', ['PD-495']],
      ['IE-DRAFT-RESOURCES', 'UNKNOWN', ['PD-490', 'PD-493']],
      ['IE-DRAFT-DEBTS', 'MET', undefined],
      ['IE-DRAFT-LANGUAGE', 'UNKNOWN', ['PD-490', 'PD-494']],
      ['IE-DRAFT-CIVICS', 'UNKNOWN', ['PD-490', 'PD-494']],
      ['IE-DRAFT-COMMENCEMENT', 'UNKNOWN', ['PD-490']],
    ]);
    expect(pathway.status).toBe('UNKNOWN');
    expect(check(pathway, 'IE-DRAFT-RESOURCES')?.explanation).toContain(
      'whether any in the 2 years before filing came to no more than 6 months',
    );
    // The duty to keep meeting conditions until the decision is not in the Bill.
    expect(pathway.notChecked?.join(' ')).not.toContain('until the decision');
  });

  // A debt matters only once the order is made and may be waived (s15(1D)),
  // so it does not bar the pathway (PD-490).
  test('a debt stays to be confirmed and says it would not be met once in force', () => {
    const debt = draft('IE-NATURALISATION', {
      citizenship: { draftStateDebt: true },
    });
    expect(check(debt, 'IE-DRAFT-DEBTS')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-490'],
      explanation: expect.stringContaining('once this starts it is not met'),
    });
    expect(debt.status).toBe('UNKNOWN');
    const blank = check(draft('IE-NATURALISATION'), 'IE-DRAFT-DEBTS');
    expect(blank?.status).toBe('UNKNOWN');
    expect(blank?.explanation).not.toContain('You answered yes');
  });

  // The current law's note that there is no language test or income minimum
  // would contradict the conditions above; the evidence covers two years.
  test('the note on other requirements and the evidence period follow the Bill', () => {
    const now = current('IE-NATURALISATION');
    const pathway = draft('IE-NATURALISATION');
    expect(status(now, 'IE-A11')).toBe('MET');
    expect(check(pathway, 'IE-A11')).toBeUndefined();
    expect(check(now, 'IE-A08')?.explanation).toContain('The year before filing spans');
    expect(check(pathway, 'IE-A08')?.explanation).toContain('The 2 years before filing span');
  });
});

describe('spouse naturalisation under the Bill', () => {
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

  test('no resources or debt condition (s5); immigration history, language and civics apply', () => {
    const pathway = draft('IE-SPOUSE', { citizenship: { draftStateDebt: true } });
    expect(
      pathway.checks
        .filter(({ id }) => id.startsWith('IE-DRAFT-'))
        .map(({ id }) => id),
    ).toEqual([
      'IE-DRAFT-IMMIGRATION-HISTORY',
      'IE-DRAFT-LANGUAGE',
      'IE-DRAFT-CIVICS',
      'IE-DRAFT-COMMENCEMENT',
    ]);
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
  expect(result.columns[0].id).toBe('ie.citizenship-bill-2026-12');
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

test('the current law column ignores the Bill answer', () => {
  for (const id of ['IE-NATURALISATION', 'IE-SPOUSE'] as const)
    for (const draftStateDebt of [true, false])
      expect(
        evaluateIrelandFull({ ...base, citizenship: { draftStateDebt }, pathways: [id] }),
      ).toEqual(evaluateIrelandFull({ ...base, pathways: [id] }));
});

test.each([
  ['zh-CN', '没有写怎样才算', '按 EU Treaty Rights 申请被拒', '没有写已获批的豁免是否继续有效'],
  ['en', 'does not say what that means', 'an EU Treaty Rights application that was refused', 'does not say whether a waiver already granted carries over'],
] as const)('the Bill column states what the Bill leaves open in %s', (locale, history, exclusions, waiver) => {
  for (const id of ['IE-NATURALISATION', 'IE-SPOUSE'] as const) {
    const pathway = draft(id, { locale });
    expect(check(pathway, 'IE-DRAFT-IMMIGRATION-HISTORY')?.explanation).toContain(history);
    expect(pathway.notChecked).toEqual([expect.stringContaining(exclusions)]);
    expect(pathway.notChecked?.[0]).toContain('PD-496');
    expect(current(id, { locale }).notChecked ?? []).toEqual([]);
  }
  const waived = draft('IE-SPOUSE', {
    locale,
    citizenship: { spouse: { waiver: 'granted', waivedConditions: ['marriage'] } },
  });
  expect(waived.summary).toContain(waiver);
  expect(waived.pendingDetails).toContain('PD-498');
});

test('Chinese wording for the Bill column', () => {
  const zh = evaluateIrelandDraftBill({
    ...base,
    locale: 'zh-CN',
    pathways: ['IE-NATURALISATION'],
  }).columns[0];
  expect(zh.title).toBe('入籍法案（2026 年第 122 号，尚未成为法律）');
  expect(zh.pathways[0].summary).toContain('尚未成为法律');
  expect(check(zh.pathways[0], 'IE-NAT-ABSENCES')?.title).toContain('这 2 年里合计不在境内 0 天');
});
