import type {
  CountryResult,
  Locale,
  RuleMeta,
  RuleSet,
} from '@uk-immigration/engine';
import type {
  DisplayName,
  ParameterSet,
  PolicyChange,
  SourceRef,
} from '@uk-immigration/policy-data';
import { t } from '../i18n';
import { sourceUrls } from './sources';

export type PolicyRuleSet = RuleSet & {
  title?: DisplayName;
  effectiveFromStatus?: DisplayName;
};

// Country parameter tables can contain nested schedules and points tables.
export type PolicyParameterValue =
  | ParameterSet['values'][string]['value']
  | readonly PolicyParameterValue[]
  | { readonly [name: string]: PolicyParameterValue };

export interface CountryPolicy {
  ruleSets: PolicyRuleSet[];
  displayedRuleSets: PolicyRuleSet[];
  /** Result layouts and badges follow the rulesets assessed for the selected routes. */
  useResultRuleSets?: true;
  parameters: Record<
    string,
    {
      asOf: string;
      ruleSetId: string;
      values: Record<
        string,
        { value: PolicyParameterValue; sources: readonly SourceRef[] }
      >;
    }
  >;
  /**
   * Official sites the last source check (`asOf`) could not open, or a site's
   * pages it could not open named in both languages, each with the latest day
   * by which every cited page had been checked.
   */
  uncheckedSites?: readonly {
    site: string | DisplayName;
    checkedOn: string;
  }[];
  pathways?: { id: string; title: DisplayName }[];
  rules: Record<string, RuleMeta[]>;
  changelog: PolicyChange[];
  sourceUrls: Record<string, string>;
  // A parameter shown with labelled rows and columns instead of raw values,
  // as the rule set `ruleSetId` gives it.
  displayParameter?(
    name: string,
    locale: Locale,
    ruleSetId?: string,
  ): PolicyParameterValue | undefined;
}

export function withPolicySources(
  policy: Omit<CountryPolicy, 'sourceUrls'>,
): CountryPolicy {
  const refs = [
    ...policy.ruleSets.flatMap((set) => [
      ...set.sources,
      ...policy.rules[set.id].flatMap((rule) => rule.sources),
      ...Object.values(policy.parameters[set.id].values).flatMap(
        (parameter) => parameter.sources,
      ),
    ]),
    ...policy.changelog.flatMap((change) => change.sources),
  ];
  const used = new Set(refs.map((ref) => ref.srcId));
  return {
    ...policy,
    sourceUrls: Object.fromEntries(
      Object.entries(sourceUrls).filter(([id]) => used.has(id)),
    ),
  };
}

export function ruleSetTitle(set: PolicyRuleSet, locale: Locale) {
  return set.title?.[locale] ?? t(`policy.${set.kind}`, locale);
}

export function displayedColumns(
  country: { policy: CountryPolicy },
  result: CountryResult,
) {
  return result.columns.map((column) => ({
    ...column,
    ruleSet: country.policy.displayedRuleSets.find(
      (set) => set.id === column.id,
    ),
  }));
}

export function resultRuleSets(policy: CountryPolicy, result?: CountryResult) {
  if (!result || !policy.useResultRuleSets) return policy.displayedRuleSets;
  if (!result.columns.length) return policy.displayedRuleSets.slice(0, 1);
  return policy.displayedRuleSets.filter((set) =>
    result.columns.some((column) => column.id === set.id),
  );
}

// The policy check dates for the rule sets a page shows: one date when they
// were all checked on the same date (`asOf`), otherwise each rule set's own,
// as the about page gives them.
export function policyCheckDates(
  policy: CountryPolicy,
  result: CountryResult | undefined,
  asOf: string,
) {
  const { parameters } = policy;
  const ruleSets = resultRuleSets(policy, result);
  const eachDate =
    ruleSets.length > 1 &&
    new Set(ruleSets.map((ruleSet) => parameters[ruleSet.id].asOf)).size > 1;
  return {
    eachDate,
    dates: ruleSets.map((ruleSet) => ({
      ruleSet,
      asOf: eachDate ? parameters[ruleSet.id].asOf : asOf,
    })),
  };
}

// Existing UK questionnaire, about and game consumers.
export { allRuleSets, displayedRuleSets, policyAsOf } from './uk-policy';
