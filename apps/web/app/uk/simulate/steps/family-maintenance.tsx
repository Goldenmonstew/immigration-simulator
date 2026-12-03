'use client';

import type { FamilyMaintenanceAnswers } from '@uk-immigration/engine';
import {
  incomeSupportCoupleAdultAge,
  incomeSupportPremiums,
  maintenanceBenefitBankStatementMonths,
} from '@uk-immigration/policy-data';
import type { TranslationKey } from '../../../../i18n';
import { Field } from '../../../simulate/field';
import styles from '../../../simulate/form.module.css';
import type { FormKit } from '../form-kit';

const amounts = [
  'weeklyNetIncome',
  'cashSavings',
  'weeklyHousing',
  'weeklyCouncilTax',
] as const;

export function FamilyMaintenanceFields({
  form,
  mode,
}: {
  form: FormKit;
  mode: 'accommodation' | 'maintenance';
}) {
  const { t, timeline, active, errors, fieldProps, dateField, update } = form;
  const answers = timeline.familyMaintenance ?? {};
  const patch = (change: FamilyMaintenanceAnswers) =>
    update({ familyMaintenance: { ...answers, ...change } });
  const idFor = (key: string) => `family-maintenance-${key}`;
  const numberField = (
    key: string,
    label: TranslationKey,
    value: number | undefined,
    onChange: (value: number | undefined) => void,
    step: string,
    hint?: TranslationKey,
  ) => {
    const id = idFor(key);
    return (
      <Field
        key={id}
        id={id}
        label={t(label)}
        hint={hint && t(hint)}
        error={errors[id]}
      >
        <input
          {...fieldProps(id, hint !== undefined)}
          type="number"
          min="0"
          step={step}
          value={value ?? ''}
          onChange={(event) =>
            onChange(
              event.target.validity.badInput || event.target.value !== ''
                ? event.target.valueAsNumber
                : undefined,
            )
          }
        />
      </Field>
    );
  };
  const yesNo = (
    key: string,
    label: string,
    value: boolean | undefined,
    onChange: (value: boolean | undefined) => void,
    hint?: string,
  ) => {
    const id = idFor(key);
    return (
      <Field id={id} label={label} hint={hint} error={errors[id]}>
        <select
          {...fieldProps(id, hint !== undefined)}
          value={value === undefined ? '' : value ? 'yes' : 'no'}
          onChange={(event) =>
            onChange(
              event.target.value ? event.target.value === 'yes' : undefined,
            )
          }
        >
          <option value="">{t('form.unknown')}</option>
          <option value="yes">{t('form.yes')}</option>
          <option value="no">{t('form.no')}</option>
        </select>
      </Field>
    );
  };

  return (
    <fieldset className={styles.entry}>
      <legend>
        {t(
          mode === 'maintenance'
            ? 'benefits.maintenance.title'
            : 'benefits.maintenance.accommodationTitle',
        )}
      </legend>
      <p className={styles.hint}>
        {t(
          mode === 'maintenance'
            ? 'benefits.maintenance.intro'
            : 'benefits.maintenance.accommodationIntro',
        ).replace('{date}', active.simulationDate)}
      </p>
      {dateField(
        idFor('applicationDate'),
        t('benefits.maintenance.applicationDate'),
        answers.applicationDate ?? '',
        (value) =>
          patch({
            applicationDate: value || undefined,
            evidence: undefined,
            accommodation: undefined,
          }),
      )}
      {mode === 'maintenance' && (
        <>
          {dateField(
            idFor('decisionDate'),
            t('benefits.maintenance.decisionDate'),
            answers.decisionDate ?? '',
            (value) =>
              patch({
                decisionDate: value || undefined,
                adultCoupleWithOnlyChildDependants: undefined,
                dependentChildren: undefined,
                premiumCounts: undefined,
                premiumsConfirmed: undefined,
              }),
          )}
          {yesNo(
            'adultCoupleWithOnlyChildDependants',
            t('benefits.maintenance.adultCouple').replace(
              '{age}',
              String(incomeSupportCoupleAdultAge.value),
            ),
            answers.adultCoupleWithOnlyChildDependants,
            (adultCoupleWithOnlyChildDependants) =>
              patch({ adultCoupleWithOnlyChildDependants }),
          )}
          {answers.adultCoupleWithOnlyChildDependants === true && (
            <>
              {numberField(
                'dependentChildren',
                'benefits.maintenance.dependentChildren',
                answers.dependentChildren,
                (dependentChildren) => patch({ dependentChildren }),
                '1',
                'benefits.maintenance.childrenHint',
              )}
              <details
                open={
                  Object.keys(answers.premiumCounts ?? {}).some((premium) =>
                    Boolean(errors[idFor(`premium-${premium}`)]),
                  ) || undefined
                }
              >
                <summary>{t('benefits.maintenance.premiums')}</summary>
                <p className={styles.hint}>
                  {t('benefits.maintenance.premiumsHint')}
                </p>
                {incomeSupportPremiums.map((premium) =>
                  numberField(
                    `premium-${premium}`,
                    `benefits.maintenance.premium.${premium}`,
                    answers.premiumCounts?.[premium],
                    (count) =>
                      patch({
                        premiumCounts: {
                          ...answers.premiumCounts,
                          [premium]: count,
                        },
                        premiumsConfirmed: undefined,
                      }),
                    '1',
                  ),
                )}
              </details>
              {yesNo(
                'premiumsConfirmed',
                t('benefits.maintenance.premiumsConfirmed'),
                answers.premiumsConfirmed,
                (premiumsConfirmed) => patch({ premiumsConfirmed }),
              )}
            </>
          )}
          {amounts.map((key) =>
            numberField(
              key,
              `benefits.maintenance.${key}`,
              answers[key],
              (value) =>
                patch({
                  [key]: value,
                  evidence: undefined,
                }),
              '0.01',
              `benefits.maintenance.${key}Hint`,
            ),
          )}
          {yesNo(
            'evidence',
            t('benefits.maintenance.evidence'),
            answers.evidence,
            (evidence) => patch({ evidence }),
            t('benefits.maintenance.evidenceHint').replace(
              '{months}',
              String(maintenanceBenefitBankStatementMonths.value),
            ),
          )}
        </>
      )}
      {yesNo(
        'accommodation',
        t('benefits.maintenance.accommodation'),
        answers.accommodation,
        (accommodation) => patch({ accommodation }),
        t('benefits.maintenance.accommodationHint'),
      )}
    </fieldset>
  );
}
