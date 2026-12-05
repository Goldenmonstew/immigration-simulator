'use client';

import { Fragment } from 'react';
import { QuestionnaireShell } from '../../../components/questionnaire-shell';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import {
  canadaQuestionnaireSteps,
  type CanadaDraft,
} from '../../../lib/canada-draft';
import { canadaMachine } from '../../../lib/canada-machine';
import { canadaModule } from '../../../lib/canada-module';
import { today } from '../../../lib/dates';
import type { EditAction } from '../../../lib/machine';
import form from '../../simulate/form.module.css';
import styles from '../../japan/simulate/questionnaire.module.css';
import { MachineQuestions } from './fields';

function CanadaStep({
  draft,
  errors,
  update,
}: {
  draft: CanadaDraft;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<CanadaDraft>) => void;
}) {
  const { locale } = useTranslation();
  const day = today();
  const step = canadaMachine
    .steps(draft, locale, day)
    .find((item) => item.step === draft.step);
  // An edit the machine does not take leaves the draft as it is.
  const dispatch = (action: EditAction) => {
    const next = canadaMachine.applyEdit(draft, action, day);
    if (next !== draft) update(next);
  };
  return (
    <>
      {step?.hint && <p className={form.hint}>{step.hint}</p>}
      {canadaMachine
        .getQuestions(draft, draft.step, locale, day)
        .map((section) => {
          const fields = (
            <>
              {section.hint && <p className={form.hint}>{section.hint}</p>}
              <MachineQuestions
                questions={section.questions}
                errors={errors}
                dispatch={dispatch}
              />
            </>
          );
          if (!section.title)
            return <Fragment key={section.id}>{fields}</Fragment>;
          if (!section.collapsible)
            return (
              <section key={section.id} className={styles.section}>
                <h2>{section.title}</h2>
                {fields}
              </section>
            );
          // Errors from the last check keep the section open, also for a
          // row removed since then.
          const ids = section.questions.map(({ id }) => id);
          const hasError = Object.keys(errors).some((key) =>
            ids.some((id) => key === id || key.startsWith(`${id}-`)),
          );
          return (
            <details
              key={section.id}
              open={hasError || undefined}
              className={styles.evidence}
            >
              <summary>{section.title}</summary>
              {fields}
            </details>
          );
        })}
    </>
  );
}

export default function CanadaSimulatePage() {
  return (
    <QuestionnaireShell country={canadaModule} steps={canadaQuestionnaireSteps}>
      {(props) => <CanadaStep {...props} />}
    </QuestionnaireShell>
  );
}
