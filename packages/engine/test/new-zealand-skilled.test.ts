import { nzSkilledParameters as v } from '@uk-immigration/policy-data/new-zealand';
import { describe, expect, it } from 'vitest';
import type { NzCommonAnswers } from '../src/new-zealand-checks';
import { evaluateNewZealandFull } from '../src/new-zealand-full';
import type { NzSkilledAnswers } from '../src/new-zealand-skilled';

type Job = NonNullable<NzSkilledAnswers['job']>;
type Smc = NonNullable<NzSkilledAnswers['smc']>;
type Green = NonNullable<NzSkilledAnswers['green']>;
type Sector = NonNullable<NzSkilledAnswers['sector']>;
type Period = NonNullable<Sector['periods']>[number];
type Filing = NonNullable<NzCommonAnswers['residenceFiling']>;

const job: Job = {
  occupationCode: '261313',
  genuineOfferInNZ: true,
  employerCompliant: true,
  accreditedAtApplication: true,
  guaranteedWeeklyHours: 30,
  contract: 'fixed',
  contractMonths: 12,
  hourlyPay: 105,
  occupationMatch: true,
};
const smc: Smc = {
  route: 'points',
  invitedRoute: 'points',
  invitedOn: '2026-09-01',
  invitationCurrent: true,
  eoiDisclosure: 'accurate',
  skillLevel: 'one',
  registration: 'not-required',
  anzscoQualificationOrSubstitution: true,
  sr330Registration: false,
  claim: 'income',
  pointsMonthsInLast24: 0,
  pointsMonthsInLast36: 0,
  pointsMonthsInLast48: 0,
};
const period: Period = {
  kind: 'care',
  monthsInWindow: 24,
  occupationCode: '423111',
  visa: 'work',
  accrualStarted: '2024-11-23',
  minimumHourlyPay: 28.25,
  guaranteedWeeklyHours: 30,
};
const sector: Sector = {
  category: 'care',
  periods: [period],
  distinctMonthsAndEarningsVerified: true,
  accrualStarted: '2024-11-23',
};
const green: Green = {
  tier: 'straight',
  rowRequirementsVerified: true,
};

function result(
  skilled: NzSkilledAnswers,
  {
    birth = '1971-11-23',
    date = '2026-11-23',
    locale = 'en',
    filing = { filingFromOverseas: false, currentVisa: 'work' },
  }: {
    birth?: string;
    date?: string;
    locale?: 'en' | 'zh-CN';
    filing?: Filing;
  } = {},
) {
  const r = evaluateNewZealandFull({
    simulationDate: date,
    dateOfBirth: birth,
    locale,
    skilled,
    common: {
      identityDocuments: true,
      requiredFeePaid: true,
      health: 'clear',
      character: 'clear',
      residenceFiling: {
        statutoryBar: 'none',
        ...filing,
        hasOmittedRelationshipVisaDependant: false,
        atImmigrationControlArea: false,
        dependentChildrenUnlawfullyInNz: [],
      },
      dependants: [],
      evidence: {
        medical: { issued: '2026-11-01', limited: false },
        xray: { issued: '2026-11-01' },
        policeCountriesComplete: true,
        police: [{ issued: '2026-11-01' }],
      },
      english: {
        method: 'test',
        test: 'ielts',
        score: 6.5,
        date: '2026-01-01',
        inPerson: true,
      },
    },
  });
  return r.columns.flatMap((c) => c.pathways);
}

function pathway(
  skilled: NzSkilledAnswers,
  id: string,
  options?: Parameters<typeof result>[1],
) {
  return result(skilled, options).find((p) => p.id === id)!;
}

function check(skilled: NzSkilledAnswers, id: string, date?: string) {
  return result(skilled, { date })
    .flatMap((p) => p.checks)
    .find((c) => c.id === id)!;
}

function expectDecision(
  input: NzSkilledAnswers,
  pathId: string,
  checkId: string,
  expected: 'MET' | 'NOT_MET' | 'UNKNOWN',
  filing?: Filing,
) {
  const path = pathway(input, pathId, { filing });
  expect(path.checks.find((c) => c.id === checkId)?.status).toBe(expected);
  expect(path.status).toBe(expected);
  expect(path.earliestDate).toBe(expected === 'MET' ? '2026-11-23' : undefined);
}
const smcInput = (update: Partial<Smc> = {}, j: Partial<Job> = {}) => ({
  job: { ...job, ...j },
  smc: { ...smc, ...update },
  feeBand: 'A' as const,
});
const greenInput = (update: Partial<Green> = {}, j: Partial<Job> = {}) => ({
  job: { ...job, ...j },
  green: { ...green, ...update },
  feeBand: 'B' as const,
});
const sectorInput = (update: Partial<Sector> = {}, j: Partial<Job> = {}) => ({
  job: { ...job, occupationCode: '423111', hourlyPay: 28.25, ...j },
  sector: { ...sector, ...update },
  feeBand: 'C' as const,
});

const seaPeriod: Period = {
  ...period,
  kind: 'transport',
  occupationCode: '899211',
  minimumHourlyPay: 31.61,
};
const seaInput = (maritimeCertificateHeld: boolean) =>
  sectorInput(
    { category: 'transport', periods: [seaPeriod], maritimeCertificateHeld },
    {
      occupationCode: seaPeriod.occupationCode,
      hourlyPay: seaPeriod.minimumHourlyPay,
    },
  );

describe('SMC, Green List and sector residence', () => {
  const tierTwoPeriod: Period = {
    ...period,
    kind: 'tier2',
    occupationCode: '712111',
    occupationRequirementsVerified: true,
    minimumHourlyPay: 41.09,
  };
  it.each([
    ['SMC', 'NZ-SMC', smcInput(), undefined],
    ['Straight to Residence', 'NZ-GREEN-LIST', greenInput(), undefined],
    [
      'Work to Residence',
      'NZ-GREEN-LIST',
      greenInput(
        {
          tier: 'work',
          accrualStarted: tierTwoPeriod.accrualStarted,
          periods: [tierTwoPeriod],
          distinctMonthsAndEarningsVerified: true,
        },
        {
          occupationCode: tierTwoPeriod.occupationCode,
          hourlyPay: tierTwoPeriod.minimumHourlyPay,
        },
      ),
      'NZ-P5-1',
    ],
    ['Care Workforce', 'NZ-SECTOR', sectorInput(), 'NZ-P6-VISA'],
    ['Transport', 'NZ-SECTOR', seaInput(true), 'NZ-P6-VISA'],
  ] as const)(
    '%s compares the same application onshore and offshore',
    (_name, pathId, input, workVisaCheck) => {
      for (const [filing, filingStatus, visaStatus] of [
        [{ filingFromOverseas: false, currentVisa: 'work' }, 'MET', 'MET'],
        [
          { filingFromOverseas: false, currentVisa: 'interim-work-renewal' },
          'NOT_MET',
          'NOT_MET',
        ],
        [{ filingFromOverseas: true, currentVisa: 'none' }, 'MET', 'NOT_MET'],
        [
          { filingFromOverseas: false, currentVisa: 'other' },
          'UNKNOWN',
          'UNKNOWN',
        ],
        [{ filingFromOverseas: false }, 'UNKNOWN', 'UNKNOWN'],
      ] as const) {
        const path = pathway(input, pathId, { filing });
        const status = workVisaCheck ? visaStatus : filingStatus;
        expect(
          path.checks.find((c) => c.id === 'NZ-RESIDENCE-FILING')?.status,
        ).toBe(filingStatus);
        if (workVisaCheck)
          expect(path.checks.find((c) => c.id === workVisaCheck)?.status).toBe(
            visaStatus,
          );
        expect(path.status).toBe(status);
        expect(path.earliestDate).toBe(
          status === 'MET' ? '2026-11-23' : undefined,
        );
      }
    },
  );
  it('applies legacy onshore Interim Visa facts to both SMC and Straight to Residence', () => {
    const input = {
      ...smcInput(),
      green: {
        ...green,
        filingFromOverseas: false,
        currentVisa: 'interim-work-renewal' as const,
      },
    };
    for (const id of ['NZ-SMC', 'NZ-GREEN-LIST'])
      expectDecision(input, id, 'NZ-RESIDENCE-FILING', 'NOT_MET', {});
  });
  it('accepts three complete applications at age 55 and rejects at 56; advisory fees do not block them', () => {
    for (const [id, input, feeId] of [
      ['NZ-SMC', smcInput(), 'NZ-P4-FEE'],
      ['NZ-GREEN-LIST', greenInput(), 'NZ-P5-4'],
      ['NZ-SECTOR', sectorInput(), 'NZ-P6-3'],
    ] as const) {
      expect(pathway(input, id).status).toBe('MET');
      expect(pathway(input, id, { birth: '1970-11-23' }).status).toBe(
        'NOT_MET',
      );
      expect(check(input, feeId)).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-225'],
      });
      expect(check(input, feeId).explanation).toContain(
        input.feeBand === 'B' ? '6,160' : '6,450',
      );
      const translated = result(input, { locale: 'zh-CN' }).find(
        (p) => p.id === id,
      )!;
      expect(translated.checks.map((c) => c.id)).toEqual(
        pathway(input, id).checks.map((c) => c.id),
      );
      expect(translated.title).not.toBe(pathway(input, id).title);
    }
  });
  it('keeps absent route and job evidence unknown and uses the pre-reform instructions for earlier invitations', () => {
    for (const id of ['NZ-SMC', 'NZ-GREEN-LIST', 'NZ-SECTOR'])
      expect(pathway({}, id).status).toBe('UNKNOWN');
    expect(
      pathway(smcInput({ invitedOn: '2026-08-23' }), 'NZ-SMC').status,
    ).toBe('UNKNOWN');
    expect(
      check(smcInput({ eoiDisclosure: 'under-review' }), 'NZ-P4-1').status,
    ).toBe('UNKNOWN');
    expect(check(smcInput({ invitedRoute: 'none' }), 'NZ-P4-1').status).toBe(
      'NOT_MET',
    );
    expect(
      check(smcInput({ invitedOn: '2026-08-24' }), 'NZ-P4-1', '2026-12-24')
        .status,
    ).toBe('MET');
    expect(
      check(smcInput({ invitedOn: '2026-08-24' }), 'NZ-P4-1', '2026-12-25')
        .status,
    ).toBe('NOT_MET');
    expect(check(smcInput({ invitedRoute: 'trades' }), 'NZ-P4-1').status).toBe(
      'NOT_MET',
    );
  });
  it('checks the job and statutory registration separately from the pay and skill claim', () => {
    expect(check(smcInput({}, { contractMonths: 11 }), 'NZ-P4-2').status).toBe(
      'NOT_MET',
    );
    expect(
      check(smcInput({}, { guaranteedWeeklyHours: 29 }), 'NZ-P4-2').status,
    ).toBe('NOT_MET');
    expect(
      check(smcInput({ registration: 'required-missing' }), 'NZ-P4-2').status,
    ).toBe('NOT_MET');
    expect(
      check(smcInput({}, { occupationMatch: undefined }), 'NZ-P4-2').status,
    ).toBe('UNKNOWN');
    expect(
      check(
        smcInput(
          { contractorNZSkilledMonths: 12, contractRecordSustainable: true },
          { contract: 'services', contractMonths: 6 },
        ),
        'NZ-P4-2',
      ).status,
    ).toBe('MET');
    expect(
      check(
        smcInput(
          { contractorNZSkilledMonths: 11, contractRecordSustainable: true },
          { contract: 'services', contractMonths: 6 },
        ),
        'NZ-P4-2',
      ).status,
    ).toBe('NOT_MET');
  });
  it('checks six-point income, experience supplements and salary at the contractual maximum hours', () => {
    expect(check(smcInput({}, { hourlyPay: 104.99 }), 'NZ-P4-3').status).toBe(
      'NOT_MET',
    );
    expect(
      check(
        smcInput(
          {},
          { hourlyPay: undefined, annualPay: 218400, maximumWeeklyHours: 40 },
        ),
        'NZ-P4-3',
      ).status,
    ).toBe('MET');
    expect(
      check(
        smcInput(
          {},
          { hourlyPay: undefined, annualPay: 218400, maximumWeeklyHours: 41 },
        ),
        'NZ-P4-3',
      ).status,
    ).toBe('NOT_MET');
    const fourPoints: Partial<Smc> = {
      accrualStarted: '2024-11-23',
      pointsMonthsInLast36: 18,
      minimumAdditionalHourlyPay: 63.22,
      workEvidenceVerified: true,
    };
    expect(
      check(smcInput(fourPoints, { hourlyPay: 63.22 }), 'NZ-P4-3').status,
    ).toBe('MET');
    expect(
      check(
        smcInput(
          { ...fourPoints, pointsMonthsInLast36: 17 },
          { hourlyPay: 63.22 },
        ),
        'NZ-P4-3',
      ).status,
    ).toBe('NOT_MET');
    expect(
      check(
        smcInput(
          { ...fourPoints, pointsMonthsInLast36: 18 },
          { hourlyPay: 63.21 },
        ),
        'NZ-P4-3',
      ).status,
    ).toBe('NOT_MET');
  });
  it('scores qualifications and only documented registration and eligible post-registration work', () => {
    const q: Partial<Smc> = {
      claim: 'qualification',
      qualification: 'nz-masters',
      holdsBachelor: true,
      qualificationRecognised: true,
      nzMastersFullTimeWeeks: 30,
    };
    expect(check(smcInput(q), 'NZ-P4-3').status).toBe('MET');
    expect(
      check(smcInput({ ...q, nzMastersFullTimeWeeks: 29 }), 'NZ-P4-3').status,
    ).toBe('NOT_MET');
    expect(
      check(smcInput({ ...q, qualificationRecognised: undefined }), 'NZ-P4-3')
        .status,
    ).toBe('UNKNOWN');
    expectDecision(
      smcInput({ ...q, qualificationRecognised: false }),
      'NZ-SMC',
      'NZ-P4-3',
      'NOT_MET',
    );
    const r: Partial<Smc> = {
      claim: 'registration',
      sr330Registration: true,
      registrationPoints: 3,
      accrualStarted: '2024-11-23',
      pointsMonthsInLast48: 24,
      workEvidenceVerified: true,
    };
    expect(check(smcInput(r), 'NZ-P4-3').status).toBe('MET');
    expect(
      check(smcInput({ ...r, pointsMonthsInLast48: 23 }), 'NZ-P4-3').status,
    ).toBe('NOT_MET');
  });
  const experience: Partial<Smc> = {
    route: 'experience',
    invitedRoute: 'experience',
    accrualStarted: '2024-11-23',
    workEvidenceVerified: true,
    directMonthsInLast10Years: 36,
    additionalNzMonthsInWindow: 24,
    minimumAdditionalHourlyPay: 40,
  };
  it('applies the published ordinary and amber rates, NZ-only amber experience and the red exclusion', () => {
    expect(
      check(smcInput(experience, { hourlyPay: 34.77 }), 'NZ-P4-4').status,
    ).toBe('MET');
    expect(
      check(smcInput(experience, { hourlyPay: 34.76 }), 'NZ-P4-4').status,
    ).toBe('NOT_MET');
    expect(
      check(
        smcInput(
          { ...experience, directNzMonthsInLast10Years: 36 },
          { occupationCode: '351311', hourlyPay: 37.93 },
        ),
        'NZ-P4-4',
      ).status,
    ).toBe('MET');
    expect(
      check(
        smcInput(
          { ...experience, directNzMonthsInLast10Years: 35 },
          { occupationCode: '351311', hourlyPay: 37.93 },
        ),
        'NZ-P4-4',
      ).status,
    ).toBe('NOT_MET');
    expect(
      check(smcInput(experience, { occupationCode: '391111' }), 'NZ-P4-4')
        .status,
    ).toBe('NOT_MET');
  });
  it('requires 120 non-RPL credits, a listed trade and separate post-qualification months', () => {
    const trades: Partial<Smc> = {
      ...experience,
      route: 'trades',
      invitedRoute: 'trades',
      tradeQualificationOrigin: 'nz',
      tradeQualificationLevel: 4,
      nzCreditsExcludingRpl: 120,
      tradeQualificationRelevant: true,
      directMonthsInLast10Years: 30,
      additionalNzMonthsInWindow: 18,
    };
    const j = { occupationCode: '321212', hourlyPay: 31.61 };
    expect(check(smcInput(trades, j), 'NZ-P4-5').status).toBe('MET');
    for (const fail of [
      { nzCreditsExcludingRpl: 119 },
      { tradeQualificationLevel: 3 },
      { additionalNzMonthsInWindow: 17 },
      { directMonthsInLast10Years: 29 },
    ])
      expect(check(smcInput({ ...trades, ...fail }, j), 'NZ-P4-5').status).toBe(
        'NOT_MET',
      );
    expect(
      check(
        smcInput({ ...trades, tradeQualificationOrigin: 'overseas' }, j),
        'NZ-P4-5',
      ).status,
    ).toBe('UNKNOWN');
  });
  it.each([
    [false, 'NOT_MET'],
    [undefined, 'UNKNOWN'],
    [true, 'MET'],
  ] as const)(
    'checks overseas trade IQA %s on the application date',
    (iqa, status) => {
      const input = smcInput(
        {
          ...experience,
          route: 'trades',
          invitedRoute: 'trades',
          tradeQualificationOrigin: 'overseas',
          tradeQualificationRelevant: true,
          tradeQualificationLevel: 4,
          overseasTradeIqa: iqa,
          directMonthsInLast10Years: 30,
          additionalNzMonthsInWindow: 18,
        },
        { occupationCode: '321211' },
      );
      expectDecision(input, 'NZ-SMC', 'NZ-P4-5', status);
    },
  );
  it('uses the actual Appendix 13 pay for the current Tier 1 occupation and its service contract', () => {
    expect(check(greenInput({}, { hourlyPay: 72.8 }), 'NZ-P5-2').status).toBe(
      'MET',
    );
    expect(check(greenInput({}, { hourlyPay: 72.79 }), 'NZ-P5-2').status).toBe(
      'NOT_MET',
    );
    for (const [verified, status] of [
      [undefined, 'UNKNOWN'],
      [false, 'NOT_MET'],
    ] as const)
      expectDecision(
        greenInput({ rowRequirementsVerified: verified }),
        'NZ-GREEN-LIST',
        'NZ-P5-2',
        status,
      );
    const j: Partial<Job> = {
      contract: 'services',
      contractMonths: 6,
      hourlyPay: 109.2,
    };
    expect(
      check(greenInput({ contractorRelevantYears: 10 }, j), 'NZ-P5-2').status,
    ).toBe('MET');
    expect(
      check(greenInput({ contractorRelevantYears: 9 }, j), 'NZ-P5-2').status,
    ).toBe('NOT_MET');
  });
  it.each([
    ['offshore', true, undefined, 'MET'],
    ['onshore work visa', false, 'work', 'MET'],
    [
      'another eligible onshore temporary or resident visa',
      false,
      'other-eligible-temporary-or-resident',
      'MET',
    ],
    [
      'onshore Interim Visa during renewal',
      false,
      'interim-work-renewal',
      'NOT_MET',
    ],
    ['onshore other Interim Visa', false, 'other-interim-work', 'NOT_MET'],
    [
      'Interim Visa with no location supplied',
      undefined,
      'other-interim-work',
      'NOT_MET',
    ],
    ['limited visa', false, 'limited', 'NOT_MET'],
    ['transit visa', false, 'transit', 'NOT_MET'],
    ['onshore visa not identified', false, 'other', 'UNKNOWN'],
    ['onshore visa omitted', false, undefined, 'UNKNOWN'],
    ['location and visa omitted', undefined, undefined, 'UNKNOWN'],
  ] as const)(
    'checks Tier 1 lodgement for %s',
    (_label, filingFromOverseas, currentVisa, status) => {
      expectDecision(
        greenInput({ currentVisa: undefined }),
        'NZ-GREEN-LIST',
        'NZ-RESIDENCE-FILING',
        status,
        { filingFromOverseas, currentVisa },
      );
      expectDecision(
        greenInput({ filingFromOverseas, currentVisa }),
        'NZ-GREEN-LIST',
        'NZ-RESIDENCE-FILING',
        status,
        {},
      );
    },
  );
  it('combines eligible Tier 2 and high-pay months but excludes ordinary care months and WI21 experience', () => {
    const g: Partial<Green> = {
      tier: 'work',
      accrualStarted: '2024-11-23',
      currentVisa: 'work',
      distinctMonthsAndEarningsVerified: true,
    };
    const j = { occupationCode: '712111', hourlyPay: 41.09 };
    const tier2: Period = {
      ...period,
      kind: 'tier2',
      monthsInWindow: 18,
      occupationCode: '712111',
      minimumHourlyPay: 41.09,
      occupationRequirementsVerified: true,
    };
    const high: Period = {
      ...period,
      kind: 'high-pay',
      monthsInWindow: 6,
      minimumHourlyPay: 63.22,
    };
    const input = (extra: Period, changes?: Partial<Green>) =>
      greenInput({ ...g, periods: [tier2, extra], ...changes }, j);
    expect(pathway(input(high), 'NZ-GREEN-LIST').status).toBe('MET');
    expect(check(input({ ...high, kind: 'care' }), 'NZ-P5-3').status).toBe(
      'NOT_MET',
    );
    expect(check(input({ ...high, visa: 'WI21' }), 'NZ-P5-3').status).toBe(
      'NOT_MET',
    );
    expect(
      check(input({ ...high, minimumHourlyPay: 63.21 }), 'NZ-P5-3').status,
    ).toBe('NOT_MET');
    expectDecision(
      input(high, { currentVisa: 'other' }),
      'NZ-GREEN-LIST',
      'NZ-P5-1',
      'UNKNOWN',
      {},
    );
    expect(
      check(greenInput(g, { ...j, hourlyPay: 41.08 }), 'NZ-P5-3-JOB').status,
    ).toBe('NOT_MET');
  });
  it.each([
    ['tier2', '241111', 'NZ-GREEN-LIST', 'NZ-P5-3'],
    ['care', '423313', 'NZ-SECTOR', 'NZ-P6-WORK'],
    ['transport', '899211', 'NZ-SECTOR', 'NZ-P6-WORK'],
  ] as const)(
    'requires qualifying %s work before counting supplementary months',
    (kind, code, pathId, checkId) => {
      const highPay: Period = {
        ...period,
        occupationCode: '261313',
        kind: 'high-pay',
        minimumHourlyPay: 70,
        guaranteedWeeklyHours: 40,
      };
      const native: Period = {
        ...highPay,
        kind,
        occupationCode: code,
        occupationRequirementsVerified: true,
        monthsInWindow: 6,
        accrualStarted: '2026-05-23',
      };
      const input = (periods: Period[], verified: boolean | undefined) => {
        const work = {
          accrualStarted: periods[0]?.accrualStarted,
          currentVisa: 'work' as const,
          periods,
          distinctMonthsAndEarningsVerified: verified,
        };
        const offer = {
          occupationCode: code,
          hourlyPay: 70,
          guaranteedWeeklyHours: 40,
        };
        return kind === 'tier2'
          ? greenInput({ ...work, tier: 'work' }, offer)
          : sectorInput(
              { ...work, category: kind, maritimeCertificateHeld: true },
              offer,
            );
      };
      expectDecision(input([highPay], true), pathId, checkId, 'NOT_MET');
      const balance = { ...highPay, monthsInWindow: 18 };
      const mixed = [balance, native];
      expectDecision(input(mixed, true), pathId, checkId, 'MET');
      expectDecision(input(mixed, false), pathId, checkId, 'NOT_MET');
      expectDecision(input(mixed, undefined), pathId, checkId, 'UNKNOWN');
      // The extra high-pay months cannot resolve an unverified or ineligible sector period.
      const prior24 = { ...highPay, accrualStarted: '2024-05-23' };
      for (const [visa, status] of [
        [undefined, 'UNKNOWN'],
        ['WI21', 'NOT_MET'],
      ] as const)
        expectDecision(
          input([prior24, { ...native, visa }], true),
          pathId,
          checkId,
          status,
        );
      expectDecision(
        input([highPay, { ...native, monthsInWindow: 0 }], true),
        pathId,
        checkId,
        'NOT_MET',
      );
    },
  );
  it('applies a new wage rate from its first day (SR5.15.1)', () => {
    const input = (accrualStarted: string) =>
      greenInput(
        { tier: 'work', accrualStarted },
        { occupationCode: '721216', hourlyPay: 38.59 },
      );
    // The median wage plus 15% is $38.59 to 8 March 2026 and $40.25 from 9 March.
    expect(check(input('2026-03-08'), 'NZ-P5-3-JOB').status).toBe('MET');
    expect(check(input('2026-03-09'), 'NZ-P5-3-JOB').status).toBe('NOT_MET');
  });
  it('honours the five-calendar-month wage lock and the separate fixed care wage and employment list', () => {
    const input = (grant: string) =>
      greenInput(
        { tier: 'work', accrualStarted: '2026-03-10', visaGranted: grant },
        { occupationCode: '721216', hourlyPay: 38.59 },
      );
    expect(check(input('2025-10-10'), 'NZ-P5-3-JOB').status).toBe('MET');
    expect(check(input('2025-10-09'), 'NZ-P5-3-JOB').status).toBe('NOT_MET');
    expect(
      check(sectorInput({}, { occupationCode: '431411' }), 'NZ-P6-1').status,
    ).toBe('NOT_MET');
    expect(check(sectorInput({}, { hourlyPay: 28.24 }), 'NZ-P6-1').status).toBe(
      'NOT_MET',
    );
    expect(
      check(sectorInput({}, { sleepHoursExcluded: true }), 'NZ-P6-1').status,
    ).toBe('UNKNOWN');
    expectDecision(
      sectorInput(
        {},
        { sleepHoursExcluded: true, sleepExclusionVerified: false },
      ),
      'NZ-SECTOR',
      'NZ-P6-1',
      'NOT_MET',
    );
    expect(
      check(
        sectorInput({ periods: [{ ...period, visa: 'other-interim-work' }] }),
        'NZ-P6-WORK',
      ).status,
    ).toBe('MET');
    expect(
      check(
        sectorInput({ periods: [{ ...period, monthsInWindow: 23 }] }),
        'NZ-P6-WORK',
      ).status,
    ).toBe('NOT_MET');
    expectDecision(
      sectorInput({ currentVisa: 'other-interim-work' }),
      'NZ-SECTOR',
      'NZ-P6-VISA',
      'NOT_MET',
      {},
    );
  });
  it.each([
    ['tier2', 'NZ-GREEN-LIST', 'NZ-P5-3-JOB', 'NZ-P5-3'],
    ['care', 'NZ-SECTOR', 'NZ-P6-1', 'NZ-P6-WORK'],
  ] as const)(
    'checks the occupation code against a retained %s role',
    (kind, pathId, jobId, workId) => {
      const work = {
        ...sector,
        maintainedRemovedOccupation: true,
        archivedHourlyFloor: 28.25,
        periods: [
          {
            ...period,
            kind,
            occupationCode: undefined,
            occupationRequirementsVerified: true,
            maintainedRemovedOccupation: true,
            archivedHourlyFloor: 28.25,
          },
        ],
      };
      const offer = { occupationCode: undefined };
      const input =
        kind === 'tier2'
          ? greenInput({ ...work, tier: 'work' }, offer)
          : sectorInput(work, offer);
      expectDecision(input, pathId, jobId, 'UNKNOWN');
      expectDecision(input, pathId, workId, 'UNKNOWN');
    },
  );
  it('requires maritime credentials at application and protects qualifying road occupations', () => {
    expect(pathway(seaInput(true), 'NZ-SECTOR').status).toBe('MET');
    expect(check(seaInput(false), 'NZ-P6-2').status).toBe('NOT_MET');
    expect(check(seaInput(false), 'NZ-P6-WORK').status).toBe('MET');
    const bus = (
      applicationDate: string,
      history: Sector['transport'] = {},
    ) => {
      const t = {
        aewvAppliedOn: applicationDate,
        busOperatorEligible: true,
        qualifyingBeforeRemoval: false,
        offerOn: '2025-01-01',
        ...history,
      };
      return sectorInput(
        {
          category: 'transport',
          periods: [
            {
              ...seaPeriod,
              occupationCode: '731211',
              minimumHourlyPay: 28,
              transport: t,
            },
          ],
          transport: t,
        },
        { occupationCode: '731211', hourlyPay: 28 },
      );
    };
    expect(pathway(bus('2024-04-06'), 'NZ-SECTOR').status).toBe('MET');
    expect(check(bus('2024-04-07'), 'NZ-P6-2').status).toBe('NOT_MET');
    const missingGrant = bus('2024-04-07', {
      offerOn: '2024-04-06',
      employmentSignedOn: '2024-04-06',
      startedOn: '2024-04-10',
    });
    expectDecision(missingGrant, 'NZ-SECTOR', 'NZ-P6-2', 'UNKNOWN');
    expectDecision(missingGrant, 'NZ-SECTOR', 'NZ-P6-WORK', 'UNKNOWN');
  });
});

// Amendment Circular 2026-38 (SRC-821) replaces Appendix 13 on 8 March 2027.
// An application is decided under the list in force when it is made (SRC-071
// s72(1)); SR5.10(b) and SR5.15(l) let work in an occupation removed from
// Tier 2 carry on.
describe('task 256: the Green List of 8 March 2027', () => {
  const [oneBefore, oneSince] = Object.values(v.greenTierOneCodes.value);
  const [twoBefore, twoSince] = Object.values(v.greenTierTwoCodes.value);
  it('takes 18 occupations off the list and moves the special needs teachers to Tier 1', () => {
    // Read from the circular's two tables (pp4–25 and pp26–28).
    expect([...twoSince].sort()).toEqual([
      '121313',
      '134311',
      '241111',
      '249311',
      '334111',
      '334113',
      '334114',
      '341111',
      '442111',
      '721211',
      '721212',
      '721213',
      '721214',
      '721215',
      '721216',
      '831212',
    ]);
    // 149 six-digit codes and unit group 2523 (dental specialists).
    expect(new Set(oneSince).size).toBe(150);
    expect(new Set(oneBefore).size).toBe(147);
    expect(new Set(twoBefore).size).toBe(37);
    const off = (from: string[], to: string[]) =>
      from.filter((code) => !to.includes(code)).sort();
    expect(off(oneBefore, oneSince)).toEqual(['272111']);
    expect(off(oneSince, oneBefore)).toEqual([
      '241511',
      '241512',
      '241513',
      '241599',
    ]);
    expect(off(twoBefore, twoSince)).toEqual(
      [
        ...Object.keys(v.greenListRemoved.value).filter((c) => c !== '272111'),
        ...Object.keys(v.greenListMoved.value),
      ].sort(),
    );
    expect(Object.keys(v.greenListRemoved.value)).toHaveLength(18);
  });

  const job = { hourlyPay: 60, contract: 'permanent' as const };
  const straight = (code: string, date: string, locale?: 'zh-CN') =>
    pathway(greenInput({}, { ...job, occupationCode: code }), 'NZ-GREEN-LIST', {
      date,
      locale,
    }).checks.find((c) => c.id === 'NZ-P5-2')!;
  it.each([
    ['272111', 'MET', 'NOT_MET'],
    ['241511', 'NOT_MET', 'MET'],
    ['241599', 'NOT_MET', 'MET'],
    ['254415', 'MET', 'MET'],
  ] as const)(
    'reads Tier 1 on the application date: %s is %s on 7 March 2027 and %s from the 8th',
    (code, before, since) => {
      expect(straight(code, '2027-03-07').status).toBe(before);
      expect(straight(code, '2027-03-08').status).toBe(since);
    },
  );
  it('says first why a removed or moved occupation is not on Tier 1', () => {
    expect(straight('272111', '2027-03-08', 'zh-CN').explanation).toMatch(
      /^272111 自 2027-03-08 起移出绿名单，这天起递交的不能再按 Tier 1 申请。/,
    );
    expect(straight('272111', '2027-03-08').explanation).toMatch(
      /^Occupation 272111 left the Green List on 2027-03-08/,
    );
    expect(straight('241511', '2027-03-07', 'zh-CN').explanation).toMatch(
      /^241511 到 2027-03-08 才由 Tier 2 移到 Tier 1，在那之前递交须选 Tier 2。/,
    );
    expect(straight('241511', '2027-03-07').explanation).toMatch(
      /^Occupation 241511 moves from Tier 2 to Tier 1 only on 2027-03-08/,
    );
    for (const [code, date] of [
      ['272111', '2027-03-07'],
      ['241511', '2027-03-08'],
      ['254415', '2027-03-08'],
    ])
      expect(straight(code, date).explanation).not.toContain('2027-03-08');
  });

  type Kept = Pick<Period, 'accrualStarted' | 'maintainedRemovedOccupation'>;
  const row = (kept: Kept, update: Partial<Period> = {}): Period => ({
    kind: 'tier2',
    monthsInWindow: 24,
    occupationCode: '322313',
    visa: 'work',
    minimumHourlyPay: 60,
    guaranteedWeeklyHours: 40,
    occupationRequirementsVerified: true,
    ...kept,
    ...update,
  });
  const work = (periods: Period[], code = '322313', kept?: Kept) =>
    greenInput(
      {
        tier: 'work',
        accrualStarted: periods[0].accrualStarted,
        maintainedRemovedOccupation: periods[0].maintainedRemovedOccupation,
        ...kept,
        periods,
        distinctMonthsAndEarningsVerified: true,
      },
      { ...job, occupationCode: code },
    );
  const statuses = (input: NzSkilledAnswers, date: string) =>
    ['NZ-P5-3-JOB', 'NZ-P5-3'].map((id) => check(input, id, date).status);

  it('keeps every conclusion for an application made before the change', () => {
    for (const maintainedRemovedOccupation of [undefined, false, true])
      expect(
        statuses(
          work([
            row({ accrualStarted: '2025-03-07', maintainedRemovedOccupation }),
          ]),
          '2027-03-07',
        ),
      ).toEqual(['MET', 'MET']);
  });
  it.each([
    // Began counting before the change and stayed (SR5.10(b), SR5.15(l)).
    ['2025-03-08', '2027-03-08', true, 'MET'],
    ['2027-03-07', '2029-03-07', true, 'MET'],
    // Began on or after it: not work in a Tier 2 occupation (SR5.15(a)).
    ['2027-03-08', '2029-03-08', true, 'NOT_MET'],
    ['2027-03-20', '2029-04-01', true, 'NOT_MET'],
    ['2027-03-20', '2029-04-01', undefined, 'NOT_MET'],
    // The 30 months before applying must reach back before the change.
    ['2026-01-01', '2029-09-07', true, 'MET'],
    ['2026-01-01', '2029-09-08', true, 'NOT_MET'],
    // Not answered, or left the occupation (PD-671).
    ['2025-03-08', '2027-03-08', undefined, 'UNKNOWN'],
    ['2025-03-08', '2027-03-08', false, 'UNKNOWN'],
  ] as const)(
    'counts a welder from %s who applies on %s and stayed in the occupation (%s) as %s',
    (accrualStarted, date, maintainedRemovedOccupation, status) => {
      const input = work([
        row({ accrualStarted, maintainedRemovedOccupation }),
      ]);
      expect(statuses(input, date)).toEqual([status, status]);
      for (const id of ['NZ-P5-3-JOB', 'NZ-P5-3']) {
        const pending = check(input, id, date).pendingDetails ?? [];
        expect(pending.includes('PD-671'), id).toBe(
          maintainedRemovedOccupation === false,
        );
      }
    },
  );
  it('carries on to a later job in the same occupation, from work that qualified before the change', () => {
    const [first, second]: Kept[] = [
      { accrualStarted: '2026-06-01', maintainedRemovedOccupation: true },
      { accrualStarted: '2027-07-01', maintainedRemovedOccupation: true },
    ];
    const jobs = (update: Partial<Period> = {}, later = second) => [
      row(first, { monthsInWindow: 12, ...update }),
      row(later, { monthsInWindow: 12 }),
    ];
    const on = '2028-07-01';
    expect(statuses(work(jobs()), on)).toEqual(['MET', 'MET']);
    // The first job did not count, so nothing had begun before the change.
    expect(statuses(work(jobs({ visa: 'WI22' })), on)).toEqual([
      'NOT_MET',
      'NOT_MET',
    ]);
    // Work in another occupation is not work in this one.
    expect(
      check(work(jobs({ occupationCode: '721214' })), 'NZ-P5-3', on).status,
    ).toBe('NOT_MET');
    // Months after leaving the occupation do not count.
    expect(
      check(
        work(jobs({}, { ...second, maintainedRemovedOccupation: false })),
        'NZ-P5-3',
        on,
      ).status,
    ).toBe('NOT_MET');
  });
  it('leaves open the months before the change for a welder who moved to an occupation still listed', () => {
    const input = work(
      [
        row(
          { accrualStarted: '2025-09-01', maintainedRemovedOccupation: false },
          { monthsInWindow: 17 },
        ),
        row(
          { accrualStarted: '2027-02-01' },
          { monthsInWindow: 7, occupationCode: '721214' },
        ),
      ],
      '721214',
      { accrualStarted: '2025-09-01' },
    );
    expect(statuses(input, '2027-09-01')).toEqual(['MET', 'UNKNOWN']);
    const months = check(input, 'NZ-P5-3', '2027-09-01');
    expect(months.pendingDetails).toEqual(['PD-671']);
    expect(months.explanation).toMatch(
      /^Work as 322313, off Tier 2 since 2027-03-08, counts only if you began counting before then and have stayed in the occupation \(SR5\.15\(l\)\)\. The instructions do not say whether the months before the removal still count/,
    );
  });
  it('takes the archived pay of a removed occupation from the published table', () => {
    // SR5.15.1: a welder earns 1.3 times the median wage, $41.09 from
    // 28 February 2024 and $43.63 from 18 August 2025.
    const paid = (minimumHourlyPay: number) => {
      const kept: Kept = {
        accrualStarted: '2025-08-17',
        maintainedRemovedOccupation: true,
      };
      const input = work([row(kept, { minimumHourlyPay })]);
      input.job.hourlyPay = minimumHourlyPay;
      return statuses(input, '2027-08-17');
    };
    expect(paid(41.09)).toEqual(['MET', 'MET']);
    expect(paid(41.08)).toEqual(['NOT_MET', 'NOT_MET']);
  });
  it('points a special needs teacher on Tier 2 to Tier 1, and still counts the work', () => {
    const kept: Kept = {
      accrualStarted: '2025-03-08',
      maintainedRemovedOccupation: true,
    };
    const input = work([row(kept, { occupationCode: '241511' })], '241511');
    expect(statuses(input, '2027-03-08')).toEqual(['MET', 'MET']);
    expect(check(input, 'NZ-P5-3-JOB', '2027-03-08').explanation).toMatch(
      /^Occupation 241511 moved from Tier 2 to Tier 1 on 2027-03-08; choose Tier 1 to apply directly/,
    );
    expect(check(input, 'NZ-P5-3-JOB', '2027-03-07').explanation).not.toContain(
      '2027-03-08',
    );
  });
  it('counts Tier 2 work that tops up care work by the same rule', () => {
    const topUp = (accrualStarted: string, stayed: boolean | undefined) => {
      const input = sectorInput({
        accrualStarted: '2025-10-01',
        periods: [
          {
            ...period,
            accrualStarted: '2025-10-01',
            monthsInWindow: 12,
          },
          row(
            { accrualStarted, maintainedRemovedOccupation: stayed },
            { monthsInWindow: 12 },
          ),
        ],
      });
      return check(input, 'NZ-P6-WORK', '2028-03-08');
    };
    expect(topUp('2027-03-07', true).status).toBe('MET');
    expect(topUp('2027-03-08', true).status).toBe('NOT_MET');
    expect(topUp('2027-03-07', false)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-671'],
    });
  });
  it('leaves an occupation removed before the lists on file to the archived pay the applicant confirms', () => {
    const kept: Kept = {
      accrualStarted: '2025-03-07',
      maintainedRemovedOccupation: true,
    };
    const input = work(
      [
        row(kept, {
          occupationCode: '399999',
          minimumHourlyPay: 32,
          archivedHourlyFloor: 32,
        }),
      ],
      '399999',
    );
    input.green!.archivedHourlyFloor = 32;
    input.job.hourlyPay = 32;
    for (const date of ['2027-03-07', '2027-03-08'])
      expect(statuses(input, date)).toEqual(['MET', 'MET']);
  });
});

// SR3.10.5 and SR5.15.1 publish each wage table as a multiple of the median
// wage, on the same dates: a yearly update adds a row to every table.
describe('wage tables', () => {
  type Table = { value: Record<string, number> };
  it.each([
    [
      'SMC',
      v.smcRateBase,
      [
        [v.smcRateOrdinary, 1.1],
        [v.smcRateAmber, 1.2],
        [v.smcRateOneHalf, 1.5],
        [v.smcRateTwice, 2],
        [v.smcRateTriple, 3],
      ],
    ],
    [
      'Green List',
      v.greenRateBase,
      [
        [v.greenRatePlus15, 1.15],
        [v.greenRatePlus30, 1.3],
        [v.greenRatePlus50, 1.5],
        [v.greenRateTwice, 2],
      ],
    ],
  ] as [string, Table, [Table, number][]][])(
    '%s tables share their dates and multiples',
    (_, base, tables) => {
      // SR5.15.1 lists $31.96, $35.96 and $41.49 from 4 July 2022, not
      // multiples of $27.76 (checked against the source).
      const published = new Map([
        [v.greenRatePlus15, 31.96],
        [v.greenRatePlus30, 35.96],
        [v.greenRatePlus50, 41.49],
      ] as [Table, number][]);
      for (const [table, factor] of tables) {
        expect(Object.keys(table.value)).toEqual(Object.keys(base.value));
        for (const [date, rate] of Object.entries(table.value))
          if (date === '2022-07-04' && published.has(table))
            expect(rate).toBe(published.get(table));
          else
            expect(
              Math.abs(rate - base.value[date] * factor),
              `${date} × ${factor}`,
            ).toBeLessThan(0.01);
      }
    },
  );
});
