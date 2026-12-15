import { describe, expect, test } from 'vitest';
import {
  addDays,
  addMonths,
  addYears,
  daysBetween,
  fromDay,
  fullYears,
  fullYearsEn,
  overlapDays,
  taxYearOf,
  taxYearsBefore,
  taxYearsFrom,
  toDay,
} from '../src/dates';
import { afterYears, Days, monthSpan } from '../src/pilot';

describe('dates', () => {
  test('addMonths clamps to month end', () => {
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addYears('2024-02-29', 1)).toBe('2025-02-28');
    expect(addYears('2019-11-01', 5)).toBe('2024-11-01');
    expect(addMonths('2025-03-15', -12)).toBe('2024-03-15');
  });

  test('daysBetween and overlapDays', () => {
    expect(daysBetween('2024-02-28', '2024-03-01')).toBe(2);
    expect(
      overlapDays('2024-01-01', '2024-01-10', '2024-01-05', '2024-02-01'),
    ).toBe(6);
    expect(
      overlapDays('2024-01-01', '2024-01-10', '2024-01-11', '2024-02-01'),
    ).toBe(0);
  });

  test('fullYears turns on the anniversary', () => {
    expect(fullYears('1961-11-04', '2026-11-03')).toBe(64);
    expect(fullYears('1961-11-04', '2026-11-04')).toBe(65);
  });

  test('fullYearsEn picks singular or plural', () => {
    expect(fullYearsEn('2025-11-04', '2026-11-04')).toBe('1 full year');
    expect(fullYearsEn('2025-11-05', '2026-11-04')).toBe('0 full years');
    expect(fullYearsEn('2023-11-04', '2026-11-04')).toBe('3 full years');
  });

  test('tax years start on 6 April', () => {
    expect(taxYearOf('2026-04-05')).toBe('2025-26');
    expect(taxYearOf('2026-04-06')).toBe('2026-27');
    expect(taxYearOf('1999-12-31')).toBe('1999-00');
    expect(taxYearsBefore('2026-11-04', 3)).toEqual([
      '2023-24',
      '2024-25',
      '2025-26',
    ]);
  });

  test('taxYearsFrom lists only whole tax years between the two dates', () => {
    expect(taxYearsFrom('2023-04-06', '2026-11-04')).toEqual([
      '2023-24',
      '2024-25',
      '2025-26',
    ]);
    expect(taxYearsFrom('2023-04-07', '2026-11-04')).toEqual([
      '2024-25',
      '2025-26',
    ]);
    // 2025-26 ends on 5 April 2026, so it is complete from the next day.
    expect(taxYearsFrom('2025-04-06', '2026-04-05')).toEqual([]);
    expect(taxYearsFrom('2025-04-06', '2026-04-06')).toEqual(['2025-26']);
  });
});

describe('counting helpers the country engines share (pilot.ts)', () => {
  test('afterYears turns 29 February into 1 March in a year without one', () => {
    expect(afterYears('2024-02-29', 1)).toBe('2025-03-01');
    expect(afterYears('2024-02-29', 4)).toBe('2028-02-29');
    expect(afterYears('2020-01-10', 5)).toBe('2025-01-10');
  });

  test('Days counts flagged days with both ends included, within its range', () => {
    const days = new Days('2024-01-01', '2024-01-10');
    expect(days.count).toBe(10);
    const flags = Array<boolean>(days.count).fill(false);
    const total = (from: string, to: string) =>
      days.total(
        days.sums((i) => flags[i]),
        from,
        to,
      );
    days.mark(flags, '2024-01-03', '2024-01-05');
    expect(total('2024-01-01', '2024-01-10')).toBe(3);
    expect(total('2024-01-03', '2024-01-03')).toBe(1);
    expect(total('2023-12-01', '2024-02-01')).toBe(3);
    expect(total('2024-01-15', '2024-02-01')).toBe(0);
    // Without an end date, days are flagged to the end of the range.
    days.mark(flags, '2024-01-09');
    expect(total('2024-01-01', '2024-01-10')).toBe(5);
  });

  test('monthSpan gives the fewest and most days in n months', () => {
    expect(monthSpan(1)).toEqual([28, 31]);
    expect(monthSpan(12)).toEqual([365, 366]);
    expect(monthSpan(24)).toEqual([730, 731]);
  });
});

// Task 236 gave parts and fromMs a fast path for 'YYYY-MM-DD'. The general
// code they had before is kept here as the reference.
const DAY_MS = 86_400_000;
const partsBefore = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  return [y, m, day];
};
const toMsBefore = (d: string) => {
  const [y, m, day] = partsBefore(d);
  return Date.UTC(y, m - 1, day);
};
const fromMsBefore = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const before = {
  addDays: (d: string, n: number) => fromMsBefore(toMsBefore(d) + n * DAY_MS),
  daysBetween: (from: string, to: string) =>
    Math.round((toMsBefore(to) - toMsBefore(from)) / DAY_MS),
  fullYears: (from: string, to: string) => {
    const [fy, fm, fd] = partsBefore(from);
    const [ty, tm, td] = partsBefore(to);
    return ty - fy - (tm < fm || (tm === fm && td < fd) ? 1 : 0);
  },
  addMonths: (d: string, n: number) => {
    const [y, m, day] = partsBefore(d);
    const total = y * 12 + (m - 1) + n;
    const year = Math.floor(total / 12);
    const month = total - year * 12;
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return fromMsBefore(Date.UTC(year, month, Math.min(day, lastDay)));
  },
  toDay: (d: string) => toMsBefore(d) / DAY_MS,
  fromDay: (day: number) => fromMsBefore(day * DAY_MS),
};
const now = { addDays, daysBetween, fullYears, addMonths, toDay, fromDay };

/** The value, or the class and message of the error thrown. */
function outcome(run: () => unknown) {
  try {
    return { value: run() };
  } catch (error) {
    return { error: `${(error as Error).name}: ${(error as Error).message}` };
  }
}

describe('date strings read and written directly (task 236)', () => {
  test('every day from 1900 to 2100 gives what the general code gave', () => {
    const wrong: string[] = [];
    const last = Date.UTC(2100, 11, 31) / DAY_MS;
    for (let day = Date.UTC(1900, 0, 1) / DAY_MS; day <= last; day++) {
      const d = fromMsBefore(day * DAY_MS);
      for (const [name, args] of [
        ['fromDay', [day]],
        ['toDay', [d]],
        ['addDays', [d, 1]],
        ['addDays', [d, -365]],
        ['daysBetween', ['1970-01-01', d]],
        ['fullYears', [d, '2000-02-29']],
        ['addMonths', [d, 1]],
        ['addMonths', [d, -12]],
      ] as const) {
        const f = (fns: Record<string, unknown>) =>
          (fns[name] as (...a: unknown[]) => unknown)(...args);
        if (f(now) !== f(before)) wrong.push(`${name}(${args.join(', ')})`);
      }
    }
    expect(wrong).toEqual([]);
  });

  test('any other input behaves as before, errors included', () => {
    const odd: unknown[] = [
      '',
      '2024',
      '2024-1-5',
      '2024-01-5',
      '2024-13-01',
      '2024-02-30',
      '2024-00-10',
      ' 2024-01-01',
      '2024-01-01 ',
      ' 024-01-01',
      '-024-01-01',
      '2024/01/01',
      '20240101',
      '2024--1-01',
      '2024-1a-05',
      '0x10-01-01',
      '1e3-01-01',
      '+02024-01-01',
      '0099-01-01',
      '0999-12-31',
      '9999-12-31',
      '10000-01-01',
      'abcd-ef-gh',
      '\uff12\uff10\uff12\uff14-01-01',
      '2024-01-01T00:00:00Z',
      undefined,
      null,
      20240101,
    ];
    // Years outside 1000–9999 and invalid times keep toISOString's form.
    const days: unknown[] = [
      NaN,
      Infinity,
      -Infinity,
      1e9,
      0.5,
      ...[
        '-000001-01-01',
        '0000-01-01',
        '0999-12-31',
        '1000-01-01',
        '9999-12-31',
        '+010000-01-01',
      ].map((d) => Date.parse(d) / DAY_MS),
    ];
    const calls = [
      ...odd.flatMap((x) => [
        ['toDay', [x]],
        ['addDays', [x, 1]],
        ['daysBetween', [x, '2024-06-01']],
        ['daysBetween', ['2024-06-01', x]],
        ['fullYears', [x, '2030-06-15']],
        ['addMonths', [x, 1]],
      ]),
      ...days.map((x) => ['fromDay', [x]]),
    ] as [keyof typeof now, unknown[]][];
    for (const [name, args] of calls) {
      const f = (fns: Record<string, unknown>) => () =>
        (fns[name] as (...a: unknown[]) => unknown)(...args);
      expect(outcome(f(now)), `${name}(${String(args)})`).toEqual(
        outcome(f(before)),
      );
    }
  });
});
