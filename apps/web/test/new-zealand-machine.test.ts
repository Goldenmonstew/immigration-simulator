import { fileURLToPath } from 'node:url';
import { expect, test, vi } from 'vitest';
import { reached } from '../../../packages/engine/test/import-graph';
import { nzResidentParameters } from '@uk-immigration/policy-data/new-zealand';
import { t } from '../i18n';
import type { EditAction, Question, QuestionSection } from '../lib/machine';
import {
  nzGoals,
  nzStepDefinitions,
  type NzDraft,
  type NzPathwayId,
} from '../lib/new-zealand-draft';
import { newZealandMachine as machine } from '../lib/new-zealand-machine';
import { newZealandModule } from '../lib/new-zealand-module';
import { sourceUrls } from '../lib/sources';

const today = '2026-11-23';
const create = (scope?: NzPathwayId[]) => machine.createDraft({ today, scope });
const stepOf = (key: string) =>
  nzStepDefinitions.findIndex((item) => item.key === key);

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
  draft: NzDraft,
  key: string,
  locale: 'zh-CN' | 'en' = 'en',
) => machine.getQuestions(draft, stepOf(key), locale, today);

const edit = (draft: NzDraft, ...actions: EditAction[]) =>
  actions.reduce(
    (next, action) => machine.applyEdit(next, action, today),
    draft,
  );
const set = (
  id: string,
  value: Extract<EditAction, { type: 'set' }>['value'],
) => ({ type: 'set', id, value }) as const;

const prv = {
  australianPrvBasis: 'other',
  role: 'principal',
  conditions: 'none',
  deportationLiability: 'none',
  furtherPoliceEvidence: 'not-requested',
  otherCommitments: [] as never[],
} as const;
const citizenship = {
  fullCapacity: true,
  character: 'clear',
  foreignPoliceEvidence: 'not-requested',
  understandsResponsibilities: true,
  english: 'evidenced',
  residenceIntent: 'nz-or-realm',
  identityDocumentsAndWitness: true,
  oath: 'willing',
  presenceException: 'none',
  feeCategory: 'standard',
} as const;
const common: NonNullable<NzDraft['answers']['common']> = {
  requiredFeePaid: true,
  identityDocuments: true,
  character: 'clear',
  dependants: [],
  residenceFiling: {
    currentVisa: 'other-eligible-temporary-or-resident',
    statutoryBar: 'none',
    atImmigrationControlArea: false,
    hasOmittedRelationshipVisaDependant: false,
  },
};

// A resident since `granted` with every other answer ready, assessed for the
// permanent resident visa and citizenship.
function resident(
  granted = '2020-01-01',
  answers: { prv?: object; citizenship?: object } = {},
): NzDraft {
  return {
    ...create(),
    goals: ['prv', 'citizenship'],
    answers: {
      dateOfBirth: '1990-01-01',
      firstArrival: granted,
      residentVisa: { granted, category: 'general' },
      trips: [],
      resident: {
        travel: {
          currentlyInNz: true,
          restrictedEntry: false,
          firstEntryClass: 'standard',
        },
        prv: { ...prv, ...answers.prv },
        citizenship: { ...citizenship, ...answers.citizenship },
      },
      common,
    },
  };
}

// The machine runs in the iOS app's JavaScriptCore: no React, what-if,
// browser API or other country, and no URL or structuredClone.
test('the New Zealand machine imports only New Zealand and shared pure modules', () => {
  const { files, packages } = reached(
    fileURLToPath(new URL('..', import.meta.url)),
    'lib/new-zealand-machine.ts',
  );
  expect(packages).toEqual([
    '@uk-immigration/engine/new-zealand',
    '@uk-immigration/policy-data/new-zealand',
  ]);
  expect(files).toEqual([
    'i18n/countries/new-zealand-form.ts',
    'i18n/countries/new-zealand-game.ts',
    'i18n/countries/new-zealand.ts',
    'i18n/machine.ts',
    'lib/dates.ts',
    'lib/machine.ts',
    'lib/new-zealand-draft.ts',
    'lib/new-zealand-fields.ts',
    'lib/new-zealand-machine.ts',
    'lib/new-zealand-rule-sets.ts',
    'lib/source-link.ts',
    'lib/source-pages.ts',
    'lib/sources.ts',
  ]);
});

test('every function works without browser globals', () => {
  for (const name of ['window', 'URL', 'URLSearchParams', 'structuredClone'])
    vi.stubGlobal(name, undefined);
  try {
    let draft = create(['NZ-PRV']);
    draft = edit(draft, set('nz-dateOfBirth', '1990-01-01'));
    expect(machine.steps(draft, 'en', today)).not.toHaveLength(0);
    expect(machine.getQuestions(draft, 0, 'en', today)).not.toHaveLength(0);
    expect(machine.advance(draft, 'en', today).draft.step).toBe(
      stepOf('history'),
    );
    const result = machine.run(
      resident('2025-11-01', { prv: { conditions: 'outstanding' } }),
      'en',
      today,
    );
    expect(result.columns[0].pathways[0].checks[0].sources[0].url).toMatch(
      /^https:\/\//,
    );
    expect(result.columns[0].pathways[0].dates[0].type).toBe('timeOnly');
    const stored = machine.encodeStoredDraft(draft);
    expect(machine.decodeStoredDraft(stored, today).status).toBe('intact');
  } finally {
    vi.unstubAllGlobals();
  }
});

const keys = (draft: NzDraft) =>
  machine
    .steps(draft, 'en', today)
    .map(({ step }) => nzStepDefinitions[step].key);

test('scopes lock the pathways, ask no goal question and trim the steps and result', () => {
  expect(machine.scopes('zh-CN')).toHaveLength(10);
  expect(machine.scopes('zh-CN')[1]).toEqual({
    id: 'NZ-PRV',
    label: t('nz.goal.prv'),
  });
  expect(machine.scopes('en').map(({ id }) => id)).toEqual([
    'NZ-TRAVEL',
    'NZ-PRV',
    'NZ-CITIZENSHIP',
    'NZ-SMC',
    'NZ-GREEN-LIST',
    'NZ-SECTOR',
    'NZ-P7',
    'NZ-P8',
    'NZ-P9',
    'NZ-P10',
  ]);
  // The app's templates: skilled residence, permanent residence, citizenship.
  const skilled = create(['NZ-SMC', 'NZ-GREEN-LIST']);
  expect(skilled).toEqual({
    version: 1,
    step: 0,
    completed: false,
    simulationDate: today,
    goals: ['smc', 'green'],
    answers: {},
    scope: ['NZ-SMC', 'NZ-GREEN-LIST'],
  });
  expect(keys(skilled)).toEqual([
    'basics',
    'job',
    'smc',
    'green',
    'filing',
    'health',
    'english',
    'family',
  ]);
  // Straight to Residence and Work to Residence are one engine pathway: the
  // tier is asked as usual.
  expect(
    find(questions(skilled, 'green'), 'nz-skilled-green-tier'),
  ).toMatchObject({ type: 'choice', state: 'unanswered' });
  expect(keys(create(['NZ-PRV']))).toEqual([
    'basics',
    'history',
    'travel',
    'prv',
    'filing',
    'health',
    'family',
  ]);
  expect(keys(create(['NZ-CITIZENSHIP']))).toEqual([
    'basics',
    'history',
    'travel',
    'prv',
    'citizenship',
    'filing',
  ]);
  // A scope is kept in questionnaire order; the app compares it as a set.
  const both = create(['NZ-CITIZENSHIP', 'NZ-PRV']);
  expect(both).toMatchObject({
    goals: ['prv', 'citizenship'],
    scope: ['NZ-PRV', 'NZ-CITIZENSHIP'],
  });
  expect(keys(both)).toContain('family');
  const pathways = (draft: NzDraft) =>
    machine.run(draft, 'en', today).columns[0].pathways.map(({ id }) => id);
  const filled = resident();
  expect(pathways({ ...filled, ...skilled, answers: filled.answers })).toEqual([
    'NZ-SMC',
    'NZ-GREEN-LIST',
  ]);
  expect(pathways({ ...filled, ...both, answers: filled.answers })).toEqual([
    'NZ-PRV',
    'NZ-CITIZENSHIP',
  ]);
  const citizen = { ...filled, ...create(['NZ-CITIZENSHIP']) };
  expect(pathways({ ...citizen, answers: filled.answers })).toEqual([
    'NZ-CITIZENSHIP',
  ]);
  // Without the goal question, the goals cannot change.
  const start = questions(both, 'basics');
  expect(find(start, 'nz-simulationDate')).toBeDefined();
  expect(find(start, 'nz-goals')).toBeUndefined();
  expect(edit(both, set('nz-goals', ['smc']))).toBe(both);
  // Steps outside the scope have no questions, errors or edits.
  const away = { ...both, step: stepOf('smc') };
  expect(machine.getQuestions(away, stepOf('smc'), 'en', today)).toEqual([]);
  expect(machine.validateStep(away, stepOf('smc'), 'en', today)).toEqual({});
  expect(edit(away, set('nz-skilled-smc-route', 'points'))).toBe(away);
  expect(() => create(['NZ-MADE-UP' as never])).toThrow();
  expect(() => create([])).toThrow();
});

test('steps give titles and hints, and move forward, back and to a step', () => {
  const draft = { ...create(), goals: ['citizenship' as const] };
  const steps = machine.steps(draft, 'zh-CN', today);
  expect(steps.map(({ title }) => title)).toEqual(
    ['basics', 'history', 'travel', 'prv', 'citizenship', 'filing'].map((key) =>
      t(`nz.step.${key}` as never),
    ),
  );
  // The first step starts with its hint, the assessment date and the goals.
  expect(steps[0]).toEqual({
    step: 0,
    title: t('nz.step.basics'),
    hint: t('nz.form.basicsHint'),
    sections: [
      { id: 'scenario', collapsible: false },
      { id: 'basics-0', collapsible: false },
    ],
  });
  expect(steps[1].sections).toEqual([
    { id: 'history-0', collapsible: false },
    { id: 'history-1', collapsible: false },
  ]);
  // An answer group such as English can be left blank.
  expect(
    machine
      .steps({ ...draft, goals: ['smc'] }, 'zh-CN', today)
      .find(({ step }) => step === stepOf('english'))?.sections,
  ).toEqual([
    {
      id: 'english-0',
      hint: t('nz.form.optionalGroup'),
      collapsible: false,
    },
    { id: 'english-1', collapsible: false },
  ]);

  const blank = { ...draft, goals: [], simulationDate: '' };
  expect(machine.advance(blank, 'zh-CN', today)).toEqual({
    draft: blank,
    errors: {
      'nz-simulationDate': t('nz.error.date'),
      'nz-goals': t('nz.form.goalError'),
    },
    done: false,
  });
  const second = machine.advance(draft, 'en', today);
  expect(second).toEqual({
    draft: { ...draft, step: stepOf('history') },
    errors: {},
    done: false,
  });
  expect(machine.back(second.draft, today).step).toBe(0);
  expect(machine.back(draft, today)).toBe(draft);
  expect(machine.goTo(draft, stepOf('filing'), today).step).toBe(
    stepOf('filing'),
  );
  // Not a step this draft shows.
  expect(machine.goTo(draft, stepOf('smc'), today)).toBe(draft);

  // The last step checks every earlier step again.
  const last = {
    ...draft,
    step: stepOf('filing'),
    answers: { trips: [{ departed: '2024-02-10', returned: '2024-01-10' }] },
  };
  expect(machine.advance(last, 'en', today)).toEqual({
    draft: { ...last, step: stepOf('history') },
    errors: { 'nz-trips-0-returned': t('nz.error.order', 'en') },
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
  const draft: NzDraft = {
    ...create(),
    goals: ['prv', 'smc', 'parent', 'religious'],
    simulationDate: today,
    answers: {
      residentVisa: { granted: '2020-01-01' } as never,
      trips: [],
      resident: {
        travel: {
          currentlyInNz: true,
          firstResidentEntry: null,
          parentFirstEntry: { deadline: '2027-01-01' },
        },
        prv: {
          role: 'principal',
          otherCommitments: ['tax', 'base'],
          // Answered for the window to 2026-10-23.
          taxResidenceConfirmedForWholePeriod: true,
          taxResidencePeriodEnd: '2026-10-23',
          includedFamilyDaysInTwoYears: [],
        },
      },
      skilled: {
        job: { occupationCode: '261313' },
        smc: { registrationPoints: 0 },
      },
      family: {
        religious: { offerYears: 'indefinite' },
        parent: {
          sponsors: [{ nzDaysInEachPriorYear: [185, null] as never }],
          applicantEnglish: {
            method: 'test',
            skills: [7, null, null, null],
          } as never,
        },
      },
      common: {
        english: {
          method: 'test',
          test: 'oet',
          grades: ['B', null, null, null] as never,
        },
      },
    },
  };
  const start = questions(draft, 'basics');
  expect(find(start, 'nz-simulationDate')).toMatchObject({
    type: 'date',
    label: t('nz.f.simulationDate', 'en'),
    required: true,
    value: today,
    max: '9999-12-31',
    state: 'answered',
  });
  const goals = find(start, 'nz-goals');
  expect(goals).toMatchObject({
    type: 'multiChoice',
    label: t('nz.goal.legend', 'en'),
    required: true,
    value: ['prv', 'smc', 'parent', 'religious'],
    state: 'answered',
  });
  expect(goals?.type === 'multiChoice' && goals.options[0]).toEqual({
    value: 'travel',
    label: t('nz.goal.travel', 'en'),
    group: t('nz.goal.resident', 'en'),
  });
  expect(goals?.type === 'multiChoice' && goals.canConfirmNone).toBeUndefined();

  const history = questions(draft, 'history');
  // A group with required answers says they apply once any is given.
  expect(find(history, 'nz-residentVisa')).toMatchObject({
    type: 'group',
    label: t('nz.f.residentVisa', 'en'),
    hint: t('nz.form.optionalGroup', 'en'),
    state: 'answered',
  });
  expect(find(history, 'nz-residentVisa-category')).toMatchObject({
    type: 'choice',
    required: true,
    state: 'unanswered',
    error: t('nz.form.required', 'en'),
  });
  expect(find(history, 'nz-trips')).toMatchObject({
    type: 'list',
    hint: t('nz.h.trips', 'en'),
    rows: [],
    canConfirmNone: true,
    state: 'none',
  });
  expect(find(history, 'nz-resident-travel-currentlyInNz')).toMatchObject({
    type: 'boolean',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
    ],
    value: 'yes',
    state: 'answered',
  });
  // A date or a fixed answer: "not yet" is chosen.
  expect(find(history, 'nz-resident-travel-firstResidentEntry')).toEqual({
    id: 'nz-resident-travel-firstResidentEntry',
    label: t('nz.f.firstResidentEntry', 'en'),
    required: false,
    hint: t('nz.h.firstResidentEntry', 'en'),
    type: 'date',
    max: '9999-12-31',
    value: 'not-yet',
    alternatives: [
      {
        value: 'not-yet',
        label: t('nz.form.alternative.firstResidentEntry', 'en'),
      },
    ],
    state: 'answered',
  });
  expect(find(history, 'nz-resident-travel-parentFirstEntry')).toMatchObject({
    type: 'date',
    value: '2027-01-01',
    alternatives: [{ value: 'completed' }],
  });

  const evidence = questions(draft, 'prv');
  // "None of these" can be confirmed for the claimed commitments.
  expect(find(evidence, 'nz-resident-prv-otherCommitments')).toMatchObject({
    type: 'multiChoice',
    value: ['tax', 'base'],
    canConfirmNone: true,
    state: 'answered',
  });
  // An answer for an earlier window asks to be confirmed for this one.
  expect(
    find(evidence, 'nz-resident-prv-taxResidenceConfirmedForWholePeriod'),
  ).toMatchObject({
    type: 'boolean',
    value: 'yes',
    windowNotice: t('nz.form.previousWindow', 'en').replace(
      '{date}',
      '2026-10-23',
    ),
  });
  // A value list that can be confirmed empty.
  expect(
    find(evidence, 'nz-resident-prv-includedFamilyDaysInTwoYears'),
  ).toMatchObject({
    type: 'list',
    rowType: 'number',
    rows: [],
    canConfirmNone: true,
    state: 'none',
  });

  expect(
    find(questions(draft, 'job'), 'nz-skilled-job-occupationCode'),
  ).toMatchObject({ type: 'text', value: '261313', state: 'answered' });
  // Number options read back as their text.
  const points = find(
    questions(draft, 'smc'),
    'nz-skilled-smc-registrationPoints',
  );
  expect(points).toMatchObject({
    type: 'choice',
    value: '0',
    state: 'answered',
  });
  expect(points?.type === 'choice' && points.options[1]).toEqual({
    value: '3',
    label: t('nz.o.regPoints.3', 'en'),
  });

  // Months that are counted on to a date have a limit.
  const working: NzDraft = {
    ...draft,
    goals: ['sector'],
    answers: {
      skilled: {
        sector: {
          category: 'care',
          periods: [{ kind: 'care', monthsInWindow: 24 }],
        },
      },
    },
  };
  expect(
    find(
      questions(working, 'sector'),
      'nz-skilled-sector-periods-0-monthsInWindow',
    ),
  ).toMatchObject({ type: 'number', min: 0, max: 1800, value: 24 });

  const parent = questions(draft, 'parent');
  // Yearly values cannot be confirmed empty.
  expect(
    find(parent, 'nz-family-parent-sponsors-0-nzDaysInEachPriorYear'),
  ).toMatchObject({
    type: 'list',
    rowType: 'number',
    canConfirmNone: false,
    state: 'answered',
    rows: [
      {
        id: 'nz-family-parent-sponsors-0-nzDaysInEachPriorYear-0',
        label: t('nz.form.value', 'en').replace('{n}', '1'),
        type: 'number',
        value: 185,
        state: 'answered',
      },
      {
        id: 'nz-family-parent-sponsors-0-nzDaysInEachPriorYear-1',
        type: 'number',
        state: 'unanswered',
      },
    ],
  });
  // Four test scores, numbers or OET grades.
  expect(
    find(parent, 'nz-family-parent-applicantEnglish-skills'),
  ).toMatchObject({
    type: 'set',
    state: 'answered',
    children: [
      { label: t('nz.form.skill.0', 'en'), type: 'number', value: 7 },
      { type: 'number', state: 'unanswered' },
      {},
      {},
    ],
  });
  expect(
    find(questions(draft, 'religious'), 'nz-family-religious-offerYears'),
  ).toMatchObject({
    type: 'number',
    value: 'indefinite',
    alternatives: [{ value: 'indefinite' }],
    state: 'answered',
  });
  const grades = find(questions(draft, 'english'), 'nz-common-english-grades');
  expect(grades).toMatchObject({
    type: 'set',
    error: t('nz.form.tupleError', 'en'),
    children: [{ type: 'choice', value: 'B' }, { state: 'unanswered' }, {}, {}],
  });
  expect(
    grades?.type === 'set' &&
      grades.children[0].type === 'choice' &&
      grades.children[0].options.map(({ value }) => value),
  ).toEqual(['A', 'B', 'C+', 'C', 'D', 'E']);
});

test('the location answers that disagree with the trips are noted after the questions that ask them', () => {
  const draft: NzDraft = {
    ...resident(),
    goals: ['prv'],
    answers: {
      ...resident().answers,
      trips: [{ departed: '2026-11-03', returned: '2026-12-02' }],
    },
  };
  const notice = `${t('nz.warning.inNzDuringTrip', 'en')} ${t('nz.warning.locationPriority', 'en')}`;
  expect(questions(draft, 'history').map((section) => section.notice)).toEqual([
    undefined,
    notice,
  ]);
  expect(
    machine.getQuestions(draft, stepOf('history'), 'zh-CN', today)[1].notice,
  ).toBe(
    `${t('nz.warning.inNzDuringTrip')} ${t('nz.warning.locationPriority')}`,
  );
  expect(questions(resident(), 'history')[1].notice).toBeUndefined();
});

test('edits write answers back, drop hidden answers and leave unknown questions alone', () => {
  const draft: NzDraft = {
    ...create(),
    completed: true,
    goals: ['prv', 'smc', 'religious'],
  };
  const typed = edit(draft, set('nz-skilled-job-occupationCode', ' 261313 '));
  expect(typed.completed).toBe(false);
  expect(typed.answers.skilled?.job?.occupationCode).toBe('261313');
  // Clearing the only answer leaves the question's record empty, which the
  // engine reads as unanswered.
  expect(
    edit(typed, set('nz-skilled-job-occupationCode', '  ')).answers,
  ).toEqual({ skilled: { job: {} } });
  expect(
    edit(draft, set('nz-resident-travel-currentlyInNz', 'no')).answers.resident
      ?.travel,
  ).toEqual({ currentlyInNz: false });
  expect(
    edit(draft, set('nz-skilled-job-hourlyPay', '37.5')).answers.skilled?.job
      ?.hourlyPay,
  ).toBe(37.5);
  // Number options are stored as numbers, zero included.
  expect(
    edit(draft, set('nz-skilled-smc-registrationPoints', '0')).answers.skilled
      ?.smc?.registrationPoints,
  ).toBe(0);
  // Clearing the method drops the test answers it showed, and the group.
  const english = edit(
    draft,
    set('nz-common-english-method', 'test'),
    set('nz-common-english-test', 'ielts'),
    set('nz-common-english-score', 7),
  );
  expect(english.answers.common?.english).toEqual({
    method: 'test',
    test: 'ielts',
    score: 7,
  });
  expect(
    edit(english, set('nz-common-english-method', 'none')).answers.common
      ?.english,
  ).toEqual({ method: 'none' });
  expect(edit(english, set('nz-common-english-method', null)).answers).toEqual({
    common: { english: {} },
  });
  // Four scores: all blank is no answer.
  const scores = edit(
    draft,
    set('nz-common-english-method', 'test'),
    set('nz-common-english-grades-1', 'C+'),
  );
  expect(scores.answers.common?.english).toEqual({
    method: 'test',
    grades: [null, 'C+', null, null],
  });
  expect(
    edit(scores, set('nz-common-english-grades-1', '')).answers.common?.english,
  ).toEqual({ method: 'test' });
  // A date or a fixed answer.
  const entry = 'nz-resident-travel-firstResidentEntry';
  expect(edit(draft, set(entry, 'not-yet')).answers.resident?.travel).toEqual({
    firstResidentEntry: null,
  });
  expect(
    edit(draft, set(entry, 'not-yet'), set(entry, ' 2026-01-02 ')).answers
      .resident?.travel,
  ).toEqual({ firstResidentEntry: '2026-01-02' });
  expect(edit(draft, set(entry, 'not-yet'), set(entry, null)).answers).toEqual({
    resident: { travel: {} },
  });
  const parentEntry = 'nz-resident-travel-parentFirstEntry';
  expect(
    edit(draft, set(parentEntry, '2027-01-01')).answers.resident?.travel,
  ).toEqual({ parentFirstEntry: { deadline: '2027-01-01' } });
  expect(
    edit(draft, set(parentEntry, 'completed')).answers.resident?.travel,
  ).toEqual({ parentFirstEntry: 'completed' });
  const offer = 'nz-family-religious-offerYears';
  expect(edit(draft, set(offer, 'indefinite')).answers.family).toEqual({
    religious: { offerYears: 'indefinite' },
  });
  expect(edit(draft, set(offer, '5')).answers.family).toEqual({
    religious: { offerYears: 5 },
  });
  // Lists: add, edit, remove; removing the last row leaves the list
  // unanswered; "no records" only for a list without rows.
  const trips = edit(
    draft,
    { type: 'addRow', id: 'nz-trips' },
    set('nz-trips-0-departed', '2025-01-01'),
    { type: 'addRow', id: 'nz-trips' },
  );
  expect(trips.answers.trips).toEqual([{ departed: '2025-01-01' }, {}]);
  expect(
    edit(trips, { type: 'removeRow', id: 'nz-trips-0' }).answers.trips,
  ).toEqual([{}]);
  expect(
    edit(
      trips,
      { type: 'removeRow', id: 'nz-trips-0' },
      { type: 'removeRow', id: 'nz-trips-0' },
    ).answers,
  ).not.toHaveProperty('trips');
  expect(edit(trips, { type: 'confirmNone', id: 'nz-trips', none: true })).toBe(
    trips,
  );
  const none = edit(draft, { type: 'confirmNone', id: 'nz-trips', none: true });
  expect(none.answers.trips).toEqual([]);
  expect(
    edit(none, { type: 'confirmNone', id: 'nz-trips', none: false }).answers,
  ).not.toHaveProperty('trips');
  // Goals and the assessment date.
  expect(edit(draft, set('nz-goals', ['smc', 'prv'])).goals).toEqual([
    'prv',
    'smc',
  ]);
  expect(edit(draft, set('nz-goals', null)).goals).toEqual([]);
  expect(edit(draft, set('nz-goals', ['made-up']))).toBe(draft);
  expect(
    edit(draft, set('nz-simulationDate', ' 2026-01-02 ')).simulationDate,
  ).toBe('2026-01-02');
  // Unknown questions, hidden questions and values a question cannot take.
  for (const action of [
    set('nz-made-up', 'x'),
    set('nz-family-partner-goal', 'resident'),
    set('nz-skilled-smc-route', 'made-up'),
    set('nz-skilled-job-hourlyPay', 'forty'),
    set('nz-resident-travel-currentlyInNz', 'maybe'),
    { type: 'removeRow', id: 'nz-trips-0' },
    { type: 'confirmWindow', id: 'nz-resident-prv-role' },
    { type: 'switchGroup', id: 'nz-residentVisa', option: 'no' },
  ] as EditAction[])
    expect(edit(draft, action), action.id).toBe(draft);
});

test('value lists and "none of these" write back as the questionnaire did', () => {
  const draft: NzDraft = {
    ...create(),
    goals: ['prv', 'parent'],
    answers: {
      resident: { prv: { role: 'principal', otherCommitments: ['base'] } },
    },
  };
  const id = 'nz-resident-prv-includedFamilyDaysInTwoYears';
  const added = edit(draft, { type: 'addRow', id });
  expect(added.answers.resident?.prv?.includedFamilyDaysInTwoYears).toEqual([
    null,
  ]);
  // The window is the assessment date once a value is given.
  const typed = edit(added, set(`${id}-0`, '184'));
  expect(typed.answers.resident?.prv).toMatchObject({
    includedFamilyDaysInTwoYears: [184],
    includedFamilyDaysPeriodEnd: today,
  });
  expect(
    edit(typed, set(`${id}-0`, '')).answers.resident?.prv
      ?.includedFamilyDaysInTwoYears,
  ).toEqual([null]);
  const removed = edit(typed, { type: 'removeRow', id: `${id}-0` });
  expect(removed.answers.resident?.prv).not.toHaveProperty(
    'includedFamilyDaysInTwoYears',
  );
  const empty = edit(draft, { type: 'confirmNone', id, none: true });
  expect(empty.answers.resident?.prv?.includedFamilyDaysInTwoYears).toEqual([]);
  expect(
    edit(empty, { type: 'confirmNone', id, none: false }).answers.resident?.prv,
  ).not.toHaveProperty('includedFamilyDaysInTwoYears');
  // A yearly list cannot be confirmed empty.
  const sponsors = edit(draft, {
    type: 'addRow',
    id: 'nz-family-parent-sponsors',
  });
  const yearly = 'nz-family-parent-sponsors-0-nzDaysInEachPriorYear';
  expect(edit(sponsors, { type: 'confirmNone', id: yearly, none: true })).toBe(
    sponsors,
  );
  expect(
    edit(sponsors, { type: 'addRow', id: yearly }).answers.family?.parent
      ?.sponsors,
  ).toEqual([
    { nzDaysInEachPriorYear: [null], nzDaysInEachPriorYearPeriodEnd: today },
  ]);

  // "None of these" replaces any choice; options keep their order.
  const commitments = 'nz-resident-prv-otherCommitments';
  const chosen = edit(draft, set(commitments, ['base', 'tax']));
  expect(chosen.answers.resident?.prv?.otherCommitments).toEqual([
    'tax',
    'base',
  ]);
  const confirmed = edit(chosen, {
    type: 'confirmNone',
    id: commitments,
    none: true,
  });
  expect(confirmed.answers.resident?.prv?.otherCommitments).toEqual([]);
  expect(find(questions(confirmed, 'prv'), commitments)).toMatchObject({
    value: [],
    state: 'none',
  });
  expect(
    edit(confirmed, { type: 'confirmNone', id: commitments, none: false })
      .answers.resident?.prv,
  ).not.toHaveProperty('otherCommitments');
  // Unticking the last option leaves the question unanswered.
  expect(
    edit(chosen, set(commitments, [])).answers.resident?.prv,
  ).not.toHaveProperty('otherCommitments');
  expect(edit(chosen, set(commitments, ['made-up']))).toBe(chosen);
  // Answers for a commitment no longer claimed are hidden but kept.
  const base = edit(
    draft,
    set('nz-resident-prv-homePurchasedOn', '2021-01-01'),
    set(commitments, ['tax']),
  );
  expect(base.answers.resident?.prv).toMatchObject({
    otherCommitments: ['tax'],
    homePurchasedOn: '2021-01-01',
  });
  expect(
    find(questions(base, 'prv'), 'nz-resident-prv-homePurchasedOn'),
  ).toBeUndefined();
});

test('answers for an earlier window are kept per window and confirmed for the new one (RV2.5.5, RV2.5.20)', () => {
  const draft: NzDraft = {
    ...create(),
    goals: ['prv'],
    answers: {
      resident: {
        prv: {
          role: 'principal',
          otherCommitments: ['tax', 'base'],
          taxResidenceConfirmedForWholePeriod: true,
          taxResidencePeriodEnd: today,
          includedFamilyDaysInTwoYears: [184, 184],
          includedFamilyDaysPeriodEnd: today,
        },
      },
    },
  };
  const later = '2026-12-23';
  const tax = 'nz-resident-prv-taxResidenceConfirmedForWholePeriod';
  const days = 'nz-resident-prv-includedFamilyDaysInTwoYears';
  const moved = edit(draft, set('nz-simulationDate', later));
  expect(moved.answers).toEqual(draft.answers);
  const notice = t('nz.form.previousWindow', 'en').replace('{date}', today);
  expect(find(questions(moved, 'prv'), tax)?.windowNotice).toBe(notice);
  expect(find(questions(moved, 'prv'), days)?.windowNotice).toBe(notice);
  // A new answer for the new window keeps the earlier one apart.
  const answered = edit(moved, set(tax, 'no'));
  expect(answered.answers.resident?.prv).toMatchObject({
    taxResidenceConfirmedForWholePeriod: false,
    taxResidencePeriodEnd: later,
    taxResidenceConfirmedForWholePeriodByWindow: { [today]: true },
  });
  // Moving back restores the earlier window's answer.
  expect(
    edit(answered, set('nz-simulationDate', today)).answers.resident?.prv,
  ).toMatchObject({
    taxResidenceConfirmedForWholePeriod: true,
    taxResidencePeriodEnd: today,
    taxResidenceConfirmedForWholePeriodByWindow: { [later]: false },
  });
  // Editing part of a list keeps its window until it is confirmed.
  const edited = edit(moved, set(`${days}-0`, '160'));
  expect(edited.answers.resident?.prv).toMatchObject({
    includedFamilyDaysInTwoYears: [160, 184],
    includedFamilyDaysPeriodEnd: today,
  });
  expect(
    edit(edited, { type: 'confirmWindow', id: days }).answers.resident?.prv,
  ).toMatchObject({
    includedFamilyDaysInTwoYears: [160, 184],
    includedFamilyDaysPeriodEnd: later,
  });
  const confirmed = edit(moved, { type: 'confirmWindow', id: tax });
  expect(confirmed.answers.resident?.prv).toMatchObject({
    taxResidenceConfirmedForWholePeriod: true,
    taxResidencePeriodEnd: later,
  });
  expect(find(questions(confirmed, 'prv'), tax)).not.toHaveProperty(
    'windowNotice',
  );
  // Confirming applies only to an answer for another window.
  expect(edit(confirmed, { type: 'confirmWindow', id: tax })).toBe(confirmed);
});

test('a later same-day departure is answered for its departure day', () => {
  const day = '2026-05-01';
  const other = '2026-06-01';
  const draft: NzDraft = {
    ...create(),
    goals: ['prv'],
    answers: {
      trips: [{ departed: day, returned: day }, { departed: day }],
    },
  };
  const question = 'nz-trips-1-laterSameDayDeparture';
  const shown = (input: NzDraft) => find(questions(input, 'history'), question);
  expect(shown(draft)).toMatchObject({ type: 'boolean', state: 'unanswered' });
  const yes = edit(draft, set(question, 'yes'));
  expect(yes.answers.trips?.[1]).toEqual({
    departed: day,
    laterSameDayDeparture: { [day]: true },
  });
  // Moving both trips to another day reopens the question and keeps the
  // answer for the first day.
  const move = (input: NzDraft, date: string) =>
    edit(
      input,
      set('nz-trips-0-departed', date),
      set('nz-trips-0-returned', date),
      set('nz-trips-1-departed', date),
    );
  const moved = move(yes, other);
  expect(shown(moved)).toMatchObject({ state: 'unanswered' });
  expect(moved.answers.trips?.[1]).toEqual({
    departed: other,
    laterSameDayDeparture: { [day]: true },
  });
  const no = edit(moved, set(question, 'no'));
  expect(no.answers.trips?.[1].laterSameDayDeparture).toEqual({
    [day]: true,
    [other]: false,
  });
  expect(shown(move(no, day))).toMatchObject({ value: 'yes' });
  // An older answer saved without a day is bound to the saved departure.
  const legacy: NzDraft = {
    ...draft,
    answers: {
      trips: [
        { departed: day, returned: day },
        { departed: day, laterSameDayDeparture: true },
      ],
    },
  };
  expect(shown(legacy)).toMatchObject({ value: 'yes' });
  expect(move(legacy, other).answers.trips?.[1].laterSameDayDeparture).toEqual({
    [day]: true,
  });
});

test('validation messages follow the locale', () => {
  const draft = { ...create(), simulationDate: '2026-02-30' };
  expect(machine.validateStep(draft, 0, 'zh-CN', today)).toEqual({
    'nz-simulationDate': t('nz.error.date'),
    'nz-goals': t('nz.form.goalError'),
  });
  expect(machine.validateStep(draft, 0, 'en', today)).toEqual({
    'nz-simulationDate': t('nz.error.date', 'en'),
    'nz-goals': t('nz.form.goalError', 'en'),
  });
  // The web keeps the message keys.
  expect(newZealandModule.validateStep(draft)).toEqual({
    'nz-simulationDate': 'nz.error.date',
    'nz-goals': 'nz.form.goalError',
  });
});

test('active answers drop the step, completion and hidden answers, with sorted keys', () => {
  const draft: NzDraft = {
    ...resident(),
    step: 3,
    completed: true,
    goals: ['citizenship'],
    answers: {
      ...resident().answers,
      skilled: { job: { hourlyPay: 40 } },
    },
  };
  const active = machine.activeAnswers(draft) as {
    answers: NzDraft['answers'];
  };
  expect(Object.keys(active)).toEqual(['answers', 'goals', 'simulationDate']);
  expect(active).toMatchObject({
    goals: ['citizenship'],
    simulationDate: today,
  });
  // Citizenship reads only the fee from the filing step.
  expect(active.answers.common).toEqual({ requiredFeePaid: true });
  expect(active.answers).not.toHaveProperty('skilled');
  const reordered: NzDraft = {
    ...draft,
    step: 0,
    completed: false,
    answers: {
      common: draft.answers.common,
      resident: draft.answers.resident,
      trips: [],
      residentVisa: draft.answers.residentVisa,
      firstArrival: draft.answers.firstArrival,
      dateOfBirth: draft.answers.dateOfBirth,
    },
  };
  expect(JSON.stringify(machine.activeAnswers(reordered))).toBe(
    JSON.stringify(active),
  );
});

const pathway = (draft: NzDraft, id: string, locale: 'zh-CN' | 'en' = 'en') =>
  machine
    .run(draft, locale, today)
    .columns[0].pathways.find((item) => item.id === id)!;

test('the result gives the column status, typed dates and structured checks', () => {
  const draft = resident('2025-11-01');
  const result = machine.run(draft, 'zh-CN', today);
  expect(result.policyAsOf).toBe(
    newZealandModule.run(draft, 'zh-CN').policyAsOf,
  );
  expect(result.resultNotes).toEqual([]);
  expect(result.columns[0]).toMatchObject({
    id: 'nz.current-law',
    title: t('nz.policy.title'),
    ruleSet: { id: 'nz.current-law', kind: 'LAW', status: 'CURRENT_LAW' },
  });
  // Ready once the visa has been held 730 days (RV2.5).
  expect(pathway(draft, 'NZ-PRV', 'zh-CN')).toMatchObject({
    status: 'FUTURE',
    dates: [
      {
        type: 'filing',
        date: '2027-11-01',
        label: t('result.earliest'),
        writeBack: true,
        blockedBy: [],
      },
    ],
  });
  expect(pathway(draft, 'NZ-PRV').timeStatus).toBeUndefined();
  expect(pathway(resident(), 'NZ-PRV').dates).toEqual([
    {
      type: 'filing',
      date: today,
      label: t('result.earliest', 'en'),
      writeBack: true,
      blockedBy: [],
    },
  ]);
  const presence = pathway(draft, 'NZ-CITIZENSHIP').checks.find(
    ({ id }) => id === 'NZ-P3-1-PRESENCE',
  )!;
  expect(presence).toMatchObject({ kind: 'time', applicable: true });
  expect(presence.sources[0]).toEqual({
    srcId: 'SRC-070',
    locator: 's8(2)(b)(i)',
    url: sourceUrls['SRC-070'],
    kind: 'official',
  });
  // The machine presents what the web shows.
  for (const id of ['NZ-PRV', 'NZ-CITIZENSHIP']) {
    const web = newZealandModule
      .run(draft, 'zh-CN')
      .columns[0].pathways.find((item) => item.id === id)!;
    const shown = pathway(draft, id, 'zh-CN');
    expect(shown.timeStatus).toBe(web.timeStatus);
    expect(
      shown.checks.map(({ id, status, kind, explanation }) => [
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
  }
});

test('a time-only date is written back unless a structural barrier stands on that day', () => {
  // Conditions still to meet are not a barrier to a permanent resident visa
  // on that day; they are to citizenship (s8(3)).
  const conditions = resident('2025-11-01', {
    prv: { conditions: 'outstanding' },
  });
  expect(pathway(conditions, 'NZ-PRV')).toMatchObject({
    status: 'NOT_MET',
    timeStatus: 'FUTURE',
    dates: [
      {
        type: 'timeOnly',
        date: '2027-11-01',
        label: t('country.timeDate', 'en'),
        writeBack: true,
        blockedBy: [],
      },
    ],
  });
  expect(pathway(conditions, 'NZ-CITIZENSHIP').dates).toEqual([
    {
      type: 'timeOnly',
      date: '2030-06-29',
      label: t('country.timeDate', 'en'),
      writeBack: false,
      blockedBy: ['NZ-P3-1-STATUS'],
    },
  ]);
  // Deportation liability bars the application and its lodgement (RV2.1,
  // s71).
  expect(
    pathway(
      resident('2025-11-01', { prv: { deportationLiability: 'liable' } }),
      'NZ-PRV',
    ).dates[0],
  ).toMatchObject({
    writeBack: false,
    blockedBy: ['NZ-P2-5', 'NZ-RESIDENCE-FILING'],
  });
});

// Citizenship Act s9A: a non-custodial conviction bars a grant for three
// years, so the bar is judged on the date itself.
test('a barrier that ends before the time-only date does not block it', () => {
  const convicted = (on: string) =>
    pathway(
      resident('2024-01-01', {
        citizenship: { lastNonCustodialConvictionOn: on },
      }),
      'NZ-CITIZENSHIP',
    );
  expect(convicted('2026-01-01').dates).toEqual([
    {
      type: 'timeOnly',
      date: '2028-08-28',
      label: t('country.timeDate', 'en'),
      writeBack: false,
      blockedBy: ['NZ-P3-3'],
    },
  ]);
  const lapsed = convicted('2024-06-01');
  expect(lapsed.checks.find(({ id }) => id === 'NZ-P3-3')?.status).toBe(
    'NOT_MET',
  );
  expect(lapsed.dates[0]).toMatchObject({ writeBack: true, blockedBy: [] });
});

// agy214-1: the location answers speak for the assessment day. On the
// time-only date the listed trips say where the applicant is, as the
// projection assumes (in New Zealand apart from the trips entered), so a
// short trip under way today is not read as an absence when the travel
// conditions end (2027-10-31; RV1.5).
test('a listed trip under way on the assessment day does not block a later time-only date', () => {
  const away = (draft: NzDraft, filingFromOverseas?: boolean): NzDraft => ({
    ...draft,
    answers: {
      ...draft.answers,
      trips: [{ departed: '2026-11-01', returned: '2026-12-01' }],
      resident: {
        ...draft.answers.resident,
        travel: { ...draft.answers.resident?.travel, currentlyInNz: false },
      },
      common: {
        ...common,
        residenceFiling: { ...common.residenceFiling, filingFromOverseas },
      },
    },
  });
  const timeOnly = (date: string) => [
    {
      type: 'timeOnly',
      date,
      label: t('country.timeDate', 'en'),
      writeBack: true,
      blockedBy: [],
    },
  ];
  for (const overseas of [undefined, true]) {
    expect(
      pathway(away(resident('2025-11-01'), overseas), 'NZ-CITIZENSHIP').dates,
    ).toEqual(timeOnly('2030-06-29'));
    // A former resident's record is only read once the visa has expired.
    const former = resident('2025-11-01', {
      prv: { conditions: 'outstanding', formerResidentIssue: 'false-identity' },
    });
    expect(pathway(away(former, overseas), 'NZ-PRV').dates).toEqual(
      timeOnly('2027-11-01'),
    );
  }
});

// Task 222 (post-merge review of task 216, suggestion 2): the machine fills
// the commitment hint's dates from the parameters, for the principal and for
// a family member's own application.
// Task 224: under the travel goal alone every variation asks the Australian
// basis: it decides whether the visa is still valid (RV3.1; SRC-575), how a
// partner or secondment variation reads permanent residence (RV3.20.5,
// RV3.20.10) and when the Australian variation starts (RV3.20.1).
test('the Australian basis is asked for every variation under the travel goal alone', () => {
  const travelling = (travel: object): NzDraft => {
    const draft = resident('2020-01-01');
    return {
      ...draft,
      goals: ['travel'],
      answers: {
        ...draft.answers,
        resident: {
          ...draft.answers.resident,
          travel: { ...draft.answers.resident!.travel, ...travel },
        },
      },
    };
  };
  const id = 'nz-resident-prv-australianPrvBasis';
  for (const locale of ['zh-CN', 'en'] as const)
    for (const variationBasis of [
      'ordinary',
      'partner',
      'secondment',
      'australian',
    ]) {
      const question = find(
        questions(
          travelling({ action: 'variation', variationBasis }),
          'prv',
          locale,
        ),
        id,
      );
      expect(question, variationBasis).toMatchObject({
        type: 'choice',
        // Worded for both goals (review224-1).
        label:
          locale === 'en'
            ? 'Was the resident visa you are relying on issued on arrival as an Australian citizen or permanent resident?'
            : '你这次所依据的居民签证，是凭澳大利亚公民或永久居民身份到埠获发的吗？',
        hint: t('nz.h.australianPrvBasis', locale),
        value: 'other',
      });
      expect(question?.hint).toContain(
        locale === 'en'
          ? 'For a variation of travel conditions this also decides whether your visa is still valid (one issued on arrival ends when you leave unless its travel conditions were varied), whether you qualify for a permanent resident visa for the partner or secondment provisions, and when the period starts for the Australian variation.'
          : '申请变更旅行条件时，签证是否仍有效（到埠获发的签证离境即失效，除非旅行条件已获变更）、按公民伴侣或外派依据时是否符合永居条件、按澳大利亚依据时期限从哪天起算，也都按此判断。',
      );
    }
  for (const action of ['initial', 'subsequent'])
    expect(
      find(questions(travelling({ action }), 'prv'), id),
      action,
    ).toBeUndefined();
});

// Task 224 (Codex review224-2, problem 5): RV3.20.5(a)(i) needs the current
// resident visa to have been granted on the partnership, which one issued on
// arrival on an Australian basis was not (SRC-677 RV3.20.5; SRC-678
// R5.30.1). The question names the current visa and is not asked once the
// Australian basis says it was issued on arrival.
test('the sponsored partnership question names the current visa and is dropped for a visa issued on arrival', () => {
  const partner = (australianPrvBasis?: 'on-arrival' | 'other'): NzDraft => {
    const draft = resident('2020-01-01');
    return {
      ...draft,
      goals: ['travel'],
      answers: {
        ...draft.answers,
        resident: {
          ...draft.answers.resident,
          travel: {
            ...draft.answers.resident!.travel,
            action: 'variation',
            variationBasis: 'partner',
            sameOngoingSponsoredPartnership: true,
          },
          prv: { ...draft.answers.resident!.prv, australianPrvBasis },
        },
      },
    };
  };
  const id = 'nz-resident-travel-sameOngoingSponsoredPartnership';
  for (const locale of ['zh-CN', 'en'] as const)
    for (const basis of [undefined, 'other'] as const)
      expect(
        find(questions(partner(basis), 'travel', locale), id),
      ).toMatchObject({
        label:
          locale === 'en'
            ? 'Your current resident visa was granted on your partnership with this New Zealand citizen, and the partnership is ongoing'
            : '目前的居民签证是凭与这位新西兰公民的伴侣关系获批的，且关系仍在持续',
        hint:
          locale === 'en'
            ? 'A resident visa issued on arrival as an Australian citizen or permanent resident is not one. If you later answer that yours was issued that way, this answer no longer counts.'
            : '凭澳大利亚公民或永久居民身份到埠获发的居民签证不属于这种情形；后面答到埠获发时，这一题不再计入。',
      });
  expect(find(questions(partner('on-arrival'), 'travel'), id)).toBeUndefined();
  // The questions around it stay in place.
  expect(
    find(
      questions(partner('on-arrival'), 'travel'),
      'nz-resident-travel-genuineCohabitationMonths',
    ),
  ).toBeDefined();
});

// Task 224 (review224-4, coordinator addition): RV3.20.5(a)(i) asks about
// the current resident visa, RV4.20.1(a)(i) on re-application about the one
// that lapsed (SRC-677 RV3.20.5; SRC-230 RV4.20.1), so the question reads
// differently by action.
test('the sponsored partnership question names the visa the action reads', () => {
  const partner = (action: 'variation' | 'subsequent'): NzDraft => {
    const draft = resident('2020-01-01');
    return {
      ...draft,
      goals: ['travel'],
      answers: {
        ...draft.answers,
        resident: {
          ...draft.answers.resident,
          travel: {
            ...draft.answers.resident!.travel,
            action,
            variationBasis: 'partner',
          },
        },
      },
    };
  };
  const id = 'nz-resident-travel-sameOngoingSponsoredPartnership';
  for (const locale of ['zh-CN', 'en'] as const) {
    expect(
      find(questions(partner('variation'), 'travel', locale), id),
    ).toMatchObject({
      label:
        locale === 'en'
          ? 'Your current resident visa was granted on your partnership with this New Zealand citizen, and the partnership is ongoing'
          : '目前的居民签证是凭与这位新西兰公民的伴侣关系获批的，且关系仍在持续',
    });
    expect(
      find(questions(partner('subsequent'), 'travel', locale), id),
    ).toMatchObject({
      label:
        locale === 'en'
          ? 'The resident visa that lapsed was granted on your partnership with this New Zealand citizen, and the partnership is ongoing'
          : '失效的那张居民签证是凭与这位新西兰公民的伴侣关系获批的，且关系仍在持续',
      hint:
        locale === 'en'
          ? 'A resident visa issued on arrival as an Australian citizen or permanent resident is not one.'
          : '凭澳大利亚公民或永久居民身份到埠获发的居民签证不属于这种情形。',
    });
  }
});

// Circular 2026-41 (SRC-822): RV3.20.15–RV3.20.20 and RV4.20.15–RV4.20.20
// open on 30 May 2027 for an investment or business from before 30 November
// 2026. Each basis asks only its own questions.
test('task 256: an investment or business already held is a basis with its own questions', () => {
  const travelling = edit(
    { ...resident('2020-01-01'), goals: ['travel'] },
    set('nz-resident-travel-action', 'variation'),
  );
  const at = 'nz-resident-travel-';
  const own = {
    'held-investment': ['investmentMadeOn', 'investmentKeptToDate'],
    'held-business': [
      'businessAcquiredOn',
      'businessTradingMonths',
      'businessAccountsCertified',
    ],
  };
  for (const locale of ['zh-CN', 'en'] as const) {
    const basis = find(
      questions(travelling, 'travel', locale),
      at + 'variationBasis',
    );
    expect(basis).toMatchObject({
      options: expect.arrayContaining([
        {
          value: 'held-investment',
          label: locale === 'en' ? 'Investment already held' : '已在新西兰投资',
        },
        {
          value: 'held-business',
          label:
            locale === 'en' ? 'Business already held' : '已在新西兰经营企业',
        },
      ]),
      hint: expect.stringContaining(
        locale === 'en'
          ? 'open on 2027-05-30. If your resident visa was granted, and you had a qualifying investment or business, before 2026-11-30, you can apply for 24 months of travel conditions'
          : '自 2027-05-30 起可用：2026-11-30 前已获居民签证、并已有合格投资或企业的，可申请 24 个月旅行条件',
      ),
    });
    expect(basis!.hint).not.toContain('{');
  }
  for (const chosen of ['ordinary', 'held-investment', 'held-business']) {
    const draft = edit(travelling, set(at + 'variationBasis', chosen));
    for (const [basis, names] of Object.entries(own))
      for (const name of names)
        expect(
          !!find(questions(draft, 'travel'), at + name),
          `${chosen}: ${name}`,
        ).toBe(basis === chosen);
  }
  // Answers of a basis no longer chosen are dropped.
  const switched = edit(
    travelling,
    set(at + 'variationBasis', 'held-business'),
    set(at + 'businessTradingMonths', '12'),
    set(at + 'variationBasis', 'held-investment'),
  );
  expect(switched.answers.resident!.travel).not.toHaveProperty(
    'businessTradingMonths',
  );
});

// Circular 2026-40 (SRC-823): BN3.5 for applications from 24 November 2026.
test('task 256: an Active Investor Plus application is asked about unacceptable risk, investment conditions are not', () => {
  const at = 'nz-family-investment-active-';
  const applying = edit(
    { ...create(['NZ-P9']), simulationDate: '2026-11-24' },
    set('nz-family-investment-route', 'active'),
    set(at + 'goal', 'resident'),
    set(at + 'cleanFundsAndTransfer', 'accepted'),
    set(at + 'fitAndProper', 'accepted'),
  );
  for (const locale of ['zh-CN', 'en'] as const) {
    const ask = (name: string) =>
      find(questions(applying, 'investor', locale), at + name)!;
    expect(ask('unacceptableRisk')).toMatchObject({
      options: expect.arrayContaining([
        {
          value: 'none',
          label:
            locale === 'en'
              ? 'None of these, or applied before 2026-11-24'
              : '没有这些情形，或在 2026-11-24 前已递交申请',
        },
      ]),
      hint: expect.stringContaining('BN3.5(b)'),
    });
    expect(ask('cleanFundsAndTransfer').hint).toContain('BN8.10(f)');
  }
  const funds = (draft: NzDraft) =>
    pathway(draft, 'NZ-P9').checks.find(({ id }) => id === 'NZ-P9-1-FUNDS')!
      .status;
  expect(funds(applying)).toBe('UNKNOWN');
  const answered = edit(applying, set(at + 'unacceptableRisk', 'declined'));
  expect(funds(answered)).toBe('NOT_MET');
  expect(funds(edit(applying, set(at + 'unacceptableRisk', 'none')))).toBe(
    'MET',
  );
  const retaining = edit(answered, set(at + 'goal', 'investment-conditions'));
  expect(
    find(questions(retaining, 'investor'), at + 'unacceptableRisk'),
  ).toBeUndefined();
  expect(funds(retaining)).toBe('MET');
});

// Circulars 2026-40 and 2026-17 (SRC-823, SRC-824).
test.each(['zh-CN', 'en'] as const)(
  'task 256: the Business Investor questions say what counts as owning, hours and jobs (%s)',
  (locale) => {
    const at = 'nz-family-investment-business-';
    const draft = edit(
      create(['NZ-P9']),
      set('nz-family-investment-route', 'business'),
      { type: 'addRow', id: at + 'experience' },
    );
    const hint = (name: string) =>
      find(questions(draft, 'investor', locale), at + name)!.hint!;
    const en = locale === 'en';
    for (const [name, texts] of Object.entries({
      'experience-0-role': [
        en ? 'holding 25% or more of the business' : '持有该企业 25% 以上股权',
        'BD9.60',
        '2026-11-24',
      ],
      'experience-0-weeklyHours': [
        en ? '30 hours a week is full time' : '每周 30 小时算全职',
        'PD-672',
        '2026-11-24',
      ],
      'experience-0-fullTimeEmployees': ['BD2.25(a)(ii)'],
      targetAndDueDiligence: ['BD2.5(a)(viii)', 'BD9.85'],
      activeOwnershipMonths: [
        en ? 'held 25% or more' : '25% 以上股权、全职参与日常经营',
        'BI5',
      ],
      currentFte: ['BD9.35', 'BD6.1(a)(vii)'],
    }))
      for (const text of texts) expect(hint(name), name).toContain(text);
  },
);

// BD2.1(c), BD9.70 (SRC-825).
test('task 256: a Business Investor work visa is asked about unacceptable risk, the resident visa is not', () => {
  const at = 'nz-family-investment-business-';
  const work = edit(
    create(['NZ-P9']),
    set('nz-family-investment-route', 'business'),
    set(at + 'stage', 'work'),
  );
  for (const locale of ['zh-CN', 'en'] as const) {
    const en = locale === 'en';
    const asked = find(
      questions(work, 'investor', locale),
      at + 'unacceptableRisk',
    )!;
    expect(asked.label).toBe(
      en ? 'Unacceptable risk (BD9.70)' : '不可接受的风险（BD9.70）',
    );
    expect(asked).toMatchObject({
      options: expect.arrayContaining([
        {
          value: 'declined',
          label: en
            ? 'Offered by such a person, or INZ finds the risk unacceptable'
            : '商机由这类人提供，或 INZ 认为风险不可接受',
        },
      ]),
    });
    expect(asked.hint).toContain(en ? 'international reputation' : '国际声誉');
    expect(asked.hint).toContain('BD2.1(c)');
  }
  // It alone rules the work visa out, whatever else is unanswered.
  const visa = (draft: NzDraft) =>
    pathway(draft, 'NZ-P9').checks.find(({ id }) => id === 'NZ-P9-3-WORK')!;
  expect(visa(work).status).toBe('UNKNOWN');
  const declined = edit(work, set(at + 'unacceptableRisk', 'declined'));
  expect(visa(declined).status).toBe('NOT_MET');
  const residence = edit(declined, set(at + 'stage', 'residence'));
  expect(
    find(questions(residence, 'investor'), at + 'unacceptableRisk'),
  ).toBeUndefined();
  expect(visa(residence).explanation).not.toContain('BD9.70');
});

test('the commitment hint states the RV2.5 dates from the parameters', () => {
  const draft: NzDraft = {
    ...create(),
    goals: ['prv'],
    answers: {
      common: {
        dependants: [
          {
            relation: 'partner',
            prvApplication: { prv: { role: 'independent' } },
          },
        ],
      },
    },
  };
  const approvedBefore = nzResidentParameters.commitmentApprovedBefore.value;
  const suspendedFrom = nzResidentParameters.commitmentSuspendedFrom.value;
  for (const locale of ['zh-CN', 'en'] as const) {
    const text = t('nz.h.otherCommitments', locale);
    expect(text).toContain('{approvedBefore}');
    expect(text).toContain('{suspendedFrom}');
    for (const [key, id] of [
      ['prv', 'nz-resident-prv-otherCommitments'],
      ['family', 'nz-common-dependants-0-prvApplication-prv-otherCommitments'],
    ] as const) {
      const hint = find(questions(draft, key, locale), id)?.hint;
      expect(hint, id).toBe(
        text
          .replaceAll('{approvedBefore}', approvedBefore)
          .replaceAll('{suspendedFrom}', suspendedFrom),
      );
      expect(hint, id).not.toContain('{');
    }
  }
});

// agy214-1: the questionnaire asks only the principal for an Australian
// basis, so a partner granted residence in New Zealand in their own right
// keeps their own date in a joint application (RV1.20, RV2.5).
test('a joint permanent resident visa takes an independent partner’s own date', () => {
  const draft = resident('2025-11-01', { prv: { conditions: 'outstanding' } });
  draft.answers.common = {
    ...common,
    dependants: [
      {
        relation: 'partner',
        dateOfBirth: '1992-05-01',
        partnershipRequirementsMet: true,
        prvApplication: {
          firstArrival: '2026-03-01',
          residentVisa: { granted: '2026-03-01', category: 'general' },
          trips: [],
          travel: {
            currentlyInNz: true,
            restrictedEntry: false,
            firstEntryClass: 'standard',
          },
          prv: {
            role: 'independent',
            conditions: 'outstanding',
            otherCommitments: [],
          },
        },
      },
    ],
  };
  // 730 days on the partner's visa, after the principal's 2027-11-01.
  expect(pathway(draft, 'NZ-PRV')).toMatchObject({
    status: 'NOT_MET',
    timeStatus: 'FUTURE',
    dates: [
      {
        type: 'timeOnly',
        date: '2028-02-29',
        label: t('country.timeDate', 'en'),
        writeBack: true,
        blockedBy: [],
      },
    ],
  });
});

test('travel and investment-condition dates are shown but never written back', () => {
  const travel: NzDraft = {
    ...create(),
    goals: ['travel'],
    answers: {
      dateOfBirth: '1990-01-01',
      firstArrival: today,
      residentVisa: { granted: today, category: 'general' },
      trips: [],
      resident: {
        travel: {
          grantLocation: 'onshore',
          currentlyInNz: true,
          restrictedEntry: false,
          action: 'initial',
          passportCoversInitialConditions: true,
        },
      },
      common: { requiredFeePaid: true },
    },
  };
  expect(pathway(travel, 'NZ-TRAVEL', 'zh-CN')).toMatchObject({
    status: 'MET',
    dates: [
      {
        type: 'travel',
        date: today,
        label: t('nz.result.earliest'),
        writeBack: false,
        blockedBy: [],
      },
    ],
  });
  // Active Investor Plus conditions met after the resident visa (BN; SRC-244).
  const investor: NzDraft = {
    ...create(),
    goals: ['investor'],
    answers: {
      dateOfBirth: '1980-01-01',
      family: {
        investment: {
          route: 'active',
          active: {
            category: 'growth',
            goal: 'investment-conditions',
            nominatedFunds: 5_000_000,
            totalInvested: 5_000_000,
            qualifyingInvestments: 'accepted',
            qualifyingPhilanthropy: 0,
            cleanFundsAndTransfer: 'accepted',
            fitAndProper: 'accepted',
            approvalInPrinciple: '2023-01-01',
            allInvestmentsCompleted: '2023-03-01',
            transferEvidenceFiled: '2023-04-01',
            currentContactDetailsProvided: true,
            residentDaysDuringInvestment: 200,
            retainedHoldingsAndUpdatedAddress: true,
            interimEvidenceAndQuestionnaire: '2025-04-01',
            finalEvidenceAndQuestionnaire: '2026-04-01',
          },
        },
      },
      common: {
        requiredFeePaid: true,
        identityDocuments: true,
        character: 'clear',
        health: 'clear',
        dependants: [],
        levyBasis: 'ordinary',
        evidence: {
          medical: { issued: '2026-11-01', limited: false },
          xray: { issued: '2026-11-01' },
          pregnant: false,
          consecutiveMonthsInTbRiskCountries: 0,
          freshMedicalRequested: false,
          freshXrayRequested: false,
          policeCountriesComplete: true,
          police: [{ issued: '2026-11-01' }],
        },
      },
    },
  };
  expect(pathway(investor, 'NZ-P9', 'zh-CN')).toMatchObject({
    status: 'MET',
    dates: [
      {
        type: 'obligationMet',
        date: today,
        label: t('nz.result.earliest'),
        writeBack: false,
        blockedBy: [],
      },
    ],
  });
  // Applying for the resident visa itself is a filing.
  const applying = structuredClone(investor);
  applying.answers.family!.investment!.active!.goal = 'resident';
  expect(
    pathway(applying, 'NZ-P9').dates.map(({ type }) => type),
  ).not.toContain('obligationMet');
});

test('stored drafts restore intact, partly or not at all, listing dropped answers', () => {
  const draft: NzDraft = {
    ...create(['NZ-PRV']),
    step: stepOf('history'),
    answers: {
      trips: [{ departed: '2024-01-01', returned: '2024-02-01' }],
      resident: { prv: { role: 'principal' } },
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
      simulationDate: 20261123,
      answers: {
        trips: [{ departed: 1 }, 'x', { departed: '2024-03-01' }],
        residentVisa: 'x',
        resident: {
          travel: { currentlyInNz: 'yes', firstResidentEntry: null },
          prv: {
            role: 'boss',
            otherCommitments: ['tax', 'base', 'made-up'],
            includedFamilyDaysInTwoYears: [184, '160'],
            taxResidenceConfirmedForWholePeriod: true,
            taxResidencePeriodEnd: 'soon',
          },
        },
        common: { dependants: ['x'], convictions: 'none' },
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
        resident: { travel: { firstResidentEntry: null } },
      },
    },
    // In questionnaire order.
    dropped: [
      'nz-simulationDate',
      'nz-residentVisa',
      'nz-trips-0-departed',
      'nz-trips-1',
      'nz-resident-travel-currentlyInNz',
      'nz-resident-prv-role',
      'nz-resident-prv-otherCommitments',
      'nz-resident-prv-taxResidenceConfirmedForWholePeriod',
      'nz-resident-prv-includedFamilyDaysInTwoYears',
      'nz-common-convictions',
      'nz-common-dependants-0',
    ],
  });
  // A finished draft that fails a step it shows is reopened, not rejected.
  const finished = {
    ...stored,
    draft: { ...stored.draft, completed: true, answers: { trips: [{}] } },
  };
  expect(newZealandModule.decodeDraft(finished.draft)).toBeUndefined();
  expect(machine.decodeStoredDraft(finished, today)).toMatchObject({
    status: 'partial',
    draft: { completed: false, answers: { trips: [{}] } },
    dropped: [],
  });
  // A scope fixes the goals: other goals are corrected and listed.
  expect(
    machine.decodeStoredDraft(
      { ...stored, draft: { ...stored.draft, goals: ['partner'] } },
      today,
    ),
  ).toMatchObject({
    status: 'partial',
    draft: { goals: ['prv'], scope: ['NZ-PRV'] },
    dropped: ['nz-goals'],
  });
  for (const value of [
    null,
    draft,
    { country: 'ca', draft },
    { country: 'nz', draft: { ...draft, version: 2 } },
    { country: 'nz', draft: { ...draft, scope: ['NZ-MADE-UP'] } },
    { country: 'nz', draft: { ...draft, scope: [] } },
    // Without a record of answers there is nothing to restore.
    { country: 'nz', draft: { version: 1 } },
    { country: 'nz', draft: { ...draft, answers: 'x' } },
  ])
    expect(machine.decodeStoredDraft(value, today)).toEqual({
      status: 'unreadable',
      dropped: [],
    });
  // Share links and the web's own drafts never carry a scope.
  expect(newZealandModule.decodeDraft(create(['NZ-PRV']))).toEqual({
    ...create(),
    goals: ['prv'],
  });
});

test('a restored list whose every row was dropped is unanswered, not confirmed empty', () => {
  const restore = (answers: object) =>
    machine.decodeStoredDraft(
      { country: 'nz', draft: { ...create(), goals: nzGoals, answers } },
      today,
    );
  expect(restore({ trips: ['x'], common: { convictions: [5] } })).toMatchObject(
    {
      status: 'partial',
      draft: { answers: {} },
      dropped: ['nz-trips-0', 'nz-common-convictions-0'],
    },
  );
  expect(restore({ trips: [] }).draft?.answers).toEqual({ trips: [] });
  // A group left without answers is unanswered too.
  expect(restore({ residentVisa: { category: 'x' } })).toMatchObject({
    draft: { answers: {} },
    dropped: ['nz-residentVisa-category'],
  });
});

// SRC-237 SR5.5(b)(i) at lodgement and SR5.15(c) for past work; SRC-238 says
// the same for care and transport.
test('the critical purpose option is the visitor visa with work conditions', () => {
  const draft: NzDraft = {
    ...create(),
    goals: nzGoals,
    answers: { skilled: { green: { periods: [{}] as never } } },
  };
  for (const [locale, text] of [
    ['zh-CN', '带工作条件的关键目的访客签证（critical purpose visitor visa）'],
    ['en', 'Critical purpose visitor visa with work conditions'],
  ] as const)
    for (const [key, id] of [
      ['filing', 'nz-common-residenceFiling-currentVisa'],
      ['green', 'nz-skilled-green-periods-0-visa'],
    ]) {
      const question = find(questions(draft, key, locale), id);
      expect(
        question && 'options' in question
          ? question.options?.find(
              ({ value }) => value === 'critical-purpose-work',
            )?.label
          : undefined,
        id,
      ).toBe(text);
    }
});

test('every step, section, question and option has its text in both languages', () => {
  const draft: NzDraft = {
    ...create(),
    goals: nzGoals,
    answers: {
      trips: [
        { departed: '2026-05-01', returned: '2026-05-01' },
        { departed: '2026-05-01' },
      ],
      resident: {
        travel: { currentlyInNz: true },
        prv: {
          otherCommitments: [
            'tax',
            'investment',
            'legacy-investment',
            'business',
            'base',
          ],
          australianPrvBasis: 'on-arrival',
          includedFamilyDaysInTwoYears: [184],
          taxResidenceConfirmedForWholePeriod: true,
          taxResidencePeriodEnd: '2026-01-01',
        },
        citizenship: {
          australianBasis: 'australian-citizen',
          presenceException: 'exceptional',
        },
      },
      skilled: {
        green: { periods: [{}] as never },
        sector: { category: 'transport' },
      },
      family: {
        parent: {
          children: [{}],
          sponsors: [{ nzDaysInEachPriorYear: [1] }],
          incomePeriods: [{}] as never,
          applicantEnglish: { method: 'test' } as never,
          partnerEnglish: { method: 'test' } as never,
        },
        investment: {
          route: 'business',
          business: { experience: [{}] as never },
        },
      },
      common: {
        english: { method: 'test' } as never,
        convictions: [{}] as never,
        evidence: { police: [{}] },
        residenceFiling: { dependentChildrenUnlawfullyInNz: [{}] },
        dependants: [
          {
            relation: 'partner',
            prvApplication: {
              trips: [{}] as never,
              prv: { role: 'independent' },
            },
          },
        ],
      },
    },
  };
  const texts = (question: Question): string[] => [
    question.label,
    ...(question.hint ? [question.hint] : []),
    ...(question.windowNotice ? [question.windowNotice] : []),
    ...('options' in question && question.options
      ? question.options.flatMap(({ label, group }) => [
          label,
          ...(group ? [group] : []),
        ])
      : []),
    ...(question.type === 'date' || question.type === 'number'
      ? (question.alternatives ?? []).map(({ label }) => label)
      : []),
    ...(question.type === 'group' || question.type === 'set'
      ? question.children.flatMap(texts)
      : question.type === 'list'
        ? question.rows.flatMap(texts)
        : []),
  ];
  for (const locale of ['zh-CN', 'en'] as const) {
    const steps = machine.steps(draft, locale, today);
    expect(steps).toHaveLength(nzStepDefinitions.length);
    for (const step of steps) {
      const shown = [
        step.title,
        ...(step.hint ? [step.hint] : []),
        ...machine
          .getQuestions(draft, step.step, locale, today)
          .flatMap((section) => [
            ...(section.title ? [section.title] : []),
            ...(section.hint ? [section.hint] : []),
            ...(section.notice ? [section.notice] : []),
            ...section.questions.flatMap(texts),
          ]),
      ];
      for (const text of shown) {
        expect(typeof text, `${locale} step ${step.step}`).toBe('string');
        expect(text.trim(), `${locale} step ${step.step}`).not.toBe('');
      }
      if (locale === 'en') expect(shown.join('\n')).not.toMatch(/[㐀-鿿]/);
    }
  }
});
