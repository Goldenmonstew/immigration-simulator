import { describe, expect, test } from 'vitest';
import { portugalFull2026_11 } from '@uk-immigration/policy-data';
import { evaluatePortugal, evaluatePortugalFull } from '../src';
import type {
  PtFullRequest,
  PtInvestment,
  PtLanguageEvidence,
  PtNationalityCrime,
} from '../src';
import { expectSameFigures } from './helpers';

const adult: PtFullRequest = {
  simulationDate: '2026-11-23',
  locale: 'en',
  route: 'other',
  birthDate: '1990-11-23',
  permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
  trips: [],
};

const nationality: NonNullable<PtFullRequest['nationality']> = {
  statelessRecognized: true,
  statelessRecognitionBasis: 'lei-47-2026',
  newLanguageAccepted: true,
  cultureAccepted: true,
  civicsAccepted: true,
  declaration: 'completed',
  crime: { record: 'none' },
  security: 'clear',
  sanctions: 'clear',
  language: { kind: 'ciple' },
  documentsReady: true,
};

const residence: NonNullable<PtFullRequest['residence']> = {
  means: {
    region: 'mainland',
    otherAdults: 1,
    dependantChildren: 1,
    supportedMonths: 12,
    monthlyEligibleEur: 1473.84,
    confirmedMonthlyMinimumEur: 1473.84,
    stable: true,
    solidarityReliance: false,
  },
  accommodation: 'documented',
  language: { kind: 'pla', level: 'A2', recognized: true },
  healthCoverage: 'sns-proof',
  tax: 'compliant',
  socialSecurity: 'recognized-arrangement',
  travelDocumentValid: true,
  criminalRecordAvailable: true,
  statusCancellation: 'clear',
  criminalSentence: {
    totalYears: 1,
    scope: 'complete',
    permanentWindowVerified: true,
  },
  generalRefusal: {
    sisAlert: false,
    ucfeExclusion: false,
    longestFinalPortuguesePrisonYears: 1,
    comparablePortugueseConvictions: 1,
  },
  fees: { column: 'right', paid: true, exemption: 'none' },
};

const renewal: NonNullable<PtFullRequest['renewal']> = {
  purpose: 'employment',
  purposeEvidence: true,
  residencePermitCancelled: false,
  contumacia: 'none',
  publicOrder: 'clear',
  euRestrictiveMeasure: false,
};

const longTerm: NonNullable<PtFullRequest['longTerm']> = {
  basis: 'ordinary',
  currentCategory: 'qualifying',
  publicOrder: 'clear',
  memberStateChecks: 'clear',
};

const investment: NonNullable<PtFullRequest['investment']> = {
  operation: 'grant',
  holder: 'investor',
  entry: 'schengen-visa',
  firstEntry: '2026-08-25',
  regularizedOn: '2026-11-23',
  lawfullyInPortugal: true,
  visaRefusalGround: false,
  socialRegistration: 'not-required',
  qualifyingConviction: true,
  convictionMaximumYears: 1,
  admissionReview: 'clear',
  healthReview: 'clear',
  domesticImmigrationAlert: false,
  euRestrictiveMeasure: false,
  foreignRecordDate: '2026-08-23',
  accompanyingTaxEvidenceDate: '2026-10-09',
  documentsReady: true,
  investedOn: '2026-11-23',
  commercialVehicleQualified: true,
  realEstateExposure: false,
  investmentEvidenceAccepted: true,
  investment: { kind: 'jobs', jobs: 10 },
};

const freeMovement: NonNullable<PtFullRequest['freeMovement']> = {
  applicant: 'eu-eea-swiss',
  basis: 'ordinary',
  continuousResidenceFrom: '2021-11-23',
  expulsionExecuted: false,
  historicalBasisReview: 'clear',
  documents: 'standard',
  publicRestrictions: 'clear',
  feeMode: 'digital',
  feePaid: true,
};

const partner: NonNullable<PtFullRequest['partner']> = {
  kind: 'marriage',
  current: true,
  portuguesePartner: true,
  partnerPortugueseSince: '1991-01-01',
  relationshipFrom: '2020-11-22',
  registrationAccepted: true,
  commonPortugueseChild: false,
  foreignService: 'nontechnical-or-voluntary',
  documentsReady: true,
};

const A = 'PT-NATURALISATION';
const B = 'PT-PERMANENT';
const C = 'PT-EU-LONG-TERM';
const D = 'PT-GOLDEN-VISA';
const E = 'PT-TEMPORARY-RENEWAL';
const F = 'PT-FREE-MOVEMENT-PERMANENT';
const G = 'PT-PARTNER-NATIONALITY';

const result = (patch: Partial<PtFullRequest> = {}) =>
  evaluatePortugalFull({ ...adult, ...patch });
const pathway = (id: string, patch: Partial<PtFullRequest> = {}) =>
  result(patch).columns[0].pathways.find((item) => item.id === id)!;
const condition = (
  id: string,
  rule: string,
  patch: Partial<PtFullRequest> = {},
) => pathway(id, patch).checks.find((item) => item.id === `PT-${rule}`)!;
const statuses = (
  id: string,
  patch: Partial<PtFullRequest>,
  expected: Record<string, string>,
) => {
  const byId = Object.fromEntries(
    pathway(id, patch).checks.map((c) => [c.id, c.status]),
  );
  for (const [rule, status] of Object.entries(expected))
    expect(byId[`PT-${rule}`], rule).toBe(status);
};

describe('review92-1', () => {
  test.each([
    [true, true, 'MET', '2026-11-23'],
    [undefined, true, 'UNKNOWN', undefined],
    [true, undefined, 'UNKNOWN', undefined],
    [false, true, 'NOT_MET', undefined],
    [true, false, 'NOT_MET', undefined],
  ] as const)(
    'ARI family grant with sponsor %s and accepted relationship %s',
    (sponsorAriValid, familyEvidenceAccepted, status, earliestDate) => {
      const request = {
        residence: {
          ...residence,
          means: { officialAssessment: 'clear' as const },
        },
        investment: {
          ...investment,
          holder: 'family' as const,
          sponsorAriValid,
          familyEvidenceAccepted,
          firstEntry: undefined,
          regularizedOn: undefined,
          investment: undefined,
          investedOn: undefined,
          investmentEvidenceAccepted: undefined,
        },
      };
      statuses(D, request, { D01: status });
      const path = pathway(D, request);
      expect(path.status).toBe(status);
      expect(path.earliestDate).toBe(earliestDate);
      expect(path.checks.some(({ id }) => /^PT-D0[56]/.test(id))).toBe(false);
    },
  );

  test('first EU permanent certificate uses absence rules after the acquisition date', () => {
    const request = {
      route: 'eu' as const,
      freeMovement: {
        ...freeMovement,
        continuousResidenceFrom: '2018-01-01',
        historicalBasisReview: undefined,
        identityAtEntryValid: true,
        residenceBasis: 'worker' as const,
        absences: [
          {
            departed: '2024-01-01',
            returned: '2024-09-01',
            reason: 'ordinary' as const,
          },
        ],
      },
    };
    statuses(F, request, {
      F01: 'MET',
      F02: 'MET',
      F03: 'MET',
      'F02-RETENTION': 'MET',
    });
    expect(pathway(F, request)).toMatchObject({
      status: 'MET',
      earliestDate: '2023-01-01',
    });
    const loss = {
      ...request,
      freeMovement: {
        ...request.freeMovement,
        absences: [
          {
            departed: '2024-01-01',
            returned: '2026-01-02',
            reason: 'ordinary' as const,
          },
        ],
      },
    };
    statuses(F, loss, { F02: 'MET', 'F02-RETENTION': 'NOT_MET' });
    expect(pathway(F, loss)).toMatchObject({
      status: 'NOT_MET',
      earliestDate: undefined,
    });
  });

  const descendant = {
    ...freeMovement,
    applicant: 'third-country-family' as const,
    continuousResidenceFrom: '2019-01-01',
    relationship: 'descendant' as const,
    relationshipVerified: true,
    sponsorEligible: true,
    accompaniesOrJoins: true,
    livedWithSponsor: true,
    dependant: false,
    historicalBasisReview: undefined,
    residenceBasis: 'family' as const,
    identityAtEntryValid: true,
    sponsorResidenceBasisEstablished: true,
  };

  test('first third-country family card uses the descendant age at acquisition', () => {
    const request = { birthDate: '2004-08-02', freeMovement: descendant };
    statuses(F, request, {
      F01: 'MET',
      F02: 'MET',
      F03: 'MET',
      'F02-RETENTION': 'MET',
    });
    expect(pathway(F, request)).toMatchObject({
      status: 'MET',
      earliestDate: '2024-01-01',
    });
  });

  test.each([
    ['2024-01-01', 'MET', '2021-11-23'],
    ['2024-04-01', 'UNKNOWN', undefined],
    ['2024-07-01', 'UNKNOWN', undefined],
    ['2024-07-02', 'NOT_MET', undefined],
  ] as const)(
    'third-country family retention with absence until %s',
    (returned, status, earliestDate) => {
      const request = {
        freeMovement: {
          ...descendant,
          operation: 'retain' as const,
          permanentRightAcquiredOn: '2021-11-23',
          absences: [{ departed: '2022-01-01', returned }],
        },
      };
      statuses(F, request, { 'F02-RETENTION': status });
      const path = pathway(F, request);
      expect(path).toMatchObject({ status, earliestDate });
      if (status === 'UNKNOWN') expect(path.pendingDetails).toContain('PD-396');
    },
  );

  test.each([
    [undefined, 'UNKNOWN', undefined],
    ['clear', 'MET', '2024-01-01'],
    ['barred', 'NOT_MET', undefined],
  ] as const)(
    'other-family permission %s controls eligibility and historical basis',
    (otherFamilyPermission, status, earliestDate) => {
      const request = {
        freeMovement: {
          ...descendant,
          relationship: 'other-family' as const,
          otherFamilyPermission,
        },
      };
      statuses(F, request, { F01: status, F03: status });
      expect(pathway(F, request)).toMatchObject({ status, earliestDate });
    },
  );

  test.each([
    [1000, 'MET', '2026-11-23'],
    [400, 'NOT_MET', undefined],
    [undefined, 'UNKNOWN', undefined],
  ] as const)(
    'employment renewal uses confirmed net income of %s',
    (monthlyEligibleEur, status, earliestDate) => {
      const request = {
        renewal,
        residence: {
          ...residence,
          means: {
            sources: ['employment' as const],
            stable: true,
            monthlyEligibleEur,
            confirmedMonthlyMinimumEur: 818.8,
            supportedMonths: 12,
          },
        },
      };
      statuses(E, request, { E01: 'MET', E02: status });
      expect(pathway(E, request)).toMatchObject({ status, earliestDate });
    },
  );

  test.each([
    [undefined, 'UNKNOWN', undefined],
    [true, 'MET', '2026-11-23'],
    [false, 'NOT_MET', undefined],
  ] as const)(
    'old CPLP language presumption with birthplace %s',
    (bornInOfficialPortugueseCountry, status, earliestDate) => {
      const request = {
        route: 'cplp' as const,
        pendingApplication: '2026-02-01',
        nationality: {
          ...nationality,
          bornInOfficialPortugueseCountry,
          language: { kind: 'none' as const },
        },
      };
      statuses(A, request, { A13: status });
      expect(pathway(A, request)).toMatchObject({ status, earliestDate });
      if (status === 'UNKNOWN') {
        expect(condition(A, 'A13', request).explanation).toContain(
          'born in a country',
        );
      }
    },
  );

  test('known renewal, free-movement and partner waiting dates require clear substantive conditions', () => {
    const ordinary = {
      simulationDate: '2026-10-23',
      residence,
      renewal,
    };
    statuses(E, ordinary, { E01: 'NOT_MET', E02: 'MET' });
    expect(pathway(E, ordinary)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2026-10-24',
    });
    const expelled = {
      ...ordinary,
      renewal: { ...renewal, servingSentence: true, expulsionOrdered: true },
    };
    expect(pathway(E, expelled)).toMatchObject({
      status: 'NOT_MET',
      earliestDate: undefined,
    });

    const movement = {
      freeMovement: { ...freeMovement, continuousResidenceFrom: '2021-11-24' },
    };
    statuses(F, movement, { F02: 'NOT_MET' });
    expect(pathway(F, movement)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2026-11-24',
    });
    const missingBasis = {
      freeMovement: {
        ...movement.freeMovement,
        historicalBasisReview: undefined,
      },
    };
    expect(pathway(F, missingBasis)).toMatchObject({
      status: 'UNKNOWN',
      earliestDate: undefined,
    });

    const marriage = {
      partner: {
        ...partner,
        relationshipFrom: '2023-11-23',
        commonPortugueseChild: true,
      },
      nationality,
    };
    statuses(G, marriage, { G01: 'NOT_MET' });
    expect(pathway(G, marriage)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2026-11-24',
    });
    const pending = {
      ...marriage,
      partner: { ...marriage.partner, pendingApplication: '2026-05-18' },
    };
    expect(pathway(G, pending)).toMatchObject({
      status: 'NOT_MET',
      earliestDate: undefined,
    });
  });

  test('known Blue Card and international protection waiting dates use the applicable residence facts', () => {
    const blue = {
      residence,
      longTerm: {
        ...longTerm,
        basis: 'blue-card' as const,
        blueCard: {
          issuedByPortugal: true,
          staysVerified: true,
          continuousQualifyingEuFrom: '2021-11-24',
          continuousPortugueseBlueCardFrom: '2024-11-25',
          euAbsences: [],
        },
      },
    };
    statuses(C, blue, { C01: 'MET', C03: 'NOT_MET' });
    expect(pathway(C, blue)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2026-11-26',
    });
    const protection = {
      residence,
      // Held since the grant only: one from before the application could
      // complete five years sooner.
      permits: [{ kind: 'temporary' as const, from: '2022-06-01' }],
      longTerm: {
        ...longTerm,
        basis: 'international-protection' as const,
        protectionApplicationDate: '2021-11-23',
        qualifyingProtectionGranted: true,
        protectionContinuityVerified: true,
        protectionWithdrawal: 'clear' as const,
      },
    };
    statuses(C, protection, { C01: 'NOT_MET', C02: 'MET' });
    expect(pathway(C, protection)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2026-11-24',
    });
    const unknown = {
      ...protection,
      longTerm: { ...protection.longTerm, protectionWithdrawal: undefined },
    };
    expect(pathway(C, unknown)).toMatchObject({
      status: 'UNKNOWN',
      earliestDate: undefined,
    });
  });

  test('prospective adulthood and ARI conversion wait without overriding the substantive checks', () => {
    const minor = {
      simulationDate: '2026-04-15',
      birthDate: '2008-04-16',
      emancipation: 'none' as const,
      nationality,
    };
    statuses(A, minor, { A02: 'MET', A12: 'NOT_MET' });
    expect(pathway(A, minor)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2026-04-16',
    });

    const conversion = {
      investment: { operation: 'convert' as const },
      permits: [{ kind: 'golden-visa' as const, from: '2022-11-22' }],
      residence,
    };
    expect(pathway(B, conversion)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2027-11-23',
    });
    expect(pathway(D, conversion)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2027-11-23',
    });
  });

  describe('a minor’s years are those of the day of age', () => {
    type Permits = PtFullRequest['permits'];
    // Every condition but age and the years is met.
    const minor = (
      permits: Permits,
      birthDate: string,
      request: Partial<PtFullRequest> = {},
    ) => {
      const path = pathway(A, {
        simulationDate: '2027-02-01',
        permits,
        birthDate,
        nationality: {
          ...nationality,
          declarationReadAloud: true,
          meansSources: ['employment'],
          meansEvidenceAvailable: true,
          means: { incomeBeforeFilingEur: 40000, monthlyStandardEur: 1000 },
        },
        ...request,
      });
      const { status, earliestDate, timeEarliestDate } = path;
      const { id, ...years } = path.checks[0];
      expect(id).toBe('PT-A02');
      return { path: [status, earliestDate, timeEarliestDate], years };
    };
    const unbroken: Permits = [{ kind: 'temporary', from: '2015-10-01' }];
    const cards = (first: string, second: string): Permits => [
      { kind: 'temporary', from: '2015-10-01', to: first },
      { kind: 'temporary', from: second },
    ];

    test('with a permit held throughout, nothing changes', () => {
      const { path, years } = minor(unbroken, '2010-05-01');
      expect(path).toEqual(['FUTURE', '2028-05-01', undefined]);
      expect(years).toMatchObject({
        status: 'MET',
        explanation:
          'You have 10 years of legal residence (within 12 years) on the simulation date.',
      });
    });

    test('nor for those who do not wait for that day', () => {
      const gap = cards('2027-12-31', '2028-09-01');
      for (const request of [
        // Registered under free movement, which the years leave out.
        { route: 'eu' },
        { route: 'stateless' },
        { pendingApplication: '2027-01-15' },
        // Before the earlier law, the time is not judged at all.
        { simulationDate: '2024-03-01' },
      ] as Partial<PtFullRequest>[])
        expect(
          minor(gap, '2010-08-01', request).years.explanation,
          JSON.stringify(request),
        ).not.toContain('2028-0');
      // An application filed by a minor fails, whatever comes later.
      expect(
        minor(gap, '2010-08-01', { pendingApplication: '2027-01-15' }).path,
      ).toEqual(['NOT_MET', undefined, undefined]);
    });

    test('no permit on that day: from the next one', () => {
      const gap = cards('2027-12-31', '2028-09-01');
      const { path, years } = minor(gap, '2010-08-01');
      expect(path).toEqual(['FUTURE', '2028-09-01', undefined]);
      expect(years.status).toBe('NOT_MET');
      expect(years.explanation).toBe(
        'You are a minor and can apply from 2028-08-01 at the earliest, so your years of legal residence are counted as of that day: by then a permit may have ended, and the period counted holds other residence and trips. The earliest application date with 10 years of legal residence is 2028-09-01.',
      );
      expect(
        minor(gap, '2010-08-01', { locale: 'zh-CN' }).years.explanation,
      ).toBe(
        '你还没有成年，最早 2028-08-01 才能递交，所以合法居留的年限按那天算：到时许可可能已经到期，计算期间里的居留和出境也会不同。合法居留满 10 年的最早递交日是 2028-09-01。',
      );
      // Within six months of the card's end, that time may count (PD-145).
      const open = minor(gap, '2010-05-01');
      expect(open.path).toEqual(['UNKNOWN', undefined, '2028-09-01']);
      expect(open.years.pendingDetails).toContain('PD-145');
    });

    test('too few years left in the interval: once they are there again', () => {
      // On 2030-05-01, 9 years and 3 months of the 12 before.
      const { path } = minor(cards('2027-03-31', '2030-01-01'), '2012-05-01');
      expect(path).toEqual(['FUTURE', '2040-01-02', undefined]);
      // And no date where they never are.
      const never = minor(cards('2027-12-31', '2039-01-01'), '2010-08-01');
      expect(never.path).toEqual(['NOT_MET', undefined, undefined]);
      expect(never.years.explanation).toContain(
        'no valid residence permit on the day you come of age',
      );
    });

    test('a trip before that day leaves it open', () => {
      const { path, years } = minor(unbroken, '2010-05-01', {
        trips: [{ departed: '2027-03-01', returned: '2027-04-01' }],
      });
      expect(path).toEqual(['UNKNOWN', undefined, '2028-05-01']);
      expect(years.status).toBe('UNKNOWN');
      expect(years.explanation).toContain('1 trip abroad, 30 days in all');
      expect(years.pendingDetails).toContain('PD-144');
    });

    test('a trip out of the interval by that day does not', () => {
      const trips = [{ departed: '2017-02-01', returned: '2017-03-01' }];
      const { path, years } = minor(unbroken, '2010-05-01', { trips });
      expect(path).toEqual(['FUTURE', '2028-05-01', undefined]);
      expect(years).toMatchObject({ status: 'MET' });
      expect(years.explanation).toContain(
        'You have 10 years of legal residence (within 12 years) on the day you come of age.',
      );
      // For an adult it still counts on the simulation date.
      expect(minor(unbroken, '1990-05-01', { trips }).path[0]).toBe('UNKNOWN');
    });

    test('a question that matters only on that day is asked', () => {
      // The renewal between the first two cards: nine months, needed by 2030.
      const { path, years } = minor(
        [
          { kind: 'temporary', from: '2014-01-01', to: '2025-09-01' },
          { kind: 'temporary', from: '2026-12-01', to: '2028-03-31' },
          { kind: 'temporary', from: '2030-06-01' },
        ],
        '2012-07-01',
      );
      expect(path[0]).toBe('UNKNOWN');
      expect(years.explanation).toContain(
        'please answer this in the questionnaire',
      );
    });

    test('under the earlier law as well', () => {
      const early = { simulationDate: '2025-01-15', emancipation: 'none' };
      const old = (birthDate: string, request: Partial<PtFullRequest> = {}) =>
        minor(cards('2025-07-31', '2026-03-01'), birthDate, {
          ...early,
          ...request,
        } as Partial<PtFullRequest>).path;
      expect(old('2008-04-01')).toEqual(['FUTURE', '2026-04-01', undefined]);
      // In the gap between the two cards.
      expect(old('2008-02-10')).toEqual(['NOT_MET', undefined, undefined]);
      expect(
        old('2008-04-01', {
          trips: [{ departed: '2025-02-01', returned: '2025-03-01' }],
        }),
      ).toEqual(['UNKNOWN', undefined, undefined]);
      // Someone emancipated need not wait for that day.
      expect(
        old('2008-02-10', {
          emancipation: 'recognized',
          emancipationFrom: '2024-01-01',
        })[0],
      ).toBe('MET');
    });
  });
});

describe('review92-2', () => {
  test.each([
    ['pending', false, 'UNKNOWN', undefined],
    ['approved', true, 'MET', '2026-11-23'],
    ['refused', false, 'NOT_MET', undefined],
  ] as const)(
    'ARI family filed simultaneously with a %s sponsor case',
    (sponsorAriStatus, sponsorAriValid, status, earliestDate) => {
      const request = {
        residence: {
          ...residence,
          means: { officialAssessment: 'clear' as const },
        },
        investment: {
          ...investment,
          holder: 'family' as const,
          sponsorAriStatus,
          sponsorAriValid,
          familyEvidenceAccepted: true,
          firstEntry: undefined,
          regularizedOn: undefined,
          investment: undefined,
        },
      };
      statuses(D, request, { D01: status });
      expect(pathway(D, request)).toMatchObject({ status, earliestDate });
    },
  );

  test.each([
    [undefined, 'clear', 'MET', '2023-01-01'],
    [true, 'clear', 'MET', '2023-01-01'],
    [false, 'clear', 'NOT_MET', undefined],
    [undefined, 'pending', 'UNKNOWN', undefined],
  ] as const)(
    'a spouse at a different address with overlapping residence %s and review %s',
    (
      qualifyingResidenceWithSponsor,
      historicalBasisReview,
      status,
      earliestDate,
    ) => {
      const request = {
        freeMovement: {
          ...freeMovement,
          applicant: 'third-country-family' as const,
          relationship: 'spouse' as const,
          relationshipVerified: true,
          sponsorEligible: true,
          accompaniesOrJoins: true,
          continuousResidenceFrom: '2018-01-01',
          livedWithSponsor: false,
          qualifyingResidenceWithSponsor,
          historicalBasisReview,
        },
      };
      statuses(F, request, { F02: status });
      expect(pathway(F, request)).toMatchObject({ status, earliestDate });
    },
  );

  test.each([
    ['2018-01-01', 'MET', '2023-01-01'],
    ['2018-07-01', 'NOT_MET', undefined],
  ] as const)(
    'accumulates ordinary trips by the anniversary of %s',
    (continuousResidenceFrom, status, earliestDate) => {
      const request = {
        freeMovement: {
          ...freeMovement,
          continuousResidenceFrom,
          absences: [
            {
              departed: '2021-08-01',
              returned: '2021-12-01',
              reason: 'ordinary' as const,
            },
            {
              departed: '2022-02-01',
              returned: '2022-06-01',
              reason: 'ordinary' as const,
            },
          ],
        },
      };
      statuses(F, request, { F02: status });
      expect(pathway(F, request)).toMatchObject({ status, earliestDate });
    },
  );

  test('allocates a single trip crossing a residence anniversary to both years', () => {
    const request = {
      freeMovement: {
        ...freeMovement,
        continuousResidenceFrom: '2018-10-01',
        absences: [
          {
            departed: '2021-06-01',
            returned: '2022-02-01',
            reason: 'ordinary' as const,
          },
        ],
      },
    };
    statuses(F, request, { F02: 'MET' });
    expect(pathway(F, request)).toMatchObject({
      status: 'MET',
      earliestDate: '2023-10-01',
    });
  });

  test.each(['2026-05-19', '2026-06-01'])(
    'rechecks an unfiled naturalisation application under the law in force on %s',
    (adulthood) => {
      const request = {
        simulationDate: '2026-05-01',
        birthDate: adulthood.replace('2026', '2008'),
        emancipation: 'none' as const,
        route: 'cplp' as const,
        permits: [{ kind: 'temporary' as const, from: '2020-01-01' }],
        nationality,
      };
      const onAdulthood = { ...request, simulationDate: adulthood };
      statuses(A, request, { A01: 'MET', A02: 'NOT_MET', A10: 'UNKNOWN' });
      const projected = pathway(A, request);
      expect(projected).toMatchObject({
        status: 'UNKNOWN',
        earliestDate: undefined,
      });
      expect(projected.checks).toEqual(pathway(A, onAdulthood).checks);
      expect(projected.summary).toContain(adulthood);
    },
  );
});

describe('review92-3', () => {
  test.each([
    ['abroad', 'MET', '2026-11-23'],
    [undefined, 'UNKNOWN', undefined],
    ['in-portugal', 'NOT_MET', undefined],
  ] as const)(
    'ARI family reunification without Portuguese entry uses the %s filing channel',
    (familyApplicationChannel, status, earliestDate) => {
      const request: Partial<PtFullRequest> = {
        residence: {
          ...residence,
          means: { officialAssessment: 'clear' },
        },
        investment: {
          ...investment,
          holder: 'family',
          sponsorAriValid: true,
          familyEvidenceAccepted: true,
          familyApplicationChannel,
          lawfullyInPortugal: false,
          entry: undefined,
          firstEntry: undefined,
          regularizedOn: undefined,
          investment: undefined,
        },
      };
      statuses(D, request, { D01: status });
      expect(pathway(D, request)).toMatchObject({ status, earliestDate });
      if (status === 'UNKNOWN') {
        expect(condition(D, 'D01', request).pendingDetails).toContain('PD-392');
      }
    },
  );

  test('a cancelled sponsor ARI takes precedence over the initial approval', () => {
    const request: Partial<PtFullRequest> = {
      residence: {
        ...residence,
        means: { officialAssessment: 'clear' },
      },
      investment: {
        ...investment,
        holder: 'family',
        sponsorAriStatus: 'approved',
        sponsorAriValid: false,
        familyEvidenceAccepted: true,
      },
    };
    statuses(D, request, { D01: 'NOT_MET' });
    expect(pathway(D, request)).toMatchObject({
      status: 'NOT_MET',
      earliestDate: undefined,
    });
  });

  test.each([
    [true, 'MET', '2026-11-23'],
    [false, 'NOT_MET', undefined],
    [undefined, 'UNKNOWN', undefined],
  ] as const)(
    'a five-month study absence with acceptance %s and two ordinary months',
    (accepted, status, earliestDate) => {
      const request: Partial<PtFullRequest> = {
        freeMovement: {
          ...freeMovement,
          absences: [
            {
              departed: '2023-01-01',
              returned: '2023-06-01',
              reason: 'justified',
              accepted,
            },
            {
              departed: '2023-07-01',
              returned: '2023-09-01',
              reason: 'ordinary',
            },
          ],
        },
      };
      statuses(F, request, { F02: status });
      expect(pathway(F, request)).toMatchObject({ status, earliestDate });
    },
  );

  test('retirement does not extend the period credited to early permanent residence', () => {
    const movement: NonNullable<PtFullRequest['freeMovement']> = {
      ...freeMovement,
      continuousResidenceFrom: '2023-01-01',
      basis: 'early-worker',
      earlyWorker: {
        reason: 'retirement',
        retiredOn: '2024-07-01',
        retirementQualifies: true,
        continuousResidenceFrom: '2023-01-01',
        creditedWorkFrom: '2023-01-01',
        portuguesePartnerException: false,
      },
    };
    for (const simulationDate of ['2024-07-01', '2026-11-23', '2028-01-01']) {
      const request = { simulationDate, freeMovement: movement };
      statuses(F, request, { F05: 'NOT_MET' });
      expect(pathway(F, request)).toMatchObject({
        status: 'NOT_MET',
        earliestDate: undefined,
      });
    }

    const ordinary = {
      freeMovement: { ...movement, basis: 'ordinary' as const },
    };
    statuses(F, ordinary, { F02: 'NOT_MET' });
    expect(pathway(F, ordinary)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2028-01-01',
    });
    const atFiveYears = { ...ordinary, simulationDate: '2028-01-01' };
    statuses(F, atFiveYears, { F02: 'MET' });
    expect(pathway(F, atFiveYears)).toMatchObject({
      status: 'MET',
      earliestDate: '2028-01-01',
    });
  });
});

describe('review92-5', () => {
  const crossBorder: NonNullable<PtFullRequest['freeMovement']> = {
    ...freeMovement,
    basis: 'early-worker',
    earlyWorker: {
      reason: 'cross-border',
      continuousResidenceFrom: '2023-01-01',
      creditedWorkFrom: '2023-01-01',
      otherMemberStateWork: true,
      returnsWeekly: true,
    },
  };

  test.each([
    ['2026-01-01', '2026-01-01', 'MET', '2026-01-01'],
    ['2026-01-01', '2026-11-23', 'MET', '2026-01-01'],
    ['2025-01-01', '2026-11-23', 'NOT_MET', undefined],
    ['2026-01-01', '2025-12-31', 'NOT_MET', undefined],
    [undefined, '2026-11-23', 'UNKNOWN', undefined],
  ] as const)(
    'assesses work and residence before the cross-border start %s as of %s',
    (otherMemberStateWorkFrom, simulationDate, status, earliestDate) => {
      const request: Partial<PtFullRequest> = {
        simulationDate,
        freeMovement: {
          ...crossBorder,
          earlyWorker: {
            ...crossBorder.earlyWorker,
            otherMemberStateWorkFrom,
          },
        },
      };
      statuses(F, request, { F05: status });
      expect(pathway(F, request)).toMatchObject({ status, earliestDate });
    },
  );

  test('cross-border work requires continuous residence and its own qualifying work period', () => {
    const earlyWorker = {
      ...crossBorder.earlyWorker,
      otherMemberStateWorkFrom: '2026-01-01',
    };
    const shortWork = {
      freeMovement: {
        ...crossBorder,
        earlyWorker: { ...earlyWorker, creditedWorkFrom: '2023-01-02' },
      },
    };
    statuses(F, shortWork, { F05: 'NOT_MET' });
    expect(pathway(F, shortWork)).toMatchObject({
      status: 'NOT_MET',
      earliestDate: undefined,
    });

    const interruptedResidence: Partial<PtFullRequest> = {
      freeMovement: {
        ...crossBorder,
        earlyWorker: { ...earlyWorker, portuguesePartnerException: true },
        absences: [
          {
            departed: '2023-04-01',
            returned: '2023-12-01',
            reason: 'ordinary',
          },
        ],
      },
    };
    statuses(F, interruptedResidence, { 'F02-EARLY-CONTINUITY': 'NOT_MET' });
    expect(pathway(F, interruptedResidence)).toMatchObject({
      status: 'NOT_MET',
      earliestDate: undefined,
    });
  });

  test.each([
    ['2026-02-01', '2024-04-01', '2024-12-01', 'NOT_MET', 'MET', undefined],
    ['2026-02-01', '2025-11-01', '2026-08-01', 'MET', 'MET', '2026-02-01'],
    ['2026-01-01', '2025-11-01', '2026-08-01', 'MET', 'NOT_MET', undefined],
    [undefined, '2025-11-01', '2026-08-01', 'UNKNOWN', 'UNKNOWN', undefined],
  ] as const)(
    'assesses incapacity at cessation on %s with absence from %s to %s',
    (ceasedWorkOn, departed, returned, continuity, duration, earliestDate) => {
      const request: Partial<PtFullRequest> = {
        freeMovement: {
          ...freeMovement,
          basis: 'early-worker',
          absences: [{ departed, returned, reason: 'ordinary' }],
          earlyWorker: {
            reason: 'permanent-disability',
            ceasedWorkOn,
            continuousResidenceFrom: '2024-01-01',
            portuguesePartnerException: false,
            occupationalBenefit: false,
          },
        },
      };
      const status = continuity === 'MET' ? duration : continuity;
      statuses(F, request, {
        F05: duration,
        'F02-EARLY-CONTINUITY': continuity,
      });
      expect(pathway(F, request)).toMatchObject({ status, earliestDate });
    },
  );
});

describe('review92-4', () => {
  test('two short training trips fit within the ordinary annual allowance', () => {
    const request: Partial<PtFullRequest> = {
      freeMovement: {
        ...freeMovement,
        absences: [
          {
            departed: '2022-02-01',
            returned: '2022-03-01',
            reason: 'justified',
            accepted: true,
          },
          {
            departed: '2022-08-01',
            returned: '2022-09-01',
            reason: 'justified',
            accepted: true,
          },
        ],
      },
    };
    statuses(F, request, { F02: 'MET' });
    expect(pathway(F, request)).toMatchObject({
      status: 'MET',
      earliestDate: '2026-11-23',
    });
  });

  test.each([
    ['2023-03-01', 'MET', '2026-11-23'],
    ['2023-10-01', 'NOT_MET', undefined],
  ] as const)(
    'uses the single justified exception only where needed with a candidate trip ending %s',
    (returned, status, earliestDate) => {
      const request: Partial<PtFullRequest> = {
        freeMovement: {
          ...freeMovement,
          absences: [
            {
              departed: '2023-01-01',
              returned,
              reason: 'justified',
              accepted: true,
            },
            {
              departed: '2022-01-01',
              returned: '2022-10-01',
              reason: 'justified',
              accepted: true,
            },
          ],
        },
      };
      statuses(F, request, { F02: status });
      expect(pathway(F, request)).toMatchObject({ status, earliestDate });
    },
  );

  test.each([
    ['2022-02-01', '2022-10-01', 'ordinary', false, 'NOT_MET', undefined],
    ['2022-02-01', '2022-10-01', undefined, false, 'UNKNOWN', undefined],
    ['2024-03-01', '2024-11-01', 'ordinary', false, 'MET', '2024-07-01'],
    ['2022-02-01', '2022-10-01', 'ordinary', true, 'MET', '2024-07-01'],
  ] as const)(
    'checks retirement continuity for a trip from %s to %s (%s, partner waiver %s)',
    (
      departed,
      returned,
      reason,
      portuguesePartnerException,
      status,
      earliestDate,
    ) => {
      const request: Partial<PtFullRequest> = {
        freeMovement: {
          ...freeMovement,
          continuousResidenceFrom: undefined,
          basis: 'early-worker',
          absences: [{ departed, returned, reason }],
          earlyWorker: {
            reason: 'retirement',
            retiredOn: '2024-07-01',
            retirementQualifies: true,
            continuousResidenceFrom: '2021-01-01',
            creditedWorkFrom: '2021-01-01',
            portuguesePartnerException,
          },
        },
      };
      statuses(F, request, { F05: 'MET', 'F02-EARLY-CONTINUITY': status });
      expect(pathway(F, request)).toMatchObject({ status, earliestDate });
    },
  );

  test('historical sponsor ARI approval leaves current validity unknown', () => {
    const request: Partial<PtFullRequest> = {
      residence: {
        ...residence,
        means: { officialAssessment: 'clear' },
      },
      investment: {
        ...investment,
        holder: 'family',
        sponsorAriStatus: 'approved',
        familyEvidenceAccepted: true,
        familyApplicationChannel: 'abroad',
        lawfullyInPortugal: false,
        entry: undefined,
        firstEntry: undefined,
        regularizedOn: undefined,
        investment: undefined,
      },
    };
    statuses(D, request, { D01: 'UNKNOWN' });
    expect(pathway(D, request)).toMatchObject({
      status: 'UNKNOWN',
      earliestDate: undefined,
    });
    expect(condition(D, 'D01', request).pendingDetails).toContain('PD-392');
  });
});

describe('country result and existing time checks', () => {
  test('all pathways have unique scoped checks, sources and localized explanations', () => {
    const patch = {
      nationality,
      residence,
      renewal,
      longTerm,
      investment,
      freeMovement,
      partner,
    };
    const en = result(patch);
    const zh = result({ ...patch, locale: 'zh-CN' });
    expectSameFigures(zh, en);
    expect(en.policyAsOf).toBe(portugalFull2026_11.asOf);
    expect(en.columns[0].pathways.map((item) => item.id)).toEqual([
      A,
      B,
      C,
      D,
      E,
      F,
      G,
    ]);
    for (const [index, path] of en.columns[0].pathways.entries()) {
      const localized = zh.columns[0].pathways[index];
      const ids = path.checks.map((c) => c.id);
      expect(ids.length).toBe(new Set(ids).size);
      expect(localized.checks.map((c) => c.id)).toEqual(ids);
      path.checks.forEach((check, i) => {
        expect(check.sources.length).toBeGreaterThan(0);
        expect(
          check.sources.every(
            (source) => /^SRC-\d+$/.test(source.srcId) && source.locator,
          ),
        ).toBe(true);
        expect(localized.checks[i].title).not.toBe(check.title);
        expect(localized.checks[i].explanation).not.toBe(check.explanation);
      });
    }
  });

  test.each([
    {},
    { permits: [], trips: [] },
    { permits: [{ kind: 'temporary', from: '2024-05-21' }] },
    { trips: [{ departed: '2024-05-10', returned: '2024-06-01' }] },
    { route: 'eu' },
  ] satisfies Partial<PtFullRequest>[])(
    'maps pilot time results without changing the underlying boolean and sources',
    (patch) => {
      const request = { ...adult, ...patch };
      const output = evaluatePortugalFull(request).columns[0].pathways;
      const pilot = evaluatePortugal(request).pathways;
      const ids = [
        ['A02'],
        ['B01', 'B01-CANCELLATION-RISK'],
        ['C01', 'C01-SINGLE-ABSENCE', 'C01-TOTAL-ABSENCE'],
      ];
      for (const [index, names] of ids.entries()) {
        pilot[index].checks.forEach((check, i) => {
          const full = output[index].checks.find(
            (c) => c.id === `PT-${names[i]}`,
          )!;
          expect(full.status).toBe(
            check.met === undefined ? 'UNKNOWN' : check.met ? 'MET' : 'NOT_MET',
          );
          expect(full.sources).toEqual(check.sources);
        });
      }
    },
  );

  test('only time projects a date and an unknown or failed substantive check cannot claim it', () => {
    const partial = {
      permits: [{ kind: 'temporary' as const, from: '2022-11-22' }],
    };
    const projected = pathway(B, { ...partial, residence });
    expect(projected.status).toBe('FUTURE');
    expect(projected.earliestDate).toBe('2027-11-23');
    const unknown = pathway(B, {
      ...partial,
      residence: { ...residence, accommodation: undefined },
    });
    expect(unknown.status).toBe('UNKNOWN');
    expect(unknown.earliestDate).toBeUndefined();
    expect(
      pathway(B, {
        ...partial,
        residence: { ...residence, accommodation: 'none' },
      }).status,
    ).toBe('NOT_MET');
  });
});

describe('A · ordinary, stateless and pending naturalisation', () => {
  test('18th birthday, official proof, political declaration, security and sanctions', () => {
    const request = { nationality, birthDate: '2008-11-23' };
    statuses(A, request, {
      A01: 'MET',
      A02: 'MET',
      A03: 'MET',
      A04: 'MET',
      A05: 'MET',
      A06: 'MET',
      A07: 'MET',
      A08: 'MET',
      A09: 'MET',
      A10: 'UNKNOWN',
      A11: 'MET',
      'A11-FEE': 'MET',
      'A11-EXAM-FEE': 'UNKNOWN',
    });
    expect(pathway(A, request).status).toBe('UNKNOWN');
    expect(condition(A, 'A10', request).pendingDetails).toEqual(['PD-383']);
    expect(condition(A, 'A11-FEE', request).explanation).toContain('EUR 250');
    statuses(
      A,
      {
        birthDate: '2008-11-24',
        nationality: {
          language: { kind: 'ciple' },
          cultureAccepted: false,
          civicsAccepted: false,
          declaration: 'willing',
          security: 'barred',
          sanctions: 'barred',
          documentsReady: false,
        },
      },
      {
        A01: 'NOT_MET',
        A03: 'UNKNOWN',
        A04: 'NOT_MET',
        A05: 'NOT_MET',
        A06: 'UNKNOWN',
        A08: 'NOT_MET',
        A09: 'NOT_MET',
        A11: 'NOT_MET',
        'A11-FEE': 'UNKNOWN',
      },
    );
    statuses(
      A,
      { route: 'cplp', nationality: { declaration: 'refused' } },
      { A03: 'MET', A06: 'NOT_MET' },
    );
    statuses(
      A,
      { route: 'cplp', nationality: { languagePresumptionDisputed: true } },
      { A03: 'UNKNOWN' },
    );
  });

  test('the stateless branch requires recognition and omits adult and means requirements', () => {
    const request = {
      route: 'stateless' as const,
      birthDate: '2010-11-23',
      nationality,
    };
    const path = pathway(A, request);
    expect(path.status).toBe('MET');
    expect(path.checks.map((c) => c.id)).not.toContain('PT-A01');
    expect(path.checks.map((c) => c.id)).not.toContain('PT-A10');
    statuses(A, request, {
      'A-STATELESS': 'MET',
      A02: 'MET',
      A06: 'MET',
      'A11-FEE': 'MET',
    });
    expect(condition(A, 'A11-FEE', request).explanation).toContain('EUR 0');
    statuses(
      A,
      {
        ...request,
        nationality: { ...nationality, statelessRecognized: undefined },
      },
      { 'A-STATELESS': 'UNKNOWN', 'A11-FEE': 'UNKNOWN' },
    );
  });

  test('from 2026-09-01 the stateless branch needs recognition under the Lei 47/2026 procedure', () => {
    const request = {
      route: 'stateless' as const,
      birthDate: '2010-11-23',
      nationality,
    };
    const basis = (
      statelessRecognitionBasis: 'lei-47-2026' | 'other' | undefined,
      patch: Partial<PtFullRequest> = {},
    ) => ({
      ...request,
      ...patch,
      nationality: { ...nationality, statelessRecognitionBasis },
    });
    expect(condition(A, 'A-STATELESS', request).sources).toContainEqual(
      expect.objectContaining({ srcId: 'SRC-545' }),
    );
    // review141-1 #5: the decision under the procedure is the minister's,
    // possibly delegated to AIMA's board (art. 13(1)).
    expect(condition(A, 'A-STATELESS', basis('other')).explanation).toContain(
      'art. 13(1)',
    );
    statuses(A, basis('other'), {
      'A-STATELESS': 'UNKNOWN',
      'A11-FEE': 'UNKNOWN',
    });
    // A draft saved before the basis question keeps its recognition answer.
    statuses(A, basis(undefined), { 'A-STATELESS': 'UNKNOWN' });
    statuses(
      A,
      {
        ...request,
        nationality: { ...nationality, statelessRecognized: false },
      },
      { 'A-STATELESS': 'NOT_MET' },
    );
    // Filed before the procedure existed: the earlier reading applies.
    statuses(A, basis(undefined, { simulationDate: '2026-08-31' }), {
      'A-STATELESS': 'MET',
      'A11-FEE': 'MET',
    });
    statuses(A, basis('other', { pendingApplication: '2026-08-31' }), {
      'A-STATELESS': 'MET',
    });
    statuses(A, basis('other', { simulationDate: '2026-09-01' }), {
      'A-STATELESS': 'UNKNOWN',
    });
  });

  test('emancipation legally acquired before repeal can be valid at a later old-law filing', () => {
    const request = {
      pendingApplication: '2025-06-01',
      birthDate: '2008-09-01',
      emancipation: 'recognized' as const,
      emancipationFrom: '2025-04-01',
    };
    statuses(A, request, { A12: 'MET' });
    statuses(
      A,
      { ...request, emancipationFrom: '2025-04-02' },
      { A12: 'NOT_MET' },
    );
  });

  test('new serious effective imprisonment must exceed three years; old law includes exactly three', () => {
    const crime: PtNationalityCrime = {
      record: 'conviction',
      years: 3,
      final: true,
      imprisonment: true,
      effective: true,
      punishableInPortugal: true,
      category: 'specified-serious-offence',
    };
    statuses(A, { nationality: { crime } }, { A07: 'MET' });
    statuses(
      A,
      { nationality: { crime: { ...crime, years: 3.01 } } },
      { A07: 'UNKNOWN' },
    );
    statuses(
      A,
      { nationality: { crime: { ...crime, years: 4, effective: false } } },
      { A07: 'MET' },
    );
    statuses(
      A,
      { nationality: { crime: { ...crime, years: 4, category: 'other' } } },
      { A07: 'MET' },
    );
    statuses(
      A,
      { nationality: { crime: { ...crime, years: 4, review: 'barred' } } },
      { A07: 'NOT_MET' },
    );
    const pendingApplication = '2026-05-18';
    statuses(
      A,
      { pendingApplication, nationality: { crime } },
      { A14: 'NOT_MET' },
    );
    statuses(
      A,
      { pendingApplication, nationality: { crime: { ...crime, years: 1 } } },
      { A14: 'MET' },
    );
  });

  // SRC-121 art. 13(1), p12: five years from the final judgment, a date the
  // questionnaire does not ask for (PD-703).
  test('a sentence over a year short of the bar leaves an old application suspended (task 273)', () => {
    const pendingApplication = '2026-05-18';
    const crime: PtNationalityCrime = {
      record: 'conviction',
      final: true,
      imprisonment: true,
      punishableInPortugal: true,
    };
    const assessed = (
      id: 'naturalisation' | 'partner',
      years: number | undefined,
      totalYears?: number,
    ) => {
      const answers = {
        nationality: { crime: { ...crime, years, totalYears } },
      };
      return id === 'partner'
        ? condition(G, 'G03-CRIME', {
            ...answers,
            partner: { ...partner, pendingApplication },
          })
        : condition(A, 'A14', { ...answers, pendingApplication });
    };
    for (const id of ['naturalisation', 'partner'] as const) {
      for (const years of [1.01, 2.99]) {
        const check = assessed(id, years);
        expect(check).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-382', 'PD-703'],
        });
        expect(check.explanation).toMatch(
          /^With prison sentences [^.]* suspended until 5 years after the judgment became final/,
        );
        expect(check.sources).toContainEqual({
          srcId: 'SRC-121',
          locator: 'Lei 37/81 art. 13(1), p12',
        });
      }
      const short = assessed(id, 1);
      expect(short.status).toBe('MET');
      expect(short.explanation).not.toContain('suspended until');
      expect(assessed(id, 3).status).toBe('NOT_MET');
      for (const years of [0.8, undefined])
        expect(assessed(id, years, 3.2)).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-382', 'PD-703'],
          explanation: expect.stringContaining('suspended until 5 years'),
        });
      expect(assessed(id, 0.8, 1).status).toBe('MET');
      expect(assessed(id, 3, 3.2).status).toBe('NOT_MET');
    }
    const repeated = {
      nationality: { crime: { ...crime, years: 0.8, totalYears: 3.2 } },
    };
    statuses(A, repeated, { A07: 'MET' });
    statuses(G, { ...repeated, partner }, { 'G03-CRIME': 'MET' });
    // No longer all met.
    expect(
      pathway(A, {
        pendingApplication,
        nationality: { ...nationality, crime: { ...crime, years: 2 } },
      }).status,
    ).not.toBe('MET');
  });

  test('an old application cannot borrow the current-law time result', () => {
    const request = {
      pendingApplication: '2026-05-01',
      residenceApplied: '2021-05-01',
      permits: [{ kind: 'temporary' as const, from: '2021-07-01' }],
      nationality,
    };
    statuses(A, request, {
      A02: 'NOT_MET',
      'A02-CURRENT-ALTERNATIVE': 'NOT_MET',
    });
    const later = { ...request, simulationDate: '2031-07-02' };
    statuses(A, later, { A02: 'NOT_MET', 'A02-CURRENT-ALTERNATIVE': 'MET' });
    expect(pathway(A, later).status).toBe('NOT_MET');
  });

  test('old filing uses old language proof, emancipation, security and suspension', () => {
    const request = {
      pendingApplication: '2025-04-01',
      birthDate: '2008-11-23',
      emancipation: 'recognized' as const,
      nationality,
    };
    const path = pathway(A, request);
    expect(path.status).toBe('MET');
    expect(path.earliestDate).toBe(adult.simulationDate);
    statuses(A, request, {
      A12: 'MET',
      A13: 'MET',
      A14: 'MET',
      A15: 'MET',
      'A15-SUSPENSION': 'MET',
    });
    expect(condition(A, 'A11-FEE', request).explanation).toContain('EUR 100');
    statuses(
      A,
      {
        ...request,
        emancipation: 'none',
        nationality: {
          language: {
            kind: 'dual-certificate',
            recognized: true,
            courseHours: 99,
          },
          security: 'barred',
          sanctions: 'barred',
        },
      },
      {
        A12: 'NOT_MET',
        A13: 'NOT_MET',
        A15: 'NOT_MET',
        'A15-SUSPENSION': 'UNKNOWN',
      },
    );
    statuses(
      A,
      {
        ...request,
        nationality: {
          language: {
            kind: 'dual-certificate',
            recognized: true,
            courseHours: 100,
          },
        },
      },
      { A13: 'MET' },
    );
    const school = (schoolYears: number) => ({
      ...request,
      nationality: {
        language: {
          kind: 'portuguese-school' as const,
          recognized: true,
          schoolYears,
        },
      },
    });
    statuses(A, school(2), { A13: 'MET' });
    statuses(A, school(1), { A13: 'NOT_MET' });
    statuses(
      A,
      { pendingApplication: '2026-05-19' },
      { 'A-VERSION': 'UNKNOWN' },
    );
  });
});

describe('B · Portuguese permanent residence', () => {
  test('12 months, accepted net figure, language and permit evidence', () => {
    const request = { residence };
    statuses(B, request, {
      B01: 'MET',
      'B01-CANCELLATION-RISK': 'MET',
      'B01-TITLE': 'MET',
      B02: 'MET',
      'B02-GENERAL': 'MET',
      B03: 'MET',
      B04: 'MET',
      B05: 'MET',
      B06: 'MET',
      'B07-FEE': 'MET',
    });
    expect(pathway(B, request).status).toBe('MET');
    expect(condition(B, 'B03', request).explanation).toContain('EUR 1656.00');
    expect(condition(B, 'B03', request).explanation).toContain('EUR 1473.84');
    const means = residence.means;
    statuses(
      B,
      {
        residence: {
          ...residence,
          means: { ...means, supportedMonths: 11 },
          accommodation: 'none',
          language: { kind: 'pla', level: 'A1', recognized: true },
          statusCancellation: 'barred',
          travelDocumentValid: false,
          fees: { paid: true },
        },
      },
      {
        'B01-TITLE': 'NOT_MET',
        B03: 'NOT_MET',
        B04: 'NOT_MET',
        B05: 'NOT_MET',
        B06: 'NOT_MET',
        'B07-FEE': 'UNKNOWN',
      },
    );
    statuses(
      B,
      {
        residence: {
          ...residence,
          means: { ...means, monthlyEligibleEur: 1473.83 },
        },
      },
      { B03: 'NOT_MET' },
    );
    statuses(
      B,
      {
        residence: {
          ...residence,
          means: { ...means, confirmedMonthlyMinimumEur: undefined },
          accommodation: 'alternative-proof',
        },
      },
      { B03: 'UNKNOWN', B04: 'UNKNOWN' },
    );
  });

  test('aggregate qualifying prison within the last five years and keep general refusal separate', () => {
    const recorded = (date: string, years: number) => ({
      date,
      years,
      fallsUnderPortugueseRule: true,
      suspended: false,
    });
    const convictions = [
      recorded('2021-11-22', 3),
      recorded('2021-11-23', 0.5),
      recorded('2026-11-22', 0.5),
    ];
    const request = (extra: typeof convictions = []) => ({
      residence: {
        ...residence,
        criminalSentence: {
          scope: 'complete' as const,
          permanentWindowVerified: true,
          convictions: [...convictions, ...extra],
        },
      },
    });
    statuses(B, request(), { B02: 'MET' });
    statuses(B, request([recorded('2026-11-23', 0.01)]), { B02: 'NOT_MET' });
    statuses(
      B,
      { residence: { ...residence, generalRefusal: { sisAlert: true } } },
      { 'B02-GENERAL': 'UNKNOWN' },
    );
    statuses(
      B,
      { residence: { ...residence, generalRefusal: { review: 'barred' } } },
      { 'B02-GENERAL': 'NOT_MET' },
    );
  });

  test('investment permanent status uses its own absence rule and replacement fee', () => {
    const request = {
      permits: [
        {
          kind: 'ari-permanent' as const,
          from: '2020-11-23',
          to: '2025-11-23',
        },
      ],
      trips: [{ departed: '2020-11-24', returned: '2026-10-31' }],
      permanentOperation: 'replace' as const,
      residence,
      investment: {
        operation: 'replace-permanent' as const,
        permanentTerms: 'clear' as const,
      },
    };
    statuses(B, request, {
      B07: 'MET',
      'B07-ABSENCE': 'MET',
      'B07-REPLACE-DOCUMENTS': 'MET',
      'B07-FEE': 'MET',
    });
    expect(condition(B, 'B07-FEE', request).explanation).toContain(
      'EUR 4420.70',
    );
    statuses(D, request, { D10: 'MET', 'D10-TERMS': 'MET', 'D-FEE': 'MET' });
    statuses(
      B,
      {
        ...request,
        residence: {
          ...residence,
          statusCancellation: 'pending',
          criminalRecordAvailable: false,
        },
      },
      { B07: 'UNKNOWN', 'B07-REPLACE-DOCUMENTS': 'NOT_MET' },
    );
    statuses(
      D,
      { ...request, investment: { operation: 'replace-permanent' } },
      { 'D10-TERMS': 'UNKNOWN' },
    );
  });
});

describe('C · EU long-term residence', () => {
  test('SNS evidence, basic Portuguese, ordinary category and solidarity exclusion', () => {
    const request = { residence, longTerm };
    expect(pathway(C, request).status).toBe('MET');
    statuses(C, request, {
      C01: 'MET',
      'C01-SINGLE-ABSENCE': 'MET',
      'C01-TOTAL-ABSENCE': 'MET',
      'C01-CATEGORY': 'MET',
      C04: 'MET',
      C05: 'MET',
      C06: 'MET',
      C07: 'MET',
      C08: 'MET',
      C09: 'MET',
      'C09-FEE': 'MET',
    });
    statuses(
      C,
      {
        residence: {
          ...residence,
          means: { ...residence.means, solidarityReliance: true },
          healthCoverage: 'number-only',
          accommodation: 'none',
          language: { kind: 'foreign-portuguese-school', recognized: true },
          tax: 'arrears',
        },
        longTerm: {
          ...longTerm,
          currentCategory: 'temporary-protection',
          publicOrder: 'barred',
        },
      },
      {
        'C01-CATEGORY': 'NOT_MET',
        C04: 'NOT_MET',
        C05: 'UNKNOWN',
        C06: 'NOT_MET',
        C07: 'UNKNOWN',
        C08: 'NOT_MET',
        C09: 'NOT_MET',
      },
    );
    expect(
      pathway(C, {
        ...request,
        residence: { ...residence, healthCoverage: 'none' },
      }).status,
    ).toBe('NOT_MET');
  });

  test('successful protection application start, continuity and international-protection fee exemption', () => {
    const evidence = {
      ...longTerm,
      basis: 'international-protection' as const,
      qualifyingProtectionGranted: true,
      protectionApplicationDate: '2021-11-22',
      protectionContinuityVerified: true,
      protectionWithdrawal: 'clear' as const,
    };
    const permits = [{ kind: 'temporary' as const, from: '2022-06-01' }];
    const request = { residence, permits, longTerm: evidence };
    statuses(C, request, { C01: 'MET', C02: 'MET', 'C09-FEE': 'MET' });
    expect(condition(C, 'C09-FEE', request).explanation).toContain('exempt');
    statuses(
      C,
      {
        ...request,
        longTerm: {
          ...evidence,
          protectionApplicationDate: '2021-11-23',
          protectionWithdrawal: 'barred',
        },
      },
      { C01: 'NOT_MET', C02: 'NOT_MET' },
    );
    statuses(
      C,
      {
        ...request,
        longTerm: { ...evidence, protectionContinuityVerified: undefined },
      },
      { C01: 'UNKNOWN' },
    );
  });

  test('Blue Card five EU years, two Portuguese years, mixed-verification and absence limits', () => {
    const blueCard = {
      issuedByPortugal: true,
      staysVerified: true,
      continuousQualifyingEuFrom: '2021-11-22',
      continuousPortugueseBlueCardFrom: '2024-11-22',
      euAbsences: [],
    };
    const request = {
      residence,
      longTerm: { ...longTerm, basis: 'blue-card' as const, blueCard },
    };
    statuses(C, request, { C01: 'MET', C03: 'MET' });
    // The start day is not counted (Código Civil art. 279, PD-142).
    for (const late of [
      { continuousPortugueseBlueCardFrom: '2024-11-23' },
      { continuousQualifyingEuFrom: '2021-11-23' },
    ])
      statuses(
        C,
        {
          ...request,
          longTerm: {
            ...request.longTerm,
            blueCard: { ...blueCard, ...late },
          },
        },
        { C03: 'NOT_MET' },
      );
    statuses(
      C,
      {
        ...request,
        longTerm: {
          ...request.longTerm,
          blueCard: { ...blueCard, staysVerified: false },
        },
      },
      { C03: 'UNKNOWN' },
    );
    const trips = (euAbsences: { departed: string; returned: string }[]) => ({
      ...request,
      longTerm: { ...request.longTerm, blueCard: { ...blueCard, euAbsences } },
    });
    // The days you leave and return are days in the EU (PD-147).
    statuses(C, trips([{ departed: '2022-01-01', returned: '2023-01-02' }]), {
      C03: 'NOT_MET',
    });
    statuses(C, trips([{ departed: '2022-01-01', returned: '2023-01-01' }]), {
      C03: 'MET',
    });
    statuses(
      C,
      trips([
        { departed: '2022-01-01', returned: '2022-11-01' },
        { departed: '2023-01-01', returned: '2023-11-01' },
      ]),
      { C03: 'NOT_MET' },
    );
  });

  test('recognized work postings are exempt from the ordinary absence budget', () => {
    const trip = { departed: '2022-01-01', returned: '2023-01-01' };
    statuses(
      C,
      { residence, longTerm, trips: [trip] },
      { 'C01-SINGLE-ABSENCE': 'NOT_MET' },
    );
    statuses(
      C,
      {
        residence,
        longTerm: { ...longTerm, acceptedWorkPostings: [trip] },
        trips: [trip],
      },
      { 'C01-SINGLE-ABSENCE': 'MET', 'C01-TOTAL-ABSENCE': 'MET' },
    );
  });

  test('former Blue Card holder and absence-based recovery have separate conditions', () => {
    const date = '2026-11-23';
    const retain = {
      permits: [
        { kind: 'eu-long-term' as const, from: '2021-11-23', to: '2026-01-01' },
      ],
      longTerm: {
        ...longTerm,
        lossReason: 'none' as const,
        formerBlueCard: true,
        euAbsences: [{ departed: '2024-11-23', returned: '2026-11-24' }],
      },
    };
    statuses(C, retain, { C10: 'UNKNOWN', 'C10-PILOT-ABSENCE': 'MET' });
    statuses(
      C,
      {
        ...retain,
        trips: [{ departed: '2024-11-23', returned: '2026-11-24' }],
      },
      { 'C10-PILOT-ABSENCE': 'UNKNOWN' },
    );
    statuses(
      C,
      { ...retain, longTerm: { ...retain.longTerm, lossException: 'barred' } },
      { C10: 'NOT_MET' },
    );
    statuses(
      C,
      { ...retain, longTerm: { ...retain.longTerm, lossException: 'clear' } },
      { C10: 'MET' },
    );
    expect(
      pathway(C, {
        residence,
        longTerm: { ...longTerm, operation: 'recover', lossReason: 'absence' },
      }).status,
    ).toBe('MET');
    expect(
      pathway(C, {
        residence,
        longTerm: { ...longTerm, operation: 'recover', lossReason: 'fraud' },
      }).status,
    ).toBe('NOT_MET');
    expect(
      pathway(C, { ...retain, simulationDate: date }).earliestDate,
    ).toBeUndefined();
  });
});

describe('D · investment residence', () => {
  const resources = {
    ...residence,
    means: { officialAssessment: 'clear' as const },
  };
  test('initial 90-day and criminal statutory exposure bounds, documents and legal entry', () => {
    const request = { residence: resources, investment };
    expect(pathway(D, request).status).toBe('MET');
    statuses(D, request, {
      D01: 'MET',
      D02: 'MET',
      'D02-HOUSING': 'MET',
      'D02-SOCIAL': 'MET',
      D03: 'MET',
      'D03-GENERAL': 'MET',
      D04: 'MET',
      'D04-HEALTH': 'MET',
      D05: 'MET',
      D06A: 'MET',
      'D-FEE': 'MET',
    });
    expect(condition(D, 'D-FEE', request).explanation).toContain('EUR 6314.20');
    const failed = {
      residence: {
        ...resources,
        accommodation: 'none' as const,
        healthCoverage: 'none' as const,
        means: { officialAssessment: 'barred' as const },
        generalRefusal: { comparablePortugueseConvictions: 2 },
        fees: { column: 'left' as const, paid: false },
      },
      investment: {
        ...investment,
        firstEntry: '2026-08-24',
        convictionMaximumYears: 1.01,
        foreignRecordDate: '2026-08-22',
        accompanyingTaxEvidenceDate: '2026-10-08',
        socialRegistration: 'missing' as const,
        investedOn: '2026-11-24',
      },
    };
    statuses(D, failed, {
      D01: 'NOT_MET',
      D02: 'NOT_MET',
      'D02-HOUSING': 'NOT_MET',
      'D02-SOCIAL': 'NOT_MET',
      D03: 'NOT_MET',
      'D03-GENERAL': 'NOT_MET',
      D04: 'NOT_MET',
      'D04-HEALTH': 'NOT_MET',
      D05: 'NOT_MET',
      'D-FEE': 'NOT_MET',
    });
    statuses(
      D,
      { ...request, investment: { ...investment, entry: 'visa-free' } },
      { D01: 'UNKNOWN' },
    );
  });

  test.each<[string, PtInvestment, PtInvestment]>([
    [
      'D06A',
      { kind: 'jobs', jobs: 8, lowDensity: true },
      { kind: 'jobs', jobs: 7, lowDensity: true },
    ],
    [
      'D06B',
      {
        kind: 'research',
        eur: 400000,
        lowDensity: true,
        recipientQualified: true,
      },
      {
        kind: 'research',
        eur: 399999,
        lowDensity: true,
        recipientQualified: true,
      },
    ],
    [
      'D06C',
      {
        kind: 'culture',
        eur: 200000,
        lowDensity: true,
        recipientQualified: true,
      },
      {
        kind: 'culture',
        eur: 199999,
        lowDensity: true,
        recipientQualified: true,
      },
    ],
    [
      'D06D',
      {
        kind: 'fund',
        eur: 500000,
        maturityYears: 5,
        portugalShare: 0.6,
        portugueseLaw: true,
      },
      {
        kind: 'fund',
        eur: 500000,
        maturityYears: 5,
        portugalShare: 0.5999,
        portugueseLaw: true,
      },
    ],
    [
      'D06E',
      {
        kind: 'company',
        eur: 500000,
        transaction: 'capital-increase',
        permanentJobsCreated: 4,
        jobsMaintained: 10,
        permanentJobsMaintained: 5,
        jobPeriodConfirmed: true,
        portugueseCompany: true,
      },
      {
        kind: 'company',
        eur: 500000,
        transaction: 'incorporation',
        permanentJobsCreated: 4,
        jobPeriodConfirmed: true,
        portugueseCompany: true,
      },
    ],
  ])('%s compares the exact investment threshold', (id, pass, fail) => {
    statuses(
      D,
      { residence: resources, investment: { ...investment, investment: pass } },
      { [id]: 'MET' },
    );
    statuses(
      D,
      { residence: resources, investment: { ...investment, investment: fail } },
      { [id]: 'NOT_MET' },
    );
  });

  test('possible low-density relief, unverified holdings and new real estate', () => {
    statuses(
      D,
      { investment: { ...investment, investment: { kind: 'jobs', jobs: 8 } } },
      { D06A: 'UNKNOWN' },
    );
    statuses(
      D,
      {
        investment: {
          ...investment,
          investment: { kind: 'research', eur: 500000 },
        },
      },
      { D06B: 'UNKNOWN' },
    );
    statuses(
      D,
      {
        investment: {
          ...investment,
          investment: {
            kind: 'culture',
            eur: 250000,
            recipientQualified: true,
          },
        },
      },
      { D06C: 'MET' },
    );
    statuses(
      D,
      {
        investment: {
          ...investment,
          investment: {
            kind: 'fund',
            eur: 500000,
            maturityYears: 4.99,
            portugalShare: 0.6,
            portugueseLaw: true,
          },
        },
      },
      { D06D: 'NOT_MET' },
    );
    statuses(
      D,
      {
        investment: {
          ...investment,
          realEstateExposure: true,
          investment: {
            kind: 'fund',
            eur: 500000,
            maturityYears: 5,
            portugalShare: 0.6,
            portugueseLaw: true,
          },
        },
      },
      { D05: 'NOT_MET', D06D: 'NOT_MET' },
    );
    statuses(
      D,
      {
        investment: {
          ...investment,
          investment: {
            kind: 'company',
            eur: 500000,
            transaction: 'incorporation',
            permanentJobsCreated: 5,
            portugueseCompany: true,
          },
        },
      },
      { D06E: 'UNKNOWN' },
    );
  });

  // Task 261: the 2027 budget (SRC-844) is passed but not published, so it is
  // not law. It covers applications filed after 1 May 2027 (art. 383).
  const fund = {
    kind: 'fund',
    eur: 500000,
    maturityYears: 5,
    portugueseLaw: true,
  } as const;
  test.each([
    ['jobs', { kind: 'jobs', jobs: 10 }, 'D06A', 'MET', 'MET'],
    [
      'research at the present minimum',
      { kind: 'research', eur: 500000, recipientQualified: true },
      'D06B',
      'MET',
      'MET',
    ],
    [
      'research at the approved minimum',
      { kind: 'research', eur: 250000, recipientQualified: true },
      'D06B',
      'NOT_MET',
      'UNKNOWN',
    ],
    [
      'research at the approved low-density minimum',
      {
        kind: 'research',
        eur: 200000,
        lowDensity: true,
        recipientQualified: true,
      },
      'D06B',
      'NOT_MET',
      'UNKNOWN',
    ],
    [
      'research below both minimums',
      {
        kind: 'research',
        eur: 199999,
        lowDensity: true,
        recipientQualified: true,
      },
      'D06B',
      'NOT_MET',
      'NOT_MET',
    ],
    [
      'research with an unqualified recipient',
      { kind: 'research', eur: 500000, recipientQualified: false },
      'D06B',
      'NOT_MET',
      'NOT_MET',
    ],
    [
      'culture with a recipient on the present list',
      { kind: 'culture', eur: 250000, recipientQualified: true },
      'D06C',
      'MET',
      'MET',
    ],
    [
      'culture with a recipient that may join the list',
      { kind: 'culture', eur: 250000, recipientQualified: false },
      'D06C',
      'NOT_MET',
      'UNKNOWN',
    ],
    [
      'culture below the minimum',
      { kind: 'culture', eur: 199999, recipientQualified: false },
      'D06C',
      'NOT_MET',
      'NOT_MET',
    ],
    [
      'a fund with 60% in Portugal',
      { ...fund, portugalShare: 0.6 },
      'D06D',
      'MET',
      'UNKNOWN',
    ],
    [
      'a fund with 70% in Portugal, whose form is not asked',
      { ...fund, portugalShare: 0.7 },
      'D06D',
      'MET',
      'UNKNOWN',
    ],
    [
      'a fund under the present share',
      { ...fund, portugalShare: 0.59 },
      'D06D',
      'NOT_MET',
      'NOT_MET',
    ],
    [
      'company capital',
      {
        kind: 'company',
        eur: 500000,
        transaction: 'incorporation',
        permanentJobsCreated: 5,
        portugueseCompany: true,
        jobPeriodConfirmed: true,
      },
      'D06E',
      'MET',
      'MET',
    ],
  ] as const satisfies readonly (readonly [
    string,
    PtInvestment,
    string,
    string,
    string,
  ])[])(
    'an answer the approved 2027 budget would change is open from 2027-05-02: %s',
    (_name, option, rule, onTheDate, dayAfter) => {
      const on = (simulationDate: string) =>
        condition(D, rule, {
          simulationDate,
          investment: { ...investment, investment: option },
        });
      expect(on('2027-05-01').status).toBe(onTheDate);
      const after = on('2027-05-02');
      expect(after.status).toBe(dayAfter);
      expect(after.pendingDetails).toEqual(
        dayAfter === 'UNKNOWN' ? ['PD-584'] : undefined,
      );
      if (dayAfter === 'UNKNOWN')
        expect(after.explanation).toMatch(/^The rule in force and the change/);
    },
  );

  test('the approved ARI changes are told from the day parliament passed them, as not in force', () => {
    const request = (simulationDate: string, option?: PtInvestment) => ({
      simulationDate,
      investment: { ...investment, investment: option },
    });
    const research = { kind: 'research', eur: 250000 } as const;
    const before = condition(D, 'D06B', request('2026-11-23', research));
    expect(before.explanation).not.toContain('2027');
    expect(before.sources.map(({ srcId }) => srcId)).not.toContain('SRC-844');
    const told = condition(D, 'D06B', request('2026-11-24', research));
    expect(told.status).toBe('NOT_MET');
    expect(told.explanation).toContain('not in force');
    // Signed, and not published by the day the gazette was last read.
    expect(told.explanation).toContain(
      'the President announced on 2026-12-23 the decision to sign it, but it had not been published in the official gazette by 2026-12-26',
    );
    expect(
      condition(
        D,
        'D06D',
        request('2026-12-22', { ...fund, portugalShare: 0.6 }),
      ).explanation,
    ).toContain('set up to capitalise companies');
    expect(told.explanation).toContain('filed after 2027-05-01');
    expect(told.explanation).toContain('EUR 250000');
    expect(told.explanation).toContain('EUR 200000');
    expect(told.sources.map(({ srcId }) => srcId)).toEqual(
      expect.arrayContaining(['SRC-844', 'SRC-857']),
    );
    // The new option for social facilities is not on the questionnaire yet.
    const none = condition(D, 'D06', request('2026-12-22'));
    expect(none.status).toBe('UNKNOWN');
    expect(none.explanation).toContain('social facilities');
    expect(none.pendingDetails).toContain('PD-584');
    for (const option of [
      research,
      { kind: 'culture', eur: 250000 } as const,
      { ...fund, portugalShare: 0.6 },
      undefined,
    ])
      for (const date of ['2026-12-22', '2027-05-02'])
        expectSameFigures(
          result({ ...request(date, option), locale: 'zh-CN' }),
          result(request(date, option)),
        );
  });

  test('converting gives the reasons of the permanent-residence conditions (task 273)', () => {
    const convert = (patch: Partial<PtFullRequest>) =>
      condition(D, 'D10', {
        simulationDate: '2026-12-24',
        permits: [
          { kind: 'golden-visa', from: '2019-01-10', to: '2025-06-30' },
          { kind: 'golden-visa', from: '2026-08-01' },
        ],
        residence,
        investment: { operation: 'convert' },
        ...patch,
      });
    // The renewal between the cards: unanswered, answered no.
    const answers = [undefined, false].map((processedBetweenCards) => {
      const check = convert({ renewal: { processedBetweenCards } });
      expect(check.status).not.toBe('MET');
      expect(check.explanation).not.toContain('pathway');
      return check;
    });
    expect(answers[0].explanation).toContain(
      'whether the renewal was being processed the whole time between your cards',
    );
    // The result page quotes only the first sentence under what is missing.
    expect(answers[1].explanation).toMatch(
      /^After your card ended on 2025-06-30 [^.]* the years start again on 2026-08-01\./,
    );
    expect(answers[1].explanation).toContain('2031-08-02');
    const missing = convert({
      permits: [{ kind: 'golden-visa', from: '2019-01-10' }],
      residence: { ...residence, language: { kind: 'none' } },
    });
    expect(missing.status).toBe('NOT_MET');
    expect(missing.explanation).toMatch(
      /^Conditions for permanent residence not met: Evidence of basic Portuguese\./,
    );
    // A title with a list of its own stays apart from the next.
    expect(
      convert({
        locale: 'zh-CN',
        permits: [{ kind: 'golden-visa', from: '2019-01-10' }],
        residence: {
          ...residence,
          statusCancellation: 'barred',
          language: { kind: 'none' },
        },
      }).explanation,
    ).toContain('永久居留的条件未满足：居留许可没有被注销；基础葡语证明。');
    expect(
      convert({ permits: [{ kind: 'golden-visa', from: '2019-01-10' }] }),
    ).toMatchObject({
      status: 'MET',
      explanation: expect.stringContaining('are met'),
    });
    expect(
      convert({ permits: [{ kind: 'temporary', from: '2019-01-10' }] })
        .explanation,
    ).toContain('no golden visa card');
  });

  test('the years go past the date on the card unless the investment is given up (task 273)', () => {
    const run = (patch: Partial<PtFullRequest> = {}) => {
      const request = {
        simulationDate: '2026-11-01',
        permits: [
          { kind: 'golden-visa', from: '2023-01-10', to: '2025-01-09' },
          { kind: 'golden-visa', from: '2025-01-10', to: '2027-01-09' },
        ],
        ...patch,
      } satisfies Partial<PtFullRequest>;
      return {
        renewal: pathway(D, request).status,
        years: condition(B, 'B01', request).explanation,
        assumed: [A, B, C].map((id) => pathway(id, request).assumptions.at(-1)),
      };
    };
    const renewed = 'it is taken as renewed on time. ';
    // Still to be confirmed; or conditions that can still be put right.
    for (const [open, note] of [
      [run(), 'This depends on the renewal of the golden visa being granted.'],
      ...[
        { residence: { ...residence, accommodation: 'none' as const } },
        { residence: { ...residence, healthCoverage: 'none' as const } },
      ].map(
        (patch) =>
          [
            run(patch),
            'Some conditions for renewing the golden visa are not met yet, so this date depends on the renewal being granted.',
          ] as const,
      ),
      // Late, which is no bar (task 293).
      [
        run({ simulationDate: '2026-12-24' }),
        'The golden visa’s renewal was not applied for in time, so this date depends on AIMA still renewing it.',
      ],
    ] as const) {
      expect(open.renewal).toBe(
        note.startsWith('Some') ? 'NOT_MET' : 'UNKNOWN',
      );
      expect(open.years).toContain('2028-01-11');
      for (const text of open.assumed) expect(text).toContain(renewed + note);
    }
    // Given up, as answered or as found on review, even next to those.
    for (const patch of [
      { investment: { maintenance: 'ended' as const } },
      { investment: { investmentReview: 'barred' as const } },
      {
        simulationDate: '2026-12-24',
        investment: { maintenance: 'ended' as const },
      },
    ]) {
      const ended = run(patch);
      expect(ended.renewal).toBe('NOT_MET');
      expect(ended.years).not.toMatch(/2028-01-11|It could be as early/);
      for (const text of ended.assumed) {
        expect(text).toContain(
          'investment has not been kept, so the card is not taken as renewed and counts only to the date on it (2027-01-09)',
        );
        expect(text).not.toContain(renewed);
      }
    }
    // The stays are past making up: that comes first, whatever else is open.
    const away = run({
      residence: { ...residence, accommodation: 'none' },
      trips: [{ departed: '2024-01-12', returned: '2026-02-01' }],
    });
    expect(away.years).not.toContain('2028-01-11');
    for (const text of away.assumed)
      expect(text).toContain('can no longer be met by the date on the card');
  });

  test('the renewal reads when it was filed (task 273)', () => {
    const request = {
      simulationDate: '2026-12-20',
      permits: [
        { kind: 'golden-visa' as const, from: '2024-01-23', to: '2026-12-31' },
      ],
      residence: resources,
      investment: {
        operation: 'renew' as const,
        holder: 'investor' as const,
        maintenance: 'maintained' as const,
        documentsReady: true,
      },
      renewal,
    };
    // Renewal is applied for by 2026-12-01.
    statuses(D, request, { 'D07-WINDOW': 'UNKNOWN', 'D07-STAY': 'MET' });
    expect(pathway(D, request).status).toBe('UNKNOWN');
    expect(pathway(D, request).renewalWindow).toBeUndefined();
    for (const filed of [
      { filedOn: '2026-11-10' },
      { receiptIssuedOn: '2026-11-10' },
      { paymentProofIssuedOn: '2026-11-10' },
      // A receipt that came later does not undo the filing.
      { filedOn: '2026-11-10', receiptIssuedOn: '2026-12-15' },
    ]) {
      const answered = { ...request, renewal: { ...renewal, ...filed } };
      statuses(D, answered, { 'D07-WINDOW': 'MET', 'D07-STAY': 'MET' });
      expect(pathway(D, answered).status).toBe('MET');
      expect(condition(D, 'D07-WINDOW', answered).explanation).toMatch(
        /^By the date you entered \(2026-11-10\), the renewal was filed within its period/,
      );
    }
  });

  test('converting names what its date assumes (task 273)', () => {
    const convert = (patch: Partial<PtFullRequest> = {}) =>
      pathway(D, {
        locale: 'zh-CN',
        simulationDate: '2026-12-24',
        permits: [
          { kind: 'golden-visa', from: '2024-03-01', to: '2026-02-28' },
          { kind: 'golden-visa', from: '2026-03-01', to: '2028-02-29' },
        ],
        residence,
        investment: { operation: 'convert' },
        ...patch,
      });
    expect(convert()).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2029-03-02',
      assumptions: [
        expect.stringContaining(
          '最后一张许可的卡面到期日（2028-02-29）之后当作按时续期来推算。这以黄金签证续期获准为前提。',
        ),
      ],
    });
    // Replacing a permanent card gives no date.
    expect(
      convert({
        permits: [{ kind: 'ari-permanent', from: '2024-03-01' }],
        investment: { operation: 'replace-permanent' },
      }).assumptions,
    ).toEqual([]);
  });

  test('legacy old/current dates and official transition outcomes', () => {
    const legacy = {
      kind: 'legacy' as const,
      historicalType: 'property' as const,
    };
    statuses(
      D,
      {
        investment: {
          ...investment,
          investment: { ...legacy, originalApplication: '2023-10-07' },
        },
      },
      { D09: 'NOT_MET' },
    );
    statuses(
      D,
      {
        investment: {
          ...investment,
          investment: { ...legacy, originalApplication: '2023-10-06' },
        },
      },
      { D09: 'UNKNOWN' },
    );
    statuses(
      D,
      {
        investment: {
          ...investment,
          investment: {
            ...legacy,
            originalApplication: '2023-10-06',
            transition: 'clear',
          },
        },
      },
      { D09: 'MET' },
    );
  });

  const permits = [
    { kind: 'golden-visa' as const, from: '2024-01-23', to: '2026-12-31' },
  ];
  const familyEvidence = {
    operation: 'renew' as const,
    holder: 'family' as const,
    relationshipContinues: true,
    familyEvidenceAccepted: true,
    filedBeforeFamilyRule: false,
    familyRefugeeSponsor: {
      recognised: false,
      assessedOn: adult.simulationDate,
    },
    familyHousing: 'meets' as const,
    familyMeasures: 'completed' as const,
    familyKnowledgeAccepted: true,
    familyMeansWithoutSupport: true,
    maintenance: 'maintained' as const,
    documentsReady: true,
  };
  const familyRenewalRequest = {
    residence: resources,
    investment: familyEvidence,
    permits,
    renewal,
  };

  test.each([
    ['documented', 'MET'],
    ['alternative-proof', 'UNKNOWN'],
    ['none', 'NOT_MET'],
    [undefined, 'UNKNOWN'],
  ] as const)(
    'art. 101(4) leaves general housing %s at %s in ARI family renewal',
    (accommodation, status) => {
      const request = {
        ...familyRenewalRequest,
        residence: { ...resources, accommodation },
        investment: {
          ...familyEvidence,
          familyNotAttributable: true,
          familyHousing: 'not-met' as const,
          familyMeasures: 'not-completed' as const,
        },
      };
      statuses(D, request, {
        'D02-HOUSING': status,
        'D08-FAMILY-HOUSING': 'MET',
        'D08-FAMILY': 'MET',
      });
      expect(pathway(D, request).status).toBe(status);
    },
  );

  test('renewal preserves stay calculations but still requires continued investment and family eligibility', () => {
    const request = familyRenewalRequest;
    const { investment: evidence } = request;
    const original = evaluatePortugal({ ...adult, ...request }).pathways[3];
    statuses(D, request, {
      'D07-WINDOW': 'MET',
      'D07-STAY': 'MET',
      D07: 'MET',
      D08: 'MET',
      'D02-HOUSING': 'MET',
      'D08-CRIME': 'MET',
      'D08-GENERAL': 'MET',
      'D08-FAMILY': 'MET',
      'D08-FAMILY-HOUSING': 'MET',
    });
    statuses(
      D,
      { ...request, investment: { ...evidence, familyHousing: undefined } },
      { 'D08-FAMILY-HOUSING': 'UNKNOWN' },
    );
    // review141-3 #1: no proof of own or rented housing, standard "meets".
    const noProof = {
      ...request,
      residence: { ...resources, accommodation: 'none' as const },
    };
    expect(pathway(D, noProof).status).not.toBe('MET');
    statuses(D, noProof, {
      'D02-HOUSING': 'NOT_MET',
      'D08-FAMILY-HOUSING': 'NOT_MET',
    });
    // An ARI family member holds a family reunification permit (art. 98).
    statuses(
      D,
      {
        ...request,
        investment: { ...evidence, familyKnowledgeAccepted: undefined },
      },
      { 'D08-FAMILY': 'UNKNOWN' },
    );
    // review141-1 risk: whether the renewal was filed before Lei 61/2025
    // decides the version; a link without the answer stays pending.
    const ids = (patch: Partial<PtFullRequest['investment']>) =>
      pathway(D, {
        ...request,
        investment: { ...evidence, ...patch },
      }).checks.map(({ id }) => id);
    expect(ids({ filedBeforeFamilyRule: true })).not.toContain('PT-D08-FAMILY');
    statuses(
      D,
      {
        ...request,
        investment: { ...evidence, filedBeforeFamilyRule: undefined },
      },
      { 'D08-FAMILY': 'UNKNOWN' },
    );
    statuses(
      D,
      {
        ...request,
        investment: {
          ...evidence,
          filedBeforeFamilyRule: undefined,
          familyMeasures: 'not-completed',
        },
      },
      { 'D08-FAMILY': 'UNKNOWN' },
    );
    expect(
      pathway(D, { ...request, simulationDate: '2025-10-22' }).checks.map(
        ({ id }) => id,
      ),
    ).not.toContain('PT-D08-FAMILY');
    expect(
      pathway(D, {
        ...request,
        investment: { ...evidence, holder: 'investor' },
      }).checks.map(({ id }) => id),
    ).not.toContain('PT-D08-FAMILY');
    expect(condition(D, 'D07-STAY', request).sources).toEqual(
      original.checks[1].sources,
    );
    const path = pathway(D, request);
    expect(path).toMatchObject({ status: 'MET', earliestDate: '2026-11-23' });
    expect(path.checks.some(({ id }) => /^PT-D0[156]/.test(id))).toBe(false);
    statuses(
      D,
      {
        ...request,
        investment: {
          ...evidence,
          familyEvidenceAccepted: false,
          maintenance: 'ended',
        },
        renewal: { ...renewal, contumacia: 'active' },
        residence: { ...resources, generalRefusal: { ucfeExclusion: true } },
      },
      {
        D07: 'NOT_MET',
        D08: 'NOT_MET',
        'D08-CRIME': 'NOT_MET',
        'D08-GENERAL': 'NOT_MET',
      },
    );
    statuses(
      D,
      { ...request, investment: { ...evidence, maintenance: 'changed' } },
      { D07: 'UNKNOWN' },
    );
  });
});

// Task 261: AIMA said on 2026-12-18 that a card stays valid in Portugal while
// its renewal is being processed (SRC-845), but not whether that time counts as
// residence (PD-433).
describe('a lapsed card whose renewal is still being decided', () => {
  const years = [
    ['PT-PERMANENT', 'B01'],
    ['PT-EU-LONG-TERM', 'C01'],
    ['PT-NATURALISATION', 'A02'],
  ] as const;
  const card = (to: string, from = '2018-01-01') => [
    { kind: 'temporary' as const, from, to },
  ];
  const receipt = (receiptIssuedOn: string) => ({
    renewal: { receiptIssuedOn },
  });
  // Seven years for nationality, as for a Portuguese-speaking country.
  const at = (simulationDate: string, patch: Partial<PtFullRequest>) => ({
    simulationDate,
    route: 'cplp' as const,
    ...patch,
  });

  test.each([
    // The six months end on 2027-01-01.
    ['2026-07-01', '2027-01-01', undefined, 'UNKNOWN'],
    ['2026-07-01', '2027-01-02', undefined, 'NOT_MET'],
    ['2026-07-01', '2027-01-01', '2026-05-10', 'UNKNOWN'],
    ['2026-07-01', '2027-01-02', '2026-05-10', 'UNKNOWN'],
    // They ended on 2026-12-01, before AIMA's notice.
    ['2026-06-01', '2026-12-17', undefined, 'NOT_MET'],
    ['2026-06-01', '2026-12-18', undefined, 'NOT_MET'],
    ['2026-06-01', '2026-12-17', '2026-05-10', 'NOT_MET'],
    ['2026-06-01', '2026-12-18', '2026-05-10', 'UNKNOWN'],
    // A receipt that came more than six months after the card ended.
    ['2026-01-01', '2026-12-18', '2026-12-10', 'UNKNOWN'],
  ])(
    'a card to %s, assessed on %s with the receipt of %s: the years are %s',
    (to, simulationDate, receiptIssuedOn, status) => {
      for (const [path, rule] of years)
        expect(
          condition(
            path,
            rule,
            at(simulationDate, {
              permits: card(to),
              ...(receiptIssuedOn && receipt(receiptIssuedOn)),
            }),
          ).status,
          rule,
        ).toBe(status);
    },
  );

  test.each(['filedOn', 'paymentProofIssuedOn'] as const)(
    '%s shows as well that the renewal is under way',
    (key) => {
      // As for a receipt, from the start of the card to the simulation date.
      const request = (date?: string) =>
        at('2026-12-18', {
          permits: card('2026-06-01'),
          ...(date && { renewal: { [key]: date } }),
        });
      for (const [path, rule] of years) {
        const status = (date?: string) =>
          condition(path, rule, request(date)).status;
        for (const date of ['2018-01-01', '2026-05-02', '2026-12-18'])
          expect(status(date), rule).toBe('UNKNOWN');
        for (const date of [undefined, '2017-12-31', '2026-12-19'])
          expect(status(date), rule).toBe('NOT_MET');
      }
      expect(condition('PT-PERMANENT', 'B01', request('2026-05-02'))).toEqual(
        condition('PT-PERMANENT', 'B01', {
          ...request(),
          ...receipt('2026-05-10'),
        }),
      );
    },
  );

  test('the open years say what AIMA confirms and what it leaves out', () => {
    const request = at('2026-12-18', {
      permits: card('2026-06-01'),
      ...receipt('2026-05-10'),
    });
    for (const [path, rule] of years) {
      const open = condition(path, rule, request);
      expect(open.explanation, rule).toMatch(
        /^You may already .*, depending on whether the time after a card ended counts\. AIMA says a card stays valid in Portugal while its renewal is being processed, but not whether that time counts toward .* \(PD-433\)\./,
      );
      expect(open.explanation, rule).toContain(
        'If it does not count, you do not qualify yet.',
      );
      expect(open.pendingDetails, rule).toEqual(
        expect.arrayContaining(['PD-145', 'PD-433']),
      );
      expect(
        open.sources.map(({ srcId }) => srcId),
        rule,
      ).toContain('SRC-845');
    }
    expectSameFigures(result({ ...request, locale: 'zh-CN' }), result(request));
  });

  test('a cancelled permit, a decided renewal or a later receipt changes nothing', () => {
    const lapsed = at('2026-12-18', { permits: card('2026-06-01') });
    const same = (patch: Partial<PtFullRequest>, base = lapsed) => {
      for (const [path, rule] of years)
        expect(condition(path, rule, { ...base, ...patch }), rule).toEqual(
          condition(path, rule, base),
        );
    };
    same({
      renewal: {
        receiptIssuedOn: '2026-05-10',
        residencePermitCancelled: true,
      },
    });
    same(receipt('2026-12-19'));
    const barred = { statusCancellation: 'barred' as const };
    same(receipt('2026-05-10'), { ...lapsed, residence: barred });
    // The card that followed shows the renewal was decided, whether or not it
    // has ended too.
    for (const [ended, issued, next] of [
      ['2026-06-01', '2026-05-10', card('2029-12-10', '2026-12-10')],
      ['2025-01-01', '2024-12-01', card('2026-06-01', '2025-03-01')],
    ] as const) {
      same(receipt(issued), { ...lapsed, permits: [...card(ended), ...next] });
      same(
        { renewal: { filedOn: issued } },
        { ...lapsed, permits: [...card(ended), ...next] },
      );
    }
    // Before the card ends, the receipt does not matter.
    same(receipt('2026-12-01'), { ...lapsed, permits: card('2026-12-18') });
  });

  test('the years still have to be there, and a study card cannot apply for EU status', () => {
    const short = at('2026-12-18', {
      permits: card('2026-06-01', '2023-01-01'),
      ...receipt('2026-05-10'),
    });
    expect(condition('PT-PERMANENT', 'B01', short)).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringContaining('as early as 2028-01-02'),
    });
    expect(pathway('PT-PERMANENT', short).status).toBe('NOT_MET');
    for (const [kind, euStatus] of [
      ['golden-visa', 'UNKNOWN'],
      ['study', 'NOT_MET'],
    ] as const) {
      const request = at('2026-12-18', {
        permits: [{ kind, from: '2010-01-01', to: '2026-06-01' }],
        ...receipt('2026-05-10'),
      });
      expect(condition('PT-PERMANENT', 'B01', request).status, kind).toBe(
        'UNKNOWN',
      );
      expect(condition('PT-EU-LONG-TERM', 'C01', request).status, kind).toBe(
        euStatus,
      );
    }
  });

  test('a nationality application already filed is judged on its filing day', () => {
    const filed = (pendingApplication: string, receiptIssuedOn: string) =>
      condition(
        'PT-NATURALISATION',
        'A02',
        at('2026-12-18', {
          permits: card('2026-01-01'),
          pendingApplication,
          ...receipt(receiptIssuedOn),
        }),
      );
    const waiting = filed('2026-11-01', '2025-12-01');
    expect(waiting.status).toBe('UNKNOWN');
    expect(waiting.explanation).toContain(
      'you may have had 7 years of legal residence when you applied, depending on whether the time after a card ended counts. AIMA says a card stays valid',
    );
    expect(waiting.pendingDetails).toContain('PD-433');
    // The renewal was not under way yet.
    expect(filed('2026-11-01', '2026-11-15').status).toBe('NOT_MET');
    // Under the earlier law too, eight months after the card ended.
    const earlier = (patch: Partial<PtFullRequest>) =>
      condition(
        'PT-NATURALISATION',
        'A02',
        at('2026-12-18', {
          permits: card('2025-08-01'),
          pendingApplication: '2026-04-01',
          residenceApplied: '2017-06-01',
          ...patch,
        }),
      );
    expect(earlier({}).status).toBe('NOT_MET');
    expect(earlier(receipt('2025-07-01'))).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining('AIMA says a card stays valid'),
    });
  });
});

// Task 264: a card replaced only after the right of residence had run out.
// Whether the gap may count depends on the renewal being processed throughout.
describe('a longer gap between two cards', () => {
  const [A02, B01, C01] = [
    ['PT-NATURALISATION', 'A02'],
    ['PT-PERMANENT', 'B01'],
    ['PT-EU-LONG-TERM', 'C01'],
  ] as const;
  const gap = (
    to: string,
    next: string,
    patch: Partial<PtFullRequest> = {},
    from = '2019-12-01',
  ): Partial<PtFullRequest> => ({
    simulationDate: '2026-12-18',
    route: 'cplp',
    permits: [
      { kind: 'temporary', from, to },
      { kind: 'temporary', from: next },
    ],
    ...patch,
  });
  const answered = (
    [path, rule]: typeof A02 | typeof B01 | typeof C01,
    request: Partial<PtFullRequest>,
  ) =>
    [undefined, true, false].map((processedBetweenCards) =>
      condition(path, rule, { ...request, renewal: { processedBetweenCards } }),
    );
  const asked = ['UNKNOWN', 'UNKNOWN', 'NOT_MET'];
  const alike = (status: string) => [status, status, status];

  test.each([
    // The six months end on 2026-01-01, the longer time on 2026-04-15.
    ['2025-07-01', '2026-01-02', '2026-12-18', alike('UNKNOWN')],
    ['2025-07-01', '2026-01-03', '2026-12-18', asked],
    ['2025-07-01', '2026-01-03', '2026-12-17', alike('NOT_MET')],
    ['2025-06-30', '2026-04-16', '2026-12-18', alike('UNKNOWN')],
    ['2025-06-30', '2026-04-17', '2026-12-18', asked],
    ['2025-06-30', '2026-04-17', '2026-12-17', alike('NOT_MET')],
    // Before the extensions of 2020: six months, and no question.
    ['2020-02-21', '2023-01-01', '2026-12-18', alike('NOT_MET')],
  ])(
    'a card to %s and the next from %s, assessed on %s: %j without an answer, with yes and with no',
    (to, next, simulationDate, statuses) => {
      const request = gap(to, next, { simulationDate }, '2015-01-01');
      for (const years of [B01, C01])
        expect(answered(years, request).map((c) => c.status)).toEqual(statuses);
    },
  );

  test('the seven years for nationality, also for an application already made', () => {
    const statuses = (request: Partial<PtFullRequest>) =>
      answered(A02, request).map((c) => c.status);
    const long = ['2025-07-01', '2026-10-01'] as const;
    expect(statuses(gap(...long))).toEqual(asked);
    expect(
      statuses(gap(...long, { pendingApplication: '2026-12-10' })),
    ).toEqual(asked);
    // Five years under the earlier law, applied for within the gap.
    const earlier = {
      pendingApplication: '2026-04-01',
      residenceApplied: '2019-06-01',
    };
    expect(statuses(gap(...long, earlier))).toEqual(asked);
  });

  test('the question is raised only where the answer matters', () => {
    // From 2019-03-01 the six months are enough for nationality, not for the
    // five years without a break.
    const request = gap('2025-07-01', '2026-10-01', {}, '2019-03-01');
    const [open, , no] = answered(A02, request);
    expect(open.status).toBe('UNKNOWN');
    expect(open).toEqual(no);
    for (const years of [B01, C01]) {
      const [unanswered, yes, not] = answered(years, request);
      expect(unanswered.explanation).toMatch(
        /^You may already .*, depending on whether the renewal was being processed the whole time between your cards; please answer this in the questionnaire\. AIMA says a card stays valid in Portugal while its renewal is being processed, but not whether/,
      );
      expect(yes.explanation).toMatch(
        /^You may already .*, depending on whether the time after a card ended counts\. AIMA says a card stays valid/,
      );
      expect(not.explanation).not.toContain('AIMA says');
      for (const c of [unanswered, yes]) {
        expect(c.pendingDetails).toContain('PD-433');
        expect(c.sources.map(({ srcId }) => srcId)).toContain('SRC-845');
      }
    }
    expectSameFigures(result({ ...request, locale: 'zh-CN' }), result(request));
    // An earlier date later on is worth asking about too.
    const later = gap('2025-07-01', '2026-10-01', {}, '2023-01-01');
    expect(answered(B01, later).map((c) => c.explanation)).toEqual([
      expect.stringContaining('It could be as early as 2028-01-02'),
      expect.stringContaining('It could be as early as 2028-01-02'),
      expect.not.stringContaining('It could be'),
    ]);
  });

  test('a work posting left out of the absences keeps the question', () => {
    const posting = { departed: '2024-01-10', returned: '2024-08-10' };
    const request = gap('2025-07-01', '2026-10-01', {
      trips: [posting],
      longTerm: { acceptedWorkPostings: [posting] },
    });
    expect(answered(C01, request).map((c) => c.status)).toEqual(asked);
  });
});

// Task 264, round 1: each absence check says what the trips do, and only the
// check on the years explains how they are counted.
test.each([
  [
    'no trips',
    [],
    ['MET', 'The trips you entered do not reach the limits.'],
    ['MET', 'No trip in this period reaches 6 months.'],
    ['MET', 'The total is within 10 months.'],
  ],
  [
    'one trip of seven months',
    [{ departed: '2024-01-10', returned: '2024-08-10' }],
    [
      'NOT_MET',
      'During the permit from 2018-01-01 you were abroad 212 days in all, so the permit may be cancelled (it does not lapse by itself, and the earliest application date is unchanged).',
    ],
    [
      'NOT_MET',
      '1 trip reaches 6 months, which breaks continuous residence (art. 126 n.º 4).',
    ],
    ['MET', 'The total is within 10 months.'],
  ],
  [
    'two trips of 306 days in all',
    [
      { departed: '2022-04-30', returned: '2022-10-01' },
      { departed: '2023-01-31', returned: '2023-07-04' },
    ],
    ['NOT_MET', expect.stringContaining('abroad 306 days in all')],
    ['MET', 'No trip in this period reaches 6 months.'],
    [
      'UNKNOWN',
      'Whether that is over 10 months depends on how they convert to days, which the law does not say. (PD-147)',
    ],
  ],
  [
    'one day more',
    [
      { departed: '2022-04-30', returned: '2022-10-01' },
      { departed: '2023-01-31', returned: '2023-07-05' },
    ],
    ['NOT_MET', expect.stringContaining('abroad 307 days in all')],
    ['MET', 'No trip in this period reaches 6 months.'],
    [
      'NOT_MET',
      'The total is over 10 months, which breaks continuous residence (art. 126 n.º 4).',
    ],
  ],
  [
    'a trip that will reach six months',
    [{ departed: '2026-12-01', returned: '2027-07-01' }],
    ['MET', 'The trips you entered do not reach the limits.'],
    [
      'MET',
      'With the trips you entered, you will have been away 6 months on 2027-06-01; after that, this absence breaks continuous residence for an application (art. 126 n.º 4).',
    ],
    ['MET', 'The total is within 10 months.'],
  ],
] as const)(
  'with %s the absence checks speak of absences alone',
  (_, trips, risk, single, total) => {
    // The years rest on a renewal still being decided.
    const request: Partial<PtFullRequest> = {
      simulationDate: '2026-12-18',
      permits: [{ kind: 'temporary', from: '2018-01-01', to: '2026-06-01' }],
      renewal: { receiptIssuedOn: '2026-05-10' },
      trips: [...trips],
    };
    for (const [path, years, checks] of [
      ['PT-PERMANENT', 'B01', { 'B01-CANCELLATION-RISK': risk }],
      [
        'PT-EU-LONG-TERM',
        'C01',
        { 'C01-SINGLE-ABSENCE': single, 'C01-TOTAL-ABSENCE': total },
      ],
    ] as const) {
      expect(condition(path, years, request).explanation).toContain(
        'AIMA says',
      );
      for (const [rule, [status, explanation]] of Object.entries(checks))
        expect(condition(path, rule, request)).toMatchObject({
          status,
          explanation,
        });
    }
    expectSameFigures(result({ ...request, locale: 'zh-CN' }), result(request));
  },
);

describe('E · ordinary temporary renewal', () => {
  test('a filing date for a replaced card does not renew the current card (task 299)', () => {
    const first = {
      kind: 'temporary' as const,
      from: '2024-03-01',
      to: '2026-02-28',
    };
    const second = {
      kind: 'temporary' as const,
      from: '2026-03-01',
      to: '2027-02-28',
    };
    const request = {
      simulationDate: '2027-02-15',
      permits: [first, second],
      renewal: { ...renewal, filedOn: '2026-01-05' },
    };
    expect(condition(E, 'E01', request)).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringMatching(
        /^The filing date you entered, 2026-01-05, is for renewing your previous card, so enter the filing date for your current card\./,
      ),
    });
    expect(
      condition(E, 'E01', { ...request, locale: 'zh-CN' }).explanation,
    ).toMatch(
      /^所填的递交日 2026-01-05 是上一张卡的续期递交日，请填写当前这张卡的续期递交日。/,
    );
    expect(condition(E, 'E01', { ...request, permits: [first] }).status).toBe(
      'MET',
    );
    expect(
      condition(E, 'E01', {
        ...request,
        simulationDate: '2026-12-01',
        renewal: { ...request.renewal, filedOn: '2027-01-05' },
      }).status,
    ).toBe('MET');
    for (const key of ['receiptIssuedOn', 'paymentProofIssuedOn'] as const)
      expect(
        condition(E, 'E01', {
          ...request,
          renewal: { ...request.renewal, [key]: '2027-01-05' },
        }).status,
      ).toBe('MET');
    expect(
      condition(E, 'E01', {
        ...request,
        renewal: { ...request.renewal, lateSubmissionAccepted: true },
      }).status,
    ).toBe('UNKNOWN');
    expect(
      condition(D, 'D07-WINDOW', {
        ...request,
        permits: [first, second].map((card) => ({
          ...card,
          kind: 'golden-visa',
        })),
      }).status,
    ).toBe('UNKNOWN');
  });

  test('a filing for a replaced family card does not set the rules for its current renewal', () => {
    const request = {
      simulationDate: '2026-10-01',
      permits: [
        { kind: 'temporary' as const, from: '2024-10-01', to: '2025-10-31' },
        { kind: 'temporary' as const, from: '2025-11-01', to: '2026-10-31' },
      ],
      renewal: {
        ...renewal,
        purpose: 'family-reunification' as const,
        filedOn: '2025-10-01',
      },
    };
    expect(condition(E, 'E06-FAMILY', request)?.status).toBe('UNKNOWN');
  });

  test.each(['receiptIssuedOn', 'paymentProofIssuedOn'] as const)(
    'ordinary family renewal uses a current card’s %s to choose the art. 101 version',
    (proof) => {
      // Lei 61/2025 arts. 8–9 (SRC-689 p9).
      const before = '2025-10-22';
      const from = '2025-10-23';
      const card = {
        kind: 'temporary' as const,
        from: '2024-12-15',
        to: '2025-12-15',
      };
      for (const simulationDate of ['2025-11-01', '2026-12-30']) {
        const request = {
          simulationDate,
          permits: [card],
          renewal: { ...renewal, purpose: 'family-reunification' as const },
        };
        for (const day of [before, from]) {
          const filed = {
            ...request,
            renewal: { ...request.renewal, [proof]: day },
          };
          expect(condition(E, 'E01', filed).status).toBe('MET');
          expect(condition(E, 'E06-FAMILY', filed)?.status).toBe(
            day === before ? undefined : 'UNKNOWN',
          );
        }
        const previous = {
          ...request,
          permits: [card, { ...card, from }],
          renewal: { ...request.renewal, [proof]: before },
        };
        expect(condition(E, 'E06-FAMILY', previous)?.status).toBe('UNKNOWN');
      }
    },
  );

  const resources = {
    ...residence,
    means: { officialAssessment: 'clear' as const },
  };

  test('30–90 day renewal window and separable evidence, fees and criminal checks', () => {
    const request = { residence: resources, renewal };
    expect(pathway(E, request).status).toBe('MET');
    expect(pathway(E, request).earliestDate).toBe('2026-11-23');
    statuses(E, request, {
      E01: 'MET',
      E02: 'MET',
      E03: 'MET',
      E04: 'MET',
      E05: 'MET',
      'E05-GENERAL': 'MET',
      E06: 'MET',
      'E06-DOCUMENTS': 'MET',
      E07: 'MET',
    });
    statuses(
      E,
      { ...request, renewal: { ...renewal, filedOn: '2026-10-24' } },
      { E01: 'MET' },
    );
    statuses(
      E,
      { ...request, renewal: { ...renewal, filedOn: '2026-10-23' } },
      { E01: 'UNKNOWN' },
    );
    statuses(
      E,
      { ...request, simulationDate: '2026-12-24' },
      { E01: 'UNKNOWN' },
    );
    statuses(
      E,
      {
        ...request,
        simulationDate: '2026-12-24',
        renewal: { ...renewal, lateSubmissionAccepted: true },
      },
      { E01: 'MET' },
    );
    statuses(
      E,
      {
        residence: {
          ...resources,
          means: { officialAssessment: 'barred' },
          accommodation: 'none',
          tax: 'arrears',
          criminalSentence: { scope: 'complete', totalYears: 1.01 },
          generalRefusal: { sisAlert: true },
          travelDocumentValid: false,
          fees: { column: 'left', paid: false },
        },
        renewal: { ...renewal, purposeEvidence: false },
      },
      {
        E02: 'NOT_MET',
        E03: 'NOT_MET',
        E04: 'NOT_MET',
        E05: 'NOT_MET',
        'E05-GENERAL': 'NOT_MET',
        E06: 'NOT_MET',
        'E06-DOCUMENTS': 'NOT_MET',
        E07: 'NOT_MET',
      },
    );
  });

  // Tasks 293, 296: where AIMA takes the renewal, by the date on the card, and
  // what is said once the window is over.
  test('the window says where to apply, and what the law and AIMA say of a late renewal', () => {
    const renewing = (to: string, patch: Partial<PtFullRequest> = {}) => {
      const { status, explanation, sources } = condition(E, 'E01', {
        simulationDate: '2027-08-20',
        permits: [{ kind: 'temporary', from: '2018-01-01', to }],
        locale: 'zh-CN',
        ...patch,
      });
      return {
        status,
        text: explanation!.replace(/ \(PD-145, PD-149\)$/, ''),
        cited: sources
          .map(({ srcId, locator }) => `${srcId} ${locator}`)
          .filter((source) => /^SRC-878|art\. 201 /.test(source)).length,
      };
    };
    const law = '逾期申请的，法律规定可以罚款，没有说不受理（art. 201）。';
    const decides = '能不能续以 AIMA 的决定为准。';
    const unfiled = `按所填答案还没有递交，${decides}`;
    const cplp =
      '葡语国家共同体（CPLP）居留许可另在 services.aima.gov.pt/CPLP 办理。';
    const notice = `2020-02-22 至 2025-06-30 到期的居留许可，AIMA 后来在 2025-09-26 公告：收到它的续期通知的，按通知办理；还没有收到的，在 services.aima.gov.pt/RAR/reqrenew 申请。${cplp}`;
    const portal = `2025-06-30 以后到期的居留许可，AIMA 在 2025-09-26 公告：在它的续期平台（Portal de Renovações，portal-renovacoes.aima.gov.pt）申请。${cplp}`;
    for (const [to, window, where] of [
      ['2020-02-21', '2019-11-23 至 2020-01-22', ''],
      ['2020-02-22', '2019-11-24 至 2020-01-23', notice],
      ['2025-06-30', '2025-04-01 至 2025-05-31', notice],
      ['2025-07-01', '2025-04-02 至 2025-06-01', portal],
      // The day after the deadline, before the card ends.
      ['2027-09-18', '2027-06-20 至 2027-08-19', portal],
    ])
      expect(renewing(to)).toEqual({
        status: 'UNKNOWN',
        text: `按卡面日期的常规窗口为 ${window}，这一期限已过；${unfiled}${law}${where}`,
        cited: where ? 3 : 1,
      });
    expect(renewing('2025-06-30', { locale: 'en' }).text).toBe(
      'The ordinary window for this card is 2025-04-01 to 2025-05-31, which has passed; by your answers the renewal has not been filed yet, and whether it is renewed is for AIMA to decide. The law allows a fine for a late application and does not say that it is refused (art. 201). For a permit that ended between 2020-02-22 and 2025-06-30, AIMA announced later, on 2025-09-26: follow its renewal notice if you have received one, and otherwise apply at services.aima.gov.pt/RAR/reqrenew. CPLP residence permits are renewed separately, at services.aima.gov.pt/CPLP.',
    );

    // Before the announcement, its date shows that it came later.
    expect(
      renewing('2025-04-30', { simulationDate: '2025-05-01' }).text,
    ).toContain('AIMA 后来在 2025-09-26 公告：');

    // Already filed: not where to apply.
    expect(
      renewing('2025-06-30', { renewal: { filedOn: '2025-11-03' } }),
    ).toMatchObject({
      text: expect.stringMatching(
        /，所填的递交日期 2025-11-03 晚于这一期限，能不能续以 AIMA 的决定为准。逾期申请的，[^。]*（art\. 201）。$/,
      ),
      cited: 1,
    });
    // By a paper alone, which can be issued after the filing.
    for (const [date, zh, en] of [
      ['receiptIssuedOn', '回执', 'receipt'],
      ['paymentProofIssuedOn', '缴费凭证', 'payment proof'],
    ]) {
      const renewal = { [date]: '2025-11-03' };
      expect(renewing('2025-06-30', { renewal })).toEqual({
        status: 'UNKNOWN',
        text: `按卡面日期的常规窗口为 2025-04-01 至 2025-05-31，所填的${zh}签发日 2025-11-03 晚于这一期限，是否逾期看实际递交日（art. 78 n.º 1），${decides}${law}`,
        cited: 1,
      });
      expect(renewing('2025-06-30', { renewal, locale: 'en' }).text).toBe(
        `The ordinary window for this card is 2025-04-01 to 2025-05-31; the ${en} you entered was issued later, on 2025-11-03, but whether the renewal is late depends on the day it was filed (art. 78 n.º 1), and whether it is renewed is for AIMA to decide. The law allows a fine for a late application and does not say that it is refused (art. 201).`,
      );
    }

    // The answer on a late filing counts once something shows it was filed.
    const window = '按卡面日期的常规窗口为 2025-04-01 至 2025-05-31，';
    const day = '2025-11-03';
    const filed = `所填的递交日期 ${day} 晚于这一期限，`;
    for (const [accepted, filing, expected] of [
      [
        false,
        {},
        {
          status: 'UNKNOWN',
          text: `${window}这一期限已过；${unfiled}${law}没有填这张卡续期的递交日期，按还没有递交算。${notice}`,
          cited: 3,
        },
      ],
      [
        false,
        { filedOn: day },
        {
          status: 'NOT_MET',
          text: `${window}${filed}按所填答案 AIMA 没有受理这份续期申请。${law}`,
          cited: 1,
        },
      ],
      [
        false,
        { receiptIssuedOn: day },
        {
          status: 'NOT_MET',
          text: `${window}所填的回执签发日 ${day} 晚于这一期限，是否逾期看实际递交日（art. 78 n.º 1），按所填答案 AIMA 没有受理这份续期申请。${law}`,
          cited: 1,
        },
      ],
      [false, { paymentProofIssuedOn: day }, { status: 'NOT_MET' }],
      // The receipt for this card itself, from before it began.
      [false, { receiptIssuedOn: '2017-12-01' }, { status: 'UNKNOWN' }],
      [undefined, { filedOn: day }, { status: 'UNKNOWN' }],
      [
        true,
        { filedOn: day },
        {
          status: 'MET',
          text: `${window}${filed}按所填答案 AIMA 已经受理这份续期申请。`,
          cited: 0,
        },
      ],
      [true, {}, { status: 'MET' }],
    ] as const)
      expect(
        renewing('2025-06-30', {
          renewal: {
            ...filing,
            residencePermitCancelled: false,
            lateSubmissionAccepted: accepted,
          },
        }),
      ).toMatchObject(expected);

    // Its own filing, though another title has replaced it since.
    expect(
      renewing('2025-06-30', {
        permits: [
          { kind: 'temporary', from: '2018-01-01', to: '2025-06-30' },
          { kind: 'golden-visa', from: '2026-01-01', to: '2027-12-31' },
        ],
        renewal: {
          paymentProofIssuedOn: day,
          residencePermitCancelled: false,
          lateSubmissionAccepted: false,
        },
      }).status,
    ).toBe('NOT_MET');

    // Filed before the window: open whatever the day, by any of the dates, and
    // said first. The answer on a late filing has no bearing on it.
    const early = {
      status: 'UNKNOWN',
      text: '条例写的续期窗口是到期前 90 天至 30 天，按卡面到期日 2027-09-19 为 2027-06-21 至 2027-08-20；所填日期 2027-06-20 早了 1 天，能不能续以 AIMA 的决定为准。条例只写“可以”在这段时间申请（DR 84/2007 art. 63 n.º 16），没有写提早递交的怎么处理；法律只规定最晚在到期前 30 天申请（art. 78 n.º 1）。',
      cited: 0,
    };
    for (const simulationDate of ['2027-06-20', '2027-08-20', '2027-08-21'])
      for (const key of [
        'filedOn',
        'receiptIssuedOn',
        'paymentProofIssuedOn',
      ] as const)
        for (const lateSubmissionAccepted of [undefined, true, false])
          expect(
            renewing('2027-09-19', {
              simulationDate,
              renewal: {
                residencePermitCancelled: false,
                lateSubmissionAccepted,
                [key]: '2027-06-20',
              },
            }),
            `${simulationDate} ${key} ${lateSubmissionAccepted}`,
          ).toEqual(early);
    expect(
      renewing('2027-09-19', {
        locale: 'en',
        renewal: { filedOn: '2026-07-20' },
      }).text,
    ).toBe(
      'The regulation’s renewal window is 90 to 30 days before the permit expires, 2027-06-21 to 2027-08-20 for one that expires on 2027-09-19; the date you entered, 2026-07-20, is 336 days early, and whether it is renewed is for AIMA to decide. The regulation only says that renewal may be applied for in that window (DR 84/2007 art. 63 n.º 16), not what happens to an earlier application; the law only sets the latest day, 30 days before expiry (art. 78 n.º 1).',
    );
    // The filing date counts alone, though a paper is from within the window.
    // One from before the first card on the record is for another: the paper
    // tells then.
    for (const paper of ['receiptIssuedOn', 'paymentProofIssuedOn'])
      for (const [filedOn, expected] of [
        ['2027-06-20', early],
        [
          '2027-08-21',
          {
            status: 'UNKNOWN',
            text: expect.stringContaining(
              '，所填的递交日期 2027-08-21 晚于这一期限，',
            ),
          },
        ],
        ['2017-12-31', { status: 'MET' }],
      ] as const)
        expect(
          renewing('2027-09-19', {
            simulationDate: '2027-08-25',
            renewal: {
              filedOn,
              [paper]: '2027-06-23',
              residencePermitCancelled: false,
            },
          }),
          `${filedOn} ${paper}`,
        ).toMatchObject(expected);

    // A date from before the first card on the record is not for this one.
    for (const [to, simulationDate, expected] of [
      ['2027-09-19', '2027-08-20', { status: 'MET' }],
      [
        '2025-06-30',
        '2027-08-20',
        { status: 'UNKNOWN', text: expect.stringContaining(unfiled), cited: 3 },
      ],
    ] as const)
      expect(
        renewing(to, {
          simulationDate,
          renewal: { filedOn: '2017-12-01', residencePermitCancelled: false },
        }),
      ).toMatchObject(expected);

    // Until the last day to file in time, where to apply alone.
    for (const simulationDate of ['2026-12-30', '2027-08-20'])
      expect(renewing('2027-09-19', { simulationDate })).toEqual({
        status: 'UNKNOWN',
        text: `按卡面日期的常规窗口为 2027-06-21 至 2027-08-20。${portal}`,
        cited: 2,
      });
    expect(renewing('2027-09-19', { locale: 'en' }).text).toBe(
      'The ordinary window for this card is 2027-06-21 to 2027-08-20. For a permit that ends after 2025-06-30, AIMA announced on 2025-09-26: apply on its renewals portal (Portal de Renovações, portal-renovacoes.aima.gov.pt). CPLP residence permits are renewed separately, at services.aima.gov.pt/CPLP.',
    );

    // Filed in time, replaced, or in the window with a card that ended by
    // 2025-06-30, for which AIMA names no way then: none of it.
    const plain = '逾期或例外请核对正式受理。';
    for (const [to, patch] of [
      ['2027-09-19', { renewal: { filedOn: '2027-07-01' } }],
      ['2025-06-30', { simulationDate: '2025-05-31' }],
      [
        '2025-06-30',
        {
          permits: [
            { kind: 'temporary', from: '2018-01-01', to: '2025-06-30' },
            { kind: 'golden-visa', from: '2025-07-01', to: '2028-06-30' },
          ],
        },
      ],
    ] as const) {
      const { text, cited } = renewing(to, patch as Partial<PtFullRequest>);
      expect(text).toMatch(
        new RegExp(`^按卡面日期的常规窗口为 \\S+ 至 \\S+。${plain}`),
      );
      expect(cited).toBe(0);
    }
  });

  test('study medical and purpose requirements and excused filing after release', () => {
    const study = {
      ...renewal,
      purpose: 'study' as const,
      studyEnrolled: true,
      studyProgress: true,
      feesAndInternshipEvidence: true,
      filedOn: '2026-11-23',
      releasedOn: '2026-10-24',
    };
    statuses(
      E,
      { residence: resources, renewal: study },
      { E06: 'MET', 'E06-STUDY-HEALTH': 'MET', 'E01-RELEASE': 'MET' },
    );
    statuses(
      E,
      {
        residence: { ...resources, healthCoverage: 'none' },
        renewal: { ...study, releasedOn: '2026-10-23', studyEnrolled: false },
      },
      {
        E06: 'NOT_MET',
        'E06-STUDY-HEALTH': 'NOT_MET',
        'E01-RELEASE': 'NOT_MET',
      },
    );
    statuses(
      E,
      {
        residence: resources,
        renewal: {
          ...study,
          studyEnrolled: false,
          studyInterruptionAccepted: true,
        },
      },
      { E06: 'MET' },
    );
  });

  test('a renewal receipt has 60 days of equivalent effect, unless formally extended', () => {
    const end = { renewal: { ...renewal, receiptIssuedOn: '2026-09-24' } };
    statuses(E, end, { 'E01-RECEIPT': 'MET' });
    statuses(
      E,
      { ...end, simulationDate: '2026-11-24' },
      { 'E01-RECEIPT': 'NOT_MET' },
    );
    statuses(
      E,
      {
        ...end,
        simulationDate: '2026-11-24',
        renewal: { ...end.renewal, receiptExtendedThrough: '2026-12-23' },
      },
      { 'E01-RECEIPT': 'MET' },
    );
    statuses(
      E,
      {
        simulationDate: '2026-12-24',
        renewal: { ...renewal, lateSubmissionAccepted: false },
      },
      { E01: 'UNKNOWN' },
    );
  });

  // Task 261: AIMA said on 2026-12-18 that a card stays valid in Portugal
  // while its renewal is being processed (SRC-845).
  test('from 2026-12-18 a pending renewal keeps its effect after the receipt’s 60 days', () => {
    const card = {
      kind: 'temporary' as const,
      from: '2023-07-01',
      to: '2026-09-01',
    };
    const lapsed = (simulationDate: string, patch = {}, permits = [card]) =>
      condition(E, 'E01-RECEIPT', {
        permits,
        simulationDate,
        renewal: { ...renewal, receiptIssuedOn: '2026-07-20', ...patch },
      });
    const before = lapsed('2026-12-17');
    expect(before.status).toBe('NOT_MET');
    expect(before.explanation).toContain('until 2026-09-18');
    expect(before.explanation).not.toContain('AIMA');
    expect(before.sources.map(({ srcId }) => srcId)).toEqual(['SRC-123']);
    const kept = lapsed('2026-12-18');
    expect(kept.status).toBe('MET');
    expect(kept.explanation).toContain('until 2026-09-18');
    expect(kept.explanation).toContain('AIMA said on 2026-12-18');
    expect(kept.explanation).toContain('stays valid in Portugal');
    expect(kept.explanation).toContain('cites no article');
    expect(kept.explanation).toContain('PD-433');
    expect(kept.sources.map(({ srcId }) => srcId)).toEqual([
      'SRC-123',
      'SRC-845',
    ]);
    // It covers a permit that is still being renewed.
    expect(
      lapsed('2026-12-18', { residencePermitCancelled: true }).status,
    ).toBe('NOT_MET');
    expect(lapsed('2026-12-18', { receiptIssuedOn: '2026-12-19' }).status).toBe(
      'NOT_MET',
    );
    // A new card means the renewal is decided.
    const renewed = { ...card, from: '2026-12-01', to: '2029-12-01' };
    expect(lapsed('2026-12-18', {}, [card, renewed]).status).toBe('NOT_MET');
  });

  // review141-1 #2–#3: the art. 78(7) receipt, the card's transitional
  // acceptance and AIMA's payment proof are separate answers.
  test('a card that ended from 2020-02-22 to 2025-06-30 is accepted until 2025-10-15, then with a 180-day payment proof (DL 85-B/2025)', () => {
    const expired = {
      permits: [
        { kind: 'temporary' as const, from: '2023-07-01', to: '2025-06-30' },
      ],
      renewal,
    };
    const proof = (patch: Partial<PtFullRequest>) =>
      condition(E, 'E01-PAYMENT-PROOF', { ...expired, ...patch });
    // The receipt keeps its 60 days (review141-1 #2 reproduction).
    const receipt = condition(E, 'E01-RECEIPT', {
      ...expired,
      renewal: { ...renewal, receiptIssuedOn: '2025-04-20' },
      simulationDate: '2025-09-01',
    });
    expect(receipt.status).toBe('NOT_MET');
    expect(receipt.sources.map(({ srcId }) => srcId)).toEqual(['SRC-123']);
    expect(proof({ simulationDate: '2025-09-01' }).status).toBe('MET');
    expect(proof({ simulationDate: '2025-10-15' }).status).toBe('MET');
    const after = proof({ simulationDate: '2025-10-16' });
    expect(after.status).toBe('UNKNOWN');
    expect(after.pendingDetails ?? []).not.toContain('PD-442');
    const withProof = {
      renewal: { ...renewal, paymentProofIssuedOn: '2025-10-01' },
    };
    expect(proof({ ...withProof, simulationDate: '2026-03-30' }).status).toBe(
      'MET',
    );
    expect(proof({ ...withProof, simulationDate: '2026-03-31' }).status).toBe(
      'NOT_MET',
    );
    expect(proof({ simulationDate: '2026-03-30' }).sources).toContainEqual(
      expect.objectContaining({ srcId: 'SRC-546' }),
    );
    // review141-2 #2: a proof entered does not bring the decree forward.
    const proofIssued = {
      renewal: { ...renewal, paymentProofIssuedOn: '2025-10-01' },
    };
    expect(proof({ ...proofIssued, simulationDate: '2025-11-01' }).status).toBe(
      'MET',
    );
    expect(
      pathway(E, {
        ...expired,
        ...proofIssued,
        simulationDate: '2025-06-30',
      }).checks.map(({ id }) => id),
    ).not.toContain('PT-E01-PAYMENT-PROOF');
    // Before DL 85-B/2025 came into force there is no transitional check.
    expect(
      pathway(E, { ...expired, simulationDate: '2025-06-30' }).checks.map(
        ({ id }) => id,
      ),
    ).not.toContain('PT-E01-PAYMENT-PROOF');
  });

  test('a payment proof for a card outside the DL 85-B/2025 range is pending its validity (PD-442)', () => {
    const outside = proofOutside();
    expect(outside.status).toBe('UNKNOWN');
    expect(outside.pendingDetails).toContain('PD-442');
    expect(
      pathway(E, { residence: resources, renewal }).checks.map(({ id }) => id),
    ).not.toContain('PT-E01-PAYMENT-PROOF');
    function proofOutside() {
      return condition(E, 'E01-PAYMENT-PROOF', {
        renewal: { ...renewal, paymentProofIssuedOn: '2026-10-01' },
      });
    }
  });

  // review141-1 #4: art. 101(4)'s exception, (5)'s exemption, knowledge and
  // means without social support are answered apart.
  test('family reunification renewals started from 2025-10-23 follow art. 101(1), (3)–(5)', () => {
    const compliant = {
      familyRefugeeSponsor: {
        recognised: false,
        assessedOn: adult.simulationDate,
      },
      familyHousing: 'meets' as const,
      familyMeasures: 'completed' as const,
      familyKnowledgeAccepted: true,
      familyMeansWithoutSupport: true,
    };
    const family = {
      residence: resources,
      renewal: {
        ...renewal,
        purpose: 'family-reunification' as const,
        ...compliant,
      },
    };
    const status = (patch: Partial<PtFullRequest['renewal']>) =>
      condition(E, 'E06-FAMILY', {
        ...family,
        renewal: { ...family.renewal, ...patch },
      }).status;
    expect(pathway(E, family).status).toBe('MET');
    expect(status({})).toBe('MET');
    // Art. 101(1)(a) is assessed in addition to general housing.
    const housing = (patch: Partial<PtFullRequest['renewal']>) =>
      condition(E, 'E06-FAMILY-HOUSING', {
        ...family,
        renewal: { ...family.renewal, ...patch },
      });
    const generalOnly = {
      ...family,
      renewal: { ...family.renewal, familyHousing: undefined },
    };
    expect(pathway(E, generalOnly).status).not.toBe('MET');
    expect(condition(E, 'E06-FAMILY-HOUSING', generalOnly).status).toBe(
      'UNKNOWN',
    );
    expect(condition(E, 'E03', generalOnly).status).toBe('MET');
    expect(housing({}).status).toBe('MET');
    expect(housing({ familyHousing: 'not-met' }).status).toBe('NOT_MET');
    const unclear = housing({ familyHousing: 'unclear' });
    expect(unclear.status).toBe('UNKNOWN');
    expect(unclear.pendingDetails).toContain('PD-441');
    expect(
      housing({ familyHousing: 'not-met', familyNotAttributable: true }).status,
    ).toBe('MET');
    // review141-3 #1: the standard presupposes proof of own or rented
    // housing (art. 101(1)(a)).
    const noProof = (accommodation: 'none' | undefined) => ({
      ...family,
      residence: { ...resources, accommodation },
    });
    expect(pathway(E, noProof('none')).status).not.toBe('MET');
    expect(condition(E, 'E06-FAMILY-HOUSING', noProof('none')).status).toBe(
      'NOT_MET',
    );
    expect(condition(E, 'E06-FAMILY-HOUSING', noProof(undefined)).status).toBe(
      'UNKNOWN',
    );
    expect(status({ familyMeasures: 'not-completed' })).toBe('NOT_MET');
    expect(status({ familyMeansWithoutSupport: false })).toBe('NOT_MET');
    expect(status({ familyKnowledgeAccepted: undefined })).toBe('UNKNOWN');
    // A humanitarian exemption covers the measures only.
    expect(status({ familyMeasures: 'exempted' })).toBe('MET');
    expect(
      status({ familyMeasures: 'exempted', familyKnowledgeAccepted: false }),
    ).toBe('NOT_MET');
    // AIMA accepting a cause not attributable to the family lifts the
    // whole requirement.
    expect(
      status({
        familyNotAttributable: true,
        familyMeasures: 'not-completed',
        familyMeansWithoutSupport: false,
      }),
    ).toBe('MET');
    expect(
      condition(E, 'E06-FAMILY', {
        ...family,
        renewal: { ...family.renewal, familyKnowledgeAccepted: undefined },
      }).pendingDetails,
    ).toContain('PD-441');
    const ids = (patch: Partial<PtFullRequest>) =>
      pathway(E, patch).checks.map(({ id }) => id);
    expect(
      ids({ ...family, renewal: { ...family.renewal, filedOn: '2025-10-22' } }),
    ).not.toContain('PT-E06-FAMILY');
    expect(
      ids({ ...family, renewal: { ...family.renewal, filedOn: '2025-10-23' } }),
    ).toContain('PT-E06-FAMILY');
    expect(ids({ residence: resources, renewal })).not.toContain(
      'PT-E06-FAMILY',
    );
    expect(ids({ residence: resources, renewal })).toContain('PT-E03');
    expect(
      ids({ ...family, renewal: { ...family.renewal, filedOn: '2025-10-22' } }),
    ).toContain('PT-E03');
  });

  test.each([
    ['documented', 'MET'],
    ['alternative-proof', 'UNKNOWN'],
    ['none', 'NOT_MET'],
    [undefined, 'UNKNOWN'],
  ] as const)(
    'art. 101(4) leaves general housing %s at %s in ordinary renewal',
    (accommodation, status) => {
      const request: Partial<PtFullRequest> = {
        residence: { ...resources, accommodation },
        renewal: {
          ...renewal,
          purpose: 'family-reunification',
          familyNotAttributable: true,
          familyRefugeeSponsor: {
            recognised: false,
            assessedOn: adult.simulationDate,
          },
        },
      };
      expect(condition(E, 'E03', request)).toMatchObject({
        status,
        sources: [
          expect.objectContaining({
            srcId: 'SRC-123',
            locator: 'art. 78(2)(b), p66',
          }),
          expect.objectContaining({
            srcId: 'SRC-471',
            locator: 'DR 84/2007 art. 63(1)(c)',
          }),
        ],
      });
      statuses(E, request, {
        'E06-FAMILY-HOUSING': 'MET',
        'E06-FAMILY': 'MET',
      });
      expect(pathway(E, request).status).toBe(status);
    },
  );

  test('scheduled AIMA fees use the archived date range only', () => {
    const before = condition(E, 'E07', {
      residence,
      renewal,
      simulationDate: '2026-02-28',
    });
    const start = condition(E, 'E07', {
      residence,
      renewal,
      simulationDate: '2026-03-01',
    });
    const next = condition(E, 'E07', {
      residence,
      renewal,
      simulationDate: '2027-03-01',
    });
    expect(before.status).toBe('UNKNOWN');
    expect(start.status).toBe('MET');
    expect(start.explanation).toContain('EUR 85.80');
    expect(next.status).toBe('UNKNOWN');
  });
});

describe('F · free movement', () => {
  test('other-family permission does not apply to an EU resident relying on their own work', () => {
    const request = {
      freeMovement: {
        ...freeMovement,
        historicalBasisReview: undefined,
        identityAtEntryValid: true,
        residenceBasis: 'worker' as const,
        relationship: 'other-family' as const,
      },
    };
    statuses(F, request, { F01: 'MET', F03: 'MET' });
    expect(pathway(F, request)).toMatchObject({
      status: 'MET',
      earliestDate: '2026-11-23',
    });
  });

  test('ordinary five years, lawful basis, public restrictions, registration and age-specific charges', () => {
    const request = { route: 'eu' as const, freeMovement };
    expect(pathway(F, request).status).toBe('MET');
    expect(pathway(B, request).status).toBe('NOT_APPLICABLE');
    statuses(F, request, {
      F01: 'MET',
      F02: 'MET',
      F03: 'MET',
      F07: 'MET',
      F08: 'MET',
      F09: 'MET',
    });
    expect(condition(F, 'F09', request).explanation).toContain('EUR 15.00');
    statuses(
      F,
      {
        ...request,
        birthDate: '2001-11-23',
        freeMovement: {
          ...freeMovement,
          continuousResidenceFrom: '2021-11-24',
          historicalBasisReview: 'barred',
          documents: 'missing-or-expired',
          publicRestrictions: 'barred',
        },
      },
      {
        F02: 'NOT_MET',
        F03: 'NOT_MET',
        F07: 'UNKNOWN',
        F08: 'NOT_MET',
        F09: 'UNKNOWN',
      },
    );
    statuses(
      F,
      { freeMovement: { ...freeMovement, applicant: 'andorra' } },
      { F01: 'UNKNOWN' },
    );
    const infant = condition(F, 'F09', {
      birthDate: '2025-11-23',
      freeMovement: {
        ...freeMovement,
        feeMode: 'in-person',
        feePaid: undefined,
      },
    });
    expect(infant.status).toBe('MET');
    expect(infant.explanation).toContain('EUR 0.00');
  });

  test('exact six ordinary months, justified twelve months, and loss only beyond two years', () => {
    const trip = (
      returned: string,
      reason: 'ordinary' | 'justified' = 'ordinary',
    ) => ({
      freeMovement: {
        ...freeMovement,
        absences: [
          { departed: '2023-04-01', returned, reason, accepted: true },
        ],
      },
    });
    statuses(F, trip('2023-10-01'), { F02: 'MET' });
    statuses(F, trip('2023-10-02'), { F02: 'NOT_MET' });
    statuses(F, trip('2024-04-01', 'justified'), { F02: 'MET' });
    statuses(F, trip('2024-04-02', 'justified'), { F02: 'NOT_MET' });
    const held = (returned: string) => ({
      freeMovement: {
        ...freeMovement,
        operation: 'retain' as const,
        permanentRightAcquiredOn: '2021-11-23',
        absences: [{ departed: '2022-11-23', returned }],
      },
    });
    statuses(F, held('2024-11-23'), { 'F02-RETENTION': 'MET' });
    statuses(F, held('2024-11-24'), { 'F02-RETENTION': 'NOT_MET' });
  });

  test('short trips within the same year pass when far below the statutory limit', () => {
    statuses(
      F,
      {
        freeMovement,
        trips: [
          { departed: '2023-05-01', returned: '2023-05-15' },
          { departed: '2023-06-01', returned: '2023-06-12' },
        ],
      },
      { F02: 'MET' },
    );
    statuses(
      F,
      {
        freeMovement,
        trips: [
          { departed: '2023-02-01', returned: '2023-06-01' },
          { departed: '2023-07-01', returned: '2023-11-01' },
        ],
      },
      { F02: 'UNKNOWN' },
    );
  });

  const descendant: NonNullable<PtFullRequest['freeMovement']> = {
    ...freeMovement,
    applicant: 'third-country-family',
    sponsorEligible: true,
    relationship: 'descendant',
    relationshipVerified: true,
    dependant: false,
    accompaniesOrJoins: true,
    qualifyingResidenceWithSponsor: true,
  };

  test('a descendant who acquired derived residence before 21 can turn 21 before permanent acquisition', () => {
    const request: Partial<PtFullRequest> = {
      birthDate: '2004-06-01',
      freeMovement: {
        ...descendant,
        continuousResidenceFrom: '2021-01-01',
      },
    };
    statuses(F, request, { F01: 'MET', F02: 'MET', F03: 'MET' });
    expect(pathway(F, request)).toMatchObject({
      status: 'MET',
      earliestDate: '2026-01-01',
    });
    const separateStartDates: Partial<PtFullRequest> = {
      birthDate: '2000-11-23',
      freeMovement: { ...descendant, derivedResidenceFrom: '2021-01-01' },
    };
    statuses(F, separateStartDates, { F01: 'MET', F02: 'MET', F03: 'MET' });
    expect(pathway(F, separateStartDates)).toMatchObject({
      status: 'MET',
      earliestDate: '2026-11-23',
    });
  });

  test.each([
    [true, 'MET', '2026-11-23'],
    [false, 'NOT_MET', undefined],
    [undefined, 'UNKNOWN', undefined],
  ] as const)(
    'a descendant who first joins on the 21st birthday requires dependency, recorded as %s',
    (dependant, status, earliestDate) => {
      const request: Partial<PtFullRequest> = {
        birthDate: '2000-11-23',
        freeMovement: {
          ...descendant,
          dependant,
          historicalBasisReview: undefined,
          residenceBasis: 'family',
          sponsorResidenceBasisEstablished: true,
          identityAtEntryValid: true,
        },
      };
      statuses(F, request, { F01: status, F02: 'MET', F03: status });
      expect(pathway(F, request)).toMatchObject({ status, earliestDate });
    },
  );

  test('family rights can be retained', () => {
    const retained = {
      ...descendant,
      basis: 'retained-family' as const,
      dependant: true,
      retentionEvent: 'death' as const,
      retainedBasis: 'worker' as const,
    };
    statuses(F, { freeMovement: retained }, { F04: 'MET' });
    statuses(
      F,
      { freeMovement: { ...retained, retainedBasis: 'none' } },
      { F04: 'NOT_MET' },
    );
    statuses(
      F,
      {
        freeMovement: {
          ...retained,
          retainedBasis: 'resources-and-insurance',
          sufficientResources: true,
        },
      },
      { F04: 'UNKNOWN' },
    );
  });

  test('past lawful basis checks admission, reciprocal insurance and resources separately', () => {
    const student = {
      ...freeMovement,
      historicalBasisReview: undefined,
      identityAtEntryValid: true,
      residenceBasis: 'student' as const,
      enrolledInRecognizedSchool: true,
      sufficientResources: true,
      healthInsuranceRequired: false,
    };
    statuses(F, { freeMovement: student }, { F03: 'MET' });
    statuses(
      F,
      {
        freeMovement: {
          ...student,
          healthInsuranceRequired: true,
          healthInsuranceCovered: false,
        },
      },
      { F03: 'NOT_MET' },
    );
    statuses(
      F,
      { freeMovement: { ...student, healthInsuranceRequired: undefined } },
      { F03: 'UNKNOWN' },
    );
  });

  test('early workers and co-resident family, including strict old-age residence and disability exception', () => {
    const retirement = {
      ...freeMovement,
      basis: 'early-worker' as const,
      earlyWorker: {
        reason: 'retirement' as const,
        retiredOn: '2026-11-23',
        retirementQualifies: true,
        continuousResidenceFrom: '2023-11-22',
        creditedWorkFrom: '2025-11-23',
        portuguesePartnerException: false,
      },
    };
    statuses(
      F,
      { freeMovement: retirement },
      { F05: 'MET', 'F02-EARLY-CONTINUITY': 'MET' },
    );
    const afterRetirement = {
      freeMovement: retirement,
      simulationDate: '2027-11-23',
    };
    statuses(F, afterRetirement, { F05: 'MET' });
    expect(pathway(F, afterRetirement)).toMatchObject({
      status: 'MET',
      earliestDate: '2026-11-23',
    });
    const missingDate = {
      freeMovement: {
        ...retirement,
        earlyWorker: { ...retirement.earlyWorker, retiredOn: undefined },
      },
    };
    statuses(F, missingDate, { F05: 'UNKNOWN' });
    expect(pathway(F, missingDate)).toMatchObject({
      status: 'UNKNOWN',
      earliestDate: undefined,
    });
    const shortWork = {
      ...afterRetirement,
      freeMovement: {
        ...retirement,
        earlyWorker: {
          ...retirement.earlyWorker,
          creditedWorkFrom: '2025-11-24',
        },
      },
    };
    statuses(F, shortWork, { F05: 'NOT_MET' });
    expect(pathway(F, shortWork)).toMatchObject({
      status: 'NOT_MET',
      earliestDate: undefined,
    });
    statuses(
      F,
      {
        freeMovement: {
          ...retirement,
          expulsionExecuted: true,
          earlyWorker: {
            ...retirement.earlyWorker,
            continuousResidenceFrom: '2023-11-23',
          },
        },
      },
      { F05: 'NOT_MET', 'F02-EARLY-CONTINUITY': 'NOT_MET' },
    );
    statuses(
      F,
      {
        freeMovement: {
          ...retirement,
          earlyWorker: {
            reason: 'permanent-disability',
            ceasedWorkOn: '2026-11-22',
            occupationalBenefit: true,
          },
        },
      },
      { F05: 'MET', 'F02-EARLY-CONTINUITY': 'MET' },
    );
    statuses(
      F,
      {
        birthDate: '1966-11-23',
        freeMovement: {
          ...retirement,
          earlyWorker: {
            ...retirement.earlyWorker,
            selfEmployedWithoutPension: true,
          },
        },
      },
      { F05: 'MET' },
    );
    statuses(
      F,
      {
        birthDate: '1966-11-24',
        simulationDate: '2027-11-23',
        freeMovement: {
          ...retirement,
          earlyWorker: {
            ...retirement.earlyWorker,
            selfEmployedWithoutPension: true,
          },
        },
      },
      { F05: 'NOT_MET' },
    );
    const family = {
      ...freeMovement,
      basis: 'early-family' as const,
      relationship: 'spouse' as const,
      relationshipVerified: true,
      sponsorEligible: true,
      earlyFamily: {
        livedWithWorker: true,
        workerEarlyRight: false,
        workerDiedWhileWorking: true,
        workerResidenceFrom: '2020-01-01',
        deathDate: '2022-01-01',
        occupationalDeath: false,
        survivorLostPortugueseNationality: false,
      },
    };
    statuses(F, { freeMovement: family }, { F01: 'MET', F06: 'MET' });
    expect(pathway(F, { freeMovement: family }).status).toBe('MET');
    const derivative = {
      ...family.earlyFamily,
      livedWithWorker: false,
      residedInPortugalWithWorker: true,
      workerDiedWhileWorking: false,
    };
    for (const [workerEarlyRight, status] of [
      [undefined, 'UNKNOWN'],
      [true, 'MET'],
      [false, 'NOT_MET'],
    ] as const) {
      const request = {
        freeMovement: {
          ...family,
          earlyFamily: { ...derivative, workerEarlyRight },
        },
      };
      statuses(F, request, { F06: status });
      expect(pathway(F, request).status).toBe(status);
    }
    statuses(
      F,
      {
        freeMovement: {
          ...family,
          earlyFamily: {
            ...derivative,
            workerEarlyRight: true,
            residedInPortugalWithWorker: false,
          },
        },
      },
      { F06: 'NOT_MET' },
    );
    expect(
      pathway(F, {
        freeMovement: { ...family, relationshipVerified: undefined },
      }).status,
    ).toBe('UNKNOWN');
    statuses(
      F,
      {
        freeMovement: {
          ...family,
          earlyFamily: {
            ...family.earlyFamily,
            workerResidenceFrom: '2020-01-02',
          },
        },
      },
      { F06: 'NOT_MET' },
    );
  });
});

describe('G · partner nationality', () => {
  test('after three years, above six years or common Portuguese child, and mandatory bars', () => {
    const request = { partner, nationality };
    expect(pathway(G, request).status).toBe('MET');
    statuses(G, request, {
      G01: 'MET',
      'G03-CRIME': 'MET',
      'G03-SECURITY': 'MET',
      'G03-SANCTIONS': 'MET',
      G04: 'MET',
      G05: 'MET',
      G06: 'MET',
      'G06-FEE': 'MET',
    });
    statuses(
      G,
      {
        ...request,
        partner: {
          ...partner,
          relationshipFrom: '2023-11-23',
          documentsReady: false,
        },
        nationality: {
          crime: { review: 'barred' },
          security: 'barred',
          sanctions: 'barred',
        },
      },
      {
        G01: 'NOT_MET',
        'G03-CRIME': 'NOT_MET',
        'G03-SECURITY': 'NOT_MET',
        'G03-SANCTIONS': 'NOT_MET',
        G04: 'UNKNOWN',
        G05: 'UNKNOWN',
        G06: 'NOT_MET',
      },
    );
    statuses(
      G,
      { ...request, partner: { ...partner, relationshipFrom: '2020-11-23' } },
      { G01: 'MET', G04: 'UNKNOWN', G05: 'UNKNOWN' },
    );
    statuses(
      G,
      {
        ...request,
        partner: {
          ...partner,
          relationshipFrom: '2020-11-23',
          commonPortugueseChild: true,
        },
      },
      { G04: 'MET', G05: 'MET' },
    );
    statuses(
      G,
      {
        ...request,
        partner: { ...partner, partnerPortugueseSince: '2024-01-01' },
      },
      { G01: 'UNKNOWN' },
    );
  });

  test('civil partnership needs court recognition; certificate freshness is a document matter', () => {
    const civil = {
      ...partner,
      kind: 'civil-partnership' as const,
      courtRecognition: true,
      partnerStatementDate: '2026-08-23',
    };
    statuses(
      G,
      { partner: civil, nationality },
      { G02: 'MET', 'G06-PARTNER-STATEMENT': 'MET' },
    );
    statuses(
      G,
      {
        partner: {
          ...civil,
          courtRecognition: false,
          partnerStatementDate: '2026-08-22',
        },
        nationality,
      },
      { G02: 'NOT_MET', 'G06-PARTNER-STATEMENT': 'NOT_MET' },
    );
  });

  test('pending earlier declaration can exclude connection opposition at exactly six years, while service is assessed', () => {
    const old = {
      ...partner,
      pendingApplication: '2026-05-18',
      relationshipFrom: '2020-05-18',
      serviceReview: 'barred' as const,
    };
    const request = { partner: old, nationality };
    statuses(G, request, { G04: 'MET', G05: 'NOT_MET' });
    expect(condition(G, 'G04', request).explanation).toContain('1 year(s)');
    statuses(
      G,
      { ...request, partner: { ...old, pendingApplication: '2026-05-19' } },
      { 'G-VERSION': 'UNKNOWN' },
    );
    expect(condition(G, 'G04', { partner, nationality }).explanation).toContain(
      '2 year(s)',
    );
  });
});

test.each([
  {
    kind: 'renewal',
    path: E,
    rule: 'E06-FAMILY',
    generalMeans: 'E02',
    inferred: false,
  },
  {
    kind: 'investment',
    path: D,
    rule: 'D08-FAMILY',
    generalMeans: 'D02',
    inferred: false,
  },
  {
    kind: 'investment',
    path: D,
    rule: 'D08-FAMILY',
    generalMeans: 'D02',
    inferred: true,
  },
] as const)(
  'art. 101(2) exempts housing and means alone in $kind family renewals (inferred ARI: $inferred)',
  ({ kind, path, rule, generalMeans, inferred }) => {
    const evidence = {
      familyHousing: 'not-met',
      familyMeansWithoutSupport: false,
      familyMeasures: 'completed',
      familyKnowledgeAccepted: true,
    } as const;
    const residenceWithoutHousing = {
      ...residence,
      accommodation: 'none',
    } as const;
    const request = (
      answers: Partial<NonNullable<PtFullRequest[typeof kind]>> = {},
    ): Partial<PtFullRequest> => ({
      residence: residenceWithoutHousing,
      ...(kind === 'renewal'
        ? {
            renewal: {
              ...renewal,
              ...evidence,
              purpose: 'family-reunification',
              ...answers,
            },
          }
        : {
            ...(inferred && {
              permits: [{ kind: 'golden-visa' as const, from: '2024-01-23' }],
            }),
            investment: {
              ...investment,
              ...evidence,
              operation: inferred ? undefined : 'renew',
              holder: 'family',
              filedBeforeFamilyRule: false,
              ...answers,
            },
          }),
    });
    const onDate = (recognised: boolean) => ({
      familyRefugeeSponsor: { recognised, assessedOn: adult.simulationDate },
    });

    const old = request();
    const no = request(onDate(false));
    const yes = request(onDate(true));
    for (const id of [rule, rule + '-HOUSING']) {
      expect(condition(path, id, old)).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-441', 'PD-560'],
      });
      const pending = condition(path, id, old).explanation;
      expect(pending).toContain('reference date used by this simulation');
      expect(pending).toContain(adult.simulationDate);
      expect(condition(path, id, no).status).toBe('NOT_MET');
      expect(condition(path, id, yes)).toMatchObject({
        status: 'MET',
        sources: expect.arrayContaining([
          expect.objectContaining({ srcId: 'SRC-688' }),
        ]),
      });
    }
    expect(condition(path, rule + '-HOUSING', yes).applicable).toBe(false);
    expect(condition(path, generalMeans, yes)).toEqual(
      condition(path, generalMeans, no),
    );
    expect(
      condition(
        path,
        rule,
        request({ ...onDate(true), familyMeasures: 'not-completed' }),
      ).status,
    ).toBe('NOT_MET');
    expect(
      condition(
        path,
        rule,
        request({ ...onDate(true), familyKnowledgeAccepted: undefined }),
      ).status,
    ).toBe('UNKNOWN');
    expect(
      condition(
        path,
        rule,
        request({ ...onDate(true), familyKnowledgeAccepted: false }),
      ).status,
    ).toBe('NOT_MET');
    for (const assessedOn of [undefined, '2026-11-22', '2026-11-24'])
      for (const recognised of [true, false])
        statuses(
          path,
          request({ familyRefugeeSponsor: { recognised, assessedOn } }),
          { [rule]: 'UNKNOWN', [rule + '-HOUSING']: 'UNKNOWN' },
        );
  },
);

// Task 252: DL 234/2026 (SRC-820) amends the nationality regulation from
// 2027-01-01. Applications under the earlier law keep the earlier regulation
// (art. 10); every other application is assessed under the amended one.
describe('DL 234/2026 · the amended nationality regulation', () => {
  const before = '2026-12-31';
  const from = '2027-01-01';
  const cites = (sources: { srcId: string }[]) =>
    sources.map(({ srcId }) => srcId);

  test('the tests and the declaration change on 2027-01-01 and are announced before', () => {
    const answered = {
      nationality: {
        ...nationality,
        newLanguageAccepted: undefined,
        cultureAccepted: false,
        civicsAccepted: false,
      },
    };
    statuses(
      A,
      { ...answered, simulationDate: before },
      {
        A03: 'UNKNOWN',
        A04: 'NOT_MET',
        A05: 'NOT_MET',
        A06: 'MET',
        A10: 'UNKNOWN',
        'A11-EXAM-FEE': 'UNKNOWN',
      },
    );
    // CIPLE stays on the list in art. 25(2). The tests cannot be sat before
    // their order is published, and a declaration must be read aloud.
    statuses(
      A,
      { ...answered, simulationDate: from },
      {
        A03: 'MET',
        A04: 'UNKNOWN',
        A05: 'UNKNOWN',
        A06: 'UNKNOWN',
        A10: 'UNKNOWN',
        'A11-EXAM-FEE': 'UNKNOWN',
      },
    );
    for (const locale of ['zh-CN', 'en'] as const) {
      const announced = locale === 'en' ? `From ${from}` : `自 ${from} 起`;
      const pending =
        locale === 'en' ? 'not rejected outright' : '不会直接驳回';
      for (const [rule, pd] of [
        ['A04', 'PD-380'],
        ['A05', 'PD-380'],
        ['A06', 'PD-381'],
      ] as const) {
        const request = { nationality: { declaration: 'willing' as const } };
        for (const simulationDate of [before, from]) {
          const check = condition(A, rule, {
            ...request,
            locale,
            simulationDate,
          });
          expect(check.status).toBe('UNKNOWN');
          expect(check.pendingDetails).toEqual([pd]);
          expect(check.explanation).toContain(pending);
          expect(check.explanation).toContain(
            locale === 'en'
              ? 'DL 234/2026, article 11'
              : 'DL 234/2026 第 11 条',
          );
          // Before the start the explanation stays and the change follows it.
          expect(check.explanation.indexOf(announced)).toBe(
            simulationDate === from
              ? -1
              : locale === 'en'
                ? `Pending: evidence or an authority finding for “${check.title}” is missing. `
                    .length
                : `待确认：缺少「${check.title}」所需资料或主管机关结论。`
                    .length,
          );
          expect(check.sources).toContainEqual(
            expect.objectContaining({
              srcId: 'SRC-820',
              locator: expect.stringContaining('DL 234/2026 arts. 10–12'),
            }),
          );
        }
      }
    }
  });

  test('applications pending under the earlier law are assessed as before', () => {
    const request = {
      pendingApplication: '2026-05-18',
      nationality: {
        ...nationality,
        cultureAccepted: false,
        meansSources: ['solidarity-benefit' as const],
        means: { incomeBeforeFilingEur: 0 },
      },
      partner: {
        ...partner,
        pendingApplication: '2026-05-18',
        connectionReview: 'clear' as const,
        serviceReview: 'clear' as const,
      },
    };
    for (const id of [A, G]) {
      const sides = [before, from].map((simulationDate) =>
        pathway(id, { ...request, simulationDate }),
      );
      expect(sides[0].status).toBe('MET');
      expect(sides[1]).toEqual({ ...sides[0], earliestDate: from });
      for (const check of sides[1].checks)
        expect(cites(check.sources), check.id).not.toContain('SRC-820');
      expect(sides[1].assumptions.join()).not.toContain('PD-670');
    }
    // Filed on the first day of the current law: which law applies is open.
    statuses(
      A,
      { pendingApplication: '2026-05-19', simulationDate: from },
      { 'A-VERSION': 'UNKNOWN' },
    );
  });

  test('a current-law application still pending on 2027-01-01 moves to the amended regulation', () => {
    const request = {
      pendingApplication: '2026-10-01',
      nationality: { ...nationality, newLanguageAccepted: undefined },
      partner: { ...partner, pendingApplication: '2026-10-01' },
    };
    statuses(
      A,
      { ...request, simulationDate: before },
      { A03: 'UNKNOWN', A06: 'MET' },
    );
    statuses(G, { ...request, simulationDate: before }, { G01: 'MET' });
    const after = { ...request, simulationDate: from };
    statuses(A, after, { A03: 'MET', A06: 'UNKNOWN' });
    statuses(G, after, { G01: 'UNKNOWN' });
    // The twelve months run back from the filing date.
    expect(condition(A, 'A10', after).explanation).toContain(
      '2025-10-01 to 2026-10-01',
    );
    for (const id of [A, G]) {
      const reading = pathway(id, after);
      expect(reading.assumptions.at(-1)).toContain('PD-670');
      expect(reading.pendingDetails).toContain('PD-670');
      for (const patch of [
        { ...request, simulationDate: before },
        { simulationDate: from },
      ]) {
        const other = pathway(id, patch);
        expect(other.assumptions.join()).not.toContain('PD-670');
        expect(other.pendingDetails).not.toContain('PD-670');
      }
    }
  });

  test('nationals of Portuguese-speaking countries are presumed to know Portuguese', () => {
    const language = (
      route: 'cplp' | 'other',
      patch: PtFullRequest['nationality'] = {},
    ) =>
      condition(A, 'A03', { route, simulationDate: from, nationality: patch });
    const presumed = language('cplp');
    expect(presumed.status).toBe('MET');
    expect(presumed.explanation).toContain('article 6(10)');
    expect(presumed.explanation).toContain('article 25(11)–(14)');
    expect(presumed.explanation).toContain('at most 30 days');
    expect(presumed.explanation).toContain('an accent');
    expect(
      language('other', { officialPortugueseCountryNational: true }).status,
    ).toBe('MET');
    // Birth in such a country no longer matters, only nationality.
    expect(
      language('other', { bornInOfficialPortugueseCountry: true }).status,
    ).toBe('UNKNOWN');
    // Once the registry finds the presumption fails, the usual evidence counts.
    const disputed = { languagePresumptionDisputed: true };
    expect(language('cplp', disputed).status).toBe('UNKNOWN');
    expect(language('cplp', disputed).explanation).toContain('at most 30 days');
    expect(
      language('cplp', { ...disputed, language: { kind: 'ciple' } }).status,
    ).toBe('MET');
  });

  test.each<[PtLanguageEvidence, string]>([
    [{ kind: 'ciple' }, 'MET'],
    [{ kind: 'recognized-ple-test', recognized: true }, 'MET'],
    [{ kind: 'pla', recognized: true, level: 'A2' }, 'MET'],
    [{ kind: 'pla', recognized: true, level: 'A1' }, 'NOT_MET'],
    [
      { kind: 'portuguese-school', recognized: true, schoolYears: 1 },
      'NOT_MET',
    ],
    [{ kind: 'dual-certificate', recognized: true, courseHours: 100 }, 'MET'],
    [{ kind: 'foreign-portuguese-school', recognized: true }, 'MET'],
    [{ kind: 'pan' }, 'UNKNOWN'],
    [{ kind: 'other' }, 'UNKNOWN'],
    [{ kind: 'none' }, 'NOT_MET'],
    [{ kind: 'none', accommodationRequested: true }, 'UNKNOWN'],
  ])('language evidence %o from 2027-01-01: %s', (language, status) => {
    const check = condition(A, 'A03', {
      simulationDate: from,
      nationality: { language },
    });
    expect(check.status).toBe(status);
    if (language.kind === 'pan')
      expect(check.explanation).toContain('whether PaN certificates count');
    if (language.accommodationRequested)
      expect(check.explanation).toContain('aged 60 or over');
    // A finding that Portuguese is accepted decides. Without one the listed
    // evidence does, where before the start "not yet" failed the requirement.
    const answered = (simulationDate: string, newLanguageAccepted: boolean) =>
      condition(A, 'A03', {
        simulationDate,
        nationality: { language, newLanguageAccepted },
      });
    expect(answered(from, true).status).toBe('MET');
    expect(answered(from, false)).toEqual(check);
    expect(answered(before, false).status).toBe('NOT_MET');
  });

  const single = {
    region: 'mainland',
    otherAdults: 0,
    dependantChildren: 0,
  } as const;
  test.each([
    // 800.70 a month is exactly 9,608.40 over twelve months, to the cent.
    [
      'at the standard',
      { incomeBeforeFilingEur: 9608.4, monthlyStandardEur: 800.7 },
      ['employment'],
      true,
      'MET',
      'Documented income in the 12 months before filing',
    ],
    // 818.80 a month is 9,825.60 over twelve months.
    [
      'below it with earnings only',
      { incomeBeforeFilingEur: 9825.59, monthlyStandardEur: 818.8 },
      ['employment'],
      true,
      'NOT_MET',
      'The income entered is below the standard',
    ],
    [
      'below it with savings',
      { incomeBeforeFilingEur: 9825.59, monthlyStandardEur: 818.8 },
      ['employment', 'savings'],
      true,
      'UNKNOWN',
      'The income entered is below the standard',
    ],
    [
      'below it with sources unanswered',
      { incomeBeforeFilingEur: 9825.59, monthlyStandardEur: 818.8 },
      undefined,
      true,
      'UNKNOWN',
      'The income entered is below the standard',
    ],
    [
      'benefits only, which do not count',
      { incomeBeforeFilingEur: 0 },
      ['solidarity-benefit'],
      true,
      'NOT_MET',
      'The income entered is below the standard',
    ],
    [
      'benefits only with no amount',
      undefined,
      ['solidarity-benefit'],
      true,
      'UNKNOWN',
      'None of the income sources you chose counts',
    ],
    [
      'an amount from benefits and support from others only',
      { incomeBeforeFilingEur: 20000, monthlyStandardEur: 818.8 },
      ['solidarity-benefit', 'support'],
      true,
      'UNKNOWN',
      'None of the income sources you chose counts',
    ],
    [
      'earnings beside a benefit left out of the amount',
      { incomeBeforeFilingEur: 20000, monthlyStandardEur: 818.8 },
      ['employment', 'solidarity-benefit'],
      true,
      'MET',
      'Documented income in the 12 months before filing',
    ],
    [
      'no amount',
      undefined,
      ['employment'],
      true,
      'UNKNOWN',
      'Enter your income before filing.',
    ],
    [
      'no documents',
      { incomeBeforeFilingEur: 20000, monthlyStandardEur: 818.8 },
      ['employment'],
      false,
      'NOT_MET',
      'Income must be documented.',
    ],
    [
      'documents unanswered',
      { incomeBeforeFilingEur: 20000, monthlyStandardEur: 818.8 },
      ['employment'],
      undefined,
      'UNKNOWN',
      'Confirm whether the income is documented.',
    ],
    [
      'no standard for the filing year',
      { ...single, incomeBeforeFilingEur: 20000 },
      ['employment'],
      true,
      'UNKNOWN',
      'Enter the monthly means standard',
    ],
    [
      'zero as the standard',
      { incomeBeforeFilingEur: 20000, monthlyStandardEur: 0 },
      ['employment'],
      true,
      'UNKNOWN',
      'Enter the monthly means standard',
    ],
  ] satisfies [
    string,
    NonNullable<PtFullRequest['nationality']>['means'],
    NonNullable<PtFullRequest['nationality']>['meansSources'],
    boolean | undefined,
    string,
    string,
  ][])(
    'means over the last twelve months: %s',
    (_name, means, meansSources, meansEvidenceAvailable, status, lead) => {
      const request = {
        nationality: { means, meansSources, meansEvidenceAvailable },
      };
      const check = condition(A, 'A10', { ...request, simulationDate: from });
      expect(check.status).toBe(status);
      expect(check.pendingDetails).toEqual(
        status === 'UNKNOWN' ? ['PD-383', 'PD-385'] : undefined,
      );
      expect(check.explanation.startsWith(lead)).toBe(true);
      expect(check.explanation).toContain('2026-01-01 to 2027-01-01');
      expect(check.explanation).toContain('unemployment');
      // Nothing is decided before the amended regulation starts.
      expect(
        condition(A, 'A10', { ...request, simulationDate: before }),
      ).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-383'] });
    },
  );

  test('the household reference decides only where that year’s wage is known', () => {
    const means = (
      incomeBeforeFilingEur: number,
      patch: Partial<PtFullRequest> = {},
    ) =>
      condition(A, 'A10', {
        simulationDate: '2027-02-01',
        nationality: {
          meansSources: ['employment'],
          meansEvidenceAvailable: true,
          means: { ...single, incomeBeforeFilingEur },
        },
        ...patch,
      });
    // Filed in 2026: 920 a month, 11,040 over twelve months before deductions.
    const filed = { pendingApplication: '2026-12-31' };
    expect(means(11040, filed).status).toBe('MET');
    expect(means(11039.99, filed).status).toBe('UNKNOWN');
    // Filed in 2027 the 2026 wage is shown as a reference only.
    const later = means(11040);
    expect(later.status).toBe('UNKNOWN');
    expect(later.explanation).toContain('EUR 11040.00');
    expect(later.explanation).toContain('EUR 9825.60');
    expect(later.explanation).toContain('Enter the monthly means standard');
    // The residence answers fill in the household, not the income.
    const shared = means(20000, {
      ...filed,
      residence: { means: { ...single, otherAdults: 1 } },
      nationality: {
        meansEvidenceAvailable: true,
        means: { incomeBeforeFilingEur: 20000 },
      },
    });
    expect(shared.status).toBe('MET');
    expect(shared.explanation).toContain('EUR 1380.00');
  });

  test('a marriage must be registered in Portugal and a union recognised by a final decision', () => {
    const union = {
      ...partner,
      kind: 'civil-partnership' as const,
      courtRecognition: true,
      partnerStatementDate: '2026-11-01',
    };
    for (const [rule, evidence, answer] of [
      ['G01', partner, 'marriageRegistered'],
      ['G02', union, 'courtDecisionFinal'],
    ] as const) {
      const assessed = (simulationDate: string, value?: boolean) =>
        condition(G, rule, {
          simulationDate,
          partner: { ...evidence, [answer]: value },
        });
      for (const value of [undefined, true, false])
        expect(assessed(before, value).status).toBe('MET');
      expect(assessed(from).status).toBe('UNKNOWN');
      expect(assessed(from, true).status).toBe('MET');
      expect(assessed(from, false).status).toBe('NOT_MET');
      expect(assessed(before).explanation).toContain(`From ${from}`);
    }
    // A waiting period counts only with the registration in place.
    const waiting = (marriageRegistered?: boolean) =>
      pathway(G, {
        simulationDate: from,
        nationality,
        partner: {
          ...partner,
          relationshipFrom: '2024-06-01',
          commonPortugueseChild: true,
          marriageRegistered,
        },
      });
    expect(waiting(true)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2027-06-02',
    });
    expect(waiting().status).toBe('NOT_MET');
    expect(
      condition(G, 'G06-PARTNER-STATEMENT', {
        simulationDate: '2027-02-02',
        partner: union,
      }),
    ).toMatchObject({
      status: 'NOT_MET',
      sources: expect.arrayContaining([
        expect.objectContaining({ srcId: 'SRC-820' }),
      ]),
    });
  });

  test('a declaration is made on the day the Central Registry receives it (task 273)', () => {
    const cited = (rule: 'G01' | 'G02', simulationDate: string) => {
      const { explanation, sources } = condition(G, rule, {
        simulationDate,
        partner: {
          ...partner,
          kind: rule === 'G01' ? 'marriage' : 'civil-partnership',
        },
      });
      expect(explanation).toContain('receives it');
      return sources.map(({ srcId, locator }) => `${srcId} ${locator}`);
    };
    const [republished, amended] = [
      'SRC-470 art. 32(3), p45',
      'SRC-820 RNP art. 32(4), p15',
    ];
    for (const rule of ['G01', 'G02'] as const) {
      expect(cited(rule, before)).toContain(republished);
      expect(cited(rule, from)).toContain(amended);
    }
  });

  test('the note on a serious conviction keeps its sentences apart', () => {
    const { explanation } = condition(A, 'A07', {
      simulationDate: from,
      nationality: {
        ...nationality,
        crime: { record: 'conviction', years: 4 },
      },
    });
    expect(explanation).toContain('can be challenged. Above the threshold');
  });

  test('effective links follow the listed criteria, with the exception kept', () => {
    const links = (commonPortugueseChild: boolean) =>
      condition(G, 'G04', {
        simulationDate: from,
        partner: {
          ...partner,
          relationshipFrom: '2023-06-01',
          commonPortugueseChild,
        },
      });
    expect(links(true).status).toBe('MET');
    expect(links(false)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-399'],
    });
    expect(links(false).explanation).toContain('article 56(2)(a)');
    expect(links(false).explanation).toContain('not rejected outright');
  });

  test('a declaration counts once read aloud, or when excused', () => {
    const declared = (patch: PtFullRequest['nationality']) =>
      condition(A, 'A06', { simulationDate: from, nationality: patch });
    const completed = { declaration: 'completed' as const };
    // Signed under the earlier question: the new one is still to be answered.
    const ask = /^Please answer .* read aloud in person\. /;
    expect(declared(completed).explanation).toMatch(ask);
    expect(declared(completed).status).toBe('UNKNOWN');
    const unread = declared({ ...completed, declarationReadAloud: false });
    expect(unread.explanation).not.toMatch(ask);
    expect(unread.explanation).toContain('read aloud');
    expect(unread.status).toBe('UNKNOWN');
    expect(declared({ ...completed, declarationReadAloud: true }).status).toBe(
      'MET',
    );
    expect(declared({ declaration: 'refused' }).status).toBe('NOT_MET');
  });

  test('stateless status needs the AIMA decision or a convention, and minors are exempt from the knowledge tests', () => {
    const stateless = (
      birthDate: string,
      patch: Partial<PtFullRequest> = {},
    ): Partial<PtFullRequest> => ({
      route: 'stateless',
      simulationDate: from,
      birthDate,
      ...patch,
      nationality: {
        statelessRecognized: true,
        statelessRecognitionBasis: 'lei-47-2026',
        ...patch.nationality,
      },
    });
    const ids = (patch: Partial<PtFullRequest>) =>
      pathway(A, patch)
        .checks.map(({ id }) => id)
        .filter((id) => /^PT-A(0[3-9]|10|11-EXAM-FEE|-STATELESS)$/.test(id));
    const knowledge = ['PT-A03', 'PT-A04', 'PT-A05', 'PT-A06'];
    const conduct = ['PT-A07', 'PT-A08', 'PT-A09'];
    expect(ids(stateless('2009-01-01'))).toEqual([
      'PT-A-STATELESS',
      ...knowledge,
      ...conduct,
      'PT-A11-EXAM-FEE',
    ]);
    // Aged 16 or 17 on the filing date.
    for (const birthDate of ['2009-01-02', '2011-01-01'])
      expect(ids(stateless(birthDate))).toEqual(['PT-A-STATELESS', ...conduct]);
    const child = stateless('2011-01-02');
    expect(ids(child)).toEqual(['PT-A-STATELESS']);
    expect(pathway(A, child).status).toBe('MET');
    // Other minors are waiting for adulthood, with every requirement listed.
    expect(ids({ simulationDate: from, birthDate: '2009-01-02' })).toEqual([
      ...knowledge,
      ...conduct,
      'PT-A10',
      'PT-A11-EXAM-FEE',
    ]);
    // Before 2027-01-01 the statute alone sets no exemption for minors.
    expect(ids({ ...child, simulationDate: before })).toEqual([
      'PT-A-STATELESS',
      ...knowledge,
      ...conduct,
      'PT-A11-EXAM-FEE',
    ]);
    // Recognised otherwise and filed before the Lei 47/2026 procedure.
    const other = stateless('1990-01-01', {
      pendingApplication: '2026-08-31',
      nationality: { statelessRecognitionBasis: 'other' },
    });
    statuses(A, { ...other, simulationDate: before }, { 'A-STATELESS': 'MET' });
    statuses(A, other, { 'A-STATELESS': 'UNKNOWN', 'A11-FEE': 'UNKNOWN' });
    expect(condition(A, 'A-STATELESS', other).explanation).toContain(
      'article 36(1)',
    );
  });

  test('both languages state the same figures under the amended regulation', () => {
    const request: Partial<PtFullRequest> = {
      simulationDate: '2027-02-01',
      nationality: {
        ...nationality,
        language: { kind: 'none', accommodationRequested: true },
        newLanguageAccepted: undefined,
        crime: { record: 'conviction', years: 4 },
        meansSources: ['employment'],
        meansEvidenceAvailable: true,
        means: {
          ...single,
          incomeBeforeFilingEur: 9000,
          monthlyStandardEur: 850,
        },
      },
      partner: { ...partner, pendingApplication: '2026-10-01' },
    };
    for (const patch of [
      request,
      { ...request, simulationDate: before },
      { ...request, route: 'cplp' as const },
      { ...request, route: 'stateless' as const, birthDate: '2010-06-01' },
      {
        ...request,
        nationality: {
          language: { kind: 'pan' as const },
          means: { incomeBeforeFilingEur: 9000 },
        },
      },
    ]) {
      const en = result(patch);
      const zh = result({ ...patch, locale: 'zh-CN' });
      expectSameFigures(zh, en);
      for (const [i, path] of en.columns[0].pathways.entries())
        path.checks.forEach((check, j) =>
          expect(
            zh.columns[0].pathways[i].checks[j].explanation,
            check.id,
          ).not.toBe(check.explanation),
        );
    }
  });
});

// Task 252: the nationality law asks for its requirements "no momento do
// pedido" (art. 6(1)), so waiting for the decision adds no residence.
test('a filed application is judged on the years it was made with', () => {
  const filed = (
    pendingApplication: string,
    patch: Partial<PtFullRequest> = {},
  ): Partial<PtFullRequest> => ({
    route: 'cplp',
    simulationDate: '2027-01-05',
    permits: [{ kind: 'temporary', from: '2019-12-01' }],
    nationality,
    pendingApplication,
    ...patch,
  });
  // Seven years are complete on 2026-12-02.
  const early = filed('2026-10-01');
  statuses(A, early, { A02: 'NOT_MET', 'A02-CURRENT-ALTERNATIVE': 'MET' });
  expect(pathway(A, early).status).toBe('NOT_MET');
  expect(condition(A, 'A02', early).explanation).toMatch(
    /^The application was made on 2026-10-01 .* you did not have 7 years of legal residence when you applied, and the time since then does not count\. /,
  );
  const inTime = pathway(A, filed('2026-12-02'));
  expect(inTime.checks.map(({ id }) => id)).not.toContain(
    'PT-A02-CURRENT-ALTERNATIVE',
  );
  expect(inTime.checks[0]).toMatchObject({ id: 'PT-A02', status: 'MET' });
  expect(inTime.status).toBe('UNKNOWN');
  // The relationship is counted the same way, up to the declaration.
  const declared = (pendingApplication: string) =>
    condition(G, 'G01', {
      simulationDate: '2027-01-05',
      partner: {
        ...partner,
        relationshipFrom: '2023-12-01',
        marriageRegistered: true,
        pendingApplication,
      },
    }).status;
  expect(declared('2026-12-01')).toBe('NOT_MET');
  expect(declared('2026-12-02')).toBe('MET');
  for (const patch of [
    early,
    filed('2026-12-02'),
    filed('2026-12-01', {
      route: 'stateless',
      permits: [{ kind: 'temporary', from: '2022-12-01' }],
    }),
    filed('2026-10-01', { route: 'eu' }),
    filed('2026-12-02', {
      trips: [{ departed: '2025-01-01', returned: '2025-02-01' }],
    }),
  ])
    expectSameFigures(result({ ...patch, locale: 'zh-CN' }), result(patch));
});
