import type { Locale } from '@uk-immigration/engine';
import {
  portugal2026_11,
  portugalFull2026_11,
  type SourceRef,
} from '@uk-immigration/policy-data';
import { t, type TranslationKey } from '../i18n';
import { PT_TARGETS, ptPathwayByTarget } from './portugal-fields';
import { portugalRules } from './portugal-policy-rules';
import { portugalRuleSets } from './portugal-rule-sets';
import { withPolicySources, type PolicyParameterValue } from './policy';

const time = portugal2026_11.values;
const full = portugalFull2026_11.values;
const title = (key: TranslationKey) => ({ 'zh-CN': t(key), en: t(key, 'en') });
const reform = full.ariApprovedReform.value;
const eur = (amount: number) => amount.toLocaleString('en');
const percent = (share: number) => `${share * 100}%`;
// Figures in the change summaries come from the parameters.
const figures = Object.entries({
  nationalityMeansMonths: String(full.nationalityMeansMonths.value),
  nationalityInactivityMonths: String(full.nationalityInactivityMonths.value),
  residenceRightMonths: String(time.residenceRightMonths.value),
  receiptDays: String(full.renewalReceiptDays.value),
  ariFiledAfter: reform.filedAfter,
  ariSignedOn: reform.signingAnnouncedOn,
  ariCheckedOn: reform.gazetteCheckedOn,
  researchNow: eur(full.ariResearchEur.value),
  researchThen: eur(reform.researchEur),
  researchThenLow: eur(
    reform.researchEur * (1 - full.ariLowDensity.value.reduction),
  ),
  cultureEur: eur(full.ariCultureEur.value),
  fundEur: eur(full.ariFund.value.eur),
  fundShareNow: percent(full.ariFund.value.portugalShare),
  fundShareThen: percent(reform.fundPortugalShare),
  socialEur: eur(reform.socialFacilitiesEur),
});
const filled = (text: string) =>
  figures.reduce(
    (out, [name, value]) => out.replaceAll(`{${name}}`, value),
    text,
  );
const change = (
  key:
    | 'nationality'
    | 'regulation'
    | 'ari'
    | 'ariApproved'
    | 'blueCard'
    | 'fee'
    | 'stateless'
    | 'familyRenewal'
    | 'expiredPermits'
    | 'pendingRenewal'
    | 'timeCertificate',
  parameter: { sources: readonly SourceRef[] },
  date: string,
) => ({
  date,
  title: t(`pt.policy.${key}Change`),
  titleEn: t(`pt.policy.${key}Change`, 'en'),
  summary: filled(t(`pt.policy.${key}Summary`)),
  summaryEn: filled(t(`pt.policy.${key}Summary`, 'en')),
  sources: [...parameter.sources],
});
const values = { ...time, ...full };
const [set] = portugalRuleSets;

// Fields of the nested parameters, with EUR amounts (fees to the cent, kept on
// one line; tables name the currency in their headings) and shares shown as
// percentages.
type Field = readonly [TranslationKey, ('eur' | 'fee' | 'share')?];
const opposition: Record<string, Field> = {
  relationship: ['pt.param.oppositionRelationship'],
  period: ['pt.param.oppositionPeriod'],
};
const fields: Record<string, Record<string, Field>> = {
  oldPortugueseEvidence: {
    schoolYears: ['pt.param.schoolYears'],
    dualCertificateHours: ['pt.param.dualCertificateHours'],
    accommodatedAge: ['pt.param.accommodatedAge'],
  },
  adultNationalityFee: {
    from: ['pt.param.from'],
    eur: ['pt.param.amount', 'fee'],
  },
  panFees: {
    from: ['pt.param.from'],
    registration: ['pt.param.panRegistration', 'fee'],
    inspection: ['pt.param.panInspection', 'fee'],
    review: ['pt.param.panReview', 'fee'],
  },
  householdWeights: {
    firstAdult: ['pt.param.firstAdult', 'share'],
    otherAdult: ['pt.param.otherAdult', 'share'],
    dependant: ['pt.param.dependant', 'share'],
  },
  purposeMeans: {
    ordinaryMonths: ['pt.param.meansMonths'],
    housingFactor: ['pt.param.housingFactor', 'share'],
    housingAndMealsFactor: ['pt.param.housingAndMealsFactor', 'share'],
  },
  incomeEvidenceMonths: {
    employee: ['pt.param.employeeEvidence'],
    serviceContract: ['pt.param.serviceEvidence'],
  },
  minimumWage2026: {
    mainland: ['pt.option.region.mainland', 'eur'],
    from: ['pt.param.from'],
    until: ['pt.param.until'],
  },
  generalRefusal: {
    prisonYears: ['pt.param.refusalPrisonYears'],
    repeatedSentences: ['pt.param.refusalConvictions'],
  },
  blueCard: {
    from: ['pt.param.from'],
    euYears: ['pt.param.blueEuYears'],
    portugalYears: ['pt.param.bluePortugalYears'],
    singleAbsenceMonths: ['pt.param.blueSingleAbsence'],
    totalAbsenceMonths: ['pt.param.blueTotalAbsence'],
    lossEuMonths: ['pt.param.blueLoss'],
  },
  ariDocumentAge: {
    otherCountryYears: ['pt.param.otherCountryYears'],
    criminalMonths: ['pt.param.criminalMonths'],
    complianceDays: ['pt.param.complianceDays'],
  },
  ariFund: {
    eur: ['pt.param.minimumTransfer', 'eur'],
    maturityYears: ['pt.param.fundMaturity'],
    portugalShare: ['pt.param.fundPortugalShare', 'share'],
  },
  ariCompany: {
    eur: ['pt.param.minimumCapital', 'eur'],
    permanentJobs: ['pt.param.permanentJobs'],
    maintainedJobs: ['pt.param.maintainedJobs'],
    jobYears: ['pt.param.jobYears'],
  },
  ariLowDensity: {
    reduction: ['pt.param.lowDensityReduction', 'share'],
    peoplePerKm2: ['pt.param.peoplePerKm2'],
    gdpShare: ['pt.param.gdpShare', 'share'],
  },
  ariApprovedReform: {
    approvedOn: ['pt.param.approvedOn'],
    signingAnnouncedOn: ['pt.param.signingAnnouncedOn'],
    gazetteCheckedOn: ['pt.param.gazetteCheckedOn'],
    filedAfter: ['pt.param.filedAfter'],
    researchEur: ['pt.param.researchMinimum', 'eur'],
    fundPortugalShare: ['pt.param.fundIncreaseShare', 'share'],
    socialFacilitiesEur: ['pt.param.socialFacilities', 'eur'],
  },
  ariHistoricalInvestment: {
    capitalEur: ['pt.param.capitalTransfer', 'eur'],
    propertyEur: ['pt.param.propertyPurchase', 'eur'],
    renovationEur: ['pt.param.renovation', 'eur'],
    buildingYears: ['pt.param.buildingYears'],
  },
  freeMovementAbsence: {
    ordinaryMonths: ['pt.param.yearlyAbsence'],
    ordinaryWindowYears: ['pt.param.absenceWindowYears'],
    justifiedMonths: ['pt.param.justifiedMonths'],
    maxJustifiedAbsences: ['pt.param.justifiedAbsences'],
    lossYears: ['pt.param.lossYears'],
  },
  freeMovementRegistration: {
    initialMonths: ['pt.param.initialMonths'],
    registrationDays: ['pt.param.registrationDays'],
  },
  workerEarlyResidence: {
    workMonths: ['pt.param.workMonths'],
    retirementResidenceYears: ['pt.param.retirementResidenceYears'],
    disabilityResidenceYears: ['pt.param.disabilityResidenceYears'],
    crossBorderYears: ['pt.param.crossBorderYears'],
    selfEmployedAge: ['pt.param.selfEmployedAge'],
  },
  expiredPermitRenewal: {
    from: ['pt.param.from'],
    expiredFrom: ['pt.param.expiredFrom'],
    expiredUntil: ['pt.param.expiredUntil'],
    acceptedUntil: ['pt.param.acceptedUntil'],
    proofDays: ['pt.param.proofDays'],
  },
  oppositionYears: opposition,
  oldOppositionYears: opposition,
  aimaFeeDates: { from: ['pt.param.from'], until: ['pt.param.until'] },
  aimaFeeReductions: {
    eligibleDigital: ['pt.param.digitalReduction', 'share'],
    assistedInPerson: ['pt.param.assistedReduction', 'share'],
  },
  freeMovementFees: {
    from: ['pt.param.from'],
    age: ['pt.param.ageBoundary'],
    infantAge: ['pt.param.infantAge'],
    olderDigital: ['pt.param.olderDigital', 'fee'],
    olderInPerson: ['pt.param.olderInPerson', 'fee'],
    youngerDigital: ['pt.param.youngerDigital', 'fee'],
    youngerInPerson: ['pt.param.youngerInPerson', 'fee'],
    infantInPerson: ['pt.param.infantInPerson', 'fee'],
    urgentOlder: ['pt.param.urgentOlder', 'fee'],
    urgentYounger: ['pt.param.urgentYounger', 'fee'],
    addressOnly: ['pt.option.feeMode.address-only', 'fee'],
  },
};
const routes = ['cplp', 'eu', 'eea', 'other', 'stateless'] as const;
// Each AIMA charge has the published standard (left) and reduced (right,
// fee table point XIV) columns.
const feeTables = [
  'aimaOrdinaryFees',
  'aimaBlueFees',
  'aimaLongTermFees',
  'aimaInvestmentFees',
];

function displayParameter(
  name: string,
  locale: Locale,
): PolicyParameterValue | undefined {
  const label = (key: TranslationKey) => t(key, locale);
  const cents = (amount: number) =>
    amount.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const format = (value: number | string, unit?: Field[1]) =>
    typeof value === 'string' || !unit
      ? value
      : unit === 'share'
        ? value.toLocaleString(locale, { style: 'percent' })
        : `EUR\u00a0${unit === 'fee' ? cents(value) : value.toLocaleString(locale)}`;
  const value = (values as Record<string, { value: unknown }>)[name]
    ?.value as Record<string, number | string | readonly number[]>;
  if (name === 'nationalityYears' || name === 'nationalityIntervalYears')
    return routes.map((route) => ({
      [label('pt.field.route')]: label(`pt.option.route.${route}`),
      [label('pt.param.years')]: value[route] as number,
    }));
  if (feeTables.includes(name))
    return Object.entries(
      value as Record<string, number | readonly number[]>,
    ).map(([item, amounts]) => {
      // The protected-status charge is one amount for both columns.
      const [left, right] =
        typeof amounts === 'number' ? [amounts, amounts] : amounts;
      return {
        [label('pt.param.feeItem')]: label(
          `pt.param.fee.${item}` as TranslationKey,
        ),
        [label('pt.param.leftColumn')]: cents(left),
        [label('pt.param.rightColumn')]: cents(right),
      };
    });
  const layout = fields[name];
  if (!layout) return undefined;
  const shown = (entries: [string, Field][]) =>
    entries.map(
      ([field, [key, unit]]) =>
        [label(key), format(value[field] as number | string, unit)] as const,
    );
  const entries = Object.entries(layout);
  if (name !== 'freeMovementFees') return Object.fromEntries(shown(entries));
  // The free-movement charges form a table below the dates and ages.
  return {
    ...Object.fromEntries(shown(entries.filter(([, f]) => f[1] !== 'fee'))),
    [label('pt.param.charges')]: entries
      .filter(([, f]) => f[1] === 'fee')
      .map(([field, [key]]) => ({
        [label('pt.param.feeItem')]: label(key),
        [label('pt.param.amountEur')]: cents(value[field] as number),
      })),
  };
}

export const portugalPolicy = withPolicySources({
  ruleSets: [set],
  displayedRuleSets: [set],
  uncheckedSites: [{ site: 'justica.gov.pt', checkedOn: '2026-12-07' }],
  pathways: PT_TARGETS.map((target) => ({
    id: ptPathwayByTarget[target],
    title: title(`pt.target.${target}`),
  })),
  parameters: {
    [set.id]: {
      asOf: portugalFull2026_11.asOf,
      ruleSetId: set.id,
      values,
    },
  },
  rules: { [set.id]: portugalRules },
  displayParameter,
  changelog: [
    change(
      'nationality',
      {
        sources: [
          ...time.lawInForce.sources,
          {
            srcId: 'SRC-859',
            locator: 'Requisitos para pedir a nacionalidade',
          },
        ],
      },
      time.lawInForce.value,
    ),
    change(
      'regulation',
      {
        sources: [
          ...full.nationalityRegulationFrom.sources,
          {
            srcId: 'SRC-820',
            locator:
              'RNP arts. 14, 25, 25-A, 25-B, 25-C, 56, pp4–5, 10–12, 20–21, 24–26',
          },
          ...full.nationalityInactivityMonths.sources,
        ],
      },
      full.nationalityRegulationFrom.value,
    ),
    change('fee', full.aimaFeeDates, full.aimaFeeDates.value.from),
    change('blueCard', full.blueCard, full.blueCard.value.from),
    change('ari', full.ariInvestmentReform, full.ariInvestmentReform.value),
    change('ariApproved', full.ariApprovedReform, reform.approvedOn),
    change(
      'stateless',
      full.statelessProcedureFrom,
      full.statelessProcedureFrom.value,
    ),
    change(
      'familyRenewal',
      full.familyRenewalIntegrationFrom,
      full.familyRenewalIntegrationFrom.value,
    ),
    change(
      'expiredPermits',
      full.expiredPermitRenewal,
      full.expiredPermitRenewal.value.from,
    ),
    change(
      'pendingRenewal',
      full.pendingRenewalCardFrom,
      full.pendingRenewalCardFrom.value,
    ),
    change(
      'timeCertificate',
      full.timeCertificateOnlineFrom,
      full.timeCertificateOnlineFrom.value,
    ),
  ],
});
