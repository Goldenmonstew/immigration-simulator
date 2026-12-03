import { Children, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, assert, expect, test, vi } from 'vitest';
import type {
  ImmigrationEpisode,
  UkStudentFundsAnswers,
} from '@uk-immigration/engine';
import { StudentFundsFields } from '../app/uk/simulate/steps/student-funds';
import { CountryAssessmentColumns } from '../components/result-view';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { createDraft, draftReducer, type Draft } from '../lib/questionnaire';
import { readPageResult } from '../lib/page-result';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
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

function formFor(locale: 'en' | 'zh-CN') {
  return {
    t: (key: Parameters<typeof t>[0]) => t(key, locale),
    errors: {},
    fieldProps: (id: string) => ({
      id,
      'aria-invalid': undefined,
      'aria-describedby': undefined,
    }),
    amount: Number,
    updateEpisode: vi.fn(),
  };
}

function render(value: ImmigrationEpisode, locale: 'en' | 'zh-CN' = 'en') {
  return renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      <StudentFundsFields form={formFor(locale)} episode={value} index={0} />
    </LocaleContext>,
  );
}

function inputChange(node: ReactNode, id: string, value: string) {
  type Props = {
    id?: string;
    children?: ReactNode;
    onChange?: (event: { target: { value: string } }) => void;
  };
  for (const child of Children.toArray(node)) {
    if (!isValidElement<Props>(child)) continue;
    if (child.props.id === id && child.props.onChange) {
      child.props.onChange({ target: { value } });
      return true;
    }
    if (inputChange(child.props.children, id, value)) return true;
  }
  return false;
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

const withAnswers = (studentFunds: UkStudentFundsAnswers): Draft => ({
  ...draft,
  timeline: { ...draft.timeline, episodes: [{ ...episode, studentFunds }] },
});

function editAnswers(value: Draft, patch: UkStudentFundsAnswers): Draft {
  return {
    ...draftReducer(value, {
      type: 'episode',
      index: 0,
      patch: {
        studentFunds: { ...value.timeline.episodes[0].studentFunds, ...patch },
      },
    }),
    completed: true,
  };
}

function mockStorage() {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
}

test('Student share edits ask for newly relevant evidence without inheriting hidden answers', () => {
  mockStorage();
  const exempt = withAnswers({
    ...episode.studentFunds!,
    applicationKind: 'permission-to-stay',
    appliedOn: '2026-12-15',
    residenceFrom: '2025-12-15',
  });
  const local = { ...exempt, simulationDate: '2026-12-03' };
  draftStorage(uk, local);
  const before = draftStorage(uk).draft;
  assert(before);
  expect(before.timeline.episodes[0].studentFunds).toEqual(
    exempt.timeline.episodes[0].studentFunds,
  );

  const encoded = encodeDraft(uk, exempt);
  const viewed = readPageResult(uk, 'en', encoded);
  expect(viewed).toMatchObject({
    shared: true,
    kept: true,
    draft: { completed: true, simulationDate: exempt.simulationDate },
  });
  expect(draftStorage(uk).draft).toEqual(before);

  const shared = linkedResultDraft(uk, `#s=${encoded}`)?.draft;
  assert(shared);
  expect(fee(shared)?.status).toBe('MET');
  expect(shared.timeline.episodes[0].studentFunds).toEqual({
    applicationKind: 'permission-to-stay',
    appliedOn: '2026-12-15',
    residenceFrom: '2025-12-15',
  });
  for (const edited of [
    editAnswers(shared, { appliedOn: '2026-11-30' }),
    editAnswers(shared, { applicationKind: 'entry-clearance' }),
  ]) {
    expect(fee(edited)?.status).toBe('UNKNOWN');
    const row = edited.timeline.episodes[0];
    expect(row.studentFunds?.studyType).toBeUndefined();
    expect(row.studentFunds?.cash).toBeUndefined();
    expect(render(row)).toContain('fill in any newly shown questions');
    expect(render(row, 'zh-CN')).toContain('请补填新出现的资料');
    expect(render(row)).toContain('episode-0-student-studyType');
    expect(
      fee(
        editAnswers(edited, {
          ...episode.studentFunds!,
          cashAmountBasis: 'sterling',
        }),
      )?.status,
    ).toBe('MET');
  }
  expect(draftStorage(uk).draft).toEqual(before);
  expect(
    fee(
      editAnswers(before, {
        appliedOn: '2026-11-30',
        cashAmountBasis: 'sterling',
      }),
    )?.status,
  ).toBe('MET');
});

test('Student account window changes only the Student check in a version 1 link', () => {
  const boundary = withAnswers({
    ...episode.studentFunds!,
    cashFrom: '2026-10-02',
    cashThrough: '2026-10-29',
  });
  const ordinary = withAnswers(episode.studentFunds!);
  for (const fragment of ['#s=', '#draft=']) {
    const linked = linkedResultDraft(
      uk,
      fragment + encodeDraft(uk, boundary),
    )?.draft;
    expect(linked?.completed).toBe(true);
    const actual = uk.run(linked!, 'en');
    const expected = uk.run(ordinary, 'en');
    // The window only affects the informational check, including in a result
    // reopened from the version 1 draft/link format.
    expect(fee(linked!)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-590'],
      sources: expect.arrayContaining([
        expect.objectContaining({
          srcId: 'SRC-052',
          url: expect.stringMatching(/#student-financial-requirement$/),
        }),
      ]),
    });
    const removeFunds = (result: ReturnType<typeof uk.run>) => ({
      ...result,
      columns: result.columns.map((column) => ({
        ...column,
        pathways: column.pathways.map((path) => ({
          ...path,
          checks: path.checks.filter(({ id }) => id !== 'UK-STUDENT-FUNDS-1'),
        })),
      })),
    });
    expect(removeFunds(actual)).toEqual(removeFunds(expected));
  }
});

function enterStudentAnswer(value: Draft, field: string, answer: string) {
  const form = formFor('en');
  const tree = StudentFundsFields({
    form,
    episode: value.timeline.episodes[0],
    index: 0,
  });
  expect(inputChange(tree, 'episode-0-student-' + field, answer)).toBe(true);
  const [index, patch] = form.updateEpisode.mock.lastCall!;
  return {
    ...draftReducer(value, { type: 'episode', index, patch }),
    completed: true,
  };
}

test('Student cash input asks for its basis and confirms the current filing date from the form', () => {
  const enter = enterStudentAnswer;
  const start = withAnswers({ ...episode.studentFunds!, cash: 0 });
  const newAmount = enter(start, 'cash', '1570');
  expect(fee(newAmount)?.pendingDetails).toEqual(['PD-591']);
  const foreign = enter(newAmount, 'cashAmountBasis', 'converted');
  expect(foreign.timeline.episodes[0].studentFunds?.cashAmountOn).toBe(
    '2026-11-30',
  );
  expect(fee(foreign)?.status).toBe('MET');
  expect(fee(enter(foreign, 'cashAmountBasis', 'unconfirmed'))?.status).toBe(
    'UNKNOWN',
  );
  expect(fee(enter(foreign, 'cashAmountBasis', 'sterling'))?.status).toBe(
    'MET',
  );
});

test('Student cash edited after refiling needs confirmation when a share returns to the original date', () => {
  const enter = enterStudentAnswer;
  const originalDate = '2026-11-30';
  const newDate = '2026-12-01';
  const original = enter(
    withAnswers({
      ...episode.studentFunds!,
      cashFrom: '2026-10-06',
      cashThrough: '2026-11-02',
      cashEvidenceOn: '2026-11-02',
    }),
    'cashAmountBasis',
    'converted',
  );
  expect(fee(original)?.status).toBe('MET');
  const moved = enter(original, 'appliedOn', newDate);
  const share = (value: Draft) =>
    decodeDraft(uk, encodeDraft(uk, value), true)!;
  expect(fee(enter(share(moved), 'appliedOn', originalDate))).toEqual(
    fee(original),
  );
  const edited = enter(moved, 'cash', '1569');
  const returned = enter(share(edited), 'appliedOn', originalDate);
  expect(returned.timeline.episodes[0].studentFunds?.cash).toBe(1569);
  expect(fee(returned)).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-591'],
    explanation: expect.stringContaining('recalculate and confirm'),
  });
  expect(fee(enter(returned, 'cashAmountBasis', 'converted'))?.status).toBe(
    'NOT_MET',
  );
});

test.each([
  [
    'en',
    'funds held in the applicant’s account on the decision date fall substantially below',
    'other costs connected with the proposed course',
  ],
  [
    'zh-CN',
    '决定日申请人账户中的资金降至显著低于',
    '拟在英国就读课程的其他相关费用',
  ],
] as const)(
  'Student results show the ST 12.7 reminder in %s only if account funds are needed',
  (locale, balance, expenses) => {
    for (const [officialSponsorship, reminder] of [
      [0, true],
      [1570, false],
    ] as const) {
      const input = withAnswers({
        ...episode.studentFunds,
        officialSponsorship,
      });
      const shared = decodeDraft(uk, encodeDraft(uk, input), true)!;
      const result = uk.run(shared, locale);
      const html = renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          <CountryAssessmentColumns country={uk} result={result} />
        </LocaleContext>,
      );
      expect(fee(shared)?.status).toBe('MET');
      for (const text of [balance, expenses, 'SRC-051 ST 12.7'])
        expect(html.includes(text)).toBe(reminder);
    }
  },
);

test.each([
  [undefined, 'MET', undefined],
  ['unconfirmed', 'UNKNOWN', ['PD-591']],
] as const)(
  'Student stored and shared account amount preserves the filing verdict for basis %s',
  (cashAmountBasis, status, pendingDetails) => {
    mockStorage();
    const value = withAnswers({ ...episode.studentFunds, cashAmountBasis });
    draftStorage(uk, value);
    const encoded = encodeDraft(uk, value);
    for (const input of [
      draftStorage(uk).draft,
      ...['s', 'draft'].map(
        (key) => linkedResultDraft(uk, `#${key}=${encoded}`)?.draft,
      ),
    ]) {
      assert(input);
      const funds = input.timeline.episodes[0].studentFunds;
      expect(funds?.cashAmountBasis).toBe(cashAmountBasis);
      expect(funds?.cashAmountOn).toBeUndefined();
      expect(fee(input)?.status).toBe(status);
      expect(fee(input)?.pendingDetails).toEqual(pendingDetails);
    }
  },
);

test('Student date-bound conversion survives storage, sharing and a date round trip', () => {
  mockStorage();
  const legacy = withAnswers({
    ...episode.studentFunds!,
    cashFrom: '2026-10-06',
    cashThrough: '2026-11-02',
    cashEvidenceOn: '2026-11-02',
  });
  // Existing drafts still use the GBP figure they supplied for their date.
  expect(fee(legacy)?.status).toBe('MET');
  const legacyEdited = editAnswers(legacy, { appliedOn: '2026-12-01' });
  expect(fee(legacyEdited)?.pendingDetails).toEqual(['PD-591']);
  expect(fee(editAnswers(legacyEdited, { appliedOn: '2026-11-30' }))).toEqual(
    fee(legacy),
  );

  const converted = editAnswers(legacy, {
    cashAmountBasis: 'converted',
    cashAmountOn: '2026-11-30',
  });
  expect(fee(converted)).toEqual(fee(legacy));
  const moved = editAnswers(converted, { appliedOn: '2026-12-01' });
  draftStorage(uk, moved);
  const local = draftStorage(uk).draft!;
  const shared = decodeDraft(uk, encodeDraft(uk, local), true)!;
  for (const value of [moved, local, shared]) {
    const row = value.timeline.episodes[0];
    expect(row.studentFunds).toMatchObject({
      cash: 1570,
      cashAmountBasis: 'converted',
      cashAmountOn: '2026-11-30',
    });
    expect(render(row)).toContain(
      'I converted the balance at the applicable rate for 2026-12-01',
    );
    expect(render(row)).toContain('<option value="" disabled="" selected="">');
    expect(fee(value)?.status).toBe('UNKNOWN');
    expect(fee(editAnswers(value, { appliedOn: '2026-11-30' }))).toEqual(
      fee(converted),
    );
    expect(
      fee(editAnswers(value, { cashAmountOn: '2026-12-01' }))?.status,
    ).toBe('MET');
    for (const basis of ['sterling', 'unconfirmed'] as const) {
      const changed = editAnswers(value, { cashAmountBasis: basis });
      expect(fee(changed)?.status).toBe(
        basis === 'sterling' ? 'MET' : 'UNKNOWN',
      );
      expect(
        decodeDraft(uk, encodeDraft(uk, changed))?.timeline.episodes[0]
          .studentFunds?.cashAmountOn,
      ).toBeUndefined();
    }
  }
  const noCash = editAnswers(converted, { cash: 0 });
  expect(render(noCash.timeline.episodes[0])).not.toContain(
    'episode-0-student-cashAmountBasis',
  );
  expect(
    decodeDraft(uk, encodeDraft(uk, noCash))?.timeline.episodes[0].studentFunds,
  ).not.toHaveProperty('cashAmountBasis');
  expect(fee(noCash)?.status).toBe('NOT_MET');
  expect(fee(editAnswers(converted, { cash: undefined }))?.status).toBe(
    'UNKNOWN',
  );
});

test('Student links with only the closing balance date still require the matching document date', () => {
  const incomplete = withAnswers({
    ...episode.studentFunds!,
    cashEvidenceOn: undefined,
  });
  const linked = decodeDraft(uk, encodeDraft(uk, incomplete))!;
  expect(render(linked.timeline.episodes[0])).toContain(
    'If an older draft has only the closing balance date, add the document date.',
  );
  expect(fee(linked)).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-574'],
  });
  const completed = editAnswers(linked, { cashEvidenceOn: '2026-10-30' });
  expect(fee(completed)?.status).toBe('MET');
});

test.each(['en', 'zh-CN'] as const)(
  'Student filing-day documents show the conflicting readings in %s',
  (locale) => {
    const value = withAnswers({
      ...episode.studentFunds!,
      cashFrom: '2026-11-02',
      cashThrough: '2026-11-29',
      cashEvidenceOn: '2026-11-29',
    });
    const edited = editAnswers(value, { cashEvidenceOn: '2026-11-30' });
    const linked = linkedResultDraft(
      uk,
      '#s=' + encodeDraft(uk, edited),
    )!.draft!;
    const outcome = (input: Draft) =>
      readPageResult(
        uk,
        locale,
        input,
        'refresh',
      ).result?.columns[0].pathways[0].checks.find(
        ({ id }) => id === 'UK-STUDENT-FUNDS-1',
      );
    expect(outcome(value)?.status).toBe('MET');
    expect(linked.timeline.episodes[0].studentFunds?.cashThrough).toBe(
      '2026-11-29',
    );
    expect(linked.timeline.episodes[0].studentFunds?.cashEvidenceOn).toBe(
      '2026-11-30',
    );
    expect(outcome(linked)).toEqual(outcome(edited));
    expect(outcome(linked)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-590'],
      explanation: expect.stringMatching(
        locale === 'en'
          ? /falls outside.*window can include the filing date/
          : /不在递交日前的窗口内.*窗口可覆盖递交当天/,
      ),
    });
  },
);

test('Student filing-date edits keep local evidence and reevaluate the date windows', () => {
  mockStorage();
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
  const tooLateForEvidence = editAnswers(beginning, {
    appliedOn: '2026-12-01',
  });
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
  const recentlyExempt = editAnswers(beginning, { appliedOn: '2026-12-15' });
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
  expect(fee(editAnswers(local, { appliedOn: '2026-11-30' }))).toEqual(
    fee(beginning),
  );
});

test.each([
  ['applicationKind', ''],
  ['applicationKind', 'visitor'],
  ['studyType', ''],
  ['studyType', 'elsewhere'],
  ['cashEvidenceOn', '2026-02-30'],
  ['cashEvidenceOn', 20261130],
  ['cashAmountBasis', ''],
  ['cashAmountBasis', 'USD'],
  ['cashAmountOn', '2026-04-31'],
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
