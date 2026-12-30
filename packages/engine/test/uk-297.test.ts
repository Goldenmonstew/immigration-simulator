import { describe, expect, test } from 'vitest';
import { evaluate } from '../src';
import type { ImmigrationEpisode, PersonTimeline } from '../src';
import {
  assess,
  childOf,
  engineer,
  ep,
  partnerOf,
  person,
  prize,
} from './uk-people';
import type { Family } from './uk-people';

// Task 297 (contracts §7, §11.4).

describe('leaving on the day asked about, after a day they could apply on', () => {
  const today = '2026-12-30';
  const trip = [{ from: today, to: '2027-01-20' }];
  const on = (
    route: ImmigrationEpisode['route'],
    extra: Partial<ImmigrationEpisode> = {},
    from = '2021-06-01',
  ) => ep(route, from, '2028-05-31', extra);
  const child = { dateOfBirth: '2012-03-03' };
  /** A dependant here, whose main applicant leaves today. */
  const theirTrip = (
    own: ImmigrationEpisode[],
    main: ImmigrationEpisode,
    extra: Partial<PersonTimeline> = {},
    principal: Partial<PersonTimeline> = { absences: trip },
  ): Family => ({
    timeline: person(own, extra),
    principal: person([main], principal),
  });
  const dependants = [
    [
      'CL-GT-DEPENDANT',
      on('GLOBAL_TALENT', partnerOf),
      on('GLOBAL_TALENT', prize),
      {},
      { srcId: 'SRC-021', locator: 'GT 8.2(d)' },
    ],
    [
      'CL-SW-PARTNER-5Y',
      on('SKILLED_WORKER', partnerOf),
      on('SKILLED_WORKER', engineer),
      {},
      { srcId: 'SRC-004', locator: 'SW 19.2(d)' },
    ],
    [
      'CL-GT-DEPENDANT',
      on('GLOBAL_TALENT', childOf),
      on('GLOBAL_TALENT', prize),
      child,
      { srcId: 'SRC-021', locator: 'GT 8.2(d)' },
    ],
    [
      'CL-HKBNO-DEPENDANT',
      on('HONG_KONG_BNO', childOf),
      on('HONG_KONG_BNO'),
      child,
      { srcId: 'SRC-020', locator: 'HK 55.2(e)' },
    ],
  ] as const;

  test('on UK Ancestry, whether they applied before leaving is open', () => {
    const own = on('UK_ANCESTRY');
    expect(assess(today, { timeline: person([own]) }).outcome).toBe(
      'LIKELY_ELIGIBLE',
    );
    const { outcome, earliestDate, rule } = assess(today, {
      timeline: person([own], { absences: trip }),
    });
    expect({ outcome, earliestDate }).toEqual({
      outcome: 'INSUFFICIENT_INFORMATION',
      earliestDate: '2027-01-20',
    });
    expect(rule('CL-ANCESTRY-RESIDENCE-5Y')).toMatchObject({
      status: 'UNKNOWN',
      explanation: '申报的行程无法确定 2026-12-30 递交申请时是否在英国。',
    });
    // Not where they could not have applied before leaving either: 28 days
    // before the five years, from 2027-01-18.
    const later = assess(today, {
      timeline: person([on('UK_ANCESTRY', {}, '2022-02-15')], {
        absences: trip,
      }),
    });
    expect([later.outcome, later.earliestDate]).toEqual([
      'LIKELY_NOT_ELIGIBLE',
      '2027-01-20',
    ]);
  });

  test('with a main applicant who leaves, so is whether they applied before', () => {
    for (const [id, own, main, extra] of dependants) {
      expect(assess(today, theirTrip([own], main, extra, {})).outcome, id).toBe(
        'LIKELY_ELIGIBLE',
      );
      const family = theirTrip([own], main, extra);
      const { outcome, earliestDate, rule } = assess(today, family);
      expect({ outcome, earliestDate }, id).toEqual({
        outcome: 'INSUFFICIENT_INFORMATION',
        earliestDate: '2027-01-20',
      });
      expect(rule(id), id).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          /^主申请人申报的行程无法确定其 2026-12-30 递交申请时是否在英国。/,
        ),
      });
      expect(rule(id)!.explanation, id).toContain('一同申请');
      expect(
        assess(today, { ...family, locale: 'en' }).rule(id)!.explanation,
      ).toMatch(
        /^The principal applicant’s travel record does not establish whether they were in the UK when applying on 2026-12-30\./,
      );
      // As where they leave themselves.
      const mine = assess(today, {
        timeline: person([own], { ...extra, absences: trip }),
        principal: person([main]),
      });
      expect([mine.outcome, mine.earliestDate], id).toEqual([
        'INSUFFICIENT_INFORMATION',
        '2027-01-20',
      ]);
    }
  });

  test('a Global Talent child still has to wait for a Long Residence grant', () => {
    const family = {
      timeline: person(
        [ep('GLOBAL_TALENT', '2025-10-01', '2028-09-30', childOf)],
        { dateOfBirth: '2014-03-01' },
      ),
      principal: person(
        [
          ep('STUDENT', '2016-01-10', '2025-09-30'),
          ep('GLOBAL_TALENT', '2025-10-01', '2028-09-30', prize),
        ],
        { absences: trip },
      ),
    };
    const id = 'CL-GT-DEPENDANT';
    const zh = assess(today, family);
    expect(zh).toMatchObject({
      outcome: 'INSUFFICIENT_INFORMATION',
      earliestDate: '2027-01-20',
    });
    expect(zh.rule(id)).toMatchObject({
      status: 'UNKNOWN',
      sources: expect.arrayContaining([
        { srcId: 'SRC-021', locator: 'GT 27.1' },
        { srcId: 'SRC-021', locator: 'GT 8.2(d)' },
      ]),
    });
    expect(zh.rule(id)!.explanation).toMatch(
      /^主申请人申报的行程无法确定其 2026-12-30 递交申请时是否在英国。.*Long Residence.*获批以后/,
    );
    const en = assess(today, { ...family, locale: 'en' }).rule(id)!;
    expect(en.explanation).toMatch(
      /^The principal applicant’s travel record does not establish whether they were in the UK when applying on 2026-12-30\..*Long Residence.*can apply once they are settled.*GT 27\.1\(b\)/,
    );
  });

  test('not where they can apply today on their own', () => {
    const [, own, main] = dependants[0];
    // Ten years here.
    const long = theirTrip(
      [ep('STUDENT', '2016-06-01', '2021-05-31'), own],
      main,
    );
    expect(assess(today, long).outcome).toBe('LIKELY_ELIGIBLE');
    // A main applicant settled already.
    const settled = theirTrip(
      [own],
      main,
      {},
      {
        absences: trip,
        settled: { date: '2025-06-01', route: 'GLOBAL_TALENT' },
      },
    );
    expect(assess(today, settled).outcome).toBe('LIKELY_ELIGIBLE');
    settled.principal!.absences = [{ from: today, to: '' }];
    expect(assess(today, settled).rule('CL-GT-DEPENDANT')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringMatching(/^主申请人已于 2025-06-01/),
    });
    const waiting = theirTrip(
      [on('GLOBAL_TALENT', partnerOf, '2023-06-01')],
      main,
      {},
      {
        absences: trip,
        settled: { date: '2026-06-01', route: 'GLOBAL_TALENT' },
      },
    );
    expect(assess(today, waiting).rule('CL-GT-DEPENDANT')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringMatching(/^主申请人已于 2026-06-01/),
    });
  });

  test('nor where the main applicant could not have applied before leaving', () => {
    // 28 days before their five years, from 2027-01-13.
    const { outcome, earliestDate } = assess(
      today,
      theirTrip(
        [on('SKILLED_WORKER', partnerOf)],
        on('SKILLED_WORKER', engineer, '2022-02-10'),
      ),
    );
    expect({ outcome, earliestDate }).toEqual({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2027-01-20',
    });
  });

  test('without a day to be back, as where they leave themselves', () => {
    const open = [{ from: today, to: '' }];
    const british = {
      relationships: [{ type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' }],
    } as const satisfies Partial<PersonTimeline>;
    for (const [id, own, main, extra, source] of [
      ...dependants,
      [
        'CL-SW-CHILD',
        on('SKILLED_WORKER', childOf),
        on('SKILLED_WORKER', engineer),
        child,
        { srcId: 'SRC-004', locator: 'SW 19.2(d)' },
      ],
      [
        'CL-FAMILY-CHILD',
        on('FAMILY_PARTNER_OR_PARENT', childOf),
        on('FAMILY_PARTNER_OR_PARENT', {
          familyPermission: 'PARTNER_FIVE_YEAR',
        }),
        child,
        { srcId: 'SRC-024', locator: 'R-ILRP.1.1(a), E-ILRP.1.2' },
      ],
    ] as const) {
      const family = theirTrip([own], main, extra, {
        absences: open,
        ...british,
      });
      const theirs = assess(today, family);
      const mine = assess(today, {
        timeline: person([own], { ...extra, absences: open }),
        principal: person([main], british),
      });
      for (const { outcome, earliestDate } of id === 'CL-FAMILY-CHILD'
        ? [theirs]
        : [theirs, mine])
        expect({ outcome, earliestDate }, id).toEqual({
          outcome: 'INSUFFICIENT_INFORMATION',
          earliestDate: undefined,
        });
      expect(theirs.rule(id), id).toMatchObject({
        status: 'UNKNOWN',
        sources: expect.arrayContaining([source]),
        explanation:
          '主申请人申报的行程无法确定其 2026-12-30 递交申请时是否在英国。请补填主申请人的返回日期。',
      });
      expect(
        assess(today, { ...family, locale: 'en' }).rule(id)!.explanation,
        id,
      ).toBe(
        'The principal applicant’s travel record does not establish whether they were in the UK when applying on 2026-12-30. Enter the principal applicant’s return date.',
      );
    }
  });

  test('a missing return date does not hide the principal’s missing test result', () => {
    const [id, own, main, extra] = dependants[2];
    const family = theirTrip([own], main, extra, {
      absences: [{ from: today, to: '' }],
      lifeInTheUk: undefined,
    });
    expect(assess(today, family).rule(id)!.explanation).toMatch(
      /请补填主申请人的返回日期。.*Life in the UK/,
    );
    expect(
      assess(today, { ...family, locale: 'en' }).rule(id)!.explanation,
    ).toMatch(/Enter the principal applicant’s return date\..*Life in the UK/);
    family.principal!.absences = [];
    expect(assess(today, family).rule(id)!.explanation).toMatch(
      /^主申请人的信息不足.*Life in the UK/,
    );
  });

  describe('a later day only with nothing else left open on it', () => {
    const noKol = { lifeInTheUk: undefined };
    const noEnglish = { english: undefined };
    const b1 = { english: { cefrLevel: 'B1' as const } };
    // B2 from 2027-03-26.
    const april = [{ from: today, to: '2027-04-10' }];
    const result = (family: Family) => {
      const { outcome, earliestDate } = assess(today, family);
      return [outcome, earliestDate];
    };
    const none = ['INSUFFICIENT_INFORMATION', undefined];
    const back = ['INSUFFICIENT_INFORMATION', '2027-01-20'];

    test('on UK Ancestry as on Global Talent', () => {
      for (const own of [on('UK_ANCESTRY'), on('GLOBAL_TALENT', prize)]) {
        const leaving = (extra: Partial<PersonTimeline>) =>
          result({ timeline: person([own], { absences: trip, ...extra }) });
        expect(leaving(noKol), own.route).toEqual(none);
        expect(leaving(noEnglish), own.route).toEqual(none);
        expect(leaving({ ...b1, absences: april }), own.route).toEqual(none);
        // B1 is still enough on 2027-01-20.
        expect(leaving(b1), own.route).toEqual(back);
        // Abroad already, as before.
        expect(
          leaving({
            ...noKol,
            absences: [{ ...trip[0], from: '2026-12-20' }],
          }),
          own.route,
        ).toEqual(['LIKELY_NOT_ELIGIBLE', '2027-01-20']);
      }
    });

    test('with a main applicant who leaves, as where they leave themselves', () => {
      const adult = { dateOfBirth: '2007-03-03' };
      for (const [id, own, main] of [
        ...dependants.slice(0, 2),
        [
          'CL-GT-DEPENDANT',
          on('GLOBAL_TALENT', childOf),
          on('GLOBAL_TALENT', prize),
        ],
        [
          'CL-SW-CHILD',
          on('SKILLED_WORKER', childOf),
          on('SKILLED_WORKER', engineer),
        ],
      ] as const) {
        const extra = own.dependantOf === 'PARENT' ? adult : {};
        const theirs = (mine: Partial<PersonTimeline>, absences = trip) =>
          result(theirTrip([own], main, { ...extra, ...mine }, { absences }));
        const myself = (mine: Partial<PersonTimeline>, absences = trip) =>
          result({
            timeline: person([own], { ...extra, ...mine, absences }),
            principal: person([main]),
          });
        for (const [mine, absences] of [
          [noKol, trip],
          [noEnglish, trip],
          [b1, april],
        ] as const) {
          expect(theirs(mine, absences), id).toEqual(none);
          expect(myself(mine, absences), id).toEqual(none);
        }
        expect(theirs(b1), id).toEqual(back);
        const { rule } = assess(
          today,
          theirTrip([own], main, { ...extra, ...noKol }),
        );
        expect(rule(id), id).toMatchObject({ status: 'UNKNOWN' });
        // What the main applicant has left open, as if they stayed.
        const open = (absences: typeof trip) =>
          result(theirTrip([own], main, extra, { ...noKol, absences }));
        expect(open(trip), id).toEqual(open([]));
        expect(open(trip), id).toEqual(none);
      }
    });
  });
});

describe('Protection Work and Study, on the day of the twenty years', () => {
  const REFORM = 'earned-settlement-2026-11';
  const asked = '2028-12-16';
  const income = (last: number) =>
    [60000, 60000, 60000, last].map((earnings, i) => ({
      taxYear: `${2024 + i}-${25 + i}`,
      earnings,
    }));
  const benefit = {
    benefitType: 'UNIVERSAL_CREDIT' as const,
    from: '2027-05-01',
    to: '2028-04-24',
  };
  const refugee = (extra: Partial<PersonTimeline> = {}): PersonTimeline => ({
    nationality: 'IND',
    dateOfBirth: '1990-01-15',
    english: { cefrLevel: 'B2' },
    lifeInTheUk: { passed: true },
    episodes: [
      {
        route: 'PROTECTION_WORK_AND_STUDY',
        role: 'MAIN',
        validFrom: '2024-07-29',
        validTo: '2032-09-28',
        sustainedActivity: 'WORK',
      },
    ],
    absences: [],
    relationships: [],
    incomeYears: income(2000),
    benefits: [benefit],
    criminalRecord: [],
    immigrationBreaches: [],
    ...extra,
  });
  const reform = (timeline: PersonTimeline, simulationDate = asked) => {
    const law = evaluate({ timeline, simulationDate }).byRuleSet[REFORM]!;
    return { ...law, rule: (id: string) => law.rules.find((r) => r.id === id) };
  };

  test('no date where by then only the contribution falls short (PD-083)', () => {
    const { outcome, earliestDate, pathwayCompletionDate, rule } =
      reform(refugee());
    expect({ outcome, earliestDate, pathwayCompletionDate }).toEqual({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: undefined,
      pathwayCompletionDate: undefined,
    });
    const note = rule('ES-PROTECTION-CONTRIBUTION')!.explanation;
    expect(note).toMatch(
      /^按已填的收入推算，20 年路径本来给的日期是 2044-07-29，到那天 public funds 已不再挡住申请，只剩持续贡献不达标；.*（PD-083），所以这里不给日期。/,
    );
    // Only what bars them today: there is no breach.
    expect(note.split('。')[0]).not.toContain('违规');
    const en = evaluate({
      timeline: refugee(),
      simulationDate: asked,
      locale: 'en',
    }).byRuleSet[REFORM]!.rules.find(
      (r) => r.id === 'ES-PROTECTION-CONTRIBUTION',
    )!.explanation;
    expect(en).toMatch(
      /^Projected on the earnings recorded, the 20-year pathway would give 2044-07-29, but by then public funds no longer stand in the way and only sustained contribution falls short; /,
    );
    expect(en).not.toContain('breach');
    // On illegal entry too, ten years later.
    const entered = reform(
      refugee({
        immigrationBreaches: [{ type: 'ILLEGAL_ENTRY', date: '2024-06-01' }],
      }),
    );
    expect([entered.outcome, entered.earliestDate]).toEqual([
      'LIKELY_NOT_ELIGIBLE',
      undefined,
    ]);
    expect(entered.rule('ES-PROTECTION-CONTRIBUTION')!.explanation).toMatch(
      /^按已填的收入推算，30 年路径本来给的日期是 2054-07-29，/,
    );
  });

  test('checked on the day it gives, not the day the years are complete', () => {
    // Asked about in 2034: B1 English until the exemption at 65, from
    // 2044-11-15. Public funds until 2039-09-01 still bar them on 2044-07-29,
    // when the twenty years are complete, and no longer by then.
    const later = {
      dateOfBirth: '1979-11-15',
      english: { cefrLevel: 'B1' as const },
      benefits: [{ ...benefit, to: '2039-09-01' }],
      episodes: [{ ...refugee().episodes[0], validTo: '2046-09-28' }],
    };
    const day = '2034-12-16';
    // The tax years up to then filled in too.
    const until2034 = (last: number) => [
      ...income(last),
      ...Array.from({ length: 6 }, (_, i) => ({
        taxYear: `${2028 + i}-${29 + i}`,
        earnings: last,
      })),
    ];
    const paid = reform(
      refugee({ ...later, incomeYears: until2034(60000) }),
      day,
    );
    expect([
      paid.earliestDate,
      paid.pathwayCompletionDate,
      paid.pathwayYears,
    ]).toEqual([undefined, '2044-11-15', 20]);
    const { earliestDate, rule } = reform(
      refugee({ ...later, incomeYears: until2034(2000) }),
      day,
    );
    expect(earliestDate).toBeUndefined();
    expect(rule('ES-PROTECTION-CONTRIBUTION')!.explanation).toMatch(
      /^按已填的收入推算，20 年路径本来给的日期是 2044-11-15，到那天 public funds 已不再挡住申请，/,
    );
  });

  test('still the date where public funds still bar them then', () => {
    const { from, benefitType } = benefit;
    expect(
      reform(refugee({ benefits: [{ benefitType, from }] })).earliestDate,
    ).toBe('2044-07-29');
  });

  test('as before where the contribution is met, or nothing bars them', () => {
    const paid = reform(refugee({ incomeYears: income(60000) }));
    expect(paid.pathwayCompletionDate).toBe('2044-07-29');
    expect(paid.outcome).toBe('LIKELY_NOT_ELIGIBLE');
    const none = reform(refugee({ benefits: [] }));
    expect([none.outcome, none.earliestDate]).toEqual([
      'LIKELY_NOT_ELIGIBLE',
      undefined,
    ]);
  });

  test.each(['PROTECTION_WORK_AND_STUDY', 'SKILLED_WORKER'] as const)(
    'reports only completion on %s if the shorter pathway can reopen',
    (route) => {
      const base = refugee({
        dateOfBirth: '1974-11-15',
        incomeYears: income(60000),
      });
      const episodes = [{ ...base.episodes[0], route }];
      for (const evidence of [
        {},
        { english: { cefrLevel: 'B1' } },
        { lifeInTheUk: undefined },
      ] as const) {
        const { earliestDate, pathwayCompletionDate, pathwayYears } = reform({
          ...base,
          episodes,
          ...evidence,
        });
        expect(
          { earliestDate, pathwayCompletionDate, pathwayYears },
          JSON.stringify(evidence),
        ).toEqual({
          earliestDate: undefined,
          pathwayCompletionDate: '2044-07-29',
          pathwayYears: 20,
        });
      }
      const withoutFunds = reform({
        ...base,
        episodes,
        benefits: [],
        english: { cefrLevel: 'B1' },
      });
      expect([
        withoutFunds.earliestDate,
        withoutFunds.pathwayCompletionDate,
      ]).toEqual([undefined, undefined]);
    },
  );
});
