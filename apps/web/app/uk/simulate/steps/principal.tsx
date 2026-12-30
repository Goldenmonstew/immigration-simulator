'use client';

import site from '../../../site.module.css';
import type { FormKit } from '../form-kit';
import { laterDependant, screeningRisk } from '../../../../lib/questionnaire';
import { SkilledWorkerChildBirthFields } from './skilled-worker-settlement';
import { Field } from '../../../simulate/field';

/** What the principal's answers are for, how far they are, and the way in. */
export function PrincipalQuestion({ form }: { form: FormKit }) {
  const { t, draft, dispatch, errors, setErrors, fieldProps } = form;
  const later = laterDependant(draft);
  const entry = t(draft.principal ? 'principal.edit' : 'principal.start');
  return (
    <>
      <p>
        {later
          ? t('principal.laterHint').replaceAll('{date}', later.validFrom)
          : t('principal.hint')}
      </p>
      <p>
        {t(
          later && screeningRisk(draft.principalScreening)
            ? 'principal.laterStopped'
            : draft.principalCompleted
              ? 'principal.saved'
              : !later
                ? 'principal.incomplete'
                : draft.principal
                  ? 'principal.laterIncomplete'
                  : 'principal.laterEmpty',
        )}
      </p>
      <Field
        id="principal"
        label={t('step.principal')}
        error={errors.principal}
      >
        <button
          {...fieldProps('principal')}
          type="button"
          // Its label would be read out in place of the words on it.
          aria-label={entry}
          className={site.secondary}
          onClick={() => {
            setErrors({});
            dispatch({ type: 'principal-start' });
          }}
        >
          {entry}
        </button>
      </Field>
    </>
  );
}

export function PrincipalStep({ form }: { form: FormKit }) {
  return (
    <>
      <PrincipalQuestion form={form} />
      <SkilledWorkerChildBirthFields form={form} />
    </>
  );
}
