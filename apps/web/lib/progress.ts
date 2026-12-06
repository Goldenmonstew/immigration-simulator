import type {
  CountryCheck,
  CountryColumn,
  CountryPathway,
  CountryResult,
  Locale,
} from '@uk-immigration/engine';
import type { TranslationKey } from '../i18n';
import { australiaModule } from './australia-module';
import { canadaModule } from './canada-module';
import {
  pathwayDate,
  type CountryDraft,
  type CountryModule,
  type EarliestLabel,
} from './country-module';
import { gapRules } from './gap-summary';
import { germanyModule } from './germany-module';
import { greeceModule } from './greece-module';
import { irelandModule } from './ireland-module';
import { japanModule } from './japan-module';
import { malaysiaModule } from './malaysia-module';
import { newZealandModule } from './new-zealand-module';
import { readPageResult } from './page-result';
import { policyCheckDates, type CountryPolicy } from './policy';
import { portugalModule } from './portugal-module';
import { siteCountries, type CountryId } from './site-countries';
import { spainModule } from './spain-module';
import { draftStorage } from './storage';
import { ukModule } from './uk-module';
import { unitedStatesModule } from './united-states-module';

export type ProgressModule = CountryModule<CountryDraft, unknown>;
type ProgressCountry = {
  earliestLabel?: EarliestLabel;
  policy: CountryPolicy;
};

const modules = {
  uk: ukModule,
  au: australiaModule,
  nz: newZealandModule,
  ca: canadaModule,
  us: unitedStatesModule,
  es: spainModule,
  gr: greeceModule,
  ie: irelandModule,
  pt: portugalModule,
  jp: japanModule,
  de: germanyModule,
  my: malaysiaModule,
} satisfies Record<CountryId, unknown>;

export function progressModule(id: CountryId) {
  return modules[id] as unknown as ProgressModule;
}

// Notes and confirmed summaries stay in this browser only: they are not part
// of the draft, a share link or a saved scenario.
export const noteKey = (id: CountryId) => `${id}-immigration-progress-note-v1`;
export const summaryKey = (id: CountryId) =>
  `${id}-immigration-progress-summary-v1`;

// The result page lists what is missing (GapSummary) for these pathways only.
const noGapList: readonly CountryPathway['status'][] = [
  'REQUIRES_REGULATED_REVIEW',
  'POLICY_NOT_YET_IN_FORCE',
  'NOT_APPLICABLE',
  'LIKELY_ELIGIBLE',
  'MET',
];
const listsGaps = (pathway: CountryPathway) =>
  !noGapList.includes(pathway.status);

export interface ShownDate {
  label: TranslationKey;
  date: string;
}

// The dates the result page shows for a pathway, with their wording: the
// filing or travel date (none when `travelDate` is null), or the
// conditional completion date in its place; the completion date also where
// the "What is missing" list gives it; the time requirements date; and the
// public funds reassessment date.
export function shownDates(
  country: { earliestLabel?: EarliestLabel },
  pathway: CountryPathway,
): ShownDate[] {
  const dates: ShownDate[] = [];
  const completion = pathway.pathwayCompletionDate;
  const completionInFacts = !!completion && !pathway.earliestDate;
  const primary = pathwayDate(pathway, country.earliestLabel);
  if (!completionInFacts && primary?.date)
    dates.push({ label: primary.label, date: primary.date });
  if (completion && (completionInFacts || listsGaps(pathway)))
    dates.push({ label: 'result.completion', date: completion });
  if (pathway.timeEarliestDate)
    dates.push({ label: 'country.timeDate', date: pathway.timeEarliestDate });
  if (pathway.publicFundsReassessmentDate)
    dates.push({
      label: 'result.reassessment',
      date: pathway.publicFundsReassessmentDate,
    });
  return dates;
}

// The policy check dates as the result page's PolicyStatus shows them.
export function policyDates(country: ProgressCountry, result: CountryResult) {
  return policyCheckDates(country.policy, result, result.policyAsOf);
}

export interface PathwaySummary {
  column: string;
  id: string;
  // The name shown when saved, for a pathway no longer in the result.
  name: string;
  status: CountryPathway['status'];
  // Only for the wording of a future status; not compared.
  earliestDate?: string;
  dates: ShownDate[];
}

export interface ProgressSummary {
  // Policy check date by rule set, as shown.
  policy: Record<string, string>;
  pathways: PathwaySummary[];
}

export type SummaryChange =
  | { kind: 'policy'; ruleSet: string; from: string; to: string }
  | { kind: 'status'; from: PathwaySummary; to: PathwaySummary }
  | {
      kind: 'date';
      pathway: PathwaySummary;
      label: TranslationKey;
      from?: string;
      to?: string;
    }
  | { kind: 'added'; to: PathwaySummary }
  | { kind: 'removed'; from: PathwaySummary };

export interface CountryProgress {
  id: CountryId;
  draft: CountryDraft;
  result: CountryResult;
  summary: ProgressSummary;
  changes: SummaryChange[];
  note: string;
}

export interface ProgressState {
  countries: CountryProgress[];
  // Saved drafts that could not be read: they are left as they are.
  rejected: CountryId[];
  // Saved drafts the result page asks to correct or finish.
  corrections: { id: CountryId; message: string }[];
  // Notes and summaries can be read and saved.
  available: boolean;
}

// The column title is added where a result has more than one column.
export function pathwayName(
  column: CountryColumn,
  pathway: CountryPathway,
  columns: number,
) {
  const parts = columns > 1 ? [column.title, pathway.title] : [pathway.title];
  return [...new Set(parts)].join(' · ');
}

export function summarize(
  country: ProgressCountry,
  result: CountryResult,
): ProgressSummary {
  return {
    policy: Object.fromEntries(
      policyDates(country, result).dates.map(({ ruleSet, asOf }) => [
        ruleSet.id,
        asOf,
      ]),
    ),
    pathways: result.columns.flatMap((column) =>
      column.pathways.map((pathway) => ({
        column: column.id,
        id: pathway.id,
        name: pathwayName(column, pathway, result.columns.length),
        status: pathway.status,
        earliestDate: pathway.earliestDate,
        dates: shownDates(country, pathway),
      })),
    ),
  };
}

// Policy check dates, statuses and the shown dates with their kind are
// compared; names and other wording are not.
export function compareSummaries(
  previous: ProgressSummary,
  current: ProgressSummary,
): SummaryChange[] {
  const changes: SummaryChange[] = [];
  for (const [ruleSet, to] of Object.entries(current.policy)) {
    const from = previous.policy[ruleSet];
    if (from !== undefined && from !== to)
      changes.push({ kind: 'policy', ruleSet, from, to });
  }
  const key = (pathway: PathwaySummary) => `${pathway.column}\n${pathway.id}`;
  const before = new Map(previous.pathways.map((item) => [key(item), item]));
  for (const to of current.pathways) {
    const from = before.get(key(to));
    before.delete(key(to));
    if (!from) {
      changes.push({ kind: 'added', to });
      continue;
    }
    if (from.status !== to.status) changes.push({ kind: 'status', from, to });
    const labels = new Set(
      [...from.dates, ...to.dates].map(({ label }) => label),
    );
    for (const label of labels) {
      const was = from.dates.find((date) => date.label === label)?.date;
      const now = to.dates.find((date) => date.label === label)?.date;
      if (was !== now)
        changes.push({ kind: 'date', pathway: to, label, from: was, to: now });
    }
  }
  for (const from of before.values()) changes.push({ kind: 'removed', from });
  return changes;
}

function readItem(key: string): string | null | undefined {
  try {
    return localStorage.getItem(key);
  } catch {
    return undefined;
  }
}

function writeItem(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function readSummary(id: CountryId): ProgressSummary | undefined {
  const text = readItem(summaryKey(id));
  if (!text) return undefined;
  try {
    const value = JSON.parse(text);
    return value?.policy &&
      typeof value.policy === 'object' &&
      Array.isArray(value.pathways)
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}

// Each country's saved draft is read and assessed as its result page does.
// A first visit stores the current summary without showing any change.
export function loadProgress(locale: Locale): ProgressState {
  const state: ProgressState = {
    countries: [],
    rejected: [],
    corrections: [],
    available: true,
  };
  for (const { id } of siteCountries) {
    const country = progressModule(id);
    const note = readItem(noteKey(id));
    if (note === undefined) state.available = false;
    const { draft, result, correction } = readPageResult(country, locale);
    if (!draft || !result) {
      if (correction) state.corrections.push({ id, message: correction });
      else if (draftStorage(country).rejected) state.rejected.push(id);
      continue;
    }
    const summary = summarize(country, result);
    const saved = readSummary(id);
    if (!saved && !writeItem(summaryKey(id), JSON.stringify(summary)))
      state.available = false;
    state.countries.push({
      id,
      draft,
      result,
      summary,
      changes: saved ? compareSummaries(saved, summary) : [],
      note: note ?? '',
    });
  }
  return state;
}

// Both return false when storage refuses the write.
export function acknowledgeChanges(id: CountryId, summary: ProgressSummary) {
  return writeItem(summaryKey(id), JSON.stringify(summary));
}

export function saveNote(id: CountryId, note: string) {
  return writeItem(noteKey(id), note);
}

export interface TimelineItem {
  date: string;
  // A pathway's dates on the same day share one item.
  labels: TranslationKey[];
  name: string;
  pathway: CountryPathway;
}

// Every date the result page shows, earliest first.
export function progressTimeline(
  country: { earliestLabel?: EarliestLabel },
  result: CountryResult,
) {
  const items: TimelineItem[] = [];
  const undated: { name: string; pathway: CountryPathway }[] = [];
  for (const column of result.columns)
    for (const pathway of column.pathways) {
      const name = pathwayName(column, pathway, result.columns.length);
      const dates = shownDates(country, pathway);
      if (!dates.length) undated.push({ name, pathway });
      for (const { label, date } of dates) {
        const sameDay = items.find(
          (item) => item.pathway === pathway && item.date === date,
        );
        if (sameDay) sameDay.labels.push(label);
        else items.push({ date, labels: [label], name, pathway });
      }
    }
  items.sort((a, b) => a.date.localeCompare(b.date));
  return { items, undated };
}

export function progressChecks(result: CountryResult) {
  const pathways = result.columns.flatMap((column) =>
    column.pathways.map((pathway) => ({
      key: `${column.id}/${pathway.id}`,
      name: pathwayName(column, pathway, result.columns.length),
      pathway,
    })),
  );
  const budget: { key: string; name: string; check: CountryCheck }[] =
    pathways.flatMap(({ key, name, pathway }) =>
      pathway.checks
        .filter(
          (check) => check.kind === 'budget' && check.applicable !== false,
        )
        .map((check) => ({ key: `${key}/${check.id}`, name, check })),
    );
  // Requirements still to be confirmed, as the result page lists them under
  // what is missing; a check assessed again in another column counts once.
  const toConfirm = new Set(
    pathways.flatMap(({ pathway }) =>
      listsGaps(pathway)
        ? gapRules(pathway)
            .filter((check) => check.status === 'UNKNOWN')
            .map((check) => `${pathway.id}\n${check.id}`)
        : [],
    ),
  ).size;
  // Pending details of each pathway and of its checks that apply, in order
  // of appearance.
  const pending = [
    ...new Set(
      pathways.flatMap(({ pathway }) => [
        ...(pathway.pendingDetails ?? []),
        ...pathway.checks.flatMap((check) =>
          check.applicable === false ? [] : (check.pendingDetails ?? []),
        ),
      ]),
    ),
  ];
  return { budget, toConfirm, pending };
}

// Whole days from the device date to a date; negative when it has passed.
export function daysFrom(today: string, date: string) {
  return Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
}
