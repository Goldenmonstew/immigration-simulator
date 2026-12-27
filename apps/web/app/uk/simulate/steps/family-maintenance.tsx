'use client';

import { useState } from 'react';
import { familyMaintenanceFields } from '@uk-immigration/engine';
import type {
  FamilyMaintenanceAnswers,
  PersonTimeline,
} from '@uk-immigration/engine';
import {
  incomeSupportCoupleAdultAge,
  incomeSupportPremiums,
  maintenanceBenefitBankStatementMonths,
  maintenanceStudyAwardTiming,
} from '@uk-immigration/policy-data';
import type { TranslationKey } from '../../../../i18n';
import { Field } from '../../../simulate/field';
import styles from '../../../simulate/form.module.css';
import type { QuestionKit } from '../question-kit';

const amounts = [
  'weeklyNetIncome',
  'cashSavings',
  'weeklyHousing',
  'weeklyCouncilTax',
] as const;

export function FamilyMaintenanceFields({
  form,
  review = false,
  principal,
}: {
  form: QuestionKit;
  review?: boolean;
  principal?: PersonTimeline;
}) {
  const { t, active, errors, fieldProps, dateField, dispatch, update } = form;
  const date = active.simulationDate;
  const timeline = principal ?? active.timeline;
  const { applies, confirmed } = familyMaintenanceFields(timeline, date);
  const [reviewedOn, setReviewedOn] = useState<string>();
  const prefix = `${principal ? 'principal-' : ''}family-maintenance-`;
  const idFor = (key: string) => `${prefix}${key}`;
  if (
    !applies ||
    (review &&
      confirmed &&
      reviewedOn !== date &&
      !Object.keys(errors).some((id) => id.startsWith(prefix)))
  )
    return null;

  const saved = timeline.familyMaintenance;
  const answers = {
    ...saved,
    evidence: confirmed?.evidence,
    accommodation: confirmed?.accommodation,
  };
  const patch = (change: FamilyMaintenanceAnswers) => {
    const patch = {
      familyMaintenance: { ...answers, applicationDate: date, ...change },
    };
    if (review) setReviewedOn(date);
    if (principal) dispatch({ type: 'timeline', principal: true, patch });
    else update(patch);
  };
  const incomeHint = t('benefits.maintenance.weeklyNetIncomeHint')
    .replaceAll(
      '{startMonths}',
      String(maintenanceStudyAwardTiming.startMonths),
    )
    .replace(
      '{minPaymentMonths}',
      String(maintenanceStudyAwardTiming.minPaymentMonths),
    )
    .replaceAll(
      '{lookbackMonths}',
      String(maintenanceStudyAwardTiming.lookbackMonths),
    );
  const numberField = (
    key: string,
    label: TranslationKey,
    value: number | undefined,
    onChange: (value: number | undefined) => void,
    step: string,
    hint?: string,
  ) => {
    const id = idFor(key);
    return (
      <Field key={id} id={id} label={t(label)} hint={hint} error={errors[id]}>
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
      <legend>{t('benefits.maintenance.title')}</legend>
      {principal && <p>{t('benefits.maintenance.principal')}</p>}
      <p className={styles.hint}>{t('benefits.maintenance.intro')}</p>
      <p>
        {t(
          confirmed
            ? 'benefits.maintenance.applicationDate'
            : 'benefits.maintenance.proposedDate',
        ).replace('{date}', date)}
      </p>
      {saved?.applicationDate && !confirmed && (
        <p className={styles.hint}>
          {t('benefits.maintenance.reviewDate').replace(
            '{date}',
            saved.applicationDate,
          )}
        </p>
      )}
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
            t('benefits.maintenance.childrenHint'),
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
          key === 'weeklyNetIncome'
            ? incomeHint
            : t(`benefits.maintenance.${key}Hint`),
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
