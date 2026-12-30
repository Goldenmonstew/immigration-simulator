import { incomeSupportPeriods } from '@uk-immigration/policy-data';
import { fixtures } from '@uk-immigration/policy-data/fixtures';
import { describe, expect, test } from 'vitest';
import { evaluate } from '../src/evaluate';
import {
  clEnglish,
  clFamilyFinancial,
  clFamilyRelationship,
  clFamilyResidence,
  clGtResidence,
  clHkbnoResidence5Y,
  clKol,
  clScope,
} from '../src/rules/current-law';
import type {
  FamilyMaintenanceAnswers,
  ImmigrationEpisode,
  PersonTimeline,
} from '../src/types';
import { run, timeline } from './helpers';

// Current-law main applicants added in Phase 4.2 (contracts §12).

const on = (
  route: ImmigrationEpisode['route'],
  validFrom: string,
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route,
  role: 'MAIN',
  validFrom,
  validTo: '2031-12-31',
  ...extra,
});

const currentLaw = (
  overrides: Partial<PersonTimeline>,
  simulationDate: string,
) =>
  evaluate({ timeline: timeline(overrides), simulationDate }).byRuleSet[
    'current-law-2026-11'
  ]!;

describe('Hong Kong BN(O) (SRC-020)', () => {
  const bno = (validFrom: string, extra: Partial<ImmigrationEpisode> = {}) => ({
    episodes: [on('HONG_KONG_BNO', validFrom, extra)],
    english: { cefrLevel: 'B1' as const },
  });

  test('CL-SCOPE: a main applicant is in scope, a dependant without dependantOf is not', () => {
    expect(run(clScope, bno('2021-02-01')).status).toBe('PASS');
    // A dependant without dependantOf (contracts §15).
    const dependant = run(clScope, bno('2021-02-01', { role: 'DEPENDANT' }));
    expect(dependant.status).toBe('UNKNOWN');
    expect(dependant.explanation).toContain(
      '未填写是作为主申请人的伴侣、子女还是亲属',
    );
    expect(
      currentLaw(bno('2021-02-01', { role: 'DEPENDANT' }), '2026-02-01')
        .outcome,
    ).toBe('INSUFFICIENT_INFORMATION');
  });

  test('5 years to the day: likely eligible on the 5-year pathway', () => {
    expect(
      run(clHkbnoResidence5Y, bno('2021-02-01'), '2026-02-01').status,
    ).toBe('PASS');
    expect(currentLaw(bno('2021-02-01'), '2026-02-01')).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-02-01',
    });
  });

  test('a day short: the completion date is a CR 1.1 reference', () => {
    const short = run(clHkbnoResidence5Y, bno('2021-02-02'), '2026-02-01');
    expect(short.status).toBe('PASS');
    expect(short.explanation).toContain('2026-02-02');
    expect(currentLaw(bno('2021-02-02'), '2026-02-01')).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-02-01',
    });
  });

  test('time on another route to settlement counts, a student’s does not (HK 62.1(b))', () => {
    const before = (route: ImmigrationEpisode['route']) =>
      run(
        clHkbnoResidence5Y,
        {
          episodes: [
            on(route, '2019-01-01', { validTo: '2022-12-31' }),
            on('HONG_KONG_BNO', '2023-01-01'),
          ],
        },
        '2026-11-04',
      );
    expect(before('SKILLED_WORKER')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('自 2019-01-01 起'),
    });
    const student = before('STUDENT');
    expect(student.status).toBe('FAIL');
    expect(student.explanation).toContain('自 2023-01-01 起');
    expect(student.assumptions?.join()).toContain('不是可以定居的路线');
    expect(
      run(clHkbnoResidence5Y, bno('2023-01-01'), '2026-11-04').assumptions,
    ).toEqual([]);
  });

  test('181 days abroad in 12 months restarts the period (HK 63.1, CR 3.1)', () => {
    const result = run(
      clHkbnoResidence5Y,
      {
        ...bno('2021-02-01'),
        absences: [{ from: '2022-01-01', to: '2022-07-02' }],
      },
      '2026-02-01',
    );
    expect(result.status).toBe('FAIL');
    expect(result.explanation).toContain('2027-07-02');
  });

  test('English is B1 before and after 2027-03-26 (HK 60.1)', () => {
    for (const date of ['2027-03-25', '2027-03-26']) {
      const b1 = run(clEnglish, bno('2021-02-01'), date);
      expect(b1.status).toBe('PASS');
      expect(b1.explanation).toContain('HK 60.1');
      expect(
        run(
          clEnglish,
          { ...bno('2021-02-01'), english: { cefrLevel: 'A2' } },
          date,
        ).status,
      ).toBe('FAIL');
    }
    // No B2 note on a projected date after 2027-03-26.
    expect(
      currentLaw(bno('2023-01-01'), '2026-11-04').assumptions.join(),
    ).not.toContain('B2');
  });

  test('Long Residence alongside still needs B2 from 2027-03-26 (LR 13.1(b))', () => {
    const episodes = [
      on('STUDENT', '2017-01-01', { validTo: '2023-12-31' }),
      on('HONG_KONG_BNO', '2024-01-01'),
    ];
    const b1 = currentLaw(
      { episodes, english: { cefrLevel: 'B1' } },
      '2027-06-01',
    );
    expect(b1).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2028-12-04',
    });
    expect(b1.assumptions.join()).toContain('LR 13.1(b)');
    expect(
      currentLaw({ episodes, english: { cefrLevel: 'B2' } }, '2027-06-01'),
    ).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 10 });
    expect(
      currentLaw({ episodes, english: { cefrLevel: 'B1' } }, '2027-03-25'),
    ).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 10 });
  });

  test('Life in the UK: HK 61.1, missing is unknown', () => {
    expect(run(clKol, bno('2021-02-01')).explanation).toContain('HK 61.1');
    expect(
      run(clKol, { ...bno('2021-02-01'), lifeInTheUk: undefined }).status,
    ).toBe('UNKNOWN');
  });
});

describe('Global Talent (SRC-021)', () => {
  const gt = (
    validFrom: string,
    extra: Partial<ImmigrationEpisode> = {
      globalTalentEndorsement: 'ARTS_COUNCIL_ENGLAND',
      globalTalentCriteria: 'EXCEPTIONAL_TALENT',
    },
  ) => ({
    episodes: [on('GLOBAL_TALENT', validFrom, extra)],
    english: { cefrLevel: 'B1' as const },
  });

  test('CL-SCOPE: a main applicant is in scope, a dependant is not', () => {
    expect(run(clScope, gt('2023-11-04')).status).toBe('PASS');
    expect(run(clScope, gt('2023-11-04', { role: 'DEPENDANT' })).status).toBe(
      'UNKNOWN',
    );
  });

  test('exceptional talent: 3 years to the day is likely eligible; a day short uses CR 1.1', () => {
    expect(currentLaw(gt('2023-11-04'), '2026-11-04')).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 3,
      earliestDate: '2026-11-04',
    });
    const short = run(clGtResidence, gt('2023-11-05'), '2026-11-04');
    expect(short.status).toBe('PASS');
    expect(short.explanation).toContain('GT 11.1(b)');
    expect(currentLaw(gt('2023-11-05'), '2026-11-04')).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 3,
      earliestDate: '2026-11-04',
    });
  });

  test('3 years for research bodies and prizes, 5 for exceptional promise (GT 11.1–11.2)', () => {
    const years = (extra: Partial<ImmigrationEpisode>) =>
      currentLaw(gt('2021-11-04', extra), '2026-11-04');
    expect(years({ globalTalentEndorsement: 'RESEARCH_BODY' })).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 3,
    });
    expect(years({ globalTalentEndorsement: 'PRIZE' })).toMatchObject({
      pathwayYears: 3,
    });
    expect(
      years({
        globalTalentEndorsement: 'TECH_NATION',
        globalTalentCriteria: 'EXCEPTIONAL_PROMISE',
      }),
    ).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 5 });
    const promise = currentLaw(
      gt('2023-11-04', {
        globalTalentEndorsement: 'ARTS_COUNCIL_ENGLAND',
        globalTalentCriteria: 'EXCEPTIONAL_PROMISE',
      }),
      '2026-11-04',
    );
    expect(promise).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2028-10-07',
    });
    // Projected past 2027-03-26: B2 then (GT 13.1(b)).
    expect(promise.assumptions.join()).toContain('GT 13.1(b)');
  });

  test('A3#8: a Global Talent renewal can use the prize on the initial grant (GT 11.1(c))', () => {
    const renewal = on('GLOBAL_TALENT', '2026-01-01');
    const initial = on('GLOBAL_TALENT', '2023-01-01', {
      validTo: '2025-12-31',
      globalTalentEndorsement: 'PRIZE',
    });
    const example = { episodes: [renewal, initial] };
    const result = currentLaw(example, '2026-01-01');
    expect(result).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 3,
    });
    expect(run(clGtResidence, example, '2026-01-01').explanation).toContain(
      'GT 11.1(c)',
    );

    const prizeOnlyOnRenewal = {
      episodes: [
        { ...renewal, globalTalentEndorsement: 'PRIZE' as const },
        {
          ...initial,
          globalTalentEndorsement: 'TECH_NATION' as const,
          globalTalentCriteria: 'EXCEPTIONAL_PROMISE' as const,
        },
      ],
    };
    expect(currentLaw(prizeOnlyOnRenewal, '2026-01-01')).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
    });
  });

  test('missing endorsement or criteria is unknown: insufficient information, no pathway', () => {
    for (const extra of [
      {},
      { globalTalentEndorsement: 'TECH_NATION' as const },
    ]) {
      const rule = run(clGtResidence, gt('2021-11-04', extra), '2026-11-04');
      expect(rule.status).toBe('UNKNOWN');
      expect(rule.pendingDetails ?? []).toEqual([]);
      const a = currentLaw(gt('2021-11-04', extra), '2026-11-04');
      expect(a.outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(a.pathwayYears).toBeUndefined();
    }
  });

  test('GT 11.3: Skilled Worker time before Global Talent counts; dependant time does not', () => {
    const episodes = (role: 'MAIN' | 'DEPENDANT') => [
      on('SKILLED_WORKER', '2022-01-01', { role, validTo: '2024-12-31' }),
      on('GLOBAL_TALENT', '2025-01-01', {
        globalTalentEndorsement: 'RESEARCH_BODY',
      }),
    ];
    expect(
      run(clGtResidence, { episodes: episodes('MAIN') }, '2026-11-04')
        .explanation,
    ).toContain('自 2022-01-01 起');
    expect(
      run(clGtResidence, { episodes: episodes('DEPENDANT') }, '2026-11-04')
        .explanation,
    ).toContain('自 2025-01-01 起');
  });

  test('English: B1 before 2027-03-26, B2 from then (GT 13.1)', () => {
    const before = run(clEnglish, gt('2023-11-04'), '2027-03-25');
    expect(before.status).toBe('PASS');
    expect(before.explanation).toContain('GT 13.1(a)');
    const after = run(clEnglish, gt('2023-11-04'), '2027-03-26');
    expect(after.status).toBe('FAIL');
    expect(after.explanation).toContain('GT 13.1(b)');
    expect(
      run(
        clEnglish,
        { ...gt('2023-11-04'), english: { cefrLevel: 'B2' } },
        '2027-03-26',
      ).status,
    ).toBe('PASS');
  });

  test('Life in the UK: GT 14.1', () => {
    expect(run(clKol, gt('2023-11-04')).explanation).toContain('GT 14.1');
  });
});

describe('family partner, 10-year route (SRC-022)', () => {
  const partner = (
    validFrom: string,
    extra: Partial<ImmigrationEpisode> = {
      familyPermission: 'PARTNER_TEN_YEAR',
    },
    otherPartyStatus:
      'BRITISH_CITIZEN' | 'SETTLED' | 'OTHER' = 'BRITISH_CITIZEN',
  ): Partial<PersonTimeline> => ({
    episodes: [on('FAMILY_PARTNER_OR_PARENT', validFrom, extra)],
    relationships: [{ type: 'PARTNER', otherPartyStatus }],
    english: { cefrLevel: 'B1' },
  });

  test('10 years to the day is likely eligible; a day short uses CR 1.1', () => {
    expect(currentLaw(partner('2016-11-04'), '2026-11-04')).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 10,
      earliestDate: '2026-11-04',
    });
    const short = run(clFamilyResidence, partner('2016-11-05'), '2026-11-04');
    expect(short.status).toBe('PASS');
    expect(short.explanation).toContain('2026-11-05');
    expect(currentLaw(partner('2016-11-05'), '2026-11-04')).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 10,
      earliestDate: '2026-11-04',
    });
  });

  test('SETF 3.1: private life time counts; Skilled Worker time is named in an assumption (PD-069)', () => {
    const before = (route: ImmigrationEpisode['route']) => ({
      ...partner('2021-01-01'),
      episodes: [
        on(route, '2016-01-01', { validTo: '2020-12-31' }),
        on('FAMILY_PARTNER_OR_PARENT', '2021-01-01', {
          familyPermission: 'PARTNER_TEN_YEAR',
        }),
      ],
    });
    const privateLife = run(
      clFamilyResidence,
      before('FAMILY_AND_PRIVATE_LIFE'),
      '2026-11-04',
    );
    expect(privateLife.explanation).toContain('自 2016-01-01 起');
    const sw = run(clFamilyResidence, before('SKILLED_WORKER'), '2026-11-04');
    expect(sw.explanation).toContain('自 2021-01-01 起');
    expect(sw.assumptions?.join()).toContain('PD-069');
  });

  test('missing route is unknown: insufficient information', () => {
    expect(
      run(clFamilyResidence, partner('2018-11-04', {}), '2026-11-04').status,
    ).toBe('UNKNOWN');
    // Long Residence is not met either.
    const a = currentLaw(partner('2018-11-04', {}), '2026-11-04');
    expect(a.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(a.pathwayYears).toBeUndefined();
  });

  test('the parent route and dependants are out of scope', () => {
    const parent = run(
      clScope,
      partner('2020-11-04', { familyPermission: 'PARENT' }),
    );
    expect(parent.status).toBe('UNKNOWN');
    expect(parent.explanation).toContain(
      '以父母身份持有的 Appendix FM 许可可以定居，但本工具还没有收录',
    );
    expect(
      run(clScope, partner('2020-11-04', { role: 'DEPENDANT' })).status,
    ).toBe('UNKNOWN');
  });

  test('SETF 7.1: British citizen or settled partner passes; OTHER or none is unknown', () => {
    expect(run(clFamilyRelationship, partner('2016-11-04')).status).toBe(
      'PASS',
    );
    expect(
      run(clFamilyRelationship, partner('2016-11-04', undefined, 'SETTLED'))
        .explanation,
    ).toContain('SETF 7.1(b)');
    expect(
      run(clFamilyRelationship, partner('2016-11-04', undefined, 'OTHER'))
        .status,
    ).toBe('UNKNOWN');
    expect(
      run(clFamilyRelationship, { ...partner('2016-11-04'), relationships: [] })
        .status,
    ).toBe('UNKNOWN');
    // The same 10 years also meet Long Residence, which has no partner
    // requirement.
    expect(
      currentLaw(partner('2016-11-04', undefined, 'OTHER'), '2026-11-04'),
    ).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 10 });
  });

  test('English: B1 before 2027-03-26, B2 from then (SETF 5.1); Life in the UK SETF 6.1', () => {
    const before = run(clEnglish, partner('2016-11-04'), '2027-03-25');
    expect(before.status).toBe('PASS');
    expect(before.explanation).toContain('SETF 5.1(a)');
    const after = run(clEnglish, partner('2016-11-04'), '2027-03-26');
    expect(after.status).toBe('FAIL');
    expect(after.explanation).toContain('SETF 5.1(b)');
    expect(run(clKol, partner('2016-11-04')).explanation).toContain('SETF 6.1');
  });
});

describe('fixtures: the Earned Settlement column is unchanged', () => {
  const result = (id: string) =>
    evaluate(fixtures.find((f) => f.id === id)!.request);

  test('Hong Kong BN(O) short-circuits as outside the framework', () => {
    const r = result('CL-HKBNO-FIVE-YEARS');
    expect(r.shortCircuit?.reason).toBe('OUTSIDE_FRAMEWORK');
    expect(r.byRuleSet['earned-settlement-2026-11']?.outcome).toBe(
      'REQUIRES_REGULATED_REVIEW',
    );
  });

  test('family partner is assessed as usual', () => {
    const r = result('CL-FAMILY-PARTNER-FIVE-YEARS');
    expect(r.shortCircuit).toBeUndefined();
    expect(
      r.byRuleSet['earned-settlement-2026-11']?.rules.find(
        (x) => x.id === 'ES-ROUTE-GROUP',
      )?.status,
    ).toBe('PASS');
  });

  test('Global Talent is assessed as usual', () => {
    const r = result('CL-GLOBAL-TALENT-THREE-YEARS');
    expect(r.shortCircuit).toBeUndefined();
    expect(
      r.byRuleSet['earned-settlement-2026-11']?.rules.find(
        (x) => x.id === 'ES-ROUTE-GROUP',
      )?.status,
    ).toBe('PASS');
  });
});

describe('family partner, 5-year route (SRC-024, SRC-025)', () => {
  const five = (
    validFrom: string,
    extra: Partial<PersonTimeline> = {},
  ): Partial<PersonTimeline> => ({
    episodes: [
      on('FAMILY_PARTNER_OR_PARENT', validFrom, {
        familyPermission: 'PARTNER_FIVE_YEAR',
      }),
    ],
    relationships: [{ type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' }],
    // 2025-26 is the last complete tax year before 2026-11-04.
    incomeYears: [
      { taxYear: '2025-26', earnings: 20000, partnerEarnings: 10000 },
    ],
    english: { cefrLevel: 'B1' },
    ...extra,
  });

  test('5 years to the day is likely eligible; a day short projects the date', () => {
    expect(currentLaw(five('2021-11-04'), '2026-11-04')).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-11-04',
    });
    const short = run(clFamilyResidence, five('2021-11-05'), '2026-11-04');
    expect(short.status).toBe('FAIL');
    expect(short.explanation).toContain('E-ILRP.1.3');
    expect(currentLaw(five('2021-11-05'), '2026-11-04')).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-11-05',
    });
  });

  test('absences do not restart the period; an assumption cites PD-070', () => {
    const away = run(
      clFamilyResidence,
      five('2021-11-04', {
        absences: [{ from: '2023-01-01', to: '2023-12-31' }],
      }),
      '2026-11-04',
    );
    expect(away.status).toBe('PASS');
    expect(away.assumptions?.join()).toContain('PD-070');
  });

  test('£29,000 from 2024-04-11; the transitional £18,600 plus children before, capped at £29,000', () => {
    // No savings declared (contracts §17.3), so a shortfall fails.
    const income = (earnings: number, extra: Partial<PersonTimeline> = {}) => ({
      incomeYears: [{ taxYear: '2025-26', earnings }],
      cashSavings: 0,
      ...extra,
    });
    const at = (validFrom: string, extra: Partial<PersonTimeline>) =>
      run(clFamilyFinancial, five(validFrom, extra), '2026-11-04');
    // New rules: £29,000.
    expect(at('2024-04-11', income(29000)).status).toBe('PASS');
    expect(at('2024-04-11', income(28999)).status).toBe('FAIL');
    // Transitional: £18,600.
    expect(at('2024-04-10', income(18600)).status).toBe('PASS');
    expect(at('2024-04-10', income(18599)).explanation).toContain(
      'E-LTRP.3.7(a)',
    );
    const child = {
      type: 'CHILD' as const,
      otherPartyStatus: 'OTHER' as const,
    };
    const partnerRel = {
      type: 'PARTNER' as const,
      otherPartyStatus: 'BRITISH_CITIZEN' as const,
    };
    // Two children: 18,600 + 3,800 + 2,400 = 24,800; a British child does not count.
    const two = [
      partnerRel,
      child,
      child,
      { ...child, otherPartyStatus: 'BRITISH_CITIZEN' as const },
    ];
    expect(at('2022-01-01', income(24800, { relationships: two })).status).toBe(
      'PASS',
    );
    expect(at('2022-01-01', income(24799, { relationships: two })).status).toBe(
      'FAIL',
    );
    // Six children would be 33,200: capped at 29,000 (E-LTRP.3.8).
    const six = [partnerRel, ...Array(6).fill(child)];
    expect(at('2022-01-01', income(29000, { relationships: six })).status).toBe(
      'PASS',
    );
  });

  test('combined income below the threshold fails with no savings, is unknown without savings provided; missing income is unknown', () => {
    const low = five('2021-11-04', {
      incomeYears: [
        { taxYear: '2025-26', earnings: 12000, partnerEarnings: 5000 },
      ],
      cashSavings: 0,
    });
    expect(run(clFamilyFinancial, low, '2026-11-04').status).toBe('FAIL');
    expect(currentLaw(low, '2026-11-04')).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
    });
    const noSavings = { ...low, cashSavings: undefined };
    const unknown = run(clFamilyFinancial, noSavings, '2026-11-04');
    expect(unknown.status).toBe('UNKNOWN');
    expect(unknown.pendingDetails).toBeUndefined();
    expect(currentLaw(noSavings, '2026-11-04').outcome).toBe(
      'INSUFFICIENT_INFORMATION',
    );
    const missing = five('2021-11-04', { incomeYears: [] });
    expect(run(clFamilyFinancial, missing, '2026-11-04').status).toBe(
      'UNKNOWN',
    );
    expect(currentLaw(missing, '2026-11-04').outcome).toBe(
      'INSUFFICIENT_INFORMATION',
    );
  });

  // Contracts §17.3: savings (E-LTRP.3.1(b) / 3.7(b)), without "2.5 times" at
  // settlement (E-ILRP.1.3(1A)), and the partner's benefit (E-LTRP.3.3).
  describe('savings and the partner’s specified benefit (§17)', () => {
    const financial = (validFrom: string, extra: Partial<PersonTimeline>) =>
      run(clFamilyFinancial, five(validFrom, extra), '2026-11-04');
    const earnings = (amount: number) => ({
      incomeYears: [{ taxYear: '2025-26', earnings: amount }],
    });

    test('£16,000 plus the shortfall: exactly enough passes, £1 short fails, missing is unknown', () => {
      // £29,000 rules: £20,000 leaves a £9,000 shortfall.
      const enough = financial('2024-04-11', {
        ...earnings(20000),
        cashSavings: 25000,
      });
      expect(enough.status).toBe('PASS');
      expect(enough.explanation).toContain('E-LTRP.3.1(b)');
      expect(enough.explanation).toContain('E-ILRP.1.3(1A)');
      const short = financial('2024-04-11', {
        ...earnings(20000),
        cashSavings: 24999,
      });
      expect(short.status).toBe('FAIL');
      expect(short.explanation).toContain('还差 £1');
      expect(financial('2024-04-11', { ...earnings(20000) }).status).toBe(
        'UNKNOWN',
      );
    });

    test('the transitional shortfall is counted against £18,600 plus children', () => {
      // £18,600 + £3,800 for one child; £15,000 leaves £7,400.
      const oneChild = {
        relationships: [
          {
            type: 'PARTNER' as const,
            otherPartyStatus: 'BRITISH_CITIZEN' as const,
          },
          { type: 'CHILD' as const, otherPartyStatus: 'OTHER' as const },
        ],
        ...earnings(15000),
      };
      const enough = financial('2022-01-01', {
        ...oneChild,
        cashSavings: 23400,
      });
      expect(enough.status).toBe('PASS');
      expect(enough.explanation).toContain('E-LTRP.3.7(b)');
      expect(
        financial('2022-01-01', { ...oneChild, cashSavings: 23399 }).status,
      ).toBe('FAIL');
    });

    test('savings covering the whole threshold pass without income', () => {
      const noIncome = { incomeYears: [] };
      expect(
        financial('2024-04-11', { ...noIncome, cashSavings: 45000 }).status,
      ).toBe('PASS');
      const less = financial('2024-04-11', { ...noIncome, cashSavings: 44999 });
      expect(less.status).toBe('UNKNOWN');
      expect(less.pendingDetails).toBeUndefined();
    });

    test('a partner’s specified benefit: adequate maintenance, unknown under PD-075 only when income and savings fall short', () => {
      const benefit = { partnerSpecifiedBenefit: true };
      const unknown = financial('2024-04-11', {
        ...earnings(20000),
        ...benefit,
      });
      expect(unknown.status).toBe('UNKNOWN');
      expect(unknown.pendingDetails).toEqual(['PD-075']);
      expect(unknown.explanation).toContain('E-LTRP.3.3(b)');
      // Without income too: the benefit route still applies.
      expect(
        financial('2024-04-11', { incomeYears: [], ...benefit }).pendingDetails,
      ).toEqual(['PD-075']);
      // Income or savings that meet the requirement pass regardless.
      expect(
        financial('2024-04-11', { ...earnings(29000), ...benefit }).status,
      ).toBe('PASS');
      expect(
        financial('2024-04-11', {
          ...earnings(20000),
          cashSavings: 25000,
          ...benefit,
        }).status,
      ).toBe('PASS');
      // Everything else met: potentially eligible on the 5-year pathway.
      expect(
        currentLaw(
          five('2021-11-04', { ...earnings(10000), ...benefit }),
          '2026-11-04',
        ),
      ).toMatchObject({ outcome: 'POTENTIALLY_ELIGIBLE', pathwayYears: 5 });
    });
  });

  describe('adequate maintenance and accommodation (PD-075)', () => {
    const applicationDate = '2026-03-25';
    const complete: FamilyMaintenanceAnswers = {
      applicationDate,
      decisionDate: '2026-04-12',
      adultCoupleWithOnlyChildDependants: true,
      dependentChildren: 0,
      premiumsConfirmed: true,
      weeklyNetIncome: 190.15,
      cashSavings: 1040.51,
      weeklyHousing: 50,
      weeklyCouncilTax: 10,
      evidence: true,
      accommodation: true,
    };
    const financial = (
      edit: Partial<FamilyMaintenanceAnswers> = {},
      validFrom = '2021-03-25',
      ordinary: Partial<PersonTimeline> = {},
    ) =>
      run(
        clFamilyFinancial,
        five(validFrom, {
          incomeYears: [],
          cashSavings: 0,
          partnerSpecifiedBenefit: true,
          familyMaintenance: { ...complete, ...edit },
          ...ordinary,
        }),
        applicationDate,
      );

    test('adequate maintenance compares weekly pence at and below the decision-day benchmark', () => {
      const exact = financial();
      expect(exact.status).toBe('PASS');
      expect(exact.explanation).toContain('£150.15');
      expect(exact.explanation).toContain('£20.00');
      expect(exact.sources.map(({ srcId }) => srcId)).toEqual([
        'SRC-024',
        'SRC-053',
        'SRC-054',
        'SRC-780',
        'SRC-782',
      ]);
      expect(financial({ cashSavings: 1039.99 }).status).toBe('FAIL');
      expect(financial({ weeklyCouncilTax: 10.01 }).status).toBe('FAIL');
      expect(financial({}, '2024-04-11').status).toBe('PASS');
    });

    test('adequate maintenance counts the qualifying children and confirmed premiums', () => {
      const household = {
        dependentChildren: 1,
        premiumCounts: { family: 1, carer: 1 },
        weeklyHousing: 0,
        weeklyCouncilTax: 0,
        cashSavings: 0,
      };
      expect(financial({ ...household, weeklyNetIncome: 306.4 })).toMatchObject(
        {
          status: 'PASS',
          explanation: expect.stringContaining('£306.40'),
        },
      );
      expect(financial({ ...household, weeklyNetIncome: 306.39 }).status).toBe(
        'FAIL',
      );
      expect(
        financial({ adultCoupleWithOnlyChildDependants: false }),
      ).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-075', 'PD-621'],
      });
    });

    test('adequate maintenance distinguishes missing confirmations from explicit no', () => {
      for (const key of [
        'decisionDate',
        'dependentChildren',
        'premiumsConfirmed',
        'weeklyNetIncome',
        'cashSavings',
        'weeklyHousing',
        'weeklyCouncilTax',
        'evidence',
        'accommodation',
      ] as const) {
        expect(financial({ [key]: undefined }).status).toBe('UNKNOWN');
        for (const condition of ['evidence', 'accommodation'] as const)
          expect(
            financial({ [key]: undefined, [condition]: false }),
          ).toMatchObject({
            status: 'FAIL',
            explanation: expect.stringContaining(
              condition === 'accommodation' ? '住宿' : '证据',
            ),
          });
      }
      expect(financial({ premiumsConfirmed: false }).status).toBe('UNKNOWN');
      expect(financial({ evidence: false }).status).toBe('FAIL');
      expect(financial({ accommodation: false }).status).toBe('FAIL');
      expect(
        financial({ accommodation: undefined, cashSavings: 0 }).status,
      ).toBe('FAIL');
      expect(financial({ applicationDate: '2026-03-26' }).status).toBe(
        'UNKNOWN',
      );
      expect(financial({ decisionDate: '2026-03-24' }).status).toBe('UNKNOWN');
    });

    test.each([
      { incomeYears: [{ taxYear: '2024-25', earnings: 40000 }] },
      {
        incomeYears: [{ taxYear: '2024-25', earnings: 15000 }],
        cashSavings: 35000,
      },
      { cashSavings: 50000 },
    ])(
      'dated accommodation remains independent of ordinary finances %j',
      (ordinary) => {
        const baseline = financial({}, undefined, {
          ...ordinary,
          partnerSpecifiedBenefit: undefined,
        });
        expect(baseline.status).toBe('PASS');
        for (const familyMaintenance of [undefined, {}])
          expect(
            financial({}, undefined, { ...ordinary, familyMaintenance }),
          ).toEqual(baseline);
        for (const edit of [
          { accommodation: undefined },
          ...[false, true].map((accommodation) => ({
            accommodation,
            applicationDate: '2026-03-24',
          })),
        ])
          expect(financial(edit, undefined, ordinary)).toMatchObject({
            status: 'UNKNOWN',
            pendingDetails: ['PD-622'],
            sources: [
              { srcId: 'SRC-024', locator: 'E-ILRP.1.3(1A), E-LTRP.3.4, 3.9' },
            ],
          });
        expect(
          financial(
            { accommodation: false, decisionDate: undefined },
            undefined,
            ordinary,
          ),
        ).toMatchObject({
          status: 'FAIL',
          explanation: expect.stringContaining('住宿'),
          sources: [
            { srcId: 'SRC-024', locator: 'E-ILRP.1.3(1A), E-LTRP.3.4, 3.9' },
          ],
        });
        expect(
          financial(
            { accommodation: true, evidence: false },
            undefined,
            ordinary,
          ).status,
        ).toBe('PASS');
      },
    );

    test.each([
      ['income', 40000, 0],
      ['savings', 15000, 35000],
      ['adequate maintenance', 15000, 0],
    ] as const)(
      'specified benefits keep %s independent of the other financial test',
      (basis, earnings, cashSavings) => {
        const ordinary = {
          incomeYears: [{ taxYear: '2024-25', earnings }],
          cashSavings,
        };
        const ordinaryPasses = basis !== 'adequate maintenance';
        for (const [weeklyNetIncome, expected] of [
          [190.15, 'PASS'],
          [100, ordinaryPasses ? 'PASS' : 'FAIL'],
          [undefined, ordinaryPasses ? 'PASS' : 'UNKNOWN'],
        ] as const) {
          expect(
            financial({ weeklyNetIncome }, undefined, ordinary).status,
          ).toBe(expected);
          expect(
            financial(
              { weeklyNetIncome, accommodation: false },
              undefined,
              ordinary,
            ).status,
          ).toBe('FAIL');
        }
      },
    );

    test('an absence projection cannot borrow answers from a different simulated application', () => {
      const person = five('2021-03-25', {
        absences: [{ from: '2026-03-01', to: applicationDate }],
        partnerSpecifiedBenefit: true,
        incomeYears: [],
        cashSavings: 0,
      });
      const simulationDate = '2026-03-15';
      const local = { ...person, familyMaintenance: complete };
      expect(currentLaw(local, simulationDate)).toEqual(
        currentLaw(person, simulationDate),
      );
      expect(currentLaw(local, applicationDate)).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
      });
    });

    test.each([
      ['2026-04-05', 'SRC-781'],
      ['2026-04-12', 'SRC-782'],
    ])(
      'severe disability premiums are alternative couple rates on %s',
      (decisionDate, srcId) => {
        for (const lower of [0, 1]) {
          for (const higher of [0, 1]) {
            const edit = {
              decisionDate,
              weeklyNetIncome: 500,
              premiumCounts: {
                severeDisabilityLower: lower,
                severeDisabilityHigher: higher,
              },
            };
            const checked = financial(edit);
            if (lower && higher) {
              expect(checked).toMatchObject({
                status: 'UNKNOWN',
                pendingDetails: ['PD-075', 'PD-621'],
                explanation: expect.stringContaining('只能用一个档次'),
              });
              expect(checked.sources).toContainEqual(
                expect.objectContaining({ srcId }),
              );
              expect(
                financial({ ...edit, premiumsConfirmed: undefined }),
              ).toEqual(checked);
            } else {
              expect(checked.status).toBe('PASS');
            }
          }
        }
      },
    );

    // Task 194: SRC-781/782 art. 20(4) and Sch. 3 para. 15, SRC-780 pp7–8.
    test.each(['2026-04-05', '2026-04-12'])(
      'premium counts above the equivalent household limits stay unknown on %s',
      (decisionDate) => {
        const edit = {
          decisionDate,
          weeklyNetIncome: 1000,
          dependentChildren: 1,
        };
        for (const premium of [
          'family',
          'pensioner',
          'disability',
          'enhancedDisability',
          'severeDisabilityLower',
          'severeDisabilityHigher',
          'disabledChild',
          'enhancedDisabledChild',
        ] as const) {
          expect(
            financial({ ...edit, premiumCounts: { [premium]: 1 } }).status,
          ).toBe('PASS');
          const over = financial({ ...edit, premiumCounts: { [premium]: 2 } });
          expect(over).toMatchObject({
            status: 'UNKNOWN',
            pendingDetails: ['PD-075', 'PD-621'],
            explanation: expect.stringContaining('填了 2 项，最多 1 项'),
          });
          expect(over.explanation).not.toContain('£');
          for (const srcId of ['SRC-781', 'SRC-782'])
            expect(over.sources).toContainEqual(
              expect.objectContaining({ srcId }),
            );
          expect(
            financial({
              ...edit,
              premiumsConfirmed: undefined,
              premiumCounts: { [premium]: 2 },
            }),
          ).toEqual(over);
        }
        const children = {
          ...edit,
          premiumCounts: { disabledChild: 2, enhancedDisabledChild: 2 },
        };
        expect(financial({ ...children, dependentChildren: 2 }).status).toBe(
          'PASS',
        );
        expect(
          financial({ ...children, dependentChildren: 0 }).explanation,
        ).toContain(
          'disabled child premium 填了 2 项，最多 0 项；enhanced disability premium for a child 填了 2 项，最多 0 项',
        );
        // review194-1: SRC-811 Sch. 2 para. 3(1) needs a child or young person
        // for the family premium; para. 14ZA(1) with Sch. 3 para. 15(7) counts
        // the carer premium for the applicant, the partner or both.
        const childless = financial({
          ...edit,
          dependentChildren: 0,
          premiumCounts: { family: 1 },
        });
        expect(childless).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-075', 'PD-621'],
          explanation: expect.stringContaining(
            'family premium 填了 1 项，最多 0 项',
          ),
        });
        expect(childless.sources).toContainEqual({
          srcId: 'SRC-811',
          locator: 'Sch. 2 para. 3(1)',
        });
        expect(
          financial({ ...edit, dependentChildren: 0, premiumCounts: {} })
            .status,
        ).toBe('PASS');
        expect(financial({ ...edit, premiumCounts: { carer: 2 } }).status).toBe(
          'PASS',
        );
        const carers = financial({ ...edit, premiumCounts: { carer: 3 } });
        expect(carers).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-075', 'PD-621'],
          explanation: expect.stringContaining(
            'carer premium 填了 3 项，最多 2 项',
          ),
        });
        expect(carers.sources).toContainEqual({
          srcId: 'SRC-811',
          locator: 'Sch. 2 para. 14ZA(1)',
        });
      },
    );

    // review194-1: SRC-811 Sch. 2 para. 5 counts only the higher of the
    // pensioner and disability premiums; para. 6(1) lets the enhanced
    // disability, severe disability, disabled child and carer premiums apply
    // in addition, and para. 6(2) excludes the enhanced disability premium
    // alongside a pensioner premium.
    test.each([
      ['2026-04-05', 'SRC-781'],
      ['2026-04-12', 'SRC-782'],
    ])(
      'only the higher of overlapping premiums counts on %s',
      (decisionDate, srcId) => {
        const period = incomeSupportPeriods.find(
          ({ from, until }) => from <= decisionDate && decisionDate < until,
        )!;
        const rates = period.premiums;
        const pounds = (pence: number) => pence / 100;
        const household = (
          premiumCounts: FamilyMaintenanceAnswers['premiumCounts'],
          baseline: number,
          dependentChildren = 0,
        ) => {
          const edit = {
            decisionDate,
            dependentChildren,
            premiumCounts,
            weeklyHousing: 0,
            weeklyCouncilTax: 0,
            cashSavings: 0,
          };
          const exact = financial({
            ...edit,
            weeklyNetIncome: pounds(baseline),
          });
          expect(exact.status).toBe('PASS');
          expect(
            financial({ ...edit, weeklyNetIncome: pounds(baseline - 1) })
              .status,
          ).toBe('FAIL');
          return exact;
        };
        const overlapSource = {
          srcId: 'SRC-811',
          locator: 'Sch. 2 paras. 5–6',
        };

        const pensionerOnly = period.couple + rates.pensioner;
        const withDisability = household(
          { pensioner: 1, disability: 1 },
          pensionerOnly,
        );
        expect(withDisability.explanation).toContain(
          'disability premium 不与 pensioner premium 叠加',
        );
        expect(withDisability.sources).toContainEqual(overlapSource);
        expect(withDisability.sources).toContainEqual(
          expect.objectContaining({ srcId }),
        );
        expect(
          household({ pensioner: 1, enhancedDisability: 1 }, pensionerOnly)
            .explanation,
        ).toContain('enhanced disability premium 不与 pensioner premium 叠加');
        expect(
          household(
            { pensioner: 1, disability: 1, enhancedDisability: 1 },
            pensionerOnly,
          ).explanation,
        ).toContain(
          'disability premium 不与 pensioner premium 叠加；enhanced disability premium 不与 pensioner premium 叠加',
        );

        const combinable = household(
          { disability: 1, enhancedDisability: 1, carer: 2 },
          period.couple +
            rates.disability +
            rates.enhancedDisability +
            2 * rates.carer,
        );
        expect(combinable.explanation).not.toContain('叠加');
        expect(combinable.sources).not.toContainEqual(overlapSource);
        expect(
          household(
            {
              family: 1,
              pensioner: 1,
              severeDisabilityLower: 1,
              disabledChild: 1,
              carer: 1,
            },
            period.couple +
              period.child +
              rates.family +
              rates.pensioner +
              rates.severeDisabilityLower +
              rates.disabledChild +
              rates.carer,
            1,
          ).explanation,
        ).not.toContain('叠加');
        household(
          { disability: 1, disabledChild: 1, enhancedDisabledChild: 1 },
          period.couple +
            period.child +
            rates.disability +
            rates.disabledChild +
            rates.enhancedDisabledChild,
          1,
        );

        // Para. 6(2) speaks of an enhanced disability premium "in respect of
        // a person"; whether a child's premium is excluded stays open.
        const childPremium = {
          decisionDate,
          dependentChildren: 1,
          premiumCounts: { pensioner: 1, enhancedDisabledChild: 1 },
          weeklyNetIncome: 1000,
        };
        const unsettled = financial(childPremium);
        expect(unsettled).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-075', 'PD-640'],
          explanation: expect.stringContaining('第 6(2) 段'),
        });
        expect(unsettled.explanation).not.toContain('£');
        expect(unsettled.sources).toContainEqual({
          srcId: 'SRC-811',
          locator: 'Sch. 2 para. 6(2)',
        });
        expect(
          financial({ ...childPremium, premiumsConfirmed: undefined }),
        ).toEqual(unsettled);
      },
    );

    test('review194-1 probe: pensioner and disability premiums no longer add up', () => {
      const probe = financial({
        decisionDate: '2026-11-01',
        premiumCounts: { pensioner: 1, disability: 1 },
        weeklyNetIncome: 380,
        weeklyHousing: 0,
        weeklyCouncilTax: 0,
        cashSavings: 0,
      });
      expect(probe.status).toBe('PASS');
      expect(probe.explanation).toContain('£363.25');
      expect(probe.explanation).not.toContain('£427.25');
    });

    test('adequate maintenance uses the decision date across the registered rate periods', () => {
      const lowerIncome = { weeklyNetIncome: 185 };
      const old = financial({ ...lowerIncome, decisionDate: '2026-04-05' });
      expect(old.status).toBe('PASS');
      expect(old.explanation).toContain('£144.65');
      expect(old.sources).toContainEqual(
        expect.objectContaining({ srcId: 'SRC-781' }),
      );
      for (const decisionDate of [
        '2026-04-06',
        '2026-04-11',
        '2027-04-01',
        '2029-01-01',
      ])
        expect(financial({ ...lowerIncome, decisionDate })).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-075', 'PD-620'],
        });
      expect(
        financial({ ...lowerIncome, decisionDate: '2026-04-12' }).status,
      ).toBe('FAIL');
      expect(
        financial({ ...lowerIncome, decisionDate: '2027-03-31' }).status,
      ).toBe('FAIL');
    });
  });

  test('E-LTRP.1.2: British citizen or settled partner passes; OTHER is unknown', () => {
    expect(run(clFamilyRelationship, five('2021-11-04')).explanation).toContain(
      'E-LTRP.1.2(a)',
    );
    expect(
      run(
        clFamilyRelationship,
        five('2021-11-04', {
          relationships: [{ type: 'PARTNER', otherPartyStatus: 'OTHER' }],
        }),
      ).status,
    ).toBe('UNKNOWN');
  });

  test('English through Appendix KoLL: B1 before 2027-03-26, B2 from then; Life in the UK KoLL 2.3', () => {
    const before = run(clEnglish, five('2021-11-04'), '2027-03-25');
    expect(before.status).toBe('PASS');
    expect(before.explanation).toContain('KoLL 2.2');
    expect(run(clEnglish, five('2021-11-04'), '2027-03-26').status).toBe(
      'FAIL',
    );
    expect(run(clKol, five('2021-11-04')).explanation).toContain('KoLL 2.3');
  });
});
