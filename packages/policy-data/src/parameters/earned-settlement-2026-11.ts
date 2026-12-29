import type { ParameterSet } from '../types';

// Earned Settlement as announced in SRC-001 (CP 1707, 2026-11-02). Locators
// are physical PDF pages. Not in force.
export const earnedSettlement2026_11 = {
  ruleSetId: 'earned-settlement-2026-11',
  asOf: '2026-12-29',
  values: {
    // Breaches and criminality count from this age (p12, p13); younger
    // applicants are exempt from earnings, English and Life in the UK (p15, p21).
    adultAge: {
      value: 18,
      sources: [
        { srcId: 'SRC-001', locator: 'p12' },
        { srcId: 'SRC-001', locator: 'p13' },
        { srcId: 'SRC-001', locator: 'p15' },
        { srcId: 'SRC-001', locator: 'p21' },
      ],
    },

    // A child dependant this age or over when the family becomes eligible
    // must qualify independently (p30).
    independentAge: {
      value: 25,
      sources: [
        { srcId: 'SRC-001', locator: 'p30' },
        { srcId: 'SRC-001', locator: 'p31' },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 8 Response, p16',
        },
      ],
    },

    // From this age the earnings, English and Life in the UK requirements do
    // not apply (p15, p21).
    exemptionAge: {
      value: 65,
      sources: [
        { srcId: 'SRC-001', locator: 'p15' },
        { srcId: 'SRC-001', locator: 'p21' },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 16 Response, pp21–22',
        },
      ],
    },
    settlementEnglishLevel: {
      value: 'B2',
      sources: [{ srcId: 'SRC-001', locator: 'p21' }],
    },
    // Hong Kong BN(O) settlement, outside the framework, will need B2 as well.
    // The Home Office gives a "current expectation", not law: rule changes in
    // the first month, B2 for applications from the second, B1 until then. No
    // day has been given, so both are months, YYYY-MM (PD-728).
    hongKongBnoEnglishRulesChangeMonth: {
      value: '2027-03',
      sources: [
        { srcId: 'SRC-862', locator: '52172, Answer ¶1' },
        { srcId: 'SRC-862', locator: '52594, Answer ¶1' },
        { srcId: 'SRC-862', locator: '50352, Answer ¶1' },
      ],
    },
    hongKongBnoEnglishB2FromMonth: {
      value: '2028-03',
      sources: [
        { srcId: 'SRC-862', locator: '52172, Answer ¶1–2' },
        { srcId: 'SRC-862', locator: '52594, Answer ¶1' },
        { srcId: 'SRC-862', locator: '50352, Answer ¶2–3' },
      ],
    },

    // GBP per year
    earningsThreshold3Year: {
      value: 125141,
      sources: [
        { srcId: 'SRC-001', locator: 'p15' },
        { srcId: 'SRC-001', locator: 'p46' },
      ],
    },
    earningsThreshold5Year: {
      value: 50271,
      sources: [
        { srcId: 'SRC-001', locator: 'p15' },
        { srcId: 'SRC-001', locator: 'p46' },
      ],
    },
    // Also the minimum for the 20-year pathway (p46). Set at the point where
    // National Insurance contributions start (SRC-813 Recommendation 2
    // Response; p17, p52), though p15 links it to income tax and has not been
    // corrected. If the two part before the rules, the Statement of Changes
    // decides (PD-042).
    earningsThresholdMinimum: {
      value: 12571,
      sources: [
        { srcId: 'SRC-001', locator: 'p15' },
        { srcId: 'SRC-001', locator: 'p38' },
        { srcId: 'SRC-001', locator: 'p46' },
        { srcId: 'SRC-001', locator: 'p47' },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 2 Response, pp11–12',
        },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 3 Response, p12',
        },
      ],
    },
    // Couples combining earnings; meets the minimum only (p17). Twice the
    // individual threshold (SRC-813 Recommendation 3 Response).
    householdEarningsThreshold: {
      value: 25142,
      sources: [
        { srcId: 'SRC-001', locator: 'p17' },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 3 Response, p12',
        },
      ],
    },

    bestYears3Year: {
      value: { required: 3, window: 4 },
      sources: [
        { srcId: 'SRC-001', locator: 'p16' },
        { srcId: 'SRC-001', locator: 'p46' },
      ],
    },
    bestYears5Year: {
      value: { required: 3, window: 5 },
      sources: [
        { srcId: 'SRC-001', locator: 'p16' },
        { srcId: 'SRC-001', locator: 'p46' },
      ],
    },
    // p15 says "at least three years"; p16 and Table 1 (p46) say 5 of 7.
    // We follow Table 1 and the rules must state the assumption (PD-041).
    bestYears10Year: {
      value: { required: 5, window: 7 },
      sources: [
        { srcId: 'SRC-001', locator: 'p16' },
        { srcId: 'SRC-001', locator: 'p46' },
      ],
    },
    bestYears20Year: {
      value: { required: 5, window: 7 },
      sources: [{ srcId: 'SRC-001', locator: 'p46' }],
    },

    // No specified public funds in this many years before applying, for the
    // 3, 5 and 10-year pathways.
    publicFundsLookbackYears: {
      value: 5,
      sources: [
        { srcId: 'SRC-001', locator: 'p18' },
        { srcId: 'SRC-001', locator: 'p46' },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 12 Response, p18',
        },
      ],
    },

    // Care workers who entered or switched into the route before the
    // Immigration White Paper (CP 1326) keep the 5-year period if paid at least
    // this (GBP per year) (p42). The paper is dated May 2025 (p42; SRC-012
    // cover); the day is its gov.uk publication date (PD-035).
    careWorkerSalaryThreshold: {
      value: 25000,
      sources: [{ srcId: 'SRC-001', locator: 'p42' }],
    },
    whitePaperPublished: {
      value: '2025-05-12',
      sources: [
        { srcId: 'SRC-001', locator: 'p42' },
        { srcId: 'SRC-012', locator: 'cover' },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 16 Response, p21',
        },
      ],
    },

    // "Pre April 2024 cohort" (p44): workers already on the Skilled Worker
    // route when the 2024 salary thresholds rose. p44 gives no date; it is
    // taken from the current rules' transitional option (SW 4.2(b)(ii), whose
    // 2030 sunset p44 mentions) (PD-040).
    preApril2024CohortBefore: {
      value: '2024-04-04',
      sources: [
        { srcId: 'SRC-001', locator: 'p44' },
        { srcId: 'SRC-004', locator: 'SW 4.2(b)(ii)' },
      ],
    },

    // Qualifying residence in years for each pathway.
    pathwayYears3: {
      value: 3,
      sources: [
        { srcId: 'SRC-001', locator: 'p15' },
        { srcId: 'SRC-001', locator: 'p46' },
      ],
    },
    pathwayYears5: {
      value: 5,
      sources: [
        { srcId: 'SRC-001', locator: 'p15' },
        { srcId: 'SRC-001', locator: 'p46' },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 4 Response, p13',
        },
      ],
    },
    pathwayYears10: {
      value: 10,
      sources: [
        { srcId: 'SRC-001', locator: 'p15' },
        { srcId: 'SRC-001', locator: 'p46' },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 4 Response, p13',
        },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 13 Response, p19',
        },
      ],
    },
    // Public funds use (p18) or a qualifying immigration breach (p13).
    pathwayYears20: {
      value: 20,
      sources: [
        { srcId: 'SRC-001', locator: 'p13' },
        { srcId: 'SRC-001', locator: 'p18' },
        { srcId: 'SRC-001', locator: 'p39' },
        { srcId: 'SRC-001', locator: 'p46' },
        {
          srcId: 'SRC-813',
          locator: 'Appendix 4, Recommendation 13 Response, p19',
        },
      ],
    },

    // Refugee pathways (Chapter 7, p36–p40; Table 2, p47–p48).
    protectionPathwayYearsSafeAndLegal: {
      value: 5,
      sources: [
        { srcId: 'SRC-001', locator: 'p37' },
        { srcId: 'SRC-001', locator: 'p40' },
        { srcId: 'SRC-001', locator: 'p47' },
      ],
    },
    protectionPathwayYearsWorkAndStudy: {
      value: 10,
      sources: [
        { srcId: 'SRC-001', locator: 'p38' },
        { srcId: 'SRC-001', locator: 'p40' },
        { srcId: 'SRC-001', locator: 'p47' },
      ],
    },
    protectionPathwayYearsCore: {
      value: 20,
      sources: [
        { srcId: 'SRC-001', locator: 'p38' },
        { srcId: 'SRC-001', locator: 'p40' },
        { srcId: 'SRC-001', locator: 'p47' },
      ],
    },
    // Added for illegal entry as an adult, whatever the route (p38, p13),
    // unless Article 31 of the Refugee Convention applies (p39, p48).
    illegalEntryAdditionalYears: {
      value: 10,
      sources: [
        { srcId: 'SRC-001', locator: 'p38' },
        { srcId: 'SRC-001', locator: 'p39' },
        { srcId: 'SRC-001', locator: 'p48' },
      ],
    },
    // Years earning at least earningsThresholdMinimum on Protection Work and
    // Study, for those contributing through work (p38, p47).
    protectionWorkQualifyingYears: {
      value: 3,
      sources: [
        { srcId: 'SRC-001', locator: 'p38' },
        { srcId: 'SRC-001', locator: 'p47' },
      ],
    },
    ukrsEnglishLevel: {
      value: 'A2',
      sources: [
        { srcId: 'SRC-001', locator: 'p21' },
        { srcId: 'SRC-001', locator: 'p37' },
        { srcId: 'SRC-001', locator: 'p39' },
        { srcId: 'SRC-001', locator: 'p47' },
      ],
    },
    // UK Resettlement Scheme arrivals before this date are Legacy Safe and
    // Legal Routes, outside the framework (p26 note 13).
    legacySafeAndLegalArrivalsBefore: {
      value: '2027-04-06',
      sources: [{ srcId: 'SRC-001', locator: 'p26' }],
    },
  },
} satisfies ParameterSet;
