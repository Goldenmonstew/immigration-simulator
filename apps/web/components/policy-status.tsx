'use client';

import type { Locale, RuleSet } from '@uk-immigration/engine';
import { t as translate } from '../i18n';
import { useTranslation } from '../i18n/locale';
import type { CountryPolicy } from '../lib/policy';
import styles from '../app/site.module.css';

export function ruleSetStatusText(ruleSet: RuleSet, locale: Locale) {
  return ruleSet.status === 'IN_FORCE_FUTURE_VERSION'
    ? translate('policy.IN_FORCE_FUTURE_VERSION.effectiveFrom', locale).replace(
        '{date}',
        ruleSet.effectiveFrom,
      )
    : translate(`policy.${ruleSet.status}`, locale);
}

export function RuleSetStatus({ ruleSet }: { ruleSet: RuleSet }) {
  const { locale } = useTranslation();
  return ruleSetStatusText(ruleSet, locale);
}

export function PolicyStatus({
  country,
  asOf,
}: {
  country: { policy: CountryPolicy };
  asOf: string;
}) {
  const { t } = useTranslation();
  return (
    <section className={styles.policy} aria-label={t('policy.asOf')}>
      <p>
        {t('policy.asOf')} <time dateTime={asOf}>{asOf}</time>
      </p>
      <div className={styles.badges}>
        {country.policy.displayedRuleSets.map((ruleSet) => (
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
