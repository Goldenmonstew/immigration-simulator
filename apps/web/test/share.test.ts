import { expect, test, vi } from 'vitest';
import { storedReadbackCases } from './readback-cases';

import type {
  ImmigrationBreach,
  ImmigrationEpisode,
  PersonTimeline,
} from '@uk-immigration/engine';
import {
  createDraft,
  draftReducer,
  runSimulation,
  validateStep,
  visibleIncomeYears,
} from '../lib/questionnaire';
import { t } from '../i18n';
import { readPageResult } from '../lib/page-result';
import { activeUkAnswers, type Draft } from '../lib/questionnaire';
import {
  MAX_LINK_LENGTH,
  MAX_LIST_ROWS,
  decodeDraft as decodeCountryDraft,
  linkedResultDraft,
} from '../lib/share';
import { japanModule } from '../lib/japan-module';
import { BEFORE_SHARE_ID, saveBeforeShare } from '../lib/storage';
import { sourceLink } from '../lib/source-link';
import { ukModule } from '../lib/uk-module';
import {
  decodeDraft,
  deleteScenario,
  draftStorage,
  encodeDraft,
  readScenarios,
  saveScenario,
} from './uk-scenarios';
import { applyWhatIf, initialWhatIf } from '../lib/uk-whatif';

// A link keeps the answers the questionnaire shows; the decoder accepts every
// stored value, including those on a timeline the link leaves out.
function expectRoundTrip(draft: Draft) {
  const stored = JSON.parse(JSON.stringify(draft));
  expect(ukModule.decodeDraft(stored)).toEqual(stored);
  expect(decodeDraft(encodeDraft(draft))).toEqual(
    JSON.parse(JSON.stringify(activeUkAnswers(draft))),
  );
}

test('a complete draft round trips through UTF-8 base64url without dropping inputs', () => {
  const draft = createDraft();
  draft.completed = true;
  draft.step = 8;
  draft.simulationDate = '2026-11-04';
  draft.screening = {
    criminality: 'no',
    breach: 'no',
    protection: 'no',
    debt: 'no',
  };
  draft.timeline = {
    ...draft.timeline,
    dateOfBirth: '1991-08-19',
    nationality: 'CHN',
    episodes: [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2025-01-01',
        validTo: '2031-01-01',
        salary: 55000,
        socCode: '2134',
      },
    ],
    absences: [{ from: '2025-07-01', to: '2025-07-20' }],
    incomeYears: [
      { taxYear: '2025-26', earnings: 0, partnerEarnings: 12345.67 },
      { taxYear: '2024-25' },
    ],
    benefits: [{ benefitType: '示例 & café 🏠', from: '2025-05-01' }],
    relationships: [{ type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' }],
    english: { cefrLevel: 'B2' },
    lifeInTheUk: { passed: true },
  };
  const encoded = encodeDraft(draft);
  expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/);
  expectRoundTrip(draft);
  const adjusted = applyWhatIf(draft, {
    ...initialWhatIf(draft),
    simulationDate: '2030-01-15',
    incomeEnabled: true,
    earnings: 125100,
    noAbsences: true,
    noPublicFunds: true,
  });
  expect(decodeDraft(encodeDraft(adjusted))).toEqual(activeUkAnswers(adjusted));
  expect(ukModule.run(decodeDraft(encodeDraft(adjusted))!, 'zh-CN')).toEqual(
    ukModule.run(adjusted, 'zh-CN'),
  );
  expect(draft.timeline.absences).toHaveLength(1);
});

test.each([
  '',
  'not%base64',
  'a',
  '////',
  '_w', // Invalid UTF-8.
  btoa('{broken JSON'),
  btoa('null'),
  btoa('[]'),
  btoa('{}'),
  btoa('{"version":1}'),
  btoa('{"version":"1"}'),
  btoa('{"version":2}'),
  btoa(JSON.stringify({ ...createDraft(), step: -1 })),
  btoa(JSON.stringify({ ...createDraft(), screening: {} })),
  btoa(JSON.stringify({ ...createDraft(), timeline: null })),
  btoa(
    JSON.stringify({
      ...createDraft(),
      timeline: { ...createDraft().timeline, absences: [null] },
    }),
  ),
  btoa(
    JSON.stringify({
      ...createDraft(),
      timeline: { ...createDraft().timeline, english: 'B2' },
    }),
  ),
])('bad or unsupported share input is ignored: %s', (encoded) => {
  expect(decodeDraft(encoded)).toBeUndefined();
});

test.each([true, false, undefined])(
  'sharing preserves optional applicant ISL = %s',
  (immigrationSalaryList) => {
    const draft = createDraft();
    draft.timeline.episodes = [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2021-04-06',
        validTo: '2027-04-05',
        immigrationSalaryList,
      },
    ];
    const restored = decodeDraft(encodeDraft(draft))!;
    expect(restored.timeline.episodes[0].immigrationSalaryList).toBe(
      immigrationSalaryList,
    );
    expect(runSimulation(restored, 'en')).toEqual(runSimulation(draft, 'en'));
  },
);

test('share input rejects malformed ISL and settlement fields', () => {
  const draft = createDraft();
  const decode = (timeline: unknown) =>
    decodeDraft(btoa(JSON.stringify({ ...draft, timeline })));
  for (const settled of [
    null,
    [],
    true,
    {},
    { date: 2024, route: 'SKILLED_WORKER' },
    { date: '2024-04-06', route: null },
  ])
    expect(decode({ ...draft.timeline, settled })).toBeUndefined();
  for (const immigrationSalaryList of ['yes', 1, null])
    expect(
      decode({ ...draft.timeline, episodes: [{ immigrationSalaryList }] }),
    ).toBeUndefined();
});

// A crafted link or stored draft over a size limit reads as an invalid draft:
// never an exception, which would report storage as unavailable.
test('a link or stored draft over the size limits is an invalid draft', () => {
  const draft = createDraft();
  const absence = { from: '2025-07-01', to: '2025-07-20' };
  const withTimeline = (extra: object) =>
    ({ ...draft, timeline: { ...draft.timeline, ...extra } }) as Draft;
  const absences = (count: number) =>
    withTimeline({ absences: Array(count).fill(absence) });
  let deep: unknown = [];
  for (let i = 0; i < 5000; i++) deep = [deep];
  // Every list within its row limit, but too many values in all.
  const crowded = withTimeline(
    Object.fromEntries(
      Array.from({ length: 25 }, (_, i) => [`extra${i}`, Array(900).fill(0)]),
    ),
  );
  const oversized = [
    absences(MAX_LIST_ROWS + 1),
    withTimeline({ deep }),
    crowded,
  ];
  // Only the size limits reject these: each fits in a link and passes the
  // UK checks.
  for (const value of oversized) {
    expect(JSON.stringify(value).length).toBeLessThan(MAX_LINK_LENGTH);
    expect(ukModule.decodeDraft(value)).toBeDefined();
  }
  expect(decodeDraft(encodeDraft(absences(MAX_LIST_ROWS)))).toBeDefined();
  for (const value of oversized)
    expect(
      decodeDraft(Buffer.from(JSON.stringify(value)).toString('base64url')),
    ).toBeUndefined();
  expect(decodeDraft('A'.repeat(MAX_LINK_LENGTH + 1))).toBeUndefined();

  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  try {
    for (const value of oversized) {
      storage.set('uk-immigration-draft-v1', JSON.stringify(value));
      expect(draftStorage()).toEqual({
        draft: undefined,
        available: true,
        rejected: true,
      });
    }
    // One bad saved scenario is marked; the others still show.
    const saved = (id: string, value: unknown) => ({
      id,
      name: id,
      savedAt: '2026-11-29T00:00:00.000Z',
      draft: value,
    });
    storage.set(
      'uk-immigration-scenarios-v1',
      JSON.stringify([
        saved('good', draft),
        ...oversized.map((value, i) => saved(`bad${i}`, value)),
      ]),
    );
    const { scenarios, available } = readScenarios();
    expect(available).toBe(true);
    expect(scenarios.map(({ id, invalid }) => [id, !!invalid])).toEqual([
      ['good', false],
      ['bad0', true],
      ['bad1', true],
      ['bad2', true],
    ]);
  } finally {
    vi.unstubAllGlobals();
  }

  // Too deep even to serialise again: the bad scenario is marked from its
  // stored text and the good one still shows (review154-2).
  const entry = (id: string, value: string) =>
    `{"id":"${id}","name":"${id}","savedAt":"2026-11-29T00:00:00.000Z","draft":${value}}`;
  const stored = `[${entry('good', JSON.stringify(draft))},${entry(
    'deep',
    '['.repeat(10_000) + ']'.repeat(10_000),
  )}]`;
  const writes: string[] = [];
  vi.stubGlobal('localStorage', {
    getItem: (key: string) =>
      key === 'uk-immigration-scenarios-v1' ? stored : null,
    setItem: (_: string, value: string) => writes.push(value),
  });
  try {
    const { scenarios, available } = readScenarios();
    expect(available).toBe(true);
    expect(scenarios.map(({ id, invalid }) => [id, !!invalid])).toEqual([
      ['good', false],
      ['deep', true],
    ]);
    // Shown from a placeholder; the stored text is left as it was.
    expect(scenarios[1].draft).toEqual({});
    expect(writes).toEqual([]);
  } finally {
    vi.unstubAllGlobals();
  }

  // Other countries' links share the same limits.
  const japan = japanModule.createDraft();
  const reopen = (count: number) =>
    decodeCountryDraft(
      japanModule,
      Buffer.from(
        JSON.stringify({
          country: 'jp',
          v: japanModule.version,
          draft: { ...japan, trips: Array(count).fill(absence) },
        }),
      ).toString('base64url'),
    );
  expect(reopen(MAX_LIST_ROWS)).toBeDefined();
  expect(reopen(MAX_LIST_ROWS + 1)).toBeUndefined();
});

test.each([
  {
    action: 'saving another scenario',
    write: () => saveScenario('new', createDraft()).available,
    expected: ['keep', 'other', 'oversized', 'invalid', 'deep', 'new'],
  },
  {
    action: 'deleting another scenario',
    write: () => deleteScenario('other').available,
    expected: ['keep', 'oversized', 'invalid', 'deep'],
  },
  {
    action: 'creating the backup before opening a link',
    write: () => saveBeforeShare(ukModule, 'backup', createDraft()),
    expected: ['keep', 'other', 'oversized', 'invalid', 'deep', 'backup'],
  },
  {
    action: 'replacing the backup before opening a link',
    write: () => saveBeforeShare(ukModule, 'backup', createDraft()),
    replaceBackup: true,
    expected: ['keep', 'other', 'oversized', 'invalid', 'deep', 'backup'],
  },
])(
  '$action preserves untouched stored scenario records',
  ({ write, replaceBackup, expected }) => {
    const draft = createDraft();
    const oversized = {
      ...draft,
      timeline: {
        ...draft.timeline,
        absences: Array(MAX_LIST_ROWS + 1).fill({
          from: '2025-07-01',
          to: '2025-07-20',
        }),
      },
    };
    expect(ukModule.decodeDraft(oversized)).toBeDefined();
    const entry = (id: string, value: string) =>
      `{ "id": ${JSON.stringify(id)}, "name": ${JSON.stringify(id)}, "savedAt": "2026-11-29", "draft": ${value} }`;
    const untouched = [
      entry('keep', JSON.stringify(draft)),
      entry('oversized', JSON.stringify(oversized)),
      entry('invalid', JSON.stringify({ version: 2, extra: '"\\},[]' })),
      entry('deep', '['.repeat(10_000) + ']'.repeat(10_000)),
    ];
    let stored = `[${[
      untouched[0],
      entry('other', JSON.stringify(draft)),
      ...untouched.slice(1),
      ...(replaceBackup ? [entry(BEFORE_SHARE_ID, '{}')] : []),
    ].join(',')}]`;
    const key = 'uk-immigration-scenarios-v1';
    vi.stubGlobal('localStorage', {
      getItem: (name: string) => (name === key ? stored : null),
      setItem: (name: string, value: string) => {
        if (name === key) stored = value;
      },
    });
    try {
      const before = readScenarios();
      expect(before.available).toBe(true);
      expect(
        before.scenarios.filter(({ invalid }) => invalid).map(({ id }) => id),
      ).toEqual([
        'oversized',
        'invalid',
        'deep',
        ...(replaceBackup ? [BEFORE_SHARE_ID] : []),
      ]);
      expect(write()).toBe(true);
      const records = JSON.parse(stored);
      expect(records.map(({ name }: { name: string }) => name)).toEqual(
        expected,
      );
      expect(
        records.find(({ id }: { id: string }) => id === 'oversized').draft
          .timeline.absences,
      ).toHaveLength(MAX_LIST_ROWS + 1);
      for (const record of untouched) {
        const { id } = JSON.parse(record);
        expect(stored.includes(record), `stored record ${id} changed`).toBe(
          true,
        );
      }
      const after = readScenarios();
      expect(
        after.scenarios.filter(({ invalid }) => invalid).map(({ id }) => id),
      ).toEqual(['oversized', 'invalid', 'deep']);
      expect(
        after.scenarios
          .filter(({ invalid }) => invalid)
          .map(({ draft }) => draft),
      ).toEqual([{}, {}, {}]);
    } finally {
      vi.unstubAllGlobals();
    }
  },
);

test('sharing accepts optional protection fields on both timelines without changing draft version', () => {
  const draft = createDraft();
  const cases: {
    resettlementScheme?: ImmigrationEpisode['resettlementScheme'];
    sustainedActivity?: ImmigrationEpisode['sustainedActivity'];
    asylumSupportRepayment?: PersonTimeline['asylumSupportRepayment'];
    article31?: ImmigrationBreach['article31'];
  }[] = [
    {},
    {
      resettlementScheme: 'UK_RESETTLEMENT_SCHEME',
      sustainedActivity: 'WORK',
      asylumSupportRepayment: 'REPAID',
      article31: true,
    },
    {
      resettlementScheme: 'OTHER_DESIGNATED',
      sustainedActivity: 'EDUCATION',
      asylumSupportRepayment: 'ON_PLAN',
      article31: false,
    },
    { sustainedActivity: 'TRAINING', asylumSupportRepayment: 'OUTSTANDING' },
    { asylumSupportRepayment: 'NOT_REQUIRED' },
  ];
  for (const {
    resettlementScheme,
    sustainedActivity,
    asylumSupportRepayment,
    article31,
  } of cases) {
    draft.timeline.episodes = [
      {
        route: 'SAFE_AND_LEGAL',
        role: 'MAIN',
        validFrom: '2027-06-01',
        validTo: '2028-05-31',
        resettlementScheme,
      },
      {
        route: 'PROTECTION_WORK_AND_STUDY',
        role: 'MAIN',
        validFrom: '2028-06-01',
        validTo: '2038-06-01',
        sustainedActivity,
      },
    ];
    draft.timeline.asylumSupportRepayment = asylumSupportRepayment;
    draft.timeline.immigrationBreaches = [
      { type: 'ILLEGAL_ENTRY', date: '2027-05-01', article31 },
    ];
    draft.principal = structuredClone(draft.timeline);
    expectRoundTrip(draft);
  }
  expect(draft.version).toBe(1);
});

test('sharing rejects earnings that no questionnaire could hold', () => {
  const draft = skilledWorkerDraft();
  const year = { taxYear: '2025-26', earnings: 20000 };
  const decoded = (row: object, principal: boolean, completed = true) => {
    const incomeYears = [row] as PersonTimeline['incomeYears'];
    const value = {
      ...draft,
      completed,
      ...(principal
        ? {
            timeline: {
              ...draft.timeline,
              episodes: draft.timeline.episodes.map((episode) => ({
                ...episode,
                role: 'DEPENDANT',
                dependantOf: 'PARTNER',
              })),
            },
            principal: { ...draft.timeline, incomeYears },
            principalScreening: draft.screening,
            principalCompleted: true,
          }
        : { timeline: { ...draft.timeline, incomeYears } }),
    };
    return [
      ukModule.decodeDraft(value),
      decodeDraft(Buffer.from(JSON.stringify(value)).toString('base64url')),
    ].map((read) => read !== undefined);
  };
  for (const principal of [false, true]) {
    for (const row of [year, { ...year, partnerEarnings: 0 }])
      for (const accepted of [row, { taxYear: '2027-28', assumed: row }])
        expect(decoded(accepted, principal)).toEqual([true, true]);
    for (const bad of [
      { taxYear: '2025' },
      { taxYear: '2025-27' },
      { taxYear: '2025-2026' },
      { taxYear: ['2025-26'] },
      { earnings: -1 },
      { partnerEarnings: -1 },
    ]) {
      const row = { ...year, ...bad };
      for (const rejected of [row, { taxYear: '2027-28', assumed: row }])
        expect(decoded(rejected, principal), JSON.stringify(rejected)).toEqual([
          false,
          false,
        ]);
    }
  }
  // Typed and not yet corrected, a negative amount does not lose the answers.
  expect(decoded({ ...year, earnings: -1 }, false, false)[0]).toBe(true);
});

test('sharing rejects malformed new protection fields at the input boundary', () => {
  const draft = createDraft();
  for (const patch of [
    { episodes: [{ resettlementScheme: 'UNKNOWN' }] },
    { episodes: [{ sustainedActivity: null }] },
    { immigrationBreaches: [{ article31: 'yes' }] },
    { asylumSupportRepayment: true },
  ]) {
    for (const key of ['timeline', 'principal']) {
      expect(
        decodeDraft(
          btoa(
            JSON.stringify({
              ...draft,
              [key]: { ...draft.timeline, ...patch },
            }),
          ),
        ),
      ).toBeUndefined();
    }
  }
});

test('sharing accepts all optional current law inputs on both timelines', () => {
  const draft = createDraft();
  for (const globalTalentEndorsement of [
    undefined,
    'RESEARCH_BODY',
    'ARTS_COUNCIL_ENGLAND',
    'TECH_NATION',
    'PRIZE',
  ] as const) {
    for (const globalTalentCriteria of [
      undefined,
      'EXCEPTIONAL_TALENT',
      'EXCEPTIONAL_PROMISE',
    ] as const) {
      for (const familyPermission of [
        undefined,
        'PARTNER_FIVE_YEAR',
        'PARTNER_TEN_YEAR',
        'PARENT',
      ] as const) {
        draft.timeline.episodes = [
          {
            route: 'GLOBAL_TALENT',
            role: 'MAIN',
            validFrom: '2023-11-04',
            validTo: '2026-11-04',
            globalTalentEndorsement,
            globalTalentCriteria,
          },
          {
            route: 'FAMILY_PARTNER_OR_PARENT',
            role: 'MAIN',
            validFrom: '2026-11-05',
            validTo: '2036-11-04',
            familyPermission,
          },
        ];
        draft.principal = structuredClone(draft.timeline);
        expectRoundTrip(draft);
      }
    }
  }
  expect(draft.version).toBe(1);
});

test('sharing rejects invalid current law values on either timeline', () => {
  const draft = createDraft();
  for (const field of [
    'globalTalentEndorsement',
    'globalTalentCriteria',
    'familyPermission',
    'dependantOf',
  ]) {
    for (const value of [
      '',
      'UNKNOWN',
      'PARENT_OF_CHILD',
      true,
      1,
      null,
      [],
      {},
    ]) {
      for (const key of ['timeline', 'principal']) {
        expect(
          decodeDraft(
            btoa(
              JSON.stringify({
                ...draft,
                [key]: { ...draft.timeline, episodes: [{ [field]: value }] },
              }),
            ),
          ),
        ).toBeUndefined();
      }
    }
  }
});

test.each([undefined, 'PARTNER', 'PARENT', 'RELATIVE'] as const)(
  'sharing preserves dependantOf = %s on both timelines',
  (dependantOf) => {
    const draft = createDraft();
    draft.timeline.episodes = [
      {
        route: 'HONG_KONG_BNO',
        role: 'DEPENDANT',
        validFrom: '2021-11-04',
        validTo: '2035-11-04',
        dependantOf,
      },
    ];
    draft.principal = structuredClone(draft.timeline);
    expectRoundTrip(draft);
  },
);

test('sharing preserves all extension two values, including empty criteria and omitted inputs, on both timelines', () => {
  const draft = createDraft();
  const criteria: ImmigrationEpisode['innovatorSettlementCriteria'][] = [
    undefined,
    [],
    ['INVESTMENT'],
    ['CUSTOMERS'],
    ['RESEARCH_AND_IP'],
    ['REVENUE'],
    ['EXPORT_REVENUE'],
    ['JOBS'],
    ['JOBS_WITH_SALARY'],
    ['INVESTMENT', 'JOBS'],
  ];
  for (const innovatorSettlementCriteria of criteria) {
    for (const privateLifeRoute of [
      undefined,
      'CHILD',
      'YOUNG_ADULT',
      'ADULT',
    ] as const) {
      for (const protectionStatusRevoked of [undefined, true, false]) {
        draft.timeline.episodes = [
          {
            route: 'INNOVATOR_FOUNDER',
            role: 'MAIN',
            validFrom: '2023-11-04',
            validTo: '2026-11-04',
            innovatorSettlementCriteria,
          },
          {
            route: 'FAMILY_AND_PRIVATE_LIFE',
            role: 'MAIN',
            validFrom: '2026-11-05',
            validTo: '2036-11-04',
            privateLifeRoute,
          },
        ];
        draft.timeline.protectionStatusRevoked = protectionStatusRevoked;
        draft.principal = structuredClone(draft.timeline);
        const restored = decodeDraft(encodeDraft(draft))!;
        expectRoundTrip(draft);
        expect(
          restored.timeline.episodes[0].innovatorSettlementCriteria,
        ).toEqual(innovatorSettlementCriteria);
      }
    }
  }
});

test.each([
  undefined,
  'NON_LEGACY',
  'LEGACY_SAME',
  'LEGACY_DIFFERENT',
] as const)(
  'A3#13: sharing preserves the settlement endorser %s on both timelines',
  (innovatorSettlementEndorser) => {
    const draft = createDraft();
    draft.timeline.episodes = [
      {
        route: 'INNOVATOR_FOUNDER',
        role: 'MAIN',
        validFrom: '2023-11-04',
        validTo: '2026-11-04',
        innovatorSettlementEndorser,
      },
    ];
    draft.principal = structuredClone(draft.timeline);
    expectRoundTrip(draft);
  },
);

test('sharing rejects malformed extension two fields on either timeline', () => {
  const draft = createDraft();
  const invalid = ['', 'UNKNOWN', 1, true, null, {}];
  const patches = [
    ...[
      ...invalid,
      ['UNKNOWN'],
      ['INVESTMENT', 'UNKNOWN'],
      [null],
      [[]],
      [1],
    ].map((innovatorSettlementCriteria) => ({
      episodes: [{ innovatorSettlementCriteria }],
    })),
    ...[...invalid, [], ['NON_LEGACY']].map((innovatorSettlementEndorser) => ({
      episodes: [{ innovatorSettlementEndorser }],
    })),
    ...[...invalid, [], ['CHILD']].map((privateLifeRoute) => ({
      episodes: [{ privateLifeRoute }],
    })),
    ...['true', 0, 1, null, [], {}].map((protectionStatusRevoked) => ({
      protectionStatusRevoked,
    })),
  ];
  for (const patch of patches) {
    for (const key of ['timeline', 'principal']) {
      expect(
        decodeDraft(
          btoa(
            JSON.stringify({
              ...draft,
              [key]: { ...draft.timeline, ...patch },
            }),
          ),
        ),
      ).toBeUndefined();
    }
  }
});

test('sharing preserves savings and specified benefit values on both timelines', () => {
  const draft = createDraft();
  for (const cashSavings of [undefined, 0, 25000, 25000.5]) {
    for (const partnerSpecifiedBenefit of [undefined, true, false]) {
      draft.timeline.cashSavings = cashSavings;
      draft.timeline.partnerSpecifiedBenefit = partnerSpecifiedBenefit;
      draft.principal = structuredClone(draft.timeline);
      expectRoundTrip(draft);
    }
  }
});

test('sharing rejects invalid savings and specified benefit values on either timeline', () => {
  const draft = createDraft();
  const patches = [
    ...[-1, '25000', '', true, null, [], {}].map((cashSavings) => ({
      cashSavings,
    })),
    ...['true', 0, 1, null, [], {}].map((partnerSpecifiedBenefit) => ({
      partnerSpecifiedBenefit,
    })),
  ];
  for (const key of ['timeline', 'principal']) {
    for (const patch of patches) {
      expect(
        decodeDraft(
          btoa(
            JSON.stringify({
              ...draft,
              [key]: { ...draft.timeline, ...patch },
            }),
          ),
        ),
      ).toBeUndefined();
    }
    const nonFinite = JSON.stringify({
      ...draft,
      [key]: { ...draft.timeline, cashSavings: 'non-finite' },
    }).replace('"non-finite"', '1e400');
    expect(decodeDraft(btoa(nonFinite))).toBeUndefined();
  }
});

test('family maintenance shares dated confirmations and reuses them only for the matching application', () => {
  const draft = createDraft();
  draft.simulationDate = '2026-10-01';
  draft.completed = true;
  draft.step = 8;
  draft.screening = { criminality: 'no', breach: 'no', debt: 'no' };
  draft.timeline.episodes = [
    {
      route: 'FAMILY_PARTNER_OR_PARENT',
      role: 'MAIN',
      familyPermission: 'PARTNER_FIVE_YEAR',
      validFrom: '2021-10-01',
      validTo: '2027-06-01',
    },
  ];
  draft.timeline.dateOfBirth = '1991-01-01';
  draft.timeline.nationality = 'CHN';
  draft.timeline.relationships = [
    { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
  ];
  draft.timeline.partnerSpecifiedBenefit = true;
  const answers = {
    applicationDate: draft.simulationDate,
    decisionDate: '2026-11-01',
    adultCoupleWithOnlyChildDependants: true,
    dependentChildren: 0,
    premiumsConfirmed: true,
    premiumCounts: { carer: 0 },
    weeklyNetIncome: 150.15,
    weeklyHousing: 0,
    weeklyCouncilTax: 0,
    cashSavings: 0,
    evidence: true,
    accommodation: true,
  };
  const assessment = (input: Draft) =>
    runSimulation(activeUkAnswers(input), 'en').byRuleSet[
      'current-law-2026-11'
    ]!;
  const financial = (input: Draft) =>
    assessment(input).rules.find(({ id }) => id === 'CL-FAMILY-FINANCIAL');
  const legacy = decodeDraft(encodeDraft(draft))!;
  expect(financial(legacy)).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-075'],
  });
  // Long Residence says more where the date rests on it.
  const unaffectedRules = (input: Draft) =>
    assessment(input).rules.filter(
      ({ id }) =>
        ![
          'CL-FAMILY-FINANCIAL',
          'CL-ENGLISH',
          'CL-KOL',
          'CL-LR-RESIDENCE-10Y',
        ].includes(id),
    );

  const oldV1Link = (input: Draft) =>
    Buffer.from(JSON.stringify({ country: 'uk', v: 1, draft: input })).toString(
      'base64url',
    );
  for (const accommodation of [true, false, undefined]) {
    const datedAnswers = { ...answers, accommodation };
    draft.timeline.familyMaintenance = datedAnswers;
    expectRoundTrip(draft);
    const shared = decodeDraft(encodeDraft(draft))!;
    expect(
      ukModule.decodeDraft(JSON.parse(JSON.stringify(draft)))?.timeline
        .familyMaintenance?.applicationDate,
    ).toBe(answers.applicationDate);
    expect(decodeDraft(oldV1Link(draft))).toEqual(shared);
    expect(shared.timeline.familyMaintenance?.applicationDate).toBe(
      draft.simulationDate,
    );
    expect(shared.timeline.familyMaintenance?.decisionDate).toBe(
      accommodation === false ? undefined : answers.decisionDate,
    );
    expect(shared.timeline.familyMaintenance?.accommodation).toBe(
      accommodation,
    );
    const status =
      accommodation === true
        ? 'PASS'
        : accommodation === false
          ? 'FAIL'
          : 'UNKNOWN';
    expect(financial(shared)?.status).toBe(status);
    if (accommodation !== false) {
      const rateSource = financial(shared)!.sources.find(
        ({ srcId }) => srcId === 'SRC-782',
      )!;
      expect(sourceLink(rateSource, ukModule.policy.sourceUrls)).toBe(
        'https://www.legislation.gov.uk/uksi/2026/148/pdfs/uksi_20260148_en.pdf#page=14',
      );
    }
    expect(unaffectedRules(shared)).toEqual(unaffectedRules(legacy));

    const moved = {
      ...draftReducer(draft, { type: 'date', date: '2026-10-02' }),
      completed: true,
    };
    expect(financial(moved)?.status).toBe('UNKNOWN');
    expectRoundTrip(moved);
    const link = encodeDraft(moved);
    const sharedAfterMove = decodeDraft(link)!;
    expect(sharedAfterMove.timeline.familyMaintenance).toEqual(datedAnswers);
    const oldLink = oldV1Link(moved);
    expect(decodeDraft(oldLink)).toEqual(sharedAfterMove);
    expect(moved.timeline.familyMaintenance).toEqual(datedAnswers);
    expect(financial(sharedAfterMove)).toEqual(financial(moved));
    const restoreDate = {
      type: 'date',
      date: draft.simulationDate,
    } as const;
    const back = draftReducer(moved, restoreDate);
    const sharedBack = draftReducer(sharedAfterMove, restoreDate);
    expect(financial(back)?.status).toBe(status);
    for (const locale of ['en', 'zh-CN'] as const) {
      expect(readPageResult(ukModule, locale, link).result).toEqual(
        ukModule.run(moved, locale),
      );
      expect(ukModule.run(sharedBack, locale)).toEqual(
        ukModule.run(back, locale),
      );
      expect(ukModule.run(decodeDraft(oldLink)!, locale)).toEqual(
        ukModule.run(moved, locale),
      );
    }
  }

  const applicationDate = answers.applicationDate;
  // Both yes or no answers go with the link, whatever decides the result.
  const confirmed = { evidence: true, accommodation: true };
  const cases: {
    edit: Partial<NonNullable<Draft['timeline']['familyMaintenance']>>;
    timeline?: Partial<PersonTimeline>;
    shared?: Draft['timeline']['familyMaintenance'];
    status?: 'UNKNOWN';
  }[] = [
    {
      edit: { accommodation: false, weeklyHousing: undefined },
      shared: { applicationDate, evidence: true, accommodation: false },
    },
    {
      edit: { evidence: false, accommodation: false, decisionDate: undefined },
      shared: { applicationDate, evidence: false, accommodation: false },
    },
    {
      edit: { decisionDate: undefined },
      shared: { applicationDate, ...confirmed },
    },
    {
      edit: { decisionDate: '2026-09-30' },
      shared: { applicationDate, decisionDate: '2026-09-30', ...confirmed },
      status: 'UNKNOWN',
    },
    {
      // No Income Support rate is registered for that day (PD-620).
      edit: { decisionDate: '2029-02-15' },
      shared: { applicationDate, decisionDate: '2029-02-15', ...confirmed },
      status: 'UNKNOWN',
    },
    {
      edit: { weeklyNetIncome: undefined },
      shared: {
        applicationDate,
        decisionDate: answers.decisionDate,
        adultCoupleWithOnlyChildDependants: true,
        dependentChildren: 0,
        premiumsConfirmed: true,
        premiumCounts: { carer: 0 },
        weeklyHousing: 0,
        weeklyCouncilTax: 0,
        cashSavings: 0,
        ...confirmed,
      },
      status: 'UNKNOWN',
    },
    { edit: { applicationDate: undefined } },
    {
      edit: {
        adultCoupleWithOnlyChildDependants: false,
        premiumCounts: { carer: 1 },
      },
      shared: {
        applicationDate,
        decisionDate: answers.decisionDate,
        adultCoupleWithOnlyChildDependants: false,
        ...confirmed,
      },
    },
    {
      edit: {
        premiumCounts: {
          severeDisabilityLower: 1,
          severeDisabilityHigher: 1,
          carer: 1,
        },
      },
      shared: {
        applicationDate,
        decisionDate: answers.decisionDate,
        adultCoupleWithOnlyChildDependants: true,
        premiumCounts: { severeDisabilityLower: 1, severeDisabilityHigher: 1 },
        ...confirmed,
      },
    },
    {
      edit: { accommodation: false },
      timeline: { incomeYears: [{ taxYear: '2025-26', earnings: 40000 }] },
      shared: { applicationDate, evidence: true, accommodation: false },
    },
    {
      edit: { evidence: false },
      timeline: { cashSavings: 50000 },
      shared: { applicationDate, evidence: false, accommodation: true },
    },
    {
      edit: { accommodation: undefined },
      timeline: { cashSavings: 50000 },
      shared: { applicationDate, evidence: true },
      status: 'UNKNOWN',
    },
  ];
  for (const { edit, timeline, shared, status } of cases) {
    const local = {
      ...draft,
      timeline: {
        ...draft.timeline,
        ...timeline,
        familyMaintenance: { ...answers, ...edit },
      },
    };
    expectRoundTrip(local);
    const link = encodeDraft(local);
    const payload = JSON.parse(Buffer.from(link, 'base64url').toString('utf8'));
    expect(payload.draft.timeline.familyMaintenance).toEqual(shared);
    const decoded = decodeDraft(link)!;
    expect(runSimulation(decoded, 'en')).toEqual(runSimulation(local, 'en'));
    if (status) {
      const saved = ukModule.decodeDraft(JSON.parse(JSON.stringify(local)))!;
      expect(saved.timeline.familyMaintenance).toEqual(
        local.timeline.familyMaintenance,
      );
      expect(financial(saved)?.status).toBe(status);
      expect(financial(decoded)?.status).toBe(status);
    }
  }

  const [fiveYear] = draft.timeline.episodes;
  const outsidePath: Partial<PersonTimeline>[] = [
    { partnerSpecifiedBenefit: false },
    { partnerSpecifiedBenefit: undefined },
    { episodes: [{ ...fiveYear!, familyPermission: 'PARTNER_TEN_YEAR' }] },
    { episodes: [{ ...fiveYear!, validTo: '2026-09-30' }] },
    ...['2027-06-01', '2026-09-15'].map((validTo): Partial<PersonTimeline> => ({
      episodes: [
        fiveYear!,
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2026-09-01',
          validTo,
        },
      ],
    })),
  ];
  for (const timeline of outsidePath) {
    for (const simulationDate of [applicationDate, '2026-10-02']) {
      const local = {
        ...draft,
        simulationDate,
        timeline: {
          ...draft.timeline,
          ...timeline,
          familyMaintenance: answers,
        },
      };
      expectRoundTrip(local);
      const link = encodeDraft(local);
      const payload = JSON.parse(
        Buffer.from(link, 'base64url').toString('utf8'),
      );
      expect(payload.draft.timeline).not.toHaveProperty('familyMaintenance');
      const decoded = decodeDraft(link)!;
      expect(decoded.timeline.familyMaintenance).toBeUndefined();
      expect(runSimulation(decoded, 'en')).toEqual(runSimulation(local, 'en'));
    }
  }
});

// Task 194: a five-year partner whose partner receives a specified benefit,
// with dated maintenance answers for the 2026-10-01 application.
function maintenanceDraft(
  answers: NonNullable<PersonTimeline['familyMaintenance']>,
) {
  const draft = createDraft();
  draft.simulationDate = '2026-10-01';
  draft.completed = true;
  draft.step = 8;
  draft.screening = { criminality: 'no', breach: 'no', debt: 'no' };
  draft.timeline.episodes = [
    {
      route: 'FAMILY_PARTNER_OR_PARENT',
      role: 'MAIN',
      familyPermission: 'PARTNER_FIVE_YEAR',
      validFrom: '2021-10-01',
      validTo: '2027-06-01',
    },
  ];
  draft.timeline.dateOfBirth = '1991-01-01';
  draft.timeline.nationality = 'CHN';
  draft.timeline.relationships = [
    { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
  ];
  draft.timeline.partnerSpecifiedBenefit = true;
  draft.timeline.familyMaintenance = answers;
  return draft;
}

const maintenanceFinancial = (input: Draft, locale: 'en' | 'zh-CN') =>
  runSimulation(activeUkAnswers(input), locale).byRuleSet[
    'current-law-2026-11'
  ]!.rules.find(({ id }) => id === 'CL-FAMILY-FINANCIAL')!;

// The saved local draft and both #s and #draft links give the same result,
// and a link carries only the answers that reproduce it.
function expectMaintenanceReadBack(
  draft: Draft,
  locale: 'en' | 'zh-CN',
  shared: PersonTimeline['familyMaintenance'],
) {
  const checked = maintenanceFinancial(draft, locale);
  const saved = ukModule.decodeDraft(JSON.parse(JSON.stringify(draft)))!;
  expect(saved.timeline.familyMaintenance).toEqual(
    draft.timeline.familyMaintenance,
  );
  expect(maintenanceFinancial(saved, locale)).toEqual(checked);
  for (const key of ['s', 'draft']) {
    const linked = linkedResultDraft(
      ukModule,
      `#${key}=${encodeDraft(draft)}`,
    )!.draft!;
    expect(linked.timeline.familyMaintenance).toEqual(shared);
    expect(maintenanceFinancial(linked, locale)).toEqual(checked);
  }
  return checked;
}

const premiumErrors = (draft: Draft) =>
  Object.fromEntries(
    Object.entries(validateStep(draft)).filter(([id]) =>
      id.startsWith('family-maintenance-premium-'),
    ),
  );

// Task 194: counts above the SRC-811 Sch. 2 and SRC-781/782 Sch. 3 para. 15
// limits no longer raise the benchmark. Old drafts and links still load and
// stay unknown.
test.each(['en', 'zh-CN'] as const)(
  'family maintenance keeps premium counts above the household limits unknown (%s)',
  (locale) => {
    const answers = {
      applicationDate: '2026-10-01',
      decisionDate: '2026-11-01',
      adultCoupleWithOnlyChildDependants: true,
      dependentChildren: 1,
      premiumsConfirmed: true,
      premiumCounts: { family: 2, disabledChild: 2, carer: 1 },
      weeklyNetIncome: 500,
      weeklyHousing: 0,
      weeklyCouncilTax: 0,
      cashSavings: 0,
      evidence: true,
      accommodation: true,
    };
    const draft = maintenanceDraft(answers);
    const checked = expectMaintenanceReadBack(draft, locale, {
      applicationDate: answers.applicationDate,
      decisionDate: answers.decisionDate,
      adultCoupleWithOnlyChildDependants: true,
      dependentChildren: 1,
      premiumCounts: { family: 2, disabledChild: 2 },
      evidence: true,
      accommodation: true,
    });
    expect(checked).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-075', 'PD-621'],
    });
    expect(checked.explanation).toContain(
      locale === 'en'
        ? 'family premium: 2 entered, at most 1; disabled child premium: 2 entered, at most 1'
        : 'family premium 填了 2 项，最多 1 项；disabled child premium 填了 2 项，最多 1 项',
    );
    expect(checked.explanation).not.toContain('£');
    expect(premiumErrors(draft)).toEqual({
      'family-maintenance-premium-family':
        'benefits.maintenance.premiumFamilyError',
      'family-maintenance-premium-disabledChild':
        'benefits.maintenance.premiumChildError',
    });

    answers.premiumCounts = { family: 1, disabledChild: 1, carer: 1 };
    expect(maintenanceFinancial(draft, locale).status).toBe('PASS');
  },
);

const maintenanceAnswers = {
  applicationDate: '2026-10-01',
  decisionDate: '2026-11-01',
  adultCoupleWithOnlyChildDependants: true,
  dependentChildren: 1,
  premiumsConfirmed: true,
  weeklyNetIncome: 1000,
  weeklyHousing: 0,
  weeklyCouncilTax: 0,
  cashSavings: 0,
  evidence: true,
  accommodation: true,
};

// The answers a link keeps when only the premium counts decide the result.
const maintenanceAsked = {
  applicationDate: maintenanceAnswers.applicationDate,
  decisionDate: maintenanceAnswers.decisionDate,
  adultCoupleWithOnlyChildDependants: true,
  evidence: true,
  accommodation: true,
};

// review194-1: SRC-811 Sch. 2 para. 14ZA(1) counts the carer premium for the
// applicant and the partner, and para. 3(1) needs a child for the family
// premium.
test.each(['en', 'zh-CN'] as const)(
  'family maintenance limits carer and family premiums in every read-back (%s)',
  (locale) => {
    const en = locale === 'en';
    const carers = maintenanceDraft({
      ...maintenanceAnswers,
      premiumCounts: { carer: 3 },
    });
    const carer = expectMaintenanceReadBack(carers, locale, {
      ...maintenanceAsked,
      premiumCounts: { carer: 3 },
    });
    expect(carer).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-075', 'PD-621'],
    });
    expect(carer.explanation).toContain(
      en
        ? 'carer premium: 3 entered, at most 2'
        : 'carer premium 填了 3 项，最多 2 项',
    );
    expect(carer.sources).toContainEqual({
      srcId: 'SRC-811',
      locator: 'Sch. 2 para. 14ZA(1)',
    });
    expect(premiumErrors(carers)).toEqual({
      'family-maintenance-premium-carer':
        'benefits.maintenance.premiumCarerError',
    });
    carers.timeline.familyMaintenance!.premiumCounts = { carer: 2 };
    expect(maintenanceFinancial(carers, locale).status).toBe('PASS');
    expect(premiumErrors(carers)).toEqual({});

    const childless = maintenanceDraft({
      ...maintenanceAnswers,
      dependentChildren: 0,
      premiumCounts: { family: 1 },
    });
    const family = expectMaintenanceReadBack(childless, locale, {
      ...maintenanceAsked,
      dependentChildren: 0,
      premiumCounts: { family: 1 },
    });
    expect(family).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-075', 'PD-621'],
    });
    expect(family.explanation).toContain(
      en
        ? 'family premium: 1 entered, at most 0'
        : 'family premium 填了 1 项，最多 0 项',
    );
    expect(premiumErrors(childless)).toEqual({
      'family-maintenance-premium-family':
        'benefits.maintenance.premiumFamilyError',
    });
    childless.timeline.familyMaintenance!.premiumCounts = {};
    expect(maintenanceFinancial(childless, locale).status).toBe('PASS');
  },
);

// review194-1: SRC-811 Sch. 2 paras. 5–6 count only the higher of
// overlapping premiums, a change from origin/main, which added them up.
test.each(['en', 'zh-CN'] as const)(
  'family maintenance counts only the higher overlapping premium in every read-back (%s)',
  (locale) => {
    const en = locale === 'en';
    // The review probe: £380 a week against £363.25 for the couple and the
    // pensioner premium, where adding the disability premium gave £427.25.
    const overlapAnswers = {
      ...maintenanceAnswers,
      dependentChildren: 0,
      premiumCounts: { pensioner: 1, disability: 1 },
      weeklyNetIncome: 380,
    };
    const overlapping = maintenanceDraft(overlapAnswers);
    const overlap = expectMaintenanceReadBack(
      overlapping,
      locale,
      overlapAnswers,
    );
    expect(overlap.status).toBe('PASS');
    expect(overlap.explanation).toContain('£363.25');
    expect(overlap.explanation).toContain(
      en
        ? 'the disability premium does not apply in addition to the pensioner premium'
        : 'disability premium 不与 pensioner premium 叠加',
    );
    expect(overlap.sources).toContainEqual({
      srcId: 'SRC-811',
      locator: 'Sch. 2 paras. 5–6',
    });
    expect(premiumErrors(overlapping)).toEqual({});

    // Para. 6(2) leaves open whether a child's enhanced disability premium
    // applies with a pensioner premium (PD-640).
    const unsettledDraft = maintenanceDraft({
      ...maintenanceAnswers,
      premiumCounts: { pensioner: 1, enhancedDisabledChild: 1, carer: 1 },
    });
    const unsettled = expectMaintenanceReadBack(unsettledDraft, locale, {
      ...maintenanceAsked,
      premiumCounts: { pensioner: 1, enhancedDisabledChild: 1 },
    });
    expect(unsettled).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-075', 'PD-640'],
    });
    expect(unsettled.explanation).toContain(
      en ? 'paragraph 6(2)' : '第 6(2) 段',
    );
    expect(premiumErrors(unsettledDraft)).toEqual({});
  },
);

// review194-1: when savings meet the ordinary financial requirement the
// maintenance counts are not read, so they neither block the questionnaire
// nor travel in a link.
test.each(['en', 'zh-CN'] as const)(
  'family maintenance premium limits do not block when the ordinary requirement is met (%s)',
  (locale) => {
    const draft = maintenanceDraft({
      applicationDate: '2026-10-01',
      decisionDate: '2026-11-01',
      adultCoupleWithOnlyChildDependants: true,
      dependentChildren: 0,
      premiumsConfirmed: true,
      premiumCounts: { family: 2, carer: 3 },
      weeklyNetIncome: 100,
      weeklyHousing: 0,
      weeklyCouncilTax: 0,
      cashSavings: 0,
      evidence: true,
      accommodation: true,
    });
    draft.timeline.cashSavings = 50000;
    expect(premiumErrors(draft)).toEqual({});
    expect(premiumErrors({ ...draft, step: 5 })).toEqual({});
    const checked = expectMaintenanceReadBack(draft, locale, {
      applicationDate: '2026-10-01',
      evidence: true,
      accommodation: true,
    });
    expect(checked.status).toBe('PASS');

    draft.timeline.cashSavings = 0;
    expect(premiumErrors(draft)).toEqual({
      'family-maintenance-premium-family':
        'benefits.maintenance.premiumFamilyError',
      'family-maintenance-premium-carer':
        'benefits.maintenance.premiumCarerError',
    });
    expect(maintenanceFinancial(draft, locale).status).toBe('UNKNOWN');
  },
);

// Task 194 wrap-up: the check that the lower and higher severe disability
// rates are not both entered follows the same test as the count limits, so it
// blocks only while the maintenance basis decides the result.
test.each(['en', 'zh-CN'] as const)(
  'family maintenance severe disability rates do not block when the ordinary requirement is met (%s)',
  (locale) => {
    const premiumCounts = {
      severeDisabilityLower: 1,
      severeDisabilityHigher: 1,
    };
    const draft = maintenanceDraft({ ...maintenanceAnswers, premiumCounts });
    draft.timeline.cashSavings = 50000;
    expect(premiumErrors(draft)).toEqual({});
    expect(premiumErrors({ ...draft, step: 5 })).toEqual({});
    const met = expectMaintenanceReadBack(draft, locale, {
      applicationDate: maintenanceAnswers.applicationDate,
      evidence: true,
      accommodation: true,
    });
    expect(met.status).toBe('PASS');

    draft.timeline.cashSavings = 0;
    const severeErrors = {
      'family-maintenance-premium-severeDisabilityLower':
        'benefits.maintenance.severeDisabilityError',
      'family-maintenance-premium-severeDisabilityHigher':
        'benefits.maintenance.severeDisabilityError',
    };
    expect(premiumErrors(draft)).toEqual(severeErrors);
    expect(premiumErrors({ ...draft, step: 5 })).toEqual(severeErrors);
    const unmet = expectMaintenanceReadBack(draft, locale, {
      ...maintenanceAsked,
      premiumCounts,
    });
    expect(unmet).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-075', 'PD-621'],
    });
    expect(unmet.explanation).toContain(
      locale === 'en'
        ? 'Use only one severe disability premium rate for the couple.'
        : '同一伴侣家庭的 severe disability premium 只能用一个档次。',
    );
  },
);

test('UK draft and share decoders reject invalid family maintenance answers', () => {
  const draft = createDraft();
  for (const familyMaintenance of [
    null,
    [],
    '',
    { decisionDate: '2026-02-30' },
    { applicationDate: '' },
    { evidence: '' },
    { premiumsConfirmed: '' },
    { accommodation: 'maybe' },
    { adultCoupleWithOnlyChildDependants: 1 },
    { weeklyCouncilTax: '0' },
    { dependentChildren: true },
    { premiumCounts: [] },
    { premiumCounts: { carer: '1' } },
    { premiumCounts: { unknown: 1 } },
  ]) {
    for (const key of ['timeline', 'principal']) {
      const value = {
        ...draft,
        [key]: { ...draft.timeline, familyMaintenance },
      };
      expect(ukModule.decodeDraft(value)).toBeUndefined();
      expect(decodeDraft(btoa(JSON.stringify(value)))).toBeUndefined();
    }
  }
});

// One page of the questionnaire each: answers under which it asks for amounts,
// others that hide those questions again, and amounts it does not accept.
const amountPages: {
  page: string;
  step: number;
  id: string;
  person: (amounts: object, hidden: boolean) => Partial<PersonTimeline>;
  amounts: object[];
}[] = [
  {
    page: 'the partner’s benefits',
    step: 5,
    id: 'family-maintenance-',
    person: (amounts, hidden) => ({
      episodes: [
        {
          route: 'FAMILY_PARTNER_OR_PARENT',
          role: 'MAIN',
          familyPermission: 'PARTNER_FIVE_YEAR',
          validFrom: '2021-10-01',
          validTo: '2027-06-01',
        },
      ],
      relationships: [{ type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' }],
      ...(!hidden && { partnerSpecifiedBenefit: true }),
      familyMaintenance: {
        applicationDate: '2026-11-28',
        decisionDate: '2027-01-15',
        adultCoupleWithOnlyChildDependants: true,
        dependentChildren: 0,
        premiumsConfirmed: true,
        weeklyNetIncome: 150,
        weeklyHousing: 0,
        weeklyCouncilTax: 0,
        cashSavings: 0,
        ...amounts,
      },
    }),
    amounts: [
      { weeklyNetIncome: -50 },
      { weeklyHousing: 42.001 },
      { dependentChildren: 1.5 },
      { premiumCounts: { carer: -1 } },
    ],
  },
  {
    page: 'the settlement salary',
    step: 2,
    id: 'episode-0-row-e-',
    person: (amounts, hidden) => ({
      episodes: [
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2021-12-20',
          validTo: '2027-06-30',
          socCode: '2112',
          salary: 40000,
          retainedTier2Application: true,
          skilledWorkerRowE: {
            date: '2026-11-28',
            qualifying: !hidden,
            ...amounts,
          },
        },
      ],
    }),
    amounts: [{ eligiblePay: -100 }, { weeklyHours: 0 }, { weeklyHours: -1 }],
  },
  {
    page: 'a student’s funds',
    step: 2,
    id: 'episode-0-student-',
    person: (amounts, hidden) => ({
      episodes: [
        {
          route: 'STUDENT',
          role: 'MAIN',
          validFrom: '2026-12-01',
          validTo: '2027-06-30',
          studentFunds: {
            appliedOn: hidden ? '2020-01-01' : '2026-11-30',
            applicationKind: 'entry-clearance',
            studyType: 'london',
            courseMonths: 9,
            outstandingFees: 5000,
            accommodationDeposit: 0,
            ...amounts,
          },
        },
      ],
    }),
    amounts: [{ cash: -5 }, { courseMonths: 0 }, { outstandingFees: -1 }],
  },
];
test.each(amountPages)(
  'an amount on $page still to be corrected does not lose the draft',
  ({ step, id, person, amounts }) => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    const base = skilledWorkerDraft();
    const draftWith = (typed: object, hidden = false): Draft => ({
      ...base,
      timeline: { ...base.timeline, ...person(typed, hidden) },
    });
    const readBack = (draft: Draft) => {
      storage.set('uk-immigration-draft-v1', JSON.stringify(draft));
      return draftStorage();
    };
    const link = (draft: Draft) =>
      decodeDraft(Buffer.from(JSON.stringify(draft)).toString('base64url'));
    for (const typed of amounts) {
      const [key, value] = Object.entries(typed)[0];
      const error =
        key === 'premiumCounts'
          ? `${id}premium-${Object.keys(value)[0]}`
          : id + key;
      // Not finished: read back as typed, and its step asks to correct it.
      const open = { ...draftWith(typed), step, completed: false };
      expect(readBack(open), error).toEqual({ draft: open, available: true });
      expect(Object.keys(validateStep(open))).toEqual([error]);
      // Finished, it goes back to that step, and a link is refused.
      const finished = draftWith(typed);
      expect(readBack(finished), error).toEqual({
        draft: { ...finished, step, completed: false },
        available: true,
      });
      expect(link(finished)).toBeUndefined();
      // Once the question is hidden, the check passes over it and so does the
      // result.
      const hidden = draftWith(typed, true);
      expect(validateStep({ ...hidden, step })).toEqual({});
      expect(readBack(hidden)).toEqual({ draft: hidden, available: true });
      expect(ukModule.run(hidden, 'en')).toEqual(
        ukModule.run(draftWith({}, true), 'en'),
      );
    }
    vi.unstubAllGlobals();
  },
);
test('text left in an amount of the maintenance group is read back as unanswered', () => {
  const [{ person }] = amountPages;
  const base = skilledWorkerDraft();
  const open = (amounts: object): Draft => ({
    ...base,
    step: 5,
    completed: false,
    timeline: { ...base.timeline, ...person(amounts, false) },
  });
  // The page holds “5-” as NaN, and storage as null.
  expect(
    ukModule.decodeDraft(
      JSON.parse(
        JSON.stringify(
          open({ weeklyNetIncome: NaN, premiumCounts: { carer: NaN } }),
        ),
      ),
    ),
  ).toEqual(open({ weeklyNetIncome: undefined, premiumCounts: {} }));
});

// A finished Skilled Worker questionnaire with every screening answer given.
function skilledWorkerDraft() {
  const draft = createDraft();
  draft.completed = true;
  draft.step = 8;
  draft.simulationDate = '2026-11-28';
  draft.screening = { criminality: 'no', breach: 'no', debt: 'no' };
  draft.timeline = {
    ...draftReducer(draft, { type: 'date', date: '2026-11-28' }).timeline,
    dateOfBirth: '1991-08-19',
    nationality: 'CHN',
    episodes: [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2021-01-01',
        validTo: '2031-01-01',
        salary: 55000,
        socCode: '2134',
      },
    ],
  };
  return draft;
}

storedReadbackCases(ukModule, skilledWorkerDraft, {
  'the absences list is an object': (draft) => {
    (draft.timeline as Record<string, unknown>).absences = {};
  },
  'a screening answer is not yes, no or blank': (draft) => {
    (draft.screening as Record<string, unknown>).debt = 'maybe';
  },
});

test('a UK link leaves out income for tax years the questionnaire no longer shows (review 98)', () => {
  const draft = skilledWorkerDraft();
  draft.timeline.incomeYears = draft.timeline.incomeYears.map((row) =>
    row.taxYear === '2025-26' ? { ...row, earnings: 43210 } : row,
  );
  // The applicant is a partner, so the principal's income is shown too.
  draft.principal = structuredClone(draft.timeline);
  draft.timeline.episodes = [
    {
      ...draft.timeline.episodes[0],
      role: 'DEPENDANT',
      dependantOf: 'PARTNER',
    },
  ];
  draft.principalScreening = { criminality: 'no', breach: 'no', debt: 'no' };
  draft.principalCompleted = true;
  const earlier = draftReducer(draft, { type: 'date', date: '2025-11-28' });
  expect(visibleIncomeYears(earlier).map((row) => row.taxYear)).not.toContain(
    '2025-26',
  );
  const encoded = encodeDraft({ ...earlier, completed: true });
  const json = Buffer.from(encoded, 'base64url').toString('utf8');
  expect(json).not.toContain('2025-26');
  expect(json).not.toContain('43210');
  const shared = decodeDraft(encoded)!;
  for (const timeline of [shared.timeline, shared.principal!])
    expect(timeline.incomeYears.map((row) => row.taxYear)).toEqual(
      visibleIncomeYears(earlier).map((row) => row.taxYear),
    );
  // The local draft keeps the hidden row for when the date moves back.
  expect(
    earlier.timeline.incomeYears.find((row) => row.taxYear === '2025-26')
      ?.earnings,
  ).toBe(43210);
});

test('a UK link or local draft with a blank government debt answer is reopened, not read as no (review 98)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const local = skilledWorkerDraft();
  draftStorage(local);
  const localJson = storage.get('uk-immigration-draft-v1');
  const blank = skilledWorkerDraft();
  blank.screening.debt = '';
  const run = vi.spyOn(ukModule, 'run');
  expect(readPageResult(ukModule, 'en', encodeDraft(blank))).toEqual({});
  expect(run).not.toHaveBeenCalled();
  expect(storage.get('uk-immigration-draft-v1')).toBe(localJson);
  expect(ukModule.decodeDraft(blank)).toBeUndefined();

  storage.set('uk-immigration-draft-v1', JSON.stringify(blank));
  expect(draftStorage().draft).toEqual({
    ...blank,
    completed: false,
    step: 1,
    principalStep: undefined,
  });
  const page = readPageResult(ukModule, 'en');
  expect(page.result).toBeUndefined();
  expect(page.correction).toContain(`“${t('step.screening', 'en')}”`);
  expect(run).not.toHaveBeenCalled();
  // A "yes" to the criminality question finishes the screening early.
  const shortCircuit = skilledWorkerDraft();
  shortCircuit.screening = { criminality: 'yes', breach: '', debt: '' };
  expect(ukModule.decodeDraft(shortCircuit)).toEqual(shortCircuit);
  run.mockRestore();
  vi.unstubAllGlobals();
});
