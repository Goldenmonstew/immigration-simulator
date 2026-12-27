'use client';

import { Fragment } from 'react';
import { skilledWorkerChildBirthFields } from '@uk-immigration/engine';
import type {
  ImmigrationEpisode,
  PersonTimeline,
  SkilledWorkerChildBirth,
  SkilledWorkerFiveYear,
  SkilledWorkerFiveYearFiling,
  SkilledWorkerRowE,
} from '@uk-immigration/engine';
import { currentLaw2026_11 as cl } from '@uk-immigration/policy-data';
import type { TranslationKey } from '../../../../i18n';
import {
  skilledWorkerFiveYearQuestions,
  skilledWorkerSettlementQuestions,
} from '../../../../lib/questionnaire';
import { Field } from '../../../simulate/field';
import type { QuestionKit } from '../question-kit';

const answerValue = (value: boolean | undefined) =>
  value === undefined ? '' : value ? 'yes' : 'no';

function yesNo(
  form: QuestionKit,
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

export function SkilledWorkerChildBirthFields({ form }: { form: QuestionKit }) {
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

const answeredOn = (entry?: Partial<SkilledWorkerFiveYearFiling>) =>
  entry?.appliedBefore !== undefined || entry?.careEarnings !== undefined;

/** `answers` with the answers for a filing on `date` changed. */
function withFiling(
  answers: SkilledWorkerFiveYear | undefined,
  date: string,
  change: Partial<SkilledWorkerFiveYearFiling>,
): SkilledWorkerFiveYear {
  if (!answers) return { date, ...change };
  if (answers.date === date) return { ...answers, ...change };
  const filings = answers.filings ?? [];
  const own = filings.find((entry) => entry.date === date);
  return {
    ...answers,
    filings: [
      ...filings.filter((entry) => entry !== own),
      { ...own, date, ...change },
    ].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/**
 * Drops the dates left unknown; every question back to unknown leaves no
 * answer to carry to another date (task 221, suggestion 3).
 */
function tidyFiveYear(answers: SkilledWorkerFiveYear) {
  const filings = answers.filings?.filter(answeredOn);
  const next = { ...answers, filings: filings?.length ? filings : undefined };
  return next.refused === undefined && !answeredOn(next) && !next.filings
    ? undefined
    : next;
}

/** HC 791 settlement after 5 years, answered for the simulation date. */
export function SkilledWorkerFiveYearFields({
  form,
  principal,
  compared,
}: {
  form: QuestionKit;
  principal?: PersonTimeline;
  /** In a comparison, which asks about a refusal itself. */
  compared?: boolean;
}) {
  const { t, active, dispatch } = form;
  const timeline = principal ?? active.timeline;
  const fields = skilledWorkerFiveYearQuestions(
    timeline,
    active.simulationDate,
    principal ? form.draft.principalScreening : active.screening,
  );
  if (!fields || (compared && !fields.appliedBefore && !fields.careEarnings))
    return null;
  // The first filing the engine checks, which can follow the simulation
  // date when a later grant is needed (review221-1 problem 3).
  const { date } = fields;
  const answers = fields.confirmed;
  const stored = timeline.skilledWorkerFiveYear;
  const save = (next: SkilledWorkerFiveYear) =>
    dispatch({
      type: 'timeline',
      principal: !!principal,
      patch: { skilledWorkerFiveYear: tidyFiveYear(next) },
    });
  // The refusal is one answer for every filing date; the other answers are
  // kept per filing date, whichever simulation date they were given on
  // (review221-7).
  const setRefused = (refused: boolean | undefined) =>
    save({ date, ...stored, refused, refusedAssumed: undefined });
  const setOn =
    (on: string) => (change: Partial<SkilledWorkerFiveYearFiling>) =>
      save(withFiling(stored, on, change));
  const prefix = `${principal ? 'principal-' : ''}sw-five-year`;
  const months = cl.values.skilledWorkerCareEarningsMonths.value;
  const earnings = cl.values.skilledWorkerCareEarnings.value;
  // The example of an adjustment under SW 23A.7(a): away for a month less than
  // the most it covers.
  const absenceLimit = cl.values.skilledWorkerCareAbsenceMonths.value;
  const absent = absenceLimit - 1;
  const worked = months - absent;
  const values = {
    from: cl.values.skilledWorkerEarnedSettlementFrom.value,
    cutoff: cl.values.skilledWorkerTransitionalApplicationsBefore.value,
    date,
    five: String(cl.values.skilledWorkerQualifyingYears.value),
    ten: String(cl.values.skilledWorkerQualifyingYearsTen.value),
    months: String(months),
    salary: pounds(cl.values.skilledWorkerFiveYearSalary.value),
    earnings: pounds(earnings),
    absenceLimit: String(absenceLimit),
    absent: String(absent),
    worked: String(worked),
    share: pounds(Math.round((earnings * worked) / months)),
  };
  const hint = (key: TranslationKey) =>
    Object.entries(values).reduce(
      (text, [name, value]) => text.replaceAll(`{${name}}`, value),
      t(key),
    );
  // Answers given only for other filing dates, where this date asks for
  // its own; the refusal alone is one answer for every date (review221-8
  // suggestion).
  const review =
    (fields.appliedBefore || fields.careEarnings) &&
    !answeredOn(answers) &&
    !!stored &&
    [stored, ...(stored.filings ?? [])].some(answeredOn);
  return (
    <>
      {principal && <p>{t('swFiveYear.principal')}</p>}
      <p>
        {t(
          review ? 'swSettlement.reviewDate' : 'swSettlement.filingDate',
        ).replace('{date}', date)}
      </p>
      {/* A refusal is asked about while the 5-year route is open. */}
      {compared && fields.refused && <p>{hint('swFiveYear.premise')}</p>}
      {fields.refused &&
        !compared &&
        yesNo(
          form,
          `${prefix}-refused`,
          'swFiveYear.refused',
          answers?.refused,
          setRefused,
          (stored?.refusedAssumed ? t('swFiveYear.refusedAssumed') : '') +
            hint('swFiveYear.refusedHint'),
          values,
        )}
      {fields.appliedBefore &&
        yesNo(
          form,
          `${prefix}-applied-before`,
          'swFiveYear.appliedBefore',
          answers?.appliedBefore,
          (appliedBefore) => setOn(date)({ appliedBefore }),
          hint('swFiveYear.appliedBeforeHint'),
          values,
        )}
      {fields.careEarnings &&
        yesNo(
          form,
          `${prefix}-care-earnings`,
          'swFiveYear.careEarnings',
          answers?.careEarnings,
          (careEarnings) => setOn(date)({ careEarnings }),
          hint('swFiveYear.careEarningsHint'),
          values,
        )}
      {fields.later.map((later, index) => {
        // The answers above move the filing the engine checks to a later
        // date, asked for here (review221-3 problem 1).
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
                (appliedBefore) => setOn(later.date)({ appliedBefore }),
                hint('swFiveYear.appliedBeforeHint'),
                at,
              )}
            {later.careEarnings &&
              yesNo(
                form,
                `${id}-care-earnings`,
                'swFiveYear.careEarnings',
                later.confirmed?.careEarnings,
                (careEarnings) => setOn(later.date)({ careEarnings }),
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
  compared,
}: {
  form: QuestionKit;
  episode: ImmigrationEpisode;
  index: number;
  principal?: PersonTimeline;
  /** In a comparison: only what is answered for its date. */
  compared?: boolean;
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
  const asksRetained =
    !compared && fields.retainedTier2Grants.includes(episode);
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
            // Not the end a comparison assumes.
            .replace('{to}', episode.recordedTo ?? episode.validTo)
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
