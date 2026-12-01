import { createHash } from 'node:crypto';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import {
  evaluateIrelandFull,
  type CountryResult,
} from '@uk-immigration/engine';
import { IrelandFieldsView } from '../app/ireland/simulate/fields';
import { LocaleContext } from '../i18n/locale';
import {
  IRELAND_PATHWAYS,
  activeIrelandAnswers,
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
const covidGap = [
  expiredRegistration,
  { from: '2022-06-01' },
];
const cases: { name: string; draft: IrelandDraft; changed?: boolean }[] = [
  { name: 'all pathways with non-LTR COVID history', draft: allPaths },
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
    changed: true,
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
  changed = false,
) {
  return pathways.map(({ checks, ...pathway }) => {
    const affectsPath =
      changed && (ltrPaths as readonly string[]).includes(pathway.id);
    const comparable = checks.filter(
      ({ id }) => !affectsPath || !['IE-C01', 'IE-C07'].includes(id),
    );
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
        if (changed) {
          for (const [index, id] of ['IE-C01', 'IE-C07'].entries()) {
            const ltr = output[0].pathways.find(
              ({ id }) => id === ltrPaths[index],
            );
            expect(ltr?.checks.find((check) => check.id === id)?.status).toBe(
              'UNKNOWN',
            );
          }
        }
      }
    };

    expect(checks(engineResults(draft), changed)).toEqual(old.engine);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) =>
        key === 'ie-immigration-draft-v1' ? JSON.stringify(draft) : null,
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

const datedCoverage = (covered: boolean) => ({ ...expiredRegistration, covered });
const answered: IrelandDraft = {
  ...cases.find(({ changed }) => changed)!.draft,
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
      })),
    },
  },
};

test('LTR COVID evidence is shown and shared only for the matching first application and dated record', () => {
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
  const principal = { ...answered, pathways: [ltrPaths[0]] };
  const family = { ...answered, pathways: [ltrPaths[1]] };
  const field = 'covidExtensionEvidence';
  expect(markup(principal, 'en')).toContain(
    'ie-ltr-registeredPeriods-0-' + field,
  );
  expect(markup(principal, 'en')).not.toContain(
    'ie-ltr-registeredPeriods-1-' + field,
  );
  expect(markup(family, 'zh-CN')).toContain(
    'ie-ltr-family-principalQualifyingPeriods-0-' + field,
  );
  expect(markup(family, 'zh-CN')).toContain(
    'ie-ltr-family-dependentRegisteredPeriods-0-' + field,
  );
  expect(markup(family, 'zh-CN')).not.toContain(
    'ie-ltr-registeredPeriods-0-' + field,
  );
  expect(markup({ ...answered, ltrStage: 'renewal' }, 'en')).not.toContain(
    field,
  );
  expect(markup({ ...answered, pathways: ['IE-STAMP5'] }, 'en')).not.toContain(
    field,
  );

  for (const [draft, path] of [
    [principal, ltrPaths[0]],
    [family, ltrPaths[1]],
  ] as const) {
    const active = activeIrelandAnswers(draft).ltr;
    expect(irelandRequest(draft, path).ltr).toEqual(active);
    expect(decodeDraft(ie, encodeDraft(ie, draft))?.ltr).toEqual(active);
    expect(active?.registeredPeriods?.[0].covidExtensionEvidence).toEqual(
      path === ltrPaths[0] ? datedCoverage(true) : undefined,
    );
    expect(
      active?.registeredPeriods?.[1].covidExtensionEvidence,
    ).toBeUndefined();
    expect(
      active?.family?.dependentRegisteredPeriods?.[0].covidExtensionEvidence,
    ).toEqual(path === ltrPaths[1] ? datedCoverage(false) : undefined);
  }
  const renewal = { ...answered, ltrStage: 'renewal' } as const;
  expect(
    JSON.stringify(decodeDraft(ie, encodeDraft(ie, renewal))),
  ).not.toContain(field);
  for (const path of ltrPaths)
    expect(JSON.stringify(irelandRequest(renewal, path))).not.toContain(field);
});

test('moving the LTR date preserves evidence and counts only residence accrued by filing', () => {
  const early = withIrelandFilingDate(answered, '2022-05-31');
  const restored = decodeDraft(ie, encodeDraft(ie, early), true)!;
  expect(restored.ltr?.registeredPeriods?.[0].covidExtensionEvidence).toEqual(
    datedCoverage(true),
  );
  expect(
    restored.ltr?.family?.dependentRegisteredPeriods?.[0]
      .covidExtensionEvidence,
  ).toEqual(datedCoverage(false));
  const principalStatus = (draft: IrelandDraft) =>
    ie
      .run(draft, 'en')
      .columns[0].pathways.find(({ id }) => id === ltrPaths[0])
      ?.checks.find(({ id }) => id === 'IE-C01')?.status;
  expect(principalStatus(early)).toBe('NOT_MET');
  expect(
    principalStatus(withIrelandFilingDate(restored, answered.simulationDate)),
  ).toBe('MET');
  const edited = {
    ...answered,
    ltr: {
      ...answered.ltr,
      registeredPeriods: [
        { ...answered.ltr!.registeredPeriods![0], to: '2021-10-01' },
        answered.ltr!.registeredPeriods![1],
      ],
    },
  };
  const restoredEdit = decodeDraft(ie, encodeDraft(ie, edited), true)!;
  expect(
    restoredEdit.ltr?.registeredPeriods?.[0].covidExtensionEvidence,
  ).toEqual(datedCoverage(true));
  expect(principalStatus(restoredEdit)).toBe('UNKNOWN');
});

test.each([
  '',
  'unknown',
  { ...datedCoverage(true), covered: '' },
  { ...datedCoverage(true), to: '' },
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
