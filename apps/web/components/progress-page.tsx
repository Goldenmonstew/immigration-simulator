'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { CountryPathway } from '@uk-immigration/engine';
import { withCount } from '../i18n';
import { useTranslation } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import { pathwayTitle } from '../lib/country-module';
import { today } from '../lib/dates';
import { ruleSetTitle } from '../lib/policy';
import {
  acknowledgeChanges,
  daysFrom,
  loadProgress,
  policyDates,
  progressChecks,
  progressModule,
  progressTimeline,
  saveNote,
  type CountryProgress,
  type PathwaySummary,
  type ProgressState,
  type SummaryChange,
} from '../lib/progress';
import {
  countryPath,
  siteCountries,
  type CountryId,
} from '../lib/site-countries';
import { CheckFee } from './result-view';
import site from '../app/site.module.css';
import resultStyles from '../app/uk/result/result.module.css';

const countryName = (id: CountryId) =>
  siteCountries.find((country) => country.id === id)!.nameKey;

// The status wording and outcome colours of the result page.
function StatusBadge({ pathway }: { pathway: CountryPathway }) {
  const { t } = useTranslation();
  const tone =
    pathway.status === 'LIKELY_ELIGIBLE' || pathway.status === 'MET'
      ? resultStyles.success
      : pathway.status === 'LIKELY_NOT_ELIGIBLE' || pathway.status === 'NOT_MET'
        ? resultStyles.failure
        : resultStyles.unknown;
  return (
    <span className={`${site.badge} ${tone}`}>{pathwayTitle(pathway, t)}</span>
  );
}

function ChangeList({ country }: { country: CountryProgress }) {
  const { t, locale } = useTranslation();
  const { policy } = progressModule(country.id);
  const ruleSet = (id: string) => {
    const set = [...policy.displayedRuleSets, ...policy.ruleSets].find(
      (item) => item.id === id,
    );
    return set ? ruleSetTitle(set, locale) : id;
  };
  // A saved status reads as the result page words it, with its saved date.
  const status = ({ status, earliestDate }: PathwaySummary) =>
    pathwayTitle({ status, earliestDate } as CountryPathway, t);
  const text = (change: SummaryChange) => {
    switch (change.kind) {
      case 'policy':
        return t('progress.change.policy')
          .replace('{ruleSet}', ruleSet(change.ruleSet))
          .replace('{from}', change.from)
          .replace('{to}', change.to);
      case 'status':
        return t('progress.change.status')
          .replace('{pathway}', change.to.name)
          .replace('{from}', status(change.from))
          .replace('{to}', status(change.to));
      case 'date':
        return t('progress.change.date')
          .replace('{pathway}', change.pathway.name)
          .replace('{label}', t(change.label))
          .replace('{from}', change.from ?? t('progress.noDate'))
          .replace('{to}', change.to ?? t('progress.noDate'));
      case 'added':
        return t('progress.change.added').replace('{pathway}', change.to.name);
      case 'removed':
        return t('progress.change.removed').replace(
          '{pathway}',
          change.from.name,
        );
    }
  };
  return (
    <ul>
      {country.changes.map((change, index) => (
        <li key={index}>{text(change)}</li>
      ))}
    </ul>
  );
}

function CountryCard({
  country,
  today,
  available,
  onNote,
  onAcknowledge,
}: {
  country: CountryProgress;
  today: string;
  available: boolean;
  onNote: (id: CountryId, note: string) => void;
  onAcknowledge: (id: CountryId) => void;
}) {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  const { id, draft, result } = country;
  const countryModule = progressModule(id);
  const name = t(countryName(id));
  const policy = policyDates(countryModule, result);
  const { items, undated } = progressTimeline(countryModule, result);
  const { budget, toConfirm, pending } = progressChecks(result);
  const heading = `progress-${id}`;
  const note = `progress-note-${id}`;
  return (
    <article className={site.progressCard} aria-labelledby={heading}>
      <h2 id={heading}>{name}</h2>
      {country.changes.length > 0 && (
        <div className={`${site.notice} ${site.warning}`}>
          <h3>{t('progress.changesTitle')}</h3>
          <ChangeList country={country} />
          <button
            type="button"
            className={site.secondary}
            onClick={() => onAcknowledge(id)}
          >
            {t('progress.acknowledge')}
          </button>
        </div>
      )}
      <p className={site.muted}>
        {t('progress.simulatedOn').replace('{date}', draft.simulationDate)}
      </p>
      {/* The policy check dates as the result page shows them. */}
      {policy.eachDate ? (
        policy.dates.map(({ ruleSet, asOf }) => (
          <p key={ruleSet.id} className={site.muted}>
            {t('policy.asOf')} <time dateTime={asOf}>{asOf}</time>
            {' · '}
            {ruleSetTitle(ruleSet, locale)}
          </p>
        ))
      ) : (
        <p className={site.muted}>
          {t('policy.asOf')}{' '}
          <time dateTime={result.policyAsOf}>{result.policyAsOf}</time>
        </p>
      )}
      <div className={`${site.actions} ${site.topActions}`}>
        <Link
          className={site.secondary}
          href={countryPath(id, 'result')}
          aria-label={t('progress.viewResultAria').replace('{country}', name)}
        >
          {t('form.results')}
        </Link>
        <Link
          className={site.secondary}
          href={countryPath(id, 'simulate')}
          aria-label={t('progress.editAria').replace('{country}', name)}
        >
          {t('result.edit')}
        </Link>
      </div>
      {result.shortCircuit && (
        <p className={site.notice}>{result.shortCircuit.message}</p>
      )}
      {(items.length > 0 || undated.length > 0) && (
        <>
          <h3>{t('progress.timeline')}</h3>
          {items.length > 0 && (
            <ol className={site.progressTimeline}>
              {items.map((item, index) => {
                const days = daysFrom(today, item.date);
                return (
                  <li key={index}>
                    <time dateTime={item.date}>{item.date}</time> ·{' '}
                    {item.labels.map((label) => t(label)).join(p.list)}
                    {p.colon}
                    <strong>{item.name}</strong>{' '}
                    <StatusBadge pathway={item.pathway} />{' '}
                    <span className={site.muted}>
                      {days === 0
                        ? t('progress.today')
                        : days < 0
                          ? withCount(t('progress.daysAgo'), 'days', -days)
                          : withCount(t('progress.daysLeft'), 'days', days)}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          {undated.length > 0 && (
            <p>
              {t('progress.noDate')}
              {p.colon}
              {undated.map((item) => item.name).join(p.list)}
            </p>
          )}
        </>
      )}
      {(budget.length > 0 || toConfirm > 0 || pending.length > 0) && (
        <>
          <h3>{t('progress.checksTitle')}</h3>
          {budget.length > 0 && (
            <ul>
              {budget.map(({ key, name, check }) => (
                <li key={key}>
                  {name}
                  {p.colon}
                  <strong>{check.title}</strong>
                  <p>{check.explanation}</p>
                  {check.fee && <CheckFee fee={check.fee} />}
                </li>
              ))}
            </ul>
          )}
          {toConfirm > 0 && (
            <p>{withCount(t('progress.toConfirm'), 'count', toConfirm)}</p>
          )}
          {pending.length > 0 && (
            <p>
              {t('pilot.pending')}
              {p.colon}
              <Link href={`${countryPath(id, 'policy')}#rules-heading`}>
                {pending.join(p.list)}
              </Link>
            </p>
          )}
        </>
      )}
      <label className={site.progressNoteLabel} htmlFor={note}>
        {t('progress.note')}
      </label>
      <p className={site.muted} id={`${note}-hint`}>
        {t('progress.noteHint')}
      </p>
      <textarea
        id={note}
        className={site.progressNote}
        aria-describedby={`${note}-hint`}
        rows={4}
        value={country.note}
        disabled={!available}
        onChange={(event) => onNote(id, event.target.value)}
      />
    </article>
  );
}

export function ProgressView({
  state,
  today,
  onNote = () => {},
  onAcknowledge = () => {},
}: {
  state?: ProgressState;
  today: string;
  onNote?: (id: CountryId, note: string) => void;
  onAcknowledge?: (id: CountryId) => void;
}) {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  return (
    <main id="main" className={site.main}>
      <div className={site.narrow}>
        <h1>{t('site.progress')}</h1>
        <p className={site.lead}>{t('progress.intro')}</p>
        {!state ? (
          <p role="status">{t('result.loading')}</p>
        ) : (
          <>
            {!state.available && (
              <p className={`${site.notice} ${site.warning}`} role="status">
                {t('form.storageUnavailable')}
              </p>
            )}
            {state.rejected.map((id) => (
              <p key={id} className={site.notice} role="status">
                {t(countryName(id))}
                {p.colon}
                {t('result.draftUnreadable')}
              </p>
            ))}
            {state.corrections.map(({ id, message }) => {
              const name = t(countryName(id));
              return (
                <p key={id} className={site.notice} role="status">
                  {name}
                  {p.colon}
                  {message}{' '}
                  <Link
                    href={countryPath(id, 'simulate')}
                    aria-label={t('progress.editAria').replace(
                      '{country}',
                      name,
                    )}
                  >
                    {t('result.edit')}
                  </Link>
                </p>
              );
            })}
            {state.countries.length ? (
              state.countries.map((country) => (
                <CountryCard
                  key={country.id}
                  country={country}
                  today={today}
                  available={state.available}
                  onNote={onNote}
                  onAcknowledge={onAcknowledge}
                />
              ))
            ) : (
              <section aria-labelledby="progress-empty">
                <h2 id="progress-empty">{t('progress.emptyTitle')}</h2>
                <p>{t('progress.empty')}</p>
                <ul className={site.countryNotes}>
                  {siteCountries.map(({ id, nameKey }) => {
                    const name = t(nameKey);
                    return (
                      <li key={id}>
                        {name}
                        {p.colon}
                        <Link
                          href={countryPath(id, 'simulate')}
                          aria-label={t('progress.startAria').replace(
                            '{country}',
                            name,
                          )}
                        >
                          {t('home.start')}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
      <section
        className={`${site.narrow} ${site.section}`}
        aria-labelledby="progress-privacy"
      >
        <h2 id="progress-privacy">{t('progress.privacyTitle')}</h2>
        <p>{t('progress.privacy')}</p>
      </section>
    </main>
  );
}

export function ProgressPage() {
  const { locale } = useTranslation();
  const [state, setState] = useState<ProgressState>();
  useEffect(() => {
    setState(loadProgress(locale));
  }, [locale]);
  // A refused write turns the page to the storage notice and disables notes.
  const update = (
    id: CountryId,
    change: Partial<CountryProgress>,
    saved: boolean,
  ) =>
    setState(
      (shown) =>
        shown && {
          ...shown,
          available: shown.available && saved,
          countries: shown.countries.map((country) =>
            country.id === id ? { ...country, ...change } : country,
          ),
        },
    );
  return (
    <ProgressView
      state={state}
      today={today()}
      onNote={(id, note) => update(id, { note }, saveNote(id, note))}
      onAcknowledge={(id) => {
        const country = state?.countries.find((item) => item.id === id);
        const saved = !!country && acknowledgeChanges(id, country.summary);
        // The changes stay listed when they could not be confirmed.
        update(id, saved ? { changes: [] } : {}, saved);
      }}
    />
  );
}
