'use client';

import Link from 'next/link';
import { Fragment, useEffect, useRef, useState } from 'react';
import type {
  CountryPathway,
  CountryResult,
  RenewedCard,
} from '@uk-immigration/engine';
import type { TranslationKey } from '../i18n';
import { useTranslation } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import {
  type CountryDraft,
  type CountryModule,
  type EarliestLabel,
  checkLabelStatus,
  isDecisionOutcome,
  pathwayDate,
  pathwayTitle,
} from '../lib/country-module';
import {
  answerable,
  askedAgain,
  withDatedAnswers,
  type DatedAnswer,
} from '../lib/dated-questions';
import { today, validDate, wrongYear } from '../lib/dates';
import type { Question } from '../lib/machine';
import { readPageResult } from '../lib/page-result';
import { displayedColumns, resultRuleSets } from '../lib/policy';
import { countryPath } from '../lib/site-countries';
import { watchScenarioHash } from '../lib/share';
import { draftStorage } from '../lib/storage';
import {
  diffPathways,
  parseWhatIfFocus,
  readWhatIfDraft,
  watchComparisonSnapshot,
  takeWhatIfTarget,
  type WhatIfTarget,
} from '../lib/whatif';
import { DatedQuestions } from './dated-questions';
import { PolicyStatus, ruleSetStatusText } from './policy-status';
import { jumpToAssessment } from './result-view';
import { ShareLink } from './share-link';
import site from '../app/site.module.css';
import resultStyles from '../app/uk/result/result.module.css';
import styles from '../app/uk/whatif/whatif.module.css';

// Retain both sides when a control adds or removes an entire column or path.
function pairById<T extends { id: string }>(before: T[], after: T[]) {
  const ids = new Set([...before, ...after].map((item) => item.id));
  return Array.from(ids, (id) => ({
    id,
    before: before.find((item) => item.id === id),
    after: after.find((item) => item.id === id),
  }));
}

const timeOnly = (date: ReturnType<typeof pathwayDate>) =>
  date?.label === 'country.timeDate';

// The date of each side under its own name, as [name, before, after]. The day
// the time requirements alone are met is no application date, so it has a row
// of its own, and with none on either side that is the only one.
function dateRows(
  before: CountryPathway | undefined,
  after: CountryPathway | undefined,
  earliestLabel: EarliestLabel | undefined,
  t: (key: TranslationKey) => string,
) {
  const dates = [before, after].map((side) => pathwayDate(side, earliestLabel));
  const other = [dates[1], dates[0]].find(
    (date) => date && !timeOnly(date) && (date.date || !dates.some(timeOnly)),
  );
  return [
    ...(other
      ? [
          [
            t(other.label),
            ...dates.map((date) =>
              date
                ? (!timeOnly(date) && date.date) || t('result.undetermined')
                : '—',
            ),
          ],
        ]
      : []),
    ...(dates.some(timeOnly)
      ? [
          [
            t('country.timeDate'),
            ...dates.map((date) => (timeOnly(date) && date?.date) || '—'),
          ],
        ]
      : []),
  ];
}

function Comparison({
  before,
  after,
  earliestLabel,
  compared,
  listRemoved,
}: {
  before?: CountryPathway;
  after?: CountryPathway;
  earliestLabel?: EarliestLabel;
  compared?: (check: CountryPathway['checks'][number]) => boolean;
  listRemoved?: boolean;
}) {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  const diff = diffPathways(before, after, compared, listRemoved);
  const groups = (
    ['becameMet', 'becameUnmet', 'stillUnmet', 'becameInapplicable'] as const
  ).filter(
    (group) =>
      group !== 'becameInapplicable' || diff.becameInapplicable.length > 0,
  );
  const years = (assessment?: CountryPathway) =>
    assessment?.pathwayYears === undefined
      ? t('result.undetermined')
      : `${assessment.pathwayYears} ${t('result.years')}`;
  return (
    <>
      <p className={styles.direction}>
        {t('whatif.before')} → {t('whatif.after')}
      </p>
      <dl className={resultStyles.facts}>
        {[
          [
            t('whatif.outcome'),
            before ? pathwayTitle(before, t) : '—',
            after ? pathwayTitle(after, t) : '—',
          ],
          ...(before?.pathwayYears !== undefined ||
          after?.pathwayYears !== undefined ||
          (before && isDecisionOutcome(before.status))
            ? [[t('result.pathway'), years(before), years(after)]]
            : []),
          ...dateRows(before, after, earliestLabel, t),
          ...(before?.timeEarliestDate || after?.timeEarliestDate
            ? [
                [
                  t('country.timeDate'),
                  before?.timeEarliestDate ?? '—',
                  after?.timeEarliestDate ?? '—',
                ],
              ]
            : []),
          // A6#7: a conditional completion is not an earliest date.
          ...(before?.pathwayCompletionDate || after?.pathwayCompletionDate
            ? [
                [
                  t('result.completion'),
                  before?.pathwayCompletionDate ?? '—',
                  after?.pathwayCompletionDate ?? '—',
                ],
              ]
            : []),
          ...(before?.publicFundsReassessmentDate ||
          after?.publicFundsReassessmentDate
            ? [
                [
                  t('result.reassessment'),
                  before?.publicFundsReassessmentDate ?? '—',
                  after?.publicFundsReassessmentDate ?? '—',
                ],
              ]
            : []),
        ].map(([label, previous, next]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd className={styles.change}>
              <span className={site.muted}>{previous}</span>
              <span aria-hidden="true">→</span>
              <span>{next}</span>
            </dd>
          </div>
        ))}
      </dl>
      {after?.summary && <p>{after.summary}</p>}
      {!diff.changed && <p className={site.notice}>{t('whatif.unchanged')}</p>}
      {groups.map((group) => (
        <section
          key={group}
          className={resultStyles.group}
          aria-label={t(`whatif.${group}`)}
        >
          <h3>
            {t(`whatif.${group}`)}
            {p.openParen}
            {diff[group].length}
            {p.closeParen}
          </h3>
          {group === 'becameInapplicable' && (
            <p>{t('whatif.inapplicableCount')}</p>
          )}
          {!diff[group].length ? (
            <p className={site.muted}>{t('result.noGroupRules')}</p>
          ) : (
            <ul className={resultStyles.rules}>
              {diff[group].map((rule) => (
                <li
                  key={rule.id}
                  className={resultStyles.rule}
                  data-status={
                    rule.applicable === false
                      ? 'NOT_APPLICABLE'
                      : checkLabelStatus[rule.status]
                  }
                >
                  <strong>{rule.title}</strong>
                  {/* Spacing, not a dot, separates the id and the status. */}
                  <div className={styles.ruleMeta}>
                    <span>{rule.id}</span>
                    <span>
                      {t(
                        rule.applicable === false
                          ? 'country.status.NOT_APPLICABLE'
                          : `result.${checkLabelStatus[rule.status]}`,
                      )}
                    </span>
                  </div>
                  <p>{rule.explanation}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
      {after?.assumptions.length ? (
        <details>
          <summary>
            {t('result.assumptions')}
            {p.openParen}
            {after.assumptions.length} {t('result.assumptionCount')}
            {p.closeParen}
          </summary>
          <ul className={resultStyles.assumptions}>
            {after.assumptions.map((assumption, index) => (
              <li key={index}>{assumption}</li>
            ))}
          </ul>
        </details>
      ) : (
        <>
          <h3>{t('result.assumptions')}</h3>
          <p className={site.muted}>{t('result.noAssumptions')}</p>
        </>
      )}
    </>
  );
}

type Column = ReturnType<typeof displayedColumns>[number];

// Phones only: the outcome and date of each column, right after the controls.
export function MobileSummary({
  columns,
  earliestLabel,
}: {
  columns: { id: string; before?: Column; after?: Column }[];
  earliestLabel?: EarliestLabel;
}) {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  return (
    <section className={styles.summary} aria-labelledby="whatif-summary">
      <h2 id="whatif-summary">{t('whatif.summary')}</h2>
      <ul>
        {columns.map(({ id, before: previous, after: next }) => {
          const column = (next ?? previous)!;
          const paths = pairById(
            previous?.pathways ?? [],
            next?.pathways ?? [],
          );
          return (
            <li key={id}>
              <strong>{column.title}</strong>
              {paths.map((path) => {
                const pathway = (path.after ?? path.before)!;
                const dates = dateRows(
                  path.before,
                  path.after,
                  earliestLabel,
                  t,
                );
                return (
                  <p key={path.id}>
                    {(paths.length > 1 || pathway.title !== column.title) && (
                      <>
                        {pathway.title}
                        {p.colon}
                      </>
                    )}
                    {path.after ? pathwayTitle(path.after, t) : '—'}
                    {dates.map(([label, from, to]) => (
                      <Fragment key={label}>
                        <br />
                        {label}
                        {p.colon}
                        {/* Both values and the arrow wrap as one unit. */}
                        <span className={styles.values}>
                          {from} → {to}
                        </span>
                      </Fragment>
                    ))}
                  </p>
                );
              })}
              {/* Like the result page: move focus to the column, keep the
                  scenario in the address. */}
              <button
                type="button"
                onClick={() => jumpToAssessment(`${id}-heading`)}
              >
                {t('whatif.summaryJump').replace('{column}', column.title)}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function WhatIfLab<D extends CountryDraft, K>({
  country,
  draft,
  before,
  target,
  backHref,
}: {
  country: CountryModule<D, K>;
  draft: D;
  before: CountryResult;
  target?: WhatIfTarget;
  backHref: string;
}) {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  const controls = country.whatif;
  const dateKnob = controls.dateKnob ?? ('simulationDate' as keyof K);
  const [knobs, setKnobs] = useState<K>(() => {
    if (!target) return controls.initial(draft);
    const first = String(controls.initial(draft)[dateKnob]);
    const dateToCome = ({
      earliestDate,
      timeEarliestDate,
    }: NonNullable<WhatIfTarget['assessment']>) => {
      const date = earliestDate ?? timeEarliestDate;
      return date && date > first ? date : undefined;
    };
    // A direct focus link has no clicked row. Start with the first matching
    // gap, for the date with one that has a date to go to.
    const gapIn = (assessment: CountryPathway) =>
      assessment.checks.find(
        (rule) =>
          rule.status !== 'MET' &&
          controls.focusForRule(rule.id, assessment.id) === target.focus,
      );
    const pathways = before.columns.flatMap((column) => column.pathways);
    const onDate = target.focus === 'date';
    const found = target.assessment
      ? undefined
      : (onDate &&
          pathways.find(
            (pathway) =>
              dateToCome(pathway) &&
              (pathway.status === 'FUTURE' || gapIn(pathway)),
          )) ||
        pathways.find(gapIn);
    const clicked = found
      ? {
          ...target,
          assessment: found,
          ruleId: target.ruleId ?? gapIn(found)?.id,
        }
      : target;
    const initial = controls.initial(draft, clicked);
    const date = onDate && clicked.assessment && dateToCome(clicked.assessment);
    return date ? { ...initial, [dateKnob]: date } : initial;
  });
  useEffect(() => {
    if (!target) return;
    const control = document.getElementById(
      controls.focusControls[target.focus],
    );
    control?.scrollIntoView({ block: 'center' });
    control?.focus({ preventScroll: true });
  }, [controls, target]);
  const [renewed, setRenewed] = useState(true);
  const [settledFirst, setSettledFirst] = useState(true);
  const [answers, setAnswers] = useState<DatedAnswer[]>([]);
  const renewedNote = controls.renewedNote?.(draft);
  const start = controls.initial(draft);
  const [first, typed] = [start, knobs].map((values) =>
    String(values[dateKnob]),
  );
  // A clearly mistyped year is said beside its box, and nothing is worked out
  // from any until it is put right: some would never come to an end.
  const date = wrongYear(typed) ? first : typed;
  const chosen = date === typed ? knobs : { ...knobs, [dateKnob]: date };
  const mistyped = Object.fromEntries(
    [
      ['date', typed] as const,
      ...(controls.dates?.(knobs, controls.apply(draft, chosen)) ?? []),
    ]
      .filter(([, value]) => wrongYear(value))
      .map(([key]) => [key, 'error.year' as const]),
  );
  const usable = !Object.keys(mistyped).length;
  // The cards whose date has passed on a later date, of those the result page
  // would take as renewed on time with the other changes made: without its
  // trips, a golden visa can be renewed again. Past `until` it is not either.
  let passed: RenewedCard[] = [];
  let settles: string | undefined;
  if (date > first) {
    const others = { ...chosen, [dateKnob]: first };
    const unmoved = controls.apply(draft, others);
    const result =
      // With the date alone moved, that is the result already shown.
      (usable &&
        JSON.stringify(others) !== JSON.stringify(start) &&
        !Object.keys(controls.validate(unmoved, others)).length &&
        readPageResult(country, locale, unmoved, 'preview').result) ||
      before;
    passed = (result.renewedCards ?? []).filter(
      ({ to, until }) => to < date && (!until || date <= until),
    );
    const day = result.principalSettles;
    if (day && day <= date) settles = day;
  }
  // The answers for that day can rule it out: then it changes nothing under
  // current law, the first column, and there is no box for it.
  const assessed = (day?: string) =>
    JSON.stringify(
      readPageResult(
        country,
        locale,
        controls.apply(draft, chosen, passed, day),
        'preview',
      ).result?.columns[0],
    );
  const settling = usable && settles && assessed(settles);
  const ruledOut = !!settling && settling === assessed();
  const applied = controls.apply(
    draft,
    chosen,
    renewed ? passed : [],
    settledFirst ? settles : undefined,
  );
  const { dated } = controls;
  const answered = (of: D) =>
    dated ? withDatedAnswers(dated.machine, of, answers, date) : of;
  const afterDraft = answered(applied);
  const errors = { ...controls.validate(afterDraft, knobs), ...mistyped };
  let asked: Question[] = [];
  if (dated && date !== first && validDate(date)) {
    const moved = controls.apply(draft, { ...start, [dateKnob]: date });
    asked = askedAgain(
      dated.machine,
      { draft, moved, answered: answered(moved), after: afterDraft },
      locale,
      dated.asks,
    );
  }
  // As in the questionnaire, once one is answered for this date.
  const askedErrors: Record<string, TranslationKey> =
    dated && asked.length && answers.some((answer) => answer.date === date)
      ? Object.assign(
          {},
          ...dated.machine
            .steps(afterDraft, locale, today())
            .map(({ step }) => country.validateStep({ ...afterDraft, step })),
        )
      : {};
  const askedYears = answerable(asked).filter(
    (question) =>
      (question.type === 'date' ||
        question.type === 'month' ||
        question.type === 'datetime') &&
      wrongYear(question.value),
  );
  for (const { id } of askedYears) askedErrors[id] = 'error.year';
  const compared =
    Object.keys(errors).length || askedYears.length
      ? undefined
      : readPageResult(country, locale, afterDraft, 'preview');
  const after = compared?.result;
  const beforeColumns = displayedColumns(country, before);
  // One pairing feeds both the phone summary and the comparison columns.
  const columns = after
    ? pairById(beforeColumns, displayedColumns(country, after))
    : [];
  return (
    <>
      <p className={site.lead}>{t('whatif.intro')}</p>
      {after && compared.draft && (
        // The comparison is shown only once it can be assessed, so its link
        // opens as a finished questionnaire.
        <ShareLink
          country={country}
          draft={{ ...compared.draft, completed: true }}
        />
      )}
      {country.resultNotes?.(undefined, after ?? before).notices.map((key) => (
        <p key={key} className={`${site.notice} ${site.warning}`}>
          {t(key)}
        </p>
      ))}
      <div className={styles.layout}>
        <section className={styles.controls} aria-labelledby="whatif-controls">
          <h2 id="whatif-controls">{t('whatif.controls')}</h2>
          <controls.Controls
            afterDraft={afterDraft}
            knobs={knobs}
            errors={errors}
            update={(patch) =>
              setKnobs((current) => ({ ...current, ...patch }))
            }
            dated={
              dated &&
              asked.length > 0 && (
                <DatedQuestions>
                  <dated.Questions
                    questions={asked}
                    errors={askedErrors}
                    dispatch={(action) =>
                      setAnswers((given) => [...given, { date, action }])
                    }
                  />
                </DatedQuestions>
              )
            }
          />
          {passed.length > 0 && (
            <div className={styles.renewal}>
              <p id="whatif-renewed-date">
                {t(
                  passed.length > 1
                    ? 'whatif.cardDatesPassed'
                    : (controls.cardDatePassed ?? 'whatif.cardDatePassed'),
                ).replace('{date}', passed.map(({ to }) => to).join(p.list))}
              </p>
              <label className={styles.checkbox}>
                <input
                  id="whatif-renewed"
                  type="checkbox"
                  checked={renewed}
                  aria-describedby="whatif-renewed-date whatif-renewed-hint"
                  onChange={(event) => setRenewed(event.target.checked)}
                />
                {t('whatif.renewed')}
              </label>
              <div id="whatif-renewed-hint" className={styles.hint}>
                <p>{t('whatif.renewedTicked')}</p>
                {renewedNote && <p>{t(renewedNote)}</p>}
                <p>{t('whatif.renewedUnticked')}</p>
              </div>
            </div>
          )}
          {settles && !ruledOut && (
            <div className={styles.renewal}>
              <p id="whatif-settled-first">{t('whatif.principalFirst')}</p>
              <label className={styles.checkbox}>
                <input
                  id="whatif-settled"
                  type="checkbox"
                  checked={settledFirst}
                  aria-describedby="whatif-settled-first whatif-settled-hint"
                  onChange={(event) => setSettledFirst(event.target.checked)}
                />
                {t('whatif.principalSettled')}
              </label>
              <div id="whatif-settled-hint" className={styles.hint}>
                <p>
                  {t('whatif.principalSettledTicked').replace(
                    '{date}',
                    settles,
                  )}
                </p>
                <p>{t('whatif.principalSettledUnticked')}</p>
              </div>
            </div>
          )}
          <div className={site.actions}>
            <button
              type="button"
              className={site.secondary}
              onClick={() => {
                setKnobs(() => controls.initial(draft));
                setRenewed(true);
                setSettledFirst(true);
                setAnswers([]);
              }}
            >
              {t('whatif.reset')}
            </button>
            <Link href={backHref}>{t('whatif.back')}</Link>
          </div>
        </section>
        {after && !(after.shortCircuit && !after.columns.length) && (
          <MobileSummary
            columns={columns}
            earliestLabel={country.earliestLabel}
          />
        )}
        <div
          className={styles.comparisons}
          style={
            resultRuleSets(country.policy, after ?? before).length === 1
              ? { gridTemplateColumns: 'minmax(0, 1fr)' }
              : undefined
          }
          aria-live="polite"
        >
          {!after ? (
            <p role="status">{t('form.fixErrors')}</p>
          ) : (
            columns.map(({ id, before: previous, after: next }) => {
              const column = (next ?? previous)!;
              const ruleSet = column.ruleSet;
              // Screening can stop the whole run before any column is assessed.
              const paths =
                after.shortCircuit && !after.columns.length
                  ? []
                  : pairById(previous?.pathways ?? [], next?.pathways ?? []);
              return (
                <section
                  key={id}
                  aria-labelledby={`${id}-heading`}
                  className={`${resultStyles.assessment} ${ruleSet?.kind === 'ANNOUNCED' ? resultStyles.announced : ''}`}
                >
                  <h2 id={`${id}-heading`} tabIndex={-1}>
                    {column.title}
                  </h2>
                  {ruleSet &&
                    ruleSetStatusText(ruleSet, locale) !== column.title && (
                      <span
                        className={`${site.badge} ${ruleSet.kind === 'ANNOUNCED' ? site.announced : ''}`}
                      >
                        {ruleSetStatusText(ruleSet, locale)}
                      </span>
                    )}
                  {paths.length ? (
                    paths.map((path) => {
                      const title = (path.after ?? path.before)!.title;
                      return (
                        <Fragment key={path.id}>
                          {(paths.length > 1 || title !== column.title) && (
                            <h3>{title}</h3>
                          )}
                          <Comparison
                            before={path.before}
                            after={path.after}
                            earliestLabel={country.earliestLabel}
                            compared={country.whatif.compared}
                            listRemoved={country.whatif.listRemoved}
                          />
                        </Fragment>
                      );
                    })
                  ) : (
                    <p>{t('result.missingAssessment')}</p>
                  )}
                </section>
              );
            })
          )}
        </div>
      </div>
      <p className={`${site.notice} ${site.muted}`}>{t('home.disclaimer')}</p>
    </>
  );
}

export function WhatIfView<D extends CountryDraft, K>({
  country,
  draft,
  target,
  resultHash = '',
  notice,
}: {
  country: CountryModule<D, K>;
  draft?: D;
  target?: WhatIfTarget;
  resultHash?: string;
  // Why there may be nothing to compare: the link in the address, or else
  // the saved draft, could not be read.
  notice?: TranslationKey;
}) {
  const { t, locale } = useTranslation();
  const page = draft && readPageResult(country, locale, draft);
  const before = page?.result;
  const backHref = countryPath(country.id, 'result') + resultHash;
  if (!page?.draft || !before) {
    // The answers in a share link are not loaded: none can be gone back to,
    // but for a year to correct, which the link opens at.
    const mistyped = page?.mistyped;
    const correction = resultHash && !mistyped ? undefined : page?.correction;
    const unreadable = notice === 'share.unreadable' && !correction;
    return (
      <div className={site.narrow}>
        <h1>{t('whatif.title')}</h1>
        {notice && !correction && (
          <p className={site.notice} role="status">
            {t(notice)}
          </p>
        )}
        {!unreadable && <p>{correction ?? t('whatif.empty')}</p>}
        <Link
          className={site.button}
          href={
            countryPath(country.id, 'simulate') + (mistyped ? resultHash : '')
          }
        >
          {t(mistyped ? 'result.edit' : 'home.start')}
        </Link>
      </div>
    );
  }
  return (
    <>
      <PolicyStatus
        country={country}
        asOf={before.policyAsOf}
        result={before}
      />
      <h1>{t('whatif.title')}</h1>
      {country.id === 'uk' && resultHash && (
        <p className={site.notice} role="status">
          {t('share.viewing')}
        </p>
      )}
      {before.shortCircuit ? (
        <div className={site.narrow}>
          <p className={site.notice}>{t('whatif.unsupported')}</p>
          <p>{before.shortCircuit.message}</p>
          <ShareLink country={country} draft={page.draft} />
          <Link className={site.secondary} href={backHref}>
            {t('whatif.back')}
          </Link>
        </div>
      ) : (
        <WhatIfLab
          country={country}
          draft={page.draft}
          before={before}
          target={target}
          backHref={backHref}
        />
      )}
    </>
  );
}

export function WhatIfPageContent<D extends CountryDraft, K>({
  country,
}: {
  country: CountryModule<D, K>;
}) {
  return <StoredWhatIfPage key={country.id} country={country} />;
}

function StoredWhatIfPage<D extends CountryDraft, K>({
  country,
}: {
  country: CountryModule<D, K>;
}) {
  const { t } = useTranslation();
  const [page, setPage] = useState<{
    hash: string;
    draft?: D;
    target?: WhatIfTarget;
    resultHash: string;
    snapshotHash?: string;
    notice?: TranslationKey;
  }>();
  const loaded = useRef<CountryModule<D, K> | undefined>(undefined);
  useEffect(() => {
    const open = (hash: string) => {
      const url = new URL(window.location.href);
      const params = new URLSearchParams(hash.slice(1));
      setPage({
        hash,
        ...readWhatIfDraft(country, hash),
        notice:
          params.has('s') || params.has('draft')
            ? 'share.unreadable'
            : draftStorage(country).rejected
              ? 'result.draftUnreadable'
              : undefined,
        target: takeWhatIfTarget(
          country.id,
          parseWhatIfFocus(
            country.whatif.focusControls,
            url.searchParams.get('focus'),
          ),
        ),
      });
      if (url.searchParams.has('focus')) {
        url.searchParams.delete('focus');
        window.history.replaceState(
          window.history.state,
          '',
          `${url.pathname}${url.search}${url.hash}`,
        );
      }
    };
    if (loaded.current !== country) {
      loaded.current = country;
      open(window.location.hash);
    }
    return watchScenarioHash(open);
  }, [country]);
  const snapshotHash = page?.snapshotHash;
  useEffect(
    () => watchComparisonSnapshot(country, snapshotHash),
    [country, snapshotHash],
  );
  return (
    <main id="main" className={site.main}>
      {page ? (
        <WhatIfView
          key={page.hash}
          country={country}
          draft={page.draft}
          target={page.target}
          resultHash={page.resultHash}
          notice={page.notice}
        />
      ) : (
        <p role="status">{t('result.loading')}</p>
      )}
    </main>
  );
}
