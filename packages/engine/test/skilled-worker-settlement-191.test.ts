import { describe, expect, test } from 'vitest';
import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import { evaluate } from '../src/evaluate';
import { runRule } from '../src/rule';
import {
  clSwGoingRate,
  clSwSalary,
  skilledWorkerFiling,
} from '../src/rules/current-law/skilled-worker';
import type {
  ImmigrationEpisode,
  PersonTimeline,
  SkilledWorkerChildBirth,
  SkilledWorkerRowE,
} from '../src/types';
import { timeline } from './helpers';

const filing = '2026-12-01';
const settled: PersonTimeline['settled'] = {
  date: '2025-05-01',
  route: 'SKILLED_WORKER',
};
const birth: SkilledWorkerChildBirth = {
  bornInUk: true,
  birthCertificate: true,
  filing: {
    date: filing,
    notIndependent: true,
    care: true,
    otherParent: 'SETTLED_OR_BRITISH',
  },
};
function child(
  applicant: Partial<PersonTimeline> = {},
  parent: Partial<PersonTimeline> = {},
  simulationDate = filing,
) {
  return evaluate({
    timeline: timeline({
      dateOfBirth: '2022-05-01',
      episodes: [],
      skilledWorkerSettledChild: true,
      skilledWorkerChildBirth: birth,
      english: undefined,
      lifeInTheUk: undefined,
      ...applicant,
    }),
    principal: timeline({ settled, ...parent }),
    simulationDate,
    locale: 'en',
  }).byRuleSet['current-law-2026-11']!;
}

const childRule = (result: ReturnType<typeof child>) =>
  result.rules.find((r) => r.id === 'CL-SW-CHILD')!;

const permission: ImmigrationEpisode = {
  route: 'SKILLED_WORKER',
  role: 'DEPENDANT',
  dependantOf: 'PARENT',
  validFrom: '2025-06-01',
  validTo: '2027-04-01',
};

describe('SW 39.1(b)(ii) child settlement', () => {
  test('UK-born child can settle without holding dependant permission', () => {
    const result = child();
    expect(childRule(result).status).toBe('PASS');
    expect(result).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      earliestDate: filing,
      decidedBy: ['CL-SW-CHILD', 'CL-ENGLISH', 'CL-KOL'],
    });
  });

  test('SW 39.1(b)(i) retains eligibility and its own assumptions', () => {
    const result = child({
      episodes: [{ ...permission, validFrom: '2025-02-01' }],
      skilledWorkerSettledChild: undefined,
      skilledWorkerChildBirth: undefined,
    });
    expect(result).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: filing,
    });
    expect(childRule(result).explanation).toContain(
      'held permission as their dependent child',
    );
  });

  test('a legacy child grant starting after settlement needs birth evidence', () => {
    const applicant = {
      episodes: [permission],
      skilledWorkerSettledChild: undefined,
    };
    expect(
      childRule(child({ ...applicant, skilledWorkerChildBirth: undefined }))
        .status,
    ).toBe('UNKNOWN');
    expect(
      childRule(
        child({ ...applicant, skilledWorkerChildBirth: { bornInUk: false } }),
      ).status,
    ).toBe('FAIL');
    expect(childRule(child(applicant)).status).toBe('PASS');
  });

  test('parent route, birth order and filing in the UK matter', () => {
    expect(
      childRule(child({}, { settled: { ...settled, route: 'GLOBAL_TALENT' } }))
        .status,
    ).toBe('FAIL');
    expect(childRule(child({}, { settled: undefined })).status).toBe('UNKNOWN');
    expect(childRule(child({ dateOfBirth: '2025-05-02' })).status).toBe('FAIL');
    expect(childRule(child({ dateOfBirth: '2025-05-01' })).status).toBe(
      'UNKNOWN',
    );
    expect(
      childRule(
        child({
          absences: [{ from: '2026-11-25', to: '2026-12-03' }],
        }),
      ).status,
    ).toBe('FAIL');
  });

  test('child evidence distinguishes no, missing, discretionary and dated answers', () => {
    for (const value of [
      { ...birth, birthCertificate: false },
      { ...birth, filing: { ...birth.filing!, care: false } },
      { ...birth, filing: { ...birth.filing!, notIndependent: false } },
      { ...birth, filing: { ...birth.filing!, otherParent: 'NONE' as const } },
    ])
      expect(childRule(child({ skilledWorkerChildBirth: value })).status).toBe(
        'FAIL',
      );
    for (const value of [
      { ...birth, birthCertificate: undefined },
      {
        ...birth,
        filing: {
          ...birth.filing!,
          otherParent: 'SERIOUS_AND_COMPELLING' as const,
        },
      },
      {
        ...birth,
        filing: { ...birth.filing!, date: '2026-11-30', care: false },
      },
    ])
      expect(childRule(child({ skilledWorkerChildBirth: value })).status).toBe(
        'UNKNOWN',
      );
    for (const otherParent of [
      'SETTLING_WITH_CHILD',
      'SOLE_SURVIVING_OR_RESPONSIBILITY',
    ] as const)
      expect(
        childRule(
          child({
            skilledWorkerChildBirth: {
              ...birth,
              filing: { ...birth.filing!, otherParent },
            },
          }),
        ).status,
      ).toBe('PASS');
  });

  test('adult child needs a last child grant within the CHI 1.2 window', () => {
    const adult = {
      dateOfBirth: '2008-12-01',
      skilledWorkerChildBirth: {
        ...birth,
        filing: { ...birth.filing!, care: undefined },
      },
      english: { cefrLevel: 'B1' as const },
      lifeInTheUk: { passed: true as const },
    };
    expect(childRule(child(adult)).status).toBe('FAIL');
    const withGrant = (validTo: string) =>
      child({ ...adult, episodes: [{ ...permission, validTo }] });
    expect(childRule(withGrant('2026-11-17')).status).toBe('PASS');
    expect(childRule(withGrant('2026-11-16')).status).toBe('UNKNOWN');
    expect(withGrant('2026-11-17').outcome).toBe('LIKELY_ELIGIBLE');
  });
});

const evidence: SkilledWorkerRowE = {
  date: filing,
  qualifying: true,
  transitionSoc: false,
  weeklyHours: 37.5,
  eligiblePay: 30000,
  eligibleAllowances: 0,
  payPeriodsMet: true,
};

const tier2: ImmigrationEpisode = {
  role: 'MAIN',
  route: 'SKILLED_WORKER',
  validFrom: '2020-11-15',
  validTo: '2021-12-31',
};

function salary(
  socCode: string,
  answers: SkilledWorkerRowE | undefined = evidence,
  date = filing,
) {
  const context = {
    simulationDate: date,
    locale: 'en' as const,
    timeline: timeline({
      episodes: [
        tier2,
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2022-01-01',
          validTo: '2027-01-01',
          salary: 31000,
          socCode,
          // Off the Shortage Occupation List then in force, which this tool
          // does not hold (task 221 follow-up finding 1).
          immigrationSalaryList: false,
          skilledWorkerRowE: answers,
        },
      ],
    }),
  };
  return [runRule(clSwSalary, context), runRule(clSwGoingRate, context)];
}

describe('SW 24.3 row E salary', () => {
  test.each([
    ['2114', '2113', 27190],
    ['2162', '2119', 27190],
    ['2162', '2311', 30940],
    ['2311', '2311', 30940],
  ])(
    'uses full SW 14.5(c) rate for %s from %s only before the cutoff',
    (current, previous, pay) => {
      const before = '2026-11-30';
      const answers = {
        ...evidence,
        transitionSoc: previous,
        eligiblePay: pay,
      };
      expect(
        salary(current, { ...answers, date: before }, before).map(
          (r) => r.status,
        ),
      ).toEqual(['PASS', 'PASS']);
      const after = salary(current, answers);
      expect(after.map((r) => r.status)).toEqual(['PASS', 'FAIL']);
      expect(after[1].explanation).toContain(
        'Appendix Skilled Occupations Table 2',
      );
    },
  );

  test('row E ordinary rates include Tables 2, 2aa, 2a and national pay scales', () => {
    expect(salary('2114')[1]).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('Table 2 threshold'),
    });
    expect(salary('1150')[1]).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('Table 2aa'),
    });
    expect(salary('3214')[1].status).toBe('UNKNOWN');
    expect(
      salary('3214', { ...evidence, sameSponsor: true, eligiblePay: 31300 })[1],
    ).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('Table 2a'),
    });
    expect(salary('2231')[1].status).toBe('UNKNOWN');
    expect(
      salary('2231', {
        ...evidence,
        nationalPayRateId: 'afc-5-1',
        weeklyHours: 30,
      })[1],
    ).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('Table 4 (Scotland'),
    });
    expect(
      salary('3213', { ...evidence, nationalPayRateId: 'afc-6-1' })[1],
    ).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('Table 4 (Scotland'),
    });
  });

  test('Tables 3, 3a, 4 and 5 select the published rate and its own working basis', () => {
    expect(
      salary('2253', {
        ...evidence,
        nationalPayRateId: 'dental-foundation-0',
        weeklyHours: 30,
        eligiblePay: 32975.99,
      })[1].status,
    ).toBe('FAIL');
    expect(
      salary('2253', {
        ...evidence,
        nationalPayRateId: 'dental-foundation-0',
        weeklyHours: 30,
        eligiblePay: 32976,
      })[1],
    ).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('Table 3 (England'),
    });
    expect(
      salary('6112', {
        ...evidence,
        nationalPayRateId: 'classroom-assistant',
        nationalFte: 0.75,
        eligiblePay: 17742,
      })[1],
    ).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('Table 3a'),
    });
    expect(
      salary('2231', {
        ...evidence,
        nationalPayRateId: 'afc-5-1',
        weeklyHours: 37,
        eligiblePay: 31892,
      })[1].status,
    ).toBe('PASS');
    expect(
      salary('2314', {
        ...evidence,
        nationalPayRateId: 'teacher-qualified-7',
        nationalFte: 0.8,
        eligiblePay: 31012.8,
      })[1],
    ).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('Table 5 (Inner London'),
    });
    expect(
      salary('2314', {
        ...evidence,
        nationalPayRateId: 'teacher-qualified-7',
      })[1].status,
    ).toBe('UNKNOWN');
    expect(
      salary('2253', { ...evidence, nationalPayRateId: 'afc-5-1' })[1].status,
    ).toBe('UNKNOWN');
  });

  test('an unknown pre-cutoff transition is material only if applicable rates disagree', () => {
    const date = '2026-11-30';
    const answers = { ...evidence, transitionSoc: undefined, date };
    expect(salary('2114', answers, date)[1].status).toBe('UNKNOWN');
    expect(
      salary('2114', { ...answers, eligiblePay: 50000 }, date)[1].status,
    ).toBe('PASS');
    expect(
      salary('2114', { ...answers, eligiblePay: 27000 }, date)[1].status,
    ).toBe('FAIL');
    expect(
      salary('2114', { ...answers, transitionSoc: false }, date)[1].status,
    ).toBe('FAIL');
  });

  test('row E prorates going rates for all hours and caps general pay separately', () => {
    const [general, going] = salary('2114', {
      ...evidence,
      weeklyHours: 60,
      cappedPay: 24999,
      eligiblePay: 66400,
    });
    expect(general.status).toBe('FAIL');
    expect(going.status).toBe('PASS');
    expect(
      salary('2114', {
        ...evidence,
        weeklyHours: 60,
        cappedPay: 25000,
        eligiblePay: 66399,
      }).map((r) => r.status),
    ).toEqual(['PASS', 'FAIL']);
    expect(
      salary('2114', {
        ...evidence,
        weeklyHours: 20,
        eligiblePay: 24999,
      }).map((r) => r.status),
    ).toEqual(['FAIL', 'PASS']);
    expect(
      salary('2114', {
        ...evidence,
        weeklyHours: 20,
        eligiblePay: 25000,
        payPeriodsMet: false,
      }).map((r) => r.status),
    ).toEqual(['PASS', 'FAIL']);
  });

  test('SW 14.5(a) adds only confirmed eligible allowances before the cutoff', () => {
    const before = '2026-11-30';
    const pay = {
      ...evidence,
      eligiblePay: 24000,
      eligibleAllowances: 3300,
      transitionSoc: '2113',
    };
    expect(
      salary('2114', { ...pay, date: before }, before).map((r) => r.status),
    ).toEqual(['PASS', 'PASS']);
    expect(salary('2114', pay).map((r) => r.status)).toEqual(['FAIL', 'FAIL']);
    expect(
      salary(
        '2114',
        { ...pay, date: before, eligibleAllowances: undefined },
        before,
      ).map((r) => r.status),
    ).toEqual(['UNKNOWN', 'UNKNOWN']);
    expect(
      salary(
        '2114',
        { ...pay, date: before, eligibleAllowances: 0 },
        before,
      ).map((r) => r.status),
    ).toEqual(['FAIL', 'FAIL']);
  });

  test('row E rejects stale evidence and leaves the ordinary salary rows unchanged', () => {
    const legacy = salary('2114', { ...evidence, qualifying: false });
    expect(legacy.map((r) => r.status)).toEqual(['FAIL', 'FAIL']);
    expect(legacy[0].explanation).toContain('row C');
    expect(legacy[1].explanation).toContain('Table 2');
    expect(
      salary('2114', { ...evidence, date: '2026-11-30' }).map((r) => r.status),
    ).toEqual(['UNKNOWN', 'UNKNOWN']);
    expect(salary('2114', { date: filing }).map((r) => r.status)).toEqual([
      'UNKNOWN',
      'UNKNOWN',
    ]);
  });

  test.each([
    {
      socCode: '2162',
      pay: 30000,
      hours: 27,
      ordinary: 'FAIL',
      rowEGoing: 'PASS',
    },
    {
      socCode: '2114',
      pay: 43000,
      hours: 40,
      ordinary: 'PASS',
      rowEGoing: 'FAIL',
    },
    {
      socCode: '2161',
      pay: 30000,
      hours: 25,
      ordinary: 'FAIL',
      rowEGoing: 'PASS',
    },
    {
      socCode: '2161',
      pay: 24000,
      hours: 20,
      ordinary: 'FAIL',
      rowEGoing: 'PASS',
    },
    {
      socCode: '2121',
      pay: 30000,
      hours: 25,
      ordinary: 'FAIL',
      rowEGoing: 'PASS',
    },
    {
      socCode: '2134',
      pay: 30000,
      hours: 25,
      ordinary: 'FAIL',
      rowEGoing: 'PASS',
    },
  ])(
    'retained permission and listed Tier 2 work are independent of the current SOC rate ($socCode)',
    ({ socCode, pay, hours, ordinary, rowEGoing }) => {
      const prior: ImmigrationEpisode = {
        ...tier2,
        validFrom: '2021-01-15',
        validTo: '2022-12-31',
      };
      const current: ImmigrationEpisode = {
        ...tier2,
        validFrom: '2023-01-01',
        validTo: '2027-01-01',
        sponsorshipCertificateDate: '2022-12-01',
        socCode,
        salary: pay,
        // Off the earlier list, which this tool does not hold (task 221
        // follow-up finding 1).
        immigrationSalaryList: false,
        skilledWorkerRowE: {
          date: filing,
          qualifying: true,
          eligiblePay: pay,
          weeklyHours: hours,
          payPeriodsMet: true,
        },
      };
      const ctx = {
        simulationDate: filing,
        locale: 'en' as const,
        timeline: timeline({ episodes: [prior, current] }),
      };
      const statuses = () =>
        [clSwSalary, clSwGoingRate].map((rule) => runRule(rule, ctx).status);
      const belowFloor =
        pay < cl.values.skilledWorkerSettlementSalaryRowE.value;
      const general = belowFloor ? 'FAIL' : 'UNKNOWN';
      expect(statuses()).toEqual([ordinary, ordinary]);

      prior.retainedTier2Application = false;
      expect(statuses()).toEqual([ordinary, ordinary]);
      prior.retainedTier2Application = true;
      expect(statuses()).toEqual([belowFloor ? 'FAIL' : 'PASS', rowEGoing]);

      current.skilledWorkerRowE!.qualifying = undefined;
      current.skilledWorkerRowE!.transitionSoc = '2119';
      expect(statuses()).toEqual([general, 'UNKNOWN']);
      current.skilledWorkerRowE!.qualifying = false;
      expect(statuses()).toEqual([ordinary, ordinary]);
    },
  );

  // Task 194: SRC-792 Implementation (PDF pp. 4–5) sets no latest grant date,
  // so a later post-closure grant can carry the retained application.
  test('a later post-closure grant can be the retained Tier 2 application', () => {
    const first: ImmigrationEpisode = {
      ...tier2,
      validFrom: '2021-01-15',
      validTo: '2022-12-31',
      retainedTier2Application: false,
    };
    const later: ImmigrationEpisode = {
      ...tier2,
      validFrom: '2023-01-01',
      validTo: '2027-01-01',
      socCode: '2114',
      salary: 31500,
      skilledWorkerRowE: {
        date: filing,
        qualifying: true,
        eligiblePay: 31500,
        weeklyHours: 25,
        payPeriodsMet: true,
      },
    };
    const ctx = {
      simulationDate: filing,
      locale: 'en' as const,
      timeline: timeline({ episodes: [first, later] }),
    };
    const checks = () =>
      [clSwSalary, clSwGoingRate].map((rule) => runRule(rule, ctx));
    const statuses = () => checks().map((check) => check.status);
    const closure = cl.values.skilledWorkerTier2ClosureDate.sources[0];
    expect(statuses()).toEqual(['PASS', 'FAIL']);
    later.retainedTier2Application = false;
    expect(statuses()).toEqual(['PASS', 'FAIL']);
    later.retainedTier2Application = true;
    expect(statuses()).toEqual(['PASS', 'PASS']);
    expect(checks()[0].explanation).toContain('SW 24.3 row E');
    expect(checks()[1].sources).toContainEqual(closure);
    // A CoS assigned after closure rules out a retained application.
    later.sponsorshipCertificateDate = '2020-12-02';
    expect(statuses()).toEqual(['PASS', 'FAIL']);
    expect(checks()[1].sources).not.toContainEqual(closure);
    later.sponsorshipCertificateDate = '2020-12-01';
    expect(statuses()).toEqual(['PASS', 'PASS']);
    first.retainedTier2Application = true;
    later.retainedTier2Application = undefined;
    expect(statuses()).toEqual(['PASS', 'PASS']);
  });

  test('explicit Row E uses all sponsored hours beyond the general-salary cap', () => {
    const current: ImmigrationEpisode = {
      ...tier2,
      validFrom: '2021-06-01',
      validTo: '2027-05-31',
      socCode: '2136',
      salary: 52000,
    };
    const ctx = {
      simulationDate: filing,
      locale: 'en' as const,
      timeline: timeline({ episodes: [current] }),
    };
    expect(runRule(clSwGoingRate, ctx).status).toBe('PASS');
    current.retainedTier2Application = true;
    expect(runRule(clSwSalary, ctx).status).toBe('UNKNOWN');
    expect(runRule(clSwGoingRate, ctx).status).toBe('UNKNOWN');
    current.skilledWorkerRowE = {
      date: filing,
      qualifying: true,
      eligiblePay: 52000,
      weeklyHours: 60,
      cappedPay: 41600,
      payPeriodsMet: true,
    };
    expect(runRule(clSwSalary, ctx).status).toBe('PASS');
    expect(runRule(clSwGoingRate, ctx)).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('£55,200'),
    });
  });

  test.each([
    ['overlapping Tier 2', [tier2], 'UNKNOWN'],
    [
      'Tier 2 now outside the window',
      [{ ...tier2, validTo: '2021-11-30' }],
      'FAIL',
    ],
    [
      'late grant with a pre-closure CoS',
      [
        {
          ...tier2,
          validFrom: '2021-01-01',
          sponsorshipCertificateDate: '2020-11-30',
        },
      ],
      'FAIL',
    ],
    [
      'late grant with a pre-closure CoS and a confirmed retained application',
      [
        {
          ...tier2,
          validFrom: '2021-01-01',
          sponsorshipCertificateDate: '2020-11-30',
          retainedTier2Application: true,
        },
      ],
      'UNKNOWN',
    ],
    [
      'post-closure CoS',
      [
        {
          ...tier2,
          validFrom: '2021-01-01',
          sponsorshipCertificateDate: '2020-12-02',
          retainedTier2Application: true,
        },
      ],
      'FAIL',
    ],
    [
      'CoS on the closure day',
      [
        {
          ...tier2,
          validFrom: '2021-01-01',
          sponsorshipCertificateDate: '2020-12-01',
        },
      ],
      'FAIL',
    ],
    [
      'CoS on the closure day and a confirmed retained application',
      [
        {
          ...tier2,
          validFrom: '2021-01-01',
          sponsorshipCertificateDate: '2020-12-01',
          retainedTier2Application: true,
        },
      ],
      'UNKNOWN',
    ],
    ['no Tier 2 candidate', [], 'FAIL'],
    [
      'Tier 2 before an uncovered gap',
      [{ ...tier2, validTo: '2021-12-30' }],
      'FAIL',
    ],
    [
      'Tier 2 before a break in the route',
      [
        { ...tier2, validTo: '2021-12-10' },
        { ...tier2, route: 'STUDENT', validFrom: '2021-12-11' },
      ],
      'FAIL',
    ],
  ] satisfies [string, ImmigrationEpisode[], string][])(
    'only material missing Row E evidence affects ordinary salary: %s',
    (_, history, missing) => {
      for (const rowE of [
        undefined,
        { date: filing },
        { date: filing, qualifying: false },
      ]) {
        const ctx = {
          simulationDate: filing,
          locale: 'en' as const,
          timeline: timeline({
            episodes: [
              ...history,
              {
                ...tier2,
                validFrom: '2022-01-01',
                validTo: '2027-01-01',
                socCode: '2114',
                salary: 30000,
                // Off the earlier list, which this tool does not hold (task
                // 221 follow-up finding 1).
                immigrationSalaryList: false,
                skilledWorkerRowE: rowE,
              },
            ],
          }),
        };
        expect(
          [clSwSalary, clSwGoingRate].map((rule) => runRule(rule, ctx).status),
        ).toEqual(Array(2).fill(rowE?.qualifying === false ? 'FAIL' : missing));
        delete ctx.timeline.episodes.at(-1)!.salary;
        expect(
          [clSwSalary, clSwGoingRate].map(
            (rule) => runRule(rule, ctx).explanation,
          ),
        ).toEqual(
          Array(2).fill(
            'Salary for the current Skilled Worker job not provided.',
          ),
        );
      }
    },
  );

  test.each([false, true])(
    'projects the same ordinary result after an explicit no (possible Tier 2: %s)',
    (olderGrant) => {
      const date = '2026-08-01';
      const current: ImmigrationEpisode = {
        ...tier2,
        validFrom: '2022-01-01',
        validTo: '2029-01-01',
        socCode: '2114',
        salary: 55000,
        skilledWorkerRowE: { date, qualifying: false },
      };
      const ctx = {
        simulationDate: date,
        locale: 'en' as const,
        timeline: timeline({
          episodes: olderGrant ? [tier2, current] : [current],
        }),
      };
      const projected = skilledWorkerFiling(ctx, date);
      const planned = projected?.applicationDate;
      expect(planned).toBeDefined();
      if (!olderGrant) expect(planned! > date).toBe(true);
      expect(projected?.requirements?.map(({ status }) => status)).toEqual([
        'PASS',
        'PASS',
        'PASS',
        'PASS',
      ]);
      const moved = { ...ctx, simulationDate: '2026-09-01' };
      expect(
        [clSwSalary, clSwGoingRate].map((rule) => runRule(rule, moved).status),
      ).toEqual(['PASS', 'PASS']);
    },
  );

  test('pay evidence uses the amount confirmed by the sponsor, with no fallback to the ordinary salary', () => {
    for (const [eligiblePay, status] of [
      [undefined, 'UNKNOWN'],
      [23000, 'FAIL'],
      [45000, 'PASS'],
    ] as const) {
      expect(
        salary('2114', { ...evidence, eligiblePay }).map(
          (check) => check.status,
        ),
      ).toEqual([status, status]);
    }
  });
});
