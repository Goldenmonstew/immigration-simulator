import { describe, expect, test } from 'vitest';
import type { ImmigrationEpisode } from '../src/types';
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
} from './uk-people';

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
      '按你登记的 2027-01-31 起的全球人才许可定居，还排不出日期，原因见「Global Talent 连续 3 年或 5 年」一项。',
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
    // The partner's own five years start with the switch (GT 30.1).
    const partner = { timeline: following(partnerOf, '1991-01-01'), principal };
    expect(assess(december, partner).earliestDate).toBe('2032-01-03');
    expectHolds(december, partner);
  });

  test('a principal can only apply on a route while they hold it', () => {
    // Their five years for BN(O) are complete in 2029-07. From 2029-12-26 both
    // are on Global Talent, where the principal needs five years of its own.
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
      earliestDate: '2034-11-28',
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
    ).toBeUndefined();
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
