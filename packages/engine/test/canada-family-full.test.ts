import { describe, expect, test } from 'vitest';
import { evaluateCanadaFull } from '../src';
import type { FamilyAnswers } from '../src/canada-full/family';
import type { FederalMember } from '../src/canada-full/federal';
import { federal, filed, person } from './canada-federal-fixture';

const base: FamilyAnswers = {
  relationship: 'spouse',
  quebec: false,
  filingDate: '2026-11-23',
  sponsorBirthDate: '1980-01-01',
  sponsorStatus: 'citizen',
  sponsorInCanada: true,
  noDuplicateSponsorship: true,
  sponsorshipFiled: true,
  sponsorPreviouslySponsoredAsPartner: false,
  noActivePartnerUndertaking: true,
  sponsor: {
    notWithdrawn: true,
    noRemovalOrder: true,
    notDetained: true,
    criminalBarCleared: true,
    noProceedingSuspension: true,
    noUndertakingOrSupportDefault: true,
    immigrationDebtClear: true,
    bankruptcyDischargedOrAbsent: true,
    socialAssistancePermittedOrAbsent: true,
  },
  genuineAndContinuingRelationship: true,
  marriageRecognizedAndEligible: true,
  partnerPriorExamOrExceptionConfirmed: true,
  child: { priorDisclosureExamOrExceptionConfirmed: true },
  applicationClass: 'family',
  multigenerationalDependants: false,
  federalUndertakingAndAgreementSigned: true,
};
const qc: NonNullable<FamilyAnswers['province']> = {
  eligibilityLetterOrQualifyingInlandAor: true,
  letterDate: '2025-06-30',
  submissionDate: '2026-11-23',
  sponsorResidenceOrReturnConfirmed: true,
  provincialFinancialAndConductBarsClear: true,
  custodyConsentIfRequired: true,
  undertakingAndAdultDeclarationsSigned: true,
  integrationPlanIfRequiredSigned: true,
  mifiDecision: 'approved',
  ownHouseholdSize: 1,
  sponsoredGroups: [{ adults: 1, children: 1 }],
  eligibleCanadianIncome: 29642,
  // 29,131 a year over 18 years, the longest term.
  eligibleCanadianAssets: 524358,
  resourcesSustainable: true,
  intakeExemptionConfirmed: false,
  intakeCapacityConfirmed: true,
  applications: 1,
  additionalPersons: 1,
  feesPaid: true,
};
function inspect(id: string, changes: FamilyAnswers = {}, dob = '1990-11-23') {
  const p = evaluateCanadaFull({
    simulationDate: '2026-11-23',
    dateOfBirth: dob,
    locale: 'en',
    federal: { members: [] },
    family: { ...base, ...changes },
  }).columns[0].pathways.find((p) => p.id === 'CA-FAMILY')!;
  return p.checks.find((c) => c.id === `CA-R${id}`)!;
}
function filedFamily(
  family: FamilyAnswers,
  dateOfBirth = '1990-01-01',
  application: Partial<typeof filed> = {},
  simulationDate = '2026-11-23',
  members: FederalMember[] = [],
) {
  return evaluateCanadaFull({
    simulationDate,
    dateOfBirth,
    family: { ...base, filingDate: undefined, ...family },
    federal: {
      ...federal,
      members,
      principal: {
        ...person,
        dateOfBirth,
        exam: {
          instructionOn: '2026-10-23',
          examOn: '2026-11-05',
          panelExamComplete: true,
        },
      },
      applications: {
        'CA-FAMILY': { ...filed, filedOn: '2026-10-20', ...application },
      },
    },
  }).columns[0].pathways.find((p) => p.id === 'CA-FAMILY')!;
}

test.each([
  ['2026-09-01', 'MET'],
  ['2026-04-20', 'MET'],
  ['2026-04-19', 'NOT_MET'],
  ['2026-02-01', 'NOT_MET'],
] as const)(
  'R26 and family sponsorship: current certificate issued %s → %s',
  (certificateIssued, expected) => {
    const result = evaluateCanadaFull({
      simulationDate: '2026-11-23',
      family: { ...base, filingDate: '2026-10-20' },
      dateOfBirth: person.dateOfBirth,
      federal: {
        ...federal,
        applications: { 'CA-FAMILY': { ...filed, filedOn: undefined } },
        principal: {
          ...person,
          exam: { disposition: 'exempt' },
          definitiveChecklistSatisfied: undefined,
          foreignStays: [
            { from: '2024-01-01', currentCountry: true, certificateIssued },
          ],
        },
      },
    }).columns[0].pathways.find((p) => p.id === 'CA-FAMILY')!;
    expect(result.checks.find((c) => c.id === 'CA-R26')?.status).toBe(expected);
    expect(result.status).toBe(expected);
  },
);

test('R73 counts cohabitation up to the family application receipt', () => {
  const partner = {
    relationship: 'common-law',
    cohabitationSince: '2025-11-01',
    deemedCommonLawAccepted: false,
  } as const;
  for (const [filedOn, expected] of [
    ['2026-10-20', 'NOT_MET'],
    ['2026-11-01', 'MET'],
  ] as const) {
    const result = filedFamily(partner, undefined, { filedOn });
    expect(result.checks.find((c) => c.id === 'CA-R24')?.status).toBe('MET');
    expect(result.checks.find((c) => c.id === 'CA-R73')?.status).toBe(expected);
    expect(result.status).toBe(expected);
  }
});

test('R74 and spousal sponsorship check a child who marries during processing even after disclosure', () => {
  const member: FederalMember = {
    ...person,
    relationship: 'child',
    dateOfBirth: '2005-01-01',
    accompanying: true,
    otherAdmissibility: 'clear',
    exam: { disposition: 'exempt' },
  };
  for (const [simulationDate, unmarriedAndUnpartnered, expected] of [
    ['2026-11-05', true, 'MET'],
    ['2026-11-23', false, 'NOT_MET'],
    ['2026-11-23', undefined, 'UNKNOWN'],
  ] as const) {
    const result = filedFamily(
      { child: { ...base.child, unmarriedAndUnpartnered } },
      undefined,
      { changesReported: true },
      simulationDate,
      [member],
    );
    expect(result.checks.find((c) => c.id === 'CA-R20')?.status).toBe('MET');
    expect(result.checks.find((c) => c.id === 'CA-R74')?.status).toBe(expected);
    expect(result.status).toBe(expected);
  }
});

test('R74 evaluates each accompanying sibling from their own answers', () => {
  const child: FederalMember = {
    ...person,
    relationship: 'child',
    dateOfBirth: '2005-01-01',
    accompanying: true,
    unmarriedAndUnpartnered: true,
    otherAdmissibility: 'clear',
    exam: { disposition: 'exempt' },
  };
  for (const [unmarriedAndUnpartnered, expected] of [
    [true, 'MET'],
    [false, 'NOT_MET'],
    [undefined, 'UNKNOWN'],
  ] as const) {
    const result = filedFamily(
      { child: { ...base.child, unmarriedAndUnpartnered: true } },
      undefined,
      undefined,
      undefined,
      [child, { ...child, dateOfBirth: '2006-01-01', unmarriedAndUnpartnered }],
    );
    expect(result.checks.find((c) => c.id === 'CA-R74')?.status).toBe(expected);
    expect(result.status).toBe(expected);
  }
});

const accompanyingMinor: FederalMember = {
  ...person,
  relationship: 'child',
  dateOfBirth: '2016-01-01',
  accompanying: true,
  unmarriedAndUnpartnered: true,
  otherAdmissibility: 'clear',
  exam: { disposition: 'exempt' },
};

test.each([
  [{ custodyAndConsentReady: true }, 'MET'],
  [{ custodyAndConsentReady: false }, 'UNKNOWN'],
  [{}, 'UNKNOWN'],
  [{ relocationAuthority: 'prohibited' }, 'NOT_MET'],
  [{ relocationAuthority: 'no-separate-consent-required' }, 'MET'],
] as const)(
  'R74 and spousal sponsorship: sole accompanying minor %j → %s',
  (answer, expected) => {
    const result = filedFamily(
      { child: { ...base.child, ...answer } },
      undefined,
      undefined,
      undefined,
      [accompanyingMinor],
    );
    const check = result.checks.find((c) => c.id === 'CA-R74')!;
    expect(check.status).toBe(expected);
    expect(result.status).toBe(expected);
    if (expected === 'UNKNOWN')
      expect(check.pendingDetails).toContain('PD-245');
  },
);

test.each([
  [{ custodyAndConsentReady: true }, 'MET'],
  [{}, 'UNKNOWN'],
  [{ relocationAuthority: 'prohibited' }, 'NOT_MET'],
] as const)(
  'R74 and spousal sponsorship: second minor’s own evidence %j → %s',
  (answer, expected) => {
    const result = filedFamily(
      { child: { ...base.child, custodyAndConsentReady: true } },
      undefined,
      undefined,
      undefined,
      [
        { ...accompanyingMinor, custodyAndConsentReady: true },
        { ...accompanyingMinor, dateOfBirth: '2018-06-01', ...answer },
      ],
    );
    expect(result.checks.find((c) => c.id === 'CA-R74')?.status).toBe(expected);
    expect(result.status).toBe(expected);
  },
);

test.each([
  ['2008-10-20', 'MET'],
  ['2008-10-21', 'UNKNOWN'],
] as const)(
  'R74 checks minority at federal filing for a child born %s → %s',
  (dateOfBirth, expected) => {
    const result = filedFamily({}, undefined, undefined, undefined, [
      { ...accompanyingMinor, dateOfBirth },
    ]);
    expect(result.checks.find((c) => c.id === 'CA-R74')?.status).toBe(expected);
    expect(result.status).toBe(expected);
  },
);

test.each([
  ['2007-01-01', {}, 'MET'],
  ['2008-10-20', { custodyAndConsentReady: false }, 'MET'],
  ['2008-10-21', { custodyAndConsentReady: false }, 'UNKNOWN'],
  ['2016-01-01', { custodyAndConsentReady: false }, 'UNKNOWN'],
  [
    '2016-01-01',
    { relocationAuthority: 'no-separate-consent-required' },
    'MET',
  ],
  [
    '2016-01-01',
    { custodyAndConsentReady: true, relocationAuthority: 'prohibited' },
    'NOT_MET',
  ],
] as const)(
  'R74 and direct child sponsorship: born %s, custody evidence %j → %s',
  (dateOfBirth, evidence, expected) => {
    const result = filedFamily(
      {
        relationship: 'child',
        completeApplicationReceived: '2026-10-20',
        child: {
          ...base.child,
          parentageConfirmed: true,
          unmarriedAndUnpartnered: true,
          ...evidence,
        },
      },
      dateOfBirth,
    );
    const check = result.checks.find((c) => c.id === 'CA-R74')!;
    expect(check.status).toBe(expected);
    expect(result.status).toBe(expected);
    if (expected === 'UNKNOWN')
      expect(check.pendingDetails).toContain('PD-245');
  },
);

test('R74 locks child age on confirmed complete receipt, including a later resubmission', () => {
  const child: FamilyAnswers = {
    relationship: 'child',
    child: {
      ...base.child,
      parentageConfirmed: true,
      custodyAndConsentReady: true,
      unmarriedAndUnpartnered: true,
      dependentBeforeCutoffAndContinuing: false,
    },
  };
  for (const [
    applicationEvidenceComplete,
    completeApplicationReceived,
    expected,
  ] of [
    [true, undefined, 'MET'],
    [undefined, undefined, 'UNKNOWN'],
    [true, '2026-11-05', 'NOT_MET'],
  ] as const) {
    const result = filedFamily(
      { ...child, completeApplicationReceived },
      '2004-11-01',
      {
        applicationEvidenceComplete,
      },
    );
    expect(result.checks.find((c) => c.id === 'CA-R74')?.status).toBe(expected);
    expect(result.status).toBe(expected);
  }
});

test('sponsor at age 18, abroad or previously sponsored; suspension and defaults', () => {
  expect(inspect('71', { sponsorBirthDate: '2008-11-23' }).status).toBe('MET');
  expect(inspect('71', { sponsorBirthDate: '2008-11-24' }).status).toBe(
    'NOT_MET',
  );
  const foreign = { sponsorInCanada: false, returnToCanadaConfirmed: true };
  expect(inspect('71', foreign).status).toBe('MET');
  expect(inspect('71', { ...foreign, sponsorStatus: 'pr' }).status).toBe(
    'NOT_MET',
  );
  expect(inspect('71', { sponsorStatus: 'registered-indian' }).status).toBe(
    'UNKNOWN',
  );
  for (const [start, status] of [
    ['2021-11-23', 'MET'],
    ['2021-11-24', 'NOT_MET'],
  ]) {
    expect(
      inspect('71', {
        sponsorPreviouslySponsoredAsPartner: true,
        sponsorContinuousPrOrCitizenSince: start,
      }).status,
    ).toBe(status);
  }
  expect(inspect('72').status).toBe('MET');
  expect(
    inspect('72', { sponsor: { ...base.sponsor, immigrationDebtClear: false } })
      .status,
  ).toBe('NOT_MET');
  expect(
    inspect('72', {
      sponsor: { ...base.sponsor, criminalBarCleared: undefined },
    }).pendingDetails,
  ).toContain('PD-243');
});
test('12 consecutive months, conjugal outside Canada, dependent child lock-in at 22', () => {
  const co = {
    relationship: 'common-law',
    cohabitationSince: '2025-11-23',
    deemedCommonLawAccepted: false,
  } as const;
  expect(inspect('73', co).status).toBe('MET');
  expect(inspect('73', { ...co, cohabitationSince: '2025-11-24' }).status).toBe(
    'NOT_MET',
  );
  const conj = {
    relationship: 'conjugal',
    partnershipSince: '2025-11-23',
    legalOrPracticalBarriersConfirmed: true,
    sponsoredOutsideCanada: true,
  } as const;
  expect(inspect('73', conj).status).toBe('MET');
  expect(inspect('73', { ...conj, sponsoredOutsideCanada: false }).status).toBe(
    'NOT_MET',
  );
  const kid = {
    relationship: 'child',
    completeApplicationReceived: '2026-11-23',
    child: {
      ...base.child,
      unmarriedAndUnpartnered: true,
      parentageConfirmed: true,
      custodyAndConsentReady: true,
      dependentBeforeCutoffAndContinuing: false,
      unableToSupportSelfDueToCondition: false,
    },
  } as const;
  expect(inspect('74', kid, '2004-11-24').status).toBe('MET');
  expect(inspect('74', kid, '2004-11-23').status).toBe('NOT_MET');
  expect(
    inspect(
      '74',
      {
        ...kid,
        child: {
          ...kid.child,
          dependentBeforeCutoffAndContinuing: true,
          unableToSupportSelfDueToCondition: true,
        },
      },
      '2004-11-23',
    ).status,
  ).toBe('MET');
});
test('inland class and lack-of-status decision are independent of a genuine relationship', () => {
  const inland = {
    applicationClass: 'inland',
    cohabitingInCanada: true,
    temporaryStatusValid: false,
  } as const;
  expect(
    inspect('75', { ...inland, lackOfStatusPolicy: 'requested' }).status,
  ).toBe('UNKNOWN');
  expect(
    inspect('75', { ...inland, lackOfStatusPolicy: 'accepted' }).status,
  ).toBe('MET');
  expect(
    inspect('75', {
      ...inland,
      relationship: 'conjugal',
      lackOfStatusPolicy: 'accepted',
    }).status,
  ).toBe('NOT_MET');
});
test('federal undertaking: only nested dependants trigger MNI and the higher eligible income counts', () => {
  expect(inspect('76').status).toBe('MET');
  const f = {
    multigenerationalDependants: true,
    federalIncome: {
      unduplicatedHouseholdSize: 8,
      eligibleNoaIncome: 89007,
      eligibleLastYearIncome: 89008,
    },
  };
  // 7-person row 80,784 + 8,224 = 89,008.
  expect(inspect('76', f).explanation).toContain('89008');
  expect(inspect('76', f).status).toBe('MET');
  expect(
    inspect('76', {
      ...f,
      federalIncome: { ...f.federalIncome, eligibleLastYearIncome: 89007 },
    }).status,
  ).toBe('NOT_MET');
  // IMM 1283's 2025 table has no end date: it applies until IRCC updates it.
  const on = (filingDate: string, eligibleLastYearIncome = 89008) =>
    inspect('76', {
      ...f,
      filingDate,
      federalIncome: { ...f.federalIncome, eligibleLastYearIncome },
    });
  const earlier = on('2025-07-28');
  expect(earlier.status).toBe('UNKNOWN');
  expect(earlier.pendingDetails).toContain('PD-248');
  expect(earlier.explanation).not.toContain('CAD');
  for (const date of ['2025-07-29', '2026-12-31', '2027-01-01', '2028-06-30'])
    expect([on(date).status, on(date, 89007).status], date).toEqual([
      'MET',
      'NOT_MET',
    ]);
  expect(on('2027-01-01').explanation).toContain(
    'updated 2025-07-29, requires CAD 89008; a newer IRCC table',
  );
  expect(
    inspect(
      '76',
      { relationship: 'child', permanentResidenceDate: '2026-11-23' },
      '2007-11-23',
    ).explanation,
  ).toContain('2032-11-23');
});
test('Québec undertaking, income tables, income-only base amount and separate sponsored groups', () => {
  const input = {
    quebec: true,
    province: qc,
    multigenerationalDependants: true,
  };
  for (const id of ['77', '78', '79', '80'])
    expect(inspect(id, input).status, id).toBe('MET');
  const lateNotice = filedFamily({
    quebec: true,
    province: {
      ...qc,
      submissionDate: '2026-11-19',
      letterDate: '2026-11-20',
      intakeExemptionConfirmed: true,
    },
  });
  expect(lateNotice.checks.find((c) => c.id === 'CA-R77')?.status).toBe(
    'NOT_MET',
  );
  expect(lateNotice.checks.find((c) => c.id === 'CA-R79')?.status).toBe('MET');
  expect(lateNotice.status).toBe('NOT_MET');
  expect(
    inspect('77', { ...input, province: { ...qc, mifiDecision: 'pending' } })
      .status,
  ).toBe('UNKNOWN');
  expect(
    inspect('77', { ...input, province: { ...qc, mifiDecision: 'refused' } })
      .status,
  ).toBe('NOT_MET');
  expect(
    inspect(
      '77',
      { ...input, relationship: 'child', permanentResidenceDate: '2026-11-23' },
      '2011-11-23',
    ).explanation,
  ).toContain('2036-11-23');
  // A = 29,642. B for one adult with one minor = 29,131.
  expect(inspect('78', input).explanation).toContain('58773');
  expect(
    inspect('78', {
      ...input,
      province: {
        ...qc,
        eligibleCanadianIncome: 29641,
        eligibleCanadianAssets: 2000000,
      },
    }).status,
  ).toBe('NOT_MET');
  // A = 29,642; B1 = 10,261; B2 = 38,450 + 10,107 + 2,823.
  const groups = [
    { adults: 0, children: 1 },
    { adults: 3, children: 3 },
  ];
  expect(
    inspect('78', {
      ...input,
      province: {
        ...qc,
        sponsoredGroups: groups,
        eligibleCanadianIncome: 91283,
      },
    }).explanation,
  ).toContain('91283');
});
// SRC-275 calculating-income and SRC-830 Annexes B and D (PDF pp.6–8). The
// amounts below for more people are also those of the ministry's calculator.
test.each([
  // Submitted, own household, sponsored group: table A and A + B.
  ['2026-12-31', 1, { adults: 1, children: 1 }, 29642, 29642 + 29131],
  ['2027-01-01', 1, { adults: 1, children: 1 }, 30576, 30576 + 30049],
  ['2027-12-31', 1, { adults: 1, children: 1 }, 30576, 30576 + 30049],
  ['2027-01-01', 5, { adults: 0, children: 1 }, 65229, 65229 + 10584],
  ['2027-01-01', 6, { adults: 0, children: 3 }, 71849, 71849 + 22964],
  ['2027-01-01', 2, { adults: 1, children: 3 }, 41275, 41275 + 37814],
  ['2027-01-01', 3, { adults: 2, children: 3 }, 50957, 50957 + 42583],
  ['2027-01-01', 4, { adults: 3, children: 3 }, 58609, 58609 + 53008],
] as const)(
  'Québec sponsor income for an undertaking submitted on %s by a household of %i',
  (submissionDate, ownHouseholdSize, group, own, total) => {
    const income = (eligibleCanadianIncome: number) =>
      inspect('78', {
        quebec: true,
        multigenerationalDependants: true,
        province: {
          ...qc,
          submissionDate,
          ownHouseholdSize,
          sponsoredGroups: [group],
          eligibleCanadianIncome,
          eligibleCanadianAssets: 0,
        },
      });
    const met = income(total);
    expect(met.status).toBe('MET');
    expect(met.explanation).toContain(
      `${submissionDate.slice(0, 4)} amounts A: CAD ${own}; A+B: CAD ${total}.`,
    );
    expect(met.pendingDetails).toBeUndefined();
    expect(income(total - 1).status).toBe('NOT_MET');
  },
);
test('Québec sponsor income stays open for a year with no published tables', () => {
  const unpublished = inspect('78', {
    quebec: true,
    multigenerationalDependants: true,
    province: {
      ...qc,
      submissionDate: '2028-01-01',
      eligibleCanadianIncome: 200000,
    },
  });
  expect(unpublished.status).toBe('UNKNOWN');
  expect(unpublished.pendingDetails).toContain('PD-680');
  expect(unpublished.explanation).toContain('for 2028');
  expect(unpublished.explanation).not.toMatch(/A\+B: CAD/);
});
// SRC-834: GPI 3.1 §6.3.4 (p.28) divides assets by the years of the undertaking,
// three for a partner; §5.8 (pp.18–19) sets a child's by age at landing. Here
// the income covers table A, and table B asks for 29,131 a year.
test.each([
  // A partner alone: three years.
  ['spouse', 0, [], 3 * 29131 - 1, 'NOT_MET'],
  ['spouse', 0, [], 3 * 29131, 'MET'],
  // With a child under 16, ten years or until 18.
  ['spouse', 1, ['2016-11-23'], 3 * 29131 - 1, 'NOT_MET'],
  ['spouse', 1, ['2016-11-23'], 3 * 29131, 'UNKNOWN'],
  ['spouse', 1, ['2016-11-23'], 10 * 29131 - 1, 'UNKNOWN'],
  ['spouse', 1, ['2016-11-23'], 10 * 29131, 'MET'],
  ['spouse', 1, ['2020-11-23'], 12 * 29131 - 1, 'UNKNOWN'],
  ['spouse', 1, ['2020-11-23'], 12 * 29131, 'MET'],
  // A date of birth is missing: up to 18 years.
  ['spouse', 2, ['2016-11-23'], 18 * 29131 - 1, 'UNKNOWN'],
  ['spouse', 2, ['2016-11-23'], 18 * 29131, 'MET'],
  // A child of 20 alone: until 25, or three years on a later landing.
  ['child', 0, [], 3 * 29131 - 1, 'NOT_MET'],
  ['child', 0, [], 5 * 29131 - 1, 'UNKNOWN'],
  ['child', 0, [], 5 * 29131, 'MET'],
] as const)(
  'Québec assets of a %s sponsor with %i others born %j: %i → %s',
  (
    relationship,
    additionalPersons,
    births,
    eligibleCanadianAssets,
    expected,
  ) => {
    const income = inspect(
      '78',
      {
        quebec: true,
        multigenerationalDependants: true,
        relationship,
        province: {
          ...qc,
          additionalPersons,
          additionalSponsoredBirthDates: [...births],
          eligibleCanadianAssets,
        },
      },
      '2006-11-23',
    );
    expect(income.status).toBe(expected);
    if (expected === 'UNKNOWN')
      expect(income.pendingDetails).toEqual(['PD-255', 'PD-683']);
  },
);
test('the Québec income result shows the assets a year', () => {
  const income = (changes: FamilyAnswers['province']) =>
    inspect('78', {
      quebec: true,
      multigenerationalDependants: true,
      province: { ...qc, ...changes },
    }).explanation;
  expect(
    income({ additionalPersons: 0, eligibleCanadianAssets: 100000 }),
  ).toContain('Your assets over 3 years give CAD 33333 a year.');
  expect(income({ eligibleCanadianAssets: 100000 })).toContain(
    'CAD 33333 a year for the shortest possible term, 3 years, and CAD 5555 a year for the longest, 18 years.',
  );
  // Assets never count towards table A, so no term can help there.
  expect(
    income({ eligibleCanadianIncome: 29641, eligibleCanadianAssets: 100000 }),
  ).not.toContain('PD-683');
});
// SRC-834: GPI 3.1 §6.3.4 (p.29) counts earlier undertakings at the amounts in
// force at the examination, and art. 77 looks at the 12 months before it. Which
// year's amounts apply to the rest is open (PD-682), so an undertaking filed in
// 2026 and undecided in a later year is checked against both years: A is 29,642
// then 30,576, and A + B 58,773 then 60,625.
const undecided = (
  submissionDate: string,
  simulationDate: string,
  changes: FamilyAnswers['province'],
  locale: 'zh-CN' | 'en' = 'en',
) =>
  evaluateCanadaFull({
    simulationDate,
    locale,
    federal: { members: [] },
    family: {
      ...base,
      quebec: true,
      multigenerationalDependants: true,
      province: {
        ...qc,
        submissionDate,
        mifiDecision: 'pending',
        // A partner alone: assets are divided by three years.
        additionalPersons: 0,
        ...changes,
      },
    },
  })
    .columns[0].pathways.find((p) => p.id === 'CA-FAMILY')!
    .checks.find((c) => c.id === 'CA-R78')!;
const filedIn2026 = (
  simulationDate: string,
  changes: FamilyAnswers['province'],
  locale?: 'zh-CN' | 'en',
) => undecided('2026-12-31', simulationDate, changes, locale);
const amounts2026 = '2026 amounts A: CAD 29642; A+B: CAD 58773.';
const amounts2027 = '2027 amounts A: CAD 30576; A+B: CAD 60625.';
test.each([
  [60625, 0, 'MET', 'reach the amounts of both years', '两年的数额都够'],
  [60624, 0, 'UNKNOWN', 'not those of 2027', '不够 2027 年的'],
  [58773, 0, 'UNKNOWN', 'not those of 2027', '不够 2027 年的'],
  [58772, 0, 'NOT_MET', 'short even of the 2026', '连 2026 年的数额都不够'],
  [30576, 3 * 30049, 'MET', 'reach the amounts of both years', '都够'],
  [30576, 3 * 30049 - 1, 'UNKNOWN', 'not those of 2027', '不够 2027 年的'],
  // Assets never count towards table A.
  [30575, 3 * 40000, 'UNKNOWN', 'not those of 2027', '不够 2027 年的'],
  [29641, 3 * 40000, 'NOT_MET', 'short even of the 2026', '连 2026 年的'],
] as const)(
  'a Québec sponsor on CAD %i with CAD %i in assets, filed in 2026 and undecided in 2027 → %s',
  (eligibleCanadianIncome, eligibleCanadianAssets, status, en, zh) => {
    const means = { eligibleCanadianIncome, eligibleCanadianAssets };
    const income = filedIn2026('2027-01-01', means);
    expect(income.status).toBe(status);
    expect(income.explanation).toContain(`${amounts2026} ${amounts2027}`);
    expect(income.explanation).toContain(en);
    expect(filedIn2026('2027-01-01', means, 'zh-CN').explanation).toContain(zh);
    expect(income.pendingDetails).toEqual(
      status === 'UNKNOWN' ? ['PD-255', 'PD-682'] : undefined,
    );
  },
);
test('only what still leaves both years’ Québec amounts open is listed as pending', () => {
  // Enough for both years: nothing is left but the sponsor's own confirmation.
  expect(
    filedIn2026('2027-01-01', {
      eligibleCanadianIncome: 60625,
      resourcesSustainable: undefined,
    }),
  ).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-255'] });
  // 28,197 a year over the longest term, 18 years, covers table B in 2026. In
  // 2027 it takes 30,049, which only a shorter term gives.
  expect(
    filedIn2026('2027-01-01', {
      eligibleCanadianIncome: 30576,
      eligibleCanadianAssets: 18 * 28197,
      additionalPersons: 1,
    }),
  ).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-255', 'PD-682', 'PD-683'],
  });
});
test('Québec income uses the filing year alone once decided or examined that year, and waits for unpublished amounts', () => {
  const enoughIn2026 = {
    eligibleCanadianIncome: 58773,
    eligibleCanadianAssets: 0,
  };
  const sameYear = filedIn2026('2026-12-31', enoughIn2026);
  expect(sameYear.status).toBe('MET');
  expect(sameYear.explanation).toContain('if that runs into another year');
  expect(sameYear.explanation).not.toContain('2027 amounts');
  expect(
    filedIn2026('2027-01-01', { ...enoughIn2026, mifiDecision: 'approved' })
      .status,
  ).toBe('MET');
  expect(
    filedIn2026('2027-01-01', { ...enoughIn2026, mifiDecision: undefined })
      .status,
  ).toBe('UNKNOWN');
  // The 2028 amounts are not published, but they will not be lower.
  const in2028 = filedIn2026('2028-01-01', {
    eligibleCanadianIncome: 200000,
  });
  expect(in2028).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-255', 'PD-680', 'PD-682'],
  });
  expect(in2028.explanation).toContain('income tables for 2028');
  expect(in2028.explanation).toContain(amounts2026);
  const means = { ...enoughIn2026, eligibleCanadianIncome: 58772 };
  const short = filedIn2026('2028-01-01', means);
  expect(short.status).toBe('NOT_MET');
  expect(short.explanation).not.toContain('income tables for 2028');
  // The result says that it rests on the 2028 amounts not being lower. Art. 112
  // (SRC-834, PDF p.30) only ties them to the change in prices.
  expect(short.explanation).toContain('The 2028 tables are not published yet');
  expect(filedIn2026('2028-01-01', means, 'zh-CN').explanation).toContain(
    '2028 年的收入表还没有公布，这里按数额逐年上调推断',
  );
  expect(short.sources.map(({ locator }) => locator)).toContainEqual(
    expect.stringContaining('art. 112'),
  );
  // The 2027 amounts are published: nothing is assumed about them.
  expect(filedIn2026('2027-01-01', means).explanation).not.toContain(
    'not published yet',
  );
});
// SRC-856 (2025 edition) p.3: 29,047 for one person, 28,546 for an adult and a
// child, 57,593 in all.
test.each([
  ['2025-12-31', '2025-12-31', 57593, 'MET'],
  ['2025-12-31', '2025-12-31', 57592, 'NOT_MET'],
  ['2025-12-31', '2026-01-01', 58773, 'MET'],
  ['2025-01-01', '2026-12-31', 58772, 'UNKNOWN'],
  ['2025-01-01', '2026-12-31', 57593, 'UNKNOWN'],
  ['2025-01-01', '2026-12-31', 57592, 'NOT_MET'],
  ['2025-06-30', '2027-06-30', 60625, 'MET'],
  ['2025-06-30', '2027-06-30', 60624, 'UNKNOWN'],
  ['2025-06-30', '2028-01-01', 200000, 'UNKNOWN'],
  ['2025-06-30', '2028-01-01', 57592, 'NOT_MET'],
  // The amounts of 2024 are not recorded.
  ['2024-12-31', '2026-06-30', 200000, 'UNKNOWN'],
  ['2024-12-31', '2026-06-30', 100, 'UNKNOWN'],
] as const)(
  'a Québec undertaking filed on %s and undecided on %s, on CAD %i a year → %s',
  (submissionDate, simulationDate, eligibleCanadianIncome, status) => {
    const income = (changes?: FamilyAnswers['province']) =>
      undecided(submissionDate, simulationDate, {
        eligibleCanadianIncome,
        eligibleCanadianAssets: 0,
        ...changes,
      });
    const { status: result, explanation, pendingDetails } = income();
    expect(result).toBe(status);
    const recorded = submissionDate.startsWith('2025');
    expect(
      explanation.includes('2025 amounts A: CAD 29047; A+B: CAD 57593.'),
    ).toBe(recorded);
    expect(pendingDetails?.includes('PD-682') ?? false).toBe(
      status === 'UNKNOWN',
    );
    // Means that cannot last fail any recorded amounts, and a decided
    // undertaking looks at the year it was filed alone.
    expect(income({ resourcesSustainable: false }).status).toBe(
      recorded ? 'NOT_MET' : 'UNKNOWN',
    );
    expect(income({ mifiDecision: 'approved' }).status).toBe(
      !recorded
        ? 'UNKNOWN'
        : eligibleCanadianIncome >= 57593
          ? 'MET'
          : 'NOT_MET',
    );
  },
);
// GPI 3.1 §6.3.4 (SRC-834, p.29): an earlier undertaking takes the Annexe D in
// force at the examination, whichever year applies to the rest. One adult is
// 21,246 in 2025 and 21,682 in 2026.
test.each([
  [79000, 1, 'NOT_MET'],
  [79274, 1, 'NOT_MET'],
  [79275, 1, 'UNKNOWN'],
  [80454, 1, 'UNKNOWN'],
  [80455, 1, 'MET'],
  // Both groups are new, or it is not said how many are.
  [78838, 2, 'NOT_MET'],
  [78839, 2, 'UNKNOWN'],
  [78839, 3, 'UNKNOWN'],
  [78839, undefined, 'UNKNOWN'],
] as const)(
  'an earlier undertaking counts at the examination year’s amounts: CAD %i, %s application(s) → %s',
  (eligibleCanadianIncome, applications, status) => {
    const family = { adults: 1, children: 1 };
    const alone = { adults: 1, children: 0 };
    const income = (
      sponsoredGroups: (typeof family)[],
      locale?: 'zh-CN' | 'en',
    ) =>
      undecided(
        '2025-12-31',
        '2026-01-01',
        {
          eligibleCanadianIncome,
          eligibleCanadianAssets: 0,
          applications,
          sponsoredGroups,
        },
        locale,
      );
    const { status: result, explanation } = income([family, alone]);
    expect(result).toBe(status);
    expect(income([alone, family]).status).toBe(status);
    expect(explanation).toContain('2026 amounts A: CAD 29642; A+B: CAD 80455.');
    const mixed =
      '2025 amounts (with earlier undertakings at those of 2026) A: CAD 29047; A+B: CAD 79275 (the lowest it can be, as the groups do not say which';
    expect(explanation.includes(mixed)).toBe(applications === 1);
    expect(
      income([family, alone], 'zh-CN').explanation.includes(
        '2025 年的数额（以前的承诺按 2026 年的） A: CAD 29047; A+B: CAD 79275（没有标明哪一组是以前的承诺，按总额最低的算）.',
      ),
    ).toBe(applications === 1);
    expect(explanation.includes('do not say')).toBe(applications === 1);
    if (applications === 1 && status !== 'MET') {
      const [en, zh] =
        status === 'NOT_MET'
          ? ['short even of the', '连 2025 年的数额（以前的承诺按 2026 年的）']
          : ['reach the', '够 2025 年的数额（以前的承诺按 2026 年的）'];
      expect(explanation).toContain(
        `${en} 2025 amounts (with earlier undertakings at those of 2026)`,
      );
      expect(income([family, alone], 'zh-CN').explanation).toContain(zh);
    }
    // Two alike: the total does not depend on which one is new.
    expect(income([alone, alone]).explanation).not.toContain('do not say');
  },
);
describe('groups marked as earlier undertakings, or as new', () => {
  const family = { adults: 1, children: 1 };
  const alone = { adults: 1, children: 0 };
  const income = (
    sponsoredGroups: NonNullable<FamilyAnswers['province']>['sponsoredGroups'],
    eligibleCanadianIncome: number,
    applications: number | undefined = 1,
  ) =>
    undecided('2025-12-31', '2026-01-01', {
      eligibleCanadianIncome,
      eligibleCanadianAssets: 0,
      applications,
      sponsoredGroups,
    });
  const earlier = { earlierUndertaking: true };
  const added = { earlierUndertaking: false };

  // 29,047 + 28,546 + 21,682, or 29,047 + 29,131 + 21,246: whatever the number
  // of applications.
  test.each([1, 2, undefined])('the total is exact (%s applications)', (n) => {
    for (const [groups, total] of [
      [
        [
          { ...family, ...added },
          { ...alone, ...earlier },
        ],
        79275,
      ],
      [
        [
          { ...family, ...earlier },
          { ...alone, ...added },
        ],
        79424,
      ],
      [
        [
          { ...family, ...added },
          { ...alone, ...added },
        ],
        78839,
      ],
    ] as const) {
      const statuses = [total - 1, total].map(
        (means) => income([...groups], means, n).status,
      );
      expect(statuses).toEqual(['NOT_MET', 'UNKNOWN']);
      const { explanation } = income([...groups], total, n);
      expect(explanation).toContain(`A+B: CAD ${total}.`);
      expect(explanation).not.toContain('do not say');
    }
  });

  test('one answer can settle the rest; otherwise the lowest total', () => {
    // One application, and the new group is known: the other is earlier.
    expect(
      income([family, { ...alone, ...added }], 79424).explanation,
    ).toContain('A+B: CAD 79424.');
    // More marked as new than there are applications: all others are earlier.
    const two = { ...family, ...added };
    expect(income([two, two, alone, alone], 1).explanation).toContain(
      `A+B: CAD ${29047 + 2 * 28546 + 2 * 21682}.`,
    );
    // One known to be earlier, one of the two others new.
    const three = income([{ ...alone, ...earlier }, family, alone], 1);
    expect(three.explanation).toContain(
      `A+B: CAD ${29047 + 21682 + 28546 + 21682} (the lowest it can be`,
    );
  });
});
test('only an application examined in a later year mixes the amounts', () => {
  const groups = [
    { adults: 1, children: 1 },
    { adults: 1, children: 0 },
  ];
  const total = (
    submissionDate: string,
    simulationDate: string,
    changes?: FamilyAnswers['province'],
  ) =>
    undecided(submissionDate, simulationDate, {
      eligibleCanadianAssets: 0,
      sponsoredGroups: groups,
      ...changes,
    }).explanation;
  const at = (year: number, own: number, all: number) =>
    `${year} amounts A: CAD ${own}; A+B: CAD ${all}.`;
  // Decided, and filed at a date still to come.
  expect(
    total('2025-12-31', '2026-01-01', { mifiDecision: 'approved' }),
  ).toContain(at(2025, 29047, 78839));
  expect(total('2027-01-01', '2026-12-31')).toContain(at(2027, 30576, 82990));
  // The amounts of 2028 are not published: the total is at least this.
  expect(total('2027-12-31', '2028-01-01')).toContain(at(2027, 30576, 82990));
});
// Every amount of the 2025 edition's Annexe D, by adults and children.
test('the 2025 amounts for people sponsored follow the published grid', () => {
  const rows = [
    [10055, 15935, 21248, 26561, 31874, 37187, 42500, 47813, 53126],
    [21246, 28546, 32234, 35918, 39602, 43286, 46970, 50654, 54338, 58022],
    [31157, 34902, 37678, 40444, 43210, 45976, 48742, 51508, 54274, 57040],
    [41061, 44806, 47582, 50348, 53114, 55880, 58646, 61412, 64178, 66944],
    [100485, 104230, 107006, 109772, 112538, 115304, 118070, 120836, 123602],
  ];
  const adults = [0, 1, 2, 3, 9];
  const total = (sponsoredGroups: { adults: number; children: number }[]) =>
    undecided('2025-06-30', '2025-06-30', {
      eligibleCanadianIncome: 1,
      eligibleCanadianAssets: 0,
      ownHouseholdSize: 18,
      sponsoredGroups,
    }).explanation;
  for (const [i, row] of rows.entries())
    for (const [n, amount] of row.entries())
      expect(
        total([{ adults: adults[i], children: i ? n : n + 1 }]),
        `${adults[i]} adults, column ${n}`,
      ).toContain(`A: CAD 143724; A+B: CAD ${143724 + amount}.`);
});
test('Québec intake separates schedule, actual capacity, exemptions and fees', () => {
  const phase = (p: FamilyAnswers['province']) => ({
    quebec: true,
    province: { ...qc, ...p },
  });
  for (const [simulationDate, submissionDate, letterDate, expected] of [
    ['2026-11-23', undefined, '2025-06-30', 'UNKNOWN'],
    ['2026-11-23', '2026-11-23', '2025-06-30', 'MET'],
    ['2026-11-23', '2026-11-23', '2025-07-01', 'NOT_MET'],
    ['2026-11-23', '2027-01-01', '2025-08-31', 'UNKNOWN'],
    ['2027-01-01', '2027-01-01', '2025-08-31', 'MET'],
  ] as const) {
    const result = filedFamily(
      phase({ submissionDate, letterDate }),
      undefined,
      undefined,
      simulationDate,
    );
    expect(result.checks.find((c) => c.id === 'CA-R79')?.status).toBe(expected);
    expect(result.checks.find((c) => c.id === 'CA-R77')?.status).toBe(
      submissionDate && submissionDate <= simulationDate ? 'MET' : 'UNKNOWN',
    );
    expect(result.status).toBe(expected);
  }
  expect(
    inspect('79', phase({ intakeCapacityConfirmed: undefined })).pendingDetails,
  ).toContain('PD-256');
  expect(inspect('79', phase({ letterDate: '2028-06-01' })).status).toBe(
    'UNKNOWN',
  );
  expect(
    inspect('79', {
      ...phase({ submissionDate: undefined, intakeCapacityConfirmed: false }),
      relationship: 'child',
    }).status,
  ).toBe('MET');
  expect(inspect('80', phase({})).explanation).toContain('470');
  expect(
    inspect('80', phase({ applications: 2, additionalPersons: 0 })).explanation,
  ).toContain('670');
  expect(inspect('80', phase({ feesPaid: false })).status).toBe('NOT_MET');
  // SRC-830 p.1: 346 and 139 from January 1, 2027, by filing date.
  for (const [submissionDate, first, total] of [
    ['2026-12-31', '335', '470'],
    ['2027-01-01', '346', '485'],
    ['2027-12-31', '346', '485'],
  ] as const) {
    const fee = inspect('80', phase({ submissionDate }));
    expect(fee.status, submissionDate).toBe('MET');
    expect(fee.explanation).toContain(`CAD ${first}, plus`);
    expect(fee.explanation).toContain(`Total CAD ${total}.`);
  }
  const unpublished = inspect('80', phase({ submissionDate: '2028-01-01' }));
  expect(unpublished.status).toBe('UNKNOWN');
  expect(unpublished.pendingDetails).toContain('PD-258');
  expect(unpublished.explanation).not.toMatch(/CAD/);
});

test('the Ebola note leaves a met sponsorship met', () => {
  const met = filedFamily({});
  expect(met.checks.map(({ id }) => id)).toContain('CA-R81');
  expect(met.status).toBe('MET');
});

test('sponsor conviction exception turns on jurisdiction and the fifth anniversary', () => {
  const conviction = {
    jurisdiction: 'foreign',
    sentenceCompletedOn: '2021-11-23',
    finalAcquittal: false,
    foreignRehabilitationConfirmed: true,
  } as const;
  const sponsor = { ...base.sponsor, conviction };
  expect(inspect('72', { sponsor }).status).toBe('MET');
  expect(
    inspect('72', {
      sponsor: {
        ...sponsor,
        conviction: { ...conviction, sentenceCompletedOn: '2021-11-24' },
      },
    }).status,
  ).toBe('NOT_MET');
  expect(
    inspect('72', {
      sponsor: {
        ...sponsor,
        conviction: {
          ...conviction,
          foreignRehabilitationConfirmed: undefined,
        },
      },
    }).status,
  ).toBe('UNKNOWN');
  expect(
    inspect('72', {
      sponsor: { ...base.sponsor, noProceedingSuspension: false },
    }).status,
  ).toBe('UNKNOWN');
  expect(
    inspect('72', {
      quebec: true,
      sponsor: { ...base.sponsor, immigrationDebtClear: false },
    }).status,
  ).toBe('NOT_MET');
  expect(
    inspect(
      '77',
      {
        quebec: true,
        province: {
          ...qc,
          integrationPlanIfRequiredSigned: false,
          additionalSponsoredBirthDates: ['2000-01-01'],
        },
      },
      '2011-11-23',
    ).status,
  ).toBe('NOT_MET');
});

// recheck-84 #2: the prior declaration bar in IRPR s.117(9)(d) concerns the
// family members being sponsored (SRC-261b; SRC-274b/c). With no
// accompanying child confirmed, a partner sponsorship has no child to check.
test.each([
  ['no children', [], {}, 'MET'],
  [
    'a child who stays behind',
    [{ ...accompanyingMinor, accompanying: false }],
    {},
    'MET',
  ],
  [
    'an accompanying child',
    [accompanyingMinor],
    { child: { custodyAndConsentReady: true } },
    'UNKNOWN',
  ],
  ['a directly sponsored child', [], { relationship: 'child' }, 'UNKNOWN'],
] as [string, FederalMember[], FamilyAnswers, string][])(
  'R74 prior declaration, left unanswered, with %s',
  (_, members, changes, expected) => {
    const result = filedFamily(
      { child: undefined, ...changes },
      undefined,
      undefined,
      undefined,
      members,
    );
    expect(result.checks.find((c) => c.id === 'CA-R74')?.status).toBe(expected);
    // Non-accompanying members still need their own federal checks.
    if (!members.length && expected === 'MET')
      expect(result.status).toBe('MET');
  },
);

test('task 148: R74 notes the expired R117(9)(d) public policy (SRC-570)', () => {
  const check = filedFamily({}).checks.find((c) => c.id === 'CA-R74')!;
  expect(check.explanation).toContain('2026-09-10');
  expect(check.explanation).toContain('117(9)(d)');
  expect(check.sources.map((s) => s.srcId)).toContain('SRC-570');
  // review148-1 #3: both statutory exceptions, the class-specific sponsor
  // scope and the "would not have made the sponsor ineligible" condition.
  expect(check.explanation).toContain('s.117(10)');
  expect(check.explanation).toContain('s.125(2)');
  expect(check.explanation).toContain('不会使担保人');
  const en = evaluateCanadaFull({
    simulationDate: '2026-11-23',
    dateOfBirth: '1990-01-01',
    locale: 'en',
    family: { ...base, filingDate: undefined },
    federal,
  })
    .columns[0].pathways.find((p) => p.id === 'CA-FAMILY')!
    .checks.find((c) => c.id === 'CA-R74')!;
  expect(en.explanation).toContain(
    'a family-class spouse, common-law partner, conjugal partner or dependent child, or an SCLPC spouse or common-law partner',
  );
  expect(en.explanation).toContain('must not have made the sponsor ineligible');
  // review148-2 risk: applications received before 2019-05-31 qualify only
  // if still in process then or later reconsidered or sent back.
  expect(check.explanation).toContain('2019-05-31');
  expect(check.explanation).toContain('发回重审');
  expect(en.explanation).toContain('sent back for redetermination');
  // review148-3: the statutory wording — a non-accompanying family member at
  // the sponsor's own PR application who was not examined; declaring alone
  // does not avoid it.
  expect(check.explanation).not.toContain('未经申报');
  expect(check.explanation).toContain('不随行家庭成员且未接受检查');
  expect(check.explanation).toContain('是否申报不改变这一条的适用条件');
  expect(en.explanation).toContain(
    'was the sponsor’s non-accompanying family member at any point in that period and was never examined in that application',
  );
  expect(en.explanation).toContain('regardless of declaration');
  // review148-5: the boundary is a final decision made before 2019-05-31,
  // and the after-deadline send-back clause covers only receipts in the
  // policy period (SRC-570).
  expect(check.explanation).toContain(
    '2019-05-31 前收件、且在该日前尚无最终决定的申请，符合时间条件',
  );
  expect(check.explanation).toContain(
    '2019-05-31 至 2026-09-10 收件的申请，符合时间条件，包括上诉或司法复核后在 2026-09-10 之后发回重审的申请',
  );
  expect(check.explanation).toContain(
    '该期间内待重新考虑，或上诉或司法复核获准后在该期间内发回 IRCC 作新决定的申请，也符合时间条件',
  );
  expect(en.explanation).toContain(
    'received before 2019-05-31 with no final decision made before that date',
  );
  expect(en.explanation).toContain(
    'received from 2019-05-31 to 2026-09-10 meets it, including one sent back for redetermination after 2026-09-10',
  );
  for (const text of [check.explanation, en.explanation]) {
    expect(text).not.toContain('当日已结案');
    expect(text).not.toContain('当日仍在审');
    expect(text).not.toContain('不影响');
    expect(text).not.toContain('closed by that date');
    expect(text).not.toContain('does not change that');
  }
});

// review148-4 #2: a sponsor who never applied for permanent residence (for
// example a Canadian citizen by birth) has no non-accompanying family member
// from such an application; the question's "yes" covers that case.
test.each([
  [true, 'MET'],
  [false, 'NOT_MET'],
  [undefined, 'UNKNOWN'],
] as const)(
  'task 148: citizen-by-birth sponsor of a partner and accompanying child, prior-application answer %s → %s',
  (answer, expected) => {
    const result = filedFamily(
      {
        child: {
          ...base.child,
          custodyAndConsentReady: true,
          priorDisclosureExamOrExceptionConfirmed: answer,
        },
      },
      undefined,
      undefined,
      undefined,
      [accompanyingMinor],
    );
    expect(result.checks.find((c) => c.id === 'CA-R74')?.status).toBe(expected);
  },
);

// Task 158 #1: IRPR s.117(9)(d) and s.125(1)(d) exclude any sponsored foreign
// national, so a partner who was a non-accompanying, unexamined family member
// between filing and the sponsor becoming a permanent resident is excluded too.
test.each([
  ['spouse', true, 'MET'],
  ['spouse', false, 'NOT_MET'],
  ['spouse', undefined, 'UNKNOWN'],
  ['common-law', false, 'NOT_MET'],
  ['child', false, 'MET'],
] as const)(
  'task 158: R73 %s partner prior-application answer %s → %s',
  (relationship, answer, expected) => {
    const check = inspect('73', {
      relationship,
      cohabitationSince: '2020-01-01',
      partnerPriorExamOrExceptionConfirmed: answer,
    });
    expect(check.status).toBe(expected);
  },
);

test('task 158: R73 and R74 share the R117(9)(d) wording', () => {
  const zh = filedFamily({}).checks;
  const en = evaluateCanadaFull({
    simulationDate: '2026-11-23',
    dateOfBirth: '1990-01-01',
    locale: 'en',
    family: { ...base, filingDate: undefined },
    federal,
  }).columns[0].pathways.find((p) => p.id === 'CA-FAMILY')!.checks;
  for (const checks of [zh, en]) {
    const r73 = checks.find((c) => c.id === 'CA-R73')!;
    const r74 = checks.find((c) => c.id === 'CA-R74')!;
    const shared = r74.explanation.slice(
      r74.explanation.indexOf(checks === zh ? '按 IRPR' : 'Under IRPR'),
    );
    expect(shared.length).toBeGreaterThan(200);
    expect(r73.explanation).toContain(shared);
    for (const check of [r73, r74]) {
      expect(check.sources).toContainEqual({
        srcId: 'SRC-662',
        locator: 'Sponsorship Appeals, ch. 7, p. 5 and n. 29',
      });
    }
  }
  const r73 = zh.find((c) => c.id === 'CA-R73')!;
  expect(r73.explanation).toContain('不随行家庭成员且未接受检查');
  expect(r73.explanation).toContain(
    '2019-05-31 前收件、且在该日前尚无最终决定的申请，符合时间条件',
  );
  expect(r73.sources).toContainEqual(
    expect.objectContaining({
      srcId: 'SRC-261',
      url: 'https://laws-lois.justice.gc.ca/eng/XML/SOR-2002-227.xml',
    }),
  );
  expect(r73.sources).toContainEqual({
    srcId: 'SRC-570',
    locator: 'Transitional cases, para. 2',
  });
  expect(r73.explanation).toContain('从递交 PR 申请到成为永久居民的整个期间');
  expect(r73.explanation).toContain('期间结婚的，须核对配偶关系');
  expect(r73.explanation).toContain('整个期间仅为婚姻性伴侣的');
  expect(r73.explanation).toContain(
    '官员认定被担保人当时根据 IRPA 或适用的旧法无须受检',
  );
  expect(r73.explanation).toContain('有能力安排，却未作安排或被担保人未到场');
  expect(r73.explanation).toContain(
    '当时分居且未受检，则 s.117(11) 或 s.125(3) 恢复排除',
  );
  expect(r73.explanation).toContain(
    '在 2019-09-06 试点指引发布前，仅因 s.117(9)(d) 或 s.125(1)(d) 被拒、且遭拒申请人已要求重新评估',
  );
  expect(r73.explanation).toContain(
    '不能仅因当时申报该家庭成员会提高原担保方的财务要求',
  );
  const english = en.find((c) => c.id === 'CA-R73')!.explanation;
  expect(english).toContain(
    'the entire period from filing the PR application to becoming a permanent resident',
  );
  expect(english).toContain('A marriage during that period must be considered');
  expect(english).toContain(
    'because an officer determined that examination was not required',
  );
  expect(english).toContain(
    'was living separately from them and went unexamined',
  );
  expect(english).toContain(
    'only refusal ground and the refused applicant requested reassessment',
  );
  expect(english).toContain(
    'higher financial requirements for their original sponsors are not, by themselves',
  );
});
