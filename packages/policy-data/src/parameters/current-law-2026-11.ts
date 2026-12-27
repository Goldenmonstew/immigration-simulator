import type { ParameterSet } from '../types';

// Immigration Rules in force (SRC-004 Appendix Skilled Worker, version
// 2026-10-08), with the Skilled Worker settlement changes laid in HC 791
// (SRC-814) from 2027-01-27.
export const currentLaw2026_11 = {
  ruleSetId: 'current-law-2026-11',
  asOf: '2026-12-21',
  values: {
    familyLifeHistoricAbsencesBefore: {
      value: '2022-06-20',
      sources: [{ srcId: 'SRC-008', locator: 'CR 3.6' }],
    },
    settlementEnglishExceptionYears: {
      value: 15,
      sources: [
        { srcId: 'SRC-014', locator: 'EL 1.1(d)(i)' },
        { srcId: 'SRC-025', locator: 'KoLL 3.2(a)' },
      ],
    },
    // SRC-034 GR 8.1: non-doctoral applications before this date receive
    // two years, measured from the decision date, not the application date.
    graduateNonDoctoralEarlyGrantMonths: {
      value: 24,
      sources: [
        { srcId: 'SRC-034', locator: 'GR 8.1, non-doctoral table row' },
      ],
    },
    graduateNonDoctoralShorterGrantFrom: {
      value: '2027-01-01',
      sources: [
        { srcId: 'SRC-034', locator: 'GR 8.1, non-doctoral table row' },
      ],
    },
    // GBP, standard in-country Skilled Worker application for up to 3 years;
    // not the Immigration Salary List or Health and Care fee.
    skilledWorkerExtensionFeeInUk: {
      value: 943,
      sources: [
        {
          srcId: 'SRC-030',
          locator: 'Application fees: inside the UK, up to 3 years',
        },
      ],
    },
    immigrationHealthSurchargePerYear: {
      value: 1035,
      sources: [
        {
          srcId: 'SRC-030',
          locator: 'How much it costs: healthcare surcharge, per year',
        },
      ],
    },
    // GBP, in-country BN(O) permission for 30 months, per applicant.
    hongKongBnoExtensionFee: {
      value: 206,
      sources: [
        {
          srcId: 'SRC-031',
          locator:
            '9. Other applications made in the UK: Hong Kong British National (In-Country) for 30 months - main applicant and dependants; Fee from 8 October 2026',
        },
      ],
    },
    // GBP, in-country partner extension under Leave to remain - Other.
    familyPartnerExtensionFee: {
      value: 1407,
      sources: [
        {
          srcId: 'SRC-031',
          locator:
            '9. Other applications made in the UK: Leave to remain - Other; Fee from 8 October 2026',
        },
      ],
    },
    settlementApplicationFee: {
      value: 3226,
      sources: [
        {
          srcId: 'SRC-031',
          locator:
            '9. Other applications made in the UK: Indefinite leave to remain - main applicant and dependants; Fee from 8 October 2026',
        },
      ],
    },
    // Continuous residence: no more than this many days outside the UK in any
    // window of this many months (CR 3.1).
    continuousResidenceMaxAbsenceDays: {
      value: 180,
      sources: [{ srcId: 'SRC-008', locator: 'CR 3.1' }],
    },
    continuousResidenceWindowMonths: {
      value: 12,
      sources: [{ srcId: 'SRC-008', locator: 'CR 3.1' }],
    },
    continuousResidenceReferenceDays: {
      value: 28,
      sources: [{ srcId: 'SRC-008', locator: 'CR 1.1(b)' }],
    },
    continuousResidenceLegacyPermissionBefore: {
      value: '2018-01-11',
      sources: [{ srcId: 'SRC-008', locator: 'CR 3.2' }],
    },
    continuousResidenceGracePeriodFrom: {
      value: '2020-08-01',
      sources: [
        { srcId: 'SRC-008', locator: 'CR 2.1(d), CR 4.1(d)(v), CR 4.3' },
      ],
    },
    continuousResidenceGracePeriodTo: {
      value: '2020-08-31',
      sources: [
        { srcId: 'SRC-008', locator: 'CR 2.1(d), CR 4.1(d)(v), CR 4.3' },
      ],
    },

    // Settlement applicants under 18 or aged 65 and over are exempt from the
    // English language and Life in the UK requirements.
    settlementMinorAge: {
      value: 18,
      sources: [
        { srcId: 'SRC-014', locator: 'EL 1.1(b)' },
        { srcId: 'SRC-015', locator: 'KOL 1.1(b)' },
      ],
    },
    settlementExemptionAge: {
      value: 65,
      sources: [
        { srcId: 'SRC-014', locator: 'EL 1.1(a)' },
        { srcId: 'SRC-015', locator: 'KOL 1.1(a)' },
      ],
    },
    // B1 before 2027-03-26, B2 from then.
    longResidenceSettlementEnglishBefore: {
      value: 'B1',
      sources: [{ srcId: 'SRC-005', locator: 'LR 13.1(a)' }],
    },
    longResidenceSettlementEnglish: {
      value: { cefrLevel: 'B2', applicationsFrom: '2027-03-26' },
      sources: [{ srcId: 'SRC-005', locator: 'LR 13.1(b)' }],
    },

    // Long Residence absences that started before this date: no more than 548
    // days in all and 184 days at a time instead of CR 3.1 (CR 3.3).
    longResidenceLegacyAbsenceBefore: {
      value: '2024-04-11',
      sources: [{ srcId: 'SRC-008', locator: 'CR 3.3' }],
    },
    longResidenceLegacyMaxTotalAbsenceDays: {
      value: 548,
      sources: [{ srcId: 'SRC-008', locator: 'CR 3.3(a)' }],
    },
    longResidenceLegacyMaxSingleAbsenceDays: {
      value: 184,
      sources: [{ srcId: 'SRC-008', locator: 'CR 3.3(b)' }],
    },
    longResidenceQualifyingYears: {
      value: 10,
      sources: [{ srcId: 'SRC-005', locator: 'LR 11.1' }],
    },
    // Months on the current route by the application date, unless the
    // current permission was granted before the second date (LR 11.4).
    longResidenceCurrentRouteMonths: {
      value: 12,
      sources: [{ srcId: 'SRC-005', locator: 'LR 11.3' }],
    },
    longResidenceCurrentRouteGrantedFrom: {
      value: '2024-04-11',
      sources: [{ srcId: 'SRC-005', locator: 'LR 11.4' }],
    },

    // Hours per week behind the annual going rates (Table 1 introduction;
    // Table 2 and the additional tables follow the same basis).
    goingRateWeeklyHours: {
      value: 37.5,
      sources: [{ srcId: 'SRC-017', locator: 'Table 1 introduction' }],
    },

    skilledWorkerQualifyingYears: {
      value: 5,
      sources: [
        { srcId: 'SRC-004', locator: 'SW 21.1' },
        { srcId: 'SRC-814', locator: 'APP SW11, SW 21.1(a), p16' },
      ],
    },

    // HC 791 (SRC-814): Skilled Worker settlement applications made on or
    // after this date are decided under SW 19.2(e)–(f), SW 21.1–21.4 and
    // SW 23A; earlier ones under the rules in force on the day before.
    skilledWorkerEarnedSettlementFrom: {
      value: '2027-01-27',
      sources: [
        { srcId: 'SRC-814', locator: 'Implementation, p6' },
        { srcId: 'SRC-814', locator: 'APP SW10, SW 19.2(e)(i)–(ii), p15' },
        { srcId: 'SRC-815', locator: '§5.14, p4; §6.7, p10' },
      ],
    },
    // SW 21.1(b): 10 years where SW 23A.3 does not apply.
    skilledWorkerQualifyingYearsTen: {
      value: 10,
      sources: [{ srcId: 'SRC-814', locator: 'APP SW11, SW 21.1(b), p16' }],
    },
    // GBP per year, SW 23A.3 rows C and D: the general salary for settlement
    // after 5 years without a transitional basis.
    skilledWorkerFiveYearSalary: {
      value: 50271,
      sources: [
        { srcId: 'SRC-814', locator: 'APP SW12, SW 23A.3 rows C and D, p18' },
        { srcId: 'SRC-815', locator: '§5.4, p3' },
      ],
    },
    // GBP per year, SW 23A.3 rows A (care workers) and B (Table 3 or 3a).
    skilledWorkerTransitionalSalary: {
      value: 25000,
      sources: [
        {
          srcId: 'SRC-814',
          locator: 'APP SW12, SW 23A.3 rows A and B, pp17–18',
        },
      ],
    },
    // GBP, SW 23A.3 row A: earnings from the sponsor in the 12 months ending
    // on the date of application or, if self-employed, in the last full
    // financial year before it (SW 23A.5–23A.7).
    skilledWorkerCareEarnings: {
      value: 25000,
      sources: [
        { srcId: 'SRC-814', locator: 'APP SW12, SW 23A.3 row A, pp17–18' },
        { srcId: 'SRC-814', locator: 'APP SW12, SW 23A.5–23A.7, p19' },
        { srcId: 'SRC-815', locator: '§5.8, p3' },
      ],
    },
    // Months ending on the date of application over which the row A
    // earnings are counted, unless self-employed (SW 23A.5, adjusted under
    // SW 23A.7).
    skilledWorkerCareEarningsMonths: {
      value: 12,
      sources: [
        { srcId: 'SRC-814', locator: 'APP SW12, SW 23A.5, SW 23A.7, p19' },
        { srcId: 'SRC-815', locator: '§5.8, p3' },
      ],
    },
    // Months of unpaid absence or reduced pay for a reason in SUI 36.1. Up to
    // this many in all, the rest of the 12 may be taken pro rata; with any one
    // longer, the 12 months ending when the first such one started.
    skilledWorkerCareAbsenceMonths: {
      value: 3,
      sources: [
        { srcId: 'SRC-814', locator: 'APP SW12, SW 23A.7, p19' },
        { srcId: 'SRC-815', locator: '§5.10, p3' },
      ],
    },
    // SW 21.2(a): the 5-year period of rows A and B must include permission
    // granted on an application made before this date (not under SW 21.3).
    skilledWorkerTransitionalApplicationsBefore: {
      value: '2025-05-12',
      sources: [
        { srcId: 'SRC-814', locator: 'APP SW11, SW 21.2(a), SW 21.3, p16' },
        { srcId: 'SRC-815', locator: '§5.7, p3' },
      ],
    },
    // SW 5.1(c): the most months from the application to the start date on the
    // certificate of sponsorship.
    skilledWorkerCertificateStartMonths: {
      value: 3,
      sources: [{ srcId: 'SRC-004', locator: 'SW 5.1(c)' }],
    },
    // SOC 2020 care worker codes: the last granted permission under
    // SW 21.2(b)(i) and the jobs SW 11.2 keeps under SW 6.1B (the SOC 2010
    // codes 6145 and 6146 cannot be entered).
    skilledWorkerCareOccupations: {
      value: ['6135', '6136'],
      sources: [
        { srcId: 'SRC-814', locator: 'APP SW11, SW 21.2(b)(i), p16' },
        { srcId: 'SRC-814', locator: 'APP SW9, SW 11.2, p15' },
      ],
    },
    // SW 19.2(e)(ii)(1): days after completing the 5-year period.
    skilledWorkerOneOffWindowDays: {
      value: 28,
      sources: [
        { srcId: 'SRC-814', locator: 'APP SW10, SW 19.2(e)(ii)(1), p15' },
        { srcId: 'SRC-815', locator: '§5.12, p4' },
      ],
    },

    // GBP per year, general salary threshold for permission (SW 4.2 Option A)
    // and for settlement (SW 24.3 row A).
    skilledWorkerGeneralSalaryThreshold: {
      value: 41700,
      sources: [
        { srcId: 'SRC-004', locator: 'SW 4.2' },
        { srcId: 'SRC-004', locator: 'SW 24.3 row A' },
      ],
    },
    // New entrant permission (SW 4.2 Option E): salary of at least this amount
    // and this percentage of the going rate. SW 12.3 caps the combined Skilled
    // Worker, Graduate and Tier 2 permission. Evaluated for the game's
    // Graduate switch only (task 35), not for settlement.
    skilledWorkerNewEntrantSalaryThreshold: {
      value: 33400,
      sources: [{ srcId: 'SRC-004', locator: 'SW 4.2 Option E' }],
    },
    skilledWorkerNewEntrantGoingRatePercent: {
      value: 70,
      sources: [{ srcId: 'SRC-004', locator: 'SW 4.2 Option E' }],
    },
    skilledWorkerNewEntrantMaxCombinedYears: {
      value: 4,
      sources: [{ srcId: 'SRC-004', locator: 'SW 12.3' }],
    },
    // SW 12.2(f): an expired Graduate permission must have expired less than
    // this many years before the date of application.
    skilledWorkerNewEntrantGraduateExpiryYears: {
      value: 2,
      sources: [{ srcId: 'SRC-004', locator: 'SW 12.2(f)' }],
    },
    // SW 18.1: the most years from the start to the end date of a CoS.
    skilledWorkerCertificateMaxYears: {
      value: 5,
      sources: [{ srcId: 'SRC-004', locator: 'SW 18.1' }],
    },
    // SW 18.1: permission runs until this many days after the CoS end date.
    skilledWorkerGrantDaysAfterCos: {
      value: 14,
      sources: [{ srcId: 'SRC-004', locator: 'SW 18.1' }],
    },
    // GBP per year, settlement general salary for the other SW 24.3 rows:
    // B (Immigration Salary List), C (meets SW 4.2(b)), D (Immigration Salary
    // List and SW 4.2(b), or a Table 3 health or education occupation). Row E
    // (Tier 2 (General) STEM codes) is not modelled.
    skilledWorkerSettlementSalaryRowB: {
      value: 33400,
      sources: [{ srcId: 'SRC-004', locator: 'SW 24.3 row B' }],
    },
    skilledWorkerSettlementSalaryRowC: {
      value: 31300,
      sources: [{ srcId: 'SRC-004', locator: 'SW 24.3 row C' }],
    },
    skilledWorkerSettlementSalaryRowD: {
      value: 25000,
      sources: [{ srcId: 'SRC-004', locator: 'SW 24.3 row D' }],
    },
    skilledWorkerSettlementSalaryRowE: {
      value: 25000,
      sources: [{ srcId: 'SRC-004', locator: 'SW 24.3 row E' }],
    },
    skilledWorkerSettlementRowEOccupations: {
      value: ['2111', '2112', '2113', '2114', '2119', '2150', '2311'],
      sources: [{ srcId: 'SRC-004', locator: 'SW 24.3 row E, SOC 2010' }],
    },
    // New Tier 2 applications closed at 9am. Earlier applications kept the old rules.
    skilledWorkerTier2ClosureDate: {
      value: '2020-12-01',
      sources: [{ srcId: 'SRC-792', locator: 'Implementation, PDF pp. 4–5' }],
    },
    skilledWorkerTier2ClosureTime: {
      value: '09:00',
      sources: [{ srcId: 'SRC-792', locator: 'Implementation, PDF pp. 4–5' }],
    },
    skilledWorkerTier2SalaryTransitionBefore: {
      value: '2026-12-01',
      sources: [
        { srcId: 'SRC-004', locator: 'SW 14.5(a), SW 14.5(c)(iii)' },
        { srcId: 'SRC-050', locator: '§13.5 and §22.4' },
      ],
    },
    skilledWorkerGeneralSalaryWeeklyHours: {
      value: 48,
      sources: [{ srcId: 'SRC-004', locator: 'SW 14.3–14.3A, SW 24.4(a)' }],
    },
    skilledWorkerTable3aOpenOccupation: {
      value: '6131',
      sources: [{ srcId: 'SRC-017', locator: 'Table 3a, introduction' }],
    },
    childPermissionExpiryGraceDays: {
      value: 14,
      sources: [{ srcId: 'SRC-018', locator: 'CHI 1.2(a)' }],
    },
    // SW 4.2(b)(ii): granted Skilled Worker permission under the rules before
    // this date, continuous Skilled Worker permission since, and applying
    // before the next date. Also the cut-off of Appendix Skilled Occupations
    // Table 2a.
    skilledWorkerPre2024RulesBefore: {
      value: '2024-04-04',
      sources: [
        { srcId: 'SRC-004', locator: 'SW 4.2(b)(ii)' },
        { srcId: 'SRC-017', locator: 'Table 2a' },
        { srcId: 'SRC-060', locator: 'Implementation' },
      ],
    },
    // HC 791 replaced 4 April 2030 for applications from 2027-01-27; every
    // earlier application was before either date.
    skilledWorkerPre2024ApplicationsBefore: {
      value: '2035-04-04',
      sources: [
        { srcId: 'SRC-004', locator: 'SW 4.2(b)(ii)' },
        { srcId: 'SRC-814', locator: 'APP SW2, SW 4.2(b)(ii), p13' },
        { srcId: 'SRC-814', locator: 'APP SO1, Table 2a, p20' },
        { srcId: 'SRC-814', locator: 'Implementation, p6' },
      ],
    },
    // HC 791 deletes Appendix Immigration Salary List. For a CoS issued from
    // this date, SW 11.1 counts a job that was on the list when the previous
    // grant was sponsored on it, and SW 11.2 a care worker job meeting
    // SW 6.1B; SW 24.3 rows B and D refer to both.
    skilledWorkerIslDeletedFrom: {
      value: '2027-01-01',
      sources: [
        { srcId: 'SRC-814', locator: 'Implementation, p5' },
        { srcId: 'SRC-814', locator: 'APP SW9, SW 11.1–11.2, p15' },
        {
          srcId: 'SRC-814',
          locator: 'APP SW14–SW15, SW 24.3 rows B and D, pp19–20',
        },
        { srcId: 'SRC-814', locator: 'APP ISL1, p21' },
        { srcId: 'SRC-815', locator: '§5.22–5.24, pp5–6; §6.6, p10' },
      ],
    },
    // HC 217 amended Appendix Immigration Salary List from this date, with no
    // transitional provision (SRC-816 Implementation; SRC-818 change history),
    // renaming two entries only (SRC-816 APP ISL1–ISL2), so the list as HC 590
    // inserted it (SRC-060 APP ISL1) decides a CoS issued until the next date
    // too. The date only tells the two versions apart by name; for a grant
    // without a CoS date the list before either is the earlier Shortage
    // Occupation List.
    skilledWorkerIslHc217From: {
      value: '2024-10-08',
      sources: [
        { srcId: 'SRC-816', locator: 'Implementation, p5' },
        { srcId: 'SRC-816', locator: 'APP ISL1–ISL2, p57' },
        { srcId: 'SRC-818', locator: 'change_history, 2024-10-08 (HC 217)' },
        { srcId: 'SRC-060', locator: 'APP ISL1' },
      ],
    },
    // SRC-019 holds Appendix Immigration Salary List as HC 997 substituted it
    // from this date, a CoS issued earlier being under the rules of the day
    // before (SRC-817 Implementation, APP ISL1; SRC-818 change history); HC
    // 1333 then only reworded the 6131 criteria (SRC-716 APP ISL1). The
    // earlier version did not list SOC 1232 (SRC-060 APP ISL1).
    skilledWorkerIslVersionFrom: {
      value: '2025-07-22',
      sources: [
        { srcId: 'SRC-817', locator: 'Implementation' },
        { srcId: 'SRC-817', locator: 'APP ISL1' },
        {
          srcId: 'SRC-818',
          locator: 'change_history, 2025-07-22 (HC 997), 2025-11-11 (HC 1333)',
        },
        { srcId: 'SRC-716', locator: 'APP ISL1' },
        { srcId: 'SRC-060', locator: 'APP ISL1' },
      ],
    },
    // Tables 1a, 2aa and 3a of Appendix Skilled Occupations only apply to
    // those granted Skilled Worker permission under the rules before this
    // date with continuous Skilled Worker permission since (SW 6.1(d)).
    skilledWorkerPre2025RulesBefore: {
      value: '2025-07-22',
      sources: [
        { srcId: 'SRC-004', locator: 'SW 6.1(d)' },
        { srcId: 'SRC-017', locator: 'Table 1a' },
        { srcId: 'SRC-017', locator: 'Table 2aa' },
      ],
    },
    // Settlement applications made on or after this date need B2 English
    // unless exempt (inserted by HC 1691).
    skilledWorkerSettlementEnglish: {
      value: { cefrLevel: 'B2', applicationsFrom: '2027-03-26' },
      sources: [
        { srcId: 'SRC-004', locator: 'SW 22A.1' },
        { srcId: 'SRC-007', locator: 'p24, APP SW5' },
      ],
    },
    skilledWorkerDependantSettlementEnglish: {
      value: { cefrLevel: 'B2', applicationsFrom: '2027-03-26' },
      sources: [
        { srcId: 'SRC-004', locator: 'SW 44.1(b)' },
        { srcId: 'SRC-007', locator: 'pp24–25, APP SW8' },
      ],
    },
    // A Skilled Worker's dependent partner or child applying before that date.
    skilledWorkerDependantSettlementEnglishBefore: {
      value: 'B1',
      sources: [{ srcId: 'SRC-004', locator: 'SW 44.1(a)' }],
    },

    // Appendix Hong Kong British National (Overseas), version 2026-10-08.
    // Unchanged by Earned Settlement, whose earnings and other contribution
    // requirements do not apply to this route (SRC-863).
    hongKongBnoQualifyingYears: {
      value: 5,
      sources: [
        { srcId: 'SRC-020', locator: 'HK 62.1(b)' },
        { srcId: 'SRC-861', locator: 'p54' },
        { srcId: 'SRC-863', locator: '45761, Answer ¶1' },
        { srcId: 'SRC-863', locator: '50506, Answer ¶1' },
      ],
    },
    // B1 whatever the application date: HC 1691 did not add B2 to this
    // Appendix (it is not among those listed in EM 5.60). B2 is expected later
    // but is not law yet (hongKongBnoEnglishB2FromMonth, Earned Settlement).
    hongKongBnoSettlementEnglish: {
      value: 'B1',
      sources: [
        { srcId: 'SRC-020', locator: 'HK 60.1' },
        { srcId: 'SRC-007', locator: 'EM 5.60' },
        { srcId: 'SRC-861', locator: 'p55' },
        { srcId: 'SRC-862', locator: '50352, Answer ¶3' },
      ],
    },

    // Appendix Global Talent, version 2026-08-03. 3 years if endorsed by a
    // research body, under the exceptional talent criteria by Arts Council
    // England or Tech Nation, or granted on a prize; 5 years if endorsed under
    // the exceptional promise criteria by Arts Council England or Tech Nation.
    globalTalentQualifyingYearsShort: {
      value: 3,
      sources: [{ srcId: 'SRC-021', locator: 'GT 11.1' }],
    },
    globalTalentQualifyingYearsLong: {
      value: 5,
      sources: [{ srcId: 'SRC-021', locator: 'GT 11.2' }],
    },
    // B1 before 2027-03-26, B2 from then.
    // Also a dependent partner or child (GT 32.1).
    globalTalentSettlementEnglishBefore: {
      value: 'B1',
      sources: [
        { srcId: 'SRC-021', locator: 'GT 13.1(a)' },
        { srcId: 'SRC-021', locator: 'GT 32.1(a)' },
      ],
    },
    globalTalentSettlementEnglish: {
      value: { cefrLevel: 'B2', applicationsFrom: '2027-03-26' },
      sources: [
        { srcId: 'SRC-021', locator: 'GT 13.1(b)' },
        { srcId: 'SRC-021', locator: 'GT 32.1(b)' },
        { srcId: 'SRC-007', locator: 'EM 5.60' },
      ],
    },
    // Continuous years as the Global Talent's dependent partner, whatever the
    // principal's own qualifying period.
    globalTalentPartnerQualifyingYears: {
      value: 5,
      sources: [{ srcId: 'SRC-021', locator: 'GT 30.1' }],
    },

    // Appendix Settlement Family Life (10-year partner route), version
    // 2026-08-03.
    familyPartnerQualifyingYearsTen: {
      value: 10,
      sources: [{ srcId: 'SRC-022', locator: 'SETF 3.1' }],
    },
    // B1 before 2027-03-26, B2 from then: SETF 5.1 for the 10-year route,
    // Appendix KoLL (via E-ILRP.1.6) for the 5-year route, and for the
    // children of 5-year route partners aged 18 or over (Part 8 para 298(vii)).
    familyPartnerSettlementEnglishBefore: {
      value: 'B1',
      sources: [
        { srcId: 'SRC-022', locator: 'SETF 5.1(a)' },
        { srcId: 'SRC-022', locator: 'SETF 15.1(a)' },
        { srcId: 'SRC-025', locator: 'KoLL 2.2(b)' },
        { srcId: 'SRC-025', locator: 'KoLL 2.2(c)(i)' },
        { srcId: 'SRC-029', locator: 'para 298(vii)' },
      ],
    },
    familyPartnerSettlementEnglish: {
      value: { cefrLevel: 'B2', applicationsFrom: '2027-03-26' },
      sources: [
        { srcId: 'SRC-022', locator: 'SETF 5.1(b)' },
        { srcId: 'SRC-022', locator: 'SETF 15.1(b)' },
        { srcId: 'SRC-025', locator: 'KoLL 2.2(ba)' },
        { srcId: 'SRC-025', locator: 'KoLL 2.2(c)(ii)' },
        { srcId: 'SRC-029', locator: 'para 298(vii)' },
        { srcId: 'SRC-007', locator: 'EM 5.60' },
      ],
    },

    // Appendix FM (5-year partner route), version 2026-10-08.
    familyPartnerQualifyingYearsFive: {
      value: 5,
      sources: [{ srcId: 'SRC-024', locator: 'E-ILRP.1.3(1)' }],
    },
    // GBP per year, gross income of the applicant and partner (E-LTRP.3.2),
    // applied at settlement through E-ILRP.1.3(1A). Also the cap on the
    // transitional requirement (E-LTRP.3.8).
    familyPartnerMinimumIncome: {
      value: 29000,
      sources: [
        { srcId: 'SRC-024', locator: 'E-LTRP.3.1(a)' },
        { srcId: 'SRC-024', locator: 'E-LTRP.3.8' },
      ],
    },
    // A successful first partner (or fiancé(e)) application before this date,
    // with the same partner since: the transitional requirement applies.
    familyPartnerTransitionalBefore: {
      value: '2024-04-11',
      sources: [
        { srcId: 'SRC-024', locator: 'E-LTRP.3.5' },
        { srcId: 'SRC-024', locator: 'E-LTRP.3.6' },
      ],
    },
    familyPartnerTransitionalIncome: {
      value: 18600,
      sources: [{ srcId: 'SRC-024', locator: 'E-LTRP.3.7(a)(i)' }],
    },
    familyPartnerTransitionalFirstChild: {
      value: 3800,
      sources: [{ srcId: 'SRC-024', locator: 'E-LTRP.3.7(a)(ii)' }],
    },
    familyPartnerTransitionalAdditionalChild: {
      value: 2400,
      sources: [{ srcId: 'SRC-024', locator: 'E-LTRP.3.7(a)(iii)' }],
    },
    // Savings that make up an income shortfall: this amount plus the
    // shortfall, not 2.5 times it, at settlement (E-ILRP.1.3(1A)).
    familyPartnerSavingsBase: {
      value: 16000,
      sources: [
        { srcId: 'SRC-024', locator: 'E-LTRP.3.1(b)(i)' },
        { srcId: 'SRC-024', locator: 'E-LTRP.3.7(b)(i)' },
      ],
    },
    // Continuous years in the UK with refugee status or humanitarian
    // protection. Appendix Settlement Protection sets no English or Life in
    // the UK requirement (PD-072).
    protectionQualifyingYears: {
      value: 5,
      sources: [{ srcId: 'SRC-023', locator: 'STP 3.1' }],
    },

    // Appendix UK Ancestry, version 2026-08-03.
    ukAncestryQualifyingYears: {
      value: 5,
      sources: [{ srcId: 'SRC-026', locator: 'UKA 13.1' }],
    },
    ukAncestrySettlementEnglishBefore: {
      value: 'B1',
      sources: [{ srcId: 'SRC-026', locator: 'UKA 15.1(a)' }],
    },
    ukAncestrySettlementEnglish: {
      value: { cefrLevel: 'B2', applicationsFrom: '2027-03-26' },
      sources: [
        { srcId: 'SRC-026', locator: 'UKA 15.1(b)' },
        { srcId: 'SRC-007', locator: 'EM 5.60' },
      ],
    },

    // Appendix Innovator Founder, version 2026-08-03. The main applicant's
    // settlement has no English requirement (INNF 15.1–21.6).
    innovatorFounderQualifyingYears: {
      value: 3,
      sources: [{ srcId: 'SRC-027', locator: 'INNF 18.1' }],
    },
    // Of the business criteria in INNF 17.1(f)(i)–(vii).
    innovatorFounderSettlementCriteriaMinimum: {
      value: 2,
      sources: [{ srcId: 'SRC-027', locator: 'INNF 17.1(f)' }],
    },

    // Appendix Private Life, version 2026-10-08. Five years after permission
    // as a child or a young adult who met the half-life test, ten otherwise.
    privateLifeQualifyingYearsFive: {
      value: 5,
      sources: [{ srcId: 'SRC-028', locator: 'PL 14.1' }],
    },
    privateLifeQualifyingYearsTen: {
      value: 10,
      sources: [{ srcId: 'SRC-028', locator: 'PL 14.2(a)' }],
    },
    privateLifeOtherRouteMinimumPermissionYears: {
      value: 1,
      sources: [{ srcId: 'SRC-028', locator: 'PL 14.4(b)' }],
    },
    privateLifeSettlementEnglishBefore: {
      value: 'B1',
      sources: [{ srcId: 'SRC-028', locator: 'PL 16.1(a)' }],
    },
    privateLifeSettlementEnglish: {
      value: { cefrLevel: 'B2', applicationsFrom: '2027-03-26' },
      sources: [
        { srcId: 'SRC-028', locator: 'PL 16.1(b)' },
        { srcId: 'SRC-007', locator: 'EM 5.60' },
      ],
    },
  },
} satisfies ParameterSet;

export const skilledWorkerTier2TransitionRates = {
  source: { srcId: 'SRC-004', locator: 'SW 14.5(c), full going rate column' },
  rows: [
    { previousSoc: '2113', currentSocs: ['2114'], goingRate: 27190 },
    { previousSoc: '2119', currentSocs: ['2119', '2162'], goingRate: 27190 },
    {
      previousSoc: '2311',
      currentSocs: ['2162', '2311', '2322'],
      goingRate: 30940,
    },
  ],
};
