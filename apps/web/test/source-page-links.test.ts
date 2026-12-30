import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Locale } from '@uk-immigration/engine';
import {
  unitedStatesFull2026_11,
  type SourceRef,
} from '@uk-immigration/policy-data';
import {
  isPdfSource,
  sourceDocumentUrl,
  sourceLink,
  sourceLocatorPage,
  sourceView,
} from '../lib/source-link';
import { readPageResult } from '../lib/page-result';
import { sourceArchiveUrls, sourcePages, sourceUrls } from '../lib/sources';
import { linkedResultDraft } from '../lib/share';
import { readStoredDraft } from '../lib/storage';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import { australiaModule } from '../lib/australia-module';
import { canadaModule } from '../lib/canada-module';
import { germanyModule } from '../lib/germany-module';
import { greeceModule } from '../lib/greece-module';
import { irelandModule } from '../lib/ireland-module';
import { japanModule } from '../lib/japan-module';
import { malaysiaModule } from '../lib/malaysia-module';
import { newZealandModule } from '../lib/new-zealand-module';
import { portugalModule } from '../lib/portugal-module';
import { siteCountries, type CountryId } from '../lib/site-countries';
import { spainModule } from '../lib/spain-module';
import { ukModule } from '../lib/uk-module';
import { unitedStatesModule } from '../lib/united-states-module';
import { australiaMachine } from '../lib/australia-machine';
import { canadaMachine } from '../lib/canada-machine';
import { germanyMachine } from '../lib/germany-machine';
import { irelandMachine } from '../lib/ireland-machine';
import { japanMachine } from '../lib/japan-machine';
import type { QuestionnaireMachine } from '../lib/machine';
import { newZealandMachine } from '../lib/new-zealand-machine';
import { unitedStatesMachine } from '../lib/united-states-machine';
import main from './fixtures/source-links-task169-inputs.json';
import {
  assessment,
  bothLocales,
  expectBaseline,
  mergeEqual,
} from './baseline';

test('review185-1 cites the lodgement waiver provisions for dated visitor confirmations', () => {
  const report = readFileSync(
    new URL(
      '../../../docs/tasks/reports/185-au-nz-rare-limits.md',
      import.meta.url,
    ),
    'utf8',
  );
  const confirmation = report
    .split('\n')
    .find((line) => line.startsWith('2. **澳大利亚单路径确认日期。**'));
  expect(confirmation).toContain('SRC-069 s 46(1A)(a)–(d)');
  expect(confirmation).toContain('SRC-681 的 *After you request a waiver*');
  expect(confirmation).not.toContain('1214C(2)');
});

test('SRC-652 links to the FAM passage that cites the reconsideration rule', () => {
  const ref = unitedStatesFull2026_11.values.homeResidence.sources.find(
    ({ srcId }) => srcId === 'SRC-652',
  )!;
  expect(ref.locator).toContain('504.11-4(A)–(C) (citing 22 CFR 42.81(e))');
  expect(sourceLink(ref, sourceUrls)).toBe(
    'https://fam.state.gov/FAM/09FAM/09FAM050411.html',
  );
  const register = readFileSync(
    new URL('../../../docs/SOURCES.md', import.meta.url),
    'utf8',
  )
    .split('\n')
    .find((line) => line.startsWith('| SRC-652 |'));
  expect(register).toContain('504.11-4(A)–(C)');
  expect(register).toContain('引 22 CFR 42.81(e)');
});

type AssessmentModule = Pick<
  CountryModule<CountryDraft, never>,
  'id' | 'createDraft' | 'run' | 'policy'
>;

const countries = {
  au: australiaModule,
  ca: canadaModule,
  de: germanyModule,
  es: spainModule,
  gr: greeceModule,
  ie: irelandModule,
  jp: japanModule,
  my: malaysiaModule,
  nz: newZealandModule,
  pt: portugalModule,
  uk: ukModule,
  us: unitedStatesModule,
} satisfies Record<CountryId, AssessmentModule>;

const profiles = {
  au: {},
  ca: {
    goals: ['CA-RESIDENCY', 'CA-CITIZENSHIP'],
    answers: { permanentResident: '2020-01-10', trips: [] },
  },
  de: {
    birthDate: '1990-06-20',
    routes: ['R01', 'R02', 'R07'],
    permits: [{ kind: 'skilled', from: '2022-05-23' }],
  },
  es: {
    targets: ['L', 'N', 'E'],
    route: 'general',
    permits: [{ from: '2017-01-01', study: false }],
  },
  gr: {
    pathways: ['GR-LONG-TERM'],
    permits: [{ kind: 'regular', from: '2022-06-01' }],
  },
  ie: {
    pathways: ['IE-NATURALISATION'],
    permissions: [{ kind: 'stamp4', from: '2016-01-01' }],
    dateOfBirth: '1985-01-01',
  },
  jp: { stayStart: '2014-04-01', reentry: [{ route: 'ordinary' }] },
  my: {
    targets: ['cit-naturalisation', 'pass-employment'],
    nationality: 'CN',
    dateOfBirth: '1985-06-01',
  },
  nz: {
    goals: ['citizenship'],
    answers: {
      dateOfBirth: '1990-01-01',
      firstArrival: '2019-01-01',
      residentVisa: { granted: '2020-01-01', category: 'general' },
      trips: [],
    },
  },
  pt: {
    route: 'other',
    targets: ['permanent'],
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
  },
  uk: {},
  us: {
    pathway: 'US-NATURALIZATION',
    dateOfBirth: '1990-05-01',
    permanentResident: '2022-03-01',
    conditional: 'none',
    stateResidenceFrom: '2020-01-01',
  },
};

const locales: Locale[] = ['en', 'zh-CN'];
beforeAll(() =>
  vi.useFakeTimers({ now: new Date('2026-12-02T12:00:00Z'), toFake: ['Date'] }),
);
afterAll(() => vi.useRealTimers());

const dates = ['2025-11-21', '2026-12-02', '2027-07-01'];

function results(country: AssessmentModule) {
  return dates.flatMap((simulationDate) =>
    locales.map((locale) => ({
      simulationDate,
      locale,
      result: country.run(
        {
          ...country.createDraft(),
          ...profiles[country.id],
          simulationDate,
          completed: true,
        },
        locale,
      ),
    })),
  );
}

// Keep the existing snapshot keys for the twelve country assessment profiles.
test.each(siteCountries)(
  '$id keeps the origin/main assessment output',
  ({ id }) => {
    const cases = results(countries[id]);
    const output = (simulationDate: string) =>
      bothLocales((locale) => {
        const { result } = cases.find(
          (input) =>
            input.simulationDate === simulationDate && input.locale === locale,
        )!;
        expect(result.columns.some(({ pathways }) => pathways.length)).toBe(
          true,
        );
        return assessment(result);
      });
    expectBaseline(
      mergeEqual(Object.fromEntries(dates.map((date) => [date, output(date)]))),
    );
  },
);

function references(country: AssessmentModule) {
  const { policy } = country;
  const refs = [
    ...policy.ruleSets.flatMap((set) => set.sources),
    ...Object.values(policy.rules).flatMap((rules) =>
      rules.flatMap((rule) => rule.sources),
    ),
    ...Object.values(policy.parameters).flatMap((set) =>
      Object.values(set.values).flatMap((parameter) => parameter.sources),
    ),
    ...policy.changelog.flatMap((change) => change.sources),
    ...results(country).flatMap(({ result }) =>
      result.columns.flatMap((column) =>
        column.pathways.flatMap((pathway) =>
          pathway.checks.flatMap((check) => check.sources),
        ),
      ),
    ),
  ];
  return new Map(refs.map((ref) => [JSON.stringify(ref), ref])).values();
}

test.each(main.cases)(
  'baseline $country / old draft and share assessment / $scenario',
  ({ country: id, version, stored, shared }) => {
    const country = countries[id as CountryId] as unknown as CountryModule<
      CountryDraft,
      never
    >;
    // The envelope is the payload of a link written by origin/main.
    const encoded = Buffer.from(
      JSON.stringify({ country: id, v: version, draft: shared ?? stored }),
    ).toString('base64url');
    const saved = readStoredDraft(country, stored);
    const comparison = linkedResultDraft(country, `#draft=${encoded}`)?.draft;
    expect(saved?.completed).toBe(true);
    expect(comparison?.completed).toBe(true);
    const sharedDraft = linkedResultDraft(country, `#s=${encoded}`)?.draft;
    expect(sharedDraft?.completed).toBe(true);
    const assess = (input: CountryDraft | string) =>
      bothLocales((locale) => {
        const { result } = readPageResult(country, locale, input, 'refresh');
        expect(result).toBeDefined();
        return assessment(result!);
      });
    expectBaseline(
      mergeEqual({
        saved: assess(saved!),
        shared: assess(encoded),
        legacyComparison: assess(comparison!),
      }),
    );
  },
);

// Rules put together in one check can cite the same provision (task 276).
test.each(
  [
    australiaMachine,
    canadaMachine,
    germanyMachine,
    irelandMachine,
    japanMachine,
    newZealandMachine,
    unitedStatesMachine,
  ].map((machine) => [
    machine.country,
    machine as unknown as QuestionnaireMachine<CountryDraft>,
  ]) as [string, QuestionnaireMachine<CountryDraft>][],
)('the app gets each source of a %s check once', (id, machine) => {
  const { stored } = main.cases.find(({ country }) => country === id)!;
  const { draft } = machine.decodeStoredDraft(
    { country: id, draft: stored },
    dates[1],
  );
  const checks = machine
    .run(draft!, 'en', dates[1])
    .columns.flatMap(({ pathways }) =>
      pathways.flatMap(({ checks }) => checks),
    );
  expect(checks.length).toBeGreaterThan(0);
  for (const check of checks) {
    const cited = check.sources.map(
      ({ srcId, locator }) => `${srcId} ${locator}`,
    );
    expect(cited, check.id).toEqual([...new Set(cited)]);
  }
});

// Gazette arts. 31 and 32.1 start on p3, arts. 32.3 and 32.6 on p4,
// and arts. 32.11 and 32.13 on p5 (SRC-278e).
const pstqArticlePages: Readonly<Record<string, number>> = {
  'PSTQ Gazette, arts.31, 32.1': 3,
  'PSTQ Gazette, art.32.1 para.3': 3,
  'PSTQ Gazette, arts.32.3, 32.6, 32.11': 4,
  'PSTQ Gazette, arts.32.3–32.5': 4,
  'PSTQ Gazette, arts.32.6–32.10': 4,
  'PSTQ Gazette, arts.32.11–32.12': 5,
  'PSTQ Gazette, arts.32.13–32.14': 5,
};

function pstqArticlePage({ srcId, locator }: SourceRef) {
  return srcId === 'SRC-278'
    ? pstqArticlePages[locator.split(', printed', 1)[0]]
    : undefined;
}

test.each(siteCountries)('baseline $id / source link targets', ({ id }) => {
  const links = [...references(countries[id])].map((ref) => {
    const url = sourceLink(ref, countries[id].policy.sourceUrls);
    const archive = url && sourceArchiveUrls[sourceDocumentUrl(url)];
    return `${ref.srcId} ${ref.locator} → ${archive ? archive + new URL(url!).hash : url}`;
  });
  expectBaseline([...new Set(links)].sort());
});

// The exceptions are physical PDF pages for locators citing printed gazette
// pagination, and one IRCC disclosure where the question follows two cover pages.
const physicalPageCases: Record<
  string,
  (page: number, document: string, locator: string) => number
> = {
  'SRC-086': (page) => (page < 4103 ? page : page - 4102),
  'SRC-087': (page, document) => {
    if (document.endsWith('20240100049.pdf') && page >= 1151)
      return page - 1150;
    if (document.endsWith('20260100017.pdf') && page >= 433) return page - 432;
    return page;
  },
  'SRC-350': (page) =>
    page >= 2977 ? page - 2976 : page >= 2271 ? page - 2270 : page,
  'SRC-352': (page) => (page >= 35507 ? page - 35506 : page),
  'SRC-356': (page) => (page >= 16483 ? page - 16482 : page),
  'SRC-360': (page) => (page === 9379 ? 11 : page),
  'SRC-375': (page) => (page >= 75063 ? page - 75062 : page),
  'SRC-379': (page) => (page === 430 ? 2 : page),
  'SRC-411': (page, _, locator) =>
    locator.includes('Druckseite') ? page + 6 : page,
  'SRC-478': (page) => (page >= 5717 ? page - 5716 : page),
  'SRC-491': (page) => (page >= 7 ? page - 6 : page),
  'SRC-661': (page, _, locator) => (locator.includes('(Q45)') ? 19 : page),
};

// The registered Diavgeia PDF endpoints force a file download.
const pdfDownloadOnly = new Set(['SRC-550', 'SRC-665']);

// An eCFR link opens the web page of a registered API address: the same day
// and title, and that part, a section in it or that section.
function registeredForms(url: string) {
  const document = sourceDocumentUrl(url);
  const page =
    /^https:\/\/www\.ecfr\.gov\/on\/([\d-]+)\/(title-\d+)\/(?:part|section)-((\w+)(?:\.\d+)?)$/.exec(
      document,
    );
  if (!page) return [document];
  const [, date, title, section, part] = page;
  const api = `https://www.ecfr.gov/api/versioner/v1/full/${date}/${title}.xml`;
  return [`${api}?part=${part}`, `${api}?section=${section}`];
}

test.each(siteCountries)(
  '$id references registered documents and PDF pages',
  ({ id }) => {
    const country: AssessmentModule = countries[id];
    const failures: string[] = [];
    for (const reference of references(country)) {
      const { srcId, locator } = reference;
      const permitted = [
        sourceUrls[srcId],
        ...(sourcePages[srcId] ?? []).map(([, url]) => url),
      ]
        .filter(Boolean)
        .map(sourceDocumentUrl);
      const url = sourceLink(reference, country.policy.sourceUrls);
      const label = srcId + ' ' + locator;
      if (
        !url ||
        !registeredForms(url).some((form) => permitted.includes(form))
      ) {
        failures.push(label + ' → ' + url);
        continue;
      }
      const page = sourceLocatorPage(locator);
      if (
        page === undefined ||
        !isPdfSource(srcId, url) ||
        pdfDownloadOnly.has(srcId)
      )
        continue;
      const document = sourceDocumentUrl(url);
      const expected =
        pstqArticlePage(reference) ??
        physicalPageCases[srcId]?.(page, document, locator) ??
        page;
      if (new URL(url).hash !== '#page=' + expected)
        failures.push(
          label + ' → ' + url + ' (expected page ' + expected + ')',
        );
    }
    expect(failures).toEqual([]);
  },
);

// The physical pages were read from the archived files (task 271).
test.each([
  ['SRC-797', 'Pub. L. 94-484 §601(c), (f)', 59],
  ['SRC-797', 'Pub. L. 95-83 §307(q)', 12],
  ['SRC-799', 'Pub. L. 103-416 §220(a)–(c)', 15],
  ['SRC-800', 'Pub. L. 104-208, div. C §622', 696],
  ['SRC-800', 'Pub. L. 107-273 §11018', 69],
  ['SRC-801', 'Pub. L. 107-296 §§451, 471, 1512, 1517', 61],
  ['SRC-803', '52 FR 42590', 168],
  ['SRC-804', '56 FR 30422', 124],
])('%s %s opens at the cited page', (srcId, cited, page) => {
  const { policy } = unitedStatesModule;
  const [ref, ...others] = [...references(unitedStatesModule)].filter(
    (source) => source.srcId === srcId && source.locator.startsWith(cited),
  );
  expect(others).toEqual([]);
  expect(sourceLink(ref, policy.sourceUrls)).toMatch(
    new RegExp(`\\.pdf#page=${page}$`),
  );
});

// The page an eCFR link opens is one section, or the part for a range of
// sections, so another section in the same citation could not be opened.
test('each eCFR citation of the United States names one section or range', () => {
  const { policy } = unitedStatesModule;
  const several = [...references(unitedStatesModule)]
    .filter((ref) =>
      sourceLink(ref, policy.sourceUrls)?.startsWith('https://www.ecfr.gov/'),
    )
    .map(({ locator }) => locator)
    .filter(
      (locator) =>
        locator.includes(';') ||
        ([...locator.matchAll(/\d+[a-z]?\.\d+/g)].length > 1 &&
          !/\.\d+–\d/.test(locator)),
    );
  expect(several).toEqual([]);
});

// Both interfaces show a locator as written, in the cited document's own
// language and headings. Only Japan's documents are in Japanese.
test.each(siteCountries.filter(({ id }) => id !== 'jp'))(
  '$id locators have no Chinese characters or punctuation',
  ({ id }) => {
    const chinese = [...references(countries[id])]
      .filter(({ locator }) =>
        /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(locator),
      )
      .map(({ srcId, locator }) => srcId + ' ' + locator);
    expect(chinese).toEqual([]);
  },
);

const usEcfrParagraphs = [
  [
    'SRC-309',
    'https://www.ecfr.gov/current/title-8/section-245.1#p-245.1(c)(2)',
  ],
  [
    'SRC-311',
    'https://www.ecfr.gov/current/title-8/section-212.7#p-212.7(c)(9)(iv)',
  ],
] as const;

test('every address, including entries without a selector, is registered under its own SRC', () => {
  const register = readFileSync(
    new URL('../../../docs/SOURCES.md', import.meta.url),
    'utf8',
  );
  const registered = new Map<string, Set<string>>();
  let sectionId: string | undefined;
  for (const line of register.split('\n')) {
    if (line.startsWith('#')) {
      sectionId = /^#+ (SRC-\d{3}) (?![/／]|至 )/.exec(line)?.[1];
      continue;
    }
    const id =
      /^\| (SRC-\d{3}) \|/.exec(line)?.[1] ??
      /^(?:- )?(?:\*\*)?(SRC-\d{3})[a-z]?(?=\*\*|[ ·：:（])/.exec(line)?.[1] ??
      sectionId;
    if (!id) continue;
    const docs = registered.get(id) ?? new Set<string>();
    // Keep balanced parentheses in addresses and stop at Markdown delimiters.
    for (const [url] of line.matchAll(
      /https:\/\/(?:[^\s<>`[\]()（）。，、；]|\([^()\s]*\))+/g,
    )) {
      const target = url.replace(/[.,]+$/, '');
      docs.add(target);
      docs.add(sourceDocumentUrl(target));
    }
    registered.set(id, docs);
  }
  const addresses = [
    ...Object.entries(sourceUrls),
    ...Object.entries(sourcePages).flatMap(([id, entries]) =>
      entries.map(([, url]) => [id, url] as const),
    ),
  ];
  const failures = addresses.flatMap(([id, url]) => {
    const original = sourceDocumentUrl(url);
    return [original, sourceArchiveUrls[original]]
      .filter((target) => target && !registered.get(id)?.has(target))
      .map((target) => id + ' ' + target);
  });
  const usRefs = [...references(unitedStatesModule)];
  for (const [id, target] of usEcfrParagraphs) {
    if (!registered.get(id)?.has(target)) failures.push(id + ' ' + target);
    if (!usRefs.some((ref) => ref.srcId === id && ref.url === target))
      failures.push(id + ' missing citation for ' + target);
  }
  expect(failures).toEqual([]);
});

test.each([
  ['regulated', 'CA-R60', 3],
  ['regulated', 'CA-R62', 3],
  ['regulated', 'CA-R64', 4],
  ['high', 'CA-R65', 4],
  ['intermediate', 'CA-R66', 4],
  ['regulated', 'CA-R67', 5],
  ['talent', 'CA-R68', 5],
] as const)(
  'PSTQ %s check %s opens the first cited article on page %i',
  (stream, id, page) => {
    const result = canadaModule.run(
      {
        ...canadaModule.createDraft(),
        goals: ['CA-QC-PSTQ'],
        answers: { quebec: { stream } },
      },
      'en',
    );
    const check = result.columns
      .flatMap(({ pathways }) => pathways.flatMap(({ checks }) => checks))
      .find((check) => check.id === id);
    const citation = check?.sources.find(
      ({ srcId, locator }) =>
        srcId === 'SRC-278' && locator.startsWith('PSTQ Gazette, '),
    );
    expect(citation).toBeDefined();
    expect(sourceLink(citation!, canadaModule.policy.sourceUrls)).toMatch(
      new RegExp(`/80921\\.pdf#page=${page}$`),
    );
  },
);

test('German skilled employment opens SRC-107 Nr. 18c.1.1.5 on physical page 116', () => {
  const citations = [
    ...germanyModule.policy.ruleSets.flatMap(({ id }) =>
      germanyModule.policy.rules[id].flatMap(({ sources }) => sources),
    ),
    ...results(germanyModule).flatMap(({ result }) =>
      result.columns.flatMap(({ pathways }) =>
        pathways.flatMap(({ checks }) =>
          checks.flatMap(({ sources }) => sources),
        ),
      ),
    ),
  ].filter(
    ({ srcId, locator }) =>
      srcId === 'SRC-107' && locator.startsWith('Nr. 18c.1.1.5,'),
  );
  expect(citations.length).toBeGreaterThan(1);
  for (const citation of citations) {
    expect(sourceLink(citation, germanyModule.policy.sourceUrls)).toMatch(
      /#page=116$/,
    );
  }
});

test('German historical responsibility and Blue Card guidance link to each physical start page', () => {
  const citations = [...references(germanyModule)];
  for (const [srcId, locator, page] of [
    ['SRC-106', 'Nr. 10.1.1 Rdn. 39 (p52)', 52],
    ['SRC-106', 'Nr. 10.1.1 Rdn. 40–43 (p53)', 53],
    ['SRC-106', 'Nr. 10.1.1 Rdn. 44 (p54)', 54],
    ['SRC-106', 'Nr. 10.1.1 Rdn. 14 (p46)', 46],
    ['SRC-106', 'Nr. 10.1.7 Rdn. 137 (p72)', 72],
    ['SRC-107', 'Nr. 18c.2.1.1–2, pp117–118', 117],
    ['SRC-107', 'Nr. 18c.2.1.3 (p118)', 118],
  ] as const) {
    expect(
      citations.some((ref) => ref.srcId === srcId && ref.locator === locator),
      locator,
    ).toBe(true);
    expect(
      sourceLink({ srcId, locator }, germanyModule.policy.sourceUrls),
    ).toBe(`${sourceUrls[srcId]}#page=${page}`);
  }
  expect(citations.some(({ locator }) => locator.includes('18c.2.1.1–3'))).toBe(
    false,
  );
  expect(
    citations.some(
      ({ srcId, locator }) =>
        srcId === 'SRC-106' && locator.includes('10.1.1a'),
    ),
  ).toBe(false);
});

test('Portugal PD-560 and SRC-730 point to the cited articles and physical pages', () => {
  const read = (name: string) =>
    readFileSync(new URL(`../../../docs/${name}`, import.meta.url), 'utf8');
  const art101 =
    'https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2007-67564445-946245949';
  const faq =
    'https://aima.gov.pt/media/pages/documents/65bdef72e3-1738778874/pi_portugues.pdf';
  const docs = [
    read('pending-details.md')
      .split('### PD-560 官方复查')[1]
      .split('\n### ')[0],
    read('tasks/reports/181-pt-ie-pending.md')
      .split('\n')
      .find((line) => line.includes('**PD-560**'))!,
  ];
  for (const doc of docs) {
    expect(doc).toContain(art101);
    expect(doc).not.toContain('214118434');
    expect(doc).toContain('Q14(a) p12');
    expect(doc).toContain('Q15 p13');
    expect(doc).toContain('Q16 p14');
    expect(doc).toMatch(
      /SRC-691 art\. 6[^。]*art\. 41（物理 pp38–39）[^。]*art\. 44（物理 p39）/,
    );
    expect(doc).toMatch(/SRC-691 art\. 6[^。]*art\. 67（物理 pp43–44）/);
    expect(doc).toMatch(/SRC-690 附件 art\. 42（物理 p25）/);
    expect(doc).toMatch(/SRC-690 附件[^。]*art\. 68（物理 p30）/);
  }
  const register = read('SOURCES.md');
  expect(register).toContain(art101);
  const src730 = register
    .split('\n')
    .find((line) => line.startsWith('| SRC-730 |'))!;
  expect(src730).toContain('Q14(a) p12');
  expect(src730).toContain('Q15 p13');
  expect(src730).toContain('Q16 p14');
  expect(docs[0]).toContain(faq + '#page=12');
});

test('SRC-298 indexes the I-829 child mailing address under Part 4 of the instructions', () => {
  const i829 = readFileSync(
    new URL('../../../docs/SOURCES.md', import.meta.url),
    'utf8',
  )
    .split('\n')
    .find((line) => line.includes('将子女邮寄地址限制'));
  expect(i829).toContain('物理 p6 `Part 4, Items 7.a–7.h`');
});

test.each<[SourceRef, string]>([
  [
    { srcId: 'SRC-107', locator: 'Nr. 18c.2.1.3 (p117–p118)' },
    'anwendungshinweise-fachkraefteeinwanderungsgesetz.pdf?__blob=publicationFile&v=5#page=118',
  ],
  [
    { srcId: 'SRC-001', locator: 'p12, No criminality requirement' },
    '#page=12',
  ],
  [
    { srcId: 'SRC-007', locator: 'EM 5.60–5.62' },
    'E03553349_-__HC_1691__-_EXPLANATORY_MEMORANDUM__Web_Accessible_.pdf#page=13',
  ],
  [
    { srcId: 'SRC-012', locator: '¶264' },
    'restoring-control-over-the-immigration-system-web-optimised.pdf#page=72',
  ],
  [
    { srcId: 'SRC-077', locator: 'Physical Presence Calculator FAQ A3' },
    'rescalc/redir.do?redir=faq',
  ],
  [
    {
      srcId: 'SRC-087',
      locator: 'art. 64(4), p. 1200',
      url: 'https://ia37rg02wpsa01.blob.core.windows.net/fek/01/2024/20240100049.pdf',
    },
    '20240100049.pdf#page=50',
  ],
  [
    { srcId: 'SRC-115', locator: '第48号 (p5)' },
    'download?seqNo=0000321729#page=5',
  ],
  [
    { srcId: 'SRC-115', locator: '第63号 (p7)' },
    'download?seqNo=0000321729#page=7',
  ],
  [
    { srcId: 'SRC-115', locator: '第69号 (p7)' },
    'download?seqNo=0000321729#page=7',
  ],
  [
    { srcId: 'SRC-115', locator: '第69号 (p8)' },
    'download?seqNo=0000321729#page=7',
  ],
  [
    { srcId: 'SRC-200', locator: 'vol 3 cl 858.212(3)–(4)' },
    'document_3/document_3.html',
  ],
  [
    { srcId: 'SRC-200', locator: '801.221; 100.221' },
    'document_2/document_2.html',
  ],
  [{ srcId: 'SRC-236', locator: 'Appendix 23' }, '#/showid/89666'],
  [{ srcId: 'SRC-261', locator: 'IRPR ss.61–62' }, 'XML/SOR-2002-227.xml'],
  [
    { srcId: 'SRC-380', locator: 'S.I. 498/2023 Form 11 §5' },
    '2023/si/498/made/en/print',
  ],
  [
    {
      srcId: 'SRC-411',
      locator: 'BT-Drs. 20/8575, Antwort 34 (Druckseite 24)',
    },
    '2008575.pdf#page=30',
  ],
  [{ srcId: 'SRC-107', locator: 'Nr. 18c.1.1.5, Druckseite 117' }, '#page=116'],
  [
    { srcId: 'SRC-458', locator: '特定活動告示第36・37号、別表第6–8' },
    '/isa/content/001476108.pdf',
  ],
  [
    {
      srcId: 'SRC-660',
      locator:
        'GPI 3.9 §6.5.7.3: Documents exigés pour la connaissance du français (pp.33–34)',
    },
    '02_GPI_ch3_sect1_PSTQ.pdf#page=33',
  ],
  [
    { srcId: 'SRC-478', locator: 'Lei 37/2006 art. 2(e)(iii), p5717' },
    '57175724.pdf#page=1',
  ],
  [
    {
      srcId: 'SRC-491',
      locator: 'Lei 53/2023 art. 2 (Lei 23/2007 art. 81(3), p10)',
    },
    '0000700024.pdf#page=4',
  ],
  [
    { srcId: 'SRC-528', locator: 'v10 Section A Q3 p1' },
    'DE-Rantau_Pass_FAQ_v10.pdf#page=1',
  ],
  [
    { srcId: 'SRC-662', locator: 'Sponsorship Appeals, ch. 7, p. 5 and n. 29' },
    'SpoPar07_e.pdf#page=5',
  ],
  // eCFR: the web page of the same day, at the first provision of the part.
  [
    { srcId: 'SRC-080', locator: '8 CFR 316.2(a)(5)' },
    'https://www.ecfr.gov/on/2026-11-19/title-8/section-316.2#p-316.2(a)(5)',
  ],
  [
    {
      srcId: 'SRC-080',
      locator: '8 CFR 316.5(b)(1)(i), 334.2(b)',
      url: 'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-8.xml?part=334',
    },
    'https://www.ecfr.gov/on/2026-11-19/title-8/section-334.2#p-334.2(b)',
  ],
  [
    { srcId: 'SRC-303', locator: '8 CFR 213a.1; 213a.2(c)(1), (c)(2)' },
    'https://www.ecfr.gov/on/2026-11-19/title-8/section-213a.1',
  ],
  // A range of paragraphs opens its first, a range of sections the part.
  [
    { srcId: 'SRC-302', locator: '8 CFR 204.5(k)(3)–(4), (l)(3)' },
    'https://www.ecfr.gov/on/2026-11-19/title-8/section-204.5#p-204.5(k)(3)',
  ],
  [
    { srcId: 'SRC-294', locator: '8 CFR 313.1–313.4' },
    'https://www.ecfr.gov/on/2026-11-19/title-8/part-313',
  ],
  [
    { srcId: 'SRC-080', locator: '8 CFR' },
    'https://www.ecfr.gov/on/2026-11-19/title-8/part-316',
  ],
  // Addresses registered for one section.
  [
    { srcId: 'SRC-317', locator: '22 CFR 22.1, item 35(a)' },
    'https://www.ecfr.gov/on/2026-11-19/title-22/section-22.1',
  ],
  [
    {
      srcId: 'SRC-650',
      locator: '22 CFR 41.63(a)',
      url: 'https://www.ecfr.gov/api/versioner/v1/full/2026-11-19/title-22.xml?section=41.63',
    },
    'https://www.ecfr.gov/on/2026-11-19/title-22/section-41.63#p-41.63(a)',
  ],
])('$0 resolves to $1', (source, expectedSuffix) => {
  expect(sourceLink(source, {})?.endsWith(expectedSuffix)).toBe(true);
});

// The iOS app's JavaScriptCore has no URL object.
test('links are resolved from the URL string without the URL object', () => {
  vi.stubGlobal('URL', undefined);
  try {
    expect(isPdfSource('SRC-001', sourceUrls['SRC-001'])).toBe(true);
    expect(isPdfSource('SRC-004', sourceUrls['SRC-004'])).toBe(false);
    expect(isPdfSource('SRC-X', 'https://example.org/a.pdf?x=1#page=2')).toBe(
      true,
    );
    expect(isPdfSource('SRC-X', 'https://example.org')).toBe(false);
    expect(sourceLink({ srcId: 'SRC-001', locator: 'p16' }, {})).toBe(
      `${sourceUrls['SRC-001']}#page=16`,
    );
    expect(
      sourceLink({ srcId: 'SRC-080', locator: '8 CFR 316.2(a)(5)' }, {}),
    ).toMatch(/\/section-316\.2#p-316\.2\(a\)\(5\)$/);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('a source view gives the link to open and says whether it is official, archived or secondary', () => {
  expect(
    sourceView({ srcId: 'SRC-074', locator: 'Citizenship Act s.5' }),
  ).toEqual({
    srcId: 'SRC-074',
    locator: 'Citizenship Act s.5',
    url: sourceUrls['SRC-074'],
    kind: 'official',
  });
  // The DELE fee table's official URL is inactive: open the archived copy.
  const official = sourceUrls['SRC-336'];
  expect(sourceView({ srcId: 'SRC-336', locator: 'p1' })).toEqual({
    srcId: 'SRC-336',
    locator: 'p1',
    url: `${sourceArchiveUrls[official]}#page=1`,
    officialUrl: `${official}#page=1`,
    kind: 'archive',
  });
  expect(
    sourceView({ srcId: 'SRC-229', locator: 'Overall band score' }),
  ).toMatchObject({ url: sourceUrls['SRC-229'], kind: 'secondary' });
  expect(sourceView({ srcId: 'SRC-999', locator: 'p1' })).toEqual({
    srcId: 'SRC-999',
    locator: 'p1',
    kind: 'official',
  });
});
