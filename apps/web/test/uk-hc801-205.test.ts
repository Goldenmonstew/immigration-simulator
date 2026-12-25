import { afterEach, expect, test, vi } from 'vitest';
import type { ImmigrationEpisode, Locale } from '@uk-immigration/engine';
import { esP31IndividualDYoungAdultDependant as individualD } from '../../../packages/policy-data/fixtures/es-p31-individual-d-young-adult-dependant';
import { esP31IndividualEDependantAt25 as individualE } from '../../../packages/policy-data/fixtures/es-p31-individual-e-dependant-at-25';
import { readPageResult } from '../lib/page-result';
import { activeUkAnswers, createDraft } from '../lib/questionnaire';
import type { Draft } from '../lib/questionnaire';
import { linkedResultDraft } from '../lib/share';
import { ukModule } from '../lib/uk-module';
import { draftStorage, encodeDraft, runSimulation } from './uk-scenarios';

// Task 205: the government response to the Home Affairs Committee (SRC-813)
// changes three Earned Settlement results. Each is read back from the local
// draft and from `#s` and `#draft` links in both languages.

afterEach(() => vi.unstubAllGlobals());

const ES = 'earned-settlement-2026-11';
const locales = ['en', 'zh-CN'] as const;

function base(simulationDate: string): Draft {
  const draft = createDraft();
  draft.simulationDate = simulationDate;
  draft.completed = true;
  draft.screening = { criminality: 'no', breach: 'no', debt: 'no' };
  draft.timeline.nationality = 'IND';
  draft.timeline.english = { cefrLevel: 'B2' };
  draft.timeline.lifeInTheUk = { passed: true };
  return draft;
}

const job = (
  validFrom: string,
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route: 'SKILLED_WORKER',
  role: 'MAIN',
  validFrom,
  validTo: '2029-12-31',
  socCode: '6131',
  salary: 26000,
  ...extra,
});

function nursingAuxiliary(episodes: ImmigrationEpisode[]): Draft {
  const draft = base('2029-03-01');
  draft.timeline.dateOfBirth = '1990-01-15';
  draft.timeline.episodes = episodes;
  return draft;
}

/** The rule as assessed from a local draft, a `#s` link and a `#draft` link. */
function readBacks(draft: Draft, id: string, locale: Locale) {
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
  const rules = [draft, local, ...linked].map((answers) =>
    runSimulation(activeUkAnswers(answers), locale).byRuleSet[ES]!.rules.find(
      (rule) => rule.id === id,
    )!,
  );
  for (const rule of rules.slice(1)) expect(rule).toEqual(rules[0]);
  const page = JSON.stringify(readPageResult(ukModule, locale, encoded).result);
  return { rule: rules[0], page };
}

test.each(locales)(
  'health and education transitional: arrived before the cut-off, joined the job after it (%s)',
  (locale) => {
    const draft = nursingAuxiliary([
      job('2023-09-01', {
        route: 'STUDENT',
        socCode: undefined,
        salary: undefined,
        validTo: '2025-05-31',
      }),
      job('2025-06-01'),
    ]);
    const { rule, page } = readBacks(
      draft,
      'ES-TRANSITIONAL-HEALTH-EDUCATION',
      locale,
    );
    // Review215-1 (decision 4): HC 791 SW 21.2(a) settles the p44 / SRC-813
    // conflict by the application date (PD-039, PD-650 closed). The switch
    // application's date is unknown, so the result stays UNKNOWN, now citing
    // SRC-814 instead of the two documents.
    expect(rule.status).toBe('UNKNOWN');
    expect(rule.pendingDetails).toBeUndefined();
    expect(rule.sources).toContainEqual({
      srcId: 'SRC-814',
      locator: 'APP SW11, SW 21.2, p16',
    });
    const text =
      locale === 'en'
        ? 'HC 791 SW 21.2(a) turns on an application made before the cut-off'
        : 'HC 791 的 SW 21.2(a) 以截止前递交的申请为准';
    expect(rule.explanation).toContain(text);
    expect(page).toContain(text);
  },
);

test.each(locales)(
  'health and education transitional: the job began before the cut-off (%s)',
  (locale) => {
    const { rule, page } = readBacks(
      nursingAuxiliary([job('2024-03-01')]),
      'ES-TRANSITIONAL-HEALTH-EDUCATION',
      locale,
    );
    expect(rule.status).toBe('PASS');
    expect(rule.sources).toContainEqual({
      srcId: 'SRC-813',
      locator: 'Appendix 4, Recommendation 4 Response, p13',
    });
    const text =
      locale === 'en'
        ? 'the government response to Recommendation 4 of the Home Affairs Committee report (HC 801) states that this group must meet the strengthened minimum requirements'
        : '政府对内政委员会报告 Recommendation 4 的回应（HC 801）写明这一群体须满足 Earned Settlement 普遍适用的强化最低要求';
    expect(rule.assumptions?.join('')).toContain(text);
    expect(page).toContain(text);
  },
);

test.each(locales)(
  'a child dependant aged 25 when the family becomes eligible (%s)',
  (locale) => {
    // SRC-001 p31 Individual E: the family completes a 10-year pathway when
    // the child is 30.
    const draft: Draft = {
      ...base(individualE.request.simulationDate),
      ...structuredClone(individualE.request),
    };
    draft.principalScreening = { ...draft.screening };
    draft.principalCompleted = true;
    const { rule, page } = readBacks(draft, 'ES-DEPENDANT-PATHWAY', locale);
    expect(rule.status).toBe('FAIL');
    expect(rule.sources).toContainEqual({
      srcId: 'SRC-813',
      locator: 'Appendix 4, Recommendation 8 Response, p16',
    });
    const text =
      locale === 'en'
        ? 'appropriate safeguards where circumstances make this unreasonable, including for disabled young adults'
        : '对情况使这一要求不合理者（包括残障青年）有适当保障';
    expect(rule.assumptions?.join('')).toContain(text);
    expect(page).toContain(text);
  },
);

// Review205-1 risk 3: 24 when the family first became eligible (2026-04-06)
// but 25 on the application date, with the family not yet settled (PD-060;
// SRC-813 Recommendation 8 Response, p16).
test.each(locales)(
  'review205-1: a child dependant who turned 25 after the family became eligible (%s)',
  (locale) => {
    const draft: Draft = {
      ...base('2027-04-01'),
      ...structuredClone(individualD.request),
      simulationDate: '2027-04-01',
    };
    draft.timeline.dateOfBirth = '2001-05-01';
    draft.principalScreening = { ...draft.screening };
    draft.principalCompleted = true;
    const { rule, page } = readBacks(draft, 'ES-DEPENDANT-PATHWAY', locale);
    expect(rule.status).toBe('UNKNOWN');
    expect(rule.pendingDetails).toEqual(['PD-060']);
    expect(rule.sources).toContainEqual({
      srcId: 'SRC-813',
      locator: 'Appendix 4, Recommendation 8 Response, p16',
    });
    const text =
      locale === 'en'
        ? 'Aged 24 when the family becomes eligible for settlement on 2026-04-06, under 25, but 25 on the application date of 2027-04-01'
        : '家庭 2026-04-06 符合定居资格时 24 岁，未满 25 岁；申请日 2027-04-01 已满 25 岁';
    expect(rule.explanation).toContain(text);
    expect(page).toContain(text);
    // Born 2002-04-02: 25 only the day after applying, so unchanged.
    draft.timeline.dateOfBirth = '2002-04-02';
    expect(readBacks(draft, 'ES-DEPENDANT-PATHWAY', locale).rule.status).toBe(
      'PASS',
    );
  },
);

// Review205-1 risk 2: a first permission in the job on or after the cut-off
// follows the care worker rule (PD-036, PD-650). The questionnaire has no CoS
// date input; older drafts and game links can carry one.
test.each(locales)(
  'review205-1: a nursing auxiliary whose first permission starts after the cut-off (%s)',
  (locale) => {
    const { rule, page } = readBacks(
      nursingAuxiliary([job('2025-06-01')]),
      'ES-TRANSITIONAL-HEALTH-EDUCATION',
      locale,
    );
    // Review215-1 (decision 4): the application date governs (SRC-814 SW
    // 21.2(a)), so PD-036 and PD-650 no longer apply; still UNKNOWN.
    expect(rule.status).toBe('UNKNOWN');
    expect(rule.pendingDetails).toBeUndefined();
    const text =
      locale === 'en'
        ? 'the permission start date alone cannot show whether it was'
        : '仅凭许可起始日无法确定申请是否早于截止点';
    expect(rule.explanation).toContain(text);
    expect(page).toContain(text);
    const withCos = readBacks(
      nursingAuxiliary([
        job('2025-06-01', { sponsorshipCertificateDate: '2025-05-20' }),
      ]),
      'ES-TRANSITIONAL-HEALTH-EDUCATION',
      locale,
    ).rule;
    expect(withCos.status).toBe('FAIL');
    expect(withCos.explanation).toContain('SW 1.2(d)');
  },
);

// Review205-1 risk 4 and suggestion 4: the public funds and combined
// earnings texts cite SRC-813 Recommendations 12 and 3.
function skilledWorker(): Draft {
  const draft = base('2026-11-04');
  draft.timeline.dateOfBirth = '1990-01-15';
  draft.timeline.episodes = [
    job('2019-11-01', {
      socCode: '2136',
      salary: 60000,
      validTo: '2027-10-31',
    }),
  ];
  draft.timeline.relationships = [
    { type: 'PARTNER', otherPartyStatus: 'OTHER' },
  ];
  draft.timeline.incomeYears = [
    '2019-20',
    '2020-21',
    '2021-22',
    '2022-23',
    '2023-24',
    '2024-25',
    '2025-26',
  ].map((taxYear) => ({ taxYear, earnings: 60000 }));
  return draft;
}

test.each(locales)(
  'review205-1: the public funds and combined earnings notes (%s)',
  (locale) => {
    const funds = skilledWorker();
    funds.timeline.benefits = [
      { benefitType: 'UNIVERSAL_CREDIT', from: '2023-01-01', to: '2023-09-30' },
    ];
    const fundsText =
      locale === 'en'
        ? 'exemptions and safeguards may apply where access to public funds was permitted, such as to prevent destitution or protect a child’s welfare'
        : '获准使用 public funds 的情形（如为防止赤贫或保护儿童福利）可能适用豁免与保障';
    const fundsResult = readBacks(funds, 'ES-PUBLIC-FUNDS', locale);
    expect(fundsResult.rule.status).toBe('FAIL');
    expect(fundsResult.rule.assumptions?.join('')).toContain(fundsText);
    expect(fundsResult.page).toContain(fundsText);

    const couple = skilledWorker();
    couple.timeline.incomeYears = couple.timeline.incomeYears.map(
      (year, index) => ({
        ...year,
        earnings: 9000,
        ...(index >= 2 && { partnerEarnings: 16142 }),
      }),
    );
    const coupleText =
      locale === 'en'
        ? 'the principal applicant must still meet the relevant individual threshold, without saying whether this includes the minimum earnings threshold (PD-010)'
        : '按收入取得的路径主申请人仍须达到相应的个人门槛，未写明是否包括最低收入门槛（PD-010）';
    const coupleResult = readBacks(couple, 'ES-EARNINGS-10Y', locale);
    expect(coupleResult.rule.status).toBe('UNKNOWN');
    expect(coupleResult.rule.explanation).toContain(coupleText);
    expect(coupleResult.page).toContain(coupleText);
  },
);

// Review205-2 risk 1: while the family is not yet due, an unsettled
// dependant pathway stays UNKNOWN; only the date note is added.
test.each(locales)(
  'review205-2: an adult child who used public funds before the family is due (%s)',
  (locale) => {
    const draft = base('2026-11-04');
    draft.timeline.dateOfBirth = '2005-01-01';
    draft.timeline.episodes = [
      {
        route: 'SKILLED_WORKER',
        role: 'DEPENDANT',
        validFrom: '2024-01-01',
        validTo: '2031-12-31',
        dependantOf: 'PARENT',
      },
    ];
    draft.timeline.relationships = [
      { type: 'PARENT', otherPartyStatus: 'OTHER' },
    ];
    draft.timeline.benefits = [
      { benefitType: 'UNIVERSAL_CREDIT', from: '2025-01-01', to: '2025-03-31' },
    ];
    const principal = skilledWorker();
    principal.timeline.dateOfBirth = '1975-01-01';
    principal.timeline.episodes = [
      job('2024-01-01', {
        socCode: '2136',
        salary: 60000,
        validTo: '2031-12-31',
      }),
    ];
    draft.principal = principal.timeline;
    draft.principalScreening = { ...draft.screening };
    draft.principalCompleted = true;
    const { rule, page } = readBacks(draft, 'ES-DEPENDANT-PATHWAY', locale);
    expect(rule.status).toBe('UNKNOWN');
    expect(rule.pendingDetails).toEqual(['PD-062']);
    const note =
      locale === 'en'
        ? 'Not yet completed by 2026-11-04.'
        : '截至 2026-11-04 尚未满期。';
    expect(rule.explanation).toContain(note);
    expect(page).toContain(note);
  },
);

// Review205-2 risk 3: 25 only on the application date, and public funds
// used as an adult: both pending details are reported (PD-060, PD-062).
test.each(locales)(
  'review205-2: a child who turned 25 after the family became eligible and used public funds (%s)',
  (locale) => {
    const draft: Draft = {
      ...base('2027-04-01'),
      ...structuredClone(individualD.request),
      simulationDate: '2027-04-01',
    };
    draft.timeline.dateOfBirth = '2001-05-01';
    draft.timeline.benefits = [
      { benefitType: 'UNIVERSAL_CREDIT', from: '2025-01-01', to: '2025-03-31' },
    ];
    draft.principalScreening = { ...draft.screening };
    draft.principalCompleted = true;
    const { rule, page } = readBacks(draft, 'ES-DEPENDANT-PATHWAY', locale);
    expect(rule.status).toBe('UNKNOWN');
    expect(rule.pendingDetails).toEqual(['PD-060', 'PD-062']);
    const text =
      locale === 'en'
        ? 'They have used public funds or have a qualifying breach as an adult.'
        : '本人用过 public funds 或成年后有 qualifying breach。';
    expect(rule.explanation).toContain(text);
    expect(page).toContain(text);
  },
);

// Review205-2 risk 4: a missing SOC after a first Skilled Worker permission
// held as a dependant no longer asks for the SOC; the move came after the
// cut-off.
test.each(locales)(
  'review205-2: a missing SOC after arriving as a dependant after the cut-off (%s)',
  (locale) => {
    const { rule, page } = readBacks(
      nursingAuxiliary([
        job('2025-05-12', {
          role: 'DEPENDANT',
          dependantOf: 'PARTNER',
          socCode: undefined,
          salary: undefined,
          validTo: '2025-12-31',
        }),
        job('2026-01-01', { socCode: undefined, salary: 24000 }),
      ]),
      'ES-TRANSITIONAL-HEALTH-EDUCATION',
      locale,
    );
    expect(rule.status).toBe('FAIL');
    const text =
      locale === 'en'
        ? 'the earliest permission started on 2025-05-12, not before the cut-off, and the current continuous Skilled Worker permission as main applicant only began on 2026-01-01'
        : '最早一段许可自 2025-05-12 起，不早于截止点，当前这段连续的 Skilled Worker 主申请许可到 2026-01-01 才开始';
    expect(rule.explanation).toContain(text);
    expect(page).toContain(text);
  },
);

// Review205-2 suggestion 1: the results citing Recommendations 12 and 3 list
// SRC-813 among their sources.
test.each(locales)(
  'review205-2: the public funds and combined earnings results cite SRC-813 (%s)',
  (locale) => {
    const funds = skilledWorker();
    funds.timeline.benefits = [
      { benefitType: 'UNIVERSAL_CREDIT', from: '2023-01-01', to: '2023-09-30' },
    ];
    expect(
      readBacks(funds, 'ES-PUBLIC-FUNDS', locale).rule.sources,
    ).toContainEqual({
      srcId: 'SRC-813',
      locator: 'Appendix 4, Recommendation 12 Response, p18',
    });
    const couple = skilledWorker();
    couple.timeline.incomeYears = couple.timeline.incomeYears.map(
      (year, index) => ({
        ...year,
        earnings: 9000,
        ...(index >= 2 && { partnerEarnings: 16142 }),
      }),
    );
    expect(
      readBacks(couple, 'ES-EARNINGS-10Y', locale).rule.sources,
    ).toContainEqual({
      srcId: 'SRC-813',
      locator: 'Appendix 4, Recommendation 3 Response, p12',
    });
  },
);

// Review205-3 suggestion 2: the Chinese explanation joins the principal's
// public funds sentence without a half-width space.
test.each(locales)(
  'review205-3: a partner whose principal used public funds (%s)',
  (locale) => {
    const draft = base('2026-11-04');
    draft.timeline.dateOfBirth = '1990-06-01';
    draft.timeline.episodes = [
      {
        route: 'SKILLED_WORKER',
        role: 'DEPENDANT',
        validFrom: '2019-11-01',
        validTo: '2027-10-31',
        dependantOf: 'PARTNER',
      },
    ];
    draft.timeline.relationships = [
      { type: 'PARTNER', otherPartyStatus: 'OTHER' },
    ];
    const principal = skilledWorker();
    principal.timeline.benefits = [
      { benefitType: 'UNIVERSAL_CREDIT', from: '2025-01-01', to: '2025-03-31' },
    ];
    draft.principal = principal.timeline;
    draft.principalScreening = { ...draft.screening };
    draft.principalCompleted = true;
    const { rule, page } = readBacks(draft, 'ES-DEPENDANT-PATHWAY', locale);
    expect(rule.status).toBe('UNKNOWN');
    expect(rule.pendingDetails).toEqual(['PD-014']);
    const text =
      locale === 'en'
        ? 'relevant requirements. The recorded principal received public funds'
        : '即可一同定居。本人未领取 public funds';
    expect(rule.explanation).toContain(text);
    expect(page).toContain(text);
  },
);

// Review205-3 risk 2: entering the route after the cut-off fails before the
// occupation examples, and a break in permission is named as such.
test.each(locales)(
  'review205-3: after-the-cut-off entry with a non-example occupation or a break (%s)',
  (locale) => {
    const nonExample = readBacks(
      nursingAuxiliary([
        job('2025-06-01', {
          route: 'STUDENT',
          socCode: undefined,
          salary: undefined,
          validTo: '2025-12-31',
        }),
        job('2026-01-01', { socCode: '6133' }),
      ]),
      'ES-TRANSITIONAL-HEALTH-EDUCATION',
      locale,
    ).rule;
    expect(nonExample.status).toBe('FAIL');
    expect(nonExample.pendingDetails).toBeUndefined();
    const { rule, page } = readBacks(
      nursingAuxiliary([
        job('2025-05-12', { validTo: '2025-08-31' }),
        job('2025-11-01', { socCode: undefined }),
      ]),
      'ES-TRANSITIONAL-HEALTH-EDUCATION',
      locale,
    );
    expect(rule.status).toBe('FAIL');
    const text =
      locale === 'en'
        ? 'the current continuous Skilled Worker permission as main applicant only began on 2025-11-01'
        : '当前这段连续的 Skilled Worker 主申请许可到 2025-11-01 才开始';
    expect(rule.explanation).toContain(text);
    expect(page).toContain(text);
  },
);

// Review215-1 (decision 4): HC 791 (SRC-814 SW 21.2(b)) names the whole of
// Table 3a, and lets a care worker's earlier jobs be Table 3 / 3a jobs.
test.each(locales)(
  'review215-1: another Table 3a job and a care worker who started in one keep 5 years (%s)',
  (locale) => {
    const other = readBacks(
      nursingAuxiliary([job('2024-03-01', { socCode: '6133' })]),
      'ES-TRANSITIONAL-HEALTH-EDUCATION',
      locale,
    );
    expect(other.rule.status).toBe('PASS');
    expect(other.rule.pendingDetails).toBeUndefined();
    const care = readBacks(
      nursingAuxiliary([
        job('2024-03-01', { validTo: '2025-08-31' }),
        job('2025-09-01', { socCode: '6135', salary: 26000 }),
      ]),
      'ES-TRANSITIONAL-CARE-WORKER',
      locale,
    );
    expect(care.rule.status).toBe('PASS');
    expect(care.rule.sources).toContainEqual({
      srcId: 'SRC-814',
      locator: 'APP SW11, SW 21.2, p16',
    });
    expect(care.page).toContain('SRC-814');
  },
);
