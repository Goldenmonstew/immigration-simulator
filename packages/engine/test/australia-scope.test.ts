import { expect, test } from 'vitest';
import {
  AU_FULL_PATHWAYS,
  australiaActiveVisitorVisas,
  australiaGeneralNoFurtherStayField,
  australiaPaperReturnFeeFields,
  australiaPartnerStandardFeeField,
  australiaPathwaySet,
  australiaVisitorVisaFields,
  evaluateAustraliaFull,
  type AuFullPathId,
  type AuFullRequest,
} from '../src';

const publicInterest = {
  officialPassport: true,
  character: 'clear-history',
  health: 'cleared',
  policeDocuments: 'supplied',
  securityAndForeignPolicy: 'cleared',
  criticalTechnology: 'cleared',
  commonwealthDebt: 'none',
  valuesSigned: true,
  integrity: {
    identityEstablished: true,
    accurateDocuments: true,
    lastIdentityRefusal: null,
    lastDocumentRefusal: null,
  },
  returnBan5001: false,
  removedOn: null,
  sponsoredStudy: { applies: false },
  settlementWithoutUndueDifficulty: true,
  permanentSettlementAndSupport: true,
  childInterestsSatisfied: true,
} satisfies AuFullRequest['publicInterest'];

const nomination = {
  status: 'approved',
  lodged: '2026-10-01',
  approved: '2026-11-01',
  positionAvailable: true,
  fullTimeRenewable: true,
  offeredYears: 2,
  annualSalary: 90000,
  acceptedMarketRate: 90000,
  licensing: 'unregulated',
} as const;

// Requests that reach every pathway's time records, visitor visa evidence,
// fees and projected dates.
const scopeRequests: AuFullRequest[] = [
  // A regional visa after a 482 and a visitor visa: 191, the regional lock
  // of the skilled visas, TRT and 186 nominations.
  {
    simulationDate: '2026-11-23',
    dateOfBirth: '1990-01-01',
    firstArrival: '2020-01-01',
    visas: [
      {
        subclass: '600',
        from: '2020-01-01',
        to: '2020-03-31',
        visitorApplicationDate: '2019-12-01',
      },
      { subclass: '482', from: '2020-04-01', to: '2023-11-30' },
      { subclass: '491', from: '2023-12-01' },
    ],
    trips: [{ departed: '2022-03-01', returned: '2022-03-20' }],
    locationAtApplication: 'onshore',
    locationAtDecision: 'onshore',
    permissibleOnshoreVisa: true,
    noFurtherStay: 'clear',
    section48History: 'none',
    regionalLockException: 'none',
    visaCompliance: 'complied',
    sponsoredFullTime: true,
    english: { passport: 'GB', test: 'none' },
    fees: {
      pacificRegionalPassport: false,
      additionalAdults: 0,
      additionalMinors: 0,
      employerAnnualTurnover: 5_000_000,
      regionalPosition: false,
    },
    employer: {
      exemption: 'none',
      sponsorshipConduct: 'clear',
      trtPrimaryVisa: true,
      trtOccupationMatches: true,
      trtSkillsDemonstration: 'not-requested',
      csolOccupation: true,
      assessment: { kind: 'positive', issued: '2026-01-01' },
      fullTimeExperienceYears: 4,
      nominations: { 'AU-186-TRT': nomination, 'AU-186-DE': nomination },
    },
    skills: {
      invitations: {
        'AU-189-PT': 'awaiting',
        'AU-190': { issued: '2026-11-15', deadline: '2027-01-13', score: 65 },
      },
      occupationList: 'MLTSSL',
      occupationInInvitation: { 'AU-190': true },
      assessment: { kind: 'positive', issued: '2026-10-01' },
      nomination: 'active',
      points: {
        overseasMonths: 96,
        australianMonths: 24,
        professionalMonths: 0,
        education: 'bachelor',
        specialistStudyYears: 0,
        australianStudy: { qualifying: false },
        communityLanguageCredential: false,
        partner: 'singleOrAustralian',
      },
    },
    innovation: {
      invitation: { issued: '2026-11-01', deadline: '2027-01-01' },
      achievement: 'accepted',
      achievementsMatchInvitation: true,
      form1000: 'confirmed',
      exceptionalBenefit: 'accepted',
    },
    regional: {
      assessmentYears: [2024, 2025, 2026],
      regionalCondition: 'complied',
      changeNotice: 'complied',
      evidenceAndInterview: 'complied',
    },
    publicInterest,
  },
  // An onshore partner application lodged after a visitor visa, with a
  // dated answer that no waiver was granted.
  {
    simulationDate: '2026-12-03',
    dateOfBirth: '1992-05-05',
    firstArrival: '2022-01-01',
    visas: [
      {
        subclass: '600',
        from: '2026-11-29',
        to: '2026-11-30',
        visitorApplicationDate: '2026-11-28',
        visitorWaiver: 'not-waived',
        visitorWaiverDate: '2026-12-01',
        visitorWaiverConfirmedOn: ['2026-11-30'],
      },
      { subclass: '820', from: '2026-12-01' },
    ],
    trips: [],
    locationAtApplication: 'onshore',
    locationAtDecision: 'onshore',
    noFurtherStay: 'clear',
    partnerApplication: { lodged: '2026-11-30', stream: 'onshore' },
    partner: {
      relationship: 'married',
      eligiblePartnerStatus: true,
      partnerAgeAtLodgement: 30,
      onshoreStatus: 'substantive',
      noFurtherStay: 'waiver-pending',
      temporaryStageGranted: true,
      temporaryGrant: { basis: 'ordinary' },
      relationshipAtDecision: 'continuing',
      continuingSponsorship: true,
    },
    fees: {
      pacificRegionalPassport: false,
      additionalAdults: 0,
      additionalMinors: 0,
      partnerCategory: 'ordinary',
      partnerOnshoreStandardFeeConfirmedOn: '2026-11-30',
    },
    publicInterest,
  },
  // A permanent resident with trips: Resident Return and citizenship, a
  // paper Resident Return application.
  {
    simulationDate: '2026-11-23',
    dateOfBirth: '1985-02-02',
    firstArrival: '2019-06-01',
    visas: [
      { subclass: '482', from: '2019-06-01', to: '2022-06-30' },
      { subclass: '189', from: '2022-07-01' },
    ],
    trips: [
      { departed: '2023-01-01', returned: '2023-04-01' },
      { departed: '2025-12-20', returned: '2026-01-10' },
    ],
    locationAtApplication: 'offshore',
    locationAtDecision: 'offshore',
    rrv: {
      status: 'current-pr',
      ties: 'none',
      familyBasis: 'none',
      compassionateDeparture: 'none',
      returnApplicationBar: false,
    },
    fees: {
      pacificRegionalPassport: false,
      paperReturnApplication: true,
      paperReturnChargeExemption: {
        paperReturnChargeExempt: false,
        paperReturnChargeEvidenceDate: '2026-11-23',
      },
    },
    citizenship: {
      medicalBranch: 'none',
      permanentAtDecision: true,
      test: { correct: 20, valuesCorrect: 5 },
      character: 'confirmed',
      identity: 'confirmed',
      securityBar: false,
      currentCriminalBar: false,
      lastPrisonSentence: 'none',
      mostRecentCessation: 'never',
      confinementEnded: 'none',
      intention: 'reside',
      inAustraliaAtApproval: true,
      willingToPledge: true,
    },
    publicInterest,
  },
  // A Hong Kong passport holder on a 485.
  {
    simulationDate: '2026-11-23',
    dateOfBirth: '1995-03-03',
    firstArrival: '2021-02-01',
    visas: [{ subclass: '485', from: '2021-02-01' }],
    trips: [],
    hongKongPassport: true,
    hongKongPrimaryVisaTerms: true,
    regional: { hongKongOnlySince: '2021-02-01' },
    locationAtApplication: 'onshore',
    locationAtDecision: 'onshore',
    noFurtherStay: 'clear',
    section48History: 'none',
    visaCompliance: 'complied',
    english: {
      passport: 'other',
      test: {
        name: 'ielts',
        date: '2026-01-01',
        format: 'approved',
        components: [7, 7, 7, 7],
        overall: 7,
      },
    },
    fees: { pacificRegionalPassport: false, additionalAdults: 0 },
    publicInterest,
  },
  { simulationDate: '2026-11-23' },
];

const json = (value: unknown) => JSON.stringify(value);

test.each(AU_FULL_PATHWAYS)(
  'a set of one pathway assesses %s exactly as the single pathway',
  (id) => {
    for (const r of scopeRequests) {
      const single = { ...r, pathway: id };
      const set = { ...r, pathways: [id] };
      expect(json(evaluateAustraliaFull(set))).toBe(
        json(evaluateAustraliaFull(single)),
      );
      expect(australiaGeneralNoFurtherStayField(set)).toBe(
        australiaGeneralNoFurtherStayField(single),
      );
      expect(australiaActiveVisitorVisas(set)).toEqual(
        australiaActiveVisitorVisas(single),
      );
      for (const visa of r.visas ?? [])
        expect(australiaVisitorVisaFields(set, visa)).toEqual(
          australiaVisitorVisaFields(single, visa),
        );
      expect(australiaPaperReturnFeeFields(set)).toEqual(
        australiaPaperReturnFeeFields(single),
      );
      expect(australiaPartnerStandardFeeField(set)).toEqual(
        australiaPartnerStandardFeeField(single),
      );
    }
  },
);

test('named pathways take the place of the single pathway, in assessment order', () => {
  const named: AuFullPathId[] = ['AU-CITIZENSHIP', 'AU-190', 'AU-PARTNER'];
  const ordered = ['AU-190', 'AU-PARTNER', 'AU-CITIZENSHIP'];
  expect(australiaPathwaySet({ pathways: named })).toEqual(ordered);
  expect(australiaPathwaySet({ pathway: 'AU-RRV', pathways: named })).toEqual(
    ordered,
  );
  expect(australiaPathwaySet({ pathway: 'AU-RRV', pathways: [] })).toEqual([
    'AU-RRV',
  ]);
  expect(australiaPathwaySet({})).toEqual(AU_FULL_PATHWAYS);
  // Each pathway of a set, or of every pathway, is assessed as on its own.
  for (const r of scopeRequests)
    for (const pathways of [named, AU_FULL_PATHWAYS]) {
      const result = evaluateAustraliaFull({
        ...r,
        pathway: 'AU-RRV',
        pathways,
      });
      expect(result.columns[0].pathways.map(({ id }) => id)).toEqual(
        australiaPathwaySet({ pathways }),
      );
      for (const pathway of result.columns[0].pathways)
        expect(json(pathway)).toBe(
          json(
            evaluateAustraliaFull({
              ...r,
              pathway: pathway.id as AuFullPathId,
            }).columns[0].pathways[0],
          ),
        );
    }
  expect(json(evaluateAustraliaFull(scopeRequests[0]))).toBe(
    json(
      evaluateAustraliaFull({
        ...scopeRequests[0],
        pathways: AU_FULL_PATHWAYS,
      }),
    ),
  );
});

test('a projected date is checked for its own pathway alone', () => {
  const projected: AuFullRequest[] = [];
  evaluateAustraliaFull(
    { ...scopeRequests[0], pathways: ['AU-190', 'AU-858'] },
    (request) => projected.push(request),
  );
  expect(projected.length).toBeGreaterThan(0);
  for (const request of projected) {
    expect(request.pathways).toBeUndefined();
    expect(australiaPathwaySet(request)).toEqual([request.pathway]);
  }
});

test('visitor evidence and the general no-further-stay answer follow the pathways named', () => {
  const r = scopeRequests[1];
  const visa = r.visas![0];
  // Every pathway reads the evidence in the 858 and partner contexts, the
  // general lodgement's date first. Named pathways put the partner context
  // last too, whatever their order (a scope names the partner pathway before
  // the 858 and the Resident Return visa).
  expect(australiaVisitorVisaFields(r, visa).checkedNonGrantDates).toEqual([
    '2026-12-03',
    '2026-11-30',
  ]);
  for (const pathways of [
    ['AU-858', 'AU-PARTNER'],
    ['AU-PARTNER', 'AU-858'],
    ['AU-PARTNER', 'AU-RRV'],
  ] as AuFullPathId[][])
    expect(
      australiaVisitorVisaFields({ ...r, pathways }, visa),
      pathways.join(),
    ).toEqual(australiaVisitorVisaFields(r, visa));
  // Citizenship reads no visitor visa evidence.
  expect(
    australiaVisitorVisaFields({ ...r, pathways: ['AU-CITIZENSHIP'] }, visa),
  ).toMatchObject({ application: false, waiver: false, waiverDate: false });
  expect(
    australiaActiveVisitorVisas({ ...r, pathways: ['AU-CITIZENSHIP'] })![0],
  ).toEqual({ subclass: '600', from: '2026-11-29', to: '2026-11-30' });
  for (const [pathways, shown] of [
    [['AU-CITIZENSHIP'], false],
    [['AU-CITIZENSHIP', 'AU-RRV'], true],
    [
      ['AU-PARTNER'],
      australiaGeneralNoFurtherStayField({ ...r, pathway: 'AU-PARTNER' }),
    ],
    [
      ['AU-PARTNER', 'AU-CITIZENSHIP'],
      australiaGeneralNoFurtherStayField({ ...r, pathway: 'AU-PARTNER' }),
    ],
  ] as const)
    expect(
      australiaGeneralNoFurtherStayField({ ...r, pathways: [...pathways] }),
      pathways.join(),
    ).toBe(shown);
  // The Resident Return paper charge and the partner tariff confirmation
  // follow whether their pathway is named.
  const paper = scopeRequests[2];
  expect(
    australiaPaperReturnFeeFields({
      ...paper,
      pathways: ['AU-RRV', 'AU-CITIZENSHIP'],
    }).method,
  ).toBe(true);
  expect(
    australiaPaperReturnFeeFields({ ...paper, pathways: ['AU-CITIZENSHIP'] })
      .method,
  ).toBe(false);
  expect(
    australiaPartnerStandardFeeField({
      ...r,
      pathways: ['AU-RRV', 'AU-PARTNER'],
    }).evidenceField,
  ).toBe(australiaPartnerStandardFeeField(r).evidenceField);
  expect(
    australiaPartnerStandardFeeField({ ...r, pathways: ['AU-RRV'] }).field,
  ).toBeUndefined();
});
