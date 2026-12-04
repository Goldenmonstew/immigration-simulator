import type { SourceRef } from '../types';

// E-ILRP.1.3(1A) applies Appendix FM at settlement. FM-SE ¶12B(b)–(c)
// converts evidenced cash savings into weekly income at that stage.
export const familyMaintenanceSavingsWeeks = {
  value: 52,
  source: { srcId: 'SRC-053', locator: '¶12B(b)–(c)' },
};

export const maintenanceBenefitBankStatementMonths = {
  value: 12,
  source: { srcId: 'SRC-053', locator: '¶12(ii)' },
};

export const maintenanceStudyAwardTiming = {
  startMonths: 3,
  minPaymentMonths: 12,
  lookbackMonths: 12,
  source: { srcId: 'SRC-053', locator: '¶10(g), ¶20(f)' },
};

export const incomeSupportCoupleAdultAge = {
  value: 18,
  source: {
    srcId: 'SRC-780',
    locator: 'p7, Income Support, Personal Allowances (couple)',
  },
};

export const incomeSupportPremiums = [
  'family',
  'pensioner',
  'disability',
  'enhancedDisability',
  'severeDisabilityLower',
  'severeDisabilityHigher',
  'disabledChild',
  'enhancedDisabledChild',
  'carer',
] as const;

export type IncomeSupportPremium = (typeof incomeSupportPremiums)[number];

interface IncomeSupportPeriod {
  from: string;
  until: string;
  couple: number;
  child: number;
  premiums: Record<IncomeSupportPremium, number>;
  source: SourceRef;
}

// Weekly pence from the adult couple, dependent children and premiums rows
// in SRC-780 pp7–8. The first benefit week starts on or after the uprating
// date (SRC-781/782 art. 1(3)(g)); the interval where either rate could
// apply to the equivalent household is left uncovered (PD-620).
export const incomeSupportPeriods: readonly IncomeSupportPeriod[] = [
  {
    from: '2025-04-13',
    until: '2026-04-06',
    couple: 14465,
    child: 8466,
    premiums: {
      family: 1948,
      pensioner: 20195,
      disability: 6165,
      enhancedDisability: 3025,
      severeDisabilityLower: 8290,
      severeDisabilityHigher: 16580,
      disabledChild: 8137,
      enhancedDisabledChild: 3275,
      carer: 4640,
    },
    source: {
      srcId: 'SRC-781',
      locator: 'p14, art. 20(3)–(5), Schedules 2–3; art. 1(3)(g)',
    },
  },
  {
    from: '2026-04-12',
    until: '2027-04-01',
    couple: 15015,
    child: 8788,
    premiums: {
      family: 2022,
      pensioner: 21310,
      disability: 6400,
      enhancedDisability: 3140,
      severeDisabilityLower: 8605,
      severeDisabilityHigher: 17210,
      disabledChild: 8446,
      enhancedDisabledChild: 3399,
      carer: 4815,
    },
    source: {
      srcId: 'SRC-782',
      locator: 'p14, art. 20(3)–(5), Schedules 2–3; art. 1(3)(g)',
    },
  },
];
