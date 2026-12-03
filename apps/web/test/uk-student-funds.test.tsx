import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import type {
  ImmigrationEpisode,
  UkStudentFundsAnswers,
} from '@uk-immigration/engine';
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
    cashEvidenceOn: '2026-10-30',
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
  expect(render(episode)).toContain('episode-0-student-cashEvidenceOn');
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

const filing = ['appliedOn'] as const;
const kind = [...filing, 'applicationKind'] as const;
const study = [...kind, 'studyType'] as const;
const boarding = [...study, 'outstandingFees'] as const;
const ordinary = [...boarding, 'courseMonths', 'accommodationDeposit'] as const;
const amounts = ['cash', 'officialSponsorship', 'studentLoan'] as const;
const accountDates = ['cashFrom', 'cashThrough', 'cashEvidenceOn'] as const;
const completeAnswers = {
  ...episode.studentFunds!,
  residenceFrom: '2025-11-30',
  studentLoan: 100,
  loanLetterOn: '2026-11-01',
};

test.each<{
  name: string;
  patch: UkStudentFundsAnswers;
  visible: readonly (keyof UkStudentFundsAnswers)[];
  status: string;
}>([
  {
    name: 'filing date missing',
    patch: { appliedOn: undefined },
    visible: filing,
    status: 'UNKNOWN',
  },
  {
    name: 'outside covered dates',
    patch: { appliedOn: '2025-11-10' },
    visible: filing,
    status: 'UNKNOWN',
  },
  {
    name: 'application kind missing',
    patch: { applicationKind: undefined },
    visible: kind,
    status: 'UNKNOWN',
  },
  {
    name: 'residence missing',
    patch: { applicationKind: 'permission-to-stay', residenceFrom: undefined },
    visible: [...kind, 'residenceFrom'],
    status: 'UNKNOWN',
  },
  {
    name: 'residence after filing',
    patch: {
      applicationKind: 'permission-to-stay',
      residenceFrom: '2026-12-01',
    },
    visible: [...kind, 'residenceFrom'],
    status: 'UNKNOWN',
  },
  {
    name: 'qualified by residence',
    patch: { applicationKind: 'permission-to-stay' },
    visible: [...kind, 'residenceFrom'],
    status: 'MET',
  },
  {
    name: 'sabbatical officer',
    patch: { applicationKind: 'sabbatical' },
    visible: kind,
    status: 'MET',
  },
  {
    name: 'study type missing',
    patch: { studyType: undefined },
    visible: study,
    status: 'UNKNOWN',
  },
  {
    name: 'course length missing',
    patch: { courseMonths: undefined },
    visible: ordinary,
    status: 'UNKNOWN',
  },
  {
    name: 'fees missing',
    patch: { outstandingFees: undefined },
    visible: ordinary,
    status: 'UNKNOWN',
  },
  {
    name: 'deposit missing',
    patch: { accommodationDeposit: undefined },
    visible: ordinary,
    status: 'UNKNOWN',
  },
  {
    name: 'no unpaid boarding fees',
    patch: { studyType: 'boarding' },
    visible: boarding,
    status: 'MET',
  },
  {
    name: 'unpaid boarding fees',
    patch: { studyType: 'boarding', outstandingFees: 100 },
    visible: [...boarding, ...amounts, ...accountDates, 'loanLetterOn'],
    status: 'MET',
  },
  {
    name: 'ordinary costs fully covered by deposit',
    patch: { accommodationDeposit: 1570 },
    visible: ordinary,
    status: 'MET',
  },
  {
    name: 'confirmed no account funds or loan',
    patch: { cash: 0, studentLoan: 0 },
    visible: [...ordinary, ...amounts],
    status: 'NOT_MET',
  },
  {
    name: 'account funds or loan unanswered',
    patch: { cash: undefined, studentLoan: undefined },
    visible: [...ordinary, ...amounts],
    status: 'UNKNOWN',
  },
  {
    name: 'account funds and loan evidence complete',
    patch: {},
    visible: [...ordinary, ...amounts, ...accountDates, 'loanLetterOn'],
    status: 'MET',
  },
])(
  'Student funds only shares assessed fields for $name',
  ({ patch, visible, status }) => {
    const answers = { ...completeAnswers, ...patch };
    const row = { ...episode, studentFunds: answers };
    const value = {
      ...draft,
      timeline: { ...draft.timeline, episodes: [row] },
    };
    const html = render(row);
    const linked = decodeDraft(uk, encodeDraft(uk, value), true)!;
    for (const key of Object.keys(
      completeAnswers,
    ) as (keyof UkStudentFundsAnswers)[]) {
      const active = visible.includes(key);
      expect(html.includes(`id="episode-0-student-${key}"`), key).toBe(active);
      expect(linked.timeline.episodes[0].studentFunds?.[key], key).toBe(
        active ? answers[key] : undefined,
      );
    }
    expect(fee(value)?.status).toBe(status);
    expect(fee(linked)).toEqual(fee(value));
  },
);

test('Student evidence stays local when screening stops the evaluation', () => {
  const stopped: Draft = {
    ...draft,
    screening: { ...draft.screening, criminality: 'yes' },
  };
  expect(uk.run(stopped, 'en').shortCircuit).toBeDefined();
  expect(
    decodeDraft(uk, encodeDraft(uk, stopped), true)?.timeline.episodes[0],
  ).not.toHaveProperty('studentFunds');
  expect(stopped.timeline.episodes[0].studentFunds).toEqual(
    episode.studentFunds,
  );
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
  const english = render(tooLateForEvidence.timeline.episodes[0]);
  expect(english).toContain('new filing date (2026-12-01)');
  expect(english).toContain('more than half the course');
  expect(english).toContain('ST 22.1');
  const chinese = render(tooLateForEvidence.timeline.episodes[0], 'zh-CN');
  expect(chinese).toContain('新的递交日（2026-12-01）');
  expect(chinese).toContain('超过一半的课程');
  expect(chinese).toContain('仍须满足资金要求');
  const recentlyExempt = edit(beginning, '2026-12-15');
  draftStorage(uk, recentlyExempt);
  const local = draftStorage(uk).draft!;
  expect(local.timeline.episodes[0].studentFunds?.cashThrough).toBe(
    '2026-10-30',
  );
  expect(local.timeline.episodes[0].studentFunds?.cashEvidenceOn).toBe(
    '2026-10-30',
  );
  expect(local.timeline.episodes[0].studentFunds?.cash).toBe(1570);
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
  ['cashEvidenceOn', '2026-02-30'],
  ['cashEvidenceOn', 20261130],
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
