import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { storedReadbackCases } from './readback-cases';
import { usePathname } from 'next/navigation';
import {
  DE_FULL_ROUTES,
  type DeFullRoute,
  type DePermitKind,
} from '@uk-immigration/engine';
import { germanyFull2026_11 } from '@uk-immigration/policy-data';
import GermanyPage from '../app/germany/page';
import GermanyPolicyPage from '../app/germany/policy/page';
import GermanySimulatePage from '../app/germany/simulate/page';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import sitemap from '../app/sitemap';
import { ResultView } from '../components/result-view';
import { SiteShell } from '../components/site-shell';
import { WhatIfView } from '../components/whatif-lab';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import {
  activeGermanyAnswers,
  createGermanyDraft,
  decodeGermanyDraft,
  restoreStoredGermanyDraft,
  storeGermanyAnswers,
  validateGermanyStep,
  type GermanyDraft,
} from '../lib/germany-draft';
import { germanyMachine } from '../lib/germany-machine';
import { germanyModule as de } from '../lib/germany-module';
import { citizenshipSectionsFor } from '../lib/germany-fields';
import { gapRules } from '../lib/gap-summary';
import { readPageResult } from '../lib/page-result';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import { today } from '../lib/dates';
import { draftStorage, readScenarios, saveScenario } from '../lib/storage';
import { ukModule } from '../lib/uk-module';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: vi.fn(),
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

function sampleDraft(): GermanyDraft {
  return {
    ...createGermanyDraft(today()),
    step: 5,
    completed: true,
    simulationDate: '2026-11-23',
    birthDate: '1990-06-20',
    firstEntry: '2022-05-23',
    routes: ['R01', 'R02', 'R07'],
    permits: [{ kind: 'skilled', from: '2022-05-23' }],
    trips: [],
    contributionMonths: 60,
    trainedInGermany: true,
    common: {
      identityEstablished: true,
      nationalityEstablishedOrNotRequired: true,
      capableOrRepresented: true,
      passport: 'valid',
      evidenceAndAttendance: true,
      entry: 'required-visa-and-disclosed',
      security: 'no-known-ground',
      benefits: 'none-or-permitted',
      livelihoodAuthority: 'confirmed',
      household: {
        members: ['single'],
        countableMonthlyIncome: 1243,
        warmRent: 550,
        additionalNeeds: 50,
        uncoveredPremiums: 80,
        sustainable: true,
        scopeAndDeductionsConfirmed: true,
      },
      insurance: ['statutory', 'family'],
      employmentAuthorisedOrNotRequired: true,
      permanentProfessionalPermissionOrNotRequired: true,
      provenGerman: 'B1',
      orientationScore: 15,
      housing: {
        qualityAndOccupancyConfirmed: true,
        localMinimumM2: 46,
        usableM2: 46,
      },
      address: 'registered',
      transition: 'ordinary',
    },
    settlement: { skilledQualification: true, currentSkilledPost: 'qualified' },
    mobility: {
      titles: [
        {
          kind: 'skilled',
          validTo: '2028-05-22',
          noOtherLossEvent: true,
          trips: [],
        },
      ],
    },
    citizenship: {},
    fees: {},
  };
}

// Task 296: the time starts again with the next permit, which no date brings.
const since = '2024-05-23';
const timeOnPermits: [
  DeFullRoute,
  string,
  DePermitKind?,
  Partial<GermanyDraft>?,
][] = [
  ['R01', 'DE-C13'],
  ['R02', 'DE-C15-time'],
  ['R03', 'DE-C19-time'],
  ['R04', 'DE-C22-time'],
  ['R05', 'DE-C25-time'],
  ['R05-fast', 'DE-C26-time'],
  ['R06', 'DE-C28'],
  ['R07', 'DE-C55'],
  ['R08', 'DE-C56-time'],
  ['R09', 'DE-C32-time', 'subsidiary'],
  [
    'R10',
    'DE-C34-time',
    'other',
    { settlement: { continuousBusinessSince: since } },
  ],
  [
    'R11',
    'DE-C36-time',
    'other',
    {
      birthDate: '2009-08-01',
      settlement: { childPermitSince: since, childForeignSchoolDays: 0 },
    },
  ],
  [
    'R12',
    'DE-C38-time',
    'other',
    { settlement: { qualifyingSpousePermitSince: since } },
  ],
  [
    'R14',
    'DE-C41-time',
    'other',
    { settlement: { civilServicePermitSince: since } },
  ],
  ['R15', 'DE-C42-time'],
];

test.each(timeOnPermits)(
  '%s offers another date for its time (%s), unless the last permit was withdrawn',
  (route, ruleId, kind = 'skilled', answers = {}) => {
    const to = '2028-05-22';
    const holding = (
      noOtherLossEvent: boolean,
      ...later: string[]
    ): GermanyDraft => ({
      ...sampleDraft(),
      ...answers,
      routes: [route],
      trainedInGermany: false,
      permits: [
        { kind, from: since, to },
        ...later.map((from) => ({ kind, from })),
      ],
      mobility: {
        titles: [
          { kind, from: since, validTo: to, noOtherLossEvent, trips: [] },
        ],
      },
    });
    const pathway = (draft: GermanyDraft) =>
      de.run(draft, 'zh-CN').columns[0].pathways[0];
    const offered = (draft: GermanyDraft) => {
      const { title } = gapRules(pathway(draft)).find(
        ({ id }) => id === ruleId,
      )!;
      return renderToStaticMarkup(
        <ResultView
          country={de}
          result={de.run(draft, 'zh-CN')}
          draft={draft}
        />,
      ).includes(`aria-label="${t('gap.try')}：${title}"`);
    };
    expect(offered(holding(true))).toBe(true);
    const withdrawn = holding(false);
    expect(offered(withdrawn)).toBe(false);
    const { apply, initial } = de.whatif;
    expect(
      pathway(
        apply(withdrawn, {
          ...initial(withdrawn),
          simulationDate: '2040-05-23',
        }),
      ).status,
    ).toBe('NOT_MET');
    // The time runs again from a permit since then, or one still to start.
    expect(offered(holding(false, '2026-05-23'))).toBe(true);
    expect(offered(holding(false, '2027-01-10'))).toBe(true);
  },
);

test('no trips link beside the permit still held once the last one was withdrawn', () => {
  const to = '2028-05-22';
  const holding = (noOtherLossEvent: boolean): GermanyDraft => ({
    ...sampleDraft(),
    permits: [{ kind: 'skilled', from: since, to }],
    mobility: {
      titles: [
        {
          kind: 'skilled',
          from: since,
          validTo: to,
          noOtherLossEvent,
          trips: [],
        },
      ],
    },
  });
  const focus = (id: string, draft?: GermanyDraft) =>
    de.whatif.focusForRule(id, 'DE-R01', draft);
  // Assuming no trips leaves the result as it is (AufenthG § 51 Abs. 1
  // Nr. 2–5a, SRC-100).
  for (const id of ['DE-C63-current', 'DE-C64-settlement']) {
    expect(focus(id, holding(false))).toBeUndefined();
    expect(focus(id, holding(true))).toBe('trips');
    expect(focus(id)).toBe('trips');
  }
  expect(focus('DE-C63-time', holding(false))).toBe('trips');
  expect(focus('DE-C64-eu-long-term', holding(false))).toBe('trips');
});

test('a future permit only restores the date link after a withdrawal', () => {
  const from = '2022-01-01';
  const to = '2026-12-31';
  const next = '2027-03-01';
  const draft: GermanyDraft = {
    ...sampleDraft(),
    simulationDate: '2026-12-30',
    permits: [
      { kind: 'skilled', from, to },
      { kind: 'skilled', from: next },
    ],
    mobility: {
      titles: [
        {
          kind: 'skilled',
          from,
          validTo: to,
          noOtherLossEvent: false,
          trips: [],
        },
      ],
    },
  };
  const focus = (id: string, at = draft) =>
    de.whatif.focusForRule(id, 'DE-R01', at);
  for (const id of ['DE-C63-current', 'DE-C64-settlement']) {
    expect(focus(id)).toBeUndefined();
    expect(focus(id, { ...draft, simulationDate: next })).toBe('trips');
  }
  expect(focus('DE-C13')).toBe('date');
});

test('no other condition that offers another date counts time on a permit', () => {
  const { columns } = de.run(
    { ...sampleDraft(), routes: [...DE_FULL_ROUTES] },
    'zh-CN',
  );
  const dated = columns[0].pathways.flatMap(({ id: path, checks }) =>
    checks
      .map(({ id }) => id)
      .filter((id) => de.whatif.focusForRule(id, path) === 'date'),
  );
  expect([...new Set(dated)].sort()).toEqual(
    [
      ...timeOnPermits.map(([, id]) => id),
      // Residence under the free movement law, the day of filing, and a bar
      // that ends years after the decision it follows.
      'DE-C44',
      'DE-C46-application',
      'DE-C53-bar',
    ].sort(),
  );
});

test.each(['zh-CN', 'en'] as const)(
  'Germany home links to the questionnaire and policy sources in %s',
  (locale) => {
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <GermanyPage />
      </LocaleContext>,
    );
    expect(html).toContain('href="/germany/simulate"');
    expect(html).toContain('href="/germany/policy"');
    expect(html).toContain(locale === 'en' ? 'Germany' : '德国');
  },
);

test('all five Germany pages are exported in the offline and sitemap lists', async () => {
  const offline = await offlinePages().json();
  const paths = sitemap().map(({ url }) => new URL(url).pathname);
  for (const path of [
    '/germany',
    '/germany/simulate',
    '/germany/result',
    '/germany/whatif',
    '/germany/policy',
  ]) {
    expect(offline).toContain(path);
    expect(paths).toContain(path);
  }
});

test('versioned Germany drafts round-trip, preserve pending null booleans, and migrate legacy time-only drafts', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });

  const draft = sampleDraft();
  draft.common = {
    ...draft.common,
    identityEstablished: true,
    capableOrRepresented: undefined,
  };

  draftStorage(de, draft);
  saveScenario(de, '德国永居方案', draft);
  const encoded = encodeDraft(de, draft);

  const rawSaved = JSON.parse(storage.get('de-immigration-draft-v1')!);
  expect(rawSaved.common.identityEstablished).toBe(true);
  expect(rawSaved.common.capableOrRepresented).toBeNull();

  expect(draftStorage(de).draft).toEqual(draft);
  expect(readScenarios(de).scenarios[0].draft).toEqual(draft);
  expect(decodeDraft(de, encoded)).toEqual(draft);
  expect(decodeDraft(ukModule, encoded)).toBeUndefined();
  expect(
    decodeDraft(de, encodeDraft(ukModule, ukModule.createDraft())),
  ).toBeUndefined();

  for (const bad of [
    null,
    { ...draft, version: 2 },
    { ...draft, step: 99 },
    { ...draft, routes: ['INVALID'] },
    { ...draft, permits: 'not-an-array' },
  ]) {
    expect(decodeGermanyDraft(bad)).toBeUndefined();
  }

  // Legacy time-only DeForm / DeRequest migration
  const migrated = decodeGermanyDraft({
    simulationDate: '2026-11-23',
    firstEntry: '2023-01-10',
    settlementRoute: 'blue-card',
    naturalisationRoute: 'general',
    permits: [{ kind: 'blue-card', from: '2023-01-10' }],
    trips: [{ departed: '2024-05-01', returned: '2024-05-15' }],
    contributionMonths: '34',
    blueCardEmploymentMonths: 28,
    germanB1: true,
  });
  expect(migrated).toBeDefined();
  expect(migrated?.completed).toBe(true);
  expect(migrated?.routes).toEqual(['R00', 'R03', 'R06', 'R07']);
  expect(migrated?.contributionMonths).toBe(34);
  expect(migrated?.blueCardEmploymentMonths).toBe(28);
  expect(migrated?.common?.provenGerman).toBe('B1');
});

test('step validation enforces route selection, first entry, § 20 / § 20a permit expiry dates, date order, and score ranges', () => {
  const fresh = createGermanyDraft(today());
  expect(validateGermanyStep(fresh)).toEqual({
    'de-routes': 'de.form.routeError',
  });

  // Fee-only R18 does not require firstEntry on step 0
  expect(
    validateGermanyStep({
      ...fresh,
      routes: ['R18'],
    }),
  ).toEqual({});

  // Timeline route requires firstEntry
  expect(
    validateGermanyStep({
      ...fresh,
      routes: ['R01'],
    }),
  ).toHaveProperty('de-firstEntry', 'de.form.required');

  const withEntry: GermanyDraft = {
    ...fresh,
    simulationDate: '2026-11-23',
    firstEntry: '2022-05-23',
    routes: ['R01', 'R03', 'R07'],
  };
  expect(validateGermanyStep(withEntry)).toEqual({});

  // Step 1: permit expiry required for job-seeking / opportunity-card / follow-up-card and date order
  expect(
    validateGermanyStep({
      ...withEntry,
      step: 1,
      permits: [{ kind: 'job-seeking', from: '2025-01-01' }],
    }),
  ).toHaveProperty('de-permits-0-to', 'de.error.jobSeekingEnd');

  expect(
    validateGermanyStep({
      ...withEntry,
      step: 1,
      permits: [{ kind: 'opportunity-card', from: '2025-01-01' }],
    }),
  ).toHaveProperty('de-permits-0-to', 'de.error.opportunityCardEnd');

  expect(
    validateGermanyStep({
      ...withEntry,
      step: 1,
      permits: [{ kind: 'skilled', from: '2025-06-01', to: '2025-01-01' }],
      trips: [{ departed: '2025-08-10', returned: '2025-08-01' }],
    }),
  ).toMatchObject({
    'de-permits-0-to': 'de.error.order',
    'de-trips-0-returned': 'de.error.order',
  });

  // Step 2: orientationScore range 0..33
  expect(
    validateGermanyStep({
      ...withEntry,
      step: 2,
      common: { orientationScore: 34 },
    }),
  ).toHaveProperty('de-common-orientationScore', 'de.error.score');

  // Step 3: Blue Card payroll month format and order
  expect(
    validateGermanyStep({
      ...withEntry,
      step: 3,
      mobility: {
        blueCard: {
          employment: [{ firstMonth: '2025-13', lastMonth: '2025-06' }],
        },
      },
    }),
  ).toHaveProperty(
    'de-route-R03-blueCard-employment-0-firstMonth',
    'de.form.monthError',
  );

  expect(
    validateGermanyStep({
      ...withEntry,
      step: 3,
      mobility: {
        blueCard: {
          employment: [{ firstMonth: '2025-08', lastMonth: '2025-06' }],
        },
      },
    }),
  ).toHaveProperty(
    'de-route-R03-blueCard-employment-0-lastMonth',
    'de.error.order',
  );

  // Step 4: citizenship naturalisation test score range 0..33
  expect(
    validateGermanyStep({
      ...withEntry,
      step: 4,
      citizenship: {
        knowledge: { kind: 'naturalisation-test', correct: 40 },
      },
    }),
  ).toHaveProperty('de-nat-knowledge-correct', 'de.error.score');

  // restoreStoredGermanyDraft rewinds incomplete drafts to the failing step
  const incompleteCompleted: GermanyDraft = {
    ...fresh,
    step: 2,
    completed: true,
    routes: ['R01'],
  };
  expect(restoreStoredGermanyDraft(incompleteCompleted, true)).toMatchObject({
    completed: false,
    step: 0,
  });
});

test('run produces MET, FUTURE, and UNKNOWN pathways and What-if knobs update status and dates', () => {
  const draft = sampleDraft();
  const baseline = de.run(draft, 'zh-CN');
  const pathways = baseline.columns[0].pathways;

  const r02 = pathways.find((p) => p.id === 'DE-R02');
  const r01 = pathways.find((p) => p.id === 'DE-R01');
  const r07 = pathways.find((p) => p.id === 'DE-R07');

  // DE-R02 (§ 18c Abs. 1 skilled worker settlement, 24 months trained in Germany) is MET
  expect(r02?.status).toBe('MET');
  expect(r02?.earliestDate).toBe('2026-11-23');

  // DE-R01 (§ 9 general settlement) has all non-time conditions MET and reaches 5 years on 2027-05-23 -> FUTURE
  expect(r01?.status).toBe('FUTURE');
  expect(r01?.earliestDate).toBe('2027-05-23');

  // DE-R07 (§ 10 StAG naturalisation) is short of five years' residence and its declarations are unconfirmed -> NOT_MET with pending details
  expect(r07?.status).toBe('NOT_MET');
  expect(r07?.pendingDetails?.length).toBeGreaterThan(0);

  // Leaving the German certificate blank makes DE-R02 UNKNOWN instead of MET
  const noGerman = de
    .run(
      { ...draft, common: { ...draft.common, provenGerman: undefined } },
      'zh-CN',
    )
    .columns[0].pathways.find((p) => p.id === 'DE-R02');
  expect(noGerman?.status).toBe('UNKNOWN');
  expect(noGerman?.earliestDate).toBeUndefined();

  // What-if initial, validate, focusForRule, and apply
  const initialKnobs = de.whatif.initial(draft);
  expect(initialKnobs).toMatchObject({
    simulationDate: '2026-11-23',
    noTrips: false,
    provenGerman: 'B1',
    orientationScore: 15,
    contributionMonths: 60,
    livelihoodConfirmed: true,
  });

  expect(
    de.whatif.validate(draft, { ...initialKnobs, simulationDate: 'bad' }),
  ).toHaveProperty('date', 'de.whatif.invalidDate');
  expect(
    de.whatif.validate(draft, { ...initialKnobs, orientationScore: 35 }),
  ).toHaveProperty('knowledge', 'de.whatif.invalidScore');

  expect(de.whatif.focusForRule('DE-C13', 'DE-R01')).toBe('date');
  expect(de.whatif.focusForRule('DE-C05', 'DE-R01')).toBe('contributions');
  expect(de.whatif.focusForRule('DE-C08', 'DE-R01')).toBe('german');
  expect(de.whatif.focusForRule('DE-C09', 'DE-R01')).toBe('knowledge');
  expect(de.whatif.focusForRule('DE-C19-months', 'DE-R03')).toBe(
    'blueCardMonths',
  );
  expect(de.whatif.focusForRule('DE-C21-pay', 'DE-R03')).toBe('salary');
  expect(de.whatif.focusForRule('DE-C03', 'DE-R01')).toBe('livelihood');
  expect(de.whatif.focusForRule('DE-C63-time', 'DE-R01')).toBe('trips');

  // Advancing simulationDate to 2027-06-01 moves DE-R01 from FUTURE to MET
  const nextKnobs = {
    ...initialKnobs,
    simulationDate: '2027-06-01',
    provenGerman: 'C1' as const,
    noTrips: true,
  };
  const modifiedDraft = de.whatif.apply(draft, nextKnobs);
  const compared = de.run(modifiedDraft, 'zh-CN');
  const comparedR01 = compared.columns[0].pathways.find(
    (p) => p.id === 'DE-R01',
  );
  expect(comparedR01?.status).toBe('MET');
  expect(comparedR01?.earliestDate).toBe('2027-06-01');

  // Render ResultView and WhatIfView
  const resultHtml = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
      <ResultView country={de} result={baseline} draft={draft} />
    </LocaleContext>,
  );
  expect(resultHtml).toContain('2027-05-23');
  expect(resultHtml).toContain('技术人员定居');

  const whatIfHtml = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
      <WhatIfView
        country={{ ...de, whatif: { ...de.whatif, initial: () => nextKnobs } }}
        draft={draft}
      />
    </LocaleContext>,
  );
  expect(whatIfHtml).toContain('id="de-whatif-date"');
  expect(whatIfHtml).toContain(
    '2027-05-23</span><span aria-hidden="true">→</span><span>2027-06-01',
  );
});

test('Germany policy page renders rule set, pathways, and only Germany-cited official sources', () => {
  const allRoutesDraft: GermanyDraft = {
    ...createGermanyDraft(today()),
    simulationDate: '2026-11-23',
    firstEntry: '2021-01-01',
    routes: [
      'R00',
      'R01',
      'R02',
      'R03',
      'R04',
      'R05',
      'R05-fast',
      'R06',
      'R07',
      'R08',
      'R09',
      'R10',
      'R11',
      'R12',
      'R13',
      'R14',
      'R15',
      'R16',
      'R17',
      'R18',
    ],
    permits: [{ kind: 'blue-card', from: '2021-01-01' }],
  };
  const assessed = de.run(allRoutesDraft, 'zh-CN');
  const policySources = new Set(Object.keys(de.policy.sourceUrls));

  for (const pathway of assessed.columns[0].pathways) {
    for (const check of pathway.checks) {
      for (const source of check.sources) {
        expect(policySources.has(source.srcId)).toBe(true);
      }
    }
  }

  expect(policySources.has('SRC-100')).toBe(true);
  expect(policySources.has('SRC-410')).toBe(true);
  expect(policySources.has('SRC-001')).toBe(false);
  expect(policySources.has('SRC-110')).toBe(false);

  const html = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
      <GermanyPolicyPage />
    </LocaleContext>,
  );
  expect(html).toContain('<h1>德国政策依据</h1>');
  expect(html).toContain('de.current-law-2026-11');
  expect(html).toContain('data-source="SRC-100"');
  expect(html).toContain('data-source="SRC-410"');
  expect(html).not.toContain('data-source="SRC-001"');
});

test('Germany questionnaire renders steps and activeGermanyAnswers strips inactive route fields', () => {
  const draft = sampleDraft();
  draft.step = 0;
  const step0Html = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
      {GermanySimulatePage().props.children({
        draft,
        errors: { 'de-routes': 'de.form.routeError' },
        update: () => {},
      })}
    </LocaleContext>,
  );
  expect(step0Html).toContain('id="de-routes"');
  expect(step0Html).toContain('id="de-route-R01"');
  expect(step0Html).toContain('id="de-route-R18"');

  const dirty: GermanyDraft = {
    ...draft,
    routes: ['R03'],
    marriedOn: '2023-01-01',
    citizenship: { sustainableHouseholdSupport: true },
  };
  const cleaned = activeGermanyAnswers(dirty);
  expect(cleaned.marriedOn).toBeUndefined();
  expect(cleaned.citizenship).toEqual({});
});

const condition = (
  result: ReturnType<typeof de.run>,
  route: string,
  id: string,
) =>
  result.columns[0].pathways
    .find((pathway) => pathway.id === route)
    ?.checks.find((check) => check.id === id);

test('criminal fines and mixed sentences require their day-rate lists instead of crashing the result (review100-1 #1)', () => {
  const base: GermanyDraft = { ...sampleDraft(), step: 4 };
  for (const [record, list] of [
    [{ kind: 'fines' }, 'dayRates'],
    [{ kind: 'mixed-sentences', prisonDays: 30 }, 'fineDayRates'],
  ] as const) {
    const draft = {
      ...base,
      citizenship: { criminalRecord: record },
    } as unknown as GermanyDraft;
    expect(validateGermanyStep(draft)).toHaveProperty(
      `de-nat-criminalRecord-${list}`,
      'de.form.required',
    );
    // A completed draft missing the list goes back to step 4 instead of running.
    expect(
      restoreStoredGermanyDraft({ ...draft, step: 5 }, true),
    ).toMatchObject({ completed: false, step: 4 });
  }
  const run = (criminalRecord: object) =>
    condition(
      de.run(
        { ...base, citizenship: { criminalRecord } } as GermanyDraft,
        'zh-CN',
      ),
      'DE-R07',
      'DE-C52',
    )?.status;
  // A confirmed empty list stays unknown; prison days alone are evaluated.
  expect(run({ kind: 'fines', dayRates: [] })).toBe('UNKNOWN');
  expect(
    run({
      kind: 'mixed-sentences',
      prisonDays: 30,
      fineDayRates: [],
      judgmentFoundHateMotive: false,
      allCustodySuspendedAndRemitted: true,
    }),
  ).toBe('MET');
});

test('historical worker answers are only required when a worker category applies (review100-1 #7)', () => {
  const step4 = (historicalWorker: object) =>
    validateGermanyStep({
      ...sampleDraft(),
      step: 4,
      citizenship: { incomeException: 'legacy-worker', historicalWorker },
    } as unknown as GermanyDraft);
  expect(step4({ kind: 'none' })).toEqual({});
  expect(step4({ kind: 'west-agreement' })).toEqual({
    'de-nat-historicalWorker-applicant': 'de.form.required',
  });
  expect(step4({ kind: 'west-agreement', applicant: 'worker' })).toEqual({});
});

test('migrated legacy drafts are checked step by step and reopen at the failing step (review100-1 #8)', () => {
  const legacy = decodeGermanyDraft({
    simulationDate: '2026-11-23',
    settlementRoute: 'general',
    permits: [],
    trips: [],
  });
  expect(legacy).toMatchObject({ completed: false, step: 0 });
  expect(validateGermanyStep(legacy!)).toEqual({
    'de-firstEntry': 'de.form.required',
  });
});

test('residence history lists start unanswered so "no trips" differs from "not sure" (review100-1 #2)', () => {
  const fresh = createGermanyDraft(today());
  expect(fresh.permits).toBeUndefined();
  expect(fresh.trips).toBeUndefined();

  const status = (draft: Partial<GermanyDraft>, route: string, id: string) =>
    condition(
      de.run(
        {
          ...fresh,
          simulationDate: '2026-11-23',
          ...draft,
        } as GermanyDraft,
        'zh-CN',
      ),
      route,
      id,
    )?.status;
  const r01 = {
    routes: ['R01'],
    firstEntry: '2021-01-01',
    permits: [{ kind: 'skilled', from: '2021-01-01' }],
  } as Partial<GermanyDraft>;
  expect(status(r01, 'DE-R01', 'DE-C13')).toBe('UNKNOWN');
  expect(status({ ...r01, trips: [] }, 'DE-R01', 'DE-C13')).toBe('MET');
  expect(
    status(
      { routes: ['R00'], firstEntry: '2022-05-23' },
      'DE-R00',
      'DE-C63-time',
    ),
  ).toBe('UNKNOWN');
  expect(
    status({ routes: ['R03'], firstEntry: '2022-05-23' }, 'DE-R03', 'DE-C19'),
  ).toBe('UNKNOWN');

  // Every history list, including trips under a single document, can be
  // confirmed empty and returned to pending.
  const step1 = (draft: Partial<GermanyDraft>) =>
    renderToStaticMarkup(
      <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
        {GermanySimulatePage().props.children({
          draft: { ...fresh, routes: ['R01'], step: 1, ...draft },
          errors: {},
          update: () => {},
        })}
      </LocaleContext>,
    );
  const count = (html: string, text: string) => html.split(text).length - 1;
  const unanswered = step1({
    mobility: { titles: [{ kind: 'skilled' }] },
  });
  expect(count(unanswered, '确认没有记录')).toBe(3);
  expect(unanswered).not.toContain('已确认没有记录。');
  const confirmed = step1({
    permits: [],
    trips: [],
    mobility: { titles: [{ kind: 'skilled', trips: [] }] },
  });
  expect(count(confirmed, '已确认没有记录。')).toBe(3);
  expect(count(confirmed, '撤销“没有记录”')).toBe(3);
});

test('each route and group shows its own field and option wording (review100-1 #4)', () => {
  const page = (draft: Partial<GermanyDraft>, locale: 'zh-CN' | 'en') =>
    renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        {GermanySimulatePage().props.children({
          draft: { ...createGermanyDraft(today()), ...draft } as GermanyDraft,
          errors: {},
          update: () => {},
        })}
      </LocaleContext>,
    );
  const unescape = (text: string) =>
    text.replaceAll('&#x27;', "'").replaceAll('&amp;', '&');
  const option = (html: string, id: string, value: string) => {
    const select = html.match(
      new RegExp(`<select[^>]* id="${id}"[^>]*>(.*?)</select>`),
    )?.[1];
    return unescape(
      select?.match(
        new RegExp(`<option value="${value}"[^>]*>(.*?)</option>`),
      )?.[1] ?? `missing ${id} ${value}`,
    );
  };
  const label = (html: string, id: string) =>
    unescape(
      html.match(new RegExp(`<label for="${id}">(.*?)</label>`))?.[1] ??
        `missing ${id}`,
    );
  const settlement = (locale: 'zh-CN' | 'en') =>
    page(
      {
        step: 3,
        routes: ['R05', 'R06', 'R10', 'R11', 'R13', 'R15', 'R18'],
        settlement: {
          euMobility: {
            periods: [{ kind: 'ineligible', from: '', until: '' }],
          },
          childJudgments: [{ kind: 'fine', judgmentDate: '', amount: 0 }],
        },
        mobility: {
          freedom: {
            periods: [{ from: '' }],
            subsequentTrips: [{ departed: '' }],
          },
        },
      } as Partial<GermanyDraft>,
      locale,
    );
  const citizenship = (locale: 'zh-CN' | 'en') =>
    page(
      {
        step: 4,
        routes: ['R08', 'R16'],
        citizenship: {
          incomeException: 'legacy-worker',
          historicalWorker: { kind: 'west-agreement' },
          spouse: { status: 'died' },
        },
      } as Partial<GermanyDraft>,
      locale,
    );
  const fees = (locale: 'zh-CN' | 'en') =>
    page({ step: 5, routes: ['R01'], fees: { integration: 'course' } }, locale);
  const cases: [
    (locale: 'zh-CN' | 'en') => string,
    string,
    string | undefined,
    string,
  ][] = [
    [
      citizenship,
      'de-nat-R08-spouse-endedOn',
      undefined,
      '婚姻或登记伴侣关系依法终结之日，或德国籍配偶去世之日',
    ],
    [
      settlement,
      'de-route-R11-childEducation',
      'school',
      '在读普通学校，目标为认可的学校毕业文凭',
    ],
    [
      settlement,
      'de-route-R11-childPermitBasis',
      'family',
      '家庭原因居留许可（AufenthG 第 2 章第 6 节）',
    ],
    [
      settlement,
      'de-route-R11-childPermitBasis',
      'humanitarian',
      '人道、政治或国际法原因居留许可（第 2 章第 5 节，含 § 25 Abs. 1–2 保护身份）',
    ],
    [
      settlement,
      'de-route-R18-freedom-periods-0-basis',
      'family',
      '作为欧盟／EEA 公民的家庭成员',
    ],
    [
      citizenship,
      'de-nat-R16-family-relation',
      'other',
      '其他亲属关系（不适用随同入籍）',
    ],
    [
      citizenship,
      'de-nat-R16-family-relation',
      'child',
      '主申请人的未成年子女',
    ],
    [
      citizenship,
      'de-nat-currentTitle',
      'unverified',
      '居留头衔或适用条文尚待核实',
    ],
    [
      settlement,
      'de-route-R15-formerSpouseMaintenance',
      'insufficient',
      '扶养款与本人收入合计不足以维持生计',
    ],
    [
      settlement,
      'de-route-R06-euRetirementProvision',
      'under-review',
      '主管机关仍在审核中',
    ],
    [
      settlement,
      'de-route-R06-euCareCover',
      'inadequate',
      '保障不足或尚未建立',
    ],
    [
      settlement,
      'de-route-R13-stateConsent',
      'not-required',
      '依法无需州主管机关同意',
    ],
    [
      settlement,
      'de-route-R11-childSchoolCredit',
      'ordinary',
      '未另行认定：境外上学天数不计入，可计期间相应顺延',
    ],
    [fees, 'de-fees-reduction', 'ordinary', '无减免，按法定标准收费'],
    [
      citizenship,
      'de-nat-incomeException',
      'partner',
      '配偶或登记伴侣近 24 个月内全职工作至少 20 个月，且与申请人及未成年子女共同生活（§ 10 Abs. 1 Nr. 3c）',
    ],
    [
      citizenship,
      'de-nat-historicalWorker-applicant',
      'worker',
      '申请人本人即该历史劳工',
    ],
    [
      citizenship,
      'de-nat-historicalWorker-applicant',
      'spouse',
      '申请人为该劳工的配偶',
    ],
    [
      settlement,
      'de-route-R06-euMobility-periods-0-kind',
      'ineligible',
      '不可按 § 9b 计入的居留期间',
    ],
    [
      settlement,
      'de-route-R05-protectionTitle',
      'other',
      '其他居留许可（不属上列保护或重新安置身份）',
    ],
    [
      settlement,
      'de-route-R10-businessPermit',
      'other',
      '其他居留许可（非 § 21）',
    ],
    [
      settlement,
      'de-route-R15-formerSpousePermanentTitle',
      'other',
      '其他（非永久）居留许可',
    ],
    [
      settlement,
      'de-route-R06-euMobility-periods-0-kind',
      undefined,
      '该期间的居留类别（§ 9b） *',
    ],
    [settlement, 'de-route-R11-childJudgments-0-kind', undefined, '裁判类型 *'],
    [
      settlement,
      'de-route-R18-freedom-subsequentTrips-0-nonTemporary',
      undefined,
      '本次离德在性质上属非暂时性原因（§ 4a Abs. 7 FreizügG/EU）',
    ],
    [citizenship, 'de-nat-historicalWorker-kind', undefined, '历史劳工类别 *'],
    [citizenship, 'de-nat-knowledge-kind', undefined, '知识证明方式 *'],
    [citizenship, 'de-nat-criminalRecord-kind', undefined, '刑事记录情形 *'],
    [fees, 'de-fees-courseExemption', 'ordinary', '未获免除，按普通标准分担'],
  ];
  for (const [render, id, value, zh] of cases) {
    const html = render('zh-CN');
    expect(value ? option(html, id, value) : label(html, id)).toBe(zh);
    expect(
      value ? option(render('en'), id, value) : label(render('en'), id),
    ).not.toMatch(
      /^missing|guest worker|contracted last working day|co-insurance|Registration evidence|without the required visa|licence is under review|retirement provision is not established|regulated work|first arrival on or after|Regelbedarfsstufe|Completed a recognised German school|lasting purpose|does not qualify under §§ 18a|Permit or document type|§ 51 Abs. 1 Nr. 6/,
    );
  }
  // Group headings are distinct too.
  const zh = settlement('zh-CN');
  expect(zh).toContain('自由流动居住期间及每段的权利依据');
  const r18 = zh.slice(
    zh.indexOf('<h2>自由流动永久居住权（§ 4a FreizügG/EU）</h2>'),
  );
  expect(r18).toContain('<h2>');
  expect(r18).not.toContain('跨欧盟居留与离欧区间明细');
});

test('the policy page shows the full-time work exception in months (review100-1 #3)', () => {
  for (const [locale, text] of [
    ['zh-CN', '<td>所需全职月数</td><td>20 个月</td>'],
    ['en', '<td>Required months of full-time work</td><td>20 months</td>'],
  ] as const) {
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <GermanyPolicyPage />
      </LocaleContext>,
    );
    const row = html.match(
      /<tr data-parameter="citizenshipFullTime">(.*?)<\/td><td data-label/,
    )?.[1];
    expect(row).toContain(text);
    expect(row).not.toMatch(/年|years/);
  }
});

test('answers hidden by deselected routes or earlier choices are not assessed or shared (review100-1 #6)', () => {
  const base = sampleDraft();
  // germanB1 is only asked for the Blue Card route.
  const r01 = { ...base, routes: ['R01'], germanB1: true } as GermanyDraft;
  r01.common = { ...r01.common, provenGerman: undefined };
  expect(activeGermanyAnswers(r01).germanB1).toBeUndefined();
  expect(condition(de.run(r01, 'zh-CN'), 'DE-R01', 'DE-C08')?.status).toBe(
    'UNKNOWN',
  );

  // Citizenship alone hides the common settlement step and its budget.
  const r07: GermanyDraft = {
    ...base,
    routes: ['R07'],
    citizenship: { withoutSgbIIorXII: true },
  };
  expect(activeGermanyAnswers(r07).common).toEqual({});
  expect(condition(de.run(r07, 'zh-CN'), 'DE-R07', 'DE-C49')?.status).toBe(
    'UNKNOWN',
  );
  expect(condition(de.run(base, 'zh-CN'), 'DE-R07', 'DE-C49')).toBeDefined();

  const pruned = activeGermanyAnswers({
    ...base,
    routes: ['R07', 'R18'],
    settlement: { ...base.settlement, childEducation: 'school' },
    citizenship: {
      incomeException: 'none',
      fullTime: { workingFullTimeNow: true, monthsInWindow: 24 },
      spouse: { status: 'continuing' },
      family: { relation: 'child' },
      discretionary: { accommodation: true },
      germanEvidence: 'B1',
    },
    fees: { reduction: 'ordinary', assessedFee: 20 },
  });
  expect(pruned.settlement).toEqual({});
  expect(pruned.citizenship).toEqual({
    incomeException: 'none',
    germanEvidence: 'B1',
  });
  expect(pruned.fees).toEqual({ reduction: 'ordinary' });

  // Stored answers only write each object's own fields.
  const minimal: GermanyDraft = {
    ...createGermanyDraft(today()),
    simulationDate: '2026-11-23',
    completed: true,
    step: 5,
    firstEntry: '2022-05-23',
    routes: ['R01'],
    permits: [{ kind: 'skilled', from: '2022-05-23' }],
  };
  const stored = JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(
        atob(
          encodeDraft(de, minimal).replaceAll('-', '+').replaceAll('_', '/'),
        ),
        (c) => c.charCodeAt(0),
      ),
    ),
  ).draft;
  expect(stored.settlement).toEqual({});
  expect(stored.mobility).toEqual({});
  expect(stored.permits).toEqual([
    { kind: 'skilled', from: '2022-05-23', renewing: null },
  ]);
  expect(decodeDraft(de, encodeDraft(de, minimal))).toEqual(
    activeGermanyAnswers(minimal),
  );
  expect(encodeDraft(de, minimal).length).toBeLessThan(1000);
});

test('What-if validates facts against the new date and each knob changes only its own answers (review100-1 #5)', () => {
  const draft = sampleDraft();
  const knobs = de.whatif.initial(draft);
  const compare = (next: Partial<typeof knobs>, from = draft) =>
    de.run(
      de.whatif.apply(from, { ...de.whatif.initial(from), ...next }),
      'zh-CN',
    );

  // An earlier date conflicts with the first entry: the date control explains it.
  expect(
    de.whatif.validate(
      de.whatif.apply(draft, { ...knobs, simulationDate: '2022-01-01' }),
      { ...knobs, simulationDate: '2022-01-01' },
    ),
  ).toEqual({ date: 'de.whatif.factAfterDate' });

  // A score replaces a pending or school knowledge answer.
  const pending: GermanyDraft = {
    ...draft,
    common: {
      ...draft.common,
      knowledgeEvidence: 'pending',
      orientationScore: undefined,
    },
  };
  expect(condition(de.run(pending, 'zh-CN'), 'DE-R01', 'DE-C09')?.status).toBe(
    'UNKNOWN',
  );
  expect(
    condition(compare({ orientationScore: 30 }, pending), 'DE-R01', 'DE-C09')
      ?.status,
  ).toBe('MET');

  // Settlement and citizenship knobs are separate, so step 4 can change on its own.
  expect(knobs).toMatchObject({
    provenGerman: 'B1',
    livelihoodConfirmed: true,
    natGerman: undefined,
    // The household budget answers C49 until a value is chosen.
    natLivelihood: 'mixed',
  });
  expect(
    condition(de.run(draft, 'zh-CN'), 'DE-R07', 'DE-C49')?.status,
  ).not.toBe('MET');
  expect(
    condition(compare({ natLivelihood: true }), 'DE-R07', 'DE-C49')?.status,
  ).toBe('MET');
  const natural = compare({ natLivelihood: true, natGerman: 'B1' });
  expect(condition(natural, 'DE-R07', 'DE-C49')?.status).toBe('MET');
  expect(condition(natural, 'DE-R07', 'DE-C50')?.status).toBe('MET');
  expect(de.whatif.focusForRule('DE-C49', 'DE-R07')).toBe('natLivelihood');
  expect(de.whatif.focusForRule('DE-C50', 'DE-R07')).toBe('natGerman');
  expect(de.whatif.focusForRule('DE-C51', 'DE-R07')).toBe('natKnowledge');

  // Clearing livelihood also clears the benefit classification.
  const refused: GermanyDraft = {
    ...draft,
    common: {
      ...draft.common,
      livelihoodAuthority: 'insufficient',
      benefits: 'disqualifying-entitlement',
      household: undefined,
    },
  };
  expect(condition(de.run(refused, 'zh-CN'), 'DE-R01', 'DE-C03')?.status).toBe(
    'NOT_MET',
  );
  expect(
    condition(
      compare({ livelihoodConfirmed: undefined }, refused),
      'DE-R01',
      'DE-C03',
    )?.status,
  ).toBe('UNKNOWN');

  // Blue Card months keep the itemised employment, so the job check is unchanged.
  const blue: GermanyDraft = {
    ...createGermanyDraft(today()),
    completed: true,
    step: 3,
    simulationDate: '2026-11-23',
    firstEntry: '2023-01-01',
    routes: ['R03'],
    permits: [{ kind: 'blue-card', from: '2023-01-01' }],
    trips: [],
    mobility: {
      blueCard: {
        employment: [
          {
            firstMonth: '2023-01',
            lastMonth: '2025-12',
            startedOn: '2023-01-01',
            endedOn: '2025-12-31',
            countableAnnualGross: 60000,
            qualifyingWork: true,
            pensionForSameMonths: true,
          },
        ],
      },
    },
  };
  expect(condition(de.run(blue, 'zh-CN'), 'DE-R03', 'DE-C21-job')?.status).toBe(
    'NOT_MET',
  );
  const months = de.whatif.apply(blue, {
    ...de.whatif.initial(blue),
    blueCardMonths: 27,
  });
  expect(months.mobility?.blueCard?.employment).toHaveLength(1);
  expect(
    condition(de.run(months, 'zh-CN'), 'DE-R03', 'DE-C21-job')?.status,
  ).toBe('NOT_MET');
});

test('What-if on a result date after a later permit has started asks for its review, as the state machine does', () => {
  const permits = [
    { kind: 'skilled', from: '2024-03-01' },
    { kind: 'other', from: '2027-06-01' },
  ] as const;
  const review = { validTo: null, noOtherLossEvent: true, trips: [] };
  const draft: GermanyDraft = {
    ...createGermanyDraft('2026-12-24'),
    completed: true,
    routes: ['R01'],
    firstEntry: '2024-03-01',
    permits: [...permits],
    trips: [],
    contributionMonths: 36,
    // The documents as held on the simulation date.
    mobility: { titles: [{ ...permits[0], ...review }] },
  };
  const on = (from: GermanyDraft, simulationDate: string) =>
    de.whatif.apply(from, { ...de.whatif.initial(from), simulationDate });
  const held = (from: GermanyDraft) =>
    condition(de.run(from, 'zh-CN'), 'DE-R01', 'DE-C63-current')?.status;
  expect(pathwayOf(de.run(draft, 'zh-CN'), 'DE-R01')?.timeEarliestDate).toBe(
    '2029-03-01',
  );
  expect(held(draft)).toBe('MET');
  const later = on(draft, '2029-03-01');
  expect(held(later)).toBe('UNKNOWN');
  expect(later.mobility?.titles?.[1]).toEqual(permits[1]);
  expect(
    germanyMachine.run(draft, 'zh-CN', '2026-12-24').columns[0].pathways[0]
      .dates,
  ).toMatchObject([{ date: '2029-03-01', blockedBy: [] }]);
  expect(
    condition(
      readPageResult(
        de,
        'zh-CN',
        encodeDraft(de, { ...later, completed: true }),
      ).result!,
      'DE-R01',
      'DE-C63-current',
    )?.status,
  ).toBe('UNKNOWN');

  // Not before it starts; and a review of its own is read as entered.
  expect(on(draft, '2027-05-31').mobility?.titles).toHaveLength(1);
  const lost: GermanyDraft = {
    ...draft,
    mobility: {
      titles: [
        { ...permits[0], ...review },
        { ...permits[1], ...review, noOtherLossEvent: false },
      ],
    },
  };
  expect(on(lost, '2029-03-01').mobility?.titles).toHaveLength(2);
  expect(held(on(lost, '2029-03-01'))).toBe('NOT_MET');
  // An empty list says that no document is held.
  const none: GermanyDraft = { ...draft, mobility: { titles: [] } };
  expect(held(none)).toBe('NOT_MET');
  expect(on(none, '2029-03-01').mobility?.titles).toEqual([]);
});

test('What-if clears date-bound confirmations, reads route-specific answers and shows knobs for the chosen routes (review100-1 risks 1, 5, suggestion 2)', () => {
  const draft: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R01', 'R03', 'R07'],
    mobility: {
      titles: [
        {
          kind: 'skilled',
          validTo: null,
          continuingUnder81: true,
          noOtherLossEvent: true,
        },
      ],
      blueCard: { cardHeldAtDecision: true, language: 'C1' },
    },
  };
  const knobs = de.whatif.initial(draft);
  const same = de.whatif.apply(draft, knobs);
  expect(same.mobility?.titles?.[0]).toMatchObject({
    validTo: null,
    continuingUnder81: true,
  });
  expect(same.mobility?.blueCard?.cardHeldAtDecision).toBe(true);
  const later = de.whatif.apply(draft, {
    ...knobs,
    simulationDate: '2027-06-01',
  });
  expect(later.mobility?.titles?.[0].validTo).toBeUndefined();
  expect(later.mobility?.titles?.[0].continuingUnder81).toBeUndefined();
  expect(later.mobility?.blueCard?.cardHeldAtDecision).toBeUndefined();

  // Different German levels for R01 and the Blue Card keep both answers.
  expect(knobs.provenGerman).toBe('mixed');
  expect(same.common?.provenGerman).toBe('B1');
  expect(same.mobility?.blueCard?.language).toBe('C1');
  const unified = de.whatif.apply(draft, { ...knobs, provenGerman: 'B2' });
  expect(unified.common?.provenGerman).toBe('B2');
  expect(unified.mobility?.blueCard?.language).toBe('B2');

  // Route-specific livelihood answers are shown when only that route is chosen.
  const only = (routes: GermanyDraft['routes'], patch: Partial<GermanyDraft>) =>
    de.whatif.initial({ ...sampleDraft(), routes, common: {}, ...patch });
  expect(
    only(['R05'], {
      settlement: { refugeeIncome: { ordinaryDecision: 'accepted' } },
    }).livelihoodConfirmed,
  ).toBe(true);
  expect(
    only(['R11'], { settlement: { childSecureLivelihood: false } })
      .livelihoodConfirmed,
  ).toBe(false);
  expect(
    only(['R17'], {
      citizenship: {
        discretionary: { sustainableSupportIncludingInsurance: true },
      },
    }).natLivelihood,
  ).toBe(true);

  // Assuming no trips also clears foreign school days and periods outside the EU.
  const abroad: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R06', 'R11'],
    settlement: {
      childForeignSchoolDays: 40,
      euMobility: {
        periods: [
          { kind: 'other-eu-blue', from: '2021-01-01', until: '2022-01-01' },
          { kind: 'outside-eu', from: '2022-01-01', until: '2022-03-01' },
          { kind: 'german-blue', from: '2022-03-01', until: '2026-11-23' },
        ],
      },
    },
  };
  const noTrips = de.whatif.apply(abroad, {
    ...de.whatif.initial(abroad),
    noTrips: true,
  });
  expect(noTrips.settlement?.childForeignSchoolDays).toBe(0);
  expect(noTrips.settlement?.euMobility?.periods?.map((p) => p.kind)).toEqual([
    'other-eu-blue',
    'other-eu-blue',
    'german-blue',
  ]);

  // Knobs follow the selected routes.
  const controls = (routes: GermanyDraft['routes']) =>
    renderToStaticMarkup(
      <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
        <WhatIfView country={de} draft={{ ...sampleDraft(), routes }} />
      </LocaleContext>,
    );
  const r01 = controls(['R01']);
  expect(r01).toContain('id="de-whatif-livelihood"');
  expect(r01).not.toContain('id="de-whatif-nat-livelihood"');
  expect(r01).not.toContain('id="de-whatif-salary"');
  expect(r01).not.toContain('id="de-whatif-blue-card-months"');
  const r07 = controls(['R07']);
  expect(r07).toContain('id="de-whatif-nat-german"');
  expect(r07).not.toContain('id="de-whatif-german"');
  expect(r07).not.toContain('id="de-whatif-contributions"');
  expect(controls(['R03'])).toContain('id="de-whatif-salary"');
});

test('number lists start empty, report errors on the list and the questionnaire classes exist (review100-1 #9, risk 4)', () => {
  const draft = {
    ...sampleDraft(),
    step: 4,
    citizenship: { criminalRecord: { kind: 'fines', dayRates: [Number.NaN] } },
  } as unknown as GermanyDraft;
  const errors = validateGermanyStep(draft);
  expect(errors).toEqual({
    'de-nat-criminalRecord-dayRates': 'de.form.integerError',
  });
  const html = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
      {GermanySimulatePage().props.children({
        draft,
        errors,
        update: () => {},
      })}
    </LocaleContext>,
  );
  expect(html).toMatch(
    /<fieldset[^>]* id="de-nat-criminalRecord-dayRates" tabindex="-1" aria-invalid="true" aria-describedby="de-nat-criminalRecord-dayRates-error">/,
  );
  expect(html.split('请填写不小于 0 的整数。').length - 1).toBe(1);
  expect(html).toMatch(
    /<input id="de-nat-criminalRecord-dayRates-0" aria-invalid="true" aria-describedby="de-nat-criminalRecord-dayRates-error"[^>]* value=""/,
  );
  expect(html).toContain('<details open="" class="_evidence_');
  const sections = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
      {GermanySimulatePage().props.children({
        draft: { ...sampleDraft(), step: 3 },
        errors: {},
        update: () => {},
      })}
    </LocaleContext>,
  );
  expect(sections).toContain('<section class="_section_');

  // An unfinished empty row is not saved.
  const stored = storeGermanyAnswers({
    ...sampleDraft(),
    common: { housing: { householdAges: [5, Number.NaN] } },
  }) as GermanyDraft;
  expect(stored.common?.housing?.householdAges).toEqual([5]);
});

test('a German share link keeps the local draft, and result, edit and comparison links carry the scenario', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const local: GermanyDraft = {
    ...createGermanyDraft(today()),
    simulationDate: '2026-10-01',
    routes: ['R07'],
  };
  draftStorage(de, local);
  const saved = storage.get('de-immigration-draft-v1');
  const shared = sampleDraft();
  const page = readPageResult(de, 'zh-CN', encodeDraft(de, shared));
  expect(page.shared).toBe(true);
  expect(page.draft?.simulationDate).toBe('2026-11-23');
  expect(storage.get('de-immigration-draft-v1')).toBe(saved);
  expect(draftStorage(de).draft).toMatchObject({
    simulationDate: '2026-10-01',
    routes: ['R07'],
  });
  expect(
    linkedResultDraft(de, `#draft=${encodeDraft(de, shared)}`)?.draft,
  ).toMatchObject({
    simulationDate: '2026-11-23',
    routes: ['R01', 'R02', 'R07'],
  });
});

test('skipping to the main content keeps the scenario fragment on Germany scenario pages', () => {
  const render = (path: string) => {
    vi.mocked(usePathname).mockReturnValue(path);
    return renderToStaticMarkup(
      <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
        <SiteShell>
          <main id="main">Content</main>
        </SiteShell>
      </LocaleContext>,
    );
  };
  for (const page of ['result', 'simulate', 'whatif']) {
    const html = render(`/germany/${page}`);
    expect(html).toContain('<button type="button"');
    expect(html).not.toContain('href="#main"');
  }
  expect(render('/germany/policy')).toContain('href="#main"');
});

test.each(['zh-CN', 'en'] as const)(
  'the projected date is labelled as meeting the assessed requirements in results, gaps and comparisons (%s)',
  (locale) => {
    const draft = sampleDraft();
    const result = de.run(draft, locale);
    expect(
      result.columns[0].pathways.find((p) => p.id === 'DE-R01'),
    ).toMatchObject({ status: 'FUTURE', earliestDate: '2027-05-23' });
    const render = (node: React.ReactNode) =>
      renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          {node}
        </LocaleContext>,
      );
    const label = t('de.result.earliest', locale);
    const html = render(
      <ResultView country={de} result={result} draft={draft} />,
    );
    expect(html).toContain(`<dt>${label}</dt>`);
    expect(html).toContain(
      label + (locale === 'en' ? ': ' : '：') + '2027-05-23',
    );
    expect(html).not.toContain(t('result.earliest', locale));
    const whatIf = render(<WhatIfView country={de} draft={draft} />);
    expect(whatIf).toContain(`<dt>${label}</dt>`);
    expect(whatIf).not.toContain(t('result.earliest', locale));
  },
);

test('fee budgets, the declaration after approval and procedural notes are labelled apart and left out of the gaps', () => {
  const draft: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R01', 'R03', 'R07'],
  };
  const pathways = de.run(draft, 'zh-CN').columns[0].pathways;
  const kinds = Object.fromEntries(
    pathways.flatMap((p) => p.checks.map((c) => [c.id, c.kind])),
  );
  expect(kinds).toMatchObject({
    'DE-C13': 'time',
    'DE-C19-time': 'time',
    'DE-C55': 'time',
    'DE-C03': 'requirement',
    'DE-C19-months': 'requirement',
    'DE-C49': 'requirement',
    'DE-C65': 'budget',
    'DE-C67': 'budget',
    'DE-C69': 'budget',
    'DE-C70': 'budget',
    'DE-C71': 'budget',
    'DE-C54': 'afterApproval',
    'DE-C01-procedure': 'information',
    'DE-C06-authority': 'information',
    'DE-C11': 'information',
    'DE-C46-application': 'information',
  });
  expect(Object.values(kinds)).not.toContain(undefined);
  const r07 = pathways.find((p) => p.id === 'DE-R07')!;
  expect(r07.status).toBe('NOT_MET');
  const gaps = gapRules(r07).map((c) => c.id);
  expect(gaps).toContain('DE-C55');
  expect(gaps).toContain('DE-C49');
  for (const id of [
    'DE-C54',
    'DE-C46-application',
    'DE-C69',
    'DE-C70',
    'DE-C71',
  ])
    expect(gaps).not.toContain(id);
  for (const pathway of pathways)
    for (const id of gapRules(pathway).map((c) => c.id))
      expect(['requirement', 'time']).toContain(kinds[id]);

  const html = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
      <ResultView country={de} result={de.run(draft, 'zh-CN')} draft={draft} />
    </LocaleContext>,
  );
  for (const kind of [
    'time',
    'requirement',
    'budget',
    'afterApproval',
    'information',
  ] as const)
    expect(html).toContain(`· ${t(`country.check.${kind}`)}`);
  expect(html).toContain(t('pilot.pending'));
  expect(html).not.toContain(t('result.pendingDetails'));
});

test.each([
  [
    'zh-CN',
    '2027 年蓝卡与首次技术许可的工资线上调',
    '内政部的 2027 年公告尚未见到',
  ],
  [
    'en',
    'Higher pay lines for the Blue Card and first skilled worker permits in 2027',
    'the Interior Ministry’s 2027 notice has not been seen yet',
  ],
] as const)(
  'the policy changelog gives the 2027 pay lines and what they rest on (%s)',
  (locale, title, notice) => {
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <GermanyPolicyPage />
      </LocaleContext>,
    );
    const entry = html
      .split('data-policy-change="')
      .find((part) => part.startsWith('2027-01-01"'));
    expect(entry).toContain(`<h3>${title}</h3>`);
    for (const amount of ['€106,200', '€53,100', '€48,108.60', '€58,410'])
      expect(entry).toContain(amount);
    expect(entry).toContain(notice);
    for (const source of [
      'SRC-425 SVBezGrV 2027 § 5 Abs. 1 Nr. 1, § 6',
      'SRC-100 § 18g Abs. 1 Satz 1',
      'SRC-100 § 18g Abs. 1 Satz 2',
      'SRC-100 § 18 Abs. 2 Satz 1 Nr. 5',
      'SRC-107 Nr. 18c.2.1.2',
    ])
      expect(entry).toContain(source);
  },
);

test.each([
  [
    'zh-CN',
    '家庭基本生活标准沿用 2026 年数额，到 2028-06-30',
    '通过的文本可能不同（PD-341）',
  ],
  [
    'en',
    'Standard needs in household budgets stay at the 2026 amounts until 2028-06-30',
    'the final text may differ (PD-341)',
  ],
] as const)(
  'the policy changelog says how long the standard needs amounts apply (%s)',
  (locale, title, draftLaw) => {
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <GermanyPolicyPage />
      </LocaleContext>,
    );
    const entry = html
      .split('data-policy-change="')
      .find((part) => part.startsWith('2026-12-22"'));
    expect(entry).toContain(`<h3>${title}</h3>`);
    expect(entry).toContain('€563');
    expect(entry).toContain(draftLaw);
    // The act's sections 28a and 134 and its commencement, on their pages.
    for (const [locator, page] of [
      ['SGB XII § 134 Abs. 1–2 (BGBl. 2026 I Nr. 393 Art. 10 Nr. 6, p22)', 22],
      ['SGB XII § 28a Abs. 1 (BGBl. 2026 I Nr. 393 Art. 10 Nr. 2, p21)', 21],
      ['BGBl. 2026 I Nr. 393 Art. 18 Abs. 2 Nr. 2 (p25)', 25],
    ] as const) {
      const link = entry?.split('<a ').find((part) => part.includes(locator));
      expect(link, locator).toContain(
        `/bgbl/1/2026/393/regelungstext.pdf?__blob=publicationFile#page=${page}"`,
      );
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the policy page shows nested parameters by meaning, with units and euro amounts (%s)',
  (locale) => {
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <GermanyPolicyPage />
      </LocaleContext>,
    );
    const cell = (name: string) =>
      html.match(
        new RegExp(
          `<tr data-parameter="${name}">.*?<td data-label="[^"]*">(.*?)</td><td data-label`,
        ),
      )?.[1] ?? '';
    const l = (zh: string, en: string) => (locale === 'en' ? en : zh);
    const row = (...cells: string[]) =>
      cells.map((text) => `<td>${text}</td>`).join('');
    // Nested values carry labelled items instead of raw keys or bare arrays.
    for (const [name, { value }] of Object.entries(germanyFull2026_11.values)) {
      if (typeof value !== 'object') continue;
      const text = cell(name).replace(/<[^>]+>/g, ' ');
      expect(text, name).not.toBe('');
      if (locale === 'zh-CN' && !Array.isArray(value))
        for (const key of Object.keys(value).filter((k) => !/^\d+$/.test(k)))
          expect(text, `${name}.${key}`).not.toMatch(
            new RegExp(`\\b${key}\\b`),
          );
    }
    expect(cell('citizenshipFullTime')).toContain(
      row(
        l('最近核算期间', 'Within the most recent'),
        l('24 个月', '24 months'),
      ),
    );
    expect(cell('blueCardStandardPay')).toContain(row('2024', '€45,300'));
    expect(cell('blueCardReducedPay')).toContain(row('2026', '€45,934.20'));
    expect(cell('retirementAdditionalMonths')).toContain(
      row('1959', l('14 个月', '14 months')),
    );
    expect(cell('retirementAge')).toContain('<td>1947</td>');
    expect(cell('initialSkilledPay')).toContain(row('2026', '€55,770'));
    expect(cell('initialSkilledPay')).toContain(row('2027', '€58,410'));
    expect(cell('blueCardReducedPay')).toContain(row('2027', '€48,108.60'));
    expect(cell('blueCardLanguage')).toContain(
      row(l('就业 27 个月档', '27-month track'), 'A1'),
    );
    expect(cell('blueCardItGroups')).toBe(
      l('ISCO-08 职业组：133、25', 'ISCO-08 groups: 133, 25'),
    );
    expect(cell('monthlyNeeds')).toContain(l('每月 €563', '€563 a month'));
    expect(cell('settlementFees')).toContain(
      row(l('定居许可（一般）', 'Settlement permit (general)'), '€113'),
    );
    expect(cell('identityCardFees')).toContain('€27.60');
    expect(cell('integrationCourseShare')).toContain('<td>33%</td>');
    expect(cell('blueCardCeilingShares')).toContain('<td>45.3%</td>');
    expect(cell('expressFee')).toBe('€35');
    expect(cell('pensionCeiling')).toContain(row('2026', '€101,400'));
    expect(cell('pensionCeiling')).toContain(row('2027', '€106,200'));
    for (const year of ['1,947', '1,959', '1,964', '2,024', '2,026'])
      expect(html).not.toContain(year);
  },
);

test('with per-document records R00 keeps the trips as a note outside the gaps (review100-2 #1)', () => {
  const trip = { departed: '2025-01-01', returned: '2025-09-15' };
  const documented: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R00'],
    trips: [trip],
    mobility: {
      titles: [
        {
          kind: 'skilled',
          validTo: '2028-05-22',
          noOtherLossEvent: true,
          trips: [
            {
              ...trip,
              nonTemporary: false,
              approvedReturnBy: '2025-10-01',
              exception: 'none',
            },
          ],
        },
      ],
    },
  };
  const r00 = (draft: GermanyDraft) =>
    de.run(draft, 'zh-CN').columns[0].pathways.find((p) => p.id === 'DE-R00')!;
  const met = r00(documented);
  expect(met.status).toBe('MET');
  // Judged on the same answers as the document (task 293).
  expect(met.checks.find((c) => c.id === 'DE-C63-time')).toMatchObject({
    status: 'MET',
    kind: 'information',
  });
  expect(gapRules(met)).toEqual([]);
  // Another document is still valid: the trip that ended an earlier one is
  // no gap.
  const replaced = r00({
    ...documented,
    permits: [
      { kind: 'skilled', from: '2023-05-23', to: '2025-06-30' },
      { kind: 'skilled', from: trip.returned, to: '2028-05-22' },
    ],
    mobility: {
      titles: [
        {
          ...documented.mobility!.titles![0],
          from: '2023-05-23',
          validTo: '2025-06-30',
        },
        {
          ...documented.mobility!.titles![0],
          from: trip.returned,
          trips: [],
        },
      ],
    },
  });
  expect(replaced.status).toBe('MET');
  expect(replaced.checks.find((c) => c.id === 'DE-C63-time')).toMatchObject({
    status: 'NOT_MET',
    kind: 'information',
  });

  const pending = structuredClone(documented);
  delete pending.mobility!.titles![0].validTo;
  const unknown = r00(pending);
  expect(unknown.status).toBe('UNKNOWN');
  expect(gapRules(unknown).map((c) => c.id)).toEqual(['DE-C63-skilled']);

  // Without per-document records the absence limit still decides R00.
  const baseline = r00({ ...documented, mobility: {} });
  expect(baseline.status).toBe('NOT_MET');
  expect(baseline.checks.find((c) => c.id === 'DE-C63-time')?.kind).toBe(
    'time',
  );
  expect(gapRules(baseline).map((c) => c.id)).toContain('DE-C63-time');
});

test('assuming no trips leaves an earliest period outside the EU as it is, with no earlier status to continue (review100-2 risk 1)', () => {
  const draft: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R06'],
    firstEntry: '2024-11-23',
    permits: [{ kind: 'blue-card', from: '2024-11-23' }],
    mobility: {
      titles: [
        {
          kind: 'blue-card',
          validTo: '2028-05-22',
          noOtherLossEvent: true,
          trips: [],
        },
      ],
    },
    settlement: {
      euExcludedStatus: 'none',
      euRegularIncome: true,
      euTaxDutiesFulfilled: true,
      euWorkLicences: 'satisfied',
      euRetirementProvision: 'adequate-own',
      euCareCover: 'statutory',
      euMobility: {
        personalScope: true,
        immediatelyPriorOtherStateBlueCard: true,
        germanBlueSince: '2024-11-23',
        periods: [
          { kind: 'outside-eu', from: '2021-07-23', until: '2022-03-23' },
          { kind: 'other-eu-blue', from: '2022-03-23', until: '2024-11-23' },
          { kind: 'german-blue', from: '2024-11-23', until: '2026-11-23' },
        ],
      },
    },
  };
  const r06 = (next: GermanyDraft) =>
    de.run(next, 'zh-CN').columns[0].pathways.find((p) => p.id === 'DE-R06')!;
  expect(r06(draft).status).toBe('NOT_MET');
  const noTrips = de.whatif.apply(draft, {
    ...de.whatif.initial(draft),
    noTrips: true,
  });
  expect(noTrips.settlement?.euMobility?.periods?.map((p) => p.kind)).toEqual([
    'outside-eu',
    'other-eu-blue',
    'german-blue',
  ]);
  expect(r06(noTrips).status).toBe('NOT_MET');
  expect(r06(noTrips).checks.find((c) => c.id === 'DE-C28')?.status).toBe(
    'NOT_MET',
  );
});

test('the per-document review cannot be confirmed empty, which would mark every permit-based route unmet (review100-2 risk 2)', () => {
  // The engine reads an empty document list as holding no document.
  const empty = { ...sampleDraft(), mobility: { titles: [] } };
  expect(
    condition(de.run(empty, 'zh-CN'), 'DE-R02', 'DE-C63-current')?.status,
  ).toBe('NOT_MET');
  expect(
    condition(
      de.run({ ...sampleDraft(), mobility: {} }, 'zh-CN'),
      'DE-R02',
      'DE-C63-current',
    )?.status,
  ).toBe('UNKNOWN');

  const step1 = (draft: Partial<GermanyDraft>) =>
    renderToStaticMarkup(
      <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
        {GermanySimulatePage().props.children({
          draft: {
            ...createGermanyDraft(today()),
            routes: ['R01'],
            step: 1,
            ...draft,
          },
          errors: {},
          update: () => {},
        })}
      </LocaleContext>,
    );
  const titles = (html: string) => html.slice(html.indexOf('id="de-titles"'));
  const unanswered = step1({});
  expect(unanswered.split('确认没有记录').length - 1).toBe(2);
  expect(titles(unanswered)).not.toContain('确认没有记录');
  expect(titles(unanswered)).toContain(
    '留空时，「本路径所依赖的许可仍有效」通常为待确认',
  );
  // A list confirmed empty by an earlier version can still be reset.
  const legacy = titles(step1({ mobility: { titles: [] } }));
  expect(legacy).toContain('已确认没有记录。');
  expect(legacy).toContain('撤销“没有记录”');
});

test('the What-if date counts pension and Blue Card months as the result page projects them (review100-2 risk 3)', () => {
  const at = (draft: GermanyDraft, date: string) =>
    de.run(
      de.whatif.apply(draft, {
        ...de.whatif.initial(draft),
        simulationDate: date,
      }),
      'zh-CN',
    );
  const r01: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R01'],
    firstEntry: '2021-11-23',
    permits: [{ kind: 'skilled', from: '2021-11-23' }],
    contributionMonths: 50,
  };
  const projected = de.run(r01, 'zh-CN').columns[0].pathways[0];
  expect(projected).toMatchObject({
    status: 'FUTURE',
    earliestDate: '2027-09-23',
  });
  expect(at(r01, '2027-09-23').columns[0].pathways[0].status).toBe('MET');
  // A day earlier the pension months are one short.
  const dayBefore = at(r01, '2027-09-22');
  expect(dayBefore.columns[0].pathways[0].status).toBe('FUTURE');
  expect(condition(dayBefore, 'DE-R01', 'DE-C05')?.status).toBe('NOT_MET');
  // The months typed in the knob are as of the questionnaire date.
  expect(
    de.whatif.apply(r01, {
      ...de.whatif.initial(r01),
      contributionMonths: 40,
      simulationDate: '2027-11-23',
    }).contributionMonths,
  ).toBe(52);

  // Blue Card months run from the simulation date while the card is held,
  // or from a Blue Card that starts later.
  const blue: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R03'],
    permits: [{ kind: 'blue-card', from: '2022-05-23' }],
    blueCardEmploymentMonths: 15,
    mobility: { blueCard: { cardHeldAtDecision: true } },
  };
  const months = (draft: GermanyDraft, date: string) =>
    condition(at(draft, date), 'DE-R03', 'DE-C19-months')?.status;
  expect(
    condition(de.run(blue, 'zh-CN'), 'DE-R03', 'DE-C19-months')?.status,
  ).toBe('NOT_MET');
  expect(months(blue, '2027-05-22')).toBe('NOT_MET');
  expect(months(blue, '2027-05-23')).toBe('MET');
  const later: GermanyDraft = {
    ...blue,
    permits: [
      { kind: 'skilled', from: '2022-05-23' },
      { kind: 'blue-card', from: '2027-01-10' },
    ],
    blueCardEmploymentMonths: 0,
  };
  expect(months(later, '2028-10-09')).toBe('NOT_MET');
  expect(months(later, '2028-10-10')).toBe('MET');
  // Itemised employment is counted by the engine from the records.
  const itemised = de.whatif.apply(
    {
      ...blue,
      mobility: {
        blueCard: {
          employment: [
            {
              startedOn: '2022-05-23',
              firstMonth: '2022-06',
              lastMonth: '2026-10',
            },
          ],
        },
      },
    },
    { ...de.whatif.initial(blue), simulationDate: '2027-11-23' },
  );
  expect(itemised.blueCardEmploymentMonths).toBe(15);

  // Each box of months states the assumption beside it, and the date why the
  // two pages can differ.
  for (const locale of ['zh-CN', 'en'] as const) {
    const controls = (draft: GermanyDraft) =>
      renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          <WhatIfView country={de} draft={draft} />
        </LocaleContext>,
      );
    const beside = (draft: GermanyDraft, id: string) =>
      controls(draft).match(
        new RegExp(
          `<input id="${id}"[^>]* aria-describedby="${id}-hint"[^>]*/><p id="${id}-hint"[^>]*>(.*?)</p>`,
        ),
      )?.[1];
    const pension = t('de.whatif.monthsHint', locale);
    const blueCard = t('de.whatif.blueCardMonthsHint', locale);
    expect(beside(r01, 'de-whatif-contributions')).toBe(pension);
    expect(beside(blue, 'de-whatif-blue-card-months')).toBe(blueCard);
    expect(beside(r01, 'de-whatif-date')).toBe(t('de.whatif.dateHint', locale));
    // Neither is said where there is no such box.
    expect(controls(r01)).not.toContain(blueCard);
    const naturalising = controls({ ...r01, routes: ['R07'] });
    expect(naturalising).not.toContain(pension);
    expect(naturalising).not.toContain(blueCard);
  }
  expect(t('de.whatif.monthsHint')).toContain('每满一个月自动加 1');
  expect(t('de.whatif.blueCardMonthsHint')).toContain('持有蓝卡期间');
});

test('an unfinished draft with an uncorrected entry reopens with its answers at that step (review100-2 risk 4)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const reopen = (draft: GermanyDraft) =>
    decodeGermanyDraft(JSON.parse(JSON.stringify(storeGermanyAnswers(draft))));
  const unfinished = (step: number, patch: Partial<GermanyDraft>) => ({
    ...sampleDraft(),
    completed: false,
    step,
    ...patch,
  });

  const score = unfinished(2, {
    common: { ...sampleDraft().common, orientationScore: 40 },
  });
  expect(reopen(score)).toMatchObject({
    step: 2,
    completed: false,
    common: { orientationScore: 40 },
  });
  expect(validateGermanyStep(score)).toEqual({
    'de-common-orientationScore': 'de.error.score',
  });

  const month = unfinished(3, {
    routes: ['R03'],
    mobility: {
      blueCard: {
        employment: [{ firstMonth: '2023-0', lastMonth: '2023-12' }],
      },
    },
  });
  expect(reopen(month)?.mobility?.blueCard?.employment?.[0].firstMonth).toBe(
    '2023-0',
  );
  expect(reopen(month)?.step).toBe(3);
  expect(validateGermanyStep(month)).toMatchObject({
    'de-route-R03-blueCard-employment-0-firstMonth': 'de.form.monthError',
  });

  // Reversed dates, negative numbers and facts after the simulation date are
  // only reported when continuing.
  for (const patch of [
    { trips: [{ departed: '2025-03-01', returned: '2025-02-01' }] },
    {
      permits: [{ kind: 'skilled' as const, from: '2022-05-23' }],
      firstEntry: '2027-01-01',
    },
    { contributionMonths: -3 },
  ])
    expect(reopen(unfinished(1, patch))).toMatchObject({ step: 1, ...patch });

  // The questionnaire reads the same draft back from the device.
  draftStorage(de, score);
  expect(de.decodeDraft(draftStorage(de).draft)).toMatchObject({
    step: 2,
    common: { orientationScore: 40 },
  });

  // A finished result with the same entry still needs correcting, and
  // malformed answers are still rejected.
  const finished = { ...score, completed: true, step: 5 };
  expect(reopen(finished)).toBeUndefined();
  expect(
    decodeGermanyDraft(
      JSON.parse(JSON.stringify(storeGermanyAnswers(finished))),
      'show-correction',
    ),
  ).toMatchObject({ completed: false, step: 2 });
  expect(
    reopen(unfinished(2, { common: { passport: 'lost' as 'valid' } })),
  ).toBeUndefined();
});

test('same-named application dates, months and § 9b period options use their own wording (review100-2 suggestions 1, 2)', () => {
  const page = (draft: Partial<GermanyDraft>, locale: 'zh-CN' | 'en') =>
    renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        {GermanySimulatePage().props.children({
          draft: { ...createGermanyDraft(today()), ...draft } as GermanyDraft,
          errors: {},
          update: () => {},
        })}
      </LocaleContext>,
    );
  const label = (html: string, id: string) =>
    html.match(new RegExp(`<label for="${id}">(.*?)</label>`))?.[1];
  const option = (html: string, id: string, value: string) =>
    html
      .match(new RegExp(`<select[^>]* id="${id}"[^>]*>(.*?)</select>`))?.[1]
      ?.match(new RegExp(`<option value="${value}"[^>]*>(.*?)</option>`))?.[1];
  const settlement = (locale: 'zh-CN' | 'en') =>
    page(
      {
        step: 3,
        routes: ['R03', 'R06', 'R18'],
        settlement: {
          euMobility: { periods: [{ kind: 'study', from: '', until: '' }] },
        },
        mobility: { freedom: { importantAbsences: [{ months: 6 }] } },
      } as Partial<GermanyDraft>,
      locale,
    );
  const citizenship = (locale: 'zh-CN' | 'en') =>
    page(
      {
        step: 4,
        routes: ['R07'],
        citizenship: { criminalRecord: { kind: 'custody', months: 2 } },
      } as Partial<GermanyDraft>,
      locale,
    );
  for (const locale of ['zh-CN', 'en'] as const) {
    const l = (zh: string, en: string) => (locale === 'en' ? en : zh);
    const route = settlement(locale);
    const nat = citizenship(locale);
    const blueDate = label(route, 'de-route-R03-blueCard-applicationOn');
    const natDate = label(nat, 'de-nat-applicationOn');
    expect(blueDate).toContain(l('蓝卡', 'Blue Card'));
    expect(natDate).toContain(l('入籍', 'naturalisation'));
    expect(
      label(route, 'de-route-R18-freedom-importantAbsences-0-months'),
    ).toBe(l('该次离德月数 *', 'Months away on this absence *'));
    expect(label(nat, 'de-nat-criminalRecord-months')).toContain(
      l('自由刑', 'prison sentences'),
    );
    const period = 'de-route-R06-euMobility-periods-0-kind';
    for (const kind of ['research', 'study', 'protection', 'higher-employment'])
      expect(option(route, period, kind)).toMatch(
        /^[^§]*(其他欧盟成员国|another member state)[^§]*§ 9b Abs\. 2 Satz 1 Nr\. 2/,
      );
    expect(option(route, period, 'study')).toContain(
      l('按一半计入', 'counts at half'),
    );
  }
});

const pathwayOf = (result: ReturnType<typeof de.run>, route: string) =>
  result.columns[0].pathways.find((pathway) => pathway.id === route);
// The same draft opened from a share link.
const shared = (draft: GermanyDraft) =>
  decodeDraft(de, encodeDraft(de, draft))!;
const envelope = (draft: unknown) =>
  btoa(JSON.stringify({ country: 'de', v: 1, draft }))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');

test('the livelihood question separates an assessment not yet made from an adverse finding, and old yes/no answers read back (recheck-83 #1)', () => {
  const base = sampleDraft();
  const answered = (
    livelihoodAuthority?: 'confirmed' | 'pending' | 'insufficient',
  ): GermanyDraft => ({
    ...base,
    common: {
      ...base.common,
      livelihoodConfirmed: undefined,
      livelihoodAuthority,
    },
  });

  // Not yet assessed: the household budget still decides (§ 9 Abs. 2 Nr. 2).
  for (const draft of [answered('pending'), shared(answered('pending'))]) {
    const result = de.run(draft, 'zh-CN');
    expect(condition(result, 'DE-R01', 'DE-C03')?.status).toBe('MET');
    expect(pathwayOf(result, 'DE-R01')).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2027-05-23',
    });
  }
  // Without a budget a pending assessment waits for confirmation.
  const noBudget = answered('pending');
  noBudget.common = { ...noBudget.common, household: undefined };
  expect(condition(de.run(noBudget, 'zh-CN'), 'DE-R01', 'DE-C03')?.status).toBe(
    'UNKNOWN',
  );
  // Only the authority's adverse finding fails the requirement.
  for (const draft of [
    answered('insufficient'),
    shared(answered('insufficient')),
  ]) {
    const result = de.run(draft, 'zh-CN');
    expect(condition(result, 'DE-R01', 'DE-C03')?.status).toBe('NOT_MET');
    expect(pathwayOf(result, 'DE-R01')?.status).toBe('NOT_MET');
  }
  expect(shared(answered('insufficient')).common?.livelihoodAuthority).toBe(
    'insufficient',
  );

  // The question offers all three answers in both languages.
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        {GermanySimulatePage().props.children({
          draft: { ...base, step: 2, completed: false },
          errors: {},
          update: () => {},
        })}
      </LocaleContext>,
    );
    const select = html.match(
      /<select[^>]* id="de-common-livelihoodAuthority"[^>]*>(.*?)<\/select>/,
    )?.[1];
    for (const option of ['confirmed', 'pending', 'insufficient'] as const)
      expect(select?.replace(' selected=""', '')).toContain(
        `<option value="${option}">${t(`de.option.livelihood-${option}`, locale)}</option>`,
      );
  }

  // Earlier drafts and links stored a yes/no answer. "Yes" keeps its meaning;
  // "no" could mean either, so it reads back unanswered.
  const stored = storeGermanyAnswers(base) as GermanyDraft;
  const legacy = (livelihoodConfirmed: boolean | null) => ({
    ...stored,
    common: {
      ...stored.common,
      livelihoodAuthority: undefined,
      livelihoodConfirmed,
    },
  });
  const yes = decodeGermanyDraft(legacy(true));
  expect(yes?.common?.livelihoodAuthority).toBe('confirmed');
  expect(yes?.common).not.toHaveProperty('livelihoodConfirmed');
  for (const value of [false, null]) {
    for (const draft of [
      decodeGermanyDraft(legacy(value)),
      decodeDraft(de, envelope(legacy(value))),
    ]) {
      expect(draft?.common?.livelihoodAuthority).toBeUndefined();
      expect(draft?.common).not.toHaveProperty('livelihoodConfirmed');
      const result = de.run(draft!, 'zh-CN');
      expect(condition(result, 'DE-R01', 'DE-C03')?.status).toBe('MET');
      expect(pathwayOf(result, 'DE-R01')).toMatchObject({
        status: 'FUTURE',
        earliestDate: '2027-05-23',
      });
    }
  }
});

test('a passed LiD score is not overridden by a pending alternative proof in the questionnaire or a share (recheck-83 #2)', () => {
  const base = sampleDraft();
  const draft: GermanyDraft = {
    ...base,
    simulationDate: '2027-06-01',
    common: {
      ...base.common,
      orientationScore: 20,
      knowledgeEvidence: 'pending',
    },
  };
  for (const answers of [draft, shared(draft)]) {
    const result = de.run(answers, 'zh-CN');
    expect(condition(result, 'DE-R01', 'DE-C09')?.status).toBe('MET');
    expect(pathwayOf(result, 'DE-R01')).toMatchObject({
      status: 'MET',
      earliestDate: '2027-06-01',
    });
  }
});

test('the What-if date stops adding Blue Card months once the last card has expired without renewal (recheck-83 #3)', () => {
  // AufenthG § 51 Abs. 1 Nr. 1 (SRC-100): a title ends when it expires.
  const blue = (
    permit: Partial<NonNullable<GermanyDraft['permits']>[number]>,
  ) =>
    ({
      ...sampleDraft(),
      routes: ['R03'],
      permits: [
        {
          kind: 'blue-card',
          from: '2025-03-01',
          to: '2026-12-05',
          renewing: false,
          ...permit,
        },
      ],
      blueCardEmploymentMonths: 20,
      mobility: { blueCard: { language: 'B1' } },
    }) as GermanyDraft;
  const at = (draft: GermanyDraft, date: string) =>
    de.whatif.apply(draft, {
      ...de.whatif.initial(draft),
      simulationDate: date,
    });

  const expired = at(blue({}), '2026-12-23');
  expect(expired.blueCardEmploymentMonths).toBe(20);
  expect(
    condition(de.run(expired, 'zh-CN'), 'DE-R03', 'DE-C19-months')?.status,
  ).toBe('NOT_MET');
  // A renewal applied for before expiry keeps the card in force (§ 81 Abs. 4).
  expect(
    at(blue({ renewing: true }), '2026-12-23').blueCardEmploymentMonths,
  ).toBe(21);
  // Months are counted only while the card was held.
  expect(
    at(blue({ to: '2027-02-10' }), '2027-06-01').blueCardEmploymentMonths,
  ).toBe(22);
});

test('an open-ended Blue Card contract can be confirmed directly, and earlier contract months read back (recheck-83 #4)', () => {
  const base: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R03'],
    permits: [{ kind: 'blue-card', from: '2025-03-01' }],
    blueCardEmploymentMonths: 30,
    mobility: {
      blueCard: {
        cardHeldAtDecision: true,
        language: 'B1',
        countableAnnualGross: 60000,
        contractMonths: 12,
        jobInGermanyMatchesQualification: true,
        requiredLicencesHeld: true,
        genuineEmployment: true,
        noExclusionUnder19f: true,
        jobChangeDecision: 'clear',
      },
    },
  };
  const job = (draft: GermanyDraft) =>
    condition(de.run(draft, 'zh-CN'), 'DE-R03', 'DE-C21-job')?.status;
  expect(job(base)).toBe('MET');
  const openEnded: GermanyDraft = {
    ...base,
    mobility: {
      blueCard: {
        ...base.mobility?.blueCard,
        contractMonths: undefined,
        openEndedContract: true,
      },
    },
  };
  expect(job(openEnded)).toBe('MET');
  expect(job(shared(openEnded))).toBe('MET');
  expect(shared(openEnded).mobility?.blueCard?.openEndedContract).toBe(true);
  // Old drafts only had months; they read back unchanged.
  const old = decodeGermanyDraft(
    JSON.parse(JSON.stringify(storeGermanyAnswers(base))),
  );
  expect(old?.mobility?.blueCard?.contractMonths).toBe(12);
  expect(old?.mobility?.blueCard?.openEndedContract).toBeUndefined();
  expect(job(old!)).toBe('MET');
  for (const locale of ['zh-CN', 'en'] as const)
    expect(t('de.field.openEndedContract', locale)).toContain('18g');
});

test('the long-residence exemption names the expulsion interests § 51 Abs. 2 actually lists (recheck-83 risk 3)', () => {
  // AufenthG § 51 Abs. 2 Sätze 1–2 (SRC-100): § 54 Abs. 1 Nr. 2–5 or Abs. 2 Nr. 5–7.
  for (const locale of ['zh-CN', 'en'] as const) {
    const text = t('de.field.noDisqualifyingExpulsionInterest', locale);
    expect(text).toContain('Abs. 2 Nr. 5–7');
    expect(text).not.toContain('Nr. 1–7');
  }
});

test('malformed drafts do not reach the engine and shares carry only questionnaire answers (recheck-83 risks 1, 2)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });

  // A legacy draft whose trip cannot be read keeps the trips unanswered
  // instead of confirming that there were none.
  const legacy = decodeDraft(
    de,
    envelope({
      simulationDate: '2026-11-23',
      firstEntry: '2023-01-10',
      settlementRoute: 'blue-card',
      naturalisationRoute: 'general',
      permits: [{ kind: 'blue-card', from: '2023-01-10' }],
      trips: [
        { departed: '2024-05-01', returned: '2024-05-15' },
        { departed: '2025-02-01', returned: '2025-13-40' },
      ],
      contributionMonths: 34,
    }),
  );
  expect(legacy?.trips).toBeUndefined();
  expect(legacy?.permits).toEqual([{ kind: 'blue-card', from: '2023-01-10' }]);

  // A local draft whose completion flag is not a boolean does not run.
  const draft = sampleDraft();
  storage.set(
    'de-immigration-draft-v1',
    JSON.stringify({ ...storeGermanyAnswers(draft), completed: 'false' }),
  );
  expect(readPageResult(de, 'zh-CN').result).toBeUndefined();
  storage.set(
    'de-immigration-draft-v1',
    JSON.stringify(storeGermanyAnswers(draft)),
  );
  expect(readPageResult(de, 'zh-CN').result).toBeDefined();

  // Extra top-level fields in an imported link are not shared again.
  const imported = decodeDraft(
    de,
    envelope({ ...storeGermanyAnswers(draft), injected: 'x' }),
  );
  expect(imported).not.toHaveProperty('injected');
  const again = JSON.parse(
    atob(encodeDraft(de, imported!).replaceAll('-', '+').replaceAll('_', '/')),
  );
  expect(again.draft).not.toHaveProperty('injected');
  expect(de.run(imported!, 'zh-CN')).toEqual(de.run(draft, 'zh-CN'));
});

test('the What-if date reads the Blue Card expiry from the per-document review as the engine does (review126-1 #1)', () => {
  // AufenthG § 51 Abs. 1 Nr. 1 (SRC-100); the engine merges the timeline row
  // and the per-document review of the same card.
  const draft: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R03'],
    permits: [{ kind: 'blue-card', from: '2025-03-01' }],
    blueCardEmploymentMonths: 20,
    mobility: {
      titles: [
        {
          kind: 'blue-card',
          validTo: '2026-12-05',
          continuingUnder81: false,
          noOtherLossEvent: true,
          trips: [],
        },
      ],
      blueCard: { language: 'B1' },
    },
  };
  for (const from of [draft, shared(draft)]) {
    const later = de.whatif.apply(from, {
      ...de.whatif.initial(from),
      simulationDate: '2026-12-23',
    });
    expect(later.blueCardEmploymentMonths).toBe(20);
    const result = de.run(later, 'zh-CN');
    expect(condition(result, 'DE-R03', 'DE-C19-months')?.status).toBe(
      'NOT_MET',
    );
  }
});

test('an earlier "no" to the narrowed expulsion question reads back unanswered; "yes" is kept (review126-1 risk 1)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const draft: GermanyDraft = { ...sampleDraft(), routes: ['R00'], step: 1 };
  const stored = storeGermanyAnswers(draft) as GermanyDraft;
  const legacy = (noListedExpulsionInterest: boolean | null) => ({
    ...stored,
    mobility: {
      ...stored.mobility,
      titles: stored.mobility!.titles!.map((title) => ({
        ...title,
        noListedExpulsionInterest,
      })),
    },
  });
  const read = (value: boolean | null) => {
    storage.set('de-immigration-draft-v1', JSON.stringify(legacy(value)));
    return [
      draftStorage(de).draft!.mobility?.titles?.[0],
      decodeDraft(de, envelope(legacy(value)))?.mobility?.titles?.[0],
    ];
  };
  for (const title of read(true)) {
    expect(title?.noDisqualifyingExpulsionInterest).toBe(true);
    expect(title).not.toHaveProperty('noListedExpulsionInterest');
  }
  for (const value of [false, null])
    for (const title of read(value)) {
      expect(title?.noDisqualifyingExpulsionInterest).toBeUndefined();
      expect(title).not.toHaveProperty('noListedExpulsionInterest');
    }
});

test('a legacy permit with an unreadable expiry leaves the permits unanswered (review126-1 risk 2)', () => {
  const legacy = decodeDraft(
    de,
    envelope({
      simulationDate: '2026-11-23',
      firstEntry: '2023-01-10',
      settlementRoute: 'blue-card',
      naturalisationRoute: 'general',
      permits: [{ kind: 'blue-card', from: '2023-01-10', to: 42 }],
      trips: [],
    }),
  );
  expect(legacy?.permits).toBeUndefined();
  expect(
    condition(de.run(legacy!, 'zh-CN'), 'DE-R03', 'DE-C19')?.status,
  ).not.toBe('MET');
});

test('only the questionnaire answer format is accepted and shared (review126-1 risk 3)', () => {
  const stored = storeGermanyAnswers(sampleDraft()) as Record<string, unknown>;
  // Without pending null answers an unknown format would otherwise pass.
  const plain = JSON.parse(JSON.stringify(sampleDraft()));
  for (const answerFormat of [{ injected: 'x' }, 'other']) {
    expect(
      decodeDraft(de, envelope({ ...plain, answerFormat })),
    ).toBeUndefined();
    expect(decodeGermanyDraft({ ...plain, answerFormat })).toBeUndefined();
  }
  const imported = decodeDraft(de, envelope(stored))!;
  const again = JSON.parse(
    atob(encodeDraft(de, imported).replaceAll('-', '+').replaceAll('_', '/')),
  );
  expect(again.draft.answerFormat).toBe('explicit');
});

test('a renewal confirmed only for the original date does not add Blue Card months on a later date (review126-2)', () => {
  // AufenthG § 81 Abs. 4 (SRC-100): continuation confirmed as of the
  // questionnaire date is open again on another date.
  const draft: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R03'],
    permits: [{ kind: 'blue-card', from: '2025-03-01', to: '2026-11-15' }],
    blueCardEmploymentMonths: 20,
    mobility: {
      titles: [
        {
          kind: 'blue-card',
          continuingUnder81: true,
          noOtherLossEvent: true,
          trips: [],
        },
      ],
      blueCard: { language: 'B1' },
    },
  };
  for (const from of [draft, shared(draft)]) {
    const later = de.whatif.apply(from, {
      ...de.whatif.initial(from),
      simulationDate: '2026-12-23',
    });
    expect(later.blueCardEmploymentMonths).toBe(20);
    expect(
      condition(de.run(later, 'zh-CN'), 'DE-R03', 'DE-C19-months')?.status,
    ).toBe('NOT_MET');
  }
});

storedReadbackCases(de, sampleDraft, {
  'the trips list is an object': (draft) => {
    draft.trips = {};
  },
  'a route is unknown': (draft) => {
    draft.routes = ['R01', 'R99'];
  },
  // Task 140 (merged from main): the § 35a bar kind takes listed values only.
  'the naturalisation bar kind is unknown': (draft) => {
    draft.citizenship = {
      ...(draft.citizenship as object),
      naturalisationBar: { kind: 'x' },
    };
  },
});

test('a protection answer on a permit row that is not protection is not shared (task 140, shared readback)', () => {
  const draft = sampleDraft();
  draft.permits = [
    { kind: 'skilled', from: '2022-05-23', internationalProtection: true },
  ];
  const link = Buffer.from(encodeDraft(de, draft), 'base64url').toString();
  expect(link).not.toContain('internationalProtection');
});

test('the § 35a bar and the § 9b Abs. 1 Satz 5 trip answer read back; earlier drafts and shares keep their meaning (task 140)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const before: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R06', 'R07'],
    firstEntry: '2021-05-01',
    permits: [{ kind: 'protection', from: '2021-05-01' }],
    trips: [{ departed: '2026-07-01', returned: '2026-07-20' }],
    mobility: {
      titles: [
        {
          kind: 'protection',
          validTo: '2027-04-30',
          noOtherLossEvent: true,
          trips: [],
        },
      ],
    },
  };
  const pathway = (draft: GermanyDraft, id: string) =>
    de.run(draft, 'zh-CN').columns[0].pathways.find((p) => p.id === id)!;
  const bar = (draft: GermanyDraft) =>
    pathway(draft, 'DE-R07').checks.find((c) => c.id === 'DE-C53-bar');

  // A share from before the questions: both answers read back unanswered;
  // where the missing trip answer could change the date the result is open
  // (review140-1 #5).
  const old = decodeDraft(
    de,
    envelope({ ...storeGermanyAnswers(before), trips: before.trips }),
  );
  expect(old?.trips).toEqual(before.trips);
  expect(old?.citizenship?.naturalisationBar).toBeUndefined();
  expect(bar(old!)?.status).toBe('UNKNOWN');
  const oldTime = pathway(old!, 'DE-R06').checks.find((c) => c.id === 'DE-C28');
  expect(oldTime?.status).toBe('UNKNOWN');
  expect(oldTime?.pendingDetails).toContain('PD-157');

  // An unanswered trip question is stored as pending and reads back unset.
  draftStorage(de, before);
  const raw = JSON.parse(storage.get('de-immigration-draft-v1')!);
  expect(raw.trips[0].foundWithoutRightElsewhere).toBeNull();
  expect(draftStorage(de).draft?.trips).toEqual(before.trips);

  // Explicit answers: refugee status and no finding keep the count.
  const no: GermanyDraft = {
    ...before,
    permits: [
      { kind: 'protection', from: '2021-05-01', internationalProtection: true },
    ],
    trips: [{ ...before.trips![0], foundWithoutRightElsewhere: false }],
  };
  expect(
    pathway(decodeDraft(de, encodeDraft(de, no))!, 'DE-R06').checks.find(
      (c) => c.id === 'DE-C28',
    )?.status,
  ).toBe('MET');
  const answered: GermanyDraft = {
    ...no,
    trips: [{ ...before.trips![0], foundWithoutRightElsewhere: true }],
    citizenship: {
      naturalisationBar: { kind: 'deception-finding', eventOn: '2026-02-01' },
    },
  };
  const shared = decodeDraft(de, encodeDraft(de, answered));
  expect(shared?.trips).toEqual(answered.trips);
  expect(shared?.citizenship?.naturalisationBar).toEqual(
    answered.citizenship!.naturalisationBar,
  );
  expect(bar(shared!)?.status).toBe('NOT_MET');
  expect(bar(shared!)?.explanation).toContain('2036-02-02');
  const time = pathway(shared!, 'DE-R06').checks.find((c) => c.id === 'DE-C28');
  expect(time?.status).toBe('NOT_MET');
  expect(
    bar({
      ...answered,
      citizenship: { naturalisationBar: { kind: 'none' } },
    })?.status,
  ).toBe('MET');
});

test('What-if before a § 35a decision shows it as not yet made (review140-1 #6)', () => {
  const draft: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R07'],
    citizenship: {
      naturalisationBar: { kind: 'deception-finding', eventOn: '2026-03-10' },
    },
  };
  for (const simulationDate of ['2025-12-23', '2026-03-09']) {
    const knobs = { ...de.whatif.initial(draft), simulationDate };
    const after = de.whatif.apply(draft, knobs);
    expect(de.whatif.validate(after, knobs), simulationDate).toEqual({});
    const bar = de
      .run(after, 'zh-CN')
      .columns[0].pathways[0].checks.find((c) => c.id === 'DE-C53-bar');
    expect(bar?.status ?? 'absent', simulationDate).toBe(
      simulationDate < '2025-12-24' ? 'absent' : 'MET',
    );
  }
  const knobs = { ...de.whatif.initial(draft), simulationDate: '2026-03-10' };
  expect(
    de
      .run(de.whatif.apply(draft, knobs), 'zh-CN')
      .columns[0].pathways[0].checks.find((c) => c.id === 'DE-C53-bar')?.status,
  ).toBe('NOT_MET');
});

test('the § 35a questions ask for the formal decision and the latest event (review140-1 #2, risk 2)', () => {
  for (const locale of ['zh-CN', 'en'] as const) {
    expect(t('de.option.deception-finding', locale)).toContain(
      '§ 35a Satz 1 Nr. 2',
    );
    expect(t('de.option.withdrawal-final', locale)).toContain('§ 35');
  }
  expect(t('de.field.eventOn', 'zh-CN')).toContain('最近一次');
  expect(t('de.field.eventOn', 'en')).toContain('latest');
});

// review140-2 #3: each § 35a document opens its own official file.
test('the § 35a sources link the law, the correction and the committee report separately on the result and policy pages', () => {
  const urls = {
    law: 'https://www.recht.bund.de/bgbl/1/2025/364/regelungstext.pdf?__blob=publicationFile',
    correction:
      'https://www.recht.bund.de/bgbl/1/2026/49/regelungstext.pdf?__blob=publicationFile#page=1',
    report: 'https://dserver.bundestag.de/btd/21/030/2103079.pdf#page=11',
  };
  const link = (html: string, label: string) =>
    [...html.matchAll(/<a href="([^"]+)"[^>]*>([^<]*)<\/a>/g)]
      .filter(([, , text]) => text.includes(label))
      .map(([, href]) => href);
  const draft: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R07'],
    citizenship: { naturalisationBar: { kind: 'none' } },
  };
  const result = renderToStaticMarkup(
    <ResultView country={de} result={de.run(draft, 'zh-CN')} draft={draft} />,
  );
  const policy = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'zh-CN', setLocale: () => {} }}>
      <GermanyPolicyPage />
    </LocaleContext>,
  );
  for (const html of [result, policy]) {
    expect(link(html, 'BT-Drs. 21/3079')).toEqual(
      expect.arrayContaining([urls.report]),
    );
    expect(new Set(link(html, 'BT-Drs. 21/3079'))).toEqual(
      new Set([urls.report]),
    );
    expect(link(html, 'BGBl. 2026 I Nr. 49')).toEqual(
      expect.arrayContaining([urls.correction]),
    );
    expect(new Set(link(html, 'BGBl. 2026 I Nr. 49'))).toEqual(
      new Set([urls.correction]),
    );
    expect(new Set(link(html, 'BGBl. 2025 I Nr. 364'))).toEqual(
      new Set([`${urls.law}#page=3`, `${urls.law}#page=4`]),
    );
  }
});

// Task 155: the policy page cites the federal guidance and the two state
// parliaments for the Nr. 1a declaration, without a question by state.
test('the policy page lists the standard needs under both livelihood rules', () => {
  const [rules] = Object.values(de.policy.rules);
  for (const id of ['DE-C03', 'DE-C49']) {
    const rule = rules.find((item) => item.id === id);
    expect(rule?.sources, id).toEqual(
      expect.arrayContaining(germanyFull2026_11.values.monthlyNeeds.sources),
    );
    expect(rule?.pendingDetails, id).toContain('PD-341');
  }
});

test('the policy page cites the Israel recognition sources for DE-C48 (task 155)', () => {
  const policy = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
      <GermanyPolicyPage />
    </LocaleContext>,
  );
  const rule = policy
    .split('data-rule="DE-C48"')[1]
    .split('data-rule="DE-C49"')[0];
  // Each parliamentary record links to its own document.
  expect(rule).toContain(
    'href="https://www.landtag.sachsen-anhalt.de/fileadmin/files/drs/wp8/drs/d3609aan.pdf#page=1"',
  );
  expect(rule).toContain(
    'href="https://www.landtag.sachsen-anhalt.de/fileadmin/files/plenum/wp8/058stzg.pdf#page=28"',
  );
  expect(rule).toContain(
    'href="https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/18.pdf#page=60"',
  );
  expect(rule).toContain(
    'href="https://www.parlamentsdokumentation.brandenburg.de/parladoku/w8/plpr/19.pdf#page=33"',
  );
  expect(rule).toContain('Nr. 10.1.1 Rdn. 44 (p54)');
  expect(rule).toContain('SRC-657');
  expect(rule).toContain('SRC-658');
  expect(rule).toContain('PD-525');
  expect(policy).toContain('early June 2025');
  expect(policy).toContain(
    'The exact date, written form and treatment of refusals remain unconfirmed',
  );
  expect(policy).toContain('The city of Neuss');
});

test('the existing German declaration question explains Israel and still reads old answers (task 155)', () => {
  const page = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
      {GermanySimulatePage().props.children({
        draft: { ...sampleDraft(), routes: ['R07'], step: 4 },
        errors: {},
        update: () => {},
      })}
    </LocaleContext>,
  );
  // The hint of the declaration question on the citizenship step.
  const html = page.match(
    /<p id="de-nat-historicalResponsibilityDeclaration-hint"[^>]*>(.*?)<\/p>/,
  )![1];
  expect(html).toContain('recognition of Israel’s security and right to exist');
  expect(html).toContain('peaceful coexistence among peoples');
  expect(html).toContain('prohibition on waging a war of aggression');
});

test.each(['R07', 'R08', 'R16'] as const)(
  'preserves DE-C48 for older %s drafts and shares (review155-1 #1)',
  (route) => {
    const check = (draft: GermanyDraft) =>
      de
        .run(draft, 'en')
        .columns[0].pathways[0].checks.find(({ id }) => id === 'DE-C48');
    for (const simulationDate of ['2024-06-26', '2024-06-27', '2026-11-23']) {
      const old: GermanyDraft = {
        ...sampleDraft(),
        routes: [route],
        simulationDate,
        citizenship: {
          canActWithoutGuardian: true,
          constitutionalAndLoyaltyDeclaration: true,
          historicalResponsibilityDeclaration: true,
        },
      };
      expect(
        citizenshipSectionsFor(old.routes, old).natIdentity,
      ).toContainEqual(
        expect.objectContaining({
          name: 'historicalResponsibilityDeclaration',
        }),
      );
      for (const [answer, status] of [
        [true, 'MET'],
        [false, 'NOT_MET'],
        [undefined, 'UNKNOWN'],
      ] as const) {
        old.citizenship!.historicalResponsibilityDeclaration = answer;
        // The older encoder included all common citizenship answers on these routes.
        const oldLink = encodeDraft(
          { id: de.id, version: de.version, decodeDraft: de.decodeDraft },
          old,
        );
        const loaded = restoreStoredGermanyDraft(old)!;
        const linked = decodeDraft(de, oldLink)!;
        expect(loaded.citizenship?.historicalResponsibilityDeclaration).toBe(
          answer,
        );
        expect(linked.citizenship?.historicalResponsibilityDeclaration).toBe(
          answer,
        );
        expect(check(loaded)?.status).toBe(status);
        expect(check(linked)?.status).toBe(status);
        expect(
          decodeDraft(de, encodeDraft(de, linked))?.citizenship
            ?.historicalResponsibilityDeclaration,
        ).toBe(answer);
      }
    }
  },
);

test('filters DE-C48 answers when only a non-assessing route is selected (review155-1 #1)', () => {
  const draft: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R17'],
    citizenship: { historicalResponsibilityDeclaration: true },
  };
  expect(
    citizenshipSectionsFor(draft.routes, draft).natIdentity,
  ).not.toContainEqual(
    expect.objectContaining({ name: 'historicalResponsibilityDeclaration' }),
  );
  expect(activeGermanyAnswers(draft).citizenship).not.toHaveProperty(
    'historicalResponsibilityDeclaration',
  );
  expect(
    decodeDraft(de, encodeDraft(de, draft))?.citizenship,
  ).not.toHaveProperty('historicalResponsibilityDeclaration');
  expect(
    de.run(draft, 'en').columns[0].pathways[0].checks.map(({ id }) => id),
  ).not.toContain('DE-C48');
});

test.each([
  ['2010-11-24', true, false, 'MET'],
  ['2010-11-23', true, true, 'NOT_MET'],
  ['1990-06-20', false, false, 'MET'],
  [undefined, undefined, true, 'UNKNOWN'],
] as const)(
  'R16 asks and shares the declaration only when capacity is possible (%s, review155-2)',
  (birthDate, canActWithoutGuardian, visible, status) => {
    const draft: GermanyDraft = {
      ...sampleDraft(),
      routes: ['R16'],
      birthDate,
      citizenship: {
        canActWithoutGuardian,
        representedByLaw: true,
        constitutionalAndLoyaltyDeclaration: true,
        historicalResponsibilityDeclaration: false,
      },
    };
    expect(
      citizenshipSectionsFor(draft.routes, draft).natIdentity.some(
        ({ name }) => name === 'historicalResponsibilityDeclaration',
      ),
    ).toBe(visible);
    const linked = decodeDraft(de, encodeDraft(de, draft))!;
    expect(linked.citizenship?.historicalResponsibilityDeclaration).toBe(
      visible ? false : undefined,
    );
    for (const scenario of [draft, linked]) {
      expect(
        de
          .run(scenario, 'en')
          .columns[0].pathways[0].checks.find(({ id }) => id === 'DE-C48')
          ?.status,
      ).toBe(status);
    }
  },
);
