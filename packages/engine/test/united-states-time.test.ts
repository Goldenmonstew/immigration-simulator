import { describe, expect, test } from 'vitest';
import { evaluateUnitedStatesFull } from '../src';
import type { UsFullRequest, UsNaturalizationAnswers, UsCrime } from '../src';

const base: UsFullRequest = {
  pathway: 'US-NATURALIZATION',
  simulationDate: '2026-12-22',
  dateOfBirth: '1990-05-01',
  permanentResident: '2023-03-01',
  conditional: 'none',
  stateResidenceFrom: '2024-01-01',
  trips: [],
  locale: 'en',
};
const spouse: UsFullRequest = {
  ...base,
  pathway: 'US-SPOUSE',
  permanentResident: '2024-09-01',
  stateResidenceFrom: '2024-10-01',
  marriage: { married: '2023-06-01', spouseCitizenSince: '2015-01-01' },
};

function run(request: UsFullRequest) {
  const [pathway] = evaluateUnitedStatesFull(request).columns[0].pathways;
  return pathway;
}
const dates = (request: UsFullRequest) => {
  const { status, earliestDate, timeStatus, timeEarliestDate } = run(request);
  return { status, earliestDate, timeStatus, timeEarliestDate };
};
const future = (timeEarliestDate: string) => ({
  status: 'UNKNOWN',
  earliestDate: undefined,
  timeStatus: 'FUTURE',
  timeEarliestDate,
});

describe('United States time-only dates', () => {
  test('general naturalization with other conditions blank', () => {
    expect(dates(base)).toEqual(future('2027-12-02'));
  });

  test('early filing lets the district months finish before the interview', () => {
    const request = { ...base, stateResidenceFrom: '2027-11-01' };
    expect(dates(request)).toEqual(future('2027-12-02'));
    const district = run(request).checks.find(
      (item) => item.id === 'US-C14-DISTRICT',
    );
    expect(district?.filingStatus).toBe('MET');
    expect(district?.explanation).toContain('2028-02-01');
  });

  test('district months that finish after the 5-year date wait for them', () => {
    // 3 months from 2027-12-15 end on 2028-03-15, after the 2028-03-01 anniversary.
    expect(dates({ ...base, stateResidenceFrom: '2027-12-15' })).toEqual(
      future('2028-03-15'),
    );
  });

  test('an absence of over 6 months is presumed to break residence', () => {
    const request = {
      ...base,
      trips: [{ departed: '2025-01-10', returned: '2025-08-15' }],
    };
    expect(dates(request)).toEqual(future('2030-02-16'));
    expect(run(request).assumptions.join(' ')).toContain('2027-12-02');
  });

  test('a long absence delays the date', () => {
    expect(
      dates({
        ...base,
        trips: [{ departed: '2024-01-10', returned: '2025-02-15' }],
      }),
    ).toEqual(future('2029-08-19'));
  });

  test('citizen spouse', () => {
    expect(dates(spouse)).toEqual(future('2027-06-03'));
  });

  test('no date without the state start date or the trips', () => {
    for (const request of [
      { ...base, stateResidenceFrom: undefined },
      { ...base, trips: undefined },
    ]) {
      const { timeStatus, timeEarliestDate } = dates(request);
      expect(timeStatus).toBeUndefined();
      expect(timeEarliestDate).toBeUndefined();
    }
  });

  test('an unmet condition keeps the date', () => {
    const request = { ...base, naturalization: { murderConviction: true } };
    expect(dates(request)).toEqual({
      ...future('2027-12-02'),
      status: 'NOT_MET',
    });
  });

  test('timing already met', () => {
    const request = {
      ...base,
      permanentResident: '2018-03-01',
      stateResidenceFrom: '2018-03-01',
    };
    const result = dates(request);
    expect(result.timeStatus).toBe('MET');
    expect(result.timeEarliestDate).toBeUndefined();
    expect(result.earliestDate).toBeUndefined();
  });

  test('paper filing moves a weekend date to the next business day', () => {
    // 2027-12-04 is a Saturday.
    const request: UsFullRequest = {
      ...base,
      permanentResident: '2023-03-03',
      fees: { channel: 'paper' },
    };
    expect(dates({ ...request, fees: { channel: 'online' } })).toEqual(
      future('2027-12-04'),
    );
    expect(dates(request)).toEqual(future('2027-12-06'));
  });

  test('no date when the time condition is out of reach for 10 years', () => {
    const trips = Array.from({ length: 14 }, (_, i) => [
      { departed: `${2023 + i}-01-01`, returned: `${2023 + i}-06-20` },
      { departed: `${2023 + i}-06-25`, returned: `${2023 + i}-12-10` },
    ]).flat();
    const { timeStatus, timeEarliestDate } = dates({ ...base, trips });
    expect(timeStatus).toBeUndefined();
    expect(timeEarliestDate).toBeUndefined();
  });

  test('other pathways give no time-only fields', () => {
    const { timeStatus, timeEarliestDate } = dates({
      ...base,
      pathway: 'US-CONDITIONS',
    });
    expect(timeStatus).toBeUndefined();
    expect(timeEarliestDate).toBeUndefined();
  });

  test('a fully met filing stage has an earliest date instead', () => {
    const noCrime: UsCrime = {
      unclassifiedRecord: false,
      cimtCount: 0,
      convictionCount: 0,
      combinedSentenceMonths: 0,
      confinementDays: 0,
      controlledSubstance: 'none',
      duiCount: 0,
    };
    const naturalization: UsNaturalizationAnswers = {
      lawfulAdmission: 'cleared',
      removalProcess: 'none',
      residenceThroughOath: true,
      lprResidenceYears: 8,
      english: 'passed',
      civics: 'passed',
      disability: { requested: false },
      goodMoralCharacter: 'cleared',
      murderConviction: false,
      aggravatedFelonyConvictedOn: 'none',
      persecutionBar: false,
      statutoryPeriodCrime: noCrime,
      otherGmcBar: 'cleared',
      falseOralTestimony: false,
      benefitsAndSupport: 'clear',
      constitutionalAttachment: true,
      party: { membership: 'none' },
      selectiveService: 'registered',
      warDesertionOrAlienageExemption: 'cleared',
      oath: 'willing',
      titlesRenounced: true,
      truthfulApplication: true,
    };
    const result = dates({ ...base, naturalization });
    expect(result.status).toBe('FUTURE');
    expect(result.earliestDate).toBe('2027-12-02');
    expect(result.timeStatus).toBeUndefined();
    expect(result.timeEarliestDate).toBeUndefined();
  });
});
