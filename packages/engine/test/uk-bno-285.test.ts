import { describe, expect, test } from 'vitest';
import { adaptUkResult } from '../src/country-result';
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

  test('the reminder stands beside a conclusion resting on B1 from that month, with its source', () => {
    const later = [ep('HONG_KONG_BNO', '2023-06-01')];
    const { result, law } = assess('2026-12-27', { timeline: person(later) });
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2028-05-04',
    });
    expect(law.summary).toBe(
      '内政部预计 2028 年 3 月起 BN(O) 定居要 B2 英语，已持签证的人也一样（SRC-862）；规则还没有改，这里按现行的 B1 判断。',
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

  test('Long Residence is held to its own B2 and gets no reminder', () => {
    const { law } = assess('2026-12-27', {
      timeline: person(
        [
          ep('STUDENT', '2017-09-01', '2025-01-31'),
          ep('HONG_KONG_BNO', '2025-02-01'),
        ],
        { english: { cefrLevel: 'B2' } },
      ),
    });
    expect(law.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
    expect(law).not.toHaveProperty('summary');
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
