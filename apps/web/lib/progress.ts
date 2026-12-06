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
import { germanyModule } from './germany-module';
import { greeceModule } from './greece-module';
import { irelandModule } from './ireland-module';
import { japanModule } from './japan-module';
import { malaysiaModule } from './malaysia-module';
import { newZealandModule } from './new-zealand-module';
import { readPageResult } from './page-result';
import { portugalModule } from './portugal-module';
import { siteCountries, type CountryId } from './site-countries';
import { spainModule } from './spain-module';
import { draftStorage } from './storage';
import { ukModule } from './uk-module';
import { unitedStatesModule } from './united-states-module';

export type ProgressModule = CountryModule<CountryDraft, unknown>;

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

const dateFields = ['earliestDate', 'timeEarliestDate', 'travelDate'] as const;
export type DateField = (typeof dateFields)[number];

export interface PathwaySummary {
  column: string;
  id: string;
  status: CountryPathway['status'];
  earliestDate?: string;
  timeEarliestDate?: string;
  travelDate?: { kind: 'departure' | 'returnDeadline'; date?: string };
}

export interface ProgressSummary {
  policyAsOf: string;
  pathways: PathwaySummary[];
}

export type SummaryChange =
  | { kind: 'policy'; from: string; to: string }
  | { kind: 'status'; from: PathwaySummary; to: PathwaySummary }
  | {
      kind: 'date';
      field: DateField;
      from: PathwaySummary;
      to: PathwaySummary;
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
  // Notes and summaries can be read and saved.
  available: boolean;
}

export function summarize(result: CountryResult): ProgressSummary {
  return {
    policyAsOf: result.policyAsOf,
    pathways: result.columns.flatMap((column) =>
      column.pathways.map((pathway) => ({
        column: column.id,
        id: pathway.id,
        status: pathway.status,
        earliestDate: pathway.earliestDate,
        timeEarliestDate: pathway.timeEarliestDate,
        travelDate: pathway.travelDate ?? undefined,
      })),
    ),
  };
}

export function summaryDate(pathway: PathwaySummary, field: DateField) {
  return field === 'travelDate' ? pathway.travelDate?.date : pathway[field];
}

// Only the summary fields are compared, never the wording.
export function compareSummaries(
  previous: ProgressSummary,
  current: ProgressSummary,
): SummaryChange[] {
  const key = (pathway: PathwaySummary) => `${pathway.column}\n${pathway.id}`;
  const before = new Map(previous.pathways.map((item) => [key(item), item]));
  const changes: SummaryChange[] = [];
  if (previous.policyAsOf !== current.policyAsOf)
    changes.push({
      kind: 'policy',
      from: previous.policyAsOf,
      to: current.policyAsOf,
    });
  for (const to of current.pathways) {
    const from = before.get(key(to));
    before.delete(key(to));
    if (!from) {
      changes.push({ kind: 'added', to });
      continue;
    }
    if (from.status !== to.status) changes.push({ kind: 'status', from, to });
    for (const field of dateFields)
      if (summaryDate(from, field) !== summaryDate(to, field))
        changes.push({ kind: 'date', field, from, to });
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
    return typeof value?.policyAsOf === 'string' &&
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
  const state: ProgressState = { countries: [], rejected: [], available: true };
  for (const { id } of siteCountries) {
    const country = progressModule(id);
    const note = readItem(noteKey(id));
    if (note === undefined) state.available = false;
    const { draft, result } = readPageResult(country, locale);
    if (!draft || !result) {
      if (draftStorage(country).rejected) state.rejected.push(id);
      continue;
    }
    const summary = summarize(result);
    const saved = readSummary(id);
    if (!saved) writeItem(summaryKey(id), JSON.stringify(summary));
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

export function acknowledgeChanges(id: CountryId, summary: ProgressSummary) {
  return writeItem(summaryKey(id), JSON.stringify(summary));
}

export function saveNote(id: CountryId, note: string) {
  return writeItem(noteKey(id), note);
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

export interface TimelineItem {
  date: string;
  label: TranslationKey;
  name: string;
  pathway: CountryPathway;
}

// Every pathway date the result gives, earliest first. The filing (or
// travel) date follows the result page; the time requirements date is added.
export function progressTimeline(
  country: { earliestLabel?: EarliestLabel },
  result: CountryResult,
) {
  const items: TimelineItem[] = [];
  const undated: { name: string; pathway: CountryPathway }[] = [];
  for (const column of result.columns)
    for (const pathway of column.pathways) {
      const name = pathwayName(column, pathway, result.columns.length);
      const primary = pathwayDate(pathway, country.earliestLabel);
      const dated = items.length;
      if (primary?.date)
        items.push({ date: primary.date, label: primary.label, name, pathway });
      if (pathway.timeEarliestDate)
        items.push({
          date: pathway.timeEarliestDate,
          label: 'country.timeDate',
          name,
          pathway,
        });
      if (items.length === dated) undated.push({ name, pathway });
    }
  items.sort((a, b) => a.date.localeCompare(b.date));
  return { items, undated };
}

export function progressChecks(result: CountryResult) {
  const pathways = result.columns.flatMap((column) =>
    column.pathways.map((pathway) => ({ column, pathway })),
  );
  const budget: { key: string; check: CountryCheck }[] = pathways.flatMap(
    ({ column, pathway }) =>
      pathway.checks
        .filter((check) => check.kind === 'budget')
        .map((check) => ({
          key: `${column.id}/${pathway.id}/${check.id}`,
          check,
        })),
  );
  const unknown = pathways
    .flatMap(({ pathway }) => pathway.checks)
    .filter(
      (check) => check.status === 'UNKNOWN' && check.applicable !== false,
    ).length;
  const pending = [
    ...new Set(pathways.flatMap(({ pathway }) => pathway.pendingDetails ?? [])),
  ];
  return { budget, unknown, pending };
}

// Whole days from the device date to a date; negative when it has passed.
export function daysFrom(today: string, date: string) {
  return Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000);
}
