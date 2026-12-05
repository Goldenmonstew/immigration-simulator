import {
  ukStudentFundsFields,
  usesUkStudentFunds,
  type ImmigrationEpisode,
  type UkStudentFundsAnswers,
} from '@uk-immigration/engine';
import { ukStudentFunds } from '@uk-immigration/policy-data';
import type { TranslationKey } from '../../../../i18n';
import { Field } from '../../../simulate/field';
import type { FormKit } from '../form-kit';
import { MAX_DATE } from '../../../../lib/questionnaire';

export function StudentFundsFields({
  form,
  episode,
  index,
}: {
  form: Pick<
    FormKit,
    't' | 'errors' | 'fieldProps' | 'amount' | 'updateEpisode'
  >;
  episode: ImmigrationEpisode;
  index: number;
}) {
  if (!usesUkStudentFunds(episode)) return null;
  const { t, errors, fieldProps, amount, updateEpisode } = form;
  const answers = episode.studentFunds ?? {};
  const fields = ukStudentFundsFields(answers);
  const cashBasisId = `episode-${index}-student-cashAmountBasis`;
  const { appliedOn, cashAmountBasis, cashAmountOn } = answers;
  const staleConversion =
    cashAmountBasis === 'converted' && cashAmountOn !== appliedOn;
  const displayedCashBasis = staleConversion ? '' : (cashAmountBasis ?? '');
  const missingEvidence =
    (fields.applicationKind && answers.applicationKind === undefined) ||
    (fields.residence && answers.residenceFrom === undefined) ||
    (fields.study && answers.studyType === undefined) ||
    (fields.fees && answers.outstandingFees === undefined) ||
    (fields.course &&
      (answers.courseMonths === undefined ||
        answers.accommodationDeposit === undefined)) ||
    (fields.funds &&
      (answers.cash === undefined ||
        answers.officialSponsorship === undefined ||
        answers.studentLoan === undefined)) ||
    (fields.cashDates &&
      (!answers.cashFrom || !answers.cashThrough || !answers.cashEvidenceOn)) ||
    (fields.loanDate && !answers.loanLetterOn);
  function change<K extends keyof UkStudentFundsAnswers>(
    key: K,
    value: UkStudentFundsAnswers[K],
  ) {
    updateEpisode(index, { studentFunds: { ...answers, [key]: value } });
  }
  const idFor = (key: keyof UkStudentFundsAnswers) =>
    `episode-${index}-student-${key}`;
  const label = (key: Exclude<keyof UkStudentFundsAnswers, 'cashAmountOn'>) =>
    t(`studentFunds.${key}`);

  function choice<K extends 'applicationKind' | 'studyType'>(
    key: K,
    options: readonly NonNullable<UkStudentFundsAnswers[K]>[],
    hint?: string,
  ) {
    const id = idFor(key);
    return (
      <Field id={id} label={label(key)} hint={hint} error={errors[id]}>
        <select
          {...fieldProps(id, !!hint)}
          value={answers[key] ?? ''}
          onChange={(event) =>
            change(
              key,
              options.find((option) => option === event.target.value),
            )
          }
        >
          <option value="">{t('form.choose')}</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {t(`studentFunds.${option}` as TranslationKey)}
            </option>
          ))}
        </select>
      </Field>
    );
  }

  function date(
    key:
      | 'appliedOn'
      | 'residenceFrom'
      | 'cashFrom'
      | 'cashThrough'
      | 'cashEvidenceOn'
      | 'loanLetterOn',
    hint?: string,
  ) {
    const id = idFor(key);
    return (
      <Field id={id} label={label(key)} hint={hint} error={errors[id]}>
        <input
          {...fieldProps(id, !!hint)}
          type="date"
          value={answers[key] ?? ''}
          onChange={(event) => change(key, event.target.value || undefined)}
          max={MAX_DATE}
        />
      </Field>
    );
  }

  function number(
    key:
      | 'courseMonths'
      | 'outstandingFees'
      | 'accommodationDeposit'
      | 'cash'
      | 'officialSponsorship'
      | 'studentLoan',
    hint: string,
  ) {
    const id = idFor(key);
    return (
      <Field id={id} label={label(key)} hint={hint} error={errors[id]}>
        <input
          {...fieldProps(id, true)}
          type="number"
          min={0}
          step={key === 'courseMonths' ? 'any' : '0.01'}
          value={answers[key] ?? ''}
          onChange={(event) => {
            const value = amount(event.target.value);
            // SRC-715 FIN 1.1–1.3 ties the rate to the application date.
            if (
              key === 'cash' &&
              value !== answers.cash &&
              (staleConversion || (!cashAmountBasis && (value ?? 0) > 0))
            ) {
              updateEpisode(index, {
                studentFunds: {
                  ...answers,
                  cash: value,
                  cashAmountBasis: 'unconfirmed',
                  cashAmountOn: undefined,
                },
              });
            } else {
              change(key, value);
            }
          }}
        />
      </Field>
    );
  }

  return (
    <>
      <p>{t('studentFunds.intro')}</p>
      {missingEvidence && <p>{t('studentFunds.shareEvidenceHint')}</p>}
      {date(
        'appliedOn',
        answers.appliedOn &&
          t('studentFunds.filingDateHint').replace('{date}', answers.appliedOn),
      )}
      {fields.applicationKind &&
        choice('applicationKind', ukStudentFunds.exemptions.applicationKinds)}
      {fields.residence &&
        date('residenceFrom', t('studentFunds.residenceHint'))}
      {fields.study && (
        <>
          <p>{t('studentFunds.differentialEvidenceHint')}</p>
          {choice(
            'studyType',
            ukStudentFunds.course.types,
            t('studentFunds.studyTypeHint'),
          )}
        </>
      )}
      {fields.fees &&
        number(
          'outstandingFees',
          t(
            fields.course
              ? 'studentFunds.feesHint'
              : 'studentFunds.boardingFeesHint',
          ),
        )}
      {fields.course && (
        <>
          {number('courseMonths', t('studentFunds.courseHint'))}
          {number('accommodationDeposit', t('studentFunds.depositHint'))}
        </>
      )}
      {fields.funds && (
        <>
          {number('cash', t('studentFunds.cashHint'))}
          {fields.cashDates && (
            <Field
              id={cashBasisId}
              label={t('studentFunds.cashAmountBasis')}
              hint={t('studentFunds.cashAmountBasisHint')}
              error={errors[cashBasisId]}
            >
              <select
                {...fieldProps(cashBasisId, true)}
                value={displayedCashBasis}
                onChange={(event) => {
                  const basis = ukStudentFunds.cash.amountBases.find(
                    (entry) => entry === event.target.value,
                  );
                  if (basis === undefined) return;
                  updateEpisode(index, {
                    studentFunds: {
                      ...answers,
                      cashAmountBasis: basis,
                      cashAmountOn:
                        basis === 'converted' ? appliedOn : cashAmountOn,
                    },
                  });
                }}
              >
                <option value="" disabled>
                  {t('form.choose')}
                </option>
                {ukStudentFunds.cash.amountBases.map((basis) => (
                  <option key={basis} value={basis}>
                    {t(`studentFunds.${basis}`).replace(
                      '{date}',
                      appliedOn ?? '',
                    )}
                  </option>
                ))}
              </select>
            </Field>
          )}
          {fields.cashDates && date('cashFrom')}
          {fields.cashDates && date('cashThrough')}
          {fields.cashDates &&
            date('cashEvidenceOn', t('studentFunds.cashEvidenceHint'))}
          {number('officialSponsorship', t('studentFunds.sponsorshipHint'))}
          {number('studentLoan', t('studentFunds.loanHint'))}
          {fields.loanDate && date('loanLetterOn')}
        </>
      )}
    </>
  );
}
