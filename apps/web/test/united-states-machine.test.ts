import { fileURLToPath } from 'node:url';
import { evaluateUnitedStatesFull } from '@uk-immigration/engine';
import {
  unitedStates2026_11,
  unitedStatesFull2026_11,
} from '@uk-immigration/policy-data';
import { expect, test, vi } from 'vitest';
import { reached } from '../../../packages/engine/test/import-graph';
import { t } from '../i18n';
import type { EditAction, Question, QuestionSection } from '../lib/machine';
import {
  unitedStatesRequest,
  validateUnitedStatesStep,
  type UsDraft,
} from '../lib/united-states-draft';
import { usPathways } from '../lib/united-states-fields';
import { unitedStatesMachine as machine } from '../lib/united-states-machine';
import { unitedStatesModule } from '../lib/united-states-module';

const today = '2026-12-22';
type Pathway = (typeof usPathways)[number];
const create = (pathway?: Pathway) =>
  machine.createDraft({ today, scope: pathway && [pathway] });
// An unscoped draft, as the web makes, with the pathway chosen.
const plain = (pathway: Pathway, answers: Partial<UsDraft> = {}): UsDraft => ({
  ...create(),
  pathway,
  ...answers,
});

function all(sections: QuestionSection[] | Question[]): Question[] {
  return (sections as (QuestionSection | Question)[]).flatMap(function walk(
    item: QuestionSection | Question,
  ): Question[] {
    if ('questions' in item) return item.questions.flatMap(walk);
    const inner =
      item.type === 'group' || item.type === 'set'
        ? item.children
        : item.type === 'list'
          ? item.rows
          : [];
    return [item, ...inner.flatMap(walk)];
  });
}
const find = (sections: QuestionSection[] | Question[], id: string) =>
  all(sections).find((question) => question.id === id);
const questions = (draft: UsDraft, step = draft.step, locale = 'en' as const) =>
  machine.getQuestions(draft, step, locale, today);
const question = (draft: UsDraft, step: number, id: string) =>
  find(questions(draft, step), id);
const edit = (draft: UsDraft, ...actions: EditAction[]) =>
  actions.reduce(
    (next, action) => machine.applyEdit(next, action, today),
    draft,
  );
const set = (id: string, value: string | number | null): EditAction => ({
  type: 'set',
  id,
  value,
});
// Every question a draft shows on every step, starred when required.
const shown = (draft: UsDraft) =>
  machine
    .steps(draft, 'en', today)
    .flatMap(({ step }) => all(questions(draft, step)))
    .map(({ id, required }) => (required ? `${id} *` : id));

// The machine runs in the iOS app's JavaScriptCore: no React, what-if,
// browser API or other country, and no URL or structuredClone.
test('the United States machine imports only its own and shared pure modules', () => {
  const { files, packages } = reached(
    fileURLToPath(new URL('..', import.meta.url)),
    'lib/united-states-machine.ts',
  );
  expect(packages).toEqual([
    '@uk-immigration/engine/united-states',
    '@uk-immigration/policy-data/united-states',
  ]);
  expect(files).toEqual([
    'i18n/countries/united-states-form.ts',
    'i18n/machine.ts',
    'lib/dates.ts',
    'lib/machine.ts',
    'lib/source-link.ts',
    'lib/source-pages.ts',
    'lib/sources.ts',
    'lib/united-states-draft.ts',
    'lib/united-states-fields.ts',
    'lib/united-states-machine.ts',
    'lib/united-states-rule-sets.ts',
  ]);
});

// The app's naturalization scope, filled in through edits with the other
// questions left blank, then finished.
function filled(pathway: Pathway, ...actions: EditAction[]) {
  let draft = edit(create(pathway), ...actions);
  for (let turn = 0; turn < 10; turn++) {
    const next = machine.advance(draft, 'en', today);
    expect(next.errors).toEqual({});
    draft = next.draft;
    if (next.done) return draft;
  }
  throw new Error('not finished');
}
const noTrips: EditAction = { type: 'confirmNone', id: 'us-trips', none: true };
const trip = (departed: string, returned: string): EditAction[] => [
  { type: 'addRow', id: 'us-trips' },
  set('us-trips-0-departed', departed),
  set('us-trips-0-returned', returned),
];
const resident = (stateFrom = '2024-01-01', trips: EditAction[] = [noTrips]) =>
  filled(
    'US-NATURALIZATION',
    set('us-dateOfBirth', '1990-05-01'),
    set('us-permanentResident', '2023-03-01'),
    set('us-stateResidenceFrom', stateFrom),
    ...trips,
  );
const spouse = (citizenSince = '2015-01-01') =>
  filled(
    'US-SPOUSE',
    set('us-dateOfBirth', '1990-05-01'),
    set('us-permanentResident', '2024-09-01'),
    set('us-marriage-married', '2023-06-01'),
    set('us-marriage-spouseCitizenSince', citizenSince),
    set('us-stateResidenceFrom', '2024-10-01'),
    noTrips,
  );
const pathwayOf = (draft: UsDraft, locale: 'zh-CN' | 'en' = 'en') =>
  machine.run(draft, locale, today).columns[0].pathways[0];
const dateOf = (draft: UsDraft, type: string) =>
  pathwayOf(draft).dates.find((date) => date.type === type);

test('every function works without browser globals', () => {
  for (const name of ['window', 'URL', 'URLSearchParams', 'structuredClone'])
    vi.stubGlobal(name, undefined);
  try {
    const draft = resident();
    expect(questions(draft, 1)).not.toHaveLength(0);
    expect(machine.steps(draft, 'zh-CN', today)).toHaveLength(5);
    expect(machine.validateStep(draft, 1, 'en', today)).toEqual({});
    expect(machine.advance(create('US-SPOUSE'), 'en', today).done).toBe(false);
    const result = machine.run(draft, 'en', today);
    expect(result.columns[0].pathways[0].checks[0].sources[0].url).toMatch(
      /^https:\/\//,
    );
    expect(machine.activeAnswers(draft)).toHaveProperty('goals');
    const stored = machine.encodeStoredDraft(draft);
    expect(machine.decodeStoredDraft(stored, today).status).toBe('intact');
  } finally {
    vi.unstubAllGlobals();
  }
});

// Answers that open more questions on every pathway.
const openers: Partial<UsDraft>[] = [
  {},
  {
    conditional: 'marriage',
    admission: { process: 'adjustment', adjustmentBasis: 'employment' },
    trips: [{ departed: '2025-01-10', returned: '2025-02-10' }],
    employment: { category: 'eb3', perm: 'certified' },
    family: { petitioner: 'citizen', relationship: 'spouse' },
    travel: { returnDocument: 'reentry-permit' },
    fees: { relief: 'waiver' },
    naturalization: { disability: { requested: true } },
  },
  {
    conditional: 'investor',
    admission: {
      process: 'consular',
      adjustmentBasis: 'family-preference',
      unlawfulDeparture: { leftOn: '2020-01-01', qualifyingDays: 200 },
    },
    employment: {
      category: 'eb5',
      investment: { regionalCenter: true, jobCreationPlan: {} },
    },
    humanitarian: { status: 'asylee' },
    conditions: { marriage: { filing: 'joint', spouseJoins: false } },
    travel: { returnDocument: 'sb1' },
  },
];

test('each scope is one pathway, asked as an unscoped draft with that pathway', () => {
  expect(() => create('US-MADE-UP' as never)).toThrow();
  expect(() => machine.createDraft({ today, scope: [] })).toThrow();
  expect(() =>
    machine.createDraft({ today, scope: ['US-SPOUSE', 'US-NATURALIZATION'] }),
  ).toThrow();
  expect(machine.scopes('zh-CN')).toEqual(
    usPathways.map((id) => ({ id, label: t(`us.option.${id}`) })),
  );
  expect(create('US-SPOUSE')).toEqual({
    version: 1,
    step: 0,
    completed: false,
    simulationDate: today,
    pathway: 'US-SPOUSE',
    scope: ['US-SPOUSE'],
  });
  for (const pathway of usPathways)
    openers.forEach((answers, index) => {
      const naturalization =
        pathway === 'US-NATURALIZATION' || pathway === 'US-SPOUSE';
      const web = shown(plain(pathway, answers));
      expect(web).toContain('us-pathway *');
      expect(web.includes('us-fees-hr1')).toBe(true);
      // Without the pathway question; naturalization also leaves out the
      // H.R. 1 fees and needs the district and trip dates.
      const expected = web
        .filter(
          (id) =>
            id !== 'us-pathway *' && !(naturalization && id === 'us-fees-hr1'),
        )
        .map((id) =>
          naturalization &&
          (id === 'us-trips' || id === 'us-stateResidenceFrom')
            ? `${id} *`
            : id,
        );
      expect(
        shown({ ...create(pathway), ...answers }),
        `${pathway} ${index}`,
      ).toEqual(expected);
    });
  // Without the question, the pathway cannot change.
  const scoped = create('US-SPOUSE');
  expect(edit(scoped, set('us-pathway', 'US-FAMILY'))).toBe(scoped);
  expect(edit(create(), set('us-pathway', 'US-FAMILY'))).toEqual({
    ...create(),
    pathway: 'US-FAMILY',
  });
});

test('steps give titles, hints and sections, and move forward, back and to a step', () => {
  const scoped = create('US-SPOUSE');
  const steps = machine.steps(scoped, 'zh-CN', today);
  expect(steps.map(({ step, title }) => [step, title])).toEqual([
    [0, t('us.step.start')],
    [1, t('us.step.status')],
    [3, t('us.step.naturalization')],
    [4, t('us.step.character')],
    [13, t('us.step.fees')],
  ]);
  // The first step's introduction is about choosing a pathway.
  expect(steps[0]).toEqual({
    step: 0,
    title: t('us.step.start'),
    sections: [{ id: 'scenario', collapsible: false }],
  });
  expect(steps[1]).toEqual({
    step: 1,
    title: t('us.step.status'),
    hint: t('us.intro.status'),
    sections: [
      { id: 'greenCard', title: t('us.section.greenCard'), collapsible: false },
      { id: 'trips', title: t('us.section.trips'), collapsible: false },
    ],
  });
  expect(steps[2].sections.map(({ id }) => id)).toEqual([
    'naturalization',
    'naturalization-naturalization',
    'spouse',
  ]);
  expect(steps[3].sections.map(({ id }) => id)).toEqual([
    'character-naturalization',
  ]);
  const family = plain('US-FAMILY', { admission: { process: 'adjustment' } });
  expect(machine.steps(family, 'en', today)[0]).toEqual({
    step: 0,
    title: t('us.step.start', 'en'),
    hint: t('us.intro.start', 'en'),
    sections: [
      { id: 'scenario', collapsible: false },
      { id: 'start-admission', collapsible: false },
    ],
  });
  expect(
    machine.steps(family, 'en', today).map(({ sections }) => sections[0].id),
  ).toEqual([
    'scenario',
    'trips',
    'family-family',
    'process-admission',
    'support-support',
    'admissibility-admission',
    'fees-fees',
  ]);

  expect(machine.advance(scoped, 'zh-CN', today)).toEqual({
    draft: scoped,
    errors: { 'us-dateOfBirth': t('us.error.required') },
    done: false,
  });
  const born = edit(scoped, set('us-dateOfBirth', '1990-05-01'));
  const second = machine.advance(born, 'en', today);
  expect(second).toEqual({
    draft: { ...born, step: 1 },
    errors: {},
    done: false,
  });
  expect(machine.back(second.draft, today).step).toBe(0);
  expect(machine.back(born, today)).toBe(born);
  expect(machine.goTo(born, 13, today).step).toBe(13);
  // Not a step this draft shows.
  expect(machine.goTo(born, 7, today)).toBe(born);
  // The last step checks every earlier step again.
  const last = { ...born, step: 13 };
  expect(machine.advance(last, 'en', today)).toEqual({
    draft: { ...last, step: 1 },
    errors: {
      'us-permanentResident': t('us.error.required', 'en'),
      'us-marriage-married': t('us.error.required', 'en'),
      'us-trips': t('us.error.required', 'en'),
    },
    done: false,
  });
  const finished = spouse();
  expect(finished).toMatchObject({ completed: true, step: 13 });
  expect(machine.resume(finished, today).step).toBe(0);
  expect(machine.resume(second.draft, today)).toBe(second.draft);
});

// 8 U.S.C. 1430(a) (SRC-079).
test('the question on the spouse’s citizenship says which years it means, and names the date asked before it', () => {
  const years = unitedStates2026_11.values.spouseYears.value;
  for (const locale of ['zh-CN', 'en'] as const) {
    const on = (step: number, id: string) =>
      find(
        machine.getQuestions(plain('US-SPOUSE'), step, locale, today),
        id,
      ) as Extract<Question, { type: 'boolean' | 'choice' }>;
    const { hint, options } = on(
      3,
      'us-naturalization-spouse-spouseCitizenRequiredPeriod',
    );
    for (const words of [
      'INA 319(a)',
      ...options.map(({ label }) => (locale === 'en' ? label : `“${label}”`)),
      `“${on(1, 'us-marriage-spouseCitizenSince').label}”`,
    ])
      expect(hint).toContain(words);
    expect(hint!.match(/\d+(?= 年| years)/g)).toEqual(
      Array(3).fill(String(years)),
    );
  }
});

test('naturalization says why it asks about crimes, party membership and Selective Service', () => {
  const { party, selective } = unitedStatesFull2026_11.values;
  for (const pathway of [
    'US-NATURALIZATION',
    'US-SPOUSE',
    'US-MILITARY',
  ] as const)
    for (const locale of ['zh-CN', 'en'] as const) {
      const asked = machine.getQuestions(plain(pathway), 4, locale, today);
      for (const [name, figures] of [
        ['statutoryPeriodCrime', []],
        ['party', [party.value.naturalizationYears, party.value.minimumAge]],
        [
          'selectiveService',
          [
            selective.value.startAge,
            selective.value.endAge,
            selective.value.automaticFrom,
          ],
        ],
      ] as const) {
        const hint = find(asked, `us-naturalization-${name}`)?.hint;
        expect(hint).toBe(t(`us.hint.${name}`, locale));
        for (const figure of figures)
          expect(hint).toMatch(new RegExp(`\\b${figure}\\b`));
      }
    }
  // The grounds of inadmissibility count other years, so they do not share it.
  const grounds = questions(
    plain('US-FAMILY', { admission: { process: 'adjustment' } }),
    12,
  );
  expect(find(grounds, 'us-admission-party')).toBeDefined();
  expect(find(grounds, 'us-admission-party')).not.toHaveProperty('hint');
  expect(find(grounds, 'us-admission-crime')?.hint).toBe(
    t('us.hint.crime', 'en'),
  );
});

// 8 CFR 313.3(c)(2), which applies to naturalization alone.
test('the party exceptions say whom two of them leave out, for naturalization only', () => {
  const member = {
    membership: 'former',
    exception: 'law',
  } as const;
  for (const locale of ['zh-CN', 'en'] as const) {
    const asked = (draft: UsDraft, step: number) =>
      machine.getQuestions(draft, step, locale, today);
    const hint = find(
      asked(
        plain('US-NATURALIZATION', { naturalization: { party: member } }),
        4,
      ),
      'us-naturalization-party-exception',
    )?.hint;
    for (const option of ['law', 'necessities'] as const)
      expect(hint).toContain(t(`us.option.${option}`, locale));
    expect(hint).toContain('8 CFR 313.3(c)(2)');
    expect(
      find(
        asked(
          plain('US-FAMILY', {
            admission: { process: 'adjustment', party: member },
          }),
          12,
        ),
        'us-admission-party-exception',
      ),
    ).not.toHaveProperty('hint');
  }
});

test('questions use the standard types with their labels, values and states', () => {
  const blankChoice = t('us.form.unknown', 'en');
  // The pathways, each with its description.
  const pathway = question(create(), 0, 'us-pathway')!;
  expect(pathway).toMatchObject({
    type: 'choice',
    label: t('us.field.pathway', 'en'),
    hint: t('us.hint.pathway', 'en'),
    required: true,
    blankLabel: t('us.form.choose', 'en'),
    state: 'unanswered',
  });
  expect(pathway.type === 'choice' && pathway.options[1]).toEqual({
    value: 'US-SPOUSE',
    label: t('us.option.US-SPOUSE', 'en'),
    description: t('us.option.US-SPOUSE.desc', 'en'),
  });
  const naturalization = plain('US-NATURALIZATION', {
    conditional: 'none',
    naturalization: {
      murderConviction: false,
      aggravatedFelonyConvictedOn: 'none',
    },
  });
  expect(
    question(naturalization, 4, 'us-naturalization-murderConviction'),
  ).toEqual({
    id: 'us-naturalization-murderConviction',
    label: t('us.field.murderConviction', 'en'),
    required: false,
    type: 'boolean',
    options: [
      { value: 'yes', label: t('form.yes', 'en') },
      { value: 'no', label: t('form.no', 'en') },
    ],
    blankLabel: blankChoice,
    value: 'no',
    state: 'answered',
  });
  // A shared option value with this question's wording.
  expect(question(naturalization, 1, 'us-conditional')).toMatchObject({
    type: 'choice',
    value: 'none',
    options: expect.arrayContaining([
      { value: 'none', label: t('us.option.regular', 'en') },
    ]),
  });
  expect(
    question(
      naturalization,
      4,
      'us-naturalization-aggravatedFelonyConvictedOn',
    ),
  ).toMatchObject({
    type: 'date',
    max: '9999-12-31',
    value: 'none',
    state: 'answered',
    alternatives: [
      { value: 'none', label: t('us.option.none', 'en') },
      { value: 'unclassified', label: t('us.option.unclassified', 'en') },
    ],
  });
  expect(
    question(naturalization, 4, 'us-naturalization-goodMoralCharacter'),
  ).toMatchObject({
    type: 'choice',
    options: [
      { value: 'cleared', label: t('us.review.cleared', 'en') },
      { value: 'barred', label: t('us.review.barred', 'en') },
      { value: 'pending', label: t('us.review.pending', 'en') },
    ],
    state: 'unanswered',
  });
  // A finding with a stated alternative.
  const humanitarian = plain('US-HUMANITARIAN');
  const waiver = question(humanitarian, 9, 'us-humanitarian-waiver')!;
  expect(
    waiver.type === 'choice' && waiver.options.map(({ value }) => value),
  ).toEqual(['cleared', 'barred', 'pending', 'not-needed']);
  expect(waiver.type === 'choice' && waiver.options[3].label).toBe(
    t('us.option.not-needed', 'en'),
  );

  const family = plain('US-FAMILY', {
    admission: {
      process: 'adjustment',
      visaAtFilingByMonth: [{ month: '2027-01', availability: 'available' }],
      otherInadmissibilityByGround: [{ ground: '6', finding: 'cleared' }],
      unlawfulDeparture: 'none',
    },
    family: { cspaAge: 'pending' },
  });
  expect(question(family, 7, 'us-family-cspaAge')).toMatchObject({
    type: 'number',
    integer: false,
    min: 0,
    max: 150,
    value: 'pending',
    state: 'answered',
    alternatives: [{ value: 'pending', label: t('us.option.pending', 'en') }],
  });
  expect(
    question(family, 10, 'us-admission-visaAtFilingByMonth-0-month'),
  ).toMatchObject({
    type: 'month',
    required: true,
    value: '2027-01',
  });
  expect(
    question(family, 12, 'us-admission-otherInadmissibilityByGround'),
  ).toMatchObject({
    type: 'list',
    canConfirmNone: true,
    state: 'answered',
    rows: [
      { id: 'us-admission-otherInadmissibilityByGround-0', type: 'group' },
    ],
  });
  expect(
    question(family, 12, 'us-admission-otherInadmissibilityByGround-0-ground'),
  ).toMatchObject({ type: 'text', required: true, value: '6' });
  const departure = question(family, 12, 'us-admission-unlawfulDeparture')!;
  expect(departure).toMatchObject({
    type: 'group',
    options: [
      { value: 'none', label: t('us.option.none', 'en') },
      { value: 'details', label: t('us.form.enterDetails', 'en') },
    ],
    value: 'none',
    children: [],
    state: 'answered',
  });

  const employment = plain('US-EMPLOYMENT', {
    admission: { process: 'consular' },
    employment: {
      category: 'eb3',
      wageYears: [{ year: 2025, netIncomeUsd: -100 }] as never,
      permRecruitment: { advertisementDates: ['2025-01-01', ''] },
    },
  });
  const wages = (name: string) =>
    question(employment, 8, `us-employment-wageYears-0-${name}`);
  // Net income can be negative: no minimum.
  expect(wages('netIncomeUsd')).toMatchObject({ type: 'number', value: -100 });
  expect(wages('netIncomeUsd')).not.toHaveProperty('min');
  expect(wages('paidUsd')).toMatchObject({ type: 'number', min: 0 });
  expect(wages('year')).toMatchObject({ integer: true, required: true });
  expect(
    question(employment, 8, 'us-employment-permRecruitment-advertisementDates'),
  ).toMatchObject({
    type: 'list',
    canConfirmNone: true,
    state: 'answered',
    rows: [
      {
        id: 'us-employment-permRecruitment-advertisementDates-0',
        type: 'date',
        value: '2025-01-01',
        state: 'answered',
      },
      {
        id: 'us-employment-permRecruitment-advertisementDates-1',
        type: 'date',
        state: 'unanswered',
      },
    ],
  });
  // Lists and groups follow the questions they show.
  const trips = question(create('US-NATURALIZATION'), 1, 'us-trips')!;
  expect(trips).toMatchObject({
    type: 'list',
    required: true,
    rows: [],
    canConfirmNone: true,
    state: 'unanswered',
  });
  expect(
    question({ ...create('US-NATURALIZATION'), trips: [] }, 1, 'us-trips')!
      .state,
  ).toBe('none');
  expect(
    question(
      plain('US-NATURALIZATION', { naturalization: { disability: {} } }),
      3,
      'us-naturalization-disability',
    )!.state,
  ).toBe('unanswered');
});

test('edits write answers back, clear blanks and leave hidden or unknown questions alone', () => {
  const draft = { ...create('US-SPOUSE'), completed: true };
  // Booleans, choices and findings.
  const yes = edit(draft, set('us-naturalization-murderConviction', 'yes'));
  expect(yes).toEqual({
    ...draft,
    completed: false,
    naturalization: { murderConviction: true },
  });
  // Clearing the last answer removes the record.
  expect(edit(yes, set('us-naturalization-murderConviction', null))).toEqual({
    ...draft,
    completed: false,
  });
  expect(
    edit(draft, set('us-naturalization-english', 'passed')).naturalization,
  ).toEqual({ english: 'passed' });
  expect(
    edit(draft, set('us-naturalization-lawfulAdmission', 'pending'))
      .naturalization,
  ).toEqual({ lawfulAdmission: 'pending' });
  // A nested section and its parent go when emptied.
  const married = edit(
    draft,
    set('us-naturalization-spouse-validMarriage', 'no'),
  );
  expect(married.naturalization).toEqual({ spouse: { validMarriage: false } });
  expect(
    edit(married, set('us-naturalization-spouse-validMarriage', '')),
  ).not.toHaveProperty('naturalization');
  // Dates, with or without alternatives, and numbers.
  expect(
    edit(draft, set('us-permanentResident', ' 2024-09-01 ')).permanentResident,
  ).toBe('2024-09-01');
  const felony = edit(
    draft,
    set('us-naturalization-aggravatedFelonyConvictedOn', 'unclassified'),
  );
  expect(felony.naturalization).toEqual({
    aggravatedFelonyConvictedOn: 'unclassified',
  });
  expect(
    edit(felony, set('us-naturalization-aggravatedFelonyConvictedOn', ''))
      .naturalization,
  ).toBeUndefined();
  expect(
    edit(draft, set('us-naturalization-civicsCorrect', '7')).naturalization,
  ).toEqual({ civicsCorrect: 7 });
  // A group's answers, and the group gone with its last one.
  const crime = edit(
    draft,
    set('us-naturalization-statutoryPeriodCrime-cimtCount', 2),
  );
  expect(crime.naturalization).toEqual({
    statutoryPeriodCrime: { cimtCount: 2 },
  });
  expect(
    edit(crime, set('us-naturalization-statutoryPeriodCrime-cimtCount', null)),
  ).not.toHaveProperty('naturalization');
  // Lists: rows added and removed, none confirmed and taken back.
  const row = edit(
    draft,
    { type: 'addRow', id: 'us-trips' },
    set('us-trips-0-departed', '2025-01-10'),
  );
  expect(row.trips).toEqual([{ departed: '2025-01-10' }]);
  expect(edit(row, { type: 'removeRow', id: 'us-trips-0' })).not.toHaveProperty(
    'trips',
  );
  expect(edit(row, { type: 'confirmNone', id: 'us-trips', none: true })).toBe(
    row,
  );
  const none = edit(draft, noTrips);
  expect(none.trips).toEqual([]);
  expect(
    edit(none, { type: 'confirmNone', id: 'us-trips', none: false }),
  ).not.toHaveProperty('trips');
  expect(
    edit(draft, { type: 'confirmNone', id: 'us-trips', none: false }),
  ).toBe(draft);

  // Months, text, date lists and a group with a stated answer.
  const family = plain('US-FAMILY', { admission: { process: 'adjustment' } });
  const month = edit(
    family,
    { type: 'addRow', id: 'us-admission-visaAtFilingByMonth' },
    set('us-admission-visaAtFilingByMonth-0-month', '2027-01'),
    { type: 'addRow', id: 'us-admission-otherInadmissibilityByGround' },
    set('us-admission-otherInadmissibilityByGround-0-ground', ' 6(C) '),
  );
  expect(month.admission).toEqual({
    process: 'adjustment',
    visaAtFilingByMonth: [{ month: '2027-01' }],
    otherInadmissibilityByGround: [{ ground: '6(C)' }],
  });
  expect(edit(family, set('us-family-cspaAge', 'pending')).family).toEqual({
    cspaAge: 'pending',
  });
  expect(edit(family, set('us-family-cspaAge', '17')).family).toEqual({
    cspaAge: 17,
  });
  const leftOn = edit(
    family,
    {
      type: 'switchGroup',
      id: 'us-admission-unlawfulDeparture',
      option: 'details',
    },
    set('us-admission-unlawfulDeparture-leftOn', '2020-01-01'),
  );
  expect(leftOn.admission?.unlawfulDeparture).toEqual({ leftOn: '2020-01-01' });
  // Choosing details again keeps them; clearing them leaves details.
  expect(
    edit(leftOn, {
      type: 'switchGroup',
      id: 'us-admission-unlawfulDeparture',
      option: 'details',
    }),
  ).toBe(leftOn);
  expect(
    edit(leftOn, set('us-admission-unlawfulDeparture-leftOn', null)).admission
      ?.unlawfulDeparture,
  ).toEqual({});
  expect(
    edit(leftOn, {
      type: 'switchGroup',
      id: 'us-admission-unlawfulDeparture',
      option: 'none',
    }).admission?.unlawfulDeparture,
  ).toBe('none');
  expect(
    edit(leftOn, {
      type: 'switchGroup',
      id: 'us-admission-unlawfulDeparture',
      option: null,
    }).admission,
  ).toEqual({ process: 'adjustment' });
  const employment = plain('US-EMPLOYMENT', {
    employment: { category: 'eb3' },
  });
  const dates = edit(
    employment,
    { type: 'addRow', id: 'us-employment-permRecruitment-advertisementDates' },
    { type: 'addRow', id: 'us-employment-permRecruitment-advertisementDates' },
    set('us-employment-permRecruitment-advertisementDates-1', '2025-02-01'),
  );
  expect(dates.employment?.permRecruitment).toEqual({
    advertisementDates: ['', '2025-02-01'],
  });
  expect(
    edit(
      dates,
      {
        type: 'removeRow',
        id: 'us-employment-permRecruitment-advertisementDates-0',
      },
      {
        type: 'removeRow',
        id: 'us-employment-permRecruitment-advertisementDates-0',
      },
    ).employment,
  ).toEqual({ category: 'eb3' });
  expect(edit(employment, set('us-employment-wageYears', null))).toBe(
    employment,
  );

  // The return-after-parole answer keeps its grant date.
  const granted = unitedStatesFull2026_11.values.hr1ParoleEffective.value;
  const parole = plain('US-FAMILY', {
    admission: { process: 'adjustment' },
    fees: { hr1: 'parole', paroleGrantedOn: granted },
  });
  const returned = edit(parole, set('us-fees-paroleAdjustmentReturn', 'yes'));
  expect(returned.fees).toEqual({
    hr1: 'parole',
    paroleGrantedOn: granted,
    paroleAdjustmentReturn: true,
    paroleAdjustmentReturnOn: granted,
  });
  expect(
    question(returned, 13, 'us-fees-paroleAdjustmentReturn'),
  ).toMatchObject({
    value: 'yes',
  });
  // Answered for another grant date, it shows as unanswered.
  expect(
    question(
      {
        ...returned,
        fees: { ...returned.fees, paroleGrantedOn: '2026-01-01' },
      },
      13,
      'us-fees-paroleAdjustmentReturn',
    )!.state,
  ).toBe('unanswered');
  expect(
    edit(returned, set('us-fees-paroleAdjustmentReturn', null)).fees,
  ).toEqual({ hr1: 'parole', paroleGrantedOn: granted });

  // Hidden or unknown questions and values a question does not take.
  for (const action of [
    set('us-fees-hr1', 'parole'),
    set('us-family-petitioner', 'citizen'),
    set('us-made-up', 'x'),
    set('us-naturalization-murderConviction', 'maybe'),
    set('us-naturalization-english', 'fluent'),
    set('us-naturalization-civicsCorrect', 'many'),
    set('us-naturalization-civicsCorrect', Number.NaN),
    { type: 'addRow', id: 'us-naturalization-murderConviction' },
    {
      type: 'switchGroup',
      id: 'us-naturalization-statutoryPeriodCrime',
      option: 'none',
    },
  ] as EditAction[])
    expect(edit(draft, action), JSON.stringify(action)).toBe(draft);
  expect(
    edit(family, {
      type: 'switchGroup',
      id: 'us-admission-unlawfulDeparture',
      option: 'never',
    }),
  ).toBe(family);
});

test('validation messages follow the locale and match the web’s keys', () => {
  const scoped = { ...create('US-NATURALIZATION'), step: 1 };
  expect(machine.validateStep(scoped, 1, 'zh-CN', today)).toEqual({
    'us-permanentResident': t('us.error.required'),
    'us-trips': t('us.error.required'),
  });
  expect(machine.validateStep(scoped, 3, 'en', today)).toEqual({
    'us-stateResidenceFrom': t('us.error.required', 'en'),
  });
  // A step the draft does not show has no errors.
  expect(machine.validateStep(scoped, 7, 'en', today)).toEqual({});
  expect(machine.getQuestions(scoped, 7, 'en', today)).toEqual([]);
  // The web does not need the trips or the district date.
  const web = plain('US-NATURALIZATION', { step: 1 });
  expect(validateUnitedStatesStep(web)).toEqual({
    'us-permanentResident': 'us.error.required',
  });
  // The consular decision date has its own wording.
  const consular = plain('US-FAMILY', {
    step: 10,
    admission: { process: 'consular', visaDecisionOn: '2027-02-30' },
  });
  expect(
    validateUnitedStatesStep(consular)['us-admission-visaDecisionOn'],
  ).toBe('us.error.visaDecisionDate');
  for (const locale of ['zh-CN', 'en'] as const) {
    expect(
      machine.validateStep(consular, 10, locale, today)[
        'us-admission-visaDecisionOn'
      ],
    ).toBe(t('us.error.visaDecisionDate', locale));
    expect(
      find(
        machine.getQuestions(consular, 10, locale, today),
        'us-admission-visaDecisionOn',
      )?.error,
    ).toBe(t('us.error.visaDecisionDate', locale));
  }
});

test('a cleared assessment date is kept blank and unanswered, and the draft still reads', () => {
  const draft = plain('US-NATURALIZATION', {
    dateOfBirth: '1990-05-01',
    permanentResident: '2023-03-01',
    trips: [],
  });
  const cleared = edit(draft, set('us-simulationDate', null));
  expect(cleared).toEqual({ ...draft, simulationDate: '' });
  expect(question(cleared, 0, 'us-simulationDate')!.state).toBe('unanswered');
  expect(machine.validateStep(cleared, 0, 'en', today)).toEqual({
    'us-simulationDate': t('us.error.required', 'en'),
  });
  // Saved and read back with every other answer, also by the web.
  const stored = JSON.parse(JSON.stringify(machine.encodeStoredDraft(cleared)));
  expect(machine.decodeStoredDraft(stored, today)).toEqual({
    status: 'intact',
    draft: cleared,
    dropped: [],
  });
  expect(unitedStatesModule.decodeDraft(stored.draft)).toEqual(cleared);
  // A finished draft still needs the date.
  expect(
    unitedStatesModule.decodeDraft({ ...cleared, completed: true }, true),
  ).toBeUndefined();
});

test('active answers drop the step, completion, pathway and hidden answers, with sorted keys', () => {
  const draft: UsDraft = {
    ...create('US-SPOUSE'),
    step: 3,
    permanentResident: '2024-09-01',
    dateOfBirth: '1990-05-01',
    trips: [],
    marriage: { married: '2023-06-01' },
    travel: { returnDocument: 'sb1' },
    fees: { hr1: 'parole', channel: 'paper' },
  };
  const active = machine.activeAnswers(draft);
  expect(active).toEqual({
    answers: {
      dateOfBirth: '1990-05-01',
      fees: { channel: 'paper' },
      marriage: { married: '2023-06-01' },
      permanentResident: '2024-09-01',
      trips: [],
    },
    goals: ['US-SPOUSE'],
    simulationDate: today,
  });
  expect(JSON.stringify(active)).toBe(
    '{"answers":{"dateOfBirth":"1990-05-01","fees":{"channel":"paper"},"marriage":{"married":"2023-06-01"},"permanentResident":"2024-09-01","trips":[]},"goals":["US-SPOUSE"],"simulationDate":"2026-12-22"}',
  );
  expect(
    machine.activeAnswers({ ...draft, step: 13, completed: true }),
  ).toEqual(active);
  expect(machine.activeAnswers(create())).toEqual({
    answers: {},
    goals: [],
    simulationDate: today,
  });
});

test('the app’s naturalization scopes give the date on time alone, written back', () => {
  const timeOnly = (draft: UsDraft) => dateOf(draft, 'timeOnly');
  expect(timeOnly(resident())).toEqual({
    type: 'timeOnly',
    date: '2027-12-02',
    label: t('country.timeDate', 'en'),
    writeBack: true,
    blockedBy: [],
  });
  expect(dateOf(resident(), 'filing')).toBeUndefined();
  expect(pathwayOf(resident()).timeStatus).toBe('FUTURE');
  // The district residence can be completed by the interview.
  expect(timeOnly(resident('2027-11-01'))).toMatchObject({
    date: '2027-12-02',
    writeBack: true,
  });
  expect(
    timeOnly(resident('2024-01-01', trip('2025-01-10', '2025-08-15')))?.date,
  ).toBe('2030-02-16');
  expect(
    timeOnly(resident('2024-01-01', trip('2024-01-10', '2025-02-15')))?.date,
  ).toBe('2029-08-19');
  expect(timeOnly(spouse())).toMatchObject({
    date: '2027-06-03',
    writeBack: true,
    blockedBy: [],
  });
  expect(machine.run(resident(), 'zh-CN', today).columns[0]).toMatchObject({
    id: 'us.current-law-2026-11',
    title: t('us.policy.title'),
    ruleSet: {
      id: 'us.current-law-2026-11',
      kind: 'LAW',
      status: 'CURRENT_LAW',
    },
  });
});

test('structural barriers on the date block writing it back', () => {
  const blocked = (draft: UsDraft, ...actions: EditAction[]) => {
    const date = dateOf(edit(draft, ...actions), 'timeOnly')!;
    expect(date.writeBack).toBe(!date.blockedBy.length);
    return date.blockedBy;
  };
  const base = resident();
  for (const [id, value, check] of [
    ['us-naturalization-removalProcess', 'final', 'US-C02-LAWFUL-LPR'],
    ['us-naturalization-goodMoralCharacter', 'barred', 'US-C06-GMC'],
    ['us-naturalization-murderConviction', 'yes', 'US-C07-PERMANENT-GMC-BARS'],
    [
      'us-naturalization-falseOralTestimony',
      'yes',
      'US-C08-STATUTORY-GMC-BARS',
    ],
    ['us-naturalization-constitutionalAttachment', 'no', 'US-C09-ATTACHMENT'],
    [
      'us-naturalization-warDesertionOrAlienageExemption',
      'barred',
      'US-C11-MILITARY-BARS',
    ],
  ])
    expect(blocked(base, set(id, value)), id).toEqual([check]);
  // Preparation and open answers do not block.
  expect(
    blocked(
      base,
      set('us-naturalization-english', 'failed'),
      set('us-naturalization-civics', 'failed'),
      set('us-naturalization-oath', 'refuses'),
      set('us-naturalization-selectiveService', 'required-unregistered'),
      set('us-naturalization-truthfulApplication', 'no'),
    ),
  ).toEqual([]);
  // Selective Service blocks only a confirmed knowing and wilful failure.
  const younger = edit(base, set('us-dateOfBirth', '2000-01-01'));
  const unregistered = set(
    'us-naturalization-selectiveService',
    'required-unregistered',
  );
  expect(blocked(younger, unregistered)).toEqual([]);
  expect(
    blocked(
      younger,
      unregistered,
      set('us-naturalization-selectiveNonWillful', 'barred'),
    ),
  ).toEqual(['US-C10-SELECTIVE-SERVICE']);
  // A current member of a totalitarian party without an exception is blocked.
  // For a former one the date waits for the ten years, so it is written back.
  const membership = 'us-naturalization-party-membership';
  const noException = set('us-naturalization-party-exception', 'none');
  const left = [
    set(membership, 'former'),
    set('us-naturalization-party-endedOn', '2018-06-01'),
  ];
  const leaving = [...left, noException];
  for (const draft of [base, spouse()]) {
    const member = set(membership, 'current');
    expect(blocked(draft, member, noException)).toEqual(['US-C09-ATTACHMENT']);
    // Once membership is answered, the date rests on the questions after it,
    // so while one is missing there is none to write back.
    for (const answers of [
      [member],
      [member, set('us-naturalization-party-exception', 'law')],
      [set(membership, 'former')],
      [set(membership, 'former'), noException],
      left,
      [...left, set('us-naturalization-party-exception', 'necessities')],
    ]) {
      const open = pathwayOf(edit(draft, ...answers));
      expect(open).toMatchObject({ status: 'UNKNOWN', dates: [] });
      expect(open).not.toHaveProperty('timeStatus');
    }
    expect(
      pathwayOf(edit(draft, ...left)).checks.find(
        ({ id }) => id === 'US-TIME-PARTY',
      ),
    ).toMatchObject({ kind: 'time', status: 'UNKNOWN' });
    // A date past the ten years since leaving stays.
    expect(
      dateOf(
        edit(
          draft,
          ...left,
          set('us-naturalization-party-endedOn', '2017-06-01'),
        ),
        'timeOnly',
      ),
    ).toEqual(dateOf(draft, 'timeOnly'));
    const former = edit(draft, ...leaving);
    expect(dateOf(former, 'timeOnly')).toMatchObject({
      date: '2028-06-02',
      writeBack: true,
      blockedBy: [],
    });
    expect(
      pathwayOf(former).checks.find(({ id }) => id === 'US-TIME-PARTY'),
    ).toMatchObject({ kind: 'time', status: 'NOT_MET' });
  }
  expect(dateOf(edit(ready('passed'), ...leaving), 'filing')).toMatchObject({
    date: '2028-06-02',
    writeBack: true,
    blockedBy: [],
  });
  expect(pathwayOf(edit(ready('passed'), ...left))).toMatchObject({
    status: 'UNKNOWN',
    dates: [],
  });
  expect(
    blocked(spouse(), set('us-naturalization-spouse-validMarriage', 'no')),
  ).toEqual(['US-C13-MARITAL-UNION']);
  const notThroughout = set(
    'us-naturalization-spouse-spouseCitizenRequiredPeriod',
    'no',
  );
  // A citizen since 2015 has the years by any date, so a "no" means
  // something else, such as citizenship lost, and stands.
  expect(dateOf(edit(spouse(), notThroughout), 'timeOnly')).toMatchObject({
    writeBack: false,
    blockedBy: ['US-C13-MARITAL-UNION'],
  });
  // The three years of a citizen since 2025 still run today. A "no" for the
  // period before today says just that and changes nothing.
  const recent = edit(spouse('2025-01-01'), notThroughout);
  expect(pathwayOf(recent)).toEqual(pathwayOf(spouse('2025-01-01')));
  expect(dateOf(recent, 'timeOnly')).toMatchObject({
    writeBack: true,
    blockedBy: [],
  });
  const withoutDate = edit(
    spouse(),
    set('us-marriage-spouseCitizenSince', null),
    notThroughout,
  );
  expect(dateOf(withoutDate, 'timeOnly')).toMatchObject({
    writeBack: false,
    blockedBy: ['US-C13-MARITAL-UNION'],
  });
});

// Every assessed filing condition met; the English test can still decide
// approval.
const ready = (english: 'passed' | 'failed'): UsDraft => ({
  ...resident(),
  naturalization: {
    lawfulAdmission: 'cleared',
    removalProcess: 'none',
    residenceThroughOath: true,
    english,
    civics: 'passed',
    disability: { requested: false },
    goodMoralCharacter: 'cleared',
    murderConviction: false,
    aggravatedFelonyConvictedOn: 'none',
    persecutionBar: false,
    statutoryPeriodCrime: {
      unclassifiedRecord: false,
      cimtCount: 0,
      convictionCount: 0,
      combinedSentenceMonths: 0,
      confinementDays: 0,
      controlledSubstance: 'none',
      duiCount: 0,
    },
    otherGmcBar: 'cleared',
    falseOralTestimony: false,
    benefitsAndSupport: 'clear',
    constitutionalAttachment: true,
    party: { membership: 'none' },
    selectiveService: 'registered',
    warDesertionOrAlienageExemption: 'cleared',
    oath: 'willing',
    titlesRenounced: true,
    truthfulApplication: true,
  },
  conditional: 'none',
  fees: { channel: 'online', relief: 'none' },
});

const naturalizationPaths = [
  'US-NATURALIZATION',
  'US-SPOUSE',
  'US-MILITARY',
] as const;
const character = (name: string) => `us-naturalization-${name}`;
const crimeId = character('statutoryPeriodCrime');
const characterIds = (draft: UsDraft) =>
  all(questions(draft, 4)).map(({ id }) => id);
const atFirst = [
  'goodMoralCharacter',
  'murderConviction',
  'aggravatedFelonyConvictedOn',
  'persecutionBar',
  'statutoryPeriodCrime',
  'statutoryPeriodCrime-unclassifiedRecord',
  'statutoryPeriodCrime-cimtCount',
  'statutoryPeriodCrime-convictionCount',
  'statutoryPeriodCrime-confinementDays',
  'statutoryPeriodCrime-controlledSubstance',
  'statutoryPeriodCrime-duiCount',
  'otherGmcBar',
  'falseOralTestimony',
  'benefitsAndSupport',
  'constitutionalAttachment',
  'party',
  'party-membership',
  'selectiveService',
  'warDesertionOrAlienageExemption',
  'oath',
  'titlesRenounced',
  'truthfulApplication',
].map(character);

test('the character step opens a follow-up only once an answer calls for it', () => {
  for (const pathway of naturalizationPaths)
    expect(characterIds(plain(pathway)), pathway).toEqual(atFirst);
  const { multipleConvictions, duiPresumptionCount } =
    unitedStatesFull2026_11.values.crime.value;
  const cimt = [
    'statutoryPeriodCrime-cimtMaximumMonths',
    'statutoryPeriodCrime-cimtSentenceMonths',
  ];
  const left = ['party-endedOn', 'party-ageEnded', 'party-exception'];
  for (const [answers, opened] of [
    [{ 'statutoryPeriodCrime-cimtCount': 0 }, []],
    [{ 'statutoryPeriodCrime-cimtCount': 1 }, cimt],
    [{ 'statutoryPeriodCrime-cimtCount': 2 }, []],
    [{ 'statutoryPeriodCrime-convictionCount': multipleConvictions - 1 }, []],
    [
      { 'statutoryPeriodCrime-convictionCount': multipleConvictions },
      ['statutoryPeriodCrime-combinedSentenceMonths'],
    ],
    [{ 'statutoryPeriodCrime-controlledSubstance': 'none' }, []],
    [{ 'statutoryPeriodCrime-controlledSubstance': 'other' }, []],
    [
      { 'statutoryPeriodCrime-controlledSubstance': 'single-simple-cannabis' },
      ['statutoryPeriodCrime-cannabisGrams'],
    ],
    [{ 'statutoryPeriodCrime-duiCount': duiPresumptionCount - 1 }, []],
    [
      { 'statutoryPeriodCrime-duiCount': duiPresumptionCount },
      ['duiPresumptionRebutted'],
    ],
    [{ 'party-membership': 'none' }, []],
    [{ 'party-membership': 'current' }, ['party-exception']],
    [{ 'party-membership': 'former' }, left],
    [{ 'party-membership': 'former', 'party-exception': 'involuntary' }, left],
    [
      { 'party-membership': 'former', 'party-exception': 'necessities' },
      [...left, 'party-functionary'],
    ],
    [
      { 'party-membership': 'current', 'party-exception': 'law' },
      ['party-exception', 'party-functionary'],
    ],
    [{ selectiveService: 'registered' }, []],
    [{ selectiveService: 'review' }, []],
    [{ selectiveService: 'required-unregistered' }, ['selectiveNonWillful']],
    [{ oath: 'willing' }, []],
    [{ oath: 'modified' }, ['oathApproval']],
    [{ oath: 'disability-waiver' }, ['oathApproval']],
  ] as [Record<string, string | number>, string[]][]) {
    const draft = edit(
      plain('US-NATURALIZATION'),
      ...Object.entries(answers).map(([name, value]) =>
        set(character(name), value),
      ),
    );
    const label = JSON.stringify(answers);
    expect(
      characterIds(draft).filter((id) => !atFirst.includes(id)),
      label,
    ).toEqual(opened.map(character));
  }
  // An earlier draft can answer a follow-up and leave its count blank. The
  // engine reads the follow-up then, so it shows until it is cleared or the
  // count is given.
  for (const [naturalization, followUp, count] of [
    [
      { statutoryPeriodCrime: { cimtSentenceMonths: 7 } },
      'statutoryPeriodCrime-cimtSentenceMonths',
      'statutoryPeriodCrime-cimtCount',
    ],
    [
      { statutoryPeriodCrime: { combinedSentenceMonths: 12 } },
      'statutoryPeriodCrime-combinedSentenceMonths',
      'statutoryPeriodCrime-convictionCount',
    ],
    [
      { duiPresumptionRebutted: 'cleared' },
      'duiPresumptionRebutted',
      'statutoryPeriodCrime-duiCount',
    ],
  ] as const) {
    const draft = plain('US-NATURALIZATION', { naturalization });
    const id = character(followUp);
    expect(characterIds(draft)).toContain(id);
    expect(characterIds(edit(draft, set(id, null)))).toEqual(atFirst);
    expect(characterIds(edit(draft, set(character(count), 0)))).toEqual(
      atFirst,
    );
  }
});

test('leaving out the questions not shown changes no conclusion', () => {
  const { crime, party } = unitedStatesFull2026_11.values;
  const law = crime.value;
  type Values = Record<string, readonly unknown[]>;
  // The answers of each block are read together; the others are clear.
  const blocks: Values[] = [
    {
      'statutoryPeriodCrime.cimtCount': [undefined, 0, 1, 2],
      'statutoryPeriodCrime.cimtMaximumMonths': [
        undefined,
        law.pettyMaxMonths,
        law.pettyMaxMonths + 1,
      ],
      'statutoryPeriodCrime.cimtSentenceMonths': [
        undefined,
        law.pettySentenceMonths,
        law.pettySentenceMonths + 1,
      ],
      // Read only for the grounds of inadmissibility.
      'statutoryPeriodCrime.cimtAgeAtOffense': [17],
      'statutoryPeriodCrime.cimtOffenseOrReleaseOn': ['2010-01-01'],
    },
    {
      'statutoryPeriodCrime.convictionCount': [
        undefined,
        0,
        law.multipleConvictions - 1,
        law.multipleConvictions,
      ],
      'statutoryPeriodCrime.combinedSentenceMonths': [
        undefined,
        law.combinedSentenceMonths - 1,
        law.combinedSentenceMonths,
      ],
    },
    {
      'statutoryPeriodCrime.controlledSubstance': [
        undefined,
        'none',
        'single-simple-cannabis',
        'other',
      ],
      'statutoryPeriodCrime.cannabisGrams': [
        undefined,
        law.cannabisGrams,
        law.cannabisGrams + 1,
      ],
    },
    {
      'statutoryPeriodCrime.duiCount': [
        undefined,
        0,
        law.duiPresumptionCount - 1,
        law.duiPresumptionCount,
      ],
      duiPresumptionRebutted: [undefined, 'cleared', 'barred', 'pending'],
    },
    {
      'party.membership': [undefined, 'none', 'current', 'former'],
      'party.endedOn': [undefined, '2010-01-01', '2020-01-01'],
      'party.ageEnded': [undefined, party.value.minimumAge - 1],
      'party.exception': [
        undefined,
        'involuntary',
        'unknowing',
        'law',
        'necessities',
        'none',
      ],
      'party.functionary': [undefined, true, false],
      // As above.
      'party.rulingParty': [true],
      'party.noSecurityThreat': [true],
      'party.waiver': ['cleared'],
    },
    {
      selectiveService: [
        undefined,
        'not-required',
        'registered',
        'required-unregistered',
        'review',
      ],
      selectiveNonWillful: [undefined, 'cleared', 'barred', 'pending'],
    },
    {
      oath: [
        undefined,
        'willing',
        'affirmation',
        'refuses',
        'modified',
        'disability-waiver',
      ],
      oathApproval: [undefined, 'cleared', 'barred', 'pending'],
    },
  ];
  const combinations = (block: Values) =>
    Object.entries(block).reduce<Record<string, unknown>[]>(
      (made, [name, values]) =>
        made.flatMap((answers) =>
          values.map((value) => ({ ...answers, [name]: value })),
        ),
      [{}],
    );
  const statuses = (request: Parameters<typeof evaluateUnitedStatesFull>[0]) =>
    evaluateUnitedStatesFull(request).columns[0].pathways[0].checks.map(
      ({ id, status }) => [id, status] as const,
    );
  const changed: string[] = [];
  const reached = new Map<string, Set<string>>();
  for (const pathway of naturalizationPaths)
    for (const block of blocks)
      for (const answers of combinations(block)) {
        const naturalization = structuredClone(
          ready('passed').naturalization,
        ) as Record<string, unknown>;
        for (const [name, value] of Object.entries(answers)) {
          const [group, inner] = name.split('.');
          if (inner)
            (naturalization[group] as Record<string, unknown>)[inner] = value;
          else naturalization[group] = value;
        }
        const draft = {
          ...ready('passed'),
          pathway,
          // Old enough to have had to register, young enough for it to count.
          dateOfBirth: '2000-01-01',
          military: { basis: 'hostilities' },
          naturalization,
        } as UsDraft;
        const request = unitedStatesRequest(draft, 'en');
        const shownOnly = statuses(request);
        const whole = statuses({
          ...request,
          naturalization: draft.naturalization,
        });
        if (JSON.stringify(shownOnly) !== JSON.stringify(whole))
          changed.push(`${pathway} ${JSON.stringify(answers)}`);
        for (const [id, status] of whole)
          reached.set(id, (reached.get(id) ?? new Set()).add(status));
      }
  expect(changed).toEqual([]);
  // The combinations reach every outcome of the checks that read them.
  for (const id of [
    'US-C08-STATUTORY-GMC-BARS',
    'US-C09-ATTACHMENT',
    'US-C10-SELECTIVE-SERVICE',
    'US-C12-OATH',
  ])
    expect([...reached.get(id)!].sort(), id).toEqual([
      'MET',
      'NOT_MET',
      'UNKNOWN',
    ]);
});

test('the crime group can be confirmed as having no records while nothing in it is answered', () => {
  const confirm = (none: boolean): EditAction => ({
    type: 'confirmNone',
    id: crimeId,
    none,
  });
  const group = (draft: UsDraft) => question(draft, 4, crimeId)!;
  const blank = plain('US-NATURALIZATION');
  expect(group(blank)).toMatchObject({
    type: 'group',
    canConfirmNone: true,
    state: 'unanswered',
  });
  // Nothing to take back.
  expect(edit(blank, confirm(false))).toBe(blank);
  const none = edit(blank, confirm(true));
  expect(none.naturalization).toEqual({
    statutoryPeriodCrime: {
      unclassifiedRecord: false,
      cimtCount: 0,
      convictionCount: 0,
      confinementDays: 0,
      controlledSubstance: 'none',
      duiCount: 0,
    },
  });
  expect(group(none)).toMatchObject({
    canConfirmNone: true,
    state: 'none',
    children: [],
  });
  expect(edit(none, set(`${crimeId}-cimtCount`, 1))).toBe(none);
  expect(edit(none, confirm(false))).not.toHaveProperty('naturalization');
  const stored = machine.encodeStoredDraft(none);
  expect(machine.decodeStoredDraft(stored, today)).toEqual({
    status: 'intact',
    draft: none,
    dropped: [],
  });
  // With an answer showing, neither is taken.
  const answered = edit(blank, set(`${crimeId}-duiCount`, 1));
  expect(group(answered).state).toBe('answered');
  for (const value of [true, false])
    expect(edit(answered, confirm(value))).toBe(answered);
  // Answers left from questions no longer asked do not count and are replaced.
  const earlier = plain('US-NATURALIZATION', {
    naturalization: {
      statutoryPeriodCrime: {
        cimtAgeAtOffense: 17,
        cimtOffenseOrReleaseOn: '2010-01-01',
      },
    },
  });
  expect(group(earlier).state).toBe('unanswered');
  expect(edit(earlier, confirm(false))).toBe(earlier);
  const replaced = edit(earlier, confirm(true));
  expect(replaced.naturalization).toEqual(none.naturalization);
  expect(group(replaced).state).toBe('none');
  // The record leaves nothing about crimes to confirm.
  const { statutoryPeriodCrime, ...others } = ready('passed').naturalization!;
  expect(statutoryPeriodCrime).toBeDefined();
  const bars = (draft: UsDraft) =>
    pathwayOf(draft).checks.find(({ id }) => id === 'US-C08-STATUTORY-GMC-BARS')
      ?.status;
  const unanswered = { ...ready('passed'), naturalization: others };
  expect(bars(unanswered)).toBe('UNKNOWN');
  expect(bars(edit(unanswered, confirm(true)))).toBe('MET');
  // Only this group offers it.
  expect(question(blank, 4, character('party'))).not.toHaveProperty(
    'canConfirmNone',
  );
  expect(
    question(
      plain('US-FAMILY', { admission: { process: 'adjustment' } }),
      12,
      'us-admission-crime',
    ),
  ).not.toHaveProperty('canConfirmNone');
});

test('a filing date has every filing condition met and is checked on the day', () => {
  const met = pathwayOf(ready('passed'));
  expect(met.status).toBe('FUTURE');
  expect(met.dates).toEqual([
    {
      type: 'filing',
      date: '2027-12-02',
      label: t('us.result.filingDate', 'en'),
      writeBack: true,
      blockedBy: [],
    },
  ]);
  expect(met).not.toHaveProperty('timeStatus');
  // A failed test decides approval, not the filing date.
  const failed = pathwayOf(ready('failed'));
  expect(failed.status).toBe('NOT_MET');
  expect(failed.dates).toMatchObject([{ type: 'filing', writeBack: true }]);
  // A marriage that does not last to the oath is a barrier on the day.
  const married: UsDraft = {
    ...ready('passed'),
    ...spouse(),
    naturalization: {
      ...ready('passed').naturalization,
      spouse: {
        validMarriage: true,
        livedTogetherRequiredPeriod: 'cleared',
        spouseCitizenRequiredPeriod: true,
        marriageAndCitizenshipThroughOath: false,
      },
    },
  };
  expect(pathwayOf(married).dates).toEqual([
    expect.objectContaining({
      type: 'filing',
      date: '2027-06-03',
      writeBack: false,
      blockedBy: ['US-C13-MARITAL-UNION'],
    }),
  ]);
});

test('an unfinished draft is assessed without the answers it rejects and writes nothing back', () => {
  const draft = edit(
    resident(),
    set('us-naturalization-civicsCorrect', -1),
    set('us-naturalization-murderConviction', 'yes'),
  );
  expect(machine.validateStep(draft, 3, 'en', today)).toHaveProperty(
    'us-naturalization-civicsCorrect',
  );
  expect(dateOf(draft, 'timeOnly')).toMatchObject({
    date: '2027-12-02',
    writeBack: false,
    blockedBy: ['US-C07-PERMANENT-GMC-BARS'],
  });
  // An unreadable assessment date is today.
  expect(
    dateOf({ ...resident(), simulationDate: '2026-02-30' }, 'timeOnly'),
  ).toMatchObject({ date: '2027-12-02', writeBack: false });
  // A trip without its return leaves out all the trips, so the time alone
  // cannot be worked out.
  const unreturned = edit(
    resident(),
    { type: 'addRow', id: 'us-trips' },
    set('us-trips-0-departed', '2025-01-10'),
  );
  expect(pathwayOf(unreturned)).toMatchObject({
    status: 'UNKNOWN',
    dates: [],
  });
  // Without a pathway the column has none.
  expect(machine.run(create(), 'en', today).columns[0].pathways).toEqual([]);
});

test('the return pathway gives the planned return, shown only', () => {
  const travel: UsDraft = {
    ...create('US-TRAVEL'),
    simulationDate: '2026-11-21',
    dateOfBirth: '1990-05-01',
    permanentResident: '2022-03-01',
    conditional: 'none',
    trips: [{ departed: '2026-11-01', returned: '2026-12-20' }],
    travel: {
      registration: 'registered',
      carryingEvidence: true,
      movedOn: 'no-move',
      cardExpiresOn: '2032-03-01',
      otherReplacementGround: false,
      admissionTriggers: 'none',
      deportability: 'cleared',
      returnDocument: 'green-card',
      documentValidAtReturn: true,
      abandonment: 'cleared',
      feeForm: 'ar11',
    },
    fees: { relief: 'none' },
  };
  const pathway = pathwayOf(travel);
  expect(pathway.status).toBe('FUTURE');
  expect(pathway.dates).toEqual([
    {
      type: 'travel',
      date: '2026-12-20',
      label: t('us.result.returnDate', 'en'),
      writeBack: false,
      blockedBy: [],
    },
  ]);
  // A completed return has no date.
  expect(pathwayOf({ ...travel, simulationDate: '2026-12-21' }).dates).toEqual(
    [],
  );
  // Removing conditions from a regular green card does not apply.
  expect(
    pathwayOf({
      ...create('US-CONDITIONS'),
      permanentResident: '2022-03-01',
      conditional: 'none',
    }),
  ).toMatchObject({ status: 'NOT_APPLICABLE', dates: [] });
});

test('stored drafts restore intact, migrated, partly or not at all', () => {
  const draft: UsDraft = {
    ...create('US-NATURALIZATION'),
    step: 1,
    dateOfBirth: '1990-05-01',
    trips: [{ departed: '2025-01-10', returned: '2025-02-10' }],
  };
  const stored = JSON.parse(JSON.stringify(machine.encodeStoredDraft(draft)));
  expect(stored.country).toBe('us');
  expect(machine.decodeStoredDraft(stored, today)).toEqual({
    status: 'intact',
    draft,
    dropped: [],
  });
  // The shared decision date of older drafts.
  const legacy = plain('US-FAMILY', {
    step: 10,
    admission: { process: 'adjustment', decisionOn: '2027-06-01' } as never,
  });
  expect(
    machine.decodeStoredDraft({ country: 'us', draft: legacy }, today),
  ).toEqual({
    status: 'migrated',
    draft: {
      ...legacy,
      admission: { process: 'adjustment', i485DecisionOn: '2027-06-01' },
    },
    dropped: [],
  });
  const damaged = {
    country: 'us',
    draft: {
      ...stored.draft,
      simulationDate: 20261222,
      pathway: 'US-SPOUSE',
      dateOfBirth: '1990-02-30',
      trips: [{ departed: 1 }, 'x', { departed: '2025-03-01' }],
      naturalization: 'x',
      fees: { channel: 'fax', relief: 'none' },
    },
  };
  expect(machine.decodeStoredDraft(damaged, today)).toEqual({
    status: 'partial',
    draft: {
      ...create('US-NATURALIZATION'),
      step: 1,
      trips: [{}, { departed: '2025-03-01' }],
      fees: { relief: 'none' },
    },
    // In questionnaire order.
    dropped: [
      'us-pathway',
      'us-simulationDate',
      'us-dateOfBirth',
      'us-trips-0-departed',
      'us-trips-1',
      'us-naturalization',
      'us-fees-channel',
    ],
  });
  // Unreadable entries are not a confirmation that there are none.
  expect(
    machine.decodeStoredDraft(
      {
        country: 'us',
        draft: {
          ...stored.draft,
          trips: ['x'],
          naturalization: { statutoryPeriodCrime: { cimtCount: 'x' } },
        },
      },
      today,
    ),
  ).toEqual({
    status: 'partial',
    draft: { ...draft, trips: undefined },
    dropped: ['us-trips-0', 'us-naturalization-statutoryPeriodCrime-cimtCount'],
  });
  // Answers that decide which questions show can be damaged too.
  for (const [scope, answers, dropped] of [
    [
      'US-TRAVEL',
      { trips: 'x', travel: { cardExpiresOn: 5 } },
      ['us-trips', 'us-travel-cardExpiresOn'],
    ],
    ['US-MILITARY', { dateOfBirth: true }, ['us-dateOfBirth']],
    [
      'US-FAMILY',
      {
        admission: { process: 'consular', visaDecisionOn: 7, i485FiledOn: [] },
      },
      ['us-admission-i485FiledOn', 'us-admission-visaDecisionOn'],
    ],
  ] as const) {
    const saved = { ...create(scope), ...answers };
    const restored = machine.decodeStoredDraft(
      { country: 'us', draft: saved },
      today,
    );
    expect(restored.status, scope).toBe('partial');
    expect([...restored.dropped].sort(), scope).toEqual([...dropped].sort());
    expect(
      machine.decodeStoredDraft(
        machine.encodeStoredDraft(restored.draft!),
        today,
      ).status,
      scope,
    ).toBe('intact');
  }
  // A finished draft that fails a step it shows is reopened, also when only
  // the scope asks for the answer.
  const finished = {
    ...draft,
    completed: true,
    step: 13,
    permanentResident: '2023-03-01',
  };
  expect(unitedStatesModule.decodeDraft(finished, true)).toBeDefined();
  expect(
    machine.decodeStoredDraft({ country: 'us', draft: finished }, today),
  ).toEqual({
    status: 'partial',
    draft: { ...finished, completed: false, step: 3 },
    dropped: [],
  });
  // The scope fixes the pathway.
  expect(
    machine.decodeStoredDraft(
      { country: 'us', draft: { ...draft, pathway: 'US-SPOUSE' } },
      today,
    ),
  ).toEqual({ status: 'partial', draft, dropped: ['us-pathway'] });
  for (const value of [
    null,
    draft,
    { country: 'ie', draft },
    { country: 'us', draft: { ...draft, version: 2 } },
    { country: 'us', draft: { ...draft, scope: ['US-MADE-UP'] } },
    { country: 'us', draft: { ...draft, scope: [] } },
    { country: 'us', draft: { ...draft, scope: ['US-SPOUSE', 'US-MILITARY'] } },
    { country: 'us', draft: 'x' },
  ])
    expect(machine.decodeStoredDraft(value, today)).toEqual({
      status: 'unreadable',
      dropped: [],
    });
  // Share links and the web's own drafts never carry a scope.
  expect(unitedStatesModule.decodeDraft(create('US-SPOUSE'))).toEqual({
    ...create(),
    pathway: 'US-SPOUSE',
  });
});

test('every step, section, question and option has its text in both languages', () => {
  const texts = (item: Question): string[] => [
    item.label,
    ...(item.hint ? [item.hint] : []),
    ...('blankLabel' in item && item.blankLabel ? [item.blankLabel] : []),
    ...('options' in item && item.options
      ? item.options.flatMap(({ label, description }) => [
          label,
          ...(description ? [description] : []),
        ])
      : []),
    ...('alternatives' in item && item.alternatives
      ? item.alternatives.map(({ label }) => label)
      : []),
    ...(item.type === 'group' || item.type === 'set'
      ? item.children.flatMap(texts)
      : item.type === 'list'
        ? item.rows.flatMap(texts)
        : []),
  ];
  const drafts = [
    create(),
    ...usPathways.flatMap((pathway) =>
      openers.map((answers) => ({
        ...plain(pathway, answers),
        trips: [{ departed: '2025-01-10', returned: '2025-02-10' }],
        military: { service: [{ from: '2020-01-01' }] },
        employment: {
          ...answers.employment,
          wageYears: [{ year: 2025 }] as never,
          permRecruitment: { advertisementDates: [''] },
        },
      })),
    ),
  ];
  for (const draft of drafts)
    for (const locale of ['zh-CN', 'en'] as const)
      for (const step of machine.steps(draft, locale, today)) {
        const where = `${draft.pathway} ${locale} step ${step.step}`;
        const shownTexts = [
          step.title,
          ...(step.hint ? [step.hint] : []),
          ...machine
            .getQuestions(draft, step.step, locale, today)
            .flatMap((section) => [
              ...(section.title ? [section.title] : []),
              ...section.questions.flatMap(texts),
            ]),
        ];
        for (const text of shownTexts) {
          expect(typeof text, where).toBe('string');
          expect(text.trim(), where).not.toBe('');
          expect(text, where).not.toContain('undefined');
        }
        if (locale === 'en')
          expect(shownTexts.join('\n'), where).not.toMatch(/[㐀-鿿]/);
      }
});
