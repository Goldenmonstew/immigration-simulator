'use client';

import site from '../../../site.module.css';
import type { FormKit } from '../form-kit';
import { laterDependant, screeningRisk } from '../../../../lib/questionnaire';
import { SkilledWorkerChildBirthFields } from './skilled-worker-settlement';
import { Field } from '../../../simulate/field';

export function PrincipalStep({ form }: { form: FormKit }) {
  const { t, draft, dispatch, errors, setErrors, fieldProps } = form;
  const later = laterDependant(draft);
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
          className={site.secondary}
          onClick={() => {
            setErrors({});
            dispatch({ type: 'principal-start' });
          }}
        >
          {t(draft.principal ? 'principal.edit' : 'principal.start')}
        </button>
      </Field>
      <SkilledWorkerChildBirthFields form={form} />
    </>
  );
}
