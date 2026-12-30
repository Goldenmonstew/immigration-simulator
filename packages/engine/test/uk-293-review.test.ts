import { describe, expect, test } from 'vitest';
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

// What the review of task 293 found (contracts §23–24).

const promise = {
  globalTalentEndorsement: 'TECH_NATION',
  globalTalentCriteria: 'EXCEPTIONAL_PROMISE',
} as const;
const research = { globalTalentEndorsement: 'RESEARCH_BODY' } as const;

describe('another route recorded for later that is open first', () => {
  const worker = (from: string, to: string) =>
    ep('SKILLED_WORKER', from, to, engineer);
  const talent = (
    from: string,
    to: string,
    basis: Partial<ImmigrationEpisode> = prize,
  ) => ep('GLOBAL_TALENT', from, to, basis);
  /** Three years of work are complete before the switch (GT 11.1(c), 11.3(c)). */
  const switching = [
    worker('2023-08-01', '2027-01-30'),
    talent('2027-01-31', '2030-01-30'),
  ];

  test('gives the date: the day it starts, or once its years are complete', () => {
    const family = { timeline: person(switching) };
    const result = assess(december, family);
    expect(result).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 3,
      earliestDate: '2027-01-31',
      decidedBy: ['CL-GT-RESIDENCE', 'CL-ENGLISH', 'CL-KOL'],
      summary: '这个日期按你登记的 2027-01-31 起的全球人才许可推算。',
    });
    // It is not held yet, so the check on it is not met today.
    expect(result.rule('CL-GT-RESIDENCE')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringMatching(
        /^你登记的全球人才许可 2027-01-31 才开始，按那时判断：按 GT 11\.1\(c\) 合格期 3 年；.*已满 3 年。$/,
      ),
    });
    expect(result.rule('CL-ENGLISH')?.explanation).toContain('GT 13.1(a)');
    expect(result.rule('CL-LR-RESIDENCE-10Y')?.explanation).toContain(
      '2033-07-04',
    );
    expectHolds(december, family);

    const later = {
      timeline: person([
        worker('2025-01-01', '2027-06-30'),
        talent('2027-07-01', '2032-06-30'),
      ]),
    };
    expect(assess(december, later).earliestDate).toBe('2027-12-04');
    expectHolds(december, later);
    expect(assess(december, { ...later, locale: 'en' }).summary).toBe(
      'This date rests on the Global Talent permission you recorded from 2027-07-01.',
    );
  });

  test('not after a date there is already, nor on the same terms', () => {
    // The five years as a Skilled Worker are complete before the switch.
    const before = assess(december, {
      timeline: person([
        worker('2022-08-01', '2028-01-30'),
        talent('2028-01-31', '2031-01-30'),
      ]),
    });
    expect(before.earliestDate).toBe('2027-07-04');
    expect(before.summary).toBeUndefined();
    expect(before.rule('CL-GT-RESIDENCE')).toBeUndefined();
    // Nor is it said that no date can be worked out for it.
    expect(
      assess(december, {
        timeline: person([
          worker('2022-08-01', '2028-01-30'),
          talent('2028-01-31', '2031-01-30', {}),
        ]),
      }).summary,
    ).toBeUndefined();
    const renewed = assess(december, {
      timeline: person([
        talent('2025-08-01', '2027-01-30'),
        talent('2027-01-31', '2030-01-30'),
      ]),
    });
    expect(renewed.earliestDate).toBe('2028-07-04');
    expect(renewed.summary).toBeUndefined();
    // Of a principal who only lacks English today, a day soon after is no
    // later day to wait for (§23): the child's renewal does not make one.
    const child = assess(june, {
      timeline: person(
        [
          ep('HONG_KONG_BNO', '2021-07-01', '2027-06-30', childOf),
          ep('HONG_KONG_BNO', '2027-07-01', '2032-06-30', childOf),
        ],
        { dateOfBirth: '2012-03-03' },
      ),
      principal: person([ep('HONG_KONG_BNO', '2021-07-01', '2032-06-30')], a2),
    });
    expect(child.earliestDate).toBe('2030-03-03');
    expect(child.summary).toContain('主申请人达到 B1 的话，你现在就可以递交。');
  });

  test('without the answer its years turn on, the summary says so', () => {
    const [work, next] = switching;
    const result = assess(december, {
      timeline: person([work, { ...next, globalTalentEndorsement: undefined }]),
    });
    expect(result.earliestDate).toBe('2033-07-04');
    expect(result.summary).toBe(
      '按你登记的 2027-01-31 起的全球人才许可定居，还排不出日期，原因见「Global Talent 连续 3 年或 5 年」一项。按现在的技术工作者（5 年）许可定居，条件不满足，原因见「Skilled Worker 定居的 5 年连续合格居留」一项。',
    );
    expect(result.rule('CL-GT-RESIDENCE')).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining(
        '2027-01-31 才开始，按那时判断：未填写首次 Global Talent 许可依据的背书或奖项',
      ),
    });
    // Nor is one on the 5 or 10-year partner route; it has no date to go by.
    const partner = assess(december, {
      timeline: person([
        work,
        ep('FAMILY_PARTNER_OR_PARENT', '2027-01-31', '2029-07-30'),
      ]),
    });
    expect(partner.earliestDate).toBe('2033-07-04');
    expect(partner.rule('CL-FAMILY-RESIDENCE')?.explanation).toMatch(
      /^你登记的家庭伴侣或父母许可 2027-01-31 才开始，按那时判断：未填写/,
    );
    // Answered for the grant to come and not for the present one.
    const present = assess(december, {
      timeline: person([
        talent('2025-01-01', '2027-12-31', {
          globalTalentEndorsement: 'TECH_NATION',
        }),
        talent('2028-01-01', '2031-01-01', research),
      ]),
    });
    expect(present.earliestDate).toBe('2028-01-01');
    expect(present.summary).toBe(
      '这个日期按你登记的 2028-01-01 起的全球人才许可推算。按现在的全球人才许可定居，还排不出日期，原因见「Global Talent 连续 3 年或 5 年」一项。',
    );
    expect(present.rule('CL-GT-RESIDENCE')?.explanation).toMatch(
      /已满 3 年。按现在的许可判断：未填写 Tech Nation 的背书/,
    );
  });

  test('English is read for that route', () => {
    // Skilled Worker asks for none before 2027-03-26, Global Talent for B1.
    const short = assess(december, { timeline: person(switching, a2) });
    expect(short).toMatchObject({
      earliestDate: '2027-01-31',
      summary:
        '这个日期按你登记的 2027-01-31 起的全球人才许可推算。达到 B1 的话，全球人才 2027-01-31 就可以递交。',
    });
    expect(short.rule('CL-ENGLISH')?.status).toBe('FAIL');
    // One that asks for none comes before an earlier one that falls short.
    const refugee = assess(june, {
      timeline: person(
        [
          talent('2026-02-11', '2029-06-11'),
          ep('CORE_PROTECTION', '2029-06-12', '2034-06-11'),
        ],
        b1,
      ),
    });
    expect(refugee).toMatchObject({
      earliestDate: '2034-06-12',
      summary:
        '这个日期按你登记的 2029-06-12 起的核心保护许可推算。达到 B2 的话，全球人才 2029-01-14 就可以递交。核心保护没有英语要求，所以这里按它算。',
    });
    // For the partner of a BN(O) holder, the exception after 15 years counts.
    const partner = assess(december, {
      timeline: person(
        [
          ep('STUDENT', '2016-07-01', '2024-06-30'),
          ep('GLOBAL_TALENT', '2024-07-01', '2027-06-30', partnerOf),
          ep('HONG_KONG_BNO', '2027-07-01', '2032-06-30', partnerOf),
        ],
        a2,
      ),
      principal: person([
        talent('2024-07-01', '2027-06-30', promise),
        ep('HONG_KONG_BNO', '2027-07-01', '2032-06-30'),
      ]),
    });
    expect(partner).toMatchObject({
      earliestDate: '2031-07-01',
      decidedBy: ['CL-HKBNO-RESIDENCE-5Y', 'CL-ENGLISH', 'CL-KOL'],
    });
    expect(partner.rule('CL-ENGLISH')?.status).toBe('UNKNOWN');
    // On Hong Kong BN(O) the level expected from 2028-03 is said as well.
    expect(
      assess(december, {
        timeline: person(
          [
            talent('2025-01-01', '2027-06-30', promise),
            ep('HONG_KONG_BNO', '2027-07-01', '2032-06-30'),
          ],
          b1,
        ),
      }),
    ).toMatchObject({
      earliestDate: '2029-12-04',
      summary: expect.stringContaining('内政部预计 2028 年 3 月起'),
    });
  });

  test('it can wait for the exemption at 65 as well', () => {
    expect(
      assess(december, {
        timeline: person(switching, {
          dateOfBirth: '1963-05-05',
          english: { cefrLevel: 'A1' },
        }),
      }).summary,
    ).toBe(
      '这个日期按你登记的 2027-01-31 起的全球人才许可推算。按全球人才，英语不够（要 B1）。等到 2028-05-05 再递交的话，你已满 65 岁，免英语和 Life in the UK。',
    );
  });

  test('also while abroad today', () => {
    const result = assess(december, {
      timeline: person(switching, {
        absences: [{ from: '2026-12-20', to: '2027-02-10' }],
      }),
    });
    expect(result).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2027-02-10',
      decidedBy: ['CL-GT-RESIDENCE', 'CL-ENGLISH', 'CL-KOL'],
    });
    expect(result.rule('CL-GT-RESIDENCE')?.explanation).toContain(
      '2027-01-31 才开始',
    );
  });

  test('a family that changes route together', () => {
    const principal = person(switching);
    const following = (kind: typeof partnerOf | typeof childOf, born: string) =>
      person(
        [
          ep('SKILLED_WORKER', '2023-08-01', '2027-01-30', kind),
          ep('GLOBAL_TALENT', '2027-01-31', '2030-01-30', kind),
        ],
        { dateOfBirth: born },
      );
    const child = { timeline: following(childOf, '2015-01-01'), principal };
    expect(assess(december, child)).toMatchObject({
      earliestDate: '2027-01-31',
      decidedBy: ['CL-GT-DEPENDANT', 'CL-ENGLISH', 'CL-KOL'],
    });
    expectHolds(december, child);
    // What the principal lacks then is said with it.
    expect(
      assess(december, { ...child, principal: person(switching, a2) }).summary,
    ).toBe(
      '这个日期按你登记的 2027-01-31 起的全球人才许可推算。主申请人达到 B1 的话，你 2027-01-31 就可以递交。',
    );
    // On another grant of the principal's that needs five years, not three.
    const renewal = {
      timeline: person(
        [ep('GLOBAL_TALENT', '2025-02-01', '2032-01-31', childOf)],
        { dateOfBirth: '2015-01-01' },
      ),
      principal: person([
        talent('2025-02-01', '2027-06-30', research),
        talent('2027-07-01', '2032-01-31', promise),
      ]),
    };
    expect(assess(december, renewal).earliestDate).toBe('2030-01-04');
    expectHolds(december, renewal);
    // The partner's own five years started before the switch (GT 30.1).
    const partner = { timeline: following(partnerOf, '1991-01-01'), principal };
    expect(assess(december, partner).earliestDate).toBe('2028-07-04');
    expectHolds(december, partner);
  });

  test('a route left and taken up again counts as recorded for later', () => {
    // The principal has already moved to Global Talent, on five years, so
    // nothing can be said of the child's present permission. Both are Skilled
    // Worker again later, where the time on Global Talent counts (SW 21.2(b)).
    const child = {
      timeline: person(
        [
          ep('SKILLED_WORKER', '2024-04-01', '2027-02-28', childOf),
          ep('GLOBAL_TALENT', '2027-03-01', '2028-10-31', childOf),
          ep('SKILLED_WORKER', '2028-11-01', '2033-06-30', childOf),
        ],
        { dateOfBirth: '2016-01-01' },
      ),
      principal: person([
        worker('2024-04-01', '2026-09-30'),
        talent('2026-10-01', '2028-06-30', promise),
        worker('2028-07-01', '2033-06-30'),
      ]),
    };
    const law = assess(december, child);
    expect(law.earliestDate).toBe('2029-03-04');
    expect(law.summary).toContain(
      '这个日期按你登记的 2028-11-01 起的技术工作者许可推算。',
    );
    expectHolds(december, child);
  });

  test('a principal can only apply on a route while they hold it', () => {
    // Their five years for BN(O) are complete in 2029-07. From 2029-12-26 both
    // are on Global Talent, where the principal needs five years of its own,
    // or ten of Long Residence, which are complete first.
    const child = {
      timeline: person(
        [
          ep('HONG_KONG_BNO', '2027-01-13', '2029-12-25', childOf),
          ep('GLOBAL_TALENT', '2029-12-26', '2036-02-04', childOf),
        ],
        { dateOfBirth: '2009-03-03' },
      ),
      principal: person([
        ep('INNOVATOR_FOUNDER', '2024-08-07', '2027-01-12'),
        ep('HONG_KONG_BNO', '2027-01-13', '2029-12-25'),
        talent('2029-12-26', '2036-02-04', promise),
      ]),
    };
    expect(assess(june, child)).toMatchObject({
      earliestDate: '2034-07-10',
      decidedBy: ['CL-GT-DEPENDANT', 'CL-ENGLISH', 'CL-KOL'],
    });
    expectHolds(june, child);
    // A partner who stays on the Skilled Worker route cannot follow either.
    const stays = assess(december, {
      timeline: person([
        ep('SKILLED_WORKER', '2023-08-01', '2029-01-30', partnerOf),
      ]),
      principal: person(switching),
    });
    expect(stays.earliestDate).toBe('2033-07-04');
    expect(stays.rule('CL-SW-PARTNER-5Y')?.status).toBe('FAIL');
    // What the principal lacks is on the routes they are on now.
    const paid = { socCode: '2136', salary: 20000 };
    expect(
      assess(december, {
        timeline: person([
          ep('SKILLED_WORKER', '2021-08-01', '2029-01-30', partnerOf),
        ]),
        principal: person(
          [
            ep('STUDENT', '2016-08-01', '2021-07-31'),
            ep('SKILLED_WORKER', '2021-08-01', '2027-01-30', paid),
            talent('2027-01-31', '2030-01-30', {}),
          ],
          a2,
        ),
      }).rule('CL-SW-PARTNER-5Y')?.explanation,
    ).toContain('（「定居英语要求」还没有满足或确认）');
    expect(
      assess(december, {
        timeline: person([
          ep('SKILLED_WORKER', '2023-08-01', '2029-01-30', partnerOf),
        ]),
        principal: person([
          switching[0],
          { ...switching[1], globalTalentEndorsement: undefined },
        ]),
      }).summary,
    ).not.toContain('排不出日期');
  });

  test('the years of a grant are not carried to a later one that needs more', () => {
    const talents = {
      timeline: person([
        talent('2025-02-01', '2027-06-30', research),
        talent('2027-07-01', '2032-01-31', promise),
      ]),
    };
    expect(assess(december, talents).earliestDate).toBe('2030-01-04');
    expectHolds(december, talents);
    // Not said for the later one: taken to be the same.
    expect(
      assess(december, {
        timeline: person([
          talent('2025-02-01', '2027-06-30', research),
          talent('2027-07-01', '2032-01-31', {}),
        ]),
      }).earliestDate,
    ).toBe('2028-01-04');
    const privateLife = {
      timeline: person([
        ep('FAMILY_AND_PRIVATE_LIFE', '2023-02-01', '2027-06-30', {
          privateLifeRoute: 'YOUNG_ADULT',
        }),
        ep('FAMILY_AND_PRIVATE_LIFE', '2027-07-01', '2032-01-31', {
          privateLifeRoute: 'ADULT',
        }),
      ]),
    };
    expect(assess(december, privateLife).earliestDate).toBe('2033-01-04');
    expectHolds(december, privateLife);
  });

  test('an exemption to come only comes first on Hong Kong BN(O) itself', () => {
    // On BN(O) today, on Global Talent with the principal later: Long
    // Residence is earlier than the exception after 15 years.
    const child = {
      timeline: person(
        [
          ep('HONG_KONG_BNO', '2022-12-09', '2028-05-14', childOf),
          ep('GLOBAL_TALENT', '2028-05-15', '2031-02-23', childOf),
        ],
        { dateOfBirth: '2012-03-03', ...a2 },
      ),
      principal: person([
        ep('UK_ANCESTRY', '2024-12-09', '2026-07-24'),
        ep('HONG_KONG_BNO', '2026-07-25', '2028-05-14'),
        talent('2028-05-15', '2031-02-23', promise),
      ]),
    };
    expect(assess(june, child)).toMatchObject({
      earliestDate: '2032-11-11',
      decidedBy: ['CL-ENGLISH', 'CL-KOL', 'CL-LR-RESIDENCE-10Y'],
    });
  });
});

describe('a permission recorded for later, where today’s is not covered', () => {
  const worker = (from: string, to: string) =>
    ep('SKILLED_WORKER', from, to, engineer);
  const student = (from: string, to: string, kind = {}) =>
    ep('STUDENT', from, to, kind);
  const covered = '现行规则只建模了';

  test('on a temporary route, it gives the date', () => {
    const family = {
      timeline: person([
        student('2024-09-01', '2026-12-31'),
        worker('2027-01-01', '2029-12-31'),
        ep('GLOBAL_TALENT', '2030-01-01', '2034-12-31', prize),
      ]),
    };
    const law = assess(december, family);
    // Three years, of them as a Skilled Worker (GT 11.1(c), 11.3(c)).
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 3,
      earliestDate: '2030-01-01',
      decidedBy: ['CL-GT-RESIDENCE', 'CL-ENGLISH', 'CL-KOL'],
      summary: '这个日期按你登记的 2030-01-01 起的全球人才许可推算。',
    });
    expect(law.rule('CL-SCOPE')).toMatchObject({
      status: 'PASS',
      explanation:
        '当前的学生许可本身不能直接定居，按长居（Long Residence）和你登记的以后的许可推算。',
      sources: [
        { srcId: 'SRC-001', locator: 'p24' },
        { srcId: 'SRC-005', locator: 'LR 11.1' },
      ],
    });
    expectHolds(december, family);
    expect(
      assess(december, { ...family, locale: 'en' }).rule('CL-SCOPE')
        ?.explanation,
    ).toBe(
      'The Student permission held now does not itself lead to settlement; projected under Long Residence and on the permission you recorded for later.',
    );
    // With what a few on that route can do instead.
    expect(
      assess(december, {
        timeline: person([
          ep('TEMPORARY_WORKER', '2026-01-01', '2027-08-31'),
          worker('2027-09-01', '2032-08-31'),
        ]),
      }).rule('CL-SCOPE'),
    ).toMatchObject({
      explanation: expect.stringContaining(
        '本身不能直接定居（少数例外，本工具还没有收录）',
      ),
      sources: expect.arrayContaining([
        expect.objectContaining({ srcId: 'SRC-057' }),
      ]),
    });
  });

  test('Long Residence can be open before it starts', () => {
    const family = {
      timeline: person([
        student('2017-03-01', '2027-12-31'),
        worker('2028-01-01', '2032-12-31'),
      ]),
    };
    expect(assess(december, family)).toMatchObject({
      earliestDate: '2027-02-01',
      decidedBy: ['CL-ENGLISH', 'CL-KOL', 'CL-LR-RESIDENCE-10Y'],
    });
    expect(assess(december, family).summary).toBeUndefined();
    expectHolds(december, family);
  });

  test('before the first permission too', () => {
    const family = { timeline: person([worker('2027-03-01', '2032-02-28')]) };
    const law = assess(december, family);
    expect(law).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: '2032-02-02',
      summary: '这个日期按你登记的 2027-03-01 起的技术工作者许可推算。',
    });
    expect(law.rule('CL-SCOPE')).toMatchObject({
      status: 'PASS',
      explanation: '2026-12-27 还没有取得许可，按你登记的以后的许可推算。',
    });
    expectHolds(december, family);
  });

  test('a family on it together', () => {
    const [now, next] = [
      ['2024-09-01', '2027-08-31'],
      ['2027-09-01', '2032-08-31'],
    ] as const;
    const principal = person([student(...now), worker(...next)]);
    for (const [kind, born, rule] of [
      [partnerOf, '1991-01-01', 'CL-SW-PARTNER-5Y'],
      [childOf, '2018-01-01', 'CL-SW-CHILD'],
    ] as const) {
      const family = {
        timeline: person(
          [student(...now, kind), ep('SKILLED_WORKER', ...next, kind)],
          { dateOfBirth: born },
        ),
        principal,
      };
      expect(assess(december, family)).toMatchObject({
        earliestDate: '2032-08-04',
        decidedBy: [rule, 'CL-ENGLISH', 'CL-KOL'],
      });
      expectHolds(december, family);
    }
  });

  test('Long Residence starts its 12 months again on a route recorded for later', () => {
    // From 2027-02-01 as a student, which does not let a child settle with
    // them. After the switch, not until 2028-09-01 (LR 11.3).
    const [now, next] = [
      ['2017-03-01', '2027-08-31'],
      ['2027-09-01', '2032-08-31'],
    ] as const;
    const family = (
      route: 'SKILLED_WORKER' | 'GLOBAL_TALENT',
      from: string = next[0],
    ) => ({
      timeline: person(
        [
          student('2024-09-01', now[1], childOf),
          ep(route, from, next[1], childOf),
        ],
        { dateOfBirth: '2018-01-01' },
      ),
      principal: person([
        student(...now),
        ep(
          route,
          from,
          next[1],
          route === 'SKILLED_WORKER' ? engineer : promise,
        ),
      ]),
    });
    for (const [route, rule] of [
      ['SKILLED_WORKER', 'CL-SW-CHILD'],
      ['GLOBAL_TALENT', 'CL-GT-DEPENDANT'],
    ] as const) {
      const law = assess(december, family(route));
      expect(law).toMatchObject({
        earliestDate: '2028-09-01',
        principalSettles: '2028-09-01',
        decidedBy: [rule, 'CL-ENGLISH', 'CL-KOL'],
      });
      expect(law.rule(rule)?.explanation).toContain(
        '主申请人按长居（Long Residence）最早可于 2028-09-01 申请定居',
      );
      expectHolds(december, family(route));
      // By then it takes B2 of them, where it took B1 in 2027-02 (LR 13.1).
      const short = family(route);
      expect(
        assess(december, {
          ...short,
          principal: { ...short.principal, ...b1 },
        }).summary,
      ).toContain('主申请人达到 B2 的话，你 2028-09-01 就可以递交');
      // Two weeks without permission start the ten years again as well: the
      // five on the route itself are complete first.
      const gap = family(route, '2027-09-15');
      expect(assess(december, gap).earliestDate).toBe('2032-08-18');
      expectHolds(december, gap);
    }
  });

  test('but not when the route is only renewed', () => {
    const paid = { ...engineer, salary: 30000 };
    // The partner holds permission as theirs again after the renewal.
    const partner = assess(december, {
      timeline: person([
        ep('SKILLED_WORKER', '2026-10-01', '2027-03-31', partnerOf),
        ep('GLOBAL_BUSINESS_MOBILITY', '2027-04-01', '2028-05-31', partnerOf),
        ep('SKILLED_WORKER', '2028-06-01', '2034-12-31', partnerOf),
      ]),
      principal: person([
        ep('SKILLED_WORKER', '2017-06-01', '2027-12-31', paid),
        ep('SKILLED_WORKER', '2028-01-01', '2032-12-31', paid),
      ]),
    });
    expect(partner.earliestDate).toBe('2033-05-04');
    expect(partner.rule('CL-SW-PARTNER-5Y')?.explanation).toContain(
      '主申请人按长居（Long Residence）最早可于 2027-05-04 申请定居',
    );
  });

  test('today can lead to settlement, or be unknown: only the check says when', () => {
    const later = worker('2027-09-01', '2032-08-31');
    const said = (date: string) =>
      `按你登记的 2027-09-01 起的技术工作者许可推算，最早是 ${date}，那时还要满足那条路线的其他条件。`;
    for (const [now, date] of [
      // Scale-up has five years of its own, and counts here (SW 21.2(h)).
      [ep('SCALE_UP', '2023-09-01', '2027-08-31'), '2028-08-04'],
      [ep('LEAVE_OUTSIDE_THE_RULES', '2025-01-01', '2027-08-31'), '2032-08-04'],
      // Expired: an application can still be under way.
      [student('2024-09-01', '2026-12-20'), '2032-08-04'],
      // The dependant of someone not filled in.
      [ep('SKILLED_WORKER', '2024-09-01', '2027-08-31', childOf), '2032-08-04'],
    ] as const) {
      const law = assess(december, { timeline: person([now, later]) });
      expect(law).toMatchObject({
        outcome: 'INSUFFICIENT_INFORMATION',
        rules: [
          {
            id: 'CL-SCOPE',
            status: 'UNKNOWN',
            explanation: expect.stringMatching(new RegExp(`${said(date)}$`)),
          },
        ],
      });
      expect(law.earliestDate).toBeUndefined();
      expect(law.summary).toBeUndefined();
    }
    // By Long Residence where the endorsement was left out, or the pay is too
    // low for the five years.
    for (const next of [
      ep('GLOBAL_TALENT', '2027-09-01', '2032-08-31'),
      { ...later, salary: 30000 },
    ])
      expect(
        assess(december, {
          timeline: person([ep('SCALE_UP', '2023-09-01', '2027-08-31'), next]),
        }).rule('CL-SCOPE')?.explanation,
      ).toContain('许可推算，最早是 2033-08-04，');
    // Nothing where neither gives a day: the last permission is for a visit.
    expect(
      assess(december, {
        timeline: person([
          ep('SCALE_UP', '2023-09-01', '2027-08-31'),
          ep('GLOBAL_TALENT', '2027-09-01', '2028-08-31'),
          ep('VISIT', '2028-09-01', '2029-02-28'),
        ]),
      }).rule('CL-SCOPE')?.explanation,
    ).not.toContain('推算');
    expect(
      assess(december, {
        timeline: person([ep('SCALE_UP', '2023-09-01', '2027-08-31'), later]),
        locale: 'en',
      }).rule('CL-SCOPE')?.explanation,
    ).toContain(
      ' Projected on the Skilled Worker permission you recorded from 2027-09-01, the earliest day is 2028-08-04, when the other requirements of that route must be met too.',
    );
  });

  test('not on one that is not covered either', () => {
    for (const [episodes, explanation] of [
      [
        [
          student('2024-09-01', '2027-08-31'),
          ep('GRADUATE', '2027-09-01', '2029-08-31'),
        ],
        covered,
      ],
      [
        [
          student('2024-09-01', '2027-08-31'),
          ep('SCALE_UP', '2027-09-01', '2029-08-31'),
        ],
        covered,
      ],
      [[student('2027-09-01', '2030-08-31')], '那天没有有效的许可'],
      // Renewed, once the ten years of Long Residence are complete.
      [
        [
          student('2017-06-01', '2027-08-31'),
          student('2027-09-01', '2029-08-31'),
        ],
        covered,
      ],
    ] as const) {
      const law = assess(december, { timeline: person([...episodes]) });
      expect(law.outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(law.earliestDate).toBeUndefined();
      expect(law.rules).toHaveLength(1);
      expect(law.rules[0].explanation).toContain(explanation);
      expect(law.rules[0].explanation).not.toContain('按你登记的');
    }
  });
});

describe('the five years of a dependent partner', () => {
  const [before, after] = [
    ['2023-08-01', '2027-01-30'],
    ['2027-01-31', '2032-01-30'],
  ] as const;
  /** Their own five years only: the principal has settled. */
  const own = (
    now: 'GLOBAL_TALENT' | 'SKILLED_WORKER',
    earlier: ImmigrationEpisode,
    extra: Partial<PersonTimeline> = {},
  ): Family => ({
    timeline: person([earlier, ep(now, ...after, partnerOf)], extra),
    principal: person(
      [ep(now, ...after, now === 'SKILLED_WORKER' ? engineer : prize)],
      { settled: { date: '2027-02-01', route: now } },
    ),
  });

  test('count with the principal on any of the routes in the guidance', () => {
    // Listed for the partner of a person on them (SRC-057, "Qualifying
    // period"; SW 42.1, GT 30.1 name no route).
    for (const now of ['GLOBAL_TALENT', 'SKILLED_WORKER'] as const) {
      for (const route of [
        'GLOBAL_TALENT',
        'SKILLED_WORKER',
        'INNOVATOR_FOUNDER',
        'MINISTER_OF_RELIGION',
        'INTERNATIONAL_SPORTSPERSON',
        'SCALE_UP',
        'TIER_1',
      ] as const)
        expect(
          assess(june, own(now, ep(route, ...before, partnerOf))).earliestDate,
          `${route} before ${now}`,
        ).toBe('2028-07-04');
      for (const route of [
        'STUDENT',
        'HONG_KONG_BNO',
        'UK_ANCESTRY',
        'OVERSEAS_BUSINESS_REPRESENTATIVE',
      ] as const)
        expect(
          assess(june, own(now, ep(route, ...before, partnerOf))).earliestDate,
          `${route} before ${now}`,
        ).toBe('2032-01-03');
    }
    const talent = own(
      'GLOBAL_TALENT',
      ep('SKILLED_WORKER', ...before, partnerOf),
    );
    expectHolds(june, talent);
    expect(assess(june, talent).assumptions).toContain(
      '只计连续的 dependent partner 许可：主申请人在技术工作者、全球人才、创新创始人、宗教人士、国际运动员、高增长企业工作者、Tier 1（企业家、投资者、普通类）路线上时的都合并计入（GT 30.1，SRC-057），假设都是作为同一主申请人的伴侣。以前持有的 Appendix FM 配偶或伴侣许可也计入（SRC-790），假设就是由这位主申请人担保的，由前任担保的不能算；他的记录还要显示当时可以担保：已经定居，或持有保护身份、无国籍许可（SRC-024 E-LTRP.1.2）。Appendix Relationship with Partner（GT 27.4）未核对。',
    );
  });

  test('not as a child', () => {
    for (const now of ['GLOBAL_TALENT', 'SKILLED_WORKER'] as const)
      for (const route of ['GLOBAL_TALENT', 'SKILLED_WORKER'] as const)
        expect(
          assess(june, own(now, ep(route, ...before, childOf))).earliestDate,
        ).toBe('2032-01-03');
  });

  const partnerRules = [
    ['GLOBAL_TALENT', 'CL-GT-DEPENDANT', 'GT 30.1'],
    ['SKILLED_WORKER', 'CL-SW-PARTNER-5Y', 'SW 42.1'],
  ] as const;

  test('not where it was left out whether it was as a partner', () => {
    // The five years since the switch are enough by themselves: the rest can
    // only bring the day forward.
    for (const [now, id, paragraph] of partnerRules)
      for (const earlier of [
        ep('SCALE_UP', ...before, { role: 'DEPENDANT' }),
        ep('FAMILY_PARTNER_OR_PARENT', ...before),
      ]) {
        const family = own(now, earlier);
        family.principal!.episodes.unshift(ep('CORE_PROTECTION', ...before));
        const { outcome, earliestDate, rule } = assess(june, family);
        expect([outcome, earliestDate]).toEqual([
          'LIKELY_NOT_ELIGIBLE',
          '2032-01-03',
        ]);
        expect(rule(id)!.explanation).toContain(
          '以前有一段许可没有写明是不是伴侣许可，没有计入；补填它的种类以后，日期可能更早。',
        );
        expectHolds(june, family);
        // On the days on which it could be enough, that has to be confirmed.
        expect(assess('2028-07-03', family).earliestDate).toBe('2032-01-03');
        const open = assess('2028-07-04', family);
        expect(open.outcome).toBe('INSUFFICIENT_INFORMATION');
        expect(open.earliestDate).toBeUndefined();
        expect(open.rule(id)).toMatchObject({
          status: 'UNKNOWN',
          explanation: `以前有一段许可没有写明是不是伴侣许可，须确认是不是作为同一主申请人的伴侣持有（${paragraph}）：是的话，现在就可能满足年限。只算写明的，最早是 2032-01-03。`,
        });
        expect(
          assess('2028-07-04', { ...family, locale: 'en' }).rule(id)!
            .explanation,
        ).toBe(
          `The answers do not say whether earlier permission was as a partner. Check whether it was as the same main applicant’s partner (${paragraph}): if so, the years may be complete already. Counting only what is known to be, the first day is 2032-01-03.`,
        );
      }
  });

  test('which can leave no date at all', () => {
    // Both leave the route before the five years since the switch are over.
    const [talent, study] = [
      ['2027-01-31', '2030-06-30'],
      ['2030-07-01', '2034-06-30'],
    ] as const;
    const family = {
      timeline: person([
        ep('SCALE_UP', ...before, { role: 'DEPENDANT' }),
        ep('GLOBAL_TALENT', ...talent, partnerOf),
        ep('STUDENT', ...study, partnerOf),
      ]),
      principal: person([
        ep('SCALE_UP', ...before),
        ep('GLOBAL_TALENT', ...talent, prize),
        ep('STUDENT', ...study),
      ]),
    };
    const { rule, summary } = assess(june, family);
    expect(rule('CL-GT-DEPENDANT')).toMatchObject({
      status: 'UNKNOWN',
      explanation:
        '按已申报的许可和行程，无法给出双方都满足条件的同一天申请日。以前有一段许可没有写明是不是伴侣许可，没有计入；补填它的种类以后，可能排得出日期。',
    });
    expect(summary).toContain('按全球人才路线随主申请人定居，还排不出日期');
  });

  test('nor by the day a route recorded for later starts', () => {
    // On 2031-01-01 the five years would be over with the time left out.
    const stay = [
      ['2026-01-01', '2027-12-31'],
      ['2028-01-01', '2030-12-31'],
      ['2031-01-01', '2035-12-31'],
    ] as const;
    const family = {
      timeline: person([
        ep('SKILLED_WORKER', ...stay[0], partnerOf),
        ep('GLOBAL_TALENT', ...stay[1], { role: 'DEPENDANT' }),
        ep('GLOBAL_TALENT', ...stay[2], partnerOf),
      ]),
      principal: person([
        ep('SKILLED_WORKER', ...stay[0], engineer),
        ep('GLOBAL_TALENT', ...stay[1], prize),
        ep('GLOBAL_TALENT', ...stay[2], prize),
      ]),
    };
    expect(assess(june, family).earliestDate).toBe('2035-12-04');
  });

  test('nor where the principal could settle today but has not', () => {
    const family = (now: 'GLOBAL_TALENT' | 'SKILLED_WORKER', extra: object) => {
      const { timeline, principal } = own(
        now,
        ep('SCALE_UP', ...before, { role: 'DEPENDANT', ...extra }),
      );
      return {
        timeline,
        // Long Residence: from 2026-08-04.
        principal: person([
          ep('STUDENT', '2016-09-01', '2023-07-31'),
          ep('SCALE_UP', ...before),
          ...principal!.episodes,
        ]),
      };
    };
    for (const [now, id] of partnerRules) {
      const { outcome, rule } = assess('2028-08-01', family(now, {}));
      expect(outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(rule(id)!.explanation).toContain('最早是 2032-01-03。');
      expect(assess('2028-08-01', family(now, childOf))).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: '2032-01-03',
      });
    }
  });

  test('on Appendix FM as their spouse, if they could sponsor it then', () => {
    // The partner of a refugee, who later works here (SRC-790, E-LTRP.1.2).
    const spouse = (
      familyPermission?: 'PARTNER_FIVE_YEAR' | 'PARTNER_TEN_YEAR' | 'PARENT',
    ) => ep('FAMILY_PARTNER_OR_PARENT', ...before, { familyPermission });
    const couple = (
      now: 'GLOBAL_TALENT' | 'SKILLED_WORKER',
      theirs: ImmigrationEpisode[],
      earlier = spouse('PARTNER_FIVE_YEAR'),
      settled = '2027-04-01',
    ) => {
      const { timeline, principal } = own(now, earlier);
      return {
        timeline,
        principal: {
          ...principal!,
          episodes: [...theirs, ...principal!.episodes],
          settled: { date: settled, route: now },
        },
      };
    };
    const refugee = [
      ep('CORE_PROTECTION', '2023-08-01', '2024-01-30'),
      ep('SKILLED_WORKER', '2024-01-31', '2027-01-30', engineer),
    ];
    for (const now of ['GLOBAL_TALENT', 'SKILLED_WORKER'] as const) {
      const family = couple(now, refugee);
      expect(assess(june, family).earliestDate).toBe('2028-07-04');
      expectHolds(june, family);
      expect(
        assess(june, couple(now, refugee, spouse('PARTNER_TEN_YEAR')))
          .earliestDate,
      ).toBe('2028-07-04');
      for (const [theirs, date] of [
        [[ep('STATELESS', ...before)], '2028-07-04'],
        // Somebody else's spouse: they could not sponsor it on a work
        // permission or as a dependant, or their record has nothing of then.
        [[ep('SKILLED_WORKER', ...before, engineer)], '2032-01-03'],
        [[ep('CORE_PROTECTION', ...before, childOf)], '2032-01-03'],
        [[ep('STATELESS', ...before, childOf)], '2032-01-03'],
        [[], '2032-01-03'],
      ] as const)
        expect(
          assess(june, couple(now, [...theirs])).earliestDate,
          `${theirs[0]?.route} before ${now}`,
        ).toBe(date);
      expect(
        assess(june, couple(now, refugee, spouse('PARENT'))).earliestDate,
      ).toBe('2032-01-03');
    }
    // Settled before it was granted, with permission as their partner then.
    const switched = couple('GLOBAL_TALENT', [], undefined, '2023-07-15');
    expect(
      assess(june, {
        ...switched,
        timeline: {
          ...switched.timeline,
          episodes: [
            ep('GLOBAL_TALENT', '2022-08-01', '2023-07-31', partnerOf),
            ...switched.timeline.episodes,
          ],
        },
      }).earliestDate,
    ).toBe('2027-07-04');
  });

  test('on Appendix FM, “Other” does not say whether they could sponsor it', () => {
    // Limited leave under Appendix EU or ECAA would do (E-LTRP.1.2(d)–(e)).
    for (const [now, id] of partnerRules) {
      const family = own(
        now,
        ep('FAMILY_PARTNER_OR_PARENT', ...before, tenYears),
      );
      family.principal!.episodes.unshift(ep('OTHER', ...before));
      for (const day of [june, '2029-06-01']) {
        const { outcome, earliestDate, rule } = assess(day, family);
        expect([outcome, earliestDate]).toEqual([
          'LIKELY_NOT_ELIGIBLE',
          '2032-01-03',
        ]);
        expect(rule(id)!.explanation).toContain(
          '以前的 Appendix FM 许可没有计入：主申请人那时的许可选的是"其他"，看不出能不能担保。能担保的例如 EEA 国民本人按 Appendix EU 获批的有限许可（非 EEA 家属的不算）、Appendix ECAA 的工作者或经商人士许可（SRC-024 E-LTRP.1.2(d)–(e)、GEN.1.3(d)–(e)）。符合的话，日期可能更早。',
        );
      }
      expect(
        assess(june, { ...family, locale: 'en' }).rule(id)!.explanation,
      ).toContain(
        ' Earlier Appendix FM permission is not counted: the main applicant’s permission then was entered as “Other”, which does not show whether they could sponsor it. They could, for example, with limited leave under Appendix EU granted to them as an EEA national (not as a non-EEA family member), or as a worker or business person under Appendix ECAA Extension of Stay (SRC-024 E-LTRP.1.2(d)–(e), GEN.1.3(d)–(e)). If so, the date may be earlier.',
      );
      expectHolds(june, family);
      // Where the kind was left out too, that is to be confirmed as well.
      delete family.timeline.episodes[0].familyPermission;
      expect(assess(june, family).earliestDate).toBe('2032-01-03');
      expect(assess(june, family).rule(id)!.explanation).toContain(
        'GEN.1.3(d)–(e)）。那段许可的种类也没有写明，还要确认是作为同一主申请人的伴侣持有的（SRC-790）。符合的话，日期可能更早。',
      );
      expect(
        assess(june, { ...family, locale: 'en' }).rule(id)!.explanation,
      ).toContain(
        ' The type of that permission was left out too: check that it was as the same main applicant’s partner (SRC-790). If so, the date may be earlier.',
      );
      // Not as a parent, nor where they had another permission.
      family.timeline.episodes[0].familyPermission = 'PARENT';
      expect(assess(june, family).rule(id)!.explanation).not.toContain('其他');
    }
  });

  test('of the present route alone where a long trip runs across the switch', () => {
    // 211 whole days away restart the five years on the return; since the
    // switch it is 29.
    const absences = [{ from: '2026-08-01', to: '2027-03-01' }];
    for (const [now, route] of [
      ['GLOBAL_TALENT', 'SKILLED_WORKER'],
      ['SKILLED_WORKER', 'GLOBAL_TALENT'],
    ] as const)
      expect(
        assess(june, own(now, ep(route, ...before, partnerOf), { absences }))
          .earliestDate,
      ).toBe('2032-01-03');
  });

  test('the principal settles while both hold the route itself', () => {
    // From 2027-05-04 under Long Residence, on too low a salary for the five
    // years. The partner only moves to Skilled Worker on 2027-09-01.
    const family = {
      timeline: person([
        ep('GLOBAL_TALENT', '2024-01-01', '2027-08-31', partnerOf),
        ep('SKILLED_WORKER', '2027-09-01', '2032-08-31', partnerOf),
      ]),
      principal: person([
        ep('GLOBAL_TALENT', '2017-06-01', '2025-12-31', prize),
        ep('SKILLED_WORKER', '2026-01-01', '2032-12-31', {
          ...engineer,
          salary: 30000,
        }),
      ]),
    };
    expect(assess(june, family)).toMatchObject({
      earliestDate: '2028-12-04',
      principalSettles: '2027-09-01',
    });
    expectHolds(june, family);
  });

  test('a principal taken as settled first is not one who still waits', () => {
    // They settle on Global Talent from 2029-04-17, before moving to Skilled
    // Worker. On the partner's own day, what they have left to confirm as a
    // Skilled Worker, a refusal, is no matter any more (§24).
    const family = {
      timeline: person([
        ep('GLOBAL_TALENT', '2026-05-15', '2031-05-19', partnerOf),
        ep('SKILLED_WORKER', '2031-05-20', '2036-05-19', partnerOf),
      ]),
      principal: person([
        ep('GLOBAL_TALENT', '2026-05-15', '2031-02-27', research),
        ep('SKILLED_WORKER', '2031-02-28', '2036-02-27', engineer),
      ]),
    };
    expect(assess(december, family)).toMatchObject({
      earliestDate: '2031-04-17',
      principalSettles: '2029-04-17',
    });
    expectHolds(december, family);
    const { outcome, decidedBy } = onDay('2031-04-17', december, family, {});
    expect(outcome).toBe('LIKELY_ELIGIBLE');
    expect(decidedBy).toContain('CL-GT-DEPENDANT');
  });

  test('a couple who change route together', () => {
    const couple = (
      first: ImmigrationEpisode,
      then: ImmigrationEpisode,
    ): Family => ({
      timeline: person([
        ep(first.route, ...before, partnerOf),
        ep(then.route, ...after, partnerOf),
      ]),
      principal: person([first, then]),
    });
    const [worker, talent] = [engineer, prize];
    for (const family of [
      couple(
        ep('SKILLED_WORKER', ...before, worker),
        ep('GLOBAL_TALENT', ...after, talent),
      ),
      couple(
        ep('GLOBAL_TALENT', ...before, talent),
        ep('SKILLED_WORKER', ...after, worker),
      ),
      // By their own years on any route to settlement (HK 62.1(b)).
      couple(
        ep('SKILLED_WORKER', ...before, worker),
        ep('HONG_KONG_BNO', ...after),
      ),
    ]) {
      expect(assess(december, family).earliestDate).toBe('2028-07-04');
      expectHolds(december, family);
    }
  });
});

describe('the reform column, with a route outside the reform to come', () => {
  const reform = (family: Family, simulationDate = december) =>
    evaluate({ ...family, simulationDate }).byRuleSet[
      'earned-settlement-2026-11'
    ]!;
  const then = (
    route: ImmigrationEpisode['route'],
    kind: Partial<ImmigrationEpisode> = {},
  ) =>
    person([
      ep('SKILLED_WORKER', '2023-08-01', '2027-01-30', {
        ...engineer,
        ...kind,
      }),
      ep(route, '2027-01-31', '2032-01-30', kind),
    ]);

  test('says so where it has no date (SRC-001 p25–p26)', () => {
    const switching = { timeline: then('HONG_KONG_BNO') };
    const { summary, earliestDate } = reform(switching);
    expect(earliestDate).toBeUndefined();
    expect(summary).toBe(
      '你登记的 2027-01-31 起的香港英国国民（海外）许可不在改革框架内：换过去以后仍按这条路线现有的安排定居，不适用这一栏的年限和收入要求。按 BN(O) 推算，最早是 2028-07-04，那时还要满足那条路线的其他条件。',
    );
    expect(reform({ ...switching, locale: 'en' }).summary).toBe(
      'The Hong Kong BN(O) permission you recorded from 2027-01-31 is outside the reform: once you hold it, you settle under the existing arrangements for that route, and the periods and income requirements in this column do not apply. On Hong Kong BN(O) the earliest day is 2028-07-04, when the other requirements of that route must be met too.',
    );
    expect(
      reform({
        timeline: then('HONG_KONG_BNO', partnerOf),
        principal: then('HONG_KONG_BNO'),
      }).summary,
    ).toBe(summary);
    // Its own day, where current law gives an earlier one as a Skilled Worker.
    const later = person(
      [
        ep('SKILLED_WORKER', '2022-08-01', '2028-01-30', engineer),
        ep('HONG_KONG_BNO', '2028-01-31', '2033-01-30'),
      ],
      { incomeYears: [] },
    );
    expect(assess(december, { timeline: later }).earliestDate).toBe(
      '2027-07-04',
    );
    expect(reform({ timeline: later }).summary).toContain(
      '按 BN(O) 推算，最早是 2028-01-31，',
    );
    // Not one that is over.
    expect(
      reform({
        timeline: person(
          [
            ep('HONG_KONG_BNO', '2016-08-01', '2022-07-31'),
            ep('SKILLED_WORKER', '2023-08-01', '2027-01-30', engineer),
            ep('HONG_KONG_BNO', '2027-01-31', '2032-01-30'),
          ],
          { incomeYears: [] },
        ),
      }).summary,
    ).toContain('按 BN(O) 推算，最早是 2028-07-04，');
    // The first of two such grants: a child who can apply on their own
    // permission before the parent can.
    const child = person(
      [
        ep('SKILLED_WORKER', '2023-08-01', '2027-01-30', childOf),
        ep('HONG_KONG_BNO', '2027-01-31', '2027-12-31', childOf),
        ep('HONG_KONG_BNO', '2028-01-01', '2032-12-31'),
      ],
      { dateOfBirth: '2012-05-05' },
    );
    expect(
      reform({
        timeline: child,
        principal: person([
          ep('SKILLED_WORKER', '2026-01-01', '2027-01-30', engineer),
          ep('HONG_KONG_BNO', '2027-01-31', '2032-01-30'),
        ]),
      }).summary,
    ).toContain('按 BN(O) 推算，最早是 2028-07-04，');
    // Another route outside the reform before it is named without a day.
    expect(
      reform({
        timeline: person(
          [
            ep('SKILLED_WORKER', '2023-08-01', '2027-01-30', engineer),
            ep('BEREAVED_PARTNER', '2027-01-31', '2027-12-31'),
            ep('HONG_KONG_BNO', '2028-01-01', '2032-12-31'),
          ],
          { incomeYears: [] },
        ),
      }).summary,
    ).toMatch(/丧偶伴侣许可.*不适用这一栏的年限和收入要求。$/);
    // None where it ends before the five years are complete.
    const short = person(
      [
        ep('SKILLED_WORKER', '2025-08-01', '2027-01-30', engineer),
        ep('HONG_KONG_BNO', '2027-01-31', '2028-01-30'),
        ep('STUDENT', '2028-01-31', '2031-01-30'),
      ],
      { incomeYears: [] },
    );
    expect(reform({ timeline: short }).summary).toMatch(
      /不适用这一栏的年限和收入要求。$/,
    );
    // Current law gives no date for the others.
    expect(reform({ timeline: then('BEREAVED_PARTNER') }).summary).toBe(
      '你登记的 2027-01-31 起的丧偶伴侣许可不在改革框架内：换过去以后仍按这条路线现有的安排定居，不适用这一栏的年限和收入要求。',
    );
  });

  test('not next to a date, for a route inside it, nor once on it', () => {
    const income = Array.from({ length: 6 }, (_, i) => ({
      taxYear: `${2020 + i}-${21 + i}`,
      earnings: 60000,
    }));
    const dated = reform({
      timeline: person(
        [
          ep('SKILLED_WORKER', '2022-08-01', '2028-01-30', engineer),
          ep('HONG_KONG_BNO', '2028-01-31', '2033-01-30'),
        ],
        { incomeYears: income },
      ),
    });
    expect(dated.earliestDate).toBe('2027-08-01');
    expect(dated.summary).toBeUndefined();
    // Nor one that only holds if the time on Tier 1 does not count (PD-747).
    const completes = reform({
      timeline: person(
        [
          ep('TIER_1', '2019-08-01', '2023-07-31'),
          ep('SKILLED_WORKER', '2023-08-01', '2028-12-30', engineer),
          ep('HONG_KONG_BNO', '2028-12-31', '2033-12-30'),
        ],
        { incomeYears: income },
      ),
    });
    expect(completes.pathwayCompletionDate).toBe('2028-08-01');
    expect(completes.earliestDate).toBeUndefined();
    expect(completes.summary).toBeUndefined();
    for (const timeline of [
      then('GLOBAL_TALENT'),
      person([
        ep('HONG_KONG_BNO', '2019-08-01', '2023-07-31'),
        ep('SKILLED_WORKER', '2023-08-01', '2028-07-31', engineer),
      ]),
    ]) {
      const inside = reform({ timeline: { ...timeline, incomeYears: [] } });
      expect(inside.outcome).toBe('INSUFFICIENT_INFORMATION');
      expect(inside.earliestDate).toBeUndefined();
      expect(inside.summary).toBeUndefined();
    }
    expect(
      reform({ timeline: then('HONG_KONG_BNO') }, '2027-01-31').summary,
    ).toBeUndefined();
  });
});

describe('the fifteen years of the English exception', () => {
  test('one day without permission starts them again (EL 1.1(d)(i))', () => {
    // On Student permission from 2014-07-01, then Hong Kong BN(O).
    const family = (from: string) => ({
      timeline: person(
        [
          ep('STUDENT', '2014-07-01', '2024-06-30'),
          ep('HONG_KONG_BNO', '2024-07-01', '2028-06-30', partnerOf),
          ep('HONG_KONG_BNO', from, '2033-12-31', partnerOf),
        ],
        a2,
      ),
      principal: person([ep('HONG_KONG_BNO', '2024-07-01', '2033-12-31')]),
    });
    const unbroken = assess(december, family('2028-07-01'));
    expect(unbroken.earliestDate).toBe('2029-07-01');
    expect(unbroken.rule('CL-ENGLISH')?.status).toBe('UNKNOWN');
    const gap = family('2028-07-02');
    const now = assess(december, gap);
    expect(now.earliestDate).toBeUndefined();
    expect(now.summary).not.toContain('15 年');
    // The day the five years are complete again: nineteen years after they
    // came, five of them without a break.
    const later = assess('2033-06-04', gap);
    expect(later.outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(later.rule('CL-ENGLISH')?.status).toBe('FAIL');
    // Fifteen years from the day after the gap.
    expect(onDay('2043-06-01', december, gap).earliestDate).toBe('2043-07-02');
  });

  test('continuous leave on the 5-year family route as well (KoLL 3.2)', () => {
    const partner = (from: string) =>
      assess('2037-01-01', {
        timeline: person(
          [
            ep('FAMILY_PARTNER_OR_PARENT', '2021-06-01', '2028-06-30', {
              familyPermission: 'PARTNER_FIVE_YEAR',
            }),
            ep('FAMILY_PARTNER_OR_PARENT', from, '2039-12-31', {
              familyPermission: 'PARTNER_FIVE_YEAR',
            }),
          ],
          {
            ...a2,
            relationships: [
              { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
            ],
          },
        ),
      }).rule('CL-ENGLISH')?.status;
    expect(partner('2028-07-01')).toBe('UNKNOWN');
    expect(partner('2028-07-02')).toBe('FAIL');
  });
});

describe('the reform column names what the principal still has to confirm', () => {
  const income = [2020, 2021, 2022, 2023, 2024, 2025].map((year) => ({
    taxYear: `${year}-${year - 1999}`,
    earnings: 60000,
  }));
  const talents = (extra: Partial<PersonTimeline> = {}) =>
    person([ep('GLOBAL_TALENT', '2023-07-01', '2028-12-31', prize)], {
      incomeYears: income,
      ...extra,
    });
  const follower = (
    kind: typeof partnerOf | typeof childOf,
    extra: Partial<PersonTimeline> = {},
  ) =>
    person([ep('GLOBAL_TALENT', '2023-07-01', '2028-12-31', kind)], {
      incomeYears: income,
      ...extra,
    });
  const reform = (family: Family, simulationDate = december) => {
    const column = evaluate({ ...family, simulationDate }).byRuleSet[
      'earned-settlement-2026-11'
    ]!;
    return {
      ...column,
      pathway: column.rules.find((r) => r.id === 'ES-DEPENDANT-PATHWAY')!,
    };
  };
  const noTest = { lifeInTheUk: undefined };

  test('for the day projected, as under current law (§24)', () => {
    const family = {
      timeline: follower(partnerOf),
      principal: talents(noTest),
    };
    const result = reform(family);
    // As their own result: on the same day, with that left to confirm.
    expect(result.outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(result.earliestDate).toBe('2028-07-01');
    expect(result.pathway).toMatchObject({
      status: 'UNKNOWN',
      explanation:
        '主申请人的 5 年路径于 2028-07-01 满期，届时伴侣的合格期也已达到同样年限。双方各自满足相关要求即可一同定居。前提是主申请人的「通过 Life in the UK 考试」得到满足或确认。截至 2026-12-27 尚未满期。',
      principalNeeds: [
        {
          id: 'ES-KOL',
          title: '通过 Life in the UK 考试',
          status: 'UNKNOWN',
        },
      ],
    });
    expect(reform({ ...family, locale: 'en' }).pathway.explanation).toContain(
      'It depends on the principal applicant’s “Pass the Life in the UK test” being met or confirmed.',
    );
    // The same answers on that day.
    expect(reform(family, '2028-07-01').outcome).toBe(
      'INSUFFICIENT_INFORMATION',
    );
    // Answered, only the time is short.
    const answered = reform({ ...family, principal: talents() });
    expect(answered.earliestDate).toBe('2028-07-01');
    expect(answered.pathway.status).toBe('FAIL');
    expect(answered.pathway.explanation).not.toContain('前提是');
    expect(answered.pathway.principalNeeds).toBeUndefined();
  });

  test('all of it, for a child too, and next to what the policy leaves open', () => {
    const principal = talents({ ...noTest, english: undefined });
    const child = reform({
      timeline: follower(childOf, { dateOfBirth: '2015-01-01' }),
      principal,
    });
    expect(child.earliestDate).toBe('2028-07-01');
    expect(child.pathway.explanation).toContain(
      '前提是主申请人的「定居英语要求（B2；UKRS 难民 A2）」「通过 Life in the UK 考试」得到满足或确认。',
    );
    // What the response itself leaves open is kept: public funds an adult used
    // (PD-062), the age of 25 with a health exemption (PD-651), and both.
    const benefits = [{ benefitType: 'UNIVERSAL_CREDIT', from: '2025-01-01' }];
    const health = { dateOfBirth: '2003-01-01', earningsExemptHealth: true };
    for (const [timeline, pending] of [
      [follower(partnerOf, { benefits }), 'PD-062'],
      [follower(childOf, health), 'PD-651'],
      [follower(childOf, { ...health, benefits }), 'PD-013'],
    ] as const)
      expect(reform({ timeline, principal }).pathway).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining('前提是主申请人的「定居英语要求'),
        pendingDetails: expect.arrayContaining([pending]),
        principalNeeds: [{ id: 'ES-ENGLISH-B2' }, { id: 'ES-KOL' }],
      });
    // A principal who may be eligible today has no day to come: the partner,
    // who joined later, is told of the details still to be set.
    const today = reform(
      {
        timeline: {
          ...follower(partnerOf),
          episodes: [
            ep('GLOBAL_TALENT', '2024-07-01', '2028-12-31', partnerOf),
          ],
        },
        principal: talents({
          benefits: [
            {
              benefitType: 'SOMETHING_ELSE',
              from: '2025-01-01',
              to: '2025-03-31',
            },
          ],
        }),
      },
      '2028-07-01',
    );
    expect(today.earliestDate).toBe('2029-07-01');
    expect(today.pathway.explanation).toContain('取决于政府未定的细节');
    expect(today.pathway.explanation).not.toContain('前提是');
    expect(today.pathway.principalNeeds).toBeUndefined();
  });

  test('nor what they are exempt from by the day of the dependant', () => {
    // 63 when their five years are complete, 65 on 2030-01-01.
    const principal = talents({ ...noTest, dateOfBirth: '1965-01-01' });
    const joining = (from: string) =>
      reform({
        timeline: {
          ...follower(partnerOf),
          episodes: [ep('GLOBAL_TALENT', from, '2028-12-31', partnerOf)],
        },
        principal,
      });
    const before = joining('2024-07-01');
    expect(before.earliestDate).toBe('2029-07-01');
    expect(before.pathway.explanation).toContain('前提是主申请人的「通过 Life');
    const after = joining('2025-07-01');
    expect(after.earliestDate).toBe('2030-07-01');
    expect(after.pathway.status).toBe('FAIL');
    expect(after.pathway.explanation).not.toContain('前提是');
    // Nor what they meet on their own day and not on that later one, in
    // another job by then.
    const nurse = reform({
      timeline: person(
        [ep('SKILLED_WORKER', '2024-07-01', '2031-12-31', partnerOf)],
        { incomeYears: income },
      ),
      principal: person(
        [
          ep('SKILLED_WORKER', '2022-07-01', '2027-12-31', {
            socCode: '2237',
            salary: 40000,
          }),
          ep('SKILLED_WORKER', '2028-01-01', '2031-12-31', engineer),
        ],
        {
          incomeYears: income.map((year) => ({ ...year, earnings: 40000 })),
        },
      ),
    });
    expect(nurse).toMatchObject({
      pathwayYears: 5,
      earliestDate: '2029-07-01',
    });
    expect(nurse.pathway.explanation).toContain('2027-07-01 满期');
    expect(nurse.pathway.explanation).not.toContain('前提是');
  });

  test('residence that is open makes the date conditional, as said already', () => {
    // Whether time on Tier 1 counts is open (PD-747).
    const principal = {
      ...talents(noTest),
      episodes: [
        ep('TIER_1', '2022-01-01', '2023-06-30'),
        ep('GLOBAL_TALENT', '2023-07-01', '2028-12-31', prize),
      ],
    };
    const { pathway, pathwayCompletionDate, assumptions } = reform({
      timeline: follower(partnerOf),
      principal,
    });
    expect(pathwayCompletionDate).toBe('2028-07-01');
    expect(assumptions.join('')).toContain('主申请人的路径日期只是条件满期日');
    expect(pathway.principalNeeds).toEqual([
      expect.objectContaining({ id: 'ES-KOL' }),
    ]);
  });

  test('of pathways of the same length, one with nothing to confirm comes first', () => {
    // The partner of a British citizen, on low earnings, with the last tax
    // year left out: five years as one, or on earnings that may be enough.
    const partner = person(
      [
        ep('FAMILY_PARTNER_OR_PARENT', '2024-08-13', '2029-12-31', {
          familyPermission: 'PARTNER_FIVE_YEAR',
        }),
      ],
      {
        incomeYears: ['2023-24', '2024-25'].map((taxYear) => ({
          taxYear,
          earnings: 30000,
        })),
        relationships: [
          { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
        ],
      },
    );
    const own = reform({ timeline: partner });
    expect(own.earliestDate).toBe('2029-08-13');
    expect(own.decidedBy).toContain('ES-BRITISH-CONNECTION');
    expect(own.decidedBy).not.toContain('ES-EARNINGS-5Y');
    const child = reform({
      timeline: person(
        [ep('FAMILY_PARTNER_OR_PARENT', '2024-08-13', '2029-12-31', childOf)],
        { dateOfBirth: '2015-01-01' },
      ),
      principal: partner,
    });
    expect(child.earliestDate).toBe('2029-08-13');
    expect(child.pathway.explanation).not.toContain('前提是');
  });
});

describe('the summary names a route that lost out, and the check that says why', () => {
  const worker = (from: string, to: string, salary = 30000) =>
    ep('SKILLED_WORKER', from, to, { socCode: '2134', salary });
  const basis = 'Skilled Worker 5 年定居的依据与薪资（HC 791）';
  const oneOff = 'Skilled Worker 5 年定居的一次性申请机会（HC 791）';

  test('five years as a Skilled Worker, on too low a salary (SW 23A.3)', () => {
    const family = (salary?: number) => ({
      timeline: person([worker('2022-06-15', '2027-12-31', salary)]),
    });
    const low = assess(june, family());
    expect(low).toMatchObject({
      earliestDate: '2032-05-18',
      decidedBy: ['CL-ENGLISH', 'CL-KOL', 'CL-LR-RESIDENCE-10Y'],
      summary: `按技术工作者（5 年）定居，条件不满足，原因见「${basis}」一项。`,
    });
    expect(low.rule('CL-SW-FIVE-YEAR')).toMatchObject({
      title: basis,
      status: 'FAIL',
    });
    expect(assess(june, { ...family(), locale: 'en' }).summary).toBe(
      'The requirements for settling under Skilled Worker (5 years) are not met; see “Basis and salary for Skilled Worker settlement after 5 years (HC 791)” for why.',
    );
    // After what English takes, where that is short.
    expect(
      assess(june, {
        timeline: person([worker('2022-06-15', '2027-12-31')], a2),
      }).summary,
    ).toBe(
      `达到 B2 的话，长居 2032-05-18 就可以递交。按技术工作者（5 年）定居，条件不满足，原因见「${basis}」一项。`,
    );
    expect(assess(june, family(60000)).summary).toBeUndefined();
  });

  test('the check on what rules it out: a missed deadline, two of them, the permissions recorded', () => {
    // The five years were complete on 2027-05-20 (SW 19.2(e)(ii)(1)).
    const missed = (salary: number) =>
      assess('2027-12-01', {
        timeline: person([
          worker('2022-05-20', '2027-05-31', salary),
          worker('2027-06-01', '2031-05-31', salary),
        ]),
      }).summary;
    expect(missed(60000)).toBe(
      `按技术工作者（5 年）定居，条件不满足，原因见「${oneOff}」一项。`,
    );
    expect(missed(30000)).toBe(
      `按技术工作者（5 年）定居，条件不满足，原因见「${basis}」「${oneOff}」两项。`,
    );
    const leaving = assess(december, {
      timeline: person([
        worker('2023-08-01', '2027-01-30', 60000),
        ep('STUDENT', '2027-01-31', '2030-01-30'),
      ]),
    });
    expect(leaving.earliestDate).toBe('2033-07-04');
    expect(leaving.summary).toBe(
      '按技术工作者（5 年）定居，条件不满足，原因见「Skilled Worker 定居的 5 年连续合格居留」一项。',
    );
    expect(leaving.rule('CL-SW-RESIDENCE-5Y')?.explanation).toContain(
      '无法给出满足居留要求的申请日',
    );
    // The residence has a day, 2027-04-20, that is past the deadline.
    expect(
      assess(december, {
        timeline: person([worker('2022-03-15', '2027-01-20', 60000)], {
          absences: [{ from: '2027-02-10', to: '2027-04-20' }],
        }),
      }).summary,
    ).toBe(`按技术工作者（5 年）定居，条件不满足，原因见「${oneOff}」一项。`);
    // Care work, where the period is that in the job (SW 21.2(b)(i)).
    const care = (from: string, to: string) =>
      ep('SKILLED_WORKER', from, to, { socCode: '6135', salary: 55000 });
    expect(
      assess('2028-05-11', {
        timeline: person([
          care('2022-03-15', '2027-03-14'),
          care('2027-03-15', '2031-05-20'),
        ]),
      }).summary,
    ).toBe(`按技术工作者（5 年）定居，条件不满足，原因见「${oneOff}」一项。`);
    // Also under the rules since the reform, which have checks of their own.
    expect(
      assess(june, {
        timeline: person([
          worker('2023-08-01', '2028-01-30', 60000),
          ep('STUDENT', '2028-01-31', '2031-01-30'),
        ]),
      }).summary,
    ).toBe(leaving.summary);
  });

  test('only one that would have come before', () => {
    // The ten years fail for the salary too, on the day of Long Residence.
    const law = assess(june, {
      timeline: person([worker('2024-06-15', '2029-12-31')]),
    });
    expect(law.earliestDate).toBe('2034-05-18');
    expect(law.summary).not.toContain('10 年');
    // Nor Long Residence, which is no route of its own: here with no
    // permission today, on the last one for protection (STP 1.3).
    const expired = assess(december, {
      timeline: person([ep('CORE_PROTECTION', '2022-07-07', '2026-12-20')]),
    });
    expect(expired.earliestDate).toBe('2027-07-07');
    expect(expired.summary).toBeUndefined();
    // Nothing on a later one where today it only takes English.
    const today = assess('2028-07-31', {
      timeline: person(
        [
          worker('2021-03-22', '2029-07-12', 72000),
          ep('SCALE_UP', '2029-07-13', '2031-01-03'),
        ],
        b1,
      ),
    });
    expect(today.earliestDate).toBeUndefined();
    expect(today.summary).toContain('技术工作者（5 年）现在就可以递交');
    expect(today.summary).not.toContain('条件不满足');
  });

  test('also one recorded for later, with the check on it', () => {
    // The endorsement was left out, and time on Global Talent counts towards
    // the five years on the Skilled Worker permission to come (SW 21.2).
    const later = {
      timeline: person([
        ep('GLOBAL_TALENT', '2024-09-01', '2027-06-30'),
        worker('2027-07-01', '2032-06-30'),
      ]),
    };
    const law = assess(december, later);
    expect(law.earliestDate).toBe('2034-08-04');
    expect(law.summary).toBe(
      `按全球人才路线定居，还排不出日期，原因见「Global Talent 连续 3 年或 5 年」一项。按你登记的 2027-07-01 起的技术工作者许可定居，条件不满足，原因见「${basis}」一项。`,
    );
    expect(law.rule('CL-SW-FIVE-YEAR')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringMatching(
        /^你登记的技术工作者许可 2027-07-01 才开始，按那时判断：.*低于/,
      ),
    });
    // Only that one of its checks.
    expect(law.rule('CL-SW-ONE-OFF')).toBeUndefined();
    expect(assess(december, { ...later, locale: 'en' }).summary).toContain(
      'The requirements for settling on the Skilled Worker permission you recorded from 2027-07-01 are not met',
    );
    // It does not put off how far ahead the exemption at 65 is looked for: on
    // 2040-01-01, more than ten years away.
    expect(
      assess('2028-07-31', {
        timeline: person(
          [
            ep('GLOBAL_TALENT', '2023-04-24', '2030-08-24', prize),
            ep('YOUTH_MOBILITY', '2030-08-25', '2034-07-19'),
            worker('2034-07-20', '2037-12-24'),
          ],
          { ...a2, dateOfBirth: '1975-01-01' },
        ),
      }).earliestDate,
    ).toBeUndefined();
  });

  test('a partner on the 5-year route: the finances, or a later gap or route', () => {
    const partner = (episodes: ImmigrationEpisode[], cashSavings: number) =>
      person(episodes, {
        cashSavings,
        incomeYears: [
          { taxYear: '2025-26', earnings: 12000, partnerEarnings: 0 },
        ],
        relationships: [
          { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
        ],
      });
    const five = (from: string, to: string) =>
      ep('FAMILY_PARTNER_OR_PARENT', from, to, {
        familyPermission: 'PARTNER_FIVE_YEAR',
      });
    expect(
      assess(december, {
        timeline: partner([five('2023-02-01', '2028-01-31')], 0),
      }),
    ).toMatchObject({
      earliestDate: '2033-01-04',
      summary:
        '按家庭伴侣或父母路线定居，条件不满足，原因见「5 年伴侣路线的财务要求」一项。',
    });
    const explains = (...episodes: ImmigrationEpisode[]) => {
      const law = assess(december, { timeline: partner(episodes, 90000) });
      return [
        law.earliestDate,
        law.summary,
        law.rule('CL-FAMILY-RESIDENCE')?.explanation.split('；')[1],
      ];
    };
    expect(explains(five('2025-02-01', '2030-01-31'))).toEqual([
      '2030-02-01',
      undefined,
      '2030-02-01 满 5 年（E-ILRP.1.3）。',
    ]);
    expect(
      explains(
        five('2025-02-01', '2027-06-30'),
        ep('STUDENT', '2027-07-01', '2032-01-01'),
      ),
    ).toEqual([
      '2035-01-04',
      '按家庭伴侣或父母路线定居，条件不满足，原因见「家庭伴侣路线的连续居留」一项。',
      '登记的许可在 2030-02-01 满 5 年以前有空档或转到别的路线，连续期间会中断（E-ILRP.1.3）。',
    ]);
    expect(
      explains(
        five('2025-02-01', '2027-06-30'),
        five('2027-08-01', '2032-01-01'),
      ),
    ).toEqual([
      '2032-08-01',
      undefined,
      '登记的许可在 2030-02-01 满 5 年以前有空档或转到别的路线，从 2027-08-01 重新起算，2032-08-01 满 5 年（E-ILRP.1.3）。',
    ]);
  });

  test('a dependant: the principal cannot settle, unless it is their English', () => {
    const relative = {
      timeline: person([
        ep('HONG_KONG_BNO', '2024-07-01', '2029-12-31', {
          role: 'DEPENDANT',
          dependantOf: 'RELATIVE',
        }),
      ]),
    };
    // Off the route before their five years are complete.
    const leaving = [
      ep('HONG_KONG_BNO', '2024-07-01', '2027-12-31'),
      ep('STUDENT', '2028-01-01', '2031-12-31'),
    ];
    const law = assess(december, { ...relative, principal: person(leaving) });
    expect(law.earliestDate).toBe('2034-06-03');
    expect(law.summary).toBe(
      '按 BN(O) 路线随主申请人定居，条件不满足，原因见「Hong Kong BN(O) 子女或 adult dependant relative 随主申请人定居」一项。',
    );
    // On their English it is said what it takes.
    const short = assess(december, {
      timeline: person(
        [ep('HONG_KONG_BNO', '2021-07-01', '2029-12-31', childOf)],
        { dateOfBirth: '2016-01-01' },
      ),
      principal: person([ep('HONG_KONG_BNO', '2021-07-01', '2029-12-31')], a2),
    });
    expect(short.rule('CL-HKBNO-DEPENDANT')?.status).toBe('FAIL');
    expect(short.summary).toBe('主申请人达到 B1 的话，你现在就可以递交。');
  });

  test('not a check that only shows where they are today', () => {
    const away = { absences: [{ from: '2026-12-20', to: '2027-01-05' }] };
    const talents = [
      ep('GLOBAL_TALENT', '2024-09-01', '2027-06-30', promise),
      ep('STUDENT', '2027-07-01', '2031-01-01'),
    ];
    expect(assess(december, { timeline: person(talents) }).summary).toContain(
      '条件不满足',
    );
    const law = assess(december, { timeline: person(talents, away) });
    expect(law.rule('CL-GT-RESIDENCE')?.explanation).toContain('境外');
    expect(law.summary).toBeUndefined();
  });
});
