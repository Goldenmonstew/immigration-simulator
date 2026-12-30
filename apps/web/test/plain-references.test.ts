import {
  evaluate,
  type ImmigrationEpisode,
  type Locale,
  type SimulationRequest,
} from '@uk-immigration/engine';
import { fixtures } from '@uk-immigration/policy-data/fixtures';
import { expect, test } from 'vitest';
import { esP31IndividualDYoungAdultDependant as individualD } from '../../../packages/policy-data/fixtures/es-p31-individual-d-young-adult-dependant';
import { esP31IndividualEDependantAt25 as individualE } from '../../../packages/policy-data/fixtures/es-p31-individual-e-dependant-at-25';
import { t } from '../i18n';
import { esFormEn, esFormZh } from '../i18n/countries/spain-form';
import { australiaModule } from '../lib/australia-module';
import { canadaModule } from '../lib/canada-module';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import { germanyModule } from '../lib/germany-module';
import type { GreeceDraft } from '../lib/greece-draft';
import { greeceModule } from '../lib/greece-module';
import { IRELAND_PATHWAYS, type IrelandDraft } from '../lib/ireland-draft';
import { irelandModule } from '../lib/ireland-module';
import { japanModule } from '../lib/japan-module';
import type { MalaysiaDraft } from '../lib/malaysia-draft';
import { malaysiaModule } from '../lib/malaysia-module';
import { newZealandModule } from '../lib/new-zealand-module';
import type { PortugalDraft } from '../lib/portugal-draft';
import { portugalModule } from '../lib/portugal-module';
import { linkedResultDraft } from '../lib/share';
import { spainModule } from '../lib/spain-module';
import { ukModule } from '../lib/uk-module';
import { unitedStatesModule } from '../lib/united-states-module';
import australia from './fixtures/australia-task173-inputs.json';
import compare from './fixtures/compare-snapshot-inputs.json';
import greece from './fixtures/greece-task159-inputs.json';
import irelandPortugal from './fixtures/ie-pt-task174-inputs.json';
import ireland from './fixtures/ireland-task163-inputs.json';
import japan from './fixtures/japan-task172-inputs.json';
import newZealand from './fixtures/new-zealand-legacy-inputs.json';
import ukTask175 from './fixtures/uk-task175-inputs.json';
import ukTask191 from './fixtures/uk-task191-main-inputs.json';
import usLegacy from './fixtures/united-states-legacy-links.json';
import usReview166 from './fixtures/united-states-review166-inputs.json';
import usReview166b from './fixtures/united-states-review166-3-inputs.json';
import usTask175 from './fixtures/us-task175-inputs.json';

// Readers do not know the numbers of the source register (SRC), of the list of
// open points (PD) or of the checks. A result names the document or the check,
// or says what is open (task 277); a number stays in brackets or in the fields
// that list them.

type SampleModule = CountryModule<CountryDraft, never>;
const countries = [
  australiaModule,
  canadaModule,
  germanyModule,
  greeceModule,
  irelandModule,
  japanModule,
  malaysiaModule,
  newZealandModule,
  portugalModule,
  spainModule,
  ukModule,
  unitedStatesModule,
] as unknown as SampleModule[];

// The links of the baseline tests. Each one names its country.
const links = [
  australia,
  compare,
  greece,
  irelandPortugal,
  ireland,
  japan,
  newZealand,
  ukTask175,
  ukTask191,
  usLegacy,
  usReview166,
  usReview166b,
  usTask175,
].flatMap((inputs) =>
  [...JSON.stringify(inputs).matchAll(/"(?:link|encoded)":"([\w-]+)"/g)].map(
    ([, link]) => ({
      link,
      country: JSON.parse(Buffer.from(link, 'base64url').toString()).country,
    }),
  ),
);

const permission = (
  validFrom: string,
  validTo: string,
  extra: Partial<ImmigrationEpisode> = {},
): ImmigrationEpisode => ({
  route: 'SKILLED_WORKER',
  role: 'MAIN',
  validFrom,
  validTo,
  salary: 36000,
  ...extra,
});

function person(
  simulationDate: string,
  episodes: ImmigrationEpisode[],
  extra: Partial<SimulationRequest['timeline']> = {},
): SimulationRequest {
  return {
    simulationDate,
    timeline: {
      dateOfBirth: '1990-01-15',
      nationality: 'IND',
      episodes,
      absences: [],
      incomeYears: [],
      benefits: [],
      relationships: [],
      english: { cefrLevel: 'B2' },
      lifeInTheUk: { passed: true },
      criminalRecord: [],
      immigrationBreaches: [],
      governmentDebt: { outstanding: false },
      ...extra,
    },
  };
}

// Requests that reach the sentences the fixtures do not.
const ukRequests: SimulationRequest[] = [
  // Transitional jobs (HC 791 SW 21.2): a care worker, then a Table 3a job.
  ...['6135', '6131'].flatMap((socCode) => [
    person('2026-11-04', [permission('2024-03-01', '2029-02-28', { socCode })]),
    person('2027-06-01', [permission('2025-06-01', '2031-05-31', { socCode })]),
    person('2030-07-01', [
      permission('2021-06-01', '2025-05-31', { socCode }),
      permission('2025-06-01', '2031-05-31', { socCode }),
    ]),
    person('2027-06-01', [
      permission('2024-05-06', '2025-05-20'),
      permission('2025-05-21', '2031-05-20', { socCode }),
    ]),
    person('2026-11-04', [
      permission('2021-09-01', '2026-09-01', { route: 'UK_ANCESTRY' }),
      permission('2026-09-02', '2031-12-31', { socCode }),
    ]),
  ]),
  // The Immigration Salary List, before and after its deletion.
  person('2026-12-15', [
    permission('2026-06-01', '2031-05-31', {
      socCode: '2112',
      sponsorshipCertificateDate: '2026-05-01',
    }),
  ]),
  person('2027-06-01', [
    permission('2025-09-15', '2027-02-28', {
      socCode: '5313',
      sponsorshipCertificateDate: '2025-09-01',
    }),
    permission('2027-03-01', '2030-02-28', {
      socCode: '5314',
      sponsorshipCertificateDate: '2027-02-01',
    }),
  ]),
  // Combined household earnings.
  person(
    '2026-11-04',
    [permission('2016-11-04', '2027-10-31', { socCode: '2136' })],
    {
      incomeYears: [
        '2019-20',
        '2020-21',
        '2021-22',
        '2022-23',
        '2023-24',
        '2024-25',
        '2025-26',
      ].map((taxYear) => ({
        taxYear,
        earnings: 9000,
        partnerEarnings: 16142,
      })),
    },
  ),
  // Dependants aged 25 when the family becomes eligible, or by the
  // application date, with a declared health condition.
  {
    ...individualE.request,
    timeline: { ...individualE.request.timeline, earningsExemptHealth: true },
  },
  {
    ...individualD.request,
    simulationDate: '2027-04-01',
    timeline: {
      ...individualD.request.timeline,
      dateOfBirth: '2001-05-01',
      earningsExemptHealth: true,
    },
  },
  // A refugee who used public funds after moving to Protection Work and Study.
  person(
    '2026-11-04',
    [
      permission('2021-01-01', '2021-12-31', { route: 'CORE_PROTECTION' }),
      permission('2022-01-01', '2028-12-31', {
        route: 'PROTECTION_WORK_AND_STUDY',
      }),
    ],
    {
      benefits: [
        {
          benefitType: 'UNIVERSAL_CREDIT',
          from: '2023-01-01',
          to: '2023-06-30',
        },
      ],
    },
  ),
  // Outside the framework: UK Resettlement Scheme before 2027-04-06.
  person('2026-11-04', [
    permission('2024-01-01', '2029-01-01', {
      route: 'SAFE_AND_LEGAL',
      resettlementScheme: 'UK_RESETTLEMENT_SCHEME',
    }),
  ]),
];

const irelandDraft: IrelandDraft = {
  ...irelandModule.createDraft(),
  completed: true,
  simulationDate: '2026-12-01',
  pathways: IRELAND_PATHWAYS,
  permissions: [{ kind: 'stamp4', from: '2016-01-01' }],
  trips: [],
  work: { basis: 'csep', permitApplication: { tier: 'csep' } },
  family: { sponsorCategory: 'A' },
  ltr: {
    registeredPeriods: [{ from: '2022-01-01', basis: 'multi-site-doctor' }],
  },
};
const irelandRenewal: IrelandDraft = {
  ...irelandDraft,
  pathways: ['IE-LTR-PRINCIPAL', 'IE-LTR-FAMILY'],
  registration: { stage: 'renewal', irpExpiresOn: '2026-12-31' },
  ltr: { maintenance: { previousGrantYearsEvidence: true } },
};
const malaysiaDraft: MalaysiaDraft = {
  ...malaysiaModule.createDraft(),
  completed: true,
  simulationDate: '2026-11-24',
  targets: ['rp-family'],
  family: { tie: 'other-citizen-family' },
};
// Naturalisation before circular 52779, and a golden visa up for renewal.
const greeceDraft: GreeceDraft = {
  ...greeceModule.createDraft(),
  completed: true,
  simulationDate: '2026-09-23',
  pathways: ['GR-NATIONALITY'],
  nationality: { stage: 'application' },
};
const portugalDraft: PortugalDraft = {
  ...portugalModule.createDraft(),
  completed: true,
  simulationDate: '2026-07-01',
  targets: ['investment'],
  route: 'other',
  permits: [{ kind: 'golden-visa', from: '2024-10-01', to: '2026-09-30' }],
  trips: [],
};
const drafts: Record<string, CountryDraft[]> = {
  gr: [greeceDraft],
  ie: [irelandDraft, irelandRenewal],
  my: [malaysiaDraft],
  pt: [portugalDraft],
};

const withoutBrackets = (text: string): string => {
  const outer = text.replace(/[（(][^（()）]*[)）]/g, '');
  return outer === text ? text : withoutBrackets(outer);
};

/** The texts of these results, and the ids of their pathways and checks. */
function read(results: unknown[]) {
  const texts = new Set<string>();
  const ids = new Set<string>();
  const lists = [
    'sources',
    'pendingDetails',
    'decidedBy',
    'shorterPathwaysNotUsed',
  ];
  JSON.stringify(results, (key, value) => {
    if (lists.includes(key)) return undefined;
    if (typeof value === 'string') (key === 'id' ? ids : texts).add(value);
    return value;
  });
  return { texts: [...texts], ids: [...ids] };
}

/** The texts that use a register or check number outside brackets. */
function numbered(results: unknown[]) {
  const { texts, ids } = read(results);
  // IE-C08 may be written C08.
  const codes = ids.flatMap((id) => [
    id,
    ...id.split('-').filter((part) => /^[A-Z]\d\d$/.test(part)),
  ]);
  return texts.filter((text) => {
    const sentence = withoutBrackets(text);
    const words = sentence.match(/[A-Za-z0-9]+(?:[.-][A-Za-z0-9]+)*/g) ?? [];
    return (
      /(SRC|PD)-\d+/.test(sentence) ||
      words.some((word) => codes.includes(word))
    );
  });
}

const ukResults = (locale: Locale) =>
  [...fixtures.map(({ request }) => request), ...ukRequests].map((request) =>
    evaluate({ ...request, locale }),
  );
const locales = ['zh-CN', 'en'] as const;

test.each(locales)(
  'questionnaire and game labels omit internal numbers (%s)',
  (locale) => {
    // No Spanish question names the checks it is read for (L13, M04).
    const spanish = Object.entries(locale === 'en' ? esFormEn : esFormZh);
    expect(
      spanish.filter(([, text]) =>
        /[（(][A-Z]\d{2}(?:[／/][A-Z]\d{2})*[）)]/.test(text),
      ),
    ).toEqual([]);
    expect(t('au.game.pendingResidence', locale)).not.toContain('PD-108');
  },
);

test.each(countries)(
  '$id results keep SRC, PD and check numbers out of their sentences',
  (country) => {
    const linked = links
      .filter((link) => link.country === country.id)
      .map(({ link }) => linkedResultDraft(country, `#s=${link}`)!.draft!);
    expect(linked.length).toBeGreaterThan(0);
    const results = locales.flatMap((locale) => [
      ...[...linked, ...(drafts[country.id] ?? [])].map((draft) =>
        country.run(draft, locale),
      ),
      ...(country.id === 'uk' ? ukResults(locale) : []),
    ]);
    expect(numbered(results)).toEqual([]);
  },
);

// These UK sentences cite pages of CP 1707, and say so.
test.each([
  [
    'zh-CN',
    ['第 16 页', '第 25、38 页', '第 30 页', '第 44 页'].map(
      (page) => `政府对咨询的回应（CP 1707）${page}`,
    ),
  ],
  [
    'en',
    [
      'on page 16 and in Table 1',
      'on pages 25 and 38',
      'on page 30',
      'Page 44',
    ].map(
      (page) =>
        `${page} of the government response to the consultation (CP 1707)`,
    ),
  ],
] as const)(
  'the UK sentences that cite a page name CP 1707 (%s)',
  (locale, cited) => {
    const { texts } = read(ukResults(locale));
    const bare = /\bp(15|16|25|30|38|44)\b/;
    expect(texts.filter((text) => bare.test(withoutBrackets(text)))).toEqual(
      [],
    );
    for (const page of cited) expect(texts.join('\n')).toContain(page);
  },
);
