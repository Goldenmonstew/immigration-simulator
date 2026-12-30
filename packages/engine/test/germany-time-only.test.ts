import { describe, expect, test } from 'vitest';
import {
  addDays,
  evaluateGermany,
  evaluateGermanyFull,
  type CountryPathway,
  type DeFullRequest,
  type DeFullRoute,
  type DePermit,
  type DePermitKind,
  type DeTrip,
  type IsoDate,
} from '../src';
import type { DeCitizenshipAnswers } from '../src/germany-citizenship';
import { daysBetween } from '../src/dates';
import type { DeCommonAnswers } from '../src/germany-full-common';
import type { DeMobilityAnswers } from '../src/germany-mobility';

// Task 211: the time conditions alone (`timeStatus`, `timeEarliestDate`).

const day = '2026-11-23';
const evidence: DeCommonAnswers = {
  identityEstablished: true,
  nationalityEstablishedOrNotRequired: true,
  capableOrRepresented: true,
  passport: 'valid',
  evidenceAndAttendance: true,
  entry: 'required-visa-and-disclosed',
  security: 'no-known-ground',
  benefits: 'none-or-permitted',
  household: {
    members: ['single'],
    countableMonthlyIncome: 1243,
    warmRent: 550,
    additionalNeeds: 50,
    uncoveredPremiums: 80,
    sustainable: true,
    scopeAndDeductionsConfirmed: true,
  },
  insurance: ['statutory', 'family'],
  employmentAuthorisedOrNotRequired: true,
  permanentProfessionalPermissionOrNotRequired: true,
  provenGerman: 'B1',
  orientationScore: 15,
  housing: {
    qualityAndOccupancyConfirmed: true,
    localMinimumM2: 46,
    usableM2: 46,
  },
  address: 'registered',
  transition: 'ordinary',
};
const blueEvidence: DeCommonAnswers = {
  identityEstablished: true,
  nationalityEstablishedOrNotRequired: true,
  capableOrRepresented: true,
  passport: 'valid',
  entry: 'required-visa-and-disclosed',
  livelihoodConfirmed: true,
  insurance: ['statutory'],
  security: 'no-known-ground',
  employmentAuthorisedOrNotRequired: true,
  permanentProfessionalPermissionOrNotRequired: true,
  knowledgeEvidence: 'school',
  housing: { authorityAccepted: true },
};
const blueCard: NonNullable<DeMobilityAnswers['blueCard']> = {
  cardHeldAtDecision: true,
  fastTrack: true,
  language: 'B1',
  genuineEmployment: true,
  jobInGermanyMatchesQualification: true,
  requiredLicencesHeld: true,
  noExclusionUnder19f: true,
  contractMonths: 6,
  qualification: 'academic',
  recognisedQualification: true,
  isco: '2411',
  jobChangeDecision: 'clear',
  renewal: false,
  applicationOn: day,
  degreeOn: '2015-01-01',
  employmentAgencyApproved: false,
  countableAnnualGross: 56000,
};
const standard: DeCitizenshipAnswers = {
  applicationOn: '2026-01-01',
  foreignNationalOrStateless: true,
  identityAndNationalityEstablished: true,
  canActWithoutGuardian: true,
  lawfulHabitualResidence: true,
  currentTitle: 'blue-card',
  constitutionalAndLoyaltyDeclaration: true,
  historicalResponsibilityDeclaration: true,
  sustainableHouseholdSupport: true,
  withoutSgbIIorXII: true,
  incomeException: 'none',
  languageException: 'none',
  germanEvidence: 'B1',
  knowledge: { kind: 'lid', correct: 17 },
  criminalRecord: { kind: 'none' },
  exclusionReview: 'cleared',
  naturalisationBar: { kind: 'none' },
  solemnDeclaration: true,
  certificateHandedOver: true,
};
const spouse = {
  status: 'continuing',
  recognisedGermanRelationship: true,
  genuineFamilyLife: true,
} as const;
const refugee = {
  protectionTitle: 'section25-refugee',
  bamfNotice: 'confirmed-none',
  refugeeIncome: {
    ordinaryDecision: 'accepted',
    acceleratedDecision: 'accepted',
  },
} as const;

/** One permit from `from` and its reviewed document, without trips. */
const held = (kind: DePermitKind, from: IsoDate) => ({
  firstEntry: from,
  permits: [{ kind, from }],
  trips: [],
  mobility: {
    titles: [{ kind, validTo: null, noOtherLossEvent: true, trips: [] }],
  },
});

const timed = [
  'R01',
  'R02',
  'R03',
  'R04',
  'R05',
  'R05-fast',
  'R06',
  'R07',
  'R08',
  'R15',
] as const;
type Timed = (typeof timed)[number];

/** Every condition but time met, with the timeline starting on `from`. */
const others: Record<Timed, (from: IsoDate) => DeFullRequest> = {
  R01: (from) => ({
    simulationDate: day,
    contributionMonths: 60,
    common: evidence,
    ...held('other', from),
  }),
  R02: (from) => ({
    simulationDate: day,
    contributionMonths: 36,
    trainedInGermany: false,
    common: evidence,
    settlement: { skilledQualification: true, currentSkilledPost: 'qualified' },
    ...held('skilled', from),
  }),
  R03: (from) => ({
    simulationDate: day,
    firstEntry: from,
    permits: [{ kind: 'blue-card', from }],
    trips: [],
    blueCardEmploymentMonths: 18,
    common: blueEvidence,
    mobility: { blueCard },
  }),
  R04: (from) => ({
    simulationDate: day,
    common: evidence,
    settlement: {
      germanFamilyBasis: 'spouse',
      germanFamilyLifeInGermany: true,
    },
    ...held('german-family', from),
  }),
  R05: (from) => ({
    simulationDate: day,
    common: evidence,
    settlement: refugee,
    ...held('protection', from),
  }),
  'R05-fast': (from) => ({
    simulationDate: day,
    common: { ...evidence, provenGerman: 'C1' },
    settlement: refugee,
    ...held('protection', from),
  }),
  R06: (from) => ({
    simulationDate: day,
    contributionMonths: 60,
    common: evidence,
    settlement: {
      euExcludedStatus: 'none',
      euRegularIncome: true,
      euTaxDutiesFulfilled: true,
      euWorkLicences: 'satisfied',
      euCareCover: 'statutory',
    },
    ...held('other', from),
  }),
  R07: (from) => ({
    simulationDate: day,
    birthDate: '1990-06-20',
    citizenship: { ...standard, countedResidenceSince: from },
    ...held('blue-card', from),
  }),
  R08: (from) => ({
    simulationDate: day,
    birthDate: '1990-06-20',
    marriedOn: '2023-01-01',
    citizenship: { ...standard, spouse },
    ...held('blue-card', from),
  }),
  R15: (from) => ({
    simulationDate: day,
    contributionMonths: 60,
    common: evidence,
    settlement: {
      formerFamilyLifeEnded: '2025-01-01',
      formerSpousePermanentTitle: 'settlement',
      formerSpouseMaintenance: 'own-funds-enforceable-and-sufficient',
    },
    ...held('other', from),
  }),
};
// Five-year routes start on 2022-05-01, three-year routes on 2024-05-01:
// both meet their time rule on 2027-05-01. The Blue Card's 18 of 21 months
// are complete on 2027-02-23.
const projected: Record<Timed, [IsoDate, IsoDate]> = {
  R01: ['2022-05-01', '2027-05-01'],
  R02: ['2024-05-01', '2027-05-01'],
  R03: ['2024-08-01', '2027-02-23'],
  R04: ['2024-05-01', '2027-05-01'],
  R05: ['2022-05-01', '2027-05-01'],
  'R05-fast': ['2024-05-01', '2027-05-01'],
  R06: ['2022-05-01', '2027-05-01'],
  R07: ['2022-05-01', '2027-05-01'],
  R08: ['2024-05-01', '2027-05-01'],
  R15: ['2022-05-01', '2027-05-01'],
};

/** Another condition unmet, or awaiting confirmation. */
function unmet(req: DeFullRequest): DeFullRequest {
  return req.citizenship
    ? {
        ...req,
        citizenship: {
          ...req.citizenship,
          criminalRecord: { kind: 'bar-confirmed' },
        },
      }
    : { ...req, common: { ...req.common, security: 'refusal-ground' } };
}
function unconfirmed(req: DeFullRequest): DeFullRequest {
  return req.citizenship
    ? {
        ...req,
        citizenship: {
          ...req.citizenship,
          criminalRecord: { kind: 'pending-proceedings' },
        },
      }
    : { ...req, common: { ...req.common, security: 'investigation' } };
}

const run = (route: DeFullRoute, req: DeFullRequest) =>
  evaluateGermanyFull({ ...req, routes: [route] }).columns[0].pathways[0];
const timeOf = ({ timeStatus, timeEarliestDate }: CountryPathway) => ({
  timeStatus,
  timeEarliestDate,
});
const none = { timeStatus: undefined, timeEarliestDate: undefined };

describe('German time conditions alone', () => {
  test.each(timed)(
    '%s gives the projected time date while another condition is unmet or unconfirmed',
    (route) => {
      const [from, date] = projected[route];
      const req = others[route](from);
      // Other conditions met: the route itself is FUTURE, so nothing more shows.
      const settled = run(route, req);
      expect(settled).toMatchObject({ status: 'FUTURE', earliestDate: date });
      expect(timeOf(settled)).toEqual(none);
      expect(settled.assumptions).not.toEqual([]);
      for (const open of [unmet(req), unconfirmed(req)]) {
        const path = run(route, open);
        expect(path.status).toBe('NOT_MET');
        expect(path.earliestDate).toBeUndefined();
        expect(timeOf(path)).toEqual({
          timeStatus: 'FUTURE',
          timeEarliestDate: date,
        });
        // The date rests on the same assumptions as the FUTURE route's.
        expect(path.assumptions).toEqual(settled.assumptions);
      }
    },
  );

  test('projected contribution months set the time date', () => {
    const req = { ...others.R01('2021-05-01'), contributionMonths: 59 };
    expect(run('R01', req)).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2026-12-23',
    });
    expect(timeOf(run('R01', unmet(req)))).toEqual({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2026-12-23',
    });
  });

  test.each(timed)(
    '%s time conditions met on the simulation date show as met, without a date',
    (route) => {
      const req = {
        ...others[route]('2021-05-01'),
        ...(route === 'R03' && { blueCardEmploymentMonths: 21 }),
      };
      expect(run(route, req)).toMatchObject({
        status: 'MET',
        earliestDate: day,
      });
      expect(timeOf(run(route, req))).toEqual(none);
      const failed = run(route, unmet(req));
      expect(failed.status).toBe('NOT_MET');
      expect(timeOf(failed)).toEqual({ timeStatus: 'MET' });
      const open = run(route, unconfirmed(req));
      expect(open.status).toBe('UNKNOWN');
      expect(timeOf(open)).toEqual({ timeStatus: 'MET' });
      // Nothing is projected, so there is nothing to assume.
      expect(failed.assumptions).toEqual([]);
      expect(open.assumptions).toEqual([]);
    },
  );

  test('months not entered give no time date', () => {
    for (const from of ['2022-05-01', '2021-05-01']) {
      const path = run(
        'R01',
        unmet({ ...others.R01(from), contributionMonths: undefined }),
      );
      expect(path.checks.find((c) => c.id === 'DE-C05')?.status).toBe(
        'UNKNOWN',
      );
      expect(timeOf(path)).toEqual(none);
    }
    const skilled = run(
      'R02',
      unmet({ ...others.R02('2024-05-01'), contributionMonths: undefined }),
    );
    expect(skilled.checks.find((c) => c.id === 'DE-C17')?.status).toBe(
      'UNKNOWN',
    );
    expect(timeOf(skilled)).toEqual(none);
    const blue = run(
      'R03',
      unmet({
        ...others.R03('2024-08-01'),
        blueCardEmploymentMonths: undefined,
      }),
    );
    expect(blue.checks.find((c) => c.id === 'DE-C19-months')?.status).toBe(
      'UNKNOWN',
    );
    expect(timeOf(blue)).toEqual(none);
  });

  test('settled routes, R00 and routes without a time rule show nothing', () => {
    // NOT_APPLICABLE: a Section 5 permit settles under § 26, not § 9.
    const section5 = run(
      'R01',
      unmet({
        ...others.R01('2022-05-01'),
        ...held('subsidiary', '2022-05-01'),
      }),
    );
    expect(section5.status).toBe('NOT_APPLICABLE');
    expect(timeOf(section5)).toEqual(none);
    // R00 is open with its time rule met when another title fact is unmet.
    const travel = run('R00', {
      ...others.R01('2021-05-01'),
      mobility: {
        titles: [
          {
            kind: 'other',
            noOtherLossEvent: false,
            validTo: '2027-02-01',
            trips: [],
          },
        ],
      },
    });
    expect(travel.status).toBe('NOT_MET');
    expect(travel.checks.find((c) => c.id === 'DE-C63-time')?.status).toBe(
      'MET',
    );
    expect(timeOf(travel)).toEqual(none);
    const all = evaluateGermanyFull(unconfirmed(others.R01('2021-05-01')))
      .columns[0].pathways;
    for (const path of all) {
      if (path.id === 'DE-R00' || timed.some((r) => 'DE-' + r === path.id))
        continue;
      expect(['NOT_MET', 'UNKNOWN'], path.id).toContain(path.status);
      expect(timeOf(path), path.id).toEqual(none);
    }
  });

  test('both locales give the same time fields', () => {
    const cases: [DeFullRoute, DeFullRequest][] = [
      ...timed.map((route): [DeFullRoute, DeFullRequest] => [
        route,
        unconfirmed(others[route](projected[route][0])),
      ]),
      ['R01', unmet(others.R01('2021-05-01'))],
      ['R07', swiss('2022-05-01')],
    ];
    for (const [route, req] of cases) {
      const zh = run(route, req);
      expect(zh.timeStatus, route).toBeDefined();
      expect(timeOf(run(route, { ...req, locale: 'en' }))).toEqual(timeOf(zh));
    }
  });
});

// A § 10 applicant with an independent Swiss right and no German permits.
function swiss(countedResidenceSince: IsoDate): DeFullRequest {
  return {
    simulationDate: day,
    birthDate: '1990-06-20',
    citizenship: {
      ...standard,
      currentTitle: 'swiss-agreement',
      countedResidenceSince,
    },
  };
}

// A seven-month trip on a title that lapses after six months; the reviewed
// document records an approved later return, so the title was retained.
const retainedTrip = { departed: '2023-01-01', returned: '2023-08-01' };
const retained = (kind: DePermitKind): Partial<DeFullRequest> => ({
  firstEntry: '2021-11-23',
  permits: [{ kind, from: '2021-11-23' }],
  trips: [retainedTrip],
  mobility: {
    titles: [
      {
        kind,
        validTo: null,
        noOtherLossEvent: true,
        trips: [
          {
            ...retainedTrip,
            nonTemporary: false,
            approvedReturnBy: '2023-09-01',
            exception: 'none',
          },
        ],
      },
    ],
  },
});
// Two reviewed cards of one kind that cannot be told apart.
const twoCards: DeMobilityAnswers = {
  titles: [
    {
      kind: 'blue-card',
      noOtherLossEvent: true,
      trips: [],
      validTo: '2027-07-31',
    },
    {
      kind: 'blue-card',
      noOtherLossEvent: true,
      trips: [],
      validTo: '2028-01-01',
    },
  ],
};

describe('time conditions assessed by a special period, tier or version', () => {
  test('R02 before the 2024 version, or with the training question open, gives none', () => {
    const before = run(
      'R02',
      unmet({
        ...others.R02('2021-05-01'),
        simulationDate: '2024-02-29',
      }),
    );
    expect(before.checks[0].status).toBe('UNKNOWN');
    expect(timeOf(before)).toEqual(none);
    // Two years and a half: met with German training, not without.
    const training = run(
      'R02',
      unmet({ ...others.R02('2024-05-01'), trainedInGermany: undefined }),
    );
    expect(training.checks[0].status).toBe('UNKNOWN');
    expect(timeOf(training)).toEqual(none);
  });

  test('R03 card decision: met months show as met; the permit timeline gives no date', () => {
    // The permit record ended before the simulation date; the decision
    // confirms a current card.
    const expired = (months: number) =>
      unmet({
        ...others.R03('2024-08-01'),
        permits: [{ kind: 'blue-card', from: '2024-08-01', to: '2026-10-01' }],
        blueCardEmploymentMonths: months,
      });
    const met = run('R03', expired(24));
    expect(met.checks[0].status).toBe('MET');
    expect(timeOf(met)).toEqual({ timeStatus: 'MET' });
    const short = run('R03', expired(18));
    expect(short.checks.find((c) => c.id === 'DE-C19-months')?.status).toBe(
      'NOT_MET',
    );
    expect(timeOf(short)).toEqual(none);
    // No permit record at all.
    const card = run(
      'R03',
      unmet({
        ...others.R03('2024-08-01'),
        permits: undefined,
        blueCardEmploymentMonths: 24,
      }),
    );
    expect(timeOf(card)).toEqual({ timeStatus: 'MET' });
  });

  test('R06 EU mobility: a met mobility clock shows as met; the domestic date is not given', () => {
    const euMobility = {
      personalScope: true,
      immediatelyPriorOtherStateBlueCard: true,
      germanBlueSince: '2024-11-23',
      periods: [
        {
          kind: 'other-eu-blue' as const,
          from: '2021-11-23',
          until: '2024-11-23',
        },
        { kind: 'german-blue' as const, from: '2024-11-23', until: day },
      ],
    };
    const base = others.R06('2022-05-01');
    const mobile = (facts: typeof euMobility) => ({
      ...base,
      settlement: { ...base.settlement, euMobility: facts },
    });
    // With the other conditions met the route is MET; nothing more shows.
    expect(run('R06', mobile(euMobility)).status).toBe('MET');
    expect(timeOf(run('R06', mobile(euMobility)))).toEqual(none);
    expect(timeOf(run('R06', unmet(mobile(euMobility))))).toEqual({
      timeStatus: 'MET',
    });
    // German Blue Card one day short of two years: the domestic clock alone
    // would give 2027-05-01, but the mobility clock may be met earlier.
    const later = mobile({ ...euMobility, germanBlueSince: '2024-11-24' });
    expect(run('R06', later).status).toBe('NOT_MET');
    expect(timeOf(run('R06', unmet(later)))).toEqual(none);
  });

  test('R07 confirmed counted residence outside the permit timeline is met on its anniversary', () => {
    // § 10 Abs. 1 Satz 1 StAG: five years from 2022-05-01.
    for (const req of [swiss('2022-05-01'), unmet(swiss('2022-05-01'))]) {
      const path = run('R07', req);
      expect(path.status).toBe('NOT_MET');
      expect(path.earliestDate).toBeUndefined();
      expect(timeOf(path)).toEqual({
        timeStatus: 'FUTURE',
        timeEarliestDate: '2027-05-01',
      });
      // The date's basis: the confirmed start and no interruption after it.
      expect(path.assumptions).toEqual([
        expect.stringMatching(/已确认的计入起点.*§ 12b Abs\. 1 Satz 1 StAG/),
      ]);
    }
    expect(
      run('R07', { ...swiss('2022-05-01'), locale: 'en' }).assumptions,
    ).toEqual([
      expect.stringMatching(/confirmed start of counted residence.*§ 12b/),
    ]);
    expect(timeOf(run('R07', unmet(swiss('2021-11-23'))))).toEqual({
      timeStatus: 'MET',
    });
    // PD-129: an accelerated application still pending.
    const pending = unmet(swiss('2022-05-01'));
    const old = run('R07', {
      ...pending,
      citizenship: {
        ...pending.citizenship,
        historicAcceleratedApplicationPending: true,
        applicationOn: '2025-01-01',
      },
    });
    expect(old.checks[0].status).toBe('UNKNOWN');
    expect(timeOf(old)).toEqual(none);
  });

  test('R08 spouse rules: only a period met on the simulation date shows', () => {
    const spouseRoute = (
      marriedOn: IsoDate,
      answers: DeCitizenshipAnswers['spouse'],
      countedResidenceSince: IsoDate,
    ) =>
      run(
        'R08',
        unmet({
          ...others.R08('2024-05-01'),
          marriedOn,
          citizenship: {
            ...standard,
            countedResidenceSince,
            spouse: { ...spouse, ...answers },
          },
        }),
      );
    // § 9 Abs. 1 Satz 2 StAG: public-interest shortening after three years
    // of marriage.
    const shortened = spouseRoute(
      '2023-11-23',
      { publicInterestShortening: 'accepted' },
      '2025-01-01',
    );
    expect(timeOf(shortened)).toEqual({ timeStatus: 'MET' });
    for (const answers of [
      { publicInterestShortening: 'accepted' as const },
      { publicInterestShortening: 'pending' as const },
    ]) {
      const path = spouseRoute('2023-11-24', answers, '2025-01-01');
      expect(path.checks[0].status).not.toBe('MET');
      expect(timeOf(path)).toEqual(none);
    }
    // § 9 Abs. 2 StAG: marriage years stop when the spouse dies.
    const died = { status: 'died' as const, endedOn: '2025-09-12' };
    expect(timeOf(spouseRoute('2023-09-12', died, '2018-01-01'))).toEqual({
      timeStatus: 'MET',
    });
    const short = spouseRoute('2023-09-13', died, '2018-01-01');
    expect(short.checks[0].status).toBe('NOT_MET');
    expect(timeOf(short)).toEqual(none);
  });

  test('a title retained by an approved return keeps the time, and a confirmed period still decides', () => {
    const settlement = run(
      'R01',
      unmet({ ...others.R01('2021-11-23'), ...retained('other') }),
    );
    // 30 days past the 6 months do not count (§ 9 Abs. 4 Nr. 2 AufenthG).
    expect(timeOf(settlement)).toEqual({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2026-12-23',
    });
    const naturalisation = (countedResidenceSince?: IsoDate) =>
      run(
        'R07',
        unmet({
          ...others.R07('2021-11-23'),
          ...retained('other'),
          citizenship: {
            ...standard,
            currentTitle: 'other-eligible',
            countedResidenceSince,
          },
        }),
      );
    // Habitual residence went on (§ 12b Abs. 1 Satz 2 StAG).
    expect(timeOf(naturalisation())).toEqual({ timeStatus: 'MET' });
    expect(timeOf(naturalisation('2023-08-01'))).toEqual({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2028-08-01',
    });
    expect(timeOf(naturalisation('2021-11-23'))).toEqual({
      timeStatus: 'MET',
    });
  });

  test('a document still to be identified leaves the time open', () => {
    const settlement = run(
      'R01',
      unmet({
        ...others.R01('2022-05-01'),
        mobility: {
          titles: twoCards.titles!.map((t) => ({
            ...t,
            kind: 'other' as const,
          })),
        },
      }),
    );
    expect(settlement.checks[0].status).toBe('UNKNOWN');
    expect(timeOf(settlement)).toEqual(none);
    // Without trips there is no permit timeline, so the confirmed period
    // alone would give 2027-05-01; the unidentified card leaves it open.
    const one = { ...others.R07('2022-05-01'), trips: undefined };
    expect(timeOf(run('R07', unmet(one)))).toEqual({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2027-05-01',
    });
    const path = run('R07', unmet({ ...one, mobility: twoCards }));
    expect(path.checks[0].status).toBe('UNKNOWN');
    expect(timeOf(path)).toEqual(none);
  });
});

// Planned after the simulation date: eight months abroad, over the six of
// § 12b Abs. 1 Satz 1 StAG, or two.
const longTrip = { departed: '2027-01-10', returned: '2027-09-10' };
const shortTrip = { departed: '2027-01-10', returned: '2027-03-10' };

describe('a planned absence before the anniversary of a confirmed § 10 period', () => {
  test('one over the § 12b limit leaves the date open; a shorter one keeps it', () => {
    const abroad = (trip: DeTrip) =>
      run(
        'R07',
        unmet({
          ...swiss('2022-05-01'),
          firstEntry: '2020-01-01',
          trips: [trip],
        }),
      );
    const away = abroad(longTrip);
    expect(away.checks[0].status).toBe('NOT_MET');
    expect(timeOf(away)).toEqual(none);
    expect(away.assumptions).toEqual([]);
    const anniversary = {
      timeStatus: 'FUTURE',
      timeEarliestDate: '2027-05-01',
    };
    expect(timeOf(abroad(shortTrip))).toEqual(anniversary);
    // Leaving on the anniversary or later does not touch it, and the
    // confirmed period already covers absences up to the simulation date.
    expect(
      timeOf(abroad({ departed: '2027-05-01', returned: '2028-01-01' })),
    ).toEqual(anniversary);
    expect(
      timeOf(abroad({ departed: '2026-01-10', returned: '2026-09-10' })),
    ).toEqual(anniversary);
    // Leaving on the simulation date, or away across it, counts as well
    // when the whole absence is over the limit.
    expect(
      timeOf(abroad({ departed: '2026-11-23', returned: '2027-07-01' })),
    ).toEqual(none);
    expect(
      timeOf(abroad({ departed: '2026-09-01', returned: '2027-04-01' })),
    ).toEqual(none);
    expect(
      timeOf(abroad({ departed: '2026-10-01', returned: '2027-02-01' })),
    ).toEqual(anniversary);
  });

  test('the same holds after a retained title', () => {
    const conflict = (...planned: DeTrip[]) =>
      run(
        'R07',
        unmet({
          ...others.R07('2021-11-23'),
          ...retained('other'),
          trips: [retainedTrip, ...planned],
          citizenship: {
            ...standard,
            currentTitle: 'other-eligible',
            countedResidenceSince: '2023-08-01',
          },
        }),
      );
    const anniversary = {
      timeStatus: 'FUTURE',
      timeEarliestDate: '2028-08-01',
    };
    expect(timeOf(conflict())).toEqual(anniversary);
    expect(timeOf(conflict(longTrip))).toEqual(none);
    expect(timeOf(conflict(shortTrip))).toEqual(anniversary);
  });
});

// A payslip a month: 20 of 21 months confirmed, the 21st closes on
// 2026-11-30 (germany-mobility.test.ts).
const payroll: DeFullRequest = {
  ...others.R03('2024-08-01'),
  blueCardEmploymentMonths: undefined,
  mobility: {
    blueCard: {
      ...blueCard,
      employment: [
        {
          firstMonth: '2025-02',
          startedOn: '2025-02-15',
          lastMonth: '2026-10',
          payBand: 'standard',
          countableAnnualGross: 51000,
          qualifyingWork: true,
          pensionForSameMonths: true,
        },
      ],
    },
  },
};

describe('assumptions behind a projected date', () => {
  test('a FUTURE route keeps the timeline assumptions', () => {
    const path = run('R01', others.R01('2022-05-01'));
    const timeline = evaluateGermany({
      simulationDate: day,
      firstEntry: '2022-05-01',
      permits: [{ kind: 'other', from: '2022-05-01' }],
      trips: [],
      settlementRoute: 'general',
      naturalisationRoute: 'general',
      contributionMonths: 60,
    }).pathways.find((p) => p.id === 'DE-SETTLEMENT')!;
    expect(path.status).toBe('FUTURE');
    expect(path.assumptions).toEqual(timeline.assumptions);
  });

  test('the Blue Card payroll sentence goes with the time date too', () => {
    const settled = run('R03', payroll);
    expect(settled).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2026-12-01',
    });
    expect(settled.assumptions.at(-1)).toContain('按月填报时');
    const path = run('R03', unmet(payroll));
    expect(timeOf(path)).toEqual({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2026-12-01',
    });
    expect(path.assumptions).toEqual(settled.assumptions);
  });
});

describe('an unanswered question taken as the longer period', () => {
  const longer = expect.stringContaining('回答后日期可能提前');

  test('R02 training or a degree in Germany', () => {
    // A year and a half of skilled permits: two years after German training,
    // three without.
    const skilled = (trainedInGermany?: boolean) => ({
      ...others.R02('2025-05-01'),
      trainedInGermany,
    });
    const open = run('R02', skilled());
    expect(open).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2028-05-01',
    });
    expect(open.assumptions.at(-1)).toEqual(
      expect.stringContaining('未回答是否在德国完成职业培训或学业'),
    );
    const path = run('R02', unmet(skilled()));
    expect(timeOf(path)).toEqual({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2028-05-01',
    });
    expect(path.assumptions).toEqual(open.assumptions);
    expect(
      run('R02', { ...skilled(), locale: 'en' }).assumptions.at(-1),
    ).toContain('answering may bring the date forward');
    for (const [answer, date] of [
      [false, '2028-05-01'],
      [true, '2027-05-01'],
    ] as const) {
      const answered = run('R02', skilled(answer));
      expect(answered).toMatchObject({ status: 'FUTURE', earliestDate: date });
      expect(answered.assumptions).not.toContainEqual(longer);
    }
    // Two years and a half: the readings disagree today, so no date at all.
    const both = run(
      'R02',
      unmet({ ...others.R02('2024-05-01'), trainedInGermany: undefined }),
    );
    expect(timeOf(both)).toEqual(none);
    expect(both.assumptions).toEqual([]);
  });

  test('R03 Blue Card tier without B1 evidence', () => {
    const open = (months: number): DeFullRequest => ({
      ...others.R03('2024-08-01'),
      blueCardEmploymentMonths: months,
      mobility: {
        blueCard: {
          ...blueCard,
          fastTrack: undefined,
          language: undefined,
          languageWaiverAcceptedForTier: true,
        },
      },
    });
    const path = run('R03', open(18));
    expect(path).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2027-08-23',
    });
    expect(path.assumptions.at(-1)).toEqual(
      expect.stringContaining('未确定蓝卡的德语档位'),
    );
    expect(run('R03', unmet(open(18))).assumptions).toEqual(path.assumptions);
    expect(
      run('R03', { ...open(18), locale: 'en' }).assumptions.at(-1),
    ).toContain('answering may bring the date forward');
    const b1 = run('R03', others.R03('2024-08-01'));
    expect(b1).toMatchObject({ status: 'FUTURE', earliestDate: '2027-02-23' });
    expect(b1.assumptions).not.toContainEqual(longer);
    // 24 months meet the B1 tier only, so the months are open: no date.
    const between = run('R03', unmet(open(24)));
    expect(between.checks.find((c) => c.id === 'DE-C19-months')?.status).toBe(
      'UNKNOWN',
    );
    expect(timeOf(between)).toEqual(none);
    expect(between.assumptions).toEqual([]);
    // A Blue Card from 2027-03-01: the months count from it, so 18 set the
    // date on the longer period; 30 are enough on either tier and the card
    // sets it.
    const later = (months: number) =>
      run(
        'R03',
        unmet({
          ...open(months),
          permits: [
            { kind: 'other', from: '2024-08-01', to: '2027-02-28' },
            { kind: 'blue-card', from: '2027-03-01' },
          ],
          mobility: {
            blueCard: {
              ...open(months).mobility!.blueCard!,
              cardHeldAtDecision: undefined,
            },
          },
        }),
      );
    expect(timeOf(later(18))).toEqual({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2027-12-01',
    });
    expect(later(18).assumptions).toContainEqual(longer);
    expect(timeOf(later(30))).toEqual({
      timeStatus: 'FUTURE',
      timeEarliestDate: '2027-03-01',
    });
    expect(later(30).assumptions).not.toContainEqual(longer);
  });
});

// Mulberry32, as in random.test.ts: each case is reproducible from its seed.
function integers(seed: number) {
  let state = seed;
  return (min: number, max: number) => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    const r = ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    return min + Math.floor(r * (max - min + 1));
  };
}

/**
 * The first five cases hold one permit, starting two to seven years back,
 * one band each. The rest split the time since the start over up to three
 * permits, some with a gap between them, add a short trip in the past and a
 * planned trip of up to ten months, and leave the questions that shorten a
 * period unanswered at times. Months and marriages fall below or above
 * their threshold in turn.
 */
function generated(
  route: Timed,
  int: (min: number, max: number) => number,
  i: number,
): DeFullRequest {
  const from = addDays(day, -365 * (2 + (i % 5)) - int(0, 364));
  const enough = i % 2 === 0;
  const req: DeFullRequest = {
    ...others[route](from),
    ...(route === 'R01' && {
      contributionMonths: enough ? int(60, 66) : int(50, 59),
    }),
    ...(route === 'R02' && {
      contributionMonths: enough ? int(36, 42) : int(28, 35),
    }),
    ...(route === 'R03' && {
      blueCardEmploymentMonths: enough ? int(27, 30) : int(12, 20),
    }),
    ...(route === 'R08' && {
      marriedOn: addDays(day, enough ? -int(760, 1000) : -int(400, 700)),
    }),
  };
  if (i < 5) return req;
  const kind = req.permits![0].kind;
  const span = daysBetween(from, day);
  const cuts = [...new Set([int(90, span - 90), int(90, span - 90)])]
    .sort((a, b) => a - b)
    .slice(0, int(0, 2));
  const permits: DePermit[] = [];
  let start = from;
  for (const cut of cuts) {
    const next = addDays(from, cut);
    const gap = int(0, 1)
      ? int(1, Math.min(60, daysBetween(start, next) - 1))
      : 0;
    permits.push({ kind, from: start, to: addDays(next, -1 - gap) });
    start = next;
  }
  permits.push({ kind, from: start });
  const left = addDays(from, int(30, span - 60));
  const leaving = addDays(day, int(10, 200));
  const trips: DeTrip[] = [
    ...(int(0, 1)
      ? [{ departed: left, returned: addDays(left, int(1, 40)) }]
      : []),
    ...(int(0, 1)
      ? [{ departed: leaving, returned: addDays(leaving, int(10, 300)) }]
      : []),
  ];
  return {
    ...req,
    permits,
    trips,
    ...(route === 'R02' && {
      trainedInGermany: [undefined, true, false][int(0, 2)],
    }),
    mobility:
      route === 'R03'
        ? {
            blueCard: int(0, 1)
              ? blueCard
              : {
                  ...blueCard,
                  fastTrack: undefined,
                  language: undefined,
                  languageWaiverAcceptedForTier: true,
                },
          }
        : {
            titles: permits.map((permit) => ({
              kind,
              from: permit.from,
              validTo: permit.to ?? null,
              noOtherLossEvent: true,
              trips: [],
            })),
          },
  };
}

describe('the time fields agree with the route once the other conditions are met', () => {
  test.each(timed.map((route, i) => [route, 0x211de + i] as const))(
    '%s (seed %i)',
    (route, seed) => {
      const int = integers(seed);
      const seen = new Set<string>();
      for (let i = 0; i < 12; i++) {
        const req = generated(route, int, i);
        const fixed = run(route, req);
        const expected =
          fixed.status === 'FUTURE'
            ? { timeStatus: 'FUTURE', timeEarliestDate: fixed.earliestDate }
            : fixed.status === 'MET'
              ? { timeStatus: 'MET' }
              : none;
        const open = unconfirmed(req);
        const results = [
          run(route, unmet(req)),
          run(route, open),
          run(route, { ...open, locale: 'en' }),
        ];
        expect(results[0].status).toBe('NOT_MET');
        for (const [n, path] of results.entries()) {
          expect(['NOT_MET', 'UNKNOWN']).toContain(path.status);
          expect(timeOf(path), JSON.stringify(req)).toEqual(expected);
          // A time date rests on the FUTURE route's assumptions.
          if (n < 2) expect(path.assumptions).toEqual(fixed.assumptions);
        }
        seen.add(fixed.status);
      }
      expect(seen).toContain('FUTURE');
      expect(seen).toContain('MET');
    },
  );
});
