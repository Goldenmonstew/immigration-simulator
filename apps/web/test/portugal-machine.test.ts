import { fileURLToPath } from 'node:url';
import { describe, expect, test, vi } from 'vitest';
import { reached } from '../../../packages/engine/test/import-graph';
import { t } from '../i18n';
import { ptConditionTitles } from '../i18n/countries/portugal-module';
import type { EditAction, Question, QuestionSection } from '../lib/machine';
import { yearErrors } from '../lib/mistyped-years';
import {
  type PortugalDraft,
  activePortugalAnswers,
  decodePortugalDraft,
  validatePortugalStep,
} from '../lib/portugal-draft';
import {
  PT_TARGETS,
  portugalSteps,
  ptPathwayByTarget,
  type PortugalField,
  type PortugalPathwayId,
} from '../lib/portugal-fields';
import { portugalMachine as machine } from '../lib/portugal-machine';
import { portugalModule } from '../lib/portugal-module';
import { decodeDraft, encodeDraft } from '../lib/share';

const today = '2026-12-26';
type Locale = 'zh-CN' | 'en';
// The app's three templates.
const permanent: PortugalPathwayId[] = ['PT-PERMANENT', 'PT-EU-LONG-TERM'];
const goldenVisa: PortugalPathwayId[] = ['PT-GOLDEN-VISA', 'PT-PERMANENT'];
const naturalisation: PortugalPathwayId[] = ['PT-NATURALISATION'];

const create = (scope?: readonly PortugalPathwayId[]) =>
  machine.createDraft({ today, scope });
// An unscoped draft, as the web makes, with the same targets chosen.
const plain = (
  scope: readonly PortugalPathwayId[],
  answers: Partial<PortugalDraft> = {},
): PortugalDraft => ({
  ...create(),
  targets: PT_TARGETS.filter((target) =>
    scope.includes(ptPathwayByTarget[target]),
  ),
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
const questions = (
  draft: PortugalDraft,
  step = draft.step,
  locale: Locale = 'en',
) => machine.getQuestions(draft, step, locale, today);
const question = (draft: PortugalDraft, step: number, id: string) =>
  all(questions(draft, step)).find((item) => item.id === id);
const edit = (draft: PortugalDraft, ...actions: EditAction[]) =>
  actions.reduce(
    (next, action) => machine.applyEdit(next, action, today),
    draft,
  );
const set = (
  id: string,
  value: string | number | string[] | null,
): EditAction => ({ type: 'set', id, value });
const none = (id: string): EditAction => ({
  type: 'confirmNone',
  id,
  none: true,
});
// The questions a draft shows on a step, starred when required.
const shown = (draft: PortugalDraft, step: number) =>
  all(questions(draft, step)).map(({ id, required }) =>
    required ? `${id} *` : id,
  );
const steps = (draft: PortugalDraft) =>
  machine.steps(draft, 'en', today).map(({ step }) => step);

test('the optional sentence total is used only for a pending old-law application', () => {
  const id = 'pt-nationality-crime-totalYears';
  const pending = '2026-05-18';
  const draft = plain(naturalisation, {
    pendingApplication: pending,
    nationality: { crime: { record: 'conviction', years: 0.8 } },
  });
  expect(question(draft, 2, id)).toMatchObject({
    type: 'number',
    required: false,
    state: 'unanswered',
  });
  const answered = edit(draft, set(id, '3.2'));
  expect(activePortugalAnswers(answered).nationality.crime).toEqual({
    record: 'conviction',
    years: 0.8,
    totalYears: 3.2,
  });
  for (const stored of [draft, answered]) {
    expect(
      machine.decodeStoredDraft(machine.encodeStoredDraft(stored), today),
    ).toMatchObject({
      status: 'intact',
      draft: { nationality: stored.nationality },
    });
    expect(
      decodeDraft(portugalModule, encodeDraft(portugalModule, stored))
        ?.nationality,
    ).toEqual(stored.nationality);
  }
  const current = edit(answered, set('pt-pendingApplication', null));
  expect(question(current, 2, id)).toBeUndefined();
  expect(current.nationality.crime?.totalYears).toBe(3.2);
  expect(activePortugalAnswers(current).nationality.crime).toEqual(
    draft.nationality.crime,
  );
  expect(
    question(edit(current, set('pt-pendingApplication', pending)), 2, id),
  ).toMatchObject({ value: 3.2 });
  expect(
    question(edit(answered, set('pt-nationality-crime-record', 'none')), 2, id),
  ).toBeUndefined();
  expect(question(edit(answered, set(id, null)), 2, id)).toMatchObject({
    state: 'unanswered',
  });
  const partner: PortugalDraft = {
    ...current,
    targets: ['partner'],
    partner: { pendingApplication: pending },
  };
  expect(question(partner, 2, id)).toMatchObject({ value: 3.2 });
  expect(
    question(
      { ...partner, partner: { pendingApplication: '2026-05-19' } },
      2,
      id,
    ),
  ).toBeUndefined();
});

test('the partner path asks for the sentence total before the later filing date', () => {
  const id = 'pt-nationality-crime-totalYears';
  const filing = 'pt-partner-pendingApplication';
  const draft = edit(
    plain(['PT-PARTNER-NATIONALITY']),
    set('pt-nationality-crime-record', 'conviction'),
    set('pt-nationality-crime-years', 0.8),
  );
  expect(question(draft, 2, id)).toMatchObject({
    type: 'number',
    required: false,
    state: 'unanswered',
  });
  const answered = edit(draft, set(id, 1.6));
  expect(answered.nationality.crime?.totalYears).toBe(1.6);
  expect(
    activePortugalAnswers(answered).nationality.crime?.totalYears,
  ).toBeUndefined();
  const old = edit(answered, set(filing, '2026-05-18'));
  expect(question(old, 2, id)).toMatchObject({ value: 1.6 });
  expect(activePortugalAnswers(old).nationality.crime?.totalYears).toBe(1.6);
  const current = edit(old, set(filing, '2026-05-19'));
  expect(question(current, 2, id)).toBeUndefined();
  expect(
    activePortugalAnswers(current).nationality.crime?.totalYears,
  ).toBeUndefined();
});

test('ordinary family renewal questions follow the proof date for the current card', () => {
  const draft = plain(['PT-TEMPORARY-RENEWAL'], {
    permits: [{ kind: 'temporary', from: '2024-12-15', to: '2025-12-15' }],
    renewal: {
      purpose: 'family-reunification',
      receiptIssuedOn: '2025-10-22',
    },
  });
  const measures = 'pt-renewal-familyMeasures';
  expect(question(draft, 6, measures)).toBeUndefined();
  const current = edit(draft, set('pt-renewal-receiptIssuedOn', '2025-10-23'));
  expect(question(current, 6, measures)).toBeDefined();
  const incomplete = edit(draft, set('pt-permits-0-to', '2025-12'));
  expect(question(incomplete, 6, measures)).toBeDefined();
});

// The machine runs in the iOS app's JavaScriptCore: no React, what-if,
// browser API or other country, and no URL or structuredClone.
test('the Portugal machine imports only its own and shared pure modules', () => {
  const { files, packages } = reached(
    fileURLToPath(new URL('..', import.meta.url)),
    'lib/portugal-machine.ts',
  );
  expect(packages).toEqual([
    '@uk-immigration/engine/portugal',
    '@uk-immigration/policy-data/portugal',
  ]);
  expect(files).toEqual([
    'i18n/countries/portugal-form.ts',
    'i18n/machine.ts',
    'lib/dates.ts',
    'lib/machine.ts',
    'lib/portugal-draft.ts',
    'lib/portugal-fields.ts',
    'lib/portugal-machine.ts',
    'lib/portugal-rule-sets.ts',
    'lib/source-link.ts',
    'lib/source-pages.ts',
    'lib/sources.ts',
  ]);
});

// Permits and trips entered as the app does, on the second step.
type Permit = [kind: string, from: string, to?: string];
type Trip = [departed: string, returned: string];
const history = (permits: Permit[], trips: Trip[] = []): EditAction[] => [
  ...(permits.length ? [] : [none('pt-permits')]),
  ...permits.flatMap(([kind, from, to], index): EditAction[] => [
    { type: 'addRow', id: 'pt-permits' },
    set(`pt-permits-${index}-kind`, kind),
    set(`pt-permits-${index}-from`, from),
    ...(to ? [set(`pt-permits-${index}-to`, to)] : []),
  ]),
  ...(trips.length ? [] : [none('pt-trips')]),
  ...trips.flatMap(([departed, returned], index): EditAction[] => [
    { type: 'addRow', id: 'pt-trips' },
    set(`pt-trips-${index}-departed`, departed),
    set(`pt-trips-${index}-returned`, returned),
  ]),
];

// A new draft filled in through edits, each of them taken, then finished.
function filled(
  scope: readonly PortugalPathwayId[],
  ...actions: EditAction[]
): PortugalDraft {
  let draft = create(scope);
  for (const action of [set('pt-route', 'other'), ...actions]) {
    const next = machine.applyEdit(draft, action, today);
    expect(next, JSON.stringify(action)).not.toBe(draft);
    draft = next;
  }
  return finished(draft);
}
function finished(draft: PortugalDraft) {
  let next = { ...draft, step: 0 };
  for (let turn = 0; turn < 10; turn++) {
    const { draft: moved, errors, done } = machine.advance(next, 'en', today);
    expect(errors).toEqual({});
    if (done) return moved;
    next = moved;
  }
  throw new Error('not finished');
}
const run = (draft: PortugalDraft, locale: Locale = 'en') =>
  machine.run(draft, locale, today);
const pathwayOf = (draft: PortugalDraft, id: PortugalPathwayId) =>
  run(draft).columns[0].pathways.find((item) => item.id === id)!;
const datesOf = (draft: PortugalDraft, id: PortugalPathwayId) =>
  pathwayOf(draft, id).dates;
const checkOf = (draft: PortugalDraft, id: PortugalPathwayId, check: string) =>
  pathwayOf(draft, id).checks.find((item) => item.id === check);

const twoCards: Permit[] = [
  ['temporary', '2024-03-01', '2026-02-28'],
  ['temporary', '2026-03-01', '2029-02-28'],
];
const goldenCards: Permit[] = [
  ['golden-visa', '2023-06-15', '2025-06-14'],
  ['golden-visa', '2025-06-15', '2027-06-14'],
];

test('every function works without browser globals', () => {
  for (const name of ['window', 'URL', 'URLSearchParams', 'structuredClone'])
    vi.stubGlobal(name, undefined);
  try {
    const draft = filled(goldenVisa, ...history(goldenCards));
    expect(machine.scopes('en')).toHaveLength(7);
    expect(questions(draft, 1)).not.toHaveLength(0);
    expect(machine.steps(draft, 'zh-CN', today)).toHaveLength(5);
    expect(machine.validateStep(draft, 1, 'en', today)).toEqual({});
    expect(machine.goTo(machine.resume(draft, today), 3, today).step).toBe(3);
    expect(machine.back(draft, today).step).toBe(5);
    expect(run(draft).columns[0].pathways[0].checks[0].sources[0].url).toMatch(
      /^https:\/\//,
    );
    expect(machine.activeAnswers(draft)).toHaveProperty('goals');
    const stored = machine.encodeStoredDraft(draft);
    expect(machine.decodeStoredDraft(stored, today).status).toBe('intact');
  } finally {
    vi.unstubAllGlobals();
  }
});

// Answers that together open every question, the ARI procedure chosen.
const openers: Partial<PortugalDraft>[] = [
  { investment: { operation: 'grant' } },
  {
    route: 'other',
    pendingApplication: '2026-05-18',
    permits: [
      { kind: 'temporary', from: '2020-01-10', to: '2025-08-01' },
      { kind: 'golden-visa', from: '2026-03-10', to: '2026-11-01' },
    ],
    trips: [{ departed: '2025-01-10', returned: '2025-02-10' }],
    emancipation: 'recognized',
    nationality: {
      statelessRecognized: true,
      crime: { record: 'conviction' },
    },
    residence: {
      criminalSentence: {
        convictions: [{ date: '2024-01-01', years: 1, suspended: true }],
      },
    },
    longTerm: {
      operation: 'retain',
      basis: 'blue-card',
      blueCard: { euAbsences: [{} as never] },
      acceptedWorkPostings: [{} as never],
      euAbsences: [{} as never],
    },
    investment: {
      operation: 'grant',
      holder: 'family',
      qualifyingConviction: true,
    },
    renewal: { purpose: 'family-reunification', servingSentence: true },
    freeMovement: {
      relationship: 'other-family',
      residenceBasis: 'student',
      absences: [{} as never],
    },
  },
  {
    simulationDate: '2027-02-01',
    route: 'stateless',
    permits: [
      { kind: 'temporary', from: '2024-05-01', to: '2024-12-31' },
      { kind: 'golden-visa', from: '2025-01-10', to: '2027-01-09' },
    ],
    nationality: { declaration: 'completed' },
    longTerm: {
      basis: 'international-protection',
      qualifyingProtectionGranted: true,
      protectionApplicationDate: '2024-03-01',
      protectionContinuityVerified: false,
    },
    investment: {
      operation: 'renew',
      holder: 'family',
      filedBeforeFamilyRule: false,
    },
    renewal: { purpose: 'study' },
    freeMovement: { basis: 'retained-family' },
  },
  {
    route: 'eu',
    permits: [{ kind: 'eu-long-term', from: '2020-01-01' }],
    trips: [],
    longTerm: { operation: 'recover', basis: 'ordinary' },
    investment: { operation: 'convert' },
    freeMovement: {
      basis: 'early-family',
      residenceBasis: 'retained-worker',
    },
  },
  ...(
    [
      ['jobs', 'pla', 'retirement', 'marriage', today],
      ['research', 'portuguese-school', 'retirement', 'none', '2027-02-01'],
      ['fund', 'dual-certificate', 'cross-border', 'civil-partnership', today],
      ['company', 'none', 'permanent-disability', 'marriage', '2027-02-01'],
      ['legacy', 'none', 'cross-border', 'civil-partnership', '2027-02-01'],
    ] as const
  ).map(([kind, language, reason, partner, simulationDate]) => ({
    simulationDate,
    route: 'other' as const,
    nationality: { language: { kind: language } },
    residence: { language: { kind: language } },
    investment: { operation: 'grant' as const, investment: { kind } },
    freeMovement: { basis: 'early-worker' as const, earlyWorker: { reason } },
    partner: { kind: partner },
  })),
];
// Every question of the field tables, with the first row of each list.
const tableIds = portugalSteps.flatMap(({ sections }) =>
  sections.flatMap(({ fields, path }) => {
    const walk = (fields: PortugalField[], prefix: string): string[] =>
      fields.flatMap((field) => {
        const id = `${prefix}-${field.name}`;
        if (field.type === 'group') return [id, ...walk(field.fields, id)];
        if (field.type === 'list')
          return [id, ...walk(field.fields, `${id}-0`)];
        return [id];
      });
    return walk(fields, ['pt', ...path].join('-'));
  }),
);
const scopes: PortugalPathwayId[][] = [
  ...PT_TARGETS.map((target) => [ptPathwayByTarget[target]]),
  permanent,
  goldenVisa,
];

test('a scope is some of the seven pathways, asked as an unscoped draft for the same routes', () => {
  for (const scope of [
    [],
    ['PT-MADE-UP'],
    ['PT-PERMANENT', 'PT-PERMANENT'],
    ['PT-PERMANENT', 'permanent'],
  ] as never[])
    expect(() => create(scope), JSON.stringify(scope)).toThrow();
  expect(machine.scopes('zh-CN')).toEqual(
    PT_TARGETS.map((target) => ({
      id: ptPathwayByTarget[target],
      label: t(`pt.target.${target}`),
    })),
  );
  // Kept in questionnaire order, whatever the order given.
  expect(create(['PT-GOLDEN-VISA', 'PT-PERMANENT'])).toEqual({
    version: 1,
    step: 0,
    completed: false,
    simulationDate: today,
    targets: ['permanent', 'investment'],
    scope: ['PT-PERMANENT', 'PT-GOLDEN-VISA'],
    nationality: {},
    residence: {},
    longTerm: {},
    investment: {},
    renewal: {},
    freeMovement: {},
    partner: {},
  });
  expect(create()).not.toHaveProperty('scope');
  expect(steps(create(permanent))).toEqual([0, 1, 3, 4]);
  expect(steps(create(goldenVisa))).toEqual([0, 1, 3, 5]);
  expect(steps(create(naturalisation))).toEqual([0, 1, 2]);

  const asked = new Set<string>();
  for (const scope of scopes)
    openers.forEach((answers, index) => {
      const scoped = { ...create(scope), ...answers };
      const web = plain(scope, answers);
      const name = `${scope} ${index}`;
      expect(steps(scoped), name).toEqual(steps(web));
      for (const step of steps(web)) {
        const expected = shown(web, step);
        expected.forEach((id) => asked.add(id.replace(/ \*$/, '')));
        // Without the question about the routes, and with a procedure that
        // can be left blank.
        expect(shown(scoped, step), `${name} step ${step}`).toEqual(
          expected
            .filter((id) => id !== 'pt-targets *')
            .map((id) =>
              id === 'pt-investment-operation *'
                ? 'pt-investment-operation'
                : id,
            ),
        );
      }
    });
  // These drafts bring up every question there is.
  expect(tableIds.filter((id) => !asked.has(id))).toEqual([]);

  // Without the question, the routes cannot change.
  const scoped = create(permanent);
  expect(edit(scoped, set('pt-targets', ['partner']))).toBe(scoped);
  expect(edit(create(), set('pt-targets', ['partner']))).toEqual({
    ...create(),
    targets: ['partner'],
  });
});

test('a scoped draft may leave the ARI procedure blank, and its cards then decide the questions', () => {
  const investment: PortugalPathwayId[] = ['PT-GOLDEN-VISA'];
  const sections = (draft: PortugalDraft, step: number) =>
    questions(draft, step).map(({ id }) => id);
  for (const [permits, operation, asked] of [
    [
      [],
      'grant',
      [
        'invProcedure',
        'invEntry',
        'invReview',
        'invDocuments',
        'invInvestment',
      ],
    ],
    // Not started by the assessment date.
    [
      [{ kind: 'golden-visa', from: '2027-01-10' }],
      'grant',
      [
        'invProcedure',
        'invEntry',
        'invReview',
        'invDocuments',
        'invInvestment',
      ],
    ],
    [
      [{ kind: 'golden-visa', from: '2025-06-15', to: '2026-11-14' }],
      'renew',
      ['invProcedure', 'invDocuments', 'invInvestment', 'invRenewal'],
    ],
    [
      [{ kind: 'ari-permanent', from: '2025-06-15' }],
      'replace-permanent',
      ['invProcedure', 'invPermanent'],
    ],
  ] as const) {
    const answers = {
      route: 'other' as const,
      permits: [...permits],
      trips: [],
    };
    const blank: PortugalDraft = { ...create(investment), ...answers };
    const chosen = plain(investment, { ...answers, investment: { operation } });
    expect(sections(blank, 5), operation).toEqual(asked);
    expect(steps(blank), operation).toEqual(steps(chosen));
    expect(steps(blank).includes(6), operation).toBe(operation === 'renew');
    for (const step of steps(blank).filter((item) => item >= 5))
      expect(shown(blank, step), `${operation} ${step}`).toEqual(
        shown(chosen, step)
          // The history step still asks for a lapsed card's receipt, as the
          // procedure can become a conversion.
          .filter((id) => step !== 6 || id !== 'pt-renewal-receiptIssuedOn')
          .map((id) =>
            id === 'pt-investment-operation *' ? 'pt-investment-operation' : id,
          ),
      );
    for (const step of [0, 1, 3])
      expect(shown(blank, step), `${operation} ${step}`).toEqual(
        shown(plain(investment, answers), step).filter(
          (id) => id !== 'pt-targets *',
        ),
      );
    // It is not required, says so, and is not an answer.
    const procedure = question(blank, 5, 'pt-investment-operation')!;
    expect(procedure).toMatchObject({
      type: 'choice',
      required: false,
      hint: t('pt.hint.investmentOperation', 'en'),
      blankLabel: t('pt.form.unknown', 'en'),
      state: 'unanswered',
    });
    expect(procedure).not.toHaveProperty('value');
    expect(machine.validateStep(blank, 5, 'en', today)).toEqual({});
    expect(machine.activeAnswers(blank)).not.toHaveProperty(
      'answers.investment',
    );
    // The assessment is the one of the procedure implied.
    expect(run(finished(blank)).columns[0].pathways, operation).toEqual(
      run({ ...chosen, completed: true }).columns[0].pathways,
    );
  }
  // The web requires the procedure and shows nothing for another one.
  const web = plain(investment, { step: 5 });
  expect(question(web, 5, 'pt-investment-operation')).toMatchObject({
    required: true,
    blankLabel: t('pt.form.choose', 'en'),
  });
  expect(question(web, 5, 'pt-investment-operation')).not.toHaveProperty(
    'hint',
  );
  expect(sections(web, 5)).toEqual(['invProcedure']);
  expect(validatePortugalStep(web)).toEqual({
    'pt-investment-operation': 'pt.form.required',
  });

  // Answers only a first application asks: written without the procedure, and
  // kept when a card or date implies another one.
  const recordDate = 'pt-investment-foreignRecordDate';
  const first = edit(
    { ...create(investment), route: 'other' },
    ...history([]),
    set(recordDate, '2026-12-01'),
  );
  expect(first.investment).toEqual({ foreignRecordDate: '2026-12-01' });
  expect(machine.activeAnswers(first)).toMatchObject({
    answers: { investment: { foreignRecordDate: '2026-12-01' } },
  });
  const held = edit(
    first,
    { type: 'addRow', id: 'pt-permits' },
    set('pt-permits-0-kind', 'golden-visa'),
    set('pt-permits-0-from', '2026-12-20'),
  );
  expect(question(held, 5, recordDate)).toBeUndefined();
  expect(held.investment).toEqual(first.investment);
  expect(machine.activeAnswers(held)).not.toHaveProperty('answers.investment');
  const before = edit(held, set('pt-simulationDate', '2026-12-10'));
  expect(question(before, 5, recordDate)).toMatchObject({
    value: '2026-12-01',
  });
  // Choosing another procedure clears them, and so does taking the choice
  // back while the card implies one.
  expect(
    edit(first, set('pt-investment-operation', 'renew')).investment,
  ).toEqual({ operation: 'renew' });
  const chosen = edit(held, set('pt-investment-operation', 'grant'));
  expect(chosen.investment).toEqual({
    operation: 'grant',
    foreignRecordDate: '2026-12-01',
  });
  expect(edit(chosen, set('pt-investment-operation', null)).investment).toEqual(
    {},
  );
  expect(
    edit(
      first,
      set('pt-investment-operation', 'grant'),
      set('pt-investment-operation', null),
    ).investment,
  ).toEqual(first.investment);
});

test('steps give titles, hints and sections, and move forward, back and to a step', () => {
  const draft = plain(['PT-GOLDEN-VISA', 'PT-FREE-MOVEMENT-PERMANENT']);
  const list = machine.steps(draft, 'zh-CN', today);
  expect(list.map(({ step, title }) => [step, title])).toEqual([
    [0, t('pt.form.step0')],
    [1, t('pt.form.step1')],
    [3, t('pt.form.step3')],
    [5, t('pt.form.step5')],
    [7, t('pt.form.step7')],
  ]);
  expect(list[0]).toEqual({
    step: 0,
    title: t('pt.form.step0'),
    hint: t('pt.form.intro'),
    sections: [{ id: 'scenario', collapsible: false }],
  });
  expect(list[1]).toEqual({
    step: 1,
    title: t('pt.form.step1'),
    sections: [
      { id: 'history', collapsible: false },
      { id: 'receipt', collapsible: false },
    ],
  });
  expect(list[3]).toEqual({
    step: 5,
    title: t('pt.form.step5'),
    sections: [
      {
        id: 'invProcedure',
        title: t('pt.section.invProcedure'),
        collapsible: true,
      },
    ],
  });
  expect(list[4].sections.map(({ id }) => id)).toEqual([
    'fmStatus',
    'fmFamily',
    'fmResidence',
    'fmDocuments',
  ]);
  // The routes come last on the first step.
  expect(
    questions(create(), 0).map(({ questions }) => questions.length),
  ).toEqual([4]);
  expect(shown(create(), 0)).toEqual([
    'pt-simulationDate *',
    'pt-route *',
    'pt-birthDate',
    'pt-targets *',
  ]);
  expect(shown(create(permanent), 0)).toEqual([
    'pt-simulationDate *',
    'pt-route *',
    'pt-birthDate',
  ]);

  const fresh = create(permanent);
  expect(machine.advance(fresh, 'zh-CN', today)).toEqual({
    draft: fresh,
    errors: { 'pt-route': t('pt.form.required') },
    done: false,
  });
  const chosen = edit(fresh, set('pt-route', 'other'));
  const second = machine.advance(chosen, 'en', today);
  expect(second).toEqual({
    draft: { ...chosen, step: 1 },
    errors: {},
    done: false,
  });
  expect(machine.back(second.draft, today).step).toBe(0);
  expect(machine.back(chosen, today)).toBe(chosen);
  expect(machine.goTo(chosen, 4, today).step).toBe(4);
  // Not a step this draft shows.
  expect(machine.goTo(chosen, 5, today)).toBe(chosen);
  // The last step checks every earlier step again.
  const last = { ...chosen, step: 4 };
  expect(machine.advance(last, 'en', today)).toEqual({
    draft: { ...last, step: 1 },
    errors: {
      'pt-permits': t('pt.form.listRequired', 'en'),
      'pt-trips': t('pt.form.listRequired', 'en'),
    },
    done: false,
  });
  const done = filled(permanent, ...history(twoCards));
  expect(done).toMatchObject({ completed: true, step: 4 });
  // A finished draft reopens at its first step, and an edit reopens it.
  expect(machine.resume(done, today).step).toBe(0);
  expect(edit(done, set('pt-birthDate', '1990-05-01')).completed).toBe(false);
  expect(machine.resume(second.draft, today)).toBe(second.draft);
  expect(machine.resume({ ...second.draft, step: 6 }, today).step).toBe(0);
});

test('questions use the standard types with their labels, values and states', () => {
  const draft = plain(
    [
      'PT-NATURALISATION',
      'PT-PERMANENT',
      'PT-GOLDEN-VISA',
      'PT-TEMPORARY-RENEWAL',
    ],
    {
      route: 'other',
      permits: [{ kind: 'temporary', from: '2024-03-01' }],
      trips: [],
      nationality: { meansSources: ['savings', 'employment'] },
      residence: {
        means: { otherAdults: 2, monthlyEligibleEur: 0 },
        travelDocumentValid: false,
      },
      investment: {
        operation: 'grant',
        investment: { kind: 'fund', portugalShare: 0.57 },
      },
      renewal: {
        purpose: 'family-reunification',
        familyRefugeeSponsor: { recognised: true, assessedOn: today },
      },
    },
  );
  expect(question(draft, 0, 'pt-simulationDate')).toEqual({
    id: 'pt-simulationDate',
    label: t('pt.field.simulationDate', 'en'),
    hint: t('pt.hint.simulationDate', 'en'),
    required: true,
    type: 'date',
    max: '9999-12-31',
    value: today,
    state: 'answered',
  });
  expect(question(draft, 0, 'pt-route')).toMatchObject({
    type: 'choice',
    required: true,
    blankLabel: t('pt.form.choose', 'en'),
    options: expect.arrayContaining([
      { value: 'cplp', label: t('pt.option.route.cplp', 'en') },
    ]),
    value: 'other',
  });
  expect(question(draft, 0, 'pt-birthDate')).toMatchObject({
    type: 'date',
    required: false,
    state: 'unanswered',
  });
  expect(question(draft, 0, 'pt-targets')).toEqual({
    id: 'pt-targets',
    label: t('pt.form.scope', 'en'),
    required: true,
    type: 'multiChoice',
    options: PT_TARGETS.map((target) => ({
      value: target,
      label: t(`pt.target.${target}`, 'en'),
    })),
    value: ['naturalisation', 'permanent', 'investment', 'renewal'],
    state: 'answered',
  });
  expect(question(draft, 1, 'pt-permits')).toMatchObject({
    type: 'list',
    required: true,
    canConfirmNone: true,
    state: 'answered',
    rows: [
      {
        id: 'pt-permits-0',
        label: `${t('pt.field.permits', 'en')} 1`,
        type: 'group',
        state: 'answered',
      },
    ],
  });
  expect(question(draft, 1, 'pt-permits-0-kind')).toMatchObject({
    type: 'choice',
    required: true,
    value: 'temporary',
  });
  expect(question(draft, 1, 'pt-permits-0-to')).toMatchObject({
    type: 'date',
    required: false,
    hint: t('pt.hint.permitTo', 'en'),
    state: 'unanswered',
  });
  expect(question(draft, 1, 'pt-trips')).toMatchObject({
    rows: [],
    state: 'none',
  });
  expect(question(create(permanent), 1, 'pt-trips')!.state).toBe('unanswered');
  expect(question(draft, 2, 'pt-nationality-meansSources')).toMatchObject({
    type: 'multiChoice',
    hint: t('pt.form.multiHint', 'en'),
    value: ['savings', 'employment'],
    required: false,
    state: 'answered',
  });
  expect(question(draft, 2, 'pt-nationality-meansSources')).not.toHaveProperty(
    'canConfirmNone',
  );
  // A group follows the questions it shows.
  expect(question(draft, 2, 'pt-nationality-crime')).toMatchObject({
    type: 'group',
    label: t('pt.field.crime', 'en'),
    state: 'unanswered',
  });
  expect(question(draft, 2, 'pt-nationality-crime')).not.toHaveProperty(
    'options',
  );
  expect(question(draft, 3, 'pt-residence-means-otherAdults')).toEqual({
    id: 'pt-residence-means-otherAdults',
    label: t('pt.field.otherAdults', 'en'),
    required: false,
    type: 'number',
    integer: true,
    min: 0,
    value: 2,
    state: 'answered',
  });
  expect(
    question(draft, 3, 'pt-residence-means-monthlyEligibleEur'),
  ).toMatchObject({
    type: 'number',
    integer: false,
    value: 0,
    state: 'answered',
  });
  expect(question(draft, 3, 'pt-residence-travelDocumentValid')).toEqual({
    id: 'pt-residence-travelDocumentValid',
    label: t('pt.field.travelDocumentValid', 'en'),
    required: false,
    type: 'boolean',
    options: [
      { value: 'yes', label: t('form.yes', 'en') },
      { value: 'no', label: t('form.no', 'en') },
    ],
    blankLabel: t('pt.form.unknown', 'en'),
    value: 'no',
    state: 'answered',
  });
  // A share is shown as a percentage.
  expect(question(draft, 5, 'pt-investment-investment-portugalShare')).toEqual({
    id: 'pt-investment-investment-portugalShare',
    label: t('pt.field.portugalShare', 'en'),
    required: false,
    type: 'number',
    integer: false,
    min: 0,
    max: 100,
    value: 57,
    state: 'answered',
  });
  // The refugee sponsor is asked for a date, which the hint names.
  const sponsor = question(draft, 6, 'pt-renewal-familyRefugeeSponsor')!;
  expect(sponsor).toMatchObject({ type: 'boolean', value: 'yes' });
  expect(sponsor.hint).toBe(
    t('pt.hint.familyRefugeeSponsor', 'en').replace('{assessmentDate}', today),
  );
  const moved = { ...draft, simulationDate: '2027-01-05' };
  expect(question(moved, 6, 'pt-renewal-familyRefugeeSponsor')).toMatchObject({
    hint: expect.stringContaining('2027-01-05'),
    state: 'unanswered',
  });
  // The blank choices read as the site's own.
  for (const locale of ['zh-CN', 'en'] as const) {
    expect(t('pt.form.choose', locale)).toBe(t('form.choose', locale));
    expect(t('pt.form.unknown', locale)).toBe(t('form.unknown', locale));
  }
});

test('edits write answers back, clear blanks and leave hidden or unknown questions alone', () => {
  const draft: PortugalDraft = {
    ...create([
      'PT-NATURALISATION',
      'PT-PERMANENT',
      'PT-EU-LONG-TERM',
      'PT-GOLDEN-VISA',
      'PT-TEMPORARY-RENEWAL',
    ]),
    route: 'other',
    permits: [{ kind: 'golden-visa', from: '2025-06-15', to: '2027-06-14' }],
    trips: [],
    completed: true,
  };
  const after = (...actions: EditAction[]) => edit(draft, ...actions);
  const open = { ...draft, completed: false };

  // Yes or no, choices, dates, numbers and percentages.
  expect(after(set('pt-residence-travelDocumentValid', 'no'))).toEqual({
    ...open,
    residence: { travelDocumentValid: false },
  });
  expect(
    after(
      set('pt-residence-tax', 'arrears'),
      set('pt-residence-travelDocumentValid', 'yes'),
      set('pt-residence-travelDocumentValid', null),
      set('pt-residence-tax', ''),
    ),
  ).toEqual(open);
  expect(after(set('pt-birthDate', ' 1990-05-01 ')).birthDate).toBe(
    '1990-05-01',
  );
  expect(
    after(set('pt-birthDate', '1990-05-01'), set('pt-birthDate', ' ')),
  ).not.toHaveProperty('birthDate');
  expect(
    after(
      set('pt-residence-means-otherAdults', '2'),
      set('pt-residence-means-monthlyEligibleEur', 1473.84),
    ).residence,
  ).toEqual({ means: { otherAdults: 2, monthlyEligibleEur: 1473.84 } });
  const share = 'pt-investment-investment-portugalShare';
  const fund = after(
    set('pt-investment-investment-kind', 'fund'),
    set(share, 60),
  );
  expect(fund.investment).toEqual({
    investment: { kind: 'fund', portugalShare: 0.6 },
  });
  expect(question(fund, 5, share)).toMatchObject({ value: 60 });
  for (const percentage of [0, 7, 28.5, 57, 100])
    expect(
      question(edit(fund, set(share, percentage)), 5, share),
    ).toMatchObject({ value: percentage });
  // Multiple choices keep the order ticked; none left is unanswered.
  const sources = 'pt-nationality-meansSources';
  const listed = after(set(sources, ['savings', 'employment']));
  expect(listed.nationality).toEqual({
    meansSources: ['savings', 'employment'],
  });
  expect(edit(listed, set(sources, [])).nationality).toEqual({});
  expect(edit(listed, set(sources, null)).nationality).toEqual({});

  // The refugee sponsor's answer keeps the date it was given for.
  const sponsor = 'pt-renewal-familyRefugeeSponsor';
  const family = after(
    set('pt-renewal-purpose', 'family-reunification'),
    set(sponsor, 'no'),
  );
  expect(family.renewal).toEqual({
    purpose: 'family-reunification',
    familyRefugeeSponsor: { recognised: false, assessedOn: today },
  });
  const later = edit(family, set('pt-simulationDate', '2027-01-05'));
  expect(question(later, 6, sponsor)!.state).toBe('unanswered');
  expect(later.renewal).toEqual(family.renewal);
  expect(edit(later, set(sponsor, 'yes')).renewal.familyRefugeeSponsor).toEqual(
    { recognised: true, assessedOn: '2027-01-05' },
  );
  expect(edit(family, set(sponsor, null)).renewal).toEqual({
    purpose: 'family-reunification',
  });

  // A group goes with its last answer.
  const crime = after(
    set('pt-nationality-crime-record', 'conviction'),
    set('pt-nationality-crime-years', 4),
  );
  expect(crime.nationality).toEqual({
    crime: { record: 'conviction', years: 4 },
  });
  // Answers that depended on a changed one go with it, there and at the root.
  expect(
    edit(crime, set('pt-nationality-crime-record', 'none')).nationality,
  ).toEqual({ crime: { record: 'none' } });
  expect(
    edit(crime, set('pt-nationality-crime-record', null)).nationality,
  ).toEqual({});
  const emancipated = after(
    set('pt-emancipation', 'recognized'),
    set('pt-emancipationFrom', '2008-01-01'),
  );
  expect(edit(emancipated, set('pt-emancipation', 'none'))).toEqual({
    ...open,
    emancipation: 'none',
  });
  // Those hidden by a procedure, a date or a target are kept.
  const entry = after(
    set('pt-investment-operation', 'grant'),
    set('pt-investment-entry', 'visa-free'),
    set('pt-investment-foreignRecordDate', '2026-12-01'),
    set('pt-investment-operation', 'renew'),
  );
  expect(entry.investment).toEqual({ operation: 'renew', entry: 'visa-free' });
  const amended = edit(
    after(set('pt-simulationDate', '2027-02-01')),
    set('pt-nationality-means-incomeBeforeFilingEur', 12000),
    set('pt-simulationDate', today),
  );
  expect(amended.nationality).toEqual({
    means: { incomeBeforeFilingEur: 12000 },
  });
  const web = edit(
    plain(['PT-PARTNER-NATIONALITY']),
    set('pt-partner-kind', 'marriage'),
    set('pt-targets', ['renewal', 'permanent']),
  );
  expect(web).toMatchObject({
    targets: ['permanent', 'renewal'],
    partner: { kind: 'marriage' },
  });
  expect(edit(web, set('pt-targets', [])).targets).toEqual([]);
  expect(edit(web, set('pt-targets', null)).targets).toEqual([]);

  // Lists: rows added and removed, none confirmed and taken back.
  const trips = 'pt-trips';
  const unanswered = after({ type: 'confirmNone', id: trips, none: false });
  expect(unanswered).not.toHaveProperty('trips');
  const row = edit(
    unanswered,
    { type: 'addRow', id: trips },
    set('pt-trips-0-departed', '2025-01-10'),
    { type: 'addRow', id: trips },
    set('pt-trips-1-departed', '2025-03-10'),
  );
  expect(row.trips).toEqual([
    { departed: '2025-01-10' },
    { departed: '2025-03-10' },
  ]);
  const one = edit(row, { type: 'removeRow', id: 'pt-trips-0' });
  expect(one.trips).toEqual([{ departed: '2025-03-10' }]);
  expect(edit(one, { type: 'removeRow', id: 'pt-trips-0' })).not.toHaveProperty(
    trips.slice(3),
  );
  expect(edit(one, none(trips))).toBe(one);
  expect(edit(unanswered, none(trips)).trips).toEqual([]);
  expect(
    edit(unanswered, { type: 'confirmNone', id: trips, none: false }),
  ).toBe(unanswered);
  const convictions = 'pt-residence-criminalSentence-convictions';
  const convicted = after(
    { type: 'addRow', id: convictions },
    set(`${convictions}-0-suspended`, 'yes'),
    set(`${convictions}-0-expresslyCountedSuspendedOffence`, 'yes'),
    set(`${convictions}-0-suspended`, 'no'),
  );
  expect(convicted.residence).toEqual({
    criminalSentence: { convictions: [{ suspended: false }] },
  });

  // Hidden or unknown questions and values a question does not take.
  for (const action of [
    set('pt-made-up', 'x'),
    set('pt-targets', ['partner']),
    set('pt-partner-kind', 'marriage'),
    set('pt-nationality-crime-years', 4),
    set('pt-investment-entry', 'visa-free'),
    set('pt-route', 'mars'),
    set('pt-route', 5),
    set('pt-residence-travelDocumentValid', 'maybe'),
    set('pt-birthDate', 1990),
    set('pt-residence-means-otherAdults', 'two'),
    set('pt-residence-means-otherAdults', Number.NaN),
    set(sources, ['savings', 'lottery']),
    set(sources, ['savings', 'savings']),
    set(sources, 'savings'),
    set(trips, '2025-01-10'),
    { type: 'addRow', id: 'pt-route' },
    { type: 'removeRow', id: trips },
    { type: 'removeRow', id: 'pt-trips-0' },
    { type: 'switchGroup', id: 'pt-nationality-crime', option: null },
    { type: 'confirmWindow', id: 'pt-permits' },
  ] as EditAction[])
    expect(after(action), JSON.stringify(action)).toBe(draft);
  const unscoped = create();
  expect(edit(unscoped, set('pt-targets', ['mars']))).toBe(unscoped);
  expect(edit(unscoped, set('pt-targets', ['partner', 'partner']))).toBe(
    unscoped,
  );
});

test('validation messages follow the locale and match the web’s keys', () => {
  const draft = plain(['PT-NATURALISATION', 'PT-PERMANENT', 'PT-GOLDEN-VISA'], {
    permits: [{ kind: 'temporary', from: '2024-03-01', to: '2023-03-01' }],
    trips: [{ departed: '2025-01-10' }] as never,
    pendingApplication: '2027-01-01',
    residence: { means: { otherAdults: 1.5, monthlyEligibleEur: -1 } },
    investment: {
      operation: 'grant',
      investment: { kind: 'fund', portugalShare: 1.2 },
    },
  });
  const expected = {
    0: { 'pt-route': 'pt.form.required' },
    1: {
      'pt-permits-0-to': 'pt.error.order',
      'pt-trips-0-returned': 'pt.form.required',
    },
    2: { 'pt-pendingApplication': 'pt.error.afterSimulation' },
    3: {
      'pt-residence-means-otherAdults': 'pt.error.integer',
      'pt-residence-means-monthlyEligibleEur': 'pt.error.number',
    },
    5: { 'pt-investment-investment-portugalShare': 'pt.error.percent' },
  } as const;
  for (const [step, errors] of Object.entries(expected)) {
    const at = Number(step);
    expect(validatePortugalStep({ ...draft, step: at })).toEqual(errors);
    for (const locale of ['zh-CN', 'en'] as const) {
      const messages = Object.fromEntries(
        Object.entries(errors).map(([id, key]) => [id, t(key, locale)]),
      );
      expect(machine.validateStep(draft, at, locale, today)).toEqual(messages);
      // The same messages on the questions themselves.
      expect(
        Object.fromEntries(
          all(questions(draft, at, locale)).flatMap(({ id, error }) =>
            error ? [[id, error]] : [],
          ),
        ),
      ).toEqual(messages);
    }
  }
  expect(machine.validateStep(create(), 0, 'zh-CN', today)).toEqual({
    'pt-route': t('pt.form.required'),
    'pt-targets': t('pt.form.routeError'),
  });
  // A step the draft does not show has no errors and no questions.
  const partner = plain(['PT-PARTNER-NATIONALITY'], { trips: 'x' as never });
  expect(machine.validateStep(partner, 1, 'en', today)).toEqual({});
  expect(machine.getQuestions(partner, 1, 'en', today)).toEqual([]);
});

test('a cleared assessment date is kept blank and unanswered, and the draft still reads', () => {
  const draft = edit(create(permanent), set('pt-route', 'other'));
  const cleared = edit(draft, set('pt-simulationDate', null));
  expect(cleared).toEqual({ ...draft, simulationDate: '' });
  expect(question(cleared, 0, 'pt-simulationDate')!.state).toBe('unanswered');
  expect(machine.validateStep(cleared, 0, 'en', today)).toEqual({
    'pt-simulationDate': t('pt.form.required', 'en'),
  });
  const stored = JSON.parse(JSON.stringify(machine.encodeStoredDraft(cleared)));
  expect(machine.decodeStoredDraft(stored, today)).toEqual({
    status: 'intact',
    draft: cleared,
    dropped: [],
  });
});

test.each(['2101-01-01', '9999-12-31'])(
  'a simulation date of %s leaves the same questions as a blank date',
  (date) => {
    const draft = plain(
      ['PT-PERMANENT', 'PT-NATURALISATION', 'PT-PARTNER-NATIONALITY'],
      {
        permits: [{ kind: 'temporary', from: '2025-01-01', to: '2028-01-01' }],
        nationality: { declaration: 'completed' },
        partner: { kind: 'marriage' },
      },
    );
    const blank = edit(draft, set('pt-simulationDate', null));
    const wrong = edit(draft, set('pt-simulationDate', date));
    for (const step of [1, 2, 8])
      expect(shown(wrong, step), `step ${step}`).toEqual(shown(blank, step));
    expect(question(wrong, 0, 'pt-simulationDate')).toHaveProperty(
      'value',
      date,
    );
    const lapsed = edit(draft, set('pt-simulationDate', '2028-01-02'));
    expect(question(lapsed, 1, 'pt-renewal-receiptIssuedOn')).toBeDefined();
    expect(
      question(lapsed, 2, 'pt-nationality-declarationReadAloud'),
    ).toBeDefined();
    expect(question(lapsed, 8, 'pt-partner-marriageRegistered')).toBeDefined();

    const cards: PortugalDraft = {
      ...draft,
      permits: [...draft.permits!, { kind: 'temporary', from: '2029-01-01' }],
    };
    expect(shown(edit(cards, set('pt-simulationDate', date)), 1)).toEqual(
      shown(edit(cards, set('pt-simulationDate', null)), 1),
    );
    const renewed = edit(cards, set('pt-simulationDate', '2029-01-02'));
    expect(
      question(renewed, 1, 'pt-renewal-processedBetweenCards'),
    ).toBeDefined();
  },
);

test('active answers drop the step, completion and hidden answers, with sorted keys', () => {
  const draft: PortugalDraft = {
    ...create(['PT-PERMANENT', 'PT-TEMPORARY-RENEWAL']),
    step: 3,
    route: 'other',
    trips: [],
    permits: [{ kind: 'temporary', from: '2024-03-01' }],
    residence: { tax: 'compliant', means: { region: 'azores' } },
    longTerm: { basis: 'ordinary' },
    renewal: { purpose: 'employment', familyHousing: 'meets' },
  };
  const active = machine.activeAnswers(draft);
  expect(JSON.stringify(active)).toBe(
    '{"answers":{"permits":[{"from":"2024-03-01","kind":"temporary"}],"renewal":{"purpose":"employment"},"residence":{"means":{"region":"azores"},"tax":"compliant"},"route":"other","trips":[]},"goals":["permanent","renewal"],"simulationDate":"2026-12-26"}',
  );
  expect(machine.activeAnswers({ ...draft, step: 6, completed: true })).toEqual(
    active,
  );
  expect(machine.activeAnswers(create())).toEqual({
    answers: {},
    goals: [],
    simulationDate: today,
  });
  // The goals follow the questionnaire, whatever order an old link has.
  expect(
    machine.activeAnswers({ ...create(), targets: ['partner', 'permanent'] }),
  ).toMatchObject({ goals: ['permanent', 'partner'] });
});

// The app's acceptance cases: only the nationality, permits and trips are
// answered, through each template's scope.
test.each<
  [string, Permit[], Trip[], nationality: string, permanent: string, eu: string]
>([
  ['two cards', twoCards, [], '2034-03-02', '2029-03-02', '2029-03-02'],
  [
    'seven months away',
    twoCards,
    [['2025-02-01', '2025-09-02']],
    '2034-03-02',
    '2029-03-02',
    '2030-09-03',
  ],
  [
    'study first',
    [
      ['study', '2022-09-01', '2024-08-31'],
      ['temporary', '2024-09-01', '2026-08-31'],
      ['temporary', '2026-09-01', '2029-08-31'],
    ],
    [],
    '2032-09-02',
    '2027-09-02',
    '2028-09-03',
  ],
  [
    'nine months between two cards',
    [
      ['temporary', '2023-03-01', '2025-02-28'],
      ['temporary', '2025-12-01', '2028-11-30'],
    ],
    [],
    '2033-12-03',
    '2030-12-02',
    '2030-12-02',
  ],
])(
  'the templates give the date on time alone, written back (%s)',
  (_, permits, trips, ...expected) => {
    const residence = filled(permanent, ...history(permits, trips));
    const nationality = filled(naturalisation, ...history(permits, trips));
    for (const [draft, id, date] of [
      [nationality, 'PT-NATURALISATION', expected[0]],
      [residence, 'PT-PERMANENT', expected[1]],
      [residence, 'PT-EU-LONG-TERM', expected[2]],
    ] as const) {
      expect(pathwayOf(draft, id), id).toMatchObject({
        status: 'UNKNOWN',
        timeStatus: 'FUTURE',
      });
      expect(datesOf(draft, id), id).toEqual([
        {
          type: 'timeOnly',
          date,
          label: t('country.timeDate', 'en'),
          writeBack: true,
          blockedBy: [],
        },
      ]);
    }
    expect(run(residence).columns[0].pathways.map(({ id }) => id)).toEqual(
      permanent,
    );
  },
);

test('with a trip and the years there by the permits, time is open and has no date', () => {
  const permits: Permit[] = [['temporary', '2015-01-01', '2028-12-31']];
  const draft = (...trips: Trip[]) =>
    filled(naturalisation, ...history(permits, trips));
  for (const [trips, timeStatus] of [
    [[], 'MET'],
    [[['2024-02-01', '2024-03-01']], 'UNKNOWN'],
  ] satisfies [Trip[], string][])
    expect(pathwayOf(draft(...trips), 'PT-NATURALISATION')).toMatchObject({
      status: 'UNKNOWN',
      timeStatus,
      dates: [],
    });
});

test('the golden visa template gives both ends of the renewal window, shown only', () => {
  const window = (from: string, to: string, locale: Locale = 'en') => [
    {
      type: 'renewalWindow',
      date: from,
      label: t('pt.result.renewalOpens', locale),
      writeBack: false,
      blockedBy: [],
    },
    {
      type: 'renewalWindow',
      date: to,
      label: t('pt.result.renewalDeadline', locale),
      writeBack: false,
      blockedBy: [],
    },
  ];
  const draft = filled(
    goldenVisa,
    ...history(goldenCards, [
      ['2023-06-25', '2024-08-01'],
      ['2024-08-16', '2026-07-01'],
      ['2026-07-16', '2027-05-01'],
    ]),
  );
  expect(draft.investment).toEqual({});
  const result = run(draft, 'zh-CN');
  expect(result.columns[0]).toMatchObject({
    id: 'pt.current-law',
    ruleSet: { id: 'pt.current-law', kind: 'LAW', status: 'CURRENT_LAW' },
  });
  expect(
    result.columns[0].pathways.map(({ id, dates }) => [id, dates]),
  ).toEqual([
    [
      'PT-PERMANENT',
      [
        {
          type: 'timeOnly',
          date: '2028-06-16',
          label: t('country.timeDate'),
          writeBack: true,
          blockedBy: [],
        },
      ],
    ],
    ['PT-GOLDEN-VISA', window('2027-03-16', '2027-05-15', 'zh-CN')],
  ]);
  // Each label says on its own which end it is.
  expect(t('pt.result.renewalOpens')).toBe('最早可以递交续期');
  expect(t('pt.result.renewalDeadline')).toBe('最晚递交续期');

  // Days still short in the period that runs past the renewal leave it, and
  // the date of permanent residence.
  const renewal = (trips: Trip[], ...actions: EditAction[]) =>
    datesOf(
      filled(goldenVisa, ...history(goldenCards, trips), ...actions),
      'PT-GOLDEN-VISA',
    );
  const weekly = [2023, 2024, 2025, 2026].map((year): Trip => [
    `${year}-07-08`,
    `${year + 1}-07-02`,
  ]);
  for (const trips of [weekly, [['2026-06-16', '2027-05-05']] as Trip[]]) {
    expect(renewal(trips)).toEqual(window('2027-03-16', '2027-05-15'));
    expect(
      datesOf(
        filled(goldenVisa, ...history(goldenCards, trips)),
        'PT-PERMANENT',
      ),
    ).toMatchObject([{ date: '2028-06-16', writeBack: true }]);
  }
  // None once a period is over short of its days, the investment has ended,
  // the permit is cancelled or the renewal is filed.
  const cancelled = [
    set('pt-renewal-residencePermitCancelled', 'yes'),
    set('pt-residence-statusCancellation', 'barred'),
  ];
  expect(renewal([['2024-06-16', '2026-06-20']])).toEqual([]);
  for (const action of [
    set('pt-investment-maintenance', 'ended'),
    set('pt-investment-investmentReview', 'barred'),
    ...cancelled,
  ])
    expect(renewal([], action), JSON.stringify(action)).toEqual([]);
  expect(
    renewal(
      [],
      set('pt-simulationDate', '2027-04-15'),
      set('pt-renewal-filedOn', '2027-04-10'),
    ),
  ).toEqual([]);
  // An open answer about the investment leaves it.
  expect(renewal([], set('pt-investment-maintenance', 'changed'))).toEqual(
    window('2027-03-16', '2027-05-15'),
  );

  const ordinary = (...actions: EditAction[]) =>
    datesOf(
      filled(
        ['PT-TEMPORARY-RENEWAL'],
        ...history([['temporary', '2024-03-01', '2027-02-28']]),
        ...actions,
      ),
      'PT-TEMPORARY-RENEWAL',
    );
  expect(ordinary()).toEqual(window('2026-11-30', '2027-01-29'));
  for (const date of ['filedOn', 'receiptIssuedOn', 'paymentProofIssuedOn'])
    expect(ordinary(set(`pt-renewal-${date}`, '2026-12-10')), date).toEqual([]);
  expect(ordinary(set('pt-simulationDate', '2027-01-30'))).toEqual([]);
  for (const action of cancelled)
    expect(ordinary(action), JSON.stringify(action)).toEqual([]);
});

test('either answer that the permit was cancelled ends the window and bars the date', () => {
  const golden = filled(goldenVisa, ...history(goldenCards));
  const permanentDate = { type: 'timeOnly', date: '2028-06-16' };
  expect(datesOf(golden, 'PT-GOLDEN-VISA')).toHaveLength(2);
  expect(datesOf(golden, 'PT-PERMANENT')).toMatchObject([
    { ...permanentDate, writeBack: true },
  ]);
  // On step 6 the question about the renewal, on step 3 the finding.
  for (const answer of [
    set('pt-renewal-residencePermitCancelled', 'yes'),
    set('pt-residence-statusCancellation', 'barred'),
  ]) {
    const draft = edit(golden, answer);
    expect(datesOf(draft, 'PT-GOLDEN-VISA')).toEqual([]);
    expect(checkOf(draft, 'PT-GOLDEN-VISA', 'PT-D08')?.status).toBe('NOT_MET');
    expect(datesOf(draft, 'PT-PERMANENT')).toMatchObject([
      { ...permanentDate, writeBack: false, blockedBy: ['PT-B01-TITLE'] },
    ]);
  }
  // Asked for an ordinary renewal, it bars both permanent statuses.
  const renewing = filled(
    [...permanent, 'PT-TEMPORARY-RENEWAL'],
    ...history(twoCards),
    set('pt-renewal-residencePermitCancelled', 'yes'),
  );
  for (const [id, check] of [
    ['PT-PERMANENT', 'PT-B01-TITLE'],
    ['PT-EU-LONG-TERM', 'PT-C01-TITLE'],
  ] as const)
    expect(datesOf(renewing, id), id).toMatchObject([
      { date: '2029-03-02', writeBack: false, blockedBy: [check] },
    ]);
  expect(checkOf(renewing, 'PT-TEMPORARY-RENEWAL', 'PT-E01')?.status).toBe(
    'NOT_MET',
  );
  // Nationality rests on the same permit, where a pathway beside it asks.
  expect(
    datesOf(
      filled(
        [...naturalisation, 'PT-PERMANENT'],
        ...history(twoCards),
        set('pt-residence-statusCancellation', 'barred'),
      ),
      'PT-NATURALISATION',
    ),
  ).toMatchObject([
    { date: '2034-03-02', writeBack: false, blockedBy: ['PT-A02-TITLE'] },
  ]);
});

test('a card entered as ending 9999-12-31, for no end, is read beside a newer one', () => {
  for (const kind of ['temporary', 'golden-visa', 'study']) {
    const draft = filled(
      [...naturalisation, ...permanent, 'PT-GOLDEN-VISA'],
      ...history([
        [kind, '2020-01-01', '9999-12-31'],
        [kind, '2021-01-01', '2028-12-31'],
      ]),
    );
    for (const step of steps(draft))
      expect(questions(draft, step), kind).not.toHaveLength(0);
    expect(run(draft).columns[0].pathways, kind).toHaveLength(4);
  }
});

// Each on an answer the questionnaire asks, with the date two years on.
const partner = (...actions: EditAction[]) =>
  filled(
    ['PT-PARTNER-NATIONALITY'],
    set('pt-partner-kind', 'marriage'),
    set('pt-partner-relationshipFrom', '2025-06-01'),
    set('pt-partner-current', 'yes'),
    set('pt-partner-portuguesePartner', 'yes'),
    set('pt-partner-partnerPortugueseSince', '1990-01-01'),
    set('pt-partner-registrationAccepted', 'yes'),
    ...actions,
  );
const conviction = [
  set('pt-nationality-crime-record', 'conviction'),
  set('pt-nationality-crime-final', 'yes'),
  set('pt-nationality-crime-imprisonment', 'yes'),
  set('pt-nationality-crime-effective', 'yes'),
  set('pt-nationality-crime-years', 4),
  set('pt-nationality-crime-punishableInPortugal', 'yes'),
  set('pt-nationality-crime-category', 'specified-serious-offence'),
];
const sentence = 'pt-residence-criminalSentence';
const sentenced = (date: string, years = 2) => [
  set(`${sentence}-scope`, 'complete'),
  set(`${sentence}-permanentWindowVerified`, 'yes'),
  { type: 'addRow', id: `${sentence}-convictions` } as const,
  set(`${sentence}-convictions-0-date`, date),
  set(`${sentence}-convictions-0-years`, years),
  set(`${sentence}-convictions-0-fallsUnderPortugueseRule`, 'yes'),
  set(`${sentence}-convictions-0-suspended`, 'no'),
];
const drafted = (id: PortugalPathwayId, ...actions: EditAction[]) =>
  id === 'PT-PARTNER-NATIONALITY'
    ? partner(...actions)
    : filled(
        id === 'PT-NATURALISATION' ? naturalisation : permanent,
        ...history(twoCards),
        ...actions,
      );
const blockedBy = (id: PortugalPathwayId, ...actions: EditAction[]) => {
  const [date, ...others] = datesOf(drafted(id, ...actions), id);
  expect(date.type).toBe('timeOnly');
  expect(others).toEqual([]);
  expect(date.writeBack).toBe(!date.blockedBy.length);
  return date.blockedBy;
};

const bars: [
  PortugalPathwayId,
  keyof typeof ptConditionTitles,
  EditAction[],
][] = [
  [
    'PT-PERMANENT',
    'PT-B01-TITLE',
    [set('pt-residence-statusCancellation', 'barred')],
  ],
  [
    'PT-PERMANENT',
    'PT-B02',
    [
      set(`${sentence}-scope`, 'complete'),
      set(`${sentence}-permanentWindowVerified`, 'yes'),
      set(`${sentence}-totalYears`, 1.5),
    ],
  ],
  [
    'PT-PERMANENT',
    'PT-B02-GENERAL',
    [set('pt-residence-generalRefusal-review', 'barred')],
  ],
  [
    'PT-EU-LONG-TERM',
    'PT-C01-TITLE',
    [set('pt-residence-statusCancellation', 'barred')],
  ],
  [
    'PT-EU-LONG-TERM',
    'PT-C01-CATEGORY',
    [set('pt-longTerm-currentCategory', 'seasonal')],
  ],
  [
    'PT-EU-LONG-TERM',
    'PT-C02',
    [
      set('pt-longTerm-basis', 'international-protection'),
      set('pt-longTerm-protectionApplicationDate', '2024-03-01'),
      set('pt-longTerm-qualifyingProtectionGranted', 'yes'),
      set('pt-longTerm-protectionContinuityVerified', 'yes'),
      set('pt-longTerm-protectionWithdrawal', 'barred'),
    ],
  ],
  ['PT-EU-LONG-TERM', 'PT-C08', [set('pt-longTerm-publicOrder', 'barred')]],
  [
    'PT-NATURALISATION',
    'PT-A-STATELESS',
    [
      set('pt-route', 'stateless'),
      set('pt-nationality-statelessRecognized', 'no'),
    ],
  ],
  [
    'PT-NATURALISATION',
    'PT-A06',
    [set('pt-nationality-declaration', 'refused')],
  ],
  [
    'PT-NATURALISATION',
    'PT-A07',
    [set('pt-nationality-crime-review', 'barred')],
  ],
  ['PT-NATURALISATION', 'PT-A07', conviction],
  ['PT-NATURALISATION', 'PT-A08', [set('pt-nationality-security', 'barred')]],
  ['PT-NATURALISATION', 'PT-A09', [set('pt-nationality-sanctions', 'barred')]],
  [
    'PT-PARTNER-NATIONALITY',
    'PT-G03-CRIME',
    [set('pt-nationality-crime-review', 'barred')],
  ],
  ['PT-PARTNER-NATIONALITY', 'PT-G03-CRIME', conviction],
  [
    'PT-PARTNER-NATIONALITY',
    'PT-G03-SECURITY',
    [set('pt-nationality-security', 'barred')],
  ],
  [
    'PT-PARTNER-NATIONALITY',
    'PT-G03-SANCTIONS',
    [set('pt-nationality-sanctions', 'barred')],
  ],
];

test('what bars a date is titled as a condition, as on the policy page', () => {
  // The app lists these titles as the conditions not met on the date.
  const conditions: Record<string, [string, string]> = {
    'PT-A02-TITLE': ['居留许可没有被注销', 'Residence permit not cancelled'],
    'PT-B02': [
      '近年在葡刑期没有超过上限',
      'Recent prison sentences in Portugal within the limit',
    ],
    'PT-B02-GENERAL': [
      '没有 SIS、葡萄牙判刑或 UCFE 方面的拒绝事由',
      'No ground for refusal from SIS, Portuguese convictions or UCFE',
    ],
    'PT-C02': [
      '国际保护没有被撤销或拒绝续予',
      'International protection not withdrawn or refused renewal',
    ],
    'PT-C08': [
      '没有公序或公共安全方面的障碍',
      'No public order or public security bar',
    ],
    'PT-A-STATELESS': ['已获无国籍人认定', 'Recognised as stateless'],
    'PT-A07': [
      '重罪刑期没有超过国籍法上限',
      'No conviction that reaches the nationality law’s threshold',
    ],
    'PT-A08': [
      '不构成国家安全或国防威胁',
      'No threat to national security or defence',
    ],
    'PT-A09': [
      '不受联合国或欧盟限制措施',
      'Not subject to UN or EU restrictive measures',
    ],
  };
  const same: Record<string, string> = {
    'PT-B01-TITLE': 'PT-A02-TITLE',
    'PT-C01-TITLE': 'PT-A02-TITLE',
    'PT-G03-CRIME': 'PT-A07',
    'PT-G03-SECURITY': 'PT-A08',
    'PT-G03-SANCTIONS': 'PT-A09',
  };
  for (const [id, check, actions] of bars) {
    const titles = (['zh-CN', 'en'] as const).map(
      (locale) =>
        run(drafted(id, ...actions), locale)
          .columns[0].pathways.find((pathway) => pathway.id === id)
          ?.checks.find((item) => item.id === check)?.title,
    );
    const expected = conditions[same[check] ?? check];
    if (expected) expect(titles, check).toEqual(expected);
    // The policy page has one title for both nationality laws.
    if (check !== 'PT-G03-CRIME')
      expect(titles, check).toEqual(ptConditionTitles[check]);
  }
  expect(ptConditionTitles['PT-A02-TITLE']).toEqual(conditions['PT-A02-TITLE']);
  expect(ptConditionTitles['PT-G03-CRIME']).toEqual([
    '没有刑事障碍或异议事由',
    'No criminal bar or ground for opposition',
  ]);
});

test.each(bars)('%s: %s bars writing the date back', (id, check, actions) => {
  expect(blockedBy(id)).toEqual([]);
  expect(blockedBy(id, ...actions)).toEqual([check]);
  // Only an answer that settles it does: under review is still open.
  const pending = actions.map((action) =>
    action.type === 'set' && action.value === 'barred'
      ? { ...action, value: 'pending' }
      : action,
  );
  if (JSON.stringify(pending) !== JSON.stringify(actions))
    expect(blockedBy(id, ...pending)).toEqual([]);
});

test('preparation never bars writing the date back', () => {
  const housing = [
    set('pt-residence-means-officialAssessment', 'barred'),
    set('pt-residence-accommodation', 'none'),
    set('pt-residence-healthCoverage', 'none'),
    set('pt-residence-language-kind', 'none'),
    set('pt-residence-tax', 'arrears'),
    set('pt-residence-socialSecurity', 'arrears'),
    set('pt-residence-travelDocumentValid', 'no'),
    set('pt-residence-criminalRecordAvailable', 'no'),
    set('pt-residence-fees-column', 'left'),
    set('pt-residence-fees-paid', 'no'),
    set('pt-longTerm-memberStateChecks', 'barred'),
  ];
  for (const id of permanent) {
    expect(pathwayOf(drafted(id, ...housing), id).status).toBe('NOT_MET');
    expect(blockedBy(id, ...housing)).toEqual([]);
  }
  // Portuguese, the two tests and means, each on a date it is not met on:
  // before the amended nationality regulation, and under it.
  for (const [permits, answers, unmet] of [
    [
      [['temporary', '2016-12-29']],
      [
        set('pt-nationality-newLanguageAccepted', 'no'),
        set('pt-nationality-cultureAccepted', 'no'),
        set('pt-nationality-civicsAccepted', 'no'),
        set('pt-nationality-documentsReady', 'no'),
      ],
      ['PT-A03', 'PT-A04', 'PT-A05', 'PT-A11'],
    ],
    [
      twoCards,
      [
        set('pt-simulationDate', '2027-02-01'),
        set('pt-nationality-language-kind', 'none'),
        set('pt-nationality-means-incomeBeforeFilingEur', 0),
        set('pt-nationality-meansSources', ['employment']),
      ],
      ['PT-A03', 'PT-A10'],
    ],
  ] satisfies [Permit[], EditAction[], string[]][]) {
    const draft = filled(naturalisation, ...history(permits), ...answers);
    for (const check of unmet)
      expect(checkOf(draft, 'PT-NATURALISATION', check)?.status, check).toBe(
        'NOT_MET',
      );
    expect(datesOf(draft, 'PT-NATURALISATION')).toMatchObject([
      { type: 'timeOnly', writeBack: true, blockedBy: [] },
    ]);
  }
  expect(
    blockedBy(
      'PT-PARTNER-NATIONALITY',
      set('pt-partner-connectionReview', 'barred'),
      set('pt-partner-documentsReady', 'no'),
    ),
  ).toEqual([]);
  // Long absences only may lead to a cancellation.
  const away = filled(
    permanent,
    ...history(twoCards, [['2025-02-01', '2025-09-02']]),
  );
  expect(
    checkOf(away, 'PT-PERMANENT', 'PT-B01-CANCELLATION-RISK')?.status,
  ).toBe('NOT_MET');
  expect(datesOf(away, 'PT-PERMANENT')).toMatchObject([{ writeBack: true }]);
});

test('protection an absence interrupted is dated by the permits, or not at all', () => {
  const dates = (permits: Permit[], ...actions: EditAction[]) =>
    datesOf(
      filled(
        permanent,
        ...history(permits, [['2021-05-01', '2022-01-10']]),
        set('pt-longTerm-basis', 'international-protection'),
        set('pt-longTerm-protectionApplicationDate', '2019-03-01'),
        set('pt-longTerm-qualifyingProtectionGranted', 'yes'),
        ...actions,
      ),
      'PT-EU-LONG-TERM',
    );
  const permits: Permit[] = [['temporary', '2023-06-01', '2028-05-31']];
  const granted = set('pt-longTerm-protectionGrantedOn', '2023-05-20');
  expect(dates(permits, granted)).toMatchObject([
    { type: 'timeOnly', date: '2028-06-02', writeBack: true, blockedBy: [] },
  ]);
  expect(
    dates(permits, granted, set('pt-longTerm-protectionWithdrawal', 'barred')),
  ).toMatchObject([{ writeBack: false, blockedBy: ['PT-C02'] }]);
  // Without the day it was granted, or a permit since.
  expect(dates(permits)).toEqual([]);
  expect(dates([])).toEqual([]);
});

// Task 290.
test('a permit held while a claim for protection is decided is its own kind', () => {
  const wait: Permit = ['protection-pending', '2019-06-01', '2023-05-31'];
  const draft = filled(
    [...naturalisation, ...permanent],
    ...history([wait, ['temporary', '2023-06-01']]),
  );
  const kind = (locale: Locale) => {
    const found = all(questions(draft, 1, locale)).find(
      ({ id }) => id === 'pt-permits-0-kind',
    );
    if (found?.type !== 'choice') throw new Error('no question on the kind');
    return found.options.find(({ value }) => value === wait[0])?.label;
  };
  expect(kind('zh-CN')).toBe(
    '等候国际保护决定期间的许可（autorização de residência provisória）',
  );
  expect(kind('en')).toMatch(
    /^Permit held while a claim for international protection is decided/,
  );
  expect(
    (['PT-NATURALISATION', 'PT-PERMANENT', 'PT-EU-LONG-TERM'] as const).map(
      (id) => datesOf(draft, id)?.[0].date,
    ),
  ).toEqual(['2029-06-02', '2028-06-02', '2028-06-02']);
  const stored = JSON.parse(JSON.stringify(machine.encodeStoredDraft(draft)));
  expect(machine.decodeStoredDraft(stored, today)).toEqual({
    status: 'intact',
    draft,
    dropped: [],
  });
});

// Task 293.
test('a title for temporary protection is its own kind, and only perhaps counts', () => {
  const title: Permit = ['temporary-protection', '2022-04-01', '2023-03-31'];
  const work: Permit = ['temporary', '2025-09-01'];
  const draft = filled(
    [...naturalisation, ...permanent],
    ...history([title, work]),
  );
  const label = (locale: Locale) => {
    const found = all(questions(draft, 1, locale)).find(
      ({ id }) => id === 'pt-permits-0-kind',
    );
    if (found?.type !== 'choice') throw new Error('no question on the kind');
    return found.options.find(({ value }) => value === title[0])?.label;
  };
  expect(label('zh-CN')).toBe('临时保护证件（Título de Proteção Temporária）');
  expect(label('en')).toBe(
    'Temporary protection title (Título de Proteção Temporária)',
  );
  const ids = ['PT-NATURALISATION', 'PT-PERMANENT', 'PT-EU-LONG-TERM'] as const;
  const dates = (from: PortugalDraft) =>
    ids.map((id) => datesOf(from, id)?.[0].date);
  expect(dates(draft)).toEqual(['2035-09-02', '2030-09-02', '2030-09-02']);
  // Entered as a temporary permit it counts as before, in full.
  const old = edit(draft, set('pt-permits-0-kind', 'temporary'));
  expect(dates(edit(old, set('pt-permits-0-to', '2025-08-31')))).toEqual([
    '2032-04-02',
    '2027-04-02',
    '2027-04-02',
  ]);
  for (const from of [draft, old]) {
    const stored = JSON.parse(JSON.stringify(machine.encodeStoredDraft(from)));
    expect(machine.decodeStoredDraft(stored, today)).toEqual({
      status: 'intact',
      draft: from,
      dropped: [],
    });
  }
  // A comparison takes no such title as renewed.
  const held = filled(permanent, ...history([title]));
  expect(run(held).renewedCards).toBeUndefined();
});

// Task 293: art. 125 n.º 2 b bars those who hold it when they apply.
test('a permit changed for by then is judged on the record, not on the category answered now', () => {
  const category = 'pt-longTerm-currentCategory';
  const changed = filled(
    permanent,
    ...history([
      ['temporary-protection', '2022-03-10', '2023-03-09'],
      ['temporary', '2027-03-01'],
    ]),
    set(category, 'temporary-protection'),
  );
  const status = (from: PortugalDraft) =>
    checkOf(from, 'PT-EU-LONG-TERM', 'PT-C01-CATEGORY')?.status;
  expect(status(changed)).toBe('NOT_MET');
  expect(datesOf(changed, 'PT-EU-LONG-TERM')).toMatchObject([
    { type: 'timeOnly', date: '2032-03-02', writeBack: true, blockedBy: [] },
  ]);
  // The same on another date to compare, but not on the questionnaire's own.
  const { whatif } = portugalModule;
  const on = (simulationDate: string, from = changed) =>
    whatif.apply(from, { ...whatif.initial(from), simulationDate });
  expect(status(on('2032-03-02'))).toBe('UNKNOWN');
  expect(status(on('2027-02-28'))).toBe('NOT_MET');
  expect(on(changed.simulationDate)).toEqual(activePortugalAnswers(changed));
  // And with the questionnaire's date changed, where it is asked again.
  const dated = (from: PortugalDraft, ...dates: (string | null)[]) =>
    dates.reduce(
      (draft, date) => edit(draft, set('pt-simulationDate', date)),
      from,
    );
  const asked = (from: PortugalDraft) => {
    const found = question(from, 4, category);
    return found && 'value' in found ? found.value : found?.state;
  };
  const later = dated(changed, '2032-03-02');
  for (const date of ['2027-02-28', '2027-03-01', '2032-03-02'])
    expect(machine.activeAnswers(dated(changed, date)), date).toEqual(
      machine.activeAnswers(on(date)),
    );
  expect(asked(changed)).toBe('temporary-protection');
  expect(asked(later)).toBe('unanswered');
  expect(status(later)).toBe('UNKNOWN');
  // Whatever the year reads while it is typed, and back again.
  const typed = ['0002-03-02', '0020-03-02', '0203-03-02'];
  expect(asked(dated(changed, null))).toBe('temporary-protection');
  expect(asked(dated(changed, null, ...typed, '2032-03-02'))).toBe(
    'unanswered',
  );
  for (const back of [today, '2027-02-28']) {
    const again = dated(later, null, ...typed, back);
    expect(asked(again)).toBe('temporary-protection');
    expect(status(again)).toBe('NOT_MET');
  }
  // The first date is the one it was answered for, once there was one.
  const seasonal = filled(
    permanent,
    ...history([['temporary', '2024-03-01']]),
    set(category, 'seasonal'),
  );
  expect(asked(dated(seasonal, ...typed, '2027-01-10'))).toBe('seasonal');
  const undated = edit(
    seasonal,
    set('pt-simulationDate', null),
    set(category, 'seasonal'),
  );
  expect(asked(dated(undated, '2027-01-10'))).toBe('seasonal');
  // Answered then, it is the answer for that date.
  const answered = edit(later, set(category, 'qualifying'));
  expect(asked(answered)).toBe('qualifying');
  expect(status(answered)).toBe('MET');
  expect(asked(dated(answered, '2033-01-01'))).toBe('qualifying');
  expect(asked(dated(answered, today))).toBe('temporary-protection');
  // It is kept with the draft, for either answer; a date that cannot be read
  // is not.
  const stored = (draft: PortugalDraft) =>
    machine.decodeStoredDraft(
      JSON.parse(JSON.stringify(machine.encodeStoredDraft(draft))),
      today,
    );
  expect(stored(later)).toEqual({
    status: 'intact',
    draft: later,
    dropped: [],
  });
  const broken = {
    ...later,
    longTerm: { ...later.longTerm, currentCategoryOn: '2026-13-01' },
  };
  expect(stored(broken)).toMatchObject({ status: 'intact', dropped: [] });
  expect(asked(stored(broken).draft!)).toBe('temporary-protection');
  expect(decodePortugalDraft(broken)).toBeUndefined();
  expect(decodePortugalDraft(later)?.longTerm).toEqual(later.longTerm);
  // The hint beside a permit goes by the answer shown.
  const pending = filled(
    permanent,
    ...history([
      ['protection-pending', '2026-01-01'],
      ['temporary', '2027-03-01'],
    ]),
    set(category, 'protection-pending'),
  );
  const hint = (from: PortugalDraft) =>
    question(from, 1, 'pt-permits-1-kind')?.hint;
  expect(hint(pending)).toContain('while your claim for international');
  expect(hint(dated(pending, '2027-03-01'))).not.toContain('your claim');
  // A renewal of the same kind keeps it, here as in the comparison.
  const study = filled(
    permanent,
    ...history([
      ['study', '2024-09-01', '2027-02-28'],
      ['study', '2027-03-01', '2029-02-28'],
    ]),
    set(category, 'study'),
  );
  expect(status(on('2027-03-01', study))).toBe('NOT_MET');
  expect(status(dated(study, '2027-03-01'))).toBe('NOT_MET');
  expect(asked(dated(study, '2027-03-01'))).toBe('study');
  // Without that permit the answer stands.
  const [date] = datesOf(
    filled(
      permanent,
      ...history([['temporary', '2024-03-01']]),
      set(category, 'seasonal'),
    ),
    'PT-EU-LONG-TERM',
  );
  expect(date.blockedBy).toEqual(['PT-C01-CATEGORY']);
});

// Task 290.
describe('a permit entered as temporary beside answers on protection', () => {
  const id = 'pt-permits-0-kind';
  const hint = (draft: PortugalDraft, locale: Locale = 'zh-CN') =>
    all(questions(draft, 1, locale)).find((item) => item.id === id)!.hint;
  const plainDraft = filled(
    permanent,
    ...history([['temporary', '2023-06-01']]),
  );
  const basis = 'pt-longTerm-basis';

  // Task 293: whatever the answers, it may be a title for temporary protection.
  const displaced =
    '这张若是临时保护证件（Título de Proteção Temporária，发给从乌克兰来的人），请改选“临时保护证件”，它的时间算法不同。';

  test('is offered its own kinds, beside that row', () => {
    expect(hint(plainDraft)).toBe(displaced);
    expect(hint(plainDraft, 'en')).toMatch(
      /^If this is a temporary protection title \(Título de Proteção Temporária, issued to people displaced from Ukraine\), choose that type instead/,
    );
    const spoken = edit(plainDraft, set(basis, 'international-protection'));
    expect(hint(spoken)?.endsWith(displaced)).toBe(true);
    expect(hint(spoken, 'en')).toContain('leave it as it is. If this is a');
    expect(hint(spoken)).toMatch(
      /^这张若是等候国际保护决定期间的许可，或者是获得国际保护后依据庇护法签发的居留许可，请改选对应的类型/,
    );
    expect(hint(spoken, 'en')).toMatch(
      /^If this is the permit held while your claim for international protection was decided, or the one issued under the asylum law once it was granted,/,
    );
    // Its answer stays, and nothing stops the questionnaire.
    expect(machine.validateStep(spoken, 1, 'zh-CN', today)).toEqual({});
    expect(spoken.permits).toEqual(plainDraft.permits);
    for (const kind of [
      'international-protection',
      'protection-pending',
      'temporary-protection',
    ])
      expect(hint(edit(spoken, set(id, kind)))).toBeUndefined();
  });

  test('only where the answers shown say so', () => {
    const answered = (...actions: EditAction[]) =>
      hint(edit(plainDraft, ...actions)) !== displaced;
    expect(answered(set(basis, 'ordinary'))).toBe(false);
    expect(answered(set(basis, 'blue-card'))).toBe(false);
    expect(
      answered(
        set(basis, 'blue-card'),
        set('pt-longTerm-qualifyingProtectionGranted', 'yes'),
      ),
    ).toBe(true);
    expect(
      answered(set('pt-longTerm-currentCategory', 'protection-pending')),
    ).toBe(true);
    // Without the EU status among the goals these are not asked.
    const other = plain(['PT-PERMANENT'], {
      permits: plainDraft.permits,
      longTerm: { basis: 'international-protection' },
    });
    expect(hint(other)).toBe(displaced);
  });
});

describe('the day protection was granted', () => {
  const id = 'pt-longTerm-protectionGrantedOn';
  const field = (name: string) => `pt-longTerm-${name}`;
  const answers = [
    set(field('basis'), 'international-protection'),
    set(field('protectionApplicationDate'), '2023-03-01'),
    set(field('qualifyingProtectionGranted'), 'yes'),
  ];
  const verified = set(field('protectionContinuityVerified'), 'yes');
  const broken = set(field('protectionContinuityVerified'), 'no');
  const months: Trip[] = [['2024-02-01', '2024-09-01']];
  const since: Permit[] = [['temporary', '2023-06-01']];
  const draft = (permits: Permit[], trips: Trip[], ...actions: EditAction[]) =>
    filled(permanent, ...history(permits, trips), ...answers, ...actions);
  const asked = (from: PortugalDraft) => !!question(from, 4, id);

  test('is asked only where the years depend on it', () => {
    expect(asked(draft(since, [], verified))).toBe(false);
    // An absence that interrupts them, or may; a break in the residence; a
    // permit held before the application.
    expect(asked(draft(since, months))).toBe(true);
    expect(
      asked(
        draft(since, [
          ['2023-04-30', '2023-10-01'],
          ['2024-01-31', '2024-07-04'],
        ]),
      ),
    ).toBe(true);
    expect(asked(draft(since, []))).toBe(false);
    expect(asked(draft(since, [], broken))).toBe(true);
    const before = (...later: Permit[]) =>
      asked(draft([['temporary', '2022-01-01', '2023-12-31'], ...later], []));
    expect(before(['temporary', '2023-12-01'])).toBe(true);
    // Not where that one goes on, or without a permit since (task 293).
    expect(before(['temporary', '2024-01-01'])).toBe(false);
    expect(before()).toBe(false);
    // The permit issued for protection tells it (task 290), unless a card
    // entered before it may have come after the grant.
    const own: Permit = ['international-protection', '2023-06-01'];
    expect(asked(draft([own], [], broken))).toBe(false);
    const earlier: Permit = ['temporary', '2023-03-10', '2023-05-31'];
    expect(asked(draft([earlier, own], [], broken))).toBe(true);
    // Not for others, nor for a card to replace.
    for (const action of [
      set(field('basis'), 'ordinary'),
      set(field('basis'), 'blue-card'),
      set(field('qualifyingProtectionGranted'), 'no'),
      set(field('qualifyingProtectionGranted'), null),
      set(field('protectionApplicationDate'), null),
      set(field('operation'), 'replace'),
    ])
      expect(asked(draft(since, months, action)), JSON.stringify(action)).toBe(
        false,
      );
    // It follows the question on continuity.
    expect(
      shown(draft(since, [], broken), 4).filter((item) =>
        item.startsWith('pt-longTerm-prot'),
      ),
    ).toEqual([
      field('protectionApplicationDate'),
      field('protectionContinuityVerified'),
      id,
      field('protectionWithdrawal'),
    ]);
  });

  test('is asked for time abroad after the five years as well', () => {
    // They are complete on 2028-03-02; a later date may be looked at.
    const months = (returned: string): Trip[] => [['2028-06-01', returned]];
    expect(asked(draft(since, months('2029-02-01'), verified))).toBe(true);
    expect(asked(draft(since, months('2028-10-01'), verified))).toBe(false);
  });

  // Task 297: a year that cannot be right, such as 9999, is left out as a date
  // still being typed is. Worked out with, it ran past what dates can hold.
  test.each([
    ['pt-trips-0-returned', (from: PortugalDraft) => from.trips?.[0].returned],
    ['pt-simulationDate', (from: PortugalDraft) => from.simulationDate],
  ])('nor with %s in the year 9999', (typed, read) => {
    const abroad = draft(since, months);
    expect(asked(abroad)).toBe(true);
    const wrong = edit(abroad, set(typed, '9999-12-31'));
    expect(read(wrong)).toBe('9999-12-31');
    const blank = edit(abroad, set(typed, null));
    for (const step of steps(wrong))
      expect(shown(wrong, step), `step ${step}`).toEqual(shown(blank, step));
    expect(steps(wrong)).toEqual(steps(blank));
    expect(machine.activeAnswers(wrong)).toHaveProperty('goals');
    const finished = { ...wrong, step: 4, completed: true };
    expect(machine.resume(finished, today).step).toBe(0);
    expect(machine.steps(finished, 'zh-CN', today)).toHaveLength(
      steps(blank).length,
    );
    const step = steps(wrong).find((at) => question(wrong, at, typed))!;
    expect(yearErrors(portugalModule, { ...wrong, step })).toEqual({
      [typed]: 'error.year',
    });
  });

  test('a simulation date in the year 9999 is assessed as today', () => {
    const abroad = draft(since, months);
    const wrong = edit(abroad, set('pt-simulationDate', '9999-12-31'));
    expect(run(wrong)).toEqual(run({ ...wrong, simulationDate: today }));
  });

  test('says where to find it and why it is asked', () => {
    const from = draft(since, months);
    const [zh, en] = (['zh-CN', 'en'] as const).map((locale) =>
      all(questions(from, 4, locale)).find((item) => item.id === id)!,
    );
    expect(zh).toMatchObject({
      type: 'date',
      label: '获得保护的日期',
      required: false,
      state: 'unanswered',
    });
    expect(zh.hint).toContain('决定书上的日期');
    expect(zh.hint).toContain('等候时间算不算，法律没有写（PD-726）');
    expect(en.label).toBe('Date protection was granted');
    expect(en.hint).toContain('the date on the decision');
  });

  // Task 290.
  test('the question before it says what counts as checked', () => {
    const [zh, en] = (['zh-CN', 'en'] as const).map(
      (locale) =>
        all(questions(draft(since, []), 4, locale)).find(
          (item) => item.id === field('protectionContinuityVerified'),
        )!.hint,
    );
    expect(zh).toMatch(
      /一直合法住在葡萄牙、没有断过，并且拿得出证明的，选“是”/,
    );
    expect(zh).toContain('还没核对的留空');
    expect(zh).toContain('Lei 23/2007 art. 126 n.º 1 a、n.º 4');
    expect(en).toMatch(/^Answer yes if you have lived in Portugal lawfully/);
  });

  // Task 290.
  test('asks to check a permit from before it, without stopping', () => {
    const hints = (from: PortugalDraft) =>
      (['zh-CN', 'en'] as const).map(
        (locale) =>
          all(questions(from, 4, locale)).find((item) => item.id === id)!.hint!,
      );
    const [plain, plainEn] = hints(draft(since, months));
    expect(plain).toMatch(/^填批准国际保护/);
    const early = draft(since, months, set(id, '2023-06-10'));
    const [zh, en] = hints(early);
    expect(zh).toMatch(
      /^请核对：这个日期晚于 2023-06-01 起的居留许可，而保护的居留许可在获批以后才发。/,
    );
    expect(zh.endsWith(plain)).toBe(true);
    expect(en).toMatch(
      /^Please check: this date is later than the start of your residence permit of 2023-06-01,/,
    );
    expect(en.endsWith(` ${plainEn}`)).toBe(true);
    // Neither an error nor in the way: the draft was finished with it.
    expect(early.completed).toBe(true);
    expect(machine.validateStep(early, 4, 'zh-CN', today)).toEqual({});
    // Gone once either is put right, and while a date is being typed.
    for (const change of [
      set(id, '2023-06-01'),
      set('pt-permits-0-from', '2023-06-10'),
      set(id, '2023-06-1'),
    ])
      expect(hints(edit(early, change))[0]).toBe(plain);
    // The permit issued for protection cannot begin before the grant.
    const own: Permit[] = [
      ['temporary', '2023-03-10'],
      ['international-protection', '2023-06-01'],
    ];
    const [late, lateEn] = hints(draft(own, [], broken, set(id, '2023-06-10')));
    expect(late).toMatch(
      /^请核对：这个日期晚于 2023-06-01 起的保护居留许可，而这种许可在获批以后才发。.*按这张许可的起始日计算。/,
    );
    expect(late.endsWith(plain)).toBe(true);
    expect(lateEn).toMatch(
      /^Please check: this date is later than the start of your permit for international protection of 2023-06-01,/,
    );
    expect(lateEn.endsWith(` ${plainEn}`)).toBe(true);
    expect(hints(draft(own, [], broken, set(id, '2023-06-01')))[0]).toBe(plain);
  });

  test('lies between the application and the assessment', () => {
    const error = (date: string) => {
      const from = edit(draft(since, months), set(id, date));
      return machine.validateStep(from, 4, 'zh-CN', today)[id];
    };
    expect(error('2023-02-28')).toBe('这个日期不能早于申请日期。');
    expect(error('2026-12-27')).toBe('这个日期不能晚于模拟日期。');
    expect(error('2023-02-30')).toBe('请填写有效日期。');
    for (const date of ['2023-03-01', today])
      expect(error(date)).toBeUndefined();
  });

  test('is kept while hidden, and left out of the assessment', () => {
    const answered = draft(since, months, set(id, '2023-05-20'));
    const hidden = edit(answered, { type: 'removeRow', id: 'pt-trips-0' });
    expect(asked(hidden)).toBe(false);
    expect(hidden.longTerm.protectionGrantedOn).toBe('2023-05-20');
    const active = (from: PortugalDraft) =>
      JSON.stringify(machine.activeAnswers(from));
    expect(active(hidden)).not.toContain('protectionGrantedOn');
    expect(active(answered)).toContain('"protectionGrantedOn":"2023-05-20"');
  });

  // The questionnaire's own result on another date, and the comparison's.
  const { whatif } = portugalModule;
  const compared = (from: PortugalDraft, simulationDate: string) => {
    const knobs = { ...whatif.initial(from), simulationDate };
    const after = whatif.apply(from, knobs);
    expect(whatif.validate(after, knobs)).toEqual({});
    return pathwayOf(after, 'PT-EU-LONG-TERM');
  };

  test('a comparison after time abroad to come asks for it or uses it', () => {
    const open = draft(
      since,
      [['2027-06-01', '2028-02-01']],
      set(field('protectionApplicationDate'), '2022-03-01'),
      verified,
    );
    const on = '2028-06-01';
    expect(asked(open)).toBe(true);
    const reason = (path: ReturnType<typeof compared>) =>
      path.checks.find((check) => check.id === 'PT-C01')!.explanation;
    expect(reason(compared(open, on))).toContain(
      'please enter the date protection was granted',
    );
    const answered = edit(open, set(id, '2023-05-20'));
    const after = compared(answered, on);
    expect(after).toEqual(
      pathwayOf({ ...answered, simulationDate: on }, 'PT-EU-LONG-TERM'),
    );
    expect(after).toMatchObject({
      timeStatus: 'FUTURE',
      dates: [{ type: 'timeOnly', date: '2033-02-02' }],
    });
    expect(reason(after)).not.toContain('please');
  });

  // Hidden on the questionnaire's date, asked on the other one.
  test.each<[string, string, PortugalDraft]>([
    [
      'a date before the status was held',
      '2026-01-10',
      edit(
        draft(since, months, set(id, '2023-05-20')),
        { type: 'addRow', id: 'pt-permits' },
        set('pt-permits-1-kind', 'eu-long-term'),
        set('pt-permits-1-from', '2026-06-01'),
      ),
    ],
    [
      'a date after it will be',
      '2028-06-01',
      edit(
        draft([...since, ['eu-long-term', '2027-06-01']], [], verified),
        set('pt-simulationDate', '2028-06-01'),
        set('pt-longTerm-lossReason', 'none'),
        set('pt-simulationDate', today),
      ),
    ],
    [
      'a date before five years are complete on permits (task 293)',
      '2026-10-01',
      edit(
        draft(
          [['international-protection', '2022-06-01']],
          [],
          set(field('protectionApplicationDate'), '2021-06-01'),
          verified,
        ),
        set('pt-permits-0-from', '2021-11-20'),
      ),
    ],
  ])('a comparison uses the answers kept for %s', (_name, on, stored) => {
    const then = { ...stored, simulationDate: on };
    expect(activePortugalAnswers(stored).longTerm).not.toEqual(
      activePortugalAnswers(then).longTerm,
    );
    expect(compared(stored, on)).toEqual(pathwayOf(then, 'PT-EU-LONG-TERM'));
  });

  test('a comparison before it says what is wrong with its own date', () => {
    const answered = draft(since, months, set(id, '2023-05-20'));
    const simulationDate = '2023-05-19';
    const knobs = { ...whatif.initial(answered), simulationDate };
    expect(whatif.validate(whatif.apply(answered, knobs), knobs)).toEqual({
      date: 'pt.whatif.tooEarly',
    });
  });

  test('a draft from before it opens as it was', () => {
    const old = finished(draft(since, months));
    expect(old.completed).toBe(true);
    expect(old.longTerm).not.toHaveProperty('protectionGrantedOn');
    const stored = JSON.parse(JSON.stringify(machine.encodeStoredDraft(old)));
    expect(machine.decodeStoredDraft(stored, today)).toEqual({
      status: 'intact',
      draft: old,
      dropped: [],
    });
    expect(checkOf(old, 'PT-EU-LONG-TERM', 'PT-C01')).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining(
        ': please enter the date protection was granted.',
      ),
    });
  });

  test('dates still being typed do not stop the questions', () => {
    const typing = edit(
      draft(since, months),
      set('pt-permits-0-to', '2028-0'),
      { type: 'addRow', id: 'pt-permits' },
      set('pt-permits-1-from', '2023-0'),
      { type: 'addRow', id: 'pt-trips' },
      set('pt-trips-1-departed', '2025-1'),
    );
    expect(asked(typing)).toBe(true);
    expect(
      asked(edit(typing, set(field('protectionApplicationDate'), '2023'))),
    ).toBe(false);
    expect(asked(edit(typing, set('pt-simulationDate', null)))).toBe(false);
  });

  // Task 293.
  test('nor are the other dates of the claim asked once five years are on permits', () => {
    const claim = ['protectionApplicationDate', 'protectionContinuityVerified'];
    const shownOf = (from: PortugalDraft) =>
      shown(from, 4)
        .map((item) => item.replace(/ \*$/, ''))
        .filter((item) =>
          [...claim, 'protectionGrantedOn'].some(
            (name) => item === field(name),
          ),
        );
    const own = (from: string): Permit[] => [
      ['international-protection', from],
    ];
    // Five years are complete on the day after the same date. The continuity
    // since the claim matters to one that serves sooner than the permit.
    const short = draft(own('2021-12-26'), []);
    expect(shownOf(short)).toEqual([field(claim[0])]);
    expect(shownOf(edit(short, set(field(claim[0]), '2021-06-01')))).toEqual(
      claim.map(field),
    );
    const held = filled(
      permanent,
      ...history(own('2021-12-25'), []),
      answers[0],
      answers[2],
    );
    expect(shownOf(held)).toEqual([]);
    expect(checkOf(held, 'PT-EU-LONG-TERM', 'PT-C01')?.status).toBe('MET');
    // Nor while a renewal is being typed.
    const typing = edit(
      held,
      { type: 'addRow', id: 'pt-permits' },
      set('pt-permits-1-kind', 'international-protection'),
      set('pt-permits-1-from', '2026-0'),
    );
    expect(shownOf(typing)).toEqual([]);
    // Answered before the permit was, they stay in the draft and out of the
    // assessment.
    const answered = edit(
      draft(
        own('2022-06-01'),
        [],
        set(field(claim[0]), '2021-06-01'),
        verified,
      ),
      set('pt-permits-0-from', '2021-12-25'),
    );
    expect(shownOf(answered)).toEqual([]);
    expect(answered.longTerm).toMatchObject({
      protectionApplicationDate: '2021-06-01',
      protectionContinuityVerified: true,
    });
    expect(machine.activeAnswers(answered)).toEqual(
      machine.activeAnswers(held),
    );
    // Nor with ordinary permits, but where an absence before them may have
    // interrupted the years since a claim.
    const cards: Permit[] = [
      ['temporary', '2020-06-01', '2022-05-31'],
      ['temporary', '2022-06-01', '2025-05-31'],
      ['temporary', '2025-06-01', '2028-05-31'],
    ];
    const ordinary = (trips: Trip[]) =>
      filled(permanent, ...history(cards, trips), answers[0], answers[2]);
    expect(shownOf(ordinary([]))).toEqual([]);
    expect(checkOf(ordinary([]), 'PT-EU-LONG-TERM', 'PT-C01')?.status).toBe(
      'MET',
    );
    const away = ordinary([['2019-01-01', '2019-10-01']]);
    expect(shownOf(away)).toEqual(claim.map(field));
    expect(checkOf(away, 'PT-EU-LONG-TERM', 'PT-C01')?.status).toBe('UNKNOWN');
    // An absence that interrupts them for certain leaves the continuity out.
    const interrupted = draft(
      own('2023-06-01'),
      [['2022-02-01', '2022-10-05']],
      set(field(claim[0]), '2021-05-01'),
    );
    expect(shownOf(interrupted)).toEqual([field(claim[0])]);
    expect(datesOf(interrupted, 'PT-EU-LONG-TERM')?.[0].date).toBe(
      '2028-06-02',
    );
    // Nor for a card to replace, whatever the permits, or for EU nationals.
    for (const action of [
      set(field('operation'), 'replace'),
      set('pt-route', 'eu'),
    ])
      expect(shownOf(edit(draft(since, []), action))).toEqual([]);
  });

  test('the day of the grant is asked once a renewal is known not to fill a gap', () => {
    const gap: Permit[] = [
      ['protection-pending', '2019-06-01', '2021-06-30'],
      ['temporary', '2021-07-01', '2025-07-31'],
      ['temporary', '2026-09-01'],
    ];
    const claimed = draft(
      gap,
      [],
      set(field('protectionApplicationDate'), '2019-03-01'),
      set(field('protectionContinuityVerified'), 'no'),
    );
    expect(asked(claimed)).toBe(false);
    const processed = set('pt-renewal-processedBetweenCards', 'no');
    expect(asked(edit(claimed, processed))).toBe(true);
  });
});

test('sentences are counted back five years from the date, not from today', () => {
  // Permanent residence is open from 2029-03-02.
  for (const [date, blocked] of [
    ['2022-06-01', []],
    ['2024-03-01', []],
    ['2024-03-02', ['PT-B02']],
  ] as const) {
    const draft = drafted('PT-PERMANENT', ...sentenced(date));
    expect(checkOf(draft, 'PT-PERMANENT', 'PT-B02')?.status, date).toBe(
      'NOT_MET',
    );
    expect(blockedBy('PT-PERMANENT', ...sentenced(date)), date).toEqual(
      blocked,
    );
  }
  expect(blockedBy('PT-PERMANENT', ...sentenced('2025-01-01', 1))).toEqual([]);
  // Over the limit, whether the record is complete need not be answered.
  const [, , ...conviction] = sentenced('2025-01-01', 3);
  expect(blockedBy('PT-PERMANENT', ...conviction)).toEqual(['PT-B02']);
});

test('a conviction bars nationality only with every fact of the presumption stated', () => {
  for (const [id, check] of [
    ['PT-NATURALISATION', 'PT-A07'],
    ['PT-PARTNER-NATIONALITY', 'PT-G03-CRIME'],
  ] as const) {
    // It can still be rebutted, so the check itself stays open.
    expect(checkOf(drafted(id, ...conviction), id, check)?.status).toBe(
      'UNKNOWN',
    );
    conviction.slice(1).forEach((_, missing) => {
      const partial = conviction.filter((_, index) => index !== missing + 1);
      expect(blockedBy(id, ...partial), `${id} ${missing}`).toEqual([]);
    });
    for (const change of [
      set('pt-nationality-crime-years', 3),
      set('pt-nationality-crime-category', 'other'),
      set('pt-nationality-crime-effective', 'no'),
      set('pt-nationality-crime-review', 'clear'),
      set('pt-nationality-crime-suspendedOrRehabilitationUnclear', 'yes'),
    ])
      expect(
        blockedBy(id, ...conviction, change),
        `${id} ${JSON.stringify(change)}`,
      ).toEqual([]);
  }
});

// Every condition of permanent and EU long-term residence but time.
const evidence: Partial<PortugalDraft> = {
  route: 'other',
  trips: [],
  residence: {
    means: { officialAssessment: 'clear' },
    accommodation: 'documented',
    language: { kind: 'accepted' },
    healthCoverage: 'sns-proof',
    criminalSentence: {
      scope: 'complete',
      permanentWindowVerified: true,
      totalYears: 0,
    },
    generalRefusal: { review: 'clear' },
  },
  longTerm: { currentCategory: 'qualifying', publicOrder: 'clear' },
};
const filing = (date: string) => [
  {
    type: 'filing',
    date,
    label: t('result.earliest', 'en'),
    writeBack: true,
    blockedBy: [],
  },
];

test('with every assessed condition met the date is a filing date', () => {
  const draft = (from: string): PortugalDraft =>
    finished({
      ...create(permanent),
      ...evidence,
      permits: [{ kind: 'temporary', from }],
    });
  for (const [from, status, date] of [
    ['2024-03-01', 'FUTURE', '2029-03-02'],
    ['2015-10-01', 'MET', today],
  ] as const)
    for (const id of permanent) {
      const pathway = pathwayOf(draft(from), id);
      expect(pathway.status, id).toBe(status);
      expect(pathway.dates, id).toEqual(filing(date));
      expect(pathway).not.toHaveProperty('timeStatus');
    }
  expect(
    pathwayOf(
      partner(
        set('pt-nationality-crime-record', 'none'),
        set('pt-nationality-security', 'clear'),
        set('pt-nationality-sanctions', 'clear'),
        set('pt-partner-connectionReview', 'clear'),
        set('pt-partner-foreignService', 'none'),
      ),
      'PT-PARTNER-NATIONALITY',
    ).dates,
  ).toEqual(filing('2028-06-02'));
  expect(
    datesOf(
      finished({
        ...create(naturalisation),
        simulationDate: '2027-02-01',
        route: 'other',
        birthDate: '1990-05-01',
        permits: [{ kind: 'temporary', from: '2024-03-01' }],
        trips: [],
        nationality: {
          language: { kind: 'ciple' },
          cultureAccepted: true,
          civicsAccepted: true,
          declaration: 'completed',
          declarationReadAloud: true,
          crime: { record: 'none' },
          security: 'clear',
          sanctions: 'clear',
          meansSources: ['employment'],
          meansEvidenceAvailable: true,
          means: { incomeBeforeFilingEur: 12000, monthlyStandardEur: 818.8 },
        },
      }),
      'PT-NATURALISATION',
    ),
  ).toEqual(filing('2034-03-02'));
  // A first golden visa, the procedure left to the cards.
  expect(
    datesOf(
      finished({
        ...create(goldenVisa),
        ...evidence,
        permits: [],
        residence: {
          ...evidence.residence,
          tax: 'compliant',
          socialSecurity: 'compliant',
          travelDocumentValid: true,
        },
        investment: {
          holder: 'investor',
          entryReview: 'clear',
          lawfullyInPortugal: true,
          visaRefusalGround: false,
          socialRegistration: 'registered',
          qualifyingConviction: false,
          admissionReview: 'clear',
          healthReview: 'clear',
          domesticImmigrationAlert: false,
          euRestrictiveMeasure: false,
          investment: { kind: 'jobs', jobs: 10 },
          investedOn: '2026-12-01',
          commercialVehicleQualified: true,
          realEstateExposure: false,
          investmentEvidenceAccepted: true,
        },
      }),
      'PT-GOLDEN-VISA',
    ),
  ).toEqual(filing(today));
  // Time already met gives its status alone.
  const held = pathwayOf(
    filled(permanent, ...history([['temporary', '2015-10-01']])),
    'PT-PERMANENT',
  );
  expect(held).toMatchObject({
    status: 'UNKNOWN',
    timeStatus: 'MET',
    dates: [],
  });
  // A golden visa turned into permanent residence.
  const converted = finished({
    ...create(goldenVisa),
    ...evidence,
    permits: [{ kind: 'golden-visa', from: '2024-03-01', to: '2029-02-28' }],
    investment: { operation: 'convert' },
  });
  for (const id of goldenVisa)
    expect(datesOf(converted, id), id).toEqual(filing('2029-03-02'));
});

test('statuses already held, applications already filed and pathways that do not apply have no date', () => {
  const held = finished({
    ...create(['PT-PERMANENT', 'PT-EU-LONG-TERM', 'PT-GOLDEN-VISA']),
    ...evidence,
    permits: [
      { kind: 'ari-permanent', from: '2024-01-01' },
      { kind: 'eu-long-term', from: '2024-01-01' },
    ],
    residence: { ...evidence.residence, statusCancellation: 'clear' },
    longTerm: { lossReason: 'none' },
  });
  for (const { id, status, dates } of run(held).columns[0].pathways)
    expect([id, status, dates]).toEqual([id, 'MET', []]);
  // Recovering a status lost is an application.
  expect(
    datesOf(
      { ...held, longTerm: { operation: 'recover', lossReason: 'absence' } },
      'PT-EU-LONG-TERM',
    ),
  ).toEqual(filing(today));

  const clear = {
    crime: { record: 'none' },
    security: 'clear',
    sanctions: 'clear',
  } as const;
  const filed = finished({
    ...create(['PT-NATURALISATION', 'PT-PARTNER-NATIONALITY']),
    route: 'cplp',
    birthDate: '1990-01-01',
    permits: [{ kind: 'temporary', from: '2015-10-01' }],
    trips: [],
    pendingApplication: '2026-03-01',
    residenceApplied: '2015-01-01',
    nationality: {
      ...clear,
      language: { kind: 'ciple' },
      bornInOfficialPortugueseCountry: true,
    },
    partner: {
      kind: 'marriage',
      relationshipFrom: '2015-01-01',
      current: true,
      portuguesePartner: true,
      partnerPortugueseSince: '1990-01-01',
      registrationAccepted: true,
      connectionReview: 'clear',
      foreignService: 'none',
      pendingApplication: '2026-10-01',
    },
  });
  for (const { id, status, dates } of run(filed).columns[0].pathways)
    expect([id, status, dates]).toEqual([id, 'MET', []]);
  // Nor while a condition is open.
  for (const { id, dates } of run({
    ...filed,
    nationality: {},
    pendingApplication: '2026-10-01',
  }).columns[0].pathways)
    expect(dates, id).toEqual([]);

  // Free movement keeps EU nationals out of the foreigners law, and why their
  // years for nationality are not counted opens the explanation.
  for (const [locale, reason] of [
    ['zh-CN', '欧盟、欧洲经济区与瑞士公民按自由流动制度登记居留，'],
    [
      'en',
      'EU, EEA and Swiss citizens register their residence under the free movement rules',
    ],
  ] as const)
    for (const route of ['eu', 'eea'] as const) {
      const draft: PortugalDraft = {
        ...create([...naturalisation, ...permanent, 'PT-GOLDEN-VISA']),
        route,
        permits: [{ kind: 'temporary', from: '2024-03-01' }],
        trips: [],
      };
      const [nationality, ...others] = run(draft, locale).columns[0].pathways;
      expect(nationality).toMatchObject({ status: 'UNKNOWN', dates: [] });
      expect(nationality).not.toHaveProperty('timeStatus');
      expect(
        nationality.checks
          .find(({ id }) => id === 'PT-A02')
          ?.explanation.startsWith(reason),
      ).toBe(true);
      expect(others.map(({ status, dates }) => [status, dates])).toEqual(
        others.map(() => ['NOT_APPLICABLE', []]),
      );
    }
});

test('free movement gives the day the permanent right is acquired, shown only', () => {
  const draft = finished({
    ...create(['PT-FREE-MOVEMENT-PERMANENT']),
    route: 'eu',
    permits: [],
    trips: [],
    freeMovement: {
      applicant: 'eu-eea-swiss',
      basis: 'ordinary',
      continuousResidenceFrom: '2022-03-01',
      expulsionExecuted: false,
      historicalBasisReview: 'clear',
      publicRestrictions: 'clear',
    },
  });
  expect(datesOf(draft, 'PT-FREE-MOVEMENT-PERMANENT')).toEqual([
    {
      type: 'acquisition',
      date: '2027-03-01',
      label: t('pt.result.permanentRightDate', 'en'),
      writeBack: false,
      blockedBy: [],
    },
  ]);
  // With another condition open, only the status of the time is given.
  const open = edit(draft, set('pt-freeMovement-publicRestrictions', null));
  expect(pathwayOf(open, 'PT-FREE-MOVEMENT-PERMANENT')).toMatchObject({
    status: 'UNKNOWN',
    timeStatus: 'FUTURE',
    dates: [],
  });
});

test('an unfinished draft is assessed without the answers it rejects and writes nothing back', () => {
  const base: PortugalDraft = {
    ...create(permanent),
    route: 'other',
    permits: [{ kind: 'temporary', from: '2024-03-01' }],
    trips: [],
  };
  expect(datesOf(base, 'PT-PERMANENT')).toMatchObject([
    { date: '2029-03-02', writeBack: true },
  ]);
  const rejected = edit(
    base,
    set('pt-residence-means-otherAdults', -1),
    set('pt-residence-statusCancellation', 'barred'),
  );
  expect(machine.validateStep(rejected, 3, 'en', today)).toHaveProperty(
    'pt-residence-means-otherAdults',
  );
  for (const [id, check] of [
    ['PT-PERMANENT', 'PT-B01-TITLE'],
    ['PT-EU-LONG-TERM', 'PT-C01-TITLE'],
  ] as const)
    expect(datesOf(rejected, id), id).toMatchObject([
      { date: '2029-03-02', writeBack: false, blockedBy: [check] },
    ]);
  // A filing date is not written back either.
  const complete = { ...base, ...evidence, permits: base.permits };
  expect(datesOf(complete, 'PT-PERMANENT')).toEqual(filing('2029-03-02'));
  expect(
    datesOf({ ...complete, birthDate: '1990-02-30' }, 'PT-PERMANENT'),
  ).toMatchObject([{ type: 'filing', writeBack: false }]);
  // An unreadable or blank assessment date is today.
  for (const simulationDate of ['', '2026-02-30'])
    expect(datesOf({ ...base, simulationDate }, 'PT-PERMANENT')).toMatchObject([
      { date: '2029-03-02', writeBack: false },
    ]);
  // A row without its date leaves out the whole list.
  const row = edit(base, { type: 'addRow', id: 'pt-permits' });
  expect(checkOf(row, 'PT-PERMANENT', 'PT-B01')).toEqual(
    checkOf({ ...base, permits: [] }, 'PT-PERMANENT', 'PT-B01'),
  );
  expect(datesOf(row, 'PT-PERMANENT')).toEqual([]);
  // The years depend on the nationality: without it nothing is assessed.
  for (const locale of ['zh-CN', 'en'] as const)
    expect(run(create(permanent), locale)).toEqual({
      policyAsOf: run(base).policyAsOf,
      columns: [
        {
          id: 'pt.current-law',
          title: t('pt.policy.title', locale),
          ruleSet: {
            id: 'pt.current-law',
            kind: 'LAW',
            status: 'CURRENT_LAW',
          },
          pathways: [],
        },
      ],
      resultNotes: [],
    });
  expect(run({ ...create(), route: 'other' }).columns[0].pathways).toEqual([]);
});

test('the result keeps the web’s column title, statuses, explanations and check groups', () => {
  for (const locale of ['zh-CN', 'en'] as const)
    for (const draft of [
      drafted('PT-PERMANENT', ...sentenced('2025-01-01')),
      drafted('PT-NATURALISATION', ...conviction),
      partner(),
      filled(goldenVisa, ...history(goldenCards)),
    ]) {
      const [web] = portugalModule.run(draft, locale).columns;
      const [column] = run(draft, locale).columns;
      expect(column.title).toBe(web.title);
      expect(
        column.pathways.map(({ id, title, status, summary, checks }) => ({
          id,
          title,
          status,
          summary,
          checks: checks.map(({ id, status, kind, explanation }) => ({
            id,
            status,
            kind,
            explanation,
          })),
        })),
      ).toEqual(
        web.pathways.map(({ id, title, status, summary, checks }) => ({
          id,
          title,
          status,
          summary,
          checks: checks.map(({ id, status, kind, explanation }) => ({
            id,
            status,
            kind,
            explanation,
          })),
        })),
      );
    }
});

test('checks are grouped as on the result page', () => {
  const draft = filled(permanent, ...history(twoCards));
  for (const [check, kind] of [
    ['PT-B01', 'time'],
    ['PT-B01-CANCELLATION-RISK', 'information'],
    ['PT-B04', 'requirement'],
    ['PT-B07-FEE', 'budget'],
  ])
    expect(checkOf(draft, 'PT-PERMANENT', check)?.kind, check).toBe(kind);
});

test('the refugee sponsor’s reference date is noted beside the result', () => {
  const renewal = (...actions: EditAction[]) =>
    filled(
      ['PT-TEMPORARY-RENEWAL'],
      ...history([['temporary', '2024-03-01', '2027-02-28']]),
      ...actions,
    );
  const family = renewal(set('pt-renewal-purpose', 'family-reunification'));
  for (const locale of ['zh-CN', 'en'] as const)
    expect(run(family, locale).resultNotes).toEqual([
      t('pt.result.refugeeSponsorTiming', locale),
    ]);
  expect(run(renewal()).resultNotes).toEqual([]);
});

// Task 290: a comparison keeps the date on the card it takes as renewed, which
// no question shows.
test('the date a comparison kept goes once an end is typed', () => {
  const permit = { kind: 'temporary' as const, from: '2024-01-01' };
  const kept: PortugalDraft = {
    ...create(permanent),
    route: 'other',
    permits: [{ ...permit, recordedTo: '2026-12-31' }],
    trips: [],
  };
  expect(machine.activeAnswers(kept)).toMatchObject({
    answers: { permits: kept.permits },
  });
  const row = (name: string, value: string | null) =>
    edit(kept, set(`pt-permits-0-${name}`, value)).permits![0];
  expect(row('to', '2027-12-31')).toStrictEqual({
    ...permit,
    to: '2027-12-31',
  });
  expect(row('to', null)).toStrictEqual(permit);
  expect(row('kind', 'study')).toStrictEqual({
    ...kept.permits![0],
    kind: 'study',
  });
  const stored = (recordedTo: unknown) =>
    machine.decodeStoredDraft(
      {
        country: 'pt',
        draft: { ...kept, permits: [{ ...permit, recordedTo }] },
      },
      today,
    );
  expect(stored('2026-12-31')).toEqual({
    status: 'intact',
    draft: kept,
    dropped: [],
  });
  expect(stored('2026-02-30')).toMatchObject({ dropped: [] });
  expect(stored('2026-02-30').draft!.permits).toEqual([permit]);
});

test('stored drafts restore intact, partly or not at all', () => {
  const draft: PortugalDraft = {
    ...create(permanent),
    step: 1,
    route: 'other',
    birthDate: '1990-05-01',
    permits: [{ kind: 'temporary', from: '2024-03-01' }],
    trips: [{ departed: '2025-01-10', returned: '2025-02-10' }],
    residence: { tax: 'compliant', means: { region: 'azores' } },
    // Hidden, and kept.
    partner: { kind: 'marriage' },
  };
  const stored = JSON.parse(JSON.stringify(machine.encodeStoredDraft(draft)));
  expect(stored.country).toBe('pt');
  const decode = (saved: unknown) =>
    machine.decodeStoredDraft({ country: 'pt', draft: saved }, today);
  expect(machine.decodeStoredDraft(stored, today)).toEqual({
    status: 'intact',
    draft,
    dropped: [],
  });
  // The web's own drafts read the same, without a scope.
  const web = plain(permanent, { step: 1, route: 'other' });
  expect(decode(web)).toEqual({ status: 'intact', draft: web, dropped: [] });
  // Finished without the ARI procedure, which only the web requires.
  const renewal = filled(goldenVisa, ...history(goldenCards));
  expect(decode(renewal)).toEqual({
    status: 'intact',
    draft: renewal,
    dropped: [],
  });

  // Dropped by question, in questionnaire order.
  expect(
    decode({
      ...stored.draft,
      simulationDate: 20261226,
      route: 'mars',
      birthDate: '1990-02-30',
      targets: ['permanent'],
      permits: [
        { kind: 'visa', from: 5, to: '2025-01-01' },
        'x',
        { kind: 'gold', from: '2024-03-01' },
      ],
      trips: { departed: '2025-01-10' },
      nationality: { crime: { record: 'none', years: '4' }, language: [] },
      residence: 'x',
      longTerm: { blueCard: 7, basis: '', acceptedWorkPostings: [null] },
      investment: {
        investment: { kind: 'fund', portugalShare: '60' },
        familyRefugeeSponsor: { recognised: 'yes' },
      },
      renewal: null,
    }),
  ).toEqual({
    status: 'partial',
    draft: {
      ...create(permanent),
      step: 1,
      permits: [{ kind: 'visa', to: '2025-01-01' }, { from: '2024-03-01' }],
      nationality: { crime: { record: 'none' } },
      investment: { investment: { kind: 'fund' } },
      partner: { kind: 'marriage' },
    },
    dropped: [
      'pt-simulationDate',
      'pt-route',
      'pt-birthDate',
      'pt-targets',
      'pt-permits-0-from',
      'pt-permits-1',
      'pt-permits-2-kind',
      'pt-trips',
      'pt-renewal',
      'pt-nationality-language',
      'pt-nationality-crime-years',
      'pt-residence',
      'pt-longTerm-basis',
      'pt-longTerm-blueCard',
      'pt-longTerm-acceptedWorkPostings-0',
      'pt-investment-familyRefugeeSponsor',
      'pt-investment-investment-portugalShare',
    ],
  });
  // Unreadable entries are not a confirmation that there are none.
  expect(
    decode({ ...draft, trips: ['x'], residence: { language: { kind: 5 } } }),
  ).toEqual({
    status: 'partial',
    draft: { ...draft, trips: undefined, residence: {} },
    dropped: ['pt-trips-0', 'pt-residence-language-kind'],
  });
  // Targets: the scope's, or without one those still known.
  for (const targets of [undefined, 'permanent', ['permanent'], ['mars']])
    expect(decode({ ...draft, targets }), String(targets)).toEqual({
      status: 'partial',
      draft,
      dropped: ['pt-targets'],
    });
  expect(decode({ ...web, targets: ['partner', 'mars', 'renewal'] })).toEqual({
    status: 'partial',
    draft: { ...web, targets: ['renewal', 'partner'] },
    dropped: ['pt-targets'],
  });
  // A step the draft does not show, and one that is no step.
  for (const step of [2, 'x'])
    expect(decode({ ...draft, step })).toEqual({
      status: 'partial',
      draft: { ...draft, step: 0 },
      dropped: [],
    });
  // A finished draft that fails a step it shows is reopened there.
  const done = finished(draft);
  expect(decode(done).status).toBe('intact');
  expect(decode({ ...done, route: undefined })).toEqual({
    status: 'partial',
    draft: { ...done, route: undefined, completed: false, step: 0 },
    dropped: [],
  });
  expect(
    decode({ ...done, permits: [{ kind: 'temporary', from: 'x' }] }),
  ).toEqual({
    status: 'partial',
    draft: {
      ...done,
      permits: [{ kind: 'temporary' }],
      completed: false,
      step: 1,
    },
    dropped: ['pt-permits-0-from'],
  });

  for (const value of [
    null,
    draft,
    { country: 'us', draft },
    { country: 'pt', draft: 'x' },
    { country: 'pt', draft: { ...draft, version: 2 } },
    { country: 'pt', draft: { ...draft, scope: [] } },
    { country: 'pt', draft: { ...draft, scope: 'PT-PERMANENT' } },
    { country: 'pt', draft: { ...draft, scope: ['PT-MADE-UP'] } },
    {
      country: 'pt',
      draft: { ...draft, scope: ['PT-PERMANENT', 'PT-PERMANENT'] },
    },
  ])
    expect(machine.decodeStoredDraft(value, today)).toEqual({
      status: 'unreadable',
      dropped: [],
    });
  // Share links and the web's own drafts never carry a scope.
  const unscoped: Partial<PortugalDraft> = { ...draft };
  delete unscoped.scope;
  expect(portugalModule.decodeDraft(draft)).toEqual(unscoped);
});

test('a damaged stored draft never throws, and reads the same again', () => {
  const answers = openers[1];
  const draft: PortugalDraft = {
    ...create([...naturalisation, ...permanent, 'PT-GOLDEN-VISA']),
    ...answers,
    route: 'other',
    nationality: { ...answers.nationality, meansSources: ['savings'] },
    renewal: { familyRefugeeSponsor: { recognised: true, assessedOn: today } },
  };
  // Every place in the draft replaced by each of these, or removed.
  const junk = [null, 5, 'x', '', true, [], ['x'], {}, { from: 1 }, undefined];
  type Node = Record<string, unknown>;
  const places = (value: unknown, path: string[] = []): string[][] =>
    value !== null && typeof value === 'object'
      ? Object.entries(value).flatMap(([key, inner]) => [
          [...path, key],
          ...places(inner, [...path, key]),
        ])
      : [];
  let partial = 0;
  for (const completed of [false, true])
    for (const path of places(draft))
      for (const value of junk) {
        const saved = structuredClone({
          ...draft,
          completed,
        }) as unknown as Node;
        const parent = path
          .slice(0, -1)
          .reduce((node, key) => node[key] as Node, saved);
        parent[path.at(-1)!] = value;
        const name = `${path.join('.')} ${JSON.stringify(value)}`;
        const read = machine.decodeStoredDraft(
          { country: 'pt', draft: saved },
          today,
        );
        if (!read.draft) {
          expect(['version', 'scope'], name).toContain(path[0]);
          continue;
        }
        if (read.status === 'partial') partial++;
        expect(
          machine.decodeStoredDraft(
            machine.encodeStoredDraft(read.draft),
            today,
          ),
          name,
        ).toEqual({ status: 'intact', draft: read.draft, dropped: [] });
        for (const { step } of machine.steps(read.draft, 'en', today))
          expect(questions(read.draft, step), name).not.toHaveLength(0);
      }
  expect(partial).toBeGreaterThan(500);
});

test('every step, section, question and option has its text in both languages', () => {
  const texts = (item: Question): string[] => [
    item.label,
    ...(item.hint ? [item.hint] : []),
    ...('blankLabel' in item && item.blankLabel ? [item.blankLabel] : []),
    ...('options' in item && item.options
      ? item.options.map(({ label }) => label)
      : []),
    ...(item.type === 'group' || item.type === 'set'
      ? item.children.flatMap(texts)
      : item.type === 'list'
        ? item.rows.flatMap(texts)
        : []),
  ];
  const everything = PT_TARGETS.map((target) => ptPathwayByTarget[target]);
  for (const answers of openers)
    for (const draft of [
      plain(everything, answers),
      { ...create(everything), ...answers },
      plain(naturalisation, answers),
    ])
      for (const locale of ['zh-CN', 'en'] as const)
        for (const step of machine.steps(draft, locale, today)) {
          const where = `${locale} step ${step.step}`;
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
            // The hints' figures are filled in.
            expect(text, where).not.toMatch(/undefined|[{}]/);
          }
          if (locale === 'en')
            expect(shownTexts.join('\n'), where).not.toMatch(/[㐀-鿿]/);
        }
});
