import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import { describe, expect, test } from 'vitest';
import { addDays, addYears } from '../src/dates';
import { evaluate } from '../src/evaluate';
import {
  activeSkilledWorkerFiveYear,
  skilledWorkerFiveYearFields,
} from '../src/rules/current-law/skilled-worker';
import type {
  ImmigrationEpisode,
  Locale,
  PersonTimeline,
  SettlementAssessment,
} from '../src/types';
import { timeline } from './helpers';
import { esP31IndividualBPartnerJoinsLater as p31b } from '../../policy-data/fixtures/es-p31-individual-b-partner-joins-later';

// Task 215: Statement of Changes HC 791 (SRC-814) for Skilled Worker
// settlement applications from 2027-01-27.

const FROM = cl.values.skilledWorkerEarnedSettlementFrom.value;
const DAY_BEFORE = addDays(FROM, -1);
const CUTOFF = cl.values.skilledWorkerTransitionalApplicationsBefore.value;

const sw = (
  validFrom: string,
  validTo: string,
  salary: number,
  socCode = '2136',
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route: 'SKILLED_WORKER',
  role: 'MAIN',
  validFrom,
  validTo,
  salary,
  socCode,
  ...extra,
});

function current(
  overrides: Partial<PersonTimeline>,
  simulationDate: string,
  locale: Locale = 'zh-CN',
  principal?: PersonTimeline,
): SettlementAssessment {
  return evaluate({
    timeline: timeline({ incomeYears: [], ...overrides }),
    simulationDate,
    locale,
    ...(principal && { principal }),
  }).byRuleSet['current-law-2026-11']!;
}

const rule = (a: SettlementAssessment, id: string) =>
  a.rules.find((r) => r.id === id);

/** Five years complete on the day before HC 791 takes effect. */
const completesBefore = (salary: number, socCode = '2136') => ({
  episodes: [
    sw('2022-01-26', '2025-01-25', salary, socCode),
    sw('2025-01-26', '2028-01-25', salary, socCode),
  ],
});

describe('effective date (SRC-814 Implementation, p6)', () => {
  test.each(['zh-CN', 'en'] as const)(
    'on %s, £45,000 settles after 5 years the day before, and needs 10 years from 2027-01-27',
    (locale) => {
      const before = current(completesBefore(45000), DAY_BEFORE, locale);
      expect(before).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: DAY_BEFORE,
      });
      expect(rule(before, 'CL-SW-FIVE-YEAR')).toBeUndefined();

      const on = current(completesBefore(45000), FROM, locale);
      expect(on).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 10,
        earliestDate: '2031-12-29',
      });
      expect(on.decidedBy).toContain('CL-SW-RESIDENCE-10Y');
      expect(rule(on, 'CL-SW-FIVE-YEAR')).toMatchObject({
        status: 'FAIL',
        explanation: expect.stringContaining(
          locale === 'en'
            ? 'salary of £45,000 is below the general salary of £50,271'
            : '年薪 £45,000，低于一般薪资门槛 £50,271',
        ),
      });
      // No refusal can predate the reform date itself.
      expect(rule(on, 'CL-SW-ONE-OFF')?.status).toBe('PASS');
      expect(rule(on, 'CL-SW-SALARY')?.assumptions?.join('')).toContain(
        'SRC-814 APP SW13',
      );
    },
  );

  test('a 5-year period completing just after the reform date can still be filed before it (CR 1.1(b))', () => {
    const a = current(
      {
        episodes: [
          sw('2022-02-10', '2025-02-09', 45000),
          sw('2025-02-10', '2028-02-09', 45000),
        ],
      },
      '2026-12-11',
    );
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2027-01-13',
    });
    expect(rule(a, 'CL-SW-FIVE-YEAR')).toBeUndefined();
  });
});

describe('SW 23A.3 rows C and D: £50,271', () => {
  test.each([
    [50271, 'LIKELY_ELIGIBLE', 5],
    [50270, 'LIKELY_NOT_ELIGIBLE', 10],
  ] as const)('£%i on 2027-01-27', (salary, outcome, years) => {
    const a = current(completesBefore(salary), FROM, 'en');
    expect(a).toMatchObject({ outcome, pathwayYears: years });
    expect(rule(a, 'CL-SW-FIVE-YEAR')?.explanation).toContain('row C');
  });

  test('row D uses Tables 1 and 1a: a high going rate still fails', () => {
    // A CoS after 2024-04-04 rules out SW 4.2(b)(ii), so only row D applies.
    const episodes = [
      sw('2024-06-01', '2027-05-31', 60000, '1111', {
        sponsorshipCertificateDate: '2024-05-01',
      }),
      sw('2027-06-01', '2030-05-31', 60000, '1111'),
    ];
    const a = current(
      {
        episodes,
        skilledWorkerFiveYear: { date: '2029-06-01', refused: false },
      },
      '2029-06-01',
      'en',
    );
    expect(rule(a, 'CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('row D'),
    });
    expect(a.pathwayYears).toBe(10);
  });
});

describe('Table 3 occupations (SW 21.3, row B)', () => {
  const nurse = (salary: number) => ({
    episodes: [
      sw('2022-02-15', '2025-02-14', salary, '2231'),
      sw('2025-02-15', '2028-02-14', salary, '2231'),
    ],
    skilledWorkerFiveYear: { date: '2027-02-15', refused: true },
  });

  test.each(['zh-CN', 'en'] as const)(
    '%s: £25,000 with the national pay going rate to confirm, outside the one-off rules',
    (locale) => {
      const a = current(nurse(31000), '2027-02-15', locale);
      expect(a.outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(rule(a, 'CL-SW-FIVE-YEAR')).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(
          locale === 'en' ? 'SW 21.3' : 'SW 21.3',
        ),
      });
      // Even a refusal does not bar a Table 3 period (SW 19.2(e)).
      expect(rule(a, 'CL-SW-ONE-OFF')).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining(
          locale === 'en' ? 'Table 3 jobs' : 'Table 3 职业',
        ),
      });
    },
  );

  test('below £25,000 the 5 years fail', () => {
    const a = current(nurse(24000), '2027-02-15', 'en');
    expect(rule(a, 'CL-SW-FIVE-YEAR')?.status).toBe('FAIL');
  });
});

describe('transitional care workers (SW 21.2(b)(i), row A)', () => {
  const care = (
    answers: PersonTimeline['skilledWorkerFiveYear'],
    from = '2023-03-01',
    first: Partial<ImmigrationEpisode> = {},
  ) => {
    const year = Number(from.slice(0, 4));
    const day = from.slice(4);
    return {
      episodes: [
        sw(from, addDays(`${year + 3}${day}`, -1), 28000, '6135', first),
        sw(
          `${year + 3}${day}`,
          addDays(`${year + 6}${day}`, -1),
          28000,
          '6135',
        ),
      ],
      skilledWorkerFiveYear: answers,
    };
  };

  test.each(['zh-CN', 'en'] as const)(
    '%s: earnings from the sponsor decide the 5 years',
    (locale) => {
      const met = current(
        care({ date: '2028-03-01', refused: false, careEarnings: true }),
        '2028-03-01',
        locale,
      );
      expect(met).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 5,
      });
      expect(rule(met, 'CL-SW-FIVE-YEAR')?.explanation).toContain(
        locale === 'en'
          ? 'row A, care worker under the transitional arrangement'
          : 'row A，过渡安排下的 care worker',
      );

      const short = current(
        care({ date: '2028-03-01', refused: false, careEarnings: false }),
        '2028-03-01',
        locale,
      );
      expect(rule(short, 'CL-SW-FIVE-YEAR')?.status).toBe('FAIL');
      expect(short.pathwayYears).toBe(10);

      const missing = current(
        care({ date: '2028-03-01', refused: false }),
        '2028-03-01',
        locale,
      );
      expect(missing.outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(rule(missing, 'CL-SW-FIVE-YEAR')?.status).toBe('UNKNOWN');
    },
  );

  test('a care worker who applied after the cut-off needs £50,271 (row C)', () => {
    const a = current(
      care(
        { date: '2030-07-01', refused: false, careEarnings: true },
        '2025-07-01',
        { sponsorshipCertificateDate: '2025-06-01' },
      ),
      '2030-07-01',
      'en',
    );
    expect(rule(a, 'CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('row C'),
    });
  });

  test('an unknown application date before the cut-off can be answered', () => {
    const facts = (appliedBefore?: boolean) =>
      care(
        {
          date: '2030-06-01',
          refused: false,
          careEarnings: true,
          appliedBefore,
        },
        '2025-06-01',
      );
    const asked = skilledWorkerFiveYearFields(
      timeline({ incomeYears: [], ...facts() }),
      '2030-06-01',
    );
    expect(asked).toMatchObject({ refused: true, appliedBefore: true });
    expect(
      rule(current(facts(), '2030-06-01'), 'CL-SW-FIVE-YEAR'),
    ).toMatchObject({
      status: 'UNKNOWN',
      assumptions: expect.arrayContaining([
        expect.stringContaining(`${CUTOFF} 之前申请获批`),
      ]),
    });
    expect(current(facts(true), '2030-06-01').outcome).toBe('LIKELY_ELIGIBLE');
    expect(
      rule(current(facts(false), '2030-06-01', 'en'), 'CL-SW-FIVE-YEAR'),
    ).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('row C'),
    });
  });

  // SW 21.2(a) (SRC-814 APP SW11): an application made before 12 May 2025.
  test('a grant from the day before the cut-off was applied for before it; one from the cut-off itself, or a CoS assigned on it, was not', () => {
    const fiveYear = (
      from: string,
      first: Partial<ImmigrationEpisode> = {},
    ) => {
      const date = addYears(from, 5);
      const facts = { date, refused: false, careEarnings: true };
      return rule(
        current(care(facts, from, first), date, 'en'),
        'CL-SW-FIVE-YEAR',
      );
    };
    expect(fiveYear(addDays(CUTOFF, -1))).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row A'),
    });
    expect(fiveYear(CUTOFF)?.status).toBe('UNKNOWN');
    const cos = (sponsorshipCertificateDate: string) =>
      fiveYear('2025-06-01', { sponsorshipCertificateDate });
    expect(cos(addDays(CUTOFF, -1))?.status).toBe('UNKNOWN');
    expect(cos(CUTOFF)).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('row C'),
    });
  });

  test('a projected filing leaves the earnings to confirm and keeps the date', () => {
    const a = current(care(undefined), '2026-12-11', 'en');
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2028-02-02',
    });
    expect(rule(a, 'CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining(
        'For the projected application on 2028-02-02',
      ),
    });
  });
});

describe('transitional Table 3a jobs (SW 21.2(b)(ii), row B)', () => {
  test('a nursing assistant from before the cut-off is on row B; one from after it is not', () => {
    const before = current(
      {
        episodes: [
          sw('2024-04-01', '2027-03-31', 27000, '6131'),
          sw('2027-04-01', '2030-03-31', 27000, '6131'),
        ],
        skilledWorkerFiveYear: { date: '2029-04-01', refused: false },
      },
      '2029-04-01',
      'en',
    );
    expect(rule(before, 'CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining('SW 21.2(b)(ii)'),
    });
    const after = current(
      {
        episodes: [
          sw('2025-09-01', '2028-08-31', 27000, '6131', {
            sponsorshipCertificateDate: '2025-08-01',
          }),
          sw('2028-09-01', '2031-08-31', 27000, '6131'),
        ],
        skilledWorkerFiveYear: { date: '2030-09-01', refused: false },
      },
      '2030-09-01',
      'en',
    );
    expect(rule(after, 'CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('£50,271'),
    });
  });
});

describe('one-off window (SW 19.2(e))', () => {
  // Five years completed on 2026-01-01; the permission held on 2027-01-27
  // ends on 2027-06-30.
  const held = (date: string, refused?: boolean) => ({
    episodes: [
      sw('2021-01-01', '2024-06-30', 60000),
      sw('2024-07-01', '2027-06-30', 60000),
      sw('2027-07-01', '2030-06-30', 60000),
    ],
    skilledWorkerFiveYear: { date, refused },
  });

  test.each(['zh-CN', 'en'] as const)(
    '%s: until the permission held on 2027-01-27 expires',
    (locale) => {
      const last = current(held('2027-06-30', false), '2027-06-30', locale);
      expect(last).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 5,
      });
      expect(rule(last, 'CL-SW-ONE-OFF')?.explanation).toContain(
        locale === 'en'
          ? 'the permission held on 2027-01-27 expires on 2027-06-30'
          : '2027-01-27 当日持有的许可于 2027-06-30 到期',
      );
      const late = current(held('2027-07-01', false), '2027-07-01', locale);
      expect(rule(late, 'CL-SW-ONE-OFF')?.status).toBe('FAIL');
      expect(late).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 10,
        earliestDate: '2030-12-04',
      });
    },
  );

  test('28 days after completing the period, when no permission held on 2027-01-27 lasts longer', () => {
    const episodes = [
      sw('2023-06-01', '2026-05-31', 60000),
      sw('2026-06-01', '2028-06-10', 60000),
      sw('2028-06-11', '2031-06-10', 60000),
    ];
    const on = (date: string) =>
      current(
        { episodes, skilledWorkerFiveYear: { date, refused: false } },
        date,
        'en',
      );
    expect(rule(on('2028-06-29'), 'CL-SW-ONE-OFF')?.status).toBe('PASS');
    expect(rule(on('2028-06-30'), 'CL-SW-ONE-OFF')?.status).toBe('FAIL');
  });

  test('a refusal since 2027-01-27 ends the 5-year route; no answer leaves it unknown', () => {
    const refused = current(held('2027-03-01', true), '2027-03-01', 'en');
    expect(rule(refused, 'CL-SW-ONE-OFF')?.status).toBe('FAIL');
    expect(refused.pathwayYears).toBe(10);
    const unanswered = current(
      { ...held('2027-03-01'), skilledWorkerFiveYear: undefined },
      '2027-03-01',
      'en',
    );
    expect(rule(unanswered, 'CL-SW-ONE-OFF')).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining('is to be confirmed'),
    });
    expect(unanswered.outcome).toBe('INSUFFICIENT_INFORMATION');
    // The refusal is one answer for every filing date (review221-7): given
    // with another date, it is read on this one too.
    expect(current(held('2027-02-01', false), '2027-03-01').outcome).toBe(
      'LIKELY_ELIGIBLE',
    );
    expect(
      rule(current(held('2027-02-01', true), '2027-03-01'), 'CL-SW-ONE-OFF')
        ?.status,
    ).toBe('FAIL');
  });
});

describe('dependants follow the principal’s 10-year route', () => {
  test('the partner applies with the principal when the principal completes 10 years', () => {
    const principal = timeline({
      incomeYears: [],
      episodes: [
        sw('2020-03-01', '2025-02-28', 40000),
        sw('2025-03-01', '2030-02-28', 40000),
      ],
      skilledWorkerFiveYear: { date: '2028-01-04', refused: false },
    });
    const forPrincipal = evaluate({
      timeline: principal,
      simulationDate: '2028-01-04',
    }).byRuleSet['current-law-2026-11']!;
    expect(forPrincipal.decidedBy).toContain('CL-SW-RESIDENCE-10Y');
    const partner = current(
      {
        episodes: [
          {
            route: 'SKILLED_WORKER',
            role: 'DEPENDANT',
            dependantOf: 'PARTNER',
            validFrom: '2021-03-01',
            validTo: '2030-02-28',
          },
        ],
      },
      '2028-01-04',
      'en',
      principal,
    );
    expect(partner.earliestDate).toBe(forPrincipal.earliestDate);
    expect(partner.decidedBy).toContain('CL-SW-PARTNER-5Y');
  });
});

describe('questions and sharing', () => {
  const facts = timeline({
    incomeYears: [],
    episodes: [
      sw('2023-03-01', '2026-02-28', 28000, '6135'),
      sw('2026-03-01', '2029-02-28', 28000, '6135'),
    ],
    skilledWorkerFiveYear: {
      date: '2028-03-01',
      refused: false,
      careEarnings: true,
    },
  });

  test('asked from the day after the reform date; the earnings only when row A can apply now', () => {
    expect(skilledWorkerFiveYearFields(facts, FROM)).toBeUndefined();
    expect(skilledWorkerFiveYearFields(facts, '2027-06-01')).toMatchObject({
      refused: true,
      appliedBefore: false,
      careEarnings: false,
    });
    expect(skilledWorkerFiveYearFields(facts, '2028-03-01')).toMatchObject({
      refused: true,
      careEarnings: true,
      confirmed: facts.skilledWorkerFiveYear,
    });
    expect(
      skilledWorkerFiveYearFields(facts, '2028-03-01'),
    ).not.toBeUndefined();
  });

  test('shared answers keep their date while the questions apply', () => {
    expect(activeSkilledWorkerFiveYear(facts, '2028-03-01')).toEqual(
      facts.skilledWorkerFiveYear,
    );
    // Another simulation date keeps the answers with their date.
    expect(activeSkilledWorkerFiveYear(facts, '2028-04-01')).toEqual(
      facts.skilledWorkerFiveYear,
    );
    // Before the reform date nothing is asked or shared.
    expect(activeSkilledWorkerFiveYear(facts, '2026-12-11')).toBeUndefined();
  });
});

describe('Immigration Salary List deleted from 2027-01-01 (APP SW9, SW14–SW15, ISL1)', () => {
  test('a care worker job still counts for SW 24.3 rows B and D after its list entry (SW 11.2)', () => {
    const care = (cos: string) =>
      current(
        {
          episodes: [
            sw('2022-09-01', '2025-08-31', 26000, '6135', {
              sponsorshipCertificateDate: '2022-08-01',
            }),
            sw('2025-09-01', '2028-08-31', 26000, '6135'),
            sw('2028-09-01', '2031-08-31', 26000, '6135', {
              sponsorshipCertificateDate: cos,
            }),
          ],
          skilledWorkerFiveYear: { date: '2029-01-01', refused: false },
        },
        '2029-01-01',
        'en',
      );
    expect(rule(care('2028-08-01'), 'CL-SW-SALARY')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row D: £25,000'),
    });
  });

  test.each(['zh-CN', 'en'] as const)(
    '%s: a listed job continued with a CoS from 2027-01-01 counts when the previous grant was on the list (SW 11.1)',
    (locale) => {
      const before = sw('2024-06-01', '2027-01-14', 41000, '2112', {
        sponsorshipCertificateDate: '2024-05-01',
      });
      const after = (previous: ImmigrationEpisode) =>
        current(
          {
            episodes: [
              previous,
              sw('2027-01-15', '2030-01-14', 41000, '2112', {
                sponsorshipCertificateDate: '2027-01-10',
              }),
            ],
          },
          '2027-01-20',
          locale,
        );
      expect(rule(after(before), 'CL-SW-SALARY')?.explanation).toContain(
        'row B',
      );
      const unknown = after({
        ...before,
        socCode: '2111',
        sponsorshipCertificateDate: undefined,
      });
      expect(rule(unknown, 'CL-SW-SALARY')?.assumptions?.join('')).toContain(
        locale === 'en'
          ? 'after HC 791 deleted Appendix Immigration Salary List'
          : 'HC 791 删除 Appendix Immigration Salary List 之后获批',
      );
    },
  );
});

describe('review215-1: paragraph numbers and sources', () => {
  test.each(['zh-CN', 'en'] as const)(
    '%s: HC 791 filings cite SW 21.4 and SW 21.4(i); earlier ones SW 21.2',
    (locale) => {
      const before = current(completesBefore(60000), DAY_BEFORE, locale);
      const on = current(completesBefore(60000), FROM, locale);
      const text = (a: SettlementAssessment, id: string) => {
        const r = rule(a, id)!;
        return r.explanation + (r.assumptions ?? []).join(' ');
      };
      expect(text(before, 'CL-SW-RESIDENCE-5Y')).toContain('SW 21.2(i)');
      expect(text(before, 'CL-SW-RESIDENCE-5Y')).not.toContain('SW 21.4');
      for (const id of ['CL-SW-RESIDENCE-5Y', 'CL-SW-RESIDENCE-10Y']) {
        expect(text(on, id)).toContain('SW 21.4(i)');
        expect(text(on, id)).not.toContain('SW 21.2');
      }
      expect(rule(on, 'CL-SW-RESIDENCE-5Y')?.sources).toContainEqual({
        srcId: 'SRC-814',
        locator: 'APP SW11, SW 21.1(a), SW 21.4, pp16–17',
      });
    },
  );
});

describe('review215-1: the refusal is asked only where it is read', () => {
  const answered = (
    episodes: ImmigrationEpisode[],
    date: string,
    refused: boolean,
  ) =>
    timeline({
      incomeYears: [],
      episodes,
      skilledWorkerFiveYear: { date, refused },
    });
  const nurse = [
    sw('2022-02-15', '2025-02-14', 31000, '2231'),
    sw('2025-02-15', '2028-02-14', 31000, '2231'),
  ];
  const late = [
    sw('2021-01-01', '2024-06-30', 60000),
    sw('2024-07-01', '2027-06-30', 60000),
    sw('2027-07-01', '2030-06-30', 60000),
  ];

  test.each([
    ['a period entirely in Table 3 jobs (SW 21.3)', nurse, '2027-02-15'],
    ['an application after the one-off deadline', late, '2027-09-01'],
  ] as const)(
    '%s: not asked, not shared, and the answer cannot change the result',
    (_, episodes, date) => {
      for (const refused of [true, false]) {
        const facts = answered([...episodes], date, refused);
        expect(skilledWorkerFiveYearFields(facts, date)?.refused ?? false).toBe(
          false,
        );
        expect(activeSkilledWorkerFiveYear(facts, date)).toBeUndefined();
      }
      const results = [true, false].map(
        (refused) =>
          evaluate({
            timeline: answered([...episodes], date, refused),
            simulationDate: date,
            locale: 'en',
          }).byRuleSet['current-law-2026-11'],
      );
      expect(results[0]).toEqual(results[1]);
      expect(
        results[0]!.rules.find((r) => r.id === 'CL-SW-ONE-OFF')?.explanation,
      ).not.toContain('refused');
    },
  );

  test('inside the window it is asked and read', () => {
    const facts = answered([...late], '2027-06-30', true);
    expect(skilledWorkerFiveYearFields(facts, '2027-06-30')?.refused).toBe(
      true,
    );
    expect(activeSkilledWorkerFiveYear(facts, '2027-06-30')).toEqual({
      date: '2027-06-30',
      refused: true,
    });
  });
});

describe('review215-1: readings of rows A and B (PD-653, PD-654)', () => {
  // A care worker whose first Skilled Worker CoS was issued after the cut-off.
  const lateCare = (salary: number) => ({
    episodes: [
      sw('2025-07-01', '2028-06-30', salary, '6135', {
        sponsorshipCertificateDate: '2025-06-01',
      }),
      sw('2028-07-01', '2031-06-30', salary, '6135'),
    ],
    skilledWorkerFiveYear: { date: '2030-07-01', refused: false },
  });

  test.each(['zh-CN', 'en'] as const)(
    '%s: at £50,271 or more the two readings differ, below they agree',
    (locale) => {
      const high = current(lateCare(55000), '2030-07-01', locale);
      expect(rule(high, 'CL-SW-FIVE-YEAR')).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-653'],
        explanation: expect.stringContaining('PD-653'),
      });
      expect(high).toMatchObject({
        outcome: 'POTENTIALLY_ELIGIBLE',
        pathwayYears: 5,
      });
      const low = current(lateCare(30000), '2030-07-01', locale);
      expect(rule(low, 'CL-SW-FIVE-YEAR')).toMatchObject({ status: 'FAIL' });
      expect(rule(low, 'CL-SW-FIVE-YEAR')?.pendingDetails).toBeUndefined();
    },
  );

  // A nursing assistant (Table 3a) who became a registered nurse (Table 3).
  const mixed = (salary: number) => ({
    episodes: [
      sw('2022-03-01', '2025-02-28', salary, '6131'),
      sw('2025-03-01', '2028-02-29', salary, '2237'),
    ],
    skilledWorkerFiveYear: { date: '2027-06-01', refused: false },
  });

  test.each(['zh-CN', 'en'] as const)(
    '%s: a period mixing Table 3 and Table 3a jobs is UNKNOWN, not FAIL',
    (locale) => {
      const a = current(mixed(35000), '2027-06-01', locale);
      expect(rule(a, 'CL-SW-FIVE-YEAR')).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-654'],
        explanation: expect.stringContaining('PD-654'),
      });
      expect(a.outcome).not.toBe('LIKELY_NOT_ELIGIBLE');
      // Below £25,000 no reading passes.
      expect(
        rule(current(mixed(24000), '2027-06-01', locale), 'CL-SW-FIVE-YEAR')
          ?.status,
      ).toBe('FAIL');
    },
  );
});

describe('review215-1: the 10-year period with other routes (PD-652)', () => {
  const gt = (validFrom: string, validTo: string): ImmigrationEpisode => ({
    route: 'GLOBAL_TALENT',
    role: 'MAIN',
    validFrom,
    validTo,
    globalTalentEndorsement: 'RESEARCH_BODY',
  });

  test.each(['zh-CN', 'en'] as const)(
    '%s: Skilled Worker time alone is judged as before; Global Talent time that moves the date is UNKNOWN',
    (locale) => {
      const swOnly = current(
        {
          episodes: [
            sw('2018-01-01', '2022-12-31', 45000),
            sw('2023-01-01', '2029-12-31', 45000),
          ],
          skilledWorkerFiveYear: { date: '2028-01-02', refused: false },
        },
        '2028-01-02',
        locale,
      );
      expect(rule(swOnly, 'CL-SW-RESIDENCE-10Y')).toMatchObject({
        status: 'PASS',
      });
      expect(
        rule(swOnly, 'CL-SW-RESIDENCE-10Y')?.pendingDetails,
      ).toBeUndefined();
      expect(swOnly).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 10,
      });

      const withTalent = current(
        {
          episodes: [
            gt('2018-01-01', '2019-12-31'),
            sw('2020-01-01', '2024-12-31', 45000),
            sw('2025-01-01', '2030-12-31', 45000),
          ],
          skilledWorkerFiveYear: { date: '2028-01-02', refused: false },
        },
        '2028-01-02',
        locale,
      );
      expect(rule(withTalent, 'CL-SW-RESIDENCE-10Y')).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-652'],
        explanation: expect.stringContaining('PD-652'),
      });
      // Long Residence counts the Global Talent time and decides here.
      expect(withTalent).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 10,
      });
      expect(withTalent.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
      expect(withTalent.decidedBy).not.toContain('CL-SW-RESIDENCE-10Y');
    },
  );
});

describe('review215-1: Immigration Salary List readings (PD-655, PD-656)', () => {
  const salary = (
    episodes: ImmigrationEpisode[],
    date: string,
    locale: Locale = 'en',
  ) =>
    rule(
      current(
        { episodes, skilledWorkerFiveYear: { date, refused: false } },
        date,
        locale,
      ),
      'CL-SW-SALARY',
    );

  test.each(['zh-CN', 'en'] as const)(
    '%s: an ISL grant with no earlier one on the list, filed after the deletion, differs by reading (PD-655)',
    (locale) => {
      const episodes = [
        sw('2025-06-01', '2028-05-31', 36000, '2136', {
          sponsorshipCertificateDate: '2025-05-15',
        }),
        sw('2028-06-01', '2031-05-31', 36000, '2112', {
          sponsorshipCertificateDate: '2026-11-01',
        }),
      ];
      // Before the deletion only the earlier rules apply.
      const earlier = salary(
        [
          episodes[0],
          {
            ...episodes[1],
            validFrom: '2026-12-01',
            sponsorshipCertificateDate: '2026-11-01',
          },
        ],
        '2026-12-15',
        locale,
      );
      expect(earlier).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining('row B'),
      });
      const after = salary(episodes, '2029-01-01', locale);
      expect(after).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-655'],
      });
      expect(after?.assumptions?.join('')).toContain('PD-655');
    },
  );

  test('a continuation of a continuation after the deletion is unsettled (PD-656)', () => {
    const episodes = [
      sw('2024-06-01', '2027-01-31', 36000, '2112', {
        sponsorshipCertificateDate: '2024-05-01',
      }),
      sw('2027-02-01', '2029-01-31', 36000, '2112', {
        sponsorshipCertificateDate: '2027-01-15',
      }),
      sw('2029-02-01', '2032-01-31', 36000, '2112', {
        sponsorshipCertificateDate: '2029-01-15',
      }),
    ];
    const result = salary(episodes, '2029-06-01');
    expect(result).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-656'],
    });
    expect(result?.assumptions?.join('')).toContain('PD-656');
  });

  // Suggestion 5 not adopted: SRC-004 SW 1.2(d) bounds the CoS by the date
  // of application, not by the grant, so the CoS date is not inferred.
  test('a care worker renewal after 2028-07-22 with no CoS date stays to be confirmed', () => {
    const result = salary(
      [
        sw('2022-09-01', '2025-08-31', 26000, '6135', {
          sponsorshipCertificateDate: '2022-08-01',
        }),
        sw('2025-09-01', '2028-08-31', 26000, '6135'),
        sw('2028-09-01', '2031-08-31', 26000, '6135'),
      ],
      '2029-01-01',
    );
    expect(result?.status).toBe('UNKNOWN');
    expect(result?.pendingDetails).toBeUndefined();
    // Started after the deletion: the note says why (task 227).
    expect(result?.assumptions?.join('')).toContain(
      'The CoS date for the latest grant is blank',
    );
  });
});

describe('review215-1: the HC 791 10-year period after an earlier-rules salary failure', () => {
  test.each(['zh-CN', 'en'] as const)(
    '%s: a 5-year filing before %s failing the salary still gets the 10-year candidate',
    (locale) => {
      // Declared off the list: the earlier list is not held (task 221
      // follow-up finding 1).
      const episodes = [
        sw('2022-01-10', '2027-03-31', 25000, '2136', {
          immigrationSalaryList: false,
        }),
      ];
      const failing = current({ episodes }, '2027-01-10', locale);
      expect(rule(failing, 'CL-SW-SALARY')?.status).toBe('FAIL');
      const ten = rule(failing, 'CL-SW-RESIDENCE-10Y');
      expect(ten?.status).toBe('FAIL');
      expect(ten?.explanation).toContain('SW 21.4');
      // The 10-year salary under SW 24.3 fails too, so Long Residence decides.
      expect(failing.pathwayYears).toBe(10);
      // A passing earlier-rules filing is unchanged: no 10-year rule.
      const passing = current(
        { episodes: [sw('2022-01-10', '2027-03-31', 45000)] },
        '2027-01-10',
        locale,
      );
      expect(passing).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2027-01-10',
      });
      expect(rule(passing, 'CL-SW-RESIDENCE-10Y')).toBeUndefined();
    },
  );

  test('so does a projected one, seen from before the filing', () => {
    const a = current(
      { episodes: [sw('2022-01-10', '2027-03-31', 25000)] },
      '2026-12-11',
      'en',
    );
    expect(rule(a, 'CL-SW-RESIDENCE-10Y')?.status).toBe('FAIL');
    expect(rule(a, 'CL-SW-FIVE-YEAR')).toBeUndefined();
  });
});

describe('review215-1: the partner after the principal settles within the window (SW 39.1(b))', () => {
  const run = (
    locale: Locale,
    partner = p31b.request.timeline,
    simulationDate = p31b.request.simulationDate,
  ) =>
    evaluate({ ...p31b.request, timeline: partner, simulationDate, locale })
      .byRuleSet['current-law-2026-11']!;

  test.each(['zh-CN', 'en'] as const)(
    '%s: P31-B applies on their own date, not via Long Residence',
    (locale) => {
      const a = run(locale);
      expect(a).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2028-03-09',
      });
      expect(a.decidedBy).toContain('CL-SW-PARTNER-5Y');
      expect(rule(a, 'CL-SW-PARTNER-5Y')?.explanation).toContain('SW 39.1(b)');
    },
  );

  test.each([
    ['before the reform date', '2021-10-06', '2026-09-08'],
    ['within the principal’s window', '2022-03-06', '2027-02-06'],
  ])('a joint day %s is unchanged (SW 39.1(a))', (_, from, date) => {
    const partner = {
      ...p31b.request.timeline,
      episodes: [{ ...p31b.request.timeline.episodes[0], validFrom: from }],
    };
    const a = run('en', partner);
    expect(a).toMatchObject({ pathwayYears: 5, earliestDate: date });
    const text = rule(a, 'CL-SW-PARTNER-5Y')?.explanation;
    expect(text).toContain('SW 39.1(a)');
    expect(text).not.toContain('SW 39.1(b)');
  });
});

describe('review215-3 decisions 1–2: a "yes" or "no" is read the three ways (PD-655)', () => {
  // Grants under the 2024 rules (row A £41,700, row B £33,400); the latest
  // grant's CoS is before the deletion, the filing after it.
  const latest = (pay: number, answer?: boolean, socCode = '2112') =>
    sw('2026-06-01', '2029-05-31', pay, socCode, {
      sponsorshipCertificateDate: '2026-05-01',
      immigrationSalaryList: answer,
    });
  const salaryAt = (episodes: ImmigrationEpisode[], locale: Locale) =>
    rule(current({ episodes }, '2028-06-01', locale), 'CL-SW-SALARY');
  const OPEN = {
    'zh-CN': '按第三种读法，上一段许可是否按清单岗位担保无法确定',
    en: 'Under the third reading, whether the previous grant was sponsored on the list cannot be established',
  };

  test.each(['zh-CN', 'en'] as const)(
    '%s: decision 1, a "yes" with the previous grant’s list status unknown is open, as when blank',
    (locale) => {
      // No SOC for the previous grant, so the third reading is open.
      const unknownPrevious = sw('2024-06-01', '2026-05-31', 36000, '2112', {
        socCode: undefined,
        sponsorshipCertificateDate: '2024-05-01',
      });
      for (const answer of [true, undefined]) {
        const between = salaryAt(
          [unknownPrevious, latest(36000, answer)],
          locale,
        );
        expect(between).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-655'],
        });
        expect(between?.assumptions?.join('')).toContain(OPEN[locale]);
        const high = salaryAt([unknownPrevious, latest(60000, answer)], locale);
        expect(high?.status).toBe('PASS');
        expect(high?.pendingDetails).toBeUndefined();
      }
      // With SW 4.2(b)(ii) also open (no CoS date for the first grant), one
      // list reading is itself open: the rows merge as for a blank answer.
      const open = (answer?: boolean) =>
        salaryAt(
          [
            { ...unknownPrevious, sponsorshipCertificateDate: undefined },
            latest(36000, answer),
          ],
          locale,
        );
      expect(open(true)).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-655'],
      });
      expect(open(true)?.explanation).toBe(open(undefined)?.explanation);
    },
  );

  test.each(['zh-CN', 'en'] as const)(
    '%s: decision 2, a "no" is checked under the third reading too',
    (locale) => {
      // The previous grant was sponsored on the list, in the same SOC.
      const listedPrevious = sw('2024-06-01', '2026-05-31', 36000, '2112', {
        sponsorshipCertificateDate: '2024-05-01',
        immigrationSalaryList: true,
      });
      expect(
        salaryAt([listedPrevious, latest(36000, false)], locale),
      ).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-655'] });
      for (const [pay, status] of [
        [60000, 'PASS'],
        [20000, 'FAIL'],
      ] as const) {
        const result = salaryAt([listedPrevious, latest(pay, false)], locale);
        expect(result?.status).toBe(status);
        expect(result?.pendingDetails).toBeUndefined();
      }
      // A job never on the list: every reading says no.
      const unlisted = salaryAt(
        [
          sw('2024-06-01', '2026-05-31', 36000, '2136', {
            sponsorshipCertificateDate: '2024-05-01',
          }),
          latest(36000, false, '2136'),
        ],
        locale,
      );
      expect(unlisted?.status).toBe('FAIL');
      expect(unlisted?.pendingDetails).toBeUndefined();
      // A "no" for a care worker job is not taken to meet SW 6.1B (SW 11.2).
      const care = salaryAt(
        [
          sw('2024-06-01', '2026-05-31', 30000, '6135', {
            sponsorshipCertificateDate: '2024-05-01',
            immigrationSalaryList: true,
          }),
          latest(30000, false, '6135'),
        ],
        locale,
      );
      expect(care?.pendingDetails).toBeUndefined();
      // Before the deletion a "no" stands.
      const before = rule(
        current(
          { episodes: [listedPrevious, latest(36000, false)] },
          '2026-12-01',
          locale,
        ),
        'CL-SW-SALARY',
      );
      expect(before?.status).toBe('FAIL');
      expect(before?.pendingDetails).toBeUndefined();
    },
  );
});

describe('review215-3 decision 6: agreeing readings are explained neutrally', () => {
  test.each(['zh-CN', 'en'] as const)(
    '%s: both row bases are shown, not only the list rows',
    (locale) => {
      // A single listed grant on £60,000: every reading passes.
      const result = rule(
        current(
          {
            episodes: [
              sw('2026-06-01', '2031-05-31', 60000, '2112', {
                sponsorshipCertificateDate: '2026-05-01',
              }),
            ],
          },
          '2029-01-01',
          locale,
        ),
        'CL-SW-SALARY',
      );
      expect(result?.status).toBe('PASS');
      expect(result?.pendingDetails).toBeUndefined();
      const text = result?.explanation ?? '';
      expect(text).toContain(
        locale === 'en'
          ? 'All readings give the same result. As a list job:'
          : '各读法结论相同。按清单岗位：',
      );
      expect(text).toContain(locale === 'en' ? 'Otherwise:' : '不按清单岗位：');
      expect(text).toContain('row A');
      expect(text).toContain('row B');
    },
  );
});

describe('review215-3 decision 4: the window bounds the partner only where it binds the principal', () => {
  const partner = (validFrom: string, validTo: string): ImmigrationEpisode => ({
    ...p31b.request.timeline.episodes[0],
    validFrom,
    validTo,
  });
  // The principal completes 5 years on 2027-08-01 and can apply from
  // 2027-07-04 under HC 791, by 2027-08-29 (SW 19.2(e)(ii)(1)).
  const principal = (socCode: string): PersonTimeline =>
    timeline({
      incomeYears: [],
      episodes: [
        sw('2022-08-01', '2025-07-31', 55000, socCode, {
          sponsorshipCertificateDate: '2022-07-01',
        }),
        sw('2025-08-01', '2027-07-31', 55000, socCode, {
          sponsorshipCertificateDate: '2025-07-01',
        }),
      ],
      skilledWorkerFiveYear: { date: '2027-03-01', refused: false },
    });
  // The partner's permission lapses on 2027-06-30; a new one starts on
  // 2027-10-01, after the window.
  const lapsed = [
    partner('2023-01-01', '2027-06-30'),
    partner('2027-10-01', '2033-09-30'),
  ];
  const partnerRule = (
    locale: Locale,
    socCode: string,
    episodes: ImmigrationEpisode[],
  ) =>
    rule(
      evaluate({
        ...p31b.request,
        principal: principal(socCode),
        timeline: { ...p31b.request.timeline, episodes },
        simulationDate: '2027-03-01',
        locale,
      }).byRuleSet['current-law-2026-11']!,
      'CL-SW-PARTNER-5Y',
    );

  test.each(['zh-CN', 'en'] as const)(
    '%s: a principal bound by the window: no partner permission in it, SW 39.1(b) only after ten years',
    (locale) => {
      const bound = partnerRule(locale, '2136', lapsed);
      expect(bound?.explanation).toContain('2032-07-04');
      expect(bound?.explanation).not.toContain('2027-08-01');
      // Held throughout, the partner can apply once they are settled.
      const throughout = [partner('2023-01-01', '2033-09-30')];
      const after = partnerRule(locale, '2136', throughout);
      expect(after?.explanation).toContain('2027-12-04');
      expect(after?.explanation).toContain('SW 39.1(b)');
      // A principal in a Table 3 job (SW 21.3) has no window and can still
      // apply on the partner's date (SW 39.1(a)).
      const exempt = partnerRule(locale, '2231', throughout);
      expect(exempt?.explanation).toContain('2027-12-04');
      expect(exempt?.explanation).not.toContain('SW 39.1(b)');
    },
  );
});

// Moved from hc791-215.test.ts (review215-3 decision 7). Task 215,
// review215-2: Statement of Changes HC 791 (SRC-814). The
// Immigration Salary List readings (PD-655), the PD-653 explanation, and the
// partner applying under SW 39.1(b). The Earned Settlement transitional
// rules are in es-transitional.test.ts.

const locales = ['zh-CN', 'en'] as const;

const salary = (episodes: ImmigrationEpisode[], date: string, locale: Locale) =>
  rule(current({ episodes }, date, locale), 'CL-SW-SALARY');

const THIRD_READING = {
  'zh-CN': '"最近一次许可"即这段许可本身',
  en: 'the "most recent permission" is the latest grant itself',
};

describe('review215-2 risk 1: three readings of the list deletion (PD-655)', () => {
  // A single grant for a job on the list (SOC 2112), its CoS before the
  // deletion; there is no earlier grant, so only the third reading differs.
  const single = (pay: number) => [
    sw('2026-06-01', '2031-05-31', pay, '2112', {
      sponsorshipCertificateDate: '2026-05-01',
    }),
  ];

  test.each(locales)(
    '%s: a single listed grant filed after the deletion takes the common result where the readings agree',
    (locale) => {
      const high = salary(single(60000), '2029-01-01', locale);
      expect(high?.status).toBe('PASS');
      expect(high?.pendingDetails).toBeUndefined();
      const text = high?.assumptions?.join('') ?? '';
      expect(text).toContain(THIRD_READING[locale]);
      expect(text).toContain(
        locale === 'en'
          ? 'All readings give the same result, which is used.'
          : '各读法结论相同，按该结论。',
      );
      expect(text).not.toContain('PD-655');
    },
  );

  test.each(locales)(
    '%s: between the list and general rows the readings differ (PD-655)',
    (locale) => {
      const mid = salary(single(36000), '2029-01-01', locale);
      expect(mid).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-655'],
      });
      const text = mid?.assumptions?.join('') ?? '';
      expect(text).toContain(THIRD_READING[locale]);
      expect(text).toContain(
        locale === 'en'
          ? 'The readings give different results (PD-655).'
          : '各读法结论不同（PD-655）。',
      );
      // Before the deletion only the earlier rules apply.
      expect(
        salary(single(36000), '2026-12-15', locale)?.pendingDetails,
      ).toBeUndefined();
    },
  );
});

describe('review215-2 risk 2: a "yes" to the list question is read the same way (PD-655)', () => {
  // The latest grant (SOC 2112) answered as on the list; the grant before
  // it (SOC 2136) was not on the list.
  const episodes = (previousOnList?: boolean) => [
    sw('2025-06-01', '2028-05-31', 36000, '2136', {
      sponsorshipCertificateDate: '2025-05-15',
      ...(previousOnList !== undefined && {
        immigrationSalaryList: previousOnList,
      }),
    }),
    sw('2028-06-01', '2031-05-31', 36000, '2112', {
      sponsorshipCertificateDate: '2026-11-01',
      immigrationSalaryList: true,
    }),
  ];

  test.each(locales)(
    '%s: answered "yes" and filed after the deletion, the readings differ as when left blank',
    (locale) => {
      const answered = salary(episodes(), '2029-01-01', locale);
      expect(answered).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-655'],
        explanation: expect.stringContaining(
          locale === 'en' ? 'As a list job:' : '按清单岗位：',
        ),
      });
      expect(answered?.assumptions?.join('')).toContain('PD-655');
      // Left blank, the same person is UNKNOWN for the same reason.
      const blank = episodes().map((e) => ({
        ...e,
        immigrationSalaryList: undefined,
      }));
      expect(salary(blank, '2029-01-01', locale)).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-655'],
      });
    },
  );

  test.each(locales)(
    '%s: with the earlier grant also on the list, every reading passes row B',
    (locale) => {
      const both = salary(episodes(true), '2029-01-01', locale);
      expect(both).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining('row B'),
      });
      expect(both?.pendingDetails).toBeUndefined();
      // Before the deletion a "yes" stands on its own.
      expect(
        salary(
          [episodes()[0], { ...episodes()[1], validFrom: '2026-12-01' }],
          '2026-12-15',
          locale,
        ),
      ).toMatchObject({ status: 'PASS' });
    },
  );
});

describe('review215-2 suggestion 1: PD-653 goes with its explanation', () => {
  // A care worker whose first Skilled Worker CoS was issued after the cut-off.
  const lateCare = (pay?: number) => ({
    episodes: [
      sw('2025-07-01', '2028-06-30', 0, '6135', {
        sponsorshipCertificateDate: '2025-06-01',
        salary: pay,
      }),
      sw('2028-07-01', '2031-06-30', 0, '6135', { salary: pay }),
    ],
    skilledWorkerFiveYear: { date: '2030-07-01', refused: false },
  });

  test.each(locales)(
    '%s: an open result under rows C and D also carries PD-653',
    (locale) => {
      const open = rule(
        current(lateCare(), '2030-07-01', locale),
        'CL-SW-FIVE-YEAR',
      );
      expect(open).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-653'],
        explanation: expect.stringContaining(
          locale === 'en'
            ? 'The first reading bars the route, and the second still depends on the items above (PD-653).'
            : '前一种读法不能按 5 年申请，后一种读法还要待上面各项确认（PD-653）。',
        ),
      });
      // A pass is still the case where the two readings differ.
      expect(
        rule(current(lateCare(55000), '2030-07-01', locale), 'CL-SW-FIVE-YEAR')
          ?.explanation,
      ).toContain(
        locale === 'en'
          ? 'The two readings differ here'
          : '原文两种读法结论不同',
      );
      // Below £25,000 no reading passes: FAIL, no PD.
      const low = rule(
        current(lateCare(24000), '2030-07-01', locale),
        'CL-SW-FIVE-YEAR',
      );
      expect(low?.status).toBe('FAIL');
      expect(low?.pendingDetails).toBeUndefined();
      expect(low?.explanation).not.toContain('PD-653');
    },
  );
});

describe('review215-2 risk 3 and suggestion 2: the partner under SW 39.1(b)', () => {
  const partnerRule = (
    locale: Locale,
    partner: PersonTimeline,
    simulationDate: string,
    principal: PersonTimeline = p31b.request.principal!,
  ) =>
    rule(
      evaluate({
        ...p31b.request,
        principal,
        timeline: partner,
        simulationDate,
        locale,
      }).byRuleSet['current-law-2026-11']!,
      'CL-SW-PARTNER-5Y',
    );
  const withEpisodes = (episodes: ImmigrationEpisode[]): PersonTimeline => ({
    ...p31b.request.timeline,
    episodes,
  });
  const partner = (validFrom: string, validTo: string): ImmigrationEpisode => ({
    ...p31b.request.timeline.episodes[0],
    validFrom,
    validTo,
  });

  test.each(locales)(
    '%s: partner permission from after the principal’s earliest filing but within the window still counts',
    (locale) => {
      // The principal can apply from 2026-03-09 until the permission held on
      // 2027-01-27 expires on 2027-04-05; the partner’s permission lapses
      // before 2026-03-09 and a new one starts on 2026-05-01.
      const gap = (from: string) =>
        withEpisodes([
          partner('2023-04-06', '2026-02-28'),
          partner(from, '2029-04-30'),
        ]);
      const within = partnerRule(locale, gap('2026-05-01'), '2026-01-15');
      expect(within?.explanation).toContain('2031-04-03');
      expect(within?.explanation).toContain('SW 39.1(b)');
      // Review215-3 decision 4: the principal's earliest filing (2026-03-09)
      // is under the earlier rules, which have no SW 19.2(e) window, so a
      // partner permission from after 2027-04-05 still counts (review215-2
      // expected FAIL here).
      const after = partnerRule(locale, gap('2027-06-01'), '2026-01-15');
      expect(after?.explanation).toContain('2032-05-04');
      expect(after?.explanation).toContain('SW 39.1(b)');
    },
  );

  test.each(locales)(
    '%s: the reason for no joint day is neutral, and the window is named only from the HC 791 date',
    (locale) => {
      const early = partnerRule(
        locale,
        p31b.request.timeline,
        p31b.request.simulationDate,
      );
      expect(early?.explanation).toContain(
        locale === 'en'
          ? 'would not meet the HC 791 requirements (SW 39.1(a))'
          : '不能满足 HC 791 的条件（SW 39.1(a)）',
      );
      expect(early?.explanation).not.toContain(
        locale === 'en' ? 'one-off window' : '一次性期限',
      );
      expect(early?.assumptions?.join('')).not.toContain('SW 19.2(e)');

      // The principal’s earliest filing on 2027-02-15 is under HC 791.
      const principal: PersonTimeline = {
        ...p31b.request.principal!,
        skilledWorkerFiveYear: { date: '2027-02-15', refused: false },
      };
      const late = partnerRule(
        locale,
        p31b.request.timeline,
        '2027-02-15',
        principal,
      );
      expect(late?.explanation).toContain('SW 39.1(b)');
      expect(late?.assumptions?.join('')).toContain(
        locale === 'en'
          ? 'within the HC 791 one-off window (SW 19.2(e))'
          : '在 HC 791 的一次性期限（SW 19.2(e)）内',
      );
    },
  );
});

// Task 221: the post-merge review of task 215.

// Problem 1: a further grant replaces the earlier one (replaceSuperseded), so
// the questions and the sharing filter read the permissions as evaluate does.
describe('task 221 problem 1: the HC 791 questions read the replaced permissions', () => {
  // Moved to a care job five months into a five-year grant.
  const moved = (answers?: PersonTimeline['skilledWorkerFiveYear']) => ({
    episodes: [
      sw('2022-01-01', '2027-01-01', 35000, '2136'),
      sw('2022-06-01', '2027-06-01', 26000, '6135'),
    ],
    skilledWorkerFiveYear: answers,
  });
  // Renewed early: the grant held on 2027-01-27 ends on 2027-05-31.
  const renewed = (answers?: PersonTimeline['skilledWorkerFiveYear']) => ({
    episodes: [
      sw('2021-01-01', '2028-01-01', 60000),
      sw('2027-06-01', '2030-06-01', 60000),
    ],
    skilledWorkerFiveYear: answers,
  });

  test.each(locales)(
    '%s: the row A earnings are asked, kept and read for a care job that replaced the earlier grant',
    (locale) => {
      const date = '2027-06-01';
      const answers = { date, refused: false, careEarnings: true };
      expect(
        skilledWorkerFiveYearFields(timeline(moved()), date),
      ).toMatchObject({ refused: true, careEarnings: true });
      expect(
        activeSkilledWorkerFiveYear(timeline(moved(answers)), date),
      ).toEqual(answers);
      const met = current(moved(answers), date, locale);
      expect(met).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 5,
      });
      expect(rule(met, 'CL-SW-FIVE-YEAR')?.explanation).toContain(
        locale === 'en'
          ? 'row A, care worker under the transitional arrangement'
          : 'row A，过渡安排下的 care worker',
      );
      // Unanswered, the earnings the engine reads are the ones asked for.
      expect(
        current(moved({ date, refused: false }), date, locale).outcome,
      ).toBe('INSUFFICIENT_INFORMATION');
    },
  );

  test.each(locales)(
    '%s: the refusal is neither asked nor kept once the replaced grant has expired',
    (locale) => {
      const date = '2027-08-01';
      expect(skilledWorkerFiveYearFields(timeline(renewed()), date)).toBe(
        undefined,
      );
      expect(
        activeSkilledWorkerFiveYear(
          timeline(renewed({ date, refused: false })),
          date,
        ),
      ).toBeUndefined();
      const late = rule(current(renewed(), date, locale), 'CL-SW-ONE-OFF');
      expect(late).toMatchObject({
        status: 'FAIL',
        explanation: expect.stringContaining('2027-05-31'),
      });
    },
  );
});

// Problem 2: a nurse (Table 3) from 2024-07-01 after another SW 21.4 route or
// another Skilled Worker job. The 5 years counted back from a day up to 28
// days after the application (CR 1.1(b)) are all in Table 3 from 2029-07-01,
// so SW 21.3 (row B) applies from 2029-06-03.
describe('task 221 problem 2: the later 5-year period in Table 3 jobs (SW 21.3, CR 1.1(b))', () => {
  const earlier = {
    'Skilled Worker 2136': sw('2022-01-01', '2024-06-30', 60000),
    'Global Talent': {
      route: 'GLOBAL_TALENT',
      role: 'MAIN',
      validFrom: '2022-01-01',
      validTo: '2024-06-30',
    } as ImmigrationEpisode,
  };
  const nurse = (first: ImmigrationEpisode, to = '2027-06-30') => ({
    episodes: [first, sw('2024-07-01', to, 35000, '2237')],
  });

  for (const [name, first] of Object.entries(earlier))
    test.each(locales)(`${name}, then Table 3 (%s)`, (locale) => {
      // From 2027-02-01 the 5-year date is projected, not the 10-year one.
      const projected = current(nurse(first), '2027-02-01', locale);
      expect(projected).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2029-06-03',
      });
      expect(projected.decidedBy).toContain('CL-SW-FIVE-YEAR');

      // A day before, the period still includes the earlier permission, so
      // the filing moves to the next day (shown as such since risk 4).
      const dayBefore = current(
        nurse(first, '2030-06-30'),
        '2029-06-02',
        locale,
      );
      expect(dayBefore).toMatchObject({
        pathwayYears: 5,
        earliestDate: '2029-06-03',
      });
      expect(rule(dayBefore, 'CL-SW-FIVE-YEAR')?.explanation).toContain(
        locale === 'en'
          ? 'For the projected application on 2029-06-03'
          : '按预计申请日 2029-06-03',
      );

      // 16 days before 2029-07-01 the period counts from 2024-07-01.
      const within = current(nurse(first, '2030-06-30'), '2029-06-15', locale);
      const fiveYear = rule(within, 'CL-SW-FIVE-YEAR');
      expect(fiveYear).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining('SW 21.3'),
      });
      expect(fiveYear?.assumptions?.join('')).toContain(
        locale === 'en'
          ? 'here the 5 years count from 2024-07-01'
          : '这里自 2024-07-01 起计 5 年',
      );
      expect(fiveYear?.sources).toContainEqual({
        srcId: 'SRC-008',
        locator: 'CR 1.1',
      });
      expect(rule(within, 'CL-SW-ONE-OFF')?.status).toBe('PASS');
    });
});

// Risk 4: the HC 791 rules shown describe the filing the 5-year candidate
// uses, also when a failing salary moves it past the reform date.
describe('task 221 risk 4: the HC 791 rules describe the filing actually used', () => {
  test.each(locales)(
    '%s: the earlier-rules filing fails on salary and a new grant files under HC 791',
    (locale) => {
      const a = current(
        {
          episodes: [
            sw('2022-01-15', '2027-01-31', 28000),
            sw('2027-02-01', '2030-01-31', 55000),
          ],
        },
        '2026-12-20',
        locale,
      );
      expect(a).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2027-02-01',
      });
      expect(rule(a, 'CL-SW-FIVE-YEAR')).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining(
          locale === 'en'
            ? 'For the projected application on 2027-02-01: row C'
            : '按预计申请日 2027-02-01：row C',
        ),
      });
      const window = rule(a, 'CL-SW-ONE-OFF');
      expect(window?.status).toBe('PASS');
      expect(window?.explanation).toContain('2027-02-12');
      expect(window?.explanation).not.toContain(
        locale === 'en' ? 'earlier rules' : '此前的 Rules',
      );
      // The 5-year period is then under HC 791 (SW 21.4).
      expect(rule(a, 'CL-SW-RESIDENCE-5Y')?.explanation).toContain('SW 21.4');
    },
  );

  test.each(locales)(
    '%s: a later SW 21.3 filing is shown, and the refusal is not asked for it',
    (locale) => {
      const episodes = [
        sw('2022-01-01', '2024-06-30', 60000),
        sw('2024-07-01', '2027-06-30', 35000, '2237'),
      ];
      const a = current({ episodes }, '2027-02-01', locale);
      expect(rule(a, 'CL-SW-FIVE-YEAR')?.explanation).toContain(
        locale === 'en'
          ? 'For the projected application on 2029-06-03: row B, the whole period in Table 3 jobs (SW 21.3)'
          : '按预计申请日 2029-06-03：row B，合格期全部为 Table 3 职业（SW 21.3）',
      );
      expect(rule(a, 'CL-SW-ONE-OFF')?.status).toBe('PASS');
      expect(
        skilledWorkerFiveYearFields(timeline({ episodes }), '2027-02-01'),
      ).toBeUndefined();
    },
  );
});

// Risk 3: a period mixing Table 3 and Table 3a jobs (PD-654) past the window
// or after a refusal stays open on that reading alone, with its PD.
describe('task 221 risk 3: the one-off window keeps PD-654 for a mixed period', () => {
  const mixed = (answers?: PersonTimeline['skilledWorkerFiveYear']) => ({
    episodes: [
      sw('2022-03-01', '2025-02-28', 35000, '6131'),
      sw('2025-03-01', '2028-02-29', 35000, '2237'),
      sw('2028-03-01', '2031-02-28', 35000, '2237'),
    ],
    skilledWorkerFiveYear: answers,
  });
  test.each(locales)(
    '%s: late or refused, the 5 years stay possible',
    (locale) => {
      for (const a of [
        current(mixed(), '2028-06-01', locale),
        current(
          mixed({ date: '2027-06-01', refused: true }),
          '2027-06-01',
          locale,
        ),
      ]) {
        expect(a).toMatchObject({
          outcome: 'POTENTIALLY_ELIGIBLE',
          pathwayYears: 5,
        });
        const window = rule(a, 'CL-SW-ONE-OFF');
        expect(window).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-654'],
          explanation: expect.stringContaining(
            locale === 'en'
              ? 'The period mixes Table 3 and Table 3a jobs'
              : '合格期混有 Table 3 与 Table 3a 职业',
          ),
        });
        expect(window?.explanation).not.toContain(
          locale === 'en'
            ? 'Unless a period entirely'
            : '若合格期全部为 Table 3',
        );
      }
    },
  );
});

// Problem 4: SW 11.1 also covers the earlier Shortage Occupation List, which
// this tool does not hold.
describe('task 221 problem 4: SW 11.1 beyond the list SRC-019 holds', () => {
  // Programmers (2136) are not on SRC-019; the earlier grant is from 2023.
  const sol = (
    previous: Partial<ImmigrationEpisode>,
    current: Partial<ImmigrationEpisode> = {
      sponsorshipCertificateDate: '2027-01-15',
    },
  ) => ({
    episodes: [
      sw('2023-01-01', '2027-01-31', 28000, '2136', previous),
      sw('2027-02-01', '2033-01-01', 28000, '2136', current),
    ],
  });
  const salaryRule = (episodes: ReturnType<typeof sol>, locale: Locale) =>
    rule(current(episodes, '2033-01-01', locale), 'CL-SW-SALARY');

  test.each(locales)(
    '%s: a previous grant on the earlier list keeps row D for the same SOC',
    (locale) => {
      expect(
        salaryRule(sol({ immigrationSalaryList: true }), locale),
      ).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining('row D'),
      });
      expect(
        salaryRule(sol({ immigrationSalaryList: false }), locale)?.status,
      ).toBe('FAIL');
      // Unanswered, the earlier list is not held: open, with no PD.
      const open = salaryRule(sol({}), locale);
      expect(open).toMatchObject({ status: 'UNKNOWN' });
      expect(open?.pendingDetails).toBeUndefined();
      expect(open?.assumptions?.join('')).toContain(
        locale === 'en'
          ? 'under the Appendix Shortage Occupation List then in force (SRC-060 APP SOL1, APP ISL1)'
          : '当时适用的是 Appendix Shortage Occupation List（SRC-060 APP SOL1、APP ISL1）',
      );
      // A grant before the deletion answered "yes", like the previous one,
      // reads the same under every reading (no PD-655).
      const both = salaryRule(
        sol(
          { immigrationSalaryList: true },
          {
            sponsorshipCertificateDate: '2026-12-01',
            immigrationSalaryList: true,
          },
        ),
        locale,
      );
      expect(both).toMatchObject({ status: 'PASS' });
      expect(both?.pendingDetails).toBeUndefined();
    },
  );
});

// Risk 5: points options D and I on a grant before the deletion show its own
// job was on the list, not that the previous grant was (PD-655 third reading).
describe('task 221 risk 5: option D or I and the third reading of the deletion', () => {
  test.each(locales)(
    '%s: option D on a grant before the deletion leaves the third reading to the previous grant',
    (locale) => {
      const option = (cos: string) => ({
        episodes: [
          sw('2025-01-01', '2035-01-01', 36000, '3411', {
            sponsorshipCertificateDate: cos,
            skilledWorkerSponsorshipException: 'OPTION_D',
          }),
        ],
      });
      expect(
        rule(
          current(option('2024-12-01'), '2035-01-01', locale),
          'CL-SW-SALARY',
        ),
      ).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-655'] });
      // A grant made under HC 791 with option D met SW 11.1 or SW 11.2.
      const after = {
        episodes: [
          sw('2027-03-01', '2037-03-01', 36000, '3411', {
            sponsorshipCertificateDate: '2027-02-01',
            skilledWorkerSponsorshipException: 'OPTION_D',
          }),
        ],
      };
      expect(
        rule(current(after, '2037-03-01', locale), 'CL-SW-SALARY'),
      ).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining('row B'),
      });
    },
  );
});

// Risk 1: the partner's grant ends with the principal's; like every other
// projected date, the SW 39.1(b) check assumes it is renewed.
describe('task 221 risk 1: the partner’s last grant is renewed for SW 39.1(b)', () => {
  test.each(locales)(
    '%s: a three-year family keeps the 5-year route',
    (locale) => {
      const principal = timeline({
        incomeYears: [],
        episodes: [sw('2024-01-01', '2026-12-31', 55000)],
      });
      const partner = current(
        {
          episodes: [
            {
              route: 'SKILLED_WORKER',
              role: 'DEPENDANT',
              dependantOf: 'PARTNER',
              validFrom: '2025-01-01',
              validTo: '2026-12-31',
            },
          ],
        },
        '2026-12-15',
        locale,
        principal,
      );
      expect(partner).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2029-12-04',
      });
      const rule5 = rule(partner, 'CL-SW-PARTNER-5Y');
      expect(rule5?.explanation).toContain('2029-12-04');
      expect(rule5?.explanation).toContain('SW 39.1(b)');
    },
  );
});

// Risk 2: a principal on the HC 791 10-year route; the partner keeps their
// own 5 years, and a child settles on the principal's 10.
describe('task 221 risk 2: dependants of a principal on the 10-year route', () => {
  const principal = timeline({
    incomeYears: [],
    episodes: [sw('2022-02-01', '2028-02-01', 45000)],
  });
  const dependant = (dependantOf: 'PARTNER' | 'PARENT') => ({
    ...(dependantOf === 'PARENT' && { dateOfBirth: '2015-01-01' }),
    episodes: [
      {
        route: 'SKILLED_WORKER' as const,
        role: 'DEPENDANT' as const,
        dependantOf,
        validFrom: '2022-02-01',
        validTo: '2028-02-01',
      },
    ],
  });

  test.each(locales)('%s: the wording and the child’s pathway', (locale) => {
    const partner = current(
      dependant('PARTNER'),
      '2027-03-01',
      locale,
      principal,
    );
    expect(partner).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2032-01-04',
    });
    expect(rule(partner, 'CL-SW-PARTNER-5Y')?.explanation).toContain(
      locale === 'en'
        ? 'based on their own 5-year and the principal applicant’s 10-year qualifying periods'
        : '按本人 5 年、主申请人 10 年的合格期',
    );

    const child = current(dependant('PARENT'), '2027-03-01', locale, principal);
    expect(child).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 10,
      earliestDate: '2032-01-04',
    });
    // Review221-1 risk: from the principal's own start, not the earlier
    // filing date less 10 years (2022-01-04 before).
    expect(child.assumptions.join('')).toContain(
      locale === 'en'
        ? 'residence continues from 2022-02-01'
        : '自 2022-02-01 起持续居留',
    );
    expect(rule(child, 'CL-SW-CHILD')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining(
        locale === 'en'
          ? 'Not yet completed by 2027-03-01'
          : '截至 2027-03-01 尚未满期',
      ),
    });
  });
});

// Suggestion 1: rows C and D name the national pay scales for Table 3a jobs
// as for Table 3 (SW 23A.3: Tables 2 to 5, and 1, 1a or 3 to 5).
describe('task 221 suggestion 1: Table 3a going rates in rows C and D', () => {
  test.each(locales)('%s: a nursing assistant on row D', (locale) => {
    const a = current(
      {
        episodes: [
          sw('2025-09-01', '2028-08-31', 60000, '6131', {
            sponsorshipCertificateDate: '2025-08-01',
          }),
          sw('2028-09-01', '2031-08-31', 60000, '6131'),
        ],
        skilledWorkerFiveYear: { date: '2030-09-01', refused: false },
      },
      '2030-09-01',
      locale,
    );
    const fiveYear = rule(a, 'CL-SW-FIVE-YEAR');
    expect(fiveYear).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-653'],
      explanation: expect.stringContaining(
        locale === 'en'
          ? 'row D, all other cases: salary of £60,000 meets the general salary of £50,271, the going rate follows the national pay scales in Tables 3 to 5'
          : 'row D，其余情形：年薪 £60,000，达到一般薪资门槛 £50,271，going rate 按 Appendix Skilled Occupations Tables 3–5 的全国薪级',
      ),
    });
    expect(fiveYear?.explanation).not.toContain('6131');
  });
});

// Suggestion 2: the Chinese wording includes the deadline day, as the code
// does (SW 19.2(e)(ii): "no later than", "on or before").
describe('task 221 suggestion 2: the deadline day is included in the Chinese wording', () => {
  test('both kinds of deadline', () => {
    const held = rule(
      current(
        {
          episodes: [
            sw('2021-01-01', '2024-06-30', 60000),
            sw('2024-07-01', '2027-06-30', 60000),
          ],
          skilledWorkerFiveYear: { date: '2027-06-30', refused: false },
        },
        '2027-06-30',
      ),
      'CL-SW-ONE-OFF',
    );
    expect(held).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining(
        '2027-01-27 当日持有的许可于 2027-06-30 到期，须在到期当日或之前申请',
      ),
    });
    const days = rule(
      current(
        { episodes: [sw('2024-01-01', '2026-12-31', 55000)] },
        '2026-12-15',
      ),
      'CL-SW-ONE-OFF',
    );
    expect(days?.explanation).toContain('即 2029-01-29 当日或之前申请');
  });
});

// Codex review of task 221 (review221-1).

// Problem 2: counted back from a date after the application (CR 1.1(b)),
// the period also includes permission recorded from the application up to
// that date, here a move out of care work or a Table 3 job.
describe('review221-1 problem 2: both ends of the period move with the date counted back from', () => {
  const moved = (
    socCode: string,
    salary: number,
    answers: PersonTimeline['skilledWorkerFiveYear'],
  ) => ({
    episodes: [
      sw('2022-02-15', '2027-02-01', salary, socCode),
      sw('2027-02-02', '2030-02-01', salary, '2136'),
    ],
    skilledWorkerFiveYear: answers,
  });
  test.each(locales)('%s: care work, then a Table 3 job', (locale) => {
    const date = '2027-01-28';
    const care = current(
      moved('6135', 26000, { date, refused: false, careEarnings: true }),
      date,
      locale,
    );
    expect(rule(care, 'CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('row C'),
    });
    expect(care.pathwayYears).not.toBe(5);
    const nurse = current(
      moved('2231', 35000, { date, refused: true }),
      date,
      locale,
    );
    // Not SW 21.3, so the one-off rules apply.
    expect(rule(nurse, 'CL-SW-ONE-OFF')?.status).toBe('FAIL');
    expect(rule(nurse, 'CL-SW-FIVE-YEAR')?.explanation).toContain('row C');
  });
});

// Problem 1: a Skilled Worker from 2022 who moved into care work in 2024.
// The continuous residence reached 5 years in 2027, the care period does
// in 2029; which one starts the SW 19.2(e)(ii) window is open (PD-662).
describe('review221-1 problem 1: two readings of when the one-off window starts (PD-662)', () => {
  const episodes = [
    sw('2022-01-01', '2023-12-31', 40000),
    sw('2024-01-01', '2027-12-31', 26000, '6135'),
    sw('2028-01-01', '2031-12-31', 26000, '6135'),
  ];
  const at = (date: string, locale: Locale) =>
    current(
      {
        episodes,
        skilledWorkerFiveYear: { date, refused: false, careEarnings: true },
      },
      date,
      locale,
    );

  test.each(locales)('%s: open between the two deadlines', (locale) => {
    const open = at('2029-01-05', locale);
    expect(open).toMatchObject({
      outcome: 'POTENTIALLY_ELIGIBLE',
      pathwayYears: 5,
    });
    const window = rule(open, 'CL-SW-ONE-OFF');
    expect(window).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-662'],
    });
    for (const text of ['2027-12-31', '2029-01-29', 'PD-662'])
      expect(window?.explanation).toContain(text);
    // After both deadlines it fails, without the PD.
    const late = rule(at('2029-03-01', locale), 'CL-SW-ONE-OFF');
    expect(late?.status).toBe('FAIL');
    expect(late?.pendingDetails).toBeUndefined();
  });

  test.each(locales)(
    '%s: the 5-year date is still projected, not the 10-year one',
    (locale) => {
      expect(current({ episodes }, '2027-06-01', locale)).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2028-12-04',
      });
    },
  );
});

// Suggestion: the residence rule describes the period of the rows applied.
// Row B (SW 21.3) counts from the Table 3 job; the SW 21.4 routes are for
// rows C and D.
describe('review221-1 suggestion: the 5-year residence follows the rows applied', () => {
  test.each(locales)(
    '%s: a nurse after another job, and rows C and D',
    (locale) => {
      const nurse = current(
        {
          episodes: [
            sw('2022-01-01', '2024-06-30', 60000),
            sw('2024-07-01', '2027-06-30', 35000, '2237'),
          ],
        },
        '2027-02-01',
        locale,
      );
      const residence = rule(nurse, 'CL-SW-RESIDENCE-5Y');
      expect(residence).toMatchObject({
        status: 'FAIL',
        explanation: expect.stringContaining(
          locale === 'en'
            ? 'Continuous Skilled Worker permission in the jobs rows A and B require (SW 21.2) since 2024-07-01: expected to complete 5 years on 2029-07-01; the earliest projected application date for the residence requirement is 2029-06-03'
            : '自 2024-07-01 起连续持所需职业（rows A、B）的 Skilled Worker 许可（SW 21.2），预计 2029-07-01 满 5 年，按 CR 1.1 最早于 2029-06-03',
        ),
      });
      expect(residence?.assumptions?.join('')).not.toContain('Global Talent');
      expect(nurse.assumptions.join('')).toContain(
        locale === 'en'
          ? 'residence continues from 2024-07-01'
          : '自 2024-07-01 起持续居留',
      );
      // Rows C and D keep the SW 21.4 routes.
      const engineer = current(
        { episodes: [sw('2022-01-01', '2027-06-30', 60000)] },
        '2027-02-01',
        locale,
      );
      expect(rule(engineer, 'CL-SW-RESIDENCE-5Y')).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining('SW 21.4'),
      });
    },
  );
});

// Problem 3: on 2027-01-28 the care worker's salary of £23,000 is below row
// A, so the candidate files on 2027-02-01 under the next grant. The answers
// are asked, kept and read for that filing.
describe('review221-1 problem 3: the answers follow the filing the candidate uses', () => {
  const episodes = [
    sw('2022-02-01', '2027-01-31', 23000, '6135'),
    sw('2027-02-01', '2030-01-31', 26500, '6135'),
  ];
  const date = '2027-01-28';
  test.each(locales)('%s: asked for 2027-02-01 and read there', (locale) => {
    expect(
      skilledWorkerFiveYearFields(timeline({ episodes }), date),
    ).toMatchObject({ date: '2027-02-01', refused: true, careEarnings: true });
    const answers = {
      date: '2027-02-01',
      refused: false,
      careEarnings: true,
    };
    expect(
      activeSkilledWorkerFiveYear(
        timeline({ episodes, skilledWorkerFiveYear: answers }),
        date,
      ),
    ).toEqual(answers);
    const a = current(
      { episodes, skilledWorkerFiveYear: answers },
      date,
      locale,
    );
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2027-02-01',
    });
    expect(rule(a, 'CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('2027-02-01'),
    });
    expect(rule(a, 'CL-SW-ONE-OFF')?.status).toBe('PASS');
    // Answers given for the simulation date are not this filing's.
    const old = current(
      {
        episodes,
        skilledWorkerFiveYear: { ...answers, date },
      },
      date,
      locale,
    );
    expect(rule(old, 'CL-SW-FIVE-YEAR')?.status).toBe('UNKNOWN');
  });
});

// Problem 5: bricklayers (5313) are on SRC-019 today, but the list then in
// force for a CoS of 2022-12-01 was the earlier Shortage Occupation List,
// which this tool does not hold, so SRC-019 cannot show the previous grant
// was on it (SW 11.1(a)).
describe('review221-1 problem 5: SRC-019 does not show a list status from before 2024-04-04', () => {
  const bricklayer = (answer?: boolean) => ({
    episodes: [
      sw('2023-01-01', '2027-01-31', 28000, '5313', {
        sponsorshipCertificateDate: '2022-12-01',
        ...(answer !== undefined && { immigrationSalaryList: answer }),
      }),
      sw('2027-02-01', '2033-01-01', 28000, '5313', {
        sponsorshipCertificateDate: '2027-01-15',
      }),
    ],
  });
  test.each(locales)('%s: open unless answered', (locale) => {
    const salary = (answer?: boolean) =>
      rule(current(bricklayer(answer), '2033-01-01', locale), 'CL-SW-SALARY');
    const open = salary();
    expect(open?.status).toBe('UNKNOWN');
    expect(open?.pendingDetails).toBeUndefined();
    expect(open?.assumptions?.join('')).toContain(
      locale === 'en'
        ? 'Appendix Shortage Occupation List then in force'
        : '当时适用的是 Appendix Shortage Occupation List',
    );
    expect(salary(false)).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('row C'),
    });
    expect(salary(true)).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row D'),
    });
  });
});

// Risk: a child's projected date rests on the principal's own qualifying
// period, so the residence it assumes starts with the principal's, on the
// 5-year route as on the 10-year one (see task 221 risk 2 above).
describe('review221-1 risk: the child’s projection starts with the principal’s period', () => {
  test.each(locales)('%s: the 5-year route', (locale) => {
    const principal = timeline({
      incomeYears: [],
      episodes: [sw('2022-02-01', '2028-02-01', 60000)],
    });
    const child = current(
      {
        dateOfBirth: '2015-01-01',
        episodes: [
          {
            route: 'SKILLED_WORKER',
            role: 'DEPENDANT',
            dependantOf: 'PARENT',
            validFrom: '2022-02-01',
            validTo: '2028-02-01',
          },
        ],
      },
      '2026-06-01',
      locale,
      principal,
    );
    expect(child).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2027-01-04',
    });
    expect(child.assumptions.join('')).toContain(
      locale === 'en'
        ? 'residence continues from 2022-02-01'
        : '自 2022-02-01 起持续居留',
    );
  });
});

// Codex review of task 221, round 2 (review221-2).

// Problem 1: a 10-day gap between the nurse's grants breaks the period
// counted back from 2029-07-01 (CR 1.1, CR 4), so SW 21.3 does not apply on
// 2029-06-03; the Table 3 period starts again on 2029-06-26.
describe('review221-2 problem 1: continuity inside the period counted back from a later day', () => {
  test.each(locales)('%s: a gap restarts the Table 3 period', (locale) => {
    const a = current(
      {
        episodes: [
          sw('2022-01-01', '2024-06-30', 60000),
          sw('2024-07-01', '2029-06-15', 35000, '2237'),
          sw('2029-06-26', '2032-06-25', 35000, '2237'),
        ],
        // Out of the UK over the gap, so section 3C does not cover it.
        absences: [{ from: '2029-06-16', to: '2029-06-25' }],
      },
      '2029-06-03',
      locale,
    );
    expect(rule(a, 'CL-SW-FIVE-YEAR')?.explanation).toContain(
      locale === 'en'
        ? 'For the projected application on 2034-05-29'
        : '按预计申请日 2034-05-29',
    );
    expect(rule(a, 'CL-SW-RESIDENCE-5Y')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('2029-06-26'),
    });
    expect(a).toMatchObject({ pathwayYears: 5, earliestDate: '2034-05-29' });
  });
});

// Problem 2: a "no" on the earnings moves the filing to the next grant on
// 2027-02-15, but the answers stay with 2027-02-01, so answering in order
// cannot make the date they are given for jump back and forth.
describe('review221-2 problem 2: answering does not move the date the answers are for', () => {
  const episodes = [
    sw('2022-02-01', '2027-02-14', 26500, '6135'),
    sw('2027-02-15', '2030-02-14', 26500, '6135'),
  ];
  const date = '2027-02-01';
  test.each(locales)('%s', (locale) => {
    const fields = (answers?: PersonTimeline['skilledWorkerFiveYear']) =>
      skilledWorkerFiveYearFields(
        timeline({ episodes, skilledWorkerFiveYear: answers }),
        date,
      );
    for (const answers of [
      undefined,
      { date, refused: false },
      { date, refused: false, careEarnings: false },
      { date, refused: false, careEarnings: true },
    ])
      expect(fields(answers)).toMatchObject({
        date,
        refused: true,
        careEarnings: true,
        confirmed: answers,
      });
    const no = current(
      {
        episodes,
        skilledWorkerFiveYear: { date, refused: false, careEarnings: false },
      },
      date,
      locale,
    );
    expect(no).toMatchObject({ pathwayYears: 5, earliestDate: '2027-02-15' });
    const yes = current(
      {
        episodes,
        skilledWorkerFiveYear: { date, refused: false, careEarnings: true },
      },
      date,
      locale,
    );
    expect(yes).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 5 });
  });
});

// Problem 3a: SRC-019 shows the list from 2025-07-22. SOC 1232 is on it, but
// was not on the list as HC 590 inserted it (SRC-060 APP ISL1), under which
// a CoS of 2024-05-01 was assessed, so SW 11.1(a) is not met. The HC 217
// version only renamed two entries (SRC-816 APP ISL1–ISL2), so the same
// holds for a CoS of 2024-11-15 (task 225; until then it stayed open).
describe('review221-2 problem 3a: SRC-019 does not confirm a grant sponsored on an earlier list', () => {
  const episodes = (
    listed?: boolean,
    from = '2024-06-01',
    cos = '2024-05-01',
  ) => [
    sw(from, '2027-01-31', 28000, '1232', {
      sponsorshipCertificateDate: cos,
      ...(listed !== undefined && { immigrationSalaryList: listed }),
    }),
    sw('2027-02-01', '2035-01-31', 28000, '1232', {
      sponsorshipCertificateDate: '2027-01-15',
    }),
  ];
  test.each(locales)('%s', (locale) => {
    const salary = (listed?: boolean, from?: string, cos?: string) =>
      rule(
        current(
          { episodes: episodes(listed, from, cos) },
          '2034-06-01',
          locale,
        ),
        'CL-SW-SALARY',
      );
    expect(salary()).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('row C'),
    });
    const hc217 = ['2024-12-01', '2024-11-15'] as const;
    expect(salary(undefined, ...hc217)).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('row C'),
    });
    expect(salary(false, ...hc217)).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('row C'),
    });
    expect(salary(true, ...hc217)).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row D'),
    });
    // From 2025-07-22 the list on SRC-019 applied.
    expect(salary(undefined, '2025-08-01', '2025-07-22')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row D'),
    });
  });
});

// Problem 3b: the later grant has no CoS date and started after the
// deletion, so it may have been made under HC 791, where SW 11.1 counts the
// job through the previous grant confirmed on the earlier list. The salary
// row stays open; a CoS date settles it either way.
describe('review221-2 problem 3b: a blank CoS does not rule out an HC 791 grant', () => {
  const episodes = (cos?: string) => [
    sw('2023-01-01', '2027-01-31', 28000, '2134', {
      immigrationSalaryList: true,
    }),
    sw(
      '2027-02-01',
      '2033-01-01',
      28000,
      '2134',
      cos ? { sponsorshipCertificateDate: cos } : {},
    ),
  ];
  test.each(locales)('%s', (locale) => {
    const salary = (cos?: string) =>
      rule(
        current({ episodes: episodes(cos) }, '2033-01-01', locale),
        'CL-SW-SALARY',
      );
    const open = salary();
    expect(open).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining('row C: £31,300'),
    });
    expect(open?.explanation).toContain('row D: £25,000');
    expect(open?.pendingDetails).toBeUndefined();
    // Started after the deletion: the note says why (task 227).
    expect(open?.assumptions?.join(' ')).toContain(
      locale === 'en' ? 'Add the CoS date' : '请补填 CoS 签发日',
    );
    expect(salary('2027-01-15')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row D'),
    });
    // A CoS before the deletion: the PD-655 readings, as before.
    expect(salary('2026-12-15')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-655'],
    });
  });
});

// Risk 1: the principal switched into a Table 3 job on 2024-07-01 and
// settles on rows A and B, so the child's projection starts there too, as on
// the principal's page.
describe('review221-2 risk 1: the child follows the principal’s Table 3 period', () => {
  test.each(locales)('%s', (locale) => {
    const principalEpisodes = [
      sw('2022-01-01', '2024-06-30', 60000),
      sw('2024-07-01', '2030-06-30', 35000, '2237'),
    ];
    const principal = timeline({
      incomeYears: [],
      episodes: principalEpisodes,
    });
    const started = (a: SettlementAssessment) =>
      a.assumptions
        .join('')
        .includes(
          locale === 'en'
            ? 'residence continues from 2024-07-01'
            : '自 2024-07-01 起持续居留',
        );
    const own = current({ episodes: principalEpisodes }, '2027-02-01', locale);
    expect(own).toMatchObject({ pathwayYears: 5, earliestDate: '2029-06-03' });
    expect(started(own)).toBe(true);
    const child = current(
      {
        dateOfBirth: '2015-01-01',
        episodes: [
          {
            route: 'SKILLED_WORKER',
            role: 'DEPENDANT',
            dependantOf: 'PARENT',
            validFrom: '2022-01-01',
            validTo: '2030-06-30',
          },
        ],
      },
      '2027-02-01',
      locale,
      principal,
    );
    expect(child).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2029-06-03',
    });
    expect(started(child)).toBe(true);
  });
});

// Risk 2: refused once, the switch to a nurse job still settles in 5 years
// once the whole period is in Table 3 (SW 21.3 lifts SW 19.2(e)), so the
// search goes on to 2029-06-03 instead of 10 years.
describe('review221-2 risk 2: a refusal leaves a later SW 21.3 date', () => {
  const episodes = [
    sw('2022-01-01', '2024-06-30', 60000),
    sw('2024-07-01', '2031-01-01', 60000, '2237'),
  ];
  test.each(locales)('%s', (locale) => {
    const answers = { date: '2027-02-01', refused: true };
    const a = current(
      { episodes, skilledWorkerFiveYear: answers },
      '2027-02-01',
      locale,
    );
    expect(a).toMatchObject({ pathwayYears: 5, earliestDate: '2029-06-03' });
    expect(rule(a, 'CL-SW-ONE-OFF')?.status).toBe('PASS');
    expect(a.assumptions.join('')).toContain(
      locale === 'en'
        ? 'residence continues from 2024-07-01'
        : '自 2024-07-01 起持续居留',
    );
    // The question stays, with its answer, on the date it was asked for.
    expect(
      skilledWorkerFiveYearFields(
        timeline({ episodes, skilledWorkerFiveYear: answers }),
        '2027-02-01',
      ),
    ).toMatchObject({ refused: true, date: '2027-02-01', confirmed: answers });
    // Without the Table 3 switch the refusal leaves 10 years.
    const other = current(
      {
        episodes: [sw('2022-01-01', '2031-01-01', 60000)],
        skilledWorkerFiveYear: answers,
      },
      '2027-02-01',
      locale,
    );
    expect(other.pathwayYears).toBe(10);
  });
});

// Suggestion: with the refusal confirmed and no SW 21.3, the refusal is the
// reason; no deadline or PD-662 reading is shown.
describe('review221-2 suggestion: a confirmed refusal is stated plainly', () => {
  test.each(locales)('%s', (locale) => {
    const a = current(
      {
        episodes: [
          sw('2022-01-01', '2023-12-31', 40000),
          sw('2024-01-01', '2027-12-31', 26000, '6135'),
          sw('2028-01-01', '2031-12-31', 26000, '6135'),
        ],
        skilledWorkerFiveYear: {
          date: '2029-01-05',
          refused: true,
          careEarnings: true,
        },
      },
      '2029-01-05',
      locale,
    );
    const oneOff = rule(a, 'CL-SW-ONE-OFF');
    expect(oneOff).toMatchObject({
      status: 'FAIL',
      explanation:
        locale === 'en'
          ? 'A Skilled Worker settlement application made on or after 2027-01-27 has been refused, so a 5-year application is no longer possible (SW 19.2(e)(i)). Settlement after 10 years remains possible (SW 21.1(b)).'
          : '已有 2027-01-27 起递交的 Skilled Worker 定居申请被拒，不能再按 5 年申请（SW 19.2(e)(i)）。之后可按 10 年合格期申请（SW 21.1(b)）。',
    });
    expect(oneOff?.pendingDetails).toBeUndefined();
    expect(a.pathwayYears).toBe(10);
  });
});

// Coordinator follow-up on the out-of-scope findings of task 221.

// Finding 3: an open list status is noted only where it can change the
// SW 24.3 result. The game's ending (2134, then 2136 from 2031) passes every
// row either way; at £28,000 the rows differ, and at £20,000 none is met.
describe('task 221 follow-up finding 3: the list status is noted only where it matters', () => {
  // The latest grant started after the deletion without a CoS date (task
  // 227).
  const open = (locale: Locale) =>
    locale === 'en'
      ? 'the start alone cannot settle which, so its ISL status is to be confirmed'
      : '仅凭起始日不能确定，ISL 资格待确认';
  const ending = (salary: number) => [
    sw('2024-01-15', '2027-01-14', 38000, '2134'),
    sw('2027-01-15', '2030-01-14', 39520, '2134'),
    sw('2030-01-15', '2031-04-14', 41101, '2134'),
    sw('2031-04-15', '2034-04-14', salary, '2136'),
    sw('2034-04-15', '2037-04-14', salary, '2136'),
  ];
  test.each(locales)('%s', (locale) => {
    const salary = (amount: number) =>
      rule(
        current({ episodes: ending(amount) }, '2035-01-15', locale),
        'CL-SW-SALARY',
      );
    const passes = salary(48000);
    expect(passes?.status).toBe('PASS');
    expect(passes?.assumptions?.join(' ')).not.toContain(open(locale));
    const fails = salary(20000);
    expect(fails?.status).toBe('FAIL');
    expect(fails?.assumptions?.join(' ')).not.toContain(open(locale));
    // Between the rows the status decides it (row C £31,300, row D £25,000).
    const between = salary(28000);
    expect(between?.status).toBe('UNKNOWN');
    expect(between?.assumptions?.join(' ')).toContain(open(locale));
  });
});

// Findings 1–2: a grant's own list status follows the list in force for its
// CoS (SW 24.3 rows B and D). HC 590's text proves it from 2024-04-04
// (SRC-060 APP ISL1), and from task 225 also for the HC 217 version that
// followed to 2025-07-21, which only renamed two entries (SRC-816 APP
// ISL1–ISL2); the earlier Shortage Occupation List is not held, so it stays
// open until answered (no PD); SRC-019 applies from 2025-07-22. At £30,000 on
// rows C and D (SW 4.2(b)(ii)) the status decides the result.
describe('task 221 follow-up findings 1–2: the list in force for the CoS', () => {
  const salary = (
    locale: Locale,
    socCode: string,
    cos: string,
    extra: Partial<ImmigrationEpisode> = {},
  ) =>
    rule(
      current(
        {
          episodes: [
            sw('2021-06-01', addDays(cos, 30), 30000, socCode, {
              sponsorshipCertificateDate: '2021-05-01',
            }),
            sw(addDays(cos, 31), '2028-12-31', 30000, socCode, {
              sponsorshipCertificateDate: cos,
              ...extra,
            }),
          ],
        },
        '2026-06-01',
        locale,
      ),
      'CL-SW-SALARY',
    );
  test.each(locales)('%s', (locale) => {
    const rowC = {
      status: 'FAIL',
      explanation: expect.stringContaining('row C'),
    };
    const rowD = {
      status: 'PASS',
      explanation: expect.stringContaining('row D'),
    };
    // HC 590's list: 2112 on it, 1232 not.
    const listed = salary(locale, '2112', '2024-06-01');
    expect(listed).toMatchObject(rowD);
    expect(listed?.assumptions?.join(' ')).toContain('SRC-060 APP ISL1');
    expect(salary(locale, '1232', '2024-06-01')).toMatchObject(rowC);
    // The HC 217 version: HC 590's list (task 225), also for a job on SRC-019.
    for (const socCode of ['1232', '2136'])
      expect(salary(locale, socCode, '2024-11-15')).toMatchObject(rowC);
    expect(salary(locale, '2112', '2024-11-15')).toMatchObject(rowD);
    expect(
      salary(locale, '1232', '2024-11-15', { immigrationSalaryList: false }),
    ).toMatchObject(rowC);
    expect(
      salary(locale, '2136', '2024-11-15', { immigrationSalaryList: true }),
    ).toMatchObject(rowD);
    // The earlier Shortage Occupation List.
    const sol = salary(locale, '2136', '2023-06-01');
    expect(sol?.status).toBe('UNKNOWN');
    expect(sol?.assumptions?.join(' ')).toContain(
      locale === 'en'
        ? 'The latest grant was made before 2024-04-04'
        : '最近一次许可在 2024-04-04 前获批',
    );
    // SRC-019 from 2025-07-22.
    expect(salary(locale, '1232', '2025-07-22')).toMatchObject(rowD);
    expect(salary(locale, '2136', '2025-07-22')).toMatchObject(rowC);
  });
});

// Codex review of task 221, round 3 (review221-3).

// Problem 3: SW 11.1(a) looks at the most recent permission before the
// grant, a gap or not; continuity only matters for SW 4.2(b)(ii).
describe('review221-3 problem 3: a gap does not drop the previous permission from SW 11.1(a)', () => {
  test.each(locales)('%s', (locale) => {
    const salary = (end: string) =>
      rule(
        current(
          {
            episodes: [
              sw('2025-08-01', end, 41000, '2112', {
                sponsorshipCertificateDate: '2025-07-23',
              }),
              sw('2027-02-01', '2032-01-31', 41000, '2112', {
                sponsorshipCertificateDate: '2027-01-15',
              }),
            ],
          },
          '2031-03-01',
          locale,
        ),
        'CL-SW-SALARY',
      );
    for (const end of ['2027-01-01', '2027-01-31'])
      expect(salary(end)).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining('row B'),
      });
  });
});

// Problem 2: without a CoS date, the start cannot exclude a CoS issued under
// the earlier list (a grant from 2024-05-01 may have one from before
// 2024-04-04), so where the two versions may differ the status stays open.
describe('review221-3 problem 2: a blank CoS keeps the earlier list version open', () => {
  test.each(locales)('%s', (locale) => {
    const middle = (extra: Partial<ImmigrationEpisode>) =>
      rule(
        current(
          {
            episodes: [
              sw('2022-01-01', '2024-04-30', 28000, '2134', {
                sponsorshipCertificateDate: '2021-12-15',
              }),
              sw('2024-05-01', '2027-01-31', 28000, '2134', extra),
              sw('2027-02-01', '2032-01-31', 28000, '2134', {
                sponsorshipCertificateDate: '2027-01-15',
              }),
            ],
          },
          '2031-03-01',
          locale,
        ),
        'CL-SW-SALARY',
      );
    const open = middle({});
    expect(open?.status).toBe('UNKNOWN');
    expect(open?.assumptions?.join(' ')).toContain(
      locale === 'en'
        ? 'The CoS date for the previous grant is blank'
        : '上一段许可未填 CoS 签发日',
    );
    // Under HC 590's list 2134 was not listed; on the old list it may be.
    expect(middle({ sponsorshipCertificateDate: '2024-04-10' })).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('row C'),
    });
    expect(middle({ sponsorshipCertificateDate: '2024-04-01' })?.status).toBe(
      'UNKNOWN',
    );
    expect(
      middle({
        sponsorshipCertificateDate: '2024-04-01',
        immigrationSalaryList: true,
      }),
    ).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row D'),
    });
    // The latest grant's own list alike: 2112 on HC 590's list, the old one
    // not held.
    const own = (extra: Partial<ImmigrationEpisode>) =>
      rule(
        current(
          {
            episodes: [
              sw('2021-06-01', '2024-04-30', 30000, '2112', {
                sponsorshipCertificateDate: '2021-05-01',
              }),
              sw('2024-05-01', '2028-12-31', 30000, '2112', extra),
            ],
          },
          '2026-06-01',
          locale,
        ),
        'CL-SW-SALARY',
      );
    expect(own({})?.status).toBe('UNKNOWN');
    expect(own({ sponsorshipCertificateDate: '2024-04-10' })).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row D'),
    });
  });
});

// Suggestion: rows B and D under HC 791 rest on SW 11.1, here the previous
// grant confirmed on the earlier list and the same SOC code, which the
// explanation names instead of SRC-019.
describe('review221-3 suggestion: the basis of row D under SW 11.1 is named', () => {
  test.each(locales)('%s', (locale) => {
    const salary = rule(
      current(
        {
          episodes: [
            sw('2022-01-01', '2024-04-30', 28000, '2134', {
              sponsorshipCertificateDate: '2021-12-15',
            }),
            sw('2024-05-01', '2027-01-31', 28000, '2134', {
              sponsorshipCertificateDate: '2024-04-01',
              immigrationSalaryList: true,
            }),
            sw('2027-02-01', '2032-01-31', 28000, '2134', {
              sponsorshipCertificateDate: '2027-01-15',
            }),
          ],
        },
        '2031-03-01',
        locale,
      ),
      'CL-SW-SALARY',
    );
    expect(salary).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row D'),
    });
    const notes = salary?.assumptions?.join(' ') ?? '';
    expect(notes).toContain(
      locale === 'en'
        ? 'the previous Skilled Worker grant is confirmed as on the list at the time, and this one keeps its SOC code, which meets SW 11.1'
        : '上一段 Skilled Worker 许可已确认在当时的清单上，这次保持同一 SOC 代码，满足 SW 11.1',
    );
    expect(notes).not.toContain('SRC-019');
  });
});

// Risk: 6131 (Table 3a), a grant without a SOC code, then 2237 (Table 3).
// The missing code may complete a mixed period (PD-654), so the 5-year
// candidate stays on 2028-06-01, as when it is filled in as 6131.
describe('review221-3 risk: a missing SOC code keeps a possible mixed period', () => {
  test.each(locales)('%s', (locale) => {
    const at = (socCode: string | null) =>
      current(
        {
          episodes: [
            sw('2022-03-01', '2023-12-31', 35000, '6131'),
            {
              ...sw('2024-01-01', '2025-02-28', 35000),
              socCode: socCode ?? undefined,
            },
            sw('2025-03-01', '2028-02-29', 35000, '2237'),
            sw('2028-03-01', '2031-02-28', 35000, '2237'),
          ],
        },
        '2028-06-01',
        locale,
      );
    for (const socCode of [null, '6131']) {
      const a = at(socCode);
      expect(a).toMatchObject({ pathwayYears: 5 });
      expect(a.earliestDate).toBeUndefined();
      expect(rule(a, 'CL-SW-FIVE-YEAR')?.pendingDetails).toContain('PD-654');
      expect(rule(a, 'CL-SW-ONE-OFF')?.pendingDetails).toContain('PD-654');
    }
    expect(rule(at(null), 'CL-SW-ONE-OFF')?.explanation).toContain(
      locale === 'en'
        ? 'The period may mix Table 3 and Table 3a jobs (a grant has no SOC 2020 code)'
        : '合格期可能混有 Table 3 与 Table 3a 职业（有许可未填 SOC 2020 代码）',
    );
  });
});

// Problem 1: a "no" on the earnings moves the candidate to the next grant on
// 2027-02-15, whose earnings are asked as a later filing, keeping the
// 2027-02-01 answers; and a candidate after the reform date is asked for
// even when the simulation date is before it.
describe('review221-3 problem 1: the filing the engine checks can be answered', () => {
  const episodes = [
    sw('2022-02-01', '2027-02-14', 26500, '6135'),
    sw('2027-02-15', '2030-02-14', 26500, '6135'),
  ];
  const first = { date: '2027-02-01', refused: false, careEarnings: false };
  test.each(locales)('%s: a later filing after a "no"', (locale) => {
    const fields = skilledWorkerFiveYearFields(
      timeline({ episodes, skilledWorkerFiveYear: first }),
      '2027-02-01',
    );
    expect(fields).toMatchObject({
      date: '2027-02-01',
      careEarnings: true,
      confirmed: first,
      later: [{ date: '2027-02-15', careEarnings: true }],
    });
    const answered = (careEarnings: boolean) =>
      current(
        {
          episodes,
          skilledWorkerFiveYear: {
            ...first,
            filings: [{ date: '2027-02-15', careEarnings }],
          },
        },
        '2027-02-01',
        locale,
      );
    const yes = answered(true);
    expect(yes).toMatchObject({ pathwayYears: 5, earliestDate: '2027-02-15' });
    expect(rule(yes, 'CL-SW-FIVE-YEAR')?.status).toBe('PASS');
    expect(answered(false).pathwayYears).toBe(10);
  });
  test.each(locales)('%s: a candidate after the reform date', (locale) => {
    const crossing = [
      sw('2022-01-15', '2027-01-31', 23000, '6135'),
      sw('2027-02-01', '2030-01-31', 29000, '6135'),
    ];
    expect(
      skilledWorkerFiveYearFields(
        timeline({ episodes: crossing }),
        '2027-01-26',
      ),
    ).toMatchObject({ date: '2027-02-01', careEarnings: true, refused: false });
    const a = current(
      {
        episodes: crossing,
        skilledWorkerFiveYear: { date: '2027-02-01', careEarnings: true },
      },
      '2027-01-26',
      locale,
    );
    expect(a).toMatchObject({ pathwayYears: 5, earliestDate: '2027-02-01' });
    expect(rule(a, 'CL-SW-FIVE-YEAR')?.status).toBe('PASS');
  });
});

// Codex review of task 221, round 4 (review221-4).

// Problem: the questionnaire on 2027-06-01 asks for 2028-12-04, after the
// last recorded grant (renewal assumed); the answers it takes are kept from
// the questions it shows, not dropped for finding no grant on that day.
describe('review221-4 problem: answers for a filing after the last grant are kept', () => {
  const episodes = [
    sw('2022-01-01', '2023-12-31', 26000),
    sw('2024-01-01', '2027-12-31', 26000, '6135'),
  ];
  test.each(locales)('%s', (locale) => {
    const answers = { date: '2028-12-04', refused: false, careEarnings: true };
    expect(
      skilledWorkerFiveYearFields(timeline({ episodes }), '2027-06-01'),
    ).toMatchObject({ date: '2028-12-04', refused: true, careEarnings: true });
    const facts = timeline({ episodes, skilledWorkerFiveYear: answers });
    const kept = activeSkilledWorkerFiveYear(facts, '2027-06-01');
    expect(kept).toEqual(answers);
    const a = current(
      { episodes, skilledWorkerFiveYear: kept },
      '2027-06-01',
      locale,
    );
    expect(rule(a, 'CL-SW-FIVE-YEAR')?.status).toBe('PASS');
    expect(rule(a, 'CL-SW-ONE-OFF')?.pendingDetails).toEqual(['PD-662']);
  });
});

// Risk 1: answered on 2027-02-01 with a later filing on 2027-02-15; moving
// the simulation date to 2027-02-15 makes it the first filing asked, and
// its answers (with the refusal answered for 2027-02-01) still count.
describe('review221-4 risk 1: a later filing answered before stays answered as the first', () => {
  const episodes = [
    sw('2022-02-01', '2027-02-14', 26500, '6135'),
    sw('2027-02-15', '2030-02-14', 26500, '6135'),
  ];
  const answers = {
    date: '2027-02-01',
    refused: false,
    careEarnings: false,
    filings: [{ date: '2027-02-15', careEarnings: true }],
  };
  test.each(locales)('%s', (locale) => {
    const facts = timeline({ episodes, skilledWorkerFiveYear: answers });
    expect(skilledWorkerFiveYearFields(facts, '2027-02-15')).toMatchObject({
      date: '2027-02-15',
      confirmed: { refused: false, careEarnings: true },
    });
    for (const date of ['2027-02-01', '2027-02-15']) {
      const kept = activeSkilledWorkerFiveYear(facts, date);
      expect(kept).toEqual(answers);
      const a = current(
        { episodes, skilledWorkerFiveYear: kept },
        date,
        locale,
      );
      expect(a).toMatchObject({ pathwayYears: 5, earliestDate: '2027-02-15' });
      expect(rule(a, 'CL-SW-FIVE-YEAR')?.status).toBe('PASS');
      expect(rule(a, 'CL-SW-ONE-OFF')?.status).toBe('PASS');
    }
  });
});

// Risk 2: the principal can apply from 2028-12-04 and, on the wider reading
// of PD-662, until 2029-01-29. The partner holds no permission from
// 2028-12-01 to 2028-12-19, so SW 39.1(b) rests on that reading: the
// 5-year path stays open with PD-662 instead of turning to 10 years.
describe('review221-4 risk 2: the partner keeps the principal’s wider window', () => {
  const principal = timeline({
    incomeYears: [],
    episodes: [
      sw('2022-01-01', '2023-12-31', 33000),
      sw('2024-01-01', '2027-12-31', 33000, '6135'),
      sw('2028-01-01', '2031-06-30', 33000, '6135'),
      // No longer a Skilled Worker once ten years are complete.
      {
        route: 'INNOVATOR_FOUNDER',
        role: 'MAIN',
        validFrom: '2031-07-01',
        validTo: '2034-06-30',
      },
    ],
  });
  const partner = (from: string): Partial<PersonTimeline> => ({
    episodes: [
      {
        route: 'SKILLED_WORKER',
        role: 'DEPENDANT',
        dependantOf: 'PARTNER',
        validFrom: '2027-02-01',
        validTo: '2028-11-30',
      },
      {
        route: 'SKILLED_WORKER',
        role: 'DEPENDANT',
        dependantOf: 'PARTNER',
        validFrom: from,
        validTo: '2032-12-31',
      },
    ],
  });
  test.each(locales)('%s', (locale) => {
    const late = current(
      partner('2028-12-20'),
      '2027-06-01',
      locale,
      principal,
    );
    expect(late).toMatchObject({ pathwayYears: 5, earliestDate: '2033-11-22' });
    expect(rule(late, 'CL-SW-PARTNER-5Y')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-662'],
      explanation: expect.stringContaining('2029-01-29'),
    });
    // Held on the principal's earliest filing: no reading needed.
    const held = current(
      partner('2028-12-04'),
      '2027-06-01',
      locale,
      principal,
    );
    expect(held.pathwayYears).toBe(5);
    expect(rule(held, 'CL-SW-PARTNER-5Y')?.pendingDetails).toBeUndefined();
  });
});

// Codex review of task 221, round 5 (review221-5).

// Risk 2: counted back from a later day, the period without the grant that
// has no SOC code fails SW 21.2(a) (CoS 2025-05-13); the earlier period
// with that grant (from 2024-05-06) may meet it, so row A stays open until
// the code is added, as it passes once it is 6135.
describe('review221-5 risk 2: a later window does not hide an open earlier one', () => {
  test.each(locales)('%s', (locale) => {
    const fiveYear = (socCode: string | null) =>
      rule(
        current(
          {
            episodes: [
              sw('2019-05-06', '2024-05-05', 26000),
              {
                ...sw('2024-05-06', '2025-05-20', 26000),
                socCode: socCode ?? undefined,
              },
              sw('2025-05-21', '2028-05-20', 26000, '6135', {
                sponsorshipCertificateDate: '2025-05-13',
              }),
              sw('2028-05-21', '2031-05-20', 26000, '6135'),
            ],
            skilledWorkerFiveYear: {
              date: '2030-05-05',
              refused: false,
              careEarnings: true,
            },
          },
          '2030-05-05',
          locale,
        ),
        'CL-SW-FIVE-YEAR',
      );
    expect(fiveYear(null)).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining('row A'),
    });
    // Row A only; out of time by now, its earnings are not asked about.
    const { explanation } = fiveYear('6135')!;
    expect(explanation).toMatch(/^row A/);
    expect(explanation).not.toContain('row C');
    expect(explanation).toContain(
      locale === 'en'
        ? 'the deadline for applying after 5 years has passed'
        : '5 年申请的期限已过',
    );
  });
});

// Coordinator's follow-up to review221-6: on 2027-02-15, a later filing of
// the answers given on 2027-02-01 with no answers of its own yet, their
// refusal answer already shows and counts there.
describe('review221-6 follow-up: the shared refusal counts on a later filing not yet answered', () => {
  const episodes = [
    sw('2022-02-01', '2027-02-14', 26500, '6135'),
    sw('2027-02-15', '2030-02-14', 26500, '6135'),
  ];
  test.each(locales)('%s', (locale) => {
    const answers = { date: '2027-02-01', refused: false, careEarnings: false };
    expect(
      skilledWorkerFiveYearFields(
        timeline({ episodes, skilledWorkerFiveYear: answers }),
        '2027-02-15',
      ),
    ).toMatchObject({
      date: '2027-02-15',
      refused: true,
      confirmed: { date: '2027-02-15', refused: false },
    });
    const a = current(
      { episodes, skilledWorkerFiveYear: answers },
      '2027-02-15',
      locale,
    );
    expect(rule(a, 'CL-SW-ONE-OFF')?.status).toBe('PASS');
    // The earnings for 2027-02-15 are still to be answered.
    expect(rule(a, 'CL-SW-FIVE-YEAR')?.status).toBe('UNKNOWN');
  });
});

// Codex review of task 221, round 7 (review221-7).

// Problem: filed on 2028-05-05, the 5 years count back from 2028-06-01 (CR
// 1.1(b)), when the last grant is the nurse job from 2028-05-20, so SW
// 21.2(b)(i) (latest job a care worker) is not met and row A does not apply.
describe('review221-7 problem: the last job is the one at the day counted back from', () => {
  test.each(locales)('%s', (locale) => {
    const a = current(
      {
        episodes: [
          sw('2023-06-01', '2028-05-19', 26000, '6135'),
          sw('2028-05-20', '2031-05-19', 35000, '2237'),
        ],
        skilledWorkerFiveYear: {
          date: '2028-05-05',
          refused: false,
          careEarnings: true,
        },
      },
      '2028-05-05',
      locale,
    );
    expect(a.outcome).not.toBe('LIKELY_ELIGIBLE');
    expect(rule(a, 'CL-SW-FIVE-YEAR')?.explanation).not.toContain('row A');
    // Still a care worker on the day counted back from: row A applies.
    const kept = current(
      {
        episodes: [
          sw('2023-06-01', '2028-06-30', 26000, '6135'),
          sw('2028-07-01', '2031-06-30', 35000, '2237'),
        ],
        skilledWorkerFiveYear: {
          date: '2028-05-05',
          refused: false,
          careEarnings: true,
        },
      },
      '2028-05-05',
      locale,
    );
    expect(rule(kept, 'CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row A'),
    });
  });
});

// Review of task 221, round 8 (review221-8, Gemini 4 Neon via agy).

// Risk 1: filed on 2028-05-15, the period completes on 2028-06-01 in the
// nurse job (2237), but on 2028-06-06, still within the 28 days of CR
// 1.1(b), the care worker job (6135) is held again: counted back from that
// day, the last grant is a care worker one (SW 21.2(b)(i)).
describe('review221-8 risk 1: a later day in the 28 days can end the period in the care job', () => {
  const episodes = [
    sw('2023-06-01', '2028-05-19', 26000, '6135'),
    sw('2028-05-20', '2028-06-05', 35000, '2237'),
    sw('2028-06-06', '2031-06-05', 26000, '6135'),
  ];
  const date = '2028-05-15';
  test.each(locales)('%s', (locale) => {
    expect(
      skilledWorkerFiveYearFields(timeline({ episodes }), date),
    ).toMatchObject({ date, careEarnings: true });
    const a = current(
      {
        episodes,
        skilledWorkerFiveYear: { date, refused: false, careEarnings: true },
      },
      date,
      locale,
    );
    expect(a).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: date,
    });
    expect(rule(a, 'CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row A'),
    });
  });
});

// Problem: before the 5-year period is complete on the simulation date only
// the refusal is asked (task 189). Answers stored for the projected filing
// count only once the simulation date reaches it: in both columns and for a
// dependant's principal, they read as unanswered until then.
describe('review221-8 problem: answers for a projected filing are read from its date', () => {
  const care = [sw('2023-03-01', '2029-02-28', 28000, '6135')];
  const projected = '2027-06-01';
  test.each(locales)('%s: the row A earnings', (locale) => {
    const answers = (careEarnings?: boolean) => ({
      episodes: care,
      skilledWorkerFiveYear: {
        date: '2028-02-02',
        refused: false,
        ...(careEarnings !== undefined && { careEarnings }),
      },
    });
    const unanswered = current(answers(), projected, locale);
    expect(unanswered).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2028-02-02',
    });
    for (const careEarnings of [false, true]) {
      expect(current(answers(careEarnings), projected, locale)).toEqual(
        unanswered,
      );
      expect(
        rule(
          current(answers(careEarnings), '2028-02-02', locale),
          'CL-SW-FIVE-YEAR',
        )?.status,
      ).toBe(careEarnings ? 'PASS' : 'FAIL');
    }
  });
  test.each(locales)('%s: the SW 21.2(a) answer, in both columns', (locale) => {
    for (const [soc, id] of [
      ['6135', 'ES-TRANSITIONAL-CARE-WORKER'],
      ['6112', 'ES-TRANSITIONAL-HEALTH-EDUCATION'],
    ] as const) {
      const run = (date: string, appliedBefore?: boolean) =>
        evaluate({
          timeline: timeline({
            incomeYears: [],
            episodes: [
              sw('2025-06-01', '2031-05-31', 28000, soc, {
                sponsorshipCertificateDate: '2025-04-01',
              }),
            ],
            skilledWorkerFiveYear: {
              date: '2030-05-04',
              refused: false,
              ...(appliedBefore !== undefined && { appliedBefore }),
            },
          }),
          simulationDate: date,
          locale,
        }).byRuleSet;
      for (const appliedBefore of [false, true]) {
        expect(run(projected, appliedBefore)).toEqual(run(projected));
        const filed = run('2030-05-04', appliedBefore);
        expect(
          filed['earned-settlement-2026-11']!.rules.find((r) => r.id === id)
            ?.status,
        ).toBe(appliedBefore ? 'PASS' : 'FAIL');
        expect(filed['current-law-2026-11']!.pathwayYears).toBe(
          appliedBefore ? undefined : 10,
        );
      }
    }
  });
  test.each(locales)('%s: a dependant’s principal', (locale) => {
    const partner: Partial<PersonTimeline> = {
      episodes: [
        {
          route: 'SKILLED_WORKER',
          role: 'DEPENDANT',
          dependantOf: 'PARTNER',
          validFrom: '2023-03-01',
          validTo: '2029-02-28',
        },
      ],
    };
    const principal = (careEarnings?: boolean) =>
      timeline({
        incomeYears: [],
        episodes: care,
        skilledWorkerFiveYear: {
          date: '2028-02-02',
          refused: false,
          ...(careEarnings !== undefined && { careEarnings }),
        },
      });
    const unanswered = current(partner, projected, locale, principal());
    for (const careEarnings of [false, true])
      expect(
        current(partner, projected, locale, principal(careEarnings)),
      ).toEqual(unanswered);
  });
});

describe('task 285: permission that ran out before the return is not in the new period (SW 21.2(a))', () => {
  const trip = { from: '2026-12-17', to: '2028-01-30' };
  const DATE = '2027-06-02';
  // A care worker since before the cut-off; the trip restarts the 5 years.
  const ending = (
    validTo: string,
    extra: Partial<ImmigrationEpisode> = {},
  ): Partial<PersonTimeline> => ({
    episodes: [sw('2022-03-24', validTo, 38519, '6136', extra)],
    absences: [trip],
  });

  test.each(locales)('%s: 10 years instead of 5, and why', (locale) => {
    const a = current(ending('2027-09-20'), DATE, locale);
    expect(a).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 10,
      earliestDate: '2038-01-02',
    });
    const five = rule(a, 'CL-SW-FIVE-YEAR')!;
    expect(five.status).toBe('FAIL');
    expect(five.explanation).toContain(
      locale === 'en'
        ? 'Why the 5-year transitional arrangement does not apply: absences over the limit restart the qualifying period on 2028-01-30. The original permission had expired by then, on 2027-09-20, and no later one is applied for before 2025-05-12, while the arrangement (care workers and Table 3a jobs) needs a permission in the period that was applied for before 2025-05-12 (SW 21.2(a)). Unless the conditions above are met, 10 years are needed (SW 21.1(b)).'
        : '不能凭过渡安排按 5 年申请的原因：离境超过上限，合格期要从 2028-01-30 重新起算；原许可到 2027-09-20 已经到期，以后的许可都不是 2025-05-12 前申请的，而过渡安排（care worker 与 Table 3a 职业）要求合格期内有 2025-05-12 前申请获批的许可（SW 21.2(a)）。不符合上面所列条件的，须满 10 年（SW 21.1(b)）。',
    );
    expect(five.sources).toContainEqual({
      srcId: 'SRC-814',
      locator: 'APP SW11, SW 21.1–21.4, pp16–17',
    });
  });

  test('it still counts when it lasts until the day of the return', () => {
    for (const soc of ['6136', '3213']) {
      const years = (validTo: string) => {
        const a = current(ending(validTo, { socCode: soc }), DATE);
        return [
          a.pathwayYears,
          /原许可到/.test(rule(a, 'CL-SW-FIVE-YEAR')!.explanation),
        ];
      };
      expect(years('2028-01-30')).toEqual([5, false]);
      expect(years('2028-01-29')).toEqual([10, true]);
    }
  });

  test('a later permission already recorded is judged on its own application', () => {
    const next = (extra: Partial<ImmigrationEpisode> = {}) => ({
      episodes: [
        sw('2022-03-24', '2027-09-20', 38519, '6136'),
        sw('2027-09-21', '2030-09-20', 38519, '6136', extra),
      ],
      absences: [trip],
    });
    const columns = (extra?: Partial<ImmigrationEpisode>) => {
      const { byRuleSet } = evaluate({
        timeline: timeline({ incomeYears: [], ...next(extra) }),
        // The absences already exceed 180 days, so both columns restart.
        simulationDate: '2027-07-01',
        locale: 'zh-CN',
      });
      return [
        rule(byRuleSet['current-law-2026-11']!, 'CL-SW-FIVE-YEAR')!,
        rule(
          byRuleSet['earned-settlement-2026-11']!,
          'ES-TRANSITIONAL-CARE-WORKER',
        )!,
      ];
    };
    // Still to start on that date, so not applied for before the cut-off,
    // unless its CoS is older.
    const planned = columns();
    expect(planned.map((r) => r.status)).toEqual(['FAIL', 'FAIL']);
    expect(planned[0].explanation).toContain(
      '离境超过上限，合格期要从 2028-01-30 重新起算，其中 2027-09-21 起的许可还没有开始，不算 2025-05-12 前申请的，而过渡安排（care worker 与 Table 3a 职业）要求合格期内有 2025-05-12 前申请获批的许可（SW 21.2(a)）。',
    );
    const open = columns({ sponsorshipCertificateDate: '2025-05-11' });
    expect(open.map((r) => r.status)).toEqual(['UNKNOWN', 'UNKNOWN']);
    expect(open[0].explanation).toContain('row A，过渡安排下的 care worker');
    const later = columns({ sponsorshipCertificateDate: '2027-08-01' });
    expect(later.map((r) => r.status)).toEqual(['FAIL', 'FAIL']);
    for (const { explanation } of [...planned, ...open, ...later])
      expect(explanation).not.toContain('已经到期');
  });

  test('declaring the renewal does not bring the 5 years back', () => {
    const renewed = ending('2027-09-20');
    renewed.episodes!.push(sw('2027-09-21', '2030-09-20', 38519, '6136'));
    expect(current(renewed, DATE)).toMatchObject({
      pathwayYears: 10,
      earliestDate: '2038-01-02',
    });
    // Once it has started, the application date is for the applicant to say.
    expect(current(renewed, '2027-09-21')).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2033-01-02',
    });
  });

  test('Table 3 jobs do not need SW 21.2(a), so they stay possible (SW 21.3)', () => {
    const nurse = current(ending('2027-09-20', { socCode: '2231' }), DATE);
    expect(nurse.pathwayYears).toBe(5);
    expect(rule(nurse, 'CL-SW-FIVE-YEAR')?.explanation).not.toContain(
      '原许可到',
    );
    const unknown = current(ending('2027-09-20', { socCode: undefined }), DATE);
    expect(rule(unknown, 'CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringMatching(
        /合格期全部为 Table 3 职业（SW 21\.3）.*原许可到 2027-09-20 已经到期/,
      ),
    });
  });

  test('a partner follows the principal to the 10-year date', () => {
    const partner = current(
      {
        episodes: [
          {
            route: 'SKILLED_WORKER',
            role: 'DEPENDANT',
            dependantOf: 'PARTNER',
            validFrom: '2022-03-24',
            validTo: '2027-09-20',
          },
        ],
        absences: [trip],
      },
      DATE,
      'zh-CN',
      timeline({ incomeYears: [], ...ending('2027-09-20') }),
    );
    const principal = current(ending('2027-09-20'), DATE);
    expect(partner.earliestDate! >= principal.earliestDate!).toBe(true);
    expect(partner.earliestDate).toBe('2038-01-02');
  });
});

describe('task 285: a start too long after the cut-off for the job on the CoS (SW 5.1(c), SW 21.2(a))', () => {
  // A CoS gives a start no more than 3 months after the application, so one
  // made on 2025-05-11 at the latest gives a start until 2025-08-11. The
  // permission itself starts on the day of the decision, which can be later.
  const care = (validFrom: string, extra: Partial<ImmigrationEpisode> = {}) =>
    sw(validFrom, '2031-12-31', 38519, '6135', extra);
  const columns = (
    timelineExtra: Partial<PersonTimeline>,
    simulationDate = '2026-12-27',
    locale: Locale = 'zh-CN',
  ) => {
    const { byRuleSet } = evaluate({
      timeline: timeline(timelineExtra),
      simulationDate,
      locale,
    });
    const law = byRuleSet['current-law-2026-11']!;
    const five = rule(law, 'CL-SW-FIVE-YEAR')!;
    const reform = rule(
      byRuleSet['earned-settlement-2026-11']!,
      'ES-TRANSITIONAL-CARE-WORKER',
    )!;
    return { law, five, reform, statuses: [five.status, reform.status] };
  };
  const hint = '可补填 2025-08-11 起那段许可的 CoS 签发日';

  test('until 2025-08-11 only the CoS date is asked for', () => {
    const { law, five, reform, statuses } = columns({
      episodes: [care('2025-08-11')],
    });
    expect(law).toMatchObject({ pathwayYears: 5, earliestDate: '2030-07-14' });
    expect(statuses).toEqual(['UNKNOWN', 'UNKNOWN']);
    expect(five.assumptions?.join()).toContain(hint);
    expect(reform.explanation).toContain(hint);
    for (const { explanation } of [five, reform])
      expect(explanation).not.toContain('多半不是');
  });

  test.each(locales)(
    '%s: from 2025-08-12 it was probably applied for later, which stays open',
    (locale) => {
      const { law, five, reform, statuses } = columns(
        { episodes: [care('2025-08-12')] },
        undefined,
        locale,
      );
      expect(law).toMatchObject({
        pathwayYears: 5,
        earliestDate: '2030-07-15',
      });
      expect(statuses).toEqual(['UNKNOWN', 'UNKNOWN']);
      const text =
        locale === 'en'
          ? 'The start date on a CoS (certificate of sponsorship) is no more than 3 months after the application (SRC-004 SW 5.1(c)), and this permission only started on 2025-08-12, so it was probably not applied for before 2025-05-12. Add its CoS issue date, or answer the question when the questionnaire asks it.'
          : 'CoS（担保证书）上的开工日不得晚于申请后 3 个月（SRC-004 SW 5.1(c)），而这段许可 2025-08-12 才开始，多半不是 2025-05-12 前申请的；请补填它的 CoS 签发日，或在问卷问到这一点时直接回答。';
      expect(five.assumptions?.join()).not.toMatch(/可补填|You can add/);
      for (const { explanation, sources } of [five, reform]) {
        expect(explanation).toContain(text);
        expect(sources).toContainEqual({
          srcId: 'SRC-004',
          locator: 'SW 5.1(c)',
        });
      }
    },
  );

  test('with an older CoS date there is nothing more to add', () => {
    const { law, five, reform, statuses } = columns({
      episodes: [
        care('2025-08-12', { sponsorshipCertificateDate: '2025-05-11' }),
      ],
    });
    expect(law.pathwayYears).toBe(5);
    expect(statuses).toEqual(['UNKNOWN', 'UNKNOWN']);
    for (const text of [
      five.explanation,
      five.assumptions?.join(),
      reform.explanation,
    ])
      expect(text).not.toMatch(/补填|多半不是/);
  });

  test('the answer decides, whatever the start date suggests', () => {
    const on = '2030-09-15';
    const episodes = [care('2025-09-15')];
    expect(
      skilledWorkerFiveYearFields(timeline({ incomeYears: [], episodes }), on),
    ).toMatchObject({ date: on, appliedBefore: true, careEarnings: true });
    const answered = (appliedBefore: boolean) =>
      columns(
        {
          episodes,
          skilledWorkerFiveYear: {
            date: on,
            appliedBefore,
            careEarnings: true,
          },
        },
        on,
      );
    expect(answered(true).statuses).toEqual(['PASS', 'PASS']);
    expect(answered(true).five.explanation).toContain(
      'row A，过渡安排下的 care worker',
    );
    expect(answered(false).statuses).toEqual(['FAIL', 'FAIL']);
  });

  test('also for a permission still to start', () => {
    // Five years are complete, but not in care work; the period counted from
    // the permission declared from 2028-06-03 would be.
    const date = '2033-05-06';
    const on = (
      skilledWorkerFiveYear?: PersonTimeline['skilledWorkerFiveYear'],
    ) =>
      current(
        {
          episodes: [
            sw('2022-02-14', '2025-11-16', 38519, '6135'),
            sw('2025-11-17', '2028-05-24', 38519, '2136'),
            sw('2028-06-03', '2029-12-29', 38519, '6135'),
          ],
          skilledWorkerFiveYear,
        },
        '2027-08-09',
      );
    const answered = (appliedBefore: boolean) =>
      on({ date, appliedBefore, careEarnings: true, refused: false });
    const [five, ten] = [
      { pathwayYears: 5, earliestDate: date },
      { pathwayYears: 10, earliestDate: '2038-05-06' },
    ];
    expect(on()).toMatchObject(ten);
    expect(answered(true)).toMatchObject(five);
    expect(rule(answered(true), 'CL-SW-FIVE-YEAR')?.status).toBe('PASS');
    expect(answered(false)).toMatchObject(ten);
  });

  test('no reason is given while the care worker row is still possible', () => {
    // The filing on 2032-11-12 still has care work until 2027-12-09 in its
    // five years; counted from the later permission alone (CR 1.1(b)), they
    // hold only one that is still to start.
    const five = rule(
      current(
        {
          episodes: [
            sw('2021-09-13', '2024-11-29', 47030, undefined, {
              socCode: undefined,
            }),
            sw('2024-11-30', '2027-12-09', 24420, '6135'),
            sw('2027-12-10', '2029-05-14', 49792, undefined, {
              socCode: undefined,
            }),
          ],
        },
        '2027-08-26',
      ),
      'CL-SW-FIVE-YEAR',
    )!;
    expect(five.explanation).toContain('按预计申请日 2032-11-12');
    expect(five.explanation).toContain('row A，过渡安排下的 care worker');
    expect(five.explanation).not.toContain('不能凭过渡安排');
  });
});
