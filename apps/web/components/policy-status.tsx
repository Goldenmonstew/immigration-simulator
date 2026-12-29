'use client';

import Link from 'next/link';
import type { CountryResult, Locale } from '@uk-immigration/engine';
import { t as translate } from '../i18n';
import { useTranslation } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import {
  policyCheckDates,
  ruleSetTitle,
  type CountryPolicy,
  type PolicyRuleSet,
} from '../lib/policy';
import { countryPath, type CountryId } from '../lib/site-countries';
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

// Follows a check date when some official sites could not be checked that day,
// and links to the sentence on the policy page that names them.
export function UncheckedSitesLink({
  country,
}: {
  country: { id: CountryId; policy: CountryPolicy };
}) {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  if (!country.policy.uncheckedSites) return null;
  return (
    <>
      {p.openParen}
      <Link href={`${countryPath(country.id, 'policy')}#unchecked-sites`}>
        {t('policy.exceptSites')}
      </Link>
      {p.closeParen}
    </>
  );
}

export function PolicyStatus({
  country,
  asOf,
  result,
}: {
  country: { id: CountryId; policy: CountryPolicy };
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
            <UncheckedSitesLink country={country} />
            {' · '}
            {ruleSetTitle(ruleSet, locale)}
          </p>
        ))
      ) : (
        <p>
          {t('policy.asOf')} <time dateTime={asOf}>{asOf}</time>
          <UncheckedSitesLink country={country} />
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
