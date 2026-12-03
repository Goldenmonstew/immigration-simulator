'use client';

import {
  skilledWorkerChildBirthFields,
  skilledWorkerRowEFields,
} from '@uk-immigration/engine';
import type {
  ImmigrationEpisode,
  SkilledWorkerChildBirth,
  SkilledWorkerRowE,
} from '@uk-immigration/engine';
import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import type { TranslationKey } from '../../../../i18n';
import { Field } from '../../../simulate/field';
import type { FormKit } from '../form-kit';

const answerValue = (value: boolean | undefined) =>
  value === undefined ? '' : value ? 'yes' : 'no';

function yesNo(
  form: FormKit,
  id: string,
  label: TranslationKey,
  value: boolean | undefined,
  set: (value: boolean | undefined) => void,
  hint?: string,
) {
  return (
    <Field id={id} label={form.t(label)} hint={hint}>
      <select
        {...form.fieldProps(id, !!hint)}
        value={answerValue(value)}
        onChange={({ target }) =>
          set(target.value ? target.value === 'yes' : undefined)
        }
      >
        <option value="">{form.t('form.unknown')}</option>
        <option value="yes">{form.t('form.yes')}</option>
        <option value="no">{form.t('form.no')}</option>
      </select>
    </Field>
  );
}

const otherParents = [
  'SETTLED_OR_BRITISH',
  'SETTLING_WITH_CHILD',
  'SOLE_SURVIVING_OR_RESPONSIBILITY',
  'SERIOUS_AND_COMPELLING',
  'NONE',
] as const;

export function SkilledWorkerChildBirthFields({ form }: { form: FormKit }) {
  const { draft, update, t, fieldProps } = form;
  const { timeline, principal, simulationDate } = draft;
  const fields = skilledWorkerChildBirthFields(
    timeline,
    principal,
    simulationDate,
  );
  if (!fields.birth) return null;

  const birth = timeline.skilledWorkerChildBirth;
  const filing =
    birth?.filing?.date === simulationDate ? birth.filing : undefined;
  const updateBirth = (patch: Partial<SkilledWorkerChildBirth>) =>
    update({ skilledWorkerChildBirth: { ...birth, ...patch } });
  const updateFiling = (
    patch: Partial<NonNullable<SkilledWorkerChildBirth['filing']>>,
  ) => updateBirth({ filing: { ...filing, date: simulationDate, ...patch } });

  return (
    <>
      {yesNo(
        form,
        'sw-child-uk-birth',
        'swChild.born',
        birth?.bornInUk,
        (bornInUk) => updateBirth({ bornInUk }),
      )}
      {fields.evidence && (
        <>
          {yesNo(
            form,
            'sw-child-birth-certificate',
            'swChild.certificate',
            birth?.birthCertificate,
            (birthCertificate) => updateBirth({ birthCertificate }),
          )}
          <p>
            {t('swSettlement.filingDate')} {simulationDate}
          </p>
          {yesNo(
            form,
            'sw-child-dependent-life',
            'swChild.dependent',
            filing?.notIndependent,
            (notIndependent) => updateFiling({ notIndependent }),
          )}
          {fields.care &&
            yesNo(form, 'sw-child-care', 'swChild.care', filing?.care, (care) =>
              updateFiling({ care }),
            )}
          <Field id="sw-child-other-parent" label={t('swChild.otherParent')}>
            <select
              {...fieldProps('sw-child-other-parent')}
              value={filing?.otherParent ?? ''}
              onChange={({ target }) =>
                updateFiling({
                  otherParent: (target.value || undefined) as NonNullable<
                    SkilledWorkerChildBirth['filing']
                  >['otherParent'],
                })
              }
            >
              <option value="">{t('form.unknown')}</option>
              {otherParents.map((option) => (
                <option key={option} value={option}>
                  {t(`swChild.parent.${option}`)}
                </option>
              ))}
            </select>
          </Field>
        </>
      )}
    </>
  );
}

export function SkilledWorkerRowEFields({
  form,
  episode,
  index,
}: {
  form: FormKit;
  episode: ImmigrationEpisode;
  index: number;
}) {
  const { t, active, current, updateEpisode, amount, errors, fieldProps } =
    form;
  const date = active.simulationDate;
  const fields = skilledWorkerRowEFields(episode, date);
  if (episode !== current || !fields.applies) return null;
  const { confirmed: evidence } = fields;
  const patch = (change: Partial<SkilledWorkerRowE>) =>
    updateEpisode(index, {
      skilledWorkerRowE: { ...evidence, date, ...change },
    });
  const prefix = `episode-${index}-row-e`;
  const numeric = (
    key:
      | 'weeklyHours'
      | 'eligiblePay'
      | 'eligibleAllowances'
      | 'cappedPay'
      | 'nationalFte',
    hint?: string,
  ) => {
    const id = `${prefix}-${key}`;
    return (
      <Field id={id} label={t(`swRowE.${key}`)} error={errors[id]} hint={hint}>
        <input
          {...fieldProps(id, !!hint)}
          type="number"
          min="0"
          step="any"
          value={evidence?.[key] ?? ''}
          onChange={({ target }) => patch({ [key]: amount(target.value) })}
        />
      </Field>
    );
  };

  return (
    <>
      {yesNo(
        form,
        `${prefix}-qualifying`,
        'swRowE.qualifying',
        evidence?.qualifying,
        (qualifying) => patch({ qualifying }),
        `${t('swSettlement.filingDate')} ${date}. ${t('swRowE.qualifyingHint')} ${cl.values.skilledWorkerSettlementRowEOccupations.value.join(', ')}`,
      )}
      {fields.qualifying && (
        <>
          {fields.rates.length > 0 && (
            <Field
              id={`${prefix}-transition`}
              label={t('swRowE.transition')}
              hint={t('swRowE.transitionHint')}
            >
              <select
                {...fieldProps(`${prefix}-transition`, true)}
                value={String(evidence?.transitionSoc ?? '')}
                onChange={({ target }) =>
                  patch({
                    transitionSoc:
                      target.value === 'false'
                        ? false
                        : target.value || undefined,
                  })
                }
              >
                <option value="">{t('form.unknown')}</option>
                <option value="false">{t('form.no')}</option>
                {fields.rates.map(({ previousSoc }) => (
                  <option key={previousSoc} value={previousSoc}>
                    SOC 2010 {previousSoc}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {numeric('weeklyHours')}
          {numeric('eligiblePay', t('swRowE.payHint'))}
          {fields.acceptsAllowances &&
            numeric('eligibleAllowances', t('swRowE.allowanceHint'))}
          {fields.cappedPay &&
            numeric(
              'cappedPay',
              `${t('swRowE.cappedHint')} ${cl.values.skilledWorkerGeneralSalaryWeeklyHours.value}`,
            )}
          {fields.sameSponsor &&
            yesNo(
              form,
              `${prefix}-sponsor`,
              'swRowE.sameSponsor',
              evidence?.sameSponsor,
              (sameSponsor) => patch({ sameSponsor }),
            )}
          {fields.nationalRates.length > 0 && (
            <Field
              id={`${prefix}-national-rate`}
              label={t('swRowE.nationalPayRate')}
              hint={t('swRowE.nationalHint')}
            >
              <select
                {...fieldProps(`${prefix}-national-rate`, true)}
                value={fields.selectedNationalRate?.id ?? ''}
                onChange={({ target }) =>
                  patch({
                    nationalPayRateId: target.value || undefined,
                    nationalFte: undefined,
                  })
                }
              >
                <option value="">{t('form.unknown')}</option>
                {fields.nationalRates.map(({ id, label }) => (
                  <option key={id} value={id}>
                    {label[form.locale]}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {fields.nationalFte && numeric('nationalFte', t('swRowE.fteHint'))}
          {yesNo(
            form,
            `${prefix}-periods`,
            'swRowE.payPeriods',
            evidence?.payPeriodsMet,
            (payPeriodsMet) => patch({ payPeriodsMet }),
            t('swRowE.payPeriodsHint'),
          )}
        </>
      )}
    </>
  );
}
