import { describe, expect, test } from 'vitest';
import { evaluate } from '../src/evaluate';
import { RULES } from '../src/rules';
import type { ImmigrationEpisode, PersonTimeline } from '../src/types';
import { timeline } from './helpers';

// Current-law dependants of Hong Kong BN(O), Global Talent and Appendix FM
// partners (contracts §15).

const ep = (
  route: ImmigrationEpisode['route'],
  role: ImmigrationEpisode['role'],
  validFrom: string,
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route,
  role,
  validFrom,
  validTo: '2031-12-31',
  ...extra,
});

function currentLaw(
  dependant: Partial<PersonTimeline>,
  principal: Partial<PersonTimeline> | undefined,
  simulationDate: string,
) {
  return evaluate({
    timeline: timeline(dependant),
    ...(principal && { principal: timeline(principal) }),
    simulationDate,
  }).byRuleSet['current-law-2026-11']!;
}

const rule = (
  result: ReturnType<typeof currentLaw>,
  id: string,
): { status: string; explanation: string; pendingDetails?: string[] } =>
  result.rules.find((r) => r.id === id)!;

describe('Hong Kong BN(O) dependants (SRC-020)', () => {
  const principal = (validFrom: string) => ({
    episodes: [ep('HONG_KONG_BNO', 'MAIN', validFrom)],
    english: { cefrLevel: 'B1' as const },
  });
  const child = {
    dateOfBirth: '2014-09-01',
    episodes: [
      ep('HONG_KONG_BNO', 'DEPENDANT', '2021-02-01', { dependantOf: 'PARENT' }),
    ],
    english: undefined,
    lifeInTheUk: undefined,
  };

  test('child under 18 settles with the parent on the day (HK 57.3(a))', () => {
    const result = currentLaw(child, principal('2021-02-01'), '2026-02-01');
    expect(result).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-02-01',
    });
    expect(rule(result, 'CL-HKBNO-DEPENDANT').explanation).toContain(
      'HK 57.3(a)',
    );
    expect(result.rules.map((r) => r.id)).not.toContain(
      'CL-HKBNO-RESIDENCE-5Y',
    );
  });

  test('child: a day short qualifies within the parent’s CR 1.1 window', () => {
    expect(
      currentLaw(child, principal('2021-02-02'), '2026-02-01'),
    ).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-02-01',
    });
  });

  test('child without the principal: insufficient information', () => {
    const result = currentLaw(child, undefined, '2026-02-01');
    expect(result.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(rule(result, 'CL-SCOPE').explanation).toContain(
      '填写主申请人信息后可判断',
    );
  });

  test('child of a settled parent can apply now, whatever the route (HK 57.3(b))', () => {
    const settled = {
      ...principal('2015-01-01'),
      settled: { date: '2025-01-01', route: 'SKILLED_WORKER' as const },
    };
    expect(currentLaw(child, settled, '2026-02-01')).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
    });
  });

  test('partner aged 18 or over: own 5 years, no principal needed (HK 62.1)', () => {
    const partner = (validFrom: string) => ({
      episodes: [
        ep('HONG_KONG_BNO', 'DEPENDANT', validFrom, { dependantOf: 'PARTNER' }),
      ],
      english: { cefrLevel: 'B1' as const },
    });
    const due = currentLaw(partner('2021-02-01'), undefined, '2026-02-01');
    expect(due).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-02-01',
    });
    expect(rule(due, 'CL-HKBNO-RESIDENCE-5Y').status).toBe('PASS');
    expect(
      currentLaw(partner('2021-02-02'), undefined, '2026-02-01'),
    ).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-02-01',
    });
    // An adult child is assessed the same way.
    expect(
      currentLaw(
        {
          dateOfBirth: '2005-01-01',
          episodes: [
            ep('HONG_KONG_BNO', 'DEPENDANT', '2021-02-01', {
              dependantOf: 'PARENT',
            }),
          ],
          english: { cefrLevel: 'B1' },
        },
        undefined,
        '2026-02-01',
      ).outcome,
    ).toBe('LIKELY_ELIGIBLE');
  });

  test('adult dependant relative: the later of own 5 years and the principal (HK 59.1)', () => {
    const relative = {
      dateOfBirth: '1958-04-01',
      episodes: [
        ep('HONG_KONG_BNO', 'DEPENDANT', '2022-01-01', {
          dependantOf: 'RELATIVE',
        }),
      ],
      english: undefined,
      lifeInTheUk: undefined,
    };
    const due = currentLaw(relative, principal('2021-02-01'), '2027-01-01');
    expect(due).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2027-01-01',
    });
    expect(rule(due, 'CL-HKBNO-DEPENDANT').explanation).toContain('HK 59.1(a)');
    const short = currentLaw(relative, principal('2021-02-01'), '2026-12-31');
    expect(short).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      earliestDate: '2026-12-31',
    });
    expect(short.assumptions.join()).not.toContain('B2');
    expect(currentLaw(relative, undefined, '2027-01-01').outcome).toBe(
      'INSUFFICIENT_INFORMATION',
    );
    // With a final Skilled Worker grant, only HK 59.1(c) could apply.
    const other = currentLaw(
      relative,
      {
        episodes: [ep('SKILLED_WORKER', 'MAIN', '2015-01-01')],
        settled: { date: '2025-01-01', route: 'SKILLED_WORKER' },
      },
      '2027-01-01',
    );
    expect(rule(other, 'CL-HKBNO-DEPENDANT').status).toBe('UNKNOWN');
    expect(rule(other, 'CL-HKBNO-DEPENDANT').explanation).toContain(
      'HK 59.1(c)',
    );
  });

  test('A3#12: the last BN(O) grant before settlement determines HK 59.1(b)', () => {
    const relative = {
      dateOfBirth: '1958-04-01',
      episodes: [
        ep('HONG_KONG_BNO', 'DEPENDANT', '2021-01-01', {
          dependantOf: 'RELATIVE',
        }),
      ],
    };
    const settled = { date: '2025-01-01', route: 'HONG_KONG_BNO' as const };
    for (const dependantOf of ['RELATIVE', 'PARTNER', undefined] as const) {
      const result = currentLaw(
        relative,
        {
          settled,
          episodes: [
            ep('HONG_KONG_BNO', 'MAIN', '2020-01-01'),
            ep('HONG_KONG_BNO', 'DEPENDANT', '2023-01-01', {
              validTo: '2024-12-31',
              dependantOf,
            }),
            ep('HONG_KONG_BNO', 'MAIN', '2025-01-02'),
          ],
        },
        '2026-01-01',
      );
      if (dependantOf === 'PARTNER') {
        expect(result.outcome).toBe('LIKELY_ELIGIBLE');
        expect(rule(result, 'CL-HKBNO-DEPENDANT').explanation).toContain(
          'HK 59.1(b)',
        );
      } else {
        expect(result.outcome).toBe('INSUFFICIENT_INFORMATION');
        expect(rule(result, 'CL-HKBNO-DEPENDANT')).toMatchObject({
          status: 'UNKNOWN',
          explanation: expect.stringContaining('HK 59.1(c)'),
        });
      }
    }
  });

  test('A3#12 / 33a review: a qualifying last grant still requires an own filing date', () => {
    const permission = ep('HONG_KONG_BNO', 'DEPENDANT', '2022-01-01', {
      dependantOf: 'RELATIVE',
    });
    const sponsor = {
      ...principal('2015-01-01'),
      settled: { date: '2025-01-01', route: 'SKILLED_WORKER' as const },
    };
    const projected = currentLaw(
      { episodes: [permission] },
      sponsor,
      '2026-11-04',
    );
    expect(projected.earliestDate).toBe('2026-12-04');
    expect(rule(projected, 'CL-HKBNO-DEPENDANT').explanation).toContain(
      'HK 59.1(b)',
    );

    const switched = currentLaw(
      {
        episodes: [
          { ...permission, validTo: '2026-12-01' },
          ep('STUDENT', 'MAIN', '2026-12-02'),
        ],
      },
      sponsor,
      '2026-11-04',
    );
    expect(switched.pathwayYears).not.toBe(5);
    expect(rule(switched, 'CL-HKBNO-DEPENDANT')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('无法给出'),
    });
  });
});

describe('Global Talent dependants (SRC-021)', () => {
  const principal = (
    validFrom: string,
    criteria: ImmigrationEpisode['globalTalentCriteria'] = 'EXCEPTIONAL_TALENT',
  ) => ({
    episodes: [
      ep('GLOBAL_TALENT', 'MAIN', validFrom, {
        globalTalentEndorsement: 'ARTS_COUNCIL_ENGLAND',
        globalTalentCriteria: criteria,
      }),
    ],
  });
  const partner = (validFrom: string) => ({
    episodes: [
      ep('GLOBAL_TALENT', 'DEPENDANT', validFrom, { dependantOf: 'PARTNER' }),
    ],
    english: { cefrLevel: 'B1' as const },
  });

  test('partner: 5 years of their own even when the principal needs 3 (GT 30.1)', () => {
    const due = currentLaw(
      partner('2021-06-01'),
      principal('2021-06-01'),
      '2026-06-01',
    );
    expect(due).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-06-01',
    });
    expect(rule(due, 'CL-ENGLISH').explanation).toContain('GT 32.1(a)');
    expect(rule(due, 'CL-KOL').explanation).toContain('GT 33.1');
    expect(
      currentLaw(partner('2021-06-02'), principal('2021-06-01'), '2026-06-01'),
    ).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-06-01',
    });
  });

  test('partner: not before the principal’s own 5 years (GT 27.1(a))', () => {
    const result = currentLaw(
      partner('2021-06-01'),
      principal('2022-06-01', 'EXCEPTIONAL_PROMISE'),
      '2026-11-04',
    );
    expect(result).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2027-05-04',
    });
    expect(result.assumptions.join()).toContain('GT 32.1(b)');
  });

  test('child settles with the principal on the principal’s date', () => {
    const child = {
      dateOfBirth: '2015-03-01',
      episodes: [
        ep('GLOBAL_TALENT', 'DEPENDANT', '2023-06-01', {
          dependantOf: 'PARENT',
        }),
      ],
      english: undefined,
      lifeInTheUk: undefined,
    };
    expect(
      currentLaw(child, principal('2023-06-01'), '2026-06-01'),
    ).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 3,
      earliestDate: '2026-06-01',
    });
    expect(
      currentLaw(child, principal('2023-06-01'), '2026-05-31'),
    ).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 3,
      earliestDate: '2026-05-31',
    });
  });

  test('without the principal: insufficient information', () => {
    expect(
      currentLaw(partner('2021-06-01'), undefined, '2026-06-01').outcome,
    ).toBe('INSUFFICIENT_INFORMATION');
  });

  test('A3#10: a child of a settled principal can apply without the old endorsement (GT 27.1(b)(i))', () => {
    const child = {
      dateOfBirth: '2015-03-01',
      episodes: [
        ep('GLOBAL_TALENT', 'DEPENDANT', '2020-06-01', {
          dependantOf: 'PARENT',
        }),
      ],
      english: undefined,
      lifeInTheUk: undefined,
    };
    const result = currentLaw(
      child,
      {
        episodes: [ep('GLOBAL_TALENT', 'MAIN', '2020-06-01')],
        settled: { date: '2023-06-01', route: 'GLOBAL_TALENT' },
      },
      '2026-06-01',
    );
    expect(result).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      earliestDate: '2026-06-01',
      pathwayYears: 0,
    });
    expect(rule(result, 'CL-GT-DEPENDANT').explanation).toContain(
      'GT 27.1(b)(i)',
    );
  });

  test('a principal settled from another route fails GT 27.1(b)', () => {
    const result = currentLaw(
      partner('2021-06-01'),
      {
        ...principal('2018-01-01'),
        settled: { date: '2024-06-01', route: 'INNOVATOR_FOUNDER' },
      },
      '2026-06-01',
    );
    expect(rule(result, 'CL-GT-DEPENDANT').status).toBe('FAIL');
  });
});

describe('children of Appendix FM partners (SRC-022, SRC-024)', () => {
  const principal = (
    validFrom: string,
    familyPermission: ImmigrationEpisode['familyPermission'] = 'PARTNER_TEN_YEAR',
  ) => ({
    episodes: [
      ep('FAMILY_PARTNER_OR_PARENT', 'MAIN', validFrom, { familyPermission }),
    ],
    relationships: [
      {
        type: 'PARTNER' as const,
        otherPartyStatus: 'BRITISH_CITIZEN' as const,
      },
    ],
    english: { cefrLevel: 'B1' as const },
    incomeYears: [{ taxYear: '2025-26', earnings: 30000 }],
  });
  const child = {
    dateOfBirth: '2012-07-15',
    episodes: [
      ep('FAMILY_PARTNER_OR_PARENT', 'DEPENDANT', '2019-03-01', {
        dependantOf: 'PARENT',
      }),
    ],
    english: undefined,
    lifeInTheUk: undefined,
  };

  test('10-year route: settles with the principal on the day (SETF 12.1(a))', () => {
    const result = currentLaw(child, principal('2016-03-01'), '2026-03-01');
    expect(result).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 10,
      earliestDate: '2026-03-01',
    });
    expect(rule(result, 'CL-FAMILY-CHILD').explanation).toContain(
      'SETF 12.1(a)',
    );
    expect(
      currentLaw(child, principal('2016-03-02'), '2026-03-01'),
    ).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 10,
      earliestDate: '2026-03-01',
    });
  });

  test('an adult child needs B1 English (SETF 15.1, SETF 16.1)', () => {
    const adult = { ...child, dateOfBirth: '2006-01-01' };
    const result = currentLaw(adult, principal('2016-03-01'), '2026-03-01');
    expect(rule(result, 'CL-ENGLISH').explanation).toContain('SETF 15.1(a)');
    expect(rule(result, 'CL-KOL').explanation).toContain('SETF 16.1');
    expect(result.outcome).toBe('INSUFFICIENT_INFORMATION');
  });

  test('without the principal: insufficient information', () => {
    expect(currentLaw(child, undefined, '2026-03-01').outcome).toBe(
      'INSUFFICIENT_INFORMATION',
    );
  });

  // Long Residence also reaches 10 years, but the principal's result rests on
  // it, not on SETF (contracts §16.2). The child can then apply once they are
  // settled, not at the same time (SETF 12.1).
  test('the principal settles under Long Residence, not SETF: the child applies after them', () => {
    const notSetf = {
      ...principal('2016-03-01'),
      relationships: [
        { type: 'PARTNER' as const, otherPartyStatus: 'OTHER' as const },
      ],
    };
    const p = evaluate({
      timeline: timeline(notSetf),
      simulationDate: '2026-03-01',
    }).byRuleSet['current-law-2026-11']!;
    expect(p).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 10 });
    expect(p.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
    expect(p.decidedBy).not.toContain('CL-FAMILY-RESIDENCE');
    const result = currentLaw(child, notSetf, '2026-03-01');
    expect(rule(result, 'CL-FAMILY-CHILD').status).toBe('UNKNOWN');
    expect(rule(result, 'CL-FAMILY-CHILD').explanation).toContain(
      '主申请人按长居（Long Residence）现在就可以申请定居',
    );
    expect(rule(result, 'CL-FAMILY-CHILD').explanation).toContain(
      '本人可以在其获批以后申请（SETF 12.1(b)）',
    );
    expect(result.outcome).toBe('INSUFFICIENT_INFORMATION');
  });

  test('a settled principal: the route is read from the last Appendix FM permission (assumption)', () => {
    const result = currentLaw(
      child,
      {
        ...principal('2014-03-01'),
        settled: { date: '2024-03-01', route: 'FAMILY_PARTNER_OR_PARENT' },
      },
      '2026-03-01',
    );
    expect(rule(result, 'CL-FAMILY-CHILD').status).toBe('PASS');
    expect(result.assumptions.join('')).toContain(
      '定居日前最后一个 Appendix FM 主申请人片段',
    );
  });

  describe('5-year route: Part 8 para 298 (SRC-029, contracts §16.5)', () => {
    const fivePrincipal = (validFrom: string) =>
      principal(validFrom, 'PARTNER_FIVE_YEAR');
    const fiveChild = {
      dateOfBirth: '2012-07-15',
      episodes: [
        ep('FAMILY_PARTNER_OR_PARENT', 'DEPENDANT', '2021-06-01', {
          dependantOf: 'PARENT',
        }),
      ],
      english: undefined,
      lifeInTheUk: undefined,
    };

    test('settles with the principal on their day (298(i)(d)), with no period of their own', () => {
      const result = currentLaw(
        fiveChild,
        fivePrincipal('2021-06-01'),
        '2026-06-01',
      );
      expect(result).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2026-06-01',
      });
      const scope = rule(result, 'CL-SCOPE');
      expect(scope.status).toBe('PASS');
      expect(scope.explanation).toContain('第 298 段');
      expect(scope.pendingDetails).toBeUndefined();
      expect(rule(result, 'CL-FAMILY-CHILD').explanation).toContain(
        '298(i)(d)',
      );
      expect(result.decidedBy).toEqual([
        'CL-FAMILY-CHILD',
        'CL-ENGLISH',
        'CL-KOL',
      ]);
      // Under 18: para 298(vii) does not apply.
      expect(rule(result, 'CL-ENGLISH').status).toBe('PASS');
      expect(rule(result, 'CL-KOL').status).toBe('PASS');
    });

    test('a day short: the principal’s projected date', () => {
      expect(
        currentLaw(fiveChild, fivePrincipal('2021-06-02'), '2026-06-01'),
      ).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2026-06-02',
      });
      // Projected past 2027-03-26: B2 under Appendix KoLL 2.2.
      const later = currentLaw(
        fiveChild,
        fivePrincipal('2022-06-01'),
        '2026-06-01',
      );
      expect(later.earliestDate).toBe('2027-06-01');
      expect(
        later.rules.find((rule) => rule.id === 'CL-ENGLISH'),
      ).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining('按预计申请日 2027-06-01 判断'),
      });
    });

    test('a settled principal: the child can apply now (298(i))', () => {
      const result = currentLaw(
        fiveChild,
        {
          ...fivePrincipal('2019-06-01'),
          settled: { date: '2024-06-01', route: 'FAMILY_PARTNER_OR_PARENT' },
        },
        '2026-06-01',
      );
      expect(result).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2026-06-01',
      });
      expect(result.assumptions.join('')).toContain(
        '定居日前最后一个 Appendix FM 主申请人片段',
      );
    });

    test('a principal who cannot settle fails the child; insufficient details leave it unknown', () => {
      const cannot = currentLaw(
        fiveChild,
        { ...fivePrincipal('2021-06-01'), english: { cefrLevel: 'A2' } },
        '2026-06-01',
      );
      expect(rule(cannot, 'CL-FAMILY-CHILD').status).toBe('FAIL');
      const unknown = currentLaw(
        fiveChild,
        { ...fivePrincipal('2021-06-01'), english: undefined },
        '2026-06-01',
      );
      expect(rule(unknown, 'CL-FAMILY-CHILD').status).toBe('UNKNOWN');
      expect(unknown.outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(currentLaw(fiveChild, undefined, '2026-06-01').outcome).toBe(
        'INSUFFICIENT_INFORMATION',
      );
    });

    test('18 or over: English and Life in the UK under Appendix KoLL (298(vii))', () => {
      const adult = {
        ...fiveChild,
        dateOfBirth: '2007-01-01',
        english: { cefrLevel: 'B1' as const },
        lifeInTheUk: { passed: true as const },
      };
      const result = currentLaw(
        adult,
        fivePrincipal('2021-06-01'),
        '2026-06-01',
      );
      expect(result.outcome).toBe('LIKELY_ELIGIBLE');
      expect(rule(result, 'CL-FAMILY-CHILD').explanation).toContain(
        '298(ii)(b)',
      );
      expect(rule(result, 'CL-ENGLISH').explanation).toContain('298(vii)');
      expect(rule(result, 'CL-KOL').explanation).toContain('KoLL 2.3');
      const missing = currentLaw(
        { ...adult, english: undefined },
        fivePrincipal('2021-06-01'),
        '2026-06-01',
      );
      expect(missing.outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(rule(missing, 'CL-ENGLISH').status).toBe('UNKNOWN');
    });

    test('PD-074 is closed', () => {
      for (const r of RULES['current-law-2026-11']) {
        expect(r.meta.pendingDetails).not.toContain('PD-074');
      }
    });
  });
});
