'use client';

import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import type { EditAction, Question } from '../../../lib/machine';
import { Field } from '../../simulate/field';
import form from '../../simulate/form.module.css';
import site from '../../site.module.css';

// Renders the questions the Portugal machine returns
// (lib/portugal-machine.ts) and hands every edit back to it as an action.

type Errors = Record<string, TranslationKey>;
type Dispatch = (action: EditAction) => void;

interface Props {
  errors: Errors;
  dispatch: Dispatch;
}
type MultiChoice = Extract<Question, { type: 'multiChoice' }>;

/** The routes to assess: the one multiple choice that must be answered. */
export const isRoutes = (question: Question) =>
  question.type === 'multiChoice' && question.required;

export function PortugalQuestions({
  questions,
  ...props
}: Props & { questions: Question[] }) {
  return questions.map((question) => (
    <PortugalQuestion key={question.id} question={question} {...props} />
  ));
}

function PortugalQuestion({
  question,
  errors,
  dispatch,
}: Props & { question: Question }) {
  const { t } = useTranslation();
  const { id, label, hint } = question;
  const error = errors[id];
  const marked = label + (question.required ? ' *' : '');
  const describedBy =
    [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') ||
    undefined;
  const control = {
    id,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': describedBy,
  };
  const set = (value: string | null) => dispatch({ type: 'set', id, value });
  const messages = (
    <>
      {hint && (
        <p id={`${id}-hint`} className={form.hint}>
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={form.error}>
          {t(error)}
        </p>
      )}
    </>
  );
  switch (question.type) {
    case 'group':
      return (
        <fieldset className={form.entry}>
          <legend>{label}</legend>
          <PortugalQuestions
            questions={question.children}
            errors={errors}
            dispatch={dispatch}
          />
        </fieldset>
      );
    case 'list':
      return (
        <fieldset
          id={id}
          tabIndex={-1}
          className={form.fieldset}
          aria-describedby={describedBy}
        >
          <legend className={form.legend}>{marked}</legend>
          {messages}
          {question.rows.map((row, index) => (
            <fieldset key={row.id} className={form.entry}>
              <legend>
                {label} {index + 1}
              </legend>
              {row.type === 'group' && (
                <PortugalQuestions
                  questions={row.children}
                  errors={errors}
                  dispatch={dispatch}
                />
              )}
              <button
                type="button"
                className={form.remove}
                onClick={() => dispatch({ type: 'removeRow', id: row.id })}
              >
                {t('form.remove')}
              </button>
            </fieldset>
          ))}
          {question.state === 'none' && <p>{t('pt.form.emptyConfirmed')}</p>}
          <div className={site.actions}>
            <button
              type="button"
              className={site.secondary}
              onClick={() => dispatch({ type: 'addRow', id })}
            >
              {t('pt.form.add')} · {label}
            </button>
            {!question.rows.length && (
              <button
                type="button"
                className={form.copyRow}
                onClick={() =>
                  dispatch({
                    type: 'confirmNone',
                    id,
                    none: question.state !== 'none',
                  })
                }
              >
                {t(
                  question.state === 'none'
                    ? 'pt.form.resetRecords'
                    : 'pt.form.noRecords',
                )}
              </button>
            )}
          </div>
        </fieldset>
      );
    case 'multiChoice':
      return isRoutes(question) ? (
        <Routes question={question} errors={errors} dispatch={dispatch} />
      ) : (
        <fieldset
          id={id}
          tabIndex={-1}
          className={form.fieldset}
          aria-describedby={describedBy}
        >
          <legend className={form.legend}>{label}</legend>
          {messages}
          <Checkboxes question={question} dispatch={dispatch} />
        </fieldset>
      );
    case 'boolean':
    case 'choice':
      return (
        <Field id={id} label={marked} hint={hint} error={error}>
          <select
            {...control}
            required={question.required}
            value={question.value ?? ''}
            onChange={(event) => set(event.target.value || null)}
          >
            <option value="">{question.blankLabel}</option>
            {question.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      );
    case 'date':
    case 'number': {
      const number = question.type === 'number';
      return (
        <Field id={id} label={marked} hint={hint} error={error}>
          <input
            {...control}
            type={question.type}
            min={number ? question.min : undefined}
            max={question.max}
            step={number ? (question.integer ? 1 : 'any') : undefined}
            required={question.required}
            value={String(question.value ?? '')}
            onChange={(event) => set(event.target.value || null)}
          />
        </Field>
      );
    }
    default:
      // The Portuguese questionnaire asks no other type.
      return null;
  }
}

// The routes to assess. Their error shows only while none is chosen.
function Routes({
  question,
  errors,
  dispatch,
}: Props & { question: MultiChoice }) {
  const { t } = useTranslation();
  const { id } = question;
  const error = question.value.length ? undefined : errors[id];
  return (
    <fieldset
      id={id}
      className={form.fieldset}
      tabIndex={-1}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className={form.legend}>{question.label} *</legend>
      {error && (
        <p id={`${id}-error`} className={form.error}>
          {t(error)}
        </p>
      )}
      <Checkboxes question={question} dispatch={dispatch} boxId="pt-target" />
    </fieldset>
  );
}

function Checkboxes({
  question: { id, options, value },
  dispatch,
  boxId,
}: {
  question: MultiChoice;
  dispatch: Dispatch;
  /** Boxes that links and tests address are `<boxId>-<option>`. */
  boxId?: string;
}) {
  return (
    <div className={form.checkboxes}>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="checkbox"
            id={boxId && `${boxId}-${option.value}`}
            checked={value.includes(option.value)}
            onChange={(event) =>
              dispatch({
                type: 'set',
                id,
                value: event.target.checked
                  ? [...value, option.value]
                  : value.filter((item) => item !== option.value),
              })
            }
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}
