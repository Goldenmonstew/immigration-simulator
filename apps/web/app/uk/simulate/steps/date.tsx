'use client';

import {
  familyMaintenancePrincipal,
  needsPrincipal,
  visibleIncomeYears,
} from '../../../../lib/questionnaire';
import site from '../../../site.module.css';
import type { FormKit } from '../form-kit';
import type { QuestionKit } from '../question-kit';
import { FamilyMaintenanceFields } from './family-maintenance';
import {
  SkilledWorkerChildBirthFields,
  SkilledWorkerFiveYearFields,
  SkilledWorkerRowEFields,
} from './skilled-worker-settlement';

/**
 * The questions answered for the simulation date, asked again for another one.
 * A comparison (`compared`) shows them under the date it moves to.
 */
export function DatedFields({
  form,
  compared,
}: {
  form: QuestionKit;
  compared?: boolean;
}) {
  const { draft, active } = form;
  const maintenancePrincipal = familyMaintenancePrincipal(draft);
  const principal =
    needsPrincipal(draft) && draft.principalScreening?.criminality !== 'yes'
      ? draft.principal
      : undefined;
  return (
    <>
      <FamilyMaintenanceFields form={form} review />
      {maintenancePrincipal && (
        <FamilyMaintenanceFields
          form={form}
          review
          principal={maintenancePrincipal}
        />
      )}
      <SkilledWorkerChildBirthFields form={form} />
      {active.timeline.episodes.map((episode, index) => (
        <SkilledWorkerRowEFields
          key={index}
          form={form}
          episode={episode}
          index={index}
          compared={compared}
        />
      ))}
      {principal?.episodes.map((episode, index) => (
        <SkilledWorkerRowEFields
          key={index}
          form={form}
          episode={episode}
          index={index}
          principal={principal}
          compared={compared}
        />
      ))}
      <SkilledWorkerFiveYearFields form={form} compared={compared} />
      {principal && (
        <SkilledWorkerFiveYearFields
          form={form}
          principal={principal}
          compared={compared}
        />
      )}
    </>
  );
}

export function DateStep({ form }: { form: FormKit }) {
  const { t, p, draft, dispatch, active, goTo, dateField } = form;
  return (
    <>
      <p>{t('date.hint')}</p>
      {dateField(
        'simulationDate',
        t('date.label'),
        draft.simulationDate,
        (date) => dispatch({ type: 'date', date }),
      )}
      <DatedFields form={form} />
      <p>
        {t('date.incomeWindow')}
        {p.colon}
        {visibleIncomeYears(active)
          .map((row) => row.taxYear)
          .join(p.list)}
      </p>
      <button type="button" className={site.secondary} onClick={() => goTo(4)}>
        {t('date.reviewIncome')}
      </button>
      {needsPrincipal(draft) && draft.principal && (
        <button
          type="button"
          className={site.secondary}
          onClick={() => goTo(9)}
        >
          {t('principal.edit')}
        </button>
      )}
      <p className={site.notice}>{t('home.disclaimer')}</p>
    </>
  );
}
