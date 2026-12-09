import type { Locale } from '@uk-immigration/engine';
import {
  evaluateJapanFull,
  isJapanReturnComparison,
} from '@uk-immigration/engine/japan';
import {
  japanFull2026_11,
  japanRevocation2027_04,
} from '@uk-immigration/policy-data/japan';
import { t } from '../i18n';
import type { CountryModule } from './country-module';
import {
  activeJapanAnswers,
  clearUnconfirmedJapanDeclaration,
  createJapanDraft,
  decodeJapanDraft,
  decodeStoredJapanDraft,
  invalidJapanFactStep,
  japanAssessmentItineraries,
  japanCovidTrips,
  japanDepartureStatus,
  ordinaryFilingDays,
  restoreStoredJapanDraft,
  shareJapanAnswers,
  validateJapanStep,
  type JapanDraft,
} from './japan-draft';
import { today } from './dates';
import { readJapanAnswers, storeJapanAnswers } from './japan-stored-answers';
import { japanPolicy } from './japan-policy';
import { japanWhatIf, type JapanWhatIf } from './japan-whatif';

function formatCheckAmounts(
  id: string,
  text: string,
  formatter: Intl.NumberFormat,
) {
  const group = (amount: string) => formatter.format(Number(amount));
  // The pension check labels three slash-separated amounts with one currency.
  if (id === 'jp.pr.projected-pension')
    return text.replace(/\d+(?= \/ )|(?<= \/ )\d+/g, group);
  return text.replace(/\b(?:JPY|CNY) \d+(?:–\d+)?/g, (amounts) =>
    amounts.replace(/\d+/g, group),
  );
}

function factCorrection(draft: JapanDraft, locale: Locale, today: string) {
  const invalid = invalidJapanFactStep(draft, today);
  if (invalid)
    return {
      reason: invalid.reason,
      message: t(invalid.message, locale).replace(
        '{step}',
        t(invalid.title, locale),
      ),
    };
}

function run(draft: JapanDraft, locale: Locale) {
  const day = today();
  const active = clearUnconfirmedJapanDeclaration(
    activeJapanAnswers(draft),
    day,
  );
  const confirmed = {
    ...active,
    trips: japanCovidTrips(active, 'assessment', day),
  };
  const shortCircuit = factCorrection(confirmed, locale, day);
  if (shortCircuit)
    return { policyAsOf: japanFull2026_11.asOf, columns: [], shortCircuit };
  const deemed = confirmed.reentry.find((route) => route.route === 'deemed');
  const departure = deemed && japanDepartureStatus(confirmed, deemed, day);
  const itineraries = japanAssessmentItineraries(confirmed, day);
  const result = evaluateJapanFull({ ...confirmed, locale }, itineraries);
  const formatter = new Intl.NumberFormat(locale);
  // The reform column repeats the permanent residence filing assessment.
  for (const pathway of result.columns.flatMap((column) => column.pathways)) {
    if (pathway.id === 'jp.pr.retention') continue;
    const trip = confirmed.reentry.find(
      (route) => pathway.id === 'jp.reentry.' + route.route,
    );
    const usesFilingDate =
      !trip ||
      (trip.route === 'ordinary'
        ? !ordinaryFilingDays(confirmed, trip)?.held
        : trip.route === 'refugee-travel-document');
    if (
      usesFilingDate &&
      confirmed.hypotheticalFiling &&
      confirmed.applicationDate
    )
      pathway.summary +=
        ' ' +
        t('jp.result.hypotheticalFiling', locale).replace(
          '{date}',
          confirmed.applicationDate,
        );
    if (trip?.returnOn && isJapanReturnComparison(trip))
      pathway.summary +=
        ' ' +
        t('jp.result.hypotheticalReturn', locale).replace(
          '{date}',
          trip.returnOn,
        );
    for (const check of pathway.checks)
      check.explanation = formatCheckAmounts(
        check.id,
        check.explanation,
        formatter,
      );
  }
  const deemedJourney = itineraries.reentry.find(
    (route) => route.route === 'deemed',
  );
  if (
    departure &&
    deemedJourney?.departureOn &&
    deemedJourney.declaredIntentAtDeparture === undefined
  ) {
    const pathway = result.columns[0].pathways.find(
      (item) => item.id === 'jp.reentry.deemed',
    );
    if (pathway)
      pathway.summary = [
        pathway.summary,
        t(departure.hint, locale).replace('{date}', deemedJourney.departureOn),
      ].join(' ');
  }
  return result;
}

export const japanModule: CountryModule<JapanDraft, JapanWhatIf> = {
  id: 'jp',
  version: 1,
  scenarioLinks: true,
  // The web passes the device's date where the draft rules need it.
  createDraft: () => createJapanDraft(today()),
  storedAnswers: { encode: storeJapanAnswers, decode: readJapanAnswers },
  activeAnswers: shareJapanAnswers,
  restoreStoredDraft: (draft, forResult = false) =>
    restoreStoredJapanDraft(draft, forResult, false, today()),
  validateStep: (draft) => validateJapanStep(draft, today()),
  decodeDraft: (value, mode = false) => decodeJapanDraft(value, mode, today()),
  decodeStoredDraft: (value, mode = false) =>
    decodeStoredJapanDraft(value, mode, today()),
  incompleteResultMessage(draft, locale) {
    return (
      factCorrection(draft, locale, today())?.message ??
      t('jp.result.finishQuestionnaire', locale)
    );
  },
  run,
  resultNotes: (_draft, result) => {
    const reform = result?.columns.find(
      ({ id }) => id === japanRevocation2027_04.ruleSetId,
    );
    return {
      notices: reform
        ? [
            ...(reform.pathways.some(({ id }) => id.startsWith('jp.pr.'))
              ? ['jp.result.reformNotice' as const]
              : []),
            ...(reform.pathways.some(({ id }) => id === 'jp.family-stay')
              ? ['jp.result.familyStayReformNotice' as const]
              : []),
          ]
        : [],
    };
  },
  whatif: japanWhatIf,
  policy: japanPolicy,
};
