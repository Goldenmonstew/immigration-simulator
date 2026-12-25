import {
  AU_FULL_PATHWAYS,
  AU_PERMANENT_SUBCLASSES,
  AU_TEMPORARY_SUBCLASSES,
  australiaGeneralNoFurtherStayField,
  australiaPathwaySet,
  australiaPaperReturnFeeFields,
  australiaPartnerStandardFeeField,
  australiaVisitorVisaFields,
  type AuFullPathId,
  type AuVisa,
} from '@uk-immigration/engine/australia';
import {
  auCharges,
  auPublicCriteria,
  australia2026_11,
  australiaSkilledParameters,
} from '@uk-immigration/policy-data/australia';
import type { auFormZh } from '../i18n/countries/australia-form';
import type { AustraliaDraft } from './australia-draft';
import { COUNTRY_NAMES } from './country-name-table';

type Suffix<P extends string> =
  Extract<
    keyof typeof auFormZh,
    `au.${P}.${string}`
  > extends `au.${P}.${infer S}`
    ? S
    : never;

export type AuFieldName = Suffix<'field'>;
export type AuOption = Suffix<'option'>;
export type AuSectionName = Suffix<'section'>;

export interface OptionTexts {
  /** Option labels that differ from the shared option text. */
  labels?: Partial<Record<AuOption, AuOption>>;
  /** Points added to the option labels. */
  points?: Partial<Record<AuOption, number>>;
}

export type AustraliaField = {
  name: string;
  label: AuFieldName;
  hint?: Suffix<'form'>;
  required?: boolean;
} & (
  | {
      type:
        | 'boolean'
        | 'date'
        | 'number'
        | 'integer'
        | 'null-date'
        | 'year-list'
        | 'scores'
        | 'pathway';
    }
  | {
      type: 'status-date';
      literals: readonly ('none' | 'never' | 'ongoing')[];
    }
  | ({
      type: 'choice';
      options: readonly AuOption[];
      displayValue?: string;
      hintDate?: string;
    } & OptionTexts)
  | { type: 'group'; fields: AustraliaField[] }
  | {
      type: 'list';
      fields: AustraliaField[];
      rowFields?: (row: object) => AustraliaField[];
      editRow?: (row: object, name: string, value: unknown) => object;
    }
  | ({
      type: 'union-group';
      literals: readonly AuOption[];
      fields: AustraliaField[];
    } & OptionTexts)
);

const bool = (name: AuFieldName, required = false): AustraliaField => ({
  name,
  label: name,
  type: 'boolean',
  required,
});
const date = (
  name: AuFieldName,
  required = false,
  label: AuFieldName = name,
  hint?: Suffix<'form'>,
): AustraliaField => ({ name, label, required, hint, type: 'date' });
const nullDate = (
  name: AuFieldName,
  hint?: Suffix<'form'>,
  required = false,
): AustraliaField => ({
  name,
  label: name,
  hint,
  required,
  type: 'null-date',
});
const statusDate = (
  name: AuFieldName,
  literals: readonly ('none' | 'never' | 'ongoing')[],
): AustraliaField => ({
  name,
  label: name,
  type: 'status-date',
  literals,
});
const number = (
  name: AuFieldName,
  label: AuFieldName = name,
  required = false,
): AustraliaField => ({
  name,
  label,
  required,
  type: 'number',
});
const integer = (
  name: AuFieldName,
  label: AuFieldName = name,
  required = false,
): AustraliaField => ({
  name,
  label,
  required,
  type: 'integer',
});
const choice = (
  name: string,
  options: readonly AuOption[],
  label: AuFieldName = name as AuFieldName,
  required = false,
): Extract<AustraliaField, { type: 'choice' }> => ({
  name,
  label,
  type: 'choice',
  options,
  required,
});
const group = (
  name: string,
  fields: AustraliaField[],
  label: AuFieldName = name as AuFieldName,
): AustraliaField => ({
  name,
  label,
  type: 'group',
  fields,
});

const subclasses = [
  ...AU_TEMPORARY_SUBCLASSES,
  ...AU_PERMANENT_SUBCLASSES,
] as const satisfies readonly AuOption[];

const locations = ['onshore', 'offshore', 'clearance'] as const;
const noFurtherStayOptions = [
  'clear',
  'waived-general',
  'waived-skilled',
  'waived',
  'waiver-pending',
  'barred',
] as const;
// "waived" is an earlier answer that did not say on which ground the waiver
// was granted.
const noFurtherStay = (
  label: AuFieldName = 'noFurtherStay',
): AustraliaField => ({
  name: 'noFurtherStay',
  label,
  type: 'choice',
  options: noFurtherStayOptions,
  labels: { waived: 'waived-unspecified' },
});
const section48Options = [
  'none',
  'qualifying-refusal',
  'qualifying-cancellation',
] as const;
const complianceOptions = ['complied', 'minor-breach', 'not-complied'] as const;
const findingOptions = ['confirmed', 'refused', 'pending'] as const;
const visitorFields: AustraliaField[] = [
  date(
    'visitorApplicationDate',
    false,
    'visitorApplicationDate',
    'visitorApplicationDateHint',
  ),
  {
    ...choice('visitorWaiver', [
      'not-waived',
      'waived-general',
      'waived-skilled',
    ]),
    hint: 'visitorWaiverHint',
    labels: {
      'waived-general': 'visitor-waived-general',
      'waived-skilled': 'visitor-waived-skilled',
    },
  },
  date(
    'visitorWaiverDate',
    false,
    'visitorWaiverDate',
    'visitorWaiverDateHint',
  ),
];

export const step0Fields: AustraliaField[] = [
  date('simulationDate', true, 'simulationDate', 'simulationDateHint'),
  { name: 'pathway', label: 'pathway', type: 'pathway' },
  date('dateOfBirth'),
  date('firstArrival', false, 'firstArrival', 'firstArrivalHint'),
  choice('locationAtApplication', locations),
  choice('locationAtDecision', locations),
  bool('permissibleOnshoreVisa'),
  { ...noFurtherStay(), hint: 'noFurtherStayHint' },
  choice('section48History', section48Options),
  choice('regionalLockException', ['instrument-confirmed', 'claimed', 'none']),
  choice('visaCompliance', complianceOptions),
  bool('sponsoredFullTime'),
  bool('hongKongPassport'),
  bool('hongKongPrimaryVisaTerms'),
  {
    name: 'visas',
    label: 'visas',
    hint: 'visasHint',
    type: 'list',
    fields: [
      choice('subclass', subclasses, 'subclass', true),
      date('from', true),
      date('to'),
      ...visitorFields,
    ],
  },
  {
    name: 'trips',
    label: 'trips',
    hint: 'tripsHint',
    type: 'list',
    fields: [date('departed', true), date('returned', true)],
  },
];

export function australiaStep0Fields(draft: AustraliaDraft): AustraliaField[] {
  const request = australiaScoped(draft);
  const showNoFurtherStay = australiaGeneralNoFurtherStayField(request);
  return step0Fields
    .filter(({ name }) => name !== 'noFurtherStay' || showNoFurtherStay)
    .map((field) => {
      if (field.type !== 'list' || field.name !== 'visas') return field;
      return {
        ...field,
        rowFields(row) {
          const {
            application,
            waiver,
            waiverDate,
            skilledOnly,
            checkedNonGrantDates,
          } = australiaVisitorVisaFields(request, row);
          const { visitorWaiver, visitorWaiverConfirmedOn } =
            row as Partial<AuVisa>;
          const date = checkedNonGrantDates[0];
          return field.fields.flatMap((entry) => {
            if (entry.name === 'visitorApplicationDate')
              return application ? [entry] : [];
            if (entry.name === 'visitorWaiverDate')
              return waiverDate ? [entry] : [];
            if (entry.name !== 'visitorWaiver' || entry.type !== 'choice')
              return [entry];
            if (!waiver) return [];
            return [
              {
                ...entry,
                hint: skilledOnly
                  ? 'visitorWaiverSkilledHint'
                  : date
                    ? 'visitorWaiverHint'
                    : 'visitorWaiverApprovalHint',
                hintDate: date,
                displayValue:
                  visitorWaiver === 'not-waived' &&
                  (!date || visitorWaiverConfirmedOn?.includes(date) === false)
                    ? ''
                    : undefined,
                options: entry.options.filter((option) =>
                  skilledOnly
                    ? option === 'waived-skilled'
                    : !!date || option !== 'not-waived',
                ),
              },
            ];
          });
        },
        editRow(row, name, value) {
          const next = { ...row, [name]: value };
          if (value === undefined) delete next[name];
          if (name !== 'visitorWaiver') return next;
          const previous = row as Partial<AuVisa>;
          if (value === 'not-waived') {
            const { checkedNonGrantDates } = australiaVisitorVisaFields(
              request,
              row,
            );
            next.visitorWaiverConfirmedOn = [
              ...new Set([
                ...(previous.visitorWaiverConfirmedOn ?? []),
                ...checkedNonGrantDates.slice(0, 1),
              ]),
            ];
          } else {
            delete next.visitorWaiverConfirmedOn;
            // A date attached to an old negative is not an approval date.
            if (previous.visitorWaiver === 'not-waived')
              delete next.visitorWaiverDate;
          }
          return next;
        },
      };
    });
}

export function australiaHistoricalPartnerVisaFields(draft: AustraliaDraft) {
  const application = draft.partnerApplication;
  if (
    !australiaDraftPathways(draft).includes('AU-PARTNER') ||
    application?.stream !== 'onshore' ||
    application.lodged >= draft.simulationDate
  )
    return [];
  // The evidence for the original combined lodgement, read for the partner
  // pathway alone.
  const partnerDraft = {
    ...draft,
    pathway: 'AU-PARTNER' as const,
    scope: undefined,
  };
  if (
    !(draft.visas ?? []).some((row) => {
      const fields = australiaVisitorVisaFields(
        australiaScoped(partnerDraft),
        row,
      );
      return fields.application || (fields.waiver && !fields.skilledOnly);
    })
  )
    return [];
  return australiaStep0Fields(partnerDraft).filter(
    ({ name }) => name === 'visas',
  );
}

export const englishFields: AustraliaField[] = [
  choice('passport', ['CA', 'NZ', 'IE', 'GB', 'US', 'other']),
  bool('functionalDeterminedAtInterview'),
  date('functionalApplicationDate'),
  {
    name: 'education',
    label: 'education',
    type: 'union-group',
    literals: ['none'],
    fields: [
      bool('allPrimaryInEnglish'),
      number('secondaryYearsInEnglish'),
      number('australianTertiaryYearsInEnglish'),
      number('completedAwardYearsInEnglish'),
    ],
  },
  {
    name: 'test',
    label: 'test',
    type: 'union-group',
    literals: ['none', 'not-yet'],
    fields: [
      choice(
        'name',
        [
          'ielts',
          'pte',
          'toefl',
          'cambridge',
          'celpip',
          'oet',
          'languagecert',
          'met',
        ],
        'name',
        true,
      ),
      date('date'),
      choice('format', ['approved', 'unapproved', 'single-skill-retake']),
      { name: 'components', label: 'components', type: 'scores' },
      number('overall'),
      choice('legacyOetLowestGrade', ['A', 'B', 'C', 'D', 'E']),
    ],
  },
];

export const feeFields: AustraliaField[] = [
  { ...bool('pacificRegionalPassport'), hint: 'pacificRegionalPassportHint' },
  integer('additionalAdults'),
  integer('additionalMinors'),
  bool('chargeablePrimaryApplicant'),
  integer('chargeableAdditionalAdults'),
  bool('additionalInstalmentsPaid'),
  bool('religiousNominationExemption'),
  number('employerAnnualTurnover'),
  bool('regionalPosition'),
  bool('paperReturnApplication'),
  {
    ...group('paperReturnChargeExemption', [
      bool('paperReturnChargeExempt'),
      date('paperReturnChargeEvidenceDate'),
    ]),
    hint: 'paperReturnChargeExemptionHint',
  },
  choice('partnerCategory', [
    'ordinary',
    'qualifying-current-300',
    'qualifying-former-300',
  ]),
  date(
    'partnerOnshoreStandardFeeConfirmedOn',
    false,
    'partnerOnshoreStandardFeeConfirmedOn',
    'partnerStandardFeeConfirmedOnHint',
  ),
  date(
    'partnerOffshoreStandardFeeConfirmedOn',
    false,
    'partnerOffshoreStandardFeeConfirmedOn',
    'partnerStandardFeeConfirmedOnHint',
  ),
  group(
    'citizenship',
    [
      choice('concessionCard', ['none', 'holder', 'listed-dependant']),
      bool('includedWithResponsibleParent'),
      integer('qualifyingPermanentForcesDays'),
      bool('otherExemption'),
      statusDate('previousApplicationWithTest', ['none']),
    ],
    'citizenshipFees',
  ),
];

export function australiaVisibleFeeFields(draft: AustraliaDraft) {
  const paper = australiaPaperReturnFeeFields(australiaScoped(draft));
  return feeFields.filter(({ name }) => {
    if (name === 'paperReturnApplication') return paper.method;
    if (name === 'paperReturnChargeExemption') return paper.exemption;
    if (
      name === 'partnerOnshoreStandardFeeConfirmedOn' ||
      name === 'partnerOffshoreStandardFeeConfirmedOn'
    )
      return false;
    return true;
  });
}

export function australiaPartnerFeeFields(draft: AustraliaDraft) {
  const { field } = australiaPartnerStandardFeeField(australiaScoped(draft));
  return feeFields.filter(({ name }) => name === field);
}

const assessmentGroup = group('assessment', [
  {
    ...choice(
      'kind',
      ['positive', 'negative', '485', 'awaiting'],
      'kind',
      true,
    ),
    // The shared "485" option is the visa itself.
    labels: { '485': 'assessment-485' },
  },
  date('issued'),
  date('expires'),
]);

export const nominationFields: AustraliaField[] = [
  {
    ...choice('status', ['pending', 'approved', 'withdrawn', 'refused']),
    // The shared "approved" option is the English test sitting.
    labels: { approved: 'nomination-approved' },
  },
  date('lodged'),
  date('approved'),
  bool('positionAvailable'),
  bool('fullTimeRenewable'),
  number('offeredYears'),
  number('annualSalary'),
  number('acceptedMarketRate'),
  choice('licensing', ['unregulated', 'licensed-or-eligible', 'ineligible']),
];

export const employerCommonFields: AustraliaField[] = [
  choice('exemption', [
    'none',
    'academic',
    'science',
    'regional-doctor',
    'legacy-457',
    'transitional-457',
    'high-income-457-482',
    '444-461',
  ]),
  choice('sponsorshipConduct', [
    'clear',
    'being-assessed',
    'disregarded',
    'adverse',
  ]),
  bool('trtPrimaryVisa'),
  bool('trtOccupationMatches'),
  choice('trtSkillsDemonstration', [
    'not-requested',
    'demonstrated',
    'outstanding',
  ]),
  bool('csolOccupation'),
  assessmentGroup,
  number('fullTimeExperienceYears'),
];

// A points invitation also has the score it states and, with a hint, whether
// that score's partner points still apply.
const invitationUnion = (
  name: string,
  label: AuFieldName,
  partnerPointsHint?: Suffix<'form'>,
): AustraliaField => ({
  name,
  label,
  type: 'union-group',
  literals: ['awaiting'],
  fields: [
    date('issued', true),
    date('deadline'),
    ...(partnerPointsHint
      ? [
          integer('score'),
          { ...bool('partnerPointsLost'), hint: partnerPointsHint },
        ]
      : []),
  ],
});
const pointsInvitations = (partnerPointsHint: Suffix<'form'>) =>
  group('invitations', [
    invitationUnion('AU-189-PT', 'invitation189', partnerPointsHint),
    invitationUnion('AU-190', 'invitation190', partnerPointsHint),
  ]);

const currentTest = australiaSkilledParameters.points.value;
const newTest = australiaSkilledParameters.points2027.value;
const reform = australiaSkilledParameters.pointsReform.value;

export const skillsFields: AustraliaField[] = [
  pointsInvitations('partnerPointsLostHint'),
  {
    ...choice('occupationList', ['MLTSSL', 'STSOL', 'other']),
    // The shared "other" option is a passport country.
    labels: { other: 'not-listed' },
  },
  group('occupationInInvitation', [
    { ...bool('occupationInInvitation189'), name: 'AU-189-PT' },
    { ...bool('occupationInInvitation190'), name: 'AU-190' },
  ]),
  assessmentGroup,
  choice('nomination', ['active', 'withdrawn', 'awaiting']),
  group('points', [
    { ...integer('overseasMonths'), hint: 'workMonthsHint' },
    { ...integer('australianMonths'), hint: 'workMonthsHint' },
    { ...integer('skillLevel1Months'), hint: 'skillLevelHint' },
    integer('skillLevel2Months'),
    integer('professionalMonths'),
    choice(
      'education',
      ['none', 'diplomaTradeOrAssessed', 'bachelor', 'doctorate'],
      'pointsEducation',
    ),
    { ...bool('priorityOccupation'), hint: 'priorityOccupationHint' },
    number('specialistStudyYears'),
    group('australianStudy', [
      bool('qualifying', true),
      number('academicYears'),
      integer('calendarMonths'),
    ]),
    bool('regionalCampusAndResidenceNoDistanceStudy'),
    bool('regionalCampusAndResidence'),
    bool('communityLanguageCredential'),
    {
      // Being single comes first: the shared "none" option read as if it were
      // for applicants without a partner, and gives no points.
      ...choice(
        'partner',
        ['singleOrAustralian', 'skilled', 'competent', 'none'],
        'partnerPoints',
      ),
      labels: { none: 'partner-not-qualifying' },
    },
    {
      name: 'partnerAtInvitation',
      label: 'partnerAtInvitation',
      hint: 'partnerAtInvitationHint',
      type: 'union-group',
      literals: ['singleOrAustralian', 'notIncluded'],
      labels: {
        singleOrAustralian: 'singleOrAustralianPartner',
        details: 'partnerIncluded',
      },
      points: { singleOrAustralian: newTest.partner.singleOrAustralian },
      fields: [
        { ...bool('partnerUnder45'), name: 'under45' },
        {
          ...choice(
            'education',
            ['doctorate', 'bachelor', 'other'],
            'partnerEducation',
          ),
          labels: {
            doctorate: 'doctorateDegree',
            bachelor: 'bachelorDegree',
            other: 'noDegree',
          },
        },
        {
          ...choice(
            'english',
            ['superior', 'proficient', 'other'],
            'partnerEnglish',
          ),
          labels: { other: 'belowProficient' },
        },
      ],
    },
  ]),
];

// Each Schedule 6D reads some points answers the other does not.
const currentTestOnly = [
  'overseasMonths',
  'australianMonths',
  'professionalMonths',
  'specialistStudyYears',
  'regionalCampusAndResidenceNoDistanceStudy',
  'partner',
] as const;
const newTestOnly = [
  'skillLevel1Months',
  'skillLevel2Months',
  'priorityOccupation',
  'regionalCampusAndResidence',
  'partnerAtInvitation',
] as const;

/** The points answers the test for a lodgement date does not read. */
export const australiaUnreadPoints = (simulationDate: string) =>
  simulationDate >= reform.newTestFrom ? currentTestOnly : newTestOnly;

/** The skills questions for the draft's lodgement date. */
export function australiaSkillsFields({
  simulationDate,
}: Pick<AustraliaDraft, 'simulationDate'>): AustraliaField[] {
  const unread = australiaUnreadPoints(simulationDate);
  const underNewTest = unread === currentTestOnly;
  return skillsFields.map((field) => {
    // The new test reads partner points at the invitation, the current one now.
    if (field.name === 'invitations' && underNewTest)
      return pointsInvitations('partnerPointsLostNewTestHint');
    if (field.name !== 'points' || field.type !== 'group') return field;
    const fields = field.fields.filter(
      ({ name }) => !unread.some((other) => other === name),
    );
    if (!underNewTest) return { ...field, fields };
    return {
      ...field,
      hint: 'newTestHint',
      fields: fields.map((child) =>
        child.name === 'education' && child.type === 'choice'
          ? {
              ...child,
              labels: {
                diplomaTradeOrAssessed: 'diplomaOrTrade',
                bachelor: 'bachelorDegree',
                doctorate: 'doctorateDegree',
              },
              points: newTest.education,
            }
          : child,
      ),
    };
  });
}

export const innovationFields: AustraliaField[] = [
  invitationUnion('invitation', 'invitation'),
  choice('achievement', ['accepted', 'submitted', 'none', 'refused']),
  bool('achievementsMatchInvitation'),
  choice('form1000', ['confirmed', 'awaiting-verification', 'missing']),
  choice('exceptionalBenefit', ['accepted', 'awaiting', 'refused']),
  choice('securityAssistance', ['accepted', 'awaiting', 'refused']),
];

export const regionalFields: AustraliaField[] = [
  { name: 'assessmentYears', label: 'assessmentYears', type: 'year-list' },
  bool('disputedAssessment'),
  choice('regionalCondition', [
    'complied',
    'outside-region',
    'class-confirmed',
    'class-claimed',
  ]),
  choice('changeNotice', complianceOptions),
  choice('evidenceAndInterview', complianceOptions),
  nullDate('hongKongOnlySince', 'hkNullDateHint'),
  choice('hongKongRegionalException', ['confirmed', 'claimed', 'none']),
];

// A combined 820/801 or 309/100 application that has already been lodged.
export const partnerApplicationField = group('partnerApplication', [
  date('lodged', true, 'partnerLodged'),
  choice('stream', ['onshore', 'offshore'], 'stream', true),
  bool('longTermRelationship'),
]);

export const partnerFields: AustraliaField[] = [
  choice('stream', ['onshore', 'offshore'], 'proposedStream'),
  choice('relationship', ['married', 'de-facto', 'intended-marriage', 'none']),
  bool('marriedByDecision'),
  date('relationshipFrom'),
  bool('sharedDependentChildAtLodgement'),
  integer('partnerAgeAtLodgement'),
  bool('registeredAtLodgement'),
  bool('humanitarianDeFactoException'),
  bool('compassionateDeFactoClaim'),
  choice('relationshipEvidenceAtLodgement', findingOptions),
  bool('eligiblePartnerStatus'),
  bool('eligibleAdultGuardianSponsor'),
  integer('priorSponsoredPeople'),
  statusDate('lastRelevantPartnerApplication', ['none']),
  choice('historyException', findingOptions),
  statusDate('parentVisaGrant', ['none']),
  choice('parentVisaException', findingOptions),
  bool('subclass204RestrictedAtLodgement'),
  bool('childOffenceBarApplies'),
  number('relevantSentenceMonths'),
  choice('sponsorOffenceException', findingOptions),
  bool('consentToDisclosure'),
  bool('sponsorPoliceCheckIfRequested'),
  bool('sponsorshipApprovedInForce'),
  choice('onshoreStatus', [
    'substantive',
    'schedule-3-satisfied',
    'needs-review',
    'transit',
  ]),
  noFurtherStay('partnerNoFurtherStay'),
  choice('section48History', section48Options, 'partnerSection48History'),
  bool('section48LodgementRequirementsMet'),
  bool('temporaryStageGranted'),
  group('temporaryGrant', [
    choice('basis', ['ordinary', 'ministerial'], 'basis', true),
    date('decisionDate'),
  ]),
  bool('continuingSponsorship'),
  choice('relationshipAtDecision', [
    'continuing',
    'ended',
    'death',
    'family-violence',
    'child-orders',
  ]),
  choice('exceptionEvidence', findingOptions),
  bool('enteredAfterApplication'),
  bool('offshoreHumanitarianRelationshipDisclosed'),
];

export const rrvFields: AustraliaField[] = [
  choice(
    'status',
    ['current-pr', 'former-pr', 'former-citizen', 'cancelled-pr', 'never'],
    'rrvStatus',
  ),
  integer('qualifyingDays'),
  choice('ties', ['confirmed', 'refused', 'pending', 'none']),
  bool('tiesDepartureRequirements'),
  number('continuousAbsenceYears'),
  choice('longAbsenceReasons', findingOptions),
  choice('familyBasis', ['qualifying-155', 'qualifying-157', 'none']),
  choice('compassionateDeparture', ['confirmed', 'refused', 'pending', 'none']),
  date('absentSince'),
  choice('compassionateAbsence', findingOptions),
  bool('returnApplicationBar'),
];

export const citizenshipFields: AustraliaField[] = [
  choice('medicalBranch', [
    'none',
    'incapacity-claimed',
    'incapacity-confirmed',
    'sensory-claimed',
    'sensory-confirmed',
  ]),
  bool('understandsApplication'),
  group('scv', [date('firstGrant', true), bool('continuousEligible')]),
  bool('permanentAtApplication'),
  bool('permanentAtDecision'),
  choice('otherResidenceBasis', findingOptions),
  statusDate('confinementEnded', ['none', 'ongoing']),
  choice('confinementDiscretion', findingOptions),
  {
    name: 'test',
    label: 'citizenshipTest',
    type: 'union-group',
    literals: ['awaiting', 'retest-pending'],
    fields: [
      integer('correct', 'correct', true),
      integer('valuesCorrect', 'valuesCorrect', true),
    ],
  },
  choice(
    'character',
    ['confirmed', 'refused', 'pending', 'no-known-record', 'record'],
    'citizenshipCharacter',
  ),
  bool('policeCertificatesIfRequired'),
  choice('identity', findingOptions),
  bool('securityBar'),
  bool('currentCriminalBar'),
  {
    name: 'lastPrisonSentence',
    label: 'lastPrisonSentence',
    type: 'union-group',
    literals: ['none'],
    fields: [
      number('months', 'months', true),
      date('firstFreeDay', true),
      bool('seriousRepeatOffender'),
    ],
  },
  statusDate('mostRecentCessation', ['never']),
  choice('intention', [
    'reside',
    'links-confirmed',
    'links-claimed',
    'no-links',
  ]),
  bool('inAustraliaAtApproval'),
  choice('approvalAbroadException', findingOptions),
  bool('willingToPledge'),
  choice('minorEvidence', findingOptions),
];

export const publicInterestFields: AustraliaField[] = [
  bool('officialPassport'),
  choice('passportException', ['pending', 'accepted']),
  choice('health', [
    'cleared',
    'no-known-condition',
    'cost-risk',
    'cost-finding',
    'waiver-granted',
    'waiver-refused',
    'public-health-failure',
  ]),
  choice('character', [
    'clear-history',
    'other-record',
    'statutory-failure',
    'favourable-decision',
  ]),
  number('prisonSentenceMonths'),
  choice('policeDocuments', [
    'supplied',
    'not-requested',
    'outstanding',
    'waiver-pending',
    'waived',
  ]),
  // The shared "adverse" option is a finding on sponsorship benefits, "cleared"
  // names the medical officer, and "outstanding" is evidence still to supply.
  {
    ...choice('securityAndForeignPolicy', ['cleared', 'adverse', 'pending']),
    labels: { cleared: 'review-cleared', adverse: 'adverse-assessment' },
  },
  {
    ...choice('criticalTechnology', [
      'cleared',
      'adverse',
      'pending',
      'sensitive-field',
    ]),
    labels: { cleared: 'review-cleared', adverse: 'adverse-assessment' },
  },
  {
    ...choice('commonwealthDebt', ['none', 'arranged', 'outstanding']),
    labels: { outstanding: 'debt-outstanding' },
  },
  bool('valuesSigned'),
  bool('noOtherApplicantOfValuesAge'),
  bool('childInterestsSatisfied'),
  bool('settlementWithoutUndueDifficulty'),
  bool('permanentSettlementAndSupport'),
  group('integrity', [
    bool('identityEstablished', true),
    bool('accurateDocuments', true),
    nullDate('lastIdentityRefusal', 'refusalNullDateHint', true),
    nullDate('lastDocumentRefusal', 'refusalNullDateHint', true),
    choice('documentWaiver', ['pending', 'granted']),
  ]),
  bool('returnBan5001'),
  nullDate('removedOn', 'removedNullDateHint'),
  choice('removalWaiver', ['pending', 'granted']),
  group('sponsoredStudy', [
    bool('applies', true),
    number('courseMonths'),
    number('yearsOutsideSinceCeasing'),
    choice('support', ['granted', 'pending', 'none']),
  ]),
  choice('temporaryInsurance', ['maintained', 'not-applicable', 'lapsed']),
];

export { AU_FULL_PATHWAYS, type AuFullPathId };

const list = (items: readonly string[], locale: 'zh-CN' | 'en') =>
  locale === 'en'
    ? `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`
    : items.join('、');

/** Fills policy dates, visa lists and periods in questionnaire and policy text. */
export function withAustraliaPolicy(text: string, locale: 'zh-CN' | 'en') {
  if (!text.includes('{')) return text;
  const { appliedFrom, subclasses } =
    auPublicCriteria.visitorNoFurtherStay.value;
  const skilled = auPublicCriteria.skilledWaiverVisas.value;
  const others = skilled.subclasses;
  return text
    .replaceAll(
      '{returnMovementRecordFrom}',
      auCharges.returnVisa.value.movementRecordFrom,
    )
    .replaceAll('{visitorFrom}', appliedFrom)
    .replaceAll('{visitorSubclasses}', list(subclasses, locale))
    .replaceAll(
      '{skilledWaiverVisas}',
      locale === 'en'
        ? `General Skilled Migration visa (subclasses ${list(skilled.generalSkilled, locale)}) or a subclass ${others.slice(0, -1).join(', ')} or ${others.at(-1)} visa`
        : `General Skilled Migration 签证（${list(skilled.generalSkilled, locale)} 类）或 ${list(others, locale)} 类签证`,
    )
    .replaceAll(
      '{pacificCountries}',
      list(
        auCharges.pacificRegionalCountries.value.map(
          (code) => COUNTRY_NAMES[locale][code],
        ),
        locale,
      ),
    )
    .replaceAll(
      '{permanentMonths}',
      String(australia2026_11.values.citizenshipPermanentMonths.value),
    )
    .replaceAll('{invitationDayFrom}', reform.invitationDayFrom)
    .replaceAll('{eoiUpdatesFrom}', reform.eoiUpdatesFrom)
    .replaceAll('{currentTestDays}', String(reform.currentTestInvitationDays))
    .replaceAll('{currentTestUntil}', reform.currentTestUntil)
    .replaceAll(
      '{currentTestWeeklyHours}',
      String(currentTest.employedWeeklyHours),
    )
    .replaceAll('{newTestFrom}', reform.newTestFrom)
    .replaceAll('{newTestWorkMonths}', String(newTest.workMonths))
    .replaceAll('{newTestWorkYears}', String(newTest.workYearsWindow))
    .replaceAll('{newTestWeeklyHours}', String(newTest.employedWeeklyHours))
    .replaceAll('{partnerMaxAge}', String(newTest.partner.maxAge));
}

/** The s22(2) question applies only while citizenship is assessed. */
export const assessesCitizenship = (
  draft: Pick<AustraliaDraft, 'pathway' | 'scope'>,
) => australiaDraftPathways(draft).includes('AU-CITIZENSHIP');
export const citizenshipExemptionField = 'bornInAustraliaOrFormerCitizen';
/** Asked next to the first arrival date and stored with the citizenship answers. */
export const citizenshipExemptionFields: AustraliaField[] = [
  {
    ...choice(citizenshipExemptionField, [
      'born-in-australia',
      'former-citizen',
      'none',
    ]),
    hint: 'bornInAustraliaOrFormerCitizenHint',
  },
];

/**
 * The draft as the engine reads it: a scoped draft assesses its scope, and
 * any other draft the pathway it names (`pathways` is never read from it).
 */
export function australiaScoped<T extends Pick<AustraliaDraft, 'scope'>>(
  draft: T,
) {
  return { ...draft, pathways: draft.scope };
}

/** The pathways a draft assesses, in assessment order. */
export function australiaDraftPathways(
  draft: Pick<AustraliaDraft, 'pathway' | 'scope'>,
) {
  return australiaPathwaySet(australiaScoped(draft));
}

export const secondInstalmentField: AustraliaField = bool(
  'secondInstalmentPaid',
);
export const nominationStreams = ['AU-186-TRT', 'AU-186-DE'] as const;

/**
 * Every answer the questionnaire asks for, by step: where its record sits in
 * the draft and its fields. A scoped draft shows, checks and assesses only
 * the fields its pathways read (australiaFieldShown).
 */
export const australiaStepRecords: {
  step: number;
  record: string[];
  fields: AustraliaField[];
}[] = [
  { step: 0, record: [], fields: step0Fields },
  { step: 0, record: ['citizenship'], fields: citizenshipExemptionFields },
  { step: 1, record: ['english'], fields: englishFields },
  { step: 1, record: [], fields: [secondInstalmentField] },
  { step: 1, record: ['fees'], fields: feeFields },
  { step: 2, record: ['employer'], fields: employerCommonFields },
  ...nominationStreams.map((stream) => ({
    step: 2,
    record: ['employer', 'nominations', stream],
    fields: nominationFields,
  })),
  { step: 3, record: ['skills'], fields: skillsFields },
  { step: 3, record: ['innovation'], fields: innovationFields },
  { step: 4, record: ['regional'], fields: regionalFields },
  { step: 5, record: [], fields: [partnerApplicationField] },
  { step: 5, record: ['partner'], fields: partnerFields },
  { step: 5, record: ['rrv'], fields: rrvFields },
  { step: 6, record: ['citizenship'], fields: citizenshipFields },
  { step: 6, record: ['publicInterest'], fields: publicInterestFields },
];

const all = AU_FULL_PATHWAYS;
const except = (...ids: AuFullPathId[]) =>
  all.filter((id) => !ids.includes(id));
const visa = except('AU-CITIZENSHIP');
const employer: AuFullPathId[] = ['AU-186-TRT', 'AU-186-DE'];
const points: AuFullPathId[] = ['AU-189-PT', 'AU-190'];
const hongKong: AuFullPathId[] = ['AU-189-HK', 'AU-191-HK'];
// The pathways with a second instalment (all but 191 and partner) and the
// English evidence that can discharge it.
const instalment: AuFullPathId[] = [
  ...employer,
  ...points,
  ...hongKong,
  'AU-858',
];
const publicInterest = except('AU-RRV', 'AU-CITIZENSHIP');

/**
 * Which pathways' assessment reads each answer, from the engine code
 * (australia-full, -check, -common, -fees, -skilled, -family and the
 * timeline). Keys are answer paths without row numbers; an unlisted field
 * follows its record or group. A field shows in a scoped draft only when one
 * of its pathways reads it. The web keeps every answer of a step it shows
 * (no scope), so steps 2–5 list only the pathways that step is shown for:
 * the partner answers the Resident Return visa reads are the general 8503
 * answer's fallback (australia-check withNoFurtherStay).
 */
export const australiaFieldPathways: Readonly<
  Record<string, readonly AuFullPathId[]>
> = {
  simulationDate: all,
  pathway: all,
  // Age is read by every pathway but the Resident Return visa.
  dateOfBirth: except('AU-RRV'),
  // Last entry for visitor visas (8503) and the time records.
  firstArrival: all,
  'citizenship.bornInAustraliaOrFormerCitizen': ['AU-CITIZENSHIP'],
  locationAtApplication: visa,
  locationAtDecision: all,
  permissibleOnshoreVisa: [...employer, ...points, 'AU-858'],
  noFurtherStay: visa,
  // 190 is a class listed in reg 2.12, which section 48 never bars.
  section48History: except('AU-190', 'AU-CITIZENSHIP'),
  regionalLockException: ['AU-186-DE', ...points, 'AU-858'],
  visaCompliance: ['AU-191', ...hongKong],
  sponsoredFullTime: ['AU-186-TRT'],
  hongKongPassport: hongKong,
  hongKongPrimaryVisaTerms: hongKong,
  visas: all,
  trips: all,
  english: instalment,
  'english.functionalApplicationDate': [...employer, ...hongKong, 'AU-858'],
  secondInstalmentPaid: [...employer, ...hongKong, 'AU-858'],
  'fees.pacificRegionalPassport': visa,
  'fees.additionalAdults': publicInterest,
  'fees.additionalMinors': publicInterest,
  'fees.chargeablePrimaryApplicant': employer,
  'fees.chargeableAdditionalAdults': instalment,
  'fees.additionalInstalmentsPaid': instalment,
  'fees.religiousNominationExemption': employer,
  'fees.employerAnnualTurnover': employer,
  // Direct Entry always pays the nomination charge.
  'fees.regionalPosition': ['AU-186-TRT'],
  'fees.paperReturnApplication': ['AU-RRV'],
  'fees.paperReturnChargeExemption': ['AU-RRV'],
  'fees.partnerCategory': ['AU-PARTNER'],
  'fees.partnerOnshoreStandardFeeConfirmedOn': ['AU-PARTNER'],
  'fees.partnerOffshoreStandardFeeConfirmedOn': ['AU-PARTNER'],
  'fees.citizenship': ['AU-CITIZENSHIP'],
  'employer.exemption': employer,
  'employer.sponsorshipConduct': employer,
  'employer.trtPrimaryVisa': ['AU-186-TRT'],
  'employer.trtOccupationMatches': ['AU-186-TRT'],
  'employer.trtSkillsDemonstration': ['AU-186-TRT'],
  'employer.csolOccupation': ['AU-186-DE'],
  'employer.assessment': ['AU-186-DE'],
  'employer.fullTimeExperienceYears': ['AU-186-DE'],
  // A stream missing from a list that has any record has no nomination, so
  // each stream reads whether the other has a record.
  'employer.nominations': employer,
  'skills.invitations': points,
  'skills.invitations.AU-189-PT': ['AU-189-PT'],
  'skills.invitations.AU-190': ['AU-190'],
  'skills.occupationList': points,
  'skills.occupationInInvitation': points,
  'skills.occupationInInvitation.AU-189-PT': ['AU-189-PT'],
  'skills.occupationInInvitation.AU-190': ['AU-190'],
  'skills.assessment': points,
  'skills.nomination': ['AU-190'],
  'skills.points': points,
  // The new test gives regional study points to state nominees only.
  'skills.points.regionalCampusAndResidence': ['AU-190'],
  innovation: ['AU-858'],
  'regional.assessmentYears': ['AU-191'],
  'regional.disputedAssessment': ['AU-191'],
  'regional.regionalCondition': ['AU-191'],
  'regional.changeNotice': ['AU-191'],
  'regional.evidenceAndInterview': ['AU-191'],
  'regional.hongKongOnlySince': ['AU-191-HK'],
  'regional.hongKongRegionalException': ['AU-191-HK'],
  partnerApplication: ['AU-PARTNER', 'AU-RRV'],
  'partnerApplication.stream': ['AU-PARTNER'],
  'partnerApplication.longTermRelationship': ['AU-PARTNER'],
  partner: ['AU-PARTNER'],
  'partner.noFurtherStay': ['AU-PARTNER', 'AU-RRV'],
  rrv: ['AU-RRV'],
  citizenship: ['AU-CITIZENSHIP'],
  'publicInterest.officialPassport': visa,
  'publicInterest.passportException': visa,
  'publicInterest.character': visa,
  'publicInterest.prisonSentenceMonths': visa,
  'publicInterest.returnBan5001': visa,
  'publicInterest.removedOn': publicInterest,
  'publicInterest.removalWaiver': publicInterest,
  'publicInterest.health': publicInterest,
  'publicInterest.policeDocuments': publicInterest,
  'publicInterest.securityAndForeignPolicy': publicInterest,
  'publicInterest.commonwealthDebt': publicInterest,
  'publicInterest.valuesSigned': publicInterest,
  'publicInterest.noOtherApplicantOfValuesAge': publicInterest,
  'publicInterest.integrity': publicInterest,
  'publicInterest.childInterestsSatisfied': publicInterest,
  'publicInterest.temporaryInsurance': publicInterest,
  'publicInterest.criticalTechnology': except(
    'AU-190',
    'AU-PARTNER',
    'AU-RRV',
    'AU-CITIZENSHIP',
  ),
  'publicInterest.permanentSettlementAndSupport': ['AU-PARTNER', 'AU-858'],
  'publicInterest.settlementWithoutUndueDifficulty': except(
    'AU-PARTNER',
    'AU-RRV',
    'AU-CITIZENSHIP',
  ),
  // The 189 Hong Kong stream and partner visas have no 5010 criterion.
  'publicInterest.sponsoredStudy': except(
    'AU-189-HK',
    'AU-PARTNER',
    'AU-RRV',
    'AU-CITIZENSHIP',
  ),
};

/** The pathways that read an answer: its own entry, else its record's. */
export function australiaFieldReaders(path: readonly string[]) {
  for (let end = path.length; end > 0; end--) {
    const readers = australiaFieldPathways[path.slice(0, end).join('.')];
    if (readers) return readers;
  }
}

/** Whether a draft scoped to these pathways shows an answer. */
export const australiaFieldShown = (
  scope: readonly AuFullPathId[] | undefined,
  path: readonly string[],
) =>
  !scope ||
  (australiaFieldReaders(path) ?? all).some((id) => scope.includes(id));
