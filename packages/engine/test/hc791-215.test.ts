import { describe, expect, test } from 'vitest';
import { evaluate } from '../src/evaluate';
import type {
  ImmigrationEpisode,
  Locale,
  PersonTimeline,
  SettlementAssessment,
} from '../src/types';
import { timeline } from './helpers';
import { esP31IndividualBPartnerJoinsLater as p31b } from '../../policy-data/fixtures/es-p31-individual-b-partner-joins-later';

// Task 215, review215-2: Statement of Changes HC 791 (SRC-814). The
// Immigration Salary List readings (PD-655), the PD-653 explanation, and the
// partner applying under SW 39.1(b). The Earned Settlement transitional
// rules are in es-transitional.test.ts.

const locales = ['zh-CN', 'en'] as const;

const sw = (
  validFrom: string,
  validTo: string,
  salary: number,
  socCode = '2136',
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

function current(
  overrides: Partial<PersonTimeline>,
  simulationDate: string,
  locale: Locale,
): SettlementAssessment {
  return evaluate({
    timeline: timeline({ incomeYears: [], ...overrides }),
    simulationDate,
    locale,
  }).byRuleSet['current-law-2026-11']!;
}

const rule = (a: SettlementAssessment, id: string) =>
  a.rules.find((r) => r.id === id);

const salary = (episodes: ImmigrationEpisode[], date: string, locale: Locale) =>
  rule(current({ episodes }, date, locale), 'CL-SW-SALARY');

const THIRD_READING = {
  'zh-CN': '"最近一次许可"即这段许可本身',
  en: 'the "most recent permission" is the latest grant itself',
};

describe('review215-2 risk 1: three readings of the list deletion (PD-655)', () => {
  // A single grant for a job on the list (SOC 2112), its CoS before the
  // deletion; there is no earlier grant, so only the third reading differs.
  const single = (pay: number) => [
    sw('2026-06-01', '2031-05-31', pay, '2112', {
      sponsorshipCertificateDate: '2026-05-01',
    }),
  ];

  test.each(locales)(
    '%s: a single listed grant filed after the deletion takes the common result where the readings agree',
    (locale) => {
      const high = salary(single(60000), '2029-01-01', locale);
      expect(high?.status).toBe('PASS');
      expect(high?.pendingDetails).toBeUndefined();
      const text = high?.assumptions?.join('') ?? '';
      expect(text).toContain(THIRD_READING[locale]);
      expect(text).toContain(
        locale === 'en'
          ? 'All readings give the same result, which is used.'
          : '各读法结论相同，按该结论。',
      );
      expect(text).not.toContain('PD-655');
    },
  );

  test.each(locales)(
    '%s: between the list and general rows the readings differ (PD-655)',
    (locale) => {
      const mid = salary(single(36000), '2029-01-01', locale);
      expect(mid).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-655'],
      });
      const text = mid?.assumptions?.join('') ?? '';
      expect(text).toContain(THIRD_READING[locale]);
      expect(text).toContain(
        locale === 'en'
          ? 'The readings give different results (PD-655).'
          : '各读法结论不同（PD-655）。',
      );
      // Before the deletion only the earlier rules apply.
      expect(
        salary(single(36000), '2026-12-15', locale)?.pendingDetails,
      ).toBeUndefined();
    },
  );
});

describe('review215-2 risk 2: a "yes" to the list question is read the same way (PD-655)', () => {
  // The latest grant (SOC 2112) answered as on the list; the grant before
  // it (SOC 2136) was not on the list.
  const episodes = (previousOnList?: boolean) => [
    sw('2025-06-01', '2028-05-31', 36000, '2136', {
      sponsorshipCertificateDate: '2025-05-15',
      ...(previousOnList !== undefined && {
        immigrationSalaryList: previousOnList,
      }),
    }),
    sw('2028-06-01', '2031-05-31', 36000, '2112', {
      sponsorshipCertificateDate: '2026-11-01',
      immigrationSalaryList: true,
    }),
  ];

  test.each(locales)(
    '%s: answered "yes" and filed after the deletion, the readings differ as when left blank',
    (locale) => {
      const answered = salary(episodes(), '2029-01-01', locale);
      expect(answered).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-655'],
        explanation: expect.stringContaining(
          locale === 'en' ? 'As a list job:' : '按清单岗位：',
        ),
      });
      expect(answered?.assumptions?.join('')).toContain('PD-655');
      // Left blank, the same person is UNKNOWN for the same reason.
      const blank = episodes().map((e) => ({
        ...e,
        immigrationSalaryList: undefined,
      }));
      expect(salary(blank, '2029-01-01', locale)).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-655'],
      });
    },
  );

  test.each(locales)(
    '%s: with the earlier grant also on the list, every reading passes row B',
    (locale) => {
      const both = salary(episodes(true), '2029-01-01', locale);
      expect(both).toMatchObject({
        status: 'PASS',
        explanation: expect.stringContaining('row B'),
      });
      expect(both?.pendingDetails).toBeUndefined();
      // Before the deletion a "yes" stands on its own.
      expect(
        salary(
          [episodes()[0], { ...episodes()[1], validFrom: '2026-12-01' }],
          '2026-12-15',
          locale,
        ),
      ).toMatchObject({ status: 'PASS' });
    },
  );
});

describe('review215-2 suggestion 1: PD-653 goes with its explanation', () => {
  // A care worker whose first Skilled Worker CoS was issued after the cut-off.
  const lateCare = (pay?: number) => ({
    episodes: [
      sw('2025-07-01', '2028-06-30', 0, '6135', {
        sponsorshipCertificateDate: '2025-06-01',
        salary: pay,
      }),
      sw('2028-07-01', '2031-06-30', 0, '6135', { salary: pay }),
    ],
    skilledWorkerFiveYear: { date: '2030-07-01', refused: false },
  });

  test.each(locales)(
    '%s: an open result under rows C and D also carries PD-653',
    (locale) => {
      const open = rule(
        current(lateCare(), '2030-07-01', locale),
        'CL-SW-FIVE-YEAR',
      );
      expect(open).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-653'],
        explanation: expect.stringContaining(
          locale === 'en'
            ? 'The first reading bars the route, and the second still depends on the items above (PD-653).'
            : '前一种读法不能按 5 年申请，后一种读法还要待上面各项确认（PD-653）。',
        ),
      });
      // A pass is still the case where the two readings differ.
      expect(
        rule(current(lateCare(55000), '2030-07-01', locale), 'CL-SW-FIVE-YEAR')
          ?.explanation,
      ).toContain(
        locale === 'en'
          ? 'The two readings differ here'
          : '原文两种读法结论不同',
      );
      // Below £25,000 no reading passes: FAIL, no PD.
      const low = rule(
        current(lateCare(24000), '2030-07-01', locale),
        'CL-SW-FIVE-YEAR',
      );
      expect(low?.status).toBe('FAIL');
      expect(low?.pendingDetails).toBeUndefined();
      expect(low?.explanation).not.toContain('PD-653');
    },
  );
});

describe('review215-2 risk 3 and suggestion 2: the partner under SW 39.1(b)', () => {
  const partnerRule = (
    locale: Locale,
    partner: PersonTimeline,
    simulationDate: string,
    principal: PersonTimeline = p31b.request.principal!,
  ) =>
    rule(
      evaluate({
        ...p31b.request,
        principal,
        timeline: partner,
        simulationDate,
        locale,
      }).byRuleSet['current-law-2026-11']!,
      'CL-SW-PARTNER-5Y',
    );
  const withEpisodes = (episodes: ImmigrationEpisode[]): PersonTimeline => ({
    ...p31b.request.timeline,
    episodes,
  });
  const partner = (validFrom: string, validTo: string): ImmigrationEpisode => ({
    ...p31b.request.timeline.episodes[0],
    validFrom,
    validTo,
  });

  test.each(locales)(
    '%s: partner permission from after the principal’s earliest filing but within the window still counts',
    (locale) => {
      // The principal can apply from 2026-03-09 until the permission held on
      // 2027-01-27 expires on 2027-04-05; the partner’s permission lapses
      // before 2026-03-09 and a new one starts on 2026-05-01.
      const gap = (from: string) =>
        withEpisodes([
          partner('2023-04-06', '2026-02-28'),
          partner(from, '2029-04-30'),
        ]);
      const within = partnerRule(locale, gap('2026-05-01'), '2026-01-15');
      expect(within?.status).not.toBe('FAIL');
      expect(within?.explanation).toContain('SW 39.1(b)');
      // Review215-3 decision 4: the principal's earliest filing (2026-03-09)
      // is under the earlier rules, which have no SW 19.2(e) window, so a
      // partner permission from after 2027-04-05 still counts (review215-2
      // expected FAIL here).
      const after = partnerRule(locale, gap('2027-06-01'), '2026-01-15');
      expect(after?.status).not.toBe('FAIL');
      expect(after?.explanation).toContain('SW 39.1(b)');
    },
  );

  test.each(locales)(
    '%s: the reason for no joint day is neutral, and the window is named only from the HC 791 date',
    (locale) => {
      const early = partnerRule(
        locale,
        p31b.request.timeline,
        p31b.request.simulationDate,
      );
      expect(early?.explanation).toContain(
        locale === 'en'
          ? 'would not meet the HC 791 requirements (SW 39.1(a))'
          : '不能满足 HC 791 的条件（SW 39.1(a)）',
      );
      expect(early?.explanation).not.toContain(
        locale === 'en' ? 'one-off window' : '一次性期限',
      );
      expect(early?.assumptions?.join('')).not.toContain('SW 19.2(e)');

      // The principal’s earliest filing on 2027-02-15 is under HC 791.
      const principal: PersonTimeline = {
        ...p31b.request.principal!,
        skilledWorkerFiveYear: { date: '2027-02-15', refused: false },
      };
      const late = partnerRule(
        locale,
        p31b.request.timeline,
        '2027-02-15',
        principal,
      );
      expect(late?.explanation).toContain('SW 39.1(b)');
      expect(late?.assumptions?.join('')).toContain(
        locale === 'en'
          ? 'within the HC 791 one-off window (SW 19.2(e))'
          : '在 HC 791 的一次性期限（SW 19.2(e)）内',
      );
    },
  );
});
