import type { Parameter } from '../types';

// The General Scheme of the Irish Nationality and Citizenship (Amendment)
// Bill 2026 (SRC-098): a draft at pre-legislative scrutiny, not a Bill and
// not law, with no commencement date (Head 2(2), PD-490). Page numbers are
// PDF pages, which match the printed footers. Values not listed here are
// carried over from the current law (ireland2026_11).
const GENERAL_SCHEME =
  'https://assets.gov.ie/static/documents/cadca21c/General_Scheme_of_the_Irish_Nationality_and_Citizenship_Amendment_Bill_2026.pdf';
const PUBLICATION =
  'https://www.gov.ie/en/department-of-justice-home-affairs-and-migration/publications/general-scheme-of-the-irish-nationality-and-citizenship-amendment-bill-2026/';
const ISD_CALCULATOR = 'https://irishimmigration.ie/residency-calculator';
const head = (locator: string) => ({
  srcId: 'SRC-098',
  locator,
  url: GENERAL_SCHEME,
});

export const irelandGeneralScheme2026 = {
  ruleSetId: 'ie.general-scheme-2026-09',
  basedOn: 'ie.current-law-2026-11',
  asOf: '2026-11-29',
  values: {
    // The date the Department published the scheme.
    publishedOn: {
      value: '2026-09-21',
      sources: [
        {
          srcId: 'SRC-098',
          locator: 'gov.ie publication page',
          url: PUBLICATION,
        },
      ],
    },
    // Continuous residence immediately before applying, for both routes
    // (sources in the order general, spouse, as in ireland2026_11).
    continuousYears: {
      value: 2,
      sources: [
        head('Head 5 subhead 1(a): new s15(1)(c) (p7)'),
        head('Head 6 subhead 3: s15A(1)(e) "one" to "two" (p11)'),
      ],
    },
    // Then a total residence within this many years before that period...
    priorWindowYears: {
      value: { general: 10, spouse: 5 },
      sources: [
        head('Head 5 subhead 1(a): new s15(1)(c) (p7)'),
        head('Head 6 subhead 4: new s15A(1)(f) (p11)'),
      ],
    },
    // ...of six years (general) or three years (spouse), in days at 365 a
    // year as ISD counts the current periods; the strict reading adds a day
    // for each 29 February (PD-492, PD-113).
    priorResidenceDays: {
      value: { general: 2190, spouse: 1095 },
      sources: [
        head('Head 5 subhead 1(a) (p7); Head 6 subhead 4 (p11)'),
        head('Head 5 subhead 1(a): "six years" (p7)'),
        head('Head 6 subhead 4: "three years" (p11)'),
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
      sources: [
        head('Head 6 subheads 1–2: s15A(1)(c)(i)–(ii) "3" to "five" (p11)'),
      ],
    },
    // Ordinary naturalisation only: no prescribed welfare payment or housing
    // support in this many years before applying; the Minister may still
    // grant where it totals no more than `discretionMonths` (PD-493).
    selfSufficiency: {
      value: { welfareWindowYears: 2, discretionMonths: 6 },
      sources: [
        head('Head 5 subhead 3: new s15(3)(a)–(c), (4) (p8)'),
        head('Head 7: new s15F(1), (3)–(4) (p13–p14)'),
      ],
    },
    // Offences that preclude naturalisation (s15(1)(g), s15A(1)(i); PD-495).
    scheduleOffences: {
      value: [
        'Irish Nationality and Citizenship Act 1956 s29A',
        'Immigration Act 1999 ss3, 4, 8',
        'Immigration Act 2004 ss4(2), 4(5)(b)–(d), 4(6), 4(8), 6–12',
        'International Protection Act 2015 ss16, 17, 26',
        'European Communities (Free Movement of Persons) Regulations 2015 reg. 30',
        'European Union (Withdrawal Agreement) (Citizens’ Rights) Regulations 2020 reg. 21',
        'International Protection Act 2026 ss19, 32(1), 32(6), 69(6), 96, 120, 134, 155(12), 192, 209, 237(17), 275, 276, 278',
      ],
      sources: [
        head('Head 5 subhead 1(c): new s15(1)(g) (p7)'),
        head('Head 6 subhead 5: new s15A(1)(i) (p11)'),
        head('Schedule 1 (p22)'),
      ],
    },
  },
} satisfies {
  ruleSetId: string;
  basedOn: string;
  asOf: string;
  values: Record<
    string,
    Parameter<number | string | string[] | Record<string, number>>
  >;
};
