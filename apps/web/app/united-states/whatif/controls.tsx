'use client';

import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import type { UsDraft } from '../../../lib/united-states-draft';
import {
  isConsular,
  isImmigrant,
  isNaturalization,
} from '../../../lib/united-states-fields';
import {
  decisionAvailability,
  hasReturnControl,
  unitedStatesFocusControls as ids,
  type UnitedStatesWhatIf,
} from '../../../lib/united-states-whatif';
import type { WhatIfControlsProps } from '../../../lib/whatif';
import styles from '../../uk/whatif/whatif.module.css';
import { MAX_DATE } from '../../../lib/questionnaire';

type Choice = 'english' | 'civics' | 'visaAtDecision';
const choices: Record<Choice, readonly string[]> = {
  english: ['passed', 'failed', 'preparing'],
  civics: ['passed', 'failed', 'retest', 'preparing'],
  visaAtDecision: ['available', 'unavailable', 'future-bulletin'],
};

export function UnitedStatesWhatIfControls({
  afterDraft,
  knobs,
  update,
  errors,
}: WhatIfControlsProps<UsDraft, UnitedStatesWhatIf>) {
  const { t } = useTranslation();
  const consular = isConsular(afterDraft);
  const error = (key: string) =>
    errors[key] && (
      <p id={`us-whatif-${key}-error`} role="alert" className={styles.error}>
        {t(
          consular && key === 'decision' && errors[key] === 'us.error.date'
            ? 'us.error.visaDecisionDate'
            : errors[key],
        )}
      </p>
    );
  const described = (key: string) =>
    errors[key] ? `us-whatif-${key}-error` : undefined;
  // The untouched availability control shows the decision month's answer.
  const value = (field: Choice) =>
    field === 'visaAtDecision' && !knobs.visaChanged
      ? decisionAvailability(afterDraft)
      : knobs[field];
  const select = (field: Choice, id: string, label: TranslationKey) => (
    <div className={styles.field}>
      <label htmlFor={id}>{t(label)}</label>
      <select
        id={id}
        value={value(field) ?? ''}
        onChange={(event) =>
          update({
            [field]: event.target.value || undefined,
            ...(field === 'visaAtDecision' && { visaChanged: true }),
          })
        }
      >
        <option value="">{t('us.form.unknown')}</option>
        {choices[field].map((option) => (
          <option key={option} value={option}>
            {t(`us.option.${option}` as TranslationKey)}
          </option>
        ))}
      </select>
    </div>
  );
  const date = (
    field: 'simulationDate' | 'returnOn' | 'decisionOn',
    id: string,
    key: string,
    label: TranslationKey,
    hint?: TranslationKey,
  ) => (
    <div className={styles.field}>
      <label htmlFor={id}>{t(label)}</label>
      {hint && (
        <p id={`${id}-hint`} className={styles.hint}>
          {t(hint)}
        </p>
      )}
      <input
        id={id}
        type="date"
        value={knobs[field] ?? ''}
        onChange={(event) => update({ [field]: event.target.value })}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={
          [hint && `${id}-hint`, described(key)].filter(Boolean).join(' ') ||
          undefined
        }
        max={MAX_DATE}
      />
      {error(key)}
    </div>
  );
  const returnControl = hasReturnControl(afterDraft, knobs.noTrips);
  return (
    <>
      {date(
        'simulationDate',
        ids.date,
        'date',
        'us.whatif.date',
        consular ? 'us.whatif.consularDateHint' : 'us.whatif.dateHint',
      )}
      <label className={styles.checkbox}>
        <input
          id={ids.trips}
          type="checkbox"
          checked={knobs.noTrips}
          onChange={(event) => update({ noTrips: event.target.checked })}
        />
        {t('us.whatif.noTrips')}
      </label>
      {returnControl &&
        date('returnOn', ids.returnOn, 'returnOn', 'us.whatif.returnOn')}
      {/* Links for the return checks land here when there is no trip. */}
      {!returnControl &&
        afterDraft.pathway === 'US-TRAVEL' &&
        !knobs.noTrips && (
          <p id={ids.returnOn} tabIndex={-1} className={styles.hint}>
            {t('us.whatif.noReturnTrip')}
          </p>
        )}
      {isNaturalization(afterDraft) && (
        <>
          {select('english', ids.english, 'us.field.english')}
          {select('civics', ids.civics, 'us.field.civics')}
        </>
      )}
      {isImmigrant(afterDraft) && (
        <>
          <div className={styles.field}>
            <label htmlFor={ids.income}>{t('us.whatif.income')}</label>
            <input
              id={ids.income}
              type="number"
              min="0"
              step="any"
              value={knobs.income ?? ''}
              onChange={(event) =>
                update({
                  income: event.target.value
                    ? event.target.valueAsNumber
                    : undefined,
                })
              }
              aria-invalid={errors.income ? true : undefined}
              aria-describedby={described('income')}
            />
            {error('income')}
          </div>
          {date(
            'decisionOn',
            ids.decision,
            'decision',
            consular ? 'us.field.visaDecisionOn' : 'us.whatif.decisionOn',
            consular ? 'us.hint.visaDecisionOn' : undefined,
          )}
          {select('visaAtDecision', ids.visa, 'us.field.visaAtDecision')}
        </>
      )}
    </>
  );
}
