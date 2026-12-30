import { ROUTE_GROUPS } from '@uk-immigration/policy-data';
import { describe, expect, test } from 'vitest';
import { adaptUkResult } from '../src/country-result';
import { addDays, addMonths } from '../src/dates';
import { evaluate } from '../src/evaluate';
import type {
  ImmigrationEpisode,
  PersonTimeline,
  SimulationRequest,
} from '../src/types';
import { figures, timeline } from './helpers';

// Hong Kong BN(O): the Home Office's written answers of November and December
// 2026 and the caseworker guidance (SRC-861 to SRC-864, contracts §23).

const ep = (
  route: ImmigrationEpisode['route'],
  validFrom: string,
  validTo = '2032-12-31',
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route,
  role: 'MAIN',
  validFrom,
  validTo,
  ...extra,
});

const person = (
  episodes: ImmigrationEpisode[],
  extra: Partial<PersonTimeline> = {},
) => timeline({ episodes, english: { cefrLevel: 'B1' }, ...extra });

function assess(
  simulationDate: string,
  request: Omit<SimulationRequest, 'simulationDate'>,
) {
  const result = evaluate({ ...request, simulationDate });
  const column = (id: 'current-law-2026-11' | 'earned-settlement-2026-11') => {
    const assessment = result.byRuleSet[id]!;
    return {
      ...assessment,
      rule: (rule: string) => assessment.rules.find((r) => r.id === rule),
    };
  };
  return {
    result,
    law: column('current-law-2026-11'),
    announced: column('earned-settlement-2026-11'),
  };
}

// Ten years of residence come first, but Long Residence needs B2 by then.
const studentFirst = [
  ep('STUDENT', '2017-09-01', '2023-01-31'),
  ep('HONG_KONG_BNO', '2023-02-01'),
];

const cites = (sources: { srcId: string }[] | undefined, srcId: string) =>
  sources?.some((source) => source.srcId === srcId);

describe('B2 English is expected from March 2028 (SRC-862, PD-728)', () => {
  const bno = [ep('HONG_KONG_BNO', '2023-01-01')];

  test.each([
    ['2028-02-29', 'PASS', undefined],
    ['2028-03-01', 'UNKNOWN', ['PD-728']],
    ['2028-03-31', 'UNKNOWN', ['PD-728']],
    ['2028-04-01', 'FAIL', undefined],
  ] as const)(
    'B1 on %s: %s in the announced column, still met under current law',
    (date, status, pendingDetails) => {
      const { law, announced } = assess(date, { timeline: person(bno) });
      expect(announced.outcome).toBe('REQUIRES_REGULATED_REVIEW');
      const expected = announced.rule('ES-ENGLISH-B2')!;
      expect(expected.status).toBe(status);
      expect(expected.pendingDetails).toEqual(pendingDetails);
      expect(expected.explanation).toContain('2028 年 3 月起');
      expect(cites(expected.sources, 'SRC-862')).toBe(true);
      expect(law).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: date,
      });
      expect(law.rule('CL-ENGLISH')?.status).toBe('PASS');
    },
  );

  test('B2 meets both columns throughout; A2 meets neither', () => {
    for (const date of ['2028-02-29', '2028-03-15', '2028-04-01']) {
      const status = (cefrLevel: 'A2' | 'B2') =>
        assess(date, {
          timeline: person(bno, { english: { cefrLevel } }),
        }).announced.rule('ES-ENGLISH-B2')?.status;
      expect(status('B2')).toBe('PASS');
      expect(status('A2')).toBe('FAIL');
    }
  });

  test('the announced column judges English on the day current law gives for BN(O)', () => {
    const at = (validFrom: string, extra: Partial<PersonTimeline> = {}) =>
      assess('2026-12-27', {
        timeline: person([ep('HONG_KONG_BNO', validFrom)], extra),
      }).announced;
    const later = at('2023-06-01').rule('ES-ENGLISH-B2')!;
    expect(later.status).toBe('FAIL');
    expect(later.explanation).toContain(
      '低于 2028-05-04 递交 BN(O) 定居时的 B2',
    );
    expect(at('2023-02-01').rule('ES-ENGLISH-B2')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining(
        '达到 2028-01-04 递交 BN(O) 定居时的 B1',
      ),
    });
    // Exempt by then because of age, in both requirements.
    const exempt = at('2023-06-01', {
      dateOfBirth: '1963-01-01',
      lifeInTheUk: undefined,
    });
    for (const id of ['ES-ENGLISH-B2', 'ES-KOL'])
      expect(exempt.rule(id)?.status).toBe('PASS');
    // Current law gives A2 no date, but the five years still have a day.
    const none = at('2023-06-01', { english: { cefrLevel: 'A2' } });
    expect(none.rule('ES-ENGLISH-B2')?.explanation).toContain(
      '低于 2028-05-04 递交 BN(O) 定居时的 B2',
    );
  });

  test('that day is BN(O)’s own when current law gives another route first', () => {
    const { law, announced } = assess('2026-12-27', {
      timeline: person(
        [
          ep('STUDENT', '2017-09-01', '2023-05-31'),
          ep('HONG_KONG_BNO', '2023-06-01'),
        ],
        { english: undefined },
      ),
    });
    expect(law.earliestDate).toBe('2027-08-04');
    expect(law.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
    expect(law.summary).toContain('BN(O) 只要 B1，2028-05-04 起可以递交');
    expect(announced.rule('ES-ENGLISH-B2')?.explanation).toMatch(
      /^未填写英语水平；2028-05-04 递交 BN\(O\) 定居要 CEFR B2。/,
    );
  });

  test('a child whose day with the parent is still open is judged at their age today', () => {
    const { law, announced } = assess('2026-12-27', {
      timeline: person(
        [
          ep('HONG_KONG_BNO', '2023-06-01', '2032-12-31', {
            role: 'DEPENDANT',
            dependantOf: 'PARENT',
          }),
        ],
        { dateOfBirth: '2012-01-01' },
      ),
      // Five years complete, but the English answer is missing.
      principal: person([ep('HONG_KONG_BNO', '2021-06-01')], {
        english: undefined,
      }),
    });
    expect(law.rule('CL-HKBNO-DEPENDANT')?.status).toBe('UNKNOWN');
    // B1 would fall short on the day of their own, once 18.
    expect(announced.rule('ES-ENGLISH-B2')?.status).toBe('PASS');
  });

  test('without an answer in March 2028 neither level is called the requirement', () => {
    const text = (date: string) =>
      assess(date, {
        timeline: person(bno, { english: undefined }),
      }).announced.rule('ES-ENGLISH-B2')!.explanation;
    expect(text('2028-03-15')).toContain('要 B1 还是 B2 还不能确定（PD-728）');
    expect(text('2028-02-29')).toContain('要 CEFR B1');
    expect(text('2028-04-01')).toContain('要 CEFR B2');
  });

  test('in March 2028 A2 is short of both levels and B2 enough for both', () => {
    const at = (cefrLevel: 'A2' | 'B2', locale: 'zh-CN' | 'en') =>
      assess('2028-03-15', {
        timeline: person(bno, { english: { cefrLevel } }),
        locale,
      }).announced.rule('ES-ENGLISH-B2')!;
    for (const [level, zh, en] of [
      ['A2', '都不够', 'not enough'],
      ['B2', '都够', 'enough'],
    ] as const) {
      const chinese = at(level, 'zh-CN').explanation;
      const english = at(level, 'en').explanation;
      expect(chinese).toContain(
        `没有说是当月的哪一天；2028-03-15 递交不管要 B1 还是 B2，${level} ${zh}。`,
      );
      expect(chinese).not.toContain('定居时的 B2');
      expect(english).toContain(
        `whether an application on 2028-03-15 needs B1 or B2, ${level} is ${en}.`,
      );
      expect(figures(english)).toEqual(figures(chinese));
      expect(at(level, 'en')).not.toHaveProperty('pendingDetails');
    }
  });

  // HK 60.2 takes the English requirement from Appendix English Language, whose
  // EL 4.1 meets it by nationality; no answer mentions that (PD-732).
  test.each([
    ['2027-06-01', false],
    ['2028-02-29', false],
    ['2028-03-15', true],
    ['2028-04-01', true],
  ])(
    'a Canadian partner on %s meets English by nationality, assumed to go on: %s',
    (date, assumed) => {
      const english = (
        level: 'A2' | 'B1' | undefined,
        locale: 'zh-CN' | 'en' = 'zh-CN',
      ) => {
        const { law, announced } = assess(date, {
          timeline: person(
            [
              ep('HONG_KONG_BNO', '2022-05-01', '2032-12-31', {
                role: 'DEPENDANT',
                dependantOf: 'PARTNER',
              }),
            ],
            {
              nationality: 'CAN',
              english: level && { cefrLevel: level },
            },
          ),
          principal: person([ep('HONG_KONG_BNO', '2022-05-01')], {
            english: { cefrLevel: 'B2' },
          }),
          locale,
        });
        return [law.rule('CL-ENGLISH')!, announced.rule('ES-ENGLISH-B2')!];
      };
      for (const level of [undefined, 'A2', 'B1'] as const) {
        const [law, announced] = english(level);
        for (const { status, explanation } of [law, announced]) {
          expect(status).toBe('PASS');
          expect(explanation).toMatch(/^申报的国籍 CAN 可满足英语要求/);
        }
        expect(announced.sources.map((s) => s.locator)).toEqual([
          'HK 60.2',
          'EL 4.1',
          ...(assumed ? ['50352, Answer ¶1–3'] : []),
        ]);
        expect(announced.assumptions).toEqual([
          law.assumptions![0],
          ...(assumed ? [expect.stringContaining('PD-732')] : []),
        ]);
      }
      const texts = (r: ReturnType<typeof english>[number]) =>
        [r.explanation, ...r.assumptions!].map(figures);
      expect(texts(english(undefined, 'en')[1])).toEqual(
        texts(english(undefined)[1]),
      );
    },
  );

  test('someone below B1 is told too, on the day their five years are complete', () => {
    const summary = (validFrom: string) =>
      assess('2026-12-27', {
        timeline: person([ep('HONG_KONG_BNO', validFrom)], {
          english: { cefrLevel: 'A2' },
        }),
      }).law.summary;
    expect(summary('2023-06-01')).toBe(
      '达到 B1 的话，BN(O) 2028-05-04 就可以递交。内政部预计 2028 年 3 月起 BN(O) 定居要 B2 英语，已持签证的人也一样；真改了，B1 就不够。',
    );
    expect(summary('2023-02-01')).toBe(
      '达到 B1 的话，BN(O) 2028-01-04 就可以递交。',
    );
  });

  test('the reminder stands beside a conclusion resting on B1 from that month, with its source', () => {
    const later = [ep('HONG_KONG_BNO', '2023-06-01')];
    const { result, law } = assess('2026-12-27', { timeline: person(later) });
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2028-05-04',
    });
    expect(law.summary).toBe(
      '内政部预计 2028 年 3 月起 BN(O) 定居要 B2 英语，已持签证的人也一样；真改了，B1 就不够。',
    );
    const english = law.rule('CL-ENGLISH')!;
    expect(english.status).toBe('PASS');
    expect(english.explanation).toContain(law.summary);
    expect(cites(english.sources, 'SRC-862')).toBe(true);
    // The app and the web pages read it from the adapted pathway.
    expect(adaptUkResult(result).columns[0].pathways[0].summary).toBe(
      law.summary,
    );
    const en = assess('2026-12-27', { timeline: person(later), locale: 'en' });
    expect(en.law.summary).toContain('from March 2028');
    expect(figures(en.law.summary)).toEqual(figures(law.summary));
  });

  test.each([
    ['a filing in February 2028', '2028-02-29', {}],
    ['B2 already', '2028-04-01', { english: { cefrLevel: 'B2' as const } }],
    [
      'a health exemption',
      '2028-04-01',
      { english: { exempt: true as const } },
    ],
    ['aged 65 on the day', '2028-04-01', { dateOfBirth: '1963-04-01' }],
    [
      'a majority English-speaking nationality',
      '2028-04-01',
      { nationality: 'CAN' },
    ],
  ])('no reminder with %s', (_, date, extra) => {
    const { law } = assess(date, { timeline: person(bno, extra) });
    expect(law.outcome).toBe('LIKELY_ELIGIBLE');
    expect(law).not.toHaveProperty('summary');
    expect(cites(law.rule('CL-ENGLISH')?.sources, 'SRC-862')).toBe(false);
  });

  test('the reminder does not wait for the Life in the UK answer', () => {
    const { law } = assess('2028-04-01', {
      timeline: person(bno, { lifeInTheUk: undefined }),
    });
    expect(law.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(law.summary).toContain('2028 年 3 月起');
  });

  test('a stopped current-law column carries no summary', () => {
    const { result, law } = assess('2028-04-01', {
      timeline: person(bno, { criminalRecord: [{ date: '2015-01-01' }] }),
    });
    expect(result.shortCircuit?.reason).toBe('CRIMINALITY');
    expect(law.outcome).toBe('REQUIRES_REGULATED_REVIEW');
    expect(law).not.toHaveProperty('summary');
  });

  test('partners, adult children and adult dependant relatives are told as well', () => {
    for (const dependantOf of ['PARTNER', 'PARENT', 'RELATIVE'] as const) {
      const { law } = assess('2028-04-01', {
        timeline: person([
          ep('HONG_KONG_BNO', '2023-01-01', '2032-12-31', {
            role: 'DEPENDANT',
            dependantOf,
          }),
        ]),
        principal: person(bno),
      });
      expect(law.outcome).toBe('LIKELY_ELIGIBLE');
      expect(law.summary).toContain('2028 年 3 月起');
    }
  });

  test('Long Residence is held to its own B2; the reminder is for the BN(O) day', () => {
    // The principal's A2 keeps both of them from settling on BN(O) until B1.
    const { law } = assess('2026-12-27', {
      timeline: person([
        ep('STUDENT', '2018-09-01', '2025-01-31'),
        ep('HONG_KONG_BNO', '2025-02-01', '2032-12-31', {
          role: 'DEPENDANT',
          dependantOf: 'RELATIVE',
        }),
      ]),
      principal: person(bno, { english: { cefrLevel: 'A2' } }),
    });
    expect(law.earliestDate).toBe('2028-08-04');
    expect(law.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
    expect(law.rule('CL-ENGLISH')?.status).toBe('FAIL');
    expect(law.summary).toBe(
      '按长居，英语不够（要 B2）。内政部预计 2028 年 3 月起 BN(O) 定居要 B2 英语，已持签证的人也一样；真改了，B1 就不够。另有一条路线：BN(O)，2030-01-04 起可以递交，英语和 Life in the UK 都已满足；还要确认：主申请人的「定居英语要求」。',
    );
  });

  test('nor does its English requirement cite the expected change', () => {
    // From March 2028 the BN(O) level on the simulation date cites it.
    const { law } = assess('2028-05-01', {
      timeline: person(
        [
          ep('STUDENT', '2018-09-10', '2025-01-31'),
          ep('HONG_KONG_BNO', '2025-02-01'),
        ],
        { english: undefined },
      ),
    });
    expect(law.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
    expect(law.rule('CL-ENGLISH')?.explanation).toContain('LR 13.1(b)');
    expect(cites(law.rule('CL-ENGLISH')?.sources, 'SRC-862')).toBe(false);
  });

  test('the short-circuit message gives the expected month and keeps its reason', () => {
    const { result } = assess('2026-12-27', { timeline: person(bno) });
    expect(result.shortCircuit).toMatchObject({
      reason: 'OUTSIDE_FRAMEWORK',
      message: expect.stringMatching(/2028 年 3 月起要 B2，在那之前仍是 B1/),
    });
  });
});

describe('the new criminality requirement and BN(O) (SRC-864, PD-729)', () => {
  const bno = [ep('HONG_KONG_BNO', '2023-01-01')];
  const partner = [
    ep('HONG_KONG_BNO', '2023-01-01', '2032-12-31', {
      role: 'DEPENDANT',
      dependantOf: 'PARTNER',
    }),
  ];

  test.each([
    ['a main applicant', bno],
    ['a partner', partner],
  ])(
    '%s with an adult record: both kinds of conviction, start date open',
    (_, episodes) => {
      const { result, announced } = assess('2026-12-27', {
        timeline: person(episodes, {
          criminalRecord: [{ date: '2015-06-01' }],
        }),
        principal: person(bno),
      });
      const rule = announced.rule('ES-CRIMINALITY')!;
      expect(rule).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-729'],
      });
      expect(cites(rule.sources, 'SRC-864')).toBe(true);
      for (const text of [rule.explanation, result.shortCircuit!.message]) {
        expect(text).toContain('在英国被定罪的会被拒');
        expect(text).toContain('普通警告（simple caution）不算');
        expect(text).toContain('2019 年香港民主抗议');
        expect(text).toContain('生效日期还没有公布');
      }
      expect(result.shortCircuit?.reason).toBe('CRIMINALITY');
    },
  );

  test('offences under 18 are left open, as the answers do not cover them', () => {
    const { announced } = assess('2026-12-27', {
      timeline: person(bno, { criminalRecord: [{ date: '2008-01-14' }] }),
    });
    expect(announced.rule('ES-CRIMINALITY')).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining('更早犯的罪怎么算，答复没有说'),
      pendingDetails: ['PD-729'],
    });
  });

  test('without a record the requirement is met, with what will apply later', () => {
    const { announced } = assess('2026-12-27', { timeline: person(bno) });
    expect(announced.rule('ES-CRIMINALITY')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('以后也适用于 BN(O) 定居'),
    });
  });

  test('other routes keep the general wording: the answers cover BN(O) only', () => {
    const { result, announced } = assess('2026-12-27', {
      timeline: person([ep('SKILLED_WORKER', '2023-01-01')], {
        criminalRecord: [{ date: '2015-06-01' }],
      }),
    });
    expect(announced.rule('ES-CRIMINALITY')?.pendingDetails).toEqual([
      'PD-017',
    ]);
    expect(result.shortCircuit?.message).not.toContain('BN(O)');
  });
});

describe('five years and no contribution requirements (SRC-863)', () => {
  const role = (dependantOf?: ImmigrationEpisode['dependantOf']) =>
    ep('HONG_KONG_BNO', '2023-01-01', '2032-12-31', {
      ...(dependantOf && { role: 'DEPENDANT', dependantOf }),
    });

  test.each([undefined, 'PARTNER', 'PARENT', 'RELATIVE'] as const)(
    'the announced column lists only the requirements on settlement generally (%s)',
    (dependantOf) => {
      const { result, announced } = assess('2026-12-27', {
        timeline: person([role(dependantOf)]),
        principal: person([role()]),
      });
      expect(announced.outcome).toBe('REQUIRES_REGULATED_REVIEW');
      expect(announced.rules.map((rule) => rule.id)).toEqual([
        'ES-CRIMINALITY',
        'ES-DEBT',
        'ES-ENGLISH-B2',
        'ES-KOL',
        'ES-ROUTE-GROUP',
        'ES-RESIDENCE',
      ]);
      expect(result.shortCircuit).toMatchObject({
        reason: 'OUTSIDE_FRAMEWORK',
        message: expect.stringContaining('没有收入等贡献要求'),
      });
      for (const id of ['ES-ROUTE-GROUP', 'ES-RESIDENCE']) {
        const rule = announced.rule(id)!;
        expect(rule.status).toBe('UNKNOWN');
        expect(rule.explanation).toContain('满 5 年可以申请定居（SRC-863）');
        expect(cites(rule.sources, 'SRC-863')).toBe(true);
      }
    },
  );

  test('other routes outside the framework keep their list', () => {
    const { announced } = assess('2026-12-27', {
      timeline: person([ep('ARMED_FORCES', '2023-01-01')]),
    });
    expect(announced.rule('ES-EARNINGS-10Y')).toBeDefined();
    expect(cites(announced.rule('ES-ROUTE-GROUP')?.sources, 'SRC-863')).toBe(
      false,
    );
  });
});

describe('time on other routes to settlement counts towards the five years (HK 62.1(b), SRC-861 p54–p55)', () => {
  const RESIDENCE = 'CL-HKBNO-RESIDENCE-5Y';
  const roles = {
    'main applicant': {},
    partner: { role: 'DEPENDANT', dependantOf: 'PARTNER' },
    'child aged 18 or over': { role: 'DEPENDANT', dependantOf: 'PARENT' },
  } as const;

  test.each(Object.entries(roles))(
    '%s: Skilled Worker, then BN(O), complete on the day; a student’s time is left out',
    (_, bno) => {
      const worker = assess('2026-12-27', {
        timeline: person([
          ep('SKILLED_WORKER', '2020-12-01', '2023-05-31'),
          ep('HONG_KONG_BNO', '2023-06-01', '2028-06-01', bno),
        ]),
      }).law;
      expect(worker).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2026-12-27',
      });
      expect(worker.decidedBy).toContain(RESIDENCE);
      expect(worker.rule(RESIDENCE)).toMatchObject({
        status: 'PASS',
        explanation: expect.stringMatching(/自 2020-12-01 起.*技术工作者/),
      });

      const student = assess('2026-12-27', {
        timeline: person([
          ep('STUDENT', '2019-09-01', '2022-02-28'),
          ep('HONG_KONG_BNO', '2022-03-01', '2032-12-31', bno),
        ]),
      }).law;
      expect(student).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2027-02-01',
      });
      const rule = student.rule(RESIDENCE)!;
      expect(rule.explanation).toContain('自 2022-03-01 起');
      expect(rule.assumptions).toContain(
        '截至 2022-02-28 的许可（学生）不计入这 5 年：不是可以定居的路线（HK 62.1(b)，SRC-861 p54–p55）。',
      );
    },
  );

  test('an adult dependant relative counts such time too, on the joint date', () => {
    const relative = person(
      [
        ep('SKILLED_WORKER', '2022-06-01', '2024-05-31', {
          role: 'DEPENDANT',
          dependantOf: 'PARTNER',
        }),
        ep('HONG_KONG_BNO', '2024-06-01', '2032-12-31', {
          role: 'DEPENDANT',
          dependantOf: 'RELATIVE',
        }),
      ],
      { dateOfBirth: '1980-01-01' },
    );
    const { law } = assess('2026-12-27', {
      timeline: relative,
      principal: person([
        ep('GLOBAL_TALENT', '2021-01-01', '2023-12-31'),
        ep('HONG_KONG_BNO', '2024-01-01'),
      ]),
    });
    expect(law).toMatchObject({ pathwayYears: 5, earliestDate: '2027-05-04' });
    expect(law.decidedBy).toEqual(
      expect.arrayContaining(['CL-HKBNO-DEPENDANT', RESIDENCE]),
    );
  });

  test('time as a dependant on such a route counts, and the result says why', () => {
    const dependant = { role: 'DEPENDANT', dependantOf: 'PARTNER' } as const;
    const { law } = assess('2026-12-27', {
      timeline: person([
        ep('SKILLED_WORKER', '2020-12-01', '2023-05-31', dependant),
        ep('HONG_KONG_BNO', '2023-06-01'),
      ]),
    });
    expect(law.outcome).toBe('LIKELY_ELIGIBLE');
    expect(law.rule(RESIDENCE)?.assumptions?.join()).toMatch(
      /HK 62\.1\(b\) 没有排除受养人.*PD-069/,
    );
    const student = assess('2026-12-27', {
      timeline: person([
        ep('STUDENT', '2020-12-01', '2023-05-31', dependant),
        ep('HONG_KONG_BNO', '2023-06-01'),
      ]),
    });
    expect(student.law.earliestDate).toBe('2028-05-04');
  });

  // Every route of the questionnaire, as agreed for task 285.
  const counted = [
    'SKILLED_WORKER',
    'GLOBAL_TALENT',
    'INNOVATOR_FOUNDER',
    'MINISTER_OF_RELIGION',
    'INTERNATIONAL_SPORTSPERSON',
    'OVERSEAS_BUSINESS_REPRESENTATIVE',
    'TIER_1',
    'UK_ANCESTRY',
    'FAMILY_PARTNER_OR_PARENT',
    'FAMILY_AND_PRIVATE_LIFE',
    'BEREAVED_PARTNER',
    'DOMESTIC_ABUSE_VICTIM',
    'SCALE_UP',
    'STATELESS',
    'SAFE_AND_LEGAL',
    'CORE_PROTECTION',
    'PROTECTION_WORK_AND_STUDY',
    'LEGACY_SAFE_AND_LEGAL',
    'GREW_UP_IN_UK',
  ];
  const unsure = [
    'OTHER',
    'ARMED_FORCES',
    'TEMPORARY_WORKER',
    'OVERSEAS_DOMESTIC_WORKER',
    'AFGHAN_SCHEMES',
    'WINDRUSH',
    'UNACCOMPANIED_ASYLUM_SEEKING_CHILD',
    'CHILD_IN_LOCAL_AUTHORITY_CARE',
  ];
  test.each(
    (Object.keys(ROUTE_GROUPS) as ImmigrationEpisode['route'][]).filter(
      (route) => route !== 'HONG_KONG_BNO',
    ),
  )('%s before BN(O) is counted, left out, or left open', (route) => {
    const { law } = assess('2026-12-27', {
      timeline: person([
        ep(route, '2020-12-01', '2023-05-31'),
        ep('HONG_KONG_BNO', '2023-06-01'),
      ]),
    });
    const rule = law.rule(RESIDENCE)!;
    const notes = rule.assumptions!.join();
    if (counted.includes(route)) {
      expect(rule.status).toBe('PASS');
      expect(rule.explanation).toContain('自 2020-12-01 起');
    } else {
      expect(rule.status).toBe('FAIL');
      expect(rule.explanation).toContain('自 2023-06-01 起');
      if (unsure.includes(route)) {
        expect(notes).toMatch(/不能确定.*实际日期可能更早（PD-069）/);
      } else {
        expect(notes).toContain('不是可以定居的路线');
        expect(notes).not.toContain('PD-069');
      }
    }
    // What such a route can include is named where a source says so.
    expect(notes.match(/例如 ([\w ]+)/)?.[1]?.trim()).toBe(
      {
        OTHER: 'Representative of an Overseas Business',
        TEMPORARY_WORKER: 'International Agreement Worker',
      }[route as string],
    );
    expect(notes.includes('按旧规则入境的 Domestic Worker')).toBe(
      route === 'OVERSEAS_DOMESTIC_WORKER',
    );
    expect(rule.sources.some(({ locator }) => /Worker/.test(locator))).toBe(
      ['TEMPORARY_WORKER', 'OVERSEAS_DOMESTIC_WORKER'].includes(route),
    );
    expect(notes.includes('PD-073')).toBe(cites(rule.sources, 'SRC-023'));
  });

  test('a route that does not lead to settlement in between starts the period again', () => {
    const { law } = assess('2026-12-27', {
      timeline: person([
        ep('SKILLED_WORKER', '2019-01-01', '2021-06-30'),
        ep('LEAVE_OUTSIDE_THE_RULES', '2021-07-01', '2022-06-30'),
        ep('HONG_KONG_BNO', '2022-07-01'),
      ]),
    });
    expect(law.earliestDate).toBe('2027-06-03');
    expect(law.rule(RESIDENCE)?.explanation).toContain('自 2022-07-01 起');
  });

  test('gaps and absences on the earlier route follow the shared residence rules', () => {
    const start = (
      episodes: ImmigrationEpisode[],
      absences: PersonTimeline['absences'] = [],
    ) =>
      assess('2026-12-27', { timeline: person(episodes, { absences }) })
        .law.rule(RESIDENCE)
        ?.explanation.match(/\d{4}-\d{2}-\d{2}/)?.[0];
    const bno = ep('HONG_KONG_BNO', '2023-06-01');
    expect(start([ep('SKILLED_WORKER', '2020-12-01', '2023-05-01'), bno])).toBe(
      '2023-06-01',
    );
    // 211 whole days abroad during the Skilled Worker permission.
    expect(
      start(
        [ep('SKILLED_WORKER', '2020-12-01', '2023-05-31'), bno],
        [{ from: '2021-01-01', to: '2021-08-01' }],
      ),
    ).toBe('2021-08-01');
  });

  test('counting earlier time never puts the date back: a trip across the switch to BN(O)', () => {
    // More than 180 whole days abroad in all, but fewer on BN(O): five years
    // from the BN(O) grant are complete before five years from the return.
    const dates = (route: ImmigrationEpisode['route']) => {
      const { law } = assess('2026-12-27', {
        timeline: person(
          [
            ep(route, '2022-01-01', '2025-05-31'),
            ep('HONG_KONG_BNO', '2025-06-01'),
          ],
          { absences: [{ from: '2025-02-01', to: '2025-10-12' }] },
        ),
      });
      return [law.earliestDate, law.rule(RESIDENCE)?.assumptions?.join()];
    };
    const [studentDate, studentNotes] = dates('STUDENT');
    expect(studentDate).toBe('2030-05-04');
    expect(studentNotes).toContain('（学生）不计入');
    const [workerDate, workerNotes] = dates('SKILLED_WORKER');
    expect(workerDate).toBe('2030-05-04');
    expect(workerNotes).not.toContain('技术工作者');
  });

  test('renewing BN(O) during a long trip does not restart the count', () => {
    const date = (bno: ImmigrationEpisode[]) =>
      assess('2026-12-27', {
        timeline: person(bno, {
          absences: [{ from: '2024-04-10', to: '2024-11-20' }],
        }),
      }).law.earliestDate;
    expect(date([ep('HONG_KONG_BNO', '2022-03-01', '2027-02-28')])).toBe(
      '2029-10-23',
    );
    expect(
      date([
        ep('HONG_KONG_BNO', '2022-03-01', '2024-08-31'),
        ep('HONG_KONG_BNO', '2024-09-01', '2029-08-31'),
      ]),
    ).toBe('2029-10-23');
  });

  test('the period only applies while BN(O) is the current permission (HK 62.1(a))', () => {
    const { law } = assess('2026-12-27', {
      timeline: person([
        ep('HONG_KONG_BNO', '2021-02-01', '2024-01-31'),
        ep('SKILLED_WORKER', '2024-02-01'),
      ]),
    });
    expect(law.rule(RESIDENCE)).toBeUndefined();
  });
});

describe('the route that English and Life in the UK already allow (contracts §23)', () => {
  const LONG = 'CL-LR-RESIDENCE-10Y';
  const BNO = 'CL-HKBNO-RESIDENCE-5Y';

  test('on BN(O), B1 settles on BN(O), and the note says what B2 would allow', () => {
    const { law } = assess('2026-12-27', { timeline: person(studentFirst) });
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2028-01-04',
      summary:
        '达到 B2 的话，长居 2027-08-04 就可以递交。按现行规则，BN(O) 有 B1 就够，所以这里按它算。',
    });
    expect(law.decidedBy).toContain(BNO);
    expect(law.rule('CL-ENGLISH')?.status).toBe('PASS');
  });

  test('B2 keeps Long Residence, with nothing to add', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(studentFirst, { english: { cefrLevel: 'B2' } }),
    });
    expect(law).toMatchObject({ pathwayYears: 10, earliestDate: '2027-08-04' });
    expect(law.decidedBy).toContain(LONG);
    expect(law).not.toHaveProperty('summary');
  });

  test('without an English level the earliest route stays, and the note compares the levels', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(studentFirst, { english: undefined }),
    });
    expect(law).toMatchObject({
      pathwayYears: 10,
      earliestDate: '2027-08-04',
      summary:
        '英语还没有填：长居要 B2；BN(O) 只要 B1，2028-01-04 起可以递交。',
    });
    expect(law.decidedBy).toContain(LONG);
  });

  test('a route beyond ten years, needing no English only because of age, is not offered', () => {
    // The trip restarts both routes on the return; the applicant is 65 only
    // more than ten years after the simulation date.
    const { law } = assess('2027-06-23', {
      timeline: person([ep('HONG_KONG_BNO', '2025-03-28')], {
        dateOfBirth: '1973-03-18',
        english: undefined,
        absences: [{ from: '2026-10-23', to: '2028-04-23' }],
      }),
    });
    expect(law.earliestDate).toBe('2033-03-26');
    expect(law.summary).toBe(
      '内政部预计 2028 年 3 月起 BN(O) 定居要 B2 英语，已持签证的人也一样；真改了，B1 就不够。',
    );
  });

  test('under the current rules B1 is enough, and what changes if B2 comes', () => {
    const { law } = assess('2026-12-27', {
      timeline: person([
        ep('STUDENT', '2018-09-10', '2022-01-31'),
        ep('GRADUATE', '2022-02-01', '2024-01-31'),
        ep('HONG_KONG_BNO', '2024-02-01'),
      ]),
    });
    expect(law).toMatchObject({
      earliestDate: '2029-01-04',
      summary:
        '达到 B2 的话，长居 2028-08-13 就可以递交。按现行规则，BN(O) 有 B1 就够，所以这里按它算。内政部预计 2028 年 3 月起 BN(O) 定居要 B2 英语，已持签证的人也一样；真改了，B1 就不够。',
    });
  });

  test('a later route that needs more English is not offered', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(
        [
          ep('STUDENT', '2020-01-10', '2022-05-31'),
          ep('HONG_KONG_BNO', '2022-06-01'),
        ],
        { english: undefined },
      ),
    });
    expect(law).toMatchObject({ pathwayYears: 5, earliestDate: '2027-05-04' });
    expect(law).not.toHaveProperty('summary');
  });

  test('a level below B1 is never called enough: a partner under the 15-year exception (EL 1.1(d))', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(
        [
          ep('STUDENT', '2011-01-01', '2023-01-31'),
          ep('HONG_KONG_BNO', '2023-02-01', '2032-12-31', {
            role: 'DEPENDANT',
            dependantOf: 'PARTNER',
          }),
        ],
        { english: { cefrLevel: 'A2' } },
      ),
      principal: person([ep('HONG_KONG_BNO', '2023-02-01')]),
    });
    expect(law).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2028-01-04',
      summary:
        '达到 B1 的话，长居现在就可以递交。2028-01-04 时你在英国已满 15 年，有 A2 英语证书的话可能适用英语要求的例外，所以这里按这一天算。',
    });
    expect(law.rule('CL-ENGLISH')?.explanation).toContain('15 年例外');
  });

  test('a missing Life in the UK answer holds back both routes and does not change the choice', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(studentFirst, { lifeInTheUk: undefined }),
    });
    expect(law).toMatchObject({ pathwayYears: 5, earliestDate: '2028-01-04' });
    expect(law.summary).toMatch(
      /^长居和 BN\(O\) 都要通过 Life in the UK，这一项还没有填。达到 B2 的话/,
    );
  });

  test.each([
    ['2027-04-01', '长居 2027-08-04 就可以递交'],
    ['2027-10-01', '长居现在就可以递交'],
  ])(
    'the same choice and note on %s, once Long Residence needs B2',
    (date, note) => {
      const { law } = assess(date, { timeline: person(studentFirst) });
      expect(law).toMatchObject({
        pathwayYears: 5,
        earliestDate: '2028-01-04',
      });
      expect(law.summary).toContain(note);
    },
  );

  test.each([{ cefrLevel: 'B1' as const }, undefined])(
    'a BN(O) date from March 2028 also carries the B2 reminder (%o)',
    (english) => {
      const { law } = assess('2026-12-27', {
        timeline: person(
          [
            ep('STUDENT', '2017-09-01', '2023-05-31'),
            ep('HONG_KONG_BNO', '2023-06-01'),
          ],
          { english },
        ),
      });
      expect(law.earliestDate).toBe(english ? '2028-05-04' : '2027-08-04');
      expect(law.summary).toMatch(
        /BN\(O\) (?:有 B1 就够|只要 B1).*2028 年 3 月起 BN\(O\) 定居要 B2/,
      );
    },
  );

  test('a BN(O) child can settle with a parent whose B1 now rests on BN(O)', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(
        [
          ep('HONG_KONG_BNO', '2023-02-01', '2032-12-31', {
            role: 'DEPENDANT',
            dependantOf: 'PARENT',
          }),
        ],
        { dateOfBirth: '2015-01-01' },
      ),
      principal: person(studentFirst),
    });
    expect(law).toMatchObject({ pathwayYears: 5, earliestDate: '2028-01-04' });
    expect(law.decidedBy).toContain('CL-HKBNO-DEPENDANT');
  });

  test.each([
    ['PARENT', '2015-01-01', 'HK 57.3(a)'],
    ['RELATIVE', '1970-01-01', 'HK 59.1(a)'],
  ] as const)(
    'a %s dependant keeps the principal’s BN(O) date when B2 lets the principal settle earlier on Long Residence',
    (dependantOf, dateOfBirth, paragraph) => {
      const dependant = (cefrLevel: 'B1' | 'B2') =>
        assess('2026-12-27', {
          timeline: person(
            [
              ep('HONG_KONG_BNO', '2023-02-01', '2032-12-31', {
                role: 'DEPENDANT',
                dependantOf,
              }),
            ],
            { dateOfBirth },
          ),
          principal: person(studentFirst, { english: { cefrLevel } }),
        }).law;
      const notes = (law: ReturnType<typeof dependant>) =>
        law.rule('CL-HKBNO-DEPENDANT')?.assumptions?.join() ?? '';
      const [b1, b2] = [dependant('B1'), dependant('B2')];
      for (const law of [b1, b2]) {
        expect(law).toMatchObject({
          outcome: 'LIKELY_NOT_ELIGIBLE',
          pathwayYears: 5,
          earliestDate: '2028-01-04',
        });
        expect(law.decidedBy).toContain('CL-HKBNO-DEPENDANT');
      }
      expect(notes(b1)).not.toContain('按另一条路线');
      expect(notes(b2)).toContain(
        '主申请人按另一条路线（例如 Long Residence）可以更早定居',
      );
      expect(notes(b2)).toContain(paragraph);
    },
  );

  test('a child who turns 18 between the parent’s two dates can still follow the earlier one (HK 57.3(b))', () => {
    // The parent: Long Residence from 2027-08-04 with B2, BN(O) from
    // 2028-01-04.
    const child = (
      dateOfBirth: string,
      cefrLevel: 'B1' | 'B2' = 'B2',
      locale: 'zh-CN' | 'en' = 'zh-CN',
    ) => {
      const { law } = assess('2026-12-27', {
        timeline: person(
          [
            ep('HONG_KONG_BNO', '2023-02-01', '2032-12-31', {
              role: 'DEPENDANT',
              dependantOf: 'PARENT',
            }),
          ],
          { dateOfBirth },
        ),
        principal: person(studentFirst, { english: { cefrLevel } }),
        locale,
      });
      // Their own five years, as an adult.
      expect(law).toMatchObject({ earliestDate: '2028-01-04' });
      expect(law.rule('CL-HKBNO-DEPENDANT')?.status).toBe('FAIL');
      return law.rule('CL-HKBNO-DEPENDANT')!.explanation;
    };
    expect(child('2009-10-01')).toBe(
      '按已申报的许可和行程，无法给出双方都满足条件的同一天申请日。主申请人 2027-08-04 起可以按另一条路线（例如 Long Residence）申请定居；获批以后，子女只要还没满 18 岁，就可以申请（HK 57.3(b)）。',
    );
    expect(child('2009-10-01', 'B2', 'en')).toContain(
      'from 2027-08-04; once they are settled, the child can apply while still under 18 (HK 57.3(b)).',
    );
    // 18 on that day, or a parent whose only date is on BN(O).
    for (const text of [child('2009-08-04'), child('2009-10-01', 'B1')])
      expect(text).not.toContain('另一条路线');
    expect(child('2009-08-05')).toContain('另一条路线');
  });

  test('nor is there another route when the child is abroad on the parent’s BN(O) date', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(
        [
          ep('HONG_KONG_BNO', '2022-03-01', '2032-12-31', {
            role: 'DEPENDANT',
            dependantOf: 'PARENT',
          }),
        ],
        {
          // 18 before the return.
          dateOfBirth: '2009-05-01',
          absences: [{ from: '2027-01-15', to: '2027-05-10' }],
        },
      ),
      principal: person([ep('HONG_KONG_BNO', '2022-03-01')]),
    });
    expect(law.rule('CL-HKBNO-DEPENDANT')).toMatchObject({
      status: 'FAIL',
      explanation:
        '按已申报的许可和行程，无法给出双方都满足条件的同一天申请日。',
    });
  });

  // Other routes keep their conclusion; only the sentence is new.
  const others: [string, Partial<PersonTimeline>, string, string][] = [
    [
      'the 15-year exception is confirmed for the later date (EL 1.1(d))',
      {
        absences: [{ from: '2017-03-01', to: '2017-11-30' }],
        englishFifteenYearException: {
          applicationDate: '2029-12-04',
          teacherAssessedAgainst: 'B2',
        },
        episodes: [
          ep('STUDENT', '2011-01-01', '2019-12-31'),
          ep('FAMILY_PARTNER_OR_PARENT', '2020-01-01', '2032-12-31', {
            familyPermission: 'PARTNER_TEN_YEAR',
          }),
        ],
      },
      '2027-11-02',
      '按长居，英语不够（要 B2）。另有一条路线：家庭伴侣或父母，2029-12-04 起可以递交，英语和 Life in the UK 都已满足；还要确认：伴侣为 British citizen 或已定居。',
    ],
    [
      'a later Skilled Worker date falls after the 65th birthday',
      {
        dateOfBirth: '1962-10-01',
        episodes: [
          ep('STUDENT', '2017-09-01', '2022-12-31'),
          ep('SKILLED_WORKER', '2023-01-01', '2032-12-31', {
            socCode: '2136',
            salary: 60000,
          }),
        ],
      },
      '2027-08-04',
      '按长居，英语不够（要 B2）。等到 2027-10-01 再递交的话，你已满 65 岁，免英语和 Life in the UK。',
    ],
  ];
  test('a route without an English requirement comes first (task 293)', () => {
    const on = (route: ImmigrationEpisode, extra: Partial<PersonTimeline>) =>
      assess('2026-12-27', {
        timeline: person(
          [ep('STUDENT', '2017-09-01', addDays(route.validFrom, -1)), route],
          extra,
        ),
      }).law;
    expect(
      on(
        ep('INNOVATOR_FOUNDER', '2025-02-01', '2032-12-31', {
          innovatorSettlementCriteria: ['INVESTMENT', 'CUSTOMERS'],
        }),
        {},
      ),
    ).toMatchObject({
      earliestDate: '2028-01-04',
      pathwayYears: 3,
      summary:
        '达到 B2 的话，长居 2027-08-04 就可以递交。创新创始人没有英语要求，所以这里按它算。',
    });
    expect(
      on(ep('CORE_PROTECTION', '2023-06-01'), { lifeInTheUk: undefined }),
    ).toMatchObject({
      earliestDate: '2028-06-01',
      pathwayYears: 5,
      summary:
        '达到 B2 并通过 Life in the UK 的话，长居 2027-08-04 就可以递交。核心保护没有英语要求，所以这里按它算。',
    });
  });

  test.each(others)('%s', (_, extra, earliestDate, summary) => {
    const { law } = assess('2026-12-27', {
      timeline: timeline({ english: { cefrLevel: 'B1' }, ...extra }),
    });
    expect(law).toMatchObject({ pathwayYears: 10, earliestDate, summary });
    expect(law.decidedBy).toContain(LONG);
    expect(law.rule('CL-ENGLISH')?.status).toBe('FAIL');
  });

  test('both languages give the same dates, figures and levels', () => {
    const levels = (text = '') =>
      [...new Set(text.match(/\b[ABC][12]\b/g))].sort();
    const requests = [
      ...[{ cefrLevel: 'B1' as const }, undefined].map((english) =>
        person(studentFirst, { english, lifeInTheUk: undefined }),
      ),
      ...others.map(([, extra]) =>
        timeline({ english: { cefrLevel: 'B1' }, ...extra }),
      ),
    ];
    for (const request of requests) {
      const [zh, en] = (['zh-CN', 'en'] as const).map(
        (locale) =>
          assess('2026-12-27', { timeline: request, locale }).law.summary,
      );
      expect(figures(en)).toEqual(figures(zh));
      expect(levels(en)).toEqual(levels(zh));
      // The app shows it as it is: no register numbers of ours.
      expect(`${zh} ${en}`).not.toMatch(/SRC-|PD-/);
      expect(en).not.toMatch(/[\u4e00-\u9fff]/);
    }
  });
});

describe('a child abroad on the simulation date applies on the day of the return (contracts §23)', () => {
  // Away from 2027-09-20 to 2027-10-05.
  const child = (extra: Partial<PersonTimeline> = {}) =>
    person(
      [
        ep('HONG_KONG_BNO', '2027-02-10', '2031-09-08', {
          role: 'DEPENDANT',
          dependantOf: 'PARENT',
        }),
      ],
      {
        dateOfBirth: '2012-03-26',
        absences: [{ from: '2027-09-20', to: '2027-10-05' }],
        ...extra,
      },
    );
  // The parent’s own five years are complete on 2028-12-04 only.
  const parent = (settledOn: string) =>
    person(
      [
        ep('STUDENT', '2017-09-01', '2023-12-31'),
        ep('HONG_KONG_BNO', '2024-01-01'),
      ],
      { settled: { date: settledOn, route: 'HONG_KONG_BNO' } },
    );
  const on = (
    simulationDate: string,
    timeline = child(),
    settledOn = '2027-06-01',
  ) => assess(simulationDate, { timeline, principal: parent(settledOn) }).law;

  test('with a parent settled by then, not years later on Long Residence', () => {
    for (const settledOn of ['2027-06-01', '2027-09-30', '2027-10-05']) {
      const law = on('2027-09-24', child(), settledOn);
      expect(law).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2027-10-05',
      });
      expect(law.decidedBy).toContain('CL-HKBNO-DEPENDANT');
      expect(law).not.toHaveProperty('summary');
      expect(on('2027-10-05', child(), settledOn).outcome).toBe(
        'LIKELY_ELIGIBLE',
      );
    }
    // Whether the child has left yet is not known on the day of departure.
    expect(on('2027-09-20')).toMatchObject({
      outcome: 'INSUFFICIENT_INFORMATION',
      earliestDate: '2027-10-05',
    });
  });

  test('a parent not settled by then: together, as before', () => {
    expect(on('2027-09-24', child(), '2027-10-06')).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2028-12-04',
    });
  });

  test('18 by then, the child needs five years of their own (HK 57.1, HK 62.1(b))', () => {
    expect(
      on('2027-09-24', child({ dateOfBirth: '2009-10-06' })).earliestDate,
    ).toBe('2027-10-05');
    const adult = on('2027-09-24', child({ dateOfBirth: '2009-10-05' }));
    expect(adult).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2032-01-13',
    });
    expect(adult.decidedBy).toContain('CL-HKBNO-RESIDENCE-5Y');
    expect(adult.assumptions.join()).toContain(
      '按返英那天 2027-10-05 核对：已满 18 岁，不能再按未满 18 岁的子女申请（HK 57.1）。',
    );
  });

  test('18 by then, what English and Life in the UK still need is told with that date', () => {
    const adult = (answers: Partial<PersonTimeline>) =>
      child({ dateOfBirth: '2009-10-05', ...answers });
    for (const [answers, text] of [
      [{ lifeInTheUk: undefined }, '未填写是否已通过 Life in the UK 考试'],
      [{ english: undefined }, '未填写英语水平；定居要求 CEFR B1'],
      [{ english: { cefrLevel: 'A2' } }, '英语 A2，低于定居要求的 B1'],
    ] as [Partial<PersonTimeline>, string][])
      // With the parent settled by the return or not.
      for (const settledOn of ['2027-06-01', '2027-10-06']) {
        const law = on('2027-09-24', adult(answers), settledOn);
        expect(law).toMatchObject({
          outcome: 'LIKELY_NOT_ELIGIBLE',
          pathwayYears: 5,
          earliestDate: '2032-01-13',
        });
        expect(law.decidedBy).toContain('CL-HKBNO-RESIDENCE-5Y');
        const told = law.assumptions.filter((t) => t.includes(text));
        expect(told).toHaveLength(1);
        expect(told[0]).toContain('预计申请日 2032-01-13 仍待满足或确认');
      }
    const open = { lifeInTheUk: undefined };
    // As an assessment on the day of the return finds.
    expect(on('2027-10-05', adult(open))).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2032-01-13',
    });
    // The same where 18 comes after the return, but not where the location
    // today is unknown.
    const leaving = on('2027-09-20', adult(open));
    expect(leaving.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(leaving.assumptions.join()).toContain(
      '按成年后的候选日 2032-01-13 核对：未填写是否已通过 Life in the UK 考试',
    );
    expect(
      on(
        '2027-09-24',
        adult({ ...open, dateOfBirth: '2009-12-05' }),
        '2027-10-06',
      ).earliestDate,
    ).toBe('2032-01-13');
  });

  test('an adult dependant relative still needs their own five years', () => {
    const relative = child({
      dateOfBirth: '1970-01-01',
      episodes: [
        ep('HONG_KONG_BNO', '2025-02-10', '2031-09-08', {
          role: 'DEPENDANT',
          dependantOf: 'RELATIVE',
        }),
      ],
    });
    expect(on('2027-09-24', relative).earliestDate).toBe('2030-01-13');
  });
});

describe('waiting for the exemption at 65 (EL 1.1(a), KOL 1.1(a), contracts §23)', () => {
  const a2 = { english: { cefrLevel: 'A2' as const } };

  test('English short on the BN(O) date, 65 later: BN(O) from that birthday', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(
        [
          ep('GLOBAL_TALENT', '2025-04-07', '2026-05-03'),
          ep('HONG_KONG_BNO', '2026-05-04'),
        ],
        { ...a2, dateOfBirth: '1965-10-24' },
      ),
    });
    expect(law).toMatchObject({ pathwayYears: 5, earliestDate: '2030-10-24' });
    expect(law.decidedBy).toContain('CL-HKBNO-RESIDENCE-5Y');
    expect(law.rule('CL-ENGLISH')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('已满 65 岁，豁免英语要求'),
    });
    expect(law.summary).toBe(
      '达到 B1 的话，BN(O) 2030-03-10 就可以递交。内政部预计 2028 年 3 月起 BN(O) 定居要 B2 英语，已持签证的人也一样；真改了，B1 就不够。2030-10-24 时你已满 65 岁，免英语和 Life in the UK，所以这里按这一天算。',
    );
  });

  test('the later of the two dates: five years complete only after the birthday need no wait', () => {
    const { law } = assess('2026-12-27', {
      timeline: person([ep('HONG_KONG_BNO', '2025-06-01')], {
        ...a2,
        dateOfBirth: '1964-08-04',
      }),
    });
    expect(law.earliestDate).toBe('2030-05-04');
    expect(law).not.toHaveProperty('summary');
  });

  test('an adult dependant relative can wait too, and a 29 February birthday counts from 1 March', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(
        [
          ep('HONG_KONG_BNO', '2022-03-25', '2032-12-31', {
            role: 'DEPENDANT',
            dependantOf: 'RELATIVE',
          }),
        ],
        { ...a2, dateOfBirth: '1964-02-29' },
      ),
      principal: person([ep('HONG_KONG_BNO', '2022-03-25')]),
    });
    expect(law).toMatchObject({ pathwayYears: 5, earliestDate: '2029-03-01' });
    expect(law.decidedBy).toContain('CL-HKBNO-DEPENDANT');
    expect(law.rule('CL-HKBNO-DEPENDANT')?.explanation).toContain(
      '最早可于 2029-03-01 一同申请',
    );
  });

  test('every route can wait: Long Residence from the birthday, before BN(O) is complete', () => {
    const episodes = [
      ep('UK_ANCESTRY', '2019-10-21', '2023-07-20'),
      ep('STUDENT', '2023-07-21', '2027-04-02'),
      ep('HONG_KONG_BNO', '2026-08-08', '2031-08-07'),
    ];
    const on = (date: string) =>
      assess(date, {
        timeline: person(episodes, { dateOfBirth: '1966-03-01' }),
      }).law;
    const law = on('2026-12-24');
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 10,
      earliestDate: '2031-03-01',
    });
    expect(law.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
    expect(law.summary).toContain('长居 2029-09-23 就可以递交');
    expect(on('2031-02-28').outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(on('2031-03-01')).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 10,
    });
  });

  test('so can five years completed on UK Ancestry before the switch (CR 1.1(d))', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(
        [
          ep('UK_ANCESTRY', '2020-05-31', '2025-05-31'),
          ep('STUDENT', '2025-06-01', '2026-08-31'),
          ep('HONG_KONG_BNO', '2026-09-01'),
        ],
        { ...a2, dateOfBirth: '1964-08-04' },
      ),
    });
    expect(law).toMatchObject({ pathwayYears: 5, earliestDate: '2029-08-04' });
    expect(law.decidedBy).toContain('CL-ANCESTRY-RESIDENCE-5Y');
  });

  test('someone far from 65 gets no date decades away', () => {
    // The five years are complete already.
    const at = (dateOfBirth: string) =>
      assess('2026-12-27', {
        timeline: person([ep('HONG_KONG_BNO', '2021-03-25')], {
          ...a2,
          dateOfBirth,
        }),
      }).law.earliestDate;
    expect(at('1985-08-04')).toBeUndefined();
    expect(at('1971-12-28')).toBeUndefined();
    expect(at('1971-12-27')).toBe('2036-12-27');
  });

  test('unless another route takes even longer after a long trip', () => {
    // Long Residence starts again and is complete on 2039-08-18; BN(O) is
    // open from the 65th birthday, more than ten years away as well.
    const on = (simulationDate: string, dateOfBirth = '1973-10-19') =>
      assess(simulationDate, {
        timeline: person([ep('HONG_KONG_BNO', '2023-11-11', '2039-12-31')], {
          ...a2,
          dateOfBirth,
          absences: [{ from: '2028-11-15', to: '2029-09-15' }],
        }),
      }).law;
    expect(on('2027-06-01')).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2038-10-19',
    });
    expect(on('2038-10-18').outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(on('2038-10-19').outcome).toBe('LIKELY_ELIGIBLE');
    // 65 only after that day: BN(O) itself, for which the English falls short.
    expect(on('2027-06-01', '1974-08-19')).toMatchObject({
      earliestDate: '2028-10-14',
      summary: expect.stringMatching(/^达到 B1 的话，BN\(O\) 2028-10-14 /),
    });
  });

  test('an unfinished questionnaire without a date of birth is still assessed', () => {
    for (const route of ['HONG_KONG_BNO', 'SKILLED_WORKER'] as const)
      expect(() =>
        assess('2026-12-27', {
          timeline: person([ep(route, '2022-03-25')], {
            ...a2,
            dateOfBirth: '',
          }),
        }),
      ).not.toThrow();
  });

  test('abroad on the birthday: the date is the day of the return', () => {
    const { law } = assess('2026-12-27', {
      timeline: person([ep('HONG_KONG_BNO', '2022-03-25')], {
        ...a2,
        dateOfBirth: '1964-08-04',
        absences: [{ from: '2029-07-20', to: '2029-08-25' }],
      }),
    });
    expect(law.earliestDate).toBe('2029-08-25');
  });

  test('only routes that need a lower level are named after the first', () => {
    const summary = (bno: string) =>
      assess('2026-12-27', {
        timeline: person(
          [ep('STUDENT', '2017-06-01', bno), ep('HONG_KONG_BNO', bno)],
          { ...a2, dateOfBirth: '1964-08-04' },
        ),
      }).law.summary;
    expect(summary('2022-06-01')).toMatch(
      /^达到 B1 的话，BN\(O\) 2027-05-04 就可以递交。/,
    );
    expect(summary('2023-01-01')).toMatch(
      /^达到 B2 的话，长居 2027-05-04 就可以递交；只到 B1 的话，BN\(O\) 2027-12-04 起可以递交。/,
    );
  });

  test('the note points at the route itself first: from 65 it needs neither', () => {
    const summary = (timeline: PersonTimeline) =>
      assess('2026-12-27', { timeline }).law.summary;
    const bno = (absences: PersonTimeline['absences']) =>
      summary(
        person([ep('HONG_KONG_BNO', '2022-03-01')], {
          dateOfBirth: '1964-08-04',
          lifeInTheUk: undefined,
          absences,
        }),
      );
    expect(bno([])).toBe(
      '按 BN(O)，Life in the UK 还没有填。等到 2029-08-04 再递交的话，你已满 65 岁，免英语和 Life in the UK。',
    );
    // Abroad on the birthday: from the day of the return.
    expect(bno([{ from: '2029-07-20', to: '2029-08-25' }])).toContain(
      '等到 2029-08-25 再递交',
    );
    // Long Residence comes first here and BN(O) is complete by 65 as well.
    expect(
      summary(
        person(studentFirst, {
          dateOfBirth: '1964-08-04',
          english: { cefrLevel: 'B2' },
          lifeInTheUk: undefined,
        }),
      ),
    ).toBe(
      '按长居，Life in the UK 还没有填。等到 2029-08-04 再递交的话，你已满 65 岁，免英语和 Life in the UK。',
    );
    expect(
      summary(
        person([ep('UK_ANCESTRY', '2024-10-09')], {
          dateOfBirth: '1965-03-02',
        }),
      ),
    ).toBe(
      '按英国血统，英语不够（要 B2）。等到 2030-03-02 再递交的话，你已满 65 岁，免英语和 Life in the UK。',
    );
  });

  // Skilled Worker from 2023-07-01: five years complete on 2028-07-01, filed
  // from 28 days before, while the permission still runs (task 293), with
  // applications until 2028-07-29 (SW 19.2(e)(ii)) unless in a Table 3 job
  // (SW 21.3), and ten years on 2033-06-03.
  const engineer = { socCode: '2136', salary: 60000 };
  const doctor = { socCode: '2211', salary: 90000 };
  const worker = (dateOfBirth: string, job: Partial<ImmigrationEpisode>) =>
    person([ep('SKILLED_WORKER', '2023-07-01', '2028-06-30', job)], {
      dateOfBirth,
    });
  const wait = (day: string) =>
    `等到 ${day} 再递交的话，你已满 65 岁，免英语和 Life in the UK。`;
  const tenYears =
    '另有一条路线：技术工作者（10 年），2033-06-03 起可以递交，那时你已满 65 岁，免英语和 Life in the UK。';
  test.each([
    ['on the last day to apply', '1963-07-29', engineer, wait('2028-07-29')],
    ['the day after it', '1963-07-30', engineer, tenYears],
    ['years after it', '1968-04-17', engineer, tenYears],
    [
      'within the 28 days before ten years are complete',
      '1968-06-10',
      engineer,
      tenYears.replace('2033-06-03', '2033-06-10'),
    ],
    ['in a job without a last day', '1968-04-17', doctor, wait('2033-04-17')],
    // Whether a doctor’s pay meets the national scale is left to confirm.
    [
      'once Long Residence has nothing left to confirm',
      '1968-08-17',
      doctor,
      '另有一条路线：长居，2033-08-17 起可以递交，那时你已满 65 岁，免英语和 Life in the UK。',
    ],
  ])(
    '65 %s: the note gives a route that can still be filed then',
    (_, dateOfBirth, job, note) => {
      const { law } = assess('2026-12-27', {
        timeline: worker(dateOfBirth, job),
      });
      expect(law).toMatchObject({
        pathwayYears: 5,
        earliestDate: '2028-06-03',
        summary: `按技术工作者（5 年），英语不够（要 B2）。${note}`,
      });
    },
  );

  test('the engine gives the same answer when asked on that day', () => {
    const renewed = person(
      [
        ep('SKILLED_WORKER', '2023-07-01', '2028-06-30', engineer),
        ep('SKILLED_WORKER', '2028-07-01', '2033-12-31', engineer),
      ],
      { dateOfBirth: '1968-04-17' },
    );
    const on = (date: string) => assess(date, { timeline: renewed }).law;
    for (const early of ['2033-04-17', '2033-06-02'])
      expect(on(early)).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: '2033-06-03',
      });
    expect(on('2033-06-03')).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 10,
    });
  });

  test('a permission still running on that day is taken as declared', () => {
    // It ends before the ten years are complete. A trip after that leaves no
    // section 3C, so only another one covers the rest.
    const timeline = person(
      [
        ep('SKILLED_WORKER', '2023-07-01', '2028-06-30', engineer),
        ep('SKILLED_WORKER', '2028-07-01', '2033-06-20', engineer),
      ],
      {
        dateOfBirth: '1968-06-10',
        absences: [{ from: '2033-06-25', to: '2033-07-05' }],
      },
    );
    expect(assess('2026-12-27', { timeline }).law.summary).toContain(
      '技术工作者（10 年），2033-06-21 起可以递交',
    );
    expect(assess('2033-06-10', { timeline }).law.earliestDate).toBe(
      '2033-06-21',
    );
  });

  test('a partner’s day at 65 follows what the principal can do by then', () => {
    const partner = worker('1968-04-17', {
      role: 'DEPENDANT',
      dependantOf: 'PARTNER',
    });
    const principal = worker('1985-01-01', engineer);
    const summary = (extra: Partial<PersonTimeline>) =>
      assess('2026-12-27', {
        timeline: partner,
        principal: { ...principal, english: { cefrLevel: 'B2' }, ...extra },
      }).law.summary;
    // The principal’s five-year window has closed by then, so they are to
    // have settled in it; already settled, there is nothing to add.
    expect(summary({})).toContain(
      wait('2033-04-17').replace(
        /。$/,
        '；前提是主申请人先按时定居（推算 2028-06-03 起可以申请）。',
      ),
    );
    expect(
      summary({ settled: { date: '2026-10-01', route: 'SKILLED_WORKER' } }),
    ).toContain(wait('2033-04-17'));
  });

  test('no day rests on a renewal granted by 2027-01-27 (contracts §24)', () => {
    const summary = (
      date: string,
      validTo: string,
      extra: Partial<PersonTimeline> = {},
      recordedTo?: string,
    ) =>
      assess(date, {
        timeline: person(
          [
            ep('SKILLED_WORKER', '2022-06-01', validTo, {
              ...engineer,
              recordedTo,
            }),
          ],
          { dateOfBirth: '1964-03-01', ...extra },
        ),
      }).law.summary;
    const note =
      '按技术工作者（5 年），英语不够（要 B2）。另有一条路线：技术工作者（10 年），2032-05-04 起可以递交，那时你已满 65 岁，免英语和 Life in the UK。';
    // Applications after five years until 2027-06-29 (SW 19.2(e)(ii)(1)).
    expect(summary('2026-12-27', '2027-02-20')).toBe(note);
    expect(summary('2026-12-27', '2027-01-20')).toBe(note);
    // Nor in a comparison on a later day, with that permission as renewed.
    const date = '2027-03-01';
    expect(
      summary(
        date,
        '2047-03-01',
        { skilledWorkerFiveYear: { date, refused: false } },
        '2027-01-20',
      ),
    ).toBe(note);
  });

  // A partner of the engineer, both on Skilled Worker (SW 39.1).
  const partnerRole = { role: 'DEPENDANT', dependantOf: 'PARTNER' } as const;
  const partner = (
    dateOfBirth: string,
    validFrom: string,
    validTo: string,
    extra: Partial<PersonTimeline> = {},
    before: ImmigrationEpisode[] = [],
  ) =>
    person([...before, ep('SKILLED_WORKER', validFrom, validTo, partnerRole)], {
      dateOfBirth,
      ...extra,
    });
  const principal = (
    validFrom: string,
    validTo: string,
    extra: Partial<PersonTimeline> = {},
    job: Partial<ImmigrationEpisode> = engineer,
  ) =>
    person([ep('SKILLED_WORKER', validFrom, validTo, job)], {
      dateOfBirth: '1980-01-01',
      english: { cefrLevel: 'B2' },
      ...extra,
    });
  const short = '按技术工作者，英语不够（要 B2）。';
  const missing = '按技术工作者，英语还没有填（要 B2）。';
  const settledFirst = (day: string, from: string) =>
    wait(day).replace(
      /。$/,
      `；前提是主申请人先按时定居（推算 ${from} 起可以申请）。`,
    );
  test.each([
    [
      'the principal’s five-year window has closed',
      '2026-12-27',
      partner('1963-10-13', '2023-06-01', '2028-05-31'),
      principal('2023-06-01', '2028-05-31'),
      short + settledFirst('2028-10-13', '2028-05-04'),
    ],
    [
      'nor does the principal rest on a renewal granted by 2027-01-27',
      '2026-12-27',
      partner('1963-10-13', '2023-06-01', '2027-01-20'),
      principal('2023-06-01', '2027-01-20'),
      short + settledFirst('2028-10-13', '2028-05-04'),
    ],
    [
      'it is still open: they apply together',
      '2026-12-27',
      partner('1963-10-13', '2023-06-01', '2029-05-31'),
      principal('2023-06-01', '2029-05-31'),
      short + wait('2028-10-13'),
    ],
    [
      'in a job without a window, with the same left to confirm',
      '2026-12-27',
      partner('1963-10-13', '2023-06-01', '2028-05-31'),
      principal('2023-06-01', '2028-05-31', {}, doctor),
      short + wait('2028-10-13'),
    ],
    [
      'the principal can apply after ten years by then',
      '2026-12-27',
      partner('1967-08-15', '2023-06-01', '2028-05-31'),
      principal('2022-06-01', '2027-05-31'),
      short + wait('2032-08-15'),
    ],
    [
      'only with a salary to confirm after ten years, not after five',
      '2027-01-06',
      partner('1966-08-15', '2022-06-01', '2028-04-13'),
      principal('2017-12-31', '2028-04-13', {
        absences: [{ from: '2023-05-03', to: '2023-11-21' }],
      }),
      short + settledFirst('2031-08-15', '2027-05-24'),
    ],
    [
      'the principal’s own ten years have something to confirm',
      '2027-02-10',
      partner('1964-04-29', '2024-05-14', '2028-08-10', { english: undefined }),
      principal(
        '2018-04-03',
        '2028-05-24',
        {},
        {
          ...engineer,
          salary: 49715,
        },
      ),
      // Long Residence leaves them nothing to confirm on the same day.
      missing + settledFirst('2029-04-29', '2028-03-06'),
    ],
    [
      'and the partner holds permission again only after them',
      '2027-02-10',
      person(
        [
          ep('SKILLED_WORKER', '2022-06-01', '2027-12-31', partnerRole),
          ep('SKILLED_WORKER', '2028-04-01', '2033-03-31', partnerRole),
        ],
        { dateOfBirth: '1968-06-15', english: undefined },
      ),
      principal(
        '2018-04-03',
        '2028-05-24',
        {},
        {
          ...engineer,
          salary: 49715,
        },
      ),
      missing + settledFirst('2033-06-15', '2028-04-01'),
    ],
    [
      'English is asked of the principal only by then',
      '2027-01-27',
      partner('1962-07-29', '2022-03-04', '2027-03-03', {
        lifeInTheUk: undefined,
      }),
      person(
        [
          ep('SKILLED_WORKER', '2021-06-01', '2026-05-31', engineer),
          ep('SKILLED_WORKER', '2026-06-01', '2029-06-08', engineer),
        ],
        { dateOfBirth: '1980-01-01', english: undefined },
      ),
      '按技术工作者，Life in the UK 还没有填。' +
        settledFirst('2027-07-29', '2027-01-27'),
    ],
    [
      'the principal can only settle after the birthday',
      '2028-04-10',
      person(
        [
          ep('SKILLED_WORKER', '2019-08-06', '2024-08-05', partnerRole),
          ep('SKILLED_WORKER', '2024-08-06', '2028-11-06', partnerRole),
        ],
        {
          dateOfBirth: '1965-07-08',
          english: undefined,
          absences: [{ from: '2029-09-27', to: '2030-03-29' }],
        },
      ),
      principal('2023-09-07', '2028-11-06', {
        absences: [{ from: '2027-09-03', to: '2028-03-28' }],
      }),
      '按长居，英语还没有填（要 B2）。另有一条路线：技术工作者，2035-03-01 起可以递交，那时你已满 65 岁，免英语和 Life in the UK；前提是主申请人先按时定居（推算 2033-02-28 起可以申请）。',
    ],
    [
      'together, where whether the principal was refused is not answered',
      '2028-01-10',
      partner('1963-10-13', '2023-06-01', '2029-05-31', { english: undefined }),
      principal('2023-06-01', '2029-05-31'),
      missing + wait('2028-10-13'),
    ],
    [
      'settled first, where that is not answered',
      '2028-01-10',
      partner('1963-10-13', '2023-06-01', '2028-05-31', { english: undefined }),
      principal('2023-06-01', '2028-05-31'),
      missing + settledFirst('2028-10-13', '2028-05-04'),
    ],
    [
      'Long Residence is open the same day and needs no one to settle',
      '2027-01-20',
      partner(
        '1965-12-06',
        '2023-02-07',
        '2027-01-25',
        { english: undefined },
        [ep('STUDENT', '2020-01-19', '2023-02-06')],
      ),
      principal('2023-02-07', '2027-01-25'),
      `${missing}另有一条路线：长居，2030-12-06 起可以递交，那时你已满 65 岁，免英语和 Life in the UK。`,
    ],
  ] as [string, string, PersonTimeline, PersonTimeline, string][])(
    'a partner at 65: %s',
    (_, date, timeline, by, note) => {
      expect(assess(date, { timeline, principal: by }).law.summary).toBe(note);
    },
  );

  test('a refusal answered for a later date is not read before 2027-01-27', () => {
    // As in the result itself: none can have been refused yet.
    const skilledWorkerFiveYear = { date: '2027-03-01', refused: true };
    const summary = (timeline: PersonTimeline, principal?: PersonTimeline) =>
      assess('2026-12-27', { timeline, principal }).law.summary;
    expect(
      summary({ ...worker('1963-07-29', engineer), skilledWorkerFiveYear }),
    ).toContain(wait('2028-07-29'));
    expect(
      summary(
        partner('1963-10-13', '2023-06-01', '2028-05-31'),
        principal('2023-06-01', '2028-05-31', { skilledWorkerFiveYear }),
      ),
    ).toBe(short + settledFirst('2028-10-13', '2028-05-04'));
  });

  test('other dependants at 65 keep the principal’s route, whatever they have not answered', () => {
    const talent = (extra: Partial<ImmigrationEpisode>) =>
      ep('GLOBAL_TALENT', '2024-06-14', '2029-06-13', extra);
    const summary = (
      of: Partial<PersonTimeline>,
      absences: PersonTimeline['absences'] = [],
    ) =>
      assess('2026-12-27', {
        timeline: person([talent(partnerRole)], {
          dateOfBirth: '1965-06-03',
          english: undefined,
          absences,
        }),
        principal: person([talent({ globalTalentEndorsement: 'PRIZE' })], of),
      }).law.summary;
    const note = `按全球人才，英语还没有填（要 B2）。${wait('2030-06-03')}`;
    expect(summary({ english: { cefrLevel: 'B2' } })).toBe(note);
    expect(summary({ english: undefined })).toBe(note);
    // The day itself is checked, not only the one they had together before.
    expect(
      summary({ english: { cefrLevel: 'B2' } }, [
        { from: '2029-09-01', to: '2030-04-01' },
      ]),
    ).toContain(wait('2035-03-04'));
  });

  test('a relative keeps the principal’s BN(O) day where another route comes first for them', () => {
    // Ten years of residence come first for the principal (HK 59.1(a)).
    const summary = (principal: Partial<PersonTimeline>) =>
      assess('2026-12-27', {
        timeline: person(
          [
            ep('HONG_KONG_BNO', '2023-02-01', '2027-12-31', {
              role: 'DEPENDANT',
              dependantOf: 'RELATIVE',
            }),
          ],
          { dateOfBirth: '1964-07-19', lifeInTheUk: undefined },
        ),
        principal: person(studentFirst, principal),
      }).law.summary;
    for (const answers of [
      { english: { cefrLevel: 'B2' } },
      { english: undefined },
      { english: { cefrLevel: 'B2' }, lifeInTheUk: undefined },
    ] as Partial<PersonTimeline>[])
      expect(summary(answers)).toContain(
        `按 BN(O)，Life in the UK 还没有填。${wait('2029-07-19')}`,
      );
  });

  test('a trip that starts on the birthday: from the day of the return', () => {
    // Whether they have left yet is not known on that day; what is still to
    // be confirmed, here about the partner, does not change that.
    const summary = (from: string) =>
      assess('2026-12-27', {
        timeline: person(
          [
            ep('FAMILY_PARTNER_OR_PARENT', '2023-02-01', '2027-12-31', {
              familyPermission: 'PARTNER_FIVE_YEAR',
            }),
          ],
          {
            dateOfBirth: '1964-07-19',
            lifeInTheUk: undefined,
            absences: [{ from, to: '2029-08-10' }],
          },
        ),
      }).law.summary;
    expect(summary('2029-07-18')).toContain(wait('2029-08-10'));
    expect(summary('2029-07-19')).toContain(wait('2029-08-10'));
    expect(summary('2029-07-20')).toContain(wait('2029-07-19'));
  });

  test('the engine gives a partner the same day, with the principal settled as the note says', () => {
    const renewed = (person: PersonTimeline): PersonTimeline => ({
      ...person,
      episodes: [
        ...person.episodes,
        {
          ...person.episodes[0],
          validFrom: '2028-06-01',
          validTo: '2033-05-31',
        },
      ],
    });
    const on = (date: string, settled?: PersonTimeline['settled']) =>
      assess(date, {
        timeline: renewed(partner('1963-10-13', '2023-06-01', '2028-05-31')),
        principal: {
          ...renewed(principal('2023-06-01', '2028-05-31')),
          settled,
        },
      }).law.outcome;
    const settled = { date: '2028-06-01', route: 'SKILLED_WORKER' } as const;
    expect(on('2028-10-12', settled)).toBe('LIKELY_NOT_ELIGIBLE');
    expect(on('2028-10-13', settled)).toBe('LIKELY_ELIGIBLE');
    expect(on('2028-10-13')).toBe('LIKELY_NOT_ELIGIBLE');
    // The premise in English.
    expect(
      assess('2026-12-27', {
        timeline: partner('1963-10-13', '2023-06-01', '2028-05-31'),
        principal: principal('2023-06-01', '2028-05-31'),
        locale: 'en',
      }).law.summary,
    ).toBe(
      'Under Skilled Worker, your English is below the B2 needed. If you wait until 2028-10-13 to apply, you will be 65 or over and exempt from English and Life in the UK, provided the principal applicant settles first, in time (they can apply from 2028-05-04).',
    );
  });

  test('a comparison that takes the principal as settled keeps that day', () => {
    // Within the principal’s window, and the partner’s own five years are
    // complete on 2030-02-01.
    const { law } = assess('2028-06-10', {
      timeline: partner('1966-08-15', '2025-02-01', '2048-06-10', {
        english: undefined,
      }),
      principal: principal('2023-06-01', '2048-06-10', {
        takenAsSettledOn: '2028-06-01',
        skilledWorkerFiveYear: { date: '2028-06-10', refused: false },
        episodes: [
          ep('SKILLED_WORKER', '2023-06-01', '2048-06-10', {
            ...engineer,
            recordedTo: '2028-05-31',
          }),
        ],
      }),
    });
    expect(law.earliestDate).toBe('2030-01-04');
    expect(law.summary).toContain(
      missing + settledFirst('2031-08-15', '2028-06-01'),
    );
  });

  test('what else has to be confirmed by that day is told', () => {
    // Whether a period in both Table 3 and Table 3a jobs has a last day to
    // apply is not settled (PD-654); on the first day it does not matter.
    expect(
      assess('2026-12-30', {
        timeline: person(
          [
            ep('SKILLED_WORKER', '2022-06-14', '2026-01-16', doctor),
            ep('SKILLED_WORKER', '2026-01-17', '2027-03-10', {
              socCode: '3213',
              salary: 37316,
            }),
          ],
          {
            dateOfBirth: '1965-01-06',
            english: { cefrLevel: 'B2' },
            lifeInTheUk: undefined,
          },
        ),
      }).law.summary,
    ).toBe(
      '按技术工作者（5 年），Life in the UK 还没有填。等到 2030-01-06 再递交的话，你已满 65 岁，免英语和 Life in the UK；还要确认：Skilled Worker 5 年定居的一次性申请机会（HC 791）。',
    );
    // Not the earnings of the last tax year, taken as unchanged.
    expect(
      assess('2026-12-27', {
        timeline: person(
          [
            ep('FAMILY_PARTNER_OR_PARENT', '2023-03-31', '2027-07-01', {
              familyPermission: 'PARTNER_FIVE_YEAR',
            }),
          ],
          { dateOfBirth: '1965-04-01' },
        ),
      }).law.summary,
    ).toBe(`按家庭伴侣或父母，英语不够（要 B2）。${wait('2030-04-01')}`);
  });

  test('a period that starts again after 65 is not cut short by the renewal', () => {
    expect(
      assess('2027-01-12', {
        timeline: person(
          [
            ep('SKILLED_WORKER', '2022-03-27', '2027-01-14', {
              socCode: '3213',
              salary: 37200,
            }),
          ],
          {
            dateOfBirth: '1965-06-04',
            lifeInTheUk: undefined,
            absences: [{ from: '2029-10-27', to: '2030-06-25' }],
          },
        ),
      }).law.summary,
    ).toContain('长居，2040-05-28 起可以递交');
  });
});

describe('waiting for the 15-year exception (EL 1.1(d), contracts §23)', () => {
  const dependant = { role: 'DEPENDANT', dependantOf: 'PARTNER' } as const;
  const episodes = [
    ep('STUDENT', '2014-03-01', '2019-05-31'),
    ep('SKILLED_WORKER', '2019-06-01', '2024-05-31', dependant),
    ep('HONG_KONG_BNO', '2024-06-01', '2032-12-31', dependant),
  ];
  const on = (person_: PersonTimeline) =>
    assess('2026-12-27', {
      timeline: person_,
      principal: person([ep('HONG_KONG_BNO', '2024-06-01')]),
    }).law;

  test.each([
    'A2',
    // The exception needs a certificate at A2 (EL 1.1(d)(ii)), which can still
    // be taken by then.
    'A1',
  ] as const)('a partner on %s keeps a date', (cefrLevel) => {
    const law = on(person(episodes, { english: { cefrLevel } }));
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2029-03-01',
    });
    expect(law.rule('CL-ENGLISH')).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining('EL 1.1(d)'),
    });
    expect(law.summary).toContain(
      '达到 B1 的话，BN(O) 现在就可以递交。内政部预计 2028 年 3 月起 BN(O) 定居要 B2 英语，已持签证的人也一样；真改了，B1 就不够。2029-03-01 时你在英国已满 15 年，有 A2 英语证书的话可能适用英语要求的例外，所以这里按这一天算。',
    );
  });

  test('more than ten years away it only counts before a route that is open', () => {
    // Fifteen years on 2037-06-15; Long Residence starts again on 2028-08-15
    // and needs B2 on 2038-07-18.
    const law = (english: 'A2' | 'B2') =>
      assess('2027-03-31', {
        timeline: person(
          [ep('HONG_KONG_BNO', '2022-06-15', '2039-12-31', dependant)],
          {
            english: { cefrLevel: english },
            absences: [{ from: '2028-01-01', to: '2028-08-15' }],
          },
        ),
        principal: person([ep('HONG_KONG_BNO', '2022-06-15')]),
      }).law;
    expect(law('A2').earliestDate).toBe('2027-05-18');
    expect(law('A2').summary).not.toContain('2037');
    expect(law('B2').rule('CL-LR-RESIDENCE-10Y')?.explanation).toContain(
      '2038-07-18',
    );
  });

  test('a main applicant has no such exception', () => {
    const law = on(
      person(
        episodes.map((e) => ({ ...e, role: 'MAIN', dependantOf: undefined })),
        { english: { cefrLevel: 'A2' } },
      ),
    );
    expect(law.earliestDate).toBeUndefined();
  });
});

describe('the date given is the first day the engine itself says likely eligible', () => {
  // Fixed Mulberry32 seeds: BN(O) holders, half of them turning 65 soon.
  const CASES = 150;
  function holder(seed: number) {
    let state = seed;
    const random = () => {
      state = (state + 0x6d2b79f5) | 0;
      let value = Math.imul(state ^ (state >>> 15), state | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
    const int = (min: number, max: number) =>
      min + Math.floor(random() * (max - min + 1));
    const pick = <T>(values: readonly T[]) => values[int(0, values.length - 1)];
    const day = (offset: number) => addDays('2026-12-27', offset);
    const earlier = ['STUDENT', 'SKILLED_WORKER', 'UK_ANCESTRY'] as const;
    const one = (dependantOf?: ImmigrationEpisode['dependantOf']) => {
      const bno = -int(30, 1500);
      const before = bno - int(400, 2600);
      const between = int(before + 60, bno - 60);
      return person(
        [
          ep(pick(earlier), day(before), day(between - 1)),
          ep(pick(earlier), day(between), day(bno - 1)),
          ep('HONG_KONG_BNO', day(bno), day(int(200, 1500)), {
            ...(dependantOf && { role: 'DEPENDANT', dependantOf }),
          }),
        ],
        {
          dateOfBirth: `${pick([int(1962, 1970), int(1971, 2000)])}-0${int(1, 9)}-1${int(0, 9)}`,
          english: { cefrLevel: pick(['A2', 'B1', 'B1', 'B2'] as const) },
          absences: Array.from({ length: int(0, 2) }, () => {
            const from = int(-1500, 60);
            return { from: day(from), to: day(from + int(5, 230)) };
          }),
        },
      );
    };
    const dependantOf = pick([
      undefined,
      undefined,
      'PARTNER',
      'RELATIVE',
    ] as const);
    return { timeline: one(dependantOf), principal: one() };
  }

  test.each(Array.from({ length: CASES }, (_, seed) => seed))(
    'seed %i',
    (seed) => {
      const request = holder(seed);
      // A later day needs the last permission renewed, as the date assumes.
      const on = (simulationDate: string, english: object = {}) => {
        const renewed = (timeline: PersonTimeline) => {
          const last = timeline.episodes.at(-1)!;
          return last.validTo < simulationDate
            ? {
                ...timeline,
                episodes: [
                  ...timeline.episodes.slice(0, -1),
                  { ...last, validTo: addDays(simulationDate, 40) },
                ],
              }
            : timeline;
        };
        return evaluate({
          timeline: { ...renewed(request.timeline), ...english },
          principal: { ...renewed(request.principal), ...english },
          simulationDate,
          ruleSetIds: ['current-law-2026-11'],
        }).byRuleSet['current-law-2026-11']!;
      };
      const { outcome, earliestDate, rules, summary } = on('2026-12-27');
      expect(summary ?? '').not.toMatch(/undefined|NaN/);
      if (outcome === 'LIKELY_ELIGIBLE') return;
      // The result can also give a date and say that English falls short, or is
      // still open, on that day: theirs or the principal's.
      const met = rules.every(
        ({ id, status, principalNeeds }) =>
          (id !== 'CL-ENGLISH' || status === 'PASS') && !principalNeeds,
      );
      if (earliestDate)
        expect(
          on(earliestDate, met ? {} : { english: { cefrLevel: 'C2' } }).outcome,
        ).toBe('LIKELY_ELIGIBLE');
      const early: string[] = [];
      for (let month = 1; month <= 120; month++) {
        const date = addMonths('2026-12-01', month);
        if (date >= (earliestDate ?? '2036-12-27')) break;
        if (on(date).outcome === 'LIKELY_ELIGIBLE') early.push(date);
      }
      expect(early).toEqual([]);
    },
    // Up to 120 assessments; CI has taken up to about 5x as long.
    30_000,
  );
});
