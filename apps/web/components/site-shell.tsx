'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useTranslation } from '../i18n/locale';
import { countryPath, siteCountries } from '../lib/site-countries';
import { buildVersion, feedbackUrl } from '../lib/report';
import { listenForComparisonRenewals } from '../lib/whatif';
import styles from '../app/site.module.css';
import game from '../app/uk/game/game.module.css';
import { asset } from '../lib/asset';

/**
 * A link to a site page. Links to the hub are plain anchors: under a base
 * path (GitHub Pages) Next's Link drops the slash after it, which leaves the
 * hub outside the service worker's scope, so it would not open offline.
 */
function PageLink({ href, children }: { href: string; children: ReactNode }) {
  return href === '/' || href.startsWith('/#') ? (
    <a href={asset(href)}>{children}</a>
  ) : (
    <Link href={href}>{children}</Link>
  );
}

function focusMain() {
  const main = document.getElementById('main');
  if (!main) return;
  main.tabIndex = -1;
  main.focus({ preventScroll: true });
  main.scrollIntoView({ block: 'start' });
}

export function SiteShell({ children }: { children: ReactNode }) {
  const { t, locale, setLocale } = useTranslation();
  const pathname = usePathname();
  const cleanPath = (pathname ?? '/').replace(/\/+$/, '') || '/';
  const isGame = cleanPath === '/game' || cleanPath.endsWith('/game');
  // Result, comparison and edit URLs can carry a scenario fragment.
  const isScenarioPage = ['result', 'simulate', 'whatif'].some((page) =>
    siteCountries.some(({ id }) => cleanPath === countryPath(id, page)),
  );
  const firstSegment = cleanPath.split('/')[1] ?? '';
  const currentCountry = siteCountries.find(
    (country) => country.slug === firstSegment,
  );
  // Without a country, both go to the hub's list of countries' pages.
  const policyLink = currentCountry
    ? countryPath(currentCountry.id, 'policy')
    : '/#country-notes';
  const aboutLink = currentCountry
    ? countryPath(currentCountry.id, 'about')
    : '/#country-notes';
  const languages = [
    ['zh-CN', t('site.chinese'), t('site.chineseShort')],
    ['en', 'English', 'EN'],
  ] as const;
  useEffect(() => {
    listenForComparisonRenewals();
    let details: [HTMLDetailsElement, boolean][] | undefined;
    const beforePrint = () => {
      if (details) return;
      details = Array.from(document.querySelectorAll('details'), (element) => [
        element,
        element.open,
      ]);
      details.forEach(([element]) => {
        element.open = true;
      });
    };
    const afterPrint = () => {
      details?.forEach(([element, open]) => {
        element.open = open;
      });
      details = undefined;
    };
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    return () => {
      afterPrint();
      window.removeEventListener('beforeprint', beforePrint);
      window.removeEventListener('afterprint', afterPrint);
    };
  }, []);
  return (
    <div className={isGame ? game.theme : styles.shell}>
      <title>{t('site.name')}</title>
      {isScenarioPage ? (
        <button type="button" className={styles.skip} onClick={focusMain}>
          {t('site.skip')}
        </button>
      ) : (
        <a className={styles.skip} href="#main">
          {t('site.skip')}
        </a>
      )}
      <header className={isGame ? game.siteHeader : styles.header}>
        <div className={isGame ? game.siteHeaderInner : styles.headerInner}>
          <a
            href={asset(isGame ? countryPath(currentCountry?.id ?? 'uk') : '/')}
          >
            {isGame ? (
              t('game.returnSimulator')
            ) : (
              <>
                <span className={styles.fullLabel}>{t('site.name')}</span>
                <span className={styles.compactLabel}>
                  {t('site.shortName')}
                </span>
              </>
            )}
          </a>
          {!isGame && (
            <nav
              className={styles.navigation}
              aria-label={t('site.navigation')}
            >
              {cleanPath !== '/' && (
                <PageLink href="/">{t('site.allCountries')}</PageLink>
              )}
              <PageLink href={policyLink}>{t('site.policy')}</PageLink>
              <PageLink href={aboutLink}>{t('site.about')}</PageLink>
              <Link href="/progress">{t('site.progress')}</Link>
            </nav>
          )}
          <div
            className={isGame ? game.languages : styles.languages}
            role="group"
            aria-label={t('site.language')}
          >
            {languages.map(([language, full, short]) => (
              <button
                key={language}
                type="button"
                lang={language}
                aria-pressed={locale === language}
                onClick={() => setLocale(language)}
              >
                <span className={styles.fullLabel}>{full}</span>{' '}
                <span
                  className={styles.compactLabel}
                  aria-hidden={full.toLowerCase().includes(short.toLowerCase())}
                >
                  {short}
                </span>
              </button>
            ))}
          </div>
        </div>
      </header>
      {children}
      <footer className={`${styles.footer} ${isGame ? game.siteFooter : ''}`}>
        <p>{t('site.footer')}</p>
        <p className={styles.footerLinks}>
          <PageLink href={policyLink}>{t('site.policy')}</PageLink>
          <PageLink href={aboutLink}>{t('site.about')}</PageLink>
          <a href={feedbackUrl} target="_blank" rel="noreferrer">
            {t('site.feedback')}
          </a>
          <span>{t('site.version').replace('{version}', buildVersion)}</span>
        </p>
      </footer>
    </div>
  );
}
