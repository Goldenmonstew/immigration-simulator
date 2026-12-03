import { expect, test } from 'vitest';
import {
  evaluate,
  evaluateUkStudentFunds,
  type ImmigrationEpisode,
  type PersonTimeline,
  type UkStudentFundsAnswers,
} from '../src';

const student: ImmigrationEpisode = {
  route: 'STUDENT',
  role: 'MAIN',
  validFrom: '2027-01-01',
  validTo: '2028-01-01',
};
const timeline: PersonTimeline = {
  dateOfBirth: '2001-01-01',
  nationality: 'IND',
  episodes: [],
  absences: [],
  benefits: [],
  incomeYears: [],
  relationships: [],
  criminalRecord: [],
  immigrationBreaches: [],
};
const base: UkStudentFundsAnswers = {
  appliedOn: '2026-11-30',
  applicationKind: 'entry-clearance',
  studyType: 'london',
  courseMonths: 9,
  outstandingFees: 500,
  accommodationDeposit: 2000,
  cash: 0,
  officialSponsorship: 0,
  studentLoan: 0,
};

function assess(answers: UkStudentFundsAnswers, episode = student) {
  return evaluate({
    simulationDate: '2027-02-01',
    locale: 'en',
    timeline: {
      ...timeline,
      episodes: [{ ...episode, studentFunds: answers }],
    },
  });
}

const check = (answers: UkStudentFundsAnswers) =>
  evaluateUkStudentFunds([{ ...student, studentFunds: answers }], 'en')[0];

test.each([
  ['2026-11-29', 'london', 12732, 1529],
  ['2026-11-30', 'london', 13060, 1570],
  ['2026-11-29', 'outside-london', 9510, 1529],
  ['2026-11-30', 'outside-london', 9757, 1570],
] as const)(
  'Student rates and deposit caps for filing on %s in %s',
  (appliedOn, studyType, amount, cap) => {
    const answers = {
      ...base,
      appliedOn,
      studyType,
      courseMonths: 10.25,
      officialSponsorship: amount,
    };
    const meets = check(answers);
    expect(meets).toMatchObject({
      status: 'PASS',
      explanation: expect.stringContaining(`cap £${cap}`),
    });
    expect(meets.explanation).toContain(`Funds to show: £${amount} `);
    expect(
      check({ ...answers, officialSponsorship: amount - 0.01 }).status,
    ).toBe('FAIL');
    expect(meets.sources.map(({ srcId }) => srcId)).toContain(
      appliedOn === '2026-11-29' ? 'SRC-716' : 'SRC-048',
    );
  },
);

test('Student course length rounds up', () => {
  expect(
    check({ ...base, courseMonths: 1.1, accommodationDeposit: 0 }).explanation,
  ).toContain('Funds to show: £3640');
});

test.each([
  ['london', 1570, 'PASS'],
  ['outside-london', 1570, 'PASS'],
  ['outside-london', 1570, 'FAIL'],
  ['boarding', 1570, 'PASS'],
  ['boarding', 1570, 'FAIL'],
  ['boarding', undefined, 'PASS'],
] as const)(
  'Student deposits never reduce course or boarding fees (%s, deposit %s, %s)',
  (studyType, accommodationDeposit, status) => {
    const assessment = check({
      ...base,
      studyType,
      courseMonths: 1,
      outstandingFees: 5000,
      accommodationDeposit,
      cash: status === 'PASS' ? 5000 : 4633,
      cashFrom: '2026-10-04',
      cashThrough: '2026-10-31',
      cashEvidenceOn: '2026-11-02',
    });
    expect(assessment.status).toBe(status);
    expect(assessment.explanation).toContain('Funds to show: £5000');
    if (studyType === 'boarding')
      expect(assessment.explanation).toContain(
        'unpaid course and boarding fees',
      );
    expect(assessment.sources.map(({ srcId }) => srcId)).toContain('SRC-052');
  },
);

test.each([
  ['2026-10-03', '2026-10-30', '2026-10-30', 'PASS'],
  ['2026-10-02', '2026-10-29', '2026-10-30', 'UNKNOWN'],
  ['2026-10-02', '2026-10-29', '2026-10-29', 'FAIL'],
  ['2026-10-04', '2026-10-30', '2026-10-30', 'FAIL'],
  ['2026-11-02', '2026-11-29', '2026-11-29', 'PASS'],
  ['2026-11-02', '2026-11-29', '2026-11-30', 'UNKNOWN'],
  ['2026-11-03', '2026-11-30', '2026-11-30', 'UNKNOWN'],
  ['2026-11-02', '2026-11-29', '2026-12-01', 'FAIL'],
  ['2026-10-02', '2026-10-29', '2026-11-30', 'FAIL'],
  ['2026-11-03', '2026-11-29', '2026-11-30', 'FAIL'],
  ['2026-10-04', '2026-10-31', '2026-12-02', 'FAIL'],
  ['2026-10-05', '2026-11-01', '2026-10-31', 'FAIL'],
  ['2026-11-04', '2026-12-01', '2026-12-01', 'FAIL'],
  [undefined, '2026-10-30', '2026-10-30', 'UNKNOWN'],
  ['2026-10-03', undefined, '2026-10-30', 'UNKNOWN'],
  ['2026-10-03', '2026-10-30', undefined, 'UNKNOWN'],
] as const)(
  'Student account evidence from %s through %s dated %s is %s at filing',
  (cashFrom, cashThrough, cashEvidenceOn, status) => {
    const evidence = {
      ...base,
      cash: 13060,
      cashFrom,
      cashThrough,
      cashEvidenceOn,
    };
    expect(check(evidence).status).toBe(status);
  },
);

test.each([
  {
    cashFrom: '2026-10-02',
    cashThrough: '2026-10-29',
    cashEvidenceOn: '2026-10-30',
    source: 'SRC-052',
    explanation:
      /Appendix Finance.*2026-10-30.*within.*funds are sufficient.*caseworker guidance.*2026-10-29.*outside.*remaining funds are insufficient/i,
  },
  {
    cashFrom: '2026-11-02',
    cashThrough: '2026-11-29',
    cashEvidenceOn: '2026-11-30',
    source: 'SRC-740',
    explanation:
      /Appendix Finance FIN 7.1.*2026-11-30.*outside.*remaining funds are insufficient.*general financial guidance.*funds are sufficient/i,
  },
])(
  'Student funds compare both readings at document date $cashEvidenceOn',
  ({ source, explanation, ...dates }) => {
    const boundary: UkStudentFundsAnswers = {
      ...base,
      cash: 13060,
      ...dates,
    };
    expect(check(boundary)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-590'],
      explanation: expect.stringMatching(explanation),
      sources: expect.arrayContaining([
        expect.objectContaining({ srcId: source }),
      ]),
    });
    for (const [patch, status, pendingDetails] of [
      [{ cash: 13059 }, 'FAIL', undefined],
      [{ officialSponsorship: 13060 }, 'PASS', undefined],
      [{ studentLoan: undefined }, 'UNKNOWN', ['PD-590']],
      [{ cash: 13059, studentLoan: undefined }, 'UNKNOWN', ['PD-574']],
      [{ cashAmountBasis: 'unconfirmed' }, 'UNKNOWN', ['PD-590', 'PD-591']],
      [
        { cashAmountBasis: 'unconfirmed', studentLoan: undefined },
        'UNKNOWN',
        ['PD-591'],
      ],
    ] as const) {
      const assessed = check({ ...boundary, ...patch });
      expect(assessed.status).toBe(status);
      expect(assessed.pendingDetails).toEqual(pendingDetails);
    }
  },
);

test('Student cash conversion is only used for the date confirmed', () => {
  const foreign = {
    ...base,
    cash: 13060,
    cashFrom: '2026-10-06',
    cashThrough: '2026-11-02',
    cashEvidenceOn: '2026-11-02',
    cashAmountBasis: 'converted',
    cashAmountOn: '2026-11-30',
  } as const;
  expect(check(foreign).status).toBe('PASS');
  const moved = { ...foreign, appliedOn: '2026-12-01' };
  expect(check(moved)).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-591'],
  });
  expect(check({ ...moved, cashAmountBasis: 'sterling' }).status).toBe('PASS');
  expect(check({ ...moved, cashAmountOn: moved.appliedOn }).status).toBe(
    'PASS',
  );
  expect(check({ ...foreign, cashAmountBasis: 'unconfirmed' }).status).toBe(
    'UNKNOWN',
  );
  expect(check({ ...moved, officialSponsorship: 13060 }).status).toBe('PASS');
  expect(check({ ...moved, appliedOn: '2026-12-04' }).status).toBe('FAIL');
});

test('Student proof combines dated account funds, eligible sponsorship, and a valid loan', () => {
  const mixed = {
    ...base,
    cash: 3060,
    cashFrom: '2026-10-03',
    cashThrough: '2026-10-30',
    cashEvidenceOn: '2026-10-30',
    officialSponsorship: 4000,
    studentLoan: 6000,
    loanLetterOn: '2026-05-30',
  };
  expect(check(mixed).status).toBe('PASS');
  expect(check({ ...mixed, loanLetterOn: '2026-05-29' }).status).toBe('FAIL');
  expect(check({ ...mixed, loanLetterOn: undefined }).status).toBe('UNKNOWN');
  expect(
    check({
      ...base,
      cash: undefined,
      studentLoan: undefined,
      officialSponsorship: 13060,
    }).status,
  ).toBe('PASS');
  expect(check({ ...base, cash: undefined }).status).toBe('UNKNOWN');
  expect(check(base).status).toBe('FAIL');
});

const confirmedAccount = {
  cash: 13060,
  cashFrom: '2026-10-04',
  cashThrough: '2026-10-31',
  cashEvidenceOn: '2026-10-31',
};
const loan = { studentLoan: 10000, loanLetterOn: '2026-05-30' };
test.each([
  ['account only', confirmedAccount, 'PASS', true],
  [
    'account and sponsorship',
    { ...confirmedAccount, cash: 1, officialSponsorship: 13059 },
    'PASS',
    true,
  ],
  [
    'account, sponsorship and loan',
    { ...confirmedAccount, ...loan, cash: 1, officialSponsorship: 3059 },
    'PASS',
    true,
  ],
  ['sponsorship only', { officialSponsorship: 13060 }, 'PASS', false],
  ['loan only', { ...loan, studentLoan: 13060 }, 'PASS', false],
  [
    'sponsorship and loan cover the cost without the account',
    { ...confirmedAccount, ...loan, officialSponsorship: 3060 },
    'PASS',
    false,
  ],
  [
    'sponsorship covers the cost with account evidence missing',
    { cash: 13060, officialSponsorship: 13060 },
    'PASS',
    false,
  ],
  ['insufficient account', { ...confirmedAccount, cash: 13059 }, 'FAIL', false],
  ['missing account amount', { cash: undefined }, 'UNKNOWN', false],
  ['exemption', { applicationKind: 'sabbatical' }, 'PASS', false],
] as const)(
  'Student ST 12.7 reminder and source reflect account reliance: %s',
  (_, patch, status, reminder) => {
    const verdict = check({ ...base, ...patch });
    expect(verdict.status).toBe(status);
    expect(
      verdict.explanation.includes(
        'funds held in the applicant’s account on the decision date fall substantially below',
      ),
    ).toBe(reminder);
    expect(
      verdict.sources.filter(({ locator }) => locator === 'ST 12.7'),
    ).toEqual(
      reminder
        ? [
            {
              srcId: 'SRC-051',
              locator: 'ST 12.7',
              url: expect.stringMatching(
                /#financial-requirement-for-a-student$/,
              ),
            },
          ]
        : [],
    );
  },
);

test('Student exemptions, missing answers and out-of-range historical applications stay distinct', () => {
  expect(
    check({ appliedOn: base.appliedOn, applicationKind: 'sabbatical' }).status,
  ).toBe('PASS');
  const stay = {
    ...base,
    applicationKind: 'permission-to-stay',
    residenceFrom: '2025-11-30',
  } as const;
  expect(check(stay).status).toBe('PASS');
  expect(check({ ...stay, appliedOn: '2026-11-29' }).status).toBe('FAIL');
  expect(check({ ...stay, residenceFrom: undefined }).status).toBe('UNKNOWN');
  expect(check({ ...base, appliedOn: '2025-11-10' })).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-573'],
  });
  expect(check({ ...base, appliedOn: '2025-11-11' }).explanation).toContain(
    'cap £1529',
  );
  expect(check({}).status).toBe('UNKNOWN');
});

test('Student funds are assessed independently of settlement and only for Student main applicants', () => {
  expect(assess(base)).toEqual(assess({ ...base, officialSponsorship: 13060 }));
  expect(assess(base).studentFundsChecks).toBeUndefined();
  expect(
    evaluateUkStudentFunds([
      { ...student, route: 'GRADUATE', studentFunds: base },
    ]),
  ).toEqual([]);
  expect(
    evaluateUkStudentFunds([
      { ...student, role: 'DEPENDANT', studentFunds: base },
    ]),
  ).toEqual([]);
});
