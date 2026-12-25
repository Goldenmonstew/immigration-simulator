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

const noCrime: UsCrime = {
  unclassifiedRecord: false,
  cimtCount: 0,
  convictionCount: 0,
  combinedSentenceMonths: 0,
  confinementDays: 0,
  controlledSubstance: 'none',
  duiCount: 0,
};
// Every filing requirement other than time met.
const complete: UsNaturalizationAnswers = {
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
    const result = dates({ ...base, naturalization: complete });
    expect(result.status).toBe('FUTURE');
    expect(result.earliestDate).toBe('2027-12-02');
    expect(result.timeStatus).toBeUndefined();
    expect(result.timeEarliestDate).toBeUndefined();
  });
});

// The ten years before filing (INA 313(c)–(d); 8 CFR 313.3(b)): filing is
// possible from the day after the tenth anniversary of leaving.
describe('ten years since party membership ended', () => {
  type Party = NonNullable<UsNaturalizationAnswers['party']>;
  const member = (party: Party, request = base): UsFullRequest => ({
    ...request,
    naturalization: { constitutionalAttachment: true, party },
  });
  const left = (endedOn: string, extra: Party = {}): Party => ({
    membership: 'former',
    endedOn,
    exception: 'none',
    ...extra,
  });
  const check = (request: UsFullRequest, id: string) =>
    run(request).checks.find((item) => item.id === id);

  test('ending after the other time requirements, they move the date', () => {
    const request = member(left('2018-03-01'));
    expect(dates(request)).toEqual(future('2028-03-02'));
    expect(check(request, 'US-C09-ATTACHMENT')?.status).toBe('MET');
    expect(check(request, 'US-TIME-PARTY')).toMatchObject({
      title: '10 years since party membership ended',
      status: 'NOT_MET',
      explanation: expect.stringContaining('from 2028-03-02'),
    });
  });

  test('ending before them, they leave the date and are still listed until then', () => {
    const request = member(left('2017-06-01'));
    expect(dates(request)).toEqual(future('2027-12-02'));
    expect(check(request, 'US-TIME-PARTY')).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringContaining('from 2027-06-02'),
    });
    // The tenth anniversary is the assessment date, then the day before it.
    expect(check(member(left('2016-12-22')), 'US-TIME-PARTY')).toBeDefined();
    expect(check(member(left('2016-12-21')), 'US-TIME-PARTY')).toBeUndefined();
  });

  test('citizen spouse', () => {
    expect(dates(member(left('2018-01-10'), spouse))).toEqual(
      future('2028-01-11'),
    );
  });

  test('every time requirement is assessed again on the later date', () => {
    // On 2028-07-01 the applicant has been away for over 6 months, so the
    // date waits until at most 180 days of that trip are in the 5 years.
    const trips = [{ departed: '2027-12-10', returned: '2028-08-20' }];
    expect(dates({ ...base, trips })).toEqual(future('2027-12-02'));
    expect(dates(member(left('2018-06-30'), { ...base, trips }))).toEqual(
      future('2033-02-22'),
    );
  });

  test('leaving today gives a date past the usual 10-year search', () => {
    expect(dates(member(left(base.simulationDate)))).toEqual(
      future('2036-12-23'),
    );
  });

  test('with everything else met, the pathway waits for the date', () => {
    const request = {
      ...base,
      naturalization: { ...complete, party: left('2018-03-01') },
    };
    expect(dates(request)).toEqual({
      status: 'FUTURE',
      earliestDate: '2028-03-02',
      timeStatus: undefined,
      timeEarliestDate: undefined,
    });
  });

  test('the receipt date decides, on paper the next business day', () => {
    // The tenth anniversary, 2026-12-26, is a Saturday.
    const saturday = {
      ...base,
      simulationDate: '2026-12-26',
      permanentResident: '2018-03-01',
    };
    const on = (channel: 'paper' | 'online') =>
      member(left('2016-12-26'), { ...saturday, fees: { channel } });
    expect(dates(on('online'))).toEqual(future('2026-12-27'));
    expect(dates(on('paper'))).toEqual(future('2026-12-28'));
    expect(check(on('online'), 'US-TIME-PARTY')).toBeDefined();
    expect(check(on('paper'), 'US-TIME-PARTY')).toBeUndefined();
  });

  test.each([
    [
      'a current member',
      left('2018-03-01', { membership: 'current' }),
      'NOT_MET',
    ],
    [
      'an exception',
      left('2018-03-01', { exception: 'involuntary' }),
      'UNKNOWN',
    ],
    ['leaving before 16', left('2018-03-01', { ageEnded: 15 }), 'UNKNOWN'],
    ['no date of leaving', { membership: 'former' }, 'UNKNOWN'],
  ] as [string, Party, string][])(
    'waiting changes nothing for %s',
    (_, party, status) => {
      const request = member(party);
      expect(dates(request)).toEqual({ ...future('2027-12-02'), status });
      expect(check(request, 'US-TIME-PARTY')).toBeUndefined();
    },
  );

  // 8 CFR 313.3(b): one exemption is enough. (c)(2) keeps a functionary from
  // using operation of law and essentials of living, not age or the years.
  describe.each(['law', 'necessities'] as const)(
    'with %s chosen',
    (exception) => {
      const chosen = (endedOn: string, extra: Party = {}) =>
        left(endedOn, { exception, ...extra });

      test.each([
        [chosen('2016-12-21', { functionary: true }), 'MET'],
        [chosen('2016-12-21'), 'MET'],
        [chosen('2018-03-01', { functionary: true, ageEnded: 15 }), 'MET'],
        [chosen('2018-03-01', { functionary: true }), 'NOT_MET'],
        [chosen('2018-03-01'), 'UNKNOWN'],
        [chosen('2018-03-01', { functionary: false }), 'MET'],
        [{ membership: 'former', exception, functionary: true }, 'UNKNOWN'],
        [{ membership: 'current', exception, functionary: true }, 'NOT_MET'],
        [{ membership: 'current', exception }, 'UNKNOWN'],
      ] as [Party, string][])(
        '%j is %s on the assessment date',
        (party, status) => {
          // Military naturalization is assessed on that date.
          const request = member(party, { ...base, pathway: 'US-MILITARY' });
          expect(check(request, 'US-C09-ATTACHMENT')?.status).toBe(status);
        },
      );

      test('a functionary waits for the years like anyone else', () => {
        const request = member(chosen('2018-03-01', { functionary: true }));
        expect(dates(request)).toEqual(future('2028-03-02'));
        expect(check(request, 'US-TIME-PARTY')?.status).toBe('NOT_MET');
        expect(check(request, 'US-C09-ATTACHMENT')?.status).toBe('MET');
      });

      test('the rule on functionaries is cited', () => {
        const cited = (party: Party) =>
          ['US-C09-ATTACHMENT', 'US-TIME-PARTY'].map((id) =>
            check(member(party), id)?.sources.some(
              ({ srcId, locator }) =>
                srcId === 'SRC-294' && locator === '8 CFR 313.3(c)(2)',
            ),
          );
        expect(cited(chosen('2018-03-01', { functionary: true }))).toEqual([
          true,
          true,
        ]);
        expect(cited(left('2018-03-01'))).toEqual([false, false]);
      });
    },
  );

  // Any exemption is enough (8 CFR 313.3(b)), so until one is confirmed or
  // ruled out nothing says the applicant is barred. For two of them that
  // takes the answer on a party position.
  test.each([
    ['the exception', undefined],
    ['a party position', 'law'],
  ] as const)(
    'with %s unanswered, the years are listed as open and the date stays',
    (_, exception) => {
      const request = member(left('2018-03-01', { exception }));
      expect(dates(request)).toEqual(future('2027-12-02'));
      expect(check(request, 'US-TIME-PARTY')).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-275'],
        explanation: expect.stringContaining(
          'without an exception this is met from 2028-03-02, and with one there is no wait',
        ),
      });
      expect(check(request, 'US-C09-ATTACHMENT')).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          /^Confirm whether an exception applies/,
        ),
      });
      const zh = { ...request, locale: 'zh-CN' } as const;
      expect(check(zh, 'US-TIME-PARTY')?.explanation).toContain(
        '没有适用例外的，从 2028-03-02 起满足；有例外的不用等',
      );
      expect(check(zh, 'US-C09-ATTACHMENT')?.explanation).toMatch(
        /^请确认有没有适用的例外/,
      );
      // Past the ten years the exception no longer matters.
      const past = member(left('2016-12-21', { exception }));
      expect(check(past, 'US-TIME-PARTY')).toBeUndefined();
      expect(check(past, 'US-C09-ATTACHMENT')?.status).toBe('MET');
    },
  );

  test.each(['US-NATURALIZATION', 'US-SPOUSE', 'US-MILITARY'] as const)(
    'a current member is barred only once no exception applies (%s)',
    (pathway) => {
      const attachment = (party: Party) =>
        check(member(party, { ...spouse, pathway }), 'US-C09-ATTACHMENT');
      expect(attachment({ membership: 'current' })).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringMatching(
          /^Confirm whether an exception applies/,
        ),
      });
      expect(
        attachment({ membership: 'current', exception: 'none' })?.status,
      ).toBe('NOT_MET');
    },
  );

  test('military naturalization has no date to move', () => {
    const request = member(left('2018-03-01'), {
      ...base,
      pathway: 'US-MILITARY',
    });
    expect(dates(request)).toEqual({ status: 'NOT_MET' });
    expect(check(request, 'US-C09-ATTACHMENT')?.status).toBe('NOT_MET');
    expect(check(request, 'US-TIME-PARTY')).toBeUndefined();
  });
});
