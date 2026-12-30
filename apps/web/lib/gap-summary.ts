import type { CountryCheck, CountryPathway } from '@uk-immigration/engine';

// The UK rules that each stand for one pathway, of which one is enough.
const earnedSettlementPathway =
  /^ES-(EARNINGS-(3Y|5Y)|BRITISH-CONNECTION|PUBLIC-SERVICE|TRANSITIONAL-|HIGHEST-TALENT|PROTECTION-PATHWAY|DEPENDANT)/;
const currentLawRoute = /^CL-.*(RESIDENCE|PARTNER-5Y|-CHILD|DEPENDANT)/;

/**
 * What is missing, in the order shown: the requirements known not to be met,
 * then those still to be confirmed, as the page opens on the first few. While
 * no pathway is decided, the ones that are not open come last: they are not
 * needed. A future date does not mean only waiting: requirements still to be
 * confirmed on the pathway stay listed (task 31 A6#6).
 */
export function gapRules({ checks, decidedBy }: CountryPathway) {
  const place = ({ id, status }: CountryCheck) =>
    status === 'UNKNOWN'
      ? 1
      : !decidedBy &&
          (earnedSettlementPathway.test(id) || currentLawRoute.test(id))
        ? 2
        : 0;
  return checks
    .filter(
      (rule) =>
        (!decidedBy || decidedBy.includes(rule.id)) &&
        (!rule.kind || rule.kind === 'requirement' || rule.kind === 'time') &&
        (rule.status === 'NOT_MET' || rule.status === 'UNKNOWN'),
    )
    .sort((a, b) => place(a) - place(b));
}

const isLanguage = ({ id }: { id: string }) =>
  id === 'CL-ENGLISH' || id === 'CL-KOL';

/**
 * The English and Life in the UK requirements known not to be met on the date
 * the UK's current law gives: one's own or, for a dependant, the principal's
 * that the date rests on. The engine checks both for that date without moving
 * it, so with one of them it is only the day the time requirements are met.
 */
export function unmetOnDate(assessment: CountryPathway) {
  if (!assessment.earliestDate) return [];
  const principal = assessment.checks
    .filter(({ id }) => assessment.decidedBy?.includes(id))
    .flatMap(({ principalNeeds = [] }) => principalNeeds);
  return [
    ...gapRules(assessment)
      .filter((rule) => isLanguage(rule) && rule.status === 'NOT_MET')
      .map(({ title }) => ({ title, principal: false })),
    ...principal
      .filter((rule) => isLanguage(rule) && rule.status === 'FAIL')
      .map(({ title }) => ({ title, principal: true })),
  ];
}

/**
 * The rule naming the pathway the conclusion rests on: the Earned Settlement
 * entry (earnings, British connection, public service, transitional
 * arrangement…), the minimum earnings of the longer pathways or, under
 * current law, the route's residence rule.
 */
export function basisRule(assessment: CountryPathway) {
  const decided = assessment.checks.filter((rule) =>
    assessment.decidedBy?.includes(rule.id),
  );
  return (
    decided.find((rule) => earnedSettlementPathway.test(rule.id)) ??
    decided.find((rule) => rule.id === 'ES-EARNINGS-10Y') ??
    decided.find((rule) => currentLawRoute.test(rule.id)) ??
    decided.find((rule) => rule.id === 'ES-RESIDENCE')
  );
}

/** Each shorter candidate pathway and why it was not used (engine). */
export function shorterPathwaysNotUsed(assessment: CountryPathway) {
  return (assessment.shorterPathwaysNotUsed ?? []).map(
    ({ ruleIds, ...pathway }) => ({
      ...pathway,
      rules: assessment.checks.filter((rule) => ruleIds.includes(rule.id)),
    }),
  );
}

export function firstSentence(text: string, locale: string): string {
  const sentences = new Intl.Segmenter(locale, {
    granularity: 'sentence',
  }).segment(text);
  return sentences[Symbol.iterator]().next().value?.segment.trim() ?? '';
}

// Calendar months, rounded up so a future date never reads as no wait.
export function remainingTime(simulationDate: string, earliestDate: string) {
  if (earliestDate <= simulationDate) return { years: 0, months: 0 };
  const [fromYear, fromMonth, fromDay] = simulationDate.split('-').map(Number);
  const [toYear, toMonth, toDay] = earliestDate.split('-').map(Number);
  const lastDay = new Date(Date.UTC(toYear, toMonth, 0)).getUTCDate();
  const months =
    (toYear - fromYear) * 12 +
    toMonth -
    fromMonth +
    (toDay > Math.min(fromDay, lastDay) ? 1 : 0);
  return { years: Math.floor(months / 12), months: months % 12 };
}
