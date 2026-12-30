import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import {
  createDraft,
  decodeDraft,
  encodeDraft,
  runSimulation,
} from './uk-scenarios';
import { readPageResult } from '../components/result-page';
import { ukModule } from '../lib/uk-module';
import { applyWhatIf, initialWhatIf } from '../lib/uk-whatif';
import { activeUkAnswers, type Draft } from '../lib/questionnaire';
import {
  deleteScenario,
  deleteUnreadableScenarios,
  draftStorage,
  getRememberedResult,
  loadScenario,
  readScenarios,
  rememberResult,
  saveScenario,
} from './uk-scenarios';

// A finished UK questionnaire answered its screening questions.
const answered = () => ({
  ...createDraft(),
  screening: { criminality: 'no', breach: 'no', debt: 'no' } as const,
});

const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
});
afterEach(() => vi.unstubAllGlobals());

test('two named scenarios persist as drafts including the principal, without stored results', async () => {
  const draft = {
    ...answered(),
    completed: true,
    principal: createDraft().timeline,
  };
  expect(readScenarios()).toEqual({ scenarios: [], available: true });
  saveScenario('家庭情景', draft);
  saveScenario('家庭情景', { ...draft, simulationDate: '2030-01-01' });
  vi.resetModules();
  const reloaded = await import('./uk-scenarios');
  const { scenarios, available } = reloaded.readScenarios();
  expect(available).toBe(true);
  expect(scenarios).toHaveLength(2);
  expect(scenarios[0].draft).toEqual(draft);
  expect(scenarios[1].draft.simulationDate).toBe('2030-01-01');
  expect(scenarios[0].id).not.toBe(scenarios[1].id);
  expect(Number.isFinite(Date.parse(scenarios[0].savedAt))).toBe(true);
  expect(Object.keys(scenarios[0]).sort()).toEqual([
    'draft',
    'id',
    'name',
    'savedAt',
  ]);
  expect(storage.has('uk-immigration-scenarios-v1')).toBe(true);
  expect(storage.get('uk-immigration-scenarios-v1')).not.toContain('byRuleSet');
});

test('loading replaces the current draft and clears the previous result; deleting keeps the other scenario', () => {
  const draft = { ...answered(), completed: true };
  saveScenario('A', draft);
  saveScenario('B', { ...draft, simulationDate: '2030-01-01' });
  const [first, second] = readScenarios().scenarios;
  draftStorage(second.draft);
  rememberResult(second.draft, runSimulation(second.draft), 'zh-CN');
  expect(getRememberedResult(second.draft, 'zh-CN')).toBeDefined();
  loadScenario(first);
  expect(draftStorage().draft).toEqual(first.draft);
  expect(getRememberedResult(second.draft, 'zh-CN')).toBeUndefined();
  expect(deleteScenario(second.id).scenarios).toEqual([first]);
  expect(readScenarios().scenarios).toEqual([first]);
  expect(JSON.parse(storage.get('uk-immigration-scenarios-v1')!)).toHaveLength(
    1,
  );
});

test('a saved What-if date change loads as completed while retaining the original saved draft', () => {
  const baseline = { ...answered(), completed: true };
  const adjusted = applyWhatIf(baseline, {
    ...initialWhatIf(baseline),
    simulationDate: '2030-01-01',
  });
  expect(adjusted.completed).toBe(false);
  draftStorage(adjusted);
  expect(readPageResult(ukModule, 'en').result).toBeUndefined();
  // An unfinished link is not assessed; the comparison shares a finished one.
  expect(readPageResult(ukModule, 'en', encodeDraft(adjusted))).toEqual({});
  const shared = activeUkAnswers({ ...adjusted, completed: true });
  expect(
    readPageResult(ukModule, 'en', encodeDraft({ ...adjusted, completed: true })),
  ).toEqual({
    draft: shared,
    result: ukModule.run(shared, 'en'),
    shared: true,
    kept: true,
  });
  expect(draftStorage().draft).toEqual(adjusted);
  saveScenario('What-if', adjusted);
  const scenario = readScenarios().scenarios[0];
  expect(loadScenario(scenario)).toEqual({ ...adjusted, completed: true });
  expect(draftStorage().draft?.completed).toBe(true);
  expect(draftStorage().draft?.simulationDate).toBe('2030-01-01');
  expect(readScenarios().scenarios[0].draft).toEqual(adjusted);
});

// Task 276: damaged content is not a storage failure. It stays as it is, and
// nothing is written over it, until the user deletes it (task 282).
test.each(['{broken', '{}', 'null', '[null]', '[{"id":"a","name":"A"}]'])(
  'a saved list that cannot be read (%s) is reported as unreadable and kept until it is deleted',
  (damaged) => {
    storage.set('uk-immigration-scenarios-v1', damaged);
    const unreadable = { scenarios: [], available: true, rejected: true };
    expect(readScenarios()).toEqual(unreadable);
    expect(saveScenario('A', createDraft())).toEqual(unreadable);
    expect(deleteScenario('a')).toEqual(unreadable);
    expect(storage.get('uk-immigration-scenarios-v1')).toBe(damaged);
    expect(deleteUnreadableScenarios()).toEqual({
      scenarios: [],
      available: true,
    });
    expect(storage.has('uk-immigration-scenarios-v1')).toBe(false);
  },
);

test('deleting a damaged list leaves the list another tab has saved since (task 282)', () => {
  saveScenario('A', createDraft());
  const saved = storage.get('uk-immigration-scenarios-v1');
  expect(deleteUnreadableScenarios()).toEqual(readScenarios());
  expect(readScenarios().scenarios).toHaveLength(1);
  expect(storage.get('uk-immigration-scenarios-v1')).toBe(saved);
});

test('storage that refuses writes or reads reports failure without claiming a save', () => {
  const refuse = () => {
    throw new Error('refused');
  };
  const unavailable = { scenarios: [], available: false };
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: refuse });
  expect(saveScenario('A', createDraft())).toEqual(unavailable);
  // A readable list whose expired backup cannot be cleared away.
  const id = 'before-share-pending-a';
  const list = JSON.stringify([
    { id, name: 'A', savedAt: '2026-01-01', draft: createDraft() },
  ]);
  vi.stubGlobal('localStorage', { getItem: () => list, setItem: refuse });
  expect(readScenarios()).toEqual(unavailable);
  vi.stubGlobal('localStorage', { getItem: refuse, setItem: refuse });
  expect(readScenarios()).toEqual(unavailable);
  expect(saveScenario('A', createDraft())).toEqual(unavailable);
});

test('part-typed tax years left in saved answers are ignored, in the draft, a scenario and a link, unless they hold an amount', () => {
  const draft = {
    ...answered(),
    completed: true,
    principal: createDraft().timeline,
  };
  const read = (person: 'timeline' | 'principal', added: object[]) => {
    const saved = JSON.stringify({
      ...draft,
      [person]: {
        ...draft[person],
        incomeYears: [...draft[person].incomeYears, ...added],
      },
    });
    storage.set('uk-immigration-draft-v1', saved);
    storage.set(
      'uk-immigration-scenarios-v1',
      `[{"id":"a","name":"A","savedAt":"2026-12-20T10:00:00.000Z","draft":${saved}}]`,
    );
    const [scenario] = readScenarios().scenarios;
    return [
      draftStorage().draft,
      scenario.invalid ? undefined : scenario.draft,
      decodeDraft(Buffer.from(saved).toString('base64url')),
    ];
  };
  for (const person of ['timeline', 'principal'] as const) {
    // Left by typing 2029 as the year (task 295).
    const typed = ['0-1', '-1-0', '-6--5', '18-19', '200-01'];
    expect(
      read(
        person,
        typed.map((taxYear) => ({ taxYear })),
      ),
    ).toEqual([draft, draft, draft]);
    for (const amount of [
      { earnings: 20000 },
      { partnerEarnings: 0 },
      { assumed: { taxYear: '2025-26', earnings: 20000 } },
    ])
      expect(read(person, [{ taxYear: '18-19', ...amount }])).toEqual([
        undefined,
        undefined,
        undefined,
      ]);
  }
});

test('finished answers with an amount or date to correct go back to its step, all of them kept, unless they ended early', () => {
  const { timeline } = createDraft();
  const on = (role: 'MAIN' | 'DEPENDANT'): Draft['timeline'] => ({
    ...timeline,
    dateOfBirth: '1990-01-01',
    nationality: 'IND',
    episodes: [
      {
        route: 'SKILLED_WORKER',
        role,
        ...(role === 'DEPENDANT' && { dependantOf: 'PARTNER' }),
        validFrom: '2022-06-01',
        validTo: '2030-05-31',
      },
    ],
  });
  const draft: Draft = {
    ...answered(),
    completed: true,
    step: 8,
    simulationDate: '2026-12-30',
    timeline: on('DEPENDANT'),
    principal: on('MAIN'),
    principalScreening: answered().screening,
    principalCompleted: true,
  };
  const owing = (person: Draft['timeline']): Draft['timeline'] => ({
    ...person,
    incomeYears: [
      { taxYear: '2025-26', earnings: -5 },
      { taxYear: '2024-25', earnings: 30000 },
    ],
  });
  const own = { ...draft, timeline: owing(draft.timeline) };
  const principal = { ...draft, principal: owing(draft.principal!) };
  const unborn = {
    ...draft,
    principal: { ...owing(draft.principal!), dateOfBirth: '' },
  };
  for (const [wrong, at, title] of [
    [own, { step: 4 }, 'Earnings by tax year'],
    [
      principal,
      { step: 9, principalStep: 4, principalCompleted: false },
      'Principal applicant',
    ],
    // The applicant's first, then the principal's from the first step on.
    [
      { ...own, principal: principal.principal },
      { step: 4 },
      'Earnings by tax year',
    ],
    [
      unborn,
      { step: 9, principalStep: 0, principalCompleted: false },
      'Principal applicant',
    ],
    [{ ...own, simulationDate: '' }, { step: 8 }, 'Simulation date'],
  ] as const) {
    const saved = JSON.stringify(wrong);
    const link = (value: string) => Buffer.from(value).toString('base64url');
    storage.set('uk-immigration-draft-v1', saved);
    storage.set(
      'uk-immigration-scenarios-v1',
      `[{"id":"a","name":"A","savedAt":"2026-12-20T10:00:00.000Z","draft":${saved}}]`,
    );
    const reopened = { ...wrong, completed: false, ...at };
    expect(draftStorage().draft).toEqual(reopened);
    expect(readPageResult(ukModule, 'en')).toEqual({
      draft: reopened,
      correction: expect.stringContaining(`“${title}”`),
    });
    // Neither a scenario nor a link has a questionnaire to go back to.
    expect(readScenarios().scenarios[0].invalid).toBe(true);
    expect(decodeDraft(link(saved))).toBeUndefined();
    // Nothing reads the answers after a "yes" that ends the questionnaire.
    const early: Draft = {
      ...wrong,
      screening: { ...wrong.screening, criminality: 'yes' },
    };
    storage.set('uk-immigration-draft-v1', JSON.stringify(early));
    expect(draftStorage()).toEqual({ draft: early, available: true });
    expect(readPageResult(ukModule, 'en').result?.shortCircuit?.reason).toBe(
      'CRIMINALITY',
    );
    expect(decodeDraft(link(JSON.stringify(early)))).toEqual(early);
  }
});
