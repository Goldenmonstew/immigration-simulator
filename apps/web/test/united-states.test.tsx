import { renderToStaticMarkup } from 'react-dom/server';
import {
  addDays,
  evaluateUnitedStatesFull,
  type CountryPathway,
  type PilotStatus,
  type UsFullPathway,
} from '@uk-immigration/engine';
import { usePathname } from 'next/navigation';
import { unitedStatesFull2026_11 } from '@uk-immigration/policy-data';
import { afterEach, expect, test, vi } from 'vitest';
import { assessment, expectBaseline, mergeEqual } from './baseline';
import legacyImmigrantLinks from './fixtures/united-states-legacy-links.json';
import review166Inputs from './fixtures/united-states-review166-inputs.json';
import review1663Inputs from './fixtures/united-states-review166-3-inputs.json';
import { storedReadbackCases } from './readback-cases';
import UnitedStatesPage from '../app/united-states/page';
import UnitedStatesPolicyPage from '../app/united-states/policy/page';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import sitemap from '../app/sitemap';
import Home from '../app/page';
import { ResultView } from '../components/result-view';
import { WhatIfView } from '../components/whatif-lab';
import { SiteShell } from '../components/site-shell';
import { UnitedStatesWhatIfControls } from '../app/united-states/whatif/controls';
import { UnitedStatesQuestions } from '../app/united-states/simulate/fields';
import { t } from '../i18n';
import { usFormEn, usFormZh } from '../i18n/countries/united-states-form';
import { LocaleContext } from '../i18n/locale';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import type { UsDraft } from '../lib/united-states-draft';
import {
  unitedStatesRequest,
  unitedStatesSteps,
} from '../lib/united-states-draft';
import { usStepDefinitions, type UsField } from '../lib/united-states-fields';
import { unitedStatesMachine } from '../lib/united-states-machine';
import {
  pathwayOutcome,
  unitedStatesModule as us,
} from '../lib/united-states-module';
import type { UnitedStatesWhatIf } from '../lib/united-states-whatif';
import { diffPathways, readWhatIfDraft } from '../lib/whatif';
import { japanModule } from '../lib/japan-module';
import { sourceUrls } from '../lib/sources';
import { firstSentence, gapRules } from '../lib/gap-summary';
import { earliestLabelFor, pathwayDate } from '../lib/country-module';
import { readPageResult } from '../lib/page-result';
import {
  draftStorage,
  loadScenario,
  readScenarios,
  readStoredDraft,
} from '../lib/storage';

vi.mock('next/navigation', () => ({ usePathname: vi.fn(() => '/') }));
afterEach(() => vi.unstubAllGlobals());

const render = (node: React.ReactNode, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );

const pathwayOf = (draft: UsDraft, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  us.run(draft, locale).columns[0].pathways[0];

// The questions a step of the draft shows, rendered as the questionnaire
// renders them.
const renderStep = (
  draft: UsDraft,
  step: number,
  locale: 'zh-CN' | 'en' = 'zh-CN',
  errors: Record<string, string> = {},
) =>
  render(
    <UnitedStatesQuestions
      questions={unitedStatesMachine
        .getQuestions(draft, step, locale, '2026-11-21')
        .flatMap(({ questions }) => questions)}
      errors={errors as never}
      dispatch={() => {}}
    />,
    locale,
  );
// One answer given in the questionnaire, which hands it to the machine.
const editAnswer = (draft: UsDraft, id: string, value: string | null) =>
  unitedStatesMachine.applyEdit(
    draft,
    { type: 'set', id, value },
    '2026-11-21',
  );

// A green card holder abroad, returning on a valid card after seven weeks.
export const travelDraft = (returned = '2026-12-20'): UsDraft => ({
  version: 1,
  step: 13,
  completed: true,
  simulationDate: '2026-11-21',
  pathway: 'US-TRAVEL',
  dateOfBirth: '1990-05-01',
  permanentResident: '2022-03-01',
  conditional: 'none',
  trips: [{ departed: '2026-11-01', returned }],
  travel: {
    registration: 'registered',
    carryingEvidence: true,
    movedOn: 'no-move',
    cardExpiresOn: '2032-03-01',
    otherReplacementGround: false,
    admissionTriggers: 'none',
    deportability: 'cleared',
    returnDocument: 'green-card',
    documentValidAtReturn: true,
    abandonment: 'cleared',
    feeForm: 'ar11',
  },
  fees: { relief: 'none' },
});

const naturalizationDraft: UsDraft = {
  version: 1,
  step: 13,
  completed: true,
  simulationDate: '2026-11-21',
  pathway: 'US-NATURALIZATION',
  dateOfBirth: '1990-05-01',
  permanentResident: '2022-03-01',
  conditional: 'none',
  stateResidenceFrom: '2020-01-01',
  trips: [],
};

test.each(['zh-CN', 'en'] as const)(
  'the home page links to the questionnaire and policy in %s',
  (locale) => {
    const html = render(<UnitedStatesPage />, locale);
    expect(html).toContain('href="/united-states/simulate"');
    expect(html).toContain('href="/united-states/policy"');
    expect(html).toContain(t('us.title', locale));
    expect(html).toContain(t('us.outOfScope', locale));
    expect(render(<Home />, locale)).toContain('href="/united-states"');
  },
);

test('all five United States pages are in the offline and sitemap lists', async () => {
  const offline = await offlinePages().json();
  const paths = sitemap().map(({ url }) => new URL(url).pathname);
  for (const sub of ['', '/simulate', '/result', '/whatif', '/policy']) {
    expect(offline).toContain('/united-states' + sub);
    expect(paths).toContain('/united-states' + sub);
  }
});

test('every question has wording in both languages', () => {
  const keys = new Set<string>();
  const collect = (fields: UsField[]) => {
    for (const field of fields) {
      keys.add('us.field.' + field.label);
      if (field.hint) keys.add('us.hint.' + field.hint);
      for (const option of field.alternatives ?? [])
        keys.add('us.option.' + option);
      if (field.type === 'choice')
        for (const option of field.options)
          keys.add('us.option.' + (field.labels?.[option] ?? option));
      if (field.type === 'group' || field.type === 'list')
        collect(field.fields);
    }
  };
  for (const definition of usStepDefinitions) {
    keys.add('us.step.' + definition.title);
    keys.add('us.intro.' + definition.title);
    for (const section of definition.sections) {
      collect(section.fields);
      if (section.title) keys.add('us.section.' + section.title);
    }
  }
  for (const key of keys) {
    expect(usFormZh, key).toHaveProperty([key]);
    expect(usFormEn, key).toHaveProperty([key]);
  }
});

test('drafts round-trip in their own share envelope and invalid drafts are rejected', () => {
  const draft = travelDraft();
  const encoded = encodeDraft(us, draft);
  expect(decodeDraft(us, encoded)).toEqual(draft);
  expect(decodeDraft(japanModule, encoded)).toBeUndefined();
  expect(
    decodeDraft(us, encodeDraft(japanModule, japanModule.createDraft())),
  ).toBeUndefined();
  const fresh = us.createDraft();
  expect(us.decodeDraft(fresh)).toEqual(fresh);
  for (const bad of [
    null,
    { ...draft, version: 2 },
    { ...draft, pathway: 'US-LOTTERY' },
    { ...draft, step: 2 },
    { ...draft, trips: 'none' },
    { ...draft, travel: { ...draft.travel, deportability: 'yes' } },
    { ...draft, fees: [] },
  ])
    expect(us.decodeDraft(bad)).toBeUndefined();
  // A saved draft that no longer validates reopens at the failing step.
  const incomplete = { ...draft, permanentResident: undefined };
  expect(us.decodeDraft(incomplete)).toMatchObject({
    completed: false,
    step: 1,
  });
  expect(us.decodeDraft(incomplete, true)).toBeUndefined();
});

test('answers for questions that are not shown stay out of the assessment and the link', () => {
  const draft: UsDraft = {
    ...travelDraft(),
    naturalization: { english: 'passed' },
    employment: { category: 'eb3' },
    travel: { ...travelDraft().travel, permitFiledOn: '2026-01-01' },
  };
  const active = us.activeAnswers!(draft);
  expect(active).not.toHaveProperty('naturalization');
  expect(active).not.toHaveProperty('employment');
  expect(active.travel).not.toHaveProperty('permitFiledOn');
  expect(decodeDraft(us, encodeDraft(us, draft))).toEqual(travelDraft());
});

test('the pathway, the green card date and the employment petition status are required', () => {
  const fresh = us.createDraft();
  expect(unitedStatesSteps(fresh)).toHaveLength(1);
  expect(us.validateStep(fresh)).toEqual({ 'us-pathway': 'us.error.required' });
  const chosen = { ...fresh, pathway: 'US-NATURALIZATION' as const };
  expect(us.validateStep(chosen)).toEqual({
    'us-dateOfBirth': 'us.error.required',
  });
  expect(us.validateStep({ ...chosen, step: 1 })).toEqual({
    'us-permanentResident': 'us.error.required',
  });
  expect(unitedStatesSteps(chosen).map(({ step }) => step)).toEqual([
    0, 1, 3, 4, 13,
  ]);
  const family: UsDraft = {
    ...fresh,
    pathway: 'US-FAMILY',
    admission: { process: 'consular' },
  };
  expect(unitedStatesSteps(family).map(({ step }) => step)).toEqual([
    0, 1, 7, 10, 11, 12, 13,
  ]);
  expect(us.validateStep({ ...family, step: 10 })).toEqual({});
  expect(
    us.validateStep({
      ...family,
      step: 10,
      admission: { process: 'consular', petitionStatus: 'filed-with-i485' },
    }),
  ).toEqual({ 'us-admission-petitionStatus': 'us.error.consularPetition' });
});

test('trips must be in order, after the green card and must not overlap', () => {
  const draft = { ...travelDraft(), step: 1 };
  expect(us.validateStep(draft)).toEqual({});
  expect(
    us.validateStep({
      ...draft,
      trips: [
        { departed: '2026-09-01', returned: '2026-09-20' },
        { departed: '2026-11-01', returned: '2026-10-20' },
        { departed: '2021-01-01', returned: '2021-02-01' },
        { departed: '2026-09-10', returned: '2026-09-25' },
        { departed: '' as string, returned: '2026-11-05' },
      ],
    }),
  ).toEqual({
    'us-trips-1-returned': 'us.error.order',
    'us-trips-2-departed': 'us.error.beforeGreenCard',
    'us-trips-3-departed': 'us.error.overlap',
    'us-trips-4-departed': 'us.error.entered',
  });
});

const employmentDraft = (employment: UsDraft['employment']): UsDraft => ({
  ...us.createDraft(),
  simulationDate: '2026-11-21',
  step: 8,
  pathway: 'US-EMPLOYMENT',
  admission: { process: 'adjustment', petitionStatus: 'approved' },
  employment: {
    category: 'eb3',
    perm: 'certified',
    permRecruitment: { laborCertificationFiledOn: '2025-07-01' },
    ...employment,
  },
});

test('same-year wage records cannot describe the same wages twice', () => {
  const row = { year: 2026, paidUsd: 30000 };
  const errors = (wageYears: object[]) =>
    us.validateStep(
      employmentDraft({
        wageYears: wageYears as never,
        priorityYearProration: { finding: 'cleared' },
      }),
    );
  // Separate periods and year-to-date records are accepted.
  expect(
    errors([
      { ...row, through: '2026-06-30' },
      { ...row, from: '2026-07-01' },
      { year: 2025, through: '2025-06-30', paidUsd: 10000 },
      { year: 2025, paidUsd: 25000 },
    ]),
  ).toEqual({});
  expect(errors([row, { ...row, paidUsd: 50000 }])).toEqual({
    'us-employment-wageYears-1-from': 'us.error.wageOverlap',
  });
  expect(
    errors([
      { ...row, through: '2026-09-30' },
      { ...row, from: '2026-07-01' },
    ]),
  ).toEqual({ 'us-employment-wageYears-1-from': 'us.error.wageOverlap' });
  expect(
    errors([
      { ...row, through: '2026-06-30', paidUsd: 40000 },
      { ...row, paidUsd: 35000 },
    ]),
  ).toEqual({ 'us-employment-wageYears-1-paidUsd': 'us.error.wageCumulative' });
  expect(errors([{ ...row, through: '2025-12-31' }])).toEqual({
    'us-employment-wageYears-0-through': 'us.error.wageYear',
  });
});

test('without accepted proration the priority-date year starts on 1 January', () => {
  const split = {
    wageYears: [
      { year: 2025, through: '2025-06-30', netIncomeUsd: -20000 },
      { year: 2025, from: '2025-07-01', netIncomeUsd: 70000 },
    ],
  };
  expect(us.validateStep(employmentDraft(split))).toEqual({
    'us-employment-wageYears-1-from': 'us.error.wageProration',
  });
  for (const finding of [undefined, 'pending', 'barred'] as const)
    expect(
      us.validateStep(
        employmentDraft({
          ...split,
          ...(finding && { priorityYearProration: { finding } }),
        }),
      ),
    ).toHaveProperty(['us-employment-wageYears-1-from']);
  expect(
    us.validateStep(
      employmentDraft({
        ...split,
        priorityYearProration: { finding: 'cleared' },
      }),
    ),
  ).toEqual({});
  // A priority date on 1 January needs no split.
  expect(
    us.validateStep(
      employmentDraft({
        ...split,
        permRecruitment: { laborCertificationFiledOn: '2025-01-01' },
      }),
    ),
  ).toEqual({});
});

test('a planned return in the future gives the return date, which the comparison can move', () => {
  const future = pathwayOf(travelDraft());
  expect(future).toMatchObject({
    id: 'US-TRAVEL',
    status: 'FUTURE',
    earliestDate: '2026-12-20',
  });
  const knobs = us.whatif.initial(travelDraft());
  expect(knobs).toMatchObject({
    simulationDate: '2026-11-21',
    returnOn: '2026-12-20',
    noTrips: false,
  });
  const after = us.whatif.apply(travelDraft(), {
    ...knobs,
    returnOn: '2027-01-05',
  });
  expect(
    us.whatif.validate(after, { ...knobs, returnOn: '2027-01-05' }),
  ).toEqual({});
  expect(after.trips).toEqual([
    { departed: '2026-11-01', returned: '2027-01-05' },
  ]);
  expect(travelDraft().trips![0].returned).toBe('2026-12-20');
  expect(pathwayOf(after).earliestDate).toBe('2027-01-05');
  expect(
    us.whatif.validate(
      us.whatif.apply(travelDraft(), { ...knobs, returnOn: '2026-10-01' }),
      { ...knobs, returnOn: '2026-10-01' },
    ),
  ).toEqual({ returnOn: 'us.error.order' });
});

test('a completed return meets the assessed requirements', () => {
  const draft = { ...travelDraft('2026-11-10') };
  expect(pathwayOf(draft)).toMatchObject({ status: 'MET' });
  expect(pathwayOf(draft).checks.every((check) => check.status === 'MET')).toBe(
    true,
  );
});

test('naturalization with open requirements is pending and lists them with sources', () => {
  const pathway = pathwayOf(naturalizationDraft);
  expect(pathway.status).toBe('UNKNOWN');
  expect(pathway.earliestDate).toBeUndefined();
  const english = pathway.checks.find((check) => check.id === 'US-C03-ENGLISH');
  expect(english?.status).toBe('UNKNOWN');
  expect(pathway.summary).toContain(
    t('us.result.approval').replace('{status}', t('country.status.UNKNOWN')),
  );
  const html = render(
    <ResultView
      country={us}
      result={us.run(naturalizationDraft, 'zh-CN')}
      draft={naturalizationDraft}
    />,
  );
  expect(html).toContain('一般入籍');
  expect(html).toContain(`href="${sourceUrls['SRC-291']}"`);
  // Passing the tests in a comparison resolves those checks only.
  const knobs = us.whatif.initial(naturalizationDraft);
  const after = us.whatif.apply(naturalizationDraft, {
    ...knobs,
    english: 'passed',
    civics: 'passed',
  });
  expect(after.naturalization).toEqual({
    english: 'passed',
    civics: 'passed',
  });
  const checks = pathwayOf(after).checks;
  expect(checks.find((check) => check.id === 'US-C03-ENGLISH')?.status).toBe(
    'MET',
  );
  expect(checks.find((check) => check.id === 'US-C04-CIVICS')?.status).toBe(
    'MET',
  );
  expect(naturalizationDraft).not.toHaveProperty('naturalization');
  expect(us.whatif.focusForRule('US-C03-ENGLISH', 'US-NATURALIZATION')).toBe(
    'english',
  );
  expect(us.whatif.focusForRule('US-TIME-PARTY', 'US-NATURALIZATION')).toBe(
    'date',
  );
  expect(us.whatif.focusForRule('US-TIME-TRAVEL', 'US-TRAVEL')).toBe(
    'returnOn',
  );
});

const conditionsDraft: UsDraft = {
  version: 1,
  step: 13,
  completed: true,
  simulationDate: '2026-11-21',
  pathway: 'US-CONDITIONS',
  dateOfBirth: '1990-05-01',
  permanentResident: '2025-06-01',
  conditional: 'marriage',
  trips: [],
  conditions: {
    marriage: {
      marriedOn: '2024-01-01',
      bonaFide: 'cleared',
      improperConsideration: false,
      filing: 'joint',
      spouseJoins: true,
      finalRemovalOrder: false,
    },
  },
  fees: {
    channel: 'online',
    relief: 'none',
    onlineCategoryAvailable: 'cleared',
  },
};

test('removing conditions before the window shows the earliest filing date and the approval stage', () => {
  const draft = conditionsDraft;
  // The filing date is kept; the outcome is open while approval requirements
  // are (review96-2 #2).
  const pathway = pathwayOf(draft, 'en');
  expect(pathway).toMatchObject({
    status: 'UNKNOWN',
    earliestDate: '2027-03-03',
    approvalStatus: 'UNKNOWN',
  });
  expect(pathway.summary).toContain(
    t('us.result.approval', 'en').replace(
      '{status}',
      t('country.status.UNKNOWN', 'en'),
    ),
  );
  // Moving the assessment date into the window meets the filing timing. The
  // outcome stays open (review96-1 #6).
  const knobs = us.whatif.initial(draft);
  const later = us.whatif.apply(draft, {
    ...knobs,
    simulationDate: '2027-03-10',
  });
  expect(pathwayOf(later)).toMatchObject({
    status: 'UNKNOWN',
    approvalStatus: 'UNKNOWN',
    earliestDate: '2027-03-10',
  });
  expect(pathwayOf(later).summary).toContain(
    t('us.result.approval').replace('{status}', t('country.status.UNKNOWN')),
  );
});

test('month and ground tables become records for the engine', () => {
  const draft: UsDraft = {
    ...us.createDraft(),
    simulationDate: '2026-11-21',
    pathway: 'US-ADJUSTMENT',
    admission: {
      process: 'adjustment',
      adjustmentBasis: 'other',
      visaAtFilingByMonth: [{ month: '2026-11', availability: 'available' }],
      otherInadmissibilityByGround: [{ ground: '6(C)', finding: 'cleared' }],
    },
  };
  expect(unitedStatesRequest(draft, 'en').admission).toMatchObject({
    visaAtFilingByMonth: { '2026-11': 'available' },
    otherInadmissibilityByGround: { '6(C)': 'cleared' },
  });
  expect(
    us.validateStep({
      ...draft,
      step: 10,
      admission: {
        ...draft.admission,
        petitionStatus: 'pending',
        visaAtFilingByMonth: [
          { month: '2026-11', availability: 'available' },
          { month: '2026-11', availability: 'unavailable' },
        ],
      },
    }),
  ).toEqual({
    'us-admission-visaAtFilingByMonth-1-month': 'us.error.duplicate',
  });
  expect(
    us.validateStep({
      ...draft,
      step: 12,
      admission: {
        ...draft.admission,
        otherInadmissibilityByGround: [{ ground: '4', finding: 'cleared' }],
      },
    }),
  ).toEqual({
    'us-admission-otherInadmissibilityByGround-0-ground': 'us.error.ground',
  });
});

test('result explanations do not repeat the condition title', () => {
  for (const draft of [travelDraft(), naturalizationDraft])
    for (const locale of ['zh-CN', 'en'] as const)
      for (const check of pathwayOf(draft, locale).checks)
        expect(check.explanation.startsWith(check.title), check.id).toBe(false);
});

test('the policy page lists every condition, United States sources only, under a country title', () => {
  const rules = us.policy.rules['us.current-law-2026-11'];
  const ids = rules.map((rule) => rule.id);
  expect(new Set(ids).size).toBe(ids.length);
  // Including the pending-I-485 condition (review96-1 #7), the N-400 edition
  // reminder (task 259), the years since leaving a party (task 271) and two
  // consular reminders (task 286).
  expect(ids).toHaveLength(113);
  expect(ids).toContain('US-TIME-PARTY');
  expect(ids).toContain('US-ENTRY-SUSPENSION');
  expect(ids).toContain('US-HOME-RESIDENCE-212E');
  expect(ids).toContain('US-HOME-RESIDENCE-212E-APPLICATION');
  expect(ids).toContain('US-HOME-RESIDENCE-212E-RECEIPT');
  expect(ids).toContain('US-I485-PENDING-ELIGIBILITY');
  for (const rule of rules) {
    expect(rule.titleEn, rule.id).toBeTruthy();
    expect(rule.sources.length, rule.id).toBeGreaterThan(0);
  }
  for (const draft of [travelDraft(), naturalizationDraft])
    for (const check of pathwayOf(draft).checks)
      expect(ids).toContain(check.id);
  const sources = Object.keys(us.policy.sourceUrls);
  expect(sources).toContain('SRC-309');
  expect(
    sources.every((id) => {
      const n = Number(id.slice(4));
      // SRC-280 is Proclamation 10998 (task 147); SRC-650–654 and SRC-659 cover INA 212(e)
      // (task 155).
      return (
        (n >= 79 && n <= 82) ||
        (n >= 280 && n <= 281) ||
        (n >= 290 && n <= 319) ||
        (n >= 650 && n <= 654) ||
        n === 659 ||
        (n >= 795 && n <= 804) ||
        // The CDC entry order, Executive Order 14442 and two USCIS policy
        // alerts (task 259).
        (n >= 835 && n <= 838) ||
        // The State Department on immigrant visa interviews and the ended
        // pause for 75 countries (task 286), and the 2027 EB-5 amounts
        // (task 291).
        (n >= 865 && n <= 868)
      );
    }),
  ).toBe(true);
  expect(t('us.policy.pageTitle')).toBe('美国政策依据');
  expect(t('us.policy.pageTitle', 'en')).toBe(
    'Policy basis for the United States',
  );
  const html = render(<UnitedStatesPolicyPage />, 'en');
  expect(html).toContain('data-pathway="US-HUMANITARIAN"');
  expect(html).toContain('data-rule="US-C29-ABILITY-TO-PAY"');
  expect(html).toContain('data-source="SRC-315"');
  expect(html).not.toContain('undefined');
  // eCFR links, the source list included, open web pages, not the XML.
  expect(html).not.toContain('ecfr.gov/api/');
  expect(html).toContain(
    '>https://www.ecfr.gov/on/2026-11-19/title-8/part-316</a>',
  );
});

const immigrantDraft = (
  pathway: 'US-FAMILY' | 'US-EMPLOYMENT' | 'US-ADJUSTMENT',
  admission: UsDraft['admission'],
  extra: Partial<UsDraft> = {},
): UsDraft => ({
  ...us.createDraft(),
  simulationDate: '2026-11-21',
  step: 10,
  pathway,
  admission,
  ...extra,
});

test.each([
  {
    locale: 'zh-CN',
    label: '预计领馆裁决／签发日',
    hint: '模拟器用同一天核对领馆裁决条件和签发限制。',
    error: '请填写有效的预计领馆裁决／签发日。',
    adjustmentLabel: '预计裁决日',
    adjustmentError: '预计裁决日不能早于 I-485 收件日。',
  },
  {
    locale: 'en',
    label: 'Expected visa adjudication / issuance date',
    hint: 'The simulator uses the same date to check eligibility at adjudication and restrictions on visa issuance.',
    error: 'Enter a valid expected visa adjudication / issuance date.',
    adjustmentLabel: 'Expected decision date',
    adjustmentError:
      'The expected decision date cannot be before the I-485 receipt date.',
  },
] as const)(
  'uses the consular date wording in the questionnaire and comparison ($locale)',
  ({ locale, label, hint, error, adjustmentLabel, adjustmentError }) => {
    const draft = immigrantDraft('US-FAMILY', {
      process: 'consular',
      visaDecisionOn: 'invalid',
    });
    const form = renderStep(draft, 10, locale, us.validateStep(draft));
    expect(form).toContain(
      `for="us-admission-visaDecisionOn">${label}</label>`,
    );
    expect(form).toContain(hint);
    expect(form).toContain(error);

    const comparison = (afterDraft: UsDraft, decisionOn: string) => {
      const knobs = { ...us.whatif.initial(afterDraft), decisionOn };
      const changed = us.whatif.apply(afterDraft, knobs);
      return render(
        <UnitedStatesWhatIfControls
          afterDraft={changed}
          knobs={knobs}
          errors={us.whatif.validate(changed, knobs)}
          update={() => {}}
        />,
        locale,
      );
    };
    const consular = comparison(draft, 'invalid');
    expect(consular).toContain(`for="us-whatif-decision">${label}</label>`);
    expect(consular).toContain(hint);
    expect(consular).toContain(error);

    const adjustment = comparison(
      spouseAdjustment({ decisionOn: '2027-02-01' }),
      '2026-09-30',
    );
    expect(adjustment).toContain(
      `for="us-whatif-decision">${adjustmentLabel}</label>`,
    );
    expect(adjustment).toContain(adjustmentError);
  },
);

test('questions are shown, kept and required where the engine reads them (review96-1)', () => {
  // A consular decision in a later month uses that month's chart (#1).
  const consular = immigrantDraft(
    'US-FAMILY',
    {
      process: 'consular',
      decisionOn: '2026-12-10',
      visaAtFilingByMonth: [{ month: '2026-11', availability: 'available' }],
      visaAtDecisionByMonth: [{ month: '2026-12', availability: 'available' }],
    },
    { family: { petitioner: 'lpr', relationship: 'spouse' } },
  );
  const consularRequest = unitedStatesRequest(consular, 'en').admission;
  expect(consularRequest?.visaAtDecisionByMonth).toEqual({
    '2026-12': 'available',
  });
  expect(consularRequest).not.toHaveProperty('visaAtFilingByMonth');
  // The petition status can stay open unless a blank answer would date an
  // employment petition from the I-485 receipt (#3).
  expect(us.validateStep(consular)).toEqual({});
  for (const adjustmentBasis of ['245i', 'other'] as const)
    expect(
      us.validateStep(
        immigrantDraft('US-ADJUSTMENT', {
          process: 'adjustment',
          adjustmentBasis,
        }),
      ),
    ).toEqual({});
  expect(
    us.validateStep(immigrantDraft('US-EMPLOYMENT', { process: 'adjustment' })),
  ).toEqual({ 'us-admission-petitionStatus': 'us.error.required' });
  expect(
    us.validateStep(
      immigrantDraft('US-ADJUSTMENT', {
        process: 'adjustment',
        adjustmentBasis: 'employment',
      }),
    ),
  ).toEqual({ 'us-admission-petitionStatus': 'us.error.required' });
  // An employer filing for an EB-1A or NIW beneficiary pays by employer size (#4).
  const eb1a = immigrantDraft(
    'US-EMPLOYMENT',
    { process: 'consular' },
    {
      employment: {
        category: 'eb1a',
        i140SelfPetition: false,
        employerEmployees: 50,
        employerNonprofit: false,
      },
      fees: { channel: 'paper', relief: 'none' },
    },
  );
  expect(unitedStatesRequest(eb1a, 'en').employment).toMatchObject({
    employerEmployees: 50,
    employerNonprofit: false,
  });
  expect(
    pathwayOf(eb1a).checks.find((check) => check.id === 'US-C44-I140')?.status,
  ).toBe('MET');
  const selfPetition = unitedStatesRequest(
    { ...eb1a, employment: { ...eb1a.employment, i140SelfPetition: true } },
    'en',
  ).employment;
  expect(selfPetition).not.toHaveProperty('employerEmployees');
  expect(selfPetition).not.toHaveProperty('employerNonprofit');
  // VAWA on the family path and SIJ on the employment path replace the petition (#10).
  const steps = (draft: UsDraft) =>
    unitedStatesSteps(draft).map(({ step }) => step);
  expect(
    steps(
      immigrantDraft('US-FAMILY', {
        process: 'adjustment',
        adjustmentBasis: 'vawa',
      }),
    ),
  ).toEqual([0, 1, 10, 11, 12, 13]);
  expect(
    steps(
      immigrantDraft('US-EMPLOYMENT', {
        process: 'adjustment',
        adjustmentBasis: 'sij',
      }),
    ),
  ).toEqual([0, 1, 10, 11, 12, 13]);
  // A transfer from an employment basis checks that basis's adjustment bars (risk 1).
  const transfer = (qualifyingBasisAtFiling?: 'cleared') =>
    unitedStatesRequest(
      immigrantDraft('US-FAMILY', {
        process: 'adjustment',
        lawfulNonimmigrantStatusAtFiling: true,
        lawfulAdmissionFor245k: true,
        i485BasisTransfer: {
          originalPetition: {
            adjustmentBasis: 'employment',
            qualifyingBasisAtFiling,
          },
        },
      }),
      'en',
    ).admission;
  expect(transfer()).toMatchObject({
    lawfulNonimmigrantStatusAtFiling: true,
    lawfulAdmissionFor245k: true,
  });
  // A confirmed original basis still has its reported bars (review96-2 risk 1).
  expect(transfer('cleared')).toMatchObject({
    lawfulNonimmigrantStatusAtFiling: true,
    lawfulAdmissionFor245k: true,
  });
  const barred = spouseAdjustment({
    lawfulNonimmigrantStatusAtFiling: false,
    lawfulAdmissionFor245k: false,
    i485BasisTransfer: {
      originalPetition: {
        adjustmentBasis: 'employment',
        qualifyingBasisAtFiling: 'cleared',
      },
    },
  });
  expect(
    pathwayOf(barred).checks.find(
      (check) => check.id === 'US-C34-ADJUSTMENT-BARS',
    ),
  ).toMatchObject({ filingStatus: 'NOT_MET' });
  // The interview date is read for consular cases only (suggestion 4).
  const interview = (process: 'adjustment' | 'consular') =>
    unitedStatesRequest(
      immigrantDraft('US-FAMILY', { process, interviewOn: '2027-01-05' }),
      'en',
    ).admission;
  expect(interview('adjustment')).not.toHaveProperty('interviewOn');
  expect(interview('consular')).toHaveProperty('interviewOn', '2027-01-05');
  // A regular green card has no removal-of-conditions step.
  expect(
    steps({
      ...us.createDraft(),
      pathway: 'US-CONDITIONS',
      conditional: 'none',
    }),
  ).toEqual([0, 1, 13]);
});

test('wage and trip checks read the records as the engine does (review96-1)', () => {
  // A blank end date in the coverage year runs to the coverage date (#5).
  expect(
    us.validateStep(
      employmentDraft({
        profferedWageUsd: 75000,
        permRecruitment: { laborCertificationFiledOn: '2026-01-01' },
        wagePeriodComplete: true,
        wageYears: [
          { year: 2026, through: '2026-11-21', paidUsd: 50000 },
          { year: 2026, paidUsd: 80000 },
        ],
      }),
    ),
  ).toEqual({ 'us-employment-wageYears-1-from': 'us.error.wageOverlap' });
  // An EB-1B petition filed with the I-485 takes its receipt as the priority date (#5).
  const concurrent: UsDraft = {
    ...us.createDraft(),
    simulationDate: '2026-11-23',
    step: 8,
    pathway: 'US-EMPLOYMENT',
    admission: { process: 'adjustment', petitionStatus: 'filed-with-i485' },
    employment: {
      category: 'eb1b',
      profferedWageUsd: 60000,
      wagePeriodComplete: true,
      wageYears: [
        { year: 2026, through: '2026-11-22', netIncomeUsd: -20000 },
        {
          year: 2026,
          from: '2026-11-23',
          through: '2026-11-23',
          netIncomeUsd: 70000,
        },
      ],
    },
  };
  expect(us.validateStep(concurrent)).toEqual({
    'us-employment-wageYears-1-from': 'us.error.wageProration',
  });
  // While proration is undecided, wages paid from the priority date are
  // accepted; net income still covers the whole year (risk 3).
  const afterPriority = (
    finding?: 'pending' | 'barred',
    amounts: object = { paidUsd: 45000 },
  ) =>
    us.validateStep(
      employmentDraft({
        profferedWageUsd: 60000,
        wageYears: [
          { year: 2025, from: '2025-07-01', ...amounts },
          { year: 2026, paidUsd: 60000 },
        ],
        ...(finding && { priorityYearProration: { finding } }),
      }),
    );
  const proration = {
    'us-employment-wageYears-0-from': 'us.error.wageProration',
  };
  expect(afterPriority()).toEqual({});
  expect(afterPriority('pending')).toEqual({});
  expect(afterPriority('barred')).toEqual(proration);
  expect(afterPriority('pending', { netIncomeUsd: 70000 })).toEqual(proration);
  // Years have four digits (risk 4).
  expect(
    us.validateStep(employmentDraft({ wageYears: [{ year: 25, paidUsd: 1 }] })),
  ).toEqual({ 'us-employment-wageYears-0-year': 'us.error.year' });
  // A blank departure is reported once, not as an overlap (risk 4).
  expect(
    us.validateStep({
      ...travelDraft(),
      step: 1,
      trips: [
        { departed: '', returned: '2026-11-05' },
        { departed: '2026-09-01', returned: '2026-09-20' },
      ],
    }),
  ).toEqual({ 'us-trips-0-departed': 'us.error.entered' });
});

test('comparison controls drive the engine and keep answers tied to the assessment date (review96-1)', () => {
  const f2a = (admission: UsDraft['admission']) =>
    immigrantDraft(
      'US-FAMILY',
      {
        process: 'adjustment',
        petitionStatus: 'approved',
        decisionOn: '2027-02-01',
        ...admission,
      },
      { family: { petitioner: 'lpr', relationship: 'spouse' } },
    );
  const decisionMonths = (draft: UsDraft) =>
    unitedStatesRequest(draft, 'en').admission?.visaAtDecisionByMonth;
  const visa = (draft: UsDraft) =>
    pathwayOf(draft).checks.find(
      (check) => check.id === 'US-C33-VISA-AND-ENTRY',
    )?.status;
  // The decision-month chart drives the knob and the engine (#2).
  const charted = f2a({
    visaAtDecisionByMonth: [{ month: '2027-02', availability: 'unavailable' }],
  });
  const knobs = us.whatif.initial(charted);
  expect(knobs.visaAtDecision).toBe('unavailable');
  const available = us.whatif.apply(charted, {
    ...knobs,
    visaAtDecision: 'available',
    visaChanged: true,
  });
  expect(decisionMonths(available)).toEqual({ '2027-02': 'available' });
  expect(visa(charted)).toBe('NOT_MET');
  expect(visa(available)).not.toBe('NOT_MET');
  const blank = f2a({});
  expect(us.whatif.initial(blank).visaAtDecision).toBeUndefined();
  expect(
    decisionMonths(
      us.whatif.apply(blank, {
        ...us.whatif.initial(blank),
        visaAtDecision: 'available',
        visaChanged: true,
      }),
    ),
  ).toEqual({ '2027-02': 'available' });
  // A later decision date reads that month's answer; the untouched control
  // shows it, and a changed control sets it (#2, review96-2 #1).
  const sameMonth = f2a({
    decisionOn: '2026-11-30',
    visaAtDecision: 'available',
  });
  const sameKnobs = us.whatif.initial(sameMonth);
  expect(sameKnobs.visaAtDecision).toBe('available');
  const later = us.whatif.apply(sameMonth, {
    ...sameKnobs,
    decisionOn: '2027-01-15',
  });
  expect(decisionMonths(later)).toBeUndefined();
  expect(visa(later)).toBe('UNKNOWN');
  expect(
    render(
      <UnitedStatesWhatIfControls
        afterDraft={later}
        knobs={{ ...sameKnobs, decisionOn: '2027-01-15' }}
        errors={{}}
        update={() => {}}
      />,
    ),
  ).toMatch(/id="us-whatif-visa"><option value="" selected=""/);
  expect(
    decisionMonths(
      us.whatif.apply(sameMonth, {
        ...sameKnobs,
        decisionOn: '2027-01-15',
        visaAtDecision: 'available',
        visaChanged: true,
      }),
    ),
  ).toEqual({ '2027-01': 'available' });
  // Answers for the assessment date stay with that date when it moves (risk 5).
  const bound = f2a({
    decisionOn: undefined,
    visaAtFiling: 'available',
    visaAtDecision: 'available',
  });
  const moved = us.whatif.apply(bound, {
    ...us.whatif.initial(bound),
    simulationDate: '2027-01-10',
  });
  expect(moved.admission).toMatchObject({
    visaAtFilingByMonth: [{ month: '2026-11', availability: 'available' }],
    visaAtDecisionByMonth: [{ month: '2026-11', availability: 'available' }],
  });
  expect(moved.admission).not.toHaveProperty('visaAtFiling');
  expect(moved.admission).not.toHaveProperty('visaAtDecision');
  const refugee: UsDraft = {
    ...us.createDraft(),
    simulationDate: '2026-11-21',
    pathway: 'US-HUMANITARIAN',
    humanitarian: { status: 'refugee', presenceDays: 300 },
  };
  expect(
    us.whatif.apply(refugee, {
      ...us.whatif.initial(refugee),
      simulationDate: '2027-01-10',
    }).humanitarian,
  ).toMatchObject({ presenceDays: 300, presenceThrough: '2026-11-21' });
  const wages = employmentDraft({ wageYears: [{ year: 2026, paidUsd: 1 }] });
  expect(
    us.whatif.apply(wages, {
      ...us.whatif.initial(wages),
      simulationDate: '2027-01-10',
    }).employment,
  ).toMatchObject({ wagePeriodThrough: '2026-11-21' });
  // Untouched controls leave the result as it is.
  for (const draft of [
    travelDraft(),
    naturalizationDraft,
    charted,
    blank,
    sameMonth,
    bound,
    refugee,
    wages,
  ])
    expect(
      us.run(us.whatif.apply(draft, us.whatif.initial(draft)), 'en'),
    ).toEqual(us.run(draft, 'en'));
  // A cleared return date is an error, not the old date (#8).
  const travelKnobs = us.whatif.initial(travelDraft());
  expect(
    us.whatif.validate(
      us.whatif.apply(travelDraft(), { ...travelKnobs, returnOn: '' }),
      { ...travelKnobs, returnOn: '' },
    ),
  ).toEqual({ returnOn: 'us.error.date' });
  // Without a trip, the return-date link lands on an explanation (risk 2).
  const noTrip = { ...travelDraft(), trips: undefined };
  expect(us.whatif.focusForRule('US-TIME-TRAVEL', 'US-TRAVEL')).toBe(
    'returnOn',
  );
  const controls = (draft: UsDraft) =>
    render(
      <UnitedStatesWhatIfControls
        afterDraft={draft}
        knobs={us.whatif.initial(draft)}
        errors={{}}
        update={() => {}}
      />,
    );
  expect(controls(noTrip)).toMatch(
    /<p id="us-whatif-return" tabindex="-1"[^>]*>问卷里没有出入境记录/,
  );
  expect(controls(travelDraft())).toContain(
    'id="us-whatif-return" type="date"',
  );
  // The date hint is announced with the date (suggestion 4).
  expect(controls(travelDraft())).toContain(
    'aria-describedby="us-whatif-date-hint"',
  );
});

// A permanent resident's spouse adjusting status with every answer filled
// (review96-2).
const spouseAdjustment = (admission: UsDraft['admission'] = {}): UsDraft => ({
  ...us.createDraft(),
  simulationDate: '2026-11-21',
  step: 13,
  completed: true,
  pathway: 'US-FAMILY',
  dateOfBirth: '1990-01-01',
  trips: [],
  admission: {
    process: 'adjustment',
    petitionStatus: 'approved',
    petitionFiledOn: '2024-01-10',
    qualifyingBasis: 'cleared',
    i485FiledOn: '2026-10-01',
    legalEntry: 'admitted',
    otherAdjustmentBar: 'none',
    exchangeVisitor: false,
    qualifyingViolationsDays: 0,
    discretion: 'cleared',
    visaAtFilingByMonth: [{ month: '2026-10', availability: 'available' }],
    classAHealth: 'cleared',
    vaccines: 'cleared',
    medicalEvidence: 'cleared',
    i693SignedOn: '2026-09-20',
    i693LinkedToAnotherClosedCase: false,
    publicChargeExempt: false,
    publicCharge: 'cleared',
    benefits: 'none',
    crime: {
      unclassifiedRecord: false,
      cimtCount: 0,
      convictionCount: 0,
      combinedSentenceMonths: 0,
      confinementDays: 0,
      controlledSubstance: 'none',
      duiCount: 0,
    },
    criminalOtherGround: 'cleared',
    drugTraffickingBar: false,
    securityGround: 'clear',
    party: { membership: 'none' },
    immigrationFraud: false,
    falseCitizenship: false,
    unlawfulDeparture: 'none',
    unlawfulReentryBar: false,
    otherInadmissibility: 'cleared',
    ...admission,
  },
  family: {
    petitioner: 'lpr',
    relationship: 'spouse',
    relationshipValid: 'cleared',
    priorMarriageLprSince: 'not-applicable',
    marriageDuringRemoval: false,
    priorMarriageFraud: false,
    adamWalsh: 'cleared',
    petitionerAge: 40,
    beneficiaryAge: 36,
  },
  support: {
    exemption: 'none',
    sponsorAge: 40,
    relationshipToBeneficiary: 'spouse',
    sponsorStatus: 'lpr',
    domiciledInUs: 'cleared',
    affidavitSubmitted: true,
    household: { region: 'contiguous', size: 2, incomeUsd: 200000 },
    beneficiaryAge: 36,
  },
  fees: {
    channel: 'paper',
    relief: 'none',
    specialFeeExemption: false,
    adjustmentSupplementA: false,
    applyingWithParent: false,
  },
});

test.each(['zh-CN', 'en'] as const)(
  'a pending EB-5 petition without its receipt date is told, by name, what to fill in (%s)',
  (locale) => {
    const investment = (admission: UsDraft['admission']) =>
      us
        .run(
          {
            ...us.createDraft(),
            completed: true,
            simulationDate: '2026-12-30',
            pathway: 'US-EMPLOYMENT',
            admission: { process: 'consular', ...admission },
            employment: {
              category: 'eb5',
              investment: {
                project: 'tea',
                regionalCenter: true,
                capitalUsd: 900000,
              },
            },
          },
          locale,
        )
        .columns[0].pathways[0].checks.find(({ id }) =>
          id.endsWith('C31-INVESTMENT-AMOUNT'),
        )!;
    const asked = `“${t('us.field.petitionFiledOn', locale)}”`;
    const open = investment({ petitionStatus: 'pending' });
    expect(open.status).toBe('UNKNOWN');
    // The gap list shows the first sentence alone.
    expect(firstSentence(open.explanation, locale)).toContain(asked);
    for (const [admission, status] of [
      [{ petitionStatus: 'pending', petitionFiledOn: '2026-10-01' }, 'MET'],
      [{ petitionStatus: 'approved' }, 'MET'],
      // Still to be filed: it goes by the simulation date.
      [{}, 'MET'],
    ] as const) {
      const known = investment(admission);
      expect(known.status).toBe(status);
      expect(known.explanation).not.toContain(asked);
    }
  },
);

test('an age no one reaches is corrected in the questionnaire, not counted back to a date of birth', () => {
  const base = spouseAdjustment();
  const aged = (petitionerAge: number, sponsorAge: number): UsDraft => ({
    ...base,
    family: { ...base.family, petitionerAge },
    support: { ...base.support, sponsorAge },
  });
  const oldest = aged(150, 150);
  expect(us.decodeDraft(oldest)).toEqual(oldest);
  expect(us.run(oldest, 'en').columns).not.toHaveLength(0);
  for (const [draft, step, id] of [
    [aged(151, 40), 7, 'us-family-petitionerAge'],
    [aged(40, 1_000_000), 11, 'us-support-sponsorAge'],
  ] as const) {
    const reopened = us.decodeDraft(draft)!;
    expect(reopened).toEqual({ ...draft, completed: false, step });
    expect(us.validateStep(reopened)).toEqual({ [id]: 'us.error.age' });
  }
});

test('an untouched availability control keeps the answer for the month the decision falls in (review96-2 #1)', () => {
  const compare = (draft: UsDraft, change: Partial<UnitedStatesWhatIf>) => {
    const knobs = { ...us.whatif.initial(draft), ...change };
    const after = us.whatif.apply(draft, knobs);
    const html = render(
      <UnitedStatesWhatIfControls
        afterDraft={after}
        knobs={knobs}
        errors={{}}
        update={() => {}}
      />,
    );
    const shown = html
      .split('id="us-whatif-visa"')[1]
      .split('</select>')[0]
      .match(/<option value="([^"]*)" selected=""/)?.[1];
    return { after, shown };
  };
  const stages = (draft: UsDraft) => {
    const pathway = pathwayOf(draft) as UsFullPathway;
    return {
      status: pathway.status,
      approvalStatus: pathway.approvalStatus,
      approvalEarliestDate: pathway.approvalEarliestDate,
    };
  };
  const withAdmission = (draft: UsDraft, admission: UsDraft['admission']) => ({
    ...draft,
    admission: { ...draft.admission, ...admission },
  });
  // A: the decision moves to a month with its own answer.
  for (const [february, march] of [
    ['available', 'unavailable'],
    ['unavailable', 'available'],
  ] as const) {
    const draft = spouseAdjustment({
      decisionOn: '2027-02-01',
      visaAtDecisionByMonth: [
        { month: '2027-02', availability: february },
        { month: '2027-03', availability: march },
      ],
    });
    expect(us.validateStep({ ...draft, step: 10 })).toEqual({});
    const { after, shown } = compare(draft, { decisionOn: '2027-03-10' });
    const asked = withAdmission(draft, { decisionOn: '2027-03-10' });
    expect(after.admission?.visaAtDecisionByMonth).toEqual(
      draft.admission?.visaAtDecisionByMonth,
    );
    expect(us.run(after, 'en')).toEqual(us.run(asked, 'en'));
    expect(stages(after).approvalStatus).toBe(
      march === 'available' ? 'FUTURE' : 'NOT_MET',
    );
    expect(shown).toBe(march);
  }
  // B: the decision moves into the assessment month, which has a single answer.
  const single = spouseAdjustment({
    decisionOn: '2027-02-01',
    visaAtDecision: 'unavailable',
    visaAtDecisionByMonth: [{ month: '2027-02', availability: 'available' }],
  });
  const november = compare(single, { decisionOn: '2026-11-30' });
  expect(november.after.admission?.visaAtDecision).toBe('unavailable');
  expect(us.run(november.after, 'en')).toEqual(
    us.run(withAdmission(single, { decisionOn: '2026-11-30' }), 'en'),
  );
  expect(stages(november.after).approvalStatus).toBe('NOT_MET');
  expect(november.shown).toBe('unavailable');
  // C: the assessment date moves into a month with its own answer.
  const assessed = spouseAdjustment({
    visaAtDecision: 'available',
    visaAtDecisionByMonth: [{ month: '2027-01', availability: 'unavailable' }],
  });
  const january = compare(assessed, { simulationDate: '2027-01-15' });
  expect(
    [...(january.after.admission?.visaAtDecisionByMonth ?? [])].sort((a, b) =>
      a.month.localeCompare(b.month),
    ),
  ).toEqual([
    { month: '2026-11', availability: 'available' },
    { month: '2027-01', availability: 'unavailable' },
  ]);
  expect(stages(january.after)).toEqual(
    stages({ ...assessed, simulationDate: '2027-01-15' }),
  );
  expect(stages(january.after).approvalStatus).toBe('NOT_MET');
  expect(january.shown).toBe('unavailable');
  // A changed control still sets the month the decision falls in.
  const chosen = compare(
    spouseAdjustment({
      decisionOn: '2027-02-01',
      visaAtDecisionByMonth: [
        { month: '2027-03', availability: 'unavailable' },
      ],
    }),
    {
      decisionOn: '2027-03-10',
      visaAtDecision: 'available',
      visaChanged: true,
    },
  );
  expect(chosen.after.admission?.visaAtDecisionByMonth).toEqual([
    { month: '2027-03', availability: 'available' },
  ]);
  expect(chosen.shown).toBe('available');
  // Untouched controls leave each of these as it is.
  for (const draft of [single, assessed])
    expect(
      us.run(us.whatif.apply(draft, us.whatif.initial(draft)), 'en'),
    ).toEqual(us.run(draft, 'en'));
});

const noCrime = {
  unclassifiedRecord: false,
  cimtCount: 0,
  convictionCount: 0,
  combinedSentenceMonths: 0,
  confinementDays: 0,
  controlledSubstance: 'none',
  duiCount: 0,
} as const;
// Every filing requirement is met; the English test was failed (review96-1 #6).
const failedEnglish: UsDraft = {
  ...naturalizationDraft,
  simulationDate: '2026-11-23',
  permanentResident: '2018-03-01',
  stateResidenceFrom: '2018-03-01',
  naturalization: {
    lawfulAdmission: 'cleared',
    removalProcess: 'none',
    residenceThroughOath: true,
    lprResidenceYears: 8,
    english: 'failed',
    civics: 'passed',
    disability: { requested: false },
    goodMoralCharacter: 'cleared',
    murderConviction: false,
    aggravatedFelonyConvictedOn: 'none',
    persecutionBar: false,
    statutoryPeriodCrime: noCrime,
    otherGmcBar: 'cleared',
    falseOralTestimony: false,
    benefitsAndSupport: 'clear',
    constitutionalAttachment: true,
    party: { membership: 'none' },
    selectiveService: 'registered',
    warDesertionOrAlienageExemption: 'cleared',
    oath: 'willing',
    titlesRenounced: true,
    truthfulApplication: true,
  },
  fees: { channel: 'paper', relief: 'none' },
};

// Whether the spouse was a citizen for the whole period is answered for the one
// before the assessment date, not before the date the comparison moves to.
test('the comparison meets the date the result gives after a “no” on the spouse’s citizenship (task 282)', () => {
  const draft = (spouseCitizenSince: string): UsDraft => ({
    ...failedEnglish,
    pathway: 'US-SPOUSE',
    marriage: { married: '2018-01-01', spouseCitizenSince },
    naturalization: {
      ...failedEnglish.naturalization,
      english: 'passed',
      spouse: {
        validMarriage: true,
        livedTogetherRequiredPeriod: 'cleared',
        spouseCitizenRequiredPeriod: false,
        marriageAndCitizenshipThroughOath: true,
      },
    },
    fees: { channel: 'online', relief: 'none' },
  });
  const on = (draft: UsDraft, simulationDate: string) =>
    pathwayOf(
      us.whatif.apply(draft, { ...us.whatif.initial(draft), simulationDate }),
    );
  // The three years still run, so the “no” says just that.
  const recent = draft('2025-06-01');
  expect(pathwayOf(recent)).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2028-06-01',
  });
  expect(on(recent, '2028-05-31').earliestDate).toBe('2028-06-01');
  expect(on(recent, '2028-06-01').status).toBe('MET');
  // They ended long ago, so it says something else and stands.
  const lost = draft('2015-01-01');
  expect(pathwayOf(lost).status).toBe('NOT_MET');
  expect(on(lost, '2028-06-01').status).toBe('NOT_MET');
});

test('the crime group offers “no records” until it is answered, then folds away (task 270)', () => {
  const cimt = 'id="us-naturalization-statutoryPeriodCrime-cimtCount"';
  for (const locale of ['zh-CN', 'en'] as const) {
    const page = (statutoryPeriodCrime?: object) =>
      renderStep(
        { ...naturalizationDraft, naturalization: { statutoryPeriodCrime } },
        4,
        locale,
      );
    const shows = (html: string) =>
      (
        ['us.form.noRecords', 'us.form.noneConfirmed', 'us.form.reset'] as const
      ).map((key) => html.includes(`>${t(key, locale)}</`));
    expect(shows(page())).toEqual([true, false, false]);
    expect(page()).toContain(cimt);
    const none: Record<string, unknown> = { ...noCrime };
    delete none.combinedSentenceMonths;
    expect(shows(page(none))).toEqual([false, true, true]);
    expect(page(none)).not.toContain(cimt);
    expect(shows(page({ cimtCount: 0 }))).toEqual([false, false, false]);
    expect(page({ cimtCount: 0 })).toContain(cimt);
  }
});

test('results show the approval stage and keep procedural notes out of the gaps (review96-1)', () => {
  const failed = pathwayOf(failedEnglish);
  expect(failed).toMatchObject({
    status: 'NOT_MET',
    approvalStatus: 'NOT_MET',
    earliestDate: '2026-11-23',
  });
  expect(failed.summary).toBe(
    '所填资料满足已评估的递交条件。' +
      t('us.result.approval').replace('{status}', t('country.status.NOT_MET')),
  );
  const failedHtml = render(
    <ResultView
      country={us}
      result={us.run(failedEnglish, 'zh-CN')}
      draft={failedEnglish}
    />,
  );
  expect(failedHtml).not.toContain(t('gap.met'));
  expect(failedHtml).toContain('?focus=english');
  // Fees and other procedural notes are not gaps (#6).
  const notes = travelDraft();
  delete notes.travel!.registration;
  delete notes.travel!.feeForm;
  const pathway = pathwayOf(notes);
  expect(pathway.status).toBe('FUTURE');
  const kind = (id: string) =>
    pathway.checks.find((check) => check.id === id)?.kind;
  expect(kind('US-C18-REGISTRATION')).toBe('information');
  expect(kind('US-TIME-TRAVEL')).toBe('time');
  for (const check of pathway.checks)
    if (/^US-C4[45]-/.test(check.id))
      expect(check.kind, check.id).toBe('budget');
  expect(gapRules(pathway)).toEqual([]);
  // The return date is named as the planned return (#6, task 93 shared fix).
  expect(pathwayDate(pathway, us.earliestLabel)?.label).toBe(
    'us.result.returnDate',
  );
  // Pending details use the country wording, not the UK one (#6).
  const pendingHtml = render(
    <ResultView
      country={us}
      result={us.run(naturalizationDraft, 'zh-CN')}
      draft={naturalizationDraft}
    />,
  );
  expect(pendingHtml).toContain(t('pilot.pending'));
  expect(pendingHtml).not.toContain(t('gap.pending'));
  expect(pendingHtml).not.toContain(t('result.pendingDetails'));
  // Chinese sentences are joined without a space (suggestion 4).
  for (const draft of [travelDraft(), naturalizationDraft, failedEnglish])
    expect(pathwayOf(draft).summary).not.toMatch(/。 /);
});

test('an expected decision before the I-485 receipt is flagged (review96-2 suggestion 3)', () => {
  const error = {
    'us-admission-i485DecisionOn': 'us.error.decisionBeforeI485',
  };
  // The I-485 receipt is 2026-10-01.
  const process = (decisionOn: string, extra: UsDraft['admission'] = {}) =>
    us.validateStep({
      ...spouseAdjustment({ decisionOn, ...extra }),
      step: 10,
    });
  expect(process('2026-09-30')).toEqual(error);
  expect(process('2026-10-01')).toEqual({});
  // A consular case has no I-485 receipt, whatever an earlier answer left.
  expect(process('2026-09-30', { process: 'consular' })).not.toHaveProperty(
    'us-admission-i485DecisionOn',
  );
  const refugee = (decisionOn: string): UsDraft => ({
    ...us.createDraft(),
    simulationDate: '2026-11-21',
    step: 9,
    pathway: 'US-HUMANITARIAN',
    admission: { i485FiledOn: '2026-10-01', decisionOn },
  });
  expect(us.validateStep(refugee('2026-09-30'))).toMatchObject(error);
  expect(us.validateStep(refugee('2026-10-01'))).not.toHaveProperty(
    'us-admission-i485DecisionOn',
  );
  // The comparison shows the conflict on the decision date control.
  const draft = spouseAdjustment({ decisionOn: '2027-02-01' });
  const knobs = { ...us.whatif.initial(draft), decisionOn: '2026-09-30' };
  expect(us.whatif.validate(us.whatif.apply(draft, knobs), knobs)).toEqual({
    decision: 'us.error.decisionBeforeI485',
  });
});

// Filing (or return) by approval: the outcome shown for each pair.
const approvalStages = [
  undefined,
  'MET',
  'FUTURE',
  'NOT_MET',
  'UNKNOWN',
  'NOT_APPLICABLE',
] as const;
const outcomeTable: Record<PilotStatus, PilotStatus[]> = {
  MET: ['MET', 'MET', 'MET', 'NOT_MET', 'UNKNOWN', 'NOT_APPLICABLE'],
  FUTURE: [
    'FUTURE',
    'FUTURE',
    'FUTURE',
    'NOT_MET',
    'UNKNOWN',
    'NOT_APPLICABLE',
  ],
  UNKNOWN: [
    'UNKNOWN',
    'UNKNOWN',
    'UNKNOWN',
    'NOT_MET',
    'UNKNOWN',
    'NOT_APPLICABLE',
  ],
  NOT_MET: [
    'NOT_MET',
    'NOT_MET',
    'NOT_MET',
    'NOT_MET',
    'NOT_MET',
    'NOT_APPLICABLE',
  ],
  NOT_APPLICABLE: Array(6).fill('NOT_APPLICABLE'),
};

test.each(
  Object.entries(outcomeTable).flatMap(([filing, outcomes]) =>
    approvalStages.map((approval, index) => ({
      filing: filing as PilotStatus,
      approval,
      outcome: outcomes[index],
    })),
  ),
)(
  'filing $filing with approval $approval shows $outcome (review96-2 #2)',
  ({ filing, approval, outcome }) => {
    expect(pathwayOutcome(filing, approval)).toBe(outcome);
  },
);

test('the outcome follows the stage that settles it for every pair the engine gives (review96-2 #2)', () => {
  const nat = (
    simulationDate: string,
    answers: Partial<NonNullable<UsDraft['naturalization']>> = {},
  ): UsDraft => ({
    ...failedEnglish,
    simulationDate,
    permanentResident: '2022-03-01',
    stateResidenceFrom: '2020-01-01',
    naturalization: {
      ...failedEnglish.naturalization,
      lprResidenceYears: 4.7,
      ...answers,
    },
  });
  const samples: [UsDraft, PilotStatus, PilotStatus | undefined][] = [
    [travelDraft(), 'FUTURE', undefined],
    [travelDraft('2026-11-10'), 'MET', undefined],
    [
      { ...conditionsDraft, conditional: 'none', conditions: undefined },
      'NOT_APPLICABLE',
      'NOT_APPLICABLE',
    ],
    [naturalizationDraft, 'UNKNOWN', 'UNKNOWN'],
    [failedEnglish, 'MET', 'NOT_MET'],
    [
      {
        ...failedEnglish,
        naturalization: { ...failedEnglish.naturalization, english: 'passed' },
      },
      'MET',
      'MET',
    ],
    [
      {
        ...failedEnglish,
        naturalization: {
          ...failedEnglish.naturalization,
          goodMoralCharacter: undefined,
        },
      },
      'UNKNOWN',
      'NOT_MET',
    ],
    [
      {
        ...failedEnglish,
        naturalization: {
          ...failedEnglish.naturalization,
          murderConviction: true,
        },
      },
      'NOT_MET',
      'NOT_MET',
    ],
    [nat('2026-11-23', { english: 'failed' }), 'FUTURE', 'NOT_MET'],
    [nat('2026-11-23', { english: 'passed' }), 'FUTURE', 'FUTURE'],
    [conditionsDraft, 'FUTURE', 'UNKNOWN'],
    [
      spouseAdjustment({
        decisionOn: '2027-02-01',
        visaAtDecisionByMonth: [
          { month: '2027-02', availability: 'available' },
        ],
      }),
      'MET',
      'FUTURE',
    ],
    [spouseAdjustment({ decisionOn: '2027-02-01' }), 'MET', 'UNKNOWN'],
  ];
  for (const [draft, filing, approval] of samples) {
    const engine = evaluateUnitedStatesFull(unitedStatesRequest(draft, 'en'))
      .columns[0].pathways[0];
    const label = `${draft.pathway} ${filing}/${approval}`;
    expect([engine.status, engine.approvalStatus], label).toEqual([
      filing,
      approval,
    ]);
    const shown = pathwayOf(draft);
    expect(shown.status, label).toBe(
      outcomeTable[filing][approvalStages.indexOf(approval)],
    );
    expect(shown.earliestDate, label).toBe(engine.earliestDate);
  }
  // Waiting for the filing date cannot meet a failed English test, so the
  // outcome does not get worse when the comparison moves the date there.
  const waiting = nat('2026-11-23', { english: 'failed' });
  const later = us.whatif.apply(waiting, {
    ...us.whatif.initial(waiting),
    simulationDate: '2027-01-15',
  });
  expect(pathwayOf(waiting)).toMatchObject({
    status: 'NOT_MET',
    earliestDate: '2026-12-01',
  });
  expect(pathwayOf(later).status).toBe('NOT_MET');
  const html = render(
    <ResultView
      country={us}
      result={us.run(waiting, 'zh-CN')}
      draft={waiting}
    />,
  );
  expect(html).toContain('?focus=english');
  expect(html).toContain('2026-12-01');
});

test('labels, hints, errors and row buttons are tied to their controls (review96-1 suggestion 1)', () => {
  const cspa = (family: UsDraft['family'], errors = {}) =>
    renderStep(
      immigrantDraft('US-FAMILY', { process: 'adjustment' }, { family }),
      7,
      'zh-CN',
      errors,
    );
  // Before a number is entered, the label and the descriptions name the choice.
  const choosing = cspa({}, { 'us-family-cspaAge': 'us.error.required' });
  expect(choosing).toContain('for="us-family-cspaAge"');
  expect(choosing).toMatch(
    /<select id="us-family-cspaAge"[^>]*aria-describedby="us-family-cspaAge-hint us-family-cspaAge-error"/,
  );
  // Once entered, the label names the number and the choice keeps its own name.
  const entered = cspa({ cspaAge: 12 });
  expect(entered).toMatch(/<select id="us-family-cspaAge-mode" aria-label="/);
  expect(entered).toMatch(/<input id="us-family-cspaAge"/);
  // An older draft's blank entry shows as entering a number once reported.
  const blank = cspa(
    { cspaAge: '' as never },
    {
      'us-family-cspaAge': 'us.error.entered',
    },
  );
  expect(blank).toMatch(/<select id="us-family-cspaAge-mode" aria-label="/);
  expect(blank).toMatch(/<input id="us-family-cspaAge"[^>]*value=""/);
  // Date rows announce their errors, and each remove button names its row.
  const rows = renderStep(
    employmentDraft({
      permRecruitment: { advertisementDates: ['2026-01-05', ''] },
    }),
    8,
    'zh-CN',
    { 'us-employment-permRecruitment-advertisementDates-1': 'us.error.date' },
  );
  expect(rows).toMatch(
    /id="us-employment-permRecruitment-advertisementDates-1"[^>]*aria-describedby="us-employment-permRecruitment-advertisementDates-1-error"/,
  );
  expect(rows).toContain(
    `aria-label="${t('us.form.remove')} ${t('us.field.advertisementDates')} 2"`,
  );
});

test('opening a United States share link keeps the local draft and the skip link keeps the scenario (task 93 shared fix)', () => {
  expect(us.scenarioLinks).toBe(true);
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const local: UsDraft = {
    ...us.createDraft(),
    simulationDate: '2026-10-01',
    pathway: 'US-SPOUSE',
  };
  draftStorage(us, local);
  const page = readPageResult(us, 'zh-CN', encodeDraft(us, travelDraft()));
  expect(page.shared).toBe(true);
  expect(page.draft?.pathway).toBe('US-TRAVEL');
  expect(JSON.parse(storage.get('us-immigration-draft-v1')!)).toEqual(local);
  expect(draftStorage(us).draft).toEqual(local);
  // "Skip to main content" moves focus without replacing the #s= fragment.
  for (const sub of ['simulate', 'result', 'whatif']) {
    vi.mocked(usePathname).mockReturnValue(`/united-states/${sub}`);
    const html = render(
      <SiteShell>
        <main id="main" />
      </SiteShell>,
    );
    expect(html, sub).not.toContain('href="#main"');
    expect(html, sub).toMatch(/<button type="button"[^>]*>跳到主要内容/);
  }
});

test('a planned return is labelled as the return date, other pathways as the filing date (task 93 shared fix, review96-2 suggestion 2)', () => {
  const future = pathwayOf(travelDraft());
  expect(pathwayDate(future, us.earliestLabel)).toEqual({
    label: 'us.result.returnDate',
    date: '2026-12-20',
  });
  // A completed return has no date to show.
  expect(
    pathwayDate(pathwayOf(travelDraft('2026-11-10')), us.earliestLabel),
  ).toBeUndefined();
  for (const locale of ['zh-CN', 'en'] as const) {
    const label = t('us.result.returnDate', locale);
    const html = render(
      <ResultView
        country={us}
        result={us.run(travelDraft(), locale)}
        draft={travelDraft()}
      />,
      locale,
    );
    // Result facts and the gap summary both name the planned return.
    expect(html).toContain(`<dt>${label}</dt>`);
    expect(html).toContain(
      `${label}${locale === 'en' ? ': ' : '：'}2026-12-20`,
    );
    expect(html).not.toContain(t('result.earliest', locale));
  }
  // Filing pathways name the earliest filing date, also when approval leaves
  // the outcome open (review96-2 #2, suggestion 2).
  for (const id of [
    'US-NATURALIZATION',
    'US-SPOUSE',
    'US-MILITARY',
    'US-CONDITIONS',
    'US-FAMILY',
    'US-EMPLOYMENT',
    'US-ADJUSTMENT',
    'US-HUMANITARIAN',
  ])
    expect(earliestLabelFor({ id } as CountryPathway, us.earliestLabel)).toBe(
      'us.result.filingDate',
    );
  const filing = pathwayOf(conditionsDraft);
  expect(filing).toMatchObject({
    status: 'UNKNOWN',
    earliestDate: '2027-03-03',
  });
  const waiting: UsDraft = {
    ...failedEnglish,
    permanentResident: '2022-03-01',
    stateResidenceFrom: '2020-01-01',
    naturalization: {
      ...failedEnglish.naturalization,
      english: 'passed',
      lprResidenceYears: 4.7,
    },
  };
  expect(pathwayOf(waiting)).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2026-12-01',
  });
  for (const locale of ['zh-CN', 'en'] as const) {
    const label = t('us.result.filingDate', locale);
    const colon = locale === 'en' ? ': ' : '：';
    const html = (draft: UsDraft) =>
      render(
        <ResultView
          country={us}
          result={us.run(draft, locale)}
          draft={draft}
        />,
        locale,
      );
    // Result facts for an open outcome, and the gap summary while waiting.
    expect(html(conditionsDraft)).toContain(`<dt>${label}</dt>`);
    expect(html(waiting)).toContain(`${label}${colon}2026-12-01`);
    for (const draft of [conditionsDraft, waiting])
      expect(html(draft)).not.toContain(t('result.earliest', locale));
  }
});

test('checks are grouped as time, requirement, budget or information, and only the first two are gaps (task 93 shared fix)', () => {
  const kinds = (draft: UsDraft) =>
    Object.fromEntries(
      pathwayOf(draft).checks.map((check) => [check.id, check.kind]),
    );
  const notes = travelDraft();
  delete notes.travel!.registration;
  delete notes.travel!.feeForm;
  const consular = immigrantDraft('US-FAMILY', { process: 'consular' });
  for (const draft of [notes, naturalizationDraft, conditionsDraft, consular])
    for (const [id, kind] of Object.entries(kinds(draft)))
      expect(kind, id).toBe(
        id.startsWith('US-TIME-')
          ? 'time'
          : /^US-C4[45]-/.test(id)
            ? 'budget'
            : [
                  'US-C05-N648',
                  'US-C18-REGISTRATION',
                  'US-C19-ADDRESS',
                  'US-C19-REPLACEMENT',
                  'US-N400-EDITION',
                  'US-NVC-INTERVIEW',
                  'US-ISSUANCE-PAUSE',
                  'US-HOME-RESIDENCE-212E-APPLICATION',
                ].includes(id)
              ? 'information'
              : 'requirement',
      );
  expect(kinds(notes)['US-C44-TRAVEL-FORM']).toBe('budget');
  // The oath is an approval requirement asked on the N-400, not a step after
  // approval, so it stays a gap.
  expect(kinds(naturalizationDraft)['US-C12-OATH']).toBe('requirement');
  // Budget and procedural notes are not gaps; unmet time requirements are.
  expect(gapRules(pathwayOf(notes))).toEqual([]);
  const short = pathwayOf({
    ...naturalizationDraft,
    permanentResident: '2024-03-01',
  });
  expect(
    gapRules(short).find((rule) => rule.id === 'US-TIME-LPR'),
  ).toMatchObject({ kind: 'time', status: 'NOT_MET' });
  const html = render(
    <ResultView country={us} result={us.run(notes, 'zh-CN')} draft={notes} />,
  );
  for (const key of [
    'country.check.time',
    'country.check.budget',
    'country.check.information',
    'country.check.requirement',
  ] as const)
    expect(html, key).toContain(`· ${t(key)}`);
});

test('the policy page shows nested parameters by meaning and keeps years ungrouped (task 93 shared fix)', () => {
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<UnitedStatesPolicyPage />, locale);
    const row = (name: string) =>
      html.split(`data-parameter="${name}"`)[1].split('</tr></tbody>')[0];
    const label = (key: Parameters<typeof t>[0]) => t(key, locale);
    const list = locale === 'en' ? ', ' : '、';
    // A calendar year keeps its digits.
    expect(row('poverty')).toMatch(/>year<\/dt><dd>2026</);
    expect(html).not.toContain('2,026');
    // Exemption thresholds are a table with named columns.
    const exemptions = row('englishExemptions');
    expect(exemptions).toContain(`>${label('us.policy.minAge')}</th>`);
    expect(exemptions).toContain(`>${label('us.policy.minLprYears')}</th>`);
    expect(exemptions).not.toContain('>lprYears</th>');
    // Periods of hostilities have a start and an end column.
    const military = row('military');
    expect(military).toContain(`>${label('us.policy.periodStart')}</th>`);
    expect(military).toContain(`>${label('us.policy.periodEnd')}</th>`);
    expect(military).not.toContain(`1917-04-06${list}`);
    // H.R. 1 pairs are the amounts before and from the adjustment date.
    const hr1 = row('hr1Fees');
    expect(hr1).toContain(
      label('us.policy.before').replace('{date}', '2026-10-16'),
    );
    expect(hr1).toContain(
      label('us.policy.from').replace('{date}', '2026-10-16'),
    );
    expect(hr1).toContain('USD 1,050');
    expect(hr1).not.toContain(`102${list}105`);
    // Fee tables carry the currency and the filing channel.
    const fees = row('fees');
    expect(fees).toContain('USD 1,440');
    expect(fees).toContain(label('us.policy.paper'));
    expect(fees).toContain(label('us.policy.online'));
    expect(fees).toMatch(/>smallEmployerMax<\/dt><dd>25</);
    expect(row('consularFees')).toContain('USD 325');
    expect(row('eb5Fees')).toContain('USD 7,615');
    // Ground lists name the INA paragraph.
    expect(row('otherImmigrationGrounds')).toContain('INA 212(a)(5)(A)(i)');
    expect(row('sijAdmissionExemptions')).toContain('INA 212(a)(4)');
    expect(html).not.toContain('undefined');
  }
});

test('the policy table gives the current maximum registration fines and cites the USCIS page', () => {
  const html = render(<UnitedStatesPolicyPage />, 'en');
  for (const [name, fines, heading] of [
    [
      'registration',
      ['carryFineUsd', 'registrationFineUsd'],
      'Criminal Penalties for Failure to Carry Evidence of Registration',
    ],
    ['address', ['fineUsd'], 'Address Updates'],
  ] as const) {
    const row = html.split(`data-parameter="${name}"`)[1].split('</tr>')[0];
    for (const fine of fines) expect(row).toContain(`${fine} 5,000, `);
    expect(row).toContain('href="https://www.uscis.gov/alienregistration"');
    expect(row).toContain(heading);
  }
});

test('task 166: the EB-5 policy note distinguishes postmarks and annual regional center fees', () => {
  const en = render(<UnitedStatesPolicyPage />, 'en');
  const zh = render(<UnitedStatesPolicyPage />, 'zh-CN');
  expect(en).toContain('apply by postmark date');
  expect(en).toContain('separate annual fee by fiscal year');
  expect(zh).toContain('按邮戳日期适用新费率');
  expect(zh).toContain('区域中心另有按财政年度缴交的年费');
});

// Replay the links from before the EB-5 filing-date changes.
const review166FeeRanges: Record<string, [string, string]> = {
  'I-829 separate on the effective date': ['3,750', '5,000'],
  'I-829 separate without a principal date': ['3,750', '5,000'],
  'I-829 paper receipt crosses the switch': ['3,750', '5,000'],
  'I-829 same-side receipt after the switch': ['3,750', '5,000'],
  'I-526E initial after the rule': ['4,675', '8,950'],
  'I-526 standalone after the rule': ['3,675', '7,615'],
};
test.each(review166Inputs)(
  'baseline us / EB-5 old share assessment / $name',
  ({ name, link }) => {
    const separate = name === 'I-829 separate on the effective date';
    const range = review166FeeRanges[name];
    const ambiguous = name === 'EB-5 legacy amendment answer after the rule';
    const { result } = readPageResult(us, 'en', link);
    const pathway = result?.columns[0].pathways[0] as UsFullPathway | undefined;
    expect(pathway).toBeDefined();
    if (separate) {
      expect(pathway).toMatchObject({
        status: 'MET',
        approvalStatus: 'MET',
        earliestDate: '2026-11-30',
        approvalEarliestDate: '2026-11-30',
      });
      expect(
        pathway!.checks.find(({ id }) => id === 'US-TIME-CONDITIONS-FILING')
          ?.status,
      ).toBe('MET');
    }
    const fee = pathway!.checks.find(
      ({ id }) => id === 'US-C44-I829' || id === 'US-C44-EB5-PETITION',
    );
    if (range) {
      const [old, current] = range;
      expect(fee).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          new RegExp(`postmark.*USD ${old}.*USD ${current}`),
        ),
      });
    } else if (ambiguous) {
      expect(fee).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          /I-526E.*USD 7,775.*I-527.*USD 10,330/,
        ),
      });
      expect(fee?.explanation).toContain('USD 3,675');
    }
    expectBaseline(assessment(result!));
  },
);

test('review166-1: the regional center amendment questions and share distinguish I-527', () => {
  const baseline = review166Inputs.find(
    ({ name }) => name === 'EB-5 legacy amendment answer after the rule',
  )!;
  const legacy = decodeDraft(us, baseline.link)!;
  const draft: UsDraft = {
    ...legacy,
    fees: {
      ...legacy.fees,
      eb5AmendmentForm: 'i527',
      eb5FilingOn: '2026-11-30',
    },
  };
  const html = (draft: UsDraft, locale: 'zh-CN' | 'en') =>
    renderStep(draft, 13, locale);
  expect(html(draft, 'en')).toContain(
    'I-527 (amendment to a qualifying legacy I-526)',
  );
  expect(html(draft, 'zh-CN')).toContain('I-527（特定旧版 I-526 修订）');
  expect(html(draft, 'en')).toContain(
    'their regional center is terminated or their new commercial enterprise (NCE) or job-creating entity (JCE) is debarred',
  );
  expect(html(draft, 'zh-CN')).toContain(
    '区域中心被终止指定，或新商业企业（NCE）或创造就业实体（JCE）被取消资格',
  );
  const standalone: UsDraft = {
    ...draft,
    employment: { category: 'eb5', investment: { regionalCenter: false } },
  };
  expect(html(standalone, 'en')).not.toContain('us-fees-eb5Amendment');
  const { result } = readPageResult(us, 'en', encodeDraft(us, draft));
  expect(
    result?.columns[0].pathways[0].checks.find(
      ({ id }) => id === 'US-C44-EB5-PETITION',
    ),
  ).toMatchObject({
    status: 'MET',
    title: 'I-527 fee',
    explanation: 'Scheduled form fee: USD 10,330.',
  });
});

test('review166-2: shared EB-5 results use the petition’s own postmark', () => {
  const baseline = review166Inputs.find(
    ({ name }) => name === 'EB-5 legacy amendment answer after the rule',
  )!;
  const legacy = decodeDraft(us, baseline.link)!;
  const draft: UsDraft = {
    ...legacy,
    simulationDate: '2026-12-01',
    admission: { ...legacy.admission, process: 'adjustment' },
    fees: { ...legacy.fees, eb5AmendmentForm: 'i527' },
  };
  for (const [locale, i485, eb5] of [
    ['en', 'I-485 filing or postmark date', 'Postmark date for this EB-5 form'],
    ['zh-CN', 'I-485 递交或邮戳日期', '本次 EB-5 表格的邮戳日期'],
  ] as const) {
    const html = renderStep(draft, 13, locale);
    expect(html).toContain(i485);
    expect(html).toContain(eb5);
  }
  const fee = (input: UsDraft) =>
    readPageResult(
      us,
      'en',
      encodeDraft(us, input),
    ).result?.columns[0].pathways[0].checks.find(
      ({ id }) => id === 'US-C44-EB5-PETITION',
    );
  const withI485Receipt: UsDraft = {
    ...draft,
    admission: {
      ...draft.admission,
      process: 'adjustment',
      i485FiledOn: '2025-02-01',
    },
    fees: { ...draft.fees, i485FeeFilingOn: '2025-01-30' },
  };
  expect(fee(draft)).toMatchObject({
    status: 'UNKNOWN',
    title: 'I-527 fee',
    explanation: expect.stringMatching(/postmark.*USD 10,330.*no earlier fee/),
  });
  expect(fee(withI485Receipt)).toEqual(fee(draft));
  expect(
    fee({
      ...withI485Receipt,
      fees: { ...withI485Receipt.fees, eb5FilingOn: '2026-11-30' },
    }),
  ).toMatchObject({
    status: 'MET',
    explanation: 'Scheduled form fee: USD 10,330.',
  });
});

test.each(review1663Inputs)(
  'baseline us / EB-5 and HR-1 old draft and share / $name',
  ({ name, draft, link }) => {
    const storage = new Map([
      ['us-immigration-draft-v1', JSON.stringify(draft)],
    ]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, json: string) => storage.set(key, json),
    });
    const saved = readPageResult(us, 'en').result;
    const shared = readPageResult(us, 'en', link).result;
    for (const result of [saved, shared]) {
      const pathway = result?.columns[0].pathways[0] as UsFullPathway;
      expect(pathway).toBeDefined();
      expect(pathway.earliestDate).toBeUndefined();
      expect(pathway.approvalEarliestDate).toBeUndefined();
      if (name === 'mixed EB-5 and I-485 date')
        expect(
          pathway.checks.find(({ id }) => id === 'US-C44-EB5-PETITION'),
        ).toMatchObject({
          status: 'UNKNOWN',
          explanation: expect.stringMatching(/postmark.*USD 4,675.*USD 8,950/),
        });
      if (draft.fees?.hr1 === 'asylum-annual')
        expect(
          pathway.checks.find(({ id }) => id === 'US-C44-HR1'),
        ).toMatchObject({
          status: 'UNKNOWN',
          explanation: expect.stringMatching(
            /USCIS notice.*amount and due date/,
          ),
        });
    }
    expectBaseline(
      mergeEqual({ saved: assessment(saved!), shared: assessment(shared!) }),
    );
  },
);

test.each([
  {
    regional: false,
    amendment: undefined,
    form: undefined,
    postmark: '2026-11-27',
    amount: '3,675',
  },
  {
    regional: true,
    amendment: false,
    form: undefined,
    postmark: '2026-11-27',
    amount: '4,675',
  },
  {
    regional: true,
    amendment: true,
    form: 'i526e',
    postmark: '2026-11-27',
    amount: '3,675',
  },
  {
    regional: true,
    amendment: true,
    form: 'i527',
    postmark: '2026-12-01',
    amount: '10,330',
  },
] as const)(
  'review166-3: EB-5 postmark survives both method switches ($amount)',
  (entry) => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, json: string) => storage.set(key, json),
    });
    const initial = immigrantDraft(
      'US-EMPLOYMENT',
      {
        process: 'adjustment',
        petitionStatus: 'approved',
        petitionFiledOn: '2026-11-25',
        i485FiledOn: '2026-12-01',
        i485DecisionOn: '2027-02-01',
        i693SignedOn: '2026-11-29',
      },
      {
        completed: true,
        simulationDate: '2026-12-01',
        employment: {
          category: 'eb5',
          investment: { regionalCenter: entry.regional },
        },
        fees: {
          channel: 'paper',
          relief: 'none',
          i485FeeFilingOn: '2026-12-01',
          eb5FilingOn: entry.postmark,
          eb5Amendment: entry.amendment,
          eb5AmendmentForm: entry.form,
          hr1: 'work-initial',
          hr1FilingOn: '2026-10-15',
        },
      },
    );
    const saveAndRead = (draft: UsDraft) => {
      draftStorage(us, draft);
      return draftStorage(us).draft!;
    };
    const check = (draft: UsDraft) => {
      const { admission } = draft;
      const adjustment = admission?.process === 'adjustment';
      for (const [prefix, steps] of [
        ['us-fees', [13]],
        ['us-admission', [10, 12]],
      ] as const) {
        const html = steps
          .map((step) => renderStep(draft, step, 'en'))
          .join('');
        const visible = (name: string) =>
          html.includes(`id="${prefix}-${name}"`);
        const names =
          prefix === 'us-fees'
            ? [
                ['eb5FilingOn', true],
                ['i485FeeFilingOn', adjustment],
                ['hr1FilingOn', true],
              ]
            : [
                ['petitionFiledOn', true],
                ['i485FiledOn', adjustment],
                ['i485DecisionOn', adjustment],
                ['i693SignedOn', adjustment],
                ['interviewOn', !adjustment],
                ['nvcFilingOpensOn', !adjustment],
                ['visaDecisionOn', !adjustment],
              ];
        for (const [name, shown] of names)
          expect(visible(String(name)), String(name)).toBe(shown);
      }
      const linked = decodeDraft(us, encodeDraft(us, draft), true)!;
      expect(linked.fees?.eb5FilingOn).toBe(entry.postmark);
      expect(linked.fees?.hr1FilingOn).toBe('2026-10-15');
      expect(linked.fees?.i485FeeFilingOn).toBe(
        adjustment ? '2026-12-01' : undefined,
      );
      const request = unitedStatesRequest(linked, 'en');
      expect(request.fees?.eb5FilingOn).toBe(entry.postmark);
      expect(request.fees?.filingOn).toBe(
        adjustment ? '2026-12-01' : undefined,
      );
      expect(request.admission?.petitionFiledOn).toBe('2026-11-25');
      expect(request.admission?.i485FiledOn).toBe(
        adjustment ? '2026-12-01' : undefined,
      );
      expect(request.admission?.i693SignedOn).toBe(
        adjustment ? '2026-11-29' : undefined,
      );
      expect(request.admission?.decisionOn).toBe(
        adjustment ? '2027-02-01' : admission?.visaDecisionOn,
      );
      expect(request.admission?.interviewOn).toBe(
        adjustment ? undefined : admission?.interviewOn,
      );
      expect(request.admission?.nvcFilingOpensOn).toBe(
        adjustment ? undefined : admission?.nvcFilingOpensOn,
      );
      const fee = (value: UsDraft) =>
        pathwayOf(value, 'en').checks.find(
          ({ id }) => id === 'US-C44-EB5-PETITION',
        );
      expect(fee(linked)).toMatchObject({
        status: 'MET',
        explanation: `Scheduled form fee: USD ${entry.amount}.`,
      });
      expect(fee(linked)).toEqual(fee(draft));
      expect(
        pathwayOf(linked, 'en').checks.find(({ id }) => id === 'US-C44-HR1')
          ?.explanation,
      ).toBe('Scheduled form fee: USD 560.');
    };
    check(initial);
    const consular = saveAndRead({
      ...initial,
      admission: { ...initial.admission, process: 'consular' },
    });
    expect(
      unitedStatesRequest(consular, 'en').admission?.decisionOn,
    ).toBeUndefined();
    check(consular);
    const entered = saveAndRead({
      ...consular,
      admission: {
        ...consular.admission,
        visaDecisionOn: '2027-04-01',
        interviewOn: '2027-03-15',
        nvcFilingOpensOn: '2027-01-15',
      },
    });
    check(entered);
    const returned = saveAndRead({
      ...entered,
      admission: { ...entered.admission, process: 'adjustment' },
    });
    check(returned);
    expect(returned.admission?.visaDecisionOn).toBe('2027-04-01');
    expect(returned.fees?.i485FeeFilingOn).toBe('2026-12-01');
  },
);

test.each([
  { hr1: 'asylum-initial', amount: 100 },
  { hr1: 'asylum-annual', detail: /USCIS notice.*amount and due date/ },
  { hr1: 'work-initial', amount: 560, current: 570 },
  { hr1: 'work-renewal-asylum', amount: 275 },
  { hr1: 'work-renewal-other', amount: 280 },
  { hr1: 'tps', amount: 510, current: 520 },
  { hr1: 'sij', amount: 250 },
  { hr1: 'parole', detail: /actual grant of parole.*confirm whether/ },
  {
    hr1: 'parole',
    exception: false,
    detail: /actual grant of parole.*other exceptions/,
  },
  { hr1: 'parole', exception: true, amount: 0 },
  { hr1: 'i94', amount: 24 },
] as const)(
  'review166-4: H.R. 1 date applicability for $hr1 ($exception)',
  (entry) => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    const takesDate = 'current' in entry;
    const exception = 'exception' in entry ? entry.exception : undefined;
    const date = '2026-10-15';
    for (const process of ['adjustment', 'consular'] as const) {
      const draft = immigrantDraft(
        'US-FAMILY',
        { process },
        {
          completed: true,
          simulationDate: '2026-12-01',
          dateOfBirth: '1990-05-01',
          family: { petitioner: 'citizen', relationship: 'spouse' },
          fees: {
            channel: 'paper',
            hr1: entry.hr1,
            hr1FilingOn: date,
            paroleGrantedOn: '2026-10-10',
            paroleAdjustmentReturnOn: '2026-10-10',
            paroleAdjustmentReturn: entry.hr1 === 'parole' ? exception : true,
          },
        },
      );
      const html = renderStep(draft, 13, 'en');
      expect(html.includes('id="us-fees-hr1FilingOn"')).toBe(takesDate);
      expect(html.includes('id="us-fees-paroleAdjustmentReturn"')).toBe(
        entry.hr1 === 'parole',
      );
      expect(html.includes('id="us-fees-paroleGrantedOn"')).toBe(
        entry.hr1 === 'parole',
      );

      draftStorage(us, draft);
      const local = draftStorage(us).draft!;
      expect(local.completed).toBe(true);
      expect(local.fees?.hr1FilingOn).toBe(date);
      const linked = decodeDraft(us, encodeDraft(us, local), true)!;
      expect(linked.fees?.hr1FilingOn).toBe(takesDate ? date : undefined);
      expect(linked.fees?.paroleAdjustmentReturn).toBe(exception);
      expect(linked.fees?.paroleAdjustmentReturnOn).toBe(
        exception === undefined ? undefined : '2026-10-10',
      );
      expect(linked.fees?.paroleGrantedOn).toBe(
        entry.hr1 === 'parole' ? '2026-10-10' : undefined,
      );
      expect(unitedStatesRequest(local, 'en').fees?.hr1FilingOn).toBe(
        takesDate ? date : undefined,
      );

      const fee = (value: UsDraft, locale: 'en' | 'zh-CN' = 'en') =>
        pathwayOf(value, locale).checks.find(({ id }) => id === 'US-C44-HR1');
      expect(fee(linked)).toEqual(fee(local));
      expect(fee(local)).toMatchObject(
        entry.detail
          ? {
              status: 'UNKNOWN',
              explanation: expect.stringMatching(entry.detail),
            }
          : {
              status: 'MET',
              explanation: `Scheduled form fee: USD ${entry.amount}.`,
            },
      );
      if (entry.detail)
        expect(fee(local, 'zh-CN')?.explanation).toMatch(
          /个别缴费通知|实际获准假释/,
        );
      if (takesDate) {
        expect(
          fee({ ...local, fees: { ...local.fees, hr1FilingOn: undefined } })
            ?.explanation,
        ).toBe(`Scheduled form fee: USD ${entry.current}.`);
      } else {
        draftStorage(us, {
          ...local,
          fees: { ...local.fees, hr1: 'work-initial' },
        });
        const switched = draftStorage(us).draft!;
        expect(unitedStatesRequest(switched, 'en').fees?.hr1FilingOn).toBe(
          date,
        );
        expect(fee(switched)?.explanation).toBe('Scheduled form fee: USD 560.');
        draftStorage(us, {
          ...switched,
          fees: { ...switched.fees, hr1: entry.hr1 },
        });
        const returned = draftStorage(us).draft!;
        expect(returned.fees?.hr1FilingOn).toBe(date);
        expect(fee(returned)).toEqual(fee(local));
      }
    }
  },
);

test.each([true, false])(
  'parole confirmation %s follows the grant date through editing and sharing',
  (answer) => {
    const first = '2025-10-16';
    const second = '2026-11-18';
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    const start = immigrantDraft(
      'US-FAMILY',
      { process: 'adjustment' },
      {
        completed: true,
        simulationDate: '2026-12-01',
        dateOfBirth: '1990-05-01',
        family: { petitioner: 'citizen', relationship: 'spouse' },
        fees: { hr1: 'parole' },
      },
    );
    // An answer given in the questionnaire; the draft stays finished, as the
    // result pages read it.
    const change = (
      draft: UsDraft,
      name: string,
      value: string | boolean,
    ): UsDraft => ({
      ...editAnswer(
        draft,
        `us-fees-${name}`,
        typeof value === 'boolean' ? (value ? 'yes' : 'no') : value,
      ),
      completed: draft.completed,
    });
    const questions = (draft: UsDraft, locale: 'en' | 'zh-CN' = 'en') =>
      renderStep(draft, 13, locale);
    const fee = (draft: UsDraft) =>
      pathwayOf(draft, 'en').checks.find(({ id }) => id === 'US-C44-HR1');
    expect(questions(start)).not.toContain(
      'id="us-fees-paroleAdjustmentReturn"',
    );
    const dated = change(start, 'paroleGrantedOn', first);
    expect(questions(dated)).toContain(
      'lawful applicant for adjustment of status under INA §245 at the time',
    );
    expect(questions(dated, 'zh-CN')).toContain('临时旅行后返美时获准假释');
    const confirmed = change(dated, 'paroleAdjustmentReturn', answer);
    expect(confirmed.fees?.paroleAdjustmentReturnOn).toBe(first);
    expect(fee(confirmed)?.status).toBe(answer ? 'MET' : 'UNKNOWN');
    const selected = (value: string) =>
      new RegExp(
        `id="us-fees-paroleAdjustmentReturn"[^>]*>.*?<option value="${value}" selected=""`,
      );
    expect(questions(confirmed)).toMatch(selected(answer ? 'yes' : 'no'));

    const before = '2025-10-15';
    draftStorage(us, change(confirmed, 'paroleGrantedOn', before));
    const historical = draftStorage(us).draft!;
    expect(historical.fees).toMatchObject({
      paroleGrantedOn: before,
      paroleAdjustmentReturnOn: first,
      paroleAdjustmentReturn: answer,
    });
    expect(questions(historical)).toContain('id="us-fees-paroleGrantedOn"');
    expect(questions(historical)).not.toContain(
      'id="us-fees-paroleAdjustmentReturn"',
    );
    const historicalLink = decodeDraft(us, encodeDraft(us, historical), true)!;
    expect(historicalLink.fees).toHaveProperty('paroleGrantedOn', before);
    expect(historicalLink.fees).not.toHaveProperty('paroleAdjustmentReturn');
    expect(historicalLink.fees).not.toHaveProperty('paroleAdjustmentReturnOn');
    expect(fee(historical)).toMatchObject({ applicable: false });
    expect(fee(historicalLink)).toEqual(fee(historical));
    expect(fee(change(historical, 'paroleGrantedOn', first))).toEqual(
      fee(confirmed),
    );

    draftStorage(us, change(confirmed, 'paroleGrantedOn', second));
    const local = draftStorage(us).draft!;
    expect(local.fees).toMatchObject({
      paroleGrantedOn: second,
      paroleAdjustmentReturnOn: first,
      paroleAdjustmentReturn: answer,
    });
    expect(questions(local)).toMatch(selected(''));
    expect(fee(local)?.explanation).toContain('confirm whether');
    const linked = decodeDraft(us, encodeDraft(us, local), true)!;
    expect(linked.fees).toHaveProperty('paroleGrantedOn', second);
    expect(linked.fees).not.toHaveProperty('paroleAdjustmentReturn');
    expect(linked.fees).not.toHaveProperty('paroleAdjustmentReturnOn');
    expect(fee(linked)).toEqual(fee(local));
    expect(fee(change(local, 'paroleGrantedOn', first))).toEqual(
      fee(confirmed),
    );
    expect(fee(change(local, 'paroleAdjustmentReturn', true))?.status).toBe(
      'MET',
    );
    const switched = change(local, 'hr1', 'tps');
    expect(questions(switched)).not.toContain('id="us-fees-paroleGrantedOn"');
    const switchedLink = decodeDraft(us, encodeDraft(us, switched), true)!;
    expect(switchedLink.fees).not.toHaveProperty('paroleGrantedOn');
    expect(switchedLink.fees).not.toHaveProperty('paroleAdjustmentReturn');
  },
);

test.each(['marriage', 'none'] as const)(
  'parole grant evidence follows the removal-of-conditions fee assessment for %s',
  (conditional) => {
    const date = '2026-10-21';
    const draft: UsDraft = {
      ...conditionsDraft,
      conditional,
      fees: {
        ...conditionsDraft.fees,
        hr1: 'parole',
        paroleGrantedOn: date,
        paroleAdjustmentReturnOn: date,
        paroleAdjustmentReturn: true,
      },
    };
    const html = renderStep(draft, 13, 'en');
    const linked = decodeDraft(us, encodeDraft(us, draft), true)!;
    const fee = (value: UsDraft) =>
      pathwayOf(value, 'en').checks.find(({ id }) => id === 'US-C44-HR1');
    const active = conditional === 'marriage';
    for (const field of [
      'paroleGrantedOn',
      'paroleAdjustmentReturn',
    ] as const) {
      expect(html.includes(`id="us-fees-${field}"`)).toBe(active);
      expect(linked.fees?.[field]).toBe(
        active ? draft.fees?.[field] : undefined,
      );
    }
    expect(fee(draft)?.status).toBe(active ? 'MET' : undefined);
    expect(fee(linked)).toEqual(fee(draft));
  },
);

test.each([
  {
    regionalCenter: undefined,
    eb5Amendment: undefined,
    channel: 'paper',
    active: false,
  },
  {
    regionalCenter: true,
    eb5Amendment: undefined,
    channel: 'paper',
    active: false,
  },
  {
    regionalCenter: true,
    eb5Amendment: false,
    channel: 'online',
    active: false,
  },
  { regionalCenter: true, eb5Amendment: false, channel: 'paper', active: true },
  {
    regionalCenter: false,
    eb5Amendment: undefined,
    channel: undefined,
    active: true,
  },
] as const)(
  'review166-3: EB-5 postmark applies with $regionalCenter, $eb5Amendment, $channel',
  (entry) => {
    for (const process of ['adjustment', 'consular'] as const) {
      const draft = immigrantDraft(
        'US-EMPLOYMENT',
        { process, petitionStatus: 'approved' },
        {
          employment: {
            category: 'eb5',
            investment: { regionalCenter: entry.regionalCenter },
          },
          fees: {
            channel: entry.channel,
            eb5Amendment: entry.eb5Amendment,
            eb5FilingOn: '2026-11-27',
          },
        },
      );
      const linked = decodeDraft(us, encodeDraft(us, draft))!;
      expect(linked.fees?.eb5FilingOn).toBe(
        entry.active ? '2026-11-27' : undefined,
      );
      expect(us.decodeDraft(draft)?.fees?.eb5FilingOn).toBe('2026-11-27');
      expect(
        pathwayOf(linked).checks.find(({ id }) => id === 'US-C44-EB5-PETITION')
          ?.status,
      ).toBe(entry.active ? 'MET' : 'UNKNOWN');
    }
  },
);

test('amounts in result explanations are grouped (review96-1 suggestion 3)', () => {
  const draft = immigrantDraft(
    'US-FAMILY',
    { process: 'adjustment' },
    {
      dateOfBirth: '1990-05-01',
      family: { petitioner: 'citizen', relationship: 'spouse' },
      support: { household: { region: 'contiguous', size: 2 } },
      fees: { channel: 'paper', relief: 'none' },
    },
  );
  for (const locale of ['zh-CN', 'en'] as const) {
    const checks = pathwayOf(draft, locale).checks;
    const explanation = (id: string) =>
      checks.find((check) => check.id === id)?.explanation;
    expect(explanation('US-C44-I485')).toContain('USD 1,440');
    for (const check of checks)
      expect(check.explanation, check.id).not.toMatch(/USD \d{4}/);
  }
});

storedReadbackCases(us, () => structuredClone(naturalizationDraft), {
  // recheck 93: a trip that is not a record
  'a trip is null': (draft) => {
    draft.trips = [null];
  },
});

// Proclamation 10998 (SRC-280): consular immigrant visas ask whether the
// nationality is on the list, never the nationality itself (task 147).
test('the entry suspension question asks only about the list and old drafts read it as unanswered (task 147)', () => {
  const { full, partial } =
    unitedStatesFull2026_11.values.entrySuspension.value;
  // The English list names exactly the countries in the proclamation.
  const named = /^Listed countries: (.+?)\. Also/.exec(
    usFormEn['us.hint.entrySuspensionCovered'],
  )![1];
  expect(named.split(', ').sort()).toEqual([...full, ...partial].sort());
  expect(usFormZh['us.hint.entrySuspensionCovered']).toContain('津巴布韦');
  const processNames = usStepDefinitions
    .find((definition) => definition.title === 'process')!
    .sections.flatMap((section) => section.fields.map((field) => field.name));
  expect(processNames).toEqual(
    expect.arrayContaining([
      'entrySuspensionCovered',
      'entrySuspensionException',
    ]),
  );
  expect(processNames.join(' ')).not.toMatch(/nationality|citizenship/i);

  // A completed consular draft or link saved before the question existed
  // still opens, and the suspension stays to be confirmed.
  const saved = immigrantDraft(
    'US-FAMILY',
    { process: 'consular', decisionOn: '2026-12-10' },
    {
      completed: true,
      family: { petitioner: 'citizen', relationship: 'spouse' },
    },
  );
  const migrated: UsDraft = {
    ...saved,
    admission: { process: 'consular', visaDecisionOn: '2026-12-10' },
  };
  expect(us.decodeDraft(saved, true)).toEqual(migrated);
  expect(decodeDraft(us, encodeDraft(us, saved))).toEqual(migrated);
  const suspension = (draft: UsDraft) =>
    pathwayOf(draft, 'en').checks.find(
      (check) => check.id === 'US-ENTRY-SUSPENSION',
    );
  expect(suspension(saved)?.status).toBe('UNKNOWN');

  // The exception is asked, kept and assessed only for a listed national.
  const answered = (
    admission: Partial<NonNullable<UsDraft['admission']>>,
  ): UsDraft => ({
    ...migrated,
    admission: { ...migrated.admission, ...admission },
  });
  const notListed = answered({
    entrySuspensionCovered: false,
    entrySuspensionException: 'no-exception',
  });
  expect(us.activeAnswers!(notListed).admission).not.toHaveProperty(
    'entrySuspensionException',
  );
  expect(suspension(notListed)?.status).toBe('MET');
  const listed = answered({
    entrySuspensionCovered: true,
    entrySuspensionException: 'no-exception',
  });
  expect(decodeDraft(us, encodeDraft(us, listed))).toEqual(listed);
  expect(suspension(listed)?.status).toBe('NOT_MET');
  expect((pathwayOf(listed, 'en') as UsFullPathway).approvalStatus).toBe(
    'NOT_MET',
  );
  expect(suspension(answered({ entrySuspensionCovered: true }))?.status).toBe(
    'UNKNOWN',
  );
  expect(
    us.decodeDraft(
      answered({
        entrySuspensionCovered: true,
        entrySuspensionException: 'family' as never,
      }),
    ),
  ).toBeUndefined();
  // Adjustment of status inside the United States does not ask or check it.
  const adjustment: UsDraft = {
    ...listed,
    admission: { ...listed.admission, process: 'adjustment' },
  };
  expect(us.activeAnswers!(adjustment).admission).not.toHaveProperty(
    'entrySuspensionCovered',
  );
  expect(suspension(adjustment)).toBeUndefined();
});

test('the policy page shows the entry suspension rule, list and change (task 147)', () => {
  const html = render(<UnitedStatesPolicyPage />, 'en');
  expect(html).toContain('US-ENTRY-SUSPENSION');
  expect(html).toContain('Proclamation 10998 entry suspension');
  expect(html).toContain('nationals of 39 countries');
  expect(html).toContain(
    'holding a valid U.S. visa when the proclamation took effect are outside its scope',
  );
  expect(html).toContain('earliest possible issuance date as a lower bound');
  expect(html).toContain('Zimbabwe');
});

// review147-1: the question is asked only while the proclamation can apply,
// stores only whether an exception applies, and lists every exception.
test('the entry suspension follows the earliest possible decision and keeps only whether an exception applies (review147-1)', () => {
  const draft = (admission: NonNullable<UsDraft['admission']>): UsDraft =>
    immigrantDraft('US-FAMILY', admission, {
      simulationDate: '2025-12-01',
      completed: true,
      family: { petitioner: 'citizen', relationship: 'spouse' },
    });
  const answers = {
    process: 'consular',
    entrySuspensionCovered: true,
    entrySuspensionException: 'no-exception',
  } as const;
  // #4: a decision known to fall before the effective date asks nothing.
  const early = draft({ ...answers, decisionOn: '2025-12-20' });
  expect(us.activeAnswers!(early).admission).not.toHaveProperty(
    'entrySuspensionCovered',
  );
  expect(decodeDraft(us, encodeDraft(us, early))?.admission).not.toHaveProperty(
    'entrySuspensionException',
  );
  // #1: an interview after the effective date asks and checks it.
  const later = draft({ ...answers, interviewOn: '2026-01-05' });
  expect(us.activeAnswers!(later).admission).toMatchObject(answers);
  const check = (value: UsDraft) =>
    pathwayOf(value, 'en').checks.find(
      (item) => item.id === 'US-ENTRY-SUSPENSION',
    )!;
  expect(check(later).status).toBe('NOT_MET');
  // #2: moving the decision onto the effective date is a new gap.
  const before = draft({ ...answers, decisionOn: '2025-12-31' });
  const after = draft({ ...answers, decisionOn: '2026-01-01' });
  const diff = diffPathways(pathwayOf(before, 'en'), pathwayOf(after, 'en'));
  expect(diff.becameUnmet.map((item) => item.id)).toContain(
    'US-ENTRY-SUSPENSION',
  );
  expect(diff.stillUnmet.map((item) => item.id)).not.toContain(
    'US-ENTRY-SUSPENSION',
  );
  // #3 and risks: the hint lists every exception in §§6 and 8, including
  // athletes and asylees, and says how to answer when one also holds.
  for (const locale of [usFormZh, usFormEn])
    expect(locale['us.hint.entrySuspensionException']).toMatch(
      /§6\(b\)\(iv\)[\s\S]*§8\(d\)/,
    );
  expect(usFormEn['us.hint.entrySuspensionException']).toContain('athlete');
  expect(usFormEn['us.hint.entrySuspensionException']).toContain('asylum');
  expect(usFormEn['us.hint.entrySuspensionException']).toContain(
    'choose “An exception applies”',
  );
});

// review147-2
test('an unrecognised exception value reads the same way from local storage, the questionnaire and a link (review147-2 #1)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const saved = immigrantDraft(
    'US-FAMILY',
    {
      process: 'consular',
      decisionOn: '2026-12-10',
      entrySuspensionCovered: true,
      entrySuspensionException: 'other-passport' as never,
    },
    {
      completed: true,
      family: { petitioner: 'citizen', relationship: 'spouse' },
    },
  );
  // The questionnaire cannot read the value and starts afresh; neither a
  // link nor the local result page assesses it.
  expect(us.decodeDraft(saved)).toBeUndefined();
  expect(decodeDraft(us, encodeDraft(us, saved))).toBeUndefined();
  expect(
    readPageResult(us, 'en', encodeDraft(us, saved)).result,
  ).toBeUndefined();
  storage.set('us-immigration-draft-v1', JSON.stringify(saved));
  expect(readPageResult(us, 'en').result).toBeUndefined();
  // The shared readback check (task 129) rejects it before the module's own
  // restore; the saved value stays until the questionnaire is edited.
  expect(draftStorage(us)).toMatchObject({ draft: undefined, rejected: true });
  expect(storage.get('us-immigration-draft-v1')).toBe(JSON.stringify(saved));
  // A valid answer still reads alike from all three.
  const valid: UsDraft = {
    ...saved,
    admission: {
      ...saved.admission,
      entrySuspensionException: 'exception-applies',
    },
  };
  storage.set('us-immigration-draft-v1', JSON.stringify(valid));
  const status = (draft?: UsDraft) =>
    draft &&
    pathwayOf(draft, 'en').checks.find(
      (check) => check.id === 'US-ENTRY-SUSPENSION',
    )?.status;
  expect(status(us.decodeDraft(valid))).toBe('MET');
  expect(status(decodeDraft(us, encodeDraft(us, valid)))).toBe('MET');
  expect(
    readPageResult(us, 'en').result?.columns[0].pathways[0].checks.find(
      (check) => check.id === 'US-ENTRY-SUSPENSION',
    )?.status,
  ).toBe('MET');
});

// task 195: the 10998 exception, an older answer, refuses a blank string as
// the 10949 exception does. The questionnaire has always omitted a blank one.
const suspensionCases = {
  entrySuspensionException: {
    simulationDate: '2026-11-21',
    admission: { visaDecisionOn: '2026-12-10', entrySuspensionCovered: true },
  },
  entrySuspension10949Exception: {
    simulationDate: '2025-12-01',
    admission: {
      visaDecisionOn: '2025-12-31',
      entrySuspension10949Covered: true,
    },
  },
} as const;
const suspensionDraft = (
  field: keyof typeof suspensionCases,
  exception: NonNullable<UsDraft['admission']>['entrySuspensionException'],
  completed: boolean,
) =>
  immigrantDraft(
    'US-FAMILY',
    {
      process: 'consular',
      ...suspensionCases[field].admission,
      [field]: exception,
    },
    {
      simulationDate: suspensionCases[field].simulationDate,
      completed,
      family: { petitioner: 'citizen', relationship: 'spouse' },
    },
  );
const stubStorage = () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  return storage;
};

test.each([
  ['entrySuspensionException', true],
  ['entrySuspensionException', false],
  ['entrySuspension10949Exception', true],
  ['entrySuspension10949Exception', false],
] as const)(
  'a blank %s is refused from #s, #draft and the local draft (finished: %s, task 195)',
  (field, completed) => {
    const storage = stubStorage();
    const blank = suspensionDraft(field, '' as never, completed);
    const link = encodeDraft(us, blank);
    // The question is shown, so the link carries the blank answer.
    expect(
      JSON.parse(Buffer.from(link, 'base64url').toString('utf8')).draft
        .admission[field],
    ).toBe('');
    for (const prefix of ['#s=', '#draft='])
      expect(
        linkedResultDraft(us, prefix + link, 'comparison')?.draft,
      ).toBeUndefined();
    for (const locale of ['zh-CN', 'en'] as const)
      expect(readPageResult(us, locale, link)).toEqual({});
    expect(us.decodeDraft(blank)).toBeUndefined();
    expect(readStoredDraft(us, blank)).toBeUndefined();
    // The saved draft is neither read nor assessed, and stays until edited.
    const json = JSON.stringify(blank);
    storage.set('us-immigration-draft-v1', json);
    expect(draftStorage(us)).toEqual({
      draft: undefined,
      available: true,
      rejected: true,
    });
    for (const locale of ['zh-CN', 'en'] as const)
      expect(readPageResult(us, locale)).toEqual({});
    expect(storage.get('us-immigration-draft-v1')).toBe(json);
  },
);

test.each([
  [undefined, 'UNKNOWN'],
  ['exception-applies', 'MET'],
  ['no-exception', 'NOT_MET'],
  ['in-us-or-visa-at-effective-date', 'MET'],
] as const)(
  'a 10998 exception of %s reads alike from #s, #draft and the local draft in both languages (task 195)',
  (exception, status) => {
    for (const completed of [true, false]) {
      const storage = stubStorage();
      const draft = suspensionDraft(
        'entrySuspensionException',
        exception,
        completed,
      );
      const link = encodeDraft(us, draft);
      storage.set('us-immigration-draft-v1', JSON.stringify(draft));
      expect(draftStorage(us).draft).toEqual(draft);
      const linked = ['#s=', '#draft='].map(
        (prefix) => linkedResultDraft(us, prefix + link, 'comparison')?.draft,
      );
      for (const opened of linked) expect(opened).toEqual(draft);
      for (const locale of ['zh-CN', 'en'] as const) {
        const expected = us.run(draft, locale);
        expect(
          expected.columns[0].pathways[0].checks.find(
            (check) => check.id === 'US-ENTRY-SUSPENSION',
          )?.status,
        ).toBe(status);
        for (const opened of linked)
          expect(us.run(opened!, locale)).toEqual(expected);
        // Only a finished questionnaire is assessed on the result page.
        const assessed = completed ? expected : undefined;
        expect(readPageResult(us, locale).result).toEqual(assessed);
        expect(readPageResult(us, locale, link).result).toEqual(assessed);
      }
    }
  },
);

// task 198: a blank string is refused on read wherever an answer of the wrong
// type is, as the 10998 exception's is. The questionnaire, the comparison
// page and the game have only ever written one into a date or number with
// alternatives while it is being entered, and into a new row of dates.
const answerFields = (() => {
  const found = new Map<string, UsField>();
  const walk = (fields: UsField[], path: string[]) => {
    for (const field of fields) {
      const at = [...path, field.name];
      found.set(at.join('.'), field);
      if (field.type === 'group') walk(field.fields, at);
      else if (field.type === 'list') walk(field.fields, [...at, '0']);
    }
  };
  usStepDefinitions.forEach(({ sections }) =>
    sections.forEach(({ path, fields }) => walk(fields, [...path])),
  );
  return [...found];
})();
const withAnswer = (draft: UsDraft, field: string, answer: unknown) => {
  const copy = structuredClone(draft) as unknown as Record<string, unknown>;
  const path = field.split('.');
  let record = copy;
  path.slice(0, -1).forEach((key, index) => {
    record[key] ??= /^\d+$/.test(path[index + 1]) ? [] : {};
    record = record[key] as Record<string, unknown>;
  });
  record[path.at(-1)!] = answer;
  return copy as unknown as UsDraft;
};
// An answer of the wrong type, which every reader has always refused.
const wrongTyped = ({ type }: UsField) =>
  type === 'choice' || type === 'review'
    ? '__unknown__'
    : type === 'boolean' || type === 'number' || type === 'integer'
      ? 'x'
      : 5;
const refused = (draft: UsDraft, field: string, answer: unknown) =>
  !us.decodeDraft(withAnswer(draft, field, answer));
// The dates and numbers with alternatives, read as before when blank.
const enteredAnswers = [
  'military.separatedOn',
  'naturalization.aggravatedFelonyConvictedOn',
  'conditions.marriage.overseasUntil',
  'travel.movedOn',
  'travel.addressReportedOn',
  'travel.replacementFiledOn',
  'family.cspaAge',
  'family.priorMarriageLprSince',
];
const finished = (answers: Partial<UsDraft>): UsDraft => ({
  ...us.createDraft(),
  completed: true,
  simulationDate: '2026-11-21',
  ...answers,
});
const historicalWaiver = {
  finding: 'historical-waiver',
  waiverGrantedOn: '2004-03-01',
  waiverAuthority: 'homeland-security',
  waiverBasis: 'state-health-agency',
} as const;
// Before 2026-08-14 the travel document held matters (task 249).
const earlierDeparture = { leftOn: '2026-08-13', qualifyingDays: 400 };
// Between them these drafts show every question an applicant can see.
const blankContexts: Record<string, UsDraft> = {
  marriageConditions: finished({
    pathway: 'US-CONDITIONS',
    conditional: 'marriage',
    travel: { returnDocument: 'reentry-permit' },
    admission: {
      i485PendingEvents: [{ on: '2026-01-01', kind: 'admissibility' }],
    },
    fees: { relief: 'waiver', hr1: 'parole', paroleGrantedOn: '2026-01-01' },
  }),
  investorConditions: finished({
    pathway: 'US-CONDITIONS',
    conditional: 'investor',
    travel: { returnDocument: 'continuous-journey' },
  }),
  lateJointPetition: finished({
    pathway: 'US-CONDITIONS',
    conditional: 'marriage',
    permanentResident: '2024-06-05',
    conditions: {
      marriage: { filing: 'joint', spouseJoins: false, overseasOrders: true },
    },
  }),
  spouse: finished({
    pathway: 'US-SPOUSE',
    // The answers that open the character step's follow-up questions.
    naturalization: {
      statutoryPeriodCrime: {
        cimtCount: 1,
        convictionCount: 2,
        controlledSubstance: 'single-simple-cannabis',
        duiCount: 2,
      },
      party: { membership: 'former', exception: 'law' },
      selectiveService: 'required-unregistered',
      oath: 'modified',
    },
  }),
  travel: finished({
    pathway: 'US-TRAVEL',
    travel: {
      returnDocument: 'sb1',
      admission: { unlawfulDeparture: earlierDeparture },
    },
  }),
  travelYearAway: finished({
    pathway: 'US-TRAVEL',
    trips: [{ departed: '2025-10-01', returned: '2026-11-01' }],
    travel: { returnDocument: 'green-card' },
  }),
  employerAdjustment: finished({
    pathway: 'US-EMPLOYMENT',
    admission: {
      process: 'adjustment',
      i485PendingEvents: [
        { on: '2026-01-01', kind: 'unauthorized-employment' },
      ],
    },
    employment: {
      category: 'eb3',
      permRecruitment: { notice: { method: 'union' } },
    },
    support: { exemption: 'quarters' },
    trips: [{ departed: '2026-01-05', returned: '2026-02-01' }],
  }),
  permPosting: finished({
    pathway: 'US-EMPLOYMENT',
    employment: {
      category: 'eb3',
      permRecruitment: { notice: { method: 'posting' } },
    },
  }),
  selfPetitionFiledByEmployer: finished({
    pathway: 'US-EMPLOYMENT',
    employment: { category: 'eb1a', i140SelfPetition: false },
  }),
  nationalInterest: finished({
    pathway: 'US-EMPLOYMENT',
    employment: { category: 'eb2-niw' },
    fees: { hr1: 'tps' },
  }),
  regionalInvestor: finished({
    pathway: 'US-EMPLOYMENT',
    employment: { category: 'eb5', investment: { regionalCenter: true } },
    fees: { eb5Amendment: true },
  }),
  goldCard: finished({
    pathway: 'US-EMPLOYMENT',
    employment: { category: 'gold-card' },
  }),
  proclamation10998: finished({
    pathway: 'US-FAMILY',
    admission: {
      process: 'consular',
      visaDecisionOn: '2026-12-10',
      entrySuspensionCovered: true,
      exchangeVisitor: true,
      interviewOn: '2026-11-25',
    },
  }),
  proclamation10949: finished({
    pathway: 'US-FAMILY',
    simulationDate: '2025-12-01',
    admission: {
      process: 'consular',
      visaDecisionOn: '2025-12-31',
      entrySuspension10949Covered: true,
    },
  }),
  historicalAdjustment: finished({
    pathway: 'US-FAMILY',
    simulationDate: '2004-08-01',
    admission: {
      process: 'adjustment',
      exchangeVisitor: true,
      i485FiledOn: '2004-04-01',
      i485DecisionOn: '2004-08-01',
      historicalExchange: { jStatusOn: '1990-01-01', governmentFunding: true },
      historicalHomeResidenceAtFiling: historicalWaiver,
      historicalHomeResidence: historicalWaiver,
    },
  }),
  historicalConsular: finished({
    pathway: 'US-FAMILY',
    simulationDate: '2004-04-01',
    admission: {
      process: 'consular',
      exchangeVisitor: true,
      interviewOn: '2004-04-01',
      visaDecisionOn: '2004-08-01',
      historicalExchange: { jStatusOn: '1990-01-01', governmentFunding: true },
      historicalHomeResidenceAtApplication: historicalWaiver,
      historicalHomeResidence: historicalWaiver,
    },
  }),
  legacyExchange: finished({
    pathway: 'US-FAMILY',
    simulationDate: '1968-04-01',
    admission: { process: 'adjustment', exchangeVisitor: false },
  }),
  filedAdjustment: finished({
    pathway: 'US-FAMILY',
    admission: {
      process: 'adjustment',
      exchangeVisitor: true,
      i485FiledOn: '2026-11-01',
      i485DecisionOn: '2026-11-21',
      unlawfulDeparture: earlierDeparture,
    },
  }),
};
// The first draft that refuses a wrong-typed answer to the question, if any.
const blankReach = answerFields.map(([field, definition]) => ({
  field,
  context: Object.keys(blankContexts).find((name) =>
    refused(blankContexts[name], field, wrongTyped(definition)),
  ),
}));
// A link built by hand, carrying the blank answer as it is.
const handLink = (draft: UsDraft) =>
  Buffer.from(JSON.stringify({ country: 'us', v: 1, draft })).toString(
    'base64url',
  );
const snapshotId = '0b0c0d0e-0f10-4111-8121-314151617181';

// The questionnaire keeps a cleared assessment date blank, so that the draft
// still reads (task 269).
const blankable = [...enteredAnswers, 'simulationDate'];

test('a blank answer is refused wherever a wrong-typed one is, except a date or number being entered (task 198)', () => {
  // Of the answers with alternatives, only these are typed in; groups and
  // reviews are chosen from a list.
  expect(
    answerFields
      .filter(
        ([, { type, alternatives }]) =>
          alternatives && type !== 'group' && type !== 'review',
      )
      .map(([field]) => field),
  ).toEqual(enteredAnswers);
  for (const context of Object.values(blankContexts))
    expect(us.decodeDraft(context)).toBeDefined();
  const differing = answerFields.flatMap(([field, definition]) =>
    Object.entries(blankContexts).flatMap(([name, context]) =>
      refused(context, field, '') ===
      (refused(context, field, wrongTyped(definition)) &&
        !blankable.includes(field))
        ? []
        : [`${field} (${name})`],
    ),
  );
  expect(differing).toEqual([]);
  // A returning resident files no I-485, so these are never asked.
  expect(
    blankReach.filter(({ context }) => !context).map(({ field }) => field),
  ).toEqual([
    'travel.admission.i693SignedOn',
    'travel.admission.i693LinkedToAnotherClosedCase',
    'travel.admission.i693AtFiling',
    'travel.admission.i693AtFiling.medicalEvidence',
    'travel.admission.i693AtFiling.i693SignedOn',
    'travel.admission.i693AtFiling.i693LinkedToAnotherClosedCase',
    'travel.admission.i693AtDecision',
    'travel.admission.i693AtDecision.medicalEvidence',
    'travel.admission.i693AtDecision.i693SignedOn',
    'travel.admission.i693AtDecision.i693LinkedToAnotherClosedCase',
  ]);
});

// Every reader refuses the draft; the local one stays until edited, and a
// comparison snapshot holding it gives way to the link's own answers.
const expectRefused = (answers: UsDraft, blank: UsDraft) => {
  const storage = stubStorage();
  expect(us.decodeDraft(blank)).toBeUndefined();
  expect(readStoredDraft(us, blank)).toBeUndefined();
  const link = handLink(blank);
  for (const prefix of ['#s=', '#draft='])
    expect(
      linkedResultDraft(us, prefix + link, 'comparison')?.draft,
    ).toBeUndefined();
  for (const locale of ['zh-CN', 'en'] as const)
    expect(readPageResult(us, locale, link)).toEqual({});
  const json = JSON.stringify(blank);
  storage.set('us-immigration-draft-v1', json);
  expect(draftStorage(us)).toEqual({
    draft: undefined,
    available: true,
    rejected: true,
  });
  for (const locale of ['zh-CN', 'en'] as const)
    expect(readPageResult(us, locale)).toEqual({});
  expect(storage.get('us-immigration-draft-v1')).toBe(json);
  storage.set(
    'us-immigration-scenarios-v1',
    JSON.stringify([
      { id: 'blank', name: 'Blank', savedAt: '2026-12-04', draft: blank },
    ]),
  );
  const [scenario] = readScenarios(us).scenarios;
  expect(scenario.invalid).toBe(true);
  expect(loadScenario(us, scenario)).toBeUndefined();
  const encoded = encodeDraft(us, answers);
  storage.set(
    `us-immigration-comparison-v1-${snapshotId}`,
    JSON.stringify({ encoded, draft: blank }),
  );
  expect(
    readWhatIfDraft(us, `#draft=${encoded}&compare=${snapshotId}`),
  ).toEqual(linkedResultDraft(us, `#draft=${encoded}`, 'comparison'));
};

test.each(
  blankReach.flatMap(({ field, context }) =>
    context && !blankable.includes(field) ? [[field, context] as const] : [],
  ),
)(
  'a blank %s is refused from #s, #draft, the local draft, saved scenarios and comparison snapshots (%s, task 198)',
  (field, context) => {
    const answers = blankContexts[context];
    expectRefused(answers, withAnswer(answers, field, ''));
  },
);

// review198-2: a row of dates is blank until its date is entered, or a date.
test.each(
  [
    'employment.permRecruitment.advertisementDates',
    'employment.permRecruitment.notice.businessDates',
  ].flatMap((field) =>
    [['2026-01-05', 'not-a-date'], ['2026-02-30']].flatMap((rows) =>
      [true, false].map((completed) => [field, rows, completed] as const),
    ),
  ),
)(
  'a %s list of %j is refused from #s, #draft, the local draft, saved scenarios and comparison snapshots (finished: %s, review198-2)',
  (field, rows, completed) => {
    const context = blankReach.find((reach) => reach.field === field)!.context!;
    const answers = blankContexts[context];
    expectRefused(answers, { ...withAnswer(answers, field, rows), completed });
  },
);

test.each([
  ...blankable.map((field) => [field, ''] as const),
  [
    'employment.permRecruitment.advertisementDates',
    ['2026-01-05', ''],
  ] as const,
  [
    'employment.permRecruitment.notice.businessDates',
    ['2026-01-05', ''],
  ] as const,
])(
  'an unfinished draft with %s of %j, as the questionnaire writes it, is still read from #s, #draft, the local draft, saved scenarios and comparison snapshots (task 198)',
  (field, answer) => {
    const storage = stubStorage();
    const context = blankReach.find((reach) => reach.field === field)!.context!;
    const answers = blankContexts[context];
    // The blank is there only while the value is being typed.
    const draft = { ...withAnswer(answers, field, answer), completed: false };
    const read = us.decodeDraft(draft);
    expect(read).toEqual(draft);
    expect(readStoredDraft(us, draft)).toEqual(read);
    const link = handLink(draft);
    for (const prefix of ['#s=', '#draft='])
      expect(
        linkedResultDraft(us, prefix + link, 'comparison')?.draft,
      ).toBeDefined();
    storage.set('us-immigration-draft-v1', JSON.stringify(draft));
    expect(draftStorage(us).draft).toEqual(read);
    storage.set(
      'us-immigration-scenarios-v1',
      JSON.stringify([
        { id: 'entered', name: 'Entered', savedAt: '2026-12-04', draft },
      ]),
    );
    const [scenario] = readScenarios(us).scenarios;
    expect(scenario.invalid).toBeUndefined();
    expect(scenario.draft).toEqual(read);
    const encoded = encodeDraft(us, answers);
    const hash = `#draft=${encoded}&compare=${snapshotId}`;
    storage.set(
      `us-immigration-comparison-v1-${snapshotId}`,
      JSON.stringify({ encoded, draft }),
    );
    expect(readWhatIfDraft(us, hash)).toMatchObject({
      draft: read,
      snapshotHash: hash,
    });
  },
);

test.each([true, false])(
  'nvcDs260, visaAtFiling, a yes/no and a review answer read alike when answered, and a blank one leaves the comparison empty (finished: %s, task 198)',
  (completed) => {
    const storage = stubStorage();
    const draft = immigrantDraft(
      'US-FAMILY',
      {
        process: 'consular',
        visaDecisionOn: '2026-12-10',
        nvcDs260: 'submitted',
        visaAtFiling: 'available',
        exchangeVisitor: false,
        qualifyingBasis: 'cleared',
      },
      { completed, family: { petitioner: 'citizen', relationship: 'spouse' } },
    );
    const link = encodeDraft(us, draft);
    storage.set('us-immigration-draft-v1', JSON.stringify(draft));
    expect(draftStorage(us).draft).toEqual(draft);
    const linked = ['#s=', '#draft='].map(
      (prefix) => linkedResultDraft(us, prefix + link, 'comparison')?.draft,
    );
    for (const opened of linked) expect(opened).toEqual(draft);
    for (const locale of ['zh-CN', 'en'] as const) {
      const expected = us.run(draft, locale);
      for (const opened of linked)
        expect(us.run(opened!, locale)).toEqual(expected);
      const assessed = completed ? expected : undefined;
      expect(readPageResult(us, locale).result).toEqual(assessed);
      expect(readPageResult(us, locale, link).result).toEqual(assessed);
    }
    const step = usStepDefinitions.findIndex(
      ({ title }) => title === 'process',
    );
    for (const field of [
      'nvcDs260',
      'visaAtFiling',
      'exchangeVisitor',
      'qualifyingBasis',
    ]) {
      const blank = { ...withAnswer(draft, `admission.${field}`, ''), step };
      // The link and snapshot the comparison page saved from a hand-made link.
      const blankLink = handLink(blank);
      storage.set(
        `us-immigration-comparison-v1-${snapshotId}`,
        JSON.stringify({ encoded: blankLink, draft: blank }),
      );
      const compared = readWhatIfDraft(
        us,
        `#draft=${blankLink}&compare=${snapshotId}`,
      ).draft;
      expect(compared).toBeUndefined();
      // The questionnaire flags the same answer when the step is submitted.
      const errors = us.validateStep(blank);
      expect(errors[`us-admission-${field}`]).toBe('us.error.entered');
      for (const locale of ['zh-CN', 'en'] as const) {
        expect(
          render(<WhatIfView country={us} draft={compared} />, locale),
        ).toContain(t('whatif.empty', locale));
        const form = renderStep(blank, step, locale, errors);
        expect(
          form.match(
            new RegExp(`id="us-admission-${field}-error"[^>]*>([^<]*)<`),
          )?.[1],
        ).toBe(t('us.error.entered', locale));
      }
    }
  },
);

test('answers hidden by an earlier decision stay in the local draft (review166-3)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const early = immigrantDraft(
    'US-FAMILY',
    {
      process: 'consular',
      decisionOn: '2025-12-20',
      entrySuspensionCovered: true,
      entrySuspensionException: 'no-exception',
    },
    { simulationDate: '2025-12-01' },
  );
  storage.set('us-immigration-draft-v1', JSON.stringify(early));
  const saved = draftStorage(us).draft!;
  expect(saved.admission?.entrySuspensionCovered).toBe(true);
  expect(
    JSON.parse(storage.get('us-immigration-draft-v1')!).admission,
  ).toHaveProperty('entrySuspensionException', 'no-exception');
  expect(decodeDraft(us, encodeDraft(us, saved))?.admission).not.toHaveProperty(
    'entrySuspensionException',
  );
  const later: UsDraft = {
    ...saved,
    admission: { ...saved.admission, visaDecisionOn: '2026-01-10' },
  };
  expect(decodeDraft(us, encodeDraft(us, later))?.admission).toHaveProperty(
    'entrySuspensionException',
    'no-exception',
  );
  const suspension = (draft: UsDraft) =>
    pathwayOf(draft).checks.find(({ id }) => id === 'US-ENTRY-SUSPENSION');
  expect(suspension(saved)).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-630'],
  });
  expect(suspension(later)?.status).toBe('NOT_MET');
  const compare = us.whatif.apply(saved, {
    ...us.whatif.initial(saved),
    decisionOn: '2026-01-10',
  });
  expect(suspension(compare)).toEqual(suspension(later));
  expect(saved.admission?.visaDecisionOn).toBe('2025-12-20');
});

test('an NVC opening on the day before the effective date still asks about the suspension (review147-2 #2)', () => {
  const draft = immigrantDraft(
    'US-FAMILY',
    {
      process: 'consular',
      visaAtFiling: 'unavailable',
      nvcFilingOpensOn: '2025-12-31',
      entrySuspensionCovered: true,
      entrySuspensionException: 'no-exception',
    },
    { simulationDate: '2025-12-01' },
  );
  expect(us.activeAnswers!(draft).admission).toMatchObject({
    entrySuspensionCovered: true,
    entrySuspensionException: 'no-exception',
  });
  expect(
    pathwayOf(draft, 'en').checks.find(
      (check) => check.id === 'US-ENTRY-SUSPENSION',
    )?.status,
  ).toBe('NOT_MET');
});

test.each([undefined, 'unavailable', 'future-bulletin', 'available'] as const)(
  'review166-3: NVC opening applicability with filing authorization %s',
  (visaAtFiling) => {
    const draft = immigrantDraft('US-FAMILY', {
      process: 'consular',
      visaAtFiling,
      nvcFilingOpensOn: '2027-01-15',
    });
    expect(us.decodeDraft(draft)?.admission?.nvcFilingOpensOn).toBe(
      '2027-01-15',
    );
    const active = decodeDraft(us, encodeDraft(us, draft))!;
    expect(unitedStatesRequest(active, 'en').admission?.nvcFilingOpensOn).toBe(
      visaAtFiling === 'available' ? undefined : '2027-01-15',
    );
  },
);

test('10998 excludes confirmed effective-date scope in single and dual assessments', () => {
  const hint = usFormEn['us.hint.entrySuspensionException'];
  expect(hint).toContain('§6(b)(iii) travelling on a valid A-1');
  expect(hint).toContain(
    '§8(c) protects only a visa issued before the effective date',
  );
  expect(usFormZh['us.hint.entrySuspensionException']).toContain(
    '§8(c) 只保护生效日前已签发的签证本身',
  );
  expect(hint).toContain('Under §6(a), select the effective-date option');
  const scope = 'in-us-or-visa-at-effective-date' as const;
  for (const visaDecisionOn of ['2026-01-01', undefined]) {
    const draft = immigrantDraft(
      'US-FAMILY',
      {
        process: 'consular',
        interviewOn: '2025-12-29',
        visaDecisionOn,
        entrySuspension10949Covered: true,
        entrySuspension10949Exception: scope,
        entrySuspensionCovered: true,
        entrySuspensionException: scope,
      },
      { simulationDate: '2025-12-01' },
    );
    const linked = decodeDraft(us, encodeDraft(us, draft))!;
    expect(linked.admission?.entrySuspensionException).toBe(scope);
    expect(linked.admission?.entrySuspension10949Exception).toBe(
      visaDecisionOn ? undefined : scope,
    );
    const check = pathwayOf(linked, 'en').checks.find(
      (item) => item.id === 'US-ENTRY-SUSPENSION',
    )!;
    expect(check.status).toBe('MET');
    expect(check.explanation).toContain('§6(a)');
    expect(check.explanation.includes('§4(a)')).toBe(!visaDecisionOn);
  }
});

test('moving the decision onto the effective date in the comparison shows the suspension as to be answered (review147-2 suggestion)', () => {
  const before = immigrantDraft(
    'US-FAMILY',
    {
      process: 'consular',
      decisionOn: '2025-12-31',
      entrySuspension10949Covered: false,
    },
    {
      simulationDate: '2025-12-01',
      completed: true,
      family: { petitioner: 'citizen', relationship: 'spouse' },
    },
  );
  const knobs = us.whatif.initial(before);
  const after = us.whatif.apply(before, { ...knobs, decisionOn: '2026-01-01' });
  expect(us.whatif.validate(after, knobs)).toEqual({});
  const diff = diffPathways(pathwayOf(before, 'en'), pathwayOf(after, 'en'));
  const flipped = diff.becameUnmet.find(
    (check) => check.id === 'US-ENTRY-SUSPENSION',
  );
  expect(flipped?.status).toBe('UNKNOWN');
  expect(flipped?.explanation).toContain(
    'Confirm whether you are a national of a listed country',
  );
});

test('an NVC opening with the authorization left blank still asks about the suspension (review147-3 #1)', () => {
  const draft = immigrantDraft(
    'US-FAMILY',
    {
      process: 'consular',
      nvcFilingOpensOn: '2025-12-31',
      entrySuspensionCovered: true,
      entrySuspensionException: 'no-exception',
    },
    { simulationDate: '2025-12-01' },
  );
  expect(us.activeAnswers!(draft).admission).toMatchObject({
    entrySuspensionCovered: true,
    entrySuspensionException: 'no-exception',
  });
  const check = pathwayOf(draft, 'en').checks.find(
    (item) => item.id === 'US-ENTRY-SUSPENSION',
  )!;
  expect(check.applicable).not.toBe(false);
  expect(check.status).toBe('NOT_MET');
  // Each applicant answers for themselves (review147-3 risk).
  expect(usFormEn['us.hint.entrySuspensionCovered']).toContain(
    'Answer for yourself',
  );
  expect(usFormZh['us.hint.entrySuspensionCovered']).toContain(
    '按本人情况回答',
  );
});

test('Palestinian Authority documents count only when used for this trip, in both languages (review147-4)', () => {
  expect(usFormZh['us.hint.entrySuspensionCovered']).toContain(
    '本次使用巴勒斯坦权力机构签发或背书的旅行证件赴美的，也选“是”',
  );
  expect(usFormZh['us.hint.entrySuspensionCovered']).not.toContain(
    '持巴勒斯坦',
  );
  expect(usFormEn['us.hint.entrySuspensionCovered']).toContain(
    'if you are using travel documents issued or endorsed by the Palestinian Authority for this trip to the United States',
  );
  expect(t('us.policy.change.entrySuspension.summary')).toContain(
    '本次使用巴勒斯坦权力机构签发或背书的旅行证件赴美者',
  );
  expect(t('us.policy.change.entrySuspension.summary', 'en')).toContain(
    'people using travel documents issued or endorsed by the Palestinian Authority',
  );
  // A national of an unlisted country who holds such a document but uses
  // another passport answers no, and the suspension does not apply.
  const draft = immigrantDraft(
    'US-FAMILY',
    {
      process: 'consular',
      decisionOn: '2026-12-10',
      entrySuspensionCovered: false,
    },
    { family: { petitioner: 'citizen', relationship: 'spouse' } },
  );
  expect(
    pathwayOf(draft, 'en').checks.find(
      (item) => item.id === 'US-ENTRY-SUSPENSION',
    )?.status,
  ).toBe('MET');
});

test('an NVC opening on the assessment date still asks about the suspension (review147-4)', () => {
  const draft = immigrantDraft(
    'US-FAMILY',
    {
      process: 'consular',
      visaAtFiling: 'unavailable',
      nvcFilingOpensOn: '2025-12-31',
      entrySuspensionCovered: true,
      entrySuspensionException: 'no-exception',
    },
    { simulationDate: '2025-12-31' },
  );
  expect(us.activeAnswers!(draft).admission).toMatchObject({
    entrySuspensionCovered: true,
  });
  expect(
    pathwayOf(draft, 'en').checks.find(
      (item) => item.id === 'US-ENTRY-SUSPENSION',
    )?.status,
  ).toBe('NOT_MET');
});

// INA 212(e) (SRC-311, SRC-309, SRC-650): adjustment and consular immigrant
// visas ask whether the applicant held J-1 or J-2 status and, if so, about
// the two-year home residence requirement (task 155).
test('the INA 212(e) questions are asked only where the check applies and old drafts read them as unanswered (task 155)', () => {
  const processNames = usStepDefinitions
    .find((definition) => definition.title === 'process')!
    .sections.flatMap((section) => section.fields.map((field) => field.name));
  expect(processNames).toEqual(
    expect.arrayContaining([
      'exchangeVisitor',
      'homeResidence',
      'homeResidenceAtFiling',
      'homeResidenceAtApplication',
    ]),
  );
  const home = (draft: UsDraft) =>
    pathwayOf(draft, 'en').checks.find(
      (check) => check.id === 'US-HOME-RESIDENCE-212E',
    );
  // Completed drafts and links saved before the questions existed still
  // open; the requirement stays to be confirmed.
  for (const process of ['adjustment', 'consular'] as const) {
    const saved = immigrantDraft(
      'US-FAMILY',
      {
        process,
        decisionOn: '2026-12-10',
        ...(process === 'consular' ? { interviewOn: '2026-12-05' } : {}),
      },
      {
        completed: true,
        family: { petitioner: 'citizen', relationship: 'spouse' },
      },
    );
    const field =
      process === 'adjustment' ? 'i485DecisionOn' : 'visaDecisionOn';
    const { decisionOn, ...admission } = saved.admission!;
    const migrated: UsDraft = {
      ...saved,
      admission: { ...admission, [field]: decisionOn },
    };
    expect(us.decodeDraft(saved, true)).toEqual(migrated);
    expect(decodeDraft(us, encodeDraft(us, saved))).toEqual(migrated);
    expect(home(saved)?.status, process).toBe('UNKNOWN');

    const answered = (
      admission: Partial<NonNullable<UsDraft['admission']>>,
    ): UsDraft => ({
      ...migrated,
      admission: { ...migrated.admission, ...admission },
    });
    // The second question is kept and assessed only for a former J visitor.
    const never = answered({ exchangeVisitor: false, homeResidence: 'unmet' });
    expect(us.activeAnswers!(never).admission).not.toHaveProperty(
      'homeResidence',
    );
    expect(
      decodeDraft(us, encodeDraft(us, never))?.admission,
    ).not.toHaveProperty('homeResidence');
    expect(home(never)?.status).toBe('MET');
    const unmet = answered({ exchangeVisitor: true, homeResidence: 'unmet' });
    expect(decodeDraft(us, encodeDraft(us, unmet))).toEqual(unmet);
    expect(home(unmet)?.status).toBe('NOT_MET');
    const at = (draft: UsDraft, stage: 'RECEIPT' | 'APPLICATION') =>
      pathwayOf(draft, 'en').checks.find(
        ({ id }) => id === `US-HOME-RESIDENCE-212E-${stage}`,
      );
    const historical = answered({
      exchangeVisitor: true,
      homeResidence: 'waiver-effective',
      homeResidenceAtApplication: 'waiver-service-incomplete',
      homeResidenceAtFiling: 'unmet',
      i485FiledOn: '2026-11-01',
    });
    const reopened = decodeDraft(us, encodeDraft(us, historical))!;
    if (process === 'adjustment') {
      expect(reopened.admission?.homeResidenceAtFiling).toBe('unmet');
      expect(reopened.admission).not.toHaveProperty(
        'homeResidenceAtApplication',
      );
      expect(home(reopened)?.status).toBe('MET');
      expect(at(reopened, 'RECEIPT')?.status).toBe('NOT_MET');
    } else {
      expect(reopened.admission).not.toHaveProperty('homeResidenceAtFiling');
      expect(reopened.admission?.homeResidenceAtApplication).toBe(
        'waiver-service-incomplete',
      );
      expect(home(reopened)?.status).toBe('MET');
      expect(at(reopened, 'APPLICATION')?.status).toBe('NOT_MET');
      expect(at(saved, 'APPLICATION')?.status).toBe('UNKNOWN');
      expect(
        at(
          answered({ exchangeVisitor: true, homeResidence: 'waived' }),
          'APPLICATION',
        )?.status,
      ).toBe('UNKNOWN');
    }
    expect(
      home(
        answered({ exchangeVisitor: true, homeResidence: 'waiver-effective' }),
      )?.status,
    ).toBe('MET');
    expect(
      home(answered({ exchangeVisitor: true, homeResidence: 'unsure' }))
        ?.status,
    ).toBe('UNKNOWN');
    expect(home(answered({ exchangeVisitor: true }))?.status).toBe('UNKNOWN');
    const legacyWaiver = answered({
      exchangeVisitor: true,
      homeResidence: 'waived',
    });
    expect(home(decodeDraft(us, encodeDraft(us, legacyWaiver))!)?.status).toBe(
      'UNKNOWN',
    );
    expect(
      decodeDraft(
        us,
        encodeDraft(
          us,
          answered({
            exchangeVisitor: false,
            homeResidenceAtApplication: 'fulfilled',
          }),
        ),
      )?.admission,
    ).not.toHaveProperty('homeResidenceAtApplication');
    // Unrecognised values are refused, as for every questionnaire field.
    expect(
      us.decodeDraft(
        answered({ exchangeVisitor: true, homeResidence: 'j2' as never }),
      ),
    ).toBeUndefined();
  }
  // Refugee and asylee adjustment under INA 209 is exempt and not asked.
  const humanitarian: UsDraft = {
    ...us.createDraft(),
    pathway: 'US-HUMANITARIAN',
    admission: { exchangeVisitor: true, homeResidence: 'unmet' },
  };
  expect(us.activeAnswers!(humanitarian).admission ?? {}).not.toHaveProperty(
    'exchangeVisitor',
  );
  // The hints name the subject categories, J-2 dependants and waivers.
  expect(usFormEn['us.hint.homeResidence']).toMatch(/J-2/);
  expect(usFormEn['us.hint.homeResidence']).toMatch(/graduate medical/);
  expect(usFormEn['us.hint.homeResidence']).toMatch(
    /removal from the Skills List/,
  );
  expect(usFormZh['us.hint.homeResidence']).toContain('豁免');
  // SRC-650 9 FAM 302.13-2(B)(1)(c) and SRC-659, review155-1 #5.
  expect(usFormEn['us.hint.homeResidence']).toMatch(
    /differs from your last legal permanent residence when admitted in or acquiring J status, use the latter/,
  );
  expect(usFormEn['us.hint.homeResidence']).toContain(
    'subject to individual State Department confirmation',
  );
  expect(usFormZh['us.hint.homeResidence']).toContain(
    '最后合法永久居住国不同时，以后者为准',
  );
  expect(usFormEn['us.hint.homeResidence']).toContain(
    'cannot apply for permanent residence or an immigrant visa',
  );
});

test('the policy page lists the INA 212(e) rule with its sources (task 155)', () => {
  const html = render(<UnitedStatesPolicyPage />, 'en');
  expect(html).toContain('US-HOME-RESIDENCE-212E');
  expect(html).toContain('SRC-650');
  expect(html).toContain('SRC-651');
  expect(html).toContain('SRC-652');
});

type ResidenceQuestion =
  | 'exchangeVisitor'
  | 'homeResidence'
  | 'homeResidenceAtFiling'
  | 'homeResidenceAtApplication';

const residenceQuestions: ResidenceQuestion[] = [
  'exchangeVisitor',
  'homeResidence',
  'homeResidenceAtFiling',
  'homeResidenceAtApplication',
];
const exchangeEvidence = {
  exchangeVisitor: true,
  homeResidence: 'waiver-effective',
  homeResidenceAtFiling: 'unmet',
  homeResidenceAtApplication: 'unmet',
} as const;

// These shares predate the INA 212(e) fields.
test.each(legacyImmigrantLinks)(
  'baseline us / pre-212(e) input, draft and share / $name',
  ({ link }) => {
    const { draft } = JSON.parse(
      Buffer.from(link, 'base64url').toString('utf8'),
    ) as { draft: UsDraft };
    const results = {
      input: us.run(draft, 'en'),
      saved: readPageResult(us, 'en', draft).result,
      shared: readPageResult(us, 'en', link).result,
    };
    for (const [source, result] of Object.entries(results))
      expect(result?.columns[0].pathways[0], source).toBeDefined();
    expectBaseline(
      mergeEqual(
        Object.fromEntries(
          Object.entries(results).map(([source, result]) => [
            source,
            assessment(result!),
          ]),
        ),
      ),
    );
  },
);

test.each<{
  name: string;
  dates?: UsDraft['admission'];
  extra?: Partial<UsDraft>;
  visible: ResidenceQuestion[];
  stages: [PilotStatus?, PilotStatus?];
}>([
  {
    name: 'no dates',
    visible: ['exchangeVisitor'],
    stages: ['UNKNOWN', 'UNKNOWN'],
  },
  {
    name: 'interview only',
    dates: { interviewOn: '2026-11-25' },
    visible: ['exchangeVisitor', 'homeResidenceAtApplication'],
    stages: ['NOT_MET', 'UNKNOWN'],
  },
  {
    name: 'past interview and past decision',
    dates: { interviewOn: '2026-11-17', decisionOn: '2026-11-20' },
    visible: ['exchangeVisitor', 'homeResidenceAtApplication'],
    stages: ['NOT_MET', 'UNKNOWN'],
  },
  {
    name: 'decision only',
    dates: { decisionOn: '2026-11-25' },
    visible: ['exchangeVisitor', 'homeResidence'],
    stages: ['UNKNOWN', 'MET'],
  },
  {
    name: 'dates preceding a confirmed NVC opening',
    dates: {
      visaAtFiling: 'unavailable',
      nvcFilingOpensOn: '2026-11-27',
      interviewOn: '2026-11-25',
      decisionOn: '2026-11-26',
    },
    visible: ['exchangeVisitor'],
    stages: ['UNKNOWN', 'UNKNOWN'],
  },
  {
    name: 'interview before an NVC opening on the simulation date',
    dates: {
      visaAtFiling: 'unavailable',
      nvcFilingOpensOn: '2026-11-21',
      interviewOn: '2026-11-20',
      decisionOn: '2026-11-26',
    },
    visible: ['exchangeVisitor'],
    stages: ['UNKNOWN', 'UNKNOWN'],
  },
  {
    name: 'issuance on an NVC opening on the simulation date',
    dates: {
      visaAtFiling: 'unavailable',
      nvcFilingOpensOn: '2026-11-21',
      decisionOn: '2026-11-21',
    },
    visible: ['exchangeVisitor'],
    stages: ['UNKNOWN', 'UNKNOWN'],
  },
  {
    name: 'application and issuance after an NVC opening on the simulation date',
    dates: {
      visaAtFiling: 'unavailable',
      nvcFilingOpensOn: '2026-11-21',
      interviewOn: '2026-11-23',
      decisionOn: '2026-11-26',
    },
    visible: ['exchangeVisitor', 'homeResidence', 'homeResidenceAtApplication'],
    stages: ['NOT_MET', 'MET'],
  },
  {
    name: 'NVC already authorized submission despite a retained opening date',
    dates: {
      visaAtFiling: 'available',
      nvcFilingOpensOn: '2026-11-21',
      interviewOn: '2026-11-20',
      decisionOn: '2026-11-26',
    },
    visible: ['exchangeVisitor', 'homeResidence', 'homeResidenceAtApplication'],
    stages: ['NOT_MET', 'MET'],
  },
  {
    name: 'interview after the decision',
    dates: { decisionOn: '2026-11-25', interviewOn: '2026-11-26' },
    visible: ['exchangeVisitor'],
    stages: ['UNKNOWN', 'UNKNOWN'],
  },
  {
    name: 'interview before the supported text',
    dates: { interviewOn: '2006-06-14', decisionOn: '2006-06-15' },
    extra: { simulationDate: '2006-06-14' },
    visible: ['exchangeVisitor', 'homeResidence'],
    stages: ['UNKNOWN', 'MET'],
  },
  {
    name: 'before the statutory effective date',
    extra: { simulationDate: '1961-09-20' },
    visible: [],
    stages: [],
  },
  {
    name: 'no J status',
    dates: { exchangeVisitor: false, decisionOn: '2026-11-25' },
    visible: ['exchangeVisitor'],
    stages: ['MET', 'MET'],
  },
  {
    name: 'planned adjustment without a separate decision',
    dates: { process: 'adjustment' },
    visible: ['exchangeVisitor', 'homeResidence'],
    stages: ['MET', 'MET'],
  },
  {
    name: 'paper adjustment after returning from abroad',
    dates: { process: 'adjustment', decisionOn: '2006-06-18' },
    extra: {
      simulationDate: '2006-06-14',
      fees: { channel: 'paper' },
      trips: [{ departed: '2006-06-13', returned: '2006-06-17' }],
    },
    visible: ['exchangeVisitor', 'homeResidenceAtFiling'],
    stages: ['NOT_MET', 'UNKNOWN'],
  },
  {
    name: 'adjustment received before the supported text',
    dates: {
      process: 'adjustment',
      i485FiledOn: '2006-06-14',
      decisionOn: '2006-06-15',
    },
    extra: { simulationDate: '2006-06-15' },
    visible: ['exchangeVisitor', 'homeResidence'],
    stages: ['UNKNOWN', 'MET'],
  },
  {
    name: 'employment adjustment with a recorded portability receipt',
    dates: { process: 'adjustment' },
    extra: {
      pathway: 'US-EMPLOYMENT',
      employment: {
        category: 'eb1b',
        jobPortability: { i485PendingSince: '2026-11-13' },
      },
    },
    visible: ['exchangeVisitor', 'homeResidence', 'homeResidenceAtFiling'],
    stages: ['NOT_MET', 'MET'],
  },
  {
    name: 'employment adjustment with a hidden portability receipt',
    dates: { process: 'adjustment' },
    extra: {
      pathway: 'US-EMPLOYMENT',
      employment: {
        category: 'eb1a',
        jobPortability: { i485PendingSince: '2026-11-13' },
      },
    },
    visible: ['exchangeVisitor', 'homeResidence'],
    stages: ['MET', 'MET'],
  },
])(
  'INA 212(e) questionnaire, share and stage results agree for $name',
  ({ dates, extra, visible, stages }) => {
    const admission = {
      process: 'consular' as const,
      ...exchangeEvidence,
      ...dates,
    };
    const draft = immigrantDraft('US-FAMILY', admission, extra);
    const html = renderStep(draft, 10, 'en');
    const linked = decodeDraft(us, encodeDraft(us, draft))!;
    for (const question of residenceQuestions) {
      expect(html.includes(`id="us-admission-${question}"`), question).toBe(
        visible.includes(question),
      );
      expect(linked.admission?.[question], question).toBe(
        visible.includes(question) ? admission[question] : undefined,
      );
    }
    const first =
      admission.process === 'adjustment' ? 'RECEIPT' : 'APPLICATION';
    for (const scenario of [draft, linked]) {
      const { checks } = pathwayOf(scenario, 'en');
      expect(
        [`US-HOME-RESIDENCE-212E-${first}`, 'US-HOME-RESIDENCE-212E'].map(
          (id) => checks.find((check) => check.id === id)?.status,
        ),
      ).toEqual([stages[0], stages[1]]);
    }
  },
);

test('INA 212(e) results link directly to the corresponding 8 CFR paragraphs (review155-2)', () => {
  const draft = immigrantDraft('US-FAMILY', {
    process: 'adjustment',
    ...exchangeEvidence,
  });
  const html = render(
    <ResultView country={us} result={us.run(draft, 'en')} draft={draft} />,
    'en',
  );
  for (const [section, paragraph] of [
    ['103.2', '(b)(1)'],
    ['245.1', '(c)(2)'],
    ['212.7', '(c)(9)(iv)'],
  ]) {
    expect(html).toContain(
      `href="https://www.ecfr.gov/current/title-8/section-${section}#p-${section}${paragraph}"`,
    );
  }
});

test('historical 10949 answers round-trip and stay separate from the 10998 answers', () => {
  const before = immigrantDraft(
    'US-FAMILY',
    {
      process: 'consular',
      visaDecisionOn: '2025-12-31',
      entrySuspension10949Covered: true,
      entrySuspension10949Exception: 'exception-applies',
      entrySuspensionCovered: true,
      entrySuspensionException: 'no-exception',
    },
    { simulationDate: '2025-12-01' },
  );
  const check = (draft: UsDraft) =>
    pathwayOf(draft, 'en').checks.find(
      ({ id }) => id === 'US-ENTRY-SUSPENSION',
    );
  const shared = decodeDraft(us, encodeDraft(us, before))!;
  expect(shared.admission).toMatchObject({
    visaDecisionOn: '2025-12-31',
    entrySuspension10949Covered: true,
    entrySuspension10949Exception: 'exception-applies',
  });
  expect(shared.admission).not.toHaveProperty('entrySuspensionException');
  expect(check(shared)).toMatchObject({
    status: 'MET',
    title: expect.stringContaining('10949'),
  });
  const after: UsDraft = {
    ...before,
    admission: { ...before.admission, visaDecisionOn: '2026-01-01' },
  };
  expect(us.activeAnswers!(after).admission).not.toHaveProperty(
    'entrySuspension10949Exception',
  );
  expect(check(after)).toMatchObject({
    status: 'NOT_MET',
    title: expect.stringContaining('10998'),
  });
  const undated = {
    ...before,
    admission: {
      ...before.admission,
      visaDecisionOn: undefined,
      interviewOn: '2025-12-29',
    },
  };
  const beforeStart: UsDraft = {
    ...before,
    simulationDate: '2025-06-05',
    admission: {
      ...before.admission,
      visaDecisionOn: '2025-06-08',
      interviewOn: '2025-06-06',
      entrySuspension10949Exception: 'no-exception',
    },
  };
  const undatedBeforeStart: UsDraft = {
    ...beforeStart,
    admission: { ...beforeStart.admission, visaDecisionOn: undefined },
  };
  for (const [draft, versions] of [
    [beforeStart, []],
    [undatedBeforeStart, ['entrySuspension10949', 'entrySuspension']],
    [before, ['entrySuspension10949']],
    [undated, ['entrySuspension10949', 'entrySuspension']],
    [after, ['entrySuspension']],
  ] as const) {
    const html = renderStep(draft, 10, 'en');
    const linked = decodeDraft(us, encodeDraft(us, draft))!;
    for (const version of [
      'entrySuspension10949',
      'entrySuspension',
    ] as const) {
      for (const suffix of ['Covered', 'Exception'] as const) {
        const key = `${version}${suffix}` as const;
        const visible = versions.some((item) => item === version);
        expect(html.includes(`id="us-admission-${key}"`)).toBe(visible);
        expect(linked.admission?.[key]).toBe(
          visible ? draft.admission?.[key] : undefined,
        );
      }
    }
  }
  expect(check(decodeDraft(us, encodeDraft(us, undated))!)).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-236'],
  });
  expect(
    us.decodeDraft(beforeStart)?.admission?.entrySuspension10949Exception,
  ).toBe('no-exception');
  expect(check(decodeDraft(us, encodeDraft(us, beforeStart))!)).toMatchObject({
    status: 'MET',
    applicable: false,
  });
  expect(
    check(decodeDraft(us, encodeDraft(us, undatedBeforeStart))!),
  ).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-236'],
    explanation: expect.stringContaining('before 2025-06-09'),
  });
  for (const invalid of ['', 'family-only']) {
    const malformed = {
      ...before,
      admission: {
        ...before.admission,
        entrySuspension10949Exception: invalid as never,
      },
    };
    expect(us.decodeDraft(malformed, true)).toBeUndefined();
    expect(decodeDraft(us, encodeDraft(us, malformed))).toBeUndefined();
  }
});

test.each([
  [undefined, false, true, 'no-exception', 'UNKNOWN'],
  ['2025-06-08', undefined, undefined, undefined, 'MET'],
  ['2025-12-31', false, undefined, undefined, 'MET'],
  ['2026-01-02', undefined, true, 'no-exception', 'NOT_MET'],
] as const)(
  'Senegal consular visa questions and share readback at issuance date %s',
  (visaDecisionOn, earlierCovered, laterCovered, laterException, status) => {
    // SRC-280 §5(k) lists Senegal; SRC-281 §§2–3 do not.
    const draft = immigrantDraft(
      'US-FAMILY',
      {
        process: 'consular',
        visaDecisionOn,
        entrySuspension10949Covered: false,
        entrySuspension10949Exception: 'exception-applies',
        entrySuspensionCovered: true,
        entrySuspensionException: 'no-exception',
      },
      { simulationDate: '2025-06-05' },
    );
    const html = renderStep(draft, 10, 'en');
    const linked = decodeDraft(us, encodeDraft(us, draft))!;
    for (const [field, answer] of [
      ['entrySuspension10949Covered', earlierCovered],
      ['entrySuspension10949Exception', undefined],
      ['entrySuspensionCovered', laterCovered],
      ['entrySuspensionException', laterException],
    ] as const) {
      expect(html.includes(`id="us-admission-${field}"`)).toBe(
        answer !== undefined,
      );
      expect(linked.admission?.[field]).toBe(answer);
    }
    expect(us.decodeDraft(draft)?.admission).toMatchObject({
      entrySuspension10949Exception: 'exception-applies',
      entrySuspensionException: 'no-exception',
    });
    const check = (input: UsDraft) =>
      pathwayOf(input, 'en').checks.find(
        ({ id }) => id === 'US-ENTRY-SUSPENSION',
      );
    expect(check(linked)?.status).toBe(status);
    expect(check(linked)).toEqual(check(draft));
  },
);

test('historical 212(e) links retain dated stage evidence and reject invalid choices', () => {
  const draft = immigrantDraft(
    'US-FAMILY',
    {
      process: 'adjustment',
      exchangeVisitor: true,
      i485FiledOn: '2004-04-01',
      i485DecisionOn: '2004-08-01',
      historicalExchange: { jStatusOn: '1990-01-01', governmentFunding: true },
      historicalHomeResidenceAtFiling: {
        confirmedOn: '2004-04-01',
        finding: 'unmet',
      },
      historicalHomeResidence: {
        confirmedOn: '2004-08-01',
        finding: 'historical-waiver',
        waiverGrantedOn: '2004-06-01',
        waiverAuthority: 'homeland-security',
        waiverBasis: 'exceptional-hardship',
      },
    },
    { simulationDate: '2004-08-01' },
  );
  const shared = decodeDraft(us, encodeDraft(us, draft))!;
  expect(shared.admission).toMatchObject(draft.admission!);
  const html = render(
    <ResultView country={us} result={us.run(shared, 'en')} draft={shared} />,
    'en',
  );
  for (const [issue, page] of [
    ['1972-04-11', 20],
    ['1972-04-25', 49],
    ['1972-08-29', 18],
  ]) {
    expect(html).toContain(
      `href="https://www.govinfo.gov/content/pkg/FR-${issue}/pdf/FR-${issue}.pdf#page=${page}"`,
    );
  }
  const find = (input: UsDraft, id: string) =>
    pathwayOf(input, 'en').checks.find((check) => check.id === id);
  expect(find(shared, 'US-HOME-RESIDENCE-212E-RECEIPT')?.status).toBe(
    'NOT_MET',
  );
  expect(find(shared, 'US-HOME-RESIDENCE-212E')?.status).toBe('MET');
  const moved = {
    ...shared,
    admission: { ...shared.admission, i485DecisionOn: '2004-08-02' },
  };
  expect(find(moved, 'US-HOME-RESIDENCE-212E')?.status).toBe('UNKNOWN');
  const linkedAfterMove = decodeDraft(us, encodeDraft(us, moved))!;
  expect(linkedAfterMove.admission?.historicalHomeResidence).toEqual(
    draft.admission?.historicalHomeResidence,
  );
  expect(find(linkedAfterMove, 'US-HOME-RESIDENCE-212E')?.status).toBe(
    'UNKNOWN',
  );
  expect(
    find(
      {
        ...linkedAfterMove,
        admission: {
          ...linkedAfterMove.admission,
          i485DecisionOn: '2004-08-01',
        },
      },
      'US-HOME-RESIDENCE-212E',
    )?.status,
  ).toBe('MET');
  const current = {
    ...shared,
    simulationDate: '2026-12-03',
    admission: {
      ...shared.admission,
      i485DecisionOn: '2026-12-03',
      homeResidence: 'unmet' as const,
    },
  };
  expect(us.activeAnswers!(current).admission).not.toHaveProperty(
    'historicalHomeResidence',
  );
  expect(find(current, 'US-HOME-RESIDENCE-212E')?.status).toBe('NOT_MET');
  for (const field of ['finding', 'waiverAuthority', 'waiverBasis'] as const) {
    for (const invalid of ['', 'waived']) {
      const malformed = {
        ...draft,
        admission: {
          ...draft.admission,
          historicalHomeResidence: {
            ...draft.admission!.historicalHomeResidence!,
            [field]: invalid,
          },
        },
      };
      expect(us.decodeDraft(malformed, true)).toBeUndefined();
      expect(decodeDraft(us, encodeDraft(us, malformed))).toBeUndefined();
    }
  }
});

const historicalGrounds = [
  'governmentFunding',
  'listedSkill',
  'graduateMedicalTraining',
] as const;

test.each([
  ['1972-05-24', '1972-05-24', false, 'MET'],
  ['1972-05-24', '1972-05-25', false, 'MET'],
  ['1972-05-25', '1972-05-25', true, 'NOT_MET'],
  ['1972-05-26', '1972-05-26', true, 'NOT_MET'],
] as const)(
  'historical Skills List answer visibility and sharing follow the effective date (%s / %s)',
  (jStatusOn, visaDecisionOn, visible, status) => {
    const draft = immigrantDraft(
      'US-FAMILY',
      {
        process: 'consular',
        visaDecisionOn,
        exchangeVisitor: true,
        historicalExchange: {
          jStatusOn,
          governmentFunding: false,
          listedSkill: true,
        },
        historicalHomeResidence: {
          confirmedOn: visaDecisionOn,
          finding: 'unmet',
        },
      },
      { simulationDate: visaDecisionOn },
    );
    const html = renderStep(draft, 10, 'en');
    expect(
      html.includes('id="us-admission-historicalExchange-listedSkill"'),
    ).toBe(visible);
    expect(
      us.decodeDraft(draft)?.admission?.historicalExchange?.listedSkill,
    ).toBe(true);
    const linked = decodeDraft(us, encodeDraft(us, draft))!;
    expect(linked.admission?.historicalExchange?.listedSkill).toBe(
      visible ? true : undefined,
    );
    for (const candidate of [draft, linked]) {
      const check = pathwayOf(candidate, 'en').checks.find(
        ({ id }) => id === 'US-HOME-RESIDENCE-212E',
      );
      expect(check?.status).toBe(status);
    }
  },
);

test.each([
  ['adjustment', 'historicalHomeResidenceAtFiling', 'RECEIPT'],
  ['consular', 'historicalHomeResidenceAtApplication', 'APPLICATION'],
] as const)(
  'historical 212(e) %s omits unused residence evidence from questions and links',
  (process, firstField, firstStage) => {
    const firstDate = '2004-04-01';
    const lastDate = '2004-08-01';
    const fields = [firstField, 'historicalHomeResidence'] as const;
    const noGrounds = {
      jStatusOn: '2000-01-01',
      governmentFunding: false,
      listedSkill: false,
      graduateMedicalTraining: false,
    };
    const admission: NonNullable<UsDraft['admission']> = {
      process,
      ...(process === 'adjustment'
        ? { i485FiledOn: firstDate, i485DecisionOn: lastDate }
        : { interviewOn: firstDate, visaDecisionOn: lastDate }),
      exchangeVisitor: true,
      historicalExchange: noGrounds,
      [firstField]: { confirmedOn: firstDate, finding: 'unmet' },
      historicalHomeResidence: {
        confirmedOn: lastDate,
        finding: 'unmet' as const,
      },
    };
    const draft = immigrantDraft('US-FAMILY', admission, {
      simulationDate: process === 'adjustment' ? lastDate : firstDate,
    });
    const cases = [
      { grounds: noGrounds, visible: false, status: 'MET' },
      ...historicalGrounds.flatMap((ground) =>
        [true, undefined].map((answer) => ({
          grounds: { ...noGrounds, [ground]: answer },
          visible: true,
          status: answer ? 'NOT_MET' : 'UNKNOWN',
        })),
      ),
    ];
    for (const { grounds, visible, status } of cases) {
      const input = {
        ...draft,
        admission: { ...draft.admission, historicalExchange: grounds },
      };
      const stored = us.decodeDraft(input)!;
      const linked = decodeDraft(us, encodeDraft(us, input))!;
      const html = renderStep(input, 10, 'en');
      for (const field of fields) {
        expect(stored.admission?.[field]).toEqual(admission[field]);
        expect(html.includes(`id="us-admission-${field}-finding"`)).toBe(
          visible,
        );
        expect(linked.admission?.[field]).toEqual(
          visible ? admission[field] : undefined,
        );
      }
      expect(linked.admission?.historicalExchange).toEqual(
        JSON.parse(JSON.stringify(grounds)),
      );
      for (const scenario of [input, linked]) {
        const checks = pathwayOf(scenario, 'en').checks;
        expect(
          checks.find(({ id }) => id === `US-HOME-RESIDENCE-212E-${firstStage}`)
            ?.status,
        ).toBe(status);
        expect(
          checks.find(({ id }) => id === 'US-HOME-RESIDENCE-212E')?.status,
        ).toBe(status);
      }
    }
  },
);

// SRC-311, 8 USCIS-PM O.5(B)(3)–(4): from 2026-08-14 leaving with advance
// parole or TPS travel authorization is a departure for the bars (task 249).
const historyCheck = (draft: UsDraft) =>
  pathwayOf(draft).checks.find(
    (check) => check.id === 'US-C40-IMMIGRATION-HISTORY',
  )!;

test.each(['US-FAMILY', 'US-TRAVEL'] as const)(
  'the travel document question is shown, kept and shared only for a departure before 2026-08-14 (%s, task 249)',
  (pathway) => {
    const returning = pathway === 'US-TRAVEL';
    const prefix = returning ? 'us-travel-admission' : 'us-admission';
    const draft = (leftOn: string): UsDraft => {
      const unlawfulDeparture = {
        leftOn,
        qualifyingDays: 400,
        advanceParoleOrTps: true,
      };
      const travel = travelDraft();
      return returning
        ? {
            ...travel,
            travel: { ...travel.travel, admission: { unlawfulDeparture } },
          }
        : spouseAdjustment({ unlawfulDeparture });
    };
    const answers = (value?: UsDraft) =>
      (returning ? value?.travel?.admission : value?.admission)!;
    const answer = (value?: UsDraft) =>
      (answers(value).unlawfulDeparture as { advanceParoleOrTps?: boolean })
        .advanceParoleOrTps;
    for (const [leftOn, shown] of [
      ['', false],
      ['2026-08-13', true],
      ['2026-08-14', false],
    ] as const) {
      const input = draft(leftOn);
      for (const [locale, wording] of [
        ['zh-CN', usFormZh],
        ['en', usFormEn],
      ] as const)
        expect(
          renderStep(input, 12, locale).includes(
            `for="${prefix}-unlawfulDeparture-advanceParoleOrTps">${wording['us.field.advanceParoleOrTps']}</label>`,
          ),
          `${leftOn} ${locale}`,
        ).toBe(shown);
      expect(answer(us.activeAnswers!(input))).toBe(shown || undefined);
      if (!leftOn) continue;
      expect(answer(decodeDraft(us, encodeDraft(us, input)))).toBe(
        shown || undefined,
      );
      // The local draft keeps the answer in case the date changes back.
      expect(us.decodeDraft(input)).toEqual(input);
    }
  },
);

test('drafts and links without the travel document answer open and leave an earlier bar to be confirmed (task 249)', () => {
  const saved = (leftOn: string, qualifyingDays: number) =>
    spouseAdjustment({ unlawfulDeparture: { leftOn, qualifyingDays } });
  for (const [leftOn, days, status] of [
    ['2026-08-13', 400, 'UNKNOWN'],
    ['2026-08-13', 180, 'MET'],
    ['2026-08-14', 400, 'NOT_MET'],
  ] as const) {
    const draft = saved(leftOn, days);
    expect(us.decodeDraft(draft, true)).toEqual(draft);
    const linked = decodeDraft(us, encodeDraft(us, draft))!;
    expect(linked).toEqual(draft);
    for (const opened of [draft, linked])
      expect(historyCheck(opened).status, `${leftOn} ${days}`).toBe(status);
  }
  const answered = (advanceParoleOrTps: unknown) => {
    const draft = saved('2026-08-13', 400);
    return {
      ...draft,
      admission: {
        ...draft.admission,
        unlawfulDeparture: {
          ...(draft.admission!.unlawfulDeparture as object),
          advanceParoleOrTps,
        },
      },
    } as UsDraft;
  };
  for (const [answer, status] of [
    [true, 'MET'],
    [false, 'NOT_MET'],
  ] as const) {
    const linked = decodeDraft(us, encodeDraft(us, answered(answer)))!;
    expect(linked).toEqual(answered(answer));
    expect(historyCheck(linked).status).toBe(status);
  }
  expect(us.decodeDraft(answered('yes'))).toBeUndefined();
});

test('the gap summary asks about the travel document when only that is open (task 271)', () => {
  const draft = spouseAdjustment({
    unlawfulDeparture: { leftOn: '2026-08-13', qualifyingDays: 400 },
  });
  for (const [locale, question] of [
    ['zh-CN', '请确认离境前是否已取得 advance parole 文件或 TPS 旅行许可。'],
    [
      'en',
      'Confirm whether you had an advance parole document or TPS travel authorization before leaving.',
    ],
  ] as const) {
    const gap = gapRules(pathwayOf(draft, locale)).find(
      ({ id }) => id === 'US-C40-IMMIGRATION-HISTORY',
    )!;
    expect(firstSentence(gap.explanation, locale)).toBe(question);
  }
});

test('the departure and pending-travel hints give the travel document rule with its date, days and years (task 249)', () => {
  const {
    authorizedTravelCountsFrom: from,
    shortDays,
    shortBarYears,
    longBarYears,
  } = unitedStatesFull2026_11.values.unlawfulPresence.value;
  // The text after a question's hint starts with the hint.
  const hint = (html: string, id: string) => html.split(`id="${id}-hint"`)[1];
  for (const locale of ['zh-CN', 'en'] as const) {
    const departure = hint(
      renderStep(spouseAdjustment(), 12, locale),
      'us-admission-unlawfulDeparture',
    );
    const travel = hint(
      renderStep(
        {
          ...spouseAdjustment(),
          trips: [{ departed: '2026-01-01', returned: '2026-01-10' }],
        },
        1,
        locale,
      ),
      'us-trips-0-i485Travel',
    );
    for (const text of [departure, travel]) {
      expect(text).toContain(from);
      expect(text).toContain(` ${shortDays} `);
      expect(text).toMatch(
        new RegExp(`${shortBarYears}\\D{1,12}${longBarYears}`),
      );
      expect(text).toContain('advance parole');
      expect(text).toContain('TPS');
    }
  }
  expect(usFormZh['us.hint.unlawfulDeparture']).toContain(
    '在这之前持这两种文件离境的不算。持难民旅行证件离境的，不论日期都算。',
  );
  expect(usFormEn['us.hint.unlawfulDeparture']).toContain(
    'Leaving with either document before that date does not count. Leaving with a refugee travel document counts whatever the date.',
  );
  // O.5(B) footnote 38: days before a departure that does not count are not
  // reset, so the next departure can still trigger a bar.
  expect(usFormZh['us.hint.unlawfulDeparture']).toContain(
    '多次离境的，填禁令到期最晚的那一次。因持证而不算的离境，之前累计的天数在下次离境时仍要计入。',
  );
  expect(usFormEn['us.hint.unlawfulDeparture']).toContain(
    'If you left more than once, enter the departure whose bar ends latest. Unlawful presence before a departure that does not count carries over to the next one.',
  );
  // The travel question covers the refugee travel document too, and names the
  // question to complete in the later step once.
  for (const [text, document, question] of [
    [
      usFormZh['us.hint.i485Travel'],
      '持难民旅行证件出境的，不论日期都算。',
      '非法居留后离境',
    ],
    [
      usFormEn['us.hint.i485Travel'],
      'Leaving with a refugee travel document counts whatever the date.',
      'Departure after unlawful presence',
    ],
  ]) {
    expect(text).toContain(document);
    expect(text.split(question)).toHaveLength(2);
  }
});

test('the policy page cites the travel document rule for the immigration-history condition (task 249)', () => {
  const rule = us.policy.rules['us.current-law-2026-11'].find(
    ({ id }) => id === 'US-C40-IMMIGRATION-HISTORY',
  )!;
  const locators = rule.sources
    .filter(({ srcId }) => srcId === 'SRC-311')
    .map(({ locator }) => locator);
  expect(locators).toEqual(
    expect.arrayContaining([
      'USCIS-PM 8.O.5(B)(3)–(4)',
      'PA-2026-21 pp1–2',
      'USCIS-PM 8.O.5(B), fn. 3, 5',
    ]),
  );
});

test('the policy change log dates the travel document rule and automatic Selective Service registration from the parameters (task 249)', () => {
  const { unlawfulPresence, selective } = unitedStatesFull2026_11.values;
  const entry = (date: string) => {
    const [change, ...others] = us.policy.changelog.filter(
      (item) => item.date === date,
    );
    expect(others).toEqual([]);
    return change;
  };
  const travel = entry(unlawfulPresence.value.authorizedTravelCountsFrom);
  const registration = entry(selective.value.automaticFrom);
  const locators = ({ sources }: typeof travel) =>
    sources.map(({ srcId, locator }) => `${srcId} ${locator}`);
  expect(locators(travel)).toEqual([
    'SRC-311 USCIS-PM 8.O.5(B)(3)–(4)',
    'SRC-311 PA-2026-21 pp1–2',
  ]);
  expect(locators(registration)).toEqual([
    'SRC-295 50 U.S.C. § 3802 note: Pub. L. 119-60, div. A, title V, § 535(a), (c)',
  ]);
  const { shortDays, shortBarYears, longBarYears } = unlawfulPresence.value;
  const { startAge, endAge } = selective.value;
  // The figures come from the parameters; the date stands beside the entry.
  for (const [texts, figures] of [
    [
      [travel.summary, travel.summaryEn],
      [shortDays, shortBarYears, longBarYears],
    ],
    [
      [registration.summary, registration.summaryEn],
      [startAge, endAge],
    ],
  ] as const)
    for (const text of texts) {
      for (const figure of figures)
        expect(text).toMatch(new RegExp(`\\b${figure}\\b`));
      expect(text).not.toMatch(/[{}]|\d{4}-\d{2}-\d{2}/);
    }
  expect(travel.summary).toContain('此前持这两种文件离境的不算');
  expect(travel.summaryEn).toContain(
    'Leaving with either document before this date did not count.',
  );
  expect(registration.summary).toContain('尚未公布');
  expect(registration.summaryEn).toContain('has not said');
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<UnitedStatesPolicyPage />, locale);
    for (const change of [travel, registration]) {
      expect(html).toContain(`data-policy-change="${change.date}"`);
      expect(html).toContain(locale === 'en' ? change.titleEn : change.title);
    }
  }
});

test('the policy change log says how long the 2026 poverty tables are used (task 259)', () => {
  const { effective, feeReliefThrough, i864Effective, i864Through } =
    unitedStatesFull2026_11.values.poverty.value;
  const change = us.policy.changelog.find((item) => item.date === effective)!;
  for (const text of [change.summary, change.summaryEn]) {
    for (const date of [feeReliefThrough, i864Effective, i864Through])
      expect(text).toContain(date);
    expect(text).toContain('2027');
    expect(text).not.toMatch(/[{}]/);
  }
  expect(
    change.sources.map(({ srcId, locator }) => `${srcId} ${locator}`),
  ).toContain('SRC-303 8 CFR 213a.1, Federal poverty line');
});

test('the policy change log dates the required N-400 edition from the parameters (task 259)', () => {
  const { value, sources } = unitedStatesFull2026_11.values.n400FormEdition;
  const [change, ...others] = us.policy.changelog.filter(
    (item) => item.date === value.requiredFrom,
  );
  expect(others).toEqual([]);
  expect(change.sources).toEqual(sources);
  for (const text of [change.summary, change.summaryEn]) {
    expect(text).toContain(value.current);
    expect(text).toContain(value.previous);
    expect(text).not.toMatch(/[{}]/);
  }
  expect(change.summary).toContain('邮戳');
  expect(change.summaryEn).toContain('postmark');
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<UnitedStatesPolicyPage />, locale);
    expect(html).toContain(`data-policy-change="${change.date}"`);
    expect(html).toContain(locale === 'en' ? change.titleEn : change.title);
  }
});

test('the policy change log dates where interviews are held and the end of the pause for 75 countries from the parameters (task 286)', () => {
  const { interviewInResidenceFrom, issuancePause } =
    unitedStatesFull2026_11.values;
  const { countries, effective, endedOn } = issuancePause.value;
  const entry = (date: string) => {
    const [change, ...others] = us.policy.changelog.filter(
      (item) => item.date === date,
    );
    expect(others).toEqual([]);
    return change;
  };
  const interview = entry(interviewInResidenceFrom.value);
  const pause = entry(endedOn);
  expect(interview.sources.map(({ srcId }) => srcId)).toEqual(['SRC-866']);
  expect(pause.sources.map(({ srcId }) => srcId)).toEqual(['SRC-865']);
  // The date of an entry stands beside it. The pause also gives its start.
  for (const text of [interview.summary, interview.summaryEn])
    expect(text).not.toMatch(/[{}]|\d{4}-\d{2}-\d{2}/);
  for (const text of [pause.summary, pause.summaryEn]) {
    expect(text!.match(/\d{4}-\d{2}-\d{2}/g)).toEqual([effective]);
    expect(text).toMatch(new RegExp(`\\b${countries}\\b`));
    expect(text).not.toMatch(/[{}]/);
  }
  expect(interview.summary).toContain('国籍国照常办理的除外');
  expect(interview.summaryEn).toContain(
    'unless they are nationals of another country where services continue',
  );
  expect(pause.summary).toContain('不再有效');
  expect(pause.summary).toContain('公告没有说明这些个案怎样处理');
  expect(pause.summaryEn).toContain('no longer in effect');
  expect(pause.summaryEn).toContain('notice does not say how cases');
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<UnitedStatesPolicyPage />, locale);
    for (const change of [interview, pause]) {
      expect(html).toContain(`data-policy-change="${change.date}"`);
      expect(html).toContain(locale === 'en' ? change.titleEn : change.title);
    }
  }
});

test.each([
  ['2026-12-31', 'MET', undefined, undefined],
  [
    '2027-01-01',
    'NOT_MET',
    '2027-01-01 至 2031-12-31 收件的请愿，标准项目至少投资 USD 1,250,000，合资格的目标就业区（TEA）项目或区域中心计划下的基建项目至少 USD 937,500；2022-03-15 至 2026-12-31 收件的，分别至少 USD 1,050,000 和 USD 800,000。',
    'Petitions received from 2027-01-01 to 2031-12-31 need at least USD 1,250,000 for standard projects, or USD 937,500 for eligible targeted employment area (TEA) projects and infrastructure projects under the regional center program; those received from 2022-03-15 to 2026-12-31 need at least USD 1,050,000 or USD 800,000 respectively.',
  ],
  [
    '2032-01-01',
    'UNKNOWN',
    '投资额从 2032-01-01 起再次调整，下一次调整的数额还没公布，所以待确认。',
    'The investment amounts change again on 2032-01-01 and the new ones have not been published, so the minimum is still to be confirmed.',
  ],
] as const)(
  'the gap summary gives the EB-5 amounts by petition receipt (tasks 259, 291): USD 800,000 received on %s is %s',
  (on, status, zh, en) => {
    const employment: UsDraft['employment'] = {
      category: 'eb5',
      investment: { regionalCenter: false, project: 'tea', capitalUsd: 800000 },
    };
    const drafts = [
      // Already received, and still to be filed with Form I-485.
      immigrantDraft(
        'US-EMPLOYMENT',
        {
          process: 'adjustment',
          petitionStatus: 'pending',
          petitionFiledOn: on,
        },
        { simulationDate: '2032-01-05', employment },
      ),
      immigrantDraft(
        'US-EMPLOYMENT',
        { process: 'adjustment', petitionStatus: 'filed-with-i485' },
        { simulationDate: on, employment },
      ),
    ];
    for (const draft of drafts)
      for (const [locale, missing] of [
        ['zh-CN', zh],
        ['en', en],
      ] as const) {
        const pathway = pathwayOf(draft, locale);
        const id = 'US-C31-INVESTMENT-AMOUNT';
        expect(pathway.checks.find((item) => item.id === id)!.status).toBe(
          status,
        );
        // The gap summary shows only the first sentence.
        const gap = gapRules(pathway).find((item) => item.id === id);
        expect(gap && firstSentence(gap.explanation, locale)).toBe(missing);
      }
  },
);

test('the policy page dates the EB-5 investment amounts and says what they replace (task 291)', () => {
  const { amounts, nextAdjustment } = unitedStatesFull2026_11.values.eb5.value;
  const [earlier, latest] = amounts;
  const [change, ...others] = us.policy.changelog.filter(
    (item) => item.date === latest.from,
  );
  expect(others).toEqual([]);
  expect(change.sources.map(({ srcId }) => srcId)).toEqual([
    'SRC-868',
    'SRC-307',
  ]);
  for (const text of [change.summary, change.summaryEn]) {
    // The new amounts first, then the ones they replace.
    expect(text!.match(/USD [\d,]*\d/g)).toEqual(
      [latest, earlier]
        .flatMap(({ standardUsd, reducedUsd }) => [standardUsd, reducedUsd])
        .map((amount) => `USD ${amount.toLocaleString('en')}`),
    );
    // Petitions received before the previous amounts fall under older rules.
    expect(text!.match(/\d{4}-\d{2}-\d{2}/g)).toEqual([
      addDays(nextAdjustment, -1),
      earlier.from,
    ]);
    expect(text).toMatch(
      /区域中心计划下的基建项目|infrastructure projects under the regional center program/,
    );
    expect(text).not.toMatch(/[{}]/);
  }
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<UnitedStatesPolicyPage />, locale);
    expect(html).toContain(`data-policy-change="${change.date}"`);
    expect(html).toContain(locale === 'en' ? change.titleEn : change.title);
    const row = html.match(
      /<tr data-parameter="eb5">[\s\S]*?<\/tr>\s*<tr data/,
    )![0];
    for (const value of ['2022-03-15', '1,050,000', '2027-01-01', '937,500'])
      expect(row).toContain(value);
  }
});

// 8 CFR 211.1(a)(6) (SRC-080) and the State Department's returning resident
// page (SRC-300): a green card serves for a return on U.S. government orders
// even if it has expired or the absence reached a year (task 267).
const returningDraft = (
  departed: string,
  answers: UsDraft['travel'] = {},
): UsDraft => {
  const draft = travelDraft();
  return {
    ...draft,
    trips: [{ departed, returned: '2026-11-01' }],
    travel: { ...draft.travel, ...answers },
  };
};
const returnDocument = (draft: UsDraft, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  pathwayOf(draft, locale).checks.find(
    ({ id }) => id === 'US-C22-RETURN-DOCUMENT',
  )!;

test.each([
  ['2025-11-02', true, false],
  ['2025-11-01', true, true],
  ['2026-10-01', false, true],
] as const)(
  'leaving on %s with the card valid %s asks about a government posting: %s (task 267)',
  (departed, documentValidAtReturn, asked) => {
    const draft = returningDraft(departed, {
      documentValidAtReturn,
      officialOrders: true,
    });
    for (const locale of ['zh-CN', 'en'] as const) {
      const html = renderStep(draft, 6, locale);
      for (const key of [
        'us.field.officialOrders',
        'us.hint.officialOrders',
      ] as const)
        expect(html.includes(t(key, locale)), key).toBe(asked);
    }
    // A link carries the answer only while the question is asked.
    const linked = decodeDraft(us, encodeDraft(us, draft))!;
    expect(linked.travel?.officialOrders).toBe(asked ? true : undefined);
    expect(returnDocument(linked).status).toBe('MET');
    // Links from before the question leave it to confirm when it matters.
    const earlier = returningDraft(departed, { documentValidAtReturn });
    expect(returnDocument(earlier).status).toBe(asked ? 'UNKNOWN' : 'MET');
  },
);

test('the posting question needs a complete trip and a green card (task 267)', () => {
  const draft = returningDraft('2025-01-01', {
    documentValidAtReturn: false,
    officialOrders: true,
  });
  expect(us.activeAnswers!(draft).travel?.officialOrders).toBe(true);
  for (const other of [
    { ...draft, trips: [] },
    { ...draft, trips: [{ departed: '2025-01-01' }] as UsDraft['trips'] },
    { ...draft, trips: [{ returned: '2026-11-01' }] as UsDraft['trips'] },
    {
      ...draft,
      travel: { ...draft.travel, returnDocument: 'reentry-permit' as const },
    },
  ])
    expect(us.activeAnswers!(other).travel).not.toHaveProperty(
      'officialOrders',
    );
});

test('a comparison keeps the posting answer, or asks for it, as the return date moves (task 267)', () => {
  const returning = (draft: UsDraft, returnOn: string) =>
    us.whatif.apply(draft, { ...us.whatif.initial(draft), returnOn });
  const posted = returningDraft('2025-06-01', { officialOrders: true });
  for (const returnOn of ['2026-05-31', '2026-06-01'])
    expect(returnDocument(returning(posted, returnOn)).status).toBe('MET');
  const refused = returningDraft('2025-06-01', { officialOrders: false });
  expect(returnDocument(returning(refused, '2026-05-31')).status).toBe('MET');
  expect(returnDocument(returning(refused, '2026-06-01')).status).toBe(
    'NOT_MET',
  );
  // An ordinary trip stretched to a year was never asked about.
  const ordinary = travelDraft();
  const { becameUnmet } = diffPathways(
    pathwayOf(ordinary, 'en'),
    pathwayOf(returning(ordinary, '2027-11-01'), 'en'),
  );
  const flipped = (id: string) => becameUnmet.find((item) => item.id === id)!;
  for (const id of ['US-C22-RETURN-DOCUMENT', 'US-TIME-TRAVEL']) {
    expect(flipped(id).status, id).toBe('UNKNOWN');
    expect(firstSentence(flipped(id).explanation, 'en'), id).toMatch(
      /^Confirm whether .*U\.S\. government postings/,
    );
  }
});

test('the gap summary names what to confirm about a posting (task 267)', () => {
  const missing = (draft: UsDraft, locale: 'zh-CN' | 'en') => {
    const gap = gapRules(pathwayOf(draft, locale)).find(
      ({ id }) => id === 'US-C22-RETURN-DOCUMENT',
    )!;
    return firstSentence(gap.explanation, locale);
  };
  const expired = returningDraft('2026-10-01', {
    documentValidAtReturn: false,
  });
  expect(missing(expired, 'zh-CN')).toMatch(
    /^请确认是否属于美国政府派驻的例外：.*个月内返美。$/,
  );
  expect(missing(expired, 'en')).toMatch(
    /^Confirm whether the exception .* months after them\.$/,
  );
  // The conditional status behind an expired card may have ended.
  const conditional: UsDraft = {
    ...expired,
    conditional: 'marriage',
    travel: { ...expired.travel, officialOrders: true },
  };
  expect(missing(conditional, 'zh-CN')).toMatch(
    /^请确认条件居留身份没有终止：.*暂停计算。$/,
  );
  expect(missing(conditional, 'en')).toMatch(
    /^Confirm that conditional residence .* federal government orders\.$/,
  );
  // Without the card type, that comes first (task 271).
  const untyped = { ...conditional, conditional: undefined };
  expect(missing(untyped, 'zh-CN')).toMatch(
    /^请先选择绿卡类型：.*I-751.*暂停计算。$/,
  );
  expect(missing(untyped, 'en')).toMatch(
    /^Choose the green card type first: .*I-751.* during the posting\)\.$/,
  );
});

test.each([
  ['none', 'NOT_MET'],
  [undefined, 'UNKNOWN'],
] as const)(
  'a comparison past the ten years since leaving a party shows them as met (%s, task 271)',
  (exception, status) => {
    const draft: UsDraft = {
      ...naturalizationDraft,
      naturalization: {
        party: { membership: 'former', endedOn: '2020-01-01', exception },
      },
    };
    const on = (simulationDate: string) =>
      pathwayOf(
        us.whatif.apply(draft, {
          ...us.whatif.initial(draft),
          simulationDate,
        }),
      );
    const years = (group: CountryPathway['checks']) =>
      group.find(({ id }) => id === 'US-TIME-PARTY')?.status;
    const before = pathwayOf(draft);
    expect(years(before.checks)).toBe(status);
    expect(
      years(diffPathways(before, on('2030-01-01')).becameMet),
    ).toBeUndefined();
    expect(years(diffPathways(before, on('2030-01-02')).becameMet)).toBe('MET');
  },
);

test.each([
  ['officialOrders', 'followingMonths 4', 'US-C22-RETURN-DOCUMENT'],
  ['visaRegistration', 'responseYears 1', 'US-NVC-DS-260'],
  ['interviewInResidenceFrom', '2025-11-01', 'US-NVC-INTERVIEW'],
  ['issuancePause', 'endedOn 2026-08-21', 'US-ISSUANCE-PAUSE'],
] as const)(
  'the policy page lists %s (%s) and its sources for %s (task 267)',
  (name, value, id) => {
    const html = render(<UnitedStatesPolicyPage />, 'en');
    const row = html.match(
      new RegExp(`<tr data-parameter="${name}">[\\s\\S]*?</tr>`),
    )![0];
    expect(row.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ')).toContain(value);
    const rules = us.policy.rules['us.current-law-2026-11'];
    expect(rules.find((rule) => rule.id === id)!.sources).toEqual(
      expect.arrayContaining(unitedStatesFull2026_11.values[name].sources),
    );
  },
);

test('the civil documents question says what does not count as missing (task 267)', () => {
  const draft = immigrantDraft('US-FAMILY', { process: 'consular' });
  for (const [locale, hint] of [
    ['zh-CN', '列为无法取得的文件，不算“缺少”。'],
    ['en', 'lists as unavailable does not count as missing.'],
  ] as const)
    expect(renderStep(draft, 10, locale)).toContain(hint);
});

test.each(['reentry-permit', 'sb1'] as const)(
  'a year abroad with %s is not listed as a missed green card limit (task 268)',
  (document) => {
    const draft = returningDraft('2025-10-01', {
      returnDocument: document,
      permitAppliedInUs: true,
      permitBiometricsInUs: true,
      sb1OutsideControl: 'cleared',
    });
    const pathway = pathwayOf(draft);
    // Other conditions are still open, so the gap list is shown.
    expect(pathway.status).toBe('UNKNOWN');
    expect(returnDocument(draft).status).toBe('MET');
    const gaps = gapRules(pathway).map(({ id }) => id);
    expect(gaps).not.toContain('US-TIME-TRAVEL');
    expect(gaps.length).toBeGreaterThan(0);
    // The result page puts it with the conditions that do not apply.
    const title = '绿卡作为返美证件的离境时限';
    const groups = [
      ...render(
        <ResultView
          country={us}
          result={us.run(draft, 'zh-CN')}
          draft={draft}
        />,
      ).matchAll(/<li[^>]*data-status="([^"]+)"><strong>([^<]+)<\/strong>/g),
    ].filter(([, , name]) => name === title);
    expect(groups.map(([, group]) => group)).toEqual(['NOT_APPLICABLE']);
    // A comparison does not bring it back when the return date moves.
    const later = us.whatif.apply(draft, {
      ...us.whatif.initial(draft),
      returnOn: '2026-12-01',
    });
    const diff = diffPathways(pathway, pathwayOf(later));
    for (const group of [
      diff.becameMet,
      diff.becameUnmet,
      diff.stillUnmet,
      diff.becameInapplicable,
    ])
      expect(group.map(({ id }) => id)).not.toContain('US-TIME-TRAVEL');
  },
);

// INA 216(g)(1) (SRC-079) and USCIS-PM 6.I.3(D) (SRC-297): orders abroad
// suspend the I-751 filing period, here 2026-03-07 to 2026-06-04 (task 268).
const lateJointDraft = (
  answers: NonNullable<UsDraft['conditions']>['marriage'] = {},
  simulationDate = '2026-12-22',
): UsDraft => ({
  ...conditionsDraft,
  simulationDate,
  permanentResident: '2024-06-05',
  conditions: {
    marriage: { ...conditionsDraft.conditions!.marriage, ...answers },
  },
});
const filingPeriod = (draft: UsDraft, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  pathwayOf(draft, locale).checks.find(
    ({ id }) => id === 'US-TIME-CONDITIONS-FILING',
  )!;
const postingAnswers = {
  overseasOrders: true,
  overseasFrom: '2025-01-01',
  overseasUntil: 'still-posted',
} as const;

test('the I-751 posting question appears only once the joint period has passed (task 268)', () => {
  const asked = (draft: UsDraft, locale: 'zh-CN' | 'en') => {
    const html = renderStep(draft, 5, locale);
    return (['overseasOrders', 'overseasFrom', 'overseasUntil'] as const).map(
      (name) => html.includes(`for="us-conditions-marriage-${name}"`),
    );
  };
  for (const locale of ['zh-CN', 'en'] as const) {
    const at = (
      on: string,
      answers: Parameters<typeof lateJointDraft>[0],
      extra: Partial<UsDraft> = {},
    ) => asked({ ...lateJointDraft(answers, on), ...extra }, locale);
    expect(at('2026-06-04', postingAnswers)).toEqual([false, false, false]);
    expect(at('2026-06-05', postingAnswers)).toEqual([true, true, true]);
    // The dates follow a Yes only.
    expect(at('2026-06-05', {})).toEqual([true, false, false]);
    expect(at('2026-06-05', { overseasOrders: false })).toEqual([
      true,
      false,
      false,
    ]);
    for (const filing of ['divorce', 'separate-child'] as const)
      expect(at('2026-06-05', { ...postingAnswers, filing })).toEqual([
        false,
        false,
        false,
      ]);
    // Dates still to enter in an earlier step hide it.
    for (const extra of [
      { permanentResident: undefined },
      { permanentResident: '2024-06' },
      { principalConditional: '' },
    ])
      expect(at('2026-06-05', postingAnswers, extra)).toEqual([
        false,
        false,
        false,
      ]);
  }
});

test.each(['zh-CN', 'en'] as const)(
  'both I-751 date hints ask for the last posting that started by the original deadline (%s)',
  (locale) => {
    const first = {
      overseasOrders: true,
      overseasFrom: '2025-01-01',
      overseasUntil: '2026-03-31',
      lateFilingExcuse: 'barred',
    } as const;
    const last = {
      ...first,
      overseasFrom: '2026-04-06',
      overseasUntil: '2026-09-30',
    };
    const html = renderStep(lateJointDraft(last), 5, locale);
    for (const text of locale === 'en'
      ? [
          'enter postings that follow on from each other as one. Otherwise enter the dates of the last posting that began on or before the original filing deadline',
          'Other postings may also suspend the Form I-751 filing period',
          'keep the orders and travel records',
          'If the result says you are late, check with USCIS',
        ]
      : [
          '前后相接的请合成一段填写；不相接的，请填写在原递交期截止当天或以前开始的最后一段的起止日期',
          '其他派驻也可能使 I-751 的递交期暂停',
          '请保留派驻命令和行程证明',
          '如果结果显示逾期，请先向 USCIS 核实',
        ])
      expect(html.split(text)).toHaveLength(3);

    // One posting, then two that both began before the original deadline.
    expect(
      filingPeriod(lateJointDraft(first, '2026-06-20'), locale).status,
    ).toBe('MET');
    expect(filingPeriod(lateJointDraft(first), locale).status).toBe('NOT_MET');
    expect(filingPeriod(lateJointDraft(last), locale).status).toBe('UNKNOWN');
    expect(
      filingPeriod(lateJointDraft(last, '2026-12-30'), locale).status,
    ).toBe('NOT_MET');

    // The first posting spans the deadline and the second begins after it.
    const spanning = { ...first, overseasUntil: '2026-07-01' };
    const after = { ...last, overseasFrom: '2026-07-02' };
    expect(
      filingPeriod(lateJointDraft(spanning, '2026-07-15'), locale).status,
    ).toBe('MET');
    expect(
      filingPeriod(lateJointDraft(after, '2026-07-15'), locale).status,
    ).toBe('NOT_MET');
  },
);

test('posting answers travel in a link only while they are asked for (task 268)', () => {
  const draft = lateJointDraft(postingAnswers);
  expect(decodeDraft(us, encodeDraft(us, draft))).toEqual(draft);
  expect(filingPeriod(draft).status).toBe('MET');
  expect(pathwayOf(draft).earliestDate).toBe('2026-12-22');
  const inPeriod = lateJointDraft(postingAnswers, '2026-04-01');
  const linked = decodeDraft(us, encodeDraft(us, inPeriod))!;
  for (const name of Object.keys(postingAnswers))
    expect(linked.conditions?.marriage).not.toHaveProperty(name);
  expect(filingPeriod(linked).status).toBe('MET');
  // Links from before the question leave a refused reason to confirm.
  const earlier = lateJointDraft({ lateFilingExcuse: 'barred' });
  expect(decodeDraft(us, encodeDraft(us, earlier))).toEqual(earlier);
  expect(filingPeriod(earlier).status).toBe('UNKNOWN');
  expect(
    filingPeriod(
      lateJointDraft({ lateFilingExcuse: 'barred', overseasOrders: false }),
    ).status,
  ).toBe('NOT_MET');
});

test('a posting must end after it starts, while its dates are shown (task 268)', () => {
  const step = usStepDefinitions.findIndex(
    ({ title }) => title === 'conditions',
  );
  const errors = (answers: Parameters<typeof lateJointDraft>[0]) =>
    us.validateStep({ ...lateJointDraft(answers), step });
  const reversed = {
    overseasOrders: true,
    overseasFrom: '2026-10-01',
    overseasUntil: '2026-09-30',
  } as const;
  expect(errors(reversed)).toEqual({
    'us-conditions-marriage-overseasUntil': 'us.error.order',
  });
  expect(errors({ ...reversed, overseasUntil: 'still-posted' })).toEqual({});
  expect(errors({ ...reversed, overseasOrders: false })).toEqual({});
});

test('the gap summary asks about a posting, then for its dates (task 268)', () => {
  const missing = (draft: UsDraft, locale: 'zh-CN' | 'en') =>
    firstSentence(
      gapRules(pathwayOf(draft, locale)).find(
        ({ id }) => id === 'US-TIME-CONDITIONS-FILING',
      )!.explanation,
      locale,
    );
  const asked = lateJointDraft();
  expect(missing(asked, 'zh-CN')).toBe(
    '请确认在递交期（2026-03-07 至 2026-06-04）内，你、一起递交的配偶或继父母是否奉美军或联邦政府命令驻外。',
  );
  expect(missing(asked, 'en')).toBe(
    'Confirm whether you, the spouse filing with you or a stepparent was abroad on U.S. military or federal government orders during the filing period (2026-03-07 to 2026-06-04).',
  );
  const undated = lateJointDraft({ overseasOrders: true });
  expect(missing(undated, 'zh-CN')).toBe(
    '请补齐驻外的开始日和结束日，才能算出最后递交日。',
  );
  expect(missing(undated, 'en')).toBe(
    'Enter when the posting started and ended so that the last filing day can be worked out.',
  );
});

test('the policy page cites the suspended I-751 period and what to add abroad (task 268)', () => {
  const rules = us.policy.rules['us.current-law-2026-11'];
  expect(
    rules
      .find(({ id }) => id === 'US-TIME-CONDITIONS-FILING')!
      .sources.map(({ srcId, locator }) => `${srcId} ${locator}`),
  ).toEqual(
    expect.arrayContaining([
      'SRC-079 8 U.S.C. § 1186a(g)(1)',
      'SRC-297 USCIS-PM 6.I.3(D)',
      'SRC-297 I-751 Instructions p5, What Initial Evidence Is Required?, Exception',
    ]),
  );
  // Petitions on time get the same note from the I-751 check.
  expect(
    rules
      .find(({ id }) => id === 'US-C16-I751-FILING')!
      .sources.map(({ locator }) => locator),
  ).toContain(
    'I-751 Instructions p5, What Initial Evidence Is Required?, Exception',
  );
});

test('an earlier year abroad is not listed once the latest return was within a year (task 268)', () => {
  const recent = returningDraft('2026-10-01');
  const draft = {
    ...recent,
    trips: [
      { departed: '2023-01-01', returned: '2024-06-01' },
      ...recent.trips!,
    ],
    travel: { ...recent.travel, abandonment: 'pending' as const },
  };
  for (const locale of ['zh-CN', 'en'] as const) {
    const pathway = pathwayOf(draft, locale);
    // Whether residence was abandoned is still open over every trip.
    expect(gapRules(pathway).map(({ id }) => id)).toEqual([
      'US-C22-RESIDENCE-INTENT',
    ]);
    expect(
      pathway.checks.find(({ id }) => id === 'US-TIME-TRAVEL')!.explanation,
    ).toContain(
      locale === 'en'
        ? 'are not assessed here'
        : '更早的离境要看当时用什么证件',
    );
  }
});

// USCIS-PM 6.I.3(C)(1), fn. 25 (SRC-297), task 268.
test('the deployed spouse question follows a joint petition the spouse has not joined (task 268)', () => {
  const draft = (
    answers: NonNullable<UsDraft['conditions']>['marriage'],
  ): UsDraft => ({
    ...conditionsDraft,
    conditions: {
      marriage: {
        ...conditionsDraft.conditions!.marriage,
        interviewRequirement: 'cleared',
        ...answers,
      },
    },
  });
  const signature = (value: UsDraft) =>
    pathwayOf(value).checks.find(({ id }) => id === 'US-C16-I751-FILING')!
      .status;
  for (const [answers, asked] of [
    [{ spouseJoins: false }, true],
    [{ spouseJoins: true }, false],
    [{ spouseJoins: undefined }, false],
    [{ spouseJoins: false, filing: 'divorce' }, false],
    [{ spouseJoins: false, filing: undefined }, false],
  ] as const) {
    const value = draft({ ...answers, petitionerDeployed: true });
    for (const locale of ['zh-CN', 'en'] as const) {
      const html = renderStep(value, 5, locale);
      for (const key of [
        'us.field.petitionerDeployed',
        'us.hint.petitionerDeployed',
      ] as const)
        expect(html.includes(t(key, locale)), key).toBe(asked);
    }
    const linked = decodeDraft(us, encodeDraft(us, value))!;
    expect(linked.conditions?.marriage?.petitionerDeployed).toBe(
      asked ? true : undefined,
    );
  }
  expect(
    signature(draft({ spouseJoins: false, petitionerDeployed: true })),
  ).toBe('MET');
  expect(
    signature(draft({ spouseJoins: false, petitionerDeployed: false })),
  ).toBe('NOT_MET');
  // Links from before the question leave it to confirm.
  expect(signature(draft({ spouseJoins: false }))).toBe('UNKNOWN');
  const rules = us.policy.rules['us.current-law-2026-11'];
  expect(
    rules
      .find(({ id }) => id === 'US-C16-I751-FILING')!
      .sources.map(({ locator }) => locator),
  ).toContain('USCIS-PM 6.I.3(C)(1), fn. 25');
});

test('the gap summary names the interview, with what else the I-751 lacks (task 268)', () => {
  const missing = (
    answers: NonNullable<UsDraft['conditions']>['marriage'],
    locale: 'zh-CN' | 'en',
  ) =>
    firstSentence(
      gapRules(
        pathwayOf(
          {
            ...conditionsDraft,
            conditions: {
              marriage: { ...conditionsDraft.conditions!.marriage, ...answers },
            },
          },
          locale,
        ),
      ).find(({ id }) => id === 'US-C16-I751-FILING')!.explanation,
      locale,
    );
  for (const [answers, zh, en] of [
    [
      {},
      '请确认面谈要求已满足或获免。',
      'Confirm that the interview requirement has been met or waived.',
    ],
    [
      { spouseJoins: false },
      '请确认面谈要求已满足或获免；请确认没有签名的配偶是不是美国公民、随美军现役派驻境外。',
      'Confirm that the interview requirement has been met or waived; confirm whether the spouse who has not signed is a U.S. citizen deployed abroad on active duty with the U.S. armed forces.',
    ],
    [
      { spouseJoins: false, interviewRequirement: 'barred' },
      '面谈要求没有满足，也没有获免；联名递交须有配偶签名。',
      'The interview requirement has not been met or waived; a joint petition needs the spouse’s signature.',
    ],
    [
      {
        spouseJoins: false,
        petitionerDeployed: false,
        interviewRequirement: 'cleared',
      },
      '联名递交须有配偶签名。',
      'A joint petition needs the spouse’s signature.',
    ],
    [
      { finalRemovalOrder: true, interviewRequirement: 'cleared' },
      '已有最终递解令。',
      'There is a final removal order.',
    ],
    [
      {
        filing: 'divorce',
        waiverBasis: 'barred',
        interviewRequirement: 'cleared',
      },
      '单独递交或申请豁免的，须证明依据成立。',
      'A separate petition or waiver needs evidence of its basis.',
    ],
  ] as const) {
    expect(missing(answers, 'zh-CN')).toBe(zh);
    expect(missing(answers, 'en')).toBe(en);
  }
});
