import { describe, expect, test } from 'vitest';
import { adaptUkResult } from '../src';
import { evaluate } from '../src/evaluate';
import type { ImmigrationEpisode } from '../src/types';
import {
  assess,
  b1,
  childOf,
  december,
  engineer,
  ep,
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
