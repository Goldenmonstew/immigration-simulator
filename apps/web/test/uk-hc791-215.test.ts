import { afterEach, expect, test, vi } from 'vitest';
import type { ImmigrationEpisode, Locale } from '@uk-immigration/engine';
import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import { t } from '../i18n';
import { activeUkAnswers, createDraft } from '../lib/questionnaire';
import type { Draft } from '../lib/questionnaire';
import { linkedResultDraft } from '../lib/share';
import { ukModule } from '../lib/uk-module';
import { draftStorage, encodeDraft, runSimulation } from './uk-scenarios';

// Task 215, review215-2: the answers behind the Immigration Salary List
// readings (PD-655) and the SW 21.2(a) window of the Earned Settlement
// transitional rules read back the same from the draft, the local draft and
// `#s` / `#draft` links.

afterEach(() => vi.unstubAllGlobals());

const locales = ['en', 'zh-CN'] as const;

const job = (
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
  socCode,
  salary,
  ...extra,
});

function base(simulationDate: string, episodes: ImmigrationEpisode[]): Draft {
  const draft = createDraft();
  draft.simulationDate = simulationDate;
  draft.completed = true;
  draft.screening = { criminality: 'no', breach: 'no', debt: 'no' };
  draft.timeline.dateOfBirth = '1990-01-15';
  draft.timeline.nationality = 'IND';
  draft.timeline.english = { cefrLevel: 'B2' };
  draft.timeline.lifeInTheUk = { passed: true };
  draft.timeline.episodes = episodes;
  return draft;
}

/** The rule as assessed from the draft, the local draft and `#s` / `#draft`. */
function readBack(
  draft: Draft,
  locale: Locale,
  ruleSet: 'current-law-2026-11' | 'earned-settlement-2026-11',
  id: string,
) {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  draftStorage(draft);
  const encoded = encodeDraft(draft);
  const sources = [
    draft,
    draftStorage().draft!,
    ...['s', 'draft'].map(
      (key) => linkedResultDraft(ukModule, `#${key}=${encoded}`)!.draft!,
    ),
  ];
  const results = sources.map((answers) =>
    runSimulation(activeUkAnswers(answers), locale).byRuleSet[
      ruleSet
    ]!.rules.find((rule) => rule.id === id),
  );
  for (const result of results.slice(1)) expect(result).toEqual(results[0]);
  return results[0];
}

test.each(locales)(
  'review215-2 risks 1–2: list readings after the deletion read back the same (%s)',
  (locale) => {
    const salary = (episodes: ImmigrationEpisode[]) =>
      readBack(
        base('2029-01-01', episodes),
        locale,
        'current-law-2026-11',
        'CL-SW-SALARY',
      );
    // A single listed grant: the readings agree at £60,000.
    const single = (pay: number) => [
      job('2026-06-01', '2031-05-31', pay, '2112', {
        sponsorshipCertificateDate: '2026-05-01',
      }),
    ];
    const high = salary(single(60000));
    expect(high?.status).toBe('PASS');
    expect(high?.pendingDetails).toBeUndefined();
    expect(salary(single(36000))).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-655'],
    });
    // The list question answered "yes" for the latest grant only.
    const answered = salary([
      job('2025-06-01', '2028-05-31', 36000, '2136', {
        sponsorshipCertificateDate: '2025-05-15',
      }),
      job('2028-06-01', '2031-05-31', 36000, '2112', {
        sponsorshipCertificateDate: '2026-11-01',
        immigrationSalaryList: true,
      }),
    ]);
    expect(answered).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-655'],
    });
    expect(answered?.assumptions?.join('')).toContain(
      locale === 'en'
        ? 'the "most recent permission" is the latest grant itself'
        : '"最近一次许可"即这段许可本身',
    );
  },
);

test.each(locales)(
  'review215-2 risk 4 and suggestion 4: the SW 21.2(a) window and the CoS hint read back the same (%s)',
  (locale) => {
    const care = (date: string, cos?: string) =>
      readBack(
        base(date, [
          job('2019-01-01', '2025-05-11', 26000, '6135'),
          job('2025-05-12', '2031-05-11', 26000, '6135', {
            ...(cos ? { sponsorshipCertificateDate: cos } : {}),
          }),
        ]),
        locale,
        'earned-settlement-2026-11',
        'ES-TRANSITIONAL-CARE-WORKER',
      );
    expect(care('2029-01-01')?.status).toBe('PASS');
    expect(care('2031-01-01', '2025-05-12')).toMatchObject({
      status: 'FAIL',
      explanation: expect.stringContaining(
        locale === 'en'
          ? 'The earliest permission in the 5-year qualifying period (from 2026-01-01)'
          : '5 年合格期（2026-01-01 起）内最早的许可',
      ),
    });
    expect(care('2031-01-01')).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining(
        locale === 'en'
          ? 'You can add the CoS issue date for the permission from 2025-05-12'
          : '可补填 2025-05-12 起那段许可的 CoS 签发日',
      ),
    });
  },
);

test.each(locales)(
  'review215-2 risk 2: the list question hint names the deletion date (%s)',
  (locale) => {
    const hint = t('episodes.immigrationSalaryListHint', locale);
    expect(hint).toContain('HC 791');
    expect(hint).toContain(cl.values.skilledWorkerIslDeletedFrom.value);
  },
);
