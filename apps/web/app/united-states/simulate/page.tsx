'use client';

import { QuestionnaireShell } from '../../../components/questionnaire-shell';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import { today } from '../../../lib/dates';
import type { EditAction } from '../../../lib/machine';
import {
  unitedStatesSteps,
  type UsDraft,
} from '../../../lib/united-states-draft';
import { unitedStatesMachine } from '../../../lib/united-states-machine';
import { unitedStatesModule } from '../../../lib/united-states-module';
import form from '../../simulate/form.module.css';
import { UnitedStatesQuestions } from './fields';
import styles from './questionnaire.module.css';

function UnitedStatesStep({
  draft,
  errors,
  update,
}: {
  draft: UsDraft;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<UsDraft>) => void;
}) {
  const { t, locale } = useTranslation();
  const day = today();
  const step = unitedStatesMachine
    .steps(draft, locale, day)
    .find((item) => item.step === draft.step);
  // An edit the machine does not take leaves the draft as it is. The shell
  // merges the patch, so an answer the machine removed is cleared here.
  const dispatch = (action: EditAction) => {
    const next = unitedStatesMachine.applyEdit(draft, action, day);
    if (next === draft) return;
    const patch: Partial<UsDraft> = { ...next };
    for (const key of Object.keys(draft) as (keyof UsDraft)[])
      if (!(key in next)) patch[key] = undefined;
    update(patch);
  };
  return (
    <>
      <p className={form.hint}>{t('us.form.optional')}</p>
      {step?.hint && <p>{step.hint}</p>}
      {unitedStatesMachine
        .getQuestions(draft, draft.step, locale, day)
        .map((section) => (
          <section key={section.id} className={styles.section}>
            {section.title && <h2>{section.title}</h2>}
            <UnitedStatesQuestions
              questions={section.questions}
              errors={errors}
              dispatch={dispatch}
            />
          </section>
        ))}
    </>
  );
}

export default function UnitedStatesSimulatePage() {
  return (
    <QuestionnaireShell country={unitedStatesModule} steps={unitedStatesSteps}>
      {(props) => <UnitedStatesStep {...props} />}
    </QuestionnaireShell>
  );
}
