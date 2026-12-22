import type { Parameter } from '../types';

// The Irish Nationality and Citizenship (Amendment) Bill 2026 (No. 122 of
// 2026, SRC-826), as initiated: before the Dáil, not law. Residence,
// marriage, absences, immigration history and the s16A exclusions start on
// enactment; sufficient resources, debts, language and civics start by
// ministerial order (s11(3), PD-490). Page numbers are PDF pages, two more
// than the printed ones. Values not listed here are carried over from the
// current law (ireland2026_11).
const GENERAL_SCHEME =
  'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/publications/general-scheme-of-the-irish-nationality-and-citizenship-amendment-bill-2026/';
const ISD_CALCULATOR = 'https://irishimmigration.ie/residency-calculator';
const bill = (locator: string) => ({ srcId: 'SRC-826', locator });
const priorYears = { general: 6, spouse: 3 };

export const irelandBill2026 = {
  ruleSetId: 'ie.citizenship-bill-2026-12',
  basedOn: 'ie.current-law-2026-11',
  asOf: '2026-12-22',
  values: {
    // Introduced and read a second time in the Dáil; Committee and later
    // stages, the Seanad and signature are still to come.
    stage: {
      value: {
        introducedOn: '2026-12-14',
        secondStageOn: '2026-12-16',
        checkedOn: '2026-12-22',
      },
      sources: [
        bill('Bill as initiated, back cover (p14)'),
        {
          srcId: 'SRC-827',
          locator: 'Dáil 2026-12-16, Second Stage: division (Tá 125, Níl 26)',
        },
      ],
    },
    // The General Scheme the Bill replaces, for the changelog only.
    generalSchemePublishedOn: {
      value: '2026-09-21',
      sources: [
        {
          srcId: 'SRC-098',
          locator: 'gov.ie publication page',
          url: GENERAL_SCHEME,
        },
      ],
    },
    // Continuous residence immediately before applying, for both routes
    // (sources in the order general, spouse, as in ireland2026_11).
    continuousYears: {
      value: 2,
      sources: [
        bill('s4(a)(ii): new s15(1)(c) (p7)'),
        bill('s5(a)(iii): s15A(1)(e) "two years" (p9)'),
      ],
    },
    // s8 makes s15C cover the two years and leaves its days alone, so both
    // allowances are totals for the whole period.
    absenceDays: {
      value: 70,
      sources: [
        bill('s8: s15C(1)–(2) "two years’ continuous residence" (p11)'),
        { srcId: 'SRC-091', locator: 's15C(3)(a) (p23)' },
      ],
    },
    exceptionalDays: {
      value: 30,
      sources: [
        { srcId: 'SRC-091', locator: 's15C(3)(b), (5) (p23)' },
        bill('s8: s15C(1)–(2) "two years’ continuous residence" (p11)'),
      ],
    },
    // Then a total residence within this many years before that period...
    priorWindowYears: {
      value: { general: 10, spouse: 5 },
      sources: [
        bill('s4(a)(ii): new s15(1)(c) (p7)'),
        bill('s5(a)(iv): new s15A(1)(f) (p9)'),
      ],
    },
    // ...of this many years...
    priorResidenceYears: {
      value: priorYears,
      sources: [
        bill('s4(a)(ii): "six years" (p7)'),
        bill('s5(a)(iv): "3 years" (p9)'),
      ],
    },
    // ...counted in days at 365 a year as ISD counts the current periods;
    // the strict reading adds a day for each 29 February (PD-492, PD-113).
    priorResidenceDays: {
      value: {
        general: priorYears.general * 365,
        spouse: priorYears.spouse * 365,
      },
      sources: [
        bill('s4(a)(ii) (p7); s5(a)(iv) (p9)'),
        bill('s4(a)(ii): "six years" (p7)'),
        bill('s5(a)(iv): "3 years" (p9)'),
        {
          srcId: 'SRC-095',
          locator: 'Calculator: 1095 or 1096 days over 5 years',
          url: ISD_CALCULATOR,
        },
      ],
    },
    // Spouses and civil partners: married or in partnership this long.
    marriageYears: {
      value: 5,
      sources: [bill('s5(a)(ii): s15A(1)(c) "5 years" (p9)')],
    },
    // Ordinary naturalisation: when judging sufficient resources the
    // Minister may look at prescribed welfare payments or housing support
    // now or in this many years before applying, and whether past support
    // stayed within `supportMonths` (PD-493).
    sufficientResources: {
      value: { supportWindowYears: 2, supportMonths: 6 },
      sources: [
        bill('s4(a)(iii): new s15(1)(ca) (p7)'),
        bill('s4(b): new s15(1C)–(1G) (pp8–9)'),
      ],
    },
  },
} satisfies {
  ruleSetId: string;
  basedOn: string;
  asOf: string;
  values: Record<
    string,
    Parameter<number | string | Record<string, number | string>>
  >;
};
