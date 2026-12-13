'use client';

import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import type { EditAction, Option, Question } from '../../../lib/machine';
import { Field } from '../../simulate/field';
import form from '../../simulate/form.module.css';
import site from '../../site.module.css';

// Renders the questions the New Zealand machine returns
// (lib/new-zealand-machine.ts) as the questionnaire has always shown them,
// and hands every edit back to it as an action.

type Errors = Record<string, TranslationKey>;
type Dispatch = (action: EditAction) => void;
type Value = Extract<EditAction, { type: 'set' }>['value'];

interface Props {
  errors: Errors;
  dispatch: Dispatch;
}

export function NzQuestions({
  questions,
  ...props
}: Props & { questions: Question[] }) {
  return questions.map((question) => (
    <NzQuestion key={question.id} question={question} {...props} />
  ));
}

const describedBy = (id: string, hint?: string, error?: string) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') ||
  undefined;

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

function NzQuestion({
  question,
  errors,
  dispatch,
}: Props & { question: Question }) {
  const { t } = useTranslation();
  const { id, hint } = question;
  const error = errors[id];
  const set = (value: Value) => dispatch({ type: 'set', id, value });
  const described = describedBy(id, hint, error);
  const marked = question.label + (question.required ? ' *' : '');
  const legend = (
    <>
      <legend className={form.legend}>
        {question.label}
        {question.required && ' *'}
      </legend>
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
  // An answer given for another window, with the action that keeps it.
  const windowNotice = question.windowNotice && (
    <>
      <p className={form.hint}>{question.windowNotice}</p>
      <button
        id={`${id}-confirmWindow`}
        type="button"
        onClick={() => dispatch({ type: 'confirmWindow', id })}
      >
        {t('nz.form.confirmWindow')}
      </button>
    </>
  );
  const confirmNone = (none: boolean) =>
    dispatch({ type: 'confirmNone', id, none });
  const noRecords = (
    <button
      type="button"
      className={form.copyRow}
      onClick={() => confirmNone(question.state !== 'none')}
    >
      {t(
        question.state === 'none'
          ? 'nz.form.resetRecords'
          : 'nz.form.noRecords',
      )}
    </button>
  );
  const remove = (row: Question) => (
    <button
      type="button"
      className={form.remove}
      onClick={() => dispatch({ type: 'removeRow', id: row.id })}
    >
      {t('nz.form.remove')} · {row.label}
    </button>
  );
  const props = {
    id,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': described,
  };

  switch (question.type) {
    case 'group':
      return (
        <fieldset className={form.entry}>
          <legend>{question.label}</legend>
          {question.hint && <p className={form.hint}>{question.hint}</p>}
          <NzQuestions
            questions={question.children}
            errors={errors}
            dispatch={dispatch}
          />
        </fieldset>
      );
    case 'list':
      if (question.rowType === 'number')
        return (
          <fieldset
            id={id}
            tabIndex={-1}
            className={form.fieldset}
            aria-invalid={error ? true : undefined}
            aria-describedby={described}
          >
            {legend}
            {question.rows.map((row) => (
              <Field key={row.id} id={row.id} label={row.label}>
                <input
                  id={row.id}
                  type="number"
                  min={0}
                  step="any"
                  value={String(row.type === 'number' ? (row.value ?? '') : '')}
                  onChange={(event) =>
                    dispatch({
                      type: 'set',
                      id: row.id,
                      value: event.target.value,
                    })
                  }
                />
                {remove(row)}
              </Field>
            ))}
            {question.canConfirmNone && question.state === 'none' && (
              <p>{t('nz.form.emptyConfirmed')}</p>
            )}
            {windowNotice}
            <div className={site.actions}>
              <button
                type="button"
                className={site.secondary}
                onClick={() => dispatch({ type: 'addRow', id })}
              >
                {t('nz.form.addValue')} · {question.label}
              </button>
              {question.canConfirmNone && !question.rows.length && noRecords}
            </div>
          </fieldset>
        );
      return (
        <fieldset className={form.fieldset} aria-describedby={described}>
          {legend}
          {question.rows.map((row) => (
            <fieldset key={row.id} className={form.entry}>
              <legend>{row.label}</legend>
              <NzQuestions
                questions={row.type === 'group' ? row.children : []}
                errors={errors}
                dispatch={dispatch}
              />
              {remove(row)}
            </fieldset>
          ))}
          {question.state === 'none' && <p>{t('nz.form.emptyConfirmed')}</p>}
          {windowNotice}
          <div className={site.actions}>
            <button
              type="button"
              className={site.secondary}
              onClick={() => dispatch({ type: 'addRow', id })}
            >
              {t('nz.form.add')} · {question.label}
            </button>
            {question.canConfirmNone && !question.rows.length && noRecords}
          </div>
        </fieldset>
      );
    case 'multiChoice': {
      const toggle = (option: string, checked: boolean) =>
        set(
          checked
            ? [...question.value, option]
            : question.value.filter((value) => value !== option),
        );
      if (question.canConfirmNone)
        return (
          <fieldset
            id={id}
            tabIndex={-1}
            className={form.fieldset}
            aria-describedby={described}
          >
            {legend}
            <div className={form.checkboxes}>
              {question.options.map((option) => (
                <label key={option.value}>
                  <input
                    type="checkbox"
                    id={`${id}-${option.value}`}
                    checked={question.value.includes(option.value)}
                    onChange={(event) =>
                      toggle(option.value, event.target.checked)
                    }
                  />
                  {option.label}
                </label>
              ))}
              <label>
                <input
                  type="checkbox"
                  id={`${id}-none`}
                  checked={question.state === 'none'}
                  onChange={(event) => confirmNone(event.target.checked)}
                />
                {t('nz.form.noneOfThese')}
              </label>
            </div>
          </fieldset>
        );
      // The pathways, under their group headings.
      return (
        <fieldset
          id={id}
          className={form.fieldset}
          tabIndex={-1}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        >
          <legend className={form.legend}>{marked}</legend>
          {error && (
            <p id={`${id}-error`} className={form.error}>
              {t(error)}
            </p>
          )}
          {grouped(question.options).map(({ legend, options }) => (
            <fieldset key={legend} className={form.fieldset}>
              <legend className={form.legend}>{legend}</legend>
              <div className={form.checkboxes}>
                {options.map((option) => (
                  <label key={option.value}>
                    <input
                      type="checkbox"
                      id={`nz-goal-${option.value}`}
                      checked={question.value.includes(option.value)}
                      onChange={(event) =>
                        toggle(option.value, event.target.checked)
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
    case 'set':
      return (
        <fieldset
          id={id}
          tabIndex={-1}
          className={form.fieldset}
          aria-invalid={error ? true : undefined}
          aria-describedby={described}
        >
          {legend}
          {question.children.map((child) => (
            <Field key={child.id} id={child.id} label={child.label}>
              {child.type === 'choice' ? (
                <select
                  id={child.id}
                  value={child.value ?? ''}
                  onChange={(event) =>
                    dispatch({
                      type: 'set',
                      id: child.id,
                      value: event.target.value || null,
                    })
                  }
                >
                  <option value="">{t('nz.form.unknown')}</option>
                  {child.options.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id={child.id}
                  type="number"
                  min={0}
                  step="any"
                  value={String(
                    child.type === 'number' ? (child.value ?? '') : '',
                  )}
                  onChange={(event) =>
                    dispatch({
                      type: 'set',
                      id: child.id,
                      value: event.target.value,
                    })
                  }
                />
              )}
            </Field>
          ))}
          {windowNotice}
        </fieldset>
      );
    case 'boolean':
    case 'choice':
      return (
        <Field id={id} label={marked} hint={hint} error={error}>
          <select
            {...props}
            value={question.value ?? ''}
            onChange={(event) => set(event.target.value || null)}
          >
            <option value="">
              {t(question.required ? 'nz.form.choose' : 'nz.form.unknown')}
            </option>
            {question.options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {windowNotice}
        </Field>
      );
    case 'date':
    case 'number':
    case 'text': {
      // The assessment date keeps its own markup.
      if (id === 'nz-simulationDate' && question.type === 'date')
        return (
          <Field id={id} label={marked} error={error}>
            <input
              id={id}
              type="date"
              value={question.value ?? ''}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? `${id}-error` : undefined}
              onChange={(event) => set(event.target.value)}
              max={question.max}
            />
          </Field>
        );
      const numeric = question.type === 'number';
      const alternative =
        question.type === 'text' ? undefined : question.alternatives?.[0];
      const chosen = !!alternative && question.value === alternative.value;
      return (
        <>
          <Field id={id} label={marked} hint={hint} error={error}>
            <input
              {...props}
              type={question.type}
              min={numeric ? question.min : undefined}
              max={question.type === 'date' ? question.max : undefined}
              step={numeric ? 'any' : undefined}
              disabled={chosen}
              value={chosen ? '' : String(question.value ?? '')}
              onChange={(event) => set(event.target.value)}
            />
            {windowNotice}
          </Field>
          {alternative && (
            <div className={form.checkboxes}>
              <label>
                <input
                  type="checkbox"
                  id={`${id}-alternative`}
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
  }
}
