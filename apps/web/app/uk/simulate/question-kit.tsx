'use client';

import type {
  ImmigrationEpisode,
  PersonTimeline,
} from '@uk-immigration/engine';
import { useTranslation } from '../../../i18n/locale';
import { punct } from '../../../i18n/punctuation';
import { activePersonDraft, MAX_DATE } from '../../../lib/questionnaire';
import type { Action, Draft, Errors } from '../../../lib/questionnaire';
import { Field } from '../../simulate/field';

/** What the questions need to show the answers of `draft` and take new ones. */
export function useQuestionKit(
  draft: Draft,
  dispatch: (action: Action) => void,
  errors: Errors,
) {
  const { t, locale } = useTranslation();
  const active = activePersonDraft(draft);
  const update = (patch: Partial<PersonTimeline>) =>
    dispatch({ type: 'timeline', patch });
  const updateEpisode = (index: number, patch: Partial<ImmigrationEpisode>) =>
    dispatch({ type: 'episode', index, patch });
  const fieldProps = (id: string, hasHint = false) => ({
    id,
    'aria-invalid': errors[id] ? (true as const) : undefined,
    'aria-describedby':
      [hasHint ? `${id}-hint` : '', errors[id] ? `${id}-error` : '']
        .filter(Boolean)
        .join(' ') || undefined,
  });
  const amount = (value: string) => (value === '' ? undefined : Number(value));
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
  return {
    t,
    locale,
    p: punct(locale),
    draft,
    active,
    timeline: active.timeline,
    dispatch,
    errors,
    update,
    updateEpisode,
    fieldProps,
    amount,
    dateField,
  };
}

export type QuestionKit = ReturnType<typeof useQuestionKit>;
