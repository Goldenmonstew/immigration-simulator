import { createHash } from 'node:crypto';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import {
  evaluateIrelandFull,
  type CountryResult,
  type IrelandLtr,
} from '@uk-immigration/engine';
import { IrelandFieldsView } from '../app/ireland/simulate/fields';
import { LocaleContext } from '../i18n/locale';
import {
  IRELAND_PATHWAYS,
  irelandRequest,
  withIrelandFilingDate,
  type IrelandDraft,
} from '../lib/ireland-draft';
import { ltrFields } from '../lib/ireland-fields';
import { irelandModule as ie } from '../lib/ireland-module';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import baseline from './fixtures/ireland-task163-main.json';

const allPaths: IrelandDraft = {
  version: 1,
  step: 5,
  completed: true,
  simulationDate: '2026-12-01',
  pathways: IRELAND_PATHWAYS,
  currentLocation: 'state',
  dateOfBirth: '1988-01-01',
  birthplace: 'elsewhere',
  permissions: [
    { kind: 'student', from: '2016-01-01', to: '2018-01-01' },
    { kind: 'stamp1-gep', from: '2018-01-02', to: '2021-09-30' },
    { kind: 'stamp4', from: '2022-06-01' },
  ],
  trips: [{ departed: '2024-02-01', returned: '2024-03-01' }],
  marriedOn: '2020-07-01',
  registration: { validPermission: true, irpExpiresOn: '2027-01-01' },
  ltr: {
    validPermission: true,
    termsComplied: true,
    employment: 'employed',
    canContinueEmployment: true,
    residenceAndApplicationEvidence: true,
    burden: { benefit: 'none' },
    character: { record: 'none' },
    registeredPeriods: [{ from: '2021-12-01', basis: 'gep', evidence: true }],
    family: {
      principalHoldsLtr: true,
      eligibleDependentRelationship: true,
      principalQualifyingPeriods: [{ from: '2021-12-01' }],
      dependentRegisteredPeriods: [{ from: '2021-12-01' }],
    },
  },
};

const ltrPaths = ['IE-LTR-PRINCIPAL', 'IE-LTR-FAMILY'] as const;
const expiredRegistration = { from: '2017-06-01', to: '2021-09-30' };
const covidGap = [expiredRegistration, { from: '2022-06-01' }];
type ChangedChecks = Partial<
  Record<'IE-C01' | 'IE-C07', 'MET' | 'NOT_MET' | 'UNKNOWN'>
>;
const cases: { name: string; draft: IrelandDraft; changed?: ChangedChecks }[] =
  [
    {
      name: 'all pathways with non-LTR COVID history',
      draft: allPaths,
      changed: { 'IE-C07': 'UNKNOWN' },
    },
    {
      name: 'first LTR without registration timelines',
      draft: {
        ...allPaths,
        pathways: [...ltrPaths],
        ltr: { validPermission: true },
      },
    },
    {
      name: 'first LTR with an unconfirmed historic expiry',
      changed: { 'IE-C01': 'UNKNOWN', 'IE-C07': 'UNKNOWN' },
      draft: {
        ...allPaths,
        simulationDate: '2022-06-01',
        pathways: [...ltrPaths],
        ltr: {
          ...allPaths.ltr,
          registeredPeriods: covidGap.map((period) => ({
            ...period,
            basis: 'gep',
            evidence: true,
          })),
          family: {
            ...allPaths.ltr?.family,
            principalQualifyingPeriods: covidGap,
            dependentRegisteredPeriods: covidGap,
          },
        },
      },
    },
    {
      name: 'old family history with a late marriage and an earlier permission',
      changed: { 'IE-C07': 'UNKNOWN' },
      draft: {
        ...allPaths,
        simulationDate: '2022-06-01',
        pathways: [ltrPaths[1]],
        marriedOn: '2021-09-29',
        permissions: [{ kind: 'student', ...expiredRegistration }],
        ltr: {
          ...allPaths.ltr,
          family: {
            ...allPaths.ltr?.family,
            principalQualifyingPeriods: [{ from: expiredRegistration.from }],
            dependentRegisteredPeriods: covidGap,
          },
        },
      },
    },
    {
      name: 'LTR renewals with old histories present',
      draft: {
        ...allPaths,
        pathways: [...ltrPaths],
        ltrStage: 'renewal',
        ltr: {
          ...allPaths.ltr,
          maintenance: { previousGrantYearsEvidence: true },
        },
      },
    },
  ];

const engineResults = (draft: IrelandDraft) =>
  draft.pathways.flatMap(
    (pathway) =>
      evaluateIrelandFull({ ...irelandRequest(draft, pathway), locale: 'en' })
        .columns[0].pathways,
  );

function checks(
  pathways: CountryResult['columns'][number]['pathways'],
  changed: ChangedChecks = {},
) {
  return pathways.map(({ checks, ...pathway }) => {
    const comparable = checks.filter(({ id }) => !(id in changed));
    const affectsPath = comparable.length !== checks.length;
    return {
      id: pathway.id,
      statuses: comparable.map(({ id, status }) => `${id}=${status}`).join(' '),
      // Includes titles, explanations, pending details and unchanged pathway summaries.
      output: createHash('sha256')
        .update(
          JSON.stringify(
            affectsPath ? comparable : { ...pathway, checks: comparable },
          ),
        )
        .digest('hex'),
    };
  });
}

afterEach(() => vi.unstubAllGlobals());

test.each(cases)(
  'matches origin/main check by check for $name',
  ({ name, draft, changed }) => {
    const old = baseline.cases.find((sample) => sample.name === name)!;
    const compareWeb = (read: IrelandDraft) => {
      for (const [index, locale] of (['en', 'zh-CN'] as const).entries()) {
        const output = ie.run(read, locale).columns;
        expect(
          output.map(({ id, pathways }) => ({
            id,
            pathways: checks(pathways, changed),
          })),
        ).toEqual(old.web[index]);
        for (const [id, status] of Object.entries(changed ?? {})) {
          const result = output[0].pathways
            .flatMap((path) => path.checks)
            .find((check) => check.id === id);
          expect(result?.status).toBe(status);
          expect(
            old.changedChecks[id as keyof typeof old.changedChecks],
          ).toBeDefined();
        }
      }
    };

    expect(checks(engineResults(draft), changed)).toEqual(old.engine);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'ie-immigration-draft-v1' ? old.saved : null,
      setItem: vi.fn(),
    });
    const stored = draftStorage(ie).draft;
    expect(stored).toEqual(draft);
    compareWeb(stored!);
    expect(encodeDraft(ie, draft)).toBe(old.link);
    for (const fragment of ['#s=', '#draft=']) {
      const shared = linkedResultDraft(ie, fragment + old.link)?.draft;
      expect(shared?.completed).toBe(true);
      compareWeb(shared!);
    }
  },
);

const datedCoverage = (covered: boolean, through = '2022-05-31') => ({
  ...expiredRegistration,
  covered,
  through,
});
const answered: IrelandDraft = {
  ...cases.find(
    ({ name }) => name === 'first LTR with an unconfirmed historic expiry',
  )!.draft,
  ltr: {
    ...allPaths.ltr,
    registeredPeriods: covidGap.map((period) => ({
      ...period,
      basis: 'gep',
      evidence: true,
      covidExtensionEvidence: datedCoverage(true),
    })),
    family: {
      ...allPaths.ltr?.family,
      principalQualifyingPeriods: covidGap.map((period) => ({
        ...period,
        covidExtensionEvidence: datedCoverage(true),
      })),
      dependentRegisteredPeriods: covidGap.map((period) => ({
        ...period,
        covidExtensionEvidence: datedCoverage(false),
        dependentResidenceEvidence: { ...period, starts: period.from },
      })),
    },
  },
};

const markup = (draft: IrelandDraft, locale: 'en' | 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      <IrelandFieldsView
        fields={ltrFields}
        values={{ ...draft.ltr }}
        prefix="ie-ltr"
        errors={{}}
        draft={draft}
        change={() => {}}
      />
    </LocaleContext>,
  );

type LtrFamily = NonNullable<IrelandLtr['family']>;
type TimelineName =
  | 'registeredPeriods'
  | 'principalQualifyingPeriods'
  | 'dependentRegisteredPeriods';
const timelines = [
  'registeredPeriods',
  'principalQualifyingPeriods',
  'dependentRegisteredPeriods',
] as const;
const rows = (ltr: IrelandLtr | undefined, name: TimelineName) =>
  name === 'registeredPeriods' ? ltr?.[name] : ltr?.family?.[name];

function withTimeline(
  draft: IrelandDraft,
  name: TimelineName,
  timeline: unknown[],
) {
  return {
    ...draft,
    ltr:
      name === 'registeredPeriods'
        ? { ...draft.ltr, [name]: timeline as IrelandLtr[typeof name] }
        : {
            ...draft.ltr,
            family: { ...draft.ltr?.family, [name]: timeline } as LtrFamily,
          },
  };
}

function storedDraft(draft: IrelandDraft) {
  const saved = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => saved.set(key, value),
  });
  draftStorage(ie, draft);
  return draftStorage(ie).draft!;
}

const statusFor = (draft: IrelandDraft, path: (typeof ltrPaths)[number]) =>
  ie
    .run(draft, 'en')
    .columns[0].pathways.find(({ id }) => id === path)
    ?.checks.find(
      ({ id }) => id === (path === ltrPaths[0] ? 'IE-C01' : 'IE-C07'),
    )?.status;

const field = 'covidExtensionEvidence';
const dependentField = 'dependentResidenceEvidence';
const dependentDates = {
  ...expiredRegistration,
  starts: expiredRegistration.from,
};
const registrationConditions = [
  { label: 'matching dates and an accrued extension', shown: true },
  {
    label: 'changed expiry within the same window',
    shown: true,
    stale: true,
    to: '2021-10-01',
  },
  {
    label: 'changed start within the same window',
    shown: true,
    stale: true,
    from: '2017-06-02',
  },
  {
    label: 'before any extension day accrued',
    shown: false,
    simulationDate: '2021-10-01',
  },
  { label: 'during the extension', shown: true, simulationDate: '2021-10-02', through: '2021-10-01' },
  { label: 'a seamless succeeding grant', shown: false, next: '2021-10-01' },
  {
    label: 'a succeeding grant leaves one accrued day',
    shown: true,
    next: '2021-10-02',
    through: '2021-10-01',
  },
  { label: 'a contained same-basis record', shown: true, contained: true },
  {
    label: 'expiry outside the announcements',
    shown: false,
    stale: true,
    to: '2022-06-01',
  },
  { label: 'renewal', shown: false, renewal: true },
  { label: 'a different pathway', shown: false, different: true },
] as const;

test.each(
  timelines.flatMap((timeline) =>
    registrationConditions.map((condition) => ({ timeline, condition })),
  ),
)(
  'LTR $timeline shows and shares only the assessed answer with $condition.label',
  ({ timeline, condition }) => {
    const options: (typeof registrationConditions)[number] = condition;
    const path = timeline === 'registeredPeriods' ? ltrPaths[0] : ltrPaths[1];
    const row = {
      ...rows(answered.ltr, timeline)![0],
      to: 'to' in options ? options.to : expiredRegistration.to,
      from: 'from' in options ? options.from : expiredRegistration.from,
    };
    // Keep the capacity evidence current here to test the automatic answer
    // independently of a stale capacity answer.
    const first =
      timeline === 'dependentRegisteredPeriods'
        ? {
            ...row,
            [dependentField]: { from: row.from, to: row.to, starts: row.from },
          }
        : row;
    const next = { ...rows(answered.ltr, timeline)![1] };
    const draft = withTimeline(
      {
        ...answered,
        pathways: 'different' in options ? ['IE-STAMP5'] : [path],
        ltrStage: 'renewal' in options ? 'renewal' : undefined,
        simulationDate:
          'simulationDate' in options
            ? options.simulationDate
            : answered.simulationDate,
      },
      timeline,
      [
        first,
        ...('contained' in options
          ? [
              {
                ...row,
                from: '2020-01-01',
                to: '2020-02-01',
                [field]: undefined,
              },
            ]
          : []),
        { ...next, from: 'next' in options ? options.next : next.from },
      ],
    );
    const id = `ie-ltr-${timeline === 'registeredPeriods' ? '' : 'family-'}${timeline}-0-${field}`;
    expect(markup(draft, 'en').includes(id)).toBe(options.shown);
    expect(markup(draft, 'zh-CN').includes(id)).toBe(options.shown);

    const link = encodeDraft(ie, draft);
    const raw = JSON.parse(Buffer.from(link, 'base64url').toString())
      .draft as IrelandDraft;
    const expected =
      options.shown && !('stale' in options)
        ? {
            ...first.covidExtensionEvidence,
            ...('through' in options ? { through: options.through } : {}),
          }
        : undefined;
    expect(rows(raw.ltr, timeline)?.[0]?.covidExtensionEvidence).toEqual(
      expected,
    );
    expect(
      rows(decodeDraft(ie, link, true)?.ltr, timeline)?.[0]
        ?.covidExtensionEvidence,
    ).toEqual(expected);
    if (!('different' in options)) {
      const request = irelandRequest(draft, path);
      expect(rows(request.ltr, timeline)?.[0]?.covidExtensionEvidence).toEqual(
        expected,
      );
      const readCoverage = vi.fn(() => first.covidExtensionEvidence);
      const trackedRow = Object.defineProperty({ ...first }, field, {
        get: readCoverage,
      });
      const direct = withTimeline(draft, timeline, [
        trackedRow,
        ...rows(draft.ltr, timeline)!.slice(1),
      ]);
      const rawResult = evaluateIrelandFull({
        ...request,
        ltr: direct.ltr,
        locale: 'en',
      }).columns[0].pathways[0];
      expect(readCoverage.mock.calls.length > 0).toBe(options.shown);
      expect(rawResult).toEqual(
        evaluateIrelandFull({ ...request, locale: 'en' }).columns[0]
          .pathways[0],
      );
    }
  },
);

test.each([
  ['not answered', undefined, false, false, 'UNKNOWN'],
  [
    'no dependant residence',
    { ...dependentDates, starts: false },
    true,
    false,
    'NOT_MET',
  ],
  [
    'capacity started the day before expiry',
    { ...dependentDates, starts: '2021-09-29' },
    true,
    true,
    'NOT_MET',
  ],
  [
    'capacity started after expiry',
    { ...dependentDates, starts: '2021-10-01' },
    true,
    false,
    'NOT_MET',
  ],
  ['capacity throughout', dependentDates, true, true, 'MET'],
  [
    'capacity tied to earlier dates',
    { ...dependentDates, to: '2021-09-29' },
    false,
    false,
    'UNKNOWN',
  ],
] as const)(
  'family row with %s filters capacity and automatic answers separately',
  (_, evidence, shared, automatic, status) => {
    const name = 'dependentRegisteredPeriods';
    const draft = withTimeline({ ...answered, pathways: [ltrPaths[1]] }, name, [
      {
        ...expiredRegistration,
        [field]: datedCoverage(true),
        [dependentField]: evidence,
      },
      {
        from: '2022-06-01',
        [dependentField]: { from: '2022-06-01', starts: '2022-06-01' },
      },
    ]);
    const link = encodeDraft(ie, draft);
    const raw = JSON.parse(Buffer.from(link, 'base64url').toString())
      .draft as IrelandDraft;
    for (const ltr of [
      raw.ltr,
      irelandRequest(draft, ltrPaths[1]).ltr,
      decodeDraft(ie, link)?.ltr,
    ]) {
      const row = ltr?.family?.[name]?.[0];
      expect(row?.[dependentField]).toEqual(shared ? evidence : undefined);
      expect(row?.[field]).toEqual(automatic ? datedCoverage(true) : undefined);
    }
    const html = markup(draft, 'en');
    expect(html).toContain(`ie-ltr-family-${name}-0-${dependentField}`);
    expect(html.includes(`ie-ltr-family-${name}-0-${field}`)).toBe(automatic);
    expect(statusFor(draft, ltrPaths[1])).toBe(status);
  },
);

test.each([true, false])(
  'local coverage %s survives date edits and reactivates only when conditions match',
  (covered) => {
    const name = 'dependentRegisteredPeriods';
    const path = ltrPaths[1];
    const other = answered.ltr!.family![name]![1];
    const timing = { ...dependentDates, starts: dependentDates.from };
    const original = withTimeline({ ...answered, pathways: [path] }, name, [
      {
        ...expiredRegistration,
        [field]: datedCoverage(covered),
        [dependentField]: timing,
      },
      other,
    ]);
    const edited = withTimeline(original, name, [
      { ...original.ltr!.family![name]![0], to: '2021-10-01' },
      other,
    ]);
    const read = storedDraft(edited);
    expect(read.ltr?.family?.[name]?.[0]).toMatchObject({
      [field]: datedCoverage(covered),
      [dependentField]: timing,
    });
    const shared = decodeDraft(ie, encodeDraft(ie, read), true);
    expect(shared?.ltr?.family?.[name]?.[0]?.[field]).toBeUndefined();
    expect(shared?.ltr?.family?.[name]?.[0]?.[dependentField]).toBeUndefined();
    expect(statusFor(shared!, path)).toBe('UNKNOWN');

    const reset = withTimeline(read, name, [
      { ...read.ltr!.family![name]![0], to: expiredRegistration.to },
      other,
    ]);
    expect(statusFor(reset, path)).toBe(covered ? 'MET' : 'NOT_MET');
    const early = storedDraft(withIrelandFilingDate(reset, '2021-10-01'));
    expect(early.ltr?.family?.[name]?.[0]?.[field]).toEqual(
      datedCoverage(covered),
    );
    expect(
      decodeDraft(ie, encodeDraft(ie, early))?.ltr?.family?.[name]?.[0]?.[
        field
      ],
    ).toBeUndefined();
    expect(
      statusFor(withIrelandFilingDate(early, reset.simulationDate), path),
    ).toBe(covered ? 'MET' : 'NOT_MET');
  },
);

const assessedCoverageCases = [
  { label: 'yes', from: '2017-02-01', covered: true, through: '2021-12-15' },
  { label: 'no', from: '2016-11-01', covered: false, through: '2021-12-15' },
  { label: 'an old unscoped answer', from: '2017-02-01', covered: true },
  { label: 'an old unscoped denial', from: '2017-02-01', covered: false },
  { label: 'no answer', from: '2017-02-01' },
];

test.each(
  timelines.flatMap((timeline) =>
    assessedCoverageCases.map((condition) => ({ timeline, ...condition })),
  ),
)(
  'LTR $timeline keeps $label scoped when filing moves across announcements',
  ({ timeline, from, covered, through }) => {
    const path = timeline === 'registeredPeriods' ? ltrPaths[0] : ltrPaths[1];
    const other = [{ from, dependentResidenceEvidence: { from, starts: from } }];
    const { to } = expiredRegistration;
    const evidence = covered === undefined ? undefined : { from, to, covered, through };
    const row = {
      from, to, basis: 'gep', evidence: true,
      [field]: evidence,
      [dependentField]: { from, to, starts: from },
    };
    const firstDate = '2021-12-16';
    const original = withTimeline({
      ...answered,
      pathways: [path],
      simulationDate: firstDate,
      ltr: {
        ...answered.ltr,
        family: {
          ...answered.ltr?.family,
          principalQualifyingPeriods: other.map(({ from }) => ({ from })),
          dependentRegisteredPeriods: other,
        },
      },
    }, timeline, [row]);
    const id = `ie-ltr-${timeline === 'registeredPeriods' ? '' : 'family-'}${timeline}-0-${field}`;
    const selected = (html: string) =>
      html.match(new RegExp(`<select id="${id}"[^>]*>(.*?)</select>`))?.[1]
        .match(/<option value="([^"]*)" selected=""/)?.[1];

    expect(statusFor(original, path)).toBe('NOT_MET');
    expect(selected(markup(original, 'en'))).toBe(through ? (covered ? 'yes' : 'no') : '');

    const later = storedDraft(withIrelandFilingDate(original, '2022-02-01'));
    expect(rows(later.ltr, timeline)?.[0]?.[field]).toEqual(evidence);
    for (const locale of ['en', 'zh-CN'] as const) {
      const html = markup(later, locale);
      expect(selected(html)).toBe('');
      expect(html).toContain('2022-01-31');
      if (through) expect(html).toContain(through);
    }
    expect(statusFor(later, path)).toBe('UNKNOWN');
    for (const prefix of ['#s=', '#draft=']) {
      const shared = linkedResultDraft(ie, prefix + encodeDraft(ie, later))?.draft;
      expect(shared?.completed).toBe(true);
      expect(rows(shared?.ltr, timeline)?.[0]?.[field]).toEqual(through ? evidence : undefined);
      expect(statusFor(shared!, path)).toBe('UNKNOWN');
    }
    if (through) {
      const earlier = storedDraft(withIrelandFilingDate(later, '2021-12-01'));
      const shared = decodeDraft(ie, encodeDraft(ie, earlier), true);
      expect(rows(earlier.ltr, timeline)?.[0]?.[field]).toEqual(evidence);
      expect(rows(shared?.ltr, timeline)?.[0]?.[field]).toEqual({
        ...evidence, through: '2021-11-30',
      });
      const restored = withIrelandFilingDate(earlier, firstDate);
      expect(selected(markup(restored, 'en'))).toBe(covered ? 'yes' : 'no');
      expect(statusFor(restored, path)).toBe('NOT_MET');
    }
  },
);

test.each([
  ['registeredPeriods', { basis: 'ict' }],
  ['registeredPeriods', { basis: 'other-excluded' }],
  ['registeredPeriods', { evidence: false }],
  ['registeredPeriods', { basis: 'public-sho-registrar' }],
  ['principalQualifyingPeriods', {}],
  ['dependentRegisteredPeriods', {}],
] as const)(
  'unqualified or non-overlapping %s scopes use no automatic answer (%j)',
  (timeline, update) => {
    const path = timeline === 'registeredPeriods' ? ltrPaths[0] : ltrPaths[1];
    const draft = { ...answered, pathways: [path] };
    const ltr = { ...draft.ltr, historicPublicDoctorEvidence: false };
    const changed = withTimeline({ ...draft, ltr }, timeline, [
      { ...rows(answered.ltr, timeline)![0], ...update },
    ]);
    const otherTimeline =
      timeline === 'principalQualifyingPeriods'
        ? 'dependentRegisteredPeriods'
        : 'principalQualifyingPeriods';
    const noScope =
      timeline === 'registeredPeriods'
        ? changed
        : withTimeline(changed, otherTimeline, [{ from: '2022-06-01' }]);
    expect(markup(noScope, 'en')).not.toContain(field);
    expect(JSON.stringify(irelandRequest(noScope, path))).not.toContain(field);
    expect(
      Buffer.from(encodeDraft(ie, noScope), 'base64url').toString(),
    ).not.toContain(field);
  },
);

test.each([
  '',
  false,
  { ...dependentDates, starts: true },
  { ...dependentDates, starts: '' },
  { ...dependentDates, from: '2021-10-01' },
  { ...dependentDates, to: '' },
])(
  'rejects malformed dependant evidence in storage and old envelopes %j',
  (evidence) => {
    const draft = withTimeline(answered, 'dependentRegisteredPeriods', [
      { ...expiredRegistration, [dependentField]: evidence },
    ]);
    const encoded = Buffer.from(
      JSON.stringify({ country: 'ie', v: 1, draft }),
    ).toString('base64url');
    expect(ie.decodeDraft(draft)).toBeUndefined();
    expect(decodeDraft(ie, encoded)).toBeUndefined();
  },
);

test.each([
  '',
  'unknown',
  { ...datedCoverage(true), covered: '' },
  { ...datedCoverage(true), to: '' },
  { ...datedCoverage(true), through: '' },
  { ...datedCoverage(true), through: expiredRegistration.to },
])(
  'stored records and old-format envelopes reject invalid COVID evidence %j',
  (value) => {
    const malformed = {
      ...answered,
      ltr: {
        registeredPeriods: [
          { ...covidGap[0], basis: 'gep', covidExtensionEvidence: value },
        ],
      },
    };
    expect(ie.decodeDraft(malformed)).toBeUndefined();
    const envelope = { country: 'ie', v: 1, draft: malformed };
    expect(
      decodeDraft(
        ie,
        Buffer.from(JSON.stringify(envelope)).toString('base64url'),
      ),
    ).toBeUndefined();
  },
);

test('an older payload with a registration total and no dated proof stays readable and unknown', () => {
  const draft = {
    ...allPaths,
    pathways: [ltrPaths[0]],
    ltr: { validPermission: true, registeredMonths: 60 },
  };
  const envelope = { country: 'ie', v: 1, draft };
  const link = Buffer.from(JSON.stringify(envelope)).toString('base64url');
  const read = decodeDraft(ie, link, true);
  expect(read?.completed).toBe(true);
  expect(
    ie
      .run(read!, 'en')
      .columns[0].pathways[0].checks.find(({ id }) => id === 'IE-C01')?.status,
  ).toBe('UNKNOWN');
});

test.each(timelines)(
  'renewal gap answers on %s share only the active dated evidence and survive local date edits',
  (timeline) => {
    const path = timeline === 'registeredPeriods' ? ltrPaths[0] : ltrPaths[1];
    const first = {
      ...rows(answered.ltr, timeline)![0],
      from: '2017-02-01',
      covidExtensionEvidence: { ...datedCoverage(false), from: '2017-02-01' },
      ...(timeline === 'dependentRegisteredPeriods' && {
        [dependentField]: {
          ...dependentDates, from: '2017-02-01', starts: '2017-02-01',
        },
      }),
    };
    const next = {
      ...rows(answered.ltr, timeline)![1],
      from: '2023-03-01',
      ...(timeline === 'dependentRegisteredPeriods' && {
        [dependentField]: { from: '2023-03-01', starts: '2023-03-01' },
      }),
    };
    const base = {
      ...answered,
      pathways: [path],
      simulationDate: '2023-03-02',
      ltr: {
        ...answered.ltr,
        family: {
          ...answered.ltr?.family,
          principalQualifyingPeriods: [{ from: first.from }],
          dependentRegisteredPeriods: [{
            from: first.from,
            dependentResidenceEvidence: { from: first.from, starts: first.from },
          }],
        },
      },
    } satisfies IrelandDraft;
    const evidence = {
      registrationFrom: first.from,
      registrationTo: expiredRegistration.to,
      from: '2022-06-01',
      to: '2023-02-28',
      answer: 'returned-on-new-permission',
    } as const;
    const withAnswer = { ...first, renewalGapEvidence: evidence };
    const filled = withTimeline(base, timeline, [withAnswer, next]);
    const id = `ie-ltr-${timeline === 'registeredPeriods' ? '' : 'family-'}${timeline}-0-renewalGapEvidence`;
    const payload = (draft: IrelandDraft) =>
      JSON.parse(Buffer.from(encodeDraft(ie, draft), 'base64url').toString()).draft as IrelandDraft;
    const kept = (draft: IrelandDraft) => rows(draft.ltr, timeline)?.[0].renewalGapEvidence;
    const request = (draft: IrelandDraft) => rows(irelandRequest(draft, path).ltr, timeline)?.[0].renewalGapEvidence;

    for (const locale of ['en', 'zh-CN'] as const) {
      expect(markup(filled, locale)).toContain(id);
      expect(markup(filled, locale)).toContain('2023-02-28');
      expect(markup(filled, locale)).toContain('value="returned-on-new-permission" selected=""');
    }
    expect(statusFor(withTimeline(base, timeline, [first, next]), path)).toBe('UNKNOWN');
    expect(statusFor(filled, path)).toBe('NOT_MET');
    expect(kept(payload(filled))).toEqual(evidence);
    expect(request(filled)).toEqual(evidence);
    expect(kept(decodeDraft(ie, encodeDraft(ie, filled))!)).toEqual(evidence);

    const changed = withTimeline(filled, timeline, [withAnswer, { ...next, from: '2023-03-02' }]);
    const stored = storedDraft(changed);
    expect(kept(stored)).toEqual(evidence);
    expect(kept(payload(stored))).toBeUndefined();
    expect(request(stored)).toBeUndefined();
    expect(statusFor(stored, path)).toBe('UNKNOWN');
    expect(markup(stored, 'en')).toContain('2023-03-01');
    expect(markup(stored, 'en')).toContain('value="" selected=""');
    expect(statusFor(withTimeline(stored, timeline, [rows(stored.ltr, timeline)![0], next]), path)).toBe('NOT_MET');

    for (const hidden of [
      { ...filled, pathways: ['IE-STAMP5' as const] },
      { ...filled, ltrStage: 'renewal' as const },
      withTimeline(filled, timeline, [withAnswer, { ...next, from: '2022-06-01' }]),
    ]) {
      expect(markup(hidden, 'en')).not.toContain(id);
      expect(kept(payload(hidden))).toBeUndefined();
    }

    for (const invalid of ['', 'unsupported']) {
      const corrupt = withTimeline(base, timeline, [
        { ...first, renewalGapEvidence: { ...evidence, answer: invalid } }, next,
      ]);
      expect(ie.decodeDraft(corrupt)).toBeUndefined();
      expect(decodeDraft(ie, Buffer.from(JSON.stringify({
        country: 'ie', v: ie.version, draft: corrupt,
      })).toString('base64url'))).toBeUndefined();
    }
  },
);
