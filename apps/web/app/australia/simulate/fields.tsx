'use client';

import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import type { EditAction, Option, Question } from '../../../lib/machine';
import { Field } from '../../simulate/field';
import form from '../../simulate/form.module.css';
import site from '../../site.module.css';

// Renders the questions the Australia machine returns
// (lib/australia-machine.ts) by their standard types and hands every edit
// back to it as an action.

type Errors = Record<string, TranslationKey>;
type Dispatch = (action: EditAction) => void;

interface Props {
  errors: Errors;
  dispatch: Dispatch;
  /** Inside a group: a group here is a sub-section of it. */
  nested?: boolean;
}

export function AustraliaQuestions({
  questions,
  ...props
}: Props & { questions: Question[] }) {
  return questions.map((question) => (
    <AustraliaQuestion key={question.id} question={question} {...props} />
  ));
}

const shownLabel = (question: Question) =>
  question.label + (question.required ? ' *' : '');

// A set's entries are described by the set's own error.
function inputProps(
  id: string,
  errors: Errors,
  hint?: boolean,
  errorId: string = id,
) {
  return {
    id,
    'aria-invalid': errors[errorId] ? (true as const) : undefined,
    'aria-describedby':
      [hint && `${id}-hint`, errors[errorId] && `${errorId}-error`]
        .filter(Boolean)
        .join(' ') || undefined,
  };
}

function Choice({
  id,
  label,
  hint,
  value,
  options,
  required,
  errors,
  set,
}: {
  id: string;
  label: string;
  hint?: string;
  value?: string;
  options: Option[];
  required?: boolean;
  errors: Errors;
  set: (value: string | null) => void;
}) {
  const { t } = useTranslation();
  // An option valued '' names the blank answer.
  const blank = options.find((option) => option.value === '');
  return (
    <Field id={id} label={label} hint={hint} error={errors[id]}>
      <select
        {...inputProps(id, errors, !!hint)}
        required={required}
        value={value ?? ''}
        onChange={(event) => set(event.target.value || null)}
      >
        <option value="">
          {blank?.label ?? t(required ? 'au.form.choose' : 'au.form.unknown')}
        </option>
        {options
          .filter((option) => option !== blank)
          .map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
      </select>
    </Field>
  );
}

function Input({
  question,
  errors,
  dispatch,
  label = shownLabel(question),
  errorId,
}: Props & {
  question: Extract<Question, { type: 'date' | 'text' | 'number' }>;
  label?: string;
  errorId?: string;
}) {
  const { id } = question;
  const numeric = question.type === 'number';
  // An alternative answer takes the place of the date.
  const alternative =
    question.type === 'date' &&
    question.alternatives?.some((item) => item.value === question.value);
  return (
    <Field
      id={id}
      label={label}
      hint={question.hint}
      error={errorId ? undefined : errors[id]}
    >
      <input
        {...inputProps(id, errors, !!question.hint, errorId)}
        type={question.type}
        min={numeric ? question.min : undefined}
        max={question.type === 'text' ? undefined : question.max}
        step={numeric ? (question.integer ? 1 : 'any') : undefined}
        // An alternative answers a required date too.
        required={
          question.required &&
          !(question.type === 'date' && question.alternatives)
        }
        disabled={alternative || undefined}
        value={alternative ? '' : String(question.value ?? '')}
        onChange={(event) =>
          dispatch({ type: 'set', id, value: event.target.value })
        }
      />
    </Field>
  );
}

function Remove({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button type="button" className={form.remove} onClick={onClick}>
      {t('au.form.remove')}
    </button>
  );
}

// "Confirm none" for an empty list or group, or undo it.
function ConfirmNone({
  question,
  dispatch,
}: {
  question: Question;
  dispatch: Dispatch;
}) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className={form.copyRow}
      onClick={() =>
        dispatch({
          type: 'confirmNone',
          id: question.id,
          none: question.state !== 'none',
        })
      }
    >
      {t(
        question.state === 'none'
          ? 'au.form.resetRecords'
          : 'au.form.noRecords',
      )}
    </button>
  );
}

function AustraliaQuestion({
  question,
  errors,
  dispatch,
  nested,
}: Props & { question: Question }) {
  const { t } = useTranslation();
  const { id } = question;
  const label = shownLabel(question);
  const set = (value: string | readonly string[] | null) =>
    dispatch({ type: 'set', id, value });
  switch (question.type) {
    case 'boolean':
    case 'choice':
      return (
        <Choice
          id={id}
          label={label}
          hint={question.hint}
          value={question.value}
          options={question.options}
          required={question.required}
          errors={errors}
          set={set}
        />
      );
    case 'multiChoice':
      return (
        <fieldset
          id={id}
          className={form.fieldset}
          tabIndex={-1}
          aria-invalid={errors[id] ? true : undefined}
          aria-describedby={errors[id] ? `${id}-error` : undefined}
        >
          <legend className={form.legend}>{label}</legend>
          {errors[id] && (
            <p id={`${id}-error`} className={form.error}>
              {t(errors[id])}
            </p>
          )}
          <div className={form.checkboxes}>
            {question.options.map((option) => (
              <label key={option.value}>
                <input
                  type="checkbox"
                  id={`${id}-${option.value}`}
                  checked={question.value.includes(option.value)}
                  onChange={(event) =>
                    set(
                      event.target.checked
                        ? [...question.value, option.value]
                        : question.value.filter(
                            (value) => value !== option.value,
                          ),
                    )
                  }
                />
                {option.label}
              </label>
            ))}
          </div>
        </fieldset>
      );
    case 'date':
      if (question.alternatives)
        return (
          <fieldset className={form.entry}>
            <legend>{label}</legend>
            <Input
              question={question}
              errors={errors}
              dispatch={dispatch}
              label={t('au.form.dateInput')}
            />
            <div className={form.checkboxes}>
              {question.alternatives.map((option) => (
                <label key={option.value}>
                  <input
                    type="checkbox"
                    checked={question.value === option.value}
                    onChange={(event) =>
                      set(event.target.checked ? option.value : null)
                    }
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>
        );
      return <Input question={question} errors={errors} dispatch={dispatch} />;
    case 'text':
    case 'number':
      return <Input question={question} errors={errors} dispatch={dispatch} />;
    case 'set':
      // The fieldset takes focus when the shell jumps to this error.
      return (
        <fieldset
          id={id}
          tabIndex={-1}
          className={form.entry}
          aria-describedby={errors[id] ? `${id}-error` : undefined}
        >
          <legend>{label}</legend>
          {question.hint && <p className={form.hint}>{question.hint}</p>}
          {errors[id] && (
            <p id={`${id}-error`} className={form.error}>
              {t(errors[id])}
            </p>
          )}
          {question.children.map((child) =>
            child.type === 'number' ? (
              <Input
                key={child.id}
                question={child}
                errors={errors}
                dispatch={dispatch}
                errorId={errors[child.id] ? child.id : id}
              />
            ) : (
              <AustraliaQuestion
                key={child.id}
                question={child}
                errors={errors}
                dispatch={dispatch}
              />
            ),
          )}
        </fieldset>
      );
    case 'group':
      return (
        <fieldset
          className={nested ? form.subFieldset : form.entry}
          aria-describedby={
            question.hint && !question.options ? `${id}-hint` : undefined
          }
        >
          <legend className={nested ? form.subLegend : undefined}>
            {question.label}
          </legend>
          {question.options ? (
            <Choice
              id={id}
              label={label}
              hint={question.hint}
              value={question.value}
              options={question.options}
              errors={errors}
              set={(option) => dispatch({ type: 'switchGroup', id, option })}
            />
          ) : (
            question.hint && (
              <p id={`${id}-hint`} className={form.hint}>
                {question.hint}
              </p>
            )
          )}
          {question.canConfirmNone && question.state !== 'answered' && (
            <div className={site.actions}>
              <ConfirmNone question={question} dispatch={dispatch} />
            </div>
          )}
          {question.state === 'none' && <p>{t('au.form.emptyConfirmed')}</p>}
          <AustraliaQuestions
            questions={question.children}
            errors={errors}
            dispatch={dispatch}
            nested
          />
        </fieldset>
      );
    case 'list':
      return (
        <fieldset className={form.fieldset}>
          <legend className={form.legend}>{question.label}</legend>
          {question.hint && <p className={form.hint}>{question.hint}</p>}
          {question.rows.map((row) => {
            const remove = () => dispatch({ type: 'removeRow', id: row.id });
            return row.type === 'group' ? (
              <fieldset key={row.id} className={form.entry}>
                <legend>{row.label}</legend>
                <AustraliaQuestions
                  questions={row.children}
                  errors={errors}
                  dispatch={dispatch}
                />
                <Remove onClick={remove} />
              </fieldset>
            ) : (
              <div key={row.id} className={form.entry}>
                <AustraliaQuestion
                  question={row}
                  errors={errors}
                  dispatch={dispatch}
                />
                <Remove onClick={remove} />
              </div>
            );
          })}
          {question.state === 'none' && <p>{t('au.form.emptyConfirmed')}</p>}
          <div className={site.actions}>
            <button
              type="button"
              className={site.secondary}
              onClick={() => dispatch({ type: 'addRow', id })}
            >
              {t('au.form.add')} · {question.label}
            </button>
            {!question.rows.length && question.canConfirmNone && (
              <ConfirmNone question={question} dispatch={dispatch} />
            )}
          </div>
        </fieldset>
      );
  }
}
