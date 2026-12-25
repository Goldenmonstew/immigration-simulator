import { describe, expect, test } from 'vitest';
import { evaluate } from '../src/evaluate';
import type {
  ImmigrationEpisode,
  PersonTimeline,
  SettlementAssessment,
} from '../src/types';
import { asDependant, SIMULATION_DATE, timeline } from './helpers';

// The default timeline is the principal: Skilled Worker since 2019-11-01,
// eligible for the 5-year pathway since 2024-11-01.

function es(
  dependant: Partial<PersonTimeline>,
  principal: Partial<PersonTimeline> | null = {},
): SettlementAssessment {
  return evaluate({
    timeline: timeline(dependant),
    simulationDate: SIMULATION_DATE,
    ...(principal && { principal: timeline(principal) }),
  }).byRuleSet['earned-settlement-2026-11']!;
}

const pathwayOf = (a: SettlementAssessment) =>
  a.rules.find((r) => r.id === 'ES-DEPENDANT-PATHWAY')!;

const partnerFrom = (validFrom: string): ImmigrationEpisode[] => [
  {
    route: 'SKILLED_WORKER',
    role: 'DEPENDANT',
    validFrom,
    validTo: '2027-10-31',
    dependantOf: 'PARTNER',
  },
];

const PARTNER = { episodes: asDependant('PARTNER') };
const child = (dateOfBirth: string): Partial<PersonTimeline> => ({
  dateOfBirth,
  episodes: asDependant('PARENT'),
  incomeYears: [],
  english: undefined,
  lifeInTheUk: undefined,
  governmentDebt: undefined,
});

describe('ES-DEPENDANT-PATHWAY: partner', () => {
  test('arriving with the principal settles with them', () => {
    const a = es(PARTNER);
    expect(a).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: SIMULATION_DATE,
      routeGroup: 'CORE_PERMISSION',
    });
    expect(pathwayOf(a).status).toBe('PASS');
    expect(a.assumptions.join('')).toContain('PD-056');
    expect(a.rules.some((r) => r.id === 'ES-EARNINGS-5Y')).toBe(false);
  });

  test('joining later settles once they have the same five years', () => {
    // Joined two years after the principal: five years of their own by now.
    expect(es({ episodes: partnerFrom('2021-11-01') })).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
    });
    const later = es({ episodes: partnerFrom('2022-11-01') });
    expect(later).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2027-11-01',
    });
    expect(pathwayOf(later).status).toBe('FAIL');
    expect(later.assumptions.join('')).toContain('PD-057');
  });

  test('five years of their own on the simulation date qualifies; a day short does not', () => {
    expect(es({ episodes: partnerFrom('2021-11-04') }).outcome).toBe(
      'LIKELY_ELIGIBLE',
    );
    expect(es({ episodes: partnerFrom('2021-11-05') }).earliestDate).toBe(
      '2026-11-05',
    );
  });

  test('A5#1: the partner’s earlier work permission does not count as dependant residence', () => {
    const a = es({
      episodes: [
        {
          ...timeline().episodes[0],
          validFrom: '2021-11-01',
          validTo: '2023-10-31',
        },
        ...partnerFrom('2023-11-01'),
      ],
    });
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2028-11-01',
    });
    expect(pathwayOf(a).explanation).toContain('2023-11-01');
  });

  test('A5#1: the partner’s application date cannot precede the principal’s date', () => {
    expect(
      es(PARTNER, {
        episodes: [{ ...timeline().episodes[1], validFrom: '2022-01-01' }],
      }),
    ).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2027-01-01',
    });
  });

  test('A5#2: a partner dependant assessed with their principal can still use PD-056', () => {
    const incomeYears = timeline().incomeYears.map((year) => ({
      ...year,
      earnings: 9000,
      partnerEarnings: 16142,
    }));
    const a = es({ ...PARTNER, incomeYears });
    expect(a.outcome).toBe('LIKELY_ELIGIBLE');
    expect(a.rules.find((r) => r.id === 'ES-EARNINGS-10Y')?.status).toBe(
      'PASS',
    );
  });

  test('a principal not yet eligible projects the family date', () => {
    const recent: ImmigrationEpisode[] = [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2024-02-01',
        validTo: '2029-12-31',
        salary: 60000,
      },
    ];
    const a = es({ episodes: partnerFrom('2024-02-01') }, { episodes: recent });
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2029-02-01',
    });
  });

  test('the partner still needs the adult mandatory requirements and minimum income', () => {
    const b1 = es({ ...PARTNER, english: { cefrLevel: 'B1' } });
    expect(b1.outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(b1.pathwayYears).toBeUndefined();
    expect(es({ ...PARTNER, incomeYears: [] }).outcome).toBe(
      'INSUFFICIENT_INFORMATION',
    );
  });

  test("the partner's own public funds use is a pending detail (PD-062)", () => {
    const a = es({
      ...PARTNER,
      benefits: [
        {
          benefitType: 'UNIVERSAL_CREDIT',
          from: '2024-01-01',
          to: '2024-06-30',
        },
      ],
    });
    expect(pathwayOf(a).pendingDetails).toEqual(['PD-062']);
    expect(a).toMatchObject({
      outcome: 'POTENTIALLY_ELIGIBLE',
      pathwayYears: 5,
    });
  });

  test('A5#5: public funds received only by the principal leave the partner’s position unknown', () => {
    const a = es(PARTNER, {
      benefits: [{ benefitType: 'UNIVERSAL_CREDIT', from: '2024-01-01' }],
    });
    expect(a.rules.find((r) => r.id === 'ES-PUBLIC-FUNDS')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-014'],
    });
    expect(pathwayOf(a).pendingDetails).toContain('PD-014');
    expect(a.outcome).toBe('LIKELY_NOT_ELIGIBLE');
  });
});

describe("ES-DEPENDANT-PATHWAY: the principal's result", () => {
  test('a potentially eligible principal passes on their pending details', () => {
    const unlisted = {
      benefits: [
        { benefitType: 'SOMETHING_ELSE', from: '2024-01-01', to: '2024-06-30' },
      ],
    };
    const a = es(PARTNER, unlisted);
    expect(pathwayOf(a).status).toBe('UNKNOWN');
    expect(pathwayOf(a).pendingDetails).toContain('PD-013');
    expect(a).toMatchObject({
      outcome: 'POTENTIALLY_ELIGIBLE',
      pathwayYears: 5,
    });
  });

  test('a principal failing a mandatory requirement fails the dependant', () => {
    const a = es(PARTNER, { english: { cefrLevel: 'B1' } });
    expect(pathwayOf(a).status).toBe('FAIL');
    expect(a.outcome).toBe('LIKELY_NOT_ELIGIBLE');
  });

  test('a principal with missing input leaves the dependant unknown', () => {
    const a = es(PARTNER, { english: undefined });
    expect(pathwayOf(a).status).toBe('UNKNOWN');
    expect(a.outcome).toBe('INSUFFICIENT_INFORMATION');
  });

  test('no principal or no dependantOf is insufficient information', () => {
    expect(es(PARTNER, null).outcome).toBe('INSUFFICIENT_INFORMATION');
    const unknownBranch = es({
      episodes: asDependant().map((e) => ({ ...e, dependantOf: undefined })),
    });
    expect(unknownBranch.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(pathwayOf(unknownBranch).explanation).toContain('伴侣还是子女');
  });

  test('a principal is ignored for a main applicant', () => {
    const a = es({}, { english: { cefrLevel: 'B1' } });
    expect(a.outcome).toBe('LIKELY_ELIGIBLE');
  });
});

describe('ES-DEPENDANT-PATHWAY: children', () => {
  test('a 14-year-old settles with the parent, exempt from income, debt, English and KOL', () => {
    const a = es(child('2012-06-01'));
    expect(a).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: SIMULATION_DATE,
    });
    expect(a.assumptions.join('')).toContain('PD-061');
  });

  test('a child who joined later still settles with the parent (PD-058)', () => {
    const a = es({
      ...child('2012-06-01'),
      episodes: partnerFrom('2025-01-01').map((e) => ({
        ...e,
        dependantOf: 'PARENT' as const,
      })),
    });
    expect(a).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 5 });
    expect(a.assumptions.join('')).toContain('PD-058');
  });

  test('a 22-year-old needs the adult mandatory requirements but no income', () => {
    expect(es(child('2004-06-01')).outcome).toBe('INSUFFICIENT_INFORMATION');
    const a = es({
      ...child('2004-06-01'),
      english: { cefrLevel: 'B2' },
      lifeInTheUk: { passed: true },
      governmentDebt: { outstanding: false },
    });
    expect(a).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 5 });
    expect(a.assumptions.join('')).toContain('PD-059');
  });

  test('25 on the day the family became eligible fails; 24 that day and still 24 when applying does not', () => {
    // The family became eligible on 2024-11-01 (PD-060).
    const adult = {
      english: { cefrLevel: 'B2' as const },
      lifeInTheUk: { passed: true as const },
      governmentDebt: { outstanding: false },
    };
    const at25 = es({ ...child('1999-11-01'), ...adult });
    expect(pathwayOf(at25).status).toBe('FAIL');
    expect(pathwayOf(at25).explanation).toContain('须独立满足');
    expect(at25.outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(at25.assumptions.join('')).toContain('PD-060');
    // Review205-1 risk 3: 24 on that day but 25 or over on the application
    // date is pending; see the task 205 tests below.
    expect(es({ ...child('2001-11-05'), ...adult }).outcome).toBe(
      'LIKELY_ELIGIBLE',
    );
  });

  // SRC-001 p30 and SRC-813 Appendix 4, Recommendation 8 Response, p16.
  test.each(['zh-CN', 'en'] as const)(
    'task 205: at 25 the failure notes the safeguards that remain undefined (PD-651, %s)',
    (locale) => {
      const adult = {
        english: { cefrLevel: 'B2' as const },
        lifeInTheUk: { passed: true as const },
        governmentDebt: { outstanding: false },
      };
      const assess = (dateOfBirth: string) =>
        evaluate({
          timeline: timeline({ ...child(dateOfBirth), ...adult }),
          simulationDate: SIMULATION_DATE,
          principal: timeline(),
          locale,
        }).byRuleSet['earned-settlement-2026-11']!;
      const rec8 = {
        srcId: 'SRC-813',
        locator: 'Appendix 4, Recommendation 8 Response, p16',
      };
      const at25 = assess('1999-11-01');
      const rule = pathwayOf(at25);
      expect(at25.outcome).toBe('LIKELY_NOT_ELIGIBLE');
      expect(rule.status).toBe('FAIL');
      expect(rule.sources).toContainEqual(rec8);
      expect(rule.assumptions!.join('')).toContain(
        locale === 'en'
          ? 'appropriate safeguards where circumstances make this unreasonable, including for disabled young adults'
          : '对情况使这一要求不合理者（包括残障青年）有适当保障',
      );
      expect(at25.assumptions.join('')).toContain('PD-651');
      const at24 = assess('2001-11-05');
      expect(at24.outcome).toBe('LIKELY_ELIGIBLE');
      expect(pathwayOf(at24).sources).not.toContainEqual(rec8);
      expect(at24.assumptions.join('')).not.toContain('PD-651');
    },
  );

  // Review205-1 risk 1: a declared health condition is the kind of
  // circumstance the Recommendation 8 safeguards may cover (PD-651).
  test.each(['zh-CN', 'en'] as const)(
    'review205-1: at 25 with a declared health exemption the dependant pathway is pending (%s)',
    (locale) => {
      const assess = (earningsExemptHealth?: boolean) =>
        evaluate({
          timeline: timeline({
            ...child('1999-11-01'),
            english: { cefrLevel: 'B2' },
            lifeInTheUk: { passed: true },
            governmentDebt: { outstanding: false },
            ...(earningsExemptHealth !== undefined && { earningsExemptHealth }),
          }),
          simulationDate: SIMULATION_DATE,
          principal: timeline(),
          locale,
        }).byRuleSet['earned-settlement-2026-11']!;
      const health = assess(true);
      const rule = pathwayOf(health);
      expect(rule).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-651'],
      });
      expect(rule.sources).toContainEqual({
        srcId: 'SRC-813',
        locator: 'Appendix 4, Recommendation 8 Response, p16',
      });
      expect(rule.explanation).toContain(
        locale === 'en'
          ? 'A physical or mental condition that prevents meeting the minimum earnings requirement has been declared.'
          : '已申报因身心状况无法满足最低收入要求。',
      );
      expect(health.outcome).not.toBe('LIKELY_NOT_ELIGIBLE');
      for (const declared of [false, undefined]) {
        const plain = assess(declared);
        expect(pathwayOf(plain).status).toBe('FAIL');
        expect(plain.outcome).toBe('LIKELY_NOT_ELIGIBLE');
      }
    },
  );

  // Review205-1 risk 3: SRC-813 Recommendation 8 Response (p16), "From the
  // age of 25, those who have not settled with their family" (PD-060).
  test.each(['zh-CN', 'en'] as const)(
    'review205-1: under 25 when the family became eligible but 25 or over when applying is pending (%s)',
    (locale) => {
      const assess = (dateOfBirth: string) =>
        evaluate({
          timeline: timeline({
            ...child(dateOfBirth),
            english: { cefrLevel: 'B2' },
            lifeInTheUk: { passed: true },
            governmentDebt: { outstanding: false },
          }),
          simulationDate: SIMULATION_DATE,
          principal: timeline(),
          locale,
        }).byRuleSet['earned-settlement-2026-11']!;
      // 24 on 2024-11-01; 27 on 2026-11-04.
      const later = assess('1999-11-02');
      const rule = pathwayOf(later);
      expect(rule).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-060'],
      });
      expect(rule.sources).toContainEqual({
        srcId: 'SRC-813',
        locator: 'Appendix 4, Recommendation 8 Response, p16',
      });
      expect(rule.explanation).toContain(
        locale === 'en'
          ? '“from the age of 25, those who have not settled with their family”'
          : '"从 25 岁起，未随家庭定居者"',
      );
      expect(later.outcome).toBe('POTENTIALLY_ELIGIBLE');
      // 25 on the application date itself; a day younger is not affected.
      expect(pathwayOf(assess('2001-11-04')).status).toBe('UNKNOWN');
      expect(pathwayOf(assess('2001-11-05')).status).toBe('PASS');
    },
  );
});

describe('ES-DEPENDANT-PATHWAY: settled principal (PD-063)', () => {
  const settledPrincipal = {
    episodes: [
      {
        route: 'SKILLED_WORKER' as const,
        role: 'MAIN' as const,
        validFrom: '2019-11-01',
        validTo: '2025-05-31',
        socCode: '2136',
        salary: 60000,
      },
    ],
    settled: { date: '2025-06-01', route: 'SKILLED_WORKER' as const },
  };

  test('a principal who has already settled leaves the dependant potentially eligible, with no pathway', () => {
    const a = es(PARTNER, settledPrincipal);
    expect(pathwayOf(a)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-063'],
    });
    expect(a.outcome).toBe('POTENTIALLY_ELIGIBLE');
    expect(a.pathwayYears).toBeUndefined();
    expect(a.earliestDate).toBeUndefined();
  });

  test('missing input of their own still makes it insufficient', () => {
    expect(
      es({ ...PARTNER, english: undefined }, settledPrincipal).outcome,
    ).toBe('INSUFFICIENT_INFORMATION');
  });

  test('a settlement date after the simulation date is ignored', () => {
    const later = {
      ...settledPrincipal,
      episodes: [{ ...settledPrincipal.episodes[0], validTo: '2027-10-31' }],
      settled: { date: '2026-11-05', route: 'SKILLED_WORKER' as const },
    };
    expect(pathwayOf(es(PARTNER, later)).status).toBe('PASS');
  });
});

// Review205-2 risk 1: a dependant pathway that is itself unsettled stays
// UNKNOWN while the family's date is projected; only the date note is added.
describe('ES-DEPENDANT-PATHWAY: unsettled while the family is not yet due', () => {
  // Qualifying from 2024-01-01: the family is eligible on 2029-01-01.
  const principal = timeline({
    episodes: [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2024-01-01',
        validTo: '2031-12-31',
        socCode: '2136',
        salary: 60000,
        skilledWorkerRowE: { date: SIMULATION_DATE, qualifying: false },
      },
    ],
  });
  const assess = (dependant: Partial<PersonTimeline>, locale: 'zh-CN' | 'en') =>
    evaluate({
      timeline: timeline({
        episodes: [
          {
            route: 'SKILLED_WORKER',
            role: 'DEPENDANT',
            validFrom: '2024-01-01',
            validTo: '2031-12-31',
            dependantOf: 'PARENT',
          },
        ],
        incomeYears: [],
        ...dependant,
      }),
      simulationDate: SIMULATION_DATE,
      principal,
      locale,
    }).byRuleSet['earned-settlement-2026-11']!;

  test.each(['zh-CN', 'en'] as const)(
    'review205-2: 25 or over with a declared health exemption stays UNKNOWN (PD-651, %s)',
    (locale) => {
      const result = assess(
        { dateOfBirth: '2003-01-01', earningsExemptHealth: true },
        locale,
      );
      expect(result).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2029-01-01',
      });
      expect(pathwayOf(result)).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-651'],
      });
      expect(pathwayOf(result).explanation).toContain(
        locale === 'en'
          ? 'Not yet completed by 2026-11-04.'
          : '截至 2026-11-04 尚未满期。',
      );
    },
  );

  test.each(['zh-CN', 'en'] as const)(
    'review205-2: an adult child who used public funds stays UNKNOWN (PD-062, %s)',
    (locale) => {
      const result = assess(
        {
          dateOfBirth: '2005-01-01',
          benefits: [
            {
              benefitType: 'UNIVERSAL_CREDIT',
              from: '2025-01-01',
              to: '2025-03-31',
            },
          ],
        },
        locale,
      );
      expect(result.earliestDate).toBe('2029-01-01');
      expect(pathwayOf(result)).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-062'],
      });
    },
  );

  test('review205-2: a dependant pathway that would pass still shows as not yet due', () => {
    const result = assess({ dateOfBirth: '2012-01-01' }, 'en');
    expect(result.earliestDate).toBe('2029-01-01');
    expect(pathwayOf(result).status).toBe('FAIL');
    expect(pathwayOf(result).explanation).toContain(
      'Not yet completed by 2026-11-04.',
    );
  });
});

// Review205-2 risk 3: the two age-25 UNKNOWN branches carry the other
// pending details that apply to the same dependant.
describe('ES-DEPENDANT-PATHWAY: age 25 with other pending details', () => {
  const adult = {
    english: { cefrLevel: 'B2' as const },
    lifeInTheUk: { passed: true as const },
    governmentDebt: { outstanding: false },
  };
  const assess = (
    dependant: Partial<PersonTimeline>,
    locale: 'zh-CN' | 'en',
    principal = timeline(),
  ) =>
    pathwayOf(
      evaluate({
        timeline: timeline({ ...child('1999-11-02'), ...adult, ...dependant }),
        simulationDate: SIMULATION_DATE,
        principal,
        locale,
      }).byRuleSet['earned-settlement-2026-11']!,
    );

  test.each(['zh-CN', 'en'] as const)(
    'review205-2: 25 on the family date with a health exemption keeps the principal’s pending details (%s)',
    (locale) => {
      // The principal is only potentially eligible on combined earnings
      // (PD-010), qualifying from 2016-11-04: the family is due 2026-11-04.
      const principal = timeline({
        episodes: [{ ...timeline().episodes[1], validFrom: '2016-11-04' }],
        incomeYears: timeline().incomeYears.map((year, index) => ({
          ...year,
          earnings: 9000,
          ...(index >= 2 && { partnerEarnings: 16142 }),
        })),
      });
      const rule = assess(
        { dateOfBirth: '1999-01-01', earningsExemptHealth: true },
        locale,
        principal,
      );
      expect(rule.status).toBe('UNKNOWN');
      // The principal's own pending details include PD-010 and PD-011.
      expect(rule.pendingDetails).toEqual(['PD-651', 'PD-010', 'PD-011']);
    },
  );

  test.each(['zh-CN', 'en'] as const)(
    'review205-2: 25 only on the application date still reports public funds use (%s)',
    (locale) => {
      const rule = assess(
        {
          benefits: [
            {
              benefitType: 'UNIVERSAL_CREDIT',
              from: '2025-01-01',
              to: '2025-03-31',
            },
          ],
        },
        locale,
      );
      expect(rule.status).toBe('UNKNOWN');
      expect(rule.pendingDetails).toEqual(['PD-060', 'PD-062']);
      expect(rule.sources).toContainEqual({
        srcId: 'SRC-813',
        locator: 'Appendix 4, Recommendation 8 Response, p16',
      });
      expect(rule.explanation).toContain(
        locale === 'en'
          ? 'the response does not say which date applies. They have used public funds or have a qualifying breach as an adult.'
          : '原文未说明按哪一天。本人用过 public funds 或成年后有 qualifying breach。',
      );
    },
  );

  test.each(['zh-CN', 'en'] as const)(
    'review205-2: 25 only on the application date with a health exemption adds PD-651 (%s)',
    (locale) => {
      const rule = assess({ earningsExemptHealth: true }, locale);
      expect(rule.status).toBe('UNKNOWN');
      expect(rule.pendingDetails).toEqual(['PD-060', 'PD-651']);
      expect(rule.explanation).toContain(
        locale === 'en'
          ? 'if the age on the application date applies, the safeguards on page 30 of the government response to the consultation (CP 1707) and in the government response to Recommendation 8 of the Home Affairs Committee report (HC 801) have not been published either (PD-651)'
          : '按申请日年龄判断时，政府对咨询的回应（CP 1707）第 30 页和对内政委员会报告 Recommendation 8 的回应（HC 801）所说的保障范围也未公布（PD-651）',
      );
    },
  );

  // Review205-3 risk 1: 25 on the family date with a health exemption goes
  // through the public funds and breach checks too.
  test.each(['zh-CN', 'en'] as const)(
    'review205-3: 25 on the family date with a health exemption keeps public funds and breach details (%s)',
    (locale) => {
      const health = { dateOfBirth: '1999-01-01', earningsExemptHealth: true };
      const funds = assess(
        {
          ...health,
          benefits: [
            {
              benefitType: 'UNIVERSAL_CREDIT',
              from: '2025-01-01',
              to: '2025-03-31',
            },
          ],
        },
        locale,
      );
      expect(funds.status).toBe('UNKNOWN');
      expect(funds.pendingDetails).toEqual(['PD-651', 'PD-013']);
      expect(funds.sources).toContainEqual({
        srcId: 'SRC-813',
        locator: 'Appendix 4, Recommendation 8 Response, p16',
      });
      expect(funds.sources).toContainEqual({
        srcId: 'SRC-001',
        locator: 'p18, Public Funds',
      });
      const breach = assess(
        {
          ...health,
          immigrationBreaches: [{ type: 'OVERSTAYING', date: '2022-01-01' }],
        },
        locale,
      );
      expect(breach.status).toBe('UNKNOWN');
      expect(breach.pendingDetails).toEqual(['PD-651', 'PD-062']);
      expect(breach.explanation).toContain(
        locale === 'en'
          ? 'their scope and conditions have not been published (PD-651). They have used public funds or have a qualifying breach as an adult.'
          : '范围与条件未公布（PD-651）。本人用过 public funds 或成年后有 qualifying breach。',
      );
    },
  );

  test('review205-2: 25 only on the application date with a breach adds PD-062', () => {
    const rule = assess(
      { immigrationBreaches: [{ type: 'OVERSTAYING', date: '2022-01-01' }] },
      'en',
    );
    expect(rule.pendingDetails).toEqual(['PD-060', 'PD-062']);
  });
});

// Review205-3 suggestion 2: the Chinese explanation joins the public funds
// sentence without a half-width space, and a breach with a pending public
// funds detail cites the public funds sources too.
describe('ES-DEPENDANT-PATHWAY: public funds sentence and sources', () => {
  const principalUsed = timeline({
    benefits: [
      { benefitType: 'UNIVERSAL_CREDIT', from: '2025-01-01', to: '2025-03-31' },
    ],
  });
  const assess = (dependant: Partial<PersonTimeline>, locale: 'zh-CN' | 'en') =>
    pathwayOf(
      evaluate({
        timeline: timeline({ ...PARTNER, ...dependant }),
        simulationDate: SIMULATION_DATE,
        principal: principalUsed,
        locale,
      }).byRuleSet['earned-settlement-2026-11']!,
    );

  test.each(['zh-CN', 'en'] as const)(
    'review205-3: the principal’s public funds sentence is joined in the locale’s style (%s)',
    (locale) => {
      const rule = assess({}, locale);
      expect(rule).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-014'],
      });
      if (locale === 'en')
        expect(rule.explanation).toContain(
          'relevant requirements. The recorded principal received public funds',
        );
      else {
        expect(rule.explanation).toContain(
          '即可一同定居。本人未领取 public funds，但已录入的主申请人在回看期内领过。',
        );
        expect(rule.explanation).not.toMatch(/。 /);
      }
    },
  );

  test('review205-3: a breach with the principal’s public funds detail cites the public funds sources', () => {
    const rule = assess(
      { immigrationBreaches: [{ type: 'OVERSTAYING', date: '2022-01-01' }] },
      'en',
    );
    expect(rule.status).toBe('UNKNOWN');
    expect(rule.pendingDetails).toEqual(['PD-062', 'PD-014']);
    expect(rule.sources).toContainEqual({
      srcId: 'SRC-006',
      locator: '#benefits-open-to-new-claims',
    });
  });
});
