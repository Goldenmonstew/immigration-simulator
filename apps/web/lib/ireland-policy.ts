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
  irelandFull2026_11,
  irelandGeneralScheme2026,
  irelandLtrTimelineSources,
  type SourceRef,
} from '@uk-immigration/policy-data';
import { t, type TranslationKey } from '../i18n';
import {
  withPolicySources,
  type CountryPolicy,
  type PolicyParameterValue,
  type PolicyRuleSet,
} from './policy';

const ruleSetId: RuleSetId = 'ie.current-law-2026-11';
const draftRuleSetId: RuleSetId = 'ie.general-scheme-2026-09';
const time = ireland2026_11.values;
const full = irelandFull2026_11;
const scheme = irelandGeneralScheme2026.values;

function title(key: TranslationKey) {
  return { 'zh-CN': t(key), en: t(key, 'en') };
}

const set: PolicyRuleSet = {
  id: ruleSetId,
  title: title('ie.policy.title'),
  kind: 'LAW',
  status: 'CURRENT_LAW',
  sources: [
    { srcId: 'SRC-091', locator: 'ss14–18, 15A–16A' },
    { srcId: 'SRC-383', locator: 'Immigration Act 2004 ss4–5, 9, 19' },
    { srcId: 'SRC-390', locator: 'S.I. 548/2015' },
    { srcId: 'SRC-392', locator: 'S.I. 728/2020' },
  ],
};

// A draft at pre-legislative scrutiny: announced, not law, no commencement
// date (SRC-098 Head 2(2); PD-490).
const draftSet: PolicyRuleSet = {
  id: draftRuleSetId,
  title: title('ie.policy.draftTitle'),
  kind: 'ANNOUNCED',
  status: 'ANNOUNCED_NOT_IN_FORCE',
  sources: [
    {
      srcId: 'SRC-098',
      locator: 'General Scheme Heads 2, 5–9 and Schedule 1 (p4–p22)',
    },
  ],
};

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
const timeRules: [string, TranslationKey, readonly SourceRef[], string[]][] = [
  [
    'NAT-CONTINUOUS',
    'ie.policy.rule.natContinuous',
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
    'ie.policy.rule.natAbsences',
    [...time.absenceDays.sources, ...time.exceptionalDays.sources],
    ['PD-111', 'PD-115'],
  ],
  [
    'NAT-PRIOR',
    'ie.policy.rule.natPrior',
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
    'ie.policy.rule.spouseMarriage',
    time.marriageYears.sources,
    ['PD-115'],
  ],
  [
    'STAMP4-WORK-TIME',
    'ie.policy.rule.stamp4WorkTime',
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
    'ie.policy.rule.familyLegacyTime',
    time.spouse1gYears.sources,
    ['PD-118', 'PD-329'],
  ],
  [
    'WCATT-TIME',
    'ie.policy.rule.wcattTime',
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

/** Short titles for the time checks, whose engine title is a full sentence. */
export const irelandTimeRuleTitles: Record<string, TranslationKey> =
  Object.fromEntries(timeRules.map(([id, key]) => [`IE-${id}`, key]));

// The draft bill's time checks: its periods, s15C unchanged (PD-491) and
// the s16A exclusions it adds (Head 9, PD-496).
const draftTimeRules: typeof timeRules = [
  [
    'NAT-CONTINUOUS',
    'ie.policy.rule.natContinuous',
    [
      ...scheme.continuousYears.sources,
      { srcId: 'SRC-091', locator: 's16A(1) (p26)' },
      {
        srcId: 'SRC-098',
        locator: 'General Scheme Head 9 subhead 1(b): new s16A(1)(e)–(k) (p18–p19)',
      },
    ],
    ['PD-114', 'PD-321', 'PD-490', 'PD-496'],
  ],
  [
    'NAT-ABSENCES',
    'ie.policy.rule.draftAbsences',
    [
      ...scheme.continuousYears.sources,
      ...time.absenceDays.sources,
      ...time.exceptionalDays.sources,
    ],
    ['PD-491'],
  ],
  [
    'NAT-PRIOR',
    'ie.policy.rule.natPrior',
    [...scheme.priorWindowYears.sources, ...scheme.priorResidenceDays.sources],
    ['PD-112', 'PD-113', 'PD-114', 'PD-492'],
  ],
  [
    'SPOUSE-MARRIAGE',
    'ie.policy.rule.spouseMarriage',
    scheme.marriageYears.sources,
    [],
  ],
];
/** Draft bill column titles that differ from the current law's. */
export const irelandDraftTimeRuleTitles: Record<string, TranslationKey> = {
  'IE-NAT-ABSENCES': 'ie.policy.rule.draftAbsences',
};
const draftPending: Record<string, string[]> = {
  'DRAFT-INCOME': ['PD-493'],
  'DRAFT-WELFARE': ['PD-493'],
  'DRAFT-DEBTS': ['PD-493'],
  'DRAFT-OFFENCES': ['PD-495'],
  'DRAFT-LANGUAGE': ['PD-494'],
  'DRAFT-CIVICS': ['PD-494'],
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
  (set: RuleSetId) =>
  ([id, key, sources, pendingDetails]: (typeof timeRules)[number]) => ({
    id: `IE-${id}`,
    ruleSetId: set,
    title: t(key),
    titleEn: t(key, 'en'),
    sources: [...sources],
    pendingDetails,
  });

export const irelandDraftRules: RuleMeta[] = [
  ...draftTimeRules.map(timeRule(draftRuleSetId)),
  ...IRELAND_CONDITION_IDS.filter(isDraftCondition).map((id) =>
    conditionRule(id, draftRuleSetId),
  ),
];

export const irelandRules: RuleMeta[] = [
  ...timeRules.map(timeRule(ruleSetId)),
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
  return undefined;
}

function change(
  date: string,
  key:
    | 'family2026'
    | 'family2025'
    | 'registrationFee'
    | 'minor'
    | 'generalScheme',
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
      asOf: irelandGeneralScheme2026.asOf,
      ruleSetId: draftRuleSetId,
      values: scheme,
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
    change(scheme.publishedOn.value, 'generalScheme', [
      ...scheme.publishedOn.sources,
      ...time.draftBill.sources,
    ]),
  ],
});
