import { describe, expect, test } from 'vitest';
import { addDays, evaluate, permissionWithPrincipal } from '../src';
import type { ImmigrationEpisode, PersonTimeline } from '../src';
import {
  assess,
  childOf,
  december,
  engineer,
  ep,
  expectHolds,
  partnerOf,
  person,
  prize,
  tenYears,
} from './uk-people';
import type { Family } from './uk-people';

// Task 296 (contracts §23).

describe('a permission as a dependant recorded for later', () => {
  const student = ep('STUDENT', '2024-09-01', '2027-08-31');
  const [first, last] = ['2027-09-01', '2032-08-31'];
  type Main = Partial<ImmigrationEpisode>;
  /** A student who becomes a dependant of someone here `since` then. */
  const joining = (
    route: ImmigrationEpisode['route'],
    as: Main,
    main: Main = {},
    since = '2024-09-01',
  ): Family => ({
    timeline: person(
      [student, ep(route, first, last, as)],
      as.dependantOf === 'PARENT' ? { dateOfBirth: '2014-03-03' } : {},
    ),
    principal: person([ep(route, since, last, main)], {
      relationships: [{ type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' }],
    }),
  });
  const worker = joining('SKILLED_WORKER', partnerOf, engineer);

  test('is projected with the main applicant, on every route with one', () => {
    for (const [family, date, id] of [
      [worker, '2032-08-04', 'CL-SW-PARTNER-5Y'],
      [
        joining('SKILLED_WORKER', childOf, engineer),
        '2029-08-04',
        'CL-SW-CHILD',
      ],
      [
        joining('GLOBAL_TALENT', partnerOf, prize),
        '2032-08-04',
        'CL-GT-DEPENDANT',
      ],
      // They can settle before the child has permission as theirs.
      [joining('GLOBAL_TALENT', childOf, prize), first, 'CL-GT-DEPENDANT'],
      [joining('HONG_KONG_BNO', childOf), '2029-08-04', 'CL-HKBNO-DEPENDANT'],
      [
        joining('FAMILY_PARTNER_OR_PARENT', childOf, tenYears, '2019-10-01'),
        '2029-09-03',
        'CL-FAMILY-CHILD',
      ],
    ] as const) {
      const { outcome, earliestDate, decidedBy } = assess(december, family);
      expect({ outcome, earliestDate }, id).toEqual({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: date,
      });
      expect(decidedBy).toContain(id);
      expectHolds(december, family);
    }
    expect(assess(december, worker).summary).toBe(
      '这个日期按你登记的 2027-09-01 起的技术工作者许可推算。',
    );
  });

  test('comes before their own later day on the permission held today', () => {
    const family = {
      timeline: person(
        [
          ep('SKILLED_WORKER', '2025-10-01', '2028-04-21', engineer),
          ep('SKILLED_WORKER', '2028-04-22', '2033-04-21', childOf),
        ],
        { dateOfBirth: '2014-03-03' },
      ),
      principal: person([
        ep('SKILLED_WORKER', '2025-05-25', '2033-04-21', engineer),
      ]),
    };
    expect(assess(december, family).earliestDate).toBe('2030-04-27');
    expectHolds(december, family);
  });

  test('without their details, says what is missing', () => {
    const { timeline } = worker;
    expect(assess(december, { timeline })).toMatchObject({
      outcome: 'INSUFFICIENT_INFORMATION',
      summary:
        '按你登记的 2027-09-01 起的技术工作者许可随主申请人定居，填写主申请人的信息后才能推算。',
    });
    expect(assess(december, { timeline, locale: 'en' }).summary).toBe(
      'Settling with the main applicant on the Skilled Worker permission you recorded from 2027-09-01 can only be projected once their details are filled in.',
    );
    const without = (...episodes: ImmigrationEpisode[]) =>
      assess(december, { timeline: person(episodes) }).summary;
    // Not today’s, which has its own check, nor one current law does not cover.
    expect(
      without(ep('SKILLED_WORKER', '2025-09-01', last, partnerOf)),
    ).toBeUndefined();
    expect(
      without(student, ep('SCALE_UP', first, last, partnerOf)),
    ).toBeUndefined();
    // Not where their own day comes first, nor where it takes nobody else.
    const own = ep('SKILLED_WORKER', '2022-02-01', '2027-08-31', engineer);
    const partner = timeline.episodes[1];
    const [sooner, bno] = [
      [own, partner],
      [student, ep('HONG_KONG_BNO', first, last, partnerOf)],
    ].map((episodes) => assess(december, { timeline: person(episodes) }));
    expect(sooner.earliestDate).toBe('2027-01-04');
    expect(sooner.summary).toBeUndefined();
    expect(bno.earliestDate).toBe('2032-08-04');
    expect(bno.summary).toBe(
      '这个日期按你登记的 2027-09-01 起的香港英国国民（海外）许可推算。',
    );
  });

  test('what stops the main applicant does not stop them before then', () => {
    const record = { criminalRecord: [{ date: '2025-01-01' }] };
    const stopped = (episodes: ImmigrationEpisode[]) => {
      const { timeline, principal } = worker;
      const family = {
        timeline: { ...timeline, episodes },
        principal: { ...principal!, ...record },
      };
      return {
        reason: evaluate({ ...family, simulationDate: december }).shortCircuit
          ?.reason,
        ...assess(december, family),
      };
    };
    const [, partner] = worker.timeline.episodes;
    const later = stopped([
      ep('SKILLED_WORKER', '2024-10-01', '2027-08-31', engineer),
      partner,
    ]);
    expect(later.reason).toBeUndefined();
    // Their own ten years.
    expect(later.earliestDate).toBe('2034-09-03');
    const note =
      '按你登记的 2027-09-01 起的技术工作者许可随主申请人定居，这里没有推算：主申请人的情况要先由受监管的移民顾问判断。';
    expect(later.summary).toContain(note);
    // Said once, also where the child could settle as soon as they do.
    expect(
      stopped([student, { ...partner, dependantOf: 'PARENT' }]).summary,
    ).toBe(note);
    // Nor what they leave open for a dependant (PD-014).
    const publicFunds = (...episodes: ImmigrationEpisode[]) =>
      evaluate({
        simulationDate: december,
        timeline: person(episodes),
        principal: {
          ...worker.principal!,
          benefits: [
            {
              benefitType: 'UNIVERSAL_CREDIT',
              from: '2025-01-01',
              to: '2025-06-01',
            },
          ],
        },
      }).byRuleSet['earned-settlement-2026-11']!.rules.find(
        ({ id }) => id === 'ES-PUBLIC-FUNDS',
      )?.status;
    const own = ep('SKILLED_WORKER', '2022-02-01', '2027-08-31', engineer);
    expect(publicFunds(own, partner)).toBe('PASS');
    expect(publicFunds({ ...partner, validFrom: '2025-09-01' })).toBe(
      'UNKNOWN',
    );
    const now = stopped([{ ...partner, validFrom: '2025-09-01' }]);
    expect(now.reason).toBe('CRIMINALITY');
    expect(now.outcome).toBe('REQUIRES_REGULATED_REVIEW');
    expect(now.summary).toBeUndefined();
  });

  test('leaving today, they still have their own day', () => {
    // Long Residence, before any day with the main applicant.
    const absences = [{ from: december, to: '2027-01-20' }];
    const main = person([ep('SKILLED_WORKER', '2026-09-01', last, engineer)]);
    const low = { ...engineer, salary: 30000 };
    for (const episodes of [
      [
        ep('SKILLED_WORKER', '2019-10-01', '2027-08-31', low),
        ep('SKILLED_WORKER', first, last, partnerOf),
      ],
      [ep('SKILLED_WORKER', '2019-10-01', last, partnerOf)],
    ])
      expect(
        assess(december, {
          timeline: person(episodes, { absences }),
          principal: main,
        }).earliestDate,
      ).toBe('2029-09-03');
  });

  test('which one it is, for whoever asks for their details', () => {
    const asked = (...episodes: ImmigrationEpisode[]) =>
      permissionWithPrincipal(person(episodes), december)?.validFrom;
    const on = (
      route: ImmigrationEpisode['route'],
      as: Main = partnerOf,
      from = first,
    ) => ep(route, from, '2032-08-31', as);
    // Today's, on whichever route.
    expect(asked({ ...student, ...partnerOf }, on('SKILLED_WORKER'))).toBe(
      '2024-09-01',
    );
    // Later: where either column settles them with the main applicant.
    for (const route of [
      'SKILLED_WORKER',
      'GLOBAL_TALENT',
      'FAMILY_PARTNER_OR_PARENT',
      'SCALE_UP',
      'UK_ANCESTRY',
      'FAMILY_AND_PRIVATE_LIFE',
    ] as const)
      expect(asked(student, on(route)), route).toBe(first);
    expect(asked(student, on('HONG_KONG_BNO', childOf))).toBeUndefined();
    expect(
      permissionWithPrincipal(
        person([student, on('HONG_KONG_BNO', childOf)], {
          dateOfBirth: '2014-03-03',
        }),
        december,
      )?.validFrom,
    ).toBe(first);
    for (const route of [
      'STUDENT',
      'HONG_KONG_BNO',
      'CORE_PROTECTION',
      'TIER_1',
      'OTHER',
    ] as const)
      expect(asked(student, on(route)), route).toBeUndefined();
    expect(asked(student, on('SKILLED_WORKER', engineer))).toBeUndefined();
    // Neither past ones nor what a further grant has replaced.
    expect(
      asked(
        ep('SKILLED_WORKER', '2020-01-01', '2024-08-31', partnerOf),
        student,
      ),
    ).toBeUndefined();
    expect(
      asked(
        ep('SKILLED_WORKER', '2020-01-01', last, partnerOf),
        ep('STUDENT', '2024-09-01', '2026-08-31'),
      ),
    ).toBeUndefined();
    // The first of them.
    expect(
      asked(
        on('GLOBAL_TALENT', partnerOf, '2030-01-01'),
        student,
        on('SKILLED_WORKER'),
      ),
    ).toBe(first);
  });
});

describe('what the main applicant can apply for, by the day it is used', () => {
  const child = (route: ImmigrationEpisode['route'], from: string) =>
    person([ep(route, from, '2039-12-31', childOf)], {
      dateOfBirth: '2020-03-03',
    });

  test('a gap in their permission starts their years again', () => {
    // Three years from 2025-01-01, open until the gap; then from 2028-03-12.
    const family = {
      timeline: child('GLOBAL_TALENT', '2028-04-01'),
      principal: person([
        ep('GLOBAL_TALENT', '2025-01-01', '2028-03-06', prize),
        ep('GLOBAL_TALENT', '2028-03-12', '2039-12-31', prize),
      ]),
    };
    expect(assess(december, family).earliestDate).toBe('2031-02-12');
    expectHolds(december, family);
    // Not where the child has permission as theirs before it.
    const sooner = {
      ...family,
      timeline: child('GLOBAL_TALENT', '2028-02-01'),
    };
    expect(assess(december, sooner).earliestDate).toBe('2028-02-01');
    expectHolds(december, sooner);
  });

  test('so does a long trip together', () => {
    // Open from 2027-01-14 until they leave, before the child has permission
    // as theirs.
    const absences = [{ from: '2031-02-03', to: '2031-08-24' }];
    const family = {
      timeline: { ...child('SKILLED_WORKER', '2031-03-03'), absences },
      principal: person(
        [ep('SKILLED_WORKER', '2022-02-11', '2039-12-31', engineer)],
        {
          absences,
          skilledWorkerFiveYear: { date: december, refused: false },
        },
      ),
    };
    expect(assess(december, family).earliestDate).toBe('2036-07-27');
    expectHolds(december, family);
  });

  test('on Appendix FM, not what they could apply for before (para 298)', () => {
    // On Global Talent from 2027-12-04, which they left on 2028-06-30.
    const principal = person([
      ep('GLOBAL_TALENT', '2025-01-01', '2028-06-30', {
        globalTalentEndorsement: 'RESEARCH_BODY',
      }),
      ep('FAMILY_PARTNER_OR_PARENT', '2028-07-01', '2039-12-31', {
        familyPermission: 'PARTNER_FIVE_YEAR',
      }),
    ]);
    const timeline = child('FAMILY_PARTNER_OR_PARENT', '2029-11-12');
    const { earliestDate, rule } = assess(december, { timeline, principal });
    expect(earliestDate).toBe('2033-07-01');
    expect(rule('CL-FAMILY-CHILD')!.explanation).toContain(
      '主申请人 2033-07-01 可获批定居',
    );
    // Of two on the same day, the one with nothing left to confirm.
    const either = {
      timeline: child('FAMILY_PARTNER_OR_PARENT', '2025-01-01'),
      principal: person([
        ep('STUDENT', '2016-01-01', '2020-12-31'),
        ep('FAMILY_PARTNER_OR_PARENT', '2021-01-01', '2039-12-31', {
          familyPermission: 'PARTNER_FIVE_YEAR',
        }),
      ]),
    };
    expect(assess(december, either).rule('CL-FAMILY-CHILD')).toMatchObject({
      status: 'PASS',
    });
    // Nor once the child is on another route.
    const left = person(
      [
        ep('FAMILY_PARTNER_OR_PARENT', '2029-11-12', '2031-12-31', childOf),
        ep('STUDENT', '2032-01-01', '2039-12-31', childOf),
      ],
      { dateOfBirth: '2020-03-03' },
    );
    expect(
      assess('2030-01-01', { timeline: left, principal }).rule(
        'CL-FAMILY-CHILD',
      ),
    ).toMatchObject({
      status: 'FAIL',
      explanation:
        '按已申报的许可和行程，无法给出双方都满足条件的同一天申请日。',
    });
  });
});

describe('the reform column, by the permission held by then', () => {
  const REFORM = 'earned-settlement-2026-11';
  const reform = (simulationDate: string, family: Family) => {
    const law = evaluate({ ...family, simulationDate }).byRuleSet[REFORM]!;
    return { ...law, rule: (id: string) => law.rules.find((r) => r.id === id) };
  };
  /** Paid enough for the five years, and for the ten. */
  const paid = (
    episodes: ImmigrationEpisode[],
    extra: Partial<PersonTimeline> = {},
    earnings = 60000,
  ) =>
    person(episodes, {
      incomeYears: Array.from({ length: 13 }, (_, i) => ({
        taxYear: `${2019 + i}-${20 + i}`,
        earnings,
      })),
      governmentDebt: { outstanding: false },
      ...extra,
    });
  const worker = (from: string, to: string) =>
    ep('SKILLED_WORKER', from, to, engineer);
  const partner = (from: string, to: string) =>
    ep('SKILLED_WORKER', from, to, partnerOf);
  const student = ep('STUDENT', '2024-09-01', '2027-08-31');
  const main = paid([worker('2024-09-01', '2033-08-31')]);
  /** The date, which holds on its day and not on the day before. */
  const holds = (family: Family) => {
    const { outcome, earliestDate, pathwayYears } = reform(december, family);
    expect(outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(reform(earliestDate!, family).outcome).toBe('LIKELY_ELIGIBLE');
    expect(reform(addDays(earliestDate!, -1), family).outcome).toBe(
      'LIKELY_NOT_ELIGIBLE',
    );
    return [earliestDate, pathwayYears];
  };

  test('a worker who becomes the child of one settles with them', () => {
    const family = {
      timeline: paid(
        [
          worker('2023-05-20', '2028-04-21'),
          ep('SKILLED_WORKER', '2028-04-22', '2033-04-21', childOf),
        ],
        { dateOfBirth: '2014-03-03' },
      ),
      principal: paid([worker('2025-05-25', '2033-04-21')]),
    };
    // Not on their own five years, complete on 2028-05-20.
    expect(holds(family)).toEqual(['2030-05-25', 5]);
    const { summary, rule, decidedBy } = reform(december, family);
    expect(summary).toBe(
      '这个日期按你登记的 2028-04-22 起的技术工作者许可推算。',
    );
    expect(decidedBy).toContain('ES-DEPENDANT-PATHWAY');
    expect(rule('ES-DEPENDANT-PATHWAY')).toMatchObject({ status: 'FAIL' });
    expect(rule('ES-DEPENDANT-PATHWAY')!.explanation).toMatch(
      /^你登记的技术工作者许可 2028-04-22 才开始，按那时判断：/,
    );
    // Time on the route goes on.
    expect(rule('ES-RESIDENCE')).toMatchObject({
      status: 'PASS',
      explanation:
        '你登记的技术工作者许可 2028-04-22 才开始，按那时判断：计入定居的连续居留自 2023-05-20 起，截至 2028-04-22 满 4 年。',
    });
    expect(reform(december, { ...family, locale: 'en' }).summary).toBe(
      'This date rests on the Skilled Worker permission you recorded from 2028-04-22.',
    );
  });

  test('so does one whose time does not count today', () => {
    const later = partner('2027-09-01', '2033-08-31');
    expect(
      holds({ timeline: paid([student, later]), principal: main }),
    ).toEqual(['2032-09-01', 5]);
    const { rule } = reform(december, {
      timeline: paid([student, later]),
      principal: main,
    });
    expect(rule('ES-ROUTE-GROUP')).toMatchObject({
      status: 'FAIL',
      explanation:
        '你登记的技术工作者许可 2027-09-01 才开始，按那时判断：当前路线"技术工作者"属核心许可 / 高技能人才分组，计入定居。按现在的许可判断：当前路线"学生"是临时路线，不计入定居；转入计入的路线后才开始累计。',
    });
    // Before the first permission too, and on their own.
    expect(holds({ timeline: paid([later]), principal: main })).toEqual([
      '2032-09-01',
      5,
    ]);
    expect(
      holds({ timeline: paid([student, worker('2027-09-01', '2033-08-31')]) }),
    ).toEqual(['2032-09-01', 5]);
  });

  test('no longer a dependant, on their own by all the time', () => {
    const family = {
      timeline: paid([
        partner('2024-09-01', '2027-08-31'),
        worker('2027-09-01', '2032-08-31'),
      ]),
      principal: paid([worker('2023-09-01', '2032-08-31')]),
    };
    expect(holds(family)).toEqual(['2029-09-01', 5]);
    expect(reform(december, family).decidedBy).not.toContain(
      'ES-DEPENDANT-PATHWAY',
    );
    // Complete by then, with the debts to confirm.
    const { timeline } = family;
    const open = {
      ...family,
      timeline: {
        ...timeline,
        governmentDebt: undefined,
        episodes: [
          partner('2022-01-01', '2027-08-31'),
          worker('2027-09-01', '2032-08-31'),
        ],
      },
    };
    expect(reform(december, open)).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2027-09-01',
    });
    expect(reform(december, open).rule('ES-RESIDENCE')?.status).toBe('FAIL');
    expect(reform('2027-09-01', open).outcome).toBe('INSUFFICIENT_INFORMATION');
    // What may be complete today comes first.
    const today = {
      ...open,
      timeline: {
        ...open.timeline,
        episodes: [
          worker('2021-06-01', '2027-08-31'),
          partner('2027-09-01', '2032-08-31'),
        ],
      },
    };
    const now = reform(december, today);
    expect([now.outcome, now.earliestDate]).toEqual([
      'INSUFFICIENT_INFORMATION',
      undefined,
    ]);
  });

  test('nothing by a dependant’s time once on a route that does not count', () => {
    const { earliestDate, summary } = reform(december, {
      timeline: paid([
        partner('2024-09-01', '2027-08-31'),
        ep('STUDENT', '2027-09-01', '2032-08-31', partnerOf),
      ]),
      principal: main,
    });
    expect([earliestDate, summary]).toEqual([undefined, undefined]);
    // So there is nothing to fill in for it either.
    expect(
      reform(december, {
        timeline: paid([
          worker('2024-09-01', '2027-08-31'),
          ep('STUDENT', '2027-09-01', '2032-08-31', partnerOf),
        ]),
      }).summary,
    ).toBeUndefined();
    // Nor by a worker’s once a dependant of someone, whoever that is to them.
    expect(
      reform(december, {
        timeline: paid([
          worker('2024-09-01', '2027-08-31'),
          ep('SKILLED_WORKER', '2027-09-01', '2032-08-31', {
            role: 'DEPENDANT',
          }),
        ]),
        principal: main,
      }).earliestDate,
    ).toBeUndefined();
  });

  test('a ten-year partner has the shorter pathways once off that route', () => {
    const relationships = [
      { type: 'PARTNER' as const, otherPartyStatus: 'OTHER' as const },
    ];
    expect(
      holds({
        timeline: paid(
          [
            ep(
              'FAMILY_PARTNER_OR_PARENT',
              '2024-09-01',
              '2027-08-31',
              tenYears,
            ),
            worker('2027-09-01', '2032-08-31'),
          ],
          { relationships },
        ),
      }),
    ).toEqual(['2029-09-01', 5]);
  });

  test('a day before the change stays, and a condition does not outlast it', () => {
    const talent = ep('GLOBAL_TALENT', '2029-01-01', '2033-12-31', partnerOf);
    expect(
      holds({
        timeline: paid([worker('2023-05-20', '2028-12-31'), talent]),
        principal: main,
      }),
    ).toEqual(['2028-05-20', 5]);
    // Whatever is left open on the later one.
    expect(
      reform(december, {
        timeline: paid([worker('2023-05-20', '2028-12-31'), talent]),
      }).summary,
    ).toBeUndefined();
    // Nor is one on the permission held now, or one still later, given where
    // theirs comes first.
    const child = ep('SKILLED_WORKER', '2027-09-01', '2028-08-31', childOf);
    for (const today of [worker('2024-09-01', '2027-08-31'), student])
      expect(
        holds({
          timeline: paid([today, child, worker('2028-09-01', '2033-08-31')], {
            dateOfBirth: '2014-03-03',
          }),
          principal: paid([worker('2022-12-01', '2033-08-31')]),
        }),
      ).toEqual(['2027-12-01', 5]);
    // Twenty years for now, after public funds: on a condition, but not once
    // they are a dependant.
    const funded = (...episodes: ImmigrationEpisode[]) =>
      reform(december, {
        timeline: paid(episodes, {
          benefits: [
            {
              benefitType: 'UNIVERSAL_CREDIT',
              from: '2025-01-01',
              to: '2025-06-01',
            },
          ],
        }),
      }).pathwayCompletionDate;
    expect(funded(worker('2023-05-20', '2033-12-31'))).toBe('2043-05-20');
    expect(funded(worker('2023-05-20', '2028-12-31'), talent)).toBeUndefined();
  });

  test('without the main applicant’s details, says what is missing', () => {
    const timeline = paid([student, partner('2027-09-01', '2032-08-31')]);
    const { outcome, earliestDate, summary, rule } = reform(december, {
      timeline,
    });
    expect([outcome, earliestDate]).toEqual(['LIKELY_NOT_ELIGIBLE', undefined]);
    expect(summary).toBe(
      '按你登记的 2027-09-01 起的技术工作者许可，还排不出日期，原因见「随主申请人定居（dependant）」一项。',
    );
    expect(rule('ES-DEPENDANT-PATHWAY')).toMatchObject({ status: 'UNKNOWN' });
    expect(reform(december, { timeline, locale: 'en' }).summary).toBe(
      'No date can be worked out yet on the Skilled Worker permission you recorded from 2027-09-01; see “Settle with the principal applicant (dependant)” for why.',
    );
  });

  test('a route outside the framework keeps its own sentence', () => {
    const [first, last] = ['2027-09-01', '2032-08-31'];
    const { earliestDate, summary } = reform(december, {
      timeline: paid([
        worker('2024-09-01', '2027-08-31'),
        ep('HONG_KONG_BNO', first, last),
      ]),
    });
    expect(earliestDate).toBeUndefined();
    expect(summary).toMatch(
      /^你登记的 2027-09-01 起的香港英国国民（海外）许可不在改革框架内/,
    );
    // Beside what leaves another one open.
    expect(
      reform(december, {
        timeline: paid([
          student,
          partner(first, '2029-08-31'),
          ep('HONG_KONG_BNO', '2029-09-01', last),
        ]),
      }).summary,
    ).toMatch(
      /还排不出日期.*你登记的 2029-09-01 起的香港英国国民（海外）许可不在改革框架内/,
    );
    // Nor is the dependant of a refugee assessed (PD-067).
    expect(
      reform(december, {
        timeline: paid([
          student,
          ep('CORE_PROTECTION', first, last, partnerOf),
        ]),
        principal: paid([ep('CORE_PROTECTION', '2024-09-01', last)]),
      }).summary,
    ).toBeUndefined();
  });
});
