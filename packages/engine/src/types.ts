import type {
  CefrLevel,
  IncomeSupportPremium,
  Route,
  RouteGroup,
  RuleSetId,
  RULE_SET_IDS,
  SourceRef,
  ukStudentFunds,
} from '@uk-immigration/policy-data';
import type { RenewedCard } from './pilot';

/** YYYY-MM-DD */
export type IsoDate = string;

/** Language of the engine's user-facing texts. */
export type Locale = 'zh-CN' | 'en';

// ---------- Input ----------

export interface PersonTimeline {
  dateOfBirth: IsoDate;
  /** Passport nationality code, normally ISO 3166-1 alpha-3, e.g. 'IND'. */
  nationality: string;
  episodes: ImmigrationEpisode[];
  absences: Absence[];
  incomeYears: IncomeYear[];
  benefits: BenefitEpisode[];
  relationships: Relationship[];
  /** Missing = not provided. */
  english?: EnglishEvidence;
  /**
   * Checked evidence for the fifteen-year exception on this application date
   * (EL 1.1(d) or KoLL 3.2/4.14), including residence in the UK, the A2
   * qualification and teacher confirmation against the stated level.
   * Missing = not verified.
   */
  englishFifteenYearException?: {
    applicationDate: IsoDate;
    teacherAssessedAgainst: 'B1' | 'B2';
  };
  /** Life in the UK test. Missing = not provided. */
  lifeInTheUk?: { passed: true } | { exempt: true };
  /**
   * Physical or mental condition that exempts the minimum earnings
   * requirement (SRC-001 p15). Age exemptions are derived from dateOfBirth.
   */
  earningsExemptHealth?: boolean;
  // Coarse fields that only need to trigger a short circuit or the 20-year
  // pathway; details go to regulated advice.
  criminalRecord: CriminalEvent[];
  immigrationBreaches: ImmigrationBreach[];
  /** Missing = not provided. */
  governmentDebt?: GovernmentDebt;
  /**
   * Principal timelines only: the principal already holds settlement (or
   * became a British citizen), granted on `date` from permission on `route`
   * (SW 39.1(b)). Missing = not settled.
   */
  settled?: { date: IsoDate; route: Route };
  /**
   * Principal timelines only: a comparison takes the principal as settled on
   * this day, by any route, as the dependant's projected date does
   * (`principalSettles`, contracts §24). Read for the partners and children of
   * a Skilled Worker or Global Talent principal and the children of a partner
   * on the 10-year family route, under current law only. Never asked for.
   */
  takenAsSettledOn?: IsoDate;
  /** Explicit application as the child of an already settled Skilled Worker. */
  skilledWorkerSettledChild?: boolean;
  /** Evidence for SW 39.1(b)(ii) and Appendix Children. */
  skilledWorkerChildBirth?: SkilledWorkerChildBirth;
  /** HC 791 settlement after 5 years, answered for the application on `date`. */
  skilledWorkerFiveYear?: SkilledWorkerFiveYear;
  /**
   * Repayment of asylum support costs (SRC-001 p8 note 1, p39, p47).
   * NOT_REQUIRED = never received asylum support, or not required to repay;
   * REPAID = repaid in full; ON_PLAN = keeping up with an agreed repayment
   * plan; OUTSTANDING = owed and neither repaid nor on a plan.
   * Read for PROTECTION_WORK_AND_STUDY and CORE_PROTECTION only.
   * Missing = not provided.
   */
  asylumSupportRepayment?:
    'NOT_REQUIRED' | 'REPAID' | 'ON_PLAN' | 'OUTSTANDING';
  /**
   * Current law, protection main applicants: the person's refugee status or
   * humanitarian protection has been revoked or renounced (Appendix
   * Settlement Protection STP 4.1). Missing = not revoked or renounced.
   */
  protectionStatusRevoked?: boolean;
  /**
   * Current law, 5-year Appendix FM partner route: cash savings of the
   * applicant and partner combined, including those of a dependent child
   * aged 18 or over (E-LTRP.3.2(g)), in GBP. Missing = not provided.
   */
  cashSavings?: number;
  /**
   * Current law, 5-year Appendix FM partner route: the partner receives one
   * of the benefits listed in E-LTRP.3.3(a). Missing = no.
   */
  partnerSpecifiedBenefit?: boolean;
  familyMaintenance?: FamilyMaintenanceAnswers;
}

export interface FamilyMaintenanceAnswers {
  /** The application assessed by the evidence and accommodation answers. */
  applicationDate?: IsoDate;
  /** Income Support rates are looked up on the decision date. */
  decisionDate?: IsoDate;
  adultCoupleWithOnlyChildDependants?: boolean;
  dependentChildren?: number;
  /** Only read these amounts once the applicable premiums have been verified. */
  premiumCounts?: Partial<Record<IncomeSupportPremium, number>>;
  premiumsConfirmed?: boolean;
  weeklyNetIncome?: number;
  cashSavings?: number;
  weeklyHousing?: number;
  weeklyCouncilTax?: number;
  evidence?: boolean;
  accommodation?: boolean;
}

export interface SkilledWorkerChildBirth {
  bornInUk?: boolean;
  birthCertificate?: boolean;
  filing?: {
    date: IsoDate;
    notIndependent?: boolean;
    care?: boolean;
    otherParent?:
      | 'SETTLED_OR_BRITISH'
      | 'SETTLING_WITH_CHILD'
      | 'SOLE_SURVIVING_OR_RESPONSIBILITY'
      | 'SERIOUS_AND_COMPELLING'
      | 'NONE';
  };
}

/**
 * HC 791 answers for a Skilled Worker settlement application: the refusal,
 * one answer for every filing date, and the SW 21.2(a) and row A answers,
 * one set per filing date: for `date` here and for other dates in
 * `filings` (review221-7).
 */
export interface SkilledWorkerFiveYear extends SkilledWorkerFiveYearFiling {
  /** SW 19.2(e)(i): refused settlement as a Skilled Worker on an application made on or after 2027-01-27. */
  refused?: boolean;
  /** `refused` false is what a comparison assumes, not an answer (contracts §24). */
  refusedAssumed?: true;
  /** The SW 21.2(a) and row A answers for other filing dates, by date. */
  filings?: SkilledWorkerFiveYearFiling[];
}

/** The SW 21.2(a) and row A answers for a filing on `date`. */
export interface SkilledWorkerFiveYearFiling {
  date: IsoDate;
  /** SW 21.2(a): the 5-year period includes permission granted on an application made before 2025-05-12. */
  appliedBefore?: boolean;
  /**
   * SW 23A.3 row A, SW 23A.5–23A.7: earnings of at least £25,000 from the
   * sponsor in the 12 months ending on `date` or, if self-employed, in the
   * last full financial year before it, after any adjustment for unpaid
   * absence or reduced pay (SW 23A.7).
   */
  careEarnings?: boolean;
}

export interface SkilledWorkerRowE {
  date: IsoDate;
  /** Whether the qualifying period included sponsored Tier 2 work in a listed SOC 2010 code. */
  qualifying?: boolean;
  /** Last Tier 2 SOC when the SW 14.5(c) continuity conditions are all met, or false. */
  transitionSoc?: string | false;
  weeklyHours?: number;
  /** Eligible annual pay for all sponsored hours, excluding SW 14.5(a) allowances. */
  eligiblePay?: number;
  /** Additional annual allowances confirmed to meet SW 14.5(a). */
  eligibleAllowances?: number;
  /** Eligible general-threshold pay with the SW 14.3 cap already applied, if required. */
  cappedPay?: number;
  payPeriodsMet?: boolean;
  sameSponsor?: boolean;
  /** The applicable role, band and administration in Appendix Skilled Occupations. */
  nationalPayRateId?: string;
  /** Sponsored workload as a fraction of the applicable full-time role. */
  nationalFte?: number;
}

export interface UkStudentFundsAnswers {
  appliedOn?: IsoDate;
  applicationKind?: (typeof ukStudentFunds.exemptions.applicationKinds)[number];
  residenceFrom?: IsoDate;
  studyType?: (typeof ukStudentFunds.course.types)[number];
  courseMonths?: number;
  outstandingFees?: number;
  accommodationDeposit?: number;
  cash?: number;
  cashFrom?: IsoDate;
  cashThrough?: IsoDate;
  cashEvidenceOn?: IsoDate;
  cashAmountBasis?: (typeof ukStudentFunds.cash.amountBases)[number];
  /** Filing date the conversion was checked for, or the original date of a legacy amount. */
  cashAmountOn?: IsoDate;
  officialSponsorship?: number;
  studentLoan?: number;
  loanLetterOn?: IsoDate;
}

export interface ImmigrationEpisode {
  route: Route;
  role: 'MAIN' | 'DEPENDANT';
  validFrom: IsoDate;
  validTo: IsoDate;
  /**
   * The end on the grant itself, once `validTo` runs on because it is taken as
   * renewed (contracts §24). Never asked for; missing = `validTo` is that end.
   */
  recordedTo?: IsoDate;
  /**
   * Declared, but not started on the simulation date: `evaluate` notes it, and
   * a comparison keeps it on the later dates it moves to (contracts §24).
   * Never asked for.
   */
  planned?: true;
  /**
   * A dependant's grant as recorded, where current law takes it by the route
   * their main applicant is on (`onPrincipalsRoute`, contracts §23). Only set
   * by `evaluate`.
   */
  heldAs?: { route: Route; from: IsoDate };
  /** Application evidence for a main Student grant, separate from settlement. */
  studentFunds?: UkStudentFundsAnswers;
  /** SOC 2020 code of the sponsored job, e.g. '6135' care worker. */
  socCode?: string;
  /** Sponsored salary in GBP per year. */
  salary?: number;
  /** Dated settlement evidence for SW 24.3 row E, for this sponsored job. */
  skilledWorkerRowE?: SkilledWorkerRowE;
  /** This grant resulted from a Tier 2 (General) application retained by HC 813. */
  retainedTier2Application?: boolean;
  /**
   * DEPENDANT only: the principal is this person's partner, or their parent
   * (this person is a child dependant). RELATIVE = Hong Kong BN(O) adult
   * dependant relative: the principal is this person's child, grandchild,
   * brother, sister or parent (HK 59.1). Missing = not provided.
   */
  dependantOf?: 'PARTNER' | 'PARENT' | 'RELATIVE';
  /**
   * SKILLED_WORKER MAIN only: the sponsored job is on Appendix Immigration
   * Salary List under the rules for this grant (SW 24.3 rows B, D).
   * Missing = not declared.
   */
  immigrationSalaryList?: boolean;
  /** CoS issue date for this grant, if known (SRC-019; SW 4.2(b)(ii)). */
  sponsorshipCertificateDate?: IsoDate;
  /** Confirmed skill-level exception for the sponsored job (SW 6.1, 11). */
  skilledWorkerSponsorshipException?:
    'OPTION_D' | 'OPTION_I' | 'TEMPORARY_SHORTAGE_LIST';
  /**
   * SAFE_AND_LEGAL only: the designated route the person was admitted on
   * (SRC-001 p37, p47). UK_RESETTLEMENT_SCHEME arrivals before 2027-04-06 are
   * Legacy Safe and Legal Routes, outside the framework (p26 note 13).
   * Missing = not provided.
   */
  resettlementScheme?: 'UK_RESETTLEMENT_SCHEME' | 'OTHER_DESIGNATED';
  /**
   * PROTECTION_WORK_AND_STUDY only: the sustained activity the person moved
   * into (SRC-001 p38, p47). Missing = not provided.
   */
  sustainedActivity?: 'WORK' | 'EDUCATION' | 'TRAINING';
  /**
   * GLOBAL_TALENT MAIN only: what the initial Global Talent permission relied
   * on, which sets the settlement qualifying period (Appendix Global Talent
   * GT 11.1–11.2). RESEARCH_BODY = endorsed by the Royal Society, British
   * Academy, Royal Academy of Engineering or UKRI; ARTS_COUNCIL_ENGLAND /
   * TECH_NATION = endorsed by that body (criteria in globalTalentCriteria);
   * PRIZE = a prize in Appendix Global Talent: Prestigious Prizes.
   * Missing = not provided.
   */
  globalTalentEndorsement?:
    'RESEARCH_BODY' | 'ARTS_COUNCIL_ENGLAND' | 'TECH_NATION' | 'PRIZE';
  /**
   * GLOBAL_TALENT MAIN endorsed by ARTS_COUNCIL_ENGLAND or TECH_NATION only:
   * the endorsement criteria (GT 11.1(b), GT 11.2). Missing = not provided.
   */
  globalTalentCriteria?: 'EXCEPTIONAL_TALENT' | 'EXCEPTIONAL_PROMISE';
  /**
   * FAMILY_PARTNER_OR_PARENT MAIN only: the kind of Appendix FM permission.
   * PARTNER_FIVE_YEAR = partner on the 5-year route (D-ECP.1.1 / D-LTRP.1.1,
   * settlement under E-ILRP); PARTNER_TEN_YEAR = partner on the 10-year route
   * (settlement under Appendix Settlement Family Life); PARENT = parent of a
   * child (not modelled). Missing = not provided.
   */
  familyPermission?: 'PARTNER_FIVE_YEAR' | 'PARTNER_TEN_YEAR' | 'PARENT';
  /**
   * INNOVATOR_FOUNDER MAIN only: the business criteria in Appendix Innovator
   * Founder INNF 17.1(f)(i)–(vii) the business venture has met, for the
   * settlement endorsement: INVESTMENT (i), CUSTOMERS (ii), RESEARCH_AND_IP
   * (iii), REVENUE (iv), EXPORT_REVENUE (v), JOBS (vi), JOBS_WITH_SALARY
   * (vii). Empty = none met. Missing = not provided.
   */
  innovatorSettlementCriteria?: (
    | 'INVESTMENT'
    | 'CUSTOMERS'
    | 'RESEARCH_AND_IP'
    | 'REVENUE'
    | 'EXPORT_REVENUE'
    | 'JOBS'
    | 'JOBS_WITH_SALARY'
  )[];
  /**
   * INNOVATOR_FOUNDER MAIN only: who issued the settlement endorsement
   * (INNF 17.5). A legacy body must also have supported the last grant.
   * Missing = not provided.
   */
  innovatorSettlementEndorser?:
    'NON_LEGACY' | 'LEGACY_SAME' | 'LEGACY_DIFFERENT';
  /**
   * FAMILY_AND_PRIVATE_LIFE MAIN only: the basis of the Appendix Private Life
   * permission, which sets the settlement qualifying period. CHILD = granted
   * as a child (PL 3.1; or first granted under 18, PL 10.1); YOUNG_ADULT =
   * granted as a young adult who met the half-life test (PL 4.1); ADULT =
   * any other grant (PL 5.1). Missing = not provided.
   */
  privateLifeRoute?: 'CHILD' | 'YOUNG_ADULT' | 'ADULT';
}

export interface Absence {
  from: IsoDate;
  to: IsoDate;
}

export interface IncomeYear {
  /** UK tax year, e.g. '2025-26'. */
  taxYear: string;
  /** GBP. Missing = unknown. */
  earnings?: number;
  /** GBP, for the household threshold. Missing = no partner income relied on. */
  partnerEarnings?: number;
  /**
   * The year a comparison takes this one as the same as, where an amount is
   * missing: the last one asked about, as projected dates do (contracts §24).
   * Not an answer, and never asked for.
   */
  assumed?: Omit<IncomeYear, 'assumed'>;
}

export interface BenefitEpisode {
  /** Name as in the Home Office public funds guidance (SRC-006), e.g. 'UNIVERSAL_CREDIT'. */
  benefitType: string;
  from: IsoDate;
  /** Missing = ongoing. */
  to?: IsoDate;
}

export interface Relationship {
  type: 'PARTNER' | 'PARENT' | 'CHILD';
  otherPartyStatus: 'BRITISH_CITIZEN' | 'SETTLED' | 'OTHER';
}

export type EnglishEvidence = { cefrLevel: CefrLevel } | { exempt: true };

export interface CriminalEvent {
  /** Date of the offence. The current input does not identify the jurisdiction. */
  date: IsoDate;
}

export interface ImmigrationBreach {
  type:
    | 'OVERSTAYING'
    | 'CONDITION_BREACH'
    | 'DECEPTION'
    | 'FRUSTRATING_CONTROLS'
    | 'ILLEGAL_ENTRY';
  date: IsoDate;
  /**
   * ILLEGAL_ENTRY only: the person says Article 31 of the Refugee Convention
   * protects them, so the extra 10 years would not apply (SRC-001 p39, p48).
   * Missing = not claimed.
   */
  article31?: boolean;
}

export interface GovernmentDebt {
  /** A declaration of outstanding debt, without the category or repayment status. */
  outstanding: boolean;
}

export interface SimulationRequest {
  timeline: PersonTimeline;
  /** The date the person would apply. */
  simulationDate: IsoDate;
  /**
   * The principal's full timeline, when `timeline` is a dependant. The engine
   * assesses the principal first, on the same simulationDate, and settles the
   * dependant from that result. Missing = not provided.
   */
  principal?: PersonTimeline;
  /** Defaults to every rule set. */
  ruleSetIds?: RuleSetId[];
  /** Language of titles, explanations, assumptions and messages. Defaults to 'zh-CN'. */
  locale?: Locale;
}

// ---------- Rules ----------

/**
 * A column of the result. `kind` picks the aggregation: LAW is assessed like
 * current law, ANNOUNCED like Earned Settlement (contracts §13).
 */
export type RuleSet = {
  id: RuleSetId;
  kind: 'LAW' | 'ANNOUNCED';
  effectiveTo?: IsoDate;
  supersedes?: RuleSetId;
  sources: SourceRef[];
} & (
  | { status: 'CURRENT_LAW' | 'ANNOUNCED_NOT_IN_FORCE'; effectiveFrom?: never }
  | {
      /** Laid but not yet in force. */
      status: 'IN_FORCE_FUTURE_VERSION';
      /** When the laid rules come into force. Display only: `evaluate` ignores it. */
      effectiveFrom: IsoDate;
    }
);

/** What `evaluate` assesses: rule sets and their rules, by the same ids. */
export interface RuleSetRegistry {
  ruleSets: Record<RuleSetId, RuleSet>;
  rules: Record<RuleSetId, Rule[]>;
}

/** e.g. 'ES-PUBLIC-FUNDS' */
export type RuleId = string;

export interface RuleMeta {
  id: RuleId;
  ruleSetId: RuleSetId;
  /** Chinese. */
  title: string;
  /** English; every rule has one (checked by tests). */
  titleEn?: string;
  /** At least one. */
  sources: SourceRef[];
  /** PD-xxx ids from docs/pending-details.md. */
  pendingDetails: string[];
}

/** What a principal's settlement application still needs on its day. */
export interface PrincipalNeeds {
  /** What is still to be met or confirmed. */
  open: RuleOutcome[];
  /**
   * What it takes in English and Life in the UK, where known to fall short,
   * e.g. "B2 English and the Life in the UK test".
   */
  needs?: string;
}

/** That application, on whichever route, as their dependants need it. */
export interface PrincipalApplication extends PrincipalNeeds {
  day: IsoDate;
  /** The length of that route. */
  years: number;
  /** The rule on the residence it rests on. */
  residence?: RuleId;
  /**
   * The permission they have to hold to make it. Absent where any will do:
   * Long Residence, and UK Ancestry held before (CR 1.1(d)).
   */
  route?: Route;
}

/**
 * An earlier application of a principal's that is only known to fall short on
 * English or Life in the UK, or one today with only something to confirm
 * (contracts §23), for what it would give their dependants.
 */
export interface PrincipalShort {
  /** Their result if they met them. */
  law: SettlementAssessment;
  application: PrincipalApplication;
}

/** What a principal's current-law assessment tells their dependants. */
export interface ForDependants {
  /** On each route with a day for it, theirs being the earliest that is open. */
  applications?: PrincipalApplication[];
  short?: PrincipalShort;
  /** Without a date: today, with only something left to confirm. */
  waiting?: PrincipalShort;
  /** What an application on `date`, by that residence, still needs. */
  openOn?: (residence: RuleId, date: IsoDate) => PrincipalNeeds;
  /** The applications they can make from a later `date` on, as seen then. */
  applicationsFrom?: (date: IsoDate) => PrincipalApplication[];
  /** Without a date: what the route that comes closest still needs. */
  lacks?: RuleOutcome[];
  /** The route no date can be worked out for yet, as the summary names it. */
  undated?: string;
}

export interface RuleContext {
  timeline: PersonTimeline;
  simulationDate: IsoDate;
  /**
   * Only where a result looks ahead to `simulationDate` (contracts §23): the
   * date it was asked for. Everything seen from there is projected (§24).
   */
  projectedFrom?: IsoDate;
  /**
   * They or the principal leave on the date asked for, with a day to be back,
   * and they could not have applied before that: as if already away.
   */
  asIfAway?: boolean;
  /** Dependants only: the principal's timeline and result on the same date. */
  principal?: ForDependants & {
    timeline: PersonTimeline;
    result: SimulationResult;
    /** Where they are taken as settled first (`takenAsSettledOn`, §24). */
    settling?: PrincipalApplication;
  };
  /** From SimulationRequest.locale. Missing = 'zh-CN'. */
  locale?: Locale;
}

export interface RuleResult {
  status: 'PASS' | 'FAIL' | 'UNKNOWN';
  explanation: string;
  sources: SourceRef[];
  /**
   * UNKNOWN only: the PD-xxx ids that make it unknown. Absent on an UNKNOWN
   * = the user has not given enough input.
   */
  pendingDetails?: string[];
  /** Assumptions behind this result; also listed in SettlementAssessment.assumptions. */
  assumptions?: string[];
  /**
   * UK dependants: what the principal applicant still has to meet or confirm
   * for the day this result gives, as its explanation lists it. Absent where
   * there is nothing.
   */
  principalNeeds?: {
    id: RuleId;
    title: string;
    status: Exclude<RuleResult['status'], 'PASS'>;
  }[];
}

export interface Rule {
  meta: RuleMeta;
  evaluate: (ctx: RuleContext) => RuleResult;
}

// ---------- Output ----------

export type DecisionOutcome =
  | 'LIKELY_ELIGIBLE'
  | 'LIKELY_NOT_ELIGIBLE'
  | 'POTENTIALLY_ELIGIBLE'
  | 'INSUFFICIENT_INFORMATION'
  | 'POLICY_NOT_YET_IN_FORCE'
  | 'REQUIRES_REGULATED_REVIEW';

/** One rule's outcome for this person; the UI's "Why?" comes from these. */
export interface RuleOutcome extends RuleResult {
  id: RuleId;
  title: string;
}

export interface SettlementAssessment {
  outcome: DecisionOutcome;
  /** Earned Settlement rule sets only; current law has no route groups. */
  routeGroup?: RouteGroup;
  pathwayYears?: number;
  earliestDate?: IsoDate;
  /** Earned Settlement only: future completion of the selected conditional pathway. */
  pathwayCompletionDate?: IsoDate;
  /** Earned Settlement only: first day out of the current public funds lookback, if no further use. */
  publicFundsReassessmentDate?: IsoDate;
  /**
   * Earned Settlement only: each candidate pathway shorter than the selected
   * one that failed or is still unknown, shortest first, with its entry
   * requirement (3 and 5-year pathways) and its requirements of that status
   * outside `decidedBy`, in `rules` order: why it was not used.
   */
  shorterPathwaysNotUsed?: {
    years: number;
    entry?: RuleId;
    status: 'FAIL' | 'UNKNOWN';
    ruleIds: RuleId[];
  }[];
  /**
   * The rules of the candidate pathway the outcome rests on, in `rules`
   * order (contracts §16.1). Present exactly when `pathwayYears` is.
   */
  decidedBy?: RuleId[];
  /**
   * What the reader should see next to the conclusion (contracts §23). Absent
   * when there is nothing to add.
   */
  summary?: string;
  /** Every rule that ran, in order, with explanation and sources. */
  rules: RuleOutcome[];
  assumptions: string[];
}

type LegacyRuleSetId = (typeof RULE_SET_IDS)[number];

export interface SimulationResult {
  policyAsOf: IsoDate;
  /** Main Student application checks, independent of any settlement outcome. */
  studentFundsChecks?: RuleOutcome[];
  /** Only evaluated rule sets have entries. */
  byRuleSet: Partial<Record<LegacyRuleSetId, SettlementAssessment>> &
    Record<Exclude<RuleSetId, LegacyRuleSetId>, SettlementAssessment>;
  /**
   * The final permissions that projected filings take as continued without a
   * gap, each by its last day: the applicant's and the principal's.
   */
  renewedCards?: RenewedCard[];
  /**
   * UK partners and children: the first day the principal can settle before
   * them, by any route, where the current-law date rests on that (SW 39.1(b),
   * GT 27.1(b), SETF 12.1(b); contracts §24).
   */
  principalSettles?: IsoDate;
  shortCircuit?: {
    /**
     * PROTECTION: a dependant on a protection route (Chapter 7 does not
     * cover them); protection main applicants are assessed (contracts §11).
     */
    reason:
      'CRIMINALITY' | 'IMMIGRATION_BREACH' | 'PROTECTION' | 'OUTSIDE_FRAMEWORK';
    message: string;
  };
}

// ---------- Fixtures ----------

export interface Fixture {
  id: string;
  title: string;
  source: SourceRef;
  request: SimulationRequest;
  expected: {
    /** The column of SimulationResult.byRuleSet this fixture checks. */
    ruleSetId: RuleSetId;
    outcome: DecisionOutcome;
    pathwayYears?: number;
    earliestDate?: IsoDate;
    mustFail?: RuleId[];
    mustUnknown?: RuleId[];
  };
}
