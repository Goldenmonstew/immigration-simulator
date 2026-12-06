import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { storedReadbackCases } from './readback-cases';
import { usePathname } from 'next/navigation';
import { SiteShell } from '../components/site-shell';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { readPageResult } from '../lib/page-result';
import { encodeDraft, linkedResultDraft } from '../lib/share';
import type { SpainDraft } from '../lib/spain-draft';
import { spainModule as es } from '../lib/spain-module';
import { draftStorage } from '../lib/storage';
import site from '../app/site.module.css';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

function sharedDraft(): SpainDraft {
  return {
    ...es.createDraft(),
    step: 3,
    completed: true,
    simulationDate: '2026-11-23',
    targets: ['L'],
    timeRecordsComplete: true,
    permits: [{ from: '2017-01-01', study: false }],
    trips: [],
    residence: {
      thirdCountryRegime: true,
      entryRestrictionsClear: true,
      noReturnCommitmentClear: true,
      residentInSpain: true,
      validIdentityDocument: true,
      competentOfficeAndApplication: true,
      criminalCertificateOriginOrResidence: true,
      securityDecision: 'clear',
      nationalAlternatives: [],
      schooling: { children: [] },
    },
  };
}

test('opening a Spanish share link keeps the existing local draft', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const local: SpainDraft = {
    ...es.createDraft(),
    simulationDate: '2026-10-01',
    targets: ['N'],
  };
  draftStorage(es, local);
  const page = readPageResult(es, 'zh-CN', encodeDraft(es, sharedDraft()));
  expect(page.shared).toBe(true);
  // Shown beside the local draft, which it does not replace.
  expect(page.kept).toBe(true);
  expect(page.draft?.simulationDate).toBe('2026-11-23');
  expect(JSON.parse(storage.get('es-immigration-draft-v1')!)).toEqual(local);
  expect(draftStorage(es).draft).toEqual(local);
});

test('result, edit and comparison links carry the Spanish scenario', () => {
  const encoded = encodeDraft(es, sharedDraft());
  const shared = linkedResultDraft(es, `#s=${encoded}`);
  expect(shared?.draft?.simulationDate).toBe('2026-11-23');
  expect(shared?.resultHash).toBe(`#s=${encoded}`);
  const own = linkedResultDraft(es, `#draft=${encoded}`);
  expect(own?.draft?.targets).toEqual(['L']);
  expect(own?.resultHash).toBe('');
});

test.each(['zh-CN', 'en'] as const)(
  'skipping to the main content keeps a Spanish scenario fragment in %s',
  (locale) => {
    for (const page of ['', 'simulate', 'result', 'whatif', 'policy']) {
      vi.mocked(usePathname).mockReturnValue(`/spain${page && `/${page}`}`);
      const html = renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          <SiteShell>
            <main id="main">Content</main>
          </SiteShell>
        </LocaleContext>,
      );
      expect(html).toContain(
        `href="/spain/about">${t('site.about', locale)}</a>`,
      );
      expect(html).not.toContain('href="/uk/about"');
      const scenario = ['simulate', 'result', 'whatif'].includes(page);
      expect(html.includes(`<button type="button" class="${site.skip}">`)).toBe(
        scenario,
      );
      expect(html.includes(`class="${site.skip}" href="#main"`)).toBe(
        !scenario,
      );
    }
  },
);

// recheck-82: a partial detailed U trip list must not hide simple-list trips.
function partialTripDraft(): SpainDraft {
  return {
    ...es.createDraft(),
    step: 6,
    completed: true,
    simulationDate: '2026-11-28',
    targets: ['U'],
    timeRecordsComplete: true,
    trips: [
      { departed: '2023-02-01', returned: '2023-10-01' },
      { departed: '2025-05-01', returned: '2025-05-15' },
    ],
    freeMovement: {
      person: 'eu-eea-swiss',
      residenceFrom: '2020-01-01',
      history: [{ from: '2020-01-01', basis: 'employment', documented: true }],
      trips: [
        { departed: '2025-05-01', returned: '2025-05-15', reason: 'ordinary' },
      ],
      noExecutedExpulsion: true,
      noOfficialRestriction: true,
    },
  };
}

test('a partial U trip list keeps the earlier simple-list trip on the result page and share link', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const draft = partialTripDraft();
  const state = (
    page: ReturnType<typeof readPageResult<SpainDraft, never>>,
  ) => {
    const p = page.result?.columns[0].pathways[0];
    return [p?.status, p?.earliestDate];
  };
  const own = readPageResult(es, 'zh-CN', draft);
  const shared = readPageResult(es, 'zh-CN', encodeDraft(es, draft));
  expect(state(own)).toEqual(['UNKNOWN', undefined]);
  expect(state(shared)).toEqual(state(own));
  const confirmed: SpainDraft = {
    ...draft,
    freeMovement: {
      ...draft.freeMovement,
      trips: [
        { departed: '2023-02-01', returned: '2023-10-01', reason: 'ordinary' },
        ...draft.freeMovement.trips!,
      ],
    },
  };
  const confirmedOwn = readPageResult(es, 'zh-CN', confirmed);
  expect(state(confirmedOwn)).toEqual(['FUTURE', '2028-10-01']);
  expect(
    state(readPageResult(es, 'zh-CN', encodeDraft(es, confirmed))),
  ).toEqual(state(confirmedOwn));
});

test('legacy Spanish forms with malformed permit fields are not migrated', () => {
  const legacy = {
    simulationDate: '2026-11-21',
    permits: [{ from: '2010-01-01', to: '', study: false }],
    trips: [],
    route: 'general',
    marriedOn: '',
  };
  expect(es.decodeDraft(legacy)?.permits).toEqual([
    { from: '2010-01-01', study: false },
  ]);
  for (const permit of [
    { from: '2010-01-01', to: 123, study: false },
    { from: '2010-01-01', study: 'true' },
    { from: '2010-01-01', to: 'not-a-date' },
  ]) {
    const bad = { ...legacy, permits: [permit] };
    expect(es.decodeDraft(bad)).toBeUndefined();
    const encoded = btoa(JSON.stringify({ country: 'es', v: 1, draft: bad }))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '');
    expect(readPageResult(es, 'zh-CN', encoded).result).toBeUndefined();
  }
  expect(
    es.decodeDraft({ ...legacy, route: 'marriage', marriedOn: 'soon' }),
  ).toBeUndefined();
});

test('a stored Spanish result draft with an unknown target is not assessed', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const tampered = { ...sharedDraft(), targets: ['L', 'X'] };
  storage.set('es-immigration-draft-v1', JSON.stringify(tampered));
  // A draft a share link would reject shows the empty result page.
  expect(readPageResult(es, 'zh-CN')).toEqual({});
  expect(storage.get('es-immigration-draft-v1')).toBe(JSON.stringify(tampered));
  expect(
    readPageResult(es, 'zh-CN', tampered as unknown as SpainDraft).result,
  ).toBeUndefined();
});

test('confirmed ordinary trips over the limit stay NOT_MET beside an unconfirmed short trip (review125-1)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const base = partialTripDraft();
  const draft: SpainDraft = {
    ...base,
    trips: [{ departed: '2025-05-01', returned: '2025-05-15' }],
    freeMovement: {
      ...base.freeMovement,
      residenceFrom: '2021-11-01',
      history: [{ from: '2021-11-01', basis: 'employment', documented: true }],
      trips: [
        { departed: '2024-02-01', returned: '2024-06-01', reason: 'ordinary' },
        { departed: '2024-06-15', returned: '2024-10-15', reason: 'ordinary' },
      ],
    },
  };
  draftStorage(es, draft);
  for (const page of [
    readPageResult(es, 'zh-CN'),
    readPageResult(es, 'zh-CN', draft),
    readPageResult(es, 'zh-CN', encodeDraft(es, draft)),
  ]) {
    const p = page.result?.columns[0].pathways[0];
    expect(p?.checks.find((c) => c.id === 'ES-U04')?.status).toBe('NOT_MET');
    expect(p?.status).toBe('NOT_MET');
  }
});

test('an old criminal certificate answer of "no" reads back unanswered; "yes" is kept (review125-1)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const residence = { ...sharedDraft().residence };
  delete residence.criminalCertificateOriginOrResidence;
  const old = (answer: unknown) => ({
    ...sharedDraft(),
    residence: { ...residence, criminalCertificatesWhereRequired: answer },
  });
  const envelope = (draft: object) =>
    btoa(JSON.stringify({ country: 'es', v: 1, draft }))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '');
  for (const [answer, kept] of [
    [false, undefined],
    [null, undefined],
    [true, true],
  ] as const) {
    storage.set('es-immigration-draft-v1', JSON.stringify(old(answer)));
    const own = readPageResult(es, 'zh-CN');
    const shared = readPageResult(es, 'zh-CN', envelope(old(answer)));
    for (const page of [own, shared]) {
      expect(page.draft?.residence).not.toHaveProperty(
        'criminalCertificatesWhereRequired',
      );
      expect(page.draft?.residence.criminalCertificateOriginOrResidence).toBe(
        kept,
      );
      const p = page.result?.columns[0].pathways[0];
      const cert = p?.checks.find((c) => c.id === 'ES-L12-CERT');
      expect([cert?.status, p?.status]).toEqual(
        kept ? ['MET', 'MET'] : ['UNKNOWN', 'UNKNOWN'],
      );
    }
  }
});

test('legacy forms reject null study and keep a valid marriage date behind a blank one (review125-1)', () => {
  const legacy = {
    simulationDate: '2026-11-21',
    permits: [{ from: '2010-01-01', study: null }],
    trips: [],
    route: 'marriage',
    marriedOn: '',
    marriedToSpaniard: '2025-06-01',
  };
  expect(es.decodeDraft(legacy)).toBeUndefined();
  expect(
    es.decodeDraft({ ...legacy, permits: [{ from: '2010-01-01' }] })
      ?.marriedToSpaniard,
  ).toBe('2025-06-01');
});

test('a draft missing a section reads back the same from every entry and does not throw (review125-1)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const draft: Partial<SpainDraft> = partialTripDraft();
  delete draft.freeMovement;
  storage.set('es-immigration-draft-v1', JSON.stringify(draft));
  const pages = [
    readPageResult(es, 'zh-CN'),
    readPageResult(es, 'zh-CN', draft as SpainDraft),
    readPageResult(es, 'zh-CN', encodeDraft(es, draft as SpainDraft)),
  ];
  for (const page of pages) {
    expect(page.draft?.freeMovement).toEqual({});
    expect(page.correction).toBe(pages[0].correction);
    expect(page.result?.columns[0].pathways[0].status).toBe(
      pages[0].result?.columns[0].pathways[0].status,
    );
  }
});

storedReadbackCases(es, sharedDraft, {
  // recheck 82: an unknown target
  'a target is unknown': (draft) => {
    draft.targets = ['L', 'X'];
  },
  // Task 142 (merged from main): the temporary protection answer is yes or no.
  'a temporary protection answer is a string': (draft) => {
    (draft.permits as Record<string, unknown>[])[0].temporaryProtection = 'yes';
  },
});

// Task 142: Ukraine temporary protection was added to the step-one permit row
// and to the EU period categories. Earlier answers keep their meaning.
test('temporary protection answers round-trip, and earlier drafts and shares keep their permit rows and period categories (task 142)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const envelope = (draft: object) =>
    btoa(JSON.stringify({ country: 'es', v: 1, draft }))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '');
  const pages = (draft: SpainDraft) => {
    storage.set('es-immigration-draft-v1', JSON.stringify(draft));
    return [
      readPageResult(es, 'zh-CN'),
      readPageResult(es, 'zh-CN', envelope(draft)),
    ];
  };
  const rows = (page: ReturnType<typeof pages>[number]) =>
    Object.fromEntries(
      page.result!.columns[0].pathways.flatMap((p) =>
        p.checks.map((c) => [c.id, c.status]),
      ),
    );
  const permits = [
    { from: '2022-04-01', to: '2025-06-30', study: false },
    { from: '2025-07-01', study: false },
  ];
  const old: SpainDraft = {
    ...sharedDraft(),
    simulationDate: '2027-04-02',
    targets: ['L', 'E'],
    permits,
    residence: {
      ...sharedDraft().residence,
      tripDetails: [],
      periods: [
        {
          from: '2022-04-01',
          to: '2025-06-30',
          territory: 'spain',
          kind: 'protection',
        },
        { from: '2025-07-01', territory: 'spain', kind: 'residence' },
      ],
    },
  };
  for (const page of pages(old)) {
    expect(page.draft?.permits).toEqual(permits);
    expect(page.draft?.residence.periods?.[0].kind).toBe('protection');
    const r = rows(page);
    expect([r['ES-L01-PERMIT'], r['ES-E01']]).toEqual(['MET', 'MET']);
    expect(r).not.toHaveProperty('ES-L15');
    expect(r).not.toHaveProperty('ES-E10');
  }
  const marked: SpainDraft = {
    ...old,
    permits: [{ ...permits[0], temporaryProtection: true }, permits[1]],
    residence: {
      ...old.residence,
      periods: [
        { ...old.residence.periods![0], kind: 'temporary-protection' },
        old.residence.periods![1],
      ],
    },
  };
  const [own, shared] = pages(marked);
  for (const page of [own, shared]) {
    expect(page.draft?.permits?.[0].temporaryProtection).toBe(true);
    expect(page.draft?.residence.periods?.[0].kind).toBe(
      'temporary-protection',
    );
    expect(rows(page)).toMatchObject({
      'ES-L01-PERMIT': 'MET',
      'ES-L15': 'MET',
      // Whether past protection counts for EU status is unconfirmed (review142-2).
      'ES-E01': 'UNKNOWN',
      'ES-E10': 'MET',
      'ES-E11': 'UNKNOWN',
    });
  }
  expect(rows(shared)).toEqual(rows(own));
});

// review142-1: a mark in only one record applies on the result and comparison pages.
test('a temporary protection mark in only the permit list also reaches E on the result and comparison pages (review142-1, review142-2)', () => {
  const draft: SpainDraft = {
    ...sharedDraft(),
    simulationDate: '2027-04-02',
    targets: ['L', 'E'],
    permits: [
      {
        from: '2022-04-01',
        to: '2025-05-31',
        study: false,
        temporaryProtection: true,
      },
      { from: '2025-06-01', study: false },
    ],
    residence: {
      ...sharedDraft().residence,
      tripDetails: [],
      periods: [
        {
          from: '2022-04-01',
          to: '2025-05-31',
          territory: 'spain',
          kind: 'residence',
        },
        { from: '2025-06-01', territory: 'spain', kind: 'residence' },
      ],
    },
  };
  const pastProtection = (d: SpainDraft) =>
    es
      .run(d, 'zh-CN')
      .columns[0].pathways.flatMap((p) => p.checks)
      .find((c) => c.id === 'ES-E11')?.status;
  expect(pastProtection(draft)).toBe('UNKNOWN');
  expect(pastProtection(es.whatif.apply(draft, es.whatif.initial(draft)))).toBe(
    'UNKNOWN',
  );
  expect(
    readPageResult(es, 'zh-CN', encodeDraft(es, draft))
      .result?.columns[0].pathways.flatMap((p) => p.checks)
      .find((c) => c.id === 'ES-E11')?.status,
  ).toBe('UNKNOWN');
});

// review142-2: protection only in the permit list still reaches E10 on every page.
test('protection held on the filing day and entered only in the permit list fails E on the result and comparison pages (review142-2)', () => {
  const draft: SpainDraft = {
    ...sharedDraft(),
    simulationDate: '2026-06-15',
    targets: ['E'],
    permits: [
      { from: '2021-01-01', to: '2026-05-31', study: false },
      { from: '2026-06-01', study: false, temporaryProtection: true },
    ],
    residence: {
      ...sharedDraft().residence,
      tripDetails: [],
      periods: [
        {
          from: '2021-01-01',
          to: '2026-05-31',
          territory: 'spain',
          kind: 'residence',
        },
      ],
    },
  };
  const e10 = (result?: ReturnType<typeof es.run>) =>
    result?.columns[0].pathways
      .flatMap((p) => p.checks)
      .find((c) => c.id === 'ES-E10')?.status;
  expect(e10(es.run(draft, 'zh-CN'))).toBe('NOT_MET');
  expect(
    e10(es.run(es.whatif.apply(draft, es.whatif.initial(draft)), 'zh-CN')),
  ).toBe('NOT_MET');
  expect(e10(readPageResult(es, 'zh-CN', encodeDraft(es, draft)).result)).toBe(
    'NOT_MET',
  );
});

// review142-3: drafts simulated before 2022-03-04 must still evaluate.
test('an ordinary residence draft simulated in 2021 reads back from storage, a share link and the comparison page (review142-3)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const draft: SpainDraft = {
    ...sharedDraft(),
    simulationDate: '2021-06-15',
    permits: [{ from: '2015-01-01', study: false }],
  };
  storage.set('es-immigration-draft-v1', JSON.stringify(draft));
  // As on main: an application before RD 1155/2024 took effect is a transition check.
  const first = (result?: ReturnType<typeof es.run>) =>
    result?.columns[0].pathways[0].checks.map((c) => [c.id, c.status]);
  const expected = [['ES-TRANSITION', 'UNKNOWN']];
  expect(first(readPageResult(es, 'zh-CN').result)).toEqual(expected);
  expect(
    first(readPageResult(es, 'zh-CN', encodeDraft(es, draft)).result),
  ).toEqual(expected);
  expect(
    first(es.run(es.whatif.apply(draft, es.whatif.initial(draft)), 'zh-CN')),
  ).toEqual(expected);
});

// review142-3: the questionnaire names the permit category only; the result page explains the EU treatment.
test.each(['zh-CN', 'en'] as const)(
  'the temporary protection option does not state how it counts for EU status in %s (review142-3)',
  (locale) => {
    const label = t('es.option.temporary-protection', locale);
    expect(label).toContain('2022/382');
    expect(label).not.toMatch(/欧盟|EU|长居|long-term/);
  },
);

test('the policy page marks 2026-06-22 as the signature date of SEM 2/2026 (review142-3)', () => {
  const change = es.policy.changelog.find((c) => c.date === '2026-06-22');
  expect(change?.title).toContain('签署');
  expect(change?.titleEn).toContain('signed');
});
