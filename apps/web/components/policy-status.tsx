'use client';

import type { CountryResult, Locale } from '@uk-immigration/engine';
import { t as translate } from '../i18n';
import { useTranslation } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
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

export function PolicyStatus({
  country,
  asOf,
  result,
  ruleSetDates,
}: {
  country: { policy: CountryPolicy };
  asOf: string;
  result?: CountryResult;
  // Home pages of countries whose rule sets were checked on different
  // dates list each rule set's own date, as the about page does.
  ruleSetDates?: boolean;
}) {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  const { displayedRuleSets, parameters } = country.policy;
  const asOfDates = new Set(
    displayedRuleSets.map((ruleSet) => parameters[ruleSet.id].asOf),
  );
  const eachDate = ruleSetDates && asOfDates.size > 1;
  return (
    <section className={styles.policy} aria-label={t('policy.asOf')}>
      {eachDate ? (
        displayedRuleSets.map((ruleSet) => (
          <p key={ruleSet.id}>
            {ruleSetTitle(ruleSet, locale)}
            {p.openParen}
            {t('policy.asOf')}
            {p.colon}
            <time dateTime={parameters[ruleSet.id].asOf}>
              {parameters[ruleSet.id].asOf}
            </time>
            {p.closeParen}
          </p>
        ))
      ) : (
        <p>
          {t('policy.asOf')} <time dateTime={asOf}>{asOf}</time>
        </p>
      )}
      <div className={styles.badges}>
        {resultRuleSets(country.policy, result).map((ruleSet) => (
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
