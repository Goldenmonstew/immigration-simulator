import { newZealandFull2026_11 } from '@uk-immigration/policy-data/new-zealand';
import { describe, expect, it } from 'vitest';
import { evaluateNewZealandFull } from '../src/new-zealand-full';
import type { NzFamilyAnswers } from '../src/new-zealand-family';
import type { CountryPathway } from '../src/country-result';
import { addDays, addYears } from '../src/dates';

type Request = Parameters<typeof evaluateNewZealandFull>[0];
const common: Request['common'] = {
  identityDocuments: true,
  requiredFeePaid: true,
  health: 'clear',
  character: 'clear',
  familyOmission: false,
  evidence: {
    medical: { issued: '2026-11-01', limited: false },
    xray: { issued: '2026-11-01' },
    policeCountriesComplete: true,
    police: [{ issued: '2026-11-01' }],
  },
  residenceFiling: {
    filingFromOverseas: false,
    currentVisa: 'work',
    statutoryBar: 'none',
    hasOmittedRelationshipVisaDependant: false,
    atImmigrationControlArea: false,
    dependentChildrenUnlawfullyInNz: [],
  },
  dependants: [],
};
const partnerCommon = {
  ...common,
  evidence: {
    ...common.evidence,
    medical: { issued: '2026-11-01', limited: true },
  },
};
function run(id: string, family: NzFamilyAnswers, r: Partial<Request> = {}) {
  const result = evaluateNewZealandFull({
    simulationDate: '2026-11-23',
    dateOfBirth: '1971-11-23',
    common: id === 'NZ-P7' ? partnerCommon : common,
    family,
    ...r,
  });
  return result.columns[0].pathways.find((p) => p.id === id)!;
}
function expectDecision(
  pathway: CountryPathway,
  id: string,
  checkStatus: 'MET' | 'NOT_MET' | 'UNKNOWN',
  pathwayStatus = checkStatus,
) {
  expect(pathway.checks.find((c) => c.id === id)?.status).toBe(checkStatus);
  expect(pathway.status).toBe(pathwayStatus);
  expect(pathway.earliestDate).toBe(
    pathwayStatus === 'MET' ? '2026-11-23' : undefined,
  );
}
function check(id: string, family: NzFamilyAnswers, r: Partial<Request> = {}) {
  return run(id.split('-').slice(0, 2).join('-'), family, r).checks.find(
    (c) => c.id === id,
  )!;
}
const partner: NonNullable<NzFamilyAnswers['partner']> = {
  partnerAge: 30,
  monthsTogetherAfterBothAdult: 12,
  metInPerson: true,
  eligibleRelationshipFormAndKinship: true,
  genuineStableEvidence: 'accepted',
  separation: 'none',
  earlierNonDeclaration: 'none',
  sponsorStatus: 'resident',
  timesActedAsPartner: 1,
  lastActedAsPartner: '2021-11-23',
  sponsorFreeOfDeportationLiabilityAndS4Bar: true,
  sponsorCharacter: 'accepted',
  sponsorPoliceCertificates: 'provided',
};
const directPartner: NonNullable<NzFamilyAnswers['partner']> = {
  ...partner,
  goal: 'direct-prv',
  sponsorStatus: 'citizen',
  monthsTogetherAfterBothAdult: 60,
  citizenOffshore: false,
  citizenLastReturn: '2026-08-23',
  citizenNzMonthsPerYear: [2, 2, 2, 2, 2],
};
const sponsor = {
  age: 30,
  notDependentChild: true,
  currentUnconditionalCitizenOrResident: true,
  yearsAsCitizenOrResident: 3,
  normallyResidentInNz: true,
  nzDaysInEachPriorYear: [184, 184, 184],
  meetsOtherR4Conditions: true,
  acceptsSupportUndertaking: true,
};
const parent: NonNullable<NzFamilyAnswers['parent']> = {
  relationship: 'parent',
  children: [],
  eoi: 'invited',
  invitationDate: '2026-11-02',
  selectionDate: '2026-11-01',
  scheme: 'child',
  sponsors: [sponsor],
  parentsSponsored: 1,
  incomePeriods: [
    { from: '2024-05-01', irdIncomePerSponsor: [104707.2] },
    { from: '2025-05-01', irdIncomePerSponsor: [109200] },
  ],
  applicantEnglish: { method: 'esol-paid' },
  includesPartner: false,
  parentBoost: 'never-held',
};
const investor: NonNullable<
  NonNullable<NzFamilyAnswers['investment']>['active']
> = {
  category: 'growth',
  nominatedFunds: 5000000,
  totalInvested: 5000000,
  qualifyingInvestments: 'accepted',
  qualifyingPhilanthropy: 1000000,
  cleanFundsAndTransfer: 'accepted',
  fitAndProper: 'accepted',
  approvalInPrinciple: '2026-01-05',
  allInvestmentsCompleted: '2026-07-05',
  extensionGranted: false,
  transferEvidenceFiled: '2026-10-05',
  currentContactDetailsProvided: true,
};
const business: NonNullable<
  NonNullable<NzFamilyAnswers['investment']>['business']
> = {
  stage: 'work',
  workApplicationEvidenceComplete: true,
  workApplicationAge: 55,
  workApplicationDate: '2026-11-23',
  principalEnglish: {
    method: 'test',
    type: 'ielts',
    overall: 5,
    date: '2024-11-23',
    atTestCentre: true,
  },
  cleanBankruptcyYears: 5,
  fitAndProper: 'accepted',
  unacceptableRisk: 'none',
  reserveFunds: 500000,
  experience: [
    {
      role: 'owner',
      years: 6,
      weeklyHours: 15,
      fullTimeEmployees: 0,
      revenue: 1000000,
    },
  ],
  targetAndDueDiligence: 'accepted',
  capitalAndOperatingPlan: true,
  holdsBusinessInvestorWorkVisa: true,
  acquisitionExcludingRealEstate: 2000000,
  activeOwnershipMonths: 12,
  annualNzDays: [184],
  retainedOwnershipAndSameApprovedBusiness: true,
  solventRegisteredAndCompliant: 'accepted',
  currentFte: 5,
  additionalNzFte: 1,
  additionalJobMonths: 12,
};
const religious: NonNullable<NzFamilyAnswers['religious']> = {
  inNz: true,
  holdsQualifyingWorkVisa: true,
  compliantVisaYears: 3,
  qualifyingTrainingOrWorkYears: 5,
  eligibleSponsorAndLongTermNeed: 'accepted',
  sponsorshipUndertaking: true,
  qualifyingReligiousDutiesAndOffer: true,
  offerYears: 5,
  welfareSinceWorkVisa: 'none',
  principalEnglish: {
    method: 'test',
    type: 'ielts',
    overall: 5,
    date: '2024-11-23',
    atTestCentre: true,
  },
};

describe('family, investor and religious residence lodgement', () => {
  const cases: [string, string, NzFamilyAnswers, string?][] = [
    ['partner', 'NZ-P7', { partner }],
    ['partner direct permanent residence', 'NZ-P7', { partner: directPartner }],
    ['parent', 'NZ-P8', { parent }],
    [
      'Active Investor Plus',
      'NZ-P9',
      { investment: { route: 'active', active: investor } },
    ],
    [
      'Business Investor residence',
      'NZ-P9',
      {
        investment: {
          route: 'business',
          business: { ...business, stage: 'residence' },
        },
      },
      'NZ-P9-3',
    ],
    ['religious worker', 'NZ-P10', { religious }, 'NZ-P10-1'],
  ];

  it.each(cases)(
    '%s compares the same application onshore and offshore',
    (_name, pathId, family, offshoreFailure) => {
      const facts = pathId === 'NZ-P7' ? partnerCommon : common;
      const workVisa = family.religious
        ? 'religious-work'
        : family.investment?.route === 'business'
          ? 'business-investor-work'
          : 'work';
      for (const [filingFromOverseas, currentVisa] of [
        [false, workVisa],
        [false, 'interim-work-renewal'],
        [true, 'none'],
      ] as const) {
        const path = run(pathId, family, {
          common: {
            ...facts,
            residenceFiling: {
              ...facts.residenceFiling,
              filingFromOverseas,
              currentVisa,
            },
          },
        });
        const filingStatus =
          currentVisa === 'interim-work-renewal' ? 'NOT_MET' : 'MET';
        expectDecision(
          path,
          'NZ-RESIDENCE-FILING',
          filingStatus,
          filingFromOverseas && offshoreFailure ? 'NOT_MET' : filingStatus,
        );
        if (filingFromOverseas && offshoreFailure)
          expect(
            path.checks.find((c) => c.id === offshoreFailure)?.status,
          ).toBe('NOT_MET');
      }
    },
  );

  it.each([
    [undefined, 'UNKNOWN'],
    [false, 'NOT_MET'],
    [true, 'MET'],
  ] as const)(
    'checks the required work visa subtype for a generic work visa (%s)',
    (held, status) => {
      expectDecision(
        run('NZ-P10', {
          religious: { ...religious, holdsQualifyingWorkVisa: held },
        }),
        'NZ-P10-1',
        status,
      );
      expectDecision(
        run('NZ-P9', {
          investment: {
            route: 'business',
            business: {
              ...business,
              stage: 'residence',
              holdsBusinessInvestorWorkVisa: held,
            },
          },
        }),
        'NZ-P9-3',
        status,
      );
    },
  );

  it('reads the existing Green List filing facts when evaluating a partnership application', () => {
    const path = run(
      'NZ-P7',
      { partner },
      {
        common: {
          ...partnerCommon,
          residenceFiling: {
            ...partnerCommon.residenceFiling,
            currentVisa: undefined,
            filingFromOverseas: undefined,
          },
        },
        skilled: {
          green: {
            tier: 'straight',
            filingFromOverseas: false,
            currentVisa: 'interim-work-renewal',
          },
        },
      },
    );
    expectDecision(path, 'NZ-RESIDENCE-FILING', 'NOT_MET');
  });
});

describe('non-test English evidence', () => {
  const alternative = { method: 'accepted-alternative' } as const;
  const cases: [string, string, NzFamilyAnswers][] = [
    [
      'NZ-P8',
      'NZ-P8-3',
      { parent: { ...parent, applicantEnglish: alternative } },
    ],
    [
      'NZ-P9',
      'NZ-P9-3-WORK',
      {
        investment: {
          route: 'business',
          business: { ...business, principalEnglish: alternative },
        },
      },
    ],
    [
      'NZ-P10',
      'NZ-P10-1-ENGLISH',
      { religious: { ...religious, principalEnglish: alternative } },
    ],
  ];
  it.each(cases)(
    '%s checks whether INZ specifically requested a test',
    (path, id, family) => {
      for (const [testSpecificallyRequested, status] of [
        [undefined, 'UNKNOWN'],
        [true, 'NOT_MET'],
        [false, 'MET'],
      ] as const) {
        expectDecision(
          run(path, family, {
            common: { ...common, testSpecificallyRequested },
          }),
          id,
          status,
        );
      }
    },
  );
});

describe('F2 partnership', () => {
  it.each([
    [false, false, 'NOT_MET'],
    [false, undefined, 'UNKNOWN'],
    [false, true, 'MET'],
    [true, true, 'NOT_MET'],
    [true, false, 'MET'],
    [undefined, true, 'UNKNOWN'],
  ] as const)(
    'checks the medical form for omission=%s, limited=%s',
    (familyOmission, limited, status) => {
      const p = run(
        'NZ-P7',
        { partner: { ...partner, earlierCategoryRequiredEnglish: false } },
        {
          common: {
            ...partnerCommon,
            familyOmission,
            evidence: {
              ...partnerCommon.evidence,
              medical: { issued: '2026-11-01', limited },
            },
          },
        },
      );
      expectDecision(p, 'NZ-C1-EVIDENCE', status);
    },
  );
  it.each([
    ['pending', 'UNKNOWN'],
    ['declined', 'NOT_MET'],
    ['accepted', 'MET'],
  ] as const)(
    'uses an explicit A4.20(f) decision for a General Medical Certificate (%s)',
    (generalAsLimited, status) => {
      const p = run(
        'NZ-P7',
        { partner },
        {
          common: {
            ...partnerCommon,
            evidence: {
              ...partnerCommon.evidence,
              medical: {
                issued: '2026-11-01',
                limited: false,
                generalAsLimited,
              },
            },
          },
        },
      );
      expectDecision(p, 'NZ-C1-EVIDENCE', status);
    },
  );
  it.each([
    [true, 'MET', 'MET'],
    [undefined, 'UNKNOWN', 'UNKNOWN'],
    [false, 'UNKNOWN', 'NOT_MET'],
  ] as const)(
    'checks the other F2 criteria before applying A4.60(d) (met in person: %s)',
    (metInPerson, healthStatus, pathStatus) => {
      const p = run(
        'NZ-P7',
        { partner: { ...partner, metInPerson } },
        {
          common: { ...partnerCommon, health: 'assessed-unacceptable' },
        },
      );
      expectDecision(p, 'NZ-C1', healthStatus, pathStatus);
    },
  );
  it.each([
    [undefined, 'UNKNOWN'],
    [false, 'NOT_MET'],
    [true, 'MET'],
  ] as const)(
    'checks all direct PRV location answers (citizen offshore: %s)',
    (citizenOffshore, status) => {
      const p = run('NZ-P7', {
        partner: {
          ...partner,
          goal: 'direct-prv',
          sponsorStatus: 'citizen',
          monthsTogetherAfterBothAdult: 60,
          citizenNzMonthsPerYear: [2, 2, 2, 2, 2],
          citizenOffshore,
          citizenLastReturn: '2026-01-01',
        },
      });
      expectDecision(p, 'NZ-P7-4', status);
    },
  );
  // R5.95.1(a)–(c) (SRC-242): INZ obtains the New Zealand police certificate;
  // the sponsor files overseas certificates only for countries of 12 months
  // or more in the last ten years since 17, or when an officer asks.
  const resident = {
    ...partner,
    sponsorStatus: 'citizen',
    timesActedAsPartner: 0,
    lastActedAsPartner: undefined,
  } as const;
  it.each([
    ['not-required', 'MET'],
    ['provided', 'MET'],
    ['provided-unconfirmed', 'UNKNOWN'],
    ['outstanding', 'NOT_MET'],
    [undefined, 'UNKNOWN'],
  ] as const)(
    'reads the sponsor police certificates as R5.95.1 asks for them (%s)',
    (sponsorPoliceCertificates, status) => {
      const p = run('NZ-P7', {
        partner: { ...resident, sponsorPoliceCertificates },
      });
      expectDecision(p, 'NZ-P7-2', status);
    },
  );
  // F2.10.10(a)(ii), (b)(iv) (SRC-242): a grant as a secondary applicant
  // partner on 2024-01-01 is within the five years before 2026-11-23.
  it('counts a grant as a secondary applicant partner in the five-year interval', () => {
    const p = run('NZ-P7', {
      partner: {
        ...resident,
        sponsorPoliceCertificates: 'not-required',
        timesActedAsPartner: 1,
        lastActedAsPartner: '2024-01-01',
      },
    });
    expectDecision(p, 'NZ-P7-2', 'NOT_MET');
  });
  it('keeps ordinary residence open when only direct PRV fails', () => {
    const p = run('NZ-P7', { partner });
    expect(p.status).toBe('MET');
    expect(p.checks.find((c) => c.id === 'NZ-P7-4')?.status).toBe('NOT_MET');
    expect(p.checks.find((c) => c.id === 'NZ-P7-FEE')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-225'],
    });
    expect(
      run('NZ-P7', { partner: { ...partner, goal: 'direct-prv' } }).status,
    ).toBe('NOT_MET');
  });
  it.each([
    [{ monthsTogetherAfterBothAdult: 11 }, 'NZ-P7-1', 'NOT_MET'],
    [{ partnerAge: 17 }, 'NZ-P7-1', 'NOT_MET'],
    [{ partnerAge: 18 }, 'NZ-P7-1', 'NOT_MET'],
    [{ separation: 'pending' }, 'NZ-P7-1', 'UNKNOWN'],
    [{ earlierNonDeclaration: 'barred-eoi' }, 'NZ-P7-1', 'NOT_MET'],
    [{ timesActedAsPartner: 2 }, 'NZ-P7-2', 'NOT_MET'],
    [{ lastActedAsPartner: '2021-11-24' }, 'NZ-P7-2', 'NOT_MET'],
    [
      {
        sponsorStatus: 'australian-basis',
        sponsorPrimarilyResidentInNz: false,
      },
      'NZ-P7-2',
      'NOT_MET',
    ],
    [{ sponsorCharacter: 'pending' }, 'NZ-P7-2', 'UNKNOWN'],
  ] as const)('%j changes %s to %s', (changes, id, status) => {
    expect(check(id, { partner: { ...partner, ...changes } }).status).toBe(
      status,
    );
  });
  it('applies prior secondary English only if omitted from a category that required it', () => {
    const request = { common: { ...common, familyOmission: true } };
    expect(
      check(
        'NZ-P7-3',
        { partner: { earlierCategoryRequiredEnglish: false } },
        request,
      ).status,
    ).toBe('MET');
    expect(
      check(
        'NZ-P7-3',
        { partner: { earlierCategoryRequiredEnglish: true } },
        request,
      ).status,
    ).toBe('UNKNOWN');
    expect(
      check(
        'NZ-P7-3',
        {
          partner: {
            earlierCategoryRequiredEnglish: true,
            earlierCategoryEnglish: 'declined',
          },
        },
        request,
      ).status,
    ).toBe('NOT_MET');
  });
  it('checks all five strictly sub-three-month intervals and the onshore return window', () => {
    expect(run('NZ-P7', { partner: directPartner }).status).toBe('MET');
    expect(
      check('NZ-P7-4', {
        partner: { ...directPartner, citizenNzMonthsPerYear: [2, 2, 3, 2, 2] },
      }).status,
    ).toBe('NOT_MET');
    expect(
      check('NZ-P7-4', {
        partner: { ...directPartner, citizenLastReturn: '2026-08-22' },
      }).status,
    ).toBe('NOT_MET');
  });
});

describe('F4 Parent residence', () => {
  it('requires a household entry for a partner declared on the application', () => {
    expectDecision(
      run('NZ-P8', {
        parent: {
          ...parent,
          includesPartner: true,
          partnerEnglish: { method: 'esol-paid' },
        },
      }),
      'NZ-P8-1',
      'UNKNOWN',
    );
  });
  it.each([
    [undefined, 'UNKNOWN'],
    [[], 'NOT_MET'],
    [parent.incomePeriods, 'MET'],
  ] as const)('checks the sponsor income evidence (%j)', (periods, status) => {
    const p = run('NZ-P8', {
      parent: { ...parent, incomePeriods: periods && [...periods] },
    });
    expectDecision(p, 'NZ-P8-2-INCOME', status);
  });
  it.each([
    [undefined, 'UNKNOWN'],
    ['none', 'NOT_MET'],
    ['accepted-alternative', 'MET'],
  ] as const)(
    'checks English for a partner identified on the application (%s)',
    (method, status) => {
      const p = run(
        'NZ-P8',
        { parent: { ...parent, partnerEnglish: method && { method } } },
        {
          common: {
            ...common,
            dependants: [
              {
                ...common,
                dateOfBirth: '1970-01-01',
                relation: 'partner',
                partnershipRequirementsMet: true,
                testSpecificallyRequested: false,
              },
            ],
          },
        },
      );
      expectDecision(p, 'NZ-P8-3', status);
    },
  );
  it('checks one sponsor at 1.5 times each period-end median', () => {
    const p = run('NZ-P8', { parent });
    expect(p.status).toBe('MET');
    expect(
      check('NZ-P8-5', {
        parent: {
          ...parent,
          eoiChannel: 'online',
          includesPartner: true,
          partnerEnglish: { method: 'esol-paid' },
        },
      }).explanation,
    ).toContain('9280');
    expect(check('NZ-P8-5', { parent })).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-225'],
    });
    expect(
      check('NZ-P8-2-INCOME', {
        parent: {
          ...parent,
          incomePeriods: [
            parent.incomePeriods![0],
            { from: '2025-05-01', irdIncomePerSponsor: [109199.99] },
          ],
        },
      }).status,
    ).toBe('NOT_MET');
  });
  it('rejects duplicate periods and tests the 2026-04-29 / 04-30 changeover', () => {
    const old = { from: '2025-04-30', irdIncomePerSponsor: [104707.2] };
    const earlier = { from: '2024-04-30', irdIncomePerSponsor: [104707.2] };
    expect(
      check('NZ-P8-2-INCOME', {
        parent: { ...parent, incomePeriods: [old, earlier] },
      }).status,
    ).toBe('MET');
    expect(
      check('NZ-P8-2-INCOME', {
        parent: { ...parent, incomePeriods: [old, old] },
      }).status,
    ).toBe('NOT_MET');
    expect(
      check('NZ-P8-2-INCOME', {
        parent: {
          ...parent,
          incomePeriods: [earlier, { ...old, from: '2025-05-01' }],
        },
      }).status,
    ).toBe('NOT_MET');
  });
  // The last row of the F4.35.5.1 tables is open-ended (SRC-243, "30 April
  // 2026 onwards"): a later period may fall under a median not yet published.
  it('knows the median up to the day the income tables were checked, whatever the policy check date', () => {
    const income = (from: string, amount: number) =>
      check(
        'NZ-P8-2-INCOME',
        {
          parent: {
            ...parent,
            selectionDate: '2027-01-15',
            incomePeriods: [
              parent.incomePeriods![0],
              { from, irdIncomePerSponsor: [amount] },
            ],
          },
        },
        { simulationDate: '2027-01-20' },
      ).status;
    // Twelve months ending on the day of the check, and on the day after.
    const from = addDays(
      addYears(
        newZealandFull2026_11.values.parentMedianIncomeVerifiedThrough.value,
        -1,
      ),
      1,
    );
    const results = () => [
      income(from, 109200),
      income(from, 109199.99),
      income(addDays(from, 1), 109200),
    ];
    const parameters = newZealandFull2026_11 as { asOf: string };
    const { asOf } = parameters;
    try {
      for (const moved of [asOf, '2026-11-23', '2027-01-31']) {
        parameters.asOf = moved;
        expect(results(), moved).toEqual(['MET', 'NOT_MET', 'UNKNOWN']);
      }
    } finally {
      parameters.asOf = asOf;
    }
  });
  it('combines two IRD records for the same periods including parents already sponsored', () => {
    // Two sponsors, six parents = 4.5 x $69,804.80, then 4.5 x $72,800.
    const p = {
      ...parent,
      scheme: 'two-children' as const,
      sponsors: [sponsor, sponsor],
      parentsSponsored: 6,
      incomePeriods: [
        { from: '2024-05-01', irdIncomePerSponsor: [200000, 114121.6] },
        { from: '2025-05-01', irdIncomePerSponsor: [200000, 127600] },
      ],
    };
    expect(run('NZ-P8', { parent: p }).status).toBe('MET');
    expect(
      check('NZ-P8-2', { parent: { ...p, parentsSponsored: 7 } }).status,
    ).toBe('NOT_MET');
    expect(
      check('NZ-P8-2', {
        parent: {
          ...p,
          sponsors: [
            sponsor,
            { ...sponsor, nzDaysInEachPriorYear: [184, 184, 183] },
          ],
        },
      }).status,
    ).toBe('NOT_MET');
  });
  it('distinguishes dependence at 17, 20, 24 and 25', () => {
    const children = (age: number, hasOwnChildren: boolean) => [
      { age, hasOwnChildren, single: true, financiallyDependent: true },
    ];
    for (const [age, own, expected] of [
      [17, true, 'NOT_MET'],
      [20, true, 'MET'],
      [24, false, 'NOT_MET'],
      [25, false, 'MET'],
    ] as const)
      expect(
        check('NZ-P8-1', {
          parent: { ...parent, children: children(age, own) },
        }).status,
      ).toBe(expected);
  });
  it('handles the invitation deadline, selection, insurance and each parent’s English', () => {
    expect(
      check('NZ-P8-1-ITA', { parent: { ...parent, eoi: 'not-filed' } }).status,
    ).toBe('NOT_MET');
    expect(
      check('NZ-P8-1-ITA', { parent: { ...parent, eoi: 'in-pool' } }).status,
    ).toBe('UNKNOWN');
    expect(
      check('NZ-P8-1-ITA', {
        parent: { ...parent, invitationDate: '2026-07-23' },
      }).status,
    ).toBe('MET');
    expect(
      check('NZ-P8-1-ITA', {
        parent: { ...parent, invitationDate: '2026-07-22' },
      }).status,
    ).toBe('NOT_MET');
    expect(
      check('NZ-P8-4', {
        parent: {
          ...parent,
          parentBoost: 'insurer-bank-error-promptly-restored',
          outstandingBoostCrownDebt: false,
        },
      }).status,
    ).toBe('MET');
    expect(
      check('NZ-P8-4', {
        parent: {
          ...parent,
          parentBoost: 'covered',
          outstandingBoostCrownDebt: true,
        },
      }).status,
    ).toBe('NOT_MET');
    expect(
      check('NZ-P8-3', {
        parent: {
          ...parent,
          includesPartner: true,
          partnerEnglish: { method: 'none' },
        },
      }).status,
    ).toBe('NOT_MET');
    const e = {
      method: 'test' as const,
      type: 'ielts' as const,
      date: '2024-11-23',
      atTestCentre: true,
      overall: 3,
    };
    expect(
      check('NZ-P8-3', {
        parent: { ...parent, applicantEnglish: { ...e, skills: [4, 4, 2, 2] } },
      }).status,
    ).toBe('MET');
    expect(
      check('NZ-P8-3', {
        parent: {
          ...parent,
          applicantEnglish: { ...e, skills: [4, 3.5, 2, 2] },
        },
      }).status,
    ).toBe('NOT_MET');
  });
});

describe('BN Active Investor Plus', () => {
  const f = (changes: Partial<typeof investor> = {}): NzFamilyAnswers => ({
    investment: { route: 'active', active: { ...investor, ...changes } },
  });
  it.each([
    [undefined, 'UNKNOWN'],
    [false, 'NOT_MET'],
    [true, 'MET'],
  ] as const)(
    'requires the extension decision after the ordinary deadline (%s)',
    (extensionGranted, status) => {
      const p = run(
        'NZ-P9',
        f({ allInvestmentsCompleted: '2026-07-06', extensionGranted }),
      );
      expectDecision(p, 'NZ-P9-1-TRANSFER', status);
    },
  );
  it('rejects completed transfers outside both possible deadlines', () => {
    const p = run(
      'NZ-P9',
      f({ approvalInPrinciple: '2025-06-01', extensionGranted: undefined }),
    );
    expectDecision(p, 'NZ-P9-1-TRANSFER', 'NOT_MET');
  });
  it('grants residence before the post-grant checkpoints and keeps the fee pending', () => {
    expect(run('NZ-P9', f()).status).toBe('MET');
    expect(check('NZ-P9-HOME', f())).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-233'],
    });
    expect(check('NZ-P9-4', f())).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-225'],
    });
    expect(check('NZ-P9-1', f({ totalInvested: 4999999 })).status).toBe(
      'NOT_MET',
    );
    expect(
      check('NZ-P9-1', f({ qualifyingPhilanthropy: 1000001 })).status,
    ).toBe('NOT_MET');
    expect(
      check('NZ-P9-1-FUNDS', f({ cleanFundsAndTransfer: 'pending' })).status,
    ).toBe('UNKNOWN');
    expect(
      check('NZ-P9-1-TRANSFER', f({ allInvestmentsCompleted: '2026-07-06' }))
        .status,
    ).toBe('NOT_MET');
    expect(
      check('NZ-P9-1-TRANSFER', f({ transferEvidenceFiled: '2026-10-06' }))
        .status,
    ).toBe('NOT_MET');
    expect(
      check(
        'NZ-P9-1-TRANSFER',
        f({ allInvestmentsCompleted: '2026-07-06', extensionGranted: true }),
      ).status,
    ).toBe('MET');
  });
  it.each([
    [10000000, 0, 105],
    [11000000, 1000000, 91],
    [12000000, 2000000, 77],
    [14000000, 4000000, 63],
  ])(
    'uses qualifying Balanced investment %i plus %i for %i days',
    (total, extra, days) => {
      const r = { simulationDate: '2031-01-05' };
      // Bought before approval: the 60-month clock starts on 2026-01-05.
      const a: Partial<typeof investor> = {
        goal: 'investment-conditions',
        category: 'balanced',
        totalInvested: total,
        nominatedFunds: total,
        eligibleBalancedTopUp: extra,
        allInvestmentsCompleted: '2025-12-01',
        retainedHoldingsAndUpdatedAddress: true,
        interimEvidenceAndQuestionnaire: '2028-04-05',
        finalEvidenceAndQuestionnaire: '2031-01-05',
        residentDaysDuringInvestment: days,
      };
      expect(check('NZ-P9-2', f(a), r)).toMatchObject({
        status: 'MET',
        explanation: expect.stringContaining(String(days)),
      });
      expect(
        check('NZ-P9-2', f({ ...a, residentDaysDuringInvestment: days - 1 }), r)
          .status,
      ).toBe('NOT_MET');
      expect(
        check(
          'NZ-P9-2',
          f({ ...a, interimEvidenceAndQuestionnaire: '2028-04-06' }),
          r,
        ).status,
      ).toBe('NOT_MET');
    },
  );
  it('requires the Growth retention period and 21 days separately from initial grant', () => {
    const a: Partial<typeof investor> = {
      goal: 'investment-conditions',
      retainedHoldingsAndUpdatedAddress: true,
      interimEvidenceAndQuestionnaire: '2028-07-05',
      finalEvidenceAndQuestionnaire: '2029-07-05',
      residentDaysDuringInvestment: 21,
    };
    expect(
      check('NZ-P9-2', f(a), { simulationDate: '2029-07-05' }).status,
    ).toBe('MET');
    expect(
      check('NZ-P9-2', f({ ...a, residentDaysDuringInvestment: 20 }), {
        simulationDate: '2029-07-05',
      }).status,
    ).toBe('NOT_MET');
  });
  // Amendment Circular 2026-40 (SRC-823): BN3.5 for applications made from
  // 24 November 2026.
  it.each([
    ['2026-11-23', undefined, 'MET'],
    ['2026-11-23', 'declined', 'MET'],
    ['2026-11-24', undefined, 'UNKNOWN'],
    ['2026-11-24', 'pending', 'UNKNOWN'],
    ['2026-11-24', 'declined', 'NOT_MET'],
    ['2026-11-24', 'accepted', 'MET'],
    ['2026-11-24', 'none', 'MET'],
  ] as const)(
    'decides on unacceptable risk for an application made on %s (%s): %s',
    (simulationDate, unacceptableRisk, status) => {
      expect(
        check(
          'NZ-P9-1-FUNDS',
          f({ approvalInPrinciple: undefined, unacceptableRisk }),
          { simulationDate },
        ).status,
      ).toBe(status);
    },
  );
  it('leaves unacceptable risk out for an application approved in principle before the change and for a visa already granted', () => {
    const funds = (changes: Partial<typeof investor>) =>
      check('NZ-P9-1-FUNDS', f(changes), { simulationDate: '2026-12-22' })
        .status;
    expect(funds({ approvalInPrinciple: '2026-11-23' })).toBe('MET');
    expect(funds({ approvalInPrinciple: '2026-11-24' })).toBe('UNKNOWN');
    expect(
      funds({
        approvalInPrinciple: '2026-11-24',
        goal: 'investment-conditions',
      }),
    ).toBe('MET');
  });
  it.each(['zh-CN', 'en'] as const)(
    'gives the unacceptable risk rule first while it is open, and the limits on borrowed funds (%s)',
    (locale) => {
      const funds = (
        simulationDate: string,
        unacceptableRisk?: (typeof investor)['unacceptableRisk'],
      ) =>
        check(
          'NZ-P9-1-FUNDS',
          f({ approvalInPrinciple: undefined, unacceptableRisk }),
          { simulationDate, locale },
        );
      const rule =
        locale === 'en'
          ? /^For applications made from 2026-11-24, INZ must decline if .+ \(BN3\.5\)\. /
          : /^2026-11-24 起递交的申请，INZ 认为.+必须拒签（BN3\.5）。/;
      const borrowed =
        locale === 'en'
          ? 'Borrowed funds are accepted only after approval in principle'
          : '借款只在原则批准后';
      expect(funds('2026-11-24').explanation).toMatch(rule);
      expect(funds('2026-11-24').explanation).toContain(borrowed);
      expect(funds('2026-11-24', 'none').explanation).not.toMatch(rule);
      expect(funds('2026-11-24', 'none').explanation).toContain(borrowed);
      expect(funds('2026-11-23').explanation).not.toContain('BN3.5');
      expect(funds('2026-11-23').explanation).not.toContain(borrowed);
      expect(funds('2026-11-24').sources.slice(1)).toEqual([
        { srcId: 'SRC-823', locator: 'BN3.5, p9' },
        { srcId: 'SRC-823', locator: 'BN8.10(f), p11' },
      ]);
      expect(funds('2026-11-23').sources).toHaveLength(1);
    },
  );
  it('states the BN7.10 Build-to-Rent exclusion and the BN6 intention for nominated funds in both languages', () => {
    const zh = (id: string) => check(id, f()).explanation;
    const en = (id: string) => check(id, f(), { locale: 'en' }).explanation;
    expect(zh('NZ-P9-1')).toContain(
      '管理基金若投向 Build-to-Rent 住房开发项目，而主申请人本人，或同一申请中任何人的家人或亲属住在该项目里，就该申请而言不算认可投资（BN7.10）。',
    );
    expect(en('NZ-P9-1')).toContain(
      'A managed fund investing in a Build-to-Rent housing development is not an acceptable investment for an application if the principal applicant, or the family or relatives of anyone included in it, resides in the development (BN7.10).',
    );
    expect(zh('NZ-P9-1-FUNDS')).toContain(
      '提名的资金或资产须真实打算变现、经银行系统转入（BN8.10）并投向 BN7.10 的认可投资（BN6）。',
    );
    expect(en('NZ-P9-1-FUNDS')).toContain(
      'Nominated funds or assets must be genuinely intended to be liquidated, transferred through the banking system (BN8.10) and invested in acceptable investments under BN7.10 (BN6).',
    );
  });
});

describe('BD2 and BI stages', () => {
  const f = (changes: Partial<typeof business> = {}): NzFamilyAnswers => ({
    investment: { route: 'business', business: { ...business, ...changes } },
  });
  it('requires a Business Investor stage even when all residence facts would pass', () => {
    expectDecision(
      run('NZ-P9', f({ stage: undefined })),
      'NZ-P9-ROUTE',
      'UNKNOWN',
    );
  });
  it.each([
    ['2006-11-23', true, 'NOT_MET'],
    ['2007-11-23', undefined, 'UNKNOWN'],
    ['2007-11-23', false, 'NOT_MET'],
    ['2007-11-23', true, 'MET'],
  ] as const)(
    'applies temporary entry rules to an accompanying child born %s (dependent: %s)',
    (dateOfBirth, financiallyDependent, status) => {
      const p = run('NZ-P9', f(), {
        common: {
          ...common,
          dependants: [
            {
              identityDocuments: true,
              health: 'clear',
              character: 'clear',
              relation: 'child',
              dateOfBirth,
              single: true,
              hasOwnChildren: false,
              financiallyDependent,
            },
          ],
        },
      });
      expectDecision(p, 'NZ-DEPENDANTS', status);
    },
  );
  it.each([
    [undefined, 'UNKNOWN'],
    [false, 'NOT_MET'],
    [true, 'MET'],
  ] as const)(
    'checks the mandatory fee at the work visa stage (%s)',
    (requiredFeePaid, status) => {
      const p = run('NZ-P9', f(), { common: { ...common, requiredFeePaid } });
      expectDecision(p, 'NZ-P9-3-WORK-EVIDENCE', status);
    },
  );
  it('tests reserve capital, age, part-time conversion and paid management experience at the work stage', () => {
    expect(run('NZ-P9', f()).status).toBe('MET');
    expect(
      check(
        'NZ-P9-3-WORK-EVIDENCE',
        f({ workApplicationEvidenceComplete: false }),
      ).status,
    ).toBe('NOT_MET');
    for (const changes of [
      { reserveFunds: 499999 },
      { workApplicationAge: 56 },
      { experience: [{ ...business.experience![0], weeklyHours: 14.9 }] },
      {
        experience: [
          {
            role: 'senior-manager' as const,
            years: 3,
            weeklyHours: 30,
            fullTimeEmployees: 4,
            revenue: 5000000,
          },
        ],
      },
    ])
      expect(check('NZ-P9-3-WORK', f(changes)).status).toBe('NOT_MET');
    expect(
      check('NZ-P9-3-WORK', f({ targetAndDueDiligence: 'pending' })).status,
    ).toBe('UNKNOWN');
  });
  // Amendment Circular 2026-40 (SRC-823): for a work visa applied for from
  // 24 November 2026 an owner's experience is self-employment as BD9.60
  // defines it, which is full time; whether part-time ownership still counts
  // in proportion (BD2.25(e)) is not stated (PD-672).
  const owner = business.experience![0]; // six years of 15-hour weeks
  const manager = {
    role: 'senior-manager' as const,
    years: 6,
    weeklyHours: 15,
    fullTimeEmployees: 5,
    revenue: 5000000,
  };
  const applied = (
    workApplicationDate: string,
    experience: NonNullable<typeof business.experience>,
    r: Partial<Request> = {},
  ) =>
    check(
      'NZ-P9-3-WORK',
      f({
        workApplicationDate,
        experience,
        principalEnglish: {
          method: 'test',
          type: 'ielts',
          overall: 5,
          date: '2025-01-01',
          atTestCentre: true,
        },
      }),
      { simulationDate: '2026-12-22', ...r },
    );
  it.each([
    ['part-time owner, applied the day before', '2026-11-23', [owner], 'MET'],
    ['part-time owner', '2026-11-24', [owner], 'UNKNOWN'],
    [
      'full-time owner',
      '2026-11-24',
      [{ ...owner, years: 3, weeklyHours: 30 }],
      'MET',
    ],
    [
      'part-time owner short of three years in any case',
      '2026-11-24',
      [{ ...owner, weeklyHours: 14.9 }],
      'NOT_MET',
    ],
    ['part-time senior manager', '2026-11-24', [manager], 'MET'],
    [
      'part-time ownership topping up full-time years',
      '2026-11-24',
      [
        { ...owner, years: 2, weeklyHours: 40 },
        { ...owner, years: 2 },
      ],
      'UNKNOWN',
    ],
    [
      'part-time ownership not needed for the three years',
      '2026-11-24',
      [manager, owner],
      'MET',
    ],
  ] as const)(
    'checks business experience: %s (%s)',
    (_, date, rows, status) => {
      expect(applied(date, [...rows]).status).toBe(status);
    },
  );
  it.each(['zh-CN', 'en'] as const)(
    'states the definition of self-employment from the change, and the open point first (%s)',
    (locale) => {
      const en = locale === 'en';
      const open = applied('2026-11-24', [owner], { locale });
      expect(open.pendingDetails).toEqual(['PD-672']);
      expect(open.explanation).toMatch(
        en
          ? /^The instructions do not say whether an owner’s part-time experience still counts in proportion \(PD-672\)\. /
          : /^企业主的兼职经验能否按比例计入，条文没有写明（PD-672）。/,
      );
      const definition = en
        ? 'holding 25% or more of the business and working full time in managing and running it'
        : '持有该企业 25% 以上股权，并全职参与经营管理';
      expect(open.explanation).toContain(definition);
      const settled = applied('2026-11-24', [manager], { locale });
      expect(settled.explanation).toContain(definition);
      expect(settled.explanation).not.toContain('PD-672');
      expect(settled.sources.slice(3)).toEqual([
        { srcId: 'SRC-823', locator: 'BD2.25(b), p4' },
        { srcId: 'SRC-823', locator: 'BD9.60, p6' },
        { srcId: 'SRC-824', locator: 'BD2.5(a), p4' },
        { srcId: 'SRC-823', locator: 'BD9.85, p7' },
      ]);
      const earlier = applied('2026-11-23', [owner], { locale });
      expect(earlier.explanation).not.toContain(definition);
      expect(earlier.sources).toHaveLength(3);
    },
  );
  // BD2.1(c) and BD9.70 (SRC-825), since the category opened on 24 November
  // 2025. The resident visa instructions (BI) have no such rule.
  const atRisk = (
    workApplicationDate: string,
    unacceptableRisk: (typeof business)['unacceptableRisk'],
    changes: Partial<typeof business> = {},
    r: Partial<Request> = {},
  ) =>
    check(
      'NZ-P9-3-WORK',
      f({
        workApplicationDate,
        unacceptableRisk,
        principalEnglish: {
          method: 'test',
          type: 'ielts',
          overall: 5,
          date: '2025-01-01',
          atTestCentre: true,
        },
        ...changes,
      }),
      r,
    );
  it.each([
    ['2025-11-23', undefined, 'MET'],
    ['2025-11-23', 'declined', 'MET'],
    ['2025-11-24', undefined, 'UNKNOWN'],
    ['2025-11-24', 'pending', 'UNKNOWN'],
    ['2025-11-24', 'declined', 'NOT_MET'],
    ['2025-11-24', 'accepted', 'MET'],
    ['2025-11-24', 'none', 'MET'],
  ] as const)(
    'decides on unacceptable risk for a work visa applied for on %s (%s): %s',
    (applied, answer, status) => {
      expect(atRisk(applied, answer).status).toBe(status);
    },
  );
  it.each(['zh-CN', 'en'] as const)(
    'gives the BD9.70 rule first while it is open, for the work visa only (%s)',
    (locale) => {
      const rule =
        locale === 'en'
          ? /^INZ must decline if .+ immigration or employment laws or policies, or to its international reputation \(BD2\.1\(c\), BD9\.70\)\. /
          : /^INZ 认为.+移民或雇佣法律、政策，或国际声誉.+必须拒签（BD2\.1\(c\)、BD9\.70）。/;
      const open = atRisk('2025-11-24', undefined, {}, { locale });
      expect(open.explanation).toMatch(rule);
      expect(open.explanation).toContain(
        locale === 'en'
          ? 'someone whose main business is helping people enter New Zealand'
          : '主业是协助他人入境新西兰的人',
      );
      expect(open.pendingDetails).toEqual(['PD-228']);
      const risk = [
        { srcId: 'SRC-825', locator: 'BD2.1(c), p8' },
        { srcId: 'SRC-825', locator: 'BD9.70, p60' },
      ];
      expect(open.sources.slice(1)).toEqual(risk);
      const cleared = atRisk('2025-11-24', 'none', {}, { locale });
      expect(cleared.explanation).not.toMatch(rule);
      expect(cleared.sources.slice(1)).toEqual(risk);
      // The visa held when applying for residence was already granted.
      const resident = atRisk(
        '2025-11-24',
        undefined,
        { stage: 'residence' },
        { locale },
      );
      expect(resident.status).toBe('MET');
      expect(resident.explanation).not.toMatch(rule);
      expect(resident.sources).toHaveLength(1);
    },
  );
  it('lists what a new work visa holder must show within nine months', () => {
    const term = (
      stage: 'work' | 'residence',
      simulationDate: string,
      locale: 'zh-CN' | 'en' = 'zh-CN',
    ) => check('NZ-P9-3', f({ stage }), { simulationDate, locale });
    const work = term('work', '2026-11-24');
    expect(work.explanation).toContain(
      '工签获批后 9 个月内还须证明（BD6.1(a)）',
    );
    expect(work.explanation).toContain('上下 5%，且不低于 NZ$1,000,000');
    expect(work.explanation).toContain('至少 5 个全职当量岗位，不计业主和家人');
    expect(work.sources).toContainEqual({
      srcId: 'SRC-823',
      locator: 'BD6.1(a), p5',
    });
    expect(term('work', '2026-11-24', 'en').explanation).toContain(
      'Within 9 months of the work visa being granted',
    );
    for (const other of [
      term('work', '2026-11-23'),
      term('residence', '2026-11-24'),
    ]) {
      expect(other.explanation).not.toContain('BD6.1');
      expect(other.sources.slice(1)).toEqual([
        { srcId: 'SRC-825', locator: 'BI5, p43' },
      ]);
    }
  });
  it('locks prior age at BD2 and tests standard versus fast-track ownership', () => {
    expect(
      run(
        'NZ-P9',
        f({
          stage: 'residence',
          workApplicationAge: undefined,
          principalEnglish: undefined,
        }),
        { dateOfBirth: '1965-04-01' },
      ).status,
    ).toBe('MET');
    expect(
      check('NZ-P9-3', f({ acquisitionExcludingRealEstate: 1999999 })).status,
    ).toBe('NOT_MET');
    expect(
      check(
        'NZ-P9-3',
        f({
          acquisitionExcludingRealEstate: 1000000,
          activeOwnershipMonths: 36,
        }),
      ).status,
    ).toBe('MET');
    expect(check('NZ-P9-3', f({ activeOwnershipMonths: 11 })).status).toBe(
      'NOT_MET',
    );
    expect(check('NZ-P9-3-OPERATIONS', f({ annualNzDays: [183] })).status).toBe(
      'NOT_MET',
    );
    expect(
      check('NZ-P9-3-OPERATIONS', f({ additionalJobMonths: 11 })).status,
    ).toBe('NOT_MET');
    expect(
      check('NZ-P9-3-ENGLISH', f(), {
        common: {
          ...common,
          dependants: [
            {
              dateOfBirth: '2010-11-23',
              english: { method: 'none' },
              esol: 'declined',
            },
          ],
        },
      }).status,
    ).toBe('NOT_MET');
  });
});

describe('RW7 religious workers', () => {
  it('distinguishes planned ESOL from prepayment for a dependant with no English evidence', () => {
    for (const [esol, status] of [
      ['planned', 'NOT_MET'],
      ['paid-and-signed', 'MET'],
    ] as const) {
      const p = run(
        'NZ-P10',
        { religious },
        {
          common: {
            ...common,
            dependants: [
              {
                ...common,
                relation: 'child',
                dateOfBirth: '2010-11-23',
                single: true,
                english: { method: 'none' },
                esol,
              },
            ],
          },
        },
      );
      expectDecision(p, 'NZ-P10-1-ENGLISH', status);
    }
  });
  it.each([
    [undefined, 'UNKNOWN'],
    [false, 'NOT_MET'],
    [true, 'MET'],
  ] as const)('requires the current onshore answer (%s)', (inNz, status) => {
    expectDecision(
      run(
        'NZ-P10',
        { religious: { ...religious, inNz } },
        {
          common: {
            ...common,
            residenceFiling: {
              ...common.residenceFiling,
              filingFromOverseas: undefined,
            },
          },
        },
      ),
      'NZ-P10-1',
      status,
    );
  });
  it('accepts the exact term, age and experience with an advisory-only fee', () => {
    expect(run('NZ-P10', { religious }).status).toBe('MET');
    expect(check('NZ-P10-2', { religious }).pendingDetails).toEqual(['PD-225']);
  });
  it.each([
    [{ compliantVisaYears: 2.99 }, 'NZ-P10-1', 'NOT_MET'],
    [{ qualifyingTrainingOrWorkYears: 4.99 }, 'NZ-P10-1', 'NOT_MET'],
    [{ offerYears: 4.99 }, 'NZ-P10-1-SPONSOR', 'NOT_MET'],
    [
      { eligibleSponsorAndLongTermNeed: 'pending' },
      'NZ-P10-1-SPONSOR',
      'UNKNOWN',
    ],
    [
      { welfareSinceWorkVisa: 'claimed-or-granted' },
      'NZ-P10-1-WELFARE',
      'NOT_MET',
    ],
    [
      { welfareSinceWorkVisa: 'tax-credit-or-unclear' },
      'NZ-P10-1-WELFARE',
      'UNKNOWN',
    ],
    [
      { principalEnglish: { method: 'esol-paid' } },
      'NZ-P10-1-ENGLISH',
      'NOT_MET',
    ],
  ] as const)('%j changes %s to %s', (changes, id, status) => {
    expect(check(id, { religious: { ...religious, ...changes } }).status).toBe(
      status,
    );
  });
  it('distinguishes test validity and the family ESOL option', () => {
    expect(
      check('NZ-P10-1-ENGLISH', {
        religious: {
          ...religious,
          principalEnglish: {
            method: 'test',
            type: 'ielts',
            overall: 5,
            date: '2024-11-22',
            atTestCentre: true,
          },
        },
      }).status,
    ).toBe('NOT_MET');
    const paid = check(
      'NZ-P10-1-ENGLISH',
      { religious },
      {
        common: {
          ...common,
          dependants: [
            { dateOfBirth: '2011-11-23' },
            {
              dateOfBirth: '2010-11-23',
              english: {
                method: 'test',
                test: 'ielts',
                score: 3.5,
                date: '2026-11-01',
                inPerson: true,
              },
              esol: 'paid-and-signed',
            },
          ],
        },
      },
    );
    expect(paid.status).toBe('MET');
    expect(paid.explanation).toContain('NZ$5,110');
    expect(
      check(
        'NZ-P10-1-ENGLISH',
        { religious },
        { common: { ...common, dependants: [{ dateOfBirth: '2010-11-23' }] } },
      ).status,
    ).toBe('UNKNOWN');
  });
});
