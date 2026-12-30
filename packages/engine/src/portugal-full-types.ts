import type { CefrLevel } from '@uk-immigration/policy-data';
import type {
  CountryColumn,
  CountryPathway,
  CountryResult,
} from './country-result';
import type { PtPathway, PtRequest, PtTrip } from './portugal';
import type { IsoDate } from './types';

export type PtOfficialReview = 'clear' | 'barred' | 'pending';

/** Lei 23/2007 art. 101 answers for a family reunification renewal. */
export interface PtFamilyRenewalEvidence {
  /** Whether the case concerns reunification with a refugee recognised by Portugal, on the evidence date (n.º 2). */
  familyRefugeeSponsor?: { recognised: boolean; assessedOn?: IsoDate };
  /** Own or rented housing, normal for a comparable family in the region and meeting safety and health rules (n.º 1(a)). */
  familyHousing?: 'meets' | 'not-met' | 'unclear';
  /** AIMA accepted that the shortfall has a cause not attributable to the family (n.º 4). */
  familyNotAttributable?: boolean;
  /** Integration measures (n.º 3); a humanitarian exemption (n.º 5) covers the measures only. */
  familyMeasures?: 'completed' | 'exempted' | 'not-completed';
  /** Knowledge of Portuguese and constitutional principles and values accepted (n.º 4). */
  familyKnowledgeAccepted?: boolean;
  /** Means suffice without counting social support (n.º 1(b), (4)). */
  familyMeansWithoutSupport?: boolean;
}

export interface PtLanguageEvidence {
  kind:
    | 'accepted'
    | 'ciple'
    | 'pla'
    | 'portuguese-school'
    | 'foreign-portuguese-school'
    | 'basic-course'
    | 'pan'
    | 'recognized-ple-test'
    | 'dual-certificate'
    | 'other'
    | 'none';
  recognized?: boolean;
  level?: CefrLevel;
  schoolYears?: number;
  courseHours?: number;
  accommodationRequested?: boolean;
}

export interface PtNationalityCrime {
  review?: PtOfficialReview;
  record?: 'none' | 'conviction';
  final?: boolean;
  imprisonment?: boolean;
  effective?: boolean;
  years?: number;
  totalYears?: number;
  punishableInPortugal?: boolean;
  category?: 'specified-serious-offence' | 'other';
  suspendedOrRehabilitationUnclear?: boolean;
}

export interface PtNationalityEvidence {
  statelessRecognized?: boolean;
  /** How the recognition was made: AIMA's Lei 47/2026 procedure or otherwise. */
  statelessRecognitionBasis?: 'lei-47-2026' | 'other';
  bornInOfficialPortugueseCountry?: boolean;
  officialPortugueseCountryNational?: boolean;
  languagePresumptionDisputed?: boolean;
  language?: PtLanguageEvidence;
  newLanguageAccepted?: boolean;
  cultureAccepted?: boolean;
  civicsAccepted?: boolean;
  declaration?: 'completed' | 'willing' | 'refused';
  /** Read aloud before the staff RNP art. 25-B(3) names, or excused by n.º 5. */
  declarationReadAloud?: boolean;
  crime?: PtNationalityCrime;
  security?: PtOfficialReview;
  sanctions?: PtOfficialReview;
  meansSources?: PtMeansEvidence['sources'];
  meansEvidenceAvailable?: boolean;
  means?: PtNationalityMeans;
  documentsReady?: boolean;
}

/** Means for naturalisation (RNP art. 25-C). The residence answers fill in a household left blank here. */
export interface PtNationalityMeans extends Pick<
  PtMeansEvidence,
  'region' | 'otherAdults' | 'dependantChildren'
> {
  /** Net income of the 12 months before filing, without the benefits art. 25-C(8) excludes. */
  incomeBeforeFilingEur?: number;
  /** Net monthly standard under Portaria 1563/2007 for this household. */
  monthlyStandardEur?: number;
}

export interface PtMeansEvidence {
  region?: 'mainland' | 'madeira' | 'azores';
  otherAdults?: number;
  dependantChildren?: number;
  sources?: (
    | 'employment'
    | 'self-employment'
    | 'pension'
    | 'savings'
    | 'scholarship'
    | 'support'
    | 'contributory-benefit'
    | 'solidarity-benefit'
    | 'other'
  )[];
  stable?: boolean;
  solidarityReliance?: boolean;
  supportedMonths?: number;
  /** Net countable resources, after applicable deductions. */
  monthlyEligibleEur?: number;
  /** Net monthly threshold as confirmed for this applicant, including any accepted relief. */
  confirmedMonthlyMinimumEur?: number;
  /** Includes classification of resources, household and any sponsor. */
  officialAssessment?: PtOfficialReview;
}

export interface PtResidenceEvidence {
  means?: PtMeansEvidence;
  accommodation?: 'documented' | 'alternative-proof' | 'none';
  housingTenure?: 'owned' | 'rented' | 'sublet' | 'hosted' | 'other';
  tax?:
    'compliant' | 'recognized-arrangement' | 'exempt' | 'arrears' | 'pending';
  socialSecurity?: PtResidenceEvidence['tax'];
  healthCoverage?:
    | 'sns-proof'
    | 'valid-insurance'
    | 'number-only'
    | 'unverified-policy'
    | 'none';
  language?: PtLanguageEvidence;
  travelDocumentValid?: boolean;
  criminalRecordAvailable?: boolean;
  statusCancellation?: PtOfficialReview;
  criminalSentence?: {
    /** Qualifying total imposed sentence, including suspended sentences where the applicable rule counts them. */
    totalYears?: number;
    scope?: 'complete' | 'uncertain';
    /** Dates for the Portuguese residence window, required for the permanent route. */
    permanentWindowVerified?: boolean;
    /** Use the qualifying total above or provide the convictions to aggregate. */
    convictions?: {
      date: IsoDate;
      years: number;
      fallsUnderPortugueseRule?: boolean;
      suspended?: boolean;
      expresslyCountedSuspendedOffence?: boolean;
    }[];
  };
  generalRefusal?: {
    review?: PtOfficialReview;
    sisAlert?: boolean;
    ucfeExclusion?: boolean;
    longestFinalPortuguesePrisonYears?: number;
    comparablePortugueseConvictions?: number;
  };
  fees?: {
    column?: 'left' | 'right';
    paid?: boolean;
    exemption?: 'confirmed' | 'unresolved' | 'none';
  };
}

export interface PtLongTermEvidence {
  operation?: 'grant' | 'replace' | 'retain' | 'recover';
  basis?: 'ordinary' | 'international-protection' | 'blue-card';
  currentCategory?:
    | 'qualifying'
    | 'study'
    | 'temporary-protection'
    | 'protection-pending'
    | 'seasonal'
    | 'posted-or-temporary-services'
    | 'diplomatic';
  protectionApplicationDate?: IsoDate;
  qualifyingProtectionGranted?: boolean;
  protectionContinuityVerified?: boolean;
  /** Asked only where the years depend on it (ptAsksProtectionGrant). */
  protectionGrantedOn?: IsoDate;
  protectionWithdrawal?: PtOfficialReview;
  /** Formal evidence that the relevant legal segments, including any weighted study, have been checked. */
  blueCard?: {
    issuedByPortugal?: boolean;
    continuousQualifyingEuFrom?: IsoDate;
    continuousPortugueseBlueCardFrom?: IsoDate;
    staysVerified?: boolean;
    euAbsences?: PtTrip[];
  };
  /** The trips explicitly accepted as work postings under art. 126(5). */
  acceptedWorkPostings?: PtTrip[];
  publicOrder?: PtOfficialReview;
  memberStateChecks?: PtOfficialReview;
  lossReason?: 'none' | 'absence' | 'fraud' | 'expulsion' | 'another-state';
  lossReview?: PtOfficialReview;
  lossException?: PtOfficialReview;
  formerBlueCard?: boolean;
  euAbsences?: PtTrip[];
}

export type PtInvestment =
  | { kind: 'jobs'; jobs?: number; lowDensity?: boolean }
  | {
      kind: 'research' | 'culture';
      eur?: number;
      lowDensity?: boolean;
      recipientQualified?: boolean;
    }
  | {
      kind: 'fund';
      eur?: number;
      maturityYears?: number;
      portugalShare?: number;
      portugueseLaw?: boolean;
    }
  | {
      kind: 'company';
      eur?: number;
      transaction?: 'incorporation' | 'capital-increase';
      permanentJobsCreated?: number;
      jobsMaintained?: number;
      permanentJobsMaintained?: number;
      jobPeriodConfirmed?: boolean;
      portugueseCompany?: boolean;
    }
  | {
      kind: 'legacy';
      historicalType?: 'capital' | 'property' | 'renovation';
      originalApplication?: IsoDate;
      protectedProceeding?: boolean;
      transition?: PtOfficialReview;
    };

export interface PtInvestmentEvidence extends PtFamilyRenewalEvidence {
  operation?: 'grant' | 'renew' | 'convert' | 'replace-permanent';
  holder?: 'investor' | 'family';
  /** Sponsor's initial ARI decision for a family grant, including simultaneous filings. */
  sponsorAriStatus?: 'approved' | 'pending' | 'refused';
  /** Current sponsor ARI validity. A pending first application may have no valid title yet. */
  sponsorAriValid?: boolean;
  relationshipContinues?: boolean;
  /** The family evidence establishes eligibility for reunification, including any applicable age or dependency requirements. */
  familyEvidenceAccepted?: boolean;
  /** The AIMA family reunification channel, based on where the family member is at filing. */
  familyApplicationChannel?: 'abroad' | 'in-portugal';
  /** A family renewal filed before Lei 61/2025 came into force keeps the earlier conditions. */
  filedBeforeFamilyRule?: boolean;
  entry?: 'schengen-visa' | 'visa-free' | 'other-legal' | 'irregular';
  lawfullyInPortugal?: boolean;
  firstEntry?: IsoDate;
  regularizedOn?: IsoDate;
  entryReview?: PtOfficialReview;
  visaRefusalGround?: boolean;
  socialRegistration?: 'registered' | 'not-required' | 'missing';
  qualifyingConviction?: boolean;
  convictionMaximumYears?: number;
  admissionReview?: PtOfficialReview;
  healthReview?: PtOfficialReview;
  domesticImmigrationAlert?: boolean;
  euRestrictiveMeasure?: boolean;
  foreignRecordDate?: IsoDate;
  accompanyingTaxEvidenceDate?: IsoDate;
  documentsReady?: boolean;
  investment?: PtInvestment;
  investedOn?: IsoDate;
  commercialVehicleQualified?: boolean;
  realEstateExposure?: boolean;
  investmentEvidenceAccepted?: boolean;
  maintenance?: 'maintained' | 'ended' | 'changed';
  investmentReview?: PtOfficialReview;
  permanentTerms?: PtOfficialReview;
}

export interface PtRenewalEvidence extends PtFamilyRenewalEvidence {
  filedOn?: IsoDate;
  receiptIssuedOn?: IsoDate;
  /** AIMA's renewal payment proof under DL 85-B/2025 art. 2(2). */
  paymentProofIssuedOn?: IsoDate;
  receiptExtendedThrough?: IsoDate;
  /** AIMA was processing the renewal the whole time between two cards. */
  processedBetweenCards?: boolean;
  /** True when renewed/submitted after a card expiry under an accepted exception. */
  lateSubmissionAccepted?: boolean;
  residencePermitCancelled?: boolean;
  servingSentence?: boolean;
  expulsionOrdered?: boolean;
  releasedOn?: IsoDate;
  purpose?:
    | 'employment'
    | 'self-employment'
    | 'highly-qualified'
    | 'study'
    | 'research'
    | 'entrepreneur'
    | 'labour-integration'
    | 'blue-card'
    | 'family-reunification'
    | 'other';
  purposeEvidence?: boolean;
  studyInterruptionAccepted?: boolean;
  studyEnrolled?: boolean;
  studyProgress?: boolean;
  feesAndInternshipEvidence?: boolean;
  contumacia?: 'none' | 'lifted' | 'active';
  publicOrder?: PtOfficialReview;
  euRestrictiveMeasure?: boolean;
}

export interface PtFreeMovementEvidence {
  operation?: 'grant' | 'retain';
  permanentRightAcquiredOn?: IsoDate;
  basis?: 'ordinary' | 'retained-family' | 'early-worker' | 'early-family';
  applicant?: 'eu-eea-swiss' | 'third-country-family' | 'andorra' | 'other';
  /** Sponsor eligibility during the period in which the family claim derives from the sponsor. */
  sponsorEligible?: boolean;
  relationship?:
    'spouse' | 'partner' | 'descendant' | 'ascendant' | 'other-family';
  relationshipVerified?: boolean;
  /** Individual residence permission for an art. 3(2) other-family case. */
  otherFamilyPermission?: PtOfficialReview;
  accompaniesOrJoins?: boolean;
  /** Dependency on first accompanying or joining the sponsor, where required. */
  dependant?: boolean;
  /** Start of the derived residence right, if different from the qualifying continuous period. */
  derivedResidenceFrom?: IsoDate;
  /** Start of qualifying continuous residence for the selected basis. */
  continuousResidenceFrom?: IsoDate;
  /** Whether both people had qualifying residence in Portugal throughout the required derived period. */
  qualifyingResidenceWithSponsor?: boolean;
  /** @deprecated A shared address is not a criterion. Use qualifyingResidenceWithSponsor. */
  livedWithSponsor?: boolean;
  absences?: (PtTrip & {
    reason?: 'ordinary' | 'military' | 'justified';
    /** Whether the absence was accepted under the applicable exception. */
    accepted?: boolean;
  })[];
  expulsionExecuted?: boolean;
  /** Accepted art. 7/9 evidence covering the whole required residence period. */
  historicalBasisReview?: PtOfficialReview;
  residenceBasis?:
    | 'worker'
    | 'self-employed'
    | 'student'
    | 'self-sufficient'
    | 'family'
    | 'retained-worker';
  identityAtEntryValid?: boolean;
  enrolledInRecognizedSchool?: boolean;
  /** Sponsor's qualifying basis throughout the overlapping residence in Portugal. */
  sponsorResidenceBasisEstablished?: boolean;
  sufficientResources?: boolean;
  healthInsuranceRequired?: boolean;
  healthInsuranceCovered?: boolean;
  workerStatusRetained?: boolean;
  retentionEvent?:
    'death' | 'departure' | 'divorce' | 'annulment' | 'partnership-ended';
  retainedAsSchoolChildOrCarer?: boolean;
  retainedBasis?:
    | 'worker'
    | 'self-employed'
    | 'resources-and-insurance'
    | 'qualifying-household'
    | 'none';
  earlyWorker?: {
    reason?: 'retirement' | 'permanent-disability' | 'cross-border';
    /** Date the worker stopped working due to retirement. */
    retiredOn?: IsoDate;
    retirementQualifies?: boolean;
    selfEmployedWithoutPension?: boolean;
    /** Date the worker stopped working due to permanent incapacity. */
    ceasedWorkOn?: IsoDate;
    continuousResidenceFrom?: IsoDate;
    /** Start of the qualifying work period, including any periods credited by law. */
    creditedWorkFrom?: IsoDate;
    portuguesePartnerException?: boolean;
    occupationalBenefit?: boolean;
    otherMemberStateWork?: boolean;
    /** Date the worker started working in another Member State while retaining residence in Portugal. */
    otherMemberStateWorkFrom?: IsoDate;
    returnsWeekly?: boolean;
  };
  earlyFamily?: {
    /** The family member resided in Portugal with the worker at the qualifying event. */
    residedInPortugalWithWorker?: boolean;
    /** @deprecated Use residedInPortugalWithWorker to record residence in the same country. */
    livedWithWorker?: boolean;
    workerEarlyRight?: boolean;
    workerDiedWhileWorking?: boolean;
    workerResidenceFrom?: IsoDate;
    deathDate?: IsoDate;
    occupationalDeath?: boolean;
    survivorLostPortugueseNationality?: boolean;
  };
  documents?: 'standard' | 'accepted-alternative' | 'missing-or-expired';
  publicRestrictions?: PtOfficialReview;
  feeMode?: 'digital' | 'in-person' | 'urgent' | 'address-only';
  feePaid?: boolean;
}

export interface PtPartnerEvidence {
  kind?: 'marriage' | 'civil-partnership' | 'none';
  relationshipFrom?: IsoDate;
  current?: boolean;
  portuguesePartner?: boolean;
  partnerPortugueseSince?: IsoDate;
  registrationAccepted?: boolean;
  /** Registered in the Portuguese civil registry when declaring (RNP art. 14(1), amended). */
  marriageRegistered?: boolean;
  courtRecognition?: boolean;
  /** A final decision of a Portuguese court recognises the union (RNP art. 14(2), amended). */
  courtDecisionFinal?: boolean;
  partnerStatementDate?: IsoDate;
  effectiveLinksEvidence?: boolean;
  commonPortugueseChild?: boolean;
  connectionReview?: PtOfficialReview;
  foreignService?:
    | 'none'
    | 'technical-or-compulsory'
    | 'nontechnical-or-voluntary'
    | 'unclear';
  serviceReview?: PtOfficialReview;
  documentsReady?: boolean;
  /** A declaration made on this date and still pending at the nationality reform. */
  pendingApplication?: IsoDate;
}

export interface PtFullRequest extends PtRequest {
  birthDate?: IsoDate;
  emancipation?: 'recognized' | 'none' | 'uncertain';
  emancipationFrom?: IsoDate;
  nationality?: PtNationalityEvidence;
  residence?: PtResidenceEvidence;
  permanentOperation?: 'grant' | 'replace' | 'retain';
  longTerm?: PtLongTermEvidence;
  investment?: PtInvestmentEvidence;
  renewal?: PtRenewalEvidence;
  freeMovement?: PtFreeMovementEvidence;
  partner?: PtPartnerEvidence;
}

export interface PtFullPathway extends CountryPathway {
  /**
   * The first and the last day to file the renewal of the card held, while it
   * can still be filed: neither filed yet nor past that last day, and the
   * permit not cancelled. The first day can be before the simulation date.
   */
  renewalWindow?: PtPathway['renewalWindow'];
}

export interface PtFullColumn extends CountryColumn {
  pathways: PtFullPathway[];
}

export interface PtFullResult extends CountryResult {
  columns: PtFullColumn[];
}
