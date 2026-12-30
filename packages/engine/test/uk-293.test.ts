import { describe, expect, test } from 'vitest';
import { adaptUkResult } from '../src';
import { addDays } from '../src/dates';
import { evaluate } from '../src/evaluate';
import type { ImmigrationEpisode, PersonTimeline } from '../src/types';
import {
  a2,
  assess,
  b1,
  childOf,
  december,
  engineer,
  ep,
  expectHolds,
  june,
  onDay,
  partnerOf,
  person,
  prize,
  tenYears,
} from './uk-people';
import type { Family } from './uk-people';

// Task 293.

describe('what the principal still needs, as a field (§24)', () => {
  const minor = { dateOfBirth: '2015-01-01' };
  const spouse = {
    relationships: [
      {
        type: 'PARTNER' as const,
        otherPartyStatus: 'BRITISH_CITIZEN' as const,
      },
    ],
  };
  const [none, short] = [{ lifeInTheUk: undefined }, { ...b1 }];
  const needs = ({ locale, ...family }: Family, id: string) =>
    adaptUkResult(evaluate({ ...family, locale, simulationDate: december }))
      .columns.flatMap(({ pathways }) => pathways)
      .flatMap(({ checks }) => checks)
      .find((check) => check.id === id)!;
  const english = {
    id: 'CL-ENGLISH',
    title: '定居英语要求',
    status: 'FAIL',
  };
  const koll = {
    id: 'CL-KOL',
    title: '通过 Life in the UK 考试',
    status: 'UNKNOWN',
  };
  const families = {
    'CL-SW-PARTNER-5Y': [
      person([ep('SKILLED_WORKER', '2023-07-01', '2028-12-31', partnerOf)]),
      person([ep('SKILLED_WORKER', '2023-07-01', '2028-12-31', engineer)]),
    ],
    'CL-SW-CHILD': [
      person(
        [ep('SKILLED_WORKER', '2023-07-01', '2028-12-31', childOf)],
        minor,
      ),
      person([ep('SKILLED_WORKER', '2023-07-01', '2028-12-31', engineer)]),
    ],
    'CL-GT-DEPENDANT': [
      person([ep('GLOBAL_TALENT', '2024-06-01', '2029-05-31', childOf)], minor),
      person([ep('GLOBAL_TALENT', '2024-06-01', '2029-05-31', prize)]),
    ],
    'CL-FAMILY-CHILD': [
      person(
        [ep('FAMILY_PARTNER_OR_PARENT', '2018-07-01', '2028-12-31', childOf)],
        minor,
      ),
      person(
        [ep('FAMILY_PARTNER_OR_PARENT', '2018-07-01', '2028-12-31', tenYears)],
        spouse,
      ),
    ],
    'CL-HKBNO-DEPENDANT': [
      person([ep('HONG_KONG_BNO', '2023-07-01', '2028-12-31', childOf)], minor),
      person([ep('HONG_KONG_BNO', '2023-07-01', '2028-12-31')]),
    ],
  } as const;

  test.each(Object.entries(families))('%s', (id, [timeline, principal]) => {
    const given = (over: object) =>
      needs({ timeline, principal: { ...principal, ...over } }, id);
    expect(given({})).not.toHaveProperty('principalNeeds');
    const open = given(none);
    expect(open).toMatchObject({ status: 'UNKNOWN', principalNeeds: [koll] });
    expect(open.explanation).toMatch(
      /前提是主申请人(当日)?的「通过 Life in the UK 考试」得到满足或确认/,
    );
  });

  test('a level known to be too low is told apart from an answer not given', () => {
    const [timeline, principal] = families['CL-SW-PARTNER-5Y'];
    const both = { ...principal, ...short, ...none };
    expect(
      needs({ timeline, principal: both }, 'CL-SW-PARTNER-5Y').principalNeeds,
    ).toEqual([english, koll]);
    expect(
      needs(
        { timeline, principal: both, locale: 'en' },
        'CL-SW-PARTNER-5Y',
      ).principalNeeds?.map(({ title }) => title),
    ).toEqual([
      'Settlement English requirement',
      'Pass the Life in the UK test',
    ]);
    // The same once they are taken as settled first, on that day.
    const later = {
      timeline: person([
        ep('SKILLED_WORKER', '2024-03-01', '2029-12-31', partnerOf),
      ]),
      principal: both,
    };
    const then = onDay('2029-02-01', december, later).rule('CL-SW-PARTNER-5Y')!;
    expect(then.explanation).toContain('先定居计算');
    expect(then.principalNeeds).toEqual([english, koll]);
  });

  test('also while the dependant is abroad, where the check is on that', () => {
    const [timeline, principal] = families['CL-SW-CHILD'];
    const away = {
      ...timeline,
      absences: [{ from: '2026-12-01', to: '2027-02-01' }],
    };
    const check = needs(
      { timeline: away, principal: { ...principal, ...short } },
      'CL-SW-CHILD',
    );
    expect(check.explanation).toContain('在英国境外');
    expect(check.principalNeeds).toEqual([english]);
  });
});

// SW 21.2(f)–(g), GT 11.3(f), (h) and SRC-861 p54 (contracts §4).
describe('earlier Tier 1 or overseas business representative permission', () => {
  const older = ['TIER_1', 'OVERSEAS_BUSINESS_REPRESENTATIVE'] as const;
  const spouse = {
    relationships: [
      {
        type: 'PARTNER' as const,
        otherPartyStatus: 'BRITISH_CITIZEN' as const,
      },
    ],
  };
  const now = {
    SKILLED_WORKER: engineer,
    GLOBAL_TALENT: { globalTalentEndorsement: 'RESEARCH_BODY' },
    HONG_KONG_BNO: {},
    INNOVATOR_FOUNDER: {},
    UK_ANCESTRY: {},
    CORE_PROTECTION: {},
    FAMILY_PARTNER_OR_PARENT: { familyPermission: 'PARTNER_FIVE_YEAR' },
  } as const;
  type Current = keyof typeof now;
  /** `route` from 2024-12-01, with `earlier` for the time before it. */
  const held = (
    route: Current,
    earlier: ImmigrationEpisode['route'] | undefined,
    extra: Partial<ImmigrationEpisode> = {},
  ) =>
    assess(december, {
      timeline: person(
        [
          ...(earlier ? [ep(earlier, '2022-05-01', '2024-11-30', extra)] : []),
          ep(route, '2024-12-01', '2030-11-30', now[route]),
        ],
        route === 'FAMILY_PARTNER_OR_PARENT' ? spouse : {},
      ),
    });

  test.each([
    ['SKILLED_WORKER', '2027-04-03'],
    ['HONG_KONG_BNO', '2027-04-03'],
    // 3 years: complete on the day asked.
    ['GLOBAL_TALENT', december],
  ] as const)('%s counts them', (route, date) => {
    const counted = held(route, 'INNOVATOR_FOUNDER').earliestDate;
    expect(counted).toBe(date);
    for (const earlier of older) {
      expect(held(route, earlier).earliestDate).toBe(date);
      // "not as a dependant", which HK 62.1(b) does not say.
      const asDependant = held(route, earlier, partnerOf).earliestDate;
      expect(asDependant === date).toBe(route === 'HONG_KONG_BNO');
    }
  });

  test.each([
    'INNOVATOR_FOUNDER',
    'UK_ANCESTRY',
    'CORE_PROTECTION',
    'FAMILY_PARTNER_OR_PARENT',
  ] as const)('%s counts its own permission only', (route) => {
    const alone = held(route, undefined).earliestDate;
    expect(alone! > december).toBe(true);
    for (const earlier of older)
      expect(held(route, earlier).earliestDate).toBe(alone);
  });

  test('Long Residence counts them as lawful residence', () => {
    for (const route of older)
      expect(
        assess(december, {
          timeline: person([
            ep('STUDENT', '2017-05-01', '2022-04-30'),
            ep(route, '2022-05-01', '2024-11-30'),
            ep('UK_ANCESTRY', '2024-12-01', '2029-11-30'),
          ]),
        }),
      ).toMatchObject({ earliestDate: '2027-04-03', pathwayYears: 10 });
  });

  test('an earlier answer of "Other" is still not counted, and says what to choose', () => {
    for (const [route, id] of [
      ['SKILLED_WORKER', 'CL-SW-RESIDENCE-5Y'],
      ['GLOBAL_TALENT', 'CL-GT-RESIDENCE'],
      ['HONG_KONG_BNO', 'CL-HKBNO-RESIDENCE-5Y'],
    ] as const) {
      const other = held(route, 'OTHER');
      expect(other.earliestDate).toBe(held(route, undefined).earliestDate);
      const advice = (law: typeof other) =>
        law.rule(id)!.assumptions!.filter((text) => text.includes('改选'));
      expect(advice(other)).toHaveLength(1);
      // Nothing to choose as a dependant, except where any role counts.
      expect(advice(held(route, 'OTHER', partnerOf))).toHaveLength(
        route === 'HONG_KONG_BNO' ? 1 : 0,
      );
      expect(advice(held(route, older[0]))).toEqual([]);
    }
  });

  test('a current holder is on a route this tool does not cover yet', () => {
    for (const route of older) {
      const timeline = person([ep(route, '2023-07-01', '2028-06-30')]);
      const law = assess(december, { timeline });
      expect(law.outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(law.rule('CL-SCOPE')).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          route === 'TIER_1'
            ? /^当前持 Tier 1（企业家、投资者、普通类）许可。.*本工具还没有收录这条路线自己的定居条件/
            : /^当前持海外企业代表许可。.*本工具还没有收录这条路线自己的定居条件/,
        ),
      });
      const reform = evaluate({ timeline, simulationDate: december }).byRuleSet[
        'earned-settlement-2026-11'
      ]!;
      const group = reform.rules.find((r) => r.id === 'ES-ROUTE-GROUP')!;
      expect(group).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-747'],
      });
      // SRC-001 p27 names one of the three kinds of Tier 1.
      expect(group.explanation.includes('Tier 1 (Investor)')).toBe(
        route === 'TIER_1',
      );
      expect(group.sources.some(({ locator }) => locator === 'p27')).toBe(
        route === 'TIER_1',
      );
    }
  });

  test('under the reform it is open whether the time counts (PD-747)', () => {
    const reform = (...episodes: ImmigrationEpisode[]) => {
      const law = evaluate({
        timeline: person(episodes),
        simulationDate: december,
      }).byRuleSet['earned-settlement-2026-11']!;
      return {
        ...law,
        residence: law.rules.find((r) => r.id === 'ES-RESIDENCE')!,
      };
    };
    const worker = ep('SKILLED_WORKER', '2024-12-01', '2030-11-30', engineer);
    const alone = reform(worker);
    expect(alone.residence.status).toBe('FAIL');
    expect(alone.earliestDate).toBe('2029-12-01');
    for (const route of older) {
      const law = reform(ep(route, '2022-05-01', '2024-11-30'), worker);
      expect(law.residence).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-747'],
      });
      expect(law.residence.explanation).toContain('自 2024-12-01 起算');
      expect(law.earliestDate).toBeUndefined();
      expect(law.pathwayCompletionDate).toBe(alone.earliestDate);
    }
    // Work time cannot be combined with private life in any case (p25).
    const privateLife = reform(
      ep('TIER_1', '2022-05-01', '2024-11-30'),
      ep('FAMILY_AND_PRIVATE_LIFE', '2024-12-01', '2030-11-30'),
    );
    expect(privateLife.residence.status).not.toBe('UNKNOWN');
    expect(privateLife.residence.explanation).toContain('属不同类型');
  });
});

describe('a date where only the English falls short (§23)', () => {
  const minor = { dateOfBirth: '2015-01-01' };
  /** 65 on 2029-09-01. */
  const nearly65 = { dateOfBirth: '1964-09-01' };
  const spouse = {
    relationships: [
      {
        type: 'PARTNER' as const,
        otherPartyStatus: 'BRITISH_CITIZEN' as const,
      },
    ],
  };
  const five = { familyPermission: 'PARTNER_FIVE_YEAR' } as const;
  const until = '2030-12-31';
  const mains = {
    'Skilled Worker': [
      ep('SKILLED_WORKER', '2023-07-01', until, engineer),
      '2028-06-03',
    ],
    'Global Talent': [
      ep('GLOBAL_TALENT', '2025-06-01', until, prize),
      '2028-05-04',
    ],
    'Hong Kong BN(O)': [ep('HONG_KONG_BNO', '2023-07-01', until), '2028-06-03'],
    'UK Ancestry': [ep('UK_ANCESTRY', '2023-07-01', until), '2028-06-03'],
    'family, 5 years': [
      ep('FAMILY_PARTNER_OR_PARENT', '2023-07-01', until, five),
      '2028-07-01',
    ],
    'family, 10 years': [
      ep('FAMILY_PARTNER_OR_PARENT', '2018-07-01', until, tenYears),
      '2028-06-03',
    ],
    'Private Life': [
      ep('FAMILY_AND_PRIVATE_LIFE', '2023-07-01', until, {
        privateLifeRoute: 'YOUNG_ADULT',
      }),
      '2028-06-03',
    ],
  } as const;
  const law = (day: string, episode: ImmigrationEpisode, extra: object) =>
    assess(day, {
      timeline: person([episode], {
        ...(episode.route === 'FAMILY_PARTNER_OR_PARENT' && spouse),
        ...extra,
      }),
    });

  test.each(Object.entries(mains))(
    '%s: the day all else is met, before and after B2 applies',
    (route, [episode, date]) => {
      const level = route === 'Hong Kong BN(O)' ? 'B1' : 'B2';
      for (const day of [december, june]) {
        expect(law(day, episode, {}).earliestDate).toBe(date);
        const short = law(day, episode, a2);
        expect(short).toMatchObject({
          outcome: 'LIKELY_NOT_ELIGIBLE',
          earliestDate: date,
          summary: expect.stringContaining(`达到 ${level} 的话`),
        });
        // That day, nothing else is known to be missing.
        const then = onDay(date, day, { timeline: person([episode], a2) });
        const failed = (rules: typeof then.rules) =>
          rules.filter(
            ({ id, status }) =>
              status === 'FAIL' && short.decidedBy!.includes(id),
          );
        expect(failed(short.rules).map(({ id }) => id)).toContain('CL-ENGLISH');
        expect(
          failed(then.rules).filter(
            ({ id }) => id !== 'CL-ENGLISH' && !id.startsWith('CL-FAMILY-'),
          ),
        ).toEqual([]);
        // The same day at B1 whichever side of 2027-03-26 it is asked on.
        expect(law(day, episode, b1).earliestDate).toBe(date);
      }
    },
  );

  test('no date where, but for the English, they could apply today', () => {
    const [episode] = mains['Global Talent'];
    const done = { ...episode, validFrom: '2021-01-31' };
    expect(law(december, done, a2)).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      summary: '达到 B1 的话，全球人才现在就可以递交。',
    });
    expect(law(december, done, a2).earliestDate).toBeUndefined();
    // Nor a later one on another route: Long Residence is complete already.
    const both = assess(december, {
      timeline: person(
        [ep('STUDENT', '2015-01-01', '2023-06-30'), mains['Skilled Worker'][0]],
        a2,
      ),
    });
    expect(both.earliestDate).toBeUndefined();
    expect(both.summary).toBe('达到 B1 的话，长居现在就可以递交。');
    // Nor where enough English would leave only something else to be answered.
    const unanswered = (english: object) =>
      assess(december, {
        timeline: person(
          [
            ep('STUDENT', '2019-01-01', '2023-05-31'),
            ep('GLOBAL_TALENT', '2023-06-01', until),
          ],
          english,
        ),
      });
    expect(unanswered({})).toMatchObject({
      outcome: 'INSUFFICIENT_INFORMATION',
    });
    expect(unanswered(a2).earliestDate).toBeUndefined();
  });

  test('a route that asks for no English comes before an earlier one that falls short', () => {
    for (const [route, from, date] of [
      ['INNOVATOR_FOUNDER', '2025-06-01', '2028-05-04'],
      ['CORE_PROTECTION', '2023-07-01', '2028-07-01'],
    ] as const)
      for (const day of [december, june])
        for (const english of [a2, b1]) {
          const { earliestDate, summary } = assess(day, {
            timeline: person(
              [
                ep('STUDENT', '2017-07-01', addDays(from, -1)),
                ep(route, from, until),
              ],
              english,
            ),
          });
          expect(earliestDate).toBe(date);
          expect(summary).toContain(
            '达到 B2 的话，长居 2027-06-03 就可以递交。',
          );
          expect(summary).toContain('没有英语要求，所以这里按它算');
        }
  });

  test('near 65: the earlier day, with the exemption in the summary, but on Hong Kong BN(O)', () => {
    for (const route of [
      'Global Talent',
      'UK Ancestry',
      'Private Life',
    ] as const) {
      const [episode, date] = mains[route];
      for (const day of [december, june]) {
        const { earliestDate, summary } = law(day, episode, {
          ...a2,
          ...nearly65,
        });
        expect(earliestDate).toBe(date);
        expect(summary).toContain(
          '等到 2029-09-01 再递交的话，你已满 65 岁，免英语和 Life in the UK',
        );
      }
    }
    const bno = law(december, mains['Hong Kong BN(O)'][0], {
      ...a2,
      ...nearly65,
    });
    expect(bno.earliestDate).toBe('2029-09-01');
    expect(bno.summary).toContain('达到 B1 的话，BN(O) 2028-06-03 就可以递交');
  });

  test('on Hong Kong BN(O), a later day that takes only B1 is still named', () => {
    const { earliestDate, summary } = assess(december, {
      timeline: person(
        [
          ep('STUDENT', '2017-07-01', '2023-06-30'),
          mains['Hong Kong BN(O)'][0],
        ],
        a2,
      ),
    });
    expect(earliestDate).toBe('2027-06-03');
    expect(summary).toContain(
      '达到 B2 的话，长居 2027-06-03 就可以递交；只到 B1 的话，BN(O) 2028-06-03 起可以递交。',
    );
    expect(summary).toContain('内政部预计');
  });

  const dependants = [
    ['CL-SW-PARTNER-5Y', 'Skilled Worker', partnerOf, '2028-06-03'],
    ['CL-SW-CHILD', 'Skilled Worker', childOf, '2028-06-03'],
    ['CL-GT-DEPENDANT', 'Global Talent', partnerOf, '2030-05-04'],
    ['CL-GT-DEPENDANT', 'Global Talent', childOf, '2028-05-04'],
    ['CL-HKBNO-DEPENDANT', 'Hong Kong BN(O)', childOf, '2028-06-03'],
    ['CL-FAMILY-CHILD', 'family, 5 years', childOf, '2028-07-01'],
  ] as const;
  const familyOf = (
    route: keyof typeof mains,
    kind: typeof partnerOf | typeof childOf,
    principal: object,
    own: object = {},
  ) => {
    const [{ validFrom, ...episode }] = mains[route];
    return {
      timeline: person(
        [ep(episode.route, validFrom, until, kind)],
        kind === childOf ? minor : own,
      ),
      principal: person([{ ...episode, validFrom }], {
        ...(episode.route === 'FAMILY_PARTNER_OR_PARENT' && spouse),
        ...principal,
      }),
    };
  };

  test.each(dependants)(
    '%s (%s): the day with the principal, whose English is its premise',
    (id, route, kind, date) => {
      const level = route === 'Hong Kong BN(O)' ? 'B1' : 'B2';
      for (const day of [december, june]) {
        const result = assess(day, familyOf(route, kind, a2));
        expect(result.earliestDate).toBe(date);
        expect(result.decidedBy).toContain(id);
        expect(result.rule(id)!.principalNeeds).toContainEqual(
          expect.objectContaining({ id: 'CL-ENGLISH', status: 'FAIL' }),
        );
        expect(result.rule(id)!.explanation).toContain('「定居英语要求」');
        expect(result.summary).toContain(
          `主申请人达到 ${level} 的话，你 ${date} 就可以递交`,
        );
        if (kind === childOf) continue;
        // The partner's own English, alone and with the principal's.
        const own = assess(day, familyOf(route, kind, {}, a2));
        expect(own.earliestDate).toBe(date);
        expect(own.rule('CL-ENGLISH')!.status).toBe('FAIL');
        const both = assess(day, familyOf(route, kind, a2, a2));
        expect(both.earliestDate).toBe(date);
        expect(both.summary).toContain(
          `主申请人达到 B2、你达到 B2 的话，你 ${date} 就可以递交`,
        );
      }
    },
  );

  test('their own route is kept where it comes on the same day', () => {
    const { earliestDate, decidedBy } = assess(
      december,
      familyOf('family, 10 years', childOf, a2),
    );
    expect(earliestDate).toBe('2028-06-03');
    expect(decidedBy).toContain('CL-LR-RESIDENCE-10Y');
  });

  test('a principal who could apply today but for the English does not hold back a later day', () => {
    const family = (principal: object, kind: object, own: object = {}) => ({
      timeline: person([ep('GLOBAL_TALENT', '2023-07-01', until, kind)], own),
      principal: person(
        [ep('GLOBAL_TALENT', '2021-01-31', until, prize)],
        principal,
      ),
    });
    for (const day of [december, june]) {
      const partner = assess(day, family(a2, partnerOf));
      expect(partner.earliestDate).toBe('2028-06-03');
      expect(partner.rule('CL-GT-DEPENDANT')!.principalNeeds).toEqual([
        { id: 'CL-ENGLISH', title: '定居英语要求', status: 'FAIL' },
      ]);
      expect(partner.summary).toBe(
        '主申请人达到 B2 的话，你 2028-06-03 就可以递交。',
      );
      // Also where they wait for 65 themselves.
      const waits = assess(day, family({ ...a2, ...nearly65 }, partnerOf));
      expect(waits.earliestDate).toBe('2028-06-03');
      expect(waits.summary).toContain(
        '主申请人等到 2029-09-01 再递交的话，已满 65 岁，免英语和 Life in the UK。',
      );
      // A child could apply today with them, which is no date either.
      const child = assess(day, family(a2, childOf, minor));
      expect(child.earliestDate).toBe('2033-06-03');
      expect(child.summary).toContain('的话，你现在就可以递交。');
    }
  });

  test('on Hong Kong BN(O) the relatives of a principal keep their day', () => {
    const relative = {
      role: 'DEPENDANT',
      dependantOf: 'RELATIVE',
    } as const;
    const family = (kind: object, own: object, principal: PersonTimeline) =>
      assess(december, {
        timeline: person([ep('HONG_KONG_BNO', '2023-07-01', until, kind)], own),
        principal,
      });
    // The five years are complete, and the principal waits until 65.
    const done = (extra: object) =>
      person([ep('HONG_KONG_BNO', '2021-01-31', until)], { ...a2, ...extra });
    expect(family(relative, {}, done(nearly65)).earliestDate).toBe(
      '2029-09-01',
    );
    expect(family(relative, {}, done({})).earliestDate).toBe('2028-06-03');
    // Long Residence comes first for the principal, at B2: with a child it is
    // the later BN(O) day that counts, at B1.
    const child = family(
      childOf,
      minor,
      person(
        [
          ep('STUDENT', '2017-07-01', '2023-06-30'),
          ep('HONG_KONG_BNO', '2023-07-01', until),
        ],
        a2,
      ),
    );
    expect(child.earliestDate).toBe('2028-06-03');
    expect(child.rule('CL-HKBNO-DEPENDANT')!.principalNeeds).toEqual([
      { id: 'CL-ENGLISH', title: '定居英语要求', status: 'FAIL' },
    ]);
    expect(child.summary).toContain(
      '主申请人达到 B1 的话，你 2028-06-03 就可以递交',
    );
  });

  test('the exception after 15 years waits like the exemption at 65', () => {
    // The principal is 65 on 2036-09-01; the partner has 15 years by then.
    const partner = {
      timeline: person(
        [
          ep('STUDENT', '2021-01-01', '2023-06-30'),
          ep('SKILLED_WORKER', '2023-07-01', until, partnerOf),
        ],
        a2,
      ),
      principal: person([mains['Skilled Worker'][0]], {
        ...a2,
        dateOfBirth: '1971-09-01',
      }),
    };
    const { earliestDate, summary } = assess(december, partner);
    expect(earliestDate).toBe('2028-06-03');
    expect(summary).toContain('主申请人达到 B2、你达到 B2 的话');
    expect(summary).toContain('你在英国已满 15 年');
  });
});

// SW 23A.3 (contracts §22), as CL-SW-SALARY does for SW 24.3.
describe('the five years complete, but for today’s pay', () => {
  const job = (from: string, to: string, salary: number, socCode = '2136') =>
    ep('SKILLED_WORKER', from, to, { socCode, salary });
  /** Five years on 2027-06-15, with a raise inside the 28 days after. */
  const raised = (salary: number, locale?: 'en') =>
    assess(june, {
      timeline: person([
        job('2022-06-15', '2027-06-30', salary),
        job('2027-07-01', '2030-08-31', 60000),
      ]),
      locale,
    });
  const text = (law: ReturnType<typeof assess>) =>
    law.rule('CL-SW-FIVE-YEAR')!.explanation;

  test('the check on the later day says what today lacks, with the amounts', () => {
    const law = raised(45000);
    expect(law).toMatchObject({ earliestDate: '2027-07-01', pathwayYears: 5 });
    expect(law.rule('CL-SW-FIVE-YEAR')!.status).toBe('PASS');
    expect(text(law)).toMatch(
      /^按预计申请日 2027-07-01：.*年薪 £60,000，达到一般薪资门槛 £50,271.*2027-06-01 还没有满足或确认：.*年薪 £45,000，低于一般薪资门槛 £50,271，going rate（Table 2）£34,500。$/,
    );
    // Both short: which of the two is said.
    expect(text(raised(30000))).toMatch(
      /还没有满足或确认：.*年薪 £30,000，低于一般薪资门槛 £50,271，低于 going rate（Table 2）£34,500。$/,
    );
    expect(text(raised(30000, 'en'))).toMatch(
      /Not yet met or confirmed on 2027-06-01: .*salary of £30,000 is below the general salary of £50,271, below the going rate \(Table 2\) £34,500\.$/,
    );
  });

  test('nothing is added where it is the time that is short', () => {
    // Asked before the first day to apply, 2027-05-18.
    const law = assess('2027-05-01', {
      timeline: person([job('2022-06-15', '2030-08-31', 60000)]),
    });
    expect(law.earliestDate).toBe('2027-05-18');
    expect(text(law)).toContain('按预计申请日 2027-05-18');
    expect(text(law)).not.toContain('还没有满足');
    // Nor where today's pay is enough.
    expect(text(raised(60000))).not.toContain('还没有满足');
  });
});

// Contracts §24. A date is worked out with the permissions recorded for later,
// as an assessment on that day finds it.
describe('a gap or another route in the permissions recorded for later', () => {
  const b2 = { english: { cefrLevel: 'B2' } } as const;

  test('Long Residence needs twelve months on the route held on that day', () => {
    // Ten years on 2029-04-08; on Innovator Founder from 2029-01-28.
    const family = (next: ImmigrationEpisode[], locale?: 'en') => ({
      timeline: person([
        ep('STUDENT', '2019-04-08', '2025-12-31'),
        ep('SKILLED_WORKER', '2026-01-01', '2029-01-27', engineer),
        ...next,
      ]),
      locale,
    });
    const text = (law: ReturnType<typeof assess>) =>
      law.rule('CL-LR-RESIDENCE-10Y')!;
    const moved = family([ep('INNOVATOR_FOUNDER', '2029-01-28', '2032-01-27')]);
    const law = assess(june, moved);
    expect(law.earliestDate).toBe('2030-01-28');
    expect(text(law).explanation).toContain('最早于 2030-01-28 满足');
    expect(text(law).assumptions).toContainEqual(
      '只看 10 年的话 2029-03-11 就可以申请，但登记的许可自 2029-01-28 起是创新创始人，须在那条路线满 12 个月，即 2030-01-28 起才可申请（LR 11.3）。',
    );
    expectHolds(june, moved);
    expect(
      text(assess(june, { ...moved, locale: 'en' })).assumptions,
    ).toContainEqual(
      'On the 10 years alone an application could be made from 2029-03-11, but the recorded permission is on Innovator Founder from 2029-01-28, and 12 months on that route are needed: applications from 2030-01-28 (LR 11.3).',
    );
    // A second change before the twelve months are over: the last one counts.
    const twice = family([
      ep('INNOVATOR_FOUNDER', '2029-01-28', '2029-10-31'),
      ep('GRADUATE', '2029-11-01', '2031-10-31'),
    ]);
    expect(assess(june, twice).earliestDate).toBe('2030-11-01');
    expect(text(assess(june, twice)).assumptions!.join('')).toContain(
      '登记的许可自 2029-11-01 起是毕业生',
    );
    expectHolds(june, twice);
    // The same route again, or a change long enough before, puts nothing off.
    for (const next of [
      [ep('SKILLED_WORKER', '2029-01-28', '2032-01-27', engineer)],
      [
        ep('SKILLED_WORKER', '2029-01-28', '2029-06-30', engineer),
        ep('GRADUATE', '2029-07-01', '2031-06-30'),
      ],
    ]) {
      const same = assess(june, family(next));
      expect(same.earliestDate).toBe('2029-03-11');
      expect(text(same).assumptions!.join('')).not.toContain('只看 10 年的话');
    }
    const early = assess(june, {
      timeline: person([
        ep('STUDENT', '2019-04-08', '2025-12-31'),
        ep('SKILLED_WORKER', '2026-01-01', '2027-08-31', engineer),
        ep('SCALE_UP', '2027-09-01', '2030-08-31'),
      ]),
    });
    expect(early.earliestDate).toBe('2029-03-11');
    // Twelve months on the route held today is said once, as before.
    const today = assess(december, {
      timeline: person([
        ep('STUDENT', '2017-04-08', '2026-08-31'),
        ep('SKILLED_WORKER', '2026-09-01', '2029-08-31', engineer),
      ]),
    });
    expect(today.earliestDate).toBe('2027-09-01');
    const notes = text(today).assumptions!.join('');
    expect(notes).toContain('即 2027-09-01 起才可申请（LR 11.3–11.4）');
    expect(notes).not.toContain('只看 10 年的话');
    expect(text(early).assumptions!.join('')).not.toContain('只看 10 年的话');
  });

  test('protection starts again after a gap, and ends with another route', () => {
    const refugee = (next: ImmigrationEpisode[], extra: object = {}) => ({
      timeline: person(
        [ep('CORE_PROTECTION', '2025-01-01', '2027-12-31'), ...next],
        { ...b2, ...extra },
      ),
    });
    const text = (law: ReturnType<typeof assess>) =>
      law.rule('CL-PROTECTION-RESIDENCE-5Y')!.explanation;
    const renewed = refugee([ep('SAFE_AND_LEGAL', '2028-01-01', '2030-12-31')]);
    expect(assess(june, renewed).earliestDate).toBe('2030-01-01');
    expect(text(assess(june, renewed))).toContain('；2030-01-01 满 5 年');
    const gap = refugee([ep('CORE_PROTECTION', '2028-03-01', '2030-12-31')]);
    expect(assess(june, gap).earliestDate).toBe('2033-03-01');
    expect(text(assess(june, gap))).toBe(
      '自 2025-01-01 起在英国连续持 refugee status 或 humanitarian protection，截至 2027-06-01 满 2 年；登记的许可在 2030-01-01 满 5 年以前有空档或转到别的路线，从 2028-03-01 重新起算，2033-03-01 满 5 年（STP 3.1）。',
    );
    expectHolds(june, gap);
    // STP 1.2(c): in the UK on that day.
    expect(
      assess(
        june,
        refugee([ep('CORE_PROTECTION', '2028-03-01', '2030-12-31')], {
          absences: [{ from: '2033-02-01', to: '2033-04-10' }],
        }),
      ).earliestDate,
    ).toBe('2033-04-10');
    const visitor = assess(
      june,
      refugee([ep('VISIT', '2028-01-01', '2028-06-30')]),
    );
    expect(visitor.earliestDate).toBeUndefined();
    expect(text(visitor)).toContain('转到别的路线，连续期间会中断（STP 3.1）');
    // On another route on 2030-01-01, and back on protection later.
    const back = refugee([
      ep('UKRAINE_SCHEME', '2028-01-01', '2030-12-31'),
      ep('SAFE_AND_LEGAL', '2031-01-01', '2033-12-31'),
    ]);
    expect(assess(june, back).earliestDate).toBe('2036-01-01');
    expectHolds(june, back);
    // Not renewed yet, and none recorded: taken as renewed, as elsewhere.
    expect(assess(june, refugee([])).earliestDate).toBe('2030-01-01');
  });

  test('the fifteen years of the English exception start again after a gap', () => {
    // Fifteen years on 2029-07-01, by an unbroken run only.
    const partner = (from: string) => ({
      timeline: person(
        [
          ep('STUDENT', '2014-07-01', '2024-06-30'),
          ep('HONG_KONG_BNO', '2024-07-01', '2028-06-30', partnerOf),
          ep('HONG_KONG_BNO', from, '2033-06-30', partnerOf),
        ],
        a2,
      ),
      principal: person([ep('HONG_KONG_BNO', '2024-07-01', '2033-06-30')]),
    });
    const unbroken = assess(june, partner('2028-07-01'));
    expect(unbroken.earliestDate).toBe('2029-07-01');
    expect(unbroken.rule('CL-ENGLISH')!.status).toBe('UNKNOWN');
    // Both start again: no fifteen years in sight, and Long Residence, short of
    // English today, leaves no later date (§23).
    const gap = assess(june, partner('2028-09-01'));
    expect(gap.earliestDate).toBeUndefined();
    expect(gap.rule('CL-ENGLISH')!.status).toBe('FAIL');
    expect(gap.summary).toContain('只到 B1 的话，BN(O) 2033-08-04 起可以递交');
    expect(gap.summary).not.toContain('15 年');
    // Counted anew from the gap, they can come within reach where the
    // principal waits until 65, on 2036-09-01.
    const waiting = (from: string) =>
      assess(december, {
        timeline: person(
          [
            ep('HONG_KONG_BNO', '2023-07-01', '2027-12-31', partnerOf),
            ep('HONG_KONG_BNO', from, '2031-12-31', partnerOf),
          ],
          a2,
        ),
        principal: person([ep('HONG_KONG_BNO', '2023-07-01', '2031-12-31')], {
          ...a2,
          dateOfBirth: '1971-09-01',
        }),
      }).earliestDate;
    expect(waiting('2028-01-01')).toBe('2038-07-01');
    expect(waiting('2028-03-01')).toBe('2043-03-01');
  });
});

// Contracts §23: a date first, then what cannot be dated.
describe('a route without a day does not hide the date of another', () => {
  const nurse = (from: string, to: string, salary: number) =>
    ep('SKILLED_WORKER', from, to, { socCode: '3211', salary });

  test('nor one that is known to fail on its day (as the App reported)', () => {
    const worker = (second: number, extra: object = {}) => ({
      timeline: person(
        [
          nurse('2023-10-08', '2026-10-07', 30000),
          nurse('2026-10-08', '2031-10-07', second),
          nurse('2031-10-08', '2034-10-07', 30000),
        ],
        { dateOfBirth: '1995-09-24', ...extra },
      ),
    });
    const day = '2027-03-26';
    // The ten years on Skilled Worker fail on their day for the salary, which
    // today is only open.
    const law = assess(day, worker(30000));
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2033-09-10',
      decidedBy: ['CL-ENGLISH', 'CL-KOL', 'CL-LR-RESIDENCE-10Y'],
    });
    expect(law.rule('CL-SW-SALARY')).toMatchObject({
      status: 'FAIL',
      explanation:
        '按技术工作者（10 年）最早的申请日 2033-09-10 判断：年薪 £30,000，低于 SW 24.3 的一般薪资门槛（row C: £31,300）。',
    });
    expect(assess(day, worker(50000)).earliestDate).toBe('2033-09-10');
    expect(onDay('2033-09-10', day, worker(30000)).outcome).toBe(
      'LIKELY_ELIGIBLE',
    );
    // With English that falls short, the same day (§23, rule 4).
    expect(assess(day, worker(30000, a2))).toMatchObject({
      earliestDate: '2033-09-10',
      summary:
        '达到 B2 的话，长居 2033-09-10 就可以递交。按技术工作者（5 年）定居，条件不满足，原因见「Skilled Worker 5 年定居的依据与薪资（HC 791）」一项。',
    });
  });

  test('the five years as well, under the salary rules before the reform', () => {
    // Complete on 2026-12-30, on a grant that pays too little from the 29th.
    const law = assess(december, {
      timeline: person([
        ep('SKILLED_WORKER', '2022-01-27', '2026-12-28', engineer),
        ep('SKILLED_WORKER', '2026-12-29', '2031-12-28', {
          ...engineer,
          salary: 20000,
        }),
      ]),
    });
    expect(law.earliestDate).toBe('2031-12-30');
    expect(law.rule('CL-SW-SALARY')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringMatching(
        /^按技术工作者（5 年）最早的申请日 2026-12-30 判断：.*低于/,
      ),
    });
  });

  test('with Life in the UK not filled in either', () => {
    // On Skilled Worker for less than five years, and a student after that.
    const leaving = {
      timeline: person(
        [
          ep('SKILLED_WORKER', '2024-08-04', '2028-06-30', engineer),
          ep('STUDENT', '2028-07-01', '2032-06-30'),
        ],
        { lifeInTheUk: undefined },
      ),
    };
    const law = assess(december, leaving);
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2034-07-07',
      decidedBy: ['CL-ENGLISH', 'CL-KOL', 'CL-LR-RESIDENCE-10Y'],
    });
    expect(law.rule('CL-KOL')!.status).toBe('UNKNOWN');
    expect(law.assumptions.join('')).toContain(
      '预计申请日 2034-07-07 仍待满足或确认：未填写是否已通过 Life in the UK 考试',
    );
  });

  test.each([
    [
      'GLOBAL_TALENT',
      '2024-01-24',
      '按全球人才路线定居，还排不出日期，原因见「Global Talent 连续 3 年或 5 年」一项。',
      'No date can be worked out yet for settling under Global Talent; see “Global Talent: 3 or 5 continuous years” for why.',
    ],
    [
      'FAMILY_PARTNER_OR_PARENT',
      '2021-12-27',
      '按家庭伴侣或父母路线定居，还排不出日期，原因见「家庭伴侣路线的连续居留」一项。',
      'No date can be worked out yet for settling under Family Partner or Parent; see “Continuous residence on the family partner route” for why.',
    ],
    [
      'FAMILY_AND_PRIVATE_LIFE',
      '2022-01-24',
      '按家庭与私人生活路线定居，还排不出日期，原因见「Private Life 连续 5 年或 10 年」一项。',
      'No date can be worked out yet for settling under Family and Private Life; see “Private Life: 5 or 10 continuous years” for why.',
    ],
  ] as const)(
    '%s, without the answer its years turn on',
    (route, from, text, english) => {
      const holder = (start: string, locale?: 'en', extra: object = {}) =>
        assess(december, {
          timeline: person(
            [
              ep('STUDENT', '2018-01-01', addDays(start, -1)),
              ep(route, start, '2032-12-31'),
            ],
            {
              ...extra,
              relationships: [
                { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
              ],
              cashSavings: 100000,
            },
          ),
          locale,
        });
      // Complete today by the shortest period, 28 days early where that is
      // allowed (CR 1.1(b)): only that answer is missing.
      expect(holder(from).outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(holder(from).summary).toBeUndefined();
      // A day later, not by any: another route has a date.
      const later = holder(addDays(from, 1));
      expect(later).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: '2027-12-04',
        summary: text,
      });
      expect(holder(addDays(from, 1), 'en').summary).toBe(english);
      // The same date where English falls short on it.
      expect(holder(addDays(from, 1), undefined, a2)).toMatchObject({
        earliestDate: '2027-12-04',
        summary: `达到 B2 的话，长居 2027-12-04 就可以递交。${text}`,
      });
    },
  );

  test('a dependant whose principal has something to confirm', () => {
    // The principal could apply today, but for Life in the UK.
    const family = (
      from: string,
      kind: typeof partnerOf | typeof childOf,
      extra: object = {},
    ) =>
      assess(december, {
        timeline: person(
          [
            ep('STUDENT', '2018-01-01', addDays(from, -1)),
            ep('GLOBAL_TALENT', from, '2032-12-31', kind),
          ],
          { ...extra, ...(kind === childOf && { dateOfBirth: '2012-01-01' }) },
        ),
        principal: person(
          [ep('GLOBAL_TALENT', '2021-01-01', '2032-12-31', prize)],
          { lifeInTheUk: undefined },
        ),
      });
    // The partner's own five years are complete, or the child needs none: it is
    // for the principal to confirm today.
    expect(family('2022-01-24', partnerOf).outcome).toBe(
      'INSUFFICIENT_INFORMATION',
    );
    expect(family('2022-01-25', partnerOf).outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(family('2025-01-01', childOf).outcome).toBe(
      'INSUFFICIENT_INFORMATION',
    );
    // With English that falls short, what is still for the principal.
    const short = family('2022-01-24', partnerOf, a2);
    expect(short.earliestDate).toBeUndefined();
    expect(short.summary).toBe(
      '达到 B1 的话，全球人才现在就可以递交；还要确认：主申请人的「通过 Life in the UK 考试」。',
    );
    // Dated by their own 65th birthday, the check keeps its title.
    const at65 = family('2022-01-24', partnerOf, {
      ...a2,
      dateOfBirth: '1962-06-01',
    });
    expect(at65.earliestDate).toBe('2027-06-01');
    expect(at65.summary).toContain(
      '还要确认：主申请人的「通过 Life in the UK 考试」。2027-06-01 时你已满 65 岁',
    );
    expect(at65.rule('CL-GT-DEPENDANT')).toMatchObject({
      status: 'UNKNOWN',
      title: 'Global Talent dependent partner / child 随主申请人定居',
    });
    // Not complete: their own day, resting on what the principal has to confirm,
    // and before their Long Residence.
    const later = family('2022-03-01', partnerOf);
    expect(later).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2027-02-01',
    });
    expect(later.decidedBy).toContain('CL-GT-DEPENDANT');
    expect(later.rule('CL-GT-DEPENDANT')).toMatchObject({
      status: 'UNKNOWN',
      principalNeeds: [{ id: 'CL-KOL', status: 'UNKNOWN' }],
    });
    // The same day as asked while the principal’s own is still to come.
    expect(family('2025-01-01', partnerOf).earliestDate).toBe('2027-12-04');
  });

  test('dependants of a principal whose endorsement or prize was left out', () => {
    // On Global Talent since 2023-01-01: complete at the shortest.
    const family = (
      from: string,
      kind: typeof partnerOf | typeof childOf,
      principal: object = {},
      extra: object = {},
    ) =>
      assess(december, {
        timeline: person([ep('GLOBAL_TALENT', from, '2032-12-31', kind)], {
          ...(kind === childOf && { dateOfBirth: '2015-01-01' }),
          ...extra,
        }),
        principal: person(
          [ep('GLOBAL_TALENT', '2023-01-01', '2032-12-31')],
          principal,
        ),
      });
    const premise = {
      status: 'UNKNOWN',
      principalNeeds: [{ id: 'CL-GT-RESIDENCE', status: 'UNKNOWN' }],
    };
    // The partner’s own five years, or the day the child is back.
    const partner = family('2024-01-01', partnerOf);
    expect(partner.earliestDate).toBe('2028-12-04');
    expect(partner.rule('CL-GT-DEPENDANT')).toMatchObject(premise);
    const child = family(
      '2024-01-01',
      childOf,
      {},
      { absences: [{ from: '2026-12-01', to: '2027-01-10' }] },
    );
    expect(child.earliestDate).toBe('2027-01-10');
    // With them on the day they are 65, where that is what gives theirs.
    const at65 = family('2024-01-01', childOf, {
      ...a2,
      dateOfBirth: '1962-10-03',
    });
    expect(at65.earliestDate).toBe('2027-10-03');
    expect(at65.rule('CL-GT-DEPENDANT')).toMatchObject({
      ...premise,
      explanation: expect.stringContaining(
        '主申请人可于 2027-10-03 申请，届时可一同申请（GT 27.1(a)），前提是主申请人的「Global Talent 连续 3 年或 5 年」得到满足或确认',
      ),
    });
  });

  test('a child who is abroad while the parent has something to confirm', () => {
    const law = assess(december, {
      timeline: person(
        [ep('HONG_KONG_BNO', '2024-01-01', '2032-12-31', childOf)],
        {
          dateOfBirth: '2015-01-01',
          absences: [{ from: '2026-12-01', to: '2027-01-10' }],
        },
      ),
      principal: person([ep('HONG_KONG_BNO', '2021-06-01', '2032-12-31')], {
        lifeInTheUk: undefined,
      }),
    });
    expect(law.earliestDate).toBe('2027-01-10');
    expect(law.decidedBy).toContain('CL-HKBNO-DEPENDANT');
    expect(law.rule('CL-HKBNO-DEPENDANT')!.principalNeeds).toMatchObject([
      { id: 'CL-KOL', status: 'UNKNOWN' },
    ]);
    expect(law.assumptions.join()).toMatch(
      /预计申请日 2027-01-10 仍待满足或确认：[^。]*前提是主申请人的「通过 Life in the UK 考试」得到满足或确认/,
    );
  });

  test('a dependant is told of the principal’s route without a day', () => {
    // On Global Talent since 2026-01-01, for three years or five: not today, so
    // the principal’s date is by Long Residence, and the partner’s with it.
    const family = (endorsement: object, locale?: 'en') =>
      assess(december, {
        timeline: person([
          ep('GLOBAL_TALENT', '2026-01-01', '2032-12-31', partnerOf),
        ]),
        principal: person([
          ep('GLOBAL_TALENT', '2026-01-01', '2032-12-31', endorsement),
        ]),
        locale,
      });
    const text =
      '主申请人按全球人才路线定居，还排不出日期；补齐主申请人的信息以后，你随主申请人定居的日期可能更早。';
    expect(family({})).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2035-12-04',
      summary: text,
    });
    expect(family({}, 'en').summary).toBe(
      'No date can be worked out yet for the principal applicant settling under Global Talent; with their details complete, you may be able to settle with them earlier.',
    );
    const known = family(prize);
    expect(known.earliestDate).toBe('2030-12-04');
    expect(known.summary).toBeUndefined();
    // Nor where the principal has settled: only the partner’s years are left.
    const after = assess(december, {
      timeline: person([
        ep('GLOBAL_TALENT', '2026-01-01', '2032-12-31', partnerOf),
      ]),
      principal: {
        ...person([ep('GLOBAL_TALENT', '2025-06-01', '2032-12-31')]),
        settled: { date: '2026-06-01', route: 'GLOBAL_TALENT' },
      },
    });
    expect(after.earliestDate).toBe('2030-12-04');
    expect(after.summary).toBeUndefined();
    // Once is enough where the dependant’s own check has no day either.
    const child = assess(december, {
      timeline: person(
        [ep('FAMILY_PARTNER_OR_PARENT', '2025-01-01', '2032-12-31', childOf)],
        { dateOfBirth: '2020-01-01' },
      ),
      principal: person([
        ep('FAMILY_PARTNER_OR_PARENT', '2025-01-01', '2032-12-31'),
      ]),
    });
    expect(child).toMatchObject({
      earliestDate: '2034-12-04',
      summary:
        '按家庭伴侣或父母路线随主申请人定居，还排不出日期，原因见「Appendix FM 伴侣的子女随主申请人定居」一项。',
    });
  });

  test('a dependant with ten years of their own, the principal left out or not dated', () => {
    for (const principal of [
      undefined,
      person([ep('GLOBAL_TALENT', '2025-06-01', '2032-12-31')]),
    ]) {
      const law = assess(december, {
        timeline: person([
          ep('STUDENT', '2016-01-01', '2025-05-31'),
          ep('GLOBAL_TALENT', '2025-06-01', '2032-12-31', partnerOf),
        ]),
        principal,
      });
      expect(law.outcome).toBe('LIKELY_ELIGIBLE');
      expect(law.summary).toBeUndefined();
    }
  });

  test('a child whose settled principal’s permission was not filled in', () => {
    const child = (day: string, familyPermission?: 'PARTNER_TEN_YEAR') =>
      assess(day, {
        timeline: person(
          [ep('FAMILY_PARTNER_OR_PARENT', '2025-01-01', '2032-12-31', childOf)],
          {
            dateOfBirth: '2015-01-01',
            absences: [{ from: '2026-12-01', to: '2027-01-10' }],
          },
        ),
        principal: {
          ...person([
            ep('FAMILY_PARTNER_OR_PARENT', '2020-01-01', '2032-12-31', {
              familyPermission,
            }),
          ]),
          settled: { date: '2026-06-01', route: 'FAMILY_PARTNER_OR_PARENT' },
        },
      });
    // Only that answer is missing, asked abroad or on the day of the return.
    for (const permission of [undefined, 'PARTNER_TEN_YEAR'] as const)
      expect(child(december, permission).earliestDate).toBe('2027-01-10');
    expect(child('2027-01-10').outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(child('2027-01-10', 'PARTNER_TEN_YEAR').outcome).toBe(
      'LIKELY_ELIGIBLE',
    );
  });

  test('a BN(O) relative’s own five years are known where the principal’s last grant is not', () => {
    const relative = (from: string) =>
      assess(december, {
        timeline: person([
          ep('HONG_KONG_BNO', from, '2032-12-31', {
            role: 'DEPENDANT',
            dependantOf: 'RELATIVE',
          }),
        ]),
        principal: {
          ...person([
            ep('HONG_KONG_BNO', '2019-01-01', '2024-12-31', {
              role: 'DEPENDANT',
              dependantOf: 'RELATIVE',
            }),
          ]),
          settled: { date: '2025-01-01', route: 'HONG_KONG_BNO' },
        },
      });
    expect(relative('2021-06-01').outcome).toBe('INSUFFICIENT_INFORMATION');
    const later = relative('2024-06-01');
    expect(later.earliestDate).toBe('2029-05-04');
    expect(later.rule('CL-HKBNO-DEPENDANT')!.status).toBe('UNKNOWN');
  });
});

// CR 1.1(b) counts back from up to 28 days after the application, when a
// pending one still extends the permission held at filing (section 3C).
describe('a permission that ends just before the years are complete', () => {
  const day = '2027-06-01';
  const talent = {
    globalTalentEndorsement: 'TECH_NATION',
    globalTalentCriteria: 'EXCEPTIONAL_PROMISE',
  } as const;
  const student = (from: string) => ep('STUDENT', from, addDays(from, 900));
  const kinds = {
    'Skilled Worker': ['SKILLED_WORKER', 5, engineer],
    'Global Talent': ['GLOBAL_TALENT', 5, talent],
    'Hong Kong BN(O)': ['HONG_KONG_BNO', 5, {}],
    'UK Ancestry': ['UK_ANCESTRY', 5, {}],
    'Innovator Founder': ['INNOVATOR_FOUNDER', 3, {}],
    'Private Life': [
      'FAMILY_AND_PRIVATE_LIFE',
      5,
      { privateLifeRoute: 'YOUNG_ADULT' },
    ],
    'the 10-year family route': [
      'FAMILY_PARTNER_OR_PARENT',
      10,
      { familyPermission: 'PARTNER_TEN_YEAR' },
    ],
  } as const;
  type Kind = keyof typeof kinds;
  /** The years of `kind` are complete on 2028-08-01. */
  const holder = (
    kind: Kind,
    validTo: string,
    {
      after = [],
      absences = [],
    }: Partial<
      Pick<PersonTimeline, 'absences'> & { after: ImmigrationEpisode[] }
    > = {},
  ) => {
    const [route, years, extra] = kinds[kind];
    return person(
      [ep(route, `${2028 - years}-08-01`, validTo, extra), ...after],
      {
        absences,
        relationships: [
          { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
        ],
      },
    );
  };
  const dateOf = (timeline: PersonTimeline) =>
    assess(day, { timeline }).earliestDate;

  test.each(Object.keys(kinds) as Kind[])(
    '%s: the same day whenever it ends',
    (kind) => {
      for (const validTo of [
        '2027-12-31',
        '2028-07-03',
        '2028-07-04',
        '2028-07-15',
        '2028-07-31',
        '2028-08-01',
        '2028-08-15',
      ])
        expect(dateOf(holder(kind, validTo))).toBe('2028-07-04');
      // Before that day it has to be renewed first, and is taken as renewed.
      const texts = (validTo: string) =>
        assess(day, { timeline: holder(kind, validTo) }).assumptions.join();
      expect(texts('2028-07-03')).not.toContain('section 3C');
      expect(texts('2028-07-04')).toContain(
        '申请在 2028-08-01 仍待决定且未撤回，原许可按 Immigration Act 1971 section 3C 延续至该参考日',
      );
      expect(texts('2028-08-01')).not.toContain('section 3C');
    },
  );

  test.each(Object.keys(kinds) as Kind[])(
    '%s: a permission recorded for later is not taken up before the decision',
    (kind) => {
      const [route, , extra] = kinds[kind];
      for (const after of [
        student('2028-08-01'),
        ep('OTHER', '2028-08-01', '2030-12-31'),
        // The same route again, after a gap.
        ep(route, '2028-08-20', '2031-08-19', extra),
      ]) {
        const timeline = holder(kind, '2028-07-31', { after: [after] });
        expect(dateOf(timeline)).toBe('2028-07-04');
        const then = onDay('2028-07-04', day, { timeline });
        expect(then.outcome).not.toBe('LIKELY_NOT_ELIGIBLE');
        expect(then.assumptions.join()).toMatch(
          new RegExp(
            `你登记的 ${after.validFrom} 起的.*许可当作还没有取得：递交定居申请以后、决定以前，假设你不再申请别的许可。`,
          ),
        );
        // Nor is there anything to file on once it has ended.
        const late = onDay('2028-08-01', day, { timeline });
        expect(late.decidedBy ?? []).not.toContain(
          late.rules.find(({ id }) => /RESIDENCE-[35]Y$/.test(id))?.id,
        );
      }
    },
  );

  test('leaving the UK by the day counted back from ends section 3C', () => {
    for (const [from, to] of [
      ['2028-07-20', '2028-07-25'],
      ['2028-07-25', '2028-08-10'],
    ])
      expect(
        dateOf(
          holder('UK Ancestry', '2028-07-31', { absences: [{ from, to }] }),
        ),
      ).toBe(to > '2028-08-01' ? '2028-08-10' : to);
    // A trip before the application changes nothing.
    expect(
      dateOf(
        holder('UK Ancestry', '2028-07-31', {
          absences: [{ from: '2028-06-01', to: '2028-07-04' }],
        }),
      ),
    ).toBe('2028-07-04');
  });

  test('Long Residence as well, and the 5-year family route by its own rules', () => {
    // On routes that count for nothing else.
    const law = assess('2027-06-01', {
      timeline: person([
        ep('SKILLED_WORKER', '2018-08-01', '2023-05-31', engineer),
        ep('INNOVATOR_FOUNDER', '2026-06-01', '2028-07-31'),
        ep('STUDENT', '2023-06-01', '2026-05-31'),
      ]),
    });
    expect(law).toMatchObject({
      earliestDate: '2028-07-04',
      decidedBy: ['CL-ENGLISH', 'CL-KOL', 'CL-LR-RESIDENCE-10Y'],
    });
    // E-ILRP.1.3: five years on the day of the application.
    for (const validTo of ['2028-07-15', '2028-07-31', '2028-12-31'])
      expect(
        dateOf(
          person(
            [
              ep('FAMILY_PARTNER_OR_PARENT', '2023-08-01', validTo, {
                familyPermission: 'PARTNER_FIVE_YEAR',
              }),
            ],
            {
              cashSavings: 100000,
              relationships: [
                { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
              ],
            },
          ),
        ),
      ).toBe('2028-08-01');
  });

  test.each([
    ['Skilled Worker', 'PARTNER', 'CL-SW-PARTNER-5Y'],
    ['Skilled Worker', 'PARENT', 'CL-SW-CHILD'],
    ['Global Talent', 'PARTNER', 'CL-GT-DEPENDANT'],
    ['Global Talent', 'PARENT', 'CL-GT-DEPENDANT'],
    ['Hong Kong BN(O)', 'RELATIVE', 'CL-HKBNO-DEPENDANT'],
    ['the 10-year family route', 'PARENT', 'CL-FAMILY-CHILD'],
  ] as const)('%s: a dependant (%s) applies with them', (kind, of, id) => {
    const [route, years] = kinds[kind];
    const dependant = (validTo: string) =>
      person(
        [
          ep(route, `${2028 - years}-08-01`, validTo, {
            role: 'DEPENDANT',
            dependantOf: of,
          }),
        ],
        of === 'PARENT' ? { dateOfBirth: '2015-01-01' } : {},
      );
    const assumptions = (locale?: 'en') => {
      const law = assess(day, {
        timeline: dependant('2030-07-31'),
        principal: holder(kind, '2028-07-31', {
          after: [student('2028-08-01')],
        }),
        locale,
      });
      expect(law).toMatchObject({ earliestDate: '2028-07-04' });
      expect(law.decidedBy).toContain(id);
      expect(law.rule(id)!.sources).toContainEqual({
        srcId: 'SRC-055',
        locator: 's 3C(1)–(3)',
      });
      return law.assumptions;
    };
    // The principal’s permission ends first; theirs does not.
    expect(assumptions()).toEqual(
      expect.arrayContaining([
        expect.stringMatching(
          /^共同递交日以主申请人在其许可有效期内递交.*申请在 2028-08-01 仍待决定/,
        ),
        '主申请人登记的 2028-08-01 起的学生许可当作还没有取得：递交定居申请以后、决定以前，假设主申请人不再申请别的许可。',
      ]),
    );
    expect(assumptions().join()).not.toContain('你登记的');
    expect(assumptions('en')).toContain(
      'The Student permission recorded for the principal applicant from 2028-08-01 is taken as not granted yet: between applying for settlement and the decision, they are assumed to apply for no other permission.',
    );
    // Theirs ends as well, with nothing after it.
    const both = assess(day, {
      timeline: dependant('2028-07-31'),
      principal: holder(kind, '2028-07-31'),
    });
    expect(both.earliestDate).toBe('2028-07-04');
    expect(both.assumptions.join()).toContain('共同递交日以主申请人');
    if (of !== 'PARENT')
      expect(both.assumptions.join()).toContain('此日期以在许可到期前');
  });

  test('a partner who can only apply later is told of that day', () => {
    // Their own five years would do on 2028-07-04, the principal’s on
    // 2028-12-04, when the partner’s permission is taken as renewed.
    const law = assess(day, {
      timeline: person([
        ep('GLOBAL_TALENT', '2023-08-01', '2028-07-31', partnerOf),
      ]),
      principal: person([
        ep('GLOBAL_TALENT', '2024-01-01', '2032-12-31', talent),
      ]),
    });
    expect(law.earliestDate).toBe('2028-12-04');
    expect(law.assumptions.join()).not.toContain('section 3C');
  });

  test('not on a permission that is no basis for the application', () => {
    // On another route by then: no application as a Global Talent.
    const law = assess(day, {
      timeline: person([
        ep('GLOBAL_TALENT', '2023-08-01', '2027-12-31', talent),
        ep('GRADUATE', '2028-01-01', '2028-07-31'),
      ]),
    });
    expect(law).toMatchObject({
      earliestDate: '2033-07-04',
      decidedBy: ['CL-ENGLISH', 'CL-KOL', 'CL-LR-RESIDENCE-10Y'],
    });
  });

  test('the sources and the words, only where the day rests on it', () => {
    const sources = (validTo: string, locale?: 'en') => {
      const law = assess(day, {
        timeline: holder('Global Talent', validTo, {
          after: [student('2028-08-20')],
        }),
        locale,
      });
      return {
        ...law.rule('CL-GT-RESIDENCE')!,
        assumptions: law.assumptions,
      };
    };
    const ids = (validTo: string) =>
      sources(validTo).sources.map(({ srcId }) => srcId);
    expect(ids('2028-07-31').slice(-2)).toEqual(['SRC-055', 'SRC-057']);
    expect(ids('2028-08-19')).not.toContain('SRC-055');
    expect(sources('2028-07-31', 'en').assumptions).toEqual(
      expect.arrayContaining([
        expect.stringContaining(
          'the application is still pending and has not been withdrawn on 2028-08-01, so Immigration Act 1971 section 3C extends your permission to that reference date.',
        ),
        'The Student permission you recorded from 2028-08-20 is taken as not granted yet: between applying for settlement and the decision, you are assumed to apply for no other permission.',
      ]),
    );
  });

  test('the earlier day can be under the rules before the reform, or before B2', () => {
    // Five years on 2027-02-10, filed on 2027-01-13: not under HC 791.
    const worker = person([
      ep('SKILLED_WORKER', '2022-02-10', '2027-01-31', {
        socCode: '2136',
        salary: 42000,
      }),
    ]);
    expect(assess(december, { timeline: worker })).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2027-01-13',
    });
    expect(onDay('2027-01-13', december, { timeline: worker }).outcome).toBe(
      'LIKELY_ELIGIBLE',
    );
    // Five years on 2027-04-20, filed on 2027-03-23, when B1 is enough.
    const talentHolder = person(
      [ep('GLOBAL_TALENT', '2022-04-20', '2027-04-10', talent)],
      b1,
    );
    expect(assess(december, { timeline: talentHolder })).toMatchObject({
      earliestDate: '2027-03-23',
    });
    expect(
      onDay('2027-03-23', december, { timeline: talentHolder }).outcome,
    ).toBe('LIKELY_ELIGIBLE');
  });

  test('a job after the filing: the next Skilled Worker grant stays as recorded, a period in the jobs can rest on section 3C', () => {
    // SW 21.2(b)(i): care work to 2028-05-31, five years on 2028-06-01.
    const carer = { socCode: '6135', salary: 26000 };
    const filed = (after: ImmigrationEpisode[]) =>
      assess('2028-05-10', {
        timeline: person(
          [ep('SKILLED_WORKER', '2023-06-01', '2028-05-31', carer), ...after],
          {
            skilledWorkerFiveYear: {
              date: '2028-05-10',
              refused: false,
              careEarnings: true,
            },
          },
        ),
      });
    const row = (after: ImmigrationEpisode[]) =>
      filed(after).rule('CL-SW-FIVE-YEAR')!;
    expect(row([])).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining('row A'),
    });
    expect(row([]).sources.map(({ srcId }) => srcId)).toContain('SRC-055');
    expect(row([student('2028-06-01')]).status).toBe('PASS');
    // Another job from the next day: the period counted back takes it in.
    expect(
      row([ep('SKILLED_WORKER', '2028-06-01', '2031-05-31', engineer)])
        .explanation,
    ).not.toContain('row A');
  });
});
