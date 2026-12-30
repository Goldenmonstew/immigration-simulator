'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  familyMaintenanceFields,
  hasFamilyPartnerFiveYear,
  onProtection,
} from '@uk-immigration/engine';
import type { ImmigrationBreach, PersonTimeline } from '@uk-immigration/engine';
import type { TranslationKey } from '../../../i18n';
import { mistypedYear } from '../../../lib/mistyped-years';
import { countryPath } from '../../../lib/site-countries';
import {
  assessedPrincipal,
  assessesSettledWorkerDependant,
  currentEpisode,
  goToErrors,
  laterDependant,
  neededAssumptions,
  needsPrincipal,
  stepSequence,
  draftReducer,
  screeningRisk,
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
import { useQuestionKit } from './question-kit';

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
  const kit = useQuestionKit(draft, dispatch, errors);
  const { t, locale, active, timeline, update } = kit;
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
        const mistyped =
          (!resumed && shared && mistypedYear(ukModule, shared)) || undefined;
        const next = resumed ??
          mistyped?.draft ?? {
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
        if (mistyped) setErrors(mistyped.errors);
        setStorageAvailable(stored.available);
      } else {
        const stored = draftStorage(ukModule);
        const next = stored.draft ?? ukModule.createDraft();
        const mistyped = mistypedYear(ukModule, next);
        const restored =
          mistyped?.draft ??
          draftReducer(next, { type: 'restore', draft: next });
        if (next.completed && !restored.completed)
          setErrors(mistyped?.errors ?? ukModule.validateStep(restored));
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

  // A step reached or opened with something to correct starts there.
  useEffect(() => {
    if (!ready) return;
    const marked = Object.keys(errors);
    if (marked.length) goToErrors(marked);
    else heading.current?.focus();
  }, [draft.step, draft.principalStep, ready]);
  useEffect(() => {
    if (ready) setErrors(withoutYearErrors);
  }, [draft, ready]);

  const goTo = (step: number) => {
    setErrors({});
    dispatch({ type: 'step', step });
  };
  const finish = (value: Draft) => {
    const completed = { ...value, completed: true };
    const mistyped = mistypedYear(ukModule, completed);
    if (mistyped) {
      dispatch({ type: 'restore', draft: mistyped.draft });
      setErrors(mistyped.errors);
      goToErrors(Object.keys(mistyped.errors));
      return;
    }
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
      !independentPartnerScreening &&
      !forLater
    ) {
      finish(draftReducer(draft, { type: 'screening', key, answer }));
    } else dispatch({ type: 'screening', key, answer });
  };
  const independentPartnerScreening =
    editingPrincipal && assessesSettledWorkerDependant(draft);
  // A principal who only serves a later date does not end the applicant's.
  const forLater = editingPrincipal && !!laterDependant(draft);
  const stopped =
    active.step === 1 &&
    !independentPartnerScreening &&
    screeningRisk(active.screening);
  const screeningStopped = stopped && !forLater;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (screeningStopped) {
      finish(draft);
      return;
    }
    if (stopped) {
      dispatch({ type: 'principal-return' });
      return;
    }
    const nextErrors = ukModule.validateStep(active);
    if (active.step === 4 && familyPartnerFiveYear && errors['cash-savings'])
      nextErrors['cash-savings'] = errors['cash-savings'];
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) {
      goToErrors(Object.keys(nextErrors));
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
        const principal = assessedPrincipal(draft);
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
  const updateBreach = (index: number, patch: Partial<ImmigrationBreach>) =>
    update({
      immigrationBreaches: timeline.immigrationBreaches.map((breach, i) =>
        i === index ? { ...breach, ...patch } : breach,
      ),
    });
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
    ...kit,
    router,
    ready,
    setReady,
    storageAvailable,
    scenariosRejected,
    editHash,
    notice,
    draftRejected,
    screeningStopped,
    setStorageAvailable,
    setErrors,
    compactRoutes,
    setCompactRoutes,
    heading,
    familyPartnerFiveYear,
    current,
    protectionMain,
    editingPrincipal,
    sequence,
    position,
    goTo,
    finish,
    screen,
    submit,
    updateBreach,
    remove,
  };
}

export type FormKit = ReturnType<typeof useFormKit>;
