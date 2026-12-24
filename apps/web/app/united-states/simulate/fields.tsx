'use client';

import { useState } from 'react';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import { MAX_DATE } from '../../../lib/dates';
import type { EditAction, Question } from '../../../lib/machine';
import { usMonth } from '../../../lib/united-states-draft';
import { Field } from '../../simulate/field';
import form from '../../simulate/form.module.css';
import site from '../../site.module.css';

// Renders the questions the United States machine returns
// (lib/united-states-machine.ts) and hands every edit back to it as an
// action.

type Errors = Record<string, TranslationKey>;
type Dispatch = (action: EditAction) => void;

interface Props {
  errors: Errors;
  dispatch: Dispatch;
}

export function UnitedStatesQuestions({
  questions,
  ...props
}: Props & { questions: Question[] }) {
  return questions.map((question) => (
    <UnitedStatesQuestion key={question.id} question={question} {...props} />
  ));
}

function UnitedStatesQuestion({
  question,
  errors,
  dispatch,
}: Props & { question: Question }) {
  const { t } = useTranslation();
  // A browser without month inputs shows a month question as a text box.
  // What is typed there stays in the field; the answer is the month once it
  // is whole, and unanswered until then.
  const [typedMonth, setTypedMonth] = useState<string>();
  // "Enter a date" or "Enter a number" chosen before anything is entered.
  const [entering, setEntering] = useState(false);
  const { id, hint } = question;
  const label = question.label + (question.required ? ' *' : '');
  const set = (value: string | null) => dispatch({ type: 'set', id, value });
  const typing =
    question.type === 'month' && question.value === undefined
      ? typedMonth
      : undefined;
  // The field's error, shown beside it and announced with its control. A
  // month left as partial text still notes the format when submitted
  // unanswered; any other message comes first.
  const error =
    typing !== undefined &&
    (errors[id] === undefined || errors[id] === 'us.error.required')
      ? 'us.error.monthFormat'
      : errors[id];
  const describedBy =
    [hint && id + '-hint', error && id + '-error'].filter(Boolean).join(' ') ||
    undefined;
  const control = {
    id,
    'aria-invalid': error ? (true as const) : undefined,
    'aria-describedby': describedBy,
  };

  if (question.type === 'group' || question.type === 'list') {
    const group = question.type === 'group';
    return (
      <fieldset
        id={id}
        tabIndex={-1}
        className={group ? form.entry : form.fieldset}
        aria-describedby={describedBy}
      >
        <legend className={group ? undefined : form.legend}>{label}</legend>
        {hint && (
          <p id={id + '-hint'} className={form.hint}>
            {hint}
          </p>
        )}
        {errors[id] && (
          <p id={id + '-error'} className={form.error}>
            {t(errors[id])}
          </p>
        )}
        {group ? (
          <GroupAnswers
            question={question}
            errors={errors}
            dispatch={dispatch}
          />
        ) : (
          <Rows question={question} errors={errors} dispatch={dispatch} />
        )}
      </fieldset>
    );
  }

  // The pathways, each with its description.
  if (
    question.type === 'choice' &&
    question.options.some(({ description }) => description)
  )
    return (
      <fieldset
        id={id}
        tabIndex={-1}
        className={`${form.fieldset} ${errors[id] ? form.invalid : ''}`}
        aria-invalid={errors[id] ? true : undefined}
        aria-describedby={describedBy}
      >
        <legend className={form.legend}>{label}</legend>
        {hint && (
          <p id={id + '-hint'} className={form.hint}>
            {hint}
          </p>
        )}
        {errors[id] && (
          <p id={id + '-error'} className={form.error}>
            {t(errors[id])}
          </p>
        )}
        <div className={form.checkboxes}>
          {question.options.map((option) => (
            <label key={option.value}>
              <input
                type="radio"
                id={id + '-' + option.value}
                name={id}
                checked={question.value === option.value}
                onChange={() => set(option.value)}
              />
              <span>
                {option.label}
                <span className={site.muted}> {option.description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    );

  if (question.type === 'boolean' || question.type === 'choice')
    return (
      <Field id={id} label={label} hint={hint} error={errors[id]}>
        <select
          {...control}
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

  if (
    question.type !== 'date' &&
    question.type !== 'number' &&
    question.type !== 'month' &&
    question.type !== 'text'
  )
    return null;
  const isNumber = question.type === 'number';
  const alternatives = 'alternatives' in question ? question.alternatives : [];
  const alternative = alternatives?.find(
    (option) => option.value === question.value,
  )?.value;
  const input = (
    <input
      {...control}
      type={question.type}
      min={isNumber ? question.min : undefined}
      max={
        question.type === 'date'
          ? question.max
          : question.type === 'month'
            ? MAX_DATE.slice(0, 7)
            : undefined
      }
      step={isNumber ? (question.integer ? 1 : 'any') : undefined}
      value={alternative ? '' : (typing ?? String(question.value ?? ''))}
      onChange={(event) => {
        const text = event.target.value;
        if (question.type === 'month') {
          const whole = text === '' || usMonth.test(text);
          setTypedMonth(whole ? undefined : text);
          // Text that is not yet a month leaves the question unanswered.
          if (!whole) return set(null);
        }
        // A saved date or number emptied to type another keeps its box.
        if (alternatives?.length) setEntering(true);
        set(text || null);
      }}
    />
  );
  if (!alternatives?.length)
    return (
      <Field id={id} label={label} hint={hint} error={error}>
        {input}
      </Field>
    );
  // A date or amount can be replaced by a stated alternative, such as none.
  // The label names the entered value, or the choice until one is entered.
  // An older draft may hold a blank entry, which the step reports.
  const mode =
    question.value === undefined
      ? entering || errors[id] === 'us.error.entered'
        ? 'entered'
        : ''
      : (alternative ?? 'entered');
  const entered = mode === 'entered';
  return (
    <Field id={id} label={label} hint={hint} error={errors[id]}>
      <select
        id={entered ? id + '-mode' : id}
        aria-label={entered ? label : undefined}
        aria-invalid={!entered && errors[id] ? true : undefined}
        aria-describedby={describedBy}
        value={mode}
        onChange={(event) => {
          const answer = event.target.value;
          setEntering(answer === 'entered');
          if (answer !== 'entered') set(answer || null);
          else if (alternative) set(null);
        }}
      >
        <option value="">{t('us.form.unknown')}</option>
        <option value="entered">
          {t(isNumber ? 'us.form.enterNumber' : 'us.form.enterDate')}
        </option>
        {alternatives.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {entered && input}
    </Field>
  );
}

// A group's questions, after confirming there are none where it offers that,
// or for a group with stated answers, the choice of one of them or of entering
// the details.
function GroupAnswers({
  question,
  errors,
  dispatch,
}: Props & { question: Extract<Question, { type: 'group' }> }) {
  const { t } = useTranslation();
  const nested = (
    <UnitedStatesQuestions
      questions={question.children}
      errors={errors}
      dispatch={dispatch}
    />
  );
  if (!question.options)
    return (
      <>
        {question.state === 'none' && <p>{t('us.form.noneConfirmed')}</p>}
        {question.canConfirmNone && question.state !== 'answered' && (
          <div className={form.field}>
            <ConfirmNone question={question} dispatch={dispatch} />
          </div>
        )}
        {nested}
      </>
    );
  const mode = question.value ?? '';
  return (
    <>
      <div className={form.field}>
        <select
          id={question.id + '-mode'}
          aria-label={question.label}
          value={mode}
          onChange={(event) =>
            dispatch({
              type: 'switchGroup',
              id: question.id,
              option: event.target.value || null,
            })
          }
        >
          <option value="">{t('us.form.unknown')}</option>
          {question.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {mode === 'details' && nested}
    </>
  );
}

function Rows({
  question,
  errors,
  dispatch,
}: Props & { question: Extract<Question, { type: 'list' }> }) {
  const { t } = useTranslation();
  const { id, rows, label } = question;
  const removeButton = (row: Question) => (
    <button
      type="button"
      className={form.remove}
      aria-label={`${t('us.form.remove')} ${row.label}`}
      onClick={() => dispatch({ type: 'removeRow', id: row.id })}
    >
      {t('us.form.remove')}
    </button>
  );
  // Rows remount when the list grows or shrinks, so a row moved up does not
  // keep text typed in another row but not yet written.
  const rowKey = (index: number) => `${rows.length}-${index}`;
  return (
    <>
      {rows.map((row, index) =>
        row.type === 'group' ? (
          <fieldset key={rowKey(index)} className={form.entry}>
            <legend>
              {label} {index + 1}
            </legend>
            <UnitedStatesQuestions
              questions={row.children}
              errors={errors}
              dispatch={dispatch}
            />
            {removeButton(row)}
          </fieldset>
        ) : (
          <Field
            key={rowKey(index)}
            id={row.id}
            label={row.label}
            error={errors[row.id]}
          >
            <input
              id={row.id}
              type="date"
              aria-invalid={errors[row.id] ? true : undefined}
              aria-describedby={errors[row.id] ? `${row.id}-error` : undefined}
              value={String(('value' in row && row.value) || '')}
              onChange={(event) =>
                dispatch({ type: 'set', id: row.id, value: event.target.value })
              }
              max={MAX_DATE}
            />
            {removeButton(row)}
          </Field>
        ),
      )}
      {question.state === 'none' && <p>{t('us.form.noneConfirmed')}</p>}
      <div className={site.actions}>
        <button
          type="button"
          className={site.secondary}
          onClick={() => dispatch({ type: 'addRow', id })}
        >
          {t('us.form.add')} · {label}
        </button>
        {!rows.length && (
          <ConfirmNone question={question} dispatch={dispatch} />
        )}
      </div>
    </>
  );
}

// Confirms there is nothing to enter, or takes that back.
function ConfirmNone({
  question: { id, state },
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
        dispatch({ type: 'confirmNone', id, none: state !== 'none' })
      }
    >
      {t(state === 'none' ? 'us.form.reset' : 'us.form.noRecords')}
    </button>
  );
}
