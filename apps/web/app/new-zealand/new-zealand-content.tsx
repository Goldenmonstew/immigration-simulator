'use client';

import Link from 'next/link';
import { PolicyStatus } from '../../components/policy-status';
import { SavedScenarios } from '../../components/saved-scenarios';
import { useTranslation } from '../../i18n/locale';
import { gameArt, gameAsset } from '../../lib/game-country';
import { newZealandModule } from '../../lib/new-zealand-module';
import { countryPath } from '../../lib/site-countries';
import styles from '../site.module.css';

export default function NewZealandContent() {
  const { t } = useTranslation();
  const { policy } = newZealandModule;
  return (
    <main id="main" className={styles.main}>
      <PolicyStatus
        country={newZealandModule}
        asOf={policy.parameters[policy.displayedRuleSets[0].id].asOf}
      />
      <div className={styles.homeHero}>
        <div className={styles.narrow}>
          <h1>{t('nz.title')}</h1>
          <p className={styles.lead}>{t('nz.intro')}</p>
          <details className={styles.scope}>
            <summary>{t('home.scopeTitle')}</summary>
            <p>{t('nz.scope')}</p>
          </details>
          <div className={`${styles.actions} ${styles.homeActions}`}>
            <Link
              className={styles.button}
              href={countryPath('nz', 'simulate')}
            >
              {t('home.start')}
            </Link>
            <Link href={countryPath('nz', 'policy')}>{t('site.policy')}</Link>
          </div>
        </div>
        <Link className={styles.gameEntry} href={countryPath('nz', 'game')}>
          <span
            className={styles.gameBanner}
            style={{
              backgroundImage: `url("${gameAsset('nz', gameArt.nz.banner)}")`,
            }}
            aria-hidden="true"
          />
          <span className={styles.gameEntryTitle}>{t('nz.game.entry')}</span>
          <span className={styles.gameEntryDesc}>{t('nz.game.entryDesc')}</span>
        </Link>
      </div>
      <div className={styles.narrow}>
        <SavedScenarios country={newZealandModule} />
        <section className={styles.section}>
          <h2>{t('home.before')}</h2>
          <p>{t('nz.prepare')}</p>
          <p className={styles.notice}>{t('nz.privacy')}</p>
        </section>
        <section className={styles.section}>
          <h2>{t('home.disclaimerTitle')}</h2>
          <p>
            {t('home.disclaimer')}{' '}
            <Link href={countryPath('nz', 'about')}>{t('about.link')}</Link>
          </p>
        </section>
      </div>
    </main>
  );
}
