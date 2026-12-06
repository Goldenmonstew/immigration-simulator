'use client';

import Link from 'next/link';
import { PolicyStatus } from '../../components/policy-status';
import { SavedScenarios } from '../../components/saved-scenarios';
import { useTranslation } from '../../i18n/locale';
import { gameArt, gameAsset } from '../../lib/game-country';
import { irelandModule } from '../../lib/ireland-module';
import { countryPath } from '../../lib/site-countries';
import styles from '../site.module.css';

export default function IrelandContent() {
  const { t } = useTranslation();
  const { policy } = irelandModule;
  return (
    <main id="main" className={styles.main}>
      <PolicyStatus
        country={irelandModule}
        asOf={policy.parameters[policy.displayedRuleSets[0].id].asOf}
        ruleSetDates
      />
      <div className={styles.homeHero}>
        <div className={styles.narrow}>
          <h1>{t('ie.title')}</h1>
          <p className={styles.lead}>{t('ie.intro')}</p>
          <details className={styles.scope}>
            <summary>{t('home.scopeTitle')}</summary>
            <p>{t('ie.scope')}</p>
          </details>
          <div className={`${styles.actions} ${styles.homeActions}`}>
            <Link
              className={styles.button}
              href={countryPath('ie', 'simulate')}
            >
              {t('home.start')}
            </Link>
            <Link href={countryPath('ie', 'policy')}>{t('site.policy')}</Link>
          </div>
        </div>
        <Link className={styles.gameEntry} href={countryPath('ie', 'game')}>
          <span
            className={styles.gameBanner}
            style={{
              backgroundImage: `url("${gameAsset('ie', gameArt.ie.banner)}")`,
            }}
            aria-hidden="true"
          />
          <span className={styles.gameEntryTitle}>{t('ie.game.entry')}</span>
          <span className={styles.gameEntryDesc}>{t('ie.game.entryDesc')}</span>
        </Link>
      </div>
      <div className={styles.narrow}>
        <SavedScenarios country={irelandModule} />
        <section className={styles.section}>
          <h2>{t('home.before')}</h2>
          <p>{t('ie.prepare')}</p>
          <p className={styles.notice}>{t('ie.privacy')}</p>
        </section>
        <section className={styles.section}>
          <h2>{t('home.disclaimerTitle')}</h2>
          <p>
            {t('home.disclaimer')}{' '}
            <Link href={countryPath('ie', 'about')}>{t('about.link')}</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
