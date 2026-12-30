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

  test('a current holder is on a route that is not modelled', () => {
    for (const route of older) {
      const timeline = person([ep(route, '2023-07-01', '2028-06-30')]);
      const law = assess(december, { timeline });
      expect(law.outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(law.rule('CL-SCOPE')).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining('只把这类许可作为以前的时间'),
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
    // Nor where enough English would leave something else to be answered.
    const unanswered = (english: object) =>
      assess(december, {
        timeline: person(
          [
            ep('STUDENT', '2019-01-01', '2025-05-31'),
            ep('GLOBAL_TALENT', '2025-06-01', until),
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
