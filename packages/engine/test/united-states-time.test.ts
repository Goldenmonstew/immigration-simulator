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

// Abroad most of every year, so 10 years do not bring the days needed.
const away = Array.from({ length: 14 }, (_, i) => [
  { departed: `${2023 + i}-01-01`, returned: `${2023 + i}-06-20` },
  { departed: `${2023 + i}-06-25`, returned: `${2023 + i}-12-10` },
]).flat();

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
    const { timeStatus, timeEarliestDate } = dates({ ...base, trips: away });
    expect(timeStatus).toBeUndefined();
    expect(timeEarliestDate).toBeUndefined();
  });

  // Age and district residence are time requirements too: with no date to
  // assess them on they are only not met yet, as the years since the green
  // card are.
  test.each([
    ['age', { dateOfBirth: '2009-06-01' }, 'US-C01-AGE'],
    ['district', { stateResidenceFrom: '2026-12-01' }, 'US-C14-DISTRICT'],
  ] as const)(
    '%s alone does not bar a pathway without a date',
    (_, own, id) => {
      const request: UsFullRequest = {
        ...base,
        permanentResident: '2018-03-01',
        ...own,
        naturalization: complete,
      };
      expect(run(request).status).toBe('FUTURE');
      for (const missing of [
        { trips: undefined },
        ...(id === 'US-C01-AGE' ? [{ stateResidenceFrom: undefined }] : []),
      ]) {
        const undated = { ...request, ...missing };
        expect(run(undated)).toMatchObject({
          status: 'UNKNOWN',
          approvalStatus: 'UNKNOWN',
        });
        expect(run(undated).checks.find((item) => item.id === id)?.status).toBe(
          'NOT_MET',
        );
        expect(
          run({
            ...undated,
            naturalization: { ...complete, murderConviction: true },
          }).status,
        ).toBe('NOT_MET');
      }
      // Military naturalization has no projected date to wait for.
      expect(
        run({
          ...request,
          pathway: 'US-MILITARY',
          dateOfBirth: '2009-06-01',
          military: { basis: 'peacetime' },
        }).status,
      ).toBe('NOT_MET');
    },
  );

  // So are the 3 years since the spouse became a citizen (task 282). They end
  // on 2028-06-01 here. Any other answer that rules out the marital union still
  // bars the pathway, whatever the date.
  describe('the years since the spouse became a citizen', () => {
    type Union = UsNaturalizationAnswers['spouse'];
    const union: Union = {
      validMarriage: true,
      livedTogetherRequiredPeriod: 'cleared',
      marriageAndCitizenshipThroughOath: true,
    };
    // Whether the spouse was a citizen for the whole period is answered for
    // the one before the assessment date. While the years still run then, a
    // "no" says just that, and the date decides.
    const no: Union = { ...union, spouseCitizenRequiredPeriod: false };
    const request = (
      answers: Union,
      missing: Partial<UsFullRequest> = {},
    ): UsFullRequest => ({
      ...spouse,
      permanentResident: '2018-03-01',
      stateResidenceFrom: '2018-03-01',
      marriage: { married: '2018-01-01', spouseCitizenSince: '2025-06-01' },
      naturalization: { ...complete, spouse: answers },
      ...missing,
    });
    const unionCheck = (of: UsFullRequest) =>
      run(of).checks.find((item) => item.id === 'US-C13-MARITAL-UNION');

    test('are waited for where there is a date', () => {
      for (const answers of [union, no]) {
        expect(run(request(answers))).toMatchObject({
          status: 'FUTURE',
          approvalStatus: 'FUTURE',
          earliestDate: '2028-06-01',
        });
        expect(unionCheck(request(answers))).toMatchObject({
          status: 'MET',
          explanation: expect.stringMatching(/^The marital-union period/),
        });
      }
    });

    describe.each([
      ['the state start date', { stateResidenceFrom: undefined }],
      ['the trips', { trips: undefined }],
    ] as const)('without %s', (_, missing) => {
      test('they alone do not bar the pathway', () => {
        for (const answers of [
          union,
          {},
          undefined,
          no,
          { spouseCitizenRequiredPeriod: false },
        ]) {
          const undated = request(answers, missing);
          expect(run(undated)).toMatchObject({
            status: 'UNKNOWN',
            approvalStatus: 'UNKNOWN',
          });
          // The first sentence, all the list of what is missing shows, says when.
          expect(unionCheck(undated)).toMatchObject({
            status: 'NOT_MET',
            filingStatus: 'NOT_MET',
            explanation: expect.stringMatching(
              /^Your spouse is a U\.S\. citizen from 2025-06-01 and reaches the required 3 years on 2028-06-01\. The marital-union period runs to filing\./,
            ),
          });
          expect(
            unionCheck({ ...undated, locale: 'zh-CN' })?.explanation,
          ).toMatch(
            /^配偶 2025-06-01 成为美国公民，到 2028-06-01 才满 3 年。同住期算到递交日。/,
          );
        }
      });

      // Not where waiting for that day would not help, nor where the period
      // was confirmed.
      test('the day is given only while the years are all that is missing', () => {
        for (const [answers, status] of [
          [{ ...union, spouseCitizenRequiredPeriod: true }, 'MET'],
          [{ ...union, validMarriage: false }, 'NOT_MET'],
          [{ ...union, livedTogetherRequiredPeriod: 'barred' }, 'NOT_MET'],
          [{ ...union, marriageAndCitizenshipThroughOath: false }, 'NOT_MET'],
        ] as [Union, string][]) {
          const check = unionCheck(request(answers, missing));
          expect(check?.status).toBe(status);
          expect(check?.explanation).toMatch(/^The marital-union period/);
        }
      });

      test.each([
        ['the marriage is not valid', { validMarriage: false }],
        [
          'the couple did not live together',
          { livedTogetherRequiredPeriod: 'barred' },
        ],
        [
          'marriage or citizenship ends before the oath',
          { marriageAndCitizenshipThroughOath: false },
        ],
      ] as [string, Union][])('the pathway is barred when %s', (_, answer) => {
        for (const answers of [
          { ...union, ...answer },
          answer,
          { ...answer, spouseCitizenRequiredPeriod: false },
        ])
          expect(run(request(answers, missing))).toMatchObject({
            status: 'NOT_MET',
            approvalStatus: 'NOT_MET',
          });
      });
    });

    // Once they have ended, or without their start, a "no" says something
    // else, such as citizenship lost.
    test.each([
      ['a date', {}, 'FUTURE'],
      ['no state start date', { stateResidenceFrom: undefined }, 'UNKNOWN'],
      ['no trips', { trips: undefined }, 'UNKNOWN'],
    ] as const)(
      'with %s, a no on citizenship is left to the date only while they run',
      (_, missing, waiting) => {
        const status = (
          spouseCitizenSince: string | undefined,
          simulationDate = base.simulationDate,
        ) =>
          run(
            request(no, {
              ...missing,
              simulationDate,
              marriage: { married: '2018-01-01', spouseCitizenSince },
            }),
          ).status;
        expect(status('2025-06-01', '2028-05-31')).toBe(waiting);
        expect(status('2025-06-01', '2028-06-01')).toBe('NOT_MET');
        expect(status('2015-01-01')).toBe('NOT_MET');
        expect(status(undefined)).toBe('NOT_MET');
      },
    );

    test('another no bars the pathway on that date too', () => {
      for (const answer of [
        { validMarriage: false },
        { livedTogetherRequiredPeriod: 'barred' },
        { marriageAndCitizenshipThroughOath: false },
      ] as Union[])
        expect(run(request({ ...no, ...answer })).approvalStatus).toBe(
          'NOT_MET',
        );
    });

    // The pathway can be assessed on a later day than the answer is about.
    test('a no on citizenship is read on the assessment date', () => {
      const met = (of: UsFullRequest) => {
        expect(run(of).status).toBe('UNKNOWN');
        expect(unionCheck(of)?.status).toBe('MET');
      };
      // With party membership open there is no date, though the other
      // requirements are assessed on the day the time ones are met.
      const open = request(no);
      met({
        ...open,
        naturalization: {
          ...open.naturalization,
          party: { membership: 'current' },
        },
      });
      // 2028-05-27 is a Saturday: paper arrives once the years have ended.
      met(
        request(no, {
          stateResidenceFrom: undefined,
          simulationDate: '2028-05-27',
          marriage: { married: '2018-01-01', spouseCitizenSince: '2025-05-28' },
          fees: { channel: 'paper' },
        }),
      );
    });
  });

  test('an interview before the district months end still bars approval', () => {
    const request: UsFullRequest = {
      ...base,
      permanentResident: '2022-03-01',
      stateResidenceFrom: '2026-12-01',
      trips: undefined,
      naturalization: { ...complete, interviewOn: '2027-01-15' },
    };
    expect(run(request)).toMatchObject({
      status: 'UNKNOWN',
      approvalStatus: 'NOT_MET',
    });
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
  const open = {
    status: 'UNKNOWN',
    earliestDate: undefined,
    timeStatus: undefined,
    timeEarliestDate: undefined,
  };
  const timing = (request: UsFullRequest) =>
    run(request).assumptions.filter((text) =>
      /Timing assessment|仅时间评估/.test(text),
    );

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
    expect(check(member(left('2016-12-22')), 'US-TIME-PARTY')?.status).toBe(
      'NOT_MET',
    );
    expect(check(member(left('2016-12-21')), 'US-TIME-PARTY')).toMatchObject({
      status: 'MET',
      explanation: expect.stringContaining('this is met from 2026-12-22'),
    });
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
    expect(check(on('online'), 'US-TIME-PARTY')?.status).toBe('NOT_MET');
    expect(check(on('paper'), 'US-TIME-PARTY')?.status).toBe('MET');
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
    [
      'an exception without the date of leaving',
      { membership: 'former', exception: 'unknowing' },
      'UNKNOWN',
    ],
    [
      'never a member',
      { membership: 'none', endedOn: '2018-03-01' },
      'UNKNOWN',
    ],
    ['membership unanswered', { endedOn: '2018-03-01' }, 'UNKNOWN'],
  ] as [string, Party, string][])(
    'waiting changes nothing for %s',
    (_, party, status) => {
      const request = member(party);
      expect(dates(request)).toEqual({ ...future('2027-12-02'), status });
      // Nor are the years listed once they have passed.
      for (const simulationDate of [base.simulationDate, '2028-03-02'])
        expect(
          check({ ...request, simulationDate }, 'US-TIME-PARTY'),
          simulationDate,
        ).toBeUndefined();
    },
  );

  // Without the state start date or the trips there is no date. The years are
  // a time requirement like the others, so they leave the pathway open too.
  test.each([
    ['the state start date', { stateResidenceFrom: undefined }],
    ['the trips', { trips: undefined }],
  ] as const)('without %s, the years do not bar the pathway', (_, missing) => {
    const request = {
      ...base,
      permanentResident: '2018-03-01',
      ...missing,
      naturalization: { ...complete, party: left('2018-03-01') },
    };
    expect(dates(request)).toEqual({
      status: 'UNKNOWN',
      earliestDate: undefined,
      timeStatus: undefined,
      timeEarliestDate: undefined,
    });
    expect(check(request, 'US-C09-ATTACHMENT')?.status).toBe('MET');
    expect(check(request, 'US-TIME-PARTY')).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringContaining('from 2028-03-02'),
    });
    // The Constitution and current membership still count.
    const barred = (naturalization: UsNaturalizationAnswers) =>
      run({
        ...request,
        naturalization: { ...request.naturalization, ...naturalization },
      }).status;
    expect(barred({ constitutionalAttachment: false })).toBe('NOT_MET');
    expect(
      barred({ party: { membership: 'current', exception: 'none' } }),
    ).toBe('NOT_MET');
  });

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

  // Any exemption is enough (8 CFR 313.3(b)), and it is for the applicant to
  // establish one (313.3(a)). Until it is confirmed or ruled out, nothing says
  // the applicant is barred, nor that a date within the ten years works. For
  // two of the exceptions that takes the answer on a party position.
  describe.each([
    [
      'the exception',
      undefined,
      '请先回答有没有例外',
      'first say whether an exception applies',
    ],
    [
      'a party position',
      'law',
      '请先回答有没有任过党内职务',
      'first say whether you held a party position',
    ],
  ] as const)('with %s unanswered', (_, exception, zhAsk, enAsk) => {
    const unanswered = (endedOn: string, request = base) =>
      member(left(endedOn, { exception }), request);

    test('a date within the ten years is left open', () => {
      // The other time requirements are met on 2027-12-02, then today.
      for (const request of [
        base,
        { ...base, permanentResident: '2018-03-01' },
      ]) {
        const party = unanswered('2018-03-01', request);
        expect(dates(party)).toEqual(open);
        expect(
          dates({
            ...party,
            naturalization: {
              ...complete,
              party: party.naturalization?.party,
            },
          }),
        ).toEqual(open);
        expect(check(party, 'US-TIME-PARTY')).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-275'],
          explanation: expect.stringContaining(
            `without an exception this is met from 2028-03-02, and with one there is no wait; ${enAsk}.`,
          ),
        });
        expect(check(party, 'US-C09-ATTACHMENT')).toMatchObject({
          status: 'UNKNOWN',
          explanation: expect.stringMatching(
            /^Confirm whether an exception applies/,
          ),
        });
        expect(timing(party)).toEqual([
          `Timing assessment if no party membership exception applies: The earliest date to file your N-400 is 2028-03-02. With an exception there is no 10-year wait; ${enAsk}.`,
        ]);
        const zh = { ...party, locale: 'zh-CN' } as const;
        expect(check(zh, 'US-TIME-PARTY')?.explanation).toContain(
          `没有适用例外的，从 2028-03-02 起满足；有例外的不用等，${zhAsk}。`,
        );
        expect(check(zh, 'US-C09-ATTACHMENT')?.explanation).toMatch(
          /^请确认有没有适用的例外/,
        );
        expect(timing(zh)).toEqual([
          `仅时间评估（没有适用的党籍例外时）：入籍申请（N-400）最早可递交日是 2028-03-02。有例外的不用等满 10 年，${zhAsk}。`,
        ]);
      }
    });

    test('a date past the ten years is given as before', () => {
      // The ten years end on 2027-12-01, so filing is possible on 2027-12-02.
      const settled = unanswered('2017-12-01');
      expect(dates(settled)).toEqual(future('2027-12-02'));
      expect(check(settled, 'US-TIME-PARTY')?.status).toBe('UNKNOWN');
      expect(timing(settled)).toEqual([
        'Timing assessment: The earliest date to file your N-400 is 2027-12-02.',
      ]);
      expect(dates(unanswered('2017-12-02'))).toEqual(open);
      // Once they have passed the exception no longer matters.
      const past = unanswered('2016-12-21');
      expect(dates(past)).toEqual(future('2027-12-02'));
      expect(check(past, 'US-TIME-PARTY')?.status).toBe('MET');
      expect(check(past, 'US-C09-ATTACHMENT')?.status).toBe('MET');
    });

    test('an earlier date from rebutting an absence says it needs the exception', () => {
      const request = unanswered('2019-06-01', {
        ...base,
        trips: [{ departed: '2025-01-10', returned: '2025-08-15' }],
      });
      expect(dates(request)).toEqual(future('2030-02-16'));
      const [note] = timing(request);
      expect(note).toMatch(/^Timing assessment if no party membership/);
      expect(note).toContain('the earliest date is 2029-06-02');
      expect(note).not.toContain('2027-12-02');
    });

    test('without the state start date the timing still names the exception', () => {
      const [note] = timing(
        unanswered('2018-03-01', { ...base, stateResidenceFrom: undefined }),
      );
      expect(note).toMatch(
        /^Timing assessment if no party membership exception applies: If you have lived .* 2028-03-02; enter the start date/,
      );
    });

    test('with no date within reach the timing says so either way', () => {
      // Without an exception the search runs on past 10 years and finds one.
      const request = unanswered('2020-01-01', { ...base, trips: away });
      expect(dates(request).status).toBe('NOT_MET');
      expect(timing(request)).toEqual([
        'Timing assessment: With your record you will not meet the time requirements for your N-400 within 10 years.',
      ]);
    });

    test('the receipt decides, and no paper receipt date is given', () => {
      // 2027-12-04 is a Saturday, received on Monday 2027-12-06.
      const paper = {
        ...base,
        permanentResident: '2023-03-03',
        fees: { channel: 'paper' },
      } as const;
      expect(dates(unanswered('2017-12-05', paper))).toEqual(
        future('2027-12-06'),
      );
      const request = unanswered('2017-12-06', paper);
      expect(dates(request)).toEqual(open);
      expect(check(request, 'US-TIME-PAPER-RECEIPT')).toBeUndefined();
    });

    test('the other requirements are still assessed on that date', () => {
      // Of age, and in the district for 3 months, by 2027-12-02 but not today.
      const request = unanswered('2026-01-01', {
        ...base,
        dateOfBirth: '2009-06-01',
        stateResidenceFrom: '2027-02-01',
      });
      expect(dates(request)).toEqual(open);
      for (const id of ['US-C01-AGE', 'US-C14-DISTRICT'])
        expect(check(request, id)?.status, id).toBe('MET');
    });
  });

  // With no date of leaving, or none yet, no date is past the ten years.
  test.each([
    [
      'a former member without the date of leaving',
      { membership: 'former', exception: 'none' },
      '请先补填退党日期',
      'first enter the date membership ended',
    ],
    [
      'a former member without that date or the exception',
      { membership: 'former' },
      '请先补填退党日期',
      'first enter the date membership ended',
    ],
    [
      'a current member without the exception',
      { membership: 'current' },
      '请先回答有没有例外',
      'first say whether an exception applies',
    ],
    [
      'a current member without the party position',
      { membership: 'current', exception: 'necessities' },
      '请先回答有没有任过党内职务',
      'first say whether you held a party position',
    ],
  ] as [string, Party, string, string][])(
    'timing is left open for %s',
    (_, party, zhAsk, enAsk) => {
      for (const request of [
        base,
        { ...base, permanentResident: '2018-03-01' },
        spouse,
        { ...base, stateResidenceFrom: undefined },
      ]) {
        const asked = member(party, request);
        expect(dates(asked)).toEqual(open);
        expect(
          dates({ ...asked, naturalization: { ...complete, party } }).status,
        ).toBe('UNKNOWN');
        expect(check(asked, 'US-C09-ATTACHMENT')?.status).toBe('UNKNOWN');
        expect(check(asked, 'US-TIME-PARTY')).toBeUndefined();
        expect(timing(asked)).toEqual([
          `Timing assessment: Party membership is still to be confirmed, so no filing date is worked out yet; ${enAsk}.`,
        ]);
        expect(timing({ ...asked, locale: 'zh-CN' })).toEqual([
          `仅时间评估：党籍一项待确认，还不能推算递交日期；${zhAsk}。`,
        ]);
      }
      // Other pathways do not read these answers.
      const travel = { ...base, pathway: 'US-TRAVEL' } as const;
      expect(run(member(party, travel)).assumptions).toEqual(
        run(travel).assumptions,
      );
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

  test.each(['US-NATURALIZATION', 'US-SPOUSE', 'US-MILITARY'] as const)(
    'a former member is asked for a missing date of leaving first (%s)',
    (pathway) => {
      for (const party of [
        { membership: 'former' },
        { membership: 'former', exception: 'none' },
        { membership: 'former', exception: 'law' },
      ] as const) {
        const request = member(party, { ...spouse, pathway });
        expect(check(request, 'US-C09-ATTACHMENT')).toMatchObject({
          status: 'UNKNOWN',
          explanation: expect.stringMatching(
            /^Enter the date membership ended, .*10 years.*\. /,
          ),
        });
        expect(
          check({ ...request, locale: 'zh-CN' }, 'US-C09-ATTACHMENT')
            ?.explanation,
        ).toMatch(/^请补填退党日期，[^。]*10 年。/);
      }
    },
  );

  test('military naturalization has no date to move, so attachment gives the day', () => {
    const military = { ...base, pathway: 'US-MILITARY' } as const;
    const request = member(left('2018-03-01'), military);
    expect(dates(request)).toEqual({ status: 'NOT_MET' });
    expect(check(request, 'US-C09-ATTACHMENT')).toMatchObject({
      status: 'NOT_MET',
      explanation: expect.stringContaining('this is met from 2028-03-02'),
    });
    expect(
      check({ ...request, locale: 'zh-CN' }, 'US-C09-ATTACHMENT')?.explanation,
    ).toContain('这一条从 2028-03-02 起满足');
    expect(check(request, 'US-TIME-PARTY')).toBeUndefined();
    // Not when attachment to the Constitution fails too.
    const opposed = {
      ...request,
      naturalization: {
        ...request.naturalization,
        constitutionalAttachment: false,
      },
    };
    expect(check(opposed, 'US-C09-ATTACHMENT')?.explanation).not.toContain(
      '2028-03-02',
    );
  });
});
