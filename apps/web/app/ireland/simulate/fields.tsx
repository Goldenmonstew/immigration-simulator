'use client';

import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import type { EditAction, Option, Question } from '../../../lib/machine';
import { Field } from '../../simulate/field';
import form from '../../simulate/form.module.css';
import site from '../../site.module.css';

// Renders the questions the Ireland machine returns (lib/ireland-machine.ts)
// and hands every edit back to it as an action.

type Errors = Record<string, TranslationKey>;
type Dispatch = (action: EditAction) => void;

interface Props {
  errors: Errors;
  dispatch: Dispatch;
}

export function IrelandQuestions({
  questions,
  ...props
}: Props & { questions: Question[] }) {
  return questions.map((question) =>
    question.id === 'ie-pathways' && question.type === 'multiChoice' ? (
      <Pathways key={question.id} question={question} {...props} />
    ) : (
      <IrelandQuestion key={question.id} question={question} {...props} />
    ),
  );
}

const shownLabel = (question: Question) =>
  question.label + (question.required ? ' *' : '');

function ErrorText({ id, errors }: { id: string; errors: Errors }) {
  const { t } = useTranslation();
  return (
    errors[id] && (
      <p id={`${id}-error`} className={form.error}>
        {t(errors[id])}
      </p>
    )
  );
}

// Options under their group headings, in order.
function grouped(options: Option[]) {
  const groups: { legend: string; options: Option[] }[] = [];
  for (const option of options) {
    const last = groups.at(-1);
    if (last && last.legend === option.group) last.options.push(option);
    else groups.push({ legend: option.group ?? '', options: [option] });
  }
  return groups;
}

// Existing links and tests address the pathway boxes as ie-pathway-<id>.
function Pathways({
  question,
  errors,
  dispatch,
}: Props & { question: Extract<Question, { type: 'multiChoice' }> }) {
  const { id, value } = question;
  return (
    <fieldset
      id={id}
      className={form.fieldset}
      tabIndex={-1}
      aria-invalid={errors[id] ? true : undefined}
      aria-describedby={errors[id] ? `${id}-error` : undefined}
    >
      <legend className={form.legend}>{shownLabel(question)}</legend>
      <ErrorText id={id} errors={errors} />
      {grouped(question.options).map(({ legend, options }) => (
        <fieldset key={legend} className={form.fieldset}>
          <legend className={form.legend}>{legend}</legend>
          <div className={form.checkboxes}>
            {options.map((option) => (
              <label key={option.value}>
                <input
                  type="checkbox"
                  id={`ie-pathway-${option.value}`}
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
        </fieldset>
      ))}
    </fieldset>
  );
}

// Lists and multiple choices start unanswered; "none" is confirmed apart.
function ListActions({
  question,
  dispatch,
  add,
}: {
  question: Question;
  dispatch: Dispatch;
  add?: string;
}) {
  const { t } = useTranslation();
  const { id, state } = question;
  // Only a question that takes "none" offers it.
  const empty =
    question.type === 'list'
      ? question.canConfirmNone && !question.rows.length
      : question.type === 'multiChoice' &&
        !!question.canConfirmNone &&
        !question.value.length;
  return (
    <>
      {state === 'none' && <p>{t('ie.form.noneConfirmed')}</p>}
      <div className={site.actions}>
        {add && (
          <button
            type="button"
            className={site.secondary}
            onClick={() => dispatch({ type: 'addRow', id })}
          >
            {t('ie.form.add')} · {add}
          </button>
        )}
        {empty && (
          <button
            type="button"
            className={form.copyRow}
            onClick={() =>
              dispatch({ type: 'confirmNone', id, none: state !== 'none' })
            }
          >
            {t(state === 'none' ? 'ie.form.resetNone' : 'ie.form.confirmNone')}
          </button>
        )}
      </div>
    </>
  );
}

function Remove({ id, dispatch }: { id: string; dispatch: Dispatch }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className={form.remove}
      onClick={() => dispatch({ type: 'removeRow', id })}
    >
      {t('ie.form.remove')}
    </button>
  );
}

function IrelandQuestion({
  question,
  errors,
  dispatch,
}: Props & { question: Question }) {
  const { t } = useTranslation();
  const { id, hint } = question;
  const label = shownLabel(question);
  const set = (value: string | readonly string[] | null) =>
    dispatch({ type: 'set', id, value });
  const legend = (
    <>
      <legend className={form.legend}>{label}</legend>
      {hint && <p className={form.hint}>{hint}</p>}
      <ErrorText id={id} errors={errors} />
    </>
  );
  const fieldsetProps = {
    id,
    tabIndex: -1,
    'aria-describedby': errors[id] ? `${id}-error` : undefined,
  };
  const inputProps = {
    id,
    'aria-invalid': errors[id] ? (true as const) : undefined,
    'aria-describedby':
      [hint && `${id}-hint`, errors[id] && `${id}-error`]
        .filter(Boolean)
        .join(' ') || undefined,
    required: question.required || undefined,
  };
  switch (question.type) {
    case 'group':
      return (
        <fieldset className={form.entry} {...fieldsetProps}>
          {legend}
          {question.requiredHint && (
            <p className={form.hint}>{question.requiredHint}</p>
          )}
          <IrelandQuestions
            questions={question.children}
            errors={errors}
            dispatch={dispatch}
          />
        </fieldset>
      );
    case 'list':
      return (
        <fieldset className={form.fieldset} {...fieldsetProps}>
          {legend}
          {question.rows.map((row) => {
            if (row.type !== 'group') {
              const value =
                row.type === 'date' || row.type === 'number'
                  ? row.value
                  : undefined;
              return (
                <div key={row.id} className={form.entry}>
                  <Field id={row.id} label={row.label} error={errors[row.id]}>
                    <input
                      id={row.id}
                      type={row.type === 'date' ? 'date' : 'number'}
                      min={row.type === 'number' ? row.min : undefined}
                      max={row.type === 'date' ? row.max : undefined}
                      step={row.type === 'number' ? 'any' : undefined}
                      value={String(value ?? '')}
                      aria-invalid={errors[row.id] ? true : undefined}
                      aria-describedby={
                        errors[row.id] ? `${row.id}-error` : undefined
                      }
                      onChange={(event) =>
                        dispatch({
                          type: 'set',
                          id: row.id,
                          value: event.target.value,
                        })
                      }
                    />
                  </Field>
                  <Remove id={row.id} dispatch={dispatch} />
                </div>
              );
            }
            return (
              <fieldset key={row.id} className={form.entry}>
                <legend>{row.label}</legend>
                <IrelandQuestions
                  questions={row.children}
                  errors={errors}
                  dispatch={dispatch}
                />
                <Remove id={row.id} dispatch={dispatch} />
              </fieldset>
            );
          })}
          <ListActions
            question={question}
            dispatch={dispatch}
            add={question.label}
          />
        </fieldset>
      );
    case 'multiChoice':
      return (
        <fieldset className={form.fieldset} {...fieldsetProps}>
          {legend}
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
          <ListActions question={question} dispatch={dispatch} />
        </fieldset>
      );
    case 'boolean':
    case 'choice':
      return (
        <Field id={id} label={label} hint={hint} error={errors[id]}>
          <select
            {...inputProps}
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
    case 'datetime':
    case 'number': {
      const none = question.state === 'none';
      // The date and time input shows the UTC time without its zone.
      const datetime = question.type === 'datetime';
      return (
        <>
          <Field id={id} label={label} hint={hint} error={errors[id]}>
            <input
              {...inputProps}
              disabled={none || undefined}
              type={
                question.type === 'number'
                  ? 'number'
                  : datetime
                    ? 'datetime-local'
                    : 'date'
              }
              min={question.type === 'number' ? question.min : undefined}
              max={
                question.type === 'number'
                  ? question.max
                  : question.max.replace(/Z$/, '')
              }
              step={
                question.type === 'number'
                  ? question.integer
                    ? 1
                    : 'any'
                  : undefined
              }
              value={
                question.value === undefined
                  ? ''
                  : String(question.value).replace(/Z$/, '')
              }
              onChange={(event) => {
                const input = event.target.value;
                set(
                  datetime && input ? `${input.slice(0, 16)}Z` : input || null,
                );
              }}
            />
          </Field>
          {question.type === 'date' && question.canConfirmNone && (
            <div className={form.checkboxes}>
              <label>
                <input
                  type="checkbox"
                  checked={none}
                  onChange={(event) =>
                    dispatch({
                      type: 'confirmNone',
                      id,
                      none: event.target.checked,
                    })
                  }
                />
                {t('ie.form.noDependentResidence')}
              </label>
            </div>
          )}
        </>
      );
    }
    case 'text':
    case 'set':
      // The Irish questionnaire asks neither.
      return null;
  }
}
