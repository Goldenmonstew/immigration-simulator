'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CountryResult, Locale } from '@uk-immigration/engine';
import { PrincipalAssessment, ResultView } from './result-view';
import { ResultScenarioHash } from './gap-summary';
import { ShareLink } from './share-link';
import { SavedScenarios } from './saved-scenarios';
import type { TranslationKey } from '../i18n';
import { useTranslation } from '../i18n/locale';
import { countryPath } from '../lib/site-countries';
import { punct } from '../i18n/punctuation';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import { readPageResult, type ResultPageState } from '../lib/page-result';
import {
  encodeDraft,
  rememberResultEdit,
  watchScenarioHash,
} from '../lib/share';
import { watchComparisonSnapshot, whatIfDraftHash } from '../lib/whatif';
import {
  draftStorage,
  matchesStoredDraft,
  resultDeviceDay,
} from '../lib/storage';
import styles from '../app/site.module.css';

export { readPageResult };

type DisplayedPage<D> = ResultPageState<D> & {
  mock?: boolean;
  localCompareHash?: string;
  sharedCompareHash?: string;
  // Why the page shows neither a result nor a correction: the link in the
  // address, or else the saved draft, could not be read.
  notice?: TranslationKey;
};
type DisplayedScenario<D> = { hash: string; source?: D | string };

// Keep the last Japan result in this tab through a hidden route remount.
let lastJapanResult:
  | {
      day?: string;
      scenario: DisplayedScenario<CountryDraft>;
      page: DisplayedPage<CountryDraft>;
    }
  | undefined;

function localComparison<D extends CountryDraft, K>(
  country: CountryModule<D, K>,
  page: ResultPageState<D>,
  displayedHash?: string,
) {
  return page.draft && !page.shared && page.result && !page.result.shortCircuit
    ? whatIfDraftHash(country, page.draft, displayedHash)
    : undefined;
}

export function ResultPage<D extends CountryDraft, K>({
  country,
  preview,
}: {
  country: CountryModule<D, K>;
  preview?: (id: string, locale: Locale) => CountryResult | undefined;
}) {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  const [page, setPage] = useState<DisplayedPage<D>>();
  const displayedScenario = useRef<DisplayedScenario<D>>(undefined);
  const displayedComparison = useRef<string>(undefined);
  const updateComparison = useCallback(
    (next: DisplayedPage<D>, source: D | string | null) => {
      displayedComparison.current = localComparison(
        country,
        next,
        displayedComparison.current,
      );
      // The imported draft also carries date-sensitive evidence for editing.
      const comparison =
        typeof source === 'string' &&
        (next.result || next.mistyped) &&
        country.comparisonAnswers
          ? next.draft
          : undefined;
      const sharedCompareHash = comparison
        ? `#s=${encodeDraft(
            { ...country, shareAnswers: country.comparisonAnswers },
            comparison,
          )}`
        : undefined;
      setPage({
        ...next,
        localCompareHash: displayedComparison.current,
        sharedCompareHash,
      });
    },
    [country],
  );
  useEffect(() => {
    const read = (linkHash?: string) => {
      const hash = linkHash ?? window.location.hash;
      const current = displayedScenario.current;
      // Repeated history events for the current URL do not refresh its result.
      if (linkHash !== undefined && current?.hash === hash) return;
      const refresh = country.id !== 'uk' && current && linkHash === undefined;
      const source = refresh
        ? current.source
        : new URLSearchParams(hash.slice(1)).get('s');
      if (source === undefined) return;
      const previewId = new URLSearchParams(window.location.search).get('mock');
      const example =
        source === null && previewId && preview?.(previewId, locale);
      if (example) {
        displayedScenario.current = undefined;
        displayedComparison.current = undefined;
        setPage({ result: example, mock: true });
      } else {
        const next = readPageResult(
          country,
          locale,
          source,
          refresh ? 'refresh' : 'result',
        );
        const notice: TranslationKey | undefined =
          next.result || next.correction
            ? undefined
            : typeof source === 'string'
              ? 'share.unreadable'
              : source === null && draftStorage(country).rejected
                ? 'result.draftUnreadable'
                : undefined;
        if (!refresh)
          displayedScenario.current = { hash, source: source ?? next.draft };
        if (refresh) {
          setPage((shown) => ({
            ...next,
            notice,
            kept: shown?.kept,
            localCompareHash: shown?.localCompareHash,
            sharedCompareHash: shown?.sharedCompareHash,
          }));
        } else {
          updateComparison({ ...next, notice }, source);
        }
      }
    };
    const previous = lastJapanResult;
    if (
      country.id === 'jp' &&
      document.visibilityState !== 'visible' &&
      previous?.scenario.hash === window.location.hash &&
      previous.day !== resultDeviceDay(country) &&
      (typeof previous.scenario.source === 'string' ||
        matchesStoredDraft(country, previous.page.draft as D | undefined))
    ) {
      displayedScenario.current = previous.scenario as DisplayedScenario<D>;
      displayedComparison.current = previous.page.localCompareHash;
      setPage(previous.page as DisplayedPage<D>);
    } else {
      read();
    }
    const stopWatching = watchScenarioHash(read);
    if (country.id === 'uk') return stopWatching;
    let timer: number;
    const scheduleMidnight = () => {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);
      timer = window.setTimeout(refresh, midnight.getTime() - now.getTime());
    };
    function refresh() {
      window.clearTimeout(timer);
      if (document.visibilityState !== 'visible') return;
      read();
      scheduleMidnight();
    }
    if (document.visibilityState === 'visible') scheduleMidnight();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      stopWatching();
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [country, locale, preview, updateComparison]);

  useEffect(() => {
    if (
      country.id === 'jp' &&
      document.visibilityState === 'visible' &&
      page &&
      displayedScenario.current
    )
      lastJapanResult = {
        day: resultDeviceDay(country),
        scenario: displayedScenario.current,
        page,
      };
  }, [country, page]);

  const localCompareHash = page?.localCompareHash;
  useEffect(
    () => watchComparisonSnapshot(country, localCompareHash),
    [country, localCompareHash],
  );

  const { draft, result, shared, backedUp, kept, mock, correction, notice } =
    page ?? {};
  // Not for answers still to be finished: theirs can be half filled in.
  const principalResult =
    draft && result && country.principal?.(draft, locale);
  const scenarioHash = draft
    ? `#${shared ? 's' : 'draft'}=${encodeDraft(country, draft)}`
    : '';
  const compareHash = localCompareHash ?? page?.sharedCompareHash ?? scenarioHash;
  const editHash =
    country.id !== 'uk' || shared ? page?.sharedCompareHash ?? scenarioHash : '';
  const compareHref = countryPath(country.id, 'whatif') + compareHash;
  const editHref = countryPath(country.id, 'simulate') + editHash;
  const startEdit =
    editHash && draft ? () => rememberResultEdit(editHash, draft) : undefined;

  return (
    <main id="main" className={styles.main}>
      {!page ? (
        <p role="status">{t('result.loading')}</p>
      ) : result ? (
        <>
          <p className={styles.printOnly}>
            {t('site.name')} · {t('whatif.date')}
            {p.colon}
            {draft?.simulationDate ?? t('result.undetermined')} ·{' '}
            {t('policy.asOf')}
            {p.colon}
            {result.policyAsOf}
          </p>
          {shared && (
            <p className={`${styles.notice} ${styles.noPrint}`} role="status">
              {t(kept ? 'share.viewing' : 'share.loaded')}
              {backedUp && ` ${t('share.backedUp')}`}
            </p>
          )}
          <ResultScenarioHash value={compareHash}>
            <ResultView
              country={country}
              result={result}
              mock={mock}
              draft={draft}
              share={draft && <ShareLink country={country} draft={draft} />}
              actions={
                <div
                  className={`${styles.actions} ${styles.topActions} ${styles.noPrint}`}
                >
                  {!result.shortCircuit && (
                    <Link className={styles.secondary} href={compareHref}>
                      {t('whatif.title')}
                    </Link>
                  )}
                  <Link
                    className={styles.secondary}
                    href={editHref}
                    onNavigate={startEdit}
                  >
                    {t('result.edit')}
                  </Link>
                </div>
              }
            />
          </ResultScenarioHash>
          {principalResult && (
            <PrincipalAssessment
              country={country}
              result={principalResult}
              simulationDate={draft?.simulationDate}
            />
          )}
          <div className={`${styles.actions} ${styles.noPrint}`}>
            <button
              className={styles.secondary}
              type="button"
              onClick={() => window.print()}
            >
              {t('result.print')}
            </button>
            {!result.shortCircuit && (
              <Link className={styles.secondary} href={compareHref}>
                {t('whatif.title')}
              </Link>
            )}
            <Link
              className={styles.button}
              href={editHref}
              onNavigate={startEdit}
            >
              {t('result.edit')}
            </Link>
          </div>
        </>
      ) : (
        <div className={styles.narrow}>
          {notice && (
            <p className={styles.notice} role="status">
              {t(notice)}
            </p>
          )}
          <h1>{t('result.title')}</h1>
          {notice !== 'share.unreadable' && (
            <p>{correction ?? t('result.empty')}</p>
          )}
          <Link
            className={styles.button}
            href={editHref}
            onNavigate={startEdit}
          >
            {t(correction ? 'result.edit' : 'home.start')}
          </Link>
        </div>
      )}
      {page && (
        <SavedScenarios
          country={country}
          draft={result ? draft : undefined}
          refreshKey={page}
          onLoad={(next) => {
            displayedScenario.current = next && { hash: '', source: next };
            // A scenario that cannot be loaded keeps the notice shown.
            const loaded = next
              ? readPageResult(country, locale, next)
              : { notice: page.notice };
            updateComparison(loaded, next ?? null);
          }}
        />
      )}
      {result && (
        <footer className={styles.printOnly}>{t('home.disclaimer')}</footer>
      )}
    </main>
  );
}
