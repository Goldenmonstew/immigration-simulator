'use client';

import {
  editJapanTripAnswer,
  japanFamilyStayAsksDecision,
  japanFamilyStayAsksInstitution,
  japanFamilyStayAsksJoining,
  japanFamilyStayAsksOldIntern,
  japanFamilyStayDecisionOn,
  japanFamilyStayInstitution,
  japanFamilyStayInstitutionCriteriaBinding,
  japanFamilyStayInstitutionOptions,
  japanFamilyStayJointCourseDecision,
  japanFamilyStayJoining,
  japanFamilyStayNeedsInstitutionReconfirmation,
  japanFamilyStayOldIntern,
  japanFamilyStayPendingOn,
  japanFamilyStayPendingWindow,
  japanFamilyStaySelected,
  japanFamilyStaySponsorDate,
  japanFamilyStaySponsorFields,
  japanFamilyStaySponsorOn,
  japanFamilyStayStudentCriteria,
  japanRevocationAnswersAsOf,
  japanRevocationEvidenceDay,
  japanRevocationEvidenceKeys,
  japanRevocationExclusion,
  japanTalentHistoricalDate,
  japanTripAnswerFields,
  sameJapanTrip,
  shareJapanTripAnswers,
} from '@uk-immigration/engine/japan';
import { QuestionnaireShell } from '../../../components/questionnaire-shell';
import type { TranslationKey } from '../../../i18n';
import { useTranslation } from '../../../i18n/locale';
import {
  activeJapanAnswers,
  changedJapanAnswer,
  hasJapanResidenceRoute,
  japanCovidHistoryRows,
  japanCovidTrips,
  japanDepartureStatus,
  japanSteps,
  datedJapanAnswers,
  keepJapanRemovedAnswers,
  ordinaryAnswersForDate,
  ordinaryFilingDays,
  residenceFilingDay,
  withJapanFilingDate,
  withoutHiddenJapanCovidAnswer,
  type JapanDraft,
} from '../../../lib/japan-draft';
import {
  basicFields,
  familyStayDecisionField,
  familyStayInstitutionField,
  familyStayIntendedField,
  familyStayJoiningField,
  familyStayOldInternField,
  familyStayPendingField,
  familyStaySimultaneousCoeField,
  familyStaySponsorField,
  natRouteFields,
  natSections,
  prFilingSections,
  prRouteFields,
  prStatusSections,
  travelRouteFields,
  tripList,
  type JapanField,
} from '../../../lib/japan-fields';
import { japanModule } from '../../../lib/japan-module';
import { today, validDate } from '../../../lib/dates';
import form from '../../simulate/form.module.css';
import styles from './questionnaire.module.css';
import { EvidenceFields, updateAnswer } from './evidence-fields';

type RouteGroup = 'pr' | 'nat' | 'travel';
const routeFields = {
  pr: prRouteFields,
  nat: natRouteFields,
  travel: travelRouteFields,
};
interface StepProps {
  draft: JapanDraft;
  errors: Record<string, TranslationKey>;
  update: (patch: Partial<JapanDraft>) => void;
}

// A return set for today can still be a plan. Only a past entry is evidence by itself.
function recordedReturnOn(
  date: string | undefined,
  draft: JapanDraft,
  today: string,
) {
  return date && date < today && date <= draft.simulationDate
    ? date
    : undefined;
}

function editTravelField(
  draft: JapanDraft,
  route: JapanDraft['reentry'][number],
  key: string,
  value: unknown,
  displayed: JapanDraft['reentry'][number],
  today: string,
) {
  const next = updateAnswer(route, key, value);
  if (key === 'returnOn') {
    next.recordedReturnOn = recordedReturnOn(next.returnOn, draft, today);
    delete next.hypotheticalReturn;
  }
  const departureChanged =
    key === 'departureOn' && changedJapanAnswer(route.departureOn, value);
  if (
    departureChanged ||
    ((key === 'returnOn' || key === 'newLandingOn') &&
      changedJapanAnswer(displayed[key], value))
  ) {
    if (
      key !== 'returnOn' &&
      route.comparisonHistoryReturnOn !== undefined &&
      next.returnOn
    )
      next.hypotheticalReturn = true;
    delete next.comparisonHistoryReturnOn;
  }
  if (departureChanged) {
    delete next.timelyRenewalPending;
    delete next.specialPermanentResident;
    // A comparison's hidden return fact belongs to the original departure.
    if (route.recordedReturnOn !== route.returnOn) delete next.recordedReturnOn;
  }
  if (route.route === 'ordinary' && next.route === 'ordinary') {
    const days = ordinaryFilingDays(draft, next);
    if (key === 'lawfulStatus')
      return {
        ...next,
        lawfulStatusOn: value === undefined ? undefined : days?.statusDate,
      };
    if (key === 'inJapanWhenApplying' || key === 'excludedStatusOrDetention')
      return { ...next, filingEvidenceOn: days?.date };
    if (departureChanged) {
      delete next.previouslyUsedSingleEntry;
      delete next.passportOrApprovedAlternative;
      delete next.residentCardOrCertificate;
    }
    return ordinaryAnswersForDate(draft, next, draft, route);
  }
  if (next.route === 'refugee-travel-document' && departureChanged) {
    delete next.refugeeRecognition;
    delete next.hasJapaneseTravelDocument;
  }
  if (next.route !== 'deemed') return next;
  if (
    key === 'departureOn' &&
    !route.departureOn &&
    next.alreadyDeparted === undefined
  )
    next.alreadyDeparted = null;
  if (key === 'alreadyDeparted' && value === undefined)
    next.alreadyDeparted = null;
  if (departureChanged) {
    delete next.lawfulStatus;
    delete next.temporaryVisitor;
    delete next.passportValid;
    delete next.formalPermitRequired;
    delete next.residentCardOrCertificate;
    next.alreadyDeparted = null;
  }
  if (
    departureChanged ||
    (key === 'alreadyDeparted' &&
      changedJapanAnswer(route.alreadyDeparted, value) &&
      value === false)
  ) {
    delete next.declaredIntentAtDeparture;
    delete next.declarationForDepartureOn;
  }
  if (key === 'declaredIntentAtDeparture') {
    if (value !== undefined) next.alreadyDeparted = true;
    next.declarationForDepartureOn =
      value === undefined ? undefined : next.departureOn;
  }
  return next;
}

function JapanStep({ draft: stored, errors, update: save }: StepProps) {
  const draft = datedJapanAnswers(stored);
  const day = today();
  const { t } = useTranslation();
  const residence = hasJapanResidenceRoute(draft);
  const residenceDay = residence ? residenceFilingDay(draft) : undefined;
  // Each edit leaves the form as reading the saved draft back gives it,
  // including the answers kept from a route no longer selected.
  const update = (patch: Partial<JapanDraft>) =>
    save(
      keepJapanRemovedAnswers(
        {
          ...draft,
          ...(residence && { residenceEvidenceOn: residenceDay }),
          ...patch,
        },
        day,
      ),
    );
  const pr = draft.permanentResidence;
  const nat = draft.naturalisation;
  const routeLabel = (group: RouteGroup, route: string) =>
    t(`jp.${group}.${route}` as TranslationKey);
  const active = activeJapanAnswers(draft);
  const activePrEvidence = active.permanentResidence.evidence;
  const assessedReformAnswers =
    draft.step === 3 && !japanRevocationExclusion(activePrEvidence)
      ? japanRevocationAnswersAsOf(activePrEvidence, draft)
      : activePrEvidence;
  const { trips } = shareJapanTripAnswers(
    active.trips,
    active.reentry,
    draft.simulationDate,
  );
  // Routes show the answers the assessment and the step check read.
  const { reentry } = shareJapanTripAnswers(
    japanCovidTrips(active, 'assessment', day),
    active.reentry,
    draft.simulationDate,
  );
  const routes = { pr: pr.routes, nat: nat.routes, travel: active.reentry };
  const familyStay = japanFamilyStaySelected(draft);
  const familyStayFilingDay = draft.applicationDate ?? draft.simulationDate;
  const familyStayDay = japanFamilyStaySponsorDate(draft);
  const sponsorFields = japanFamilyStaySponsorFields(draft);
  const familyStaySponsor = japanFamilyStaySponsorOn(draft);
  const recordedSponsorDay =
    sponsorFields && draft.familyStay?.[sponsorFields.on];
  const simultaneousCoe = sponsorFields?.status === 'intendedStatus';
  const familyStayWindow = japanFamilyStayPendingWindow(draft);
  const familyStayPending = japanFamilyStayPendingOn(draft);
  const familyStayInstitution = japanFamilyStayInstitution(draft);
  const jointCourseDecision = japanFamilyStayJointCourseDecision(draft);
  const updateFamilyStay = (patch: NonNullable<JapanDraft['familyStay']>) =>
    update(
      datedJapanAnswers(
        { ...draft, familyStay: { ...draft.familyStay, ...patch } },
        draft,
      ),
    );
  const familyStayDecision = japanFamilyStayAsksDecision(draft) && (
    <EvidenceFields
      fields={[
        familyStayWindow
          ? familyStayDecisionField
          : {
              ...familyStayDecisionField,
              hint: 'familyStayCourseDecisionHint',
            },
      ]}
      prefix="jp-family-stay"
      values={{ decisionOn: japanFamilyStayDecisionOn(draft) }}
      errors={errors}
      change={(_, value) =>
        updateFamilyStay({
          decisionOn: value as string | undefined,
          decisionForFilingOn: familyStayFilingDay,
        })
      }
    />
  );
  const routeError =
    !residence && !draft.reentry.length && !familyStay && errors['jp-routes'];
  // Required answers remain blank while a route is being edited. The shell
  // validates each selected route before any request is sent to the engine.
  const saveTravel = (records: Pick<JapanDraft, 'trips' | 'reentry'>) => {
    const { trips, reentry } = activeJapanAnswers({ ...draft, ...records });
    update({ trips: residence ? trips : records.trips, reentry });
  };
  const setRoutes = (
    group: RouteGroup,
    selected: { route: string }[],
    edited?: { route: string; field: string },
  ) => {
    if (group === 'pr')
      update({
        permanentResidence: { ...pr, routes: selected as typeof pr.routes },
      });
    else if (group === 'nat')
      update({
        naturalisation: { ...nat, routes: selected as typeof nat.routes },
      });
    else {
      const next = selected as typeof reentry;
      const travel = next.find((route) => route.route === edited?.route);
      // Older routes can match their trip by the landing date alone, so the
      // trip is found from the route as recorded before the edit.
      const before = active.reentry.find(
        (route) => route.route === edited?.route,
      );
      const edit = (trips: JapanDraft['trips']) =>
        edited && travel
          ? editJapanTripAnswer(trips, next, { travel, field: edited.field })
          : { trips, reentry: next };
      const records = edit(active.trips);
      // Trips left out of the assessment still take the route's edits, so a
      // cleared answer is not copied back to the route from the history.
      const historyTrips = residence ? records.trips : edit(draft.trips).trips;
      const [historyKey, travelKey] =
        japanTripAnswerFields.find(([, key]) => key === edited?.field) ?? [];
      const matched =
        before && travelKey
          ? historyTrips.filter((trip) => sameJapanTrip(trip, before))
          : [];
      // The shared answers are recorded for the trip. Records for it that
      // held the edited answer take the same edit, even when a new landing
      // date no longer matches the route to the trip. A left-out trip drops
      // the answer the edit replaced, as it does for a route still matching
      // it, so the route keeps the new answer.
      const previous = travelKey && before?.[travelKey];
      const answer = travelKey && travel?.[travelKey];
      const synced = <R extends object>(
        record: R,
        key: string | undefined,
        value: unknown,
      ) =>
        !key ||
        previous === undefined ||
        (record as Record<string, unknown>)[key] !== previous
          ? record
          : updateAnswer(record, key, value);
      saveTravel({
        trips: historyTrips.map((trip) =>
          matched.includes(trip)
            ? synced(
                travelKey === 'newLandingOn'
                  ? withoutHiddenJapanCovidAnswer(draft, trip)
                  : trip,
                historyKey,
                residence ? answer : undefined,
              )
            : trip,
        ),
        reentry: records.reentry.map((route) =>
          matched.some((trip) => sameJapanTrip(trip, route))
            ? synced(route, travelKey, answer)
            : route,
        ),
      });
    }
  };
  const routeQuestions = (group: RouteGroup) =>
    routes[group].map((route, index) => {
      const fields = (routeFields[group] as Record<string, JapanField[]>)[
        route.route
      ];
      const ordinaryDays =
        route.route === 'ordinary'
          ? ordinaryFilingDays(draft, route)
          : undefined;
      const departure =
        route.route === 'deemed'
          ? japanDepartureStatus(draft, route, day)
          : undefined;
      return (
        <section key={route.route} className={styles.section}>
          <h2>{routeLabel(group, route.route)}</h2>
          {residenceDay &&
            (route.route === 'hsp70' ||
              route.route === 'hsp80' ||
              route.route === 'j-skip') && (
              <p>
                {t('jp.form.talent')
                  .replace('{date}', residenceDay)
                  .replace(
                    '{past}',
                    japanTalentHistoricalDate(route.route, residenceDay),
                  )}
              </p>
            )}
          {ordinaryDays && (
            <p>
              {t(
                ordinaryDays.held
                  ? 'jp.form.ordinaryHeldDay'
                  : 'jp.form.ordinaryFilingDay',
              ).replace(
                '{date}',
                (ordinaryDays.held
                  ? ordinaryDays.statusDate
                  : ordinaryDays.date) ?? t('jp.form.unknown'),
              )}
            </p>
          )}
          {fields.length ? (
            <EvidenceFields
              fields={fields.filter(
                (field) =>
                  (field.name !== 'alreadyDeparted' ||
                    departure?.askIfDeparted ||
                    errors['jp-travel-deemed-departureOn'] ===
                      'jp.error.futureFact') &&
                  (field.name !== 'declaredIntentAtDeparture' ||
                    departure?.departed),
              )}
              prefix={'jp-' + group + '-' + route.route}
              values={route}
              displayValues={group === 'travel' ? reentry[index] : route}
              errors={errors}
              change={(key, value) =>
                setRoutes(
                  group,
                  routes[group].map((r) => {
                    if (r.route !== route.route) return r;
                    if (
                      r.route === 'ordinary' ||
                      r.route === 'deemed' ||
                      r.route === 'refugee-travel-document'
                    )
                      return editTravelField(
                        draft,
                        r,
                        key,
                        value,
                        reentry[index],
                        day,
                      );
                    return updateAnswer(r, key, value);
                  }),
                  { route: route.route, field: key },
                )
              }
            />
          ) : (
            <p>{t('jp.form.noExtra')}</p>
          )}
          {departure?.date && !departure.departed && (
            <p>{t(departure.hint).replace('{date}', departure.date)}</p>
          )}
        </section>
      );
    });
  const evidence = (
    sections: Record<string, JapanField[]>,
    group: 'pr' | 'nat',
  ) =>
    Object.entries(sections).map(([section, fields]) => {
      const values = group === 'pr' ? pr.evidence : nat.evidence;
      const hasError = fields.some((field) => {
        const id = 'jp-' + group + '-' + field.name;
        return Object.keys(errors).some(
          (key) => key === id || key.startsWith(id + '-'),
        );
      });
      const hasUncoveredAnswer =
        group === 'pr' &&
        japanRevocationEvidenceKeys.some(
          (key) =>
            activePrEvidence[key] !== assessedReformAnswers[key] &&
            fields.some((field) => field.name === key),
        );
      return (
        <details
          key={section}
          open={hasError || undefined}
          className={styles.evidence}
        >
          <summary>{t(`jp.form.${section}` as TranslationKey)}</summary>
          <EvidenceFields
            fields={fields}
            values={values}
            prefix={'jp-' + group}
            errors={errors}
            change={(key, value) => {
              if (group === 'pr') {
                const next = updateAnswer(pr.evidence, key, value);
                const reformKey = japanRevocationEvidenceKeys.find(
                  (field) => field === key,
                );
                if (reformKey) {
                  const dates = { ...next.revocationEvidenceOn };
                  const evidenceOn = japanRevocationEvidenceDay(draft);
                  if (evidenceOn && value !== undefined)
                    dates[reformKey] = evidenceOn;
                  else delete dates[reformKey];
                  if (Object.keys(dates).length)
                    next.revocationEvidenceOn = dates;
                  else delete next.revocationEvidenceOn;
                }
                update({
                  permanentResidence: { ...pr, evidence: next },
                });
              } else
                update({
                  naturalisation: {
                    ...nat,
                    evidence: updateAnswer(nat.evidence, key, value),
                  },
                });
            }}
          />
          {hasUncoveredAnswer && (
            <p className={form.hint}>
              {t('jp.form.revocationEvidenceUncovered')}
            </p>
          )}
        </details>
      );
    });

  return (
    <>
      <p className={form.hint}>{t('jp.form.optional')}</p>
      {draft.step === 0 && (
        <>
          <EvidenceFields
            fields={basicFields(residence)}
            values={draft}
            prefix="jp"
            errors={errors}
            change={(key, value) => {
              if (key === 'applicationDate' || key === 'simulationDate') {
                const dates = {
                  ...draft,
                  [key]: value ?? (key === 'simulationDate' ? '' : undefined),
                };
                update(
                  withJapanFilingDate(
                    draft,
                    dates.applicationDate,
                    dates.simulationDate,
                    day,
                  ),
                );
              } else
                update({
                  [key]: value ?? (key === 'stayStart' ? '' : undefined),
                });
            }}
          />
          <fieldset
            id="jp-routes"
            className={form.fieldset}
            tabIndex={-1}
            aria-invalid={routeError ? true : undefined}
            aria-describedby={routeError ? 'jp-routes-error' : undefined}
          >
            <legend className={form.legend}>{t('jp.form.scope')}</legend>
            {routeError && (
              <p id="jp-routes-error" className={form.error}>
                {t(routeError)}
              </p>
            )}
            {(['pr', 'nat', 'travel'] as const).map((group) => (
              <fieldset key={group} className={form.subFieldset}>
                <legend className={form.subLegend}>
                  {t(`jp.form.${group}`)}
                </legend>
                <div className={`${form.checkboxes} ${form.checkboxColumns}`}>
                  {Object.keys(routeFields[group]).map((route) => {
                    const checked = routes[group].some(
                      (r) => r.route === route,
                    );
                    const newRoute =
                      route === 'deemed'
                        ? { route, alreadyDeparted: null }
                        : { route };
                    const id = 'jp-route-' + group + '-' + route;
                    return (
                      <label key={route}>
                        <input
                          type="checkbox"
                          id={id}
                          checked={checked}
                          onChange={(event) =>
                            setRoutes(
                              group,
                              event.target.checked
                                ? [...routes[group], newRoute]
                                : routes[group].filter(
                                    (r) => r.route !== route,
                                  ),
                            )
                          }
                        />
                        {routeLabel(group, route)}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
            <fieldset className={form.subFieldset}>
              <legend className={form.subLegend}>
                {t('jp.form.familyStay')}
              </legend>
              <div className={form.checkboxes}>
                <label>
                  <input
                    id="jp-route-family-stay"
                    type="checkbox"
                    checked={familyStay}
                    onChange={(event) =>
                      updateFamilyStay({
                        selected: event.target.checked,
                      })
                    }
                  />
                  {t('jp.field.familyStaySelected')}
                </label>
              </div>
            </fieldset>
          </fieldset>
          {sponsorFields && (
            <section className={styles.section}>
              <EvidenceFields
                fields={[familyStaySimultaneousCoeField]}
                prefix="jp-family-stay"
                values={{ simultaneousCoe: draft.familyStay?.simultaneousCoe }}
                errors={errors}
                change={(_, value) =>
                  updateFamilyStay({
                    simultaneousCoe: value as boolean | undefined,
                  })
                }
              />
              {familyStayWindow && (
                <>
                  <p>
                    {t('jp.form.familyStayPendingDates')
                      .replace('{filing}', familyStayWindow.applicationDate)
                      .replace('{simulation}', familyStayWindow.simulationDate)}
                  </p>
                  <EvidenceFields
                    fields={[familyStayPendingField]}
                    prefix="jp-family-stay"
                    values={{ pending: familyStayPending }}
                    errors={errors}
                    change={(_, value) =>
                      updateFamilyStay({
                        pending: value as boolean | undefined,
                        pendingOn:
                          value === undefined
                            ? undefined
                            : familyStayWindow.simulationDate,
                        pendingForFilingOn:
                          value === undefined
                            ? undefined
                            : familyStayWindow.applicationDate,
                      })
                    }
                  />
                </>
              )}
              {familyStayWindow && familyStayDecision}
              {japanFamilyStayAsksOldIntern(draft) && (
                <EvidenceFields
                  fields={[familyStayOldInternField]}
                  prefix="jp-family-stay"
                  values={{ oldInternChange: japanFamilyStayOldIntern(draft) }}
                  errors={errors}
                  change={(_, value) =>
                    updateFamilyStay({
                      oldInternChange: value as boolean | undefined,
                      oldInternForFilingOn: familyStayFilingDay,
                    })
                  }
                />
              )}
              <p>
                {t(
                  simultaneousCoe
                    ? 'jp.form.familyStayIntendedDate'
                    : 'jp.form.familyStaySponsorDate',
                ).replace('{date}', familyStayDay || t('jp.form.unknown'))}
              </p>
              {draft.familyStay?.[sponsorFields.status] !== undefined &&
                recordedSponsorDay &&
                familyStaySponsor === undefined && (
                  <p>
                    {t('jp.form.familyStaySponsorRecheck').replace(
                      '{date}',
                      recordedSponsorDay,
                    )}
                  </p>
                )}
              <EvidenceFields
                fields={[
                  simultaneousCoe
                    ? familyStayIntendedField
                    : familyStaySponsorField,
                ]}
                prefix="jp-family-stay"
                values={{ [sponsorFields.status]: familyStaySponsor }}
                errors={errors}
                change={(_, value) =>
                  updateFamilyStay({
                    [sponsorFields.status]: value as NonNullable<
                      JapanDraft['familyStay']
                    >[typeof sponsorFields.status],
                    [sponsorFields.on]:
                      value !== undefined && validDate(familyStayDay)
                        ? familyStayDay
                        : undefined,
                  })
                }
              />
              {!familyStayWindow && familyStayDecision}
              {jointCourseDecision && (
                <p>
                  {t('jp.form.familyStayJointCourseDate').replace(
                    '{date}',
                    jointCourseDecision,
                  )}
                </p>
              )}
              {japanFamilyStayAsksInstitution(draft) && (
                <EvidenceFields
                  fields={[
                    {
                      ...familyStayInstitutionField,
                      options: japanFamilyStayInstitutionOptions(draft),
                      hint: japanFamilyStayNeedsInstitutionReconfirmation(draft)
                        ? 'familyStayInstitutionReconfirm'
                        : japanFamilyStayStudentCriteria(draft)?.historical
                          ? 'familyStayHistoricalInstitutionHint'
                          : 'familyStayInstitutionHint',
                    },
                  ]}
                  prefix="jp-family-stay"
                  values={{ studentInstitution: familyStayInstitution }}
                  errors={errors}
                  change={(_, value) => {
                    const institution = value as NonNullable<
                      JapanDraft['familyStay']
                    >['studentInstitution'];
                    updateFamilyStay({
                      studentInstitution: institution,
                      studentInstitutionOn: familyStayDay,
                      studentInstitutionForIntended: simultaneousCoe,
                      studentInstitutionCriteriaOn:
                        japanFamilyStayInstitutionCriteriaBinding(
                          draft,
                          institution,
                        ),
                    });
                  }}
                />
              )}
              {japanFamilyStayAsksJoining(draft) && (
                <EvidenceFields
                  fields={[familyStayJoiningField]}
                  prefix="jp-family-stay"
                  values={{ joiningFromAbroad: japanFamilyStayJoining(draft) }}
                  errors={errors}
                  change={(_, value) =>
                    updateFamilyStay({
                      joiningFromAbroad: value as boolean | undefined,
                      joiningForFilingOn: familyStayFilingDay,
                    })
                  }
                />
              )}
            </section>
          )}
        </>
      )}
      {draft.step === 1 && (
        <>
          <p>{t('jp.form.history')}</p>
          {draft.tripsForReentryOnly !== undefined && (
            <div className={form.checkboxes}>
              <label>
                <input
                  type="checkbox"
                  checked={draft.tripsForReentryOnly}
                  onChange={(event) =>
                    update({ tripsForReentryOnly: event.target.checked })
                  }
                />
                {t('jp.form.reentryOnlyHistory')}
              </label>
            </div>
          )}
          <EvidenceFields
            fields={[tripList]}
            covidHistoryRows={japanCovidHistoryRows(active, day)}
            values={{ trips: active.trips }}
            displayValues={{ trips }}
            prefix="jp"
            errors={errors}
            change={(_, value, row) => {
              const next = value as JapanDraft['trips'];
              if (row?.field === 'returned') {
                const trip = next[row.index];
                next[row.index] = {
                  ...trip,
                  recordedReturnOn: recordedReturnOn(trip.returned, draft, day),
                };
              }
              if (row?.field === 'newLandingOn')
                next[row.index] = withoutHiddenJapanCovidAnswer(
                  draft,
                  next[row.index],
                );
              saveTravel(
                row
                  ? editJapanTripAnswer(next, active.reentry, {
                      history: next[row.index],
                      field: row.field,
                    })
                  : { trips: next, reentry: active.reentry },
              );
            }}
          />
        </>
      )}
      {draft.step >= 2 && draft.step <= 5 && (
        <p>
          {t('jp.form.residenceFilingDay').replace(
            '{date}',
            residenceDay ?? t('jp.form.unknown'),
          )}
        </p>
      )}
      {draft.step === 2 && routeQuestions('pr')}
      {draft.step === 3 && evidence(prStatusSections, 'pr')}
      {draft.step === 4 && evidence(prFilingSections, 'pr')}
      {draft.step === 5 && (
        <>
          {routeQuestions('nat')}
          {evidence(natSections, 'nat')}
        </>
      )}
      {draft.step === 6 && (
        <>
          <p>{t('jp.form.travelHint')}</p>
          {routeQuestions('travel')}
        </>
      )}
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
