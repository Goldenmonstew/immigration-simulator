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
) {
  const { from, to } = period;
  return {
    ...period,
    covidExtensionEvidence:
      covered === undefined ? undefined : { from, to, covered },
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
  expect(residence(tooShort, '2022-08-01')?.status).toBe('NOT_MET');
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

test('the inferred fourth notice leaves a material extension unknown', () => {
  const check = residence(
    {
      registeredPeriods: [
        withCoverage(
          {
            ...qualifying,
            from: '2015-09-10',
            to: '2020-09-01',
          },
          true,
        ),
      ],
    },
    '2020-09-11',
  );
  expect(check?.status).toBe('UNKNOWN');
  expect(check?.pendingDetails).toContain('PD-555');
});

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
            dependentRegisteredPeriods: [withCoverage({ from, to }, applicant)],
          },
        },
        filingDay,
        dependant,
      )?.status,
    ).toBe(status);
  },
);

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
