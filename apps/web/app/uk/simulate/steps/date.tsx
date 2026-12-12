'use client';

import {
  familyMaintenancePrincipal,
  needsPrincipal,
  visibleIncomeYears,
} from '../../../../lib/questionnaire';
import site from '../../../site.module.css';
import type { FormKit } from '../form-kit';
import { FamilyMaintenanceFields } from './family-maintenance';
import {
  SkilledWorkerChildBirthFields,
  SkilledWorkerFiveYearFields,
  SkilledWorkerRowEFields,
} from './skilled-worker-settlement';

export function DateStep({ form }: { form: FormKit }) {
  const { t, p, draft, dispatch, active, goTo, dateField } = form;
  const maintenancePrincipal = familyMaintenancePrincipal(draft);
  const principal =
    needsPrincipal(draft) && draft.principalScreening?.criminality !== 'yes'
      ? draft.principal
      : undefined;
  return (
    <>
      <p>{t('date.hint')}</p>
      {dateField(
        'simulationDate',
        t('date.label'),
        draft.simulationDate,
        (date) => dispatch({ type: 'date', date }),
      )}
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
        />
      ))}
      {principal?.episodes.map((episode, index) => (
        <SkilledWorkerRowEFields
          key={index}
          form={form}
          episode={episode}
          index={index}
          principal={principal}
        />
      ))}
      <SkilledWorkerFiveYearFields form={form} />
      {principal && (
        <SkilledWorkerFiveYearFields form={form} principal={principal} />
      )}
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
