// The headless questionnaire machine contract (docs/questionnaire-machine.md).
// A country's machine owns its questionnaire: which steps and questions show,
// how an edit is written back, validation, the answers assessed, the result
// and stored drafts. The web page and the iOS app only render what it returns
// and hand every edit back as an action.
//
// Machine modules import no React, what-if or browser API: the iOS app runs
// them in JavaScriptCore, which also lacks URL, URLSearchParams and
// structuredClone. Every function takes the device's `today`, and those that
// return text take the `locale`.
import type {
  CountryCheck,
  CountryPathway,
  IsoDate,
  Locale,
  PilotStatus,
  RenewedCard,
  RuleSet,
} from '@uk-immigration/engine';
import type { SourceView } from './source-link';

export type { SourceView } from './source-link';

// ---------- Questions ----------

/**
 * Standard field types. Containers: `group` is one record of different
 * questions, `set` a fixed set of like answers (tax years, test scores) and
 * `list` rows the user adds and removes.
 */
export type FieldType =
  | 'boolean'
  | 'choice'
  | 'multiChoice'
  | 'date'
  | 'datetime'
  | 'text'
  | 'number'
  | 'group'
  | 'set'
  | 'list'
  | 'note'
  | 'month';

/**
 * `unanswered`: left blank. `answered`: has a value. `none`: the user
 * confirmed there is nothing to list, or that a group does not apply.
 */
export type AnswerState = 'unanswered' | 'answered' | 'none';

export interface Option {
  value: string;
  label: string;
  /** Heading for consecutive options shown together. */
  group?: string;
  /** A sentence beside the option's name (the United States' pathways). */
  description?: string;
}

interface QuestionBase {
  /** Unique within the draft; validation errors and edits use it. */
  id: string;
  label: string;
  hint?: string;
  required: boolean;
  state: AnswerState;
  /** The step's current validation message for this question. */
  error?: string;
  /**
   * New Zealand: the answer was given for an earlier window than the
   * assessment date now asks about; `confirmWindow` keeps it for this one.
   */
  windowNotice?: string;
}

export type Question = QuestionBase &
  (
    | {
        type: 'boolean' | 'choice';
        options: Option[];
        value?: string;
        /** What an unanswered choice shows, where the country names it. */
        blankLabel?: string;
      }
    | {
        type: 'multiChoice';
        options: Option[];
        value: string[];
        /** Whether `confirmNone` applies: none ticked is then an answer (New Zealand's "none of these"). */
        canConfirmNone?: boolean;
      }
    | {
        type: 'date';
        /** A date, or the value of the alternative chosen. */
        value?: string;
        max: IsoDate;
        /**
         * Fixed answers in place of a date, such as "not yet" or "valid on the
         * simulation date": `set` one's value to choose it, which `value` then
         * holds.
         */
        alternatives?: Option[];
        /** Whether `confirmNone` applies: no such date is then an answer. */
        canConfirmNone?: boolean;
      }
    /** A UTC time to the minute, `YYYY-MM-DDTHH:MMZ`. */
    | { type: 'datetime'; value?: string; max: string }
    | { type: 'text'; value?: string }
    | {
        type: 'number';
        /** A number, or the value of the alternative chosen. */
        value?: number | string;
        integer: boolean;
        /** No minimum: an amount that can be negative (United States). */
        min?: number;
        max?: number;
        /** Fixed answers in place of a number, such as "indefinite"; as for dates. */
        alternatives?: Option[];
      }
    | {
        type: 'group';
        /** A group that may not apply: answer it with `switchGroup`. */
        options?: Option[];
        value?: string;
        children: Question[];
        /** Beside its own hint: starred questions are required once any is answered. */
        requiredHint?: string;
        /** Confirmed empty with `confirmNone`, like a list without rows. */
        canConfirmNone?: boolean;
      }
    | { type: 'set'; children: Question[] }
    | {
        type: 'list';
        /**
         * Each row is a `group` (a record), a `date`, a `number` (Ireland, New
         * Zealand's value lists and Germany's number lists) or a `choice`
         * (Germany; a choice row always has a value); `removeRow` takes its id.
         */
        rows: Question[];
        /** Whether `confirmNone` applies: some lists always have a row. */
        canConfirmNone: boolean;
        /** New Zealand: a list of values, whose new rows are blank numbers. */
        rowType?: 'number';
      }
    /** Text shown among the questions. It takes no answer. */
    | { type: 'note' }
    /** A year and month, `YYYY-MM`. */
    | { type: 'month'; value?: string }
  );

export interface SectionView {
  id: string;
  /** No title: the questions show at the top of the step. */
  title?: string;
  hint?: string;
  /** The web shows it folded, opened when it has an error. */
  collapsible: boolean;
}

export interface QuestionSection extends SectionView {
  questions: Question[];
  /** New Zealand: a note on the answers, shown after the questions. */
  notice?: string;
}

export interface StepView {
  step: number;
  title: string;
  hint?: string;
  sections: SectionView[];
}

// ---------- Edits and navigation ----------

export type EditAction =
  /** A value for a `boolean`, `choice`, `multiChoice`, `date`, `datetime`, `month`, `text` or `number` question; null clears it. */
  | {
      type: 'set';
      id: string;
      value: string | number | readonly string[] | null;
    }
  | { type: 'addRow'; id: string }
  /** `id` is the row's own id. */
  | { type: 'removeRow'; id: string }
  /**
   * For a list without rows, or a question with `canConfirmNone`: true
   * confirms there are none, false clears that. New Zealand's multiple
   * choices take it as "none of these".
   */
  | { type: 'confirmNone'; id: string; none: boolean }
  /** Pick one of a group's options; null clears the answer. */
  | { type: 'switchGroup'; id: string; option: string | null }
  /** New Zealand: keep an answer given for an earlier window (`windowNotice`). */
  | { type: 'confirmWindow'; id: string };

export type Errors = Record<string, string>;

export interface Advance<D> {
  draft: D;
  /** Errors on the step the draft now shows; empty when it moved on. */
  errors: Errors;
  /** The last step passed: the draft is complete and can be run. */
  done: boolean;
}

/**
 * Next step, or completion on the last one. The last step checks every
 * visible step again, and stops on the first with errors.
 */
export function advanceSteps<K>(
  sequence: readonly number[],
  current: number,
  validate: (step: number) => Record<string, K>,
):
  | { step: number; errors: Record<string, K> }
  | { step: number; errors?: undefined }
  | { done: true } {
  const position = sequence.indexOf(current);
  if (position < 0) return { step: sequence[0] };
  const last = position === sequence.length - 1;
  for (const step of last ? sequence : [current]) {
    const errors = validate(step);
    if (Object.keys(errors).length) return { step, errors };
  }
  return last ? { done: true } : { step: sequence[position + 1] };
}

// ---------- Results ----------

/**
 * What a date means. Write-back categories: `filing` (all assessed conditions
 * met; the application date), `requirementsMet` (assessed conditions met,
 * not an application date) and `timeOnly` (residence or time requirements
 * alone). The rest are shown only: `approval`, `travel`, `acquisition`,
 * `renewalWindow` and `obligationMet` (a status obligation is met again).
 */
export type DateType =
  | 'filing'
  | 'requirementsMet'
  | 'timeOnly'
  | 'approval'
  | 'travel'
  | 'acquisition'
  | 'renewalWindow'
  | 'obligationMet';

export interface DateView {
  type: DateType;
  date: IsoDate;
  label: string;
  /**
   * Whether the app may write the date back as a target date. Only the three
   * write-back types can, and only without a structural barrier.
   */
  writeBack: boolean;
  /** Checks that bar it on that date: prerequisite status or a statutory bar. */
  blockedBy: string[];
}

export interface CheckView {
  id: string;
  title: string;
  status: CountryCheck['status'];
  applicable: boolean;
  kind?: NonNullable<CountryCheck['kind']>;
  explanation: string;
  fee?: NonNullable<CountryCheck['fee']>;
  pendingDetails: string[];
  sources: SourceView[];
}

export interface PathwayView {
  id: string;
  title: string;
  status: CountryPathway['status'];
  summary?: string;
  assumptions: string[];
  notChecked: string[];
  pendingDetails: string[];
  /** Status of the time requirements alone, shown when it differs. */
  timeStatus?: PilotStatus;
  dates: DateView[];
  checks: CheckView[];
  /** The checks the outcome rests on, when the engine names them. */
  decidedBy?: string[];
}

export interface RuleSetView {
  id: string;
  kind: RuleSet['kind'];
  status: RuleSet['status'];
  effectiveFrom?: IsoDate;
}

export interface ColumnView {
  id: string;
  title: string;
  ruleSet: RuleSetView;
  pathways: PathwayView[];
}

export interface MachineResult {
  policyAsOf: IsoDate;
  /** The assessment stopped early; columns may still follow. */
  shortCircuit?: { reason: string; message: string; sources: SourceView[] };
  columns: ColumnView[];
  resultNotes: string[];
  advice?: { text: string; linkLabel: string; source: SourceView };
  /** The cards the dates take as renewed on time, as the engine names them. */
  renewedCards?: RenewedCard[];
}

export function ruleSetView(set: RuleSet): RuleSetView {
  return {
    id: set.id,
    kind: set.kind,
    status: set.status,
    ...(set.effectiveFrom && { effectiveFrom: set.effectiveFrom }),
  };
}

// ---------- Stored drafts ----------

/**
 * `intact`: read as saved. `migrated`: an older version converted without
 * loss. `partial`: some answers were dropped or the draft needs finishing
 * again. `unreadable`: nothing could be restored; keep the original.
 */
export type RestoreStatus = 'intact' | 'migrated' | 'partial' | 'unreadable';

export interface Restored<D> {
  status: RestoreStatus;
  draft?: D;
  /** Question ids whose saved answers were dropped. */
  dropped: string[];
}

export interface StoredDraft<D> {
  country: string;
  draft: D;
}

// ---------- Machine ----------

export interface QuestionnaireMachine<D, S extends string = string> {
  country: string;
  /** The draft format version. */
  version: number;
  /** Goals or pathways a draft can be scoped to, with their names. */
  scopes(locale: Locale): { id: S; label: string }[];
  /** A scoped draft asks no goal question; its questions and result cover only the scope. */
  createDraft(options: { today: IsoDate; scope?: readonly S[] }): D;
  steps(draft: D, locale: Locale, today: IsoDate): StepView[];
  /** The draft to reopen for editing: a finished one starts at the first step. */
  resume(draft: D, today: IsoDate): D;
  advance(draft: D, locale: Locale, today: IsoDate): Advance<D>;
  back(draft: D, today: IsoDate): D;
  goTo(draft: D, step: number, today: IsoDate): D;
  getQuestions(
    draft: D,
    step: number,
    locale: Locale,
    today: IsoDate,
  ): QuestionSection[];
  /** Unknown or hidden questions and invalid values leave the draft unchanged. */
  applyEdit(draft: D, action: EditAction, today: IsoDate): D;
  validateStep(draft: D, step: number, locale: Locale, today: IsoDate): Errors;
  /** The answers assessed, without the step, completion or hidden answers, keys sorted. */
  activeAnswers(draft: D): object;
  run(draft: D, locale: Locale, today: IsoDate): MachineResult;
  encodeStoredDraft(draft: D): StoredDraft<D>;
  decodeStoredDraft(value: unknown, today: IsoDate): Restored<D>;
}

/** A copy with object keys sorted, so equal answers serialise the same. */
export function sortedKeys<T>(value: T): T {
  if (Array.isArray(value)) return value.map(sortedKeys) as T;
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .map((key) => [key, sortedKeys((value as Record<string, unknown>)[key])]),
  ) as T;
}

// ---------- Additions for Japan (task 213) ----------

/** Optional parts some questions carry (merged into QuestionBase). */
interface QuestionBase {
  /**
   * `date` and `number`: a checkbox that answers with a stated alternative
   * instead of a value, such as "none yet" or "indefinite". `set` its
   * `value` to choose it; `null` clears the question. While `chosen`, the
   * question has no `value`.
   */
  alternative?: { value: string; label: string; chosen: boolean };
  /** A button that copies another answer into this one: `set` its `value`. */
  copy?: { label: string; value: string };
  /**
   * `multiChoice`: the web shows the option groups compactly, in columns
   * on wide screens. The app may ignore it.
   */
  compact?: boolean;
}
