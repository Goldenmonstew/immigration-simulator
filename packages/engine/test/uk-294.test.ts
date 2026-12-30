import { describe, expect, test } from 'vitest';
import { evaluate } from '../src/evaluate';
import {
  a2,
  assess,
  december,
  engineer,
  ep,
  june,
  LAW,
  partnerOf,
  person,
  prize,
} from './uk-people';

// Task 294: each sentence of the summary holds as it stands (contracts §23).

const oneOff = 'Skilled Worker 5 年定居的一次性申请机会（HC 791）';
/** 65 on 2029-09-01. */
const nearly65 = { dateOfBirth: '1964-09-01', ...a2 };

describe('what a day in the summary leaves to confirm is said with it', () => {
  test('for today, on the route of the result (the App’s example)', () => {
    const worker = { ...engineer, salary: 64000 };
    const at = '2027-03-26';
    const applicant = (english: object, more: object = {}) => ({
      timeline: person(
        [
          ep('SKILLED_WORKER', '2021-12-01', '2024-11-30', worker),
          ep('SKILLED_WORKER', '2024-12-01', '2028-11-30', worker),
        ],
        { dateOfBirth: '1962-04-24', ...english, ...more },
      ),
    });
    expect(assess(at, applicant({ english: { cefrLevel: 'A1' } }))).toEqual(
      expect.objectContaining({
        earliestDate: '2027-04-24',
        summary: `达到 B2 的话，技术工作者（5 年）现在就可以递交；还要确认：${oneOff}。2027-04-24 时你已满 65 岁，免英语和 Life in the UK，所以这里按这一天算。`,
      }),
    );
    // As with that English: nothing else is open.
    const met = assess(at, applicant({ english: { cefrLevel: 'B2' } }));
    expect(met.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(
      met.rules
        .filter(({ status }) => status === 'UNKNOWN')
        .map(({ title }) => title),
    ).toEqual([oneOff]);
    // Answered, there is nothing to confirm.
    expect(
      assess(
        at,
        applicant(
          { english: { cefrLevel: 'A1' } },
          { skilledWorkerFiveYear: { date: at, refused: false } },
        ),
      ).summary,
    ).toContain('技术工作者（5 年）现在就可以递交。');
  });

  test('for a later day, and not again for waiting on the same route', () => {
    const worker = (extra: object) =>
      assess(june, {
        timeline: person(
          [ep('SKILLED_WORKER', '2023-07-01', '2030-12-31', engineer)],
          extra,
        ),
      }).summary;
    expect(worker(a2)).toBe(
      `达到 B2 的话，技术工作者（5 年）2028-06-03 就可以递交；还要确认：${oneOff}。`,
    );
    // What the date itself leaves open is said with the checks.
    expect(worker(nearly65)).toBe(
      '按技术工作者（5 年），英语不够（要 B2）。等到 2029-09-01 再递交的话，你已满 65 岁，免英语和 Life in the UK。',
    );
    const family = person(
      [
        ep('FAMILY_PARTNER_OR_PARENT', '2023-07-01', '2030-12-31', {
          familyPermission: 'PARTNER_FIVE_YEAR',
        }),
      ],
      {
        ...a2,
        relationships: [
          { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
        ],
      },
    );
    expect(assess(june, { timeline: family }).summary).toContain(
      '2028-07-01 就可以递交；还要确认：5 年伴侣路线的财务要求。',
    );
  });

  test('for what the principal has to confirm besides', () => {
    const family = {
      timeline: person([
        ep('SKILLED_WORKER', '2023-07-01', '2030-12-31', partnerOf),
      ]),
      principal: person(
        [ep('SKILLED_WORKER', '2023-07-01', '2030-12-31', engineer)],
        nearly65,
      ),
    };
    expect(assess(june, family).summary).toContain(
      `主申请人达到 B2 的话，你 2028-06-03 就可以递交；还要确认：主申请人的「${oneOff}」。`,
    );
    expect(assess(june, { ...family, locale: 'en' }).summary).toContain(
      'If the principal applicant has B2 English, you could apply from 2028-06-03. Still to confirm for the principal applicant: “One-off opportunity for Skilled Worker settlement after 5 years (HC 791)”.',
    );
  });

  test('the principal needs the level of the day on which both apply', () => {
    // The principal could apply now with B1; together in 2028 it takes B2.
    const { summary } = assess(december, {
      timeline: person([
        ep('GLOBAL_TALENT', '2023-07-01', '2030-12-31', partnerOf),
      ]),
      principal: person(
        [ep('GLOBAL_TALENT', '2021-01-31', '2030-12-31', prize)],
        a2,
      ),
    });
    expect(summary).toBe('主申请人达到 B2 的话，你 2028-06-03 就可以递交。');
  });
});

describe('the day an assumption about English is for is given', () => {
  test('Long Residence, on the simulation date', () => {
    const worker = person(
      [ep('SKILLED_WORKER', '2025-07-01', '2030-06-30', engineer)],
      { english: { cefrLevel: 'A1' } },
    );
    const said = (locale: 'zh-CN' | 'en') =>
      assess('2026-12-30', { timeline: worker, locale }).assumptions.filter(
        (text) => text.includes('LR 13.1'),
      );
    expect(said('zh-CN')).toEqual([
      expect.stringContaining(
        '以模拟日期 2026-12-30 为准：英语 A1，低于定居要求的 B1',
      ),
    ]);
    expect(said('en')).toEqual([
      expect.stringContaining(
        'as of the simulation date, 2026-12-30. English at A1, below the B1',
      ),
    ]);
  });

  test('a previous UK Ancestry permission, on the day to apply', () => {
    // Abroad until 2027-05-10: that day decides, and needs B2. The route they
    // are on needs no English, so the date is on that one.
    const timeline = person(
      [
        ep('UK_ANCESTRY', '2018-01-01', '2023-12-31'),
        ep('INNOVATOR_FOUNDER', '2024-06-01', '2028-12-31'),
      ],
      {
        english: { cefrLevel: 'B1' },
        absences: [{ from: '2027-01-10', to: '2027-05-10' }],
      },
    );
    for (const [locale, text] of [
      ['zh-CN', '按此前的 UK Ancestry 许可定居时，以 2027-05-10 为准：英语 B1'],
      [
        'en',
        'For settlement on the previous UK Ancestry permission, as of 2027-05-10: English at B1',
      ],
    ] as const)
      expect(
        evaluate({ timeline, simulationDate: '2027-02-01', locale }).byRuleSet[
          LAW
        ]!.assumptions,
      ).toContainEqual(expect.stringContaining(text));
  });
});
