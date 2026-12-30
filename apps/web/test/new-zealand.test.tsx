import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import {
  nzResidentParameters,
  nzSkilledParameters,
} from '@uk-immigration/policy-data';
import { afterEach, expect, test, vi } from 'vitest';
import { storedReadbackCases } from './readback-cases';
import NewZealandPage from '../app/new-zealand/page';
import NewZealandPolicyPage from '../app/new-zealand/policy/page';
import NewZealandSimulatePage from '../app/new-zealand/simulate/page';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import sitemap from '../app/sitemap';
import { ResultView } from '../components/result-view';
import { SiteShell } from '../components/site-shell';
import { WhatIfView } from '../components/whatif-lab';
import site from '../app/site.module.css';
import { t, type TranslationKey } from '../i18n';
import { nzFormZh } from '../i18n/countries/new-zealand-form';
import { LocaleContext } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import { japanModule } from '../lib/japan-module';
import {
  activeNzAnswers,
  nzStepDefinitions,
  nzSteps,
  type NzDraft,
} from '../lib/new-zealand-draft';
import type { NzField } from '../lib/new-zealand-fields';
import { newZealandModule as nz } from '../lib/new-zealand-module';
import { readPageResult } from '../lib/page-result';
import { progressChecks } from '../lib/progress';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage, readScenarios } from '../lib/storage';
import { ukModule } from '../lib/uk-module';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const render = (node: ReactNode, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );

const citizenship = {
  fullCapacity: true,
  character: 'clear',
  foreignPoliceEvidence: 'not-requested',
  understandsResponsibilities: true,
  english: 'evidenced',
  residenceIntent: 'nz-or-realm',
  identityDocumentsAndWitness: true,
  oath: 'willing',
  presenceException: 'none',
  feeCategory: 'standard',
} as const;

// The questionnaire filled in by the e2e test: a 166-day trip this year.
function citizenshipDraft(): NzDraft {
  return {
    version: 1,
    step: 0,
    completed: true,
    simulationDate: '2026-11-23',
    goals: ['citizenship'],
    answers: {
      dateOfBirth: '1990-01-01',
      firstArrival: '2019-01-01',
      residentVisa: { granted: '2020-01-01', category: 'general' },
      permanentResidentVisa: '2022-02-01',
      trips: [{ departed: '2026-05-01', returned: '2026-10-15' }],
      resident: { travel: { currentlyInNz: true }, citizenship },
      common: { requiredFeePaid: true },
    },
  };
}

// A resident since 2020 with no trips, assessed for the PRV and the SMC.
function residentDraft(granted = '2020-01-01'): NzDraft {
  return {
    ...citizenshipDraft(),
    goals: ['prv', 'citizenship', 'smc'],
    answers: {
      dateOfBirth: '1990-01-01',
      firstArrival: granted,
      residentVisa: { granted, category: 'general' },
      trips: [],
      resident: {
        travel: { currentlyInNz: true, restrictedEntry: false },
        prv: {
          australianPrvBasis: 'other',
          role: 'principal',
          conditions: 'none',
          deportationLiability: 'none',
          furtherPoliceEvidence: 'not-requested',
          otherCommitments: [],
        },
        citizenship,
      },
      common: {
        requiredFeePaid: true,
        identityDocuments: true,
        character: 'clear',
        dependants: [],
        residenceFiling: {
          currentVisa: 'other-eligible-temporary-or-resident',
          statutoryBar: 'none',
          atImmigrationControlArea: false,
          hasOmittedRelationshipVisaDependant: false,
        },
      },
    },
  };
}

const pathways = (draft: NzDraft, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  nz.run(draft, locale).columns[0].pathways;

test.each(['zh-CN', 'en'] as const)(
  'the New Zealand home links to the questionnaire and sources in %s',
  (locale) => {
    const html = render(<NewZealandPage />, locale);
    expect(html).toContain('href="/new-zealand/simulate"');
    expect(html).toContain('href="/new-zealand/policy"');
    expect(html).toContain(t('nz.title', locale));
  },
);

test('all five New Zealand pages are in the offline list and sitemap', async () => {
  const offline = await offlinePages().json();
  const paths = sitemap().map(({ url }) => new URL(url).pathname);
  for (const sub of ['', '/simulate', '/result', '/whatif', '/policy']) {
    expect(offline).toContain('/new-zealand' + sub);
    expect(paths).toContain('/new-zealand' + sub);
  }
});

test('every question, option and hint has its text', () => {
  const keys = new Set(Object.keys(nzFormZh));
  const missing: string[] = [];
  const walk = (fields: NzField[]) => {
    for (const field of fields) {
      if (!keys.has(`nz.f.${field.label}`)) missing.push(field.label);
      if (field.type === 'choice' || field.type === 'multi')
        for (const option of field.options) {
          const key = `nz.o.${field.set ? field.set + '.' : ''}${option}`;
          if (!keys.has(key)) missing.push(key);
        }
      if (field.type === 'date-or' || field.type === 'number-or')
        if (!keys.has(`nz.form.alternative.${field.label}`))
          missing.push(field.label);
      if (field.type === 'group' || field.type === 'list') walk(field.fields);
    }
  };
  for (const { key, sections } of nzStepDefinitions) {
    if (!keys.has(`nz.step.${key}`)) missing.push(key);
    for (const { fields } of sections) walk(fields);
  }
  expect(missing).toEqual([]);
});

test('drafts round-trip in the New Zealand envelope and malformed drafts are rejected', () => {
  const draft = citizenshipDraft();
  const encoded = encodeDraft(nz, draft);
  expect(decodeDraft(nz, encoded)).toEqual(draft);
  expect(decodeDraft(japanModule, encoded)).toBeUndefined();
  expect(decodeDraft(ukModule, encoded)).toBeUndefined();
  expect(
    decodeDraft(nz, encodeDraft(ukModule, ukModule.createDraft())),
  ).toBeUndefined();
  const fresh = nz.createDraft();
  expect(nz.decodeDraft(fresh)).toEqual(fresh);
  const answers = draft.answers;
  for (const bad of [
    null,
    { ...draft, version: 2 },
    { ...draft, step: nzStepDefinitions.length },
    { ...draft, goals: ['made-up'] },
    { ...draft, answers: { ...answers, trips: 'none' } },
    { ...draft, answers: { ...answers, trips: [null] } },
    { ...draft, answers: { ...answers, nonPrincipal: 'yes' } },
    {
      ...draft,
      answers: {
        ...answers,
        residentVisa: { granted: '2020-01-01', category: 'x' },
      },
    },
    // A finished draft must answer every required question it shows.
    { ...draft, answers: { ...answers, trips: [{ returned: '2026-05-01' }] } },
    { ...draft, goals: [] },
  ])
    expect(nz.decodeDraft(bad)).toBeUndefined();
  // Unknown keys and answers to hidden union members are dropped.
  const decoded = nz.decodeDraft({
    ...draft,
    extra: true,
    answers: {
      ...answers,
      extra: 1,
      common: { english: { method: 'none', score: 7 } },
    },
  });
  expect(decoded).not.toHaveProperty('extra');
  expect(decoded?.answers).not.toHaveProperty('extra');
  expect(decoded?.answers.common?.english).toEqual({ method: 'none' });
});

test('steps follow the chosen pathways and validate required answers', () => {
  const fresh = nz.createDraft();
  // Health and family questions appear once a visa pathway is chosen.
  expect(nzSteps(fresh).map(({ title }) => title)).toEqual([
    'nz.step.basics',
    'nz.step.filing',
  ]);
  expect(nz.validateStep(fresh)).toEqual({ 'nz-goals': 'nz.form.goalError' });
  expect(nz.validateStep({ ...fresh, simulationDate: '2026-02-30' })).toEqual({
    'nz-simulationDate': 'nz.error.date',
    'nz-goals': 'nz.form.goalError',
  });
  expect(
    nzSteps({ goals: ['smc'] }).map(({ title }) => title.slice(8)),
  ).toEqual(['basics', 'job', 'smc', 'filing', 'health', 'english', 'family']);

  const draft = citizenshipDraft();
  const step = (key: string) =>
    nzStepDefinitions.findIndex((item) => item.key === key);
  const history = (answers: Partial<NzDraft['answers']>) =>
    nz.validateStep({
      ...draft,
      step: step('history'),
      answers: { ...draft.answers, ...answers },
    });
  expect(history({})).toEqual({});
  expect(
    history({ trips: [{ departed: '2026-05-01', returned: '2026-04-01' }] }),
  ).toEqual({ 'nz-trips-0-returned': 'nz.error.order' });
  expect(history({ trips: [{} as never] })).toEqual({
    'nz-trips-0-departed': 'nz.form.required',
  });
  // An optional group needs its required answers once any is given.
  expect(history({ residentVisa: { granted: '2020-01-01' } as never })).toEqual(
    {
      'nz-residentVisa-category': 'nz.form.required',
    },
  );
  expect(history({ firstArrival: '1989-01-01' })).toEqual({
    'nz-firstArrival': 'nz.error.beforeBirth',
  });
  expect(history({ permanentResidentVisa: '2019-12-31' })).toEqual({
    'nz-permanentResidentVisa': 'nz.error.prvOrder',
  });

  const english = (value: object) =>
    nz.validateStep({
      ...draft,
      goals: ['smc'],
      step: step('english'),
      answers: { common: { english: value as never } },
    });
  expect(
    english({ method: 'test', test: 'oet', grades: ['A', null, null, null] }),
  ).toEqual({ 'nz-common-english-grades': 'nz.form.tupleError' });
  expect(english({ method: 'test', score: 7 })).toEqual({
    'nz-common-english-test': 'nz.form.required',
  });
  expect(english({ method: 'test', test: 'ielts', score: -1 })).toEqual({
    'nz-common-english-score': 'nz.form.numberError',
  });
});

test('more months of work than can be counted on to a date are corrected at their question', () => {
  const worked = (monthsInWindow: number): NzDraft => ({
    ...residentDraft(),
    goals: ['sector'],
    answers: {
      dateOfBirth: '1990-01-01',
      skilled: {
        feeBand: 'C',
        sector: {
          category: 'care',
          distinctMonthsAndEarningsVerified: true,
          periods: [
            { kind: 'care', monthsInWindow, accrualStarted: '2024-11-23' },
          ],
        },
      },
    },
  });
  const most = worked(1800);
  expect(nz.decodeDraft(most)).toMatchObject(most);
  expect(nz.run(most, 'en').columns).not.toHaveLength(0);
  // A link with more is not loaded. A saved draft keeps its answers.
  const over = worked(1801);
  expect(nz.decodeDraft(over)).toBeUndefined();
  const reopened = nz.decodeStoredDraft!(over, 'show-correction')!;
  expect(reopened).toMatchObject({ answers: over.answers, completed: false });
  expect(nz.validateStep(reopened)).toEqual({
    'nz-skilled-sector-periods-0-monthsInWindow': 'nz.error.tooLong',
  });
});

test('answers for pathways that were not chosen are neither assessed nor shared', () => {
  const draft = {
    ...citizenshipDraft(),
    answers: {
      ...citizenshipDraft().answers,
      skilled: { job: { hourlyPay: 40 } },
    },
  };
  const active = nz.activeAnswers!(draft);
  expect(active.answers).not.toHaveProperty('skilled');
  expect(active.answers.resident?.citizenship).toEqual(citizenship);
  const shared = decodeDraft(nz, encodeDraft(nz, draft));
  expect(shared?.answers).not.toHaveProperty('skilled');
});

test('results cover a met, a future and a pending pathway, only for the chosen goals', () => {
  const met = pathways(
    nz.whatif.apply(residentDraft(), {
      ...nz.whatif.initial(residentDraft()),
    }),
  );
  expect(met.map((path) => path.id)).toEqual([
    'NZ-PRV',
    'NZ-CITIZENSHIP',
    'NZ-SMC',
  ]);
  expect(met[0]).toMatchObject({ status: 'MET', earliestDate: '2026-11-23' });
  expect(met[1]).toMatchObject({ status: 'MET', earliestDate: '2026-11-23' });
  const smc = met[2];
  expect(smc.status).toBe('UNKNOWN');
  expect(smc.earliestDate).toBeUndefined();
  expect(smc.checks.find((check) => check.id === 'NZ-C3')).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: expect.arrayContaining([expect.stringMatching(/^PD-/)]),
  });
  expect(smc.pendingDetails?.length).toBeGreaterThan(0);

  const [prv] = pathways(residentDraft('2025-11-01'));
  expect(prv).toMatchObject({ status: 'FUTURE', earliestDate: '2027-11-01' });

  const [citizen] = pathways(citizenshipDraft(), 'en');
  expect(citizen).toMatchObject({
    id: 'NZ-CITIZENSHIP',
    status: 'FUTURE',
    earliestDate: '2027-06-12',
  });
  // Condition text explains the requirement instead of restating its title.
  for (const path of [...met, citizen])
    for (const check of path.checks)
      expect(check.explanation.startsWith(check.title), check.id).toBe(false);
});

test('comparison controls change the draft copy that is assessed', () => {
  const draft = citizenshipDraft();
  const initial = nz.whatif.initial(draft);
  expect(initial).toMatchObject({
    date: '2026-11-23',
    noTrips: false,
    lastReturn: '2026-10-15',
    citizenshipEnglish: 'evidenced',
  });
  const earlier = nz.whatif.apply(draft, {
    ...initial,
    lastReturn: '2026-10-01',
  });
  expect(earlier.answers.trips).toEqual([
    { departed: '2026-05-01', returned: '2026-10-01' },
  ]);
  expect(draft.answers.trips?.[0].returned).toBe('2026-10-15');
  expect(pathways(earlier)[0]).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2027-05-29',
  });
  expect(
    pathways(nz.whatif.apply(draft, { ...initial, noTrips: true }))[0],
  ).toMatchObject({ status: 'MET', earliestDate: '2026-11-23' });
  expect(
    pathways(
      nz.whatif.apply(draft, {
        ...initial,
        citizenshipEnglish: 'insufficient',
      }),
    )[0].status,
  ).toBe('NOT_MET');

  const skilled = { ...residentDraft(), goals: ['smc' as const] };
  const scored = nz.whatif.apply(skilled, {
    ...nz.whatif.initial(skilled),
    englishScore: 7,
    hourlyPay: 50,
  });
  expect(scored.answers.common?.english).toEqual({
    method: 'test',
    test: 'ielts',
    inPerson: true,
    date: '2026-11-23',
    score: 7,
  });
  expect(scored.answers.skilled?.job?.hourlyPay).toBe(50);

  expect(
    nz.whatif.validate(earlier, { ...initial, lastReturn: '2026-04-01' }),
  ).toEqual({ lastReturn: 'nz.error.order' });
  expect(nz.whatif.validate(draft, { ...initial, date: '' })).toEqual({
    date: 'nz.error.date',
  });
  expect(nz.whatif.focusForRule('NZ-P3-1-PRESENCE', 'NZ-CITIZENSHIP')).toBe(
    'trips',
  );
  expect(nz.whatif.focusForRule('NZ-C3', 'NZ-SMC')).toBe('english');
});

test.each(['zh-CN', 'en'] as const)(
  'result, comparison and questionnaire pages render New Zealand answers in %s',
  (locale) => {
    const draft = citizenshipDraft();
    const { result } = readPageResult(nz, locale, encodeDraft(nz, draft));
    const html = render(
      <ResultView country={nz} result={result!} draft={draft} />,
      locale,
    );
    expect(html).toContain(t('nz.policy.title', locale));
    expect(html).toContain('2027-06-12');
    expect(html).toContain('?focus=trips');
    const comparison = render(
      <WhatIfView country={nz} draft={draft} target={{ focus: 'trips' }} />,
      locale,
    );
    expect(comparison).toContain('id="nz-whatif-last-return"');
    expect(comparison).toContain('value="2026-10-15"');

    const step = (index: number) =>
      render(
        NewZealandSimulatePage().props.children({
          draft: { ...draft, step: index },
          errors: {},
          update: () => {},
        }),
        locale,
      );
    expect(step(0)).toContain('id="nz-goal-citizenship"');
    const history = step(1);
    expect(history).toContain('id="nz-trips-0-returned"');
    expect(history).toContain('id="nz-resident-travel-currentlyInNz"');
    expect(history).toContain(t('nz.h.trips', locale));
  },
);

test.each(['zh-CN', 'en'] as const)(
  'task 216: the commitment question states both dates from the parameters and which grant date is used (%s)',
  (locale) => {
    const draft = residentDraft();
    const html = render(
      NewZealandSimulatePage().props.children({
        draft: {
          ...draft,
          step: nzStepDefinitions.findIndex(({ key }) => key === 'prv'),
        },
        errors: {},
        update: () => {},
      }),
      locale,
    );
    const hint = html.match(
      /<p id="[^"]*-otherCommitments-hint"[^>]*>([^<]*)<\/p>/,
    )?.[1];
    const approvedBefore = nzResidentParameters.commitmentApprovedBefore.value;
    const suspendedFrom = nzResidentParameters.commitmentSuspendedFrom.value;
    expect(approvedBefore).toBe('2026-11-30');
    expect(suspendedFrom).toBe('2027-05-30');
    expect(hint).toContain(
      locale === 'en'
        ? 'The newer investment route (RV2.5.10(a)(ii)) and business count only for a resident visa approved before 2026-11-30; this calculator uses the date granted entered under Resident visa. Applications made on or after 2027-05-30 can no longer use investment (including the former Business Investor category) or business.'
        : '新投资方式（RV2.5.10(a)(ii)）和经营方式只适用于 2026-11-30 前获批的居民签证，按「居民签证（Resident Visa）」一项填写的获批日期判断；2027-05-30 起递交的申请不能再用投资（含旧商业投资类别）或经营方式。',
    );
    // The text itself holds placeholders, not dates.
    const text = t('nz.h.otherCommitments' as TranslationKey, locale);
    expect(text).toContain('{approvedBefore}');
    expect(text).toContain('{suspendedFrom}');
    expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    expect(hint).not.toContain('{');
  },
);

test('task 216: the policy page and the progress summary list PD-660 and PD-661 for the commitment check', () => {
  const rules = nz.policy.rules['nz.current-law'];
  const pending = (id: string) =>
    rules.find((rule) => rule.id === id)!.pendingDetails;
  // review216-3: the sample adds only PD-660 and PD-661, on NZ-P2-2
  // (PD-222 comes from the review222-1 sample).
  expect(pending('NZ-P2-2')).toEqual(['PD-546', 'PD-660', 'PD-661', 'PD-222']);
  expect(pending('NZ-P2-1')).toEqual(['PD-545']);
  const html = render(<NewZealandPolicyPage />, 'en');
  for (const pd of ['PD-660', 'PD-661']) expect(html).toContain(pd);

  const start = residentDraft();
  const draft: NzDraft = {
    ...start,
    answers: {
      ...start.answers,
      resident: {
        ...start.answers.resident,
        prv: {
          ...start.answers.resident!.prv,
          otherCommitments: ['investment'],
          qualifyingNzInvestmentNzd: 1_000_000,
          investmentMonthsAfterGrant: 24,
        },
      },
    },
  };
  for (const locale of ['zh-CN', 'en'] as const) {
    const result = nz.run(draft, locale);
    const prv = result.columns[0].pathways.find(({ id }) => id === 'NZ-PRV')!;
    expect(prv.checks.find(({ id }) => id === 'NZ-P2-2')!.status).toBe('MET');
    expect(progressChecks(result).pending).toEqual(
      expect.arrayContaining(['PD-660', 'PD-661']),
    );
  }
  // Nothing claimed: neither is listed.
  expect(progressChecks(nz.run(residentDraft(), 'en')).pending).not.toContain(
    'PD-660',
  );
});

test('task 222: a joint application states and lists the readings for an included partner’s claimed investment', () => {
  // The joint sample adds only PD-660 and PD-661, on NZ-P2-PARTNER.
  const rules = nz.policy.rules['nz.current-law'];
  const pending = (id: string) =>
    rules.find((rule) => rule.id === id)!.pendingDetails;
  expect(pending('NZ-P2-PARTNER')).toEqual(['PD-222', 'PD-660', 'PD-661']);
  expect(pending('NZ-P2-2')).toEqual(['PD-546', 'PD-660', 'PD-661', 'PD-222']);

  // The partner was granted residence in their own right and claims the
  // investment; the principal claims nothing and files today.
  const start = residentDraft();
  const draft: NzDraft = {
    ...start,
    answers: {
      ...start.answers,
      common: {
        ...start.answers.common,
        dependants: [
          {
            relation: 'partner',
            dateOfBirth: '1992-05-01',
            partnershipRequirementsMet: true,
            identityDocuments: true,
            character: 'clear',
            residenceFiling: start.answers.common!.residenceFiling,
            prvApplication: {
              firstArrival: '2020-01-01',
              residentVisa: { granted: '2020-01-01', category: 'general' },
              trips: [],
              travel: { currentlyInNz: true, restrictedEntry: false },
              prv: {
                role: 'independent',
                conditions: 'none',
                deportationLiability: 'none',
                furtherPoliceEvidence: 'not-requested',
                otherCommitments: ['investment'],
                qualifyingNzInvestmentNzd: 1_000_000,
                investmentMonthsAfterGrant: 24,
              },
            },
          },
        ],
      },
    },
  };
  for (const locale of ['zh-CN', 'en'] as const) {
    const result = nz.run(draft, locale);
    const prv = result.columns[0].pathways.find(({ id }) => id === 'NZ-PRV')!;
    const pds = (list?: string[]) =>
      (list ?? []).filter((pd) => pd === 'PD-660' || pd === 'PD-661');
    expect(
      pds(prv.checks.find(({ id }) => id === 'NZ-P2-PARTNER')!.pendingDetails),
    ).toEqual(['PD-660', 'PD-661']);
    expect(
      pds(prv.checks.find(({ id }) => id === 'NZ-P2-2')!.pendingDetails),
    ).toEqual([]);
    expect(
      prv.assumptions
        .filter((text) => /PD-66[01]/.test(text))
        .map((text) => text.match(/PD-66[01]/)![0]),
    ).toEqual(['PD-660', 'PD-661']);
    expect(progressChecks(result).pending).toEqual(
      expect.arrayContaining(['PD-660', 'PD-661']),
    );
  }
});

// review222-1 (Codex, risk 2): the engine leaves NZ-P2-2 to be confirmed
// with PD-222 when a claimed route cannot be assessed and the Australian
// basis does not apply; the policy page now has a sample reaching it.
test('task 222: the policy page lists PD-222 for NZ-P2-2', () => {
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<NewZealandPolicyPage />, locale);
    const start = html.indexOf('data-rule="NZ-P2-2"');
    const rule = html.slice(start, html.indexOf('data-rule=', start + 1));
    for (const pd of ['PD-546', 'PD-660', 'PD-661', 'PD-222'])
      expect(rule, locale).toContain(pd);
  }
});

// Task 224: once the resident visa has lapsed NZ-P1-3 cites RV3.1 and RV4.1,
// or for a visa issued on arrival on an Australian basis RV3.1, SRC-575 and
// R5.30.1 (review224-1); NZ-P1-2 cites SRC-575 and lists PD-545 when the
// unconfirmed basis leaves its validity open.
test('task 224: the policy page cites RV3.1 with RV4.1 or R5.30.1 for NZ-P1-3', () => {
  const rule = (id: string) =>
    nz.policy.rules['nz.current-law'].find((item) => item.id === id)!;
  expect(rule('NZ-P1-3').sources).toEqual([
    { srcId: 'SRC-230', locator: 'RV3.5, RV3.15, RV3.20.1–.10' },
    { srcId: 'SRC-822', locator: 'RV3.20.15–RV3.20.20, pp9–10' },
    { srcId: 'SRC-230', locator: 'RV3.1, RV4.1' },
    { srcId: 'SRC-230', locator: 'RV3.1' },
    { srcId: 'SRC-575', locator: 'While you are in New Zealand → Travel' },
    { srcId: 'SRC-678', locator: 'R5.30.1' },
  ]);
  expect(rule('NZ-P1-2')).toMatchObject({
    sources: [
      { srcId: 'SRC-230', locator: 'RV3.1, RV3.5, RV3.10, RV3.15' },
      { srcId: 'SRC-575', locator: 'While you are in New Zealand → Travel' },
    ],
    pendingDetails: ['PD-220', 'PD-545'],
  });
});

test('task 222: a partner variation that needs the holder not to qualify for a permanent resident visa states and lists the readings', () => {
  // The travel samples add only PD-660 and PD-661, and (task 224) PD-545
  // for an unconfirmed Australian basis, on NZ-P1-3.
  const rule = nz.policy.rules['nz.current-law'].find(
    ({ id }) => id === 'NZ-P1-3',
  )!;
  expect(rule.pendingDetails).toEqual(['PD-221', 'PD-660', 'PD-661', 'PD-545']);

  // Asked under the travel goal alone: the commitment answers are kept for
  // the variation for partners of New Zealand citizens (RV3.20.5).
  const start = residentDraft();
  const draft: NzDraft = {
    ...start,
    goals: ['travel'],
    simulationDate: '2027-05-29',
    answers: {
      ...start.answers,
      travelConditionsEnd: '2027-06-01',
      trips: [
        { departed: '2025-06-01', returned: '2026-01-01' },
        { departed: '2026-02-01', returned: '2027-05-01' },
        { departed: '2027-05-10' },
      ],
      resident: {
        travel: {
          action: 'variation',
          variationBasis: 'partner',
          currentlyInNz: false,
          restrictedEntry: false,
          nzCitizenPartnerSupportsInWriting: true,
          sameOngoingSponsoredPartnership: true,
          conditionsCompliedWithToDate: true,
        },
        prv: {
          ...start.answers.resident!.prv,
          otherCommitments: ['investment'],
          qualifyingNzInvestmentNzd: 1_000_000,
          investmentMonthsAfterGrant: 24,
        },
      },
    },
  };
  for (const locale of ['zh-CN', 'en'] as const) {
    const result = nz.run(draft, locale);
    const travel = result.columns[0].pathways.find(
      ({ id }) => id === 'NZ-TRAVEL',
    )!;
    const longer = travel.checks.find(({ id }) => id === 'NZ-P1-3')!;
    expect(longer.status).toBe('NOT_MET');
    expect(longer.pendingDetails).toEqual(['PD-660', 'PD-661']);
    expect(
      travel.assumptions
        .filter((text) => /PD-66[01]/.test(text))
        .map((text) => text.match(/PD-66[01]/)![0]),
    ).toEqual(['PD-660', 'PD-661']);
    expect(progressChecks(result).pending).toEqual(
      expect.arrayContaining(['PD-660', 'PD-661']),
    );
  }
});

test('the policy page lists every pathway and condition with New Zealand sources only', () => {
  const engine = ['checks', 'resident', 'skilled', 'family'].flatMap((file) =>
    readFileSync(
      new URL(
        `../../../packages/engine/src/new-zealand-${file}.ts`,
        import.meta.url,
      ),
      'utf8',
    ).match(/'NZ-[A-Z0-9-]+'/g)!,
  );
  const { policy } = nz;
  const pathwayIds = policy.pathways!.map((path) => path.id);
  expect(pathwayIds).toHaveLength(10);
  const conditions = new Set(
    engine
      .map((id) => id.slice(1, -1))
      .filter((id) => !pathwayIds.includes(id)),
  );
  const rules = policy.rules['nz.current-law'];
  expect(new Set(rules.map((rule) => rule.id))).toEqual(conditions);
  for (const rule of rules) {
    expect(rule.titleEn).not.toBe(rule.title);
    expect(rule.sources.length).toBeGreaterThan(0);
  }
  const sources = Object.keys(policy.sourceUrls);
  expect(sources).toContain('SRC-070');
  expect(sources).toContain('SRC-252');
  for (const other of [japanModule, ukModule])
    expect(sources.filter((id) => id in other.policy.sourceUrls)).toEqual([]);
  expect(policy.changelog.map((change) => change.date)).toEqual([
    '2026-11-12',
    '2026-08-28',
    '2026-08-24',
    '2026-11-30',
    '2027-05-30',
    '2027-05-30',
    '2027-03-08',
    '2026-11-24',
    '2026-11-24',
    '2025-11-24',
  ]);
  const html = render(<NewZealandPolicyPage />, 'en');
  expect(html.match(/data-pathway=/g)).toHaveLength(10);
  expect(html.match(/data-source=/g)).toHaveLength(sources.length);
  expect(t('nz.policy.pageTitle' as TranslationKey)).toBe('新西兰政策依据');
  expect(t('nz.policy.pageTitle' as TranslationKey, 'en')).toBe(
    'Policy basis for New Zealand',
  );
});

test('task 222: the policy changelog lists the RV2.5 approval date limit and suspension with dates from the parameters', () => {
  const { commitmentApprovedBefore, commitmentSuspendedFrom } =
    nzResidentParameters;
  const entry = (date: string) =>
    nz.policy.changelog.find((change) => change.date === date)!;
  const approved = entry(commitmentApprovedBefore.value);
  const suspended = entry(commitmentSuspendedFrom.value);
  expect(approved.sources).toEqual(commitmentApprovedBefore.sources);
  expect(suspended.sources).toEqual(commitmentSuspendedFrom.sources);
  expect(approved.summary).toContain(
    '以新投资方式（RV2.5.10(a)(ii)）或经营（RV2.5.15）表明对新西兰的承诺，须在该日前获批居民签证',
  );
  expect(approved.summaryEn).toContain(
    'only for a resident visa approved before this date',
  );
  expect(suspended.summary).toContain(
    '该日起递交的永久居民签证申请不能再以投资（含旧 Business Investor 类别）或经营表明对新西兰的承诺',
  );
  expect(suspended.summaryEn).toContain(
    'applications made on or after this date can no longer show commitment',
  );
  // The dates come from the parameters, not the text.
  for (const change of [approved, suspended])
    for (const text of [
      change.title,
      change.titleEn,
      change.summary,
      change.summaryEn,
    ])
      expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}|2026|2027/);
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<NewZealandPolicyPage />, locale);
    for (const change of [approved, suspended]) {
      expect(html).toContain(`data-policy-change="${change.date}"`);
      expect(html).toContain(locale === 'en' ? change.titleEn : change.title);
    }
  }
});

// Amendment Circular 2026-38 (SRC-821): from 8 March 2027 18 occupations are
// off the Green List and the special needs teachers are on Tier 1.
test.each(['zh-CN', 'en'] as const)(
  'task 256: the policy page shows both Green List editions and names every occupation that changes (%s)',
  (locale) => {
    const { greenListRemoved, greenListMoved, ...lists } = nzSkilledParameters;
    const [oneBefore, oneSince] = Object.values(lists.greenTierOneCodes.value);
    const [twoBefore, twoSince] = Object.values(lists.greenTierTwoCodes.value);
    const html = render(<NewZealandPolicyPage />, locale);
    const list = locale === 'en' ? ', ' : '、';
    const row = (name: string) =>
      html.split(`data-parameter="${name}"`)[1].split('</tbody>')[0];
    for (const [name, before, since] of [
      ['greenTierOneCodes', oneBefore, oneSince],
      ['greenTierTwoCodes', twoBefore, twoSince],
    ] as const) {
      expect(row(name)).toContain(
        `<time dateTime="2026-11-23">2026-11-23</time></td><td>${before.join(list)}</td>`,
      );
      expect(row(name)).toContain(
        `<time dateTime="2027-03-08">2027-03-08</time></td><td>${since.join(list)}</td>`,
      );
    }
    expect(row('greenListRemoved')).toContain('<td>322313</td><td>Welder</td>');
    expect(row('greenListMoved')).toContain(
      '<td>241511</td><td>Special Needs Teacher</td>',
    );
    const entry = html
      .split('data-policy-change="')
      .find((part) => part.startsWith('2027-03-08"'))!;
    // The codes the entry names are the ones that differ, then the four whose
    // requirements change.
    const named = [...entry.split('</p>')[0].matchAll(/\d{6}/g)].map(
      ([code]) => code,
    );
    const changed = [...oneBefore, ...twoBefore].filter(
      (code) =>
        oneBefore.includes(code) !== oneSince.includes(code) ||
        twoBefore.includes(code) !== twoSince.includes(code),
    );
    expect(named.slice(0, 22).sort()).toEqual(changed.sort());
    expect(named.slice(22)).toEqual(['232212', '233213', '234212', '711914']);
    for (const [code, title] of Object.entries({
      ...greenListRemoved.value,
      ...greenListMoved.value,
    }))
      expect(entry).toContain(
        locale === 'en' ? `${title} (${code})` : `${title}（${code}）`,
      );
    expect(entry).toContain('PD-671');
    // The circular opens on the page cited.
    expect(entry).toContain('Amendment-Circular-2026-38.pdf#page=2"');
    const rules = nz.policy.rules['nz.current-law'];
    for (const id of ['NZ-P5-3-JOB', 'NZ-P5-3', 'NZ-P6-WORK'])
      expect(
        rules.find((rule) => rule.id === id)!.pendingDetails,
        id,
      ).toContain('PD-671');
  },
);

test.each(['zh-CN', 'en'] as const)(
  'task 256: the Green List questions state the change, with its date from the parameters (%s)',
  (locale) => {
    const html = render(
      NewZealandSimulatePage().props.children({
        draft: {
          ...residentDraft(),
          goals: ['green'],
          step: nzStepDefinitions.findIndex(({ key }) => key === 'green'),
        },
        errors: {},
        update: () => {},
      }),
      locale,
    );
    const hint = (name: string) =>
      html.match(
        new RegExp(`<p id="nz-skilled-green-${name}-hint"[^>]*>([^<]*)</p>`),
      )?.[1];
    expect(hint('tier')).toContain(
      locale === 'en'
        ? 'The list changes on 2027-03-08: special needs teachers (241511, 241512, 241513, 241599) move from Tier 2 to Tier 1 and 18 occupations are removed.'
        : '2027-03-08 起名单换新：特教老师（241511、241512、241513、241599）由 Tier 2 移到 Tier 1，另有 18 个职业移出。',
    );
    expect(hint('maintainedRemovedOccupation')).toContain(
      locale === 'en'
        ? 'Answer yes if you began counting before it was removed, have worked in it ever since (a new employer is fine)'
        : '移出前已开始累计，之后一直做这个职业（可以换雇主），并一直符合移出前要求（包括工资）的，选「是」',
    );
    expect(hint('archivedHourlyFloor')).toContain('2027-03-08');
    for (const name of [
      'tier',
      'maintainedRemovedOccupation',
      'archivedHourlyFloor',
    ])
      expect(hint(name), name).not.toContain('{');
  },
);

test('task 256: a comparison across 8 March 2027 reads each date’s Green List, as a shared link does', () => {
  const draft = (occupationCode: string): NzDraft => ({
    ...residentDraft(),
    simulationDate: '2027-03-07',
    goals: ['green'],
    answers: {
      dateOfBirth: '1990-01-01',
      skilled: {
        job: {
          occupationCode,
          genuineOfferInNZ: true,
          employerCompliant: true,
          accreditedAtApplication: true,
          guaranteedWeeklyHours: 40,
          contract: 'permanent',
          hourlyPay: 60,
          occupationMatch: true,
        },
        green: { tier: 'straight', rowRequirementsVerified: true },
      },
    },
  });
  for (const [code, before, since] of [
    ['272111', 'MET', 'NOT_MET'],
    ['241511', 'NOT_MET', 'MET'],
  ] as const) {
    const start = draft(code);
    const moved = nz.whatif.apply(start, {
      ...nz.whatif.initial(start),
      date: '2027-03-08',
    });
    expect(outcome(start, 'NZ-GREEN-LIST').checks['NZ-P5-2']).toBe(before);
    expect(outcome(moved, 'NZ-GREEN-LIST').checks['NZ-P5-2']).toBe(since);
  }
  // The list of what is missing gives the reason, not the general rule.
  const removed = nz.whatif.apply(draft('272111'), {
    ...nz.whatif.initial(draft('272111')),
    date: '2027-03-08',
  });
  const html = render(
    <ResultView
      country={nz}
      result={nz.run(removed, 'zh-CN')}
      draft={removed}
    />,
  );
  expect(html.match(/Tier 1 职业、合同与薪酬<\/strong>：([^<]*)/)?.[1]).toBe(
    '272111 自 2027-03-08 起移出绿名单，这天起递交的不能再按 Tier 1 申请。',
  );
});

// Amendment Circular 2026-41 (SRC-822).
test('task 256: an investment already held gives 24 months of travel conditions from 30 May 2027, in a shared link too', () => {
  const start = residentDraft();
  const on = (simulationDate: string, action: 'variation' | 'subsequent') => {
    const expired = action === 'subsequent';
    return outcome(
      {
        ...start,
        simulationDate,
        goals: ['travel'],
        answers: {
          ...start.answers,
          travelConditionsEnd: expired ? '2027-02-28' : '2031-01-01',
          trips: [
            { departed: '2024-02-01', returned: '2026-12-20' },
            { departed: '2027-01-15' },
          ],
          resident: {
            prv: {
              ...start.answers.resident!.prv,
              ...(expired && {
                expiredOn: '2027-03-01',
                formerResidentIssue: 'none' as const,
              }),
            },
            travel: {
              currentlyInNz: false,
              restrictedEntry: false,
              firstEntryClass: 'standard',
              action,
              variationBasis: 'held-investment',
              investmentMadeOn: '2025-01-01',
              investmentKeptToDate: true,
              conditionsCompliedWithToDate: true,
              ...(expired && {
                atExpiry: { eligibleForPrv: false, variation: 'none' as const },
              }),
            },
          },
        },
      },
      'NZ-TRAVEL',
    );
  };
  for (const [action, id] of [
    ['variation', 'NZ-P1-3'],
    ['subsequent', 'NZ-P1-4'],
  ] as const) {
    expect(on('2027-05-29', action), action).toMatchObject({
      status: 'NOT_MET',
      checks: { [id]: 'NOT_MET' },
    });
    expect(on('2027-05-30', action), action).toMatchObject({
      status: 'MET',
      earliestDate: '2027-05-30',
      checks: { [id]: 'MET' },
    });
  }
});

test.each(['zh-CN', 'en'] as const)(
  'task 256: the policy page says what an investment or business already held gives instead (%s)',
  (locale) => {
    const html = render(<NewZealandPolicyPage />, locale);
    const entry = html
      .split('data-policy-change="')
      .find(
        (part) =>
          part.startsWith('2027-05-30"') &&
          part.includes(t('nz.policy.heldCommitmentChange', locale)),
      )!;
    for (const text of ['2026-11-30', 'NZ$1,000,000', '25%', 'RV3.20.15'])
      expect(entry).toContain(text);
    for (const page of [9, 11])
      expect(entry).toContain(`Amendment-Circular-2026-41.pdf#page=${page}"`);
    const rules = nz.policy.rules['nz.current-law'];
    const rule = (id: string) => rules.find((item) => item.id === id)!;
    for (const id of ['NZ-P1-3', 'NZ-P1-4'])
      expect(rule(id).pendingDetails, id).toContain('PD-661');
    expect(rule('NZ-P1-4').sources).toContainEqual({
      srcId: 'SRC-822',
      locator: 'RV4.20.15–RV4.20.20, pp11–12',
    });
    // The suspended ways point to them.
    expect(rule('NZ-P2-2').sources).toContainEqual({
      srcId: 'SRC-822',
      locator: 'RV3.20.15–RV3.20.20, pp9–10; RV4.20.15–RV4.20.20, pp11–12',
    });
  },
);

// Amendment Circular 2026-40 (SRC-823).
test.each(['zh-CN', 'en'] as const)(
  'task 256: the policy page states the unacceptable risk rule and the limits on borrowed funds (%s)',
  (locale) => {
    const html = render(<NewZealandPolicyPage />, locale);
    const entry = html
      .split('data-policy-change="')
      .find((part) => part.startsWith('2026-11-24"'))!;
    for (const text of ['BN3.5', 'BN8.10(f)']) expect(entry).toContain(text);
    for (const page of [9, 11])
      expect(entry).toContain(`Amendment-Circular-2026-40.pdf#page=${page}"`);
    const rule = nz.policy.rules['nz.current-law'].find(
      ({ id }) => id === 'NZ-P9-1-FUNDS',
    )!;
    expect(rule.sources).toEqual([
      { srcId: 'SRC-244', locator: 'BN6, BN6.5, BM1–2' },
      { srcId: 'SRC-823', locator: 'BN3.5, p9' },
      { srcId: 'SRC-823', locator: 'BN8.10(f), p11' },
    ]);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'task 256: the policy page states the Business Investor change and its open point (%s)',
  (locale) => {
    const html = render(<NewZealandPolicyPage />, locale);
    const entry = html
      .split('data-policy-change="')
      .find(
        (part) =>
          part.startsWith('2026-11-24"') &&
          part.includes(t('nz.policy.businessInvestorChange', locale)),
      )!;
    for (const text of ['25%', 'BD9.60', 'BD6.1(a)(ii)–(iii)', 'PD-672'])
      expect(entry).toContain(text);
    for (const page of [4, 5, 6, 7])
      expect(entry).toContain(`Amendment-Circular-2026-40.pdf#page=${page}"`);
    const rules = nz.policy.rules['nz.current-law'];
    expect(rules.find(({ id }) => id === 'NZ-P9-3-WORK')).toMatchObject({
      sources: expect.arrayContaining([
        { srcId: 'SRC-823', locator: 'BD9.60, p6' },
        { srcId: 'SRC-824', locator: 'BD2.5(a), p4' },
      ]),
      pendingDetails: ['PD-228', 'PD-672'],
    });
    expect(rules.find(({ id }) => id === 'NZ-P9-3')!.sources).toContainEqual({
      srcId: 'SRC-823',
      locator: 'BD6.1(a), p5',
    });
    // BD2.1(c), BD9.70: the rule against unacceptable risk since the category
    // opened.
    const opened = html
      .split('data-policy-change="')
      .find((part) => part.startsWith('2025-11-24"'))!;
    for (const text of ['BD2.1(c)', 'BD9.70']) expect(opened).toContain(text);
    for (const page of [8, 60])
      expect(opened).toContain(`Amendment-Circular-2025-35.pdf#page=${page}"`);
    expect(rules.find(({ id }) => id === 'NZ-P9-3-WORK')!.sources).toEqual(
      expect.arrayContaining([
        { srcId: 'SRC-825', locator: 'BD2.1(c), p8' },
        { srcId: 'SRC-825', locator: 'BD9.70, p60' },
      ]),
    );
  },
);

test('opening a New Zealand share link keeps the local draft, and skipping to the content keeps the link', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const local: NzDraft = { ...nz.createDraft(), simulationDate: '2026-10-01' };
  draftStorage(nz, local);
  const shared = citizenshipDraft();
  const page = readPageResult(nz, 'zh-CN', encodeDraft(nz, shared));
  expect(page.shared).toBe(true);
  expect(page.draft?.simulationDate).toBe('2026-11-23');
  expect(JSON.parse(storage.get('nz-immigration-draft-v1')!)).toEqual(local);
  expect(draftStorage(nz).draft).toEqual(local);
  // Edit and comparison links carry the assessed answers.
  expect(
    linkedResultDraft(nz, '#draft=' + encodeDraft(nz, shared))?.draft,
  ).toMatchObject({ simulationDate: '2026-11-23' });

  for (const sub of ['result', 'simulate', 'whatif']) {
    vi.mocked(usePathname).mockReturnValue(`/new-zealand/${sub}`);
    const html = render(
      <SiteShell>
        <main id="main" />
      </SiteShell>,
    );
    expect(html, sub).not.toContain('href="#main"');
    expect(html, sub).toContain(
      `<button type="button" class="${site.skip}">${t('site.skip')}</button>`,
    );
  }
});

test.each(['zh-CN', 'en'] as const)(
  'only the travel conditions date is labelled as the date the conditions are met (%s)',
  (locale) => {
    const own = t('nz.result.earliest', locale);
    const shared = t('result.earliest', locale);
    const result = (draft: NzDraft) =>
      render(
        <ResultView
          country={nz}
          result={nz.run(draft, locale)}
          draft={draft}
        />,
        locale,
      );
    // Travel conditions follow the first resident entry, not a filing date.
    const travel: NzDraft = {
      ...citizenshipDraft(),
      goals: ['travel'],
      answers: {
        dateOfBirth: '1990-01-01',
        firstArrival: '2026-11-23',
        residentVisa: { granted: '2026-11-23', category: 'general' },
        trips: [],
        resident: {
          travel: {
            grantLocation: 'onshore',
            currentlyInNz: true,
            restrictedEntry: false,
            action: 'initial',
            passportCoversInitialConditions: true,
          },
        },
        common: { requiredFeePaid: true },
      },
    };
    expect(pathways(travel, locale)).toMatchObject([
      { id: 'NZ-TRAVEL', status: 'MET', earliestDate: '2026-11-23' },
    ]);
    const travelHtml = result(travel);
    expect(travelHtml).toContain(`<dt>${own}</dt>`);
    expect(travelHtml).not.toContain(shared);

    // Residence and citizenship dates are the earliest filing dates, in the
    // facts, the gaps and the comparison.
    for (const draft of [citizenshipDraft(), residentDraft('2025-11-01')]) {
      const html = result(draft);
      expect(html).toContain(`<dt>${shared}</dt>`);
      expect(html).not.toContain(own);
    }
    expect(result(citizenshipDraft())).toContain(
      `${shared}${punct(locale).colon}2027-06-12`,
    );
    const whatIf = render(
      <WhatIfView country={nz} draft={citizenshipDraft()} />,
      locale,
    );
    expect(whatIf).toContain(`<dt>${shared}</dt>`);
    expect(whatIf).not.toContain(own);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the policy page shows rate tables, the work window and the OET order by meaning (%s)',
  (locale) => {
    const html = render(<NewZealandPolicyPage />, locale);
    const l = (key: TranslationKey) => t(key, locale);
    const head = (...keys: TranslationKey[]) =>
      keys.map((key) => `<th scope="col">${l(key)}</th>`).join('');
    const cell = (name: string) =>
      html.match(
        new RegExp(
          `data-parameter="${name}">.*?<td data-label="${l('policyPage.value')}">(.*?)</td><td data-label="${l('result.sources')}">`,
        ),
      )?.[1] ?? '';
    const list = locale === 'en' ? ', ' : '、';
    // SR5.15(a): 24 of the 30 months, not years.
    expect(cell('workResidenceMonths')).toBe(
      l('nz.policy.monthsInWindow')
        .replace('{required}', '24')
        .replace('{window}', '30'),
    );
    expect(cell('workResidenceMonths')).toContain(
      locale === 'en' ? 'months' : '个月',
    );
    expect(cell('englishOetGrades')).toBe(
      l('nz.policy.lowToHigh') +
        (locale === 'en' ? ': ' : '：') +
        ['E', 'D', 'C', 'C+', 'B', 'A'].join(list),
    );
    for (const name of ['smcRateBase', 'greenRateTwice', 'careRates'])
      expect(cell(name), name).toContain(
        head('nz.policy.from', 'nz.policy.hourlyRate'),
      );
    expect(cell('smcRateBase')).toMatch(
      /2020-02-24<\/time><\/td><td>25\.5<\/td>/,
    );
    expect(cell('parentMedianIncome')).toContain(
      head('nz.policy.from', 'nz.policy.medianWage'),
    );
    expect(cell('parentMedianIncome')).toContain('<td>53,040</td>');
    for (const name of ['tierOneEmployeeRates', 'tierOneContractRates'])
      expect(cell(name), name).toContain(
        head('nz.policy.occupation', 'nz.policy.hourlyRate'),
      );
    expect(cell('tierOneEmployeeRates')).toContain(
      '<td>221213</td><td>45.5</td>',
    );
    expect(html).not.toContain('2020-02-24 25.5');
    expect(html).not.toContain('221213 45.5');
    // Amounts and counts are grouped; no parameter holds a calendar year.
    expect(html).toContain('significantCostNzd 81,000');
    expect(html).toContain('1,350');
  },
);

// Recheck of task 94: expected statuses and dates follow the instructions
// cited in each case, not the module's own projection.
const partnerCommon: NonNullable<NzDraft['answers']['common']> = {
  identityDocuments: true,
  requiredFeePaid: true,
  health: 'clear',
  character: 'clear',
  familyOmission: false,
  evidence: {
    medical: { issued: '2026-11-01', limited: true },
    xray: { issued: '2026-11-01' },
    policeCountriesComplete: true,
    police: [{ issued: '2026-11-01' }],
  },
  residenceFiling: {
    filingFromOverseas: false,
    currentVisa: 'work',
    statutoryBar: 'none',
    hasOmittedRelationshipVisaDependant: false,
    atImmigrationControlArea: false,
    dependentChildrenUnlawfullyInNz: [],
  },
  dependants: [],
};
// An adult citizen sponsor who has always lived in New Zealand.
const sponsor = {
  partnerAge: 30,
  monthsTogetherAfterBothAdult: 12,
  metInPerson: true,
  eligibleRelationshipFormAndKinship: true,
  genuineStableEvidence: 'accepted',
  separation: 'none',
  earlierNonDeclaration: 'none',
  sponsorStatus: 'citizen',
  timesActedAsPartner: 0,
  sponsorFreeOfDeportationLiabilityAndS4Bar: true,
  sponsorCharacter: 'accepted',
} as const;
function partnerDraft(partner: object): NzDraft {
  return {
    version: 1,
    step: 0,
    completed: true,
    simulationDate: '2026-11-23',
    goals: ['partner'],
    answers: {
      dateOfBirth: '1971-11-23',
      common: partnerCommon,
      family: { partner: { ...sponsor, ...partner } },
    },
  };
}
const outcome = (draft: NzDraft, id: string) => {
  const local = pathways(draft).find((path) => path.id === id)!;
  const { result } = readPageResult(nz, 'zh-CN', encodeDraft(nz, draft));
  const shared = result!.columns[0].pathways.find((path) => path.id === id)!;
  const summary = (path: typeof local) => ({
    status: path.status,
    earliestDate: path.earliestDate,
    checks: Object.fromEntries(path.checks.map((c) => [c.id, c.status])),
  });
  expect(summary(shared)).toEqual(summary(local));
  return summary(local);
};

test('a sponsor whose New Zealand police certificate INZ obtains is not blocked (R5.95.1)', () => {
  // R5.95.1(a)–(b): INZ obtains the New Zealand certificate; this sponsor
  // has no overseas country to file for.
  expect(
    outcome(
      partnerDraft({ sponsorPoliceCertificates: 'not-required' }),
      'NZ-P7',
    ),
  ).toMatchObject({
    status: 'MET',
    earliestDate: '2026-11-23',
    checks: { 'NZ-P7-2': 'MET' },
  });
  expect(
    outcome(partnerDraft({ sponsorPoliceCertificates: 'outstanding' }), 'NZ-P7')
      .checks['NZ-P7-2'],
  ).toBe('NOT_MET');
  expect(outcome(partnerDraft({}), 'NZ-P7').checks['NZ-P7-2']).toBe('UNKNOWN');
});

test('the sponsor’s own grant as a secondary applicant partner starts the five-year interval (F2.10.10)', () => {
  // F2.10.10(a)(ii), (b)(iv): granted on 2024-01-01 as the secondary
  // applicant partner of a former partner; five years end on 2029-01-01.
  expect(t('nz.h.timesActedAsPartner', 'zh-CN')).toContain('随行伴侣');
  expect(t('nz.h.timesActedAsPartner', 'en')).toContain(
    'secondary applicant partner',
  );
  expect(
    outcome(
      partnerDraft({
        sponsorPoliceCertificates: 'not-required',
        timesActedAsPartner: 1,
        lastActedAsPartner: '2024-01-01',
      }),
      'NZ-P7',
    ),
  ).toMatchObject({
    status: 'NOT_MET',
    earliestDate: undefined,
    checks: { 'NZ-P7-2': 'NOT_MET' },
  });
});

test('older partner answers read back with their meaning or unanswered', () => {
  const legacy = (partner: object) => {
    const draft = partnerDraft({});
    const old = {
      ...draft,
      answers: {
        ...draft.answers,
        family: {
          partner: {
            ...sponsor,
            timesActedAsPartner: undefined,
            previousSuccessfulApplications: 0,
            ...partner,
          },
        },
      },
    };
    const stored = nz.decodeDraft(old)!;
    // A link made before the change carries the old answers as they were.
    const link = Buffer.from(
      JSON.stringify({ country: 'nz', v: 1, draft: old }),
    ).toString('base64url');
    expect(decodeDraft(nz, link)).toEqual(stored);
    return stored.answers.family!.partner!;
  };
  // A count asked as "sponsorships" may leave out the sponsor's own grant.
  const provided = legacy({ sponsorPoliceEvidence: true });
  expect(provided).not.toHaveProperty('previousSuccessfulApplications');
  expect(provided).not.toHaveProperty('timesActedAsPartner');
  expect(provided).not.toHaveProperty('sponsorPoliceEvidence');
  // The old question did not ask whether the certificates were in date.
  expect(provided.sponsorPoliceCertificates).toBe('provided-unconfirmed');
  // "No" was also the answer for certificates nobody needed from the sponsor.
  const no = legacy({ sponsorPoliceEvidence: false });
  expect(no).not.toHaveProperty('sponsorPoliceEvidence');
  expect(no).not.toHaveProperty('sponsorPoliceCertificates');
});

test('an older "protection order" answer is asked again; the new answers split a bar from a review', () => {
  const withCharacter = (character: string): NzDraft => {
    const draft = citizenshipDraft();
    return {
      ...draft,
      answers: {
        ...draft.answers,
        resident: {
          ...draft.answers.resident,
          citizenship: { ...citizenship, character } as never,
        },
      },
    };
  };
  const old = withCharacter('protection-order');
  const link = Buffer.from(
    JSON.stringify({ country: 'nz', v: 1, draft: old }),
  ).toString('base64url');
  // The old answer did not say whether the order was still in force.
  const read = decodeDraft(nz, link)!;
  expect(read).toEqual(nz.decodeDraft(old));
  expect(read.answers.resident!.citizenship).not.toHaveProperty('character');
  expect(outcome(read, 'NZ-CITIZENSHIP').checks['NZ-P3-3']).toBe('UNKNOWN');
  expect(
    outcome(withCharacter('protection-order-in-force'), 'NZ-CITIZENSHIP')
      .checks['NZ-P3-3'],
  ).toBe('NOT_MET');
  expect(
    outcome(withCharacter('protection-order-discharged'), 'NZ-CITIZENSHIP')
      .checks['NZ-P3-3'],
  ).toBe('UNKNOWN');
});

// Granted a resident visa on each arrival since 2019; the latest one, on the
// last return, is the date on the visa now held.
function australianDraft(citizenshipAnswers: object): NzDraft {
  const draft = citizenshipDraft();
  return {
    ...draft,
    answers: {
      ...draft.answers,
      residentVisa: { granted: '2026-03-31', category: 'general' },
      permanentResidentVisa: undefined,
      trips: [2021, 2022, 2023, 2024, 2025, 2026].map((year) => ({
        departed: `${year}-03-01`,
        returned: `${year}-03-31`,
      })),
      resident: {
        ...draft.answers.resident,
        citizenship: { ...citizenship, ...citizenshipAnswers },
        // No s49(1) conditions on the visa.
        prv: { conditions: 'none' },
      },
    },
  };
}

test('an Australian basis counts every day present since the first resident visa on arrival, asked separately', () => {
  // The shared grant date is the latest visa: presence from it falls short.
  expect(
    outcome(australianDraft({}), 'NZ-CITIZENSHIP').checks['NZ-P3-1-PRESENCE'],
  ).toBe('NOT_MET');
  const answered = australianDraft({
    australianBasis: 'australian-citizen',
    firstAustralianResidentVisaOn: '2019-01-01',
  });
  expect(outcome(answered, 'NZ-CITIZENSHIP')).toMatchObject({
    status: 'MET',
    checks: { 'NZ-P3-1-STATUS': 'MET', 'NZ-P3-1-PRESENCE': 'MET' },
  });
  // The first-grant question appears only for an Australian basis, with its
  // own wording, and the shared grant date keeps its meaning.
  const field = (d: NzDraft) =>
    activeNzAnswers(d).answers.resident?.citizenship;
  expect(
    field(
      australianDraft({
        australianBasis: 'none',
        firstAustralianResidentVisaOn: '2019-01-01',
      }),
    ),
  ).not.toHaveProperty('firstAustralianResidentVisaOn');
  expect(field(answered)).toHaveProperty(
    'firstAustralianResidentVisaOn',
    '2019-01-01',
  );
  expect(t('nz.f.firstAustralianResidentVisaOn' as TranslationKey)).toContain(
    '首次',
  );
  expect(
    t('nz.h.firstAustralianResidentVisaOn' as TranslationKey, 'en'),
  ).toContain('not the date on your latest visa');
  expect(t('nz.f.residentGranted' as TranslationKey)).not.toContain('首次');
});

// Where the applicant is on a comparison date (review149-3). Inside a listed
// trip they are abroad; on a departure or return day and on days outside
// every trip they are in New Zealand; the answer "in New Zealand now" only
// speaks for the original date, and an answer "abroad" that no listed trip
// explains leaves later days unknown. Listed trips decide over the answer.
// Assessed on 2026-11-23; first resident visa on arrival 2019-01-01.
const comparisonStarts = {
  // In New Zealand on 2026-11-23, abroad from 2026-12-10 to 2027-01-05.
  'in-nz': {
    inNz: true,
    trip: { departed: '2026-12-10', returned: '2027-01-05' },
  },
  // Abroad on 2026-11-23, from 2026-11-10 until a planned 2026-12-01 return.
  abroad: {
    inNz: false,
    trip: { departed: '2026-11-10', returned: '2026-12-01' },
  },
  // Abroad on 2026-11-23 with no listed trip covering it.
  'abroad-unlisted': { inNz: false, trip: undefined },
} as const;
test.each([
  // start, comparison date, identity, entitlement, presence, pathway
  ['in-nz', '2026-11-30', 'australian-permanent-resident', 'MET', 'MET', 'MET'],
  [
    'in-nz',
    '2026-12-20',
    'australian-permanent-resident',
    'UNKNOWN',
    'MET',
    'UNKNOWN',
  ],
  ['in-nz', '2027-01-05', 'australian-permanent-resident', 'MET', 'MET', 'MET'],
  ['in-nz', '2027-01-06', 'australian-permanent-resident', 'MET', 'MET', 'MET'],
  [
    'abroad',
    '2026-11-05',
    'australian-permanent-resident',
    'MET',
    'MET',
    'MET',
  ],
  [
    'abroad',
    '2026-11-25',
    'australian-permanent-resident',
    'UNKNOWN',
    'MET',
    'UNKNOWN',
  ],
  [
    'abroad',
    '2026-12-01',
    'australian-permanent-resident',
    'MET',
    'MET',
    'MET',
  ],
  [
    'abroad',
    '2026-12-02',
    'australian-permanent-resident',
    'MET',
    'MET',
    'MET',
  ],
  [
    'abroad-unlisted',
    '2026-11-30',
    'australian-permanent-resident',
    'UNKNOWN',
    'UNKNOWN',
    'UNKNOWN',
  ],
  ['in-nz', '2026-12-20', 'australian-citizen', 'MET', 'MET', 'MET'],
  ['abroad', '2026-11-25', 'australian-citizen', 'MET', 'MET', 'MET'],
  ['abroad', '2026-12-02', 'australian-citizen', 'MET', 'MET', 'MET'],
  [
    'abroad-unlisted',
    '2026-11-30',
    'australian-citizen',
    'MET',
    'UNKNOWN',
    'UNKNOWN',
  ],
] as const)(
  'comparison date from %s: %s as %s gives entitlement %s, presence %s, pathway %s (review149-3)',
  (start, date, basis, entitlement, presence, status) => {
    const { inNz, trip } = comparisonStarts[start];
    const base = australianDraft({
      australianBasis: basis,
      firstAustralianResidentVisaOn: '2019-01-01',
    });
    const draft: NzDraft = {
      ...base,
      answers: {
        ...base.answers,
        trips: [...base.answers.trips!, ...(trip ? [trip] : [])],
        resident: {
          ...base.answers.resident,
          travel: { currentlyInNz: inNz },
        },
      },
    };
    const linked = linkedResultDraft(nz, '#draft=' + encodeDraft(nz, draft))!
      .draft as NzDraft;
    const knobs = { ...nz.whatif.initial(linked), date };
    expect(nz.whatif.validate(linked, knobs)).toEqual({});
    expect(
      outcome(nz.whatif.apply(linked, knobs), 'NZ-CITIZENSHIP'),
    ).toMatchObject({
      status,
      checks: {
        'NZ-P3-1-STATUS': entitlement,
        'NZ-P3-1-PRESENCE': presence,
      },
    });
  },
);

// Every pathway that reads where the applicant is (review149-4): moving
// only the comparison date by one day, with no trip near it, keeps the
// conclusion.
const religiousAnswers = {
  inNz: true,
  holdsQualifyingWorkVisa: true,
  compliantVisaYears: 3,
  qualifyingTrainingOrWorkYears: 5,
  eligibleSponsorAndLongTermNeed: 'accepted',
  sponsorshipUndertaking: true,
  qualifyingReligiousDutiesAndOffer: true,
  offerYears: 5,
  welfareSinceWorkVisa: 'none',
} as const;
const locationReaders: [string, string, () => NzDraft, string?][] = [
  // resident.travel.currentlyInNz
  ['citizenship', 'NZ-CITIZENSHIP', citizenshipDraft],
  ['permanent resident visa', 'NZ-PRV', () => residentDraft()],
  [
    'travel conditions',
    'NZ-TRAVEL',
    () => ({
      ...citizenshipDraft(),
      goals: ['travel'],
      answers: {
        dateOfBirth: '1990-01-01',
        firstArrival: '2026-11-23',
        residentVisa: { granted: '2026-11-23', category: 'general' },
        trips: [],
        resident: {
          travel: {
            grantLocation: 'onshore',
            currentlyInNz: true,
            restrictedEntry: false,
            action: 'initial',
            passportCoversInitialConditions: true,
          },
        },
        common: { requiredFeePaid: true },
      },
    }),
  ],
  // common.residenceFiling.filingFromOverseas
  ['residence filing (partner)', 'NZ-P7', () => partnerDraft({})],
  // family.religious.inNz, with the common filing location left blank
  [
    'religious worker',
    'NZ-P10',
    () => ({
      ...partnerDraft({}),
      goals: ['religious'],
      answers: {
        dateOfBirth: '1990-01-01',
        common: {
          ...partnerCommon,
          residenceFiling: {
            ...partnerCommon.residenceFiling,
            filingFromOverseas: undefined,
          },
        },
        family: { religious: religiousAnswers },
      },
    }),
    'NZ-P10-1',
  ],
];
test.each(locationReaders)(
  'moving the comparison date by one day keeps the %s conclusion (review149-4)',
  (_, id, make, keyCheck) => {
    const draft = make();
    const before = outcome(draft, id);
    if (keyCheck) expect(before.checks[keyCheck]).toBe('MET');
    const linked = linkedResultDraft(nz, '#draft=' + encodeDraft(nz, draft))!
      .draft as NzDraft;
    const knobs = { ...nz.whatif.initial(linked), date: '2026-11-24' };
    expect(nz.whatif.validate(linked, knobs)).toEqual({});
    const after = outcome(nz.whatif.apply(linked, knobs), id);
    expect(after.status).toBe(before.status);
    expect(after.checks).toEqual({
      ...before.checks,
      ...(draft.answers.common?.evidence?.policeCountriesComplete && {
        'NZ-C2-POLICE': 'UNKNOWN',
      }),
    });
  },
);

test('the comparison page reassesses an Australian permanent resident on a trip planned past the projected date (review149-2)', () => {
  // First resident visa on arrival 2022-10-01, in New Zealand on
  // 2026-11-23, abroad from 2027-05-20 to 2027-06-02. Presence is met from
  // 2027-05-29, but the visa expires on departure (SRC-575): the earliest
  // date is the return, and a day abroad is open (PD-470).
  const base = australianDraft({
    australianBasis: 'australian-permanent-resident',
    firstAustralianResidentVisaOn: '2022-10-01',
  });
  const draft: NzDraft = {
    ...base,
    answers: {
      ...base.answers,
      residentVisa: { granted: '2022-10-01', category: 'general' },
      trips: [{ departed: '2027-05-20', returned: '2027-06-02' }],
    },
  };
  expect(outcome(draft, 'NZ-CITIZENSHIP')).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2027-06-02',
  });
  // From the result page into the comparison page, moving only the date.
  const linked = linkedResultDraft(nz, '#draft=' + encodeDraft(nz, draft))!
    .draft as NzDraft;
  const on = (date: string) => {
    const knobs = { ...nz.whatif.initial(linked), date };
    expect(nz.whatif.validate(linked, knobs)).toEqual({});
    return outcome(nz.whatif.apply(linked, knobs), 'NZ-CITIZENSHIP');
  };
  // The planned departure day is still in New Zealand; presence falls
  // short, and the projection again skips the trip.
  expect(on('2027-05-20')).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2027-06-02',
  });
  expect(on('2027-05-29')).toMatchObject({
    status: 'UNKNOWN',
    checks: { 'NZ-P3-1-STATUS': 'UNKNOWN', 'NZ-P3-1-PRESENCE': 'MET' },
  });
  expect(on('2027-06-02')).toMatchObject({
    status: 'MET',
    checks: { 'NZ-P3-1-STATUS': 'MET' },
  });
});

test('an earlier yes-or-no Australian answer reads back unanswered', () => {
  const old = australianDraft({ australianBasis: true });
  const link = Buffer.from(
    JSON.stringify({ country: 'nz', v: 1, draft: old }),
  ).toString('base64url');
  const read = decodeDraft(nz, link)!;
  expect(read).toBeDefined();
  expect(read.answers.resident!.citizenship).not.toHaveProperty(
    'australianBasis',
  );
  expect(
    nz.restoreStoredDraft!(old).answers.resident!.citizenship,
  ).not.toHaveProperty('australianBasis');
});

test('protection order answers and results name an order made against the applicant', () => {
  for (const value of [
    'protection-order-in-force',
    'protection-order-discharged',
  ]) {
    expect(t(`nz.o.${value}` as TranslationKey)).toContain('针对你本人');
    expect(t(`nz.o.${value}` as TranslationKey, 'en')).toContain('against you');
  }
  expect(t('nz.h.citizenshipCharacter' as TranslationKey)).toContain(
    '受保护的一方',
  );
  const draft = citizenshipDraft();
  const html = render(
    <ResultView country={nz} result={nz.run(draft, 'en')} draft={draft} />,
    'en',
  );
  expect(html).toContain('protection orders made against the applicant');
});

test('an older protection order answer in a local draft or saved scenario is asked again', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const draft = citizenshipDraft();
  const old = {
    ...draft,
    answers: {
      ...draft.answers,
      resident: {
        ...draft.answers.resident,
        citizenship: { ...citizenship, character: 'protection-order' },
      },
    },
  };
  storage.set('nz-immigration-draft-v1', JSON.stringify(old));
  storage.set(
    'nz-immigration-scenarios-v1',
    JSON.stringify([
      { id: 'a', name: 'old', savedAt: '2026-11-01', draft: old },
    ]),
  );
  for (const restored of [
    draftStorage(nz).draft!,
    readScenarios(nz).scenarios[0].draft,
  ]) {
    expect(restored.answers.resident!.citizenship).not.toHaveProperty(
      'character',
    );
    expect(outcome(restored, 'NZ-CITIZENSHIP').checks['NZ-P3-3']).toBe(
      'UNKNOWN',
    );
  }
  // The stored draft is written back without the old answer.
  expect(storage.get('nz-immigration-draft-v1')).not.toContain(
    '"protection-order"',
  );
});

test('travel without a chosen action asks for it instead of assessing a first entry (RV3.5)', () => {
  // Granted onshore on 2026-09-01, overseas from 2026-11-01 until a planned
  // return on 2026-12-15. RV3.5(b) needs a first resident day 12 months
  // before the variation application, so the ordinary basis cannot be met.
  const draft: NzDraft = {
    version: 1,
    step: 0,
    completed: true,
    simulationDate: '2026-11-23',
    goals: ['travel'],
    answers: {
      dateOfBirth: '1990-01-01',
      firstArrival: '2025-01-01',
      residentVisa: { granted: '2026-09-01', category: 'general' },
      trips: [{ departed: '2026-11-01', returned: '2026-12-15' }],
      resident: {
        travel: {
          grantLocation: 'onshore',
          currentlyInNz: false,
          restrictedEntry: false,
          firstEntryClass: 'standard',
          passportCoversInitialConditions: true,
          variationBasis: 'ordinary',
        },
        prv: residentDraft().answers.resident!.prv,
      },
      common: residentDraft().answers.common,
    },
  };
  expect(outcome(draft, 'NZ-TRAVEL')).toMatchObject({
    status: 'UNKNOWN',
    earliestDate: undefined,
    checks: { 'NZ-P1-ACTION': 'UNKNOWN' },
  });
  const variation = structuredClone(draft);
  variation.answers.resident!.travel!.action = 'variation';
  expect(outcome(variation, 'NZ-TRAVEL').status).toBe('NOT_MET');
});

test('moving the comparison date reopens Tier 2 months counted for the original window (SR5.15)', () => {
  // SR5.15: 24 qualifying months within the 30 months before the
  // application. Work from 2024-11-23 for 24 months fills the window on
  // 2026-11-23; on 2027-11-23 only 18 of those months are in the window.
  const draft: NzDraft = {
    ...residentDraft(),
    goals: ['green'],
    answers: {
      dateOfBirth: '1971-11-23',
      skilled: {
        feeBand: 'B',
        job: {
          occupationCode: '712111',
          genuineOfferInNZ: true,
          employerCompliant: true,
          accreditedAtApplication: true,
          guaranteedWeeklyHours: 30,
          contract: 'fixed',
          contractMonths: 12,
          hourlyPay: 41.09,
          occupationMatch: true,
        },
        green: {
          tier: 'work',
          rowRequirementsVerified: true,
          accrualStarted: '2024-11-23',
          distinctMonthsAndEarningsVerified: true,
          periods: [
            {
              kind: 'tier2',
              monthsInWindow: 24,
              occupationCode: '712111',
              visa: 'work',
              accrualStarted: '2024-11-23',
              minimumHourlyPay: 41.09,
              guaranteedWeeklyHours: 30,
              occupationRequirementsVerified: true,
            },
          ],
        },
      },
      common: partnerCommon,
    },
  };
  const months = (d: NzDraft) =>
    pathways(d)
      .find((path) => path.id === 'NZ-GREEN-LIST')!
      .checks.find((c) => c.id === 'NZ-P5-3')!.status;
  expect(months(draft)).toBe('MET');
  const knobs = nz.whatif.initial(draft);
  expect(months(nz.whatif.apply(draft, knobs))).toBe('MET');
  const later = nz.whatif.apply(draft, { ...knobs, date: '2027-11-23' });
  expect(months(later)).toBe('UNKNOWN');
  expect(nz.whatif.validate(later, { ...knobs, date: '2027-11-23' })).toEqual(
    {},
  );
  expect(draft.answers.skilled?.green?.periods).toHaveLength(1);
});

// review128-1: the same moved window for the care sector, and with the
// original verification answered either way.
test.each([true, false])(
  'moving the comparison date reopens the months verified for the original window (%s)',
  (distinctMonthsAndEarningsVerified) => {
    const status = (d: NzDraft, path: string, id: string) =>
      pathways(d)
        .find((p) => p.id === path)!
        .checks.find((c) => c.id === id)!.status;
    const green = structuredClone(
      nz.whatif.apply(
        {
          ...residentDraft(),
          goals: ['green'],
          answers: {
            dateOfBirth: '1971-11-23',
            skilled: {
              feeBand: 'B',
              green: {
                tier: 'work',
                distinctMonthsAndEarningsVerified,
                periods: [{ kind: 'tier2', monthsInWindow: 24 }],
              },
            },
          },
        },
        { ...nz.whatif.initial(residentDraft()), date: '2027-11-23' },
      ),
    );
    expect(status(green, 'NZ-GREEN-LIST', 'NZ-P5-3')).toBe('UNKNOWN');
    const care: NzDraft = {
      ...residentDraft(),
      goals: ['sector'],
      answers: {
        dateOfBirth: '1971-11-23',
        skilled: {
          feeBand: 'C',
          sector: {
            category: 'care',
            distinctMonthsAndEarningsVerified,
            periods: [{ kind: 'care', monthsInWindow: 24 }],
          },
        },
      },
    };
    const moved = nz.whatif.apply(care, {
      ...nz.whatif.initial(care),
      date: '2027-11-23',
    });
    expect(status(moved, 'NZ-SECTOR', 'NZ-P6-WORK')).toBe('UNKNOWN');
    expect(
      care.answers.skilled?.sector?.distinctMonthsAndEarningsVerified,
    ).toBe(distinctMonthsAndEarningsVerified);
  },
);

test('older local drafts, saved scenarios and links keep a provided police certificate to be confirmed', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  // The questions as they were before task 128, answered "yes" and 0. A
  // certificate issued on 2026-04-01 would be more than 6 months old on
  // 2026-11-23 (R5.95.1(b)), and the old question allowed that answer.
  const draft = partnerDraft({});
  const old = {
    ...draft,
    answers: {
      ...draft.answers,
      family: {
        partner: {
          ...sponsor,
          timesActedAsPartner: undefined,
          previousSuccessfulApplications: 0,
          sponsorPoliceEvidence: true,
        },
      },
    },
  };
  storage.set('nz-immigration-draft-v1', JSON.stringify(old));
  storage.set(
    'nz-immigration-scenarios-v1',
    JSON.stringify([
      { id: 'a', name: 'old', savedAt: '2026-11-01', draft: old },
    ]),
  );
  const link = Buffer.from(
    JSON.stringify({ country: 'nz', v: 1, draft: old }),
  ).toString('base64url');
  const restored = [
    draftStorage(nz).draft!,
    readScenarios(nz).scenarios[0].draft,
    decodeDraft(nz, link)!,
  ];
  const answer = (d: NzDraft, partner: object) => ({
    ...d,
    answers: {
      ...d.answers,
      family: { partner: { ...d.answers.family!.partner!, ...partner } },
    },
  });
  for (const d of restored) {
    const partner = d.answers.family!.partner!;
    expect(partner.sponsorPoliceCertificates).toBe('provided-unconfirmed');
    expect(partner).not.toHaveProperty('sponsorPoliceEvidence');
    expect(nz.activeAnswers!(d).answers.family!.partner).not.toHaveProperty(
      'previousSuccessfulApplications',
    );
    expect(outcome(d, 'NZ-P7').checks['NZ-P7-2']).toBe('UNKNOWN');
    // Sharing again keeps the answer.
    expect(
      decodeDraft(nz, encodeDraft(nz, d))!.answers.family!.partner!
        .sponsorPoliceCertificates,
    ).toBe('provided-unconfirmed');
    // A new count alone leaves the validity to be confirmed.
    const counted = answer(d, { timesActedAsPartner: 0 });
    expect(outcome(counted, 'NZ-P7')).toMatchObject({
      status: 'UNKNOWN',
      earliestDate: undefined,
      checks: { 'NZ-P7-2': 'UNKNOWN' },
    });
    expect(
      outcome(
        answer(counted, { sponsorPoliceCertificates: 'provided' }),
        'NZ-P7',
      ),
    ).toMatchObject({ status: 'MET', earliestDate: '2026-11-23' });
  }
  expect(
    JSON.parse(storage.get('nz-immigration-draft-v1')!).answers.family.partner
      .sponsorPoliceCertificates,
  ).toBe('provided-unconfirmed');
});

test('the sponsor police hint follows R5.95.1(b)–(c)', () => {
  // R5.95.1(b): certificates less than 6 months old, for countries of 12
  // months or more in the last ten years since 17; (c): an officer with
  // reason to suspect the character requirement is not met may ask for any
  // country of 12 months or more since 17.
  const zh = t('nz.h.sponsorPoliceCertificates', 'zh-CN');
  const en = t('nz.h.sponsorPoliceCertificates', 'en');
  for (const text of ['6 个月', '10 年', '17 岁', '12 个月', '有理由怀疑'])
    expect(zh).toContain(text);
  for (const text of [
    'less than 6 months old',
    'last 10 years',
    'age 17',
    '12 months',
    'reason to suspect',
  ])
    expect(en).toContain(text);
  expect(t('nz.o.sponsorPolice.provided', 'zh-CN')).toContain('有效期内');
  expect(t('nz.o.sponsorPolice.provided', 'en')).toContain('in date');
  expect(t('nz.o.sponsorPolice.provided-unconfirmed', 'zh-CN')).toContain(
    '有效期',
  );
  expect(t('nz.o.sponsorPolice.provided-unconfirmed', 'en')).toContain(
    'in date',
  );
});

storedReadbackCases(nz, citizenshipDraft, {
  'the trips list is an object': (draft) => {
    (draft.answers as Record<string, unknown>).trips = {};
  },
  'a goal is unknown': (draft) => {
    draft.goals = ['citizenship', 'x'];
  },
  // recheck 85: cohabitation months stored as a string
  'the cohabitation months are a string': (draft) => {
    const answers = draft.answers as Record<string, Record<string, unknown>>;
    const resident = answers.resident;
    resident.travel = {
      ...(resident.travel as object),
      genuineCohabitationMonths: '18',
    };
  },
});
