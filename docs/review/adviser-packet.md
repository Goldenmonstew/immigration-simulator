# Settlement simulator — review packet for a regulated adviser

Generated from the engine's golden cases. Policy checked up to 2026-12-29. 70 cases.

This is an educational simulator, not advice. We would like a regulated adviser (OISC or a solicitor) to check whether its conclusions are right. For each case below please mark **Agree** or **Disagree**; when you disagree, give the outcome you expect and the paragraph of the Immigration Rules (or the CP 1707 page for the Earned Settlement column) that decides it.

How to read a result:
- **Outcome** is the simulator’s overall view for that rule set. Outcomes used in this packet: INSUFFICIENT_INFORMATION, LIKELY_ELIGIBLE, LIKELY_NOT_ELIGIBLE, POTENTIALLY_ELIGIBLE, REQUIRES_REGULATED_REVIEW.
- **Pathway** is the qualifying period the simulator thinks applies. **Earliest date** is the application date itself when the person already qualifies; otherwise it is the first later date the simulator projects for that pathway, assuming nothing else changes.
- **Conditional completion** is when the selected reform pathway would reach its residence period under the stated assumptions. **Public funds reassessment from** is the first day the recorded use falls outside the lookback, assuming no further counted use.
- **Decisive rules** are the checks the outcome rests on. Every failing or unknown check is then listed in full, except when the person is likely eligible: the failures left are other pathways not taken, listed by id only. Each check cites the source register id (SRC-xxx) and paragraph.
- The Earned Settlement column models policy announced on 2 November 2026 (CP 1707). It is **not law yet**; please only flag it where it misreads the published policy.

## Summary

| Case | Scenario | Current rules | Earned Settlement |
|---|---|---|---|
| [G-SW-5Y-ON-DAY](#g-sw-5y-on-day) | Skilled Worker since 2021-06-01 on £52,000 (SOC 2136), applies the day 5 years are completed | LIKELY_ELIGIBLE, 5y, 2026-06-01 | LIKELY_ELIGIBLE, 5y, 2026-06-01 |
| [G-SW-5Y-DAY-BEFORE](#g-sw-5y-day-before) | Same Skilled Worker, applies one day before 5 years | LIKELY_ELIGIBLE, 5y, 2026-05-31 | LIKELY_NOT_ELIGIBLE, 5y, 2026-06-01 |
| [G-SW-ABSENCE-200-DAYS](#g-sw-absence-200-days) | Same Skilled Worker, 200 days outside the UK in one 12-month period | LIKELY_NOT_ELIGIBLE, 5y, 2028-06-30 | LIKELY_NOT_ELIGIBLE, 5y, 2028-07-29 |
| [G-SW-NO-ENGLISH-LITUK](#g-sw-no-english-lituk) | Same Skilled Worker, English and Life in the UK test not provided | INSUFFICIENT_INFORMATION | INSUFFICIENT_INFORMATION |
| [G-SW-B1-DAY-BEFORE-B2](#g-sw-b1-day-before-b2) | Skilled Worker since 2022-03-01 with B1 English, applies on 2027-03-25 (the day before the B2 requirement), no refusal since 2027-01-27 | LIKELY_ELIGIBLE, 5y, 2027-03-25 | LIKELY_NOT_ELIGIBLE |
| [G-SW-B1-ON-B2-DATE](#g-sw-b1-on-b2-date) | Same Skilled Worker with B1 English, applies on 2027-03-26 (the day the B2 requirement starts), no refusal since 2027-01-27 | LIKELY_NOT_ELIGIBLE | LIKELY_NOT_ELIGIBLE |
| [G-SW-PRE-2024-SALARY-BEFORE-CUTOFF](#g-sw-pre-2024-salary-before-cutoff) | Skilled Worker since 2024-01-15 on £41,000, applies 2029-01-15 (old-salary window open) | LIKELY_NOT_ELIGIBLE, 10y, 2033-12-18 | LIKELY_NOT_ELIGIBLE, 10y, 2034-01-15 |
| [G-SW-PRE-2024-SALARY-AFTER-CUTOFF](#g-sw-pre-2024-salary-after-cutoff) | Same Skilled Worker on £41,000, applies 2030-04-04 (the old-salary deadline before HC 791 moved it to 2035-04-04) | LIKELY_NOT_ELIGIBLE, 10y, 2033-12-18 | LIKELY_NOT_ELIGIBLE, 10y, 2034-01-15 |
| [G-SW-PRE-2024-SALARY-2035-DAY-BEFORE](#g-sw-pre-2024-salary-2035-day-before) | Same Skilled Worker on £41,000 with 10 years, applies 2035-04-03 (the day before the HC 791 deadline) | LIKELY_ELIGIBLE, 10y, 2035-04-03 | INSUFFICIENT_INFORMATION |
| [G-SW-PRE-2024-SALARY-2035](#g-sw-pre-2024-salary-2035) | Same Skilled Worker on £41,000 with 10 years, applies 2035-04-04 (the HC 791 deadline) | LIKELY_ELIGIBLE, 10y, 2035-04-04 | INSUFFICIENT_INFORMATION |
| [G-SW-CARE-WORKER](#g-sw-care-worker) | Care worker (SOC 6135) on Skilled Worker since 2021-09-01 at £25,000 | INSUFFICIENT_INFORMATION | LIKELY_ELIGIBLE, 5y, 2026-09-01 |
| [G-STUDENT-GRADUATE-SW](#g-student-graduate-sw) | Student 2019–2022, Graduate 2022–2024, then Skilled Worker; applies 2026-11-16 | LIKELY_NOT_ELIGIBLE, 10y, 2029-08-18 | LIKELY_NOT_ELIGIBLE, 10y, 2034-09-15 |
| [G-LONG-RESIDENCE-10Y](#g-long-residence-10y) | Student 2016–2021, Graduate 2021–2023, Skilled Worker since 2023; 10 years lawful residence on 2026-09-15 | LIKELY_ELIGIBLE, 10y, 2026-09-15 | LIKELY_NOT_ELIGIBLE, 10y, 2033-09-15 |
| [G-VISIT-ONLY](#g-visit-only) | Only visit visas, no qualifying residence | LIKELY_NOT_ELIGIBLE | LIKELY_NOT_ELIGIBLE |
| [G-HKBNO-ONE-MONTH-SHORT](#g-hkbno-one-month-short) | Hong Kong BN(O) Status Holder since 2021-12-01, applies 2026-11-01 (one month short of 5 years) | LIKELY_NOT_ELIGIBLE, 5y, 2026-11-03 | REQUIRES_REGULATED_REVIEW |
| [G-FAMILY-10Y-PARTNER](#g-family-10y-partner) | Partner of a British citizen on the 10-year Appendix FM route since 2016-10-01 | LIKELY_ELIGIBLE, 10y, 2026-10-01 | INSUFFICIENT_INFORMATION |
| [G-FAMILY-5Y-LOW-INCOME](#g-family-5y-low-income) | Partner of a British citizen on the 5-year Appendix FM route, household income £21,000 and no savings | LIKELY_ELIGIBLE, 5y, 2026-08-01 | LIKELY_ELIGIBLE, 5y, 2026-08-01 |
| [G-GLOBAL-TALENT-3Y](#g-global-talent-3y) | Global Talent (exceptional talent) since 2023-08-01, applies after 3 years | LIKELY_ELIGIBLE, 3y, 2026-08-01 | LIKELY_NOT_ELIGIBLE, 5y, 2028-08-01 |
| [G-REFUGEE-5Y](#g-refugee-5y) | Refugee status since 2021-07-01, applies after 5 years | LIKELY_ELIGIBLE, 5y, 2026-07-01 | LIKELY_NOT_ELIGIBLE, 20y, 2041-07-01 |
| [G-SW-PARTNER](#g-sw-partner) | Dependent partner (earning £26,000) of the 5-year Skilled Worker (G-SW-5Y-ON-DAY), applies the same day | LIKELY_ELIGIBLE, 5y, 2026-06-01 | LIKELY_ELIGIBLE, 5y, 2026-06-01 |
| [G-SW-CHILD](#g-sw-child) | Child (born 2015) of the 5-year Skilled Worker, dependant since 2021-06-01 | LIKELY_ELIGIBLE, 5y, 2026-06-01 | LIKELY_ELIGIBLE, 5y, 2026-06-01 |
| [G-SW-AGED-66-NO-ENGLISH](#g-sw-aged-66-no-english) | Skilled Worker aged 66 on the application date, no English test or Life in the UK test | LIKELY_ELIGIBLE, 5y, 2026-06-01 | LIKELY_ELIGIBLE, 5y, 2026-06-01 |
| [G-CRIMINAL-RECORD](#g-criminal-record) | Same Skilled Worker with a criminal conviction in 2024 | REQUIRES_REGULATED_REVIEW | REQUIRES_REGULATED_REVIEW |
| [G-OVERSTAY-BREACH](#g-overstay-breach) | Same Skilled Worker who overstayed for a period in 2020 before the current permission | LIKELY_ELIGIBLE, 5y, 2026-06-01 | LIKELY_NOT_ELIGIBLE, 20y, 2041-06-01 |
| [G-UNIVERSAL-CREDIT](#g-universal-credit) | Same Skilled Worker who received Universal Credit for 8 months in 2023 | LIKELY_ELIGIBLE, 5y, 2026-06-01 | LIKELY_NOT_ELIGIBLE, 20y, conditional completion 2041-06-01, public funds reassessment from 2028-11-01 |
| [G-SW-HC791-DAY-BEFORE](#g-sw-hc791-day-before) | Skilled Worker since 2022-01-26 on £45,000 (SOC 2136), applies 2027-01-26, the day before HC 791 | LIKELY_ELIGIBLE, 5y, 2027-01-26 | INSUFFICIENT_INFORMATION |
| [G-SW-HC791-ON-DAY](#g-sw-hc791-on-day) | Same Skilled Worker on £45,000, applies 2027-01-27 (HC 791) | LIKELY_NOT_ELIGIBLE, 10y, 2031-12-29 | INSUFFICIENT_INFORMATION |
| [G-SW-HC791-50271](#g-sw-hc791-50271) | Same Skilled Worker on £50,271, applies 2027-01-27 | LIKELY_ELIGIBLE, 5y, 2027-01-27 | INSUFFICIENT_INFORMATION |
| [G-SW-HC791-50270](#g-sw-hc791-50270) | Same Skilled Worker on £50,270, applies 2027-01-27 | LIKELY_NOT_ELIGIBLE, 10y, 2031-12-29 | INSUFFICIENT_INFORMATION |
| [G-SW-HC791-NURSE](#g-sw-hc791-nurse) | Registered nurse (SOC 2231, Table 3) since 2022-02-15 on £31,000, applies 2027-02-15 | INSUFFICIENT_INFORMATION | LIKELY_ELIGIBLE, 5y, 2027-02-15 |
| [G-SW-HC791-CARE-TRANSITIONAL](#g-sw-hc791-care-transitional) | Care worker (SOC 6135) since 2023-03-01 on £28,000, applies 2028-03-01 with £25,000 earnings from the sponsor | LIKELY_ELIGIBLE, 5y, 2028-03-01 | LIKELY_ELIGIBLE, 5y, 2028-03-01 |
| [G-SW-HC791-CARE-AFTER-CUTOFF](#g-sw-hc791-care-after-cutoff) | Care worker (SOC 6135) whose first Skilled Worker CoS was issued on 2025-06-01, on £28,000; applies 2026-12-11 | LIKELY_NOT_ELIGIBLE, 10y, 2035-06-03 | LIKELY_NOT_ELIGIBLE, 3y, 2028-07-01 |
| [G-SW-HC791-CARE-AFTER-CUTOFF-HIGH](#g-sw-hc791-care-after-cutoff-high) | Care worker (SOC 6135) whose first Skilled Worker CoS was issued on 2025-06-01, on £55,000; applies 2030-07-01 (PD-653) | POTENTIALLY_ELIGIBLE, 5y | INSUFFICIENT_INFORMATION |
| [G-SW-HC791-MIXED-TABLE-3-3A](#g-sw-hc791-mixed-table-3-3a) | Nursing assistant (Table 3a) 2022–2025, then registered nurse (Table 3), on £35,000; applies 2027-06-01 (PD-654) | POTENTIALLY_ELIGIBLE, 5y | INSUFFICIENT_INFORMATION |
| [G-SW-HC791-WINDOW-OPEN](#g-sw-hc791-window-open) | Skilled Worker since 2021-01-01 on £60,000; permission held on 2027-01-27 expires 2027-06-30; applies 2027-06-30 | LIKELY_ELIGIBLE, 5y, 2027-06-30 | INSUFFICIENT_INFORMATION |
| [G-SW-HC791-WINDOW-MISSED](#g-sw-hc791-window-missed) | Same Skilled Worker, renewed, applies 2027-09-01 | LIKELY_NOT_ELIGIBLE, 10y, 2030-12-04 | INSUFFICIENT_INFORMATION |
| [G-SW-HC791-NO-REFUSAL-ANSWER](#g-sw-hc791-no-refusal-answer) | Same Skilled Worker applying 2027-06-30 without answering the refusal question (an earlier draft) | INSUFFICIENT_INFORMATION | INSUFFICIENT_INFORMATION |
| [ES-OFFICIAL-INDIVIDUAL-C](#es-official-individual-c) | Individual C: combined household income | LIKELY_ELIGIBLE, 10y, 2026-11-04 | POTENTIALLY_ELIGIBLE, 10y |
| [ES-OFFICIAL-INDIVIDUAL-D](#es-official-individual-d) | Individual D: accessed public funds | LIKELY_ELIGIBLE, 10y, 2026-11-04 | LIKELY_NOT_ELIGIBLE, 20y, conditional completion 2035-06-01, public funds reassessment from 2028-10-01 |
| [ES-OFFICIAL-P16-MATERNITY-BEST-YEARS](#es-official-p16-maternity-best-years) | Maternity leave: five qualifying earnings years out of seven | LIKELY_ELIGIBLE, 10y, 2026-04-06 | LIKELY_ELIGIBLE, 10y, 2026-04-06 |
| [ES-OFFICIAL-P19-INDIVIDUAL-A](#es-official-p19-individual-a) | Individual A: social worker on the public-service pathway | INSUFFICIENT_INFORMATION | LIKELY_ELIGIBLE, 5y, 2026-11-04 |
| [ES-OFFICIAL-P19-INDIVIDUAL-B](#es-official-p19-individual-b) | Individual B: spouse of a British citizen | INSUFFICIENT_INFORMATION | LIKELY_ELIGIBLE, 5y, 2026-11-04 |
| [ES-OFFICIAL-P31-INDIVIDUAL-A](#es-official-p31-individual-a) | Individual A: dependant partner arrives with the principal | LIKELY_ELIGIBLE, 5y, 2026-04-06 | LIKELY_ELIGIBLE, 5y, 2026-04-06 |
| [ES-OFFICIAL-P31-INDIVIDUAL-B](#es-official-p31-individual-b) | Individual B: principal whose dependant partner arrives later | INSUFFICIENT_INFORMATION | LIKELY_ELIGIBLE, 5y, 2026-04-06 |
| [ES-OFFICIAL-P31-INDIVIDUAL-B-PARTNER](#es-official-p31-individual-b-partner) | Individual B: dependant partner joins two years later | LIKELY_NOT_ELIGIBLE, 5y, 2028-03-09 | LIKELY_NOT_ELIGIBLE, 5y, 2028-04-06 |
| [ES-OFFICIAL-P31-INDIVIDUAL-C](#es-official-p31-individual-c) | Individual C: 14-year-old child dependant | LIKELY_ELIGIBLE, 5y, 2026-04-06 | LIKELY_ELIGIBLE, 5y, 2026-04-06 |
| [ES-OFFICIAL-P31-INDIVIDUAL-D](#es-official-p31-individual-d) | Individual D: 22-year-old child dependant | LIKELY_ELIGIBLE, 5y, 2026-04-06 | LIKELY_ELIGIBLE, 5y, 2026-04-06 |
| [ES-OFFICIAL-P31-INDIVIDUAL-E](#es-official-p31-individual-e) | Individual E: child dependant aged 25 | LIKELY_NOT_ELIGIBLE, 10y, 2031-03-09 | LIKELY_NOT_ELIGIBLE |
| [ES-OFFICIAL-P40-INDIVIDUAL-A](#es-official-p40-individual-a) | Individual A: UK Resettlement Scheme refugee | LIKELY_ELIGIBLE, 5y, 2032-06-01 | LIKELY_ELIGIBLE, 5y, 2032-06-01 |
| [ES-OFFICIAL-P40-INDIVIDUAL-B](#es-official-p40-individual-b) | Individual B: Core Protection, then work | LIKELY_NOT_ELIGIBLE, 5y, 2032-03-01 | LIKELY_NOT_ELIGIBLE, 10y, 2038-03-01 |
| [ES-OFFICIAL-P40-INDIVIDUAL-C](#es-official-p40-individual-c) | Individual C: illegal entry, then work | LIKELY_NOT_ELIGIBLE, 5y, 2032-03-01 | LIKELY_NOT_ELIGIBLE, 20y, 2048-03-01 |
| [ES-OFFICIAL-P40-INDIVIDUAL-D](#es-official-p40-individual-d) | Individual D: illegal entry, stays on Core Protection | LIKELY_NOT_ELIGIBLE, 5y, 2032-03-01 | LIKELY_NOT_ELIGIBLE, 30y, 2057-03-01 |
| [ES-OFFICIAL-P45-INDIVIDUAL-A](#es-official-p45-individual-a) | Individual A: existing care worker meeting the requirements | INSUFFICIENT_INFORMATION | LIKELY_ELIGIBLE, 5y, 2028-04-06 |
| [ES-OFFICIAL-P45-INDIVIDUAL-B](#es-official-p45-individual-b) | Individual B: existing care worker not meeting the requirements | LIKELY_NOT_ELIGIBLE, 10y, 2033-03-09 | LIKELY_NOT_ELIGIBLE, 10y, 2033-04-06 |
| [ES-OFFICIAL-P45-INDIVIDUAL-C](#es-official-p45-individual-c) | Individual C: care worker switching after the transitional cutoff | LIKELY_ELIGIBLE, 10y, 2035-06-06 | LIKELY_ELIGIBLE, 10y, 2035-06-06 |
| [CL-HKBNO-FIVE-YEARS](#cl-hkbno-five-years) | Hong Kong BN(O) Status Holder: 5 years completed on the day | LIKELY_ELIGIBLE, 5y, 2026-02-01 | REQUIRES_REGULATED_REVIEW |
| [CL-GLOBAL-TALENT-THREE-YEARS](#cl-global-talent-three-years) | Global Talent, exceptional talent: 3 years completed on the day | LIKELY_ELIGIBLE, 3y, 2026-11-04 | LIKELY_NOT_ELIGIBLE, 5y, 2028-11-04 |
| [CL-FAMILY-PARTNER-FIVE-YEARS](#cl-family-partner-five-years) | Partner of a British citizen: 5-year route completed on the day | LIKELY_ELIGIBLE, 5y, 2026-03-01 | LIKELY_NOT_ELIGIBLE |
| [CL-REFUGEE-FIVE-YEARS](#cl-refugee-five-years) | Refugee: 5 years with protection completed on the day | LIKELY_ELIGIBLE, 5y, 2026-03-01 | LIKELY_NOT_ELIGIBLE, 20y, 2041-03-01 |
| [CL-UK-ANCESTRY-FIVE-YEARS](#cl-uk-ancestry-five-years) | UK Ancestry: 5 years completed on the day | LIKELY_ELIGIBLE, 5y, 2026-09-01 | LIKELY_ELIGIBLE, 5y, 2026-09-01 |
| [CL-INNOVATOR-FOUNDER-THREE-YEARS](#cl-innovator-founder-three-years) | Innovator Founder: 3 years completed on the day, two criteria met | INSUFFICIENT_INFORMATION | INSUFFICIENT_INFORMATION |
| [CL-PRIVATE-LIFE-YOUNG-ADULT-FIVE-YEARS](#cl-private-life-young-adult-five-years) | Private Life young adult (half-life test): 5 years completed on the day | LIKELY_ELIGIBLE, 5y, 2026-07-01 | LIKELY_NOT_ELIGIBLE |
| [CL-HKBNO-CHILD-WITH-PARENT](#cl-hkbno-child-with-parent) | Hong Kong BN(O) child under 18 settling with the parent | LIKELY_ELIGIBLE, 5y, 2026-02-01 | REQUIRES_REGULATED_REVIEW |
| [CL-GLOBAL-TALENT-PARTNER-FIVE-YEARS](#cl-global-talent-partner-five-years) | Global Talent dependent partner: 5 years after the principal settled | LIKELY_ELIGIBLE, 5y, 2026-06-01 | INSUFFICIENT_INFORMATION |
| [CL-FAMILY-CHILD-TEN-YEAR](#cl-family-child-ten-year) | Child of a 10-year route partner settling with the parent | LIKELY_ELIGIBLE, 10y, 2026-03-01 | LIKELY_NOT_ELIGIBLE |
| [CL-FAMILY-FIVE-YEAR-CHILD-PROJECTED](#cl-family-five-year-child-projected) | Child of a 5-year route partner, a day before the parent qualifies | LIKELY_NOT_ELIGIBLE, 5y, 2026-11-06 | LIKELY_NOT_ELIGIBLE |
| [CL-FAMILY-FIVE-YEAR-ADULT-CHILD-ENGLISH](#cl-family-five-year-adult-child-english) | Adult child of a 5-year route partner without an English level | INSUFFICIENT_INFORMATION | LIKELY_NOT_ELIGIBLE |
| [CL-FAMILY-FIVE-YEAR-SAVINGS-PASS](#cl-family-five-year-savings-pass) | Partner on the 5-year route: savings make up the income shortfall | LIKELY_ELIGIBLE, 5y, 2029-06-01 | LIKELY_ELIGIBLE, 5y, 2029-06-01 |
| [CL-FAMILY-FIVE-YEAR-SAVINGS-SHORT](#cl-family-five-year-savings-short) | Partner on the 5-year route: savings short of the income shortfall | LIKELY_NOT_ELIGIBLE, 10y, 2034-05-04 | LIKELY_ELIGIBLE, 5y, 2029-06-01 |
| [CL-FAMILY-FIVE-YEAR-PARTNER-BENEFIT](#cl-family-five-year-partner-benefit) | Partner on the 5-year route whose partner receives Carer's Allowance | POTENTIALLY_ELIGIBLE, 5y | LIKELY_ELIGIBLE, 5y, 2029-06-01 |

## G-SW-5Y-ON-DAY

**Skilled Worker since 2021-06-01 on £52,000 (SOC 2136), applies the day 5 years are completed**

Application date: 2026-06-01.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.2) since 2021-06-01: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. The current salary of £52,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. The going rate for SOC 2136 (row C, Table 2: £34,500; row D, Table 2: £34,500); the current salary of £52,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. The application date is before 2027-03-26, and Appendix Skilled Worker sets no separate English requirement for settlement (the B2 in SW 22A.1 applies only to later applications). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-06-01: 5 full years by 2026-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **PASS**. Earnings reached £50,271 in 5 of the 5 tax years 2021-22 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Other pathways not taken: `ES-EARNINGS-3Y`, `ES-BRITISH-CONNECTION`, `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-06-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-5Y-DAY-BEFORE

**Same Skilled Worker, applies one day before 5 years**

Application date: 2026-05-31.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-05-31.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.2) since 2021-06-01: 5 years completed on 2026-06-01, within the CR 1.1 reference window for 2026-05-31. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. The current salary of £52,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. The going rate for SOC 2136 (row C, Table 2: £34,500; row D, Table 2: £34,500); the current salary of £52,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. The application date is before 2027-03-26, and Appendix Skilled Worker sets no separate English requirement for settlement (the B2 in SW 22A.1 applies only to later applications). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- Under CR 1.1 the period is assessed as of 2026-06-01 and completes on 2026-06-01. The application date remains 2026-05-31.
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2021-06-01: 4 full years by 2026-05-31. Not enough residence yet for the 5-year pathway; 5 years are completed on 2026-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **PASS**. Earnings reached £50,271 in 5 of the 5 tax years 2021-22 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-06-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £52,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- This date is projected on the basis that residence continues from 2021-06-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-ABSENCE-200-DAYS

**Same Skilled Worker, 200 days outside the UK in one 12-month period**

Application date: 2026-06-01.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31, salary £52,000 — role MAIN, socCode 2136.
- Absences: 2023-01-10 to 2023-07-28.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2028-06-30.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2023-07-28: expected to complete 5 years on 2028-07-28; the earliest projected application date for the residence requirement is 2028-06-30 under CR 1.1. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **PASS**. For the projected application on 2028-06-30: row C, meets SW 4.2(b): salary of £52,000 meets the general salary of £50,271, going rate (Table 2) £34,500. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **PASS**. The 5-year qualifying period completes on 2028-07-28, and the application must be made within 28 days, by 2028-08-25 (SW 19.2(e)(ii)(1)); the projected application on 2028-06-30 is in time. _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2028-06-30: English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2028-06-30: Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2023-07-28: expected to complete 10 years on 2033-07-28; the earliest projected application date for the residence requirement is 2033-06-30 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2023-07-28: expected to complete 10 years on 2033-07-28; the earliest projected application date for the residence requirement is 2033-06-30 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- Absences follow CR 3.1–3.2 and count only whole days abroad between departure and return. The permission start date is used to infer whether the old permission rules apply. CR 3.4 exemptions are outside the model.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- You are projected to apply for settlement after 5 years on 2028-06-30. This assumes that none of your Skilled Worker settlement applications has been refused by then: after a refusal of one made on or after 2027-01-27, a 5-year application is no longer possible (SW 19.2(e)(i)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- Absences starting before 2024-04-11 are subject to the CR 3.3 limit of 184 days per trip. Only days before the cut-off and within the selected qualifying period count towards the 548-day total. Trips beginning on or after the cut-off follow CR 3.1; only whole days abroad between departure and return count.
- This date is projected on the basis that residence continues from 2023-07-28, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2028-07-29; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2023-07-29: 2 full years by 2026-06-01. Absences exceed 180 days in a 12-month period, so continuous residence is broken and restarts from 2023-07-29. Not enough residence yet for the 5-year pathway; 5 years are completed on 2028-07-29. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **PASS**. Assessed for the projected application on 2028-07-29: Earnings reached £50,271 in 5 of the 5 tax years 2023-24 to 2027-28; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-06-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- How absences count under Earned Settlement has not been published. The simulator applies the current Appendix Continuous Residence CR 3.1 limit (no more than 180 days in any 12-month period) and, as a modelling assumption, counts both travel dates as absence. Home Office guidance on the current rules counts only whole days spent outside the UK (SRC-057) (PD-054).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £52,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- This date is projected on the basis that residence continues from 2023-07-29, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-NO-ENGLISH-LITUK

**Same Skilled Worker, English and Life in the UK test not provided**

Application date: 2026-06-01.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: not provided. Life in the UK test: not provided.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `CL-KOL` Pass the Life in the UK test — **UNKNOWN**. You haven’t indicated whether you passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-06-01: expected to complete 10 years on 2031-06-01; the earliest projected application date for the residence requirement is 2031-05-04 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- English for the 10-year Long Residence pathway is checked separately under LR 13.1, as of the simulation date, 2026-06-01. English level not provided; settlement requires CEFR B1 (LR 13.1(a)).
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **UNKNOWN**. English level not provided. Earned Settlement requires CEFR B2 (existing exemptions are retained). _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **UNKNOWN**. You haven’t indicated whether you passed the Life in the UK test. _(SRC-001 p21)_
- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-06-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-B1-DAY-BEFORE-B2

**Skilled Worker since 2022-03-01 with B1 English, applies on 2027-03-25 (the day before the B2 requirement), no refusal since 2027-01-27**

Application date: 2027-03-25.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2022-03-01 to 2025-02-28, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2025-03-01 to 2028-02-28, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: cefrLevel B1. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- skilledWorkerFiveYear: date 2027-03-25, refused false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2027-03-25.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2022-03-01: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **PASS**. row C, meets SW 4.2(b): salary of £52,000 meets the general salary of £50,271, going rate (Table 2) £34,500. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **PASS**. The 5-year qualifying period completes on 2027-03-01, and the permission held on 2027-01-27 expires on 2028-02-28, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2027-03-25 is in time. _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. The application date is before 2027-03-26, and Appendix Skilled Worker sets no separate English requirement for settlement (the B2 in SW 22A.1 applies only to later applications). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-SW-RESIDENCE-10Y`, `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **FAIL**. English at B1, below the B2 required by Earned Settlement. This is a mandatory requirement and cannot be offset by earnings or other contributions. _(SRC-001 p21)_
- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2022-03-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £52,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-B1-ON-B2-DATE

**Same Skilled Worker with B1 English, applies on 2027-03-26 (the day the B2 requirement starts), no refusal since 2027-01-27**

Application date: 2027-03-26.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2022-03-01 to 2025-02-28, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2025-03-01 to 2028-02-28, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: cefrLevel B1. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- skilledWorkerFiveYear: date 2027-03-26, refused false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**.

Failing or unknown checks:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2022-03-01: expected to complete 10 years on 2032-03-01; the earliest projected application date for the residence requirement is 2032-02-02 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-ENGLISH` Settlement English requirement — **FAIL**. English at B1, below the B2 required for settlement (applications from 2027-03-26). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2022-03-01: expected to complete 10 years on 2032-03-01; the earliest projected application date for the residence requirement is 2032-02-02 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **FAIL**. English at B1, below the B2 required by Earned Settlement. This is a mandatory requirement and cannot be offset by earnings or other contributions. _(SRC-001 p21)_
- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2022-03-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £52,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-PRE-2024-SALARY-BEFORE-CUTOFF

**Skilled Worker since 2024-01-15 on £41,000, applies 2029-01-15 (old-salary window open)**

Application date: 2029-01-15.

- Born 1996-03-02 (aged 32 on the application date), nationality CHN.
- Permission: SKILLED_WORKER from 2024-01-15 to 2027-01-14, salary £41,000 — role MAIN, socCode 2134.
- Permission: SKILLED_WORKER from 2027-01-15 to 2030-01-14, salary £41,000 — role MAIN, socCode 2134.
- No absences from the UK.
- Income: 2024-25 £41,000; 2025-26 £41,000; 2026-27 £41,000; 2027-28 £41,000; 2028-29 £41,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2033-12-18.

Decisive rules:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2024-01-15: expected to complete 10 years on 2034-01-15; the earliest projected application date for the residence requirement is 2033-12-18 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. Assessed for the projected application on 2033-12-18: The salary of £41,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. Assessed for the projected application on 2033-12-18: The going rate for SOC 2134 (row C, Table 2: £40,000; row D, Table 2: £40,000); the salary of £41,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2033-12-18: English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2033-12-18: Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **FAIL**. row C, meets SW 4.2(b): salary of £41,000 is below the general salary of £50,271, going rate (Table 2) £40,000. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **UNKNOWN**. The 5-year qualifying period completes on 2029-01-15, and the permission held on 2027-01-27 expires on 2030-01-14, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2029-01-15 is in time; whether a Skilled Worker settlement application made on or after 2027-01-27 has been refused is to be confirmed (SW 19.2(e)(i)). _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2024-01-15: expected to complete 10 years on 2034-01-15; the earliest projected application date for the residence requirement is 2033-12-18 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2024-01-15, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2034-01-15; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2024-01-15: 5 full years by 2029-01-15. Not enough residence yet for the 10-year pathway; 10 years are completed on 2034-01-15. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Assessed for the projected application on 2034-01-15: Earnings reached £12,571 in 7 of the 7 tax years 2026-27 to 2032-33; 5 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2024-25 to 2027-28; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **FAIL**. Earnings reached £50,271 in 0 of the 5 tax years 2023-24 to 2027-28; 3 needed; earnings not provided for 1 year. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2024-01-15, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2027-28: £41,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- This date is projected on the basis that residence continues from 2024-01-15, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-PRE-2024-SALARY-AFTER-CUTOFF

**Same Skilled Worker on £41,000, applies 2030-04-04 (the old-salary deadline before HC 791 moved it to 2035-04-04)**

Application date: 2030-04-04.

- Born 1996-03-02 (aged 34 on the application date), nationality CHN.
- Permission: SKILLED_WORKER from 2024-01-15 to 2027-01-14, salary £41,000 — role MAIN, socCode 2134.
- Permission: SKILLED_WORKER from 2027-01-15 to 2030-01-14, salary £41,000 — role MAIN, socCode 2134.
- Permission: SKILLED_WORKER from 2030-01-15 to 2033-01-14, salary £41,000 — role MAIN, socCode 2134.
- No absences from the UK.
- Income: 2024-25 £41,000; 2025-26 £41,000; 2026-27 £41,000; 2027-28 £41,000; 2028-29 £41,000; 2029-30 £41,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2033-12-18.

Decisive rules:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2024-01-15: expected to complete 10 years on 2034-01-15; the earliest projected application date for the residence requirement is 2033-12-18 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. Assessed for the projected application on 2033-12-18: The salary of £41,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. Assessed for the projected application on 2033-12-18: The going rate for SOC 2134 (row C, Table 2: £40,000; row D, Table 2: £40,000); the salary of £41,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2033-12-18: English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2033-12-18: Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **FAIL**. row C, meets SW 4.2(b): salary of £41,000 is below the general salary of £50,271, going rate (Table 2) £40,000. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **FAIL**. The 5-year qualifying period completes on 2029-01-15, and the permission held on 2027-01-27 expires on 2030-01-14, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2030-04-04 is after the deadline. Settlement after 10 years remains possible (SW 21.1(b)). _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2024-01-15: expected to complete 10 years on 2034-01-15; the earliest projected application date for the residence requirement is 2033-12-18 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2024-01-15, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2034-01-15; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2024-01-15: 6 full years by 2030-04-04. Not enough residence yet for the 10-year pathway; 10 years are completed on 2034-01-15. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Assessed for the projected application on 2034-01-15: Earnings reached £12,571 in 7 of the 7 tax years 2026-27 to 2032-33; 5 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2025-26 to 2028-29; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **FAIL**. Earnings reached £50,271 in 0 of the 5 tax years 2024-25 to 2028-29; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2024-01-15, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2028-29: £41,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- This date is projected on the basis that residence continues from 2024-01-15, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-PRE-2024-SALARY-2035-DAY-BEFORE

**Same Skilled Worker on £41,000 with 10 years, applies 2035-04-03 (the day before the HC 791 deadline)**

Application date: 2035-04-03.

- Born 1996-03-02 (aged 39 on the application date), nationality CHN.
- Permission: SKILLED_WORKER from 2024-01-15 to 2027-01-14, salary £41,000 — role MAIN, socCode 2134.
- Permission: SKILLED_WORKER from 2027-01-15 to 2030-01-14, salary £41,000 — role MAIN, socCode 2134.
- Permission: SKILLED_WORKER from 2030-01-15 to 2033-01-14, salary £41,000 — role MAIN, socCode 2134.
- Permission: SKILLED_WORKER from 2033-01-15 to 2036-01-14, salary £41,000 — role MAIN, socCode 2134.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- skilledWorkerFiveYear: date 2035-04-03, refused false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2035-04-03.

Decisive rules:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2024-01-15: 10 years completed. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. The current salary of £41,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. The going rate for SOC 2134 (row C, Table 2: £40,000; row D, Table 2: £40,000); the current salary of £41,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-SW-FIVE-YEAR`, `CL-SW-ONE-OFF`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2030-31 to 2033-34; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2029-30 to 2033-34; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2027-28 to 2033-34; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2024-01-15, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-PRE-2024-SALARY-2035

**Same Skilled Worker on £41,000 with 10 years, applies 2035-04-04 (the HC 791 deadline)**

Application date: 2035-04-04.

- Born 1996-03-02 (aged 39 on the application date), nationality CHN.
- Permission: SKILLED_WORKER from 2024-01-15 to 2027-01-14, salary £41,000 — role MAIN, socCode 2134.
- Permission: SKILLED_WORKER from 2027-01-15 to 2030-01-14, salary £41,000 — role MAIN, socCode 2134.
- Permission: SKILLED_WORKER from 2030-01-15 to 2033-01-14, salary £41,000 — role MAIN, socCode 2134.
- Permission: SKILLED_WORKER from 2033-01-15 to 2036-01-14, salary £41,000 — role MAIN, socCode 2134.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- skilledWorkerFiveYear: date 2035-04-04, refused false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2035-04-04.

Decisive rules:

- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B2 required for settlement (LR 13.1(b)). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (LR 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **PASS**. Continuous lawful residence since 2024-01-15: 10 years completed. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3; SRC-001 p23; SRC-001 p41–p44; SRC-003 cols 1423–1424)_

Failing or unknown checks:

- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **UNKNOWN**. Current salary is £41,000. Check the occupation code, most recent sponsorship and transitional eligibility to determine the general salary threshold under SW 24.3 (row A: £41,700; row B: £33,400). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_

Other pathways not taken: `CL-SW-FIVE-YEAR`, `CL-SW-ONE-OFF`, `CL-SW-GOING-RATE`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The CoS date for the latest grant is blank, and it started on 2033-01-15, on or after HC 791 deleted the list (2027-01-01). It may have been made on a CoS issued before the deletion, under the list then in force (SRC-019), or under HC 791 SW 11.1–11.2; the start alone cannot settle which, so its ISL status is to be confirmed. Add the CoS date, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, SRC-019, SRC-814 APP SW9, APP SW14–SW15).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because 10 years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2030-31 to 2033-34; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2029-30 to 2033-34; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2027-28 to 2033-34; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2024-01-15, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-CARE-WORKER

**Care worker (SOC 6135) on Skilled Worker since 2021-09-01 at £25,000**

Application date: 2026-09-01.

- Born 1992-04-10 (aged 34 on the application date), nationality NGA.
- Permission: SKILLED_WORKER from 2021-09-01 to 2024-08-31, salary £25,000 — role MAIN, socCode 6135.
- Permission: SKILLED_WORKER from 2024-09-01 to 2027-08-31, salary £25,000 — role MAIN, socCode 6135.
- No absences from the UK.
- Income: 2021-22 £25,000; 2022-23 £25,000; 2023-24 £25,000; 2024-25 £25,000; 2025-26 £25,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **UNKNOWN**. Current salary is £25,000. Check the occupation code, most recent sponsorship and transitional eligibility to determine the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-09-01: expected to complete 10 years on 2031-09-01; the earliest projected application date for the residence requirement is 2031-08-04 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- The CoS date for the latest grant is blank. The list is the version in force when the CoS was issued, and the start on 2024-09-01 does not settle whether that was the Appendix Shortage Occupation List before 2024-04-04 (SRC-060 APP SOL1) or the list as HC 590 inserted it (SRC-060 APP ISL1); this tool does not hold the former. Add the CoS date, or confirm whether the job for that grant was on the list at the time.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-09-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-09-01: 5 full years by 2026-09-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **PASS**. Entered the care worker route on 2021-09-01, before the cut-off of 2025-05-12, with a salary of £25,000 that reaches £25,000: the 5-year qualifying period is retained. The strengthened minimum requirements, such as criminality and B2 English, still apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_

Failing or unknown checks:

- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Other pathways not taken: `ES-EARNINGS-3Y`, `ES-EARNINGS-5Y`, `ES-BRITISH-CONNECTION`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- The response does not say how to choose when someone qualifies for both a transitional arrangement and a standard pathway; this result takes the shortest pathway whose conditions are met. The applicant may be able to choose a more favourable arrangement and should seek regulated advice.
- Continuous Skilled Worker permission since 2021-09-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The cut-off is the Immigration White Paper publication date, 2025-05-12 (PD-035). Under HC 791 SW 21.2(a)–(b)(i), the current job is a care worker (SOC 2020 6135 / 6136), the continuous Skilled Worker permission before it is as a care worker or in Table 3 / 3a health and education jobs, and it includes a grant applied for before the cut-off.
- The transitional arrangements also require the sponsorship and employment requirements to be met (p42); this tool does not check them.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-STUDENT-GRADUATE-SW

**Student 2019–2022, Graduate 2022–2024, then Skilled Worker; applies 2026-11-16**

Application date: 2026-11-16.

- Born 1998-07-01 (aged 28 on the application date), nationality MYS.
- Permission: STUDENT from 2019-09-15 to 2022-09-14 — role MAIN.
- Permission: GRADUATE from 2022-09-15 to 2024-09-14 — role MAIN.
- Permission: SKILLED_WORKER from 2024-09-15 to 2027-09-14, salary £45,000 — role MAIN, socCode 2134.
- No absences from the UK.
- Income: 2024-25 £45,000; 2025-26 £45,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2029-08-18.

Decisive rules:

- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2029-08-18: English at B2, which meets the B2 required for settlement (LR 13.1(b)). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2029-08-18: Passed the Life in the UK test (LR 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2019-09-15: expected to complete 10 years on 2029-09-15; the earliest projected application date for the residence requirement is 2029-08-18 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3; SRC-001 p23; SRC-001 p41–p44; SRC-003 cols 1423–1424)_

Failing or unknown checks:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2024-09-15: expected to complete 5 years on 2029-09-15; the earliest projected application date for the residence requirement is 2029-08-18 under CR 1.1. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **FAIL**. For the projected application on 2029-08-18: The occupation or transitional eligibility is unconfirmed; possible rows: row C, meets SW 4.2(b): salary of £45,000 is below the general salary of £50,271, going rate (Table 2) £40,000; row D, all other cases: salary of £45,000 is below the general salary of £50,271, below the going rate (Table 1) £54,700. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2024-09-15: expected to complete 10 years on 2034-09-15; the earliest projected application date for the residence requirement is 2034-08-18 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **UNKNOWN**. The going rate for SOC 2134 cannot be confirmed. Check the row under SW 24.3, the occupation and the permission history; Tables 1a / 2aa allow transitional eligibility or the applicable Option D / I or Temporary Shortage List sponsorship exception (SW 6.1). _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- You are projected to apply for settlement after 5 years on 2029-08-18. This assumes that none of your Skilled Worker settlement applications has been refused by then: after a refusal of one made on or after 2027-01-27, a 5-year application is no longer possible (SW 19.2(e)(i)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The CoS date for the latest grant is blank. The list is the version in force when the CoS was issued, and the start on 2024-09-15 does not settle whether that was the Appendix Shortage Occupation List before 2024-04-04 (SRC-060 APP SOL1) or the list as HC 590 inserted it (SRC-060 APP ISL1); this tool does not hold the former. Add the CoS date, or confirm whether the job for that grant was on the list at the time.
- It is unconfirmed whether the first grant in the continuous Skilled Worker period was made under the earlier rules (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because 10 years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).
- This date is projected on the basis that residence continues from 2019-09-15, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2034-09-15; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2024-09-15: 2 full years by 2026-11-16. The earlier time on Graduate does not count towards settlement; this tool assumes that time on a non-counting route also breaks continuous residence, rather than only being deducted from the qualifying period (PD-053). Not enough residence yet for the 10-year pathway; 10 years are completed on 2034-09-15. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Assessed for the projected application on 2034-09-15: Earnings reached £12,571 in 7 of the 7 tax years 2027-28 to 2033-34; 5 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Assessed for 2027-09-15, when the 3 years are complete: Earnings reached £125,141 in 0 of the 4 tax years 2023-24 to 2026-27; 3 needed; earnings not provided for 1 year. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **FAIL**. Assessed for 2029-09-15, when the 5 years are complete: Earnings reached £50,271 in 0 of the 5 tax years 2024-25 to 2028-29; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- The earlier time on Graduate does not count towards settlement; this tool assumes that time on a non-counting route also breaks continuous residence, rather than only being deducted from the qualifying period (PD-053).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £45,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- This date is projected on the basis that residence continues from 2024-09-15, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-LONG-RESIDENCE-10Y

**Student 2016–2021, Graduate 2021–2023, Skilled Worker since 2023; 10 years lawful residence on 2026-09-15**

Application date: 2026-09-15.

- Born 1997-11-20 (aged 28 on the application date), nationality PAK.
- Permission: STUDENT from 2016-09-15 to 2021-09-14 — role MAIN.
- Permission: GRADUATE from 2021-09-15 to 2023-09-14 — role MAIN.
- Permission: SKILLED_WORKER from 2023-09-15 to 2028-09-14, salary £48,000 — role MAIN, socCode 2134.
- No absences from the UK.
- Income: 2023-24 £48,000; 2024-25 £48,000; 2025-26 £48,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2026-09-15.

Decisive rules:

- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B1 required for settlement (LR 13.1(a)). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (LR 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **PASS**. Continuous lawful residence since 2016-09-15: 10 years completed. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3; SRC-001 p23; SRC-001 p41–p44; SRC-003 cols 1423–1424)_

Other pathways not taken: `CL-SW-RESIDENCE-5Y`, `CL-SW-FIVE-YEAR`, `CL-SW-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- This date assumes you make a valid settlement application before your permission expires, stay in the UK, and the application is still pending and has not been withdrawn on 2028-09-15, so Immigration Act 1971 section 3C extends your permission to that reference date.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- You are projected to apply for settlement after 5 years on 2028-08-18. This assumes that none of your Skilled Worker settlement applications has been refused by then: after a refusal of one made on or after 2027-01-27, a 5-year application is no longer possible (SW 19.2(e)(i)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because 10 years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2033-09-15; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2023-09-15: 3 full years by 2026-09-15. The earlier time on Graduate does not count towards settlement; this tool assumes that time on a non-counting route also breaks continuous residence, rather than only being deducted from the qualifying period (PD-053). Not enough residence yet for the 10-year pathway; 10 years are completed on 2033-09-15. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Assessed for the projected application on 2033-09-15: Earnings reached £12,571 in 7 of the 7 tax years 2026-27 to 2032-33; 5 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 1 year. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **FAIL**. Assessed for 2028-09-15, when the 5 years are complete: Earnings reached £50,271 in 0 of the 5 tax years 2023-24 to 2027-28; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2023-09-15, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- The earlier time on Graduate does not count towards settlement; this tool assumes that time on a non-counting route also breaks continuous residence, rather than only being deducted from the qualifying period (PD-053).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £48,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- This date is projected on the basis that residence continues from 2023-09-15, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-VISIT-ONLY

**Only visit visas, no qualifying residence**

Application date: 2026-11-16.

- Born 1992-04-10 (aged 34 on the application date), nationality USA.
- Permission: VISIT from 2026-06-01 to 2026-11-30 — role MAIN.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**.

Failing or unknown checks:

- `CL-SCOPE` Within the scope of the modelled current rules — **FAIL**. Visit permission does not lead to settlement, and time on it does not count towards Long Residence either, which breaks off the time before (LR 11.1(a)). The count starts on the day of a switch to a visa that counts. _(SRC-001 p24; SRC-005 LR 11.1)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**.

Failing or unknown checks:

- `ES-ROUTE-GROUP` Current route counts towards settlement — **FAIL**. The current route, Visit, is a temporary route and does not count towards settlement; time starts to count only after switching to a counting route. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. The current route, Visit, does not count towards settlement, so no time on it counts. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-HKBNO-ONE-MONTH-SHORT

**Hong Kong BN(O) Status Holder since 2021-12-01, applies 2026-11-01 (one month short of 5 years)**

Application date: 2026-11-01.

- Born 1980-05-05 (aged 46 on the application date), nationality HKG.
- Permission: HONG_KONG_BNO from 2021-12-01 to 2026-11-30 — role MAIN.
- No absences from the UK.
- English: cefrLevel B1. Life in the UK test: passed true.
- governmentDebt: outstanding false.

**Short circuit — OUTSIDE_FRAMEWORK:** The current route is outside the Earned Settlement framework and keeps the existing settlement arrangements for that group (SRC-001 p25–p26). BN(O) has no earnings or other contribution requirements; settlement can be applied for after 5 years of continuous residence in the UK (SRC-863). Settlement English is expected to rise to B2 from March 2028 and stays at B1 until then (SRC-862). The new criminality requirement will also apply, from a date not yet given (SRC-864). Existing exemptions are kept.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2026-11-03.

Decisive rules:

- `CL-HKBNO-RESIDENCE-5Y` 5 years of continuous residence for Hong Kong BN(O) settlement — **FAIL**. Continuous Hong Kong BN(O) permission since 2021-12-01: expected to complete 5 years on 2026-12-01; the earliest projected application date for the residence requirement is 2026-11-03 under CR 1.1 (HK 62.1(b)). _(SRC-020 HK 57.1; SRC-020 HK 62.1; SRC-020 HK 63.1; SRC-861 p54–p55; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-055 s 3C(1)–(3); SRC-057 Time spent on 3C or 3D leave)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2026-11-03: English at B1, which meets the B1 required for settlement (Appendix Hong Kong BN(O) HK 60.1; the B2 introduced by HC 1691 does not cover this Appendix, EM 5.60). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2026-11-03: Passed the Life in the UK test (HK 61.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-12-01: expected to complete 10 years on 2031-12-01; the earliest projected application date for the residence requirement is 2031-11-03 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- This date assumes you make a valid settlement application before your permission expires, stay in the UK, and the application is still pending and has not been withdrawn on 2026-12-01, so Immigration Act 1971 section 3C extends your permission to that reference date.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2021-12-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **REQUIRES_REGULATED_REVIEW**.

Failing or unknown checks:

- `ES-ROUTE-GROUP` Current route counts towards settlement — **UNKNOWN**. The current route, Hong Kong BN(O), is outside the Earned Settlement framework and keeps the existing settlement arrangements for that group. BN(O) has no earnings or other contribution requirements; settlement can be applied for after 5 years of continuous residence in the UK (SRC-863). Settlement English is expected to rise to B2 from March 2028 and stays at B1 until then (SRC-862). The new criminality requirement will also apply, from a date not yet given (SRC-864). Existing exemptions are kept. _(SRC-001 p25; SRC-863 45761, Answer ¶1; SRC-863 50506, Answer ¶1–2; SRC-862 52172, Answer ¶1–2; SRC-864 42557, Answer ¶1–3)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **UNKNOWN**. BN(O) is outside the Earned Settlement framework and still leads to settlement after 5 years of continuous residence (SRC-863); the current law column shows how the period is counted and when it is complete. _(SRC-863 45761, Answer ¶1; SRC-863 50506, Answer ¶1)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-FAMILY-10Y-PARTNER

**Partner of a British citizen on the 10-year Appendix FM route since 2016-10-01**

Application date: 2026-10-01.

- Born 1992-04-10 (aged 34 on the application date), nationality BRA.
- Permission: FAMILY_PARTNER_OR_PARENT from 2016-10-01 to 2029-03-31 — role MAIN, familyPermission PARTNER_TEN_YEAR.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus BRITISH_CITIZEN.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2026-10-01.

Decisive rules:

- `CL-FAMILY-RESIDENCE` Continuous residence on the family partner route — **PASS**. 10-year partner route: continuous qualifying permission (SETF 3.1) since 2016-10-01: 10 years completed. _(SRC-022 SETF 3.1; SRC-022 SETF 3.2; SRC-022 SETF 4.1; SRC-024 E-ILRP.1.3; SRC-024 E-ILRP.1.4; SRC-024 E-ILRP.1.5A; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.6)_
- `CL-FAMILY-RELATIONSHIP` Partner is a British citizen or settled — **PASS**. The partner is a British citizen (SETF 7.1(a)). _(SRC-022 SETF 7.1; SRC-022 SETF 7.2; SRC-022 SETF 7.3; SRC-024 R-ILRP.1.1(a); SRC-024 E-ILRP.1.3(1A); SRC-024 E-LTRP.1.2)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B1 required for settlement (Appendix Settlement Family Life SETF 5.1(a), applications before 2027-03-26). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (SETF 6.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines the Family Partner or Parent and Family and Private Life permissions listed in SETF 3.1; each period is taken to be on the 10-year route like the current permission.
- The relationship is taken as genuine and subsisting (SETF 7.2, Appendix Relationship with Partner), with permission based on it held for at least one year (SETF 7.3); this tool does not check these.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. The 10-year Appendix FM partner route rests on Article 8 ECHR and is not core permission (p23 note 9), so only the 10-year or 20-year pathways apply, not this 5-year pathway (p50). _(SRC-001 p23 fn 9; SRC-001 p50, Annex A)_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-FAMILY-5Y-LOW-INCOME

**Partner of a British citizen on the 5-year Appendix FM route, household income £21,000 and no savings**

Application date: 2026-08-01.

- Born 1992-04-10 (aged 34 on the application date), nationality PHL.
- Permission: FAMILY_PARTNER_OR_PARENT from 2021-08-01 to 2027-01-31 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- No absences from the UK.
- Income: 2021-22 £9,000 (+ partner £12,000); 2022-23 £9,000 (+ partner £12,000); 2023-24 £9,000 (+ partner £12,000); 2024-25 £9,000 (+ partner £12,000); 2025-26 £9,000 (+ partner £12,000). Tax years not listed: not provided.
- Cash savings: £0.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus BRITISH_CITIZEN.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-08-01.

Decisive rules:

- `CL-FAMILY-RESIDENCE` Continuous residence on the family partner route — **PASS**. 5-year partner route: continuous partner permission since 2021-08-01: 5 years completed (E-ILRP.1.3). _(SRC-022 SETF 3.1; SRC-022 SETF 3.2; SRC-022 SETF 4.1; SRC-024 E-ILRP.1.3; SRC-024 E-ILRP.1.4; SRC-024 E-ILRP.1.5A; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.6)_
- `CL-FAMILY-RELATIONSHIP` Partner is a British citizen or settled — **PASS**. The partner is a British citizen (E-LTRP.1.2(a)). _(SRC-022 SETF 7.1; SRC-022 SETF 7.2; SRC-022 SETF 7.3; SRC-024 R-ILRP.1.1(a); SRC-024 E-ILRP.1.3(1A); SRC-024 E-LTRP.1.2)_
- `CL-FAMILY-FINANCIAL` Financial requirement on the 5-year partner route — **PASS**. Combined earnings of the applicant and partner in the 2025-26 tax year are £21,000, which meets the £18,600 of the transitional requirement (E-LTRP.3.5, E-LTRP.3.7(a); 0 children, capped at £29,000). _(SRC-024 E-ILRP.1.3(1A); SRC-024 E-LTRP.3.1; SRC-024 E-LTRP.3.2; SRC-024 E-LTRP.3.3; SRC-024 E-LTRP.3.5; SRC-024 E-LTRP.3.6; SRC-024 E-LTRP.3.7; SRC-024 E-LTRP.3.8)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B1 required for settlement (Appendix KoLL 2.2, through E-ILRP.1.6; applications before 2027-03-26). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (Appendix KoLL 2.3, through E-ILRP.1.6). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- E-ILRP.1.3 counts only partner permission on the 5-year route (D-ECP.1.1 / D-LTRP.1.1), not time as a fiancé(e); each period is taken to be on the 5-year route with the same partner (E-ILRP.1.4).
- This assumes your partner is also in the UK on the date you apply (Appendix FM R-ILRP.1.1(a)).
- The relationship is taken as genuine and subsisting, with both intending to live together permanently (E-LTRP.1.7–E-LTRP.1.10); this tool does not check these.
- We assume the applications were with the same partner and use the start of the earliest recorded 5-year partner grant to approximate the date of the first successful application. An application submitted before 2024-04-11 and granted on or after that date can still qualify for the transitional requirement (E-LTRP.3.5–3.6). We count children listed under relationships with another status.
- Savings are the combined cash savings as declared; the holding period and evidence rules in Appendix FM-SE and the kinds of income and savings sources in E-LTRP.3.2 are not checked; any benefit the partner receives is taken as declared; the accommodation requirement (E-LTRP.3.4, E-LTRP.3.9) and EX.1 are not modelled.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-08-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Family Partner or Parent, is in the Core permission / British connection groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-08-01: 5 full years by 2026-08-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **PASS**. The family member on whom the family permission is based is a British citizen, a recognised British connection for the 5-year pathway. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Other pathways not taken: `ES-EARNINGS-3Y`, `ES-EARNINGS-5Y`, `ES-EARNINGS-10Y`, `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-GLOBAL-TALENT-3Y

**Global Talent (exceptional talent) since 2023-08-01, applies after 3 years**

Application date: 2026-08-01.

- Born 1992-04-10 (aged 34 on the application date), nationality KOR.
- Permission: GLOBAL_TALENT from 2023-08-01 to 2028-07-31 — role MAIN, globalTalentEndorsement TECH_NATION, globalTalentCriteria EXCEPTIONAL_TALENT.
- No absences from the UK.
- Income: 2023-24 £70,000; 2024-25 £70,000; 2025-26 £70,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 3 years; earliest date 2026-08-01.

Decisive rules:

- `CL-GT-RESIDENCE` Global Talent: 3 or 5 continuous years — **PASS**. 3-year qualifying period under GT 11.1(b); continuous qualifying permission (GT 11.3) since 2023-08-01: 3 years completed. _(SRC-021 GT 11.1; SRC-021 GT 11.2; SRC-021 GT 11.3; SRC-021 GT 12.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B1 required for settlement (Appendix Global Talent GT 13.1(a), applications before 2027-03-26). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (GT 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in GT 11.3: Global Talent, Innovator Founder, Skilled Worker, T2 Minister of Religion, International Sportsperson, Tier 1 (other than Graduate Entrepreneur), Scale-up and Representative of an Overseas Business.
- The endorsement is taken as not withdrawn (GT 10.1) and the applicant as having earned money in the field of their endorsement or prize during their last permission (GT 10.2); this tool does not check these.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2028-08-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Global Talent, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2023-08-01: 3 full years by 2026-08-01. Not enough residence yet for the 5-year pathway; 5 years are completed on 2028-08-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **PASS**. Assessed for the projected application on 2028-08-01: Earnings reached £50,271 in 5 of the 5 tax years 2023-24 to 2027-28; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 1 year. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £70,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- This date is projected on the basis that residence continues from 2023-08-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-REFUGEE-5Y

**Refugee status since 2021-07-01, applies after 5 years**

Application date: 2026-07-01.

- Born 1992-04-10 (aged 34 on the application date), nationality SDN.
- Permission: CORE_PROTECTION from 2021-07-01 to 2026-07-31 — role MAIN.
- No absences from the UK.
- English: not provided. Life in the UK test: not provided.
- governmentDebt: outstanding false.
- asylumSupportRepayment: NOT_REQUIRED.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-07-01.

Decisive rules:

- `CL-PROTECTION-RESIDENCE-5Y` 5 continuous years with refugee status or humanitarian protection — **PASS**. Continuously in the UK with refugee status or humanitarian protection since 2021-07-01: 5 years completed (STP 3.1). _(SRC-023 STP 1.3; SRC-023 STP 3.1)_
- `CL-PROTECTION-STATUS` Protection status not revoked or renounced — **PASS**. No revocation or renunciation declared, so refugee status or humanitarian protection is taken as still held (STP 4.1). _(SRC-023 STP 4.1; SRC-023 STP 4.2; SRC-023 STP 5.2)_

Failing or unknown checks:

- `CL-ENGLISH` Settlement English requirement — **UNKNOWN**. English level not provided; settlement requires CEFR B1 (Appendix Settlement Protection sets no English requirement for settlement; this level applies only to the 10-year Long Residence pathway, PD-072). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **UNKNOWN**. You haven’t indicated whether you passed the Life in the UK test (Appendix Settlement Protection sets no Life in the UK requirement; this applies only to the 10-year Long Residence pathway, PD-072). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- STP 1.3 lists the permission by the date of the asylum application: refugee or humanitarian protection permission for applications before 2022-06-28, and refugee permission to stay for later ones. This tool does not tell refugee status and humanitarian protection apart, and assumes you hold a listed permission. Humanitarian protection following an asylum application made on or after 2022-06-28 is not listed in STP 1.3(b) (PD-073).
- A safe return review is carried out when the settlement application is considered (STP 4.2), checking whether personal circumstances or country conditions have changed so that protection could be revoked or not renewed; its outcome cannot be predicted.
- If the settlement requirements are not met but the person is still entitled to refugee status or humanitarian protection, a further period of at least 30 months of protection permission is granted (STP 5.2).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 20 years; earliest date 2041-07-01; route group PROTECTION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **UNKNOWN**. English level not provided. Earned Settlement requires CEFR B2 (existing exemptions are retained). _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **UNKNOWN**. You haven’t indicated whether you passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Core Protection, is in the Protection group and counts towards settlement under the refugee pathways (Table 2); time on protection routes cannot be combined with time on work or family routes (p25). _(SRC-001 p25; SRC-001 p47; SRC-001 p48)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2021-07-01: 5 full years by 2026-07-01. Not enough residence yet for the 20-year pathway; 20 years are completed on 2041-07-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-PROTECTION-PATHWAY` Refugee settlement pathway and qualifying period — **PASS**. Core Protection: the 20-year pathway (p38, p47). Moving into sustained work, education or training and onto Protection Work and Study gives a 10-year pathway counted from the move (p38). _(SRC-001 p38; SRC-001 p40; SRC-001 p47)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Declared that no asylum support was received or none needs to be repaid. _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Many details of the refugee settlement pathways (when the routes start, how existing time counts, public funds and repayment, Article 31) will be set out before implementation. This result only helps to understand the announced policy; for your own case, please seek advice from a regulated immigration adviser.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Core Protection and Protection Work and Study have not been introduced and their start dates are not set (PD-034); this tool counts from the dates of the permissions entered. Whether and how refugee time before their introduction counts is inconsistent in the response and the details are still to be set out (PD-029, PD-043).
- This date is projected on the basis that residence continues from 2021-07-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-PARTNER

**Dependent partner (earning £26,000) of the 5-year Skilled Worker (G-SW-5Y-ON-DAY), applies the same day**

Application date: 2026-06-01.

- Born 1993-09-09 (aged 32 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31 — role DEPENDANT, dependantOf PARTNER.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31 — role DEPENDANT, dependantOf PARTNER.
- No absences from the UK.
- Income: 2021-22 £26,000; 2022-23 £26,000; 2023-24 £26,000; 2024-25 £26,000; 2025-26 £26,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

Principal (the person they are a dependant of):

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01.

Decisive rules:

- `CL-SW-PARTNER-5Y` 5 continuous years as a Skilled Worker dependent partner, settling with the principal applicant — **PASS**. Settling with the principal applicant: they can apply from 2026-06-01, based on their respective 5-year qualifying periods (SW 39.1(a), SW 42.1). _(SRC-004 SW 39.1; SRC-004 SW 38.1–38.2; SRC-004 SW 42.1; SRC-004 SW 43.1; SRC-057 Qualifying period, Dependent Partners; SRC-790 5-year permission requirement: partners; SRC-024 E-LTRP.1.2; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B1 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Only continuous dependent partner permission is counted, with the main applicant on any of these routes: Skilled Worker, Global Talent, Innovator Founder, Minister of Religion, International Sportsperson, Scale-up, Tier 1 (Entrepreneur, Investor or General) (SW 42.1, SRC-057). All of it is assumed to be as the same main applicant’s partner. Earlier Appendix FM permission as a spouse or partner counts too (SRC-790), assuming that this main applicant sponsored it: permission sponsored by a former partner does not count. Their record also has to show that they could sponsor it then: settled, or with protection status or permission as a stateless person (SRC-024 E-LTRP.1.2). Appendix Relationship with Partner (SW 39.3) is not checked.
- If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them (SW 39.1(a)); if they have already settled, enter their settlement date and route in the principal applicant’s details (SW 39.1(b)).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-06-01: 5 full years by 2026-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Earnings reached £12,571 in 5 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 2 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **PASS**. When the principal applicant’s 5-year pathway is completed on 2026-06-01, the partner will also have completed the same qualifying period. They can settle together if they each meet the relevant requirements. _(SRC-001 p29; SRC-001 p30; SRC-001 p31)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The dependant’s pathway and date follow from the principal applicant’s Earned Settlement assessment on the same application date; see the principal applicant’s own result for their rules.
- The partner’s earnings requirement is the minimum earnings (£12,571 individually or £25,142 combined household earnings), not the principal applicant’s accelerated threshold (PD-056).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-CHILD

**Child (born 2015) of the 5-year Skilled Worker, dependant since 2021-06-01**

Application date: 2026-06-01.

- Born 2015-02-14 (aged 11 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31 — role DEPENDANT, dependantOf PARENT.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31 — role DEPENDANT, dependantOf PARENT.
- No absences from the UK.
- English: not provided. Life in the UK test: not provided.
- relationships: type PARENT, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

Principal (the person they are a dependant of):

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01.

Decisive rules:

- `CL-SW-CHILD` Skilled Worker dependent child settling with the principal applicant — **PASS**. Under 18 on the date of application (CHI 1.1); settling with the principal applicant: they can apply together on 2026-06-01 (SW 39.1(a), SW 41A.1); the child has no residence requirement of their own. _(SRC-004 SW 39.1; SRC-004 SW 41A.1; SRC-018 CHI 1.1; SRC-018 CHI 1.2; SRC-018 CHI 1A.1; SRC-018 CHI 2.1)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the English requirement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The child is assumed not to be leading an independent life (CHI 1A.1).
- The child is assumed to have care and accommodation arrangements that comply with UK law (CHI 2.1).
- Only the Skilled Worker dependent child permission on the date of application is checked, assuming the child is the same principal applicant’s; the other parent must be granted settlement at the same time, already be settled or be a British citizen, unless the principal applicant has sole responsibility or similar (CHI 4.3, via SW 39.4); this tool does not check this.
- If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them (SW 39.1(a)); if they have already settled, enter their settlement date and route in the principal applicant’s details (SW 39.1(b)).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. A child dependant under 18 on the date of application is exempt from the government debt requirement. _(SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the English requirement. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-06-01: 5 full years by 2026-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the minimum earnings requirement. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **PASS**. A child under 18 settles with their parents (principal applicant’s 5-year pathway, completed on 2026-06-01); exempt from earnings, government debt, English and Life in the UK, with only the suitability and criminality requirements to meet. _(SRC-001 p29; SRC-001 p30; SRC-001 p31)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- The dependant’s pathway and date follow from the principal applicant’s Earned Settlement assessment on the same application date; see the principal applicant’s own result for their rules.
- Age “when the family becomes eligible for settlement” is taken on the date the principal applicant first completes their pathway (2026-06-01), not the actual application date (PD-060).
- Assessed against one principal applicant only, assuming the other parent settles at the same time or is the principal applicant’s accompanying partner (PD-061).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-AGED-66-NO-ENGLISH

**Skilled Worker aged 66 on the application date, no English test or Life in the UK test**

Application date: 2026-06-01.

- Born 1960-03-01 (aged 66 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: not provided. Life in the UK test: not provided.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.2) since 2021-06-01: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. The current salary of £52,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. The going rate for SOC 2136 (row C, Table 2: £34,500; row D, Table 2: £34,500); the current salary of £52,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the English requirement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the English requirement. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-06-01: 5 full years by 2026-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **PASS**. Earnings reached £50,271 in 5 of the 5 tax years 2021-22 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Other pathways not taken: `ES-EARNINGS-3Y`, `ES-BRITISH-CONNECTION`, `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-06-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-CRIMINAL-RECORD

**Same Skilled Worker with a criminal conviction in 2024**

Application date: 2026-06-01.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- criminalRecord: date 2024-02-01.
- governmentDebt: outstanding false.

**Short circuit — CRIMINALITY:** A criminal record has been declared. Under the announced general Earned Settlement standard, an adult criminal record in the UK leads to refusal. Overseas convictions depend on whether the conduct is also an offence in the UK, with discretion for differences between legal systems. Offences committed as a minor can also be considered on a discretionary basis (SRC-001 p12, PD-017). Under the current rules, the outcome depends on the circumstances under Part Suitability. Please seek advice from a regulated immigration adviser.

### Current Immigration Rules

Outcome **REQUIRES_REGULATED_REVIEW**.

Failing or unknown checks:

- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-06-01: expected to complete 10 years on 2031-06-01; the earliest projected application date for the residence requirement is 2031-05-04 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **REQUIRES_REGULATED_REVIEW**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-CRIMINALITY` No criminal record — **UNKNOWN**. An adult criminal record was declared. The jurisdiction and whether the conduct behind any overseas conviction is an offence in the UK are unknown and need a regulated adviser’s assessment. _(SRC-001 p12)_
- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-06-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-OVERSTAY-BREACH

**Same Skilled Worker who overstayed for a period in 2020 before the current permission**

Application date: 2026-06-01.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- immigrationBreaches: type OVERSTAYING, date 2020-03-01.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.2) since 2021-06-01: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. The current salary of £52,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. The going rate for SOC 2136 (row C, Table 2: £34,500; row D, Table 2: £34,500); the current salary of £52,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. The application date is before 2027-03-26, and Appendix Skilled Worker sets no separate English requirement for settlement (the B2 in SW 22A.1 applies only to later applications). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 20 years; earliest date 2041-06-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2021-06-01: 5 full years by 2026-06-01. Not enough residence yet for the 20-year pathway; 20 years are completed on 2041-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Assessed for the projected application on 2041-06-01: Earnings reached £12,571 in 7 of the 7 tax years 2034-35 to 2040-41; 5 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-BREACH` No qualifying immigration breach as an adult — **FAIL**. Qualifying immigration breach as an adult (Overstaying). Assuming pre-implementation breaches count, the 20-year pathway applies however high the earnings. _(SRC-001 p13)_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-06-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £52,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The scenario applies the rules as at the decision date and assumes breaches before implementation are counted under the new rules. Retroactive treatment remains unsettled (SRC-001 p41, SRC-037 answer paragraph 2, PD-004).
- The 20 years count continuous residence on a qualifying route; breaches do not expire (PD-016).
- This date is projected on the basis that residence continues from 2021-06-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-UNIVERSAL-CREDIT

**Same Skilled Worker who received Universal Credit for 8 months in 2023**

Application date: 2026-06-01.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-06-01 to 2024-05-31, salary £52,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-06-01 to 2027-05-31, salary £52,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £52,000; 2022-23 £52,000; 2023-24 £52,000; 2024-25 £52,000; 2025-26 £52,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- benefits: benefitType UNIVERSAL_CREDIT, from 2023-03-01, to 2023-10-31.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.2) since 2021-06-01: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. The current salary of £52,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. The going rate for SOC 2136 (row C, Table 2: £34,500; row D, Table 2: £34,500); the current salary of £52,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. The application date is before 2027-03-26, and Appendix Skilled Worker sets no separate English requirement for settlement (the B2 in SW 22A.1 applies only to later applications). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 20 years; route group CORE_PERMISSION.
Conditional completion: 2041-06-01.
Public funds reassessment from 2028-11-01, if no further counted use.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2021-06-01: 5 full years by 2026-06-01. Not enough residence yet for the 20-year pathway; 20 years are completed on 2041-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Assessed for the projected application on 2041-06-01: Earnings reached £12,571 in 7 of the 7 tax years 2034-35 to 2040-41; 5 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **FAIL**. Public funds received since 2021-06-01: Universal Credit. Pathways shorter than 20 years require no use of specified public funds in the 5 years before applying. If they are not used again, the lookback contains no public funds from 2028-11-01, and the shorter pathways can be reassessed. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments; SRC-813 Appendix 4, Recommendation 12 Response, p18)_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-06-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- The scenario applies the rules as at the decision date and assumes public funds received before implementation count in the lookback. Retroactive treatment remains unsettled (SRC-001 p41, SRC-037 answer paragraph 2, PD-004).
- On the assumption that residence continues from 2021-06-01 and the remaining requirements are met then, the selected 20-year pathway completes on 2041-06-01.
- If no further counted public funds are received, shorter pathways can be reassessed from 2028-11-01.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £52,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- Specified public funds are judged by the current public funds definition (SRC-006) for now; the government will set the scope, and protections or exemptions for vulnerable groups, separately. The government response to Recommendation 12 of the Home Affairs Committee report (HC 801) says exemptions and safeguards may apply where access to public funds was permitted, such as to prevent destitution or protect a child’s welfare; the conditions have not been published, and the questionnaire does not ask whether access was permitted (PD-013).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-DAY-BEFORE

**Skilled Worker since 2022-01-26 on £45,000 (SOC 2136), applies 2027-01-26, the day before HC 791**

Application date: 2027-01-26.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2022-01-26 to 2025-01-25, salary £45,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2025-01-26 to 2028-01-25, salary £45,000 — role MAIN, socCode 2136.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2027-01-26.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.2) since 2022-01-26: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. The current salary of £45,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. The going rate for SOC 2136 (row C, Table 2: £34,500; row D, Table 2: £34,500); the current salary of £45,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. The application date is before 2027-03-26, and Appendix Skilled Worker sets no separate English requirement for settlement (the B2 in SW 22A.1 applies only to later applications). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2022-01-26, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-ON-DAY

**Same Skilled Worker on £45,000, applies 2027-01-27 (HC 791)**

Application date: 2027-01-27.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2022-01-26 to 2025-01-25, salary £45,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2025-01-26 to 2028-01-25, salary £45,000 — role MAIN, socCode 2136.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2031-12-29.

Decisive rules:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2022-01-26: expected to complete 10 years on 2032-01-26; the earliest projected application date for the residence requirement is 2031-12-29 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. Assessed for the projected application on 2031-12-29: The salary of £45,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. Assessed for the projected application on 2031-12-29: The going rate for SOC 2136 (row C, Table 2: £34,500; row D, Table 2: £34,500); the salary of £45,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2031-12-29: English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2031-12-29: Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **FAIL**. row C, meets SW 4.2(b): salary of £45,000 is below the general salary of £50,271, going rate (Table 2) £34,500. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2022-01-26: expected to complete 10 years on 2032-01-26; the earliest projected application date for the residence requirement is 2031-12-29 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2022-01-26, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2022-01-26, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-50271

**Same Skilled Worker on £50,271, applies 2027-01-27**

Application date: 2027-01-27.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2022-01-26 to 2025-01-25, salary £50,271 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2025-01-26 to 2028-01-25, salary £50,271 — role MAIN, socCode 2136.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2027-01-27.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2022-01-26: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **PASS**. row C, meets SW 4.2(b): salary of £50,271 meets the general salary of £50,271, going rate (Table 2) £34,500. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **PASS**. The 5-year qualifying period completes on 2027-01-26, and the permission held on 2027-01-27 expires on 2028-01-25, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2027-01-27 is in time. _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. The application date is before 2027-03-26, and Appendix Skilled Worker sets no separate English requirement for settlement (the B2 in SW 22A.1 applies only to later applications). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-SW-RESIDENCE-10Y`, `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2022-01-26, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-50270

**Same Skilled Worker on £50,270, applies 2027-01-27**

Application date: 2027-01-27.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2022-01-26 to 2025-01-25, salary £50,270 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2025-01-26 to 2028-01-25, salary £50,270 — role MAIN, socCode 2136.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2031-12-29.

Decisive rules:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2022-01-26: expected to complete 10 years on 2032-01-26; the earliest projected application date for the residence requirement is 2031-12-29 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. Assessed for the projected application on 2031-12-29: The salary of £50,270 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. Assessed for the projected application on 2031-12-29: The going rate for SOC 2136 (row C, Table 2: £34,500; row D, Table 2: £34,500); the salary of £50,270 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2031-12-29: English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2031-12-29: Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **FAIL**. row C, meets SW 4.2(b): salary of £50,270 is below the general salary of £50,271, going rate (Table 2) £34,500. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2022-01-26: expected to complete 10 years on 2032-01-26; the earliest projected application date for the residence requirement is 2031-12-29 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2022-01-26, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2022-01-26, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-NURSE

**Registered nurse (SOC 2231, Table 3) since 2022-02-15 on £31,000, applies 2027-02-15**

Application date: 2027-02-15.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2022-02-15 to 2025-02-14, salary £31,000 — role MAIN, socCode 2231.
- Permission: SKILLED_WORKER from 2025-02-15 to 2028-02-14, salary £31,000 — role MAIN, socCode 2231.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- skilledWorkerFiveYear: date 2027-02-15, refused false.

### Current Immigration Rules

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **UNKNOWN**. row B, the whole period in Table 3 jobs (SW 21.3): salary of £31,000 meets the general salary of £25,000, the going rate follows the national pay scales in Tables 3 to 5 of Appendix Skilled Occupations, which this tool cannot check. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2022-02-15: expected to complete 10 years on 2032-02-15; the earliest projected application date for the residence requirement is 2032-01-18 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **UNKNOWN**. SOC 2231: The relevant pay band is in Table 4 / 5; this tool cannot check the applicable going rate (SRC-017 Tables 3–5). _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2022-02-15: expected to complete 10 years on 2032-02-15; the earliest projected application date for the residence requirement is 2032-01-18 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- For applications from 2027-01-27 on rows A and B of SW 23A.3, the 5-year period counts only Skilled Worker permission as a main applicant in the jobs those rows require (SW 21.2–21.3); time on other routes or in other jobs does not count.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2027-02-15; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2022-02-15: 5 full years by 2027-02-15. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **PASS**. In an Annex C public service occupation (Midwifery nurses) continuously since 2022-02-15: 5 years completed. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Other pathways not taken: `ES-BRITISH-CONNECTION`, `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2022-02-15, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-CARE-TRANSITIONAL

**Care worker (SOC 6135) since 2023-03-01 on £28,000, applies 2028-03-01 with £25,000 earnings from the sponsor**

Application date: 2028-03-01.

- Born 1992-04-10 (aged 35 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2023-03-01 to 2026-02-28, salary £28,000 — role MAIN, socCode 6135.
- Permission: SKILLED_WORKER from 2026-03-01 to 2029-02-28, salary £28,000 — role MAIN, socCode 6135.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- skilledWorkerFiveYear: date 2028-03-01, refused false, careEarnings true.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2028-03-01.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous Skilled Worker permission in the jobs rows A and B require (SW 21.2) since 2023-03-01: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **PASS**. row A, care worker under the transitional arrangement (SW 21.2(b)(i)): salary of £28,000 meets the general salary of £25,000, going rate (Table 2aa) £25,000, earnings from the sponsor in the 12 months to 2028-03-01 (if self-employed, in the last full financial year before that date) reach £25,000 after any adjustment that applies (SW 23A.5–23A.7). _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **PASS**. The 5-year qualifying period completes on 2028-03-01, and the permission held on 2027-01-27 expires on 2029-02-28, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2028-03-01 is in time. _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **UNKNOWN**. Current salary is £28,000. Check the occupation code, most recent sponsorship and transitional eligibility to determine the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_

Other pathways not taken: `CL-SW-RESIDENCE-10Y`, `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- For applications from 2027-01-27 on rows A and B of SW 23A.3, the 5-year period counts only Skilled Worker permission as a main applicant in the jobs those rows require (SW 21.2–21.3); time on other routes or in other jobs does not count.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- For a care worker, Table 2aa is used for a Health and Care ASHE salary job (SW 4.2(b)(i)), assuming the sponsorship, employment or service arrangements meet SW A1.1(a)–(m).
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- ISL status for the most recent permission is unconfirmed. Check the CoS issue date, job and UK nation, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, SRC-060 APP ISL1, SRC-816 APP ISL1–ISL2, SRC-019).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2028-03-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2023-03-01: 5 full years by 2028-03-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **PASS**. Entered the care worker route on 2023-03-01, before the cut-off of 2025-05-12, with a salary of £28,000 that reaches £25,000: the 5-year qualifying period is retained. The strengthened minimum requirements, such as criminality and B2 English, still apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2023-24 to 2026-27; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2022-23 to 2026-27; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2020-21 to 2026-27; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Other pathways not taken: `ES-BRITISH-CONNECTION`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- The response does not say how to choose when someone qualifies for both a transitional arrangement and a standard pathway; this result takes the shortest pathway whose conditions are met. The applicant may be able to choose a more favourable arrangement and should seek regulated advice.
- Continuous Skilled Worker permission since 2023-03-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The cut-off is the Immigration White Paper publication date, 2025-05-12 (PD-035). Under HC 791 SW 21.2(a)–(b)(i), the current job is a care worker (SOC 2020 6135 / 6136), the continuous Skilled Worker permission before it is as a care worker or in Table 3 / 3a health and education jobs, and it includes a grant applied for before the cut-off.
- The transitional arrangements also require the sponsorship and employment requirements to be met (p42); this tool does not check them.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-CARE-AFTER-CUTOFF

**Care worker (SOC 6135) whose first Skilled Worker CoS was issued on 2025-06-01, on £28,000; applies 2026-12-11**

Application date: 2026-12-11.

- Born 1992-04-10 (aged 34 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2025-07-01 to 2028-06-30, salary £28,000 — role MAIN, socCode 6135, sponsorshipCertificateDate 2025-06-01.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2035-06-03.

Decisive rules:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2025-07-01: expected to complete 10 years on 2035-07-01; the earliest projected application date for the residence requirement is 2035-06-03 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **UNKNOWN**. Assessed for the projected application on 2035-06-03: The salary is £28,000. Check the occupation code, most recent sponsorship and transitional eligibility to determine the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. Assessed for the projected application on 2035-06-03: The going rate for SOC 6135 (row C, Table 2aa: £25,000; row D, Table 2aa: £25,000); the salary of £28,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2035-06-03: English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2035-06-03: Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2025-07-01: expected to complete 5 years on 2030-07-01; the earliest projected application date for the residence requirement is 2030-06-03 under CR 1.1. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **FAIL**. For the projected application on 2030-06-03: row C, meets SW 4.2(b): salary of £28,000 is below the general salary of £50,271, going rate (Table 2aa) £25,000. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2025-07-01: expected to complete 10 years on 2035-07-01; the earliest projected application date for the residence requirement is 2035-06-03 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Still to be met or confirmed for the projected application on 2035-06-03. The salary is £28,000. Check the occupation code, most recent sponsorship and transitional eligibility to determine the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000).
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- You are projected to apply for settlement after 5 years on 2030-06-03. This assumes that none of your Skilled Worker settlement applications has been refused by then: after a refusal of one made on or after 2027-01-27, a 5-year application is no longer possible (SW 19.2(e)(i)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- ISL status for the most recent permission is unconfirmed. Check the CoS issue date, job and UK nation, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, SRC-060 APP ISL1, SRC-816 APP ISL1–ISL2).
- SOC 6135 is on the Health and Care ASHE list. The sponsorship, employment or service arrangements are assumed to meet SW A1.1(a)–(m).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2025-07-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 3 years; earliest date 2028-07-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2025-07-01: 1 full year by 2026-12-11. Not enough residence yet for the 3-year pathway; 3 years are completed on 2028-07-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Assessed for the projected application on 2028-07-01: Earnings reached £125,141 in 0 of the 4 tax years 2024-25 to 2027-28; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Assessed for 2030-07-01, when the 5 years are complete: Earnings reached £50,271 in 0 of the 5 tax years 2025-26 to 2029-30; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Assessed for 2035-07-01, when the 10 years are complete: Earnings reached £12,571 in 0 of the 7 tax years 2028-29 to 2034-35; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The continuous Skilled Worker permission starts on 2025-07-01 and its CoS was issued on 2025-06-01, so the application cannot predate the 2025-05-12 cut-off (SRC-004 SW 1.2(d)); the transitional group does not apply (SRC-814 SW 21.2(a)). _(SRC-001 p42; SRC-004 SW 1.2(d); SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The cut-off is the Immigration White Paper publication date, 2025-05-12 (PD-035). Under HC 791 SW 21.2(a)–(b)(i), the current job is a care worker (SOC 2020 6135 / 6136), the continuous Skilled Worker permission before it is as a care worker or in Table 3 / 3a health and education jobs, and it includes a grant applied for before the cut-off.
- This date is projected on the basis that residence continues from 2025-07-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-CARE-AFTER-CUTOFF-HIGH

**Care worker (SOC 6135) whose first Skilled Worker CoS was issued on 2025-06-01, on £55,000; applies 2030-07-01 (PD-653)**

Application date: 2030-07-01.

- Born 1992-04-10 (aged 38 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2025-07-01 to 2028-06-30, salary £55,000 — role MAIN, socCode 6135, sponsorshipCertificateDate 2025-06-01.
- Permission: SKILLED_WORKER from 2028-07-01 to 2031-06-30, salary £55,000 — role MAIN, socCode 6135.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- skilledWorkerFiveYear: date 2030-07-01, refused false.

### Current Immigration Rules

Outcome **POTENTIALLY_ELIGIBLE**; pathway 5 years.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2025-07-01: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **UNKNOWN**. row C, meets SW 4.2(b): salary of £55,000 meets the general salary of £50,271, going rate (Table 2aa) £25,000. The period is in the jobs of SW 21.2(b) but includes no grant applied for before 2025-05-12 (SW 21.2(a)). If rows A and B turn on the jobs alone, they remain the relevant rows and SW 21.2(a) bars the 5-year route; if they require SW 21.2(a), rows C and D above apply. The two readings differ here (PD-653). _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **PASS**. The 5-year qualifying period completes on 2030-07-01, and the application must be made within 28 days, by 2030-07-29 (SW 19.2(e)(ii)(1)); the application on 2030-07-01 is in time. _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2025-07-01: expected to complete 10 years on 2035-07-01; the earliest projected application date for the residence requirement is 2035-06-03 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2025-07-01: expected to complete 10 years on 2035-07-01; the earliest projected application date for the residence requirement is 2035-06-03 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- SOC 6135 is on the Health and Care ASHE list. The sponsorship, employment or service arrangements are assumed to meet SW A1.1(a)–(m).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2026-27 to 2029-30; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2025-26 to 2029-30; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2023-24 to 2029-30; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The continuous Skilled Worker permission starts on 2025-07-01 and its CoS was issued on 2025-06-01, so the application cannot predate the 2025-05-12 cut-off (SRC-004 SW 1.2(d)); the transitional group does not apply (SRC-814 SW 21.2(a)). _(SRC-001 p42; SRC-004 SW 1.2(d); SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The cut-off is the Immigration White Paper publication date, 2025-05-12 (PD-035). Under HC 791 SW 21.2(a)–(b)(i), the current job is a care worker (SOC 2020 6135 / 6136), the continuous Skilled Worker permission before it is as a care worker or in Table 3 / 3a health and education jobs, and it includes a grant applied for before the cut-off.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-MIXED-TABLE-3-3A

**Nursing assistant (Table 3a) 2022–2025, then registered nurse (Table 3), on £35,000; applies 2027-06-01 (PD-654)**

Application date: 2027-06-01.

- Born 1992-04-10 (aged 35 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2022-03-01 to 2025-02-28, salary £35,000 — role MAIN, socCode 6131.
- Permission: SKILLED_WORKER from 2025-03-01 to 2028-02-29, salary £35,000 — role MAIN, socCode 2237.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- skilledWorkerFiveYear: date 2027-06-01, refused false.

### Current Immigration Rules

Outcome **POTENTIALLY_ELIGIBLE**; pathway 5 years.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2022-03-01: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **UNKNOWN**. The occupation or transitional eligibility is unconfirmed; possible rows: row B to be confirmed, as the period mixes Table 3 and Table 3a jobs, literally neither SW 21.3 nor SW 21.2(b)(ii) (PD-654): salary of £35,000 meets the general salary of £25,000, the going rate follows the national pay scales in Tables 3 to 5 of Appendix Skilled Occupations, which this tool cannot check; row C, meets SW 4.2(b): salary of £35,000 is below the general salary of £50,271, the going rate follows the national pay scales in Tables 3 to 5 of Appendix Skilled Occupations, which this tool cannot check. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **PASS**. The 5-year qualifying period completes on 2027-03-01, and the permission held on 2027-01-27 expires on 2028-02-29, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2027-06-01 is in time. _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2022-03-01: expected to complete 10 years on 2032-03-01; the earliest projected application date for the residence requirement is 2032-02-02 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **UNKNOWN**. SOC 2237: The relevant pay band is in Table 4 / 5; this tool cannot check the applicable going rate (SRC-017 Tables 3–5). _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2022-03-01: expected to complete 10 years on 2032-03-01; the earliest projected application date for the residence requirement is 2032-02-02 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2023-24 to 2026-27; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2022-23 to 2026-27; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2020-21 to 2026-27; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **UNKNOWN**. Switched into an Annex C public service occupation (Other registered nursing professionals, since 2025-03-01) partway through the qualifying period; the response does not say how the years before the switch count. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2022-03-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-WINDOW-OPEN

**Skilled Worker since 2021-01-01 on £60,000; permission held on 2027-01-27 expires 2027-06-30; applies 2027-06-30**

Application date: 2027-06-30.

- Born 1992-04-10 (aged 35 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-01-01 to 2024-06-30, salary £60,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-07-01 to 2027-06-30, salary £60,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2027-07-01 to 2030-06-30, salary £60,000 — role MAIN, socCode 2136.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- skilledWorkerFiveYear: date 2027-06-30, refused false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2027-06-30.

Decisive rules:

- `CL-SW-RESIDENCE-5Y` 5 years of continuous qualifying residence for Skilled Worker settlement — **PASS**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2021-01-01: 5 years completed. _(SRC-004 SW 21.1; SRC-004 SW 21.2; SRC-004 SW 22.1; SRC-814 APP SW11, SW 21.1(a), SW 21.4, pp16–17; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **PASS**. row C, meets SW 4.2(b): salary of £60,000 meets the general salary of £50,271, going rate (Table 2) £34,500. _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **PASS**. The 5-year qualifying period completes on 2026-01-01, and the permission held on 2027-01-27 expires on 2027-06-30, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2027-06-30 is in time. _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-SW-RESIDENCE-10Y`, `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2023-24 to 2026-27; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2022-23 to 2026-27; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2020-21 to 2026-27; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-01-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-WINDOW-MISSED

**Same Skilled Worker, renewed, applies 2027-09-01**

Application date: 2027-09-01.

- Born 1992-04-10 (aged 35 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-01-01 to 2024-06-30, salary £60,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-07-01 to 2027-06-30, salary £60,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2027-07-01 to 2030-06-30, salary £60,000 — role MAIN, socCode 2136.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- skilledWorkerFiveYear: date 2027-09-01, refused false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2030-12-04.

Decisive rules:

- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2021-01-01: expected to complete 10 years on 2031-01-01; the earliest projected application date for the residence requirement is 2030-12-04 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **PASS**. Assessed for the projected application on 2030-12-04: The salary of £60,000 meets the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **PASS**. Assessed for the projected application on 2030-12-04: The going rate for SOC 2136 (row C, Table 2: £34,500; row D, Table 2: £34,500); the salary of £60,000 meets it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2030-12-04: English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2030-12-04: Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **FAIL**. The 5-year qualifying period completes on 2026-01-01, and the permission held on 2027-01-27 expires on 2027-06-30, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2027-09-01 is after the deadline. Settlement after 10 years remains possible (SW 21.1(b)). _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-01-01: expected to complete 10 years on 2031-01-01; the earliest projected application date for the residence requirement is 2030-12-04 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2021-01-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2023-24 to 2026-27; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2022-23 to 2026-27; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2020-21 to 2026-27; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-01-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## G-SW-HC791-NO-REFUSAL-ANSWER

**Same Skilled Worker applying 2027-06-30 without answering the refusal question (an earlier draft)**

Application date: 2027-06-30.

- Born 1992-04-10 (aged 35 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-01-01 to 2024-06-30, salary £60,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-07-01 to 2027-06-30, salary £60,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2027-07-01 to 2030-06-30, salary £60,000 — role MAIN, socCode 2136.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **UNKNOWN**. The 5-year qualifying period completes on 2026-01-01, and the permission held on 2027-01-27 expires on 2027-06-30, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2027-06-30 is in time; whether a Skilled Worker settlement application made on or after 2027-01-27 has been refused is to be confirmed (SW 19.2(e)(i)). _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2021-01-01: expected to complete 10 years on 2031-01-01; the earliest projected application date for the residence requirement is 2030-12-04 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-01-01: expected to complete 10 years on 2031-01-01; the earliest projected application date for the residence requirement is 2030-12-04 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2023-24 to 2026-27; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2022-23 to 2026-27; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2020-21 to 2026-27; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-01-01, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-INDIVIDUAL-C

**Individual C: combined household income**

Application date: 2026-11-04.

- Born 1988-04-12 (aged 38 on the application date), nationality IND.
- Permission: FAMILY_PARTNER_OR_PARENT from 2016-09-01 to 2019-02-28 — role MAIN.
- Permission: FAMILY_PARTNER_OR_PARENT from 2019-03-01 to 2021-08-31 — role MAIN.
- Permission: FAMILY_PARTNER_OR_PARENT from 2021-09-01 to 2024-02-29 — role MAIN.
- Permission: FAMILY_PARTNER_OR_PARENT from 2024-03-01 to 2026-08-31 — role MAIN.
- Permission: FAMILY_PARTNER_OR_PARENT from 2026-09-01 to 2029-02-28 — role MAIN.
- No absences from the UK.
- Income: 2019-20 £9,000 (+ partner £28,000); 2020-21 £9,000 (+ partner £28,000); 2021-22 £9,000 (+ partner £28,000); 2022-23 £9,000 (+ partner £28,000); 2023-24 £9,000 (+ partner £28,000); 2024-25 £9,000 (+ partner £28,000); 2025-26 £9,000 (+ partner £28,000). Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus SETTLED.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2026-11-04.

Decisive rules:

- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B1 required for settlement (LR 13.1(a)). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (LR 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **PASS**. Continuous lawful residence since 2016-09-01: 10 years completed. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3; SRC-001 p23; SRC-001 p41–p44; SRC-003 cols 1423–1424)_

Failing or unknown checks:

- `CL-FAMILY-RESIDENCE` Continuous residence on the family partner route — **UNKNOWN**. Not provided whether the partner permission is on the 5-year or the 10-year route: the 5-year route follows Appendix FM, the 10-year route Appendix Settlement Family Life (SETF 3.1). _(SRC-022 SETF 3.1; SRC-022 SETF 3.2; SRC-022 SETF 4.1; SRC-024 E-ILRP.1.3; SRC-024 E-ILRP.1.4; SRC-024 E-ILRP.1.5A; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.6)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because 10 years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **POTENTIALLY_ELIGIBLE**; pathway 10 years; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Family Partner or Parent, is in the Core permission / British connection groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2016-09-01: 10 full years by 2026-11-04. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed. Combined earnings could reach £25,142 in some years. Combining earnings requires an eligible couple in a genuine and subsisting relationship, with only one partner relying on the other’s earnings. The government response to Recommendation 3 of the Home Affairs Committee report (HC 801) adds that where access to a pathway is based on earnings, the principal applicant must still meet the relevant individual threshold, without saying whether this includes the minimum earnings threshold (PD-010). _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29; SRC-813 Appendix 4, Recommendation 3 Response, p12)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **FAIL**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-INDIVIDUAL-D

**Individual D: accessed public funds**

Application date: 2026-11-04.

- Born 1985-07-20 (aged 41 on the application date), nationality NGA.
- Permission: FAMILY_AND_PRIVATE_LIFE from 2015-06-01 to 2017-11-30 — role MAIN.
- Permission: FAMILY_AND_PRIVATE_LIFE from 2017-12-01 to 2020-05-31 — role MAIN.
- Permission: FAMILY_AND_PRIVATE_LIFE from 2020-06-01 to 2022-11-30 — role MAIN.
- Permission: FAMILY_AND_PRIVATE_LIFE from 2022-12-01 to 2025-05-31 — role MAIN.
- Permission: FAMILY_AND_PRIVATE_LIFE from 2025-06-01 to 2027-11-30 — role MAIN.
- No absences from the UK.
- Income: 2019-20 £20,000; 2020-21 £20,000; 2021-22 £20,000; 2022-23 £20,000; 2023-24 £20,000; 2024-25 £20,000; 2025-26 £20,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- benefits: benefitType UNIVERSAL_CREDIT, from 2023-01-01, to 2023-09-30.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2026-11-04.

Decisive rules:

- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B1 required for settlement (LR 13.1(a)). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (LR 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **PASS**. Continuous lawful residence since 2015-06-01: 10 years completed. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3; SRC-001 p23; SRC-001 p41–p44; SRC-003 cols 1423–1424)_

Failing or unknown checks:

- `CL-PRIVATE-LIFE-RESIDENCE` Private Life: 5 or 10 continuous years — **UNKNOWN**. Not provided what the Private Life permission was granted on: 5 years for permission as a child (PL 3.1) or as a young adult who met the half-life test (PL 4.1) (PL 14.1); 10 years otherwise (PL 14.2(a)). _(SRC-028 PL 14.1; SRC-028 PL 14.2; SRC-028 PL 14.3; SRC-028 PL 14.4(a)–(b); SRC-028 PL 15.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines the permissions listed in PL 14.3: Appendix FM partner, parent and child permission, and Private Life permission. Leave Outside the Rules on Article 8 grounds (PL 14.3(e)) cannot be told apart from other such leave and is not counted. PL 13 (immediate settlement for a child born in the UK after 7 years of continuous residence), PL 14.1A / PL 14.2(b) / PL 14.2A (transitional cases with Appendix FM or Leave Outside the Rules permission before 2022-06-20) and PL 12.3–12.5 (suitability grounds that require 10 years) are not modelled.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because 10 years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 20 years; route group FAMILY_AND_PRIVATE_LIFE.
Conditional completion: 2035-06-01.
Public funds reassessment from 2028-10-01, if no further counted use.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Family and Private Life, is in the Family and Private Life group and counts towards settlement. Family and Private Life routes can only use the 10-year or 20-year pathways. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2015-06-01: 11 full years by 2026-11-04. Not enough residence yet for the 20-year pathway; 20 years are completed on 2035-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Assessed for the projected application on 2035-06-01: Earnings reached £12,571 in 7 of the 7 tax years 2028-29 to 2034-35; 5 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **FAIL**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **FAIL**. Public funds received since 2021-11-04: Universal Credit. Pathways shorter than 20 years require no use of specified public funds in the 5 years before applying. If they are not used again, the lookback contains no public funds from 2028-10-01, and the shorter pathways can be reassessed. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments; SRC-813 Appendix 4, Recommendation 12 Response, p18)_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- The scenario applies the rules as at the decision date and assumes public funds received before implementation count in the lookback. Retroactive treatment remains unsettled (SRC-001 p41, SRC-037 answer paragraph 2, PD-004).
- On the assumption that residence continues from 2015-06-01 and the remaining requirements are met then, the selected 20-year pathway completes on 2035-06-01.
- If no further counted public funds are received, shorter pathways can be reassessed from 2028-10-01.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £20,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- Specified public funds are judged by the current public funds definition (SRC-006) for now; the government will set the scope, and protections or exemptions for vulnerable groups, separately. The government response to Recommendation 12 of the Home Affairs Committee report (HC 801) says exemptions and safeguards may apply where access to public funds was permitted, such as to prevent destitution or protect a child’s welfare; the conditions have not been published, and the questionnaire does not ask whether access was permitted (PD-013).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P16-MATERNITY-BEST-YEARS

**Maternity leave: five qualifying earnings years out of seven**

Application date: 2026-04-06.

- Born 1988-04-12 (aged 37 on the application date), nationality IND.
- Permission: FAMILY_PARTNER_OR_PARENT from 2016-04-06 to 2018-10-05 — role MAIN.
- Permission: FAMILY_PARTNER_OR_PARENT from 2018-10-06 to 2021-04-05 — role MAIN.
- Permission: FAMILY_PARTNER_OR_PARENT from 2021-04-06 to 2023-10-05 — role MAIN.
- Permission: FAMILY_PARTNER_OR_PARENT from 2023-10-06 to 2026-04-05 — role MAIN.
- Permission: FAMILY_PARTNER_OR_PARENT from 2026-04-06 to 2028-10-05 — role MAIN.
- No absences from the UK.
- Income: 2019-20 £20,000; 2020-21 £20,000; 2021-22 £20,000; 2022-23 £5,000; 2023-24 £5,000; 2024-25 £20,000; 2025-26 £20,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus SETTLED.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2026-04-06.

Decisive rules:

- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B1 required for settlement (LR 13.1(a)). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (LR 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **PASS**. Continuous lawful residence since 2016-04-06: 10 years completed. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3; SRC-001 p23; SRC-001 p41–p44; SRC-003 cols 1423–1424)_

Failing or unknown checks:

- `CL-FAMILY-RESIDENCE` Continuous residence on the family partner route — **UNKNOWN**. Not provided whether the partner permission is on the 5-year or the 10-year route: the 5-year route follows Appendix FM, the 10-year route Appendix Settlement Family Life (SETF 3.1). _(SRC-022 SETF 3.1; SRC-022 SETF 3.2; SRC-022 SETF 4.1; SRC-024 E-ILRP.1.3; SRC-024 E-ILRP.1.4; SRC-024 E-ILRP.1.5A; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.6)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because 10 years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2026-04-06; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Family Partner or Parent, is in the Core permission / British connection groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2016-04-06: 10 full years by 2026-04-06. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Earnings reached £12,571 in 5 of the 7 tax years 2019-20 to 2025-26; 5 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Other pathways not taken: `ES-EARNINGS-3Y`, `ES-EARNINGS-5Y`, `ES-BRITISH-CONNECTION`, `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P19-INDIVIDUAL-A

**Individual A: social worker on the public-service pathway**

Application date: 2026-11-04.

- Born 1988-04-12 (aged 38 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2024-04-05, salary £42,000 — role MAIN, socCode 2461.
- Permission: SKILLED_WORKER from 2024-04-06 to 2027-04-05, salary £42,000 — role MAIN, socCode 2461.
- No absences from the UK.
- Income: 2021-22 £42,000; 2022-23 £42,000; 2023-24 £42,000; 2024-25 £42,000; 2025-26 £42,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **UNKNOWN**. SOC 2461: The relevant pay band is in Table 4 / 5; this tool cannot check the applicable going rate (SRC-017 Tables 3–5). _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-04-06: expected to complete 10 years on 2031-04-06; the earliest projected application date for the residence requirement is 2031-03-09 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-11-04; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-04-06: 5 full years by 2026-11-04. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **PASS**. In an Annex C public service occupation (Social workers) continuously since 2021-04-06: 5 years completed. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_

Failing or unknown checks:

- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Other pathways not taken: `ES-EARNINGS-3Y`, `ES-EARNINGS-5Y`, `ES-BRITISH-CONNECTION`, `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-04-06, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P19-INDIVIDUAL-B

**Individual B: spouse of a British citizen**

Application date: 2026-11-04.

- Born 1988-04-12 (aged 38 on the application date), nationality IND.
- Permission: FAMILY_PARTNER_OR_PARENT from 2021-04-06 to 2023-10-05 — role MAIN.
- Permission: FAMILY_PARTNER_OR_PARENT from 2023-10-06 to 2026-04-05 — role MAIN.
- Permission: FAMILY_PARTNER_OR_PARENT from 2026-04-06 to 2028-10-05 — role MAIN.
- No absences from the UK.
- Income: 2021-22 £42,000; 2022-23 £42,000; 2023-24 £42,000; 2024-25 £42,000; 2025-26 £42,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus BRITISH_CITIZEN.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `CL-FAMILY-RESIDENCE` Continuous residence on the family partner route — **UNKNOWN**. Not provided whether the partner permission is on the 5-year or the 10-year route: the 5-year route follows Appendix FM, the 10-year route Appendix Settlement Family Life (SETF 3.1). _(SRC-022 SETF 3.1; SRC-022 SETF 3.2; SRC-022 SETF 4.1; SRC-024 E-ILRP.1.3; SRC-024 E-ILRP.1.4; SRC-024 E-ILRP.1.5A; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.6)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-04-06: expected to complete 10 years on 2031-04-06; the earliest projected application date for the residence requirement is 2031-03-09 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-11-04; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Family Partner or Parent, is in the Core permission / British connection groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-04-06: 5 full years by 2026-11-04. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **PASS**. The family member on whom the family permission is based is a British citizen, a recognised British connection for the 5-year pathway. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Other pathways not taken: `ES-EARNINGS-3Y`, `ES-EARNINGS-5Y`, `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The family permission category was not provided, so its basis is inferred from the recorded partner or child relationship.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P31-INDIVIDUAL-A

**Individual A: dependant partner arrives with the principal**

Application date: 2026-04-06.

- Born 1988-04-12 (aged 37 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2024-04-05 — role DEPENDANT, dependantOf PARTNER.
- Permission: SKILLED_WORKER from 2024-04-06 to 2027-04-05 — role DEPENDANT, dependantOf PARTNER.
- No absences from the UK.
- Income: 2021-22 £20,000; 2022-23 £20,000; 2023-24 £20,000; 2024-25 £20,000; 2025-26 £20,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

Principal (the person they are a dependant of):

- Born 1986-09-20 (aged 39 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2024-04-05, salary £55,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-04-06 to 2027-04-05, salary £55,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £55,000; 2022-23 £55,000; 2023-24 £55,000; 2024-25 £55,000; 2025-26 £55,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-04-06.

Decisive rules:

- `CL-SW-PARTNER-5Y` 5 continuous years as a Skilled Worker dependent partner, settling with the principal applicant — **PASS**. Settling with the principal applicant: they can apply from 2026-04-06, based on their respective 5-year qualifying periods (SW 39.1(a), SW 42.1). _(SRC-004 SW 39.1; SRC-004 SW 38.1–38.2; SRC-004 SW 42.1; SRC-004 SW 43.1; SRC-057 Qualifying period, Dependent Partners; SRC-790 5-year permission requirement: partners; SRC-024 E-LTRP.1.2; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B1 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Only continuous dependent partner permission is counted, with the main applicant on any of these routes: Skilled Worker, Global Talent, Innovator Founder, Minister of Religion, International Sportsperson, Scale-up, Tier 1 (Entrepreneur, Investor or General) (SW 42.1, SRC-057). All of it is assumed to be as the same main applicant’s partner. Earlier Appendix FM permission as a spouse or partner counts too (SRC-790), assuming that this main applicant sponsored it: permission sponsored by a former partner does not count. Their record also has to show that they could sponsor it then: settled, or with protection status or permission as a stateless person (SRC-024 E-LTRP.1.2). Appendix Relationship with Partner (SW 39.3) is not checked.
- If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them (SW 39.1(a)); if they have already settled, enter their settlement date and route in the principal applicant’s details (SW 39.1(b)).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-04-06; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-04-06: 5 full years by 2026-04-06. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Earnings reached £12,571 in 5 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 2 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **PASS**. When the principal applicant’s 5-year pathway is completed on 2026-04-06, the partner will also have completed the same qualifying period. They can settle together if they each meet the relevant requirements. _(SRC-001 p29; SRC-001 p30; SRC-001 p31)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The dependant’s pathway and date follow from the principal applicant’s Earned Settlement assessment on the same application date; see the principal applicant’s own result for their rules.
- The partner’s earnings requirement is the minimum earnings (£12,571 individually or £25,142 combined household earnings), not the principal applicant’s accelerated threshold (PD-056).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P31-INDIVIDUAL-B

**Individual B: principal whose dependant partner arrives later**

Application date: 2026-04-06.

- Born 1988-04-12 (aged 37 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2024-04-05, salary £60,000 — role MAIN.
- Permission: SKILLED_WORKER from 2024-04-06 to 2027-04-05, salary £60,000 — role MAIN.
- No absences from the UK.
- Income: 2021-22 £60,000; 2022-23 £60,000; 2023-24 £60,000; 2024-25 £60,000; 2025-26 £60,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **UNKNOWN**. SOC 2020 code for the current Skilled Worker job not provided, so the going rate cannot be looked up. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-04-06: expected to complete 10 years on 2031-04-06; the earliest projected application date for the residence requirement is 2031-03-09 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.2: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.2(i) is not modelled.
- The CoS date for the latest grant is blank. The list is the version in force when the CoS was issued, and the start on 2024-04-06 does not settle whether that was the Appendix Shortage Occupation List before 2024-04-04 (SRC-060 APP SOL1) or the list as HC 590 inserted it (SRC-060 APP ISL1); this tool does not hold the former. Add the CoS date, or confirm whether the job for that grant was on the list at the time.
- The first grant in the continuous Skilled Worker period was made under the earlier rules and the application is within the transition deadline (SW 4.2(b)(ii)).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-04-06; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-04-06: 5 full years by 2026-04-06. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **PASS**. Earnings reached £50,271 in 5 of the 5 tax years 2021-22 to 2025-26; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **UNKNOWN**. Provide the SOC 2020 code of the current sponsored job to assess the care worker transitional arrangement. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **UNKNOWN**. Provide the SOC 2020 code of the current sponsored job to assess the health or education transitional arrangement. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Other pathways not taken: `ES-EARNINGS-3Y`, `ES-BRITISH-CONNECTION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2021-04-06, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P31-INDIVIDUAL-B-PARTNER

**Individual B: dependant partner joins two years later**

Application date: 2026-04-06.

- Born 1988-04-12 (aged 37 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2023-04-06 to 2027-04-05 — role DEPENDANT, dependantOf PARTNER.
- No absences from the UK.
- Income: 2023-24 £20,000; 2024-25 £20,000; 2025-26 £20,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

Principal (the person they are a dependant of):

- Born 1986-09-20 (aged 39 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2024-04-05, salary £55,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-04-06 to 2027-04-05, salary £55,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £55,000; 2022-23 £55,000; 2023-24 £55,000; 2024-25 £55,000; 2025-26 £55,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2028-03-09.

Decisive rules:

- `CL-SW-PARTNER-5Y` 5 continuous years as a Skilled Worker dependent partner, settling with the principal applicant — **FAIL**. The principal applicant can apply for settlement after 5 years from 2026-04-06; applying on the same day once the partner completes 5 years would not meet the HC 791 requirements (SW 39.1(a)). If the principal settles first while the partner holds permission as their dependent partner, the partner can apply from 2028-03-09 once their own 5 years are complete (SW 39.1(b), SW 42.1). Not yet completed by 2026-04-06. _(SRC-004 SW 39.1; SRC-004 SW 38.1–38.2; SRC-004 SW 42.1; SRC-004 SW 43.1; SRC-057 Qualifying period, Dependent Partners; SRC-790 5-year permission requirement: partners; SRC-024 E-LTRP.1.2; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2028-03-09: English at B2, which meets the B2 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2028-03-09: Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2023-04-06: expected to complete 10 years on 2033-04-06; the earliest projected application date for the residence requirement is 2033-03-09 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Only continuous dependent partner permission is counted, with the main applicant on any of these routes: Skilled Worker, Global Talent, Innovator Founder, Minister of Religion, International Sportsperson, Scale-up, Tier 1 (Entrepreneur, Investor or General) (SW 42.1, SRC-057). All of it is assumed to be as the same main applicant’s partner. Earlier Appendix FM permission as a spouse or partner counts too (SRC-790), assuming that this main applicant sponsored it: permission sponsored by a former partner does not count. Their record also has to show that they could sponsor it then: settled, or with protection status or permission as a stateless person (SRC-024 E-LTRP.1.2). Appendix Relationship with Partner (SW 39.3) is not checked.
- This assumes the principal applicant applies for settlement after 5 years from 2026-04-06 and is granted it while the partner holds permission as their dependent partner, before the partner applies (SW 39.1(b)).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2023-04-06, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2028-04-06; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2023-04-06: 3 full years by 2026-04-06. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Assessed for the projected application on 2028-04-06: Earnings reached £12,571 in 5 of the 7 tax years 2021-22 to 2027-28; 5 needed; earnings not provided for 2 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **FAIL**. The principal applicant is on the 5-year pathway, completed on 2026-04-06. The partner’s continuous qualifying period as a partner dependant starts on 2023-04-06 and reaches the same length on 2028-04-06. Not yet completed by 2026-04-06. _(SRC-001 p29; SRC-001 p30; SRC-001 p31)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £20,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The dependant’s date assumes the principal applicant can apply for settlement on 2026-04-06 under the 5-year pathway. If the principal applicant has yet to settle by the dependant’s projected application date, their earnings at that point must be reassessed and the qualifying period may be longer. The conditions for dependants where the principal applicant settles first have yet to be published (PD-063).
- The partner’s earnings requirement is the minimum earnings (£12,571 individually or £25,142 combined household earnings), not the principal applicant’s accelerated threshold (PD-056).
- A partner who joined later needs the length of the principal applicant’s pathway (5 years). Their consecutive partner-dependant permissions are treated as linked to the same principal (PD-057).
- This date is projected on the basis that residence continues from 2023-04-06, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P31-INDIVIDUAL-C

**Individual C: 14-year-old child dependant**

Application date: 2026-04-06.

- Born 2012-01-10 (aged 14 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2027-04-05 — role DEPENDANT, dependantOf PARENT.
- No absences from the UK.
- English: not provided. Life in the UK test: not provided.
- relationships: type PARENT, otherPartyStatus OTHER.

Principal (the person they are a dependant of):

- Born 1986-09-20 (aged 39 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2024-04-05, salary £55,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-04-06 to 2027-04-05, salary £55,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £55,000; 2022-23 £55,000; 2023-24 £55,000; 2024-25 £55,000; 2025-26 £55,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-04-06.

Decisive rules:

- `CL-SW-CHILD` Skilled Worker dependent child settling with the principal applicant — **PASS**. Under 18 on the date of application (CHI 1.1); settling with the principal applicant: they can apply together on 2026-04-06 (SW 39.1(a), SW 41A.1); the child has no residence requirement of their own. _(SRC-004 SW 39.1; SRC-004 SW 41A.1; SRC-018 CHI 1.1; SRC-018 CHI 1.2; SRC-018 CHI 1A.1; SRC-018 CHI 2.1)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the English requirement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The child is assumed not to be leading an independent life (CHI 1A.1).
- The child is assumed to have care and accommodation arrangements that comply with UK law (CHI 2.1).
- Only the Skilled Worker dependent child permission on the date of application is checked, assuming the child is the same principal applicant’s; the other parent must be granted settlement at the same time, already be settled or be a British citizen, unless the principal applicant has sole responsibility or similar (CHI 4.3, via SW 39.4); this tool does not check this.
- If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them (SW 39.1(a)); if they have already settled, enter their settlement date and route in the principal applicant’s details (SW 39.1(b)).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-04-06; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. A child dependant under 18 on the date of application is exempt from the government debt requirement. _(SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the English requirement. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-04-06: 5 full years by 2026-04-06. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the minimum earnings requirement. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **PASS**. A child under 18 settles with their parents (principal applicant’s 5-year pathway, completed on 2026-04-06); exempt from earnings, government debt, English and Life in the UK, with only the suitability and criminality requirements to meet. _(SRC-001 p29; SRC-001 p30; SRC-001 p31)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- The dependant’s pathway and date follow from the principal applicant’s Earned Settlement assessment on the same application date; see the principal applicant’s own result for their rules.
- Age “when the family becomes eligible for settlement” is taken on the date the principal applicant first completes their pathway (2026-04-06), not the actual application date (PD-060).
- Assessed against one principal applicant only, assuming the other parent settles at the same time or is the principal applicant’s accompanying partner (PD-061).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P31-INDIVIDUAL-D

**Individual D: 22-year-old child dependant**

Application date: 2026-04-06.

- Born 2004-01-10 (aged 22 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2027-04-05 — role DEPENDANT, dependantOf PARENT.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARENT, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

Principal (the person they are a dependant of):

- Born 1986-09-20 (aged 39 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2024-04-05, salary £55,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-04-06 to 2027-04-05, salary £55,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £55,000; 2022-23 £55,000; 2023-24 £55,000; 2024-25 £55,000; 2025-26 £55,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-04-06.

Decisive rules:

- `CL-SW-CHILD` Skilled Worker dependent child settling with the principal applicant — **PASS**. Aged 18 or over on the date of application, but currently holding dependent child permission (CHI 1.2(a)); settling with the principal applicant: they can apply together on 2026-04-06 (SW 39.1(a), SW 41A.1); the child has no residence requirement of their own. _(SRC-004 SW 39.1; SRC-004 SW 41A.1; SRC-018 CHI 1.1; SRC-018 CHI 1.2; SRC-018 CHI 1A.1; SRC-018 CHI 2.1)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B1 required for settlement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The child is assumed not to be leading an independent life (CHI 1A.1).
- Only the Skilled Worker dependent child permission on the date of application is checked, assuming the child is the same principal applicant’s; the other parent must be granted settlement at the same time, already be settled or be a British citizen, unless the principal applicant has sole responsibility or similar (CHI 4.3, via SW 39.4); this tool does not check this.
- If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them (SW 39.1(a)); if they have already settled, enter their settlement date and route in the principal applicant’s details (SW 39.1(b)).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-04-06; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-04-06: 5 full years by 2026-04-06. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. An adult child retaining child-dependant status settles with the family and does not need to meet the individual earnings requirement. _(SRC-001 p29)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **PASS**. Aged 18 to 24 and retaining child-dependant status, so settles with the family (principal applicant’s 5-year pathway, completed on 2026-04-06); the adult mandatory requirements apply (criminality, government debt, B2 English, Life in the UK), but not individual earnings. _(SRC-001 p29; SRC-001 p30; SRC-001 p31)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Current permission as a parent’s dependant is treated as retaining child-dependant status; the response does not say how this is determined (PD-059).
- The dependant’s pathway and date follow from the principal applicant’s Earned Settlement assessment on the same application date; see the principal applicant’s own result for their rules.
- Age “when the family becomes eligible for settlement” is taken on the date the principal applicant first completes their pathway (2026-04-06), not the actual application date (PD-060).
- Assessed against one principal applicant only, assuming the other parent settles at the same time or is the principal applicant’s accompanying partner (PD-061).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P31-INDIVIDUAL-E

**Individual E: child dependant aged 25**

Application date: 2026-04-06.

- Born 2001-01-10 (aged 25 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2027-04-05 — role DEPENDANT, dependantOf PARENT.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARENT, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

Principal (the person they are a dependant of):

- Born 1986-09-20 (aged 39 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2021-04-06 to 2024-04-05, salary £30,000 — role MAIN, socCode 2136.
- Permission: SKILLED_WORKER from 2024-04-06 to 2027-04-05, salary £30,000 — role MAIN, socCode 2136.
- No absences from the UK.
- Income: 2021-22 £30,000; 2022-23 £30,000; 2023-24 £30,000; 2024-25 £30,000; 2025-26 £30,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2031-03-09.

Decisive rules:

- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2031-03-09: English at B2, which meets the B2 required for settlement (LR 13.1(b)). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2031-03-09: Passed the Life in the UK test (LR 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-04-06: expected to complete 10 years on 2031-04-06; the earliest projected application date for the residence requirement is 2031-03-09 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3; SRC-001 p23; SRC-001 p41–p44; SRC-003 cols 1423–1424)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The child is assumed not to be leading an independent life (CHI 1A.1).
- Only the Skilled Worker dependent child permission on the date of application is checked, assuming the child is the same principal applicant’s; the other parent must be granted settlement at the same time, already be settled or be a British citizen, unless the principal applicant has sole responsibility or similar (CHI 4.3, via SW 39.4); this tool does not check this.
- This assumes the principal applicant applies for settlement under Long Residence from 2031-03-09 and is granted it while they still hold Skilled Worker permission and the child holds permission as their dependent child, before the child applies (SW 39.1(b)).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because 10 years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).
- This date is projected on the basis that residence continues from 2021-04-06, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **FAIL**. Aged 30 when the family becomes eligible for settlement on 2031-04-06 (25 or over), so cannot settle with the family as a dependant; they must independently meet every mandatory and qualifying requirement of a settlement pathway, or switch to an immigration route of their own. _(SRC-001 p29; SRC-001 p30; SRC-001 p31; SRC-813 Appendix 4, Recommendation 8 Response, p16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Current permission as a parent’s dependant is treated as retaining child-dependant status; the response does not say how this is determined (PD-059).
- The dependant’s pathway and date follow from the principal applicant’s Earned Settlement assessment on the same application date; see the principal applicant’s own result for their rules.
- Age “when the family becomes eligible for settlement” is taken on the date the principal applicant first completes their pathway (2031-04-06), not the actual application date (PD-060).
- Assessed against one principal applicant only, assuming the other parent settles at the same time or is the principal applicant’s accompanying partner (PD-061).
- From 25, a young adult is normally expected to qualify independently or move onto a route of their own. Page 30 of the government response to the consultation (CP 1707) and the government response to Recommendation 8 of the Home Affairs Committee report (HC 801) also refer to appropriate safeguards where circumstances make this unreasonable, including for disabled young adults; their scope and conditions have not been published. Without a declared health exemption the general rule is applied, and the questionnaire does not collect other such circumstances (PD-651).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P40-INDIVIDUAL-A

**Individual A: UK Resettlement Scheme refugee**

Application date: 2032-06-01.

- Born 1990-03-12 (aged 42 on the application date), nationality SYR.
- Permission: SAFE_AND_LEGAL from 2027-06-01 to 2032-06-30 — role MAIN, resettlementScheme UK_RESETTLEMENT_SCHEME.
- No absences from the UK.
- English: cefrLevel A2. Life in the UK test: not provided.
- benefits: benefitType UNIVERSAL_CREDIT, from 2028-01-01, to 2028-12-31.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2032-06-01.

Decisive rules:

- `CL-PROTECTION-RESIDENCE-5Y` 5 continuous years with refugee status or humanitarian protection — **PASS**. Continuously in the UK with refugee status or humanitarian protection since 2027-06-01: 5 years completed (STP 3.1). _(SRC-023 STP 1.3; SRC-023 STP 3.1)_
- `CL-PROTECTION-STATUS` Protection status not revoked or renounced — **PASS**. No revocation or renunciation declared, so refugee status or humanitarian protection is taken as still held (STP 4.1). _(SRC-023 STP 4.1; SRC-023 STP 4.2; SRC-023 STP 5.2)_

Failing or unknown checks:

- `CL-KOL` Pass the Life in the UK test — **UNKNOWN**. You haven’t indicated whether you passed the Life in the UK test (Appendix Settlement Protection sets no Life in the UK requirement; this applies only to the 10-year Long Residence pathway, PD-072). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-ENGLISH`, `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- STP 1.3 lists the permission by the date of the asylum application: refugee or humanitarian protection permission for applications before 2022-06-28, and refugee permission to stay for later ones. This tool does not tell refugee status and humanitarian protection apart, and assumes you hold a listed permission. Humanitarian protection following an asylum application made on or after 2022-06-28 is not listed in STP 1.3(b) (PD-073).
- A safe return review is carried out when the settlement application is considered (STP 4.2), checking whether personal circumstances or country conditions have changed so that protection could be revoked or not renewed; its outcome cannot be predicted.
- If the settlement requirements are not met but the person is still entitled to refugee status or humanitarian protection, a further period of at least 30 months of protection permission is granted (STP 5.2).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2032-06-01; route group PROTECTION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at A2, which meets A2. Refugees admitted through the UK Resettlement Scheme need A2 only (p37, p39). _(SRC-001 p21; SRC-001 p37; SRC-001 p39; SRC-001 p47)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Refugees admitted through the UK Resettlement Scheme are exempt from the Life in the UK test until a version suitable for A2 English is available (p21 note 8, p39). _(SRC-001 p21; SRC-001 p39)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Safe and Legal, is in the Protection group and counts towards settlement under the refugee pathways (Table 2); time on protection routes cannot be combined with time on work or family routes (p25). _(SRC-001 p25; SRC-001 p47; SRC-001 p48)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2027-06-01: 5 full years by 2032-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-PROTECTION-PATHWAY` Refugee settlement pathway and qualifying period — **PASS**. Admitted through the UK Resettlement Scheme, a designated Safe and Legal Route: the 5-year pathway (p37, p47). _(SRC-001 p37; SRC-001 p47)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Many details of the refugee settlement pathways (when the routes start, how existing time counts, public funds and repayment, Article 31) will be set out before implementation. This result only helps to understand the announced policy; for your own case, please seek advice from a regulated immigration adviser.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- This exemption may change once an A2 version of the Life in the UK test is available; no date has been given (PD-021).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P40-INDIVIDUAL-B

**Individual B: Core Protection, then work**

Application date: 2030-01-01.

- Born 1995-05-01 (aged 34 on the application date), nationality SDN.
- Permission: CORE_PROTECTION from 2027-03-01 to 2028-02-29 — role MAIN.
- Permission: PROTECTION_WORK_AND_STUDY from 2028-03-01 to 2033-02-28 — role MAIN, sustainedActivity WORK.
- Permission: PROTECTION_WORK_AND_STUDY from 2033-03-01 to 2038-08-31 — role MAIN, sustainedActivity WORK.
- No absences from the UK.
- Income: 2027-28 £20,000; 2028-29 £20,000; 2029-30 £20,000; 2030-31 £20,000; 2031-32 £20,000; 2032-33 £20,000; 2033-34 £20,000; 2034-35 £20,000; 2035-36 £20,000; 2036-37 £20,000; 2037-38 £20,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.
- asylumSupportRepayment: REPAID.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2032-03-01.

Decisive rules:

- `CL-PROTECTION-RESIDENCE-5Y` 5 continuous years with refugee status or humanitarian protection — **FAIL**. Continuously in the UK with refugee status or humanitarian protection since 2027-03-01: 2 full years by 2030-01-01; 5 years are completed on 2032-03-01 (STP 3.1). _(SRC-023 STP 1.3; SRC-023 STP 3.1)_
- `CL-PROTECTION-STATUS` Protection status not revoked or renounced — **PASS**. No revocation or renunciation declared, so refugee status or humanitarian protection is taken as still held (STP 4.1). _(SRC-023 STP 4.1; SRC-023 STP 4.2; SRC-023 STP 5.2)_

Failing or unknown checks:

- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2027-03-01: expected to complete 10 years on 2037-03-01; the earliest projected application date for the residence requirement is 2037-02-01 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- STP 1.3 lists the permission by the date of the asylum application: refugee or humanitarian protection permission for applications before 2022-06-28, and refugee permission to stay for later ones. This tool does not tell refugee status and humanitarian protection apart, and assumes you hold a listed permission. Humanitarian protection following an asylum application made on or after 2022-06-28 is not listed in STP 1.3(b) (PD-073).
- A safe return review is carried out when the settlement application is considered (STP 4.2), checking whether personal circumstances or country conditions have changed so that protection could be revoked or not renewed; its outcome cannot be predicted.
- If the settlement requirements are not met but the person is still entitled to refugee status or humanitarian protection, a further period of at least 30 months of protection permission is granted (STP 5.2).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2027-03-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2038-03-01; route group PROTECTION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Protection Work and Study, is in the Protection group and counts towards settlement under the refugee pathways (Table 2); time on protection routes cannot be combined with time on work or family routes (p25). _(SRC-001 p25; SRC-001 p47; SRC-001 p48)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2028-03-01: 1 full year by 2030-01-01. Earlier time on Core Protection does not count towards the qualifying period of the current protection route; the count restarts from the move on 2028-03-01 (p38; p40 Individual B). Not enough residence yet for the 10-year pathway; 10 years are completed on 2038-03-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-PROTECTION-PATHWAY` Refugee settlement pathway and qualifying period — **PASS**. Protection Work and Study: the 10-year pathway, counted from the move onto this route; earlier time on Core Protection does not count (p38, p47). _(SRC-001 p38; SRC-001 p40; SRC-001 p47)_
- `ES-PROTECTION-CONTRIBUTION` Sustained contribution on Protection Work and Study — **PASS**. Assessed for the projected application on 2038-03-01: 9 of 9 complete tax years with earnings of at least £12,571 (2028-29, 2029-30, 2030-31, 2031-32, 2032-33, 2033-34, 2034-35, 2035-36, 2036-37); 3 are needed (p38, p47). Complete tax years from 2028-03-01 count (the tax year containing that date does not, as its earnings cannot be split at the move), up to the tax year before the application date. _(SRC-001 p38; SRC-001 p47)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Declared that asylum support has been repaid in full (p39). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Many details of the refugee settlement pathways (when the routes start, how existing time counts, public funds and repayment, Article 31) will be set out before implementation. This result only helps to understand the announced policy; for your own case, please seek advice from a regulated immigration adviser.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Core Protection and Protection Work and Study have not been introduced and their start dates are not set (PD-034); this tool counts from the dates of the permissions entered. Whether and how refugee time before their introduction counts is inconsistent in the response and the details are still to be set out (PD-029, PD-043).
- The response leaves the window for the 3 qualifying years open. The estimate counts any 3 tax years in the qualifying period on Protection Work and Study (PD-030).
- The details of refugees’ repayment obligations and safeguards are to be set out before implementation (PD-031); repayment follows what you declared.
- This date is projected on the basis that residence continues from 2028-03-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P40-INDIVIDUAL-C

**Individual C: illegal entry, then work**

Application date: 2030-01-01.

- Born 1995-05-01 (aged 34 on the application date), nationality SDN.
- Permission: CORE_PROTECTION from 2027-03-01 to 2028-02-29 — role MAIN.
- Permission: PROTECTION_WORK_AND_STUDY from 2028-03-01 to 2033-02-28 — role MAIN, sustainedActivity WORK.
- Permission: PROTECTION_WORK_AND_STUDY from 2033-03-01 to 2038-08-31 — role MAIN, sustainedActivity WORK.
- No absences from the UK.
- Income: 2027-28 £20,000; 2028-29 £20,000; 2029-30 £20,000; 2030-31 £20,000; 2031-32 £20,000; 2032-33 £20,000; 2033-34 £20,000; 2034-35 £20,000; 2035-36 £20,000; 2036-37 £20,000; 2037-38 £20,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- immigrationBreaches: type ILLEGAL_ENTRY, date 2026-08-10.
- governmentDebt: outstanding false.
- asylumSupportRepayment: REPAID.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2032-03-01.

Decisive rules:

- `CL-PROTECTION-RESIDENCE-5Y` 5 continuous years with refugee status or humanitarian protection — **FAIL**. Continuously in the UK with refugee status or humanitarian protection since 2027-03-01: 2 full years by 2030-01-01; 5 years are completed on 2032-03-01 (STP 3.1). _(SRC-023 STP 1.3; SRC-023 STP 3.1)_
- `CL-PROTECTION-STATUS` Protection status not revoked or renounced — **PASS**. No revocation or renunciation declared, so refugee status or humanitarian protection is taken as still held (STP 4.1). _(SRC-023 STP 4.1; SRC-023 STP 4.2; SRC-023 STP 5.2)_

Failing or unknown checks:

- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2027-03-01: expected to complete 10 years on 2037-03-01; the earliest projected application date for the residence requirement is 2037-02-01 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- STP 1.3 lists the permission by the date of the asylum application: refugee or humanitarian protection permission for applications before 2022-06-28, and refugee permission to stay for later ones. This tool does not tell refugee status and humanitarian protection apart, and assumes you hold a listed permission. Humanitarian protection following an asylum application made on or after 2022-06-28 is not listed in STP 1.3(b) (PD-073).
- A safe return review is carried out when the settlement application is considered (STP 4.2), checking whether personal circumstances or country conditions have changed so that protection could be revoked or not renewed; its outcome cannot be predicted.
- If the settlement requirements are not met but the person is still entitled to refugee status or humanitarian protection, a further period of at least 30 months of protection permission is granted (STP 5.2).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2027-03-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 20 years; earliest date 2048-03-01; route group PROTECTION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Protection Work and Study, is in the Protection group and counts towards settlement under the refugee pathways (Table 2); time on protection routes cannot be combined with time on work or family routes (p25). _(SRC-001 p25; SRC-001 p47; SRC-001 p48)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2028-03-01: 1 full year by 2030-01-01. Earlier time on Core Protection does not count towards the qualifying period of the current protection route; the count restarts from the move on 2028-03-01 (p38; p40 Individual B). Not enough residence yet for the 20-year pathway; 20 years are completed on 2048-03-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. On a protection route illegal entry as an adult adds 10 years under Table 2 (see the refugee settlement pathway) and is not counted here. _(SRC-001 p13)_
- `ES-PROTECTION-PATHWAY` Refugee settlement pathway and qualifying period — **PASS**. Protection Work and Study: the 10-year pathway, counted from the move onto this route; earlier time on Core Protection does not count (p38, p47). Illegal entry as an adult (2026-08-10): under Table 2’s “Protection Work and Study following illegal entry” row an extra 10 years apply, 20 years in all (p38, p48); they do not apply where Article 31 protects the person (not declared). _(SRC-001 p38; SRC-001 p40; SRC-001 p47; SRC-001 p48)_
- `ES-PROTECTION-CONTRIBUTION` Sustained contribution on Protection Work and Study — **PASS**. Assessed for the projected application on 2048-03-01: 19 of 19 complete tax years with earnings of at least £12,571 (2028-29, 2029-30, 2030-31, 2031-32, 2032-33, 2033-34, 2034-35, 2035-36, 2036-37, 2037-38, 2038-39, 2039-40, 2040-41, 2041-42, 2042-43, 2043-44, 2044-45, 2045-46, 2046-47); 3 are needed (p38, p47). Complete tax years from 2028-03-01 count (the tax year containing that date does not, as its earnings cannot be split at the move), up to the tax year before the application date. _(SRC-001 p38; SRC-001 p47)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Declared that asylum support has been repaid in full (p39). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Many details of the refugee settlement pathways (when the routes start, how existing time counts, public funds and repayment, Article 31) will be set out before implementation. This result only helps to understand the announced policy; for your own case, please seek advice from a regulated immigration adviser.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Core Protection and Protection Work and Study have not been introduced and their start dates are not set (PD-034); this tool counts from the dates of the permissions entered. Whether and how refugee time before their introduction counts is inconsistent in the response and the details are still to be set out (PD-029, PD-043).
- The response leaves the window for the 3 qualifying years open. The estimate counts any 3 tax years in the qualifying period on Protection Work and Study (PD-030).
- The details of refugees’ repayment obligations and safeguards are to be set out before implementation (PD-031); repayment follows what you declared.
- This date is projected on the basis that residence continues from 2028-03-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P40-INDIVIDUAL-D

**Individual D: illegal entry, stays on Core Protection**

Application date: 2030-01-01.

- Born 1995-05-01 (aged 34 on the application date), nationality SDN.
- Permission: CORE_PROTECTION from 2027-03-01 to 2032-02-29 — role MAIN.
- No absences from the UK.
- Income: 2027-28 £20,000; 2028-29 £20,000; 2029-30 £20,000; 2030-31 £20,000; 2031-32 £20,000; 2032-33 £20,000; 2033-34 £20,000; 2034-35 £20,000; 2035-36 £20,000; 2036-37 £20,000; 2037-38 £20,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- immigrationBreaches: type ILLEGAL_ENTRY, date 2026-08-10.
- governmentDebt: outstanding false.
- asylumSupportRepayment: REPAID.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2032-03-01.

Decisive rules:

- `CL-PROTECTION-RESIDENCE-5Y` 5 continuous years with refugee status or humanitarian protection — **FAIL**. Continuously in the UK with refugee status or humanitarian protection since 2027-03-01: 2 full years by 2030-01-01; 5 years are completed on 2032-03-01 (STP 3.1). _(SRC-023 STP 1.3; SRC-023 STP 3.1)_
- `CL-PROTECTION-STATUS` Protection status not revoked or renounced — **PASS**. No revocation or renunciation declared, so refugee status or humanitarian protection is taken as still held (STP 4.1). _(SRC-023 STP 4.1; SRC-023 STP 4.2; SRC-023 STP 5.2)_

Failing or unknown checks:

- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2027-03-01: expected to complete 10 years on 2037-03-01; the earliest projected application date for the residence requirement is 2037-02-01 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- STP 1.3 lists the permission by the date of the asylum application: refugee or humanitarian protection permission for applications before 2022-06-28, and refugee permission to stay for later ones. This tool does not tell refugee status and humanitarian protection apart, and assumes you hold a listed permission. Humanitarian protection following an asylum application made on or after 2022-06-28 is not listed in STP 1.3(b) (PD-073).
- A safe return review is carried out when the settlement application is considered (STP 4.2), checking whether personal circumstances or country conditions have changed so that protection could be revoked or not renewed; its outcome cannot be predicted.
- If the settlement requirements are not met but the person is still entitled to refugee status or humanitarian protection, a further period of at least 30 months of protection permission is granted (STP 5.2).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2027-03-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 30 years; earliest date 2057-03-01; route group PROTECTION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Core Protection, is in the Protection group and counts towards settlement under the refugee pathways (Table 2); time on protection routes cannot be combined with time on work or family routes (p25). _(SRC-001 p25; SRC-001 p47; SRC-001 p48)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2027-03-01: 2 full years by 2030-01-01. Not enough residence yet for the 30-year pathway; 30 years are completed on 2057-03-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-PROTECTION-PATHWAY` Refugee settlement pathway and qualifying period — **PASS**. Core Protection: the 20-year pathway (p38, p47). Moving into sustained work, education or training and onto Protection Work and Study gives a 10-year pathway counted from the move (p38). Illegal entry as an adult (2026-08-10): under Table 2’s “Core Protection following illegal entry” row an extra 10 years apply, 30 years in all (p38, p48); they do not apply where Article 31 protects the person (not declared). _(SRC-001 p38; SRC-001 p40; SRC-001 p47; SRC-001 p48)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Declared that asylum support has been repaid in full (p39). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Many details of the refugee settlement pathways (when the routes start, how existing time counts, public funds and repayment, Article 31) will be set out before implementation. This result only helps to understand the announced policy; for your own case, please seek advice from a regulated immigration adviser.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Core Protection and Protection Work and Study have not been introduced and their start dates are not set (PD-034); this tool counts from the dates of the permissions entered. Whether and how refugee time before their introduction counts is inconsistent in the response and the details are still to be set out (PD-029, PD-043).
- The details of refugees’ repayment obligations and safeguards are to be set out before implementation (PD-031); repayment follows what you declared.
- This date is projected on the basis that residence continues from 2027-03-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P45-INDIVIDUAL-A

**Individual A: existing care worker meeting the requirements**

Application date: 2028-04-06.

- Born 1988-04-12 (aged 39 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2023-04-06 to 2026-04-05, salary £30,000 — role MAIN, socCode 6135.
- Permission: SKILLED_WORKER from 2026-04-06 to 2029-04-05, salary £30,000 — role MAIN, socCode 6135.
- No absences from the UK.
- Income: 2023-24 £30,000; 2024-25 £30,000; 2025-26 £30,000; 2026-27 £30,000; 2027-28 £30,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **UNKNOWN**. row A, care worker under the transitional arrangement (SW 21.2(b)(i)): salary of £30,000 meets the general salary of £25,000, going rate (Table 2aa) £25,000, whether earnings from the sponsor in the 12 months to 2028-04-06 (if self-employed, in the last full financial year before that date) reach £25,000 is to be confirmed, after any adjustment that applies (SW 23A.5–23A.7). _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **UNKNOWN**. The 5-year qualifying period completes on 2028-04-06, and the permission held on 2027-01-27 expires on 2029-04-05, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2028-04-06 is in time; whether a Skilled Worker settlement application made on or after 2027-01-27 has been refused is to be confirmed (SW 19.2(e)(i)). _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2023-04-06: expected to complete 10 years on 2033-04-06; the earliest projected application date for the residence requirement is 2033-03-09 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **UNKNOWN**. Current salary is £30,000. Check the occupation code, most recent sponsorship and transitional eligibility to determine the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2023-04-06: expected to complete 10 years on 2033-04-06; the earliest projected application date for the residence requirement is 2033-03-09 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- For applications from 2027-01-27 on rows A and B of SW 23A.3, the 5-year period counts only Skilled Worker permission as a main applicant in the jobs those rows require (SW 21.2–21.3); time on other routes or in other jobs does not count.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- For a care worker, Table 2aa is used for a Health and Care ASHE salary job (SW 4.2(b)(i)), assuming the sponsorship, employment or service arrangements meet SW A1.1(a)–(m).
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- ISL status for the most recent permission is unconfirmed. Check the CoS issue date, job and UK nation, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, SRC-060 APP ISL1, SRC-816 APP ISL1–ISL2, SRC-019).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2028-04-06; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2023-04-06: 5 full years by 2028-04-06. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **PASS**. Entered the care worker route on 2023-04-06, before the cut-off of 2025-05-12, with a salary of £30,000 that reaches £25,000: the 5-year qualifying period is retained. The strengthened minimum requirements, such as criminality and B2 English, still apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_

Failing or unknown checks:

- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Other pathways not taken: `ES-EARNINGS-3Y`, `ES-EARNINGS-5Y`, `ES-BRITISH-CONNECTION`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- The response does not say how to choose when someone qualifies for both a transitional arrangement and a standard pathway; this result takes the shortest pathway whose conditions are met. The applicant may be able to choose a more favourable arrangement and should seek regulated advice.
- Continuous Skilled Worker permission since 2023-04-06, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The cut-off is the Immigration White Paper publication date, 2025-05-12 (PD-035). Under HC 791 SW 21.2(a)–(b)(i), the current job is a care worker (SOC 2020 6135 / 6136), the continuous Skilled Worker permission before it is as a care worker or in Table 3 / 3a health and education jobs, and it includes a grant applied for before the cut-off.
- The transitional arrangements also require the sponsorship and employment requirements to be met (p42); this tool does not check them.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P45-INDIVIDUAL-B

**Individual B: existing care worker not meeting the requirements**

Application date: 2028-04-06.

- Born 1988-04-12 (aged 39 on the application date), nationality IND.
- Permission: SKILLED_WORKER from 2023-04-06 to 2026-04-05, salary £20,000 — role MAIN, socCode 6135.
- Permission: SKILLED_WORKER from 2026-04-06 to 2029-04-05, salary £20,000 — role MAIN, socCode 6135.
- No absences from the UK.
- Income: 2023-24 £20,000; 2024-25 £20,000; 2025-26 £20,000; 2026-27 £20,000; 2027-28 £20,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2033-03-09.

Decisive rules:

- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2033-03-09: English at B2, which meets the B2 required for settlement (LR 13.1(b)). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2033-03-09: Passed the Life in the UK test (LR 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2023-04-06: expected to complete 10 years on 2033-04-06; the earliest projected application date for the residence requirement is 2033-03-09 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3; SRC-001 p23; SRC-001 p41–p44; SRC-003 cols 1423–1424)_

Failing or unknown checks:

- `CL-SW-FIVE-YEAR` Basis and salary for Skilled Worker settlement after 5 years (HC 791) — **FAIL**. row A, care worker under the transitional arrangement (SW 21.2(b)(i)): salary of £20,000 is below the general salary of £25,000, below the going rate (Table 2aa) £25,000, whether earnings from the sponsor in the 12 months to 2028-04-06 (if self-employed, in the last full financial year before that date) reach £25,000 is to be confirmed, after any adjustment that applies (SW 23A.5–23A.7). _(SRC-814 APP SW11, SW 21.1–21.4, pp16–17; SRC-814 APP SW12, SW 23A.1–23A.7, pp17–19; SRC-814 Implementation, p6; SRC-815 §5.3–5.10, p3; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Tables 3 and 3a)_
- `CL-SW-ONE-OFF` One-off opportunity for Skilled Worker settlement after 5 years (HC 791) — **UNKNOWN**. The 5-year qualifying period completes on 2028-04-06, and the permission held on 2027-01-27 expires on 2029-04-05, the last day to apply (SW 19.2(e)(ii)(2)–(3)); the application on 2028-04-06 is in time; whether a Skilled Worker settlement application made on or after 2027-01-27 has been refused is to be confirmed (SW 19.2(e)(i)). _(SRC-814 APP SW10, SW 19.2(e)–(f), pp15–16; SRC-814 APP SW11, SW 21.3, p16; SRC-814 Implementation, p6; SRC-815 §5.11–5.13, pp3–4)_
- `CL-SW-RESIDENCE-10Y` 10 years of continuous qualifying residence for Skilled Worker settlement (HC 791) — **FAIL**. Continuous permission counting towards Skilled Worker settlement (SW 21.4) since 2023-04-06: expected to complete 10 years on 2033-04-06; the earliest projected application date for the residence requirement is 2033-03-09 under CR 1.1. _(SRC-814 APP SW11, SW 21.1(b), SW 21.4, pp16–17; SRC-814 APP SW13, SW 24.1 heading, p19; SRC-814 Implementation, p6; SRC-004 SW 22.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **FAIL**. The current salary of £20,000 is below the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_
- `CL-SW-GOING-RATE` Skilled Worker settlement salary (going rate) — **FAIL**. The going rate for SOC 6135 (row C, Table 2aa: £25,000; row D, Table 2aa: £25,000); the current salary of £20,000 is below it. _(SRC-004 SW 24.3; SRC-004 SW 6.1–6.1A, SW 11.1–11.3; SRC-004 SW 14.4; SRC-017 Tables 1, 1a, 2, 2aa, 2a, 2b; SOC 2020 rows; Going rate columns; SRC-017 Table 3, going rate column; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- For applications from 2027-01-27 on rows A and B of SW 23A.3, the 5-year period counts only Skilled Worker permission as a main applicant in the jobs those rows require (SW 21.2–21.3); time on other routes or in other jobs does not count.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- For a care worker, Table 2aa is used for a Health and Care ASHE salary job (SW 4.2(b)(i)), assuming the sponsorship, employment or service arrangements meet SW A1.1(a)–(m).
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because 10 years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).
- This date is projected on the basis that residence continues from 2023-04-06, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2033-04-06; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2023-04-06: 5 full years by 2028-04-06. Not enough residence yet for the 10-year pathway; 10 years are completed on 2033-04-06. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Assessed for the projected application on 2033-04-06: Earnings reached £12,571 in 7 of the 7 tax years 2026-27 to 2032-33; 5 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2024-25 to 2027-28; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **FAIL**. Earnings reached £50,271 in 0 of the 5 tax years 2023-24 to 2027-28; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. Salary of £20,000 is below the £25,000 required, so settlement on this basis is unavailable after 5 years. A further 5-year Health and Care visa can be applied for once, only for genuine work in the sector, before applying again for settlement (p43; p45 Individual B). _(SRC-001 p42–p43, Care workers; p45, Individual B)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Continuous Skilled Worker permission since 2023-04-06, before 2024-04-04, so in the “pre-April 2024 cohort”: permission can be extended under the existing salary requirements until 2035 (p44; exact dates not set, PD-040). This tool calculates the settlement pathway under the standard pathways.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2027-28: £20,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The cut-off is the Immigration White Paper publication date, 2025-05-12 (PD-035). Under HC 791 SW 21.2(a)–(b)(i), the current job is a care worker (SOC 2020 6135 / 6136), the continuous Skilled Worker permission before it is as a care worker or in Table 3 / 3a health and education jobs, and it includes a grant applied for before the cut-off.
- This date is projected on the basis that residence continues from 2023-04-06, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## ES-OFFICIAL-P45-INDIVIDUAL-C

**Individual C: care worker switching after the transitional cutoff**

Application date: 2035-06-06.

- Born 1988-04-12 (aged 47 on the application date), nationality IND.
- Permission: GRADUATE from 2024-06-06 to 2025-06-05 — role MAIN.
- Permission: SKILLED_WORKER from 2025-06-06 to 2028-06-05, salary £30,000 — role MAIN, socCode 6135.
- Permission: SKILLED_WORKER from 2028-06-06 to 2031-06-05, salary £30,000 — role MAIN, socCode 6135.
- Permission: SKILLED_WORKER from 2031-06-06 to 2034-06-05, salary £30,000 — role MAIN, socCode 6135.
- Permission: SKILLED_WORKER from 2034-06-06 to 2037-06-05, salary £30,000 — role MAIN, socCode 6135.
- No absences from the UK.
- Income: 2028-29 £30,000; 2029-30 £30,000; 2030-31 £30,000; 2031-32 £30,000; 2032-33 £30,000; 2033-34 £30,000; 2034-35 £30,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2035-06-06.

Decisive rules:

- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B2 required for settlement (LR 13.1(b)). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (LR 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **PASS**. Continuous lawful residence since 2024-06-06: 10 years completed. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3; SRC-001 p23; SRC-001 p41–p44; SRC-003 cols 1423–1424)_

Failing or unknown checks:

- `CL-SW-SALARY` Skilled Worker settlement salary (general salary) — **UNKNOWN**. Current salary is £30,000. Check the occupation code, most recent sponsorship and transitional eligibility to determine the general salary threshold under SW 24.3 (row C: £31,300; row D: £25,000). _(SRC-004 SW 24.2; SRC-004 SW 24.3; SRC-004 SW 4.2(b); SRC-004 SW 11.1–11.3; SRC-004 SW A1.1; SRC-017 Table 3; SRC-019 Unnumbered introductory paragraph; occupation table; SOC 2020 rows)_

Other pathways not taken: `CL-SW-FIVE-YEAR`, `CL-SW-ONE-OFF`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in SW 21.4: Skilled Worker, Global Talent, Innovator Founder, T2 Minister of Religion, International Sportsperson, Representative of an Overseas Business, Tier 1 (other than Graduate Entrepreneur) and Scale-up. Time awaiting a decision under SW 21.4(i) is not modelled.
- For applications from 2027-01-27, the 5-year qualifying period applies only in the cases in SW 23A.3, and 10 years otherwise (SW 21.1). The sponsor requirements in SW 23A.1–23A.2 are not checked; the going rate is compared as the full annual salary for a 37.5-hour week.
- The deadline is not extended by any overstaying disregarded under Part Suitability (SW 19.2(f)).
- Applications from 2027-01-27 to which SW 23A.3 does not apply need 10 years (SW 21.1(b)), with salary under SW 24.3. HC 791 states the routes that make up the continuous period only for rows C and D of SW 23A.3 (SW 21.4), not for the 10-year period; the SW 21.4 routes are used here (PD-652).
- The CoS date for the latest grant is blank, and it started on 2034-06-06, on or after HC 791 deleted the list (2027-01-01). It may have been made on a CoS issued before the deletion, under the list then in force (SRC-019), or under HC 791 SW 11.1–11.2; the start alone cannot settle which, so its ISL status is to be confirmed. Add the CoS date, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, SRC-019, SRC-814 APP SW9, APP SW14–SW15).
- SOC 6135 is on the Health and Care ASHE list. The sponsorship, employment or service arrangements are assumed to meet SW A1.1(a)–(m).
- For applications from 2027-01-27, SW 24.3 applies to settlement after 10 years only (SRC-814 APP SW13); SW 23A.3 sets the salary for 5 years.
- The going rate is compared as the full annual salary for a 37.5-hour week, not pro-rated for actual hours (SW 14.4; SRC-017 Table 1 introduction).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because 10 years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2035-06-06; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Skilled Worker, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2025-06-06: 10 full years by 2035-06-06. The earlier time on Graduate does not count towards settlement; this tool assumes that time on a non-counting route also breaks continuous residence, rather than only being deducted from the qualifying period (PD-053). _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **PASS**. Earnings reached £12,571 in 7 of the 7 tax years 2028-29 to 2034-35; 5 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Other pathways not taken: `ES-EARNINGS-3Y`, `ES-EARNINGS-5Y`, `ES-BRITISH-CONNECTION`, `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- The earlier time on Graduate does not count towards settlement; this tool assumes that time on a non-counting route also breaks continuous residence, rather than only being deducted from the qualifying period (PD-053).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- The cut-off is the Immigration White Paper publication date, 2025-05-12 (PD-035). Under HC 791 SW 21.2(a)–(b)(i), the current job is a care worker (SOC 2020 6135 / 6136), the continuous Skilled Worker permission before it is as a care worker or in Table 3 / 3a health and education jobs, and it includes a grant applied for before the cut-off.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-HKBNO-FIVE-YEARS

**Hong Kong BN(O) Status Holder: 5 years completed on the day**

Application date: 2026-02-01.

- Born 1985-06-20 (aged 40 on the application date), nationality HKG.
- Permission: HONG_KONG_BNO from 2021-02-01 to 2026-01-31 — role MAIN.
- Permission: HONG_KONG_BNO from 2026-02-01 to 2028-07-31 — role MAIN.
- No absences from the UK.
- English: cefrLevel B1. Life in the UK test: passed true.
- governmentDebt: outstanding false.

**Short circuit — OUTSIDE_FRAMEWORK:** The current route is outside the Earned Settlement framework and keeps the existing settlement arrangements for that group (SRC-001 p25–p26). BN(O) has no earnings or other contribution requirements; settlement can be applied for after 5 years of continuous residence in the UK (SRC-863). Settlement English is expected to rise to B2 from March 2028 and stays at B1 until then (SRC-862). The new criminality requirement will also apply, from a date not yet given (SRC-864). Existing exemptions are kept.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-02-01.

Decisive rules:

- `CL-HKBNO-RESIDENCE-5Y` 5 years of continuous residence for Hong Kong BN(O) settlement — **PASS**. Continuous Hong Kong BN(O) permission since 2021-02-01: 5 years completed (HK 62.1(b)). _(SRC-020 HK 57.1; SRC-020 HK 62.1; SRC-020 HK 63.1; SRC-861 p54–p55; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B1, which meets the B1 required for settlement (Appendix Hong Kong BN(O) HK 60.1; the B2 introduced by HC 1691 does not cover this Appendix, EM 5.60). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (HK 61.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **REQUIRES_REGULATED_REVIEW**.

Failing or unknown checks:

- `ES-ROUTE-GROUP` Current route counts towards settlement — **UNKNOWN**. The current route, Hong Kong BN(O), is outside the Earned Settlement framework and keeps the existing settlement arrangements for that group. BN(O) has no earnings or other contribution requirements; settlement can be applied for after 5 years of continuous residence in the UK (SRC-863). Settlement English is expected to rise to B2 from March 2028 and stays at B1 until then (SRC-862). The new criminality requirement will also apply, from a date not yet given (SRC-864). Existing exemptions are kept. _(SRC-001 p25; SRC-863 45761, Answer ¶1; SRC-863 50506, Answer ¶1–2; SRC-862 52172, Answer ¶1–2; SRC-864 42557, Answer ¶1–3)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **UNKNOWN**. BN(O) is outside the Earned Settlement framework and still leads to settlement after 5 years of continuous residence (SRC-863); the current law column shows how the period is counted and when it is complete. _(SRC-863 45761, Answer ¶1; SRC-863 50506, Answer ¶1)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-GLOBAL-TALENT-THREE-YEARS

**Global Talent, exceptional talent: 3 years completed on the day**

Application date: 2026-11-04.

- Born 1990-03-12 (aged 36 on the application date), nationality USA.
- Permission: GLOBAL_TALENT from 2023-11-04 to 2028-11-03 — role MAIN, globalTalentEndorsement ARTS_COUNCIL_ENGLAND, globalTalentCriteria EXCEPTIONAL_TALENT.
- No absences from the UK.
- Income: 2023-24 £55,000; 2024-25 £55,000; 2025-26 £55,000. Tax years not listed: not provided.
- English: cefrLevel B1. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 3 years; earliest date 2026-11-04.

Decisive rules:

- `CL-GT-RESIDENCE` Global Talent: 3 or 5 continuous years — **PASS**. 3-year qualifying period under GT 11.1(b); continuous qualifying permission (GT 11.3) since 2023-11-04: 3 years completed. _(SRC-021 GT 11.1; SRC-021 GT 11.2; SRC-021 GT 11.3; SRC-021 GT 12.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. The declared nationality USA satisfies the English requirement (EL 4.1). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (GT 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines main applicant permission on the routes listed in GT 11.3: Global Talent, Innovator Founder, Skilled Worker, T2 Minister of Religion, International Sportsperson, Tier 1 (other than Graduate Entrepreneur), Scale-up and Representative of an Overseas Business.
- The endorsement is taken as not withdrawn (GT 10.1) and the applicant as having earned money in the field of their endorsement or prize during their last permission (GT 10.2); this tool does not check these.
- Assumes a valid passport, travel document or other proof of nationality accepted under the rules can be provided.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2028-11-04; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. The declared nationality USA satisfies the English requirement, so no level has to be proved (EL 4.1). _(SRC-014 EL 4.1; SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Global Talent, is in the Core permission / High talent groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2023-11-04: 3 full years by 2026-11-04. Not enough residence yet for the 5-year pathway; 5 years are completed on 2028-11-04. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **PASS**. Assessed for the projected application on 2028-11-04: Earnings reached £50,271 in 5 of the 5 tax years 2023-24 to 2027-28; 3 needed. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **FAIL**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 1 year. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Assumes a valid passport, travel document or other proof of nationality accepted under the rules can be provided.
- The current rules accept nationality as meeting the English requirement, whatever the level (EL 4.1). Earned Settlement sets the level and keeps the existing exemptions (SRC-001 p21), without mentioning nationality; it is taken to continue (PD-732).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2025-26: £55,000. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).
- This date is projected on the basis that residence continues from 2023-11-04, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-FAMILY-PARTNER-FIVE-YEARS

**Partner of a British citizen: 5-year route completed on the day**

Application date: 2026-03-01.

- Born 1992-09-08 (aged 33 on the application date), nationality PHL.
- Permission: FAMILY_PARTNER_OR_PARENT from 2021-03-01 to 2023-08-31 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- Permission: FAMILY_PARTNER_OR_PARENT from 2023-09-01 to 2026-02-28 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- Permission: FAMILY_PARTNER_OR_PARENT from 2026-03-01 to 2028-08-31 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- No absences from the UK.
- Income: 2024-25 £14,000 (+ partner £8,000). Tax years not listed: not provided.
- English: cefrLevel B1. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus BRITISH_CITIZEN.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-03-01.

Decisive rules:

- `CL-FAMILY-RESIDENCE` Continuous residence on the family partner route — **PASS**. 5-year partner route: continuous partner permission since 2021-03-01: 5 years completed (E-ILRP.1.3). _(SRC-022 SETF 3.1; SRC-022 SETF 3.2; SRC-022 SETF 4.1; SRC-024 E-ILRP.1.3; SRC-024 E-ILRP.1.4; SRC-024 E-ILRP.1.5A; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.6)_
- `CL-FAMILY-RELATIONSHIP` Partner is a British citizen or settled — **PASS**. The partner is a British citizen (E-LTRP.1.2(a)). _(SRC-022 SETF 7.1; SRC-022 SETF 7.2; SRC-022 SETF 7.3; SRC-024 R-ILRP.1.1(a); SRC-024 E-ILRP.1.3(1A); SRC-024 E-LTRP.1.2)_
- `CL-FAMILY-FINANCIAL` Financial requirement on the 5-year partner route — **PASS**. Combined earnings of the applicant and partner in the 2024-25 tax year are £22,000, which meets the £18,600 of the transitional requirement (E-LTRP.3.5, E-LTRP.3.7(a); 0 children, capped at £29,000). _(SRC-024 E-ILRP.1.3(1A); SRC-024 E-LTRP.3.1; SRC-024 E-LTRP.3.2; SRC-024 E-LTRP.3.3; SRC-024 E-LTRP.3.5; SRC-024 E-LTRP.3.6; SRC-024 E-LTRP.3.7; SRC-024 E-LTRP.3.8)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B1, which meets the B1 required for settlement (Appendix KoLL 2.2, through E-ILRP.1.6; applications before 2027-03-26). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (Appendix KoLL 2.3, through E-ILRP.1.6). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- E-ILRP.1.3 counts only partner permission on the 5-year route (D-ECP.1.1 / D-LTRP.1.1), not time as a fiancé(e); each period is taken to be on the 5-year route with the same partner (E-ILRP.1.4).
- This assumes your partner is also in the UK on the date you apply (Appendix FM R-ILRP.1.1(a)).
- The relationship is taken as genuine and subsisting, with both intending to live together permanently (E-LTRP.1.7–E-LTRP.1.10); this tool does not check these.
- We assume the applications were with the same partner and use the start of the earliest recorded 5-year partner grant to approximate the date of the first successful application. An application submitted before 2024-04-11 and granted on or after that date can still qualify for the transitional requirement (E-LTRP.3.5–3.6). We count children listed under relationships with another status.
- Savings are the combined cash savings as declared; the holding period and evidence rules in Appendix FM-SE and the kinds of income and savings sources in E-LTRP.3.2 are not checked; any benefit the partner receives is taken as declared; the accommodation requirement (E-LTRP.3.4, E-LTRP.3.9) and EX.1 are not modelled.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **FAIL**. English at B1, below the B2 required by Earned Settlement. This is a mandatory requirement and cannot be offset by earnings or other contributions. _(SRC-001 p21)_
- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2021-22 to 2024-25; 3 needed; earnings not provided for 3 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2020-21 to 2024-25; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Earnings in later tax years are taken as those of 2024-25: £14,000, £8,000 for the partner. If they change, so does the date.
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-REFUGEE-FIVE-YEARS

**Refugee: 5 years with protection completed on the day**

Application date: 2026-03-01.

- Born 1992-04-10 (aged 33 on the application date), nationality SDN.
- Permission: CORE_PROTECTION from 2021-03-01 to 2026-03-31 — role MAIN.
- No absences from the UK.
- English: not provided. Life in the UK test: not provided.
- governmentDebt: outstanding false.
- asylumSupportRepayment: NOT_REQUIRED.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-03-01.

Decisive rules:

- `CL-PROTECTION-RESIDENCE-5Y` 5 continuous years with refugee status or humanitarian protection — **PASS**. Continuously in the UK with refugee status or humanitarian protection since 2021-03-01: 5 years completed (STP 3.1). _(SRC-023 STP 1.3; SRC-023 STP 3.1)_
- `CL-PROTECTION-STATUS` Protection status not revoked or renounced — **PASS**. No revocation or renunciation declared, so refugee status or humanitarian protection is taken as still held (STP 4.1). _(SRC-023 STP 4.1; SRC-023 STP 4.2; SRC-023 STP 5.2)_

Failing or unknown checks:

- `CL-ENGLISH` Settlement English requirement — **UNKNOWN**. English level not provided; settlement requires CEFR B1 (Appendix Settlement Protection sets no English requirement for settlement; this level applies only to the 10-year Long Residence pathway, PD-072). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **UNKNOWN**. You haven’t indicated whether you passed the Life in the UK test (Appendix Settlement Protection sets no Life in the UK requirement; this applies only to the 10-year Long Residence pathway, PD-072). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- STP 1.3 lists the permission by the date of the asylum application: refugee or humanitarian protection permission for applications before 2022-06-28, and refugee permission to stay for later ones. This tool does not tell refugee status and humanitarian protection apart, and assumes you hold a listed permission. Humanitarian protection following an asylum application made on or after 2022-06-28 is not listed in STP 1.3(b) (PD-073).
- A safe return review is carried out when the settlement application is considered (STP 4.2), checking whether personal circumstances or country conditions have changed so that protection could be revoked or not renewed; its outcome cannot be predicted.
- If the settlement requirements are not met but the person is still entitled to refugee status or humanitarian protection, a further period of at least 30 months of protection permission is granted (STP 5.2).
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 20 years; earliest date 2041-03-01; route group PROTECTION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **UNKNOWN**. English level not provided. Earned Settlement requires CEFR B2 (existing exemptions are retained). _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **UNKNOWN**. You haven’t indicated whether you passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Core Protection, is in the Protection group and counts towards settlement under the refugee pathways (Table 2); time on protection routes cannot be combined with time on work or family routes (p25). _(SRC-001 p25; SRC-001 p47; SRC-001 p48)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **FAIL**. Continuous residence counting towards settlement since 2021-03-01: 5 full years by 2026-03-01. Not enough residence yet for the 20-year pathway; 20 years are completed on 2041-03-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-PROTECTION-PATHWAY` Refugee settlement pathway and qualifying period — **PASS**. Core Protection: the 20-year pathway (p38, p47). Moving into sustained work, education or training and onto Protection Work and Study gives a 10-year pathway counted from the move (p38). _(SRC-001 p38; SRC-001 p40; SRC-001 p47)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Declared that no asylum support was received or none needs to be repaid. _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Many details of the refugee settlement pathways (when the routes start, how existing time counts, public funds and repayment, Article 31) will be set out before implementation. This result only helps to understand the announced policy; for your own case, please seek advice from a regulated immigration adviser.
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Core Protection and Protection Work and Study have not been introduced and their start dates are not set (PD-034); this tool counts from the dates of the permissions entered. Whether and how refugee time before their introduction counts is inconsistent in the response and the details are still to be set out (PD-029, PD-043).
- This date is projected on the basis that residence continues from 2021-03-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-UK-ANCESTRY-FIVE-YEARS

**UK Ancestry: 5 years completed on the day**

Application date: 2026-09-01.

- Born 1994-02-14 (aged 32 on the application date), nationality AUS.
- Permission: UK_ANCESTRY from 2021-09-01 to 2026-08-31 — role MAIN.
- Permission: UK_ANCESTRY from 2026-09-01 to 2031-08-31 — role MAIN.
- No absences from the UK.
- English: cefrLevel B1. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-09-01.

Decisive rules:

- `CL-ANCESTRY-RESIDENCE-5Y` 5 continuous years on the UK Ancestry route — **PASS**. Continuous UK Ancestry permission as the main applicant since 2021-09-01: 5 years completed (UKA 13.1). _(SRC-026 UKA 10.3; SRC-026 UKA 12.1; SRC-026 UKA 13.1; SRC-026 UKA 14.1; SRC-008 CR 1.1(d); SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. The declared nationality AUS satisfies the English requirement (EL 4.1). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (UKA 16.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Assumes you are still a Commonwealth citizen on the date of application (UKA 10.3) and still meet UKA 4.1–6.1 (a grandparent born in the UK or Islands, adequate maintenance and accommodation without recourse to public funds, and able and intending to work in the UK, UKA 12.1).
- Assumes a valid passport, travel document or other proof of nationality accepted under the rules can be provided.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date assumes you make a valid settlement application before your permission expires, stay in the UK, and the application is still pending and has not been withdrawn on 2031-09-01, so Immigration Act 1971 section 3C extends your permission to that reference date.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-09-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. The declared nationality AUS satisfies the English requirement, so no level has to be proved (EL 4.1). _(SRC-014 EL 4.1; SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, UK Ancestry, is in the Core permission / British connection groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2021-09-01: 5 full years by 2026-09-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **PASS**. Holds a UK Ancestry visa, a recognised British connection: the 5-year pathway is available. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_

Other pathways not taken: `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Assumes a valid passport, travel document or other proof of nationality accepted under the rules can be provided.
- The current rules accept nationality as meeting the English requirement, whatever the level (EL 4.1). Earned Settlement sets the level and keeps the existing exemptions (SRC-001 p21), without mentioning nationality; it is taken to continue (PD-732).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-INNOVATOR-FOUNDER-THREE-YEARS

**Innovator Founder: 3 years completed on the day, two criteria met**

Application date: 2026-05-01.

- Born 1988-11-03 (aged 37 on the application date), nationality NGA.
- Permission: INNOVATOR_FOUNDER from 2023-05-01 to 2026-04-30 — role MAIN.
- Permission: INNOVATOR_FOUNDER from 2026-05-01 to 2029-04-30 — role MAIN, innovatorSettlementCriteria ["INVESTMENT","JOBS"].
- No absences from the UK.
- English: not provided. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `CL-INNOVATOR-ENDORSEMENT` Innovator Founder settlement endorsement — **UNKNOWN**. The business meets the minimum number of criteria. Confirm whether a Legacy Endorsing Body issued the settlement letter and, if so, whether it supported the last grant of permission (INNF 17.5). _(SRC-027 INNF 15.2(e); SRC-027 INNF 17.1; SRC-027 INNF 17.2; SRC-027 INNF 17.3; SRC-027 INNF 17.4; SRC-027 INNF 17.5)_
- `CL-ENGLISH` Settlement English requirement — **UNKNOWN**. English level not provided; settlement requires CEFR B1 (Appendix Innovator Founder sets no English requirement for a main applicant’s settlement, INNF 15.1–21.6; this level applies only to the 10-year Long Residence pathway). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2023-05-01: expected to complete 10 years on 2033-05-01; the earliest projected application date for the residence requirement is 2033-04-03 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**; route group CORE_PERMISSION.

Failing or unknown checks:

- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **UNKNOWN**. English level not provided. Earned Settlement requires CEFR B2 (existing exemptions are retained). _(SRC-001 p21)_
- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_
- `ES-HIGHEST-TALENT` Highest Talent Group eligibility — **UNKNOWN**. Table 1 lists the Highest Talent Group as a separate route to the 3-year pathway. Eligibility is subject to review pending the MAC report, and holding a high talent permission alone does not establish eligibility. _(SRC-001 p23 note 10; p46 Table 1 note 16)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-PRIVATE-LIFE-YOUNG-ADULT-FIVE-YEARS

**Private Life young adult (half-life test): 5 years completed on the day**

Application date: 2026-07-01.

- Born 2000-03-15 (aged 26 on the application date), nationality PAK.
- Permission: FAMILY_AND_PRIVATE_LIFE from 2021-07-01 to 2023-12-31 — role MAIN, privateLifeRoute YOUNG_ADULT.
- Permission: FAMILY_AND_PRIVATE_LIFE from 2024-01-01 to 2026-06-30 — role MAIN, privateLifeRoute YOUNG_ADULT.
- Permission: FAMILY_AND_PRIVATE_LIFE from 2026-07-01 to 2028-12-31 — role MAIN, privateLifeRoute YOUNG_ADULT.
- No absences from the UK.
- English: cefrLevel B1. Life in the UK test: passed true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-07-01.

Decisive rules:

- `CL-PRIVATE-LIFE-RESIDENCE` Private Life: 5 or 10 continuous years — **PASS**. 5-year qualifying period under PL 14.1; continuous qualifying permission (PL 14.3) since 2021-07-01: 5 years completed. _(SRC-028 PL 14.1; SRC-028 PL 14.2; SRC-028 PL 14.3; SRC-028 PL 14.4(a)–(b); SRC-028 PL 15.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B1, which meets the B1 required for settlement (Appendix Private Life PL 16.1(a), applications before 2027-03-26). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (PL 17.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The continuous period combines the permissions listed in PL 14.3: Appendix FM partner, parent and child permission, and Private Life permission. Leave Outside the Rules on Article 8 grounds (PL 14.3(e)) cannot be told apart from other such leave and is not counted. PL 13 (immediate settlement for a child born in the UK after 7 years of continuous residence), PL 14.1A / PL 14.2(b) / PL 14.2A (transitional cases with Appendix FM or Leave Outside the Rules permission before 2022-06-20) and PL 12.3–12.5 (suitability grounds that require 10 years) are not modelled.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**; route group FAMILY_AND_PRIVATE_LIFE.

Failing or unknown checks:

- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **FAIL**. English at B1, below the B2 required by Earned Settlement. This is a mandatory requirement and cannot be offset by earnings or other contributions. _(SRC-001 p21)_
- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2022-23 to 2025-26; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2021-22 to 2025-26; 3 needed; earnings not provided for 5 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Assessed for 2031-07-01, when the 10 years are complete: Earnings reached £12,571 in 0 of the 7 tax years 2024-25 to 2030-31; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **FAIL**. Not on a British citizen family route or UK Ancestry, so this 5-year pathway does not apply. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-TRANSITIONAL-CARE-WORKER` Care worker transitional arrangements (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa as a care worker (SOC 2020 6135 / 6136), so the care worker transitional arrangements do not apply. _(SRC-001 p42; SRC-001 p43; SRC-012 cover; SRC-001 p42; SRC-004 SW 6.1B; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-TRANSITIONAL-HEALTH-EDUCATION` Transitional arrangement for health / education jobs on national pay scales below RQF 6 (retain 5 years) — **FAIL**. The current permission is not a Skilled Worker visa in a health / education occupation on a national pay scale below RQF 6 (Appendix Skilled Occupations Table 3a), so this transitional arrangement does not apply. _(SRC-001 p44; SRC-001 p42; SRC-001 p46; SRC-012 cover; SRC-017 Table 3a; SRC-814 APP SW11, SW 21.2, p16)_
- `ES-PUBLIC-SERVICE` 5 years in public service occupations (5-year pathway) — **FAIL**. The current job is not in the Annex C public service occupations list, so this 5-year pathway does not apply. _(SRC-001 p16; SRC-001 p46 fn 17; SRC-001 p58; SRC-001 p59; SRC-004 SW 16.1)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-HKBNO-CHILD-WITH-PARENT

**Hong Kong BN(O) child under 18 settling with the parent**

Application date: 2026-02-01.

- Born 2014-09-01 (aged 11 on the application date), nationality HKG.
- Permission: HONG_KONG_BNO from 2021-02-01 to 2026-07-31 — role DEPENDANT, dependantOf PARENT.
- No absences from the UK.
- English: not provided. Life in the UK test: not provided.
- relationships: type PARENT, otherPartyStatus OTHER.

Principal (the person they are a dependant of):

- Born 1984-03-12 (aged 41 on the application date), nationality HKG.
- Permission: HONG_KONG_BNO from 2021-02-01 to 2026-07-31 — role MAIN.
- No absences from the UK.
- English: cefrLevel B1. Life in the UK test: passed true.
- relationships: type CHILD, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

**Short circuit — OUTSIDE_FRAMEWORK:** The current route is outside the Earned Settlement framework and keeps the existing settlement arrangements for that group (SRC-001 p25–p26). BN(O) has no earnings or other contribution requirements; settlement can be applied for after 5 years of continuous residence in the UK (SRC-863). Settlement English is expected to rise to B2 from March 2028 and stays at B1 until then (SRC-862). The new criminality requirement will also apply, from a date not yet given (SRC-864). Existing exemptions are kept.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-02-01.

Decisive rules:

- `CL-HKBNO-DEPENDANT` Hong Kong BN(O) child or adult dependant relative settling with the principal applicant — **PASS**. Under 18 (HK 57.1); settling with the principal applicant, who can apply on 2026-02-01, when they can apply together (HK 57.3(a)); the child has no residence requirement of their own (HK 62.1(b)). _(SRC-020 HK 57.1; SRC-020 HK 57.2; SRC-020 HK 57.3; SRC-020 HK 57.4; SRC-020 HK 58.1; SRC-020 HK 59.1; SRC-020 HK 62.1)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the English requirement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The other parent must be granted settlement at the same time, already be settled or be a British citizen, unless the principal applicant is the sole surviving parent, has sole responsibility or similar (HK 57.4); the care arrangements (HK 58.1, CHI 2.1) are assumed to be met. Age is taken on the date of application: if the child is 18 or over by the projected date, they will need 5 years of their own then (HK 62.1(b)).
- If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them; if they have already settled, enter their settlement date and route in the principal applicant’s details.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **REQUIRES_REGULATED_REVIEW**.

Failing or unknown checks:

- `ES-ROUTE-GROUP` Current route counts towards settlement — **UNKNOWN**. The current route, Hong Kong BN(O), is outside the Earned Settlement framework and keeps the existing settlement arrangements for that group. BN(O) has no earnings or other contribution requirements; settlement can be applied for after 5 years of continuous residence in the UK (SRC-863). Settlement English is expected to rise to B2 from March 2028 and stays at B1 until then (SRC-862). The new criminality requirement will also apply, from a date not yet given (SRC-864). Existing exemptions are kept. _(SRC-001 p25; SRC-863 45761, Answer ¶1; SRC-863 50506, Answer ¶1–2; SRC-862 52172, Answer ¶1–2; SRC-864 42557, Answer ¶1–3)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **UNKNOWN**. BN(O) is outside the Earned Settlement framework and still leads to settlement after 5 years of continuous residence (SRC-863); the current law column shows how the period is counted and when it is complete. _(SRC-863 45761, Answer ¶1; SRC-863 50506, Answer ¶1)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-GLOBAL-TALENT-PARTNER-FIVE-YEARS

**Global Talent dependent partner: 5 years after the principal settled**

Application date: 2026-06-01.

- Born 1987-08-14 (aged 38 on the application date), nationality USA.
- Permission: GLOBAL_TALENT from 2021-06-01 to 2026-05-31 — role DEPENDANT, dependantOf PARTNER.
- Permission: GLOBAL_TALENT from 2026-06-01 to 2028-05-31 — role DEPENDANT, dependantOf PARTNER.
- No absences from the UK.
- English: cefrLevel B1. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus SETTLED.
- governmentDebt: outstanding false.

Principal (the person they are a dependant of):

- Born 1986-05-20 (aged 40 on the application date), nationality USA.
- Permission: GLOBAL_TALENT from 2021-06-01 to 2024-05-31 — role MAIN, globalTalentEndorsement ARTS_COUNCIL_ENGLAND, globalTalentCriteria EXCEPTIONAL_TALENT.
- No absences from the UK.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus OTHER.
- governmentDebt: outstanding false.
- settled: date 2024-06-01, route GLOBAL_TALENT.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2026-06-01.

Decisive rules:

- `CL-GT-DEPENDANT` Global Talent dependent partner or child settling with the principal applicant — **PASS**. The principal applicant settled as a Global Talent on 2024-06-01, when this person held their dependent partner permission (GT 27.1(b)); the dependant partner needs 5 continuous years of their own (GT 30.1), so they can apply from 2026-06-01. _(SRC-021 GT 27.1; SRC-021 GT 27.2; SRC-021 GT 27.3; SRC-021 GT 27.4; SRC-021 GT 29A.1; SRC-021 GT 30.1; SRC-021 GT 31.1; SRC-057 Qualifying period, Dependent Partners; SRC-790 5-year permission requirement: partners; SRC-024 E-LTRP.1.2; SRC-018 CHI 1.1; SRC-018 CHI 1A.1; SRC-018 CHI 2.1; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. The declared nationality USA satisfies the English requirement (EL 4.1). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (GT 33.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Only continuous dependent partner permission is counted, with the main applicant on any of these routes: Skilled Worker, Global Talent, Innovator Founder, Minister of Religion, International Sportsperson, Scale-up, Tier 1 (Entrepreneur, Investor or General) (GT 30.1, SRC-057). All of it is assumed to be as the same main applicant’s partner. Earlier Appendix FM permission as a spouse or partner counts too (SRC-790), assuming that this main applicant sponsored it: permission sponsored by a former partner does not count. Their record also has to show that they could sponsor it then: settled, or with protection status or permission as a stateless person (SRC-024 E-LTRP.1.2). Appendix Relationship with Partner (GT 27.4) is not checked.
- Assumes a valid passport, travel document or other proof of nationality accepted under the rules can be provided.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 0 of the 7 tax years 2019-20 to 2025-26; 5 needed; earnings not provided for 7 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_
- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **UNKNOWN**. The principal applicant settled on 2024-06-01. Earned Settlement only covers dependants settling at the same time as the principal applicant, or a partner who joined later completing the same qualifying period (p29–p31); it does not say how a dependant settles after the principal applicant has settled. _(SRC-001 p29; SRC-001 p30; SRC-001 p31)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Assumes a valid passport, travel document or other proof of nationality accepted under the rules can be provided.
- The current rules accept nationality as meeting the English requirement, whatever the level (EL 4.1). Earned Settlement sets the level and keeps the existing exemptions (SRC-001 p21), without mentioning nationality; it is taken to continue (PD-732).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-FAMILY-CHILD-TEN-YEAR

**Child of a 10-year route partner settling with the parent**

Application date: 2026-03-01.

- Born 2012-07-15 (aged 13 on the application date), nationality PHL.
- Permission: FAMILY_PARTNER_OR_PARENT from 2019-03-01 to 2026-08-31 — role DEPENDANT, dependantOf PARENT.
- No absences from the UK.
- English: not provided. Life in the UK test: not provided.
- relationships: type PARENT, otherPartyStatus BRITISH_CITIZEN.

Principal (the person they are a dependant of):

- Born 1985-01-30 (aged 41 on the application date), nationality PHL.
- Permission: FAMILY_PARTNER_OR_PARENT from 2016-03-01 to 2026-08-31 — role MAIN, familyPermission PARTNER_TEN_YEAR.
- No absences from the UK.
- English: cefrLevel B1. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus BRITISH_CITIZEN; type CHILD, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 10 years; earliest date 2026-03-01.

Decisive rules:

- `CL-FAMILY-CHILD` Child of an Appendix FM partner settling with the principal applicant — **PASS**. Under 18 on the date of application (SETF 13.1); settling with the principal applicant, who can apply on 2026-03-01, when they can apply together (SETF 12.1(a)); the child has no residence requirement of their own. _(SRC-022 SETF 10.3; SRC-022 SETF 12.1; SRC-022 SETF 12.2; SRC-022 SETF 13.1; SRC-022 SETF 13.2; SRC-022 SETF 14.1; SRC-024 D-LTRC.1.1; SRC-029 para 298(i); SRC-029 para 298(ii); SRC-029 para 298(iii); SRC-029 para 298(iv); SRC-029 para 298(v); SRC-029 para 298(vii); SRC-029 para 298A)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the English requirement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Under 18 or aged 65 or over on the date of application: exempt from the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- The other parent must be granted settlement at the same time, already be settled or be a British citizen, unless the principal applicant is the sole surviving parent, has sole responsibility or similar (SETF 12.2); not leading an independent life at 16 or over (SETF 13.2) and the care arrangements (SETF 14.1) are assumed to be met; children born in the UK (SETF 10.3) and the 10-year exceptions in SETF 11.3–11.6 are not modelled.
- If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them; if they have already settled, enter their settlement date and route in the principal applicant’s details.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**.

Failing or unknown checks:

- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **FAIL**. The principal applicant does not currently meet the Earned Settlement requirements, so the dependant cannot settle with them; reassess once the principal applicant meets them. _(SRC-001 p29; SRC-001 p30; SRC-001 p31)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-FAMILY-FIVE-YEAR-CHILD-PROJECTED

**Child of a 5-year route partner, a day before the parent qualifies**

Application date: 2026-11-05.

- Born 2014-04-10 (aged 12 on the application date), nationality IND.
- Permission: FAMILY_PARTNER_OR_PARENT from 2021-11-06 to 2026-11-05 — role DEPENDANT, dependantOf PARENT.
- No absences from the UK.
- English: not provided. Life in the UK test: not provided.
- relationships: type PARENT, otherPartyStatus BRITISH_CITIZEN.

Principal (the person they are a dependant of):

- Born 1990-05-12 (aged 36 on the application date), nationality IND.
- Permission: FAMILY_PARTNER_OR_PARENT from 2021-11-06 to 2024-05-05 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- Permission: FAMILY_PARTNER_OR_PARENT from 2024-05-06 to 2026-11-05 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- No absences from the UK.
- Income: 2025-26 £30,000. Tax years not listed: not provided.
- English: cefrLevel B1. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus BRITISH_CITIZEN; type CHILD, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 5 years; earliest date 2026-11-06.

Decisive rules:

- `CL-FAMILY-CHILD` Child of an Appendix FM partner settling with the principal applicant — **PASS**. Under 18 on the date of application (para 298(ii)(a)); settling with the principal applicant, who can be granted settlement on 2026-11-06, when they apply together (para 298(i)(d)); the child has no qualifying period of their own. _(SRC-022 SETF 10.3; SRC-022 SETF 12.1; SRC-022 SETF 12.2; SRC-022 SETF 13.1; SRC-022 SETF 13.2; SRC-022 SETF 14.1; SRC-024 D-LTRC.1.1; SRC-029 para 298(i); SRC-029 para 298(ii); SRC-029 para 298(iii); SRC-029 para 298(iv); SRC-029 para 298(v); SRC-029 para 298(vii); SRC-029 para 298A)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2026-11-06: Under 18 or aged 65 or over on the date of application: exempt from the English requirement. _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2026-11-06: Under 18 or aged 65 or over on the date of application: exempt from the Life in the UK test. _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-11-06: expected to complete 10 years on 2031-11-06; the earliest projected application date for the residence requirement is 2031-10-09 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Para 298(i): the principal applicant has not settled, so only (d), being granted settlement at the same time as them, applies; the other parent is assumed not to have, and not to be granted, limited leave in the UK, for example as the principal applicant’s British citizen or settled partner; (e), a close relative, is not modelled.
- Age is taken on the date of application: if the child is 18 or over by the projected date, the English and Life in the UK requirements in para 298(vii) apply then.
- Not leading an independent life, being unmarried and not having formed an independent family unit (para 298(iii)), and adequate accommodation and maintenance from the parent without recourse to public funds (para 298(iv)–(v)), are assumed to be met.
- If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them; if they have already settled, enter their settlement date and route in the principal applicant’s details.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- This date is projected on the basis that residence continues from 2021-11-06, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**.

Failing or unknown checks:

- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **FAIL**. The principal applicant does not currently meet the Earned Settlement requirements, so the dependant cannot settle with them; reassess once the principal applicant meets them. _(SRC-001 p29; SRC-001 p30; SRC-001 p31)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-FAMILY-FIVE-YEAR-ADULT-CHILD-ENGLISH

**Adult child of a 5-year route partner without an English level**

Application date: 2026-11-05.

- Born 2007-03-01 (aged 19 on the application date), nationality NGA.
- Permission: FAMILY_PARTNER_OR_PARENT from 2021-11-05 to 2027-05-04 — role DEPENDANT, dependantOf PARENT.
- No absences from the UK.
- English: not provided. Life in the UK test: passed true.
- relationships: type PARENT, otherPartyStatus BRITISH_CITIZEN.

Principal (the person they are a dependant of):

- Born 1980-09-03 (aged 46 on the application date), nationality NGA.
- Permission: FAMILY_PARTNER_OR_PARENT from 2021-11-05 to 2024-05-04 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- Permission: FAMILY_PARTNER_OR_PARENT from 2024-05-05 to 2027-05-04 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- No absences from the UK.
- Income: 2025-26 £30,000. Tax years not listed: not provided.
- English: cefrLevel B1. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus BRITISH_CITIZEN; type CHILD, otherPartyStatus OTHER.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **INSUFFICIENT_INFORMATION**.

Failing or unknown checks:

- `CL-ENGLISH` Settlement English requirement — **UNKNOWN**. English level not provided; settlement requires CEFR B1 (paragraph 298(vii) of Part 8 of the Immigration Rules, Appendix KoLL 2.2; applications before 2027-03-26). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2021-11-05: expected to complete 10 years on 2031-11-05; the earliest projected application date for the residence requirement is 2031-10-08 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- Para 298(i): the principal applicant has not settled, so only (d), being granted settlement at the same time as them, applies; the other parent is assumed not to have, and not to be granted, limited leave in the UK, for example as the principal applicant’s British citizen or settled partner; (e), a close relative, is not modelled.
- Para 298(ii)(b): the current Appendix FM child permission is taken as granted with a view to settlement. If only the English or Life in the UK requirement in para 298(vii) is not met, limited leave may be granted under para 298A, but settlement is not.
- Not leading an independent life, being unmarried and not having formed an independent family unit (para 298(iii)), and adequate accommodation and maintenance from the parent without recourse to public funds (para 298(iv)–(v)), are assumed to be met.
- If the principal applicant has yet to settle, the simulator assesses whether you could be granted settlement at the same time as them; if they have already settled, enter their settlement date and route in the principal applicant’s details.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_NOT_ELIGIBLE**.

Failing or unknown checks:

- `ES-DEBT` No outstanding government debt — **UNKNOWN**. Government debt not provided (NHS debt, unpaid tax and National Insurance, litigation costs owed to the Home Office and similar). _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **UNKNOWN**. English level not provided. Earned Settlement requires CEFR B2 (existing exemptions are retained). _(SRC-001 p21)_
- `ES-DEPENDANT-PATHWAY` Settle with the principal applicant (dependant) — **FAIL**. The principal applicant does not currently meet the Earned Settlement requirements, so the dependant cannot settle with them; reassess once the principal applicant meets them. _(SRC-001 p29; SRC-001 p30; SRC-001 p31)_

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- Current permission as a parent’s dependant is treated as retaining child-dependant status; the response does not say how this is determined (PD-059).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-FAMILY-FIVE-YEAR-SAVINGS-PASS

**Partner on the 5-year route: savings make up the income shortfall**

Application date: 2029-06-01.

- Born 1993-02-14 (aged 36 on the application date), nationality BRA.
- Permission: FAMILY_PARTNER_OR_PARENT from 2024-06-01 to 2026-11-30 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- Permission: FAMILY_PARTNER_OR_PARENT from 2026-12-01 to 2029-08-31 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- No absences from the UK.
- Income: 2028-29 £20,000. Tax years not listed: not provided.
- Cash savings: £25,000.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus BRITISH_CITIZEN.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2029-06-01.

Decisive rules:

- `CL-FAMILY-RESIDENCE` Continuous residence on the family partner route — **PASS**. 5-year partner route: continuous partner permission since 2024-06-01: 5 years completed (E-ILRP.1.3). _(SRC-022 SETF 3.1; SRC-022 SETF 3.2; SRC-022 SETF 4.1; SRC-024 E-ILRP.1.3; SRC-024 E-ILRP.1.4; SRC-024 E-ILRP.1.5A; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.6)_
- `CL-FAMILY-RELATIONSHIP` Partner is a British citizen or settled — **PASS**. The partner is a British citizen (E-LTRP.1.2(a)). _(SRC-022 SETF 7.1; SRC-022 SETF 7.2; SRC-022 SETF 7.3; SRC-024 R-ILRP.1.1(a); SRC-024 E-ILRP.1.3(1A); SRC-024 E-LTRP.1.2)_
- `CL-FAMILY-FINANCIAL` Financial requirement on the 5-year partner route — **PASS**. Combined earnings of the applicant and partner in the 2028-29 tax year are £20,000, below the £29,000 of the general requirement (E-LTRP.3.1(a)): a shortfall of £9,000; cash savings of £25,000 meet £16,000 plus the shortfall, £25,000 in all (E-LTRP.3.1(b); for settlement, E-ILRP.1.3(1A) disregards “2.5 times”). _(SRC-024 E-ILRP.1.3(1A); SRC-024 E-LTRP.3.1; SRC-024 E-LTRP.3.2; SRC-024 E-LTRP.3.3; SRC-024 E-LTRP.3.5; SRC-024 E-LTRP.3.6; SRC-024 E-LTRP.3.7; SRC-024 E-LTRP.3.8)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B2 required for settlement (Appendix KoLL 2.2, through E-ILRP.1.6; applications from 2027-03-26). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (Appendix KoLL 2.3, through E-ILRP.1.6). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Other pathways not taken: `CL-LR-RESIDENCE-10Y`.

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- E-ILRP.1.3 counts only partner permission on the 5-year route (D-ECP.1.1 / D-LTRP.1.1), not time as a fiancé(e); each period is taken to be on the 5-year route with the same partner (E-ILRP.1.4).
- This assumes your partner is also in the UK on the date you apply (Appendix FM R-ILRP.1.1(a)).
- The relationship is taken as genuine and subsisting, with both intending to live together permanently (E-LTRP.1.7–E-LTRP.1.10); this tool does not check these.
- We assume the applications were with the same partner and use the start of the earliest recorded 5-year partner grant to approximate the date of the first successful application. An application submitted before 2024-04-11 and granted on or after that date can still qualify for the transitional requirement (E-LTRP.3.5–3.6). We count children listed under relationships with another status.
- Savings are the combined cash savings as declared; the holding period and evidence rules in Appendix FM-SE and the kinds of income and savings sources in E-LTRP.3.2 are not checked; any benefit the partner receives is taken as declared; the accommodation requirement (E-LTRP.3.4, E-LTRP.3.9) and EX.1 are not modelled.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2029-06-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Family Partner or Parent, is in the Core permission / British connection groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2024-06-01: 5 full years by 2029-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **PASS**. The family member on whom the family permission is based is a British citizen, a recognised British connection for the 5-year pathway. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2025-26 to 2028-29; 3 needed; earnings not provided for 3 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2024-25 to 2028-29; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 1 of the 7 tax years 2022-23 to 2028-29; 5 needed; earnings not provided for 6 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_

Other pathways not taken: `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-FAMILY-FIVE-YEAR-SAVINGS-SHORT

**Partner on the 5-year route: savings short of the income shortfall**

Application date: 2029-06-01.

- Born 1993-02-14 (aged 36 on the application date), nationality BRA.
- Permission: FAMILY_PARTNER_OR_PARENT from 2024-06-01 to 2026-11-30 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- Permission: FAMILY_PARTNER_OR_PARENT from 2026-12-01 to 2029-08-31 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- No absences from the UK.
- Income: 2028-29 £20,000. Tax years not listed: not provided.
- Cash savings: £24,000.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus BRITISH_CITIZEN.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **LIKELY_NOT_ELIGIBLE**; pathway 10 years; earliest date 2034-05-04.

Decisive rules:

- `CL-ENGLISH` Settlement English requirement — **PASS**. Assessed for the projected application on 2034-05-04: English at B2, which meets the B2 required for settlement (LR 13.1(b)). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Assessed for the projected application on 2034-05-04: Passed the Life in the UK test (LR 14.1). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_
- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2024-06-01: expected to complete 10 years on 2034-06-01; the earliest projected application date for the residence requirement is 2034-05-04 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3; SRC-001 p23; SRC-001 p41–p44; SRC-003 cols 1423–1424)_

Failing or unknown checks:

- `CL-FAMILY-FINANCIAL` Financial requirement on the 5-year partner route — **FAIL**. Combined earnings of the applicant and partner in the 2028-29 tax year are £20,000, below the £29,000 of the general requirement (E-LTRP.3.1(a)): a shortfall of £9,000; cash savings of £24,000 are below £16,000 plus the shortfall, £25,000 in all, by £1,000 (E-LTRP.3.1(b); E-ILRP.1.3(1A)). If the partner receives a benefit listed in E-LTRP.3.3(a), E-LTRP.3.3 can apply instead. _(SRC-024 E-ILRP.1.3(1A); SRC-024 E-LTRP.3.1; SRC-024 E-LTRP.3.2; SRC-024 E-LTRP.3.3; SRC-024 E-LTRP.3.5; SRC-024 E-LTRP.3.6; SRC-024 E-LTRP.3.7; SRC-024 E-LTRP.3.8)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- E-ILRP.1.3 counts only partner permission on the 5-year route (D-ECP.1.1 / D-LTRP.1.1), not time as a fiancé(e); each period is taken to be on the 5-year route with the same partner (E-ILRP.1.4).
- This assumes your partner is also in the UK on the date you apply (Appendix FM R-ILRP.1.1(a)).
- The relationship is taken as genuine and subsisting, with both intending to live together permanently (E-LTRP.1.7–E-LTRP.1.10); this tool does not check these.
- We assume the applications were with the same partner and use the start of the earliest recorded 5-year partner grant to approximate the date of the first successful application. An application submitted before 2024-04-11 and granted on or after that date can still qualify for the transitional requirement (E-LTRP.3.5–3.6). We count children listed under relationships with another status.
- Savings are the combined cash savings as declared; the holding period and evidence rules in Appendix FM-SE and the kinds of income and savings sources in E-LTRP.3.2 are not checked; any benefit the partner receives is taken as declared; the accommodation requirement (E-LTRP.3.4, E-LTRP.3.9) and EX.1 are not modelled.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.
- The government has announced that the reform will close the Long Residence route: time on temporary routes such as Student and Graduate will no longer lead to settlement because 10 years of lawful residence are reached (SRC-001 p23). It has not said from when: the rules change in stages, the first from January 2027 and more in 2027 and 2028 (SRC-003 cols 1423–1424, PD-003). The transitional arrangements announced are only for care workers, some health and education workers and Skilled Workers from before April 2024, and do not mention people part of the way through those years (SRC-001 p42–p44, PD-024); where there is no transitional provision, applications are ordinarily considered under the rules in force on the day of the decision (SRC-001 p41).
- This date is projected on the basis that residence continues from 2024-06-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2029-06-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Family Partner or Parent, is in the Core permission / British connection groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2024-06-01: 5 full years by 2029-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **PASS**. The family member on whom the family permission is based is a British citizen, a recognised British connection for the 5-year pathway. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2025-26 to 2028-29; 3 needed; earnings not provided for 3 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2024-25 to 2028-29; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 1 of the 7 tax years 2022-23 to 2028-29; 5 needed; earnings not provided for 6 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_

Other pathways not taken: `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## CL-FAMILY-FIVE-YEAR-PARTNER-BENEFIT

**Partner on the 5-year route whose partner receives Carer's Allowance**

Application date: 2029-06-01.

- Born 1993-02-14 (aged 36 on the application date), nationality BRA.
- Permission: FAMILY_PARTNER_OR_PARENT from 2024-06-01 to 2026-11-30 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- Permission: FAMILY_PARTNER_OR_PARENT from 2026-12-01 to 2029-08-31 — role MAIN, familyPermission PARTNER_FIVE_YEAR.
- No absences from the UK.
- Income: 2028-29 £20,000. Tax years not listed: not provided.
- English: cefrLevel B2. Life in the UK test: passed true.
- relationships: type PARTNER, otherPartyStatus BRITISH_CITIZEN.
- partnerSpecifiedBenefit: true.
- governmentDebt: outstanding false.

### Current Immigration Rules

Outcome **POTENTIALLY_ELIGIBLE**; pathway 5 years.

Decisive rules:

- `CL-FAMILY-RESIDENCE` Continuous residence on the family partner route — **PASS**. 5-year partner route: continuous partner permission since 2024-06-01: 5 years completed (E-ILRP.1.3). _(SRC-022 SETF 3.1; SRC-022 SETF 3.2; SRC-022 SETF 4.1; SRC-024 E-ILRP.1.3; SRC-024 E-ILRP.1.4; SRC-024 E-ILRP.1.5A; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.6)_
- `CL-FAMILY-RELATIONSHIP` Partner is a British citizen or settled — **PASS**. The partner is a British citizen (E-LTRP.1.2(a)). _(SRC-022 SETF 7.1; SRC-022 SETF 7.2; SRC-022 SETF 7.3; SRC-024 R-ILRP.1.1(a); SRC-024 E-ILRP.1.3(1A); SRC-024 E-LTRP.1.2)_
- `CL-FAMILY-FINANCIAL` Financial requirement on the 5-year partner route — **UNKNOWN**. Your partner declares receipt of a specified benefit (E-LTRP.3.1(c), E-LTRP.3.3(b)). Provide maintenance and accommodation details for this simulated application date. _(SRC-024 E-ILRP.1.3(1A), E-LTRP.3.1(c), 3.3–3.4, 3.7(c), 3.9; SRC-053 ¶11–12B, ¶18–20; SRC-054 pp9–10, 12–19, 22–26)_
- `CL-ENGLISH` Settlement English requirement — **PASS**. English at B2, which meets the B2 required for settlement (Appendix KoLL 2.2, through E-ILRP.1.6; applications from 2027-03-26). _(SRC-004 SW 22A.1; SRC-004 SW 44.1; SRC-007 p24, APP SW5; SRC-007 pp24–25, APP SW8; SRC-005 LR 13.1; SRC-020 HK 60.1; SRC-021 GT 13.1; SRC-021 GT 32.1; SRC-022 SETF 5.1; SRC-022 SETF 15.1; SRC-024 E-ILRP.1.6; SRC-025 KoLL 2.2; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 15.1; SRC-028 PL 16.1; SRC-007 EM 5.60; SRC-014 EL 1.1, EL 4.1; SRC-025 KoLL 3.2, 4.8–4.10, 4.14)_
- `CL-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test (Appendix KoLL 2.3, through E-ILRP.1.6). _(SRC-004 SW 23.1; SRC-004 SW 45.1; SRC-005 LR 14.1; SRC-020 HK 61.1; SRC-021 GT 14.1; SRC-021 GT 33.1; SRC-022 SETF 6.1; SRC-022 SETF 16.1; SRC-025 KoLL 2.3; SRC-025 KoLL 3.1; SRC-029 para 298(vii); SRC-026 UKA 16.1; SRC-027 INNF 20.1; SRC-028 PL 17.1; SRC-015 KOL 1.1; SRC-014 EL 1.1(d); SRC-025 KoLL 3.2, 4.14; SRC-015 KOL 2.1)_

Failing or unknown checks:

- `CL-LR-RESIDENCE-10Y` Long Residence: 10 years of continuous lawful residence — **FAIL**. Continuous lawful residence since 2024-06-01: expected to complete 10 years on 2034-06-01; the earliest projected application date for the residence requirement is 2034-05-04 under CR 1.1. _(SRC-005 LR 11.1; SRC-005 LR 11.2; SRC-005 LR 11.3; SRC-005 LR 11.4; SRC-008 CR 1.1, CR 3.1–3.2, CR 4.1(d)–4.3; SRC-057 Count whole days; SRC-008 CR 3.3)_

Assumptions:

- The current rules are modelled only for Skilled Worker main applicants and their dependent partners / children (Appendix Skilled Worker, Appendix Children), Hong Kong BN(O) main applicants and their dependants (Appendix Hong Kong British National (Overseas)), Global Talent main applicants and their dependent partners / children (Appendix Global Talent), Appendix FM partners (the 10-year route under Appendix Settlement Family Life, the 5-year route under Appendix FM) and their children (Appendix Settlement Family Life on the 10-year route, paragraph 298 of Part 8 of the Immigration Rules on the 5-year route), main applicants with refugee status or humanitarian protection (Appendix Settlement Protection), UK Ancestry main applicants (Appendix UK Ancestry), Innovator Founder main applicants (Appendix Innovator Founder), Private Life main applicants (Appendix Private Life) and Long Residence (Appendix Long Residence); other requirements, such as Part Suitability, suitability under STP 2.1 and the sponsor still being approved (SW 24.1–24.2), are not modelled.
- For routes under Appendix Continuous Residence, you can apply up to 28 days before completing the qualifying period (CR 1.1(b)). The estimate uses recorded permission and assumes it continues without a gap if the projected filing falls after the last recorded permission expires. It also assumes you meet the other requirements when you apply. The questionnaire has no decision date to use in the calculation.
- E-ILRP.1.3 counts only partner permission on the 5-year route (D-ECP.1.1 / D-LTRP.1.1), not time as a fiancé(e); each period is taken to be on the 5-year route with the same partner (E-ILRP.1.4).
- This assumes your partner is also in the UK on the date you apply (Appendix FM R-ILRP.1.1(a)).
- The relationship is taken as genuine and subsisting, with both intending to live together permanently (E-LTRP.1.7–E-LTRP.1.10); this tool does not check these.
- Continuous lawful residence includes temporary routes such as Student and Graduate, but not Visit, Seasonal Worker, Ukraine Scheme (LR 11.1(a)); identified gaps under CR 4.2 are deducted. Immigration bail and similar periods under LR 11.2(a) are outside the model.

### Earned Settlement (announced in CP 1707, not yet in force)

Outcome **LIKELY_ELIGIBLE**; pathway 5 years; earliest date 2029-06-01; route group CORE_PERMISSION.

Decisive rules:

- `ES-CRIMINALITY` No criminal record — **PASS**. No criminal record declared. _(SRC-001 p12)_
- `ES-DEBT` No outstanding government debt — **PASS**. No outstanding government debt declared. _(SRC-001 p12; SRC-001 p29)_
- `ES-ENGLISH-B2` English for settlement (B2; A2 for UK Resettlement Scheme refugees) — **PASS**. English at B2, which meets B2. _(SRC-001 p21)_
- `ES-KOL` Pass the Life in the UK test — **PASS**. Passed the Life in the UK test. _(SRC-001 p21)_
- `ES-ROUTE-GROUP` Current route counts towards settlement — **PASS**. The current route, Family Partner or Parent, is in the Core permission / British connection groups and counts towards settlement. _(SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-001 p26)_
- `ES-RESIDENCE` Continuous residence counting towards settlement — **PASS**. Continuous residence counting towards settlement since 2024-06-01: 5 full years by 2029-06-01. _(SRC-001 p22; SRC-001 p23; SRC-001 p24; SRC-001 p25; SRC-008 CR 3.1)_
- `ES-BRITISH-CONNECTION` British connection (5-year pathway) — **PASS**. The family member on whom the family permission is based is a British citizen, a recognised British connection for the 5-year pathway. _(SRC-001 p18, British Connection; SRC-001 p50, Annex A; SRC-024 E-LTRP.1.2(a)–(b), E-LTRPT.2.2(c))_
- `ES-PUBLIC-FUNDS` No public funds in the 5 years before applying — **PASS**. No public funds received in the 5 years before applying. _(SRC-001 p18, Public Funds; SRC-001 p19, Individual D; SRC-006 #benefits-open-to-new-claims; SRC-006 #contributory-benefits-and-statutory-payments)_
- `ES-BREACH` No qualifying immigration breach as an adult — **PASS**. No qualifying immigration breach as an adult. _(SRC-001 p13)_
- `ES-ASYLUM-SUPPORT` Asylum support repaid or repayment plan kept up — **PASS**. Repayment of asylum support not declared; treated as no asylum support received (anyone who received asylum support and must repay it needs to have repaid it in full, or be keeping up with an agreed repayment plan, before settlement; p8 note 1). _(SRC-001 p8; SRC-001 p39; SRC-001 p47)_

Failing or unknown checks:

- `ES-EARNINGS-3Y` 3-year pathway earnings: £125,141 in 3 of 4 years — **UNKNOWN**. Earnings reached £125,141 in 0 of the 4 tax years 2025-26 to 2028-29; 3 needed; earnings not provided for 3 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-5Y` 5-year pathway earnings: £50,271 in 3 of 5 years — **UNKNOWN**. Earnings reached £50,271 in 0 of the 5 tax years 2024-25 to 2028-29; 3 needed; earnings not provided for 4 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46)_
- `ES-EARNINGS-10Y` Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings) — **UNKNOWN**. Earnings reached £12,571 in 1 of the 7 tax years 2022-23 to 2028-29; 5 needed; earnings not provided for 6 years. _(SRC-001 p15; SRC-001 p16, How earnings will be assessed; SRC-001 p46; SRC-001 p17; SRC-001 p29)_

Other pathways not taken: `ES-TRANSITIONAL-CARE-WORKER`, `ES-TRANSITIONAL-HEALTH-EDUCATION`, `ES-PUBLIC-SERVICE`.

Assumptions:

- Earned Settlement has been announced but is not yet in force; it is assessed as if it applied on the date of application. The rules are based on the government response (SRC-001), not on Immigration Rules in force (PD-001). The first rule changes are expected to be laid from December 2026 and take effect in January 2027, with further changes in 2027–2028 (SRC-002 col 593; SRC-003 cols 1423–1424); the actual dates will be set by the Statements of Changes (PD-003).
- “No government debt” is based on what the user declared; the response does not say whether debt other than asylum support debt that is being repaid under a repayment plan meets the requirement (PD-018).
- Gross earnings are recorded by UK tax year and compared with the current thresholds. The estimate uses completed tax years before applying and leaves the result open if earnings at the lookback boundary can change it (PD-005 / PD-006 / PD-007).
- Minimum earnings are calculated as “5 of the 7 years before applying”, as on page 16 and in Table 1 of the government response to the consultation (CP 1707); page 15 also says “at least 3 years” (PD-041).

> **Reviewer:** ☐ Agree ☐ Disagree — expected outcome: ________ — deciding paragraph: ________

## Sources cited

- **SRC-001**: A Fairer Pathway to Settlement: Government Response to the Consultation (CP 1707, 62 页) — https://assets.publishing.service.gov.uk/media/6ae90b0e5b14ba0182a272a4/A_Fairer_Pathway_to_Settlement_-_Government_response_to_the_consultation.pdf
- **SRC-002**: HC Deb 2 November 2026 vol 792 cols 583 起，"Immigration: Earned Settlement"（内政大臣口头陈述及问答）；时间表句在 col 593 — https://hansard.parliament.uk/Commons/2026-11-02/debates/09F388D2-539E-4B0A-ABE2-D3195B14AF0E/ImmigrationEarnedSettlement
- **SRC-003**: HL Deb 2 November 2026 vol 860 cols 1415 起，"Immigration: Earned Settlement"（Lord Collins of Highbury 复述陈述及问答）；时间表句在 cols 1423–1424 — https://hansard.parliament.uk/Lords/2026-11-02/debates/5D3D04DB-0971-4B22-B841-6414AAFAA8C9/ImmigrationEarnedSettlement
- **SRC-004**: Immigration Rules: Appendix Skilled Worker（版本 2026-10-08，HC 584；£41,700 + going rate 见 SW 4.2 Option A、SW 8.1；CoS 签发日与开工日的期限见 SW 1.2(d)、SW 5.1(c)；settlement 见 SW 21.1–SW 24.4；dependent partner / child settlement 见 SW 37.1–SW 46.2） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-skilled-worker
- **SRC-005**: Immigration Rules: Appendix Long Residence（版本 2026-10-08，HC 584；settlement 合格期 LR 11.1–11.2，B2 自 2027-03-26 见 LR 13.1） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-long-residence
- **SRC-006**: Public funds（Home Office guidance，HTML 版；SRC-001 p18 注 6 指向此页） — https://www.gov.uk/government/publications/public-funds--2/public-funds
- **SRC-007**: Statement of Changes in Immigration Rules HC 1691（2026-03-05 提交议会）及其 Explanatory Memorandum：**已证实** 2027-03-26 起多条路线 settlement 英语要求升至 B2（Skilled Worker 见 APP SW5 插入的 SW 22A.1；EM 5.60–5.62） — https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-1619-5-march-2026 （正文 PDF：https://assets.publishing.service.gov.uk/media/69a9a1f58fd807b03bbe92e5/E03553349_-_HC_1691_-_Immigration_Rules_Changes__Web_Accessible_.pdf ；EM PDF：https://assets.publishing.service.gov.uk/media/69a9a2b8ac93547152b9b1eb/E03553349_-__HC_1691__-_EXPLANATORY_MEMORANDUM__Web_Accessible_.pdf ）
- **SRC-008**: Immigration Rules: Appendix Continuous Residence（版本 2025-11-11，HC 1333；180 天缺席规则 CR 3.1，连续居住中断 CR 4.1） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-continuous-residence
- **SRC-012**: Restoring control over the immigration system: White Paper（CP 1326，80 页；发布日是 SRC-001 过渡安排的截止点；settlement B2 见 ¶257，10 年基准见 ¶264） — https://www.gov.uk/government/publications/restoring-control-over-the-immigration-system-white-paper （PDF：https://assets.publishing.service.gov.uk/media/6821f334ced319d02c906103/restoring-control-over-the-immigration-system-web-optimised.pdf ）
- **SRC-014**: Immigration Rules: Appendix English Language（版本 2026-03-26，HC 1691；settlement 英语豁免 EL 1.1） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-english-language
- **SRC-015**: Immigration Rules: Appendix KOL UK（版本 2025-04-09，HC 733；Life in the UK 豁免 KOL 1.1，满足方式 KOL 2.1） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-kol-uk
- **SRC-017**: Immigration Rules: Appendix Skilled Occupations（版本 2025-11-11，HC 1333；SOC 2020 职业及 going rates） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-skilled-occupations
- **SRC-018**: Immigration Rules: Appendix Children（版本 2025-11-11，HC 1333；dependent child 的 age CHI 1.1–1.2、independent life CHI 1A.1、care CHI 2.1、settlement 关系要求 CHI 4.1–4.3；SW 39.4、SW 41A.1 引用） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-children
- **SRC-019**: Immigration Rules: Appendix Immigration Salary List（版本 2025-11-11，HC 1333；SOC 2020 职业、进一步条件、适用国家与 removal date） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-immigration-salary-list
- **SRC-020**: Immigration Rules: Appendix Hong Kong British National (Overseas)（版本 2026-10-08，HC 584；settlement 见 HK 55.1–HK 64.2） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-hong-kong-british-national-overseas
- **SRC-021**: Immigration Rules: Appendix Global Talent（版本 2026-08-03，HC 259；主申请人 settlement 见 GT 8.1–GT 15.2） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-global-talent
- **SRC-022**: Immigration Rules: Appendix Settlement Family Life（版本 2026-08-03，HC 259；partner / parent 的 10 年 settlement 见 SETF 1.1–SETF 9.5） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-settlement-family-life
- **SRC-023**: Immigration Rules: Appendix Settlement Protection（版本 2026-04-08，HC 1691；主申请人 settlement 见 STP 1.1–STP 5.3） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-settlement-protection
- **SRC-024**: Immigration Rules: Appendix FM: family members（版本 2026-10-08，HC 584；伴侣 5 年 settlement 见 E-ILRP.1.1–E-ILRP.1.6，财务要求见其引用的 E-LTRP.3.1–E-LTRP.3.9） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-fm-family-members
- **SRC-025**: Immigration Rules: Appendix KoLL（版本 2026-03-26，HC 1691；E-ILRP.1.6 引用的英语与 Life in the UK 要求，见 KoLL 2.1–KoLL 2.3，豁免见 Part 3；不同于 SRC-015 Appendix KOL UK） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-koll
- **SRC-026**: Immigration Rules: Appendix UK Ancestry（版本 2026-08-03，HC 259；主申请人 settlement 见 UKA 10.1–UKA 17.2） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-uk-ancestry
- **SRC-027**: Immigration Rules: Appendix Innovator Founder（版本 2026-08-03，HC 259；主申请人 settlement 见 INNF 15.1–INNF 21.6，业务条件见 INNF 17.1–INNF 17.5） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-innovator-founder
- **SRC-028**: Immigration Rules: Appendix Private Life（版本 2026-10-08，HC 584；主申请人 settlement 见 PL 11.1–PL 18.5，合格期分流见 PL 13.1–PL 14.4） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-private-life
- **SRC-029**: Immigration Rules Part 8: family members（版本 2026-08-03，HC 259；child settlement 见 para 298–298A） — https://www.gov.uk/guidance/immigration-rules/immigration-rules-part-8-family-members
- **SRC-037**: Written question 39721：现有在英者、过渡与影响评估 — https://questions-statements.parliament.uk/written-questions/detail/2026-11-02/39721
- **SRC-053**: Immigration Rules Appendix FM-SE: family members specified evidence，HC 1691 — https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-fm-se-family-members-specified-evidence
- **SRC-054**: Family Migration: Appendix FM, Appendix Adoption, Appendix Child Relative (Sponsor with protection), Adult Dependent Relative and Appendix Armed Forces – adequate maintenance and accommodation，v14.0 — https://assets.publishing.service.gov.uk/media/6b004d8a8d5e3dc4db765728/Family_Migration_-_Appendix_FM__Appendix_Adoption__Appendix_Child_Relative__Sponsor_with_protection___Adult_Dependent_Relative_and_Appendix_Armed_Forces_-_Adequate_maintenance_and_accommodation__1_.pdf
- **SRC-055**: Immigration Act 1971 s.3C: Continuation of leave pending variation decision（现行修订文本） — https://www.legislation.gov.uk/ukpga/1971/77/section/3C
- **SRC-057**: Home Office Continuous residence caseworker guidance，v10.0 — https://www.gov.uk/government/publications/continuous-residence-caseworker-guidance/continuous-residence-guidance-accessible-version
- **SRC-060**: Statement of Changes in Immigration Rules HC 590（2024-03-14）Implementation：2024-04-04 前签发 CoS 的 Skilled Worker 申请按 2024-04-03 的规则审理；APP ISL1 插入的 Appendix Immigration Salary List — https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-590-14-march-2024/statement-of-changes-to-the-immigration-rules-hc-590-14-march-2024-accessible-version
- **SRC-790**: Home Office · Dependent family members in work routes v20.0，Lead applicant immigration status、Parental relationship、Validity requirements – Settlement — https://www.gov.uk/government/publications/dependent-family-members-in-work-routes-immigration-staff-guidance/dependent-family-members-in-work-routes
- **SRC-813**: Home Affairs Committee · Earned Settlement: Examining the Government's proposed reforms: Government Response，Third Special Report of Session 2026–27，HC 801（22 页；Appendix 4 为政府对 Sixth Report of Session 2024–26，HC 1409 的 Recommendation 1–17 逐条回应） — https://committees.parliament.uk/publications/56172/standard/pdf/
- **SRC-814**: Statement of Changes in Immigration Rules HC 791（2026-12-10 提交议会，24 页）：Earned Settlement 第一阶段落入 Appendix Skilled Worker（APP SW10–SW13：SW 19.2(e)–(f)、SW 21.1–21.4、SW 23A.1–23A.7、SW 24 标题），关闭 Immigration Salary List（APP SW4–SW9、SW14–SW15、APP ISL1），新增 Appendix Temporary Shortage List（APP TSL1），以及监狱官与 Approved Premises 岗位、Eritrea 访客签证罚则、TWOV 等；Implementation 见 pp5–6 — https://assets.publishing.service.gov.uk/media/6b1a786e03ce23c9c0f8b32b/E03741972__HC_791__-_Immigration_Rules_Changes__Web_Accessible_.pdf （出版页：https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-791-10-december-2026 ）
- **SRC-815**: Explanatory Memorandum to the Statement of Changes in Immigration Rules HC 791（14 页；§5.1–5.14 Skilled Worker 的 Earned Settlement 分阶段实施，§5.21–5.26 ISL 关闭与 TSL，§6.3–6.8 各批生效日） — https://assets.publishing.service.gov.uk/media/6b1a797a9155be4b7811ed0a/E03741972__HC_791__-_EXPLANATORY_MEMORANDUM__Web_Accessible_.pdf
- **SRC-816**: Statement of Changes in Immigration Rules HC 217（2024-09-10 下令印行，78 页）：Implementation pp4–6（APP ISL1–ISL2 于 2024-10-08 生效，无过渡条款，p5）；APP ISL1–ISL2 只改 Appendix Immigration Salary List 2112、5235 两行的职业名称（p57） — https://assets.publishing.service.gov.uk/media/6874b77a2cfe301b5fb67b13/E03196141_-_HC_217_-_Immigration_Rules_Changes__Web_Accessible___1_.pdf （出版页：https://www.gov.uk/government/publications/statement-of-changes-to-the-immigration-rules-hc-217-10-september-2024 ）
- **SRC-861**: Home Office · Hong Kong British National (Overseas) route 审理指南 v15.0（59 页）：suitability p23–p24，定居 p54–p59（合格期与可以计入的路线 p54–p55，英语与 Life in the UK p55） — https://assets.publishing.service.gov.uk/media/6aa3c06b62ec7fe7bedf53bf/Hong_Kong_British_National__Overseas__route__1_.pdf （发布页：https://www.gov.uk/government/publications/hong-kong-british-national-overseas-route ）
- **SRC-862**: Written questions 52172、52594、50352：BN(O) 定居的 B2 英语，预计 2027 年 3 月改规则、2028 年 3 月生效，此前仍是 B1 — https://questions-statements.parliament.uk/written-questions/detail/2026-12-11/52172 ；https://questions-statements.parliament.uk/written-questions/detail/2026-12-14/52594 ；https://questions-statements.parliament.uk/written-questions/detail/2026-12-07/50352
- **SRC-863**: Written questions 45761、50506：BN(O) 不适用 Earned Settlement 的收入等贡献要求，仍是连续居留 5 年可以申请定居 — https://questions-statements.parliament.uk/written-questions/detail/2026-11-23/45761 ；https://questions-statements.parliament.uk/written-questions/detail/2026-12-07/50506
- **SRC-864**: Written questions 41729、42557：新的犯罪记录要求怎样适用于 BN(O) 定居（没有给生效日期） — https://questions-statements.parliament.uk/written-questions/detail/2026-11-10/41729 ；https://questions-statements.parliament.uk/written-questions/detail/2026-11-11/42557
