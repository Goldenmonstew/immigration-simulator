import {
  evaluateMalaysiaAmendment,
  evaluateMalaysiaFull,
  type CountryColumn,
  type Locale,
  type MyFullRequest,
  type RuleMeta,
} from '@uk-immigration/engine';
import {
  malaysiaA1752 as amended,
  malaysiaFull2026_11 as full,
  type SourceRef,
} from '@uk-immigration/policy-data';
import { t, type TranslationKey } from '../i18n';
import type { myZh } from '../i18n/countries/malaysia';
import { COUNTRY_NAMES } from './country-name-table';
import { MY_TARGETS, myPathwayByTarget } from './malaysia-fields';
import {
  withPolicySources,
  type PolicyParameterValue,
  type PolicyRuleSet,
} from './policy';

const ruleSetId = full.ruleSetId;
const values = full.values;
const valuesOf = (id?: string) =>
  id === amended.ruleSetId ? amended.values : values;
const title = (key: TranslationKey) => ({ 'zh-CN': t(key), en: t(key, 'en') });

// Answer sets that together reach every source and pending detail each
// condition cites (a unit test checks them against random answers). Each
// set assesses all fifteen routes.
const date = full.asOf;
const answered: MyFullRequest = {
  simulationDate: date,
  dateOfBirth: '1980-01-01',
  nationality: 'US',
  passportExpiry: '2030-01-01',
  passes: [{ kind: 'employment', from: '2015-01-01', to: '2028-12-31' }],
  trips: [],
  family: {
    tie: 'wife-of-citizen',
    marriedOn: '2015-01-01',
    marriageRegistration: 'malaysia',
    separated: false,
    divorced: false,
  },
  citizenSponsor: true,
  residencePassSponsor: true,
  citizenReferees: 2,
  immigrationRecord: 'clear',
  criminalRecord: 'none',
  previousPrRefusalOn: null,
  evidence: { applicantIncome: true },
  language: { malay: 'good', english: 'good' },
  was: { regulatorRecognition: true, citizenSponsor: true },
  rep: {
    relation: 'wife',
    participantHasSatk: true,
    approvalLetterValidUntil: '2027-01-01',
    marriedBeforeRepApplication: true,
    participantSponsor: true,
    referees: 2,
  },
  citizenship: {
    permanentResidentSince: '2010-01-01',
    intendsToResidePermanently: 'yes',
    qualifyingReferees: 2,
    renounceOtherNationality: 'yes',
    completeTravelRecords: true,
    taxReturnsFiveYears: true,
    inFederationOnMerdekaDay: false,
  },
  mm2h: {
    category: 'gold',
    fromCountryWithDiplomaticRelations: true,
    viaLicensedOperator: true,
    fixedDepositUsd: 500_000,
    propertyValueRm: 1_000_000,
    daysPerYear: 90,
    goodConductCertificates: true,
    healthInsurance: true,
    dependants: 0,
    needsToWork: false,
  },
  work: { basicMonthlySalaryRm: 25_000 },
  rpt: { taxYearsPaid: 3, qualification: true, totalExperienceYears: 10 },
  deRantau: {
    talent: 'non-tech',
    annualIncomeUsd: 80_000,
    workType: 'remote-employee',
    employerRegisteredInMalaysia: false,
    contractStart: '2025-01-01',
    dependants: 0,
  },
};
const samples: MyFullRequest[] = [
  { simulationDate: date },
  answered,
  // Open answers that name a pending detail: a marriage registered abroad,
  // a reported separation, an adopted child, pass breaks and Residence Pass
  // time, minister's consent for residence, an undecided oath.
  {
    ...answered,
    nationality: 'JP',
    passes: [
      { kind: 'ltsvp-spouse', from: '2019-01-01', to: '2021-12-31' },
      { kind: 'ltsvp-spouse', from: '2022-04-01', to: '2024-03-31' },
      { kind: 'residence', from: '2024-04-01', to: '2029-03-31' },
    ],
    trips: [
      { departed: '2020-01-01', returned: '2021-06-01', reason: 'education' },
    ],
    family: {
      tie: 'husband-of-citizen',
      marriedOn: '2015-01-01',
      marriageRegistration: 'foreign-only',
      separated: true,
      divorced: false,
      childRelation: 'adopted',
    },
    citizenship: {
      ...answered.citizenship,
      permanentResidentSince: null,
      renounceOtherNationality: 'unsure',
      inFederationOnMerdekaDay: undefined,
    },
    rep: { ...answered.rep, relation: 'child' },
    mm2h: { ...answered.mm2h, category: 'sez', daysPerYear: 30 },
    deRantau: {
      ...answered.deRantau,
      talent: 'tech',
      annualIncomeUsd: 36_000,
      workType: 'freelancer',
    },
    work: { basicMonthlySalaryRm: 4_000, employer: 'gbs-language' },
  },
  {
    ...answered,
    simulationDate: '2026-05-01',
    dateOfBirth: '2008-05-01',
    nationality: 'IL',
    passes: [
      { kind: 'ltsvp-spouse', from: '2025-01-01', to: '2026-12-31' },
      { kind: 'student', from: '2020-01-01', to: '2026-12-31' },
    ],
    family: { tie: 'child-of-citizen', childRelation: 'adopted' },
    previousPrRefusalOn: '2026-01-01',
    rep: { relation: 'husband' },
    citizenship: { renounceOtherNationality: 'no' },
    mm2h: { category: 'silver' },
  },
  // A reported separation, MM2H stays short of the days at 50 or over, and
  // pass time that only adds up across a break.
  {
    ...answered,
    dateOfBirth: '1970-01-01',
    passes: [
      { kind: 'ltsvp-spouse', from: '2022-01-01', to: '2023-12-31' },
      { kind: 'ltsvp-spouse', from: '2026-06-01', to: '2028-05-31' },
      { kind: 'student', from: '2020-01-01', to: '2021-06-30' },
      { kind: 'student', from: '2026-06-01', to: '2028-05-31' },
    ],
    family: { ...answered.family, separated: true, divorced: false },
    mm2h: { ...answered.mm2h, daysPerYear: 30 },
  },
  {
    ...answered,
    family: { tie: 'child-of-pr' },
    passes: [
      { kind: 'employment', from: '2021-09-01', to: '2023-11-30' },
      { kind: 'employment', from: '2024-05-01', to: '2027-12-31' },
    ],
    immigrationRecord: 'listed',
    criminalRecord: 'convicted',
    rep: { relation: 'none' },
  },
  // An application already pending on each citizenship route, which the
  // Act A1752 column decides under the unamended text as filed (s.12(2)),
  // with and without the filing date; a minor wife is told about the oath.
  ...(
    [
      ['pendingNaturalisation', 'wife-of-citizen'],
      ['pendingWife', 'wife-of-citizen'],
      ['pendingChild', 'child-of-citizen'],
    ] as const
  ).flatMap(([pending, tie]) =>
    [undefined, '2025-05-01'].map((filedOn) => ({
      ...answered,
      simulationDate: '2026-05-01',
      dateOfBirth: '2010-05-01',
      family: { ...answered.family, tie },
      citizenship: {
        ...answered.citizenship,
        [pending]: true,
        [`${pending}On`]: filedOn,
      },
    })),
  ),
  {
    ...answered,
    citizenship: {
      ...answered.citizenship,
      pendingNaturalisation: false,
      pendingWife: false,
      pendingChild: false,
    },
  },
  // A former citizen's Residence Pass (Category 5) only needs a valid pass,
  // under its own condition title.
  { ...answered, family: { tie: 'former-citizen' } },
  // A family tie to a citizen the questions do not list (PD-434).
  { ...answered, family: { tie: 'other-citizen-family' } },
  // Fully foreign pass years reached only by joining a professional visit
  // pass to an Employment Pass (PD-426, recheck-91).
  {
    ...answered,
    family: { tie: 'none' },
    passes: [
      { kind: 'professional-visit', from: '2020-01-01', to: '2022-12-31' },
      { kind: 'employment', from: '2023-01-01', to: '2028-12-31' },
    ],
  },
];

function catalogue(
  evaluate: (request: MyFullRequest) => CountryColumn,
  setId: RuleMeta['ruleSetId'],
) {
  const rules = new Map<string, RuleMeta & { titles: Set<string>[] }>();
  for (const request of samples) {
    const [zh, en] = (['zh-CN', 'en'] as const).map((locale) =>
      evaluate({ ...request, locale }),
    );
    zh.pathways.forEach((pathway, p) =>
      pathway.checks.forEach((check, c) => {
        const rule = rules.get(check.id) ?? {
          id: check.id,
          title: '',
          titleEn: '',
          sources: [],
          pendingDetails: [],
          ruleSetId: setId,
          titles: [new Set<string>(), new Set<string>()],
        };
        rule.titles[0].add(check.title);
        rule.titles[1].add(en.pathways[p].checks[c].title);
        for (const source of check.sources)
          if (
            !rule.sources.some(
              (known) =>
                known.srcId === source.srcId &&
                known.locator === source.locator,
            )
          )
            rule.sources.push(source);
        for (const pending of check.pendingDetails ?? [])
          if (!rule.pendingDetails.includes(pending))
            rule.pendingDetails.push(pending);
        rules.set(check.id, rule);
      }),
    );
  }
  // A condition titled differently on different routes lists every title.
  // 'en': every browser must keep the static page's order (React #418).
  return [...rules.values()]
    .map(({ titles: [zh, en], ...rule }): RuleMeta => ({
      ...rule,
      title: [...zh].join('／'),
      titleEn: [...en].join(' / '),
      pendingDetails: rule.pendingDetails.sort(),
    }))
    .sort((a, b) => a.id.localeCompare(b.id, 'en'));
}

const set: PolicyRuleSet = {
  id: ruleSetId,
  title: title('my.policy.title'),
  kind: 'LAW',
  status: 'CURRENT_LAW',
  sources: [
    {
      srcId: 'SRC-500',
      locator: 'Bahagian III; Jadual Pertama; Jadual Kedua, Bahagian III',
    },
    { srcId: 'SRC-503', locator: 's.8(3) p12–14, s.10 p18' },
    { srcId: 'SRC-505', locator: '§§4–15 p17–34' },
  ],
};

// Gazetted but not in force, with no commencement date (PD-417): the badge
// reads "announced, not in force"; `IN_FORCE_FUTURE_VERSION` needs a date.
const amendmentSet: PolicyRuleSet = {
  id: amended.ruleSetId,
  title: title('my.policy.amendmentTitle'),
  kind: 'ANNOUNCED',
  status: 'ANNOUNCED_NOT_IN_FORCE',
  sources: [
    {
      srcId: 'SRC-501',
      locator: 's.1(2) p3, ss.2–3 p3–4, s.5 p4, s.6 p5, s.8 p6, s.12 p8',
    },
    {
      srcId: 'SRC-502',
      locator: 'List of Amendments A1752 COMMENCEMENTREMARK',
    },
  ],
};

type ParamLabel =
  Extract<keyof typeof myZh, `my.param.${string}`> extends `my.param.${infer S}`
    ? S
    : never;
type Unit = 'rm' | 'usd' | 'percent';
type Field = readonly [ParamLabel | TranslationKey, Unit?];

// MM2H amounts and ages by category, named as in the questionnaire.
const category = (
  unit?: Unit,
  names = ['platinum', 'gold', 'silver', 'sez'],
): Record<string, Field> =>
  Object.fromEntries(
    names.map((name) => [
      name,
      [`my.option.mm2hCategory.${name}` as TranslationKey, unit],
    ]),
  );

// Field names of the nested parameters, with their currency or unit.
const fields: Record<string, Record<string, Field>> = {
  prWife: {
    marriageYears: ['marriageYears'],
    ltsvpMonths: ['ltsvpMonthsOver'],
  },
  prHusband: {
    marriageYears: ['marriageYears'],
    ltsvpYears: ['ltsvpYears'],
    maxGapMonths: ['maxGapMonths'],
  },
  prChild: { underAge: ['underAge'], passMonths: ['passMonthsOver'] },
  prWas: {
    passYears: ['passYears'],
    maxGapMonths: ['maxGapMonths'],
    dependantPassMonths: ['dependantPassMonths'],
    childUnderAge: ['childUnderAge'],
  },
  prCollection: {
    approvalValidMonths: ['approvalValidMonths'],
    collectionDays: ['collectionDays'],
  },
  rep: {
    wifeMarriageYears: ['wifeMarriageYears'],
    husbandMarriageYears: ['husbandMarriageYears'],
    childUnderAge: ['childUnderAge'],
    passportMonths: ['passportMonths'],
    referees: ['referees'],
    refereeMinAge: ['refereeMinAge'],
    ltsvpFeePerYearRm: ['ltsvpFeePerYear', 'rm'],
    prFeeRm: ['prFee', 'rm'],
  },
  residencePass: {
    passportMonths: ['passportMonths'],
    citizenFamilyYears: ['citizenFamilyYears'],
    prFamilyYears: ['prFamilyYears'],
    childMaxAge: ['childMaxAge'],
    sponsorMinAge: ['sponsorMinAge'],
    feeRm: ['passFee', 'rm'],
    feeYears: ['feeYears'],
  },
  naturalisation: {
    minAge: ['minAge'],
    residenceYears: ['residenceYears'],
    windowYears: ['windowYears'],
    recentMonths: ['recentMonths'],
    referees: ['referees'],
    refereeMinAge: ['refereeMinAge'],
    refereeKnownYears: ['refereeKnownYears'],
  },
  wifeRegistration: {
    residenceYears: ['residenceYears'],
    dissolutionYears: ['dissolutionYears'],
  },
  childRegistration: { underAge: ['underAge'] },
  citizenshipFeesRm: {
    application: ['applicationFee', 'rm'],
    naturalisationCertificate: ['naturalisationCertificate', 'rm'],
    naturalisationCertificateMerdeka: [
      'naturalisationCertificateMerdeka',
      'rm',
    ],
    merdekaDay: ['merdekaDay'],
    wifeCertificate: ['wifeCertificate', 'rm'],
    childCertificate: ['childCertificate', 'rm'],
  },
  deprivation: {
    withinYears: ['withinYears'],
    prisonMonths: ['prisonMonths'],
    fineRm: ['fine', 'rm'],
    abroadYears: ['abroadYears'],
  },
  constitutionAmendment2025: {
    royalAssent: ['royalAssent'],
    gazetted: ['gazetted'],
    newMinAge: ['newMinAge'],
    oathMonths: ['oathMonths'],
  },
  spouseLtsvp: {
    minMonths: ['minMonths'],
    maxYears: ['maxYears'],
    feePerYearRm: ['passFeePerYear', 'rm'],
  },
  mm2hAge: { ...category(), sezOlderAge: ['sezOlderAge'] },
  mm2hDepositUsd: {
    ...category('usd'),
    sezOlder: ['sezOlder', 'usd'],
    withdrawalPercent: ['withdrawalShare', 'percent'],
  },
  mm2hParticipationFeeRm: category('rm'),
  mm2hProperty: {
    ...category('rm', ['platinum', 'gold', 'silver']),
    resaleYears: ['resaleYears'],
    purchaseYears: ['purchaseYears'],
  },
  mm2hStay: { days: ['days'], exemptAge: ['exemptAge'] },
  mm2hPassYears: category(),
  mm2hRenewalFeeRm: { ...category('rm'), everyYears: ['everyYears'] },
  mm2hDependants: {
    childUnconditionalAge: ['childUnconditionalAge'],
    childMaxAge: ['childMaxAge'],
    childMaxAgeOther: ['childMaxAgeOther'],
  },
  mm2hScreening: {
    minAge: ['conductMinAge'],
    validMonths: ['conductValidMonths'],
    insuranceMaxAge: ['insuranceMaxAge'],
  },
  mm2hPassFeesRm: {
    principalPerYear: ['principalPerYear', 'rm'],
    principalIssuance: ['principalIssuance', 'rm'],
    dependantPerYear: ['dependantPerYear', 'rm'],
    dependantIssuance: ['dependantIssuance', 'rm'],
  },
  mm2hSystemFeeRm: { amount: ['amount', 'rm'], from: ['from'] },
  rpt: {
    workYears: ['workYears'],
    epValidityMonths: ['epValidityMonths'],
    taxYears: ['taxYears'],
    basicSalaryRm: ['basicSalary', 'rm'],
    experienceYears: ['experienceYears'],
    passYears: ['passTermYears'],
    dependantUnderAge: ['childUnderAge'],
  },
  deRantauIncomeUsd: {
    tech: ['techIncome', 'usd'],
    techFrom: ['techFrom'],
    techBefore: ['techBefore', 'usd'],
    nonTech: ['nonTechIncome', 'usd'],
  },
  deRantau: {
    minAge: ['minAge'],
    passportMonths: ['passportMonths'],
    contractMonths: ['contractMonths'],
    maxMonths: ['maxMonths'],
    excludedNationality: ['excludedNationality'],
    initialMinMonths: ['initialMinMonths'],
    initialMaxMonths: ['initialMaxMonths'],
    renewals: ['renewals'],
    renewalMonths: ['renewalMonths'],
    childUnderAge: ['childUnderAge'],
    processingFeeRm: ['processingFee', 'rm'],
    dependantFeeRm: ['dependantFee', 'rm'],
    passFeeQuarterRm: ['passFeeQuarter', 'rm'],
    passFeeQuarterMonths: ['passFeeQuarterMonths'],
    passFeeYearRm: ['passFeePerYear', 'rm'],
  },
  employmentPass: {
    revisedFrom: ['revisedFrom'],
    minPassMonths: ['minPassMonths'],
    maxPassMonths: ['maxPassMonths'],
    childUnderAge: ['childUnderAge'],
  },
  category3Pay: {
    manufacturing: ['manufacturingCategory3', 'rm'],
    gbsUntil: ['gbsUntil'],
  },
  successionPlan: {
    from: ['successionPlanFrom'],
    fourthQuarterFrom: ['successionPlanFourthQuarterFrom'],
  },
  refusedRefund: { endsFrom: ['refusedRefundEndsFrom'] },
};
// Amounts payable by nationality (deposit and security bond).
const byNationality: Record<string, Record<string, Field>> = {
  prDepositRm: {
    otherCountries: ['otherCountries', 'rm'],
    refundYears: ['refundYears'],
  },
  securityBondRm: { otherCountries: ['otherCountries', 'rm'] },
};
const amounts = ['prFeeRm'];

function displayParameter(
  name: string,
  locale: Locale,
  setId?: string,
): PolicyParameterValue | undefined {
  const values = valuesOf(setId);
  const label = (key: Field[0]) =>
    t((key.includes('.') ? key : `my.param.${key}`) as TranslationKey, locale);
  const format = (value: number | string, unit?: Unit) =>
    typeof value === 'string' || !unit
      ? value
      : unit === 'percent'
        ? `${value}%`
        : `${unit === 'rm' ? 'RM' : 'USD'}\u00a0${value.toLocaleString(locale)}`;
  const country = (code: string) =>
    code === 'stateless'
      ? t('my.form.stateless', locale)
      : COUNTRY_NAMES[locale][code];
  const value = (values as Record<string, { value: unknown }>)[name]
    ?.value as Record<string, number | string | Record<string, number>>;
  const shown = (layout: Record<string, Field>) =>
    Object.fromEntries(
      Object.entries(layout).map(([field, [key, unit]]) => [
        label(key),
        field === 'excludedNationality'
          ? country(value[field] as string)
          : format(value[field] as number | string, unit),
      ]),
    );
  const table = (rates: Record<string, number>) =>
    Object.entries(rates).map(([code, amount]) => ({
      [label('nationality')]: country(code),
      [label('amount')]: format(amount, 'rm'),
    }));
  if (amounts.includes(name))
    return format(values[name as 'prFeeRm'].value, 'rm');
  if (byNationality[name])
    return {
      ...shown(byNationality[name]),
      [label('byNationality')]: table(
        value.byNationality as Record<string, number>,
      ),
      ...(name === 'securityBondRm' && {
        [label('mdecOnly')]: table(value.mdecOnly as Record<string, number>),
      }),
    };
  const layout = fields[name];
  if (!layout) return undefined;
  if (name === 'wifeRegistration' && setId === amended.ruleSetId)
    return shown({
      ...layout,
      dissolutionYears: ['dissolutionYearsFromRegistration'],
    });
  if (name !== 'employmentPass') return shown(layout);
  // Minimum basic monthly salary by category, revised and before, and the
  // longest employment under the revised policy and per approval.
  const { revised, previous, maxEmploymentYears, maxApprovalYears } =
    values.employmentPass.value;
  const categories = ['category1', 'category2', 'category3'] as const;
  return {
    ...shown(layout),
    [label('salaryByCategory')]: categories.map((key) => ({
      [label('category')]: label(key),
      [label('revised')]: format(revised[key], 'rm'),
      [label('previous')]: format(previous[key], 'rm'),
    })),
    [label('maxEmploymentYears')]: categories.map((key) => ({
      [label('category')]: label(key),
      [label('years')]: maxEmploymentYears[key],
    })),
    [label('maxApprovalYears')]: categories.map((key) => ({
      [label('category')]: label(key),
      [label('years')]: maxApprovalYears[key],
    })),
  };
}

// Amounts are grouped the same way in both languages.
function fill(text: string, entries: Record<string, string | number>) {
  return Object.entries(entries).reduce(
    (filled, [name, value]) =>
      filled.replaceAll(`{${name}}`, value.toLocaleString('en')),
    text,
  );
}
const change = (
  key:
    | 'employmentPass'
    | 'deRantau'
    | 'mm2hSystem'
    | 'successionPlan'
    | 'refusedRefund'
    | 'amendment'
    | 'amendmentColumn',
  on: string,
  sources: readonly SourceRef[],
  entries: Record<string, string | number>,
) => ({
  date: on,
  title: t(`my.policy.change.${key}`),
  titleEn: t(`my.policy.change.${key}`, 'en'),
  summary: fill(t(`my.policy.change.${key}.summary`), entries),
  summaryEn: fill(t(`my.policy.change.${key}.summary`, 'en'), entries),
  sources: [...sources],
});

const ep = values.employmentPass;
const epSources = [...ep.sources, ...values.category3Pay.sources];
const income = values.deRantauIncomeUsd;
const plan = values.successionPlan;
const amendment = values.constitutionAmendment2025;
export const malaysiaPolicy = withPolicySources({
  ruleSets: [set, amendmentSet],
  displayedRuleSets: [set, amendmentSet],
  pathways: MY_TARGETS.map((target) => ({
    id: myPathwayByTarget[target],
    title: title(`my.target.${target}`),
  })),
  parameters: {
    [ruleSetId]: { asOf: full.asOf, ruleSetId, values },
    [amended.ruleSetId]: {
      asOf: amended.asOf,
      ruleSetId: amended.ruleSetId,
      values: amended.values,
    },
  },
  rules: {
    [ruleSetId]: catalogue(
      (request) => evaluateMalaysiaFull(request).columns[0],
      ruleSetId,
    ),
    [amended.ruleSetId]: catalogue(
      evaluateMalaysiaAmendment,
      amended.ruleSetId,
    ),
  },
  displayParameter,
  changelog: [
    change('employmentPass', ep.value.revisedFrom, epSources, {
      ...ep.value.revised,
      ...values.category3Pay.value,
      ...Object.fromEntries(
        Object.entries(ep.value.previous).map(([key, amount]) => [
          `old${key}`,
          amount,
        ]),
      ),
    }),
    change('deRantau', income.value.techFrom, income.sources, {
      tech: income.value.tech,
      before: income.value.techBefore,
    }),
    change(
      'mm2hSystem',
      values.mm2hSystemFeeRm.value.from,
      values.mm2hSystemFeeRm.sources,
      { amount: values.mm2hSystemFeeRm.value.amount },
    ),
    change('successionPlan', plan.value.from, plan.sources, {
      year: plan.value.from.slice(0, 4),
      quarterYear: plan.value.fourthQuarterFrom.slice(0, 4),
    }),
    change(
      'refusedRefund',
      values.refusedRefund.value.endsFrom,
      values.refusedRefund.sources,
      {},
    ),
    change('amendment', amendment.value.gazetted, amendment.sources, {
      assent: amendment.value.royalAssent,
      age: values.naturalisation.value.minAge,
      newAge: amendment.value.newMinAge,
    }),
    change('amendmentColumn', '2026-11-29', amendmentSet.sources, {
      age: values.naturalisation.value.minAge,
      newAge: amended.values.naturalisation.value.minAge,
    }),
  ],
});
