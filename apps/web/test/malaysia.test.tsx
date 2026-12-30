import { usePathname } from 'next/navigation';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { storedReadbackCases } from './readback-cases';
import {
  evaluateMalaysiaAmendment,
  evaluateMalaysiaFull,
  type CountryPathway,
  type MyFullRequest,
  type MyPassKind,
} from '@uk-immigration/engine';
import {
  malaysiaA1752,
  malaysiaFull2026_11,
} from '@uk-immigration/policy-data';
import Home from '../app/page';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import MalaysiaPage from '../app/malaysia/page';
import MalaysiaPolicyPage from '../app/malaysia/policy/page';
import MalaysiaSimulatePage from '../app/malaysia/simulate/page';
import { MalaysiaWhatIfControls } from '../app/malaysia/whatif/controls';
import sitemap from '../app/sitemap';
import { ResultView } from '../components/result-view';
import { SiteShell } from '../components/site-shell';
import { WhatIfView } from '../components/whatif-lab';
import { t, type TranslationKey } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { earliestLabelFor } from '../lib/country-module';
import { gapRules } from '../lib/gap-summary';
import {
  activeMalaysiaAnswers,
  clearHiddenMalaysiaAnswers,
  malaysiaRequest,
  malaysiaStepList,
  readPath,
  writePath,
  type MalaysiaDraft,
} from '../lib/malaysia-draft';
import {
  MY_TARGETS,
  malaysiaSteps,
  myPathwayByTarget,
  myTargetGroups,
  type MalaysiaField,
  type MyTarget,
} from '../lib/malaysia-fields';
import { malaysiaModule as my } from '../lib/malaysia-module';
import type { MalaysiaWhatIf } from '../lib/malaysia-whatif';
import { readPageResult } from '../lib/page-result';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage, readStoredDraft } from '../lib/storage';
import { diffPathways } from '../lib/whatif';
import { ukModule } from '../lib/uk-module';
import { portugalModule } from '../lib/portugal-module';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.mocked(usePathname).mockReset();
});

const render = (node: React.ReactNode, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );
const step = (draft: MalaysiaDraft, errors = my.validateStep(draft)) =>
  render(
    MalaysiaSimulatePage().props.children({
      draft,
      errors,
      update: () => {},
    }),
  );
const pathways = (draft: MalaysiaDraft, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  my.run(draft, locale).columns[0].pathways;
const pathway = (
  draft: MalaysiaDraft,
  target: MyTarget,
  locale: 'zh-CN' | 'en' = 'zh-CN',
) =>
  pathways(draft, locale).find(
    (item) => item.id === myPathwayByTarget[target],
  )!;
const check = (assessed: CountryPathway, id: string) =>
  assessed.checks.find((item) => item.id === id)!;

// The end-to-end scenario: a permanent resident since 2017 applying for
// naturalisation, who also holds an Employment Pass salary of RM12,000.
function naturalisationDraft(
  targets: MyTarget[] = ['cit-naturalisation', 'pass-employment'],
): MalaysiaDraft {
  return {
    ...my.createDraft(),
    step: 0,
    completed: true,
    simulationDate: '2026-11-25',
    targets,
    nationality: 'CN',
    dateOfBirth: '1985-06-01',
    passes: [],
    trips: [],
    criminalRecord: 'none',
    language: { malay: 'good' },
    citizenship: {
      prHeld: true,
      permanentResidentSince: '2017-03-01',
      intendsToResidePermanently: 'yes',
      qualifyingReferees: 2,
      renounceOtherNationality: 'yes',
      completeTravelRecords: true,
      taxReturnsFiveYears: true,
      inFederationOnMerdekaDay: false,
    },
    work: { basicMonthlySalaryRm: 12_000 },
  };
}

// A citizen's wife on the spouse pass since 2021, married in 2015.
function wifeDraft(
  targets: MyTarget[] = ['pr-wife', 'rp-family', 'pass-spouse'],
): MalaysiaDraft {
  return {
    ...my.createDraft(),
    step: 0,
    completed: true,
    simulationDate: '2026-11-25',
    targets,
    nationality: 'US',
    dateOfBirth: '1988-04-01',
    passportExpiry: '2030-01-01',
    passes: [{ kind: 'ltsvp-spouse', from: '2021-01-01', to: '2027-12-31' }],
    family: {
      tie: 'wife-of-citizen',
      marriedOn: '2015-01-01',
      marriageRegistration: 'malaysia',
      separated: false,
      divorced: false,
    },
    citizenSponsor: true,
    residencePassSponsor: true,
    citizenReferees: 2,
    immigrationRecord: 'clear',
    criminalRecord: 'none',
    prRefused: false,
    evidence: { sponsorIncome: true },
    language: { malay: 'moderate', english: 'good' },
  };
}

test.each(['zh-CN', 'en'] as const)(
  'Malaysia home and hub card describe the routes in %s',
  (locale) => {
    const hub = render(<Home />, locale);
    expect(hub).toContain('href="/malaysia"');
    expect(hub).toContain(t('hub.my.desc', locale));
    expect(hub).toContain(t('my.name', locale));
    const html = render(<MalaysiaPage />, locale);
    expect(html).toContain('href="/malaysia/simulate"');
    expect(html).toContain('href="/malaysia/policy"');
    expect(html).toContain(t('my.title', locale));
    expect(html).toContain(t('my.privacy', locale));
  },
);

test('all five Malaysia pages are in the offline list and sitemap', async () => {
  const offline = await offlinePages().json();
  const paths = sitemap().map(({ url }) => new URL(url).pathname);
  for (const sub of ['', '/simulate', '/result', '/whatif', '/policy']) {
    expect(offline).toContain('/malaysia' + sub);
    expect(paths.some((path) => path.endsWith('/malaysia' + sub))).toBe(true);
  }
});

test('every question, option, section, step and route has text in both languages', () => {
  const keys = new Set<string>(['my.form.scope', 'my.form.stateless']);
  const collect = (fields: MalaysiaField[]) => {
    for (const field of fields) {
      keys.add(`my.field.${field.label}`);
      if (field.hint) keys.add(`my.hint.${field.hint}`);
      if (field.type === 'choice')
        for (const option of field.options)
          keys.add(`my.option.${field.set}.${option}`);
      if (field.type === 'list') collect(field.fields);
    }
  };
  for (const { title, sections } of malaysiaSteps) {
    keys.add(title);
    for (const section of sections) {
      if (!['basics', 'passes', 'trips'].includes(section.id))
        keys.add(`my.section.${section.id}`);
      collect(section.fields);
    }
  }
  for (const target of MY_TARGETS) keys.add(`my.target.${target}`);
  for (const group of Object.keys(myTargetGroups))
    keys.add(`my.targetGroup.${group}`);
  expect(Object.values(myTargetGroups).flat().sort()).toEqual(
    [...MY_TARGETS].sort(),
  );
  for (const key of keys)
    for (const locale of ['zh-CN', 'en'] as const) {
      const text = t(key as TranslationKey, locale);
      expect(text, `${key} ${locale}`).toBeTruthy();
      expect(text, `${key} ${locale}`).not.toBe(key);
    }
});

test('steps follow the routes that read their answers', () => {
  const draft = my.createDraft();
  const steps = (targets: MyTarget[]) =>
    malaysiaStepList({ ...draft, targets }).map(({ step }) => step);
  expect(steps([])).toEqual([0]);
  expect(steps(['pass-pvip'])).toEqual([0]);
  expect(steps(['cit-naturalisation'])).toEqual([0, 1, 3, 5]);
  expect(steps(['cit-child'])).toEqual([0, 2, 5]);
  expect(steps(['pr-wife'])).toEqual([0, 1, 2, 3]);
  expect(steps(['pr-rep'])).toEqual([0, 2, 3, 4]);
  expect(steps(['pass-spouse'])).toEqual([0, 2, 3]);
  expect(steps(['pass-mm2h', 'pass-rpt'])).toEqual([0, 1, 6]);
  expect(steps([...MY_TARGETS])).toEqual([0, 1, 2, 3, 4, 5, 6]);
});

test('each step requires its own answers and tells unanswered lists from confirmed none', () => {
  const fresh = { ...my.createDraft(), simulationDate: '' };
  expect(fresh.passes).toBeUndefined();
  expect(fresh.trips).toBeUndefined();
  expect(my.validateStep(fresh)).toEqual({
    'my-simulationDate': 'my.form.required',
    'my-targets': 'my.form.routeError',
  });
  const history: MalaysiaDraft = {
    ...naturalisationDraft(),
    step: 1,
    passes: undefined,
    trips: undefined,
  };
  expect(my.validateStep(history)).toEqual({
    'my-passes': 'my.form.listRequired',
    'my-trips': 'my.form.listRequired',
  });
  expect(
    my.validateStep({
      ...history,
      passes: [{ kind: 'employment', from: '2022-01-01', to: '2021-01-01' }],
      trips: [{ departed: '2024-02-10' } as never],
    }),
  ).toEqual({
    'my-passes-0-to': 'my.error.order',
    'my-trips-0-returned': 'my.form.required',
  });
  expect(my.validateStep({ ...history, passes: [], trips: [] })).toEqual({});

  // Unanswered stays open; confirmed none is a fact the engine can judge.
  const was = { ...wifeDraft(['pr-was']), family: { tie: 'none' as const } };
  const qualifying = (passes?: MalaysiaDraft['passes']) =>
    check(pathway({ ...was, passes }, 'pr-was'), 'my.pr.qualifying-pass');
  expect(malaysiaRequest({ ...was, passes: undefined }, 'zh-CN').passes).toBe(
    undefined,
  );
  expect(qualifying(undefined).status).toBe('UNKNOWN');
  expect(qualifying([]).status).toBe('NOT_MET');

  expect(
    my.validateStep({
      ...naturalisationDraft(),
      step: 0,
      dateOfBirth: '2027-01-01',
    }),
  ).toEqual({ 'my-dateOfBirth': 'my.error.afterSimulation' });
  const records: MalaysiaDraft = { ...wifeDraft(), step: 3, prRefused: true };
  expect(my.validateStep(records)).toEqual({
    'my-prRefusedOn': 'my.form.required',
  });
  expect(
    my.validateStep({
      ...records,
      prRefusedOn: '2026-12-01',
      citizenReferees: 1.5,
    }),
  ).toEqual({
    'my-prRefusedOn': 'my.error.afterSimulation',
    'my-citizenReferees': 'my.error.integer',
  });
  expect(my.validateStep({ ...records, prRefusedOn: '2026-01-01' })).toEqual(
    {},
  );
  expect(
    my.validateStep({
      ...naturalisationDraft(),
      step: 5,
      citizenship: { prHeld: true },
    }),
  ).toEqual({ 'my-citizenship-permanentResidentSince': 'my.form.required' });
  expect(
    my.validateStep({
      ...naturalisationDraft(),
      step: 6,
      work: { basicMonthlySalaryRm: -1 },
    }),
  ).toEqual({ 'my-work-basicMonthlySalaryRm': 'my.error.number' });
});

test('the questionnaire renders the fields the end-to-end flow uses', () => {
  const draft = naturalisationDraft();
  const first = step({ ...draft, step: 0 });
  for (const id of [
    'my-simulationDate',
    'my-dateOfBirth',
    'my-targets',
    'my-target-cit-naturalisation',
    'my-target-pass-employment',
    'my-target-pr-wife',
  ])
    expect(first).toContain(`id="${id}"`);
  // Passport validity is asked only for routes that read it.
  expect(first).not.toContain('id="my-passportExpiry"');
  // Nationality is asked for the routes that read it.
  expect(first).not.toContain('id="my-nationality"');
  const deposit = step({ ...draft, step: 0, targets: ['pr-was'] });
  expect(deposit).toMatch(/<option value="CN"[^>]*>中国<\/option>/);
  expect(deposit).toContain(
    `<option value="stateless">${t('my.form.stateless')}</option>`,
  );
  expect(deposit).not.toContain('<option value="MY">');
  expect(step({ ...draft, step: 0, targets: ['pr-wife'] })).toContain(
    'id="my-passportExpiry"',
  );
  const history = step({
    ...draft,
    step: 1,
    passes: undefined,
    trips: undefined,
  });
  expect(history).toContain('id="my-passes"');
  expect(history).toContain('id="my-trips"');
  expect(history).toContain(t('my.form.noRecords'));
  expect(history).not.toContain(t('my.form.emptyConfirmed'));
  expect(history).toContain(`${t('my.form.add')} · ${t('my.field.passes')}`);
  const rows = step({
    ...draft,
    step: 1,
    passes: [{ kind: 'employment', from: '2014-01-01', to: '2028-12-31' }],
  });
  for (const id of ['my-passes-0-kind', 'my-passes-0-from', 'my-passes-0-to'])
    expect(rows).toContain(`id="${id}"`);
  // The trips were confirmed as none.
  expect(rows).toContain(t('my.form.emptyConfirmed'));
  const records = step({ ...draft, step: 3 });
  expect(records).toContain('id="my-criminalRecord"');
  expect(records).toContain('id="my-language-malay"');
  // Only the permanent residence routes read these.
  expect(records).not.toContain('id="my-immigrationRecord"');
  expect(records).not.toContain('id="my-language-english"');
  expect(records).toContain(t('my.hint.sensitive'));
  // review114-1 suggestion 4: what leaving the refusal blank does.
  const refusal = step({ ...wifeDraft(), step: 3 });
  expect(refusal).toContain('aria-describedby="my-prRefused-hint"');
  for (const locale of ['zh-CN', 'en'] as const)
    expect(t('my.hint.prRefused', locale)).toMatch(
      locale === 'en' ? /blank.*waiting period/ : /留空.*等待期/,
    );
  const citizenship = step({ ...draft, step: 5 });
  for (const id of [
    'my-citizenship-prHeld',
    'my-citizenship-permanentResidentSince',
    'my-citizenship-intendsToResidePermanently',
    'my-citizenship-qualifyingReferees',
    'my-citizenship-renounceOtherNationality',
    'my-citizenship-completeTravelRecords',
    'my-citizenship-taxReturnsFiveYears',
    'my-citizenship-inFederationOnMerdekaDay',
  ])
    expect(citizenship).toContain(`id="${id}"`);
  expect(citizenship).toContain(t('my.hint.permanentResidentSince'));
  expect(
    step({ ...draft, step: 5, citizenship: { prHeld: false } }),
  ).not.toContain('id="my-citizenship-permanentResidentSince"');
  const work = step({ ...draft, step: 6 });
  expect(work).toContain('id="my-work-basicMonthlySalaryRm"');
  expect(work).not.toContain('id="my-mm2h-category"');
  // Separation and divorce are separate questions; sponsors by route.
  const family = step({ ...wifeDraft(), step: 2 });
  for (const id of [
    'my-family-tie',
    'my-family-marriedOn',
    'my-family-marriageRegistration',
    'my-family-separated',
    'my-family-divorced',
    'my-citizenSponsor',
    'my-residencePassSponsor',
  ])
    expect(family).toContain(`id="${id}"`);
  expect(family).not.toContain('id="my-family-childRelation"');
  const rep = step({
    ...wifeDraft(['pr-rep', 'pr-was']),
    step: 4,
    rep: { relation: 'child' },
  });
  expect(rep).toContain('id="my-rep-participantSponsor"');
  expect(rep).toContain('id="my-was-citizenSponsor"');
  expect(rep).not.toContain('id="my-rep-marriedBeforeRepApplication"');
});

// review114-1 suggestion 2: the date of birth and nationality are asked only
// for the routes that read them.
test('the date of birth and nationality show only for the routes that read them', () => {
  const first = (targets: MyTarget[]) =>
    step({ ...naturalisationDraft(targets), step: 0 });
  for (const target of [
    'pass-pvip',
    'pass-employment',
    'pass-rpt',
    'pr-wife',
  ] as const) {
    expect(first([target]), target).not.toContain('id="my-nationality"');
    expect(first([target]), target).not.toContain('id="my-dateOfBirth"');
  }
  expect(first(['pr-was'])).toContain('id="my-nationality"');
  expect(first(['pr-was'])).not.toContain('id="my-dateOfBirth"');
  expect(first(['cit-naturalisation'])).toContain('id="my-dateOfBirth"');
  expect(first(['cit-naturalisation'])).not.toContain('id="my-nationality"');
  for (const target of ['pr-rep', 'pass-de-rantau'] as const) {
    expect(first([target]), target).toContain('id="my-nationality"');
    expect(first([target]), target).toContain('id="my-dateOfBirth"');
  }
  const active = activeMalaysiaAnswers(
    naturalisationDraft(['pass-employment']),
  );
  expect(active.nationality).toBeUndefined();
  expect(active.dateOfBirth).toBeUndefined();
});

test('separation and divorce, permanent residence and refusals reach the engine as answered', () => {
  const draft = wifeDraft();
  // review114-1 risk 2: the engine reads separation and divorce apart.
  const family = (separated?: boolean, divorced?: boolean) =>
    malaysiaRequest(
      { ...draft, family: { ...draft.family, separated, divorced } },
      'zh-CN',
    ).family;
  expect(family(false, true)).toMatchObject({
    separated: false,
    divorced: true,
  });
  expect(family(true, false)).toMatchObject({
    separated: true,
    divorced: false,
  });
  expect(family(undefined, undefined)).not.toHaveProperty('separated');
  const category = (separated?: boolean, divorced?: boolean) =>
    check(
      pathway(
        {
          ...wifeDraft(['cit-wife']),
          family: { ...draft.family, separated, divorced },
        },
        'cit-wife',
      ),
      'my.cit.category',
    );
  expect(category(false, false).status).toBe('MET');
  expect(category(false, true).status).toBe('NOT_MET');
  expect(category(false, true).explanation).not.toContain('未区分');
  expect([
    category(true, false).status,
    category(true, false).pendingDetails,
  ]).toEqual(['UNKNOWN', ['PD-405']]);

  const request = malaysiaRequest(draft, 'en');
  expect(request.previousPrRefusalOn).toBeNull();
  expect(request.pathways).toEqual([
    'my.pr.wife',
    'my.rp.family',
    'my.pass.spouse-ltsvp',
  ]);
  expect(request.locale).toBe('en');
  expect(
    malaysiaRequest(
      { ...draft, prRefused: true, prRefusedOn: '2026-01-01' },
      'en',
    ).previousPrRefusalOn,
  ).toBe('2026-01-01');
  expect(
    malaysiaRequest({ ...draft, prRefused: undefined }, 'en')
      .previousPrRefusalOn,
  ).toBeUndefined();

  const nat = naturalisationDraft();
  const since = (citizenship: MalaysiaDraft['citizenship']) =>
    malaysiaRequest({ ...nat, citizenship }, 'zh-CN').citizenship
      ?.permanentResidentSince;
  expect(since(nat.citizenship)).toBe('2017-03-01');
  expect(since({ prHeld: false })).toBeNull();
  expect(since({ prHeld: true })).toBeUndefined();
  expect(since({})).toBeUndefined();
  // Blank answers are not sent as facts.
  const blank = malaysiaRequest(
    { ...my.createDraft(), targets: ['pr-wife'] },
    'zh-CN',
  );
  expect(blank.family).toEqual({});
  expect(blank.previousPrRefusalOn).toBeUndefined();
  expect(blank.passes).toBeUndefined();
  expect(blank.citizenSponsor).toBeUndefined();
});

test('answers for routes or branches the user left are not assessed or shared', () => {
  const draft: MalaysiaDraft = {
    ...naturalisationDraft(['cit-naturalisation']),
    mm2h: { category: 'gold', fixedDepositUsd: 500_000 },
    immigrationRecord: 'listed',
    family: { tie: 'none', marriedOn: '2015-01-01' },
    work: { basicMonthlySalaryRm: 12_000 },
  };
  const active = activeMalaysiaAnswers(draft);
  expect(active.mm2h).toEqual({});
  expect(active.work).toEqual({});
  expect(active.family).toEqual({});
  expect(active.immigrationRecord).toBeUndefined();
  expect(active.citizenship).toEqual(draft.citizenship);
  const shared = decodeDraft(my, encodeDraft(my, draft));
  expect(shared?.mm2h).toEqual({});
  expect(shared?.immigrationRecord).toBeUndefined();
  // Within a shown record, a question hidden by another answer is left out.
  const wife: MalaysiaDraft = {
    ...wifeDraft(['pr-wife']),
    family: { tie: 'none', marriedOn: '2015-01-01', separated: true },
  };
  expect(activeMalaysiaAnswers(wife).family).toEqual({ tie: 'none' });
});

// review114-1 problem 1 and risk 3: the REP route reads the marriage and the
// child relationship by its own relation, whatever the tie answer is.
test('the REP relation shows the marriage and child questions it needs', () => {
  const rep = (
    relation: 'wife' | 'husband' | 'child',
    family: MalaysiaDraft['family'],
  ): MalaysiaDraft => ({
    ...my.createDraft(),
    simulationDate: '2026-11-25',
    completed: true,
    targets: ['pr-rep'],
    dateOfBirth: '2015-01-01',
    family,
    rep: {
      relation,
      participantHasSatk: true,
      approvalLetterValidUntil: '2027-06-01',
      marriedBeforeRepApplication: true,
      participantSponsor: true,
      referees: 2,
    },
  });
  const married = {
    marriedOn: '2015-01-01',
    separated: false,
    divorced: false,
  } as const;
  const category = (draft: MalaysiaDraft) =>
    check(pathway(draft, 'pr-rep'), 'my.pr.category');
  // The tie is left blank, set to none, or names another relationship.
  for (const tie of [undefined, 'none', 'child-of-citizen'] as const) {
    const wife = rep('wife', { tie, ...married });
    expect(activeMalaysiaAnswers(wife).family).toMatchObject(married);
    const html = step({ ...wife, step: 2 });
    for (const name of ['marriedOn', 'separated', 'divorced'])
      expect(html, `${tie} ${name}`).toContain(`id="my-family-${name}"`);
    expect(category(wife).status, String(tie)).toBe('MET');
    expect(
      check(pathway(wife, 'pr-rep'), 'my.pr.marriage-duration').status,
    ).toBe('MET');
    // Changing the tie does not clear what the REP route still reads.
    expect(clearHiddenMalaysiaAnswers(wife).family).toEqual(wife.family);
  }
  for (const tie of [undefined, 'none', 'wife-of-citizen'] as const) {
    const child = rep('child', { tie, childRelation: 'biological' });
    expect(activeMalaysiaAnswers(child).family.childRelation).toBe(
      'biological',
    );
    const html = step({ ...child, step: 2 });
    expect(html, String(tie)).toContain('id="my-family-childRelation"');
    // A child does not need the marriage questions.
    expect(html).not.toContain('id="my-family-marriedOn"');
    expect(category(child).status, String(tie)).toBe('MET');
  }
  // Without the REP route, the tie alone decides.
  const wife = {
    ...rep('wife', { tie: 'none', ...married }),
    targets: ['rp-family'] as MyTarget[],
  };
  expect(activeMalaysiaAnswers(wife).family).toEqual({ tie: 'none' });
});

// review114-2 risk 1: the tie and the REP relation share one set of
// marriage and child answers; the questionnaire says so, and flags answers
// that disagree. The assessment is unchanged.
// review114-2 suggestions 1 and 2: a section with no question shown has no
// heading, and the routes come first on the first step.
test('empty sections are not shown and the routes lead the first step', () => {
  const rep = (relation?: MalaysiaDraft['rep']['relation']) =>
    step({
      ...my.createDraft(),
      step: 2,
      targets: ['pr-rep'],
      rep: { relation },
    });
  for (const relation of [undefined, 'none'] as const) {
    expect(rep(relation)).toContain('id="my-rep-relation"');
    expect(rep(relation)).not.toContain('my-section-family');
  }
  expect(rep('wife')).toContain('id="my-section-family"');
  expect(rep('wife')).toContain('id="my-family-marriedOn"');
  const first = step({ ...my.createDraft(), targets: ['pr-was'] });
  expect(first.indexOf('id="my-targets"')).toBeLessThan(
    first.indexOf('id="my-simulationDate"'),
  );
  expect(first.indexOf('id="my-targets"')).toBeLessThan(
    first.indexOf('id="my-nationality"'),
  );
  // The first error to take focus is the routes, as they come first.
  expect(
    Object.keys(
      my.validateStep({ ...my.createDraft(), simulationDate: '' }),
    )[0],
  ).toBe('my-targets');
});

// review114-3 suggestion 1: each marriage and child question shows only for
// a relationship that a chosen route reads it under.
test('marriage and child questions follow the relationship each route reads them for', () => {
  const family = (targets: MyTarget[], tie: MalaysiaDraft['family']['tie']) =>
    step({ ...my.createDraft(), step: 2, targets, family: { tie } });
  const ids = (html: string) =>
    [
      'marriedOn',
      'marriageRegistration',
      'separated',
      'divorced',
      'childRelation',
    ].filter((name) => html.includes(`id="my-family-${name}"`));
  expect(ids(family(['rp-family'], 'child-of-citizen'))).toEqual([]);
  expect(ids(family(['rp-family'], 'child-of-pr'))).toEqual(['childRelation']);
  expect(ids(family(['pr-child'], 'child-of-citizen'))).toEqual([
    'childRelation',
  ]);
  expect(ids(family(['rp-family'], 'spouse-of-pr'))).toEqual([
    'separated',
    'divorced',
  ]);
  expect(ids(family(['cit-wife'], 'husband-of-citizen'))).toEqual([]);
  expect(ids(family(['cit-wife'], 'wife-of-citizen'))).toEqual([
    'marriageRegistration',
    'separated',
    'divorced',
  ]);
  expect(ids(family(['pass-spouse'], 'spouse-of-pr'))).toEqual([]);
  expect(ids(family(['pass-spouse'], 'husband-of-citizen'))).toEqual([
    'marriageRegistration',
    'separated',
    'divorced',
  ]);
  expect(ids(family(['pr-husband'], 'wife-of-citizen'))).toEqual([]);
  expect(ids(family(['pr-husband'], 'husband-of-citizen'))).toEqual([
    'marriedOn',
    'marriageRegistration',
    'separated',
    'divorced',
  ]);
  // Assessment and sharing drop the answers no chosen route reads.
  const child = {
    ...my.createDraft(),
    targets: ['rp-family'] as MyTarget[],
    family: {
      tie: 'child-of-citizen' as const,
      childRelation: 'step' as const,
    },
  };
  expect(activeMalaysiaAnswers(child).family).toEqual({
    tie: 'child-of-citizen',
  });
  // Clearing keeps an answer another route reads for the same relationship.
  expect(clearHiddenMalaysiaAnswers(child).family).toEqual(child.family);
  expect(
    clearHiddenMalaysiaAnswers({
      ...child,
      family: {
        tie: 'parent-of-citizen',
        childRelation: 'step',
        divorced: false,
      },
    }).family,
  ).toEqual({ tie: 'parent-of-citizen' });
});

// review114-4 #2: "yes" to the Residence Pass sponsor means a sponsor who
// meets SRC-508's conditions, so the age and origin are stated before the
// answer, with the age from the parameters.
test('the Residence Pass sponsor question states who counts before it is answered', () => {
  const age = malaysiaFull2026_11.values.residencePass.value.sponsorMinAge;
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(
      MalaysiaSimulatePage().props.children({
        draft: { ...my.createDraft(), step: 2, targets: ['rp-family'] },
        errors: {},
        update: () => {},
      }),
      locale,
    );
    const hint = t('my.hint.residencePassSponsor', locale);
    expect(hint).toContain('{sponsorAge}');
    expect(hint).not.toMatch(/\b21\b/);
    const shown = hint.replace('{sponsorAge}', String(age));
    expect(html).toContain(shown);
    expect(shown).toContain(
      locale === 'en' ? `aged ${age} or over` : `年满 ${age} 岁`,
    );
    expect(shown).toMatch(
      locale === 'en' ? /Sabah or Sarawak origin/ : /沙巴、砂拉越/,
    );
    expect(shown).toContain('SRC-508');
    expect(html).toContain('aria-describedby="my-residencePassSponsor-hint"');
  }
});

test('the employer question shows for the Employment Pass only, names its salary and reaches the engine', () => {
  const draft: MalaysiaDraft = {
    ...naturalisationDraft(['pass-rpt', 'pass-employment']),
    step: 6,
    work: { basicMonthlySalaryRm: 6_999, employer: 'manufacturing' },
  };
  const html = step(draft);
  expect(html).toContain('id="my-work-employer"');
  expect(html).toContain('基本月薪达到 RM7,000 的可以留空');
  expect(step({ ...draft, targets: ['pass-rpt'] })).not.toContain(
    'id="my-work-employer"',
  );
  const salary = (employer: MalaysiaDraft['work']['employer']) =>
    check(
      pathway(
        { ...draft, work: { ...draft.work, employer } },
        'pass-employment',
      ),
      'my.pass.salary-category',
    ).status;
  expect(salary('manufacturing')).toBe('NOT_MET');
  expect(salary('other')).toBe('MET');
  expect(salary(undefined)).toBe('UNKNOWN');
});

test('the family step notes answers shared with the REP route and flags conflicts', () => {
  const family = (
    targets: MyTarget[],
    tie: MalaysiaDraft['family']['tie'],
    relation?: MalaysiaDraft['rep']['relation'],
  ) =>
    step({
      ...my.createDraft(),
      step: 2,
      targets,
      family: { tie },
      rep: { relation },
    });
  const shared = t('my.form.familyShared');
  const conflict = t('my.form.familyConflict');
  const both: MyTarget[] = ['pr-wife', 'pr-rep'];
  expect(family(both, 'wife-of-citizen', 'wife')).toContain(shared);
  expect(family(both, 'wife-of-citizen', 'wife')).not.toContain(conflict);
  expect(family(['pr-child', 'pr-rep'], 'child-of-citizen', 'child')).toContain(
    shared,
  );
  // A conflict only where both routes read the same answers (review114-3
  // risk 2).
  for (const [targets, tie, relation] of [
    [['rp-family', 'pr-rep'], 'spouse-of-pr', 'wife'],
    [['pr-husband', 'pr-rep'], 'husband-of-citizen', 'wife'],
    [['rp-family', 'pr-rep'], 'child-of-pr', 'child'],
  ] as const) {
    const html = family([...targets], tie, relation);
    expect(html, `${tie} ${relation}`).toContain(conflict);
    expect(html).not.toContain(shared);
  }
  // Nothing to say without both questions answered, or without REP.
  for (const html of [
    family(['pr-rep'], undefined, 'wife'),
    family(both, undefined, 'wife'),
    family(both, 'wife-of-citizen', 'none'),
    family(['pr-wife'], 'wife-of-citizen'),
    // A child registration does not read the marriage answers.
    family(['cit-child', 'pr-rep'], 'wife-of-citizen', 'wife'),
    // Different relationships that read different answers do not conflict:
    // an REP participant's wife may be a citizen's parent or child.
    family(['rp-family', 'pr-rep'], 'parent-of-citizen', 'wife'),
    family(['pr-child', 'pr-rep'], 'child-of-citizen', 'husband'),
    family(both, 'wife-of-citizen', 'child'),
    // A wife route with a husband's tie does not apply and reads nothing.
    family(both, 'husband-of-citizen', 'wife'),
  ]) {
    expect(html).not.toContain(shared);
    expect(html).not.toContain(conflict);
  }
  for (const key of ['my.form.familyShared', 'my.form.familyConflict'] as const)
    expect(t(key, 'en')).not.toBe(key);
});

test('a changed answer clears the sub-answers it hides, but not those of other routes', () => {
  const draft: MalaysiaDraft = {
    ...wifeDraft(['pr-wife', 'pass-de-rantau']),
    prRefused: false,
    prRefusedOn: '2025-01-01',
    family: { tie: 'none', marriedOn: '2015-01-01', divorced: true },
    deRantau: { workType: 'remote-employee', foreignClients: true },
    citizenship: { prHeld: false, permanentResidentSince: '2017-01-01' },
    mm2h: { category: 'gold' },
  };
  const cleared = clearHiddenMalaysiaAnswers(draft);
  expect(cleared.prRefusedOn).toBeUndefined();
  expect('prRefusedOn' in cleared).toBe(false);
  expect(cleared.family).toEqual({ tie: 'none' });
  expect(cleared.deRantau).toEqual({ workType: 'remote-employee' });
  // Citizenship and MM2H are not shown for these routes, so they stay.
  expect(cleared.citizenship).toEqual(draft.citizenship);
  expect(cleared.mm2h).toEqual({ category: 'gold' });
  expect(clearHiddenMalaysiaAnswers(wifeDraft())).toEqual(wifeDraft());
});

test('unfinished drafts with value errors reopen as they were, finished ones at the step to fix', () => {
  const progress: MalaysiaDraft = {
    ...naturalisationDraft(),
    completed: false,
    step: 1,
    passes: [{ kind: 'employment', from: '2022-01-01', to: '2021-01-01' }],
    trips: [{ departed: '2025-05-01', returned: '2025-04-01' }],
  };
  expect(my.decodeDraft(progress)).toEqual(progress);
  expect(my.validateStep(progress)).toEqual({
    'my-passes-0-to': 'my.error.order',
    'my-trips-0-returned': 'my.error.order',
  });
  const numbers: MalaysiaDraft = {
    ...naturalisationDraft(),
    completed: false,
    citizenship: {
      ...naturalisationDraft().citizenship,
      qualifyingReferees: 1.5,
    },
    dateOfBirth: '2030-01-01',
  };
  expect(my.decodeDraft(numbers)).toEqual(numbers);
  // A stored draft that does not decode is not replaced by the shell: the
  // shell only writes what it restored.
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  draftStorage(my, progress);
  expect(my.decodeDraft(draftStorage(my).draft)).toEqual(progress);

  const broken = { ...progress, completed: true, step: 6 };
  expect(my.decodeDraft(broken, true)).toBeUndefined();
  expect(my.decodeDraft(broken, 'show-correction')).toMatchObject({
    completed: false,
    step: 1,
  });
  expect(my.restoreStoredDraft!(broken)).toMatchObject({
    completed: false,
    step: 1,
  });
  // Answers hidden by leaving a route do not hold a finished result back.
  const left: MalaysiaDraft = {
    ...naturalisationDraft(['pass-employment']),
    trips: [{ departed: '2025-05-01', returned: '2025-04-01' }],
  };
  expect(my.decodeDraft(left, true)).toEqual(left);
});

// review114-4 #3: a blank answer read back from a share link or storage is
// unanswered, never a fact the engine can fail.
// review114-5 #1: a blank list read back is unanswered, [] stays a
// confirmed "none", and the questionnaire shows the matching button. The
// simulation date and every field in a list row are covered too.
// review114-5 #2: SRC-508 Category 3 lists a citizen's biological parents
// only, as the engine reads "parent of a citizen"; the questionnaire says so.
// review114-6: "none" is no family tie to a citizen at all; a tie the
// questions do not list (an adoptive parent, a parent-in-law) has its own
// answer, which leaves the fully foreign category and the Residence Pass open.
test('an unlisted family tie to a citizen is its own answer and stays open', () => {
  expect(t('my.option.tie.other-citizen-family')).toBe(
    '与马来西亚公民有上面未列的亲属关系（如养父母、公婆）',
  );
  expect(t('my.option.tie.other-citizen-family', 'en')).toBe(
    'Another family relationship to a Malaysian citizen not listed above (such as an adoptive parent or a parent-in-law)',
  );
  expect(t('my.option.tie.none')).toBe(
    '与马来西亚公民没有任何亲属关系，也不属上述情形',
  );
  expect(t('my.option.tie.none', 'en')).toBe(
    'No family relationship to a Malaysian citizen, and none of the above',
  );
  for (const locale of ['zh-CN', 'en'] as const)
    expect(t('my.hint.tie', locale)).toContain(
      t('my.option.tie.other-citizen-family', locale)
        .split('（')[0]
        .split(' (')[0],
    );
  const ask = (target: MyTarget) =>
    step({ ...my.createDraft(), step: 2, targets: [target] });
  for (const target of ['pr-was', 'rp-family'] as const)
    expect(ask(target)).toContain(
      `<option value="other-citizen-family">${t('my.option.tie.other-citizen-family')}</option>`,
    );

  // A citizen's legal adoptive parent applying as a fully foreign national.
  const adoptive: MalaysiaDraft = {
    ...naturalisationDraft(['pr-was']),
    nationality: 'US',
    passportExpiry: '2030-01-01',
    passes: [{ kind: 'employment', from: '2015-01-01', to: '2028-12-31' }],
    family: { tie: 'other-citizen-family' },
    was: { regulatorRecognition: true, citizenSponsor: true },
    citizenReferees: 2,
    immigrationRecord: 'clear',
    prRefused: false,
  };
  const was = (draft: MalaysiaDraft) =>
    evaluateMalaysiaFull(malaysiaRequest(draft, 'zh-CN')).columns[0]
      .pathways[0];
  const wasCategory = check(was(adoptive), 'my.pr.category');
  expect([wasCategory.status, wasCategory.pendingDetails]).toEqual([
    'UNKNOWN',
    ['PD-434'],
  ]);
  expect(was(adoptive).status).toBe('UNKNOWN');
  // No family tie at all still fits the category.
  expect(
    check(was({ ...adoptive, family: { tie: 'none' } }), 'my.pr.category')
      .status,
  ).toBe('MET');

  // The parent of a citizen's spouse applying for a Residence Pass.
  const inLaw: MalaysiaDraft = {
    ...naturalisationDraft(['rp-family']),
    passportExpiry: '2030-01-01',
    passes: [{ kind: 'ltsvp-other', from: '2015-01-01', to: '2030-12-31' }],
    family: { tie: 'other-citizen-family' },
    residencePassSponsor: true,
  };
  const residence = evaluateMalaysiaFull(malaysiaRequest(inLaw, 'en'))
    .columns[0].pathways[0];
  expect(residence.status).toBe('UNKNOWN');
  expect(check(residence, 'my.rp.category').status).toBe('UNKNOWN');
  expect(check(residence, 'my.rp.category').explanation).toContain(
    'parents-in-law',
  );
  expect(pathway(inLaw, 'rp-family').status).not.toBe('NOT_APPLICABLE');
});

// review114-6: a "none" already stored or shared keeps the meaning the engine
// has always given it, no family tie to a citizen. As when "parent of a
// citizen" was narrowed to biological parents (review114-5), stored answers
// are not rewritten; editing shows the new options.
test('a stored or shared "none" relationship keeps its meaning', () => {
  const stored: MalaysiaDraft = {
    ...naturalisationDraft(['pr-was', 'rp-family']),
    nationality: 'US',
    passportExpiry: '2030-01-01',
    passes: [{ kind: 'employment', from: '2015-01-01', to: '2028-12-31' }],
    family: { tie: 'none' },
    was: { regulatorRecognition: true, citizenSponsor: true },
  };
  const statuses = (draft: MalaysiaDraft) =>
    my
      .run(draft, 'zh-CN')
      .columns[0].pathways.map((assessed) => [
        assessed.id,
        assessed.status,
        check(
          assessed,
          assessed.id === 'my.pr.was' ? 'my.pr.category' : 'my.rp.category',
        ).status,
      ]);
  const expected = [
    ['my.pr.was', 'UNKNOWN', 'MET'],
    ['my.rp.family', 'NOT_APPLICABLE', 'NOT_MET'],
  ];
  expect(my.decodeDraft(stored, true)!.family).toEqual({ tie: 'none' });
  expect(statuses(stored)).toEqual(expected);
  // A shared link.
  const envelope = btoa(JSON.stringify({ country: 'my', v: 1, draft: stored }))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
  const shared = decodeDraft(my, envelope, true)!;
  expect(shared.family).toEqual({ tie: 'none' });
  expect(statuses(shared)).toEqual(expected);
  // The result page reading the draft from storage.
  const storage = new Map([
    ['my-immigration-draft-v1', JSON.stringify(stored)],
  ]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const page = readPageResult(my, 'zh-CN');
  expect(
    page.result!.columns[0].pathways.map((assessed) => assessed.status),
  ).toEqual(['UNKNOWN', 'NOT_APPLICABLE']);
  // Editing shows the stored answer under its new label, next to the option
  // for a tie the questions do not list.
  const html = step({ ...stored, step: 2 });
  expect(html).toMatch(
    new RegExp(
      `<option value="none" selected="">${t('my.option.tie.none')}</option>`,
    ),
  );
  expect(html).toContain('<option value="other-citizen-family">');
});

test('the parent option is a citizen’s biological parent', () => {
  expect(t('my.option.tie.parent-of-citizen')).toBe('马来西亚公民的亲生父母');
  expect(t('my.option.tie.parent-of-citizen', 'en')).toBe(
    'Biological parent of a Malaysian citizen',
  );
  const html = step({
    ...my.createDraft(),
    step: 2,
    targets: ['rp-family'],
  });
  expect(html).toContain(
    '<option value="parent-of-citizen">马来西亚公民的亲生父母</option>',
  );
  expect(t('my.hint.tie')).toContain('养父母');
  expect(t('my.hint.tie', 'en')).toMatch(/adoptive/);
  expect(html).toContain(t('my.hint.tie'));
  const parent = check(
    pathway(
      { ...wifeDraft(['rp-family']), family: { tie: 'parent-of-citizen' } },
      'rp-family',
    ),
    'my.rp.category',
  );
  expect(parent.explanation).toContain('亲生父母');
  expect(
    check(
      pathway(
        { ...wifeDraft(['rp-family']), family: { tie: 'parent-of-citizen' } },
        'rp-family',
        'en',
      ),
      'my.rp.category',
    ).explanation,
  ).toContain('biological parents');
});

test('blank lists, dates and list rows read back as unanswered', () => {
  const row = {
    passes: {
      kind: 'employment' as const,
      from: '2014-01-01',
      to: '2028-12-31',
    },
    trips: { departed: '2020-01-01', returned: '2020-02-01' },
  };
  const other = { passes: 'trips', trips: 'passes' } as const;
  for (const name of ['passes', 'trips'] as const) {
    const draft = (value: unknown): MalaysiaDraft =>
      ({
        ...naturalisationDraft(),
        completed: false,
        step: 1,
        [other[name]]: [row[other[name]]],
        [name]: value,
      }) as MalaysiaDraft;
    for (const blank of ['', null]) {
      const decoded = my.decodeDraft(draft(blank));
      expect(decoded, `${name} ${blank}`).toBeDefined();
      expect(decoded![name], `${name} ${blank}`).toBeUndefined();
      const html = step(decoded!);
      expect(html).toContain(t('my.form.noRecords'));
      expect(html).not.toContain(t('my.form.resetRecords'));
      expect(html).not.toContain(t('my.form.emptyConfirmed'));
      expect(my.validateStep(decoded!)).toEqual({
        [`my-${name}`]: 'my.form.listRequired',
      });
    }
    const none = my.decodeDraft(draft([]));
    expect(none![name]).toEqual([]);
    expect(step(none!)).toContain(t('my.form.resetRecords'));
    expect(step(none!)).toContain(t('my.form.emptyConfirmed'));
    // A finished result with a blank list reopens for correction, and the
    // result page reading storage directly does not fail on it.
    for (const blank of ['', null]) {
      const finished = { ...draft(blank), completed: true, step: 6 };
      expect(my.decodeDraft(finished, 'show-correction')).toMatchObject({
        completed: false,
        step: 1,
      });
      const storage = new Map<string, string>([
        ['my-immigration-draft-v1', JSON.stringify(finished)],
      ]);
      vi.stubGlobal('localStorage', {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, json: string) => storage.set(key, json),
      });
      expect(readPageResult(my, 'zh-CN').result).toBeUndefined();
      vi.unstubAllGlobals();
    }
  }

  // The simulation date: blank is unanswered, required when submitted.
  for (const blank of ['', null]) {
    const decoded = my.decodeDraft({
      ...naturalisationDraft(),
      completed: false,
      simulationDate: blank,
    });
    expect(decoded?.simulationDate, String(blank)).toBe('');
    expect(my.validateStep(decoded!)['my-simulationDate']).toBe(
      'my.form.required',
    );
  }

  // Each field in a list row: blank is the same as not given.
  const rows = malaysiaSteps
    .flatMap((each) => each.sections)
    .flatMap((section) => section.fields)
    .filter((field) => field.type === 'list');
  expect(rows.map((field) => field.name)).toEqual(['passes', 'trips']);
  let checked = 0;
  for (const list of rows)
    if (list.type === 'list')
      for (const field of list.fields) {
        const listName = list.name as 'passes' | 'trips';
        const full = { ...row[listName], reason: 'health' };
        const without: Record<string, unknown> = { ...full };
        delete without[field.name];
        for (const blank of ['', null]) {
          const base = {
            ...naturalisationDraft(),
            passes: [row.passes],
            trips: [row.trips],
          };
          const decoded = my.decodeDraft(
            { ...base, [listName]: [{ ...full, [field.name]: blank }] },
            'show-correction',
          );
          expect(decoded, `${listName}.${field.name}`).toBeDefined();
          expect(decoded![listName]![0], `${listName}.${field.name}`).toEqual(
            without,
          );
          expect(decoded!.completed, `${listName}.${field.name}`).toBe(
            !field.required,
          );
        }
        checked++;
      }
  expect(checked).toBe(6);
});

test('blank answers from a share link or storage are unanswered', () => {
  const envelope = (draft: object) =>
    btoa(JSON.stringify({ country: 'my', v: 1, draft }))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '');
  const salary = (basicMonthlySalaryRm?: unknown) => {
    const draft = {
      ...naturalisationDraft(['pass-employment']),
      work: basicMonthlySalaryRm === undefined ? {} : { basicMonthlySalaryRm },
    };
    const shared = decodeDraft(my, envelope(draft), true);
    expect(shared, String(basicMonthlySalaryRm)).toBeDefined();
    return check(
      pathway(shared!, 'pass-employment'),
      'my.pass.salary-category',
    );
  };
  expect(salary().status).toBe('UNKNOWN');
  for (const blank of ['', null]) expect(salary(blank)).toEqual(salary());
  const passport = (passportExpiry?: unknown) => {
    const draft = { ...wifeDraft(['pr-wife']), passportExpiry };
    const shared = decodeDraft(my, envelope(draft), true);
    return check(pathway(shared!, 'pr-wife'), 'my.pr.passport');
  };
  expect(passport().status).toBe('UNKNOWN');
  for (const blank of ['', null]) expect(passport(blank)).toEqual(passport());

  // The same through storage, which the result page reads without decoding.
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  storage.set(
    'my-immigration-draft-v1',
    JSON.stringify({
      ...naturalisationDraft(['pass-employment']),
      work: { basicMonthlySalaryRm: '' },
    }),
  );
  const stored = readPageResult(my, 'zh-CN');
  expect(
    check(stored.result!.columns[0].pathways[0], 'my.pass.salary-category')
      .status,
  ).toBe('UNKNOWN');

  // Every question: a blank answer assesses as if it were not given.
  const base: MalaysiaDraft = {
    ...wifeDraft([...MY_TARGETS]),
    ...naturalisationDraft([...MY_TARGETS]),
    family: wifeDraft().family,
    prRefused: true,
    prRefusedOn: '2025-01-01',
    rep: { relation: 'wife', participantHasSatk: true, referees: 2 },
    mm2h: { category: 'gold', fixedDepositUsd: 500_000, daysPerYear: 120 },
    rpt: { taxYearsPaid: 2, qualification: true, totalExperienceYears: 6 },
    deRantau: {
      talent: 'tech',
      annualIncomeUsd: 50_000,
      workType: 'remote-employee',
      employerRegisteredInMalaysia: false,
      contractStart: '2025-01-01',
    },
  };
  expect(my.decodeDraft(base, true)?.completed).toBe(true);
  let checked = 0;
  for (const { sections } of malaysiaSteps)
    for (const section of sections)
      for (const field of section.fields) {
        if (field.name === 'simulationDate' || field.type === 'list') continue;
        const record = readPath(base, section.path) ?? {};
        const without = { ...record };
        delete without[field.name];
        const omitted = my.run(writePath(base, section.path, without), 'en');
        for (const blank of ['', null]) {
          const draft = writePath(base, section.path, {
            ...record,
            [field.name]: blank,
          });
          // A finished result missing a required answer reopens for
          // correction; other blanks keep it finished.
          expect(
            my.decodeDraft(draft, 'show-correction')?.completed,
            field.name,
          ).toBe(!field.required);
          expect(my.run(draft, 'en'), `${field.name} ${blank}`).toEqual(
            omitted,
          );
        }
        checked++;
      }
  // Every question but the simulation date and the two lists.
  expect(checked).toBe(66);
});

test('drafts round-trip in their country envelope and reject other countries', () => {
  const draft = naturalisationDraft();
  const encoded = encodeDraft(my, draft);
  expect(decodeDraft(my, encoded)).toEqual(activeMalaysiaAnswers(draft));
  expect(decodeDraft(ukModule, encoded)).toBeUndefined();
  expect(decodeDraft(portugalModule, encoded)).toBeUndefined();
  expect(
    decodeDraft(my, encodeDraft(ukModule, ukModule.createDraft())),
  ).toBeUndefined();
  expect(
    decodeDraft(my, encodeDraft(portugalModule, portugalModule.createDraft())),
  ).toBeUndefined();
  // A bare draft without an envelope is never read as Malaysian.
  const bare = btoa(JSON.stringify(draft))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
  expect(decodeDraft(my, bare)).toBeUndefined();
  const fresh = my.createDraft();
  expect(my.decodeDraft(fresh)).toEqual(fresh);
  expect(my.decodeDraft({ ...draft, targets: ['mars'] })).toBeUndefined();
  expect(my.decodeDraft({ ...draft, version: 2 })).toBeUndefined();
  expect(
    my.decodeDraft({ ...draft, citizenship: { prHeld: 'yes' } }),
  ).toBeUndefined();
  // Nationality is an ISO code from the list, or stateless.
  const was = { ...draft, targets: [...draft.targets, 'pr-was' as const] };
  for (const nationality of [7, 'ZZ', 'MY'])
    expect(my.decodeDraft({ ...was, nationality })).toBeUndefined();
  expect(my.decodeDraft({ ...was, nationality: 'stateless' })).toBeDefined();
});

test('opening a Malaysian share link keeps the local draft and result links carry the scenario', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const local: MalaysiaDraft = {
    ...my.createDraft(),
    simulationDate: '2026-10-01',
    nationality: 'JP',
  };
  draftStorage(my, local);
  const shared = naturalisationDraft();
  const page = readPageResult(my, 'zh-CN', encodeDraft(my, shared));
  expect(page.shared).toBe(true);
  expect(page.draft?.dateOfBirth).toBe('1985-06-01');
  expect(JSON.parse(storage.get('my-immigration-draft-v1')!)).toEqual(local);
  expect(draftStorage(my).draft).toEqual(local);
  expect(linkedResultDraft(my, `#draft=${encodeDraft(my, shared)}`)).toEqual({
    draft: activeMalaysiaAnswers(shared),
    resultHash: '',
  });
});

test.each(['result', 'simulate', 'whatif'])(
  'skipping to the main content on /malaysia/%s keeps the scenario fragment',
  (sub) => {
    vi.mocked(usePathname).mockReturnValue(`/malaysia/${sub}`);
    const html = render(
      <SiteShell>
        <main id="main" />
      </SiteShell>,
    );
    expect(html).toContain(`${t('site.skip')}</button>`);
    expect(html).not.toContain('href="#main"');
  },
);

test('results show only the chosen routes with their status and time dates', () => {
  const draft = naturalisationDraft();
  const [naturalisation, employment] = pathways(draft);
  expect(pathways(draft).map((p) => p.id)).toEqual([
    'my.cit.naturalisation',
    'my.pass.employment',
  ]);
  expect(naturalisation).toMatchObject({
    status: 'NOT_MET',
    timeStatus: 'FUTURE',
    timeEarliestDate: '2027-03-01',
    title: '公民身份：归化（宪法第 19 条）',
  });
  expect(check(naturalisation, 'my.cit.residence').status).toBe('NOT_MET');
  expect(employment).toMatchObject({
    status: 'MET',
    earliestDate: '2026-11-25',
  });
  expect(pathway(draft, 'cit-naturalisation', 'en').title).toBe(
    'Citizenship: naturalisation (Article 19)',
  );
  // A met time requirement is dated from the current unbroken period.
  const wife = pathway(wifeDraft(), 'pr-wife');
  expect(wife).toMatchObject({
    status: 'UNKNOWN',
    timeStatus: 'MET',
    timeEarliestDate: '2022-01-02',
  });
  expect(wife.summary).toContain(
    t('my.result.timeMetSince').replace('{date}', '2022-01-02'),
  );
  expect(wife.summary).not.toContain('。 ');
  expect(naturalisation.summary).not.toContain(
    t('my.result.timeMetSince').split('{date}')[0],
  );
  // Explanations never just repeat the condition title, and amounts are
  // grouped.
  const every = {
    ...wifeDraft([...MY_TARGETS]),
    ...naturalisationDraft([...MY_TARGETS]),
  };
  for (const locale of ['zh-CN', 'en'] as const)
    for (const assessed of pathways(every, locale))
      for (const item of assessed.checks) {
        expect(item.explanation.trim()).not.toBe(item.title);
        for (const quoted of [`「${item.title}」`, `“${item.title}”`])
          expect(item.explanation).not.toContain(quoted);
        expect(item.explanation).not.toMatch(/\b(RM|USD)\d{4,}\b/);
      }
  expect(check(naturalisation, 'my.cit.after-grant').explanation).toContain(
    'RM5,000',
  );
});

test('fees, approval terms and notes are labelled apart and left out of the gaps', () => {
  const every = {
    ...wifeDraft([...MY_TARGETS]),
    ...naturalisationDraft([...MY_TARGETS]),
  };
  const kinds = new Map<string, Set<string | undefined>>();
  for (const assessed of pathways(every)) {
    for (const item of assessed.checks) {
      const seen = kinds.get(item.id) ?? new Set();
      kinds.set(
        item.id,
        seen.add(item.applicable === false ? 'n/a' : item.kind),
      );
    }
    for (const gap of gapRules(assessed))
      expect(['requirement', 'time']).toContain(gap.kind);
  }
  expect(kinds.get('my.pr.fee')).toEqual(new Set(['budget']));
  expect(kinds.get('my.pass.security-bond')).toEqual(new Set(['budget']));
  expect(kinds.get('my.pass.refund')).toEqual(new Set(['budget']));
  expect(kinds.get('my.pr.after-approval')).toEqual(new Set(['afterApproval']));
  expect(kinds.get('my.cit.after-grant')).toEqual(new Set(['afterApproval']));
  expect(kinds.get('my.pr.processing')).toEqual(new Set(['information']));
  expect(kinds.get('my.pr.means')).toEqual(new Set(['factor']));
  expect(kinds.get('my.cit.residence')).toEqual(new Set(['time']));
  expect(kinds.get('my.pr.spouse-pass')).toEqual(new Set(['time']));
  expect(kinds.get('my.pr.passport')).toEqual(new Set(['requirement']));
  // Every check has a group.
  for (const [id, seen] of kinds) expect(seen.has(undefined), id).toBe(false);

  // Fees the official texts disagree on say so in the explanation.
  const wife = pathway({ ...wifeDraft(), nationality: 'JP' }, 'pass-spouse');
  const bond = check(wife, 'my.pass.security-bond');
  expect(bond).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-411'] });
  expect(bond.explanation).toContain('MDEC');
  const fee = check(pathway(wifeDraft(), 'pr-wife'), 'my.pr.fee');
  expect(fee).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-404'] });
  expect(fee.explanation).toContain('REP 指南写作每年');
});

// review114-4 #4: the engine gives a route's date only once everything it
// checks is met, and then it is the application date checked, never the
// earliest date one could apply. Every route labels it so.
test('every route labels its date as the application date checked', () => {
  for (const id of Object.values(myPathwayByTarget))
    expect(
      earliestLabelFor({ id } as CountryPathway, my.earliestLabel),
      id,
    ).toBe('my.result.metOn');
  const met = new Set<string>();
  for (const request of randomRequests(1500, 4242))
    for (const assessed of evaluateMalaysiaFull(request).columns[0].pathways) {
      expect(assessed.earliestDate, assessed.id).toBe(
        assessed.status === 'MET' ? request.simulationDate : undefined,
      );
      if (assessed.status === 'MET') met.add(assessed.id);
    }
  // Permanent residence and citizenship stay at the authorities'
  // discretion and PVIP has no published terms, so only passes are met.
  const canMeet = [
    'my.pass.de-rantau',
    'my.pass.employment',
    'my.pass.mm2h',
    'my.pass.rpt',
    'my.pass.spouse-ltsvp',
    'my.rp.family',
  ];
  expect(met.size).toBeGreaterThan(0);
  for (const id of met) expect(canMeet, id).toContain(id);
  // An Employment Pass met on two application dates shows each as the date
  // the requirements are met, not as the earliest date to apply.
  for (const locale of ['zh-CN', 'en'] as const)
    for (const simulationDate of ['2026-11-25', '2027-02-01']) {
      const draft = {
        ...naturalisationDraft(['pass-employment']),
        simulationDate,
      };
      expect(pathway(draft, 'pass-employment', locale)).toMatchObject({
        status: 'MET',
        earliestDate: simulationDate,
      });
      for (const html of [
        render(
          <ResultView
            country={my}
            result={my.run(draft, locale)}
            draft={draft}
          />,
          locale,
        ),
        render(<WhatIfView country={my} draft={draft} />, locale),
      ]) {
        expect(html).toContain(`<dt>${t('my.result.metOn', locale)}</dt>`);
        expect(html).not.toContain(t('result.earliest', locale));
      }
    }
  expect(
    render(
      <ResultView
        country={my}
        result={my.run(wifeDraft(), 'zh-CN')}
        draft={wifeDraft()}
      />,
    ),
  ).toContain(t('my.result.notice'));
});

// review114-1 problem 3: once met, the citizenship routes date their time
// requirements on the application date, the other routes from when the
// current unbroken period began; the result note says which is which.
// review114-2 problem 2: every route with time requirements, met on two
// application dates. A date that stays put is when the current period began;
// one that moves is the application date. The note says which is which.
test('the result note matches the time date of every route', () => {
  const at = (
    target: MyTarget,
    patch: Partial<MalaysiaDraft>,
    simulationDate: string,
  ) =>
    pathway(
      {
        ...naturalisationDraft([target]),
        citizenship: {
          ...naturalisationDraft().citizenship,
          permanentResidentSince: '2010-01-01',
        },
        ...patch,
        simulationDate,
        targets: [target],
      },
      target,
    );
  const married = {
    marriedOn: '2010-01-01',
    separated: false,
    divorced: false,
  };
  const spouse = (tie: 'wife-of-citizen' | 'husband-of-citizen') => ({
    family: { tie, ...married },
    passes: [
      { kind: 'ltsvp-spouse' as const, from: '2015-01-01', to: '2030-12-31' },
    ],
  });
  const rep = (relation: 'wife' | 'husband' | 'child') => ({
    dateOfBirth: '2015-01-01',
    family: { ...married, childRelation: 'biological' as const },
    rep: { relation, approvalLetterValidUntil: '2030-12-31' },
  });
  const cases: [
    string,
    MyTarget,
    Partial<MalaysiaDraft>,
    'since' | 'applied',
  ][] = [
    ['wife', 'pr-wife', spouse('wife-of-citizen'), 'since'],
    ['husband', 'pr-husband', spouse('husband-of-citizen'), 'since'],
    [
      'child',
      'pr-child',
      {
        dateOfBirth: '2015-01-01',
        family: { tie: 'child-of-citizen', childRelation: 'biological' },
        passes: [{ kind: 'student', from: '2020-01-01', to: '2030-12-31' }],
      },
      'since',
    ],
    [
      'was',
      'pr-was',
      {
        family: { tie: 'none' },
        passes: [{ kind: 'employment', from: '2015-01-01', to: '2030-12-31' }],
      },
      'since',
    ],
    ['rep wife', 'pr-rep', rep('wife'), 'since'],
    ['rep husband', 'pr-rep', rep('husband'), 'since'],
    ['rep child', 'pr-rep', rep('child'), 'applied'],
    // Each Residence Pass relationship (review114-3 #1): Categories 3 and 4
    // count years on a long-term pass; Category 5 only needs a valid pass.
    ...(
      [
        'wife-of-citizen',
        'husband-of-citizen',
        'child-of-citizen',
        'parent-of-citizen',
        'spouse-of-pr',
        'child-of-pr',
      ] as const
    ).map((tie): [string, MyTarget, Partial<MalaysiaDraft>, 'since'] => [
      `residence pass ${tie}`,
      'rp-family',
      {
        dateOfBirth: '2015-01-01',
        family: { tie, ...married, childRelation: 'biological' },
        passes: [{ kind: 'ltsvp-other', from: '2015-01-01', to: '2030-12-31' }],
      },
      'since',
    ]),
    [
      'residence pass former-citizen',
      'rp-family',
      {
        family: { tie: 'former-citizen' },
        passes: [{ kind: 'residence', from: '2015-01-01', to: '2030-12-31' }],
      },
      'applied',
    ],
    [
      'rp-t',
      'pass-rpt',
      {
        passes: [{ kind: 'employment', from: '2015-01-01', to: '2030-12-31' }],
      },
      'since',
    ],
    ['naturalisation', 'cit-naturalisation', {}, 'applied'],
    [
      'wife registration',
      'cit-wife',
      { family: { tie: 'wife-of-citizen', ...married } },
      'applied',
    ],
    [
      'child registration',
      'cit-child',
      { dateOfBirth: '2015-01-01', family: { tie: 'child-of-citizen' } },
      'applied',
    ],
  ];
  const timed = new Set<string>();
  for (const [name, target, patch, kind] of cases) {
    const first = at(target, patch, '2026-11-25');
    const later = at(target, patch, '2027-02-01');
    expect([first.timeStatus, later.timeStatus], name).toEqual(['MET', 'MET']);
    if (kind === 'applied')
      expect([first.timeEarliestDate, later.timeEarliestDate], name).toEqual([
        '2026-11-25',
        '2027-02-01',
      ]);
    else {
      expect(later.timeEarliestDate, name).toBe(first.timeEarliestDate);
      expect(first.timeEarliestDate! < '2026-11-25', name).toBe(true);
    }
    timed.add(myPathwayByTarget[target]);
  }
  // The other routes give no time date.
  for (const target of MY_TARGETS)
    if (!timed.has(myPathwayByTarget[target]))
      expect(
        pathway(wifeDraft([target]), target).timeEarliestDate,
        target,
      ).toBeUndefined();
  const [since, applied] = t('my.result.notice').split('；');
  expect(since).toContain(
    '永久居留之妻、之夫、子女与完全外国人类、REP 配偶、Residence Pass 第 3、4 类与 RP-T',
  );
  expect(applied).toContain(
    'REP 子女、Residence Pass 第 5 类（前公民）、归化、公民之妻登记与公民子女登记显示的是模拟日期本身',
  );
  expect(t('my.result.notice', 'en')).toContain(
    'the simulation date itself for an REP participant’s child, a former citizen’s Residence Pass (Category 5), naturalisation and registration as a citizen’s wife or child',
  );
});

test('the result note tells the citizenship time date from the met-since date', () => {
  const draft = (simulationDate: string, target: MyTarget): MalaysiaDraft => ({
    ...naturalisationDraft([target]),
    simulationDate,
    family: { tie: 'wife-of-citizen', separated: false, divorced: false },
    citizenship: {
      ...naturalisationDraft().citizenship,
      permanentResidentSince: '2016-03-01',
    },
  });
  for (const target of ['cit-naturalisation', 'cit-wife'] as const) {
    expect(pathway(draft('2026-02-28', target), target)).toMatchObject({
      timeStatus: target === 'cit-wife' ? 'MET' : 'FUTURE',
    });
    expect(pathway(draft('2026-06-01', target), target)).toMatchObject({
      timeStatus: 'MET',
      timeEarliestDate: '2026-06-01',
    });
    expect(pathway(draft('2026-06-01', target), target).summary).not.toContain(
      t('my.result.timeMetSince').split('{date}')[0],
    );
  }
  expect(t('my.result.notice')).toContain('归化、公民之妻登记与公民子女登记');
  expect(t('my.result.notice')).toContain('模拟日期本身');
  expect(t('my.result.notice', 'en')).toContain(
    'naturalisation and registration as a citizen’s wife or child',
  );
});

// The values the end-to-end tests assert.
test('the result page shows the end-to-end scenario and links its gaps to the MyPR control', () => {
  const base = naturalisationDraft();
  const draft = {
    ...base,
    citizenship: { ...base.citizenship, pendingNaturalisation: false },
  };
  const page = readPageResult(my, 'zh-CN', draft);
  const html = render(
    <ResultView country={my} result={page.result!} draft={page.draft} />,
  );
  expect(html).toContain('马来西亚现行规则');
  expect(html).toContain('公民身份：归化（宪法第 19 条）');
  expect(html).toContain('就业准证（Employment Pass）');
  expect(html).toContain(t('country.status.NOT_MET'));
  expect(html).toContain(
    t('country.status.FUTURE').replace('{date}', '2027-03-01'),
  );
  expect(html).toContain('<time dateTime="2027-03-01">2027-03-01</time>');
  const naturalisation = page.result!.columns[0].pathways[0];
  expect(gapRules(naturalisation)[0].id).toBe('my.cit.residence');
  // review114-1 suggestion 3: citizenship residence turns on the MyPR date.
  expect(html).toContain('?focus=prSince');
  expect(html).not.toContain('?focus=date');
  expect(html).toContain('PD-414');
  const en = render(
    <ResultView country={my} result={my.run(draft, 'en')} draft={page.draft} />,
    'en',
  );
  expect(en).toContain('Current Malaysian rules');
  expect(en).toContain(
    t('country.status.FUTURE', 'en').replace('{date}', '2027-03-01'),
  );
});

const knobChanges: Partial<MalaysiaWhatIf>[] = [
  { simulationDate: '2030-01-01' },
  { noTrips: true },
  { prSince: '2016-03-01' },
  { prSince: undefined },
  { salary: 30_000 },
  { deRantauIncome: 100_000 },
  { mm2hDeposit: 2_000_000 },
];

test('what-if controls only change their own answers, and never the routes or the person assessed', () => {
  const { whatif } = my;
  const draft: MalaysiaDraft = {
    ...wifeDraft([...MY_TARGETS]),
    ...naturalisationDraft([...MY_TARGETS]),
    trips: [{ departed: '2020-01-01', returned: '2020-12-01' }],
    deRantau: { talent: 'tech', annualIncomeUsd: 40_000 },
    mm2h: { category: 'gold', fixedDepositUsd: 100_000 },
  };
  const knobs = whatif.initial(draft);
  expect(knobs).toEqual({
    simulationDate: '2026-11-25',
    noTrips: false,
    prSince: '2017-03-01',
    salary: 12_000,
    deRantauIncome: 40_000,
    mm2hDeposit: 100_000,
    entered: {
      simulationDate: '2026-11-25',
      passportExpiry: draft.passportExpiry,
    },
  });
  // An untouched comparison keeps every answer and every route the same.
  const untouched = whatif.apply(draft, knobs);
  expect(untouched).toEqual(activeMalaysiaAnswers(draft));
  const before = pathways(draft);
  const after = pathways(untouched);
  before.forEach((item, i) =>
    expect(diffPathways(item, after[i]).changed, item.id).toBe(false),
  );
  for (const change of knobChanges) {
    const next = whatif.apply(draft, { ...knobs, ...change });
    expect(next.targets).toEqual(draft.targets);
    expect(next.family).toEqual(activeMalaysiaAnswers(draft).family);
    expect(next.dateOfBirth).toBe(draft.dateOfBirth);
    expect(next.nationality).toBe(draft.nationality);
    expect(pathways(next).map((p) => p.id)).toEqual(before.map((p) => p.id));
    expect(draft).toEqual({
      ...wifeDraft([...MY_TARGETS]),
      ...naturalisationDraft([...MY_TARGETS]),
      trips: [{ departed: '2020-01-01', returned: '2020-12-01' }],
      deRantau: { talent: 'tech', annualIncomeUsd: 40_000 },
      mm2h: { category: 'gold', fixedDepositUsd: 100_000 },
    });
  }
  expect(whatif.apply(draft, { ...knobs, noTrips: true }).trips).toEqual([]);
  expect(whatif.apply(draft, { ...knobs, salary: 30_000 }).work).toEqual({
    basicMonthlySalaryRm: 30_000,
  });
  // A MyPR date given where none is held assumes one.
  const noPr = {
    ...naturalisationDraft(['cit-naturalisation']),
    citizenship: { prHeld: false },
  };
  expect(whatif.initial(noPr).prSince).toBeUndefined();
  expect(
    whatif.apply(noPr, { ...whatif.initial(noPr), prSince: '2015-01-01' })
      .citizenship,
  ).toEqual({ prHeld: true, permanentResidentSince: '2015-01-01' });
});

// review114-1 problem 2: clearing the MyPR control returns to the
// questionnaire's answer, and its own errors stay on it.
test('clearing the MyPR date returns to the questionnaire answer', () => {
  const { whatif } = my;
  const held = naturalisationDraft(['cit-naturalisation']);
  const knobs = { ...whatif.initial(held), prSince: undefined };
  const cleared = whatif.apply(held, knobs);
  expect(cleared.citizenship).toEqual(held.citizenship);
  expect(whatif.validate(cleared, knobs)).toEqual({});
  const none = {
    ...held,
    citizenship: { ...held.citizenship, prHeld: false },
  };
  expect(
    whatif.apply(none, { ...whatif.initial(none), prSince: undefined })
      .citizenship,
  ).toEqual(activeMalaysiaAnswers(none).citizenship);
  for (const locale of ['zh-CN', 'en'] as const)
    expect(t('my.whatif.prSinceHint', locale)).toMatch(
      locale === 'en' ? /questionnaire/ : /问卷/,
    );
  // An invalid date is reported on the MyPR control, not the date.
  const bad = { ...whatif.initial(held), prSince: '2016-02-30' };
  const errors = whatif.validate(whatif.apply(held, bad), bad);
  expect(errors).toEqual({ prSince: 'my.error.date' });
  const html = render(
    <MalaysiaWhatIfControls
      afterDraft={activeMalaysiaAnswers(held)}
      knobs={bad}
      errors={errors}
      update={() => {}}
    />,
  );
  expect(html).toMatch(
    /id="my-whatif-pr-since" type="date" aria-invalid="true" aria-describedby="my-whatif-pr-since-hint prSince-error"/,
  );
  expect(html).toMatch(/id="my-whatif-date" type="date" aria-invalid="false"/);
});

test('changing the MyPR date moves the naturalisation date in the comparison', () => {
  const { whatif } = my;
  const draft = naturalisationDraft(['cit-naturalisation']);
  const knobs = { ...whatif.initial(draft), prSince: '2016-03-01' };
  const after = pathway(whatif.apply(draft, knobs), 'cit-naturalisation');
  expect(after).toMatchObject({
    timeStatus: 'MET',
    timeEarliestDate: '2026-11-25',
  });
  expect(whatif.validate(whatif.apply(draft, knobs), knobs)).toEqual({});
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<WhatIfView country={my} draft={draft} />, locale);
    expect(html).toContain(`<dt>${t('country.timeDate', locale)}</dt>`);
    expect(html).toContain(t('my.whatif.dateHint', locale));
    expect(html).toContain(t('whatif.unchanged', locale));
  }
  for (const id of ['my.cit.naturalisation', 'my.cit.wife-registration'])
    expect(whatif.focusForRule('my.cit.residence', id)).toBe('prSince');
  expect(
    whatif.focusForRule('my.pass.salary-category', 'my.pass.employment'),
  ).toBe('salary');
  expect(whatif.focusForRule('my.pr.fee', 'my.pr.wife')).toBeUndefined();
  expect(
    whatif.validate(draft, { ...whatif.initial(draft), simulationDate: 'x' }),
  ).toEqual({ date: 'my.error.date' });
  expect(
    whatif.validate(draft, { ...whatif.initial(draft), salary: -1 }),
  ).toEqual({ salary: 'my.error.number' });
  // A date before the birth date no longer fits the questionnaire.
  const early = { ...whatif.initial(draft), simulationDate: '1980-01-01' };
  expect(whatif.validate(whatif.apply(draft, early), early)).toEqual({
    date: 'my.whatif.tooEarly',
  });
});

test.each(['zh-CN', 'en'] as const)(
  'a simulation date before something answered as past says what, and from which date it fits (%s)',
  (locale) => {
    const refused = '2026-03-01';
    const draft: MalaysiaDraft = {
      ...wifeDraft(['pr-wife', 'rp-family']),
      prRefused: true,
      prRefusedOn: refused,
    };
    const { whatif } = my;
    const said = (answers: MalaysiaDraft, simulationDate: string) => {
      const knobs = { ...whatif.initial(answers), simulationDate };
      const afterDraft = whatif.apply(answers, knobs);
      const html = render(
        <MalaysiaWhatIfControls
          afterDraft={afterDraft}
          knobs={knobs}
          errors={whatif.validate(afterDraft, knobs)}
          update={() => {}}
        />,
        locale,
      );
      return html.match(/<p id="date-error"[^>]*>(.*?)<\/p>/)?.[1];
    };
    const message = (field: 'dateOfBirth' | 'prRefusedOn', date: string) =>
      t('my.whatif.tooEarly', locale)
        .replaceAll('{question}', t(`my.field.${field}`, locale))
        .replaceAll('{date}', date);
    expect(said(draft, '2026-02-28')).toBe(message('prRefusedOn', refused));
    // Before the birth too, the later of the two is the date to go by.
    expect(said(draft, '1980-01-01')).toBe(message('prRefusedOn', refused));
    expect(said(draft, refused)).toBeUndefined();
    const never = { ...draft, prRefused: false, prRefusedOn: undefined };
    expect(said(never, '1980-01-01')).toBe(
      message('dateOfBirth', draft.dateOfBirth!),
    );
    expect(message('prRefusedOn', refused)).not.toMatch(/[{}]/);
  },
);

// review114-1 suggestion 1: the comparison groups list only the
// requirements that can be gaps, as the result's "what is missing" does.
test('the comparison lists requirements, not fees, notes or review factors', () => {
  const draft = wifeDraft(['pr-wife']);
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<WhatIfView country={my} draft={draft} />, locale);
    // The comparison shows each listed rule id in its own span.
    expect(html).toContain('<span>my.pr.discretion</span>');
    for (const id of [
      'my.pr.fee',
      'my.pr.health',
      'my.pr.means',
      'my.pr.after-approval',
    ])
      expect(html, id).not.toContain(`<span>${id}</span>`);
  }
});

test('each control shows only for the routes that read it', () => {
  const controls = (targets: MyTarget[], trips?: MalaysiaDraft['trips']) => {
    const draft = { ...naturalisationDraft(targets), trips };
    return render(
      <MalaysiaWhatIfControls
        afterDraft={activeMalaysiaAnswers(draft)}
        knobs={my.whatif.initial(draft)}
        errors={{}}
        update={() => {}}
      />,
    );
  };
  const ids = my.whatif.focusControls;
  const pvip = controls(['pass-pvip']);
  expect(pvip).toContain(`id="${ids.date}"`);
  for (const id of [
    ids.trips,
    ids.prSince,
    ids.salary,
    ids.deRantauIncome,
    ids.mm2hDeposit,
  ])
    expect(pvip).not.toContain(`id="${id}"`);
  const every = controls([...MY_TARGETS], []);
  for (const id of Object.values(ids)) expect(every).toContain(`id="${id}"`);
  expect(controls(['pass-employment'])).toContain(`id="${ids.salary}"`);
  expect(controls(['pass-employment'])).not.toContain(`id="${ids.prSince}"`);
  // Every condition linked to a control is on a route that shows it.
  const draft = {
    ...wifeDraft([...MY_TARGETS]),
    ...naturalisationDraft([...MY_TARGETS]),
  };
  for (const target of MY_TARGETS) {
    const html = controls([target], []);
    for (const item of pathway({ ...draft, targets: [target] }, target)
      .checks) {
      const focus = my.whatif.focusForRule(item.id, myPathwayByTarget[target]);
      if (focus)
        expect(html, `${target} ${item.id}`).toContain(
          `id="${ids[focus as keyof typeof ids]}"`,
        );
    }
  }
});

// Random answers over every request field, in a fixed sequence.
function randomRequests(count: number, start: number): MyFullRequest[] {
  let seed = start;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const pick = <T,>(items: readonly T[]): T =>
    items[Math.floor(random() * items.length)];
  const maybe = <T,>(value: () => T) => (random() < 0.25 ? undefined : value());
  const yes = () => random() < 0.6;
  const day = (from: number, to: number) =>
    `${from + Math.floor(random() * (to - from + 1))}-${String(1 + Math.floor(random() * 12)).padStart(2, '0')}-${String(1 + Math.floor(random() * 28)).padStart(2, '0')}`;
  const after = (start: string, years: number) => {
    const end = day(
      Number(start.slice(0, 4)),
      Number(start.slice(0, 4)) + years,
    );
    return end > start ? end : start;
  };
  const kinds: MyPassKind[] = [
    'ltsvp-spouse',
    'ltsvp-other',
    'employment',
    'student',
    'professional-visit',
    'residence',
    'dependant',
    'mm2h',
    'pvip',
    'plks',
    'unhcr',
    'imm13',
  ];
  return Array.from({ length: count }, () => ({
    simulationDate: day(2025, 2028),
    dateOfBirth: maybe(() => day(1950, 2012)),
    nationality: maybe(() =>
      pick(['US', 'JP', 'IN', 'ID', 'SG', 'GB', 'IL', 'CN', 'HK', 'stateless']),
    ),
    passportExpiry: maybe(() => day(2025, 2032)),
    passes: maybe(() =>
      Array.from({ length: Math.floor(random() * 4) }, () => {
        const from = day(2012, 2027);
        return { kind: pick(kinds), from, to: after(from, 6) };
      }),
    ),
    trips: maybe(() =>
      Array.from({ length: Math.floor(random() * 3) }, () => {
        const departed = day(2014, 2027);
        return {
          departed,
          returned: after(departed, 2),
          reason: maybe(() =>
            pick([
              'education',
              'health',
              'government-service',
              'other',
            ] as const),
          ),
        };
      }),
    ),
    family: maybe(() => ({
      tie: maybe(() =>
        pick([
          'wife-of-citizen',
          'husband-of-citizen',
          'child-of-citizen',
          'parent-of-citizen',
          'spouse-of-pr',
          'child-of-pr',
          'former-citizen',
          'other-citizen-family',
          'none',
        ] as const),
      ),
      marriedOn: maybe(() => day(2000, 2027)),
      marriageRegistration: maybe(() =>
        pick(['malaysia', 'foreign-only'] as const),
      ),
      separated: maybe(() => random() < 0.3),
      divorced: maybe(() => random() < 0.2),
      childRelation: maybe(() =>
        pick(['biological', 'step', 'adopted'] as const),
      ),
    })),
    citizenSponsor: maybe(yes),
    residencePassSponsor: maybe(yes),
    citizenReferees: maybe(() => Math.floor(random() * 4)),
    immigrationRecord: maybe(() =>
      pick(['clear', 'listed', 'other-adverse'] as const),
    ),
    criminalRecord: maybe(() => pick(['none', 'convicted'] as const)),
    previousPrRefusalOn: maybe(() => (random() < 0.5 ? null : day(2020, 2027))),
    evidence: maybe(() => ({
      applicantIncome: maybe(yes),
      sponsorIncome: maybe(yes),
      malaysianTaxReturns: maybe(yes),
    })),
    language: maybe(() => ({
      malay: maybe(() =>
        pick(['weak', 'moderate', 'good', 'very-good'] as const),
      ),
      english: maybe(() =>
        pick(['weak', 'moderate', 'good', 'very-good'] as const),
      ),
    })),
    was: maybe(() => ({
      regulatorRecognition: maybe(yes),
      criticalOccupation: maybe(yes),
      citizenSponsor: maybe(yes),
    })),
    rep: maybe(() => ({
      relation: maybe(() =>
        pick(['wife', 'husband', 'child', 'none'] as const),
      ),
      participantHasSatk: maybe(yes),
      approvalLetterValidUntil: maybe(() => day(2025, 2028)),
      marriedBeforeRepApplication: maybe(yes),
      participantSponsor: maybe(yes),
      referees: maybe(() => Math.floor(random() * 4)),
    })),
    citizenship: maybe(() => ({
      permanentResidentSince: maybe(() =>
        random() < 0.3 ? null : day(2008, 2027),
      ),
      intendsToResidePermanently: maybe(() =>
        pick(['yes', 'no', 'undecided'] as const),
      ),
      qualifyingReferees: maybe(() => Math.floor(random() * 4)),
      renounceOtherNationality: maybe(() =>
        pick(['yes', 'no', 'unsure'] as const),
      ),
      completeTravelRecords: maybe(yes),
      taxReturnsFiveYears: maybe(yes),
      inFederationOnMerdekaDay: maybe(() => random() < 0.2),
    })),
    mm2h: maybe(() => ({
      category: maybe(() =>
        pick(['platinum', 'gold', 'silver', 'sez'] as const),
      ),
      fromCountryWithDiplomaticRelations: maybe(yes),
      viaLicensedOperator: maybe(yes),
      fixedDepositUsd: maybe(() =>
        pick([10_000, 32_000, 65_000, 150_000, 2_000_000]),
      ),
      propertyValueRm: maybe(() => pick([100_000, 600_000, 3_000_000])),
      daysPerYear: maybe(() => pick([0, 30, 90, 200])),
      goodConductCertificates: maybe(yes),
      healthInsurance: maybe(yes),
      dependants: maybe(() => Math.floor(random() * 4)),
      needsToWork: maybe(() => random() < 0.3),
    })),
    work: maybe(() => ({
      basicMonthlySalaryRm: maybe(() =>
        pick([3_000, 5_000, 10_000, 15_000, 20_000, 25_000]),
      ),
      employer: maybe(() =>
        pick(['manufacturing', 'gbs-language', 'other'] as const),
      ),
    })),
    rpt: maybe(() => ({
      taxYearsPaid: maybe(() => Math.floor(random() * 4)),
      qualification: maybe(yes),
      totalExperienceYears: maybe(() => Math.floor(random() * 10)),
    })),
    deRantau: maybe(() => ({
      talent: maybe(() => pick(['tech', 'non-tech'] as const)),
      annualIncomeUsd: maybe(() =>
        pick([20_000, 24_000, 36_000, 60_000, 80_000]),
      ),
      workType: maybe(() => pick(['remote-employee', 'freelancer'] as const)),
      employerRegisteredInMalaysia: maybe(() => random() < 0.3),
      foreignClients: maybe(yes),
      contractStart: maybe(() => day(2024, 2027)),
      dependants: maybe(() => Math.floor(random() * 3)),
    })),
  }));
}

// The page lists conditions from answer sets that reach every branch; random
// answers in a fixed sequence check that no source or pending detail the
// engine can cite is missing, and nothing is listed the engine does not cite.
test('the policy page lists exactly the titles, sources and pending details the engine cites', () => {
  const rules = new Map(
    my.policy.rules[malaysiaFull2026_11.ruleSetId].map((rule) => [
      rule.id,
      rule,
    ]),
  );
  const cited = new Map<string, Set<string>>();
  // Two boundaries random dates rarely reach: the DE Rantau applicant's 18th
  // birthday (PD-430), and fully foreign pass years that only reach five by
  // counting a break of under six months (PD-407).
  const boundaries: MyFullRequest[] = [
    { simulationDate: '2026-05-01', dateOfBirth: '2008-05-01' },
    {
      simulationDate: '2026-11-24',
      family: { tie: 'none' },
      passes: [
        { kind: 'employment', from: '2021-09-01', to: '2023-11-30' },
        { kind: 'employment', from: '2024-05-01', to: '2027-12-31' },
      ],
    },
  ];
  // Titles in both languages too (review114-4 #5).
  const titles = new Map<string, Set<string>>();
  const title = (id: string, text: string) =>
    titles.set(id, (titles.get(id) ?? new Set()).add(text));
  for (const request of [...boundaries, ...randomRequests(4000, 20261125)]) {
    const [zh, en] = (['zh-CN', 'en'] as const).map(
      (locale) =>
        evaluateMalaysiaFull({ ...request, locale }).columns[0].pathways,
    );
    zh.forEach((assessed, p) =>
      assessed.checks.forEach((item, c) => {
        const entry = cited.get(item.id) ?? new Set();
        cited.set(item.id, entry);
        for (const source of item.sources)
          entry.add(`${source.srcId} ${source.locator}`);
        for (const pending of item.pendingDetails ?? []) entry.add(pending);
        title(item.id, `zh ${item.title}`);
        title(item.id, `en ${en[p].checks[c].title}`);
      }),
    );
  }
  const listed = new Map(
    [...rules.values()].map((rule) => [
      rule.id,
      new Set([
        ...rule.sources.map((source) => `${source.srcId} ${source.locator}`),
        ...rule.pendingDetails,
      ]),
    ]),
  );
  expect(listed).toEqual(cited);
  expect(cited.size).toBe(93);
  expect(
    new Map(
      [...rules.values()].map((rule) => [
        rule.id,
        new Set([
          ...rule.title.split('／').map((text) => `zh ${text}`),
          ...(rule.titleEn ?? '').split(' / ').map((text) => `en ${text}`),
        ]),
      ]),
    ),
  ).toEqual(titles);
  // A former citizen's Residence Pass only needs a valid pass.
  expect(rules.get('my.rp.long-term-pass')).toMatchObject({
    title: expect.stringContaining('有效长期准证'),
    titleEn: expect.stringContaining('Valid long-term pass'),
  });

  // Only Malaysian sources appear, each with an address.
  for (const [id, url] of Object.entries(my.policy.sourceUrls)) {
    expect(id).toMatch(/^SRC-(5\d\d|85[125])$/);
    expect(url).toMatch(/^https:\/\//);
  }
  for (const rule of rules.values()) {
    expect(rule.title).toBeTruthy();
    expect(rule.titleEn).toMatch(/^[\x20-\x7E’“”–—]+$/);
  }
}, 30_000);

test.each(['zh-CN', 'en'] as const)(
  'the policy page shows nested parameters with named fields and Malaysian sources (%s)',
  (locale) => {
    const values = my.policy.parameters[malaysiaFull2026_11.ruleSetId].values;
    const leaves = (value: unknown): unknown[] =>
      value !== null && typeof value === 'object'
        ? Object.values(value).flatMap(leaves)
        : [value];
    for (const [name, parameter] of Object.entries(values)) {
      const shown = my.policy.displayParameter!(name, locale);
      if (typeof parameter.value !== 'object') continue;
      expect(shown, name).toBeDefined();
      // Every value has text, such as each nationality's name.
      expect(leaves(shown), name).not.toContain(undefined);
      const text = JSON.stringify(shown);
      expect(text, name).not.toContain('my.param.');
      expect(text, name).not.toContain('my.option.');
      // No raw field name of the parameter is left as a label.
      for (const field of Object.keys(parameter.value as object))
        expect(Object.keys(shown as object), `${name}.${field}`).not.toContain(
          field,
        );
    }
    expect(my.policy.displayParameter!('prFeeRm', locale)).toBe('RM 120');
    const deposit = my.policy.displayParameter!(
      'prDepositRm',
      locale,
    ) as Record<string, Record<string, string>[]>;
    expect(deposit[t('my.param.byNationality', locale)]).toContainEqual({
      [t('my.param.nationality', locale)]:
        locale === 'en' ? 'Singapore' : '新加坡',
      [t('my.param.amount', locale)]: 'RM 200',
    });
    const category = t('my.param.category', locale);
    const years = t('my.param.years', locale);
    expect(my.policy.displayParameter!('employmentPass', locale)).toMatchObject(
      {
        [t('my.param.maxEmploymentYears', locale)]: [
          { [category]: t('my.param.category1', locale), [years]: 10 },
          { [category]: t('my.param.category2', locale), [years]: 10 },
          { [category]: t('my.param.category3', locale), [years]: 5 },
        ],
      },
    );
    // Each length names the authority that states it.
    expect(t('my.param.maxPassMonths', locale)).toContain(
      locale === 'en' ? 'Immigration Department' : '移民局',
    );
    expect(t('my.param.maxApprovalYears', locale)).toContain('MDEC');
    // Whether a new position restarts the cap is not settled (PD-700).
    expect(t('my.param.maxEmploymentYears', locale)).toContain(
      locale === 'en'
        ? 'sources differ on a change of position'
        : '换职位怎么算，官方写法不一',
    );
    const html = render(<MalaysiaPolicyPage />, locale);
    expect(html).toContain(t('my.policy.pageTitle', locale));
    expect(html).toContain('data-source="SRC-500"');
    expect(html).toContain('data-source="SRC-528"');
    expect(html).not.toContain('data-source="SRC-001"');
    expect(html).toContain('data-rule="my.cit.residence"');
    expect(html).toContain('data-pathway="my.pass.de-rantau"');
    expect(html).toContain(t('my.policy.change.employmentPass', locale));
    expect(html).toContain('RM20,000');
  },
);

test.each([
  [
    'zh-CN',
    [
      '就业准证的公司须每年申报接班计划',
      '不随每份准证申请提交；2027 年全年可交，2028 年起在每年第四季度交',
      '没有按期申报或没有落实的，可能影响申请的评估；其中没有落实的，以后的申请也可能被拒',
      '自此日起在每年第四季度申报',
      '就业准证等申请被拒后不再退费',
      '自此日起不再受理被拒申请的退费请求',
    ],
  ],
  [
    'en',
    [
      'Yearly company succession plan declaration for Employment Passes',
      'at any time in 2027, and in the fourth quarter of each year from 2028',
      'failing to declare on time or to carry out the plan may affect how applications are evaluated, and failing to carry it out may lead to later applications being refused',
      'Declared in the fourth quarter each year from',
      'No more refunds for refused Employment Pass and related applications',
      'Refund requests for refused applications not accepted from',
    ],
  ],
] as const)(
  'the policy page lists the changes from 2027-01-01 (%s)',
  (locale, texts) => {
    expect(
      my.policy.changelog
        .filter(({ date }) => date === '2027-01-01')
        .flatMap(({ sources }) => sources.map(({ srcId }) => srcId)),
    ).toEqual(['SRC-851', 'SRC-540', 'SRC-852']);
    const html = render(<MalaysiaPolicyPage />, locale);
    for (const text of texts) expect(html).toContain(text);
    expect(html).toContain('2028-01-01');
    expect(html).not.toMatch(/\{(?:year|quarterYear)\}/);
  },
);

test('WAS and spouse pass dates read back from a share link as the engine gives them (review131-1)', () => {
  const read = (draft: MalaysiaDraft, target: MyTarget) => {
    const page = readPageResult(my, 'zh-CN', encodeDraft(my, draft));
    return page.result!.columns[0].pathways.find(
      (item) => item.id === myPathwayByTarget[target],
    )!;
  };
  // #1: a professional visit pass switched to an Employment Pass entered
  // from 2027-01-01 (SRC-505 §5.4(b) p21, PD-426).
  const was: MalaysiaDraft = {
    ...wifeDraft(['pr-was']),
    simulationDate: '2026-11-28',
    family: { tie: 'none' },
    passes: [
      { kind: 'professional-visit', from: '2025-01-01', to: '2026-12-31' },
      { kind: 'employment', from: '2027-01-01', to: '2031-12-31' },
    ],
  };
  for (const assessed of [pathway(was, 'pr-was'), read(was, 'pr-was')]) {
    expect([assessed.timeStatus, assessed.timeEarliestDate]).toEqual([
      'FUTURE',
      '2032-01-01',
    ]);
    expect(assessed.assumptions).toHaveLength(1);
    const held = check(assessed, 'my.pr.qualifying-pass').explanation;
    expect(held).toContain('2030-01-01');
    // The professional visit pass is the one valid on the application date
    // (review131-2).
    expect(held).toContain('当前不间断持有自 2025-01-01 起');
    expect(held).not.toContain('申请日没有这类有效准证');
  }
  // #2: the spouse pass ends before the marriage years are complete.
  const spouse: MalaysiaDraft = {
    ...wifeDraft(['pr-wife', 'pass-spouse']),
    simulationDate: '2026-11-28',
    family: { ...wifeDraft().family, marriedOn: '2025-01-01' },
    passes: [{ kind: 'ltsvp-spouse', from: '2025-02-01', to: '2027-06-30' }],
  };
  for (const [pr, pass] of [
    [pathway(spouse, 'pr-wife'), pathway(spouse, 'pass-spouse')],
    [read(spouse, 'pr-wife'), read(spouse, 'pass-spouse')],
  ]) {
    expect([pr.timeStatus, pr.timeEarliestDate]).toEqual([
      'FUTURE',
      '2028-01-01',
    ]);
    const link = check(pass, 'my.pass.pr-link').explanation;
    expect(link).toContain('2028-01-01');
    expect(link).toContain('续签');
  }
});

storedReadbackCases(my, () => naturalisationDraft(), {
  'the trips list is an object': (draft) => {
    draft.trips = {};
  },
  'a target is unknown': (draft) => {
    draft.targets = ['cit-naturalisation', 'x'];
  },
});

// ---------- Act A1752 column (task 153) ----------

const AMENDMENT = 'my.constitution-amendment-2025';

// A permanent resident since childhood, aged 19 on the simulation date and
// a citizen's child: 18 or over under the amended Article 19(1), under 21
// under the unamended text.
function youngDraft(
  targets: MyTarget[] = ['cit-naturalisation', 'cit-child'],
): MalaysiaDraft {
  const draft = naturalisationDraft(targets);
  return {
    ...draft,
    dateOfBirth: '2007-06-01',
    family: { tie: 'child-of-citizen' },
    citizenship: { ...draft.citizenship, permanentResidentSince: '2014-01-01' },
  };
}
const column = (draft: MalaysiaDraft, id: string, locale: 'zh-CN' | 'en') =>
  my.run(draft, locale).columns.find((item) => item.id === id)!;
const shapeOf = (pathways: CountryPathway[]) =>
  pathways.map((assessed) => [
    assessed.id,
    assessed.status,
    assessed.timeStatus,
    assessed.timeEarliestDate,
    assessed.checks.map((item) => [item.id, item.status]),
  ]);

test.each(['zh-CN', 'en'] as const)(
  'the result shows the current rules and the Act A1752 column, each with its own gaps and dates (%s)',
  (locale) => {
    const draft = youngDraft();
    const result = my.run(draft, locale);
    expect(result.columns.map((item) => item.id)).toEqual([
      malaysiaFull2026_11.ruleSetId,
      AMENDMENT,
    ]);
    expect(result.policyAsOf).toBe(malaysiaA1752.asOf);
    // Regression: the current rules column is the engine's own, unchanged.
    expect(shapeOf(result.columns[0].pathways)).toEqual(
      shapeOf(
        evaluateMalaysiaFull(malaysiaRequest(draft, locale)).columns[0]
          .pathways,
      ),
    );
    expect(result.columns[0].title).toBe(t('my.policy.title', locale));
    const [now, after] = result.columns.map((item) =>
      item.pathways.find(
        (assessed) => assessed.id === 'my.cit.naturalisation',
      )!,
    );
    expect(now.status).toBe('NOT_MET');
    expect(gapRules(now).map((rule) => rule.id)).toContain('my.cit.age');
    expect(now.timeEarliestDate).toBe('2028-06-01');
    expect(check(now, 'my.cit.constitution-amendment')).toBeDefined();
    expect(after.status).toBe('UNKNOWN');
    expect(check(after, 'my.cit.age').status).toBe('UNKNOWN');
    expect(check(after, 'my.cit.age').pendingDetails).toEqual(['PD-510']);
    expect(after.timeStatus).toBe('UNKNOWN');
    expect(gapRules(after).map((rule) => rule.id)).toContain('my.cit.age');

    const page = readPageResult(my, locale, draft);
    const html = render(
      <ResultView country={my} result={page.result!} draft={page.draft} />,
      locale,
    );
    for (const text of [
      t('my.policy.title', locale),
      t('my.policy.amendmentTitle', locale),
      t('policy.CURRENT_LAW', locale),
      t('policy.ANNOUNCED_NOT_IN_FORCE', locale),
      t('my.result.amendmentNotice', locale),
      'PD-510',
    ])
      expect(html, text).toContain(text);
    expect(html).toContain(`id="${AMENDMENT}-heading"`);
    expect(html).toContain(
      t('country.status.FUTURE', locale).replace('{date}', '2028-06-01'),
    );
  },
);

test('routes the amendment leaves alone are the same in both columns', () => {
  for (const draft of [wifeDraft([...MY_TARGETS]), naturalisationDraft()]) {
    const [now, after] = my.run(draft, 'en').columns;
    now.pathways.forEach((assessed, i) => {
      if (!assessed.id.startsWith('my.cit.'))
        expect(after.pathways[i], assessed.id).toEqual(assessed);
    });
  }
});

test('renewing a Student Pass in the comparison gives RP-T no date', () => {
  const draft: MalaysiaDraft = {
    ...my.createDraft(),
    simulationDate: '2026-11-24',
    targets: ['pass-rpt'],
    passes: [
      { kind: 'employment', from: '2024-01-01', to: '2026-12-31' },
      { kind: 'student', from: '2027-01-01', to: '2027-12-31' },
    ],
  };
  const comparison = my.whatif.apply(
    draft,
    { ...my.whatif.initial(draft), simulationDate: '2028-01-01' },
    [{ to: '2027-12-31', until: '2029-12-31' }],
  );
  expect(comparison.passes?.at(-1)).toMatchObject({
    kind: 'student',
    from: '2028-01-01',
    to: '2029-01-01',
  });
  const rpt = pathway(comparison, 'pass-rpt', 'en');
  expect(rpt.timeStatus).toBe('NOT_MET');
  expect(rpt.timeEarliestDate).toBeUndefined();
  expect(check(rpt, 'my.pass.ep-validity').explanation).toContain(
    'Student Pass',
  );
});

test('the comparison recalculates both columns', () => {
  const { whatif } = my;
  const base = youngDraft(['cit-naturalisation']);
  const draft = {
    ...base,
    citizenship: { ...base.citizenship, pendingNaturalisation: false },
  };
  // At 21 both readings meet the age.
  const knobs = { ...whatif.initial(draft), simulationDate: '2028-07-01' };
  const changed = whatif.apply(draft, knobs);
  expect(whatif.validate(changed, knobs)).toEqual({});
  const age = (result: MalaysiaDraft, id: string) =>
    check(column(result, id, 'zh-CN').pathways[0], 'my.cit.age').status;
  expect([
    age(draft, malaysiaFull2026_11.ruleSetId),
    age(changed, malaysiaFull2026_11.ruleSetId),
  ]).toEqual(['NOT_MET', 'MET']);
  expect([age(draft, AMENDMENT), age(changed, AMENDMENT)]).toEqual([
    'UNKNOWN',
    'MET',
  ]);
  const diff = diffPathways(
    column(draft, AMENDMENT, 'zh-CN').pathways[0],
    column(changed, AMENDMENT, 'zh-CN').pathways[0],
    whatif.compared,
  );
  expect(diff.becameMet.map((item) => item.id)).toContain('my.cit.age');
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<WhatIfView country={my} draft={draft} />, locale);
    expect(html).toContain(t('my.policy.title', locale));
    expect(html).toContain(t('my.policy.amendmentTitle', locale));
    expect(html).toContain(t('policy.ANNOUNCED_NOT_IN_FORCE', locale));
    expect(html).toContain(t('my.result.amendmentNotice', locale));
  }
});

test('each pending application question shows for its own route only and is shared only then', () => {
  const at = (draft: MalaysiaDraft, title: string) => ({
    ...draft,
    step: malaysiaSteps.findIndex((item) => item.title === title),
  });
  const questions = {
    'cit-naturalisation': 'pendingNaturalisation',
    'cit-wife': 'pendingWife',
    'cit-child': 'pendingChild',
  } as const;
  for (const [target, name] of Object.entries(questions)) {
    const html = step(at(youngDraft([target as MyTarget]), 'my.form.step5'));
    for (const other of Object.values(questions))
      expect(html.includes(`id="my-citizenship-${other}"`), other).toBe(
        other === name,
      );
    // The filing date is asked only once the application is pending.
    expect(html).not.toContain(`id="my-citizenship-${name}On"`);
    const draft = youngDraft([target as MyTarget]);
    expect(
      step(
        at(
          { ...draft, citizenship: { ...draft.citizenship, [name]: true } },
          'my.form.step5',
        ),
      ),
    ).toContain(`id="my-citizenship-${name}On"`);
  }
  expect(
    malaysiaStepList(wifeDraft(['pr-wife'])).map((item) => item.title),
  ).not.toContain('my.form.step5');
});

// review153-1 #4: answers no column reads are neither asked nor shared.
test('a share carries only the pending answers and Malay rating some column reads', () => {
  const envelope = (draft: MalaysiaDraft) =>
    JSON.parse(
      Buffer.from(encodeDraft(my, draft), 'base64url').toString('utf8'),
    ).draft as MalaysiaDraft;
  const at = (draft: MalaysiaDraft, title: string) => ({
    ...draft,
    step: malaysiaSteps.findIndex((item) => item.title === title),
  });
  // Registration as a wife, already pending: neither column checks Malay.
  const base = youngDraft(['cit-wife']);
  const wife: MalaysiaDraft = {
    ...base,
    family: {
      tie: 'wife-of-citizen',
      marriageRegistration: 'malaysia',
      separated: false,
      divorced: false,
    },
    language: { malay: 'good' },
    citizenship: {
      ...base.citizenship,
      pendingWife: true,
      pendingWifeOn: '2026-01-01',
    },
  };
  expect(envelope(wife).language).toEqual({});
  expect(
    my.run(wife, 'zh-CN').columns[1].pathways[0].checks.map((c) => c.id),
  ).not.toContain('my.cit.malay-language');
  expect(malaysiaStepList(wife).map((item) => item.title)).toContain(
    'my.form.step3',
  );
  expect(step(at(wife, 'my.form.step3'))).not.toContain(
    'id="my-language-malay"',
  );
  // Not pending: the amendment column checks Malay, so it is asked.
  const open: MalaysiaDraft = {
    ...wife,
    citizenship: { ...wife.citizenship, pendingWife: false },
  };
  expect(envelope(open).language).toEqual({ malay: 'good' });
  expect(step(at(open, 'my.form.step3'))).toContain('id="my-language-malay"');
  // A child's registration: other routes' pending answers stay out.
  const child: MalaysiaDraft = {
    ...youngDraft(['cit-child']),
    citizenship: {
      ...youngDraft(['cit-child']).citizenship,
      pendingChild: false,
      pendingNaturalisation: true,
      pendingNaturalisationOn: '2026-01-01',
      pendingWife: false,
    },
  };
  const shared = envelope(child).citizenship;
  expect(shared.pendingChild).toBe(false);
  for (const name of [
    'pendingNaturalisation',
    'pendingNaturalisationOn',
    'pendingWife',
  ] as const)
    expect(shared[name], name).toBeUndefined();
});

// review153-1 #1: the comparison does not re-date a pending application.
test('a registration filed at 19 stays met in the comparison at 21', () => {
  const { whatif } = my;
  const base = youngDraft(['cit-child']);
  const draft: MalaysiaDraft = {
    ...base,
    citizenship: {
      ...base.citizenship,
      pendingChild: true,
      pendingChildOn: '2026-11-25',
    },
  };
  const knobs = { ...whatif.initial(draft), simulationDate: '2028-07-01' };
  const changed = whatif.apply(draft, knobs);
  expect(whatif.validate(changed, knobs)).toEqual({});
  const [now, after] = my
    .run(changed, 'zh-CN')
    .columns.map((item) => item.pathways[0]);
  expect(check(now, 'my.cit.age').status).toBe('NOT_MET');
  expect(check(after, 'my.cit.age').status).toBe('MET');
  expect(after.status).not.toBe('NOT_MET');
  // Without the filing date, the age on it is open.
  const unfiled: MalaysiaDraft = {
    ...draft,
    citizenship: { ...draft.citizenship, pendingChildOn: undefined },
  };
  expect(
    check(
      my.run({ ...unfiled, simulationDate: changed.simulationDate }, 'zh-CN')
        .columns[1].pathways[0],
      'my.cit.age',
    ).status,
  ).toBe('UNKNOWN');
});

test.each(['zh-CN', 'en'] as const)(
  'the questionnaire, stored draft, share and comparison apply the same filing boundary (%s)',
  (locale) => {
    const base = wifeDraft(['cit-wife']);
    const filedOn = '2026-12-01';
    const draft: MalaysiaDraft = {
      ...base,
      simulationDate: filedOn,
      trips: [],
      citizenship: { pendingWife: true, pendingWifeOn: filedOn },
    };
    const at = (title: string) => ({
      ...draft,
      step: malaysiaSteps.findIndex((item) => item.title === title),
    });
    expect(my.validateStep(at('my.form.step5'))).toEqual({});
    expect(step(at('my.form.step3'))).toContain('id="my-language-malay"');
    const shared = readPageResult(my, locale, encodeDraft(my, draft));
    expect(shared.correction).toBeUndefined();
    expect(shared.draft?.citizenship.pendingWifeOn).toBe(filedOn);
    expect(shared.draft?.language.malay).toBe(base.language.malay);
    const stored = readStoredDraft(my, JSON.parse(JSON.stringify(draft)));
    expect(stored?.completed).toBe(true);
    expect(readPageResult(my, locale, stored).result).toEqual(shared.result);
    const unchangedCurrent = (input: MalaysiaDraft) =>
      my.run(
        { ...input, citizenship: { ...input.citizenship, pendingWife: false } },
        locale,
      ).columns[0];
    expect(shared.result!.columns[0]).toEqual(unchangedCurrent(draft));
    const amend = shared.result!.columns[1].pathways[0];
    expect(check(amend, 'my.cit.malay-language').status).toBe('UNKNOWN');
    const reason =
      locale === 'en' ? 'on or after the simulation date' : '模拟日当天或之后';
    expect(check(amend, 'my.cit.amendment-saving').explanation).toContain(
      reason,
    );
    expect(
      render(<WhatIfView country={my} draft={shared.draft!} />, locale),
    ).toContain(reason);

    const { whatif } = my;
    const compare = (input: MalaysiaDraft, simulationDate: string) => {
      const knobs = { ...whatif.initial(input), simulationDate };
      const changed = whatif.apply(input, knobs);
      expect(whatif.validate(changed, knobs)).toEqual({});
      expect(my.run(changed, locale).columns[0]).toEqual(
        unchangedCurrent(changed),
      );
      return changed;
    };
    const beforeFiling = compare(shared.draft!, '2026-11-30');
    expect(beforeFiling.citizenship.pendingWifeOn).toBe(filedOn);
    expect(
      check(
        column(beforeFiling, AMENDMENT, locale).pathways[0],
        'my.cit.malay-language',
      ).status,
    ).toBe('UNKNOWN');
    expect(readPageResult(my, locale, beforeFiling).result).toEqual(
      readPageResult(my, locale, encodeDraft(my, beforeFiling)).result,
    );
    const afterFiling = compare(shared.draft!, '2026-12-02');
    expect(
      check(
        column(afterFiling, AMENDMENT, locale).pathways[0],
        'my.cit.malay-language',
      ),
    ).toBeUndefined();
  },
);

test.each(['zh-CN', 'en'] as const)(
  'a new child registration one week before age 18 leaves the prior oath open (%s)',
  (locale) => {
    const base = youngDraft(['cit-child']);
    const draft: MalaysiaDraft = {
      ...base,
      simulationDate: '2026-12-01',
      dateOfBirth: '2008-12-08',
      citizenship: { pendingChild: false, renounceOtherNationality: 'no' },
    };
    const shared = readPageResult(my, locale, encodeDraft(my, draft));
    expect(shared.correction).toBeUndefined();
    const [current, amendment] = shared.result!.columns;
    expect(current).toEqual(
      my.run(
        {
          ...draft,
          citizenship: { renounceOtherNationality: 'no' },
        },
        locale,
      ).columns[0],
    );
    const assessed = amendment.pathways[0];
    expect(check(assessed, 'my.cit.age').status).toBe('MET');
    const oath = check(assessed, 'my.cit.renunciation-oath');
    expect(oath).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-416'],
    });
    const html = render(
      <ResultView country={my} result={shared.result!} draft={shared.draft} />,
      locale,
    );
    expect(html).toContain(oath.title);
    expect(html).toContain('PD-416');
    const knobs = my.whatif.initial(shared.draft!);
    const comparison = my.whatif.apply(shared.draft!, knobs);
    expect(my.whatif.validate(comparison, knobs)).toEqual({});
    expect(my.run(comparison, locale).columns).toEqual([current, amendment]);
  },
);

test('old drafts and links without the new answers keep the current column and leave the new condition open', () => {
  const old = youngDraft();
  expect(old.citizenship.pendingNaturalisation).toBeUndefined();
  const shared = readPageResult(my, 'zh-CN', encodeDraft(my, old));
  expect(shared.correction).toBeUndefined();
  const result = shared.result!;
  // The current column does not read the answers at all.
  const pending: MalaysiaDraft = {
    ...old,
    citizenship: {
      ...old.citizenship,
      pendingNaturalisation: true,
      pendingNaturalisationOn: '2026-11-24',
    },
  };
  expect(shapeOf(result.columns[0].pathways)).toEqual(
    shapeOf(my.run(pending, 'zh-CN').columns[0].pathways),
  );
  const saving = check(
    result.columns[1].pathways[0],
    'my.cit.amendment-saving',
  );
  expect(saving.explanation).toContain('未填是否已有该路径的在审申请');
  expect(check(result.columns[1].pathways[0], 'my.cit.age').status).toBe(
    'UNKNOWN',
  );
  // Answered "pending", s.12(2) keeps the unamended text.
  const decided = my.run(pending, 'zh-CN').columns[1].pathways[0];
  expect(check(decided, 'my.cit.age').status).toBe('NOT_MET');
  expect(decided.status).toBe(result.columns[0].pathways[0].status);
});

test('a child registration link made on origin/main at age 21 leaves the A1752 age and timing open', () => {
  // Encoded by origin/main (b99862cd) with a completed child registration
  // draft for someone born on 2007-06-01, assessed on 2028-07-01.
  const legacy =
    'eyJjb3VudHJ5IjoibXkiLCJ2IjoxLCJkcmFmdCI6eyJ2ZXJzaW9uIjoxLCJzdGVwIjowLCJjb21wbGV0ZWQiOnRydWUs' +
    'InNpbXVsYXRpb25EYXRlIjoiMjAyOC0wNy0wMSIsInRhcmdldHMiOlsiY2l0LWNoaWxkIl0sImZhbWlseSI6eyJ0aWUiOiJjaGls' +
    'ZC1vZi1jaXRpemVuIn0sImV2aWRlbmNlIjp7fSwibGFuZ3VhZ2UiOnt9LCJ3YXMiOnt9LCJyZXAiOnt9LCJjaXRpemVuc2hpcCI6' +
    'eyJyZW5vdW5jZU90aGVyTmF0aW9uYWxpdHkiOiJ5ZXMifSwibW0yaCI6e30sIndvcmsiOnt9LCJycHQiOnt9LCJkZVJhbnRhdSI6' +
    'e30sImRhdGVPZkJpcnRoIjoiMjAwNy0wNi0wMSJ9fQ';
  const shared = readPageResult(my, 'en', legacy);
  expect(shared.correction).toBeUndefined();
  const draft = shared.draft!;
  expect(draft.citizenship.pendingChild).toBeUndefined();
  const [now, after] = shared.result!.columns.map((item) => item.pathways[0]);
  const outcome = (p: CountryPathway) => [
    p.status,
    check(p, 'my.cit.age').status,
    p.timeStatus,
    p.timeEarliestDate,
  ];
  expect(outcome(now)).toEqual(['NOT_MET', 'NOT_MET', 'NOT_MET', undefined]);
  expect(outcome(after)).toEqual(['UNKNOWN', 'UNKNOWN', 'UNKNOWN', undefined]);
  expect(check(after, 'my.cit.age').explanation).toContain('s.12(2)');
  for (const [answer, expected] of [
    [true, ['UNKNOWN', 'MET', 'MET', '2026-11-25']],
    [false, ['NOT_MET', 'NOT_MET', 'NOT_MET', undefined]],
  ] as const) {
    const answered = {
      ...draft,
      citizenship: {
        ...draft.citizenship,
        pendingChild: answer,
        ...(answer && { pendingChildOn: '2026-11-25' }),
      },
    };
    const [currentColumn, amendmentColumn] = my.run(answered, 'en').columns;
    expect(currentColumn).toEqual(shared.result!.columns[0]);
    expect(outcome(amendmentColumn.pathways[0])).toEqual(expected);
  }
});

test.each(['zh-CN', 'en'] as const)(
  'a legacy naturalisation link at age 17 fails the age under all three readings (%s)',
  (locale) => {
    // Encoded by the origin/main (372df7be) share encoder, with no pending answer.
    const legacy =
      'eyJjb3VudHJ5IjoibXkiLCJ2IjoxLCJkcmFmdCI6eyJ2ZXJzaW9uIjoxLCJzdGVwIjowLCJjb21wbGV0ZWQiOnRydWUsInNp' +
      'bXVsYXRpb25EYXRlIjoiMjAyNi0xMi0wMSIsInRhcmdldHMiOlsiY2l0LW5hdHVyYWxpc2F0aW9uIl0sImZhbWlseSI6e30s' +
      'ImV2aWRlbmNlIjp7fSwibGFuZ3VhZ2UiOnt9LCJ3YXMiOnt9LCJyZXAiOnt9LCJjaXRpemVuc2hpcCI6eyJyZW5vdW5jZU90' +
      'aGVyTmF0aW9uYWxpdHkiOiJ5ZXMifSwibW0yaCI6e30sIndvcmsiOnt9LCJycHQiOnt9LCJkZVJhbnRhdSI6e30sImRhdGVP' +
      'ZkJpcnRoIjoiMjAwOS0wNi0wMSIsInBhc3NlcyI6W10sInRyaXBzIjpbXX19';
    const shared = readPageResult(my, locale, legacy);
    expect(shared.correction).toBeUndefined();
    const draft = shared.draft!;
    expect(draft.citizenship.pendingNaturalisation).toBeUndefined();
    const [currentColumn, amendmentColumn] = shared.result!.columns;
    const assertAgeAndPath = (p: CountryPathway) => {
      expect(check(p, 'my.cit.age').status).toBe('NOT_MET');
      expect(p.status).toBe('NOT_MET');
    };
    assertAgeAndPath(amendmentColumn.pathways[0]);
    for (const answer of [false, true]) {
      const [current, amendment] = my.run(
        {
          ...draft,
          citizenship: {
            ...draft.citizenship,
            pendingNaturalisation: answer,
            ...(answer && { pendingNaturalisationOn: '2026-05-01' }),
          },
        },
        locale,
      ).columns;
      expect(current).toEqual(currentColumn);
      assertAgeAndPath(amendment.pathways[0]);
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'a pending wife registration shows the original shortfall in results and comparison (%s)',
  (locale) => {
    const draft = {
      ...wifeDraft(['cit-wife']),
      simulationDate: '2026-12-01',
      passes: [],
      trips: [],
      citizenship: {
        prHeld: true,
        permanentResidentSince: '2024-01-01',
        pendingWife: true,
        pendingWifeOn: '2025-03-01',
      },
    } satisfies MalaysiaDraft;
    const result = my.run(draft, locale);
    const [current, after] = result.columns.map((c) => c.pathways[0]);
    expect(check(current, 'my.cit.residence').status).toBe('MET');
    expect(check(after, 'my.cit.residence').status).toBe('NOT_MET');
    expect(after.timeStatus).toBe('NOT_MET');
    expect(after.timeEarliestDate).toBeUndefined();
    for (const html of [
      render(<ResultView country={my} result={result} draft={draft} />, locale),
      render(<WhatIfView country={my} draft={draft} />, locale),
    ]) {
      expect(html).toContain('2025-03-01');
      expect(html).not.toContain('2026-01-01');
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the wife registration question presents the Malay rating as a simulator input (%s)',
  (locale) => {
    const base = wifeDraft(['cit-wife']);
    const draft = {
      ...base,
      step: malaysiaSteps.findIndex((item) => item.title === 'my.form.step3'),
      citizenship: { ...base.citizenship, pendingWife: false },
    };
    const html = render(
      MalaysiaSimulatePage().props.children({
        draft,
        errors: {},
        update: () => {},
      }),
      locale,
    );
    expect(html).toContain('id="my-language-malay"');
    expect(html).toContain(
      locale === 'en' ? 'for this simulator' : '供本模拟器记录',
    );
    expect(html).toContain(
      locale === 'en'
        ? 'official assessment method has not been published'
        : '官方评估方式尚未公布',
    );
    expect(html).not.toContain(t('my.hint.selfRating', locale));
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the notice limits the change to the routes assessed and states one commencement date (%s)',
  (locale) => {
    const notice = t('my.result.amendmentNotice', locale);
    expect(notice).toContain(
      locale === 'en'
        ? 'Among the routes this tool assesses'
        : '在本工具评估的路径中',
    );
    expect(notice).toContain(locale === 'en' ? 'same day' : '同日生效');
    expect(t('my.result.notice', locale)).toContain(
      locale === 'en'
        ? 'the second column uses the original filing date'
        : '第二栏对适用 s.12(2) 的在审申请以原递交日核对申请日条件',
    );
    for (const key of [
      'my.policy.change.amendment.summary',
      'my.policy.change.amendmentColumn.summary',
    ] as const)
      expect(t(key, locale)).toContain(
        locale === 'en' ? 'still pending when' : '生效时仍在审理',
      );
  },
);

storedReadbackCases(my, () => youngDraft(), {
  'a pending answer is not a yes or no': (draft) => {
    (draft.citizenship as Record<string, unknown>).pendingNaturalisation =
      'maybe';
  },
});

test.each(['zh-CN', 'en'] as const)(
  'the policy page has a card, parameters, rules and a change for the Act A1752 rule set (%s)',
  (locale) => {
    const [current, amendment] = my.policy.ruleSets;
    expect(my.policy.displayedRuleSets).toEqual(my.policy.ruleSets);
    expect(amendment).toMatchObject({
      id: AMENDMENT,
      kind: 'ANNOUNCED',
      status: 'ANNOUNCED_NOT_IN_FORCE',
    });
    expect(amendment.effectiveFrom).toBeUndefined();
    expect(current.status).toBe('CURRENT_LAW');
    expect(my.policy.parameters[AMENDMENT].asOf).toBe(malaysiaA1752.asOf);
    // Each rule set shows its own values.
    const minAge = (id: string) =>
      (
        my.policy.displayParameter!('naturalisation', locale, id) as Record<
          string,
          string | number
        >
      )[t('my.param.minAge', locale)];
    expect([minAge(current.id), minAge(AMENDMENT)]).toEqual([21, 18]);
    const html = render(<MalaysiaPolicyPage />, locale);
    expect(html).toContain(`data-rule-set="${AMENDMENT}"`);
    expect(html).toContain(t('my.policy.amendmentTitle', locale));
    expect(html).toContain(t('policy.ANNOUNCED_NOT_IN_FORCE', locale));
    expect(html).toContain(
      t('my.policy.change.amendmentColumn', locale).replaceAll('"', '&quot;'),
    );
    // The day the results page gained this column, not the source check date.
    expect(html).toContain('data-policy-change="2026-11-29"');
    for (const id of ['SRC-501', 'SRC-502'])
      expect(html).toContain(`data-source="${id}"`);
    expect(my.policy.rules[AMENDMENT].map((rule) => rule.id)).toEqual(
      expect.arrayContaining([
        'my.cit.amendment-saving',
        'my.cit.malay-language',
      ]),
    );
  },
);

test.each([
  ['zh-CN', '结婚后', '以登记取得公民身份之日起'],
  [
    'en',
    'after the marriage',
    'from the date citizenship was acquired by registration',
  ],
] as const)(
  'the policy tables distinguish the starting dates of the deprivation period (%s)',
  (locale, oldText, amendedText) => {
    const [current, amendment] = my.policy.ruleSets;
    for (const [id, text] of [
      [current.id, oldText],
      [amendment.id, amendedText],
    ]) {
      const shown = my.policy.displayParameter!(
        'wifeRegistration',
        locale,
        id,
      ) as Record<string, number>;
      const label = Object.keys(shown).find((key) => key.includes(text));
      expect(label).toBeDefined();
      expect(shown[label!]).toBe(
        malaysiaFull2026_11.values.wifeRegistration.value.dissolutionYears,
      );
    }
    const html = render(<MalaysiaPolicyPage />, locale);
    expect(html).toContain(oldText);
    expect(html).toContain(amendedText);
  },
);

test('the policy page lists exactly the sources and pending details the Act A1752 column cites', () => {
  const answers = [
    {},
    { pendingNaturalisation: false, pendingWife: false, pendingChild: false },
    { pendingNaturalisation: true, pendingNaturalisationOn: '2025-01-01' },
    { pendingNaturalisation: true },
    { pendingWife: true, pendingWifeOn: '2025-01-01' },
    { pendingChild: true, pendingChildOn: '2025-01-01' },
    { pendingChild: true },
  ];
  const cited = new Map<string, Set<string>>();
  // The boundaries random dates rarely reach, as for the current column.
  const boundaries: MyFullRequest[] = [
    { simulationDate: '2026-05-01', dateOfBirth: '2008-05-01' },
    {
      simulationDate: '2026-11-24',
      family: { tie: 'none' },
      passes: [
        { kind: 'employment', from: '2021-09-01', to: '2023-11-30' },
        { kind: 'employment', from: '2024-05-01', to: '2027-12-31' },
      ],
    },
  ];
  [...boundaries, ...randomRequests(3000, 153)].forEach((request, i) => {
    const assessed = evaluateMalaysiaAmendment({
      ...request,
      citizenship: { ...request.citizenship, ...answers[i % answers.length] },
    });
    for (const pathway of assessed.pathways)
      for (const item of pathway.checks) {
        const entry = cited.get(item.id) ?? new Set();
        cited.set(item.id, entry);
        for (const source of item.sources)
          entry.add(`${source.srcId} ${source.locator}`);
        for (const pd of item.pendingDetails ?? []) entry.add(pd);
      }
  });
  const listed = new Map(
    my.policy.rules[AMENDMENT].map((rule) => [
      rule.id,
      [
        ...rule.sources.map((source) => `${source.srcId} ${source.locator}`),
        ...rule.pendingDetails,
      ].sort(),
    ]),
  );
  expect(listed).toEqual(
    new Map([...cited].map(([id, entry]) => [id, [...entry].sort()])),
  );
}, 30_000);
