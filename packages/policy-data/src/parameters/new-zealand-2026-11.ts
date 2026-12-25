import type { Parameter } from '../types';

// New Zealand pilot (phase 18, task 60): Immigration Instructions (SRC-072)
// and Citizenship Act 1977 s8 (SRC-070).
export const newZealand2026_11 = {
  asOf: '2026-11-21',
  values: {
    // Permanent resident visa: days holding the resident visa, and days since
    // the first day in New Zealand as a resident, at application (24 months
    // counted as 730 days by Visa Pak 588).
    prvHeldDays: {
      value: 730,
      sources: [
        { srcId: 'SRC-072', locator: 'RV2.5(a)(i)' },
        { srcId: 'SRC-073', locator: 'Visa Pak 588 p1' },
      ],
    },
    prvFirstDayDays: {
      value: 730,
      sources: [
        { srcId: 'SRC-072', locator: 'RV2.5(b)' },
        { srcId: 'SRC-072', locator: 'R5.66.5(b)' },
        { srcId: 'SRC-073', locator: 'Visa Pak 588 p1' },
      ],
    },
    // Each of the two 12-month portions before applying, in days.
    prvPeriodDays: {
      value: 365,
      sources: [
        { srcId: 'SRC-072', locator: 'RV2.5.1' },
        { srcId: 'SRC-073', locator: 'Visa Pak 588 p1–p2' },
      ],
    },
    // Days in New Zealand as a resident in each of those portions.
    prvPortionDays: {
      value: 184,
      sources: [{ srcId: 'SRC-072', locator: 'RV2.5.1' }],
    },
    // The same, on the tax residence route.
    prvTaxPortionDays: {
      value: 41,
      sources: [{ srcId: 'SRC-072', locator: 'RV2.5.5(a)' }],
    },
    // Offshore grant: first entry within this many years of the grant.
    firstEntryYears: {
      value: 1,
      sources: [{ srcId: 'SRC-072', locator: 'R5.66.1(a)' }],
    },
    // Multiple-entry travel conditions, years from the first day in New
    // Zealand as a resident, by residence category.
    travelYears: {
      value: {
        general: 2,
        parent: 10,
        'religious-worker': 5,
        'aip-growth': 4,
        'aip-balanced': 6,
      },
      sources: [{ srcId: 'SRC-072', locator: 'R5.66.5(a)' }],
    },
    // Religious Worker resident visas: a permanent resident visa after this
    // many years from the first day as a resident.
    religiousWorkerYears: {
      value: 5,
      sources: [
        {
          srcId: 'SRC-073',
          locator:
            'Religious Worker Resident Visa → Getting a Permanent Resident Visa',
        },
      ],
    },
    citizenshipMinAge: {
      value: 16,
      sources: [{ srcId: 'SRC-070', locator: 's8(1)(a)' }],
    },
    citizenshipWindowYears: {
      value: 5,
      sources: [{ srcId: 'SRC-070', locator: 's8(2)(b)(i)' }],
    },
    citizenshipTotalDays: {
      value: 1350,
      sources: [
        { srcId: 'SRC-070', locator: 's8(2)(b)(i)' },
        { srcId: 'SRC-073', locator: 'What are the presence requirements? 2' },
      ],
    },
    citizenshipYearDays: {
      value: 240,
      sources: [
        { srcId: 'SRC-070', locator: 's8(2)(b)(ii)' },
        { srcId: 'SRC-073', locator: 'What are the presence requirements? 2' },
      ],
    },
  },
} satisfies {
  asOf: string;
  values: Record<string, Parameter<number | Record<string, number>>>;
};

// Full resident pathways. RV durations stated in months retain their own units.
export const nzResidentParameters = {
  travel: {
    value: {
      quotaEntryMonths: 3,
      shortDays: 14,
      annualMonths: 12,
      extendedMonths: 24,
      maximumSecondmentYears: 8,
    },
    sources: [
      { srcId: 'SRC-072', locator: 'R5.66.1(a)' },
      {
        srcId: 'SRC-230',
        locator: 'RV3.5, RV3.10, RV3.15, RV3.20; RV4.10, RV4.15, RV4.20',
      },
      {
        srcId: 'SRC-822',
        locator: 'RV3.20.15–RV3.20.20, pp9–10; RV4.20.15–RV4.20.20, pp11–12',
      },
    ],
  },
  formerResident: {
    value: { ordinaryGraceDays: 90, investorGraceMonths: 3 },
    sources: [{ srcId: 'SRC-072', locator: 'RV2.5(a)(ii), RV2.10(b)(i)' }],
  },
  commitment: {
    value: {
      investmentNzd: 1_000_000,
      investmentMonths: 24,
      businessMonths: 12,
      businessSharePercent: 25,
      employmentMonths: 9,
      homePurchaseMonths: 12,
    },
    sources: [
      {
        srcId: 'SRC-072',
        locator: 'RV2.5.10(a)–(b), RV2.5.15(a)–(c), RV2.5.20(a)–(d)',
      },
      // The same amounts and periods carry over to these provisions.
      {
        srcId: 'SRC-822',
        locator:
          'RV3.20.15(a), RV3.20.20(a), pp9–10; RV4.20.15(a), RV4.20.20(a), pp11–12',
      },
    ],
  },
  // RV2.5 as effective 30/11/2026: the investment (RV2.5.10(a)(ii)) and
  // business (RV2.5.15(a)) commitments need a resident visa approved before
  // this date. From commitmentSuspendedFrom, RV3.20.15–RV3.20.20 and
  // RV4.20.15–RV4.20.20 need the visa, and the investment or business, from
  // before it too.
  commitmentApprovedBefore: {
    value: '2026-11-30',
    sources: [{ srcId: 'SRC-072', locator: 'RV2.5.10(a)(ii); RV2.5.15(a)' }],
  },
  // RV2.5 Note: RV2.5.10 and RV2.5.15 are suspended from this date. A
  // permanent resident visa application is decided under the residence
  // instructions applicable when it was made (SRC-071 s72(1)).
  commitmentSuspendedFrom: {
    value: '2027-05-30',
    sources: [
      { srcId: 'SRC-072', locator: 'RV2.5 Note' },
      {
        srcId: 'SRC-822',
        locator: 'Description of changes, p2; RV2.5(c), p7',
      },
      { srcId: 'SRC-071', locator: 's72(1); s4 residence class visa' },
    ],
  },
  citizenship: {
    value: {
      childReviewAge: 14,
      testExemptAge: 65,
      exceptionalPresenceDays: 450,
      exceptionalPresenceMonths: 20,
      oathYears: 1,
      possibleDecisionMonths: 14,
    },
    sources: [
      { srcId: 'SRC-070', locator: 's8(7)' },
      { srcId: 'SRC-231', locator: 'pp7, 11, 29' },
      {
        srcId: 'SRC-232',
        locator:
          'Citizenship test → Exemptions; How to apply → Processing times',
      },
    ],
  },
  conviction: {
    value: {
      permanentBarYears: 5,
      custodialBarYears: 7,
      otherBarYears: 3,
      demeritsForReview: 100,
      overseasRecentYears: 3,
      overseasRecentMonths: 4,
      overseasLongYears: 12,
      overseasLongMonths: 12,
    },
    sources: [
      { srcId: 'SRC-231', locator: 'pp12–17, s9A' },
      {
        srcId: 'SRC-232',
        locator:
          'Character requirements → Driving infringements; Police clearances',
      },
    ],
  },
  grantFee: {
    value: { adult: 641, child: 320, samoa7A: 278 },
    sources: [
      {
        srcId: 'SRC-234',
        locator:
          'Citizenship fees → Citizenship by grant, effective 28 August 2026',
      },
    ],
  },
  residentFeeReference: {
    value: { variation: 320, subsequent: 275, permanent: 315 },
    sources: [
      {
        srcId: 'SRC-233',
        locator: 'MBIE Stage 2 CRIS, Annex 6 p55, proposed fees, Band A',
      },
    ],
  },
  // Monitoring window, not a commencement date. The announcement only says "late 2027".
  citizenshipTestReviewFrom: {
    value: '2027-07-01',
    sources: [
      {
        srcId: 'SRC-232',
        locator: 'Citizenship test → When the test starts; PD-224',
      },
    ],
  },
  grantFeeEffective: {
    value: '2026-08-28',
    sources: [
      {
        srcId: 'SRC-234',
        locator: 'DIA release 28 August 2026; Citizenship fees',
      },
    ],
  },
};
export const nzFamilyParameters = {
  sponsorPolice: {
    value: {
      fromAge: 17,
      lookbackYears: 10,
      residenceMonths: 12,
      certificateMonths: 6,
    },
    sources: [{ srcId: 'SRC-242', locator: 'R5.95.1(b)–(c)' }],
  },
  partnership: {
    value: {
      minimumAge: 18,
      monthsTogether: 12,
      previousSuccessfulApplications: 1,
      coolingYears: 5,
      directPrvMonthsTogether: 60,
      overseasYears: 5,
      nzMonthsPerYearExclusive: 3,
      returnMonths: 3,
    },
    sources: [
      { srcId: 'SRC-242', locator: 'F2.5(a), F2.5.1, F2.10.10, F2.15.1' },
    ],
  },
  parentSponsorship: {
    value: {
      adultAge: 18,
      childAgeWithoutChildren: 20,
      dependentAge: 24,
      residentYears: 3,
      daysPerYear: 184,
      maxParents: 6,
      periodsNeeded: 2,
      periodMonths: 12,
      lookbackYears: 3,
      singleParentMultiplier: 1.5,
      additionalMultiplier: 0.5,
      yearsOfSupport: 10,
      itaMonths: 4,
      renewalYears: 2,
      renewalGraceMonths: 6,
      annualPlaces: 2500,
      queuePercent: 90,
      ballotPercent: 10,
    },
    sources: [
      {
        srcId: 'SRC-243',
        locator:
          'R4.5(d), F4.1.10, F4.5.3.1, F4.5.5, F4.10.1, F4.20.1–10, F4.35.1–5.1, F4.45',
      },
      { srcId: 'SRC-230', locator: 'R2.1.30–35, dependent child age bands' },
    ],
  },
  parentMedianIncome: {
    value: {
      '2020-01-01': 53040,
      '2021-01-01': 56160,
      '2022-01-01': 57740.8,
      '2023-05-01': 61692.8,
      '2024-02-28': 65748.8,
      '2025-02-28': 69804.8,
      '2026-04-30': 72800,
    },
    sources: [
      {
        srcId: 'SRC-243',
        locator: 'F4.35.5.1(b)–(d), tables for one and two sponsors',
      },
    ],
  },
  // The day those tables were last checked. Their last row is open-ended, so a
  // period that ends later may fall under a median not yet published.
  parentMedianIncomeVerifiedThrough: {
    value: '2026-12-21',
    sources: [
      {
        srcId: 'SRC-243',
        locator: 'F4.35.5.1(b)–(d), “30 April 2026 onwards”',
      },
    ],
  },
  parentEnglish: {
    value: {
      skillsNeeded: 2,
      ieltsSkill: 4,
      toeflListening: 2,
      toeflReading: 2,
      toeflWriting: 11,
      toeflSpeaking: 11,
      pteSkill: 29,
      cambridgeSkill: 142,
      esol: 1735,
    },
    sources: [{ srcId: 'SRC-243', locator: 'F4.25.10, F4.25.45 (test table)' }],
  },
  familyEnglishOverall: {
    value: {
      ielts: 5,
      toefl: 35,
      pte: 36,
      cambridge: 154,
      validityYears: 2,
      dependantAge: 16,
    },
    sources: [
      { srcId: 'SRC-243', locator: 'F4.25.1(b), F4.25.45' },
      { srcId: 'SRC-245', locator: 'BD2.30(b), (g); BI2.1(c)' },
      { srcId: 'SRC-246', locator: 'RW5.1(a), RW5.1.1' },
    ],
  },
  activeInvestor: {
    value: {
      growth: 5000000,
      balanced: 10000000,
      growthGiftShare: 0.2,
      transferMonths: 6,
      extendedMonths: 12,
      proofMonths: 3,
      growthMonths: 36,
      balancedMonths: 60,
      checkpointMonths: 24,
      growthDays: 21,
      balancedDays: 105,
      topUpIncrement: 1000000,
      daysPerIncrement: 14,
      maxReductionDays: 42,
    },
    sources: [
      {
        srcId: 'SRC-244',
        locator: 'BN3, BN7.1 table, BN8.15, BN8.25, BN9.1.5–10, BN10.15.1',
      },
    ],
  },
  // BN3.5 on unacceptable risk and BN8.10(f) on borrowed funds, for Active
  // Investor Plus applications made from this date (SRC-071 s72(1)).
  investorRiskFrom: {
    value: '2026-11-24',
    sources: [
      { srcId: 'SRC-823', locator: 'Description of changes, p2' },
      { srcId: 'SRC-823', locator: 'BN3.5, p9' },
      { srcId: 'SRC-823', locator: 'BN8.10(f), p11' },
      { srcId: 'SRC-071', locator: 's72(1); s4 residence class visa' },
    ],
  },
  businessInvestor: {
    value: {
      maxAge: 55,
      reserve: 500000,
      fullTimeHours: 30,
      experienceYears: 3,
      bankruptcyYears: 5,
      employees: 5,
      ownerRevenue: 1000000,
      managerRevenue: 5000000,
      standardPrice: 1000000,
      acceleratedPrice: 2000000,
      standardMonths: 36,
      acceleratedMonths: 12,
      yearMonths: 12,
      annualDays: 184,
      newFte: 1,
      jobMonths: 12,
      proofMonths: 3,
      // Self-employment: the share of the business held.
      ownershipPercent: 25,
      // Operating stage evidence: months from the work visa's grant, and how
      // far the price paid may be from the Business Proposal's.
      operatingEvidenceMonths: 9,
      priceTolerancePercent: 5,
    },
    sources: [
      {
        srcId: 'SRC-245',
        locator: 'BD2.1(a), BD2.20, BD2.25, BI2.1(a), BI2.5, BI2.10, BI4.1',
      },
      { srcId: 'SRC-823', locator: 'BD6.1(a), p5' },
      { srcId: 'SRC-823', locator: 'BD9.60(a), p6' },
    ],
  },
  // BD2.1(c) and BD9.70: a Business Investor work visa that would create an
  // unacceptable risk must be declined, since the category opened.
  businessInvestorRiskFrom: {
    value: '2025-11-24',
    sources: [
      { srcId: 'SRC-825', locator: 'Description of changes, p2' },
      { srcId: 'SRC-825', locator: 'BD2.1(c), p8' },
      { srcId: 'SRC-825', locator: 'BD9.70, p60' },
    ],
  },
  // BD2.25(b), BD6.1(a)(ii)–(iii), BD9.60 and BD9.85(d) as amended. A work
  // visa application is decided under the instructions in force when it is made
  // (E7.10(a)(ii)).
  businessInvestorChangeFrom: {
    value: '2026-11-24',
    sources: [
      { srcId: 'SRC-823', locator: 'Description of changes, p2' },
      { srcId: 'SRC-823', locator: 'BD2.25(b), p4' },
      { srcId: 'SRC-823', locator: 'BD6.1(a)(ii)–(iii), p5' },
      { srcId: 'SRC-823', locator: 'BD9.60, p6' },
      { srcId: 'SRC-823', locator: 'BD9.85(d), p7' },
    ],
  },
  religiousWorker: {
    value: {
      maxAge: 55,
      visaYears: 3,
      experienceYears: 5,
      offerYears: 5,
      supportYears: 5,
    },
    sources: [{ srcId: 'SRC-246', locator: 'RW7.5(a)–(h), RW7.10, RW7.20' }],
  },
  familyHistoricFeeProposals: {
    value: {
      family: 5360,
      parentOnlineEoi: 450,
      parentPaperEoi: 575,
      investorAC: 27460,
      investorB: 26250,
      religiousWorker: 6490,
    },
    sources: [
      {
        srcId: 'SRC-233',
        locator: 'MBIE Stage 2 CRIS, Annex 6 p55, proposed fees and levies',
      },
    ],
  },
} satisfies Record<string, Parameter<string | Record<string, number>>>;

// Green List (Appendix 13) occupations. Amendment Circular 2026-38 replaces the
// list on this day: 18 occupations leave it and the special needs teachers move
// from Tier 2 to Tier 1. The other codes are the same in both editions.
const greenListChange = '2027-03-08';
const removedFromTierOne = { '272111': 'Careers Counsellor' };
const removedFromTierTwo = {
  '312112': 'Building Associate (Building Construction Supervisor)',
  '321111': 'Automotive Electrician',
  '321211': 'Motor Mechanic (General)',
  '321212': 'Diesel Motor Mechanic (including Heavy Vehicle Inspector)',
  '321213': 'Motorcycle Mechanic',
  '322311': 'Metal Fabricator',
  '322312': 'Pressure Welder',
  '322313': 'Welder',
  '323211': 'Fitter (General)',
  '323212': 'Fitter and Turner',
  '323213': 'Fitter-Welder',
  '323214': 'Metal Machinist (First Class)',
  '324111': 'Panel Beater',
  '324311': 'Vehicle Painter',
  '342414': 'Telecommunications Technician',
  '712111': 'Crane, Hoist or Lift Operator',
  '721913': 'Paving Plant Operator',
};
const movedToTierOne = {
  '241511': 'Special Needs Teacher',
  '241512': 'Teacher of the Hearing Impaired',
  '241513': 'Teacher of the Sight Impaired',
  '241599': 'Special Education Teachers nec',
};
const greenTierOneKept = [
  '221213',
  '221214',
  '133111',
  '133112',
  '233213',
  '232212',
  '233111',
  '233112',
  '233211',
  '233212',
  '233214',
  '233311',
  '233411',
  '233511',
  '233512',
  '233513',
  '233911',
  '233915',
  '233916',
  '233999',
  '312212',
  '312312',
  '312412',
  '312512',
  '323111',
  '323112',
  '323113',
  '263311',
  '263312',
  '411212',
  '252312',
  '252311',
  '411213',
  '411214',
  '2523',
  '253111',
  '253112',
  '253211',
  '253311',
  '253312',
  '253313',
  '253314',
  '253315',
  '253316',
  '253317',
  '253318',
  '253321',
  '253322',
  '253323',
  '253324',
  '253399',
  '253411',
  '253511',
  '253512',
  '253513',
  '253514',
  '253515',
  '253516',
  '253517',
  '253518',
  '253521',
  '253911',
  '253912',
  '253913',
  '253914',
  '253915',
  '253917',
  '253918',
  '253999',
  '254111',
  '254411',
  '254412',
  '254413',
  '254414',
  '254415',
  '254416',
  '254417',
  '254418',
  '254421',
  '254422',
  '254423',
  '254424',
  '254425',
  '254499',
  '411411',
  '234611',
  '311211',
  '311213',
  '272311',
  '272312',
  '272313',
  '272399',
  '272314',
  '234914',
  '251412',
  '234711',
  '272112',
  '311299',
  '252111',
  '234599',
  '272113',
  '272114',
  '272115',
  '272199',
  '251111',
  '399913',
  '251411',
  '251999',
  '251912',
  '252112',
  '411112',
  '251511',
  '251512',
  '251513',
  '252511',
  '252299',
  '252712',
  '711914',
  '272511',
  '252711',
  '251211',
  '251212',
  '251213',
  '251214',
  '252411',
  '252611',
  '241411',
  '241211',
  '241212',
  '241213',
  '241311',
  '232214',
  '234313',
  '234212',
  '135111',
  '135112',
  '135199',
  '261311',
  '261312',
  '261313',
  '261314',
  '262112',
  '261399',
  '262111',
  '262113',
  '261211',
];
const greenTierTwoKept = [
  '831212',
  '134311',
  '249311',
  '241111',
  '721211',
  '721212',
  '721213',
  '721214',
  '721215',
  '721216',
  '442111',
  '341111',
  '334111',
  '334113',
  '334114',
  '121313',
];

export const nzSkilledParameters = {
  skilledAge: {
    value: 55,
    sources: [{ srcId: 'SRC-236', locator: 'SR3.10(b)(i)' }],
  },
  smcFrom: {
    value: '2026-08-24',
    sources: [{ srcId: 'SRC-236', locator: 'SR3.5.15' }],
  },
  itaMonths: { value: 4, sources: [{ srcId: 'SRC-236', locator: 'SR3.5.10' }] },
  weeksInSalaryYear: {
    value: 52,
    sources: [{ srcId: 'SRC-235', locator: 'SR2.5(d)' }],
  },
  employmentHours: {
    value: 30,
    sources: [{ srcId: 'SRC-236', locator: 'SR3.15(a)(i)' }],
  },
  employmentMonths: {
    value: 12,
    sources: [{ srcId: 'SRC-236', locator: 'SR3.15(a)(iii), (b)(i)' }],
  },
  serviceMonths: {
    value: 6,
    sources: [{ srcId: 'SRC-236', locator: 'SR3.15(b)(iii)' }],
  },
  wageLockMonths: {
    value: 5,
    sources: [{ srcId: 'SRC-236', locator: 'SR3.10(f)(iii)' }],
  },
  skilledPoints: {
    value: { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 },
    sources: [
      { srcId: 'SRC-236', locator: 'SR3.25.5, SR3.25.15(c), SR3.25.25' },
    ],
  },
  pointsMonths: {
    value: { one: 12, two: 18, three: 24 },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.25.25(a)' }],
  },
  nzMastersWeeks: {
    value: 30,
    sources: [{ srcId: 'SRC-236', locator: 'SR3.25.15(h)' }],
  },
  experienceMonths: {
    value: { direct: 36, additional: 24 },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.35.5.1, SR3.35.5.5' }],
  },
  tradesMonths: {
    value: { direct: 30, additional: 18 },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.40.10' }],
  },
  tradeQualification: {
    value: { level: 4, credits: 120 },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.40.5(a)\u2013(c)' }],
  },
  skilledLevelExperienceYears: {
    value: { one: 5, twoThree: 3 },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.15.5(a)(iii)\u2013(iv)' }],
  },
  amberCodes: {
    value: [
      '141999',
      '141311',
      '431411',
      '351111',
      '141911',
      '141111',
      '141211',
      '351311',
      '149212',
      '313112',
      '313199',
      '512111',
      '351112',
      '313113',
    ],
    sources: [{ srcId: 'SRC-236', locator: 'Appendix 21' }],
  },
  redCodes: {
    value: ['451111', '142114', '391111', '149999', '411611', '142111'],
    sources: [{ srcId: 'SRC-236', locator: 'Appendix 22' }],
  },
  tradesCodes: {
    value: [
      '334112',
      '342111',
      '393211',
      '312199',
      '312111',
      '321111',
      '322111',
      '399111',
      '312999',
      '312112',
      '312113',
      '452211',
      '342311',
      '351211',
      '399512',
      '331211',
      '311411',
      '312211',
      '393212',
      '393299',
      '312114',
      '321212',
      '399911',
      '452311',
      '393213',
      '311412',
      '312311',
      '312411',
      '342313',
      '342314',
      '342315',
      '322112',
      '323411',
      '323311',
      '322113',
      '333211',
      '399918',
      '323211',
      '323212',
      '323213',
      '332111',
      '333111',
      '313111',
      '311415',
      '711211',
      '399411',
      '331213',
      '711713',
      '393112',
      '399312',
      '311413',
      '341113',
      '399513',
      '323313',
      '231299',
      '312511',
      '311299',
      '322114',
      '322311',
      '323299',
      '323214',
      '322115',
      '312912',
      '321211',
      '321213',
      '399515',
      '263112',
      '332211',
      '324111',
      '712916',
      '711311',
      '399599',
      '399916',
      '312115',
      '323314',
      '392311',
      '313211',
      '333311',
      '393113',
      '323315',
      '311414',
      '311499',
      '392112',
      '711611',
      '322211',
      '399112',
      '399611',
      '321214',
      '392312',
      '333212',
      '399516',
      '331112',
      '312116',
      '399999',
      '342412',
      '313212',
      '342413',
      '313214',
      '323215',
      '323412',
      '324211',
      '324311',
      '361311',
      '333411',
      '712921',
      '323316',
      '322313',
      '394213',
      '394299',
    ],
    sources: [{ srcId: 'SRC-236', locator: 'Appendix 23' }],
  },
  smcRateBase: {
    value: {
      '2020-02-24': 25.5,
      '2021-07-19': 27,
      '2022-10-24': 27.76,
      '2023-02-27': 29.66,
      '2024-02-28': 31.61,
      '2025-08-18': 33.56,
      '2026-03-09': 35,
    },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.10.5' }],
  },
  smcRateOrdinary: {
    value: {
      '2020-02-24': 28.05,
      '2021-07-19': 29.7,
      '2022-10-24': 30.53,
      '2023-02-27': 32.62,
      '2024-02-28': 34.77,
      '2025-08-18': 36.91,
      '2026-03-09': 38.5,
    },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.10.5' }],
  },
  smcRateAmber: {
    value: {
      '2020-02-24': 30.6,
      '2021-07-19': 32.4,
      '2022-10-24': 33.31,
      '2023-02-27': 35.59,
      '2024-02-28': 37.93,
      '2025-08-18': 40.27,
      '2026-03-09': 42,
    },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.10.5' }],
  },
  smcRateOneHalf: {
    value: {
      '2020-02-24': 38.25,
      '2021-07-19': 40.5,
      '2022-10-24': 41.64,
      '2023-02-27': 44.49,
      '2024-02-28': 47.41,
      '2025-08-18': 50.34,
      '2026-03-09': 52.5,
    },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.10.5' }],
  },
  smcRateTwice: {
    value: {
      '2020-02-24': 51,
      '2021-07-19': 54,
      '2022-10-24': 55.52,
      '2023-02-27': 59.32,
      '2024-02-28': 63.22,
      '2025-08-18': 67.12,
      '2026-03-09': 70,
    },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.10.5' }],
  },
  smcRateTriple: {
    value: {
      '2020-02-24': 76.5,
      '2021-07-19': 81,
      '2022-10-24': 83.28,
      '2023-02-27': 88.98,
      '2024-02-28': 94.83,
      '2025-08-18': 100.68,
      '2026-03-09': 105,
    },
    sources: [{ srcId: 'SRC-236', locator: 'SR3.10.5' }],
  },
  greenRateBase: {
    value: {
      '2021-09-29': 27,
      '2022-07-04': 27.76,
      '2023-02-27': 29.66,
      '2024-02-28': 31.61,
      '2025-08-18': 33.56,
      '2026-03-09': 35,
    },
    sources: [{ srcId: 'SRC-237', locator: 'SR5.15.1; SR5.20(h)' }],
  },
  greenRatePlus15: {
    value: {
      '2021-09-29': 31.05,
      '2022-07-04': 31.96,
      '2023-02-27': 34.11,
      '2024-02-28': 36.35,
      '2025-08-18': 38.59,
      '2026-03-09': 40.25,
    },
    sources: [{ srcId: 'SRC-237', locator: 'SR5.15.1; SR5.20(h)' }],
  },
  greenRatePlus30: {
    value: {
      '2021-09-29': 35.1,
      '2022-07-04': 35.96,
      '2023-02-27': 38.56,
      '2024-02-28': 41.09,
      '2025-08-18': 43.63,
      '2026-03-09': 45.5,
    },
    sources: [{ srcId: 'SRC-237', locator: 'SR5.15.1; SR5.20(h)' }],
  },
  greenRatePlus50: {
    value: {
      '2021-09-29': 40.5,
      '2022-07-04': 41.49,
      '2023-02-27': 44.49,
      '2024-02-28': 47.41,
      '2025-08-18': 50.34,
      '2026-03-09': 52.5,
    },
    sources: [{ srcId: 'SRC-237', locator: 'SR5.15.1; SR5.20(h)' }],
  },
  greenRateTwice: {
    value: {
      '2021-09-29': 54,
      '2022-07-04': 55.52,
      '2023-02-27': 59.32,
      '2024-02-28': 63.22,
      '2025-08-18': 67.12,
      '2026-03-09': 70,
    },
    sources: [{ srcId: 'SRC-237', locator: 'SR5.15.1; SR5.20(h)' }],
  },
  greenWageExceptionBefore: {
    value: '2023-09-29',
    sources: [{ srcId: 'SRC-237', locator: 'SR5.15(j)' }],
  },
  workResidenceMonths: {
    value: { required: 24, window: 30 },
    sources: [
      { srcId: 'SRC-237', locator: 'SR5.15(a)' },
      { srcId: 'SRC-238', locator: 'SR6.15(a), SR7.15(a)' },
    ],
  },
  skilledFees: {
    value: { A: 6450, B: 6160, C: 6450, eoi: 0 },
    sources: [
      {
        srcId: 'SRC-233',
        locator: 'Stage 2 CRIS, Annex 6 p55; Skilled Residence Visa',
      },
    ],
  },
  careRates: {
    value: { '2021-09-29': 27, '2022-07-01': 28.25 },
    sources: [{ srcId: 'SRC-238', locator: 'SR6.15(l)' }],
  },
  careCodes: {
    value: [
      '411512',
      '411712',
      '411715',
      '423111',
      '423312',
      '423313',
      '423314',
      '423411',
      '411311',
    ],
    sources: [
      { srcId: 'SRC-238', locator: 'Appendix 14, Care Workforce rows' },
    ],
  },
  transportCutoff: {
    value: '2024-04-06',
    sources: [{ srcId: 'SRC-238', locator: 'SR7.15(j)' }],
  },
  transportStartDays: {
    value: 28,
    sources: [{ srcId: 'SRC-238', locator: 'SR7.15(j)(iii), four weeks' }],
  },
  busHourlyRate: {
    value: 28,
    sources: [{ srcId: 'SRC-238', locator: 'SR7.15(m)' }],
  },
  seaCodes: {
    value: ['231213', '899211'],
    sources: [{ srcId: 'SRC-238', locator: 'SR7.10(a)(i)' }],
  },
  busCode: {
    value: '731211',
    sources: [{ srcId: 'SRC-238', locator: 'SR7.15(m)' }],
  },
  truckCodes: {
    value: ['733111', '733112', '733113', '733114', '733115'],
    sources: [{ srcId: 'SRC-238', locator: 'SR7.15(m)' }],
  },
  greenListChangeFrom: {
    value: greenListChange,
    sources: [
      {
        srcId: 'SRC-821',
        locator: 'Description of changes, p2; Appendix 1, effective date, p3',
      },
    ],
  },
  greenListRemoved: {
    value: { ...removedFromTierOne, ...removedFromTierTwo },
    sources: [
      { srcId: 'SRC-821', locator: 'Description of changes, p2' },
      {
        srcId: 'SRC-237',
        locator: 'Appendix 13, Occupation columns; NZ ANZSCO v1.2',
      },
    ],
  },
  greenListMoved: {
    value: movedToTierOne,
    sources: [
      {
        srcId: 'SRC-821',
        locator:
          'Description of changes, p2; Appendix 13 Tier 1, teacher rows, p23',
      },
    ],
  },
  // Each tier's occupations by the day the edition applies from.
  greenTierOneCodes: {
    value: {
      '2026-11-23': [...greenTierOneKept, ...Object.keys(removedFromTierOne)],
      [greenListChange]: [...greenTierOneKept, ...Object.keys(movedToTierOne)],
    },
    sources: [
      {
        srcId: 'SRC-237',
        locator: 'Appendix 13, Tier 1 Occupation column; NZ ANZSCO v1.2',
      },
      {
        srcId: 'SRC-821',
        locator: 'Appendix 13, Tier 1 Occupation column, pp4–25',
      },
    ],
  },
  tierOneEmployeeRates: {
    value: {
      '221213': 45.5,
      '221214': 45.5,
      '135111': 72.8,
      '135112': 72.8,
      '135199': 72.8,
      '261311': 72.8,
      '261312': 72.8,
      '261313': 72.8,
      '261314': 72.8,
      '262112': 72.8,
      '261399': 72.8,
      '262111': 70.0,
      '262113': 70.0,
      '261211': 57.75,
    },
    sources: [
      {
        srcId: 'SRC-237',
        locator: 'Appendix 13 Tier 1, Business Professionals and ICT',
      },
    ],
  },
  tierOneContractRates: {
    value: {
      '135111': 109.2,
      '135112': 109.2,
      '135199': 109.2,
      '261311': 109.2,
      '261312': 109.2,
      '261313': 109.2,
      '261314': 109.2,
      '262112': 109.2,
      '261399': 109.2,
      '262111': 87.5,
      '262113': 87.5,
      '261211': 86.45,
    },
    sources: [
      {
        srcId: 'SRC-237',
        locator: 'Appendix 13 Tier 1, ICT contracts for services',
      },
    ],
  },
  tierOneContractYears: {
    value: 10,
    sources: [
      {
        srcId: 'SRC-237',
        locator: 'Appendix 13 Tier 1, ICT contracts for services',
      },
    ],
  },
  greenTierTwoCodes: {
    value: {
      '2026-11-23': [
        ...greenTierTwoKept,
        ...Object.keys(movedToTierOne),
        ...Object.keys(removedFromTierTwo),
      ],
      [greenListChange]: greenTierTwoKept,
    },
    sources: [
      {
        srcId: 'SRC-237',
        locator: 'Appendix 13, Tier 2 Occupation column; NZ ANZSCO v1.2',
      },
      {
        srcId: 'SRC-821',
        locator: 'Appendix 13, Tier 2 Occupation column, pp26–28',
      },
    ],
  },
  tierTwoPlus15Codes: {
    value: [
      '342414',
      '721211',
      '721212',
      '721213',
      '721214',
      '721215',
      '721216',
      '721913',
      '324111',
      '324311',
    ],
    sources: [
      {
        srcId: 'SRC-237',
        locator: 'Appendix 13 Tier 2, remuneration rows; SR5.15.1',
      },
    ],
  },
  tierTwoPlus30Codes: {
    value: [
      '712111',
      '322311',
      '322312',
      '322313',
      '323211',
      '323212',
      '323213',
      '323214',
    ],
    sources: [
      {
        srcId: 'SRC-237',
        locator: 'Appendix 13 Tier 2, remuneration rows; SR5.15.1',
      },
    ],
  },
  tierTwoPlus50Codes: {
    value: ['312112'],
    sources: [
      {
        srcId: 'SRC-237',
        locator: 'Appendix 13 Tier 2, remuneration rows; SR5.15.1',
      },
    ],
  },
  telecomCode: {
    value: '342414',
    sources: [
      {
        srcId: 'SRC-237',
        locator: 'Appendix 13 Tier 2, Telecommunications Technician',
      },
    ],
  },
} satisfies Record<
  string,
  Parameter<
    number | string | string[] | Record<string, number | string | string[]>
  >
>;

export const nzCommonParameters = {
  childRemovalAge: {
    value: 16,
    sources: [
      { srcId: 'SRC-230', locator: 'R2.1.45(a)–(d), R2.1.50(a)–(e)' },
      { srcId: 'SRC-251', locator: 'E4.1.15(a)–(b)' },
      { srcId: 'SRC-252', locator: 'R5.125(b)' },
    ],
  },
  unlawfulChildRuleFrom: {
    value: '2026-11-12',
    sources: [{ srcId: 'SRC-252', locator: 'R5.125(a)–(c), effective date' }],
  },
  temporaryChildMaxAge: {
    value: 19,
    sources: [
      {
        srcId: 'SRC-251',
        locator: 'BD3.1(a)–(e); E4.1(b)–(e), E4.1.10, E4.1.20',
      },
    ],
  },
  health: {
    value: {
      significantCostNzd: 81000,
      acuteYears: 5,
      certificateMonths: 3,
      reuseMonths: 36,
      xrayAge: 11,
      tbResidenceMonths: 6,
    },
    sources: [
      {
        srcId: 'SRC-239',
        locator: 'A4.10.2(a)–(d), A4.20(a)–(f), A4.60(a)–(d)',
      },
    ],
  },
  character: {
    value: {
      lifetimeCustodyMonths: 60,
      recentCustodyMonths: 12,
      lookbackYears: 10,
      policeAge: 17,
      residenceMonths: 12,
      certificateMonths: 6,
      partnershipReuseMonths: 24,
    },
    sources: [
      {
        srcId: 'SRC-240',
        locator: 'A5.5(a)–(b), A5.10(a), (d)(iv), A5.20(b)–(c)',
      },
    ],
  },
  skilledEnglish: {
    value: { ielts: 6.5, toefl: 79, pte: 58, cambridge: 176 },
    sources: [{ srcId: 'SRC-241', locator: 'SR2.10.5' }],
  },
  dependantEnglish: {
    value: { ielts: 5, toefl: 35, pte: 36, cambridge: 154 },
    sources: [{ srcId: 'SRC-241', locator: 'SR2.10.20' }],
  },
  englishEvidence: {
    value: {
      testYears: 2,
      registeredYears: 5,
      citizenshipYears: 5,
      bachelorLevel: 7,
      bachelorYears: 2,
      postgraduateLevel: 8,
      postgraduateYears: 1,
      dependantAge: 16,
    },
    sources: [{ srcId: 'SRC-241', locator: 'SR2.10.1, SR2.10.10' }],
  },
  englishOetGrades: {
    value: ['E', 'D', 'C', 'C+', 'B', 'A'],
    sources: [
      {
        srcId: 'SRC-241',
        locator: 'SR2.10.5, SR2.10.20, SR2.10.30 (grades by skill)',
      },
    ],
  },
  englishEsolBands: {
    value: {
      highFee: 6795,
      lowIeltsFee: 5110,
      middleFee: 3420,
      upperFee: 1735,
      ieltsLow: 3.5,
      ieltsMiddle: 4,
      ieltsUpper: 4.5,
      toeflMiddle: 31,
      toeflUpper: 32,
      pteMiddle: 29,
      pteUpper: 30,
      cambridgeMiddle: 142,
      cambridgeUpper: 147,
    },
    sources: [
      {
        srcId: 'SRC-241',
        locator: 'SR2.10.20, SR2.10.25–30 (test-specific charge bands)',
      },
    ],
  },
} satisfies Record<
  string,
  Parameter<number | string | Record<string, number> | string[]>
>;

export const newZealandFull2026_11 = {
  ruleSetId: 'nz.current-law',
  asOf: '2026-12-21',
  values: {
    ...newZealand2026_11.values,
    ...nzCommonParameters,
    ...nzResidentParameters,
    ...nzSkilledParameters,
    ...nzFamilyParameters,
  },
} as const;
