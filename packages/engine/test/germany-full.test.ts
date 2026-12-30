import { germanyFull2026_11 } from '@uk-immigration/policy-data/germany';
import { describe, expect, test } from 'vitest';
import {
  DE_FULL_ROUTES,
  evaluateGermany,
  evaluateGermanyFull,
  type DeFullRequest,
  type DeFullRoute,
} from '../src';
import { commonChecks, type DeCommonAnswers } from '../src/germany-full-common';
import { feeChecks, type DeFeeAnswers } from '../src/germany-fees';
import { addDays } from '../src/dates';
import { expectSameFigures } from './helpers';

const day = '2026-11-23';
const evidence: DeCommonAnswers = {
  identityEstablished: true,
  nationalityEstablishedOrNotRequired: true,
  capableOrRepresented: true,
  passport: 'valid',
  evidenceAndAttendance: true,
  entry: 'required-visa-and-disclosed',
  security: 'no-known-ground',
  benefits: 'none-or-permitted',
  household: {
    members: ['single'],
    countableMonthlyIncome: 1243,
    warmRent: 550,
    additionalNeeds: 50,
    uncoveredPremiums: 80,
    sustainable: true,
    scopeAndDeductionsConfirmed: true,
  },
  insurance: ['statutory', 'family'],
  employmentAuthorisedOrNotRequired: true,
  permanentProfessionalPermissionOrNotRequired: true,
  provenGerman: 'B1',
  orientationScore: 15,
  housing: {
    qualityAndOccupancyConfirmed: true,
    localMinimumM2: 46,
    usableM2: 46,
  },
  address: 'registered',
  transition: 'ordinary',
};
const complete: DeFullRequest = {
  mobility: {
    titles: [
      { kind: 'other', validTo: null, noOtherLossEvent: true, trips: [] },
    ],
  },

  simulationDate: day,
  birthDate: '1990-06-20',
  firstEntry: '2021-11-23',
  permits: [{ kind: 'other', from: '2021-11-23' }],
  trips: [],
  contributionMonths: 60,
  common: evidence,
};
const pathway = (route: DeFullRoute, overrides: Partial<DeFullRequest> = {}) =>
  evaluateGermanyFull({ ...complete, ...overrides, routes: [route] }).columns[0]
    .pathways[0];
const rule = (
  route: DeFullRoute,
  id: string,
  answers: DeCommonAnswers,
  overrides: Partial<DeFullRequest> = {},
) =>
  commonChecks(route, {
    ...complete,
    ...overrides,
    common: { ...evidence, ...answers },
  }).find((c) => c.id === 'DE-' + id);
const fee = (
  route: DeFullRoute,
  id: string,
  fees: DeFeeAnswers = {},
  overrides: Partial<DeFullRequest> = {},
) =>
  feeChecks(route, { ...complete, ...overrides, fees }).find(
    (c) => c.id === 'DE-' + id,
  );

describe('German full route results', () => {
  test('omitted histories are unknown with localised, sourced rules and stable IDs for every route', () => {
    const result = (locale: 'en' | 'zh-CN') =>
      evaluateGermanyFull({ simulationDate: day, locale });
    const chinese = result('zh-CN');
    expect(chinese.policyAsOf).toBe(germanyFull2026_11.asOf);
    expect(chinese.columns[0].id).toBe('de.current-law-2026-11');
    const paths = chinese.columns[0].pathways;
    expect(paths.map((p) => p.id)).toEqual(
      DE_FULL_ROUTES.map((r) => 'DE-' + r),
    );
    const english = result('en');
    expectSameFigures(chinese, english);
    const en = english.columns[0].pathways;
    for (const [i, p] of paths.entries()) {
      expect(p.status, p.id).toBe('UNKNOWN');
      expect(p.earliestDate).toBeUndefined();
      expect(p.title).not.toBe(en[i].title);
      expect(new Set(p.checks.map((c) => c.id)).size).toBe(p.checks.length);
      expect(en[i].checks.map((c) => c.id)).toEqual(p.checks.map((c) => c.id));
      for (const [j, c] of p.checks.entries()) {
        expect(c.sources.length, c.id).toBeGreaterThan(0);
        expect(
          c.sources.every((s) => s.locator && /^SRC-\d+$/.test(s.srcId)),
        ).toBe(true);
        expect(c.title).not.toBe(en[i].checks[j].title);
        expect(c.explanation.length).toBeGreaterThan(0);
        if (c.status === 'UNKNOWN')
          expect(c.pendingDetails?.[0], c.id).toMatch(/^PD-/);
      }
    }
  });
  test('the fifth anniversary is met; missing evidence, a known failure, and procedure costs are independent', () => {
    expect(pathway('R01')).toMatchObject({ status: 'MET', earliestDate: day });
    expect(
      pathway('R01', { common: { ...evidence, insurance: ['unconfirmed'] } })
        .status,
    ).toBe('UNKNOWN');
    expect(
      pathway('R01', {
        common: {
          ...evidence,
          insurance: ['unconfirmed'],
          security: 'refusal-ground',
        },
      }).status,
    ).toBe('NOT_MET');
    expect(
      pathway('R01', {
        fees: { paid: 0 },
        common: {
          ...evidence,
          address: 'wrong-jurisdiction',
          evidenceAndAttendance: false,
        },
      }).status,
    ).toBe('MET');
    const before = pathway('R01', { simulationDate: '2026-11-22' });
    expect(before).toMatchObject({ status: 'FUTURE', earliestDate: day });
    expect(before.earliestDate).toBe(
      evaluateGermany({
        ...complete,
        firstEntry: complete.firstEntry!,
        permits: complete.permits!,
        trips: [],
        settlementRoute: 'general',
        naturalisationRoute: 'general',
        simulationDate: '2026-11-22',
      }).pathways[0].earliestDate,
    );
    expect(
      pathway('R01', {
        simulationDate: '2026-11-22',
        contributionMonths: 0,
        common: { ...evidence, recognisedEducation: true },
      }),
    ).toMatchObject({ status: 'FUTURE', earliestDate: day });
    expect(pathway('R01', { contributionMonths: 59 })).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2026-12-23',
    });
    expect(
      pathway('R01', {
        permits: [{ kind: 'subsidiary', from: complete.firstEntry! }],
      }).status,
    ).toBe('NOT_APPLICABLE');
  });
  test('ordinary and accelerated refugee terms and skilled graduation tiers use independent cutoffs', () => {
    const refugee = {
      permits: [{ kind: 'protection' as const, from: '2023-11-23' }],
      firstEntry: '2023-11-23',
    };
    expect(pathway('R05', refugee).checks[0].status).toBe('NOT_MET');
    expect(pathway('R05-fast', refugee).checks[0].status).toBe('MET');
    const skilled = {
      permits: [{ kind: 'skilled' as const, from: '2024-11-23' }],
      firstEntry: '2024-11-23',
    };
    expect(pathway('R02', skilled).checks[0].status).toBe('UNKNOWN');
    expect(
      pathway('R02', { ...skilled, trainedInGermany: true }).checks[0].status,
    ).toBe('MET');
    expect(
      pathway('R02', { ...skilled, trainedInGermany: false }).checks[0].status,
    ).toBe('NOT_MET');
  });
  test('a lost current title blocks the route even when the permit period would be long enough', () => {
    const mobility = {
      titles: [
        {
          kind: 'other' as const,
          noOtherLossEvent: false,
          validTo: '2027-02-01',
          trips: [],
        },
      ],
    };
    expect(pathway('R00', { mobility }).status).toBe('NOT_MET');
    expect(pathway('R01', { mobility }).status).toBe('NOT_MET');
    expect(
      pathway('R18', {
        mobility: {
          freedom: {
            permanentRightPreviouslyAcquired: true,
            subsequentTrips: [],
            lossDecision: 'clear',
          },
        },
        common: {},
        fees: {},
      }).status,
    ).toBe('MET');
  });
});

describe('common settlement requirements', () => {
  test('a cohabiting spouse can meet the pension threshold even when the applicant has only 36 months', () => {
    const pension = (
      spouseContributionMonths?: number,
      contributionMonths = 36,
    ) =>
      pathway('R01', {
        contributionMonths,
        common: {
          ...evidence,
          spouseInHousehold: true,
          spouseContributionMonths,
        },
      });
    const missing = pension();
    expect(missing.checks.find((c) => c.id === 'DE-C05')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: expect.arrayContaining(['PD-344']),
    });
    expect(missing.status).toBe('UNKNOWN');
    expect(missing.pendingDetails).toContain('PD-344');
    expect(missing.earliestDate).toBeUndefined();
    expect(missing.summary).toBeUndefined();
    const unconfirmedHousehold = pathway('R01', {
      contributionMonths: 36,
      common: { ...evidence, spouseContributionMonths: 60 },
    });
    expect(unconfirmedHousehold.status).toBe('UNKNOWN');
    expect(unconfirmedHousehold.earliestDate).toBeUndefined();
    for (const sufficient of [pension(60), pension(undefined, 60)]) {
      expect(sufficient.checks.find((c) => c.id === 'DE-C05')?.status).toBe(
        'MET',
      );
      expect(sufficient).toMatchObject({ status: 'MET', earliestDate: day });
    }
    const insufficient = pension(0);
    expect(insufficient.checks.find((c) => c.id === 'DE-C05')?.status).toBe(
      'NOT_MET',
    );
    expect(insufficient).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2028-11-23',
    });
  });
  test('a medical livelihood waiver covers its insurance component on general settlement', () => {
    const uninsured = (
      route: DeFullRoute,
      livelihoodMedicalWaiver: 'pending' | 'granted' | 'denied',
    ) =>
      pathway(route, {
        common: {
          ...evidence,
          livelihoodConfirmed: false,
          livelihoodMedicalWaiver,
          insurance: ['none'],
        },
      });
    for (const [ruling, status] of [
      ['pending', 'UNKNOWN'],
      ['granted', 'MET'],
      ['denied', 'NOT_MET'],
    ] as const) {
      const result = uninsured('R01', ruling);
      expect(result.checks.find((c) => c.id === 'DE-C03')?.status).toBe(status);
      expect(result.checks.find((c) => c.id === 'DE-C04')?.status).toBe(status);
      expect(result.status).toBe(status);
      expect(result.earliestDate).toBe(status === 'MET' ? day : undefined);
    }
    for (const route of ['R06', 'R05-fast'] as const) {
      expect(
        uninsured(route, 'granted').checks.find((c) => c.id === 'DE-C04')
          ?.status,
      ).toBe('NOT_MET');
    }
    const ordinaryRefugee = pathway('R05', {
      common: { ...evidence, insurance: ['none'] },
      settlement: { refugeeIncome: { medicalExemption: 'accepted' } },
    });
    expect(ordinaryRefugee.checks.find((c) => c.id === 'DE-C04')?.status).toBe(
      'MET',
    );
  });
  test.each([
    ['C01', { passport: 'unconfirmed' }, 'UNKNOWN'],
    ['C01', { capableOrRepresented: false }, 'NOT_MET'],
    ['C01-procedure', { evidenceAndAttendance: false }, 'NOT_MET'],
    ['C02', { entry: 'insufficient' }, 'NOT_MET'],
    ['C03', { benefits: 'disqualifying-entitlement' }, 'NOT_MET'],
    ['C04', { insurance: ['family', 'none'] }, 'NOT_MET'],
    ['C06', { security: 'investigation' }, 'UNKNOWN'],
    ['C07', { permanentProfessionalPermissionOrNotRequired: false }, 'NOT_MET'],
    ['C08', { provenGerman: 'A2' }, 'NOT_MET'],
    ['C09', { orientationScore: 14 }, 'NOT_MET'],
    [
      'C10',
      {
        housing: {
          usableM2: 45.99,
          localMinimumM2: 46,
          qualityAndOccupancyConfirmed: true,
        },
      },
      'NOT_MET',
    ],
    ['C11', { address: 'unverified' }, 'UNKNOWN'],
    ['C12', { transition: 'pending' }, 'UNKNOWN'],
  ] as const)('%s responds to changed evidence', (id, answers, expected) => {
    expect(rule('R01', id, {})?.status).toBe('MET');
    expect(rule('R01', id, answers as DeCommonAnswers)?.status).toBe(expected);
  });
  test('the household budget counts the statutory bands, rent, additional needs and uncovered insurance in cents', () => {
    const household: DeCommonAnswers['household'] = {
      ...evidence.household,
      members: [
        'partner',
        'partner',
        'otherAdult',
        'child14to17',
        'child6to13',
        'childUnder6',
      ],
      countableMonthlyIncome: 3361,
    };
    // 506 + 506 + 451 + 471 + 390 + 357 + 550 + 50 + 80 = 3361.
    expect(rule('R01', 'C03', { household })?.status).toBe('MET');
    expect(
      rule('R01', 'C03', {
        household: { ...household, countableMonthlyIncome: 3360.99 },
      })?.status,
    ).toBe('NOT_MET');
    expect(
      rule('R01', 'C03', {
        household: { ...household, scopeAndDeductionsConfirmed: false },
      })?.status,
    ).toBe('UNKNOWN');
  });
  // The livelihood checks of settlement (DE-C03) and naturalisation (DE-C49),
  // both decided by the household budget.
  const livelihoodChecks = (
    simulationDate: string,
    {
      common,
      citizenship,
      locale,
    }: {
      common?: DeCommonAnswers;
      citizenship?: DeFullRequest['citizenship'];
      locale?: 'en';
    } = {},
  ) => {
    const { pathways } = evaluateGermanyFull({
      ...complete,
      simulationDate,
      locale,
      common: { ...evidence, ...common },
      citizenship: {
        withoutSgbIIorXII: true,
        incomeException: 'none',
        applicationOn: '2025-12-01',
        ...citizenship,
      },
      routes: ['R01', 'R07'],
    }).columns[0];
    return ['DE-C03', 'DE-C49'].map((id, i) =>
      pathways[i].checks.find((c) => c.id === id)!,
    );
  };
  // SRC-426: RBSFV 2026 § 2 sets the amounts from 2026-01-01. SGB XII § 134
  // Abs. 1 keeps them until 2028-06-30; Abs. 2 adjusts them on 2028-07-01.
  test.each([
    ['2025-12-31', false],
    ['2026-01-01', true],
    ['2026-12-31', true],
    ['2027-01-01', true],
    ['2028-06-30', true],
    ['2028-07-01', false],
  ])(
    'on %s the amounts are set: %s, for settlement and for naturalisation',
    (simulationDate, set) => {
      const statuses = (countableMonthlyIncome: number) =>
        livelihoodChecks(simulationDate, {
          common: {
            household: { ...evidence.household, countableMonthlyIncome },
          },
        }).map(({ status }) => status);
      // 563 + 550 + 50 + 80 = 1243.
      expect(statuses(1243)).toEqual(
        set ? ['MET', 'MET'] : ['UNKNOWN', 'UNKNOWN'],
      );
      expect(statuses(1242.99)).toEqual(
        set ? ['NOT_MET', 'NOT_MET'] : ['UNKNOWN', 'UNKNOWN'],
      );
      // The answers are complete, so an open budget is down to the date, and
      // both checks say so in the same words.
      for (const [locale, note] of [
        [
          undefined,
          '家庭预算所用的基本生活标准（Regelbedarf）数额适用于 2026-01-01 至 2028-06-30，不能核算这个模拟日的预算。',
        ],
        [
          'en',
          'The standard needs amounts (Regelbedarf) in the household budget apply from 2026-01-01 to 2028-06-30, so the budget cannot be calculated for this simulation date.',
        ],
      ] as const)
        for (const check of livelihoodChecks(simulationDate, { locale })) {
          expect(check.explanation.startsWith(note), check.id).toBe(!set);
          expect(!!check.pendingDetails?.includes('PD-341')).toBe(!set);
        }
    },
  );
  test('both livelihood checks cite the amounts and the law that keeps them', () => {
    for (const { id, sources } of livelihoodChecks('2027-01-15'))
      expect(
        sources
          .filter(({ srcId }) => srcId === 'SRC-426')
          .map(({ locator }) => locator),
        id,
      ).toEqual([
        'RBSFV 2026 §§ 1–2; BMAS, Regelbedarf im Jahr 2026',
        'SGB XII § 134 Abs. 1–2 (BGBl. 2026 I Nr. 393 Art. 10 Nr. 6, p22)',
      ]);
  });
  test('a livelihood open for another reason does not blame the date', () => {
    const unconfirmed = {
      common: {
        household: {
          ...evidence.household,
          scopeAndDeductionsConfirmed: false,
        },
      },
    };
    const usual = livelihoodChecks('2028-06-30', unconfirmed);
    expect(usual[0].explanation).toBe(
      '仍需核实家庭范围、可计金额或收入能否持续。',
    );
    expect(usual[1].pendingDetails).toEqual(['PD-358']);
    for (const [i, day, answers] of [
      // Budget answers are missing.
      [0, '2028-07-01', unconfirmed],
      [1, '2028-07-01', unconfirmed],
      // The amounts are set; the question on benefits is open.
      [0, '2028-06-30', { common: { benefits: undefined } }],
      [1, '2028-06-30', { citizenship: { withoutSgbIIorXII: undefined } }],
      // The authority found the livelihood insufficient; a waiver is pending.
      [
        0,
        '2028-07-01',
        {
          common: {
            livelihoodAuthority: 'insufficient',
            livelihoodMedicalWaiver: 'pending',
          },
        },
      ],
      // Benefits rule the budget out; the work exception is open.
      [
        1,
        '2028-07-01',
        {
          citizenship: { withoutSgbIIorXII: false, incomeException: 'worker' },
        },
      ],
      // Support is confirmed; the question on benefits is open.
      [
        1,
        '2028-07-01',
        {
          citizenship: {
            sustainableHouseholdSupport: true,
            withoutSgbIIorXII: undefined,
          },
        },
      ],
    ] as const) {
      const { explanation, pendingDetails } = usual[i];
      expect(livelihoodChecks(day, answers)[i]).toMatchObject({
        status: 'UNKNOWN',
        explanation,
        pendingDetails,
      });
    }
  });
  test('sixty pension months, spouse, care, education and historic exceptions', () => {
    expect(rule('R01', 'C05', {}, { contributionMonths: 59 })?.status).toBe(
      'NOT_MET',
    );
    expect(
      rule('R01', 'C05', { creditedCareMonths: 1 }, { contributionMonths: 59 })
        ?.status,
    ).toBe('MET');
    expect(
      rule(
        'R01',
        'C05',
        { spouseInHousehold: true, spouseContributionMonths: 60 },
        { contributionMonths: 0 },
      )?.status,
    ).toBe('MET');
    expect(
      rule(
        'R09',
        'C05',
        { recognisedEducation: true },
        { contributionMonths: 0 },
      )?.status,
    ).toBe('NOT_MET');
    expect(
      rule('R01', 'C05', { transition: 'pre-2005' }, { contributionMonths: 0 })
        ?.status,
    ).toBe('MET');
    expect(
      rule('R01', 'C08', {
        transition: 'pre-2005',
        provenGerman: 'none',
        simpleSpokenGerman: true,
      })?.status,
    ).toBe('MET');
    expect(
      rule('R06', 'C09', { transition: 'pre-2005', orientationScore: 0 })
        ?.status,
    ).toBe('UNKNOWN');
    expect(
      rule('R01', 'C09', {
        orientationScore: 0,
        courseRightOrDutyException: true,
        simpleSpokenGerman: true,
      })?.status,
    ).toBe('MET');
    expect(
      rule('R02', 'C09', {
        orientationScore: 0,
        courseRightOrDutyException: true,
        simpleSpokenGerman: true,
      })?.status,
    ).toBe('NOT_MET');
    expect(rule('R03', 'C08', {})).toBeUndefined();
    expect(rule('R04', 'C09', {})).toBeUndefined();
    expect(rule('R05', 'C02', { entry: 'insufficient' })?.status).toBe('MET');
    expect(rule('R05-fast', 'C08', { provenGerman: 'B2' })?.status).toBe(
      'NOT_MET',
    );
    expect(
      rule('R01', 'C10', {
        housing: { usableM2: 100, householdAges: [40, 5, 1] },
      })?.explanation,
    ).toContain('22');
  });
});

describe('application and exam fee information', () => {
  test('the express surcharge links to its 2023 Gazette article', () => {
    const charge = pathway('R01', {
      fees: { expressAccepted: true },
    }).checks.find((c) => c.id === 'DE-C65-express');
    expect(charge?.sources).toContainEqual({
      srcId: 'SRC-434',
      locator: expect.stringContaining('2023 I Nr. 290'),
      url: 'https://www.recht.bund.de/bgbl/1/2023/290/regelungstext.pdf?__blob=publicationFile&v=2',
    });
  });
  test.each([
    ['R01', 'C65', {}, '113.00'],
    ['R13', 'C65', {}, '147.00'],
    ['R10', 'C65', {}, '124.00'],
    ['R06', 'C66', {}, '109.00'],
    ['R06', 'C66-advance', {}, '54.50'],
    ['R01', 'C65', { reduction: 'section52-protection-or-admission' }, '0.00'],
    [
      'R06',
      'C66',
      { reduction: 'section52-protection-or-admission' },
      '109.00',
    ],
    ['R01', 'C65', { stage: 'after-substantive-review' }, '56.50'],
    ['R01', 'C65', { stage: 'withdrawn-before-review' }, '0.00'],
    ['R01', 'C65', { expressAccepted: true }, '148.00'],
    ['R18', 'C68', { euDocument: 'certificate' }, '10.00'],
    ['R07', 'C69', {}, '255.00'],
    ['R07', 'C70', { citizenshipTest: 'bamf' }, '25.00'],
    ['R07', 'C70', { citizenshipTest: 'already-proved-or-exempt' }, '0.00'],
    ['R07', 'C71', { integration: 'external-lid' }, '25.00'],
    [
      'R02',
      'C71',
      {
        integration: 'course',
        courseExemption: 'ordinary',
        courseReimbursementBase: 205,
      },
      '102.50',
    ],
  ] as const)('%s %s applies its own tariff', (route, id, fees, expected) => {
    expect(fee(route, id, fees)?.explanation).toContain('€' + expected);
  });
  test('age at application, missing quotes, uncertain waivers and superseded amounts', () => {
    const child = { birthDate: '2010-11-23' };
    expect(fee('R11', 'C65', {}, child)?.explanation).toContain('55.00');
    expect(
      fee('R16', 'C69', { personalTaxableIncome: false }, child)?.explanation,
    ).toContain('51.00');
    expect(fee('R16', 'C69', {}, child)?.status).toBe('UNKNOWN');
    expect(
      fee(
        'R18',
        'C68',
        { euDocument: 'family-card' },
        { birthDate: '2002-11-24' },
      )?.explanation,
    ).toContain('27.60');
    expect(
      fee(
        'R18',
        'C68',
        { euDocument: 'family-card' },
        { birthDate: '2002-11-23' },
      )?.explanation,
    ).toContain('46.00');
    expect(
      fee('R18', 'C68', {
        euDocument: 'family-card',
        applicationDate: '2026-02-06',
      })?.status,
    ).toBe('UNKNOWN');
    expect(fee('R01', 'C67', { reduction: 'ordinary' })?.status).toBe('MET');
    expect(fee('R01', 'C67', { reduction: 'pending' })?.status).toBe('UNKNOWN');
    expect(fee('R01', 'C65', { reduction: 'pending' })?.status).toBe('UNKNOWN');
    expect(fee('R06', 'C66', { applicationDate: '2017-08-31' })?.status).toBe(
      'UNKNOWN',
    );
    expect(fee('R07', 'C70', { citizenshipTest: 'state' })?.status).toBe(
      'UNKNOWN',
    );
    expect(
      fee('R07', 'C71', { integration: 'commercial-or-repeat' })?.status,
    ).toBe('UNKNOWN');
    expect(
      fee('R16', 'C69-review', { stage: 'after-substantive-review' })
        ?.explanation,
    ).toContain('€25–€255');
    const course = {
      integration: 'course' as const,
      qualifyingChildren: 1,
      employeeGrossAnnual: 43602,
    };
    expect(fee('R01', 'C71-exemption', course)?.status).toBe('MET');
    expect(
      fee('R01', 'C71-exemption', { ...course, employeeGrossAnnual: 43602.01 })
        ?.status,
    ).toBe('NOT_MET');
    // 43% of the 2027 ceiling of €106,200; 2028 has no published ceiling.
    for (const [employeeGrossAnnual, applicationDate, expected] of [
      [45666, '2027-01-01', 'MET'],
      [45666.01, '2027-01-01', 'NOT_MET'],
      [45666, '2026-12-31', 'NOT_MET'],
      [45666, '2028-01-01', 'UNKNOWN'],
    ] as const)
      expect(
        fee('R01', 'C71-exemption', {
          ...course,
          employeeGrossAnnual,
          applicationDate,
        })?.status,
        `${employeeGrossAnnual} ${applicationDate}`,
      ).toBe(expected);
    expect(fee('R01', 'C65-paid', { paid: 112.99 })?.status).toBe('NOT_MET');
    expect(fee('R01', 'C65-paid', { paid: 113 })?.status).toBe('MET');
  });
});

test('security clearance and registration are reported independently, including the two-week deadline', () => {
  expect(
    rule('R01', 'C06-authority', { securityAuthority: 'clear' })?.status,
  ).toBe('MET');
  expect(
    rule('R01', 'C06-authority', { securityAuthority: 'pending' })?.status,
  ).toBe('UNKNOWN');
  expect(rule('R01', 'C06', { securityAuthority: 'refused' })?.status).toBe(
    'NOT_MET',
  );
  expect(
    rule('R01', 'C11-deadline', {
      movedOn: '2026-11-01',
      registeredOn: '2026-11-15',
    })?.status,
  ).toBe('MET');
  expect(
    rule('R01', 'C11-deadline', {
      movedOn: '2026-11-01',
      registeredOn: '2026-11-16',
    })?.status,
  ).toBe('NOT_MET');
});

test('a documented return extension keeps the title and at most six months of the absence', () => {
  const trip = { departed: '2023-01-01', returned: '2023-08-01' };
  const details: Partial<DeFullRequest> = {
    trips: [trip],
    mobility: {
      titles: [
        {
          kind: 'other',
          validTo: null,
          noOtherLossEvent: true,
          trips: [
            {
              ...trip,
              nonTemporary: false,
              approvedReturnBy: '2023-09-01',
              exception: 'none',
            },
          ],
        },
      ],
    },
  };
  expect(pathway('R00', details).status).toBe('MET');
  // 30 days past the 6 months do not count (§ 9 Abs. 4 Nr. 2 AufenthG).
  expect(pathway('R01', details)).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2026-12-23',
  });
  const card = pathway('R03', {
    permits: undefined,
    mobility: { blueCard: { cardHeldAtDecision: true } },
  });
  expect(card.checks[0].status).toBe('MET');
  expect(card.status).toBe('UNKNOWN');
});

describe('a planned long trip and the dates around it (task 293)', () => {
  // On one permit since 2023; the five years end on 2028-01-01.
  const from = '2023-01-01';
  const past = { departed: '2024-07-01', returned: '2024-07-20' };
  const answered = {
    nonTemporary: false,
    approvedReturnBy: null,
    exception: 'none' as const,
  };
  const dates = (
    planned: { departed: string; returned: string },
    entered: object[],
  ) =>
    (['R01', 'R07'] as const).map((route) => {
      const p = pathway(route, {
        firstEntry: from,
        permits: [{ kind: 'other', from, to: '2031-12-31' }],
        trips: [past, planned],
        mobility: {
          titles: [
            {
              kind: 'other',
              from,
              validTo: '2031-12-31',
              noOtherLossEvent: true,
              trips: entered as (typeof past)[],
            },
          ],
        },
      });
      return [p.checks[0].status, p.earliestDate ?? p.timeEarliestDate];
    });
  const later = { departed: '2029-02-01', returned: '2029-10-01' };
  const sooner = { departed: '2027-02-01', returned: '2027-10-01' };
  const held = { ...past, ...answered };

  test('after the date: the date stands, whatever past trip the document lists', () => {
    const stands = [
      ['NOT_MET', '2028-01-01'],
      ['NOT_MET', '2028-01-01'],
    ];
    expect(dates(later, [held])).toEqual(stands);
    expect(dates(later, [])).toEqual(stands);
    expect(dates(later, [held, { ...later, ...answered }])).toEqual(stands);
    // An approved return changes nothing before the trip either.
    expect(
      dates(later, [
        held,
        { ...later, ...answered, approvedReturnBy: '2029-12-31' },
      ]),
    ).toEqual(stands);
  });

  test('before the date: the title lapses, unless a document keeps it', () => {
    const lapsed = [
      ['NOT_MET', undefined],
      ['NOT_MET', undefined],
    ];
    expect(dates(sooner, [held])).toEqual(lapsed);
    expect(dates(sooner, [held, { ...sooner, ...answered }])).toEqual(lapsed);
    // Approved: 60 days past the 6 months do not count for settlement, and
    // habitual residence goes on (§ 12b Abs. 1 Satz 2 StAG).
    const approved = { ...sooner, ...answered, approvedReturnBy: '2027-12-31' };
    for (const entered of [[held, approved], [approved]])
      expect(dates(sooner, entered)).toEqual([
        ['NOT_MET', '2028-03-02'],
        ['NOT_MET', '2028-01-01'],
      ]);
  });

  test('a short trip after it does not count as keeping the title', () => {
    // The study exchange may end the title; the holiday on it does not.
    const exchange = { departed: '2027-02-01', returned: '2027-10-01' };
    const holiday = { departed: '2027-12-01', returned: '2027-12-20' };
    const p = pathway('R01', {
      firstEntry: from,
      permits: [{ kind: 'research', from, to: '2031-12-31' }],
      trips: [exchange, holiday],
      mobility: {
        titles: [
          {
            kind: 'research',
            from,
            validTo: '2031-12-31',
            noOtherLossEvent: true,
            trips: [{ ...holiday, ...answered }],
          },
        ],
      },
    });
    expect(p.checks[0].status).toBe('NOT_MET');
  });

  test.each([
    ['held when leaving', '2027-01-01'],
    ['switched to while away', '2027-04-01'],
  ])('the Blue Card’s 12 months do not keep the permit %s', (_, next) => {
    const trip = { departed: '2027-03-01', returned: '2027-11-01' };
    const p = pathway('R01', {
      firstEntry: from,
      permits: [
        { kind: 'blue-card', from, to: addDays(next, -1) },
        { kind: 'other', from: next, to: '2031-12-31' },
      ],
      trips: [trip],
      mobility: {
        titles: [
          {
            kind: 'blue-card',
            from,
            validTo: addDays(next, -1),
            noOtherLossEvent: true,
            trips: [{ ...trip, ...answered }],
          },
        ],
      },
    });
    expect(p.checks[0].status).toBe('NOT_MET');
  });
});

test('family reunification and overseas periods are not interchangeable with ordinary residence', () => {
  expect(
    pathway('R04', {
      firstEntry: '2023-11-23',
      permits: [{ kind: 'german-family', from: '2023-11-23' }],
    }).checks[0].status,
  ).toBe('MET');
  expect(
    pathway('R04', {
      firstEntry: '2023-11-24',
      permits: [{ kind: 'german-family', from: '2023-11-24' }],
    }).checks[0].status,
  ).toBe('NOT_MET');
  expect(pathway('R06').checks[0].status).toBe('MET');
  expect(pathway('R06', { firstEntry: '2021-11-24' }).checks[0].status).toBe(
    'NOT_MET',
  );
  expect(pathway('R15', { contributionMonths: 0 }).checks[0].status).toBe(
    'MET',
  );
  expect(
    pathway('R15', { firstEntry: '2021-11-24', contributionMonths: 0 })
      .checks[0].status,
  ).toBe('NOT_MET');
  expect(pathway('R07').checks[0].status).toBe('MET');
  expect(pathway('R07', { firstEntry: '2021-11-24' }).checks[0].status).toBe(
    'NOT_MET',
  );
  expect(pathway('R08', { marriedOn: '2024-11-23' }).checks[0].status).toBe(
    'MET',
  );
  expect(pathway('R08', { marriedOn: '2024-11-24' }).checks[0].status).toBe(
    'NOT_MET',
  );
});

test('a LiD score beyond the number of questions needs correction', () => {
  expect(rule('R01', 'C09', { orientationScore: 34 })?.status).toBe('UNKNOWN');
});

test('a residence timeline alone does not resolve other grounds for termination of the title', () => {
  const full = pathway('R01', { mobility: undefined });
  expect(full.checks[0].status).toBe('MET');
  expect(full.checks.find((c) => c.id === 'DE-C63-current')?.status).toBe(
    'UNKNOWN',
  );
  expect(full.status).toBe('UNKNOWN');
});

test('a short holiday does not erase humanitarian permit years; long absences need separate credit', () => {
  const permits = [{ kind: 'subsidiary' as const, from: '2021-11-23' }];
  const time = (returned: string) =>
    pathway('R09', {
      permits,
      trips: [{ departed: '2023-01-01', returned }],
    }).checks.find((c) => c.id === 'DE-C32-time')?.status;
  expect(time('2023-01-07')).toBe('MET');
  expect(time('2023-08-01')).toBe('UNKNOWN');
});

test('recognised resettlement is counted on its own permit while a different § 23(2) period is not reclassified', () => {
  const result = (protectedEarlier: boolean) =>
    pathway('R05', {
      firstEntry: '2019-01-01',
      permits: [
        {
          kind: 'resettlement',
          from: '2019-01-01',
          protectedResettlement: protectedEarlier,
        },
        {
          kind: 'resettlement',
          from: '2024-01-01',
          protectedResettlement: true,
        },
      ],
      settlement: { resettlementWithdrawalGrounds: false },
    });
  expect(result(true).checks[0].status).toBe('MET');
  expect(result(false).checks[0].status).toBe('NOT_MET');
  expect(
    result(false).checks.find((c) => c.id === 'DE-C24-title')?.status,
  ).toBe('MET');
});

test('refugee settlement applies the notice wording in force on the decision day and the protection exemption on the application day', () => {
  const refugee = (
    date: string,
    notice: NonNullable<DeFullRequest['settlement']>['bamfNotice'],
    route: 'R05' | 'R05-fast' = 'R05',
  ) =>
    pathway(route, {
      simulationDate: date,
      firstEntry: '2017-01-01',
      permits: [{ kind: 'protection', from: '2017-01-01' }],
      mobility: {
        titles: [
          {
            kind: 'protection',
            validTo: null,
            noOtherLossEvent: true,
            trips: [],
          },
        ],
      },
      common: { ...evidence, provenGerman: 'C1' },
      settlement: {
        protectionTitle: 'section25-refugee',
        bamfNotice: notice,
        refugeeIncome: {
          ordinaryDecision: 'accepted',
          acceleratedDecision: 'accepted',
        },
      },
      fees: {
        applicationDate: date,
        reduction: 'section52-protection-or-admission',
        paid: 0,
      },
    });
  const historic = refugee('2025-11-20', 'confirmed-none');
  expect(historic).toMatchObject({ status: 'MET', earliestDate: '2025-11-20' });
  expect(historic.checks).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ id: 'DE-C24-notice', status: 'MET' }),
      expect.objectContaining({
        id: 'DE-C65',
        status: 'MET',
        explanation: expect.stringContaining('€0.00'),
      }),
      expect.objectContaining({ id: 'DE-C65-paid', status: 'MET' }),
      expect.objectContaining({ id: 'DE-C67', status: 'MET' }),
    ]),
  );
  for (const notice of ['revocation', 'withdrawal'] as const) {
    const result = refugee('2025-11-20', notice);
    expect(result.status).toBe('NOT_MET');
    expect(result.earliestDate).toBeUndefined();
    expect(result.checks.find((c) => c.id === 'DE-C24-notice')?.status).toBe(
      'NOT_MET',
    );
  }
  expect(refugee('2026-06-11', 'deprivation').status).toBe('MET');
  expect(refugee('2026-06-12', 'deprivation').status).toBe('NOT_MET');
  expect(refugee('2026-06-12', 'deprivation', 'R05-fast').status).toBe('MET');
  for (const [date, notice] of [
    ['2025-11-20', 'only-applicant-unaware'],
    ['2022-12-31', 'confirmed-none'],
  ] as const) {
    const result = refugee(date, notice);
    expect(result.status).toBe('UNKNOWN');
    expect(result.earliestDate).toBeUndefined();
    expect(result.checks.find((c) => c.id === 'DE-C24-notice')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-351'],
    });
  }
});

test.each([
  ['association-right', undefined, 23],
  ['authority-set', 20, 20],
] as const)(
  'substantive review uses the %s processing charge for payment',
  (reduction, assessedFee, amount) => {
    const run = (paid: number) =>
      pathway('R01', {
        fees: {
          stage: 'after-substantive-review',
          reduction,
          assessedFee,
          paid,
        },
      });
    for (const [paid, status] of [
      [amount, 'MET'],
      [amount - 0.01, 'NOT_MET'],
    ] as const) {
      const result = run(paid);
      expect(result).toMatchObject({ status: 'MET', earliestDate: day });
      for (const id of ['DE-C65', 'DE-C65-advance']) {
        expect(result.checks.find((c) => c.id === id)).toMatchObject({
          status: 'MET',
          explanation: expect.stringContaining('€' + amount.toFixed(2)),
        });
      }
      expect(result.checks.find((c) => c.id === 'DE-C65-paid')?.status).toBe(
        status,
      );
    }
  },
);

test('a livelihood not yet assessed by the authority leaves the household budget to decide; only an adverse finding fails (recheck-83 #1)', () => {
  // AufenthG § 9 Abs. 2 Satz 1 Nr. 2 (SRC-100): a pending assessment is not a refusal.
  expect(rule('R01', 'C03', { livelihoodAuthority: 'pending' })?.status).toBe(
    'MET',
  );
  expect(
    rule('R01', 'C03', {
      livelihoodAuthority: 'pending',
      household: { ...evidence.household, countableMonthlyIncome: 100 },
    })?.status,
  ).toBe('NOT_MET');
  expect(
    rule('R01', 'C03', { livelihoodAuthority: 'pending', household: undefined })
      ?.status,
  ).toBe('UNKNOWN');
  expect(
    rule('R01', 'C03', { livelihoodAuthority: 'insufficient' })?.status,
  ).toBe('NOT_MET');
  expect(
    rule('R01', 'C03', {
      livelihoodAuthority: 'confirmed',
      household: undefined,
      benefits: undefined,
    })?.status,
  ).toBe('MET');
  expect(
    pathway('R01', {
      common: { ...evidence, livelihoodAuthority: 'pending' },
    }),
  ).toMatchObject({ status: 'MET', earliestDate: day });
});

test('a passed LiD score is not overridden by a pending alternative proof (recheck-83 #2)', () => {
  // AufenthG § 9 Abs. 2 Satz 1 Nr. 8 (SRC-100); IntV § 17 Abs. 1–2 (SRC-412).
  expect(
    rule('R01', 'C09', { orientationScore: 20, knowledgeEvidence: 'pending' })
      ?.status,
  ).toBe('MET');
  expect(
    pathway('R01', {
      common: {
        ...evidence,
        orientationScore: 20,
        knowledgeEvidence: 'pending',
      },
    }),
  ).toMatchObject({ status: 'MET', earliestDate: day });
  // A failed score still waits for the pending proof.
  expect(
    rule('R01', 'C09', { orientationScore: 10, knowledgeEvidence: 'pending' })
      ?.status,
  ).toBe('UNKNOWN');
  expect(rule('R01', 'C09', { orientationScore: 10 })?.status).toBe('NOT_MET');
});

// review140-1 #6: both dates of an uncertain § 9b Abs. 1 Satz 5 trip reach
// the full result's time check.
test('the EU long-term time check carries both readings of a trip under § 9b Abs. 1 Satz 5', () => {
  const p = pathway('R06', {
    simulationDate: '2026-11-23',
    firstEntry: '2021-05-01',
    permits: [
      { kind: 'protection', from: '2021-05-01', internationalProtection: true },
    ],
    trips: [
      {
        departed: '2026-03-01',
        returned: '2026-03-20',
        foundWithoutRightElsewhere: true,
      },
    ],
    mobility: {
      titles: [
        {
          kind: 'protection',
          validTo: null,
          noOtherLossEvent: true,
          trips: [],
        },
      ],
    },
  });
  const time = p.checks.find((c) => c.id === 'DE-C28')!;
  expect(time.status).toBe('UNKNOWN');
  expect(time.pendingDetails).toContain('PD-157');
  expect(time.explanation).toContain('2031-03-20');
  expect(time.explanation).toContain('2026-03-01');
});

// review140-4 suggestion: on the day of leaving the full result shows the
// date if you apply before leaving and the projected date after the break.
test('on the day of leaving the EU long-term time check shows both dates', () => {
  const p = pathway('R06', {
    simulationDate: '2026-07-01',
    firstEntry: '2021-05-01',
    permits: [
      { kind: 'protection', from: '2021-05-01', internationalProtection: true },
    ],
    trips: [
      {
        departed: '2026-07-01',
        returned: '2026-07-20',
        foundWithoutRightElsewhere: true,
      },
    ],
    mobility: {
      titles: [
        {
          kind: 'protection',
          validTo: null,
          noOtherLossEvent: true,
          trips: [],
        },
      ],
    },
  });
  const time = p.checks.find((c) => c.id === 'DE-C28')!;
  expect(time.status).toBe('UNKNOWN');
  expect(time.explanation).toContain('最早 2026-07-01');
  expect(time.explanation).toContain('2031-07-20');
});
