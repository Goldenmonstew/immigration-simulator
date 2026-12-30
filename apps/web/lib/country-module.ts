import type {
  CountryPathway,
  CountryResult,
  DecisionOutcome,
  Locale,
} from '@uk-immigration/engine';
import type { TranslationKey } from '../i18n';
import { unmetOnDate } from './gap-summary';
import type { CountryPolicy } from './policy';
import type { CountryId } from './site-countries';
import type { CountryWhatIf } from './whatif';

export interface CountryDraft {
  version: number;
  step: number;
  completed: boolean;
  simulationDate: string;
}

// A saved draft can be reopened at the step with an answer to correct.
export type DraftReadMode = boolean | 'show-correction';

// One label for every pathway, or labels by pathway id.
export type EarliestLabel =
  TranslationKey | Readonly<Partial<Record<string, TranslationKey>>>;

export interface CountryModule<D extends CountryDraft, K> {
  id: CountryId;
  version: number;
  // Result and edit links keep their scenario in the URL fragment, and
  // opening a shared link never replaces an existing local draft.
  scenarioLinks?: true;
  createDraft(): D;
  storedAnswers?: {
    encode(draft: D): object;
    decode(stored: D): D;
  };
  // Project an editable draft onto the answers used for assessment and sharing.
  activeAnswers?(draft: D): D;
  // Further limit the answers in newly encoded links.
  shareAnswers?(draft: D): D;
  // Keep evidence already in a link that can become relevant after a date change.
  comparisonAnswers?(draft: D): D;
  // Return a new draft when a local correction needs to be persisted.
  restoreStoredDraft?(draft: D, forResult?: boolean): D;
  // The steps whose answers count, in order; the UK's go on with those of the
  // principal, each at its own step within theirs.
  steps(draft: D): {
    step: number;
    principalStep?: number;
    title: TranslationKey;
  }[];
  validateStep(draft: D): Record<string, TranslationKey>;
  // Checks external input (share links, and local drafts and saved scenarios
  // unless decodeStoredDraft is given) before anything assesses it.
  decodeDraft(value: unknown, mode?: DraftReadMode): D | undefined;
  decodeStoredDraft?(value: unknown, mode?: DraftReadMode): D | undefined;
  incompleteResultMessage?(draft: D, locale: Locale): string;
  // Without a message of its own, the result page names the step at which a
  // saved draft was left, or reopened for an answer to correct.
  stepTitle?(step: number): TranslationKey;
  run(draft: D, locale: Locale): CountryResult;
  whatif: CountryWhatIf<D, K>;
  policy: CountryPolicy;
  principal?(draft: D, locale: Locale): CountryResult | undefined;
  resultNotes?(
    draft?: D,
    result?: CountryResult,
  ): {
    notices: TranslationKey[];
    dependant?: boolean;
    /** The permissions a notice is about: its {periods}. */
    periods?: { principal: boolean; from: string; to: string }[];
  };
  // Label for a pathway's earliestDate where it is not an application date.
  earliestLabel?: EarliestLabel;
  advice?: {
    text: TranslationKey;
    sourceId: string;
    linkLabel: TranslationKey;
  };
}

// Existing labels, styles and issue reports use the UK engine's status names.
export const checkLabelStatus = {
  MET: 'PASS',
  NOT_MET: 'FAIL',
  UNKNOWN: 'UNKNOWN',
} as const;

export function isDecisionOutcome(
  status: CountryPathway['status'],
): status is DecisionOutcome {
  return !(
    status === 'MET' ||
    status === 'NOT_MET' ||
    status === 'UNKNOWN' ||
    status === 'FUTURE' ||
    status === 'NOT_APPLICABLE'
  );
}

export function pathwayTitle(
  pathway: CountryPathway,
  t: (key: TranslationKey) => string,
) {
  return isDecisionOutcome(pathway.status)
    ? t(`outcome.${pathway.status}`)
    : t(`country.status.${pathway.status}`).replace(
        '{date}',
        pathway.earliestDate ?? t('result.undetermined'),
      );
}

export function earliestLabelFor(
  pathway: CountryPathway,
  label?: EarliestLabel,
): TranslationKey {
  return (
    (typeof label === 'string' ? label : label?.[pathway.id]) ??
    'result.earliest'
  );
}

export function pathwayDate(
  pathway?: CountryPathway,
  earliestLabel?: EarliestLabel,
) {
  if (!pathway || pathway.travelDate === null) return undefined;
  return pathway.travelDate
    ? {
        label: `country.${pathway.travelDate.kind}` as const,
        date: pathway.travelDate.date,
      }
    : {
        label: unmetOnDate(pathway).length
          ? ('country.timeDate' as const)
          : earliestLabelFor(pathway, earliestLabel),
        date: pathway.earliestDate,
      };
}
