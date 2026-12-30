import { fileURLToPath } from 'node:url';
import { DE_FULL_ROUTES } from '@uk-immigration/engine';
import { expect, test, vi } from 'vitest';
import { reached } from '../../../packages/engine/test/import-graph';
import { t } from '../i18n';
import {
  createGermanyDraft,
  decodeGermanyDraft,
  germanyStepErrors,
  restoreStoredGermanyDraft,
  storeGermanyAnswers,
  type GermanyDraft,
  type GermanyPathwayId,
} from '../lib/germany-draft';
import { GERMANY_ROUTE_GROUPS } from '../lib/germany-fields';
import { germanyMachine as machine } from '../lib/germany-machine';
import { germanyModule } from '../lib/germany-module';
import type { EditAction, Question, QuestionSection } from '../lib/machine';
import { sourceView } from '../lib/source-link';

const today = '2026-12-09';
const create = (scope?: GermanyPathwayId[]) =>
  machine.createDraft({ today, scope });
// The app's two templates (docs/questionnaire-machine.md section 2).
const settlement: GermanyPathwayId[] = ['DE-R01', 'DE-R02', 'DE-R03', 'DE-R06'];
const naturalisation: GermanyPathwayId[] = ['DE-R07'];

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
  draft: GermanyDraft,
  step = draft.step,
  locale: 'zh-CN' | 'en' = 'en',
) => machine.getQuestions(draft, step, locale, today);

const edit = (draft: GermanyDraft, ...actions: EditAction[]) =>
  actions.reduce(
    (next, action) => machine.applyEdit(next, action, today),
    draft,
  );
const set = (
  id: string,
  value: Extract<EditAction, { type: 'set' }>['value'],
) => ({ type: 'set', id, value }) as const;

const stepsOf = (draft: GermanyDraft) =>
  machine
    .steps(draft, 'en', today)
    .map(({ step, sections }) => [step, sections.map(({ id }) => id)]);
const pathways = (draft: GermanyDraft, locale: 'zh-CN' | 'en' = 'en') =>
  machine.run(draft, locale, today).columns[0].pathways;

// R01 is met from 2027-05-23 and R02 now; R07 is short of residence.
function sampleDraft(): GermanyDraft {
  return {
    ...createGermanyDraft(today),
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

// The machine runs in the iOS app's JavaScriptCore: no React, what-if,
// browser API or other country, and no URL or structuredClone.
test('the Germany machine imports only German and shared pure modules', () => {
  const { files, packages } = reached(
    fileURLToPath(new URL('..', import.meta.url)),
    'lib/germany-machine.ts',
  );
  expect(packages).toEqual([
    '@uk-immigration/engine/germany',
    '@uk-immigration/policy-data/germany',
  ]);
  expect(files).toEqual([
    'i18n/countries/germany-form.ts',
    'i18n/machine.ts',
    'lib/dates.ts',
    'lib/germany-draft.ts',
    'lib/germany-fields.ts',
    'lib/germany-machine.ts',
    'lib/germany-rule-sets.ts',
    'lib/machine.ts',
    'lib/source-link.ts',
    'lib/source-pages.ts',
    'lib/sources.ts',
  ]);
});

test('every function works without browser globals', () => {
  for (const name of ['window', 'URL', 'URLSearchParams', 'structuredClone'])
    vi.stubGlobal(name, undefined);
  try {
    const draft = edit(
      create(settlement),
      set('de-firstEntry', '2022-05-23'),
      set('de-common-passport', 'valid'),
      set('de-common-household-warmRent', 550),
      { type: 'addRow', id: 'de-trips' },
      { type: 'addRow', id: 'de-common-housing-householdAges' },
    );
    expect(draft.common).toEqual({
      passport: 'valid',
      household: { warmRent: 550 },
      housing: { householdAges: [null] },
    });
    expect(machine.scopes('en')).toHaveLength(20);
    expect(machine.steps(draft, 'en', today)).toHaveLength(5);
    expect(questions(draft)).not.toHaveLength(0);
    expect(machine.validateStep(draft, 0, 'en', today)).toEqual({});
    expect(machine.advance(draft, 'en', today).draft.step).toBe(1);
    expect(machine.back({ ...draft, step: 1 }, today).step).toBe(0);
    expect(machine.goTo(draft, 2, today).step).toBe(2);
    expect(machine.resume(draft, today)).toBe(draft);
    expect(machine.activeAnswers(draft)).toMatchObject({
      firstEntry: '2022-05-23',
    });
    const result = machine.run(sampleDraft(), 'en', today);
    expect(result.columns[0].pathways[0].checks[0].sources[0].url).toMatch(
      /^https:\/\//,
    );
    const stored = machine.encodeStoredDraft(draft);
    expect(machine.decodeStoredDraft(stored, today).status).toBe('intact');
    expect(
      machine.decodeStoredDraft(
        { ...stored, draft: { ...stored.draft, trips: 'x' } },
        today,
      ),
    ).toMatchObject({ status: 'partial', dropped: ['de-trips'] });
  } finally {
    vi.unstubAllGlobals();
  }
});

test('a new draft takes the given day, and a scope locks its routes in questionnaire order', () => {
  expect(createGermanyDraft(today)).toEqual({
    version: 1,
    answerFormat: 'explicit',
    step: 0,
    completed: false,
    simulationDate: today,
    routes: [],
    common: {},
    settlement: {},
    mobility: {},
    citizenship: {},
    fees: {},
  });
  expect(create(['DE-R06', 'DE-R01'])).toMatchObject({
    routes: ['R01', 'R06'],
    scope: ['DE-R06', 'DE-R01'],
  });
  for (const scope of [[], ['DE-R99'], ['R01'], ['DE-R01', 'DE-R01']])
    expect(() => create(scope as never), String(scope)).toThrow();
  // Every pathway can scope a draft, with its name.
  expect(machine.scopes('zh-CN').map(({ id }) => id)).toEqual(
    DE_FULL_ROUTES.map((route) => `DE-${route}`),
  );
  expect(machine.scopes('en')[7]).toEqual({
    id: 'DE-R06',
    label: t('de.route.R06', 'en'),
  });
});

test('the settlement template asks only its routes, and its result gives only its pathways', () => {
  const draft = create(settlement);
  expect(draft).toMatchObject({
    simulationDate: today,
    routes: ['R01', 'R02', 'R03', 'R06'],
    scope: settlement,
  });
  expect(stepsOf(draft)).toEqual([
    [0, ['scenario']],
    [1, ['history']],
    [
      2,
      [
        'commonIdentity',
        'commonLivelihood',
        'commonPensionWork',
        'commonLanguageHousing',
      ],
    ],
    // R01 has no questions of its own.
    [3, ['R02', 'R03', 'R06']],
    [5, ['fees']],
  ]);
  // No route question, so the routes cannot change.
  expect(questions(draft, 0).flatMap((section) => section.questions)).toEqual([
    expect.objectContaining({ id: 'de-simulationDate' }),
    expect.objectContaining({ id: 'de-firstEntry', required: true }),
    expect.objectContaining({ id: 'de-birthDate' }),
  ]);
  expect(edit(draft, set('de-routes', ['R07']))).toBe(draft);
  // Citizenship and other routes ask nothing, even on a hidden step.
  const citizenship = { ...draft, step: 4 };
  expect(machine.getQuestions(citizenship, 4, 'en', today)).toEqual([]);
  expect(
    machine.validateStep(
      {
        ...citizenship,
        citizenship: { knowledge: { kind: 'lid', correct: 40 } },
      },
      4,
      'en',
      today,
    ),
  ).toEqual({});
  expect(edit(citizenship, set('de-nat-lawfulHabitualResidence', 'yes'))).toBe(
    citizenship,
  );
  expect(find(questions(draft, 3), 'de-route-R05-germanC1')).toBeUndefined();
  expect(
    pathways({ ...sampleDraft(), routes: draft.routes, scope: settlement }).map(
      ({ id }) => id,
    ),
  ).toEqual(['DE-R01', 'DE-R02', 'DE-R03', 'DE-R06']);
});

test('the naturalisation template asks only for ordinary naturalisation', () => {
  const draft = create(naturalisation);
  expect(stepsOf(draft)).toEqual([
    [0, ['scenario']],
    [1, ['history']],
    [4, ['natIdentity', 'natLivelihood', 'natLanguageConduct']],
    [5, ['fees']],
  ]);
  expect(machine.getQuestions(draft, 2, 'en', today)).toEqual([]);
  expect(machine.getQuestions(draft, 3, 'en', today)).toEqual([]);
  expect(find(questions(draft, 4), 'de-nat-R08-marriedOn')).toBeUndefined();
  expect(find(questions(draft, 4), 'de-nat-criminalRecord')).toBeDefined();
  expect(
    pathways({ ...sampleDraft(), routes: draft.routes, scope: naturalisation }),
  ).toEqual([expect.objectContaining({ id: 'DE-R07' })]);
  // A single route trims the steps the same way.
  const freeMovement = create(['DE-R18']);
  expect(stepsOf(freeMovement)).toEqual([
    [0, ['scenario']],
    [3, ['R18']],
    [5, ['fees']],
  ]);
  expect(find(questions(freeMovement, 0), 'de-firstEntry')).toMatchObject({
    required: false,
  });
});

test('each template runs end to end: answered, advanced through its steps and assessed for its pathways only', () => {
  for (const scope of [settlement, naturalisation]) {
    let draft = edit(
      create(scope),
      set('de-simulationDate', '2026-11-23'),
      set('de-firstEntry', '2022-05-23'),
      { type: 'addRow', id: 'de-permits' },
      set('de-permits-0-from', '2022-05-23'),
      { type: 'confirmNone', id: 'de-trips', none: true },
    );
    const visited: number[] = [];
    for (let done = false; !done;) {
      visited.push(draft.step);
      const next = machine.advance(draft, 'en', today);
      expect(next.errors, String(scope)).toEqual({});
      ({ draft, done } = next);
    }
    expect(visited).toEqual(
      machine.steps(draft, 'en', today).map(({ step }) => step),
    );
    expect(draft.completed).toBe(true);
    const [column] = machine.run(draft, 'en', today).columns;
    expect(column.pathways.map(({ id }) => id)).toEqual(scope);
    for (const { dates } of column.pathways)
      for (const { type } of dates)
        expect(['requirementsMet', 'timeOnly']).toContain(type);
  }
});

test('steps give titles, sections and hints, and move forward, back and to a step', () => {
  const draft: GermanyDraft = { ...create(), routes: ['R03', 'R07'] };
  const steps = machine.steps(draft, 'zh-CN', today);
  expect(steps.map(({ step, title }) => [step, title])).toEqual(
    [0, 1, 2, 3, 4, 5].map((step) => [
      step,
      t(`de.form.step${step}` as 'de.form.step0'),
    ]),
  );
  expect(steps.every(({ hint }) => hint === t('de.form.optional'))).toBe(true);
  expect(steps[0].sections).toEqual([{ id: 'scenario', collapsible: false }]);
  expect(steps[1].sections).toEqual([
    { id: 'history', hint: t('de.form.historyHint'), collapsible: false },
  ]);
  expect(steps[2].sections[0]).toEqual({
    id: 'commonIdentity',
    title: t('de.form.commonIdentity'),
    collapsible: true,
  });
  expect(steps[3].sections).toEqual([
    { id: 'R03', title: t('de.route.R03'), collapsible: false },
  ]);
  expect(steps[4].sections[0]).toEqual({
    id: 'natIdentity',
    title: t('de.form.natIdentity'),
    collapsible: true,
  });
  expect(steps[5].sections).toEqual([
    { id: 'fees', hint: t('de.form.feesHint'), collapsible: false },
  ]);
  // R05 and R05-fast share a section; R08, R16 and R17 have their own.
  expect(
    stepsOf({ ...draft, routes: ['R17', 'R05-fast', 'R08', 'R05', 'R16'] })
      .filter(([step]) => step === 3 || step === 4)
      .map(([, sections]) => sections),
  ).toEqual([
    ['R05'],
    ['natIdentity', 'natLivelihood', 'natLanguageConduct', 'R08', 'R16', 'R17'],
  ]);

  const blank = { ...draft, routes: [], simulationDate: '' };
  expect(machine.advance(blank, 'zh-CN', today)).toEqual({
    draft: blank,
    errors: {
      'de-simulationDate': t('de.form.required'),
      'de-routes': t('de.form.routeError'),
    },
    done: false,
  });
  const entered = { ...draft, firstEntry: '2022-05-23' };
  const second = machine.advance(entered, 'en', today);
  expect(second).toEqual({
    draft: { ...entered, step: 1 },
    errors: {},
    done: false,
  });
  expect(machine.back(second.draft, today).step).toBe(0);
  expect(machine.back(entered, today)).toBe(entered);
  expect(machine.goTo(entered, 4, today).step).toBe(4);
  // Not a step this draft shows.
  const r07: GermanyDraft = { ...entered, routes: ['R07'] };
  expect(machine.goTo(r07, 3, today)).toBe(r07);

  // The last step checks every earlier step again.
  const last = {
    ...entered,
    step: 5,
    trips: [{ departed: '2024-02-10', returned: '2024-01-10' }],
  };
  expect(machine.advance(last, 'en', today)).toEqual({
    draft: { ...last, step: 1 },
    errors: { 'de-trips-0-returned': t('de.error.order', 'en') },
    done: false,
  });
  const valid = { ...last, trips: [] };
  expect(machine.advance(valid, 'en', today)).toEqual({
    draft: { ...valid, completed: true },
    errors: {},
    done: true,
  });
  // A finished draft, or one on a step it no longer shows, reopens at the
  // first step.
  expect(machine.resume({ ...valid, completed: true }, today).step).toBe(0);
  expect(machine.resume({ ...r07, step: 3 }, today).step).toBe(0);
  expect(machine.resume(second.draft, today)).toBe(second.draft);
});

test('questions use the standard types with their labels, values and states', () => {
  const draft: GermanyDraft = {
    ...create(),
    routes: ['R01', 'R03', 'R07', 'R08'],
    firstEntry: '2022-05-23',
    permits: [{ kind: 'job-seeking', from: '2025-01-01' }],
    trips: [],
    marriedOn: '2020-01-01',
    common: {
      household: { members: ['single'] },
      insurance: [],
      housing: { householdAges: [5, null] as never },
    },
    mobility: {
      titles: [
        {
          kind: 'skilled',
          validTo: null,
          trips: [{ departed: '2024-01-01', approvedReturnBy: null }],
        },
      ],
      blueCard: {
        openEndedContract: true,
        employment: [{ firstMonth: '2025-02', jobId: 'Job A' } as never],
      },
    },
    citizenship: { criminalRecord: { kind: 'fines', dayRates: [] } },
  };
  const start = questions(draft, 0, 'en');
  expect(find(start, 'de-simulationDate')).toMatchObject({
    type: 'date',
    label: t('de.field.simulationDate', 'en'),
    hint: t('de.form.simulationDateHint', 'en'),
    required: true,
    value: today,
    max: '9999-12-31',
    state: 'answered',
  });
  expect(find(start, 'de-firstEntry')).toMatchObject({
    required: true,
    hint: t('de.form.firstEntryHint', 'en'),
  });
  const routes = find(start, 'de-routes');
  // The page marks no route question as required; it still needs a route.
  expect(routes).toMatchObject({
    type: 'multiChoice',
    label: t('de.form.scope', 'en'),
    required: false,
    value: ['R01', 'R03', 'R07', 'R08'],
    state: 'answered',
  });
  expect(routes?.type === 'multiChoice' && routes.options[0]).toEqual({
    value: 'R01',
    label: t('de.route.R01', 'en'),
    group: t('de.form.group.settlement', 'en'),
  });
  expect(
    routes?.type === 'multiChoice' && routes.options.map(({ value }) => value),
  ).toEqual([
    ...GERMANY_ROUTE_GROUPS.settlement,
    ...GERMANY_ROUTE_GROUPS.citizenship,
    ...GERMANY_ROUTE_GROUPS.mobility,
  ]);

  const history = questions(draft, 1, 'en');
  expect(find(history, 'de-permits')).toMatchObject({
    type: 'list',
    label: t('de.field.permits', 'en'),
    hint: t('de.form.permitsHint', 'en'),
    canConfirmNone: true,
    state: 'answered',
    rows: [
      {
        id: 'de-permits-0',
        type: 'group',
        label: `${t('de.field.permits', 'en')} 1`,
        state: 'answered',
      },
    ],
  });
  expect(find(history, 'de-permits-0-kind')).toMatchObject({
    type: 'choice',
    required: true,
    value: 'job-seeking',
  });
  // A job-seeking permit needs its end date.
  expect(find(history, 'de-permits-0-to')).toMatchObject({
    type: 'date',
    required: true,
    state: 'unanswered',
  });
  expect(find(history, 'de-permits-0-renewing')).toMatchObject({
    type: 'boolean',
    options: [
      { value: 'yes', label: t('de.form.yes', 'en') },
      { value: 'no', label: t('de.form.no', 'en') },
    ],
    state: 'unanswered',
  });
  expect(find(history, 'de-trips')).toMatchObject({ rows: [], state: 'none' });
  // No documents would make every permit-based route unmet.
  expect(find(history, 'de-titles')).toMatchObject({
    canConfirmNone: false,
    state: 'answered',
  });
  // "Valid on the simulation date" is an answer in place of a date.
  expect(find(history, 'de-titles-0-validTo')).toMatchObject({
    type: 'date',
    alternatives: [
      {
        value: 'validAtSimulation',
        label: t('de.form.validAtSimulation', 'en'),
      },
    ],
    value: 'validAtSimulation',
    state: 'answered',
  });
  expect(find(history, 'de-titles-0-trips-0-approvedReturnBy')).toMatchObject({
    alternatives: [{ value: 'ordinaryReturnLimit' }],
    value: 'ordinaryReturnLimit',
  });

  const common = questions(draft, 2, 'en');
  expect(find(common, 'de-common-contributionMonths')).toMatchObject({
    type: 'number',
    integer: true,
    min: 0,
    state: 'unanswered',
  });
  // Rows of choices always hold one; no rows is no answer.
  expect(find(common, 'de-common-household-members')).toMatchObject({
    type: 'list',
    canConfirmNone: false,
    state: 'answered',
    rows: [
      {
        id: 'de-common-household-members-0',
        type: 'choice',
        label: `${t('de.field.members', 'en')} 1`,
        value: 'single',
      },
    ],
  });
  expect(find(common, 'de-common-insurance')).toMatchObject({
    rows: [],
    state: 'unanswered',
  });
  // A new number row is empty until a number is entered.
  expect(find(common, 'de-common-housing-householdAges')).toMatchObject({
    type: 'list',
    canConfirmNone: true,
    rows: [
      { type: 'number', integer: true, value: 5, state: 'answered' },
      { type: 'number', state: 'unanswered' },
    ],
  });
  expect(find(common, 'de-common-household')).toMatchObject({
    type: 'group',
    state: 'answered',
  });
  expect(find(common, 'de-common-household')?.hint).toBeUndefined();

  const route = questions(draft, 3, 'en');
  expect(
    find(route, 'de-route-R03-blueCard-employment-0-firstMonth'),
  ).toMatchObject({ type: 'month', required: true, value: '2025-02' });
  expect(find(route, 'de-route-R03-blueCard-employment-0-jobId')).toMatchObject(
    { type: 'text', value: 'Job A' },
  );
  // Shown only for a fixed-term contract.
  expect(find(route, 'de-route-R03-blueCard-contractMonths')).toBeUndefined();

  const nat = questions(draft, 4, 'en');
  // A group with a required question explains when it applies.
  expect(find(nat, 'de-nat-criminalRecord')).toMatchObject({
    type: 'group',
    hint: t('de.form.optionalGroup', 'en'),
  });
  expect(find(nat, 'de-nat-criminalRecord-dayRates')).toMatchObject({
    type: 'list',
    required: true,
    state: 'none',
    rows: [],
  });
  expect(find(nat, 'de-nat-criminalRecord-prisonDays')).toBeUndefined();
  expect(find(nat, 'de-nat-R08-marriedOn')).toMatchObject({
    value: '2020-01-01',
  });
  // A permit that has no fixed end does not ask for one.
  expect(
    find(
      questions(
        { ...draft, permits: [{ kind: 'skilled', from: '2025-01-01' }] },
        1,
      ),
      'de-permits-0-to',
    ),
  ).toMatchObject({ required: false });
});

// A container is answered only when a question it shows is.
test('a group or row holding only hidden answers is unanswered', () => {
  const draft: GermanyDraft = {
    ...create(),
    routes: ['R07'],
    citizenship: {
      criminalRecord: { prisonDays: 30 } as never,
      naturalisationBar: { kind: 'none' },
    },
  };
  const nat = questions(draft, 4);
  expect(find(nat, 'de-nat-criminalRecord')?.state).toBe('unanswered');
  expect(find(nat, 'de-nat-naturalisationBar')?.state).toBe('answered');
});

test('edits write each answer back to the record it lives in', () => {
  const draft: GermanyDraft = {
    ...create(),
    completed: true,
    routes: ['R02', 'R03', 'R05', 'R08', 'R16', 'R18'],
  };
  const cases: [EditAction, (next: GermanyDraft) => unknown, unknown][] = [
    [
      set('de-firstEntry', '2022-05-23'),
      (next) => next.firstEntry,
      '2022-05-23',
    ],
    [
      set('de-common-contributionMonths', '60'),
      (next) => next.contributionMonths,
      60,
    ],
    [
      set('de-common-passport', 'valid'),
      (next) => next.common?.passport,
      'valid',
    ],
    [
      set('de-route-R02-trainedInGermany', 'yes'),
      (next) => next.trainedInGermany,
      true,
    ],
    [
      set('de-route-R02-skilledQualification', 'no'),
      (next) => next.settlement?.skilledQualification,
      false,
    ],
    [
      set('de-route-R03-blueCardEmploymentMonths', 27),
      (next) => next.blueCardEmploymentMonths,
      27,
    ],
    [set('de-route-R03-germanB1', 'yes'), (next) => next.germanB1, true],
    [
      set('de-route-R03-blueCard-fastTrack', 'yes'),
      (next) => next.mobility?.blueCard,
      { fastTrack: true },
    ],
    [set('de-route-R05-germanC1', 'no'), (next) => next.germanC1, false],
    [
      set('de-route-R05-protectionTitle', 'section25-refugee'),
      (next) => next.settlement?.protectionTitle,
      'section25-refugee',
    ],
    [
      set('de-route-R18-freedom-withinPersonalScope', 'yes'),
      (next) => next.mobility?.freedom,
      { withinPersonalScope: true },
    ],
    [
      set('de-nat-R08-marriedOn', '2020-01-01'),
      (next) => next.marriedOn,
      '2020-01-01',
    ],
    [
      set('de-nat-R08-spouse-status', 'continuing'),
      (next) => next.citizenship?.spouse,
      { status: 'continuing' },
    ],
    [
      set('de-nat-R16-family-relation', 'child'),
      (next) => next.citizenship?.family,
      { relation: 'child' },
    ],
    [
      set('de-nat-foreignNationalOrStateless', 'yes'),
      (next) => next.citizenship?.foreignNationalOrStateless,
      true,
    ],
    [set('de-fees-paid', '120.5'), (next) => next.fees?.paid, 120.5],
    [
      { type: 'addRow', id: 'de-titles' },
      (next) => next.mobility?.titles,
      [{}],
    ],
  ];
  for (const [action, read, expected] of cases) {
    const next = edit(draft, action);
    expect(read(next), action.id).toEqual(expected);
    expect(next.completed, action.id).toBe(false);
  }
  // Clearing a root answer leaves it undefined, so a patch clears it too;
  // the simulation date is cleared to '' and loses surrounding spaces.
  const entered = edit(draft, set('de-firstEntry', '2022-05-23'));
  const cleared = edit(entered, set('de-firstEntry', ''));
  expect('firstEntry' in cleared && cleared.firstEntry).toBeUndefined();
  expect({ ...entered, ...cleared }.firstEntry).toBeUndefined();
  expect(edit(draft, set('de-simulationDate', null)).simulationDate).toBe('');
  expect(
    edit(draft, set('de-simulationDate', ' 2026-01-02 ')).simulationDate,
  ).toBe('2026-01-02');
  // Clearing the last answer of a record leaves it empty; of a group,
  // removes the group.
  expect(
    edit(
      draft,
      set('de-common-passport', 'valid'),
      set('de-common-passport', null),
    ).common,
  ).toEqual({});
  expect(
    edit(
      draft,
      set('de-route-R03-blueCard-fastTrack', 'yes'),
      set('de-route-R03-blueCard-fastTrack', null),
    ).mobility,
  ).toEqual({});
});

test('an edit inside a group or row removes the answers it no longer shows', () => {
  const draft: GermanyDraft = {
    ...create(),
    routes: ['R01', 'R07'],
    permits: [
      {
        kind: 'job-seeking',
        from: '2025-01-01',
        to: '2025-12-31',
        renewing: true,
      },
    ],
    citizenship: {
      incomeException: 'worker',
      fullTime: { workingFullTimeNow: true, monthsInWindow: 22 },
      criminalRecord: {
        kind: 'fines',
        dayRates: [10],
        judgmentFoundHateMotive: false,
      },
    },
  };
  // A permit without a fixed end has no end date or renewal.
  expect(edit(draft, set('de-permits-0-kind', 'settlement')).permits).toEqual([
    { kind: 'settlement', from: '2025-01-01' },
  ]);
  expect(
    edit(draft, set('de-nat-criminalRecord-kind', 'custody')).citizenship
      ?.criminalRecord,
  ).toEqual({ kind: 'custody', judgmentFoundHateMotive: false });
  // A hidden answer at the top of a section stays, but is not assessed.
  const none = edit(draft, set('de-nat-incomeException', 'none'));
  expect(none.citizenship?.fullTime).toEqual(draft.citizenship?.fullTime);
  expect(machine.activeAnswers(none)).not.toHaveProperty(
    'citizenship.fullTime',
  );
});

test('rows are added, removed and confirmed absent', () => {
  const draft: GermanyDraft = { ...create(), routes: ['R01', 'R07'] };
  // A new permit is a skilled worker permit; other records start empty.
  const permits = edit(draft, { type: 'addRow', id: 'de-permits' });
  expect(permits.permits).toEqual([{ kind: 'skilled' }]);
  // The end of an asylum row is the grant, not the date on the certificate.
  const claim = edit(permits, set('de-permits-0-kind', 'asylum'));
  for (const locale of ['zh-CN', 'en'] as const) {
    const end = (row: GermanyDraft) =>
      find(questions(row, 1, locale), 'de-permits-0-to')!;
    expect(end(claim).hint).toBe(t('de.form.asylumEndHint', locale));
    expect(end(permits).hint).toBeUndefined();
  }
  const trips = edit(
    draft,
    { type: 'addRow', id: 'de-trips' },
    set('de-trips-0-departed', '2024-01-01'),
    { type: 'addRow', id: 'de-trips' },
  );
  expect(trips.trips).toEqual([{ departed: '2024-01-01' }, {}]);
  expect(edit(trips, { type: 'removeRow', id: 'de-trips-0' }).trips).toEqual([
    {},
  ]);
  // Removing the last row leaves the list unanswered.
  expect(
    edit(
      trips,
      { type: 'removeRow', id: 'de-trips-0' },
      {
        type: 'removeRow',
        id: 'de-trips-0',
      },
    ).trips,
  ).toBeUndefined();
  // "No records" applies to a list without rows, and can be undone.
  expect(edit(trips, { type: 'confirmNone', id: 'de-trips', none: true })).toBe(
    trips,
  );
  const none = edit(draft, { type: 'confirmNone', id: 'de-trips', none: true });
  expect(none.trips).toEqual([]);
  expect(
    edit(none, { type: 'confirmNone', id: 'de-trips', none: false }).trips,
  ).toBeUndefined();
  // The documents cannot be confirmed absent, but an empty list from an
  // earlier version can be reset.
  expect(
    edit(draft, { type: 'confirmNone', id: 'de-titles', none: true }),
  ).toBe(draft);
  expect(
    edit(
      { ...draft, mobility: { titles: [] } },
      { type: 'confirmNone', id: 'de-titles', none: false },
    ).mobility,
  ).toEqual({});
  // A row of choices starts on the first option and cannot be blank.
  const settled: GermanyDraft = { ...draft, routes: ['R01'] };
  const members = edit(settled, {
    type: 'addRow',
    id: 'de-common-household-members',
  });
  expect(members.common?.household?.members).toEqual(['single']);
  expect(
    edit(members, set('de-common-household-members-0', 'partner')).common
      ?.household?.members,
  ).toEqual(['partner']);
  for (const value of [null, '', 'made-up'])
    expect(edit(members, set('de-common-household-members-0', value))).toBe(
      members,
    );
  expect(
    edit(members, {
      type: 'confirmNone',
      id: 'de-common-household-members',
      none: true,
    }),
  ).toBe(members);
  // A new number row is empty (null), not NaN, so the draft survives JSON.
  const ages = edit(settled, {
    type: 'addRow',
    id: 'de-common-housing-householdAges',
  });
  expect(ages.common?.housing?.householdAges).toEqual([null]);
  const five = edit(ages, set('de-common-housing-householdAges-0', '5'));
  expect(five.common?.housing?.householdAges).toEqual([5]);
  expect(
    edit(five, set('de-common-housing-householdAges-0', '')).common?.housing
      ?.householdAges,
  ).toEqual([null]);
  expect(
    edit(five, { type: 'removeRow', id: 'de-common-housing-householdAges-0' })
      .common,
  ).toEqual({});
});

test('dates, months and text take their own values; unknown, hidden or invalid edits change nothing', () => {
  const draft: GermanyDraft = {
    ...create(),
    routes: ['R01', 'R03'],
    mobility: {
      titles: [{ kind: 'skilled' }],
      blueCard: { openEndedContract: true, employment: [{}] as never },
    },
  };
  const validTo = 'de-titles-0-validTo';
  expect(
    edit(draft, set(validTo, 'validAtSimulation')).mobility?.titles,
  ).toEqual([{ kind: 'skilled', validTo: null }]);
  expect(
    edit(draft, set(validTo, 'validAtSimulation'), set(validTo, ' 2028-01-01 '))
      .mobility?.titles,
  ).toEqual([{ kind: 'skilled', validTo: '2028-01-01' }]);
  expect(
    edit(draft, set(validTo, 'validAtSimulation'), set(validTo, null)).mobility
      ?.titles,
  ).toEqual([{ kind: 'skilled' }]);
  const employment = 'de-route-R03-blueCard-employment-0';
  expect(
    edit(draft, set(`${employment}-firstMonth`, ' 2025-02 ')).mobility
      ?.blueCard,
  ).toEqual({
    openEndedContract: true,
    employment: [{ firstMonth: '2025-02' }],
  });
  // Text is kept as typed, so a space before the next word survives.
  expect(
    edit(draft, set(`${employment}-jobId`, 'Job ')).mobility?.blueCard,
  ).toEqual({ openEndedContract: true, employment: [{ jobId: 'Job ' }] });
  expect(
    edit(
      draft,
      set(`${employment}-jobId`, 'Job '),
      set(`${employment}-jobId`, ''),
    ).mobility?.blueCard,
  ).toEqual({ openEndedContract: true, employment: [{}] });
  // Routes keep the order they were chosen in; null clears them.
  const unscoped: GermanyDraft = { ...create(), routes: ['R01'] };
  expect(edit(unscoped, set('de-routes', ['R07', 'R01'])).routes).toEqual([
    'R07',
    'R01',
  ]);
  expect(edit(unscoped, set('de-routes', null)).routes).toEqual([]);
  for (const action of [
    set('de-made-up', 'x'),
    set('de-routes', ['R99']),
    set('de-routes', ['R01', 'R01']),
    // Hidden: R07 is not chosen, and a fixed-term contract is not asked.
    set('de-nat-lawfulHabitualResidence', 'yes'),
    set('de-route-R03-blueCard-contractMonths', 12),
    set('de-common-passport', 'lost'),
    set('de-common-contributionMonths', 'sixty'),
    set('de-common-identityEstablished', 'maybe'),
    set('de-firstEntry', 20220523),
    set(validTo, ['2028-01-01']),
    { type: 'removeRow', id: 'de-trips-0' },
    { type: 'switchGroup', id: 'de-common-household', option: 'no' },
  ] as EditAction[])
    expect(edit(draft, action), action.id).toBe(draft);
});

test('validation messages follow the locale and the web keeps the keys', () => {
  const draft: GermanyDraft = { ...create(), simulationDate: '2026-02-30' };
  expect(machine.validateStep(draft, 0, 'zh-CN', today)).toEqual({
    'de-simulationDate': t('de.error.date'),
    'de-routes': t('de.form.routeError'),
  });
  expect(machine.validateStep(draft, 0, 'en', today)).toEqual({
    'de-simulationDate': t('de.error.date', 'en'),
    'de-routes': t('de.form.routeError', 'en'),
  });
  expect(find(questions(draft, 0, 'zh-CN'), 'de-routes')?.error).toBe(
    t('de.form.routeError'),
  );
  expect(germanyModule.validateStep(draft)).toEqual({
    'de-simulationDate': 'de.error.date',
    'de-routes': 'de.form.routeError',
  });
  expect(germanyStepErrors(draft, 0)).toEqual(
    germanyModule.validateStep(draft),
  );
});

test('active answers drop the step, completion, scope and hidden answers, with sorted keys', () => {
  const draft = sampleDraft();
  const active = machine.activeAnswers(draft) as Record<string, unknown>;
  for (const key of ['version', 'answerFormat', 'step', 'completed', 'scope'])
    expect(active).not.toHaveProperty(key);
  expect(Object.keys(active)).toEqual([...Object.keys(active)].sort());
  expect(active).toMatchObject({
    simulationDate: '2026-11-23',
    routes: ['R01', 'R02', 'R07'],
    trips: [],
  });
  // Only paging leaves it unchanged; a hidden answer is not part of it.
  const paged = { ...draft, step: 0, completed: false, germanB1: true };
  expect(JSON.stringify(machine.activeAnswers(paged))).toBe(
    JSON.stringify(active),
  );
  // Filled then cleared reads as never filled: a group, a row and a number
  // list.
  const base: GermanyDraft = {
    ...create(settlement),
    firstEntry: '2022-05-23',
  };
  const never = edit(base, { type: 'addRow', id: 'de-trips' });
  const cleared = edit(
    base,
    set('de-common-household-warmRent', 550),
    set('de-common-household-warmRent', null),
    { type: 'addRow', id: 'de-trips' },
    set('de-trips-0-departed', '2024-01-01'),
    set('de-trips-0-departed', null),
    { type: 'addRow', id: 'de-common-housing-householdAges' },
    set('de-common-housing-householdAges-0', 5),
    set('de-common-housing-householdAges-0', null),
  );
  expect(cleared.common?.housing?.householdAges).toEqual([null]);
  expect(JSON.stringify(machine.activeAnswers(cleared))).toBe(
    JSON.stringify(machine.activeAnswers(never)),
  );
  // Share links keep the web's own projection, unchanged.
  expect(germanyModule.activeAnswers!(draft)).toMatchObject({
    version: 1,
    step: 5,
    completed: true,
  });
});

// An empty group is unanswered, before storing and after restoring: a group
// holding only an empty number row is stored without it and read back empty
// or not at all, also when the draft is read leniently (here a finished
// draft without its first entry date, reopened).
test('active answers are the same after the draft is stored and restored', () => {
  const ages = edit(create(settlement), {
    type: 'addRow',
    id: 'de-common-housing-householdAges',
  });
  const absences = edit(create(['DE-R18']), {
    type: 'addRow',
    id: 'de-route-R18-freedom-annualOrdinaryAbsenceMonths',
  });
  for (const [draft, status] of [
    [ages, 'intact'],
    [{ ...ages, completed: true }, 'partial'],
    [absences, 'intact'],
  ] as const) {
    const restored = machine.decodeStoredDraft(
      JSON.parse(JSON.stringify(machine.encodeStoredDraft(draft))),
      today,
    );
    expect(restored).toMatchObject({ status, dropped: [] });
    expect(JSON.stringify(machine.activeAnswers(restored.draft!))).toBe(
      JSON.stringify(machine.activeAnswers(draft)),
    );
  }
});

test('the result gives the rule set, typed dates and structured checks', () => {
  const result = machine.run(sampleDraft(), 'zh-CN', today);
  expect(result.policyAsOf).toBe(
    germanyModule.run(sampleDraft(), 'zh-CN').policyAsOf,
  );
  expect(result.resultNotes).toEqual([]);
  expect(result.shortCircuit).toBeUndefined();
  expect(result.columns[0]).toMatchObject({
    id: 'de.current-law-2026-11',
    title: t('de.policy.title'),
    ruleSet: {
      id: 'de.current-law-2026-11',
      kind: 'LAW',
      status: 'CURRENT_LAW',
    },
  });
  const [r01, r02, r07] = result.columns[0].pathways;
  // Every assessed requirement met on a date, which is not a filing date.
  expect(r01).toMatchObject({
    id: 'DE-R01',
    status: 'FUTURE',
    dates: [
      {
        type: 'requirementsMet',
        date: '2027-05-23',
        label: t('de.result.earliest'),
        writeBack: true,
        blockedBy: [],
      },
    ],
  });
  expect(r02).toMatchObject({
    id: 'DE-R02',
    status: 'MET',
    dates: [{ type: 'requirementsMet', date: '2026-11-23', writeBack: true }],
  });
  // Five years of residence from the first entry on 2022-05-23 (StAG § 10
  // Abs. 1 Satz 1); the other requirements are still open.
  expect(r07).toMatchObject({
    id: 'DE-R07',
    status: 'NOT_MET',
    timeStatus: 'FUTURE',
    dates: [
      {
        type: 'timeOnly',
        date: '2027-05-23',
        label: t('country.timeDate'),
        writeBack: true,
        blockedBy: [],
      },
    ],
  });
  const kinds = Object.fromEntries(
    [...r01.checks, ...r07.checks].map(({ id, kind }) => [id, kind]),
  );
  expect(kinds).toMatchObject({
    'DE-C13': 'time',
    'DE-C01': 'requirement',
    'DE-C06-authority': 'information',
    'DE-C65': 'budget',
    'DE-C54': 'afterApproval',
    'DE-C55': 'time',
  });
  const identity = r01.checks.find(({ id }) => id === 'DE-C01')!;
  expect(identity.sources[0]).toEqual(
    sourceView({
      srcId: 'SRC-100',
      locator: '§§ 3, 5 Abs. 1 Nr. 1a, 4, 80, 81',
    }),
  );
  expect(identity.sources[0]).toMatchObject({
    url: expect.stringMatching(/^https:\/\//),
    kind: 'official',
  });
  // The machine presents what the web shows.
  const web = germanyModule.run(sampleDraft(), 'zh-CN').columns[0].pathways;
  const shown = (items: typeof web) =>
    items.map(({ id, status, checks }) => [
      id,
      status,
      checks.map(({ id, status, kind, explanation }) => [
        id,
        status,
        kind,
        explanation,
      ]),
    ]);
  expect(shown(result.columns[0].pathways as never)).toEqual(shown(web));
});

// Entered on 2023-01-02 with a skilled worker permit and no trips; the
// other requirements are left open.
const timeline = (patch: Partial<GermanyDraft> = {}): GermanyDraft => ({
  ...create(),
  simulationDate: '2026-11-23',
  firstEntry: '2023-01-02',
  permits: [{ kind: 'skilled', from: '2023-01-02' }],
  trips: [],
  contributionMonths: 46,
  ...patch,
});
const dateOf = (draft: GermanyDraft, id: string) =>
  pathways(draft).find((pathway) => pathway.id === id)!.dates;

test('both templates give a residence-only date, written back without a structural barrier', () => {
  const settled = timeline({
    routes: ['R01', 'R02', 'R03', 'R06'],
    scope: settlement,
  });
  // Five years for R06 (AufenthG § 9a Abs. 2 Nr. 1); R01 also needs 60
  // months of contributions, 14 more after the simulation date.
  expect(
    pathways(settled).map(({ id, status, timeStatus, dates }) => [
      id,
      status,
      timeStatus,
      dates,
    ]),
  ).toEqual([
    [
      'DE-R01',
      'NOT_MET',
      'FUTURE',
      [
        {
          type: 'timeOnly',
          date: '2028-01-23',
          label: t('country.timeDate', 'en'),
          writeBack: true,
          blockedBy: [],
        },
      ],
    ],
    // The time requirements are already met: no date to write back.
    ['DE-R02', 'UNKNOWN', 'MET', []],
    ['DE-R03', 'NOT_MET', undefined, []],
    [
      'DE-R06',
      'NOT_MET',
      'FUTURE',
      [
        expect.objectContaining({
          type: 'timeOnly',
          date: '2028-01-02',
          writeBack: true,
        }),
      ],
    ],
  ]);
  expect(
    dateOf(timeline({ routes: ['R07'], scope: naturalisation }), 'DE-R07'),
  ).toEqual([
    {
      type: 'timeOnly',
      date: '2028-01-02',
      label: t('country.timeDate', 'en'),
      writeBack: true,
      blockedBy: [],
    },
  ]);
});

test('a statutory bar or a lost status on the residence-only date blocks writing it back', () => {
  // StAG § 11 exclusion, and a security refusal ground (AufenthG § 5).
  expect(
    dateOf(
      timeline({
        routes: ['R07'],
        citizenship: { exclusionReview: 'excluded' },
      }),
      'DE-R07',
    ),
  ).toEqual([
    expect.objectContaining({
      type: 'timeOnly',
      date: '2028-01-02',
      writeBack: false,
      blockedBy: ['DE-C53'],
    }),
  ]);
  expect(
    dateOf(
      timeline({ routes: ['R06'], common: { security: 'refusal-ground' } }),
      'DE-R06',
    ),
  ).toEqual([
    expect.objectContaining({ writeBack: false, blockedBy: ['DE-C06'] }),
  ]);
  // DE-C46 blocks only for an applicant who is not a foreign national or
  // stateless; missing identity evidence is preparation.
  const identity = (citizenship: GermanyDraft['citizenship']) =>
    dateOf(timeline({ routes: ['R07'], citizenship }), 'DE-R07')[0];
  expect(identity({ identityAndNationalityEstablished: false })).toMatchObject({
    writeBack: true,
    blockedBy: [],
  });
  expect(identity({ foreignNationalOrStateless: false })).toMatchObject({
    writeBack: false,
    blockedBy: ['DE-C46'],
  });
});

// AufenthG § 18c Abs. 2 Satz 1: a Blue Card on the decision date. A barrier
// that has gone by the residence-only date does not block it.
test('a barrier that ends before the residence-only date does not block it', () => {
  // A skilled worker since 2022 whose Blue Card takes effect after the
  // simulation date; 27 months of Blue Card employment from then.
  const later = timeline({
    routes: ['R03'],
    firstEntry: '2022-01-03',
    permits: [
      { kind: 'skilled', from: '2022-01-03' },
      { kind: 'blue-card', from: '2027-01-04' },
    ],
    blueCardEmploymentMonths: 0,
  });
  const [r03] = pathways(later);
  // No Blue Card on the simulation date, so the route is not met.
  expect(r03.checks.find(({ id }) => id === 'DE-C19')?.status).toBe('NOT_MET');
  expect(r03.dates).toEqual([
    {
      type: 'timeOnly',
      date: '2029-04-04',
      label: t('country.timeDate', 'en'),
      writeBack: true,
      blockedBy: [],
    },
  ]);
  // With the card held on that day, an exclusion still blocks it.
  expect(
    pathways({ ...later, common: { security: 'refusal-ground' } })[0].dates,
  ).toEqual([
    expect.objectContaining({
      date: '2029-04-04',
      writeBack: false,
      blockedBy: ['DE-C06'],
    }),
  ]);
});

// The documents are reviewed as on the simulation date (AufenthG §§ 51,
// 81 Abs. 4): a permit that takes effect later has no review of its own, so
// on a later date it is to be confirmed rather than lost. A review given for
// it still counts.
test('a later permit without a review of its own does not block a residence-only date', () => {
  const later = (
    patch: Partial<GermanyDraft>,
    titles?: NonNullable<GermanyDraft['mobility']>['titles'],
  ) =>
    pathways(
      timeline({
        permits: [
          { kind: 'skilled', from: '2023-01-02' },
          { kind: 'blue-card', from: '2027-06-01' },
        ],
        blueCardEmploymentMonths: 0,
        mobility: titles ? { titles } : {},
        ...patch,
      }),
    ).flatMap(({ id, dates }) =>
      dates.map(({ date, writeBack, blockedBy }) => [
        id,
        date,
        writeBack,
        blockedBy,
      ]),
    );
  const held = { validTo: null, noOtherLossEvent: true, trips: [] };
  const settled: Partial<GermanyDraft> = {
    routes: ['R01', 'R02', 'R03', 'R06'],
    scope: settlement,
  };
  const written = [
    ['DE-R01', '2028-01-23', true, []],
    ['DE-R03', '2029-09-01', true, []],
    ['DE-R06', '2028-01-02', true, []],
  ];
  expect(later(settled)).toEqual(written);
  expect(later(settled, [{ kind: 'skilled', ...held }])).toEqual(written);
  const naturalised: Partial<GermanyDraft> = {
    routes: ['R07'],
    scope: naturalisation,
  };
  expect(
    later(naturalised, [{ kind: 'skilled', from: '2023-01-02', ...held }]),
  ).toEqual([['DE-R07', '2028-01-02', true, []]]);
  // A review of the later card itself is assessed on the date.
  expect(
    later(naturalised, [
      { kind: 'skilled', from: '2023-01-02', ...held },
      { kind: 'blue-card', from: '2027-06-01', noOtherLossEvent: false },
    ]),
  ).toEqual([['DE-R07', '2028-01-02', false, ['DE-C63-current']]]);
  // So is one without a start that matches no permit held on the
  // simulation date: no placeholder takes the later card from it.
  expect(
    later(naturalised, [
      { kind: 'skilled', from: '2023-01-02', ...held },
      { kind: 'blue-card', noOtherLossEvent: false },
    ]),
  ).toEqual([['DE-R07', '2028-01-02', false, ['DE-C63-current']]]);
  // An empty list of reviews keeps its meaning: no document is held.
  expect(later(naturalised, [])).toEqual([
    ['DE-R07', '2028-01-02', false, ['DE-C63-current']],
  ]);
});

// The date takes the last permit as renewed when its own date passes, so
// that date is no barrier on the day; a permit the law does not renew has
// ended by then (task 273).
test('the end date on the last permit does not block the date projected past it', () => {
  const held = { noOtherLossEvent: true, trips: [] };
  const run = (
    kind: 'skilled' | 'job-seeking',
    titles?: NonNullable<GermanyDraft['mobility']>['titles'],
  ) =>
    pathways(
      timeline({
        routes: ['R07'],
        scope: naturalisation,
        permits: [
          { kind: 'skilled', from: '2023-01-02', to: '2027-05-31' },
          // Still valid, so no renewal has been applied for yet.
          { kind, from: '2027-06-01', to: '2027-10-31', renewing: false },
        ],
        mobility: titles ? { titles } : {},
      }),
    ).flatMap(({ dates }) =>
      dates.map(({ date, writeBack, blockedBy }) => [
        date,
        writeBack,
        blockedBy,
      ]),
    );
  const first = { kind: 'skilled', from: '2023-01-02', ...held } as const;
  for (const titles of [
    undefined,
    [first],
    [
      first,
      {
        kind: 'skilled',
        from: '2027-06-01',
        validTo: '2027-10-31',
        continuingUnder81: false,
        ...held,
      } as const,
    ],
  ])
    expect(run('skilled', titles)).toEqual([['2028-01-02', true, []]]);
  expect(run('job-seeking', [first])).toEqual([]);
});

// A FUTURE pathway's other conditions are assessed on the simulation date,
// so its date is checked on the day itself too: there the German child is
// of age (AufenthG § 28 Abs. 1–3).
test('a date every requirement is met on is checked for barriers on that day', () => {
  const parent: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R04'],
    scope: ['DE-R04'],
    firstEntry: '2024-06-01',
    permits: [{ kind: 'german-family', from: '2024-06-01' }],
    settlement: {
      germanFamilyBasis: 'parent',
      germanChildBirthDate: '2009-03-01',
      germanFamilyLifeInGermany: true,
      familyChildUnmarried: true,
      parentCareRecognised: true,
    },
    mobility: {
      titles: [
        {
          kind: 'german-family',
          validTo: null,
          noOtherLossEvent: true,
          trips: [],
        },
      ],
    },
  };
  const [r04] = pathways(parent);
  expect(r04.status).toBe('FUTURE');
  expect(r04.dates).toEqual([
    {
      type: 'requirementsMet',
      date: '2027-06-01',
      label: t('de.result.earliest', 'en'),
      writeBack: false,
      blockedBy: ['DE-C22'],
    },
  ]);
  // Still a minor on that day.
  expect(
    pathways({
      ...parent,
      settlement: { ...parent.settlement, germanChildBirthDate: '2012-03-01' },
    })[0].dates,
  ).toEqual([
    expect.objectContaining({
      type: 'requirementsMet',
      date: '2027-06-01',
      writeBack: true,
      blockedBy: [],
    }),
  ]);
});

// An unfinished draft is assessed without the answers its steps would
// reject, which can hide a structural barrier: none of its dates is written
// back, and its barriers are still listed.
test('a draft with an answer its steps would reject writes no date back', () => {
  // The card held on the date is the one with a loss event.
  const lost = timeline({
    routes: ['R07'],
    scope: naturalisation,
    permits: [
      { kind: 'skilled', from: '2023-01-02' },
      { kind: 'blue-card', from: '2027-06-01' },
    ],
    mobility: {
      titles: [
        {
          kind: 'blue-card',
          from: '2027-06-01',
          validTo: null,
          noOtherLossEvent: false,
          trips: [],
        },
      ],
    },
  });
  const blocked = {
    type: 'timeOnly',
    date: '2028-01-02',
    label: t('country.timeDate', 'en'),
    writeBack: false,
    blockedBy: ['DE-C63-current'],
  };
  expect(dateOf(lost, 'DE-R07')).toEqual([blocked]);
  // A document added without its kind leaves out every document.
  const added = edit(lost, { type: 'addRow', id: 'de-titles' });
  expect(machine.validateStep(added, 1, 'en', today)).toHaveProperty(
    'de-titles-1-kind',
  );
  expect(dateOf(added, 'DE-R07')).toEqual([{ ...blocked, blockedBy: [] }]);
  expect(dateOf(edit(lost, set('de-birthDate', 'x')), 'DE-R07')).toEqual([
    blocked,
  ]);
});

// A permit that has ended leaves nothing to hold on the date (AufenthG § 51),
// so there is none before a later permit.
test('a permit already lost gives no date', () => {
  const trip = { departed: '2026-01-10', returned: '2026-02-10' };
  const left = { nonTemporary: true, approvedReturnBy: null };
  const draft = (
    noOtherLossEvent: boolean,
    trips: object[],
    later: GermanyDraft['permits'] = [],
  ) =>
    timeline({
      routes: ['R06', 'R07'],
      permits: [{ kind: 'skilled', from: '2023-01-02' }, ...later!],
      trips: [trip],
      mobility: {
        titles: [
          {
            kind: 'skilled',
            from: '2023-01-02',
            validTo: null,
            noOtherLossEvent,
            trips: trips as [],
          },
        ],
      },
    });
  const days = (of: GermanyDraft) =>
    ['DE-R06', 'DE-R07'].map((id) => dateOf(of, id).map(({ date }) => date));
  const next: GermanyDraft['permits'] = [
    { kind: 'skilled', from: '2027-03-01' },
  ];
  const good = { ...trip, ...left, exception: 'none' as const };
  expect(days(draft(true, []))).toEqual([['2028-01-02'], ['2028-01-02']]);
  for (const lost of [
    [false, []],
    [true, [good]],
  ] as const) {
    expect(days(draft(lost[0], [...lost[1]]))).toEqual([[], []]);
    expect(days(draft(lost[0], [...lost[1]], next))).toEqual([
      ['2032-03-01'],
      ['2032-03-01'],
    ]);
  }
});

// The routes whose questions hold every list, with a row in each so that an
// edit can reach them. Resident since 2010, so the time requirements are met
// and no date is assessed again.
function everyList(): GermanyDraft {
  return {
    ...create(),
    simulationDate: '2026-11-23',
    routes: ['R00', 'R02', 'R03', 'R06', 'R07', 'R08', 'R11', 'R18'],
    firstEntry: '2010-01-01',
    permits: [{ kind: 'skilled', from: '2010-01-01' }],
    trips: [{ departed: '2023-01-01', returned: '2023-02-01' }],
    common: {
      household: { members: ['single'] },
      housing: { householdAges: [5] },
    },
    settlement: {
      euMobility: {
        periods: [{ kind: 'study', from: '2019-01-01', until: '2020-01-01' }],
      },
      childJudgments: [
        { kind: 'fine', judgmentDate: '2022-01-01', amount: 30 },
      ],
    },
    mobility: {
      titles: [
        {
          kind: 'skilled',
          trips: [
            { departed: '2023-01-01', outsideArea: [{ from: '2023-02-01' }] },
          ],
        },
      ],
      blueCard: {
        employment: [{ firstMonth: '2023-01', lastMonth: '2023-06' }],
      },
      freedom: {
        periods: [{ from: '2015-01-01' }],
        importantAbsences: [{ months: 6 }],
        subsequentTrips: [{ departed: '2024-01-01' }],
        annualOrdinaryAbsenceMonths: [2],
      },
    },
    citizenship: {
      criminalRecord: {
        kind: 'mixed-sentences',
        fineDayRates: [10],
        prisonDays: 20,
      },
    },
  };
}

// The app may assess a draft before it is finished (task 211, round 2).
test('an unfinished draft is assessed without the answers its steps would reject, so run never throws', () => {
  // A document added without its kind leaves retention unanswered.
  const r00 = edit(create(['DE-R00']), { type: 'addRow', id: 'de-titles' });
  expect(pathways(r00)).toEqual([
    expect.objectContaining({ id: 'DE-R00', status: 'UNKNOWN' }),
  ]);
  const draft = everyList();
  const all = machine
    .steps(draft, 'en', today)
    .flatMap(({ step }) => machine.getQuestions(draft, step, 'en', today))
    .flatMap((section) => section.questions)
    .flatMap(function walk(question): Question[] {
      const inner =
        question.type === 'group' || question.type === 'set'
          ? question.children
          : question.type === 'list'
            ? question.rows
            : [];
      return [question, ...inner.flatMap(walk)];
    });
  const actions: EditAction[] = [
    // A new row in every list, and the second permit without its start.
    ...all
      .filter(({ type }) => type === 'list')
      .map(({ id }) => ({ type: 'addRow', id }) as const),
    // Every row removed, such as the day rates of a fine.
    ...all
      .flatMap((question) => (question.type === 'list' ? question.rows : []))
      .map(({ id }) => ({ type: 'removeRow', id }) as const),
    // Every required kind or answer cleared, such as a document without its
    // kind.
    ...all.filter(({ required }) => required).map(({ id }) => set(id, null)),
    // A record started without its required answers, such as a first
    // skilled worker permit without its application date.
    ...all
      .filter((question) => question.type === 'group' && question.hint)
      .flatMap((group) =>
        group.type === 'group'
          ? group.children
              .filter(
                ({ required, state }) => !required && state === 'unanswered',
              )
              .slice(0, 1)
          : [],
      )
      .map((question) =>
        set(
          question.id,
          question.type === 'number'
            ? 1
            : question.type === 'boolean' || question.type === 'choice'
              ? question.options[0].value
              : '2024-01-01',
        ),
      ),
    set('de-nat-criminalRecord-kind', 'fines'),
    // Dates and months that cannot be read, at the top, in a row and in a
    // record.
    ...[
      'de-simulationDate',
      'de-firstEntry',
      'de-birthDate',
      'de-trips-0-departed',
      'de-titles-0-trips-0-outsideArea-0-from',
      'de-route-R03-blueCard-employment-0-firstMonth',
      'de-route-R03-blueCard-employmentStartedOn',
      'de-nat-R08-spouse-endedOn',
    ].map((id) => set(id, 'x')),
  ];
  expect(actions.length).toBeGreaterThan(40);
  for (const action of actions) {
    const next = edit(draft, action);
    expect(
      () => machine.run(next, 'en', today),
      JSON.stringify(action),
    ).not.toThrow();
  }
  // An unreadable simulation date is assessed as today.
  const retained: GermanyDraft = {
    ...create(['DE-R00']),
    firstEntry: '2020-01-01',
    permits: [{ kind: 'skilled', from: '2020-01-01' }],
    trips: [],
    mobility: {
      titles: [
        { kind: 'skilled', validTo: null, noOtherLossEvent: true, trips: [] },
      ],
    },
  };
  expect(
    pathways(edit(retained, set('de-simulationDate', null)))[0].dates,
  ).toEqual([expect.objectContaining({ type: 'obligationMet', date: today })]);
}, 30_000);

test('a retention date is shown only, and routes without a timeline give no date', () => {
  const draft: GermanyDraft = {
    ...sampleDraft(),
    routes: ['R00', 'R18'],
    mobility: {
      ...sampleDraft().mobility,
      freedom: {
        permanentRightPreviouslyAcquired: true,
        subsequentTrips: [],
        lossDecision: 'clear',
      },
    },
  };
  const [r00, r18] = pathways(draft, 'zh-CN');
  expect(r00).toMatchObject({
    id: 'DE-R00',
    status: 'MET',
    dates: [
      {
        type: 'obligationMet',
        date: '2026-11-23',
        label: t('de.result.earliest'),
        writeBack: false,
        blockedBy: [],
      },
    ],
  });
  // Met on the simulation date, yet R18 gives no date.
  expect(r18).toMatchObject({ id: 'DE-R18', status: 'MET', dates: [] });
  expect(
    pathways({
      ...draft,
      routes: ['R09', 'R10', 'R11', 'R12', 'R13', 'R14', 'R16', 'R17'],
    }).flatMap(({ dates }) => dates),
  ).toEqual([]);
  // No routes, no pathways.
  expect(pathways({ ...draft, routes: [] })).toEqual([]);
});

test('stored drafts restore intact, migrated, partly or not at all, listing dropped answers', () => {
  const restore = (draft: unknown) =>
    machine.decodeStoredDraft(
      JSON.parse(JSON.stringify({ country: 'de', draft })),
      today,
    );
  // The web's stored shape writes pending answers as null and reads intact.
  const draft: GermanyDraft = {
    ...sampleDraft(),
    step: 2,
    completed: false,
    common: { ...sampleDraft().common, capableOrRepresented: undefined },
  };
  const stored = JSON.parse(JSON.stringify(machine.encodeStoredDraft(draft)));
  expect(stored).toEqual({
    country: 'de',
    draft: JSON.parse(JSON.stringify(storeGermanyAnswers(draft))),
  });
  expect(stored.draft.common.capableOrRepresented).toBeNull();
  expect(machine.decodeStoredDraft(stored, today)).toEqual({
    status: 'intact',
    draft,
    dropped: [],
  });
  // A scoped draft keeps its scope.
  const scoped = { ...create(settlement), firstEntry: '2022-05-23' };
  expect(restore(machine.encodeStoredDraft(scoped).draft)).toEqual({
    status: 'intact',
    draft: scoped,
    dropped: [],
  });
  // Earlier wordings: a "yes" carries over, a "no" is read as unanswered.
  const earlier = (answer: boolean) =>
    restore({
      ...stored.draft,
      common: {
        ...stored.draft.common,
        livelihoodAuthority: undefined,
        livelihoodConfirmed: answer,
      },
      mobility: {
        titles: [
          {
            kind: 'skilled',
            validTo: '2028-05-22',
            noOtherLossEvent: true,
            trips: [],
            noListedExpulsionInterest: answer,
          },
        ],
      },
    });
  expect(earlier(true)).toMatchObject({
    status: 'migrated',
    draft: {
      common: { livelihoodAuthority: 'confirmed' },
      mobility: { titles: [{ noDisqualifyingExpulsionInterest: true }] },
    },
    dropped: [],
  });
  expect(earlier(false)).toMatchObject({
    status: 'partial',
    dropped: [
      'de-common-livelihoodAuthority',
      'de-titles-0-noDisqualifyingExpulsionInterest',
    ],
  });
  expect(earlier(false).draft?.common).not.toHaveProperty(
    'livelihoodAuthority',
  );
  // The earliest timeline drafts had no version.
  expect(
    restore({
      simulationDate: '2026-11-23',
      firstEntry: '2022-05-23',
      settlementRoute: 'general',
      permits: [{ kind: 'skilled', from: '2022-05-23' }],
      trips: [],
    }),
  ).toMatchObject({
    status: 'migrated',
    draft: { routes: ['R00', 'R01', 'R06'], completed: true },
    dropped: [],
  });
  // Answers that no longer fit are dropped by question.
  const damaged = restore({
    ...stored.draft,
    simulationDate: 20261123,
    permits: [{ kind: 'made-up', from: '2022-05-23' }, 'x'],
    trips: 'x',
    common: {
      ...stored.draft.common,
      passport: 'lost',
      household: {
        ...stored.draft.common.household,
        members: ['single', 'nobody'],
      },
    },
    mobility: { ...stored.draft.mobility, blueCard: 'x' },
    citizenship: { criminalRecord: { kind: 'fines', dayRates: [10, 'x'] } },
  });
  expect(damaged).toMatchObject({
    status: 'partial',
    draft: {
      simulationDate: today,
      permits: [{ from: '2022-05-23' }],
      common: { household: { members: ['single'] } },
      citizenship: { criminalRecord: { kind: 'fines', dayRates: [10] } },
    },
    // In questionnaire order.
    dropped: [
      'de-simulationDate',
      'de-permits-0-kind',
      'de-permits-1',
      'de-trips',
      'de-common-passport',
      'de-common-household-members-1',
      'de-route-R03-blueCard',
      'de-nat-criminalRecord-dayRates-1',
    ],
  });
  expect(damaged.draft).not.toHaveProperty('trips');
  expect(damaged.draft?.common).not.toHaveProperty('passport');
  // Only a number list holds a blank row as null; a null choice is dropped.
  expect(
    restore({
      ...stored.draft,
      common: {
        ...stored.draft.common,
        household: {
          ...stored.draft.common.household,
          members: ['single', null],
        },
      },
      citizenship: { criminalRecord: { kind: 'fines', dayRates: [10, null] } },
    }),
  ).toMatchObject({
    status: 'partial',
    draft: {
      common: { household: { members: ['single'] } },
      citizenship: { criminalRecord: { kind: 'fines', dayRates: [10] } },
    },
    dropped: ['de-common-household-members-1'],
  });
  // A finished draft that fails a step it shows reopens there.
  const finished = restore({
    ...stored.draft,
    step: 5,
    completed: true,
    permits: [{}],
  });
  expect(
    decodeGermanyDraft({
      ...stored.draft,
      step: 5,
      completed: true,
      permits: [{}],
    }),
  ).toBeUndefined();
  expect(finished).toMatchObject({
    status: 'partial',
    draft: { completed: false, step: 1 },
    dropped: [],
  });
  // The scope fixes the routes.
  expect(
    restore({ ...machine.encodeStoredDraft(scoped).draft, routes: ['R07'] }),
  ).toMatchObject({
    status: 'partial',
    draft: { routes: ['R01', 'R02', 'R03', 'R06'], scope: settlement },
    dropped: ['de-routes'],
  });
  for (const value of [
    null,
    stored.draft,
    { country: 'jp', draft: stored.draft },
    { country: 'de', draft: { ...stored.draft, version: 2 } },
    { country: 'de', draft: { ...stored.draft, answerFormat: 'implicit' } },
    { country: 'de', draft: { ...stored.draft, common: 'x' } },
    { country: 'de', draft: { ...stored.draft, scope: ['DE-R99'] } },
    { country: 'de', draft: { ...stored.draft, scope: [] } },
    // A draft from before versions without its timeline answers.
    { country: 'de', draft: { simulationDate: '2026-11-23' } },
  ])
    expect(machine.decodeStoredDraft(value, today)).toEqual({
      status: 'unreadable',
      dropped: [],
    });
});

test('damaged lists and dates, hidden ones too, are dropped by question', () => {
  // Neither route asks for R06's periods or R18's freedom of movement; R14
  // counts years from a date.
  const draft = { ...sampleDraft(), routes: ['R01', 'R14'], completed: false };
  const [title] = sampleDraft().mobility!.titles!;
  const trip = { departed: '2024-01-01', returned: '2024-02-01' };
  for (const [damage, dropped] of [
    [{ mobility: { titles: 'x' } }, ['de-titles']],
    [{ mobility: { titles: [null, title] } }, ['de-titles-0']],
    [
      { mobility: { titles: [{ ...title, trips: 'x' }] } },
      ['de-titles-0-trips'],
    ],
    [
      {
        mobility: {
          titles: [{ ...title, trips: [null, { ...trip, outsideArea: 7 }] }],
        },
      },
      ['de-titles-0-trips-0', 'de-titles-0-trips-1-outsideArea'],
    ],
    [
      { mobility: { titles: [title], freedom: { periods: 'x' } } },
      ['de-route-R18-freedom-periods'],
    ],
    [
      { settlement: { euMobility: { periods: {} } } },
      ['de-route-R06-euMobility-periods'],
    ],
    [
      { settlement: { civilServicePermitSince: '' } },
      ['de-route-R14-civilServicePermitSince'],
    ],
  ] as const) {
    const restored = machine.decodeStoredDraft(
      { country: 'de', draft: { ...draft, ...damage } },
      today,
    );
    expect(restored.status, dropped[0]).toBe('partial');
    expect(restored.dropped).toEqual(dropped);
    // What is left reads as intact next time and can be assessed.
    expect(
      machine.decodeStoredDraft(
        machine.encodeStoredDraft(restored.draft!),
        today,
      ).status,
      dropped[0],
    ).toBe('intact');
    expect(pathways(restored.draft!)).toHaveLength(2);
  }
});

test('every step, section, question and option has its text in both languages', () => {
  const draft: GermanyDraft = {
    ...create(),
    routes: [...DE_FULL_ROUTES],
    permits: [{ kind: 'resettlement', from: '2020-01-01' }],
    trips: [{}] as never,
    common: {
      household: { members: ['single'] },
      insurance: ['statutory'],
      housing: { householdAges: [null] as never },
    },
    settlement: {
      euMobility: { periods: [{}] as never },
      childJudgments: [{}] as never,
    },
    mobility: {
      titles: [{ kind: 'skilled', trips: [{ outsideArea: [{}] }] }] as never,
      blueCard: { employment: [{}] as never },
      freedom: {
        periods: [{}] as never,
        importantAbsences: [{}] as never,
        subsequentTrips: [{}] as never,
        annualOrdinaryAbsenceMonths: [null] as never,
        early: { basis: 'retirement' },
      },
    },
    citizenship: {
      incomeException: 'legacy-worker',
      historicalWorker: { kind: 'west-agreement', applicant: 'spouse' },
      criminalRecord: {
        kind: 'mixed-sentences',
        fineDayRates: [null],
      } as never,
      knowledge: { kind: 'lid', correct: 20 },
      naturalisationBar: { kind: 'withdrawal-final' },
      spouse: { status: 'died' },
    },
    fees: {
      reduction: 'authority-set',
      citizenshipTest: 'state',
      integration: 'course',
    },
  };
  const texts = (question: Question): string[] => [
    question.label,
    ...(question.hint ? [question.hint] : []),
    ...('options' in question && question.options
      ? question.options.flatMap(({ label, group }) => [
          label,
          ...(group ? [group] : []),
        ])
      : []),
    ...(question.type === 'date'
      ? (question.alternatives ?? []).map(({ label }) => label)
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
      }
      if (locale === 'en') expect(shown.join('\n')).not.toMatch(/[㐀-鿿]/);
    }
});

test('share links and the web drafts read no scope, and empty number rows are not stored', () => {
  const scoped = createGermanyDraft(today, ['DE-R07']);
  expect(decodeGermanyDraft(scoped)).toEqual(
    // The strict read keeps the routes but not the lock.
    { ...createGermanyDraft(today), routes: ['R07'] },
  );
  const stored = storeGermanyAnswers({
    ...createGermanyDraft(today),
    routes: ['R07'],
    citizenship: {
      criminalRecord: { kind: 'fines', dayRates: [30, null, Number.NaN] },
    },
  } as unknown as GermanyDraft) as GermanyDraft;
  expect(stored.citizenship?.criminalRecord).toMatchObject({
    kind: 'fines',
    dayRates: [30],
  });
});

test('a step the draft does not show has no errors', () => {
  const draft: GermanyDraft = {
    ...createGermanyDraft(today),
    routes: ['R07'],
    common: { orientationScore: 40 },
  };
  // Step 2 only shows for settlement routes.
  expect(germanyStepErrors(draft, 2)).toEqual({});
  expect(germanyStepErrors({ ...draft, routes: ['R01'] }, 2)).toEqual({
    'de-common-orientationScore': 'de.error.score',
  });
  expect(germanyStepErrors({ ...draft, routes: [] }, 0)).toEqual({
    'de-routes': 'de.form.routeError',
  });
});

test('a saved draft a share link would reject starts over on the device day', () => {
  vi.useFakeTimers({ now: new Date(2026, 11, 9, 12) });
  try {
    const broken = { ...createGermanyDraft('2026-01-01'), routes: ['R99'] };
    expect(restoreStoredGermanyDraft(broken as never)).toBeUndefined();
    expect(germanyModule.restoreStoredDraft!(broken as never)).toEqual(
      createGermanyDraft(today),
    );
    expect(germanyModule.createDraft()).toEqual(createGermanyDraft(today));
  } finally {
    vi.useRealTimers();
  }
});
