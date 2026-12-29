import {
  addDays,
  evaluateCanadaFull,
  type CaFullRequest,
  type Locale,
  type RuleMeta,
} from '@uk-immigration/engine';
import { canadaFull2026_11 as ca } from '@uk-immigration/policy-data';
import { t, type TranslationKey } from '../i18n';
import { canadaGoals } from './canada-fields';
import { canadaRuleSets } from './canada-rule-sets';
import { withPolicySources, type PolicyParameterValue } from './policy';

function title(key: TranslationKey) {
  return { 'zh-CN': t(key), en: t(key, 'en') };
}

const v = ca.values;
const [set] = canadaRuleSets;

// Québec's yearly amounts on either side of January 1, 2027.
const [, selectionFees] = v.quebecSelectionFees.value;
const [, sponsorFees] = v.familyQcFees.value;
const [scaleBefore, scale] = v.quebecSelectionScales.value;
const [incomeBefore, income] = v.familyQuebecIncome.value;

// A PR date one residence window before the policy date.
const windowBefore =
  String(Number(ca.asOf.slice(0, 4)) - v.prWindowYears.value) +
  ca.asOf.slice(4);

// Each branch of the engine reports the conditions it assesses. Together
// these branches reach every condition, with its sources and pending details.
const branches: (Omit<CaFullRequest, 'simulationDate' | 'locale'> & {
  simulationDate?: string;
})[] = [
  {},
  { permanentResident: ca.asOf, trips: [], temporaryPeriods: [] },
  // Rolling windows (PD-089, PD-090) and a 29 February date (PD-091).
  {
    simulationDate: '2028-02-29',
    permanentResident: windowBefore,
    trips: [],
    temporaryPeriods: [],
  },
  // From the next federal fee adjustment neither the published schedule nor
  // the published Québec amounts apply (PD-258, PD-680).
  {
    simulationDate: v.federalFees.value.nextAdjustment,
    family: { quebec: true },
  },
  {
    residence: {
      caf: { route: 'pr-member' },
      language: { waiver: 'pending' },
      test: { waiver: 'pending' },
      oathWaiver: 'pending',
    },
  },
  ...(['high', 'lower', 'physician'] as const).map((category) => ({
    pnp: {
      mode: 'enhanced' as const,
      stream: 'ontario-workforce' as const,
      ontario: { category },
    },
  })),
  ...(['high', 'intermediate', 'regulated', 'talent'] as const).map(
    (stream) => ({ quebec: { stream } }),
  ),
  // Historical diploma evidence reaches PD-530 for the policy catalogue.
  {
    simulationDate: addDays(v.quebecSelection.value.diplomaLevelFrom, -1),
    quebec: {
      stream: 'high',
      accompanyingPartner: false,
      french: { evidence: 'accepted-education' },
    },
  },
  // An Express Entry application received on the day the invitation period
  // leaves open (PD-724).
  {
    express: {
      invitation: {
        date: addDays(ca.asOf, -v.eeProcedure.value.invitationDays - 1),
        program: 'CA-EE-FSW',
      },
      applicationDate: ca.asOf,
    },
  },
  { family: { quebec: true } },
  // A Québec undertaking still undecided the year after filing (PD-682), with
  // assets that suffice for a short term but not for a long one (PD-683).
  {
    simulationDate: income.from,
    family: {
      quebec: true,
      province: {
        submissionDate: incomeBefore.to,
        ownHouseholdSize: 1,
        sponsoredGroups: [{ adults: 1, children: 0 }],
        eligibleCanadianIncome: incomeBefore.own[0],
        eligibleCanadianAssets:
          incomeBefore.groups[1][0] * v.familyQcUndertaking.value.youngYears,
      },
    },
  },
];

function conditions() {
  const rules = new Map<string, RuleMeta>();
  for (const branch of branches) {
    const request = { simulationDate: ca.asOf, ...branch };
    const zh = evaluateCanadaFull(request).columns[0].pathways;
    const en = evaluateCanadaFull({ ...request, locale: 'en' }).columns[0]
      .pathways;
    zh.forEach((pathway, index) =>
      pathway.checks.forEach((check, row) => {
        const rule = rules.get(check.id) ?? {
          id: check.id,
          ruleSetId: ca.ruleSetId,
          title: check.title,
          titleEn: en[index].checks[row].title,
          sources: [],
          pendingDetails: [],
        };
        for (const source of check.sources)
          if (
            !rule.sources.some(
              (known) =>
                known.srcId === source.srcId &&
                known.locator === source.locator,
            )
          )
            rule.sources.push(source);
        // The time baseline's details belong to the condition that shows it.
        for (const pending of [
          ...(check.pendingDetails ?? []),
          ...(check.timeBaseline?.pendingDetails ?? []),
        ])
          if (!rule.pendingDetails.includes(pending))
            rule.pendingDetails.push(pending);
        rules.set(check.id, rule);
      }),
    );
  }
  return [...rules.values()].sort(
    (a, b) => Number(a.id.slice(4)) - Number(b.id.slice(4)),
  );
}

// Tables indexed by family size, years of work or household make-up are
// shown with labelled rows and columns.
function displayParameter(
  name: string,
  locale: Locale,
): PolicyParameterValue | undefined {
  const label = (key: TranslationKey) => t(key, locale);
  const bySize = (amounts: readonly number[]) =>
    amounts.map((amount, i) => ({
      [label('ca.policy.familySize')]: i + 1,
      [label('ca.policy.amount')]: amount,
    }));
  const byChildren = (amounts: readonly number[]) =>
    amounts.map((amount, i) => ({
      [label('ca.policy.minorChildren')]: i,
      [label('ca.policy.amount')]: amount,
    }));
  switch (name) {
    case 'familyIncomeTable':
      return bySize(v.familyIncomeTable.value);
    case 'eeFunds':
    case 'atlanticFunds':
      return { ...v[name].value, amounts: bySize(v[name].value.amounts) };
    case 'fswSelection': {
      const { work } = v.fswSelection.value;
      return {
        ...v.fswSelection.value,
        // The last entry applies to that many years or more.
        work: work.map((points, i) => ({
          [label('ca.policy.workYears')]:
            i === work.length - 1 ? `${i}+` : String(i),
          [label('ca.policy.points')]: points,
        })),
      };
    }
    case 'familyQuebecIncome': {
      // Table B: adults by row, children by column, with each further
      // child priced by the row.
      const children = (n: number) =>
        label('ca.policy.children').replace('{n}', String(n));
      return v.familyQuebecIncome.value.map(({ extraChild, ...table }) => ({
        ...table,
        own: bySize(table.own),
        groups: table.groups.map((amounts, adults) => ({
          [label('ca.field.adults')]: adults,
          ...Object.fromEntries(
            amounts.map((amount, n) => [children(n), amount]),
          ),
          [label('ca.policy.extraChild')]: extraChild[adults],
        })),
      }));
    }
    case 'quebecSelectionScales':
      return v.quebecSelectionScales.value.map((rates) => ({
        ...rates,
        single: byChildren(rates.single),
        couple: byChildren(rates.couple),
        singleWithAdults: byChildren(rates.singleWithAdults),
      }));
    case 'quebecSelectionFees':
    case 'familyQcFees':
      return v[name].value.map(({ from, first, other }) => ({
        [label('ca.policy.filingYear')]: from.slice(0, 4),
        [label('ca.policy.firstPerson')]: first,
        [label('ca.policy.otherPerson')]: other,
      }));
    case 'familyQcIntakeSchedule':
      return v.familyQcIntakeSchedule.value.map(
        ({ opens, lettersThrough }) => ({
          [label('ca.policy.intakeOpens')]: opens,
          [label('ca.policy.lettersThrough')]: lettersThrough,
        }),
      );
  }
}

// A changelog text with its {placeholders} filled in and amounts grouped.
const fill = (
  key: TranslationKey,
  locale: Locale,
  values: Record<string, number | string>,
) =>
  Object.entries(values).reduce(
    (text, [name, value]) =>
      text.replace(`{${name}}`, value.toLocaleString(locale)),
    t(key, locale),
  );

const quebecAmounts = {
  applicant: selectionFees.first,
  member: selectionFees.other,
  firstSponsored: sponsorFees.first,
  otherSponsored: sponsorFees.other,
  single: scale.single[0],
  singleBefore: scaleBefore.single[0],
  couple: scale.couple[0],
  coupleBefore: scaleBefore.couple[0],
  income: income.own[0],
  incomeBefore: incomeBefore.own[0],
};
const { year, reachedOn, nominations } = v.ontarioAllocation.value;
const ontario = {
  year: String(year),
  nextYear: String(year + 1),
  nominations,
};

export const canadaPolicy = withPolicySources({
  ruleSets: [set],
  displayedRuleSets: [set],
  uncheckedSites: [
    { site: title('ca.policy.movedPages'), checkedOn: '2026-12-22' },
  ],
  pathways: canadaGoals.map((id) => ({
    id,
    title: title(`ca.goal.${id}`),
  })),
  parameters: { [set.id]: ca },
  rules: { [set.id]: conditions() },
  displayParameter,
  changelog: [
    {
      date: selectionFees.from,
      title: t('ca.policy.quebecChange'),
      titleEn: t('ca.policy.quebecChange', 'en'),
      summary: fill('ca.policy.quebecSummary', 'zh-CN', quebecAmounts),
      summaryEn: fill('ca.policy.quebecSummary', 'en', quebecAmounts),
      sources: [
        ...v.quebecSelectionFees.sources,
        ...v.familyQcFees.sources,
        ...v.quebecSelectionScales.sources,
        ...v.familyQuebecIncome.sources,
      ],
    },
    {
      date: reachedOn,
      title: fill('ca.policy.ontarioChange', 'zh-CN', ontario),
      titleEn: fill('ca.policy.ontarioChange', 'en', ontario),
      summary: fill('ca.policy.ontarioSummary', 'zh-CN', ontario),
      summaryEn: fill('ca.policy.ontarioSummary', 'en', ontario),
      sources: [...v.ontarioAllocation.sources],
    },
    {
      date: v.citRightFeeFrom.value,
      title: t('ca.policy.rightFeeChange'),
      titleEn: t('ca.policy.rightFeeChange', 'en'),
      summary: t('ca.policy.rightFeeSummary').replace(
        '{fee}',
        String(v.citRightFee.value),
      ),
      summaryEn: t('ca.policy.rightFeeSummary', 'en').replace(
        '{fee}',
        String(v.citRightFee.value),
      ),
      sources: [...v.citRightFeeFrom.sources, ...v.citRightFee.sources],
    },
    {
      date: v.federalFees.value.from,
      title: t('ca.policy.feeChange'),
      titleEn: t('ca.policy.feeChange', 'en'),
      summary: t('ca.policy.feeSummary').replace(
        '{date}',
        v.federalFees.value.nextAdjustment,
      ),
      summaryEn: t('ca.policy.feeSummary', 'en').replace(
        '{date}',
        v.federalFees.value.nextAdjustment,
      ),
      sources: [...v.federalFees.sources],
    },
    {
      date: v.eeCategorySelection.value.currentListFrom,
      title: t('ca.policy.categoryChange'),
      titleEn: t('ca.policy.categoryChange', 'en'),
      summary: t('ca.policy.categorySummary'),
      summaryEn: t('ca.policy.categorySummary', 'en'),
      sources: [...v.eeCategorySelection.sources],
    },
  ],
});
