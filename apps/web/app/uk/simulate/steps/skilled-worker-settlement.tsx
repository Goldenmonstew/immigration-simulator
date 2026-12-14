'use client';

import { Fragment } from 'react';
import { skilledWorkerChildBirthFields } from '@uk-immigration/engine';
import type {
  ImmigrationEpisode,
  PersonTimeline,
  SkilledWorkerChildBirth,
  SkilledWorkerFiveYear,
  SkilledWorkerFiveYearLater,
  SkilledWorkerRowE,
} from '@uk-immigration/engine';
import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import type { TranslationKey } from '../../../../i18n';
import {
  skilledWorkerFiveYearQuestions,
  skilledWorkerSettlementQuestions,
} from '../../../../lib/questionnaire';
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
  values: Record<string, string> = {},
) {
  const text = Object.entries(values).reduce(
    (result, [name, value]) => result.replaceAll(`{${name}}`, value),
    form.t(label),
  );
  return (
    <Field id={id} label={text} hint={hint}>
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
  const filing = fields.confirmedFiling;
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
            {t(
              birth?.filing && !filing
                ? 'swSettlement.reviewDate'
                : 'swSettlement.filingDate',
            ).replace('{date}', simulationDate)}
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

const pounds = (value: number) => value.toLocaleString('en-GB');

/** HC 791 settlement after 5 years, answered for the simulation date. */
export function SkilledWorkerFiveYearFields({
  form,
  principal,
}: {
  form: FormKit;
  principal?: PersonTimeline;
}) {
  const { t, active, dispatch } = form;
  const timeline = principal ?? active.timeline;
  const fields = skilledWorkerFiveYearQuestions(
    timeline,
    active.simulationDate,
    principal ? form.draft.principalScreening : active.screening,
  );
  if (!fields) return null;
  // The filing the engine checks, which can follow the simulation date when
  // a later grant is needed (review221-1 problem 3).
  const { date } = fields;
  const answers = fields.confirmed;
  // Answers shown from a later filing of answers on another date (a filing
  // date now chosen as the simulation date) are edited there, keeping the
  // other date's answers (review221-5 risk 1).
  // So are answers for a later filing the stored answers move on to, still
  // unanswered (review221-6 risk).
  const stored = timeline.skilledWorkerFiveYear;
  const asLater =
    stored &&
    stored.date !== date &&
    (stored.later?.some((later) => later.date === date) ||
      skilledWorkerFiveYearQuestions(
        timeline,
        stored.date,
        principal ? form.draft.principalScreening : active.screening,
      )?.later.some((later) => later.date === date));
  const patch = (change: Partial<SkilledWorkerFiveYear>) => {
    if (stored && asLater) {
      const { refused, ...rest } = change;
      const entries = stored.later ?? [];
      const later = (
        entries.some((entry) => entry.date === date)
          ? entries.map((entry) =>
              entry.date === date ? { ...entry, ...rest } : entry,
            )
          : [...entries, { date, ...rest }]
      )
        .filter(
          (entry) =>
            entry.appliedBefore !== undefined ||
            entry.careEarnings !== undefined,
        )
        .sort((a, b) => a.date.localeCompare(b.date));
      dispatch({
        type: 'timeline',
        principal: !!principal,
        patch: {
          skilledWorkerFiveYear: {
            ...stored,
            // The refusal answered for the first filing holds for all.
            ...('refused' in change && { refused }),
            later: later.length ? later : undefined,
          },
        },
      });
      return;
    }
    const next = { ...answers, date, ...change };
    dispatch({
      type: 'timeline',
      principal: !!principal,
      // Every question back to unknown leaves no answer to carry to another
      // date (task 221, suggestion 3).
      patch: {
        skilledWorkerFiveYear:
          next.refused === undefined &&
          next.appliedBefore === undefined &&
          next.careEarnings === undefined
            ? undefined
            : next,
      },
    });
  };
  const prefix = `${principal ? 'principal-' : ''}sw-five-year`;
  const values = {
    from: cl.values.skilledWorkerEarnedSettlementFrom.value,
    cutoff: cl.values.skilledWorkerTransitionalApplicationsBefore.value,
    date,
    five: String(cl.values.skilledWorkerQualifyingYears.value),
    ten: String(cl.values.skilledWorkerQualifyingYearsTen.value),
    months: String(cl.values.skilledWorkerCareEarningsMonths.value),
    salary: pounds(cl.values.skilledWorkerFiveYearSalary.value),
    earnings: pounds(cl.values.skilledWorkerCareEarnings.value),
  };
  const hint = (key: TranslationKey) =>
    Object.entries(values).reduce(
      (text, [name, value]) => text.replaceAll(`{${name}}`, value),
      t(key),
    );
  return (
    <>
      {principal && <p>{t('swFiveYear.principal')}</p>}
      <p>
        {t(
          timeline.skilledWorkerFiveYear && !answers
            ? 'swSettlement.reviewDate'
            : 'swSettlement.filingDate',
        ).replace('{date}', date)}
      </p>
      {fields.refused &&
        yesNo(
          form,
          `${prefix}-refused`,
          'swFiveYear.refused',
          answers?.refused,
          (refused) => patch({ refused }),
          hint('swFiveYear.refusedHint'),
          values,
        )}
      {fields.appliedBefore &&
        yesNo(
          form,
          `${prefix}-applied-before`,
          'swFiveYear.appliedBefore',
          answers?.appliedBefore,
          (appliedBefore) => patch({ appliedBefore }),
          hint('swFiveYear.appliedBeforeHint'),
          values,
        )}
      {fields.careEarnings &&
        yesNo(
          form,
          `${prefix}-care-earnings`,
          'swFiveYear.careEarnings',
          answers?.careEarnings,
          (careEarnings) => patch({ careEarnings }),
          hint('swFiveYear.careEarningsHint'),
          values,
        )}
      {fields.later.map((later, index) => {
        // The answers above move the filing the engine checks to a later
        // date, asked for here and kept apart (review221-3 problem 1).
        const set = (change: Partial<SkilledWorkerFiveYearLater>) => {
          const first = timeline.skilledWorkerFiveYear!;
          const entry = { ...later.confirmed, date: later.date, ...change };
          const others = (first.later ?? []).filter(
            (other) => other.date !== later.date,
          );
          const kept =
            entry.appliedBefore === undefined &&
            entry.careEarnings === undefined
              ? others
              : [...others, entry].sort((a, b) => a.date.localeCompare(b.date));
          dispatch({
            type: 'timeline',
            principal: !!principal,
            patch: {
              skilledWorkerFiveYear: {
                ...first,
                later: kept.length ? kept : undefined,
              },
            },
          });
        };
        const at = { ...values, date: later.date };
        const id = `${prefix}-later-${index}`;
        return (
          <Fragment key={later.date}>
            <p>{t('swFiveYear.laterDate').replace('{date}', later.date)}</p>
            {later.appliedBefore &&
              yesNo(
                form,
                `${id}-applied-before`,
                'swFiveYear.appliedBefore',
                later.confirmed?.appliedBefore,
                (appliedBefore) => set({ appliedBefore }),
                hint('swFiveYear.appliedBeforeHint'),
                at,
              )}
            {later.careEarnings &&
              yesNo(
                form,
                `${id}-care-earnings`,
                'swFiveYear.careEarnings',
                later.confirmed?.careEarnings,
                (careEarnings) => set({ careEarnings }),
                hint('swFiveYear.careEarningsHint'),
                at,
              )}
          </Fragment>
        );
      })}
    </>
  );
}

export function SkilledWorkerRowEFields({
  form,
  episode,
  index,
  principal,
}: {
  form: FormKit;
  episode: ImmigrationEpisode;
  index: number;
  principal?: PersonTimeline;
}) {
  const { t, p, active, dispatch, updateEpisode, amount, errors, fieldProps } =
    form;
  const date = active.simulationDate;
  const fields = skilledWorkerSettlementQuestions(
    principal ?? active.timeline,
    date,
    principal ? form.draft.principalScreening : active.screening,
  );
  if (!fields) return null;
  const asksRetained = fields.retainedTier2Grants.includes(episode);
  const asksSalary = fields.current === episode && fields.applies;
  if (!asksRetained && !asksSalary) return null;
  const { confirmed: evidence } = fields;
  const update = (patch: Partial<ImmigrationEpisode>) => {
    if (principal) dispatch({ type: 'episode', index, patch, principal: true });
    else updateEpisode(index, patch);
  };
  const patch = (change: Partial<SkilledWorkerRowE>) =>
    update({
      skilledWorkerRowE: {
        ...(evidence?.date === date ? evidence : undefined),
        date,
        ...change,
      },
    });
  const prefix = `${principal ? 'principal-' : ''}episode-${index}-row-e`;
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
      {principal && asksSalary && <p>{t('swRowE.principal')}</p>}
      {asksRetained &&
        yesNo(
          form,
          `${prefix}-retained-application`,
          'swRowE.retainedApplication',
          episode.retainedTier2Application,
          (retainedTier2Application) => update({ retainedTier2Application }),
          t(principal ? 'swRowE.principalRetainedHint' : 'swRowE.retainedHint')
            .replace('{from}', episode.validFrom)
            .replace('{to}', episode.validTo)
            .replace('{date}', cl.values.skilledWorkerTier2ClosureDate.value)
            .replace('{time}', cl.values.skilledWorkerTier2ClosureTime.value),
        )}
      {asksSalary &&
        episode.skilledWorkerRowE?.qualifying !== undefined &&
        !evidence && (
          <p>{t('swSettlement.reviewDate').replace('{date}', date)}</p>
        )}
      {asksSalary &&
        yesNo(
          form,
          `${prefix}-qualifying`,
          'swRowE.qualifying',
          evidence?.qualifying,
          (qualifying) => patch({ qualifying }),
          t('swRowE.qualifyingHint')
            .replace('{date}', date)
            .replace(
              '{codes}',
              cl.values.skilledWorkerSettlementRowEOccupations.value.join(
                p.list,
              ),
            ),
        )}
      {asksSalary && fields.qualifying && (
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
          {numeric(
            'eligiblePay',
            `${t('swRowE.payHint')} ${t('episodes.settlementSalaryHint')}`,
          )}
          {fields.acceptsAllowances &&
            numeric('eligibleAllowances', t('swRowE.allowanceHint'))}
          {fields.cappedPay &&
            numeric(
              'cappedPay',
              t('swRowE.cappedHint').replace(
                '{hours}',
                String(cl.values.skilledWorkerGeneralSalaryWeeklyHours.value),
              ),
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
