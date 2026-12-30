import { describe, expect, test } from 'vitest';
import { adaptUkResult } from '../src';
import { evaluate } from '../src/evaluate';
import {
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
