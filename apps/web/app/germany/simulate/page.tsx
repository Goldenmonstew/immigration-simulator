'use client';

import { Fragment } from 'react';
import { QuestionnaireShell } from '../../../components/questionnaire-shell';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import { today } from '../../../lib/dates';
import { germanySteps, type GermanyDraft } from '../../../lib/germany-draft';
import {
  germanyMachine,
  germanySectionQuestionIds,
} from '../../../lib/germany-machine';
import { germanyModule } from '../../../lib/germany-module';
import type { EditAction } from '../../../lib/machine';
import form from '../../simulate/form.module.css';
import { GermanyQuestions } from './fields';
import styles from './questionnaire.module.css';

interface StepProps {
  draft: GermanyDraft;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<GermanyDraft>) => void;
}

function GermanyStep({ draft, errors, update }: StepProps) {
  const { locale } = useTranslation();
  const day = today();
  const step = germanyMachine
    .steps(draft, locale, day)
    .find((item) => item.step === draft.step);
  const sectionIds = germanySectionQuestionIds(draft, draft.step);
  // An edit the machine does not take leaves the draft as it is.
  const dispatch = (action: EditAction) => {
    const next = germanyMachine.applyEdit(draft, action, day);
    if (next !== draft) update(next);
  };
  return (
    <div className={styles.steps}>
      {step?.hint && <p className={form.hint}>{step.hint}</p>}
      {germanyMachine
        .getQuestions(draft, draft.step, locale, day)
        .map((section) => {
          const fields = (
            <>
              {section.hint && <p>{section.hint}</p>}
              <GermanyQuestions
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
          // row removed or a question hidden since then.
          const ids = sectionIds[section.id];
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
    </div>
  );
}

export default function GermanySimulatePage() {
  return (
    <QuestionnaireShell country={germanyModule} steps={germanySteps}>
      {(props) => <GermanyStep {...props} />}
    </QuestionnaireShell>
  );
}
