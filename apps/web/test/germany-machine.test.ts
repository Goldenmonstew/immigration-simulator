import { expect, test, vi } from 'vitest';
import {
  createGermanyDraft,
  decodeGermanyDraft,
  germanyStepErrors,
  restoreStoredGermanyDraft,
  storeGermanyAnswers,
  type GermanyDraft,
} from '../lib/germany-draft';
import { germanyModule } from '../lib/germany-module';

const today = '2026-12-09';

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
  expect(createGermanyDraft(today, ['DE-R06', 'DE-R01'])).toMatchObject({
    routes: ['R01', 'R06'],
    scope: ['DE-R06', 'DE-R01'],
  });
  for (const scope of [[], ['DE-R99'], ['R01'], ['DE-R01', 'DE-R01']])
    expect(
      () => createGermanyDraft(today, scope as never),
      String(scope),
    ).toThrow();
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
