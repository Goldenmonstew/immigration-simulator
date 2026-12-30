import { Children, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { storedReadbackCases } from './readback-cases';
import { usePathname } from 'next/navigation';
import {
  IRELAND_CONDITION_IDS,
  evaluateIrelandFull,
  type IrelandFullPathwayId,
} from '@uk-immigration/engine';
import IrelandPage from '../app/ireland/page';
import IrelandPolicyPage from '../app/ireland/policy/page';
import { IrelandQuestions } from '../app/ireland/simulate/fields';
import IrelandSimulatePage from '../app/ireland/simulate/page';
import { IrelandWhatIfControls } from '../app/ireland/whatif/controls';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import Home from '../app/page';
import sitemap from '../app/sitemap';
import { CountryAssessmentColumns, ResultView } from '../components/result-view';
import { SiteShell } from '../components/site-shell';
import { WhatIfView } from '../components/whatif-lab';
import { gapRules } from '../lib/gap-summary';
import { t, type TranslationKey } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import {
  IRELAND_PATHWAYS,
  activeIrelandAnswers,
  irelandRequest,
  irelandSteps,
  shownField,
  type IrelandDraft,
} from '../lib/ireland-draft';
import {
  familySections,
  topFields,
  type IrelandField,
  type IrelandFields,
} from '../lib/ireland-fields';
import { irelandModule as ie } from '../lib/ireland-module';
import { japanModule } from '../lib/japan-module';
import type { Question } from '../lib/machine';
import { readPageResult } from '../lib/page-result';
import { decodeDraft, encodeDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import {
  irelandFull2026_11,
  irelandBill2026,
} from '@uk-immigration/policy-data';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: vi.fn(),
}));

const day = '2026-11-23';
const render = (node: React.ReactNode, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );
const good = { record: 'none', disclosed: true } as const;
const registration = {
  basis: 'required',
  irpExpiresOn: '2027-01-31',
  validPermission: true,
  passportValid: true,
  addressCurrent: true,
  registrationDate: day,
  feeExemption: 'none',
  feePrepared: true,
} as const;
// Work Stamp 4 after 21 months on a Critical Skills permit (SRC-096).
const workDraft: IrelandDraft = {
  version: 1,
  step: 3,
  completed: true,
  simulationDate: day,
  pathways: ['IE-STAMP4-21'],
  dateOfBirth: '1990-01-01',
  currentLocation: 'state',
  permissions: [{ kind: 'stamp1-csep', from: '2025-05-20' }],
  trips: [],
  employmentStart: '2025-05-20',
  registration,
  work: {
    basis: 'csep',
    validCorrespondingPermission: true,
    employedInState: true,
    passportIrpAndPermits: true,
    payslipAndRevenueEvidence: true,
    employerLetterOn: '2026-08-23',
    recordsConsistent: true,
    termsComplied: true,
    character: good,
    permissionRevoked: false,
    isdApproved: true,
  },
};
// Ordinary naturalisation with every statutory and procedural fact confirmed.
const naturalisationDraft: IrelandDraft = {
  version: 1,
  step: 2,
  completed: true,
  simulationDate: day,
  pathways: ['IE-NATURALISATION'],
  dateOfBirth: '1985-01-01',
  currentLocation: 'state',
  permissions: [{ kind: 'stamp4', from: '2016-01-01' }],
  trips: [],
  registration: { ...registration, irpExpiresOn: '2027-01-01' },
  citizenship: {
    entitlement: 'none',
    character: good,
    vetting: 'completed',
    intendToReside: 'state',
    willingToDeclare: true,
    identityDocuments: ['validPassport'],
    birthCertificateOrAcceptedAlternative: true,
    prescribedFormAndWitness: true,
    refereeCount: 3,
    // Each calendar year of the year before filing and the 4 years before it.
    residenceEvidence: {
      requiredYears: [],
      years: [2021, 2022, 2023, 2024, 2025, 2026].map((year) => ({
        year,
        strong: 1,
        supporting: 1,
      })),
    },
    applicationFeePrepared: true,
    approved: true,
    certificateFeePaid: true,
    addressUpdated: true,
    survivorFeeConditions: false,
  },
};

function pathway(
  draft: IrelandDraft,
  id: string,
  locale: 'zh-CN' | 'en' = 'zh-CN',
) {
  return ie.run(draft, locale).columns[0].pathways.find((p) => p.id === id)!;
}

test.each(['zh-CN', 'en'] as const)(
  'the Ireland home page renders in %s',
  (locale) => {
    const html = render(<IrelandPage />, locale);
    expect(html).toContain('href="/ireland/simulate"');
    expect(html).toContain('href="/ireland/policy"');
    for (const key of ['ie.title', 'ie.intro', 'ie.prepare'] as const)
      expect(html).toContain(t(key, locale).replaceAll('’', '’'));
    expect(render(<Home />, locale)).toContain('href="/ireland"');
  },
);

test('all five Ireland pages are in the offline list and sitemap', async () => {
  const offline = await offlinePages().json();
  const paths = sitemap().map(({ url }) => new URL(url).pathname);
  for (const sub of ['', '/simulate', '/result', '/whatif', '/policy']) {
    expect(offline).toContain('/ireland' + sub);
    expect(paths).toContain('/ireland' + sub);
  }
});

test('every question, hint and option has Chinese and English wording', () => {
  const missing: string[] = [];
  const need = (key: string) => {
    for (const locale of ['zh-CN', 'en'] as const)
      if (!t(key as TranslationKey, locale)) missing.push(`${locale} ${key}`);
  };
  const walk = (fields: IrelandFields) => {
    for (const [name, field] of Object.entries(fields)) {
      const label = field.label ?? name;
      need(`ie.field.${label}`);
      if (field.hint) need(`ie.hint.${field.hint}`);
      if (field.type === 'choice' || field.type === 'multi')
        for (const option of field.options)
          need(`ie.option.${label}.${option}`);
      if (field.blank) need(`ie.option.${label}.${field.blank}`);
      if (field.type === 'group' || field.type === 'list') walk(field.fields);
    }
  };
  walk(topFields);
  for (const section of familySections)
    need(`ie.form.section.${section.title}`);
  for (let step = 0; step < 7; step++) {
    need(`ie.form.step${step}`);
    need(`ie.form.intro${step}`);
  }
  need('ie.form.intro1Treaty');
  expect(missing).toEqual([]);
});

test('every questionnaire step renders its questions with ids that match validation', () => {
  const all: IrelandDraft = {
    ...naturalisationDraft,
    pathways: [...IRELAND_PATHWAYS],
    trips: [{ departed: '2026-01-02', returned: '2025-12-31' }],
  };
  const steps = irelandSteps(all);
  expect(steps.map(({ step }) => step)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  for (const { step, title } of steps) {
    const draft = { ...all, step };
    const html = render(
      IrelandSimulatePage().props.children({
        draft,
        errors: ie.validateStep(draft),
        update: () => {},
      }),
      'en',
    );
    expect(html).not.toContain('undefined');
    expect(t(title, 'en')).toBeTruthy();
    for (const id of Object.keys(ie.validateStep(draft)))
      expect(html).toContain(`id="${id}"`);
  }
  const step0 = render(
    IrelandSimulatePage().props.children({
      draft: { ...ie.createDraft(), simulationDate: day },
      errors: {},
      update: () => {},
    }),
  );
  for (const id of [
    'ie-simulationDate',
    'ie-dateOfBirth',
    'ie-currentLocation',
    'ie-pathway-IE-STAMP4-21',
    'ie-pathways',
  ])
    expect(step0).toContain(`id="${id}"`);
});

test('steps require pathways, answered lists, valid dates and ordered periods', () => {
  const blank = { ...ie.createDraft(), simulationDate: '' };
  expect(ie.validateStep(blank)).toEqual({
    'ie-simulationDate': 'ie.error.required',
    'ie-pathways': 'ie.error.pathways',
  });
  const records: IrelandDraft = {
    ...workDraft,
    step: 1,
    permissions: undefined,
    trips: [{ departed: '2026-03-10', returned: '2026-03-01' }],
    registration: { irpExpiresOn: '2027-13-01' },
  };
  expect(ie.validateStep(records)).toEqual({
    'ie-permissions': 'ie.error.list',
    'ie-trips-0-returned': 'ie.error.order',
    'ie-registration-irpExpiresOn': 'ie.error.date',
  });
  // An empty list confirms there are none.
  expect(
    ie.validateStep({ ...records, permissions: [], trips: [], registration }),
  ).toEqual({});
  // A group that has been started must complete its starred questions.
  expect(
    ie.validateStep({
      ...naturalisationDraft,
      citizenship: {
        refereeCount: 1.5,
        residenceEvidence: {
          requiredYears: [2025, ''] as never,
          years: [{}] as never,
        },
      },
    }),
  ).toEqual({
    'ie-citizenship-refereeCount': 'ie.error.number',
    'ie-citizenship-residenceEvidence-requiredYears-1': 'ie.error.required',
    'ie-citizenship-residenceEvidence-years-0-year': 'ie.error.required',
    'ie-citizenship-residenceEvidence-years-0-strong': 'ie.error.required',
    'ie-citizenship-residenceEvidence-years-0-supporting': 'ie.error.required',
  });
  // EU-only drafts do not ask for Stamp permissions or trips.
  expect(
    ie.validateStep({
      ...ie.createDraft(),
      step: 1,
      pathways: ['IE-EU-PERMANENT'],
    }),
  ).toEqual({});
});

test('drafts round-trip in the country envelope and keep unanswered apart from none', () => {
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    pathways: ['IE-NATURALISATION', 'IE-SPOUSE'],
    marriedOn: '2023-11-23',
    citizenship: {
      ...naturalisationDraft.citizenship,
      residence: [],
      spouse: { postingPeriods: [], waivedConditions: [] },
    },
  };
  const decoded = decodeDraft(ie, encodeDraft(ie, draft))!;
  expect(decoded).toEqual(draft);
  expect(decoded.citizenship?.residence).toEqual([]);
  expect(decoded.citizenship?.unregisteredResidenceEvidence).toBeUndefined();
  expect(decodeDraft(japanModule, encodeDraft(ie, draft))).toBeUndefined();
  expect(
    decodeDraft(ie, encodeDraft(japanModule, japanModule.createDraft())),
  ).toBeUndefined();
  const fresh = ie.createDraft();
  expect(ie.decodeDraft(fresh)).toEqual(fresh);
  for (const bad of [
    null,
    { ...draft, version: 2 },
    { ...draft, step: 9 },
    { ...draft, pathways: ['IE-MADE-UP'] },
    { ...draft, trips: 'none' },
    { ...draft, registration: { validPermission: 'yes' } },
    { ...draft, citizenship: { identityDocuments: ['library-card'] } },
  ])
    expect(ie.decodeDraft(bad)).toBeUndefined();
  // A shared result must pass every visible step; a correction keeps the draft.
  const incomplete = { ...draft, permissions: undefined };
  expect(ie.decodeDraft(incomplete, true)).toBeUndefined();
  expect(ie.decodeDraft(incomplete, 'show-correction')).toMatchObject({
    completed: false,
    step: 1,
  });
});

test('an empty string in a yes/no, choice or number answer is rejected, not read as no', () => {
  // Omitted is unanswered and false is a clear no; '' is neither (recheck-89).
  const citizenship = naturalisationDraft.citizenship!;
  const omitted = { ...citizenship };
  delete omitted.willingToDeclare;
  expect(
    pathway(
      { ...naturalisationDraft, citizenship: omitted },
      'IE-NATURALISATION',
    ).checks.find((check) => check.id === 'IE-A06')?.status,
  ).toBe('UNKNOWN');
  for (const answers of [
    { willingToDeclare: '' },
    { intendToReside: '' },
    { refereeCount: '' },
  ]) {
    const bad = {
      ...naturalisationDraft,
      citizenship: { ...citizenship, ...answers },
    } as never as IrelandDraft;
    // Share link: rejected outright.
    expect(decodeDraft(ie, encodeDraft(ie, bad))).toBeUndefined();
    expect(
      readPageResult(ie, 'zh-CN', encodeDraft(ie, bad)).result,
    ).toBeUndefined();
    // Local draft: sent back to the step with the question, no result.
    expect(ie.restoreStoredDraft!(bad)).toMatchObject({
      completed: false,
      step: 2,
    });
    expect(readPageResult(ie, 'zh-CN', bad).result).toBeUndefined();
  }
});

test('results follow the pathway order whatever order they were ticked in', () => {
  const draft = {
    ...naturalisationDraft,
    pathways: ['IE-STAMP5', 'IE-NATURALISATION'],
  } satisfies IrelandDraft;
  expect(ie.run(draft, 'zh-CN').columns[0].pathways.map((p) => p.id)).toEqual([
    'IE-NATURALISATION',
    'IE-STAMP5',
  ]);
});

test('answers for pathways that are not selected stay out of the assessment and the link', () => {
  const draft: IrelandDraft = {
    ...workDraft,
    pathways: ['IE-STAMP4-21', 'IE-EU-PERMANENT'],
    marriedOn: '2020-01-01',
    citizenship: { vetting: 'completed', spouse: { irishCitizen: true } },
    eu: { role: 'citizen', wa: { britishOrQualifyingFamily: true } },
    wa: { role: 'citizen' },
  };
  const active = activeIrelandAnswers(draft);
  expect(active.marriedOn).toBeUndefined();
  expect(active.citizenship).toBeUndefined();
  expect(active.wa).toBeUndefined();
  expect(active.eu).toEqual({ role: 'citizen' });
  expect(active.work).toEqual(workDraft.work);
  const withNaturalisation = activeIrelandAnswers({
    ...draft,
    pathways: ['IE-NATURALISATION'],
  });
  expect(withNaturalisation.citizenship).toEqual({ vetting: 'completed' });
});

test('a fully evidenced ordinary naturalisation is met on the simulation date', () => {
  const route = pathway(naturalisationDraft, 'IE-NATURALISATION');
  expect(route).toMatchObject({ status: 'MET', earliestDate: day });
  expect(route.checks.map((check) => check.id)).toEqual(
    expect.arrayContaining([
      'IE-A01',
      'IE-A12',
      'IE-NAT-CONTINUOUS',
      'IE-NAT-PRIOR',
    ]),
  );
  // No condition repeats its own title as the explanation.
  for (const check of route.checks)
    expect(check.explanation).not.toBe(check.title);
});

test('evidence for one listed year does not complete the residence years claimed', () => {
  // recheck-89: Stamp 4 from 2016 claims 2021–2026, not only 2025.
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    citizenship: {
      ...naturalisationDraft.citizenship,
      residenceEvidence: {
        requiredYears: [2025],
        years: [{ year: 2025, strong: 1, supporting: 1 }],
      },
    },
  };
  const page = readPageResult(ie, 'zh-CN', draft).result!.columns[0]
    .pathways[0];
  const shared = readPageResult(ie, 'zh-CN', encodeDraft(ie, draft)).result!
    .columns[0].pathways[0];
  for (const route of [page, shared]) {
    expect(route).toMatchObject({ status: 'UNKNOWN', earliestDate: undefined });
    expect(route.checks.find((check) => check.id === 'IE-A08')?.status).toBe(
      'UNKNOWN',
    );
  }
  expect(shared.checks).toEqual(page.checks);
});

test.each(['2021-10-01', '2022-06-01'])(
  'review130-1: evidence for student years is not proof of reckonable residence (Stamp 4 from %s)',
  (from) => {
    const draft: IrelandDraft = {
      ...naturalisationDraft,
      permissions: [
        { kind: 'student', from: '2015-01-01' },
        { kind: 'stamp4', from },
      ],
      citizenship: {
        ...naturalisationDraft.citizenship,
        residenceEvidence: {
          requiredYears: [],
          years: [2018, 2019, 2020, 2021, 2025, 2026].map((year) => ({
            year,
            strong: 1,
            supporting: 1,
          })),
        },
      },
    };
    const engine = evaluateIrelandFull({
      ...irelandRequest(draft, 'IE-NATURALISATION'),
      locale: 'zh-CN',
    }).columns[0].pathways[0];
    const page = readPageResult(ie, 'zh-CN', draft).result!.columns[0]
      .pathways[0];
    const shared = readPageResult(ie, 'zh-CN', encodeDraft(ie, draft)).result!
      .columns[0].pathways[0];
    for (const route of [engine, page, shared]) {
      expect(route).toMatchObject({
        status: 'UNKNOWN',
        earliestDate: undefined,
      });
      expect(route.checks.find((check) => check.id === 'IE-A08')?.status).toBe(
        'UNKNOWN',
      );
    }
    expect(shared.checks).toEqual(page.checks);
  },
);

test("review130-2: a spouse's evidenced Northern Ireland residence is counted for the evidence", () => {
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    pathways: ['IE-SPOUSE'],
    marriedOn: '2023-11-23',
    currentLocation: 'northern-ireland',
    permissions: [{ kind: 'ni-residence', from: '2024-01-01' }],
    registration: { basis: 'exempt' },
    citizenship: {
      ...naturalisationDraft.citizenship,
      intendToReside: 'northern-ireland',
      residence: [
        { from: '2023-01-01', to: '2023-12-31', basis: 'reckonable' },
      ],
      unregisteredResidenceEvidence: [{ from: '2023-01-01', to: '2023-12-31' }],
      spouse: {
        relationship: 'spouse',
        irishCitizen: true,
        recognised: true,
        livingTogether: true,
        affidavit: true,
        jointAddressEvidenceMonths: 3,
        jointAddressDocuments: 3,
      },
    },
  };
  const engine = evaluateIrelandFull({
    ...irelandRequest(draft, 'IE-SPOUSE'),
    locale: 'zh-CN',
  }).columns[0].pathways[0];
  const page = readPageResult(ie, 'zh-CN', draft).result!.columns[0]
    .pathways[0];
  const shared = readPageResult(ie, 'zh-CN', encodeDraft(ie, draft)).result!
    .columns[0].pathways[0];
  for (const route of [engine, page, shared]) {
    expect(route).toMatchObject({ status: 'MET', earliestDate: day });
    expect(route.checks.find((check) => check.id === 'IE-A08')?.status).toBe(
      'MET',
    );
  }
  expect(shared.checks).toEqual(page.checks);
});

test('a work Stamp 4 upgrade is projected after 21 months, with a note about documents', () => {
  const route = pathway(workDraft, 'IE-STAMP4-21');
  expect(route).toMatchObject({ status: 'FUTURE', earliestDate: '2027-02-20' });
  // The time check shows a short title over the engine's full sentence.
  const time = route.checks.find((c) => c.id === 'IE-STAMP4-WORK-TIME')!;
  expect(time).toMatchObject({
    status: 'NOT_MET',
    title: t('ie.policy.rule.stamp4WorkTime'),
  });
  expect(time.explanation).toContain('自 2025-05-20 开始受雇满 21 个月');
  expect(route.summary).toContain(t('ie.result.projectedWork'));
  // The IRP expires before the projected date (PD-321).
  expect(route.summary).toContain('2027-01-31');
  expect(pathway(workDraft, 'IE-STAMP4-21', 'en').summary).toContain(
    t('ie.result.projectedWork', 'en'),
  );
});

test('missing facts leave a naturalisation pending with registered details', () => {
  const draft: IrelandDraft = {
    ...ie.createDraft(),
    simulationDate: day,
    completed: true,
    pathways: ['IE-NATURALISATION'],
    permissions: [{ kind: 'stamp4', from: '2016-01-01' }],
    trips: [],
  };
  const route = pathway(draft, 'IE-NATURALISATION');
  expect(route.status).toBe('UNKNOWN');
  expect(route.earliestDate).toBeUndefined();
  const a01 = route.checks.find((check) => check.id === 'IE-A01')!;
  expect(a01.status).toBe('UNKNOWN');
  expect(route.pendingDetails).toContain('PD-320');
});

test('comparison knobs change a copy of the answers and point to their conditions', () => {
  const knobs = ie.whatif.initial(workDraft);
  expect(knobs).toEqual({
    simulationDate: day,
    noTrips: false,
    employmentStart: '2025-05-20',
    irpExpiresOn: '2027-01-31',
    income: undefined,
  });
  expect(ie.whatif.apply(workDraft, knobs)).toEqual(
    activeIrelandAnswers(workDraft),
  );
  const later = ie.whatif.apply(workDraft, {
    ...knobs,
    employmentStart: '2025-09-10',
  });
  expect(later.employmentStart).toBe('2025-09-10');
  expect(workDraft.employmentStart).toBe('2025-05-20');
  expect(pathway(later, 'IE-STAMP4-21')).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2027-06-10',
  });
  expect(ie.whatif.validate(later, knobs)).toEqual({});
  // Past the time an employer letter is good for, B04 waits for another one.
  const moved = ie.whatif.apply(workDraft, {
    ...knobs,
    simulationDate: '2027-02-20',
  });
  expect(moved.work).not.toHaveProperty('employerLetterOn');
  expect(pathway(moved, 'IE-STAMP4-21').status).toBe('UNKNOWN');

  const trips = {
    ...naturalisationDraft,
    trips: [{ departed: '2026-01-01', returned: '2026-03-31' }],
  };
  expect(
    ie.whatif.apply(trips, { ...ie.whatif.initial(trips), noTrips: true })
      .trips,
  ).toEqual([]);
  const family: IrelandDraft = {
    ...workDraft,
    pathways: ['IE-STAMP4-IRISH-FAMILY'],
    family: { application: { grossTaxYears: [20000, 25000, 26000] } },
  };
  expect(ie.whatif.initial(family).income).toBe(26000);
  expect(
    ie.whatif.apply(family, { ...ie.whatif.initial(family), income: 30000 })
      .family?.application?.grossTaxYears,
  ).toEqual([20000, 25000, 30000]);
  expect(
    ie.whatif.validate(workDraft, { ...knobs, simulationDate: '', income: -1 }),
  ).toEqual({
    date: 'ie.error.date',
    income: 'ie.error.number',
  });

  expect(ie.whatif.focusForRule('IE-STAMP4-WORK-TIME', 'IE-STAMP4-21')).toBe(
    'employment',
  );
  expect(ie.whatif.focusForRule('IE-NAT-ABSENCES', 'IE-NATURALISATION')).toBe(
    'trips',
  );
  expect(ie.whatif.focusForRule('IE-B17', 'IE-STAMP4-IRISH-FAMILY')).toBe(
    'income',
  );
  const controls = render(
    <IrelandWhatIfControls
      afterDraft={{ ...workDraft, pathways: [...IRELAND_PATHWAYS] }}
      knobs={knobs}
      errors={{}}
      update={() => {}}
    />,
  );
  for (const id of Object.values(ie.whatif.focusControls))
    expect(controls).toContain(`id="${id}"`);
});

test('the Ireland policy page lists pathways, conditions and only Irish sources', () => {
  const { policy } = ie;
  expect(policy.pathways).toHaveLength(16);
  const rules = policy.rules['ie.current-law-2026-11'].map((rule) => rule.id);
  const draftRules = policy.rules['ie.citizenship-bill-2026-12'].map(
    (rule) => rule.id,
  );
  // Conditions the Bill adds are listed only under its rule set.
  for (const id of IRELAND_CONDITION_IDS)
    if (id.startsWith('DRAFT-')) {
      expect(draftRules).toContain(`IE-${id}`);
      expect(rules).not.toContain(`IE-${id}`);
    } else expect(rules).toContain(`IE-${id}`);
  expect(rules).toContain('IE-NAT-ABSENCES');
  expect(draftRules).toContain('IE-NAT-ABSENCES');
  const html = render(<IrelandPolicyPage />);
  expect(html).toContain(t('ie.policy.pageTitle'));
  expect(html).toContain('data-source="SRC-091"');
  expect(html).toContain('data-source="SRC-390"');
  expect(html).not.toContain('data-source="SRC-001"');
  expect(html).not.toContain('data-source="SRC-110"');
  expect(render(<IrelandPolicyPage />, 'en')).toContain(
    'Policy basis for Ireland',
  );
  // Every source cited by a result is in the policy page's list.
  const cited = new Set<string>();
  for (const draft of [naturalisationDraft, workDraft]) {
    const all: IrelandDraft = { ...draft, pathways: [...IRELAND_PATHWAYS] };
    const result = render(
      <ResultView country={ie} result={ie.run(all, 'zh-CN')} draft={all} />,
    );
    for (const id of result.match(/\bSRC-\d+\b/g) ?? []) cited.add(id);
  }
  expect(cited).toContain('SRC-094');
  for (const id of cited) expect(html).toContain(`data-source="${id}"`);
});

// A filled-in draft with every question answered (or, when sparse, about two
// thirds of the optional ones), varied by seed so that different engine
// branches run.
const sample = [
  '2015-03-01',
  '2020-06-15',
  '2025-01-10',
  '2026-11-23',
  '2027-03-01',
];
function filled(seed: number, sparse: boolean): IrelandDraft {
  let n = seed;
  const next = () => (n = (n * 1103515245 + 12345) % 2147483648);
  const fill = (fields: IrelandFields) => {
    const record: Record<string, unknown> = {};
    for (const [name, field] of Object.entries(fields)) {
      if (sparse && !field.required && next() % 3 === 0) continue;
      const pick = next();
      switch (field.type) {
        case 'boolean':
          record[name] = pick % 2 === 0;
          break;
        case 'choice':
          record[name] = field.options[pick % field.options.length];
          break;
        case 'multi':
          record[name] = field.options.filter((_, i) => (pick >> i) & 1);
          break;
        case 'date':
          record[name] = sample[pick % sample.length];
          break;
        case 'datetime':
          record[name] = '2020-12-31T23:00Z';
          break;
        case 'number':
          record[name] = [0.2, 3, 60000][pick % 3];
          break;
        case 'integer':
          record[name] = [0, 2, 12][pick % 3];
          break;
        case 'numbers':
          record[name] = [60000, 70000, 80000];
          break;
        case 'dates':
          record[name] = [sample[pick % sample.length]];
          break;
        case 'group': {
          // The questionnaire does not save a group with no answers.
          const group = fill(field.fields);
          if (Object.keys(group).length) record[name] = group;
          break;
        }
        case 'list':
          record[name] = [fill(field.fields), fill(field.fields)];
      }
    }
    // Validation keeps end dates on or after their start.
    for (const [first, last] of [
      ['from', 'to'],
      ['departed', 'returned'],
      ['leftOn', 'returnedOn'],
      ['offerFrom', 'offerEnd'],
    ]) {
      const [from, to] = [record[first], record[last]] as string[];
      if (from && to && to < from) [record[first], record[last]] = [to, from];
    }
    return record;
  };
  return {
    ...(fill(topFields) as Partial<IrelandDraft>),
    version: 1,
    step: 0,
    completed: true,
    simulationDate: day,
    dateOfBirth: seed % 2 ? '2012-05-01' : '1985-01-01',
    // Realistic records keep the residence clocks quick to project.
    permissions:
      seed % 2
        ? [{ kind: 'stamp4', from: '2016-01-01' }]
        : [
            { kind: 'stamp1-csep', from: '2020-06-15', to: '2022-06-14' },
            { kind: 'stamp4', from: '2022-06-15' },
          ],
    trips: seed % 2 ? [] : [{ departed: '2025-07-01', returned: '2025-07-20' }],
    pathways: [...IRELAND_PATHWAYS],
  };
}
const samples = [0, 1, 2, 3, 4, 5].map((seed) => filled(seed, seed >= 3));
// Each sample runs all 16 pathways; CI runners are about three times slower.
const slow = 120_000;

test(
  'each pathway sees every answer the engine reads for it, whatever else is selected',
  () => {
    const differences: string[] = [];
    for (const [seed, draft] of samples.entries()) {
      const together = ie.run(draft, 'en').columns[0].pathways;
      for (const id of IRELAND_PATHWAYS) {
        const request = irelandRequest(draft, id);
        // The family stage decides whether independent Stamp 4 reads the
        // family application; the stage answers are written into it.
        const application = request.family?.application && {
          ...draft.family?.application,
          registrationStage: request.family.application.registrationStage,
        };
        // The same answers without removing questions hidden for this pathway.
        const unpruned = evaluateIrelandFull({
          ...draft,
          permissions: draft.permissions ?? [],
          trips: draft.trips ?? [],
          registration: {
            ...draft.registration,
            stage: request.registration?.stage,
          },
          family:
            id === 'IE-STAMP4-INDEPENDENT-FAMILY' && !draft.familyStage
              ? { ...draft.family, application: undefined }
              : application
                ? { ...draft.family, application }
                : draft.family,
          pathways: [id],
          locale: 'en',
        }).columns[0].pathways[0];
        const pruned = evaluateIrelandFull({ ...request, locale: 'en' })
          .columns[0].pathways[0];
        if (JSON.stringify(pruned) !== JSON.stringify(unpruned))
          differences.push(`hidden answer read: seed ${seed} ${id}`);
        const alone = ie.run({ ...draft, pathways: [id] }, 'en').columns[0]
          .pathways[0];
        if (
          JSON.stringify(alone) !==
          JSON.stringify(together.find((pathway) => pathway.id === id))
        )
          differences.push(`depends on other pathways: seed ${seed} ${id}`);
      }
    }
    expect(differences).toEqual([]);
  },
  slow,
);

// What each selected pathway assesses: its title and the conditions it checks.
const assessed = (draft: IrelandDraft) =>
  ie.run(draft, 'en').columns[0].pathways.map(
    (route) =>
      `${route.id} ${route.title}: ${route.checks
        .map((c) => c.id)
        .sort()
        .join(' ')}`,
  );
const addDays = (date: string, days: number) =>
  new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000)
    .toISOString()
    .slice(0, 10);
// Independent Stamp 4 after five years on family reunification (review99-2
// problem 1 and review99-3 problem 1).
const independentFamily: IrelandDraft = {
  ...workDraft,
  step: 4,
  pathways: ['IE-STAMP4-INDEPENDENT-FAMILY'],
  permissions: [{ kind: 'stamp4', from: '2019-01-01' }],
  family: {
    relationship: 'spouse',
    establishedFamilyPermission: true,
    sponsorLawfulAndResident: true,
    dependentPeriods: [{ from: '2019-01-01' }],
    nextRenewalOn: '2026-12-20',
  },
};

test(
  'no comparison knob changes what a pathway assesses',
  () => {
    const both: IrelandDraft = {
      ...independentFamily,
      pathways: ['IE-STAMP4-INDEPENDENT-FAMILY', 'IE-STAMP4-IRISH-FAMILY'],
    };
    const application: NonNullable<IrelandDraft['family']>['application'] = {
      channel: 'ordinary',
      grossTaxYears: [70000, 80000, 90000],
      familyEvidenceComplete: true,
    };
    const fixtures: [string, IrelandDraft][] = [
      ['work upgrade', workDraft],
      ['work renewal', { ...workDraft, workStage: 'renewal' }],
      [
        'naturalisation',
        {
          ...naturalisationDraft,
          trips: [{ departed: '2026-01-01', returned: '2026-01-20' }],
        },
      ],
      ['independent Stamp 4', independentFamily],
      ['both family pathways', both],
      [
        'both family pathways with an application',
        {
          ...both,
          family: { ...both.family, sponsorIrish: true, application },
        },
      ],
      [
        'independent Stamp 4 with a family application',
        {
          ...independentFamily,
          familyStage: 'application',
          family: {
            ...independentFamily.family,
            sponsorCategory: 'B',
            application,
          },
        },
      ],
      [
        'family renewal',
        {
          ...independentFamily,
          familyStage: 'renewal',
          family: {
            ...independentFamily.family,
            application: { familyEvidenceComplete: true },
          },
        },
      ],
      [
        'family first registration',
        {
          ...independentFamily,
          familyStage: 'first',
          family: {
            ...independentFamily.family,
            application: { channel: 'ordinary' },
          },
        },
      ],
      [
        'Irish citizen’s partner',
        {
          ...independentFamily,
          pathways: ['IE-STAMP4-IRISH-FAMILY'],
          family: { relationship: 'spouse', sponsorIrish: true },
        },
      ],
      [
        'Stamp 5 and LTR',
        {
          ...workDraft,
          pathways: ['IE-STAMP5', 'IE-LTR-PRINCIPAL', 'IE-LTR-FAMILY'],
          permissions: [{ kind: 'stamp1-csep', from: '2016-01-01' }],
          trips: [{ departed: '2024-03-01', returned: '2024-03-20' }],
          ltr: { validPermission: true, employment: 'employed' },
        },
      ],
      [
        'Stamp 5 and LTR renewals',
        {
          ...workDraft,
          pathways: ['IE-STAMP5', 'IE-LTR-PRINCIPAL'],
          permissions: [{ kind: 'stamp5', from: '2020-01-01' }],
          stamp5Stage: 'renewal',
          ltrStage: 'renewal',
        },
      ],
      [
        'EU and WA',
        {
          ...workDraft,
          pathways: ['IE-EU-PERMANENT', 'IE-WA-PERMANENT'],
          eu: { role: 'citizen' },
          waStage: 'renewal',
          wa: {
            role: 'citizen',
            document: { currentCardExpiresOn: '2027-03-01' },
          },
        },
      ],
      ['generated answers', samples[0]],
      ['generated sparse answers', samples[3]],
    ];
    const ids = ie.whatif.focusControls;
    const problems: string[] = [];
    for (const [name, draft] of fixtures) {
      const knobs = ie.whatif.initial(draft);
      const before = ie.whatif.apply(draft, knobs);
      const shown = render(
        <IrelandWhatIfControls
          afterDraft={before}
          knobs={knobs}
          errors={{}}
          update={() => {}}
        />,
      );
      const variants: [keyof typeof ids, Partial<typeof knobs>][] = [
        ['date', { simulationDate: addDays(knobs.simulationDate, 90) }],
        ['date', { simulationDate: addDays(knobs.simulationDate, -90) }],
        ['trips', { noTrips: true }],
        [
          'employment',
          { employmentStart: addDays(knobs.employmentStart ?? day, -120) },
        ],
        ['employment', { employmentStart: undefined }],
        ['irp', { irpExpiresOn: addDays(knobs.irpExpiresOn ?? day, 200) }],
        ['irp', { irpExpiresOn: undefined }],
        ['income', { income: 60000 }],
        ['income', { income: 10 }],
      ];
      const object = assessed(before);
      for (const [knob, patch] of variants) {
        // Only controls shown on the comparison page can be changed.
        if (!shown.includes(`id="${ids[knob]}"`)) continue;
        const next = { ...knobs, ...patch };
        const after = ie.whatif.apply(draft, next);
        if (Object.keys(ie.whatif.validate(after, next)).length) continue;
        if (JSON.stringify(assessed(after)) !== JSON.stringify(object))
          problems.push(`${name}: ${knob} ${JSON.stringify(patch)}`);
      }
    }
    // Every knob is covered by the variants above.
    expect(Object.keys(ids).sort()).toEqual([
      'date',
      'employment',
      'income',
      'irp',
      'trips',
    ]);
    expect(problems).toEqual([]);

    // review99-3 problem 1: the sponsor’s income is not asked for the change
    // to independent Stamp 4 alone, and setting it changes nothing there.
    const knobs = ie.whatif.initial(independentFamily);
    const controls = render(
      <IrelandWhatIfControls
        afterDraft={ie.whatif.apply(independentFamily, knobs)}
        knobs={knobs}
        errors={{}}
        update={() => {}}
      />,
    );
    expect(controls).not.toContain(`id="${ids.income}"`);
    const id = 'IE-STAMP4-INDEPENDENT-FAMILY';
    expect(
      pathway(
        ie.whatif.apply(independentFamily, { ...knobs, income: 60000 }),
        id,
      ),
    ).toEqual(pathway(independentFamily, id));
    expect(pathway(independentFamily, id)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2026-12-20',
    });
  },
  slow,
);

test('independent Stamp 4 assesses a family application only when the family step asks for it', () => {
  const id = 'IE-STAMP4-INDEPENDENT-FAMILY';
  const html = (draft: IrelandDraft) =>
    render(
      IrelandSimulatePage().props.children({
        draft,
        errors: {},
        update: () => {},
      }),
    );
  const alone = pathway(independentFamily, id);
  // review99-2 risk 1: an application answer kept in the draft no longer adds
  // the application checks to the change to independent Stamp 4.
  const answered: IrelandDraft = {
    ...independentFamily,
    family: {
      ...independentFamily.family,
      application: { date: '2026-11-01' },
    },
  };
  expect(pathway(answered, id)).toEqual(alone);
  expect(html(independentFamily)).not.toContain(
    `<summary>${t('ie.form.section.famChannel')}`,
  );
  // Application answers for the Irish citizen's partner stay on that pathway.
  const both: IrelandDraft = {
    ...answered,
    pathways: [id, 'IE-STAMP4-IRISH-FAMILY'],
  };
  expect(html(both)).toContain(`<summary>${t('ie.form.section.famChannel')}`);
  expect(pathway(both, id)).toEqual(alone);
  expect(
    pathway(both, 'IE-STAMP4-IRISH-FAMILY').checks.map((c) => c.id),
  ).toContain('IE-B14');
  // Choosing the family application assesses it, even before any answer.
  const applying: IrelandDraft = {
    ...independentFamily,
    familyStage: 'application',
  };
  expect(html(applying)).toContain(
    `<summary>${t('ie.form.section.famChannel')}`,
  );
  expect(html(applying)).toContain(t('ie.option.familyStage.application'));
  const route = pathway(applying, id);
  expect(route.title).toBe(alone.title);
  expect(route.checks.map((c) => c.id)).toEqual(
    expect.arrayContaining(['IE-B11', 'IE-B12', 'IE-B14', 'IE-B17']),
  );
  // Once chosen, answering the application changes the checks' results only.
  expect(
    pathway({ ...applying, family: answered.family }, id).checks.map(
      (c) => c.id,
    ),
  ).toEqual(route.checks.map((c) => c.id));
});

test('minors on the Irish associations and public service routes can be represented', () => {
  const minor: IrelandDraft = {
    ...naturalisationDraft,
    dateOfBirth: '2014-03-01',
    citizenship: {
      ...naturalisationDraft.citizenship,
      minor: { authorisedRepresentative: true },
    },
  };
  for (const id of ['IE-IRISH-ASSOCIATIONS', 'IE-PUBLIC-SERVICE'] as const) {
    const draft = { ...minor, pathways: [id] };
    const a01 = pathway(draft, id).checks.find((c) => c.id === 'IE-A01');
    expect(a01?.status).toBe('MET');
    const html = render(
      IrelandSimulatePage().props.children({
        draft,
        errors: {},
        update: () => {},
      }),
    );
    expect(html).toContain(
      'id="ie-citizenship-minor-authorisedRepresentative"',
    );
    // Questions and sections only other routes use stay hidden.
    expect(html).not.toContain('id="ie-citizenship-minor-characterWaived"');
    expect(html).not.toContain(t('ie.form.section.natSpouse'));
    // The result does not change when another minor route is also selected.
    expect(
      pathway({ ...draft, pathways: [id, 'IE-MINOR-BORN-IN-STATE'] }, id),
    ).toEqual(pathway(draft, id));
  }
});

test('a recognised refugee on ordinary naturalisation can confirm the fee exemption', () => {
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    citizenship: {
      ...naturalisationDraft.citizenship,
      protection: {
        kind: 'convention-refugee',
        validRecognition: true,
        certificationFeeExemptionConfirmed: true,
      },
    },
  };
  const a10 = pathway(draft, 'IE-NATURALISATION').checks.find(
    (c) => c.id === 'IE-A10',
  )!;
  expect(a10.status).toBe('MET');
  expect(a10.explanation).toContain('€0');
  expect(
    pathway(
      { ...draft, pathways: ['IE-NATURALISATION', 'IE-PROTECTION'] },
      'IE-NATURALISATION',
    ),
  ).toEqual(pathway(draft, 'IE-NATURALISATION'));
});

test('first registration and renewal are chosen on each pathway’s own step', () => {
  const stage1 = render(
    IrelandSimulatePage().props.children({
      draft: { ...workDraft, step: 1 },
      errors: {},
      update: () => {},
    }),
  );
  expect(stage1).not.toContain('id="ie-registration-stage"');
  // An IRP renewal answer kept from elsewhere does not replace the upgrade.
  const stale = {
    ...workDraft,
    registration: { ...registration, stage: 'renewal' },
  } satisfies IrelandDraft;
  expect(pathway(stale, 'IE-STAMP4-21')).toEqual(
    pathway(workDraft, 'IE-STAMP4-21'),
  );
  expect(pathway(workDraft, 'IE-STAMP4-21').title).toBe(
    '就业类 Stamp 4（CSEP、研究员、多地点 GEP 医师）',
  );
  const renewal = pathway(
    { ...workDraft, workStage: 'renewal' },
    'IE-STAMP4-21',
  );
  expect(renewal.title).toBe('现有许可续期');
  expect(renewal.checks.map((c) => c.id)).toContain('IE-IRP-CHECKLIST');
  expect(
    pathway({ ...workDraft, workStage: 'first' }, 'IE-STAMP4-21').title,
  ).toBe('首次登记');

  // Stamp 5 and LTR stay applications unless their own step says renewal.
  const residence: IrelandDraft = {
    ...workDraft,
    pathways: ['IE-STAMP5', 'IE-LTR-PRINCIPAL', 'IE-EU-PERMANENT'],
    permissions: [{ kind: 'stamp1-csep', from: '2016-01-01' }],
    stamp5: { renewWithPassport: true },
    ltr: { maintenance: { renewal: true } as never },
    eu: { role: 'citizen' },
  };
  const ids = (id: string, draft = residence) =>
    pathway(draft, id).checks.map((c) => c.id);
  expect(ids('IE-STAMP5')).toContain('IE-WCATT-TIME');
  expect(ids('IE-LTR-PRINCIPAL')).toContain('IE-C01');
  expect(ids('IE-LTR-PRINCIPAL')).not.toContain('IE-IRP-RENEWAL-WINDOW');
  expect(ids('IE-EU-PERMANENT')).not.toContain('IE-IRP-RENEWAL-WINDOW');
  const renewing: IrelandDraft = {
    ...residence,
    stamp5Stage: 'renewal',
    ltrStage: 'renewal',
    euStage: 'renewal',
  };
  expect(ids('IE-STAMP5', renewing)).not.toContain('IE-WCATT-TIME');
  expect(ids('IE-STAMP5', renewing)).toContain('IE-IRP-RENEWAL-WINDOW');
  expect(ids('IE-LTR-PRINCIPAL', renewing)).toContain('IE-IRP-RENEWAL-WINDOW');
  expect(ids('IE-EU-PERMANENT', renewing)).toContain('IE-IRP-RENEWAL-WINDOW');
  for (const [step, names] of [
    [3, ['workStage']],
    [5, ['stamp5Stage', 'ltrStage']],
    [6, ['euStage']],
  ] as const) {
    const html = render(
      IrelandSimulatePage().props.children({
        draft: { ...renewing, pathways: [...IRELAND_PATHWAYS], step },
        errors: {},
        update: () => {},
      }),
    );
    for (const name of names) expect(html).toContain(`id="ie-${name}"`);
  }
});

test('the family step asks what to assess, and a renewal answer does not replace the change to independent Stamp 4', () => {
  // review99-2 problem 1: independent Stamp 4 from family reunification.
  const family: IrelandDraft = {
    ...workDraft,
    step: 4,
    pathways: ['IE-STAMP4-INDEPENDENT-FAMILY'],
    permissions: [{ kind: 'stamp4', from: '2019-01-01' }],
    family: {
      relationship: 'spouse',
      establishedFamilyPermission: true,
      sponsorLawfulAndResident: true,
      dependentPeriods: [{ from: '2019-01-01' }],
      nextRenewalOn: '2026-12-20',
    },
  };
  const id = 'IE-STAMP4-INDEPENDENT-FAMILY';
  const independent = pathway(family, id);
  expect(independent).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2026-12-20',
    title: '家庭团聚转独立 Stamp 4',
  });
  expect(independent.checks.map((c) => c.id)).toEqual(
    expect.arrayContaining(['IE-B11', 'IE-B12']),
  );
  // A stage answer kept in the family application from before is ignored.
  const stale: IrelandDraft = {
    ...family,
    family: { ...family.family, application: { registrationStage: 'renewal' } },
  };
  expect(pathway(stale, id)).toEqual(independent);
  const irish: IrelandDraft = {
    ...family,
    pathways: ['IE-STAMP4-IRISH-FAMILY'],
    family: { relationship: 'spouse', sponsorIrish: true },
  };
  expect(
    pathway(
      {
        ...irish,
        family: {
          ...irish.family,
          application: { registrationStage: 'renewal' },
        },
      },
      'IE-STAMP4-IRISH-FAMILY',
    ),
  ).toEqual(pathway(irish, 'IE-STAMP4-IRISH-FAMILY'));

  // The family step asks it first; unanswered is the application or change.
  expect(topFields.familyStage).toMatchObject({
    blank: 'new',
    hint: 'familyStage',
  });
  const html = render(
    IrelandSimulatePage().props.children({
      draft: family,
      errors: {},
      update: () => {},
    }),
  );
  expect(html).toContain('id="ie-familyStage"');
  expect(html.indexOf('id="ie-familyStage"')).toBeLessThan(
    html.indexOf(t('ie.form.section.famRelationship')),
  );
  expect(html).toContain(t('ie.option.familyStage.new'));
  expect(html).not.toContain('registrationStage');
  for (const key of ['ie.hint.familyStage', 'ie.form.intro4'] as const)
    expect(t(key)).toContain('转独立');

  // Renewal and first registration are chosen here.
  const renewal = pathway({ ...family, familyStage: 'renewal' }, id);
  expect(renewal.title).toBe('现有家庭许可续期');
  expect(renewal.checks.map((c) => c.id)).not.toContain('IE-B12');
  const first: IrelandDraft = {
    ...family,
    familyStage: 'first',
    family: { ...family.family, application: { channel: 'ordinary' } },
  };
  expect(pathway(first, id).title).toBe('首次登记');
  expect(ie.validateStep(first)).toEqual({});
  // A first registration needs a channel that has one; otherwise the answer
  // would quietly assess the application instead. The error is also on the
  // channel, so its section opens (review99-3 suggestion 1).
  const channelErrors = (key: TranslationKey) => ({
    'ie-familyStage': key,
    'ie-family-application-channel': key,
  });
  for (const channel of [
    undefined,
    'spouse-in-state',
    'de-facto-in-state',
  ] as const)
    expect(
      ie.validateStep({
        ...first,
        family: { ...first.family, application: { channel } },
      }),
    ).toEqual(channelErrors('ie.error.familyFirstChannel'));
  expect(t('ie.error.familyFirstChannel')).toContain(
    t('ie.form.section.famChannel'),
  );
  const wrongChannel: IrelandDraft = {
    ...first,
    family: { ...first.family, application: { channel: 'spouse-in-state' } },
  };
  const opened = render(
    IrelandSimulatePage().props.children({
      draft: wrongChannel,
      errors: ie.validateStep(wrongChannel),
      update: () => {},
    }),
  );
  expect(opened).toMatch(
    new RegExp(
      `<details open="" [^>]*><summary>${t('ie.form.section.famChannel')}`,
    ),
  );
  // Direct registration as an Irish citizen's spouse is itself a first
  // registration: it must be chosen as one, not left as the application
  // (review99-3 suggestion 2).
  const direct = (familyStage: IrelandDraft['familyStage'], id = irish) =>
    ie.validateStep({
      ...id,
      familyStage,
      family: { ...id.family, application: { channel: 'spouse-registration' } },
    });
  expect(direct(undefined)).toEqual(
    channelErrors('ie.error.familySpouseRegistration'),
  );
  expect(direct('application', family)).toEqual(
    channelErrors('ie.error.familySpouseRegistration'),
  );
  expect(direct('first')).toEqual({});
  expect(direct('renewal')).toEqual({});
  // Not asked for independent Stamp 4 alone, so not checked either.
  expect(direct(undefined, family)).toEqual({});
  for (const key of ['ie.error.familySpouseRegistration'] as const)
    expect(t(key)).toContain(t('ie.option.familyStage.first'));
  expect(t('ie.hint.familyStage')).not.toContain('不改选');
});

test('work renewals and EU acquisition say what their dates and blanks mean', () => {
  // review99-2 suggestion 1: a renewal does not need the employer’s letter.
  const renewal = pathway(
    {
      ...workDraft,
      workStage: 'renewal',
      registration: {
        ...registration,
        irpExpiresOn: '2027-06-30',
        checklistComplete: true,
      },
    },
    'IE-STAMP4-21',
  );
  expect(renewal).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2027-04-07',
  });
  expect(renewal.summary).toContain(t('ie.result.projected'));
  expect(renewal.summary).not.toContain(t('ie.result.projectedWork'));
  expect(pathway(workDraft, 'IE-STAMP4-21').summary).toContain(
    t('ie.result.projectedWork'),
  );
  // review99-2 suggestion 2: unanswered acquisition is assessed as ordinary.
  const html = render(
    IrelandSimulatePage().props.children({
      draft: {
        ...workDraft,
        step: 6,
        pathways: ['IE-EU-PERMANENT'],
        eu: { role: 'citizen' },
      },
      errors: {},
      update: () => {},
    }),
  );
  expect(html).toContain(t('ie.option.acquisition.default'));
  expect(t('ie.option.acquisition.default')).toContain(
    t('ie.option.acquisition.ordinary'),
  );
});

// Leaf questions and innermost groups shown for one pathway, as draft paths.
type Unit = { path: string[]; field: IrelandField };
function units(
  fields: IrelandFields,
  draft: IrelandDraft,
  path: string[] = [],
): Unit[] {
  return Object.entries(fields).flatMap(([name, field]): Unit[] => {
    if (!shownField(field, draft)) return [];
    const at = [...path, name];
    if (field.type === 'group') {
      const inner = units(field.fields, draft, at);
      return Object.values(field.fields).some((f) => f.type === 'group')
        ? inner
        : [{ path: at, field }, ...inner];
    }
    return ['boolean', 'choice', 'date', 'integer', 'number'].includes(
      field.type,
    )
      ? [{ path: at, field }]
      : [];
  });
}
const answerAt = (draft: IrelandDraft, path: string[]) =>
  path.reduce<unknown>(
    (value, key) => (value as Record<string, unknown> | undefined)?.[key],
    draft,
  );
function withAnswer(
  draft: IrelandDraft,
  path: string[],
  value: unknown,
): IrelandDraft {
  const copy = structuredClone(draft) as unknown as Record<string, unknown>;
  let record = copy;
  for (const key of path.slice(0, -1))
    record = (record[key] ??= {}) as Record<string, unknown>;
  if (value === undefined) delete record[path.at(-1)!];
  else record[path.at(-1)!] = value;
  return copy as unknown as IrelandDraft;
}
const within = (outer: string[], inner: string[]) =>
  outer.every((key, i) => inner[i] === key);
const saysBlankIsNo = (field: IrelandField) =>
  !!field.hint &&
  t(`ie.hint.${field.hint}` as TranslationKey, 'zh-CN').includes(
    '未填时按「否」核对',
  ) &&
  t(`ie.hint.${field.hint}` as TranslationKey, 'en').includes(
    'Blank counts as “No”',
  );

test(
  'stage hints list exactly the answers the engine reads as met when blank',
  () => {
    // Every answer the hint names, as dotted draft paths (review99-2 problem 2).
    type Item = {
      zh: string;
      en: string;
      paths: string[][];
      only?: IrelandFullPathwayId[];
      /** Only for this answer to the stage question. */
      when?: 'first' | 'renewal';
    };
    const item = (
      zh: string,
      en: string,
      paths: string[],
      only?: IrelandFullPathwayId[],
      when?: Item['when'],
    ): Item => ({
      zh,
      en,
      paths: paths.map((path) => path.split('.')),
      only,
      when,
    });
    const validIrp = item(
      'IRP 登记的有效许可',
      'valid permission in the IRP section',
      ['registration.validPermission'],
    );
    const shared = (group: string) => [
      item('遵守许可条件', 'compliance with permission conditions', [
        `${group}.termsComplied`,
      ]),
      item(
        '品格（刑事记录与披露）',
        'character (criminal record and disclosure)',
        [`${group}.character`],
      ),
      item('公帑负担', 'burden on the State', [`${group}.burden`]),
    ];
    const treatyItems = (group: string, id: IrelandFullPathwayId) => [
      item(
        '住址与身份变化通知',
        'address and status notices',
        [`${group}.document.addressAndStatusNotified`],
        [id],
      ),
      item(
        '长期出境通知',
        'prolonged absence notices',
        [`${group}.document.prolongedAbsenceNotified`],
        [id],
      ),
      item(
        '公共政策与安全审查',
        'public policy and security review',
        [`${group}.document.publicInterest`],
        [id],
      ),
    ];
    const listed: Record<string, Item[]> = {
      stamp5Stage: [
        validIrp,
        item('已获批 Stamp 5', 'Stamp 5 granted', ['stamp5.grantReceived']),
        item('护照与 IRP 材料', 'passport and IRP evidence', [
          'stamp5.passportAndIrpEvidence',
        ]),
        ...shared('stamp5'),
        item('就业或积极求职', 'working or seeking work', [
          'stamp5.employmentEfforts',
        ]),
        item(
          '获批后单一年度最长出境月数',
          'longest time abroad in a grant year',
          ['stamp5.longestAnnualAbsenceMonths'],
        ),
      ],
      ltrStage: [
        validIrp,
        item('IRP 登记的护照', 'passport in the IRP section', [
          'registration.passportValid',
        ]),
        item('IRP 登记的住址', 'address in the IRP section', [
          'registration.addressCurrent',
        ]),
        item('IRP 登记的清单材料', 'checklist documents in the IRP section', [
          'registration.checklistComplete',
        ]),
        ...shared('ltr'),
        item(
          '出境情况（最长出境天数与是否在允许范围内）',
          'travel (most days abroad and whether within the limit)',
          [
            'ltr.maintenance.largestCalendarYearAbsenceDays',
            'ltr.maintenance.tripsPermittedOrExceptionConfirmed',
          ],
        ),
        item(
          '主申请人持续就业或求职并在境内居住',
          'for the principal, working or seeking work and living in the State',
          ['ltr.maintenance.workEffortsAndResidence'],
          ['IE-LTR-PRINCIPAL'],
        ),
      ],
      treatyStage: [
        validIrp,
        ...treatyItems('eu', 'IE-EU-PERMANENT'),
        ...treatyItems('wa', 'IE-WA-PERMANENT'),
      ],
      workStage: [],
      familyStage: [
        item(
          '与担保人的关系（家庭团聚转独立 Stamp 4 未填时按非 de facto 核对，不查共同住址）',
          'relationship to the sponsor (for independent Stamp 4 from family reunification, blank is checked as not de facto, without joint address)',
          ['family.relationship'],
          ['IE-STAMP4-INDEPENDENT-FAMILY'],
          'first',
        ),
      ],
    };
    // Drafts that answer every question the stage reads favourably.
    const irp = {
      basis: 'required',
      irpExpiresOn: '2026-12-31',
      validPermission: true,
      passportValid: true,
      addressCurrent: true,
      checklistComplete: true,
      registrationDate: day,
      feeExemption: 'none',
      feePrepared: true,
    } as const;
    const base: IrelandDraft = {
      version: 1,
      step: 0,
      completed: true,
      simulationDate: day,
      pathways: [],
      dateOfBirth: '1980-01-01',
      birthplace: 'elsewhere',
      currentLocation: 'state',
      permissions: [{ kind: 'stamp4', from: '2015-01-01' }],
      trips: [],
      registration: irp,
    };
    const ltr = {
      validPermission: true,
      termsComplied: true,
      character: good,
      burden: { benefit: 'none' },
      family: { eligibleDependentRelationship: true, principalHoldsLtr: true },
      maintenance: {
        largestCalendarYearAbsenceDays: 0,
        tripsPermittedOrExceptionConfirmed: true,
        workEffortsAndResidence: true,
        previousGrantYearsEvidence: true,
      },
    } as const;
    const treaty = {
      role: 'family',
      nonEuFamily: true,
      document: {
        inState: true,
        currentCardCategory: 'permanent',
        identityAndResidenceEvidence: true,
        addressAndStatusNotified: true,
        prolongedAbsenceNotified: true,
        publicInterest: 'clear',
      },
    } as const;
    const work: Partial<IrelandDraft> = {
      permissions: [{ kind: 'stamp1-csep', from: '2025-05-20' }],
    };
    const spouse = {
      relationship: 'spouse',
      sponsorIrish: false,
      establishedFamilyPermission: true,
      application: {
        familyEvidenceComplete: true,
        channel: 'ordinary',
        entryOrConversionValid: true,
      },
    } as const;
    const irishPartner = {
      relationship: 'de-facto',
      sponsorIrish: true,
      establishedFamilyPermission: true,
      livingTogether: true,
      application: {
        familyEvidenceComplete: true,
        addressEvidence: true,
        channel: 'de-facto-overseas',
        entryOrConversionValid: true,
      },
    } as const;
    const cases: [string, IrelandFullPathwayId, Partial<IrelandDraft>][] = [
      [
        'stamp5Stage',
        'IE-STAMP5',
        {
          stamp5Stage: 'renewal',
          permissions: [{ kind: 'stamp5', from: '2020-01-01' }],
          stamp5: {
            grantReceived: true,
            passportAndIrpEvidence: true,
            termsComplied: true,
            character: good,
            burden: { benefit: 'none' },
            employmentEfforts: true,
            longestAnnualAbsenceMonths: 1,
          },
        },
      ],
      ['ltrStage', 'IE-LTR-PRINCIPAL', { ltrStage: 'renewal', ltr }],
      ['ltrStage', 'IE-LTR-FAMILY', { ltrStage: 'renewal', ltr }],
      ['treatyStage', 'IE-EU-PERMANENT', { euStage: 'renewal', eu: treaty }],
      ['treatyStage', 'IE-WA-PERMANENT', { waStage: 'renewal', wa: treaty }],
      ['workStage', 'IE-STAMP4-21', { ...work, workStage: 'renewal' }],
      ['workStage', 'IE-STAMP4-21', { ...work, workStage: 'first' }],
      [
        'familyStage',
        'IE-STAMP4-INDEPENDENT-FAMILY',
        { familyStage: 'renewal', family: spouse },
      ],
      [
        'familyStage',
        'IE-STAMP4-INDEPENDENT-FAMILY',
        { familyStage: 'first', family: spouse },
      ],
      [
        'familyStage',
        'IE-STAMP4-IRISH-FAMILY',
        { familyStage: 'renewal', family: irishPartner },
      ],
      [
        'familyStage',
        'IE-STAMP4-IRISH-FAMILY',
        { familyStage: 'first', family: irishPartner },
      ],
    ];
    const stageKeys = [
      'workStage',
      'familyStage',
      'stamp5Stage',
      'ltrStage',
      'euStage',
      'waStage',
    ];
    const problems: string[] = [];
    for (const [hint, id, answers] of cases) {
      const draft: IrelandDraft = { ...base, ...answers, pathways: [id] };
      // The pathway status and date, and the deciding checks not yet met.
      const seen = new Map<string, string>();
      const outcome = (next: IrelandDraft) => {
        const key = JSON.stringify(next);
        if (!seen.has(key)) {
          const route = pathway(next, id);
          seen.set(
            key,
            JSON.stringify([
              route.status,
              route.earliestDate,
              ...route.checks
                .filter(
                  (c) =>
                    (c.kind === 'requirement' || c.kind === 'time') &&
                    c.status !== 'MET',
                )
                .map((c) => `${c.id} ${c.status}`),
            ]),
          );
        }
        return seen.get(key)!;
      };
      const before = outcome(draft);
      const blank = (paths: string[][]) =>
        outcome(
          paths.reduce(
            (next, path) => withAnswer(next, path, undefined),
            draft,
          ),
        );
      // Questions in groups the draft answers (a new group needs its starred
      // questions first).
      const shown = units(topFields, draft).filter(
        ({ path }) =>
          path[0] !== 'simulationDate' &&
          !stageKeys.includes(path[0]) &&
          (path.length === 1 ||
            answerAt(draft, path.slice(0, -1)) !== undefined),
      );
      const leaves = shown.filter(({ field }) => field.type !== 'group');
      // An answer is read when another answer to it changes the result.
      const read = ({ path, field }: Unit) =>
        field.type === 'boolean'
          ? outcome(withAnswer(draft, path, true)) !==
            outcome(withAnswer(draft, path, false))
          : (field.type === 'choice'
              ? field.options
              : field.type === 'date'
                ? ['2000-01-01', day, '2040-01-01']
                : [0, 1000]
            ).some(
              (value) => outcome(withAnswer(draft, path, value)) !== before,
            );
      const stageAnswer = stageKeys
        .map((key) => answers[key as keyof IrelandDraft])
        .find(Boolean);
      const items = listed[hint].filter(
        (item) =>
          (!item.only || item.only.includes(id)) &&
          (!item.when || item.when === stageAnswer),
      );
      // Where you are falls back to the treaty document's own answer.
      const fallback: Record<string, string[]> = {
        currentLocation: [
          id === 'IE-WA-PERMANENT' ? 'wa' : 'eu',
          'document',
          'inState',
        ],
      };
      for (const { path, field } of shown) {
        // A choice whose blank option names its meaning is not a hidden "yes".
        if (field.blank) continue;
        const other = fallback[path.join('.')];
        if (
          other &&
          answerAt(draft, other) !== undefined &&
          blank([path, other]) !== before
        )
          continue;
        const asMet =
          field.type === 'group'
            ? answerAt(draft, path) !== undefined &&
              blank([path]) === before &&
              leaves.some((leaf) => within(path, leaf.path) && read(leaf))
            : field.type === 'boolean'
              ? read({ path, field }) &&
                blank([path]) === outcome(withAnswer(draft, path, true))
              : answerAt(draft, path) !== undefined &&
                blank([path]) === before &&
                read({ path, field });
        const listedHere = items.some((item) =>
          item.paths.some((p) => within(p, path)),
        );
        if (asMet && !listedHere)
          problems.push(`${id} ${hint}: ${path.join('.')} is met when blank`);
        // A yes-or-no question read as "No" when blank says so in its own
        // hint, unless the stage hint lists it (review99-3 risk 1).
        const asNo =
          field.type === 'boolean' &&
          read({ path, field }) &&
          blank([path]) === outcome(withAnswer(draft, path, false));
        if (asNo && !listedHere && !saysBlankIsNo(field))
          problems.push(`${id} ${hint}: ${path.join('.')} is no when blank`);
      }
      for (const item of items) {
        if (blank(item.paths) !== before)
          problems.push(`${id} ${hint}: ${item.zh} is not met when blank`);
        if (
          !leaves.some(
            (leaf) =>
              item.paths.some((p) => within(p, leaf.path)) && read(leaf),
          )
        )
          problems.push(`${id} ${hint}: ${item.zh} is not read`);
      }
    }
    expect(problems).toEqual([]);
    // The hint lists the items after its colon, separated by semicolons.
    for (const [hint, items] of Object.entries(listed)) {
      const zh = t(`ie.hint.${hint}` as TranslationKey, 'zh-CN');
      const en = t(`ie.hint.${hint}` as TranslationKey, 'en');
      const names = [...new Map(items.map((item) => [item.zh, item])).values()];
      if (!names.length) {
        expect(zh, hint).not.toContain('按满足核对');
        expect(en, hint).not.toContain('count as met');
        continue;
      }
      expect(zh.slice(zh.lastIndexOf('：') + 1, -1).split('；'), hint).toEqual(
        names.map((item) => item.zh),
      );
      expect(en.slice(en.lastIndexOf(': ') + 2, -1).split('; '), hint).toEqual(
        names.map((item) => item.en),
      );
    }
    expect(topFields.workStage.hint).toBe('workStage');
    expect(topFields.familyStage.hint).toBe('familyStage');
    expect(topFields.stamp5Stage.hint).toBe('stamp5Stage');
    expect(topFields.ltrStage.hint).toBe('ltrStage');
    expect(topFields.euStage.hint).toBe('treatyStage');
    expect(topFields.waStage.hint).toBe('treatyStage');
  },
  slow,
);

test('the legacy Stamp 1G clock and other checks that do not decide a pathway stay out of the gaps', () => {
  const draft: IrelandDraft = {
    ...workDraft,
    pathways: ['IE-STAMP4-INDEPENDENT-FAMILY'],
    permissions: [{ kind: 'stamp4', from: '2019-01-01' }],
    family: {
      relationship: 'spouse',
      establishedFamilyPermission: true,
      sponsorLawfulAndResident: true,
      dependentPeriods: [{ from: '2019-01-01' }],
      nextRenewalOn: '2026-12-20',
    },
  };
  const route = pathway(draft, 'IE-STAMP4-INDEPENDENT-FAMILY');
  expect(route).toMatchObject({ status: 'FUTURE', earliestDate: '2026-12-20' });
  const legacy = route.checks.find((c) => c.id === 'IE-FAMILY-LEGACY-TIME')!;
  expect(legacy).toMatchObject({ kind: 'information', status: 'NOT_MET' });
  expect(legacy.title).toBe(t('ie.policy.rule.familyLegacyTime'));
  expect(legacy.title).toContain('旧计时参考');
  expect(legacy.explanation.startsWith(t('ie.result.legacyReference'))).toBe(
    true,
  );
  expect(gapRules(route).map((c) => c.id)).not.toContain(
    'IE-FAMILY-LEGACY-TIME',
  );
  expect(ie.whatif.focusForRule('IE-FAMILY-LEGACY-TIME', route.id)).toBe(
    undefined,
  );
  const html = render(
    <ResultView country={ie} result={ie.run(draft, 'zh-CN')} draft={draft} />,
  );
  const gap = html.slice(html.indexOf(t('gap.title')));
  expect(gap.slice(0, gap.indexOf('</section>'))).not.toContain(legacy.title);

  // e-vetting never decides naturalisation, so it has no comparison control.
  const vetting = pathway(
    {
      ...naturalisationDraft,
      citizenship: {
        ...naturalisationDraft.citizenship,
        vetting: 'outstanding',
      },
    },
    'IE-NATURALISATION',
  );
  expect(vetting.status).toBe('MET');
  expect(vetting.checks.find((c) => c.id === 'IE-A03')?.kind).toBe(
    'information',
  );
  expect(ie.whatif.focusForRule('IE-A03', vetting.id)).toBeUndefined();
  expect(Object.keys(ie.whatif.focusControls)).not.toContain('vetting');
  for (const check of [...route.checks, ...vetting.checks])
    expect(check.kind, check.id).toBeDefined();
});

test(
  'the policy page lists every pending detail a condition can show in results',
  () => {
    const listed = new Map(
      ie.policy.rules['ie.current-law-2026-11'].map((rule) => [
        rule.id,
        rule.pendingDetails ?? [],
      ]),
    );
    const empty: IrelandDraft = {
      ...ie.createDraft(),
      simulationDate: day,
      pathways: [...IRELAND_PATHWAYS],
      permissions: [],
      trips: [],
    };
    const drafts: IrelandDraft[] = [
      ...samples,
      ...[6, 7, 8, 9].map((seed) => filled(seed, true)),
      empty,
      {
        ...empty,
        workStage: 'renewal',
        stamp5Stage: 'renewal',
        ltrStage: 'renewal',
        euStage: 'renewal',
        waStage: 'renewal',
      },
      { ...empty, workStage: 'first' },
      // Family renewal and first registration, and a spouse whose posting is
      // not yet confirmed (review99-1).
      { ...empty, familyStage: 'renewal', family: { relationship: 'child' } },
      {
        ...empty,
        familyStage: 'renewal',
        family: { relationship: 'spouse', sponsorIrish: true },
      },
      {
        ...empty,
        familyStage: 'first',
        family: { application: { channel: 'ordinary' } },
      },
      {
        ...empty,
        marriedOn: '2020-01-01',
        permissions: [{ kind: 'stamp4', from: '2025-01-01' }],
        trips: [{ departed: '2025-12-01', returned: '2026-03-31' }],
        citizenship: { spouse: { postingUnconfirmed: true } },
      },
    ];
    const missing = new Set<string>();
    for (const draft of drafts)
      for (const route of ie.run(draft, 'en').columns[0].pathways)
        for (const check of route.checks)
          for (const detail of check.pendingDetails ?? [])
            if (!listed.get(check.id)?.includes(detail))
              missing.add(`${check.id} ${detail}`);
    expect([...missing].sort()).toEqual([]);
  },
  slow,
);

test('clearing the last ticked option returns a multiple choice to unanswered', () => {
  // Tick or untick a waived condition on the questionnaire page.
  const toggleOption = (
    chosen: ('continuous' | 'prior')[] | undefined,
    option: string,
    checked: boolean,
  ) => {
    const draft: IrelandDraft = {
      ...ie.createDraft(),
      step: 2,
      pathways: ['IE-PROTECTION'],
      citizenship: { protection: { waivedResidenceConditions: chosen } },
    };
    let next = draft;
    const id = `ie-citizenship-protection-waivedResidenceConditions-${option}`;
    function find(node: ReactNode): boolean {
      let found = false;
      Children.forEach(node, (child) => {
        if (found || !isValidElement<Record<string, never>>(child)) return;
        const { type, props } = child;
        if (props.id === id) {
          (props.onChange as (event: object) => void)({ target: { checked } });
          found = true;
        } else if (typeof type === 'function')
          found = find((type as (props: object) => ReactNode)(props));
        else found = find(props.children);
      });
      return found;
    }
    function Probe() {
      expect(
        find(
          IrelandSimulatePage().props.children({
            draft,
            errors: {},
            update: (patch: Partial<IrelandDraft>) => {
              next = { ...draft, ...patch, completed: false };
            },
          }),
        ),
      ).toBe(true);
      return null;
    }
    render(<Probe />);
    return next.citizenship?.protection?.waivedResidenceConditions;
  };
  expect(toggleOption(undefined, 'prior', true)).toEqual(['prior']);
  expect(toggleOption([], 'prior', true)).toEqual(['prior']);
  expect(toggleOption(['continuous', 'prior'], 'prior', false)).toEqual([
    'continuous',
  ]);
  // Only the "Confirm there are none" button records an empty answer.
  expect(toggleOption(['continuous'], 'continuous', false)).toBeUndefined();
});

// review212-2 suggestion 3: the button shows only on a question that takes
// "none" (canConfirmNone).
test('"none" is offered only on lists and multiple choices that take it', () => {
  const html = (question: Question) =>
    render(
      <IrelandQuestions questions={[question]} errors={{}} dispatch={() => {}} />,
    );
  const base = { label: 'X', required: false, state: 'unanswered' } as const;
  const list = (canConfirmNone: boolean): Question => ({
    ...base,
    id: 'ie-x',
    type: 'list',
    rows: [],
    canConfirmNone,
  });
  const multi = (canConfirmNone?: boolean): Question => ({
    ...base,
    id: 'ie-y',
    type: 'multiChoice',
    options: [{ value: 'a', label: 'A' }],
    value: [],
    ...(canConfirmNone && { canConfirmNone }),
  });
  const button = t('ie.form.confirmNone');
  expect(html(list(true))).toContain(button);
  expect(html(list(false))).not.toContain(button);
  expect(html(multi(true))).toContain(button);
  expect(html(multi())).not.toContain(button);
});

test('row errors, staff shares, tax years and projected dates are explained', () => {
  // Each date or number row names its own error for screen readers.
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    citizenship: {
      residenceEvidence: { requiredYears: [2025, ''] as never, years: [] },
    },
  };
  const html = render(
    IrelandSimulatePage().props.children({
      draft,
      errors: ie.validateStep(draft),
      update: () => {},
    }),
  );
  expect(html).toContain(
    'aria-describedby="ie-citizenship-residenceEvidence-requiredYears-1-error"',
  );
  // The EEA staff share is a fraction between 0 and 1.
  const share = (eeaStaffShare: number) =>
    ie.validateStep({
      ...workDraft,
      work: { ...workDraft.work, permitApplication: { eeaStaffShare } },
    })['ie-work-permitApplication-eeaStaffShare'];
  expect(share(0.25)).toBeUndefined();
  expect(share(25)).toBe('ie.error.fraction');
  // Tax year rows and policy summaries follow the parameters.
  const income = irelandFull2026_11.family.income.value;
  for (const locale of ['zh-CN', 'en'] as const) {
    expect(t('ie.hint.grossTaxYears', locale)).toContain(
      String(income.taxYearsA),
    );
    expect(t('ie.policy.change.family2026Summary', locale)).toContain(
      `€${income.categoryA.toLocaleString('en')}`,
    );
  }
  // Only work upgrades mention the employer’s letter.
  const later: IrelandDraft = {
    ...naturalisationDraft,
    permissions: [{ kind: 'stamp4', from: '2021-12-01' }],
  };
  const naturalisation = pathway(later, 'IE-NATURALISATION');
  expect(naturalisation.status).toBe('FUTURE');
  expect(naturalisation.summary).toContain(t('ie.result.projected'));
  expect(naturalisation.summary).not.toContain('雇主信');
  expect(pathway(workDraft, 'IE-STAMP4-21').summary).toContain(
    t('ie.result.projectedWork'),
  );
  // The IRP control notes that EU and WA cards use their own expiry.
  const controls = render(
    <IrelandWhatIfControls
      afterDraft={{ ...workDraft, pathways: ['IE-EU-PERMANENT'] }}
      knobs={ie.whatif.initial(workDraft)}
      errors={{}}
      update={() => {}}
    />,
  );
  expect(controls).toContain('aria-describedby="ie-whatif-irp-hint"');
  expect(controls).toContain(t('ie.whatif.irpHint'));
});

test('opening an Irish share link keeps the local draft and the skip link keeps the scenario', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  try {
    const local: IrelandDraft = {
      ...ie.createDraft(),
      simulationDate: '2026-10-01',
      dateOfBirth: '1985-01-01',
    };
    draftStorage(ie, local);
    const page = readPageResult(ie, 'zh-CN', encodeDraft(ie, workDraft));
    expect(page.shared).toBe(true);
    expect(page.result?.columns[0].pathways[0]).toMatchObject({
      id: 'IE-STAMP4-21',
      status: 'FUTURE',
      earliestDate: '2027-02-20',
    });
    expect(JSON.parse(storage.get('ie-immigration-draft-v1')!)).toEqual(local);
    expect(draftStorage(ie).draft).toEqual(local);
  } finally {
    vi.unstubAllGlobals();
  }

  // Skipping the header on a scenario page must not replace the #s= fragment.
  for (const page of ['result', 'simulate', 'whatif']) {
    vi.mocked(usePathname).mockReturnValue(`/ireland/${page}`);
    const html = render(
      <SiteShell>
        <main id="main" />
      </SiteShell>,
    );
    expect(html, page).toContain(`<button type="button"`);
    expect(html, page).not.toContain('href="#main"');
  }
  vi.mocked(usePathname).mockReturnValue('/ireland/policy');
  expect(
    render(
      <SiteShell>
        <main id="main" />
      </SiteShell>,
    ),
  ).toContain('href="#main"');
});

test('fees, post-grant steps and time conditions carry their own groups and stay out of the gaps only when they do not decide', () => {
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    citizenship: {
      ...naturalisationDraft.citizenship,
      applicationFeePrepared: false,
    },
  };
  const route = pathway(draft, 'IE-NATURALISATION');
  expect(route.status).toBe('MET');
  const kind = (id: string) => route.checks.find((c) => c.id === id)?.kind;
  expect(kind('IE-A09')).toBe('budget');
  expect(kind('IE-NAT-CONTINUOUS')).toBe('time');
  expect(kind('IE-A01')).toBe('requirement');
  expect(gapRules(route).map((c) => c.id)).toEqual([]);
  const html = render(
    <ResultView country={ie} result={ie.run(draft, 'zh-CN')} draft={draft} />,
  );
  for (const key of [
    'country.check.budget',
    'country.check.time',
    'country.check.requirement',
    'country.check.information',
  ] as const)
    expect(html, key).toContain(t(key));
  // A time condition still to be met stays in the gaps.
  const work = pathway(workDraft, 'IE-STAMP4-21');
  expect(gapRules(work).map((c) => c.id)).toContain('IE-STAMP4-WORK-TIME');
  expect(work.checks.find((c) => c.id === 'IE-B02')?.kind).toBe('budget');
});

test('the policy page labels association points and the net income table for children', () => {
  const { maxByCategory } = irelandFull2026_11.naturalisation.association.value;
  const income = irelandFull2026_11.family.income.value;
  const thresholds = income.categoryCWithChildren;
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<IrelandPolicyPage />, locale);
    const list = locale === 'en' ? ', ' : '、';
    // No bare positional lists.
    expect(html).not.toContain(maxByCategory.join(list));
    expect(html).not.toContain(
      thresholds.map((n) => n.toLocaleString(locale)).join(list),
    );
    const cell = (text: string | number) => `<td>${text}</td>`;
    const header = (text: string) => `<th scope="col">${text}</th>`;
    expect(html).toContain(header(t('ie.policy.category', locale)));
    expect(html).toContain(header(t('ie.policy.maxPoints', locale)));
    // Category order follows SRC-400 Table 1.
    expect(html).toMatch(
      new RegExp(
        [
          'ie.policy.association.experiential',
          'ie.policy.association.family',
          'ie.policy.association.cultural',
          'ie.policy.association.establishment',
        ]
          .map(
            (key, i) =>
              `${cell(t(key as TranslationKey, locale))}${cell(maxByCategory[i])}`,
          )
          .join('[^]*?'),
      ),
    );
    expect(html).toContain(header(t('ie.policy.children', locale)));
    expect(html).toContain(
      header(
        t('ie.policy.minimumNetIncome', locale).replace(
          '{year}',
          income.childrenTableYear,
        ),
      ),
    );
    expect(html).toContain(
      `${cell(1)}${cell(`€${thresholds[0].toLocaleString(locale)}`)}`,
    );
    expect(html).toContain(
      `${cell(`${thresholds.length}+`)}${cell(`€${thresholds.at(-1)!.toLocaleString(locale)}`)}`,
    );
  }
});

// Task 146: temporary protection, COVID-19 extensions and dependent young
// adults on the questionnaire (SRC-565–569, PD-460–462).
test('an old draft with an "other" permission keeps its meaning; temporary protection has its own option', () => {
  const old: IrelandDraft = {
    ...naturalisationDraft,
    simulationDate: '2026-11-29',
    permissions: [{ kind: 'other', from: '2022-04-01' }],
  };
  const decoded = decodeDraft(ie, encodeDraft(ie, old))!;
  expect(decoded.permissions).toEqual(old.permissions);
  const before = pathway(decoded, 'IE-NATURALISATION');
  expect(before.status).toBe('UNKNOWN');
  expect(before.pendingDetails).toContain('PD-114');
  const protectedDraft: IrelandDraft = {
    ...old,
    permissions: [{ kind: 'temporary-protection', from: '2022-04-01' }],
  };
  expect(decodeDraft(ie, encodeDraft(ie, protectedDraft))).toEqual(
    protectedDraft,
  );
  const after = pathway(protectedDraft, 'IE-NATURALISATION');
  expect(after.status).toBe('UNKNOWN');
  expect(after.pendingDetails).toContain('PD-460');
  expect(t('ie.option.permissionKind.other', 'en')).toBe('Other');
});

test('the dependent young adult answer is asked only for ordinary naturalisation and reaches the clock', () => {
  const field = (topFields.citizenship as { fields: IrelandFields }).fields
    .dependentYoungAdult;
  expect(shownField(field, { pathways: ['IE-NATURALISATION'] })).toBe(true);
  expect(shownField(field, { pathways: ['IE-SPOUSE'] })).toBe(false);
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    dateOfBirth: '2004-06-01',
    permissions: [
      { kind: 'stamp3', from: '2016-01-01', to: '2021-08-31' },
      { kind: 'student', from: '2021-09-01' },
    ],
  };
  expect(pathway(draft, 'IE-NATURALISATION').status).toBe('NOT_MET');
  const young = {
    ...draft,
    citizenship: { ...draft.citizenship, dependentYoungAdult: true },
  };
  expect(decodeDraft(ie, encodeDraft(ie, young))).toEqual(young);
  const route = pathway(young, 'IE-NATURALISATION');
  expect(route.status).toBe('UNKNOWN');
  expect(route.pendingDetails).toContain('PD-462');
  // Pruned from the other routes' requests.
  expect(
    irelandRequest({ ...young, pathways: ['IE-SPOUSE'] }, 'IE-SPOUSE')
      .citizenship?.dependentYoungAdult,
  ).toBeUndefined();
});

test('review146-1: the young adult question names entry as a minor, and parent-covered time reads back', () => {
  for (const locale of ['zh-CN', 'en'] as const) {
    expect(t('ie.hint.dependentYoungAdult', locale)).toMatch(
      locale === 'en' ? /before turning 18/ : /未满 18 岁时/,
    );
    expect(t('ie.field.dependentYoungAdult', locale)).toContain(
      String(irelandFull2026_11.naturalisation.age.value.dependentStudentMax),
    );
  }
  const covered: IrelandDraft = {
    ...naturalisationDraft,
    dateOfBirth: '2004-06-01',
    permissions: [
      { kind: 'parent-covered', from: '2014-01-01', to: '2024-12-31' },
      { kind: 'stamp4', from: '2025-01-01' },
    ],
    citizenship: { ...naturalisationDraft.citizenship, dependentYoungAdult: true },
  };
  expect(decodeDraft(ie, encodeDraft(ie, covered))).toEqual(covered);
  expect(pathway(covered, 'IE-NATURALISATION').status).toBe('UNKNOWN');
});

test('review146-1: each written answer links to its own record, and PQ 455 is not cited for naturalisation', () => {
  const records: Record<string, string> = {
    'PQ 688': 'dail/2021-03-03/writtens/mul@/dbsect_601.xml',
    'PQ 488': 'dail/2021-09-21/writtens/mul@/dbsect_423.xml',
    'PQ 455': 'dail/2022-03-08/writtens/mul@/dbsect_422.xml',
    'PQ 782': 'dail/2026-02-10/writtens/mul@/dbsect_557.xml',
    'PQ 385': 'dail/2026-10-01/writtens/mul@/dbsect_322.xml',
  };
  const rules = ie.policy.rules['ie.current-law-2026-11'];
  const cited = rules.flatMap((rule) => rule.sources);
  let checked = 0;
  for (const source of cited) {
    const pq = Object.keys(records).find((key) => source.locator.includes(key));
    if (!pq) continue;
    checked++;
    expect(source.url, source.locator).toContain(records[pq]);
  }
  expect(checked).toBeGreaterThanOrEqual(4);
  const naturalisation = rules.filter((rule) =>
    ['IE-NAT-CONTINUOUS', 'IE-NAT-PRIOR'].includes(rule.id),
  );
  for (const rule of naturalisation)
    expect(rule.sources.some((s) => s.locator.includes('PQ 455'))).toBe(false);
  // The register lists PQ 455 under its own record.
  expect(ie.policy.sourceUrls['SRC-568']).toBeDefined();
});

test.each(['en', 'zh-CN'] as const)(
  'Ireland result and policy cite the December FAQ with a labelled archive link (%s)',
  (locale) => {
    const result = ie.run({
      ...naturalisationDraft,
      pathways: ['IE-LTR-PRINCIPAL', 'IE-NATURALISATION'],
      simulationDate: '2020-09-11',
      ltr: { registeredPeriods: [
        { from: '2015-09-10', to: '2020-09-01', basis: 'gep', evidence: true },
      ] },
    }, locale);
    const resultHtml = render(<CountryAssessmentColumns country={ie} result={result} />, locale);
    const policyHtml = render(<IrelandPolicyPage />, locale);
    const original = 'https://www.irishimmigration.ie/wp-content/uploads/2021/12/Impact-of-COVID-19-on-Immigration-and-International-Protection-FAQs-Dec-21.pdf';
    const archive = `https://web.archive.org/web/20241107083812id_/${original}`;
    const label = locale === 'en' ? 'Official URL unavailable, archived copy' : '官方地址已失效，存档副本';
    for (const [page, html] of [['result', resultHtml], ['policy', policyHtml]]) {
      expect(html.includes(`href="${original}`), page).toBe(false);
      expect(html.includes(
        'Impact of COVID-19 on Immigration and International Protection: Frequently Asked Questions, December 2021, Q114 (pp29–30) ' +
        `<a href="${archive}#page=29" target="_blank" rel="noreferrer">${label}</a>`,
      ), page).toBe(true);
    }
    // These citations currently appear in the naturalisation policy.
    for (const [location, page] of [
      ['Q9–10 (p7): notice of 18 August 2020 (4)', 7],
      ['Q103 (p27)', 27],
    ] as const)
      expect(policyHtml.includes(
        `${location} <a href="${archive}#page=${page}" target="_blank" rel="noreferrer">${label}</a>`,
      ), location).toBe(true);
  },
);

test('review146-1: the continuous residence detail says when COVID-19 extensions count', () => {
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    simulationDate: '2022-03-01',
    permissions: [
      { kind: 'stamp4', from: '2016-01-01', to: '2021-06-30' },
      { kind: 'stamp4', from: '2021-12-01' },
    ],
  };
  const check = pathway(draft, 'IE-NATURALISATION', 'en').checks.find(
    (item) => item.id === 'IE-NAT-CONTINUOUS',
  )!;
  expect(check.explanation).toContain('COVID-19 automatic extensions count');
  const plain = pathway(naturalisationDraft, 'IE-NATURALISATION', 'en').checks.find(
    (item) => item.id === 'IE-NAT-CONTINUOUS',
  )!;
  expect(plain.explanation).not.toContain('COVID-19');
});

test('review146-2: the parent-covered option follows Form 8 p5, secondary school only', () => {
  expect(t('ie.option.permissionKind.parent-covered')).toContain('中学');
  expect(t('ie.option.permissionKind.parent-covered')).toContain('小学阶段不填');
  expect(t('ie.option.permissionKind.parent-covered', 'en')).toContain(
    'secondary school in Ireland',
  );
  expect(t('ie.option.permissionKind.parent-covered', 'en')).toContain(
    'not primary school',
  );
  expect(t('ie.hint.permissions', 'en')).toContain('Do not enter primary school years');
});

test('review146-2: a scheme Stamp 4 keeps its IRP registration date, and an old draft without it reads as blank', () => {
  // The date is asked when Stamp 5 is assessed (review146-3 #2).
  const scheme = (registeredOn?: string): IrelandDraft => ({
    ...naturalisationDraft,
    completed: false,
    step: 1,
    pathways: ['IE-STAMP5'],
    simulationDate: '2026-11-29',
    permissions: [
      { kind: 'temporary-protection', from: '2022-04-01', to: '2026-10-14' },
      { kind: 'stamp4-tpts', from: '2026-10-15', ...(registeredOn && { registeredOn }) },
    ],
  });
  const registered = scheme('2026-11-01');
  expect(decodeDraft(ie, encodeDraft(ie, registered))!.permissions).toEqual(
    registered.permissions,
  );
  const blank = decodeDraft(ie, encodeDraft(ie, scheme()))!;
  expect(blank.permissions?.[1].registeredOn).toBeUndefined();
  const route = (draft: IrelandDraft) =>
    pathway({ ...draft, pathways: ['IE-STAMP5'] }, 'IE-STAMP5', 'en');
  expect(route(blank).pendingDetails).toContain('PD-463');
  expect(route(blank).summary).toContain('PD-463');
  expect(route(registered).summary).not.toContain('PD-114');
});

test('review146-2: the IRP registration date is asked only on a scheme Stamp 4 row and stays out of other rows', () => {
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    completed: false,
    pathways: ['IE-STAMP5'],
    step: 1,
    permissions: [
      { kind: 'stamp4', from: '2016-01-01', to: '2026-10-14', registeredOn: '2016-02-01' },
      { kind: 'stamp4-tpts', from: '2026-10-15', registeredOn: '2026-11-01' },
    ],
  };
  const html = render(
    IrelandSimulatePage().props.children({ draft, errors: {}, update: () => {} }),
    'en',
  );
  expect(html).not.toContain('id="ie-permissions-0-registeredOn"');
  expect(html).toContain('id="ie-permissions-1-registeredOn"');
  const shared = decodeDraft(ie, encodeDraft(ie, draft))!;
  expect(shared.permissions?.[0]).toEqual({
    kind: 'stamp4',
    from: '2016-01-01',
    to: '2026-10-14',
  });
  expect(shared.permissions?.[1].registeredOn).toBe('2026-11-01');
  expect(
    irelandRequest(draft, 'IE-STAMP5').permissions[0].registeredOn,
  ).toBeUndefined();
});

test('review146-3: the IRP registration date is asked only when Stamp 5 is assessed, and not before the grant letter', () => {
  const rows: IrelandDraft['permissions'] = [
    { kind: 'stamp4-tpts', from: '2026-10-15', registeredOn: '2026-11-01' },
  ];
  const naturalisation: IrelandDraft = {
    ...naturalisationDraft,
    step: 1,
    permissions: rows,
  };
  const html = render(
    IrelandSimulatePage().props.children({
      draft: naturalisation,
      errors: {},
      update: () => {},
    }),
    'en',
  );
  expect(html).not.toContain('id="ie-permissions-0-registeredOn"');
  expect(
    decodeDraft(ie, encodeDraft(ie, naturalisation))!.permissions?.[0].registeredOn,
  ).toBeUndefined();
  expect(
    irelandRequest(naturalisation, 'IE-NATURALISATION').permissions[0].registeredOn,
  ).toBeUndefined();
  const stamp5: IrelandDraft = {
    ...naturalisation,
    pathways: ['IE-STAMP5'],
  };
  expect(
    irelandRequest(stamp5, 'IE-STAMP5').permissions[0].registeredOn,
  ).toBe('2026-11-01');
  const reversed: IrelandDraft = {
    ...stamp5,
    permissions: [{ kind: 'stamp4-tpts', from: '2026-10-15', registeredOn: '2026-10-01' }],
  };
  expect(ie.validateStep(reversed)['ie-permissions-0-registeredOn']).toBe(
    'ie.error.order',
  );
  expect(t('ie.hint.registeredOn', 'en')).toContain(
    String(irelandFull2026_11.naturalisation.temporaryProtection.value.schemeRegistrationAge),
  );
});

test('review146-4: a hidden IRP registration date does not block the step', () => {
  const visible: IrelandDraft = {
    ...naturalisationDraft,
    completed: false,
    step: 1,
    pathways: ['IE-STAMP5'],
    permissions: [
      { kind: 'stamp4-tpts', from: '2026-10-15', registeredOn: '2026-10-01' },
    ],
  };
  const id = 'ie-permissions-0-registeredOn';
  expect(ie.validateStep(visible)[id]).toBe('ie.error.order');
  // (a) The row changed to an ordinary Stamp 4.
  const ordinary: IrelandDraft = {
    ...visible,
    permissions: [{ ...visible.permissions![0], kind: 'stamp4' }],
  };
  expect(ie.validateStep(ordinary)[id]).toBeUndefined();
  // (b) Back to the first step, ordinary naturalisation only.
  const naturalisation: IrelandDraft = {
    ...visible,
    pathways: ['IE-NATURALISATION'],
  };
  expect(ie.validateStep(naturalisation)[id]).toBeUndefined();
});

// Tasks 151 and 257: the Citizenship Bill column (No. 122 of 2026, SRC-826).
const draftColumn = (draft: IrelandDraft, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  ie.run(draft, locale).columns[1];
const draftCheck = (route: { checks: { id: string; status: string }[] }, id: string) =>
  route.checks.find((check) => check.id === id)?.status;
const citizenshipField = (name: string) =>
  (topFields.citizenship as { fields: IrelandFields }).fields[name];

test('task 151: the result has a current law column and a Bill column, each worked out on its own', () => {
  const spouse: IrelandDraft = {
    ...naturalisationDraft,
    pathways: ['IE-NATURALISATION', 'IE-SPOUSE', 'IE-STAMP5'],
    marriedOn: '2023-11-23',
  };
  const result = ie.run(spouse, 'zh-CN');
  expect(result.columns.map(({ id }) => id)).toEqual([
    'ie.current-law-2026-11',
    'ie.citizenship-bill-2026-12',
  ]);
  const [law, bill] = result.columns;
  expect(law.pathways.map(({ id }) => id)).toEqual([
    'IE-NATURALISATION',
    'IE-SPOUSE',
    'IE-STAMP5',
  ]);
  expect(bill.pathways.map(({ id, status }) => `${id} ${status}`)).toEqual([
    'IE-NATURALISATION UNKNOWN',
    'IE-SPOUSE UNKNOWN',
    'IE-DRAFT-NOT-COVERED NOT_APPLICABLE',
  ]);
  // Current law: met today. Bill: residence met today too (stamp from
  // 2016), but immigration history and the other standards are not set.
  expect(law.pathways[0]).toMatchObject({ status: 'MET', earliestDate: day });
  expect(bill.pathways[0]).toMatchObject({ timeStatus: 'MET', timeEarliestDate: day });
  expect(draftCheck(law.pathways[1], 'IE-SPOUSE-MARRIAGE')).toBe('MET');
  expect(draftCheck(bill.pathways[1], 'IE-SPOUSE-MARRIAGE')).toBe('NOT_MET');
  // Five years of marriage from 2023-11-23.
  expect(bill.pathways[1]).toMatchObject({
    timeStatus: 'FUTURE',
    timeEarliestDate: '2028-11-23',
  });
  const html = render(<ResultView country={ie} result={result} draft={spouse} />);
  expect(html).toContain(bill.title);
  expect(html).toContain(t('policy.ANNOUNCED_NOT_IN_FORCE'));
  expect(html).toContain(t('policy.CURRENT_LAW'));
  expect(html).toContain(t('ie.result.draftBillNotice'));
  expect(html).toContain(t('ie.policy.rule.draftAbsences'));
  expect(result.policyAsOf).toBe(irelandBill2026.asOf);
  expect(html).toContain(`dateTime="${result.policyAsOf}"`);
  expect(html).toContain('id="ie.citizenship-bill-2026-12-heading"');
  const en = render(
    <ResultView country={ie} result={ie.run(spouse, 'en')} draft={spouse} />,
    'en',
  );
  expect(en).toContain('Citizenship Bill (No. 122 of 2026, not law)');
  expect(en).toContain(t('ie.result.draftBillNotice', 'en'));
});

test.each([
  ['zh-CN', '本栏的时间预测假设已获批的豁免也适用于法案改后的年限'],
  ['en', 'This timing projection assumes a waiver already granted also covers the periods the Bill changes'],
] as const)('review151-2: the spouse waiver assumption is visible in the result and comparison in %s', (locale, wording) => {
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    pathways: ['IE-SPOUSE'],
    marriedOn: day,
    permissions: [{ kind: 'stamp4', from: '2025-11-29' }],
    citizenship: {
      ...naturalisationDraft.citizenship,
      spouse: { waiver: 'granted', waivedConditions: ['marriage'] },
    },
  };
  const result = ie.run(draft, locale);
  expect(result.columns[0].pathways[0].summary).not.toContain(wording);
  expect(result.columns[1].pathways[0]).toMatchObject({
    timeStatus: 'FUTURE',
    timeEarliestDate: '2030-11-30',
    pendingDetails: expect.arrayContaining(['PD-498']),
  });
  expect(render(<ResultView country={ie} result={result} draft={draft} />, locale)).toContain(wording);
  expect(render(<WhatIfView country={ie} draft={draft} />, locale)).toContain(wording);
});

test('task 151: the current law column is the same as assessing each pathway alone', () => {
  for (const draft of [naturalisationDraft, workDraft, ...samples]) {
    const columns = ie.run(draft, 'en').columns;
    const alone = draft.pathways.flatMap(
      (id) =>
        evaluateIrelandFull({ ...irelandRequest(draft, id), locale: 'en' })
          .columns[0].pathways,
    );
    // presentIrelandResult adds titles and notes; compare the conclusions.
    const conclusions = (pathways: typeof alone) =>
      pathways.map(({ id, status, earliestDate, checks }) => ({
        id,
        status,
        earliestDate,
        checks: checks.map((check) => `${check.id} ${check.status}`),
      }));
    const order = IRELAND_PATHWAYS.filter((id) => draft.pathways.includes(id));
    expect(conclusions(columns[0].pathways)).toEqual(
      conclusions(order.map((id) => alone.find((route) => route.id === id)!)),
    );
    expect(columns[1].id).toBe('ie.citizenship-bill-2026-12');
  }
}, slow);

test('the Bill column’s debt question is asked only for ordinary naturalisation', () => {
  const debt = citizenshipField('draftStateDebt');
  expect(shownField(debt, { pathways: ['IE-NATURALISATION'] })).toBe(true);
  // The Bill gives spouses no debt condition (s5).
  for (const id of ['IE-SPOUSE', 'IE-PROTECTION'] as const)
    expect(shownField(debt, { pathways: [id] })).toBe(false);
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    draftSelfSufficiencyDate: day,
    citizenship: { ...naturalisationDraft.citizenship, draftStateDebt: true },
  };
  // Shared only while it is assessed.
  expect(decodeDraft(ie, encodeDraft(ie, draft))).toEqual(draft);
  const spouseOnly = activeIrelandAnswers({ ...draft, pathways: ['IE-SPOUSE'] });
  expect(spouseOnly.citizenship?.draftStateDebt).toBeUndefined();
  expect(spouseOnly.draftSelfSufficiencyDate).toBeUndefined();
  const other = activeIrelandAnswers({ ...draft, pathways: ['IE-STAMP5'] });
  expect(other.citizenship).toBeUndefined();
  // It reaches the Bill column only.
  const explained = (owes: boolean | undefined) =>
    draftColumn({
      ...draft,
      citizenship: { ...draft.citizenship, draftStateDebt: owes },
    }).pathways[0].checks.find(({ id }) => id === 'IE-DRAFT-DEBTS')!;
  expect(explained(false).status).toBe('MET');
  expect(explained(true).status).toBe('UNKNOWN');
  expect(explained(true).explanation).toContain('你答有');
  expect(explained(undefined).explanation).not.toContain('你答有');
  expect(ie.run(draft, 'zh-CN').columns[0]).toEqual(
    ie.run(naturalisationDraft, 'zh-CN').columns[0],
  );
  // A value of another type is rejected like any other answer.
  const bad = {
    ...draft,
    citizenship: { ...draft.citizenship, draftStateDebt: 'sometimes' },
  } as never as IrelandDraft;
  expect(decodeDraft(ie, encodeDraft(ie, bad))).toBeUndefined();
});

// Task 257: the Bill has no Schedule 1 condition and makes welfare one of the
// factors the Minister may look at, so both questions are gone. Links and
// saved drafts that still carry the answers open as if they had none.
test('answers to the two dropped General Scheme questions are ignored', () => {
  const old = {
    ...naturalisationDraft,
    draftSelfSufficiencyDate: day,
    citizenship: {
      ...naturalisationDraft.citizenship,
      draftScheduleOffence: true,
      draftWelfare: 'over-limit',
    },
  } as never as IrelandDraft;
  // As an earlier version stored and shared them.
  const link = Buffer.from(
    JSON.stringify({ country: 'ie', v: 1, draft: old }),
  ).toString('base64url');
  const storage = new Map([['ie-immigration-draft-v1', JSON.stringify(old)]]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  try {
    for (const page of [readPageResult(ie, 'en', link), readPageResult(ie, 'en')]) {
      expect(page.result).toEqual(ie.run(naturalisationDraft, 'en'));
      expect(activeIrelandAnswers(page.draft!)).toEqual(
        activeIrelandAnswers(naturalisationDraft),
      );
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

test('task 151: an old link without the new answers keeps its current law result and leaves them to be confirmed', () => {
  const page = readPageResult(ie, 'zh-CN', encodeDraft(ie, naturalisationDraft));
  expect(page.result!.columns[0]).toEqual(
    ie.run(naturalisationDraft, 'zh-CN').columns[0],
  );
  expect(page.result!.columns[0].pathways[0]).toMatchObject({
    status: 'MET',
    earliestDate: day,
  });
  const bill = page.result!.columns[1].pathways[0];
  for (const id of ['IE-DRAFT-IMMIGRATION-HISTORY', 'IE-DRAFT-RESOURCES', 'IE-DRAFT-DEBTS'])
    expect(draftCheck(bill, id)).toBe('UNKNOWN');
  expect(bill.pendingDetails).toEqual(
    expect.arrayContaining(['PD-490', 'PD-493', 'PD-494', 'PD-495']),
  );
});

test('review151-1: an old leap-day link includes all 101 days absent in both columns', () => {
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    simulationDate: '2028-02-29',
    permissions: [{ kind: 'stamp4', from: '2016-01-01', to: '2028-02-29' }],
    trips: [{ departed: '2027-11-19', returned: '2028-02-29' }],
  };
  const { result } = readPageResult(ie, 'en', encodeDraft(ie, draft));
  const [law, bill] = result!.columns.map(({ pathways }) => pathways[0]);
  // Check observed on origin/main for this link. The card ends that day and
  // is taken as renewed: 70 days or fewer are left in the year or two before
  // filing from these dates (task 273).
  expect(law.status).toBe('UNKNOWN');
  expect([law.timeStatus, law.timeEarliestDate]).toEqual([
    'FUTURE',
    '2028-12-21',
  ]);
  expect(draftCheck(law, 'IE-NAT-ABSENCES')).toBe('NOT_MET');
  expect([bill.timeStatus, bill.timeEarliestDate]).toEqual([
    'FUTURE',
    '2029-12-21',
  ]);
  expect(draftCheck(bill, 'IE-NAT-ABSENCES')).toBe('NOT_MET');
  for (const pathway of [law, bill])
    expect(pathway.checks.find(({ id }) => id === 'IE-NAT-ABSENCES')?.explanation)
      .toContain('101 days absent');
});

test('task 151: hidden answers stay out of the draft column too', () => {
  const differences: string[] = [];
  for (const [seed, draft] of samples.entries()) {
    const together = ie.run(draft, 'en').columns[1].pathways;
    for (const id of ['IE-NATURALISATION', 'IE-SPOUSE'] as const) {
      const alone = ie.run({ ...draft, pathways: [id] }, 'en').columns[1]
        .pathways[0];
      if (
        JSON.stringify(alone) !==
        JSON.stringify(together.find((route) => route.id === id))
      )
        differences.push(`depends on other pathways: seed ${seed} ${id}`);
    }
  }
  expect(differences).toEqual([]);
}, slow);

test('task 151: the comparison updates both columns', () => {
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    pathways: ['IE-SPOUSE'],
    marriedOn: '2023-11-23',
  };
  const knobs = ie.whatif.initial(draft);
  const later = ie.whatif.apply(draft, { ...knobs, simulationDate: '2028-11-23' });
  const before = ie.run(draft, 'zh-CN');
  const after = ie.run(later, 'zh-CN');
  expect(before.policyAsOf).toBe(irelandBill2026.asOf);
  expect(after.policyAsOf).toBe(before.policyAsOf);
  expect(render(<WhatIfView country={ie} draft={draft} />)).toContain(`dateTime="${before.policyAsOf}"`);
  expect(after.columns.map(({ id }) => id)).toEqual(
    before.columns.map(({ id }) => id),
  );
  const marriage = (result: typeof before, column: number) =>
    draftCheck(result.columns[column].pathways[0], 'IE-SPOUSE-MARRIAGE');
  expect(marriage(before, 0)).toBe('MET');
  expect(marriage(before, 1)).toBe('NOT_MET');
  expect(marriage(after, 1)).toBe('MET');
  expect(after.columns[1].pathways[0].timeStatus).toBe('MET');
});

function changeIrelandQuestion(draft: IrelandDraft, id: string, value: string) {
  type Props = {
    id?: string;
    children?: ReactNode;
    onChange?: (event: { target: { value: string } }) => void;
  };
  let onChange: Props['onChange'];
  let next = draft;
  function find(node: ReactNode) {
    Children.forEach(node, (child) => {
      if (onChange || !isValidElement<Props>(child)) return;
      const { type, props } = child;
      if (props.id === id && props.onChange) onChange = props.onChange;
      else if (typeof type === 'function')
        find((type as (props: Props) => ReactNode)(props));
      else find(props.children);
    });
  }
  function Probe() {
    find(
      IrelandSimulatePage().props.children({
        draft,
        errors: {},
        update: (patch: Partial<IrelandDraft>) => {
          next = { ...draft, ...patch, completed: false };
        },
      }),
    );
    return null;
  }
  render(<Probe />);
  expect(onChange, id).toBeDefined();
  onChange!({ target: { value } });
  return next;
}

test('review151-3: changing the filing date on the first questionnaire step clears the dated debt answer from the saved result and share', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  try {
    const assess = (draft: IrelandDraft, debt: string) => {
      draftStorage(ie, { ...draft, completed: true });
      const local = readPageResult(ie, 'en');
      const shared = readPageResult(ie, 'en', encodeDraft(ie, local.draft!));
      expect(shared.shared).toBe(true);
      expect(shared.result).toEqual(local.result);
      expect(local.draft?.simulationDate).toBe(draft.simulationDate);
      const [law, bill] = local.result!.columns;
      expect(law).toEqual(
        ie.run(
          { ...naturalisationDraft, simulationDate: draft.simulationDate },
          'en',
        ).columns[0],
      );
      expect(draftCheck(bill.pathways[0], 'IE-DRAFT-DEBTS')).toBe(debt);
    };
    const answer = (draft: IrelandDraft, value: string) =>
      changeIrelandQuestion(
        { ...draft, step: 2 },
        'ie-citizenship-draftStateDebt',
        value,
      );
    let draft = answer(naturalisationDraft, 'no');
    assess(draft, 'MET');

    draft = changeIrelandQuestion(
      { ...draft, step: 0 },
      'ie-simulationDate',
      '2024-11-23',
    );
    expect(draft.citizenship?.draftStateDebt).toBeUndefined();
    assess(draft, 'UNKNOWN');

    draft = answer(draft, 'no');
    assess(draft, 'MET');
  } finally {
    vi.unstubAllGlobals();
  }
});

test.each([
  ['matching', day, 'MET'],
  ['mismatched', '2024-11-23', 'UNKNOWN'],
  ['legacy', undefined, 'UNKNOWN'],
] as const)('review151-3: draft and share readback with %s answer dates', (_case, answerDate, debt) => {
  const draft = {
    ...naturalisationDraft,
    draftSelfSufficiencyDate: answerDate,
    citizenship: {
      ...naturalisationDraft.citizenship,
      draftStateDebt: false,
    },
  };
  const storage = new Map([['ie-immigration-draft-v1', JSON.stringify(draft)]]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  try {
    // Build the stored payload directly to exercise readback of existing data.
    const link = Buffer.from(
      JSON.stringify({ country: 'ie', v: 1, draft }),
    ).toString('base64url');
    const local = readPageResult(ie, 'en');
    const shared = readPageResult(ie, 'en', link);
    expect(shared.shared).toBe(true);
    expect(shared.result).toEqual(local.result);
    expect(local.draft?.draftSelfSufficiencyDate).toBe(
      answerDate === day ? day : undefined,
    );
    const [law, bill] = local.result!.columns;
    expect(law).toEqual(ie.run(naturalisationDraft, 'en').columns[0]);
    expect(draftCheck(bill.pathways[0], 'IE-DRAFT-DEBTS')).toBe(debt);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('review151-2: an ordinary naturalisation comparison only shares the debt answer for its original filing date', () => {
  const draft: IrelandDraft = {
    ...naturalisationDraft,
    draftSelfSufficiencyDate: day,
    trips: [{ departed: '2023-07-01', returned: '2023-07-12' }],
    citizenship: {
      ...naturalisationDraft.citizenship,
      draftStateDebt: false,
    },
  };
  const knobs = ie.whatif.initial(draft);
  const before = ie.run(draft, 'en').columns[1].pathways[0];
  expect(draftCheck(before, 'IE-DRAFT-DEBTS')).toBe('MET');

  for (const simulationDate of ['2024-11-23', day]) {
    const settings = { ...knobs, simulationDate, noTrips: simulationDate === day };
    const after = ie.whatif.apply(draft, settings);
    expect(ie.whatif.validate(after, settings)).toEqual({});
    expect(after.trips).toEqual(settings.noTrips ? [] : draft.trips);

    const preview = readPageResult(ie, 'en', after, 'preview');
    const link = new URL(`https://example.test/ireland/result#s=${encodeDraft(ie, { ...preview.draft!, completed: true })}`);
    const shared = readPageResult(ie, 'en', new URLSearchParams(link.hash.slice(1)).get('s')!);
    expect(shared.shared).toBe(true);
    expect(shared.draft?.simulationDate).toBe(simulationDate);
    expect(shared.result).toEqual(preview.result);
    const changedDate = simulationDate !== day;
    expect(shared.draft?.citizenship?.draftStateDebt).toBe(changedDate ? undefined : false);
    const [law, bill] = shared.result!.columns;
    expect(draftCheck(bill.pathways[0], 'IE-DRAFT-DEBTS')).toBe(changedDate ? 'UNKNOWN' : 'MET');
    // The previous comparison used the same inputs with only the knobs applied.
    expect(law).toEqual(ie.run({ ...draft, simulationDate, trips: after.trips }, 'en').columns[0]);
  }
  expect(ie.whatif.apply(draft, knobs)).toEqual(activeIrelandAnswers(draft));
});

test('the policy page shows the Bill’s rule set, its sources and the changes', () => {
  const { policy } = ie;
  expect(policy.displayedRuleSets.map(({ id, kind, status }) => `${id} ${kind} ${status}`)).toEqual([
    'ie.current-law-2026-11 LAW CURRENT_LAW',
    'ie.citizenship-bill-2026-12 ANNOUNCED ANNOUNCED_NOT_IN_FORCE',
  ]);
  expect(policy.ruleSets[1]).not.toHaveProperty('effectiveFrom');
  expect(policy.parameters['ie.citizenship-bill-2026-12'].values.continuousYears.value).toBe(2);
  // The General Scheme stays in the changelog; the Bill has its own entry.
  expect(
    policy.changelog
      .filter(({ title }) =>
        [t('ie.policy.change.generalScheme'), t('ie.policy.change.citizenshipBill')].includes(title),
      )
      .map(({ date }) => date),
  ).toEqual(['2026-09-21', '2026-12-14']);
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(<IrelandPolicyPage />, locale);
    expect(html).toContain(t('ie.policy.draftTitle', locale));
    expect(html).toContain(t('ie.policy.change.generalScheme', locale));
    expect(html).toContain(t('ie.policy.change.citizenshipBillSummary', locale));
    for (const id of ['SRC-098', 'SRC-826', 'SRC-827'])
      expect(html).toContain(`data-source="${id}"`);
  }
});

// Task 257: the 2027 amounts are worked out from the weekly limits, and the
// page says so beside ISD's own 2026 table.
test('the policy page shows the 2027 Working Family Payment limits and the change', () => {
  for (const [locale, estimate] of [
    ['zh-CN', '推算的年净收入（× 52）'],
    ['en', 'Estimated annual net income (× 52)'],
  ] as const) {
    const html = render(<IrelandPolicyPage />, locale);
    const row = html.slice(html.indexOf('data-parameter="family.workingFamilyPayment"'));
    const table = row.slice(0, row.indexOf('</table>'));
    expect(table).toContain(estimate);
    expect(table).toMatch(/<td>1<\/td><td>€795<\/td><td>€41,340<\/td>/);
    expect(table).toMatch(/<td>8\+<\/td><td>€1,562<\/td><td>€81,224<\/td>/);
    expect(html).toContain('data-policy-change="2027-01-01"');
    expect(html).toContain(t('ie.policy.change.childIncome2027Summary', locale));
    expect(html).toContain('data-source="SRC-828"');
  }
});

storedReadbackCases(ie, () => structuredClone(naturalisationDraft), {
  // recheck 89: a blank string is not an explicit no
  'the declaration answer is a blank string': (draft) => {
    (draft.citizenship as Record<string, unknown>).willingToDeclare = '';
  },
  'a pathway is unknown': (draft) => {
    draft.pathways = ['IE-X'];
  },
  'the Bill’s debt answer is not yes or no': (draft) => {
    (draft.citizenship as Record<string, unknown>).draftStateDebt = 'sometimes';
  },
});

// Errors from the last check keep their section open, also after a changed
// answer hides the question they were on, as the page did before the
// questionnaire machine (review212-1 risk 6).
test('a folded section stays open while the last check reported errors in it', () => {
  const draft: IrelandDraft = {
    version: 1,
    step: 5,
    completed: false,
    simulationDate: day,
    pathways: ['IE-LTR-PRINCIPAL'],
    currentLocation: 'state',
    permissions: [],
    trips: [],
  };
  const page = (errors: Record<string, TranslationKey>) =>
    render(
      IrelandSimulatePage().props.children({ draft, errors, update: () => {} }),
    );
  const ltrOpen = (errors: Record<string, TranslationKey>) =>
    new RegExp(
      `<details open=""[^>]*><summary>${t('ie.form.section.ltr')}</summary>`,
    ).test(page(errors));
  expect(ltrOpen({})).toBe(false);
  // The family questions are hidden without the family pathway.
  const hidden: Record<string, TranslationKey> = {
    'ie-ltr-family-principalHoldsLtr': 'ie.error.required',
  };
  expect(page(hidden)).not.toContain('ie-ltr-family-principalHoldsLtr');
  expect(ltrOpen(hidden)).toBe(true);
  expect(
    ltrOpen({ 'ie-ltr-registeredPeriods-0-from': 'ie.error.required' }),
  ).toBe(true);
  expect(ltrOpen({ 'ie-stamp5-renewal': 'ie.error.required' })).toBe(false);
});
