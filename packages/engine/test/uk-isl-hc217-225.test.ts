import { describe, expect, test } from 'vitest';
import { addDays } from '../src/dates';
import { evaluate } from '../src/evaluate';
import type { ImmigrationEpisode, Locale } from '../src/types';
import { timeline } from './helpers';

// Task 225: Appendix Immigration Salary List as HC 217 amended it, for a CoS
// issued from 2024-10-08 to 2025-07-21. HC 217 only renamed the 2112 and 5235
// entries (SRC-816 APP ISL1–ISL2, p57), so the list as HC 590 inserted it
// (SRC-060 APP ISL1) decides it; HC 997 substituted the list from 2025-07-22
// (SRC-817 Implementation, APP ISL1), as on SRC-019.

const locales = ['zh-CN', 'en'] as const;

const sw = (
  validFrom: string,
  validTo: string,
  salary: number,
  socCode: string,
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route: 'SKILLED_WORKER',
  role: 'MAIN',
  validFrom,
  validTo,
  salary,
  socCode,
  ...extra,
});

const salaryRule = (
  locale: Locale,
  episodes: ImmigrationEpisode[],
  simulationDate: string,
) =>
  evaluate({
    timeline: timeline({ incomeYears: [], episodes }),
    simulationDate,
    locale,
  }).byRuleSet['current-law-2026-11']!.rules.find(
    (rule) => rule.id === 'CL-SW-SALARY',
  );

/**
 * CL-SW-SALARY on 2026-06-01 for a latest grant from `from` with CoS `cos`
 * (blank when undefined), continuing a first grant from `firstFrom`. A
 * first grant from 2021 keeps SW 4.2(b)(ii), so rows C and D apply; one
 * from 2024-06-01 does not, so for a job off the Health and Care ASHE list
 * rows A and B apply.
 */
const salary = (
  locale: Locale,
  socCode: string,
  from: string,
  cos: string | undefined,
  amount: number,
  firstFrom = '2021-06-01',
) =>
  salaryRule(
    locale,
    [
      sw(firstFrom, addDays(from, -1), amount, socCode, {
        sponsorshipCertificateDate: addDays(firstFrom, -31),
      }),
      sw(from, '2028-12-31', amount, socCode, {
        ...(cos && { sponsorshipCertificateDate: cos }),
      }),
    ],
    '2026-06-01',
  );

const row = (status: 'PASS' | 'FAIL', letter: string) => ({
  status,
  explanation: expect.stringContaining(`row ${letter}`),
});

describe('task 225: a CoS in the HC 217 period is assessed on HC 590’s list', () => {
  test.each(locales)('rows C and D, CoS dated (%s)', (locale) => {
    // £30,000 lies between row D (£25,000) and row C (£31,300).
    for (const cos of ['2024-10-08', '2024-11-15', '2025-07-21']) {
      const from = addDays(cos, 31);
      const listed = salary(locale, '2112', from, cos, 30000);
      expect(listed).toMatchObject(row('PASS', 'D'));
      const note = listed?.assumptions?.join(' ') ?? '';
      expect(note).toContain('SRC-060 APP ISL1');
      expect(note).toContain(
        locale === 'en'
          ? 'That list applies to a CoS issued on or after 2024-04-04 and before 2025-07-22; HC 217 only renamed the 2112 and 5235 entries from 2024-10-08 (SRC-816 APP ISL1–ISL2)'
          : '这份清单适用于 2024-04-04 起、2025-07-22 前签发的 CoS，其间 HC 217 自 2024-10-08 起只改了 2112、5235 两条的职业名称（SRC-816 APP ISL1–ISL2）',
      );
      // Not on HC 590's list, though on SRC-019 (1232), or on neither.
      for (const socCode of ['1232', '2136'])
        expect(salary(locale, socCode, from, cos, 30000)).toMatchObject(
          row('FAIL', 'C'),
        );
    }
    // An entry with conditions stays open, as under HC 590 and SRC-019; from
    // task 226 the note also cites HC 217's renames.
    const care = salary(locale, '6135', '2024-12-01', '2024-11-15', 28000);
    expect(care?.status).toBe('UNKNOWN');
    expect(
      care?.assumptions?.map((a) =>
        a.replace(
          locale === 'en'
            ? ', SRC-816 APP ISL1–ISL2'
            : '、SRC-816 APP ISL1–ISL2',
          '',
        ),
      ),
    ).toEqual(
      salary(locale, '6135', '2024-07-01', '2024-06-01', 28000)?.assumptions,
    );
    expect(care?.assumptions?.join(' ')).not.toContain('HC 217');
  });

  test.each(locales)('rows A and B, CoS dated (%s)', (locale) => {
    // £36,000 lies between row B (£33,400) and row A (£41,700).
    expect(
      salary(locale, '2112', '2024-12-01', '2024-11-15', 36000, '2024-06-01'),
    ).toMatchObject(row('PASS', 'B'));
    expect(
      salary(locale, '2136', '2024-12-01', '2024-11-15', 36000, '2024-06-01'),
    ).toMatchObject(row('FAIL', 'A'));
  });

  test.each(locales)('a blank CoS (%s)', (locale) => {
    // A start in the HC 217 period may still have a CoS before 2024-04-04:
    // HC 217's version is HC 590's list, so the list before it is the earlier
    // Shortage Occupation List, not held (review225-1 risk). Open where the
    // list decides the row, as before task 225.
    for (const [socCode, from] of [
      ['2112', '2024-11-15'],
      ['1232', '2024-11-15'],
      ['2136', '2024-10-08'],
    ]) {
      const open = salary(locale, socCode, from, undefined, 30000);
      expect(open?.status).toBe('UNKNOWN');
      expect(open?.assumptions?.join(' ')).toContain(
        locale === 'en'
          ? `the start on ${from} does not settle whether that was the Appendix Shortage Occupation List before 2024-04-04 (SRC-060 APP SOL1) or the version as amended by HC 217 from 2024-10-08`
          : `仅凭许可起始日 ${from} 不能确定适用的是 2024-04-04 前的 Appendix Shortage Occupation List（SRC-060 APP SOL1）还是 2024-10-08 起 HC 217 修改后的版本`,
      );
    }
    // Where the list cannot change the row, nothing is open.
    const passes = salary(locale, '2136', '2024-10-08', undefined, 36000);
    expect(passes?.status).toBe('PASS');
    expect(passes?.assumptions?.join(' ')).not.toContain(
      locale === 'en' ? 'does not hold' : '本工具未收录',
    );
    // A start from 2025-07-22: HC 217's version or SRC-019.
    const both = salary(locale, '2112', '2025-08-01', undefined, 30000);
    expect(both).toMatchObject(row('PASS', 'D'));
    expect(both?.assumptions?.join(' ')).toContain(
      locale === 'en'
        ? 'but both have an entry covering all jobs in that SOC across the UK'
        : '但两版都有适用全英国及该 SOC 全部岗位的条目',
    );
    const differ = salary(locale, '1232', '2025-08-01', undefined, 30000);
    expect(differ?.status).toBe('UNKNOWN');
    expect(differ?.pendingDetails).toBeUndefined();
    const note = differ?.assumptions?.join(' ') ?? '';
    expect(note).toContain(
      locale === 'en'
        ? 'the two give different results for SOC 1232'
        : '两版对 SOC 1232 的结论不同',
    );
    expect(note).not.toContain(
      locale === 'en' ? 'does not hold' : '本工具未收录',
    );
    // A start in the HC 590 period may still have a CoS before 2024-04-04.
    const early = salary(locale, '2112', '2024-06-01', undefined, 30000);
    expect(early?.status).toBe('UNKNOWN');
    expect(early?.assumptions?.join(' ')).toContain(
      locale === 'en'
        ? 'this tool does not hold the former'
        : '前者本工具未收录',
    );
  });

  // review225-1 suggestion 1: a start on 2026-12-31, SRC-019's removal date
  // for 2112, leaves SRC-019 open by itself; HC 217's version lists 2112.
  // The general note asks for the CoS date instead of calling the versions
  // different.
  test.each(locales)('a blank CoS on a removal date (%s)', (locale) => {
    const open = salaryRule(
      locale,
      [
        sw('2021-06-01', '2026-12-30', 30000, '2112', {
          sponsorshipCertificateDate: '2021-05-01',
        }),
        sw('2026-12-31', '2029-12-30', 30000, '2112'),
      ],
      '2026-12-31',
    );
    expect(open?.status).toBe('UNKNOWN');
    const note = open?.assumptions?.join(' ') ?? '';
    expect(note).toContain(
      locale === 'en'
        ? 'ISL status for the most recent permission is unconfirmed. Check the CoS issue date'
        : '最近一次许可的 ISL 资格待确认。请核对 CoS 签发日',
    );
    expect(note).not.toContain(
      locale === 'en' ? 'different results' : '结论不同',
    );
  });

  test.each(locales)('the 2024-04-03 and 2025-07-22 sides (%s)', (locale) => {
    const sol = salary(locale, '2112', '2024-05-01', '2024-04-03', 30000);
    expect(sol?.status).toBe('UNKNOWN');
    expect(sol?.assumptions?.join(' ')).toContain(
      locale === 'en'
        ? 'The latest grant was made before 2024-04-04'
        : '最近一次许可在 2024-04-04 前获批',
    );
    expect(
      salary(locale, '1232', '2025-08-01', '2025-07-22', 30000),
    ).toMatchObject(row('PASS', 'D'));
    expect(
      salary(locale, '2136', '2025-08-01', '2025-07-22', 30000),
    ).toMatchObject(row('FAIL', 'C'));
  });
});

// SW 11.1(a) for a grant made under HC 791: the previous grant was sponsored
// in the HC 217 period, on HC 590's list as renamed. 2112 is off the Health
// and Care ASHE list (rows A and B at £36,000), 1232 on it (rows C and D at
// £28,000).
describe('task 225: SW 11.1(a) for a previous grant in the HC 217 period', () => {
  const salary = (
    locale: Locale,
    socCode: string,
    amount: number,
    cos?: string,
    previousFrom = '2024-12-01',
  ) =>
    salaryRule(
      locale,
      [
        sw(previousFrom, '2027-01-31', amount, socCode, {
          ...(cos && { sponsorshipCertificateDate: cos }),
        }),
        sw('2027-02-01', '2032-01-31', amount, socCode, {
          sponsorshipCertificateDate: '2027-01-15',
        }),
      ],
      '2031-06-01',
    );

  test.each(locales)('%s', (locale) => {
    const listed = salary(locale, '2112', 36000, '2024-11-15');
    expect(listed).toMatchObject(row('PASS', 'B'));
    expect(listed?.assumptions?.join(' ')).toContain(
      locale === 'en'
        ? 'was on the list in force for its CoS (the version as amended by HC 217 from 2024-10-08 (only the 2112 and 5235 entries renamed, the same occupations as HC 590 inserted; SRC-816 APP ISL1–ISL2, SRC-060 APP ISL1))'
        : '按其 CoS 签发日在当时的清单上（2024-10-08 起 HC 217 修改后的版本（只改了 2112、5235 两条的职业名称，职业与 HC 590 插入的清单相同；SRC-816 APP ISL1–ISL2、SRC-060 APP ISL1））',
    );
    expect(salary(locale, '1232', 28000, '2024-11-15')).toMatchObject(
      row('FAIL', 'C'),
    );
    // Without a CoS date, a start in the HC 217 period may still have a CoS
    // under the earlier Shortage Occupation List (review225-1 risk).
    const blank = salary(locale, '2112', 36000);
    expect(blank?.status).toBe('UNKNOWN');
    expect(blank?.assumptions?.join(' ')).toContain(
      locale === 'en'
        ? 'The CoS date for the previous grant is blank. The list is the version in force when the CoS was issued, and the start on 2024-12-01 does not settle whether that was the Appendix Shortage Occupation List before 2024-04-04'
        : '上一段许可未填 CoS 签发日。清单按 CoS 签发当时的版本判断，仅凭许可起始日 2024-12-01 不能确定适用的是 2024-04-04 前的 Appendix Shortage Occupation List',
    );
    // From 2025-07-22, HC 217's version and SRC-019 both list 2112.
    const both = salary(locale, '2112', 36000, undefined, '2025-09-01');
    expect(both).toMatchObject(row('PASS', 'B'));
    expect(both?.assumptions?.join(' ')).toContain(
      locale === 'en'
        ? 'has no CoS date, but its job was on both versions that may apply from its start, the version as amended by HC 217 from 2024-10-08'
        : '未填 CoS 签发日，但按其起始日可能适用的 2024-10-08 起 HC 217 修改后的版本',
    );
  });
});

// A previous grant without a CoS date: from 2025-07-22, HC 217's version and
// SRC-019 differ for SOC 1232, which the note says; one made after the
// deletion is not read from the list at all (PD-656), so no version note.
describe('task 225: the list versions of a previous grant without a CoS date', () => {
  const salary = (locale: Locale, previousFrom: string) =>
    salaryRule(
      locale,
      [
        sw('2023-01-01', addDays(previousFrom, -1), 28000, '1232', {
          sponsorshipCertificateDate: '2022-12-01',
        }),
        sw(previousFrom, '2028-05-31', 28000, '1232'),
        sw('2028-06-01', '2033-05-31', 28000, '1232', {
          sponsorshipCertificateDate: '2028-05-01',
        }),
      ],
      '2032-06-01',
    );

  test.each(locales)('%s', (locale) => {
    const differ = salary(locale, '2025-09-01');
    expect(differ?.status).toBe('UNKNOWN');
    expect(differ?.assumptions?.join(' ')).toContain(
      locale === 'en'
        ? 'The CoS date for the previous grant is blank. The list is the version in force when the CoS was issued, and the start on 2025-09-01 does not settle whether that was the version as amended by HC 217'
        : '上一段许可未填 CoS 签发日。清单按 CoS 签发当时的版本判断，仅凭许可起始日 2025-09-01 不能确定适用的是 2024-10-08 起 HC 217 修改后的版本',
    );
    expect(differ?.assumptions?.join(' ')).toContain(
      locale === 'en'
        ? 'the two give different results for SOC 1232'
        : '两版对 SOC 1232 的结论不同',
    );
    const chain = salary(locale, '2027-02-01');
    expect(chain).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-656'],
    });
    expect(chain?.assumptions?.join(' ')).not.toContain(
      locale === 'en'
        ? 'The CoS date for the previous grant is blank'
        : '上一段许可未填 CoS 签发日',
    );
  });
});

// Task 226: the general note on an open list status (an entry with
// conditions, such as 6135's CQC condition for England or 5235's Scotland
// only) cites the list in force: HC 590's (SRC-060 APP ISL1) for a CoS from
// 2024-04-04, with HC 217's renames (SRC-816 APP ISL1–ISL2) from 2024-10-08,
// and SRC-019 from 2025-07-22; without a CoS date, each version compared.
describe('task 226: the open list note cites the list in force', () => {
  const note = (
    locale: Locale,
    socCode: string,
    from: string,
    cos: string | undefined,
  ) => {
    const result = salary(locale, socCode, from, cos, 28000);
    expect(result?.status).toBe('UNKNOWN');
    return result?.assumptions?.join(' ') ?? '';
  };
  const cites = (locale: Locale, ...ids: string[]) =>
    locale === 'en'
      ? `the sponsorship record for that grant (SW 24.3 rows B/D, ${ids.join(', ')}).`
      : `最近一次许可的担保记录（SW 24.3 rows B/D，${ids.join('、')}）。`;

  test.each(locales)('%s', (locale) => {
    expect(note(locale, '6135', '2024-07-01', '2024-06-01')).toContain(
      cites(locale, 'SRC-060 APP ISL1'),
    );
    for (const socCode of ['6135', '5235'])
      expect(note(locale, socCode, '2024-12-01', '2024-11-15')).toContain(
        cites(locale, 'SRC-060 APP ISL1', 'SRC-816 APP ISL1–ISL2'),
      );
    expect(note(locale, '6135', '2025-08-01', '2025-07-22')).toContain(
      cites(locale, 'SRC-019'),
    );
    expect(note(locale, '6135', '2025-08-01', undefined)).toContain(
      cites(locale, 'SRC-060 APP ISL1', 'SRC-816 APP ISL1–ISL2', 'SRC-019'),
    );
  });
});

// Task 226: a Table 3 job (2231) uses row D whatever its list status (SW
// 24.3), so the PD-655 readings for a settlement application after the
// deletion are neither noted nor attached; a job off Table 3 (2136) keeps
// them where the list can change the row.
describe('task 226: no PD-655 readings for a Table 3 job', () => {
  const rules = (locale: Locale, socCode: string, amount: number) => {
    const assessment = evaluate({
      timeline: timeline({
        incomeYears: [],
        episodes: [
          sw('2021-07-01', '2024-06-30', amount, socCode, {
            sponsorshipCertificateDate: '2021-06-01',
          }),
          sw('2024-07-01', '2028-06-30', amount, socCode, {
            sponsorshipCertificateDate: '2024-06-01',
          }),
        ],
      }),
      simulationDate: '2027-02-15',
      locale,
    }).byRuleSet['current-law-2026-11']!;
    return ['CL-SW-SALARY', 'CL-SW-GOING-RATE'].map((id) =>
      assessment.rules.find((rule) => rule.id === id)!,
    );
  };
  const readings = (locale: Locale) =>
    locale === 'en' ? 'there are three readings' : '可有三种读法';

  test.each(locales)('%s', (locale) => {
    const [salary, going] = rules(locale, '2231', 31000);
    expect(salary).toMatchObject(row('PASS', 'D'));
    expect(going.status).toBe('UNKNOWN');
    for (const rule of [salary, going]) {
      expect(rule.pendingDetails).toBeUndefined();
      expect(rule.assumptions?.join(' ')).not.toContain(readings(locale));
    }
    const [other] = rules(locale, '2136', 30000);
    expect(other).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-655'],
    });
    expect(other.assumptions?.join(' ')).toContain(readings(locale));
  });
});

// Task 227: a latest grant without a CoS date that started on or after HC
// 791 deleted the list (2027-01-01, SRC-814 Implementation) may have been
// made on an earlier CoS under the list then in force (SRC-019 alone from
// task 228), or under HC 791 SW 11.1–11.2 (APP SW9); the note says so and
// cites HC 791 too. SOC 1232
// (rows C and D at £28,000) after a 2021 grant. A start the day before, and
// a grant with a CoS date, keep the general note.
describe('task 227: the note for a grant without a CoS date after the deletion', () => {
  const salary = (
    locale: Locale,
    socCode: string,
    from: string,
    cos?: string,
    simulationDate = '2031-06-01',
  ) =>
    salaryRule(
      locale,
      [
        sw('2021-06-01', addDays(from, -1), 28000, socCode, {
          sponsorshipCertificateDate: '2021-05-01',
        }),
        sw(from, addDays(from, 5 * 365), 28000, socCode, {
          ...(cos && { sponsorshipCertificateDate: cos }),
        }),
      ],
      simulationDate,
    );
  const cites = (locale: Locale, ...ids: string[]) =>
    ids.join(locale === 'en' ? ', ' : '、');
  const general = (locale: Locale, ...ids: string[]) =>
    locale === 'en'
      ? `ISL status for the most recent permission is unconfirmed. Check the CoS issue date, job and UK nation, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, ${cites(locale, ...ids)}).`
      : `最近一次许可的 ISL 资格待确认。请核对 CoS 签发日、岗位和工作地区，或确认最近一次许可的担保记录（SW 24.3 rows B/D，${cites(locale, ...ids)}）。`;

  test.each(locales)('%s', (locale) => {
    for (const from of ['2027-01-01', '2028-01-15']) {
      const open = salary(locale, '1232', from);
      expect(open?.status).toBe('UNKNOWN');
      expect(open?.pendingDetails).toBeUndefined();
      expect(open?.assumptions).toContain(
        locale === 'en'
          ? `The CoS date for the latest grant is blank, and it started on ${from}, on or after HC 791 deleted the list (2027-01-01). It may have been made on a CoS issued before the deletion, under the list then in force (SRC-019), or under HC 791 SW 11.1–11.2; the start alone cannot settle which, so its ISL status is to be confirmed. Add the CoS date, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, ${cites(locale, 'SRC-019', 'SRC-814 APP SW9', 'APP SW14–SW15')}).`
          : `最近一次许可未填 CoS 签发日，起始日 ${from} 在 HC 791 删除清单（2027-01-01）当日或之后：可能凭删除前签发的 CoS 按当时的清单（SRC-019）获批，也可能按 HC 791 的 SW 11.1–11.2 获批，仅凭起始日不能确定，ISL 资格待确认。请补填 CoS 签发日，或确认最近一次许可的担保记录（SW 24.3 rows B/D，${cites(locale, 'SRC-019', 'SRC-814 APP SW9', 'APP SW14–SW15')}）。`,
      );
    }
    // The day before the deletion: unchanged.
    const before = salary(locale, '1232', '2026-12-31');
    expect(before?.status).toBe('UNKNOWN');
    expect(before?.assumptions).toContain(
      general(locale, 'SRC-060 APP ISL1', 'SRC-816 APP ISL1–ISL2', 'SRC-019'),
    );
    // A CoS date: unchanged.
    const dated = salary(
      locale,
      '6135',
      '2025-09-01',
      '2025-08-01',
      '2026-06-01',
    );
    expect(dated?.status).toBe('UNKNOWN');
    expect(dated?.assumptions).toContain(general(locale, 'SRC-019'));
  });

  // review227-1 suggestion 2: a grant started after the deletion on a CoS
  // issued before it is assessed under the list then in force (SRC-019);
  // 6135's CQC condition leaves it open with the general note, not the new
  // one.
  test.each(locales)('a CoS issued before the deletion (%s)', (locale) => {
    const earlierCos = salary(locale, '6135', '2027-02-01', '2026-12-15');
    expect(earlierCos?.status).toBe('UNKNOWN');
    expect(earlierCos?.assumptions).toContain(general(locale, 'SRC-019'));
    expect(earlierCos?.assumptions?.join(' ')).not.toContain(
      locale === 'en'
        ? 'on or after HC 791 deleted the list'
        : '在 HC 791 删除清单',
    );
  });
});

// Task 228: HC 791's deletion is a version boundary under review221-3
// problem 2's rule (SRC-814 Implementation p5). Without a CoS date, a grant
// starting on or after it is read on the list before it, SRC-019 alone, and
// on HC 791 (no list, SW 11.1–11.2); HC 217's version is no longer compared.
// 1232, added by HC 997, is on SRC-019 but not on HC 217's version: open on
// both readings at £28,000. 2136 after 2134 is on neither: row C on both.
// A start the day before the deletion, and a CoS date, are unchanged.
describe('task 228: without a CoS date after the deletion only SRC-019 is compared', () => {
  const salary = (
    locale: Locale,
    socCode: string,
    from: string,
    cos?: string,
    previousSoc = socCode,
  ) =>
    salaryRule(
      locale,
      [
        sw('2021-06-01', addDays(from, -1), 28000, previousSoc, {
          sponsorshipCertificateDate: '2021-05-01',
        }),
        sw(from, addDays(from, 5 * 365), 28000, socCode, {
          ...(cos && { sponsorshipCertificateDate: cos }),
        }),
      ],
      '2031-06-01',
    );
  const note = (locale: Locale, from: string) =>
    locale === 'en'
      ? `The CoS date for the latest grant is blank, and it started on ${from}, on or after HC 791 deleted the list (2027-01-01). It may have been made on a CoS issued before the deletion, under the list then in force (SRC-019), or under HC 791 SW 11.1–11.2; the start alone cannot settle which, so its ISL status is to be confirmed. Add the CoS date, or confirm the sponsorship record for that grant (SW 24.3 rows B/D, SRC-019, SRC-814 APP SW9, APP SW14–SW15).`
      : `最近一次许可未填 CoS 签发日，起始日 ${from} 在 HC 791 删除清单（2027-01-01）当日或之后：可能凭删除前签发的 CoS 按当时的清单（SRC-019）获批，也可能按 HC 791 的 SW 11.1–11.2 获批，仅凭起始日不能确定，ISL 资格待确认。请补填 CoS 签发日，或确认最近一次许可的担保记录（SW 24.3 rows B/D，SRC-019、SRC-814 APP SW9、APP SW14–SW15）。`;

  test.each(locales)('%s', (locale) => {
    for (const from of ['2027-01-01', '2028-01-15']) {
      const open = salary(locale, '1232', from);
      expect(open?.status).toBe('UNKNOWN');
      expect(open?.pendingDetails).toBeUndefined();
      expect(open?.assumptions).toContain(note(locale, from));
      expect(open?.assumptions?.join(' ')).not.toMatch(/SRC-060|SRC-816/);
      expect(salary(locale, '2136', from, undefined, '2134')).toMatchObject(
        row('FAIL', 'C'),
      );
    }
    // The day before the deletion: HC 217's version and SRC-019.
    expect(
      salary(locale, '1232', '2026-12-31')?.assumptions?.join(' '),
    ).toMatch(/SRC-060 APP ISL1.*SRC-816 APP ISL1–ISL2.*SRC-019/);
    // A CoS issued before the deletion: the list then in force.
    const dated = salary(locale, '6135', '2027-02-01', '2026-12-15');
    expect(dated?.status).toBe('UNKNOWN');
    expect(dated?.assumptions?.join(' ')).not.toMatch(
      /SRC-060|SRC-816|SRC-814 APP SW9/,
    );
  });
});
