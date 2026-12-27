import { describe, expect, test } from 'vitest';
import { evaluate } from '../src/evaluate';
import {
  esTransitionalCareWorker,
  esTransitionalHealthEducation,
} from '../src/rules/es-transitional';
import type { ImmigrationEpisode } from '../src/types';
import { runRule } from '../src/rule';
import { figures, run, timeline } from './helpers';

// Review215-1 (decision 4): Statement of Changes HC 791 (SRC-814 APP SW11,
// SW 21.2, p16) states the Skilled Worker groups: care workers (SW 21.2(b)(i))
// and Table 3a jobs (SW 21.2(b)(ii)), with a grant applied for before the
// cut-off (SW 21.2(a)). PD-036, PD-038, PD-039 and PD-650 are closed for these
// rules; each rewritten expectation below says what changed.
const NO_PD = { pendingDetails: undefined };
/** Keeps an absent pendingDetails as a key, so NO_PD can match it. */
const pd = <T extends { pendingDetails?: string[] }>(r: T) => ({
  ...r,
  pendingDetails: r.pendingDetails,
});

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
    // Review215-1: SW 21.2(a) turns on the application date, which the grant
    // date cannot show; still UNKNOWN, no longer pending PD-036.
    for (const grant of ['2025-05-12', '2025-05-14']) {
      expect(
        pd(run(esTransitionalCareWorker, { episodes: [care(grant)] })),
      ).toMatchObject({
        status: 'UNKNOWN',
        ...NO_PD,
        explanation: expect.stringContaining('SW 21.2(a)'),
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
      pd(
        run(esTransitionalCareWorker, {
          episodes: [
            care('2025-06-01', { sponsorshipCertificateDate: '2025-05-01' }),
          ],
        }),
      ),
    ).toMatchObject({ status: 'UNKNOWN', ...NO_PD }); // review215-1, as above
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

  // Review215-1: the earlier care work is outside the continuous period, so
  // only the application for the 2025-08-01 grant counts (SW 21.2(a)); that
  // is unknown from its start date. Was pending PD-036.
  test('care worker before the cut-off who returned after it is unknown (SW 21.2(a))', () => {
    const result = run(esTransitionalCareWorker, {
      episodes: [
        care('2023-02-01', { validTo: '2024-01-31' }),
        care('2025-08-01'),
      ],
    });
    expect(result.status).toBe('UNKNOWN');
    expect(result.pendingDetails).toBeUndefined();
    expect(result.explanation).toContain('SW 21.2(a)');
  });

  test.each(['zh-CN', 'en'] as const)(
    'review215-1: earlier Table 3 / 3a jobs count towards the care worker group (SW 21.2(b)(i)) (%s)',
    (locale) => {
      const rule = (episodes: ImmigrationEpisode[]) =>
        runRule(esTransitionalCareWorker, {
          timeline: timeline({ episodes }),
          simulationDate: '2028-01-01',
          locale,
        });
      // A nursing auxiliary (Table 3a) from 2024, then a care worker.
      const moved = rule([
        care('2024-03-01', { socCode: '6131', validTo: '2025-08-31' }),
        care('2025-09-01'),
      ]);
      expect(moved.status).toBe('PASS');
      expect(moved.explanation).toContain('2024-03-01');
      // A permission before it that started after the cut-off rules out an
      // application before it.
      const late = rule([
        care('2025-06-01', {
          route: 'STUDENT',
          socCode: undefined,
          validTo: '2025-08-31',
        }),
        care('2025-09-01'),
      ]);
      expect(pd(late)).toMatchObject({ status: 'FAIL', ...NO_PD });
      expect(late.explanation).toContain('2025-06-01');
      expect(late.sources).toContainEqual({
        srcId: 'SRC-814',
        locator: 'APP SW11, SW 21.2, p16',
      });
    },
  );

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
    // Review215-1: SW 21.2(a) settles which date governs (PD-036, PD-650);
    // the application date is unknown, so UNKNOWN without the PDs.
    expect(pd(at([job('2025-05-12')]))).toMatchObject({
      status: 'UNKNOWN',
      ...NO_PD,
    });
    expect(
      at([
        job('2025-05-12', '6131', { sponsorshipCertificateDate: '2025-05-12' }),
      ]).status,
    ).toBe('FAIL');
  });

  // Review215-1: SW 21.2(a) counts an application before the cut-off, not
  // coming to the UK (PD-039, PD-650 closed). A switch from another route
  // with no CoS date is unknown; a CoS on or after the cut-off fails.
  test('in the UK before the cut-off but in the job only after it turns on the application (SW 21.2(a))', () => {
    const student = job('2023-09-01', '6131', {
      route: 'STUDENT',
      socCode: undefined,
    });
    const switched = at([student, job('2025-06-01')]);
    expect(pd(switched)).toMatchObject({ status: 'UNKNOWN', ...NO_PD });
    expect(
      at([
        student,
        job('2025-06-01', '6131', { sponsorshipCertificateDate: '2025-05-20' }),
      ]).status,
    ).toBe('FAIL');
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

  // Review215-1: task 205 reported the conflict between p44 ("came to the
  // UK") and SRC-813 ("joined the route"). HC 791 SW 21.2(a) settles it by
  // the application date, so the result cites SRC-814 and no longer the two
  // documents or PD-039 / PD-650.
  test.each(['zh-CN', 'en'] as const)(
    'task 205: came to the UK before the cut-off, joined the job after it, now under SW 21.2(a) (%s)',
    (locale) => {
      const rule = inLocale(
        [
          job('2023-09-01', '6131', { route: 'STUDENT', socCode: undefined }),
          job('2025-06-01'),
        ],
        locale,
      );
      expect(rule.status).toBe('UNKNOWN');
      expect(rule.pendingDetails).toBeUndefined();
      expect(rule.sources).toEqual(esTransitionalHealthEducation.meta.sources);
      expect(rule.sources).toContainEqual({
        srcId: 'SRC-814',
        locator: 'APP SW11, SW 21.2, p16',
      });
      expect(rule.explanation).toContain(
        locale === 'en'
          ? 'HC 791 SW 21.2(a) turns on an application made before the cut-off'
          : 'HC 791 的 SW 21.2(a) 以截止前递交的申请为准',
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
          ? 'the government response to Recommendation 4 of the Home Affairs Committee report (HC 801) states that this group must meet the strengthened minimum requirements'
          : '政府对内政委员会报告 Recommendation 4 的回应（HC 801）写明这一群体须满足 Earned Settlement 普遍适用的强化最低要求',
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

  // Review215-1: SW 21.2(b)(ii) names all of Table 3a, not only the two p44
  // examples (PD-038 closed), so another Table 3a occupation passes.
  test('another Table 3a occupation applies; others do not apply', () => {
    expect(pd(at([job('2024-03-01', '6133')]))).toMatchObject({
      status: 'PASS',
      ...NO_PD,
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
      // Review215-1: the application date governs (SW 21.2(a)); unknown from
      // the start date, so UNKNOWN without PD-036 / PD-650, citing SRC-814.
      const direct = inLocale([job('2025-06-01')], locale);
      expect(pd(direct)).toMatchObject({ status: 'UNKNOWN', ...NO_PD });
      expect(direct.sources).toEqual(
        esTransitionalHealthEducation.meta.sources,
      );
      expect(direct.explanation).toContain(
        locale === 'en'
          ? 'the permission start date alone cannot show whether it was'
          : '仅凭许可起始日无法确定申请是否早于截止点',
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
      // Review215-1: cites SW 21.2(a) in place of the Recommendation 16 Response.
      expect(cos.sources).toEqual([
        { srcId: 'SRC-001', locator: 'p44' },
        { srcId: 'SRC-004', locator: 'SW 1.2(d)' },
        { srcId: 'SRC-814', locator: 'APP SW11, SW 21.2, p16' },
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
      // Task 221 risk 6: SW 21.2(a) in place of the Recommendation 16
      // Response.
      expect(cos.sources).toContainEqual({
        srcId: 'SRC-814',
        locator: 'APP SW11, SW 21.2, p16',
      });
      expect(cos.sources).not.toContainEqual(REC_16);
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
      // Review215-1: no longer decided by the p44 examples (PD-038 closed):
      // 6133 is in Table 3a, so the dates decide as for 6131.
      expect(inLocale([job('2024-03-01', '6133')], locale).status).toBe('PASS');
      for (const episodes of [
        [job('2025-06-01', '6133')],
        [
          job('2023-09-01', '6131', {
            route: 'STUDENT',
            socCode: undefined,
            validTo: '2025-05-31',
          }),
          job('2025-06-01', '6133'),
        ],
      ])
        expect(pd(inLocale(episodes, locale))).toMatchObject({
          status: 'UNKNOWN',
          ...NO_PD,
        });
    },
  );
});

// Review215-2 risk 4: SW 21.2(a) looks at the 5-year qualifying period, as
// CL-SW-FIVE-YEAR does, not at the first grant of a longer continuous run.
// Suggestion 4: an open result names the CoS date the user can add.
describe('review215-2: the SW 21.2(a) window and the CoS hint', () => {
  const grant = (
    validFrom: string,
    validTo: string,
    socCode: string,
    extra: Partial<ImmigrationEpisode> = {},
  ): ImmigrationEpisode => ({
    route: 'SKILLED_WORKER',
    role: 'MAIN',
    validFrom,
    validTo,
    socCode,
    salary: 26000,
    ...extra,
  });
  // In the job since 2019, renewed from the cut-off day.
  const long = (socCode: string, cos?: string) => [
    grant('2019-01-01', '2025-05-11', socCode),
    grant('2025-05-12', '2031-05-11', socCode, {
      ...(cos ? { sponsorshipCertificateDate: cos } : {}),
    }),
  ];
  const WINDOW = {
    'zh-CN': '5 年合格期（2026-01-01 起）内最早的许可自 2025-05-12 起',
    en: 'The earliest permission in the 5-year qualifying period (from 2026-01-01) starts on 2025-05-12',
  };
  const HINT = {
    'zh-CN': '可补填 2025-05-12 起那段许可的 CoS 签发日',
    en: 'You can add the CoS issue date for the permission from 2025-05-12',
  };

  for (const [name, rule, socCode] of [
    ['ES-TRANSITIONAL-CARE-WORKER', esTransitionalCareWorker, '6135'],
    ['ES-TRANSITIONAL-HEALTH-EDUCATION', esTransitionalHealthEducation, '6131'],
  ] as const) {
    test.each(['zh-CN', 'en'] as const)(
      `${name}: grants before the 5-year period do not count (%s)`,
      (locale) => {
        const at = (episodes: ImmigrationEpisode[], simulationDate: string) =>
          runRule(rule, {
            timeline: timeline({ episodes }),
            simulationDate,
            locale,
          });
        // The 2019 grant is still within the 5 years to 2029-01-01.
        expect(at(long(socCode, '2025-05-12'), '2029-01-01').status).toBe(
          'PASS',
        );
        // From 2026-01-01 only the 2025-05-12 grant is in the period; its
        // CoS on the cut-off day rules out an earlier application.
        const late = at(long(socCode, '2025-05-12'), '2031-01-01');
        expect(pd(late)).toMatchObject({ status: 'FAIL', ...NO_PD });
        expect(late.explanation).toContain(WINDOW[locale]);
        expect(late.explanation).toContain('SW 1.2(d)');
        // Without the CoS date it is open, and the hint names the grant.
        const open = at(long(socCode), '2031-01-01');
        expect(pd(open)).toMatchObject({ status: 'UNKNOWN', ...NO_PD });
        expect(open.explanation).toContain(WINDOW[locale]);
        expect(open.explanation).toContain(HINT[locale]);
        // A single grant from the cut-off day: the hint, without the window.
        const single = at(
          [grant('2025-05-12', '2030-05-11', socCode)],
          '2029-01-01',
        );
        expect(single.status).toBe('UNKNOWN');
        expect(single.explanation).toContain(HINT[locale]);
        expect(single.explanation).not.toContain(WINDOW[locale]);
      },
    );
  }
});

// Task 221 (post-merge review of task 215).
const HC791_SW_21_2 = {
  srcId: 'SRC-814',
  locator: 'APP SW11, SW 21.2, p16',
};
const REC_16 = {
  srcId: 'SRC-813',
  locator: 'Appendix 4, Recommendation 16 Response, p21',
};
const grant = (
  validFrom: string,
  validTo: string,
  socCode: string | undefined,
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route: 'SKILLED_WORKER',
  role: 'MAIN',
  validFrom,
  validTo,
  ...(socCode && { socCode }),
  salary: 26000,
  ...extra,
});
const RULES = [
  ['ES-TRANSITIONAL-CARE-WORKER', esTransitionalCareWorker, '6135'],
  ['ES-TRANSITIONAL-HEALTH-EDUCATION', esTransitionalHealthEducation, '6131'],
] as const;
const ruleAt = (
  rule: typeof esTransitionalCareWorker,
  episodes: ImmigrationEpisode[],
  simulationDate: string,
  locale: 'zh-CN' | 'en',
) =>
  runRule(rule, { timeline: timeline({ episodes }), simulationDate, locale });

// Problem 3: HC 791 SW 21.2(b) needs the whole 5-year period the candidate
// counts (the Earned Settlement qualifying residence, cut at the simulation
// date) as Skilled Worker permission in those jobs.
describe('task 221 problem 3: the whole 5-year period is in the transitional jobs (SW 21.2(b))', () => {
  for (const [name, rule, socCode] of RULES) {
    test.each(['zh-CN', 'en'] as const)(
      `${name}: earlier time in another job or route fails until it leaves the period (%s)`,
      (locale) => {
        const engineer = [
          grant('2022-01-01', '2023-12-31', '2136', { salary: 35000 }),
          grant('2024-01-01', '2029-01-01', socCode),
        ];
        const during = ruleAt(rule, engineer, '2027-02-01', locale);
        expect(during).toMatchObject({
          status: 'FAIL',
          explanation: expect.stringContaining(
            locale === 'en'
              ? 'includes Skilled Worker permission in SOC 2136 from 2022-01-01'
              : '含 2022-01-01 起 SOC 2136 的 Skilled Worker 许可',
          ),
        });
        expect(during.sources).toContainEqual(HC791_SW_21_2);
        const es = evaluate({
          timeline: timeline({ episodes: engineer }),
          simulationDate: '2027-02-01',
          locale,
        }).byRuleSet['earned-settlement-2026-11']!;
        expect(es.decidedBy ?? []).not.toContain(name);
        // From 2029-01-01 the 5 years are all in the job, from 2024-01-01.
        expect(ruleAt(rule, engineer, '2029-01-01', locale).status).toBe(
          'PASS',
        );

        const talent = ruleAt(
          rule,
          [
            grant('2021-01-01', '2023-12-31', undefined, {
              route: 'GLOBAL_TALENT',
              salary: undefined,
            }),
            grant('2024-01-01', '2029-01-01', socCode),
          ],
          '2027-02-01',
          locale,
        );
        expect(talent).toMatchObject({
          status: 'FAIL',
          explanation: expect.stringContaining(
            locale === 'en'
              ? 'not as a Skilled Worker main applicant'
              : '不是 Skilled Worker 主申请人许可',
          ),
        });
      },
    );

    test.each(['zh-CN', 'en'] as const)(
      `${name}: an earlier grant without a SOC code is unknown, not failed (%s)`,
      (locale) => {
        const episodes = (first: string | undefined) => [
          grant('2023-01-01', '2025-12-31', first),
          grant('2026-01-01', '2029-01-01', socCode, {
            sponsorshipCertificateDate: '2025-12-01',
          }),
        ];
        const open = ruleAt(rule, episodes(undefined), '2028-01-01', locale);
        expect(pd(open)).toMatchObject({ status: 'UNKNOWN', ...NO_PD });
        expect(open.explanation).toContain(
          locale === 'en'
            ? 'the SOC 2020 code for the Skilled Worker permission from 2023-01-01'
            : '2023-01-01 起那段 Skilled Worker 许可的 SOC 2020 代码',
        );
        expect(
          ruleAt(rule, episodes(socCode), '2028-01-01', locale).status,
        ).toBe('PASS');
        expect(
          ruleAt(rule, episodes('2136'), '2028-01-01', locale).status,
        ).toBe('FAIL');
      },
    );
  }
});

// Risk 6: without the current SOC code, the period still decides SW 21.2:
// arriving before the cut-off no longer keeps it open (PD-650 closed).
describe('task 221 risk 6: SW 21.2(a) decides without the current SOC code', () => {
  for (const [name, rule] of RULES) {
    test.each(['zh-CN', 'en'] as const)(
      `${name}: a CoS from the cut-off fails whatever the job (%s)`,
      (locale) => {
        const switched = grant('2025-08-01', '2028-07-31', undefined, {
          sponsorshipCertificateDate: '2025-07-01',
        });
        for (const episodes of [
          [
            grant('2023-09-01', '2025-07-31', undefined, {
              route: 'STUDENT',
              salary: undefined,
            }),
            switched,
          ],
          [switched],
        ]) {
          const result = ruleAt(rule, episodes, '2026-12-11', locale);
          expect(result.status).toBe('FAIL');
          expect(result.explanation).toContain('SW 1.2(d)');
          expect(result.sources).toContainEqual(HC791_SW_21_2);
          expect(result.sources).not.toContainEqual(REC_16);
        }
        // An earlier job outside the arrangement fails it too.
        expect(
          ruleAt(
            rule,
            [
              grant('2024-01-01', '2025-12-31', '2136'),
              grant('2026-01-01', '2028-12-31', undefined),
            ],
            '2027-02-01',
            locale,
          ).status,
        ).toBe('FAIL');
      },
    );
  }
});

// Codex review of task 221 (review221-1), problem 4: the first grant, from
// 2025-06-01 with a CoS of 2025-04-01, may have been applied for before the
// cut-off and may be in this job, so arriving after the cut-off does not
// settle the Table 3a arrangement on its own.
describe('review221-1 problem 4: the first grant in the period keeps the Table 3a rule open', () => {
  test.each(['zh-CN', 'en'] as const)('%s', (locale) => {
    const episodes = (socCode: string | undefined, cos = '2025-04-01') => [
      grant('2025-06-01', '2027-05-31', socCode, {
        sponsorshipCertificateDate: cos,
      }),
      grant('2027-06-01', '2031-05-31', '6112'),
    ];
    const at = (list: ImmigrationEpisode[]) =>
      ruleAt(esTransitionalHealthEducation, list, '2030-06-01', locale);
    const open = at(episodes(undefined));
    expect(pd(open)).toMatchObject({ status: 'UNKNOWN', ...NO_PD });
    expect(open.explanation).toContain(
      locale === 'en'
        ? 'the SOC 2020 code for the Skilled Worker permission from 2025-06-01'
        : '2025-06-01 起那段 Skilled Worker 许可的 SOC 2020 代码',
    );
    // Filling in the job gives the same answer.
    expect(at(episodes('6112')).status).toBe('UNKNOWN');
    // A CoS from the cut-off rules the first grant out as well.
    expect(at(episodes('6112', '2025-05-20')).status).toBe('FAIL');
  });
});

// review221-3 problem 4: £24,000 is below the care worker threshold, so a
// missing SOC code for the earlier grant cannot change the result.
describe('review221-3 problem 4: a salary below the threshold settles the care worker rule', () => {
  test.each(['zh-CN', 'en'] as const)('%s', (locale) => {
    const at = (socCode: string | undefined) =>
      ruleAt(
        esTransitionalCareWorker,
        [
          grant('2022-01-01', '2024-12-31', socCode),
          grant('2025-01-01', '2029-12-31', '6135', { salary: 24000 }),
        ],
        '2027-01-01',
        locale,
      );
    const blank = at(undefined);
    expect(blank.status).toBe('FAIL');
    expect(blank.explanation).toContain('£24,000');
    for (const socCode of ['6135', '2136'])
      expect(at(socCode).status).toBe('FAIL');
  });
});

// review221-5 problem: the dates leave SW 21.2(a) open (the first grant in
// the period starts after the cut-off, its CoS before it); the answer given
// for the same filing about the same grants decides it in the reform column
// too, for care workers and for Table 3a jobs.
describe('review221-5 problem: the reform column reads the SW 21.2(a) answer', () => {
  test.each(['zh-CN', 'en'] as const)('%s', (locale) => {
    const at = (soc: string, appliedBefore?: boolean, date = '2030-06-01') =>
      runRule(
        soc === '6135'
          ? esTransitionalCareWorker
          : esTransitionalHealthEducation,
        {
          timeline: timeline({
            episodes: [
              grant('2025-06-01', '2028-05-31', soc, {
                salary: 26000,
                sponsorshipCertificateDate: '2025-04-01',
              }),
              grant('2028-06-01', '2031-05-31', soc, {
                salary: 26000,
                sponsorshipCertificateDate: '2028-05-01',
              }),
            ],
            ...(appliedBefore !== undefined && {
              skilledWorkerFiveYear: {
                date,
                refused: false,
                careEarnings: true,
                appliedBefore,
              },
            }),
          }),
          simulationDate: '2030-06-01',
          locale,
        },
      );
    for (const soc of ['6135', '6112']) {
      expect(at(soc).status).toBe('UNKNOWN');
      expect(at(soc, true)).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining(
          locale === 'en' ? 'As you answered' : '按你的答复',
        ),
      });
      expect(at(soc, false).status).toBe('FAIL');
      // An answer for another filing date does not count.
      expect(at(soc, true, '2030-07-01').status).toBe('UNKNOWN');
    }
  });
});

// review221-6 problem: on the last grant's expiry day the current-law
// projection extends that grant; the answer still concerns the same two
// grants, so the reform column reads it.
describe('review221-6 problem: the answer is read on the last grant’s expiry day', () => {
  test.each(['zh-CN', 'en'] as const)('%s', (locale) => {
    for (const soc of ['6135', '6112'])
      for (const [appliedBefore, status] of [
        [true, 'PASS'],
        [false, 'FAIL'],
      ] as const)
        expect(
          runRule(
            soc === '6135'
              ? esTransitionalCareWorker
              : esTransitionalHealthEducation,
            {
              timeline: timeline({
                episodes: [
                  grant('2025-06-01', '2028-05-31', soc, {
                    salary: 26000,
                    sponsorshipCertificateDate: '2025-04-01',
                  }),
                  grant('2028-06-01', '2030-06-01', soc, {
                    salary: 26000,
                    sponsorshipCertificateDate: '2028-05-01',
                  }),
                ],
                skilledWorkerFiveYear: {
                  date: '2030-06-01',
                  refused: false,
                  careEarnings: true,
                  appliedBefore,
                },
              }),
              simulationDate: '2030-06-01',
              locale,
            },
          ).status,
        ).toBe(status);
  });
});

describe('task 285: a trip still under way restarts the period after the permission has run out', () => {
  // More than 180 days abroad in all: the period restarts on 2028-05-04.
  const absences = [
    { from: '2026-11-29', to: '2027-05-07' },
    { from: '2027-10-27', to: '2028-05-03' },
  ];
  const assess = (
    episodes: ImmigrationEpisode[],
    locale: 'zh-CN' | 'en' = 'zh-CN',
  ) =>
    evaluate({
      timeline: timeline({
        episodes,
        absences,
        incomeYears: ['2024-25', '2025-26', '2026-27'].map((taxYear) => ({
          taxYear,
          earnings: 26000,
        })),
      }),
      simulationDate: '2027-12-24',
      locale,
    }).byRuleSet['earned-settlement-2026-11']!;
  const rule = (
    group: 'CARE-WORKER' | 'HEALTH-EDUCATION',
    ...args: Parameters<typeof assess>
  ) => assess(...args).rules.find((r) => r.id === `ES-TRANSITIONAL-${group}`)!;
  const ending = (validTo: string, extra: Partial<ImmigrationEpisode> = {}) =>
    care('2024-06-20', { validTo, ...extra });

  test('the permission on return decides: the old one if it lasts, else a later application', () => {
    expect(rule('CARE-WORKER', [ending('2028-05-03')]).status).toBe('PASS');
    const ended = rule('CARE-WORKER', [ending('2028-05-02')]);
    expect(ended).toMatchObject({
      status: 'FAIL',
      explanation:
        '离境使连续居留中断，5 年合格期要从 2028-05-04 重新起算，当前许可到 2028-05-02 已经到期，不在其中。合格期内须有在截止点 2025-05-12 前递交申请获批的许可（SRC-814 SW 21.2(a)），以后新申请的不算，不属过渡群体。',
    });
    expect(ended.sources).toContainEqual({
      srcId: 'SRC-814',
      locator: 'APP SW11, SW 21.2, p16',
    });
    const en = rule('CARE-WORKER', [ending('2028-05-02')], 'en');
    expect(figures(en.explanation)).toEqual(figures(ended.explanation));
  });

  test('five years with the old permission in the new period, ten without it', () => {
    expect(assess([ending('2028-05-03')])).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2033-05-04',
      decidedBy: expect.arrayContaining(['ES-TRANSITIONAL-CARE-WORKER']),
    });
    expect(assess([ending('2028-05-02')])).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 10,
      earliestDate: '2038-05-04',
    });
  });

  test('the request that failed on the live site: both columns answer, and agree', () => {
    const { byRuleSet } = evaluate({
      timeline: timeline({
        episodes: [
          care('2022-08-23', { validTo: '2027-07-09', salary: 130000 }),
        ],
        absences: [
          { from: '2024-03-02', to: '2024-06-02' },
          { from: '2026-03-12', to: '2027-09-28' },
        ],
        incomeYears: [],
      }),
      simulationDate: '2026-12-27',
      locale: 'zh-CN',
    });
    const reform = byRuleSet['earned-settlement-2026-11']!;
    expect(reform).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2030-09-29',
    });
    expect(
      reform.rules.find((r) => r.id === 'ES-TRANSITIONAL-CARE-WORKER'),
    ).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('当前许可到 2027-07-09 已经到期'),
    });
    // £130,000 meets row C, so five years stay possible (PD-653).
    const law = byRuleSet['current-law-2026-11']!;
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 5,
      earliestDate: '2032-08-31',
    });
    const five = law.rules.find((r) => r.id === 'CL-SW-FIVE-YEAR')!;
    expect(five).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-653'],
      explanation: expect.stringContaining('原许可到 2027-07-09 已经到期'),
    });
    expect(five.explanation).not.toMatch(/row A，|须满 10 年/);
  });

  test('the same for Table 3a jobs and without a SOC code', () => {
    const table3a = ending('2028-04-21', { socCode: '3213' });
    expect(rule('HEALTH-EDUCATION', [table3a]).status).toBe('FAIL');
    for (const group of ['CARE-WORKER', 'HEALTH-EDUCATION'] as const)
      expect(
        rule(group, [ending('2028-04-21', { socCode: undefined })]),
      ).toMatchObject({
        status: 'FAIL',
        explanation: expect.stringContaining('2028-04-21 已经到期'),
      });
  });

  test('a later permission already declared starts the period', () => {
    const next = (extra: Partial<ImmigrationEpisode>) =>
      rule('CARE-WORKER', [
        ending('2028-04-21'),
        care('2028-04-22', { validTo: '2031-04-21', ...extra }),
      ]);
    // Three years after the cut-off, and nothing says it was applied for
    // before it (SRC-004 SW 5.1(c)).
    const late = next({});
    expect(late).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining(
        '内最早的许可自 2028-04-22 起，没有填 CoS（担保证书）签发日',
      ),
    });
    expect(late.sources).toContainEqual({
      srcId: 'SRC-004',
      locator: 'SW 5.1(c)',
    });
    expect(next({ sponsorshipCertificateDate: '2025-05-11' }).status).toBe(
      'UNKNOWN',
    );
    expect(next({ sponsorshipCertificateDate: '2027-11-01' })).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('CoS 于 2027-11-01 签发'),
    });
    expect(next({ route: 'STUDENT', socCode: undefined })).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('不是 Skilled Worker 主申请人许可'),
    });
  });
});
