import {
  evaluateNewZealandFull,
  type NzFullRequest,
  type NzTrip,
} from '@uk-immigration/engine';
import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';
import NewZealandSimulatePage from '../app/new-zealand/simulate/page';
import { NzWhatIfControls } from '../app/new-zealand/whatif/controls';
import { ResultView } from '../components/result-view';
import { t, type TranslationKey } from '../i18n';
import {
  nzGoalGroups,
  nzGoals,
  nzRequest,
  nzStepDefinitions,
  nzStepErrors,
  nzSteps,
  type NzDraft,
} from '../lib/new-zealand-draft';
import type { NzField } from '../lib/new-zealand-fields';
import { newZealandModule as nz } from '../lib/new-zealand-module';
import { newZealandPolicy } from '../lib/new-zealand-policy';
import { gapRules } from '../lib/gap-summary';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import { readStoredDraft } from '../lib/storage';
import { readWhatIfDraft } from '../lib/whatif';
import nzLegacyInputs from './fixtures/new-zealand-legacy-inputs.json';

// Components read the locale through useTranslation; a plain function lets the
// tests call them outside React and invoke their handlers.
vi.mock('../i18n/locale', async (original) => {
  const actual = await original<typeof import('../i18n/locale')>();
  const { t } = await import('../i18n');
  return {
    ...actual,
    useTranslation: () => ({
      locale: 'zh-CN',
      setLocale: () => {},
      t: (key: TranslationKey) => t(key),
    }),
  };
});

interface Host {
  type: string;
  props: Record<string, unknown>;
  children: Host[];
  text: string;
}
type Handler = (event: unknown) => void;

function expand(node: ReactNode): Host[] {
  if (node === null || node === undefined || typeof node === 'boolean')
    return [];
  if (typeof node === 'string' || typeof node === 'number')
    return [{ type: '#text', props: {}, children: [], text: String(node) }];
  if (Array.isArray(node)) return node.flatMap(expand);
  if (!isValidElement(node)) return [];
  const { type, props } = node as ReactElement<
    Record<string, unknown> & { children?: ReactNode }
  >;
  if (typeof type === 'function')
    return expand((type as (props: object) => ReactNode)(props));
  if (typeof type !== 'string') return expand(props.children);
  const children = expand(props.children);
  return [
    { type, props, children, text: children.map((c) => c.text).join('') },
  ];
}
const flat = (nodes: Host[]): Host[] =>
  nodes.flatMap((node) => [node, ...flat(node.children)]);

const stepIndex = (key: string) =>
  nzStepDefinitions.findIndex((item) => item.key === key);

// One questionnaire step with its elements and the patches it sends.
function form(draft: NzDraft, key: string, errors = {}) {
  const updates: Partial<NzDraft>[] = [];
  const nodes = flat(
    expand(
      NewZealandSimulatePage().props.children({
        draft: { ...draft, step: stepIndex(key) },
        errors,
        update: (patch: Partial<NzDraft>) => updates.push(patch),
      }),
    ),
  );
  const byId = (id: string) => nodes.find((node) => node.props.id === id);
  return {
    nodes,
    updates,
    byId,
    ids: nodes.map((node) => node.props.id).filter(Boolean),
    change: (id: string, value: string) =>
      (byId(id)!.props.onChange as Handler)({ target: { value } }),
    click: (text: string, within?: string) =>
      (
        flat(within ? [byId(within)!] : nodes).find(
          (node) => node.type === 'button' && node.text === text,
        )!.props.onClick as Handler
      )({}),
  };
}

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
const prv = {
  australianPrvBasis: 'other',
  role: 'principal',
  conditions: 'none',
  deportationLiability: 'none',
  furtherPoliceEvidence: 'not-requested',
  otherCommitments: [] as never[],
} as const;

// A resident since 2020 who has not answered the trip question.
function residentDraft(goals: NzDraft['goals']): NzDraft {
  return {
    version: 1,
    step: 0,
    completed: true,
    simulationDate: '2026-11-23',
    goals,
    answers: {
      dateOfBirth: '1990-01-01',
      firstArrival: '2020-01-01',
      residentVisa: { granted: '2020-01-01', category: 'general' },
      resident: {
        travel: { currentlyInNz: true, restrictedEntry: false },
        prv,
        citizenship,
      },
      common: {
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
      },
    },
  };
}

const createBlank = (): NzDraft => ({
  version: 1,
  step: 0,
  completed: false,
  simulationDate: '2026-11-23',
  goals: nzGoals,
  answers: {},
});

const pathways = (draft: NzDraft) => nz.run(draft, 'zh-CN').columns[0].pathways;
const withAnswers = (draft: NzDraft, answers: object): NzDraft => ({
  ...draft,
  answers: { ...draft.answers, ...answers },
});

test('a new draft leaves the trips unanswered, so no date follows from a skipped trip question', () => {
  const fresh = nz.createDraft();
  expect(fresh.answers).toEqual({});
  const history = form({ ...fresh, goals: ['prv'] }, 'history');
  expect(
    history.nodes.some((n) => n.text === t('nz.form.emptyConfirmed')),
  ).toBe(false);
  history.click(t('nz.form.noRecords'));
  expect(history.updates[0].answers?.trips).toEqual([]);

  const skipped = pathways(residentDraft(['travel', 'prv', 'citizenship']));
  for (const path of skipped) {
    expect(path.status, path.id).toBe('UNKNOWN');
    expect(path.earliestDate, path.id).toBeUndefined();
  }
  // Confirming no trips is still an answer that can give a date.
  const confirmed = pathways(
    withAnswers(residentDraft(['prv', 'citizenship']), { trips: [] }),
  );
  expect(confirmed.map((path) => path.status)).toEqual(['MET', 'MET']);
});

type Key = string | number;
const getIn = (root: unknown, keys: Key[]) =>
  keys.reduce<unknown>(
    (value, key) => (value as Record<Key, unknown> | undefined)?.[key],
    root,
  );
function setIn(root: unknown, keys: Key[], value: unknown): unknown {
  if (!keys.length) return value;
  const [key, ...rest] = keys;
  if (typeof key === 'number') return [setIn(undefined, rest, value)];
  const record = (root ?? {}) as Record<string, unknown>;
  return { ...record, [key]: setIn(record[key], rest, value) };
}

test('removing the last row of a list leaves it unanswered, so the outcome stays to be confirmed', () => {
  const statuses = (draft: NzDraft) =>
    pathways(draft).map((path) => [path.status, path.earliestDate]);
  const step = (draft: NzDraft, key: string) => ({
    ...draft,
    step: stepIndex(key),
  });
  const removeLabel = (label: string) =>
    `${t('nz.form.remove')} · ${t(`nz.f.${label}` as TranslationKey)} 1`;
  const addLabel = (label: string) =>
    `${t('nz.form.add')} · ${t(`nz.f.${label}` as TranslationKey)}`;

  // Trips: a resident who adds a trip and then removes it has not answered.
  const resident = residentDraft(['prv', 'citizenship']);
  expect(statuses(resident)).toEqual([
    ['UNKNOWN', undefined],
    ['UNKNOWN', undefined],
  ]);
  const added = form(resident, 'history');
  added.click(addLabel('trips'));
  const withTrip = { ...resident, ...added.updates[0] };
  expect(withTrip.answers.trips).toEqual([{}]);
  const removed = form(withTrip, 'history');
  removed.click(removeLabel('trips'));
  const tripless = step({ ...resident, ...removed.updates[0] }, 'history');
  expect(tripless.answers).not.toHaveProperty('trips');
  expect(
    form(tripless, 'history').nodes.some(
      (n) => n.text === t('nz.form.emptyConfirmed'),
    ),
  ).toBe(false);
  expect(statuses(tripless)).toEqual(statuses(resident));

  // Dependants: adding one and removing it leaves the family unanswered.
  const common = { ...resident.answers.common };
  delete common.dependants;
  const family = withAnswers(residentDraft(['prv']), { trips: [], common });
  expect(statuses(family)).toEqual([['UNKNOWN', undefined]]);
  const addedDependant = form(family, 'family');
  addedDependant.click(addLabel('dependants'));
  const withDependant = { ...family, ...addedDependant.updates[0] };
  const removedDependant = form(withDependant, 'family');
  removedDependant.click(removeLabel('dependants'));
  const noDependant = { ...family, ...removedDependant.updates[0] };
  expect(noDependant.answers.common).not.toHaveProperty('dependants');
  expect(statuses(noDependant)).toEqual([['UNKNOWN', undefined]]);
  // Only the button records that there are none.
  const confirm = form(noDependant, 'family');
  confirm.click(t('nz.form.noRecords'));
  const none = { ...family, ...confirm.updates[0] };
  expect(none.answers.common?.dependants).toEqual([]);
  expect(statuses(none)).toEqual([['MET', '2026-11-23']]);

  // Every list and value list, nested ones included, behaves the same way.
  const lists: { key: string; keys: Key[]; field: NzField }[] = [];
  const walk = (key: string, fields: NzField[], keys: Key[]) => {
    for (const field of fields) {
      if (field.type === 'list' || field.type === 'numbers')
        lists.push({ key, keys: [...keys, field.name], field });
      if (field.type === 'group')
        walk(key, field.fields, [...keys, field.name]);
      if (field.type === 'list')
        walk(key, field.fields, [...keys, field.name, 0]);
    }
  };
  for (const { key, sections } of nzStepDefinitions)
    for (const section of sections) walk(key, section.fields, section.path);
  const checked: string[] = [];
  for (const { key, keys, field } of lists) {
    const row = field.type === 'list' ? {} : null;
    // Reach the branches that contain these lists before testing their removal.
    const answersWithRow = setIn(
      { family: { investment: { route: 'business' } } },
      keys,
      [row],
    ) as NzDraft['answers'];
    if (field.name === 'includedFamilyDaysInTwoYears')
      Object.assign(getIn(answersWithRow, keys.slice(0, -1)) as object, {
        otherCommitments: ['base'],
      });
    const draft: NzDraft = {
      ...createBlank(),
      answers: answersWithRow,
    };
    const page = form(draft, key);
    const id = ['nz', ...keys].join('-');
    const text =
      field.type === 'list'
        ? removeLabel(field.label)
        : `${t('nz.form.remove')} · ${t('nz.form.value').replace('{n}', '1')}`;
    const scope = field.type === 'list' ? page.nodes : flat([page.byId(id)!]);
    const button = scope.find((n) => n.type === 'button' && n.text === text);
    (button!.props.onClick as Handler)({});
    const answers = page.updates[0].answers;
    expect(getIn(answers, keys), id).toBeUndefined();
    checked.push(id);
  }
  expect(checked).toEqual(
    expect.arrayContaining([
      'nz-trips',
      'nz-common-dependants',
      'nz-common-dependants-0-prvApplication-trips',
      'nz-common-convictions',
      'nz-common-residenceFiling-dependentChildrenUnlawfullyInNz',
      'nz-common-evidence-police',
      'nz-family-parent-sponsors',
      'nz-family-parent-incomePeriods',
      'nz-resident-prv-includedFamilyDaysInTwoYears',
      'nz-family-investment-business-experience',
    ]),
  );
});

test('clearing an English method drops its hidden answers so the group can be left blank', () => {
  const draft = residentDraft(['smc', 'parent']);
  const english = form(
    withAnswers(draft, {
      common: { english: { method: 'test', test: 'ielts', score: 7 } },
    }),
    'english',
  );
  // The top-level English group explains that it can be left blank.
  expect(english.nodes.some((n) => n.text === t('nz.form.optionalGroup'))).toBe(
    true,
  );
  english.change('nz-common-english-method', '');
  const cleared = {
    ...draft,
    ...english.updates[0],
    step: stepIndex('english'),
  };
  expect(cleared.answers.common?.english ?? {}).toEqual({});
  expect(nz.validateStep(cleared)).toEqual({});

  const parent = form(
    withAnswers(draft, {
      family: {
        parent: {
          applicantEnglish: { method: 'test', type: 'ielts', overall: 5 },
        },
      },
    }),
    'parent',
  );
  parent.change('nz-family-parent-applicantEnglish-method', '');
  const parentCleared = {
    ...draft,
    ...parent.updates[0],
    step: stepIndex('parent'),
  };
  expect(parentCleared.answers.family?.parent).not.toHaveProperty(
    'applicantEnglish',
  );
  expect(nz.validateStep(parentCleared)).toEqual({});

  const family = form(
    withAnswers(draft, {
      common: {
        ...draft.answers.common,
        dependants: [{ english: { method: 'test', test: 'ielts', score: 6 } }],
      },
    }),
    'family',
  );
  family.change('nz-common-dependants-0-english-method', '');
  expect(family.updates[0].answers?.common?.dependants).toEqual([{}]);

  // Answers left hidden by an older draft do not block the step either.
  expect(
    nz.validateStep({
      ...withAnswers(draft, {
        common: { english: { test: 'ielts', score: 7 } },
      }),
      step: stepIndex('english'),
    }),
  ).toEqual({});
});

test('the PRV base commitment can confirm that no family members are included', () => {
  const draft = withAnswers(residentDraft(['prv']), {
    travelConditionsEnd: '2027-01-01',
    trips: [{ departed: '2025-01-01', returned: '2025-09-01' }],
  });
  const base = (days?: number[]) =>
    withAnswers(draft, {
      resident: {
        ...draft.answers.resident,
        prv: {
          ...prv,
          otherCommitments: ['base'],
          qualifyingEmploymentMonthsInTwoYears: 9,
          ...(days && { includedFamilyDaysInTwoYears: days }),
        },
      },
    });
  const id = 'nz-resident-prv-includedFamilyDaysInTwoYears';
  const unanswered = form(base(), 'prv');
  unanswered.click(t('nz.form.noRecords'), id);
  const none = {
    ...base(),
    ...unanswered.updates[0],
    step: stepIndex('prv'),
  };
  expect(none.answers.resident?.prv?.includedFamilyDaysInTwoYears).toEqual([]);
  expect(nz.validateStep(none)).toEqual({});

  const confirmed = form(none, 'prv');
  expect(
    flat([confirmed.byId(id)!]).some(
      (n) => n.text === t('nz.form.emptyConfirmed'),
    ),
  ).toBe(true);
  confirmed.click(t('nz.form.resetRecords'), id);
  expect(confirmed.updates[0].answers?.resident?.prv).not.toHaveProperty(
    'includedFamilyDaysInTwoYears',
  );

  expect(pathways(none)[0]).toMatchObject({ id: 'NZ-PRV', status: 'MET' });
  expect(pathways(base())[0]).toMatchObject({
    id: 'NZ-PRV',
    status: 'UNKNOWN',
  });
  // Yearly lists cannot be confirmed empty: an empty year list proves nothing.
  const sponsors = form(
    {
      ...withAnswers(draft, { family: { parent: { sponsors: [{}] } } }),
      goals: ['prv', 'parent'],
    },
    'parent',
  );
  expect(
    flat([sponsors.byId('nz-family-parent-sponsors-0-nzDaysInEachPriorYear')!])
      .filter((n) => n.type === 'button')
      .map((n) => n.text),
  ).toEqual([`${t('nz.form.addValue')} · ${t('nz.f.nzDaysInEachPriorYear')}`]);
});

test('comparison controls follow the pay conditions, model IELTS for an OET result and need a valid return date', () => {
  for (const id of [
    'NZ-P4-3',
    'NZ-P4-4',
    'NZ-P4-5',
    'NZ-P5-2',
    'NZ-P6-1',
    'NZ-P6-2',
  ])
    expect(nz.whatif.focusForRule(id, 'NZ-SMC'), id).toBe('pay');
  expect(nz.whatif.focusForRule('NZ-P4-2', 'NZ-SMC')).toBeUndefined();

  const oet = withAnswers(residentDraft(['smc']), {
    trips: [],
    common: {
      ...residentDraft(['smc']).answers.common,
      english: {
        method: 'test',
        test: 'oet',
        grades: ['C', 'C', 'C', 'C'],
        date: '2026-01-01',
        inPerson: true,
      },
    },
  });
  const initial = nz.whatif.initial(oet);
  expect(initial.englishScore).toBeUndefined();
  expect(nz.whatif.apply(oet, initial).answers).toEqual(oet.answers);
  const scored = nz.whatif.apply(oet, { ...initial, englishScore: 8 });
  expect(scored.answers.common?.english).toEqual({
    method: 'test',
    test: 'ielts',
    inPerson: true,
    date: '2026-11-23',
    score: 8,
  });
  const c3 = (draft: NzDraft) =>
    pathways(draft)[0].checks.find((check) => check.id === 'NZ-C3')?.status;
  expect([c3(oet), c3(scored)]).toEqual(['NOT_MET', 'MET']);

  const trips = withAnswers(residentDraft(['citizenship']), {
    trips: [{ departed: '2026-05-01', returned: '2026-10-15' }],
  });
  const knobs = nz.whatif.initial(trips);
  const lastReturn = (value?: string) => {
    const changed = { ...knobs, lastReturn: value };
    return nz.whatif.validate(nz.whatif.apply(trips, changed), changed);
  };
  expect(lastReturn(undefined)).toEqual({});
  expect(lastReturn('2026-02-30')).toEqual({ lastReturn: 'nz.error.date' });
  expect(lastReturn('2026-04-01')).toEqual({ lastReturn: 'nz.error.order' });
  expect(lastReturn('2026-10-01')).toEqual({});
  // Assuming no trips leaves no return date to check.
  expect(
    nz.whatif.validate(trips, {
      ...knobs,
      noTrips: true,
      lastReturn: undefined,
    }),
  ).toEqual({});

  // Partly typed numbers have no value yet.
  const updates: object[] = [];
  const controls = flat(
    expand(
      <NzWhatIfControls
        afterDraft={residentDraft(['smc'])}
        knobs={nz.whatif.initial(residentDraft(['smc']))}
        errors={{}}
        update={(patch) => updates.push(patch)}
      />,
    ),
  );
  const pay = controls.find((n) => n.props.id === 'nz-whatif-pay')!;
  (pay.props.onChange as Handler)({
    target: { value: '1e', valueAsNumber: Number.NaN },
  });
  (pay.props.onChange as Handler)({
    target: { value: '42.5', valueAsNumber: 42.5 },
  });
  expect(updates).toEqual([{ hourlyPay: undefined }, { hourlyPay: 42.5 }]);
});

test('pathways a held PRV replaces show no date', () => {
  const held = withAnswers(residentDraft(['travel', 'prv']), {
    trips: [],
    permanentResidentVisa: '2022-02-01',
  });
  const result = nz.run(held, 'zh-CN');
  for (const path of result.columns[0].pathways)
    expect(path).toMatchObject({ status: 'NOT_APPLICABLE', travelDate: null });
  const html = renderToStaticMarkup(
    <ResultView country={nz} result={result} draft={held} />,
  );
  expect(html).not.toContain(t('nz.result.earliest'));
  expect(html).not.toContain(t('result.earliest'));
});

test('fees, the levy, after-approval steps, notes and the longer travel ground are labelled apart and left out of the gaps', () => {
  const budget = [
    'NZ-P1-FEE',
    'NZ-P2-7',
    'NZ-P3-7-FEE',
    'NZ-P4-FEE',
    'NZ-P5-4',
    'NZ-P6-3',
    'NZ-P7-FEE',
    'NZ-P8-5',
    'NZ-P9-4',
    'NZ-P10-2',
    'NZ-C6-LEVY',
  ];
  const expected: Record<string, string> = {
    ...Object.fromEntries(budget.map((id) => [id, 'budget'])),
    'NZ-P3-7-OATH': 'afterApproval',
    'NZ-P9-2': 'afterApproval',
    'NZ-P9-HOME': 'information',
    // Only a direct PRV application reads the five-year criteria.
    'NZ-P7-4': 'information',
    // Being in New Zealand or a longer provision: one is enough (RV3.1).
    'NZ-P1-3': 'alternative',
    'NZ-P1-1': 'time',
    'NZ-P2-1': 'time',
    'NZ-P2-2': 'time',
    'NZ-P3-1-PRESENCE': 'time',
  };
  const all = residentDraft([
    'travel',
    'prv',
    'citizenship',
    'smc',
    'green',
    'sector',
    'partner',
    'parent',
    'investor',
    'religious',
  ]);
  const every = withAnswers(all, {
    trips: [],
    resident: { ...all.answers.resident, travel: { action: 'variation' } },
    family: { investment: { route: 'active' } },
  });
  const result = nz.run(every, 'zh-CN');
  const paths = result.columns[0].pathways;
  const checks = paths.flatMap((path) => path.checks);
  expect(
    Object.keys(expected).filter(
      (id) => !checks.some((check) => check.id === id),
    ),
  ).toEqual([]);
  for (const check of checks)
    expect(check.kind, check.id).toBe(expected[check.id] ?? 'requirement');
  for (const path of paths) {
    // Every condition is shown on its pathway with its group.
    expect(path.decidedBy, path.id).toBeUndefined();
    for (const gap of gapRules(path))
      expect(['requirement', 'time'], gap.id).toContain(gap.kind);
  }
  const citizenship = paths.find((path) => path.id === 'NZ-CITIZENSHIP')!;
  const unpaid = {
    ...citizenship,
    checks: citizenship.checks.map((check) => ({
      ...check,
      status: 'UNKNOWN' as const,
    })),
  };
  const gaps = gapRules(unpaid).map((check) => check.id);
  expect(gaps).toContain('NZ-P3-1-PRESENCE');
  for (const id of ['NZ-P3-7-FEE', 'NZ-P3-7-OATH'])
    expect(gaps).not.toContain(id);

  const html = renderToStaticMarkup(
    <ResultView country={nz} result={result} draft={every} />,
  );
  expect(html).not.toContain(t('result.otherPathways'));
  for (const kind of [
    'budget',
    'afterApproval',
    'information',
    'alternative',
    'time',
    'requirement',
  ] as const)
    expect(html).toContain(`· ${t(`country.check.${kind}`)}`);

  // First entry, the travel period and the investor residence period.
  const timing = pathways(
    withAnswers(residentDraft(['travel', 'prv']), {
      trips: [],
      resident: {
        ...every.answers.resident,
        travel: { action: 'initial' },
        prv: { ...prv, category: 'migrant-investor' },
      },
    }),
  ).flatMap((path) => path.checks);
  for (const id of ['NZ-P1-1', 'NZ-P1-1-TRAVEL', 'NZ-P2-3'])
    expect(timing.find((check) => check.id === id)?.kind, id).toBe('time');

  // Business Investor: residence criteria follow the work visa, whose own
  // criteria are shown for reference at the residence stage.
  const stage = (s: 'work' | 'residence') =>
    pathways(
      withAnswers(residentDraft(['investor']), {
        family: { investment: { route: 'business', business: { stage: s } } },
      }),
    )[0].checks;
  const kinds = (s: 'work' | 'residence') =>
    Object.fromEntries(stage(s).map((check) => [check.id, check.kind]));
  expect(kinds('work')).toMatchObject({
    'NZ-P9-3-WORK': 'requirement',
    'NZ-P9-3': 'afterApproval',
    'NZ-P9-3-OPERATIONS': 'afterApproval',
    'NZ-P9-3-ENGLISH': 'afterApproval',
  });
  expect(kinds('residence')).toMatchObject({
    'NZ-P9-3-WORK': 'information',
    'NZ-P9-3': 'requirement',
  });
});

test('the policy page lists the sources and pending details of every branch the results can show', () => {
  const rules = new Map(
    newZealandPolicy.rules['nz.current-law'].map((rule) => [rule.id, rule]),
  );
  const joint = residentDraft(['prv']).answers;
  const requests: NzFullRequest[] = [
    // Pre-reform SMC invitation, dairy-worker character exception, border filing.
    {
      simulationDate: '2026-11-23',
      resident: {
        travel: { action: 'subsequent', filipinoDairyExceptionClaimed: true },
      },
      skilled: { smc: { invitedOn: '2025-11-01' } },
      common: { residenceFiling: { atImmigrationControlArea: true } },
    },
    // A joint PRV whose common date cannot be confirmed.
    {
      ...joint,
      simulationDate: '2026-11-23',
      firstArrival: '2025-11-01',
      residentVisa: { granted: '2025-11-01', category: 'general' },
      trips: [],
      resident: {
        prv,
        travel: {
          currentlyInNz: true,
          restrictedEntry: false,
          firstEntryClass: 'standard',
        },
      },
      common: {
        ...joint.common,
        dependants: [
          {
            relation: 'child',
            dateOfBirth: '2012-01-01',
            relocationAuthority: 'right-evidenced',
            single: true,
            hasOwnChildren: false,
            financiallyDependent: true,
            identityDocuments: true,
            character: 'clear',
            prvApplication: {
              firstArrival: '2025-11-01',
              residentVisa: { granted: '2025-11-01', category: 'general' },
              trips: [],
              linkedToJointPrincipal: true,
              travel: { currentlyInNz: true, restrictedEntry: false },
              prv: { ...prv, role: 'linked' },
            },
          },
        ],
      },
    },
    { ...joint, trips: [], simulationDate: '2026-11-23' },
  ];
  const missing: string[] = [];
  for (const request of requests)
    for (const path of evaluateNewZealandFull(request).columns[0].pathways)
      for (const check of path.checks) {
        if (/^NZ-P2-(PARTNER|CHILD)-\d+$/.test(check.id)) continue;
        const rule = rules.get(check.id);
        for (const source of check.sources)
          if (
            !rule?.sources.some(
              (known) =>
                known.srcId === source.srcId &&
                known.locator === source.locator,
            ) ||
            !(source.srcId in newZealandPolicy.sourceUrls)
          )
            missing.push(`${check.id} ${source.srcId} ${source.locator}`);
        for (const pd of check.pendingDetails ?? [])
          if (!rule?.pendingDetails.includes(pd))
            missing.push(`${check.id} ${pd}`);
      }
  expect(missing).toEqual([]);
  // The branches named in review94-1.
  expect(rules.get('NZ-P4-1')?.pendingDetails).toContain('PD-226');
  expect(rules.get('NZ-C2')?.pendingDetails).toContain('PD-221');
  expect(rules.get('NZ-P2-JOINT-DATE')?.pendingDetails).toContain('PD-222');
  expect(rules.get('NZ-FAMILY-FILING')?.sources.map((s) => s.srcId)).toContain(
    'SRC-252',
  );
});

test('answers that contradict an earlier step are flagged on the later question', () => {
  const draft = residentDraft(['prv', 'religious']);
  const filing = (residenceFiling: object, prvAnswers = {}) =>
    nz.validateStep({
      ...withAnswers(draft, {
        resident: {
          ...draft.answers.resident,
          prv: { ...prv, ...prvAnswers },
        },
        common: {
          ...draft.answers.common,
          residenceFiling: {
            ...draft.answers.common!.residenceFiling,
            ...residenceFiling,
          },
        },
      }),
      step: stepIndex('filing'),
    });
  expect(filing({ filingFromOverseas: false })).toEqual({});
  expect(filing({ filingFromOverseas: true })).toEqual({
    'nz-common-residenceFiling-filingFromOverseas': 'nz.error.overseasConflict',
  });
  expect(filing({}, { deportationLiability: 'liable' })).toEqual({
    'nz-common-residenceFiling-statutoryBar': 'nz.error.deportationConflict',
  });
  expect(
    filing(
      { statutoryBar: 'liable-for-deportation' },
      { deportationLiability: 'none' },
    ),
  ).toEqual({
    'nz-common-residenceFiling-statutoryBar': 'nz.error.deportationConflict',
  });
  expect(
    filing(
      { statutoryBar: 'liable-for-deportation' },
      { deportationLiability: 'liable' },
    ),
  ).toEqual({});

  const religious = (inNz: boolean) =>
    nz.validateStep({
      ...withAnswers(draft, { family: { religious: { inNz } } }),
      step: stepIndex('religious'),
    });
  expect(religious(true)).toEqual({});
  expect(religious(false)).toEqual({
    'nz-family-religious-inNz': 'nz.error.inNzConflict',
  });
  // Hidden steps are not compared.
  expect(
    nz.validateStep({
      ...withAnswers(draft, {
        family: { religious: { inNz: false } },
      }),
      goals: ['religious'],
      step: stepIndex('religious'),
    }),
  ).toEqual({});
  const shared = withAnswers(draft, { family: { religious: { inNz: false } } });
  expect(nz.decodeDraft(shared)).toBeUndefined();
});

test('the visa held when applying must agree with the religious and investor visa answers', () => {
  const visaError = {
    'nz-common-residenceFiling-currentVisa': 'nz.error.visaConflict',
  };
  const filing = (
    goals: NzDraft['goals'],
    family: object,
    currentVisa?: string,
  ) => {
    const draft = residentDraft(goals);
    return withAnswers(draft, {
      family,
      common: {
        ...draft.answers.common,
        residenceFiling: {
          ...draft.answers.common!.residenceFiling,
          currentVisa,
        },
      },
    });
  };
  const check = (draft: NzDraft) =>
    nz.validateStep({ ...draft, step: stepIndex('filing') });
  const religious = (holdsQualifyingWorkVisa: boolean, visa?: string) =>
    filing(
      ['religious'],
      { religious: { inNz: true, holdsQualifyingWorkVisa } },
      visa,
    );
  // A named visa decides the check, so a different flag would be ignored.
  expect(check(religious(false, 'religious-work'))).toEqual(visaError);
  expect(check(religious(true, 'critical-purpose-work'))).toEqual(visaError);
  expect(check(religious(true, 'none'))).toEqual(visaError);
  expect(check(religious(true, 'religious-work'))).toEqual({});
  expect(check(religious(false, 'critical-purpose-work'))).toEqual({});
  // A general work visa, other or no answer leaves the flag to decide.
  expect(check(religious(true, 'work'))).toEqual({});
  expect(check(religious(false, 'other'))).toEqual({});
  expect(check(religious(true))).toEqual({});

  const investor = (holdsBusinessInvestorWorkVisa: boolean, visa: string) =>
    filing(
      ['investor'],
      {
        investment: {
          route: 'business',
          business: { holdsBusinessInvestorWorkVisa },
        },
      },
      visa,
    );
  expect(check(investor(false, 'business-investor-work'))).toEqual(visaError);
  expect(check(investor(true, 'religious-work'))).toEqual(visaError);
  expect(check(investor(true, 'business-investor-work'))).toEqual({});
  // Answers on a step the goals hide are not compared.
  expect(
    check({ ...investor(false, 'business-investor-work'), goals: ['smc'] }),
  ).toEqual({});
  expect(nz.decodeDraft(religious(false, 'religious-work'))).toBeUndefined();
});

test('a required income list cannot be empty, including in a shared link', () => {
  const draft = withAnswers(residentDraft(['parent']), {
    family: {
      parent: {
        incomePeriods: [{ from: '2025-01-01', irdIncomePerSponsor: [] }],
      },
    },
  });
  expect(nz.validateStep({ ...draft, step: stepIndex('parent') })).toEqual({
    'nz-family-parent-incomePeriods-0-irdIncomePerSponsor': 'nz.form.required',
  });
  expect(decodeDraft(nz, encodeDraft(nz, draft))).toBeUndefined();
});

test('required value lists are marked, list help is announced and invalid lists are flagged', () => {
  const draft = withAnswers(residentDraft(['parent', 'prv']), {
    trips: [],
    family: { parent: { incomePeriods: [{ from: '2025-01-01' }] } },
  });
  const id = 'nz-family-parent-incomePeriods-0-irdIncomePerSponsor';
  const parent = form(draft, 'parent', { [id]: 'nz.form.required' });
  const fieldset = parent.byId(id)!;
  expect(fieldset.props['aria-invalid']).toBe(true);
  expect(fieldset.children.find((n) => n.type === 'legend')?.text).toBe(
    `${t('nz.f.irdIncomePerSponsor')} *`,
  );
  const history = form(draft, 'history');
  const trips = history.nodes.find(
    (n) =>
      n.type === 'fieldset' &&
      n.children.some((child) => child.props.id === 'nz-trips-hint'),
  );
  expect(trips?.props['aria-describedby']).toBe('nz-trips-hint');
});

test('citizenship alone skips residence filing, health and family questions it does not use', () => {
  const steps = (goals: NzDraft['goals']) =>
    nzSteps({ goals }).map(({ step }) => nzStepDefinitions[step].key);
  expect(steps(['citizenship'])).toEqual([
    'basics',
    'history',
    'travel',
    'prv',
    'citizenship',
    'filing',
  ]);
  expect(steps(['citizenship', 'prv'])).toContain('family');
  const draft = withAnswers(residentDraft(['citizenship']), {
    trips: [{ departed: '2026-05-01', returned: '2026-10-15' }],
  });
  const filing = form(draft, 'filing');
  expect(filing.ids).toContain('nz-common-requiredFeePaid');
  for (const hidden of [
    'nz-common-residenceFiling-currentVisa',
    'nz-common-residenceFiling-filingFromOverseas',
    'nz-common-identityDocuments',
    'nz-common-levyBasis',
  ])
    expect(filing.ids).not.toContain(hidden);
  expect(form({ ...draft, goals: ['prv'] }, 'filing').ids).toContain(
    'nz-common-residenceFiling-currentVisa',
  );

  const active = nz.activeAnswers!(draft).answers.common;
  expect(active).toEqual({ requiredFeePaid: true });
  // The hidden answers cannot change the citizenship result.
  const other = withAnswers(draft, {
    common: {
      ...draft.answers.common,
      character: 'statutory-bar',
      dependants: [{ relation: 'partner' }],
      residenceFiling: {
        filingFromOverseas: true,
        statutoryBar: 'section-150',
      },
    },
  });
  expect(pathways(other)).toEqual(pathways(draft));
});

test('the principal is asked only English questions read for the principal', () => {
  const draft = withAnswers(residentDraft(['smc']), {
    common: { dependants: [{}] },
  });
  const english = form(draft, 'english');
  expect(english.ids).toContain('nz-common-testSpecificallyRequested');
  for (const id of ['religiousEnglishBackground', 'registeredForSmc', 'esol'])
    expect(english.ids).not.toContain(`nz-common-${id}`);
  const family = form(draft, 'family');
  for (const id of ['religiousEnglishBackground', 'registeredForSmc', 'esol'])
    expect(family.ids).toContain(`nz-common-dependants-0-${id}`);

  // Only the skilled pathways read the principal's English evidence here; the
  // family pathways ask for it on their own step.
  expect(english.ids).toContain('nz-common-english-method');
  for (const goal of nzGoalGroups.family) {
    const familyOnly = withAnswers(residentDraft([goal]), {
      common: { english: { method: 'none' } },
    });
    const step = form(familyOnly, 'english');
    expect(step.ids, goal).toContain('nz-common-testSpecificallyRequested');
    expect(step.ids, goal).not.toContain('nz-common-english-method');
    expect(
      step.nodes.some((n) => n.text === t('nz.form.optionalGroup')),
      goal,
    ).toBe(false);
    expect(
      nz.activeAnswers!(familyOnly).answers.common?.english,
      goal,
    ).toBeUndefined();
  }

  // A principal cannot replace English evidence with prepaid ESOL.
  const options = (key: string, id: string, answers: object) =>
    form(
      withAnswers(residentDraft(['investor', 'religious', 'parent']), answers),
      key,
    )
      .byId(id)!
      .children.map((n) => n.props.value);
  expect(
    options(
      'investor',
      'nz-family-investment-business-principalEnglish-method',
      {
        family: { investment: { route: 'business' } },
      },
    ),
  ).not.toContain('esol-paid');
  expect(
    options('religious', 'nz-family-religious-principalEnglish-method', {}),
  ).not.toContain('esol-paid');
  expect(
    options('parent', 'nz-family-parent-applicantEnglish-method', {}),
  ).toContain('esol-paid');
});

test('occupation codes are saved without surrounding spaces', () => {
  const job = form(residentDraft(['smc']), 'job');
  job.change('nz-skilled-job-occupationCode', ' 261313 ');
  expect(job.updates[0].answers?.skilled?.job?.occupationCode).toBe('261313');
});

test('task 161 Australian PRV questions share their scope with engine input and links', () => {
  const original = residentDraft(['prv']);
  const prefix = 'nz-resident-prv-';
  expect(
    form(original, 'prv').byId(prefix + 'australianPrvBasis'),
  ).toBeDefined();
  expect(
    form(original, 'prv').byId(prefix + 'australianPrvGrantedOn'),
  ).toBeUndefined();
  const draft: NzDraft = {
    ...original,
    answers: {
      ...original.answers,
      resident: {
        ...original.answers.resident,
        prv: {
          ...prv,
          australianPrvBasis: 'on-arrival',
          australianPrvGrantedOn: '2024-10-01',
          australianPrvVerifiedOn: '2026-11-23',
          australianPrvLapsedOn: '2026-11-03',
          firstAustralianPrvVisaOn: '2020-01-01',
        },
      },
    },
  };
  expect(
    form(draft, 'prv').byId(prefix + 'australianPrvGrantedOn'),
  ).toBeDefined();
  expect(
    decodeDraft(nz, encodeDraft(nz, draft))?.answers.resident?.prv,
  ).toEqual(draft.answers.resident?.prv);
  const dateProbe = withAnswers(draft, {
    trips: [{ departed: '2026-11-03' }],
  });
  for (const [date, holding] of [
    ['2026-11-22', 'MET'],
    ['2026-11-23', 'MET'],
    ['2026-11-24', 'MET'],
  ]) {
    const changedDate = nz.whatif.apply(dateProbe, {
      ...nz.whatif.initial(dateProbe),
      date,
    });
    const shared = decodeDraft(nz, encodeDraft(nz, changedDate))!;
    expect(shared.simulationDate).toBe(date);
    expect(shared.answers.resident?.prv).toEqual(draft.answers.resident?.prv);
    expect(
      pathways(shared)[0].checks.find(({ id }) => id === 'NZ-P2-1')?.status,
    ).toBe(holding);
  }

  const edited = form(draft, 'prv');
  edited.change(prefix + 'australianPrvBasis', 'other');
  const hidden = { ...draft, ...edited.updates[0] };
  expect(
    form(hidden, 'prv').byId(prefix + 'australianPrvGrantedOn'),
  ).toBeUndefined();
  expect(readStoredDraft(nz, hidden)?.answers).toEqual(hidden.answers);
  expect(
    decodeDraft(nz, encodeDraft(nz, hidden))?.answers.resident?.prv,
  ).toEqual(prv);

  for (const inactive of [
    { ...draft, goals: ['citizenship'] as NzDraft['goals'] },
    {
      ...draft,
      answers: { ...draft.answers, permanentResidentVisa: '2025-01-01' },
    },
    {
      ...draft,
      answers: {
        ...draft.answers,
        resident: {
          ...draft.answers.resident,
          prv: { ...draft.answers.resident!.prv!, role: 'linked' as const },
        },
      },
    },
  ]) {
    expect(
      form(inactive, 'prv').byId(prefix + 'australianPrvBasis'),
    ).toBeUndefined();
    expect(
      decodeDraft(nz, encodeDraft(nz, inactive))?.answers.resident?.prv,
    ).not.toHaveProperty('australianPrvBasis');
  }
  for (const invalid of ['', 'unknown']) {
    const malformed = structuredClone(draft);
    Object.assign(malformed.answers.resident!.prv!, {
      australianPrvBasis: invalid,
    });
    expect(nz.decodeDraft(malformed)).toBeUndefined();
    expect(decodeDraft(nz, encodeDraft(nz, malformed))).toBeUndefined();
  }
});

// Task 224: every variation depends on the Australian basis, for whether
// the visa is still valid (RV3.1; SRC-575), how a partner or secondment
// variation reads permanent residence (RV3.20.5, RV3.20.10) and when the
// Australian variation starts (RV3.20.1), so it is asked under the travel
// goal alone too.
test('task 224 asks the Australian basis for every variation under the travel goal alone', () => {
  const prefix = 'nz-resident-prv-';
  const australian = {
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    australianPrvVerifiedOn: '2026-11-23',
  } as const;
  const evidence = { ...prv, ...australian };
  const travelling = (travel: object) => {
    const draft = residentDraft(['travel']);
    return withAnswers(draft, {
      resident: {
        ...draft.answers.resident,
        travel: { ...draft.answers.resident!.travel, ...travel },
        prv: evidence,
      },
    });
  };
  for (const variationBasis of [
    'ordinary',
    'partner',
    'secondment',
    'australian',
  ]) {
    const draft = travelling({ action: 'variation', variationBasis });
    for (const id of ['australianPrvBasis', 'australianPrvGrantedOn'])
      expect(
        form(draft, 'prv').byId(prefix + id),
        variationBasis,
      ).toBeDefined();
    // Kept for the engine, a stored draft and a link.
    for (const kept of [
      nzRequest(draft, 'zh-CN').resident?.prv,
      readStoredDraft(nz, draft)?.answers.resident?.prv,
      decodeDraft(nz, encodeDraft(nz, draft))?.answers.resident?.prv,
    ])
      expect(kept, variationBasis).toMatchObject(australian);
  }
  // Not asked, nor sent, for other travel.
  for (const travel of [
    { action: 'initial' },
    { action: 'subsequent', variationBasis: 'partner' },
  ]) {
    const draft = travelling(travel);
    expect(
      form(draft, 'prv').byId(prefix + 'australianPrvBasis'),
      JSON.stringify(travel),
    ).toBeUndefined();
    expect(
      decodeDraft(nz, encodeDraft(nz, draft))?.answers.resident?.prv,
    ).not.toHaveProperty('australianPrvBasis');
  }
});

// Task 224: an older travel-only draft never asked the Australian basis.
// It still reads, and only where that basis decides the partner variation
// is the result open (PD-545).
test('task 224 keeps an older travel-only partner variation readable, open only where the unconfirmed basis decides it', () => {
  const draft = residentDraft(['travel']);
  // Overseas for most of the last two years, with written support.
  const legacy = withAnswers(draft, {
    travelConditionsEnd: '2027-06-01',
    trips: [
      { departed: '2024-11-01', returned: '2025-11-01' },
      { departed: '2025-11-05', returned: '2026-11-01' },
      { departed: '2026-11-10' },
    ],
    resident: {
      ...draft.answers.resident,
      travel: {
        ...draft.answers.resident!.travel,
        currentlyInNz: false,
        action: 'variation',
        variationBasis: 'partner',
        nzCitizenPartnerSupportsInWriting: true,
        sameOngoingSponsoredPartnership: true,
        conditionsCompliedWithToDate: true,
      },
      prv: { ...prv, australianPrvBasis: undefined },
    },
  });
  const longer = (input: NzDraft) =>
    pathways(input)
      .find(({ id }) => id === 'NZ-TRAVEL')!
      .checks.find(({ id }) => id === 'NZ-P1-3')!;
  const encoded = encodeDraft(nz, legacy);
  for (const input of [
    legacy,
    readStoredDraft(nz, legacy)!,
    decodeDraft(nz, encoded)!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ]) {
    expect(input.completed).toBe(true);
    expect(longer(input)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: expect.arrayContaining(['PD-545']),
    });
  }
  // Answering the question settles it on the general assessment.
  const answered = withAnswers(legacy, {
    resident: { ...legacy.answers.resident, prv },
  });
  expect(longer(answered).status).toBe('MET');
  expect(longer(answered).pendingDetails ?? []).not.toContain('PD-545');
  // Without written support the provision cannot apply on any basis.
  const unsupported = withAnswers(legacy, {
    resident: {
      ...legacy.answers.resident,
      travel: {
        ...legacy.answers.resident!.travel,
        nzCitizenPartnerSupportsInWriting: false,
      },
    },
  });
  expect(longer(unsupported).status).toBe('NOT_MET');
  expect(longer(unsupported).pendingDetails ?? []).not.toContain('PD-545');
});

// Task 224 (Codex review224-5, problem 2): an entered actual lapse with the
// holder overseas since settles that the visa issued on arrival can no
// longer be varied, without a verified date (RV3.1; SRC-575), saved or
// shared; the verified-date hint says so.
test('task 224 refuses a variation after an entered lapse while still away', () => {
  const draft = residentDraft(['travel']);
  const away: NzDraft = {
    ...draft,
    simulationDate: '2027-05-29',
    answers: {
      ...draft.answers,
      firstArrival: '2026-10-01',
      residentVisa: { granted: '2026-10-01', category: 'general' },
      travelConditionsEnd: '2028-10-01',
      trips: [{ departed: '2027-05-10' }],
      resident: {
        ...draft.answers.resident,
        travel: {
          ...draft.answers.resident!.travel,
          currentlyInNz: false,
          action: 'variation',
          variationBasis: 'australian',
          previouslyUsedAustralianVariation: false,
          conditionsCompliedWithToDate: true,
        },
        prv: {
          ...prv,
          australianPrvBasis: 'on-arrival',
          australianPrvGrantedOn: '2026-10-01',
          firstAustralianPrvVisaOn: '2026-10-01',
          australianPrvLapsedOn: '2027-05-10',
        },
      },
    },
  };
  const encoded = encodeDraft(nz, away);
  for (const input of [
    away,
    readStoredDraft(nz, away)!,
    linkedResultDraft(nz, '#s=' + encoded, 'comparison')!.draft!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ]) {
    const checks = pathways(input).find(({ id }) => id === 'NZ-TRAVEL')!.checks;
    expect(checks.find(({ id }) => id === 'NZ-P1-2')!.status).toBe('NOT_MET');
    const longer = checks.find(({ id }) => id === 'NZ-P1-3')!;
    expect(longer.status).toBe('NOT_MET');
    expect(longer.explanation).not.toContain('返境时另获');
  }
  expect(t('nz.h.australianPrvVerifiedOn')).toBe(
    '填写能确认这张签证从获批起一直有效至该日、或已于所填日期失效的最后一天。已填实际失效日、且行程显示此后一直在境外时，变更旅行条件即按该失效日判断签证已失效；永居的持签期与宽限仍须核实到该失效日。',
  );
  expect(t('nz.h.australianPrvVerifiedOn', 'en')).toBe(
    'Enter the last date for which you can verify that this visa remained valid from grant, or that it had lapsed on the date you enter below. If you enter the actual lapse date and the travel record shows you have been overseas since, a variation of travel conditions treats the visa as lapsed on that date; for a permanent resident visa, the holding and grace periods still need the record verified to that date.',
  );
});

// Task 224 (Codex review224-5, problem 1): the verified days count in a
// portion that runs past the last verified day (RV3.5.1; RV1.15.5), saved or
// shared.
test('task 224 counts the verified days in a portion that runs past the verified day', () => {
  const draft = residentDraft(['travel']);
  const arrival: NzDraft = {
    ...draft,
    simulationDate: '2027-05-29',
    answers: {
      ...draft.answers,
      travelConditionsEnd: '2022-01-01',
      trips: [{ departed: '2021-01-01', returned: '2026-10-01' }],
      resident: {
        ...draft.answers.resident,
        travel: {
          ...draft.answers.resident!.travel,
          action: 'variation',
          variationBasis: 'ordinary',
          conditionsCompliedWithToDate: true,
        },
        prv: {
          ...prv,
          australianPrvBasis: 'on-arrival',
          australianPrvGrantedOn: '2026-10-01',
          australianPrvVerifiedOn: '2027-04-30',
        },
      },
    },
  };
  const encoded = encodeDraft(nz, arrival);
  for (const input of [
    arrival,
    readStoredDraft(nz, arrival)!,
    linkedResultDraft(nz, '#s=' + encoded, 'comparison')!.draft!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ])
    expect(
      pathways(input)
        .find(({ id }) => id === 'NZ-TRAVEL')!
        .checks.find(({ id }) => id === 'NZ-P1-3'),
    ).toMatchObject({
      status: 'MET',
      explanation: '在境天数支持 12 个月（RV3.5.1）。',
    });
});

// Task 224 (Codex review224-4, risk 2): an older travel-only partner draft
// that never asked the Australian basis gets the 12 months both readings
// give, without PD-545 (RV3.20.5).
test('task 224 lists no PD-545 for an older partner draft where both readings give 12 months', () => {
  const draft = residentDraft(['travel']);
  const legacy = withAnswers(draft, {
    travelConditionsEnd: '2028-01-01',
    trips: [],
    resident: {
      ...draft.answers.resident,
      travel: {
        ...draft.answers.resident!.travel,
        action: 'variation',
        variationBasis: 'partner',
        nzCitizenPartnerSupportsInWriting: true,
        sameOngoingSponsoredPartnership: true,
        genuineCohabitationMonths: 6,
        conditionsCompliedWithToDate: true,
      },
      prv: { ...prv, australianPrvBasis: undefined },
    },
  });
  const encoded = encodeDraft(nz, legacy);
  for (const input of [
    legacy,
    readStoredDraft(nz, legacy)!,
    linkedResultDraft(nz, '#s=' + encoded, 'comparison')!.draft!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ]) {
    const longer = pathways(input)
      .find(({ id }) => id === 'NZ-TRAVEL')!
      .checks.find(({ id }) => id === 'NZ-P1-3')!;
    expect(longer).toMatchObject({
      status: 'MET',
      explanation: '在境天数支持 12 个月（RV3.5.1）。',
    });
    expect(longer.pendingDetails ?? []).not.toContain('PD-545');
  }
});

// Task 224 (Codex review224-4, problem 2): the RV4 re-application reads the
// partnership the earlier visa was granted on (SRC-230 RV4.20.1), so a hidden
// answer that the current visa was issued on arrival leaves it in place; it
// is dropped only for a variation, where that answer is asked.
test('task 224 keeps the sponsored partnership answer for a further resident visa under RV4', () => {
  const draft = residentDraft(['travel']);
  const rv4 = withAnswers(draft, {
    travelConditionsEnd: '2024-01-01',
    trips: [{ departed: '2023-06-01', returned: '2024-06-01' }],
    resident: {
      ...draft.answers.resident,
      travel: {
        ...draft.answers.resident!.travel,
        action: 'subsequent',
        variationBasis: 'partner',
        nzCitizenPartnerSupportsInWriting: true,
        sameOngoingSponsoredPartnership: true,
        genuineCohabitationMonths: 8,
        conditionsCompliedWithToDate: true,
      },
      // Answered earlier for a variation, now hidden.
      prv: { ...prv, australianPrvBasis: 'on-arrival' },
    },
  });
  expect(
    nzRequest(rv4, 'zh-CN').resident?.travel?.sameOngoingSponsoredPartnership,
  ).toBe(true);
  expect(form(rv4, 'travel').ids).toContain(
    'nz-resident-travel-sameOngoingSponsoredPartnership',
  );
  const encoded = encodeDraft(nz, rv4);
  for (const input of [
    rv4,
    readStoredDraft(nz, rv4)!,
    linkedResultDraft(nz, '#s=' + encoded, 'comparison')!.draft!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ]) {
    expect(
      input.answers.resident?.travel?.sameOngoingSponsoredPartnership,
    ).toBe(true);
    expect(
      pathways(input)
        .find(({ id }) => id === 'NZ-TRAVEL')!
        .checks.find(({ id }) => id === 'NZ-P1-4')!.status,
    ).toBe('MET');
  }
});

// Task 224 (Codex review224-4, problem 1): the verified days on the current
// visa issued on arrival count in a portion that starts before its grant
// (RV3.5.1; RV1.15.5), saved or shared.
test('task 224 counts the verified days from the current grant in an earlier-starting portion', () => {
  const draft = residentDraft(['travel']);
  const arrival: NzDraft = {
    ...draft,
    simulationDate: '2027-05-29',
    answers: {
      ...draft.answers,
      travelConditionsEnd: '2022-01-01',
      trips: [{ departed: '2021-01-01', returned: '2026-10-01' }],
      resident: {
        ...draft.answers.resident,
        travel: {
          ...draft.answers.resident!.travel,
          action: 'variation',
          variationBasis: 'ordinary',
          conditionsCompliedWithToDate: true,
        },
        prv: {
          ...prv,
          australianPrvBasis: 'on-arrival',
          australianPrvGrantedOn: '2026-10-01',
          australianPrvVerifiedOn: '2027-05-29',
        },
      },
    },
  };
  const encoded = encodeDraft(nz, arrival);
  for (const input of [
    arrival,
    readStoredDraft(nz, arrival)!,
    linkedResultDraft(nz, '#s=' + encoded, 'comparison')!.draft!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ])
    expect(
      pathways(input)
        .find(({ id }) => id === 'NZ-TRAVEL')!
        .checks.find(({ id }) => id === 'NZ-P1-3'),
    ).toMatchObject({
      status: 'MET',
      explanation: '在境天数支持 12 个月（RV3.5.1）。',
    });
});

// Task 224 (Codex review224-3, problem 1): one 12-month portion with 184
// resident days meets RV3.5.1, so a recent verified visa issued on arrival
// gives the ordinary 12 months, saved or shared.
test('task 224 gives the ordinary 12 months from one verified portion', () => {
  const draft = residentDraft(['travel']);
  const arrival: NzDraft = {
    ...draft,
    simulationDate: '2027-05-29',
    answers: {
      ...draft.answers,
      residentVisa: undefined,
      firstArrival: '2026-05-01',
      trips: [],
      resident: {
        ...draft.answers.resident,
        travel: {
          ...draft.answers.resident!.travel,
          action: 'variation',
          variationBasis: 'ordinary',
          conditionsCompliedWithToDate: true,
        },
        prv: {
          ...prv,
          australianPrvBasis: 'on-arrival',
          australianPrvGrantedOn: '2026-05-01',
          australianPrvVerifiedOn: '2027-05-29',
        },
      },
    },
  };
  const encoded = encodeDraft(nz, arrival);
  for (const input of [
    arrival,
    readStoredDraft(nz, arrival)!,
    linkedResultDraft(nz, '#s=' + encoded, 'comparison')!.draft!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ])
    expect(
      pathways(input)
        .find(({ id }) => id === 'NZ-TRAVEL')!
        .checks.find(({ id }) => id === 'NZ-P1-3'),
    ).toMatchObject({
      status: 'MET',
      explanation: '在境天数支持 12 个月（RV3.5.1）。',
    });
});

// Task 224 (Codex review224-3, problem 2): an older travel-only draft that
// never asked the Australian basis leaves the ordinary 12 months open where
// an earlier visa issued on arrival could count (RV3.5; PD-545).
test('task 224 leaves the ordinary 12 months open in an older draft where the bases differ', () => {
  const draft = residentDraft(['travel']);
  const legacy: NzDraft = {
    ...draft,
    simulationDate: '2027-05-29',
    answers: {
      ...draft.answers,
      residentVisa: { granted: '2026-10-01', category: 'general' },
      travelConditionsEnd: '2028-10-01',
      trips: [{ departed: '2021-01-01', returned: '2026-10-01' }],
      resident: {
        ...draft.answers.resident,
        travel: {
          ...draft.answers.resident!.travel,
          action: 'variation',
          variationBasis: 'ordinary',
          conditionsCompliedWithToDate: true,
        },
        prv: { ...prv, australianPrvBasis: undefined },
      },
    },
  };
  const encoded = encodeDraft(nz, legacy);
  for (const input of [
    legacy,
    readStoredDraft(nz, legacy)!,
    linkedResultDraft(nz, '#s=' + encoded, 'comparison')!.draft!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ])
    expect(
      pathways(input)
        .find(({ id }) => id === 'NZ-TRAVEL')!
        .checks.find(({ id }) => id === 'NZ-P1-3'),
    ).toMatchObject({
      status: 'UNKNOWN',
      explanation: expect.stringContaining(
        '所依据的居民签证是否凭澳大利亚身份到埠获发尚未确认，可计入的居民时间因此待定。',
      ),
      pendingDetails: expect.arrayContaining(['PD-545']),
    });
});

// Task 224 (Codex review224-2, problem 1): a confirmed visa issued on arrival
// shows the resident entry (R5.30.1), so a travel-only draft with the
// resident visa question left blank is decided, saved or shared.
test('task 224 takes the resident entry from a confirmed visa issued on arrival', () => {
  const draft = residentDraft(['travel']);
  const arrival: NzDraft = {
    ...draft,
    answers: {
      ...draft.answers,
      residentVisa: undefined,
      firstArrival: '2026-10-01',
      trips: [],
      resident: {
        ...draft.answers.resident,
        travel: {
          ...draft.answers.resident!.travel,
          action: 'variation',
          variationBasis: 'australian',
          previouslyUsedAustralianVariation: false,
        },
        prv: {
          ...prv,
          australianPrvBasis: 'on-arrival',
          australianPrvGrantedOn: '2026-10-01',
          firstAustralianPrvVisaOn: '2026-10-01',
          australianPrvVerifiedOn: '2026-11-23',
        },
      },
    },
  };
  expect(
    nzSteps(arrival).every(
      ({ step }) => !Object.keys(nzStepErrors(arrival, step)).length,
    ),
  ).toBe(true);
  const encoded = encodeDraft(nz, arrival);
  for (const input of [
    arrival,
    readStoredDraft(nz, arrival)!,
    linkedResultDraft(nz, '#s=' + encoded, 'comparison')!.draft!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ]) {
    expect(input.answers.residentVisa).toBeUndefined();
    const path = pathways(input).find(({ id }) => id === 'NZ-TRAVEL')!;
    expect(path.checks.find(({ id }) => id === 'NZ-P1-1')).toMatchObject({
      status: 'MET',
      explanation:
        '凭澳大利亚身份到埠获发居民签证，即在 2026-10-01 以居民身份入境。',
    });
    expect(path.status).toBe('MET');
  }
});

// Task 224 (Codex review224-1, problem 4): an older travel-only draft that
// never asked the Australian basis keeps the 24 months both bases give: a
// first arrival under two years ago leaves a permanent resident visa out of
// reach on any basis (RV2.5(b); RV3.20.5).
test('task 224 keeps the 24 months both bases give to an older travel-only partner variation', () => {
  const draft = residentDraft(['travel']);
  const legacy = withAnswers(draft, {
    firstArrival: '2026-10-01',
    residentVisa: { granted: '2026-10-01', category: 'general' },
    travelConditionsEnd: '2028-10-01',
    trips: [],
    resident: {
      ...draft.answers.resident,
      travel: {
        ...draft.answers.resident!.travel,
        action: 'variation',
        variationBasis: 'partner',
        nzCitizenPartnerSupportsInWriting: true,
        // A year together counts on any basis (RV3.20.5(a)(ii); review224-2).
        genuineCohabitationMonths: 12,
        conditionsCompliedWithToDate: true,
      },
      prv: { ...prv, australianPrvBasis: undefined },
    },
  });
  const encoded = encodeDraft(nz, legacy);
  for (const input of [
    legacy,
    readStoredDraft(nz, legacy)!,
    decodeDraft(nz, encoded)!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ]) {
    expect(input.answers.resident?.prv?.australianPrvBasis).toBeUndefined();
    const longer = pathways(input)
      .find(({ id }) => id === 'NZ-TRAVEL')!
      .checks.find(({ id }) => id === 'NZ-P1-3')!;
    expect(longer).toMatchObject({
      status: 'MET',
      explanation: '特别条款支持 24 个月。',
    });
    expect(longer.pendingDetails ?? []).not.toContain('PD-545');
  }
});

// Task 224 (Codex review224-2, problem 4): an older travel-only secondment
// draft after a long absence keeps the 24 months both bases give: too few
// days in New Zealand leave permanent residence out of reach either way
// (RV2.5.1; RV3.20.10).
test('task 224 keeps the 24 months both bases give to an older secondment draft after a long absence', () => {
  const draft = residentDraft(['travel']);
  const legacy = withAnswers(draft, {
    travelConditionsEnd: '2028-10-01',
    trips: [{ departed: '2024-12-01', returned: '2026-04-01' }],
    resident: {
      ...draft.answers.resident,
      travel: {
        ...draft.answers.resident!.travel,
        action: 'variation',
        variationBasis: 'secondment',
        employerConfirmsSecondmentAndResidence: true,
        totalSecondmentYears: 4,
        conditionsCompliedWithToDate: true,
      },
      prv: { ...prv, australianPrvBasis: undefined },
    },
  });
  const encoded = encodeDraft(nz, legacy);
  for (const input of [
    legacy,
    readStoredDraft(nz, legacy)!,
    decodeDraft(nz, encoded)!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
  ]) {
    const longer = pathways(input)
      .find(({ id }) => id === 'NZ-TRAVEL')!
      .checks.find(({ id }) => id === 'NZ-P1-3')!;
    expect(longer).toMatchObject({
      status: 'MET',
      explanation: '特别条款支持 24 个月。',
    });
    expect(longer.pendingDetails ?? []).not.toContain('PD-545');
  }
});

// Task 224 (Codex review224-2, problem 5): an answer that the current
// resident visa was granted on the partnership is not sent once the visa is
// confirmed as issued on arrival (RV3.20.5(a)(i)); kept locally, it returns
// if that answer changes.
test('task 224 drops the sponsored partnership answer for a visa issued on arrival', () => {
  const draft = residentDraft(['travel']);
  const partner = (australianPrvBasis: string) =>
    withAnswers(draft, {
      trips: [],
      resident: {
        ...draft.answers.resident,
        travel: {
          ...draft.answers.resident!.travel,
          action: 'variation',
          variationBasis: 'partner',
          nzCitizenPartnerSupportsInWriting: true,
          sameOngoingSponsoredPartnership: true,
          genuineCohabitationMonths: 6,
        },
        prv: { ...prv, australianPrvBasis },
      },
    });
  const arrival = partner('on-arrival');
  expect(nzRequest(arrival, 'zh-CN').resident?.travel).not.toHaveProperty(
    'sameOngoingSponsoredPartnership',
  );
  expect(
    decodeDraft(nz, encodeDraft(nz, arrival))?.answers.resident?.travel,
  ).not.toHaveProperty('sameOngoingSponsoredPartnership');
  expect(
    readStoredDraft(nz, arrival)?.answers.resident?.travel
      ?.sameOngoingSponsoredPartnership,
  ).toBe(true);
  expect(
    nzRequest(partner('other'), 'zh-CN').resident?.travel
      ?.sameOngoingSponsoredPartnership,
  ).toBe(true);
  expect(form(arrival, 'travel').ids).not.toContain(
    'nz-resident-travel-sameOngoingSponsoredPartnership',
  );
});

// Task 224 (Codex review224-1, problem 3): the latest visa issued on arrival
// cannot have been granted after the simulation date (RV3.20.1). The
// questionnaire flags it; an older completed draft or link that carries one
// still reads, without the Australian variation's 24 months.
test('task 224 flags an arrival visa granted after the simulation date and gives no 24 months for it', () => {
  const draft = residentDraft(['travel']);
  const withGrant = (australianPrvGrantedOn: string, basis = 'on-arrival') =>
    withAnswers(draft, {
      trips: [],
      travelConditionsEnd: '2027-06-01',
      resident: {
        ...draft.answers.resident,
        travel: {
          ...draft.answers.resident!.travel,
          action: 'variation',
          variationBasis: 'australian',
          previouslyUsedAustralianVariation: false,
        },
        prv: {
          ...prv,
          australianPrvBasis: basis,
          australianPrvGrantedOn,
          australianPrvVerifiedOn: '2026-11-23',
        },
      },
    });
  const id = 'nz-resident-prv-australianPrvGrantedOn';
  const later = withGrant('2026-12-01');
  expect(nzStepErrors(later, stepIndex('prv'))[id]).toBe(
    'nz.error.afterSimulation',
  );
  expect(t('nz.error.afterSimulation', 'en')).toBe(
    'This date cannot be after the simulation date.',
  );
  expect(t('nz.error.afterSimulation')).toBe('这个日期不能晚于模拟日期。');
  for (const fine of ['2026-11-23', '2026-10-01'])
    expect(nzStepErrors(withGrant(fine), stepIndex('prv'))[id]).toBeUndefined();
  // A date kept while hidden is not checked.
  expect(
    nzStepErrors(withGrant('2026-12-01', 'other'), stepIndex('prv'))[id],
  ).toBeUndefined();
  const monthsOf = (input: NzDraft) =>
    /支持 (\d+) 个月/.exec(
      pathways(input)
        .find(({ id }) => id === 'NZ-TRAVEL')!
        .checks.find(({ id }) => id === 'NZ-P1-3')!.explanation,
    )?.[1];
  const encoded = encodeDraft(nz, later);
  for (const input of [
    later,
    decodeDraft(nz, encoded)!,
    linkedResultDraft(nz, '#draft=' + encoded)!.draft!,
    linkedResultDraft(nz, '#s=' + encoded, 'comparison')!.draft!,
  ]) {
    expect(input.completed).toBe(true);
    expect(input.answers.resident?.prv?.australianPrvGrantedOn).toBe(
      '2026-12-01',
    );
    expect(monthsOf(input)).toBe('12');
  }
  // On the simulation date itself, the 24 months apply to someone first a
  // resident on it (review224-2: earlier resident time leaves them open).
  expect(
    monthsOf(
      withAnswers(withGrant('2026-11-23'), {
        firstArrival: '2026-11-23',
        residentVisa: { granted: '2026-11-23', category: 'general' },
      }),
    ),
  ).toBe('24');
});

test('task 161 accepts a recorded open trip in a completed draft and in a v1 link', () => {
  const draft = residentDraft(['prv']);
  const history = form(
    withAnswers(draft, {
      trips: [{ departed: '2026-10-03', returned: '2026-11-24' }],
    }),
    'history',
  );
  history.change('nz-trips-0-returned', '');
  const changed = {
    ...draft,
    ...history.updates[0],
    step: stepIndex('history'),
  };
  const draftV1 = Buffer.from(
    JSON.stringify({ country: 'nz', v: 1, draft: changed }),
  ).toString('base64url');
  expect(nz.validateStep(changed)).toEqual({});
  expect(changed.answers.trips).toEqual([{ departed: '2026-10-03' }]);
  for (const read of [
    readStoredDraft(nz, changed),
    decodeDraft(nz, draftV1),
    decodeDraft(nz, encodeDraft(nz, changed)),
  ]) {
    expect(read?.completed).toBe(true);
    expect(read?.answers.trips).toEqual(changed.answers.trips);
  }
  const knobs = nz.whatif.initial(changed);
  expect(knobs.lastReturn).toBeUndefined();
  expect(nz.whatif.validate(changed, knobs)).toEqual({});
  const returned = nz.whatif.apply(changed, {
    ...knobs,
    lastReturn: '2026-11-24',
  });
  expect(returned.answers.trips?.[0].returned).toBe('2026-11-24');
  expect(
    nz.whatif.apply(returned, knobs).answers.trips?.[0].returned,
  ).toBeUndefined();
});

test.each([
  ['during a completed trip', '2026-12-02', true, 'nz.warning.inNzDuringTrip'],
  ['during an ongoing trip', undefined, true, 'nz.warning.inNzDuringTrip'],
  ['on return day', '2026-11-23', false, 'nz.warning.abroadOnReturn'],
  ['after return day', '2026-11-22', false, undefined],
  ['on a compatible trip', '2026-12-02', false, undefined],
] as const)(
  'task 161 checks each location answer %s',
  (_name, returned, inNz, message) => {
    const draft = residentDraft(['prv']);
    for (const source of ['current', 'filing'] as const) {
      const input = withAnswers(draft, {
        trips: [{ departed: '2026-11-03', returned }],
        resident: {
          ...draft.answers.resident,
          travel: { currentlyInNz: source === 'current' ? inNz : undefined },
        },
        common: {
          ...draft.answers.common,
          residenceFiling: {
            ...draft.answers.common?.residenceFiling,
            filingFromOverseas: source === 'filing' ? !inNz : undefined,
          },
        },
      });
      for (const step of ['history', 'filing']) {
        const warning = form(input, step).nodes.find(
          ({ props }) => props.role === 'status',
        )?.text;
        if (message) {
          expect(warning).toContain(t(message));
          expect(warning).toContain(t('nz.warning.locationPriority'));
        } else expect(warning).toBeUndefined();
        expect(nz.validateStep({ ...input, step: stepIndex(step) })).toEqual(
          {},
        );
      }
    }
  },
);

test('task 161 reports the filing conflict while the ordinary variation still reads the filing location', () => {
  const draft = residentDraft(['travel']);
  const result = (filingFromOverseas: boolean) => {
    const input = withAnswers(draft, {
      trips: [{ departed: '2026-11-03', returned: '2026-12-02' }],
      travelConditionsEnd: '2027-01-01',
      resident: {
        ...draft.answers.resident,
        travel: {
          action: 'variation',
          variationBasis: 'ordinary',
          grantLocation: 'onshore',
          restrictedEntry: true,
        },
      },
      common: {
        ...draft.answers.common,
        residenceFiling: { filingFromOverseas },
      },
    });
    const text = form(input, 'filing').nodes.find(
      ({ props }) => props.role === 'status',
    )?.text;
    const status = pathways(input)[0].checks.find(
      ({ id }) => id === 'NZ-P1-2',
    )?.status;
    return { text, status };
  };
  expect(result(false)).toMatchObject({
    text: expect.stringContaining(t('nz.warning.inNzDuringTrip')),
    status: 'MET',
  });
  expect(result(true)).toEqual({ text: undefined, status: 'NOT_MET' });
});

test('task 161 dates each tax answer independently through edits and legacy shares (RV2.5.5)', () => {
  const sample = nzLegacyInputs.cases.find(({ name }) =>
    name.includes('IRD evidence'),
  )!;
  const original = sample.draft as NzDraft;
  const check = (draft: NzDraft) =>
    pathways(draft)[0].checks.find(({ id }) => id === 'NZ-P2-2')?.status;
  const shared = (draft: NzDraft) => decodeDraft(nz, encodeDraft(nz, draft))!;
  const legacy = decodeDraft(nz, sample.link)!;
  const prefix = 'nz-resident-prv-';
  expect(check(legacy)).toBe('MET');
  for (const input of [original, legacy, readStoredDraft(nz, original)!]) {
    for (const date of ['2026-10-23', '2026-12-23']) {
      const beforeStep = form(input, 'basics');
      beforeStep.change('nz-simulationDate', date);
      const fromBasics = { ...input, ...beforeStep.updates[0] };
      const fromWhatIf = nz.whatif.apply(input, {
        ...nz.whatif.initial(input),
        date,
      });
      for (const adjusted of [fromBasics, fromWhatIf]) {
        const roundTrip = shared(adjusted);
        expect(adjusted.answers.resident?.prv).toMatchObject({
          taxResidenceConfirmedForWholePeriod: true,
          taxResidencePeriodEnd: original.simulationDate,
          treatyResidentElsewhere: false,
          treatyResidencePeriodEnd: original.simulationDate,
        });
        for (const field of [
          'taxResidenceConfirmedForWholePeriod',
          'taxResidencePeriodEnd',
          'treatyResidentElsewhere',
          'treatyResidencePeriodEnd',
        ])
          expect(roundTrip.answers.resident?.prv).not.toHaveProperty(field);
        expect(check(roundTrip)).toBe('UNKNOWN');
        expect(
          check({ ...adjusted, simulationDate: original.simulationDate }),
        ).toBe('MET');
      }
    }
  }

  const changed = { ...legacy, simulationDate: '2026-10-23' };
  const evidence = form(changed, 'prv');
  expect(
    evidence.byId(prefix + 'taxResidenceConfirmedForWholePeriod')?.props.value,
  ).toBe('yes');
  evidence.change(prefix + 'taxResidenceConfirmedForWholePeriod', 'yes');
  const taxConfirmed = { ...changed, ...evidence.updates[0] };
  expect(check(shared(taxConfirmed))).toBe('UNKNOWN');
  const treaty = form(taxConfirmed, 'prv');
  treaty.click(t('nz.form.confirmWindow'));
  const bothConfirmed = { ...taxConfirmed, ...treaty.updates[0] };
  expect(check(shared(bothConfirmed))).toBe('MET');
  const rejected = form(bothConfirmed, 'prv');
  rejected.change(prefix + 'taxResidenceConfirmedForWholePeriod', 'no');
  expect(check(shared({ ...bothConfirmed, ...rejected.updates[0] }))).toBe(
    'NOT_MET',
  );

  const hidden = structuredClone(legacy);
  hidden.answers.resident!.prv!.otherCommitments = [];
  expect(readStoredDraft(nz, hidden)?.answers.resident?.prv).toEqual(
    hidden.answers.resident?.prv,
  );
  expect(
    form(hidden, 'prv').byId(prefix + 'taxResidenceConfirmedForWholePeriod'),
  ).toBeUndefined();
  expect(shared(hidden).answers.resident?.prv).not.toHaveProperty(
    'taxResidenceConfirmedForWholePeriod',
  );
  expect(shared(hidden).answers.resident?.prv).not.toHaveProperty(
    'taxResidencePeriodEnd',
  );
});

test('task 170 keeps independent tax answers for two windows and shares only the selected window', () => {
  const original = nzLegacyInputs.cases.find(({ name }) =>
    name.includes('IRD evidence'),
  )!.draft as NzDraft;
  const later = '2026-12-23';
  const dates = (draft: NzDraft, date: string) => {
    const basics = form(draft, 'basics');
    basics.change('nz-simulationDate', date);
    return { ...draft, ...basics.updates[0] };
  };
  const answer = (draft: NzDraft, name: string, value: string) => {
    const prv = form(draft, 'prv');
    prv.change('nz-resident-prv-' + name, value);
    return { ...draft, ...prv.updates[0] };
  };
  const check = (draft: NzDraft) =>
    pathways(draft)[0].checks.find(({ id }) => id === 'NZ-P2-2')?.status;
  const tax = 'taxResidenceConfirmedForWholePeriod';
  const treaty = 'treatyResidentElsewhere';

  const laterDraft = dates(original, later);
  expect(check(laterDraft)).toBe('UNKNOWN');
  const confirmed = answer(answer(laterDraft, tax, 'no'), treaty, 'yes');
  const stored = readStoredDraft(nz, confirmed)!;
  expect(check(stored)).toBe('NOT_MET');
  const back = dates(stored, original.simulationDate);
  expect(check(back)).toBe('MET');
  expect(back.answers.resident?.prv).toMatchObject({
    [tax]: true,
    [treaty]: false,
  });
  const again = nz.whatif.apply(readStoredDraft(nz, back)!, {
    ...nz.whatif.initial(back),
    date: later,
  });
  expect(check(again)).toBe('NOT_MET');
  expect(again.answers.resident?.prv).toMatchObject({
    [tax]: false,
    [treaty]: true,
  });

  const shared = encodeDraft(nz, back);
  const payload = JSON.parse(Buffer.from(shared, 'base64url').toString());
  expect(payload.draft.answers.resident.prv).toMatchObject({
    [tax]: true,
    [treaty]: false,
  });
  expect(payload.draft.answers.resident.prv).not.toHaveProperty(
    tax + 'ByWindow',
  );
  expect(payload.draft.answers.resident.prv).not.toHaveProperty(
    treaty + 'ByWindow',
  );
  expect(check(dates(decodeDraft(nz, shared)!, later))).toBe('UNKNOWN');

  const cleared = answer(answer(again, tax, ''), treaty, '');
  expect(check(dates(cleared, original.simulationDate))).toBe('MET');
  expect(check(dates(dates(cleared, original.simulationDate), later))).toBe(
    'UNKNOWN',
  );
});

test.each([false, true])(
  'task 161 rejects an earlier open trip regardless of row order (dependant: %s)',
  (dependant) => {
    const draft = residentDraft(['prv']);
    const open = { departed: '2026-05-01' };
    const later = { departed: '2026-09-01', returned: '2026-09-07' };
    const withTrips = (trips: NzFullRequest['trips']) =>
      dependant
        ? withAnswers(draft, {
            common: {
              ...draft.answers.common,
              dependants: [
                {
                  relation: 'partner',
                  prvApplication: { prv: { role: 'independent' }, trips },
                },
              ],
            },
          })
        : withAnswers(draft, { trips });
    const step = dependant ? 'family' : 'history';
    const prefix = dependant
      ? 'nz-common-dependants-0-prvApplication-trips'
      : 'nz-trips';
    for (const [trips, index] of [
      [[open, later], 0],
      [[later, open], 1],
    ] as const) {
      const conflicting = withTrips([...trips]);
      const errors = nz.validateStep({ ...conflicting, step: stepIndex(step) });
      expect(errors).toMatchObject({
        [`${prefix}-${index}-returned`]: 'nz.error.unreturnedTrip',
      });
      expect(
        form(conflicting, step, errors).nodes.some(
          ({ text }) => text === t('nz.error.unreturnedTrip'),
        ),
      ).toBe(true);
      expect(decodeDraft(nz, encodeDraft(nz, conflicting))).toBeUndefined();
    }
    expect(
      nz.validateStep({
        ...withTrips([{ ...open, returned: later.departed }, later]),
        step: stepIndex(step),
      }),
    ).toEqual({});
  },
);

test.each([false, true])(
  'task 170 reports mixed return records on one departure in either order (dependant: %s)',
  (dependant) => {
    const draft = residentDraft(['prv']);
    const open = { departed: '2026-05-01' };
    const closed = { ...open, returned: '2026-05-07' };
    const withTrips = (trips: NzFullRequest['trips']) =>
      dependant
        ? withAnswers(draft, {
            common: {
              ...draft.answers.common,
              dependants: [
                {
                  relation: 'partner',
                  prvApplication: { prv: { role: 'independent' }, trips },
                },
              ],
            },
          })
        : withAnswers(draft, { trips });
    const step = dependant ? 'family' : 'history';
    const prefix = dependant
      ? 'nz-common-dependants-0-prvApplication-trips'
      : 'nz-trips';
    for (const [trips, openIndex] of [
      [[open, closed], 0],
      [[closed, open], 1],
    ] as const) {
      const conflicting = withTrips([...trips]);
      const errors = nz.validateStep({ ...conflicting, step: stepIndex(step) });
      expect(errors[`${prefix}-${openIndex}-returned`]).toBe(
        'nz.error.mixedTripReturn',
      );
      expect(
        form(conflicting, step, errors).nodes.some(
          ({ text }) => text === t('nz.error.mixedTripReturn'),
        ),
      ).toBe(true);
    }
    for (const trips of [[closed], [open], [closed, closed]])
      expect(
        nz.validateStep({ ...withTrips(trips), step: stepIndex(step) }),
      ).toEqual({});
    const later = { departed: '2026-09-01', returned: '2026-09-07' };
    expect(
      nz.validateStep({
        ...withTrips([open, closed, later]),
        step: stepIndex(step),
      }),
    ).toMatchObject({
      [`${prefix}-0-departed`]: 'nz.error.mixedTripReturn',
      [`${prefix}-0-returned`]: 'nz.error.unreturnedTrip',
    });
  },
);

test.each([
  {
    name: 'no included family with a home',
    days: [],
    home: true,
    before: 'MET',
    after: 'MET',
  },
  {
    name: 'family unanswered with a home',
    days: undefined,
    home: true,
    before: 'UNKNOWN',
    after: 'UNKNOWN',
  },
  {
    name: 'all family days meet the original window',
    days: [184, 184],
    home: true,
    before: 'MET',
    after: 'UNKNOWN',
  },
  {
    name: 'one family member has too few days',
    days: [184, 160],
    home: true,
    before: 'NOT_MET',
    after: 'UNKNOWN',
  },
  {
    name: 'no included family with employment evidence',
    days: [],
    home: false,
    before: 'MET',
    after: 'UNKNOWN',
  },
])(
  'task 161 treats only actual family days as window evidence: $name',
  ({ days, home, before, after }) => {
    const sample = nzLegacyInputs.noFamily.draft as NzDraft;
    const original = withAnswers(sample, {
      resident: {
        ...sample.answers.resident,
        prv: {
          ...sample.answers.resident?.prv,
          includedFamilyDaysInTwoYears: days,
          ...(days !== undefined && {
            includedFamilyDaysPeriodEnd: sample.simulationDate,
          }),
          stillOwnAndOccupyFamilyHome: home,
          ...(!home && { qualifyingEmploymentMonthsInTwoYears: 9 }),
        },
      },
    });
    const status = (draft: NzDraft) =>
      pathways(draft)[0].checks.find(({ id }) => id === 'NZ-P2-2')?.status;
    expect(status(original)).toBe(before);

    const basics = form(original, 'basics');
    basics.change('nz-simulationDate', '2026-12-23');
    const moved = { ...original, ...basics.updates[0] };
    const edited = form(moved, 'prv');
    const field = 'nz-resident-prv-includedFamilyDaysInTwoYears';
    expect(edited.byId(field)).toBeDefined();
    expect(!!edited.byId(field + '-confirmWindow')).toBe(!!days?.length);
    expect(moved.answers.resident?.prv?.includedFamilyDaysInTwoYears).toEqual(
      days,
    );
    expect(status(moved)).toBe(after);

    const encoded = encodeDraft(nz, moved);
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString())
      .draft as NzDraft;
    const shared = decodeDraft(nz, encoded)!;
    for (const { answers } of [payload, shared]) {
      expect(answers.resident?.prv?.includedFamilyDaysInTwoYears).toEqual(
        days?.length === 0 ? [] : undefined,
      );
      expect(answers.resident?.prv).not.toHaveProperty(
        'includedFamilyDaysPeriodEnd',
      );
      expect(answers.resident?.prv).not.toHaveProperty(
        'qualifyingEmploymentMonthsInTwoYears',
      );
    }
    expect(status(shared)).toBe(after);

    if (days?.length === 0 && home) {
      edited.click(
        t('nz.form.addValue') + ' · ' + t('nz.f.includedFamilyDaysInTwoYears'),
        field,
      );
      const withRow = { ...moved, ...edited.updates[0] };
      const family = form(withRow, 'prv');
      family.change(field + '-0', '184');
      expect(family.updates[0].answers?.resident?.prv).toMatchObject({
        includedFamilyDaysInTwoYears: [184],
        includedFamilyDaysPeriodEnd: moved.simulationDate,
      });
      const hidden = structuredClone(moved);
      hidden.answers.resident!.prv!.otherCommitments = [];
      expect(form(hidden, 'prv').byId(field)).toBeUndefined();
      expect(
        readStoredDraft(nz, hidden)?.answers.resident?.prv
          ?.includedFamilyDaysInTwoYears,
      ).toEqual([]);
      expect(
        decodeDraft(nz, encodeDraft(nz, hidden))?.answers.resident?.prv,
      ).not.toHaveProperty('includedFamilyDaysInTwoYears');
    }
  },
);

test('task 161 rechecks family days and employment separately on a new RV2.5.20 window', () => {
  const sample = nzLegacyInputs.cases.find(({ name }) =>
    name.includes('IRD evidence'),
  )!.draft as NzDraft;
  const original = withAnswers(sample, {
    resident: {
      ...sample.answers.resident,
      prv: {
        ...sample.answers.resident?.prv,
        otherCommitments: ['base'],
        includedFamilyDaysInTwoYears: [184, 184],
        qualifyingEmploymentMonthsInTwoYears: 9,
        stillOwnAndOccupyFamilyHome: false,
      },
    },
  });
  const status = (draft: NzDraft) =>
    pathways(draft)[0].checks.find(({ id }) => id === 'NZ-P2-2')?.status;
  const share = (draft: NzDraft) => decodeDraft(nz, encodeDraft(nz, draft))!;
  const prefix = 'nz-resident-prv-';
  expect(status(original)).toBe('MET');

  const moved = nz.whatif.apply(original, {
    ...nz.whatif.initial(original),
    date: '2026-12-23',
  });
  expect(status(moved)).toBe('UNKNOWN');
  expect(status(share(moved))).toBe('UNKNOWN');

  const family = form(moved, 'prv');
  family.change(prefix + 'includedFamilyDaysInTwoYears-0', '160');
  const edited = { ...moved, ...family.updates[0] };
  expect(status(share(edited))).toBe('UNKNOWN');
  const reviewed = form(edited, 'prv');
  reviewed.click(
    t('nz.form.confirmWindow'),
    prefix + 'includedFamilyDaysInTwoYears',
  );
  expect(status(share({ ...edited, ...reviewed.updates[0] }))).toBe('NOT_MET');

  const qualifying = form(moved, 'prv');
  qualifying.click(
    t('nz.form.confirmWindow'),
    prefix + 'includedFamilyDaysInTwoYears',
  );
  const withFamily = { ...moved, ...qualifying.updates[0] };
  expect(status(share(withFamily))).toBe('UNKNOWN');
  const employment = form(withFamily, 'prv');
  employment.change(prefix + 'qualifyingEmploymentMonthsInTwoYears', '10');
  const reanswered = share({ ...withFamily, ...employment.updates[0] });
  expect(reanswered.answers.resident?.prv).toMatchObject({
    includedFamilyDaysInTwoYears: [184, 184],
    includedFamilyDaysPeriodEnd: moved.simulationDate,
    qualifyingEmploymentMonthsInTwoYears: 10,
    qualifyingEmploymentPeriodEnd: moved.simulationDate,
  });
  expect(status(reanswered)).toBe('MET');
});

type TestRecord = Record<string, unknown>;

function windowFields(fields: NzField[], path: (string | number)[]) {
  const windows: {
    field: NzField & { windowEnd: string };
    path: (string | number)[];
  }[] = [];
  for (const field of fields) {
    if (field.windowEnd)
      windows.push({ field: { ...field, windowEnd: field.windowEnd }, path });
    if (field.type === 'group' || field.type === 'list')
      windows.push(
        ...windowFields(
          field.fields,
          field.type === 'list'
            ? [...path, field.name, 0]
            : [...path, field.name],
        ),
      );
  }
  return windows;
}

const datedFields = nzStepDefinitions.flatMap(({ key, sections }) =>
  sections.flatMap(({ fields, path }) =>
    windowFields(fields, path).map((entry) => ({ ...entry, step: key })),
  ),
);

const recordFor = (answers: NzDraft['answers'], path: (string | number)[]) =>
  path.reduce<TestRecord>(
    (record, segment) => (record[segment] ?? {}) as TestRecord,
    answers as TestRecord,
  );

function rollingWindowDraft(): NzDraft {
  const commitments = {
    otherCommitments: ['tax', 'business', 'base'],
    taxResidenceConfirmedForWholePeriod: true,
    treatyResidentElsewhere: false,
    successfulBusinessMonthsImmediatelyBeforeApplication: 12,
    goingConcernAccountsCertified: false,
    includedFamilyDaysInTwoYears: [184],
    qualifyingEmploymentMonthsInTwoYears: 9,
  };
  const evidence = {
    policeCountriesComplete: false,
    police: [
      { monthsInCountryDuringLookback: 12, isCitizenshipCountry: false },
    ],
  };
  const original = residentDraft([...nzGoals]);
  return {
    ...withAnswers(original, {
      resident: {
        prv: { ...commitments, role: 'principal' },
        travel: {
          action: 'variation',
          variationBasis: 'held-business',
          businessTradingMonths: 12,
          businessAccountsCertified: false,
          taxConfirmedForAnnualVariation: false,
        },
        citizenship: {
          presenceException: 'exceptional',
          exceptionalResidentDaysInWindow: 450,
          overseasMonthsRecent: 0,
          overseasMonthsLong: 12,
        },
      },
      skilled: {
        smc: {
          pointsMonthsInLast24: 0,
          pointsMonthsInLast36: 24,
          pointsMonthsInLast48: 36,
          directMonthsInLast10Years: 60,
          directNzMonthsInLast10Years: 24,
          additionalNzMonthsInWindow: 12,
          minimumAdditionalHourlyPay: 37,
          workEvidenceVerified: false,
          tradeListedAtAccrual: true,
        },
        green: {
          tier: 'work',
          periods: [{ kind: 'tier2', monthsInWindow: 24 }],
          distinctMonthsAndEarningsVerified: true,
        },
        sector: {
          category: 'care',
          periods: [],
          distinctMonthsAndEarningsVerified: false,
        },
      },
      family: {
        partner: {
          goal: 'direct-prv',
          sponsorPoliceCertificates: 'not-required',
          citizenOffshore: true,
          citizenNzMonthsPerYear: [0, 0],
        },
        parent: {
          sponsors: [
            { yearsAsCitizenOrResident: 3, nzDaysInEachPriorYear: [185, 185] },
          ],
        },
        investment: {
          route: 'business',
          business: { stage: 'work', cleanBankruptcyYears: 4 },
        },
      },
      common: {
        ...original.answers.common,
        evidence,
        dependants: [
          {
            relation: 'child',
            evidence,
            prvApplication: {
              prv: { ...commitments, role: 'independent' },
              travel: {
                action: 'variation',
                variationBasis: 'held-business',
                businessTradingMonths: 0,
                businessAccountsCertified: true,
                taxConfirmedForAnnualVariation: true,
              },
            },
          },
        ],
      },
    }),
    completed: false,
  };
}

test.each(
  datedFields.map((entry) => ({
    ...entry,
    name: [...entry.path, entry.field.name].join('.'),
  })),
)(
  'task 161 binds $name to its own window in the questionnaire, engine input and share',
  ({ field, path, step }) => {
    const original = rollingWindowDraft();
    const local = readStoredDraft(nz, original)!;
    const currentLink = decodeDraft(nz, encodeDraft(nz, original))!;
    const movedDate = '2026-12-23';
    const basics = form(local, 'basics');
    basics.change('nz-simulationDate', movedDate);
    const id = ['nz', ...path, field.name].join('-') + '-confirmWindow';
    for (const moved of [
      { ...local, ...basics.updates[0] },
      nz.whatif.apply(original, {
        ...nz.whatif.initial(original),
        date: movedDate,
      }),
    ]) {
      const encoded = encodeDraft(nz, moved);
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString())
        .draft as NzDraft;
      const stale = recordFor(moved.answers, path);
      expect(stale[field.name]).toBeDefined();
      expect(stale[field.windowEnd]).toBe(original.simulationDate);
      for (const draft of [
        payload,
        decodeDraft(nz, encoded)!,
        nz.activeAnswers!(moved),
      ]) {
        const active = recordFor(draft.answers, path);
        expect(active).not.toHaveProperty(field.name);
        expect(active).not.toHaveProperty(field.windowEnd);
      }
      const reanswer = form(moved, step);
      const confirm = reanswer.byId(id);
      expect(confirm).toBeDefined();
      (confirm!.props.onClick as Handler)({});
      const current = { ...moved, ...reanswer.updates[0] };
      expect(recordFor(current.answers, path)[field.windowEnd]).toBe(movedDate);
      expect(
        recordFor(nz.activeAnswers!(current).answers, path)[field.name],
      ).toEqual(stale[field.name]);
      const restored = nz.whatif.apply(moved, {
        ...nz.whatif.initial(moved),
        date: original.simulationDate,
      });
      expect(
        recordFor(nz.activeAnswers!(restored).answers, path)[field.name],
      ).toEqual(stale[field.name]);
    }
    expect(recordFor(currentLink.answers, path)[field.windowEnd]).toBe(
      original.simulationDate,
    );
  },
);

test('task 161 keeps windows anchored to a recorded event when only the simulation date changes', () => {
  const draft = rollingWindowDraft();
  draft.answers.family!.partner!.citizenOffshore = false;
  draft.answers.family!.partner!.citizenLastReturn = '2026-10-31';
  draft.answers.family!.investment!.business!.workApplicationDate =
    '2026-01-10';
  const moved = nz.whatif.apply(draft, {
    ...nz.whatif.initial(draft),
    date: '2026-12-23',
  });
  const shared = decodeDraft(nz, encodeDraft(nz, moved))!;
  expect(shared.answers.family?.partner).toMatchObject({
    citizenNzMonthsPerYear: [0, 0],
    citizenNzMonthsPerYearPeriodEnd: '2026-10-31',
  });
  expect(shared.answers.family?.investment?.business).toMatchObject({
    cleanBankruptcyYears: 4,
    cleanBankruptcyYearsPeriodEnd: '2026-01-10',
  });
});

test.each([false, true])(
  'task 179 accepts a confirmed second departure after a same-day return (dependant: %s)',
  (dependant) => {
    const date = '2026-05-01';
    const open = { departed: date };
    const closed = { departed: date, returned: date };
    const start = residentDraft(['prv']);
    const step = dependant ? 'family' : 'history';
    const prefix = dependant
      ? 'nz-common-dependants-0-prvApplication-trips'
      : 'nz-trips';
    const draftFor = (trips: NonNullable<NzFullRequest['trips']>) => ({
      ...(dependant
        ? withAnswers(start, {
            common: {
              ...start.answers.common,
              dependants: [
                {
                  relation: 'partner',
                  prvApplication: { prv: { role: 'independent' }, trips },
                },
              ],
            },
          })
        : withAnswers(start, { trips })),
      step: stepIndex(step),
    });
    const readTrips = (draft?: NzDraft) =>
      dependant
        ? draft?.answers.common?.dependants?.[0].prvApplication?.trips
        : draft?.answers.trips;
    for (const openFirst of [false, true]) {
      const openIndex = openFirst ? 0 : 1;
      const control = `${prefix}-${openIndex}-laterSameDayDeparture`;
      const place = (row: typeof open) =>
        openFirst ? [row, closed] : [closed, row];
      const legacy = draftFor(place(open));
      const stored = readStoredDraft(nz, legacy)!;
      expect(readTrips(stored)).toEqual(place(open));
      expect(nz.validateStep(stored)[`${prefix}-${openIndex}-returned`]).toBe(
        'nz.error.mixedTripReturn',
      );
      const questionnaire = form(stored, step);
      expect(questionnaire.ids).toContain(control);
      expect(questionnaire.ids).not.toContain(
        `${prefix}-${1 - openIndex}-laterSameDayDeparture`,
      );
      questionnaire.change(control, 'no');
      const negative = { ...stored, ...questionnaire.updates.at(-1) };
      expect(nz.validateStep(negative)).toEqual(nz.validateStep(stored));
      expect(
        readTrips(decodeDraft(nz, encodeDraft(nz, negative)))?.[openIndex],
      ).toHaveProperty('laterSameDayDeparture', { [date]: false });
      questionnaire.change(control, 'yes');
      const confirmed = { ...stored, ...questionnaire.updates.at(-1) };
      const laterTrip = { ...open, laterSameDayDeparture: { [date]: true } };
      expect(nz.validateStep(confirmed)).toEqual({});
      expect(readTrips(decodeDraft(nz, encodeDraft(nz, confirmed)))).toEqual(
        place(laterTrip),
      );
      if (!dependant) {
        const compare = nz.whatif!;
        const knobs = compare.initial(confirmed);
        expect(knobs.lastReturn).toBeUndefined();
        const lastReturn = '2026-05-02';
        const changed = compare.apply(confirmed, { ...knobs, lastReturn });
        const shared = decodeDraft(nz, encodeDraft(nz, changed))!;
        const returned = { ...laterTrip, returned: lastReturn };
        expect(readTrips(shared)).toEqual(place(returned));
        expect(compare.initial(shared).lastReturn).toBe(lastReturn);
      }

      const overlap = draftFor([
        { ...open, laterSameDayDeparture: true },
        { ...closed, returned: '2026-05-02' },
      ]);
      expect(form(overlap, step).ids).not.toContain(
        `${prefix}-0-laterSameDayDeparture`,
      );
      expect(nz.validateStep(overlap)).toEqual({
        [`${prefix}-0-returned`]: 'nz.error.mixedTripReturn',
      });
      expect(readTrips(decodeDraft(nz, encodeDraft(nz, overlap)))?.[0]).toEqual(
        open,
      );
    }
  },
);

test.each([false, true])(
  'task 185 reopens the same-day departure question when the date changes (dependant: %s)',
  (dependant) => {
    const originalDate = '2026-05-01';
    const newDate = '2026-06-01';
    const trips = [
      { departed: originalDate, returned: originalDate },
      { departed: originalDate },
    ];
    const start = residentDraft(['prv']);
    const step = dependant ? 'family' : 'history';
    const prefix = dependant
      ? 'nz-common-dependants-0-prvApplication-trips'
      : 'nz-trips';
    const draftFor = (trips: NzTrip[]) => ({
      ...(dependant
        ? withAnswers(start, {
            common: {
              ...start.answers.common,
              dependants: [
                {
                  relation: 'partner',
                  prvApplication: { prv: { role: 'independent' }, trips },
                },
              ],
            },
          })
        : withAnswers(start, { trips })),
      step: stepIndex(step),
    });
    const initial = draftFor(trips);
    const select = `${prefix}-1-laterSameDayDeparture`;
    const edit = (draft: NzDraft, id: string, value: string) => {
      const questionnaire = form(draft, step);
      questionnaire.change(id, value);
      return { ...draft, ...questionnaire.updates.at(-1) };
    };
    const move = (draft: NzDraft, date: string) =>
      edit(
        edit(
          edit(draft, `${prefix}-0-departed`, date),
          `${prefix}-0-returned`,
          date,
        ),
        `${prefix}-1-departed`,
        date,
      );
    const confirmed = edit(initial, select, 'yes');
    expect(nz.validateStep(confirmed)).toEqual({});
    const legacy = draftFor([
      trips[0],
      { ...trips[1], laterSameDayDeparture: true },
    ]);
    const legacyLink = Buffer.from(
      JSON.stringify({ country: 'nz', v: 1, draft: legacy }),
    ).toString('base64url');
    for (const old of [
      readStoredDraft(nz, legacy)!,
      decodeDraft(nz, legacyLink)!,
    ]) {
      expect(nz.run(old, 'en')).toEqual(nz.run(confirmed, 'en'));
      expect(form(move(old, newDate), step).byId(select)?.props.value).toBe('');
    }
    const shifted = move(confirmed, newDate);
    const unconfirmed = move(initial, newDate);
    expect(form(shifted, step).byId(select)?.props.value).toBe('');
    expect(nz.validateStep(shifted)[`${prefix}-1-returned`]).toBe(
      'nz.error.mixedTripReturn',
    );
    const shared = decodeDraft(nz, encodeDraft(nz, shifted))!;
    for (const locale of ['en', 'zh-CN'] as const) {
      expect(nz.run(shifted, locale)).toEqual(nz.run(unconfirmed, locale));
      expect(nz.run(shared, locale)).toEqual(nz.run(unconfirmed, locale));
      expect(nz.run(move(shared, originalDate), locale)).toEqual(
        nz.run(confirmed, locale),
      );
      expect(
        nz.run(move(readStoredDraft(nz, shifted)!, originalDate), locale),
      ).toEqual(nz.run(confirmed, locale));
    }
    const negative = edit(shifted, select, 'no');
    expect(form(negative, step).byId(select)?.props.value).toBe('no');
    const restored = move(negative, originalDate);
    expect(form(restored, step).byId(select)?.props.value).toBe('yes');
    expect(nz.validateStep(restored)).toEqual({});
    expect(form(move(restored, newDate), step).byId(select)?.props.value).toBe(
      'no',
    );
  },
);

describe.each(
  [false, true].flatMap((dependant) =>
    [false, true].map((answer) => ({ dependant, answer })),
  ),
)(
  'review185-1 same-day trips (dependant: $dependant, answer: $answer)',
  ({ dependant, answer }) => {
    const original = '2026-05-01';
    const other = '2026-04-01';
    const start = residentDraft(['prv']);
    const step = dependant ? 'family' : 'history';
    const prefix = dependant
      ? 'nz-common-dependants-0-prvApplication-trips'
      : 'nz-trips';
    const build = (laterSameDayDeparture: NzTrip['laterSameDayDeparture']) => {
      const trips: NzTrip[] = [
        { departed: original, returned: original },
        { departed: original, laterSameDayDeparture },
      ];
      return {
        ...(dependant
          ? withAnswers(start, {
              common: {
                ...start.answers.common,
                dependants: [
                  {
                    relation: 'partner',
                    prvApplication: { prv: { role: 'independent' }, trips },
                  },
                ],
              },
            })
          : withAnswers(start, { trips })),
        step: stepIndex(step),
      };
    };
    const readTrips = (draft: NzDraft) =>
      dependant
        ? draft.answers.common?.dependants?.[0]?.prvApplication?.trips
        : draft.answers.trips;
    const edit = (draft: NzDraft, field: string, value: string) => {
      const questionnaire = form(draft, step);
      questionnaire.change(`${prefix}-${field}`, value);
      return { ...draft, ...questionnaire.updates.at(-1) };
    };
    const moveOther = (draft: NzDraft, day: string) =>
      edit(edit(draft, '0-departed', day), '0-returned', day);
    const control = `${prefix}-1-laterSameDayDeparture`;
    test('restores a legacy answer after editing another row and reloading', () => {
      const legacy = build(answer);
      const oldLink = Buffer.from(
        JSON.stringify({ country: 'nz', v: 1, draft: legacy }),
      ).toString('base64url');
      for (const restored of [
        readStoredDraft(nz, legacy)!,
        decodeDraft(nz, oldLink)!,
      ]) {
        expect(form(restored, step).byId(control)?.props.value).toBe(
          answer ? 'yes' : 'no',
        );
        const changed = moveOther(restored, other);
        expect(form(changed, step).byId(control)).toBeUndefined();
        const reloaded = readStoredDraft(
          nz,
          JSON.parse(JSON.stringify(changed)),
        )!;
        expect(readTrips(reloaded)?.[1].laterSameDayDeparture).toEqual({
          [original]: answer,
        });
        const back = moveOther(reloaded, original);
        expect(form(back, step).byId(control)?.props.value).toBe(
          answer ? 'yes' : 'no',
        );
        expect(nz.run(back, 'en')).toEqual(nz.run(restored, 'en'));
      }
    });
    test('task 189 shares dated confirmations for the retained trips', () => {
      const history = { [original]: answer, [other]: !answer };
      const dated = build(history);
      const changed = moveOther(dated, other);
      expect(form(changed, step).byId(control)).toBeUndefined();
      for (const draft of [dated, changed]) {
        const encoded = encodeDraft(nz, draft);
        const payload = JSON.parse(
          Buffer.from(encoded, 'base64url').toString(),
        );
        expect(readTrips(payload.draft)?.[1].laterSameDayDeparture).toEqual(
          history,
        );
        const shared = decodeDraft(nz, encoded)!;
        expect(readTrips(shared)?.[1].laterSameDayDeparture).toEqual(history);
        expect(nz.run(shared, 'en')).toEqual(nz.run(draft, 'en'));
        expect(
          readTrips(readStoredDraft(nz, draft)!)?.[1].laterSameDayDeparture,
        ).toEqual(history);
        for (const prefix of ['#s=', '#draft=']) {
          const hash = prefix + encoded;
          for (const readback of [
            linkedResultDraft(nz, hash)!.draft!,
            readWhatIfDraft(nz, hash).draft!,
          ]) {
            const restored = moveOther(readback, original);
            expect(form(restored, step).byId(control)?.props.value).toBe(
              answer ? 'yes' : 'no',
            );
            for (const locale of ['en', 'zh-CN'] as const)
              expect(nz.run(restored, locale)).toEqual(nz.run(dated, locale));
          }
        }
      }
      const otherPath: NzDraft = { ...changed, step: 0, goals: ['partner'] };
      const encoded = encodeDraft(nz, otherPath);
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
      expect(
        readTrips(payload.draft)?.[1]?.laterSameDayDeparture,
      ).toBeUndefined();
      if (dependant) {
        const withoutDependant: NzDraft = {
          ...dated,
          answers: { ...dated.answers, common: { dependants: [] } },
        };
        expect(
          readTrips(decodeDraft(nz, encodeDraft(nz, withoutDependant))!),
        ).toBeUndefined();
      }
    });
    test('task 189 restores a dated confirmation after clearing an added return date', () => {
      const history = { [original]: answer };
      const returned = edit(build(history), '1-returned', '2026-05-02');
      const encoded = encodeDraft(nz, returned);
      const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
      const sharedRow = readTrips(payload.draft)?.[1];
      expect(sharedRow).toHaveProperty('laterSameDayDeparture', history);
      expect(form(returned, step).byId(control)?.props.value).toBe(
        answer ? 'yes' : undefined,
      );
      const shared = decodeDraft(nz, encoded)!;
      expect(readTrips(shared)?.[1]?.laterSameDayDeparture).toEqual(history);
      expect(nz.whatif.initial(shared).lastReturn).toBe(
        nz.whatif.initial(returned).lastReturn,
      );
      for (const locale of ['en', 'zh-CN'] as const) {
        expect(nz.run(shared, locale)).toEqual(nz.run(returned, locale));
      }
      const reloaded = readStoredDraft(
        nz,
        JSON.parse(JSON.stringify(returned)),
      )!;
      expect(readTrips(reloaded)?.[1]?.laterSameDayDeparture).toEqual(history);
      const reopened = edit(reloaded, '1-returned', '');
      expect(form(reopened, step).byId(control)?.props.value).toBe(
        answer ? 'yes' : 'no',
      );
      const restored = edit(shared, '1-returned', '');
      expect(form(restored, step).byId(control)?.props.value).toBe(
        answer ? 'yes' : 'no',
      );
      for (const locale of ['en', 'zh-CN'] as const)
        expect(nz.run(restored, locale)).toEqual(nz.run(reopened, locale));
      if (!dependant) {
        const compared = nz.whatif.apply(shared, {
          ...nz.whatif.initial(shared),
          lastReturn: undefined,
        });
        expect(nz.run(compared, 'en')).toEqual(nz.run(reopened, 'en'));
      }
    });
  },
);

test.each([
  { goals: ['partner'], held: false, sharesPrv: false },
  { goals: ['travel'], held: false, sharesPrv: false },
  { goals: ['prv'], held: true, sharesPrv: true },
  { goals: ['prv'], held: false, sharesPrv: true },
  { goals: ['prv', 'partner'], held: false, sharesPrv: true },
] satisfies { goals: NzDraft['goals']; held: boolean; sharesPrv: boolean }[])(
  'limits dependant confirmations to the selected PRV scope ($goals, already held: $held)',
  ({ goals, held, sharesPrv }) => {
    const departed = '2026-05-01';
    const start = residentDraft(goals);
    const roles = [
      'independent',
      'linked',
      'principal',
      'independent-review',
      undefined,
    ] as const;
    const entries = (['partner', 'child', 'other', undefined] as const).flatMap(
      (relation) =>
        roles.map((role) => {
          const answer = role === 'linked';
          const history = { [departed]: answer, '2026-04-01': !answer };
          return {
            answer,
            history,
            member: {
              relation,
              prvApplication: {
                prv: { role },
                trips: [
                  { departed, returned: departed },
                  { departed, laterSameDayDeparture: history },
                ],
              },
            },
            shared:
              sharesPrv &&
              (relation === 'partner' || relation === 'child') &&
              role !== undefined &&
              role !== 'independent-review',
          };
        }),
    );
    const draft = withAnswers(start, {
      permanentResidentVisa: held ? start.simulationDate : undefined,
      common: {
        ...start.answers.common,
        dependants: entries.map(({ member }) => member),
      },
    });
    const local = readStoredDraft(nz, JSON.parse(JSON.stringify(draft)))!;
    const encoded = encodeDraft(nz, local);
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString())
      .draft as NzDraft;
    const readbacks = ['#s=', '#draft='].flatMap((prefix) => [
      linkedResultDraft(nz, prefix + encoded)!.draft!,
      readWhatIfDraft(nz, prefix + encoded).draft!,
    ]);
    const questionnaire = form(local, 'family');
    const validation = nz.validateStep({ ...local, step: stepIndex('family') });
    entries.forEach(({ answer, history, shared }, index) => {
      const confirmation = (input: NzDraft) =>
        input.answers.common!.dependants![index].prvApplication!.trips![1]
          .laterSameDayDeparture;
      const trip = `nz-common-dependants-${index}-prvApplication-trips-1`;
      expect(confirmation(local)).toEqual(history);
      for (const input of [payload, ...readbacks]) {
        expect(confirmation(input)).toEqual(shared ? history : undefined);
      }
      const assessed = shared && !held;
      const field = questionnaire.byId(`${trip}-laterSameDayDeparture`);
      expect(field?.props.value).toBe(
        assessed ? (answer ? 'yes' : 'no') : undefined,
      );
      expect(validation[`${trip}-returned`]).toBe(
        assessed && !answer ? 'nz.error.mixedTripReturn' : undefined,
      );
    });
    for (const locale of ['en', 'zh-CN'] as const) {
      const result = nz.run(local, locale);
      for (const input of readbacks)
        expect(nz.run(input, locale)).toEqual(result);
    }
    if (goals.length === 1 && goals[0] === 'partner') {
      const reopened: NzDraft = { ...local, goals: ['partner', 'prv'] };
      const first = 'nz-common-dependants-0-prvApplication-trips-1';
      expect(
        form(reopened, 'family').byId(`${first}-laterSameDayDeparture`)?.props
          .value,
      ).toBe('no');
    }
  },
);

test.each([
  { confirmation: true, expected: 'NOT_MET' },
  { confirmation: false, expected: 'UNKNOWN' },
  { confirmation: undefined, expected: 'UNKNOWN' },
])(
  'review189-2 compares a shared dependant before PRV grant (confirmation: $confirmation)',
  ({ confirmation, expected }) => {
    const departed = '2026-05-01';
    const start = residentDraft(['prv']);
    const draft = withAnswers(start, {
      permanentResidentVisa: '2026-11-22',
      resident: { ...start.answers.resident, prv: { role: 'principal' } },
      common: {
        ...start.answers.common,
        dependants: [
          {
            relation: 'partner',
            prvApplication: {
              firstArrival: start.answers.firstArrival,
              residentVisa: start.answers.residentVisa,
              prv: { ...prv, role: 'independent' },
              trips: [
                { departed, returned: departed },
                {
                  departed,
                  laterSameDayDeparture:
                    confirmation === undefined
                      ? undefined
                      : { [departed]: confirmation },
                },
              ],
            },
          },
        ],
      },
    });
    const local = readStoredDraft(nz, JSON.parse(JSON.stringify(draft)))!;
    const beforeGrant = (input: NzDraft) =>
      nz.whatif.apply(input, {
        ...nz.whatif.initial(input),
        date: '2026-11-21',
      });
    const localBeforeGrant = beforeGrant(local);
    expect(pathways(local)[0].status).toBe('NOT_APPLICABLE');
    expect(
      pathways(localBeforeGrant)[0].checks.find(
        ({ id }) => id === 'NZ-P2-PARTNER',
      )?.status,
    ).toBe(expected);

    const encoded = encodeDraft(nz, local);
    for (const hash of [`#s=${encoded}`, `#draft=${encoded}`]) {
      const shared = readWhatIfDraft(nz, hash).draft!;
      const compared = beforeGrant(shared);
      for (const locale of ['en', 'zh-CN'] as const) {
        expect(nz.run(shared, locale)).toEqual(nz.run(local, locale));
        expect(nz.run(compared, locale)).toEqual(
          nz.run(localBeforeGrant, locale),
        );
      }
    }
  },
);

test.each(['', 'yes', { '2026-05-01': '' }, { '': true }])(
  'task 185 rejects invalid same-day departure answers %j in drafts and links',
  (laterSameDayDeparture) => {
    const draft = withAnswers(residentDraft(['prv']), {
      trips: [
        { departed: '2026-05-01', returned: '2026-05-01' },
        { departed: '2026-06-01', laterSameDayDeparture },
      ],
    });
    const link = Buffer.from(
      JSON.stringify({ country: 'nz', v: 1, draft }),
    ).toString('base64url');
    expect(readStoredDraft(nz, draft)).toBeUndefined();
    expect(decodeDraft(nz, link)).toBeUndefined();
  },
);

describe('task 216: investment and business commitments after RV2.5 effective 30/11/2026', () => {
  const invest = {
    otherCommitments: ['investment'],
    qualifyingNzInvestmentNzd: 1_000_000,
    investmentMonthsAfterGrant: 24,
  };
  const business = {
    otherCommitments: ['business'],
    businessFoundedOrPurchased: true,
    successfulBusinessMonthsImmediatelyBeforeApplication: 12,
    goingConcernAccountsCertified: true,
  };
  // Too few resident days in the earlier 12-month portion, so the claimed
  // commitment decides NZ-P2-2. Each grant date falls on a day in New Zealand.
  const draftFor = (
    commitment: object,
    simulationDate: string,
    granted: string,
  ) => {
    const start = residentDraft(['prv']);
    return withAnswers(
      { ...start, simulationDate },
      {
        firstArrival: '2019-01-01',
        residentVisa: { granted, category: 'general' },
        travelConditionsEnd: '2030-01-01',
        trips: [
          { departed: '2025-06-01', returned: '2026-01-01' },
          { departed: '2026-12-15', returned: '2027-05-01' },
        ],
        resident: {
          ...start.answers.resident,
          prv: { ...prv, ...commitment },
        },
      },
    );
  };

  test.each([
    ['investment', '2027-05-29', '2020-01-01', 'MET', invest],
    ['investment', '2027-05-29', '2026-11-30', 'NOT_MET', invest],
    ['investment', '2027-05-30', '2020-01-01', 'NOT_MET', invest],
    ['business', '2027-05-29', '2026-11-29', 'MET', business],
    ['business', '2027-05-29', '2026-11-30', 'NOT_MET', business],
    ['business', '2027-05-30', '2020-01-01', 'NOT_MET', business],
  ])(
    '%s filed %s with a resident visa granted %s is %s in the local draft and #s/#draft links',
    (_, simulationDate, granted, expected, commitment) => {
      const local = readStoredDraft(
        nz,
        JSON.parse(
          JSON.stringify(draftFor(commitment, simulationDate, granted)),
        ),
      )!;
      const encoded = encodeDraft(nz, local);
      const inputs = [
        local,
        ...['#s=', '#draft='].flatMap((prefix) => [
          linkedResultDraft(nz, prefix + encoded)!.draft!,
          readWhatIfDraft(nz, prefix + encoded).draft!,
        ]),
      ];
      for (const locale of ['zh-CN', 'en'] as const)
        for (const input of inputs) {
          const path = nz
            .run(input, locale)
            .columns[0].pathways.find(({ id }) => id === 'NZ-PRV')!;
          const check = path.checks.find(({ id }) => id === 'NZ-P2-2')!;
          expect(check.status).toBe(expected);
          // PD-660: stated for applications made before the suspension.
          expect(
            path.assumptions.some((text) =>
              text.includes(
                locale === 'en'
                  ? 'an application made before 2027-05-30 is checked against the instructions before the suspension'
                  : '2027-05-30 前递交的申请按暂停前的条文核对',
              ),
            ),
          ).toBe(simulationDate < '2027-05-30');
          // PD-661: which grant date the approval limit uses.
          expect(
            path.assumptions.some((text) =>
              text.includes(
                locale === 'en'
                  ? 'uses the date granted entered under Resident visa in the questionnaire'
                  : '按问卷「居民签证（Resident Visa）」一项填写的获批日期判断',
              ),
            ),
          ).toBe(simulationDate < '2027-05-30');
          expect(check.explanation).toContain(
            locale === 'en'
              ? 'The newer investment route (RV2.5.10(a)(ii)) and business (RV2.5.15) count only if your resident visa was approved before 2026-11-30'
              : '新投资方式（RV2.5.10(a)(ii)）和经营（RV2.5.15）只适用于 2026-11-30 前获批居民签证的人',
          );
          expect(check.explanation).toContain(
            locale === 'en'
              ? 'made on or after 2027-05-30'
              : '2027-05-30 起递交的申请不能再用',
          );
        }
    },
  );

  test('the result page lists how the claimed commitment was read', () => {
    const draft = draftFor(invest, '2027-05-29', '2020-01-01');
    const html = renderToStaticMarkup(
      <ResultView country={nz} result={nz.run(draft, 'zh-CN')} draft={draft} />,
    );
    expect(html).toContain(
      '原文没有直说此前递交、该日及以后才决定的申请能否仍用投资或经营方式（PD-660）',
    );
  });

  test('an old draft without the resident visa grant date is not assessed, and the engine leaves it UNKNOWN', () => {
    const draft = draftFor(invest, '2027-05-29', '2020-01-01');
    const old = withAnswers(draft, { residentVisa: { category: 'general' } });
    // A saved one reopens where the date is missing; a link is not loaded.
    const reopened = readStoredDraft(nz, JSON.parse(JSON.stringify(old)))!;
    expect(reopened.completed).toBe(false);
    expect(nz.validateStep(reopened)).toEqual({
      'nz-residentVisa-granted': 'nz.form.required',
    });
    expect(decodeDraft(nz, encodeDraft(nz, old))).toBeUndefined();
    for (const locale of ['zh-CN', 'en'] as const) {
      const check = nz
        .run(old, locale)
        .columns[0].pathways.find(({ id }) => id === 'NZ-PRV')!
        .checks.find(({ id }) => id === 'NZ-P2-2')!;
      expect(check.status).toBe('UNKNOWN');
    }
  });
});
