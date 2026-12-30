import { describe, expect, test } from 'vitest';
import { evaluate } from '../src';
import { withIncomeCarried } from '../src/income';
import { assess, childOf, engineer, ep, partnerOf, person } from './uk-people';

const REFORM = 'earned-settlement-2026-11';
const locales = ['zh-CN', 'en'] as const;

describe('the principal’s settlement date used for a dependant', () => {
  const today = '2026-04-06';
  const main = ep('SKILLED_WORKER', '2021-01-01', '2036-01-01', engineer);
  const principal = person([main], {
    incomeYears: [60000, 60000, 60000, 30000, 30000].map((earnings, i) => ({
      taxYear: `${2021 + i}-${22 + i}`,
      earnings,
    })),
  });
  const partner = (from: string) =>
    person([ep('SKILLED_WORKER', from, main.validTo, partnerOf)]);

  test.each(locales)(
    '%s: a later date states its basis and what can change',
    (locale) => {
      const timeline = partner('2024-01-01');
      const assessment = evaluate({
        timeline,
        principal,
        locale,
        simulationDate: today,
      }).byRuleSet[REFORM]!;
      expect(assessment).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
        earliestDate: '2029-01-01',
      });
      const later = '2029-01-01';
      expect(
        evaluate({
          timeline: withIncomeCarried(timeline, today, later),
          principal: withIncomeCarried(principal, today, later),
          simulationDate: later,
        }).byRuleSet[REFORM],
      ).toMatchObject({ pathwayYears: 10, earliestDate: '2034-01-01' });

      const note =
        assessment.assumptions.find((text) => text.includes('PD-063')) ?? '';
      expect(note).toMatch(
        locale === 'en'
          ? /2026-04-06.*5-year|5-year.*2026-04-06/
          : /2026-04-06.*5 年/,
      );
      expect(note).toContain(locale === 'en' ? 'earnings' : '收入');
      expect(
        assessment.rules.find(({ id }) => id === 'ES-DEPENDANT-PATHWAY')
          ?.assumptions,
      ).toContain(note);
      const oldBasis =
        locale === 'en' ? 'on the same application date' : '在同一申请日';
      expect(assessment.assumptions.join(' ')).not.toContain(oldBasis);

      const together = evaluate({
        timeline: partner(main.validFrom),
        principal,
        locale,
        simulationDate: today,
      }).byRuleSet[REFORM]!;
      expect(together.earliestDate).toBe(today);
      expect(together.assumptions.join(' ')).toContain(oldBasis);
      expect(together.assumptions.join(' ')).not.toContain('PD-063');

      const futurePrincipal = evaluate({
        timeline,
        principal: {
          ...principal,
          episodes: [{ ...main, validFrom: '2022-01-01' }],
        },
        simulationDate: today,
        locale,
      }).byRuleSet[REFORM]!;
      expect(futurePrincipal.earliestDate).toBe(later);
      expect(
        futurePrincipal.assumptions.find((text) => text.includes('PD-063')),
      ).toContain('2027-01-01');
    },
  );
});

describe('missing earnings on the longer Protection Work and Study pathway', () => {
  const simulationDate = '2029-12-16';
  const permission = ep(
    'PROTECTION_WORK_AND_STUDY',
    '2024-07-29',
    '2032-09-28',
    { sustainedActivity: 'WORK' },
  );
  const incomeYears = [
    { taxYear: '2025-26', earnings: 60000 },
    { taxYear: '2026-27', earnings: 60000 },
    { taxYear: '2028-29', earnings: 2000 },
  ];

  test.each(locales)(
    '%s: a date with a missing year is conditional on the answer',
    (locale) => {
      const reform = (earnings?: number, endBenefits = true) =>
        evaluate({
          timeline: person([permission], {
            incomeYears:
              earnings === undefined
                ? incomeYears
                : [...incomeYears, { taxYear: '2027-28', earnings }],
            benefits: [
              {
                benefitType: 'UNIVERSAL_CREDIT',
                from: '2027-05-01',
                ...(endBenefits && { to: '2028-04-24' }),
              },
            ],
          }),
          locale,
          simulationDate,
        }).byRuleSet[REFORM]!;

      const missing = reform();
      expect(missing).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 20,
        pathwayCompletionDate: '2044-07-29',
      });
      expect(
        missing.rules.find(({ id }) => id === 'ES-PROTECTION-CONTRIBUTION')
          ?.status,
      ).toBe('UNKNOWN');
      const note =
        missing.assumptions.find((text) => text.includes('PD-083')) ?? '';
      expect(note).toMatch(/2027-28.*2044-07-29/);
      expect(note).toContain(locale === 'en' ? 'does not apply' : '不成立');
      const ongoing = reform(undefined, false);
      expect(ongoing.earliestDate).toBe('2044-07-29');
      expect(ongoing.assumptions).toContain(note);

      expect(reform(2000).earliestDate).toBeUndefined();
      expect(reform(2000).pathwayCompletionDate).toBeUndefined();
      expect(reform(60000).pathwayCompletionDate).toBe('2044-07-29');
      for (const answer of [reform(2000), reform(60000)]) {
        expect(answer.assumptions.join(' ')).not.toContain('PD-083');
      }
    },
  );
});

describe('a reminder about paragraph 298 after switching to a main permission', () => {
  const today = '2026-12-30';
  const previous = ep(
    'FAMILY_PARTNER_OR_PARENT',
    '2020-01-01',
    '2024-12-31',
    childOf,
  );
  const principal = person(
    [
      ep('FAMILY_PARTNER_OR_PARENT', '2020-01-01', '2028-01-01', {
        familyPermission: 'PARTNER_FIVE_YEAR',
      }),
    ],
    {
      settled: { date: '2025-01-01', route: 'FAMILY_PARTNER_OR_PARENT' },
    },
  );

  test.each(locales)(
    '%s: adult former Appendix FM children see a reminder on their own route',
    (locale) => {
      const current = ep(
        'SKILLED_WORKER',
        '2025-01-01',
        '2032-01-01',
        engineer,
      );
      const currentStudent = { ...current, route: 'STUDENT' } as const;
      const own = (
        episodes: Parameters<typeof person>[0],
        dateOfBirth = '2005-01-01',
      ) =>
        assess(today, {
          timeline: person(episodes, { dateOfBirth }),
          principal,
          locale,
        });
      const skilledWorker = own([previous, current]);
      expect(skilledWorker).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        earliestDate: '2029-12-04',
      });
      for (const assessment of [
        skilledWorker,
        own([previous, currentStudent]),
      ]) {
        const note =
          assessment.assumptions.find((text) => text.includes('298(ii)(b)')) ??
          '';
        expect(note).toContain('SRC-029');
        expect(note).toContain(
          locale === 'en'
            ? 'permission as a child under Appendix FM'
            : 'Appendix FM 子女许可',
        );
        expect(assessment.rule('CL-FAMILY-CHILD')).toBeUndefined();
      }

      const marker =
        locale === 'en'
          ? 'You previously held permission as a child under Appendix FM'
          : '你以前持有过 Appendix FM 子女许可';
      for (const assessment of [
        own([current]),
        own([{ ...previous, ...partnerOf }, current]),
        own([previous, current], '2010-01-01'),
        own([previous, { ...current, ...childOf }]),
      ]) {
        expect(assessment.assumptions.join(' ')).not.toContain(marker);
      }
    },
  );
});

describe('HC 791 salary list evidence (SRC-814 APP SW9)', () => {
  test.each(locales)(
    '%s: rows B and D use the actual SW 11.1 or SW 11.2 basis',
    (locale) => {
      const previous = ep('SKILLED_WORKER', '2024-06-01', '2027-01-14', {
        socCode: '2112',
        salary: 41000,
        sponsorshipCertificateDate: '2024-05-01',
      });
      const current = ep('SKILLED_WORKER', '2027-01-15', '2033-01-14', {
        socCode: '2112',
        salary: 41000,
        sponsorshipCertificateDate: '2027-01-10',
      });
      const salary = (...episodes: Parameters<typeof person>[0]) =>
        assess('2027-01-20', { timeline: person(episodes), locale }).rule(
          'CL-SW-SALARY',
        );
      const single = salary(current);
      expect(single).toMatchObject({
        status: 'FAIL',
        explanation: expect.stringContaining('row A'),
      });
      expect(single?.assumptions?.join(' ') ?? '').not.toContain(
        'SRC-814 APP SW9',
      );

      const continuation = salary(previous, current);
      expect(continuation).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining('row B'),
      });
      expect(continuation?.assumptions?.join(' ')).toContain(
        locale === 'en'
          ? 'SW 11.1 (SRC-814 APP SW9)'
          : 'SW 11.1（SRC-814 APP SW9）',
      );

      const care = salary({ ...current, socCode: '6135', salary: 26000 });
      expect(care).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining('row D'),
      });
      expect(care?.assumptions?.join(' ')).toContain('SW 11.2');
    },
  );
});
