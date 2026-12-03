import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import type { FormKit } from '../app/uk/simulate/form-kit';
import {
  SkilledWorkerChildBirthFields,
  SkilledWorkerRowEFields,
} from '../app/uk/simulate/steps/skilled-worker-settlement';
import { t } from '../i18n';
import {
  activeUkAnswers,
  createDraft,
  currentEpisode,
  needsPrincipal,
} from '../lib/questionnaire';
import type { Draft } from '../lib/questionnaire';
import { ukModule } from '../lib/uk-module';
import { decodeDraft, encodeDraft, runSimulation } from './uk-scenarios';

const date = '2026-11-30';

function basic(): Draft {
  const draft = createDraft();
  draft.simulationDate = date;
  draft.screening = { criminality: 'no', breach: 'no', debt: 'no' };
  draft.timeline.dateOfBirth = '2021-11-01';
  draft.timeline.nationality = 'IND';
  return draft;
}

function minor(): Draft {
  const draft = basic();
  draft.timeline.skilledWorkerSettledChild = true;
  draft.principal = {
    ...basic().timeline,
    dateOfBirth: '1980-11-01',
    settled: {
      route: 'SKILLED_WORKER',
      date: '2025-01-01',
    },
  };
  draft.principalScreening = draft.screening;
  draft.principalCompleted = true;
  draft.timeline.skilledWorkerChildBirth = {
    bornInUk: true,
    birthCertificate: true,
    filing: {
      date,
      care: true,
      notIndependent: true,
      otherParent: 'SETTLED_OR_BRITISH',
    },
  };
  return draft;
}

function worker(socCode = '2114'): Draft {
  const draft = basic();
  draft.timeline.dateOfBirth = '1981-11-01';
  draft.timeline.episodes.push({
    role: 'MAIN',
    route: 'SKILLED_WORKER',
    validFrom: '2021-11-01',
    validTo: '2028-11-01',
    salary: 30000,
    socCode,
    skilledWorkerRowE: {
      date,
      qualifying: true,
      transitionSoc: socCode === '2114' ? '2113' : undefined,
      weeklyHours: 37.5,
      eligiblePay: 30000,
      payPeriodsMet: true,
    },
  });
  return draft;
}

const getCheck = (draft: Draft, id: string) =>
  runSimulation(activeUkAnswers(draft), 'en').byRuleSet[
    'current-law-2026-11'
  ]!.rules.find((rule) => rule.id === id);

const readBack = (draft: Draft) => decodeDraft(encodeDraft(draft))!;

function form(draft: Draft) {
  return {
    draft,
    active: draft,
    current: currentEpisode(draft),
    locale: 'en',
    t: (key: Parameters<typeof t>[0]) => t(key, 'en'),
    errors: {},
    fieldProps: (id: string) => ({ id }),
  } as FormKit;
}

const childFields = (draft: Draft) =>
  renderToStaticMarkup(<SkilledWorkerChildBirthFields form={form(draft)} />);
const salaryFields = (draft: Draft) =>
  renderToStaticMarkup(
    <SkilledWorkerRowEFields
      form={form(draft)}
      episode={draft.timeline.episodes[0]}
      index={0}
    />,
  );

test('task 191 reopens dated UK-born child evidence and ignores it outside its branch', () => {
  const draft = minor();
  expect(needsPrincipal(draft)).toBe(true);
  expect(childFields(draft)).toContain('sw-child-birth-certificate');
  const shared = readBack(draft);
  expect(shared.timeline.skilledWorkerChildBirth).toEqual(
    draft.timeline.skilledWorkerChildBirth,
  );
  expect(getCheck(shared, 'CL-SW-CHILD')?.status).toBe('PASS');

  shared.simulationDate = '2026-12-01';
  const moved = readBack(shared);
  expect(moved.timeline.skilledWorkerChildBirth?.filing?.date).toBe(date);
  expect(getCheck(moved, 'CL-SW-CHILD')?.status).toBe('UNKNOWN');
  moved.simulationDate = date;
  expect(getCheck(moved, 'CL-SW-CHILD')?.status).toBe('PASS');

  draft.principal!.settled!.route = 'GLOBAL_TALENT';
  expect(childFields(draft)).not.toContain('sw-child-birth-certificate');
  expect(readBack(draft).timeline.skilledWorkerChildBirth).toBeUndefined();
  expect(getCheck(draft, 'CL-SW-CHILD')?.status).toBe('FAIL');
});

test('task 191 shares row E confirmations with their original dates across the cutoff', () => {
  const draft = worker();
  const shared = readBack(draft);
  expect(getCheck(shared, 'CL-SW-GOING-RATE')?.status).toBe('PASS');
  expect(salaryFields(shared)).toContain('episode-0-row-e-transition');

  shared.simulationDate = '2026-12-01';
  const moved = readBack(shared);
  expect(moved.timeline.episodes[0].skilledWorkerRowE).toEqual(
    draft.timeline.episodes[0].skilledWorkerRowE,
  );
  expect(salaryFields(moved)).not.toContain('episode-0-row-e-transition');
  expect(getCheck(moved, 'CL-SW-GOING-RATE')?.status).toBe('UNKNOWN');
  moved.simulationDate = date;
  expect(getCheck(moved, 'CL-SW-GOING-RATE')?.status).toBe('PASS');

  draft.timeline.episodes[0].route = 'GLOBAL_TALENT';
  expect(salaryFields(draft)).not.toContain('episode-0-row-e-qualifying');
  expect(
    readBack(draft).timeline.episodes[0].skilledWorkerRowE,
  ).toBeUndefined();
});

test('task 191 filters national pay inputs by the active pay table and honours explicit no', () => {
  const draft = worker('2314');
  const data = draft.timeline.episodes[0].skilledWorkerRowE!;
  data.nationalPayRateId = 'teacher-qualified-7';
  data.nationalFte = 0.75;
  expect(salaryFields(draft)).toContain('episode-0-row-e-nationalFte');
  expect(getCheck(readBack(draft), 'CL-SW-GOING-RATE')?.status).toBe('PASS');
  data.qualifying = false;
  expect(salaryFields(draft)).not.toContain('episode-0-row-e-nationalFte');
  expect(readBack(draft).timeline.episodes[0].skilledWorkerRowE).toEqual({
    date,
    qualifying: false,
  });

  const child = minor();
  child.timeline.skilledWorkerChildBirth!.bornInUk = false;
  expect(childFields(child)).not.toContain('sw-child-birth-certificate');
  expect(readBack(child).timeline.skilledWorkerChildBirth).toEqual({
    bornInUk: false,
  });
  expect(getCheck(readBack(child), 'CL-SW-CHILD')?.status).toBe('FAIL');
});

test('task 191 rejects malformed enums and accepts legacy UK links with absent evidence', () => {
  const child = minor();
  const filing = child.timeline.skilledWorkerChildBirth!.filing!;
  for (const otherParent of ['', 'yes']) {
    expect(
      ukModule.decodeDraft({
        ...child,
        timeline: {
          ...child.timeline,
          skilledWorkerChildBirth: { filing: { ...filing, otherParent } },
        },
      }),
    ).toBeUndefined();
  }
  const draft = worker();
  const episode = draft.timeline.episodes[0];
  for (const invalid of [
    { transitionSoc: '' },
    { transitionSoc: '9999' },
    { nationalPayRateId: '' },
    { nationalPayRateId: 'unpublished' },
    { qualifying: 'unknown' },
  ]) {
    expect(
      ukModule.decodeDraft({
        ...draft,
        timeline: {
          ...draft.timeline,
          episodes: [
            {
              ...episode,
              skilledWorkerRowE: { ...episode.skilledWorkerRowE, ...invalid },
            },
          ],
        },
      }),
    ).toBeUndefined();
  }
  delete episode.skilledWorkerRowE;
  expect(getCheck(readBack(draft), 'CL-SW-SALARY')).toMatchObject({
    status: 'FAIL',
    explanation: expect.stringContaining('row C'),
  });
  delete child.timeline.skilledWorkerChildBirth;
  expect(getCheck(readBack(child), 'CL-SW-CHILD')?.status).toBe('UNKNOWN');
});
