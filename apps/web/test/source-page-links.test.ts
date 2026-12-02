import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import type { Locale } from '@uk-immigration/engine';
import type { SourceRef } from '@uk-immigration/policy-data';
import {
  isPdfSource,
  sourceDocumentUrl,
  sourceLink,
  sourceLocatorPage,
} from '../lib/source-link';
import { sourcePages, sourceUrls } from '../lib/sources';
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

// Fingerprints captured against origin/main (31c77293) before changing links.
// Ignore only the optional URL on a SourceRef, including nested result checks.
test.each(siteCountries)(
  '$id keeps the origin/main assessment output',
  ({ id }) => {
    const cases = results(countries[id]).map(({ result, ...input }) => {
      expect(result.columns.some(({ pathways }) => pathways.length)).toBe(true);
      const json = JSON.stringify(
        result,
        function (this: { srcId?: string }, key, value) {
          return key === 'url' && typeof this.srcId === 'string'
            ? undefined
            : value;
        },
      );
      return {
        ...input,
        sha256: createHash('sha256').update(json).digest('hex'),
      };
    });
    expect(cases).toMatchSnapshot();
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
      if (!url || !permitted.includes(sourceDocumentUrl(url))) {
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
        physicalPageCases[srcId]?.(page, document, locator) ?? page;
      if (new URL(url).hash !== '#page=' + expected)
        failures.push(
          label + ' → ' + url + ' (expected page ' + expected + ')',
        );
    }
    expect(failures).toEqual([]);
  },
);

test('selected subpages are grounded in the official register', () => {
  const register = readFileSync(
    new URL('../../../docs/SOURCES.md', import.meta.url),
    'utf8',
  );
  const failures = Object.entries(sourcePages).flatMap(([id, entries]) =>
    entries.flatMap(([selector, url]) =>
      selector && !register.includes(sourceDocumentUrl(url))
        ? [id + ' ' + url]
        : [],
    ),
  );
  expect(failures).toEqual([]);
});

test.each<[SourceRef, string]>([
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
    { srcId: 'SRC-115', locator: '第63号 (p7)' },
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
    {
      srcId: 'SRC-278',
      locator:
        'PSTQ Gazette, arts.31, 32.1, printed pp.4959–4961 (PDF pp.3–5); MIFI exigences',
    },
    '80921.pdf#page=3',
  ],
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
])('$0 resolves to $1', (source, expectedSuffix) => {
  expect(sourceLink(source, {})?.endsWith(expectedSuffix)).toBe(true);
});
