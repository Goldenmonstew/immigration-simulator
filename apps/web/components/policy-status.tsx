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
  const { parameters } = country.policy;
  const ruleSets = resultRuleSets(country.policy, result);
  // Rule sets shown here that were checked on different dates each show
  // their own date, as the about page does.
  const eachDate =
    ruleSets.length > 1 &&
    new Set(ruleSets.map((ruleSet) => parameters[ruleSet.id].asOf)).size > 1;
  return (
    <section className={styles.policy} aria-label={t('policy.asOf')}>
      {eachDate ? (
        ruleSets.map((ruleSet) => (
          <p key={ruleSet.id}>
            {t('policy.asOf')}{' '}
            <time dateTime={parameters[ruleSet.id].asOf}>
              {parameters[ruleSet.id].asOf}
            </time>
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
        {ruleSets.map((ruleSet) => (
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
