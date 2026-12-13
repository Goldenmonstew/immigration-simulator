'use client';

import { Fragment } from 'react';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import type { EditAction, Option, Question } from '../../../lib/machine';
import { Field } from '../../simulate/field';
import form from '../../simulate/form.module.css';
import site from '../../site.module.css';

// Renders the questions the Germany machine returns
// (lib/germany-machine.ts) and hands every edit back to it as an action.

type Errors = Record<string, TranslationKey>;
type Dispatch = (action: EditAction) => void;

interface Props {
  errors: Errors;
  dispatch: Dispatch;
}

export function GermanyQuestions({
  questions,
  ...props
}: Props & { questions: Question[] }) {
  return questions.map((question) => (
    <GermanyQuestion key={question.id} question={question} {...props} />
  ));
}

// A whole group or list is announced and focused on its fieldset.
function fieldsetProps(id: string, error?: TranslationKey) {
  return {
    id,
    tabIndex: -1,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
  };
}

function Message({ id, error }: { id: string; error?: TranslationKey }) {
  const { t } = useTranslation();
  return (
    error && (
      <p id={`${id}-error`} className={form.error}>
        {t(error)}
      </p>
    )
  );
}

function Remove({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <button type="button" className={form.remove} onClick={onClick}>
      {t('de.form.remove')}
    </button>
  );
}

// Options under their group headings, in order.
function grouped(options: Option[]) {
  const groups: { legend?: string; options: Option[] }[] = [];
  for (const option of options) {
    const last = groups.at(-1);
    if (last && last.legend === option.group) last.options.push(option);
    else groups.push({ legend: option.group, options: [option] });
  }
  return groups;
}

// Existing links and tests address the route boxes as de-route-<route>.
const checkboxId = (id: string, value: string) =>
  `${id === 'de-routes' ? 'de-route' : id}-${value}`;

function GermanyQuestion({
  question,
  errors,
  dispatch,
}: Props & { question: Question }) {
  const { t } = useTranslation();
  const { id } = question;
  const error = errors[id];
  const label = question.label + (question.required ? ' *' : '');
  const set = (value: string | readonly string[] | null) =>
    dispatch({ type: 'set', id, value });
  const inputProps = {
    id,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby':
      [question.hint && `${id}-hint`, error && `${id}-error`]
        .filter(Boolean)
        .join(' ') || undefined,
  };
  switch (question.type) {
    case 'boolean':
    case 'choice':
      return (
        <Field id={id} label={label} hint={question.hint} error={error}>
          <select
            {...inputProps}
            required={question.required}
            value={question.value ?? ''}
            onChange={(event) => set(event.target.value || null)}
          >
            <option value="">
              {t(question.required ? 'de.form.choose' : 'de.form.unknown')}
            </option>
            {question.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      );
    case 'multiChoice': {
      // A route error from the last check shows only while none is chosen.
      const shown = question.value.length ? undefined : error;
      return (
        <fieldset className={form.fieldset} {...fieldsetProps(id, shown)}>
          <legend className={form.legend}>{label}</legend>
          <Message id={id} error={shown} />
          {grouped(question.options).map(({ legend, options }, index) => {
            const boxes = (
              <div className={form.checkboxes}>
                {options.map((option) => (
                  <label key={option.value}>
                    <input
                      type="checkbox"
                      id={checkboxId(id, option.value)}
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
            );
            return legend ? (
              <fieldset key={legend} className={form.fieldset}>
                <legend className={form.legend}>{legend}</legend>
                {boxes}
              </fieldset>
            ) : (
              <Fragment key={index}>{boxes}</Fragment>
            );
          })}
        </fieldset>
      );
    }
    case 'date':
    case 'month':
    case 'text':
    case 'number': {
      const numeric = question.type === 'number';
      // Germany's nullable dates offer one answer in place of a date.
      const alternative =
        question.type === 'date' ? question.alternatives?.[0] : undefined;
      const chosen = !!alternative && question.value === alternative.value;
      return (
        <>
          <Field id={id} label={label} hint={question.hint} error={error}>
            <input
              {...inputProps}
              type={
                numeric ? 'number' : question.type === 'date' ? 'date' : 'text'
              }
              placeholder={question.type === 'month' ? 'YYYY-MM' : undefined}
              min={numeric ? question.min : undefined}
              max={question.type === 'date' ? question.max : undefined}
              step={numeric ? (question.integer ? 1 : 'any') : undefined}
              required={question.required && !chosen}
              disabled={chosen}
              value={chosen ? '' : String(question.value ?? '')}
              onChange={(event) => set(event.target.value)}
            />
          </Field>
          {alternative && (
            <div className={form.checkboxes}>
              <label>
                <input
                  type="checkbox"
                  checked={chosen}
                  onChange={(event) =>
                    set(event.target.checked ? alternative.value : null)
                  }
                />
                {alternative.label}
              </label>
            </div>
          )}
        </>
      );
    }
    case 'group':
      return (
        <fieldset className={form.entry} {...fieldsetProps(id, error)}>
          <legend>{question.label}</legend>
          <Message id={id} error={error} />
          {question.hint && <p className={form.hint}>{question.hint}</p>}
          <GermanyQuestions
            questions={question.children}
            errors={errors}
            dispatch={dispatch}
          />
        </fieldset>
      );
    case 'list':
      return (
        <fieldset className={form.fieldset} {...fieldsetProps(id, error)}>
          <legend className={form.legend}>
            {question.label}
            {question.required && ' *'}
          </legend>
          {question.hint && <p className={form.hint}>{question.hint}</p>}
          <Message id={id} error={error} />
          {question.rows.map((row, index) => {
            const remove = () => dispatch({ type: 'removeRow', id: row.id });
            return row.type === 'group' ? (
              <fieldset key={row.id} className={form.entry}>
                <legend>
                  {question.label} {index + 1}
                </legend>
                <GermanyQuestions
                  questions={row.children}
                  errors={errors}
                  dispatch={dispatch}
                />
                <Remove onClick={remove} />
              </fieldset>
            ) : (
              <div key={row.id} className={form.entry}>
                <Row row={row} error={error} listId={id} dispatch={dispatch} />
                <Remove onClick={remove} />
              </div>
            );
          })}
          {question.state === 'none' && <p>{t('de.form.emptyConfirmed')}</p>}
          <div className={site.actions}>
            <button
              type="button"
              className={site.secondary}
              onClick={() => dispatch({ type: 'addRow', id })}
            >
              {t('de.form.add')} · {question.label}
            </button>
            {!question.rows.length &&
              (question.canConfirmNone || question.state === 'none') && (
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
                      ? 'de.form.resetRecords'
                      : 'de.form.noRecords',
                  )}
                </button>
              )}
          </div>
        </fieldset>
      );
  }
}

// A row of choices or numbers; the list's error is announced on each row.
function Row({
  row,
  error,
  listId,
  dispatch,
}: {
  row: Question;
  error?: TranslationKey;
  listId: string;
  dispatch: Dispatch;
}) {
  const set = (value: string | null) =>
    dispatch({ type: 'set', id: row.id, value });
  const described = error ? `${listId}-error` : undefined;
  if (row.type === 'choice')
    return (
      <Field id={row.id} label={row.label}>
        <select
          id={row.id}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
          value={row.value}
          onChange={(event) => set(event.target.value)}
        >
          {row.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
    );
  if (row.type !== 'number') return null;
  const invalid =
    typeof row.value !== 'number' ||
    row.value < 0 ||
    (row.integer && !Number.isSafeInteger(row.value));
  return (
    <Field id={row.id} label={row.label}>
      <input
        id={row.id}
        aria-invalid={error && invalid ? true : undefined}
        aria-describedby={described}
        type="number"
        min={row.min}
        step={row.integer ? 1 : 'any'}
        value={row.value === undefined ? '' : String(row.value)}
        onChange={(event) => set(event.target.value)}
      />
    </Field>
  );
}
