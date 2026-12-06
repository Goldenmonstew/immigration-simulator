'use client';

import Link from 'next/link';
import { PolicyStatus } from '../../components/policy-status';
import { SavedScenarios } from '../../components/saved-scenarios';
import { useTranslation } from '../../i18n/locale';
import { gameArt, gameAsset } from '../../lib/game-country';
import { japanModule } from '../../lib/japan-module';
import { countryPath } from '../../lib/site-countries';
import styles from '../site.module.css';

export default function JapanContent() {
  const { t } = useTranslation();
  const { policy } = japanModule;
  return (
    <main id="main" className={styles.main}>
      <PolicyStatus
        country={japanModule}
        asOf={policy.parameters[policy.displayedRuleSets[0].id].asOf}
        ruleSetDates
      />
      <div className={styles.homeHero}>
        <div className={styles.narrow}>
          <h1>{t('jp.title')}</h1>
          <p className={styles.lead}>{t('jp.intro')}</p>
          <details className={styles.scope}>
            <summary>{t('home.scopeTitle')}</summary>
            <p>{t('jp.scope')}</p>
          </details>
          <div className={`${styles.actions} ${styles.homeActions}`}>
            <Link
              className={styles.button}
              href={countryPath('jp', 'simulate')}
            >
              {t('home.start')}
            </Link>
            <Link href={countryPath('jp', 'policy')}>{t('site.policy')}</Link>
          </div>
        </div>
        <Link className={styles.gameEntry} href={countryPath('jp', 'game')}>
          <span
            className={styles.gameBanner}
            style={{
              backgroundImage: `url("${gameAsset('jp', gameArt.jp.banner)}")`,
            }}
            aria-hidden="true"
          />
          <span className={styles.gameEntryTitle}>{t('jp.game.entry')}</span>
          <span className={styles.gameEntryDesc}>{t('jp.game.entryDesc')}</span>
        </Link>
      </div>
      <div className={styles.narrow}>
        <SavedScenarios country={japanModule} />
        <section className={styles.section}>
          <h2>{t('home.before')}</h2>
          <p>{t('jp.prepare')}</p>
          <p className={styles.notice}>{t('jp.privacy')}</p>
        </section>
        <section className={styles.section}>
          <h2>{t('home.disclaimerTitle')}</h2>
          <p>
            {t('home.disclaimer')}{' '}
            <Link href={countryPath('jp', 'about')}>{t('about.link')}</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
