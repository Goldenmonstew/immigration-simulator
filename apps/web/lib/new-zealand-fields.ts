import {
  NZ_RESIDENT_CATEGORIES,
  nzAustralianPrvDatesApply,
  nzLaterSameDayDepartureApplies,
  nzPrvFamilyDaysAreWindowed,
  nzPrvWindowEnds,
} from '@uk-immigration/engine/new-zealand';
// Questions mirror the request read by evaluateNewZealandFull. Each name is the
// request key at its position; the label key nz.f.<label> defaults to that name.
type Label = string;
export type NzOption = string | number;
type Answers = Record<string, unknown>;

export type NzField = {
  name: string;
  label: Label;
  required?: boolean;
  /** The label, and its hint, where it reads differently by other answers. */
  labelFor?: (record: Record<string, unknown>) => Label;
  /** Questions for one member of a union; hidden answers are not sent. */
  when?: (record: Record<string, unknown>) => boolean;
  retainWhenHidden?: boolean;
  windowEnd?: string;
  windowApplies?: (value: unknown) => boolean;
  /** A fixed event can end the lookback instead of the simulation date. */
  windowDate?: (record: Record<string, unknown>) => unknown;
  /** Above it the number is a slip, and counts on to no date. */
  max?: number;
} & (
  | { type: 'boolean' }
  | { type: 'date' | 'number' | 'text' }
  /** none: an empty list is a meaningful answer the user can confirm. */
  | { type: 'numbers'; none?: boolean }
  | { type: 'choice' | 'multi'; options: readonly NzOption[]; set?: string }
  // A date or number, or one fixed alternative such as "not yet" or "indefinite".
  | {
      type: 'date-or' | 'number-or';
      alternative: null | 'indefinite' | 'completed';
      /** The date is sent as { [wrap]: date }. */
      wrap?: string;
    }
  | { type: 'tuple'; options?: readonly string[] }
  | { type: 'group' | 'list'; fields: NzField[] }
);

const field =
  (type: 'boolean' | 'date' | 'number' | 'text') =>
  (
    name: string,
    extra: { label?: Label; required?: boolean; max?: number } = {},
  ): NzField => ({
    name,
    label: extra.label ?? name,
    type,
    ...extra,
  });
const MAX_MONTHS = 150 * 12;
const bool = field('boolean');
const date = field('date');
const num = field('number');
const text = field('text');
const numbers = (
  name: string,
  extra: { required?: boolean; none?: boolean } = {},
): NzField => ({ name, label: name, type: 'numbers', ...extra });
const flags = (...names: string[]) => names.map((name) => bool(name));
const counts = (...names: string[]) => names.map((name) => num(name));
const choice = (
  name: string,
  options: readonly NzOption[],
  extra: { label?: Label; required?: boolean; set?: string } = {},
): NzField => ({
  name,
  label: (extra.label ?? name) as Label,
  type: 'choice',
  options,
  ...extra,
});
const group = (
  name: string,
  fields: NzField[],
  extra: { label?: Label; when?: NzField['when'] } = {},
): NzField => ({
  name,
  label: (extra.label ?? name) as Label,
  type: 'group',
  fields,
  ...extra,
});
const list = (name: string, fields: NzField[], label = name): NzField => ({
  name,
  label: label as Label,
  type: 'list',
  fields,
});
const windowed = (
  field: NzField,
  windowEnd = `${field.name}PeriodEnd`,
  windowDate?: NzField['windowDate'],
): NzField => ({ ...field, windowEnd, windowDate });

export function nzFieldWindowEnd(field: NzField, value: unknown) {
  return !field.windowApplies || field.windowApplies(value)
    ? field.windowEnd
    : undefined;
}

export function nzFieldWindowDate(
  field: NzField,
  record: Record<string, unknown>,
  simulationDate: string,
) {
  const date = field.windowDate?.(record);
  return typeof date === 'string' ? date : simulationDate;
}

export function nzTaxWindowHistoryKey(field: NzField) {
  return field.windowEnd &&
    (field.name === 'taxResidenceConfirmedForWholePeriod' ||
      field.name === 'treatyResidentElsewhere')
    ? `${field.name}ByWindow`
    : undefined;
}

// Move the current answer into local history before changing its window.
export function keepNzTaxWindow(
  record: Answers,
  field: NzField,
  nextWindow: string,
) {
  const key = nzTaxWindowHistoryKey(field);
  if (!key || !field.windowEnd) return;
  const history = { ...(record[key] as Record<string, boolean> | undefined) };
  const previousWindow = record[field.windowEnd];
  const previousAnswer = record[field.name];
  if (typeof previousWindow === 'string' && typeof previousAnswer === 'boolean')
    history[previousWindow] = previousAnswer;
  delete history[nextWindow];
  if (Object.keys(history).length) record[key] = history;
  else delete record[key];
}

const prvWindow = (
  name: keyof typeof nzPrvWindowEnds,
  makeField: (name: string) => NzField,
) => windowed(makeField(name), nzPrvWindowEnds[name]);

const when =
  (key: string, ...values: unknown[]) =>
  (field: NzField): NzField => ({
    ...field,
    when: (record) => values.includes(record[key]),
  });

const assessment = ['accepted', 'declined', 'pending'] as const;
const decision = ['granted', 'declined', 'pending'] as const;
const tests = ['ielts', 'toefl', 'pte', 'cambridge', 'oet'] as const;
export const oetGrades = ['A', 'B', 'C+', 'C', 'D', 'E'] as const;

export const tripFields = [
  date('departed', { required: true }),
  date('returned'),
  bool('laterSameDayDeparture'),
];

export function nzTripRowFields(
  fields: NzField[],
  rows: readonly Answers[],
  row: Answers,
  showConfirmation: boolean,
) {
  return fields.filter(
    ({ name }) =>
      name !== 'laterSameDayDeparture' ||
      (showConfirmation && nzLaterSameDayDepartureApplies(rows, row)),
  );
}

const residentVisa = group('residentVisa', [
  date('granted', { label: 'residentGranted', required: true }),
  choice('category', NZ_RESIDENT_CATEGORIES, {
    label: 'residentCategory',
    required: true,
  }),
]);

const historyConditions = choice('conditions', ['none', 'met', 'outstanding'], {
  label: 'historyConditions',
  set: 'cond',
});

export const historyFields: NzField[] = [
  date('firstArrival'),
  residentVisa,
  date('permanentResidentVisa'),
  date('travelConditionsEnd'),
  historyConditions,
  bool('nonPrincipal'),
  list('trips', tripFields),
];

// Facts about the resident visa record read by all three resident pathways.
export const residentRecordFields: NzField[] = [
  choice('grantLocation', ['onshore', 'offshore']),
  {
    name: 'firstResidentEntry',
    label: 'firstResidentEntry',
    type: 'date-or',
    alternative: null,
  },
  bool('currentlyInNz'),
  choice('firstEntryClass', ['standard', 'pacific-quota', 'aip-child']),
  {
    name: 'parentFirstEntry',
    label: 'parentFirstEntry',
    type: 'date-or',
    alternative: 'completed',
    wrap: 'deadline',
  },
  date('parentTravelEnd'),
  bool('restrictedEntry'),
];

export const travelFields: NzField[] = [
  choice('action', ['initial', 'variation', 'subsequent'], { set: 'action' }),
  bool('passportCoversInitialConditions'),
  choice('variationBasis', [
    'ordinary',
    'australian',
    'partner',
    'secondment',
    'old-investor',
    'aip',
    'held-investment',
    'held-business',
  ]),
  // RV3.20.15–RV3.20.20 and RV4.20.15–RV4.20.20.
  ...[date('investmentMadeOn'), bool('investmentKeptToDate')].map(
    when('variationBasis', 'held-investment'),
  ),
  ...[
    date('businessAcquiredOn'),
    windowed(num('businessTradingMonths')),
    windowed(bool('businessAccountsCertified')),
  ].map(when('variationBasis', 'held-business')),
  ...flags(
    'previouslyUsedAustralianVariation',
    'nzCitizenPartnerSupportsInWriting',
  ),
  // RV3.20.5(a)(i) asks about the current resident visa; RV4.20.1(a)(i) on a
  // second or subsequent visa about the one that lapsed.
  {
    ...bool('sameOngoingSponsoredPartnership'),
    labelFor: ({ action }) =>
      action === 'subsequent'
        ? 'sameOngoingSponsoredPartnershipLapsed'
        : 'sameOngoingSponsoredPartnership',
  },
  num('genuineCohabitationMonths'),
  bool('employerConfirmsSecondmentAndResidence'),
  num('totalSecondmentYears'),
  windowed(bool('taxConfirmedForAnnualVariation')),
  ...flags('conditionsCompliedWithToDate', 'principalQualifiesForTravel'),
  group('atExpiry', [
    bool('eligibleForPrv'),
    choice('variation', ['none', '14-days', '12-months', '24-months']),
    ...flags(
      'secondmentQualified',
      'noEntryRestrictions',
      'conditionsCompliedWith',
      'taxResidenceConfirmed',
    ),
  ]),
  bool('filipinoDairyExceptionClaimed'),
];

export const prvFields: NzField[] = [
  choice(
    'category',
    [
      'ordinary',
      'migrant-investor',
      'parent-retirement',
      'active-investor-plus',
    ],
    { label: 'prvCategory' },
  ),
  date('expiredOn'),
  choice('role', ['principal', 'linked', 'independent', 'independent-review'], {
    label: 'prvRole',
  }),
  bool('principalHoldsPrv'),
  choice(
    'conditions',
    ['none', 'confirmed', 'compliant-pending', 'outstanding', 'breached'],
    { label: 'prvConditions', set: 'prvCond' },
  ),
  choice('deportationLiability', ['none', 'liable', 'suspended']),
  choice('furtherPoliceEvidence', [
    'not-requested',
    'provided',
    'requested-outstanding',
  ]),
  choice('formerResidentIssue', [
    'none',
    'false-identity',
    'deportation-notice',
    'other-adverse',
  ]),
];

const commitmentFields = (method: string, fields: NzField[]): NzField[] =>
  fields.map((field) => ({
    ...field,
    when: ({ otherCommitments }) =>
      Array.isArray(otherCommitments) && otherCommitments.includes(method),
    retainWhenHidden: true,
  }));

export const prvCommitmentFields: NzField[] = [
  {
    name: 'otherCommitments',
    label: 'otherCommitments',
    type: 'multi',
    options: ['tax', 'investment', 'legacy-investment', 'business', 'base'],
    set: 'commitment',
  },
  ...commitmentFields('tax', [
    prvWindow('taxResidenceConfirmedForWholePeriod', bool),
    prvWindow('treatyResidentElsewhere', bool),
  ]),
  ...commitmentFields(
    'investment',
    counts('qualifyingNzInvestmentNzd', 'investmentMonthsAfterGrant'),
  ),
  ...commitmentFields(
    'legacy-investment',
    flags('oldBusinessInvestorConditionsMet'),
  ),
  ...commitmentFields('business', [
    bool('businessFoundedOrPurchased'),
    num('businessSharePercent'),
    prvWindow('successfulBusinessMonthsImmediatelyBeforeApplication', num),
    prvWindow('goingConcernAccountsCertified', bool),
  ]),
  ...commitmentFields('base', [
    {
      ...prvWindow('includedFamilyDaysInTwoYears', (name) =>
        numbers(name, { none: true }),
      ),
      windowApplies: nzPrvFamilyDaysAreWindowed,
    },
    date('homePurchasedOn'),
    bool('stillOwnAndOccupyFamilyHome'),
    prvWindow('qualifyingEmploymentMonthsInTwoYears', num),
  ]),
];

export const australianPrvFields: NzField[] = [
  choice('australianPrvBasis', ['on-arrival', 'other'], {
    set: 'australianPrvBasis',
  }),
  ...[
    'australianPrvGrantedOn',
    'australianPrvVerifiedOn',
    'australianPrvLapsedOn',
    'firstAustralianPrvVisaOn',
  ].map((name) => ({
    ...date(name),
    when: nzAustralianPrvDatesApply,
    retainWhenHidden: true,
  })),
];

export const citizenshipFields: NzField[] = [
  num('ageAtDecision'),
  ...flags('parentCitizenOrAboutToBe', 'fullCapacity'),
  choice('capacityException', ['referred', 'granted', 'declined']),
  bool('entitlementConfirmed'),
  choice('australianBasis', [
    'none',
    'australian-citizen',
    'australian-permanent-resident',
  ]),
  when(
    'australianBasis',
    'australian-citizen',
    'australian-permanent-resident',
  )(date('firstAustralianResidentVisaOn')),
  choice('presenceException', [
    'none',
    'exceptional',
    'realm',
    'crown-service',
  ]),
  windowed(
    when(
      'presenceException',
      'exceptional',
    )({
      ...num('exceptionalResidentDaysInWindow'),
      retainWhenHidden: true,
    }),
  ),
  bool('specialPresenceAcceptedByDia'),
  choice(
    'character',
    [
      'clear',
      'old-conviction',
      'pending-charge',
      'protection-order-in-force',
      'protection-order-discharged',
      'other-adverse',
    ],
    { label: 'citizenshipCharacter' },
  ),
  num('longestPrisonYears'),
  date('lastShortSentenceOrParoleOn'),
  date('lastNonCustodialConvictionOn'),
  num('demeritPoints'),
  choice('ministerialConvictionException', ['requested', 'granted']),
  ...counts('overseasMonthsRecent', 'overseasMonthsLong').map((field) =>
    windowed(field),
  ),
  choice('foreignPoliceEvidence', [
    'provided',
    'not-requested',
    'requested-outstanding',
  ]),
  ...flags('understandsResponsibilities', 'testExemptionConfirmed'),
  choice(
    'english',
    ['evidenced', 'waived', 'interview', 'waiver-requested', 'insufficient'],
    { label: 'citizenshipEnglish', set: 'citizenEnglish' },
  ),
  choice('residenceIntent', [
    'nz-or-realm',
    'documented-overseas-service',
    'accompany-citizen-in-service',
    'long-trip',
    'emigrate',
  ]),
  bool('identityDocumentsAndWitness'),
  choice('oath', ['willing', 'exempt', 'unwilling']),
  choice('feeCategory', ['standard', 'samoa-s7a']),
];

export const jobFields: NzField[] = [
  text('occupationCode'),
  ...flags(
    'genuineOfferInNZ',
    'employerCompliant',
    'accreditedAtApplication',
    'accreditedAtDecision',
  ),
  num('guaranteedWeeklyHours'),
  choice('contract', ['permanent', 'fixed', 'services']),
  ...counts('contractMonths', 'hourlyPay', 'annualPay', 'maximumWeeklyHours'),
  ...flags('sleepHoursExcluded', 'sleepExclusionVerified', 'occupationMatch'),
];

export const feeBand = choice('feeBand', ['A', 'B', 'C'], { set: 'band' });

const wageLock = [date('accrualStarted'), date('visaGranted')];
const smcRoutes = ['points', 'experience', 'trades'] as const;

export const smcFields: NzField[] = [
  choice('route', smcRoutes, { label: 'smcRoute' }),
  choice('invitedRoute', [...smcRoutes, 'none']),
  date('invitedOn'),
  bool('invitationCurrent'),
  choice('eoiDisclosure', ['accurate', 'under-review', 'declined']),
  ...wageLock,
  choice('skillLevel', ['one', 'two-three', 'four-five-or-unlisted']),
  choice('registration', ['held', 'not-required', 'required-missing']),
  ...flags('sr330Registration', 'anzscoQualificationOrSubstitution'),
  num('relevantWorkYears'),
  bool('contractRecordSustainable'),
  num('contractorNZSkilledMonths'),
  bool('independentMidwifeAuthorityAndRegistration'),
  choice('claim', ['income', 'registration', 'qualification']),
  choice('registrationPoints', [0, 3, 4, 5, 6], { set: 'regPoints' }),
  choice('qualification', [
    'doctorate',
    'nz-masters',
    'overseas-masters',
    'nz-postgrad',
    'overseas-postgrad',
    'nz-bachelor',
    'overseas-bachelor',
    'iqa-level10',
    'iqa-level9',
    'iqa-level8',
    'other',
  ]),
  ...flags('qualificationRecognised', 'holdsBachelor'),
  num('nzMastersFullTimeWeeks'),
  ...counts(
    'pointsMonthsInLast24',
    'pointsMonthsInLast36',
    'pointsMonthsInLast48',
    'directMonthsInLast10Years',
    'directNzMonthsInLast10Years',
    'additionalNzMonthsInWindow',
    'minimumAdditionalHourlyPay',
  ).map((field) => windowed(field)),
  ...flags('workEvidenceVerified', 'tradeListedAtAccrual').map((field) =>
    windowed(field),
  ),
  num('tradeQualificationLevel'),
  bool('tradeQualificationRelevant'),
  choice('tradeQualificationOrigin', ['nz', 'overseas']),
  num('nzCreditsExcludingRpl'),
  bool('overseasTradeIqa'),
];

const transport = group('transport', [
  bool('qualifyingBeforeRemoval'),
  date('aewvAppliedOn'),
  date('otherWorkVisaGrantedOn'),
  date('offerOn'),
  date('employmentSignedOn'),
  date('startedOn'),
  ...flags('busOperatorEligible', 'classFourFiveVehicleAndLicence'),
]);

export const workPeriodFields: NzField[] = [
  choice('kind', ['tier2', 'care', 'transport', 'high-pay'], {
    required: true,
    set: 'work',
  }),
  num('monthsInWindow', { required: true, max: MAX_MONTHS }),
  ...wageLock,
  text('occupationCode'),
  ...counts('guaranteedWeeklyHours', 'minimumHourlyPay'),
  choice(
    'visa',
    [
      'work',
      'critical-purpose-work',
      'interim-work-renewal',
      'other-interim-work',
      'WI21',
      'WI22',
      'other',
    ],
    { label: 'periodVisa', set: 'visa' },
  ),
  ...flags('occupationRequirementsVerified', 'maintainedRemovedOccupation'),
  num('archivedHourlyFloor'),
  bool('telecomLevelThreeCertificate'),
  date('visaAppliedOn'),
  transport,
];

// Older requests gave the filing visa and location here; the questionnaire
// asks for them once under common.residenceFiling.
const workResidence: NzField[] = [
  ...wageLock,
  windowed(list('periods', workPeriodFields)),
  windowed(bool('distinctMonthsAndEarningsVerified')),
  bool('maintainedRemovedOccupation'),
  num('archivedHourlyFloor'),
];

export const greenFields: NzField[] = [
  choice('tier', ['straight', 'work'], { set: 'tier' }),
  ...flags('rowRequirementsVerified', 'telecomLevelThreeCertificate'),
  num('contractorRelevantYears'),
  bool('independentMidwifeAuthorityAndRegistration'),
  ...workResidence,
];

export const sectorFields: NzField[] = [
  choice('category', ['care', 'transport'], { label: 'sectorCategory' }),
  when('category', 'transport')(transport),
  when('category', 'transport')(bool('maritimeCertificateHeld')),
  ...workResidence,
];

// A principal applicant cannot rely on prepaid ESOL.
const familyEnglish = (name: string, principal = false): NzField =>
  group(name, [
    choice(
      'method',
      [
        'test',
        'accepted-alternative',
        'alternative-under-review',
        'none',
        ...(principal ? [] : ['esol-paid']),
      ],
      { label: 'englishMethod', required: true, set: 'fmethod' },
    ),
    ...[
      choice('type', tests, { label: 'testName', required: true }),
      num('overall'),
      { name: 'skills', label: 'skills', type: 'tuple' } as NzField,
      {
        name: 'oetGrades',
        label: 'oetGrades',
        type: 'tuple',
        options: oetGrades,
      } as NzField,
      date('date', { label: 'testDate' }),
      bool('atTestCentre'),
    ].map(when('method', 'test')),
  ]);

export const partnerFields: NzField[] = [
  choice('goal', ['resident', 'direct-prv'], { label: 'partnerGoal' }),
  ...counts('partnerAge', 'monthsTogetherAfterBothAdult'),
  ...flags('metInPerson', 'eligibleRelationshipFormAndKinship'),
  choice('genuineStableEvidence', assessment),
  choice('separation', ['none', ...assessment], { set: 'separation' }),
  choice('earlierNonDeclaration', ['none', 'barred-eoi', ...assessment]),
  choice(
    'sponsorStatus',
    ['citizen', 'resident', 'australian-basis', 'other'],
    {
      set: 'sponsor',
    },
  ),
  bool('sponsorPrimarilyResidentInNz'),
  num('timesActedAsPartner'),
  date('lastActedAsPartner'),
  bool('sponsorFreeOfDeportationLiabilityAndS4Bar'),
  choice('sponsorCharacter', assessment),
  windowed(
    choice(
      'sponsorPoliceCertificates',
      ['provided', 'provided-unconfirmed', 'outstanding', 'not-required'],
      { set: 'sponsorPolice' },
    ),
  ),
  bool('earlierCategoryRequiredEnglish'),
  choice('earlierCategoryEnglish', assessment),
  windowed(numbers('citizenNzMonthsPerYear'), undefined, (record) =>
    record.citizenOffshore === false ? record.citizenLastReturn : undefined,
  ),
  bool('citizenOffshore'),
  date('citizenLastReturn'),
];

export const parentFields: NzField[] = [
  choice('relationship', ['parent', 'grandparent', 'guardian', 'ineligible'], {
    set: 'rel',
  }),
  ...flags(
    'bothBiologicalParentsDeceased',
    'bothDiedAndGuardianshipBeforeAdulthood',
    'mostRecentLegalGuardian',
  ),
  list(
    'children',
    [
      num('age', { label: 'childAge' }),
      ...flags('single', 'hasOwnChildren', 'financiallyDependent'),
    ],
    'parentChildren',
  ),
  choice('eoiChannel', ['online', 'paper']),
  choice('eoi', ['not-filed', 'in-pool', 'expired', 'revoked', 'invited']),
  date('invitationDate'),
  date('selectionDate'),
  choice('scheme', ['child', 'child-and-partner', 'two-children'], {
    set: 'scheme',
  }),
  list('sponsors', [
    num('age', { label: 'sponsorAge' }),
    ...flags('notDependentChild', 'currentUnconditionalCitizenOrResident'),
    windowed(num('yearsAsCitizenOrResident')),
    bool('normallyResidentInNz'),
    windowed(numbers('nzDaysInEachPriorYear')),
    ...flags('meetsOtherR4Conditions', 'acceptsSupportUndertaking'),
  ]),
  num('jointPartnerCohabitationMonths'),
  bool('jointPartnershipRecognised'),
  num('parentsSponsored'),
  list('incomePeriods', [
    date('from', { label: 'incomeFrom', required: true }),
    numbers('irdIncomePerSponsor', { required: true }),
  ]),
  familyEnglish('applicantEnglish'),
  bool('includesPartner'),
  familyEnglish('partnerEnglish'),
  choice('parentBoost', [
    'never-held',
    'covered',
    'insurer-bank-error-promptly-restored',
    'gap',
  ]),
  bool('outstandingBoostCrownDebt'),
];

export const investorFields: NzField[] = [
  choice('route', ['active', 'business'], { label: 'investmentRoute' }),
  group(
    'active',
    [
      choice('category', ['growth', 'balanced'], { label: 'aipCategory' }),
      choice('goal', ['resident', 'investment-conditions'], {
        label: 'aipGoal',
      }),
      ...counts('nominatedFunds', 'totalInvested'),
      choice('qualifyingInvestments', assessment),
      num('qualifyingPhilanthropy'),
      choice('cleanFundsAndTransfer', assessment),
      choice('fitAndProper', assessment),
      // BN3.5 is decided when the resident visa is granted.
      {
        ...choice('unacceptableRisk', ['none', ...assessment], {
          set: 'unacceptableRisk',
        }),
        when: (record) => record.goal !== 'investment-conditions',
      },
      date('approvalInPrinciple'),
      date('allInvestmentsCompleted'),
      bool('extensionGranted'),
      date('transferEvidenceFiled'),
      bool('currentContactDetailsProvided'),
      ...counts('eligibleBalancedTopUp', 'residentDaysDuringInvestment'),
      bool('retainedHoldingsAndUpdatedAddress'),
      date('interimEvidenceAndQuestionnaire'),
      date('finalEvidenceAndQuestionnaire'),
    ],
    { when: (record) => record.route === 'active' },
  ),
  group(
    'business',
    [
      choice('stage', ['work', 'residence'], { set: 'stage' }),
      num('workApplicationAge'),
      date('workApplicationDate'),
      familyEnglish('principalEnglish', true),
      windowed(
        num('cleanBankruptcyYears'),
        undefined,
        (record) => record.workApplicationDate,
      ),
      choice('fitAndProper', assessment),
      // BD9.70 is decided when the work visa is granted.
      {
        ...choice('unacceptableRisk', ['none', ...assessment], {
          label: 'businessRisk',
          set: 'businessRisk',
        }),
        when: (record) => record.stage !== 'residence',
      },
      num('reserveFunds'),
      list('experience', [
        choice('role', ['owner', 'senior-manager'], {
          label: 'experienceRole',
          required: true,
        }),
        num('years', { label: 'experienceYears', required: true }),
        num('weeklyHours', { required: true }),
        num('fullTimeEmployees', { required: true }),
        num('revenue', { required: true }),
      ]),
      choice('targetAndDueDiligence', assessment),
      ...flags('capitalAndOperatingPlan', 'holdsBusinessInvestorWorkVisa'),
      ...counts('acquisitionExcludingRealEstate', 'activeOwnershipMonths'),
      numbers('annualNzDays'),
      bool('retainedOwnershipAndSameApprovedBusiness'),
      choice('solventRegisteredAndCompliant', assessment),
      ...counts('currentFte', 'additionalNzFte', 'additionalJobMonths'),
      bool('workApplicationEvidenceComplete'),
    ],
    { when: (record) => record.route === 'business' },
  ),
];

export const religiousFields: NzField[] = [
  ...flags('inNz', 'holdsQualifyingWorkVisa'),
  ...counts('compliantVisaYears', 'qualifyingTrainingOrWorkYears'),
  choice('eligibleSponsorAndLongTermNeed', assessment),
  ...flags('sponsorshipUndertaking', 'qualifyingReligiousDutiesAndOffer'),
  {
    name: 'offerYears',
    label: 'offerYears',
    type: 'number-or',
    alternative: 'indefinite',
  },
  choice('welfareSinceWorkVisa', [
    'none',
    'claimed-or-granted',
    'tax-credit-or-unclear',
  ]),
  familyEnglish('principalEnglish', true),
];

const applicantFiling: NzField[] = [
  bool('filingFromOverseas'),
  choice(
    'currentVisa',
    [
      'work',
      'critical-purpose-work',
      'business-investor-work',
      'religious-work',
      'WI21',
      'WI22',
      'interim',
      'interim-work-renewal',
      'other-interim-work',
      'limited',
      'transit',
      'other-eligible-temporary-or-resident',
      'other',
      'none',
    ],
    { set: 'visa' },
  ),
  choice('statutoryBar', [
    'none',
    'section-150',
    'section-75A-cancellation',
    'liable-for-deportation',
  ]),
];

export const filingFields: NzField[] = [
  ...applicantFiling,
  ...flags(
    'atImmigrationControlArea',
    'visaWaiverAtControlArea',
    'eligibleForFirstResidenceAtControlArea',
    'hasOmittedRelationshipVisaDependant',
  ),
  list('dependentChildrenUnlawfullyInNz', [
    date('dateOfBirth', { label: 'childBirth' }),
    bool('lackOfRemovalRightDemonstrated'),
  ]),
];

export const feeFields: NzField[] = [bool('requiredFeePaid')];
export const lodgementFields: NzField[] = [
  bool('identityDocuments'),
  choice('levyBasis', [
    'ordinary',
    'samoan-citizen',
    'refugee-or-protected',
    'confirmed-exemption',
    'under-review',
  ]),
];

const certificate = [date('issued'), bool('reusable')];
export const evidenceFields: NzField[] = [
  group('medical', [
    ...certificate,
    bool('limited'),
    choice('generalAsLimited', assessment),
  ]),
  group('xray', certificate),
  bool('pregnant'),
  num('consecutiveMonthsInTbRiskCountries'),
  ...flags('freshMedicalRequested', 'freshXrayRequested'),
  windowed(bool('policeCountriesComplete')),
  list('police', [
    ...certificate,
    bool('isCitizenshipCountry'),
    windowed(num('monthsInCountryDuringLookback')),
    bool('provided'),
  ]),
  bool('policeWaiverGranted'),
];

export const healthFields: NzField[] = [
  choice('health', [
    'clear',
    'assessed-acceptable',
    'assessed-unacceptable',
    'excluded-from-waiver',
    'needs-assessment',
  ]),
  num('medicalCostNzd'),
  choice('medicalWaiver', decision),
  bool('familyOmission'),
  choice('character', [
    'clear',
    'statutory-bar',
    'waiver-required',
    'pending-charge',
    'security-review',
    'sanctions-review',
  ]),
  list('convictions', [
    date('convictionDate', { required: true }),
    num('imprisonmentMonths', { required: true }),
  ]),
  choice('specialDirection', decision),
  choice('characterWaiver', decision),
];

const testOnly = when('method', 'test');
export const englishFields: NzField[] = [
  choice('method', ['test', 'citizenship', 'qualification', 'none'], {
    label: 'englishMethod',
    required: true,
    set: 'method',
  }),
  ...[
    choice('test', tests, { label: 'testName', required: true }),
    num('score'),
    {
      name: 'grades',
      label: 'oetGrades',
      type: 'tuple',
      options: oetGrades,
    } as NzField,
    date('date', { label: 'testDate' }),
    bool('inPerson'),
  ].map(testOnly),
  ...[bool('eligibleCitizenship'), num('workOrStudyYearsInSixCountries')].map(
    when('method', 'citizenship'),
  ),
  ...[
    num('level'),
    ...flags('isBachelor', 'eligibleCountry'),
    num('academicYearsInSixCountries'),
    bool('assessedOrExempt'),
  ].map(when('method', 'qualification')),
];

export const englishOtherFields: NzField[] = [
  bool('testSpecificallyRequested'),
];
// Read for family members only.
const dependantEnglishFields: NzField[] = [
  ...englishOtherFields,
  choice('religiousEnglishBackground', assessment),
  bool('registeredForSmc'),
  choice('esol', ['paid-and-signed', 'declined', 'planned']),
];

export const dependantFields: NzField[] = [
  choice('relation', ['partner', 'child', 'other']),
  date('dateOfBirth'),
  bool('partnershipRequirementsMet'),
  choice(
    'relocationAuthority',
    ['right-evidenced', 'consent-evidenced', 'not-required', 'none'],
    { set: 'relocation' },
  ),
  ...flags('single', 'hasOwnChildren', 'financiallyDependent'),
  group('residenceFiling', applicantFiling, { label: 'dependantFiling' }),
  bool('identityDocuments'),
  ...healthFields,
  group('evidence', evidenceFields),
  group('english', englishFields),
  ...dependantEnglishFields,
  group('prvApplication', [
    date('firstArrival'),
    residentVisa,
    date('travelConditionsEnd'),
    historyConditions,
    list('trips', tripFields),
    group('travel', [...residentRecordFields, ...travelFields], {
      label: 'travelEvidence',
    }),
    group('prv', [...prvFields, ...prvCommitmentFields], {
      label: 'prvEvidence',
    }),
    bool('linkedToJointPrincipal'),
  ]),
];
