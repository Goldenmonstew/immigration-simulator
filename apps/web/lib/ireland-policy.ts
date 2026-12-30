import {
  IRELAND_CONDITION_IDS,
  IRELAND_FULL_PATHWAY_TITLES,
  irelandCondition,
  type Locale,
  type RuleMeta,
  type RuleSetId,
} from '@uk-immigration/engine';
import {
  ireland2026_11,
  irelandBill2026,
  irelandFull2026_11,
  irelandLtrTimelineSources,
  type SourceRef,
} from '@uk-immigration/policy-data';
import { t, type TranslationKey } from '../i18n';
import {
  withPolicySources,
  type CountryPolicy,
  type PolicyParameterValue,
} from './policy';
import {
  irelandDraftTimeRuleTitles,
  irelandRuleSets,
  irelandTimeRuleTitles,
} from './ireland-rule-sets';

const [set, draftSet] = irelandRuleSets;
const ruleSetId = set.id;
const draftRuleSetId = draftSet.id;
const time = ireland2026_11.values;
const full = irelandFull2026_11;
const bill = irelandBill2026.values;

// Pending details each condition can show in results (task 89 report,
// docs/pending-details.md and the engine's checks; a test keeps them in step).
const pendingByDetail: Record<string, string[]> = {
  'PD-110': ['A04'],
  'PD-111': ['A04'],
  'PD-112': ['A04'],
  'PD-113': ['A04'],
  'PD-114': ['A04'],
  'PD-117': ['B27'],
  'PD-118': ['B12'],
  'PD-320': ['A01'],
  'PD-321': [
    'A04',
    'B01',
    'B24',
    'B28',
    'C04',
    'IRP-CHECKLIST',
    'IRP-RENEWAL-WINDOW',
  ],
  'PD-322': ['A07', 'A08'],
  'PD-323': ['A04', 'A10', 'A20', 'B02'],
  'PD-324': ['A03', 'A06', 'A16'],
  'PD-325': ['A04', 'A19', 'A21'],
  'PD-326': ['B03', 'B04', 'B06'],
  'PD-327': ['B05'],
  'PD-328': ['B07', 'B08', 'B09'],
  'PD-725': ['B08'],
  'PD-329': [
    'B11',
    'B12',
    'B13',
    'B14',
    'B17',
    'B18',
    'B21',
    'FAMILY-INDEPENDENCE',
    'FAMILY-RENEWAL',
  ],
  'PD-330': [
    'B14',
    'B15',
    'B16',
    'B17',
    'B20',
    'B21',
    'B22',
    'B23',
    'FAMILY-FIRST-REGISTRATION',
  ],
  'PD-331': ['B16', 'B17', 'B18', 'B22'],
  'PD-332': ['B19'],
  'PD-333': ['B26', 'B28', 'C05'],
  'PD-334': ['B27', 'B28', 'C08'],
  'PD-335': ['C01', 'C02', 'C04', 'C07', 'C08', 'C09'],
  'PD-555': ['C01', 'C07'],
  'PD-336': ['D01', 'D02', 'D04', 'D05'],
  'PD-337': ['D02', 'D03', 'D08', 'E02'],
  'PD-338': ['D04', 'D05', 'D06', 'D08', 'E01', 'E02', 'E03'],
  'PD-339': ['A09', 'A10', 'B02', 'B10', 'FAMILY-ENTRY-FEE', 'D08', 'E03'],
};
const pending = (id: string) =>
  Object.entries(pendingByDetail)
    .filter(([, ids]) => ids.includes(id))
    .map(([detail]) => detail);

// Time checks come from the residence clocks shared with the earlier pilot.
const timeRules: [string, readonly SourceRef[], string[]][] = [
  [
    'NAT-CONTINUOUS',
    [
      ...time.continuousYears.sources,
      { srcId: 'SRC-091', locator: 's16A(1) (p26)' },
      { srcId: 'SRC-093', locator: 's295(b) (s16A(1)(d))' },
      {
        srcId: 'SRC-095',
        locator:
          'Guide: Time That Does Not Count; Permissions that do not count',
      },
      ...full.naturalisation.temporaryProtection.sources,
      ...full.naturalisation.covidExtensions.sources,
      ...full.naturalisation.age.sources,
    ],
    ['PD-114', 'PD-115', 'PD-321', 'PD-323', 'PD-460', 'PD-461', 'PD-462'],
  ],
  [
    'NAT-ABSENCES',
    [...time.absenceDays.sources, ...time.exceptionalDays.sources],
    ['PD-111', 'PD-115'],
  ],
  [
    'NAT-PRIOR',
    [...time.priorWindowYears.sources, ...time.priorResidenceDays.sources],
    [
      'PD-112',
      'PD-113',
      'PD-114',
      'PD-115',
      'PD-323',
      'PD-460',
      'PD-461',
      'PD-462',
    ],
  ],
  [
    'SPOUSE-MARRIAGE',
    time.marriageYears.sources,
    ['PD-115'],
  ],
  [
    'STAMP4-WORK-TIME',
    [
      ...time.stamp4Months.sources,
      {
        srcId: 'SRC-094',
        locator: 's18(h) (p10); Schedule Part 1 "month" (p14)',
      },
      ...time.gepRuleFrom.sources,
      ...time.ictRuleFrom.sources,
    ],
    ['PD-116', 'PD-326'],
  ],
  [
    'FAMILY-LEGACY-TIME',
    time.spouse1gYears.sources,
    ['PD-118', 'PD-329'],
  ],
  [
    'WCATT-TIME',
    [
      ...time.wcattMonths.sources,
      ...time.wcattAbsenceMonths.sources,
      {
        srcId: 'SRC-097',
        locator: 'Application form p1',
        url: 'https://www.irishimmigration.ie/wp-content/uploads/2026/02/Without-Conditions-as-to-Time-Stamp-5-editable-23-02-2026.pdf',
      },
      ...full.naturalisation.temporaryProtection.sources,
    ],
    ['PD-114', 'PD-118', 'PD-321', 'PD-460', 'PD-463'],
  ],
];

// The Bill's time checks: its periods, s15C's days for the whole two years
// and the s16A exclusions it adds (PD-496).
const draftTimeRules: typeof timeRules = [
  [
    'NAT-CONTINUOUS',
    [
      ...bill.continuousYears.sources,
      { srcId: 'SRC-091', locator: 's16A(1) (p26)' },
      { srcId: 'SRC-826', locator: 's9(c): new s16A(1)(e)–(g) (p12)' },
    ],
    ['PD-114', 'PD-321', 'PD-490', 'PD-496'],
  ],
  [
    'NAT-ABSENCES',
    [...bill.absenceDays.sources, ...bill.exceptionalDays.sources],
    ['PD-111'],
  ],
  [
    'NAT-PRIOR',
    [...bill.priorWindowYears.sources, ...bill.priorResidenceDays.sources],
    ['PD-112', 'PD-113', 'PD-114', 'PD-492'],
  ],
  [
    'SPOUSE-MARRIAGE',
    bill.marriageYears.sources,
    [],
  ],
];
const draftPending: Record<string, string[]> = {
  'DRAFT-IMMIGRATION-HISTORY': ['PD-495'],
  'DRAFT-RESOURCES': ['PD-490', 'PD-493'],
  'DRAFT-DEBTS': ['PD-490'],
  'DRAFT-LANGUAGE': ['PD-490', 'PD-494'],
  'DRAFT-CIVICS': ['PD-490', 'PD-494'],
  'DRAFT-COMMENCEMENT': ['PD-490'],
};
const isDraftCondition = (id: string) => id.startsWith('DRAFT-');

function conditionRule(id: (typeof IRELAND_CONDITION_IDS)[number], set: RuleSetId) {
  const condition = irelandCondition(id);
  return {
    id: condition.id,
    ruleSetId: set,
    title: condition.zh,
    titleEn: condition.en,
    sources:
      id === 'C01' || id === 'C07'
        ? [...condition.sources, ...irelandLtrTimelineSources]
        : condition.sources,
    pendingDetails: set === ruleSetId ? pending(id) : draftPending[id],
  };
}

const timeRule =
  (set: RuleSetId, titles: Record<string, TranslationKey>) =>
  ([id, sources, pendingDetails]: (typeof timeRules)[number]) => ({
    id: `IE-${id}`,
    ruleSetId: set,
    title: t(titles[`IE-${id}`]),
    titleEn: t(titles[`IE-${id}`], 'en'),
    sources: [...sources],
    pendingDetails,
  });

export const irelandDraftRules: RuleMeta[] = [
  ...draftTimeRules.map(
    timeRule(draftRuleSetId, {
      ...irelandTimeRuleTitles,
      ...irelandDraftTimeRuleTitles,
    }),
  ),
  ...IRELAND_CONDITION_IDS.filter(isDraftCondition).map((id) =>
    conditionRule(id, draftRuleSetId),
  ),
];

export const irelandRules: RuleMeta[] = [
  ...timeRules.map(timeRule(ruleSetId, irelandTimeRuleTitles)),
  ...IRELAND_CONDITION_IDS.filter((id) => !isDraftCondition(id)).map((id) =>
    conditionRule(id, ruleSetId),
  ),
];

// Nested parameter groups are listed by their dotted path.
const parameters: CountryPolicy['parameters'][string]['values'] = { ...time };
for (const [name, entry] of Object.entries(full)) {
  if (typeof entry !== 'object') continue;
  if ('value' in entry && 'sources' in entry) parameters[name] = entry;
  else
    for (const [child, value] of Object.entries(entry))
      parameters[`${name}.${child}`] = value;
}

// Irish association evidence categories, in the order of SRC-400 Table 1.
const associationCategories = [
  'ie.policy.association.experiential',
  'ie.policy.association.family',
  'ie.policy.association.cultural',
  'ie.policy.association.establishment',
] as const;

// Positional lists are shown as labelled tables.
function displayParameter(
  name: string,
  locale: Locale,
): PolicyParameterValue | undefined {
  const label = (key: TranslationKey) => t(key, locale);
  if (name === 'naturalisation.association') {
    const value = full.naturalisation.association.value;
    return {
      ...value,
      maxByCategory: associationCategories.map((key, i) => ({
        [label('ie.policy.category')]: label(key),
        [label('ie.policy.maxPoints')]: value.maxByCategory[i],
      })),
    };
  }
  if (name === 'family.income') {
    const value = full.family.income.value;
    const amounts = value.categoryCWithChildren;
    const income = label('ie.policy.minimumNetIncome').replace(
      '{year}',
      value.childrenTableYear,
    );
    return {
      ...value,
      // The last threshold applies to that many children or more (SRC-386).
      categoryCWithChildren: amounts.map((amount, i) => ({
        [label('ie.policy.children')]:
          `${i + 1}${i === amounts.length - 1 ? '+' : ''}`,
        [income]: `€${amount.toLocaleString(locale)}`,
      })),
    };
  }
  if (name === 'family.workingFamilyPayment') {
    const { from, weeklyLimits, weeks } =
      full.family.workingFamilyPayment.value;
    const euro = (amount: number) => `€${amount.toLocaleString(locale)}`;
    return {
      from,
      weeklyLimits: weeklyLimits.map((limit, i) => ({
        [label('ie.policy.children')]:
          `${i + 1}${i === weeklyLimits.length - 1 ? '+' : ''}`,
        [label('ie.policy.weeklyLimit').replace('{year}', from.slice(0, 4))]:
          euro(limit),
        [label('ie.policy.estimatedNetIncome').replace('{weeks}', String(weeks))]:
          euro(limit * weeks),
      })),
    };
  }
  return undefined;
}

function change(
  date: string,
  key:
    | 'family2026'
    | 'family2025'
    | 'registrationFee'
    | 'minor'
    | 'generalScheme'
    | 'citizenshipBill'
    | 'childIncome2027',
  sources: readonly SourceRef[],
) {
  return {
    date,
    title: t(`ie.policy.change.${key}`),
    titleEn: t(`ie.policy.change.${key}`, 'en'),
    summary: t(`ie.policy.change.${key}Summary`),
    summaryEn: t(`ie.policy.change.${key}Summary`, 'en'),
    sources: [...sources],
  };
}

export const irelandPolicy = withPolicySources({
  ruleSets: [set, draftSet],
  displayedRuleSets: [set, draftSet],
  uncheckedSites: [{ site: 'irishimmigration.ie', checkedOn: '2026-12-22' }],
  pathways: Object.entries(IRELAND_FULL_PATHWAY_TITLES).map(
    ([id, [zh, en]]) => ({ id, title: { 'zh-CN': zh, en } }),
  ),
  parameters: {
    [ruleSetId]: {
      asOf: full.asOf,
      ruleSetId,
      values: parameters,
    },
    [draftRuleSetId]: {
      asOf: irelandBill2026.asOf,
      ruleSetId: draftRuleSetId,
      values: bill,
    },
  },
  rules: { [ruleSetId]: irelandRules, [draftRuleSetId]: irelandDraftRules },
  displayParameter,
  changelog: [
    change(full.family.versions.value.currentFrom, 'family2026', [
      ...full.family.versions.sources,
      ...full.family.income.sources,
    ]),
    change(full.family.versions.value.revisedFrom, 'family2025', [
      ...full.family.versions.sources,
      ...full.family.income.sources,
    ]),
    change(
      full.registration.value.feeFrom,
      'registrationFee',
      full.registration.sources,
    ),
    change(
      full.naturalisation.minor.value.from,
      'minor',
      full.naturalisation.minor.sources,
    ),
    change(
      bill.generalSchemePublishedOn.value,
      'generalScheme',
      bill.generalSchemePublishedOn.sources,
    ),
    change(bill.stage.value.introducedOn, 'citizenshipBill', [
      { srcId: 'SRC-826', locator: 'ss4–9 (pp7–12)' },
      ...irelandCondition('DRAFT-COMMENCEMENT').sources,
      ...bill.stage.sources,
    ]),
    change(
      full.family.workingFamilyPayment.value.from,
      'childIncome2027',
      full.family.workingFamilyPayment.sources,
    ),
  ],
});
