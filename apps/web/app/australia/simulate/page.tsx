'use client';

import { QuestionnaireShell } from '../../../components/questionnaire-shell';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import {
  australiaSteps,
  type AustraliaDraft,
} from '../../../lib/australia-draft';
import { australiaMachine } from '../../../lib/australia-machine';
import { australiaModule } from '../../../lib/australia-module';
import { today } from '../../../lib/dates';
import type { EditAction } from '../../../lib/machine';
import form from '../../simulate/form.module.css';
import styles from '../../japan/simulate/questionnaire.module.css';
import { AustraliaQuestions } from './fields';

// The shell merges a patch into the draft, so answers the edit removed are
// cleared explicitly.
function patchOf(draft: AustraliaDraft, next: AustraliaDraft) {
  const patch: Record<string, unknown> = { ...next };
  for (const key of Object.keys(draft))
    if (!(key in next)) patch[key] = undefined;
  return patch as Partial<AustraliaDraft>;
}

function AustraliaStep({
  draft,
  errors,
  update,
}: {
  draft: AustraliaDraft;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<AustraliaDraft>) => void;
}) {
  const { locale } = useTranslation();
  const day = today();
  const step = australiaMachine
    .steps(draft, locale, day)
    .find((item) => item.step === draft.step);
  // An edit the machine does not take leaves the draft as it is.
  const dispatch = (action: EditAction) => {
    const next = australiaMachine.applyEdit(draft, action, day);
    if (next !== draft) update(patchOf(draft, next));
  };
  return (
    <>
      {step?.hint && <p className={form.hint}>{step.hint}</p>}
      {australiaMachine
        .getQuestions(draft, draft.step, locale, day)
        .map((section) => (
          <section key={section.id} className={styles.section}>
            {section.title && <h2>{section.title}</h2>}
            {section.hint && <p className={form.hint}>{section.hint}</p>}
            <AustraliaQuestions
              questions={section.questions}
              errors={errors}
              dispatch={dispatch}
            />
          </section>
        ))}
    </>
  );
}

export default function AustraliaSimulatePage() {
  return (
    <QuestionnaireShell country={australiaModule} steps={australiaSteps}>
      {(props) => <AustraliaStep {...props} />}
    </QuestionnaireShell>
  );
}
