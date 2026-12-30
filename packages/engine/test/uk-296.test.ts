import { describe, expect, test } from 'vitest';
import { evaluate, permissionWithPrincipal } from '../src';
import type { ImmigrationEpisode } from '../src';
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
    const publicFunds = (from: string) =>
      evaluate({
        simulationDate: december,
        timeline: person([{ ...partner, validFrom: from }]),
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
    expect([publicFunds('2027-09-01'), publicFunds('2025-09-01')]).toEqual([
      'PASS',
      'UNKNOWN',
    ]);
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
