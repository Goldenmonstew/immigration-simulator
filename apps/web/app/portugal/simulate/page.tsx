'use client';

import { Fragment } from 'react';
import { QuestionnaireShell } from '../../../components/questionnaire-shell';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import { today } from '../../../lib/dates';
import type { EditAction, Question } from '../../../lib/machine';
import {
  portugalStepList,
  type PortugalDraft,
} from '../../../lib/portugal-draft';
import {
  portugalMachine,
  portugalSectionQuestionIds,
} from '../../../lib/portugal-machine';
import { portugalModule } from '../../../lib/portugal-module';
import form from '../../simulate/form.module.css';
import styles from '../../japan/simulate/questionnaire.module.css';
import { PortugalQuestions, isRoutes } from './fields';

interface StepProps {
  draft: PortugalDraft;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<PortugalDraft>) => void;
}

function PortugalStep({ draft, errors, update }: StepProps) {
  const { locale } = useTranslation();
  const day = today();
  const step = portugalMachine
    .steps(draft, locale, day)
    .find((item) => item.step === draft.step);
  const sectionIds = portugalSectionQuestionIds(draft, draft.step);
  // An edit the machine does not take leaves the draft as it is. The shell
  // merges the patch into the draft, so answers the machine removed at the
  // draft root are sent as undefined.
  const dispatch = (action: EditAction) => {
    const next = portugalMachine.applyEdit(draft, action, day);
    if (next === draft) return;
    const patch: Partial<PortugalDraft> = { ...next };
    for (const key of Object.keys(draft) as (keyof PortugalDraft)[])
      if (!(key in next)) patch[key] = undefined;
    update(patch);
  };
  const fields = (questions: Question[]) => (
    <PortugalQuestions
      questions={questions}
      errors={errors}
      dispatch={dispatch}
    />
  );
  return (
    <>
      {step?.hint && <p className={form.hint}>{step.hint}</p>}
      {portugalMachine
        .getQuestions(draft, draft.step, locale, day)
        .map(({ id, title, questions }) => {
          // The routes stand apart from the first step's other questions.
          if (!title)
            return (
              <Fragment key={id}>
                <div>{fields(questions.filter((q) => !isRoutes(q)))}</div>
                {fields(questions.filter(isRoutes))}
              </Fragment>
            );
          // Errors from the last check keep the section open, also for a row
          // removed or a question hidden since then.
          const open = Object.keys(errors).some((key) =>
            sectionIds[id].some(
              (field) => key === field || key.startsWith(`${field}-`),
            ),
          );
          return (
            <details
              key={id}
              open={open || undefined}
              className={styles.evidence}
            >
              <summary>{title}</summary>
              {fields(questions)}
            </details>
          );
        })}
    </>
  );
}

export default function PortugalSimulatePage() {
  return (
    <QuestionnaireShell country={portugalModule} steps={portugalStepList}>
      {(props) => <PortugalStep {...props} />}
    </QuestionnaireShell>
  );
}
