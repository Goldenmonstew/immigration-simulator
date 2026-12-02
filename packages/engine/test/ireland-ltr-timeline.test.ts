import { expect, test } from 'vitest';
import {
  evaluateIrelandFull,
  type IrelandFullRequest,
  type IrelandLtr,
} from '../src';
import { covidPermissionExpiry } from '../src/ireland';

const first = 'IE-LTR-PRINCIPAL';
const dependant = 'IE-LTR-FAMILY';
const filingDay = '2022-06-01';
const qualifying = {
  from: '2017-06-01',
  to: '2021-09-30',
  basis: 'csep',
  evidence: true,
} as const;
const renewed = {
  from: filingDay,
  basis: 'employment-stamp4',
  evidence: true,
} as const;

function withCoverage<T extends { from: string; to: string }>(
  period: T,
  covered?: boolean,
  through = '2022-05-31',
) {
  const { from, to } = period;
  return {
    ...period,
    covidExtensionEvidence:
      covered === undefined ? undefined : { from, to, covered, through },
  };
}

function asDependant<T extends { from: string; to?: string }>(
  period: T,
  starts: string | false | undefined,
) {
  const { from, to } = period;
  return {
    ...period,
    dependentResidenceEvidence:
      starts === undefined ? undefined : { from, to, starts },
  };
}

function residence(
  ltr: IrelandLtr,
  simulationDate = filingDay,
  path: typeof first | typeof dependant = first,
  registration?: IrelandFullRequest['registration'],
) {
  return evaluateIrelandFull({
    ltr,
    simulationDate,
    locale: 'en',
    pathways: [path],
    currentLocation: 'state',
    permissions: [],
    trips: [],
    registration,
  }).columns[0].pathways[0].checks.find(
    ({ id }) => id === (path === first ? 'IE-C01' : 'IE-C07'),
  );
}

test.each([
  [true, 'MET'],
  [false, 'NOT_MET'],
  [undefined, 'UNKNOWN'],
] as const)(
  'principal COVID evidence %s yields %s at the exact 60-month threshold',
  (answer, status) => {
    const check = residence({
      registeredPeriods: [withCoverage(qualifying, answer), renewed],
    });
    expect(check?.status).toBe(status);
    if (answer === true)
      expect(check?.sources.some(({ srcId }) => srcId === 'SRC-684')).toBe(
        true,
      );
    if (answer === undefined) expect(check?.pendingDetails).toContain('PD-555');
  },
);

test('the notice publication date and final expiry bound the time counted', () => {
  expect(covidPermissionExpiry(qualifying.to, '2021-12-16')).toBe('2022-01-15');
  expect(covidPermissionExpiry(qualifying.to, '2021-12-17')).toBe('2022-05-31');
  const recorded = withCoverage(qualifying, true);
  const ltr = {
    registeredPeriods: [recorded, renewed],
  };
  expect(residence(ltr, '2022-05-31')?.status).toBe('NOT_MET');
  expect(residence(ltr, filingDay)?.status).toBe('MET');
  const tooShort = {
    registeredPeriods: [
      withCoverage({ ...qualifying, from: '2017-06-02' }, true),
    ],
  };
  expect(residence(tooShort, filingDay)?.status).toBe('NOT_MET');
});

test('the original Stamp/IRP basis controls extension time and a new grant ends it', () => {
  const claimed = withCoverage(qualifying, true);
  expect(
    residence({ registeredPeriods: [{ ...claimed, basis: 'ict' }, renewed] })
      ?.status,
  ).toBe('NOT_MET');
  expect(
    residence({ registeredPeriods: [{ ...claimed, evidence: false }, renewed] })
      ?.status,
  ).toBe('NOT_MET');
  expect(
    residence({
      registeredPeriods: [{ ...claimed, evidence: undefined }, renewed],
    })?.status,
  ).toBe('UNKNOWN');
  expect(
    residence({
      registeredPeriods: [
        claimed,
        { from: '2021-11-01', to: '2022-05-31', basis: 'other-excluded' },
        renewed,
      ],
    })?.status,
  ).toBe('NOT_MET');
  expect(
    residence({
      registeredPeriods: [
        claimed,
        { from: '2021-09-15', to: '2022-05-31', basis: 'other-excluded' },
        renewed,
      ],
    })?.status,
  ).toBe('NOT_MET');
});

test('confirmed COVID time can count without a later card, and overlapping registrations count once', () => {
  const recorded = withCoverage(qualifying, true);
  expect(residence({ registeredPeriods: [recorded] })?.status).toBe('MET');
  const shorter = withCoverage({ ...qualifying, from: '2017-07-01' }, true);
  expect(
    residence({ registeredPeriods: [shorter, { ...shorter }] })?.status,
  ).toBe('NOT_MET');
});

test('Q114 can follow the third notice at their overlapping boundary', () => {
  expect(covidPermissionExpiry('2020-08-20', '2020-08-17')).toBe('2020-09-20');
  expect(covidPermissionExpiry('2020-08-20', '2020-08-18')).toBe('2020-10-20');
});

test.each([
  ['2020-09-01', '2020-10-01'],
  ['2020-09-15', '2020-10-15'],
  ['2020-09-20', '2020-10-20'],
])('Q114 extends %s one month from its own expiry', (expiry, until) => {
  // Before publication of the fifth notice, the fourth is the last applicable one.
  expect(covidPermissionExpiry(expiry, '2020-09-17')).toBe(until);
});

test.each([
  [true, 'MET'],
  [false, 'NOT_MET'],
  [undefined, 'UNKNOWN'],
] as const)('fourth-notice coverage %s yields %s for C01', (answer, status) => {
  const check = residence(
    {
      registeredPeriods: [
        withCoverage(
          { ...qualifying, from: '2015-09-10', to: '2020-09-01' },
          answer,
          '2020-09-10',
        ),
      ],
    },
    '2020-09-11',
  );
  expect(check?.status).toBe(status);
  if (answer === true) {
    expect(check?.sources).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          srcId: 'SRC-567',
          locator: expect.stringContaining('Q114 (pp29–30)'),
        }),
      ]),
    );
  }
  if (answer === undefined) expect(check?.pendingDetails).toContain('PD-555');
});

test.each([
  { from: qualifying.from, to: '2020-01-01' },
  { from: '2020-01-01', to: '2020-02-01' },
  { from: '2021-08-31', to: qualifying.to },
  { from: qualifying.from, to: qualifying.to },
])(
  'same-basis overlapping evidence only deduplicates dates: %j',
  (duplicate) => {
    const records = [
      withCoverage(qualifying, true),
      { ...qualifying, ...duplicate },
    ];
    for (const registeredPeriods of [records, [...records].reverse()]) {
      expect(residence({ registeredPeriods })?.status).toBe('MET');
    }
  },
);

test.each([
  ['2022-05-31', '2022-06-03', 'NOT_MET', false],
  ['2022-06-02', '2022-06-03', 'UNKNOWN', true],
  ['2022-06-02', '2022-06-01', 'MET', false],
  ['2022-06-02', '2022-06-05', 'UNKNOWN', true],
] as const)(
  'post-cap renewal gap at %s with next card %s yields %s',
  (day, next, status, pending) => {
    const check = residence(
      {
        registeredPeriods: [
          withCoverage({ ...qualifying, from: '2017-06-02' }, true),
          { ...renewed, from: next },
        ],
      },
      day,
    );
    expect(check?.status).toBe(status);
    expect(
      check?.sources.some(({ locator }) =>
        locator?.includes('employees awaiting IRP'),
      ),
    ).toBe(pending);
    if (pending) expect(check?.pendingDetails).toContain('PD-555');
  },
);

test.each([
  ['2017-02-01', true, 'NOT_MET', 'UNKNOWN'],
  ['2016-12-16', true, 'MET', 'MET'],
  ['2016-11-01', false, 'NOT_MET', 'UNKNOWN'],
  ['2017-02-01', false, 'NOT_MET', 'NOT_MET'],
] as const)(
  'expanding the assessed extension preserves the earlier evidence (%s, %s)',
  (from, covered, early, late) => {
    const ltr = {
      registeredPeriods: [withCoverage({ ...qualifying, from }, covered, '2021-12-15')],
    };
    expect(residence(ltr, '2021-12-16')?.status).toBe(early);
    expect(residence(ltr, '2022-02-01')?.status).toBe(late);
  },
);

test.each([
  ['2022-05-31', 'NOT_MET'],
  ['2023-03-02', 'UNKNOWN'],
] as const)(
  'an automatic-extension denial does not establish why the later registration gap occurred (%s)',
  (day, status) => {
    const check = residence({
      registeredPeriods: [
        withCoverage({ ...qualifying, from: '2017-02-01' }, false),
        { ...renewed, from: '2023-03-01' },
      ],
    }, day);
    expect(check?.status).toBe(status);
    if (status === 'UNKNOWN') {
      expect(check?.pendingDetails).toContain('PD-555');
      expect(check?.explanation).toContain('awaiting a timely IRP renewal with a receipt');
      expect(check?.explanation).toContain('leaving and returning with a new permission');
    }
  },
);

test.each([
  [true, true, 'MET'],
  [true, false, 'NOT_MET'],
  [false, true, 'NOT_MET'],
  [true, undefined, 'UNKNOWN'],
  [undefined, true, 'UNKNOWN'],
] as const)(
  'dependant overlap requires coverage on both timelines (%s, %s)',
  (sponsor, applicant, status) => {
    const to = '2021-09-30';
    const from = '2017-06-01';
    expect(
      residence(
        {
          validPermission: true,
          family: {
            principalHoldsLtr: true,
            eligibleDependentRelationship: true,
            principalQualifyingPeriods: [withCoverage({ from, to }, sponsor)],
            dependentRegisteredPeriods: [
              asDependant(withCoverage({ from, to }, applicant), from),
            ],
          },
        },
        filingDay,
        dependant,
      )?.status,
    ).toBe(status);
  },
);

test.each([
  ['2017-06-01', 'MET'],
  ['2021-09-29', 'NOT_MET'],
  ['2021-10-01', 'NOT_MET'],
  [false, 'NOT_MET'],
  [undefined, 'UNKNOWN'],
] as const)(
  'dependant lawful residence from %s yields %s',
  (dependentResidenceFrom, status) => {
    const check = residence(
      {
        validPermission: true,
        family: {
          principalHoldsLtr: true,
          eligibleDependentRelationship: true,
          principalQualifyingPeriods: [withCoverage(qualifying, true), renewed],
          dependentRegisteredPeriods: [
            asDependant(withCoverage(qualifying, true), dependentResidenceFrom),
            asDependant({ from: renewed.from }, renewed.from),
          ],
        },
      },
      filingDay,
      dependant,
    );
    expect(check?.status).toBe(status);
  },
);

test('C07 can depend on post-cap pending time only when it overlaps qualifying sponsor time', () => {
  const { to } = qualifying;
  const from = '2017-06-02';
  const applicant = asDependant(withCoverage({ from, to }, true), from);
  for (const [sponsor, status] of [
    [{ from, to: '2022-05-31' }, 'UNKNOWN'],
    [{ from, to: '2020-03-19' }, 'NOT_MET'],
  ] as const) {
    const check = residence(
      {
        validPermission: true,
        family: {
          principalHoldsLtr: true,
          eligibleDependentRelationship: true,
          principalQualifyingPeriods: [sponsor],
          dependentRegisteredPeriods: [applicant],
        },
      },
      '2022-06-02',
      dependant,
    );
    expect(check?.status).toBe(status);
  }
});

test('missing registration dates stay unknown and LTR renewals do not read extension evidence', () => {
  expect(residence({})?.status).toBe('UNKNOWN');
  expect(residence({ registeredPeriods: [] })?.status).toBe('NOT_MET');
  const ltr = {
    registeredPeriods: [withCoverage(qualifying, true)],
    validPermission: true,
    family: { eligibleDependentRelationship: true, principalHoldsLtr: true },
  };
  expect(
    residence(ltr, filingDay, first, { stage: 'renewal' }),
  ).toBeUndefined();
  expect(
    residence(ltr, filingDay, dependant, { stage: 'renewal' }),
  ).toMatchObject({
    status: 'MET',
    sources: [{ srcId: 'SRC-398' }],
  });
});

test.each([true, false])(
  'a changed registration date leaves the original %s evidence unresolved',
  (answer) => {
    const recorded = withCoverage(qualifying, answer);
    const edited = { ...recorded, to: '2021-10-01' };
    expect(residence({ registeredPeriods: [edited, renewed] })?.status).toBe(
      'UNKNOWN',
    );
  },
);

test.each([
  ['returned-on-new-permission', 'NOT_MET'],
  ['in-state-without-permission', 'NOT_MET'],
  ['in-state-unregistered-permission', 'NOT_MET'],
  ['in-state-awaiting-renewal', 'UNKNOWN'],
  [undefined, 'UNKNOWN'],
] as const)(
  'a threshold-determining post-extension gap with %s gives %s for principal and family',
  (answer, expected) => {
    const period = withCoverage({ ...qualifying, from: '2017-02-01' }, false);
    const next = { ...renewed, from: '2023-03-01' };
    const day = '2023-03-02';
    const gap = {
      ...period,
      renewalGapEvidence: answer === undefined ? undefined : {
        registrationFrom: period.from,
        registrationTo: period.to,
        from: '2022-06-01',
        to: '2023-02-28',
        answer,
      },
    };
    const continuous = { from: period.from };
    const results = [
      residence({ registeredPeriods: [gap, next] }, day),
      ...[true, false].map((sponsorHasGap) =>
        residence({
          validPermission: true,
          family: {
            principalHoldsLtr: true,
            eligibleDependentRelationship: true,
            principalQualifyingPeriods: sponsorHasGap ? [gap, next] : [continuous],
            dependentRegisteredPeriods: sponsorHasGap
              ? [asDependant(continuous, continuous.from)]
              : [asDependant(gap, gap.from), asDependant(next, next.from)],
          },
        }, day, dependant),
      ),
    ];
    for (const check of results) {
      expect(check?.status).toBe(expected);
      if (expected === 'NOT_MET') {
        expect(check?.explanation).toContain('excluded from LTR');
        expect(check?.sources).toContainEqual(expect.objectContaining({
          srcId: 'SRC-398',
          locator: expect.stringContaining('qualifying passport stamp or valid IRP'),
        }));
      } else {
        expect(check?.pendingDetails).toContain('PD-555');
        if (answer) expect(check?.explanation).toContain('ISD has not specified');
      }
    }
  },
);
