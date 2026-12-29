'use client';

import Link from 'next/link';
import { ruleSetStatusText, UncheckedSitesLink } from './policy-status';
import type { TranslationKey } from '../i18n';
import { useTranslation } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import { feedbackUrl } from '../lib/report';
import { ruleSetTitle, type CountryPolicy } from '../lib/policy';
import { countryPath, type CountryId } from '../lib/site-countries';
import site from '../app/site.module.css';
import styles from '../app/uk/policy/policy.module.css';

// The UK keeps its own wording, which names UK rules and gives each card its
// own scope; other countries use wording about the site's method and show
// their one scope text once, below the cards.
function aboutText(id: CountryId) {
  if (id === 'uk')
    return {
      columnsTitle: 'about.columnsTitle',
      LAW: 'about.currentLaw',
      ANNOUNCED: 'about.reforms',
      lawScope: 'about.currentLawScope',
      announcedScope: 'about.reformScope',
      scope: undefined,
      outOfScope: undefined,
      informationGaps: 'about.informationGaps',
      sources: 'about.sources',
      sharePrivacy: 'about.sharePrivacy',
    } as const;
  return {
    columnsTitle: 'about.country.columnsTitle',
    LAW: 'about.country.law',
    ANNOUNCED: 'about.country.announced',
    lawScope: undefined,
    announcedScope: undefined,
    scope: `${id}.scope` as TranslationKey,
    // As in the United States home page's scope.
    outOfScope: id === 'us' ? 'us.outOfScope' : undefined,
    informationGaps: 'about.country.informationGaps',
    sources: 'about.country.sources',
    sharePrivacy: 'about.country.sharePrivacy',
  } as const;
}

// Notes already shown on the result page that describe a country's second
// column; its card uses them instead of the generic wording.
const secondColumnNotes: Partial<Record<CountryId, TranslationKey[]>> = {
  jp: ['jp.result.reformNotice', 'jp.result.familyStayReformNotice'],
  ie: ['ie.result.draftBillNotice'],
  my: ['my.result.amendmentNotice'],
};

export function AboutPage({
  country,
}: {
  country: { id: CountryId; policy: CountryPolicy };
}) {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  const { displayedRuleSets, parameters } = country.policy;
  const text = aboutText(country.id);
  // One check date when the rule sets share it; otherwise each rule set
  // shows its own.
  const asOfDates = new Set(
    displayedRuleSets.map((ruleSet) => parameters[ruleSet.id].asOf),
  );
  const policyAsOf = asOfDates.size === 1 ? [...asOfDates][0] : undefined;
  const policyPath = countryPath(country.id, 'policy');
  return (
    <main id="main" className={site.main}>
      <div className={site.narrow}>
        <h1>
          {country.id === 'uk'
            ? t('about.title')
            : t('about.country.title').replace(
                '{country}',
                t(`${country.id}.name`),
              )}
        </h1>
        <p className={site.lead}>{t('about.intro')}</p>
        <p className={site.notice}>{t('about.limits')}</p>
      </div>
      {/* As wide as the result columns it explains; a single rule set gets
          one column, as on the policy page. */}
      <section className={site.section} aria-labelledby="about-columns">
        <h2 id="about-columns">
          {t(
            country.id !== 'uk' && displayedRuleSets.length === 1
              ? 'about.country.columnTitle'
              : text.columnsTitle,
          )}
        </h2>
        <div
          className={
            displayedRuleSets.length === 1
              ? `${styles.ruleSets} ${styles.singleRuleSet}`
              : styles.ruleSets
          }
        >
          {displayedRuleSets.map((ruleSet, index) => (
            <article
              key={ruleSet.id}
              className={`${styles.card} ${ruleSet.kind === 'ANNOUNCED' ? styles.announcedCard : ''}`}
            >
              <h3>{ruleSetTitle(ruleSet, locale)}</h3>
              {ruleSetStatusText(ruleSet, locale) !==
                ruleSetTitle(ruleSet, locale) && (
                <p
                  className={`${site.badge} ${ruleSet.kind === 'ANNOUNCED' ? site.announced : ''}`}
                >
                  {ruleSetStatusText(ruleSet, locale)}
                </p>
              )}
              {(
                (index === 1 && secondColumnNotes[country.id]) || [
                  text[ruleSet.kind],
                ]
              ).map((key) => (
                <p key={key}>{t(key)}</p>
              ))}
              {text.lawScope && (
                <p>
                  {t(
                    ruleSet.kind === 'LAW'
                      ? text.lawScope
                      : text.announcedScope,
                  )}
                </p>
              )}
            </article>
          ))}
        </div>
        {text.scope && (
          <p className={`${site.narrow} ${site.afterCards}`}>{t(text.scope)}</p>
        )}
        {text.outOfScope && <p className={site.narrow}>{t(text.outOfScope)}</p>}
        {country.policy.useResultRuleSets && (
          <p className={site.narrow}>{t('about.country.resultRuleSets')}</p>
        )}
        <p className={`${site.notice} ${site.narrow}`}>
          {t(text.informationGaps)}
        </p>
      </section>
      <div className={site.narrow}>
        <section className={site.section} aria-labelledby="about-sources">
          <h2 id="about-sources">{t('about.sourcesTitle')}</h2>
          <p>{t(text.sources)}</p>
          {policyAsOf && (
            <p>
              {t('policy.asOf')}
              {p.colon}
              <time dateTime={policyAsOf}>{policyAsOf}</time>
              <UncheckedSitesLink country={country} />
            </p>
          )}
          <ul>
            {displayedRuleSets.map((ruleSet) => (
              <li key={ruleSet.id}>
                {!policyAsOf && (
                  <>
                    {t('policy.asOf')}{' '}
                    <time dateTime={parameters[ruleSet.id].asOf}>
                      {parameters[ruleSet.id].asOf}
                    </time>
                    <UncheckedSitesLink country={country} />
                    {' · '}
                  </>
                )}
                {ruleSetTitle(ruleSet, locale)}
                {p.colon}
                <code>{ruleSet.id}</code>
              </li>
            ))}
          </ul>
          <p>
            <Link href={policyPath}>{t('about.policyLink')}</Link>
          </p>
        </section>
        <section className={site.section} aria-labelledby="about-pending">
          <h2 id="about-pending">{t('about.pendingTitle')}</h2>
          <p>{t('about.pending')}</p>
          <p>
            <Link href={`${policyPath}#rules-heading`}>
              {t('about.pendingLink')}
            </Link>
          </p>
        </section>
        <section className={site.section} aria-labelledby="about-privacy">
          <h2 id="about-privacy">{t('about.privacyTitle')}</h2>
          <p>{t('about.localPrivacy')}</p>
          <p>{t(text.sharePrivacy)}</p>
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
