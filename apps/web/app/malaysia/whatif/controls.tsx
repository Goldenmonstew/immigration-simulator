'use client';

import { DatedQuestions } from '../../../components/dated-questions';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import { lastPastEvent, type MalaysiaDraft } from '../../../lib/malaysia-draft';
import {
  passportField,
  scopeOf,
  type MyTarget,
} from '../../../lib/malaysia-fields';
import {
  malaysiaFocusControls as ids,
  passportRunsOut,
  type MalaysiaWhatIf,
} from '../../../lib/malaysia-whatif';
import type { WhatIfControlsProps } from '../../../lib/whatif';
import { EvidenceFields } from '../simulate/evidence-fields';
import styles from '../../uk/whatif/whatif.module.css';
import { MAX_DATE } from '../../../lib/dates';

export function MalaysiaWhatIfControls({
  afterDraft,
  knobs,
  update,
  errors,
}: WhatIfControlsProps<MalaysiaDraft, MalaysiaWhatIf>) {
  const { t } = useTranslation();
  const assessed = (...targets: MyTarget[]) =>
    targets.some((target) => afterDraft.targets.includes(target));
  const described = (field: string, hint?: string) =>
    [hint, errors[field] && `${field}-error`].filter(Boolean).join(' ') ||
    undefined;
  const message = (key: TranslationKey) => {
    // The answer it is too early for is on another page.
    const event = key === 'my.whatif.tooEarly' && lastPastEvent(afterDraft);
    return event
      ? t(key)
          .replaceAll('{question}', t(`my.field.${event.label}`))
          .replaceAll('{date}', event.date)
      : t(key);
  };
  const error = (field: string) =>
    errors[field] && (
      <p id={`${field}-error`} role="alert" className={styles.error}>
        {message(errors[field])}
      </p>
    );
  const amount = (
    field: 'salary' | 'deRantauIncome' | 'mm2hDeposit',
    label: TranslationKey,
  ) => (
    <div className={styles.field}>
      <label htmlFor={ids[field]}>{t(label)}</label>
      <input
        id={ids[field]}
        type="number"
        min="0"
        step="any"
        value={knobs[field] ?? ''}
        onChange={(event) =>
          update({
            [field]: event.target.value
              ? event.target.valueAsNumber
              : undefined,
          })
        }
        aria-invalid={!!errors[field]}
        aria-describedby={described(field)}
      />
      {error(field)}
    </div>
  );
  return (
    <>
      <div className={styles.field}>
        <label htmlFor={ids.date}>{t('my.whatif.date')}</label>
        <input
          id={ids.date}
          type="date"
          value={knobs.simulationDate}
          onChange={(event) => update({ simulationDate: event.target.value })}
          aria-invalid={!!errors.date}
          aria-describedby={described('date', 'my-whatif-date-hint')}
          max={MAX_DATE}
        />
        <p id="my-whatif-date-hint" className={styles.hint}>
          {t('my.whatif.dateHint')}
        </p>
        {error('date')}
      </div>
      {passportRunsOut(afterDraft, knobs) && (
        <DatedQuestions>
          <EvidenceFields
            fields={[passportField]}
            values={{
              passportExpiry: knobs.nextPassports?.[knobs.simulationDate],
            }}
            prefix="my"
            scope={scopeOf(afterDraft)}
            errors={errors}
            change={(_, value) =>
              update({
                nextPassports: {
                  ...knobs.nextPassports,
                  [knobs.simulationDate]: value as string | undefined,
                },
              })
            }
          />
        </DatedQuestions>
      )}
      {afterDraft.trips && (
        <label className={styles.checkbox}>
          <input
            id={ids.trips}
            type="checkbox"
            checked={knobs.noTrips}
            onChange={(event) => update({ noTrips: event.target.checked })}
          />
          {t('my.whatif.noTrips')}
        </label>
      )}
      {assessed('cit-naturalisation', 'cit-wife') && (
        <div className={styles.field}>
          <label htmlFor={ids.prSince}>{t('my.whatif.prSince')}</label>
          <input
            id={ids.prSince}
            type="date"
            value={knobs.prSince ?? ''}
            onChange={(event) =>
              update({ prSince: event.target.value || undefined })
            }
            aria-invalid={!!errors.prSince}
            aria-describedby={described('prSince', 'my-whatif-pr-since-hint')}
            max={MAX_DATE}
          />
          <p id="my-whatif-pr-since-hint" className={styles.hint}>
            {t('my.whatif.prSinceHint')}
          </p>
          {error('prSince')}
        </div>
      )}
      {assessed('pass-rpt', 'pass-employment') &&
        amount('salary', 'my.whatif.salary')}
      {assessed('pass-de-rantau') &&
        amount('deRantauIncome', 'my.whatif.deRantauIncome')}
      {assessed('pass-mm2h') && amount('mm2hDeposit', 'my.whatif.mm2hDeposit')}
    </>
  );
}
