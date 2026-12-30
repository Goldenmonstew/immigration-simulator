import { readFileSync } from 'node:fs';
import { isValidElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { storedReadbackCases } from './readback-cases';
import type { CountryPathway } from '@uk-immigration/engine';
import { canadaFull2026_11 } from '@uk-immigration/policy-data';
import CanadaPage from '../app/canada/page';
import CanadaPolicyPage from '../app/canada/policy/page';
import CanadaSimulatePage from '../app/canada/simulate/page';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import Home from '../app/page';
import sitemap from '../app/sitemap';
import { ResultView } from '../components/result-view';
import { SiteShell } from '../components/site-shell';
import { WhatIfView } from '../components/whatif-lab';
import { t, type TranslationKey } from '../i18n';
import { en } from '../i18n/en';
import { LocaleContext } from '../i18n/locale';
import { zhCN } from '../i18n/zh-CN';
import { canadaRequest, type CanadaDraft } from '../lib/canada-draft';
import {
  canadaGoals,
  canadaSteps,
  fieldText,
  type CanadaField,
} from '../lib/canada-fields';
import { canadaModule as ca } from '../lib/canada-module';
import { earliestLabelFor } from '../lib/country-module';
import { gapRules } from '../lib/gap-summary';
import { readPageResult } from '../lib/page-result';
import { decodeDraft, encodeDraft } from '../lib/share';
import { sourceUrls } from '../lib/sources';
import { draftStorage } from '../lib/storage';
import { ukModule } from '../lib/uk-module';

const render = (node: React.ReactNode, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );

const navigation = vi.hoisted(() => ({ pathname: null as string | null }));
vi.mock('next/navigation', async (original) => ({
  ...(await original<typeof import('next/navigation')>()),
  usePathname: () => navigation.pathname,
}));

// Keep each rendered input's change handler so a test can type into it.
type Change = (event: { target: { value: string } }) => void;
const inputs = new Map<string, Change>();
vi.mock('../app/simulate/field', async (original) => {
  const { Field } = await original<typeof import('../app/simulate/field')>();
  return {
    Field: (props: Parameters<typeof Field>[0]) => {
      if (isValidElement<{ onChange: Change }>(props.children))
        inputs.set(props.id, props.children.props.onChange);
      return <Field {...props} />;
    },
  };
});

function form(
  draft: CanadaDraft,
  update: (patch: Partial<CanadaDraft>) => void = () => {},
  errors = ca.validateStep(draft),
) {
  inputs.clear();
  return render(CanadaSimulatePage().props.children({ draft, errors, update }));
}

// Became PR in 2020, then lived abroad from 2021 to mid-2025.
function residencyDraft(): CanadaDraft {
  return {
    ...ca.createDraft(),
    step: 2,
    completed: true,
    simulationDate: '2026-11-24',
    goals: ['CA-RESIDENCY'],
    answers: {
      permanentResident: '2020-01-10',
      trips: [{ departed: '2021-01-04', returned: '2025-06-01' }],
      residence: {
        prStatus: 'valid',
        prConditionsFulfilled: true,
        prDays: { credits: [], exclusions: [] },
        humanitarianRelief: 'none',
      },
    },
  };
}

const pathway = (draft: CanadaDraft, id: string) =>
  ca.run(draft, 'zh-CN').columns[0].pathways.find((item) => item.id === id)!;

test.each(['zh-CN', 'en'] as const)(
  'Canada home links to the questionnaire and sources in %s',
  (locale) => {
    const html = render(<CanadaPage />, locale);
    expect(html).toContain(t('ca.title', locale));
    expect(html).toContain('href="/canada/simulate"');
    expect(html).toContain('href="/canada/policy"');
    expect(render(<Home />, locale)).toContain(t('hub.ca.desc', locale));
  },
);

test('all five Canada pages are exported in the offline and sitemap lists', async () => {
  const offline = await offlinePages().json();
  const paths = sitemap().map(({ url }) => new URL(url).pathname);
  for (const path of [
    '/canada',
    '/canada/simulate',
    '/canada/result',
    '/canada/whatif',
    '/canada/policy',
  ]) {
    expect(offline).toContain(path);
    expect(paths).toContain(path);
  }
});

test('every question, option, section and step has Chinese and English text', () => {
  const keys = new Set<string>();
  const walk = (field: CanadaField) => {
    keys.add(`ca.field.${field.label}`);
    if (field.type === 'choice' || field.type === 'extension')
      for (const option of field.options)
        keys.add(`ca.option.${field.set}.${option}`);
    if (field.type === 'boolean' && field.notRequired)
      keys.add(`ca.option.${field.label}.not-required`);
    if (field.type === 'group' || field.type === 'list')
      field.fields.forEach(walk);
    if (field.type === 'routes') walk(field.field);
  };
  for (const step of canadaSteps) {
    keys.add(`ca.step.${step.title}`);
    for (const section of step.sections) {
      keys.add(`ca.section.${section.id}`);
      section.fields.forEach(walk);
    }
  }
  for (const goal of canadaGoals) keys.add(`ca.goal.${goal}`);
  for (const answer of ['filed', 'not-required', 'not-filed', 'uncertain'])
    keys.add(`ca.option.taxAnswer.${answer}`);
  for (const key of keys) {
    expect(zhCN[key as TranslationKey], key).toMatch(/\S/);
    expect(en[key as TranslationKey], key).toMatch(/\S/);
  }
});

test('every questionnaire step renders for all routes in English', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    goals: canadaGoals,
    answers: {
      pnp: { stream: 'ontario-workforce', mode: 'enhanced' },
      family: { quebec: true },
    },
  };
  for (const { step, title } of canadaSteps) {
    const html = render(
      CanadaSimulatePage().props.children({
        draft: { ...draft, step },
        errors: {},
        update: () => {},
      }),
      'en',
    );
    for (const section of canadaSteps[step].sections)
      expect(html, title).toContain(t(`ca.section.${section.id}`, 'en'));
    expect(html).not.toMatch(/[㐀-鿿]/);
  }
});

test('step validation requires a route and dates, then checks rows, groups and numbers', () => {
  const fresh = ca.createDraft();
  expect(ca.validateStep({ ...fresh, simulationDate: '' })).toEqual({
    'ca-simulationDate': 'ca.error.date',
    'ca-goals': 'ca.error.goals',
  });
  expect(ca.validateStep(residencyDraft())).toEqual({});
  const draft = residencyDraft();
  expect(
    ca.validateStep({
      ...draft,
      step: 1,
      answers: {
        ...draft.answers,
        trips: [
          { departed: '2024-02-10', returned: '2024-01-10' },
          {} as never,
        ],
        residence: {
          ...draft.answers.residence,
          enforcement: { laterFoundCompliant: true } as never,
        },
      },
    }),
  ).toEqual({
    'ca-trips-0-returned': 'ca.error.order',
    'ca-trips-1-departed': 'ca.error.required',
    'ca-trips-1-returned': 'ca.error.required',
    'ca-residence-enforcement-decisionDate': 'ca.error.required',
  });
  expect(
    ca.validateStep({
      ...draft,
      step: 7,
      goals: ['CA-EE-CEC'],
      answers: {
        express: {
          round: { date: '2026-11-01', confirmedCrs: 480.5 },
          primary: { levels: { speaking: 13 } },
          workHistory: [
            {
              from: '2024-01-01',
              to: '2024-12-31',
              noc: '21231',
              teer: 1,
              dailyHours: [0, 8, 8, null, null, null, null] as never,
            },
          ],
        },
      },
    }),
  ).toEqual({
    'ca-express-round-confirmedCrs': 'ca.error.integer',
    'ca-express-primary-levels-speaking': 'ca.error.range',
    'ca-express-workHistory-0-dailyHours-3': 'ca.error.required',
  });
});

// review95-1 #5: a required score set is one question with its own error.
test('a blank required score set is reported on its fieldset and cannot be bypassed', () => {
  const id = 'ca-pnp-ontario-language-scores';
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 6,
    simulationDate: '2026-11-24',
    goals: ['CA-PNP'],
    answers: {
      pnp: {
        stream: 'ontario-workforce',
        ontario: { language: { date: '2026-01-01' } as never },
      },
    },
  };
  expect(ca.validateStep(draft)).toEqual({ [id]: 'ca.error.required' });
  const html = form(draft);
  expect(html).toMatch(
    new RegExp(
      `<fieldset id="${id}" [^>]*tabindex="-1" aria-invalid="true" aria-describedby="${id}-error">`,
    ),
  );
  expect(html).toContain(`<p id="${id}-error"`);
  expect(html).toContain(t('ca.error.required'));

  // Four blank scores are no answer at all, in the form and in a share.
  const blank: CanadaDraft = {
    ...draft,
    answers: {
      pnp: {
        stream: 'ontario-workforce',
        ontario: {
          language: {
            date: '2026-01-01',
            scores: [null, null, null, null] as never,
          },
        },
      },
    },
  };
  expect(ca.validateStep(blank)).toEqual({ [id]: 'ca.error.required' });
  expect(ca.decodeDraft({ ...blank, completed: true })).toBeUndefined();
  expect(ca.decodeDraft(blank)?.answers.pnp?.ontario?.language).toEqual({
    date: '2026-01-01',
  });
  const job = {
    from: '2024-01-01',
    to: '2024-12-31',
    noc: '21231',
    teer: 1,
    dailyHours: Array(7).fill(null),
  };
  expect(
    ca.decodeDraft({
      ...draft,
      step: 7,
      goals: ['CA-EE-CEC'],
      answers: { express: { workHistory: [job] } },
    })?.answers.express?.workHistory,
  ).toEqual([{ from: '2024-01-01', to: '2024-12-31', noc: '21231', teer: 1 }]);
});

// review95-1 risk 2: periods and documents cannot end before they start.
test('periods and documents cannot end before they start, and values results stay within the test', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    simulationDate: '2026-11-24',
    goals: ['CA-PNP', 'CA-QC-PSTQ', 'CA-AIP'],
    answers: {
      federal: {
        principal: {
          foreignStays: [
            {
              from: '2024-01-01',
              until: '2023-12-31',
              currentCountry: false,
              certificateIssued: '2024-02-01',
              certificateExpires: '2024-01-31',
            },
          ],
        },
      },
      pnp: { nominationIssued: '2026-06-01', nominationExpires: '2026-05-31' },
      quebec: {
        principalCsqIssued: '2026-06-01',
        principalCsqExpires: '2026-05-31',
        accompanyingCsqs: [
          { status: 'valid', issued: '2026-06-01', expires: '2026-05-31' },
        ],
        principalValues: {
          online: {
            completed: '2026-06-01',
            correctAnswers: 21,
            attempt: 'first',
          },
        },
      },
      atlantic: {
        endorsement: {
          province: 'NS',
          issued: '2026-06-01',
          expires: '2026-05-31',
        },
      },
    },
  };
  expect(ca.validateStep({ ...draft, step: 5 })).toEqual({
    'ca-federal-principal-foreignStays-0-until': 'ca.error.order',
    'ca-federal-principal-foreignStays-0-certificateExpires': 'ca.error.order',
  });
  expect(ca.validateStep({ ...draft, step: 6 })).toEqual({
    'ca-pnp-nominationExpires': 'ca.error.order',
  });
  expect(ca.validateStep({ ...draft, step: 8 })).toEqual({
    'ca-quebec-principalValues-online-correctAnswers': 'ca.error.range',
    'ca-quebec-principalCsqExpires': 'ca.error.order',
    'ca-quebec-accompanyingCsqs-0-expires': 'ca.error.order',
  });
  expect(ca.validateStep({ ...draft, step: 9 })).toEqual({
    'ca-atlantic-endorsement-expires': 'ca.error.order',
  });
  // The same day is allowed.
  const sameDay = structuredClone(draft);
  sameDay.answers.atlantic!.endorsement!.expires = '2026-06-01';
  expect(ca.validateStep({ ...sameDay, step: 9 })).toEqual({});
});

// review95-1 risk 5 and suggestion 3: typed text and the extension date.
test('typed codes drop surrounding spaces and an extension asks for its date', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 6,
    simulationDate: '2026-11-24',
    goals: ['CA-PNP'],
    answers: { pnp: { stream: 'ontario-workforce' } },
  };
  let patch: Partial<CanadaDraft> = {};
  form(draft, (next) => (patch = next));
  inputs.get('ca-pnp-ontario-offerNoc')!({ target: { value: ' 21231 ' } });
  expect(patch.answers?.pnp?.ontario?.offerNoc).toBe('21231');
  inputs.get('ca-pnp-ontario-offerNoc')!({ target: { value: '   ' } });
  expect(patch.answers?.pnp?.ontario).toBeUndefined();

  const extension = 'ca-federal-principal-exam-instructionExtension-until';
  const html = form({
    ...draft,
    step: 5,
    answers: {
      federal: {
        principal: { exam: { instructionExtension: { until: '' } } },
      },
    },
  });
  expect(html).toContain(`${t('ca.field.extensionUntil')} *</label>`);
  expect(html).toMatch(new RegExp(`id="${extension}"[^>]* required=""`));
});

// review95-2 suggestion 2: clearing the last detail of a group marked as
// applying keeps the "applies" answer.
test('an applying group stays applying when its details are cleared', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 6,
    simulationDate: '2026-11-24',
    goals: ['CA-PNP'],
    answers: {
      pnp: {
        stream: 'ontario-workforce',
        // A partly filled group, as the form keeps it.
        ontario: { recentGraduate: { fullTimeYears: 2 } as never },
      },
    },
  };
  let patch: Partial<CanadaDraft> = {};
  form(draft, (next) => (patch = next));
  inputs.get('ca-pnp-ontario-recentGraduate-fullTimeYears')!({
    target: { value: '' },
  });
  expect(patch.answers?.pnp?.ontario).toEqual({ recentGraduate: {} });
  const html = form({ ...draft, answers: patch.answers! });
  expect(html).toContain(t('ca.field.fullTimeYears'));
});

// review95-1 #3 and suggestion 3: labels say what the engine counts.
test('Quebec sponsored groups include the new group and the other labels match the form', () => {
  expect(t('ca.field.sponsoredGroups')).toContain('本次新增');
  expect(t('ca.field.sponsoredGroups', 'en')).toContain('this new');
  // SRC-834 p.28: the total goes in, and the engine divides it by the term.
  expect(t('ca.field.eligibleCanadianAssets')).toContain('总额');
  expect(t('ca.field.eligibleCanadianAssets', 'en')).toContain('Total');
  expect(t('ca.option.applicationClass.family')).toBe('家庭类（Family Class）');
  expect(t('ca.option.applicationClass.family', 'en')).toBe('Family class');
  // Signing on any day but 1 January lists the signing year too.
  expect(t('ca.form.taxYearsHint')).toContain('签署当年');
  expect(t('ca.form.taxYearsHint', 'en')).toContain('signing year');
});

// review95-2 risk 3: a new Quebec undertaking always has at least the new
// group, so the list offers no "no records" answer and an empty list from a
// saved draft or share link counts as unanswered, not as nothing to add.
test('Quebec sponsored groups cannot be confirmed empty', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 10,
    completed: true,
    simulationDate: '2026-11-24',
    goals: ['CA-FAMILY'],
    answers: {
      family: {
        quebec: true,
        multigenerationalDependants: true,
        province: {
          ownHouseholdSize: 1,
          sponsoredGroups: [],
          eligibleCanadianIncome: 1_000_000,
          resourcesSustainable: true,
        },
      },
    },
  };
  const income = (next: CanadaDraft) =>
    pathway(next, 'CA-FAMILY').checks.find(({ id }) => id === 'CA-R78')?.status;
  const unanswered = structuredClone(draft);
  delete unanswered.answers.family!.province!.sponsoredGroups;
  expect(income(unanswered)).toBe('UNKNOWN');
  const decoded = decodeDraft(ca, encodeDraft(ca, draft))!;
  expect(decoded.answers.family?.province).not.toHaveProperty(
    'sponsoredGroups',
  );
  expect(income(decoded)).toBe('UNKNOWN');
  expect(
    income({
      ...draft,
      answers: {
        family: {
          ...draft.answers.family,
          province: {
            ...draft.answers.family!.province,
            sponsoredGroups: [{ adults: 1, children: 0 }],
          },
        },
      },
    }),
  ).toBe('MET');

  const html = form({ ...draft, answers: unanswered.answers });
  const label = t('ca.field.sponsoredGroups');
  const list = html.slice(html.indexOf(`>${label}</legend>`));
  const groups = list.slice(0, list.indexOf('</fieldset>'));
  expect(groups).toContain(t('ca.form.add'));
  expect(groups).not.toContain(t('ca.form.noRecords'));
  // Other lists on the step still offer it.
  expect(html).toContain(t('ca.form.noRecords'));
});

test('a Quebec group can be marked as an earlier undertaking; old drafts keep their result', () => {
  const draft = (
    groups: NonNullable<
      NonNullable<CanadaDraft['answers']['family']>['province']
    >['sponsoredGroups'],
  ): CanadaDraft => ({
    ...ca.createDraft(),
    step: 10,
    completed: true,
    simulationDate: '2026-01-01',
    goals: ['CA-FAMILY'],
    answers: {
      family: {
        quebec: true,
        multigenerationalDependants: true,
        province: {
          submissionDate: '2025-12-31',
          mifiDecision: 'pending',
          ownHouseholdSize: 1,
          sponsoredGroups: groups,
          eligibleCanadianIncome: 79300,
          eligibleCanadianAssets: 0,
          resourcesSustainable: true,
          applications: 1,
        },
      },
    },
  });
  const income = (next: CanadaDraft) =>
    pathway(next, 'CA-FAMILY').checks.find(({ id }) => id === 'CA-R78')!;
  const family = { adults: 1, children: 1 };
  const alone = { adults: 1, children: 0 };
  // Unmarked, as in a draft saved before the question: the lowest total.
  const old = income(draft([family, alone]));
  expect(old.status).toBe('UNKNOWN');
  expect(old.explanation).toContain('按总额最低的算');
  const marked = draft([
    { ...family, earlierUndertaking: true },
    { ...alone, earlierUndertaking: false },
  ]);
  expect(income(marked).status).toBe('NOT_MET');
  expect(income(marked).explanation).toContain('A+B: CAD 79424.');
  // The answer is saved and shared with the rest.
  expect(decodeDraft(ca, encodeDraft(ca, marked))!.answers.family).toEqual(
    marked.answers.family,
  );
  expect(form(marked)).toContain(t('ca.field.earlierUndertaking'));
});

test('drafts round-trip in their envelope and reject malformed answers', () => {
  const draft: CanadaDraft = {
    ...residencyDraft(),
    goals: ['CA-RESIDENCY', 'CA-PNP'],
    answers: {
      ...residencyDraft().answers,
      federal: {
        applications: { 'CA-PNP': { filedOn: '2026-10-01', signed: true } },
        principal: { exam: { instructionExtension: { until: '2026-12-01' } } },
        members: [{ relationship: 'child', accompanying: false }],
      },
      pnp: {
        stream: 'ontario-workforce',
        mode: 'base',
        ontario: {
          recentGraduate: false,
          language: { date: '2026-01-01', scores: [7, 7, 8, 9] },
        },
      },
    },
  };
  const encoded = encodeDraft(ca, draft);
  expect(decodeDraft(ca, encoded)).toEqual(draft);
  expect(decodeDraft(ukModule, encoded)).toBeUndefined();
  expect(decodeDraft(ca, encodeDraft(ukModule, ukModule.createDraft()))).toBe(
    undefined,
  );
  // Unknown keys are dropped; typed answers are kept.
  expect(
    ca.decodeDraft({ ...draft, extra: 1, answers: { ...draft.answers, x: 1 } }),
  ).toEqual(draft);
  for (const bad of [
    null,
    { ...draft, version: 2 },
    { ...draft, step: 42 },
    { ...draft, goals: ['CA-MADE-UP'] },
    { ...draft, answers: { trips: 'none' } },
    { ...draft, answers: { residence: { prStatus: 'maybe' } } },
    { ...draft, answers: { residence: { prConditionsFulfilled: 'yes' } } },
    {
      ...draft,
      answers: { federal: { applications: { 'CA-RESIDENCY': {} } } },
    },
    // A finished draft must pass every step it shows.
    { ...draft, answers: { trips: [{ departed: '2024-01-01' }] } },
  ])
    expect(ca.decodeDraft(bad)).toBeUndefined();
});

// review95-1 #2: answers left on hidden steps, groups or routes stay local.
// Task 148 (SRC-273j): Stream 3 professional-order French documents are a
// new evidence option with two new fields; drafts and share links saved
// before it keep their French answers unchanged.
test('Québec professional-order French documents round-trip and older drafts read back unchanged', () => {
  const french = {
    evidence: 'professional-order',
    orderDocument: 'regular-licence',
    documentDate: '2026-01-01',
    licenceIssued: '2024-01-01',
  } as const;
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 0,
    simulationDate: '2026-11-24',
    goals: ['CA-QC-PSTQ'],
    answers: {
      quebec: {
        stream: 'regulated',
        feer: 3,
        invited: '2026-08-01',
        accepted: '2026-08-31',
        filed: '2026-10-30',
        accompanyingPartner: false,
        french,
      },
    },
  };
  expect(decodeDraft(ca, encodeDraft(ca, draft))).toEqual(draft);
  expect(
    pathway(draft, 'CA-QC-PSTQ').checks.find(({ id }) => id === 'CA-R64')
      ?.status,
  ).toBe('MET');
  const older: CanadaDraft = {
    ...draft,
    answers: {
      quebec: {
        ...draft.answers.quebec,
        french: { evidence: 'approved-test', testDate: '2025-01-01' },
      },
    },
  };
  expect(decodeDraft(ca, encodeDraft(ca, older))).toEqual(older);
  expect(
    ca.decodeDraft({
      ...draft,
      answers: {
        quebec: {
          ...draft.answers.quebec,
          french: { ...french, orderDocument: 'amf-permit' },
        },
      },
    }),
  ).toBeUndefined();
  expect(t('ca.option.qcOrderDocument.other')).toContain('AMF');
  expect(t('ca.option.qcOrderDocument.other', 'en')).toContain('AMF');
  // review148-1 #1: a share saved before the issue date question reopens
  // with the date unanswered, so the licence awaits it.
  const withoutIssue = {
    evidence: french.evidence,
    orderDocument: french.orderDocument,
    documentDate: french.documentDate,
  };
  const beforeIssue: CanadaDraft = {
    ...draft,
    answers: { quebec: { ...draft.answers.quebec, french: withoutIssue } },
  };
  const reopened = decodeDraft(ca, encodeDraft(ca, beforeIssue))!;
  expect(reopened).toEqual(beforeIssue);
  expect(
    pathway(reopened, 'CA-QC-PSTQ').checks.find(({ id }) => id === 'CA-R64')
      ?.status,
  ).toBe('UNKNOWN');
  // review148-2 #1: a licence with no expiry date is answered explicitly;
  // drafts without that answer keep their earlier result.
  const lifelong: CanadaDraft = {
    ...draft,
    answers: {
      quebec: {
        ...draft.answers.quebec,
        french: {
          evidence: 'professional-order',
          orderDocument: 'regular-licence',
          licenceIssued: '2024-01-01',
          licenceNoExpiry: true,
        },
      },
    },
  };
  expect(decodeDraft(ca, encodeDraft(ca, lifelong))).toEqual(lifelong);
  expect(
    pathway(lifelong, 'CA-QC-PSTQ').checks.find(({ id }) => id === 'CA-R64')
      ?.status,
  ).toBe('MET');
  // review148-3 risk 2: an entered expiry date hides the "no expiry date"
  // answer, which is then dropped from the assessment and the share.
  const both: CanadaDraft = {
    ...lifelong,
    answers: {
      quebec: {
        ...lifelong.answers.quebec,
        french: {
          ...lifelong.answers.quebec!.french,
          documentDate: '2024-10-29',
        },
      },
    },
  };
  expect(
    decodeDraft(ca, encodeDraft(ca, both))?.answers.quebec?.french,
  ).not.toHaveProperty('licenceNoExpiry');
  expect(
    pathway(both, 'CA-QC-PSTQ').checks.find(({ id }) => id === 'CA-R64')
      ?.status,
  ).toBe('NOT_MET');
  const frenchStep = canadaSteps.find(({ sections }) =>
    sections.some(({ id }) => id === 'qcFrench'),
  )!.step;
  expect(form({ ...both, step: frenchStep })).not.toContain(
    'id="ca-quebec-french-licenceNoExpiry"',
  );
  expect(form({ ...lifelong, step: frenchStep })).toContain(
    'id="ca-quebec-french-licenceNoExpiry"',
  );
  // Suggestion: the OQLF options name a passed test.
  expect(t('ca.option.qcOrderDocument.oqlf-order')).toContain('通过');
  expect(t('ca.option.qcOrderDocument.oqlf-order', 'en')).toContain('passing');
  // Suggestion: the comparison page notes that scores do not apply.
  const html = render(
    <WhatIfView country={ca} draft={{ ...draft, completed: true }} />,
  );
  expect(html).toContain(t('ca.whatif.qcFrenchOrderDocument'));
  expect(html).not.toMatch(/<input[^>]*id="ca-whatif-qc-french"/);
});

// Task 158 #2 (SRC-660 §6.5.7.3): an accepted French-language secondary
// diploma counts as level 9, so its score questions are hidden. Older drafts
// and share links with scores keep the diploma answer; the hidden scores are
// neither assessed nor shared, and the comparison page shows no score input.
test('Québec French diploma hides scores in assessment and links while local drafts retain them', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 0,
    simulationDate: '2026-11-24',
    goals: ['CA-QC-PSTQ'],
    answers: {
      quebec: {
        stream: 'high',
        feer: 2,
        invited: '2026-08-01',
        accepted: '2026-08-31',
        filed: '2026-10-30',
        accompanyingPartner: false,
        french: { evidence: 'accepted-education' },
      },
    },
  };
  const r64 = (d: CanadaDraft) =>
    pathway(d, 'CA-QC-PSTQ').checks.find(({ id }) => id === 'CA-R64')?.status;
  expect(decodeDraft(ca, encodeDraft(ca, draft))).toEqual(draft);
  expect(r64(draft)).toBe('MET');
  const older: CanadaDraft = {
    ...draft,
    answers: {
      quebec: {
        ...draft.answers.quebec,
        french: {
          evidence: 'accepted-education',
          listening: 4,
          speaking: 4,
          reading: 3,
          writing: 3,
        },
      },
    },
  };
  expect(
    decodeDraft(ca, encodeDraft(ca, older))?.answers.quebec?.french,
  ).toEqual({ evidence: 'accepted-education' });
  expect(ca.decodeDraft(older)).toEqual(older);
  expect(canadaRequest(older, 'zh-CN').quebec?.french).toEqual({
    evidence: 'accepted-education',
  });
  // Generated by the origin/main encoder and its Canadian active-answer filter
  // at b99862cd, when all four scores were still shared.
  const legacyLink =
    'eyJjb3VudHJ5IjoiY2EiLCJ2IjoxLCJkcmFmdCI6eyJ2ZXJzaW9uIjoxLCJzdGVwIjowLCJjb21wbGV0ZWQiOmZhbHNlLCJzaW11bGF0aW9uRGF0ZSI6IjIwMjYtMTEtMjQiLCJnb2FscyI6WyJDQS1RQy1QU1RRIl0sImFuc3dlcnMiOnsicXVlYmVjIjp7InN0cmVhbSI6ImhpZ2giLCJmZWVyIjoyLCJpbnZpdGVkIjoiMjAyNi0wOC0wMSIsImFjY2VwdGVkIjoiMjAyNi0wOC0zMSIsImZpbGVkIjoiMjAyNi0xMC0zMCIsImFjY29tcGFueWluZ1BhcnRuZXIiOmZhbHNlLCJmcmVuY2giOnsiZXZpZGVuY2UiOiJhY2NlcHRlZC1lZHVjYXRpb24iLCJsaXN0ZW5pbmciOjQsInNwZWFraW5nIjo0LCJyZWFkaW5nIjozLCJ3cml0aW5nIjozfX19fX0';
  expect(
    JSON.parse(Buffer.from(legacyLink, 'base64url').toString()).draft,
  ).toEqual(older);
  const reopened = decodeDraft(ca, legacyLink);
  expect(reopened).toEqual(draft);
  expect(r64(reopened!)).toBe('MET');
  expect(r64(older)).toBe('MET');
  const frenchStep = canadaSteps.find(({ sections }) =>
    sections.some(({ id }) => id === 'qcFrench'),
  )!.step;
  expect(form({ ...older, step: frenchStep })).not.toContain(
    'id="ca-quebec-french-listening"',
  );
  const test: CanadaDraft = {
    ...older,
    answers: {
      quebec: {
        ...older.answers.quebec,
        french: { ...older.answers.quebec!.french, evidence: 'approved-test' },
      },
    },
  };
  const testForm = form({ ...test, step: frenchStep });
  expect(testForm).toContain('id="ca-quebec-french-listening"');
  expect(
    testForm.match(
      /同时递交认可的中学文凭和标准化考试成绩时，请选「认可的考试」/g,
    ),
  ).toHaveLength(2);
  expect(t('ca.field.qcFrenchEvidence', 'en')).toContain(
    'choose “Approved test”',
  );
  expect(testForm).toContain('DELF／DALF 请选择「认可的考试」');
  expect(t('ca.option.qcFrenchEvidence.accepted-education', 'en')).toContain(
    'For DELF or DALF, choose “Approved test”',
  );
  expect(
    r64({
      ...test,
      answers: {
        quebec: {
          ...test.answers.quebec,
          french: { ...test.answers.quebec!.french, testDate: '2026-10-01' },
        },
      },
    }),
  ).toBe('NOT_MET');

  const historical: CanadaDraft = {
    ...older,
    answers: {
      quebec: {
        ...older.answers.quebec,
        completeSelectionApplicationReceived: '2025-07-28',
      },
    },
  };
  expect(r64(historical)).toBe('UNKNOWN');
  const { diplomaFrenchLevel } = canadaFull2026_11.values.quebecSelection.value;
  for (const locale of ['zh-CN', 'en'] as const) {
    const compare = (d: CanadaDraft) =>
      render(
        <WhatIfView country={ca} draft={{ ...d, completed: true }} />,
        locale,
      );
    const current = t('ca.whatif.qcFrenchDiploma', locale).replace(
      '{level}',
      String(diplomaFrenchLevel),
    );
    expect(compare(older)).toContain(current);
    const early = compare(historical);
    expect(early).toContain(t('ca.whatif.qcFrenchDiplomaPending', locale));
    expect(early).not.toContain(current);
    expect(early).not.toMatch(/<input[^>]*id="ca-whatif-qc-french"/);
  }
  // The policy page lists the diploma source and its pending detail.
  const rule = ca.policy.rules[ca.policy.displayedRuleSets[0].id].find(
    ({ id }) => id === 'CA-R64',
  )!;
  expect(rule.pendingDetails).toContain('PD-530');
  expect(rule.sources.map(({ srcId }) => srcId)).toContain('SRC-660');
  expect(rule.sources.map(({ srcId }) => srcId)).toContain('SRC-661');
});

// Task 158 #1 (IRPR ss.117(9)(d), 125(1)(d)): a spouse or partner is asked
// the same prior-application question as a child. Drafts and share links
// saved before it reopen with the question unanswered, so CA-R73 awaits it;
// for a sponsored child the question is hidden, not assessed and not shared.
test('family partner prior-application question covers marriage during processing and round-trips', () => {
  const family = {
    relationship: 'spouse',
    quebec: false,
    genuineAndContinuingRelationship: true,
    marriageRecognizedAndEligible: true,
    // The sponsor married after filing, before becoming a permanent resident.
    // The spouse did not accompany them or undergo examination, and no exception applies.
    partnerPriorExamOrExceptionConfirmed: false,
  } as const;
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 0,
    simulationDate: '2026-11-24',
    goals: ['CA-FAMILY'],
    answers: { dateOfBirth: '1990-01-01', family },
  };
  const r73 = (d: CanadaDraft) =>
    pathway(d, 'CA-FAMILY').checks.find(({ id }) => id === 'CA-R73')?.status;
  expect(decodeDraft(ca, encodeDraft(ca, draft))).toEqual(draft);
  expect(r73(draft)).toBe('NOT_MET');
  const older: CanadaDraft['answers']['family'] = { ...family };
  delete older.partnerPriorExamOrExceptionConfirmed;
  const before = { ...draft, answers: { ...draft.answers, family: older } };
  expect(decodeDraft(ca, encodeDraft(ca, before))).toEqual(before);
  expect(r73(before)).toBe('UNKNOWN');
  expect(
    ca.decodeDraft({
      ...draft,
      answers: {
        ...draft.answers,
        family: { ...family, partnerPriorExamOrExceptionConfirmed: 'yes' },
      },
    }),
  ).toBeUndefined();
  const step = canadaSteps.find(({ sections }) =>
    sections.some(({ id }) => id === 'relationship'),
  )!.step;
  const id = 'id="ca-family-partnerPriorExamOrExceptionConfirmed';
  const questionnaire = form({ ...draft, step });
  expect(questionnaire).toContain(id);
  for (const text of [
    '担保人没有通过以往的永久居民申请取得该身份',
    '从递交 PR 申请到成为永久居民的整个期间始终不属于 IRPR s.1(3) 所称家庭成员',
    '始终仅为婚姻性伴侣',
  ])
    expect(questionnaire).toContain(text);
  const english = t('ca.field.partnerPriorExamOrExceptionConfirmed', 'en');
  for (const text of [
    'The sponsor has no prior application through which they became a permanent resident',
    'the entire period from filing the PR application to becoming a permanent resident',
    'they were only a conjugal partner',
  ])
    expect(english).toContain(text);
  expectCitedPages(
    render(
      <ResultView country={ca} result={ca.run(draft, 'zh-CN')} draft={draft} />,
    ),
    ['IRPR (SRC-261b) ss.1(3)', 'Sponsorship Appeals, ch. 7'],
  );
  const child: CanadaDraft = {
    ...draft,
    answers: {
      ...draft.answers,
      family: { ...family, relationship: 'child' },
    },
  };
  expect(form({ ...child, step })).not.toContain(id);
  expect(
    decodeDraft(ca, encodeDraft(ca, child))?.answers.family,
  ).not.toHaveProperty('partnerPriorExamOrExceptionConfirmed');
  expect(r73(child)).toBe('MET');
});

// Task 148: the result, the child question and the register note (SRC-570)
// follow the same wording of IRPR s.117(9)(d) and its expired public policy.
test('R117(9)(d) wording matches in the result, question and register', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 0,
    simulationDate: '2026-11-24',
    goals: ['CA-FAMILY'],
    answers: { family: { relationship: 'child', quebec: false } },
  };
  const result = pathway(draft, 'CA-FAMILY').checks.find(
    ({ id }) => id === 'CA-R74',
  )!.explanation;
  const note = readFileSync(
    new URL('../../../docs/SOURCES.md', import.meta.url),
    'utf8',
  )
    .split('\n### SRC-570 ')[1]
    .split('\n### ')[0];
  for (const text of [result, note]) {
    expect(text).toContain('不随行家庭成员且未接受检查');
    expect(text).not.toContain('未申报或未接受检查');
    expect(text).toContain(
      '2019-05-31 前收件、且在该日前尚无最终决定的申请，符合时间条件',
    );
    expect(text).not.toContain('当日已结案');
  }
  const question = 'ca.field.priorDisclosureExamOrExceptionConfirmed';
  expect(t(question, 'zh-CN')).toContain(
    '担保人从未申请过永久居民身份（例如出生即为加拿大公民）',
  );
  expect(t(question, 'en')).toContain(
    'The sponsor never applied for permanent residence (for example, a Canadian citizen by birth)',
  );
});

// review148-2 #2: a cited sub-source opens its own page, not the row's
// first URL, on the result page and the policy page.
const citedPages = {
  '(273j':
    'https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/requirements/knowledge-french',
  '(278h':
    'https://www.quebec.ca/immigration/permanente/travailleurs-qualifies/programme-selection-travailleurs-qualifies/exigences/connaissance-francais',
  '(272b': 'https://www.ontario.ca/page/ontario-workforce-priority-stream',
  'IRPR s.61(6)': 'https://laws-lois.justice.gc.ca/eng/XML/SOR-2002-227.xml',
  'IRPR (SRC-261b) ss.1(3)':
    'https://laws-lois.justice.gc.ca/eng/XML/SOR-2002-227.xml',
  'Sponsorship Appeals, ch. 7':
    'https://irb-cisr.gc.ca/en/legal-policy/legal-concepts/Documents/SpoPar07_e.pdf#page=5',
  'Language skills document':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/how/adult-forms-documents.html#language',
  'Check if you are eligible':
    'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-citizenship/adult-minor/who/check-adult-eligibility.html',
} as const;
function expectCitedPages(html: string, keys: (keyof typeof citedPages)[]) {
  const links = [
    ...html.matchAll(/<a href="([^"]+)"[^>]*>(SRC-\d+ [^<]*)<\/a>/g),
  ];
  for (const key of keys) {
    const found = links.filter(([, , text]) => text.includes(key));
    expect(found.length, key).toBeGreaterThan(0);
    for (const [, href, text] of found)
      expect(href, text).toBe(citedPages[key]);
  }
}
test('French evidence, Ontario guidance, IRPR s.61(6) and citizenship citations open their own pages', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 0,
    completed: true,
    simulationDate: '2026-11-24',
    goals: ['CA-QC-PSTQ'],
    answers: { quebec: { stream: 'regulated', feer: 3 } },
  };
  expectCitedPages(
    render(
      <ResultView country={ca} result={ca.run(draft, 'zh-CN')} draft={draft} />,
    ),
    ['(273j', '(278h'],
  );
  const citizenship: CanadaDraft = {
    ...draft,
    goals: ['CA-CITIZENSHIP'],
    answers: { permanentResident: '2020-01-10', trips: [] },
  };
  expectCitedPages(
    render(
      <ResultView
        country={ca}
        result={ca.run(citizenship, 'zh-CN')}
        draft={citizenship}
      />,
    ),
    ['Language skills document', 'Check if you are eligible'],
  );
  expectCitedPages(render(<CanadaPolicyPage />), [
    '(273j',
    '(278h',
    '(272b',
    'IRPR s.61(6)',
    'Language skills document',
    'Check if you are eligible',
  ]);
  // The register lists every page for its source.
  const register = readFileSync(
    new URL('../../../docs/SOURCES.md', import.meta.url),
    'utf8',
  );
  for (const [key, url] of Object.entries(citedPages))
    expect(register, key).toContain(url);
});

// review148-1 suggestion: the questions show the parameter values.
test('Ontario experience and residency credit questions show the hour and age limits', () => {
  for (const locale of ['zh-CN', 'en'] as const) {
    const text = fieldText(t('ca.field.consecutiveOntarioMonths', locale));
    expect(text).toContain('30');
    expect(text).not.toContain('{');
  }
  expect(fieldText(t('ca.field.consecutiveOntarioMonths'))).toContain(
    '每周至少 30 小时',
  );
  expect(fieldText(t('ca.field.lowerOntarioMonths', 'en'))).toContain(
    'lawfully',
  );
  const step = canadaSteps.find(({ sections }) =>
    sections.some(({ id }) => id === 'prDays'),
  )!.step;
  const html = form({ ...residencyDraft(), step });
  expect(html).toContain('未满 22 岁');
  expect(html).not.toContain('{prAccompanyingChildAge}');
});

test('hidden routes and groups stay out of the engine, validation and share links', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 10,
    completed: true,
    simulationDate: '2026-11-24',
    goals: ['CA-FAMILY'],
    answers: {
      // Quebec was answered, a blank group row added, then Quebec turned off.
      family: { quebec: false, province: { sponsoredGroups: [{}] as never } },
      // Partial records left on steps for routes that are no longer chosen.
      trips: [{} as never],
      pnp: {
        stream: 'ontario-workforce',
        ontario: { language: { date: '2026-01-01' } as never },
      },
      express: { invitation: { revoked: true } as never },
      federal: {
        applications: {
          'CA-FAMILY': { signed: true },
          'CA-EE-FSW': { biometricPayers: 1.5 },
        },
      },
    },
  };
  expect(() => ca.run(draft, 'zh-CN')).not.toThrow();
  const active = {
    family: { quebec: false },
    federal: { applications: { 'CA-FAMILY': { signed: true } } },
  };
  expect(ca.activeAnswers?.(draft).answers).toEqual(active);
  // The device keeps the hidden answers so a route chosen again reopens them.
  expect(ca.decodeDraft(draft)).toEqual(draft);
  const shared = decodeDraft(ca, encodeDraft(ca, draft))!;
  expect(shared.answers).toEqual(active);
  expect(() => ca.run(shared, 'zh-CN')).not.toThrow();
  // A deselected route's application no longer blocks step 5.
  for (const step of [4, 5, 10])
    expect(ca.validateStep({ ...draft, step }), String(step)).toEqual({});
  expect(
    ca.validateStep({
      ...draft,
      step: 4,
      goals: ['CA-FAMILY', 'CA-EE-FSW'],
    }),
  ).toEqual({
    'ca-federal-applications-CA-EE-FSW-biometricPayers': 'ca.error.integer',
  });
});

// review95-1 #1: the form asks for a percentage, the engine compares a fraction.
test.each([
  [1, 0.01, 'NOT_MET'],
  [33.33, 0.3333, 'NOT_MET'],
  [33.34, 0.3334, 'MET'],
  [100, 1, 'MET'],
] as const)(
  'an equity share of %s%% reaches the engine as %s',
  (percent, fraction, status) => {
    const draft: CanadaDraft = {
      ...ca.createDraft(),
      simulationDate: '2026-11-24',
      goals: ['CA-PNP'],
      answers: {
        pnp: {
          stream: 'other',
          nomination: 'valid',
          nominationIssued: '2026-06-01',
          nominationExpires: '2027-06-01',
          intendsNominatingProvince: true,
          investment: 'business',
          equityShare: percent,
          equityInvestment: 0,
          activeOngoingManagement: true,
          noRedemptionOption: true,
          capitalInActiveBusinessInNominatingProvince: true,
          investmentExceptionDocumented: true,
        },
        federal: { applications: { 'CA-PNP': { filedOn: '2026-10-01' } } },
      },
    };
    expect(canadaRequest(draft, 'zh-CN').pnp?.equityShare).toBeCloseTo(
      fraction,
      10,
    );
    // The draft and its share link keep the percentage the user entered.
    expect(
      decodeDraft(ca, encodeDraft(ca, draft))?.answers.pnp?.equityShare,
    ).toBe(percent);
    expect(
      pathway(draft, 'CA-PNP').checks.find(({ id }) => id === 'CA-R45')?.status,
    ).toBe(status);
  },
);

// review95-2 risk 1: a percentage cannot state one third exactly, so the
// form says which entry reaches it.
test.each(['zh-CN', 'en'] as const)(
  'the equity share question says how to enter exactly one third in %s',
  (locale) => {
    const draft: CanadaDraft = {
      ...ca.createDraft(),
      step: 6,
      goals: ['CA-PNP'],
      answers: { pnp: { investment: 'business' } },
    };
    const html = render(
      CanadaSimulatePage().props.children({
        draft,
        errors: {},
        update: () => {},
      }),
      locale,
    );
    const hint = t('ca.form.equityShareHint', locale).replace(
      '{percent}',
      '33.34',
    );
    expect(hint).toContain('33.34');
    expect(html).toContain(hint);
  },
);

// SRC-834 pp.39–41: the guide's list, reduced to what is most often miscounted.
test.each([
  ['zh-CN', '稳定满 3 年'],
  ['en', 'stable for 3 years'],
] as const)(
  'the Quebec asset question says which assets count in %s',
  (locale, stable) => {
    const draft: CanadaDraft = {
      ...ca.createDraft(),
      step: 10,
      goals: ['CA-FAMILY'],
      answers: { family: { quebec: true } },
    };
    const html = render(
      CanadaSimulatePage().props.children({
        draft,
        errors: {},
        update: () => {},
      }),
      locale,
    );
    const id = 'ca-family-province-eligibleCanadianAssets';
    expect(html).toMatch(
      new RegExp(`<input id="${id}"[^>]* aria-describedby="${id}-hint"`),
    );
    const hint = html.split(`<p id="${id}-hint"`)[1].split('</p>')[0];
    expect(hint).toContain(stable);
    expect(hint).toContain(
      t('ca.form.canadianAssetsHint', locale).split('{')[0],
    );
  },
);

test('the result lists only chosen routes, with a future date, a met case and a pending case', () => {
  const draft = residencyDraft();
  const result = ca.run(draft, 'zh-CN');
  expect(result.columns[0].pathways.map((item) => item.id)).toEqual([
    'CA-RESIDENCY',
  ]);
  const future = pathway(draft, 'CA-RESIDENCY');
  expect(future).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2027-06-01',
  });
  // The time-only date is shown only when it differs from the outcome.
  expect(future.timeStatus).toBeUndefined();
  // Card and travel document steps are guidance, not missing requirements.
  expect(
    future.checks.map(({ id, status, kind }) => [id, status, kind]),
  ).toEqual([
    ['CA-R01', 'MET', 'requirement'],
    ['CA-R02', 'NOT_MET', 'information'],
    ['CA-R03', 'NOT_MET', 'time'],
    ['CA-R04', 'UNKNOWN', 'information'],
    ['CA-R05', 'UNKNOWN', 'information'],
  ]);

  expect(
    pathway({ ...draft, simulationDate: '2027-12-31' }, 'CA-RESIDENCY'),
  ).toMatchObject({ status: 'MET' });

  // Without the humanitarian answer, the shortfall cannot be settled, and
  // relief could meet the obligation before the projected day (review95-2 #1).
  const { humanitarianRelief, ...residence } = draft.answers.residence!;
  expect(humanitarianRelief).toBe('none');
  const pending = pathway(
    { ...draft, answers: { ...draft.answers, residence } },
    'CA-RESIDENCY',
  );
  expect(pending.status).toBe('UNKNOWN');
  expect(pending.checks.find((check) => check.id === 'CA-R03')?.status).toBe(
    'UNKNOWN',
  );
  expect(pending.timeStatus).toBeUndefined();
  expect(pending.timeEarliestDate).toBeUndefined();
  expect(pending.earliestDate).toBeUndefined();
  expect(pending.pendingDetails).toContain('PD-240');

  expect(
    ca.run({ ...draft, answers: { citizenshipStatus: 'citizen' } }, 'en'),
  ).toMatchObject({
    columns: [],
    shortCircuit: { reason: 'CANADIAN_CITIZENSHIP_STATUS' },
  });
});

// review95-1 #4 and suggestion 2: a met, inapplicable or undated route has no
// time-only rows and no undetermined earliest date.
test('settled and undated routes show no time rows or undetermined date', () => {
  const met = { ...residencyDraft(), simulationDate: '2027-12-31' };
  const never: CanadaDraft = {
    ...residencyDraft(),
    answers: {
      ...residencyDraft().answers,
      residence: { ...residencyDraft().answers.residence, prStatus: 'never' },
    },
  };
  const family: CanadaDraft = {
    ...residencyDraft(),
    goals: ['CA-FAMILY'],
    answers: { residence: { prStatus: 'never' } },
  };
  for (const [draft, id, status] of [
    [met, 'CA-RESIDENCY', 'MET'],
    [never, 'CA-RESIDENCY', 'NOT_APPLICABLE'],
    [family, 'CA-FAMILY', 'UNKNOWN'],
  ] as const) {
    const assessment = pathway(draft, id);
    expect(assessment.status, id).toBe(status);
    expect(assessment.timeStatus).toBeUndefined();
    expect(assessment.timeEarliestDate).toBeUndefined();
    const html = render(
      <ResultView country={ca} result={ca.run(draft, 'zh-CN')} draft={draft} />,
    );
    // The rows, not the "time requirement" label on a check.
    for (const key of [
      'country.timeConditions',
      'country.timeDate',
      'ca.result.earliest',
      'result.earliest',
    ] as const)
      expect(html, `${id} ${key}`).not.toContain(`<dt>${t(key)}</dt>`);
    expect(html).not.toContain(t('ca.result.earliest'));
    const lab = render(<WhatIfView country={ca} draft={draft} />);
    expect(lab).toContain(t('whatif.unchanged'));
    expect(lab).not.toContain(t('ca.result.earliest'));
    expect(lab).not.toContain(t('result.earliest'));
    expect(lab).not.toContain(t('country.timeDate'));
  }
  // A projected date is still shown for a route that will be met.
  expect(
    render(
      <ResultView
        country={ca}
        result={ca.run(residencyDraft(), 'zh-CN')}
        draft={residencyDraft()}
      />,
    ),
  ).toContain(t('ca.result.earliest'));
});

// PR since mid-2023 with no trips; the citizenship day records are unanswered.
function citizenshipDraft(): CanadaDraft {
  return {
    ...ca.createDraft(),
    step: 2,
    completed: true,
    simulationDate: '2026-11-24',
    goals: ['CA-CITIZENSHIP'],
    answers: {
      dateOfBirth: '1990-01-01',
      permanentResident: '2023-06-01',
      trips: [],
      temporaryPeriods: [],
      residence: { prStatus: 'valid' },
    },
  };
}
const withResidence = (
  draft: CanadaDraft,
  residence: NonNullable<CanadaDraft['answers']['residence']>,
): CanadaDraft => ({
  ...draft,
  answers: {
    ...draft.answers,
    residence: { ...draft.answers.residence, ...residence },
  },
});
const timeCheck = (assessment: CountryPathway) =>
  assessment.checks.find((check) => check.kind === 'time')!;
const factRow = (key: TranslationKey, value: string) =>
  `<dt>${t(key)}</dt><dd>${value}</dd>`;

// review95-2 #1: the time row reports the checks labelled as time
// requirements (CA-R03, CA-R08), which count credited and excluded periods,
// so the row and those checks never disagree.
test('the time row follows the time requirement checks', () => {
  const html = (draft: CanadaDraft) =>
    render(
      <ResultView country={ca} result={ca.run(draft, 'zh-CN')} draft={draft} />,
    );
  // Unanswered credited and excluded periods leave the day count unknown.
  const { prDays, ...residence } = residencyDraft().answers.residence!;
  expect(prDays).toBeDefined();
  const residency = {
    ...residencyDraft(),
    answers: { ...residencyDraft().answers, residence },
  };
  for (const [draft, id, check] of [
    [citizenshipDraft(), 'CA-CITIZENSHIP', 'CA-R08'],
    [residency, 'CA-RESIDENCY', 'CA-R03'],
  ] as const) {
    const assessment = pathway(draft, id);
    expect(assessment.status, id).toBe('UNKNOWN');
    expect(timeCheck(assessment)).toMatchObject({
      id: check,
      status: 'UNKNOWN',
    });
    expect(assessment.timeStatus, id).toBeUndefined();
    expect(assessment.timeEarliestDate, id).toBeUndefined();
    expect(gapRules(assessment).map((rule) => rule.id)).toContain(check);
    for (const key of ['country.timeConditions', 'country.timeDate'] as const)
      expect(html(draft), `${id} ${key}`).not.toContain(`<dt>${t(key)}</dt>`);
  }

  // Confirmed with no records, CA-R08 is met and the row says so.
  const confirmed = withResidence(citizenshipDraft(), {
    citizenshipDays: { credits: [], exclusions: [] },
  });
  const met = pathway(confirmed, 'CA-CITIZENSHIP');
  expect(met.status).toBe('UNKNOWN');
  expect(timeCheck(met).status).toBe('MET');
  expect(met.timeStatus).toBe('MET');
  expect(html(confirmed)).toContain(
    factRow('country.timeConditions', t('country.status.MET')),
  );

  // Short of the days, CA-R08 projects when they are met.
  const short = {
    ...confirmed,
    answers: { ...confirmed.answers, permanentResident: '2024-06-01' },
  };
  const future = pathway(short, 'CA-CITIZENSHIP');
  expect(timeCheck(future).status).toBe('NOT_MET');
  expect(future).toMatchObject({
    status: 'UNKNOWN',
    timeStatus: 'FUTURE',
    timeEarliestDate: '2027-06-01',
  });
  expect(html(short)).toContain(
    factRow(
      'country.timeDate',
      '<time dateTime="2027-06-01">2027-06-01</time>',
    ),
  );
});

// review95-2 risk 2: an application already signed is checked on its
// signing day, so no earlier projected date is shown.
test('a citizenship application signed before the simulation date shows no past date', () => {
  const draft = withResidence(citizenshipDraft(), {
    citizenshipDays: { credits: [], exclusions: [] },
    signingDate: '2026-01-10',
  });
  const assessment = pathway(draft, 'CA-CITIZENSHIP');
  expect(assessment.status).toBe('NOT_MET');
  expect(timeCheck(assessment).status).toBe('NOT_MET');
  expect(assessment.timeStatus).toBeUndefined();
  expect(assessment.timeEarliestDate).toBeUndefined();
  const html = render(
    <ResultView country={ca} result={ca.run(draft, 'zh-CN')} draft={draft} />,
  );
  for (const key of ['country.timeConditions', 'country.timeDate'] as const)
    expect(html, key).not.toContain(`<dt>${t(key)}</dt>`);
  expect(html).not.toContain(
    t('country.status.FUTURE').replace('{date}', '2026-05-31'),
  );
});

test('comparison controls change only the moved answers and move the date', () => {
  const draft = residencyDraft();
  const { whatif } = ca;
  const initial = whatif.initial(draft);
  expect(whatif.apply(draft, initial)).toEqual(draft);
  const trip = whatif.apply(draft, {
    ...initial,
    tripFrom: '2026-12-01',
    tripTo: '2027-03-01',
  });
  expect(trip.answers.trips).toEqual([
    ...draft.answers.trips!,
    { departed: '2026-12-01', returned: '2027-03-01' },
  ]);
  expect(draft.answers.trips).toHaveLength(1);
  expect(pathway(trip, 'CA-RESIDENCY').earliestDate).toBe('2027-08-29');

  const citizenship = { ...draft, goals: ['CA-CITIZENSHIP' as const] };
  const language = whatif.apply(citizenship, {
    ...whatif.initial(citizenship),
    citizenshipLevel: 4,
    citizenshipTest: 'passed',
  });
  expect(language.answers.residence).toMatchObject({
    language: { evidence: 'accepted-levels', speaking: 4, listening: 4 },
    test: { outcome: 'passed' },
  });
  const funds = whatif.apply(draft, { ...initial, eeFunds: 20000, income: 1 });
  expect(funds.answers.express?.funds?.availableAtApplication).toBe(20000);
  expect(funds.answers.family?.federalIncome?.eligibleNoaIncome).toBe(1);

  expect(
    whatif.validate(draft, {
      ...initial,
      simulationDate: '2026-02-30',
      tripFrom: '2027-01-02',
      tripTo: '2027-01-01',
      crs: -1,
    }),
  ).toEqual({
    date: 'ca.error.date',
    trip: 'ca.whatif.invalidDates',
    crs: 'ca.whatif.invalidNumber',
  });
  expect(whatif.focusForRule('CA-R03', 'CA-RESIDENCY')).toBe('date');
  expect(whatif.focusForRule('CA-R10', 'CA-CITIZENSHIP')).toBe(
    'citizenshipLevel',
  );
});

// Citizenship, Express Entry and Quebec answers the comparison controls move.
function comparisonDraft(): CanadaDraft {
  const { answers } = residencyDraft();
  return {
    ...residencyDraft(),
    goals: ['CA-CITIZENSHIP', 'CA-EE-CEC', 'CA-QC-PSTQ'],
    answers: {
      ...answers,
      dateOfBirth: '1990-01-01',
      residence: {
        ...answers.residence,
        language: { evidence: 'accepted-levels', speaking: 5, listening: 6 },
        test: { outcome: 'passed', correct: 18 },
      },
      express: {
        round: { date: '2026-11-01', confirmedCrs: 480 },
        primary: {
          levels: { listening: 9, speaking: 9, reading: 9, writing: 9 },
        },
        funds: { availableAtApplication: 15000 },
      },
      quebec: {
        availableFunds: 5000,
        french: {
          evidence: 'approved-test',
          listening: 7,
          speaking: 7,
          reading: 7,
          writing: 7,
        },
      },
    },
  };
}

// review95-1 #6: every accepted comparison can be shared and reopened.
test('comparison controls accept only answers a share link can reopen', () => {
  const draft = comparisonDraft();
  expect(decodeDraft(ca, encodeDraft(ca, draft))).toBeDefined();
  const { whatif } = ca;
  const initial = whatif.initial(draft);
  expect(
    whatif.validate(draft, {
      ...initial,
      citizenshipLevel: 4.5,
      eeLanguage: 13,
      qcFrench: 13,
      crs: 500.5,
    }),
  ).toEqual({
    citizenshipLevel: 'ca.error.integer',
    eeLanguage: 'ca.error.range',
    qcFrench: 'ca.error.range',
    crs: 'ca.error.integer',
  });
  const knobs = {
    ...initial,
    simulationDate: '2027-03-01',
    tripFrom: '2026-12-01',
    tripTo: '2026-12-10',
    citizenshipLevel: 12,
    citizenshipTest: 'retry',
    eeLanguage: 12,
    qcFrench: 0,
    crs: 500,
    eeFunds: 1.5,
    qcFunds: 0,
  } as const;
  const after = whatif.apply(draft, knobs);
  expect(whatif.validate(after, knobs)).toEqual({});
  expect(decodeDraft(ca, encodeDraft(ca, after))).toEqual(
    ca.activeAnswers!(after),
  );
  const html = render(<WhatIfView country={ca} draft={draft} />);
  for (const id of ['citizenship-level', 'ee-language', 'qc-french'])
    expect(html).toMatch(new RegExp(`id="ca-whatif-${id}"[^>]* max="12"`));
});

test('comparison controls clear answers, drop the old test score and keep unknown travel unknown', () => {
  const draft = comparisonDraft();
  const { whatif } = ca;
  const initial = whatif.initial(draft);
  expect(whatif.apply(draft, initial)).toEqual(draft);
  expect(render(<WhatIfView country={ca} draft={draft} />)).toContain(
    t('whatif.unchanged'),
  );
  const r11 = (compared: CanadaDraft) =>
    pathway(compared, 'CA-CITIZENSHIP').checks.find(
      ({ id }) => id === 'CA-R11',
    )!.status;
  expect(r11(draft)).toBe('MET');
  for (const [outcome, status] of [
    ['finally-failed', 'NOT_MET'],
    ['not-taken', 'UNKNOWN'],
    [undefined, 'UNKNOWN'],
  ] as const) {
    const after = whatif.apply(draft, { ...initial, citizenshipTest: outcome });
    expect(after.answers.residence?.test).toEqual(outcome ? { outcome } : {});
    expect(r11(after), String(outcome)).toBe(status);
  }

  // Clearing a box clears the answer it controls.
  const cleared = whatif.apply(draft, {
    ...initial,
    citizenshipLevel: undefined,
    eeLanguage: undefined,
    crs: undefined,
    eeFunds: undefined,
    qcFunds: undefined,
    qcFrench: undefined,
  });
  expect(cleared.answers.residence?.language).toEqual({
    evidence: 'accepted-levels',
  });
  expect(cleared.answers.express).toEqual({
    round: { date: '2026-11-01' },
    primary: {},
    funds: {},
  });
  expect(cleared.answers.quebec).toEqual({
    french: { evidence: 'approved-test' },
  });
  expect(render(<WhatIfView country={ca} draft={cleared} />)).toContain(
    t('whatif.unchanged'),
  );

  // Without a travel record one added trip cannot stand for the whole history.
  const { trips, ...unknown } = residencyDraft().answers;
  expect(trips).toHaveLength(1);
  const noTrips = { ...residencyDraft(), answers: unknown };
  const added = whatif.apply(noTrips, {
    ...whatif.initial(noTrips),
    tripFrom: '2026-12-01',
    tripTo: '2026-12-10',
  });
  expect(added.answers.trips).toBeUndefined();
  expect(pathway(added, 'CA-RESIDENCY').status).toBe('UNKNOWN');
  const lab = render(
    <WhatIfView country={ca} draft={noTrips} target={{ focus: 'trip' }} />,
  );
  expect(lab).toMatch(/<p id="ca-whatif-trip-from" tabindex="-1"/);
  expect(lab).toContain(t('ca.whatif.tripNeedsRecord'));
});

test('condition links go only to controls that can change them', () => {
  const { whatif } = ca;
  // CA-R31 checks test and ECA validity, not the levels.
  expect(whatif.focusForRule('CA-R31', 'CA-EE-CEC')).toBeUndefined();
  expect(whatif.focusForRule('CA-R41', 'CA-EE-CEC')).toBe('eeLanguage');
  // Without a round, the CRS link lands on a note saying what to add first.
  const draft = comparisonDraft();
  const { round, ...express } = draft.answers.express!;
  expect(round).toBeDefined();
  const lab = render(
    <WhatIfView
      country={ca}
      draft={{ ...draft, answers: { ...draft.answers, express } }}
      target={{ focus: 'crs' }}
    />,
  );
  expect(lab).toMatch(/<p id="ca-whatif-crs" tabindex="-1"/);
  expect(lab).toContain(t('ca.whatif.crsNeedsRound'));
  expect(render(<WhatIfView country={ca} draft={draft} />)).toMatch(
    /<input id="ca-whatif-crs"/,
  );
});

test.each(['zh-CN', 'en'] as const)(
  'results and the comparison render conditions, sources and the control link in %s',
  (locale) => {
    const draft = residencyDraft();
    const result = ca.run(draft, locale);
    const html = render(
      <ResultView country={ca} result={result} draft={draft} />,
      locale,
    );
    for (const check of result.columns[0].pathways[0].checks)
      expect(html).toContain(check.title);
    expect(html).toContain('2027-06-01');
    expect(html).toContain(`href="${sourceUrls['SRC-075']}"`);
    expect(html).toContain('href="/canada/whatif?focus=date"');
    expect(html).toContain(
      `<a href="/canada/about">${t('about.link', locale)}</a>`,
    );
    const lab = render(
      <WhatIfView country={ca} draft={draft} target={{ focus: 'date' }} />,
      locale,
    );
    expect(lab).toContain('id="ca-whatif-date"');
    expect(lab).toContain('id="ca-whatif-trip-from"');
    expect(lab).not.toContain('id="ca-whatif-citizenship-level"');
  },
);

// review95-1 risk 1: pending details that need a later fee year, a PR older
// than the window or a 29 February date are listed on the policy page too.
test('policy conditions list pending details from later fee years and the time baselines', () => {
  const rules = ca.policy.rules[ca.policy.displayedRuleSets[0].id];
  const pending = (id: string) =>
    rules.find((rule) => rule.id === id)!.pendingDetails;
  for (const id of ['CA-R27', 'CA-R28', 'CA-R70', 'CA-R80'])
    expect(pending(id), id).toContain('PD-258');
  // Québec's amounts after 2027 are not published yet.
  for (const id of ['CA-R62', 'CA-R78'])
    expect(pending(id), id).toContain('PD-680');
  // A sponsorship examined in a later year than it was filed, and assets
  // divided by the years of the undertaking (SRC-834).
  expect(pending('CA-R78')).toEqual(
    expect.arrayContaining(['PD-682', 'PD-683']),
  );
  // An invitation period that can be read as ending a day later.
  expect(pending('CA-R29')).toContain('PD-724');
  expect(pending('CA-R02')).toEqual(
    expect.arrayContaining(['PD-089', 'PD-091']),
  );
  expect(pending('CA-R08')).toEqual(
    expect.arrayContaining(['PD-090', 'PD-091']),
  );
});

test('the policy page lists Canadian routes, all conditions and only Canadian sources', () => {
  expect(t('ca.policy.pageTitle')).toBe('加拿大政策依据');
  expect(t('ca.policy.pageTitle', 'en')).toBe('Policy basis for Canada');
  const html = render(<CanadaPolicyPage />);
  expect(html.match(/data-pathway=/g)).toHaveLength(canadaGoals.length);
  expect(html.match(/data-rule=/g)).toHaveLength(81);
  for (let n = 1; n <= 81; n++)
    expect(html).toContain(`data-rule="CA-R${String(n).padStart(2, '0')}"`);
  const listed = [...html.matchAll(/data-source="([^"]+)"/g)].map((m) => m[1]);
  expect(listed).toEqual(Object.keys(ca.policy.sourceUrls));
  expect(listed).toContain('SRC-075');
  expect(listed).toContain('SRC-279');
  expect(listed).not.toContain('SRC-001');
  expect(listed).not.toContain('SRC-110');
  expect(html.match(/data-policy-change=/g)).toHaveLength(5);
  const english = render(<CanadaPolicyPage />, 'en');
  expect(english).toContain('Physical residency baseline');
  expect(english).toContain(t('ca.goal.CA-AIP', 'en'));
});

test.each(['zh-CN', 'en'] as const)(
  'the changelog gives the 2027 Québec fees and financial requirements in %s',
  (locale) => {
    const change = render(<CanadaPolicyPage />, locale)
      .split('data-policy-change="2027-01-01"')[1]
      .split('data-policy-change=')[0];
    expect(change).toContain(t('ca.policy.quebecChange', locale));
    for (const amount of ['970', '207', '346', '139'])
      expect(change).toContain(`CAD ${amount}`);
    for (const [amount, before] of [
      ['4,081', '3,957'],
      ['5,986', '5,803'],
      ['30,576', '29,642'],
    ]) {
      expect(change).toContain(`CAD ${amount}`);
      expect(change).toContain(before);
    }
    expect(change).toContain('avis_juridiques/2652.pdf#page=6');
    expect(change).not.toMatch(/\{\w+\}/);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the changelog says which year’s allocation open Ontario applications use in %s',
  (locale) => {
    const change = render(<CanadaPolicyPage />, locale)
      .split('data-policy-change="2026-12-22"')[1]
      .split('data-policy-change=')[0];
    for (const text of ['2026', '14,119', '2027'])
      expect(change).toContain(text);
    expect(change).toContain(
      'href="https://www.ontario.ca/page/2026-ontario-immigrant-nominee-program-updates"',
    );
    expect(change).not.toMatch(/\{\w+\}/);
  },
);

// review95-1 risk 3: a scenario link opens without replacing the draft on
// this device, and result, edit and comparison links carry the scenario.
test('opening a Canadian share link keeps the local draft', () => {
  expect(ca.scenarioLinks).toBe(true);
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const local: CanadaDraft = {
    ...ca.createDraft(),
    simulationDate: '2026-10-01',
    goals: ['CA-FAMILY'],
  };
  draftStorage(ca, local);
  const page = readPageResult(ca, 'zh-CN', encodeDraft(ca, residencyDraft()));
  expect(page.shared).toBe(true);
  expect(page.draft?.simulationDate).toBe('2026-11-24');
  expect(JSON.parse(storage.get('ca-immigration-draft-v1')!)).toEqual(local);
  expect(draftStorage(ca).draft).toEqual(local);
  vi.unstubAllGlobals();
});

test('skipping to the main content keeps the scenario fragment on Canadian scenario pages', () => {
  const shell = (pathname: string) => {
    navigation.pathname = pathname;
    return render(
      <SiteShell>
        <main id="main" />
      </SiteShell>,
    );
  };
  for (const page of ['simulate', 'result', 'whatif']) {
    const html = shell(`/canada/${page}`);
    expect(html, page).toMatch(/<button[^>]*>跳到主要内容<\/button>/);
    expect(html, page).not.toContain('href="#main"');
  }
  expect(shell('/canada/policy')).toContain('href="#main"');
  navigation.pathname = null;
});

// The residency obligation's date is when it is met, not a filing date.
// Citizenship checks every requirement on that signing day, so its date is
// the shared earliest application date (review95-2).
test.each(['zh-CN', 'en'] as const)(
  'the projected date is labelled as the date the requirements are met in %s',
  (locale) => {
    expect(t('ca.result.earliest', locale)).toMatch(/\S/);
    const citizenship = citizenshipDraft();
    expect(
      earliestLabelFor(
        pathway(citizenship, 'CA-CITIZENSHIP'),
        ca.earliestLabel,
      ),
    ).toBe('result.earliest');
    const filing = render(
      <ResultView
        country={ca}
        result={ca.run(citizenship, locale)}
        draft={citizenship}
      />,
      locale,
    );
    expect(filing).toContain(`<dt>${t('result.earliest', locale)}</dt>`);
    expect(filing).not.toContain(t('ca.result.earliest', locale));
    const draft = residencyDraft();
    const html = render(
      <ResultView country={ca} result={ca.run(draft, locale)} draft={draft} />,
      locale,
    );
    expect(html).toContain(
      `${t('ca.result.earliest', locale)}${locale === 'en' ? ': ' : '：'}2027-06-01`,
    );
    expect(html).not.toContain(t('result.earliest', locale));
    const lab = render(
      <WhatIfView country={ca} draft={draft} target={{ focus: 'date' }} />,
      locale,
    );
    expect(lab).toContain(t('ca.result.earliest', locale));
    expect(lab).not.toContain(t('result.earliest', locale));
  },
);

// Fees, the oath after approval and arranged employment (one of several bases)
// are listed apart from the requirements and time requirements that are gaps.
test('checks are grouped by kind and only requirements and time are gaps', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    completed: true,
    simulationDate: '2026-11-24',
    goals: canadaGoals,
    answers: {
      pnp: { stream: 'ontario-workforce', mode: 'enhanced' },
      family: { quebec: true },
    },
  };
  const kinds = (next: CanadaDraft) =>
    new Map(
      ca
        .run(next, 'zh-CN')
        .columns[0].pathways.flatMap((item) =>
          item.checks.map((check) => [check.id, check.kind]),
        ),
    );
  const grouped = kinds(draft);
  expect(Object.fromEntries(grouped)).toMatchObject({
    'CA-R01': 'requirement',
    'CA-R02': 'information',
    'CA-R03': 'time',
    'CA-R04': 'information',
    'CA-R05': 'information',
    'CA-R08': 'time',
    'CA-R16': 'afterApproval',
    'CA-R17': 'requirement',
    'CA-R18': 'information',
    'CA-R27': 'budget',
    'CA-R28': 'budget',
    'CA-R37': 'alternative',
    'CA-R54': 'budget',
    'CA-R70': 'budget',
    'CA-R80': 'budget',
  });

  expect([...grouped.values()]).not.toContain(undefined);
  // With a grant date the oath and eligibility at grant decide the route.
  expect(
    kinds({
      ...draft,
      answers: { ...draft.answers, residence: { grantDate: '2027-01-01' } },
    }).get('CA-R16'),
  ).toBe('requirement');

  const fsw: CanadaDraft = { ...draft, goals: ['CA-EE-FSW'] };
  const route = pathway(fsw, 'CA-EE-FSW');
  const gaps = gapRules(route).map((check) => check.id);
  expect(gaps).toContain('CA-R20');
  expect(gaps).not.toContain('CA-R27');
  expect(gaps).not.toContain('CA-R37');
  const html = render(
    <ResultView country={ca} result={ca.run(fsw, 'zh-CN')} draft={fsw} />,
  );
  for (const key of [
    'country.check.budget',
    'country.check.alternative',
  ] as const)
    expect(html).toContain(t(key));
});

// SRC-831: the Ebola order is information, with its end date and both Gazette
// pages, and goes once the order has ended.
test.each(['zh-CN', 'en'] as const)(
  'the result notes the Ebola visa suspension until its last day in %s',
  (locale) => {
    const on = (simulationDate: string) => {
      const draft: CanadaDraft = {
        ...ca.createDraft(),
        completed: true,
        simulationDate,
        goals: ['CA-FAMILY', 'CA-CITIZENSHIP'],
      };
      const result = ca.run(draft, locale);
      return {
        family: result.columns[0].pathways.find(
          ({ id }) => id === 'CA-FAMILY',
        )!,
        html: render(
          <ResultView country={ca} result={result} draft={draft} />,
          locale,
        ),
      };
    };
    const { family, html } = on('2027-02-25');
    const note = family.checks.find(({ id }) => id === 'CA-R81')!;
    expect(note.kind).toBe('information');
    expect(gapRules(family).map(({ id }) => id)).not.toContain('CA-R81');
    expect(html.split(note.title)).toHaveLength(2);
    expect(html).toContain(note.explanation);
    for (const page of [
      '2026-06-13/html/order-decret-eng',
      '2026-12-05/html/notice-avis-eng',
    ])
      expect(html).toContain(
        `href="https://gazette.gc.ca/rp-pr/p1/2026/${page}.html"`,
      );
    expect(on('2027-02-26').html).not.toContain(note.title);
  },
);

// Positional tables (by family size, years of work, adults and children)
// are shown with labelled rows and columns, never as bare number lists.
test.each(['zh-CN', 'en'] as const)(
  'policy parameters show positional tables by meaning in %s',
  (locale) => {
    const policy = ca.policy;
    const label = (key: string) => t(key as TranslationKey, locale);
    const shown = (name: string) =>
      policy.displayParameter?.(name, locale) ??
      policy.parameters[policy.displayedRuleSets[0].id].values[name].value;
    const size = label('ca.policy.familySize');
    const amount = label('ca.policy.amount');
    expect(shown('familyIncomeTable')).toEqual(
      [30526, 38002, 46720, 56724, 64336, 72560, 80784].map((value, i) => ({
        [size]: i + 1,
        [amount]: value,
      })),
    );
    expect(shown('eeFunds')).toMatchObject({
      amounts: expect.arrayContaining([{ [size]: 1, [amount]: 15263 }]),
      additional: 4112,
    });
    expect(shown('atlanticFunds')).toMatchObject({
      amounts: expect.arrayContaining([{ [size]: 7, [amount]: 10098 }]),
    });
    const years = label('ca.policy.workYears');
    const points = label('ca.policy.points');
    expect(shown('fswSelection')).toMatchObject({
      pass: 67,
      work: [
        { [years]: '0', [points]: 0 },
        { [years]: '1', [points]: 9 },
        { [years]: '2', [points]: 11 },
        { [years]: '3', [points]: 11 },
        { [years]: '4', [points]: 13 },
        { [years]: '5', [points]: 13 },
        { [years]: '6+', [points]: 15 },
      ],
    });
    const children = (n: number) =>
      label('ca.policy.children').replace('{n}', String(n));
    const quebec = shown('familyQuebecIncome') as Record<string, unknown>[];
    expect(quebec.map(({ from }) => from)).toEqual([
      '2025-01-01',
      '2026-01-01',
      '2027-01-01',
    ]);
    const household = (amounts: number[]) =>
      amounts.map((value, i) => ({ [size]: i + 1, [amount]: value }));
    // SRC-856 (2025 edition) p.3, Annexe B.
    expect(quebec[0].own).toEqual(
      household([29047, 39211, 48409, 55678, 61967]),
    );
    expect(quebec[2].own).toEqual(
      household([30576, 41275, 50957, 58609, 65229]),
    );
    const group = (adults: number, amounts: number[], extraChild: number) => ({
      [label('ca.field.adults')]: adults,
      ...Object.fromEntries(amounts.map((value, n) => [children(n), value])),
      [label('ca.policy.extraChild')]: extraChild,
    });
    expect(quebec[1].groups).toEqual([
      group(0, [0, 10261, 16262], 5422),
      group(1, [21682, 29131, 32895], 3760),
      group(2, [31796, 35617, 38450], 2823),
    ]);
    expect(quebec[2].groups).toEqual([
      group(0, [0, 10584, 16774], 6190),
      group(1, [22365, 30049, 33931], 3883),
      group(2, [32798, 36739, 39661], 2922),
    ]);
    expect(quebec[2]).not.toHaveProperty('extraChild');
    const minors = label('ca.policy.minorChildren');
    const byMinors = (amounts: number[]) =>
      amounts.map((value, i) => ({ [minors]: i, [amount]: value }));
    expect(shown('quebecSelectionScales')).toMatchObject([
      {
        from: '2026-01-01',
        single: byMinors([3957, 5318, 6002, 6687]),
        couple: byMinors([5803, 6500, 7016, 7531]),
      },
      {
        from: '2027-01-01',
        single: byMinors([4081, 5485, 6191, 6897]),
        couple: byMinors([5986, 6705, 7237, 7769]),
      },
    ]);
    const fees = (year: string, first: number, other: number) => ({
      [label('ca.policy.filingYear')]: year,
      [label('ca.policy.firstPerson')]: first,
      [label('ca.policy.otherPerson')]: other,
    });
    expect(shown('quebecSelectionFees')).toEqual([
      fees('2026', 940, 201),
      fees('2027', 970, 207),
    ]);
    expect(shown('familyQcFees')).toEqual([
      fees('2026', 335, 135),
      fees('2027', 346, 139),
    ]);
    expect(
      (shown('familyQcIntakeSchedule') as Record<string, string>[])[0],
    ).toEqual({
      [label('ca.policy.intakeOpens')]: '2026-07-02',
      [label('ca.policy.lettersThrough')]: '2024-07-31',
    });

    // No numeric or nested list is left without labels.
    const bare = (value: unknown): boolean =>
      Array.isArray(value)
        ? value.some(
            (item) =>
              typeof item === 'number' || Array.isArray(item) || bare(item),
          )
        : typeof value === 'object' && value !== null
          ? Object.values(value).some(bare)
          : false;
    for (const name of Object.keys(
      policy.parameters[policy.displayedRuleSets[0].id].values,
    ))
      expect(bare(shown(name)), name).toBe(false);

    const html = render(<CanadaPolicyPage />, locale);
    for (const header of [size, amount, years, points, minors])
      expect(html).toContain(`<th scope="col">${header}</th>`);
    expect(html).not.toContain('lettersThrough');
    // Calendar years keep their digits; amounts are grouped.
    expect(html).toContain('referenceYear 2026');
    expect(html).toContain(`fiveYearCost ${(144390).toLocaleString(locale)}`);
  },
);

// recheck-84: an adult citizenship application with every filing condition
// met, PR since 2024 and no trips.
function filingReadyDraft(): CanadaDraft {
  return {
    ...ca.createDraft(),
    step: 2,
    completed: true,
    simulationDate: '2026-11-23',
    goals: ['CA-CITIZENSHIP'],
    answers: {
      dateOfBirth: '1980-01-01',
      permanentResident: '2024-01-01',
      trips: [],
      temporaryPeriods: [],
      residence: {
        prStatus: 'valid',
        prConditionsFulfilled: true,
        adultSigned: true,
        citizenshipDays: { credits: [], exclusions: [] },
        taxYears: { 2024: 'filed', 2025: 'filed', 2026: 'not-required' },
        language: { evidence: 'accepted-levels', speaking: 4, listening: 4 },
        test: { outcome: 'not-taken' },
        noEffectiveRemovalOrder: true,
        noEffectiveSecurityDeclaration: true,
        returnAuthorizedIfRequired: true,
        noCurrentSentenceOrProbation: true,
        noProhibitedCanadianProceedings: true,
        noEquivalentForeignProceedings: true,
        noWarCrimesProceedingsOrConviction: true,
        history: {
          convictions: [],
          misrepresentationBars: [],
          revocations: [],
          noCurrentMisrepresentation: true,
          specialProhibitionCleared: true,
          classificationsConfirmed: true,
        },
        identityAndDeclarationsReady: true,
        fingerprintAndCourtRequestsSatisfied: true,
        policeStays: [],
        citizenshipFeesPaid: true,
        oath: 'waiting',
      },
    },
  };
}
const shared = (draft: CanadaDraft) => decodeDraft(ca, encodeDraft(ca, draft))!;
const checkOf = (draft: CanadaDraft, route: string, id: string) =>
  pathway(draft, route).checks.find((check) => check.id === id)!;

// recheck-84 #1: IRCC sends the test invitation after receiving the
// application (SRC-074 s.5(1)(e); SRC-262a), so a test not yet taken keeps
// the projected signing date.
test.each(['zh-CN', 'en'] as const)(
  'a citizenship test not yet taken keeps the projected signing date in %s',
  (locale) => {
    const draft = filingReadyDraft();
    for (const next of [draft, shared(draft)]) {
      const assessment = ca
        .run(next, locale)
        .columns[0].pathways.find((item) => item.id === 'CA-CITIZENSHIP')!;
      expect(assessment).toMatchObject({
        status: 'FUTURE',
        earliestDate: '2026-12-31',
      });
      const test = assessment.checks.find((check) => check.id === 'CA-R11')!;
      expect(test).toMatchObject({ status: 'UNKNOWN', kind: 'information' });
      expect(gapRules(assessment).map((rule) => rule.id)).not.toContain(
        'CA-R11',
      );
      const html = render(
        <ResultView country={ca} result={ca.run(next, locale)} draft={next} />,
        locale,
      );
      expect(html).toContain('<time dateTime="2026-12-31">2026-12-31</time>');
      expect(html).not.toContain(t('result.undetermined', locale));
      expect(test.explanation).toContain(
        locale === 'en'
          ? 'test invitation after it receives'
          : '收到申请后发出考试邀请',
      );
    }
  },
);

// recheck-84 #2: with no accompanying child the partner sponsorship has no
// child declaration to check (IRPR s.117(9)(d), SRC-261b; SRC-274b/c).
test('a partner sponsorship with no children leaves the child declaration empty', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 0,
    simulationDate: '2026-11-23',
    goals: ['CA-FAMILY'],
    answers: {
      family: { relationship: 'spouse', quebec: false },
      federal: { members: [] },
    },
  };
  for (const next of [draft, shared(draft)])
    expect(checkOf(next, 'CA-FAMILY', 'CA-R74').status).toBe('MET');
  const withChild: CanadaDraft = {
    ...draft,
    answers: {
      ...draft.answers,
      federal: { members: [{ relationship: 'child', accompanying: true }] },
    },
  };
  expect(checkOf(withChild, 'CA-FAMILY', 'CA-R74').status).not.toBe('MET');
});

// recheck-84 #3: the ARC question records "not required"; "no" still means
// required but not held, as in earlier drafts and links.
test.each(['zh-CN', 'en'] as const)(
  'the return authorization question can record that none is required in %s',
  (locale) => {
    const draft = filingReadyDraft();
    const step = canadaSteps.find(({ sections }) =>
      sections.some(({ id }) => id === 'prohibitions'),
    )!.step;
    const html = render(
      CanadaSimulatePage().props.children({
        draft: { ...draft, step },
        errors: {},
        update: () => {},
      }),
      locale,
    );
    expect(html).toContain(
      t('ca.option.returnAuthorizedIfRequired.not-required', locale),
    );
    for (const [answer, status] of [
      ['not-required', 'MET'],
      [true, 'MET'],
      [false, 'NOT_MET'],
      [undefined, 'UNKNOWN'],
    ] as const) {
      const next = withResidence(draft, {
        returnAuthorizedIfRequired: answer,
      });
      for (const read of [next, shared(next), ca.decodeDraft(next)!]) {
        expect(read.answers.residence?.returnAuthorizedIfRequired).toBe(answer);
        expect(checkOf(read, 'CA-CITIZENSHIP', 'CA-R12').status).toBe(status);
      }
    }
    expect(
      ca.decodeDraft(
        withResidence(draft, { returnAuthorizedIfRequired: 'maybe' as never }),
      ),
    ).toBeUndefined();
  },
);

// recheck-84 risk 2: answers for tax years hidden after the signing date
// changes stay on the device but reach neither the engine nor a share link.
test('tax years hidden by a new signing date stay out of the request and share links', () => {
  const draft = withResidence(filingReadyDraft(), {
    signingDate: '2027-06-01',
    taxYears: { 2021: 'filed', 2026: 'filed', 2027: 'not-filed' },
  });
  expect(canadaRequest(draft, 'en').residence?.taxYears).toHaveProperty('2026');
  expect(canadaRequest(draft, 'en').residence?.taxYears).toHaveProperty('2027');
  const { signingDate, ...residence } = draft.answers.residence!;
  expect(signingDate).toBe('2027-06-01');
  const back: CanadaDraft = {
    ...draft,
    answers: { ...draft.answers, residence },
  };
  // Signing in 2026, the 2027 tax year is no longer asked.
  expect(canadaRequest(back, 'en').residence?.taxYears).toEqual({
    2021: 'filed',
    2026: 'filed',
  });
  expect(shared(back).answers.residence?.taxYears).toEqual({
    2021: 'filed',
    2026: 'filed',
  });
  expect(ca.decodeDraft(back)?.answers.residence?.taxYears).toHaveProperty(
    '2027',
  );
});

// recheck-84 risk 3: a tie is ranked only on valid UTC timestamps, on the
// result page and after a share link is opened.
test('malformed tie-break timestamps leave the round ranking unknown', () => {
  const round = (profileTimestamp: string, tieBreakTimestamp: string) => ({
    ...ca.createDraft(),
    simulationDate: '2026-11-23',
    goals: ['CA-EE-FSW' as const],
    answers: {
      express: {
        invitation: { date: '2026-11-03', program: 'CA-EE-FSW' as const },
        round: {
          date: '2026-11-03',
          cutoff: 500,
          confirmedCrs: 500,
          profileTimestamp,
          tieBreakTimestamp,
        },
      },
    },
  });
  for (const [profile, tieBreak, status] of [
    ['a', 'z', 'UNKNOWN'],
    ['2026-01-01T09:00:00Z', '2026-01-01T10:00:00Z', 'MET'],
    ['2026-01-01T11:00:00Z', '2026-01-01T10:00:00Z', 'NOT_MET'],
    // review127-1: links with +00:00 keep their ranking, and every
    // fractional digit counts.
    ['2026-01-01T09:00:00+00:00', '2026-01-01T10:00:00+00:00', 'MET'],
    ['2026-01-01T11:00:00+00:00', '2026-01-01T10:00:00+00:00', 'NOT_MET'],
    ['2026-01-01T10:00:00.0001Z', '2026-01-01T10:00:00Z', 'NOT_MET'],
  ] as const) {
    const draft = round(profile, tieBreak);
    for (const next of [draft, shared(draft)])
      expect(checkOf(next, 'CA-EE-FSW', 'CA-R30').status, profile).toBe(status);
  }
});

// recheck-84 suggestion 2: the fee condition links the fee schedule detail
// its text cites.
test('the citizenship fee condition lists PD-258 on the policy page', () => {
  const rules = ca.policy.rules[ca.policy.displayedRuleSets[0].id];
  expect(rules.find((rule) => rule.id === 'CA-R17')!.pendingDetails).toContain(
    'PD-258',
  );
  expect(
    checkOf(filingReadyDraft(), 'CA-CITIZENSHIP', 'CA-R17').pendingDetails,
  ).toBeUndefined();
});

// review127-1 risk 1: once a grant date is assessed, a test still to come
// leaves the grant pending (SRC-074 s.5(1)(e)), on the result page and
// after a share link is opened.
test('a citizenship test still to come at grant leaves the grant pending', () => {
  for (const outcome of ['not-taken', 'retry'] as const) {
    const draft = withResidence(filingReadyDraft(), {
      test: { outcome },
      grantDate: '2026-11-23',
      oathWaiver: 'approved',
      stillEligibleAtGrant: true,
      citizenshipDays: { credits: [], exclusions: [] },
    });
    const ready = {
      ...draft,
      answers: { ...draft.answers, permanentResident: '2020-01-01' },
    };
    for (const next of [ready, shared(ready)]) {
      const assessment = pathway(next, 'CA-CITIZENSHIP');
      expect(assessment.status, outcome).toBe('UNKNOWN');
      const test = checkOf(next, 'CA-CITIZENSHIP', 'CA-R11');
      expect(test).toMatchObject({ status: 'UNKNOWN', kind: 'requirement' });
      expect(gapRules(assessment).map((rule) => rule.id)).toContain('CA-R11');
    }
    // Passing the test settles the grant.
    expect(
      pathway(
        withResidence(ready, { test: { outcome: 'passed' } }),
        'CA-CITIZENSHIP',
      ).status,
    ).toBe('MET');
  }
});

storedReadbackCases(ca, residencyDraft, {
  // recheck 84: the residency trips list as an object
  'the trips list is an object': (draft) => {
    (draft.answers as Record<string, unknown>).trips = {};
  },
  'a goal is unknown': (draft) => {
    draft.goals = ['CA-RESIDENCY', 'CA-X'];
  },
});

// Errors from the last check keep their section open, also after the row
// they were on is removed (as the page did before the questionnaire machine).
test('a folded section stays open while the last check reported errors in it', () => {
  const draft: CanadaDraft = {
    ...ca.createDraft(),
    step: 1,
    goals: ['CA-CITIZENSHIP'],
    answers: {},
  };
  const section = (title: string, errors: Record<string, TranslationKey>) =>
    new RegExp(`<details open=""[^>]*><summary>${title}</summary>`).test(
      form(draft, () => {}, errors),
    );
  const trips = t('ca.section.trips');
  expect(section(trips, {})).toBe(false);
  expect(section(trips, { 'ca-trips-0-departed': 'ca.error.required' })).toBe(
    true,
  );
  expect(
    section(t('ca.section.temporaryPeriods'), {
      'ca-trips-0-departed': 'ca.error.required',
    }),
  ).toBe(false);
});
