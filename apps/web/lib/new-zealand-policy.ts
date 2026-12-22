import {
  evaluateNewZealandFull,
  type Locale,
  type NzFullRequest,
  type RuleMeta,
} from '@uk-immigration/engine';
import {
  newZealandFull2026_11 as full,
  type SourceRef,
} from '@uk-immigration/policy-data';
import { t, type TranslationKey } from '../i18n';
import { punct } from '../i18n/punctuation';
import { newZealandRuleSets } from './new-zealand-rule-sets';
import { withPolicySources, type PolicyParameterValue } from './policy';

const values = full.values;

// A welder who began counting work before the Green List change of 8 March
// 2027 and has since left the occupation (PD-671).
const leftWelding = {
  accrualStarted: '2025-03-01',
  maintainedRemovedOccupation: false,
  periods: [
    {
      kind: 'tier2' as const,
      monthsInWindow: 24,
      occupationCode: '322313',
      accrualStarted: '2025-03-01',
      maintainedRemovedOccupation: false,
    },
  ],
};

// Answers that reach every condition the engine can return. Conditions are
// read from the engine so the policy page shares its titles and sources.
const date = full.asOf;
const ready = {
  australianPrvBasis: 'other',
  role: 'principal',
  conditions: 'none',
  deportationLiability: 'none',
  furtherPoliceEvidence: 'not-requested',
  otherCommitments: [] as never[],
} as const;
const onshore = { currentlyInNz: true, restrictedEntry: false } as const;
const recent = {
  firstArrival: '2025-11-01',
  residentVisa: { granted: '2025-11-01', category: 'general' as const },
  trips: [],
};
// A joint PRV application projected to the date the principal qualifies.
const joint = (child: object): NzFullRequest => ({
  simulationDate: date,
  dateOfBirth: '1990-01-01',
  ...recent,
  common: {
    character: 'clear',
    identityDocuments: true,
    requiredFeePaid: true,
    residenceFiling: {
      currentVisa: 'other-eligible-temporary-or-resident',
      statutoryBar: 'none',
      atImmigrationControlArea: false,
      hasOmittedRelationshipVisaDependant: false,
    },
    dependants: [
      {
        relation: 'child',
        dateOfBirth: '2002-02-01',
        single: true,
        hasOwnChildren: false,
        financiallyDependent: true,
        identityDocuments: true,
        character: 'clear',
        prvApplication: {
          ...recent,
          linkedToJointPrincipal: true,
          travel: onshore,
          prv: { ...ready, role: 'linked' },
        },
        ...child,
      },
    ],
  },
  resident: {
    prv: ready,
    travel: { ...onshore, firstEntryClass: 'standard' },
  },
});
// Later requests reach branches with their own sources; the first request
// that returns a condition gives its title.
const requests: NzFullRequest[] = [
  { simulationDate: date },
  {
    simulationDate: date,
    resident: {
      travel: { action: 'variation' },
      prv: { category: 'migrant-investor', role: 'principal' },
    },
    skilled: {
      smc: { route: 'points' },
      green: { tier: 'work' },
      sector: { category: 'care' },
    },
    family: { investment: { route: 'active' } },
    common: { dependants: [{ relation: 'partner' }] },
  },
  {
    simulationDate: date,
    resident: { travel: { action: 'subsequent' } },
    skilled: {
      smc: { route: 'experience' },
      sector: { category: 'transport' },
    },
    family: { investment: { route: 'business', business: { stage: 'work' } } },
  },
  // An owner whose three years rest on part-time work (PD-672).
  {
    simulationDate: date,
    family: {
      investment: {
        route: 'business',
        business: {
          stage: 'work',
          experience: [
            {
              role: 'owner',
              years: 6,
              weeklyHours: 15,
              fullTimeEmployees: 5,
              revenue: 0,
            },
          ],
        },
      },
    },
  },
  {
    simulationDate: date,
    skilled: { smc: { route: 'trades' }, green: { tier: 'straight' } },
  },
  {
    simulationDate: values.greenListChangeFrom.value,
    skilled: {
      job: { occupationCode: '322313' },
      green: { tier: 'work', ...leftWelding },
      sector: {
        category: 'care',
        periods: [...leftWelding.periods, { kind: 'care', monthsInWindow: 6 }],
      },
    },
  },
  // A resident of three years, in New Zealand throughout, who also claims
  // the investment and business commitments before the suspension: NZ-P2-2
  // is met and lists only PD-660 and PD-661 besides the other samples.
  {
    simulationDate: date,
    dateOfBirth: '1990-01-01',
    ...recent,
    firstArrival: '2023-11-01',
    residentVisa: { granted: '2023-11-01', category: 'general' },
    resident: {
      prv: { ...ready, otherCommitments: ['investment', 'business'] },
      travel: { ...onshore, firstEntryClass: 'standard' },
    },
  },
  // Back in New Zealand after most of the last two years overseas, on no
  // Australian basis, a resident claims the investment without its amount:
  // NZ-P2-2 is to be confirmed (PD-222).
  {
    simulationDate: date,
    dateOfBirth: '1990-01-01',
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2027-06-01',
    trips: [
      { departed: '2024-11-01', returned: '2025-11-01' },
      { departed: '2025-11-05', returned: '2026-11-01' },
    ],
    resident: {
      prv: { ...ready, otherCommitments: ['investment'] },
      travel: { ...onshore, firstEntryClass: 'standard' },
    },
  },
  // A resident overseas for most of the last two years claims the investment
  // and asks, with written support, for the variation for partners of New
  // Zealand citizens. It needs them not to qualify for a permanent resident
  // visa (RV3.20.5), which here turns on the investment: NZ-P1-3 lists PD-660
  // and PD-661.
  {
    simulationDate: date,
    dateOfBirth: '1990-01-01',
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2027-06-01',
    trips: [
      { departed: '2024-11-01', returned: '2025-11-01' },
      { departed: '2025-11-05', returned: '2026-11-01' },
      { departed: '2026-11-10' },
    ],
    resident: {
      prv: {
        ...ready,
        otherCommitments: ['investment'],
        qualifyingNzInvestmentNzd: 1_000_000,
        investmentMonthsAfterGrant: 24,
      },
      travel: {
        firstEntryClass: 'standard',
        currentlyInNz: false,
        restrictedEntry: false,
        action: 'variation',
        variationBasis: 'partner',
        nzCitizenPartnerSupportsInWriting: true,
        sameOngoingSponsoredPartnership: true,
        conditionsCompliedWithToDate: true,
      },
    },
  },
  // The same variation without the investment and without confirming
  // whether the resident visa was issued on arrival on an Australian basis:
  // whether the holder qualifies for a permanent resident visa is open, so
  // NZ-P1-3 lists PD-545.
  {
    simulationDate: date,
    dateOfBirth: '1990-01-01',
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2027-06-01',
    trips: [
      { departed: '2024-11-01', returned: '2025-11-01' },
      { departed: '2025-11-05', returned: '2026-11-01' },
      { departed: '2026-11-10' },
    ],
    resident: {
      prv: { ...ready, australianPrvBasis: undefined },
      travel: {
        firstEntryClass: 'standard',
        currentlyInNz: false,
        restrictedEntry: false,
        action: 'variation',
        variationBasis: 'partner',
        nzCitizenPartnerSupportsInWriting: true,
        sameOngoingSponsoredPartnership: true,
        conditionsCompliedWithToDate: true,
      },
    },
  },
  // A resident overseas for most of the last two years claims an investment
  // after RV2.5 suspends it: NZ-P2-2 points to RV3.20.15 and RV4.20.15, and
  // applying on it for travel conditions or a further resident visa lists
  // PD-661 on NZ-P1-3 and NZ-P1-4.
  ...(['variation', 'subsequent'] as const).map((action): NzFullRequest => ({
    simulationDate: values.commitmentSuspendedFrom.value,
    dateOfBirth: '1990-01-01',
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2030-01-01',
    trips: [{ departed: '2024-11-01', returned: '2027-05-01' }],
    resident: {
      prv: { ...ready, otherCommitments: ['investment'] },
      travel: {
        ...onshore,
        firstEntryClass: 'standard',
        action,
        variationBasis: 'held-investment',
      },
    },
  })),
  // An ordinary variation asked after the travel conditions ended overseas:
  // the visa can no longer be varied (RV3.1), so NZ-P1-3 points to RV4.
  {
    simulationDate: date,
    dateOfBirth: '1990-01-01',
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2026-11-15',
    trips: [{ departed: '2026-11-10' }],
    resident: {
      prv: ready,
      travel: {
        firstEntryClass: 'standard',
        currentlyInNz: false,
        restrictedEntry: false,
        action: 'variation',
        variationBasis: 'ordinary',
        conditionsCompliedWithToDate: true,
      },
    },
  },
  // The same, asked by someone whose resident visa issued on arrival on an
  // Australian basis ended when they left (SRC-575): NZ-P1-3 cites RV3.1,
  // SRC-575 and R5.30.1.
  {
    simulationDate: date,
    dateOfBirth: '1990-01-01',
    firstArrival: '2020-01-01',
    residentVisa: { granted: '2020-01-01', category: 'general' },
    travelConditionsEnd: '2027-06-01',
    trips: [
      { departed: '2026-05-01', returned: '2026-06-01' },
      { departed: '2026-11-10' },
    ],
    resident: {
      prv: {
        ...ready,
        australianPrvBasis: 'on-arrival',
        australianPrvGrantedOn: '2026-06-01',
        australianPrvLapsedOn: '2026-11-10',
        australianPrvVerifiedOn: '2026-11-10',
      },
      travel: {
        firstEntryClass: 'standard',
        currentlyInNz: false,
        restrictedEntry: false,
        action: 'variation',
        variationBasis: 'ordinary',
        conditionsCompliedWithToDate: true,
      },
    },
  },
  // A partner granted residence in their own right who also claims the
  // investment, in a joint application made today with the resident of three
  // years above: NZ-P2-PARTNER lists PD-660 and PD-661.
  {
    ...joint({}),
    firstArrival: '2023-11-01',
    residentVisa: { granted: '2023-11-01', category: 'general' },
    common: {
      ...joint({}).common,
      dependants: [
        {
          relation: 'partner',
          dateOfBirth: '1992-05-01',
          partnershipRequirementsMet: true,
          identityDocuments: true,
          character: 'clear',
          prvApplication: {
            ...recent,
            firstArrival: '2023-11-01',
            residentVisa: { granted: '2023-11-01', category: 'general' },
            travel: onshore,
            prv: {
              ...ready,
              role: 'independent',
              otherCommitments: ['investment'],
            },
          },
        },
      ],
    },
  },
  // The older child ages out by the projected date.
  joint({}),
  // A younger child: the common date cannot be confirmed (PD-222).
  joint({ dateOfBirth: '2012-01-01', relocationAuthority: 'right-evidenced' }),
  // A pre-reform SMC invitation (SR3.5.15), the historical dairy-worker
  // character exception (RV4.20.10) and filing at the border (R2.40.2).
  {
    simulationDate: date,
    resident: {
      travel: { action: 'subsequent', filipinoDairyExceptionClaimed: true },
    },
    skilled: { smc: { invitedOn: recent.firstArrival } },
    common: { residenceFiling: { atImmigrationControlArea: true } },
  },
];

function engineRules() {
  const rules = new Map<string, RuleMeta>();
  const pathways = new Map<string, { 'zh-CN': string; en: string }>();
  const sameSource = (a: SourceRef, b: SourceRef) =>
    a.srcId === b.srcId && a.locator === b.locator;
  for (const request of requests) {
    const [zh, en] = (['zh-CN', 'en'] as const).map(
      (locale) =>
        evaluateNewZealandFull({ ...request, locale }).columns[0].pathways,
    );
    zh.forEach((pathway, i) => {
      pathways.set(pathway.id, { 'zh-CN': pathway.title, en: en[i].title });
      pathway.checks.forEach((check, j) => {
        // Per-member PRV checks repeat the joint member condition.
        if (/^NZ-P2-(PARTNER|CHILD)-\d+$/.test(check.id)) return;
        const rule = rules.get(check.id) ?? {
          id: check.id,
          ruleSetId: full.ruleSetId,
          title: check.title,
          titleEn: en[i].checks[j].title,
          sources: [],
          pendingDetails: [],
        };
        for (const source of check.sources)
          if (!rule.sources.some((known) => sameSource(known, source)))
            rule.sources.push(source);
        for (const pd of check.pendingDetails ?? [])
          if (!rule.pendingDetails.includes(pd)) rule.pendingDetails.push(pd);
        rules.set(check.id, rule);
      });
    });
  }
  return {
    rules: [...rules.values()],
    pathways: [...pathways].map(([id, title]) => ({ id, title })),
  };
}

// Pay thresholds by effective date or occupation code are shown as tables,
// the work-to-residence window in months and the OET grades in their order.
const hourlyByDate = [
  'smcRateBase',
  'smcRateOrdinary',
  'smcRateAmber',
  'smcRateOneHalf',
  'smcRateTwice',
  'smcRateTriple',
  'greenRateBase',
  'greenRatePlus15',
  'greenRatePlus30',
  'greenRatePlus50',
  'greenRateTwice',
  'careRates',
] as const;

function displayParameter(
  name: string,
  locale: Locale,
): PolicyParameterValue | undefined {
  const label = (key: TranslationKey) => t(key, locale);
  const rows = (
    rates: Readonly<Record<string, number | string>>,
    key: TranslationKey,
    amount: TranslationKey,
  ) =>
    Object.entries(rates).map(([row, value]) => ({
      [label(key)]: row,
      [label(amount)]: value,
    }));
  if (name === 'parentMedianIncome')
    return rows(
      values.parentMedianIncome.value,
      'nz.policy.from',
      'nz.policy.medianWage',
    );
  if (name === 'tierOneEmployeeRates' || name === 'tierOneContractRates')
    return rows(
      values[name].value,
      'nz.policy.occupation',
      'nz.policy.hourlyRate',
    );
  if (name === 'greenListRemoved' || name === 'greenListMoved')
    return rows(
      values[name].value,
      'nz.policy.occupation',
      'nz.policy.occupationTitle',
    );
  if (name === 'greenTierOneCodes' || name === 'greenTierTwoCodes')
    return rows(
      Object.fromEntries(
        Object.entries(values[name].value).map(([from, codes]) => [
          from,
          codes.join(punct(locale).list),
        ]),
      ),
      'nz.policy.from',
      'nz.policy.occupation',
    );
  const hourly = hourlyByDate.find((id) => id === name);
  if (hourly)
    return rows(values[hourly].value, 'nz.policy.from', 'nz.policy.hourlyRate');
  if (name === 'workResidenceMonths')
    return label('nz.policy.monthsInWindow')
      .replace('{required}', String(values.workResidenceMonths.value.required))
      .replace('{window}', String(values.workResidenceMonths.value.window));
  if (name === 'englishOetGrades') {
    const p = punct(locale);
    return `${label('nz.policy.lowToHigh')}${p.colon}${values.englishOetGrades.value.join(p.list)}`;
  }
}

const engine = engineRules();
const [set] = newZealandRuleSets;

export const newZealandPolicy = withPolicySources({
  ruleSets: [set],
  displayedRuleSets: [set],
  uncheckedSites: [
    { site: 'www.govt.nz', checkedOn: '2026-12-07' },
    { site: 'www.legislation.govt.nz', checkedOn: '2026-12-01' },
  ],
  pathways: engine.pathways,
  parameters: { [set.id]: full },
  rules: { [set.id]: engine.rules },
  displayParameter,
  changelog: [
    {
      date: values.unlawfulChildRuleFrom.value,
      title: t('nz.policy.unlawfulChildChange'),
      titleEn: t('nz.policy.unlawfulChildChange', 'en'),
      summary: t('nz.policy.unlawfulChildSummary'),
      summaryEn: t('nz.policy.unlawfulChildSummary', 'en'),
      sources: [...values.unlawfulChildRuleFrom.sources],
    },
    {
      date: values.grantFeeEffective.value,
      title: t('nz.policy.feeChange'),
      titleEn: t('nz.policy.feeChange', 'en'),
      summary: t('nz.policy.feeSummary'),
      summaryEn: t('nz.policy.feeSummary', 'en'),
      sources: [...values.grantFeeEffective.sources],
    },
    {
      date: values.smcFrom.value,
      title: t('nz.policy.smcChange'),
      titleEn: t('nz.policy.smcChange', 'en'),
      summary: t('nz.policy.smcSummary'),
      summaryEn: t('nz.policy.smcSummary', 'en'),
      sources: [...values.smcFrom.sources],
    },
    {
      date: values.commitmentApprovedBefore.value,
      title: t('nz.policy.commitmentApprovedChange'),
      titleEn: t('nz.policy.commitmentApprovedChange', 'en'),
      summary: t('nz.policy.commitmentApprovedSummary'),
      summaryEn: t('nz.policy.commitmentApprovedSummary', 'en'),
      sources: [...values.commitmentApprovedBefore.sources],
    },
    {
      date: values.commitmentSuspendedFrom.value,
      title: t('nz.policy.commitmentSuspendedChange'),
      titleEn: t('nz.policy.commitmentSuspendedChange', 'en'),
      summary: t('nz.policy.commitmentSuspendedSummary'),
      summaryEn: t('nz.policy.commitmentSuspendedSummary', 'en'),
      sources: [...values.commitmentSuspendedFrom.sources],
    },
    {
      date: values.commitmentSuspendedFrom.value,
      title: t('nz.policy.heldCommitmentChange'),
      titleEn: t('nz.policy.heldCommitmentChange', 'en'),
      summary: t('nz.policy.heldCommitmentSummary'),
      summaryEn: t('nz.policy.heldCommitmentSummary', 'en'),
      sources: [
        { srcId: 'SRC-822', locator: 'RV3.20.15–RV3.20.20, pp9–10' },
        { srcId: 'SRC-822', locator: 'RV4.20.15–RV4.20.20, pp11–12' },
      ],
    },
    {
      date: values.greenListChangeFrom.value,
      title: t('nz.policy.greenListChange'),
      titleEn: t('nz.policy.greenListChange', 'en'),
      summary: t('nz.policy.greenListSummary'),
      summaryEn: t('nz.policy.greenListSummary', 'en'),
      sources: [
        ...values.greenListChangeFrom.sources,
        { srcId: 'SRC-237', locator: 'SR5.10(b); SR5.15(l)' },
      ],
    },
    {
      date: values.investorRiskFrom.value,
      title: t('nz.policy.investorRiskChange'),
      titleEn: t('nz.policy.investorRiskChange', 'en'),
      summary: t('nz.policy.investorRiskSummary'),
      summaryEn: t('nz.policy.investorRiskSummary', 'en'),
      sources: [...values.investorRiskFrom.sources],
    },
    {
      date: values.businessInvestorChangeFrom.value,
      title: t('nz.policy.businessInvestorChange'),
      titleEn: t('nz.policy.businessInvestorChange', 'en'),
      summary: t('nz.policy.businessInvestorSummary'),
      summaryEn: t('nz.policy.businessInvestorSummary', 'en'),
      sources: [...values.businessInvestorChangeFrom.sources],
    },
    {
      date: values.businessInvestorRiskFrom.value,
      title: t('nz.policy.businessRiskChange'),
      titleEn: t('nz.policy.businessRiskChange', 'en'),
      summary: t('nz.policy.businessRiskSummary'),
      summaryEn: t('nz.policy.businessRiskSummary', 'en'),
      sources: [...values.businessInvestorRiskFrom.sources],
    },
  ],
});
