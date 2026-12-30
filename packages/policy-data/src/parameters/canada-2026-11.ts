import type { Parameter } from '../types';

// Pages of multi-page sources, for citations of one page (docs/SOURCES.md).
export const canadaSourcePages = {
  irpr: 'https://laws-lois.justice.gc.ca/eng/XML/SOR-2002-227.xml',
  ontarioWorkforce:
    'https://www.ontario.ca/page/ontario-workforce-priority-stream',
  quebecFrenchEn:
    'https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/requirements/knowledge-french',
  quebecFrenchFr:
    'https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/exigences/connaissance-francais',
  quebecScales2025:
    'https://cdn-contenu.quebec.ca/cdn-contenu/adm/min/immigration/publications-adm/gpi/npi/2025/NPI_2025-001.pdf',
} as const;

// Canada pilot (phase 18, task 61): Immigration and Refugee Protection Act
// s28 (SRC-075) and Citizenship Act s5 (SRC-074), current to 2026-10-29.
export const canada2026_11 = {
  asOf: '2026-11-21',
  values: {
    // Residency obligation: days in Canada in each five-year period.
    prObligationDays: {
      value: 730,
      sources: [{ srcId: 'SRC-075', locator: 's28(2)(a)(i)' }],
    },
    prWindowYears: {
      value: 5,
      sources: [{ srcId: 'SRC-075', locator: 's28(1)–(2)(b)' }],
    },
    // Citizenship: days of physical presence in the years before applying.
    citizenshipDays: {
      value: 1095,
      sources: [{ srcId: 'SRC-074', locator: 's5(1)(c)(i)' }],
    },
    citizenshipWindowYears: {
      value: 5,
      sources: [{ srcId: 'SRC-074', locator: 's5(1)(c)(i)' }],
    },
    // Days before becoming a permanent resident count half, up to this many.
    preResidenceCreditCap: {
      value: 365,
      sources: [{ srcId: 'SRC-074', locator: 's5(1.001)(a)' }],
    },
    // Language and knowledge apply from this age to below the maximum.
    languageMinAge: {
      value: 18,
      sources: [{ srcId: 'SRC-074', locator: 's5(1)(d)–(e)' }],
    },
    languageMaxAge: {
      value: 55,
      sources: [{ srcId: 'SRC-074', locator: 's5(1)(d)–(e)' }],
    },
  },
} satisfies { asOf: string; values: Record<string, Parameter<number>> };

// The last full day covered by the registered invitation rounds (SRC-833).
// Results for later rounds say so and point to that round's instructions (PD-246).
export const caRoundsRegisteredThrough = '2026-12-21';

// Full assessment uses its own policy date; the time-only entry retains its original version.
export const canadaFull2026_11 = {
  ruleSetId: 'ca.current-law-2026-11' as const,
  asOf: '2026-12-29',
  values: {
    ...canada2026_11.values,
    federalCriminality: {
      value: {
        seriousMaximumYears: 10,
        seriousSentenceMonthsExclusive: 6,
        rehabilitationYears: 5,
        misrepresentationYears: 5,
      },
      sources: [
        {
          srcId: 'SRC-261',
          locator: 'IRPA ss.36(1)–(3), 40(2); IRPR ss.17–19',
        },
      ],
    },
    federalMedical: {
      value: {
        referenceYear: 2026,
        fiveYearCost: 144390,
        annualCost: 28878,
        instructionDays: 30,
        validMonths: 12,
        reuseYears: 5,
        reuseFrom: '2022-10-05',
        reuseUntil: '2029-10-05',
      },
      sources: [
        {
          srcId: 'SRC-266',
          locator:
            'Medical inadmissibility, Excessive demand cost threshold; Medical exams for permanent residents, When to get your medical exam / How long your medical results are good for; Temporary public policy on IMEs, Effective date',
        },
      ],
    },
    federalPolice: {
      value: {
        minAge: 18,
        lookbackYearsEE: 10,
        stayMonths: 6,
        currentCertificateMonths: 6,
        atlanticUsualCertificateYears: 1,
        dubaiCertificateMonths: 3,
        biometricsMinAge: 14,
        biometricsMaxAge: 79,
      },
      sources: [
        {
          srcId: 'SRC-277',
          locator:
            'Police certificates for Express Entry: Who needs police certificates, If you need a request letter, When the certificate must be issued (current country / any other country)',
        },
        {
          srcId: 'SRC-266',
          locator:
            'Biometrics: Who needs to give their biometrics, Exemptions; When to get a police certificate, How long your police certificate is valid / If you need a request letter; IMM 0199 and IMM 5690, p.3 item 11',
        },
        {
          srcId: 'SRC-266',
          locator:
            'Hong Kong SAR, Police certificates and IRCC requirements, bullets 1–3 (266j); Dubai Police, Police Clearance Certificate, service description, last sentence (266k)',
        },
        { srcId: 'SRC-274', locator: 'Guide 5289, Police certificates' },
        {
          srcId: 'SRC-279',
          locator:
            'IMM 0155, p.4 item 19; AIP Apply for permanent residence, Police certificates and clearances, paragraphs 1–2 (279e)',
        },
      ],
    },
    federalFees: {
      value: {
        from: '2026-04-30',
        nextAdjustment: '2028-04-30',
        economicAdult: 990,
        economicChild: 270,
        right: 600,
        sponsorship: 90,
        familyPartner: 570,
        familyAccompanyingPartner: 660,
        familyPrincipalChild: 90,
        familyAccompanyingChild: 180,
        biometric: 85,
        biometricFamilyCap: 170,
      },
      sources: [
        {
          srcId: 'SRC-264',
          locator:
            'Fee list: Economic immigration, Family reunification, Right of permanent residence fee, Biometrics; Fee changes: April 30, 2026',
        },
        {
          srcId: 'SRC-261',
          locator: 'IRPR ss.294(d), 295, 301, 303–304, 315.1',
        },
      ],
    },

    // The Ebola order: permanent resident visas for people abroad who live in
    // three countries. Each extension is a new order in the Canada Gazette.
    ebolaVisaSuspension: {
      value: { from: '2026-05-27', through: '2027-02-25' },
      sources: [
        { srcId: 'SRC-831', locator: 'Order P.C. 2026-500, ss. 2–6' },
        {
          srcId: 'SRC-831',
          locator: 'Order No. 3, s. 1: section 7, effective period',
        },
      ],
    },
    firstPrCardDays: {
      value: 180,
      sources: [{ srcId: 'SRC-261', locator: 'IRPR s.58(1)\u2013(2)' }],
    },
    prDocumentFee: {
      value: 50,
      sources: [{ srcId: 'SRC-261', locator: 'IRPR ss.308, 315' }],
    },
    prtdAppealPresenceDays: {
      value: 365,
      sources: [{ srcId: 'SRC-261', locator: 'IRPA s.31(3)(c)' }],
    },
    citTaxYears: {
      value: 3,
      sources: [
        { srcId: 'SRC-074', locator: 'Citizenship Act s.5(1)(c)(iii)' },
      ],
    },
    citListeningSpeakingLevel: {
      value: 4,
      sources: [
        {
          srcId: 'SRC-263',
          locator:
            'Language skills document: level 4 or higher in speaking and listening',
        },
        {
          srcId: 'SRC-263',
          locator:
            'Check if you are eligible: English or French at CLB level 4 or higher (ages 18 to 54)',
        },
      ],
    },
    citTestFormat: {
      value: { questions: 20, minutes: 45, correct: 15, attempts: 3 },
      sources: [
        {
          srcId: 'SRC-263',
          locator:
            'Citizenship test: Test format and passing score; If you do not pass',
        },
      ],
    },
    citSignatureOathAge: {
      value: 14,
      sources: [
        {
          srcId: 'SRC-260',
          locator:
            'Citizenship Act ss.5(1.04), 3(1)(c); Citizenship Regulations (No. 2) s.4',
        },
      ],
    },
    citAdultProcessingFee: {
      value: 530,
      sources: [
        {
          srcId: 'SRC-264',
          locator: 'Fee list: Citizenship \u2013 application fees',
        },
      ],
    },
    citRightFee: {
      value: 123,
      sources: [
        {
          srcId: 'SRC-264',
          locator: 'Fee list: Right of citizenship fee from March 31, 2026',
        },
      ],
    },
    citRightFeeFrom: {
      value: '2026-03-31',
      sources: [
        {
          srcId: 'SRC-264',
          locator: '2026 Right of citizenship fee adjustment',
        },
      ],
    },
    // The only citizenship fee adjusted each March 31. Minors do not pay it.
    citRightFeeThrough: {
      value: '2027-03-30',
      sources: [
        {
          srcId: 'SRC-832',
          locator:
            'Citizenship Program Fees: Annual Adjustments; Table 2, Right of Citizenship Fee, footnote 2',
        },
      ],
    },
    citMinorApplicationFee: {
      value: 100,
      sources: [
        { srcId: 'SRC-264', locator: 'Fee list: Minor citizenship grant' },
      ],
    },
    citConvictionYears: {
      value: 4,
      sources: [
        { srcId: 'SRC-260', locator: 'Citizenship Act s.22(2)\u2013(3)' },
      ],
    },
    citMisrepresentationYears: {
      value: 5,
      sources: [{ srcId: 'SRC-260', locator: 'Citizenship Act s.22(1)(e.2)' }],
    },
    citRevocationYears: {
      value: 10,
      sources: [{ srcId: 'SRC-260', locator: 'Citizenship Act s.22(1)(f)' }],
    },
    citPoliceLookbackYears: {
      value: 4,
      sources: [{ srcId: 'SRC-262', locator: 'Guide CIT 0002 Q16' }],
    },
    citPoliceSingleStayDays: {
      value: 183,
      sources: [{ srcId: 'SRC-262', locator: 'Guide CIT 0002 Q16' }],
    },
    citCafYears: {
      value: 3,
      sources: [
        { srcId: 'SRC-260', locator: 'Citizenship Act s.5(1.2)\u2013(1.3)' },
      ],
    },
    citCafWindowYears: {
      value: 6,
      sources: [
        { srcId: 'SRC-260', locator: 'Citizenship Act s.5(1.2)\u2013(1.3)' },
      ],
    },
    citPrePrDailyCredit: {
      value: 0.5,
      sources: [{ srcId: 'SRC-074', locator: 'Citizenship Act s.5(1.001)(a)' }],
    },
    familyConvictionYears: {
      value: 5,
      sources: [{ srcId: 'SRC-261', locator: 'IRPR s.133(2)(b), (3)(b)' }],
    },
    familyPartnerBarYears: {
      value: 5,
      sources: [{ srcId: 'SRC-261', locator: 'IRPR s.130(3)' }],
    },
    familyAdultAge: {
      value: 18,
      sources: [
        {
          srcId: 'SRC-274',
          locator: 'Who can sponsor; who you can sponsor: spouse and partners',
        },
      ],
    },
    familyPartnerMonths: {
      value: 12,
      sources: [
        {
          srcId: 'SRC-274',
          locator:
            'Who you can sponsor: common-law and conjugal partners; IRPR s.1',
        },
      ],
    },
    familyChildAge: {
      value: 22,
      sources: [{ srcId: 'SRC-261', locator: 'IRPR s.2: dependent child' }],
    },
    undeclaredMemberPolicyFrom: {
      value: '2019-05-31',
      sources: [
        {
          srcId: 'SRC-570',
          locator:
            'Applications received on or before September 10, 2026, bullet 1; Transitional cases',
        },
      ],
    },
    undeclaredMemberPilotInstructionsFrom: {
      value: '2019-09-06',
      sources: [{ srcId: 'SRC-570', locator: 'Transitional cases, para. 2' }],
    },
    undeclaredMemberPolicyLastReceipt: {
      value: '2026-09-10',
      sources: [
        {
          srcId: 'SRC-570',
          locator:
            'Applications received on or before September 10, 2026; Applications received after September 10, 2026; Eligibility',
        },
      ],
    },
    prAccompanyingChildAge: {
      value: 22,
      sources: [
        {
          srcId: 'SRC-261',
          locator: 'IRPR s.61(6)',
          url: canadaSourcePages.irpr,
        },
      ],
    },
    childConsentAgeLimit: {
      value: 18,
      sources: [
        {
          srcId: 'SRC-274',
          locator: 'IMM 5533, p.6 item 3, For Minor Child(ren) (274g)',
        },
        {
          srcId: 'SRC-266',
          locator:
            "IMM 0199 and IMM 5690, p.3 item 10, Children's Information (266h/i)",
        },
        {
          srcId: 'SRC-279',
          locator: "IMM 0155, p.4 item 18, Children's Information (279b)",
        },
      ],
    },
    familyUndertaking: {
      value: { partnerYears: 3, childYears: 10, childEndAge: 25 },
      sources: [{ srcId: 'SRC-261', locator: 'IRPR s.132(1)(b)' }],
    },
    familyQcUndertaking: {
      value: {
        youngAge: 16,
        youngYears: 10,
        youngEndAge: 18,
        olderYears: 3,
        olderEndAge: 25,
        integrationMin: 18,
        integrationMax: 55,
      },
      sources: [
        {
          srcId: 'SRC-275',
          locator:
            'Term of undertaking; form A-0546-GF: Dur\u00e9e de l\u2019engagement; Welcome and integration plan',
        },
        {
          srcId: 'SRC-834',
          locator:
            'GPI 3.1 §5.8: term by relationship and age (pp.18–19); §2: 3 to 18 years (p.7)',
        },
      ],
    },
    // How long a savings account balance must have been stable to count.
    familyQcAssets: {
      value: { savingsStableYears: 3 },
      sources: [
        {
          srcId: 'SRC-834',
          locator:
            'GPI 3.1 Annexe 1: assets that count and those that do not (pp.39–41)',
        },
      ],
    },
    familyIncomeTable: {
      value: [30526, 38002, 46720, 56724, 64336, 72560, 80784],
      sources: [
        { srcId: 'SRC-274', locator: 'IMM 1283: Federal Income Table, 2025' },
      ],
    },
    // This table and the two funds tables carry no end date, and the law
    // follows the latest low income cut-offs, whatever the year: each applies
    // from its date until IRCC updates it (PD-248).
    familyIncomePublished: {
      value: '2025-07-29',
      sources: [
        { srcId: 'SRC-274', locator: 'IMM 1283: Page details, date modified' },
        { srcId: 'SRC-261', locator: 'IRPR s.2: minimum necessary income' },
      ],
    },
    familyIncomeExtra: {
      value: 8224,
      sources: [{ srcId: 'SRC-274', locator: 'IMM 1283: More than 7 persons' }],
    },
    // The 2025 tables still apply to undertakings filed that year (PD-682).
    // Table B's amount for each further minor follows the Gazette notice, which
    // raises it by more than the 3.15% of the other 2027 amounts (SRC-830).
    familyQuebecIncome: {
      value: [
        {
          from: '2025-01-01',
          to: '2025-12-31',
          own: [29047, 39211, 48409, 55678, 61967],
          ownExtra: 6289,
          groups: [
            [0, 10055, 15935],
            [21246, 28546, 32234],
            [31157, 34902, 37678],
          ],
          extraChild: [5313, 3684, 2766],
          extraAdult: 9904,
        },
        {
          from: '2026-01-01',
          to: '2026-12-31',
          own: [29642, 40015, 49401, 56819, 63237],
          ownExtra: 6418,
          groups: [
            [0, 10261, 16262],
            [21682, 29131, 32895],
            [31796, 35617, 38450],
          ],
          extraChild: [5422, 3760, 2823],
          extraAdult: 10107,
        },
        {
          from: '2027-01-01',
          to: '2027-12-31',
          own: [30576, 41275, 50957, 58609, 65229],
          ownExtra: 6620,
          groups: [
            [0, 10584, 16774],
            [22365, 30049, 33931],
            [32798, 36739, 39661],
          ],
          extraChild: [6190, 3883, 2922],
          extraAdult: 10425,
        },
      ],
      sources: [
        {
          srcId: 'SRC-275',
          locator:
            'Calculating the amounts you need: Tables A and B for 2027 (the page gave the 2026 tables until December 2026)',
        },
        {
          srcId: 'SRC-830',
          locator:
            'Gazette officielle du Québec, December 26, 2026, Avis d’indexation: Annexes B and D (PDF pp.6–8, printed pp.929–931)',
        },
        {
          srcId: 'SRC-856',
          locator: 'NPI 2025-001 (2025 edition) p.3: Annexes B and D',
          url: canadaSourcePages.quebecScales2025,
        },
      ],
    },
    // Québec fees go up every January 1. The rate on the filing date applies,
    // as the fee goes in with the application (SRC-275, SRC-660).
    familyQcFees: {
      value: [
        { from: '2026-01-01', to: '2026-12-31', first: 335, other: 135 },
        { from: '2027-01-01', to: '2027-12-31', first: 346, other: 139 },
      ],
      sources: [
        {
          srcId: 'SRC-275',
          locator:
            'Spouse / dependent child: Paying the fees, 2027 (the page gave the 2026 fees until December 2026)',
        },
        {
          srcId: 'SRC-830',
          locator:
            'p.1, Demande d’engagement: premier ressortissant étranger; chaque autre',
        },
      ],
    },
    familyQcIntakeCap: {
      value: 13300,
      sources: [
        {
          srcId: 'SRC-275',
          locator:
            'Application intake schedule: Reception period and number of applications',
        },
      ],
    },
    familyQcIntakeThrough: {
      value: '2028-06-30',
      sources: [
        {
          srcId: 'SRC-275',
          locator:
            'Application intake schedule: Reception period and number of applications',
        },
      ],
    },
    familyQcIntakeSchedule: {
      value: [
        { opens: '2026-07-02', lettersThrough: '2024-07-31' },
        { opens: '2026-09-01', lettersThrough: '2025-01-31' },
        { opens: '2026-11-01', lettersThrough: '2025-06-30' },
        { opens: '2027-01-01', lettersThrough: '2025-08-31' },
        { opens: '2027-03-01', lettersThrough: '2025-10-31' },
        { opens: '2027-05-01', lettersThrough: '2025-11-30' },
        { opens: '2027-07-01', lettersThrough: '2025-12-31' },
        { opens: '2027-09-01', lettersThrough: '2026-02-28' },
        { opens: '2027-11-01', lettersThrough: '2026-05-31' },
        { opens: '2028-01-01', lettersThrough: '2026-08-31' },
        { opens: '2028-03-01', lettersThrough: '2026-12-31' },
        { opens: '2028-05-01', lettersThrough: '2027-05-27' },
      ],
      sources: [
        {
          srcId: 'SRC-275',
          locator:
            'Application Intake Schedule, table: eligibility letter or qualifying inland AOR',
        },
      ],
    },

    economicOccupations: {
      value: {
        doctors: ['31100', '31101', '31102'],
        lecturer: '41200',
        architect: '21200',
        pharmacist: '31120',
        nursingOffers: ['33102', '44101'],
        nursingLaw: ['31301', '32101'],
        nursingGuide: ['31301', '31201'],
        tradeGroups: ['72', '73', '82', '83', '92', '93', '6320', '62200'],
        excludedTradeGroups: ['726', '932'],
      },
      sources: [
        { srcId: 'SRC-261', locator: 'IRPR §§87.2(1), 87.3(6)(d)' },
        {
          srcId: 'SRC-267',
          locator: 'ee-fst / Skilled trades work experience',
        },
        { srcId: 'SRC-269', locator: 'ee-amendment-2 / NOC 41200' },
        {
          srcId: 'SRC-270',
          locator:
            'aip-job / Exemptions for health care workers; aip-education / Jobs that need a special ECA',
        },
        { srcId: 'SRC-279', locator: 'ee-doctors / Part 2' },
      ],
    },
    eeCategorySelection: {
      value: {
        currentListFrom: '2026-11-17',
        lookbackYears: 3,
        skilledMonths: 12,
        militaryServiceYears: 10,
        militaryOfferYears: 3,
        militaryEducationYears: 2,
        occupations: {
          healthcare: [
            '31100',
            '31101',
            '31102',
            '31103',
            '31110',
            '31111',
            '31112',
            '31120',
            '31121',
            '31200',
            '31201',
            '31202',
            '31203',
            '31209',
            '31300',
            '31301',
            '31302',
            '31303',
            '32101',
            '32102',
            '32103',
            '32104',
            '32109',
            '32111',
            '32120',
            '32121',
            '32122',
            '32123',
            '32124',
            '32129',
            '32201',
            '33101',
            '33102',
            '33103',
            '41300',
            '41301',
            '42201',
          ],
          stem: [
            '20011',
            '21220',
            '21300',
            '21301',
            '21310',
            '21321',
            '21331',
            '22300',
            '22301',
            '22310',
            '63100',
          ],
          trades: [
            '22303',
            '70010',
            '70011',
            '72100',
            '72102',
            '72106',
            '72200',
            '72201',
            '72300',
            '72302',
            '72310',
            '72311',
            '72320',
            '72400',
            '72401',
            '72402',
            '72422',
            '72501',
            '72999',
            '73100',
            '73110',
            '73112',
            '73113',
            '82021',
            '63201',
          ],
          education: ['41220', '41221', '42202', '42203', '43100'],
          transport: ['72404', '72600', '22313', '72410'],
          physicians: ['31100', '31101', '31102'],
          seniorManagers: ['00012', '00013', '00014', '00015'],
          military: ['40042', '42102', '43204'],
          researchers: ['41200'],
        },
      },
      sources: [
        {
          srcId: 'SRC-276',
          locator:
            'category-rounds / Who is eligible for each category, individual NOC tables and Skilled military recruits',
        },
        {
          srcId: 'SRC-269',
          locator:
            'ee-amendment-2, November 17, 2026 / researchers with Canadian work experience',
        },
      ],
    },
    eeProcedure: {
      value: {
        profileYears: 1,
        invitationDays: 60,
        testYears: 2,
        ecaYears: 5,
        frenchCategoryLevel: 7,
      },
      sources: [
        { srcId: 'SRC-269', locator: 'ee-mi §§4–7' },
        { srcId: 'SRC-277', locator: 'ee-apply, invitation to apply' },
        { srcId: 'SRC-268', locator: 'ee-language / ee-eca, validity' },
        {
          srcId: 'SRC-276',
          locator: 'category-rounds, French-language proficiency',
        },
      ],
    },
    eeWork: {
      value: {
        weeklyHours: 30,
        annualHours: 1560,
        yearMonths: 12,
        fswWindow: 10,
        cecWindow: 3,
        fstWindow: 5,
        fstYears: 2,
        skilledTeerMax: 3,
        higherTeerMax: 1,
      },
      sources: [
        { srcId: 'SRC-261', locator: 'IRPR §§73, 75, 87.1–87.2' },
        {
          srcId: 'SRC-267',
          locator: 'ee-fsw, ee-cec, ee-fst / Work experience',
        },
      ],
    },
    eeLanguage: {
      value: { fsw: 7, cecHigher: 7, cecOther: 5, fstOral: 5, fstWritten: 4 },
      sources: [
        { srcId: 'SRC-268', locator: 'ee-language, Minimum language levels' },
      ],
    },
    fswSelection: {
      value: {
        pass: 67,
        minAge: 18,
        fullAgeThrough: 35,
        agePoints: 12,
        education: {
          none: 0,
          secondary: 5,
          oneYear: 15,
          twoYears: 19,
          threeYears: 21,
          multiple: 22,
          mastersOrProfessional: 23,
          doctorate: 25,
        },
        firstLanguage: { minimum: 7, initialPoints: 4, maxPoints: 6 },
        secondLanguage: { minimum: 5, points: 4 },
        work: [0, 9, 11, 11, 13, 13, 15],
        arranged: 10,
        adaptability: {
          cap: 10,
          applicantWork: 10,
          otherFactor: 5,
          spouseLanguage: 4,
        },
      },
      sources: [
        { srcId: 'SRC-261', locator: 'IRPR §§76–83' },
        { srcId: 'SRC-267', locator: 'ee-fsw, Selection factors' },
      ],
    },
    eeOffers: {
      value: {
        fswEmployers: 1,
        fstEmployers: 2,
        monthsAfterPr: 12,
        lmiaPolicyFrom: '2026-11-03',
        lecturerStipendFrom: '2026-11-17',
        physicianPolicyFrom: '2023-04-25',
      },
      sources: [
        { srcId: 'SRC-261', locator: 'IRPR §§82, 87.2(3)(d)' },
        {
          srcId: 'SRC-269',
          locator: 'ee-lmia-policy Parts 1–2; ee-amendment-2; ee-changes',
        },
        { srcId: 'SRC-279', locator: 'ee-doctors Parts 1–2' },
      ],
    },
    eeFunds: {
      value: {
        amounts: [15263, 19001, 23360, 28362, 32168, 36280, 40392],
        additional: 4112,
        published: '2025-07-07',
      },
      sources: [
        {
          srcId: 'SRC-268',
          locator: 'ee-funds, How much money you need, July 7 2025 table',
        },
        {
          srcId: 'SRC-261',
          locator: 'IRPR ss.2 (minimum necessary income), 76(1)(b)(i)',
        },
      ],
    },
    atlanticWork: {
      value: {
        window: 5,
        maxTeer: 4,
        graduateYears: 2,
        residenceMonths: 16,
        excludedStudyPercent: 50,
        maxOwnershipPercent: 50,
        graduateMaxDistancePercent: 50,
        higherLanguage: 5,
        otherLanguage: 4,
        minPostsecondaryYears: 1,
      },
      sources: [
        { srcId: 'SRC-261', locator: 'IRPR §87.3(3)–(9)' },
        {
          srcId: 'SRC-270',
          locator:
            'aip-work, Ineligible studies; aip-job; aip-education; aip-language',
        },
      ],
    },
    atlanticFunds: {
      value: {
        amounts: [3815, 4750, 5840, 7090, 8042, 9070, 10098],
        additional: 1028,
        published: '2025-07-29',
      },
      sources: [
        {
          srcId: 'SRC-270',
          locator: 'aip-funds, How much money you need, July 29 2025 table',
        },
        { srcId: 'SRC-261', locator: 'IRPR s.87.3(2)(g)' },
      ],
    },

    pnpInvestment: {
      value: { minEquityShare: 1 / 3, minEquityInvestment: 1_000_000 },
      sources: [
        {
          srcId: 'SRC-261',
          locator: 'IRPR s87(5)–(6): active investment exception',
        },
      ],
    },
    ontarioWorkforce: {
      value: {
        driverNocs: ['73300', '73301'],
        engineeringOfferPrefix: '223',
        engineeringWorkPrefix: '213',
        pharmacyAssistantNoc: '33103',
        pharmacistNoc: '31120',
        nurseAideNoc: '33102',
        acceptedNursingNocs: ['31301', '32101'],
        tradePrefixes: ['72', '73', '82', '83', '93', '6320', '62200'],
        excludedTradePrefixes: ['726', '932'],

        eoiOpens: '2026-08-04',
        employerDays: 14,
        applicantDays: 17,
        businessYears: 3,
        gtaRevenue: 1_000_000,
        designatedRevenue: 500_000,
        otherRevenue: 250_000,
        gtaEmployees: 5,
        outsideEmployees: 3,
        hoursPerWeek: 30,
        hoursPerYear: 1560,
        equityPercentExclusive: 10,
        highTeerMax: 3,
        teerMax: 5,
        graduateWindowYears: 3,
        graduateStudyYears: 2,
        sameJobMonths: 6,
        graduateJobMonths: 3,
        relatedJobMonths: 24,
        lowerTeerMonths: 9,
        experienceHoursPerWeek: 30,
        experienceWindowMonths: 12,
        highLanguage: 6,
        tradeLanguage: 5,
        lowerLanguage: 4,
        languageYears: 2,
        ecaYears: 5,
        postsecondaryYears: 1,
        // The page gives no end date: the fees apply until Ontario changes them.
        gtaFee: 2000,
        outsideFee: 1500,
        feesCheckedOn: '2026-12-22',
      },
      sources: [
        {
          srcId: 'SRC-272',
          locator:
            'OINP application process (272d, Updated 2026-10-20): Cost to apply (gtaFee, outsideFee)',
        },
        {
          srcId: 'SRC-272',
          locator:
            'O. Reg. 422/17 ss1, 4–7, 15–16; Workforce Priority: Steps to apply; 2026 program updates, August 4; OINP application process: Cost to apply',
        },
        {
          srcId: 'SRC-272',
          locator:
            'Workforce Priority (272b, Updated 2026-11-18): Work experience, Full-time work experience and Work experience in the employment position',
          url: canadaSourcePages.ontarioWorkforce,
        },
        {
          srcId: 'SRC-571',
          locator:
            'O. Reg. 422/17 (e-Laws, consolidation from 2026-06-25, checked 2026-11-29) s.1 full-time: 1,560 hours in 12 months and 30 hours a week (hoursPerYear, hoursPerWeek); s.5(1) paras 4–8 and s.6: 12-month and two-year look-back (experienceWindowMonths)',
        },
        {
          srcId: 'SRC-279',
          locator: 'OINP employer guide: requirements and deadlines',
        },
      ],
    },
    // Applications not yet approved count towards the next year's allocation.
    ontarioAllocation: {
      value: { year: 2026, reachedOn: '2026-12-22', nominations: 14119 },
      sources: [
        {
          srcId: 'SRC-272',
          locator:
            '2026 program updates, December 22: Ontario’s 2026 nomination allocation reached',
        },
      ],
    },
    quebecSelection: {
      value: {
        minimumAge: 18,
        responseDays: 30,
        filingDays: 60,
        recognitionWindowYears: 1,
        valuesDays: 60,
        valuesYears: 2,
        valuesQuestions: 20,
        valuesPassPercent: 75,
        valuesHours: 3,
        retryDays: 14,
        languageYears: 2,
        highOral: 7,
        highWritten: 5,
        lowerOral: 5,
        partnerOral: 4,
        highFeerMax: 2,
        feerMax: 5,
        internshipMonths: 3,
        highWorkMonths: 12,
        lowerWorkMonths: 24,
        lowerLocalMonths: 12,
        lowerOutsideMax: 12,
        talentWorkMonths: 36,
        educationYears: 1,
        vocationalHours: 900,
        lowerSecondaryHours: 600,
        universityCredits: 30,
        equivalenceYears: 5,
        orderDocumentYears: 2,
        orderPageUpdatedEn: '2026-11-27',
        orderPageUpdatedFr: '2026-11-25',
        // Accepted French-language secondary diplomas count as this level in
        // every skill; the passage predates the guide's first listed update.
        diplomaFrenchLevel: 9,
        diplomaLevelFrom: '2025-07-29',
      },
      sources: [
        {
          srcId: 'SRC-273',
          locator:
            'PSTQ Requirements: General requirements, Streams 1–4; Applying: Actions to be taken; Values and Online assessment; Demonstrate your knowledge of French',
        },
        {
          srcId: 'SRC-273',
          locator:
            'Knowledge of French (273j, Last update 2026-11-27): Documents from a professional order',
          url: canadaSourcePages.quebecFrenchEn,
        },
        {
          srcId: 'SRC-278',
          locator:
            'Connaissance du français (278h, Dernière mise à jour 2026-11-25) : Documents d’un ordre professionnel',
          url: canadaSourcePages.quebecFrenchFr,
        },
        {
          srcId: 'SRC-278',
          locator:
            'Québec Gazette, PSTQ arts.32.1–32.14 (PDF pp.3–5, printed pp.4959–4961), procedure amendment and exigences',
        },
        {
          srcId: 'SRC-660',
          locator:
            'GPI 3.9 §6.5.7.3, pp.33–34 (diplomaFrenchLevel); change log, pp.6–7 (the 2025-08-14 update concerns §7 of that edition)',
        },
        {
          srcId: 'SRC-661',
          locator:
            'MIFI disclosure dated 2025-07-29, PDF pp.1, 3 and 19 (Q45): accepted PSTQ selection evidence and contemporaneous GPI link (diplomaLevelFrom, read with SRC-660)',
        },
      ],
    },
    // Three-month amounts by the number of accompanying minors. The scale counts
    // adults without saying who they are, so a single applicant with adult
    // dependants takes the rows for two or more adults.
    quebecSelectionScales: {
      value: [
        {
          from: '2026-01-01',
          to: '2026-12-31',
          single: [3957, 5318, 6002, 6687],
          couple: [5803, 6500, 7016, 7531],
          // From the NPI: with three minors, a dollar above the contract form.
          singleWithAdults: [5803, 6500, 7016, 7532],
          extraMinorSingle: 685,
          extraMinorCouple: 516,
          extraAdultCouple: 1845,
        },
        {
          from: '2027-01-01',
          to: '2027-12-31',
          single: [4081, 5485, 6191, 6897],
          couple: [5986, 6705, 7237, 7769],
          // The contract form's rows for two adults: no NPI for 2027 yet.
          singleWithAdults: [5986, 6705, 7237, 7769],
          extraMinorSingle: 706,
          extraMinorCouple: 532,
          extraAdultCouple: 1903,
        },
      ],
      sources: [
        {
          srcId: 'SRC-273',
          locator:
            'Financial self-sufficiency scale 2027 (quebec-funds.pdf), p.1 (the same address held the 2026 scale until December 2026)',
        },
        {
          srcId: 'SRC-856',
          locator: 'NPI 2025-001 p.3, Annexe C, three-month needs in 2026',
        },
        {
          srcId: 'SRC-830',
          locator:
            'Gazette officielle du Québec, December 26, 2026, Avis d’indexation: Annexe C, people counted by age (PDF p.7, printed p.930)',
        },
      ],
    },
    quebecSelectionFees: {
      value: [
        { from: '2026-01-01', to: '2026-12-31', first: 940, other: 201 },
        { from: '2027-01-01', to: '2027-12-31', first: 970, other: 207 },
      ],
      sources: [
        {
          srcId: 'SRC-273',
          locator: 'Applying: Paying the fees for examining an application',
        },
        {
          srcId: 'SRC-830',
          locator:
            'p.1, Demande de sélection à titre permanent: Travailleur qualifié; Chaque membre de la famille',
        },
        {
          srcId: 'SRC-660',
          locator:
            'GPI 3.9 §5.3: fees due when the application is filed (p.12)',
        },
      ],
    },
  },
} satisfies {
  ruleSetId: string;
  asOf: string;
  values: Record<string, Parameter<unknown>>;
};
