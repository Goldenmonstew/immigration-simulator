import { describe, expect, test } from 'vitest';
import { addDays, addYears } from '../src/dates';
import { evaluate } from '../src/evaluate';
import { skilledWorkerFiveYearFields } from '../src/rules/current-law/skilled-worker';
import type {
  ImmigrationEpisode,
  PersonTimeline,
  SimulationRequest,
} from '../src/types';
import { timeline } from './helpers';

// Task 288: dates under the current rules of people near 65 and of dependants,
// and what the result says about them (contracts §23, §24).

const LAW = 'current-law-2026-11';
const engineer = { socCode: '2136', salary: 60000 };
const prize = { globalTalentEndorsement: 'PRIZE' } as const;
const tenYears = { familyPermission: 'PARTNER_TEN_YEAR' } as const;
const partnerOf = { role: 'DEPENDANT', dependantOf: 'PARTNER' } as const;
const childOf = { role: 'DEPENDANT', dependantOf: 'PARENT' } as const;

const ep = (
  route: ImmigrationEpisode['route'],
  validFrom: string,
  validTo: string,
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route,
  role: 'MAIN',
  validFrom,
  validTo,
  ...extra,
});

const person = (
  episodes: ImmigrationEpisode[],
  extra: Partial<PersonTimeline> = {},
) => timeline({ episodes, ...extra });

type Family = Pick<SimulationRequest, 'timeline' | 'principal' | 'locale'>;

function assess(simulationDate: string, family: Family) {
  const result = evaluate({ ...family, simulationDate });
  const law = result.byRuleSet[LAW]!;
  return {
    ...law,
    principalSettles: result.principalSettles,
    rule: (id: string) => law.rules.find((r) => r.id === id),
  };
}

/**
 * The same people on a later day, as a comparison takes them (§24). `answers`:
 * whether a settlement application has been refused, unless left open.
 */
function onDay(
  date: string,
  asked: string,
  { timeline, principal }: Family,
  answers: { refused?: boolean } = { refused: false },
) {
  const renewed = (person: PersonTimeline): PersonTimeline => {
    const last = person.episodes.at(-1)!;
    return {
      ...person,
      episodes: [
        ...person.episodes.slice(0, -1),
        last.validTo < date
          ? { ...last, validTo: addYears(date, 20), recordedTo: last.validTo }
          : last,
      ],
      skilledWorkerFiveYear: { date, ...answers },
    };
  };
  const settles = assess(asked, { timeline, principal }).principalSettles;
  return assess(date, {
    timeline: renewed(timeline),
    ...(principal && {
      principal: {
        ...renewed(principal),
        ...(settles && { takenAsSettledOn: settles }),
      },
    }),
  });
}

/** Open on the projected date and not on the day before. */
function expectHolds(asked: string, family: Family) {
  const date = assess(asked, family).earliestDate!;
  expect(date > asked).toBe(true);
  expect(onDay(date, asked, family).outcome).toBe('LIKELY_ELIGIBLE');
  expect(onDay(addDays(date, -1), asked, family).outcome).not.toBe(
    'LIKELY_ELIGIBLE',
  );
}

const b1 = { english: { cefrLevel: 'B1' } } as const;
const a2 = { english: { cefrLevel: 'A2' } } as const;
// Before and after the level rises to B2 (applications from 2027-03-26).
const [december, june] = ['2026-12-27', '2027-06-01'];

describe('known to be short on English, and 65 by a later day (§23)', () => {
  const worker = (dateOfBirth: string, extra: Partial<PersonTimeline> = b1) =>
    person([ep('SKILLED_WORKER', '2023-07-01', '2028-12-31', engineer)], {
      dateOfBirth,
      ...extra,
    });
  const ancestry = person([ep('UK_ANCESTRY', '2023-04-04', '2028-12-31')], {
    dateOfBirth: '1967-03-14',
    ...a2,
  });
  const at65 = (route: ImmigrationEpisode, extra: Partial<PersonTimeline>) =>
    person([route], { dateOfBirth: '1964-03-14', ...a2, ...extra });

  // The projected date is the first day open from the age of 65.
  test.each([
    ['five years, in time', june, worker('1963-07-15'), '2028-07-15', 5],
    [
      'ten, once those are out of time',
      june,
      worker('1968-04-17'),
      '2033-06-03',
      10,
    ],
    ['UK Ancestry', december, ancestry, '2032-03-14', 5],
    ['UK Ancestry, from June', june, ancestry, '2032-03-14', 5],
    [
      'Global Talent',
      december,
      at65(ep('GLOBAL_TALENT', '2023-04-04', '2028-12-31', prize), {}),
      '2029-03-14',
      3,
    ],
    [
      'the 10-year partner route',
      december,
      at65(
        ep('FAMILY_PARTNER_OR_PARENT', '2016-04-04', '2028-12-31', tenYears),
        {
          relationships: [
            { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
          ],
        },
      ),
      '2029-03-14',
      10,
    ],
  ] as [string, string, PersonTimeline, string, number][])(
    'waits for that day: %s',
    (_, asked, timeline, date, years) => {
      const law = assess(asked, { timeline });
      expect(law).toMatchObject({ earliestDate: date, pathwayYears: years });
      expect(law.summary).toContain('岁，免英语和 Life in the UK，所以这里');
      expectHolds(asked, { timeline });
    },
  );

  test('an earlier day still to be met stays, with the reminder', () => {
    // In December B1 is still enough, so the level is only asked for by then.
    for (const [born, reminder] of [
      ['1968-04-17', '技术工作者（10 年），2033-06-03 起可以递交'],
      ['1963-07-15', '等到 2028-07-15 再递交的话'],
    ]) {
      const law = assess(december, { timeline: worker(born) });
      expect(law).toMatchObject({
        earliestDate: '2028-06-03',
        pathwayYears: 5,
      });
      expect(law.summary).toContain(reminder);
    }
    // Nor does an answer not given yet move the date.
    const unanswered = assess(june, {
      timeline: worker('1963-07-15', { english: undefined }),
    });
    expect(unanswered.earliestDate).toBe('2028-06-03');
    expect(unanswered.summary).toContain('等到 2028-07-15 再递交的话');
  });

  test('the day that meeting the level would give is told, with or without a date', () => {
    const note = (dateOfBirth: string, locale?: 'en') =>
      assess(june, { timeline: worker(dateOfBirth), locale }).summary;
    const five =
      '达到 B2 的话，技术工作者（5 年）2028-06-03 就可以递交；还要确认：Skilled Worker 5 年定居的一次性申请机会（HC 791）。';
    expect(note('1968-04-17')).toBe(
      `${five}2033-06-03 时你已满 65 岁，免英语和 Life in the UK，所以这里按这一天算。`,
    );
    const young = assess(june, { timeline: worker('1986-04-17') });
    expect(young.outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(young).not.toHaveProperty('earliestDate');
    expect(young.summary).toBe(five);
    expect(note('1986-04-17', 'en')).toBe(
      'With B2 English you could apply under Skilled Worker (5 years) from 2028-06-03. Still to confirm: One-off opportunity for Skilled Worker settlement after 5 years (HC 791).',
    );
  });

  test('a later route without an English requirement is used, and why', () => {
    const law = assess(june, {
      timeline: person(
        [
          ep('STUDENT', '2017-09-01', '2025-01-31'),
          ep('INNOVATOR_FOUNDER', '2025-02-01', '2028-12-31'),
        ],
        b1,
      ),
    });
    expect(law).toMatchObject({ earliestDate: '2028-01-04', pathwayYears: 3 });
    expect(law.summary).toBe(
      '达到 B2 的话，长居 2027-08-04 就可以递交。创新创始人没有英语要求，所以这里按它算。',
    );
  });
});

describe('a principal who settles before their dependants (§24)', () => {
  const child = { dateOfBirth: '2015-01-01' };
  const student = ep('STUDENT', '2017-09-01', '2023-07-31');
  const held = (
    route: ImmigrationEpisode['route'],
    extra: Partial<ImmigrationEpisode>,
    from = '2023-08-01',
  ) => ep(route, from, '2028-12-31', extra);
  const british = {
    relationships: [
      {
        type: 'PARTNER' as const,
        otherPartyStatus: 'BRITISH_CITIZEN' as const,
      },
    ],
  };
  // Ten years of residence come first for the principal, on 2027-08-04.
  const [worker, talent, spouse] = [
    person([student, held('SKILLED_WORKER', engineer)]),
    person([
      ep('STUDENT', '2017-09-01', '2025-07-31'),
      held('GLOBAL_TALENT', prize, '2025-08-01'),
    ]),
    person([student, held('FAMILY_PARTNER_OR_PARENT', tenYears)], british),
  ];

  test.each([
    [
      'a Skilled Worker partner, after five years of their own',
      person([held('SKILLED_WORKER', partnerOf)]),
      worker,
      ['2028-07-04', 5],
      ['CL-SW-PARTNER-5Y', 'SW 39.1(b)'],
    ],
    [
      'a Skilled Worker child',
      person([held('SKILLED_WORKER', childOf)], child),
      worker,
      ['2027-08-04', 10],
      ['CL-SW-CHILD', 'SW 39.1(b)'],
    ],
    [
      'a Global Talent partner',
      person([held('GLOBAL_TALENT', partnerOf, '2025-08-01')]),
      talent,
      ['2030-07-04', 5],
      ['CL-GT-DEPENDANT', 'GT 27.1(b)'],
    ],
    [
      'a Global Talent child',
      person([held('GLOBAL_TALENT', childOf, '2025-08-01')], child),
      talent,
      ['2027-08-04', 10],
      ['CL-GT-DEPENDANT', 'GT 27.1(b)'],
    ],
    [
      'the child of a 10-year partner',
      person([held('FAMILY_PARTNER_OR_PARENT', childOf)], child),
      spouse,
      ['2027-08-04', 10],
      ['CL-FAMILY-CHILD', 'SETF 12.1(b)'],
    ],
  ] as [
    string,
    PersonTimeline,
    PersonTimeline,
    [string, number],
    [string, string],
  ][])(
    'under Long Residence: %s',
    (_, timeline, principal, [date, years], [id, paragraph]) => {
      const family = { timeline, principal };
      const law = assess(december, family);
      expect(law).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: date,
        pathwayYears: years,
        principalSettles: '2027-08-04',
      });
      expect(law.decidedBy).toContain(id);
      const { explanation, assumptions } = law.rule(id)!;
      expect(explanation).toContain(
        '主申请人按长居（Long Residence）最早可于 2027-08-04 申请定居',
      );
      expect(explanation).toContain(date);
      expect(explanation).toContain(paragraph);
      expect(assumptions!.at(-1)).toContain(
        '假设主申请人自 2027-08-04 起递交定居申请',
      );
      expectHolds(december, family);
      // The comparison on that day says so.
      const then = onDay(date, december, family);
      expect(then.summary).toContain(
        `这里假设主申请人已于 2027-08-04 先定居（${paragraph}）`,
      );
      expect(then.rule(id)?.explanation).toContain(
        '按主申请人已于 2027-08-04 先定居计算',
      );
      const en = assess(december, { ...family, locale: 'en' });
      expect(en.rule(id)?.explanation).toContain(
        'The principal applicant can apply for settlement under Long Residence from 2027-08-04.',
      );
    },
  );

  test('not where the principal holds another permission by then', () => {
    const law = assess(december, {
      timeline: person([held('SKILLED_WORKER', partnerOf)]),
      principal: person([
        student,
        ep('SKILLED_WORKER', '2023-08-01', '2027-06-30', engineer),
        ep('INNOVATOR_FOUNDER', '2027-07-01', '2030-06-30'),
      ]),
    });
    expect(law.earliestDate).toBe('2033-07-04');
    expect(law.decidedBy).toContain('CL-LR-RESIDENCE-10Y');
    expect(law.principalSettles).toBeUndefined();
  });

  test('as a Skilled Worker, where the partner’s own five years start again', () => {
    // Five years are complete from 2026, but a trip of eight months starts
    // them again; the principal’s window has closed by 2033.
    const family = {
      timeline: person([held('SKILLED_WORKER', partnerOf, '2021-01-01')], {
        absences: [{ from: '2027-09-01', to: '2028-04-30' }],
      }),
      principal: person([held('SKILLED_WORKER', engineer)]),
    };
    expect(assess(december, family)).toMatchObject({
      earliestDate: '2033-04-02',
      pathwayYears: 5,
      principalSettles: '2028-07-04',
    });
    expectHolds(december, family);
  });

  test('after ten years, where they cannot apply together on the partner’s day', () => {
    // £49,715 is below the threshold after five years, not after ten.
    const asked = '2027-02-10';
    const job = {
      socCode: '2136',
      salary: 49715,
      skilledWorkerRowE: { date: asked, qualifying: false },
    };
    const family = {
      timeline: person([held('SKILLED_WORKER', partnerOf, '2024-05-14')]),
      principal: person([held('SKILLED_WORKER', job, '2018-04-03')], {
        absences: [{ from: '2029-03-01', to: '2029-08-01' }],
      }),
    };
    const law = assess(asked, family);
    expect(law).toMatchObject({
      earliestDate: '2029-04-16',
      principalSettles: '2028-03-06',
    });
    expect(law.rule('CL-SW-PARTNER-5Y')?.explanation).toContain(
      '主申请人按 10 年最早可于 2028-03-06 申请定居',
    );
    expectHolds(asked, family);
  });
});

describe('a principal known to be short on English (§23)', () => {
  const partner = (extra: Partial<PersonTimeline> = {}) =>
    person(
      [ep('SKILLED_WORKER', '2023-08-01', '2028-12-31', partnerOf)],
      extra,
    );
  const principal = (extra: Partial<PersonTimeline> = {}) =>
    person([ep('SKILLED_WORKER', '2023-08-01', '2028-12-31', engineer)], {
      ...b1,
      ...extra,
    });

  test('the dependant is told the day the principal’s English would give', () => {
    const law = assess(june, { timeline: partner(), principal: principal() });
    expect(law).toMatchObject({ earliestDate: '2033-07-04', pathwayYears: 10 });
    expect(law.summary).toBe(
      '主申请人达到 B2 的话，你 2028-07-04 就可以递交。',
    );
    // That is the day with a principal at B2.
    expect(
      assess(june, {
        timeline: partner(),
        principal: principal({ english: { cefrLevel: 'B2' } }),
      }).earliestDate,
    ).toBe('2028-07-04');
    // Both of them short: what each of them needs.
    expect(
      assess(june, {
        timeline: partner({ ...b1, lifeInTheUk: undefined }),
        principal: principal(),
        locale: 'en',
      }).summary,
    ).toContain(
      'If the principal applicant has B2 English and you have B2 English and the Life in the UK test, you could apply from 2028-07-04.',
    );
  });

  test('no word of it where it would not bring the day forward', () => {
    const settled = [
      ep('STUDENT', '2017-09-01', '2023-07-31'),
      ep('SKILLED_WORKER', '2023-08-01', '2028-12-31', partnerOf),
    ];
    for (const extra of [{}, b1])
      expect(
        assess(june, {
          timeline: person(settled, extra),
          principal: principal(),
        }).summary ?? '',
      ).not.toContain('主申请人');
    // With their pay not given, more than English is missing on a day that has
    // come already.
    const unpaid = { socCode: '2136', salary: undefined };
    expect(
      assess(june, {
        timeline: partner(),
        principal: person(
          [ep('SKILLED_WORKER', '2021-08-01', '2028-12-31', unpaid)],
          b1,
        ),
      }).summary,
    ).toBe('主申请人达到 B2 的话，你 2031-07-04 就可以递交。');
  });

  test('one who waits until 65 does not hold the partner back further', () => {
    const family = {
      timeline: partner(),
      principal: person(
        [
          ep('STUDENT', '2019-09-01', '2023-07-31'),
          ep('SKILLED_WORKER', '2023-08-01', '2028-12-31', engineer),
        ],
        { dateOfBirth: '1965-03-01', ...b1 },
      ),
    };
    const law = assess(june, family);
    expect(law).toMatchObject({
      earliestDate: '2030-03-01',
      pathwayYears: 5,
      principalSettles: '2030-03-01',
    });
    expect(law.summary).toBe(
      '主申请人达到 B2 的话，你 2028-07-04 就可以递交。2030-03-01 时主申请人已满 65 岁，免英语和 Life in the UK，所以这里按这一天算。',
    );
    expectHolds(june, family);

    // Grown up by then, a child at B1 can come under the 15-year exception.
    const child = assess(june, {
      timeline: person(
        [
          ep('STUDENT', '2017-09-29', '2025-09-27', childOf),
          ep('SKILLED_WORKER', '2025-09-28', '2028-12-31', childOf),
        ],
        { dateOfBirth: '2008-06-11', ...b1 },
      ),
      principal: family.principal,
    });
    expect(child).toMatchObject({
      earliestDate: '2032-09-29',
      principalSettles: '2030-03-01',
    });
    expect(child.summary).toContain('2032-09-29 时你在英国已满 15 年');
  });

  test('settling first does not cost a partner at B1 the day both could apply', () => {
    // Away for two years, the principal could only apply again from 2035-12-03,
    // when the partner can come under the 15-year exception.
    const law = assess(june, {
      timeline: person(
        [
          ep('STUDENT', '2020-09-01', '2026-05-31', partnerOf),
          ep('GLOBAL_TALENT', '2026-06-01', '2031-05-31', partnerOf),
        ],
        b1,
      ),
      principal: person(
        [ep('GLOBAL_TALENT', '2024-08-01', '2029-07-31', prize)],
        {
          absences: [{ from: '2031-01-01', to: '2032-12-31' }],
        },
      ),
    });
    expect(law).toMatchObject({
      earliestDate: '2035-09-01',
      principalSettles: '2027-07-04',
    });
  });
});

describe('what the principal still needs: the same on the result and on that day (§24)', () => {
  const child = { dateOfBirth: '2015-01-01' };
  const held = (
    route: ImmigrationEpisode['route'],
    extra: Partial<ImmigrationEpisode>,
  ) => ep(route, '2024-08-01', '2029-12-31', extra);
  const five = { familyPermission: 'PARTNER_FIVE_YEAR' } as const;
  const spouse = {
    relationships: [
      { type: 'PARTNER' as const, otherPartyStatus: 'SETTLED' as const },
    ],
    cashSavings: 100000,
  };
  const items = (text: string) =>
    [...text.matchAll(/「([^」]+)」/g)].map((m) => m[1]);
  const [english, test_] = ['定居英语要求', '通过 Life in the UK 考试'];

  test.each([
    [
      'CL-SW-PARTNER-5Y',
      person([held('SKILLED_WORKER', partnerOf)]),
      person([held('SKILLED_WORKER', engineer)]),
    ],
    [
      'CL-SW-CHILD',
      person([held('SKILLED_WORKER', childOf)], child),
      person([held('SKILLED_WORKER', engineer)]),
    ],
    [
      'CL-GT-DEPENDANT',
      person([held('GLOBAL_TALENT', partnerOf)]),
      person([held('GLOBAL_TALENT', prize)]),
    ],
    [
      'CL-GT-DEPENDANT',
      person([held('GLOBAL_TALENT', childOf)], child),
      person([held('GLOBAL_TALENT', prize)]),
    ],
    [
      'CL-FAMILY-CHILD',
      person([held('FAMILY_PARTNER_OR_PARENT', childOf)], child),
      person([held('FAMILY_PARTNER_OR_PARENT', tenYears)], spouse),
    ],
    [
      'CL-FAMILY-CHILD',
      person([held('FAMILY_PARTNER_OR_PARENT', childOf)], child),
      person([held('FAMILY_PARTNER_OR_PARENT', five)], spouse),
    ],
    [
      'CL-HKBNO-DEPENDANT',
      person([held('HONG_KONG_BNO', childOf)], child),
      person([held('HONG_KONG_BNO', {})]),
    ],
    [
      'CL-HKBNO-DEPENDANT',
      person([
        held('HONG_KONG_BNO', { role: 'DEPENDANT', dependantOf: 'RELATIVE' }),
      ]),
      person([held('HONG_KONG_BNO', {})]),
    ],
  ] as [string, PersonTimeline, PersonTimeline][])(
    '%s, %#',
    (id, timeline, principal) => {
      const met = assess(december, { timeline, principal });
      const date = met.earliestDate!;
      expect(items(met.rule(id)!.explanation)).toEqual([]);
      const level = principal.episodes[0].route === 'HONG_KONG_BNO' ? a2 : b1;
      for (const [answers, open, inBetween] of [
        [{ english: undefined }, [english], '待确认'],
        [
          { english: undefined, lifeInTheUk: undefined },
          [english, test_],
          '待确认',
        ],
        // Enough today, or not (Hong Kong BN(O) stays at B1), but not then.
        [level, [english], '还没有满足或确认'],
      ] as [Partial<PersonTimeline>, string[], string][]) {
        const family = { timeline, principal: { ...principal, ...answers } };
        const now = assess(december, family);
        if (answers === a2) {
          // Without a date for the principal there is none for them.
          expect(items(now.rule(id)!.explanation)).toEqual(open);
          expect(now.rule(id)!.explanation).toContain(inBetween);
          continue;
        }
        // Neither the conclusion nor the date changes.
        expect(now).toMatchObject({
          outcome: 'LIKELY_NOT_ELIGIBLE',
          earliestDate: date,
        });
        expect(now.rule(id)).toMatchObject({
          status: 'UNKNOWN',
          explanation: expect.stringContaining('前提是主申请人'),
        });
        expect(items(now.rule(id)!.explanation)).toEqual(open);
        const then = onDay(date, december, family).rule(id)!;
        expect(then.explanation).toContain(inBetween);
        expect(then.explanation).not.toMatch(/[\w)]路线/);
        expect(items(then.explanation)).toEqual(open);
      }
      expect(
        assess(december, {
          timeline,
          principal: { ...principal, english: undefined },
          locale: 'en',
        }).rule(id)!.explanation,
      ).toMatch(/if the principal applicant’s “[^”]+” can be met or confirmed/);
    },
  );

  test('whether the principal was refused is one of them, once it is asked', () => {
    const family = {
      timeline: person([held('SKILLED_WORKER', partnerOf)]),
      principal: person([held('SKILLED_WORKER', engineer)]),
    };
    const oneOff = 'Skilled Worker 5 年定居的一次性申请机会（HC 791）';
    const text = ({ rule }: ReturnType<typeof assess>) =>
      items(rule('CL-SW-PARTNER-5Y')!.explanation);
    expect(text(assess(december, family))).toEqual([]);
    const now = assess(june, family);
    expect(text(now)).toEqual([oneOff]);
    const date = now.earliestDate!;
    expect(text(onDay(date, june, family, {}))).toEqual([oneOff]);
    expect(text(onDay(date, june, family))).toEqual([]);
  });

  test('none, where another route of the principal’s leaves nothing open by then', () => {
    // Their five years need their pay; ten years of residence do not.
    const family = {
      timeline: person([
        ep('SKILLED_WORKER', '2025-02-01', '2029-12-31', partnerOf),
      ]),
      principal: person([
        ep('STUDENT', '2019-09-01', '2023-07-31'),
        ep('SKILLED_WORKER', '2023-08-01', '2029-12-31', {
          socCode: '2136',
        }),
      ]),
    };
    expect(assess(december, { timeline: family.principal }).earliestDate).toBe(
      '2028-07-04',
    );
    const law = assess(december, family);
    expect(law).toMatchObject({
      earliestDate: '2030-01-04',
      principalSettles: '2029-08-04',
    });
    expect(items(law.rule('CL-SW-PARTNER-5Y')!.explanation)).toEqual([]);
    expectHolds(december, family);
  });
});

describe('a past UK Ancestry permission: later filing days (CR 1.1(d), CR 3.2)', () => {
  // Five years by the expiry on 2022-08-31. Each 12 months ends on the
  // application's own day of the year, as the permission is from before 2018.
  const switched = (...absences: PersonTimeline['absences']) =>
    person(
      [
        ep('UK_ANCESTRY', '2017-08-01', '2022-08-31'),
        ep('SKILLED_WORKER', '2022-09-01', '2027-10-31', engineer),
      ],
      { absences },
    );
  // 90 and 120 whole days: 60 of the first and all of the second fall in the
  // 12 months to 1 December.
  const trips = [
    { from: '2019-11-01', to: '2020-01-31' },
    { from: '2020-06-01', to: '2020-09-30' },
  ];

  test('the first day on which no 12 months have too many days abroad', () => {
    const timeline = switched(...trips);
    const today = assess('2026-11-04', { timeline });
    expect(today).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2026-12-01',
      pathwayYears: 5,
    });
    const text = today.rule('CL-ANCESTRY-RESIDENCE-5Y')!.explanation;
    expect(text).toContain('有一个 12 个月离境超过 180 天');
    expect(text).toContain('最早 2026-12-01 申请');
    expect(assess('2026-11-30', { timeline }).outcome).toBe(
      'LIKELY_NOT_ELIGIBLE',
    );
    expect(assess('2026-12-01', { timeline })).toMatchObject({
      outcome: 'LIKELY_ELIGIBLE',
      pathwayYears: 5,
    });
    // From 31 August the two trips are too close together again.
    const on = (date: string) =>
      assess(date, { timeline }).rule('CL-ANCESTRY-RESIDENCE-5Y')!.status;
    expect([on('2027-08-30'), on('2027-08-31')]).toEqual(['PASS', 'FAIL']);
    expect(
      assess('2026-11-04', { timeline, locale: 'en' }).rule(
        'CL-ANCESTRY-RESIDENCE-5Y',
      )!.explanation,
    ).toContain('from 2026-12-01 at the earliest');
  });

  test('none, where every day of the year leaves one', () => {
    const law = assess('2026-11-04', {
      timeline: switched({ from: '2019-06-01', to: '2020-06-30' }),
    });
    expect(law.decidedBy).not.toContain('CL-ANCESTRY-RESIDENCE-5Y');
  });
});

test('what is still to be met names one application day, not the next one too', () => {
  for (const job of [
    { socCode: '2136' },
    { socCode: '6135', salary: 26000 },
    { socCode: '2211', salary: 60000 },
  ]) {
    const law = assess(december, {
      timeline: person([ep('SKILLED_WORKER', '2024-08-01', '2027-07-31', job)]),
    });
    expect(law.earliestDate).toBe('2029-07-04');
    const open = law.assumptions.filter((a) => a.includes('仍待满足或确认'));
    expect(open.join('')).toContain('预计申请日 2029-07-04 仍待满足或确认：');
    expect(
      [...open, ...law.rules.map((r) => r.explanation)].join(''),
    ).not.toContain('2029-07-05');
  }
});

describe('a projected five-year filing takes no application as refused, and says so (§24)', () => {
  const held = (extra: Partial<ImmigrationEpisode>, from = '2023-08-01') =>
    ep('SKILLED_WORKER', from, '2029-12-31', extra);
  const worker = person([held(engineer)]);
  const said = (asked: string, family: Family) =>
    assess(asked, family).assumptions.filter((a) =>
      /没有 Skilled Worker 定居申请被拒过|applications has been refused/.test(
        a,
      ),
    );
  const theirs =
    '主申请人推算在 2028-07-04 按 5 年申请定居，这里假设到那时主申请人没有 Skilled Worker 定居申请被拒过：2027-01-27 起递交的申请被拒过的，不能再按 5 年申请（SW 19.2(e)(i)）。';

  test.each([
    [
      'their own',
      { timeline: worker },
      '推算在 2028-07-04 按 5 年申请定居，这里假设到那时没有 Skilled Worker 定居申请被拒过：2027-01-27 起递交的申请被拒过的，不能再按 5 年申请（SW 19.2(e)(i)）。',
    ],
    [
      'the principal’s, together',
      { timeline: person([held(partnerOf)]), principal: worker },
      theirs,
    ],
    [
      'the principal’s, before the partner',
      { timeline: person([held(partnerOf, '2025-02-01')]), principal: worker },
      theirs,
    ],
    [
      'the principal’s, with a child',
      {
        timeline: person([held(childOf)], { dateOfBirth: '2015-01-01' }),
        principal: worker,
      },
      theirs,
    ],
  ] as [string, Family, string][])('%s', (_, family, text) => {
    expect(said(december, family)).toEqual([text]);
    expect(said(december, { ...family, locale: 'en' })).toHaveLength(1);
    // Once it is asked, it is to be confirmed instead.
    expect(said(june, family)).toEqual([]);
  });

  test('not where a refusal would not matter', () => {
    // Entirely in Table 3 jobs (SW 21.3), and before the reform.
    const nurse = person([held({ socCode: '2211', salary: 60000 })]);
    expect(said(december, { timeline: nurse })).toEqual([]);
    expect(
      said(december, { timeline: person([held(partnerOf)]), principal: nurse }),
    ).toEqual([]);
    const sooner = person([held(engineer, '2022-01-15')]);
    expect(assess(december, { timeline: sooner }).outcome).toBe(
      'LIKELY_ELIGIBLE',
    );
    expect(said(december, { timeline: sooner })).toEqual([]);
  });
});

describe('the earnings of a care worker (SW 23A.5–23A.7)', () => {
  const date = '2028-03-01';
  const carer = (answers?: PersonTimeline['skilledWorkerFiveYear']) =>
    person(
      [
        ep('SKILLED_WORKER', '2023-03-01', '2028-12-31', {
          socCode: '6135',
          salary: 28000,
        }),
      ],
      { skilledWorkerFiveYear: answers },
    );

  test.each([
    [
      true,
      'PASS',
      '经适用的调整后达到 £25,000 的要求（',
      'reach £25,000 after any adjustment that applies',
    ],
    [
      false,
      'FAIL',
      '经适用的调整后仍未达到 £25,000 的要求（',
      'do not reach £25,000, even after any adjustment that applies',
    ],
    [
      undefined,
      'UNKNOWN',
      '经适用的调整后是否达到 £25,000 的要求待确认',
      'is to be confirmed, after any adjustment that applies',
    ],
  ] as const)(
    'an answer of %s is about the requirement as adjusted',
    (careEarnings, status, zh, en) => {
      const timeline = carer({ date, refused: false, careEarnings });
      const said = (locale?: 'en') =>
        assess(date, { timeline, locale }).rule('CL-SW-FIVE-YEAR')!;
      expect(said().status).toBe(status);
      expect(said().explanation).toContain(zh);
      expect(said('en').explanation).toContain(en);
    },
  );

  test('they are not asked about once five years are out of time', () => {
    // Held on 2027-01-27, the permission runs until 2027-06-30.
    const timeline = person([
      ep('SKILLED_WORKER', '2022-01-15', '2027-06-30', {
        socCode: '6135',
        salary: 28000,
      }),
      ep('SKILLED_WORKER', '2027-07-01', '2030-06-30', {
        socCode: '6135',
        salary: 28000,
      }),
    ]);
    const asked = (date: string) => skilledWorkerFiveYearFields(timeline, date);
    expect(asked('2027-06-30')).toMatchObject({ careEarnings: true });
    expect(asked('2027-07-01')).toBeUndefined();
    // Whatever the answer, it is ten years now.
    const on = (careEarnings?: boolean) =>
      assess('2027-07-01', {
        timeline: {
          ...timeline,
          skilledWorkerFiveYear: { date: '2027-07-01', careEarnings },
        },
      });
    for (const answer of [undefined, true, false]) {
      expect(on(answer).earliestDate).toBe('2031-12-18');
      expect(on(answer).rule('CL-SW-ONE-OFF')!.status).toBe('FAIL');
      expect(on(answer).rule('CL-SW-FIVE-YEAR')!.explanation).toContain(
        '5 年申请的期限已过，所以没有再问 12 个月的收入',
      );
    }
  });
});

describe('what the Hong Kong BN(O) note says first (§23)', () => {
  const bno = (from: string, to: string) => ep('HONG_KONG_BNO', from, to);
  const student = ep('STUDENT', '2017-09-01', '2023-01-31');
  const both = [student, bno('2023-02-01', '2028-02-01')];
  const none = { lifeInTheUk: undefined };
  const note = (timeline: PersonTimeline, locale?: 'en') =>
    assess(december, { timeline, locale }).summary;

  test('that both routes need Life in the UK, before their English', () => {
    const lead = '长居和 BN(O) 都要通过 Life in the UK，这一项还没有填。';
    expect(note(person(both, { ...b1, ...none }))).toBe(
      `${lead}达到 B2 的话，长居 2027-08-04 就可以递交。按现行规则，BN(O) 有 B1 就够，所以这里按它算。`,
    );
    expect(note(person(both, { english: undefined, ...none }))).toBe(
      `${lead}英语还没有填：长居要 B2；BN(O) 只要 B1，2028-01-04 起可以递交。`,
    );
    expect(note(person(both, { ...a2, ...none }))).toBe(
      `${lead}达到 B2 的话，长居 2027-08-04 就可以递交；只到 B1 的话，BN(O) 2028-01-04 起可以递交。`,
    );
    expect(note(person(both, { ...b1, ...none }), 'en')).toBe(
      'Long Residence and BN(O) both need the Life in the UK test, which is not filled in. With B2 English you could apply under Long Residence from 2027-08-04. Under the current rules B1 is enough for BN(O), so this result uses it.',
    );
  });

  test('nothing on Life in the UK where it is passed or exempt', () => {
    for (const lifeInTheUk of [{ passed: true }, { exempt: true }] as const)
      expect(note(person(both, { ...b1, lifeInTheUk }))).toBe(
        '达到 B2 的话，长居 2027-08-04 就可以递交。按现行规则，BN(O) 有 B1 就够，所以这里按它算。',
      );
    // Nor anything at all where English is no question.
    expect(
      note(person(both, { english: { exempt: true }, ...none })),
    ).toBeUndefined();
  });

  test('not of a route that waits for the 15-year exception, which can cover it', () => {
    const partner = { role: 'DEPENDANT', dependantOf: 'PARTNER' } as const;
    const { summary } = assess(december, {
      timeline: person(
        [
          ep('STUDENT', '2014-03-01', '2021-05-31', partner),
          ep('HONG_KONG_BNO', '2021-06-01', '2030-05-31', partner),
        ],
        { ...a2, ...none },
      ),
      principal: person([bno('2024-06-01', '2029-05-31')]),
    });
    expect(summary).toMatch(
      /^达到 B1 并通过 Life in the UK 的话，BN\(O\) 现在就可以递交。.*2029-03-01 时你在英国已满 15 年/,
    );
  });

  test('the B2 expected from March 2028, next to B1 and before the age of 65', () => {
    const timeline = person([bno('2023-06-01', '2028-06-01')], {
      dateOfBirth: '1964-04-01',
      ...a2,
    });
    expect(note(timeline)).toBe(
      '达到 B1 的话，BN(O) 2028-05-04 就可以递交。内政部预计 2028 年 3 月起 BN(O) 定居要 B2 英语，已持签证的人也一样；真改了，B1 就不够。2029-04-01 时你已满 65 岁，免英语和 Life in the UK，所以这里按这一天算。',
    );
    expect(note(timeline, 'en')).toBe(
      'With B1 English you could apply under BN(O) from 2028-05-04. The Home Office expects BN(O) settlement to need B2 English from March 2028, including for people who already hold the visa; once the rules change, B1 will not be enough. You will be 65 by 2029-04-01 and exempt from English and Life in the UK, so this result uses that day.',
    );
    // The same where the level has not been filled in.
    expect(note({ ...timeline, english: undefined })).toMatch(
      /（要 B1）。内政部预计 .*B1 就不够。等到 2029-04-01 再递交的话/,
    );
  });
});

describe('what a projected date rests on', () => {
  const basis = (over: Partial<PersonTimeline>, locale?: 'en') =>
    assess(december, {
      timeline: person(
        [
          ep('SKILLED_WORKER', '2023-07-01', '2028-12-31', {
            socCode: '2136',
            salary: 60000,
          }),
        ],
        over,
      ),
      locale,
    });
  const said = (over: Partial<PersonTimeline>, locale?: 'en') =>
    basis(over, locale).assumptions.filter((a) =>
      /起持续居留|projected on the basis/.test(a),
    );

  test('English known to fall short by then is named, not taken as met', () => {
    expect(basis(b1)).toMatchObject({ earliestDate: '2028-06-03' });
    expect(basis(b1).rule('CL-ENGLISH')!.status).toBe('FAIL');
    expect(said(b1)).toEqual([
      '这个日期按"自 2023-07-01 起持续居留、收入等状况不变"推算，不是对未来的保证。现在填的英语不够，到那天还要达到 B2。',
    ]);
    expect(said({ ...b1, lifeInTheUk: undefined }, 'en')).toEqual([
      'This date is projected on the basis that residence continues from 2023-07-01 and that earnings and other circumstances stay the same; it is not a guarantee about the future. The English level given is not enough: by then you also need B2 English and the Life in the UK test.',
    ]);
  });

  test('otherwise the other requirements are taken as still met', () => {
    for (const over of [{}, { english: undefined }])
      expect(said(over)).toEqual([
        '这个日期按"自 2023-07-01 起持续居留、收入等状况不变、其余要求届时仍满足"推算，不是对未来的保证。',
      ]);
    expect(said({}, 'en')).toEqual([
      'This date is projected on the basis that residence continues from 2023-07-01, that earnings and other circumstances stay the same, and that the other requirements are still met then; it is not a guarantee about the future.',
    ]);
  });
});

describe('the salary on the projected day (SW 24.3)', () => {
  const sw = (from: string, to: string, salary: number, socCode = '2136') =>
    ep('SKILLED_WORKER', from, to, { socCode, salary });

  test('a rise that has been granted counts, and the text says of which day', () => {
    const timeline = person([
      sw('2022-02-01', '2026-12-31', 32000),
      sw('2027-01-01', '2031-12-31', 55000),
    ]);
    const law = assess('2026-12-29', { timeline });
    expect(law).toMatchObject({ pathwayYears: 5, earliestDate: '2027-01-04' });
    const shown = (id: string) => law.rule(id)!;
    for (const id of ['CL-SW-SALARY', 'CL-SW-GOING-RATE']) {
      expect(law.decidedBy).toContain(id);
      expect(shown(id).status).toBe('PASS');
      expect(shown(id).explanation).toMatch(
        /^按预计申请日 2027-01-04 判断：.*年薪 £55,000/,
      );
      // Nor what is short today: the five years are not complete anyway.
      expect(shown(id).explanation).not.toContain('当前');
    }
    expect(
      assess('2026-12-29', { timeline, locale: 'en' }).rule('CL-SW-SALARY')!
        .explanation,
    ).toMatch(
      /^Assessed for the projected application on 2027-01-04\. The salary of £55,000 meets /,
    );
    // Of what the date rests on, only the residence is still to come.
    expect(law.decidedBy!.filter((id) => shown(id).status === 'FAIL')).toEqual([
      'CL-SW-RESIDENCE-5Y',
    ]);
  });

  test('where only the pay is short today, that is said as well', () => {
    const timeline = person([
      sw('2021-06-01', '2026-12-31', 32000),
      sw('2027-01-01', '2031-12-31', 55000),
    ]);
    const on = (locale?: 'en') => assess('2026-12-03', { timeline, locale });
    const law = on();
    expect(law).toMatchObject({ pathwayYears: 5, earliestDate: '2027-01-01' });
    expect(law.rule('CL-SW-RESIDENCE-5Y')!.status).toBe('PASS');
    expect(law.rule('CL-SW-GOING-RATE')).toMatchObject({
      status: 'PASS',
      explanation:
        '按预计申请日 2027-01-01 判断：SOC 2136 的 going rate（row C, Table 2: £34,500；row D, Table 2: £34,500）；年薪 £55,000，已达到。2026-12-03 还没有满足或确认：SOC 2136 的 going rate（row C, Table 2: £34,500；row D, Table 2: £34,500）；当前年薪 £32,000，低于要求。',
    });
    expect(on('en').rule('CL-SW-GOING-RATE')!.explanation).toMatch(
      /the salary of £55,000 meets it\. Not yet met or confirmed on 2026-12-03: .*the current salary of £32,000 is below it\.$/,
    );
    // Enough today already: nothing to add.
    expect(law.rule('CL-SW-SALARY')!.explanation).not.toContain('还没有满足');
  });

  describe('a salary known to be too low by then', () => {
    // A long trip starts the ten years again; by their end the thresholds for
    // permission from before April 2024 no longer apply (SW 4.2(b)(ii)).
    const on = (salary: number, over: Partial<PersonTimeline> = {}) =>
      person([sw('2023-06-01', '2028-05-31', salary)], {
        absences: [{ from: '2025-01-01', to: '2025-09-01' }],
        ...over,
      });
    const asked = '2027-03-01';
    const byLongResidence = ['CL-ENGLISH', 'CL-KOL', 'CL-LR-RESIDENCE-10Y'];

    test('does not carry a date', () => {
      const timeline = on(36000);
      const now = assess(asked, { timeline });
      expect(now).toMatchObject({
        pathwayYears: 10,
        earliestDate: '2035-08-04',
        decidedBy: byLongResidence,
      });
      const then = onDay('2035-08-04', asked, { timeline });
      expect(then).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        decidedBy: byLongResidence,
      });
      expect(then.rule('CL-SW-GOING-RATE')!.status).toBe('FAIL');
      // Enough on both days: the Skilled Worker route.
      const enough = assess(asked, { timeline: on(45000) });
      expect(enough.earliestDate).toBe('2035-08-04');
      expect(enough.decidedBy).toContain('CL-SW-GOING-RATE');
    });

    test('is the reason given, with the amounts, also where no date is left', () => {
      // Long Residence needs English today already, so A2 gives it no date.
      const timeline = on(36000, a2);
      const now = assess(asked, { timeline });
      expect(now.outcome).toBe('LIKELY_NOT_ELIGIBLE');
      expect(now.earliestDate).toBeUndefined();
      expect(now.summary).toBe('达到 B2 的话，长居 2035-08-04 就可以递交。');
      const zh =
        '按技术工作者（10 年）最早的申请日 2035-08-04 判断：SOC 2136 的 going rate（row A, Table 1: £41,200；row B, Table 1: £41,200）；年薪 £36,000，低于要求。';
      for (const law of [now, assess(asked, { timeline: on(36000) })])
        expect(law.rule('CL-SW-GOING-RATE')).toMatchObject({
          status: 'FAIL',
          explanation: zh,
        });
      expect(
        assess(asked, { timeline, locale: 'en' }).rule('CL-SW-GOING-RATE')!
          .explanation,
      ).toBe(
        'Assessed for 2035-08-04, the first day to apply as a Skilled Worker (10 years). The going rate for SOC 2136 (row A, Table 1: £41,200; row B, Table 1: £41,200); the salary of £36,000 is below it.',
      );
    });

    test('is not mentioned where another route comes first anyway', () => {
      const first = assess(asked, {
        timeline: person([
          ep('STUDENT', '2020-06-01', '2025-08-31'),
          sw('2025-09-01', '2030-08-31', 36000),
        ]),
      });
      expect(first).toMatchObject({
        earliestDate: '2030-05-04',
        decidedBy: byLongResidence,
      });
      expect(first.rule('CL-SW-GOING-RATE')!.explanation).not.toContain(
        '最早的申请日',
      );
    });
  });
});

describe('a Hong Kong BN(O) child whose parent still has something to meet (HK 57.3)', () => {
  const child = person(
    [
      ep('HONG_KONG_BNO', '2027-08-03', '2030-04-06', {
        role: 'DEPENDANT',
        dependantOf: 'PARENT',
      }),
    ],
    { dateOfBirth: '2013-08-24', english: undefined, lifeInTheUk: undefined },
  );
  const parent = (over: Partial<PersonTimeline>) =>
    person([ep('HONG_KONG_BNO', '2025-04-08', '2030-04-16')], over);

  test.each([
    [{}, 'PASS'],
    [{ lifeInTheUk: undefined }, 'UNKNOWN'],
    [{ ...b1, lifeInTheUk: undefined }, 'UNKNOWN'],
    [{ english: undefined }, 'UNKNOWN'],
  ] as const)('keeps the day they can apply together (%o)', (over, status) => {
    const law = assess('2027-11-12', {
      timeline: child,
      principal: parent(over),
    });
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2030-03-11',
      decidedBy: ['CL-HKBNO-DEPENDANT', 'CL-ENGLISH', 'CL-KOL'],
    });
    expect(law.rule('CL-HKBNO-DEPENDANT')!.status).toBe(status);
    // Under 18 then, so five years of their own do not come into it.
    expect(law.rule('CL-HKBNO-RESIDENCE-5Y')).toBeUndefined();
  });
});

describe('a principal on another route by the dependant’s day (§24)', () => {
  // The dependant is only back, or complete, after the principal has moved on.
  const away = { absences: [{ from: '2027-07-20', to: '2027-08-20' }] };
  const minor = { dateOfBirth: '2014-05-01', ...away };
  const main = (
    route: ImmigrationEpisode['route'],
    from: string,
    extra: Partial<ImmigrationEpisode>,
    next: ImmigrationEpisode,
  ) =>
    person([
      ep('STUDENT', '2017-09-01', addDays(from, -1)),
      ep(route, from, '2027-08-14', extra),
      next,
    ]);
  const worker = ep('SKILLED_WORKER', '2027-08-15', '2032-08-14', engineer);
  const family = (next: ImmigrationEpisode) => ({
    timeline: person(
      [ep('FAMILY_PARTNER_OR_PARENT', '2020-09-01', '2030-08-31', childOf)],
      minor,
    ),
    principal: {
      ...main('FAMILY_PARTNER_OR_PARENT', '2020-09-01', tenYears, next),
      relationships: [
        {
          type: 'PARTNER' as const,
          otherPartyStatus: 'BRITISH_CITIZEN' as const,
        },
      ],
    },
  });

  test.each<[string, string, Family]>([
    ['CL-FAMILY-CHILD', 'to Skilled Worker', family(worker)],
    [
      'CL-FAMILY-CHILD',
      'to the 5-year family route',
      family(
        ep('FAMILY_PARTNER_OR_PARENT', '2027-08-15', '2030-02-14', {
          familyPermission: 'PARTNER_FIVE_YEAR',
        }),
      ),
    ],
    [
      'CL-SW-CHILD',
      'to Innovator Founder',
      {
        timeline: person(
          [ep('SKILLED_WORKER', '2022-09-01', '2030-08-31', childOf)],
          minor,
        ),
        principal: main(
          'SKILLED_WORKER',
          '2022-09-01',
          engineer,
          ep('INNOVATOR_FOUNDER', '2027-08-15', '2030-08-14'),
        ),
      },
    ],
    [
      'CL-GT-DEPENDANT',
      'to Skilled Worker',
      {
        timeline: person(
          [ep('GLOBAL_TALENT', '2024-09-01', '2030-08-31', childOf)],
          minor,
        ),
        principal: main('GLOBAL_TALENT', '2024-09-01', prize, worker),
      },
    ],
  ])('%s: the principal moves %s', (id, _, people) => {
    const law = assess(december, people);
    expect(law).toMatchObject({
      earliestDate: '2027-08-20',
      principalSettles: '2027-08-04',
    });
    const then = onDay('2027-08-20', december, people);
    expect(then.outcome).toBe('LIKELY_ELIGIBLE');
    expect(then.rule(id)).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining(
        '按主申请人已于 2027-08-04 先定居计算',
      ),
    });
  });
});

describe('a date that takes English known to fall short by then says so (§23)', () => {
  const none = { lifeInTheUk: undefined };
  const talent = (over: Partial<PersonTimeline>) =>
    person([ep('GLOBAL_TALENT', '2024-06-01', '2029-05-31', prize)], over);
  const worker = (
    over: Partial<PersonTimeline>,
    extra: Partial<ImmigrationEpisode> = engineer,
  ) => person([ep('SKILLED_WORKER', '2023-07-01', '2028-12-31', extra)], over);
  const spouse = (over: Partial<PersonTimeline> = {}, from = '2023-07-01') =>
    person([ep('SKILLED_WORKER', from, '2029-12-31', partnerOf)], over);
  const note = (family: Family, date: string) => {
    const law = assess(december, family);
    expect(law.earliestDate).toBe(date);
    return law.summary;
  };

  test('their own, on any route', () => {
    const at = (over: Partial<PersonTimeline>, locale?: 'en') =>
      note({ timeline: talent(over), locale }, '2027-05-04');
    expect(at(b1)).toBe('达到 B2 的话，全球人才 2027-05-04 就可以递交。');
    expect(at({ ...b1, ...none })).toBe(
      '达到 B2 并通过 Life in the UK 的话，全球人才 2027-05-04 就可以递交。',
    );
    expect(at(b1, 'en')).toBe(
      'With B2 English you could apply under Global Talent from 2027-05-04.',
    );
    // Only where it is known: not for an answer that has not been given.
    for (const over of [{ english: undefined }, none, {}])
      expect(at(over)).toBeUndefined();
  });

  test('with what else is open, and not twice', () => {
    const nurse = { socCode: '2211', salary: 40000 };
    expect(note({ timeline: worker(b1, nurse) }, '2028-06-03')).toBe(
      '达到 B2 的话，技术工作者（5 年）2028-06-03 就可以递交；还要确认：Skilled Worker 5 年定居的依据与薪资（HC 791）。',
    );
    // The note on the age of 65 says it already.
    const near65 = worker({ ...b1, dateOfBirth: '1963-07-15' });
    expect(note({ timeline: near65 }, '2028-06-03')).toBe(
      '按技术工作者（5 年），英语不够（要 B2）。等到 2028-07-15 再递交的话，你已满 65 岁，免英语和 Life in the UK。',
    );
  });

  test('an earlier route that the same level opens comes first', () => {
    const timeline = person(
      [
        ep('STUDENT', '2017-09-01', '2023-06-30'),
        ep('SKILLED_WORKER', '2023-07-01', '2028-12-31', engineer),
      ],
      a2,
    );
    expect(note({ timeline }, '2028-06-03')).toBe(
      '达到 B2 的话，长居 2027-08-04 就可以递交；技术工作者（5 年）2028-06-03 也可以递交。',
    );
    expect(note({ timeline, locale: 'en' }, '2028-06-03')).toBe(
      'With B2 English you could apply under Long Residence from 2027-08-04; under Skilled Worker (5 years), from 2028-06-03.',
    );
    // A BN(O) child who is an adult by then: B1 for five years of their own.
    const child = person(
      [ep('HONG_KONG_BNO', '2023-07-01', '2028-12-31', childOf)],
      { dateOfBirth: '2009-08-01', ...a2 },
    );
    const principal = person([ep('HONG_KONG_BNO', '2025-07-01', '2030-06-30')]);
    expect(note({ timeline: child, principal }, '2033-06-03')).toBe(
      '达到 B1 的话，BN(O) 2028-06-03 就可以递交；达到 B2 的话，长居 2033-06-03 就可以递交。内政部预计 2028 年 3 月起 BN(O) 定居要 B2 英语，已持签证的人也一样；真改了，B1 就不够。',
    );
  });

  test('the principal’s, where a dependant’s date rests on it', () => {
    const principal = worker(b1);
    const date = '2028-06-03';
    expect(note({ timeline: spouse(), principal }, date)).toBe(
      '主申请人达到 B2 的话，你 2028-06-03 就可以递交。',
    );
    expect(note({ timeline: spouse(), principal, locale: 'en' }, date)).toBe(
      'If the principal applicant has B2 English, you could apply from 2028-06-03.',
    );
    expect(note({ timeline: spouse(b1), principal }, date)).toBe(
      '主申请人达到 B2、你达到 B2 的话，你 2028-06-03 就可以递交。',
    );
    // Theirs alone.
    expect(note({ timeline: spouse(b1), principal: worker({}) }, date)).toBe(
      '达到 B2 的话，技术工作者 2028-06-03 就可以递交。',
    );
    // Settling first, and with something else to confirm.
    expect(
      note({ timeline: spouse({}, '2024-03-01'), principal }, '2029-02-01'),
    ).toBe(
      '主申请人达到 B2 的话，你 2029-02-01 就可以递交；前提是主申请人先按时定居（推算 2028-06-03 起可以申请）。',
    );
    const nurse = worker(b1, { socCode: '2211', salary: 40000 });
    expect(note({ timeline: spouse(), principal: nurse }, date)).toBe(
      '主申请人达到 B2 的话，你 2028-06-03 就可以递交；还要确认：主申请人的「Skilled Worker 5 年定居的依据与薪资（HC 791）」。',
    );
  });

  test.each<[string, PersonTimeline, PersonTimeline, string]>([
    [
      'a Skilled Worker child',
      person([ep('SKILLED_WORKER', '2023-07-01', '2028-12-31', childOf)], {
        dateOfBirth: '2015-01-01',
      }),
      worker(b1),
      '2028-06-03',
    ],
    [
      'a Global Talent child',
      person([ep('GLOBAL_TALENT', '2024-06-01', '2029-05-31', childOf)], {
        dateOfBirth: '2015-01-01',
      }),
      talent(b1),
      '2027-05-04',
    ],
    ...(['PARTNER_TEN_YEAR', 'PARTNER_FIVE_YEAR'] as const).map(
      (familyPermission): [string, PersonTimeline, PersonTimeline, string] => [
        `the child of a partner (${familyPermission})`,
        person(
          [ep('FAMILY_PARTNER_OR_PARENT', '2023-07-01', '2028-12-31', childOf)],
          { dateOfBirth: '2015-01-01' },
        ),
        person(
          [
            ep('STUDENT', '2017-09-01', '2023-06-30'),
            ep('FAMILY_PARTNER_OR_PARENT', '2023-07-01', '2028-12-31', {
              familyPermission,
            }),
          ],
          {
            ...b1,
            relationships: [
              { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
            ],
          },
        ),
        '2027-08-04',
      ],
    ),
  ])('%s too', (name, timeline, principal, date) => {
    // By Long Residence, not at the same time on the 10-year partner route.
    const first = name.includes('TEN_YEAR')
      ? `；前提是主申请人先按时定居（推算 ${date} 起可以申请）`
      : '';
    expect(note({ timeline, principal }, date)).toBe(
      `主申请人达到 B2 的话，你 ${date} 就可以递交${first}。`,
    );
  });

  test('not of a principal who has settled', () => {
    const settled = (route: 'SKILLED_WORKER' | 'GLOBAL_TALENT') => ({
      settled: { date: '2026-10-01', route },
    });
    expect(
      note(
        {
          timeline: spouse({}, '2024-03-01'),
          principal: { ...worker(b1), ...settled('SKILLED_WORKER') },
        },
        '2029-02-01',
      ),
    ).toBeUndefined();
    expect(
      note(
        {
          timeline: person([
            ep('GLOBAL_TALENT', '2024-06-01', '2029-12-31', partnerOf),
          ]),
          principal: { ...talent(b1), ...settled('GLOBAL_TALENT') },
        },
        '2029-05-04',
      ),
    ).toBeUndefined();
  });
});
