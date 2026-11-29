import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import * as engine from '@uk-immigration/engine';
import type { ImmigrationEpisode } from '@uk-immigration/engine';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import { readPageResult } from '../lib/page-result';
import { createDraft, draftReducer, type Draft } from '../lib/questionnaire';
import { decodeDraft, encodeDraft } from '../lib/share';
import { draftStorage, loadScenario, readScenarios } from '../lib/storage';
import { ukModule as uk } from '../lib/uk-module';
import { germanyModule as de } from '../lib/germany-module';
import { spainModule as es } from '../lib/spain-module';

const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const DRAFT = 'uk-immigration-draft-v1';
const SCENARIOS = 'uk-immigration-scenarios-v1';
const answered = () =>
  ({ criminality: 'no', breach: 'no', debt: 'no' }) as Draft['screening'];
const episode = (patch: Partial<ImmigrationEpisode>): ImmigrationEpisode => ({
  route: 'SKILLED_WORKER',
  role: 'MAIN',
  validFrom: '2021-01-01',
  validTo: '2031-01-01',
  ...patch,
});

// A finished Skilled Worker questionnaire.
function swDraft(): Draft {
  const draft = createDraft();
  const dated = draftReducer(draft, { type: 'date', date: '2026-11-28' });
  return {
    ...dated,
    completed: true,
    step: 8,
    screening: answered(),
    timeline: {
      ...dated.timeline,
      dateOfBirth: '1991-08-19',
      nationality: 'CHN',
      episodes: [episode({ salary: 55000, socCode: '2134' })],
      absences: [{ from: '2022-01-01', to: '2022-01-10' }],
    },
  };
}

// A finished questionnaire of a Skilled Worker partner with the principal.
function dependantDraft(): Draft {
  const draft = swDraft();
  return {
    ...draft,
    timeline: {
      ...draft.timeline,
      episodes: [episode({ role: 'DEPENDANT', dependantOf: 'PARTNER' })],
    },
    principal: { ...swDraft().timeline, dateOfBirth: '1980-02-03' },
    principalScreening: answered(),
    principalCompleted: true,
  };
}

const json = (encoded: string) =>
  Buffer.from(encoded, 'base64url').toString('utf8');

test('opening your own UK link keeps income the questionnaire currently hides (review129-1 #1)', () => {
  const draft = swDraft();
  draft.timeline.incomeYears = draft.timeline.incomeYears.map((row) =>
    row.taxYear === '2025-26' ? { ...row, earnings: 43210 } : row,
  );
  const local = {
    ...draftReducer(draft, { type: 'date', date: '2025-11-28' }),
    completed: true,
  };
  draftStorage(uk, local);
  const page = readPageResult(uk, 'en', encodeDraft(uk, local));
  expect(page.result).toBeDefined();
  const back = draftReducer(draftStorage(uk).draft!, {
    type: 'date',
    date: '2026-11-28',
  });
  expect(
    back.timeline.incomeYears.find((row) => row.taxYear === '2025-26')
      ?.earnings,
  ).toBe(43210);
});

// Every conditionally shown UK answer: hidden, it stays out of links and the
// engine request; shown, it is kept (review129-1 #2).
const MARK = '1980-02-03';
const conditional: [
  string,
  marker: string,
  hidden: () => Draft,
  shown: (() => Draft) | undefined,
][] = [
  [
    'the principal once the applicant is a main applicant',
    MARK,
    () => ({ ...dependantDraft(), timeline: swDraft().timeline }),
    dependantDraft,
  ],
  [
    "the principal's breaches when they answered no breach",
    '2017-07-08',
    () => {
      const draft = dependantDraft();
      draft.principal!.immigrationBreaches = [
        { type: 'OVERSTAYING', date: '2017-07-08' },
      ];
      return draft;
    },
    () => {
      const draft = dependantDraft();
      draft.principalScreening!.breach = 'yes';
      draft.principal!.immigrationBreaches = [
        { type: 'OVERSTAYING', date: '2017-07-08' },
      ];
      return draft;
    },
  ],
  [
    'asylum support repayment without a protection route',
    'OUTSTANDING',
    () => {
      const draft = swDraft();
      draft.timeline.asylumSupportRepayment = 'OUTSTANDING';
      return draft;
    },
    () => {
      const draft = swDraft();
      draft.timeline.episodes = [episode({ route: 'CORE_PROTECTION' })];
      draft.timeline.asylumSupportRepayment = 'OUTSTANDING';
      return draft;
    },
  ],
  [
    'a revoked protection status off protection',
    'protectionStatusRevoked',
    () => {
      const draft = swDraft();
      draft.timeline.protectionStatusRevoked = true;
      return draft;
    },
    () => {
      const draft = swDraft();
      draft.timeline.episodes = [episode({ route: 'CORE_PROTECTION' })];
      draft.timeline.protectionStatusRevoked = true;
      return draft;
    },
  ],
  ...(['cashSavings', 'partnerSpecifiedBenefit'] as const).map(
    (key) =>
      [
        `${key} outside the five-year partner route`,
        key,
        () => {
          const draft = swDraft();
          Object.assign(draft.timeline, {
            [key]: key === 'cashSavings' ? 7654321 : true,
          });
          return draft;
        },
        () => {
          const draft = swDraft();
          draft.timeline.episodes = [
            episode({
              route: 'FAMILY_PARTNER_OR_PARENT',
              familyPermission: 'PARTNER_FIVE_YEAR',
            }),
          ];
          Object.assign(draft.timeline, {
            [key]: key === 'cashSavings' ? 7654321 : true,
          });
          return draft;
        },
      ] as (typeof conditional)[number],
  ),
  [
    'breaches when the breach question is no',
    '2019-03-04',
    () => {
      const draft = swDraft();
      draft.timeline.immigrationBreaches = [
        { type: 'OVERSTAYING', date: '2019-03-04' },
      ];
      return draft;
    },
    () => {
      const draft = swDraft();
      draft.screening.breach = 'yes';
      draft.timeline.immigrationBreaches = [
        { type: 'OVERSTAYING', date: '2019-03-04' },
      ];
      return draft;
    },
  ],
  [
    'Article 31 for a breach other than illegal entry',
    'article31',
    () => {
      const draft = swDraft();
      draft.screening.breach = 'yes';
      draft.timeline.immigrationBreaches = [
        { type: 'OVERSTAYING', date: '2019-03-04', article31: true },
      ];
      return draft;
    },
    () => {
      const draft = swDraft();
      draft.screening.breach = 'yes';
      draft.timeline.immigrationBreaches = [
        { type: 'ILLEGAL_ENTRY', date: '2019-03-04', article31: true },
      ];
      return draft;
    },
  ],
  [
    "settlement on the applicant's own timeline",
    '2018-05-06',
    () => {
      const draft = swDraft();
      draft.timeline.settled = { date: '2018-05-06', route: 'SKILLED_WORKER' };
      return draft;
    },
    () => {
      const draft = dependantDraft();
      draft.principal!.settled = {
        date: '2018-05-06',
        route: 'SKILLED_WORKER',
      };
      return draft;
    },
  ],
  [
    'the obsolete protection screening answer',
    '"protection":',
    () => {
      const draft = swDraft();
      draft.screening.protection = 'yes';
      return draft;
    },
    undefined,
  ],
  ...(
    [
      ['dependantOf', 'PARENT', {}, { role: 'DEPENDANT' }],
      [
        'dependantOf',
        'RELATIVE',
        { role: 'DEPENDANT' },
        { role: 'DEPENDANT', route: 'HONG_KONG_BNO' },
      ],
      ['globalTalentEndorsement', 'PRIZE', {}, { route: 'GLOBAL_TALENT' }],
      [
        'globalTalentCriteria',
        'EXCEPTIONAL_PROMISE',
        { route: 'GLOBAL_TALENT', globalTalentEndorsement: 'RESEARCH_BODY' },
        { route: 'GLOBAL_TALENT', globalTalentEndorsement: 'TECH_NATION' },
      ],
      [
        'familyPermission',
        'PARTNER_TEN_YEAR',
        {},
        { route: 'FAMILY_PARTNER_OR_PARENT' },
      ],
      [
        'innovatorSettlementEndorser',
        'LEGACY_SAME',
        {},
        { route: 'INNOVATOR_FOUNDER' },
      ],
      [
        'innovatorSettlementCriteria',
        ['EXPORT_REVENUE'],
        { route: 'INNOVATOR_FOUNDER', role: 'DEPENDANT' },
        { route: 'INNOVATOR_FOUNDER' },
      ],
      [
        'privateLifeRoute',
        'YOUNG_ADULT',
        {},
        { route: 'FAMILY_AND_PRIVATE_LIFE' },
      ],
      [
        'resettlementScheme',
        'OTHER_DESIGNATED',
        {},
        { route: 'SAFE_AND_LEGAL' },
      ],
      [
        'sustainedActivity',
        'TRAINING',
        {},
        { route: 'PROTECTION_WORK_AND_STUDY' },
      ],
      ['socCode', '9876', { route: 'GLOBAL_TALENT' }, {}],
      ['salary', 98765, { route: 'GLOBAL_TALENT' }, {}],
      ['immigrationSalaryList', true, { role: 'DEPENDANT' }, {}],
    ] as const
  ).map(
    ([key, value, hidden, shown]) =>
      [
        `the episode's ${key} (${JSON.stringify(hidden)})`,
        typeof value === 'boolean'
          ? key
          : typeof value === 'number'
            ? String(value)
            : JSON.stringify(value).slice(1, -1),
        () => {
          const draft = swDraft();
          draft.timeline.episodes = [
            episode({
              ...hidden,
              socCode: undefined,
              salary: undefined,
              [key]: value,
            }),
          ];
          return draft;
        },
        () => {
          const draft = swDraft();
          draft.timeline.episodes = [
            episode({
              ...shown,
              socCode: undefined,
              salary: undefined,
              [key]: value,
            }),
          ];
          return draft;
        },
      ] as (typeof conditional)[number],
  ),
];

test.each(conditional)(
  'a hidden UK answer stays out of the link and the engine: %s',
  (_, marker, hidden, shown) => {
    const evaluate = vi.spyOn(engine, 'evaluate');
    const draft = hidden();
    expect(json(encodeDraft(uk, draft))).not.toContain(marker);
    uk.run(draft, 'en');
    uk.principal?.(draft, 'en');
    expect(JSON.stringify(evaluate.mock.calls)).not.toContain(marker);
    if (shown) expect(json(encodeDraft(uk, shown()))).toContain(marker);
  },
);

test('a UK scenario with a blank debt answer is neither assessed nor loaded over the current draft (review129-1 #3)', () => {
  const run = vi.spyOn(uk, 'run');
  const current = swDraft();
  draftStorage(uk, current);
  const before = storage.get(DRAFT);
  const blank = swDraft();
  blank.screening.debt = '';
  storage.set(
    SCENARIOS,
    JSON.stringify([
      { id: 'a', name: 'A', savedAt: '2026-11-29', draft: blank },
    ]),
  );
  const [scenario] = readScenarios(uk).scenarios;
  expect(scenario.invalid).toBe(true);
  expect(loadScenario(uk, scenario)).toBeUndefined();
  expect(storage.get(DRAFT)).toBe(before);
  // A saved comparison (marked unfinished) with the blank answer is not previewed.
  expect(
    readPageResult(uk, 'en', { ...blank, completed: false }, 'preview'),
  ).toEqual({});
  expect(run).not.toHaveBeenCalled();
});

test('a finished UK dependant needs the principal screening and completion (review129-1 #4)', () => {
  const run = vi.spyOn(uk, 'run');
  const missing = dependantDraft();
  delete missing.principalScreening;
  expect(uk.decodeDraft(missing)).toBeUndefined();
  expect(readPageResult(uk, 'en', encodeDraft(uk, missing))).toEqual({});
  const blank = dependantDraft();
  blank.principalScreening!.debt = '';
  expect(readPageResult(uk, 'en', encodeDraft(uk, blank))).toEqual({});
  expect(run).not.toHaveBeenCalled();
  storage.set(DRAFT, JSON.stringify(blank));
  expect(draftStorage(uk).draft).toMatchObject({
    completed: false,
    step: 9,
    principalCompleted: false,
  });
});

const malformed: [string, (draft: Draft) => void][] = [
  [
    'an absence date is an object',
    (d) => void (d.timeline.absences[0].from = {} as never),
  ],
  [
    'an absence end is a number',
    (d) => void (d.timeline.absences[0].to = 5 as never),
  ],
  [
    'an episode start is an object',
    (d) => void (d.timeline.episodes[0].validFrom = {} as never),
  ],
  [
    'an episode route is unknown',
    (d) => void (d.timeline.episodes[0].route = 'NOPE' as never),
  ],
  [
    'an episode role is unknown',
    (d) => void (d.timeline.episodes[0].role = 'X' as never),
  ],
  [
    'a salary is a string',
    (d) => void (d.timeline.episodes[0].salary = '1' as never),
  ],
  [
    'a SOC code is a number',
    (d) => void (d.timeline.episodes[0].socCode = 1234 as never),
  ],
  [
    'earnings are a string',
    (d) => void (d.timeline.incomeYears[0].earnings = '100' as never),
  ],
  [
    'a tax year is a number',
    (d) => void (d.timeline.incomeYears[0].taxYear = 5 as never),
  ],
  [
    'a benefit start is a number',
    (d) =>
      void (d.timeline.benefits = [
        { benefitType: 'UNIVERSAL_CREDIT', from: 5 as never },
      ]),
  ],
  [
    'a relationship type is unknown',
    (d) =>
      void (d.timeline.relationships = [
        { type: 'X' as never, otherPartyStatus: 'OTHER' },
      ]),
  ],
  [
    'a criminal record date is an object',
    (d) => void (d.timeline.criminalRecord = [{ date: {} as never }]),
  ],
  [
    'a breach date is an object',
    (d) =>
      void (d.timeline.immigrationBreaches = [
        { type: 'OVERSTAYING', date: {} as never },
      ]),
  ],
  [
    'a breach type is unknown',
    (d) =>
      void (d.timeline.immigrationBreaches = [
        { type: 'X' as never, date: '2020-01-01' },
      ]),
  ],
  [
    'the date of birth is an object',
    (d) => void (d.timeline.dateOfBirth = {} as never),
  ],
  [
    'the simulation date is not a date',
    (d) => void (d.simulationDate = 'soon'),
  ],
  [
    'a settlement date is an object',
    (d) =>
      void (d.timeline.settled = {
        date: {} as never,
        route: 'SKILLED_WORKER',
      }),
  ],
];

test.each(malformed)(
  'a UK local draft or scenario where %s is rejected before the engine (review129-1 #5)',
  (_, edit) => {
    const run = vi.spyOn(uk, 'run');
    for (const draft of [swDraft(), dependantDraft()]) {
      const bad = structuredClone(draft);
      edit(bad);
      if (bad.principal) edit({ ...bad, timeline: bad.principal });
      storage.set(DRAFT, JSON.stringify(bad));
      expect(draftStorage(uk).draft).toBeUndefined();
      expect(readPageResult(uk, 'en')).toEqual({});
      storage.set(
        SCENARIOS,
        JSON.stringify([
          { id: 'a', name: 'A', savedAt: '2026-11-29', draft: bad },
        ]),
      );
      expect(readScenarios(uk).scenarios[0].invalid).toBe(true);
    }
    expect(run).not.toHaveBeenCalled();
  },
);

test('a broken local JSON draft is not replaced by an older draft held in memory (review129-1 #6)', () => {
  const run = vi.spyOn(uk, 'run');
  draftStorage(uk, swDraft());
  storage.set(DRAFT, '{broken');
  expect(draftStorage(uk)).toMatchObject({ draft: undefined, available: true });
  expect(readPageResult(uk, 'en')).toEqual({});
  expect(run).not.toHaveBeenCalled();
});

test('a rejected local draft is reported so the questionnaire keeps it until the user edits (review129-1 #6)', () => {
  const bad = { ...swDraft(), completed: 'false' };
  storage.set(DRAFT, JSON.stringify(bad));
  expect(draftStorage(uk)).toEqual({
    draft: undefined,
    available: true,
    rejected: true,
  });
});

test.each([
  [
    de,
    {
      simulationDate: '2026-11-23',
      firstEntry: '2023-01-10',
      settlementRoute: 'blue-card',
      naturalisationRoute: 'general',
      permits: [{ kind: 'blue-card', from: '2023-01-10' }],
      trips: [{ departed: '2024-05-01', returned: '2024-05-15' }],
      contributionMonths: '34',
      blueCardEmploymentMonths: 28,
      germanB1: true,
    },
  ],
  [
    es,
    {
      simulationDate: '2026-11-21',
      permits: [{ from: '2010-01-01', to: '', study: false }],
      trips: [],
      route: 'general',
      marriedOn: '',
    },
  ],
] as const)(
  'an explicitly unfinished legacy %s draft in a v1 link is not completed (review129-1 #7)',
  (module, legacy) => {
    const country = module as unknown as CountryModule<CountryDraft, unknown>;
    const envelope = (draft: object) =>
      Buffer.from(
        JSON.stringify({ country: country.id, v: 1, draft }),
        'utf8',
      ).toString('base64url');
    // Without a completion field the earlier form is still read as finished.
    expect(decodeDraft(country, envelope(legacy))?.completed).toBe(true);
    const page = readPageResult(
      country,
      'en',
      envelope({ ...legacy, completed: false }),
    );
    expect(page.result).toBeUndefined();
    expect(storage.has(`${country.id}-immigration-draft-v1`)).toBe(false);
  },
);

test('one scenario with a broken version does not hide the others (review129-1 risk)', () => {
  const good = swDraft();
  storage.set(
    SCENARIOS,
    JSON.stringify([
      {
        id: 'a',
        name: 'A',
        savedAt: '2026-11-29',
        draft: { ...good, version: 2 },
      },
      { id: 'b', name: 'B', savedAt: '2026-11-29', draft: good },
    ]),
  );
  const { scenarios, available } = readScenarios(uk);
  expect(available).toBe(true);
  expect(scenarios.map((item) => [item.id, !!item.invalid])).toEqual([
    ['a', true],
    ['b', false],
  ]);
});
