import { fileURLToPath } from 'node:url';
import { IRELAND_FULL_PATHWAY_TITLES } from '@uk-immigration/engine';
import { expect, test, vi } from 'vitest';
import { reached } from '../../../packages/engine/test/import-graph';
import { t } from '../i18n';
import {
  IRELAND_PATHWAYS,
  activeIrelandAnswers,
  type IrelandDraft,
} from '../lib/ireland-draft';
import { irelandMachine as machine } from '../lib/ireland-machine';
import { irelandModule } from '../lib/ireland-module';
import type { DateView, Question, QuestionSection } from '../lib/machine';
import { sourceUrls } from '../lib/sources';

const today = '2026-11-23';
type Scope = IrelandDraft['pathways'];
const create = (scope?: Scope) => machine.createDraft({ today, scope });
const draftOf = (
  scope: Scope,
  answers: Partial<IrelandDraft>,
): IrelandDraft => ({
  ...create(scope),
  ...answers,
});

function find(sections: QuestionSection[] | Question[], id: string) {
  const all = (sections as (QuestionSection | Question)[]).flatMap(
    function walk(item: QuestionSection | Question): Question[] {
      if ('questions' in item) return item.questions.flatMap(walk);
      const inner =
        item.type === 'group' || item.type === 'set'
          ? item.children
          : item.type === 'list'
            ? item.rows
            : [];
      return [item, ...inner.flatMap(walk)];
    },
  );
  return all.find((question) => question.id === id);
}

const questions = (
  draft: IrelandDraft,
  step = draft.step,
  locale: 'zh-CN' | 'en' = 'en',
) => machine.getQuestions(draft, step, locale, today);
const edit = (
  draft: IrelandDraft,
  ...actions: Parameters<typeof machine.applyEdit>[1][]
) =>
  actions.reduce(
    (next, action) => machine.applyEdit(next, action, today),
    draft,
  );

const good = { record: 'none', disclosed: true } as const;
const registration = {
  basis: 'required',
  irpExpiresOn: '2027-01-31',
  validPermission: true,
  passportValid: true,
  addressCurrent: true,
  registrationDate: today,
  feeExemption: 'none',
  feePrepared: true,
} as const;

// The machine runs in the iOS app's JavaScriptCore: no React, what-if,
// browser API or other country, and no URL or structuredClone.
test('the Ireland machine imports only Irish and shared pure modules', () => {
  const { files, packages } = reached(
    fileURLToPath(new URL('..', import.meta.url)),
    'lib/ireland-machine.ts',
  );
  expect(packages).toEqual([
    '@uk-immigration/engine/ireland',
    '@uk-immigration/policy-data/ireland',
  ]);
  expect(files).toEqual([
    'i18n/countries/ireland-form.ts',
    'i18n/countries/ireland-game.ts',
    'i18n/countries/ireland.ts',
    'i18n/machine.ts',
    'lib/dates.ts',
    'lib/ireland-draft.ts',
    'lib/ireland-fields.ts',
    'lib/ireland-machine.ts',
    'lib/ireland-rule-sets.ts',
    'lib/machine.ts',
    'lib/source-link.ts',
    'lib/source-pages.ts',
    'lib/sources.ts',
  ]);
});

// Ordinary naturalisation on a Stamp 4 from 2022: time requirements alone are
// met on 2027-06-02, with the evidence and declarations still to prepare.
const naturalisation = (answers: Partial<IrelandDraft> = {}) =>
  draftOf(['IE-NATURALISATION'], {
    dateOfBirth: '1985-01-01',
    currentLocation: 'state',
    permissions: [{ kind: 'stamp4', from: '2022-06-01' }],
    trips: [],
    registration,
    citizenship: { entitlement: 'none', character: good },
    ...answers,
  });

test('every function works without browser globals', () => {
  for (const name of ['window', 'URL', 'URLSearchParams', 'structuredClone'])
    vi.stubGlobal(name, undefined);
  try {
    let draft = create(['IE-NATURALISATION']);
    draft = machine.applyEdit(
      draft,
      { type: 'set', id: 'ie-dateOfBirth', value: '1985-01-01' },
      today,
    );
    expect(questions(draft)).not.toHaveLength(0);
    expect(machine.advance(draft, 'en', today).draft.step).toBe(1);
    const result = machine.run(naturalisation(), 'en', today);
    expect(result.columns[0].pathways[0].checks[0].sources[0].url).toMatch(
      /^https:\/\//,
    );
    const stored = machine.encodeStoredDraft(draft);
    expect(machine.decodeStoredDraft(stored, today).status).toBe('intact');
  } finally {
    vi.unstubAllGlobals();
  }
});

test('a scoped draft asks no pathway question and covers only its pathways', () => {
  const steps = (scope: Scope) =>
    machine.steps(create(scope), 'en', today).map(({ step }) => step);
  // The app's templates: work Stamp 4, long term residence, naturalisation.
  const work = create(['IE-STAMP4-57', 'IE-STAMP4-21']);
  expect(work).toEqual({
    version: 1,
    step: 0,
    completed: false,
    simulationDate: today,
    pathways: ['IE-STAMP4-21', 'IE-STAMP4-57'],
    scope: ['IE-STAMP4-21', 'IE-STAMP4-57'],
  });
  expect(steps(['IE-STAMP4-21', 'IE-STAMP4-57'])).toEqual([0, 1, 3]);
  expect(steps(['IE-LTR-PRINCIPAL'])).toEqual([0, 1, 5]);
  expect(steps(['IE-NATURALISATION'])).toEqual([0, 1, 2]);
  expect(find(questions(work), 'ie-simulationDate')).toBeDefined();
  expect(find(questions(work), 'ie-pathways')).toBeUndefined();
  // Without the question, the pathways cannot change.
  expect(
    edit(work, { type: 'set', id: 'ie-pathways', value: ['IE-STAMP5'] }),
  ).toBe(work);
  // Only the questions of the scope's pathways.
  const ltr = create(['IE-LTR-PRINCIPAL']);
  expect(questions(ltr, 5).map(({ id }) => id)).toEqual(['step', 'ltr']);
  expect(find(questions(ltr, 5), 'ie-ltr-family')).toBeUndefined();
  expect(find(questions(ltr, 5), 'ie-stamp5Stage')).toBeUndefined();
  const result = machine.run(naturalisation(), 'en', today);
  expect(
    result.columns.map(({ pathways }) => pathways.map(({ id }) => id)),
  ).toEqual([['IE-NATURALISATION'], ['IE-NATURALISATION']]);
  // Steps outside the scope have no questions, errors or edits, even when
  // the draft was left on one.
  const family = { ...work, step: 4 };
  expect(machine.getQuestions(family, 4, 'en', today)).toEqual([]);
  expect(machine.validateStep(family, 4, 'en', today)).toEqual({});
  expect(
    edit(family, { type: 'set', id: 'ie-familyStage', value: 'renewal' }),
  ).toBe(family);
  expect(() => create(['IE-MADE-UP' as never])).toThrow();
  expect(() => create([])).toThrow();
  expect(() => create(['IE-STAMP5', 'IE-STAMP5'])).toThrow();
  const scopes = machine.scopes('zh-CN');
  expect(scopes.map(({ id }) => id)).toEqual(IRELAND_PATHWAYS);
  expect(scopes[7]).toEqual({
    id: 'IE-STAMP4-21',
    label: IRELAND_FULL_PATHWAY_TITLES['IE-STAMP4-21'][0],
  });
});

test('steps give titles, hints and sections, and move forward, back and to a step', () => {
  const draft = draftOf(['IE-EU-PERMANENT'], {});
  delete draft.scope;
  const steps = machine.steps(draft, 'zh-CN', today);
  expect(steps.map(({ step, title }) => [step, title])).toEqual([
    [0, t('ie.form.step0')],
    [1, t('ie.form.step1')],
    [6, t('ie.form.step6')],
  ]);
  // Without permissions to record, the second step says so.
  expect(steps[1]).toEqual({
    step: 1,
    title: t('ie.form.step1'),
    hint: t('ie.form.intro1Treaty'),
    sections: [
      {
        id: 'registration',
        title: t('ie.form.section.registration'),
        collapsible: true,
      },
    ],
  });
  expect(steps[0].sections).toEqual([{ id: 'scenario', collapsible: false }]);
  expect(steps[2].sections.map(({ id, title }) => [id, title])).toEqual([
    ['step', undefined],
    [
      'eu-treatyBasis',
      `${t('ie.form.section.treatyBasis')} · ${t('ie.form.section.eu')}`,
    ],
    [
      'eu-treatyResidence',
      `${t('ie.form.section.treatyResidence')} · ${t('ie.form.section.eu')}`,
    ],
    [
      'eu-treatyDocument',
      `${t('ie.form.section.treatyDocument')} · ${t('ie.form.section.eu')}`,
    ],
  ]);

  const blank = { ...draft, pathways: [], simulationDate: '' };
  expect(machine.advance(blank, 'zh-CN', today)).toEqual({
    draft: blank,
    errors: {
      'ie-simulationDate': t('ie.error.required'),
      'ie-pathways': t('ie.error.pathways'),
    },
    done: false,
  });
  const second = machine.advance(draft, 'en', today);
  expect(second).toEqual({
    draft: { ...draft, step: 1 },
    errors: {},
    done: false,
  });
  expect(machine.back(second.draft, today).step).toBe(0);
  expect(machine.back(draft, today)).toBe(draft);
  expect(machine.goTo(draft, 6, today).step).toBe(6);
  // Not a step this draft shows.
  expect(machine.goTo(draft, 2, today)).toBe(draft);

  // The last step checks every earlier step again.
  const last = {
    ...draft,
    step: 6,
    eu: { absences: [{ leftOn: '2025-02-10', returnedOn: '2025-01-10' }] },
  };
  expect(machine.advance(last, 'en', today)).toEqual({
    draft: last,
    errors: { 'ie-eu-absences-0-returnedOn': t('ie.error.order', 'en') },
    done: false,
  });
  const valid = { ...last, eu: {} };
  expect(machine.advance(valid, 'en', today)).toEqual({
    draft: { ...valid, completed: true },
    errors: {},
    done: true,
  });
  // A finished draft reopens at its first step.
  expect(machine.resume({ ...valid, completed: true }, today).step).toBe(0);
  expect(machine.resume(second.draft, today)).toBe(second.draft);
});

test('questions use the standard types with their labels, values and states', () => {
  const draft: IrelandDraft = {
    ...create(),
    pathways: [
      'IE-NATURALISATION',
      'IE-STAMP4-21',
      'IE-STAMP4-INDEPENDENT-FAMILY',
      'IE-STAMP5',
      'IE-WA-PERMANENT',
    ],
    birthplace: 'state',
    permissions: [{ kind: 'stamp4-tpts', from: '2023-01-01' }],
    trips: [],
    citizenship: {
      identityDocuments: [],
      refereeCount: 2,
      residenceEvidence: { requiredYears: [2024, ''] as never, years: [] },
    },
    workStage: 'renewal',
    work: { permitApplication: { eeaStaffShare: 0.5 } },
    familyStage: 'application',
    family: { application: { policeCertificates: { issueDates: [''] } } },
    wa: { wa: { relevantStart: '2020-12-31T23:00Z' } },
  } as IrelandDraft;
  const start = questions(draft, 0);
  expect(find(start, 'ie-simulationDate')).toMatchObject({
    type: 'date',
    label: t('ie.field.simulationDate', 'en'),
    hint: t('ie.hint.simulationDate', 'en'),
    required: true,
    value: today,
    max: '9999-12-31',
    state: 'answered',
  });
  expect(find(start, 'ie-birthplace')).toMatchObject({
    type: 'choice',
    blankLabel: t('ie.form.unknown', 'en'),
    value: 'state',
    state: 'answered',
  });
  const pathways = find(start, 'ie-pathways');
  expect(pathways).toMatchObject({
    type: 'multiChoice',
    label: t('ie.form.pathways', 'en'),
    required: true,
    value: draft.pathways,
  });
  expect(pathways?.type === 'multiChoice' && pathways.options[0]).toEqual({
    value: 'IE-NATURALISATION',
    label: IRELAND_FULL_PATHWAY_TITLES['IE-NATURALISATION'][1],
    group: t('ie.form.group.naturalisation', 'en'),
  });
  expect(pathways).not.toHaveProperty('canConfirmNone');
  const records = questions(draft, 1);
  expect(find(records, 'ie-trips')).toMatchObject({
    type: 'list',
    rows: [],
    canConfirmNone: true,
    state: 'none',
  });
  expect(find(records, 'ie-permissions')).toMatchObject({
    type: 'list',
    required: true,
    hint: t('ie.hint.permissions', 'en'),
    state: 'answered',
  });
  // A scheme Stamp 4 row asks for its registration date when Stamp 5 is checked.
  expect(find(records, 'ie-permissions-0')).toMatchObject({
    type: 'group',
    label: `${t('ie.field.permissions', 'en')} 1`,
  });
  expect(find(records, 'ie-permissions-0-kind')).toMatchObject({
    type: 'choice',
    required: true,
    blankLabel: t('ie.form.choose', 'en'),
    value: 'stamp4-tpts',
  });
  expect(find(records, 'ie-permissions-0-registeredOn')).toMatchObject({
    type: 'date',
    state: 'unanswered',
  });
  expect(find(records, 'ie-registration-validPermission')).toMatchObject({
    type: 'boolean',
    options: [
      { value: 'yes', label: t('ie.form.yes', 'en') },
      { value: 'no', label: t('ie.form.no', 'en') },
    ],
    state: 'unanswered',
  });
  const citizenship = questions(draft, 2);
  expect(find(citizenship, 'ie-citizenship-identityDocuments')).toMatchObject({
    type: 'multiChoice',
    value: [],
    canConfirmNone: true,
    state: 'none',
  });
  expect(find(citizenship, 'ie-citizenship-refereeCount')).toMatchObject({
    type: 'number',
    integer: true,
    min: 0,
    value: 2,
  });
  expect(find(citizenship, 'ie-citizenship-residenceEvidence')).toMatchObject({
    type: 'group',
    hint: t('ie.hint.residenceEvidence', 'en'),
    requiredHint: t('ie.form.optionalGroup', 'en'),
    state: 'answered',
  });
  expect(
    find(citizenship, 'ie-citizenship-residenceEvidence-requiredYears'),
  ).toMatchObject({
    type: 'list',
    required: true,
    rows: [
      {
        id: 'ie-citizenship-residenceEvidence-requiredYears-0',
        type: 'number',
        value: 2024,
        state: 'answered',
      },
      {
        id: 'ie-citizenship-residenceEvidence-requiredYears-1',
        type: 'number',
        state: 'unanswered',
      },
    ],
  });
  const work = questions(draft, 3);
  expect(find(work, 'ie-workStage')).toMatchObject({
    type: 'choice',
    blankLabel: t('ie.option.workStage.new', 'en'),
    value: 'renewal',
  });
  expect(find(work, 'ie-work-permitApplication-eeaStaffShare')).toMatchObject({
    type: 'number',
    integer: false,
    max: 1,
    value: 0.5,
  });
  expect(
    find(
      questions(draft, 4),
      'ie-family-application-policeCertificates-issueDates',
    ),
  ).toMatchObject({
    type: 'list',
    rows: [
      {
        id: 'ie-family-application-policeCertificates-issueDates-0',
        type: 'date',
        state: 'unanswered',
      },
    ],
  });
  expect(find(questions(draft, 6), 'ie-wa-wa-relevantStart')).toMatchObject({
    type: 'datetime',
    value: '2020-12-31T23:00Z',
    max: '9999-12-31T23:59Z',
  });
});

// The LTR timelines of a first application, each row's dated answers asked
// for the dates the engine reads them for.
const expired = { from: '2017-06-01', to: '2021-09-30' };
const ltrTimelines = (): IrelandDraft =>
  draftOf(['IE-LTR-PRINCIPAL', 'IE-LTR-FAMILY'], {
    step: 5,
    simulationDate: '2022-06-01',
    ltr: {
      registeredPeriods: [
        { ...expired, basis: 'gep', evidence: true },
        { from: '2022-06-01', basis: 'gep', evidence: true },
      ],
      family: {
        principalQualifyingPeriods: [{ ...expired }, { from: '2022-06-01' }],
        dependentRegisteredPeriods: [{ ...expired }, { from: '2022-06-01' }],
      },
    },
  });

// review212-1 risks 1 and 2: the principal's registration says what the
// projected date needs; the family timelines keep the shared end date hint.
test('LTR registration hints say what the projected date counts', () => {
  const sections = questions(ltrTimelines());
  const hint = (id: string) => find(sections, id)?.hint;
  expect(hint('ie-ltr-registeredPeriods-1-to')).toBe(t('ie.hint.ltrTo', 'en'));
  expect(hint('ie-ltr-registeredPeriods-1-evidence')).toBe(
    t('ie.hint.grantEvidence', 'en'),
  );
  expect(hint('ie-ltr-registeredPeriods')).toBe(
    t('ie.hint.registeredPeriods', 'en'),
  );
  expect(t('ie.hint.registeredPeriods')).toContain('结束日留空');
  // review212-2 risk 3: the list also shows for LTR family or renewal
  // answers, so the projection is said to be the principal's first
  // application only.
  for (const key of [
    'ie.hint.registeredPeriods',
    'ie.hint.ltrTo',
    'ie.hint.grantEvidence',
  ] as const) {
    expect(t(key)).toContain('LTR 主申请首次申请时');
    expect(t(key, 'en')).toContain('For a first LTR application as principal');
  }
  for (const timeline of ['principalQualifyingPeriods', 'dependentRegisteredPeriods'])
    expect(hint(`ie-ltr-family-${timeline}-1-to`)).toBe(t('ie.hint.to', 'en'));
});

test('LTR dated answers name their dates and write the dates they answer', () => {
  const draft = ltrTimelines();
  const covid = 'ie-ltr-registeredPeriods-0-covidExtensionEvidence';
  const window = t('ie.hint.covidExtensionDates', 'en')
    .replace('{from}', '2021-10-01')
    .replace('{to}', '2022-05-31');
  expect(find(questions(draft), covid)).toMatchObject({
    type: 'boolean',
    hint: `${window} ${t('ie.hint.covidExtensionEvidence', 'en')}`,
    state: 'unanswered',
  });
  // The second row has no extension to answer for.
  expect(
    find(questions(draft), 'ie-ltr-registeredPeriods-1-covidExtensionEvidence'),
  ).toBeUndefined();
  const covered = edit(draft, { type: 'set', id: covid, value: 'yes' });
  expect(covered.ltr?.registeredPeriods?.[0].covidExtensionEvidence).toEqual({
    ...expired,
    covered: true,
    through: '2022-05-31',
  });
  expect(find(questions(covered), covid)).toMatchObject({
    value: 'yes',
    state: 'answered',
  });
  expect(
    edit(covered, { type: 'set', id: covid, value: null }).ltr
      ?.registeredPeriods?.[0],
  ).toEqual({ ...expired, basis: 'gep', evidence: true });
  // No lawful residence as a dependant in a registration is an answer.
  const residence =
    'ie-ltr-family-dependentRegisteredPeriods-0-dependentResidenceEvidence';
  expect(find(questions(draft), residence)).toMatchObject({
    type: 'date',
    canConfirmNone: true,
    state: 'unanswered',
  });
  const none = edit(draft, { type: 'confirmNone', id: residence, none: true });
  expect(
    none.ltr?.family?.dependentRegisteredPeriods?.[0]
      .dependentResidenceEvidence,
  ).toEqual({ ...expired, starts: false });
  expect(find(questions(none), residence)).toMatchObject({ state: 'none' });
  expect(
    edit(none, { type: 'confirmNone', id: residence, none: false }).ltr?.family
      ?.dependentRegisteredPeriods?.[0],
  ).toEqual(expired);
  expect(
    edit(draft, { type: 'set', id: residence, value: '2018-01-01' }).ltr?.family
      ?.dependentRegisteredPeriods?.[0].dependentResidenceEvidence,
  ).toEqual({ ...expired, starts: '2018-01-01' });
  // Unconfirming an answer that is not "none" leaves it.
  expect(edit(draft, { type: 'confirmNone', id: residence, none: false })).toBe(
    draft,
  );
  // A renewal gap after the last extension asks how that gap was spent.
  const gap: IrelandDraft = {
    ...draft,
    simulationDate: '2023-03-02',
    ltr: {
      registeredPeriods: [
        { from: '2017-02-01', to: '2021-09-30', basis: 'gep', evidence: true },
        { from: '2023-03-01', basis: 'gep', evidence: true },
      ],
    },
  };
  const gapId = 'ie-ltr-registeredPeriods-0-renewalGapEvidence';
  expect(find(questions(gap), gapId)).toMatchObject({
    type: 'choice',
    hint: `${t('ie.hint.covidExtensionDates', 'en')
      .replace('{from}', '2022-06-01')
      .replace('{to}', '2023-02-28')} ${t('ie.hint.renewalGap', 'en')}`,
  });
  expect(
    edit(gap, { type: 'set', id: gapId, value: 'returned-on-new-permission' })
      .ltr?.registeredPeriods?.[0].renewalGapEvidence,
  ).toEqual({
    from: '2022-06-01',
    to: '2023-02-28',
    registrationFrom: '2017-02-01',
    registrationTo: '2021-09-30',
    answer: 'returned-on-new-permission',
  });
});

test('a container is answered only when a question it shows is', () => {
  const draft = draftOf(['IE-NATURALISATION'], {
    // Answers for the spouse and minor routes, which this draft hides.
    citizenship: {
      spouse: { irishCitizen: true },
      minor: { listedSeriousOffence: true },
    },
    permissions: [{} as never],
  });
  expect(find(questions(draft, 2), 'ie-citizenship-spouse')).toBeUndefined();
  expect(find(questions(draft, 1), 'ie-permissions')?.state).toBe('answered');
  expect(find(questions(draft, 1), 'ie-permissions-0')?.state).toBe(
    'unanswered',
  );
  expect(find(questions(draft, 1), 'ie-registration')).toBeUndefined();
  const groups = draftOf(['IE-STAMP5'], {
    stamp5: { character: { record: 'none' }, burden: {} },
  });
  expect(find(questions(groups, 5), 'ie-stamp5-character')?.state).toBe(
    'answered',
  );
  expect(find(questions(groups, 5), 'ie-stamp5-burden')?.state).toBe(
    'unanswered',
  );
});

test('edits write answers back, clear blanks and leave hidden or unknown questions alone', () => {
  const draft: IrelandDraft = {
    ...create(),
    completed: true,
    pathways: ['IE-NATURALISATION', 'IE-PROTECTION'],
  };
  const typed = edit(draft, {
    type: 'set',
    id: 'ie-citizenship-refereeCount',
    value: '3',
  });
  expect(typed.completed).toBe(false);
  expect(typed.citizenship).toEqual({ refereeCount: 3 });
  // Clearing the only answer removes the empty record.
  expect(
    edit(typed, { type: 'set', id: 'ie-citizenship-refereeCount', value: '' }),
  ).not.toHaveProperty('citizenship');
  expect(
    edit(draft, {
      type: 'set',
      id: 'ie-citizenship-character-record',
      value: 'none',
    }).citizenship,
  ).toEqual({ character: { record: 'none' } });
  expect(
    edit(draft, {
      type: 'set',
      id: 'ie-citizenship-willingToDeclare',
      value: 'no',
    }).citizenship,
  ).toEqual({ willingToDeclare: false });
  // Rows: add, edit, remove; removing the last row leaves the list unanswered.
  const residence = edit(
    draft,
    { type: 'addRow', id: 'ie-citizenship-residence' },
    {
      type: 'set',
      id: 'ie-citizenship-residence-0-from',
      value: ' 2020-01-01 ',
    },
    { type: 'addRow', id: 'ie-citizenship-residence' },
  );
  expect(residence.citizenship?.residence).toEqual([
    { from: '2020-01-01' },
    {},
  ]);
  const one = edit(residence, {
    type: 'removeRow',
    id: 'ie-citizenship-residence-0',
  });
  expect(one.citizenship?.residence).toEqual([{}]);
  expect(
    edit(one, { type: 'removeRow', id: 'ie-citizenship-residence-0' }),
  ).not.toHaveProperty('citizenship');
  // "None" only applies to a list without rows, and can be undone.
  expect(
    edit(residence, {
      type: 'confirmNone',
      id: 'ie-citizenship-residence',
      none: true,
    }),
  ).toBe(residence);
  const none = edit(draft, {
    type: 'confirmNone',
    id: 'ie-citizenship-residence',
    none: true,
  });
  expect(none.citizenship?.residence).toEqual([]);
  expect(
    edit(none, {
      type: 'confirmNone',
      id: 'ie-citizenship-residence',
      none: false,
    }),
  ).not.toHaveProperty('citizenship');
  // Rows of numbers and dates start blank.
  const years = edit(
    draft,
    { type: 'addRow', id: 'ie-citizenship-residenceEvidence-requiredYears' },
    {
      type: 'set',
      id: 'ie-citizenship-residenceEvidence-requiredYears-0',
      value: '2024',
    },
    { type: 'addRow', id: 'ie-citizenship-residenceEvidence-requiredYears' },
  );
  expect(years.citizenship?.residenceEvidence?.requiredYears).toEqual([
    2024,
    '',
  ]);
  // Ticking options; unticking the last leaves the question unanswered, and
  // only "none" records an empty answer.
  const waived = 'ie-citizenship-protection-waivedResidenceConditions';
  const ticked = edit(draft, { type: 'set', id: waived, value: ['prior'] });
  expect(ticked.citizenship?.protection?.waivedResidenceConditions).toEqual([
    'prior',
  ]);
  expect(
    edit(ticked, { type: 'set', id: waived, value: [] }),
  ).not.toHaveProperty('citizenship');
  expect(
    edit(draft, { type: 'confirmNone', id: waived, none: true }).citizenship,
  ).toEqual({ protection: { waivedResidenceConditions: [] } });
  expect(edit(ticked, { type: 'confirmNone', id: waived, none: true })).toBe(
    ticked,
  );
  // Pathways keep the order they were ticked in.
  expect(
    edit(draft, {
      type: 'set',
      id: 'ie-pathways',
      value: ['IE-STAMP5', 'IE-NATURALISATION'],
    }).pathways,
  ).toEqual(['IE-STAMP5', 'IE-NATURALISATION']);
  expect(
    edit(draft, { type: 'set', id: 'ie-pathways', value: null }).pathways,
  ).toEqual([]);
  // A date and time keeps its zone; dates drop surrounding spaces.
  expect(
    edit(
      { ...draft, pathways: ['IE-WA-PERMANENT'] },
      { type: 'set', id: 'ie-wa-wa-relevantStart', value: '2020-12-31T23:00Z' },
    ).wa,
  ).toEqual({ wa: { relevantStart: '2020-12-31T23:00Z' } });
  expect(
    edit(draft, { type: 'set', id: 'ie-dateOfBirth', value: ' 1985-01-01 ' })
      .dateOfBirth,
  ).toBe('1985-01-01');
  // Unknown questions, hidden questions and values a question cannot take.
  for (const action of [
    { type: 'set', id: 'ie-made-up', value: 'x' },
    { type: 'set', id: 'ie-work-basis', value: 'csep' },
    { type: 'set', id: 'ie-citizenship-entitlement', value: 'made-up' },
    { type: 'set', id: 'ie-citizenship-refereeCount', value: 'three' },
    { type: 'set', id: waived, value: ['prior', 'prior'] },
    { type: 'set', id: waived, value: ['made-up'] },
    { type: 'set', id: 'ie-pathways', value: ['IE-MADE-UP'] },
    { type: 'removeRow', id: 'ie-citizenship-residence-0' },
    { type: 'switchGroup', id: 'ie-citizenship-character', option: 'yes' },
    // review212-2 suggestion 2: taking back a "none" never given.
    { type: 'confirmNone', id: 'ie-citizenship-residence', none: false },
    {
      type: 'confirmNone',
      id: 'ie-citizenship-residenceEvidence-requiredYears',
      none: false,
    },
    { type: 'confirmNone', id: waived, none: false },
  ] as const)
    expect(edit(draft, action), action.id).toBe(draft);
  // Taken back from "none", a list of dates or a multiple choice is
  // unanswered again.
  for (const id of ['ie-citizenship-residenceEvidence-requiredYears', waived]) {
    const confirmed = edit(draft, { type: 'confirmNone', id, none: true });
    expect(confirmed.citizenship, id).toBeDefined();
    expect(
      edit(confirmed, { type: 'confirmNone', id, none: false }),
      id,
    ).not.toHaveProperty('citizenship');
  }
});

test('the filing date and the debt answer stay together', () => {
  // SRC-826 s4(a)(iv) (p7): the debt answer is for the filing date.
  const id = 'ie-citizenship-draftStateDebt';
  const draft = naturalisation({ step: 2 });
  const debt = edit(draft, { type: 'set', id, value: 'no' });
  expect(debt).toMatchObject({
    draftSelfSufficiencyDate: today,
    citizenship: { draftStateDebt: false },
  });
  const cleared = edit(debt, { type: 'set', id, value: null });
  expect(cleared).not.toHaveProperty('draftSelfSufficiencyDate');
  const moved = edit(debt, {
    type: 'set',
    id: 'ie-simulationDate',
    value: '2027-01-01',
  });
  expect(moved.simulationDate).toBe('2027-01-01');
  expect(moved.citizenship).toEqual({ entitlement: 'none', character: good });
  expect(moved).not.toHaveProperty('draftSelfSufficiencyDate');
  // The same date leaves the draft as it is; a cleared date is blank.
  expect(
    edit(debt, { type: 'set', id: 'ie-simulationDate', value: today }),
  ).toBe(debt);
  expect(
    edit(draft, { type: 'set', id: 'ie-simulationDate', value: null })
      .simulationDate,
  ).toBe('');
});

test('validation messages follow the locale and match the web’s keys', () => {
  const draft = { ...create(), simulationDate: '2026-02-30' };
  expect(machine.validateStep(draft, 0, 'zh-CN', today)).toEqual({
    'ie-simulationDate': t('ie.error.date'),
    'ie-pathways': t('ie.error.pathways'),
  });
  expect(machine.validateStep(draft, 0, 'en', today)).toEqual({
    'ie-simulationDate': t('ie.error.date', 'en'),
    'ie-pathways': t('ie.error.pathways', 'en'),
  });
  // The web keeps the message keys.
  expect(irelandModule.validateStep(draft)).toEqual({
    'ie-simulationDate': 'ie.error.date',
    'ie-pathways': 'ie.error.pathways',
  });
  // Errors sit on the question they belong to.
  const records = draftOf(['IE-NATURALISATION'], {
    trips: [{ departed: '2026-03-10', returned: '2026-03-01' }],
  });
  expect(find(questions(records, 1), 'ie-permissions')).toMatchObject({
    error: t('ie.error.list', 'en'),
  });
  expect(find(questions(records, 1), 'ie-trips-0-returned')).toMatchObject({
    error: t('ie.error.order', 'en'),
  });
});

// Task 297: the years of residence evidence are calendar years, as Australia's
// assessment years are.
test('the years of residence evidence take a whole year from 1900 to 2100', () => {
  const prefix = 'ie-citizenship-residenceEvidence';
  const ids = [`${prefix}-requiredYears-0`, `${prefix}-years-0-year`];
  const evidence = (year: number | '') =>
    naturalisation({
      step: 2,
      citizenship: {
        entitlement: 'none',
        character: good,
        residenceEvidence: {
          requiredYears: [year as number],
          years: [{ year: year as number, strong: 1, supporting: 1 }],
        },
      },
    });
  for (const year of [9999, 1899, 2020.5]) {
    const errors = irelandModule.validateStep(evidence(year));
    for (const id of ids)
      expect(errors[id], `${id} ${year}`).toBe('ie.error.year');
    const said = (locale: 'zh-CN' | 'en') =>
      machine.validateStep(evidence(year), 2, locale, today);
    expect(said('en')[ids[0]]).toBe(
      'Enter a four-digit year from 1900 to 2100 (for example 2024).',
    );
    expect(said('zh-CN')[ids[1]]).toBe(
      '请输入 1900 至 2100 之间的四位年份（例如 2024）。',
    );
    // Kept while the step is not submitted.
    const stored = machine.encodeStoredDraft(evidence(year));
    expect(machine.decodeStoredDraft(stored, today).status).toBe('intact');
  }
  for (const year of [1900, 2024, 2100]) {
    const errors = irelandModule.validateStep(evidence(year));
    for (const id of ids)
      expect(errors, `${id} ${year}`).not.toHaveProperty(id);
  }
  // A row left blank is asked for, as before.
  expect(irelandModule.validateStep(evidence(''))[ids[0]]).toBe(
    'ie.error.required',
  );
  const shown = questions(evidence(2024), 2);
  for (const id of ids)
    expect(find(shown, id), id).toMatchObject({
      type: 'number',
      integer: true,
      min: 1900,
      max: 2100,
      value: 2024,
    });
  // The counts beside them keep their own bounds.
  expect(find(shown, `${prefix}-years-0-strong`)).toMatchObject({
    integer: true,
    min: 0,
  });
  expect(find(shown, `${prefix}-years-0-strong`)).not.toHaveProperty('max');
});

test('active answers drop the step, completion and hidden answers, with sorted keys', () => {
  const draft: IrelandDraft = {
    ...create(),
    step: 2,
    completed: true,
    pathways: ['IE-STAMP5', 'IE-NATURALISATION'],
    trips: [],
    dateOfBirth: '1985-01-01',
    citizenship: {
      draftStateDebt: false,
      spouse: { irishCitizen: true },
      intendToReside: 'state',
    },
    draftSelfSufficiencyDate: today,
    work: { basis: 'csep' },
  };
  const active = machine.activeAnswers(draft);
  expect(active).toEqual({
    answers: {
      citizenship: { draftStateDebt: false, intendToReside: 'state' },
      dateOfBirth: '1985-01-01',
      trips: [],
    },
    // In assessment order.
    goals: ['IE-NATURALISATION', 'IE-STAMP5'],
    simulationDate: today,
  });
  expect(Object.keys(active)).toEqual(['answers', 'goals', 'simulationDate']);
  expect(Object.keys((active as { answers: object }).answers)).toEqual([
    'citizenship',
    'dateOfBirth',
    'trips',
  ]);
  // Paging, finishing or ticking order does not change it.
  const reordered: IrelandDraft = {
    ...draft,
    step: 0,
    completed: false,
    pathways: ['IE-NATURALISATION', 'IE-STAMP5'],
    citizenship: {
      intendToReside: 'state',
      draftStateDebt: false,
    },
    dateOfBirth: '1985-01-01',
  };
  expect(JSON.stringify(machine.activeAnswers(reordered))).toBe(
    JSON.stringify(active),
  );
  // The web's shared answers are the same ones.
  expect(activeIrelandAnswers(draft)).toMatchObject(
    (active as { answers: object }).answers,
  );
});

const pathwayOf = (
  draft: IrelandDraft,
  id: string,
  column = 0,
  locale: 'zh-CN' | 'en' = 'en',
) =>
  machine
    .run(draft, locale, today)
    .columns[column].pathways.find((pathway) => pathway.id === id)!;
const date = (
  type: DateView['type'],
  value: string,
  writeBack: boolean,
  blockedBy: string[] = [],
) => ({
  type,
  date: value,
  writeBack,
  blockedBy,
});

test('the result gives both columns with their rule sets, typed dates and structured checks', () => {
  const draft = naturalisation();
  const result = machine.run(draft, 'zh-CN', today);
  expect(result.policyAsOf).toBe(irelandModule.run(draft, 'zh-CN').policyAsOf);
  expect(result.resultNotes).toEqual([t('ie.result.draftBillNotice')]);
  expect(result.columns.map(({ id, ruleSet }) => [id, ruleSet])).toEqual([
    [
      'ie.current-law-2026-11',
      { id: 'ie.current-law-2026-11', kind: 'LAW', status: 'CURRENT_LAW' },
    ],
    [
      'ie.citizenship-bill-2026-12',
      {
        id: 'ie.citizenship-bill-2026-12',
        kind: 'ANNOUNCED',
        status: 'ANNOUNCED_NOT_IN_FORCE',
      },
    ],
  ]);
  const pathway = result.columns[0].pathways[0];
  expect(pathway).toMatchObject({
    id: 'IE-NATURALISATION',
    status: 'UNKNOWN',
    timeStatus: 'FUTURE',
    dates: [
      {
        type: 'timeOnly',
        date: '2027-06-02',
        label: t('country.timeDate'),
        writeBack: true,
        blockedBy: [],
      },
    ],
  });
  const prior = pathway.checks.find(({ id }) => id === 'IE-NAT-PRIOR')!;
  expect(prior).toMatchObject({
    kind: 'time',
    applicable: true,
    title: t('ie.policy.rule.natPrior'),
  });
  // The link opens the page the locator names.
  expect(prior.sources[0]).toEqual({
    srcId: 'SRC-091',
    locator: 's15(1)(c) (p19)',
    url: `${sourceUrls['SRC-091'].replace(/html$/, 'pdf')}?annotations=true#page=19`,
    kind: 'official',
  });
  // The machine presents what the web shows.
  const web = irelandModule.run(draft, 'zh-CN');
  for (const [column, { pathways }] of result.columns.entries())
    expect(
      pathways.map(({ checks }) =>
        checks.map(({ id, status, kind, title, explanation }) => [
          id,
          status,
          kind,
          title,
          explanation,
        ]),
      ),
    ).toEqual(
      web.columns[column].pathways.map(({ checks }) =>
        checks.map(({ id, status, kind, title, explanation }) => [
          id,
          status,
          kind,
          title,
          explanation,
        ]),
      ),
    );
  // Fully evidenced, ordinary naturalisation can be filed today.
  const filed = draftOf(['IE-NATURALISATION'], {
    dateOfBirth: '1985-01-01',
    currentLocation: 'state',
    permissions: [{ kind: 'stamp4', from: '2016-01-01' }],
    trips: [],
    registration: { ...registration, irpExpiresOn: '2027-01-01' },
    citizenship: {
      entitlement: 'none',
      character: good,
      vetting: 'completed',
      intendToReside: 'state',
      willingToDeclare: true,
      identityDocuments: ['validPassport'],
      birthCertificateOrAcceptedAlternative: true,
      prescribedFormAndWitness: true,
      refereeCount: 3,
      residenceEvidence: {
        requiredYears: [],
        years: [2021, 2022, 2023, 2024, 2025, 2026].map((year) => ({
          year,
          strong: 1,
          supporting: 1,
        })),
      },
      applicationFeePrepared: true,
      approved: true,
      certificateFeePaid: true,
      addressUpdated: true,
      survivorFeeConditions: false,
    },
  });
  expect(pathwayOf(filed, 'IE-NATURALISATION').dates).toEqual([
    { ...date('filing', today, true), label: t('result.earliest', 'en') },
  ]);
});

// The work Stamp 4 template: both work routes, told apart by the permit.
const csep = {
  basis: 'csep',
  validCorrespondingPermission: true,
  employedInState: true,
  termsComplied: true,
  character: good,
  permissionRevoked: false,
} as const;
const workUpgrade = (work: object, answers: Partial<IrelandDraft> = {}) =>
  draftOf(['IE-STAMP4-21', 'IE-STAMP4-57'], {
    dateOfBirth: '1990-01-01',
    currentLocation: 'state',
    permissions: [{ kind: 'stamp1-csep', from: '2025-09-10' }],
    trips: [],
    employmentStart: '2025-09-10',
    registration,
    work,
    ...answers,
  });

test('Stamp 4 template: a time-only date is written back unless a barrier stands on it', () => {
  // The employer’s letter and ISD approval are preparation.
  expect(pathwayOf(workUpgrade(csep), 'IE-STAMP4-21')).toMatchObject({
    status: 'UNKNOWN',
    dates: [date('timeOnly', '2027-06-10', true)],
  });
  // The other route reads a Critical Skills permit as not qualifying and
  // gives no date.
  expect(pathwayOf(workUpgrade(csep), 'IE-STAMP4-57')).toMatchObject({
    status: 'NOT_MET',
    dates: [],
  });
  // A revoked permission (B05) or not working in the State (B03) does.
  expect(
    pathwayOf(workUpgrade({ ...csep, permissionRevoked: true }), 'IE-STAMP4-21')
      .dates,
  ).toEqual([
    {
      ...date('timeOnly', '2027-06-10', false, ['IE-B05']),
      label: t('country.timeDate', 'en'),
    },
  ]);
  expect(
    pathwayOf(workUpgrade({ ...csep, employedInState: false }), 'IE-STAMP4-21')
      .dates,
  ).toMatchObject([date('timeOnly', '2027-06-10', false, ['IE-B03'])]);
  // Every other requirement met: the projected upgrade date is a filing date.
  expect(
    pathwayOf(
      workUpgrade(
        {
          ...csep,
          passportIrpAndPermits: true,
          payslipAndRevenueEvidence: true,
          employerLetterOn: '2026-08-23',
          recordsConsistent: true,
          isdApproved: true,
        },
        {
          permissions: [{ kind: 'stamp1-csep', from: '2025-05-20' }],
          employmentStart: '2025-05-20',
        },
      ),
      'IE-STAMP4-21',
    ),
  ).toMatchObject({
    status: 'FUTURE',
    dates: [date('filing', '2027-02-20', true)],
  });
});

test('renewal and first registration dates are shown but never written back', () => {
  const renewal = workUpgrade(csep, {
    workStage: 'renewal',
    permissions: [{ kind: 'stamp1-csep', from: '2025-05-20' }],
    registration: {
      ...registration,
      irpExpiresOn: '2027-06-30',
      checklistComplete: true,
    },
  });
  // Opens 12 weeks before the IRP expires (IRP-RENEWAL-WINDOW).
  expect(pathwayOf(renewal, 'IE-STAMP4-21')).toMatchObject({
    status: 'FUTURE',
    dates: [date('renewalWindow', '2027-04-07', false)],
  });
  const first = workUpgrade(csep, {
    workStage: 'first',
    registration: { ...registration, checklistComplete: true },
  });
  expect(pathwayOf(first, 'IE-STAMP4-21')).toMatchObject({
    status: 'MET',
    dates: [date('approval', today, false)],
  });
});

// review212-2 risk 4: the family date type is the engine's reading of a
// first registration. Direct registration as an Irish citizen's spouse is
// one whatever the stage answer, as `run` takes a draft the page would not
// pass (ie.error.familySpouseRegistration).
test('family date types follow the engine’s reading of a first registration', () => {
  const spouse = (familyStage?: IrelandDraft['familyStage']) =>
    draftOf(['IE-STAMP4-IRISH-FAMILY'], {
      dateOfBirth: '1990-01-01',
      currentLocation: 'state',
      permissions: [],
      trips: [],
      registration,
      familyStage,
      family: {
        relationship: 'spouse',
        sponsorIrish: true,
        livingTogether: true,
        establishedFamilyPermission: true,
        application: {
          channel: 'spouse-registration',
          entryOrConversionValid: true,
          familyEvidenceComplete: true,
          addressEvidence: true,
          renewalInsuranceRequired: false,
          insurance: {
            kind: 'private',
            coversRequiredPeople: true,
            hospitalAndMedical: true,
            coverageMonths: 12,
          },
        },
      },
    });
  for (const stage of [undefined, 'application', 'first'] as const)
    expect(pathwayOf(spouse(stage), 'IE-STAMP4-IRISH-FAMILY'), stage).toMatchObject({
      status: 'MET',
      dates: [date('approval', today, false)],
    });
  // The renewal opens with the IRP renewal window.
  expect(pathwayOf(spouse('renewal'), 'IE-STAMP4-IRISH-FAMILY')).toMatchObject({
    status: 'MET',
    dates: [date('renewalWindow', today, false)],
  });
});

test('naturalisation template: barriers as answered, age on the date and the Bill column', () => {
  // Not living in the State (A04) bars both columns' time-only dates.
  const abroad = naturalisation({ currentLocation: 'elsewhere' });
  expect(pathwayOf(abroad, 'IE-NATURALISATION').dates).toMatchObject([
    date('timeOnly', '2027-06-02', false, ['IE-A04']),
  ]);
  expect(pathwayOf(abroad, 'IE-NATURALISATION', 1).dates).toMatchObject([
    date('timeOnly', '2030-06-02', false, ['IE-A04']),
  ]);
  // The Bill column: same types and its own periods. Its debt condition is
  // not in force until an order is made, so a debt bars no date.
  const draftBill = pathwayOf(naturalisation(), 'IE-NATURALISATION', 1);
  expect(draftBill).toMatchObject({
    status: 'UNKNOWN',
    timeStatus: 'FUTURE',
    dates: [date('timeOnly', '2030-06-02', true)],
  });
  const debt = naturalisation({
    citizenship: { entitlement: 'none', character: good, draftStateDebt: true },
    draftSelfSufficiencyDate: today,
  });
  expect(pathwayOf(debt, 'IE-NATURALISATION').dates).toMatchObject([
    date('timeOnly', '2027-06-02', true),
  ]);
  expect(pathwayOf(debt, 'IE-NATURALISATION', 1).dates).toMatchObject([
    date('timeOnly', '2030-06-02', true),
  ]);
  // Age is judged on the date itself: 17 today, 18 by 2027-06-02.
  const comingOfAge = naturalisation({ dateOfBirth: '2009-03-01' });
  expect(
    pathwayOf(comingOfAge, 'IE-NATURALISATION').checks.find(
      ({ id }) => id === 'IE-A01',
    )?.status,
  ).toBe('NOT_MET');
  expect(pathwayOf(comingOfAge, 'IE-NATURALISATION').dates).toMatchObject([
    date('timeOnly', '2027-06-02', true),
  ]);
  const minor = naturalisation({ dateOfBirth: '2010-03-01' });
  expect(pathwayOf(minor, 'IE-NATURALISATION').dates).toMatchObject([
    date('timeOnly', '2027-06-02', false, ['IE-A01']),
  ]);
  expect(pathwayOf(minor, 'IE-NATURALISATION', 1).dates).toMatchObject([
    date('timeOnly', '2030-06-02', true),
  ]);
  // Time requirements already met add no date; a pathway that does not
  // apply has none, nor do the Bill column's other rows.
  const met = naturalisation({
    permissions: [{ kind: 'stamp4', from: '2016-01-01' }],
  });
  expect(pathwayOf(met, 'IE-NATURALISATION')).toMatchObject({
    timeStatus: 'MET',
    dates: [],
  });
  expect(pathwayOf(met, 'IE-NATURALISATION', 1)).toMatchObject({
    timeStatus: 'MET',
    dates: [],
  });
  const citizen = naturalisation({
    citizenship: { entitlement: 'already-citizen' },
  });
  // review212-2 risk 5: nor a time status, which the Bill column's engine
  // still gives.
  for (const column of [0, 1]) {
    const notApplicable = pathwayOf(citizen, 'IE-NATURALISATION', column);
    expect(notApplicable).toMatchObject({ status: 'NOT_APPLICABLE', dates: [] });
    expect(notApplicable).not.toHaveProperty('timeStatus');
  }
  expect(
    irelandModule.run(citizen, 'en').columns[1].pathways[0],
  ).toMatchObject({ status: 'NOT_APPLICABLE', timeStatus: 'FUTURE' });
  const both = {
    ...naturalisation(),
    pathways: ['IE-NATURALISATION', 'IE-STAMP5'],
  } as IrelandDraft;
  expect(pathwayOf(both, 'IE-DRAFT-NOT-COVERED', 1).dates).toEqual([]);
});

test('LTR template: the projected 60 months are written back unless a barrier stands, renewals never', () => {
  const principal = (ltr: object, answers: Partial<IrelandDraft> = {}) =>
    draftOf(['IE-LTR-PRINCIPAL'], {
      dateOfBirth: '1985-01-01',
      currentLocation: 'state',
      permissions: [{ kind: 'stamp1-gep', from: '2019-01-01' }],
      trips: [],
      registration,
      ltr: {
        registeredPeriods: [
          { from: '2019-01-01', basis: 'gep', evidence: true },
        ],
        employment: 'employed',
        canContinueEmployment: true,
        validPermission: true,
        termsComplied: true,
        residenceAndApplicationEvidence: true,
        burden: { benefit: 'none' },
        character: good,
        ...ltr,
      },
      ...answers,
    });
  expect(pathwayOf(principal({}), 'IE-LTR-PRINCIPAL')).toMatchObject({
    status: 'MET',
    dates: [date('filing', today, true)],
  });
  // Short of the 60 months with everything else met: the projected day is
  // the filing date.
  const ongoing = {
    registeredPeriods: [{ from: '2023-01-01', basis: 'gep', evidence: true }],
  };
  expect(pathwayOf(principal(ongoing), 'IE-LTR-PRINCIPAL')).toMatchObject({
    status: 'FUTURE',
    dates: [date('filing', '2028-01-01', true)],
  });
  // review212-2 issue 1: registration starting today, or planned for later,
  // is projected too.
  const from = (start: string) => ({
    registeredPeriods: [{ from: start, basis: 'gep', evidence: true }],
  });
  expect(pathwayOf(principal(from(today)), 'IE-LTR-PRINCIPAL')).toMatchObject({
    status: 'FUTURE',
    dates: [date('filing', '2031-11-23', true)],
  });
  expect(
    pathwayOf(
      principal({ ...from('2027-01-01'), residenceAndApplicationEvidence: false }),
      'IE-LTR-PRINCIPAL',
    ),
  ).toMatchObject({
    status: 'NOT_MET',
    timeStatus: 'FUTURE',
    dates: [date('timeOnly', '2032-01-01', true)],
  });
  // Residence and application evidence still to prepare (C04) does not
  // block the time-only date.
  expect(
    pathwayOf(
      principal({ ...ongoing, residenceAndApplicationEvidence: false }),
      'IE-LTR-PRINCIPAL',
    ),
  ).toMatchObject({
    status: 'NOT_MET',
    timeStatus: 'FUTURE',
    dates: [date('timeOnly', '2028-01-01', true)],
  });
  // Not employed in the State (C03) or not disclosing (C06) does.
  expect(
    pathwayOf(
      principal({ ...ongoing, employment: 'self-employed' }),
      'IE-LTR-PRINCIPAL',
    ).dates,
  ).toMatchObject([date('timeOnly', '2028-01-01', false, ['IE-C03'])]);
  expect(
    pathwayOf(
      principal({
        ...ongoing,
        character: { record: 'none', disclosed: false },
      }),
      'IE-LTR-PRINCIPAL',
    ).dates,
  ).toMatchObject([date('timeOnly', '2028-01-01', false, ['IE-C06'])]);
  // The months met, another requirement not: no date of its own.
  expect(
    pathwayOf(principal({ employment: 'self-employed' }), 'IE-LTR-PRINCIPAL'),
  ).toMatchObject({ status: 'NOT_MET', timeStatus: 'MET', dates: [] });
  const renewal = principal(
    { maintenance: { previousGrantYearsEvidence: true } },
    {
      ltrStage: 'renewal',
      registration: {
        ...registration,
        irpExpiresOn: '2027-06-30',
        checklistComplete: true,
      },
    },
  );
  expect(pathwayOf(renewal, 'IE-LTR-PRINCIPAL')).toMatchObject({
    status: 'FUTURE',
    dates: [date('renewalWindow', '2027-04-07', false)],
  });
});

test('stored drafts restore intact, partly or not at all, listing dropped answers', () => {
  const draft: IrelandDraft = {
    ...create(['IE-NATURALISATION']),
    step: 1,
    trips: [{ departed: '2024-01-01', returned: '2024-02-01' }],
    citizenship: { entitlement: 'none' },
  };
  const stored = JSON.parse(JSON.stringify(machine.encodeStoredDraft(draft)));
  expect(machine.decodeStoredDraft(stored, today)).toEqual({
    status: 'intact',
    draft,
    dropped: [],
  });
  const damaged = {
    ...stored,
    draft: {
      ...stored.draft,
      simulationDate: 20261124,
      trips: [{ departed: 1 }, 'x', { departed: '2024-03-01' }],
      citizenship: { entitlement: 'maybe', willingToDeclare: true },
      work: 'x',
    },
  };
  expect(machine.decodeStoredDraft(damaged, today)).toEqual({
    status: 'partial',
    draft: {
      ...draft,
      simulationDate: today,
      trips: [{}, { departed: '2024-03-01' }],
      citizenship: { willingToDeclare: true },
    },
    // In questionnaire order.
    dropped: [
      'ie-simulationDate',
      'ie-trips-0-departed',
      'ie-trips-1',
      'ie-citizenship-entitlement',
      'ie-work',
    ],
  });
  // A finished draft that fails a step it shows is reopened, not rejected.
  const finished = {
    ...stored,
    draft: { ...stored.draft, completed: true, trips: [{}] },
  };
  expect(irelandModule.decodeDraft(finished.draft)).toBeUndefined();
  expect(machine.decodeStoredDraft(finished, today)).toMatchObject({
    status: 'partial',
    draft: { completed: false, trips: [{}] },
    dropped: [],
  });
  for (const value of [
    null,
    draft,
    { country: 'ca', draft },
    { country: 'ie', draft: { ...draft, version: 2 } },
    { country: 'ie', draft: { ...draft, scope: ['IE-MADE-UP'] } },
    { country: 'ie', draft: { ...draft, scope: [] } },
    { country: 'ie', draft: 'x' },
  ])
    expect(machine.decodeStoredDraft(value, today)).toEqual({
      status: 'unreadable',
      dropped: [],
    });
});

test('a restored list, date list or group whose every entry was dropped is unanswered', () => {
  const restore = (answers: object, extra: object = {}) =>
    machine.decodeStoredDraft(
      {
        country: 'ie',
        draft: {
          ...create(),
          pathways: IRELAND_PATHWAYS,
          ...answers,
          ...extra,
        },
      },
      today,
    );
  // Unreadable rows are not a confirmation that there are none.
  expect(
    restore({
      trips: ['x'],
      family: { application: { policeCertificates: { issueDates: [5] } } },
    }),
  ).toMatchObject({
    status: 'partial',
    draft: { pathways: IRELAND_PATHWAYS },
    dropped: [
      'ie-trips-0',
      'ie-family-application-policeCertificates-issueDates-0',
    ],
  });
  expect(
    restore({ trips: ['x'], family: { madeUp: 1 } }).draft,
  ).not.toHaveProperty('trips');
  expect(restore({ trips: [] }).status).toBe('intact');
  expect(
    restore({
      citizenship: {
        identityDocuments: ['library-card'],
        residenceEvidence: { requiredYears: [2024, 'x'], years: [] },
      },
    }),
  ).toMatchObject({
    draft: {
      citizenship: { residenceEvidence: { requiredYears: [2024], years: [] } },
    },
    dropped: [
      'ie-citizenship-identityDocuments',
      'ie-citizenship-residenceEvidence-requiredYears-1',
    ],
  });
  // A debt answer given for another filing date is dropped.
  expect(
    restore({
      citizenship: { draftStateDebt: false },
      draftSelfSufficiencyDate: '2024-01-01',
    }),
  ).toMatchObject({
    status: 'partial',
    dropped: ['ie-citizenship-draftStateDebt'],
  });
  // A scope fixes the pathways: others are corrected and listed.
  expect(
    restore({}, { pathways: ['IE-STAMP5'], scope: ['IE-NATURALISATION'] }),
  ).toMatchObject({
    status: 'partial',
    draft: { pathways: ['IE-NATURALISATION'], scope: ['IE-NATURALISATION'] },
    dropped: ['ie-pathways'],
  });
  // Share links and the web's own drafts never carry a scope.
  const scoped = create(['IE-NATURALISATION']);
  expect(irelandModule.decodeDraft(scoped)).toEqual({
    ...create(),
    pathways: ['IE-NATURALISATION'],
  });
  expect(irelandModule.decodeDraft(scoped)).not.toHaveProperty('scope');
});

test('every step, section, question and option has its text in both languages', () => {
  const draft: IrelandDraft = {
    ...ltrTimelines(),
    pathways: [...IRELAND_PATHWAYS],
    permissions: [{ kind: 'stamp4-tpts', from: '2020-01-01' }],
    trips: [{}] as never,
    familyStage: 'application',
    citizenship: {
      residence: [{}] as never,
      residenceEvidence: { requiredYears: [''] as never, years: [{}] as never },
    },
    family: { application: { policeCertificates: { issueDates: [''] } } },
    eu: { activities: [{}] as never },
  };
  const texts = (question: Question): string[] => [
    question.label,
    ...(question.hint ? [question.hint] : []),
    ...('blankLabel' in question && question.blankLabel
      ? [question.blankLabel]
      : []),
    ...(question.type === 'group' && question.requiredHint
      ? [question.requiredHint]
      : []),
    ...('options' in question && question.options
      ? question.options.flatMap(({ label, group }) => [
          label,
          ...(group ? [group] : []),
        ])
      : []),
    ...(question.type === 'group' || question.type === 'set'
      ? question.children.flatMap(texts)
      : question.type === 'list'
        ? question.rows.flatMap(texts)
        : []),
  ];
  for (const locale of ['zh-CN', 'en'] as const)
    for (const step of machine.steps(draft, locale, today)) {
      const shown = [
        step.title,
        ...(step.hint ? [step.hint] : []),
        ...machine
          .getQuestions(draft, step.step, locale, today)
          .flatMap((section) => [
            ...(section.title ? [section.title] : []),
            ...(section.hint ? [section.hint] : []),
            ...section.questions.flatMap(texts),
          ]),
      ];
      for (const text of shown) {
        expect(typeof text, `${locale} step ${step.step}`).toBe('string');
        expect(text.trim(), `${locale} step ${step.step}`).not.toBe('');
        expect(text, `${locale} step ${step.step}`).not.toContain('undefined');
      }
      if (locale === 'en') expect(shown.join('\n')).not.toMatch(/[㐀-鿿]/);
    }
});
