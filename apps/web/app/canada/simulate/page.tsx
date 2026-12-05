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
import type { EditAction, Question } from '../../../lib/machine';
import form from '../../simulate/form.module.css';
import styles from '../../japan/simulate/questionnaire.module.css';
import { MachineQuestions } from './fields';

// A question's id and the ids of the questions inside it.
function questionIds(question: Question): string[] {
  const inner =
    question.type === 'group' || question.type === 'set'
      ? question.children
      : question.type === 'list'
        ? question.rows
        : [];
  return [question.id, ...inner.flatMap(questionIds)];
}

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
          const ids = section.questions.flatMap(questionIds);
          const hasError = Object.keys(errors).some((key) => ids.includes(key));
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
