'use client';

import {
  japanCovidReentryEvidence,
  japanCovidReentryNeedsSpecialStatus,
  japanCovidReentryReadsDates,
  type JpTrip,
} from '@uk-immigration/engine';
import { japan2026_11, japanFull2026_11 } from '@uk-immigration/policy-data';
import { Field } from '../../simulate/field';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import { changedJapanAnswer } from '../../../lib/japan-draft';
import {
  hiddenJapanPrAnswer,
  japanOptionLabel,
  type JapanField,
} from '../../../lib/japan-fields';
import form from '../../simulate/form.module.css';
import site from '../../site.module.css';

export function updateAnswer<T extends object>(
  record: T,
  name: string,
  value: unknown,
): T {
  const next = { ...record, [name]: value };
  if (value === undefined) delete (next as Record<string, unknown>)[name];
  return next;
}

interface FieldsProps {
  fields: JapanField[];
  values: object;
  displayValues?: object;
  prefix: string;
  errors: Record<string, TranslationKey>;
  covidHistoryRows?: boolean[];
  showCovidReentry?: boolean;
  change: (
    name: string,
    value: unknown,
    row?: { index: number; field: string },
  ) => void;
}

export function EvidenceFields(props: FieldsProps) {
  return props.fields.map((field) => (
    <Question key={field.name} {...props} field={field} />
  ));
}

function Question({
  field,
  values,
  displayValues = values,
  prefix,
  errors,
  covidHistoryRows,
  showCovidReentry,
  change,
}: FieldsProps & { field: JapanField }) {
  const { t } = useTranslation();
  const id = prefix + '-' + field.name;
  const answers = displayValues as Record<string, unknown>;
  const entered = (values as Record<string, unknown>)[field.name];
  const value = answers[field.name];
  const covidGroup = field.name === 'covidReentry';
  const trip = displayValues as JpTrip;
  if (covidGroup && !showCovidReentry) return null;
  if (field.name === 'reentryPermit' && answers.departure !== 'permit')
    return null;
  if (
    field.label === 'specialAtDeparture' &&
    answers.departure !== 'deemed' &&
    !(showCovidReentry && japanCovidReentryNeedsSpecialStatus(trip))
  )
    return null;
  if (hiddenJapanPrAnswer(field.name, answers)) return null;
  const set = (next: unknown) => change(field.name, next);
  const label = t(`jp.field.${field.label}`).replace(
    '{date}',
    japanFull2026_11.values.longestPeriod.value.transitionOn,
  );
  const hintKey =
    field.name === 'departure' && value === undefined
      ? 'departureEvidence'
      : field.hint;
  const covid = japan2026_11.values.covidPrContinuity.value;
  const hint =
    hintKey &&
    japanOptionLabel(t(`jp.form.${hintKey}`))
      .replace('{from}', covid.permitExpiryFrom)
      .replace(
        '{through}',
        hintKey === 'covidVisaDeadline'
          ? covid.visaApplicationThrough
          : covid.permitExpiryThrough,
      );
  const nested = (
    definitions: JapanField[],
    record: object,
    display: object,
    key: string,
    replace: (next: object, name: string) => void,
    showCovidReentry?: boolean,
  ) => (
    <EvidenceFields
      fields={definitions}
      values={record}
      displayValues={display}
      prefix={key}
      errors={errors}
      showCovidReentry={showCovidReentry}
      change={(name, answer) => {
        const changed = changedJapanAnswer(
          (display as Record<string, unknown>)[name],
          answer,
        );
        const changedReference =
          (field.name === 'current' || field.name === 'historical') &&
          name === 'on' &&
          changed;
        let updated = updateAnswer(
          changedReference ? {} : record,
          name,
          answer,
        );
        if (field.name === 'trips' && changed) {
          if (
            name === 'returned' ||
            name === 'departed' ||
            name === 'departure'
          )
            updated = updateAnswer(updated, 'reentryPermit', undefined);
          if (name === 'departed') {
            updated = updateAnswer(updated, 'departure', undefined);
            updated = updateAnswer(updated, 'renewalPending', undefined);
          }
          if (name === 'departed' || name === 'departure') {
            updated = updateAnswer(
              updated,
              'specialPermanentResident',
              undefined,
            );
          }
        }
        if (
          changed &&
          field.name === 'status' &&
          name === 'kind' &&
          answer !== 'businessManager'
        )
          updated = updateAnswer(updated, 'businessManager', undefined);
        replace(updated, name);
      }}
    />
  );
  if (field.type === 'group') {
    const covidEvidence = covidGroup
      ? japanCovidReentryEvidence(trip)
      : undefined;
    const record = covidGroup
      ? (covidEvidence ?? {})
      : ((entered ?? {}) as object);
    // Status-specific evidence is relevant only for the Business Manager category.
    if (field.name === 'businessManager' && answers.kind !== 'businessManager')
      return null;
    return (
      <fieldset id={covidGroup ? id : undefined} className={form.entry}>
        <legend>{label}</legend>
        {covidGroup && (
          errors[id]
            ? <p className={form.error}>{t(errors[id])}</p>
            : <p className={form.hint}>{t('jp.form.covidPreBreakStart')}</p>
        )}
        {field.fields.some((child) => child.required) && (
          <p className={form.hint}>{t('jp.form.optionalGroup')}</p>
        )}
        {nested(
          covidGroup && !japanCovidReentryReadsDates(covidEvidence?.visaReturn)
            ? field.fields.filter(({ name }) => name === 'visaReturn')
            : field.fields,
          record,
          covidGroup ? record : ((value ?? {}) as object),
          id,
          (next) => {
            if (covidGroup) {
              const evidence = next as NonNullable<JpTrip['covidReentry']>;
              set(
                evidence.permitExpiredOn ||
                  evidence.visaAppliedOn ||
                  evidence.visaReturn
                  ? {
                      ...evidence,
                      forDepartureOn: trip.departed,
                      forReturnOn: trip.returned,
                    }
                  : undefined,
              );
            } else {
              set(Object.keys(next).length ? next : undefined);
            }
          },
        )}
      </fieldset>
    );
  }
  if (field.type === 'list') {
    const rows = (entered ?? []) as object[];
    const displayRows = (value ?? []) as object[];
    const requiredList = field.name === 'trips';
    const supportsUnknown = !requiredList && field.name !== 'excluded';
    return (
      <fieldset className={form.fieldset}>
        <legend className={form.legend}>{label}</legend>
        {rows.map((row, i) => (
          <fieldset key={i} className={form.entry}>
            <legend>
              {label} {i + 1}
            </legend>
            {nested(
              field.fields,
              row,
              displayRows[i],
              id + '-' + i,
              (next, name) =>
                change(
                  field.name,
                  rows.map((old, index) => (index === i ? next : old)),
                  { index: i, field: name },
                ),
              covidHistoryRows?.[i],
            )}
            <button
              type="button"
              className={form.remove}
              onClick={() =>
                set(
                  supportsUnknown && rows.length === 1
                    ? undefined
                    : rows.filter((_, index) => index !== i),
                )
              }
            >
              {t('jp.form.remove')}
            </button>
          </fieldset>
        ))}
        {supportsUnknown && Array.isArray(value) && !rows.length && (
          <p>{t('jp.form.emptyConfirmed')}</p>
        )}
        <div className={site.actions}>
          <button
            type="button"
            className={site.secondary}
            onClick={() => set([...rows, {}])}
          >
            {t('jp.form.add')} · {label}
          </button>
          {supportsUnknown && !rows.length && (
            <button
              type="button"
              className={form.copyRow}
              onClick={() => set(value === undefined ? [] : undefined)}
            >
              {t(
                value === undefined
                  ? 'jp.form.noRecords'
                  : 'jp.form.resetRecords',
              )}
            </button>
          )}
        </div>
      </fieldset>
    );
  }
  const props = {
    id,
    'aria-invalid': errors[id] ? (true as const) : undefined,
    'aria-describedby':
      [hint && id + '-hint', errors[id] && id + '-error']
        .filter(Boolean)
        .join(' ') || undefined,
  };
  const required = !!field.required;
  const marked = label + (required ? ' *' : '');
  if (field.type === 'boolean' || field.type === 'choice') {
    const isBool = field.type === 'boolean';
    const selected =
      value === true ? 'yes' : value === false ? 'no' : String(value ?? '');
    return (
      <Field id={id} label={marked} hint={hint} error={errors[id]}>
        <select
          {...props}
          required={required}
          value={selected}
          onChange={(event) => {
            const answer = event.target.value;
            set(answer === '' ? undefined : isBool ? answer === 'yes' : answer);
          }}
        >
          <option value="">
            {t(required ? 'jp.form.choose' : 'jp.form.unknown')}
          </option>
          {field.type !== 'choice' ? (
            <>
              <option value="yes">{t('jp.form.yes')}</option>
              <option value="no">{t('jp.form.no')}</option>
            </>
          ) : (
            field.options.map((option) => (
              <option key={option} value={option}>
                {japanOptionLabel(t(`jp.option.${option}`))}
              </option>
            ))
          )}
        </select>
      </Field>
    );
  }
  const isNumber =
    field.type === 'number' ||
    field.type === 'integer' ||
    field.type === 'period';
  const alternative =
    field.type === 'status-date'
      ? ({ value: 'none', label: 'jp.form.noneYet' } as const)
      : field.type === 'period'
        ? ({ value: 'indefinite', label: 'jp.form.indefinite' } as const)
        : field.type === 'notice'
          ? ({ value: null, label: 'jp.form.noNotice' } as const)
          : undefined;
  const usesAlternative = !!alternative && alternative.value === value;
  return (
    <>
      <Field id={id} label={marked} hint={hint} error={errors[id]}>
        <input
          {...props}
          type={isNumber ? 'number' : 'date'}
          min={isNumber ? 0 : undefined}
          step={isNumber ? (field.type === 'number' ? 'any' : 1) : undefined}
          required={required && !usesAlternative}
          disabled={usesAlternative}
          value={usesAlternative ? '' : String(value ?? '')}
          onChange={(event) => {
            const text = event.target.value;
            set(text === '' ? undefined : isNumber ? Number(text) : text);
          }}
        />
      </Field>
      {alternative && (
        <div className={form.checkboxes}>
          <label>
            <input
              type="checkbox"
              checked={usesAlternative}
              onChange={(event) =>
                set(event.target.checked ? alternative.value : undefined)
              }
            />
            {t(alternative.label)}
          </label>
        </div>
      )}
      {field.name === 'newStatusStart' && !!answers.statusStart && (
        <button
          type="button"
          className={form.copyRow}
          onClick={() => set(answers.statusStart)}
        >
          {t('jp.form.sameStart')}
        </button>
      )}
    </>
  );
}
