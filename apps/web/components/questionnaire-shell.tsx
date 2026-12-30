'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import type { TranslationKey } from '../i18n';
import { useTranslation } from '../i18n/locale';
import type { CountryDraft, CountryModule } from '../lib/country-module';
import { mistypedYear, yearErrors } from '../lib/mistyped-years';
import {
  goToErrors,
  keepFourDigitYears,
  stopAtWrongYears,
  withoutYearErrors,
} from '../lib/questionnaire';
import { countryPath } from '../lib/site-countries';
import {
  draftStorage,
  forgetDraft,
  saveDraftFromShare,
} from '../lib/storage';
import {
  encodeDraft,
  linkedResultDraft,
  readResultEdit,
  storeResultEdit,
  takeResultEdit,
  watchScenarioHash,
} from '../lib/share';
import site from '../app/site.module.css';
import form from '../app/simulate/form.module.css';

type Errors = Record<string, TranslationKey>;

export function QuestionnaireShell<D extends CountryDraft, K>({
  country,
  children,
}: {
  country: CountryModule<D, K>;
  children: (props: {
    draft: D;
    update: (patch: Partial<D>) => void;
    errors: Errors;
  }) => ReactNode;
}) {
  const { t } = useTranslation();
  const router = useRouter();
  const [draft, setDraft] = useState<D>();
  const [available, setAvailable] = useState(true);
  const [editHash, setEditHash] = useState<string>();
  const [errors, setErrors] = useState<Errors>({});
  // Why the questionnaire opened blank: the link could not be read.
  const [notice, setNotice] = useState<TranslationKey>();
  // The saved draft could not be read; saving the answers replaces it.
  const [draftRejected, setDraftRejected] = useState(false);
  // The answers were not saved: the saved scenarios, which would have kept
  // the old draft, could not be read.
  const [scenariosRejected, setScenariosRejected] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  // A saved draft that could not be read is kept until the user edits.
  const keepRejected = useRef(false);

  useEffect(() => {
    const open = (hash: string) => {
      const linked =
        country.scenarioLinks && linkedResultDraft(country, hash, 'comparison');
      // NZ local edits keep evidence from other assessment windows.
      const decodeEdit =
        (country.id === 'nz' && country.decodeStoredDraft) ||
        country.decodeDraft;
      const resumed = linked && decodeEdit(readResultEdit(hash));
      // The link itself, or the draft its result page handed over. Answers
      // this tab kept from an earlier visit do not make the link readable.
      const shared =
        linked && (decodeEdit(takeResultEdit(hash)) || linked.draft);
      const stored = draftStorage(country);
      const restored = linked
        ? resumed || shared
        : country.id === 'nz'
          ? stored.draft
          : country.decodeDraft(stored.draft);
      let next = restored ?? country.createDraft();
      // Finished with a clearly mistyped year: at the step that asks for it.
      const mistyped = mistypedYear(country, next);
      // Reopening a result starts at the first step for editing.
      const visible = country.steps(next);
      if (mistyped) next = mistyped.draft;
      else if (
        !resumed &&
        (next.completed || !visible.some(({ step }) => step === next.step))
      )
        next = { ...next, step: visible[0].step };
      if (linked) {
        next = { ...next, completed: false };
        storeResultEdit(country, hash, next);
      }
      keepRejected.current = !!stored.rejected;
      setNotice(linked && !shared ? 'share.unreadableForm' : undefined);
      setDraftRejected(!!stored.rejected);
      setEditHash(linked ? hash : undefined);
      setDraft(next);
      setAvailable(stored.available);
      setScenariosRejected(false);
      setErrors(mistyped?.errors ?? {});
    };
    open(window.location.hash);
    if (country.scenarioLinks) return watchScenarioHash(open);
  }, [country]);

  useEffect(() => {
    if (!draft) return;
    if (editHash !== undefined) {
      if (window.history.state?.resultEdit?.hash !== editHash) return;
      storeResultEdit(country, editHash, draft);
    } else if (keepRejected.current) {
      keepRejected.current = false;
    } else {
      setAvailable(draftStorage(country, draft).available);
      // The unreadable saved draft is now replaced, or storage failed.
      setDraftRejected(false);
    }
  }, [country, draft, editHash]);
  // A step reached or opened with something to correct starts there.
  useEffect(() => {
    const marked = Object.keys(errors);
    if (marked.length) goToErrors(marked);
    else heading.current?.focus();
  }, [draft?.step]);
  useEffect(() => setErrors(withoutYearErrors), [draft]);

  if (!draft)
    return (
      <main id="main" className={site.main}>
        <p role="status">{t('result.loading')}</p>
      </main>
    );

  const sequence = country.steps(draft);
  const position = sequence.findIndex(({ step }) => step === draft.step);
  const last = position === sequence.length - 1;
  const goTo = (step: number) => {
    setErrors({});
    setDraft({ ...draft, step });
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    // Recheck earlier steps on completion, including restored drafts.
    const toCheck = last ? sequence : [sequence[position]];
    for (const { step } of toCheck) {
      const issues = country.validateStep({ ...draft, step });
      const faulty = Object.keys(issues);
      if (faulty.length) {
        setErrors(issues);
        if (step !== draft.step) setDraft({ ...draft, step });
        goToErrors(faulty);
        return;
      }
    }
    if (!last) {
      goTo(sequence[position + 1].step);
      return;
    }
    const completed = { ...draft, completed: true };
    const mistyped = mistypedYear(country, completed);
    if (mistyped) {
      setErrors(mistyped.errors);
      setDraft(mistyped.draft);
      goToErrors(Object.keys(mistyped.errors));
      return;
    }
    const stored =
      editHash === undefined
        ? draftStorage(country, completed)
        : saveDraftFromShare(
            country,
            t('scenarios.beforeShare'),
            completed,
            editHash,
          );
    const saved = stored.available && !stored.rejected;
    setAvailable(stored.available);
    setScenariosRejected(!!stored.rejected);
    // Answers that could not be saved open as a link, shown beside the
    // unchanged local draft. Without a link they were this tab's draft; the
    // result page must not take them for a saved one.
    if (!saved && editHash === undefined) forgetDraft(country);
    router.push(
      countryPath(country.id, 'result') +
        (saved ? '' : `#s=${encodeDraft(country, completed)}`),
    );
  };
  return (
    <main id="main" className={site.main}>
      <div className={site.narrow}>
        <p id="form-progress-label" className={form.progress}>
          {t('form.step')} {position + 1} {t('form.of')} {sequence.length}
        </p>
        {sequence.length > 1 && (
          <div
            className={form.stepProgress}
            role="progressbar"
            aria-labelledby="form-progress-label"
            aria-valuemin={0}
            aria-valuemax={sequence.length}
            aria-valuenow={position + 1}
          >
            <span
              style={{ width: `${((position + 1) / sequence.length) * 100}%` }}
            />
          </div>
        )}
        <h1 ref={heading} tabIndex={-1}>
          {t(sequence[position].title)}
        </h1>
        {notice && (
          <p role="status" className={site.notice}>
            {t(notice)}
          </p>
        )}
        {draftRejected && (
          <p role="status" className={site.notice}>
            {t('form.draftUnreadable')}
          </p>
        )}
        <p
          role="status"
          className={available && !scenariosRejected ? form.saved : site.notice}
        >
          {t(
            !available
              ? 'form.storageUnavailable'
              : scenariosRejected
                ? 'scenarios.unreadable'
                : editHash === undefined
                  ? 'form.saved'
                  : // A link that could not be read leaves no result to
                    // edit, and the answers are saved only on viewing the
                    // results.
                    notice === 'share.unreadableForm'
                    ? 'form.saveOnResults'
                    : 'form.editResult',
          )}
        </p>
        <form
          onSubmit={submit}
          onSubmitCapture={(event) =>
            stopAtWrongYears(event, setErrors, () => yearErrors(country, draft))
          }
          onChangeCapture={(event) => keepFourDigitYears(event, setErrors)}
          noValidate
          autoComplete="off"
        >
          {Object.keys(errors).length > 0 && (
            <p role="alert" className={form.errorSummary}>
              {t('form.fixErrors')}
            </p>
          )}
          {children({
            draft,
            errors,
            update: (patch) =>
              setDraft({ ...draft, ...patch, completed: false }),
          })}
          <div className={site.actions}>
            <button className={site.button} type="submit">
              {t(last ? 'form.results' : 'form.continue')}
            </button>
            {position > 0 ? (
              <button
                className={site.secondary}
                type="button"
                onClick={() => goTo(sequence[position - 1].step)}
              >
                {t('form.back')}
              </button>
            ) : (
              <Link href={countryPath(country.id)}>{t('site.home')}</Link>
            )}
          </div>
        </form>
      </div>
    </main>
  );
}
