'use client';

import { Fragment } from 'react';
import { QuestionnaireShell } from '../../../components/questionnaire-shell';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import { today } from '../../../lib/dates';
import type { EditAction } from '../../../lib/machine';
import { nzSteps, type NzDraft } from '../../../lib/new-zealand-draft';
import { newZealandMachine } from '../../../lib/new-zealand-machine';
import { newZealandModule } from '../../../lib/new-zealand-module';
import form from '../../simulate/form.module.css';
import { NzQuestions } from './questions';

function NzStep({
  draft,
  errors,
  update,
}: {
  draft: NzDraft;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<NzDraft>) => void;
}) {
  const { locale } = useTranslation();
  const day = today();
  const step = newZealandMachine
    .steps(draft, locale, day)
    .find((item) => item.step === draft.step);
  // An edit the machine does not take leaves the draft as it is. The shell
  // marks an edited draft as not completed.
  const dispatch = (action: EditAction) => {
    const next = newZealandMachine.applyEdit(draft, action, day);
    if (next !== draft)
      update({
        simulationDate: next.simulationDate,
        goals: next.goals,
        answers: next.answers,
      });
  };
  return (
    <>
      {step?.hint && <p className={form.hint}>{step.hint}</p>}
      {newZealandMachine
        .getQuestions(draft, draft.step, locale, day)
        .map((section) => (
          <Fragment key={section.id}>
            {section.hint && <p className={form.hint}>{section.hint}</p>}
            <NzQuestions
              questions={section.questions}
              errors={errors}
              dispatch={dispatch}
            />
            {section.notice && (
              <p className={form.hint} role="status">
                {section.notice}
              </p>
            )}
          </Fragment>
        ))}
    </>
  );
}

export default function NewZealandSimulatePage() {
  return (
    <QuestionnaireShell country={newZealandModule} steps={nzSteps}>
      {(props) => <NzStep {...props} />}
    </QuestionnaireShell>
  );
}
