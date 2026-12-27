'use client';

import { Field } from '../../simulate/field';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  familyMaintenanceFields,
  hasFamilyPartnerFiveYear,
  onProtection,
} from '@uk-immigration/engine';
import type {
  ImmigrationBreach,
  ImmigrationEpisode,
  PersonTimeline,
} from '@uk-immigration/engine';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import { countryPath } from '../../../lib/site-countries';
import { punct } from '../../../i18n/punctuation';
import {
  activePersonDraft,
  assessesSettledWorkerDependant,
  currentEpisode,
  familyMaintenancePrincipal,
  neededAssumptions,
  needsPrincipal,
  stepSequence,
  draftReducer,
  shortCircuitKeys,
  MAX_DATE,
  withoutYearErrors,
} from '../../../lib/questionnaire';
import type { Draft, Errors, ScreeningKey } from '../../../lib/questionnaire';
import {
  encodeDraft,
  linkedResultDraft,
  readResultEdit,
  storeResultEdit,
  takeResultEdit,
  watchScenarioHash,
} from '../../../lib/share';
import {
  draftStorage,
  rememberResult,
  saveDraftFromShare,
} from '../../../lib/storage';
import { ukModule } from '../../../lib/uk-module';
import styles from '../../simulate/form.module.css';

function recordFamilyMaintenanceSubmission(
  timeline: PersonTimeline,
  date: string,
): PersonTimeline {
  if (
    timeline.familyMaintenance ||
    !familyMaintenanceFields(timeline, date).applies
  )
    return timeline;
  // A date alone records that the group was submitted with its answers blank.
  return { ...timeline, familyMaintenance: { applicationDate: date } };
}

export function useFormKit() {
  const { t, locale } = useTranslation();
  const p = punct(locale);
  const router = useRouter();
  const [answers, dispatch] = useReducer(
    draftReducer,
    undefined,
    ukModule.createDraft,
  );
  const draft = useMemo(() => neededAssumptions(answers), [answers]);
  const [ready, setReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [compactRoutes, setCompactRoutes] = useState(false);
  const [editHash, setEditHash] = useState<string>();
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
  const active = activePersonDraft(draft);
  const { timeline } = active;
  const familyPartnerFiveYear = hasFamilyPartnerFiveYear(timeline);
  const current = currentEpisode(active);
  const protectionMain = onProtection(timeline, active.simulationDate);
  const editingPrincipal = draft.principalStep !== undefined;
  const sequence = stepSequence(draft);
  const position = sequence.indexOf(active.step);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 600px)');
    const update = () => setCompactRoutes(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const open = (hash: string) => {
      const linked = linkedResultDraft(ukModule, hash);
      setErrors({});
      setScenariosRejected(false);
      setEditHash(linked ? hash : undefined);
      if (linked) {
        const resumed = ukModule.decodeDraft(readResultEdit(hash));
        const shared =
          ukModule.decodeDraft(takeResultEdit(hash)) ?? linked.draft;
        const next = resumed ?? {
          ...(shared ?? ukModule.createDraft()),
          step: 0,
          completed: false,
        };
        storeResultEdit(ukModule, hash, next);
        const stored = draftStorage(ukModule);
        // Answers this tab kept from an earlier visit do not make the link
        // readable.
        setNotice(shared ? undefined : 'share.unreadableForm');
        setDraftRejected(!!stored.rejected);
        dispatch({ type: 'restore', draft: next });
        setStorageAvailable(stored.available);
      } else {
        const stored = draftStorage(ukModule);
        const next = stored.draft ?? ukModule.createDraft();
        const restored = draftReducer(next, { type: 'restore', draft: next });
        if (next.completed && !restored.completed)
          setErrors(ukModule.validateStep(activePersonDraft(restored)));
        keepRejected.current = !!stored.rejected;
        setNotice(undefined);
        setDraftRejected(!!stored.rejected);
        dispatch({ type: 'restore', draft: restored });
        setStorageAvailable(stored.available);
      }
      setReady(true);
    };
    open(window.location.hash);
    return watchScenarioHash(open);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (editHash !== undefined) {
      if (readResultEdit(editHash) !== undefined)
        storeResultEdit(ukModule, editHash, draft);
    } else if (keepRejected.current) keepRejected.current = false;
    else {
      setStorageAvailable(draftStorage(ukModule, draft).available);
      // The unreadable saved draft is now replaced, or storage failed.
      setDraftRejected(false);
    }
  }, [draft, editHash, ready]);

  useEffect(() => {
    if (ready) heading.current?.focus();
  }, [draft.step, draft.principalStep, ready]);
  useEffect(() => {
    if (ready) setErrors(withoutYearErrors);
  }, [draft, ready]);

  const update = (patch: Partial<PersonTimeline>) =>
    dispatch({ type: 'timeline', patch });
  const fieldProps = (id: string, hasHint = false) => ({
    id,
    'aria-invalid': errors[id] ? (true as const) : undefined,
    'aria-describedby':
      [hasHint ? `${id}-hint` : '', errors[id] ? `${id}-error` : '']
        .filter(Boolean)
        .join(' ') || undefined,
  });
  const amount = (value: string) => (value === '' ? undefined : Number(value));
  const goTo = (step: number) => {
    setErrors({});
    dispatch({ type: 'step', step });
  };
  const finish = (value: Draft) => {
    const completed = { ...value, completed: true };
    const result = ukModule.run(completed, locale);
    const stored =
      editHash === undefined
        ? draftStorage(ukModule, completed)
        : saveDraftFromShare(
            ukModule,
            t('scenarios.beforeShare'),
            completed,
            editHash,
          );
    const saved = stored.available && !stored.rejected;
    setStorageAvailable(stored.available);
    setScenariosRejected(!!stored.rejected);
    rememberResult(ukModule, completed, result, locale);
    dispatch({ type: 'restore', draft: completed });
    // Answers that could not be saved open as a link, shown beside the
    // unchanged local draft.
    router.push(
      countryPath('uk', 'result') +
        (saved ? '' : `#s=${encodeDraft(ukModule, completed)}`),
    );
  };
  const screen = (key: ScreeningKey, answer: 'yes' | 'no') => {
    if (
      answer === 'yes' &&
      key === 'criminality' &&
      editHash === undefined &&
      !independentPartnerScreening
    ) {
      finish(draftReducer(draft, { type: 'screening', key, answer }));
    } else dispatch({ type: 'screening', key, answer });
  };
  const independentPartnerScreening =
    editingPrincipal && assessesSettledWorkerDependant(draft);
  const screeningStopped =
    active.step === 1 &&
    !independentPartnerScreening &&
    shortCircuitKeys.some((key) => active.screening[key] === 'yes');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (screeningStopped) {
      finish(draft);
      return;
    }
    const nextErrors = ukModule.validateStep(active);
    if (active.step === 4 && familyPartnerFiveYear && errors['cash-savings'])
      nextErrors['cash-savings'] = errors['cash-savings'];
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      requestAnimationFrame(() =>
        document.getElementById(Object.keys(nextErrors)[0])?.focus(),
      );
      return;
    }
    const date = draft.simulationDate;
    if (active.step === 5) {
      const submitted = recordFamilyMaintenanceSubmission(timeline, date);
      if (submitted !== timeline)
        update({ familyMaintenance: submitted.familyMaintenance });
    }
    if (position === sequence.length - 1) {
      if (editingPrincipal)
        dispatch({ type: 'principal-return', completed: true });
      else if (needsPrincipal(draft) && !draft.principalCompleted) goTo(9);
      else {
        const principal = familyMaintenancePrincipal(draft);
        finish({
          ...draft,
          timeline: recordFamilyMaintenanceSubmission(timeline, date),
          ...(principal && {
            principal: recordFamilyMaintenanceSubmission(principal, date),
          }),
        });
      }
    } else goTo(sequence[position + 1]);
  };
  const updateEpisode = (index: number, patch: Partial<ImmigrationEpisode>) =>
    dispatch({ type: 'episode', index, patch });
  const updateBreach = (index: number, patch: Partial<ImmigrationBreach>) =>
    update({
      immigrationBreaches: timeline.immigrationBreaches.map((breach, i) =>
        i === index ? { ...breach, ...patch } : breach,
      ),
    });
  const dateField = (
    id: string,
    label: string,
    value: string,
    onChange: (value: string) => void,
    required = false,
    hint?: string,
  ) => (
    <Field id={id} label={label} hint={hint} error={errors[id]}>
      <input
        {...fieldProps(id, !!hint)}
        type="date"
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        max={MAX_DATE}
      />
    </Field>
  );
  const remove = (label: string, onClick: () => void) => (
    <button
      type="button"
      className={styles.remove}
      aria-label={`${t('form.remove')} ${label}`}
      onClick={onClick}
    >
      {t('form.remove')} {label}
    </button>
  );

  return {
    t,
    locale,
    p,
    router,
    draft,
    dispatch,
    ready,
    setReady,
    storageAvailable,
    scenariosRejected,
    editHash,
    notice,
    draftRejected,
    screeningStopped,
    setStorageAvailable,
    errors,
    setErrors,
    compactRoutes,
    setCompactRoutes,
    heading,
    active,
    timeline,
    familyPartnerFiveYear,
    current,
    protectionMain,
    editingPrincipal,
    sequence,
    position,
    update,
    fieldProps,
    amount,
    goTo,
    finish,
    screen,
    submit,
    updateEpisode,
    updateBreach,
    dateField,
    remove,
  };
}

export type FormKit = ReturnType<typeof useFormKit>;
