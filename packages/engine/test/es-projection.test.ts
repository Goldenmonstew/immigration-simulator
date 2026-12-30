import { describe, expect, test } from 'vitest';
import { addDays, addYears } from '../src/dates';
import { evaluate } from '../src/evaluate';
import type {
  ImmigrationEpisode,
  IncomeYear,
  PersonTimeline,
} from '../src/types';
import {
  a2,
  childOf,
  december,
  engineer,
  ep,
  partnerOf,
  person,
} from './uk-people';
import type { Family } from './uk-people';

// Earned Settlement dates (contracts §24): each pathway as on the day it can
// be used, with the income of the last tax year going on (task 293).

const until = '2030-08-31';
const b2 = { english: { cefrLevel: 'B2' } } as const;
const worker = (from: string, socCode = engineer.socCode) =>
  ep('SKILLED_WORKER', from, until, { ...engineer, socCode });

/** The seven tax years to 2025-26, or fewer; `undefined` was left blank. */
const income = (...earnings: (number | undefined)[]): IncomeYear[] =>
  earnings.map((amount, i) => {
    const year = 2026 - earnings.length + i;
    return {
      taxYear: `${year}-${(year + 1) % 100}`,
      ...(amount !== undefined && { earnings: amount }),
    };
  });
const flat = (amount: number) => income(...Array(7).fill(amount));

function reform(simulationDate: string, family: Family) {
  const result = evaluate({ ...family, simulationDate });
  const column = result.byRuleSet['earned-settlement-2026-11']!;
  const rule = (id: string) => column.rules.find((r) => r.id === id)!;
  return { ...column, rule, text: (id: string) => rule(id).explanation };
}

/** The same people on a later day, with every later tax year entered. */
function onDay(date: string, { timeline, principal }: Family) {
  const entered = (one: PersonTimeline): PersonTimeline => {
    const last = one.incomeYears.at(-1);
    const permission = one.episodes.at(-1)!;
    return {
      ...one,
      episodes: [
        ...one.episodes.slice(0, -1),
        { ...permission, validTo: addYears(date, 20) },
      ],
      incomeYears: [
        ...one.incomeYears,
        ...Array.from({ length: 25 }, (_, i) => ({
          ...last,
          taxYear: `${2026 + i}-${27 + i}`,
        })),
      ],
    };
  };
  return reform(date, {
    timeline: entered(timeline),
    ...(principal && { principal: entered(principal) }),
  });
}

/** Open on the projected date by the same pathway, and not on the day before. */
function expectHolds(family: Family) {
  const { earliestDate, pathwayYears } = reform(december, family);
  expect(onDay(earliestDate!, family)).toMatchObject({
    outcome: 'LIKELY_ELIGIBLE',
    pathwayYears,
  });
  expect(onDay(addDays(earliestDate!, -1), family).outcome).not.toBe(
    'LIKELY_ELIGIBLE',
  );
}

describe('earnings of the years before the day of the application', () => {
  const since = (from: string, incomeYears: IncomeYear[], extra: object = {}) =>
    ({
      timeline: person([worker(from)], { ...b2, incomeYears, ...extra }),
    }) satisfies Family;

  test.each([
    // [who, from, earnings, date, years]
    [
      'two years of enough so far, for the ten-year pathway',
      '2024-01-01',
      income(undefined, undefined, undefined, 0, 5000, 40000, 40000),
      '2034-01-01',
      10,
    ],
    [
      'a raise last year, for the five-year pathway',
      '2025-01-01',
      income(30000, 30000, 30000, 30000, 30000, 30000, 60000),
      '2030-01-01',
      5,
    ],
    [
      'high earnings that ended two years ago',
      '2025-01-01',
      income(60000, 60000, 60000, 60000, 60000, 30000, 30000),
      '2035-01-01',
      10,
    ],
    [
      'the five years complete, and a raise last year: the third year of it',
      '2021-01-01',
      income(30000, 30000, 30000, 30000, 30000, 30000, 60000),
      '2028-04-06',
      5,
    ],
    [
      'three years at the highest rate by then',
      '2025-05-01',
      income(20000, 20000, 20000, 20000, 20000, 130000, 130000),
      '2028-05-01',
      3,
    ],
  ])('%s', (_, from, incomeYears, earliestDate, pathwayYears) => {
    const family = since(from, incomeYears);
    expect(reform(december, family)).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate,
      pathwayYears,
    });
    expectHolds(family);
  });

  test('each check says which day it is for, and what was different', () => {
    const dropped = since(
      '2025-01-01',
      income(60000, 60000, 60000, 60000, 60000, 30000, 30000),
    );
    const { rule, text, shorterPathwaysNotUsed } = reform(december, dropped);
    expect(rule('ES-EARNINGS-5Y').status).toBe('FAIL');
    expect(text('ES-EARNINGS-5Y')).toMatch(
      /^按 5 年路径满期的 2030-01-01 判断：2024-25 至 2028-29 这 5 个 tax year 中，有 0 年收入达到 £50,271，需要 3 年。2026-12-27 时可能够：2021-22 至 2025-26 这 5 个 tax year 中，有 3 年收入达到 £50,271.*到那天，较早的几年已经不在回看的范围里。$/,
    );
    expect(text('ES-EARNINGS-10Y')).toBe(
      '按预计申请日 2035-01-01 判断：2027-28 至 2033-34 这 7 个 tax year 中，有 7 年收入达到 £12,571，需要 5 年。',
    );
    expect(text('ES-RESIDENCE')).toContain(
      '10 年路径的居留还不够，2035-01-01 满 10 年。',
    );
    expect(shorterPathwaysNotUsed).toContainEqual({
      years: 5,
      entry: 'ES-EARNINGS-5Y',
      status: 'FAIL',
      ruleIds: ['ES-EARNINGS-5Y'],
    });
    expect(
      reform(december, { ...dropped, locale: 'en' }).text('ES-EARNINGS-5Y'),
    ).toMatch(
      /^Assessed for 2030-01-01, when the 5 years are complete\. Earnings reached £50,271 in 0 of the 5 tax years 2024-25 to 2028-29; 3 needed\. On 2026-12-27 it may be enough: .* By then the earlier years are no longer in the period looked at\.$/,
    );
    // Waiting for the third year of a raise, with the residence complete.
    const raised = reform(
      december,
      since(
        '2021-01-01',
        income(30000, 30000, 30000, 30000, 30000, 30000, 60000),
      ),
    );
    expect(raised.rule('ES-RESIDENCE').status).toBe('PASS');
    expect(raised.text('ES-EARNINGS-5Y')).toBe(
      '按预计申请日 2028-04-06 判断：2023-24 至 2027-28 这 5 个 tax year 中，有 3 年收入达到 £50,271，需要 3 年。2026-12-27 还没有满足或确认：2021-22 至 2025-26 这 5 个 tax year 中，有 1 年收入达到 £50,271，需要 3 年。',
    );
    // What finds the same as today is not said again for the later day.
    expect(raised.text('ES-ENGLISH-B2')).toBe('英语 B2，达到 B2。');
  });

  test('a tax year not over on that day leaves it open, with the next one (PD-006)', () => {
    // Two years of the raise are over on 2027-09-01, and the third is not.
    const { earliestDate, pathwayYears, rule } = reform(
      december,
      since(
        '2022-09-01',
        income(30000, 30000, 30000, 30000, 30000, 30000, 60000),
      ),
    );
    expect({ earliestDate, pathwayYears }).toEqual({
      earliestDate: '2027-09-01',
      pathwayYears: 5,
    });
    expect(rule('ES-EARNINGS-5Y')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-006'],
      explanation: expect.stringMatching(
        /只算已结束的税年的话，2028-04-06 起就够。$/,
      ),
    });
  });

  test('the assumption names the tax year and the amount', () => {
    const { assumptions } = reform(december, since('2024-01-01', flat(40000)));
    expect(assumptions).toContain(
      '以后各税年的收入按 2025-26 税年推算：本人 £40,000。收入变了，日期也会变。',
    );
    expect(assumptions.join('')).not.toContain('不满十二个月');
    // The tax year of the arrival is a short one, unless it began with it.
    const arrived = (from: string, locale?: 'en') =>
      reform(december, {
        timeline: person([worker(from)], {
          ...b2,
          incomeYears: [
            { taxYear: '2025-26', earnings: 28000, partnerEarnings: 9000 },
          ],
        }),
        locale,
      }).assumptions;
    expect(arrived('2025-09-01')).toEqual(
      expect.arrayContaining([
        '以后各税年的收入按 2025-26 税年推算：本人 £28,000，伴侣 £9,000。收入变了，日期也会变。',
        '登记的第一段许可从 2025-09-01 开始，2025-26 税年不满十二个月，这样推算会偏低；可以按全年的收入另算一次。',
      ]),
    );
    expect(arrived('2025-04-06').join('')).not.toContain('不满十二个月');
    expect(arrived('2025-09-01', 'en')).toEqual(
      expect.arrayContaining([
        'Earnings in later tax years are taken as those of 2025-26: £28,000, £9,000 for the partner. If they change, so does the date.',
        'The first permission recorded starts on 2025-09-01, so 2025-26 was not a full year and this estimate is likely to be too low; try it again with the earnings of a full year.',
      ]),
    );
  });

  test('a short first year below the minimum is not taken for later ones', () => {
    const newcomer = (
      before: number | undefined,
      last: Partial<IncomeYear>,
      from = '2026-01-15',
      locale?: 'en',
    ) =>
      reform(december, {
        timeline: person([worker(from)], {
          ...b2,
          incomeYears: [
            ...income(...Array(7).fill(before)).slice(0, 6),
            { taxYear: '2025-26', ...last },
          ],
        }),
        locale,
      });
    // As if it had been left blank: a date, with the earnings to confirm.
    const blank = newcomer(undefined, { earnings: 8000 });
    expect(blank.earliestDate).toBe('2029-01-15');
    expect(blank.rule('ES-EARNINGS-3Y').status).toBe('UNKNOWN');
    expect(blank.assumptions).toContain(
      '登记的第一段许可从 2026-01-15 开始，2025-26 税年不满十二个月，那一年的收入（本人 £8,000）又低于最低收入要求，所以不拿它推算以后各税年，收入要另外确认；可以按全年的收入另算一次。',
    );
    // The years before, with nothing, rule out only the shorter pathways.
    const none = newcomer(0, { earnings: 8000 });
    expect(none).toMatchObject({
      earliestDate: '2036-01-15',
      pathwayYears: 10,
    });
    expect(none.rule('ES-EARNINGS-3Y').status).toBe('FAIL');
    expect(none.rule('ES-EARNINGS-10Y').status).toBe('UNKNOWN');
    expect(
      newcomer(0, { earnings: 8000 }, '2026-01-15', 'en').assumptions,
    ).toContain(
      'The first permission recorded starts on 2026-01-15, so 2025-26 was not a full year. Its earnings (£8,000) are below the minimum and are not taken for later tax years, which are left to be confirmed; try it again with the earnings of a full year.',
    );
    // Enough on its own, or with the partner's (p17): taken as usual.
    expect(
      newcomer(0, { earnings: 20000 }).rule('ES-EARNINGS-10Y').status,
    ).toBe('PASS');
    expect(
      newcomer(0, { earnings: 8000, partnerEarnings: 30000 }).assumptions,
    ).toContain(
      '以后各税年的收入按 2025-26 税年推算：本人 £8,000，伴侣 £30,000。收入变了，日期也会变。',
    );
    // Here for the whole of that tax year: no date, as for anyone else.
    for (const from of ['2025-04-06', '2024-01-15'])
      expect(
        newcomer(0, { earnings: 8000 }, from).earliestDate,
      ).toBeUndefined();
    // The comparison page fills the later years in; they read the same.
    const compared = reform('2036-01-15', {
      timeline: person(
        [
          ep('SKILLED_WORKER', '2026-01-15', '2056-01-15', {
            ...engineer,
            recordedTo: until,
          }),
        ],
        {
          ...b2,
          incomeYears: Array.from({ length: 7 }, (_, i) => ({
            taxYear: `${2028 + i}-${29 + i}`,
            assumed: { taxYear: '2025-26', earnings: 8000 },
          })),
        },
      ),
    });
    expect(compared.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(compared.rule('ES-EARNINGS-10Y').status).toBe('UNKNOWN');
  });

  test('a last tax year left blank is not filled in', () => {
    const { earliestDate, pathwayYears, rule, assumptions } = reform(
      december,
      since(
        '2023-01-01',
        income(undefined, undefined, undefined, 40000, 40000, 40000, undefined),
      ),
    );
    // Known to be too low for the shorter ones so far: that stays.
    expect({ earliestDate, pathwayYears }).toEqual({
      earliestDate: '2033-01-01',
      pathwayYears: 10,
    });
    expect(rule('ES-EARNINGS-3Y').status).toBe('FAIL');
    expect(rule('ES-EARNINGS-10Y').status).toBe('UNKNOWN');
    expect(assumptions.join('')).not.toContain('税年推算');
  });

  test('a later tax year that is filled in is kept', () => {
    const { text } = reform(
      december,
      since('2022-09-01', [
        ...flat(60000),
        { taxYear: '2026-27', earnings: 0 },
      ]),
    );
    expect(text('ES-EARNINGS-5Y')).toMatch(
      /^按预计申请日 2027-09-01 判断：2022-23 至 2026-27 这 5 个 tax year 中，有 4 年/,
    );
  });

  test('a shorter pathway that comes too late is still explained', () => {
    // Ten years on 2028-01-01; the third year of the raise on 2028-04-06.
    const { earliestDate, pathwayYears, shorterPathwaysNotUsed, text } = reform(
      december,
      since(
        '2018-01-01',
        income(30000, 30000, 30000, 30000, 30000, 30000, 60000),
      ),
    );
    expect({ earliestDate, pathwayYears }).toEqual({
      earliestDate: '2028-01-01',
      pathwayYears: 10,
    });
    expect(shorterPathwaysNotUsed).toContainEqual(
      expect.objectContaining({ entry: 'ES-EARNINGS-5Y', status: 'FAIL' }),
    );
    expect(text('ES-EARNINGS-5Y')).toMatch(/^2021-22 至 2025-26 .*有 1 年/);
  });

  test('earnings that end leave no date; the check names the day', () => {
    const stopped = reform(
      december,
      since(
        '2023-01-01',
        income(40000, 40000, 40000, 40000, 40000, 40000, 5000),
      ),
    );
    expect(stopped.outcome).toBe('LIKELY_NOT_ELIGIBLE');
    expect(stopped.earliestDate).toBeUndefined();
    expect(stopped.text('ES-EARNINGS-10Y')).toMatch(
      /^按 10 年路径满期的 2033-01-01 判断：2025-26 至 2031-32 这 7 个 tax year 中，有 0 年收入达到 £12,571，需要 5 年。2026-12-27 时是够的：/,
    );
    // Not where today's result rests on the years so far.
    expect(
      reform(
        december,
        since(
          '2016-01-01',
          income(40000, 40000, 40000, 40000, 40000, 40000, 5000),
        ),
      ).outcome,
    ).toBe('LIKELY_ELIGIBLE');
  });
});

describe('the exemptions by age on that day', () => {
  const near65 = { ...a2, dateOfBirth: '1963-06-01' };

  test('at 65 by the day the years are complete', () => {
    const family = {
      timeline: person([worker('2025-01-01')], {
        ...near65,
        incomeYears: flat(60000),
      }),
    };
    const { earliestDate, pathwayYears, rule, text } = reform(december, family);
    expect({ earliestDate, pathwayYears }).toEqual({
      earliestDate: '2030-01-01',
      pathwayYears: 5,
    });
    expect(rule('ES-ENGLISH-B2')).toMatchObject({
      status: 'PASS',
      explanation:
        '按预计申请日 2030-01-01 判断：申请日未满 18 岁或已满 65 岁，豁免英语要求。',
    });
    // The test passed already is not replaced by the exemption.
    expect(text('ES-KOL')).toBe('已通过 Life in the UK 考试。');
    expectHolds(family);
    // No earnings at all, and the ten years complete after 65.
    const none = {
      timeline: person([worker('2023-01-01')], {
        ...b2,
        dateOfBirth: '1966-06-01',
        incomeYears: flat(0),
      }),
    };
    expect(reform(december, none)).toMatchObject({
      earliestDate: '2033-01-01',
      pathwayYears: 10,
    });
    expectHolds(none);
  });

  test('with the years complete before, the 65th birthday', () => {
    const family = (dateOfBirth: string) => ({
      timeline: person([worker('2021-01-01')], {
        ...a2,
        dateOfBirth,
        incomeYears: flat(60000),
      }),
    });
    const { earliestDate, text } = reform(december, family('1963-06-01'));
    expect(earliestDate).toBe('2028-06-01');
    expect(text('ES-ENGLISH-B2')).toMatch(
      /^按预计申请日 2028-06-01 判断：.*豁免英语要求。2026-12-27 还没有满足或确认：英语 A2，低于 Earned Settlement 要求的 B2/,
    );
    expectHolds(family('1963-06-01'));
    // Within ten years only, unless another pathway is not complete by then.
    expect(reform(december, family('1971-12-27')).earliestDate).toBe(
      '2036-12-27',
    );
    expect(reform(december, family('1971-12-28')).earliestDate).toBeUndefined();
    // Ten years on 2037-09-01, after a gap; 65 on 2037-06-01.
    expect(
      reform(december, {
        timeline: person(
          [
            ep('SKILLED_WORKER', '2024-01-01', '2027-06-30', engineer),
            ep('SKILLED_WORKER', '2027-09-01', until, engineer),
          ],
          { ...a2, dateOfBirth: '1972-06-01', incomeYears: flat(60000) },
        ),
      }),
    ).toMatchObject({ earliestDate: '2037-06-01', pathwayYears: 5 });
  });

  test('on the same day, the pathway with nothing left to confirm', () => {
    // On the birthday the ten-year pathway needs no earnings; those that the
    // shorter ones turn on were not filled in.
    expect(
      reform(december, {
        timeline: person([worker('2015-01-01')], {
          ...near65,
          incomeYears: [],
        }),
      }),
    ).toMatchObject({ earliestDate: '2028-06-01', pathwayYears: 10 });
  });

  test('the twenty years are for those whom public funds or a breach bar', () => {
    // 65 on 2042-01-15: too far, but by the end of the twenty years.
    const family = (benefits: PersonTimeline['benefits']) => ({
      timeline: person([worker('2025-01-01')], {
        ...a2,
        dateOfBirth: '1977-01-15',
        incomeYears: flat(60000),
        benefits,
      }),
    });
    expect(reform(december, family([])).earliestDate).toBeUndefined();
    const { earliestDate, pathwayYears, rule } = reform(
      december,
      family([{ benefitType: 'UNIVERSAL_CREDIT', from: '2025-06-01' }]),
    );
    expect({ earliestDate, pathwayYears }).toEqual({
      earliestDate: '2045-01-01',
      pathwayYears: 20,
    });
    expect(rule('ES-ENGLISH-B2').status).toBe('PASS');
  });
});

describe('the permission held on that day', () => {
  const rich = { ...b2, incomeYears: flat(60000) };
  const plain = { ...b2, incomeYears: flat(30000) };

  test('a gap recorded for later starts the years again', () => {
    const gap = {
      timeline: person(
        [
          ep('SKILLED_WORKER', '2024-01-01', '2027-06-30', engineer),
          ep('SKILLED_WORKER', '2027-09-01', until, engineer),
        ],
        rich,
      ),
    };
    const { earliestDate, text } = reform(december, gap);
    expect(earliestDate).toBe('2032-09-01');
    expect(text('ES-RESIDENCE')).toContain(
      '以后登记的许可有空档、换了不能合并的路线，或离境太久，居留自 2027-09-01 重新起算。5 年路径的居留还不够，2032-09-01 满 5 年。',
    );
    expectHolds(gap);
    // Also after they were complete, while something else is still to come: the
    // third year of the raise is over on 2028-04-06, five years on 2032-09-01.
    const waiting = {
      timeline: person(
        [
          ep('SKILLED_WORKER', '2021-01-01', '2027-06-30', engineer),
          ep('SKILLED_WORKER', '2027-09-01', until, engineer),
        ],
        {
          ...b2,
          incomeYears: income(30000, 30000, 30000, 30000, 30000, 30000, 60000),
        },
      ),
    };
    expect(reform(december, waiting).earliestDate).toBe('2032-09-01');
    expectHolds(waiting);
  });

  test('another job or kind of permission by then', () => {
    const doctor = (last: Partial<ImmigrationEpisode>) => ({
      timeline: person(
        [
          ep('SKILLED_WORKER', '2024-01-01', '2027-12-31', {
            ...engineer,
            socCode: '2211',
          }),
          ep('SKILLED_WORKER', '2028-01-01', until, { ...engineer, ...last }),
        ],
        plain,
      ),
    });
    expect(reform(december, doctor({ socCode: '2211' }))).toMatchObject({
      earliestDate: '2029-01-01',
      pathwayYears: 5,
    });
    const left = reform(december, doctor({}));
    expect(left).toMatchObject({
      earliestDate: '2034-01-01',
      pathwayYears: 10,
    });
    expect(left.text('ES-PUBLIC-SERVICE')).toMatch(
      /^按 5 年路径满期的 2029-01-01 判断：当前工作不在 Annex C/,
    );
    // The 10-year family route has no five-year pathway (p23 note 9).
    const partner = (
      familyPermission: 'PARTNER_FIVE_YEAR' | 'PARTNER_TEN_YEAR',
    ) => ({
      timeline: person(
        [
          ep('FAMILY_PARTNER_OR_PARENT', '2024-01-01', '2026-12-31', {
            familyPermission: 'PARTNER_FIVE_YEAR',
          }),
          ep('FAMILY_PARTNER_OR_PARENT', '2027-01-01', until, {
            familyPermission,
          }),
        ],
        {
          ...rich,
          relationships: [
            { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
          ],
        },
      ),
    });
    expect(reform(december, partner('PARTNER_FIVE_YEAR'))).toMatchObject({
      earliestDate: '2029-01-01',
      pathwayYears: 5,
    });
    expect(reform(december, partner('PARTNER_TEN_YEAR'))).toMatchObject({
      earliestDate: '2034-01-01',
      pathwayYears: 10,
    });
    // Time on a work route does not count with Private Life (p25): ten years
    // from the change, with no shorter pathway (p23).
    const settled = {
      timeline: person(
        [
          ep('SKILLED_WORKER', '2024-01-01', '2027-12-31', engineer),
          ep('FAMILY_AND_PRIVATE_LIFE', '2028-01-01', until),
        ],
        rich,
      ),
    };
    expect(reform(december, settled)).toMatchObject({
      earliestDate: '2038-01-01',
      pathwayYears: 10,
    });
    expectHolds(settled);
  });

  test('refugees in work: three years of earnings by then (p38)', () => {
    const refugee = (earnings: number) => ({
      timeline: person(
        [
          ep('PROTECTION_WORK_AND_STUDY', '2024-06-01', until, {
            sustainedActivity: 'WORK',
          }),
        ],
        {
          ...b2,
          incomeYears: flat(earnings),
          asylumSupportRepayment: 'NOT_REQUIRED',
        },
      ),
    });
    const enough = reform(december, refugee(20000));
    expect(enough.earliestDate).toBe('2034-06-01');
    expect(enough.rule('ES-PROTECTION-CONTRIBUTION')).toMatchObject({
      status: 'PASS',
      explanation: expect.stringMatching(
        /^按预计申请日 2034-06-01 判断：9 个完整 tax year 中有 9 个年收入达 £12,571/,
      ),
    });
    expectHolds(refugee(20000));
    const short = reform(december, refugee(9000));
    expect(short.earliestDate).toBeUndefined();
    expect(short.rule('ES-PROTECTION-CONTRIBUTION').status).toBe('FAIL');
  });

  test('an earlier start left open does not make a later day today’s (PD-022)', () => {
    const { outcome, earliestDate, pathwayCompletionDate } = reform(december, {
      timeline: person(
        [
          ep('LEAVE_OUTSIDE_THE_RULES', '2019-01-01', '2022-08-31'),
          worker('2022-09-01'),
        ],
        { ...a2, dateOfBirth: '1962-08-01', incomeYears: flat(60000) },
      ),
    });
    expect({ outcome, earliestDate, pathwayCompletionDate }).toEqual({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      earliestDate: undefined,
      pathwayCompletionDate: '2027-09-01',
    });
  });
});

describe('dependants, on the day of the family', () => {
  const mine = { ...b2, incomeYears: flat(20000) };

  test('the principal waits for earnings, and the partner with them', () => {
    // Five years on 2026-06-01, and a third year of the raise on 2028-04-06.
    const principal = person([worker('2021-06-01')], {
      ...b2,
      incomeYears: income(30000, 30000, 30000, 30000, 30000, 30000, 60000),
    });
    const family = {
      timeline: person(
        [ep('SKILLED_WORKER', '2021-06-01', until, partnerOf)],
        mine,
      ),
      principal,
    };
    const { earliestDate, pathwayYears, text } = reform(december, family);
    expect({ earliestDate, pathwayYears }).toEqual({
      earliestDate: '2028-04-06',
      pathwayYears: 5,
    });
    expect(text('ES-DEPENDANT-PATHWAY')).toContain(
      '主申请人的 5 年路径于 2028-04-06 满期',
    );
    expectHolds(family);
  });

  test('a child who is an adult by then meets the adult requirements (p29)', () => {
    const family = (dateOfBirth: string) =>
      reform(december, {
        timeline: person([ep('SKILLED_WORKER', '2024-01-01', until, childOf)], {
          dateOfBirth,
          english: undefined,
          lifeInTheUk: undefined,
          governmentDebt: undefined,
        }),
        principal: person([worker('2024-01-01')], {
          ...b2,
          incomeYears: flat(60000),
        }),
      });
    const minor = family('2015-01-01');
    expect(minor.earliestDate).toBe('2029-01-01');
    for (const id of ['ES-DEBT', 'ES-ENGLISH-B2', 'ES-KOL'])
      expect(minor.rule(id).status).toBe('PASS');
    const adult = family('2010-06-01');
    expect(adult.earliestDate).toBe('2029-01-01');
    for (const id of ['ES-DEBT', 'ES-ENGLISH-B2', 'ES-KOL'])
      expect(adult.rule(id)).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringMatching(/^按预计申请日 2029-01-01 判断：/),
      });
    expect(adult.text('ES-DEPENDANT-PATHWAY')).toContain(
      '18 至 24 岁保留 child-dependant 身份',
    );
    // Without earnings of their own either way.
    expect(adult.rule('ES-EARNINGS-10Y').status).toBe('PASS');
  });
});
