export const POLICY_DATA_VERSION = '0.0.0';

export type {
  BestYears,
  CefrLevel,
  DatedEnglishRequirement,
  Parameter,
  ParameterSet,
  RuleSetId,
  SourceRef,
} from './types';
export { RULE_SET_IDS, RULE_SET_IDS_BY_COUNTRY } from './types';
export { PARAMETERS, PARAMETERS_BY_COUNTRY } from './parameters';
export { ROUTE_GROUPS, ROUTE_GROUP_SOURCES } from './routes';
export type { Route, RouteGroup } from './routes';
export {
  currentLaw2026_11,
  skilledWorkerTier2TransitionRates,
} from './parameters/current-law-2026-11';
export {
  familyMaintenanceSavingsWeeks,
  incomeSupportCoupleAdultAge,
  incomeSupportPeriods,
  incomeSupportPremiumLimits,
  incomeSupportPremiumOverlaps,
  incomeSupportPremiums,
  maintenanceBenefitBankStatementMonths,
  maintenanceStudyAwardTiming,
} from './parameters/uk-family-maintenance';
export type { IncomeSupportPremium } from './parameters/uk-family-maintenance';
export { ukStudentFunds } from './parameters/uk-student-funds';
export { earnedSettlement2026_11 } from './parameters/earned-settlement-2026-11';
export {
  australia2026_11,
  australiaFull2026_11,
  auFamilyParameters,
  auRegionalParameters,
  australiaSkilledParameters,
  auPublicCriteria,
  auCharges,
} from './parameters/australia-2026-11';
export {
  newZealand2026_11,
  nzResidentParameters,
  nzFamilyParameters,
  nzSkilledParameters,
  nzCommonParameters,
  newZealandFull2026_11,
} from './parameters/new-zealand-2026-11';
export {
  canada2026_11,
  canadaFull2026_11,
  canadaSourcePages,
} from './parameters/canada-2026-11';
export {
  unitedStates2026_11,
  unitedStatesFull2026_11,
  unitedStatesFullSources,
} from './parameters/united-states-2026-11';
export { spain2026_11, spainFull2026_11 } from './parameters/spain-2026-11';
export {
  grPolicyEffectiveDates,
  grSource,
  greeceFull2026_11,
  greece2026_11,
} from './parameters/greece-2026-11';
export {
  ireland2026_11,
  irelandFull2026_11,
  irelandLtrTimelineSources,
  irelandLtrRenewalGapSource,
  irelandLtrPendingRenewalSource,
} from './parameters/ireland-2026-11';
export { irelandGeneralScheme2026 } from './parameters/ireland-general-scheme-2026';
export {
  portugal2026_11,
  portugalFull2026_11,
  portugalFamilyRefugeeSource,
} from './parameters/portugal-2026-11';
export {
  japan2026_11,
  japanFull2026_11,
  japanImmigrationGuidance,
} from './parameters/japan-2026-11';
export { japanRevocation2027_04 } from './parameters/japan-revocation-2027-04';
export {
  japanFamilyStay2027_04,
  japanFamilyStayIntendedOptions,
  japanFamilyStaySponsorOptions,
} from './parameters/japan-family-stay-2027-04';
export {
  germany2026_11,
  germanyFull2026_11,
} from './parameters/germany-2026-11';
export { malaysiaFull2026_11 } from './parameters/malaysia-2026-11';
export { malaysiaA1752 } from './parameters/malaysia-a1752';
export { publicFundsBenefits } from './data/public-funds-benefits';
export type { Benefit } from './data/public-funds-benefits';
export { annexCOccupations, careWorkerOccupations } from './data/occupations';
export type { Occupation } from './data/occupations';
export { policyChangelog } from './data/policy-changelog';
export type { PolicyChange } from './data/policy-changelog';
export {
  goingRates,
  nationalPayScaleBelowRqf6Occupations,
  nationalPayScaleOccupations,
} from './data/skilled-occupations';
export type { GoingRate } from './data/skilled-occupations';
export {
  healthAndCareAsheOccupations,
  table3DirectPayOccupations,
} from './data/occupations';
export { healthEducationTransitionalExamples } from './data/occupations';
export { immigrationSalaryListOccupations } from './data/immigration-salary-list';
export { immigrationSalaryListHc590 } from './data/immigration-salary-list-hc590';
export type { ImmigrationSalaryListEntry } from './data/immigration-salary-list';
export {
  asylumSupportRepaymentNames,
  breachTypeNames,
  resettlementSchemeNames,
  routeGroupNames,
  routeNames,
  sustainedActivityNames,
} from './data/display-names';
export type { DisplayName } from './data/display-names';
export { settlementEnglishNationalities } from './data/settlement-english-nationalities';

export {
  isSkilledWorkerNationalRateId,
  skilledWorkerNationalPaySource,
  skilledWorkerNationalRates,
} from './data/skilled-worker-national-pay';
export type { SkilledWorkerNationalRate } from './data/skilled-worker-national-pay';
