'use client';

import { Fragment } from 'react';
import { QuestionnaireShell } from '../../../components/questionnaire-shell';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import { today } from '../../../lib/dates';
import {
  japanStepErrors,
  japanSteps,
  type JapanDraft,
} from '../../../lib/japan-draft';
import { japanMachine } from '../../../lib/japan-machine';
import { japanModule } from '../../../lib/japan-module';
import type { EditAction } from '../../../lib/machine';
import {
  MachineQuestions,
  type MachineTexts,
} from '../../canada/simulate/fields';
import form from '../../simulate/form.module.css';
import styles from './questionnaire.module.css';

// The Japan questionnaire's own words around the questions.
const texts: MachineTexts = {
  choose: 'jp.form.choose',
  unknown: 'jp.form.unknown',
  add: 'jp.form.add',
  remove: 'jp.form.remove',
  noRecords: 'jp.form.noRecords',
  resetRecords: 'jp.form.resetRecords',
  emptyConfirmed: 'jp.form.emptyConfirmed',
};

const departureId = 'jp-travel-deemed-departureOn';
const departedId = 'jp-travel-deemed-alreadyDeparted';

function JapanStep({
  draft,
  errors,
  update,
}: {
  draft: JapanDraft;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<JapanDraft>) => void;
}) {
  const { locale } = useTranslation();
  const day = today();
  const step = japanMachine
    .steps(draft, locale, day)
    .find((item) => item.step === draft.step);
  // An edit the machine does not take leaves the draft as it is. The shell
  // marks an edited draft unfinished itself.
  const dispatch = (action: EditAction) => {
    const next = japanMachine.applyEdit(draft, action, day);
    if (next !== draft) update({ ...next, completed: draft.completed });
  };
  const sections = japanMachine.getQuestions(draft, draft.step, locale, day);
  // The route error from the last check goes once a route is chosen.
  const routes = sections[0]?.questions.find(({ id }) => id === 'jp-routes');
  const shown =
    routes?.state === 'answered'
      ? Object.fromEntries(
          Object.entries(errors).filter(([id]) => id !== 'jp-routes'),
        )
      : errors;
  // A future departure answered as already made asks again only once the
  // last check has reported it; the machine asks while the draft fails.
  const futureFact = 'jp.error.futureFact';
  const hideDeparted =
    japanStepErrors(draft, draft.step, day)[departureId] === futureFact &&
    errors[departureId] !== futureFact;
  return (
    <>
      {step?.hint && <p className={form.hint}>{step.hint}</p>}
      {sections.map((section, index) => {
        const fields = (
          <>
            <MachineQuestions
              questions={section.questions.filter(
                ({ id }) => !hideDeparted || id !== departedId,
              )}
              errors={shown}
              dispatch={dispatch}
              texts={texts}
            />
            {section.hint && <p className={form.hint}>{section.hint}</p>}
          </>
        );
        // The questions at the top of a step stand alone; a later untitled
        // section keeps its own block.
        if (!section.title)
          return index ? (
            <section key={section.id} className={styles.section}>
              {fields}
            </section>
          ) : (
            <Fragment key={section.id}>{fields}</Fragment>
          );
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

export default function JapanSimulatePage() {
  return (
    <QuestionnaireShell country={japanModule} steps={japanSteps}>
      {(props) => <JapanStep {...props} />}
    </QuestionnaireShell>
  );
}
