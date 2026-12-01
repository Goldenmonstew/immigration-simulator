import type { JpPrCommonEvidence } from '../src';

export const prEvidence = {
  japaneseCitizen: false,
  inJapan: true,
  status: {
    kind: 'engineer',
    expiresOn: '2028-04-01',
    grantedPeriodMonths: 60,
    fitsCurrentCriteria: true,
  },
  family: { relativeStatus: 'other', relation: 'other' },
  protectionRecognition: 'none',
  internationalProtectionConfirmed: false,
  goodConductConfirmed: true,
  criminalHistory: 'none',
  nationalInterestConfirmed: true,
  statusActivitiesCompliant: true,
  residenceCardDutiesCompliant: true,
  affiliationNotices: [],
  tax: 'on-time',
  pension: 'lawful-exemption',
  publicHealthInsurance: 'on-time',
  addressNotices: [],
  actualAddressAndRegister: true,
  livelihoodConfirmed: true,
  householdIncomeConfirmed: true,
  pensionComparisonConfirmed: true,
  publicBurdenConfirmedAcceptable: true,
  publicHealthCleared: true,
  otherLandingGroundsCleared: true,
  guarantor: 'japanese-resident',
  guarantorDocumentsReady: true,
  japaneseB1Confirmed: true,
  integrationKnowledgeConfirmed: true,
  schoolChildren: [
    { bornOn: '2015-04-02', attendance: 'primary-or-junior-high' },
  ],
  filer: 'self',
  documentsReady: true,
  photoReady: true,
  specialPermission: { kind: 'none' },
  feeReduction: 'not-requested',
  integratedCard: {
    requested: true,
    immigrationChargeApplies: true,
    jLisChargeApplies: true,
    electronicCertificate: true,
  },
} satisfies JpPrCommonEvidence;

const early = '2027-04-02';
const middle = '2027-04-03';
const late = '2027-04-10';
export const evidenceDateOrders = [
  // Order, S, A, E, valid absence, valid reported fact.
  ['S < A < E', early, middle, late, false, false],
  ['S < E < A', early, late, middle, false, false],
  ['A < S < E', middle, early, late, false, false],
  ['A < E < S', late, early, middle, true, false],
  ['E < S < A', middle, late, early, false, true],
  ['E < A < S', late, middle, early, false, true],
  ['S = A < E', early, early, late, false, false],
  ['S = E < A', early, late, early, false, true],
  ['A = E < S', late, early, early, true, true],
  ['S < A = E', early, late, late, false, false],
  ['A < S = E', late, early, late, true, false],
  ['E < S = A', late, late, early, false, true],
  ['S = A = E', early, early, early, true, true],
] as const;
