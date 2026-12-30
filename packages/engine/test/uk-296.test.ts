import { describe, expect, test } from 'vitest';
import { addDays, evaluate, permissionWithPrincipal } from '../src';
import type { ImmigrationEpisode, PersonTimeline } from '../src';
import {
  a2,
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
    // Until then, Long Residence.
    const law = assess(december, { timeline });
    expect(law.earliestDate).toBe('2034-08-04');
    expect(law.summary).toMatch(
      /。按你登记的 2027-09-01 起的技术工作者许可随主申请人定居，填写主申请人的信息后才能推算。$/,
    );
    expect(assess(december, { timeline, locale: 'en' }).summary).toMatch(
      / Settling with the main applicant on the Skilled Worker permission you recorded from 2027-09-01 can only be projected once their details are filled in\.$/,
    );
    const without = (...episodes: ImmigrationEpisode[]) =>
      assess(december, { timeline: person(episodes) }).summary;
    // Not today’s, which has its own check, nor one current law does not cover.
    expect(
      without(ep('SKILLED_WORKER', '2025-09-01', last, partnerOf)),
    ).toBeUndefined();
    expect(
      without(student, ep('SCALE_UP', first, last, partnerOf)),
    ).not.toContain('随主申请人定居');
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
    ).toMatch(new RegExp(`起。${note}$`));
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
    // Nor once the child is here on a visit.
    const left = person(
      [
        ep('FAMILY_PARTNER_OR_PARENT', '2029-11-12', '2031-12-31', childOf),
        ep('VISIT', '2032-01-01', '2039-12-31', childOf),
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
      incomeYears: Array.from({ length: 20 }, (_, i) => ({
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
    // Whatever the main applicant does by then.
    const without = {
      ...family,
      principal: paid([
        worker('2023-09-01', '2028-12-31'),
        ep('STUDENT', '2029-01-01', '2032-08-31'),
      ]),
    };
    expect(holds(without)).toEqual(['2029-09-01', 5]);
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

  test('goes by the route the main applicant holds by then', () => {
    // Complete on five years today, then on a route with ten or twenty (p23).
    const family = {
      timeline: paid(
        [
          ep('GLOBAL_TALENT', '2025-05-08', '2028-05-16', prize),
          ep('MINISTER_OF_RELIGION', '2028-05-17', '2039-12-31', partnerOf),
        ],
        {},
        20000,
      ),
      principal: paid([
        ep('MINISTER_OF_RELIGION', '2020-08-09', '2027-07-12'),
        ep('FAMILY_AND_PRIVATE_LIFE', '2027-07-13', '2039-12-31', {
          privateLifeRoute: 'ADULT',
        }),
      ]),
    };
    expect(holds(family)).toEqual(['2038-05-17', 10]);
    const { summary, rule } = reform(december, family);
    expect(summary).toBe(
      '这个日期按你登记的 2028-05-17 起的宗教人士许可、主申请人登记的 2027-07-13 起的家庭与私人生活许可推算。',
    );
    expect(rule('ES-DEPENDANT-PATHWAY')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringMatching(
        /^你登记的宗教人士许可 2028-05-17 才开始，按那时判断：主申请人走 10 年路径，2037-07-13 满期。.*主申请人 2027-07-13 起持家庭与私人生活许可，这里按那时的路线算。$/,
      ),
    });
    expect(reform(december, { ...family, locale: 'en' }).summary).toBe(
      'This date rests on the Minister of Religion permission you recorded from 2028-05-17 and the Family and Private Life permission recorded for the principal applicant from 2027-07-13.',
    );
  });

  test('for a dependant today too, by what the main applicant takes up later', () => {
    const own = [partner('2025-02-01', '2039-12-31')];
    const from = (later: ImmigrationEpisode, until = '2027-12-31') => ({
      timeline: paid(own, {}, 20000),
      principal: paid([worker('2020-08-09', until), later]),
    });
    // Renewed, their five years still are what counts.
    const renewed = from(worker('2028-01-01', '2032-12-31'));
    expect(holds(renewed)).toEqual(['2030-02-01', 5]);
    expect(reform(december, renewed).summary).toBeUndefined();
    // Another route before the years are complete is in their own result.
    const before = {
      ...renewed,
      principal: paid([
        worker('2024-09-01', '2027-08-31'),
        ep('MINISTER_OF_RELIGION', '2027-09-01', '2028-06-30'),
        ep('GLOBAL_TALENT', '2028-07-01', '2032-12-31', prize),
      ]),
    };
    expect(holds(before)).toEqual(['2030-02-01', 5]);
    expect(reform(december, before).summary).toBeUndefined();
    // After that, they had not settled: here out of the job of the five years.
    const care = { socCode: '6135', salary: 30000 };
    const job = {
      timeline: renewed.timeline,
      principal: paid(
        [
          ep('SKILLED_WORKER', '2020-08-09', '2027-12-31', care),
          worker('2028-01-01', '2039-12-31'),
        ],
        {},
        30000,
      ),
    };
    expect(reform(december, job)).toMatchObject({
      earliestDate: '2035-02-01',
      pathwayYears: 10,
      summary: '这个日期按主申请人登记的 2028-01-01 起的技术工作者许可推算。',
    });
    // Or on a route with ten years at least.
    const life = from(
      ep('FAMILY_AND_PRIVATE_LIFE', '2028-01-01', '2039-12-31', {
        privateLifeRoute: 'ADULT',
      }),
    );
    expect(holds(life)).toEqual(['2038-01-01', 10]);
    const { summary, rule } = reform(december, life);
    expect(summary).toBe(
      '这个日期按主申请人登记的 2028-01-01 起的家庭与私人生活许可推算。',
    );
    expect(rule('ES-DEPENDANT-PATHWAY')!.explanation).toMatch(
      /^主申请人登记的家庭与私人生活许可 2028-01-01 才开始，按那时判断：主申请人的 10 年路径于 2038-01-01 满期/,
    );
    // Their own time is not touched by it.
    expect(rule('ES-RESIDENCE')!.explanation).toBe(
      '计入定居的连续居留自 2025-02-01 起，截至 2026-12-27 满 1 年。',
    );
    // A gap starts the years again.
    const gap = from(worker('2028-03-12', '2039-12-31'), '2028-03-06');
    expect(holds(gap)).toEqual(['2033-03-12', 5]);
    // On a visa that does not count, there is no day, and why.
    const none = reform(
      december,
      from(ep('STUDENT', '2028-01-01', '2032-12-31'), '2027-12-20'),
    );
    expect([none.outcome, none.earliestDate, none.summary]).toEqual([
      'LIKELY_NOT_ELIGIBLE',
      undefined,
      '按主申请人登记的 2028-01-01 起的学生许可，还排不出日期，原因见「随主申请人定居（dependant）」一项。',
    ]);
    expect(none.rule('ES-DEPENDANT-PATHWAY')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringMatching(
        /^主申请人登记的学生许可 2028-01-01 才开始，按那时判断：主申请人目前不满足/,
      ),
    });
  });

  test('income goes on as that of the year it was filled in for', () => {
    const later = worker('2027-09-01', '2039-12-31');
    const { earliestDate, assumptions } = reform(december, {
      timeline: paid([student, later], {
        incomeYears: ['2024-25', '2025-26'].map((taxYear) => ({
          taxYear,
          earnings: 60000,
        })),
      }),
    });
    expect(earliestDate).toBe('2032-09-01');
    expect(assumptions.filter((text) => text.includes('税年推算'))).toEqual([
      '以后各税年的收入按 2025-26 税年推算：本人 £60,000。收入变了，日期也会变。',
    ]);
    // Left open where that was not a full year here.
    const arrived = reform(december, {
      timeline: paid([ep('STUDENT', '2025-10-01', '2027-08-31'), later], {
        incomeYears: [{ taxYear: '2025-26', earnings: 5000 }],
      }),
    });
    expect(arrived.earliestDate).toBeDefined();
    expect(arrived.rule('ES-EARNINGS-10Y')?.status).toBe('UNKNOWN');
  });

  test('earnings too low so far stay so in the years left blank', () => {
    const known = (from: number, until: number, earnings: number) =>
      Array.from({ length: until - from }, (_, i) => ({
        taxYear: `${from + i}-${from + i - 1999}`,
        earnings,
      }));
    // Enough for five years, not for three; the last tax year is blank.
    const until = { ...student, validTo: '2029-08-31' };
    const own = {
      timeline: paid([until, worker('2029-09-01', '2039-12-31')], {
        incomeYears: known(2019, 2025, 60000),
      }),
    };
    const theirs = {
      timeline: paid([until, partner('2029-09-01', '2039-12-31')]),
      principal: own.timeline,
    };
    for (const family of [own, theirs])
      expect(reform(december, family)).toMatchObject({
        earliestDate: '2034-09-01',
        pathwayYears: 5,
      });
    const { rule } = reform(december, own);
    expect(rule('ES-EARNINGS-3Y')?.status).toBe('FAIL');
    expect(rule('ES-EARNINGS-5Y')?.status).toBe('UNKNOWN');
    // Not the minimum, where the last one was only part of the first year here.
    const arrived = reform(december, {
      timeline: paid(
        [
          ep('STUDENT', '2025-10-01', '2027-08-31'),
          worker('2027-09-01', '2039-12-31'),
        ],
        { incomeYears: [...known(2019, 2025, 0), ...known(2025, 2026, 5000)] },
      ),
    });
    expect([arrived.earliestDate, arrived.pathwayYears]).toEqual([
      '2037-09-01',
      10,
    ]);
    expect(arrived.rule('ES-EARNINGS-10Y')?.status).toBe('UNKNOWN');
  });

  test('says nothing of a renewal', () => {
    // Too little to earn by, and time before that is not settled (PD-022).
    const { earliestDate, summary, rule } = reform(december, {
      timeline: paid(
        [
          ep('LEAVE_OUTSIDE_THE_RULES', '2022-01-01', '2024-08-31'),
          worker('2024-09-01', '2027-08-31'),
          worker('2027-09-01', '2030-08-31'),
        ],
        {},
        9000,
      ),
    });
    expect(rule('ES-RESIDENCE')?.status).toBe('UNKNOWN');
    expect([earliestDate, summary]).toEqual([undefined, undefined]);
  });

  test('from the day the main applicant’s time counts', () => {
    // Switching together is said once.
    const together = {
      timeline: paid([student, partner('2027-09-01', '2033-08-31')]),
      principal: paid([student, worker('2027-09-01', '2033-08-31')]),
    };
    expect(holds(together)).toEqual(['2032-09-01', 5]);
    expect(reform(december, together).summary).toBe(
      '这个日期按你登记的 2027-09-01 起的技术工作者许可推算。',
    );
    // Four months later than their partner.
    const after = {
      ...together,
      principal: paid([
        { ...student, validTo: '2027-12-31' },
        worker('2028-01-01', '2033-08-31'),
      ]),
    };
    expect(holds(after)).toEqual(['2033-01-01', 5]);
    expect(reform(december, after).summary).toBe(
      '这个日期按你登记的 2027-09-01 起的技术工作者许可、主申请人登记的 2028-01-01 起的技术工作者许可推算。',
    );
    // Not from the day the last one recorded runs out: it is taken as renewed.
    const short = {
      ...together,
      timeline: paid([student, partner('2027-09-01', '2030-05-25')], {
        ...a2,
        dateOfBirth: '1980-02-17',
      }),
    };
    expect(reform(december, short).earliestDate).toBeUndefined();
    // Nothing to go by where theirs has run out today.
    const expired = {
      timeline: together.timeline,
      principal: paid([worker('2020-08-09', '2026-11-30')]),
    };
    expect(reform(december, expired).earliestDate).toBeUndefined();
    // Not again what the check says for today.
    const never = reform(december, {
      timeline: paid([partner('2025-02-01', '2032-01-31')]),
      principal: paid([student, ep('GRADUATE', '2027-09-01', '2029-08-31')]),
    });
    expect([never.earliestDate, never.summary]).toEqual([undefined, undefined]);
    expect(never.rule('ES-DEPENDANT-PATHWAY')).toMatchObject({
      status: 'FAIL',
      explanation: expect.not.stringContaining('登记的'),
    });
  });

  test('nothing by a dependant’s time once on a route that does not count', () => {
    const { earliestDate, summary } = reform(december, {
      timeline: paid([
        partner('2024-09-01', '2027-08-31'),
        ep('STUDENT', '2027-09-01', '2032-08-31', partnerOf),
      ]),
      principal: main,
    });
    expect(earliestDate).toBeUndefined();
    expect(summary).toMatch(
      /^你登记的 2027-09-01 起的学生许可在改革后不计入定居，本工具按合格期在那天断开来算：/,
    );
    // So there is nothing to fill in for it either.
    expect(
      reform(december, {
        timeline: paid([
          worker('2024-09-01', '2027-08-31'),
          ep('STUDENT', '2027-09-01', '2032-08-31', partnerOf),
        ]),
      }).summary,
    ).not.toContain('还排不出日期');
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
    expect(summary).toMatch(
      /。按你登记的 2027-09-01 起的技术工作者许可，还排不出日期，原因见「随主申请人定居（dependant）」一项。$/,
    );
    expect(rule('ES-DEPENDANT-PATHWAY')).toMatchObject({ status: 'UNKNOWN' });
    expect(reform(december, { timeline, locale: 'en' }).summary).toMatch(
      / No date can be worked out yet on the Skilled Worker permission you recorded from 2027-09-01; see “Settle with the principal applicant \(dependant\)” for why\.$/,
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
    ).not.toContain('你登记的');
  });
});

describe('leaving on the day asked about', () => {
  const trip = { from: december, to: '2027-01-20' };
  const talent = (from: string) =>
    ep('GLOBAL_TALENT', from, '2029-12-31', prize);
  const on = (
    absences: PersonTimeline['absences'],
    extra: Partial<PersonTimeline> = {},
    from = '2024-06-01',
  ) => ({ timeline: person([talent(from)], { absences, ...extra }) });
  const blank = { lifeInTheUk: undefined };

  test('is like being away, where they could not apply that day anyway', () => {
    // Three years from 2024-06-01, with one answer left out.
    for (const from of ['2026-12-26', december, '2026-12-28']) {
      const law = assess(december, on([{ ...trip, from }], blank));
      expect([law.outcome, law.earliestDate], from).toEqual([
        'LIKELY_NOT_ELIGIBLE',
        '2027-05-04',
      ]);
    }
    // Without a day to give: the visa runs out first.
    const ancestry = person(
      [
        ep('UK_ANCESTRY', '2024-06-01', '2027-12-31'),
        ep('VISIT', '2028-01-01', '2028-05-31'),
      ],
      { absences: [trip] },
    );
    const none = assess(december, { timeline: ancestry });
    expect([none.outcome, none.earliestDate]).toEqual([
      'LIKELY_NOT_ELIGIBLE',
      undefined,
    ]);
  });

  test('nor could a dependant, whoever leaves', () => {
    const child = person(
      [ep('GLOBAL_TALENT', '2025-01-01', '2029-12-31', childOf)],
      { dateOfBirth: '2015-01-01' },
    );
    const partner = (route: 'GLOBAL_TALENT' | 'SKILLED_WORKER') =>
      person([ep(route, '2025-01-01', '2029-12-31', partnerOf)]);
    const worker = (english: Partial<PersonTimeline>) =>
      person([ep('SKILLED_WORKER', '2024-06-01', '2029-12-31', engineer)], {
        ...english,
      });
    for (const [timeline, principal, day] of [
      // The principal has one answer left out, or too little English.
      [child, on([], blank).timeline, '2027-05-04'],
      [child, on([], a2, '2023-06-01').timeline, '2027-01-20'],
      [partner('SKILLED_WORKER'), worker(a2), '2029-12-04'],
      // Complete already, but for one answer: they too as if away.
      [
        partner('GLOBAL_TALENT'),
        on([], blank, '2023-06-01').timeline,
        '2029-12-04',
      ],
    ] as const)
      for (const who of ['both', 'dependant', 'principal']) {
        const results = ['2026-12-26', december].map((from) => {
          const away = (person: PersonTimeline, leaves: boolean) => ({
            ...person,
            absences: leaves ? [{ ...trip, from }] : [],
          });
          const { outcome, earliestDate, summary } = assess(december, {
            timeline: away(timeline, who !== 'principal'),
            principal: away(principal, who !== 'dependant'),
          });
          return { outcome, earliestDate, summary };
        });
        expect(results[1], who).toEqual(results[0]);
        if (who === 'both') expect(results[1].earliestDate).toBe(day);
      }
  });

  test('is open where they might have applied before', () => {
    for (const extra of [{}, blank])
      expect(assess(december, on([trip], extra, '2023-06-01')).outcome).toBe(
        'INSUFFICIENT_INFORMATION',
      );
    // Known not to: too little English.
    expect(assess(december, on([trip], a2, '2023-06-01'))).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2027-01-20',
    });
  });

  test('is open without a day to be back', () => {
    const open = [{ from: december, to: '' }];
    for (const { timeline } of [
      on(open),
      {
        timeline: person([ep('STUDENT', '2023-09-01', '2029-12-31')], {
          absences: open,
        }),
      },
    ]) {
      const law = assess(december, { timeline });
      expect([law.outcome, law.earliestDate]).toEqual([
        'INSUFFICIENT_INFORMATION',
        undefined,
      ]);
    }
  });

  test('a student abroad is still told how to settle', () => {
    const law = assess(december, {
      timeline: person([ep('STUDENT', '2023-09-01', '2029-12-31')], {
        absences: [{ from: '2026-12-01', to: '2027-01-20' }],
      }),
    });
    expect(law.earliestDate).toBe('2033-08-04');
    expect(law.rule('CL-SCOPE')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringMatching(
        /^学生许可本身不能直接定居。.*这里按长居推算。已申报的行程显示申请日 2026-12-27 在英国境外。/,
      ),
    });
    expect(law.rule('CL-SCOPE')!.sources).toContainEqual({
      srcId: 'SRC-005',
      locator: 'LR 9.3',
    });
  });
});

describe('on a route whose own settlement requirements are not covered here', () => {
  const REFORM = 'earned-settlement-2026-11';
  const held = (
    route: ImmigrationEpisode['route'],
    from = '2023-09-01',
    extra: Partial<ImmigrationEpisode> = {},
  ) => ep(route, from, '2027-08-31', extra);
  const on = (
    episodes: ImmigrationEpisode[],
    extra: Partial<PersonTimeline> = {},
  ): Family => ({ timeline: person(episodes, extra) });
  const student = held('STUDENT');
  const later = ep('SKILLED_WORKER', '2027-09-01', '2032-08-31', engineer);
  const premise = (date: string) =>
    `这个日期按长居推算：到 ${date} 要一直有合法许可、中间不断开，递交那天在当时的签证上满 12 个月。政府已宣布改革后取消长居路线，还没有公布从哪天起。`;
  const LR = 'CL-LR-RESIDENCE-10Y';

  test('no twelve months on a visa granted before 2024-04-11 (LR 11.4)', () => {
    const graduate = on([
      ep('STUDENT', '2014-09-01', '2024-03-31'),
      ep('GRADUATE', '2024-04-01', '2026-03-31'),
    ]);
    const summaryOf = (day: string, people: Family) => {
      const { earliestDate, summary } = assess(day, people);
      return [earliestDate, summary];
    };
    expect(summaryOf('2024-06-01', graduate)).toEqual([
      '2024-08-04',
      '这个日期按长居推算：到 2024-08-04 要一直有合法许可、中间不断开。那天的签证是 2024-04-11 以前获批的，不用在上面满 12 个月（LR 11.4）。政府已宣布改革后取消长居路线，还没有公布从哪天起。',
    ]);
    expect(assess('2024-06-01', { ...graduate, locale: 'en' }).summary).toBe(
      'This date is projected under Long Residence: you need lawful permission throughout until 2024-08-04, without a break. The visa held that day was granted before 2024-04-11, so 12 months on it are not needed (LR 11.4). The government has announced that the reform will close that route and has not said from when.',
    );
    // By the one held on that day: granted since, or renewed since.
    const students = (from: string, until: string, recordedTo?: string) =>
      on([
        ep('STUDENT', '2018-09-01', addDays(from, -1)),
        ep('STUDENT', from, until, recordedTo ? { recordedTo } : {}),
      ]);
    for (const people of [
      students('2024-04-11', '2029-08-31'),
      students('2024-04-10', '2027-08-31'),
      students('2024-04-10', '2047-08-31', '2027-08-31'),
    ])
      expect(summaryOf(december, people)).toEqual([
        '2028-08-04',
        premise('2028-08-04'),
      ]);
    expect(
      summaryOf(december, students('2024-04-10', '2029-08-31'))[1],
    ).toContain('LR 11.4');
  });

  test('a student has the day under Long Residence', () => {
    for (const episodes of [
      [held('STUDENT', '2019-09-01')],
      [
        ep('STUDENT', '2019-09-01', '2025-08-31'),
        held('GRADUATE', '2025-09-01'),
      ],
    ]) {
      expect(assess(december, on(episodes))).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 10,
        earliestDate: '2029-08-04',
        summary: premise('2029-08-04'),
      });
      expectHolds(december, on(episodes));
    }
    const complete = assess(december, on([held('STUDENT', '2016-09-01')]));
    expect(complete.outcome).toBe('LIKELY_ELIGIBLE');
    expect(complete.summary).toBeUndefined();
    // Twelve months on the visa held by then (LR 11.3).
    const switched = on([
      ep('STUDENT', '2017-02-01', '2026-11-30'),
      held('GRADUATE', '2026-12-01'),
    ]);
    expect(assess(december, switched).earliestDate).toBe('2027-12-01');
    expectHolds(december, switched);
    expect(assess(december, { ...on([student]), locale: 'en' }).summary).toBe(
      'This date is projected under Long Residence: you need lawful permission throughout until 2033-08-04, without a break, and 12 months on the visa held on the day you apply. The government has announced that the reform will close that route and has not said from when.',
    );
  });

  test('so has everyone on a temporary route that counts', () => {
    for (const [route, exception] of [
      ['STUDENT', ''],
      ['GRADUATE', ''],
      ['HIGH_POTENTIAL_INDIVIDUAL', ''],
      ['YOUTH_MOBILITY', ''],
      ['GLOBAL_BUSINESS_MOBILITY', ''],
      ['TEMPORARY_WORKER', 'International Agreement Worker'],
      ['OVERSEAS_DOMESTIC_WORKER', 'Domestic Worker in a Private Household'],
    ] as const)
      for (const as of [{}, partnerOf]) {
        const { outcome, earliestDate, rule } = assess(
          december,
          on([held(route, '2023-09-01', as)]),
        );
        expect([outcome, earliestDate], route).toEqual([
          'LIKELY_NOT_ELIGIBLE',
          '2033-08-04',
        ]);
        const { status, explanation } = rule('CL-SCOPE')!;
        expect(status).toBe('PASS');
        expect(explanation).toMatch(
          /许可本身不能直接定居.*在英国连续合法居留满 10 年，.*只有访问、季节性工作者、乌克兰计划的不计入；.*这里按长居推算。$/,
        );
        expect(explanation.includes('少数例外')).toBe(exception !== '');
        expect(explanation).toContain(exception);
      }
    // Renewing it is nothing else to project on.
    const renewed = on([student, ep('STUDENT', '2027-09-01', '2030-08-31')]);
    expect(assess(december, renewed).rule('CL-SCOPE')?.explanation).toMatch(
      /这里按长居推算。$/,
    );
  });

  test('English and age as on any other route (§23)', () => {
    const short = assess(december, on([student], a2));
    expect(short.earliestDate).toBe('2033-08-04');
    expect(short.summary).toBe(
      `${premise('2033-08-04')}达到 B2 的话，长居 2033-08-04 就可以递交。`,
    );
    // Exempt from 65, before the ten years are complete.
    const exempt = assess(
      december,
      on([student], { ...a2, dateOfBirth: '1967-05-01' }),
    );
    expect(exempt.earliestDate).toBe('2033-08-04');
    expect(exempt.rule('CL-ENGLISH')?.status).toBe('PASS');
  });

  test('without a day where time on a visa for later does not count', () => {
    const law = assess(
      december,
      on([student, ep('VISIT', '2027-09-01', '2028-02-28')], {
        lifeInTheUk: undefined,
      }),
    );
    expect([law.outcome, law.earliestDate, law.summary]).toEqual([
      'LIKELY_NOT_ELIGIBLE',
      undefined,
      undefined,
    ]);
    expect(law.rule(LR)?.status).toBe('FAIL');
  });

  test('says that the route is to close, wherever the date rests on it', () => {
    const closes = expect.stringMatching(
      /^政府已宣布改革后取消长居路线：.*从哪天起还没有公布.*没有提到已经在累计长居年限的人/,
    );
    const low = { ...engineer, salary: 30000 };
    for (const family of [
      on([student]),
      on([held('SKILLED_WORKER', '2023-09-01', low)]),
      on([held('STUDENT', '2016-09-01')]),
    ]) {
      const law = assess(december, family);
      expect(law.decidedBy).toContain(LR);
      expect(law.rule(LR)!.assumptions).toContainEqual(closes);
      expect(law.assumptions).toContainEqual(closes);
      expect(law.rule(LR)!.sources).toEqual(
        expect.arrayContaining([
          { srcId: 'SRC-001', locator: 'p23' },
          { srcId: 'SRC-001', locator: 'p41–p44' },
          { srcId: 'SRC-003', locator: 'cols 1423–1424' },
        ]),
      );
    }
    // Not for a date on a route of their own, and not in the summary of those
    // who have one.
    const own = on([held('SKILLED_WORKER', '2023-09-01', engineer)]);
    expect(assess(december, own).assumptions).not.toContainEqual(closes);
    expect(
      assess(december, on([held('SKILLED_WORKER', '2023-09-01', low)])).summary,
    ).not.toContain('长居');
  });

  test('where today is not covered, only the check gives that day', () => {
    const only =
      '只看长居（Long Residence，连续合法居留满 10 年）的话，最早是 2033-08-04，另有英语和 Life in the UK 的要求；政府已宣布改革后取消长居路线，还没有公布从哪天起。';
    const notYet =
      '，但本工具还没有收录这条路线的条件，所以判断不了今天能不能申请。';
    const unclear = '能不能定居要看具体是哪一种，本工具判断不了。';
    for (const [episode, text] of [
      [held('SCALE_UP'), `高增长企业工作者许可可以定居${notYet}`],
      [held('MINISTER_OF_RELIGION'), `宗教人士许可可以定居${notYet}`],
      [
        held('FAMILY_PARTNER_OR_PARENT', '2023-09-01', {
          familyPermission: 'PARENT',
        }),
        `以父母身份持有的 Appendix FM 许可可以定居${notYet}`,
      ],
      [
        held('UK_ANCESTRY', '2023-09-01', partnerOf),
        '本工具还没有收录英国血统随行家属的定居条件，所以判断不了今天能不能申请。',
      ],
      [held('OTHER'), `你选的是"其他"许可，${unclear}`],
      [held('LEAVE_OUTSIDE_THE_RULES'), `规则外许可${unclear}`],
      [held('ARMED_FORCES'), unclear],
    ] as const) {
      const law = assess(december, on([episode]));
      expect([law.outcome, law.earliestDate, law.summary]).toEqual([
        'INSUFFICIENT_INFORMATION',
        undefined,
        undefined,
      ]);
      expect(law.rules).toHaveLength(1);
      expect(law.rules[0].status).toBe('UNKNOWN');
      expect(law.rules[0].explanation.endsWith(text + only), text).toBe(true);
      expect(law.rules[0].sources).toContainEqual({
        srcId: 'SRC-005',
        locator: 'LR 11.1',
      });
    }
    expect(
      assess(december, { ...on([held('SCALE_UP')]), locale: 'en' }).rules[0]
        .explanation,
    ).toBe(
      'Scale-up permission can lead to settlement, but this tool does not cover the requirements of that route yet, so it cannot tell whether you can apply today. On Long Residence alone (10 years of continuous lawful residence), the earliest day is 2033-08-04, with English and Life in the UK requirements as well; the government has announced that the reform will close that route and has not said from when.',
    );
  });

  test('a visit and the like lead nowhere, and break off the time before', () => {
    for (const [route, name] of [
      ['VISIT', '访问'],
      ['SEASONAL_WORKER', '季节性工作者'],
      ['UKRAINE_SCHEME', '乌克兰计划'],
    ] as const) {
      const before = ep('STUDENT', '2019-09-01', '2026-08-31');
      const now = held(route, '2026-09-01');
      const law = assess(december, on([before, now]));
      expect([law.outcome, law.earliestDate]).toEqual([
        'LIKELY_NOT_ELIGIBLE',
        undefined,
      ]);
      const text = `${name}许可不能定居，持有期间也不计入长居（Long Residence），以前的时间会因此断开（LR 11.1(a)）。换到计入的签证以后，再从那天起算。`;
      expect(law.rules).toMatchObject([
        { id: 'CL-SCOPE', status: 'FAIL', explanation: text },
      ]);
      // Projected on what is recorded for later.
      const family = on([before, now, later]);
      const then = assess(december, family);
      expect(then.earliestDate).toBe('2032-08-04');
      expect(then.rule('CL-SCOPE')).toMatchObject({
        status: 'PASS',
        explanation: `${text}这里按你登记的以后的许可推算。`,
      });
      expectHolds(december, family);
    }
    // Long Residence too starts with that.
    const visa = on([
      held('VISIT', '2026-09-01'),
      ep('STUDENT', '2027-09-01', '2031-08-31'),
    ]);
    expect(assess(december, visa).earliestDate).toBe('2037-08-04');
    expectHolds(december, visa);
  });

  test('before the first permission, a visa recorded for later', () => {
    const family = on([ep('STUDENT', '2027-09-01', '2031-08-31')]);
    const law = assess(december, family);
    expect(law.earliestDate).toBe('2037-08-04');
    expect(law.summary).toBe(
      '这个日期按你登记的 2027-09-01 起的学生许可推算。按长居推算：到 2037-08-04 要一直有合法许可、中间不断开，递交那天在当时的签证上满 12 个月。政府已宣布改革后取消长居路线，还没有公布从哪天起。',
    );
    expectHolds(december, family);
  });

  test('the reform column says why it has no date', () => {
    const reform = (family: Family) =>
      evaluate({ ...family, simulationDate: december }).byRuleSet[REFORM]!;
    const rests = '现行法律一栏的日期靠的是长居路线，改革会取消这条路线。';
    const none = (name: string) =>
      `${name}许可的时间在改革后不计入定居，所以这一栏没有日期：换到计入的签证（例如技术工作者）以后，才从那天起算。`;
    expect(reform(on([student])).summary).toBe(none('学生') + rests);
    expect(reform({ ...on([student]), locale: 'en' }).summary).toBe(
      'Time on Student permission does not count towards settlement after the reform, so this column has no date: the count only starts on the day of a switch to a visa that counts, such as Skilled Worker. The date in the current law column rests on the Long Residence route, which the reform will close.',
    );
    // The same with that column alone.
    expect(
      evaluate({
        ...on([student]),
        simulationDate: december,
        ruleSetIds: [REFORM],
      }).byRuleSet[REFORM]!.summary,
    ).toBe(none('学生') + rests);
    // Nothing on Long Residence where that gives no date.
    expect(reform(on([held('VISIT')])).summary).toBe(none('访问'));
    // A visa recorded for later: from then, or before there is any.
    const visa = ep('STUDENT', '2027-09-01', '2032-08-31');
    expect(
      reform(on([held('SKILLED_WORKER', '2024-09-01', engineer), visa]))
        .summary,
    ).toBe(
      `你登记的 2027-09-01 起的学生许可在改革后不计入定居，本工具按合格期在那天断开来算：换到计入的签证（例如技术工作者）以后，才从那天起算。${rests}`,
    );
    expect(reform(on([visa])).summary).toBe(
      `你登记的 2027-09-01 起的学生许可在改革后不计入定居：换到计入的签证（例如技术工作者）以后，才从那天起算。${rests}`,
    );
    // Time before today is with the residence check.
    const low = Array.from({ length: 7 }, (_, i) => ({
      taxYear: `${2019 + i}-${20 + i}`,
      earnings: 9000,
    }));
    const past = reform(
      on(
        [
          ep('STUDENT', '2019-09-01', '2023-08-31'),
          held('SKILLED_WORKER', '2023-09-01', engineer),
        ],
        { incomeYears: low },
      ),
    );
    expect([past.earliestDate, past.summary]).toEqual([undefined, undefined]);
    // With a date, or with something to fill in or decide first, not at all.
    for (const episodes of [
      [student, later],
      [held('SKILLED_WORKER', '2023-09-01', engineer)],
      [held('STUDENT', '2023-09-01', partnerOf)],
      [held('LEAVE_OUTSIDE_THE_RULES')],
    ])
      expect(reform(on(episodes)).summary ?? '').not.toContain('不计入定居');
  });

  test('nor on a visa recorded for later, where the income stays too low', () => {
    const graduate = [
      ep('STUDENT', '2023-09-01', '2025-08-31'),
      held('GRADUATE', '2025-09-01'),
    ];
    const reform = (
      incomeYears: PersonTimeline['incomeYears'],
      episodes = [...graduate, later],
      locale: Family['locale'] = 'zh-CN',
    ) =>
      evaluate({
        ...on(episodes, { incomeYears }),
        simulationDate: december,
        locale,
      }).byRuleSet[REFORM]!;
    const last = { taxYear: '2025-26', earnings: 5000 };
    const start =
      '毕业生许可的时间在改革后不计入定居，所以这一栏没有日期：换到计入的签证（例如技术工作者）以后，才从那天起算。';
    const none = (why: string) =>
      `${start}按你登记的 2027-09-01 起的技术工作者许可也没有日期：${why}不满足「最低收入：7 年中 5 年达到 £12,571（或家庭合计 £25,142）」。收入变了，结果也会变。`;
    const low = reform([last]);
    expect([low.earliestDate, low.summary]).toEqual([
      undefined,
      none('以后各税年的收入按 2025-26 税年推算（本人 £5,000），'),
    ]);
    // Only said there: the checks are those of today.
    expect(low.rules.find(({ id }) => id === 'ES-EARNINGS-10Y')?.status).toBe(
      'UNKNOWN',
    );
    expect(reform([last], undefined, 'en').summary).toBe(
      'Time on Graduate permission does not count towards settlement after the reform, so this column has no date: the count only starts on the day of a switch to a visa that counts, such as Skilled Worker. There is no date on the Skilled Worker permission you recorded from 2027-09-01 either: with earnings in later tax years taken as those of 2025-26 (£5,000), “Minimum earnings: £12,571 in 5 of 7 years (or £25,142 combined household earnings)” is not met. If the earnings change, so does the result.',
    );
    expect(reform([{ ...last, partnerEarnings: 10000 }]).summary).toBe(
      none(
        '以后各税年的收入按 2025-26 税年推算（本人 £5,000，伴侣 £10,000），',
      ),
    );
    // Too low in the years before, with the last one left blank.
    const before = Array.from({ length: 6 }, (_, i) => ({
      taxYear: `${2019 + i}-${20 + i}`,
      earnings: 5000,
    }));
    for (const blank of [[], [{ taxYear: '2025-26' }]])
      expect(reform([...before, ...blank]).summary).toBe(none(''));
    // Not where it is enough, or something else is in the way, or nothing is
    // recorded for later.
    expect(reform([{ ...last, earnings: 13000 }])).toMatchObject({
      earliestDate: '2037-09-01',
      summary: '这个日期按你登记的 2027-09-01 起的技术工作者许可推算。',
    });
    const enough = [{ ...last, earnings: 60000 }];
    const english = evaluate({
      ...on([...graduate, later], {
        incomeYears: enough,
        english: { cefrLevel: 'A2' },
      }),
      simulationDate: december,
    }).byRuleSet[REFORM]!;
    expect([english.earliestDate, english.summary]).toEqual([undefined, start]);
    expect(reform([last], graduate).summary).not.toContain('也没有日期');
  });
});

describe('a dependant not on the route the main applicant is on', () => {
  const kid = { dateOfBirth: '2014-03-03' };
  const worker = (from: string, to: string) =>
    ep('SKILLED_WORKER', from, to, engineer);
  const talent = (from: string, to: string) =>
    ep('GLOBAL_TALENT', from, to, prize);
  const family = (
    route: 'PARTNER_FIVE_YEAR' | 'PARTNER_TEN_YEAR',
    from: string,
  ) =>
    ep('FAMILY_PARTNER_OR_PARENT', from, '2031-01-31', {
      familyPermission: route,
    });
  const british = {
    relationships: [
      {
        type: 'PARTNER' as const,
        otherPartyStatus: 'BRITISH_CITIZEN' as const,
      },
    ],
  };
  const own = (
    route: ImmigrationEpisode['route'],
    as: Partial<ImmigrationEpisode>,
    from = '2023-09-01',
    to = '2028-08-31',
  ) => person([ep(route, from, to, as)], as === childOf ? kid : {});
  // Workers together, until the main applicant moves to Global Talent.
  const [since, until] = ['2027-05-31', '2027-06-01'];
  const moves = person([
    worker('2023-09-01', since),
    talent(until, '2032-05-31'),
  ]);
  const moved = person([
    worker('2023-09-01', '2026-02-28'),
    talent('2026-03-01', '2031-02-28'),
  ]);
  const student = person([
    ep('STUDENT', '2021-09-01', '2023-12-31'),
    worker('2024-01-01', '2029-12-31'),
  ]);

  test('settles with them on that one, by the permission held', () => {
    for (const [timeline, principal, day, id, paragraph] of [
      [
        own('SKILLED_WORKER', partnerOf),
        moved,
        '2028-08-04',
        'CL-GT-DEPENDANT',
        'GT 27.2(a)',
      ],
      [
        own('GLOBAL_TALENT', childOf),
        student,
        '2028-12-04',
        'CL-SW-CHILD',
        'SW 39.2(a)',
      ],
      // A child whatever the route, as they need no time of their own.
      [
        own('STUDENT', childOf),
        student,
        '2028-12-04',
        'CL-SW-CHILD',
        'SW 39.2(a)',
      ],
      [
        own('SKILLED_WORKER', childOf),
        person([family('PARTNER_TEN_YEAR', '2017-06-01')], british),
        '2027-05-04',
        'CL-FAMILY-CHILD',
        'SETF 10.3',
      ],
      [
        own('SKILLED_WORKER', childOf),
        person([family('PARTNER_FIVE_YEAR', '2024-01-01')], british),
        '2029-01-01',
        'CL-FAMILY-CHILD',
        'para 298(ii)(a)',
      ],
    ] as const) {
      const people = { timeline, principal };
      const law = assess(december, people);
      expect(law.earliestDate, paragraph).toBe(day);
      expect(law.decidedBy).toContain(id);
      expect(law.rule(id)!.assumptions).toContainEqual(
        expect.stringContaining(`没有限定路线（${paragraph}）`),
      );
      expect(law.rule('CL-SCOPE')).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining(`（${paragraph}）`),
      });
      if (id !== 'CL-FAMILY-CHILD') expectHolds(december, people);
    }
    const people = {
      timeline: own('SKILLED_WORKER', partnerOf),
      principal: moved,
    };
    expect(assess(december, people).rule('CL-SCOPE')?.explanation).toBe(
      '登记的是技术工作者随行许可，主申请人持全球人才许可：随主申请人定居只要求最近一次获批的是作为其伴侣的许可，没有限定路线（GT 27.2(a)），所以不用先换到主申请人的路线。这里按主申请人的路线与 Appendix Long Residence 评估。',
    );
    expect(
      assess(december, { ...people, locale: 'en' }).rule('CL-SCOPE')
        ?.explanation,
    ).toBe(
      'The permission recorded as a dependant is on Skilled Worker, while the principal applicant holds Global Talent permission: settling with them takes permission last granted as their partner, without naming a route (GT 27.2(a)), so there is no need to switch to theirs first. Assessed on their route and under Appendix Long Residence.',
    );
  });

  test('from the day the main applicant changes, named as theirs', () => {
    const child = {
      timeline: own('SKILLED_WORKER', childOf),
      principal: moves,
    };
    const law = assess(december, child);
    expect(law.earliestDate).toBe(until);
    expect(law.summary).toBe(
      '这个日期按主申请人登记的 2027-06-01 起的全球人才许可推算。',
    );
    expect(law.rule('CL-GT-DEPENDANT')!.explanation).toMatch(
      /^主申请人登记的全球人才许可 2027-06-01 才开始，按那时判断：/,
    );
    expectHolds(december, child);
    const en = assess(december, { ...child, locale: 'en' });
    expect(en.summary).toBe(
      'This date rests on the Global Talent permission recorded for the principal applicant from 2027-06-01.',
    );
    expect(en.rule('CL-GT-DEPENDANT')!.explanation).toMatch(
      /^The Global Talent permission recorded for the principal applicant starts on 2027-06-01; assessed as of that day: /,
    );
    // Their own switch, where that comes before the date.
    const follows = {
      timeline: person([
        ep('SKILLED_WORKER', '2023-09-01', '2027-08-31', partnerOf),
        ep('GLOBAL_TALENT', '2027-09-01', '2032-05-31', partnerOf),
      ]),
      principal: moves,
    };
    expect(assess(december, follows)).toMatchObject({
      earliestDate: '2028-08-04',
      summary: '这个日期按你登记的 2027-09-01 起的全球人才许可推算。',
    });
    expectHolds(december, follows);
  });

  test('the last one recorded is taken as renewed, for both', () => {
    for (const [[from, to], theirs, day] of [
      // Both visas end together, and only the main applicant's next is recorded.
      [
        ['2024-09-01', '2028-08-31'],
        [
          worker('2024-09-01', '2028-08-31'),
          talent('2028-09-01', '2033-08-31'),
        ],
        '2029-08-04',
      ],
      [
        ['2024-09-01', '2028-03-31'],
        [
          worker('2024-09-01', '2028-08-31'),
          talent('2028-09-01', '2033-08-31'),
        ],
        '2029-08-04',
      ],
      // Theirs ends first.
      [
        ['2025-09-01', '2033-08-31'],
        [
          worker('2025-09-01', '2026-02-28'),
          talent('2026-03-01', '2028-02-28'),
        ],
        '2030-08-04',
      ],
    ] as const) {
      const people = {
        timeline: person([ep('SKILLED_WORKER', from, to, partnerOf)]),
        principal: person([...theirs]),
      };
      const law = assess(december, people);
      expect(law.earliestDate).toBe(day);
      expect(law.decidedBy).toContain('CL-GT-DEPENDANT');
      expectHolds(december, people);
    }
    // Not where theirs has run out today.
    const expired = assess(december, {
      timeline: own('SKILLED_WORKER', partnerOf),
      principal: person([
        worker('2023-09-01', '2025-02-28'),
        talent('2025-03-01', '2026-11-30'),
      ]),
    });
    expect(expired.rule('CL-SW-PARTNER-5Y')?.status).toBe('UNKNOWN');
  });

  test('also once they have settled there', () => {
    const settled = {
      timeline: own('GLOBAL_TALENT', partnerOf),
      principal: {
        ...person([
          talent('2020-09-01', '2024-08-31'),
          worker('2024-09-01', '2025-09-30'),
        ]),
        settled: { date: '2025-10-01', route: 'SKILLED_WORKER' as const },
      },
    };
    const law = assess(december, settled);
    expect(law.earliestDate).toBe('2028-08-04');
    expect(law.rule('CL-SCOPE')?.explanation).toContain(
      '主申请人定居时持技术工作者许可',
    );
    expectHolds(december, settled);
  });

  test('on their own route, where the main applicant could settle before', () => {
    // From 2027-12-29 on Global Talent, which they leave in 2030. The partner's
    // five years are complete after that.
    const people = {
      timeline: own('GLOBAL_TALENT', partnerOf, '2026-01-23', '2031-03-20'),
      principal: person([
        talent('2025-01-26', '2030-03-23'),
        worker('2030-03-24', '2035-03-23'),
      ]),
    };
    expect(assess(december, people)).toMatchObject({
      earliestDate: '2030-12-26',
      principalSettles: '2027-12-29',
      decidedBy: expect.arrayContaining(['CL-GT-DEPENDANT']),
    });
    expectHolds(december, people);
  });

  test('not where the rules or the time ask for that route', () => {
    // A partner's time as a Student's does not count (SRC-057).
    const partner = assess(december, {
      timeline: own('STUDENT', partnerOf),
      principal: student,
    });
    expect(partner.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
    // Hong Kong BN(O) asks for permission on that route (HK 57.2).
    const bno = assess(december, {
      timeline: own('SKILLED_WORKER', childOf),
      principal: person([
        worker('2020-09-01', '2022-08-31'),
        ep('HONG_KONG_BNO', '2022-09-01', '2030-08-31'),
      ]),
    });
    expect(bno.rule('CL-HKBNO-DEPENDANT')).toBeUndefined();
    // From 18 on, para 298 takes Appendix FM permission.
    const adult = (route: ImmigrationEpisode['route']) =>
      assess(december, {
        timeline: person([ep(route, '2023-09-01', '2030-08-31', childOf)], {
          dateOfBirth: '2010-06-01',
        }),
        principal: person([family('PARTNER_FIVE_YEAR', '2024-01-01')], british),
      });
    expect(adult('FAMILY_PARTNER_OR_PARENT').earliestDate).toBe('2029-01-01');
    expect(adult('SKILLED_WORKER').rule('CL-FAMILY-CHILD')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining('298(ii)(b)'),
    });
    // Also where the parent has settled: by the age on the day of application.
    const aged = (
      dateOfBirth: string,
      since = '2020-09-01',
      others: ImmigrationEpisode[] = [],
    ) =>
      assess(december, {
        timeline: person(
          [
            ep('SKILLED_WORKER', '2023-09-01', '2028-08-31', childOf),
            ...others,
          ],
          { dateOfBirth },
        ),
        principal: {
          ...person([family('PARTNER_FIVE_YEAR', since)], british),
          settled: {
            date: '2025-09-01',
            route: 'FAMILY_PARTNER_OR_PARENT' as const,
          },
        },
      });
    const twenty = aged('2006-06-01');
    expect(twenty).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2033-08-04',
    });
    expect(twenty.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
    expect(twenty.rule('CL-FAMILY-CHILD')).toMatchObject({
      status: 'FAIL',
      explanation:
        '随主申请人定居时已满 18 岁的，要持有或持有过 Appendix FM 的子女许可（298(ii)(b)、298(vii)），登记的许可里没有。',
    });
    expect(twenty.rule('CL-SCOPE')?.explanation).toContain(
      '已满 18 岁的要持有或持有过 Appendix FM 的子女许可（para 298(ii)(b)）',
    );
    // Not by a later day the parent's own permission alone would give.
    for (const minor of [
      aged('2010-06-01'),
      aged('2009-06-01', '2023-09-01'),
    ]) {
      expect(minor.outcome).toBe('LIKELY_ELIGIBLE');
      expect(minor.decidedBy).toContain('CL-FAMILY-CHILD');
    }
    // "Has or has had": leave under Appendix FM before the one held now counts,
    // at whatever age it was granted, but only their own as a child.
    const came = (as: Partial<ImmigrationEpisode>) =>
      ep('FAMILY_PARTNER_OR_PARENT', '2020-09-01', '2023-08-31', as);
    for (const dateOfBirth of ['2006-06-01', '2002-06-01']) {
      const had = aged(dateOfBirth, undefined, [came(childOf)]);
      expect(had.outcome).toBe('LIKELY_ELIGIBLE');
      expect(had.decidedBy).toContain('CL-FAMILY-CHILD');
      expect(had.rule('CL-FAMILY-CHILD')).toMatchObject({
        status: 'PASS',
        explanation:
          '申请日已满 18 岁，以前的 Appendix FM 子女许可按以定居为目的获批处理（298(ii)(b)）；主申请人已于 2025-09-01 定居（298(i)），子女可申请定居，本人没有合格期。',
        assumptions: expect.arrayContaining([
          '298(ii)(b)、298(vii)：以前的 Appendix FM 子女许可视为以定居为目的获批，并视为凭它入境。仅因英语或 Life in the UK 不满足 298(vii) 时，可按 298A 获限期许可，但仍不符合定居。',
        ]),
      });
    }
    const later = ep(
      'FAMILY_PARTNER_OR_PARENT',
      '2028-09-01',
      '2031-02-28',
      childOf,
    );
    for (const other of [came(partnerOf), later])
      expect(
        aged('2006-06-01', undefined, [other]).rule('CL-FAMILY-CHILD')?.status,
      ).toBe('FAIL');
    // The parent not settled yet: from the day they can be, by the age then.
    const switched = [
      came(childOf),
      ep('SKILLED_WORKER', '2023-09-01', '2030-08-31', childOf),
    ];
    const stays = [
      ep('FAMILY_PARTNER_OR_PARENT', '2023-09-01', '2030-08-31', childOf),
    ];
    for (const [dateOfBirth, episodes, age] of [
      [
        '2010-06-01',
        switched,
        '申请日已满 18 岁，以前的 Appendix FM 子女许可按以定居为目的获批处理（298(ii)(b)）',
      ],
      [
        '2010-06-01',
        stays,
        '申请日已满 18 岁，当前的 Appendix FM 子女许可按以定居为目的获批处理（298(ii)(b)）',
      ],
      ['2012-06-01', switched, '申请日未满 18 岁（298(ii)(a)）'],
    ] as const) {
      const law = assess(december, {
        timeline: person([...episodes], { dateOfBirth }),
        principal: person([family('PARTNER_FIVE_YEAR', '2024-01-01')], british),
      });
      expect(law.earliestDate).toBe('2029-01-01');
      expect(law.rule('CL-FAMILY-CHILD')?.explanation).toContain(
        `${age}；随主申请人定居：主申请人 2029-01-01 可获批定居`,
      );
    }
  });

  test('Long Residence and the reform go by their own permission', () => {
    // Twelve months on the visa held (LR 11.3), which the main applicant's
    // switch of 2026-04-01 does not touch.
    const switched = person([
      ep('INNOVATOR_FOUNDER', '2023-09-01', '2026-03-31'),
      worker('2026-04-01', '2031-03-31'),
    ]);
    const scaleUp = (from: string, to: string) =>
      ep('SCALE_UP', from, to, partnerOf);
    for (const grants of [
      [scaleUp('2016-12-01', '2030-08-31')],
      [
        scaleUp('2016-12-01', '2024-04-30'),
        scaleUp('2024-05-01', '2030-08-31'),
      ],
    ]) {
      const law = assess(december, {
        timeline: person(grants),
        principal: switched,
      });
      expect(law.rule('CL-LR-RESIDENCE-10Y')?.status).toBe('PASS');
      expect(law.outcome).toBe('LIKELY_ELIGIBLE');
    }
    const reform = evaluate({
      timeline: own('STUDENT', childOf),
      principal: student,
      simulationDate: december,
    }).byRuleSet['earned-settlement-2026-11']!;
    expect(reform.rules.find((r) => r.id === 'ES-RESIDENCE')?.status).toBe(
      'FAIL',
    );
  });
});

describe('a child who is 18 by the day they can apply', () => {
  const kid = (
    route: ImmigrationEpisode['route'],
    dateOfBirth: string,
    extra: Partial<PersonTimeline> = {},
  ) =>
    person([ep(route, '2024-01-01', '2031-12-31', childOf)], {
      dateOfBirth,
      ...extra,
    });
  const worker = person([
    ep('SKILLED_WORKER', '2024-01-01', '2031-12-31', engineer),
  ]);
  const partner = (from: string, before: ImmigrationEpisode[] = []) =>
    person(
      [
        ...before,
        ep('FAMILY_PARTNER_OR_PARENT', from, '2031-12-31', {
          familyPermission: 'PARTNER_TEN_YEAR',
        }),
      ],
      {
        relationships: [
          { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
        ],
      },
    );
  const adultWorker =
    '申请日已满 18 岁，但当前持有的是 dependent child 许可（CHI 1.2(a)）';
  const adultFamily =
    '申请日已满 18 岁，但最近一次为 dependent child 许可（SETF 13.1）';

  test('is said to be, and has to meet what an adult does', () => {
    for (const [route, principal, id, day, dateOfBirth, age] of [
      [
        'SKILLED_WORKER',
        worker,
        'CL-SW-CHILD',
        '2028-12-04',
        '2010-12-04',
        adultWorker,
      ],
      [
        'SKILLED_WORKER',
        worker,
        'CL-SW-CHILD',
        '2028-12-04',
        '2010-12-05',
        '申请日未满 18 岁（CHI 1.1）',
      ],
      [
        'FAMILY_PARTNER_OR_PARENT',
        partner('2019-01-01'),
        'CL-FAMILY-CHILD',
        '2028-12-04',
        '2010-12-04',
        adultFamily,
      ],
      [
        'FAMILY_PARTNER_OR_PARENT',
        partner('2019-01-01'),
        'CL-FAMILY-CHILD',
        '2028-12-04',
        '2010-12-05',
        '申请日未满 18 岁（SETF 13.1）',
      ],
      // After the parent, who settles first under Long Residence.
      [
        'FAMILY_PARTNER_OR_PARENT',
        partner('2020-06-01', [ep('STUDENT', '2018-06-01', '2020-05-31')]),
        'CL-FAMILY-CHILD',
        '2028-05-04',
        '2010-03-01',
        adultFamily,
      ],
    ] as const) {
      const people = { timeline: kid(route, dateOfBirth), principal };
      const law = assess(december, people);
      expect([law.earliestDate, law.rule(id)?.explanation]).toEqual([
        day,
        expect.stringContaining(`${age}；`),
      ]);
      expectHolds(december, people);
      // English and Life in the UK are only asked of an adult.
      const blank = { english: undefined, lifeInTheUk: undefined };
      const open = assess(december, {
        timeline: kid(route, dateOfBirth, blank),
        principal,
      });
      const status = age.includes('已满') ? 'UNKNOWN' : 'PASS';
      expect(open.earliestDate).toBe(day);
      expect(open.rule('CL-ENGLISH')?.status).toBe(status);
      expect(open.rule('CL-KOL')?.status).toBe(status);
    }
  });

  test('by the age today where the parent has settled', () => {
    const settled = (
      principal: PersonTimeline,
      route: 'SKILLED_WORKER' | 'FAMILY_PARTNER_OR_PARENT',
    ) => ({
      ...principal,
      settled: { date: '2026-06-01', route },
    });
    for (const [route, principal, id] of [
      ['SKILLED_WORKER', worker, 'CL-SW-CHILD'],
      ['FAMILY_PARTNER_OR_PARENT', partner('2016-06-01'), 'CL-FAMILY-CHILD'],
    ] as const)
      for (const [dateOfBirth, age] of [
        ['2008-06-01', '申请日已满 18 岁'],
        // Not by their age when the parent settled either.
        ['2008-09-01', '申请日已满 18 岁'],
        ['2010-06-01', '申请日未满 18 岁'],
      ] as const)
        expect(
          assess(december, {
            timeline: kid(route, dateOfBirth),
            principal: settled(principal, route),
          }).rule(id)?.explanation,
        ).toContain(age);
  });

  test('needs no care arrangements then (CHI 2.1)', () => {
    const care = expect.stringContaining('CHI 2.1');
    for (const [dateOfBirth, held] of [
      ['2010-06-01', expect.not.arrayContaining([care])],
      ['2012-06-01', expect.arrayContaining([care])],
    ] as const)
      expect(
        assess(december, {
          timeline: kid('SKILLED_WORKER', dateOfBirth),
          principal: worker,
        }).rule('CL-SW-CHILD')?.assumptions,
      ).toEqual(held);
  });
});

// The page lists what is missing by the first sentence of each check.
test('the first sentence in English says what is missing, as in Chinese', () => {
  const first = (family: Family, id: string) => {
    const { explanation } = assess(december, { ...family, locale: 'en' }).rule(
      id,
    )!;
    const [sentence] = new Intl.Segmenter('en', {
      granularity: 'sentence',
    }).segment(explanation);
    return sentence.segment.trim();
  };
  const on = (
    route: ImmigrationEpisode['route'],
    from: string,
    extra: Partial<ImmigrationEpisode> = {},
    person_: Partial<PersonTimeline> = {},
  ) => ({ timeline: person([ep(route, from, '2032-08-31', extra)], person_) });
  const worker = on('SKILLED_WORKER', '2024-09-01', engineer);
  const longer = person([
    ep('STUDENT', '2017-09-01', '2024-08-31'),
    ep('SKILLED_WORKER', '2024-09-01', '2032-08-31', {
      ...engineer,
      salary: 30000,
    }),
  ]);
  for (const [family, id, text] of [
    [
      { timeline: { ...worker.timeline, lifeInTheUk: undefined } },
      'CL-KOL',
      'Assessed for the projected application on 2029-08-04: You haven’t indicated whether you passed the Life in the UK test.',
    ],
    [
      {
        timeline: person([
          ep('STUDENT', '2024-09-01', '2027-08-31'),
          ep('GLOBAL_TALENT', '2027-09-01', '2032-08-31', prize),
        ]),
      },
      'CL-GT-RESIDENCE',
      'The Global Talent permission you recorded starts on 2027-09-01; assessed as of that day: 3-year qualifying period under GT 11.1(c); continuous qualifying permission (GT 11.3) since 2027-09-01: expected to complete 3 years on 2030-09-01; the earliest projected application date for the residence requirement is 2030-08-04 under CR 1.1.',
    ],
    [
      {
        timeline: on('SKILLED_WORKER', '2024-09-01', partnerOf).timeline,
        principal: longer,
      },
      'CL-SW-PARTNER-5Y',
      'The principal applicant can apply for settlement under Long Residence from 2027-08-04; settling on that route is not being granted settlement as a Skilled Worker at the same time as the partner (SW 39.1(a)).',
    ],
    [
      on('OTHER', '2024-09-01'),
      'CL-SCOPE',
      'The permission given is “Other”: whether it leads to settlement depends on the kind, which this tool cannot tell.',
    ],
    [
      on('VISIT', '2026-09-01'),
      'CL-SCOPE',
      'Visit permission does not lead to settlement, and time on it does not count towards Long Residence either, which breaks off the time before (LR 11.1(a)).',
    ],
  ] as const)
    expect(first(family, id)).toBe(text);
});
