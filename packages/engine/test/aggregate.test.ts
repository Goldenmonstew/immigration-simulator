import { RULE_SET_IDS } from '@uk-immigration/policy-data';
import { describe, expect, test } from 'vitest';
import { evaluate } from '../src/evaluate';
import type {
  ImmigrationEpisode,
  PersonTimeline,
  SettlementAssessment,
} from '../src/types';
import { SIMULATION_DATE, timeline } from './helpers';
import { addDays as addDaysIso } from '../src/dates';

function es(overrides: Partial<PersonTimeline>) {
  return evaluate({
    timeline: timeline(overrides),
    simulationDate: SIMULATION_DATE,
  }).byRuleSet['earned-settlement-2026-11']!;
}

const sw = (
  validFrom: string,
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route: 'SKILLED_WORKER',
  role: 'MAIN',
  validFrom,
  validTo: '2029-12-31',
  socCode: '2136',
  salary: 60000,
  ...extra,
});

describe('Earned Settlement pathway', () => {
  test('higher earner with 7 years qualifies now on the 5-year pathway', () => {
    const a = es({});
    expect(a).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: SIMULATION_DATE,
      routeGroup: 'CORE_PERMISSION',
    });
    expect(a.assumptions[0]).toContain('PD-003');
  });

  test('a failed mandatory requirement is not eligible, with no pathway', () => {
    const a = es({ english: { cefrLevel: 'B1' } });
    expect(a.outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(a.pathwayYears).toBeUndefined();
  });

  test('short residence projects the earliest date', () => {
    const a = es({ episodes: [sw('2024-02-01')] });
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2029-02-01',
    });
    expect(a.assumptions.at(-1)).toContain('自 2024-02-01 起持续居留');
    expect(a.rules.find((r) => r.id === 'ES-RESIDENCE')?.status).toBe('FAIL');
  });

  test('residence exactly 5 years on the simulation date qualifies; a day short does not', () => {
    expect(es({ episodes: [sw('2021-11-04')] }).outcome).toBe(
      'LIKELY_ELIGIBLE',
    );
    expect(es({ episodes: [sw('2021-11-05')] }).earliestDate).toBe(
      '2026-11-05',
    );
  });

  test('A6#7 and A6#8 stopped public funds give a conditional completion and a reassessment date', () => {
    const a = es({
      benefits: [
        {
          benefitType: 'UNIVERSAL_CREDIT',
          from: '2024-01-01',
          to: '2024-03-31',
        },
      ],
    });
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 20,
      pathwayCompletionDate: '2039-11-01',
      publicFundsReassessmentDate: '2029-04-01',
    });
    expect(a.earliestDate).toBeUndefined();
    expect(a.assumptions.join('')).toMatch(/实施前领取.*PD-004/);
  });

  test('A6#7 G-UNIVERSAL-CREDIT can meet five years as soon as the lookback clears', () => {
    const applicant = timeline({
      episodes: [sw('2021-06-01')],
      incomeYears: [
        ...timeline().incomeYears,
        { taxYear: '2026-27', earnings: 52000 },
        { taxYear: '2027-28', earnings: 52000 },
      ],
      benefits: [
        {
          benefitType: 'UNIVERSAL_CREDIT',
          from: '2023-01-01',
          to: '2023-10-31',
        },
      ],
    });
    const assess = (simulationDate: string) =>
      evaluate({
        timeline: applicant,
        simulationDate,
      }).byRuleSet['earned-settlement-2026-11']!;
    const before = assess('2028-10-31');
    expect(before).toMatchObject({
      pathwayYears: 20,
      pathwayCompletionDate: '2041-06-01',
      publicFundsReassessmentDate: '2028-11-01',
    });
    expect(before.earliestDate).toBeUndefined();
    const after = assess('2028-11-01');
    expect(after).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2028-11-01',
    });
    expect(after.publicFundsReassessmentDate).toBeUndefined();
  });

  test('review33d-1 #1 a partner follows the principal’s conditional completion and reassessment', () => {
    const principal = timeline({
      episodes: [sw('2021-06-01')],
      benefits: [
        {
          benefitType: 'UNIVERSAL_CREDIT',
          from: '2023-01-01',
          to: '2023-10-31',
        },
      ],
    });
    const partner = timeline({
      episodes: [
        sw('2021-06-01', { role: 'DEPENDANT', dependantOf: 'PARTNER' }),
      ],
    });
    const assess = (simulationDate: string) =>
      evaluate({ timeline: partner, principal, simulationDate }).byRuleSet[
        'earned-settlement-2026-11'
      ]!;
    const before = assess('2026-11-04');
    expect(before.earliestDate).toBeUndefined();
    expect(before).toMatchObject({
      pathwayCompletionDate: '2041-06-01',
      publicFundsReassessmentDate: '2028-11-01',
    });
    // review49-2: a dependant has one pathway, so nothing shorter is ruled
    // out even when the partner's own claim fails public funds.
    const ownClaim = evaluate({
      timeline: { ...partner, benefits: principal.benefits },
      principal: { ...principal, benefits: [] },
      simulationDate: '2026-11-04',
    }).byRuleSet['earned-settlement-2026-11']!;
    expect(ownClaim.rules.find((r) => r.id === 'ES-PUBLIC-FUNDS')?.status).toBe(
      'FAIL',
    );
    expect(ownClaim.shorterPathwaysNotUsed).toBeUndefined();
    expect(before.shorterPathwaysNotUsed).toBeUndefined();
  });

  test('review33e-1 #3 the Article 8 based 10-year partner route has no 5-year pathway (p23 note 9)', () => {
    const family = (
      familyPermission: 'PARTNER_TEN_YEAR' | 'PARTNER_FIVE_YEAR',
    ) =>
      es({
        episodes: [
          sw('2021-06-01', {
            route: 'FAMILY_PARTNER_OR_PARENT',
            familyPermission,
            socCode: undefined,
          }),
        ],
        relationships: [
          { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
        ],
      });
    const ten = family('PARTNER_TEN_YEAR');
    expect(ten.pathwayYears).not.toBe(5);
    expect(
      ten.rules.find((r) => r.id === 'ES-BRITISH-CONNECTION')?.status,
    ).toBe('FAIL');
    expect(
      family('PARTNER_FIVE_YEAR').rules.find(
        (r) => r.id === 'ES-BRITISH-CONNECTION',
      )?.status,
    ).toBe('PASS');
  });

  test('review33e-2 questionnaire income one year short keeps the 5-year pathway open; a 10-year partner with earnings settles at 10', () => {
    const fiveYears = es({
      episodes: [sw('2021-06-01')],
      incomeYears: timeline().incomeYears.map((year, i, all) => ({
        ...year,
        earnings: i >= all.length - 2 ? 50271 : 30000,
      })),
    });
    expect(fiveYears).toMatchObject({
      outcome: 'POTENTIALLY_ELIGIBLE',
      pathwayYears: 5,
    });
    const tenYear = es({
      episodes: [
        sw('2016-06-01', {
          route: 'FAMILY_PARTNER_OR_PARENT',
          familyPermission: 'PARTNER_TEN_YEAR',
          socCode: undefined,
        }),
      ],
      relationships: [{ type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' }],
    });
    expect(tenYear).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 10,
    });
  });

  test('review33e-1 risk: the reassessment date skips a clamped leap day', () => {
    const a = es({
      episodes: [sw('2021-06-01')],
      benefits: [
        {
          benefitType: 'UNIVERSAL_CREDIT',
          from: '2022-06-01',
          to: '2023-02-28',
        },
      ],
    });
    expect(a.publicFundsReassessmentDate).toBe('2028-03-01');
  });

  test('A6#10 Highest Talent Group is independent of the earnings paths', () => {
    const episode = sw('2023-11-04', { route: 'GLOBAL_TALENT' });
    const a = es({ episodes: [episode] });
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2028-11-04',
    });
    expect(a.rules.find((r) => r.id === 'ES-HIGHEST-TALENT')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-011'],
    });
    expect(a.rules.find((r) => r.id === 'ES-EARNINGS-3Y')?.status).toBe('FAIL');
    expect(a.decidedBy).toContain('ES-EARNINGS-5Y');
    const higher = es({
      episodes: [episode],
      incomeYears: timeline().incomeYears.map((year) => ({
        ...year,
        earnings: 130000,
      })),
    });
    expect(higher).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 3,
    });
    expect(higher.decidedBy).toContain('ES-EARNINGS-3Y');
  });

  test('Family and Private Life cannot use the 5-year pathway', () => {
    const a = es({
      episodes: [
        {
          ...sw('2019-11-01'),
          route: 'FAMILY_AND_PRIVATE_LIFE',
          socCode: undefined,
        },
      ],
    });
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 10,
      earliestDate: '2029-11-01',
    });
  });

  test('review49-2 and review49-3 shorterPathwaysNotUsed gives each shorter candidate its own reasons', () => {
    const earning = (earnings: number) =>
      timeline().incomeYears.map((year) => ({ ...year, earnings }));
    const fail = (years: number, ruleIds: string[], entry?: string) => ({
      years,
      ...(entry && { entry }),
      status: 'FAIL',
      ruleIds,
    });
    expect(es({}).pathwayYears).toBe(5);
    expect(es({}).shorterPathwaysNotUsed).toEqual([
      fail(3, ['ES-EARNINGS-3Y'], 'ES-EARNINGS-3Y'),
    ]);
    const tenYears = es({ incomeYears: earning(30000) });
    expect(tenYears.pathwayYears).toBe(10);
    expect(tenYears.shorterPathwaysNotUsed).toEqual([
      fail(3, ['ES-EARNINGS-3Y'], 'ES-EARNINGS-3Y'),
      fail(5, ['ES-EARNINGS-5Y'], 'ES-EARNINGS-5Y'),
      fail(5, ['ES-BRITISH-CONNECTION'], 'ES-BRITISH-CONNECTION'),
      fail(5, ['ES-PUBLIC-SERVICE'], 'ES-PUBLIC-SERVICE'),
      fail(5, ['ES-TRANSITIONAL-CARE-WORKER'], 'ES-TRANSITIONAL-CARE-WORKER'),
      fail(
        5,
        ['ES-TRANSITIONAL-HEALTH-EDUCATION'],
        'ES-TRANSITIONAL-HEALTH-EDUCATION',
      ),
    ]);
    const claim = [
      {
        benefitType: 'UNIVERSAL_CREDIT' as const,
        from: '2024-01-01',
        to: '2024-03-31',
      },
    ];
    const funds = es({ benefits: claim });
    expect(funds.pathwayYears).toBe(20);
    const reasons = funds.shorterPathwaysNotUsed!;
    // The 5-year earnings pathway is ruled out by public funds alone.
    expect(reasons.find((r) => r.entry === 'ES-EARNINGS-5Y')).toEqual(
      fail(5, ['ES-PUBLIC-FUNDS'], 'ES-EARNINGS-5Y'),
    );
    expect(reasons.at(-1)).toEqual(fail(10, ['ES-PUBLIC-FUNDS']));
    expect(reasons.every((r) => r.ruleIds.includes('ES-PUBLIC-FUNDS'))).toBe(
      true,
    );
    // Family and Private Life has no 3 or 5-year candidate (p23); on the
    // 20-year pathway its 10-year candidate is still explained.
    const familyLife = (benefits: typeof claim) =>
      es({
        episodes: [
          {
            ...sw('2016-11-01'),
            route: 'FAMILY_AND_PRIVATE_LIFE',
            socCode: undefined,
          },
        ],
        incomeYears: earning(30000),
        benefits,
      });
    expect(familyLife([]).pathwayYears).toBe(10);
    expect(familyLife([]).shorterPathwaysNotUsed).toBeUndefined();
    expect(familyLife(claim).pathwayYears).toBe(20);
    expect(familyLife(claim).shorterPathwaysNotUsed).toEqual([
      fail(10, ['ES-PUBLIC-FUNDS']),
    ]);
    // review49-3: a 5-year candidate left open by PD-006 is shown as still to
    // be confirmed, not as failed.
    const open = es({
      episodes: [sw('2016-01-01')],
      incomeYears: timeline().incomeYears.map((year) => ({
        ...year,
        earnings: ['2021-22', '2022-23'].includes(year.taxYear) ? 60000 : 20000,
      })),
    });
    expect(open.pathwayYears).toBe(10);
    expect(
      open.shorterPathwaysNotUsed?.find((r) => r.entry === 'ES-EARNINGS-5Y'),
    ).toEqual({
      years: 5,
      entry: 'ES-EARNINGS-5Y',
      status: 'UNKNOWN',
      ruleIds: ['ES-EARNINGS-5Y'],
    });
    // A regulated review decides no pathway (evaluate.ts).
    const review = es({
      criminalRecord: [{ date: '2020-01-01' }],
      benefits: claim,
    });
    expect(review.outcome).toBe('REQUIRES_REGULATED_REVIEW');
    expect(review.shorterPathwaysNotUsed).toBeUndefined();
  });

  test('missing input gives INSUFFICIENT_INFORMATION without a pathway', () => {
    const noKol = es({ lifeInTheUk: undefined });
    expect(noKol.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(noKol.pathwayYears).toBeUndefined();
    const noIncome = es({ incomeYears: [] });
    expect(noIncome.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(noIncome.pathwayYears).toBeUndefined();
    expect(es({ episodes: [] }).outcome).toBe('INSUFFICIENT_INFORMATION');
  });

  test('an unknown caused only by a pending detail gives POTENTIALLY_ELIGIBLE', () => {
    // Switched into nursing in 2022 after 3 years in another Skilled Worker
    // job; earns below £50,271, so only the public service route could give 5
    // years, and that is PD-012.
    const a = es({
      episodes: [
        sw('2019-11-01', { validTo: '2022-10-31', salary: 35000 }),
        sw('2022-11-01', { socCode: '2231', salary: 35000 }),
      ],
      incomeYears: [
        '2019-20',
        '2020-21',
        '2021-22',
        '2022-23',
        '2023-24',
        '2024-25',
        '2025-26',
      ].map((taxYear) => ({
        taxYear,
        earnings: 35000,
      })),
    });
    expect(a).toMatchObject({
      outcome: 'POTENTIALLY_ELIGIBLE',
      pathwayYears: 5,
    });
  });

  test('care worker before the cut-off keeps 5 years', () => {
    const a = es({
      episodes: [sw('2023-02-01', { socCode: '6135', salary: 25000 })],
      incomeYears: ['2022-23', '2023-24', '2024-25', '2025-26'].map(
        (taxYear) => ({ taxYear, earnings: 25000 }),
      ),
    });
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2028-02-01',
    });
    expect(a.assumptions.join('')).toContain(
      '原文未规定同时符合过渡安排与标准路径时如何取舍',
    );
  });
});

function cl(
  overrides: Partial<PersonTimeline>,
  simulationDate = SIMULATION_DATE,
) {
  return evaluate({ timeline: timeline(overrides), simulationDate }).byRuleSet[
    'current-law-2026-11'
  ]!;
}

describe('Earned Settlement: pre April 2024 Skilled Worker cohort (p44)', () => {
  const es = (validFrom: string) =>
    evaluate({
      timeline: timeline({ episodes: [sw(validFrom)] }),
      simulationDate: SIMULATION_DATE,
    }).byRuleSet['earned-settlement-2026-11']!;

  test('a Skilled Worker since before 2024-04-04 gets the renewal note, with the pathway unchanged', () => {
    const a = es('2024-04-03');
    expect(a.assumptions.join('')).toContain('2035');
    expect(a.pathwayYears).toBe(es('2024-04-04').pathwayYears);
  });

  test('from 2024-04-04 there is no note', () => {
    expect(es('2024-04-04').assumptions.join('')).not.toContain('2035');
  });
});

describe('current law', () => {
  test('task 54 / LR 11.3–11.4: Long Residence waits for 12 months on a current route granted from 2024-04-11', () => {
    const person = (switchedOn: string) =>
      timeline({
        episodes: [
          {
            route: 'STUDENT',
            role: 'MAIN',
            validFrom: '2015-09-01',
            validTo: '2023-12-31',
          },
          {
            route: 'GRADUATE',
            role: 'MAIN',
            validFrom: '2024-01-01',
            validTo: addDaysIso(switchedOn, -1),
          },
          sw(switchedOn),
        ],
      });
    const lr = (a: SettlementAssessment) =>
      a.rules.find((r) => r.id === 'CL-LR-RESIDENCE-10Y')!;
    // Ten years done, but Skilled Worker only since 2026-06-01.
    const recent = cl({ ...person('2026-06-01') });
    expect(lr(recent).status).toBe('FAIL');
    expect(recent).toMatchObject({
      pathwayYears: 10,
      earliestDate: '2027-06-01',
    });
    expect(recent.assumptions.join()).toContain('LR 11.3');
    // review54-1: a Graduate (outside the other modelled routes) with ten
    // years done still gets the Long Residence forecast.
    const graduate = cl({
      episodes: [
        {
          route: 'STUDENT',
          role: 'MAIN',
          validFrom: '2015-10-01',
          validTo: '2026-05-31',
        },
        {
          route: 'GRADUATE',
          role: 'MAIN',
          validFrom: '2026-06-01',
          validTo: '2028-05-31',
        },
      ],
    });
    expect(graduate).toMatchObject({
      pathwayYears: 10,
      earliestDate: '2027-06-01',
    });
    expect(graduate.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
    // A current permission granted before 2024-04-11 is not affected.
    const earlier = cl({ ...person('2024-03-01') });
    expect(lr(earlier).status).toBe('PASS');
    expect(earlier.assumptions.join()).not.toContain('LR 11.3');
  });

  test('review33a-7 #1 dependants: English and Life in the UK are assessed for the projected joint date', () => {
    const run = (person: PersonTimeline) =>
      evaluate({
        timeline: person,
        principal: timeline({ episodes: [sw('2023-06-01')] }),
        simulationDate: SIMULATION_DATE,
        locale: 'en',
      }).byRuleSet['current-law-2026-11']!;
    const stillToMeet = (a: SettlementAssessment) =>
      a.assumptions.filter((x) => x.startsWith('Still to be met'));
    // B1 is enough today; the joint date falls after 2027-03-26, so the
    // dependent partner's B2 (SW 44.1) is listed as still to be met.
    const partner = run(
      timeline({
        episodes: [
          sw('2023-06-01', { role: 'DEPENDANT', dependantOf: 'PARTNER' }),
        ],
        english: { cefrLevel: 'B1' },
      }),
    );
    expect(partner.earliestDate).toBe('2028-05-04');
    expect(partner.rules.find((r) => r.id === 'CL-ENGLISH')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('B2'),
    });
    expect(stillToMeet(partner)).toHaveLength(1);
    // A child who is an adult by the joint date still has both to show.
    const child = run(
      timeline({
        dateOfBirth: '2010-01-01',
        english: undefined,
        lifeInTheUk: undefined,
        episodes: [
          sw('2023-06-01', { role: 'DEPENDANT', dependantOf: 'PARENT' }),
        ],
      }),
    );
    expect(child.earliestDate).toBe('2028-05-04');
    expect(stillToMeet(child)).toHaveLength(2);
  });

  test('review33a-5 a BN(O) child who takes their own BN(O) permission before the adult filing keeps that date (HK 62.1(a))', () => {
    const bno = (
      validFrom: string,
      validTo: string,
      extra: Partial<ImmigrationEpisode> = {},
    ): ImmigrationEpisode => ({
      route: 'HONG_KONG_BNO',
      role: 'MAIN',
      validFrom,
      validTo,
      ...extra,
    });
    // 18 on 2026-12-01, five years complete on 2027-06-10; own BN(O)
    // permission from 2026-12-20.
    const child = timeline({
      dateOfBirth: '2008-12-01',
      english: { cefrLevel: 'B1' },
      episodes: [
        bno('2022-06-10', '2026-12-19', {
          role: 'DEPENDANT',
          dependantOf: 'PARENT',
        }),
        bno('2026-12-20', '2031-11-09'),
      ],
    });
    const a = evaluate({
      timeline: child,
      principal: timeline({ episodes: [bno('2023-01-01', '2031-11-09')] }),
      simulationDate: '2026-11-01',
    }).byRuleSet['current-law-2026-11']!;
    expect(a).toMatchObject({ pathwayYears: 5, earliestDate: '2027-05-13' });
    expect(a.decidedBy).toContain('CL-HKBNO-RESIDENCE-5Y');
    // On the pathway they are on now, not only on that permission.
    expect(a.summary).not.toContain('你登记的');
  });

  test('review33a-5 a trip across 6 April does not drop the five-year partner date for an unasked tax year', () => {
    const partner = timeline({
      episodes: [
        {
          route: 'FAMILY_PARTNER_OR_PARENT',
          role: 'MAIN',
          validFrom: '2021-05-08',
          validTo: '2027-12-31',
          familyPermission: 'PARTNER_FIVE_YEAR',
        },
      ],
      relationships: [{ type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' }],
      absences: [{ from: '2026-04-04', to: '2026-04-10' }],
      // The questionnaire on 2026-04-04 asks up to the 2024-25 tax year.
      incomeYears: timeline()
        .incomeYears.filter((y) => y.taxYear !== '2025-26')
        .map((y) => ({ ...y, earnings: 40000 })),
    });
    for (const simulationDate of ['2026-04-03', '2026-04-04']) {
      const a = evaluate({ timeline: partner, simulationDate }).byRuleSet[
        'current-law-2026-11'
      ]!;
      expect(a).toMatchObject({ pathwayYears: 5, earliestDate: '2026-05-08' });
    }
  });

  test('review33b-2 on a departure day, turning 65 before the filing after the trip keeps the Skilled Worker date', () => {
    const person = (dateOfBirth: string) =>
      timeline({
        dateOfBirth,
        english: { cefrLevel: 'A2' },
        lifeInTheUk: undefined,
        episodes: [sw('2022-01-10')],
        absences: [{ from: SIMULATION_DATE, to: '2026-12-20' }],
      });
    // 65 on 2026-12-01: exempt from both on the filing date after return.
    const older = evaluate({
      timeline: person('1961-12-01'),
      simulationDate: SIMULATION_DATE,
    }).byRuleSet['current-law-2026-11']!;
    // The five years are not complete before that: as if away already (§13).
    expect(older).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2026-12-20',
    });
    expect(older.decidedBy).toContain('CL-SW-RESIDENCE-5Y');
    // Younger, with Life in the UK still to fill in for that date.
    const younger = evaluate({
      timeline: person('1975-01-01'),
      simulationDate: SIMULATION_DATE,
    }).byRuleSet['current-law-2026-11']!;
    expect(younger.earliestDate).toBe('2026-12-20');
    expect(younger.rules.find((r) => r.id === 'CL-KOL')?.status).toBe(
      'UNKNOWN',
    );
  });

  test('Skilled Worker for 7 years on £60,000 qualifies after 5 years', () => {
    expect(cl({})).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: SIMULATION_DATE,
    });
  });

  test('A6#6 2 years of Skilled Worker projects 5 years and assesses B2 at filing', () => {
    const a = cl({ episodes: [sw('2025-02-01')] });
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2030-01-04',
    });
    expect(a.rules.find((rule) => rule.id === 'CL-ENGLISH')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('按预计申请日 2030-01-04 判断'),
    });
  });

  test('£38,000 qualifies under SW 24.3 row C before 2024-04-04; from then it fails row A, and is insufficient without a SOC code', () => {
    expect(
      cl({
        episodes: [
          sw('2019-11-01', {
            salary: 38000,
            skilledWorkerRowE: { date: SIMULATION_DATE, qualifying: false },
          }),
        ],
      }).outcome,
    ).toBe('LIKELY_ELIGIBLE');
    expect(
      cl(
        {
          episodes: [
            sw('2024-04-04', {
              salary: 38000,
              sponsorshipCertificateDate: '2024-04-04',
            }),
          ],
        },
        '2029-04-04',
      ).outcome,
    ).toBe('LIKELY_NOT_ELIGIBLE');
    expect(
      cl(
        { episodes: [sw('2024-04-04', { salary: 38000, socCode: undefined })] },
        '2029-04-04',
      ).outcome,
    ).toBe('INSUFFICIENT_INFORMATION');
  });

  test('Student for 4 years is assessed under Long Residence', () => {
    const a = cl({
      episodes: [
        {
          route: 'STUDENT',
          role: 'MAIN',
          validFrom: '2022-09-01',
          validTo: '2027-01-31',
        },
      ],
    });
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 10,
      earliestDate: '2032-08-04',
      decidedBy: ['CL-ENGLISH', 'CL-KOL', 'CL-LR-RESIDENCE-10Y'],
    });
  });

  test('Long Residence after 10 years on Student and Graduate', () => {
    const a = cl({
      episodes: [
        {
          route: 'STUDENT',
          role: 'MAIN',
          validFrom: '2015-09-01',
          validTo: '2021-01-31',
        },
        {
          route: 'GRADUATE',
          role: 'MAIN',
          validFrom: '2021-02-01',
          validTo: '2027-01-31',
        },
      ],
    });
    expect(a).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 10 });
    expect(a.rules.some((r) => r.id.startsWith('CL-SW-'))).toBe(false);
  });

  // 4.2 report §4: Skilled Worker sets no settlement English requirement
  // before 2027-03-26, but Long Residence alongside needs B1 (LR 13.1(a)).
  test('Long Residence alongside Skilled Worker checks its own English level', () => {
    const episodes: ImmigrationEpisode[] = [
      {
        route: 'STUDENT',
        role: 'MAIN',
        validFrom: '2015-09-01',
        validTo: '2022-01-31',
      },
      sw('2022-02-01', { salary: 20000 }),
    ];
    const missing = cl({ episodes, english: undefined });
    expect(missing.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(
      missing.rules.filter((r) => r.id === 'CL-ENGLISH').map((r) => r.status),
    ).toEqual(['PASS']);
    expect(missing.assumptions.join('')).toContain(
      `Long Residence 10 年路径的英语按 LR 13.1 单独核对，以模拟日期 ${SIMULATION_DATE} 为准：未填写英语水平`,
    );
    const a2 = cl({ episodes, english: { cefrLevel: 'A2' } });
    expect(a2.outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(a2.assumptions.join('')).toContain('低于定居要求的 B1');
    expect(cl({ episodes, english: { cefrLevel: 'B1' } })).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 10,
    });
    expect(cl({ episodes, english: { exempt: true } }).outcome).toBe(
      'LIKELY_ELIGIBLE',
    );
  });
});

describe('dependants', () => {
  test('a dependant without a principal gets no Earned Settlement pathway or date', () => {
    const a = es({
      episodes: [sw('2025-01-15', { role: 'DEPENDANT', salary: undefined })],
    });
    expect(a.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(a.pathwayYears).toBeUndefined();
    expect(a.earliestDate).toBeUndefined();
    const pathway = a.rules.find((r) => r.id === 'ES-DEPENDANT-PATHWAY');
    expect(pathway?.status).toBe('UNKNOWN');
    expect(pathway?.explanation).toContain('填写主申请人信息后可判断');
  });

  test('a main applicant does not get the dependant rule', () => {
    expect(es({}).rules.some((r) => r.id === 'ES-DEPENDANT-PATHWAY')).toBe(
      false,
    );
  });
});

describe('decidedBy (contracts §16.1)', () => {
  const statuses = (a: SettlementAssessment) =>
    a.decidedBy?.map((id) => a.rules.find((r) => r.id === id)?.status);
  const swBasis = [
    'CL-SW-RESIDENCE-5Y',
    'CL-SW-SALARY',
    'CL-SW-GOING-RATE',
    'CL-ENGLISH',
    'CL-KOL',
  ];

  test('the passing candidate with its display-only residence rule, all PASS, on the day 5 years are completed', () => {
    const a = cl({ episodes: [sw('2021-11-04')] });
    expect(a.outcome).toBe('LIKELY_ELIGIBLE');
    expect(a.decidedBy).toEqual(swBasis);
    expect(statuses(a)).toEqual(swBasis.map(() => 'PASS'));
  });

  test('the projected candidate, without the pathways that fail', () => {
    const a = cl({ episodes: [sw('2025-02-01')] });
    expect(a.outcome).toBe('LIKELY_NOT_ELIGIBLE');
    // Task 215: the projected 2030 filing is under HC 791 (SW 23A.3 and the
    // one-off window instead of SW 24.3).
    expect(a.decidedBy).toEqual([
      'CL-SW-RESIDENCE-5Y',
      'CL-SW-FIVE-YEAR',
      'CL-SW-ONE-OFF',
      'CL-ENGLISH',
      'CL-KOL',
    ]);
    expect(statuses(a)?.[0]).toBe('FAIL');
    expect(a.rules.find((r) => r.id === 'CL-LR-RESIDENCE-10Y')?.status).toBe(
      'FAIL',
    );
  });

  test('Long Residence names its own residence rule', () => {
    const a = cl({
      episodes: [
        {
          route: 'STUDENT',
          role: 'MAIN',
          validFrom: '2015-09-01',
          validTo: '2021-01-31',
        },
        {
          route: 'GRADUATE',
          role: 'MAIN',
          validFrom: '2021-02-01',
          validTo: '2027-01-31',
        },
      ],
    });
    expect(a.decidedBy).toEqual([
      'CL-ENGLISH',
      'CL-KOL',
      'CL-LR-RESIDENCE-10Y',
    ]);
  });

  test('Earned Settlement: the 5-year earnings pathway, in rules order', () => {
    const a = es({});
    expect(a.pathwayYears).toBe(5);
    expect(a.decidedBy).toContain('ES-EARNINGS-5Y');
    expect(a.decidedBy).not.toContain('ES-EARNINGS-3Y');
    expect(a.decidedBy).not.toContain('ES-EARNINGS-10Y');
    expect(a.decidedBy).toEqual(
      a.rules.map((r) => r.id).filter((id) => a.decidedBy!.includes(id)),
    );
    expect(new Set(statuses(a))).toEqual(new Set(['PASS']));
  });

  test('a pending detail: the candidate that gives the pathway', () => {
    const a = es({
      episodes: [
        sw('2019-11-01', { validTo: '2022-10-31', salary: 35000 }),
        sw('2022-11-01', { socCode: '2231', salary: 35000 }),
      ],
      incomeYears: [
        '2019-20',
        '2020-21',
        '2021-22',
        '2022-23',
        '2023-24',
        '2024-25',
        '2025-26',
      ].map((taxYear) => ({ taxYear, earnings: 35000 })),
    });
    expect(a.outcome).toBe('POTENTIALLY_ELIGIBLE');
    expect(a.decidedBy).toContain('ES-PUBLIC-SERVICE');
    expect(a.decidedBy).not.toContain('ES-EARNINGS-5Y');
  });

  test('no pathway, no decidedBy', () => {
    expect(es({ lifeInTheUk: undefined })).not.toHaveProperty('decidedBy');
    expect(es({ english: { cefrLevel: 'B1' } })).not.toHaveProperty(
      'decidedBy',
    );
    const stopped = evaluate({
      timeline: timeline({ criminalRecord: [{ date: '2021-05-01' }] }),
      simulationDate: SIMULATION_DATE,
    });
    for (const id of RULE_SET_IDS) {
      expect(stopped.byRuleSet[id]).not.toHaveProperty('decidedBy');
    }
  });

  test('the same in English', () => {
    const request = {
      timeline: timeline({ episodes: [sw('2025-02-01')] }),
      simulationDate: SIMULATION_DATE,
    };
    const zh = evaluate(request);
    const en = evaluate({ ...request, locale: 'en' });
    for (const id of RULE_SET_IDS) {
      expect(en.byRuleSet[id]?.decidedBy).toEqual(zh.byRuleSet[id]?.decidedBy);
    }
  });
});
