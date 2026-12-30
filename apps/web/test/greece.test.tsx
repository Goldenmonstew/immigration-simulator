import { evaluateGreeceFull } from '@uk-immigration/engine';
import { greeceFull2026_11 } from '@uk-immigration/policy-data';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { storedReadbackCases } from './readback-cases';
import { usePathname } from 'next/navigation';
import GreecePage from '../app/greece/page';
import GreecePolicyPage from '../app/greece/policy/page';
import GreeceSimulatePage from '../app/greece/simulate/page';
import { GreeceWhatIfControls } from '../app/greece/whatif/controls';
import Home from '../app/page';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import sitemap from '../app/sitemap';
import { ResultView } from '../components/result-view';
import { SiteShell } from '../components/site-shell';
import { WhatIfView } from '../components/whatif-lab';
import { t, type TranslationKey } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import {
  activeGreeceAnswers,
  createGreeceDraft,
  decodeGreeceDraft,
  GR_PATHWAYS,
  greeceRequest,
  greeceSteps,
  type GreeceDraft,
} from '../lib/greece-draft';
import {
  basicFields,
  commonSections,
  euFamilySections,
  familyTcnSections,
  goldenVisaSections,
  greekFamilySections,
  historyFields,
  nationalitySections,
  routeField,
  settlementFields,
  tripList,
  workSections,
  type GreeceField,
} from '../lib/greece-fields';
import { gapRules } from '../lib/gap-summary';
import { expectBaseline } from './baseline';
import review159Inputs from './fixtures/greece-review159-6-inputs.json';
import { greeceModule as gr } from '../lib/greece-module';
import { japanModule } from '../lib/japan-module';
import { readPageResult } from '../lib/page-result';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import {
  draftStorage,
  readScenarios,
  readStoredDraft,
  saveScenario,
} from '../lib/storage';
import site from '../app/site.module.css';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: vi.fn(),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

const render = (node: React.ReactNode, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );

// The same answers are entered by the e2e walk-through (apps/e2e/tests/greece.spec.ts).
function longTermDraft(from = '2022-02-01'): GreeceDraft {
  return {
    ...createGreeceDraft(),
    step: 3,
    completed: true,
    simulationDate: '2026-11-23',
    birthDate: '1985-04-07',
    citizenship: 'third-country',
    pathways: ['GR-LONG-TERM'],
    permits: [{ kind: 'regular', from }],
    trips: [],
    entry: 'permit',
    passport: {
      kind: 'recognised',
      issuedOn: '2023-08-13',
      expiresOn: '2033-08-12',
      blankPages: 2,
      expectedDeparture: '2033-05-12',
    },
    publicOrder: 'clear',
    filingDocuments: { formReady: true, feeReceiptReady: true },
    biometrics: 'awaiting-appointment',
    changes: [],
    insurance: { kind: 'public', coversFamily: true },
    longTerm: {
      stage: 'initial',
      category: 'ordinary',
      passportHistory: 'complete',
    },
    integration: { basis: 'language', greekLevel: 'B1' },
    residenceIncome: {
      netEur: 12880,
      dependants: 0,
      regularAndDocumented: true,
    },
  };
}

const longTerm = (draft: GreeceDraft, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  gr.run(draft, locale).columns[0].pathways[0];

test.each(['zh-CN', 'en'] as const)(
  'the Greece home links to the questionnaire and policy page in %s',
  (locale) => {
    const html = render(<GreecePage />, locale);
    expect(html).toContain(t('gr.title', locale));
    expect(html).toContain('href="/greece/simulate"');
    expect(html).toContain('href="/greece/policy"');
    expect(render(<Home />, locale)).toContain(t('hub.gr.desc', locale));
  },
);

test('all five Greece pages are in the offline list and the sitemap', async () => {
  const offline = await offlinePages().json();
  const paths = sitemap().map(({ url }) => new URL(url).pathname);
  for (const path of ['', '/simulate', '/result', '/whatif', '/policy']) {
    expect(offline).toContain('/greece' + path);
    expect(paths).toContain('/greece' + path);
  }
});

test('every question, option and hint has Chinese and English text', () => {
  const all: GreeceField[] = [
    ...basicFields,
    ...Object.values(historyFields).flat(),
    tripList(true),
    ...Object.values(commonSections(true, true)).flat(),
    ...Object.values(settlementFields),
    routeField,
    ...[
      nationalitySections,
      goldenVisaSections(undefined, true),
      greekFamilySections,
      euFamilySections,
      workSections,
      familyTcnSections,
    ].flatMap((sections) => Object.values(sections).flat()),
  ];
  const keys = new Set<string>();
  const walk = (fields: GreeceField[]) => {
    for (const field of fields) {
      keys.add(`gr.field.${field.label}`);
      if (field.hint) keys.add(`gr.hint.${field.hint}`);
      if (field.type === 'group' || field.type === 'list') walk(field.fields);
      if (field.type === 'choice' || field.type === 'choice-set')
        for (const option of field.options)
          keys.add(
            `gr.option.${(field.type === 'choice' && field.labels?.[option]) || option}`,
          );
      if (field.type === 'boolean')
        for (const option of field.extra ?? []) keys.add(`gr.option.${option}`);
      if (field.type === 'date-or') keys.add(`gr.option.${field.alternative}`);
    }
  };
  walk(all);
  expect(keys.size).toBeGreaterThan(500);
  for (const key of keys) {
    expect(t(key as TranslationKey), key).toMatch(/\S/);
    expect(t(key as TranslationKey, 'en'), key).toMatch(/\S/);
  }
});

test('drafts round-trip through storage, saved scenarios and the share envelope', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const draft = longTermDraft();
  draftStorage(gr, draft);
  saveScenario(gr, '希腊长期居留', draft);
  expect(JSON.parse(storage.get('gr-immigration-draft-v1')!)).toEqual(draft);
  expect(readScenarios(gr).scenarios[0].draft).toEqual(draft);

  const encoded = encodeDraft(gr, draft);
  expect(decodeDraft(gr, encoded)).toEqual(draft);
  // A Greek link is not read as a Japanese one, and vice versa.
  expect(decodeDraft(japanModule, encoded)).toBeUndefined();
  expect(
    decodeDraft(gr, encodeDraft(japanModule, japanModule.createDraft())),
  ).toBeUndefined();
});

test('decoding rejects malformed drafts and reopens incomplete result links', () => {
  expect(decodeGreeceDraft({ ...longTermDraft(), version: 2 })).toBeUndefined();
  expect(
    decodeGreeceDraft({ ...longTermDraft(), pathways: 'GR-LONG-TERM' }),
  ).toBeUndefined();
  expect(
    decodeGreeceDraft({ ...longTermDraft(), permits: {} }),
  ).toBeUndefined();
  // A step hidden by the selected routes cannot be the current step.
  expect(decodeGreeceDraft({ ...longTermDraft(), step: 5 })).toBeUndefined();
  const missing = {
    ...longTermDraft(),
    passport: { issuedOn: '2023-08-13' },
  };
  expect(decodeGreeceDraft(missing)).toBeUndefined();
  expect(decodeGreeceDraft(missing, 'show-correction')).toMatchObject({
    completed: false,
    step: 2,
  });
  // An unfinished draft is kept as it is; its steps are checked as the user continues.
  const inProgress = { ...missing, completed: false, step: 1 };
  expect(decodeGreeceDraft(inProgress)).toEqual(inProgress);
});

test('the permit list says when a golden visa counts only to its date (task 273)', () => {
  const draft = { ...longTermDraft(), completed: false, step: 1 };
  for (const [locale, text] of [
    ['zh-CN', '国家签证和续期无望的黄金签证只算到到期日。'],
    [
      'en',
      'a national visa, or a golden visa that can no longer be renewed, counts only up to its date.',
    ],
  ] as const)
    expect(
      render(
        GreeceSimulatePage().props.children({
          draft,
          errors: {},
          update: () => {},
        }),
        locale,
      ),
    ).toContain(text);
});

test('an unfinished draft is refused only for answers that cannot be read (task 273)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  const unfinished = (patch: object): GreeceDraft => ({
    ...longTermDraft(),
    completed: false,
    step: 1,
    ...patch,
  });
  const stored = (draft: GreeceDraft) => {
    storage.set('gr-immigration-draft-v1', JSON.stringify(draft));
    return draftStorage(gr);
  };
  const investor = {
    pathways: ['GR-GOLDEN-VISA'],
    goldenVisa: { stage: 'initial' },
  };
  for (const patch of [
    { ...investor, birthDate: 'x' },
    { permits: [null] },
    { trips: ['x'] },
    { passport: { issuedOn: 5 } },
    { nationality: { incomeYears: [null] }, pathways: ['GR-NATIONALITY'] },
    // Not a list: with a golden visa chosen, its step runs the engine on them.
    {
      ...investor,
      nationality: { incomeYears: 5 },
      pathways: ['GR-NATIONALITY', 'GR-GOLDEN-VISA'],
    },
    {
      ...investor,
      blueCardMobility: { priorMemberPeriods: {} },
      pathways: ['GR-LONG-TERM', 'GR-GOLDEN-VISA'],
    },
  ]) {
    const draft = unfinished(patch);
    expect(decodeGreeceDraft(draft), JSON.stringify(patch)).toBeUndefined();
    expect(decodeDraft(gr, rawGreekShare(draft))).toBeUndefined();
    // Nor is it reopened for correction once finished.
    for (const completed of [false, true])
      expect(stored({ ...draft, completed })).toMatchObject({
        draft: undefined,
        available: true,
        rejected: true,
      });
  }
  // What a step would ask to correct stays for the user to correct there.
  for (const patch of [
    { permits: [{}] },
    { permits: [{ kind: 'regular', from: '2025-01-01', to: '2024-12-31' }] },
    { ...investor, birthDate: '2027-01-01' },
    { step: 2, passport: { blankPages: -1 } },
  ]) {
    const draft = unfinished(patch);
    expect(decodeGreeceDraft(draft), JSON.stringify(patch)).toEqual(draft);
    // Read back at the step to correct.
    const read = stored(draft).draft!;
    expect(read).toEqual({ ...draft, step: read.step });
    expect(gr.validateStep(read)).not.toEqual({});
  }
});

test('each step validates its answers with Chinese and English messages', () => {
  const blank = { ...createGreeceDraft(), simulationDate: '' };
  expect(gr.validateStep(blank)).toEqual({
    'gr-simulationDate': 'gr.error.required',
    'gr-pathways': 'gr.error.pathways',
  });
  expect(
    gr.validateStep({
      ...longTermDraft(),
      step: 0,
      birthDate: '2027-01-01',
    }),
  ).toEqual({ 'gr-birthDate': 'gr.error.birthAfterSimulation' });
  const history = {
    ...longTermDraft(),
    step: 1,
    permits: [
      { kind: 'regular' as const, from: '2022-06-01', to: '2021-01-01' },
    ],
    trips: [{ departed: '2024-03-01', returned: '' }],
  };
  expect(gr.validateStep(history)).toEqual({
    'gr-permits-0-to': 'gr.error.order',
    'gr-trips-0-returned': 'gr.error.required',
    'gr-tripsComplete': 'gr.error.tripsComplete',
  });
  expect(
    gr.validateStep({
      ...longTermDraft(),
      step: 2,
      passport: { issuedOn: '2023-08-13' } as GreeceDraft['passport'],
      changes: [
        {
          kind: 'ordinary',
          occurredOn: '2025-02-01',
          reportedOn: '2025-01-01',
        },
      ],
      character: { finalSentenceMonths: -1 },
    }),
  ).toEqual({
    'gr-passport-kind': 'gr.error.required',
    'gr-changes-0-reportedOn': 'gr.error.order',
    'gr-character-finalSentenceMonths': 'gr.error.number',
  });
  expect(
    gr.validateStep({
      ...longTermDraft(),
      step: 3,
      residenceIncome: { dependants: 1.5 },
    }),
  ).toEqual({ 'gr-residenceIncome-dependants': 'gr.error.integer' });
  expect(gr.validateStep(longTermDraft())).toEqual({});
  for (const key of [
    'gr.error.required',
    'gr.error.tripsComplete',
    'gr.error.order',
  ] as const)
    expect(t(key, 'en')).not.toBe(t(key));
});

test('steps follow the selected routes', () => {
  const titles = (pathways: GreeceDraft['pathways']) =>
    greeceSteps({ ...createGreeceDraft(), pathways }).map(({ step }) => step);
  expect(titles([])).toEqual([0, 1, 2]);
  expect(titles(['GR-LONG-TERM'])).toEqual([0, 1, 2, 3]);
  expect(titles(['GR-NATIONALITY', 'GR-WORK'])).toEqual([0, 1, 2, 4, 7]);
  expect(
    titles([
      'GR-GOLDEN-VISA',
      'GR-GREEK-FAMILY-PR',
      'GR-EU-FAMILY-PR',
      'GR-FAMILY-TCN',
    ]),
  ).toEqual([0, 1, 2, 5, 6, 7]);
});

test('the request keeps answers for selected routes and keys income by tax year', () => {
  const request = greeceRequest({
    ...longTermDraft(),
    pathways: ['GR-NATIONALITY'],
    route: 'general',
    trips: [
      {
        departed: '2025-01-01',
        returned: '2025-01-10',
        familyAbsenceReason: 'ordinary',
      },
    ],
    tripsComplete: true,
    goldenVisa: { stage: 'initial' },
    nationality: {
      stage: 'application',
      incomeYears: [
        { year: 2024, taxableEur: 15000, dependants: 1 },
        { year: 2025, taxableEur: 16000, dependants: 1, welfareEur: 200 },
      ],
    },
  });
  expect(request.longTerm).toBeUndefined();
  expect(request.integration).toBeUndefined();
  expect(request.goldenVisa).toBeUndefined();
  expect(request.trips).toEqual([
    { departed: '2025-01-01', returned: '2025-01-10' },
  ]);
  expect(request.nationality).toEqual({
    stage: 'application',
    incomeByTaxYear: {
      2024: { taxableEur: 15000, dependants: 1 },
      2025: { taxableEur: 16000, dependants: 1, welfareEur: 200 },
    },
  });
  expect(request).not.toHaveProperty('tripsComplete');
  expect(request).not.toHaveProperty('step');
  expect(activeGreeceAnswers(longTermDraft()).longTerm).toBeDefined();
});

test('run returns met, future and to-be-confirmed routes without repeating condition titles', () => {
  const met = longTerm(longTermDraft('2018-01-01'));
  expect(met.status).toBe('MET');
  expect(met.earliestDate).toBe('2026-11-23');

  const future = longTerm(longTermDraft());
  expect(future.status).toBe('FUTURE');
  expect(future.earliestDate).toBe('2027-02-01');
  const residence = future.checks.find((c) => c.id === 'LT-TIME-RESIDENCE')!;
  expect(residence.status).toBe('NOT_MET');
  expect(residence.explanation).toBe('最早日期为 2027-02-01。');

  const unknown = longTerm({ ...longTermDraft(), insurance: undefined });
  expect(unknown.status).toBe('UNKNOWN');
  expect(unknown.checks.find((c) => c.id === 'C-05')?.status).toBe('UNKNOWN');

  for (const locale of ['zh-CN', 'en'] as const) {
    const result = gr.run({ ...longTermDraft(), longTerm: {} }, locale);
    expect(result.columns[0].title).toBe(t('gr.policy.title', locale));
    for (const check of result.columns[0].pathways[0].checks) {
      expect(check.explanation, check.id).not.toBe(check.title);
      expect(check.explanation, check.id).not.toContain(`“${check.title}”`);
      expect(check.explanation, check.id).not.toContain(
        `assess ${check.title}`,
      );
    }
  }
  expect(
    longTerm(
      { ...longTermDraft('2018-01-01'), longTerm: {} },
      'en',
    ).checks.find((c) => c.id === 'LT-STAGE')?.explanation,
  ).toBe(t('gr.result.moreInformation', 'en'));
});

test('a trip list is used only once it is confirmed complete', () => {
  const trips = [{ departed: '2025-01-01', returned: '2025-09-01' }];
  const unconfirmed = longTerm({ ...longTermDraft('2018-01-01'), trips });
  expect(unconfirmed.status).toBe('UNKNOWN');
  expect(
    unconfirmed.checks.find((c) => c.id === 'GR-LONG-TERM-TIME')?.status,
  ).toBe('UNKNOWN');
  const confirmed = longTerm({
    ...longTermDraft('2018-01-01'),
    trips,
    tripsComplete: true,
  });
  expect(confirmed.status).toBe('FUTURE');
  expect(confirmed.earliestDate).toBe('2030-09-01');
});

// Task 261: ΦΕΚ Β΄ 7460/2026 (SRC-846) is told as a notice only.
test.each(['zh-CN', 'en'] as const)(
  'residence results tell who may travel on a pending application, in %s',
  (locale) => {
    const shown = (patch: Partial<GreeceDraft>) => {
      const draft = { ...longTermDraft(), ...patch };
      return render(
        <ResultView
          country={gr}
          result={gr.run(draft, locale)}
          draft={draft}
        />,
        locale,
      );
    };
    const notice = t('gr.result.pendingTravel', locale);
    for (const part of [
      '2027-01-01',
      '2027-12-31',
      '2026-01-01',
      locale === 'en' ? 'outside the Schengen area' : '申根区以外',
      locale === 'en' ? 'art. 16(5) are excluded' : '第 16 条第 5 款',
      'ΦΕΚ Β΄ 7460/11-12-2026',
    ])
      expect(notice).toContain(part);
    expect(shown({})).toContain(notice);
    expect(shown({ simulationDate: '2027-12-31' })).toContain(notice);
    for (const patch of [
      { simulationDate: '2028-01-01' },
      { simulationDate: '2025-12-31' },
      { pathways: ['GR-NATIONALITY', 'GR-EU-FAMILY-PR'] },
      { citizenship: 'eu' },
    ] satisfies Partial<GreeceDraft>[])
      expect(shown(patch), JSON.stringify(patch)).not.toContain(notice);
  },
);

test('what-if knobs change a copy of the draft and point conditions at controls', () => {
  const draft = longTermDraft();
  const knobs = gr.whatif.initial(draft);
  expect(knobs).toEqual({
    simulationDate: '2026-11-23',
    noTrips: false,
    greekLevel: 'B1',
    examPassed: undefined,
    netEur: 12880,
    grossAnnualEur: undefined,
    grossPayEur: undefined,
    sponsorPersonalNetEur: undefined,
    sponsorEvidence: undefined,
    qualifyingValueEur: undefined,
    answered: {
      language: false,
      exam: false,
      familyYears: false,
      blueCardYears: false,
    },
  });
  expect(gr.whatif.apply(draft, knobs)).toEqual(draft);

  const later = gr.whatif.apply(draft, {
    ...knobs,
    simulationDate: '2027-03-01',
  });
  expect(draft.simulationDate).toBe('2026-11-23');
  expect(longTerm(later).status).toBe('MET');
  expect(longTerm(later).earliestDate).toBe('2027-03-01');
  // Moved past the last published minimum wage, the income is open (PD-694).
  const beyond = longTerm(
    gr.whatif.apply(draft, { ...knobs, simulationDate: '2027-04-01' }),
  );
  expect(beyond.status).toBe('UNKNOWN');
  expect(
    beyond.checks.filter((c) => c.status !== 'MET').map((c) => c.id),
  ).toEqual(['LT-02']);

  const a2 = gr.whatif.apply(draft, { ...knobs, greekLevel: 'A2' });
  expect(a2.integration).toEqual({ basis: 'language', greekLevel: 'A2' });
  expect(longTerm(a2).checks.find((c) => c.id === 'LT-04')?.status).toBe(
    'NOT_MET',
  );
  expect(
    gr.whatif.apply(draft, { ...knobs, netEur: 5000 }).residenceIncome?.netEur,
  ).toBe(5000);

  const travelled = {
    ...longTermDraft('2018-01-01'),
    trips: [{ departed: '2025-01-01', returned: '2025-09-01' }],
    tripsComplete: true,
  };
  const stayed = gr.whatif.apply(travelled, {
    ...gr.whatif.initial(travelled),
    noTrips: true,
  });
  expect(stayed.trips).toEqual([]);
  expect(longTerm(stayed).status).toBe('MET');

  const nat = gr.whatif.apply(
    {
      ...draft,
      pathways: ['GR-NATIONALITY'],
      nationality: { exam: 'written' },
    },
    { ...knobs, examPassed: true },
  );
  expect(nat.nationality).toMatchObject({
    exam: 'certificate',
    knowledgeDocumentReady: true,
  });
  expect(gr.whatif.validate(draft, { ...knobs, simulationDate: '' })).toEqual({
    date: 'gr.whatif.invalidDate',
  });
  expect(
    gr.whatif.validate(draft, { ...knobs, qualifyingValueEur: -1 }),
  ).toEqual({ qualifyingValueEur: 'gr.whatif.invalidAmount' });

  expect(gr.whatif.focusForRule('LT-TIME-RESIDENCE', 'GR-LONG-TERM')).toBe(
    'date',
  );
  expect(gr.whatif.focusForRule('GR-NATIONALITY-TIME', 'GR-NATIONALITY')).toBe(
    'date',
  );
  expect(gr.whatif.focusForRule('LT-TIME-TOTAL-ABSENCE', 'GR-LONG-TERM')).toBe(
    'trips',
  );
  expect(gr.whatif.focusForRule('LT-04', 'GR-LONG-TERM')).toBe('language');
  expect(gr.whatif.focusForRule('NAT-05', 'GR-NATIONALITY')).toBe('exam');
  expect(gr.whatif.focusForRule('WK-04', 'GR-WORK')).toBe('pay');
  expect(gr.whatif.focusForRule('GV-01', 'GR-GOLDEN-VISA')).toBe('investment');
  expect(gr.whatif.focusForRule('C-03', 'GR-WORK')).toBeUndefined();
});

test('the result and comparison views show the dates used by the e2e walk-through', () => {
  const draft = longTermDraft();
  const resultHtml = render(
    <ResultView country={gr} result={gr.run(draft, 'zh-CN')} draft={draft} />,
  );
  expect(resultHtml).toContain(t('gr.pathway.GR-LONG-TERM'));
  expect(resultHtml).toContain(
    t('country.status.FUTURE').replace('{date}', '2027-02-01'),
  );
  expect(resultHtml).toContain('dateTime="2027-02-01"');
  expect(resultHtml).toContain('focus=date');

  const knobs = { ...gr.whatif.initial(draft), simulationDate: '2027-03-01' };
  const whatIfHtml = render(
    <WhatIfView
      country={{ ...gr, whatif: { ...gr.whatif, initial: () => knobs } }}
      draft={draft}
    />,
  );
  expect(whatIfHtml).toContain('id="gr-whatif-date"');
  expect(whatIfHtml).toContain(
    '2027-02-01</span><span aria-hidden="true">→</span><span>2027-03-01',
  );
});

test('the questionnaire renders the ids used by the e2e walk-through', () => {
  const step = (draft: GreeceDraft, errors = {}) =>
    render(
      GreeceSimulatePage().props.children({
        draft,
        errors,
        update: () => {},
      }),
    );
  const draft = longTermDraft();
  const ids = (html: string) =>
    new Set([...html.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]));
  const step0 = ids(step({ ...draft, step: 0 }));
  for (const id of [
    'gr-simulationDate',
    'gr-birthDate',
    'gr-citizenship',
    'gr-pathways',
    'gr-pathway-GR-LONG-TERM',
  ])
    expect(step0, id).toContain(id);
  const step1 = ids(
    step({
      ...draft,
      step: 1,
      trips: [{ departed: '2025-01-01', returned: '2025-01-10' }],
    }),
  );
  for (const id of [
    'gr-permits',
    'gr-permits-0-kind',
    'gr-permits-0-from',
    'gr-trips',
    'gr-trips-0-departed',
    'gr-tripsComplete',
    'gr-backlogRenewals',
  ])
    expect(step1, id).toContain(id);
  const step2 = ids(step({ ...draft, step: 2 }));
  for (const id of [
    'gr-entry',
    'gr-passport-kind',
    'gr-passport-issuedOn',
    'gr-passport-expiresOn',
    'gr-passport-blankPages',
    'gr-passport-expectedDeparture',
    'gr-publicOrder',
    'gr-filingDocuments-formReady',
    'gr-filingDocuments-feeReceiptReady',
    'gr-biometrics',
    'gr-changes',
    'gr-insurance-kind',
    'gr-insurance-coversFamily',
  ])
    expect(step2, id).toContain(id);
  const step3 = ids(step(draft));
  for (const id of [
    'gr-longTerm-stage',
    'gr-longTerm-category',
    'gr-longTerm-passportHistory',
    'gr-integration-basis',
    'gr-integration-greekLevel',
    'gr-residenceIncome-netEur',
    'gr-residenceIncome-dependants',
    'gr-residenceIncome-regularAndDocumented',
  ])
    expect(step3, id).toContain(id);
  expect(step3).not.toContain('id="gr-tenYear-stage"');

  // Every route step renders without errors in English as well.
  const all: GreeceDraft = {
    ...createGreeceDraft(),
    pathways: [
      'GR-LONG-TERM',
      'GR-GOLDEN-VISA',
      'GR-NATIONALITY',
      'GR-TEN-YEAR',
      'GR-GREEK-FAMILY-PR',
      'GR-EU-FAMILY-PR',
      'GR-WORK',
      'GR-FAMILY-TCN',
    ],
    greekFamily: { residenceFrom: '2021-03-15' },
  };
  for (const { step: number, title } of greeceSteps(all)) {
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
        {GreeceSimulatePage().props.children({
          draft: { ...all, step: number },
          errors: {},
          update: () => {},
        })}
      </LocaleContext>,
    );
    expect(html.length, title).toBeGreaterThan(500);
    expect(html, title).not.toMatch(/gr\.(field|option|hint|section)\./);
    if (number === 6) expect(html).toContain('(2021-03-15)');
  }
});

test('the policy page lists Greek routes, conditions, parameters and only Greek sources', () => {
  const { policy } = gr;
  const id = policy.displayedRuleSets[0].id;
  const ruleIds = policy.rules[id].map((rule) => rule.id);
  for (const ruleId of [
    'C-01',
    'LT-TIME-RESIDENCE',
    'NAT-TIME-RESIDENCE',
    'GV-TIME-RENEWAL',
    'NAT-BIRTH-EXEMPTION',
    'GR-LAW-DATE',
    'TY-05',
    'EF-03',
    'WK-INVITATION-AGE',
    'FT-03',
  ])
    expect(ruleIds).toContain(ruleId);
  expect(new Set(ruleIds).size).toBe(ruleIds.length);
  expect(policy.rules[id].find((rule) => rule.id === 'TY-05')).toMatchObject({
    pendingDetails: ['PD-312'],
  });
  expect(policy.pathways).toHaveLength(8);
  for (const rule of policy.rules[id]) {
    expect(rule.title, rule.id).toMatch(/\S/);
    expect(rule.titleEn, rule.id).not.toMatch(/[㐀-鿿]/);
    expect(rule.sources.length, rule.id).toBeGreaterThan(0);
  }

  const sources = new Set(Object.keys(policy.sourceUrls));
  const assessed = gr.run(
    {
      ...longTermDraft(),
      pathways: [
        'GR-LONG-TERM',
        'GR-GOLDEN-VISA',
        'GR-NATIONALITY',
        'GR-TEN-YEAR',
        'GR-GREEK-FAMILY-PR',
        'GR-EU-FAMILY-PR',
        'GR-WORK',
        'GR-FAMILY-TCN',
      ],
    },
    'zh-CN',
  );
  for (const pathway of assessed.columns[0].pathways)
    for (const check of pathway.checks)
      for (const source of check.sources)
        expect(sources.has(source.srcId), source.srcId).toBe(true);
  expect(sources.has('SRC-086')).toBe(true);
  expect(sources.has('SRC-001')).toBe(false);
  expect(sources.has('SRC-110')).toBe(false);

  const html = render(<GreecePolicyPage />);
  expect(html).toContain('<h1>希腊政策依据</h1>');
  expect(html).toContain('data-source="SRC-350"');
  expect(html).not.toContain('data-source="SRC-001"');
  expect(html.match(/data-policy-change=/g)).toHaveLength(7);
  expect(html).toContain('data-source="SRC-550"');
  expect(html).toContain('旧门槛投资可首次申请黄金签证');
  // review143-4: the GV-03 entry lists PD-446.
  expect(
    html.match(/data-rule="GV-03">[\s\S]*?<\/li><li data-rule=/)![0],
  ).toContain('PD-446');
  // review143-1: the GV-10 entry cites Circular 1/2026 directly.
  expect(html.match(/data-rule="GV-10">[\s\S]*?<\/ul>/)![0]).toContain(
    'SRC-550',
  );
  expect(render(<GreecePolicyPage />, 'en')).toContain(
    '<h1>Policy basis for Greece</h1>',
  );
});

// Review 98-1 reproductions. Each draft starts from the reviewer's inputs.
function routeDraft(patch: Partial<GreeceDraft>): GreeceDraft {
  return {
    ...createGreeceDraft(),
    completed: true,
    simulationDate: '2026-11-24',
    birthDate: '1985-01-01',
    ...patch,
  };
}
const checkOf = (draft: GreeceDraft, id: string) =>
  gr
    .run(draft, 'zh-CN')
    .columns[0].pathways.flatMap((pathway) => pathway.checks)
    .find((check) => check.id === id);
const whatIfControls = (
  draft: GreeceDraft,
  knobs = gr.whatif.initial(draft),
) => {
  const afterDraft = gr.whatif.apply(draft, knobs);
  return render(
    <GreeceWhatIfControls
      afterDraft={afterDraft}
      knobs={knobs}
      errors={gr.whatif.validate(afterDraft, knobs)}
      update={() => {}}
    />,
  );
};
const e4Draft = routeDraft({
  pathways: ['GR-WORK'],
  entry: 'outside',
  work: {
    permit: 'E4',
    stage: 'initial',
    admission: 'ordinary',
    contractMonths: 24,
    contractDocumented: true,
    fullTimeEmployment: true,
    payBasis: 'monthly',
    grossPayEur: 500,
  },
});
const sponsorDraft = routeDraft({
  pathways: ['GR-FAMILY-TCN'],
  familyTcn: {
    stage: 'initial',
    sponsor: 'ordinary',
    sponsorLawfulYears: 1,
    sponsorPermitDurationYears: 2,
    sponsorPermitLeadsToPermanentResidence: true,
    sponsorPermitValid: true,
  },
});
const autonomousDraft = routeDraft({
  pathways: ['GR-FAMILY-TCN'],
  trips: [],
  familyTcn: {
    stage: 'autonomous',
    sponsor: 'ordinary',
    member: 'spouse',
    autonomousBasis: 'residence',
    previousFamilyCard: true,
    familyResidenceYears: 4,
    yearsSinceFirstFamilyPermit: 4,
  },
});
const euFamilyDraft = routeDraft({
  pathways: ['GR-EU-FAMILY-PR'],
  permits: [],
  trips: [
    {
      departed: '2022-01-01',
      returned: '2022-10-01',
      familyAbsenceReason: 'ordinary',
    },
  ],
  tripsComplete: true,
  euFamily: {
    stage: 'permanent',
    relationship: 'spouse',
    qualifyingNonGreekEuSponsor: true,
    sponsorExercisedTreatyRights: true,
    residenceFrom: '2019-01-01',
    qualifyingResidenceDocumented: true,
    priorCardIssued: true,
    priorCardExpiry: '2026-12-31',
    maxOrdinaryAnnualAbsenceMonths: 9,
  },
});
const greekFamilyDraft = routeDraft({
  pathways: ['GR-GREEK-FAMILY-PR'],
  permits: [],
  trips: [],
  greekFamily: {
    stage: 'permanent',
    relationship: 'spouse',
    residenceFrom: '2019-01-01',
    qualifyingResidenceDocumented: true,
    priorCardExpiry: '2025-12-31',
    interruptionAfterExpiryYears: 3,
  },
});
const nationalityDraft = routeDraft({
  pathways: ['GR-NATIONALITY'],
  route: 'general',
  permits: [{ kind: 'regular', from: '2018-01-01' }],
  trips: [],
  nationality: { stage: 'application' },
});

test('each knob changes the answer its linked conditions read (review98-1 item 1)', () => {
  // Ε.4: WK-04 compares monthly or daily pay with the minimum wage.
  expect(checkOf(e4Draft, 'WK-04')?.status).toBe('NOT_MET');
  expect(gr.whatif.focusForRule('WK-04', 'GR-WORK')).toBe('pay');
  const pay = gr.whatif.initial(e4Draft);
  expect(pay.grossPayEur).toBe(500);
  expect(gr.whatif.apply(e4Draft, pay)).toEqual(e4Draft);
  expect(
    checkOf(gr.whatif.apply(e4Draft, { ...pay, grossPayEur: 920 }), 'WK-04')
      ?.status,
  ).toBe('MET');
  const e4Html = whatIfControls(e4Draft);
  expect(e4Html).toContain(
    `<label for="gr-whatif-pay">${t('gr.whatif.payMonthly')}</label>`,
  );
  expect(e4Html).not.toContain('gr-whatif-salary');
  expect(
    whatIfControls({
      ...e4Draft,
      work: { ...e4Draft.work, payBasis: 'daily' },
    }),
  ).toContain(t('gr.whatif.payDaily'));

  // Ε.1: WK-01 compares the annual salary only in a year with a published
  // threshold. Other years stay unknown (PD-317), so no knob is linked.
  expect(gr.whatif.focusForRule('WK-01', 'GR-WORK')).toBeUndefined();
  const e1 = routeDraft({
    pathways: ['GR-WORK'],
    entry: 'outside',
    work: {
      permit: 'E1',
      stage: 'initial',
      admission: 'ordinary',
      grossAnnualEur: 20000,
    },
  });
  expect(checkOf(e1, 'WK-01')?.status).toBe('UNKNOWN');
  expect(whatIfControls(e1)).not.toContain('gr-whatif-salary');
  const published = { ...gr.whatif.initial(e1), simulationDate: '2024-06-01' };
  expect(whatIfControls(e1, published)).toContain('id="gr-whatif-salary"');
  expect(checkOf(gr.whatif.apply(e1, published), 'WK-01')?.status).toBe(
    'NOT_MET',
  );
  expect(
    checkOf(
      gr.whatif.apply(e1, { ...published, grossAnnualEur: 60000 }),
      'WK-01',
    )?.status,
  ).toBe('MET');

  // Ο.1: FT-02 reads the sponsor's income on first grant and the tax and
  // insurance evidence on renewal. The same focus lands on the one that applies.
  expect(gr.whatif.focusForRule('FT-02', 'GR-FAMILY-TCN')).toBe('sponsor');
  const renewal = routeDraft({
    pathways: ['GR-FAMILY-TCN'],
    familyTcn: {
      stage: 'renewal',
      sponsor: 'ordinary',
      priorYearTaxAndInsuranceEvidence: false,
    },
  });
  expect(checkOf(renewal, 'FT-02')?.status).toBe('NOT_MET');
  const evidence = gr.whatif.initial(renewal);
  expect(evidence.sponsorEvidence).toBe(false);
  expect(gr.whatif.apply(renewal, evidence)).toEqual(renewal);
  expect(
    checkOf(
      gr.whatif.apply(renewal, { ...evidence, sponsorEvidence: true }),
      'FT-02',
    )?.status,
  ).toBe('MET');
  expect(whatIfControls(renewal)).toContain('<select id="gr-whatif-sponsor"');
  expect(whatIfControls(renewal)).not.toContain(t('gr.whatif.sponsorIncome'));
  expect(whatIfControls(sponsorDraft)).toContain(
    '<input id="gr-whatif-sponsor" type="number"',
  );

  // Every linked condition names a rendered control.
  for (const [draft, id] of [
    [e4Draft, 'WK-04'],
    [renewal, 'FT-02'],
    [sponsorDraft, 'FT-02'],
    [autonomousDraft, 'FT-07'],
    [euFamilyDraft, 'EF-03'],
    [longTermDraft(), 'LT-02'],
    [longTermDraft(), 'LT-04'],
  ] as const) {
    const focus = gr.whatif.focusForRule(id, draft.pathways[0])!;
    const control = (gr.whatif.focusControls as Record<string, string>)[focus];
    expect(whatIfControls(draft), id).toContain(`id="${control}"`);
  }
});

test('the language and exam knobs keep answers they cannot express (review98-1 suggestion)', () => {
  const written = routeDraft({
    pathways: ['GR-NATIONALITY'],
    nationality: { exam: 'written', languagePoints: 70 },
  });
  const knobs = gr.whatif.initial(written);
  expect(knobs.examPassed).toBe('answered');
  expect(gr.whatif.apply(written, knobs)).toEqual(written);
  expect(whatIfControls(written)).toContain(
    `<option value="answered" selected="">${t('gr.whatif.asAnswered')}</option>`,
  );
  expect(
    gr.whatif.apply(written, { ...knobs, examPassed: true }).nationality,
  ).toMatchObject({ exam: 'certificate', knowledgeDocumentReady: true });

  const a2 = {
    ...longTermDraft(),
    integration: { basis: 'a2' as const, a2Certificate: true },
  };
  const level = gr.whatif.initial(a2);
  expect(level.greekLevel).toBe('answered');
  expect(gr.whatif.apply(a2, level)).toEqual(a2);
  expect(whatIfControls(a2)).toContain(
    `<option value="answered" selected="">${t('gr.whatif.asAnswered')}</option>`,
  );
  // An answer the knob can show directly has no extra option.
  expect(whatIfControls(longTermDraft())).not.toContain('value="answered"');
});

test('assuming no time outside Greece clears each whole absence summary (review98-1 item 2)', () => {
  const stayed = (draft: GreeceDraft) =>
    gr.whatif.apply(draft, { ...gr.whatif.initial(draft), noTrips: true });
  expect(checkOf(euFamilyDraft, 'EF-03')?.status).toBe('NOT_MET');
  const euFamily = {
    ...euFamilyDraft.euFamily,
    maxOrdinaryAnnualAbsenceMonths: undefined,
  };
  for (const summary of [
    { maxOrdinaryAnnualAbsenceMonths: 9 },
    { seriousAbsenceCount: 1, maxSeriousAbsenceMonths: 14 },
    {},
  ]) {
    const draft = { ...euFamilyDraft, euFamily: { ...euFamily, ...summary } };
    expect(
      checkOf(stayed(draft), 'EF-03')?.status,
      JSON.stringify(summary),
    ).toBe('MET');
  }

  // After an Ο.3 card expires, an interruption of residence is time outside Greece too.
  expect(checkOf(greekFamilyDraft, 'GF-03')?.status).toBe('NOT_MET');
  const greekFamily = {
    ...greekFamilyDraft.greekFamily,
    interruptionAfterExpiryYears: undefined,
  };
  for (const summary of [
    { interruptionAfterExpiryYears: 3 },
    { maxAnnualAbsenceMonths: 9 },
    {
      extendedAbsence: 'single-serious-reason' as const,
      extendedAbsenceMonths: 14,
    },
    { longestAbsenceAfterPrYears: 3 },
  ]) {
    const draft = {
      ...greekFamilyDraft,
      greekFamily: { ...greekFamily, ...summary },
    };
    expect(
      checkOf(stayed(draft), 'GF-03')?.status,
      JSON.stringify(summary),
    ).toBe('MET');
  }
});

test.each([
  ['familyTcn', 'sponsorLawfulYears', () => sponsorDraft, 150],
  ['familyTcn', 'familyResidenceYears', () => autonomousDraft, 150],
  ['familyTcn', 'yearsSinceFirstFamilyPermit', () => autonomousDraft, 150],
  ['euFamily', 'maxOrdinaryAnnualAbsenceMonths', () => euFamilyDraft, 1800],
] as const)(
  '%s.%s has a limit, so that it can be counted back to a date',
  (group, name, base, most) => {
    const given = (value: number): GreeceDraft => ({
      ...base(),
      [group]: { ...base()[group], [name]: value },
    });
    const draft = given(most);
    expect(gr.decodeDraft(draft)).toEqual(draft);
    const later = gr.whatif.apply(draft, {
      ...gr.whatif.initial(draft),
      simulationDate: '2029-01-01',
    });
    for (const answers of [draft, later])
      expect(gr.run(answers, 'en').columns).not.toHaveLength(0);
    // A saved draft reopens at the question.
    const reopened = gr.restoreStoredDraft!(given(most + 1));
    expect(reopened.completed).toBe(false);
    expect(gr.validateStep(reopened)).toEqual({
      [`gr-${group}-${name}`]: 'gr.error.tooLong',
    });
  },
);

test('moving the date counts year answers from the start date they imply (review98-1 item 3)', () => {
  const later = (draft: GreeceDraft, simulationDate: string) =>
    gr.whatif.apply(draft, { ...gr.whatif.initial(draft), simulationDate });
  // Ordinary sponsor: one year on 2026-11-24 means lawful residence since 2025-11-24.
  expect(checkOf(sponsorDraft, 'FT-01')?.status).toBe('NOT_MET');
  const moved = later(sponsorDraft, '2029-01-01');
  expect(moved.familyTcn).not.toHaveProperty('sponsorLawfulYears');
  expect(moved.familyTcn?.sponsorLawfulFrom).toBe('2025-11-24');
  // The count then gives what the start date it implies gives.
  const dated = {
    ...sponsorDraft,
    familyTcn: {
      ...sponsorDraft.familyTcn,
      sponsorLawfulYears: undefined,
      sponsorLawfulFrom: '2025-11-24',
    },
  };
  expect(checkOf(dated, 'FT-01')?.explanation).toContain('2027-11-24');
  for (const [date, status] of [
    ['2025-06-01', 'NOT_MET'],
    ['2027-01-01', 'NOT_MET'],
    ['2029-01-01', 'MET'],
  ]) {
    expect(checkOf(later(sponsorDraft, date), 'FT-01')?.status, date).toBe(
      status,
    );
    expect(checkOf(later(dated, date), 'FT-01')?.status, date).toBe(status);
  }
  expect(
    checkOf(later(sponsorDraft, '2027-01-01'), 'FT-01')?.explanation,
  ).toContain('2027-11-24');

  // Ο.2 residence: both year counts are as of the questionnaire date. Part
  // months are dropped, so the start date is never earlier than the answer.
  const autonomous = {
    ...autonomousDraft,
    familyTcn: {
      ...autonomousDraft.familyTcn,
      otherResidencePermitGranted: false,
      yearsSinceFirstFamilyPermit: 4.99,
    },
  };
  expect(checkOf(autonomous, 'FT-07')?.status).toBe('NOT_MET');
  const autonomousLater = later(autonomous, '2028-12-01');
  expect(autonomousLater.familyTcn).toMatchObject({
    familyResidenceFrom: '2022-11-24',
    firstFamilyPermitIssuedOn: '2021-12-24',
  });
  expect(autonomousLater.familyTcn).not.toHaveProperty('familyResidenceYears');
  expect(autonomousLater.familyTcn).not.toHaveProperty(
    'yearsSinceFirstFamilyPermit',
  );
  expect(checkOf(autonomousLater, 'FT-07')?.status).toBe('MET');
  expect(checkOf(later(autonomous, '2027-11-23'), 'FT-07')?.status).toBe(
    'NOT_MET',
  );
  // Residence before the sponsor's death does not change with the date.
  const bereaved = {
    ...autonomousDraft,
    familyTcn: {
      ...autonomousDraft.familyTcn,
      autonomousBasis: 'bereavement' as const,
      sponsorDiedOn: '2025-01-01',
    },
  };
  expect(later(bereaved, '2028-12-01').familyTcn?.familyResidenceYears).toBe(4);
  // Blue Card years have no start date. The engine reads them only for a
  // renewal after unemployment, so only then are they left unknown.
  const blue = routeDraft({
    pathways: ['GR-WORK'],
    work: {
      permit: 'E1',
      stage: 'renewal',
      blueRenewalInterruption: 'unemployment',
      blueCardYears: 1,
    },
  });
  expect(later(blue, '2028-12-01').work).not.toHaveProperty('blueCardYears');
  for (const work of [
    { ...blue.work, blueRenewalInterruption: undefined },
    { ...blue.work, permit: 'E4' as const },
    { ...blue.work, stage: 'initial' as const },
  ]) {
    const kept = { ...blue, work };
    expect(later(kept, '2028-12-01').work?.blueCardYears).toBe(1);
    expect(whatIfControls(kept)).not.toContain(t('gr.whatif.blueCardYears'));
  }
  // The questionnaire date keeps every answer, and the knob explains the rule.
  expect(later(sponsorDraft, '2026-11-24')).toEqual(sponsorDraft);
  expect(whatIfControls(sponsorDraft)).toContain(t('gr.whatif.yearCounts'));
  expect(whatIfControls(sponsorDraft)).not.toContain(
    t('gr.whatif.blueCardYears'),
  );
  expect(whatIfControls(dated)).not.toContain(t('gr.whatif.yearCounts'));
  expect(whatIfControls(blue)).toContain(t('gr.whatif.blueCardYears'));
  expect(whatIfControls(blue)).not.toContain(t('gr.whatif.yearCounts'));
});

test('a moved date does not fall back to the card history behind year counts (review98-2 risk 1)', () => {
  const later = (draft: GreeceDraft, simulationDate: string) =>
    gr.whatif.apply(draft, { ...gr.whatif.initial(draft), simulationDate });
  // Three years of residence on 2026-11-24, although a family card runs from 2020.
  const card = (issuedOn: string) => ({
    kind: 'regular' as const,
    purpose: 'family-reunification' as const,
    from: issuedOn,
    to: '2028-01-01',
    issuedOn,
  });
  const residence = routeDraft({
    pathways: ['GR-FAMILY-TCN'],
    permits: [card('2020-01-01')],
    permitHistoryComplete: true,
    familyTcn: {
      stage: 'autonomous',
      sponsor: 'ordinary',
      member: 'spouse',
      autonomousBasis: 'residence',
      previousFamilyCard: true,
      familyResidenceYears: 3,
    },
  });
  for (const draft of [
    residence,
    { ...residence, trips: [], tripsComplete: true },
  ]) {
    expect(checkOf(draft, 'FT-07')?.status).toBe('NOT_MET');
    for (const date of ['2025-06-01', '2026-11-25', '2028-11-23'])
      expect(checkOf(later(draft, date), 'FT-07')?.status, date).not.toBe(
        'MET',
      );
    // Counted from 2023-11-24, five years are complete on 2028-11-24.
    expect(checkOf(later(draft, '2028-11-24'), 'FT-07')?.status).toBe('MET');
  }

  // Two years since the first family permit, although the history shows 2019.
  const permit = routeDraft({
    ...residence,
    permits: [card('2019-01-01')],
    familyTcn: {
      ...residence.familyTcn,
      familyResidenceYears: undefined,
      familyResidenceFrom: '2019-01-01',
      yearsSinceFirstFamilyPermit: 2,
    },
  });
  expect(checkOf(permit, 'FT-07')?.status).toBe('NOT_MET');
  for (const date of ['2025-06-01', '2026-11-25', '2029-11-23'])
    expect(checkOf(later(permit, date), 'FT-07')?.status, date).not.toBe('MET');
  expect(checkOf(later(permit, '2029-11-24'), 'FT-07')?.status).toBe('MET');
});

test('the comparison marks a date before birth and explains the income year (review98-1 risks)', () => {
  const draft = longTermDraft();
  const knobs = { ...gr.whatif.initial(draft), simulationDate: '1984-06-01' };
  expect(gr.whatif.validate(gr.whatif.apply(draft, knobs), knobs)).toEqual({
    date: 'gr.error.birthAfterSimulation',
  });
  expect(whatIfControls(draft, knobs)).toContain('aria-invalid="true"');
  expect(whatIfControls(draft)).toContain(t('gr.whatif.incomeYear'));
});

test('the policy catalogue lists every condition a result shows (review98-1 item 4)', () => {
  const id = gr.policy.displayedRuleSets[0].id;
  const rules = new Map(gr.policy.rules[id].map((rule) => [rule.id, rule]));
  expect(rules.get('GR-NATIONALITY-TIME')).toMatchObject({
    pendingDetails: ['PD-106', 'PD-109'],
  });
  expect(rules.size).toBe(105);
  // The engine attaches PD-314 to GF-03, PD-315 to EF-03 and PD-319 to C-02
  // and FT-01, never to GF-08, EF-02 or WK-09.
  for (const id of ['GF-08', 'EF-02', 'WK-09'])
    expect(rules.get(id)?.pendingDetails, id).toEqual([]);

  const stages = {
    longTerm: ['initial', 'renewal', 'reacquisition'],
    tenYear: ['initial', 'renewal'],
    nationality: ['application', 'oath'],
    goldenVisa: ['initial', 'renewal'],
    greekFamily: ['initial', 'renewal', 'permanent', 'retained', 'maintain'],
    euFamily: [
      'initial',
      'renewal',
      'permanent',
      'permanent-renewal',
      'retained',
      'maintain',
    ],
    work: ['initial', 'renewal'],
    familyTcn: ['initial', 'renewal', 'autonomous'],
  };
  const histories: Partial<GreeceDraft>[] = [
    {},
    { permits: [{ kind: 'regular', from: '2018-01-01' }], trips: [] },
    {
      permits: [{ kind: 'investor', from: '2019-03-01', to: '2026-02-28' }],
      trips: [{ departed: '2023-01-01', returned: '2023-03-01' }],
      tripsComplete: true,
    },
  ];
  const drafts: GreeceDraft[] = [
    longTermDraft(),
    nationalityDraft,
    e4Draft,
    sponsorDraft,
    autonomousDraft,
    euFamilyDraft,
    greekFamilyDraft,
  ];
  for (const history of histories)
    for (let i = 0; i < 6; i++) {
      const pick = (list: string[]) => list[i % list.length] as never;
      drafts.push(
        routeDraft({
          ...history,
          pathways: GR_PATHWAYS,
          route: 'general',
          longTerm: { stage: pick(stages.longTerm) },
          tenYear: { stage: pick(stages.tenYear), basis: 'residence' },
          nationality: { stage: pick(stages.nationality) },
          goldenVisa: { stage: pick(stages.goldenVisa) },
          greekFamily: { stage: pick(stages.greekFamily) },
          euFamily: { stage: pick(stages.euFamily) },
          work: {
            permit: i % 2 ? 'E1' : 'E4',
            stage: pick(stages.work),
            admission: 'ordinary',
          },
          familyTcn: { stage: pick(stages.familyTcn), sponsor: 'ordinary' },
        }),
      );
    }
  for (const draft of drafts)
    for (const pathway of gr.run(draft, 'zh-CN').columns[0].pathways)
      for (const check of pathway.checks)
        expect(rules.has(check.id), `${pathway.id} ${check.id}`).toBe(true);
});

test('hidden answers and unconfirmed lists are not sent to the engine (review98-1 risks)', () => {
  const hidden = routeDraft({
    ...longTermDraft(),
    permits: [{ kind: 'investor', from: '2020-01-01', purpose: 'other' }],
    insurance: { kind: 'public', coversFamily: true, disabilityEur: 10000 },
    integration: { basis: 'language', greekLevel: 'B1', a2Total: 30 },
  });
  const active = activeGreeceAnswers(hidden);
  expect(active.permits).toEqual([{ kind: 'investor', from: '2020-01-01' }]);
  expect(active.insurance).toEqual({ kind: 'public', coversFamily: true });
  expect(active.integration).toEqual({ basis: 'language', greekLevel: 'B1' });
  expect(greeceRequest(hidden).insurance).toEqual(active.insurance);

  // Other lists of time abroad also need a complete-list confirmation.
  const mobility = {
    ...longTermDraft(),
    blueCardMobility: {
      otherMemberTrips: [{ departed: '2021-01-01', returned: '2021-02-01' }],
    },
  };
  expect(gr.validateStep(mobility)).toEqual({
    'gr-blueCardMobility-otherMemberTripsComplete':
      'gr.error.otherMemberTripsComplete',
  });
  expect(greeceRequest(mobility).blueCardMobility).toEqual({});
  const confirmed = {
    ...mobility,
    blueCardMobility: {
      ...mobility.blueCardMobility,
      otherMemberTripsComplete: true,
    },
  };
  expect(gr.validateStep(confirmed)).toEqual({});
  expect(greeceRequest(confirmed).blueCardMobility).toEqual({
    otherMemberTrips: [{ departed: '2021-01-01', returned: '2021-02-01' }],
  });
  const posting = routeDraft({
    pathways: ['GR-NATIONALITY'],
    step: 4,
    nationality: {
      diplomaticSpouse: {
        periods: [{ from: '2020-01-01', through: '2021-01-01' }],
      },
    },
  });
  expect(gr.validateStep(posting)).toEqual({
    'gr-nationality-diplomaticSpouse-periodsComplete':
      'gr.error.periodsComplete',
  });
  const html = render(
    GreeceSimulatePage().props.children({
      draft: posting,
      errors: {},
      update: () => {},
    }),
  );
  expect(html).toContain(
    'id="gr-nationality-diplomaticSpouse-periodsComplete"',
  );

  // One row per tax year.
  expect(
    gr.validateStep({
      ...posting,
      nationality: {
        incomeYears: [
          { year: 2024, taxableEur: 15000, dependants: 0 },
          { year: 2024, taxableEur: 16000, dependants: 0 },
        ],
      },
    }),
  ).toEqual({ 'gr-nationality-incomeYears-1-year': 'gr.error.duplicateYear' });
});

test('list rows, alternatives and hints have their own accessible names (review98-1 suggestions)', () => {
  const html = render(
    GreeceSimulatePage().props.children({
      draft: {
        ...longTermDraft(),
        step: 1,
        permits: [
          { kind: 'regular', from: '2018-01-01' },
          { kind: 'regular', from: '2021-01-01' },
        ],
      },
      errors: {},
      update: () => {},
    }),
  );
  const permit = t('gr.field.permits');
  expect(html).toContain(`aria-label="${t('gr.form.remove')} · ${permit} 2"`);
  expect(html).toMatch(
    /<fieldset[^>]*id="gr-permits"[^>]*aria-describedby="gr-permits-hint"/,
  );
  expect(html).toContain('<p id="gr-permits-hint"');

  const nationality = render(
    GreeceSimulatePage().props.children({
      draft: routeDraft({ pathways: ['GR-NATIONALITY'], step: 4 }),
      errors: {},
      update: () => {},
    }),
  );
  expect(nationality).toContain(
    `aria-label="${t('gr.option.none')} · ${t('gr.field.lastRejection')}"`,
  );

  // The annual summary hint names the EU family member's actual start of residence.
  const eu = render(
    GreeceSimulatePage().props.children({
      draft: routeDraft({
        pathways: ['GR-EU-FAMILY-PR'],
        step: 6,
        euFamily: { arrivedOn: '2020-05-01' },
      }),
      errors: {},
      update: () => {},
    }),
  );
  expect(eu).toContain('（2020-05-01）');
});

// Shared options from task 93 (Australia), wired in after merging main.
test('a Greek share link keeps the local draft and result links carry the scenario', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const local = routeDraft({
    completed: false,
    simulationDate: '2026-10-01',
    pathways: ['GR-NATIONALITY'],
  });
  draftStorage(gr, local);
  const shared = longTermDraft();
  const encoded = encodeDraft(gr, shared);
  const page = readPageResult(gr, 'zh-CN', encoded);
  expect(page.shared).toBe(true);
  expect(page.draft).toEqual(shared);
  expect(draftStorage(gr).draft).toEqual(local);

  // The result's edit and comparison links (#draft=) and a shared result
  // (#s=) both reopen the assessed answers.
  expect(linkedResultDraft(gr, `#draft=${encoded}`)).toEqual({
    draft: shared,
    resultHash: '',
  });
  expect(linkedResultDraft(gr, `#s=${encoded}`)).toEqual({
    draft: shared,
    resultHash: `#s=${encoded}`,
  });
});

test.each(['result', 'simulate', 'whatif', 'policy', ''])(
  'skipping the header on /greece/%s keeps a scenario fragment where pages carry one',
  (sub) => {
    vi.mocked(usePathname).mockReturnValue(sub ? `/greece/${sub}` : '/greece');
    const html = render(
      <SiteShell>
        <main id="main" />
      </SiteShell>,
    );
    const scenarioPage = ['result', 'simulate', 'whatif'].includes(sub);
    expect(html.includes(`<button type="button" class="${site.skip}">`)).toBe(
      scenarioPage,
    );
    expect(html.includes(`class="${site.skip}" href="#main"`)).toBe(
      !scenarioPage,
    );
  },
);

test('fees, the oath, reporting duties and the two renewal windows are labelled apart and left out of the gaps', () => {
  const pathway = (draft: GreeceDraft) =>
    gr.run(draft, 'zh-CN').columns[0].pathways[0];
  const kinds = (draft: GreeceDraft) =>
    Object.fromEntries(pathway(draft).checks.map((c) => [c.id, c.kind]));
  const gaps = (draft: GreeceDraft) =>
    gapRules(pathway(draft)).map((c) => c.id);

  // Μ.1: time summaries are time conditions. The change-reporting duty only
  // risks a fine and does not bar filing, so an unanswered one is not a gap.
  const longTermUnreported = { ...longTermDraft(), changes: undefined };
  expect(pathway(longTermUnreported).status).toBe('FUTURE');
  expect(kinds(longTermUnreported)).toMatchObject({
    'LT-TIME-RESIDENCE': 'time',
    'GR-LONG-TERM-TIME': 'time',
    'C-FILING': 'requirement',
    'LT-06': 'requirement',
    'C-06': 'information',
  });
  expect(gaps(longTermUnreported)).toEqual([
    'LT-TIME-RESIDENCE',
    'GR-LONG-TERM-TIME',
  ]);

  // Β.5 late renewal: the ordinary and the late window are alternatives.
  const lateRenewal = routeDraft({
    pathways: ['GR-GOLDEN-VISA'],
    permits: [{ kind: 'investor', from: '2021-10-01', to: '2026-10-01' }],
    goldenVisa: { stage: 'renewal' },
  });
  expect(pathway(lateRenewal).checks.map((c) => [c.id, c.status])).toEqual(
    expect.arrayContaining([
      ['GV-TIME-RENEWAL', 'NOT_MET'],
      ['GV-TIME-LATE', 'MET'],
      ['GR-GOLDEN-VISA-TIME', 'MET'],
    ]),
  );
  expect(kinds(lateRenewal)).toMatchObject({
    'GV-TIME-RENEWAL': 'alternative',
    'GV-TIME-LATE': 'alternative',
    'GR-GOLDEN-VISA-TIME': 'time',
  });
  expect(gaps(lateRenewal)).not.toContain('GV-TIME-RENEWAL');
  // A renewal filing window is a time condition as well.
  const e4Renewal = routeDraft({
    pathways: ['GR-WORK'],
    currentCardExpiresOn: '2027-03-01',
    work: { permit: 'E4', stage: 'renewal' },
  });
  expect(pathway(e4Renewal).checks.map((c) => c.id)).toContain('C-07-window');
  expect(kinds(e4Renewal)['C-07-window']).toBe('time');

  // Naturalisation: the fee note is a budget once the receipt is ready, the
  // oath follows the decision, and the wait after a rejection is a time condition.
  const nationality = (feeReceiptReady: boolean) =>
    routeDraft({
      ...nationalityDraft,
      filingDocuments: { formReady: true, feeReceiptReady },
    });
  expect(kinds(nationality(true))).toMatchObject({
    'NAT-10': 'budget',
    'NAT-11': 'time',
    'NAT-12': 'afterApproval',
    'GR-NATIONALITY-TIME': 'time',
  });
  expect(gaps(nationality(true))).not.toContain('NAT-10');
  expect(gaps(nationality(true))).not.toContain('NAT-12');
  // A missing fee receipt, or an open oath on the oath stage, still bars the
  // route, so it stays a requirement and is listed.
  expect(kinds(nationality(false))['NAT-10']).toBe('requirement');
  expect(gaps(nationality(false))).toContain('NAT-10');
  const oath = routeDraft({
    pathways: ['GR-NATIONALITY'],
    route: 'general',
    nationality: { stage: 'oath' },
  });
  expect(kinds(oath)['NAT-12']).toBe('requirement');
  expect(gaps(oath)).toContain('NAT-12');

  // Other fee checks: a budget when the amount is known, a requirement while
  // the engine still needs a birth date to work it out.
  for (const [draft, id] of [
    [e4Draft, 'WK-09'],
    [greekFamilyDraft, 'GF-06'],
    [
      routeDraft({
        pathways: ['GR-TEN-YEAR'],
        tenYear: { stage: 'initial', basis: 'residence' },
      }),
      'TY-06',
    ],
    [sponsorDraft, 'FT-06'],
    [
      routeDraft({
        pathways: ['GR-GOLDEN-VISA'],
        goldenVisa: {
          stage: 'initial',
          family: [{ kind: 'spouse', birthDate: '1986-01-01' }],
        },
      }),
      'GV-07',
    ],
  ] as const) {
    expect(kinds(draft)[id], id).toBe('budget');
    expect(gaps(draft), id).not.toContain(id);
  }
  const unknownFee = routeDraft({
    pathways: ['GR-GOLDEN-VISA'],
    goldenVisa: { stage: 'initial', family: [{ kind: 'spouse' }] },
  });
  expect(kinds(unknownFee)['GV-07']).toBe('requirement');
  expect(gaps(unknownFee)).toContain('GV-07');

  const html = render(
    <ResultView
      country={gr}
      result={gr.run(lateRenewal, 'zh-CN')}
      draft={lateRenewal}
    />,
  );
  for (const kind of ['alternative', 'time', 'requirement'] as const)
    expect(html).toContain(`· ${t(`country.check.${kind}`)}`);
});

test('task 159 investor answers read back, reject unknown values and leave old links open', () => {
  const old = routeDraft({
    simulationDate: '2026-11-23',
    pathways: ['GR-GOLDEN-VISA'],
    goldenVisa: { stage: 'initial', regime: 'current' },
  });
  const decoded = decodeDraft(gr, encodeDraft(gr, old));
  expect(decoded).toEqual(old);
  expect(checkOf(decoded!, 'GV-11')?.status).toBe('UNKNOWN');
  expect(checkOf(decoded!, 'GV-12')?.status).toBe('UNKNOWN');

  const newAnswers = {
    investorNationality: 'russian-belarusian-dual',
    protectionStatus: 'foreign-protection',
  } as const;
  const answered: GreeceDraft = {
    ...old,
    goldenVisa: { ...old.goldenVisa, ...newAnswers },
  };
  expect(decodeDraft(gr, encodeDraft(gr, answered))).toEqual(answered);
  expect(checkOf(answered, 'GV-11')).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-537'],
  });
  expect(checkOf(answered, 'GV-12')?.status).toBe('MET');
  for (const name of Object.keys(newAnswers))
    expect(
      decodeGreeceDraft({
        ...answered,
        goldenVisa: { ...answered.goldenVisa, [name]: 'unrecognised-answer' },
      }),
    ).toBeUndefined();

  const renewal: GreeceDraft = {
    ...answered,
    goldenVisa: { ...answered.goldenVisa, stage: 'renewal' },
  };
  const renderedFields = (draft: GreeceDraft) =>
    render(
      GreeceSimulatePage().props.children({
        draft: { ...draft, step: 5 },
        errors: {},
        update: () => {},
      }),
    );
  for (const name of Object.keys(newAnswers)) {
    expect(renderedFields(answered)).toContain(`id="gr-goldenVisa-${name}"`);
    expect(renderedFields(renewal)).not.toContain(`id="gr-goldenVisa-${name}"`);
    expect(greeceRequest(renewal).goldenVisa).not.toHaveProperty(name);
    expect(
      decodeDraft(gr, encodeDraft(gr, renewal))?.goldenVisa,
    ).not.toHaveProperty(name);
  }
});

test.each([
  ['2022-02-27', undefined, 'third-country', false, false],
  ['2022-02-28', undefined, 'third-country', true, false],
  ['2024-03-30', undefined, 'third-country', true, false],
  ['2024-03-31', undefined, 'third-country', true, true],
  ['2025-01-01', '2022-02-27', 'third-country', false, false],
  ['2025-01-01', '2024-03-30', 'third-country', true, false],
  ['2026-11-23', undefined, 'stateless', true, true],
  ['2026-11-23', undefined, undefined, true, true],
  ['2026-11-23', undefined, 'eu', false, false],
  ['2026-11-23', undefined, 'eea-swiss', false, false],
  ['2026-11-23', undefined, 'greek', false, false],
] as const)(
  'review159-2 scopes investor questions on %s with filing date %s and applicant %s',
  (
    simulationDate,
    overseasFilingDate,
    citizenship,
    nationality,
    protection,
  ) => {
    const draft = routeDraft({
      simulationDate,
      citizenship,
      pathways: ['GR-GOLDEN-VISA'],
      goldenVisa: {
        stage: 'initial',
        investorNationality: 'russian',
        protectionStatus: 'greece-protection',
        overseasFilingDate,
      },
    });
    const fragment = encodeDraft(gr, draft);
    const envelope = JSON.parse(
      new TextDecoder().decode(
        Uint8Array.from(
          atob(fragment.replaceAll('-', '+').replaceAll('_', '/')),
          (byte) => byte.charCodeAt(0),
        ),
      ),
    );
    const html = render(
      GreeceSimulatePage().props.children({
        draft: { ...draft, step: 5 },
        errors: {},
        update: () => {},
      }),
    );
    const direct = evaluateGreeceFull({
      ...greeceRequest(draft),
      goldenVisa: draft.goldenVisa,
      locale: 'en',
    }).columns[0].pathways[0];
    if (
      citizenship === 'eu' ||
      citizenship === 'eea-swiss' ||
      citizenship === 'greek'
    ) {
      expect(direct.status).toBe('NOT_APPLICABLE');
      expect(direct.checks.map(({ id }) => id)).toEqual(['GR-APPLICANT']);
    }
    for (const [field, check, applies] of [
      ['investorNationality', 'GV-11', nationality],
      ['protectionStatus', 'GV-12', protection],
    ] as const) {
      expect(Object.hasOwn(envelope.draft.goldenVisa, field)).toBe(applies);
      expect(Object.hasOwn(greeceRequest(draft).goldenVisa!, field)).toBe(
        applies,
      );
      expect(html.includes(`id="gr-goldenVisa-${field}"`)).toBe(applies);
      expect(checkOf(draft, check) !== undefined).toBe(applies);
      expect(direct.checks.some(({ id }) => id === check)).toBe(applies);
    }
  },
);

const rawGreekShare = (draft: unknown) =>
  btoa(JSON.stringify({ country: 'gr', v: 1, draft }))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

const investorFieldContext = { simulationDate: '2026-11-23' };
const investorFields = Object.values(goldenVisaSections()).flat();
const investorQuestions = [
  'investorNationality',
  'protectionStatus',
  'originalPropertyCount',
  'preliminaryContractByCutoff',
] as const;
const investorFamilyField = investorFields.find(
  (field) => field.type === 'list',
)!;

function sampleInvestorAnswers(fields: GreeceField[]): Record<string, unknown> {
  return Object.fromEntries(
    fields.map((field) => [
      field.name,
      field.type === 'list'
        ? [sampleInvestorAnswers(field.fields)]
        : field.type === 'choice'
          ? field.options[0]
          : field.type === 'date'
            ? '2024-09-01'
            : field.type === 'boolean'
              ? true
              : 1,
    ]),
  );
}

type Investor = NonNullable<GreeceDraft['goldenVisa']>;
const investorCases: {
  name: string;
  context: Partial<GreeceDraft>;
  answers: Investor;
}[] = (
  ['third-country', 'stateless', undefined, 'eu', 'eea-swiss', 'greek'] as const
).flatMap((citizenship) =>
  GR_PATHWAYS.flatMap((pathway) =>
    ([undefined, 'initial', 'renewal'] as const).map((stage) => ({
      name: `${citizenship} × ${pathway} × ${stage}`,
      context: { citizenship, pathways: [pathway] },
      answers: {
        stage,
        regime: 'transition',
        legacyZone: 'legacy-high',
        replacementProperty: true,
      } satisfies Investor,
    })),
  ),
);
const investorBranches: [string, Investor, Partial<GreeceDraft>?][] = [
  [
    'current purchase before the transaction type is answered',
    {
      stage: 'initial',
      regime: 'current',
      acquisition: undefined,
      title: undefined,
    },
  ],
  [
    'current factory conversion',
    {
      stage: 'initial',
      regime: 'current',
      kind: 'factory-conversion',
      zone: 'other-island',
      qualifyingValueEur: greeceFull2026_11.values.gvInvestment.value.otherEur,
      overseasFilingDate: undefined,
    },
  ],
  [
    'current construction',
    {
      stage: 'initial',
      regime: 'current',
      kind: 'construction',
      use: 'business-office',
    },
  ],
  [
    'current inheritance',
    { stage: 'initial', regime: 'current', acquisition: 'inheritance' },
    { entry: 'permit' },
  ],
  [
    'current tourist lease',
    { stage: 'initial', regime: 'current', title: 'qualifying-tourist-lease' },
  ],
  [
    'current company timeshare',
    {
      stage: 'initial',
      regime: 'current',
      title: 'qualifying-company-timeshare',
    },
  ],
  [
    'current renewal',
    { stage: 'renewal', regime: 'current', originalGrantTier: 'listed' },
  ],
  [
    'current purchase with no family answer',
    { stage: 'initial', regime: 'current', family: undefined },
  ],
  [
    'transition in another zone',
    {
      stage: 'initial',
      regime: 'transition',
      legacyZone: 'legacy-other',
      use: 'sublet-terms-unknown',
    },
  ],
  [
    'transition fully paid and closed by the cutoff',
    {
      stage: 'initial',
      regime: 'transition',
      legacyZone: 'legacy-other',
      replacementProperty: false,
      closingDate: '2024-08-30',
      use: 'long-tourist-sublet-with-services',
    },
  ],
  [
    'earlier completed first grant',
    {
      stage: 'initial',
      regime: 'earlier-completed',
      overseasFilingDate: undefined,
    },
  ],
  [
    'earlier completed first grant before the reform',
    {
      stage: 'initial',
      regime: 'earlier-completed',
      overseasFilingDate: '2024-08-30',
    },
  ],
  [
    'earlier completed renewal',
    { stage: 'renewal', regime: 'earlier-completed' },
  ],
  [
    'first grant before the Code',
    {
      stage: 'initial',
      regime: 'transition',
      overseasFilingDate: '2024-01-01',
    },
    { simulationDate: '2024-02-01' },
  ],
  [
    'first grant between the Code and reform',
    { stage: 'initial', regime: 'transition', overseasFilingDate: undefined },
    { simulationDate: '2024-05-01' },
  ],
  [
    'renewal before the current decision',
    { stage: 'renewal', regime: 'current' },
    { simulationDate: '2025-01-01' },
  ],
];
investorCases.push(
  ...investorBranches.map(([name, answers, context]) => ({
    name,
    context: {
      citizenship: 'third-country' as const,
      pathways: ['GR-GOLDEN-VISA' as const],
      ...context,
    },
    answers,
  })),
);

test.each(investorCases)(
  'review159-6 matches new investor questions to engine reads for $name',
  ({ context, answers }) => {
    const draft = routeDraft({
      ...investorFieldContext,
      entry: 'outside',
      ...context,
      goldenVisa: {
        ...sampleInvestorAnswers(investorFields),
        family: [
          {
            ...sampleInvestorAnswers(investorFamilyField.fields),
            kind: 'spouse',
          },
          {
            ...sampleInvestorAnswers(investorFamilyField.fields),
            kind: 'child',
            birthDate: '2012-01-01',
          },
        ],
        ...answers,
      },
    });
    const html = render(
      GreeceSimulatePage().props.children({
        draft: { ...draft, step: 5 },
        errors: {},
        update: () => {},
      }),
    );
    const encoded = encodeDraft(gr, draft);
    const shared = JSON.parse(
      atob(encoded.replaceAll('-', '+').replaceAll('_', '/')),
    ).draft;
    const decoded = linkedResultDraft(gr, '#s=' + encoded)?.draft;
    expect(decoded?.completed).toBe(true);
    const request = greeceRequest(draft);
    const reads = new Set<string>();
    const observed = { ...draft.goldenVisa };
    for (const field of investorQuestions) {
      Object.defineProperty(observed, field, {
        get() {
          reads.add(field);
          return draft.goldenVisa?.[field];
        },
      });
    }
    evaluateGreeceFull({ ...draft, goldenVisa: observed });

    for (const field of investorQuestions) {
      const path = 'goldenVisa.' + field;
      const value = draft.goldenVisa?.[field];
      const oldPreliminaryQuestion =
        field === 'preliminaryContractByCutoff' &&
        draft.pathways.includes('GR-GOLDEN-VISA') &&
        draft.goldenVisa?.regime === 'earlier-completed' &&
        draft.goldenVisa.stage !== 'renewal';
      const visible = reads.has(field) || oldPreliminaryQuestion;
      expect(html.includes(`id="gr-goldenVisa-${field}"`), path).toBe(visible);
      for (const result of [request, shared, decoded]) {
        if (!visible || value === undefined)
          expect(result ?? {}, path).not.toHaveProperty(path);
        else expect(result, path).toHaveProperty(path, value);
      }
    }
  },
);

test.each(review159Inputs.cases)(
  'baseline gr / investor questionnaire fields / $name',
  ({ draft: saved }) => {
    const draft = saved as GreeceDraft;
    const ids = (step: number) => {
      const html = render(
        GreeceSimulatePage().props.children({
          draft: { ...draft, step },
          errors: {},
          update: () => {},
        }),
        'en',
      );
      return [
        ...html.matchAll(
          / id="(gr-(?:goldenVisa-[^"]+|overseasInvestorMandate))"/g,
        ),
      ]
        .map((match) => match[1])
        .filter((id) => !/-(hint|error)$/.test(id))
        .sort();
    };
    expectBaseline({
      common: ids(2),
      investor: greeceSteps(draft).some(({ step }) => step === 5) ? ids(5) : [],
    });
  },
);

const transitionPolicy = greeceFull2026_11.values;
test.each([
  ['different regime', { regime: 'current' }, {}],
  ['other zone', { legacyZone: 'legacy-other' }, {}],
  ['zone unanswered', { legacyZone: undefined }, {}],
  ['same property', { replacementProperty: false }, {}],
  ['replacement unanswered', { replacementProperty: undefined }, {}],
  ['before the reform', {}, { simulationDate: '2024-04-04' }],
] satisfies [
  string,
  NonNullable<GreeceDraft['goldenVisa']>,
  Partial<GreeceDraft>,
][])(
  'review159-4 keeps original property count inactive for %s',
  (_, overrides, context) => {
    const draft = routeDraft({
      step: 5,
      pathways: ['GR-GOLDEN-VISA'],
      goldenVisa: {
        stage: 'initial',
        regime: 'transition',
        legacyZone: 'legacy-high',
        replacementProperty: true,
        originalPropertyCount: 0,
        ...overrides,
      },
      ...context,
    });
    const html = render(
      GreeceSimulatePage().props.children({
        draft,
        errors: {},
        update: () => {},
      }),
    );
    expect(html).not.toContain('id="gr-goldenVisa-originalPropertyCount"');
    expect(greeceRequest(draft).goldenVisa).not.toHaveProperty(
      'originalPropertyCount',
    );
    const decoded = linkedResultDraft(
      gr,
      '#s=' + encodeDraft(gr, draft),
    )?.draft;
    expect(decoded?.completed).toBe(true);
    expect(decoded?.goldenVisa).not.toHaveProperty('originalPropertyCount');

    const read = vi.fn(() => 0);
    evaluateGreeceFull({
      ...draft,
      goldenVisa: {
        ...draft.goldenVisa,
        get originalPropertyCount() {
          return read();
        },
      },
    });
    expect(read).not.toHaveBeenCalled();
  },
);

test('review159-6 uses lock-in and replacement answers first read on a candidate renewal date', () => {
  const base = review159Inputs.cases.find(
    ({ name }) => name === 'review159-6-crossing-ownership-renewal',
  )!.draft as GreeceDraft;
  const draft: GreeceDraft = {
    ...base,
    simulationDate: '2024-04-04',
    currentCardExpiresOn: '2025-05-01',
    goldenVisa: {
      ...base.goldenVisa,
      regime: 'transition',
      legacyZone: 'legacy-high',
      depositDate: transitionPolicy.gvLegacyDepositBy.value,
      depositPercent: transitionPolicy.gvLegacyDepositPercent.value,
      preliminaryContractByCutoff: true,
      closingDate: '2025-02-28',
      qualifyingValueEur:
        transitionPolicy.gvTransitionalValues.value.legacyHigh,
      propertyCount: transitionPolicy.gvTransitionHighPropertyLimit.value,
      replacementProperty: true,
      originalPropertyCount: 1,
    },
  };
  const html = render(
    GreeceSimulatePage().props.children({
      draft,
      errors: {},
      update: () => {},
    }),
  );
  expect(html).toContain('id="gr-goldenVisa-preliminaryContractByCutoff"');
  expect(html).toContain('id="gr-goldenVisa-originalPropertyCount"');
  const shared = linkedResultDraft(gr, '#s=' + encodeDraft(gr, draft))!.draft!;
  for (const input of [draft, shared]) {
    expect(greeceRequest(input).goldenVisa).toMatchObject({
      preliminaryContractByCutoff: true,
      originalPropertyCount: 1,
    });
    expect(gr.run(input, 'en').columns[0].pathways[0]).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2025-03-01',
      checks: expect.arrayContaining([
        expect.objectContaining({ id: 'GV-10', status: 'MET' }),
      ]),
    });
  }
  const withoutCount = {
    ...draft,
    goldenVisa: { ...draft.goldenVisa, originalPropertyCount: undefined },
  };
  expect(checkOf(withoutCount, 'GV-10')?.status).toBe('UNKNOWN');
});

test('review159-6 reopens a saved malformed investor family at the investor step', () => {
  const draft = routeDraft({
    step: 5,
    pathways: ['GR-GOLDEN-VISA'],
    goldenVisa: { stage: 'renewal', regime: 'legacy-card' },
  });
  const malformed = {
    ...draft,
    goldenVisa: { ...draft.goldenVisa, family: {} },
  };
  const correction = { ...malformed, completed: false, step: 5 };
  expect(readStoredDraft(gr, malformed)).toEqual(correction);
  expect(decodeDraft(gr, rawGreekShare(malformed), 'show-correction')).toEqual(
    correction,
  );
});

test.each([
  'investorNationality',
  'protectionStatus',
  'regime',
  'registeredTransferEvidence',
])('review159-3 rejects invalid %s in draft and share readback', (field) => {
  const draft = routeDraft({
    simulationDate: '2026-11-23',
    pathways: ['GR-GOLDEN-VISA'],
    goldenVisa: { stage: 'initial', regime: 'current' },
  });
  for (const value of ['', 'bad-value']) {
    const malformed = {
      ...draft,
      goldenVisa: { ...draft.goldenVisa, [field]: value },
    };
    const encoded = rawGreekShare(malformed);
    expect(decodeDraft(gr, encoded)).toBeUndefined();
    expect(decodeDraft(gr, encoded, 'show-correction')).toMatchObject({
      completed: false,
      step: 5,
    });
    expect(readStoredDraft(gr, malformed)).toMatchObject({
      completed: false,
      step: 5,
    });
    const unfinished = { ...malformed, completed: false, step: 0 };
    expect(decodeDraft(gr, rawGreekShare(unfinished))).toBeUndefined();
    expect(readStoredDraft(gr, unfinished)).toBeUndefined();
  }
});

test('review159-3 rejects invalid enums from hidden fields and enum arrays', () => {
  const draft = routeDraft({
    citizenship: 'eu',
    pathways: ['GR-GOLDEN-VISA'],
    goldenVisa: { stage: 'initial', regime: 'current' },
  });
  for (const value of ['', 'bad-value'])
    for (const malformed of [
      {
        ...draft,
        goldenVisa: { ...draft.goldenVisa, investorNationality: value },
      },
      {
        ...draft,
        goldenVisa: {
          ...draft.goldenVisa,
          stage: 'renewal',
          protectionStatus: value,
        },
      },
      { ...draft, deferredInitialEvidence: [value] },
      { ...draft, pathways: ['GR-GOLDEN-VISA', value] },
    ]) {
      expect(decodeDraft(gr, rawGreekShare(malformed))).toBeUndefined();
      const unfinished = { ...malformed, completed: false, step: 0 };
      expect(decodeDraft(gr, rawGreekShare(unfinished))).toBeUndefined();
      expect(readStoredDraft(gr, unfinished)).toBeUndefined();
    }
});

test('review159-1 offers separate nationalities and reads the previous combined answer', () => {
  const draft = routeDraft({
    simulationDate: '2022-03-31',
    pathways: ['GR-GOLDEN-VISA'],
    goldenVisa: { stage: 'initial', investorNationality: 'russian-belarusian' },
  });
  expect(decodeDraft(gr, encodeDraft(gr, draft))).toEqual(draft);
  expect(checkOf(draft, 'GV-11')).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-538'],
  });
  const blank = {
    ...draft,
    goldenVisa: { ...draft.goldenVisa, investorNationality: undefined },
  };
  const html = render(
    GreeceSimulatePage().props.children({
      draft: { ...blank, step: 5 },
      errors: {},
      update: () => {},
    }),
  );
  expect(html).toContain('value="russian"');
  expect(html).toContain('value="belarusian"');
  expect(html).not.toContain('value="russian-belarusian"');
});

test('review159-1 shows and shares the lock-in and original property count for a high-zone replacement', () => {
  const draft = routeDraft({
    pathways: ['GR-GOLDEN-VISA'],
    goldenVisa: {
      stage: 'initial',
      regime: 'transition',
      legacyZone: 'legacy-high',
      replacementProperty: true,
      preliminaryContractByCutoff: true,
      originalPropertyCount: 1,
      propertyCount: 1,
    },
  });
  const html = render(
    GreeceSimulatePage().props.children({
      draft: { ...draft, step: 5 },
      errors: {},
      update: () => {},
    }),
  );
  expect(html).toContain('id="gr-goldenVisa-originalPropertyCount"');
  expect(html).toContain('过渡投资以 2024-08-31 为截止日');
  expect(html).toContain('原先锁定的房产交易未在原交割期限内完成');
  expect(decodeDraft(gr, encodeDraft(gr, draft))?.goldenVisa).toMatchObject({
    preliminaryContractByCutoff: true,
    originalPropertyCount: 1,
    propertyCount: 1,
  });
  const other = {
    ...draft,
    goldenVisa: { ...draft.goldenVisa, legacyZone: 'legacy-other' as const },
  };
  expect(
    decodeDraft(gr, encodeDraft(gr, other))?.goldenVisa,
  ).not.toHaveProperty('originalPropertyCount');
});

test.each(['zh-CN', 'en'] as const)(
  'review159-2 explains expressly worldwide insurance cover in %s',
  (locale) => {
    const html = render(
      GreeceSimulatePage().props.children({
        draft: routeDraft({
          step: 2,
          pathways: ['GR-GOLDEN-VISA'],
          insurance: { kind: 'private', issuer: 'foreign' },
        }),
        errors: {},
        update: () => {},
      }),
      locale,
    );
    expect(html).toContain(
      locale === 'en'
        ? 'expressly provides worldwide cover'
        : '保单明示全球保障',
    );
  },
);

test('task 159 compares the suspension across filing dates and links its policy sources', () => {
  const before = routeDraft({
    simulationDate: '2022-03-31',
    citizenship: 'third-country',
    pathways: ['GR-GOLDEN-VISA'],
    goldenVisa: {
      stage: 'initial',
      regime: 'current',
      investorNationality: 'belarusian',
    },
  });
  const after = gr.whatif.apply(before, {
    ...gr.whatif.initial(before),
    simulationDate: '2022-04-01',
  });
  expect(gr.whatif.focusForRule('GV-11', 'GR-GOLDEN-VISA')).toBe('date');
  expect(checkOf(before, 'GV-11')).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-538'],
  });
  expect(checkOf(after, 'GV-11')?.status).toBe('NOT_MET');
  const assessed = (draft: GreeceDraft) =>
    gr.run(draft, 'en').columns[0].pathways[0];
  expect(assessed(before)).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-300', 'PD-538'],
  });
  expect(assessed(after).status).toBe('NOT_MET');
  const rules = gr.policy.rules[gr.policy.displayedRuleSets[0].id];
  expect(rules.find(({ id }) => id === 'GV-11')).toMatchObject({
    pendingDetails: ['PD-537', 'PD-538'],
    sources: expect.arrayContaining([
      expect.objectContaining({ srcId: 'SRC-665' }),
      expect.objectContaining({ srcId: 'SRC-670' }),
    ]),
  });
  expect(rules.find(({ id }) => id === 'GV-12')?.sources).toContainEqual(
    expect.objectContaining({ srcId: 'SRC-667' }),
  );
});

test('investor regime: old drafts keep their meaning and an earlier-threshold first filing reads back', () => {
  type Regime = NonNullable<GreeceDraft['goldenVisa']>['regime'];
  const investor = (regime: Regime) =>
    routeDraft({
      pathways: ['GR-GOLDEN-VISA'],
      goldenVisa: {
        stage: 'initial',
        regime,
        qualifyingValueEur: 250000,
        closingDate: '2017-06-01',
        propertyCount: 1,
        title: 'sole',
      },
    });
  for (const regime of ['current', 'legacy-card', 'transition'] as const)
    expect(decodeGreeceDraft(investor(regime))).toEqual(investor(regime));
  const earlier = investor('earlier-completed');
  expect(decodeGreeceDraft(earlier)).toEqual(earlier);
  expect(decodeDraft(gr, encodeDraft(gr, earlier))).toEqual(earlier);
  expect(decodeGreeceDraft(investor('earlier' as Regime))).toBeUndefined();
  expect(checkOf(earlier, 'GV-10')?.status).toBe('MET');
  expect(checkOf(investor('legacy-card'), 'GV-10')?.status).toBe('NOT_MET');
});

test('review143-1: drafts saved before the new investor answers read back with those checks open', () => {
  const golden = (goldenVisa: NonNullable<GreeceDraft['goldenVisa']>) =>
    routeDraft({ pathways: ['GR-GOLDEN-VISA'], goldenVisa });
  // Old drafts read back even if they lack a property count for a transition.
  const transition = golden({
    stage: 'initial',
    regime: 'transition',
    originalConditionsStillMet: true,
    legacyZone: 'legacy-high',
    qualifyingValueEur: 500000,
    depositPercent: 10,
    depositDate: '2024-08-31',
    closingDate: '2025-02-28',
    replacementProperty: false,
  });
  expect(decodeGreeceDraft(transition)).toEqual(transition);
  expect(checkOf(transition, 'GV-10')?.status).toBe('UNKNOWN');
  expect(
    checkOf(
      golden({
        stage: 'renewal',
        regime: 'legacy-card',
        originalConditionsStillMet: true,
      }),
      'GV-10',
    )?.status,
  ).toBe('MET');
  expect(
    checkOf(golden({ stage: 'initial', regime: 'legacy-card' }), 'GV-10')
      ?.status,
  ).toBe('NOT_MET');
  expect(
    checkOf(golden({ stage: 'initial', regime: 'current' }), 'GV-10')?.status,
  ).toBe('MET');
  // An earlier-threshold draft without the new answers leaves those checks open.
  const row2 = golden({
    stage: 'initial',
    regime: 'earlier-completed',
    legacyZone: 'legacy-high',
    qualifyingValueEur: 250000,
    closingDate: '2024-04-30',
    depositPercent: 10,
    depositDate: '2023-07-31',
    propertyCount: 1,
    title: 'sole',
    notarialEvidence: false,
  });
  expect(decodeDraft(gr, encodeDraft(gr, row2))).toEqual(row2);
  expect(checkOf(row2, 'GV-10')?.status).toBe('UNKNOWN');
  expect(checkOf(row2, 'GV-03')?.status).toBe('UNKNOWN');
  const answered = golden({
    ...row2.goldenVisa,
    preliminaryContractByCutoff: true,
    renewalRightLost: true,
    notaryUnavailableSubstituteReady: true,
  });
  expect(decodeDraft(gr, encodeDraft(gr, answered))).toEqual(answered);
  expect(checkOf(answered, 'GV-10')?.status).toBe('MET');
  // The questionnaire explains the former high-value zones from the parameter list.
  const html = greeceSteps(answered)
    .map(({ step }) =>
      render(
        GreeceSimulatePage().props.children({
          draft: { ...answered, step },
          errors: {},
          update: () => {},
        }),
      ),
    )
    .join('');
  expect(html).toContain('id="gr-goldenVisa-preliminaryContractByCutoff"');
  expect(html).toContain('id="gr-goldenVisa-renewalRightLost"');
  expect(html).toContain('Δήμος Βάρης - Βούλας - Βουλιαγμένης');
  expect(html).not.toContain('{legacyHighZones}');
});

test('review143-2: the earlier-threshold questions appear, run and share only for that filing', () => {
  const answers = {
    preliminaryContractByCutoff: true,
    renewalRightLost: true,
    notaryUnavailableSubstituteReady: true,
  };
  const golden = (goldenVisa: NonNullable<GreeceDraft['goldenVisa']>) =>
    routeDraft({ pathways: ['GR-GOLDEN-VISA'], goldenVisa });
  for (const goldenVisa of [
    { stage: 'initial', regime: 'current', ...answers },
    { stage: 'renewal', regime: 'earlier-completed', ...answers },
  ] as const) {
    const draft = golden(goldenVisa);
    const active = activeGreeceAnswers(draft).goldenVisa ?? {};
    for (const name of Object.keys(answers)) {
      expect(active, `${goldenVisa.regime} ${name}`).not.toHaveProperty(name);
      expect(greeceRequest(draft).goldenVisa).not.toHaveProperty(name);
    }
  }
  const earlier = golden({
    stage: 'initial',
    regime: 'earlier-completed',
    ...answers,
  });
  expect(activeGreeceAnswers(earlier).goldenVisa).toMatchObject(answers);
  const html = greeceSteps(earlier)
    .map(({ step }) =>
      render(
        GreeceSimulatePage().props.children({
          draft: { ...earlier, step },
          errors: {},
          update: () => {},
        }),
      ),
    )
    .join('');
  // The cut-off comes from the policy parameter.
  expect(html).toContain('以 2023-07-31 为截止日，核对订金与预合同');
  expect(html).toContain('无法取得公证人证明');
  expect(html).not.toContain('{highDepositBy}');
  const current = greeceSteps(golden({ stage: 'initial', regime: 'current' }))
    .map(({ step }) =>
      render(
        GreeceSimulatePage().props.children({
          draft: {
            ...golden({ stage: 'initial', regime: 'current' }),
            step,
          },
          errors: {},
          update: () => {},
        }),
      ),
    )
    .join('');
  expect(current).not.toContain('id="gr-goldenVisa-renewalRightLost"');
});

test('review143-3: contradictory investor dates and a zero property count are caught', () => {
  const golden = (goldenVisa: NonNullable<GreeceDraft['goldenVisa']>) =>
    routeDraft({
      pathways: ['GR-GOLDEN-VISA'],
      simulationDate: '2024-05-14',
      goldenVisa,
    });
  const step = greeceSteps(golden({ stage: 'initial' })).find(({ step }) =>
    render(
      GreeceSimulatePage().props.children({
        draft: { ...golden({ stage: 'initial' }), step },
        errors: {},
        update: () => {},
      }),
    ).includes('id="gr-goldenVisa-regime"'),
  )!.step;
  const errors = (goldenVisa: NonNullable<GreeceDraft['goldenVisa']>) =>
    gr.validateStep({ ...golden(goldenVisa), step });
  expect(
    errors({ stage: 'initial', overseasFilingDate: '2024-05-15' })[
      'gr-goldenVisa-overseasFilingDate'
    ],
  ).toBe('gr.error.filingAfterSimulation');
  expect(
    errors({ stage: 'initial', overseasFilingDate: '2024-05-14' })[
      'gr-goldenVisa-overseasFilingDate'
    ],
  ).toBeUndefined();
  expect(
    errors({ stage: 'initial', propertyCount: 0 })[
      'gr-goldenVisa-propertyCount'
    ],
  ).toBe('gr.error.propertyCount');
  expect(
    errors({ stage: 'initial', propertyCount: 1 })[
      'gr-goldenVisa-propertyCount'
    ],
  ).toBeUndefined();
  // The renewal-right question quotes the late-renewal period from the parameters.
  const earlier = golden({ stage: 'initial', regime: 'earlier-completed' });
  const html = render(
    GreeceSimulatePage().props.children({
      draft: { ...earlier, step },
      errors: {},
      update: () => {},
    }),
  );
  expect(html).toContain('逾期续期期限（到期后 3 个月）');
  expect(html).not.toContain('{lateRenewalMonths}');
});

test('case-by-case pending details are not presented as details awaiting a government decision', () => {
  const draft = routeDraft({
    pathways: ['GR-GOLDEN-VISA'],
    goldenVisa: { stage: 'initial', family: [{ kind: 'spouse' }] },
  });
  const result = gr.run(draft, 'zh-CN');
  expect(
    result.columns[0].pathways[0].checks.find((c) => c.id === 'GV-03')
      ?.pendingDetails,
  ).toEqual(['PD-307']);
  const html = render(
    <ResultView country={gr} result={result} draft={draft} />,
  );
  expect(html).toContain(t('pilot.pending'));
  expect(html).not.toContain(t('result.pendingDetails'));
  expect(html).not.toContain(t('gap.pending'));
});

test.each(['zh-CN', 'en'] as const)(
  'policy parameters keep calendar years ungrouped and need no relabelling (%s)',
  (locale) => {
    const html = render(<GreecePolicyPage />, locale);
    const row = (name: string) =>
      html.match(new RegExp(`data-parameter="${name}">(.*?)</tr>`))![1];
    const list = locale === 'en' ? ', ' : '、';
    expect(row('workBlueSalary')).toContain(
      `lastPublishedYear 2024${list}lastPublishedEur 31,918.83`,
    );
    expect(row('naturalisationIncome')).toContain(
      [
        'firstYear 2009',
        'reducedFrom 2012',
        'restoredFrom 2019',
        'lastYear 2022',
        'standard 7,500',
      ].join(list),
    );
    // Amounts keep their grouping, including one that looks like a year.
    expect(row('gvFees')).toContain('main 2,000');
    // Every parameter is a single value or one level of named values, so the
    // page shows no bare arrays and Greece needs no displayParameter.
    expect(gr.policy.displayParameter).toBeUndefined();
    for (const [name, { value }] of Object.entries(
      gr.policy.parameters[gr.policy.displayedRuleSets[0].id].values,
    ))
      expect(
        typeof value !== 'object' ||
          (!Array.isArray(value) &&
            Object.values(value).every((entry) => typeof entry !== 'object')),
        name,
      ).toBe(true);
  },
);

test('the result date is the projected filing date, so Greece keeps the default label', () => {
  const draft = longTermDraft();
  const html = render(
    <ResultView country={gr} result={gr.run(draft, 'zh-CN')} draft={draft} />,
  );
  expect(gr.earliestLabel).toBeUndefined();
  expect(html).toContain(`<dt>${t('result.earliest')}</dt>`);
  expect(html).toContain(`${t('result.earliest')}：2027-02-01`);
});

storedReadbackCases(gr, longTermDraft, {
  'the trips list is an object': (draft) => {
    draft.trips = {};
  },
});
