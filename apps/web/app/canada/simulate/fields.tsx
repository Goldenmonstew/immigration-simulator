'use client';

import { Fragment } from 'react';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import type { EditAction, Option, Question } from '../../../lib/machine';
import { Field } from '../../simulate/field';
import form from '../../simulate/form.module.css';
import site from '../../site.module.css';

// Renders the questions the Canada machine returns (lib/canada-machine.ts)
// and hands every edit back to it as an action.

type Errors = Record<string, TranslationKey>;
type Dispatch = (action: EditAction) => void;

/** The words around the questions; a page can bring its own. */
export interface MachineTexts {
  choose: TranslationKey;
  unknown: TranslationKey;
  add: TranslationKey;
  remove: TranslationKey;
  noRecords: TranslationKey;
  resetRecords: TranslationKey;
  emptyConfirmed: TranslationKey;
}

const canadaTexts: MachineTexts = {
  choose: 'form.choose',
  unknown: 'form.unknown',
  add: 'ca.form.add',
  remove: 'ca.form.remove',
  noRecords: 'ca.form.noRecords',
  resetRecords: 'ca.form.resetRecords',
  emptyConfirmed: 'ca.form.emptyConfirmed',
};

interface Props {
  errors: Errors;
  dispatch: Dispatch;
  texts?: MachineTexts;
}

export function MachineQuestions({
  questions,
  ...props
}: Props & { questions: Question[] }) {
  return questions.map((question) => (
    <MachineQuestion key={question.id} question={question} {...props} />
  ));
}

const shownLabel = (question: Question) =>
  question.label + (question.required ? ' *' : '');

function inputProps(id: string, errors: Errors, hint?: boolean) {
  return {
    id,
    'aria-invalid': errors[id] ? (true as const) : undefined,
    'aria-describedby':
      [hint && `${id}-hint`, errors[id] && `${id}-error`]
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
  texts = canadaTexts,
  set,
}: {
  id: string;
  label: string;
  hint?: string;
  value?: string;
  options: Option[];
  required?: boolean;
  errors: Errors;
  texts?: MachineTexts;
  set: (value: string | null) => void;
}) {
  const { t } = useTranslation();
  return (
    <Field id={id} label={label} hint={hint} error={errors[id]}>
      <select
        {...inputProps(id, errors, !!hint)}
        required={required}
        value={value ?? ''}
        onChange={(event) => set(event.target.value || null)}
      >
        <option value="">{t(required ? texts.choose : texts.unknown)}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </Field>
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

// Existing links and tests address the route boxes as ca-goal-<route> and
// jp-route-<group>-<route>.
const checkboxId = (id: string, value: string) =>
  `${id === 'ca-goals' ? 'ca-goal' : id === 'jp-routes' ? 'jp-route' : id}-${value}`;

function Remove({
  label,
  texts = canadaTexts,
  onClick,
}: {
  label: string;
  texts?: MachineTexts;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  return (
    <button type="button" className={form.remove} onClick={onClick}>
      {t(texts.remove)} · {label}
    </button>
  );
}

function MachineQuestion({
  question,
  errors,
  dispatch,
  texts = canadaTexts,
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
          texts={texts}
          set={set}
        />
      );
    case 'multiChoice': {
      const toggle = (option: Option, checked: boolean) =>
        set(
          checked
            ? [...question.value, option.value]
            : question.value.filter((value) => value !== option.value),
        );
      const box = (option: Option) => (
        <label key={option.value}>
          <input
            type="checkbox"
            id={checkboxId(id, option.value)}
            checked={question.value.includes(option.value)}
            onChange={(event) => toggle(option, event.target.checked)}
          />
          {option.label}
        </label>
      );
      // A single box needs no legend: its own label names it.
      if (question.options.length === 1 && !question.options[0].group)
        return (
          <div className={form.checkboxes}>{box(question.options[0])}</div>
        );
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
          {grouped(question.options).map(({ legend, options }, index) => {
            if (question.compact && legend)
              return (
                <fieldset key={legend} className={form.subFieldset}>
                  <legend className={form.subLegend}>{legend}</legend>
                  <div
                    className={
                      options.length > 1
                        ? `${form.checkboxes} ${form.checkboxColumns}`
                        : form.checkboxes
                    }
                  >
                    {options.map(box)}
                  </div>
                </fieldset>
              );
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
    case 'text':
    case 'number': {
      const numeric = question.type === 'number';
      const { alternative, copy } = question;
      return (
        <>
          <Field id={id} label={label} hint={question.hint} error={errors[id]}>
            <input
              {...inputProps(id, errors, !!question.hint)}
              type={question.type}
              min={numeric ? question.min : undefined}
              max={question.type === 'text' ? undefined : question.max}
              step={numeric ? (question.integer ? 1 : 'any') : undefined}
              required={question.required && !alternative?.chosen}
              disabled={alternative?.chosen}
              value={String(question.value ?? '')}
              onChange={(event) => set(event.target.value)}
            />
          </Field>
          {alternative && (
            <div className={form.checkboxes}>
              <label>
                <input
                  type="checkbox"
                  checked={alternative.chosen}
                  onChange={(event) =>
                    set(event.target.checked ? alternative.value : null)
                  }
                />
                {alternative.label}
              </label>
            </div>
          )}
          {copy && (
            <button
              type="button"
              className={form.copyRow}
              onClick={() => set(copy.value)}
            >
              {copy.label}
            </button>
          )}
        </>
      );
    }
    case 'set':
      return (
        <fieldset
          id={id}
          className={form.fieldset}
          tabIndex={-1}
          aria-invalid={errors[id] ? true : undefined}
          aria-describedby={errors[id] ? `${id}-error` : undefined}
        >
          <legend className={form.legend}>{label}</legend>
          {question.hint && <p className={form.hint}>{question.hint}</p>}
          {errors[id] && (
            <p id={`${id}-error`} className={form.error}>
              {t(errors[id])}
            </p>
          )}
          <MachineQuestions
            questions={question.children}
            errors={errors}
            dispatch={dispatch}
            texts={texts}
          />
        </fieldset>
      );
    case 'group':
      return (
        <fieldset className={form.entry}>
          <legend>{label}</legend>
          {question.options && (
            <Choice
              id={id}
              label={label}
              value={question.value}
              options={question.options}
              errors={errors}
              texts={texts}
              set={(option) => dispatch({ type: 'switchGroup', id, option })}
            />
          )}
          {question.hint && <p className={form.hint}>{question.hint}</p>}
          <MachineQuestions
            questions={question.children}
            errors={errors}
            dispatch={dispatch}
            texts={texts}
          />
        </fieldset>
      );
    case 'list':
      return (
        <fieldset className={form.fieldset}>
          <legend className={form.legend}>{label}</legend>
          {question.rows.map((row) => {
            const remove = () => dispatch({ type: 'removeRow', id: row.id });
            return row.type === 'group' ? (
              <fieldset key={row.id} className={form.entry}>
                <legend>{row.label}</legend>
                <MachineQuestions
                  questions={row.children}
                  errors={errors}
                  dispatch={dispatch}
                  texts={texts}
                />
                <Remove label={row.label} texts={texts} onClick={remove} />
              </fieldset>
            ) : (
              <div key={row.id}>
                <MachineQuestion
                  question={row}
                  errors={errors}
                  dispatch={dispatch}
                  texts={texts}
                />
                <Remove label={row.label} texts={texts} onClick={remove} />
              </div>
            );
          })}
          {question.state === 'none' && question.canConfirmNone && (
            <p>{t(texts.emptyConfirmed)}</p>
          )}
          <div className={site.actions}>
            <button
              type="button"
              className={site.secondary}
              onClick={() => dispatch({ type: 'addRow', id })}
            >
              {t(texts.add)} · {label}
            </button>
            {!question.rows.length && question.canConfirmNone && (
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
                    ? texts.resetRecords
                    : texts.noRecords,
                )}
              </button>
            )}
          </div>
        </fieldset>
      );
    case 'note':
      return <p>{question.label}</p>;
  }
}
