import { readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { japanRevocation2027_04 } from '@uk-immigration/policy-data/japan';
import { expect, test, vi } from 'vitest';
import { prEvidence } from '../../../packages/engine/test/japan-pr-fixture';
import { t } from '../i18n';
import type { JapanDraft } from '../lib/japan-draft';
import {
  formatCheckAmounts,
  japanMachine as machine,
} from '../lib/japan-machine';
import { japanModule } from '../lib/japan-module';
import type { EditAction, Question, QuestionSection } from '../lib/machine';

const today = '2026-12-09';
const create = (scope?: JapanDraft['scope']) =>
  machine.createDraft({ today, scope });

function all(sections: QuestionSection[] | Question[]) {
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
const find = (sections: QuestionSection[], id: string) =>
  all(sections).find((question) => question.id === id);

const questions = (
  draft: JapanDraft,
  step = draft.step,
  locale = 'en' as const,
) => machine.getQuestions(draft, step, locale, today);

const edit = (draft: JapanDraft, ...actions: EditAction[]) =>
  actions.reduce(
    (next, action) => machine.applyEdit(next, action, today),
    draft,
  );
const set = (
  id: string,
  value: Extract<EditAction, { type: 'set' }>['value'],
) => ({ type: 'set', id, value }) as const;

// General permanent residence with the time requirements met on 2028-01-01
// and other conditions open.
const generalPr = (evidence: object = {}, extra: Partial<JapanDraft> = {}) =>
  ({
    ...create(),
    simulationDate: '2026-12-01',
    stayStart: '2018-01-01',
    dateOfBirth: '1985-01-01',
    permanentResidence: {
      routes: [
        {
          route: 'general',
          statusStart: '2019-01-01',
          newStatusStart: '2019-01-01',
        },
      ],
      evidence,
    },
    ...extra,
  }) as JapanDraft;

const pathways = (draft: JapanDraft, locale: 'zh-CN' | 'en' = 'en') =>
  machine.run(draft, locale, today).columns;

// The machine runs in the iOS app's JavaScriptCore: no React, what-if,
// browser API or other country, and no URL or structuredClone.
test('the Japan machine imports only Japanese and shared pure modules', () => {
  const web = fileURLToPath(new URL('..', import.meta.url));
  const seen = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = readFileSync(join(web, file), 'utf8');
    for (const [, type, from] of code.matchAll(
      /^(?:import|export)\s+(type\s+)?[^;]*?from\s+'([^']+)';/gms,
    )) {
      if (type) continue;
      if (from.startsWith('.'))
        visit(relative(web, join(web, dirname(file), `${from}.ts`)));
      else packages.add(from);
    }
  };
  visit('lib/japan-machine.ts');
  expect([...packages].sort()).toEqual([
    '@uk-immigration/engine/japan',
    '@uk-immigration/policy-data/japan',
  ]);
  expect([...seen].sort()).toEqual([
    'i18n/countries/japan-form.ts',
    'i18n/countries/japan-game.ts',
    'i18n/countries/japan-module.ts',
    'i18n/countries/japan.ts',
    'i18n/machine.ts',
    'lib/dates.ts',
    'lib/japan-draft.ts',
    'lib/japan-fields.ts',
    'lib/japan-machine.ts',
    'lib/japan-rule-sets.ts',
    'lib/japan-stored-answers.ts',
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
    let draft = create(['jp.pr']);
    draft = edit(
      draft,
      set('jp-routes', ['pr-general']),
      set('jp-stayStart', '2016-01-01'),
    );
    expect(machine.steps(draft, 'en', today)).toHaveLength(5);
    expect(questions(draft)).not.toHaveLength(0);
    expect(machine.advance(draft, 'en', today).draft.step).toBe(1);
    const result = machine.run(generalPr(prEvidence), 'en', today);
    expect(result.columns[0].pathways[0].checks[0].sources[0].url).toMatch(
      /^https:\/\//,
    );
    expect(machine.activeAnswers(draft)).toBeDefined();
    const stored = machine.encodeStoredDraft(draft);
    expect(machine.decodeStoredDraft(stored, today).status).toBe('intact');
  } finally {
    vi.unstubAllGlobals();
  }
});

// The machine reads the day from its `today` argument, never the clock.
test('the system clock does not change any output', () => {
  const outputs = (clock: string) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(clock));
    try {
      const created = machine.createDraft({ today });
      // A simulation date after both dates, so a clock read would decide
      // whether the return is recorded and whether the departure has passed.
      const draft = {
        ...generalPr(prEvidence, {
          simulationDate: '2027-06-01',
          trips: [{ departed: '2026-11-20', returned: '2026-12-20' }],
          reentry: [
            {
              route: 'deemed',
              departureOn: '2026-12-05',
              alreadyDeparted: null,
            },
          ],
        }),
        step: 1,
      } as JapanDraft;
      const edited = edit(
        draft,
        set('jp-trips-0-returned', '2026-12-03'),
        set('jp-travel-deemed-returnOn', '2026-12-08'),
        set('jp-pr-inJapan', 'no'),
      );
      expect(edited.trips[0].returned).toBe('2026-12-03');
      expect(edited.reentry[0].returnOn).toBe('2026-12-08');
      return JSON.stringify([
        created,
        [0, 1, 2, 3, 4, 6].map((step) => questions(edited, step)),
        edited,
        machine.run(edited, 'en', today),
        machine.decodeStoredDraft(machine.encodeStoredDraft(edited), today),
      ]);
    } finally {
      vi.useRealTimers();
    }
  };
  expect(outputs('2025-03-01T12:00:00Z')).toBe(outputs('2028-09-15T12:00:00Z'));
});

test('a scope asks only for its routes and covers only its steps and pathways', () => {
  const draft = create(['jp.pr']);
  expect(draft).toMatchObject({ simulationDate: today, scope: ['jp.pr'] });
  expect(machine.scopes('zh-CN')).toEqual([
    { id: 'jp.pr', label: '永住' },
    { id: 'jp.nat', label: '归化' },
  ]);
  expect(machine.scopes('en').map(({ label }) => label)).toEqual([
    'Permanent residence',
    'Naturalisation',
  ]);
  const routes = find(questions(draft), 'jp-routes');
  expect(routes?.type === 'multiChoice' && routes.options).toHaveLength(13);
  expect(
    routes?.type === 'multiChoice' &&
      routes.options.every(({ value }) => value.startsWith('pr-')),
  ).toBe(true);
  // No re-entry, family stay or naturalisation route can be chosen.
  for (const value of [['travel-deemed'], ['family-stay'], ['nat-general']])
    expect(edit(draft, set('jp-routes', value))).toBe(draft);
  const chosen = edit(draft, set('jp-routes', ['pr-general', 'pr-spouse']));
  expect(chosen.permanentResidence.routes).toEqual([
    { route: 'general' },
    { route: 'spouse' },
  ]);
  expect(machine.steps(chosen, 'en', today).map(({ step }) => step)).toEqual([
    0, 1, 2, 3, 4,
  ]);
  // Answers outside the scope have no question and are not shown.
  const mixed: JapanDraft = {
    ...generalPr(prEvidence),
    scope: ['jp.pr'],
    naturalisation: {
      routes: [{ route: 'general', homeMajorityAge: 18 }],
      evidence: {},
    },
    reentry: [{ route: 'deemed', departureOn: '2027-01-15' }],
    familyStay: { selected: true },
  };
  expect(machine.steps(mixed, 'en', today).map(({ step }) => step)).toEqual([
    0, 1, 2, 3, 4,
  ]);
  expect(machine.getQuestions(mixed, 5, 'en', today)).toEqual([]);
  expect(machine.validateStep(mixed, 6, 'en', today)).toEqual({});
  expect(edit(mixed, set('jp-nat-general-homeMajorityAge', 20))).toBe(mixed);
  // Nor are re-entry and family stay in a draft passed in directly: they are
  // not shown, edited, checked, kept or assessed.
  expect(
    machine.steps(mixed, 'en', today)[0].sections.map(({ id }) => id),
  ).toEqual(['scenario']);
  expect(edit(mixed, set('jp-family-stay-sponsorStatus', 'transfer2'))).toBe(
    mixed,
  );
  const answers = machine.activeAnswers(mixed);
  expect(answers).not.toHaveProperty('familyStay');
  expect(answers).toMatchObject({
    reentry: [],
    naturalisation: { routes: [], evidence: {} },
  });
  const inside: JapanDraft = {
    ...mixed,
    naturalisation: { routes: [], evidence: {} },
    reentry: [],
  };
  delete inside.familyStay;
  expect(machine.run(mixed, 'en', today)).toEqual(
    machine.run(inside, 'en', today),
  );
  // Routes outside the scope do not count as chosen.
  const outside = {
    ...mixed,
    permanentResidence: { routes: [], evidence: {} },
  };
  expect(machine.steps(outside, 'en', today).map(({ step }) => step)).toEqual([
    0,
  ]);
  expect(machine.validateStep(outside, 0, 'en', today)).toEqual({
    'jp-routes': t('jp.form.routeError', 'en'),
  });
  const columns = pathways(mixed);
  expect(columns.map(({ ruleSet }) => ruleSet.status)).toEqual([
    'CURRENT_LAW',
    'IN_FORCE_FUTURE_VERSION',
  ]);
  for (const column of columns)
    expect(column.pathways.map(({ id }) => id)).toEqual(['jp.pr.general']);
  // A naturalisation scope has no permanent residence column of 2027.
  const nat = { ...mixed, scope: ['jp.nat' as const] };
  expect(
    pathways(nat).map(({ pathways }) => pathways.map(({ id }) => id)),
  ).toEqual([['jp.nat.general']]);
  expect(machine.steps(nat, 'en', today).map(({ step }) => step)).toEqual([
    0, 1, 5,
  ]);
  for (const scope of [['jp.x'], [], ['jp.pr', 'jp.pr']])
    expect(() => create(scope as never)).toThrow();
  // A web draft has no scope: every route can be chosen.
  const web = find(questions(create()), 'jp-routes');
  expect(web?.type === 'multiChoice' && web.options).toHaveLength(27);
});

test('steps give titles, sections and hints, and move forward, back and to a step', () => {
  const draft = { ...generalPr(), step: 0 };
  const steps = machine.steps(draft, 'zh-CN', today);
  expect(steps.map(({ step, title }) => [step, title])).toEqual(
    [0, 1, 2, 3, 4].map((step) => [step, t(`jp.form.step${step}` as never)]),
  );
  expect(steps[0]).toMatchObject({
    hint: t('jp.form.optional'),
    sections: [{ id: 'scenario', collapsible: false }],
  });
  expect(steps[2].sections).toEqual([
    { id: 'filingDay', collapsible: false },
    { id: 'pr-general', title: t('jp.pr.general'), collapsible: false },
  ]);
  expect(steps[3].sections).toEqual([
    { id: 'filingDay', collapsible: false },
    { id: 'prIdentity', title: t('jp.form.prIdentity'), collapsible: true },
    { id: 'prConduct', title: t('jp.form.prConduct'), collapsible: true },
  ]);

  const blank = create();
  expect(machine.advance(blank, 'zh-CN', today)).toEqual({
    draft: blank,
    errors: { 'jp-routes': t('jp.form.routeError') },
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
  expect(machine.goTo(draft, 3, today).step).toBe(3);
  // Not a step this draft shows.
  expect(machine.goTo(draft, 5, today)).toBe(draft);
  // The last step checks every earlier step again.
  const last = {
    ...draft,
    step: 4,
    trips: [{ departed: '2024-02-10', returned: '2024-01-10' }],
  };
  expect(machine.advance(last, 'en', today)).toEqual({
    draft: { ...last, step: 1 },
    errors: { 'jp-trips-0-returned': t('jp.error.order', 'en') },
    done: false,
  });
  const valid = { ...last, trips: [] };
  expect(machine.advance(valid, 'en', today)).toEqual({
    draft: { ...valid, completed: true },
    errors: {},
    done: true,
  });
  expect(machine.resume({ ...valid, completed: true }, today).step).toBe(0);
  expect(machine.resume(second.draft, today)).toBe(second.draft);
});

test('questions use the standard types with their labels, values and states', () => {
  const draft: JapanDraft = {
    ...generalPr({
      status: { kind: 'engineer', grantedPeriodMonths: 'indefinite' },
      affiliationNotices: [{ eventOn: '2026-01-05', notifiedOn: null }],
      addressNotices: [],
    }),
    permanentResidence: {
      routes: [
        { route: 'general', statusStart: '2019-01-01', newStatusStart: 'none' },
      ],
      evidence: {
        status: { kind: 'engineer', grantedPeriodMonths: 'indefinite' },
        affiliationNotices: [{ eventOn: '2026-01-05', notifiedOn: null }],
        addressNotices: [],
      },
    },
    naturalisation: {
      routes: [{ route: 'general', homeMajorityAge: 18 }],
      evidence: {},
    },
    trips: [{ departed: '2024-01-01', returned: '2024-02-01' }],
  };
  const start = questions(draft, 0);
  expect(find(start, 'jp-simulationDate')).toMatchObject({
    type: 'date',
    label: t('jp.field.simulationDate', 'en'),
    required: true,
    value: '2026-12-01',
    max: '9999-12-31',
    state: 'answered',
  });
  const routes = find(start, 'jp-routes');
  expect(routes).toMatchObject({
    type: 'multiChoice',
    label: t('jp.form.scope', 'en'),
    required: true,
    compact: true,
    value: ['pr-general', 'nat-general'],
    state: 'answered',
  });
  expect(routes?.type === 'multiChoice' && routes.options[0]).toEqual({
    value: 'pr-general',
    label: t('jp.pr.general', 'en'),
    group: t('jp.form.pr', 'en'),
  });
  expect(find(questions(draft, 1), 'jp-history-note')).toMatchObject({
    type: 'note',
    label: t('jp.form.history', 'en'),
  });
  // Trips always form a list: an empty one is no trips, not "no records".
  expect(find(questions(draft, 1), 'jp-trips')).toMatchObject({
    type: 'list',
    canConfirmNone: false,
    state: 'answered',
    rows: [{ id: 'jp-trips-0', type: 'group', label: 'Trips abroad 1' }],
  });
  const route = questions(draft, 2);
  expect(find(route, 'jp-pr-general-statusStart')).toMatchObject({
    type: 'date',
    required: true,
    value: '2019-01-01',
    alternative: {
      value: 'none',
      label: t('jp.form.noneYet', 'en'),
      chosen: false,
    },
  });
  // A stated alternative replaces the value, and the second start can copy the first.
  const second = find(route, 'jp-pr-general-newStatusStart');
  expect(second).toMatchObject({
    alternative: { value: 'none', chosen: true },
    copy: { label: t('jp.form.sameStart', 'en'), value: '2019-01-01' },
    state: 'answered',
  });
  expect(second).not.toHaveProperty('value');
  const identity = questions(draft, 3);
  expect(find(identity, 'jp-pr-status')).toMatchObject({
    type: 'group',
    hint: t('jp.form.optionalGroup', 'en'),
    state: 'answered',
  });
  expect(find(identity, 'jp-pr-status-kind')).toMatchObject({
    type: 'choice',
    required: true,
    value: 'engineer',
  });
  expect(find(identity, 'jp-pr-status-grantedPeriodMonths')).toMatchObject({
    type: 'number',
    integer: true,
    min: 0,
    alternative: { value: 'indefinite', chosen: true },
  });
  expect(find(identity, 'jp-pr-inJapan')).toMatchObject({
    type: 'boolean',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No' },
    ],
    state: 'unanswered',
  });
  const conduct = questions(draft, 3);
  expect(find(conduct, 'jp-pr-affiliationNotices')).toMatchObject({
    type: 'list',
    canConfirmNone: true,
    state: 'answered',
  });
  expect(find(conduct, 'jp-pr-affiliationNotices-0-notifiedOn')).toMatchObject({
    type: 'date',
    alternative: {
      value: 'unreported',
      label: t('jp.form.noNotice', 'en'),
      chosen: true,
    },
  });
  expect(find(conduct, 'jp-pr-addressNotices')).toMatchObject({
    type: 'list',
    rows: [],
    state: 'none',
  });
  expect(
    find(questions(draft, 5), 'jp-nat-general-homeMajorityAge'),
  ).toMatchObject({
    type: 'number',
    integer: true,
    required: true,
    value: 18,
  });
});

test('edits write answers back with the linked changes the questionnaire makes', () => {
  const draft: JapanDraft = {
    ...generalPr(),
    completed: true,
    trips: [
      {
        departed: '2024-01-01',
        returned: '2024-02-01',
        departure: 'permit',
        reentryPermit: true,
        renewalPending: false,
        specialPermanentResident: false,
      },
    ],
  };
  const typed = edit(draft, set('jp-pr-general-statusStart', ' 2019-02-01 '));
  expect(typed.completed).toBe(false);
  expect(typed.permanentResidence.routes[0]).toMatchObject({
    statusStart: '2019-02-01',
  });
  // A new departure date clears the answers about that departure.
  expect(
    edit(draft, set('jp-trips-0-departed', '2024-01-05')).trips[0],
  ).toEqual({
    departed: '2024-01-05',
    returned: '2024-02-01',
  });
  // A return is a recorded fact only once it is past on the device's date.
  const returned = (day: string) =>
    machine.applyEdit(draft, set('jp-trips-0-returned', '2024-02-03'), day)
      .trips[0].recordedReturnOn;
  expect(returned(today)).toBe('2024-02-03');
  expect(returned('2024-02-03')).toBeUndefined();
  // Stated alternatives, and the copied start date.
  const starts = edit(draft, set('jp-pr-general-newStatusStart', 'none'))
    .permanentResidence.routes[0];
  expect(starts).toMatchObject({ newStatusStart: 'none' });
  expect(
    edit(draft, set('jp-pr-general-newStatusStart', '2019-01-01'))
      .permanentResidence.routes[0],
  ).toMatchObject({ newStatusStart: '2019-01-01' });
  const notices = edit(
    draft,
    { type: 'addRow', id: 'jp-pr-affiliationNotices' },
    set('jp-pr-affiliationNotices-0-notifiedOn', 'unreported'),
  );
  expect(notices.permanentResidence.evidence.affiliationNotices).toEqual([
    { notifiedOn: null },
  ]);
  expect(
    edit(notices, set('jp-pr-affiliationNotices-0-notifiedOn', null))
      .permanentResidence.evidence.affiliationNotices,
  ).toEqual([{}]);
  // Rows: removing the last notice leaves the list unanswered; "no records"
  // applies to an empty list and can be undone; trips stay a list.
  expect(
    edit(notices, { type: 'removeRow', id: 'jp-pr-affiliationNotices-0' })
      .permanentResidence.evidence,
  ).not.toHaveProperty('affiliationNotices');
  const none = edit(draft, {
    type: 'confirmNone',
    id: 'jp-pr-addressNotices',
    none: true,
  });
  expect(none.permanentResidence.evidence.addressNotices).toEqual([]);
  expect(
    edit(none, { type: 'confirmNone', id: 'jp-pr-addressNotices', none: false })
      .permanentResidence.evidence,
  ).not.toHaveProperty('addressNotices');
  expect(edit(draft, { type: 'removeRow', id: 'jp-trips-0' }).trips).toEqual(
    [],
  );
  expect(edit(draft, { type: 'confirmNone', id: 'jp-trips', none: true })).toBe(
    draft,
  );
  // Routes, one or several at a time.
  const routes = edit(draft, set('jp-routes', ['pr-general', 'travel-deemed']));
  expect(routes.reentry).toEqual([{ route: 'deemed', alreadyDeparted: null }]);
  const both = edit(
    draft,
    set('jp-routes', ['nat-general', 'family-stay', 'travel-ordinary']),
  );
  expect(both.permanentResidence.routes).toEqual([]);
  expect(both.naturalisation.routes).toEqual([{ route: 'general' }]);
  expect(both.reentry).toEqual([{ route: 'ordinary' }]);
  expect(both.familyStay).toEqual({ selected: true });
  // A family stay answer records the day it was given for.
  const family = edit(
    {
      ...create(),
      simulationDate: '2027-04-01',
      familyStay: { selected: true },
    },
    set('jp-family-stay-sponsorStatus', 'transfer2'),
  );
  expect(family.familyStay).toEqual({
    selected: true,
    sponsorStatus: 'transfer2',
    sponsorStatusOn: '2027-04-01',
  });
  // Unknown questions, hidden questions and values a question cannot take.
  for (const action of [
    set('jp-made-up', 'x'),
    set('jp-nat-general-homeMajorityAge', 20),
    set('jp-pr-inJapan', 'maybe'),
    set('jp-pr-status-kind', 'made-up'),
    set('jp-pr-status-grantedPeriodMonths', 'forever'),
    set('jp-routes', ['pr-made-up']),
    { type: 'removeRow', id: 'jp-trips-3' },
    { type: 'switchGroup', id: 'jp-pr-status', option: 'no' },
  ] as EditAction[])
    expect(edit(draft, action), action.id).toBe(draft);
});

// The web writes only true or false: clearing the single box unticks it.
test('clearing the re-entry-only box unticks it and keeps it shown', () => {
  const reentryOnly = generalPr({}, { step: 1, tripsForReentryOnly: true });
  const cleared = edit(reentryOnly, set('jp-tripsForReentryOnly', null));
  expect(cleared.tripsForReentryOnly).toBe(false);
  expect(find(questions(cleared), 'jp-tripsForReentryOnly')).toMatchObject({
    type: 'multiChoice',
    value: [],
  });
  expect(
    edit(cleared, set('jp-tripsForReentryOnly', ['yes'])).tripsForReentryOnly,
  ).toBe(true);
});

test('validation messages follow the locale and the web keeps their keys', () => {
  const draft = { ...generalPr(), simulationDate: '2026-02-30' };
  expect(machine.validateStep(draft, 0, 'zh-CN', today)).toEqual({
    'jp-simulationDate': t('jp.error.date'),
  });
  expect(machine.validateStep(draft, 0, 'en', today)).toEqual({
    'jp-simulationDate': t('jp.error.date', 'en'),
  });
  expect(japanModule.validateStep(draft)).toEqual({
    'jp-simulationDate': 'jp.error.date',
  });
});

test('active answers drop the step, completion and hidden answers, with sorted keys', () => {
  const draft: JapanDraft = {
    ...generalPr({ inJapan: true }),
    step: 3,
    completed: true,
    // Evidence for a route no longer chosen.
    naturalisation: { routes: [], evidence: { inJapan: true } },
  };
  const active = machine.activeAnswers(draft) as Record<string, unknown>;
  expect(active).not.toHaveProperty('step');
  expect(active).not.toHaveProperty('completed');
  expect(active.naturalisation).toEqual({ routes: [], evidence: {} });
  expect(Object.keys(active)).toEqual(Object.keys(active).sort());
  expect(
    JSON.stringify(
      machine.activeAnswers({ ...draft, step: 0, completed: false }),
    ),
  ).toBe(JSON.stringify(active));
  // The keys of nested records are sorted too.
  const evidence = (active.permanentResidence as { evidence: object }).evidence;
  expect(Object.keys(evidence)).toEqual(Object.keys(evidence).sort());
});

test('the result gives column statuses, typed dates and structured checks', () => {
  const met = generalPr(prEvidence, {
    stayStart: '2010-01-01',
    permanentResidence: {
      routes: [
        {
          route: 'general',
          statusStart: '2010-01-01',
          newStatusStart: '2010-01-01',
        },
      ],
      evidence: prEvidence,
    },
  });
  const result = machine.run(met, 'zh-CN', today);
  expect(result.policyAsOf).toBe(japanModule.run(met, 'zh-CN').policyAsOf);
  expect(result.resultNotes).toEqual([t('jp.result.reformNotice')]);
  expect(result.columns.map(({ id, ruleSet }) => [id, ruleSet])).toEqual([
    [
      'jp.current-law-2026-11',
      { id: 'jp.current-law-2026-11', kind: 'LAW', status: 'CURRENT_LAW' },
    ],
    [
      japanRevocation2027_04.ruleSetId,
      {
        id: japanRevocation2027_04.ruleSetId,
        kind: 'LAW',
        status: 'IN_FORCE_FUTURE_VERSION',
        effectiveFrom: '2027-04-01',
      },
    ],
  ]);
  // Every assessed condition met on the filing date: one date, written back.
  for (const column of result.columns)
    expect(column.pathways[0]).toMatchObject({
      id: 'jp.pr.general',
      status: 'MET',
      dates: [
        {
          type: 'filing',
          date: '2026-12-01',
          label: t('result.earliest'),
          writeBack: true,
          blockedBy: [],
        },
      ],
    });
  expect(result.columns[0].pathways[0]).not.toHaveProperty('timeStatus');
  const reform = result.columns[1].pathways[0].checks.find(
    ({ id }) => id === 'jp.pr.revocation-duties',
  );
  expect(reform).toMatchObject({ kind: 'afterApproval', applicable: true });
  const fee = result.columns[0].pathways[0].checks.find(
    ({ id }) => id === 'jp.pr.approval-fee',
  )!;
  expect(fee.fee).toMatchObject({ currency: 'JPY' });
  // Amounts are grouped as on the web.
  expect(fee.explanation).toMatch(/JPY \d{1,3}(,\d{3})+/);
  expect(fee.sources[0]).toMatchObject({ kind: 'official' });
  // The machine presents what the web shows.
  const web = japanModule.run(met, 'zh-CN').columns[0].pathways[0];
  expect(
    result.columns[0].pathways[0].checks.map(
      ({ id, status, kind, explanation }) => [id, status, kind, explanation],
    ),
  ).toEqual(
    web.checks.map(({ id, status, kind, explanation }) => [
      id,
      status,
      kind,
      explanation,
    ]),
  );
});

// The grouping without a lookbehind (JavaScriptCore before iOS 16.4) gives
// what the lookbehind gave.
test('amounts are grouped as with the lookbehind', () => {
  const lookbehind = (
    id: string,
    text: string,
    formatter: Intl.NumberFormat,
  ) => {
    const group = (amount: string) => formatter.format(Number(amount));
    if (id === 'jp.pr.projected-pension')
      return text.replace(/\d+(?= \/ )|(?<= \/ )\d+/g, group);
    return text.replace(/\b(?:JPY|CNY) \d+(?:–\d+)?/g, (amounts) =>
      amounts.replace(/\d+/g, group),
    );
  };
  const cases: [string, string][] = [
    [
      'jp.pr.projected-pension',
      'The reference assumes 40 years of pension coverage. Applicant pension, spouse pension and sustained assets in JPY: 1800000 / 900000 / 25000000. The comparison method requires confirmation.',
    ],
    [
      'jp.pr.projected-pension',
      'The reference assumes 40 years of pension coverage. Applicant pension, spouse pension and sustained assets in JPY: unreported / 1200000 / unreported. The comparison method requires confirmation.',
    ],
    [
      'jp.pr.projected-pension',
      '对照参保 40 年的参考水准。本人、配偶预计年金及可证明长期资产金额（JPY）分别为 2400000 / 待填 / 1000，官方比较函数有待确认。',
    ],
    [
      'jp.pr.projected-pension',
      '对照参保 40 年的参考水准。本人、配偶预计年金及可证明长期资产金额（JPY）分别为 待填 / 待填 / 待填，官方比较函数有待确认。',
    ],
    ['jp.pr.projected-pension', 'No amounts 1234567 here.'],
    [
      'jp.pr.approval-fee',
      'Permanent residence fee JPY 10000 by revenue stamp; from 2027 JPY 100000–300000 (about CNY 5000–15000).',
    ],
    [
      'jp.pr.income',
      '已填写的可计入年收入 JPY 3000000（部分成员收入未确认）。',
    ],
  ];
  for (const locale of ['en', 'zh-CN'])
    for (const [id, text] of cases) {
      const formatter = new Intl.NumberFormat(locale);
      expect(formatCheckAmounts(id, text, formatter)).toBe(
        lookbehind(id, text, formatter),
      );
    }
  expect(
    formatCheckAmounts(
      'jp.pr.projected-pension',
      cases[0][1],
      new Intl.NumberFormat('en'),
    ),
  ).toContain('1,800,000 / 900,000 / 25,000,000.');
});

test('the time-only date is given and written back while other conditions are unmet', () => {
  const [current, reform] = pathways(generalPr());
  for (const pathway of [current.pathways[0], reform.pathways[0]])
    expect(pathway).toMatchObject({
      status: 'NOT_MET',
      timeStatus: 'FUTURE',
      dates: [
        {
          type: 'timeOnly',
          date: '2028-01-01',
          label: t('country.timeDate', 'en'),
          writeBack: true,
          blockedBy: [],
        },
      ],
    });
  // The current status expiring before that day is renewal, not a barrier.
  expect(
    pathways(
      generalPr({
        status: { kind: 'engineer', valid: true, expiresOn: '2027-03-01' },
      }),
    )[0].pathways[0].dates[0],
  ).toMatchObject({ writeBack: true, blockedBy: [] });
  // So it is on the evidence day itself (the proposed filing date), while
  // an answer that there is no status still blocks that day.
  const onEvidenceDay = (status: object) =>
    pathways(
      generalPr(
        { status },
        { stayStart: '2016-01-01', applicationDate: '2027-06-01' },
      ),
    )[0].pathways[0].dates[0];
  expect(
    onEvidenceDay({ kind: 'engineer', expiresOn: '2027-01-31' }),
  ).toMatchObject({
    type: 'timeOnly',
    date: '2027-06-01',
    writeBack: true,
    blockedBy: [],
  });
  expect(onEvidenceDay({ kind: 'none' })).toMatchObject({
    type: 'timeOnly',
    date: '2027-06-01',
    writeBack: false,
    blockedBy: ['jp.pr.lawful-filing-status'],
  });
  // Naturalisation gives it too.
  const naturalisation: JapanDraft = {
    ...create(),
    simulationDate: '2026-12-01',
    stayStart: '2023-01-01',
    dateOfBirth: '1990-01-01',
    naturalisation: {
      routes: [{ route: 'general', homeMajorityAge: 18 }],
      evidence: {},
    },
  };
  expect(pathways(naturalisation)[0].pathways[0].dates).toEqual([
    {
      type: 'timeOnly',
      date: '2033-01-01',
      label: t('country.timeDate', 'en'),
      writeBack: true,
      blockedBy: [],
    },
  ]);
  // A route that does not apply has no date.
  expect(
    pathways({
      ...naturalisation,
      naturalisation: {
        routes: [{ route: 'general', homeMajorityAge: 18 }],
        evidence: { japaneseCitizen: true },
      },
    })[0].pathways[0],
  ).toMatchObject({ status: 'NOT_APPLICABLE', dates: [] });
});

test('a structural barrier on the time-only date stops it being written back', () => {
  const blocked = (draft: JapanDraft) =>
    pathways(draft).map(({ pathways }) => pathways[0].dates[0]);
  // Statutory good conduct (Immigration Control Act art. 22(2)(i)).
  expect(blocked(generalPr({ goodConductConfirmed: false }))).toEqual(
    Array(2).fill({
      type: 'timeOnly',
      date: '2028-01-01',
      label: t('country.timeDate', 'en'),
      writeBack: false,
      blockedBy: ['jp.pr.good-conduct'],
    }),
  );
  // No status of residence to change from.
  expect(blocked(generalPr({ status: { kind: 'none' } }))[0]).toMatchObject({
    writeBack: false,
    blockedBy: ['jp.pr.lawful-filing-status'],
  });
  // Being in Japan that day is arranged for the filing, not a barrier: an
  // answer that the applicant is abroad on the evidence day does not block it.
  const evidenceDay = (evidence: object) =>
    blocked(
      generalPr(evidence, {
        stayStart: '2016-01-01',
        applicationDate: '2027-06-01',
      }),
    )[0];
  const held = { kind: 'engineer', valid: true };
  expect(evidenceDay({ status: held })).toMatchObject({
    date: '2027-06-01',
    writeBack: true,
  });
  expect(evidenceDay({ status: held, inJapan: false })).toMatchObject({
    date: '2027-06-01',
    writeBack: true,
    blockedBy: [],
  });
  // A status answered as not held that day still blocks it.
  expect(
    evidenceDay({ status: { kind: 'engineer', valid: false }, inJapan: false }),
  ).toMatchObject({
    writeBack: false,
    blockedBy: ['jp.pr.lawful-filing-status'],
  });
  // A Saturday is filed on the next open day, here the Monday the answers
  // are for (the evidence day), and is checked on it.
  expect(
    edit(generalPr(), set('jp-applicationDate', '2027-06-05'))
      .residenceEvidenceOn,
  ).toBe('2027-06-07');
  const saturday = (evidence: object) =>
    blocked(
      generalPr(evidence, {
        stayStart: '2016-01-01',
        applicationDate: '2027-06-05',
        residenceEvidenceOn: '2027-06-07',
      }),
    )[0];
  expect(
    saturday({ status: { kind: 'engineer', valid: false } }),
  ).toMatchObject({
    type: 'timeOnly',
    date: '2027-06-05',
    writeBack: false,
    blockedBy: ['jp.pr.lawful-filing-status'],
  });
  expect(saturday({ status: held, inJapan: false })).toMatchObject({
    type: 'timeOnly',
    date: '2027-06-05',
    writeBack: true,
    blockedBy: [],
  });
  // A specified special permission asks the general and international
  // protection routes for the general years of stay after it (SRC-114
  // section 3 note 5); without one the check is never unmet.
  const permitted = (route: string, specialPermission: object) =>
    blocked(
      generalPr(
        {},
        {
          stayStart: '2016-01-01',
          applicationDate: '2027-06-01',
          permanentResidence: {
            routes: [
              {
                route: route as 'general',
                statusStart: '2019-01-01',
                newStatusStart: '2019-01-01',
              },
            ],
            evidence: { specialPermission } as never,
          },
        },
      ),
    )[0];
  for (const route of ['general', 'international-protection']) {
    expect(
      permitted(route, { kind: 'stay', grantedOn: '2018-01-01' }),
    ).toMatchObject({
      type: 'timeOnly',
      date: '2027-06-01',
      writeBack: false,
      blockedBy: ['jp.pr.special-permission'],
    });
    expect(
      permitted(route, { kind: 'landing-refusal', grantedOn: '2017-01-01' }),
    ).toMatchObject({ date: '2027-06-01', writeBack: true, blockedBy: [] });
    expect(permitted(route, { kind: 'none' })).toMatchObject({
      date: '2027-06-01',
      writeBack: true,
      blockedBy: [],
    });
  }
  // The family relationship the spouse route rests on.
  expect(
    blocked({
      ...generalPr({
        family: { relativeStatus: 'japanese', relation: 'other' },
      }),
      stayStart: '2016-01-01',
      permanentResidence: {
        routes: [{ route: 'spouse', marriedLifeFrom: '2024-06-01' }],
        evidence: { family: { relativeStatus: 'japanese', relation: 'other' } },
      },
    })[0],
  ).toMatchObject({ writeBack: false, blockedBy: ['jp.pr.qualifying-family'] });
  // The constitutional condition for naturalisation (Nationality Act art. 5(1)(vi)).
  expect(
    pathways({
      ...create(),
      simulationDate: '2026-12-01',
      stayStart: '2023-01-01',
      dateOfBirth: '1990-01-01',
      naturalisation: {
        routes: [{ route: 'general', homeMajorityAge: 18 }],
        evidence: { constitutionalConditionConfirmed: false },
      },
    })[0].pathways[0].dates[0],
  ).toMatchObject({
    writeBack: false,
    blockedBy: ['jp.nat.constitutional-condition'],
  });
});

test('naturalisation is blocked by no lawful domicile, not by being abroad, and a minor may gain capacity', () => {
  const dateOf = (draft: Partial<JapanDraft>) =>
    pathways({
      ...create(),
      simulationDate: '2026-12-01',
      stayStart: '2010-01-01',
      dateOfBirth: '1990-01-01',
      ...draft,
    })[0].pathways[0].dates[0];
  // The time requirements are met on the proposed filing date.
  const onFilingDay = (
    route: JapanDraft['naturalisation']['routes'][number],
    evidence: object,
    extra: Partial<JapanDraft> = {},
  ) =>
    dateOf({
      applicationDate: '2027-06-01',
      naturalisation: { routes: [route], evidence },
      ...extra,
    });
  const saturday = {
    applicationDate: '2027-06-05',
    residenceEvidenceOn: '2027-06-07',
  };
  for (const route of [
    { route: 'general', homeMajorityAge: 18 } as const,
    { route: 'spouse', marriedOn: '2015-01-01' } as const,
  ]) {
    // Being in Japan that day is arranged for the filing.
    expect(
      onFilingDay(route, { inJapan: false, lawfulDomicile: true }),
    ).toMatchObject({
      type: 'timeOnly',
      date: '2027-06-01',
      writeBack: true,
      blockedBy: [],
    });
    // So is a trip over the next open day a Saturday is filed on (a trip
    // over the date itself leaves no time-only date).
    expect(
      onFilingDay(
        route,
        { lawfulDomicile: true },
        {
          ...saturday,
          trips: [{ departed: '2027-06-06', returned: '2027-06-08' }],
        },
      ),
    ).toMatchObject({
      type: 'timeOnly',
      date: '2027-06-05',
      writeBack: true,
      blockedBy: [],
    });
    // No lawful domicile on the evidence day blocks it, a Saturday filed
    // on that day included.
    for (const extra of [{}, saturday])
      expect(
        onFilingDay(route, { lawfulDomicile: false }, extra),
      ).toMatchObject({
        type: 'timeOnly',
        writeBack: false,
        blockedBy: ['jp.nat.lawful-domicile'],
      });
  }
  // An applicant under the home country's age of majority on the evidence
  // day who answered having no capacity under its law may have it on the
  // day they come of age; an adult's answer holds on any day.
  const capacity = (
    dateOfBirth: string,
    homeMajorityAge?: number,
    stayStart = '2012-01-01',
  ) =>
    dateOf({
      stayStart,
      dateOfBirth,
      naturalisation: {
        routes: [{ route: 'general', homeMajorityAge }],
        evidence: { capacityUnderHomeLaw: false },
      },
    });
  for (const age of [undefined, 18])
    expect(capacity('2010-06-01', age)).toMatchObject({
      type: 'timeOnly',
      date: '2028-06-01',
      writeBack: true,
      blockedBy: [],
    });
  expect(capacity('2007-06-01', 20)).toMatchObject({
    type: 'timeOnly',
    date: '2027-06-01',
    writeBack: true,
    blockedBy: [],
  });
  expect(capacity('2007-06-01', 18)).toMatchObject({
    type: 'timeOnly',
    date: '2026-12-01',
    writeBack: false,
    blockedBy: ['jp.nat.age-and-capacity'],
  });
  expect(capacity('1990-01-01', 18, '2023-01-01')).toMatchObject({
    type: 'timeOnly',
    date: '2033-01-01',
    writeBack: false,
    blockedBy: ['jp.nat.age-and-capacity'],
  });
});

// The special-zone route exists only from the revised guideline of
// 2027-04-01 (SRC-114), so the route is judged on the date itself.
test('a barrier that ends before the time-only date does not block it', () => {
  const zone = (stayStart: string) =>
    pathways({
      ...generalPr(),
      stayStart,
      permanentResidence: {
        routes: [
          {
            route: 'structural-zone',
            recognisedZone: true,
            designatedBusiness: true,
            recognisedContribution: true,
          },
        ],
        evidence: {},
      },
    })[0].pathways[0];
  const later = zone('2024-06-01');
  expect(
    later.checks.find(({ id }) => id === 'jp.pr.structural-zone')?.status,
  ).toBe('NOT_MET');
  expect(later.dates[0]).toMatchObject({
    type: 'timeOnly',
    date: '2027-06-01',
    writeBack: true,
    blockedBy: [],
  });
  expect(zone('2023-06-01').dates[0]).toMatchObject({
    type: 'timeOnly',
    date: '2026-12-01',
    writeBack: false,
    blockedBy: ['jp.pr.structural-zone'],
  });
});

test('travel dates are shown but never written back', () => {
  const columns = pathways({
    ...create(),
    simulationDate: '2026-12-01',
    reentry: [{ route: 'deemed', departureOn: '2027-01-15' }],
  });
  expect(columns[0].pathways[0]).toMatchObject({
    id: 'jp.reentry.deemed',
    dates: [
      {
        type: 'travel',
        date: '2027-01-15',
        label: t('country.departure', 'en'),
        writeBack: false,
        blockedBy: [],
      },
    ],
  });
});

test('a fact the questionnaire must correct stops the result', () => {
  const result = machine.run(
    {
      ...create(),
      simulationDate: '2026-12-01',
      completed: true,
      reentry: [
        { route: 'deemed', departureOn: '2027-01-15', alreadyDeparted: true },
      ],
    },
    'en',
    today,
  );
  expect(result).toEqual({
    policyAsOf: japanModule.run(create(), 'en').policyAsOf,
    shortCircuit: {
      reason: 'future-fact-date',
      message: t('jp.result.correctFutureFact', 'en').replace(
        '{step}',
        t('jp.form.step6', 'en'),
      ),
      sources: [],
    },
    columns: [],
    resultNotes: [],
  });
});

test('stored drafts restore intact, partly or not at all, listing dropped answers', () => {
  const draft = edit(
    create(['jp.pr']),
    set('jp-routes', ['pr-general']),
    set('jp-stayStart', '2016-01-01'),
    set('jp-pr-general-statusStart', '2017-01-01'),
  );
  const stored = JSON.parse(JSON.stringify(machine.encodeStoredDraft(draft)));
  expect(stored.country).toBe('jp');
  expect(machine.decodeStoredDraft(stored, today)).toEqual({
    status: 'intact',
    draft: JSON.parse(JSON.stringify(draft)),
    dropped: [],
  });
  const damaged = {
    ...stored,
    draft: {
      ...stored.draft,
      simulationDate: 20261209,
      trips: [{ departed: '2024-01-01', returned: 'soon' }, 'x'],
      permanentResidence: {
        routes: [
          { route: 'general', statusStart: '2017-01-01', newStatusStart: 3 },
          { route: 'made-up' },
        ],
        evidence: { inJapan: 'yes', tax: 'on-time' },
      },
      naturalisation: {
        routes: [{ route: 'general', homeMajorityAge: 18 }],
        evidence: { inJapan: true },
      },
      familyStay: { selected: true },
    },
  };
  expect(machine.decodeStoredDraft(damaged, today)).toEqual({
    status: 'partial',
    draft: {
      ...draft,
      simulationDate: today,
      trips: [{ departed: '2024-01-01' }],
      permanentResidence: {
        routes: [{ route: 'general', statusStart: '2017-01-01' }],
        evidence: { tax: 'on-time' },
      },
    },
    // Out of the scope first, then answers that no longer fit.
    dropped: [
      'jp-routes',
      'jp-nat-general',
      'jp-nat',
      'jp-simulationDate',
      'jp-trips-0-returned',
      'jp-trips-1',
      'jp-pr-inJapan',
      'jp-pr-general-newStatusStart',
    ],
  });
  // A container of answers that is not one is dropped and listed: a side by
  // its prefix, routes with the question choosing them, and the dates of
  // reform answers with the answers they date.
  const broken = (patch: object) =>
    machine.decodeStoredDraft(
      { ...stored, draft: { ...stored.draft, ...patch } },
      today,
    );
  const routes = stored.draft.permanentResidence.routes;
  for (const [patch, dropped] of [
    [{ permanentResidence: 'x' }, ['jp-pr']],
    [{ naturalisation: [] }, ['jp-nat']],
    [{ permanentResidence: { routes: {}, evidence: {} } }, ['jp-routes']],
    [{ reentry: 'x' }, ['jp-routes']],
    [
      {
        permanentResidence: {
          routes,
          evidence: { criminalHistory: 'none', revocationEvidenceOn: 'x' },
        },
      },
      ['jp-pr-criminalHistory'],
    ],
  ] as const)
    expect(broken(patch), JSON.stringify(patch)).toMatchObject({
      status: 'partial',
      dropped,
    });
  expect(broken({ reentry: 'x' }).draft).toMatchObject({
    permanentResidence: { routes },
    reentry: [],
  });
  expect(
    broken({
      permanentResidence: {
        routes,
        evidence: { criminalHistory: 'none', revocationEvidenceOn: 'x' },
      },
    }).draft?.permanentResidence.evidence,
  ).toEqual({});
  // A finished draft that fails a step it shows is reopened, not rejected.
  const finished = {
    ...stored,
    draft: { ...stored.draft, completed: true },
  };
  expect(japanModule.decodeStoredDraft!(finished.draft)).toBeUndefined();
  expect(machine.decodeStoredDraft(finished, today)).toMatchObject({
    status: 'partial',
    draft: { completed: false, scope: ['jp.pr'] },
    dropped: [],
  });
  for (const value of [
    null,
    draft,
    { country: 'ca', draft },
    { country: 'jp', draft: { ...draft, version: 2 } },
    { country: 'jp', draft: { ...draft, scope: ['jp.made-up'] } },
    { country: 'jp', draft: { ...draft, scope: [] } },
    { country: 'jp', draft: { ...draft, answerFormat: 'other' } },
    // Without any answers there is nothing to restore.
    { country: 'jp', draft: { version: 1 } },
  ])
    expect(machine.decodeStoredDraft(value, today)).toEqual({
      status: 'unreadable',
      dropped: [],
    });
  // Share links and the web's own drafts never carry a scope.
  expect(
    japanModule.decodeDraft({ ...draft, completed: false }),
  ).not.toHaveProperty('scope');
});

test('every step, section, question and option has its text in both languages', () => {
  const draft: JapanDraft = {
    ...create(),
    simulationDate: '2027-04-05',
    applicationDate: '2027-03-20',
    stayStart: '2016-01-01',
    dateOfBirth: '1985-01-01',
    tripsForReentryOnly: false,
    trips: [
      {
        departed: '2021-11-01',
        returned: '2022-03-15',
        departure: 'deemed',
        covidReentry: {
          forDepartureOn: '2021-11-01',
          forReturnOn: '2022-03-15',
          visaReturn: 'covid-valid-visa',
        },
      },
      { departed: '2024-01-01', returned: '2024-02-01', departure: 'permit' },
    ],
    permanentResidence: {
      routes: (
        [
          'general',
          'spouse',
          'child',
          'child-birth',
          'teijusha',
          'refugee',
          'hsp70',
          'hsp80',
          'j-skip',
          'international-protection',
          'regional-regeneration',
          'structural-zone',
          'japan-contribution',
        ] as const
      ).map((route) => ({
        route,
        statusStart: '2016-01-01',
        newStatusStart: '2016-01-01',
        excluded: [{}],
        current: {},
        historical: {},
      })) as never,
      evidence: {
        status: { kind: 'businessManager', businessManager: {} },
        criminalHistory: 'custody',
        tax: 'unpaid',
        affiliationNotices: [{}] as never,
        addressNotices: [{}] as never,
        household: [{}] as never,
        schoolChildren: [{}],
        specialPermission: {} as never,
        integratedCard: {} as never,
        family: {},
      },
    },
    naturalisation: {
      routes: (
        [
          'general',
          'spouse',
          'article-6-former-national-child',
          'article-6-japan-birth',
          'article-6-long-residence',
          'article-8-japanese-child',
          'article-8-adopted-child',
          'article-8-former-national',
          'article-8-stateless-from-birth',
          'article-9-special-merit',
        ] as const
      ).map((route) => ({ route })) as never,
      evidence: { japaneseLanguage: {} },
    },
    reentry: (['ordinary', 'deemed', 'refugee-travel-document'] as const).map(
      (route) => ({ route, departureOn: '2026-11-20', permit: {} }),
    ) as never,
    familyStay: {
      selected: true,
      pending: false,
      pendingOn: '2027-04-05',
      pendingForFilingOn: '2027-03-20',
      sponsorStatus: 'familyStayStudent',
      sponsorStatusOn: '2027-03-20',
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
    ...(question.alternative ? [question.alternative.label] : []),
    ...(question.copy ? [question.copy.label] : []),
    ...(question.type === 'group' || question.type === 'set'
      ? question.children.flatMap(texts)
      : question.type === 'list'
        ? question.rows.flatMap(texts)
        : []),
  ];
  for (const locale of ['zh-CN', 'en'] as const) {
    const steps = machine.steps(draft, locale, today);
    expect(steps.map(({ step }) => step)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    for (const step of steps) {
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
        expect(text, `${locale} step ${step.step}`).not.toMatch(/\{\w+\}/);
      }
      // English keeps Japanese legal terms only in parentheses.
      if (locale === 'en')
        expect(
          shown.join('\n').replace(/\([^)]*\)/g, ''),
          `step ${step.step}`,
        ).not.toMatch(/[㐀-鿿]/);
    }
  }
});
