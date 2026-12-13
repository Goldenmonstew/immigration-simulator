'use client';

import { Fragment } from 'react';
import { QuestionnaireShell } from '../../../components/questionnaire-shell';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import { today } from '../../../lib/dates';
import { irelandSteps, type IrelandDraft } from '../../../lib/ireland-draft';
import {
  irelandMachine,
  irelandSectionFieldIds,
} from '../../../lib/ireland-machine';
import { irelandModule } from '../../../lib/ireland-module';
import type { EditAction } from '../../../lib/machine';
import form from '../../simulate/form.module.css';
import styles from './questionnaire.module.css';
import { IrelandQuestions } from './fields';

interface StepProps {
  draft: IrelandDraft;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<IrelandDraft>) => void;
}

function IrelandStep({ draft, errors, update }: StepProps) {
  const { locale } = useTranslation();
  const day = today();
  const step = irelandMachine
    .steps(draft, locale, day)
    .find((item) => item.step === draft.step);
  // An edit the machine does not take leaves the draft as it is. Answers
  // sit at the top of the draft, so one the machine removed is cleared.
  const dispatch = (action: EditAction) => {
    const next = irelandMachine.applyEdit(draft, action, day);
    if (next === draft) return;
    const patch: Partial<IrelandDraft> = { ...next };
    for (const key of Object.keys(draft) as (keyof IrelandDraft)[])
      if (!(key in next)) patch[key] = undefined;
    update(patch);
  };
  return (
    <>
      {step?.hint && <p className={form.hint}>{step.hint}</p>}
      {irelandMachine
        .getQuestions(draft, draft.step, locale, day)
        .map((section) => {
          const fields = (
            <IrelandQuestions
              questions={section.questions}
              errors={errors}
              dispatch={dispatch}
            />
          );
          if (!section.title)
            return <Fragment key={section.id}>{fields}</Fragment>;
          // Errors from the last check keep the section open, also for a
          // row removed or a question hidden since then.
          const ids = irelandSectionFieldIds(draft.step, section.id);
          const open = Object.keys(errors).some((key) =>
            ids.some((id) => key === id || key.startsWith(`${id}-`)),
          );
          return (
            <details
              key={section.id}
              open={open || undefined}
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

export default function IrelandSimulatePage() {
  return (
    <QuestionnaireShell country={irelandModule} steps={irelandSteps}>
      {(props) => <IrelandStep {...props} />}
    </QuestionnaireShell>
  );
}
