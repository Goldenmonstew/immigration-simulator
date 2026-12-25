import { describe, expect, it } from 'vitest';
import { addDays } from '../src/dates';
import {
  evaluateNewZealand,
  type NzRequest,
  type NzTrip,
} from '../src/new-zealand';
import {
  evaluateNewZealandFull,
  type NzFullRequest,
} from '../src/new-zealand-full';
import {
  nzPrvWindowEnds,
  type NzResidentAnswers,
} from '../src/new-zealand-resident';

type Travel = NonNullable<NzResidentAnswers['travel']>;
type Prv = NonNullable<NzResidentAnswers['prv']>;
type Citizen = NonNullable<NzResidentAnswers['citizenship']>;
const base: NzFullRequest = {
  simulationDate: '2026-11-23',
  dateOfBirth: '1990-01-01',
  firstArrival: '2019-01-01',
  residentVisa: { granted: '2020-01-01', category: 'general' },
  trips: [],
  nonPrincipal: false,
  common: {
    character: 'clear',
    residenceFiling: {
      currentVisa: 'other-eligible-temporary-or-resident',
      statutoryBar: 'none',
      atImmigrationControlArea: false,
      hasOmittedRelationshipVisaDependant: false,
    },
    dependants: [],
    identityDocuments: true,
    requiredFeePaid: true,
  },
};
const prvReady: Prv = {
  australianPrvBasis: 'other',
  role: 'principal',
  conditions: 'none',
  deportationLiability: 'none',
  furtherPoliceEvidence: 'not-requested',
  otherCommitments: [],
};
// The questionnaire asks only the principal for an Australian basis.
const memberPrv: Prv = { ...prvReady, australianPrvBasis: undefined };
const citizenReady: Citizen = {
  fullCapacity: true,
  character: 'clear',
  foreignPoliceEvidence: 'not-requested',
  understandsResponsibilities: true,
  english: 'evidenced',
  residenceIntent: 'nz-or-realm',
  identityDocumentsAndWitness: true,
  oath: 'willing',
  presenceException: 'none',
  feeCategory: 'standard',
};
function pathway(
  id: string,
  resident: NzResidentAnswers,
  req: Partial<NzFullRequest> = {},
) {
  return evaluateNewZealandFull({
    ...base,
    ...req,
    resident: {
      ...resident,
      travel: {
        currentlyInNz: true,
        restrictedEntry: false,
        firstEntryClass: 'standard',
        ...resident.travel,
      },
    },
  }).columns[0].pathways.find((p) => p.id === id)!;
}
function check(p: ReturnType<typeof pathway>, id: string) {
  return p.checks.find((c) => c.id === id)!;
}
function expectOutcome(
  path: ReturnType<typeof pathway>,
  id: string,
  status: 'MET' | 'UNKNOWN' | 'NOT_MET',
  date = base.simulationDate,
) {
  expect(check(path, id).status, id).toBe(status);
  expect(path.status, path.id).toBe(status);
  expect(path.earliestDate, path.id).toBe(status === 'MET' ? date : undefined);
}
const travel = (
  t: Travel,
  req: Partial<NzFullRequest> = {},
  pr: Prv = prvReady,
) => pathway('NZ-TRAVEL', { travel: t, prv: pr }, req);
const prv = (pr: Prv, req: Partial<NzFullRequest> = {}) =>
  pathway('NZ-PRV', { prv: { ...prvReady, ...pr } }, req);
const citizen = (
  c: Citizen,
  req: Partial<NzFullRequest> = {},
  pr: Prv = prvReady,
) =>
  pathway(
    'NZ-CITIZENSHIP',
    { citizenship: { ...citizenReady, ...c }, prv: pr },
    req,
  );

describe('required facts at filing', () => {
  const subsequent: Travel = {
    action: 'subsequent',
    variationBasis: 'ordinary',
    atExpiry: { eligibleForPrv: true, variation: 'none' },
  };
  const former: Prv = {
    ...prvReady,
    expiredOn: '2026-10-01',
    formerResidentIssue: 'none',
  };
  it.each([
    ['onshore work visa', false, 'work', 'MET'],
    ['onshore Interim Visa', false, 'interim-work-renewal', 'NOT_MET'],
    ['offshore without a visa', true, 'none', 'MET'],
  ] as const)(
    'checks ordinary RV2 and RV4 filing for %s',
    (_label, filingFromOverseas, currentVisa, status) => {
      const req = {
        common: {
          ...base.common,
          residenceFiling: {
            ...base.common?.residenceFiling,
            filingFromOverseas,
            currentVisa,
          },
        },
      };
      // Both applications use a former resident who is still within the RV2 grace period.
      for (const path of [prv(former, req), travel(subsequent, req, former)]) {
        expectOutcome(path, 'NZ-RESIDENCE-FILING', status);
      }
    },
  );
  it('allows a former resident to lodge alone at the border under RV4', () => {
    const common = {
      ...base.common,
      residenceFiling: {
        statutoryBar: 'none' as const,
        atImmigrationControlArea: true,
        visaWaiverAtControlArea: true,
        dependentChildrenUnlawfullyInNz: [{ dateOfBirth: '2008-10-01' }],
      },
    };
    const alone = travel(subsequent, { common }, former);
    expectOutcome(alone, 'NZ-FAMILY-FILING', 'MET');
    expect(alone.checks.some((c) => c.id === 'NZ-R5-125')).toBe(false);
    for (const [visaWaiverAtControlArea, status] of [
      [undefined, 'UNKNOWN'],
      [false, 'NOT_MET'],
    ] as const)
      expectOutcome(
        travel(
          subsequent,
          {
            common: {
              ...common,
              residenceFiling: {
                ...common.residenceFiling,
                visaWaiverAtControlArea,
              },
            },
          },
          former,
        ),
        'NZ-RESIDENCE-FILING',
        status,
      );
    const joint = travel(
      subsequent,
      {
        common: {
          ...common,
          dependants: [
            {
              relation: 'partner',
              partnershipRequirementsMet: true,
              identityDocuments: true,
            },
          ],
        },
      },
      former,
    );
    expectOutcome(joint, 'NZ-FAMILY-FILING', 'NOT_MET');
  });
  it.each([true, false, undefined])(
    'uses the actual payment answer (%s) for each application',
    (requiredFeePaid) => {
      const req = { common: { ...base.common, requiredFeePaid } };
      const status =
        requiredFeePaid === undefined
          ? 'UNKNOWN'
          : requiredFeePaid
            ? 'MET'
            : 'NOT_MET';
      for (const result of [
        travel({ action: 'variation', variationBasis: 'ordinary' }, req),
        travel(subsequent, req, former),
        prv({}, req),
        citizen({}, req),
      ]) {
        expectOutcome(result, 'NZ-FILING-FEE', status);
        if (requiredFeePaid === undefined)
          expect(check(result, 'NZ-FILING-FEE').pendingDetails).toEqual([
            'PD-220',
          ]);
      }
      expect(
        travel(
          { action: 'initial', passportCoversInitialConditions: true },
          { ...req, travelConditionsEnd: base.simulationDate },
        ).status,
      ).toBe('MET');
    },
  );
  it.each([false, undefined])(
    'checks lodging documents (%s) and the original grant separately',
    (identityDocuments) => {
      const req = { common: { ...base.common, identityDocuments } };
      const status = identityDocuments === undefined ? 'UNKNOWN' : 'NOT_MET';
      for (const result of [
        travel({ action: 'variation', variationBasis: 'ordinary' }, req),
        travel(subsequent, req, former),
        prv({}, req),
      ])
        expectOutcome(result, 'NZ-IDENTITY', status);
      expectOutcome(
        travel(
          {
            action: 'initial',
            passportCoversInitialConditions: identityDocuments,
          },
          { travelConditionsEnd: base.simulationDate },
        ),
        'NZ-P1-1-PASSPORT',
        status,
      );
    },
  );
  it('applies R2.1 to inclusion in a further visa application without disqualifying a former secondary applicant filing alone', () => {
    const child = {
      relation: 'child' as const,
      dateOfBirth: '2001-11-23',
      single: true,
      hasOwnChildren: false,
      financiallyDependent: true,
      identityDocuments: true,
      character: 'clear' as const,
    };
    const req = { common: { ...base.common, dependants: [child] } };
    for (const result of [
      travel({ action: 'variation', variationBasis: 'ordinary' }, req),
      travel(subsequent, req, former),
      prv({}, req),
    ])
      expectOutcome(result, 'NZ-DEPENDANTS', 'NOT_MET');
    expectOutcome(
      prv(
        { role: 'linked', principalHoldsPrv: true },
        { dateOfBirth: child.dateOfBirth },
      ),
      'NZ-P2-6',
      'MET',
    );
  });
  it('keeps mandatory residence inclusion separate from eligibility for a special travel variation', () => {
    const variation: Travel = {
      action: 'variation',
      variationBasis: 'partner',
      nzCitizenPartnerSupportsInWriting: true,
      sameOngoingSponsoredPartnership: true,
      genuineCohabitationMonths: 12,
    };
    const req = {
      common: {
        ...base.common,
        residenceFiling: {
          atImmigrationControlArea: false,
          hasOmittedRelationshipVisaDependant: true,
        },
      },
    };
    expectOutcome(prv({}, req), 'NZ-FAMILY-FILING', 'NOT_MET');
    expectOutcome(
      travel(subsequent, req, former),
      'NZ-FAMILY-FILING',
      'NOT_MET',
    );
    const baseline = travel(variation);
    expectOutcome(baseline, 'NZ-P1-3', 'MET');
    expect(travel(variation, req)).toEqual(baseline);
  });
  it('requires an answer on entry bans for permanent residence and distinguishes outstanding DIA evidence', () => {
    for (const restrictedEntry of [true, undefined]) {
      expectOutcome(
        pathway('NZ-PRV', { prv: prvReady, travel: { restrictedEntry } }),
        'NZ-P2-5',
        restrictedEntry === true ? 'NOT_MET' : 'UNKNOWN',
      );
    }
    expectOutcome(
      citizen({ foreignPoliceEvidence: 'requested-outstanding' }),
      'NZ-P3-3-POLICE',
      'NOT_MET',
    );
    expectOutcome(
      citizen({ foreignPoliceEvidence: undefined }),
      'NZ-P3-3-POLICE',
      'UNKNOWN',
    );
  });
});

describe('RV1.20 joint PRV application', () => {
  const recent = {
    firstArrival: '2025-11-01',
    residentVisa: { granted: '2025-11-01', category: 'general' as const },
    trips: [],
  };
  const application = {
    ...recent,
    prv: prvReady,
    travel: { currentlyInNz: true, restrictedEntry: false },
  };
  const partner = {
    relation: 'partner' as const,
    residenceFiling: base.common?.residenceFiling,
    partnershipRequirementsMet: true,
    identityDocuments: true,
    character: 'clear' as const,
    dateOfBirth: '1992-05-01',
    prvApplication: application,
  };
  type Included = NonNullable<
    NonNullable<NzFullRequest['common']>['dependants']
  >[number];
  const together = (
    person: Included | Included[],
    main: Partial<NzFullRequest> = {},
  ) =>
    prv(
      {},
      {
        firstArrival: '2018-01-01',
        residentVisa: { granted: '2018-01-01', category: 'general' },
        ...main,
        common: {
          ...base.common,
          dependants: Array.isArray(person) ? person : [person],
        },
      },
    );

  it('assesses each original principal in their own right, with the same date as filing alone', () => {
    const joint = together(partner);
    const alone = prv(prvReady, {
      ...recent,
      dateOfBirth: partner.dateOfBirth,
    });
    expect(check(joint, 'NZ-P2-1').status).toBe('MET');
    expect(check(joint, 'NZ-P2-PARTNER').status).toBe('NOT_MET');
    expect(alone.status).toBe('FUTURE');
    expect(joint.status).toBe(alone.status);
    expect(joint.earliestDate).toBe('2027-11-01');
    expect(joint.earliestDate).toBe(alone.earliestDate);
    expectOutcome(
      together(partner, { simulationDate: '2027-11-01' }),
      'NZ-P2-PARTNER',
      'MET',
      '2027-11-01',
    );
  });
  it('requires the partner’s original role and own timeline and checks non-time restrictions', () => {
    expectOutcome(
      together({ ...partner, prvApplication: undefined }),
      'NZ-P2-PARTNER',
      'UNKNOWN',
    );
    expectOutcome(
      together({
        ...partner,
        prvApplication: {
          ...application,
          prv: { ...prvReady, role: undefined },
        },
      }),
      'NZ-P2-PARTNER',
      'UNKNOWN',
    );
    expectOutcome(
      together({ ...partner, prvApplication: { prv: prvReady } }),
      'NZ-P2-PARTNER',
      'UNKNOWN',
    );
    expectOutcome(
      together({
        ...partner,
        prvApplication: {
          ...application,
          prv: { ...prvReady, conditions: 'breached' },
        },
      }),
      'NZ-P2-PARTNER',
      'NOT_MET',
    );
    expectOutcome(
      together({ ...partner, partnershipRequirementsMet: false }),
      'NZ-DEPENDANTS',
      'NOT_MET',
    );
  });
  it('uses the original principal for a linked partner and checks their own entry', () => {
    const linked = {
      ...application,
      linkedToJointPrincipal: true,
      prv: { ...prvReady, role: 'linked' as const },
    };
    expectOutcome(
      together({
        ...partner,
        prvApplication: { ...linked, linkedToJointPrincipal: false },
      }),
      'NZ-P2-PARTNER',
      'UNKNOWN',
    );
    expectOutcome(
      together({
        ...partner,
        prvApplication: {
          ...linked,
          linkedToJointPrincipal: false,
          prv: { ...linked.prv, principalHoldsPrv: false },
        },
      }),
      'NZ-P2-PARTNER',
      'NOT_MET',
    );
    expectOutcome(
      together({ ...partner, prvApplication: linked }),
      'NZ-P2-PARTNER',
      'MET',
    );
    expectOutcome(
      together({
        ...partner,
        prvApplication: {
          ...linked,
          travel: { ...linked.travel, firstResidentEntry: null },
        },
      }),
      'NZ-P2-PARTNER',
      'NOT_MET',
    );
  });
  const child: Included = {
    relation: 'child',
    residenceFiling: base.common?.residenceFiling,
    dateOfBirth: '2017-02-01',
    identityDocuments: true,
    character: 'clear',
    single: true,
    relocationAuthority: 'right-evidenced',
    prvApplication: application,
  };
  const linkedChild = {
    ...child,
    prvApplication: {
      ...application,
      linkedToJointPrincipal: true,
      prv: { ...prvReady, role: 'linked' as const },
    },
  };

  it.each([undefined, '2025-11-01'])(
    'projects the independently granted child’s date with firstResidentEntry = %s',
    (firstResidentEntry) => {
      const travel = { ...application.travel, firstResidentEntry };
      const alone = pathway(
        'NZ-PRV',
        { prv: prvReady, travel },
        {
          ...recent,
          dateOfBirth: child.dateOfBirth,
        },
      );
      const family = [
        linkedChild,
        { ...child, prvApplication: { ...application, travel } },
      ];
      const joint = together(family);
      expect(check(joint, 'NZ-P2-CHILD-1').status).toBe('MET');
      expect(check(joint, 'NZ-P2-CHILD-2').status).toBe('NOT_MET');
      expect(check(joint, 'NZ-P2-1').status).toBe('MET');
      for (const path of [alone, joint]) {
        expect(path.status).toBe('FUTURE');
        expect(path.earliestDate).toBe('2027-11-01');
      }
      expectOutcome(
        together(family, { simulationDate: '2027-11-01' }),
        'NZ-P2-CHILD-2',
        'MET',
        '2027-11-01',
      );
    },
  );

  it.each([undefined, '2027-11-03'])(
    'preserves the joint date before the recorded trip causes expiry (expiredOn = %s)',
    (expiredOn) => {
      const result = together({
        ...child,
        prvApplication: {
          ...application,
          trips: [{ departed: '2027-11-02', returned: '2027-11-06' }],
          prv: { ...prvReady, expiredOn },
        },
      });
      expect(check(result, 'NZ-P2-CHILD-1').status).toBe('NOT_MET');
      expect(result.status).toBe('FUTURE');
      expect(result.earliestDate).toBe('2027-11-01');
    },
  );

  const departureDayGrant = {
    ...application,
    firstArrival: '2020-01-01',
    trips: [{ departed: '2025-11-01', returned: '2025-12-01' }],
  };
  it.each([
    ['offshore', undefined, '2027-12-01'],
    ['offshore', '2025-12-01', '2027-12-01'],
    [undefined, '2025-12-01', '2027-12-01'],
    ['onshore', undefined, '2027-11-01'],
  ] as const)(
    'uses the first resident day for a grant on departure (location %s, explicit entry %s)',
    (grantLocation, firstResidentEntry, due) => {
      const travel: Travel = {
        ...application.travel,
        firstEntryClass: 'standard',
        grantLocation,
        firstResidentEntry,
      };
      const family = {
        ...child,
        prvApplication: { ...departureDayGrant, travel },
      };
      const alone = pathway(
        'NZ-PRV',
        { prv: prvReady, travel },
        departureDayGrant,
      );
      for (const result of [alone, together(family)]) {
        expect(result.status).toBe('FUTURE');
        expect(result.earliestDate).toBe(due);
      }
      expectOutcome(
        together(family, { simulationDate: due }),
        'NZ-P2-CHILD-1',
        'MET',
        due,
      );
    },
  );
  it('withholds a joint date if a grant and departure cannot be ordered', () => {
    const family = {
      ...child,
      prvApplication: {
        ...departureDayGrant,
        travel: { ...application.travel, firstEntryClass: 'standard' as const },
      },
    };
    const result = together(family, { simulationDate: '2027-11-01' });
    expectOutcome(result, 'NZ-P2-CHILD-1', 'UNKNOWN');
    expect(check(result, 'NZ-P2-CHILD-1').pendingDetails).toContain('PD-222');
    expect(together(family).earliestDate).toBeUndefined();
    const legacy = evaluateNewZealand({
      simulationDate: base.simulationDate,
      dateOfBirth: child.dateOfBirth!,
      ...departureDayGrant,
    }).pathways.find((path) => path.id === 'NZ-PRV');
    expect(legacy?.status).toBe('FUTURE');
    expect(legacy?.earliestDate).toBe('2027-11-01');
  });

  it('uses the reported first resident entry when the travel history suggests an earlier date', () => {
    const family = {
      ...child,
      prvApplication: {
        ...application,
        travel: {
          ...application.travel,
          firstEntryClass: 'standard' as const,
          firstResidentEntry: '2026-02-01',
        },
      },
    };
    expectOutcome(
      together(family, { simulationDate: '2027-11-01' }),
      'NZ-P2-CHILD-1',
      'NOT_MET',
    );
    expectOutcome(
      together(family, { simulationDate: '2028-02-01' }),
      'NZ-P2-CHILD-1',
      'MET',
      '2028-02-01',
    );
  });

  it('requires the child’s original role, own residence history and applicable evidence', () => {
    expectOutcome(
      together({ ...child, prvApplication: undefined }),
      'NZ-P2-CHILD-1',
      'UNKNOWN',
    );
    expectOutcome(
      together({ ...child, prvApplication: { prv: prvReady } }),
      'NZ-P2-CHILD-1',
      'UNKNOWN',
    );
    expectOutcome(
      together({
        ...child,
        prvApplication: {
          ...application,
          prv: { ...prvReady, conditions: 'breached' },
        },
      }),
      'NZ-P2-CHILD-1',
      'NOT_MET',
    );
    expectOutcome(together(linkedChild), 'NZ-P2-CHILD-1', 'MET');
    expectOutcome(
      together({
        ...linkedChild,
        prvApplication: {
          ...linkedChild.prvApplication,
          travel: { ...application.travel, firstResidentEntry: null },
        },
      }),
      'NZ-P2-CHILD-1',
      'NOT_MET',
    );
  });

  it.each([true, false])(
    'rechecks the age of every child on the joint date (partner included: %s)',
    (withPartner) => {
      const readyPartner = {
        ...partner,
        prvApplication: {
          ...application,
          firstArrival: '2018-01-01',
          residentVisa: { granted: '2018-01-01', category: 'general' as const },
        },
      };
      const ageingChild = {
        ...linkedChild,
        hasOwnChildren: false,
        financiallyDependent: true,
      };
      const family = (dateOfBirth: string) => [
        ...(withPartner ? [readyPartner] : []),
        { ...ageingChild, dateOfBirth },
      ];
      for (const birth of ['2002-02-01', '2002-11-01']) {
        const joint = together(family(birth), recent);
        expect(check(joint, 'NZ-DEPENDANTS').status).toBe('MET');
        expectOutcome(joint, 'NZ-P2-JOINT-DATE', 'NOT_MET');
        expectOutcome(
          together(family(birth), { ...recent, simulationDate: '2027-11-01' }),
          'NZ-DEPENDANTS',
          'NOT_MET',
        );
      }
      const eligible = together(family('2002-11-02'), recent);
      expect(eligible.status).toBe('FUTURE');
      expect(eligible.earliestDate).toBe('2027-11-01');
      expectOutcome(
        together(family('2002-11-02'), {
          ...recent,
          simulationDate: '2027-11-01',
        }),
        'NZ-DEPENDANTS',
        'MET',
        '2027-11-01',
      );
    },
  );

  it('rules out a joint date when a child with an unanswered original role must already have aged out', () => {
    const joint = together(
      {
        ...linkedChild,
        prvApplication: undefined,
        dateOfBirth: '2002-02-01',
        hasOwnChildren: false,
        financiallyDependent: true,
      },
      recent,
    );
    expect(check(joint, 'NZ-P2-CHILD-1').status).toBe('UNKNOWN');
    expectOutcome(joint, 'NZ-P2-JOINT-DATE', 'NOT_MET');
  });

  it('rechecks an earlier qualifying child’s expiry grace when a sibling sets the joint date', () => {
    const former = {
      ...child,
      prvApplication: {
        ...application,
        firstArrival: '2019-01-01',
        residentVisa: { granted: '2020-01-01', category: 'general' as const },
        travelConditionsEnd: '2026-12-01',
        trips: [{ departed: '2026-11-29', returned: '2026-12-07' }],
      },
    };
    const joint = together([former, child]);
    expect(check(joint, 'NZ-P2-CHILD-1').status).toBe('MET');
    expectOutcome(joint, 'NZ-P2-JOINT-DATE', 'NOT_MET');
    expectOutcome(
      together([former, child], { simulationDate: '2027-11-01' }),
      'NZ-P2-CHILD-1',
      'NOT_MET',
    );
  });
  it('withholds a date when ageing into the financial dependency test needs more evidence', () => {
    const family = {
      ...linkedChild,
      dateOfBirth: '2006-05-01',
      hasOwnChildren: false,
    };
    const joint = together(family, recent);
    expect(check(joint, 'NZ-DEPENDANTS').status).toBe('MET');
    expectOutcome(joint, 'NZ-P2-JOINT-DATE', 'UNKNOWN');
    expectOutcome(
      together(family, { ...recent, simulationDate: '2027-11-01' }),
      'NZ-DEPENDANTS',
      'UNKNOWN',
    );
  });
  it('does not project a joint date after the first applicant’s visa has lapsed outside the grace period', () => {
    const joint = together(partner, {
      travelConditionsEnd: '2026-12-01',
      trips: [{ departed: '2026-11-29', returned: '2026-12-07' }],
    });
    expect(joint.status).toBe('NOT_MET');
    expect(joint.summary).toContain('2027-11-01');
    expect(joint.earliestDate).toBeUndefined();
  });
});

describe('resident travel conditions and subsequent residence', () => {
  const openTripRecord: Partial<NzFullRequest> = {
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2025-10-01', category: 'general' },
    trips: [],
  };
  const initialTravel: Travel = {
    action: 'initial',
    firstEntryClass: 'standard',
    passportCoversInitialConditions: true,
  };
  const openTripTravel = { ...initialTravel, currentlyInNz: false };
  it.each([
    ['unreported current location', {}, {}, 'UNKNOWN'],
    ['currently onshore', { currentlyInNz: true }, {}, 'MET'],
    [
      'unconfirmed grant location while abroad',
      { currentlyInNz: false },
      {},
      'UNKNOWN',
    ],
    [
      'offshore grant and no first entry',
      {
        currentlyInNz: false,
        grantLocation: 'offshore',
        firstResidentEntry: null,
      },
      {},
      'NOT_MET',
    ],
    [
      'onshore grant before leaving',
      { currentlyInNz: false, grantLocation: 'onshore' },
      {},
      'MET',
    ],
    [
      'arrival on another visa after the first-entry deadline',
      { currentlyInNz: true, grantLocation: 'offshore' },
      { firstArrival: '2026-11-01' },
      'NOT_MET',
    ],
  ] as const)(
    'checks first entry and multiple-entry conditions for %s',
    (_label, evidence, record, status) => {
      const path = evaluateNewZealandFull({
        ...base,
        ...openTripRecord,
        ...record,
        resident: { travel: { ...initialTravel, ...evidence } },
      }).columns[0].pathways.find((p) => p.id === 'NZ-TRAVEL')!;
      expectOutcome(path, 'NZ-P1-1', status);
      expect(check(path, 'NZ-P1-1-TRAVEL').status).toBe(status);
      if (status === 'NOT_MET')
        expect(check(path, 'NZ-P1-1-TRAVEL').explanation).toContain('从未生效');
    },
  );

  it.each([
    ['2025-10-01', undefined, 'UNKNOWN'],
    ['2025-10-01', '2025-10-01', 'MET'],
    ['2025-10-02', undefined, 'MET'],
  ] as const)(
    'checks an offshore grant with return on %s and reported resident entry %s',
    (returned, firstResidentEntry, status) => {
      const path = travel(
        { ...openTripTravel, grantLocation: 'offshore', firstResidentEntry },
        { ...openTripRecord, trips: [{ departed: '2025-09-01', returned }] },
      );
      expectOutcome(path, 'NZ-P1-1', status);
      expect(check(path, 'NZ-P1-1-TRAVEL').status).toBe(status);
    },
  );

  it.each([
    ['2026-09-30', 'standard', 'UNKNOWN', 'FUTURE', '2026-09-30'],
    ['2026-10-01', 'standard', 'NOT_MET', 'NOT_MET', undefined],
    ['2026-09-30', undefined, 'UNKNOWN', 'UNKNOWN', undefined],
  ] as const)(
    'checks a planned first arrival on %s with entry class %s',
    (firstArrival, firstEntryClass, checkStatus, pathStatus, earliest) => {
      const path = travel(
        { ...openTripTravel, grantLocation: 'offshore', firstEntryClass },
        { ...openTripRecord, firstArrival, simulationDate: '2026-09-01' },
      );
      expect(check(path, 'NZ-P1-1').status).toBe(checkStatus);
      expect(check(path, 'NZ-P1-1-TRAVEL').status).toBe(checkStatus);
      expect(path.status).toBe(pathStatus);
      expect(path.earliestDate).toBe(earliest);
    },
  );

  it.each([
    ['2025-09-01', '2025-09-10', 'UNKNOWN'],
    ['2025-11-01', '2025-11-10', 'MET'],
    ['2026-12-01', '2026-12-10', 'UNKNOWN'],
  ] as const)(
    'checks whether a return on %s–%s rules out being abroad at grant',
    (departed, returned, status) => {
      const path = travel(openTripTravel, {
        ...openTripRecord,
        trips: [{ departed, returned }],
      });
      expectOutcome(path, 'NZ-P1-1', status);
    },
  );

  it('keeps first entry unconfirmed if the visa lapsed just after its first-entry deadline', () => {
    const path = travel(openTripTravel, openTripRecord, {
      ...prvReady,
      expiredOn: '2026-10-01',
    });
    expect(check(path, 'NZ-P1-1').status).toBe('UNKNOWN');
    expect(path.status).toBe('NOT_MET');
    expect(path.earliestDate).toBeUndefined();
  });

  const reviewRecord: Partial<NzFullRequest> = {
    firstArrival: '2018-01-01',
    residentVisa: { granted: '2018-01-01', category: 'general' },
    travelConditionsEnd: '2026-06-30',
    trips: [],
  };
  const reviewPath = (
    id: string,
    location: boolean | undefined,
    expiredOn?: string,
  ) =>
    pathway(
      id,
      {
        travel: {
          currentlyInNz: location,
          action: 'initial',
          passportCoversInitialConditions: true,
        },
        prv: { ...prvReady, formerResidentIssue: 'none', expiredOn },
        citizenship: citizenReady,
      },
      reviewRecord,
    );

  it.each([
    ['NZ-TRAVEL', 'NZ-P1-1-TRAVEL', 'NOT_MET', 'NOT_MET', 'NOT_MET'],
    ['NZ-PRV', 'NZ-P2-1', 'UNKNOWN', 'UNKNOWN', 'MET'],
    ['NZ-CITIZENSHIP', 'NZ-P3-1-STATUS', 'NOT_MET', 'UNKNOWN', 'MET'],
  ] as const)(
    'assesses the open trip after expiry for %s without inventing a lapse date',
    (id, condition, offshore, unreportedLocation, onshore) => {
      expectOutcome(reviewPath(id, false), condition, offshore);
      expectOutcome(reviewPath(id, undefined), condition, unreportedLocation);
      expectOutcome(reviewPath(id, true), condition, onshore);
    },
  );

  it('uses the actual offshore lapse date at 90 and 91 days, and does not count an undated absence', () => {
    expectOutcome(reviewPath('NZ-PRV', false, '2026-08-25'), 'NZ-P2-1', 'MET');
    expectOutcome(
      reviewPath('NZ-PRV', false, '2026-08-24'),
      'NZ-P2-1',
      'NOT_MET',
    );
    expect(
      check(reviewPath('NZ-CITIZENSHIP', false), 'NZ-P3-1-PRESENCE').status,
    ).toBe('UNKNOWN');
  });

  it('keeps the visa valid through its last travel day and uses the lapse date of a recorded trip', () => {
    const req = {
      ...reviewRecord,
      trips: [{ departed: '2026-06-25', returned: '2026-07-03' }],
    };
    const t: Travel = {
      action: 'initial',
      passportCoversInitialConditions: true,
      currentlyInNz: false,
    };
    expectOutcome(
      travel(t, { ...req, simulationDate: '2026-06-30' }),
      'NZ-P1-1-TRAVEL',
      'MET',
      '2026-06-30',
    );
    expectOutcome(
      travel(t, { ...req, simulationDate: '2026-07-01' }),
      'NZ-P1-1-TRAVEL',
      'NOT_MET',
    );
    const laterTrip = {
      ...req,
      trips: [{ departed: '2026-07-01', returned: '2026-07-03' }],
    };
    expectOutcome(
      travel(t, { ...laterTrip, simulationDate: '2026-07-01' }),
      'NZ-P1-1-TRAVEL',
      'NOT_MET',
    );
    expectOutcome(
      travel(t, { ...laterTrip, simulationDate: '2026-07-02' }),
      'NZ-P1-1-TRAVEL',
      'NOT_MET',
    );
  });

  it('retains initial travel, separates passport, and uses the shorter Pacific first-entry deadline', () => {
    expect(
      travel(
        { action: 'initial', passportCoversInitialConditions: true },
        { travelConditionsEnd: base.simulationDate },
      ).status,
    ).toBe('MET');
    expect(
      check(
        travel({ action: 'initial', passportCoversInitialConditions: false }),
        'NZ-P1-1-PASSPORT',
      ).status,
    ).toBe('NOT_MET');
    const t: Travel = {
      firstEntryClass: 'pacific-quota',
      action: 'initial',
      passportCoversInitialConditions: true,
    };
    const offshore = {
      ...base,
      residentVisa: { granted: '2025-01-01', category: 'general' as const },
    };
    expect(
      check(travel(t, { ...offshore, firstArrival: '2025-03-31' }), 'NZ-P1-1')
        .status,
    ).toBe('MET');
    expect(
      check(travel(t, { ...offshore, firstArrival: '2025-04-01' }), 'NZ-P1-1')
        .status,
    ).toBe('NOT_MET');
    expectOutcome(
      travel(
        { ...t, firstEntryClass: undefined },
        { ...offshore, firstArrival: '2025-04-01' },
      ),
      'NZ-P1-1',
      'UNKNOWN',
    );
    const lapse = travel(t, {
      ...offshore,
      firstArrival: '2025-03-01',
      travelConditionsEnd: '2025-04-01',
      trips: [{ departed: '2025-03-15', returned: '2025-05-01' }],
    });
    expect(check(lapse, 'NZ-P1-1-TRAVEL').status).toBe('NOT_MET');
    const child = travel(
      {
        firstEntryClass: 'aip-child',
        parentFirstEntry: 'completed',
        parentTravelEnd: '2028-01-31',
        action: 'initial',
        passportCoversInitialConditions: true,
      },
      {
        ...offshore,
        firstArrival: '2026-02-01',
      },
    );
    expect(check(child, 'NZ-P1-1').status).toBe('MET');
    expect(check(child, 'NZ-P1-1-TRAVEL').explanation).toContain('2028-01-31');
  });
  it('distinguishes a secure onshore variation from the longer period and an offshore ban', () => {
    const banned: Travel = {
      action: 'variation',
      variationBasis: 'ordinary',
      restrictedEntry: true,
    };
    const onshore = travel(banned);
    expect(onshore.status).toBe('MET');
    expect(check(onshore, 'NZ-P1-3').status).toBe('NOT_MET');
    expect(check(onshore, 'NZ-P1-FEE').pendingDetails).toEqual(['PD-225']);
    expect(
      check(travel({ ...banned, currentlyInNz: false }), 'NZ-P1-2').status,
    ).toBe('NOT_MET');
    expect(
      check(travel({ ...banned, restrictedEntry: false }), 'NZ-P1-3').status,
    ).toBe('MET');
  });
  it('recognises documented special variation, with one year of partnership or eight total years secondment', () => {
    const recent = {
      residentVisa: { granted: '2026-10-01', category: 'general' as const },
    };
    const p: Travel = {
      action: 'variation',
      variationBasis: 'partner',
      nzCitizenPartnerSupportsInWriting: true,
      sameOngoingSponsoredPartnership: false,
      restrictedEntry: false,
    };
    expect(
      check(travel({ ...p, genuineCohabitationMonths: 12 }, recent), 'NZ-P1-3')
        .status,
    ).toBe('MET');
    expect(
      check(travel({ ...p, genuineCohabitationMonths: 11 }, recent), 'NZ-P1-3')
        .status,
    ).toBe('NOT_MET');
    const s: Travel = {
      ...p,
      variationBasis: 'secondment',
      employerConfirmsSecondmentAndResidence: true,
    };
    expect(
      check(travel({ ...s, totalSecondmentYears: 8 }, recent), 'NZ-P1-3')
        .status,
    ).toBe('MET');
    expect(
      check(travel({ ...s, totalSecondmentYears: 8.01 }, recent), 'NZ-P1-3')
        .status,
    ).toBe('NOT_MET');
    expect(
      check(travel({ ...p, variationBasis: 'aip' }, recent), 'NZ-P1-3')
        .pendingDetails,
    ).toEqual(['PD-221']);
  });
  it('requires valid recovery grounds at expiry, within the strict PRV window, plus former-holder review', () => {
    const t: Travel = {
      action: 'subsequent',
      variationBasis: 'ordinary',
      restrictedEntry: false,
      atExpiry: { eligibleForPrv: true, variation: 'none' },
    };
    const pr: Prv = {
      ...prvReady,
      expiredOn: '2024-11-24',
      formerResidentIssue: 'none',
    };
    expect(travel(t, {}, pr).status).toBe('MET');
    expect(
      check(
        travel(
          t,
          {},
          { ...pr, furtherPoliceEvidence: 'requested-outstanding' },
        ),
        'NZ-RV-POLICE',
      ).status,
    ).toBe('NOT_MET');
    expect(
      check(travel(t, {}, { ...pr, expiredOn: '2024-11-23' }), 'NZ-P1-4')
        .status,
    ).toBe('NOT_MET');
    expect(
      check(
        travel(t, {}, { ...pr, formerResidentIssue: 'false-identity' }),
        'NZ-RV-FORMER',
      ).status,
    ).toBe('NOT_MET');
    expect(
      check(
        travel(t, {}, { ...pr, formerResidentIssue: 'other-adverse' }),
        'NZ-RV-FORMER',
      ).status,
    ).toBe('UNKNOWN');
    expect(travel({ ...t, firstResidentEntry: null }, {}, pr).status).toBe(
      'NOT_MET',
    );
  });
});

describe('permanent residence', () => {
  it('returns the existing standard projection only when all other eligibility is established', () => {
    expect(prv({}).status).toBe('MET');
    expect(
      check(
        pathway('NZ-PRV', { prv: prvReady, travel: { restrictedEntry: true } }),
        'NZ-P2-5',
      ).status,
    ).toBe('NOT_MET');
    expect(
      check(
        prv({ furtherPoliceEvidence: 'requested-outstanding' }),
        'NZ-RV-POLICE',
      ).status,
    ).toBe('NOT_MET');
    const req = {
      simulationDate: '2024-02-28',
      residentVisa: { granted: '2022-03-01', category: 'general' as const },
    };
    const before = prv({}, req);
    expect(check(before, 'NZ-P2-1').status).toBe('NOT_MET');
    expect(before.status).toBe('FUTURE');
    expect(before.earliestDate).toBe('2024-02-29');
    expect(check(prv({ conditions: 'breached' }, req), 'NZ-P2-4').status).toBe(
      'NOT_MET',
    );
    expect(prv({ conditions: 'breached' }, req).earliestDate).toBeUndefined();
    expect(
      check(prv({ deportationLiability: 'suspended' }), 'NZ-P2-5').status,
    ).toBe('NOT_MET');
    expect(check(prv({}), 'NZ-P2-7').status).toBe('UNKNOWN');
  });
  it('reuses the 183/184-day leap-year boundary and the projected day in the legacy output', () => {
    const record: NzRequest = {
      simulationDate: '2024-05-19',
      dateOfBirth: '1990-01-01',
      firstArrival: '2020-01-10',
      residentVisa: { granted: '2022-05-19', category: 'general' },
      trips: [{ departed: '2023-05-19', returned: '2023-11-18' }],
      locale: 'en',
    };
    for (const simulationDate of ['2024-05-19', '2024-05-20']) {
      const request = { ...record, simulationDate };
      const old = evaluateNewZealand(request).pathways.find(
        (p) => p.id === 'NZ-PRV',
      )!;
      const full = prv({}, request);
      expect(full.status).toBe(old.status);
      expect(full.earliestDate).toBe('2024-05-20');
      expect(full.earliestDate).toBe(old.earliestDate);
      const raw = old.checks.filter((c) =>
        c.sources.some((s) => s.locator === 'RV2.5.1'),
      );
      for (const row of raw)
        expect(check(full, 'NZ-P2-2').explanation).toContain(row.text);
    }
  });

  it('uses 90 days for ordinary visas and three calendar months for RV2.10', () => {
    const pr = { formerResidentIssue: 'none' as const };
    expect(
      check(prv({ ...pr, expiredOn: '2026-08-25' }), 'NZ-P2-1').status,
    ).toBe('MET');
    expect(
      check(prv({ ...pr, expiredOn: '2026-08-24' }), 'NZ-P2-1').status,
    ).toBe('NOT_MET');
    expect(
      check(
        prv({ ...pr, category: 'parent-retirement', expiredOn: '2026-08-23' }),
        'NZ-P2-3',
      ).status,
    ).toBe('MET');
    expect(
      check(
        prv({ ...pr, category: 'parent-retirement', expiredOn: '2026-08-22' }),
        'NZ-P2-3',
      ).status,
    ).toBe('NOT_MET');
  });
  // 41 days immediately before each end of the two 365-day windows. Travel dates count.
  const limited: Partial<NzFullRequest> = {
    travelConditionsEnd: '2030-01-01',
    trips: [
      { departed: '2024-11-22', returned: '2025-10-13' },
      { departed: '2025-11-22', returned: '2026-10-13' },
    ],
  };
  it('distinguishes 41 days and IRD confirmation or a DTA determination from 184 days', () => {
    const pr: Prv = {
      otherCommitments: ['tax'],
      taxResidenceConfirmedForWholePeriod: true,
      treatyResidentElsewhere: false,
    };
    expect(check(prv(pr, limited), 'NZ-P2-2').status).toBe('MET');
    expect(
      check(prv({ ...pr, treatyResidentElsewhere: true }, limited), 'NZ-P2-2')
        .status,
    ).toBe('NOT_MET');
    expect(
      check(
        prv({ ...pr, taxResidenceConfirmedForWholePeriod: undefined }, limited),
        'NZ-P2-2',
      ).status,
    ).toBe('UNKNOWN');
    expect(
      check(prv({ ...pr, otherCommitments: [] }, limited), 'NZ-P2-2').status,
    ).toBe('NOT_MET');
  });
  it('allows investment, certified business or an established base to independently satisfy commitment', () => {
    const invest: Prv = {
      otherCommitments: ['investment'],
      qualifyingNzInvestmentNzd: 1_000_000,
      investmentMonthsAfterGrant: 24,
    };
    const business: Prv = {
      otherCommitments: ['business'],
      businessFoundedOrPurchased: false,
      businessSharePercent: 25,
      successfulBusinessMonthsImmediatelyBeforeApplication: 12,
      goingConcernAccountsCertified: true,
    };
    const home: Prv = {
      otherCommitments: ['base'],
      includedFamilyDaysInTwoYears: [184, 200],
      stillOwnAndOccupyFamilyHome: false,
      qualifyingEmploymentMonthsInTwoYears: 9,
    };
    for (const v of [invest, business, home])
      expect(prv(v, limited).status).toBe('MET');
    for (const v of [
      { ...invest, qualifyingNzInvestmentNzd: 999_999 },
      { ...invest, investmentMonthsAfterGrant: 23 },
      { ...business, businessSharePercent: 24.99 },
      { ...home, includedFamilyDaysInTwoYears: [183, 200] },
      { ...home, qualifyingEmploymentMonthsInTwoYears: 8 },
    ])
      expect(check(prv(v, limited), 'NZ-P2-2').status).toBe('NOT_MET');
  });
  describe('task 216: RV2.5 as effective 30/11/2026 (SRC-072, SRC-071 s72(1))', () => {
    const invest: Prv = {
      otherCommitments: ['investment'],
      qualifyingNzInvestmentNzd: 1_000_000,
      investmentMonthsAfterGrant: 24,
    };
    const business: Prv = {
      otherCommitments: ['business'],
      businessFoundedOrPurchased: true,
      successfulBusinessMonthsImmediatelyBeforeApplication: 12,
      goingConcernAccountsCertified: true,
    };
    const legacy: Prv = {
      otherCommitments: ['legacy-investment'],
      oldBusinessInvestorConditionsMet: true,
    };
    // Away for most of both 12-month portions before either date, so the
    // days routes fail and the claimed commitment decides NZ-P2-2.
    const at = (
      simulationDate: string,
      granted: string | null = base.residentVisa!.granted,
    ): Partial<NzFullRequest> => ({
      simulationDate,
      travelConditionsEnd: '2030-01-01',
      trips: [
        { departed: '2025-06-01', returned: '2026-01-01' },
        { departed: '2026-02-01', returned: '2027-05-01' },
      ],
      residentVisa: granted ? { granted, category: 'general' } : undefined,
    });
    const status = (pr: Prv, req: Partial<NzFullRequest>) =>
      check(prv(pr, req), 'NZ-P2-2').status;

    it('counts investment and business only for resident visas approved before 2026-11-30', () => {
      for (const pr of [invest, business]) {
        expect(status(pr, at('2027-05-29', '2026-11-29'))).toBe('MET');
        expect(status(pr, at('2027-05-29', '2026-11-30'))).toBe('NOT_MET');
      }
      // RV2.5.10(a)(i) has no approval date condition.
      expect(status(legacy, at('2027-05-29', '2026-11-30'))).toBe('MET');
    });

    it('suspends RV2.5.10 and RV2.5.15 for applications made from 2027-05-30', () => {
      for (const pr of [invest, business, legacy]) {
        expect(status(pr, at('2027-05-29'))).toBe('MET');
        const from = check(prv(pr, at('2027-05-30')), 'NZ-P2-2');
        expect(from.status).toBe('NOT_MET');
        expect(from.pendingDetails).toBeUndefined();
        // Three ways are left of the five, so the title gives no number.
        expect(from.title).toBe('对新西兰的承诺证明');
      }
    });

    it('leaves an old draft without a resident visa grant date UNKNOWN', () => {
      for (const pr of [invest, business])
        expect(status(pr, at('2027-05-29', null))).toBe('UNKNOWN');
      expect(status(legacy, at('2027-05-29', null))).toBe('MET');
    });

    it('states in the result assumptions how an application made before the suspension is read (PD-660)', () => {
      const note = (path: ReturnType<typeof prv>) =>
        path.assumptions.filter((text) => text.includes('PD-660'));
      for (const pr of [invest, business, legacy]) {
        const before = prv(pr, at('2027-05-29'));
        expect(before.status).toBe('MET');
        expect(note(before)).toEqual([
          '投资与经营方式按递交时适用的条文判断（SRC-071 s72(1)）：2027-05-30 前递交的申请按暂停前的条文核对。递交时适用的 RV2.5 本身已写明这两种方式自 2027-05-30 起暂停，原文没有直说此前递交、该日及以后才决定的申请能否仍用投资或经营方式（PD-660）。',
        ]);
        expect(
          note(prv(pr, { ...at('2027-05-29'), locale: 'en' }))[0],
        ).toContain(
          'does not say expressly whether an application made earlier but decided on or after that date can still rely on investment or a business (PD-660)',
        );
        // Also when the result is not met for another reason.
        expect(note(prv(pr, at('2027-05-29', '2026-11-30')))).toHaveLength(1);
        // From the suspension date the reading is not open.
        expect(note(prv(pr, at('2027-05-30')))).toEqual([]);
      }
      expect(note(prv({}, at('2027-05-29')))).toEqual([]);
      expect(
        note(
          prv(
            {
              otherCommitments: ['tax'],
              taxResidenceConfirmedForWholePeriod: true,
              treatyResidentElsewhere: false,
            },
            at('2027-05-29'),
          ),
        ),
      ).toEqual([]);
    });

    it('states in the result assumptions which grant date the approval limit uses (PD-661)', () => {
      const note = (path: ReturnType<typeof prv>) =>
        path.assumptions.filter((text) => text.includes('PD-661'));
      for (const pr of [invest, business]) {
        for (const granted of ['2026-11-29', '2026-11-30']) {
          const path = prv(pr, at('2027-05-29', granted));
          expect(check(path, 'NZ-P2-2').status).toBe(
            granted < '2026-11-30' ? 'MET' : 'NOT_MET',
          );
          expect(note(path)).toEqual([
            '新投资方式与经营的获批日界限按问卷「居民签证（Resident Visa）」一项填写的获批日期判断。持有过多张居民签证，或签证的批准（approved）与签发（granted）不在同一天时，原文没有说明以哪一天为准（PD-661）。',
          ]);
        }
        expect(
          note(prv(pr, { ...at('2027-05-29'), locale: 'en' }))[0],
        ).toContain(
          'uses the date granted entered under Resident visa in the questionnaire',
        );
        expect(note(prv(pr, at('2027-05-30')))).toEqual([]);
      }
      // The former Business Investor route has no approval date limit.
      expect(note(prv(legacy, at('2027-05-29')))).toEqual([]);
    });

    it('lists PD-660 and PD-661 on NZ-P2-2 and the pathway exactly when the assumptions state them', () => {
      const pds = (path: ReturnType<typeof prv>) => ({
        check: check(path, 'NZ-P2-2').pendingDetails ?? [],
        path: path.pendingDetails ?? [],
        notes: ['PD-660', 'PD-661'].filter((pd) =>
          path.assumptions.some((text) => text.includes(pd)),
        ),
      });
      const cases: [Prv, Partial<NzFullRequest>, string, string[]][] = [
        [invest, at('2027-05-29'), 'MET', ['PD-660', 'PD-661']],
        [
          business,
          at('2027-05-29', '2026-11-30'),
          'NOT_MET',
          ['PD-660', 'PD-661'],
        ],
        [legacy, at('2027-05-29'), 'MET', ['PD-660']],
        [invest, at('2027-05-30'), 'NOT_MET', []],
        [{}, at('2027-05-29'), 'NOT_MET', []],
      ];
      for (const [pr, req, status, expected] of cases) {
        const path = prv(pr, req);
        // The status follows the answers alone.
        expect(check(path, 'NZ-P2-2').status).toBe(status);
        const { check: onCheck, path: onPath, notes } = pds(path);
        expect(notes).toEqual(expected);
        expect(
          onCheck.filter((pd) => pd === 'PD-660' || pd === 'PD-661'),
        ).toEqual(expected);
        for (const pd of expected) expect(onPath).toContain(pd);
      }
      // A met check keeps its status with the pending details listed.
      const met = prv(invest, at('2027-05-29'));
      expect(check(met, 'NZ-P2-2')).toMatchObject({
        status: 'MET',
        pendingDetails: ['PD-660', 'PD-661'],
      });
    });

    it('states both dates in Chinese and English', () => {
      const zh = check(prv(invest, at('2027-05-29', '2026-11-30')), 'NZ-P2-2');
      // The approval date limits only the newer investment route and
      // business, not the former Business Investor category (RV2.5.10(a)(i)).
      expect(zh.explanation).toContain(
        '新投资方式（RV2.5.10(a)(ii)）和经营（RV2.5.15）只适用于 2026-11-30 前获批居民签证的人',
      );
      expect(zh.explanation).toContain(
        '2027-05-30 起递交的申请不能再用投资（含旧商业投资类别）或经营方式',
      );
      expect(zh.explanation).not.toContain('投资和经营只适用于');
      expect(zh.sources).toEqual(
        expect.arrayContaining([
          { srcId: 'SRC-072', locator: 'RV2.5.10(a)(ii); RV2.5.15(a)' },
          { srcId: 'SRC-072', locator: 'RV2.5 Note' },
          {
            srcId: 'SRC-071',
            locator: 's72(1); s4 residence class visa',
          },
        ]),
      );
      const en = check(
        prv(invest, { ...at('2027-05-29', '2026-11-30'), locale: 'en' }),
        'NZ-P2-2',
      );
      expect(en.explanation).toContain(
        'The newer investment route (RV2.5.10(a)(ii)) and business (RV2.5.15) count only if your resident visa was approved before 2026-11-30',
      );
      expect(en.explanation).toContain(
        'made on or after 2027-05-30 can no longer rely on investment (including the former Business Investor category)',
      );
      const pilot = (locale: 'zh-CN' | 'en') =>
        evaluateNewZealand({ ...base, locale } as NzRequest)
          .pathways.find((p) => p.id === 'NZ-PRV')!
          .notChecked.join(' ');
      expect(pilot('zh-CN')).toContain(
        '新投资方式 RV2.5.10(a)(ii) 和经营 RV2.5.15 只适用于 2026-11-30 前获批居民签证的人，2027-05-30 起递交的申请不能再用投资或经营',
      );
      expect(pilot('en')).toContain(
        'the newer investment route RV2.5.10(a)(ii) and business RV2.5.15 only for resident visas approved before 2026-11-30, and no investment or business for applications made on or after 2027-05-30',
      );
    });
  });
  it.each(Object.entries(nzPrvWindowEnds))(
    'checks the window of %s independently (SRC-676 RV2.5.5, RV2.5.15 and RV2.5.20)',
    (name, windowEnd) => {
      const method =
        name.startsWith('tax') || name.startsWith('treaty')
          ? 'tax'
          : name.startsWith('successful') || name.startsWith('going')
            ? 'business'
            : 'base';
      const proof: Prv = {
        otherCommitments: [method],
        taxResidenceConfirmedForWholePeriod: true,
        treatyResidentElsewhere: false,
        businessFoundedOrPurchased: true,
        successfulBusinessMonthsImmediatelyBeforeApplication: 12,
        goingConcernAccountsCertified: true,
        includedFamilyDaysInTwoYears: [184],
        stillOwnAndOccupyFamilyHome: false,
        qualifyingEmploymentMonthsInTwoYears: 9,
      };
      const status = (pr: Prv) => check(prv(pr, limited), 'NZ-P2-2').status;
      expect(status(proof)).toBe('MET');
      expect(status({ ...proof, [windowEnd]: '2026-11-22' })).toBe('UNKNOWN');
      expect(status({ ...proof, [windowEnd]: base.simulationDate })).toBe(
        'MET',
      );
    },
  );
  it('linked partners do not need their own 730 days, while uncertain independent evidence needs review', () => {
    const req = {
      nonPrincipal: true,
      residentVisa: { granted: '2026-11-22', category: 'general' as const },
    };
    expect(prv({ role: 'linked', principalHoldsPrv: true }, req).status).toBe(
      'MET',
    );
    expect(prv({ role: 'linked', principalHoldsPrv: false }, req).status).toBe(
      'NOT_MET',
    );
    expect(
      check(prv({ role: 'independent-review' }, req), 'NZ-P2-6').status,
    ).toBe('UNKNOWN');
    expect(check(prv({ role: 'independent' }, req), 'NZ-P2-1').status).toBe(
      'NOT_MET',
    );
  });
});

describe('citizenship by grant', () => {
  it('meets all ordinary conditions; outstanding s49 blocks despite sufficient presence', () => {
    expect(citizen({}).status).toBe('MET');
    const blocked = citizen({}, {}, { conditions: 'outstanding' });
    expect(check(blocked, 'NZ-P3-1-STATUS').status).toBe('NOT_MET');
    expect(check(blocked, 'NZ-P3-1-PRESENCE').status).toBe('MET');
    expect(blocked.earliestDate).toBeUndefined();
    expect(check(citizen({}), 'NZ-P3-7-FEE').explanation).toContain('641');
    expect(
      check(citizen({}, { simulationDate: '2025-11-23' }), 'NZ-P3-7-FEE')
        .status,
    ).toBe('UNKNOWN');
    expectOutcome(
      citizen({ identityDocumentsAndWitness: false }),
      'NZ-P3-7-IDENTITY',
      'NOT_MET',
    );
    expectOutcome(
      citizen({ identityDocumentsAndWitness: undefined }),
      'NZ-P3-7-IDENTITY',
      'UNKNOWN',
    );
    expect(check(citizen({ oath: 'unwilling' }), 'NZ-P3-7-OATH').status).toBe(
      'NOT_MET',
    );
  });
  it('distinguishes the child cohorts at approval and a parent becoming a citizen', () => {
    const req = {
      dateOfBirth: '2012-11-24',
      residentVisa: { granted: '2026-11-22', category: 'general' as const },
    };
    const child: Citizen = {
      ageAtDecision: 13,
      parentCitizenOrAboutToBe: true,
      english: 'insufficient',
      understandsResponsibilities: false,
      character: 'protection-order-in-force',
      oath: 'unwilling',
    };
    expect(citizen(child, req).status).toBe('MET');
    const adolescent = citizen({ ...child, ageAtDecision: 14 }, req);
    for (const id of ['NZ-P3-3', 'NZ-P3-4', 'NZ-P3-5', 'NZ-P3-7-OATH'])
      expect(check(adolescent, id).status).toBe('NOT_MET');
    expect(check(adolescent, 'NZ-P3-1-PRESENCE').status).toBe('MET');
    expect(
      check(citizen({ ...child, ageAtDecision: undefined }, req), 'NZ-P3-2')
        .status,
    ).toBe('UNKNOWN');
    expectOutcome(citizen({ fullCapacity: false }), 'NZ-P3-2', 'NOT_MET');
    expectOutcome(
      citizen({ fullCapacity: false, capacityException: 'referred' }),
      'NZ-P3-2',
      'UNKNOWN',
    );
    expectOutcome(
      citizen({ fullCapacity: false, capacityException: 'granted' }),
      'NZ-P3-2',
      'MET',
    );
  });
  it('enforces the exceptional day floor and reserves discretion for DIA', () => {
    const req = {
      residentVisa: { granted: '2026-01-01', category: 'general' as const },
    };
    const c: Citizen = {
      presenceException: 'exceptional',
      parentCitizenOrAboutToBe: false,
    };
    expect(
      check(
        citizen({ ...c, exceptionalResidentDaysInWindow: 449 }, req),
        'NZ-P3-1-PRESENCE',
      ).status,
    ).toBe('NOT_MET');
    expect(
      check(
        citizen({ ...c, exceptionalResidentDaysInWindow: 450 }, req),
        'NZ-P3-1-PRESENCE',
      ).status,
    ).toBe('UNKNOWN');
    expect(
      check(
        citizen(
          {
            ...c,
            exceptionalResidentDaysInWindow: 450,
            specialPresenceAcceptedByDia: true,
          },
          req,
        ),
        'NZ-P3-1-PRESENCE',
      ).status,
    ).toBe('MET');
  });
  it('separates criminal bars from post-window character review and foreign police evidence', () => {
    const status = (c: Citizen) => check(citizen(c), 'NZ-P3-3').status;
    expect(status({ longestPrisonYears: 5 })).toBe('NOT_MET');
    expect(status({ lastShortSentenceOrParoleOn: '2019-11-24' })).toBe(
      'NOT_MET',
    );
    expect(status({ lastShortSentenceOrParoleOn: '2019-11-23' })).toBe(
      'UNKNOWN',
    );
    expect(status({ lastNonCustodialConvictionOn: '2023-11-24' })).toBe(
      'NOT_MET',
    );
    expect(status({ lastNonCustodialConvictionOn: '2023-11-23' })).toBe(
      'UNKNOWN',
    );
    expect(status({ demeritPoints: 99 })).toBe('MET');
    expect(status({ demeritPoints: 100 })).toBe('UNKNOWN');
    const c = { foreignPoliceEvidence: undefined, overseasMonthsLong: 12 };
    expect(
      check(citizen({ ...c, overseasMonthsRecent: 4 }), 'NZ-P3-3-POLICE')
        .status,
    ).toBe('MET');
    expect(
      check(citizen({ ...c, overseasMonthsRecent: 5 }), 'NZ-P3-3-POLICE')
        .status,
    ).toBe('UNKNOWN');
  });
  it('holds the announced future test open; all other required checks still run', () => {
    const req = { simulationDate: '2027-12-01' };
    const pending = citizen({ ageAtDecision: 64 }, req);
    expect(check(pending, 'NZ-P3-4').pendingDetails).toEqual(['PD-224']);
    expect(pending.status).toBe('UNKNOWN');
    expect(citizen({ ageAtDecision: 65 }, req).status).toBe('UNKNOWN');
    expect(citizen({ ageAtDecision: 66 }, req).status).toBe('MET');
    expect(
      check(citizen({ english: 'waiver-requested' }), 'NZ-P3-5').status,
    ).toBe('UNKNOWN');
    expect(
      check(citizen({ residenceIntent: 'emigrate' }), 'NZ-P3-6').status,
    ).toBe('NOT_MET');
    const en = citizen({}, { locale: 'en' });
    expect(en.checks.map((c) => c.id)).toEqual(
      citizen({}).checks.map((c) => c.id),
    );
    expect(
      en.checks.every((c) => c.sources.every((s) => s.locator.length > 0)),
    ).toBe(true);
  });
  // SRC-231 p8: an Australian citizen, or an Australian permanent resident
  // issued a New Zealand resident visa, is entitled to be in New Zealand
  // indefinitely; s8(2)(b) then counts the days present in New Zealand. The
  // resident visa granted on each arrival (R5.30.1) expires on departure
  // (SRC-575), so presence runs from the first such visa, not from the
  // shared "resident visa granted" date, and no travel conditions lapse.
  const trips = [2021, 2022, 2023, 2024, 2025, 2026].map((year) => ({
    departed: `${year}-03-01`,
    returned: `${year}-03-31`,
  }));
  // The latest resident visa on arrival is from the last return.
  const aus = {
    firstArrival: '2019-01-01',
    residentVisa: { granted: '2026-03-31', category: 'general' as const },
    trips,
  };
  const australian = (
    c: Citizen,
    req: Partial<NzFullRequest> = {},
    currentlyInNz = true,
  ) =>
    pathway(
      'NZ-CITIZENSHIP',
      {
        citizenship: {
          ...citizenReady,
          australianBasis: 'australian-citizen',
          firstAustralianResidentVisaOn: '2019-01-01',
          ...c,
        },
        prv: prvReady,
        travel: { currentlyInNz },
      },
      { ...aus, ...req },
    );
  it('counts presence for Australian citizens from their first resident visa on arrival (s8(2)(b), SRC-231 p8)', () => {
    // Read as one resident visa from the latest grant, presence falls short.
    expect(check(citizen({}, aus), 'NZ-P3-1-PRESENCE').status).toBe('NOT_MET');
    expect(
      check(citizen({ australianBasis: 'none' }, aus), 'NZ-P3-1-PRESENCE')
        .status,
    ).toBe('NOT_MET');
    const path = australian({});
    expect(check(path, 'NZ-P3-1-STATUS').status).toBe('MET');
    expect(check(path, 'NZ-P3-1-PRESENCE').status).toBe('MET');
    expect(path.status).toBe('MET');
    // The first grant date is asked separately; without it presence is open.
    expect(
      check(
        australian({ firstAustralianResidentVisaOn: undefined }),
        'NZ-P3-1-PRESENCE',
      ).status,
    ).toBe('UNKNOWN');
    // 125 days away in the last year leaves 240 present, 126 leaves 239.
    const away = (returned: string) =>
      check(
        australian(
          {},
          {
            trips: [...trips.slice(0, 5), { departed: '2026-01-01', returned }],
          },
        ),
        'NZ-P3-1-PRESENCE',
      ).status;
    expect(away('2026-05-07')).toBe('MET');
    expect(away('2026-05-08')).toBe('NOT_MET');
    // Days before the first resident visa on arrival do not count.
    expect(
      check(
        australian({ firstAustralianResidentVisaOn: '2022-06-01' }),
        'NZ-P3-1-PRESENCE',
      ).status,
    ).toBe('NOT_MET');
    // Abroad with no return yet: the current absence cannot be counted.
    const abroad = pathway(
      'NZ-CITIZENSHIP',
      {
        citizenship: {
          ...citizenReady,
          australianBasis: 'australian-citizen',
          firstAustralianResidentVisaOn: '2019-01-01',
        },
        prv: prvReady,
        travel: { currentlyInNz: false },
      },
      aus,
    );
    expect(check(abroad, 'NZ-P3-1-PRESENCE').status).toBe('UNKNOWN');
  });
  it('checks an Australian permanent resident still holds a resident visa on the day (SRC-231 p8, SRC-575)', () => {
    // Left on 10 November, due back on 1 December, assessed on 23 November:
    // the resident visa granted on arrival expired on departure.
    const offshore = {
      trips: [...trips, { departed: '2026-11-10', returned: '2026-12-01' }],
    };
    const pr = (req: Partial<NzFullRequest>, c: Citizen = {}) =>
      australian(
        { australianBasis: 'australian-permanent-resident', ...c },
        req,
        req.trips === undefined,
      );
    const away = check(pr(offshore), 'NZ-P3-1-STATUS');
    expect(away.status).toBe('UNKNOWN');
    expect(away.pendingDetails).toContain('PD-470');
    expect(pr(offshore).status).toBe('UNKNOWN');
    // Varied travel conditions or another resident visa, as confirmed.
    expect(
      check(pr(offshore, { entitlementConfirmed: true }), 'NZ-P3-1-STATUS')
        .status,
    ).toBe('MET');
    expect(
      check(pr(offshore, { entitlementConfirmed: false }), 'NZ-P3-1-STATUS')
        .status,
    ).toBe('NOT_MET');
    // In New Zealand on the day, or holding a permanent resident visa.
    expect(check(pr({}), 'NZ-P3-1-STATUS').status).toBe('MET');
    expect(
      check(
        pr({ ...offshore, permanentResidentVisa: '2024-01-01' }),
        'NZ-P3-1-STATUS',
      ).status,
    ).toBe('MET');
    // An Australian citizen abroad on the day still meets s8(2)(a).
    expect(
      check(australian({}, offshore, false), 'NZ-P3-1-STATUS').status,
    ).toBe('MET');
  });
  // The entitlement on a given day (review149-2). A citizen meets s8(2)(a)
  // throughout (SRC-231 p8). A permanent resident needs the resident visa
  // granted on arrival: not yet before the first one, open while abroad on a
  // listed trip because it expired on departure (SRC-575, PD-470), met in
  // New Zealand. A permanent resident visa or a confirmed entitlement is
  // another basis on any day.
  describe.each([
    // identity, position, other basis, expected NZ-P3-1-STATUS
    ['australian-citizen', 'in-nz', 'none', 'MET'],
    ['australian-citizen', 'in-nz', 'prv', 'MET'],
    ['australian-citizen', 'in-nz', 'confirmed', 'MET'],
    ['australian-citizen', 'on-trip', 'none', 'MET'],
    ['australian-citizen', 'on-trip', 'prv', 'MET'],
    ['australian-citizen', 'on-trip', 'confirmed', 'MET'],
    ['australian-citizen', 'before-first', 'none', 'MET'],
    ['australian-citizen', 'before-first', 'prv', 'MET'],
    ['australian-citizen', 'before-first', 'confirmed', 'MET'],
    ['australian-permanent-resident', 'in-nz', 'none', 'MET'],
    ['australian-permanent-resident', 'in-nz', 'prv', 'MET'],
    ['australian-permanent-resident', 'in-nz', 'confirmed', 'MET'],
    ['australian-permanent-resident', 'on-trip', 'none', 'UNKNOWN'],
    ['australian-permanent-resident', 'on-trip', 'prv', 'MET'],
    ['australian-permanent-resident', 'on-trip', 'confirmed', 'MET'],
    ['australian-permanent-resident', 'before-first', 'none', 'NOT_MET'],
    ['australian-permanent-resident', 'before-first', 'prv', 'MET'],
    ['australian-permanent-resident', 'before-first', 'confirmed', 'MET'],
  ] as const)(
    'Australian entitlement on the day: %s, %s, other basis %s',
    (basis, position, other, expected) => {
      it(`is ${expected}`, () => {
        // Assessed on 2026-11-23. On a trip from 2026-11-10 to 2026-12-01, or
        // in New Zealand on another visa until a first resident visa on
        // arrival on 2026-12-01.
        const onTrip = position === 'on-trip';
        const path = australian(
          {
            australianBasis: basis,
            ...(position === 'before-first'
              ? { firstAustralianResidentVisaOn: '2026-12-01' }
              : {}),
            ...(other === 'confirmed' ? { entitlementConfirmed: true } : {}),
          },
          {
            ...(onTrip
              ? {
                  trips: [
                    ...trips,
                    { departed: '2026-11-10', returned: '2026-12-01' },
                  ],
                }
              : {}),
            ...(other === 'prv' ? { permanentResidentVisa: '2024-01-01' } : {}),
          },
          !onTrip,
        );
        const status = check(path, 'NZ-P3-1-STATUS');
        expect(status.status).toBe(expected);
        if (expected === 'UNKNOWN')
          expect(status.pendingDetails).toContain('PD-470');
      });
    },
  );
  it('projects a permanent resident past a listed trip abroad on the projected date (review149-2)', () => {
    // First resident visa on arrival 2022-10-01; presence is met from
    // 2027-05-29, but the applicant is abroad from 2027-05-20 to 2027-06-02.
    // The visa expired on departure, so the earliest date is the return.
    const req = {
      trips: [{ departed: '2027-05-20', returned: '2027-06-02' }],
    };
    const first = { firstAustralianResidentVisaOn: '2022-10-01' };
    const pr = australian(
      { ...first, australianBasis: 'australian-permanent-resident' },
      req,
    );
    expect(pr.status).toBe('FUTURE');
    expect(pr.earliestDate).toBe('2027-06-02');
    // A citizen is not affected (SRC-231 p8).
    const citizen = australian(first, req);
    expect(citizen.status).toBe('FUTURE');
    expect(citizen.earliestDate).toBe('2027-05-29');
    // Assessed on each of those days with the same answers.
    const on = (simulationDate: string) =>
      check(
        australian(
          { ...first, australianBasis: 'australian-permanent-resident' },
          { ...req, simulationDate },
        ),
        'NZ-P3-1-STATUS',
      ).status;
    expect(on('2027-05-20')).toBe('MET');
    expect(on('2027-05-29')).toBe('UNKNOWN');
    expect(on('2027-06-02')).toBe('MET');
  });
  it('projects the earliest Australian date on the same count as presence today', () => {
    // First resident visa on arrival 2022-10-01, assessed 2026-11-23: the
    // first of the five years needs 240 days from 2022-10-01, which it has
    // from 2023-05-29 + 4 years = 2027-05-29.
    const req = { trips: [], residentVisa: aus.residentVisa };
    const first = { firstAustralianResidentVisaOn: '2022-10-01' };
    const none = australian(first, req);
    expect(none.status).toBe('FUTURE');
    expect(none.earliestDate).toBe('2027-05-29');
    // A two-week trip in January 2025 falls in a later year with room to spare.
    const trip = australian(first, {
      trips: [{ departed: '2025-01-05', returned: '2025-01-19' }],
    });
    expect(trip.status).toBe('FUTURE');
    expect(trip.earliestDate).toBe('2027-05-29');
    // The citizenship test is pending from 2027-07-01 (SRC-232): a first
    // grant on 2023-01-01 projects to 2027-08-29, so the test is open.
    const later = australian(
      { firstAustralianResidentVisaOn: '2023-01-01' },
      { trips: [{ departed: '2025-01-05', returned: '2025-01-19' }] },
    );
    expect(check(later, 'NZ-P3-4').status).toBe('UNKNOWN');
  });
  it('keeps a protection order against the applicant in force as a bar and sends a discharged one to review (SRC-231 pp15–16)', () => {
    const status = (c: Citizen) => check(citizen(c), 'NZ-P3-3').status;
    expect(status({ character: 'protection-order-in-force' })).toBe('NOT_MET');
    expect(status({ character: 'protection-order-discharged' })).toBe(
      'UNKNOWN',
    );
    const order = check(
      citizen({ character: 'protection-order-in-force' }),
      'NZ-P3-3',
    );
    expect(order.explanation).toContain('针对申请人本人');
    const en = check(
      citizen({ character: 'protection-order-in-force' }, { locale: 'en' }),
      'NZ-P3-3',
    );
    expect(en.explanation).toContain('against the applicant');
  });
  it('reflects an order in force even while a s9A conviction exception is pending', () => {
    // Non-custodial conviction in 2025 (within the s9A bar), exception requested.
    const pending: Citizen = {
      lastNonCustodialConvictionOn: '2025-06-01',
      ministerialConvictionException: 'requested',
    };
    expect(check(citizen(pending), 'NZ-P3-3').status).toBe('UNKNOWN');
    const both = check(
      citizen({ ...pending, character: 'protection-order-in-force' }),
      'NZ-P3-3',
    );
    expect(both.status).toBe('NOT_MET');
    expect(both.explanation).toContain('s9A');
    expect(both.explanation).toContain('保护令仍有效');
  });
});

describe('travel without a chosen action', () => {
  // Granted onshore on 2026-09-01, overseas from 2026-11-01 with a planned
  // return on 2026-12-15. Under RV3.5(b) (SRC-230) the first day in New
  // Zealand as a resident is not 12 months before 2026-11-23, and RV3.1.1
  // declines an offshore variation that meets none of RV3.5–RV3.20.
  const req: Partial<NzFullRequest> = {
    firstArrival: '2025-01-01',
    residentVisa: { granted: '2026-09-01', category: 'general' },
    trips: [{ departed: '2026-11-01', returned: '2026-12-15' }],
  };
  const t: Travel = {
    grantLocation: 'onshore',
    currentlyInNz: false,
    passportCoversInitialConditions: true,
    variationBasis: 'ordinary',
  };
  it('asks which action applies instead of assessing the first entry', () => {
    const path = travel(t, req);
    expect(path.status).toBe('UNKNOWN');
    expect(path.earliestDate).toBeUndefined();
    expect(check(path, 'NZ-P1-ACTION').status).toBe('UNKNOWN');
  });
  it('assesses the ordinary variation once it is chosen', () => {
    const path = travel({ ...t, action: 'variation' }, req);
    expect(path.status).toBe('NOT_MET');
    expect(check(path, 'NZ-P1-2').status).toBe('NOT_MET');
  });
});

describe('task 161 Australian resident visas issued on arrival (RV2.5, RV3.20.1)', () => {
  const verified: Prv = {
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2024-11-23',
    australianPrvVerifiedOn: '2026-11-23',
    firstAustralianPrvVisaOn: '2020-01-01',
  };
  const trips = [{ departed: '2025-06-01', returned: '2025-07-01' }];

  it('separates a new grant from accumulated verified resident days (SRC-676 and SRC-679)', () => {
    const result = prv(
      { ...verified, australianPrvGrantedOn: '2025-07-01' },
      { trips },
    );
    expect(check(result, 'NZ-P2-1').status).toBe('NOT_MET');
    expect(check(result, 'NZ-P2-2').status).toBe('MET');
    expect(check(result, 'NZ-P2-2').explanation).toContain('365, 336');
    expect(result.earliestDate).toBeUndefined();
  });

  it('preserves continuity through travel when the original visa stayed valid (SRC-677)', () => {
    expectOutcome(prv(verified, { trips }), 'NZ-P2-1', 'MET');
    const dayBefore = prv(verified, { simulationDate: '2026-11-22', trips });
    expect(check(dayBefore, 'NZ-P2-1').status).toBe('NOT_MET');
    expect(
      check(prv(verified, { simulationDate: '2026-11-24', trips }), 'NZ-P2-1'),
    ).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-545'],
    });
  });

  it('checks the former holder grace from the verified lapse date (SRC-676 RV2.5(a)(ii))', () => {
    const expired: Prv = {
      ...verified,
      australianPrvGrantedOn: '2024-08-25',
      australianPrvLapsedOn: '2026-08-25',
    };
    expect(check(prv(expired), 'NZ-P2-1').status).toBe('MET');
    expect(
      check(
        prv(
          { ...expired, australianPrvVerifiedOn: '2026-11-24' },
          {
            simulationDate: '2026-11-24',
          },
        ),
        'NZ-P2-1',
      ).status,
    ).toBe('NOT_MET');
    expect(
      check(
        prv({ ...expired, australianPrvGrantedOn: '2024-08-27' }),
        'NZ-P2-1',
      ).status,
    ).toBe('NOT_MET');
  });

  it.each([
    [undefined, '2026-11-23', 'MET', '315, 365'],
    ['2026-11-23', '2026-11-23', 'MET', '315, 365'],
    [undefined, '2027-01-02', 'NOT_MET', '275, 365'],
  ] as const)(
    'counts the recorded departure with return %s on %s (SRC-676 RV2.5 and SRC-679 RV1.15.5)',
    (returned, simulationDate, holding, days) => {
      const result = prv(
        {
          ...verified,
          australianPrvGrantedOn: '2024-08-01',
          australianPrvLapsedOn: '2026-10-03',
          australianPrvVerifiedOn: simulationDate,
        },
        {
          simulationDate,
          trips: [{ departed: '2026-10-03', returned }],
        },
      );
      expect(check(result, 'NZ-P2-1').status).toBe(holding);
      expect(check(result, 'NZ-P2-2')).toMatchObject({
        status: 'MET',
        explanation: expect.stringContaining(days),
      });
    },
  );

  it.each([
    ['2026-11-23', undefined, 'MET', 'MET', '346, 365'],
    ['2026-11-23', '2026-12-01', 'MET', 'MET', '346, 365'],
    ['2026-11-23', '2026-11-18', 'UNKNOWN', 'UNKNOWN', undefined],
    ['2027-02-02', undefined, 'MET', 'MET', '275, 365'],
    ['2027-02-03', undefined, 'NOT_MET', 'MET', '274, 365'],
  ] as const)(
    'uses an actual lapse verified before %s with return %s (SRC-676 RV2.5(a)(ii); SRC-679 RV1.15.5)',
    (simulationDate, returned, holding, commitment, counts) => {
      const result = prv(
        {
          ...verified,
          australianPrvGrantedOn: '2024-08-01',
          australianPrvLapsedOn: '2026-11-04',
          australianPrvVerifiedOn: '2026-11-04',
        },
        { simulationDate, trips: [{ departed: '2026-11-03', returned }] },
      );
      expect(check(result, 'NZ-P2-1').status).toBe(holding);
      expect(check(result, 'NZ-P2-2').status).toBe(commitment);
      if (counts)
        expect(check(result, 'NZ-P2-2').explanation).toContain(counts);
    },
  );

  it.each([
    [[], 9, [], 'MET'],
    [[184, 184], 9, [], 'MET'],
    [[184, 183], 9, [], 'UNKNOWN'],
    [undefined, 9, [], 'UNKNOWN'],
    [[], 8, [], 'UNKNOWN'],
    [[], 9, [{ departed: '2025-11-23', returned: '2026-10-20' }], 'NOT_MET'],
  ] as const)(
    'checks the recent principal days and each family member independently for RV2.5.20(a) (%j, %s, %j)',
    (familyDays, employment, trips, status) => {
      const result = prv(
        {
          ...verified,
          australianPrvGrantedOn: '2025-07-01',
          firstAustralianPrvVisaOn: undefined,
          otherCommitments: ['base'],
          includedFamilyDaysInTwoYears: familyDays && [...familyDays],
          qualifyingEmploymentMonthsInTwoYears: employment,
          stillOwnAndOccupyFamilyHome: false,
        },
        { trips: [...trips] },
      );
      expect(check(result, 'NZ-P2-2').status).toBe(status);
      expect(check(result, 'NZ-P2-2').explanation).toContain('待确认');
    },
  );

  it('flags a possibly qualifying prior visa after a recent regrant (PD-547)', () => {
    const newlyGranted = { ...verified, australianPrvGrantedOn: '2026-09-01' };
    expect(check(prv(newlyGranted), 'NZ-P2-1')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-547'],
    });
    expect(
      check(
        prv({ ...newlyGranted, firstAustralianPrvVisaOn: '2026-09-01' }),
        'NZ-P2-1',
      ).status,
    ).toBe('NOT_MET');
  });

  it('task 170 leaves grace and presence unknown for conflicting returns in either order (PD-563)', () => {
    const former = {
      ...verified,
      australianPrvGrantedOn: '2024-08-01',
      australianPrvLapsedOn: '2026-11-04',
      australianPrvVerifiedOn: '2026-11-04',
    };
    const open = { departed: '2026-11-03' };
    const closed = { ...open, returned: '2026-11-18' };
    const ids = ['NZ-P2-1', 'NZ-P2-2'];
    const statuses = (result: ReturnType<typeof prv>) =>
      ids.map((id) => check(result, id).status);
    expect(statuses(prv(former, { trips: [open] }))).toEqual(['MET', 'MET']);
    expect(statuses(prv(former, { trips: [closed] }))).toEqual([
      'UNKNOWN',
      'UNKNOWN',
    ]);
    for (const trips of [
      [open, closed],
      [closed, open],
    ]) {
      const result = prv(former, { trips });
      expect(statuses(result)).toEqual(['UNKNOWN', 'UNKNOWN']);
      for (const id of ids) {
        expect(check(result, id).pendingDetails).toContain('PD-563');
        expect(check(result, id).explanation).toContain('2026-11-03');
      }
    }
    const independentlyVerified = prv(
      {
        ...former,
        australianPrvVerifiedOn: base.simulationDate,
        otherCommitments: ['investment'],
        qualifyingNzInvestmentNzd: 1_000_000,
        investmentMonthsAfterGrant: 24,
      },
      { trips: [open, closed] },
    );
    expect(statuses(independentlyVerified)).toEqual(['MET', 'MET']);
  });

  it('task 179 uses a confirmed second departure for visa grace and resident presence', () => {
    const former = {
      ...verified,
      australianPrvGrantedOn: '2024-08-01',
      australianPrvLapsedOn: '2026-11-04',
      australianPrvVerifiedOn: '2026-11-04',
    };
    const departed = '2026-11-03';
    const open = { departed };
    const closed = { departed, returned: departed };
    const later = { ...open, laterSameDayDeparture: true };
    const reference = prv(former, { trips: [open] });
    for (const id of ['NZ-P2-1', 'NZ-P2-2']) {
      expect(check(reference, id).status).toBe('MET');
      for (const trips of [
        [open, closed],
        [{ ...open, laterSameDayDeparture: false }, closed],
        [later, { ...closed, returned: '2026-11-18' }],
      ]) {
        const unresolved = check(prv(former, { trips }), id);
        expect(unresolved.status).toBe('UNKNOWN');
        expect(unresolved.pendingDetails).toContain('PD-563');
      }
    }
    for (const trips of [
      [later, closed],
      [closed, later],
    ])
      expect(prv(former, { trips })).toEqual(reference);
  });

  it('task 185 uses a same-day departure confirmation only on the recorded day', () => {
    const former = {
      ...verified,
      australianPrvGrantedOn: '2024-08-01',
      australianPrvLapsedOn: '2026-11-04',
      australianPrvVerifiedOn: '2026-11-04',
    };
    const original = '2026-11-03';
    const edited = '2026-11-02';
    const run = (
      departed: string,
      laterSameDayDeparture?: NzTrip['laterSameDayDeparture'],
    ) =>
      prv(former, {
        trips: [
          { departed, returned: departed },
          { departed, laterSameDayDeparture },
        ],
      });
    const confirmed = { [original]: true };
    const legacy = run(original, true);
    expect(run(original, confirmed)).toEqual(legacy);
    const unresolved = run(edited, confirmed);
    expect(unresolved).toEqual(run(edited));
    for (const id of ['NZ-P2-1', 'NZ-P2-2']) {
      expect(check(legacy, id).status).toBe('MET');
      expect(check(unresolved, id)).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: expect.arrayContaining(['PD-563']),
      });
    }
    expect(run(original, { ...confirmed, [edited]: false })).toEqual(legacy);
  });

  it('requires evidence of the visa and the resident days, not merely a travel record (PD-545 and PD-546)', () => {
    const noVerification = prv(
      { ...verified, australianPrvVerifiedOn: undefined },
      { trips },
    );
    expect(check(noVerification, 'NZ-P2-1').pendingDetails).toEqual(['PD-545']);
    expect(check(noVerification, 'NZ-P2-2').pendingDetails).toEqual(['PD-546']);
    const earlierUnverified = prv(
      {
        ...verified,
        australianPrvGrantedOn: '2025-07-01',
        firstAustralianPrvVisaOn: undefined,
      },
      { trips },
    );
    expect(check(earlierUnverified, 'NZ-P2-1').status).toBe('NOT_MET');
    expect(check(earlierUnverified, 'NZ-P2-2').status).toBe('UNKNOWN');
    const missingReturn = prv({
      ...verified,
      australianPrvGrantedOn: '2025-07-01',
    });
    expect(check(missingReturn, 'NZ-P2-2').status).toBe('UNKNOWN');
    const tripsUnverified = prv(verified, { trips: undefined });
    expect(check(tripsUnverified, 'NZ-P2-1').status).toBe('MET');
    expect(check(tripsUnverified, 'NZ-P2-2').status).toBe('UNKNOWN');
  });

  it('distinguishes an unconfirmed basis from a confirmed other visa and isolates other pathways', () => {
    const resident = {
      travel: { variationBasis: 'australian', currentlyInNz: true },
    } as const;
    const request = { ...base, travelConditionsEnd: '2027-07-01' };
    const run = (evidence: Prv) =>
      evaluateNewZealandFull({
        ...request,
        resident: { ...resident, prv: { ...prvReady, ...evidence } },
      }).columns[0].pathways;
    const other = run({ australianPrvBasis: 'other' });
    const missing = run({ australianPrvBasis: undefined });
    const explicit = run({ ...verified, australianPrvGrantedOn: '2025-07-01' });
    expect(check(other[1], 'NZ-P2-1').status).toBe('MET');
    expect(check(missing[1], 'NZ-P2-1').status).toBe('UNKNOWN');
    expect(check(explicit[1], 'NZ-P2-1').status).toBe('NOT_MET');
    expect(missing.filter(({ id }) => id !== 'NZ-PRV')).toEqual(
      other.filter(({ id }) => id !== 'NZ-PRV'),
    );
    expect(explicit.filter(({ id }) => id !== 'NZ-PRV')).toEqual(
      other.filter(({ id }) => id !== 'NZ-PRV'),
    );
  });

  it.each([
    ['offshore grant', { grantLocation: 'offshore' }, '2020-01-02', [], 'MET'],
    [
      'first entry after grant',
      { firstResidentEntry: '2020-01-02' },
      undefined,
      [],
      'MET',
    ],
    ['first arrival on grant day', {}, '2020-01-01', [], 'UNKNOWN'],
    [
      'return on grant day',
      { grantLocation: 'onshore' },
      '2019-01-01',
      [{ departed: '2019-12-01', returned: '2020-01-01' }],
      'UNKNOWN',
    ],
    [
      'onshore grant after temporary entry without a recorded return',
      { grantLocation: 'onshore' },
      '2019-01-01',
      [],
      'UNKNOWN',
    ],
    ['unanswered grant', {}, undefined, undefined, 'UNKNOWN'],
  ] as const)(
    'uses dates and grant evidence for a missing basis (%s)',
    (_name, travel, firstArrival, trips, status) => {
      const result = pathway(
        'NZ-PRV',
        {
          prv: { ...prvReady, australianPrvBasis: undefined },
          travel,
          citizenship: { australianBasis: 'none' },
        },
        {
          firstArrival: firstArrival ?? '2019-01-01',
          trips: trips && [...trips],
        },
      );
      expect(check(result, 'NZ-P2-1').status).toBe(status);
    },
  );
});

// Task 214: a pathway that other requirements keep from a date also shows
// the date its time requirements alone are met, from the projections the
// engine already makes (RV2.5, RV2.5.1; Citizenship Act s8(2)(b)).
describe('the date the time requirements alone are met', () => {
  // Resident since 2025-11-01: 730 days on the visa from 2027-11-01, and
  // 240 days in the earliest of the five years from 2030-06-29.
  const recent: Partial<NzFullRequest> = {
    firstArrival: '2025-11-01',
    residentVisa: { granted: '2025-11-01', category: 'general' },
  };
  const time = (path: ReturnType<typeof pathway>) => [
    path.status,
    path.earliestDate,
    path.timeStatus,
    path.timeEarliestDate,
  ];

  it('is given while other requirements are unmet or open', () => {
    expect(time(prv({ conditions: 'outstanding' }, recent))).toEqual([
      'NOT_MET',
      undefined,
      'FUTURE',
      '2027-11-01',
    ]);
    expect(time(prv({ otherCommitments: undefined }, recent))).toEqual([
      'NOT_MET',
      undefined,
      'FUTURE',
      '2027-11-01',
    ]);
    // The test date for a projected filing is not yet announced (PD-224).
    expect(time(citizen({}, recent))).toEqual([
      'NOT_MET',
      undefined,
      'FUTURE',
      '2030-06-29',
    ]);
    // A Parent visa's conditions keep the pilot's own date hidden.
    expect(
      time(
        prv(
          { conditions: undefined },
          {
            ...recent,
            residentVisa: { granted: '2025-11-01', category: 'parent' },
          },
        ),
      ),
    ).toEqual(['NOT_MET', undefined, 'FUTURE', '2027-11-01']);
    // From the first resident visa on arrival for an Australian basis.
    expect(
      time(
        citizen(
          {
            australianBasis: 'australian-citizen',
            firstAustralianResidentVisaOn: '2025-11-01',
          },
          recent,
        ),
      ),
    ).toEqual(['NOT_MET', undefined, 'FUTURE', '2030-06-29']);
  });

  it('is not repeated when it is the projected filing date, nor given once met', () => {
    expect(time(prv({}, recent))).toEqual([
      'FUTURE',
      '2027-11-01',
      undefined,
      undefined,
    ]);
    // Resident since 2020: the days are met, other answers are open.
    expect(time(prv({ deportationLiability: undefined }))).toEqual([
      'UNKNOWN',
      undefined,
      undefined,
      undefined,
    ]);
    expect(time(citizen({ english: undefined }))).toEqual([
      'UNKNOWN',
      undefined,
      undefined,
      undefined,
    ]);
    // A presence exception already met.
    expect(
      citizen(
        {
          presenceException: 'realm',
          specialPresenceAcceptedByDia: true,
          english: 'insufficient',
        },
        recent,
      ).timeEarliestDate,
    ).toBeUndefined();
  });

  it('follows only the days on the visa once commitment is shown another way', () => {
    // A long trip this year pushes the standard route back, but investment
    // already shows commitment (RV2.5.10), so only RV2.5(a)(i), (b) remain.
    // Granted early enough that the visa days are met before investment is
    // suspended for new applications (RV2.5 Note, 2027-05-30).
    const away: Partial<NzFullRequest> = {
      firstArrival: '2025-05-01',
      residentVisa: { granted: '2025-05-01', category: 'general' },
      trips: [{ departed: '2026-03-01', returned: '2026-10-31' }],
    };
    const invest: Prv = {
      otherCommitments: ['investment'],
      qualifyingNzInvestmentNzd: 1_000_000,
      investmentMonthsAfterGrant: 24,
    };
    const path = prv({ ...invest, conditions: 'outstanding' }, away);
    expect(check(path, 'NZ-P2-2').status).toBe('MET');
    expect(time(path)).toEqual(['NOT_MET', undefined, 'FUTURE', '2027-05-01']);
    const on = (simulationDate: string) =>
      check(prv(invest, { ...away, simulationDate }), 'NZ-P2-1').status;
    expect([on('2027-04-30'), on('2027-05-01')]).toEqual(['NOT_MET', 'MET']);
    // Without another way, the standard route keeps its later date.
    const standard = prv({ conditions: 'outstanding' }, away);
    expect(check(standard, 'NZ-P2-2').status).not.toBe('MET');
    expect(standard.timeEarliestDate! > '2027-05-01').toBe(true);
    expect(
      prv({}, { ...away, simulationDate: standard.timeEarliestDate }).status,
    ).toBe('MET');
    // Visa days met only after the suspension: investment cannot be used for
    // an application made then, so the standard route's date applies.
    const late: Partial<NzFullRequest> = {
      ...recent,
      trips: [{ departed: '2026-01-10', returned: '2026-09-01' }],
    };
    const suspended = prv({ ...invest, conditions: 'outstanding' }, late);
    expect(check(suspended, 'NZ-P2-2').status).toBe('MET');
    expect(suspended.timeEarliestDate).toBe(
      prv({ conditions: 'outstanding' }, late).timeEarliestDate,
    );
    expect(suspended.timeEarliestDate! > '2027-11-01').toBe(true);
  });

  it('waits for a Religious Worker’s 5 years with commitment shown by investment', () => {
    // SRC-073: a permanent resident visa 5 years after the first resident day.
    // Resident since 2022-03-01, so the 5 years end on 2027-03-01, before
    // investment is suspended (RV2.5 Note, 2027-05-30), and the date follows
    // the days on the visa alone.
    const invest: Prv = {
      otherCommitments: ['investment'],
      qualifyingNzInvestmentNzd: 1_000_000,
      investmentMonthsAfterGrant: 24,
    };
    const religious: Partial<NzFullRequest> = {
      simulationDate: '2023-06-01',
      firstArrival: '2022-03-01',
      residentVisa: { granted: '2022-03-01', category: 'religious-worker' },
    };
    const path = prv({ ...invest, conditions: 'confirmed' }, religious);
    expect(check(path, 'NZ-P2-1').status).toBe('NOT_MET');
    expect(check(path, 'NZ-P2-2').status).toBe('MET');
    expect(time(path)).toEqual(['NOT_MET', undefined, 'FUTURE', '2027-03-01']);
    const on = (simulationDate: string) =>
      prv(
        { ...invest, conditions: 'confirmed' },
        { ...religious, simulationDate },
      ).status;
    expect([on('2027-02-28'), on('2027-03-01')]).toEqual(['NOT_MET', 'MET']);
  });

  // review214-3: resident since 2023-06-01 on a Religious Worker visa, so the
  // days on the visa and in each part are met today and the 5 years on
  // 2028-06-01 (SRC-073).
  const religiousSince2023: Partial<NzFullRequest> = {
    firstArrival: '2023-06-01',
    residentVisa: { granted: '2023-06-01', category: 'religious-worker' },
  };

  it('waits for a Religious Worker’s 5 years when the days and commitment are met today', () => {
    const path = prv({ conditions: 'confirmed' }, religiousSince2023);
    expect(['NZ-P2-1', 'NZ-P2-2'].map((id) => check(path, id).status)).toEqual([
      'MET',
      'MET',
    ]);
    expect(time(path)).toEqual(['NOT_MET', undefined, 'FUTURE', '2028-06-01']);
    const on = (simulationDate: string) =>
      prv(
        { conditions: 'confirmed' },
        { ...religiousSince2023, simulationDate },
      ).status;
    expect([on('2028-05-31'), on('2028-06-01')]).toEqual(['NOT_MET', 'MET']);
  });

  // Resident since 2025-06-01, 730 days on the visa from 2027-06-01, with a
  // trip entered from tomorrow.
  const mid: Partial<NzFullRequest> = {
    simulationDate: '2026-12-09',
    firstArrival: '2025-06-01',
    residentVisa: { granted: '2025-06-01', category: 'general' },
  };
  const metOn = (
    pr: Prv,
    req: Partial<NzFullRequest>,
    simulationDate: string,
  ) =>
    ['NZ-P2-1', 'NZ-P2-2'].map(
      (id) => check(prv(pr, { ...req, simulationDate }), id).status,
    );

  it('keeps the standard date when the days in each part are met today', () => {
    // The days in each part are counted back from the application date, so
    // the trip from tomorrow moves them (RV2.5.1).
    const req = {
      ...mid,
      trips: [
        { departed: '2026-06-01', returned: '2026-07-31' },
        { departed: '2026-12-10', returned: '2027-05-20' },
      ],
    };
    const path = prv({ conditions: 'outstanding' }, req);
    expect(check(path, 'NZ-P2-1').status).toBe('NOT_MET');
    expect(check(path, 'NZ-P2-2').status).toBe('MET');
    expect(metOn({}, req, '2027-06-01')[1]).not.toBe('MET');
    const date = path.timeEarliestDate!;
    expect(date > '2027-06-01').toBe(true);
    expect(prv({}, { ...req, simulationDate: date }).earliestDate).toBe(date);
    expect(metOn({}, req, date)).toEqual(['MET', 'MET']);
  });

  it('counts the parts at the tax route’s days when tax residence shows commitment', () => {
    const tax: Prv = {
      otherCommitments: ['tax'],
      taxResidenceConfirmedForWholePeriod: true,
      treatyResidentElsewhere: false,
    };
    const req = {
      ...mid,
      trips: [
        { departed: '2025-08-01', returned: '2026-04-01' },
        { departed: '2026-06-01', returned: '2026-12-01' },
        { departed: '2026-12-10', returned: '2027-05-20' },
      ],
    };
    const path = prv({ ...tax, conditions: 'outstanding' }, req);
    expect(check(path, 'NZ-P2-1').status).toBe('NOT_MET');
    expect(check(path, 'NZ-P2-2').status).toBe('MET');
    // Under the tax route's days only after the trip.
    expect(metOn(tax, req, '2027-06-01')).toEqual(['MET', 'NOT_MET']);
    const date = path.timeEarliestDate!;
    expect(date > '2027-06-01').toBe(true);
    expect(metOn(tax, req, addDays(date, -1))).toEqual(['MET', 'NOT_MET']);
    expect(metOn(tax, req, date)).toEqual(['MET', 'MET']);
    // The ordinary days come later still.
    expect(
      prv({ conditions: 'outstanding' }, req).timeEarliestDate! > date,
    ).toBe(true);
  });

  it('is not given without the standard projection', () => {
    for (const evidence of [
      { category: 'migrant-investor' },
      { role: 'linked' },
      // An unconfirmed basis may be a resident visa on arrival.
      { australianPrvBasis: undefined },
      { expiredOn: '2026-10-01', formerResidentIssue: 'none' },
    ] as const)
      expect(prv(evidence, recent).timeEarliestDate).toBeUndefined();
    // A trip over the end of the travel conditions ends the visa first
    // (PD-088).
    const lapse: Partial<NzFullRequest> = {
      ...recent,
      travelConditionsEnd: '2027-01-01',
      trips: [{ departed: '2026-12-20', returned: '2027-02-01' }],
    };
    expect(prv({}, lapse).timeEarliestDate).toBeUndefined();
    expect(citizen({}, lapse).timeEarliestDate).toBeUndefined();
  });

  it('gives a joint application the principal’s own date', () => {
    const joint = prv(
      { conditions: 'outstanding' },
      {
        ...recent,
        common: { ...base.common, dependants: [{ relation: 'partner' }] },
      },
    );
    expect(time(joint)).toEqual(['NOT_MET', undefined, 'FUTURE', '2027-11-01']);
  });

  describe('a joint application', () => {
    const application = {
      firstArrival: '2026-03-01',
      residentVisa: { granted: '2026-03-01', category: 'general' as const },
      trips: [],
      prv: memberPrv,
      travel: { currentlyInNz: true, restrictedEntry: false },
    };
    type Included = NonNullable<
      NonNullable<NzFullRequest['common']>['dependants']
    >[number];
    const partner: Included = {
      relation: 'partner',
      residenceFiling: base.common?.residenceFiling,
      partnershipRequirementsMet: true,
      identityDocuments: true,
      character: 'clear',
      dateOfBirth: '1992-05-01',
      prvApplication: application,
    };
    const joint = (member: Included) =>
      prv(
        { conditions: 'outstanding' },
        { ...recent, common: { ...base.common, dependants: [member] } },
      );

    it('takes the latest date of everyone assessed in their own right', () => {
      const alone = prv(prvReady, {
        ...application,
        dateOfBirth: partner.dateOfBirth,
      });
      expect(alone.status).toBe('FUTURE');
      expect(alone.earliestDate! > '2027-11-01').toBe(true);
      expect(time(joint(partner))).toEqual([
        'NOT_MET',
        undefined,
        'FUTURE',
        alone.earliestDate,
      ]);
    });

    it('takes a member’s own date while their other requirements are open', () => {
      const alone = prv(prvReady, {
        ...application,
        dateOfBirth: partner.dateOfBirth,
      }).earliestDate;
      for (const own of [
        { conditions: 'outstanding' },
        { deportationLiability: undefined },
      ] as const) {
        const path = joint({
          ...partner,
          prvApplication: { ...application, prv: { ...memberPrv, ...own } },
        });
        expect(check(path, 'NZ-P2-PARTNER').status).not.toBe('MET');
        expect(path.timeEarliestDate).toBe(alone);
      }
    });

    it('is not given when a member’s own date is unknown', () => {
      const unclear = joint({
        ...partner,
        prvApplication: {
          ...application,
          prv: { ...memberPrv, category: 'migrant-investor' },
        },
      });
      expect(check(unclear, 'NZ-P2-PARTNER').status).not.toBe('MET');
      expect(unclear.timeEarliestDate).toBeUndefined();
    });

    it('keeps the principal’s date for a linked member with answers open', () => {
      // Linked members follow their original principal and are not assessed
      // on their own days (RV1.20).
      const other = joint({
        ...partner,
        prvApplication: {
          ...application,
          linkedToJointPrincipal: false,
          prv: { ...memberPrv, role: 'linked' },
        },
      });
      expect(check(other, 'NZ-P2-PARTNER').status).toBe('UNKNOWN');
      expect(other.timeEarliestDate).toBe('2027-11-01');
      const pending = joint({
        ...partner,
        prvApplication: {
          ...application,
          linkedToJointPrincipal: true,
          prv: {
            ...memberPrv,
            role: 'linked',
            deportationLiability: undefined,
          },
        },
      });
      expect(check(pending, 'NZ-P2-PARTNER').status).toBe('UNKNOWN');
      expect(pending.timeEarliestDate).toBe('2027-11-01');
    });

    it('keeps the principal’s date for a member linked to the principal', () => {
      const linked = joint({
        ...partner,
        prvApplication: {
          ...application,
          linkedToJointPrincipal: true,
          prv: { ...memberPrv, role: 'linked' },
        },
      });
      expect(check(linked, 'NZ-P2-PARTNER').status).toBe('MET');
      expect(linked.timeEarliestDate).toBe('2027-11-01');
    });

    // review214-3: the latest date is checked again for everyone assessed in
    // their own right.
    const grantedOn = (granted: string) => ({
      ...application,
      firstArrival: granted,
      residentVisa: { granted, category: 'general' as const },
    });

    // agy214-1: a member's own date does not look for an Australian basis,
    // which only the principal is asked about (as in their assessment).
    it('takes a member’s own date of today while their other requirements are open', () => {
      for (const own of [
        { conditions: 'outstanding' },
        { deportationLiability: undefined },
      ] as const) {
        const path = joint({
          ...partner,
          prvApplication: {
            ...grantedOn('2020-01-01'),
            prv: { ...memberPrv, ...own },
          },
        });
        expect(check(path, 'NZ-P2-PARTNER').status).not.toBe('MET');
        expect(path.timeEarliestDate).toBe('2027-11-01');
      }
    });

    // agy214-1: a principal who can apply today joins on that day whatever
    // their route, so an investor (RV2.10) waits for the partner's date.
    it('takes a member’s later date when the principal can apply today', () => {
      const own = prv(prvReady, {
        ...application,
        dateOfBirth: partner.dateOfBirth,
      }).earliestDate!;
      const investor = (member?: Included) =>
        prv(
          { category: 'migrant-investor' },
          {
            common: {
              ...base.common,
              dependants: member ? [member] : [],
            },
          },
        );
      expect(investor().status).toBe('MET');
      const path = investor({
        ...partner,
        prvApplication: {
          ...application,
          prv: { ...memberPrv, conditions: 'outstanding' },
        },
      });
      expect(check(path, 'NZ-P2-PARTNER').status).toBe('NOT_MET');
      expect(time(path)).toEqual(['NOT_MET', undefined, 'FUTURE', own]);
    });

    it('is not given when an own date rests on investment and the joint date falls after its suspension', () => {
      // The principal's own date rests on investment (RV2.5.10) before it is
      // suspended (RV2.5 Note, 2027-05-30); by the partner's date the
      // principal's days in each part are short (RV2.5.1).
      const invest: Prv = {
        otherCommitments: ['investment'],
        qualifyingNzInvestmentNzd: 1_000_000,
        investmentMonthsAfterGrant: 24,
      };
      const principal: Partial<NzFullRequest> = {
        firstArrival: '2025-01-01',
        residentVisa: { granted: '2025-01-01', category: 'general' },
        trips: [{ departed: '2025-03-01', returned: '2026-02-15' }],
      };
      const own = grantedOn('2025-07-01');
      expect(
        prv({ ...invest, conditions: 'outstanding' }, principal)
          .timeEarliestDate,
      ).toBe('2027-01-01');
      expect(
        prv(prvReady, { ...own, dateOfBirth: partner.dateOfBirth })
          .earliestDate,
      ).toBe('2027-07-01');
      expect(
        check(
          prv(invest, { ...principal, simulationDate: '2027-07-01' }),
          'NZ-P2-2',
        ).status,
      ).toBe('NOT_MET');
      const path = prv(
        { ...invest, conditions: 'outstanding' },
        {
          ...principal,
          common: {
            ...base.common,
            dependants: [{ ...partner, prvApplication: own }],
          },
        },
      );
      expect(check(path, 'NZ-P2-2').status).toBe('MET');
      expect(time(path)).toEqual(['NOT_MET', undefined, undefined, undefined]);
    });

    it('is not given when the days in each part are short on the joint date', () => {
      // The days in each part are counted back from the application date
      // (RV2.5.1): met on the principal's own date, not on the partner's.
      const req = {
        ...mid,
        trips: [
          { departed: '2026-06-01', returned: '2026-07-31' },
          { departed: '2026-12-10', returned: '2027-05-20' },
        ],
      };
      const own = grantedOn('2026-05-25');
      const alone = prv({ conditions: 'outstanding' }, req).timeEarliestDate!;
      const later = prv(prvReady, {
        ...own,
        dateOfBirth: partner.dateOfBirth,
      }).earliestDate!;
      expect(later > alone).toBe(true);
      expect(metOn({}, req, alone)).toEqual(['MET', 'MET']);
      expect(metOn({}, req, later)).toEqual(['MET', 'NOT_MET']);
      const path = prv(
        { conditions: 'outstanding' },
        {
          ...req,
          common: {
            ...base.common,
            dependants: [{ ...partner, prvApplication: own }],
          },
        },
      );
      expect(time(path)).toEqual(['NOT_MET', undefined, undefined, undefined]);
    });

    it('takes a Religious Worker principal’s 5 years, not their days met today', () => {
      const own = prv(prvReady, {
        ...application,
        dateOfBirth: partner.dateOfBirth,
      }).earliestDate!;
      expect(own < '2028-06-01').toBe(true);
      const path = prv(
        { conditions: 'confirmed' },
        {
          ...religiousSince2023,
          common: { ...base.common, dependants: [partner] },
        },
      );
      expect(time(path)).toEqual([
        'NOT_MET',
        undefined,
        'FUTURE',
        '2028-06-01',
      ]);
    });

    // agy214-1: the location answers speak for the assessment day. On the
    // joint date the listed trips say where each person is, so a short trip
    // under way today is not read as an absence when their travel
    // conditions end (RV1.5).
    it('rechecks someone on a listed trip today as in New Zealand on the joint date', () => {
      const trips = [{ departed: '2026-11-01', returned: '2026-12-01' }];
      const own = prv(prvReady, {
        ...application,
        dateOfBirth: partner.dateOfBirth,
      }).earliestDate!;
      // The principal is away today; the joint date is the partner's, after
      // the principal's travel conditions end on 2027-10-31.
      expect(own > '2027-10-31').toBe(true);
      const principalAway = pathway(
        'NZ-PRV',
        {
          prv: { ...prvReady, conditions: 'outstanding' },
          travel: { currentlyInNz: false },
        },
        { ...recent, trips, common: { ...base.common, dependants: [partner] } },
      );
      expect(time(principalAway)).toEqual([
        'NOT_MET',
        undefined,
        'FUTURE',
        own,
      ]);
      // The partner is away today; the joint date 2027-11-01 falls after the
      // partner's travel conditions end on 2027-10-31.
      const partnerAway = joint({
        ...partner,
        prvApplication: {
          ...grantedOn('2025-11-01'),
          trips,
          travel: { currentlyInNz: false, restrictedEntry: false },
        },
      });
      expect(time(partnerAway)).toEqual([
        'NOT_MET',
        undefined,
        'FUTURE',
        '2027-11-01',
      ]);
    });
  });
});

describe('task 216 (review216-2): joint applications with a partner or child whose principal claims investment or business', () => {
  type Included = NonNullable<
    NonNullable<NzFullRequest['common']>['dependants']
  >[number];
  const application = (granted: string) => ({
    firstArrival: granted,
    residentVisa: { granted, category: 'general' as const },
    trips: [],
    prv: memberPrv,
    travel: { currentlyInNz: true, restrictedEntry: false },
  });
  const partner = (granted: string): Included => ({
    relation: 'partner',
    residenceFiling: base.common?.residenceFiling,
    partnershipRequirementsMet: true,
    identityDocuments: true,
    character: 'clear',
    dateOfBirth: '1992-05-01',
    prvApplication: application(granted),
  });
  const child: Included = {
    relation: 'child',
    residenceFiling: base.common?.residenceFiling,
    dateOfBirth: '2017-02-01',
    identityDocuments: true,
    character: 'clear',
    single: true,
    relocationAuthority: 'right-evidenced',
    prvApplication: undefined,
  };
  const invest: Prv = {
    otherCommitments: ['investment'],
    qualifyingNzInvestmentNzd: 1_000_000,
    investmentMonthsAfterGrant: 24,
  };
  const business: Prv = {
    otherCommitments: ['business'],
    businessFoundedOrPurchased: true,
    successfulBusinessMonthsImmediatelyBeforeApplication: 12,
    goingConcernAccountsCertified: true,
  };
  const legacy: Prv = {
    otherCommitments: ['legacy-investment'],
    oldBusinessInvestorConditionsMet: true,
  };
  // Away for most of each 12-month portion up to 2027-11-01, so the
  // principal shows commitment only through the claimed route.
  const away = [
    { departed: '2024-12-01', returned: '2025-10-01' },
    { departed: '2025-12-01', returned: '2026-10-01' },
  ];
  const joint = (
    pr: Prv,
    members: Included[],
    trips: NzTrip[] = away,
    locale: 'zh-CN' | 'en' = 'zh-CN',
  ) =>
    prv(pr, {
      firstArrival: '2018-01-01',
      residentVisa: { granted: '2018-01-01', category: 'general' },
      travelConditionsEnd: '2030-01-01',
      trips,
      locale,
      common: { ...base.common, dependants: members },
    });
  const readings = (path: ReturnType<typeof prv>) => ({
    notes: path.assumptions.filter((text) => /PD-66[01]/.test(text)),
    pds: (path.pendingDetails ?? []).filter((pd) => /^PD-66[01]$/.test(pd)),
    onCheck: (check(path, 'NZ-P2-2').pendingDetails ?? []).filter((pd) =>
      /^PD-66[01]$/.test(pd),
    ),
  });

  it.each(['zh-CN', 'en'] as const)(
    'states the readings once in not met, unknown and future outcomes filed before 2027-05-30 (%s)',
    (locale) => {
      for (const [pr, projected] of [
        [invest, 'FUTURE'],
        // Business evidence is dated to the answer, so the projected
        // date is left open (PD-222) but still filed before 2027-05-30.
        [business, 'UNKNOWN'],
      ] as const) {
        const outcomes: [string, ReturnType<typeof prv>][] = [
          [
            'NOT_MET',
            joint(
              pr,
              [
                {
                  ...partner('2025-04-01'),
                  prvApplication: {
                    ...application('2025-04-01'),
                    prv: { ...prvReady, conditions: 'breached' },
                  },
                },
              ],
              away,
              locale,
            ),
          ],
          ['UNKNOWN', joint(pr, [child], away, locale)],
          [projected, joint(pr, [partner('2025-04-01')], away, locale)],
        ];
        for (const [status, path] of outcomes) {
          expect(path.status, status).toBe(status);
          expect(check(path, 'NZ-P2-2').status, status).toBe('MET');
          const { notes, pds, onCheck } = readings(path);
          expect(notes, status).toHaveLength(2);
          expect(notes[0]).toContain('PD-660');
          expect(notes[1]).toContain('PD-661');
          expect(new Set(path.assumptions).size).toBe(path.assumptions.length);
          expect(pds, status).toEqual(['PD-660', 'PD-661']);
          expect(onCheck, status).toEqual(['PD-660', 'PD-661']);
        }
        if (projected === 'FUTURE')
          expect(outcomes[2][1].earliestDate).toBe('2027-04-01');
        else
          expect(
            check(outcomes[2][1], 'NZ-P2-JOINT-DATE').explanation,
          ).not.toMatch(/只靠投资|only through investment/);
      }
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'explains a projected joint date from 2027-05-30 by the suspension, without the earlier-filing reading (%s)',
    (locale) => {
      for (const pr of [invest, business, legacy]) {
        const path = joint(pr, [partner('2025-11-01')], away, locale);
        expect(path.status).toBe('UNKNOWN');
        expect(path.earliestDate).toBeUndefined();
        expect(check(path, 'NZ-P2-2').status).toBe('MET');
        const forecast = check(path, 'NZ-P2-JOINT-DATE');
        expect(forecast.status).toBe('UNKNOWN');
        expect(forecast.explanation).toBe(
          locale === 'en'
            ? 'By 2027-11-01, the principal applicant shows commitment only through investment (including the former Business Investor category) or a business, which cannot be used for applications made on or after 2027-05-30, so it cannot be established that all applicants qualify together on that date.'
            : '到 2027-11-01，主申请人只靠投资（含旧商业投资类别）或经营方式表明对新西兰的承诺，这些方式在 2027-05-30 起递交的申请中不能再用，所以无法确认所有申请人在该日同时满足永居条件。',
        );
        expect(forecast.sources).toEqual(
          expect.arrayContaining([{ srcId: 'SRC-072', locator: 'RV2.5 Note' }]),
        );
        expect(readings(path)).toEqual({ notes: [], pds: [], onCheck: [] });
        // review214-3: nor is 2027-11-01 given for the time requirements
        // alone, as the principal's commitment is not met on it.
        expect(path.timeStatus).toBeUndefined();
        expect(path.timeEarliestDate).toBeUndefined();
      }
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'review216-3: keeps the generic projection text when the principal meets the days again by the projected date (%s)',
    (locale) => {
      // Away 2025-01-01 to 2025-10-01: too few days on 2026-11-23, so the
      // investment carries the commitment today, but none of the absence
      // falls in the two years before 2027-11-01.
      const trips = [{ departed: '2025-01-01', returned: '2025-10-01' }];
      const members = [partner('2025-11-01'), child];
      expect(check(joint({}, members, trips), 'NZ-P2-2').status).toBe(
        'NOT_MET',
      );
      const path = joint(invest, members, trips, locale);
      expect(check(path, 'NZ-P2-2').status).toBe('MET');
      expect(path.status).toBe('UNKNOWN');
      expect(path.earliestDate).toBeUndefined();
      const forecast = check(path, 'NZ-P2-JOINT-DATE');
      expect(forecast.status).toBe('UNKNOWN');
      expect(forecast.explanation).toBe(
        locale === 'en'
          ? 'The evidence does not establish that all applicants qualify together on 2027-11-01.'
          : '根据所填资料，无法确认所有申请人在 2027-11-01 同时满足永居条件。',
      );
      expect(forecast.sources).not.toContainEqual({
        srcId: 'SRC-072',
        locator: 'RV2.5 Note',
      });
      // Filed from 2027-05-30, the earlier-filing readings are not listed.
      expect(readings(path)).toEqual({ notes: [], pds: [], onCheck: [] });
    },
  );

  it('drops the readings when the principal also meets the days and the joint filing falls from 2027-05-30', () => {
    // In New Zealand throughout: the days route carries the commitment.
    const future = joint(invest, [partner('2025-11-01')], []);
    expect(future.status).toBe('FUTURE');
    expect(future.earliestDate).toBe('2027-11-01');
    expect(readings(future)).toEqual({ notes: [], pds: [], onCheck: [] });
    expect(future.checks.some(({ id }) => id === 'NZ-P2-JOINT-DATE')).toBe(
      false,
    );
  });
});

// Task 222 (post-merge review of task 216, risk 1): a partner or child
// assessed in their own right is assessed under RV2.5 like the principal
// (RV1.20), so their claimed investment or business is read the same way, by
// the date the joint application is made (SRC-071 s72(1)).
describe('task 222: readings of a member assessed in their own right in a joint application', () => {
  type Included = NonNullable<
    NonNullable<NzFullRequest['common']>['dependants']
  >[number];
  const invest: Prv = {
    otherCommitments: ['investment'],
    qualifyingNzInvestmentNzd: 1_000_000,
    investmentMonthsAfterGrant: 24,
  };
  // Away for most of each 12-month portion before 2026-11-23 and before
  // 2027-11-01, so the days alone do not show the partner's commitment.
  const away = [
    { departed: '2024-12-01', returned: '2025-10-01' },
    { departed: '2025-12-01', returned: '2026-10-01' },
  ];
  const partner = (pr: Prv, trips: NzTrip[] = []): Included => ({
    relation: 'partner',
    residenceFiling: base.common?.residenceFiling,
    partnershipRequirementsMet: true,
    identityDocuments: true,
    character: 'clear',
    dateOfBirth: '1992-05-01',
    prvApplication: {
      firstArrival: '2024-01-01',
      residentVisa: { granted: '2024-01-01', category: 'general' },
      travelConditionsEnd: '2030-01-01',
      trips,
      travel: { currentlyInNz: true, restrictedEntry: false },
      prv: { ...memberPrv, role: 'independent', ...pr },
    },
  });
  // The principal is in New Zealand throughout since `granted`.
  const joint = (
    granted: string,
    pr: Prv,
    member: Included,
    locale: 'zh-CN' | 'en' = 'zh-CN',
  ) =>
    prv(pr, {
      firstArrival: granted,
      residentVisa: { granted, category: 'general' },
      trips: [],
      locale,
      common: { ...base.common, dependants: [member] },
    });
  const only = (list: string[] | undefined) =>
    (list ?? []).filter((pd) => /^PD-66[01]$/.test(pd));
  const readings = (path: ReturnType<typeof prv>) => ({
    notes: path.assumptions.filter((text) => /PD-66[01]/.test(text)),
    pds: only(path.pendingDetails),
    principal: only(check(path, 'NZ-P2-2').pendingDetails),
    partner: only(check(path, 'NZ-P2-PARTNER').pendingDetails),
  });
  const expectStated = (path: ReturnType<typeof prv>, pds: string[]) => {
    const { notes, pds: onPath, partner } = readings(path);
    expect(notes.map((text) => text.match(/PD-66[01]/)![0])).toEqual(pds);
    expect(new Set(path.assumptions).size).toBe(path.assumptions.length);
    expect(onPath).toEqual(pds);
    expect(partner).toEqual(pds);
  };

  it.each(['zh-CN', 'en'] as const)(
    'review A: drops a partner’s readings when the joint application is projected from 2027-05-30 (%s)',
    (locale) => {
      // The principal's 24 months end on 2027-11-01; the partner meets the
      // time requirements today and also claims investment.
      const path = joint('2025-11-01', {}, partner(invest), locale);
      expect(path.status).toBe('FUTURE');
      expect(path.earliestDate).toBe('2027-11-01');
      expect(check(path, 'NZ-P2-PARTNER').status).toBe('MET');
      expect(readings(path)).toEqual({
        notes: [],
        pds: [],
        principal: [],
        partner: [],
      });
      // Projected before 2027-05-30, the readings are stated and listed.
      const before = joint('2025-04-01', {}, partner(invest), locale);
      expect(before.status).toBe('FUTURE');
      expect(before.earliestDate).toBe('2027-04-01');
      expectStated(before, ['PD-660', 'PD-661']);
      expect(readings(before).principal).toEqual([]);
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'review B: states and lists a partner’s readings when filed today, met or not (%s)',
    (locale) => {
      // The partner shows commitment only through the investment.
      const met = joint('2024-01-01', {}, partner(invest, away), locale);
      expect(met.status).toBe('MET');
      expect(check(met, 'NZ-P2-PARTNER').status).toBe('MET');
      expectStated(met, ['PD-660', 'PD-661']);
      expect(readings(met).principal).toEqual([]);
      const breached = joint(
        '2024-01-01',
        {},
        partner({ ...invest, conditions: 'breached' }, away),
        locale,
      );
      expect(breached.status).toBe('NOT_MET');
      expect(check(breached, 'NZ-P2-PARTNER').status).toBe('NOT_MET');
      expectStated(breached, ['PD-660', 'PD-661']);
      // The former Business Investor route has no approval date limit.
      const legacy = joint(
        '2024-01-01',
        {},
        partner(
          {
            otherCommitments: ['legacy-investment'],
            oldBusinessInvestorConditionsMet: true,
          },
          away,
        ),
        locale,
      );
      expect(legacy.status).toBe('MET');
      expectStated(legacy, ['PD-660']);
    },
  );

  it('states each reading once when the principal and the partner both claim them', () => {
    const path = joint('2024-01-01', invest, partner(invest, away));
    expect(path.status).toBe('MET');
    expectStated(path, ['PD-660', 'PD-661']);
    expect(readings(path).principal).toEqual(['PD-660', 'PD-661']);
    // Without claims nothing is listed.
    expect(readings(joint('2024-01-01', {}, partner({})))).toEqual({
      notes: [],
      pds: [],
      principal: [],
      partner: [],
    });
  });

  // review222-1 (Codex, suggestion): a child granted residence in their own
  // right who claims a business is read the same way.
  it.each(['zh-CN', 'en'] as const)(
    'lists a child’s business readings when filed today and drops them together when filed on 2027-05-30 (%s)',
    (locale) => {
      const child: Included = {
        relation: 'child',
        residenceFiling: base.common?.residenceFiling,
        dateOfBirth: '2004-02-01',
        identityDocuments: true,
        character: 'clear',
        single: true,
        hasOwnChildren: false,
        financiallyDependent: true,
        prvApplication: {
          firstArrival: '2024-01-01',
          residentVisa: { granted: '2024-01-01', category: 'general' },
          travelConditionsEnd: '2030-01-01',
          trips: [],
          travel: { currentlyInNz: true, restrictedEntry: false },
          prv: {
            ...memberPrv,
            role: 'independent',
            otherCommitments: ['business'],
            businessFoundedOrPurchased: true,
            successfulBusinessMonthsImmediatelyBeforeApplication: 12,
            goingConcernAccountsCertified: true,
          },
        },
      };
      const stated = (path: ReturnType<typeof prv>) => ({
        notes: path.assumptions
          .filter((text) => /PD-66[01]/.test(text))
          .map((text) => text.match(/PD-66[01]/)![0]),
        pds: only(path.pendingDetails),
        principal: only(check(path, 'NZ-P2-2').pendingDetails),
        child: only(check(path, 'NZ-P2-CHILD-1').pendingDetails),
      });
      // Filed today with a principal who qualifies today.
      const today = joint('2024-01-01', {}, child, locale);
      expect(today.status).toBe('MET');
      expect(check(today, 'NZ-P2-CHILD-1').status).toBe('MET');
      expect(stated(today)).toEqual({
        notes: ['PD-660', 'PD-661'],
        pds: ['PD-660', 'PD-661'],
        principal: [],
        child: ['PD-660', 'PD-661'],
      });
      // The principal's 24 months end on 2027-05-30 itself: filed then, the
      // child's condition, the pathway and its assumptions list neither.
      const projected = joint('2025-05-30', {}, child, locale);
      expect(projected.status).toBe('FUTURE');
      expect(projected.earliestDate).toBe('2027-05-30');
      expect(check(projected, 'NZ-P2-CHILD-1').status).toBe('MET');
      expect(stated(projected)).toEqual({
        notes: [],
        pds: [],
        principal: [],
        child: [],
      });
    },
  );

  // The suspension explains a projected date from 2027-05-30 for whoever
  // shows commitment only through these routes, not just the principal.
  const suspendedText = (who: { zh: string; en: string; verb: string }) => ({
    'zh-CN': `到 2027-11-01，${who.zh}只靠投资（含旧商业投资类别）或经营方式表明对新西兰的承诺，这些方式在 2027-05-30 起递交的申请中不能再用，所以无法确认所有申请人在该日同时满足永居条件。`,
    en: `By 2027-11-01, ${who.en} ${who.verb} commitment only through investment (including the former Business Investor category) or a business, which cannot be used for applications made on or after 2027-05-30, so it cannot be established that all applicants qualify together on that date.`,
  });
  const note = { srcId: 'SRC-072', locator: 'RV2.5 Note' };

  it.each(['zh-CN', 'en'] as const)(
    'review note: names the partner who shows commitment only through investment on a projected date from 2027-05-30 (%s)',
    (locale) => {
      // The principal claims nothing and qualifies on 2027-11-01.
      const path = joint('2025-11-01', {}, partner(invest, away), locale);
      expect(path.status).toBe('UNKNOWN');
      expect(path.earliestDate).toBeUndefined();
      expect(check(path, 'NZ-P2-PARTNER').status).toBe('MET');
      const forecast = check(path, 'NZ-P2-JOINT-DATE');
      expect(forecast.status).toBe('UNKNOWN');
      expect(forecast.explanation).toBe(
        suspendedText({
          zh: '同表伴侣',
          en: 'the included partner',
          verb: 'shows',
        })[locale],
      );
      expect(forecast.sources).toContainEqual(note);
      expect(readings(path)).toEqual({
        notes: [],
        pds: [],
        principal: [],
        partner: [],
      });
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'review note: names the principal and the partner when both rely on these routes (%s)',
    (locale) => {
      // A child granted residence in their own right on 2025-11-01 sets the
      // projected date; the principal and the partner are away for most of
      // each portion up to it and claim the investment.
      const child: Included = {
        relation: 'child',
        residenceFiling: base.common?.residenceFiling,
        dateOfBirth: '2012-02-01',
        identityDocuments: true,
        character: 'clear',
        single: true,
        relocationAuthority: 'right-evidenced',
        prvApplication: {
          firstArrival: '2025-11-01',
          residentVisa: { granted: '2025-11-01', category: 'general' },
          trips: [],
          travel: { currentlyInNz: true, restrictedEntry: false },
          prv: { ...memberPrv, role: 'independent' },
        },
      };
      const path = prv(invest, {
        firstArrival: '2018-01-01',
        residentVisa: { granted: '2018-01-01', category: 'general' },
        travelConditionsEnd: '2030-01-01',
        trips: away,
        locale,
        common: { ...base.common, dependants: [partner(invest, away), child] },
      });
      expect(path.status).toBe('UNKNOWN');
      const forecast = check(path, 'NZ-P2-JOINT-DATE');
      expect(forecast.explanation).toBe(
        suspendedText({
          zh: '主申请人、同表伴侣',
          en: 'the principal applicant and the included partner',
          verb: 'show',
        })[locale],
      );
      expect(forecast.sources).toContainEqual(note);
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'review note: keeps the generic text when the partner meets the days again by the projected date (%s)',
    (locale) => {
      // Away 2025-01-01 to 2025-10-01: the investment carries the partner's
      // commitment today, the days do on 2027-11-01. A child without their
      // own answers leaves the projection open.
      const child: Included = {
        relation: 'child',
        residenceFiling: base.common?.residenceFiling,
        dateOfBirth: '2017-02-01',
        identityDocuments: true,
        character: 'clear',
        single: true,
        relocationAuthority: 'right-evidenced',
      };
      const trips = [{ departed: '2025-01-01', returned: '2025-10-01' }];
      const path = prv(
        {},
        {
          firstArrival: '2025-11-01',
          residentVisa: { granted: '2025-11-01', category: 'general' },
          trips: [],
          locale,
          common: {
            ...base.common,
            dependants: [partner(invest, trips), child],
          },
        },
      );
      expect(
        check(joint('2025-11-01', {}, partner({}, trips)), 'NZ-P2-PARTNER')
          .status,
      ).toBe('NOT_MET');
      expect(check(path, 'NZ-P2-PARTNER').status).toBe('MET');
      const forecast = check(path, 'NZ-P2-JOINT-DATE');
      expect(forecast.explanation).toBe(
        locale === 'en'
          ? 'The evidence does not establish that all applicants qualify together on 2027-11-01.'
          : '根据所填资料，无法确认所有申请人在 2027-11-01 同时满足永居条件。',
      );
      expect(forecast.sources).not.toContainEqual(note);
    },
  );
});

// Task 222 (post-merge review of task 216, risk 2): RV3.20.5 and RV3.20.10
// grant a variation only to holders who do not qualify for a permanent
// resident visa (SRC-230), so the travel result rests on the same readings of
// a claimed investment or business as NZ-PRV (PD-660, PD-661).
describe('task 222: a partner or secondment variation that rests on the permanent residence readings', () => {
  const invest: Prv = {
    otherCommitments: ['investment'],
    qualifyingNzInvestmentNzd: 1_000_000,
    investmentMonthsAfterGrant: 24,
  };
  // Away for most of each 12-month portion, so only the investment shows
  // commitment, and overseas when applying.
  const at = (
    simulationDate: string,
    locale: 'zh-CN' | 'en' = 'zh-CN',
  ): Partial<NzFullRequest> => ({
    simulationDate,
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2027-06-01',
    trips: [
      { departed: '2025-06-01', returned: '2026-01-01' },
      { departed: '2026-02-01', returned: '2027-05-01' },
      { departed: '2027-05-10' },
    ],
  });
  const partnerBasis: Travel = {
    action: 'variation',
    variationBasis: 'partner',
    currentlyInNz: false,
    nzCitizenPartnerSupportsInWriting: true,
    sameOngoingSponsoredPartnership: true,
    conditionsCompliedWithToDate: true,
  };
  const secondment: Travel = {
    action: 'variation',
    variationBasis: 'secondment',
    currentlyInNz: false,
    employerConfirmsSecondmentAndResidence: true,
    totalSecondmentYears: 4,
    conditionsCompliedWithToDate: true,
  };
  const stated = (path: ReturnType<typeof travel>) =>
    path.assumptions.filter((text) => /PD-66[01]/.test(text));
  const readings = (path: ReturnType<typeof travel>) => ({
    notes: stated(path).map((text) => text.match(/PD-66[01]/)![0]),
    pds: (path.pendingDetails ?? []).filter((pd) => /^PD-66[01]$/.test(pd)),
    onCheck: (check(path, 'NZ-P1-3').pendingDetails ?? []).filter((pd) =>
      /^PD-66[01]$/.test(pd),
    ),
  });
  const none = { notes: [], pds: [], onCheck: [] };

  it.each(['zh-CN', 'en'] as const)(
    'states and lists the readings the permanent residence answer rests on (%s)',
    (locale) => {
      for (const basis of [partnerBasis, secondment]) {
        // The investment shows commitment for an application made today, so
        // the holder qualifies for a permanent resident visa and the special
        // provision does not apply.
        const path = travel(basis, at('2027-05-29', locale), {
          ...prvReady,
          ...invest,
        });
        expect(path.status).toBe('NOT_MET');
        expect(check(path, 'NZ-P1-3').status).toBe('NOT_MET');
        expect(readings(path)).toEqual({
          notes: ['PD-660', 'PD-661'],
          pds: ['PD-660', 'PD-661'],
          onCheck: ['PD-660', 'PD-661'],
        });
        // The same statements as on NZ-PRV.
        expect(stated(path)).toEqual(
          stated(prv(invest, at('2027-05-29', locale))),
        );
        // From 2027-05-30 the investment cannot be used, the holder does not
        // qualify and the provision applies, with no readings.
        const from = travel(basis, at('2027-05-30', locale), {
          ...prvReady,
          ...invest,
        });
        expect(from.status).toBe('MET');
        expect(readings(from)).toEqual(none);
      }
    },
  );

  it('lists only PD-660 for the former Business Investor route, and nothing without a claim or for an ordinary variation', () => {
    const legacy: Prv = {
      otherCommitments: ['legacy-investment'],
      oldBusinessInvestorConditionsMet: true,
    };
    expect(
      readings(
        travel(partnerBasis, at('2027-05-29'), { ...prvReady, ...legacy }),
      ),
    ).toEqual({ notes: ['PD-660'], pds: ['PD-660'], onCheck: ['PD-660'] });
    const unclaimed = travel(partnerBasis, at('2027-05-29'));
    expect(unclaimed.status).toBe('MET');
    expect(readings(unclaimed)).toEqual(none);
    // An ordinary variation does not ask whether the holder qualifies.
    expect(
      readings(
        travel(
          { ...partnerBasis, variationBasis: 'ordinary' },
          at('2027-05-29'),
          {
            ...prvReady,
            ...invest,
          },
        ),
      ),
    ).toEqual(none);
  });

  // review222-1, review222-2 (Codex): with and without the claimed
  // investment, what the variation gives (the status, NZ-P1-3 and the months
  // it supports) and the readings listed. They are listed exactly when the
  // status or the months turn on the investment.
  const monthsOf = (path: ReturnType<typeof travel>) => {
    const found = /(?:支持|supports) (\d+) (?:个月|months)/.exec(
      check(path, 'NZ-P1-3').explanation,
    );
    return found ? Number(found[1]) : undefined;
  };
  const outcome = (path: ReturnType<typeof travel>) => ({
    status: path.status,
    longer: check(path, 'NZ-P1-3').status,
    months: monthsOf(path),
    ...readings(path),
  });
  const both = {
    notes: ['PD-660', 'PD-661'],
    pds: ['PD-660', 'PD-661'],
    onCheck: ['PD-660', 'PD-661'],
  };
  const notMet = { status: 'NOT_MET', longer: 'NOT_MET', months: undefined };
  const met = (months: number) => ({ status: 'MET', longer: 'MET', months });

  it.each(['zh-CN', 'en'] as const)(
    'lists the readings exactly when the status or the months turn on the claimed investment (%s)',
    (locale) => {
      const day = at('2027-05-29', locale);
      // In New Zealand 347 days of the last 12 months and 62 of the 12 before:
      // the ordinary 12 months, or 24 under the special provision.
      const oneShort = {
        ...day,
        trips: [
          { departed: '2025-06-01', returned: '2026-04-01' },
          { departed: '2027-05-10' },
        ],
      };
      const cases: [string, Travel, Partial<NzFullRequest>, object, object][] =
        [
          // Only the investment shows commitment.
          ['partner', partnerBasis, day, { ...notMet, ...both }, met(24)],
          ['secondment', secondment, day, { ...notMet, ...both }, met(24)],
          // No written support from the citizen partner (RV3.20.5).
          [
            'partner support',
            { ...partnerBasis, nzCitizenPartnerSupportsInWriting: false },
            day,
            notMet,
            notMet,
          ],
          // No written confirmation from the employer (RV3.20.10).
          [
            'employer confirmation',
            { ...secondment, employerConfirmsSecondmentAndResidence: false },
            day,
            notMet,
            notMet,
          ],
          // In New Zealand until 2027-05-10: the days show commitment anyway.
          [
            'days',
            partnerBasis,
            { ...day, trips: [{ departed: '2027-05-10' }] },
            met(12),
            met(12),
          ],
          // Met either way, for 12 months or 24.
          [
            'partner 12 or 24',
            partnerBasis,
            oneShort,
            { ...met(12), ...both },
            met(24),
          ],
          [
            'secondment 12 or 24',
            secondment,
            oneShort,
            { ...met(12), ...both },
            met(24),
          ],
        ];
      for (const [label, basis, req, claimed, unclaimed] of cases) {
        expect(
          outcome(travel(basis, req, { ...prvReady, ...invest })),
          label,
        ).toEqual({ ...none, ...claimed });
        expect(outcome(travel(basis, req)), label).toEqual({
          ...none,
          ...unclaimed,
        });
      }
    },
  );

  // review222-3 (Codex): a visa that expired abroad cannot be varied
  // (RV3.1), so nothing in the result turns on the readings. Since task 224
  // NZ-P1-3 gives no months either and points to RV4.
  it.each(['zh-CN', 'en'] as const)(
    'lists neither reading once the visa has expired abroad (%s)',
    (locale) => {
      // The 12 or 24 months case, with travel conditions that ended on
      // 2027-05-22 while overseas.
      const req = {
        ...at('2027-05-29', locale),
        travelConditionsEnd: '2027-05-22',
        trips: [
          { departed: '2025-06-01', returned: '2026-04-01' },
          { departed: '2027-05-10' },
        ],
      };
      const former: Prv = { ...prvReady, formerResidentIssue: 'none' };
      for (const basis of [partnerBasis, secondment]) {
        const claimed = travel(basis, req, { ...former, ...invest });
        const unclaimed = travel(basis, req, former);
        for (const path of [claimed, unclaimed]) {
          expect(monthsOf(path)).toBeUndefined();
          expect(check(path, 'NZ-P1-3').status).toBe('NOT_MET');
          expect(path.status).toBe('NOT_MET');
          expect(check(path, 'NZ-P1-2').status).toBe('NOT_MET');
          expect(readings(path)).toEqual(none);
          expect(
            path.checks
              .flatMap((item) => item.pendingDetails ?? [])
              .filter((pd) => /^PD-66[01]$/.test(pd)),
          ).toEqual([]);
        }
      }
    },
  );

  it('keeps only PD-660 when the former Business Investor route shows commitment without the newer investment route', () => {
    const path = travel(partnerBasis, at('2027-05-29'), {
      ...prvReady,
      ...invest,
      otherCommitments: ['legacy-investment', 'investment'],
      oldBusinessInvestorConditionsMet: true,
    });
    expect(path.status).toBe('NOT_MET');
    expect(readings(path)).toEqual({
      notes: ['PD-660'],
      pds: ['PD-660'],
      onCheck: ['PD-660'],
    });
  });
});

// Task 224: RV3.20.5 and RV3.20.10 ask whether the holder qualifies for a
// permanent resident visa (RV2); the travel variation now reads that as
// NZ-PRV does, on an Australian basis where it applies (SRC-230 RV3.20;
// SRC-676 RV2.5(a); SRC-678 R5.30.1).
describe('task 224: a partner or secondment variation reads permanent residence on the basis NZ-PRV uses', () => {
  const invest: Prv = {
    otherCommitments: ['investment'],
    qualifyingNzInvestmentNzd: 1_000_000,
    investmentMonthsAfterGrant: 24,
  };
  // Resident since 2020 by the questionnaire's resident visa; the latest
  // resident visa issued on arrival was granted on 2026-10-01 and is
  // verified to the simulation date. In New Zealand under 41 days in each
  // 12-month portion, and overseas since 2027-05-10.
  const req = (locale: 'zh-CN' | 'en' = 'zh-CN'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2027-06-01',
    trips: [
      { departed: '2025-06-01', returned: '2026-01-01' },
      { departed: '2026-02-01', returned: '2026-10-01' },
      { departed: '2026-10-15', returned: '2027-05-01' },
      { departed: '2027-05-10' },
    ],
  });
  const onArrival: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    australianPrvVerifiedOn: '2027-05-29',
  };
  const unconfirmed: Prv = { ...onArrival, australianPrvBasis: undefined };
  // A year together (RV3.20.5(a)(ii)), which counts on any basis; the
  // sponsored partnership route does not cover a visa issued on arrival
  // (review224-2).
  const partnerBasis: Travel = {
    action: 'variation',
    variationBasis: 'partner',
    currentlyInNz: false,
    nzCitizenPartnerSupportsInWriting: true,
    genuineCohabitationMonths: 12,
    conditionsCompliedWithToDate: true,
  };
  const secondment: Travel = {
    action: 'variation',
    variationBasis: 'secondment',
    currentlyInNz: false,
    employerConfirmsSecondmentAndResidence: true,
    totalSecondmentYears: 4,
    conditionsCompliedWithToDate: true,
  };
  const monthsOf = (path: ReturnType<typeof travel>) => {
    const found = /(?:支持|supports) (\d+) (?:个月|months)/.exec(
      check(path, 'NZ-P1-3').explanation,
    );
    return found ? Number(found[1]) : undefined;
  };
  const outcome = (path: ReturnType<typeof travel>) => ({
    status: path.status,
    longer: check(path, 'NZ-P1-3').status,
    months: monthsOf(path),
    pending: (check(path, 'NZ-P1-3').pendingDetails ?? []).filter(
      (pd) => pd !== 'PD-221',
    ),
    notes: path.assumptions.filter((text) => /PD-66[01]/.test(text)).length,
  });
  const note = {
    'zh-CN':
      '按公民伴侣或外派依据变更，须不符合永久居民签证条件；所依据的居民签证是否凭澳大利亚身份到埠获发尚未确认，是否符合永居条件待定。',
    en: 'The partner and secondment provisions need you not to qualify for a permanent resident visa. Whether your resident visa was issued on arrival on an Australian basis is not confirmed, so this is open.',
  };

  it.each(['zh-CN', 'en'] as const)(
    'gives the same answer as NZ-PRV for a visa issued on arrival (%s)',
    (locale) => {
      for (const basis of [partnerBasis, secondment])
        for (const pr of [onArrival, { ...onArrival, ...invest }]) {
          // The same visa issued on arrival is held under 24 months.
          const permanent = prv(pr, req(locale));
          expect(permanent.status).toBe('NOT_MET');
          expect(check(permanent, 'NZ-P2-1').status).toBe('NOT_MET');
          // So the holder does not qualify and the provision applies; the
          // investment changes nothing, so no reading is stated.
          expect(outcome(travel(basis, req(locale), pr))).toEqual({
            status: 'MET',
            longer: 'MET',
            months: 24,
            pending: [],
            notes: 0,
          });
        }
      // Confirmed another visa: the general assessment, unchanged.
      const other: Prv = { ...onArrival, australianPrvBasis: 'other' };
      expect(outcome(travel(partnerBasis, req(locale), other))).toEqual({
        status: 'MET',
        longer: 'MET',
        months: 24,
        pending: [],
        notes: 0,
      });
      expect(
        outcome(travel(partnerBasis, req(locale), { ...other, ...invest })),
      ).toEqual({
        status: 'NOT_MET',
        longer: 'NOT_MET',
        months: undefined,
        pending: ['PD-660', 'PD-661'],
        notes: 2,
      });
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'reads the investment on the same basis when it decides (%s)',
    (locale) => {
      // The same visa issued on arrival has been held since 2025-01-01.
      const held: Prv = {
        ...onArrival,
        ...invest,
        australianPrvGrantedOn: '2025-01-01',
      };
      expect(check(prv(held, req(locale)), 'NZ-P2-1').status).toBe('MET');
      expect(outcome(travel(partnerBasis, req(locale), held))).toEqual({
        status: 'NOT_MET',
        longer: 'NOT_MET',
        months: undefined,
        pending: ['PD-660', 'PD-661'],
        notes: 2,
      });
      expect(
        outcome(
          travel(partnerBasis, req(locale), { ...held, otherCommitments: [] }),
        ),
      ).toMatchObject({ status: 'MET', months: 24, pending: [], notes: 0 });
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'leaves the result open, with PD-545, only where an unconfirmed basis changes it (%s)',
    (locale) => {
      // review224-2: under 41 days in New Zealand in each portion, so a
      // permanent resident visa is out of reach on any basis (RV2.5.1) and
      // the provision applies either way. Only the validity abroad is open.
      for (const basis of [partnerBasis, secondment]) {
        const path = travel(basis, req(locale), unconfirmed);
        expect(check(prv(unconfirmed, req(locale)), 'NZ-P2-1')).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: ['PD-545'],
        });
        expect(check(prv(unconfirmed, req(locale)), 'NZ-P2-2').status).toBe(
          'NOT_MET',
        );
        expect(outcome(path)).toEqual({
          status: 'UNKNOWN',
          longer: 'UNKNOWN',
          months: 24,
          pending: ['PD-545'],
          notes: 0,
        });
        expect(check(path, 'NZ-P1-3').explanation).not.toContain(note[locale]);
      }
      // In New Zealand throughout: 12 months either way, 24 if the
      // provision applies, so only the months are open (review224-1: and,
      // being in New Zealand, the visa is valid on either basis).
      const days = { ...req(locale), trips: [] };
      const inNz = travel(
        { ...partnerBasis, currentlyInNz: true },
        days,
        unconfirmed,
      );
      expect(outcome(inNz)).toEqual({
        status: 'MET',
        longer: 'MET',
        months: 12,
        pending: ['PD-545'],
        notes: 0,
      });
      expect(check(inNz, 'NZ-P1-3').explanation).toContain(note[locale]);
      // Not open where the result does not turn on it: without written
      // support the provision cannot apply, and with breached conditions the
      // holder cannot qualify on any basis. (In New Zealand, so that the
      // visa is valid on either basis; review224-2.)
      for (const [t, pr] of [
        [
          {
            ...partnerBasis,
            currentlyInNz: true,
            nzCitizenPartnerSupportsInWriting: false,
          },
          unconfirmed,
        ],
        [
          { ...partnerBasis, currentlyInNz: true },
          { ...unconfirmed, conditions: 'breached' },
        ],
      ] as const) {
        const path = travel(t, days, pr);
        expect(check(path, 'NZ-P1-3').status).not.toBe('UNKNOWN');
        expect(check(path, 'NZ-P1-3').pendingDetails ?? []).not.toContain(
          'PD-545',
        );
        expect(check(path, 'NZ-P1-3').explanation).not.toContain(note[locale]);
      }
    },
  );
});

// Task 224: RV3.20.1 grants a variation for 24 months from the grant of the
// current resident visa. A resident visa is issued on each arrival on an
// Australian basis, so there the current one is the latest (SRC-230 and
// SRC-677 RV3.20.1; SRC-678 R5.30.1).
describe('task 224: the Australian variation counts from the grant of the current resident visa', () => {
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  // The questionnaire's resident visa dates from 2020; back in New Zealand
  // since 2026-10-01 on a new visa issued on arrival.
  const settled = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2027-06-01',
    trips: [{ departed: '2026-09-01', returned: '2026-10-01' }],
  });
  const onArrival = (grantedOn: string): Prv => ({
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: grantedOn,
    australianPrvVerifiedOn: '2027-05-29',
  });
  const unconfirmed: Prv = { ...prvReady, australianPrvBasis: undefined };
  const monthsOf = (path: ReturnType<typeof travel>) => {
    const found = /(?:支持|supports) (\d+) (?:个月|months)/.exec(
      check(path, 'NZ-P1-3').explanation,
    );
    return found ? Number(found[1]) : undefined;
  };
  const outcome = (path: ReturnType<typeof travel>) => ({
    longer: check(path, 'NZ-P1-3').status,
    months: monthsOf(path),
    open: (check(path, 'NZ-P1-3').pendingDetails ?? []).includes('PD-545'),
  });
  const note = {
    'zh-CN':
      '按澳大利亚依据变更的 24 个月只适用于凭澳大利亚身份获发的居民签证，自最近一张到埠签证获批日起算；所依据的居民签证是否这样获发尚未确认，特别期限能否适用待定。',
    en: "The Australian provision's 24 months apply only to a resident visa held because of Australian status, from the grant of the latest one issued on arrival. Whether yours was issued that way is not confirmed, so the special period is open.",
  };

  it.each(['zh-CN', 'en'] as const)(
    'gives 24 months within the period of the latest visa issued on arrival (%s)',
    (locale) => {
      const req = settled(locale);
      // review224-2: a resident since 2020 before it, so whether that time
      // counts under RV3.20.1(b)(i) is open; 12 months are confirmed.
      expect(
        outcome(travel(australianBasis, req, onArrival('2026-10-01'))),
      ).toEqual({ longer: 'MET', months: 12, open: true });
      // First a resident on it: 24 months.
      expect(
        outcome(
          travel(
            australianBasis,
            {
              ...req,
              firstArrival: '2026-10-01',
              residentVisa: { granted: '2026-10-01', category: 'general' },
              trips: [],
            },
            onArrival('2026-10-01'),
          ),
        ),
      ).toEqual({ longer: 'MET', months: 24, open: false });
      // The same visa since 2025-01-01: past its 24 months.
      expect(
        outcome(travel(australianBasis, req, onArrival('2025-01-01'))),
      ).toEqual({ longer: 'MET', months: 12, open: false });
      // Used once already (RV3.20.1(b)).
      expect(
        outcome(
          travel(
            { ...australianBasis, previouslyUsedAustralianVariation: true },
            req,
            onArrival('2026-10-01'),
          ),
        ),
      ).toEqual({ longer: 'MET', months: 12, open: false });
      // review224-1: another resident visa is not held because of
      // Australian status (RV3.20.1(a)), however recent its grant.
      for (const granted of ['2020-01-01', '2026-01-01'])
        expect(
          outcome(
            travel(
              australianBasis,
              { ...req, residentVisa: { granted, category: 'general' } },
              prvReady,
            ),
          ),
        ).toEqual({ longer: 'MET', months: 12, open: false });
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'leaves the start open, with PD-545, only where an unconfirmed basis changes the result (%s)',
    (locale) => {
      const req = settled(locale);
      // Issued on arrival it could give 24 months, otherwise not
      // (review224-1: RV3.20.1(a)).
      const open = travel(australianBasis, req, unconfirmed);
      expect(outcome(open)).toEqual({ longer: 'MET', months: 12, open: true });
      expect(check(open, 'NZ-P1-3').explanation).toContain(note[locale]);
      // Used once already: no period to start.
      expect(
        outcome(
          travel(
            { ...australianBasis, previouslyUsedAustralianVariation: true },
            req,
            unconfirmed,
          ),
        ),
      ).toEqual({ longer: 'MET', months: 12, open: false });
      // Too few days in New Zealand for 12 months: the start decides
      // whether a longer period is available at all.
      const short = {
        ...req,
        trips: [
          { departed: '2025-06-01', returned: '2026-01-01' },
          { departed: '2026-02-01', returned: '2026-10-01' },
          { departed: '2026-10-15', returned: '2027-05-01' },
        ],
      };
      const fewDays = {
        ...australianBasis,
        taxConfirmedForAnnualVariation: false,
      };
      expect(outcome(travel(fewDays, short, unconfirmed))).toEqual({
        longer: 'UNKNOWN',
        months: undefined,
        open: true,
      });
      // The questionnaire's resident visa and the first visa issued on
      // arrival are that latest one, so no earlier resident time is recorded
      // (review224-2, review224-3).
      expect(
        outcome(
          travel(
            fewDays,
            {
              ...short,
              residentVisa: { granted: '2027-05-01', category: 'general' },
            },
            {
              ...onArrival('2027-05-01'),
              firstAustralianPrvVisaOn: '2027-05-01',
            },
          ),
        ),
      ).toEqual({
        longer: 'MET',
        months: 24,
        open: false,
      });
      expect(outcome(travel(fewDays, short, prvReady))).toEqual({
        longer: 'NOT_MET',
        months: undefined,
        open: false,
      });
    },
  );
});

// Task 224 (Codex review222-3/4): travel conditions can be varied only while
// the resident visa is valid (SRC-230 RV3.1), so once it has lapsed NZ-P1-3
// offers no period and points to a new resident visa under RV4.
describe('task 224: no longer or special period once the resident visa has lapsed', () => {
  // Overseas since 2027-05-10, after travel conditions that ended on
  // 2027-05-22; otherwise the 12 or 24 months of a partner variation.
  const lapsed = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2027-05-22',
    trips: [
      { departed: '2025-06-01', returned: '2026-04-01' },
      { departed: '2027-05-10' },
    ],
  });
  const text = {
    'zh-CN':
      '居民签证已失效，不能再变更旅行条件，也就没有较长或特别期限；须按 RV4 再次申请居民签证。',
    en: 'The resident visa is no longer valid, so its travel conditions cannot be varied for any period. Apply again for a resident visa under RV4.',
  };
  const former: Prv = { ...prvReady, formerResidentIssue: 'none' };

  it.each(['zh-CN', 'en'] as const)(
    'points to RV4 instead of 12 or 24 months (%s)',
    (locale) => {
      for (const variationBasis of [
        'ordinary',
        'partner',
        'secondment',
        'australian',
      ] as const) {
        const path = travel(
          {
            action: 'variation',
            variationBasis,
            currentlyInNz: false,
            nzCitizenPartnerSupportsInWriting: true,
            sameOngoingSponsoredPartnership: true,
            employerConfirmsSecondmentAndResidence: true,
            totalSecondmentYears: 4,
            previouslyUsedAustralianVariation: false,
            conditionsCompliedWithToDate: true,
          },
          lapsed(locale),
          former,
        );
        expect(path.status, variationBasis).toBe('NOT_MET');
        expect(check(path, 'NZ-P1-2').status, variationBasis).toBe('NOT_MET');
        expect(check(path, 'NZ-P1-3'), variationBasis).toMatchObject({
          status: 'NOT_MET',
          explanation: text[locale],
          sources: [{ srcId: 'SRC-230', locator: 'RV3.1, RV4.1' }],
        });
        expect(check(path, 'NZ-P1-3').explanation).not.toMatch(
          /\d+ (个月|months)/,
        );
      }
      // Still valid until 2027-06-01: the months are given as before.
      const valid = travel(
        {
          action: 'variation',
          variationBasis: 'ordinary',
          currentlyInNz: false,
          conditionsCompliedWithToDate: true,
        },
        { ...lapsed(locale), travelConditionsEnd: '2027-06-01' },
        former,
      );
      expect(check(valid, 'NZ-P1-3')).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'Presence supports 12 months (RV3.5.1).'
            : '在境天数支持 12 个月（RV3.5.1）。',
      });
    },
  );
});

// Task 224 (Codex review224-1, problem 1): travel conditions can be varied
// only while the visa actually held is valid (SRC-230 RV3.1). A visa issued
// on arrival on an Australian basis ends on departure unless its travel
// conditions were varied (SRC-575), and a new one is granted on the next
// arrival (SRC-678 R5.30.1), so its own record decides, not the travel
// conditions entered for the resident visa.
describe('task 224: a variation reads the validity of the visa actually held', () => {
  const variation = (variationBasis: NonNullable<Travel['variationBasis']>) =>
    ({
      action: 'variation',
      variationBasis,
      nzCitizenPartnerSupportsInWriting: true,
      sameOngoingSponsoredPartnership: true,
      employerConfirmsSecondmentAndResidence: true,
      totalSecondmentYears: 4,
      previouslyUsedAustralianVariation: false,
      conditionsCompliedWithToDate: true,
    }) satisfies Travel;
  const bases = ['ordinary', 'partner', 'secondment', 'australian'] as const;
  const arrival: Prv = {
    ...prvReady,
    formerResidentIssue: 'none',
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
  };
  // review224-2: dated by the actual lapse.
  const ended = {
    'zh-CN':
      '凭澳大利亚身份到埠获发的居民签证已于 2027-05-10 失效，不能再变更旅行条件，也就没有较长或特别期限；回到新西兰时可凭澳大利亚身份另获居民签证。',
    en: 'The resident visa issued on arrival on an Australian basis ended on 2027-05-10, so its travel conditions cannot be varied for any period. A new resident visa can be granted on your next arrival on that basis.',
  };
  const openNote = {
    'zh-CN':
      '签证是否仍有效，取决于所依据的居民签证是否凭澳大利亚身份到埠获发：这样获发的签证离境即失效，除非旅行条件已获变更；这一点尚未确认。',
    en: 'Whether your resident visa is still valid depends on whether it was issued on arrival on an Australian basis, as such a visa ends on departure unless its travel conditions were varied. That is not confirmed.',
  };

  it.each(['zh-CN', 'en'] as const)(
    'treats a visa issued on arrival that ended on departure as no longer valid (%s)',
    (locale) => {
      // Back on 2026-10-01, left again on 2027-05-10 and not yet returned;
      // the lapse on departure is verified. The travel conditions entered
      // for the resident visa run to 2027-06-01.
      const req: Partial<NzFullRequest> = {
        simulationDate: '2027-05-29',
        locale,
        travelConditionsEnd: '2027-06-01',
        trips: [
          { departed: '2026-09-01', returned: '2026-10-01' },
          { departed: '2027-05-10' },
        ],
      };
      const lapsed: Prv = {
        ...arrival,
        australianPrvLapsedOn: '2027-05-10',
        australianPrvVerifiedOn: '2027-05-10',
      };
      for (const basis of bases) {
        const path = travel(
          { ...variation(basis), currentlyInNz: false },
          req,
          lapsed,
        );
        expect(path.status, basis).toBe('NOT_MET');
        expect(check(path, 'NZ-P1-2').status, basis).toBe('NOT_MET');
        expect(check(path, 'NZ-P1-3'), basis).toMatchObject({
          status: 'NOT_MET',
          explanation: ended[locale],
          sources: [
            { srcId: 'SRC-230', locator: 'RV3.1' },
            {
              srcId: 'SRC-575',
              locator: 'While you are in New Zealand → Travel',
            },
            { srcId: 'SRC-678', locator: 'R5.30.1' },
          ],
        });
      }
      // The same visa kept valid abroad, verified to the application date.
      const kept = travel(
        { ...variation('partner'), currentlyInNz: false },
        req,
        { ...arrival, australianPrvVerifiedOn: '2027-05-29' },
      );
      expect(check(kept, 'NZ-P1-2').status).toBe('MET');
      // Not verified that far: whether it is still valid stays open.
      const unverified = travel(
        { ...variation('partner'), currentlyInNz: false },
        req,
        { ...arrival, australianPrvVerifiedOn: '2027-05-01' },
      );
      expect(check(unverified, 'NZ-P1-2')).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'treats a new visa issued on arrival as valid after the travel conditions entered have ended (%s)',
    (locale) => {
      // The travel conditions entered ended on 2026-06-01 while away; back
      // on 2026-10-01 on a new visa issued on arrival, verified to date.
      const req: Partial<NzFullRequest> = {
        simulationDate: '2027-05-29',
        locale,
        travelConditionsEnd: '2026-06-01',
        trips: [{ departed: '2026-05-01', returned: '2026-10-01' }],
      };
      const current: Prv = {
        ...arrival,
        australianPrvVerifiedOn: '2027-05-29',
      };
      for (const basis of bases) {
        const path = travel(
          { ...variation(basis), currentlyInNz: true },
          req,
          current,
        );
        expect(path.status, basis).toBe('MET');
        expect(check(path, 'NZ-P1-2').status, basis).toBe('MET');
        expect(check(path, 'NZ-P1-3').explanation, basis).not.toContain('RV4');
      }
      // Entered as another resident visa, the same dates leave it lapsed.
      expect(
        check(
          travel({ ...variation('ordinary'), currentlyInNz: true }, req, {
            ...prvReady,
            formerResidentIssue: 'none',
          }),
          'NZ-P1-2',
        ).status,
      ).toBe('NOT_MET');
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'with the basis unconfirmed keeps the validity both readings give (%s)',
    (locale) => {
      const unconfirmed: Prv = {
        ...prvReady,
        formerResidentIssue: 'none',
        australianPrvBasis: undefined,
      };
      const req: Partial<NzFullRequest> = {
        simulationDate: '2027-05-29',
        locale,
        travelConditionsEnd: '2027-06-01',
        trips: [{ departed: '2027-05-10' }],
      };
      // In New Zealand: valid either way.
      const home = travel(
        { ...variation('ordinary'), currentlyInNz: true },
        { ...req, trips: [] },
        unconfirmed,
      );
      expect(check(home, 'NZ-P1-2')).toMatchObject({ status: 'MET' });
      expect(check(home, 'NZ-P1-2').explanation).not.toContain(
        openNote[locale],
      );
      // Abroad: valid under the travel conditions entered, ended on
      // departure if issued on arrival.
      const away = travel(
        { ...variation('ordinary'), currentlyInNz: false },
        req,
        unconfirmed,
      );
      expect(check(away, 'NZ-P1-2')).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(openNote[locale]),
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      expect(away.status).toBe('UNKNOWN');
      // Confirmed as another resident visa, it is valid.
      expect(
        check(
          travel({ ...variation('ordinary'), currentlyInNz: false }, req, {
            ...unconfirmed,
            australianPrvBasis: 'other',
          }),
          'NZ-P1-2',
        ).status,
      ).toBe('MET');
    },
  );
});

// Task 224 (Codex review224-1, problem 2): RV3.20.1(a) covers only a resident
// visa held (or deemed held) because of Australian citizenship or permanent
// residence. Choosing the Australian basis for the variation does not show
// that: another resident visa gets no special period (SRC-230 and SRC-677
// RV3.20.1).
describe('task 224: the Australian variation needs a resident visa held because of Australian status', () => {
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  // A first resident visa granted on 2026-10-01, in New Zealand since.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2026-10-01',
    residentVisa: { granted: '2026-10-01', category: 'general' },
    travelConditionsEnd: '2028-10-01',
    trips: [],
  });

  it.each(['zh-CN', 'en'] as const)(
    'gives no special period to another resident visa (%s)',
    (locale) => {
      const other = travel(australianBasis, req(locale), prvReady);
      expect(check(other, 'NZ-P1-3').status).toBe('NOT_MET');
      expect(check(other, 'NZ-P1-3').explanation).not.toMatch(
        /24 (个月|months)/,
      );
      // Nor to a resident visa of another category, which the Australian
      // basis questions do not reach.
      const parent = travel(
        australianBasis,
        {
          ...req(locale),
          residentVisa: { granted: '2026-10-01', category: 'parent' },
        },
        { ...prvReady, australianPrvBasis: undefined },
      );
      expect(check(parent, 'NZ-P1-3').status).toBe('NOT_MET');
      // Issued on arrival on 2026-10-01, it does.
      const arrival = travel(australianBasis, req(locale), {
        ...prvReady,
        australianPrvBasis: 'on-arrival',
        australianPrvGrantedOn: '2026-10-01',
        australianPrvVerifiedOn: '2027-05-29',
      });
      expect(check(arrival, 'NZ-P1-3')).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'The special provision supports 24 months; the Australian period runs from the current resident visa grant.'
            : '特别条款支持 24 个月，澳洲条款从当前居民签获批日起算。',
      });
    },
  );
});

// Task 224 (Codex review224-1, problem 3): RV3.20.1(b) excludes a visa held
// for over 24 months, counted in calendar months from its grant, not the 730
// days Visa Pak 588 gives for RV2 (SRC-230 and SRC-677 RV3.20.1; SRC-073).
// A grant after the application date cannot be the current visa.
describe('task 224: the Australian period runs 24 calendar months from a grant on or before the application date', () => {
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  const onArrival = (grantedOn: string, verifiedOn: string): Prv => ({
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: grantedOn,
    australianPrvVerifiedOn: verifiedOn,
  });
  const monthsOf = (path: ReturnType<typeof travel>) => {
    const found = /(?:支持|supports) (\d+) (?:个月|months)/.exec(
      check(path, 'NZ-P1-3').explanation,
    );
    return found ? Number(found[1]) : undefined;
  };

  it.each(['zh-CN', 'en'] as const)(
    'gives 24 months up to the same day two years on, across a leap day (%s)',
    (locale) => {
      // 2023-05-29 to 2025-05-29 is 731 days but exactly 24 months. First a
      // resident on that visa (review224-2: no earlier resident time).
      const at = (simulationDate: string): Partial<NzFullRequest> => ({
        simulationDate,
        locale,
        firstArrival: '2023-05-29',
        residentVisa: { granted: '2023-05-29', category: 'general' },
        travelConditionsEnd: '2026-01-01',
        trips: [],
      });
      expect(
        monthsOf(
          travel(
            australianBasis,
            at('2025-05-29'),
            onArrival('2023-05-29', '2025-05-29'),
          ),
        ),
      ).toBe(24);
      expect(
        monthsOf(
          travel(
            australianBasis,
            at('2025-05-30'),
            onArrival('2023-05-29', '2025-05-30'),
          ),
        ),
      ).toBe(12);
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'does not count a grant after the application date (%s)',
    (locale) => {
      const path = travel(
        australianBasis,
        {
          simulationDate: '2027-05-29',
          locale,
          firstArrival: '2020-01-01',
          residentVisa: { granted: '2020-01-01', category: 'general' },
          travelConditionsEnd: '2027-06-01',
          trips: [],
        },
        onArrival('2027-06-01', '2027-05-29'),
      );
      expect(monthsOf(path)).toBe(12);
      expect(check(path, 'NZ-P1-3').explanation).not.toMatch(
        /24 (个月|months)；|supports 24/,
      );
    },
  );
});

// Task 224 (Codex review224-1, problem 4): with the basis of the resident
// visa unconfirmed, a result both bases give is kept. RV2.5(b) counts from
// the first day in New Zealand as a resident, no earlier than the first
// arrival on any visa (SRC-676 RV2.5; SRC-678 R5.30.1), so a first arrival
// under two years ago leaves a permanent resident visa out of reach on any
// basis and the partner or secondment provision applies (RV3.20.5, RV3.20.10).
describe('task 224: an unconfirmed basis keeps what both bases give', () => {
  // First entry and first resident visa on 2026-10-01; applying in New
  // Zealand on 2026-12-01.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2026-12-01',
    locale,
    firstArrival: '2026-10-01',
    residentVisa: { granted: '2026-10-01', category: 'general' },
    travelConditionsEnd: '2028-10-01',
    trips: [],
  });
  // A year together counts on any basis (RV3.20.5(a)(ii); review224-2).
  const variation = (variationBasis: 'partner' | 'secondment'): Travel => ({
    action: 'variation',
    variationBasis,
    currentlyInNz: true,
    nzCitizenPartnerSupportsInWriting: true,
    genuineCohabitationMonths: 12,
    employerConfirmsSecondmentAndResidence: true,
    totalSecondmentYears: 4,
    conditionsCompliedWithToDate: true,
  });
  const readings: Prv[] = [
    { ...prvReady, australianPrvBasis: undefined },
    prvReady,
    {
      ...prvReady,
      australianPrvBasis: 'on-arrival',
      australianPrvGrantedOn: '2026-10-01',
      firstAustralianPrvVisaOn: '2026-10-01',
      australianPrvVerifiedOn: '2026-12-01',
    },
    // Issued on arrival, with its dates not given.
    { ...prvReady, australianPrvBasis: 'on-arrival' },
  ];
  const text = {
    'zh-CN':
      '首次入境新西兰距今不足 730 天，无论所依据的居民签证是否凭澳大利亚身份到埠获发，首次居民入境期都未满。',
    en: 'You first arrived in New Zealand less than 730 days ago, so the period since your first day as a resident is not met, however your resident visa was issued.',
  };

  it.each(['zh-CN', 'en'] as const)(
    'gives 24 months on every basis after a first arrival under two years ago (%s)',
    (locale) => {
      for (const basis of ['partner', 'secondment'] as const)
        for (const pr of readings) {
          const longer = check(
            travel(variation(basis), req(locale), pr),
            'NZ-P1-3',
          );
          expect(longer, `${basis} ${pr.australianPrvBasis}`).toMatchObject({
            status: 'MET',
            explanation:
              locale === 'en'
                ? 'The special provision supports 24 months.'
                : '特别条款支持 24 个月。',
          });
          expect(longer.pendingDetails ?? []).not.toContain('PD-545');
        }
      const held = check(prv(readings[0], req(locale)), 'NZ-P2-1');
      expect(held).toMatchObject({
        status: 'NOT_MET',
        explanation: text[locale],
      });
      expect(held.pendingDetails ?? []).toEqual([]);
      // Two years after the first arrival the basis decides it again.
      const later = { ...req(locale), simulationDate: '2028-10-01' };
      expect(check(prv(readings[0], later), 'NZ-P2-1')).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: ['PD-545'],
      });
    },
  );
});

// Task 224 (Codex review224-1, risk): for a visa issued on arrival the
// Australian provision runs from the grant of the latest one (SRC-230 and
// SRC-677 RV3.20.1; SRC-678 R5.30.1). Without that date, or with one after
// the application date, the 12 months that can be confirmed are kept and the
// special period is noted as open (PD-545).
describe('task 224: the Australian period stays open without a usable grant date for the latest visa issued on arrival', () => {
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2027-06-01',
    trips: [],
  });
  const arrival = (granted?: string): Prv => ({
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: granted,
  });
  const ordinary = {
    'zh-CN': '在境天数支持 12 个月（RV3.5.1）。',
    en: 'Presence supports 12 months (RV3.5.1).',
  };
  const note = {
    'zh-CN':
      '按澳大利亚依据变更的 24 个月自最近一张到埠签证的获批日起算；这一日期未填或晚于递交日，特别期限能否适用待定。',
    en: "The Australian provision's 24 months run from the grant of your latest visa issued on arrival. That date is not given or is after the application date, so the special period is open.",
  };

  it.each(['zh-CN', 'en'] as const)(
    'keeps 12 months and notes the special period as open (%s)',
    (locale) => {
      for (const granted of [undefined, '2027-06-01'])
        expect(
          check(
            travel(australianBasis, req(locale), arrival(granted)),
            'NZ-P1-3',
          ),
          granted,
        ).toMatchObject({
          status: 'MET',
          explanation: `${ordinary[locale]} ${note[locale]}`,
          pendingDetails: ['PD-545'],
        });
      // Used once already, or granted within the period to someone first a
      // resident on it: nothing is open.
      for (const [t, pr, at] of [
        [
          { ...australianBasis, previouslyUsedAustralianVariation: true },
          arrival(),
          req(locale),
        ],
        [
          australianBasis,
          arrival('2026-10-01'),
          {
            ...req(locale),
            firstArrival: '2026-10-01',
            residentVisa: { granted: '2026-10-01', category: 'general' },
          },
        ],
      ] as const) {
        const longer = check(travel(t, at, pr), 'NZ-P1-3');
        expect(longer.status).toBe('MET');
        expect(longer.explanation).not.toContain(note[locale]);
        expect(longer.pendingDetails ?? []).not.toContain('PD-545');
      }
    },
  );
});

// Task 224 (Codex review224-2, problem 1): a resident visa issued on arrival
// on an Australian basis is granted on entering (SRC-678 R5.30.1), so its
// confirmed record shows the resident entry a variation needs, even with the
// questionnaire's resident visa left blank.
describe('task 224: a confirmed visa issued on arrival shows the resident entry', () => {
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2026-10-01',
    residentVisa: undefined,
    trips: [],
  });
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  const arrival: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    firstAustralianPrvVisaOn: '2026-10-01',
    australianPrvVerifiedOn: '2027-05-29',
  };

  it.each(['zh-CN', 'en'] as const)(
    'meets NZ-P1-1 from the record of the visa issued on arrival (%s)',
    (locale) => {
      const path = travel(australianBasis, req(locale), arrival);
      expect(check(path, 'NZ-P1-1')).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'A resident visa issued on arrival on an Australian basis means you entered as a resident on 2026-10-01.'
            : '凭澳大利亚身份到埠获发居民签证，即在 2026-10-01 以居民身份入境。',
        sources: [{ srcId: 'SRC-678', locator: 'R5.30.1' }],
      });
      expect(path.status).toBe('MET');
      // Without a confirmed record, the questionnaire's resident visa decides.
      expect(
        check(
          travel(australianBasis, req(locale), {
            ...arrival,
            firstAustralianPrvVisaOn: undefined,
            australianPrvVerifiedOn: undefined,
          }),
          'NZ-P1-1',
        ).status,
      ).toBe('UNKNOWN');
    },
  );
});

// Task 224 (Codex review224-2, problem 2): travel conditions can be varied
// only while the visa is valid (SRC-230 RV3.1), so NZ-P1-3 confirms no period
// while that is open, and a visa issued on arrival that lapsed is dated by
// its actual lapse (SRC-575; SRC-678 R5.30.1).
describe('task 224: no period is confirmed while the validity of the visa is open', () => {
  // Issued on arrival on 2026-10-01 (the first arrival); left on 2027-05-10
  // and applying from overseas on 2027-05-29 on secondment.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2026-10-01',
    residentVisa: { granted: '2026-10-01', category: 'general' },
    travelConditionsEnd: '2027-06-01',
    trips: [{ departed: '2027-05-10' }],
  });
  const secondment: Travel = {
    action: 'variation',
    variationBasis: 'secondment',
    employerConfirmsSecondmentAndResidence: true,
    totalSecondmentYears: 4,
    currentlyInNz: false,
    conditionsCompliedWithToDate: true,
  };
  const arrival = (record: Prv): Prv => ({
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    ...record,
  });
  // On secondment: no Australian half (task 227).
  const special = {
    'zh-CN': '特别条款支持 24 个月。',
    en: 'The special provision supports 24 months.',
  };
  // review224-3: stated as a condition.
  const conditional = {
    'zh-CN':
      '签证在递交日是否仍有效尚未确认（见「有效居民签证与旅行变更」一项）；若仍有效，特别条款支持 24 个月。',
    en: 'Whether the visa is still valid on the application date is not confirmed (see "Valid residence and variation"). If it is, the special provision supports 24 months.',
  };

  it.each(['zh-CN', 'en'] as const)(
    'leaves the 24 months open while the visa may have lapsed (%s)',
    (locale) => {
      // Verified only to 2027-05-09.
      const open = travel(
        secondment,
        req(locale),
        arrival({ australianPrvVerifiedOn: '2027-05-09' }),
      );
      expect(check(open, 'NZ-P1-2')).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      expect(check(open, 'NZ-P1-3')).toMatchObject({
        status: 'UNKNOWN',
        explanation: conditional[locale],
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      // Verified to the application date with no lapse: still valid.
      expect(
        check(
          travel(
            secondment,
            req(locale),
            arrival({ australianPrvVerifiedOn: '2027-05-29' }),
          ),
          'NZ-P1-3',
        ),
      ).toMatchObject({ status: 'MET', explanation: special[locale] });
    },
  );

  it.each(['zh-CN', 'en'] as const)(
    'dates the lapse of a visa issued on arrival by its actual lapse (%s)',
    (locale) => {
      // Its travel conditions were varied, so it lapsed on 2027-05-23.
      const lapsed = check(
        travel(
          secondment,
          req(locale),
          arrival({
            australianPrvLapsedOn: '2027-05-23',
            australianPrvVerifiedOn: '2027-05-23',
          }),
        ),
        'NZ-P1-3',
      );
      expect(lapsed).toMatchObject({
        status: 'NOT_MET',
        explanation:
          locale === 'en'
            ? 'The resident visa issued on arrival on an Australian basis ended on 2027-05-23, so its travel conditions cannot be varied for any period. A new resident visa can be granted on your next arrival on that basis.'
            : '凭澳大利亚身份到埠获发的居民签证已于 2027-05-23 失效，不能再变更旅行条件，也就没有较长或特别期限；回到新西兰时可凭澳大利亚身份另获居民签证。',
      });
    },
  );
});

// Task 224 (Codex review224-2, problem 3): RV3.5 reads the first day in New
// Zealand as a resident and the days there as a resident across visas
// (SRC-230 RV3.5, RV3.5.1; SRC-679 RV1.15.5), so the confirmed record of the
// visas issued on arrival counts, not only the questionnaire's resident visa.
describe('task 224: the 12-month variation counts across visas issued on arrival', () => {
  // A resident on arrival from 2020-01-01, away from 2021-01-01 and back on
  // a new visa issued on arrival on 2026-10-01; the questionnaire's resident
  // visa is the current one.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2026-10-01', category: 'general' },
    travelConditionsEnd: '2028-10-01',
    trips: [{ departed: '2021-01-01', returned: '2026-10-01' }],
  });
  const ordinary: Travel = {
    action: 'variation',
    variationBasis: 'ordinary',
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  const arrival: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    firstAustralianPrvVisaOn: '2020-01-01',
    australianPrvVerifiedOn: '2027-05-29',
  };

  it.each(['zh-CN', 'en'] as const)(
    'gives 12 months from the first resident day on an earlier visa (%s)',
    (locale) => {
      expect(
        check(travel(ordinary, req(locale), arrival), 'NZ-P1-3'),
      ).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'Presence supports 12 months (RV3.5.1).'
            : '在境天数支持 12 个月（RV3.5.1）。',
      });
      // Without the date of the first visa issued on arrival, an earlier one
      // could go back to the first arrival in 2020 (review224-3): open.
      expect(
        check(
          travel(ordinary, req(locale), {
            ...arrival,
            firstAustralianPrvVisaOn: undefined,
          }),
          'NZ-P1-3',
        ),
      ).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(
          locale === 'en'
            ? '"First day in New Zealand as a resident" is not given and you first arrived on 2020-01-01, so your first day as a resident may be earlier and the 12-month variation is open.'
            : '「首次以居民身份在新西兰的日期」未填，而你在 2020-01-01 已首次入境；首次居民在境日可能更早，一般 12 个月变更待定。',
        ),
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      // So too on another resident visa.
      expect(check(travel(ordinary, req(locale)), 'NZ-P1-3').status).toBe(
        'NOT_MET',
      );
    },
  );
});

// Task 224 (Codex review224-2, problem 4): days in New Zealand as a resident
// cannot exceed the days in New Zealand after the first arrival (SRC-676
// RV2.5.1; SRC-679 RV1.15.5). With too few in a portion, the presence way of
// showing commitment is unmet on any basis, so an unconfirmed basis keeps
// the 24 months a secondment gets on both (SRC-677 RV3.20.10).
describe('task 224: too few days in New Zealand leave permanent residence out of reach on any basis', () => {
  // A resident since 2020, overseas from 2025-06-01 to 2026-10-01 and in
  // New Zealand since; applying in New Zealand on 2027-05-29.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2028-10-01',
    trips: [{ departed: '2025-06-01', returned: '2026-10-01' }],
  });
  const secondment: Travel = {
    action: 'variation',
    variationBasis: 'secondment',
    employerConfirmsSecondmentAndResidence: true,
    totalSecondmentYears: 4,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  const readings: Prv[] = [
    { ...prvReady, australianPrvBasis: undefined },
    prvReady,
    {
      ...prvReady,
      australianPrvBasis: 'on-arrival',
      australianPrvGrantedOn: '2026-10-01',
      firstAustralianPrvVisaOn: '2020-01-01',
      australianPrvVerifiedOn: '2027-05-29',
    },
    // Issued on arrival, with its dates not given.
    { ...prvReady, australianPrvBasis: 'on-arrival' },
  ];

  it.each(['zh-CN', 'en'] as const)(
    'gives 24 months on every basis after a long absence (%s)',
    (locale) => {
      for (const pr of readings) {
        const longer = check(travel(secondment, req(locale), pr), 'NZ-P1-3');
        expect(longer, pr.australianPrvBasis).toMatchObject({
          status: 'MET',
          explanation:
            locale === 'en'
              ? 'The special provision supports 24 months.'
              : '特别条款支持 24 个月。',
        });
        expect(longer.pendingDetails ?? []).not.toContain('PD-545');
      }
      // Unconfirmed, or issued on arrival without dates: the days in New
      // Zealand bound the resident days.
      for (const pr of [readings[0], readings[3]]) {
        const commitment = check(prv(pr, req(locale)), 'NZ-P2-2');
        expect(commitment.status, pr.australianPrvBasis).toBe('NOT_MET');
        expect(commitment.explanation).toContain(
          locale === 'en' ? '(at most 240, at most 4)' : '（至多 240, 至多 4）',
        );
      }
      // A tax residence claim could still be met on another count, so the
      // unconfirmed basis is open again.
      expect(
        check(
          prv(
            {
              ...readings[0],
              otherCommitments: ['tax'],
              taxResidenceConfirmedForWholePeriod: true,
              treatyResidentElsewhere: false,
            },
            {
              ...req(locale),
              trips: [{ departed: '2025-08-01', returned: '2026-04-01' }],
            },
          ),
          'NZ-P2-2',
        ).status,
      ).toBe('UNKNOWN');
    },
  );
});

// Task 224 (Codex review224-2, problem 5): RV3.20.5(a)(i) needs the current
// resident visa to have been granted on the partnership with the same New
// Zealand citizen (SRC-677 RV3.20.5); one issued on arrival on an Australian
// basis was not (SRC-678 R5.30.1).
describe('task 224: a visa issued on arrival cannot use the sponsored partnership route', () => {
  // In New Zealand throughout since a first resident visa on 2026-01-01, so
  // a permanent resident visa is out of reach on any basis; 12 months from
  // presence either way.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2026-01-01',
    residentVisa: { granted: '2026-01-01', category: 'general' },
    travelConditionsEnd: '2028-01-01',
    trips: [],
  });
  const partner: Travel = {
    action: 'variation',
    variationBasis: 'partner',
    currentlyInNz: true,
    nzCitizenPartnerSupportsInWriting: true,
    sameOngoingSponsoredPartnership: true,
    genuineCohabitationMonths: 6,
    conditionsCompliedWithToDate: true,
  };
  const arrival: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-01-01',
    firstAustralianPrvVisaOn: '2026-01-01',
    australianPrvVerifiedOn: '2027-05-29',
  };
  const months = (path: ReturnType<typeof travel>) =>
    /(?:支持|supports) (\d+)/.exec(check(path, 'NZ-P1-3').explanation)?.[1];
  const note = {
    'zh-CN':
      '按公民伴侣依据，「本次居民签证凭这段伴侣关系获批」一项只适用于不是凭澳大利亚身份到埠获发的居民签证；所依据的居民签证是否这样获发尚未确认，这一项能否适用待定。',
    en: 'The route for a resident visa granted on this partnership does not cover one issued on arrival on an Australian basis. Whether yours was issued that way is not confirmed, so that route is open.',
  };

  it.each(['zh-CN', 'en'] as const)(
    'gives 24 months only where the visa can have been granted on the partnership (%s)',
    (locale) => {
      // Issued on arrival: six months together is not the year (a)(ii)
      // needs, so 12 months.
      expect(months(travel(partner, req(locale), arrival))).toBe('12');
      // A year together meets (a)(ii) on any basis.
      expect(
        months(
          travel(
            { ...partner, genuineCohabitationMonths: 12 },
            req(locale),
            arrival,
          ),
        ),
      ).toBe('24');
      // Another resident visa, granted on the partnership: 24 months.
      expect(months(travel(partner, req(locale), prvReady))).toBe('24');
      // Unconfirmed: 12 months confirmed, the route open with PD-545.
      const open = check(
        travel(partner, req(locale), {
          ...prvReady,
          australianPrvBasis: undefined,
        }),
        'NZ-P1-3',
      );
      expect(open).toMatchObject({
        status: 'MET',
        explanation: expect.stringContaining(note[locale]),
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      expect(/(?:支持|supports) (\d+)/.exec(open.explanation)?.[1]).toBe('12');
    },
  );
});

// Task 224 (Codex review224-2, risk): RV3.20.1(b)(i) sends Australian
// citizens and residents who have held a resident visa for over 24 months to
// RV3.5, RV3.10 or a permanent resident visa, without saying whether time
// before the current visa counts (SRC-230 and SRC-677 RV3.20.1; PD-545).
describe('task 224: earlier resident time leaves the Australian period open', () => {
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  // A resident on arrival from the first visa until leaving on 2026-09-01,
  // and on a new visa issued on arrival from 2026-10-01.
  const req = (
    locale: 'zh-CN' | 'en',
    first: string,
  ): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: first,
    residentVisa: { granted: '2026-10-01', category: 'general' },
    travelConditionsEnd: '2028-10-01',
    trips: [{ departed: '2026-09-01', returned: '2026-10-01' }],
  });
  const arrival = (first: string): Prv => ({
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    firstAustralianPrvVisaOn: first,
    australianPrvVerifiedOn: '2027-05-29',
  });
  const note = {
    'zh-CN':
      'RV3.20.1 写明已持有居民签证超过 24 个月者改按 RV3.5、RV3.10 或永居申请，但没有说明当前签证之前所持签证的时间是否计入；你在当前到埠签证之前已是居民（2020-01-01 起），特别期限能否适用待定。',
    en: 'RV3.20.1 sends those who have held a resident visa for over 24 months to RV3.5, RV3.10 or a permanent resident visa, without saying whether time before the current visa counts. You were a resident before your current visa issued on arrival (from 2020-01-01), so the special period is open.',
  };

  it.each(['zh-CN', 'en'] as const)(
    'keeps 12 months and notes the special period as open (%s)',
    (locale) => {
      expect(
        check(
          travel(
            australianBasis,
            req(locale, '2020-01-01'),
            arrival('2020-01-01'),
          ),
          'NZ-P1-3',
        ),
      ).toMatchObject({
        status: 'MET',
        explanation: `${
          locale === 'en'
            ? 'Presence supports 12 months (RV3.5.1).'
            : '在境天数支持 12 个月（RV3.5.1）。'
        } ${note[locale]}`,
        pendingDetails: ['PD-545'],
      });
      // First a resident under 24 months ago: 24 months on any reading.
      const recent = check(
        travel(
          australianBasis,
          req(locale, '2025-09-01'),
          arrival('2025-09-01'),
        ),
        'NZ-P1-3',
      );
      expect(recent).toMatchObject({ status: 'MET' });
      expect(recent.explanation).toMatch(/24 (个月|months)/);
      expect(recent.pendingDetails ?? []).not.toContain('PD-545');
      // Used once already: excluded on any reading, nothing open.
      const used = check(
        travel(
          { ...australianBasis, previouslyUsedAustralianVariation: true },
          req(locale, '2020-01-01'),
          arrival('2020-01-01'),
        ),
        'NZ-P1-3',
      );
      expect(used.explanation).not.toContain(note[locale]);
      expect(used.pendingDetails ?? []).not.toContain('PD-545');
    },
  );
});

// Task 224 (Codex review224-2, suggestion): issued on arrival, a first
// arrival under two years ago leaves RV2.5(b) unmet however earlier visas
// ran (SRC-676 RV2.5(a)–(b); SRC-678 R5.30.1), so NZ-P2-1 says so rather than
// leaving a prior visa open (PD-547).
describe('task 224: NZ-P2-1 states why a recent first arrival leaves it unmet', () => {
  it.each(['zh-CN', 'en'] as const)(
    'gives the reason on a confirmed visa issued on arrival (%s)',
    (locale) => {
      // First arrival 2026-10-01, latest visa issued on arrival 2026-11-01,
      // the first one not given.
      const req: Partial<NzFullRequest> = {
        simulationDate: '2026-12-01',
        locale,
        firstArrival: '2026-10-01',
        residentVisa: { granted: '2026-10-01', category: 'general' },
        trips: [{ departed: '2026-10-20', returned: '2026-11-01' }],
      };
      const held = check(
        prv(
          {
            australianPrvBasis: 'on-arrival',
            australianPrvGrantedOn: '2026-11-01',
            australianPrvVerifiedOn: '2026-12-01',
          },
          req,
        ),
        'NZ-P2-1',
      );
      expect(held).toMatchObject({
        status: 'NOT_MET',
        explanation:
          locale === 'en'
            ? 'You first arrived in New Zealand less than 730 days ago, so the period since your first day as a resident is not met, and no earlier visa can make it up.'
            : '首次入境新西兰距今不足 730 天，首次居民入境期未满；任何前一张居民签证都补不足这段时间。',
      });
      expect(held.pendingDetails ?? []).toEqual([]);
      // Two years on, an earlier visa can still count (PD-547).
      expect(
        check(
          prv(
            {
              australianPrvBasis: 'on-arrival',
              australianPrvGrantedOn: '2028-11-01',
              australianPrvVerifiedOn: '2028-12-01',
            },
            {
              ...req,
              simulationDate: '2028-12-01',
              trips: [{ departed: '2028-10-20', returned: '2028-11-01' }],
            },
          ),
          'NZ-P2-1',
        ),
      ).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-547'] });
    },
  );
});

// Task 224 (Codex review224-3, problem 1): RV3.5.1 needs 184 days in New
// Zealand as a resident in at least one of the two 12-month portions (SRC-230
// RV3.5, RV3.5.1), so a verified portion that has them decides, whatever the
// other portion's figure.
describe('task 224: one portion with enough resident days meets RV3.5.1', () => {
  // First arrived on 2026-05-01 on a visa issued on arrival, in New Zealand
  // since and verified to the application date; neither the questionnaire's
  // resident visa nor the first visa issued on arrival is given.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2026-05-01',
    residentVisa: undefined,
    trips: [],
  });
  const ordinary: Travel = {
    action: 'variation',
    variationBasis: 'ordinary',
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  const arrival: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-05-01',
    australianPrvVerifiedOn: '2027-05-29',
  };

  it.each(['zh-CN', 'en'] as const)(
    'gives 12 months from the recent portion alone (%s)',
    (locale) => {
      expect(
        check(travel(ordinary, req(locale), arrival), 'NZ-P1-3'),
      ).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'Presence supports 12 months (RV3.5.1).'
            : '在境天数支持 12 个月（RV3.5.1）。',
      });
      // Verified only to 2026-11-27: 183 verified days in the recent portion
      // (review224-5 counts them), and the days in New Zealand could still
      // reach 184.
      expect(
        check(
          travel(ordinary, req(locale), {
            ...arrival,
            australianPrvVerifiedOn: '2026-11-27',
          }),
          'NZ-P1-3',
        ).status,
      ).toBe('UNKNOWN');
      // To 2026-11-28: 184 verified days.
      expect(
        check(
          travel(ordinary, req(locale), {
            ...arrival,
            australianPrvVerifiedOn: '2026-11-28',
          }),
          'NZ-P1-3',
        ).status,
      ).toBe('MET');
    },
  );
});

// Task 224 (Codex review224-3, problem 2): RV3.5 counts the first day in New
// Zealand as a resident and the days there as a resident across visas
// (SRC-230 RV3.5; SRC-679 RV1.15.5). With the basis of the resident visa
// unconfirmed, an earlier visa issued on arrival could count, so where the
// two bases differ the 12 months are open (PD-545), not refused.
describe('task 224: an unconfirmed basis leaves the 12-month variation open where the bases differ', () => {
  // First arrived in 2020, overseas from 2021-01-01 and back on 2026-10-01;
  // the questionnaire's resident visa is the current one.
  const req = (
    locale: 'zh-CN' | 'en',
    firstArrival = '2020-01-01',
  ): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival,
    residentVisa: { granted: '2026-10-01', category: 'general' },
    travelConditionsEnd: '2028-10-01',
    trips: [{ departed: '2021-01-01', returned: '2026-10-01' }],
  });
  const ordinary: Travel = {
    action: 'variation',
    variationBasis: 'ordinary',
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  const unconfirmed: Prv = { ...prvReady, australianPrvBasis: undefined };
  const note = {
    'zh-CN':
      '一般 12 个月变更按首次居民在境日和跨签证的居民在境日判断；所依据的居民签证是否凭澳大利亚身份到埠获发尚未确认，可计入的居民时间因此待定。',
    en: 'The 12-month variation counts the first day as a resident and the days as a resident across visas. Whether your resident visa was issued on arrival on an Australian basis is not confirmed, so the resident time that counts is open.',
  };

  it.each(['zh-CN', 'en'] as const)(
    'leaves it open, with PD-545, only where the bases differ (%s)',
    (locale) => {
      expect(
        check(travel(ordinary, req(locale), unconfirmed), 'NZ-P1-3'),
      ).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(note[locale]),
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      // Another resident visa: under 12 months as a resident.
      expect(check(travel(ordinary, req(locale)), 'NZ-P1-3').status).toBe(
        'NOT_MET',
      );
      // Issued on arrival, first in 2020: 12 months.
      expect(
        check(
          travel(ordinary, req(locale), {
            ...prvReady,
            australianPrvBasis: 'on-arrival',
            australianPrvGrantedOn: '2026-10-01',
            firstAustralianPrvVisaOn: '2020-01-01',
            australianPrvVerifiedOn: '2027-05-29',
          }),
          'NZ-P1-3',
        ).status,
      ).toBe('MET');
      // First arrived on the current visa: under 12 months on either basis.
      const same = check(
        travel(
          ordinary,
          { ...req(locale, '2026-10-01'), trips: [] },
          unconfirmed,
        ),
        'NZ-P1-3',
      );
      expect(same.status).toBe('NOT_MET');
      expect(same.explanation).not.toContain(note[locale]);
      expect(same.pendingDetails ?? []).not.toContain('PD-545');
    },
  );
});

// Task 224 (Codex review224-3, problem 3): without the date of the first
// visa issued on arrival, an unrecorded earlier one could go back to the
// first arrival (SRC-678 R5.30.1), so RV3.20.1(b)(i) leaves the special
// period open there too (SRC-230 and SRC-677 RV3.20.1; PD-545).
describe('task 224: an undated first visa issued on arrival leaves the Australian period open', () => {
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  // First arrived in 2020; left on 2026-09-01 and back on 2026-10-01 on the
  // current visa issued on arrival, verified to the application date.
  const req = (
    locale: 'zh-CN' | 'en',
    granted = '2026-10-01',
  ): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted, category: 'general' },
    travelConditionsEnd: '2028-10-01',
    trips: [{ departed: '2026-09-01', returned: '2026-10-01' }],
  });
  const arrival: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    australianPrvVerifiedOn: '2027-05-29',
  };
  const possible = {
    'zh-CN':
      'RV3.20.1 写明已持有居民签证超过 24 个月者改按 RV3.5、RV3.10 或永居申请；「首次以居民身份在新西兰的日期」未填，而你在 2020-01-01 已首次入境，当前到埠签证之前可能已是居民，特别期限能否适用待定。',
    en: 'RV3.20.1 sends those who have held a resident visa for over 24 months to RV3.5, RV3.10 or a permanent resident visa. "First day in New Zealand as a resident" is not given and you first arrived on 2020-01-01, so you may have been a resident before your current visa and the special period is open.',
  };

  it.each(['zh-CN', 'en'] as const)(
    'does not confirm 24 months while earlier residence is possible (%s)',
    (locale) => {
      const open = check(
        travel(australianBasis, req(locale), arrival),
        'NZ-P1-3',
      );
      expect(open).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(possible[locale]),
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      // A resident since 2020 on the questionnaire's visa: 12 months, the
      // special period open (review224-2).
      const resident = check(
        travel(australianBasis, req(locale, '2020-01-01'), arrival),
        'NZ-P1-3',
      );
      expect(resident).toMatchObject({
        status: 'MET',
        pendingDetails: ['PD-545'],
      });
      expect(resident.explanation).toMatch(/12 (个月|months)/);
      // The first visa issued on arrival dated as the current one: 24 months.
      const dated = check(
        travel(australianBasis, req(locale), {
          ...arrival,
          firstAustralianPrvVisaOn: '2026-10-01',
        }),
        'NZ-P1-3',
      );
      expect(dated.status).toBe('MET');
      expect(dated.explanation).toMatch(/24 (个月|months)/);
      expect(dated.pendingDetails ?? []).not.toContain('PD-545');
    },
  );
});

// Task 224 (Codex review224-3, risk): a visa issued on arrival that lapsed
// before the application is not the current one; the next was issued on
// return (SRC-678 R5.30.1; SRC-575), so its grant cannot start RV3.20.1's 24
// months, and without the new grant the special period stays open (PD-545).
describe('task 224: a lapsed visa issued on arrival does not start the Australian period', () => {
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  // Issued on arrival on 2026-01-01, lapsed on leaving on 2026-09-01, back
  // on 2026-10-01; the new grant is not entered.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2026-01-01',
    residentVisa: { granted: '2026-01-01', category: 'general' },
    travelConditionsEnd: '2028-01-01',
    trips: [{ departed: '2026-09-01', returned: '2026-10-01' }],
  });
  const lapsed: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-01-01',
    firstAustralianPrvVisaOn: '2026-01-01',
    australianPrvLapsedOn: '2026-09-01',
    australianPrvVerifiedOn: '2026-09-01',
  };

  it.each(['zh-CN', 'en'] as const)(
    'keeps 12 months and the special period open until the new grant is given (%s)',
    (locale) => {
      expect(
        check(travel(australianBasis, req(locale), lapsed), 'NZ-P1-3'),
      ).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? "Presence supports 12 months (RV3.5.1). The Australian provision's 24 months run from the grant of your latest visa issued on arrival. The visa you entered ended on 2026-09-01; if a new one was issued when you came back, its grant is not given, so the special period is open."
            : '在境天数支持 12 个月（RV3.5.1）。 按澳大利亚依据变更的 24 个月自最近一张到埠签证的获批日起算；所填的到埠签证已于 2026-09-01 失效，若返境时另获新签，其获批日未填，特别期限能否适用待定。',
        pendingDetails: ['PD-545'],
      });
      // With the new grant entered and verified: 24 months from it.
      const current = check(
        travel(australianBasis, req(locale), {
          ...lapsed,
          australianPrvGrantedOn: '2026-10-01',
          australianPrvLapsedOn: undefined,
          australianPrvVerifiedOn: '2027-05-29',
        }),
        'NZ-P1-3',
      );
      expect(current.status).toBe('MET');
      expect(current.explanation).toMatch(/24 (个月|months)/);
      expect(current.pendingDetails ?? []).not.toContain('PD-545');
    },
  );
});

// Task 224 (Codex review224-3, suggestion): while the visa's validity is
// open (SRC-230 RV3.1), NZ-P1-3 states a period only as a condition.
describe('task 224: NZ-P1-3 states a period as a condition while validity is open', () => {
  // A resident since 2020 on a visa issued on arrival, verified only to
  // 2027-05-09; overseas since 2027-05-10, applying on 2027-05-29.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2028-01-01',
    trips: [{ departed: '2027-05-10' }],
  });
  const arrival: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2020-01-01',
    firstAustralianPrvVisaOn: '2020-01-01',
    australianPrvVerifiedOn: '2027-05-09',
  };

  it.each(['zh-CN', 'en'] as const)(
    'puts the open validity before the 12 months (%s)',
    (locale) => {
      expect(
        check(
          travel(
            {
              action: 'variation',
              variationBasis: 'ordinary',
              currentlyInNz: false,
              conditionsCompliedWithToDate: true,
            },
            req(locale),
            arrival,
          ),
          'NZ-P1-3',
        ),
      ).toMatchObject({
        status: 'UNKNOWN',
        explanation:
          locale === 'en'
            ? 'Whether the visa is still valid on the application date is not confirmed (see "Valid residence and variation"). If it is, presence supports 12 months (RV3.5.1).'
            : '签证在递交日是否仍有效尚未确认（见「有效居民签证与旅行变更」一项）；若仍有效，在境天数支持 12 个月（RV3.5.1）。',
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
    },
  );
});

// Task 224 (Codex review224-4, risk 3): RV3.5 is written in calendar months
// (SRC-230 RV3.5, RV3.5.1); Visa Pak 588 counts 365 days only for PRV
// applications under RV2 (SRC-073 Visa Pak 588 p1). So the first day as a
// resident must be 12 calendar months back, across a leap day too.
describe('task 224: the 12-month variation counts calendar months', () => {
  const ordinary: Travel = {
    action: 'variation',
    variationBasis: 'ordinary',
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  // First a resident on 2027-03-01 and in New Zealand since.
  const at = (
    simulationDate: string,
    locale: 'zh-CN' | 'en',
  ): Partial<NzFullRequest> => ({
    simulationDate,
    locale,
    firstArrival: '2027-03-01',
    residentVisa: { granted: '2027-03-01', category: 'general' },
    travelConditionsEnd: '2029-03-01',
    trips: [],
  });

  it.each(['zh-CN', 'en'] as const)(
    'gives 12 months only from the same day a year on (%s)',
    (locale) => {
      // 2027-03-01 to 2028-02-29 is 365 days but under 12 months.
      expect(
        check(travel(ordinary, at('2028-02-29', locale)), 'NZ-P1-3').status,
      ).toBe('NOT_MET');
      expect(
        check(travel(ordinary, at('2028-03-01', locale)), 'NZ-P1-3'),
      ).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'Presence supports 12 months (RV3.5.1).'
            : '在境天数支持 12 个月（RV3.5.1）。',
      });
    },
  );
});

// Task 224 (Codex review224-4, problem 1): RV3.5.1 counts the days in New
// Zealand as a resident in a portion (SRC-230 RV3.5.1; SRC-679 RV1.15.5); the
// verified days on the current visa issued on arrival count even where the
// portion starts before its grant.
describe('task 224: verified days from the current grant count in a portion that starts before it', () => {
  // A resident from 2020 on another resident visa, which lapsed after
  // leaving in 2021; back on 2026-10-01 on a visa issued on arrival, verified
  // to the application date, the first visa issued on arrival not given.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2022-01-01',
    trips: [{ departed: '2021-01-01', returned: '2026-10-01' }],
  });
  const ordinary: Travel = {
    action: 'variation',
    variationBasis: 'ordinary',
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  const arrival: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    australianPrvVerifiedOn: '2027-05-29',
  };

  it.each(['zh-CN', 'en'] as const)(
    'gives 12 months from the 240 verified days (%s)',
    (locale) => {
      expect(
        check(travel(ordinary, req(locale), arrival), 'NZ-P1-3'),
      ).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'Presence supports 12 months (RV3.5.1).'
            : '在境天数支持 12 个月（RV3.5.1）。',
      });
      // Verified only to 2027-01-31: under 184 days known in the portion,
      // and the days in New Zealand could still reach it.
      expect(
        check(
          travel(ordinary, req(locale), {
            ...arrival,
            australianPrvVerifiedOn: '2027-01-31',
          }),
          'NZ-P1-3',
        ).status,
      ).toBe('UNKNOWN');
    },
  );
});

// Task 224 (Codex review224-4, suggestion): where NZ-P1-3 is open because the
// first day as a resident is not confirmed (an undated first visa issued on
// arrival, SRC-678 R5.30.1), it says why the 12 months are open too (SRC-230
// RV3.5), not only the special period.
describe('task 224: NZ-P1-3 says why the 12 months are open with the special period', () => {
  it.each(['zh-CN', 'en'] as const)('explains both periods (%s)', (locale) => {
    const open = check(
      travel(
        {
          action: 'variation',
          variationBasis: 'australian',
          previouslyUsedAustralianVariation: false,
          currentlyInNz: true,
          conditionsCompliedWithToDate: true,
        },
        {
          simulationDate: '2027-05-29',
          locale,
          firstArrival: '2020-01-01',
          residentVisa: { granted: '2026-10-01', category: 'general' },
          travelConditionsEnd: '2028-10-01',
          trips: [{ departed: '2026-09-01', returned: '2026-10-01' }],
        },
        {
          ...prvReady,
          australianPrvBasis: 'on-arrival',
          australianPrvGrantedOn: '2026-10-01',
          australianPrvVerifiedOn: '2027-05-29',
        },
      ),
      'NZ-P1-3',
    );
    expect(open.status).toBe('UNKNOWN');
    expect(open.explanation).toContain(
      locale === 'en'
        ? '"First day in New Zealand as a resident" is not given and you first arrived on 2020-01-01, so your first day as a resident may be earlier and the 12-month variation is open.'
        : '「首次以居民身份在新西兰的日期」未填，而你在 2020-01-01 已首次入境；首次居民在境日可能更早，一般 12 个月变更待定。',
    );
    expect(open.explanation).toContain(
      locale === 'en'
        ? 'so you may have been a resident before your current visa and the special period is open.'
        : '当前到埠签证之前可能已是居民，特别期限能否适用待定。',
    );
    expect(open.pendingDetails).toContain('PD-545');
  });
});

// Task 224 (Codex review224-4, risk 1): a visa issued on arrival ends on
// leaving unless its travel conditions were varied (SRC-575), and a new one
// is issued on return (SRC-678 R5.30.1). Left and back after the last
// verified day, the recorded grant may not be the current one, so RV3.20.1
// (SRC-230 and SRC-677) leaves the special period open (PD-545).
describe('task 224: an unverified departure and return leave the Australian period open', () => {
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  // Issued on arrival on 2025-01-01, verified to 2026-08-31; left on
  // 2026-09-01 and back on 2026-10-01.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2025-01-01',
    residentVisa: { granted: '2025-01-01', category: 'general' },
    travelConditionsEnd: '2028-01-01',
    trips: [{ departed: '2026-09-01', returned: '2026-10-01' }],
  });
  const recorded: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2025-01-01',
    firstAustralianPrvVisaOn: '2025-01-01',
    australianPrvVerifiedOn: '2026-08-31',
  };

  it.each(['zh-CN', 'en'] as const)(
    'keeps 12 months and says why the special period is open (%s)',
    (locale) => {
      expect(
        check(travel(australianBasis, req(locale), recorded), 'NZ-P1-3'),
      ).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? "Presence supports 12 months (RV3.5.1). The Australian provision's 24 months run from the grant of your latest visa issued on arrival. The visa you entered is verified only to 2026-08-31, and you were overseas after that, coming back on 2026-10-01, so it may have ended in between and a new one been issued on return; the special period is open."
            : '在境天数支持 12 个月（RV3.5.1）。 按澳大利亚依据变更的 24 个月自最近一张到埠签证的获批日起算；所填的到埠签证只核实到 2026-08-31，此后曾在境外，直到 2026-10-01 返境，可能已在此期间失效、返境时另获新签，特别期限能否适用待定。',
        pendingDetails: ['PD-545'],
      });
      // Verified past the return, the same visa holds: past its 24 months.
      const held = check(
        travel(australianBasis, req(locale), {
          ...recorded,
          australianPrvVerifiedOn: '2027-05-29',
        }),
        'NZ-P1-3',
      );
      expect(held.status).toBe('MET');
      expect(held.pendingDetails ?? []).not.toContain('PD-545');
    },
  );
});

// Task 224 (Codex review224-4, risk 2): with the basis unconfirmed, a partner
// variation is read on both bases together. On another resident visa the
// holder already qualifies for a permanent resident visa; issued on arrival,
// the sponsored partnership route is not open (SRC-677 RV3.20.5; SRC-678
// R5.30.1). Both readings give 12 months, so no PD-545.
describe('task 224: an unconfirmed basis lists PD-545 only where the two readings differ', () => {
  // In New Zealand throughout since 2020; written support, the sponsored
  // partnership ongoing, six months living together.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2028-01-01',
    trips: [],
  });
  const partner: Travel = {
    action: 'variation',
    variationBasis: 'partner',
    currentlyInNz: true,
    nzCitizenPartnerSupportsInWriting: true,
    sameOngoingSponsoredPartnership: true,
    genuineCohabitationMonths: 6,
    conditionsCompliedWithToDate: true,
  };
  const unconfirmed: Prv = { ...prvReady, australianPrvBasis: undefined };
  const note = {
    'zh-CN':
      '按公民伴侣或外派依据变更，须不符合永久居民签证条件；所依据的居民签证是否凭澳大利亚身份到埠获发尚未确认，是否符合永居条件待定。',
    en: 'The partner and secondment provisions need you not to qualify for a permanent resident visa. Whether your resident visa was issued on arrival on an Australian basis is not confirmed, so this is open.',
  };

  it.each(['zh-CN', 'en'] as const)(
    'gives 12 months without PD-545 where both readings do (%s)',
    (locale) => {
      const same = check(travel(partner, req(locale), unconfirmed), 'NZ-P1-3');
      expect(same).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'Presence supports 12 months (RV3.5.1).'
            : '在境天数支持 12 个月（RV3.5.1）。',
      });
      expect(same.pendingDetails ?? []).not.toContain('PD-545');
      // A year together counts on any basis, so issued on arrival the
      // provision could give 24 months: the readings differ.
      const differ = check(
        travel(
          { ...partner, genuineCohabitationMonths: 12 },
          req(locale),
          unconfirmed,
        ),
        'NZ-P1-3',
      );
      expect(differ).toMatchObject({
        status: 'MET',
        explanation: expect.stringContaining(note[locale]),
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
    },
  );
});

// Task 224 (review224-4, coordinator addition): the RV4 re-application can
// rest on a 12-month variation available at expiry (SRC-230 RV4.10), read
// under RV3.5 in calendar months as a variation is (SRC-230 RV3.5, RV3.5.1;
// Visa Pak 588 counts days only for RV2), so the two paths agree across a
// leap day.
describe('task 224: the 12-month variation at expiry counts calendar months for RV4', () => {
  // First a resident on 2023-03-01; overseas from 2024-02-20 until
  // 2024-06-01, when the travel conditions ended, so the visa lapsed the day
  // after; applying again on 2024-07-01.
  const req = (
    locale: 'zh-CN' | 'en',
    travelConditionsEnd: string,
  ): Partial<NzFullRequest> => ({
    simulationDate: '2024-07-01',
    locale,
    firstArrival: '2023-03-01',
    residentVisa: { granted: '2023-03-01', category: 'general' },
    travelConditionsEnd,
    trips: [{ departed: '2024-02-20', returned: '2024-06-01' }],
  });
  const again: Travel = {
    action: 'subsequent',
    variationBasis: 'ordinary',
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
    atExpiry: {
      conditionsCompliedWith: true,
      noEntryRestrictions: true,
      eligibleForPrv: false,
    },
  };

  it.each(['zh-CN', 'en'] as const)(
    'needs 12 calendar months as a resident at the lapse (%s)',
    (locale) => {
      // Lapsed on 2024-02-29: 365 days but under 12 months as a resident.
      expect(
        check(travel(again, req(locale, '2024-02-28')), 'NZ-P1-4').status,
      ).toBe('NOT_MET');
      // Lapsed on 2024-03-01: 12 months.
      expect(
        check(travel(again, req(locale, '2024-02-29')), 'NZ-P1-4').status,
      ).toBe('MET');
    },
  );
});

// Task 224 (Codex review224-5, problem 1): RV3.5.1 needs 184 days in New
// Zealand as a resident in one of the two portions (SRC-230 RV3.5.1; SRC-679
// RV1.15.5); the verified days count even where the portion runs past the
// last verified day.
describe('task 224: verified days count in a portion that runs past the verified day', () => {
  // A resident from 2020 on another resident visa, lapsed after leaving in
  // 2021; back on 2026-10-01 on a visa issued on arrival, verified only to
  // 2027-04-30.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2022-01-01',
    trips: [{ departed: '2021-01-01', returned: '2026-10-01' }],
  });
  const ordinary: Travel = {
    action: 'variation',
    variationBasis: 'ordinary',
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  const arrival = (verified: string): Prv => ({
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    australianPrvVerifiedOn: verified,
  });

  it.each(['zh-CN', 'en'] as const)(
    'gives 12 months from 212 verified days (%s)',
    (locale) => {
      // 2026-10-01 to 2027-04-30: 212 verified days.
      expect(
        check(travel(ordinary, req(locale), arrival('2027-04-30')), 'NZ-P1-3'),
      ).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'Presence supports 12 months (RV3.5.1).'
            : '在境天数支持 12 个月（RV3.5.1）。',
      });
      // Verified only to 2027-03-31: 182 days, and the rest could still reach
      // 184.
      expect(
        check(travel(ordinary, req(locale), arrival('2027-03-31')), 'NZ-P1-3')
          .status,
      ).toBe('UNKNOWN');
    },
  );
});

// Task 224 (Codex review224-5, problem 2): an entered actual lapse with the
// holder overseas since settles that the visa issued on arrival can no
// longer be varied (SRC-230 RV3.1; SRC-575), even without a verified date: a
// new one is issued only on arrival (SRC-678 R5.30.1).
describe('task 224: an entered lapse with the holder away since settles the validity', () => {
  // Issued on arrival on 2026-10-01; left on 2027-05-10, when it lapsed,
  // and still overseas on 2027-05-29; no verified date.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2026-10-01',
    residentVisa: { granted: '2026-10-01', category: 'general' },
    travelConditionsEnd: '2028-10-01',
    trips: [{ departed: '2027-05-10' }],
  });
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: false,
    conditionsCompliedWithToDate: true,
  };
  const lapsed: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    firstAustralianPrvVisaOn: '2026-10-01',
    australianPrvLapsedOn: '2027-05-10',
  };

  it.each(['zh-CN', 'en'] as const)(
    'refuses the variation without claiming a return (%s)',
    (locale) => {
      const path = travel(australianBasis, req(locale), lapsed);
      expect(check(path, 'NZ-P1-2').status).toBe('NOT_MET');
      expect(check(path, 'NZ-P1-3')).toMatchObject({
        status: 'NOT_MET',
        explanation:
          locale === 'en'
            ? 'The resident visa issued on arrival on an Australian basis ended on 2027-05-10, so its travel conditions cannot be varied for any period. A new resident visa can be granted on your next arrival on that basis.'
            : '凭澳大利亚身份到埠获发的居民签证已于 2027-05-10 失效，不能再变更旅行条件，也就没有较长或特别期限；回到新西兰时可凭澳大利亚身份另获居民签证。',
      });
      // Back in New Zealand since 2027-05-20: a new visa on arrival.
      expect(
        check(
          travel(
            { ...australianBasis, currentlyInNz: true },
            {
              ...req(locale),
              trips: [{ departed: '2027-05-10', returned: '2027-05-20' }],
            },
            lapsed,
          ),
          'NZ-P1-2',
        ).status,
      ).toBe('MET');
    },
  );
});

// Task 224 (Codex review224-5, risk): verified only to a day while overseas,
// the visa issued on arrival may have ended before the return (SRC-575) and a
// new one been issued then (SRC-678 R5.30.1), so RV3.20.1 (SRC-230 and
// SRC-677) leaves the special period open (PD-545) rather than counting from
// the old grant.
describe('task 224: a verified day inside an overseas trip leaves the Australian period open', () => {
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  // Issued on arrival on 2025-01-01; left on 2026-08-20, verified to
  // 2026-09-05 while away, back on 2026-10-01.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2025-01-01',
    residentVisa: { granted: '2025-01-01', category: 'general' },
    travelConditionsEnd: '2028-01-01',
    trips: [{ departed: '2026-08-20', returned: '2026-10-01' }],
  });
  const recorded = (verified: string): Prv => ({
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2025-01-01',
    firstAustralianPrvVisaOn: '2025-01-01',
    australianPrvVerifiedOn: verified,
  });

  it.each(['zh-CN', 'en'] as const)(
    'keeps 12 months and says why the special period is open (%s)',
    (locale) => {
      expect(
        check(
          travel(australianBasis, req(locale), recorded('2026-09-05')),
          'NZ-P1-3',
        ),
      ).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? "Presence supports 12 months (RV3.5.1). The Australian provision's 24 months run from the grant of your latest visa issued on arrival. The visa you entered is verified only to 2026-09-05, and you were overseas after that, coming back on 2026-10-01, so it may have ended in between and a new one been issued on return; the special period is open."
            : '在境天数支持 12 个月（RV3.5.1）。 按澳大利亚依据变更的 24 个月自最近一张到埠签证的获批日起算；所填的到埠签证只核实到 2026-09-05，此后曾在境外，直到 2026-10-01 返境，可能已在此期间失效、返境时另获新签，特别期限能否适用待定。',
        pendingDetails: ['PD-545'],
      });
      // Verified past the return: the same visa, past its 24 months.
      const held = check(
        travel(australianBasis, req(locale), recorded('2026-10-15')),
        'NZ-P1-3',
      );
      expect(held.status).toBe('MET');
      expect(held.pendingDetails ?? []).not.toContain('PD-545');
    },
  );
});

// Task 224 (Gemini review224-6, problem): with neither the first day in New
// Zealand as a resident nor the first arrival given, how early residence
// began is unknown, not the current grant (SRC-678 R5.30.1). So neither
// RV3.20.1's special period (SRC-230 and SRC-677; PD-545) nor RV3.5's first
// day (SRC-230 RV3.5) is decided from the current visa alone.
describe('task 224: an unknown first arrival leaves earlier residence open', () => {
  // Back on 2026-10-01 on a visa issued on arrival, verified to date; the
  // first arrival, the questionnaire's resident visa and the first day as a
  // resident are not given.
  const req = (
    locale: 'zh-CN' | 'en',
    over: Partial<NzFullRequest> = {},
  ): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: undefined,
    residentVisa: undefined,
    trips: [{ departed: '2026-09-01', returned: '2026-10-01' }],
    ...over,
  });
  const arrival: Prv = {
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    australianPrvGrantedOn: '2026-10-01',
    australianPrvVerifiedOn: '2027-05-29',
  };
  const variation = (variationBasis: 'australian' | 'ordinary'): Travel => ({
    action: 'variation',
    variationBasis,
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  });
  const notes = {
    'zh-CN': [
      '「首次以居民身份在新西兰的日期」和首次入境日都未填；首次居民在境日可能更早，一般 12 个月变更待定。',
      'RV3.20.1 写明已持有居民签证超过 24 个月者改按 RV3.5、RV3.10 或永居申请；「首次以居民身份在新西兰的日期」和首次入境日都未填，当前到埠签证之前可能已是居民，特别期限能否适用待定。',
    ],
    en: [
      'Neither "First day in New Zealand as a resident" nor your first arrival is given, so your first day as a resident may be earlier and the 12-month variation is open.',
      'RV3.20.1 sends those who have held a resident visa for over 24 months to RV3.5, RV3.10 or a permanent resident visa. Neither "First day in New Zealand as a resident" nor your first arrival is given, so you may have been a resident before your current visa and the special period is open.',
    ],
  };

  it.each(['zh-CN', 'en'] as const)(
    'confirms neither period from the current visa alone (%s)',
    (locale) => {
      const special = check(
        travel(variation('australian'), req(locale), arrival),
        'NZ-P1-3',
      );
      expect(special).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      for (const note of notes[locale])
        expect(special.explanation).toContain(note);
      expect(
        check(travel(variation('ordinary'), req(locale), arrival), 'NZ-P1-3'),
      ).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining(notes[locale][0]),
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      // Unconfirmed basis, the questionnaire's resident visa being the
      // current one: the 12 months are open too.
      expect(
        check(
          travel(
            variation('ordinary'),
            req(locale, {
              residentVisa: { granted: '2026-10-01', category: 'general' },
              travelConditionsEnd: '2028-10-01',
              trips: [{ departed: '2021-01-01', returned: '2026-10-01' }],
            }),
            { ...prvReady, australianPrvBasis: undefined },
          ),
          'NZ-P1-3',
        ),
      ).toMatchObject({
        status: 'UNKNOWN',
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      // First arrived on the current visa: 24 months.
      const first = check(
        travel(
          variation('australian'),
          req(locale, { firstArrival: '2026-10-01', trips: [] }),
          arrival,
        ),
        'NZ-P1-3',
      );
      expect(first.status).toBe('MET');
      expect(first.explanation).toMatch(/24 (个月|months)/);
      expect(first.pendingDetails ?? []).not.toContain('PD-545');
    },
  );
});

// Task 224 (Gemini review224-6, risk 1): the record of a visa issued on
// arrival runs from its grant, so a verified day left from an earlier visa
// says nothing of the current one, a verified day without a grant is no
// start, and a grant after the application date is not the current visa
// (SRC-230 and SRC-677 RV3.20.1; SRC-678 R5.30.1).
describe('task 224: RV3.20.1 reads the verified day and grant of the current visa only', () => {
  const australianBasis: Travel = {
    action: 'variation',
    variationBasis: 'australian',
    previouslyUsedAustralianVariation: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };
  // First a resident on 2026-01-01; overseas from 2026-08-20, back on
  // 2026-10-01 on a new visa issued on arrival.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2026-01-01',
    residentVisa: { granted: '2026-01-01', category: 'general' },
    travelConditionsEnd: '2028-01-01',
    trips: [{ departed: '2026-08-20', returned: '2026-10-01' }],
  });
  const record = (over: Prv): Prv => ({
    ...prvReady,
    australianPrvBasis: 'on-arrival',
    firstAustralianPrvVisaOn: '2026-01-01',
    ...over,
  });
  const blank = {
    'zh-CN':
      '按澳大利亚依据变更的 24 个月自最近一张到埠签证的获批日起算；这一日期未填或晚于递交日，特别期限能否适用待定。',
    en: "The Australian provision's 24 months run from the grant of your latest visa issued on arrival. That date is not given or is after the application date, so the special period is open.",
  };

  it.each(['zh-CN', 'en'] as const)(
    'ignores a verified day from before the grant and a future grant (%s)',
    (locale) => {
      // The new grant entered, the old verified day left: 24 months.
      const stale = check(
        travel(
          australianBasis,
          req(locale),
          record({
            australianPrvGrantedOn: '2026-10-01',
            australianPrvVerifiedOn: '2026-08-31',
          }),
        ),
        'NZ-P1-3',
      );
      expect(stale).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'The special provision supports 24 months; the Australian period runs from the current resident visa grant.'
            : '特别条款支持 24 个月，澳洲条款从当前居民签获批日起算。',
      });
      expect(stale.pendingDetails ?? []).not.toContain('PD-545');
      // A verified day without a grant: the grant is what is missing.
      expect(
        check(
          travel(
            australianBasis,
            req(locale),
            record({ australianPrvVerifiedOn: '2026-08-31' }),
          ),
          'NZ-P1-3',
        ),
      ).toMatchObject({
        explanation: expect.stringContaining(blank[locale]),
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
      // A grant after the application date, from an older link, with a
      // resident from 2020: only the grant is noted as open.
      const future = check(
        travel(
          australianBasis,
          {
            ...req(locale),
            firstArrival: '2020-01-01',
            residentVisa: { granted: '2020-01-01', category: 'general' },
            trips: [],
          },
          record({
            firstAustralianPrvVisaOn: '2020-01-01',
            australianPrvGrantedOn: '2027-06-01',
            australianPrvVerifiedOn: '2027-05-29',
          }),
        ),
        'NZ-P1-3',
      );
      expect(future.explanation).toContain(blank[locale]);
      expect(future.explanation).not.toContain('RV3.20.1');
    },
  );
});

// Task 224 (Gemini review224-6, risk 2): leaving on the day the visa issued
// on arrival lapsed and applying from overseas that same day, it can no
// longer be varied (SRC-230 RV3.1; SRC-575), as on any later day.
describe('task 224: a lapse on the day of leaving settles the validity that day', () => {
  it.each(['zh-CN', 'en'] as const)(
    'refuses the variation on the day of leaving (%s)',
    (locale) => {
      for (const simulationDate of ['2027-05-10', '2027-05-11']) {
        const path = travel(
          {
            action: 'variation',
            variationBasis: 'australian',
            previouslyUsedAustralianVariation: false,
            currentlyInNz: false,
            conditionsCompliedWithToDate: true,
          },
          {
            simulationDate,
            locale,
            firstArrival: '2026-10-01',
            residentVisa: { granted: '2026-10-01', category: 'general' },
            travelConditionsEnd: '2028-10-01',
            trips: [{ departed: '2027-05-10' }],
          },
          {
            ...prvReady,
            australianPrvBasis: 'on-arrival',
            australianPrvGrantedOn: '2026-10-01',
            firstAustralianPrvVisaOn: '2026-10-01',
            australianPrvLapsedOn: '2027-05-10',
          },
        );
        expect(check(path, 'NZ-P1-2').status, simulationDate).toBe('NOT_MET');
        expect(check(path, 'NZ-P1-3').status, simulationDate).toBe('NOT_MET');
      }
    },
  );
});

// Task 224 (Gemini review224-6, risk 3): RV3.5.1 counts the days in New
// Zealand as a resident in a portion across visas (SRC-230 RV3.5.1; SRC-679
// RV1.15.5), so the days on an earlier resident visa and the verified days on
// the current visa issued on arrival add up where they do not overlap.
describe('task 224: a portion adds the days on two successive visas', () => {
  // A resident from 2020; that visa lapsed on leaving on 2026-07-01 after its
  // travel conditions ended; back on 2026-12-15 on a visa issued on arrival,
  // verified to date. In the recent portion: 34 + 165 = 199 days.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2026-06-01',
    trips: [
      { departed: '2025-06-15', returned: '2026-05-15' },
      { departed: '2026-07-01', returned: '2026-12-15' },
    ],
  });
  const ordinary: Travel = {
    action: 'variation',
    variationBasis: 'ordinary',
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };

  it.each(['zh-CN', 'en'] as const)(
    'gives 12 months from the days on both visas (%s)',
    (locale) => {
      expect(
        check(
          travel(ordinary, req(locale), {
            ...prvReady,
            australianPrvBasis: 'on-arrival',
            australianPrvGrantedOn: '2026-12-15',
            australianPrvVerifiedOn: '2027-05-29',
          }),
          'NZ-P1-3',
        ),
      ).toMatchObject({
        status: 'MET',
        explanation:
          locale === 'en'
            ? 'Presence supports 12 months (RV3.5.1).'
            : '在境天数支持 12 个月（RV3.5.1）。',
      });
    },
  );
});

// Task 224 (Gemini review224-6, risk 4): with the basis unconfirmed and
// another answer missing, both readings of a partner variation are open; the
// basis still decides part of permanent residence (SRC-676 RV2.5; SRC-677
// RV3.20.5), so PD-545 is listed where the period turns on it.
describe('task 224: both readings open still list PD-545 where the basis decides part of it', () => {
  it.each(['zh-CN', 'en'] as const)(
    'lists PD-545 with the deportation answer missing too (%s)',
    (locale) => {
      const longer = check(
        travel(
          {
            action: 'variation',
            variationBasis: 'partner',
            currentlyInNz: true,
            nzCitizenPartnerSupportsInWriting: true,
            genuineCohabitationMonths: 18,
            conditionsCompliedWithToDate: true,
          },
          {
            simulationDate: '2027-05-29',
            locale,
            firstArrival: '2020-01-01',
            residentVisa: { granted: '2020-01-01', category: 'general' },
            travelConditionsEnd: '2028-01-01',
            trips: [],
          },
          {
            ...prvReady,
            australianPrvBasis: undefined,
            deportationLiability: undefined,
          },
        ),
        'NZ-P1-3',
      );
      expect(longer).toMatchObject({
        status: 'MET',
        explanation: expect.stringContaining(
          locale === 'en'
            ? 'The partner and secondment provisions need you not to qualify for a permanent resident visa. Whether your resident visa was issued on arrival on an Australian basis is not confirmed, so this is open.'
            : '按公民伴侣或外派依据变更，须不符合永久居民签证条件；所依据的居民签证是否凭澳大利亚身份到埠获发尚未确认，是否符合永居条件待定。',
        ),
        pendingDetails: expect.arrayContaining(['PD-545']),
      });
    },
  );
});

// Task 224 (Gemini review224-6, suggestion 2): where the days in New Zealand
// bound a portion's unverified resident days and so decide NZ-P2-2 (SRC-676
// RV2.5.1; SRC-679 RV1.15.5), the detail shows that ceiling rather than
// "unknown".
describe('task 224: NZ-P2-2 shows the ceiling of a bounded portion', () => {
  it.each(['zh-CN', 'en'] as const)(
    'shows the verified days and the ceiling (%s)',
    (locale) => {
      const commitment = check(
        prv(
          {
            australianPrvBasis: 'on-arrival',
            australianPrvGrantedOn: '2026-05-01',
            australianPrvVerifiedOn: '2027-05-29',
          },
          {
            simulationDate: '2027-05-29',
            locale,
            firstArrival: '2026-05-01',
            trips: [],
          },
        ),
        'NZ-P2-2',
      );
      expect(commitment.status).toBe('NOT_MET');
      expect(commitment.explanation).toContain(
        locale === 'en'
          ? 'Each portion needs 184 resident days (365, at most 28).'
          : '两个区间各需 184 天（365, 至多 28）。',
      );
    },
  );
});

// Task 224 (review224-6, coordinator addition): where the visa issued on
// arrival has lapsed and the holder is overseas, NZ-P1-2 says why it cannot be
// varied (SRC-230 RV3.1; SRC-575) instead of the general rule.
describe('task 224: NZ-P1-2 states the lapse of a visa issued on arrival', () => {
  it.each(['zh-CN', 'en'] as const)(
    'names the lapse date and the absence (%s)',
    (locale) => {
      const valid = check(
        travel(
          {
            action: 'variation',
            variationBasis: 'australian',
            previouslyUsedAustralianVariation: false,
            currentlyInNz: false,
            conditionsCompliedWithToDate: true,
          },
          {
            simulationDate: '2027-05-29',
            locale,
            firstArrival: '2026-10-01',
            residentVisa: { granted: '2026-10-01', category: 'general' },
            travelConditionsEnd: '2028-10-01',
            trips: [{ departed: '2027-05-10' }],
          },
          {
            ...prvReady,
            australianPrvBasis: 'on-arrival',
            australianPrvGrantedOn: '2026-10-01',
            firstAustralianPrvVisaOn: '2026-10-01',
            australianPrvLapsedOn: '2027-05-10',
          },
        ),
        'NZ-P1-2',
      );
      expect(valid).toMatchObject({
        status: 'NOT_MET',
        explanation:
          locale === 'en'
            ? 'The resident visa issued on arrival on an Australian basis ended on 2027-05-10, and you are overseas when applying, so its travel conditions cannot be varied.'
            : '凭澳大利亚身份到埠获发的居民签证已于 2027-05-10 失效，递交时你在境外，不能再变更旅行条件。',
        sources: [
          { srcId: 'SRC-230', locator: 'RV3.1, RV3.5, RV3.10, RV3.15' },
          {
            srcId: 'SRC-575',
            locator: 'While you are in New Zealand → Travel',
          },
        ],
      });
    },
  );
});

// Task 226: RV3.15 gives investor and Parent Retirement holders 24 months
// where their first day in New Zealand as a resident was at least 24
// calendar months before the application (SRC-230 RV3.15); Visa Pak 588's
// 730 days are for RV2 only. Without it, presence gives the 12 months.
describe('task 226: RV3.15 counts 24 calendar months', () => {
  const longer = (
    first: string,
    simulationDate: string,
    locale: 'zh-CN' | 'en',
  ) =>
    check(
      travel(
        {
          action: 'variation',
          variationBasis: 'old-investor',
          restrictedEntry: false,
          firstResidentEntry: first,
        },
        {
          simulationDate,
          residentVisa: { granted: first, category: 'general' },
          locale,
        },
      ),
      'NZ-P1-3',
    );
  it.each(['zh-CN', 'en'] as const)('%s', (locale) => {
    const special =
      locale === 'en'
        ? 'The special provision supports 24 months'
        : '特别条款支持 24 个月';
    const annual =
      locale === 'en'
        ? 'Presence supports 12 months (RV3.5.1)'
        : '在境天数支持 12 个月（RV3.5.1）';
    // From 2024-03-01: 24 months on 2026-03-01, as are 730 days.
    for (const [first, before, on] of [
      ['2024-03-01', '2026-02-28', '2026-03-01'],
      // From 2023-03-01 the 730 days, across 29 February 2024, end on
      // 2025-02-28, a day before the 24 months.
      ['2023-03-01', '2025-02-28', '2025-03-01'],
    ]) {
      expect(longer(first, before, locale)).toMatchObject({
        status: 'MET',
        explanation: expect.stringContaining(annual),
      });
      expect(longer(first, on, locale)).toMatchObject({
        status: 'MET',
        explanation: expect.stringContaining(special),
      });
    }
  });
});

// Task 227: the special period's note gives RV3.20.1's start from the
// current resident visa grant only on the Australian basis; RV3.15,
// RV3.20.5 and RV3.20.10 say nothing of it (SRC-230).
describe('task 227: the special period note follows the basis', () => {
  // A first resident visa granted on 2026-10-01, in New Zealand since.
  const req = (locale: 'zh-CN' | 'en'): Partial<NzFullRequest> => ({
    simulationDate: '2027-05-29',
    locale,
    firstArrival: '2026-10-01',
    residentVisa: { granted: '2026-10-01', category: 'general' },
    travelConditionsEnd: '2028-10-01',
    trips: [],
  });
  const variation: Travel = {
    action: 'variation',
    restrictedEntry: false,
    currentlyInNz: true,
    conditionsCompliedWithToDate: true,
  };

  it.each(['zh-CN', 'en'] as const)('%s', (locale) => {
    const plain =
      locale === 'en'
        ? 'The special provision supports 24 months.'
        : '特别条款支持 24 个月。';
    const notes = {
      partner: travel(
        {
          ...variation,
          variationBasis: 'partner',
          nzCitizenPartnerSupportsInWriting: true,
          sameOngoingSponsoredPartnership: false,
          genuineCohabitationMonths: 12,
        },
        req(locale),
      ),
      secondment: travel(
        {
          ...variation,
          variationBasis: 'secondment',
          employerConfirmsSecondmentAndResidence: true,
          totalSecondmentYears: 4,
        },
        req(locale),
      ),
      // RV3.15 from a first day as a resident 24 months back.
      'old-investor': travel(
        {
          ...variation,
          variationBasis: 'old-investor',
          firstResidentEntry: '2024-03-01',
        },
        {
          simulationDate: '2026-03-01',
          residentVisa: { granted: '2024-03-01', category: 'general' },
          locale,
        },
      ),
    };
    for (const [basis, path] of Object.entries(notes))
      expect(check(path, 'NZ-P1-3'), basis).toMatchObject({
        status: 'MET',
        explanation: plain,
      });
    const australian = travel(
      {
        ...variation,
        variationBasis: 'australian',
        previouslyUsedAustralianVariation: false,
      },
      req(locale),
      {
        ...prvReady,
        australianPrvBasis: 'on-arrival',
        australianPrvGrantedOn: '2026-10-01',
        australianPrvVerifiedOn: '2027-05-29',
      },
    );
    expect(check(australian, 'NZ-P1-3')).toMatchObject({
      status: 'MET',
      explanation:
        locale === 'en'
          ? 'The special provision supports 24 months; the Australian period runs from the current resident visa grant.'
          : '特别条款支持 24 个月，澳洲条款从当前居民签获批日起算。',
    });
  });

  // review227-1 suggestion 1: while the validity on the application date is
  // open the period is stated as a condition, still with the Australian half
  // on that basis. Issued on arrival on 2026-10-01 and verified only to
  // 2027-05-09; away from 2027-05-10, applying from overseas on 2027-05-29.
  it.each(['zh-CN', 'en'] as const)(
    'keeps the Australian half while the validity is open (%s)',
    (locale) => {
      const open = travel(
        {
          ...variation,
          variationBasis: 'australian',
          previouslyUsedAustralianVariation: false,
          currentlyInNz: false,
        },
        {
          ...req(locale),
          travelConditionsEnd: '2027-06-01',
          trips: [{ departed: '2027-05-10' }],
        },
        {
          ...prvReady,
          australianPrvBasis: 'on-arrival',
          australianPrvGrantedOn: '2026-10-01',
          australianPrvVerifiedOn: '2027-05-09',
        },
      );
      expect(check(open, 'NZ-P1-3')).toMatchObject({
        status: 'UNKNOWN',
        explanation:
          locale === 'en'
            ? 'Whether the visa is still valid on the application date is not confirmed (see "Valid residence and variation"). If it is, the special provision supports 24 months; the Australian period runs from the current resident visa grant.'
            : '签证在递交日是否仍有效尚未确认（见「有效居民签证与旅行变更」一项）；若仍有效，特别条款支持 24 个月，澳洲条款从当前居民签获批日起算。',
      });
    },
  );
});

// Task 228: NZ-P1-3 names the route the 12-month variation rests on
// (SRC-230 RV3.5): 184 days in New Zealand as a resident in one of the two
// 12-month portions (RV3.5.1), or 41 days with tax residence status
// (RV3.5.5). Meeting both, the days are named.
describe('task 228: the 12-month variation names its route', () => {
  const ordinary: Travel = {
    action: 'variation',
    variationBasis: 'ordinary',
    restrictedEntry: false,
    conditionsCompliedWithToDate: true,
  };
  // Away from 2025-01-10 to 2026-09-24 with travel conditions current: about
  // 60 and 48 days as a resident in the two portions before 2026-11-23.
  const fewDays: Partial<NzFullRequest> = {
    travelConditionsEnd: '2028-10-01',
    trips: [{ departed: '2025-01-10', returned: '2026-09-24' }],
  };
  const longer = (
    tax: boolean,
    req: Partial<NzFullRequest>,
    locale: 'zh-CN' | 'en',
  ) =>
    check(
      travel(
        { ...ordinary, taxConfirmedForAnnualVariation: tax },
        { ...req, locale },
      ),
      'NZ-P1-3',
    );

  it.each(['zh-CN', 'en'] as const)('%s', (locale) => {
    const presence = {
      status: 'MET',
      explanation:
        locale === 'en'
          ? 'Presence supports 12 months (RV3.5.1).'
          : '在境天数支持 12 个月（RV3.5.1）。',
    };
    // In New Zealand throughout: the days alone, and with tax residence.
    expect(longer(false, {}, locale)).toMatchObject(presence);
    expect(longer(true, {}, locale)).toMatchObject(presence);
    // Too few days for RV3.5.1: tax residence alone.
    expect(longer(true, fewDays, locale)).toMatchObject({
      status: 'MET',
      explanation:
        locale === 'en'
          ? 'Tax residence supports 12 months (RV3.5.5).'
          : '税务居民身份支持 12 个月（RV3.5.5）。',
    });
    expect(longer(false, fewDays, locale).status).toBe('NOT_MET');
  });
});

// Amendment Circular 2026-41 (SRC-822), from 30 May 2027: those whose resident
// visa and investment or business date from before 30 November 2026 can apply
// on them for 24 months of travel conditions (RV3.20.15, RV3.20.20) or, once
// the visa has expired, a further resident visa (RV4.20.15, RV4.20.20).
describe('task 256: travel conditions and a further resident visa on an investment or business already held', () => {
  // Overseas since January 2027, with under 41 days in New Zealand in the two
  // years before applying: no 12-month variation is open (RV3.5).
  const variation = (
    t: Travel,
    simulationDate = '2027-05-30',
    req: Partial<NzFullRequest> = {},
    pr: Prv = prvReady,
  ) =>
    travel(
      {
        action: 'variation',
        currentlyInNz: false,
        conditionsCompliedWithToDate: true,
        ...t,
      },
      {
        simulationDate,
        travelConditionsEnd: '2031-01-01',
        trips: [
          { departed: '2024-02-01', returned: '2026-12-20' },
          { departed: '2027-01-15' },
        ],
        ...req,
      },
      pr,
    );
  // The visa expired overseas on 1 March 2027.
  const further = (t: Travel, simulationDate = '2027-05-30') =>
    travel(
      {
        action: 'subsequent',
        currentlyInNz: false,
        conditionsCompliedWithToDate: true,
        atExpiry: { eligibleForPrv: false, variation: 'none' },
        ...t,
      },
      {
        simulationDate,
        travelConditionsEnd: '2027-02-28',
        trips: [
          { departed: '2024-02-01', returned: '2026-12-20' },
          { departed: '2027-01-15' },
        ],
      },
      { ...prvReady, expiredOn: '2027-03-01', formerResidentIssue: 'none' },
    );
  const investment: Travel = {
    variationBasis: 'held-investment',
    investmentMadeOn: '2025-01-01',
    investmentKeptToDate: true,
  };
  const business: Travel = {
    variationBasis: 'held-business',
    businessAcquiredOn: '2026-11-29',
    businessTradingMonths: 12,
    businessAccountsCertified: true,
  };
  const status = (path: ReturnType<typeof travel>, id: string) =>
    check(path, id).status;

  it('opens both ways on 30 May 2027, not the day before', () => {
    for (const held of [investment, business]) {
      expect(status(variation(held, '2027-05-29'), 'NZ-P1-3')).toBe('NOT_MET');
      const path = variation(held);
      expectOutcome(path, 'NZ-P1-2', 'MET', '2027-05-30');
      expect(check(path, 'NZ-P1-3')).toMatchObject({
        status: 'MET',
        explanation: '特别条款支持 24 个月。',
      });
      expect(status(further(held, '2027-05-29'), 'NZ-P1-4')).toBe('NOT_MET');
      expectOutcome(further(held), 'NZ-P1-4', 'MET', '2027-05-30');
    }
  });

  it('needs the resident visa granted before 30 November 2026', () => {
    // Entered on the visa as soon as it was granted, in New Zealand.
    const granted = (day: string) => ({
      residentVisa: { granted: day, category: 'general' as const },
      trips: [{ departed: '2026-12-15' }],
    });
    for (const held of [investment, business]) {
      expect(
        status(variation(held, '2027-05-30', granted('2026-11-29')), 'NZ-P1-3'),
      ).toBe('MET');
      expect(
        status(variation(held, '2027-05-30', granted('2026-11-30')), 'NZ-P1-3'),
      ).toBe('NOT_MET');
    }
  });

  it.each([
    // Made before 30 November 2026 and held for 24 calendar months.
    [{ investmentMadeOn: '2026-11-29' }, '2028-11-29', 'MET'],
    [{ investmentMadeOn: '2026-11-29' }, '2028-11-28', 'NOT_MET'],
    [{ investmentMadeOn: '2026-11-30' }, '2028-11-30', 'NOT_MET'],
    [{ investmentMadeOn: undefined }, '2027-05-30', 'UNKNOWN'],
    [{ investmentKeptToDate: false }, '2027-05-30', 'NOT_MET'],
    [{ investmentKeptToDate: undefined }, '2027-05-30', 'UNKNOWN'],
  ] as const)(
    'checks the investment (%o) on %s: %s',
    (change, date, expected) => {
      const held = { ...investment, ...change };
      expect(status(variation(held, date), 'NZ-P1-3')).toBe(expected);
      expect(status(further(held, date), 'NZ-P1-4')).toBe(expected);
    },
  );

  it.each([
    [{ businessAcquiredOn: '2026-11-30' }, 'NOT_MET'],
    [{ businessAcquiredOn: undefined }, 'UNKNOWN'],
    [{ businessTradingMonths: 11 }, 'NOT_MET'],
    [{ businessAccountsCertified: false }, 'NOT_MET'],
    [{ businessAccountsCertified: undefined }, 'UNKNOWN'],
  ] as const)('checks the business (%o): %s', (change, expected) => {
    const held = { ...business, ...change };
    expect(status(variation(held), 'NZ-P1-3')).toBe(expected);
    expect(status(further(held), 'NZ-P1-4')).toBe(expected);
  });

  it('leaves an entry ban, a breach and a lapsed visa as they were', () => {
    for (const held of [investment, business]) {
      for (const t of [
        { ...held, restrictedEntry: true },
        { ...held, conditionsCompliedWithToDate: false },
      ]) {
        expect(status(variation(t), 'NZ-P1-2')).toBe('NOT_MET');
        expect(status(further(t), 'NZ-P1-4')).toBe('NOT_MET');
      }
      // RV3.1: travel conditions are varied only on a valid visa.
      expect(
        status(
          variation(held, '2027-05-30', { travelConditionsEnd: '2027-03-01' }),
          'NZ-P1-3',
        ),
      ).toBe('NOT_MET');
    }
  });

  it('follows the principal for someone granted residence with them (RV1.20)', () => {
    const linked: Prv = { ...prvReady, role: 'linked' };
    for (const [principalQualifiesForTravel, expected] of [
      [true, 'MET'],
      [false, 'NOT_MET'],
    ] as const) {
      const path = variation(
        { ...business, businessTradingMonths: 1, principalQualifiesForTravel },
        '2027-05-30',
        {},
        linked,
      );
      expect(status(path, 'NZ-P1-3')).toBe(expected);
      expect(check(path, 'NZ-P1-3').explanation).not.toContain('RV3.20.20');
      expect(path.assumptions.join()).not.toContain('PD-661');
    }
  });

  it.each(['zh-CN', 'en'] as const)(
    'states the conditions while they are not met, and which grant date is used (%s)',
    (locale) => {
      const en = locale === 'en';
      const open = variation(
        { ...investment, investmentKeptToDate: undefined },
        '2027-05-30',
        { locale },
      );
      expect(check(open, 'NZ-P1-3').explanation).toContain(
        en
          ? 'An investment already held can be the basis (RV3.20.15) from 2027-05-30: the resident visa was granted, and at least NZ$1,000,000 of qualifying investment made, before 2026-11-30, and the investment has been held without a break for at least 24 months up to the application.'
          : '「已在新西兰投资」这一依据（RV3.20.15）自 2027-05-30 起可用：居民签证在 2026-11-30 前获批，在那之前已投入至少 NZ$1,000,000 的合格投资，并从投入之日起连续持有至少 24 个月到申请日。',
      );
      const shut = variation(business, '2027-05-29', { locale });
      expect(check(shut, 'NZ-P1-3').explanation).toContain(
        en
          ? 'A business already held can be the basis (RV3.20.20) from 2027-05-30'
          : '「已在新西兰经营企业」这一依据（RV3.20.20）自 2027-05-30 起可用',
      );
      expect(check(shut, 'NZ-P1-3').explanation).toContain(
        en ? 'at least 25% of its shares' : '买入 25% 以上股份',
      );
      // PD-661 is listed where the answer turns on the grant date.
      const reading = (path: ReturnType<typeof travel>, id: string) => [
        path.assumptions.filter((text) => text.includes('PD-661')).length,
        (check(path, id).pendingDetails ?? []).includes('PD-661'),
      ];
      expect(reading(open, 'NZ-P1-3')).toEqual([1, true]);
      expect(reading(shut, 'NZ-P1-3')).toEqual([0, false]);
      expect(reading(further(business), 'NZ-P1-4')).toEqual([1, true]);
      expect(
        reading(further({ ...business, businessTradingMonths: 1 }), 'NZ-P1-4'),
      ).toEqual([0, false]);
      expect(check(further(investment), 'NZ-P1-4').sources).toContainEqual({
        srcId: 'SRC-822',
        locator: 'RV4.20.15–RV4.20.20, pp11–12',
      });
    },
  );

  it('points a permanent residence claim on investment or business there from 30 May 2027', () => {
    const at = (simulationDate: string): Partial<NzFullRequest> => ({
      simulationDate,
      travelConditionsEnd: '2030-01-01',
      trips: [{ departed: '2024-02-01', returned: '2027-05-01' }],
    });
    const claims: [Prv, boolean][] = [
      [{ otherCommitments: ['investment'] }, true],
      [{ otherCommitments: ['legacy-investment'] }, true],
      [{ otherCommitments: ['business'] }, true],
      [{ otherCommitments: ['tax'] }, false],
      [{}, false],
    ];
    for (const [claim, pointed] of claims) {
      const text = (date: string) =>
        check(prv(claim, at(date)), 'NZ-P2-2').explanation;
      expect(text('2027-05-29')).not.toContain('RV3.20.15');
      expect(
        text('2027-05-30').includes(
          '在 2026-11-30 前已获居民签证、并已有合格投资或企业的，可改为申请 24 个月旅行条件（RV3.20.15、RV3.20.20）；签证已失效的，可再次申请居民签证（RV4.20.15、RV4.20.20）。',
        ),
      ).toBe(pointed);
    }
  });
});
