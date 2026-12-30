'use client';

import { Fragment } from 'react';
import type { IncomeYear } from '@uk-immigration/engine';
import { PARAMETERS } from '@uk-immigration/policy-data';
import {
  taxYearsBefore,
  visibleIncomeYears,
} from '../../../../lib/questionnaire';
import styles from '../../../simulate/form.module.css';
import type { FormKit } from '../form-kit';
import { Field } from '../../../simulate/field';

export function IncomeStep({ form }: { form: FormKit }) {
  const {
    t,
    errors,
    setErrors,
    active,
    timeline,
    familyPartnerFiveYear,
    update,
    fieldProps,
    amount,
  } = form;
  const years = visibleIncomeYears(active);
  const recent = taxYearsBefore(active.simulationDate).length;
  const reform = PARAMETERS['earned-settlement-2026-11'].values;
  const enter = (taxYear: string, income: Partial<IncomeYear>) => {
    const rows = timeline.incomeYears;
    const known = rows.some((row) => row.taxYear === taxYear);
    update({
      incomeYears: (known ? rows : [...rows, { taxYear }]).map((row) =>
        row.taxYear === taxYear ? { ...row, ...income } : row,
      ),
    });
  };
  return (
    <>
      <p>{t('income.hint')}</p>
      {years.some((row) => row.assumed) && <p>{t('income.assumed')}</p>}
      <p className={styles.hint}>{t('income.taxYearHint')}</p>
      <p className={styles.hint}>
        {t('income.simulationDate').replace('{date}', active.simulationDate)}
      </p>
      <p className={styles.hint}>{t('income.partnerHint')}</p>
      {familyPartnerFiveYear && (
        <Field
          id="cash-savings"
          label={t('income.cashSavings')}
          hint={t('income.cashSavingsHint').replace(
            '{base}',
            PARAMETERS[
              'current-law-2026-11'
            ].values.familyPartnerSavingsBase.value.toLocaleString('en-GB'),
          )}
          error={errors['cash-savings']}
        >
          <input
            {...fieldProps('cash-savings', true)}
            type="number"
            inputMode="numeric"
            min="0"
            step="1"
            defaultValue={timeline.cashSavings ?? ''}
            onChange={(event) => {
              const value = amount(event.target.value);
              const valid =
                !event.target.validity.badInput &&
                (value === undefined ||
                  (Number.isInteger(value) && value >= 0));
              setErrors((previous) => {
                const next = { ...previous };
                if (valid) delete next['cash-savings'];
                else next['cash-savings'] = 'error.savings';
                return next;
              });
              update({ cashSavings: valid ? value : undefined });
            }}
          />
        </Field>
      )}
      {years.map((row, index, rows) => (
        <Fragment key={row.taxYear}>
          {index === recent && (
            <>
              <h2>{t('income.earlier')}</h2>
              <p className={styles.hint}>
                {t('income.earlierHint')
                  .replace(
                    '{years}',
                    String(reform.protectionWorkQualifyingYears.value),
                  )
                  .replace(
                    '{amount}',
                    reform.earningsThresholdMinimum.value.toLocaleString(
                      'en-GB',
                    ),
                  )}
              </p>
            </>
          )}
          <fieldset className={styles.incomeRow}>
            <legend>{row.taxYear}</legend>
            {index > 0 && (
              <button
                type="button"
                className={styles.copyRow}
                onClick={() =>
                  enter(row.taxYear, {
                    earnings: rows[index - 1].earnings,
                    partnerEarnings: rows[index - 1].partnerEarnings,
                  })
                }
              >
                {t('income.copyAbove').replace(
                  '{year}',
                  rows[index - 1].taxYear,
                )}
              </button>
            )}
            <div className={styles.incomeFields}>
              {(['earnings', 'partnerEarnings'] as const).map((key) => {
                const suffix = key === 'earnings' ? 'earnings' : 'partner';
                const id = `${row.taxYear}-${suffix}`;
                const assumed =
                  row[key] === undefined ? row.assumed?.[key] : undefined;
                const hint =
                  assumed !== undefined
                    ? t('income.assumedYear')
                        .replace('{year}', row.assumed!.taxYear)
                        .replace('{amount}', assumed.toLocaleString('en-GB'))
                    : undefined;
                return (
                  <Field
                    key={key}
                    id={id}
                    label={t(`income.${suffix}`)}
                    hint={hint}
                    error={errors[id]}
                  >
                    <input
                      {...fieldProps(id, !!hint)}
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="any"
                      value={row[key] ?? ''}
                      onChange={(event) =>
                        enter(row.taxYear, {
                          [key]: amount(event.target.value),
                        })
                      }
                    />
                  </Field>
                );
              })}
            </div>
          </fieldset>
        </Fragment>
      ))}
    </>
  );
}
