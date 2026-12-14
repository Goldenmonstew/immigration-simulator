import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { ImmigrationEpisode, Locale } from '@uk-immigration/engine';
import {
  currentLaw2026_11 as cl,
  policyChangelog,
} from '@uk-immigration/policy-data';
import type { FormKit } from '../app/uk/simulate/form-kit';
import { DateStep } from '../app/uk/simulate/steps/date';
import { EpisodesStep } from '../app/uk/simulate/steps/episodes';
import { SkilledWorkerFiveYearFields } from '../app/uk/simulate/steps/skilled-worker-settlement';
import { ResultView } from '../components/result-view';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import { readPageResult } from '../lib/page-result';
import {
  activeUkAnswers,
  createDraft,
  currentEpisode,
  draftReducer,
} from '../lib/questionnaire';
import type { Draft } from '../lib/questionnaire';
import { linkedResultDraft } from '../lib/share';
import { sourceUrls } from '../lib/sources';
import { ukModule } from '../lib/uk-module';
import {
  decodeDraft,
  draftStorage,
  encodeDraft,
  runSimulation,
} from './uk-scenarios';

// Task 215: Statement of Changes HC 791 (SRC-814) for Skilled Worker
// settlement from 2027-01-27, with the date-bound questions on the date step.

afterEach(() => vi.unstubAllGlobals());

const CL = 'current-law-2026-11';
const FROM = cl.values.skilledWorkerEarnedSettlementFrom.value;
const locales = ['en', 'zh-CN'] as const;

const job = (
  validFrom: string,
  validTo: string,
  salary: number,
  socCode = '2136',
): ImmigrationEpisode => ({
  route: 'SKILLED_WORKER',
  role: 'MAIN',
  validFrom,
  validTo,
  socCode,
  salary,
});

function base(simulationDate: string): Draft {
  const draft = createDraft();
  draft.simulationDate = simulationDate;
  draft.completed = true;
  draft.screening = { criminality: 'no', breach: 'no', debt: 'no' };
  draft.timeline.dateOfBirth = '1990-01-15';
  draft.timeline.nationality = 'IND';
  draft.timeline.english = { cefrLevel: 'B2' };
  draft.timeline.lifeInTheUk = { passed: true };
  return draft;
}

/** 5 years completed in 2026; the permission held on 2027-01-27 ends 2027-06-30. */
function worker(simulationDate = '2027-06-30'): Draft {
  const draft = base(simulationDate);
  draft.timeline.episodes = [
    job('2021-01-01', '2024-06-30', 60000),
    job('2024-07-01', '2027-06-30', 60000),
    job('2027-07-01', '2030-06-30', 60000),
  ];
  return draft;
}

/** A care worker from before 2025-05-12, completing 5 years on 2028-03-01. */
function careWorker(): Draft {
  const draft = base('2028-03-01');
  draft.timeline.episodes = [
    job('2023-03-01', '2026-02-28', 28000, '6135'),
    job('2026-03-01', '2029-02-28', 28000, '6135'),
  ];
  return draft;
}

function form(draft: Draft, locale: Locale = 'en', dispatch = vi.fn()) {
  return {
    draft,
    active: draft,
    timeline: draft.timeline,
    current: currentEpisode(draft),
    locale,
    t: (key: Parameters<typeof t>[0]) => t(key, locale),
    p: punct(locale),
    dispatch,
    update: (patch) => dispatch({ type: 'timeline', patch }),
    updateEpisode: (index, patch) =>
      dispatch({ type: 'episode', index, patch }),
    amount: (value) => (value ? Number(value) : undefined),
    dateField: (id, _label, value, change) => (
      <input
        id={id}
        value={value}
        onChange={(event) => change(event.target.value)}
      />
    ),
    goTo: vi.fn(),
    errors: {},
    remove: (label) => <button>{label}</button>,
    fieldProps: (id: string, hasHint = false) => ({
      id,
      'aria-invalid': undefined,
      'aria-describedby': hasHint ? `${id}-hint` : undefined,
    }),
  } satisfies Partial<FormKit> as unknown as FormKit;
}

/** The rules as assessed from the draft, the local draft and `#s` / `#draft` links. */
function readBacks(draft: Draft, locale: Locale, ids: string[], shared = true) {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  draftStorage(draft);
  const local = draftStorage().draft!;
  const encoded = encodeDraft(draft);
  const linked = ['s', 'draft'].map(
    (key) => linkedResultDraft(ukModule, `#${key}=${encoded}`)!.draft!,
  );
  const results = [draft, local, ...linked].map((answers) => {
    const column = runSimulation(activeUkAnswers(answers), locale).byRuleSet[
      CL
    ]!;
    return {
      outcome: column.outcome,
      pathwayYears: column.pathwayYears,
      rules: ids.map((id) => column.rules.find((rule) => rule.id === id)),
    };
  });
  for (const result of results.slice(1)) expect(result).toEqual(results[0]);
  for (const answers of linked)
    expect(answers.timeline.skilledWorkerFiveYear).toEqual(
      shared ? draft.timeline.skilledWorkerFiveYear : undefined,
    );
  const page = JSON.stringify(readPageResult(ukModule, locale, encoded).result);
  return { ...results[0], page };
}

test.each(locales)(
  'a refusal answer is read back from the local draft, #s and #draft (%s)',
  (locale) => {
    const answered = worker();
    answered.timeline.skilledWorkerFiveYear = {
      date: '2027-06-30',
      refused: false,
    };
    const pass = readBacks(answered, locale, ['CL-SW-ONE-OFF']);
    expect(pass).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 5 });
    expect(pass.rules[0]?.status).toBe('PASS');
    expect(pass.page).toContain(
      locale === 'en'
        ? 'the permission held on 2027-01-27 expires on 2027-06-30'
        : '2027-01-27 当日持有的许可于 2027-06-30 到期',
    );

    const refused = worker();
    refused.timeline.skilledWorkerFiveYear = {
      date: '2027-06-30',
      refused: true,
    };
    const fail = readBacks(refused, locale, ['CL-SW-ONE-OFF']);
    expect(fail).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 10,
    });
    expect(fail.rules[0]?.status).toBe('FAIL');
  },
);

test.each(locales)(
  'an earlier draft without the answer is UNKNOWN after the reform date (%s)',
  (locale) => {
    const old = readBacks(worker(), locale, ['CL-SW-ONE-OFF']);
    expect(old.outcome).toBe('INSUFFICIENT_INFORMATION');
    expect(old.rules[0]).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining(
        locale === 'en' ? 'is to be confirmed' : '须确认',
      ),
    });
    // On the reform date itself no refusal can have happened yet.
    const onTheDay = readBacks(worker(FROM), locale, ['CL-SW-ONE-OFF']);
    expect(onTheDay.outcome).toBe('LIKELY_ELIGIBLE');
  },
);

test.each(locales)(
  'care worker earnings and the 10-year fallback read back the same (%s)',
  (locale) => {
    const draft = careWorker();
    draft.timeline.skilledWorkerFiveYear = {
      date: '2028-03-01',
      refused: false,
      careEarnings: true,
    };
    const met = readBacks(draft, locale, ['CL-SW-FIVE-YEAR']);
    expect(met).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 5 });
    draft.timeline.skilledWorkerFiveYear.careEarnings = false;
    const short = readBacks(draft, locale, ['CL-SW-FIVE-YEAR']);
    expect(short).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 10,
    });
    expect(short.rules[0]?.explanation).toContain(
      locale === 'en' ? 'do not reach £25,000' : '未达到 £25,000',
    );
  },
);

test('the date step asks only on the applicable path and binds answers to the date', () => {
  const ids = (draft: Draft, locale: Locale = 'en') =>
    [
      ...renderToStaticMarkup(<DateStep form={form(draft, locale)} />).matchAll(
        /<select id="(sw-five-year-[a-z-]+)"/g,
      ),
    ].map((match) => match[1]);
  expect(ids(worker('2026-12-11'))).toEqual([]);
  expect(ids(worker(FROM))).toEqual([]);
  expect(ids(worker())).toEqual(['sw-five-year-refused']);
  expect(ids(careWorker())).toEqual([
    'sw-five-year-refused',
    'sw-five-year-care-earnings',
  ]);
  const markup = renderToStaticMarkup(
    <DateStep form={form(careWorker(), 'zh-CN')} />,
  );
  expect(markup).toContain(`${FROM} 当日或之后递交的 Skilled Worker 定居申请`);
  expect(markup).toContain('截至递交日 2028-03-01 的 12 个月里');
  expect(markup).toContain('£50,271');
  // review215-1: SW 19.2(e)(i) covers any refused Skilled Worker settlement
  // application made from the reform date; the numbers come from parameters.
  expect(markup).toContain(
    `一般须满 10 年，薪资至少 £50,271 等情形可按 5 年申请。${FROM} 起递交的任何 Skilled Worker 定居申请被拒后`,
  );
  expect(markup).not.toMatch(/\{(five|ten|months|from|salary)\}/);
  const english = renderToStaticMarkup(<DateStep form={form(careWorker())} />);
  expect(english).toContain(
    `Once any Skilled Worker settlement application made on or after ${FROM} has been refused, a 5-year application is no longer possible`,
  );
  expect(english).toContain(
    'In the 12 months to the filing date of 2028-03-01',
  );

  const dispatch = vi.fn();
  const element = SkilledWorkerFiveYearFields({
    form: form(careWorker(), 'en', dispatch),
  });
  const select = (function find(
    node: unknown,
  ): { props: Record<string, unknown> } | undefined {
    if (!node || typeof node !== 'object') return undefined;
    const props = (node as { props?: Record<string, unknown> }).props;
    if (props?.id === 'sw-five-year-care-earnings' && props.onChange)
      return node as { props: Record<string, unknown> };
    const children = props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = find(child);
      if (found) return found;
    }
    return undefined;
  })(element);
  expect(select).toBeDefined();
  (select!.props.onChange as (event: unknown) => void)({
    target: { value: 'yes' },
  });
  expect(dispatch).toHaveBeenCalledWith({
    type: 'timeline',
    principal: false,
    patch: {
      skilledWorkerFiveYear: { date: '2028-03-01', careEarnings: true },
    },
  });
});

test.each(locales)(
  'review215-1: the refusal is not asked or shared where it cannot change the result (%s)',
  (locale) => {
    const nurse = base('2027-02-15');
    nurse.timeline.episodes = [
      job('2022-02-15', '2025-02-14', 31000, '2231'),
      job('2025-02-15', '2028-02-14', 31000, '2231'),
    ];
    const late = worker('2027-09-01');
    for (const draft of [nurse, late]) {
      const markup = renderToStaticMarkup(
        <DateStep form={form(draft, locale)} />,
      );
      expect(markup).not.toContain('sw-five-year-refused');
      const answers = [true, false].map((refused) => {
        const answered = structuredClone(draft);
        answered.timeline.skilledWorkerFiveYear = {
          date: draft.simulationDate,
          refused,
        };
        expect(
          activeUkAnswers(answered).timeline.skilledWorkerFiveYear,
        ).toBeUndefined();
        const read = readBacks(answered, locale, ['CL-SW-ONE-OFF'], false);
        return { outcome: read.outcome, rules: read.rules };
      });
      expect(answers[0]).toEqual(answers[1]);
    }
  },
);

test.each(locales)(
  'review215-1: an after-cut-off care worker on £55,000 and a mixed Table 3 / 3a period read back as UNKNOWN (%s)',
  (locale) => {
    const care = base('2030-07-01');
    care.timeline.episodes = [
      {
        ...job('2025-07-01', '2028-06-30', 55000, '6135'),
        sponsorshipCertificateDate: '2025-06-01',
      },
      job('2028-07-01', '2031-06-30', 55000, '6135'),
    ];
    care.timeline.skilledWorkerFiveYear = {
      date: '2030-07-01',
      refused: false,
    };
    const doubtful = readBacks(care, locale, ['CL-SW-FIVE-YEAR']);
    expect(doubtful.rules[0]).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-653'],
    });
    const mixed = base('2027-06-01');
    mixed.timeline.episodes = [
      job('2022-03-01', '2025-02-28', 35000, '6131'),
      job('2025-03-01', '2028-02-29', 35000, '2237'),
    ];
    mixed.timeline.skilledWorkerFiveYear = {
      date: '2027-06-01',
      refused: false,
    };
    expect(
      readBacks(mixed, locale, ['CL-SW-FIVE-YEAR']).rules[0],
    ).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-654'] });
  },
);

test('a moved simulation date keeps the answers with their date; the refusal counts on every date', () => {
  const draft = worker();
  draft.timeline.skilledWorkerFiveYear = { date: '2027-06-30', refused: false };
  const moved = draftReducer(draft, { type: 'date', date: '2027-06-01' });
  const shared = decodeDraft(encodeDraft(moved))!;
  expect(activeUkAnswers(shared).timeline.skilledWorkerFiveYear).toEqual({
    date: '2027-06-30',
    refused: false,
  });
  // One refusal answer for every filing date (review221-7).
  expect(
    runSimulation(activeUkAnswers(shared), 'en').byRuleSet[CL]!.rules.find(
      (rule) => rule.id === 'CL-SW-ONE-OFF',
    )?.status,
  ).toBe('PASS');
  const markup = renderToStaticMarkup(<DateStep form={form(shared)} />);
  expect(markup).not.toContain(
    'Your earlier answers were for a different date.',
  );
  expect(markup).toContain('<option value="no" selected="">');
  // The earnings answered for another filing date are asked again.
  const care = careWorker();
  care.timeline.skilledWorkerFiveYear = {
    date: '2028-03-01',
    refused: false,
    careEarnings: true,
  };
  const later = draftReducer(care, { type: 'date', date: '2028-04-01' });
  expect(renderToStaticMarkup(<DateStep form={form(later)} />)).toContain(
    'Your earlier answers were for a different date.',
  );
  // Before the reform date the question is not asked and nothing is shared.
  const earlier = draftReducer(draft, { type: 'date', date: '2026-12-11' });
  expect(
    activeUkAnswers(earlier).timeline.skilledWorkerFiveYear,
  ).toBeUndefined();
});

test('the share boundary rejects malformed answers', () => {
  const draft = worker();
  const encode = (value: unknown) =>
    btoa(JSON.stringify(value))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '');
  const withAnswer = (answer: unknown) =>
    encode({
      ...draft,
      timeline: { ...draft.timeline, skilledWorkerFiveYear: answer },
    });
  expect(
    decodeDraft(withAnswer({ date: '2027-06-30', refused: false })),
  ).toBeDefined();
  expect(decodeDraft(withAnswer({ refused: false }))).toBeUndefined();
  expect(
    decodeDraft(withAnswer({ date: '2027-06-30', refused: 'no' })),
  ).toBeUndefined();
  expect(
    decodeDraft(withAnswer({ date: '2027-06-30', careEarnings: '' })),
  ).toBeUndefined();
  expect(decodeDraft(withAnswer(null))).toBeUndefined();
});

test('the principal’s answers are asked and shared for a Skilled Worker principal', () => {
  const principal = worker().timeline;
  const draft = base('2027-06-30');
  draft.timeline.episodes = [
    {
      route: 'SKILLED_WORKER',
      role: 'DEPENDANT',
      dependantOf: 'PARTNER',
      validFrom: '2021-01-01',
      validTo: '2030-06-30',
    },
  ];
  draft.principal = {
    ...principal,
    skilledWorkerFiveYear: { date: '2027-06-30', refused: false },
  };
  draft.principalScreening = draft.screening;
  draft.principalCompleted = true;
  const markup = renderToStaticMarkup(<DateStep form={form(draft)} />);
  expect(markup).toContain('id="principal-sw-five-year-refused"');
  expect(markup).toContain('Principal applicant’s settlement under HC 791');
  expect(activeUkAnswers(draft).principal?.skilledWorkerFiveYear).toEqual({
    date: '2027-06-30',
    refused: false,
  });
  const column = runSimulation(activeUkAnswers(draft), 'en').byRuleSet[CL]!;
  expect(column).toMatchObject({ outcome: 'LIKELY_ELIGIBLE' });
  expect(column.decidedBy).toContain('CL-SW-PARTNER-5Y');
});

test('the policy changelog gives HC 791 its effective date in both languages', () => {
  const entry = policyChangelog.find((change) => change.date === FROM)!;
  expect(entry.title).toContain('HC 791');
  expect(entry.summary).toContain('£50,271');
  expect(entry.summaryEn).toContain(`applications from ${FROM}`);
  expect(entry.sources.map((source) => source.srcId)).toContain('SRC-814');
});

test.each(locales)(
  'review215-1: the result page notes HC 791 when the Skilled Worker filing is before %s only (%s)',
  (locale) => {
    const notice = t('result.swHc791Notice', locale);
    expect(notice).toContain(FROM);
    expect(notice).toContain('HC 791');
    expect(notice).toContain('SRC-814 Implementation');
    const shown = (draft: Draft) => {
      const encoded = encodeDraft(draft);
      const pages = [
        readPageResult(ukModule, locale, draft),
        ...['s', 'draft'].map((key) =>
          readPageResult(
            ukModule,
            locale,
            linkedResultDraft(ukModule, `#${key}=${encoded}`)!.draft!,
          ),
        ),
        readPageResult(ukModule, locale, encoded),
      ];
      const seen = pages.map(({ result }) =>
        renderToStaticMarkup(
          <LocaleContext value={{ locale, setLocale: () => {} }}>
            <ResultView country={ukModule} result={result!} draft={draft} />
          </LocaleContext>,
        ).includes(notice.slice(0, 40)),
      );
      expect(new Set(seen).size).toBe(1);
      return seen[0];
    };
    // 5 years complete on 2027-01-10: the earliest filing is before FROM.
    const early = base('2026-12-11');
    early.timeline.episodes = [job('2022-01-10', '2027-03-31', 45000)];
    expect(shown(early)).toBe(true);
    // Filing from FROM is already under HC 791.
    expect(shown(worker('2027-06-30'))).toBe(false);
    // Not a Skilled Worker 5-year filing (a partner, or earlier Long Residence).
    const partner = base('2026-12-11');
    partner.timeline.episodes = [
      { ...job('2022-01-10', '2027-03-31', 45000), role: 'DEPENDANT' },
    ];
    expect(shown(partner)).toBe(false);
  },
);

test.each(locales)(
  'review215-3 decisions 1–2: a "yes" or "no" to the list question reads back the three ways (%s)',
  (locale) => {
    const grant = (
      validFrom: string,
      validTo: string,
      extra: Partial<ImmigrationEpisode>,
    ): ImmigrationEpisode => ({
      ...job(validFrom, validTo, 36000, '2112'),
      ...extra,
    });
    const salary = (
      previous: Partial<ImmigrationEpisode>,
      answer?: boolean,
    ) => {
      const draft = base('2028-06-01');
      draft.timeline.episodes = [
        grant('2024-06-01', '2026-05-31', {
          sponsorshipCertificateDate: '2024-05-01',
          ...previous,
        }),
        grant('2026-06-01', '2029-05-31', {
          sponsorshipCertificateDate: '2026-05-01',
          immigrationSalaryList: answer,
        }),
      ];
      return readBacks(draft, locale, ['CL-SW-SALARY']).rules[0];
    };
    // Decision 1: the previous grant's list status cannot be established.
    for (const answer of [true, undefined])
      expect(salary({ socCode: undefined }, answer)).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-655'],
      });
    // Decision 2: a "no", with the previous grant sponsored on the list.
    expect(salary({ immigrationSalaryList: true }, false)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-655'],
    });
    const hint = t('episodes.immigrationSalaryListHint', locale);
    expect(hint).toContain(locale === 'en' ? '"yes" or "no"' : '“是”或“否”');
  },
);

// Moved from uk-hc791-215.test.ts (review215-3 decision 7). Task 215,
// review215-2: the answers behind the Immigration Salary List
// readings (PD-655) and the SW 21.2(a) window of the Earned Settlement
// transitional rules read back the same from the draft, the local draft and
// `#s` / `#draft` links.
describe('review215-2', () => {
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
});

// Task 221: the post-merge review of task 215.
describe('task 221', () => {
  const selects = (draft: Draft, locale: Locale = 'en') =>
    [
      ...renderToStaticMarkup(<DateStep form={form(draft, locale)} />).matchAll(
        /<select id="(sw-five-year-[a-z-]+)"/g,
      ),
    ].map((match) => match[1]);

  // Problem 1: a further grant replaces the earlier one, so the questions and
  // the sharing filter follow the permissions the engine reads.
  test.each(locales)(
    'problem 1: the questions and the shared answers follow the replaced permissions (%s)',
    (locale) => {
      const moved = base('2027-06-01');
      moved.timeline.episodes = [
        job('2022-01-01', '2027-01-01', 35000),
        job('2022-06-01', '2027-06-01', 26000, '6135'),
      ];
      expect(selects(moved, locale)).toEqual([
        'sw-five-year-refused',
        'sw-five-year-care-earnings',
      ]);
      moved.timeline.skilledWorkerFiveYear = {
        date: '2027-06-01',
        refused: false,
        careEarnings: true,
      };
      expect(
        readBacks(moved, locale, ['CL-SW-FIVE-YEAR', 'CL-SW-ONE-OFF']),
      ).toMatchObject({ outcome: 'LIKELY_ELIGIBLE', pathwayYears: 5 });

      const renewed = base('2027-08-01');
      renewed.timeline.episodes = [
        job('2021-01-01', '2028-01-01', 60000),
        job('2027-06-01', '2030-06-01', 60000),
      ];
      expect(selects(renewed, locale)).toEqual([]);
      renewed.timeline.skilledWorkerFiveYear = {
        date: '2027-08-01',
        refused: false,
      };
      const late = readBacks(renewed, locale, ['CL-SW-ONE-OFF'], false);
      expect(late.rules[0]?.status).toBe('FAIL');
    },
  );

  // Suggestion 3: setting every question back to unknown clears the answers,
  // so a later change of date does not ask to confirm them again.
  test('suggestion 3: all answers back to unknown leave nothing to review', () => {
    const select = (draft: Draft, dispatch = vi.fn()) => {
      const element = SkilledWorkerFiveYearFields({
        form: form(draft, 'en', dispatch),
      });
      return (function find(
        node: unknown,
      ): { props: Record<string, unknown> } | undefined {
        if (!node || typeof node !== 'object') return undefined;
        const props = (node as { props?: Record<string, unknown> }).props;
        if (props?.id === 'sw-five-year-care-earnings' && props.onChange)
          return node as { props: Record<string, unknown> };
        const children = props?.children;
        for (const child of Array.isArray(children) ? children : [children]) {
          const found = find(child);
          if (found) return found;
        }
        return undefined;
      })(element);
    };
    const reset = (answers: Draft['timeline']['skilledWorkerFiveYear']) => {
      const draft = careWorker();
      draft.timeline.skilledWorkerFiveYear = answers;
      const dispatch = vi.fn();
      (select(draft, dispatch)!.props.onChange as (event: unknown) => void)({
        target: { value: '' },
      });
      return draftReducer(draft, dispatch.mock.calls[0][0]);
    };
    const cleared = reset({ date: '2028-03-01', careEarnings: true });
    expect(cleared.timeline.skilledWorkerFiveYear).toBeUndefined();
    cleared.simulationDate = '2028-04-01';
    const markup = renderToStaticMarkup(<DateStep form={form(cleared)} />);
    expect(markup).not.toContain(
      'Your earlier answers were for a different date',
    );
    // Another answer still given is kept.
    expect(
      reset({ date: '2028-03-01', refused: false, careEarnings: true }).timeline
        .skilledWorkerFiveYear,
    ).toEqual({ date: '2028-03-01', refused: false });
  });

  // Problem 4: the list question points to the earlier Shortage Occupation
  // List for a CoS from before 2024-04-04.
  test.each(locales)(
    'problem 4: the list question hint names the earlier list (%s)',
    (locale) => {
      const hint = t('episodes.immigrationSalaryListHint', locale);
      expect(hint).toContain('Appendix Shortage Occupation List');
      expect(hint).toContain(cl.values.skilledWorkerPre2024RulesBefore.value);
    },
  );
});

// Codex review of task 221 (review221-1).
describe('review221-1', () => {
  // Problem 3: the care worker's salary of £23,000 on 2027-01-28 is below row
  // A, so the candidate files on 2027-02-01 under the next grant; the
  // questions, the saved answers and the shared answers use that date.
  const moved = () => {
    const draft = base('2027-01-28');
    draft.timeline.episodes = [
      job('2022-02-01', '2027-01-31', 23000, '6135'),
      job('2027-02-01', '2030-01-31', 26500, '6135'),
    ];
    return draft;
  };
  test.each(locales)(
    'problem 3: the answers are asked, saved and shared for the filing date used (%s)',
    (locale) => {
      const markup = renderToStaticMarkup(
        <DateStep form={form(moved(), locale)} />,
      );
      expect(markup).toContain(
        locale === 'en'
          ? 'In the 12 months to the filing date of 2027-02-01'
          : '截至递交日 2027-02-01 的 12 个月里',
      );
      const dispatch = vi.fn();
      const element = SkilledWorkerFiveYearFields({
        form: form(moved(), locale, dispatch),
      });
      const select = (function find(
        node: unknown,
      ): { props: Record<string, unknown> } | undefined {
        if (!node || typeof node !== 'object') return undefined;
        const props = (node as { props?: Record<string, unknown> }).props;
        if (props?.id === 'sw-five-year-care-earnings' && props.onChange)
          return node as { props: Record<string, unknown> };
        const children = props?.children;
        for (const child of Array.isArray(children) ? children : [children]) {
          const found = find(child);
          if (found) return found;
        }
        return undefined;
      })(element);
      (select!.props.onChange as (event: unknown) => void)({
        target: { value: 'yes' },
      });
      expect(dispatch.mock.calls[0][0].patch.skilledWorkerFiveYear).toEqual({
        date: '2027-02-01',
        careEarnings: true,
      });

      const answered = moved();
      answered.timeline.skilledWorkerFiveYear = {
        date: '2027-02-01',
        refused: false,
        careEarnings: true,
      };
      const read = readBacks(answered, locale, [
        'CL-SW-FIVE-YEAR',
        'CL-SW-ONE-OFF',
      ]);
      expect(read).toMatchObject({
        outcome: 'LIKELY_NOT_ELIGIBLE',
        pathwayYears: 5,
      });
      expect(read.rules.map((r) => r?.status)).toEqual(['PASS', 'PASS']);
    },
  );
});

// Codex review of task 221, round 2 (review221-2).
describe('review221-2', () => {
  /** The select `id` in a rendered element tree. */
  const node = (
    element: unknown,
    id: string,
  ): { props: Record<string, unknown> } | undefined => {
    if (!element || typeof element !== 'object') return undefined;
    const props = (element as { props?: Record<string, unknown> }).props;
    if (props?.id === id && props.onChange)
      return element as { props: Record<string, unknown> };
    const children = props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = node(child, id);
      if (found) return found;
    }
    return undefined;
  };

  // Problem 2: answering in order keeps the questions on 2027-02-01, even
  // after a "no" on the earnings moves the filing to the next grant.
  test.each(locales)(
    'problem 2: the date and the answers stay put while answering (%s)',
    (locale) => {
      let draft = base('2027-02-01');
      draft.timeline.episodes = [
        job('2022-02-01', '2027-02-14', 26500, '6135'),
        job('2027-02-15', '2030-02-14', 26500, '6135'),
      ];
      const select = (id: string) =>
        node(SkilledWorkerFiveYearFields({ form: form(draft, locale) }), id);
      // Through the component's own callback and the reducer.
      const answer = (id: string, value: string) => {
        const dispatch = vi.fn();
        const element = SkilledWorkerFiveYearFields({
          form: form(draft, locale, dispatch),
        });
        (node(element, id)!.props.onChange as (event: unknown) => void)({
          target: { value },
        });
        draft = draftReducer(draft, dispatch.mock.calls[0][0]);
      };
      answer('sw-five-year-refused', 'no');
      answer('sw-five-year-care-earnings', 'no');
      expect(draft.timeline.skilledWorkerFiveYear).toEqual({
        date: '2027-02-01',
        refused: false,
        careEarnings: false,
      });
      expect(select('sw-five-year-care-earnings')!.props.value).toBe('no');
      expect(
        renderToStaticMarkup(<DateStep form={form(draft, locale)} />),
      ).toContain('2027-02-01');
      answer('sw-five-year-care-earnings', 'yes');
      expect(draft.timeline.skilledWorkerFiveYear).toEqual({
        date: '2027-02-01',
        refused: false,
        careEarnings: true,
      });
      const read = readBacks(draft, locale, ['CL-SW-FIVE-YEAR']);
      expect(read).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        pathwayYears: 5,
      });
    },
  );
});

// Codex review of task 221, round 3 (review221-3).
describe('review221-3', () => {
  const node = (
    element: unknown,
    id: string,
  ): { props: Record<string, unknown> } | undefined => {
    if (Array.isArray(element))
      return element.map((child) => node(child, id)).find(Boolean);
    if (!element || typeof element !== 'object') return undefined;
    const props = (element as { props?: Record<string, unknown> }).props;
    if (props?.id === id && props.onChange)
      return element as { props: Record<string, unknown> };
    const children = props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = node(child, id);
      if (found) return found;
    }
    return undefined;
  };

  // Problem 1: after a "no" on the earnings for 2027-02-01, the engine checks
  // 2027-02-15; its earnings are asked as a later filing and kept apart.
  test.each(locales)(
    'problem 1: the later filing the engine checks is asked (%s)',
    (locale) => {
      let draft = base('2027-02-01');
      draft.timeline.episodes = [
        job('2022-02-01', '2027-02-14', 26500, '6135'),
        job('2027-02-15', '2030-02-14', 26500, '6135'),
      ];
      const render = (dispatch = vi.fn()) =>
        SkilledWorkerFiveYearFields({ form: form(draft, locale, dispatch) });
      const answer = (id: string, value: string) => {
        const dispatch = vi.fn();
        (
          node(render(dispatch), id)!.props.onChange as (event: unknown) => void
        )({ target: { value } });
        draft = draftReducer(draft, dispatch.mock.calls[0][0]);
      };
      const later = 'sw-five-year-later-0-care-earnings';
      answer('sw-five-year-refused', 'no');
      expect(node(render(), later)).toBeUndefined();
      answer('sw-five-year-care-earnings', 'no');
      expect(node(render(), later)).toBeDefined();
      expect(renderToStaticMarkup(<>{render()}</>)).toContain('2027-02-15');
      answer(later, 'yes');
      expect(draft.timeline.skilledWorkerFiveYear).toEqual({
        date: '2027-02-01',
        refused: false,
        careEarnings: false,
        filings: [{ date: '2027-02-15', careEarnings: true }],
      });
      expect(node(render(), 'sw-five-year-care-earnings')!.props.value).toBe(
        'no',
      );
      const read = readBacks(draft, locale, ['CL-SW-FIVE-YEAR']);
      expect(read).toMatchObject({
        pathwayYears: 5,
        rules: [{ id: 'CL-SW-FIVE-YEAR', status: 'PASS' }],
      });
    },
  );

  // Problem 1: on 2027-01-26, before the reform date, the engine checks row
  // A on 2027-02-01, so the earnings question is asked for that date.
  test.each(locales)(
    'problem 1: a candidate after the reform date is asked (%s)',
    (locale) => {
      const draft = base('2027-01-26');
      draft.timeline.episodes = [
        job('2022-01-15', '2027-01-31', 23000, '6135'),
        job('2027-02-01', '2030-01-31', 29000, '6135'),
      ];
      const markup = renderToStaticMarkup(
        <>{SkilledWorkerFiveYearFields({ form: form(draft, locale) })}</>,
      );
      expect(markup).toContain('id="sw-five-year-care-earnings"');
      expect(markup).toContain('2027-02-01');
      expect(markup).not.toContain('id="sw-five-year-refused"');
    },
  );
});

// Codex review of task 221, round 4 (review221-4).
describe('review221-4', () => {
  const node = (
    element: unknown,
    id: string,
  ): { props: Record<string, unknown> } | undefined => {
    if (Array.isArray(element))
      return element.map((child) => node(child, id)).find(Boolean);
    if (!element || typeof element !== 'object') return undefined;
    const props = (element as { props?: Record<string, unknown> }).props;
    if (props?.id === id && props.onChange)
      return element as { props: Record<string, unknown> };
    const children = props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = node(child, id);
      if (found) return found;
    }
    return undefined;
  };

  // Problem: answers for 2028-12-04, after the last recorded grant, reach
  // the result page and both links as the questionnaire took them.
  test.each(locales)(
    'problem: answers for a filing after the last grant are kept (%s)',
    (locale) => {
      let draft = base('2027-06-01');
      draft.timeline.episodes = [
        job('2022-01-01', '2023-12-31', 26000),
        job('2024-01-01', '2027-12-31', 26000, '6135'),
      ];
      const answer = (id: string, value: string) => {
        const dispatch = vi.fn();
        const element = SkilledWorkerFiveYearFields({
          form: form(draft, locale, dispatch),
        });
        (node(element, id)!.props.onChange as (event: unknown) => void)({
          target: { value },
        });
        draft = draftReducer(draft, dispatch.mock.calls[0][0]);
      };
      answer('sw-five-year-refused', 'no');
      answer('sw-five-year-care-earnings', 'yes');
      expect(draft.timeline.skilledWorkerFiveYear).toEqual({
        date: '2028-12-04',
        refused: false,
        careEarnings: true,
      });
      const read = readBacks(draft, locale, ['CL-SW-FIVE-YEAR']);
      expect(read).toMatchObject({
        pathwayYears: 5,
        rules: [{ id: 'CL-SW-FIVE-YEAR', status: 'PASS' }],
      });
    },
  );

  // Risk 1: moving the simulation date to the later filing already answered
  // keeps its answers on the result page and both links.
  test.each(locales)(
    'risk 1: a later filing answered before stays answered (%s)',
    (locale) => {
      const draft = base('2027-02-15');
      draft.timeline.episodes = [
        job('2022-02-01', '2027-02-14', 26500, '6135'),
        job('2027-02-15', '2030-02-14', 26500, '6135'),
      ];
      draft.timeline.skilledWorkerFiveYear = {
        date: '2027-02-01',
        refused: false,
        careEarnings: false,
        filings: [{ date: '2027-02-15', careEarnings: true }],
      };
      const element = SkilledWorkerFiveYearFields({
        form: form(draft, locale),
      });
      expect(node(element, 'sw-five-year-refused')!.props.value).toBe('no');
      expect(node(element, 'sw-five-year-care-earnings')!.props.value).toBe(
        'yes',
      );
      const read = readBacks(draft, locale, [
        'CL-SW-FIVE-YEAR',
        'CL-SW-ONE-OFF',
      ]);
      expect(read).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        rules: [
          { id: 'CL-SW-FIVE-YEAR', status: 'PASS' },
          { id: 'CL-SW-ONE-OFF', status: 'PASS' },
        ],
      });
    },
  );

  // Suggestion: the list link follows the CoS date, HC 590's text for a CoS
  // from 2024-04-04, from task 225 to 2025-07-21 (HC 217 only renamed two
  // entries, noted from 2024-10-08: review225-1 suggestion 2), SRC-019
  // otherwise.
  test.each(locales)(
    'suggestion: the list link follows the CoS date (%s)',
    (locale) => {
      const markup = (cos?: string) => {
        const draft = base('2026-06-01');
        draft.timeline.episodes = [
          {
            ...job('2024-07-01', '2027-06-30', 40000, '2112'),
            ...(cos && { sponsorshipCertificateDate: cos }),
          },
        ];
        return renderToStaticMarkup(
          <EpisodesStep form={form(draft, locale)} />,
        );
      };
      const hc590 = `${sourceUrls['SRC-060']}#insertion-of-appendix-immigration-salary-list`;
      const plain = t('episodes.immigrationSalaryListHc590Link', locale);
      const noted = t('episodes.immigrationSalaryListHc217Link', locale);
      expect(plain).not.toContain('HC 217');
      expect(noted).toContain(
        locale === 'en'
          ? 'from 2024-10-08 HC 217 only renamed two occupations'
          : 'HC 217 自 2024-10-08 起只改了两条职业名称',
      );
      for (const [cos, text] of [
        ['2024-04-04', plain],
        ['2024-06-01', plain],
        ['2024-10-07', plain],
        ['2024-10-08', noted],
        ['2025-01-05', noted],
        ['2025-07-21', noted],
      ]) {
        expect(markup(cos)).toContain(`href="${hc590}"`);
        expect(markup(cos)).toContain(text);
        expect(markup(cos)).not.toContain(text === plain ? noted : plain);
      }
      for (const cos of [
        undefined,
        '2024-03-01',
        '2024-04-03',
        '2025-07-22',
        '2025-08-01',
      ]) {
        expect(markup(cos)).toContain(`href="${sourceUrls['SRC-019']}"`);
        expect(markup(cos)).not.toContain(hc590);
      }
    },
  );
});

// Codex review of task 221, round 5 (review221-5).
describe('review221-5', () => {
  const node = (
    element: unknown,
    id: string,
  ): { props: Record<string, unknown> } | undefined => {
    if (Array.isArray(element))
      return element.map((child) => node(child, id)).find(Boolean);
    if (!element || typeof element !== 'object') return undefined;
    const props = (element as { props?: Record<string, unknown> }).props;
    if (props?.id === id && props.onChange)
      return element as { props: Record<string, unknown> };
    const children = props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = node(child, id);
      if (found) return found;
    }
    return undefined;
  };

  // Problem: the SW 21.2(a) answer the questionnaire takes also decides the
  // reform column, on the result page and both links.
  test.each(locales)(
    'problem: the reform column reads the SW 21.2(a) answer (%s)',
    (locale) => {
      for (const [value, status] of [
        ['yes', 'PASS'],
        ['no', 'FAIL'],
      ] as const) {
        let draft = base('2030-06-01');
        draft.timeline.episodes = [
          {
            ...job('2025-06-01', '2028-05-31', 26000, '6135'),
            sponsorshipCertificateDate: '2025-04-01',
          },
          {
            ...job('2028-06-01', '2031-05-31', 26000, '6135'),
            sponsorshipCertificateDate: '2028-05-01',
          },
        ];
        const answer = (id: string, choice: string) => {
          const dispatch = vi.fn();
          const element = SkilledWorkerFiveYearFields({
            form: form(draft, locale, dispatch),
          });
          (node(element, id)!.props.onChange as (event: unknown) => void)({
            target: { value: choice },
          });
          draft = draftReducer(draft, dispatch.mock.calls[0][0]);
        };
        answer('sw-five-year-refused', 'no');
        answer('sw-five-year-care-earnings', 'yes');
        answer('sw-five-year-applied-before', value);
        readBacks(draft, locale, ['CL-SW-FIVE-YEAR']);
        const encoded = encodeDraft(draft);
        // readBacks keeps the stored local draft.
        for (const answers of [
          draft,
          draftStorage().draft!,
          ...['s', 'draft'].map(
            (key) => linkedResultDraft(ukModule, `#${key}=${encoded}`)!.draft!,
          ),
        ])
          expect(
            runSimulation(activeUkAnswers(answers), locale).byRuleSet[
              'earned-settlement-2026-11'
            ]!.rules.find((r) => r.id === 'ES-TRANSITIONAL-CARE-WORKER')
              ?.status,
          ).toBe(status);
      }
    },
  );

  // Risk 1: on 2027-02-15, a later filing of the answers given on
  // 2027-02-01, editing the refusal and the earnings there keeps the
  // 2027-02-01 answers, which count again once that date is chosen back.
  test.each(locales)(
    'risk 1: editing on a later filing keeps the first date (%s)',
    (locale) => {
      let draft = base('2027-02-15');
      draft.timeline.episodes = [
        job('2022-02-01', '2027-02-14', 26500, '6135'),
        job('2027-02-15', '2030-02-14', 26500, '6135'),
      ];
      draft.timeline.skilledWorkerFiveYear = {
        date: '2027-02-01',
        refused: false,
        careEarnings: false,
        filings: [{ date: '2027-02-15', careEarnings: true }],
      };
      const answer = (id: string, choice: string) => {
        const dispatch = vi.fn();
        const element = SkilledWorkerFiveYearFields({
          form: form(draft, locale, dispatch),
        });
        (node(element, id)!.props.onChange as (event: unknown) => void)({
          target: { value: choice },
        });
        draft = draftReducer(draft, dispatch.mock.calls[0][0]);
      };
      answer('sw-five-year-refused', 'yes');
      answer('sw-five-year-refused', 'no');
      answer('sw-five-year-care-earnings', 'no');
      answer('sw-five-year-care-earnings', 'yes');
      expect(draft.timeline.skilledWorkerFiveYear).toEqual({
        date: '2027-02-01',
        refused: false,
        careEarnings: false,
        filings: [{ date: '2027-02-15', careEarnings: true }],
      });
      draft = draftReducer(draft, { type: 'date', date: '2027-02-01' });
      const read = readBacks(draft, locale, [
        'CL-SW-FIVE-YEAR',
        'CL-SW-ONE-OFF',
      ]);
      expect(read).toMatchObject({
        pathwayYears: 5,
        rules: [
          { id: 'CL-SW-FIVE-YEAR', status: 'PASS' },
          { id: 'CL-SW-ONE-OFF', status: 'PASS' },
        ],
      });
    },
  );
});

// Codex review of task 221, round 6 (review221-6).
describe('review221-6', () => {
  const node = (
    element: unknown,
    id: string,
  ): { props: Record<string, unknown> } | undefined => {
    if (Array.isArray(element))
      return element.map((child) => node(child, id)).find(Boolean);
    if (!element || typeof element !== 'object') return undefined;
    const props = (element as { props?: Record<string, unknown> }).props;
    if (props?.id === id && props.onChange)
      return element as { props: Record<string, unknown> };
    const children = props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = node(child, id);
      if (found) return found;
    }
    return undefined;
  };
  const answerOn = (
    draft: Draft,
    locale: Locale,
    id: string,
    value: string,
  ) => {
    const dispatch = vi.fn();
    const element = SkilledWorkerFiveYearFields({
      form: form(draft, locale, dispatch),
    });
    (node(element, id)!.props.onChange as (event: unknown) => void)({
      target: { value },
    });
    return draftReducer(draft, dispatch.mock.calls[0][0]);
  };

  // Problem: on the last grant's expiry day the SW 21.2(a) answer reaches the
  // reform column, on the result page and both links.
  test.each(locales)(
    'problem: the answer counts on the last grant’s expiry day (%s)',
    (locale) => {
      for (const [value, status] of [
        ['yes', 'PASS'],
        ['no', 'FAIL'],
      ] as const) {
        let draft = base('2030-06-01');
        draft.timeline.episodes = [
          {
            ...job('2025-06-01', '2028-05-31', 26000, '6135'),
            sponsorshipCertificateDate: '2025-04-01',
          },
          {
            ...job('2028-06-01', '2030-06-01', 26000, '6135'),
            sponsorshipCertificateDate: '2028-05-01',
          },
        ];
        draft = answerOn(draft, locale, 'sw-five-year-refused', 'no');
        draft = answerOn(draft, locale, 'sw-five-year-care-earnings', 'yes');
        draft = answerOn(draft, locale, 'sw-five-year-applied-before', value);
        readBacks(draft, locale, ['CL-SW-FIVE-YEAR']);
        const encoded = encodeDraft(draft);
        for (const answers of [
          draft,
          draftStorage().draft!,
          ...['s', 'draft'].map(
            (key) => linkedResultDraft(ukModule, `#${key}=${encoded}`)!.draft!,
          ),
        ])
          expect(
            runSimulation(activeUkAnswers(answers), locale).byRuleSet[
              'earned-settlement-2026-11'
            ]!.rules.find((r) => r.id === 'ES-TRANSITIONAL-CARE-WORKER')
              ?.status,
          ).toBe(status);
      }
    },
  );

  // Risk: answered on 2027-02-01 with the earnings "no", the questionnaire
  // asks next for 2027-02-15; moving the simulation date there and
  // answering it for the first time adds that filing's answer and keeps the
  // 2027-02-01 answers, which count again once that date is chosen back.
  test.each(locales)(
    'risk: a first answer on a later filing keeps the first date (%s)',
    (locale) => {
      let draft = base('2027-02-01');
      draft.timeline.episodes = [
        job('2022-02-01', '2027-02-14', 26500, '6135'),
        job('2027-02-15', '2030-02-14', 26500, '6135'),
      ];
      draft = answerOn(draft, locale, 'sw-five-year-refused', 'no');
      draft = answerOn(draft, locale, 'sw-five-year-care-earnings', 'no');
      draft = draftReducer(draft, { type: 'date', date: '2027-02-15' });
      draft = answerOn(draft, locale, 'sw-five-year-care-earnings', 'yes');
      expect(draft.timeline.skilledWorkerFiveYear).toEqual({
        date: '2027-02-01',
        refused: false,
        careEarnings: false,
        filings: [{ date: '2027-02-15', careEarnings: true }],
      });
      const at15 = readBacks(draft, locale, [
        'CL-SW-FIVE-YEAR',
        'CL-SW-ONE-OFF',
      ]);
      expect(at15).toMatchObject({
        outcome: 'LIKELY_ELIGIBLE',
        rules: [
          { id: 'CL-SW-FIVE-YEAR', status: 'PASS' },
          { id: 'CL-SW-ONE-OFF', status: 'PASS' },
        ],
      });
      draft = draftReducer(draft, { type: 'date', date: '2027-02-01' });
      const read = readBacks(draft, locale, [
        'CL-SW-FIVE-YEAR',
        'CL-SW-ONE-OFF',
      ]);
      expect(read).toMatchObject({
        pathwayYears: 5,
        rules: [
          { id: 'CL-SW-FIVE-YEAR', status: 'PASS' },
          { id: 'CL-SW-ONE-OFF', status: 'PASS' },
        ],
      });
    },
  );

  // Coordinator's follow-up: before any answer on 2027-02-15, the refusal
  // answered on 2027-02-01 shows there and counts, alike on the result page
  // and both links.
  test.each(locales)(
    'follow-up: the shared refusal shows on a later filing not yet answered (%s)',
    (locale) => {
      let draft = base('2027-02-01');
      draft.timeline.episodes = [
        job('2022-02-01', '2027-02-14', 26500, '6135'),
        job('2027-02-15', '2030-02-14', 26500, '6135'),
      ];
      draft = answerOn(draft, locale, 'sw-five-year-refused', 'no');
      draft = answerOn(draft, locale, 'sw-five-year-care-earnings', 'no');
      draft = draftReducer(draft, { type: 'date', date: '2027-02-15' });
      const element = SkilledWorkerFiveYearFields({
        form: form(draft, locale),
      });
      expect(node(element, 'sw-five-year-refused')!.props.value).toBe('no');
      expect(node(element, 'sw-five-year-care-earnings')!.props.value).toBe('');
      expect(readBacks(draft, locale, ['CL-SW-ONE-OFF'])).toMatchObject({
        rules: [{ id: 'CL-SW-ONE-OFF', status: 'PASS' }],
      });
    },
  );
});

// Codex review of task 221, round 7 (review221-7).
describe('review221-7', () => {
  const node = (
    element: unknown,
    id: string,
  ): { props: Record<string, unknown> } | undefined => {
    if (Array.isArray(element))
      return element.map((child) => node(child, id)).find(Boolean);
    if (!element || typeof element !== 'object') return undefined;
    const props = (element as { props?: Record<string, unknown> }).props;
    if (props?.id === id && props.onChange)
      return element as { props: Record<string, unknown> };
    const children = props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = node(child, id);
      if (found) return found;
    }
    return undefined;
  };
  const value = (answer?: boolean) =>
    answer === undefined ? '' : answer ? 'yes' : 'no';
  const MONTHS = cl.values.skilledWorkerCareEarningsMonths.value;

  // Three care worker grants: after a "no" on the earnings for a filing, the
  // engine checks the next grant's start.
  const [D1, D2, D3] = ['2027-02-01', '2027-02-15', '2027-02-20'];
  const next: Record<string, string> = { [D1]: D2, [D2]: D3 };
  const start = () => {
    const draft = base(D1);
    draft.timeline.episodes = [
      job('2022-02-01', '2027-02-14', 26500, '6135'),
      job('2027-02-15', '2027-02-19', 26500, '6135'),
      job('2027-02-20', '2030-02-19', 26500, '6135'),
    ];
    return draft;
  };
  type Model = { refused?: boolean; earnings: Record<string, boolean> };

  /** Invariants (a)–(c) for the answers given so far (`model`). */
  const check = (draft: Draft, locale: Locale, model: Model) => {
    // The filings the engine checks from the simulation date, in order.
    const chain = [draft.simulationDate];
    while (model.earnings[chain.at(-1)!] === false && next[chain.at(-1)!])
      chain.push(next[chain.at(-1)!]);
    const element = SkilledWorkerFiveYearFields({ form: form(draft, locale) });
    const markup = renderToStaticMarkup(<>{element}</>);
    // (a) The refusal shows its one stored answer.
    expect(node(element, 'sw-five-year-refused')!.props.value).toBe(
      value(model.refused),
    );
    // (b) Exactly the earnings questions of those filings, in order, each
    // with the answer for its own date.
    chain.forEach((date, index) => {
      const id = index
        ? `sw-five-year-later-${index - 1}-care-earnings`
        : 'sw-five-year-care-earnings';
      expect(node(element, id)!.props.value).toBe(value(model.earnings[date]));
      if (index)
        expect(markup).toContain(
          t('swFiveYear.laterDate', locale).replace('{date}', date),
        );
    });
    expect(
      node(element, `sw-five-year-later-${chain.length - 1}-care-earnings`),
    ).toBeUndefined();
    // (c) The answers are stored per filing date.
    const stored = draft.timeline.skilledWorkerFiveYear;
    expect(stored?.refused).toBe(model.refused);
    expect(
      Object.fromEntries(
        (stored ? [stored, ...(stored.filings ?? [])] : []).flatMap((entry) =>
          entry.careEarnings === undefined
            ? []
            : [[entry.date, entry.careEarnings]],
        ),
      ),
    ).toEqual(model.earnings);
    // (a)–(c) The result page, the local draft, #s and #draft read them
    // alike: the same refusal on every date, and the earnings of the last
    // filing checked, or of the first once none can be used.
    const read = readBacks(draft, locale, ['CL-SW-FIVE-YEAR', 'CL-SW-ONE-OFF']);
    expect(read.rules[1]?.status).toBe(
      model.refused === undefined ? 'UNKNOWN' : model.refused ? 'FAIL' : 'PASS',
    );
    const assessed =
      model.refused || model.earnings[chain.at(-1)!] === false
        ? chain[0]
        : chain.at(-1)!;
    expect(read.rules[0]?.explanation).toContain(
      locale === 'en'
        ? `${MONTHS} months to ${assessed}`
        : `截至 ${assessed} 的 ${MONTHS} 个月内`,
    );
  };

  type Step =
    { date: string } | { refused: boolean } | { earnings: boolean; on: string };
  const walk = (locale: Locale, steps: Step[]) => {
    let draft = start();
    const model: Model = { earnings: {} };
    check(draft, locale, model);
    for (const step of steps) {
      if ('date' in step)
        draft = draftReducer(draft, { type: 'date', date: step.date });
      else {
        const dispatch = vi.fn();
        const element = SkilledWorkerFiveYearFields({
          form: form(draft, locale, dispatch),
        });
        let id = 'sw-five-year-refused';
        if ('earnings' in step) {
          // The question for that filing date in the current chain.
          const dates = [draft.simulationDate];
          while (model.earnings[dates.at(-1)!] === false && next[dates.at(-1)!])
            dates.push(next[dates.at(-1)!]);
          const index = dates.indexOf(step.on);
          expect(index).toBeGreaterThanOrEqual(0);
          id = index
            ? `sw-five-year-later-${index - 1}-care-earnings`
            : 'sw-five-year-care-earnings';
          model.earnings[step.on] = step.earnings;
        } else model.refused = step.refused;
        const answer = 'earnings' in step ? step.earnings : step.refused;
        (node(element, id)!.props.onChange as (event: unknown) => void)({
          target: { value: value(answer) },
        });
        draft = draftReducer(draft, dispatch.mock.calls[0][0]);
      }
      check(draft, locale, model);
    }
  };

  // Risk 1, then risk 2: a refusal first answered on a later filing date
  // counts at once; the earnings "no" there asks for the third date.
  test.each(locales)('risks 1 and 2: refusal first (%s)', (locale) =>
    walk(locale, [
      { refused: false },
      { earnings: false, on: D1 },
      { date: D2 },
      { refused: true },
      { date: D1 },
      { date: D2 },
      { refused: false },
      { earnings: false, on: D2 },
      { earnings: true, on: D3 },
      { date: D3 },
      { date: D1 },
    ]),
  );

  // Risk 2, then risk 1: the earnings first, every date answered "no", the
  // refusal answered on the last date and changed on the first.
  test.each(locales)('risks 2 and 1: earnings first (%s)', (locale) =>
    walk(locale, [
      { earnings: false, on: D1 },
      { date: D2 },
      { earnings: false, on: D2 },
      { earnings: false, on: D3 },
      { date: D3 },
      { refused: true },
      { date: D1 },
      { refused: false },
      { earnings: true, on: D3 },
      { date: D2 },
    ]),
  );
});

// Review of task 221, round 8 (review221-8, Gemini 4 Neon via agy).
describe('review221-8', () => {
  const node = (
    element: unknown,
    id: string,
  ): { props: Record<string, unknown> } | undefined => {
    if (Array.isArray(element))
      return element.map((child) => node(child, id)).find(Boolean);
    if (!element || typeof element !== 'object') return undefined;
    const props = (element as { props?: Record<string, unknown> }).props;
    if (props?.id === id && props.onChange)
      return element as { props: Record<string, unknown> };
    const children = props?.children;
    for (const child of Array.isArray(children) ? children : [children]) {
      const found = node(child, id);
      if (found) return found;
    }
    return undefined;
  };
  const answerOn = (
    draft: Draft,
    locale: Locale,
    id: string,
    value: string,
  ) => {
    const dispatch = vi.fn();
    const element = SkilledWorkerFiveYearFields({
      form: form(draft, locale, dispatch),
    });
    (node(element, id)!.props.onChange as (event: unknown) => void)({
      target: { value },
    });
    return draftReducer(draft, dispatch.mock.calls[0][0]);
  };
  const MONTHS = cl.values.skilledWorkerCareEarningsMonths.value;
  const earnings = (locale: Locale, date: string) =>
    locale === 'en'
      ? `${MONTHS} months to ${date}`
      : `截至 ${date} 的 ${MONTHS} 个月内`;

  // Problem: the earnings answered for the earliest filing (2028-02-02) are
  // not asked on 2027-06-01, before the 5 years are complete, and are not
  // read there; they stay in the local draft and both links and count again
  // once 2028-02-02 is chosen back.
  test.each(locales)(
    'problem: answers for a projected filing count from its date (%s)',
    (locale) => {
      let draft = base('2028-02-02');
      draft.timeline.episodes = [
        job('2023-03-01', '2029-02-28', 28000, '6135'),
      ];
      draft = answerOn(draft, locale, 'sw-five-year-refused', 'no');
      draft = answerOn(draft, locale, 'sw-five-year-care-earnings', 'no');
      expect(readBacks(draft, locale, ['CL-SW-FIVE-YEAR'])).toMatchObject({
        pathwayYears: 10,
        rules: [{ status: 'FAIL' }],
      });
      draft = draftReducer(draft, { type: 'date', date: '2027-06-01' });
      const element = SkilledWorkerFiveYearFields({
        form: form(draft, locale),
      });
      expect(node(element, 'sw-five-year-refused')!.props.value).toBe('no');
      expect(node(element, 'sw-five-year-care-earnings')).toBeUndefined();
      const projected = readBacks(draft, locale, ['CL-SW-FIVE-YEAR']);
      expect(projected).toMatchObject({
        pathwayYears: 5,
        rules: [{ status: 'UNKNOWN' }],
      });
      expect(projected.rules[0]?.explanation).toContain(
        earnings(locale, '2028-02-02'),
      );
      draft = draftReducer(draft, { type: 'date', date: '2028-02-02' });
      expect(
        node(
          SkilledWorkerFiveYearFields({ form: form(draft, locale) }),
          'sw-five-year-care-earnings',
        )!.props.value,
      ).toBe('no');
      expect(readBacks(draft, locale, ['CL-SW-FIVE-YEAR'])).toMatchObject({
        pathwayYears: 10,
        rules: [{ status: 'FAIL' }],
      });
    },
  );
  // Risk 2: the earnings "no" on 2027-05-20 moves the filing to 2027-06-02,
  // after the last recorded grant (renewal assumed). Its answer stays in
  // both links made on another, unanswered date and counts again once
  // 2027-05-20 is chosen back.
  test.each(locales)(
    'risk 2: answers for a filing after the last grant stay in the links (%s)',
    (locale) => {
      let draft = base('2027-05-20');
      draft.timeline.episodes = [
        job('2022-05-20', '2027-06-01', 26500, '6135'),
      ];
      draft = answerOn(draft, locale, 'sw-five-year-refused', 'no');
      draft = answerOn(draft, locale, 'sw-five-year-care-earnings', 'no');
      draft = answerOn(
        draft,
        locale,
        'sw-five-year-later-0-care-earnings',
        'yes',
      );
      const stored = {
        date: '2027-05-20',
        refused: false,
        careEarnings: false,
        filings: [{ date: '2027-06-02', careEarnings: true }],
      };
      expect(draft.timeline.skilledWorkerFiveYear).toEqual(stored);
      const filed = {
        pathwayYears: 5,
        rules: [{ id: 'CL-SW-FIVE-YEAR', status: 'PASS' }],
      };
      expect(readBacks(draft, locale, ['CL-SW-FIVE-YEAR'])).toMatchObject(
        filed,
      );
      draft = draftReducer(draft, { type: 'date', date: '2027-05-21' });
      // readBacks checks that both links keep every answer.
      expect(readBacks(draft, locale, ['CL-SW-FIVE-YEAR'])).toMatchObject({
        rules: [{ id: 'CL-SW-FIVE-YEAR', status: 'UNKNOWN' }],
      });
      const encoded = encodeDraft(draft);
      for (const key of ['s', 'draft']) {
        const linked = linkedResultDraft(
          ukModule,
          `#${key}=${encoded}`,
        )!.draft!;
        expect(linked.timeline.skilledWorkerFiveYear).toEqual(stored);
        const back = draftReducer(linked, { type: 'date', date: '2027-05-20' });
        const column = runSimulation(activeUkAnswers(back), locale).byRuleSet[
          CL
        ]!;
        expect(column).toMatchObject({
          pathwayYears: 5,
          earliestDate: '2027-06-02',
        });
        expect(
          column.rules.find((rule) => rule.id === 'CL-SW-FIVE-YEAR')?.status,
        ).toBe('PASS');
      }
    },
  );
  // Suggestion: where only the refusal, one answer for every date, is
  // asked, no prompt says the answers were for another date.
  test.each(locales)(
    'suggestion: no other-date prompt over the refusal alone (%s)',
    (locale) => {
      const draft = base('2027-06-01');
      draft.timeline.episodes = [
        job('2023-03-01', '2029-02-28', 28000, '6135'),
      ];
      draft.timeline.skilledWorkerFiveYear = {
        date: '2028-02-02',
        refused: false,
        careEarnings: false,
      };
      const markup = (date: string) => {
        const moved = draftReducer(draft, { type: 'date', date });
        return renderToStaticMarkup(
          <>{SkilledWorkerFiveYearFields({ form: form(moved, locale) })}</>,
        );
      };
      const review = t('swSettlement.reviewDate', locale).split('{date}')[0];
      expect(markup('2027-06-01')).not.toContain(review);
      expect(markup('2027-06-01')).toContain(
        t('swSettlement.filingDate', locale).replace('{date}', '2027-06-01'),
      );
      // A date asking for its own earnings still says so.
      expect(markup('2028-03-01')).toContain(review);
    },
  );
});
