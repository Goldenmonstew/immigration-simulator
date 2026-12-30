import { fileURLToPath } from 'node:url';
import { expect, test, vi } from 'vitest';
import { reached } from '../../../packages/engine/test/import-graph';
import { t } from '../i18n';
import type { CanadaDraft } from '../lib/canada-draft';
import { canadaGoals } from '../lib/canada-fields';
import { canadaMachine as machine } from '../lib/canada-machine';
import { canadaModule } from '../lib/canada-module';
import type { Question, QuestionSection } from '../lib/machine';
import { sourceUrls } from '../lib/sources';

const today = '2026-11-24';
const create = (scope?: CanadaDraft['goals']) =>
  machine.createDraft({ today, scope });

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
  draft: CanadaDraft,
  step = draft.step,
  locale = 'en' as const,
) => machine.getQuestions(draft, step, locale, today);

// The machine runs in the iOS app's JavaScriptCore: no React, what-if,
// browser API or other country, and no URL or structuredClone.
test('the Canada machine imports only Canadian and shared pure modules', () => {
  const { files, packages } = reached(
    fileURLToPath(new URL('..', import.meta.url)),
    'lib/canada-machine.ts',
  );
  expect(packages).toEqual([
    '@uk-immigration/engine/canada',
    '@uk-immigration/policy-data/canada',
  ]);
  expect(files).toEqual([
    'i18n/countries/canada-form.ts',
    'i18n/countries/canada-game.ts',
    'i18n/countries/canada.ts',
    'i18n/machine.ts',
    'lib/canada-draft.ts',
    'lib/canada-fields.ts',
    'lib/canada-machine.ts',
    'lib/canada-rule-sets.ts',
    'lib/dates.ts',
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
    let draft = create(['CA-CITIZENSHIP']);
    draft = machine.applyEdit(
      draft,
      { type: 'set', id: 'ca-permanentResident', value: '2023-06-01' },
      today,
    );
    expect(questions(draft)).not.toHaveLength(0);
    expect(machine.advance(draft, 'en', today).draft.step).toBe(1);
    const result = machine.run(filingReady(), 'en', today);
    expect(result.columns[0].pathways[0].checks[0].sources[0].url).toMatch(
      /^https:\/\//,
    );
    const stored = machine.encodeStoredDraft(draft);
    expect(machine.decodeStoredDraft(stored, today).status).toBe('intact');
  } finally {
    vi.unstubAllGlobals();
  }
});

test('a scoped draft asks no route question and covers only its routes', () => {
  const draft = create(['CA-CITIZENSHIP']);
  expect(draft).toMatchObject({
    simulationDate: today,
    goals: ['CA-CITIZENSHIP'],
    scope: ['CA-CITIZENSHIP'],
  });
  expect(machine.steps(draft, 'en', today).map(({ step }) => step)).toEqual([
    0, 1, 3,
  ]);
  expect(find(questions(draft), 'ca-simulationDate')).toBeDefined();
  expect(find(questions(draft), 'ca-goals')).toBeUndefined();
  // Without the question, the goals cannot change.
  expect(
    machine.applyEdit(
      draft,
      { type: 'set', id: 'ca-goals', value: ['CA-RESIDENCY'] },
      today,
    ),
  ).toBe(draft);
  // Only the citizenship sections of the presence and citizenship steps.
  expect(questions(draft, 1).map(({ id }) => id)).toEqual([
    'trips',
    'temporaryPeriods',
    'citizenshipDays',
  ]);
  const result = machine.run(
    { ...filingReady(), scope: ['CA-CITIZENSHIP'] },
    'en',
    today,
  );
  expect(result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'CA-CITIZENSHIP',
  ]);
  // Steps outside the scope have no questions, errors or edits, even when
  // the draft was left on one (review206-1 problem 3).
  const quebec = { ...draft, step: 8 };
  expect(machine.getQuestions(quebec, 8, 'en', today)).toEqual([]);
  expect(machine.validateStep(quebec, 8, 'en', today)).toEqual({});
  expect(
    machine.applyEdit(
      quebec,
      { type: 'set', id: 'ca-quebec-stream', value: 'high' },
      today,
    ),
  ).toBe(quebec);
  expect(() => create(['CA-MADE-UP' as never])).toThrow();
  expect(() => create([])).toThrow();
  expect(machine.scopes('zh-CN')[1]).toEqual({
    id: 'CA-CITIZENSHIP',
    label: t('ca.goal.CA-CITIZENSHIP'),
  });
});

test('steps give titles, sections and hints, and move forward, back and to a step', () => {
  const draft = { ...create(), goals: ['CA-RESIDENCY' as const] };
  const steps = machine.steps(draft, 'zh-CN', today);
  expect(steps.map(({ step, title }) => [step, title])).toEqual([
    [0, t('ca.step.basics')],
    [1, t('ca.step.presence')],
    [2, t('ca.step.prDocuments')],
  ]);
  expect(steps[1]).toMatchObject({
    hint: t('ca.form.optional'),
    sections: [
      {
        id: 'trips',
        title: t('ca.section.trips'),
        hint: t('ca.form.tripsHint'),
        collapsible: true,
      },
      { id: 'prDays', title: t('ca.section.prDays'), collapsible: true },
    ],
  });
  // The trips hint names the button the empty list shows.
  for (const locale of ['zh-CN', 'en'] as const)
    expect(t('ca.form.tripsHint', locale)).toContain(
      t('ca.form.noRecords', locale),
    );
  // SRC-077 FAQ A11 and A14: only the five years before signing are asked
  // about, and which days under a sentence are left out of the answer.
  for (const locale of ['zh-CN', 'en'] as const) {
    const [, presence] = machine.steps(
      { ...draft, goals: ['CA-CITIZENSHIP'] },
      locale,
      today,
    );
    const { hint } = presence.sections.find(
      ({ id }) => id === 'citizenshipDays',
    )!;
    for (const text of [
      's.21',
      locale === 'en'
        ? 'in the 5 years before the signing date'
        : '签署日（未填时按模拟日期）前 5 年内',
      locale === 'en' ? 'Leave out anything earlier' : '更早的不用填',
      'conditional discharge',
      'Youth Criminal Justice Act',
      t('ca.field.exclusions', locale),
      t('ca.form.noRecords', locale),
    ])
      expect(hint).toContain(text);
  }
  // Step 0 starts with the scenario date and routes, untitled.
  expect(steps[0].sections[0]).toEqual({ id: 'scenario', collapsible: false });

  const blank = { ...draft, goals: [], simulationDate: '' };
  expect(machine.advance(blank, 'zh-CN', today)).toEqual({
    draft: blank,
    errors: {
      'ca-simulationDate': t('ca.error.date'),
      'ca-goals': t('ca.error.goals'),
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
  expect(machine.goTo(draft, 2, today).step).toBe(2);
  // Not a step this draft shows.
  expect(machine.goTo(draft, 3, today)).toBe(draft);

  // The last step checks every earlier step again.
  const last = {
    ...draft,
    step: 2,
    answers: { trips: [{ departed: '2024-02-10', returned: '2024-01-10' }] },
  };
  expect(machine.advance(last, 'en', today)).toEqual({
    draft: { ...last, step: 1 },
    errors: { 'ca-trips-0-returned': t('ca.error.order', 'en') },
    done: false,
  });
  const valid = { ...last, answers: {} };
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
  const draft: CanadaDraft = {
    ...create(),
    goals: ['CA-CITIZENSHIP', 'CA-PNP'],
    answers: {
      trips: [],
      residence: {
        prStatus: 'valid',
        prConditionsFulfilled: false,
        returnAuthorizedIfRequired: 'not-required',
        taxYears: { 2024: 'filed' },
        history: { convictions: ['2020-01-01'] },
      },
      federal: {
        applications: { 'CA-PNP': { signed: true } },
        principal: { exam: { instructionExtension: { until: '' } } },
      },
      pnp: {
        stream: 'ontario-workforce',
        ontario: {
          recentGraduate: false,
          language: { scores: [7, null, null, null] } as never,
        },
      },
    },
  };
  const start = questions(draft, 0, 'en');
  expect(find(start, 'ca-simulationDate')).toMatchObject({
    type: 'date',
    label: t('ca.field.simulationDate', 'en'),
    hint: t('ca.form.simulationDateHint', 'en'),
    required: true,
    value: today,
    max: '9999-12-31',
    state: 'answered',
  });
  const goals = find(start, 'ca-goals');
  expect(goals).toMatchObject({
    type: 'multiChoice',
    required: true,
    value: ['CA-CITIZENSHIP', 'CA-PNP'],
  });
  expect(goals?.type === 'multiChoice' && goals.options[0]).toEqual({
    value: 'CA-RESIDENCY',
    label: t('ca.goal.CA-RESIDENCY', 'en'),
    group: t('ca.form.goalsResidence', 'en'),
  });
  expect(find(start, 'ca-residence-prConditionsFulfilled')).toMatchObject({
    type: 'boolean',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
    ],
    value: 'no',
    state: 'answered',
  });
  expect(find(start, 'ca-permanentResident')).toMatchObject({
    type: 'date',
    state: 'unanswered',
  });
  expect(find(questions(draft, 1), 'ca-trips')).toMatchObject({
    type: 'list',
    rows: [],
    canConfirmNone: true,
    state: 'none',
  });
  const citizenship = questions(draft, 3, 'en');
  expect(
    find(citizenship, 'ca-residence-returnAuthorizedIfRequired'),
  ).toMatchObject({
    type: 'boolean',
    options: [
      { value: 'yes' },
      { value: 'no' },
      {
        value: 'not-required',
        label: t('ca.option.returnAuthorizedIfRequired.not-required', 'en'),
      },
    ],
    value: 'not-required',
  });
  const taxYears = find(citizenship, 'ca-residence-taxYears');
  expect(taxYears).toMatchObject({
    type: 'set',
    label: t('ca.section.taxYears', 'en'),
    state: 'answered',
  });
  expect(find(citizenship, 'ca-residence-taxYears-2024')).toMatchObject({
    type: 'choice',
    label: t('ca.field.taxYears', 'en').replace('{year}', '2024'),
    value: 'filed',
  });
  expect(find(citizenship, 'ca-residence-history-convictions')).toMatchObject({
    type: 'list',
    rows: [
      {
        id: 'ca-residence-history-convictions-0',
        type: 'date',
        value: '2020-01-01',
      },
    ],
  });
  // Routes repeat a question for each chosen initial PR route.
  const applications = questions(draft, 4, 'en');
  expect(find(applications, 'ca-federal-applications-CA-PNP')).toMatchObject({
    type: 'group',
    label: t('ca.goal.CA-PNP', 'en'),
    state: 'answered',
  });
  expect(
    find(applications, 'ca-federal-applications-CA-PNP-signed'),
  ).toMatchObject({ type: 'boolean', value: 'yes' });
  // An extension until a date asks for that date.
  const admissibility = questions(draft, 5, 'en');
  expect(
    find(admissibility, 'ca-federal-principal-exam-instructionExtension'),
  ).toMatchObject({ type: 'choice', value: 'until' });
  expect(
    find(admissibility, 'ca-federal-principal-exam-instructionExtension-until'),
  ).toMatchObject({ type: 'date', required: true, state: 'unanswered' });
  const pnp = questions(draft, 6, 'en');
  expect(find(pnp, 'ca-pnp-ontario-recentGraduate')).toMatchObject({
    type: 'group',
    options: [
      { value: 'no', label: t('ca.form.notApplicable', 'en') },
      { value: 'yes', label: t('ca.form.applies', 'en') },
    ],
    value: 'no',
    children: [],
    state: 'none',
  });
  // A partly filled set is reported on its first blank value.
  expect(find(pnp, 'ca-pnp-ontario-language-scores')).toMatchObject({
    type: 'set',
    required: true,
    hint: t('ca.form.tupleHint', 'en'),
    state: 'answered',
  });
  expect(find(pnp, 'ca-pnp-ontario-language-scores-0')).toMatchObject({
    type: 'number',
    integer: false,
    min: 0,
    max: 12,
    value: 7,
  });
  expect(find(pnp, 'ca-pnp-ontario-language-scores-1')).toMatchObject({
    state: 'unanswered',
    error: t('ca.error.required', 'en'),
  });
  expect(find(pnp, 'ca-pnp-ontario-language-date')).toMatchObject({
    required: true,
    error: t('ca.error.required', 'en'),
  });
});

// review206-1 problem 7: hidden answers do not make a container answered.
test('a container is answered only when a question it shows is', () => {
  const draft: CanadaDraft = {
    ...create(),
    goals: ['CA-CITIZENSHIP', 'CA-QC-PSTQ'],
    answers: {
      residence: { taxYears: { 2001: 'filed' } },
      quebec: {
        french: { licenceNoExpiry: true },
        familyValues: [{}],
      },
    },
  };
  expect(find(questions(draft, 3), 'ca-residence-taxYears')?.state).toBe(
    'unanswered',
  );
  const quebec = questions(draft, 8);
  expect(find(quebec, 'ca-quebec-french')?.state).toBe('unanswered');
  expect(find(quebec, 'ca-quebec-familyValues')?.state).toBe('answered');
  expect(find(quebec, 'ca-quebec-familyValues-0')?.state).toBe('unanswered');
  const scores = {
    ...draft,
    goals: ['CA-PNP' as const],
    answers: {
      pnp: {
        stream: 'ontario-workforce' as const,
        ontario: { language: { scores: [null, null, null, null] } as never },
      },
    },
  } as CanadaDraft;
  expect(
    find(questions(scores, 6), 'ca-pnp-ontario-language-scores')?.state,
  ).toBe('unanswered');
});

test('edits write answers back, clear blanks and leave hidden or unknown questions alone', () => {
  const edit = (
    draft: CanadaDraft,
    ...actions: Parameters<typeof machine.applyEdit>[1][]
  ) =>
    actions.reduce(
      (next, action) => machine.applyEdit(next, action, today),
      draft,
    );
  const draft: CanadaDraft = {
    ...create(),
    completed: true,
    goals: ['CA-PNP'],
    answers: { pnp: { stream: 'ontario-workforce' } },
  };
  const typed = edit(draft, {
    type: 'set',
    id: 'ca-pnp-ontario-offerNoc',
    value: ' 21231 ',
  });
  expect(typed.completed).toBe(false);
  expect(typed.answers.pnp?.ontario?.offerNoc).toBe('21231');
  // Clearing the only answer drops the empty record.
  expect(
    edit(typed, { type: 'set', id: 'ca-pnp-ontario-offerNoc', value: '  ' })
      .answers.pnp,
  ).toEqual({ stream: 'ontario-workforce' });
  expect(
    edit(draft, {
      type: 'set',
      id: 'ca-pnp-ontario-weeklyHours',
      value: '37.5',
    }).answers.pnp?.ontario?.weeklyHours,
  ).toBe(37.5);
  expect(
    edit(draft, { type: 'set', id: 'ca-pnp-ontario-weeklyHours', value: 40 })
      .answers.pnp?.ontario?.weeklyHours,
  ).toBe(40);
  // A group that applies stays applying when its details are cleared.
  const graduate = edit(
    draft,
    { type: 'switchGroup', id: 'ca-pnp-ontario-recentGraduate', option: 'yes' },
    {
      type: 'set',
      id: 'ca-pnp-ontario-recentGraduate-fullTimeYears',
      value: 2,
    },
  );
  expect(graduate.answers.pnp?.ontario?.recentGraduate).toEqual({
    fullTimeYears: 2,
  });
  // Choosing "applies" again keeps the details.
  expect(
    edit(graduate, {
      type: 'switchGroup',
      id: 'ca-pnp-ontario-recentGraduate',
      option: 'yes',
    }),
  ).toBe(graduate);
  expect(
    edit(graduate, {
      type: 'set',
      id: 'ca-pnp-ontario-recentGraduate-fullTimeYears',
      value: null,
    }).answers.pnp?.ontario?.recentGraduate,
  ).toEqual({});
  expect(
    edit(graduate, {
      type: 'switchGroup',
      id: 'ca-pnp-ontario-recentGraduate',
      option: 'no',
    }).answers.pnp?.ontario?.recentGraduate,
  ).toBe(false);
  // Rows: add, edit, remove; removing the last row leaves the list unanswered.
  const work = edit(
    draft,
    { type: 'addRow', id: 'ca-pnp-ontario-work' },
    { type: 'set', id: 'ca-pnp-ontario-work-0-noc', value: '21231' },
    { type: 'addRow', id: 'ca-pnp-ontario-work' },
  );
  expect(work.answers.pnp?.ontario?.work).toEqual([{ noc: '21231' }, {}]);
  const one = edit(work, { type: 'removeRow', id: 'ca-pnp-ontario-work-0' });
  expect(one.answers.pnp?.ontario?.work).toEqual([{}]);
  expect(
    edit(one, { type: 'removeRow', id: 'ca-pnp-ontario-work-0' }).answers.pnp
      ?.ontario,
  ).toBeUndefined();
  // "No records" only applies to a list without rows, and can be undone.
  expect(
    edit(work, { type: 'confirmNone', id: 'ca-pnp-ontario-work', none: true }),
  ).toBe(work);
  const none = edit(draft, {
    type: 'confirmNone',
    id: 'ca-pnp-ontario-work',
    none: true,
  });
  expect(none.answers.pnp?.ontario?.work).toEqual([]);
  expect(
    edit(none, { type: 'confirmNone', id: 'ca-pnp-ontario-work', none: false })
      .answers.pnp?.ontario,
  ).toBeUndefined();
  // A list that always has a row offers no "no records".
  const quebec: CanadaDraft = {
    ...draft,
    goals: ['CA-FAMILY'],
    answers: { family: { quebec: true } },
  };
  expect(
    edit(quebec, {
      type: 'confirmNone',
      id: 'ca-family-province-sponsoredGroups',
      none: true,
    }),
  ).toBe(quebec);
  // Each group may say whether it is an earlier undertaking.
  const group = 'ca-family-province-sponsoredGroups-0';
  const marked = edit(
    quebec,
    { type: 'addRow', id: 'ca-family-province-sponsoredGroups' },
    { type: 'set', id: `${group}-adults`, value: 1 },
    { type: 'set', id: `${group}-earlierUndertaking`, value: 'yes' },
  );
  const rows = (draft: CanadaDraft) =>
    draft.answers.family?.province?.sponsoredGroups;
  expect(rows(marked)).toEqual([{ adults: 1, earlierUndertaking: true }]);
  expect(
    rows(
      edit(marked, {
        type: 'set',
        id: `${group}-earlierUndertaking`,
        value: null,
      }),
    ),
  ).toEqual([{ adults: 1 }]);
  // Score sets: all blank is no answer.
  const scores = edit(draft, {
    type: 'set',
    id: 'ca-pnp-ontario-language-scores-2',
    value: '8',
  });
  expect(scores.answers.pnp?.ontario?.language?.scores).toEqual([
    null,
    null,
    8,
    null,
  ]);
  expect(
    edit(scores, {
      type: 'set',
      id: 'ca-pnp-ontario-language-scores-2',
      value: '',
    }).answers.pnp?.ontario,
  ).toBeUndefined();
  // Booleans, extensions and goals.
  const admissible = { ...draft, goals: ['CA-PNP' as const] };
  const extension = edit(admissible, {
    type: 'set',
    id: 'ca-federal-principal-exam-instructionExtension',
    value: 'until',
  });
  expect(
    extension.answers.federal?.principal?.exam?.instructionExtension,
  ).toEqual({ until: '' });
  expect(
    edit(extension, {
      type: 'set',
      id: 'ca-federal-principal-exam-instructionExtension-until',
      value: '2026-12-01',
    }).answers.federal?.principal?.exam?.instructionExtension,
  ).toEqual({ until: '2026-12-01' });
  expect(
    edit(admissible, {
      type: 'set',
      id: 'ca-federal-adequateSupportArrangements',
      value: 'no',
    }).answers.federal?.adequateSupportArrangements,
  ).toBe(false);
  expect(
    edit(draft, {
      type: 'set',
      id: 'ca-goals',
      value: ['CA-PNP', 'CA-RESIDENCY'],
    }).goals,
  ).toEqual(['CA-RESIDENCY', 'CA-PNP']);
  // Dates drop surrounding spaces too (review206-2 suggestion 1).
  expect(
    edit(draft, { type: 'set', id: 'ca-simulationDate', value: ' 2026-01-02 ' })
      .simulationDate,
  ).toBe('2026-01-02');
  // Null clears the routes; an unknown route leaves them unchanged
  // (review206-1 problem 4).
  expect(
    edit(draft, { type: 'set', id: 'ca-goals', value: null }).goals,
  ).toEqual([]);
  expect(
    edit(draft, { type: 'set', id: 'ca-goals', value: ['CA-MADE-UP'] }),
  ).toBe(draft);
  // Unknown questions, hidden questions and values a question cannot take.
  for (const action of [
    { type: 'set', id: 'ca-made-up', value: 'x' },
    { type: 'set', id: 'ca-quebec-stream', value: 'high' },
    { type: 'set', id: 'ca-pnp-stream', value: 'made-up' },
    { type: 'set', id: 'ca-pnp-ontario-weeklyHours', value: 'forty' },
    { type: 'removeRow', id: 'ca-pnp-ontario-work-0' },
  ] as const)
    expect(edit(draft, action), action.id).toBe(draft);
});

test('validation messages follow the locale', () => {
  const draft = { ...create(), simulationDate: '2026-02-30' };
  expect(machine.validateStep(draft, 0, 'zh-CN', today)).toEqual({
    'ca-simulationDate': t('ca.error.date'),
    'ca-goals': t('ca.error.goals'),
  });
  expect(machine.validateStep(draft, 0, 'en', today)).toEqual({
    'ca-simulationDate': t('ca.error.date', 'en'),
    'ca-goals': t('ca.error.goals', 'en'),
  });
  // The web keeps the message keys.
  expect(canadaModule.validateStep(draft)).toEqual({
    'ca-simulationDate': 'ca.error.date',
    'ca-goals': 'ca.error.goals',
  });
});

test('active answers drop the step, completion and hidden answers, with sorted keys', () => {
  const draft: CanadaDraft = {
    ...create(),
    step: 4,
    completed: true,
    goals: ['CA-FAMILY'],
    answers: {
      family: { quebec: false, province: { feesPaid: true } },
      pnp: { stream: 'other' },
      federal: { applications: { 'CA-FAMILY': { signed: true } } },
    },
  };
  const active = machine.activeAnswers(draft);
  expect(active).toEqual({
    simulationDate: today,
    goals: ['CA-FAMILY'],
    answers: {
      family: { quebec: false },
      federal: { applications: { 'CA-FAMILY': { signed: true } } },
    },
  });
  expect(Object.keys(active)).toEqual(['answers', 'goals', 'simulationDate']);
  const reordered: CanadaDraft = {
    ...draft,
    step: 0,
    completed: false,
    answers: {
      federal: draft.answers.federal,
      family: { province: { feesPaid: true }, quebec: false },
    },
  };
  expect(JSON.stringify(machine.activeAnswers(reordered))).toBe(
    JSON.stringify(active),
  );
});

// review206-1 problem 6: hidden answers leave no empty records behind.
test('active answers leave out records that only hold hidden answers', () => {
  const draft: CanadaDraft = {
    ...create(),
    goals: ['CA-CITIZENSHIP', 'CA-QC-PSTQ'],
    answers: {
      // Only tax years outside the signing window.
      residence: { taxYears: { 2001: 'filed' } },
      // A licence answer hidden once the order document was cleared.
      quebec: { french: { licenceNoExpiry: true } },
      pnp: { ontario: { recentGraduate: {} as never } },
    },
  };
  expect(JSON.stringify(machine.activeAnswers(draft))).toBe(
    JSON.stringify(machine.activeAnswers({ ...draft, answers: {} })),
  );
  // A group marked as applying is still an answer.
  expect(
    machine.activeAnswers({
      ...draft,
      goals: ['CA-PNP'],
      answers: {
        pnp: {
          stream: 'ontario-workforce',
          ontario: { recentGraduate: {} as never },
        },
      },
    }),
  ).toMatchObject({ answers: { pnp: { ontario: { recentGraduate: {} } } } });
});

// Ready to sign once the residence days are met on 2026-12-31.
function filingReady(): CanadaDraft {
  return {
    ...create(),
    simulationDate: '2026-11-23',
    goals: ['CA-CITIZENSHIP'],
    answers: {
      dateOfBirth: '1980-01-01',
      permanentResident: '2024-01-01',
      trips: [],
      temporaryPeriods: [],
      residence: {
        prStatus: 'valid',
        prConditionsFulfilled: true,
        adultSigned: true,
        citizenshipDays: { credits: [], exclusions: [] },
        taxYears: { 2024: 'filed', 2025: 'filed', 2026: 'not-required' },
        language: { evidence: 'accepted-levels', speaking: 4, listening: 4 },
        test: { outcome: 'not-taken' },
        noEffectiveRemovalOrder: true,
        noEffectiveSecurityDeclaration: true,
        returnAuthorizedIfRequired: true,
        noCurrentSentenceOrProbation: true,
        noProhibitedCanadianProceedings: true,
        noEquivalentForeignProceedings: true,
        noWarCrimesProceedingsOrConviction: true,
        history: {
          convictions: [],
          misrepresentationBars: [],
          revocations: [],
          noCurrentMisrepresentation: true,
          specialProhibitionCleared: true,
          classificationsConfirmed: true,
        },
        identityAndDeclarationsReady: true,
        fingerprintAndCourtRequestsSatisfied: true,
        policeStays: [],
        citizenshipFeesPaid: true,
        oath: 'waiting',
      },
    },
  };
}

// Short of the residence days until 2027-06-01; other conditions open.
const residenceShort = (residence: object = {}): CanadaDraft => ({
  ...create(),
  goals: ['CA-CITIZENSHIP'],
  answers: {
    dateOfBirth: '1990-01-01',
    permanentResident: '2024-06-01',
    trips: [],
    temporaryPeriods: [],
    residence: {
      prStatus: 'valid',
      citizenshipDays: { credits: [], exclusions: [] },
      ...residence,
    },
  },
});

const citizenship = (draft: CanadaDraft, locale: 'zh-CN' | 'en' = 'en') =>
  machine
    .run(draft, locale, today)
    .columns[0].pathways.find(({ id }) => id === 'CA-CITIZENSHIP')!;

test('the result gives the column status, typed dates and structured checks', () => {
  const result = machine.run(filingReady(), 'zh-CN', today);
  expect(result.policyAsOf).toBe(
    canadaModule.run(filingReady(), 'zh-CN').policyAsOf,
  );
  expect(result.resultNotes).toEqual([]);
  expect(result.columns[0]).toMatchObject({
    id: 'ca.current-law-2026-11',
    ruleSet: {
      id: 'ca.current-law-2026-11',
      kind: 'LAW',
      status: 'CURRENT_LAW',
    },
  });
  const pathway = result.columns[0].pathways[0];
  expect(pathway).toMatchObject({
    id: 'CA-CITIZENSHIP',
    status: 'FUTURE',
    dates: [
      {
        type: 'filing',
        date: '2026-12-31',
        label: t('result.earliest'),
        writeBack: true,
        blockedBy: [],
      },
    ],
  });
  const presence = pathway.checks.find(({ id }) => id === 'CA-R08')!;
  expect(presence).toMatchObject({ kind: 'time', applicable: true });
  expect(presence.sources[0]).toEqual({
    srcId: 'SRC-074',
    locator: 'Citizenship Act ss.5(1)(c)(i), 5(1.001), 21',
    url: sourceUrls['SRC-074'],
    kind: 'official',
  });
  // The oath follows approval.
  expect(pathway.checks.find(({ id }) => id === 'CA-R16')).toMatchObject({
    kind: 'afterApproval',
    pendingDetails: [],
  });
  // The machine presents what the web shows.
  const web = canadaModule.run(filingReady(), 'zh-CN').columns[0].pathways[0];
  expect(
    pathway.checks.map(({ id, status, kind, explanation }) => [
      id,
      status,
      kind,
      explanation,
    ]),
  ).toEqual(
    web.checks.map(({ id, status, kind, explanation }) => [
      id,
      status,
      kind,
      explanation,
    ]),
  );
});

test('a residence-only date is written back unless a structural barrier stands on that day', () => {
  // Preparation (signatures, fees, test, documents) does not block it.
  expect(citizenship(residenceShort())).toMatchObject({
    status: 'UNKNOWN',
    timeStatus: 'FUTURE',
    dates: [
      {
        type: 'timeOnly',
        date: '2027-06-01',
        label: t('country.timeDate', 'en'),
        writeBack: true,
        blockedBy: [],
      },
    ],
  });
  // A removal order (Citizenship Act s.22(1)(e)) or lost PR status does.
  expect(
    citizenship(residenceShort({ noEffectiveRemovalOrder: false })).dates[0],
  ).toMatchObject({
    type: 'timeOnly',
    writeBack: false,
    blockedBy: ['CA-R12'],
  });
  expect(
    citizenship(residenceShort({ prConditionsFulfilled: false })).dates[0],
  ).toMatchObject({ writeBack: false, blockedBy: ['CA-R07'] });
});

// Citizenship Act s.22(2): a conviction bars a grant for four years before
// the signing date (SRC-260), so the bar is judged on the date itself.
test('a barrier that ends before the residence-only date does not block it', () => {
  const history = (conviction: string) => ({
    history: {
      convictions: [conviction],
      misrepresentationBars: [],
      revocations: [],
      noCurrentMisrepresentation: true,
      specialProhibitionCleared: true,
      classificationsConfirmed: true,
    },
  });
  const lapsed = citizenship(residenceShort(history('2023-01-01')));
  expect(lapsed.checks.find(({ id }) => id === 'CA-R14')?.status).toBe(
    'NOT_MET',
  );
  expect(lapsed.dates[0]).toMatchObject({ writeBack: true, blockedBy: [] });
  expect(
    citizenship(residenceShort(history('2024-01-01'))).dates[0],
  ).toMatchObject({ writeBack: false, blockedBy: ['CA-R14'] });
});

test('residency obligation dates are shown but never written back', () => {
  const draft: CanadaDraft = {
    ...create(),
    simulationDate: '2026-11-24',
    goals: ['CA-RESIDENCY'],
    answers: {
      permanentResident: '2020-01-10',
      trips: [{ departed: '2021-01-04', returned: '2025-06-01' }],
      residence: {
        prStatus: 'valid',
        prConditionsFulfilled: true,
        prDays: { credits: [], exclusions: [] },
        humanitarianRelief: 'none',
      },
    },
  };
  expect(
    machine.run(draft, 'zh-CN', today).columns[0].pathways[0],
  ).toMatchObject({
    id: 'CA-RESIDENCY',
    status: 'FUTURE',
    dates: [
      {
        type: 'obligationMet',
        date: '2027-06-01',
        label: t('ca.result.earliest'),
        writeBack: false,
        blockedBy: [],
      },
    ],
  });
});

test('a citizen short circuit names its source', () => {
  const result = machine.run(
    {
      ...create(),
      goals: ['CA-CITIZENSHIP'],
      answers: { citizenshipStatus: 'citizen' },
    },
    'en',
    today,
  );
  expect(result.columns).toEqual([]);
  expect(result.shortCircuit).toMatchObject({
    reason: 'CANADIAN_CITIZENSHIP_STATUS',
    sources: [
      {
        srcId: 'SRC-260',
        locator: 'Citizenship Act s.3',
        url: sourceUrls['SRC-260'],
        kind: 'official',
      },
    ],
  });
});

test('stored drafts restore intact, partly or not at all, listing dropped answers', () => {
  const draft: CanadaDraft = {
    ...create(['CA-CITIZENSHIP']),
    step: 1,
    answers: {
      trips: [{ departed: '2024-01-01', returned: '2024-02-01' }],
      residence: { prStatus: 'valid' },
    },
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
      answers: {
        trips: [{ departed: 1 }, 'x', { departed: '2024-03-01' }],
        residence: { prStatus: 'maybe', prConditionsFulfilled: true },
        federal: 'x',
      },
    },
  };
  expect(machine.decodeStoredDraft(damaged, today)).toEqual({
    status: 'partial',
    draft: {
      ...draft,
      simulationDate: today,
      answers: {
        trips: [{}, { departed: '2024-03-01' }],
        residence: { prConditionsFulfilled: true },
      },
    },
    // In questionnaire order.
    dropped: [
      'ca-simulationDate',
      'ca-residence-prStatus',
      'ca-trips-0-departed',
      'ca-trips-1',
      'ca-federal',
    ],
  });
  // A finished draft that fails a step it shows is reopened, not rejected.
  const finished = {
    ...stored,
    draft: { ...stored.draft, completed: true, answers: { trips: [{}] } },
  };
  expect(canadaModule.decodeDraft(finished.draft)).toBeUndefined();
  expect(machine.decodeStoredDraft(finished, today)).toMatchObject({
    status: 'partial',
    draft: { completed: false, answers: { trips: [{}] } },
    dropped: [],
  });
  for (const value of [
    null,
    draft,
    { country: 'jp', draft },
    { country: 'ca', draft: { ...draft, version: 2 } },
    { country: 'ca', draft: { ...draft, scope: ['CA-MADE-UP'] } },
    { country: 'ca', draft: { ...draft, scope: [] } },
    // Without a record of answers there is nothing to restore.
    { country: 'ca', draft: { version: 1 } },
    { country: 'ca', draft: { ...draft, answers: 'x' } },
  ])
    expect(machine.decodeStoredDraft(value, today)).toEqual({
      status: 'unreadable',
      dropped: [],
    });
});

// review206-1 problems 1, 2 and 5, risks 1–3.
test('a restored list, set, group or route answer whose every entry was dropped is unanswered', () => {
  const restore = (answers: object, extra: object = {}) =>
    machine.decodeStoredDraft(
      {
        country: 'ca',
        draft: {
          ...create(),
          goals: canadaGoals,
          answers,
          ...extra,
        },
      },
      today,
    );
  // Unreadable rows are not a confirmation that there are none.
  expect(
    restore({ trips: ['x'], family: { province: { sponsoredGroups: ['x'] } } }),
  ).toMatchObject({
    status: 'partial',
    draft: { answers: {} },
    dropped: ['ca-trips-0', 'ca-family-province-sponsoredGroups-0'],
  });
  expect(restore({ trips: [] }).draft?.answers).toEqual({ trips: [] });
  expect(
    restore({
      residence: {
        card: { kind: 'made-up' },
        taxYears: { '20x6': 'filed' },
        history: { convictions: ['2020-01-01', 5] },
      },
      federal: { applications: { 'CA-RESIDENCY': {} } },
    }),
  ).toMatchObject({
    draft: {
      answers: { residence: { history: { convictions: ['2020-01-01'] } } },
    },
    dropped: [
      'ca-residence-card-kind',
      'ca-residence-taxYears-20x6',
      'ca-residence-history-convictions-1',
      'ca-federal-applications-CA-RESIDENCY',
    ],
  });
  // A group that applies stays applying when its details are dropped.
  expect(
    restore({
      pnp: { ontario: { recentGraduate: { graduation: 1 } } },
    }).draft?.answers,
  ).toEqual({ pnp: { ontario: { recentGraduate: {} } } });
  // A scope fixes the goals: other goals are corrected and listed.
  expect(
    restore({}, { goals: ['CA-PNP'], scope: ['CA-CITIZENSHIP'] }),
  ).toMatchObject({
    status: 'partial',
    draft: { goals: ['CA-CITIZENSHIP'], scope: ['CA-CITIZENSHIP'] },
    dropped: ['ca-goals'],
  });
  // Repeated goals are read the same way strictly and leniently.
  expect(
    restore({ trips: ['x'] }, { goals: ['CA-PNP', 'CA-PNP'] }).dropped,
  ).toEqual(['ca-trips-0']);
  // Share links and the web's own drafts never carry a scope.
  expect(canadaModule.decodeDraft({ ...create(['CA-CITIZENSHIP']) })).toEqual({
    ...create(),
    goals: ['CA-CITIZENSHIP'],
  });
});

test('every step, section, question and option has its text in both languages', () => {
  const draft: CanadaDraft = {
    ...create(),
    goals: canadaGoals,
    answers: {
      trips: [{}] as never,
      residence: { history: { convictions: [''] } },
      federal: {
        members: [{}] as never,
        principal: { exam: { instructionExtension: { until: '' } } },
      },
      pnp: {
        stream: 'ontario-workforce',
        mode: 'enhanced',
        ontario: { recentGraduate: {} as never, work: [{}] as never },
      },
      quebec: { familyValues: [{}] as never },
      family: { quebec: true },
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
