import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import type { ImmigrationEpisode } from '@uk-immigration/engine';
import { StudentFundsFields } from '../app/uk/simulate/steps/student-funds';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { createDraft, draftReducer, type Draft } from '../lib/questionnaire';
import { decodeDraft, encodeDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import { ukModule as uk } from '../lib/uk-module';

const episode: ImmigrationEpisode = {
  route: 'STUDENT',
  role: 'MAIN',
  validFrom: '2027-01-01',
  validTo: '2028-01-01',
  studentFunds: {
    appliedOn: '2026-11-30',
    applicationKind: 'entry-clearance',
    studyType: 'london',
    courseMonths: 1,
    outstandingFees: 0,
    accommodationDeposit: 0,
    cash: 1570,
    cashFrom: '2026-10-03',
    cashThrough: '2026-10-30',
    officialSponsorship: 0,
    studentLoan: 0,
  },
};
const initial = createDraft();
const draft: Draft = {
  ...initial,
  simulationDate: '2026-12-02',
  step: 8,
  completed: true,
  screening: { criminality: 'no', breach: 'no', debt: 'no' } as const,
  timeline: {
    ...initial.timeline,
    episodes: [episode],
    dateOfBirth: '2000-01-01',
    nationality: 'IND',
  },
};

function render(value: ImmigrationEpisode, locale: 'en' | 'zh-CN' = 'en') {
  return renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      <StudentFundsFields
        form={{
          t: (key) => t(key, locale),
          errors: {},
          fieldProps: (id) => ({
            id,
            'aria-invalid': undefined,
            'aria-describedby': undefined,
          }),
          amount: Number,
          updateEpisode: vi.fn(),
        }}
        episode={value}
        index={0}
      />
    </LocaleContext>,
  );
}

const fee = (value: Draft) =>
  uk
    .run(value, 'en')
    .columns[0].pathways[0].checks.find(
      ({ id }) => id === 'UK-STUDENT-FUNDS-1',
    );

afterEach(() => vi.unstubAllGlobals());

test('Student funds questions, share and engine follow the same Student main record', () => {
  expect(render(episode)).toContain('Student application filing date');
  expect(render(episode, 'zh-CN')).toContain('Student 申请递交日');
  expect(render(episode)).toContain('episode-0-student-cashThrough');
  expect(render(episode)).not.toContain('episode-0-student-loanLetterOn');
  expect(render(episode)).not.toContain('episode-0-student-residenceFrom');
  expect(fee(draft)?.status).toBe('MET');
  for (const changed of [
    { ...episode, route: 'SKILLED_WORKER' } as const,
    { ...episode, role: 'DEPENDANT', dependantOf: 'PARTNER' } as const,
  ]) {
    const hidden = {
      ...draft,
      timeline: { ...draft.timeline, episodes: [changed] },
    };
    expect(render(changed)).toBe('');
    expect(
      decodeDraft(uk, encodeDraft(uk, hidden), true)?.timeline.episodes[0],
    ).not.toHaveProperty('studentFunds');
    expect(fee(hidden)).toBeUndefined();
  }
});

test('Student filing-date edits keep local evidence and reevaluate the date windows', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const beginning = {
    ...draft,
    timeline: {
      ...draft.timeline,
      episodes: [
        {
          ...episode,
          studentFunds: {
            ...episode.studentFunds!,
            applicationKind: 'permission-to-stay' as const,
            residenceFrom: '2025-12-15',
          },
        },
      ],
    },
  };
  const edit = (value: Draft, appliedOn: string) => ({
    ...draftReducer(value, {
      type: 'episode',
      index: 0,
      patch: {
        studentFunds: { ...value.timeline.episodes[0].studentFunds, appliedOn },
      },
    }),
    completed: true,
  });
  const tooLateForEvidence = edit(beginning, '2026-12-01');
  expect(fee(beginning)?.status).toBe('MET');
  expect(fee(tooLateForEvidence)?.status).toBe('NOT_MET');
  const recentlyExempt = edit(beginning, '2026-12-15');
  draftStorage(uk, recentlyExempt);
  const local = draftStorage(uk).draft!;
  expect(local.timeline.episodes[0].studentFunds?.cashThrough).toBe(
    '2026-10-30',
  );
  expect(render(local.timeline.episodes[0])).not.toContain(
    'episode-0-student-cashThrough',
  );
  const shared = decodeDraft(uk, encodeDraft(uk, local), true)!;
  expect(shared.timeline.episodes[0].studentFunds).toEqual({
    appliedOn: '2026-12-15',
    applicationKind: 'permission-to-stay',
    residenceFrom: '2025-12-15',
  });
  expect(fee(shared)?.explanation).toContain('without showing funds');
  expect(fee(edit(local, '2026-11-30'))).toEqual(fee(beginning));
});

test.each([
  ['applicationKind', ''],
  ['applicationKind', 'visitor'],
  ['studyType', ''],
  ['studyType', 'elsewhere'],
] as const)(
  'Student draft intake rejects malformed %s = %j',
  (field, answer) => {
    const value = {
      ...episode,
      studentFunds: { ...episode.studentFunds, [field]: answer },
    };
    const malformed = {
      ...draft,
      timeline: { ...draft.timeline, episodes: [value] },
    };
    expect(uk.decodeDraft(malformed)).toBeUndefined();
    expect(uk.decodeDraft(malformed, true)).toBeUndefined();
  },
);
