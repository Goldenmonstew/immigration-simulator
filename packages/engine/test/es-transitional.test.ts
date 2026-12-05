import { describe, expect, test } from 'vitest';
import { evaluate } from '../src/evaluate';
import {
  esTransitionalCareWorker,
  esTransitionalHealthEducation,
} from '../src/rules/es-transitional';
import type { ImmigrationEpisode } from '../src/types';
import { runRule } from '../src/rule';
import { run, timeline } from './helpers';

function care(
  validFrom: string,
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode {
  return {
    route: 'SKILLED_WORKER',
    role: 'MAIN',
    validFrom,
    validTo: '2028-01-31',
    socCode: '6135',
    salary: 25000,
    ...extra,
  };
}

describe('ES-TRANSITIONAL-CARE-WORKER', () => {
  test('care worker who entered in 2023 on £25,000 keeps 5 years', () => {
    expect(
      run(esTransitionalCareWorker, { episodes: [care('2023-02-01')] }).status,
    ).toBe('PASS');
  });

  test('A4#8a grant on or after the cut-off could follow a 2025-05-11 application', () => {
    expect(
      run(esTransitionalCareWorker, { episodes: [care('2025-05-11')] }).status,
    ).toBe('PASS');
    for (const grant of ['2025-05-12', '2025-05-14']) {
      expect(
        run(esTransitionalCareWorker, { episodes: [care(grant)] }),
      ).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-036'],
      });
    }
  });

  test('review33d-1 #2 known salary or a CoS after the cut-off settles a post-cut-off grant', () => {
    expect(
      run(esTransitionalCareWorker, {
        episodes: [care('2025-06-01', { salary: 24999 })],
      }).status,
    ).toBe('FAIL');
    expect(
      run(esTransitionalCareWorker, {
        episodes: [
          care('2025-06-01', { sponsorshipCertificateDate: '2025-05-20' }),
        ],
      }).status,
    ).toBe('FAIL');
    expect(
      run(esTransitionalCareWorker, {
        episodes: [
          care('2025-06-01', { sponsorshipCertificateDate: '2025-05-01' }),
        ],
      }),
    ).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-036'] });
  });

  test('salary: £24,999 fails, missing is unknown', () => {
    expect(
      run(esTransitionalCareWorker, {
        episodes: [care('2023-02-01', { salary: 24999 })],
      }).status,
    ).toBe('FAIL');
    expect(
      run(esTransitionalCareWorker, {
        episodes: [care('2023-02-01', { salary: undefined })],
      }).status,
    ).toBe('UNKNOWN');
  });

  test('A4#9 the further visa at £24,999 requires genuine sector work', () => {
    const applicant = timeline({
      episodes: [care('2023-02-01', { salary: 24999, validTo: '2028-03-01' })],
    });
    for (const [locale, condition] of [
      ['zh-CN', '仅限从事该行业真实工作'],
      ['en', 'only for genuine work in the sector'],
    ] as const) {
      const r = evaluate({
        timeline: applicant,
        simulationDate: '2028-02-01',
        locale,
      });
      const rules = r.byRuleSet['earned-settlement-2026-11']!.rules;
      expect(
        rules.find((rule) => rule.id === 'ES-TRANSITIONAL-CARE-WORKER'),
      ).toMatchObject({
        status: 'FAIL',
        explanation: expect.stringContaining(condition),
      });
    }
  });

  test('A4#8b missing SOC leaves both possible arrangements unknown, with a request for SOC', () => {
    const r = evaluate({
      timeline: timeline({
        episodes: [
          care('2023-03-01', { socCode: undefined, validTo: '2028-12-31' }),
        ],
        incomeYears: timeline().incomeYears.map((year) => ({
          ...year,
          earnings: 25000,
        })),
      }),
      simulationDate: '2028-03-01',
    }).byRuleSet['earned-settlement-2026-11']!;
    expect(r.outcome).toBe('INSUFFICIENT_INFORMATION');
    for (const id of [
      'ES-TRANSITIONAL-CARE-WORKER',
      'ES-TRANSITIONAL-HEALTH-EDUCATION',
    ]) {
      expect(r.rules.find((rule) => rule.id === id)).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining('SOC'),
      });
    }
    expect(
      run(esTransitionalCareWorker, {
        episodes: [care('2023-03-01', { socCode: undefined, salary: 24999 })],
      }).status,
    ).toBe('FAIL');
  });

  test('care worker before the cut-off who returned after it is unknown (PD-036)', () => {
    const result = run(esTransitionalCareWorker, {
      episodes: [
        care('2023-02-01', { validTo: '2024-01-31' }),
        care('2025-08-01'),
      ],
    });
    expect(result.status).toBe('UNKNOWN');
    expect(result.pendingDetails).toEqual(['PD-036']);
  });

  test('other occupations do not apply', () => {
    expect(run(esTransitionalCareWorker).status).toBe('FAIL');
  });
});

describe('ES-TRANSITIONAL-HEALTH-EDUCATION', () => {
  const job = (
    validFrom: string,
    socCode = '6131',
    extra: Partial<ImmigrationEpisode> = {},
  ): ImmigrationEpisode => ({
    route: 'SKILLED_WORKER',
    role: 'MAIN',
    validFrom,
    validTo: '2029-12-31',
    socCode,
    salary: 26000,
    ...extra,
  });
  const at = (episodes: ImmigrationEpisode[], date = '2029-03-01') =>
    run(esTransitionalHealthEducation, { episodes }, date);

  test('a nursing auxiliary who came in 2024 keeps the 5-year pathway', () => {
    const rule = at([job('2024-03-01')]);
    expect(rule.status).toBe('PASS');
    expect(rule.assumptions?.join('')).toContain('p46');
    const es = evaluate({
      timeline: timeline({ episodes: [job('2024-03-01')] }),
      simulationDate: '2029-03-01',
    }).byRuleSet['earned-settlement-2026-11']!;
    expect(es).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 5 });
    expect(es.assumptions.join('')).toContain('过渡安排与标准路径');
    expect(at([job('2024-03-01', '6112')]).status).toBe('PASS');
  });

  test('cut-off: 2025-05-11 applies; a first permission from 2025-05-12 is pending unless its CoS is later (review205-1)', () => {
    expect(at([job('2025-05-11')]).status).toBe('PASS');
    expect(at([job('2025-05-12')])).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-036', 'PD-650'],
    });
    expect(
      at([
        job('2025-05-12', '6131', { sponsorshipCertificateDate: '2025-05-12' }),
      ]).status,
    ).toBe('FAIL');
  });

  test('in the UK before the cut-off but in the job only after it is pending (PD-039, PD-650)', () => {
    const switched = at([
      job('2023-09-01', '6131', { route: 'STUDENT', socCode: undefined }),
      job('2025-06-01'),
    ]);
    expect(switched).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-039', 'PD-650'],
    });
  });

  // SRC-813 Appendix 4, Recommendation 4 Response (p13) and Recommendation
  // 16 Response (p21) against SRC-001 p44.
  const inLocale = (
    episodes: ImmigrationEpisode[],
    locale: 'zh-CN' | 'en',
    simulationDate = '2029-03-01',
  ) =>
    runRule(esTransitionalHealthEducation, {
      timeline: timeline({ episodes }),
      simulationDate,
      locale,
    });
  const REC_4 = {
    srcId: 'SRC-813',
    locator: 'Appendix 4, Recommendation 4 Response, p13',
  };
  const REC_16 = {
    srcId: 'SRC-813',
    locator: 'Appendix 4, Recommendation 16 Response, p21',
  };

  test.each(['zh-CN', 'en'] as const)(
    'task 205: the government response says joined the route, p44 says came to the UK (%s)',
    (locale) => {
      const rule = inLocale(
        [
          job('2023-09-01', '6131', { route: 'STUDENT', socCode: undefined }),
          job('2025-06-01'),
        ],
        locale,
      );
      expect(rule.status).toBe('UNKNOWN');
      expect(rule.pendingDetails).toEqual(['PD-039', 'PD-650']);
      expect(rule.sources).toEqual([
        ...esTransitionalHealthEducation.meta.sources,
        REC_4,
        REC_16,
      ]);
      expect(rule.explanation).toContain(
        locale === 'en'
          ? 'p44 requires having come to the UK before the cut-off, while the government responses to Recommendations 4 and 16 (SRC-813) refer to having joined, or entered or switched into, the route before it.'
          : 'p44 以截止前"来到英国"为条件，SRC-813 对 Recommendation 4、16 的回应则写截止前"加入"或"进入或转入"该路线',
      );
    },
  );

  test.each(['zh-CN', 'en'] as const)(
    'task 205: the government response confirms the strengthened minimum requirements (%s)',
    (locale) => {
      const rule = inLocale([job('2024-03-01')], locale);
      expect(rule.status).toBe('PASS');
      expect(rule.sources).toEqual([
        ...esTransitionalHealthEducation.meta.sources,
        REC_4,
      ]);
      const assumptions = rule.assumptions!.join('');
      expect(assumptions).toContain(
        locale === 'en'
          ? 'the government response to Recommendation 4 (SRC-813) states that this group must meet the strengthened minimum requirements'
          : 'SRC-813 对 Recommendation 4 的回应写明这一群体须满足 Earned Settlement 普遍适用的强化最低要求',
      );
      expect(assumptions).not.toContain(
        locale === 'en' ? 'they are applied following Table 1' : '按 Table 1',
      );
    },
  );

  test('task 205: both documents agree when the job began before the cut-off or the person came after it', () => {
    expect(inLocale([job('2025-05-11')], 'en').status).toBe('PASS');
    // Came on another route after the cut-off, then moved into the job.
    const after = inLocale(
      [
        job('2025-06-01', '6131', {
          route: 'STUDENT',
          socCode: undefined,
          validTo: '2025-12-31',
        }),
        job('2026-01-01'),
      ],
      'en',
    );
    expect(after.status).toBe('FAIL');
    expect(after.pendingDetails).toBeUndefined();
    expect(after.sources).toEqual(esTransitionalHealthEducation.meta.sources);
  });

  test('another Table 3a occupation is pending (PD-038); others do not apply', () => {
    expect(at([job('2024-03-01', '6133')])).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-038'],
    });
    // RQF 6+ Table 3 nurse and a care worker are not this arrangement.
    expect(at([job('2024-03-01', '2231')]).status).toBe('FAIL');
    expect(at([job('2024-03-01', '6135')]).status).toBe('FAIL');
    // Review205-1 risk 2: without a SOC code, a first Skilled Worker
    // permission from the cut-off could still be this arrangement.
    expect(
      at([job('2025-05-12', '6131', { socCode: undefined })]).explanation,
    ).toContain('SOC 2020');
    expect(
      at([
        job('2025-05-12', '6131', {
          socCode: undefined,
          sponsorshipCertificateDate: '2025-05-20',
        }),
      ]).status,
    ).toBe('FAIL');
  });

  // Review205-1 risk 2: SRC-813 Recommendation 16 Response (p21) uses the
  // care worker wording, "entered or switched into" the route.
  test.each(['zh-CN', 'en'] as const)(
    'review205-1: a first permission in the job on or after the cut-off follows the care worker rule (%s)',
    (locale) => {
      const direct = inLocale([job('2025-06-01')], locale);
      expect(direct).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-036', 'PD-650'],
      });
      expect(direct.sources).toEqual([
        ...esTransitionalHealthEducation.meta.sources,
        REC_4,
        REC_16,
      ]);
      expect(direct.explanation).toContain(
        locale === 'en'
          ? 'That date alone cannot rule out an application before it, and which date governs across the cut-off (application, grant or arrival) remains unsettled, as for care workers (PD-036).'
          : '仅凭许可日期无法排除在截止前申请，跨截止点时以申请、获批还是入境日为准未定，与 care worker 同一口径（PD-036）',
      );
      // A CoS before the cut-off does not settle it; one on or after does.
      expect(
        inLocale(
          [
            job('2025-06-01', '6131', {
              sponsorshipCertificateDate: '2025-05-01',
            }),
          ],
          locale,
        ).status,
      ).toBe('UNKNOWN');
      const cos = inLocale(
        [
          job('2025-06-01', '6131', {
            sponsorshipCertificateDate: '2025-05-20',
          }),
        ],
        locale,
      );
      expect(cos.status).toBe('FAIL');
      expect(cos.pendingDetails).toBeUndefined();
      expect(cos.sources).toEqual([
        { srcId: 'SRC-001', locator: 'p44' },
        { srcId: 'SRC-004', locator: 'SW 1.2(d)' },
        REC_16,
      ]);
      expect(cos.explanation).toContain('SW 1.2(d)');
    },
  );

  // Review205-2 risk 4: without the current SOC, a first Skilled Worker
  // permission held as a dependant or in a known occupation outside Table 3a
  // shows the move into this job came after the cut-off.
  test.each(['zh-CN', 'en'] as const)(
    'review205-2: a missing SOC after a first permission in another occupation or as a dependant fails (%s)',
    (locale) => {
      const missing = { socCode: undefined, salary: 24000 };
      const dependantFirst = inLocale(
        [
          job('2025-05-12', '6131', {
            role: 'DEPENDANT',
            dependantOf: 'PARTNER',
            socCode: undefined,
            salary: undefined,
            validTo: '2025-12-31',
          }),
          job('2026-01-01', '6131', missing),
        ],
        locale,
      );
      const otherSoc = inLocale(
        [
          job('2025-05-12', '2136', { validTo: '2025-12-31' }),
          job('2026-01-01', '6131', missing),
        ],
        locale,
      );
      // Review205-3 risk 2a: the explanation states the actual reason.
      expect(dependantFirst.status).toBe('FAIL');
      expect(dependantFirst.explanation).toContain(
        locale === 'en'
          ? 'the earliest permission started on 2025-05-12, not before the cut-off, and the current continuous Skilled Worker permission as main applicant only began on 2026-01-01'
          : '最早一段许可自 2025-05-12 起，不早于截止点，当前这段连续的 Skilled Worker 主申请许可到 2026-01-01 才开始',
      );
      expect(otherSoc.status).toBe('FAIL');
      expect(otherSoc.explanation).toContain(
        locale === 'en'
          ? 'the earliest permission started on 2025-05-12, not before the cut-off, in SOC 2136, outside Table 3a, and the current job came later'
          : '最早一段许可自 2025-05-12 起，不早于截止点，当时的职业为 SOC 2136，不属 Table 3a，当前岗位是之后才转入的',
      );
      const cos = inLocale(
        [
          job('2025-06-01', '6131', {
            ...missing,
            sponsorshipCertificateDate: '2025-05-20',
          }),
        ],
        locale,
      );
      expect(cos.status).toBe('FAIL');
      expect(cos.explanation).toContain('SW 1.2(d)');
      expect(cos.sources).toContainEqual(REC_16);
    },
  );

  test('review205-2: a missing SOC after a first permission that may be this job still asks for it', () => {
    const missing = { socCode: undefined };
    for (const first of ['6131', '6133', undefined]) {
      const rule = inLocale(
        [
          job('2025-05-12', first ?? '6131', {
            socCode: first,
            validTo: '2025-12-31',
          }),
          job('2026-01-01', '6131', missing),
        ],
        'en',
      );
      expect(rule.status).toBe('UNKNOWN');
      expect(rule.explanation).toContain('SOC 2020');
    }
  });

  // Review205-3 risk 2a: a break in permission after the cut-off, then a
  // Skilled Worker permission without SOC.
  test.each(['zh-CN', 'en'] as const)(
    'review205-3: a missing SOC after a break in permission names the real reason (%s)',
    (locale) => {
      const rule = inLocale(
        [
          job('2025-05-12', '6131', { validTo: '2025-08-31' }),
          job('2025-11-01', '6131', { socCode: undefined }),
        ],
        locale,
      );
      expect(rule.status).toBe('FAIL');
      expect(rule.explanation).toContain(
        locale === 'en'
          ? 'the current continuous Skilled Worker permission as main applicant only began on 2025-11-01'
          : '当前这段连续的 Skilled Worker 主申请许可到 2025-11-01 才开始',
      );
      expect(rule.explanation).not.toContain(
        locale === 'en' ? 'as a dependant' : 'dependant 身份',
      );
      // The same with the SOC filled in.
      expect(
        inLocale(
          [
            job('2025-05-12', '6131', { validTo: '2025-08-31' }),
            job('2025-11-01'),
          ],
          locale,
        ).status,
      ).toBe('FAIL');
    },
  );

  // Review205-3 risk 2b: entering the route after the cut-off fails before
  // the occupation examples are checked (PD-038).
  test.each(['zh-CN', 'en'] as const)(
    'review205-3: a Table 3a occupation outside the examples entered after the cut-off fails (%s)',
    (locale) => {
      const cos = (socCode: string | undefined) =>
        inLocale(
          [
            job('2025-06-01', '6131', {
              socCode,
              sponsorshipCertificateDate: '2025-05-20',
            }),
          ],
          locale,
        );
      // Missing SOC and 6133 now agree.
      expect(cos(undefined).status).toBe('FAIL');
      expect(cos('6133')).toMatchObject({ status: 'FAIL' });
      expect(cos('6133').pendingDetails).toBeUndefined();
      expect(cos('6133').explanation).toContain('SW 1.2(d)');
      const later = inLocale(
        [
          job('2025-06-01', '6131', {
            route: 'STUDENT',
            socCode: undefined,
            validTo: '2025-12-31',
          }),
          job('2026-01-01', '6133'),
        ],
        locale,
      );
      expect(later.status).toBe('FAIL');
      // Not settled by the dates: the occupation examples still decide.
      for (const episodes of [
        [job('2025-06-01', '6133')],
        [job('2024-03-01', '6133')],
        [
          job('2023-09-01', '6131', {
            route: 'STUDENT',
            socCode: undefined,
            validTo: '2025-05-31',
          }),
          job('2025-06-01', '6133'),
        ],
      ])
        expect(inLocale(episodes, locale)).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-038'],
        });
    },
  );
});
