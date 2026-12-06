'use client';

import type { CountryResult, Locale } from '@uk-immigration/engine';
import { t as translate } from '../i18n';
import { useTranslation } from '../i18n/locale';
import {
  resultRuleSets,
  ruleSetTitle,
  type CountryPolicy,
  type PolicyRuleSet,
} from '../lib/policy';
import styles from '../app/site.module.css';

export function ruleSetStatusText(ruleSet: PolicyRuleSet, locale: Locale) {
  return ruleSet.status === 'IN_FORCE_FUTURE_VERSION'
    ? (
        ruleSet.effectiveFromStatus?.[locale] ??
        translate('policy.IN_FORCE_FUTURE_VERSION.effectiveFrom', locale)
      ).replace('{date}', ruleSet.effectiveFrom)
    : translate(`policy.${ruleSet.status}`, locale);
}

export function RuleSetStatus({ ruleSet }: { ruleSet: PolicyRuleSet }) {
  const { locale } = useTranslation();
  return ruleSetStatusText(ruleSet, locale);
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

export function PolicyStatus({
  country,
  asOf,
  result,
}: {
  country: { policy: CountryPolicy };
  asOf: string;
  result?: CountryResult;
}) {
  const { t, locale } = useTranslation();
  const { eachDate, dates } = policyCheckDates(country.policy, result, asOf);
  return (
    <section className={styles.policy} aria-label={t('policy.asOf')}>
      {eachDate ? (
        dates.map(({ ruleSet, asOf: date }) => (
          <p key={ruleSet.id}>
            {t('policy.asOf')} <time dateTime={date}>{date}</time>
            {' · '}
            {ruleSetTitle(ruleSet, locale)}
          </p>
        ))
      ) : (
        <p>
          {t('policy.asOf')} <time dateTime={asOf}>{asOf}</time>
        </p>
      )}
      <div className={styles.badges}>
        {dates.map(({ ruleSet }) => (
          <span
            key={ruleSet.id}
            className={`${styles.badge} ${ruleSet.kind === 'ANNOUNCED' ? styles.announced : ''}`}
          >
            <RuleSetStatus ruleSet={ruleSet} />
          </span>
        ))}
      </div>
    </section>
  );
}
