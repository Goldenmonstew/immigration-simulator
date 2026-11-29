'use client';

import Link from 'next/link';
import { ruleSetStatusText } from '../../../components/policy-status';
import { useTranslation } from '../../../i18n/locale';
import { countryPath } from '../../../lib/site-countries';
import { punct } from '../../../i18n/punctuation';
import { feedbackUrl } from '../../../lib/report';
import { policyAsOf, displayedRuleSets } from '../../../lib/policy';
import site from '../../site.module.css';
import styles from '../policy/policy.module.css';

export default function AboutContent() {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  return (
    <main id="main" className={site.main}>
      <div className={site.narrow}>
        <h1>{t('about.title')}</h1>
        <p className={site.lead}>{t('about.intro')}</p>
        <p className={site.notice}>{t('about.limits')}</p>
      </div>
      {/* As wide as the two result columns it explains. */}
      <section className={site.section} aria-labelledby="about-columns">
        <h2 id="about-columns">{t('about.columnsTitle')}</h2>
        <div className={styles.ruleSets}>
          {displayedRuleSets.map((ruleSet) => (
            <article
              key={ruleSet.id}
              className={`${styles.card} ${ruleSet.kind === 'ANNOUNCED' ? styles.announcedCard : ''}`}
            >
              <h3>{t(`policy.${ruleSet.kind}`)}</h3>
              {ruleSetStatusText(ruleSet, locale) !==
                t(`policy.${ruleSet.kind}`) && (
                <p
                  className={`${site.badge} ${ruleSet.kind === 'ANNOUNCED' ? site.announced : ''}`}
                >
                  {ruleSetStatusText(ruleSet, locale)}
                </p>
              )}
              <p>
                {t(
                  ruleSet.kind === 'LAW' ? 'about.currentLaw' : 'about.reforms',
                )}
              </p>
              <p>
                {t(
                  ruleSet.kind === 'LAW'
                    ? 'about.currentLawScope'
                    : 'about.reformScope',
                )}
              </p>
            </article>
          ))}
        </div>
        <p className={`${site.notice} ${site.narrow}`}>
          {t('about.informationGaps')}
        </p>
      </section>
      <div className={site.narrow}>
        <section className={site.section} aria-labelledby="about-sources">
          <h2 id="about-sources">{t('about.sourcesTitle')}</h2>
          <p>{t('about.sources')}</p>
          <p>
            {t('policy.asOf')}
            {p.colon}
            <time dateTime={policyAsOf}>{policyAsOf}</time>
          </p>
          <ul>
            {displayedRuleSets.map((ruleSet) => (
              <li key={ruleSet.id}>
                {t(`policy.${ruleSet.kind}`)}
                {p.colon}
                <code>{ruleSet.id}</code>
              </li>
            ))}
          </ul>
          <p>
            <Link href={countryPath('uk', 'policy')}>
              {t('about.policyLink')}
            </Link>
          </p>
        </section>
        <section className={site.section} aria-labelledby="about-pending">
          <h2 id="about-pending">{t('about.pendingTitle')}</h2>
          <p>{t('about.pending')}</p>
          <p>
            <Link href={`${countryPath('uk', 'policy')}#rules-heading`}>
              {t('about.pendingLink')}
            </Link>
          </p>
        </section>
        <section className={site.section} aria-labelledby="about-privacy">
          <h2 id="about-privacy">{t('about.privacyTitle')}</h2>
          <p>{t('about.localPrivacy')}</p>
          <p>{t('about.sharePrivacy')}</p>
          <p>{t('about.analyticsPrivacy')}</p>
        </section>
        <section className={site.section} aria-labelledby="about-feedback">
          <h2 id="about-feedback">{t('about.feedbackTitle')}</h2>
          <p>{t('about.feedbackIntro')}</p>
          <p>
            <a href={feedbackUrl} target="_blank" rel="noreferrer">
              {t('about.feedbackLink')}
            </a>
          </p>
          <p className={site.notice}>{t('about.feedbackPrivacy')}</p>
        </section>
      </div>
    </main>
  );
}
