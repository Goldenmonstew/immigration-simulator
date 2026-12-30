// Ireland's questionnaire machine (contract in ./machine.ts). The field
// tables are in ireland-fields.ts and the draft rules in ireland-draft.ts;
// this module lays them out as steps and questions, writes edits back and
// presents the result. It imports only Ireland's engine, parameters and
// dictionary.
import type {
  CountryCheck,
  CountryPathway,
  CountryResult,
  Locale,
} from '@uk-immigration/engine';
import {
  IRELAND_DRAFT_BILL_PATHWAYS,
  IRELAND_FULL_PATHWAY_TITLES,
  evaluateIrelandDraftBill,
  evaluateIrelandFull,
  isFirstFamilyRegistration,
  ltrCovidCoverage,
  ltrDependentResidenceStart,
  ltrRenewalGapEvidence,
  type IrelandFullPathwayId,
} from '@uk-immigration/engine/ireland';
import { irelandBill2026 } from '@uk-immigration/policy-data/ireland';
import { en as ieEn, zhCN as ieZh } from '../i18n/countries/ireland';
import { machineEn, machineZh } from '../i18n/machine';
import { MAX_DATE } from './dates';
import {
  IRELAND_PATHWAYS,
  activeIrelandAnswers,
  createIrelandDraft,
  filingDateAnswerFields,
  irelandLtrEvidenceScopes,
  irelandPathwayList,
  irelandRequest,
  irelandStepErrors,
  irelandSteps,
  isRecord,
  restoreIrelandDraft,
  shownField,
  withIrelandFilingDate,
  type IrelandDraft,
} from './ireland-draft';
import {
  PATHWAY_GROUPS,
  WORK_PATHS,
  citizenshipSections,
  familySections,
  ltrFields,
  registrationFields,
  stamp5Fields,
  topFields,
  treatySections,
  workSections,
  type IrelandField,
  type IrelandFields,
} from './ireland-fields';
import {
  irelandDraftTimeRuleTitles,
  irelandRuleSets,
  irelandTimeRuleTitles,
} from './ireland-rule-sets';
import {
  advanceSteps,
  ruleSetView,
  sortedKeys,
  type AnswerState,
  type CheckView,
  type DateType,
  type DateView,
  type EditAction,
  type MachineResult,
  type Option,
  type PathwayView,
  type Question,
  type QuestionnaireMachine,
  type QuestionSection,
  type SectionView,
} from './machine';
import { sourceView, uniqueSources } from './source-link';

const dictionaries = {
  'zh-CN': { ...ieZh, ...machineZh },
  en: { ...ieEn, ...machineEn },
};
type Key = keyof (typeof dictionaries)['zh-CN'];
const say = (key: string, locale: Locale) => dictionaries[locale][key as Key];

const pathwayTitle = (id: IrelandFullPathwayId, locale: Locale) =>
  IRELAND_FULL_PATHWAY_TITLES[id][locale === 'en' ? 1 : 0];

// ---------- Results ----------

const draftBillColumn = irelandBill2026.ruleSetId;
const draftBillPaths: readonly IrelandFullPathwayId[] =
  IRELAND_DRAFT_BILL_PATHWAYS;

/**
 * The result page's wording for an assessment, also used by the life game:
 * projection notes and short titles or explanations for the checks.
 */
export function presentIrelandResult(
  result: CountryResult,
  draft: Pick<IrelandDraft, 'workStage'>,
  locale: Locale,
) {
  for (const column of result.columns)
    for (const pathway of column.pathways) {
      // A projected date assumes the documents are still valid on that day.
      if (pathway.status === 'FUTURE')
        pathway.summary = [
          pathway.summary,
          say(
            // Only an upgrade relies on the employer’s letter.
            (WORK_PATHS as readonly string[]).includes(pathway.id) &&
              !draft.workStage
              ? 'ie.result.projectedWork'
              : 'ie.result.projected',
            locale,
          ),
        ]
          .filter(Boolean)
          .join(' ');
      // Checks without their own explanation repeat the condition title. Time
      // checks keep their sentence as the explanation under a short title.
      for (const check of pathway.checks) {
        const short = irelandTimeRuleTitles[check.id];
        if (check.explanation === check.title) {
          const title =
            column.id === draftBillColumn
              ? (irelandDraftTimeRuleTitles[check.id] ?? short)
              : short;
          if (title) check.title = say(title, locale);
          else
            check.explanation = say(
              check.status === 'MET'
                ? 'ie.result.checkMet'
                : check.status === 'NOT_MET'
                  ? 'ie.result.checkNotMet'
                  : 'ie.result.checkUnknown',
              locale,
            );
        }
        // The earlier Stamp 1G clock is shown for reference only (task 89).
        if (check.id === 'IE-FAMILY-LEGACY-TIME')
          check.explanation = `${say('ie.result.legacyReference', locale)} ${check.explanation}`;
      }
    }
  return result;
}

/** What the result page shows: both columns for the draft's pathways. */
export function irelandResult(draft: IrelandDraft, locale: Locale) {
  const empty = {
    simulationDate: draft.simulationDate,
    permissions: [],
    trips: [],
    locale,
  };
  // Each pathway is assessed on its own answers, in the fixed pathway order.
  const selected = IRELAND_PATHWAYS.filter((id) => draft.pathways.includes(id));
  // These pathways also read the date on the IRP, which may be the only one
  // given. The permission it is for tells whether it is taken as renewed.
  const irpExpiresOn = selected.some((id) =>
    (PATHWAY_GROUPS.stamps as readonly string[]).includes(id),
  )
    ? draft.registration?.irpExpiresOn
    : undefined;
  const result = evaluateIrelandFull({
    ...empty,
    permissions: irpExpiresOn
      ? (draft.permissions ?? []).map((permission) => ({
          ...permission,
          to: irpExpiresOn,
        }))
      : [],
    pathways: [],
  });
  const assessed = selected.map((id) =>
    evaluateIrelandFull({ ...irelandRequest(draft, id), locale }),
  );
  result.columns[0].pathways = assessed.flatMap(
    ({ columns }) => columns[0].pathways,
  );
  // The permissions, the IRP and the LTR registration can each end with a card
  // taken as renewed; the pathways name the same ones.
  const cards = new Map(
    [result, ...assessed].flatMap(({ renewedCards = [] }) =>
      renewedCards.map((card) => [card.to, card]),
    ),
  );
  if (cards.size) result.renewedCards = [...cards.values()];
  // The Bill column assesses its two pathways the same way and lists the
  // other selected pathways as not assessed there.
  const bill = evaluateIrelandDraftBill({
    ...empty,
    pathways: selected.filter((id) => !draftBillPaths.includes(id)),
  }).columns[0];
  bill.pathways = [
    ...selected
      .filter((id) => draftBillPaths.includes(id))
      .flatMap(
        (id) =>
          evaluateIrelandDraftBill({ ...irelandRequest(draft, id), locale })
            .columns[0].pathways,
      ),
    ...bill.pathways,
  ];
  result.columns.push(bill);
  result.policyAsOf = [
    result.policyAsOf,
    irelandBill2026.asOf,
  ].sort()[1];
  return presentIrelandResult(result, draft, locale);
}

// Structural barriers to a date written back (contract §6): a missing or
// lost prerequisite status and statutory bars, as answered. Preparation
// (documents, fees, declarations, e-vetting, evidence) never blocks. Only
// these pathways give a date on time requirements alone; a filing date has
// every check met.
const blockers: Partial<Record<IrelandFullPathwayId, string[]>> = {
  // Full age and not already a citizen (A01; SRC-091 ss14, 15(1)(a),
  // 15A(1)(a)), good character (A02; ss15(1)(b), 15A(1)(b)) and residence
  // with lawful status on filing (A04; ss15(1)(c), 15A(1)(e)–(f)). A13 also
  // covers the spouse's statutory declaration and joint address evidence
  // (SRC-095), which are preparation, so it does not block.
  'IE-NATURALISATION': ['IE-A01', 'IE-A02', 'IE-A04'],
  'IE-SPOUSE': ['IE-A01', 'IE-A02', 'IE-A04'],
  // Working in the State on the matching permit (B03; SRC-096 Stamp 4
  // upgrades: Eligibility criteria) without a breach, revocation or
  // character bar (B05; SRC-383 s4(6), SRC-394).
  'IE-STAMP4-21': ['IE-B03', 'IE-B05'],
  'IE-STAMP4-57': ['IE-B03', 'IE-B05'],
  // A non-EEA applicant filing lawfully in the State (B24; SRC-097
  // Eligibility, SRC-383 s5) without a compliance or character bar (B25).
  'IE-STAMP5': ['IE-B24', 'IE-B25'],
  // Employed in the State on valid permission and able to stay so (C03;
  // SRC-398 Eligibility and application form p1), without a character bar
  // (C06; SRC-398 Eligibility and conviction or pending trial FAQs). C04
  // also covers the residence and application evidence, and C05 benefits
  // that are judged again on filing, so neither blocks.
  'IE-LTR-PRINCIPAL': ['IE-C03', 'IE-C06'],
};

// What a pathway's own step says it assesses. A first registration follows a
// grant and a renewal opens with the IRP renewal window (IRP-RENEWAL-WINDOW),
// so neither date is an application date.
function stageOf(draft: IrelandDraft, id: IrelandFullPathwayId) {
  switch (id) {
    case 'IE-STAMP4-21':
    case 'IE-STAMP4-57':
      return draft.workStage;
    case 'IE-STAMP4-INDEPENDENT-FAMILY':
    case 'IE-STAMP4-IRISH-FAMILY': {
      // As the engine reads the request: direct registration as an Irish
      // citizen's spouse is a first registration unless it is a renewal,
      // whatever the stage answer.
      const family = irelandRequest(draft, id).family;
      return isFirstFamilyRegistration(family)
        ? 'first'
        : family?.application?.registrationStage === 'renewal'
          ? 'renewal'
          : undefined;
    }
    case 'IE-STAMP5':
      return draft.stamp5Stage;
    case 'IE-LTR-PRINCIPAL':
    case 'IE-LTR-FAMILY':
      return draft.ltrStage;
    case 'IE-EU-PERMANENT':
      return draft.euStage;
    case 'IE-WA-PERMANENT':
      return draft.waStage;
  }
}
const stageDates = { first: 'approval', renewal: 'renewalWindow' } as const;

// The barriers on a date: each as answered, and age (A01) on the date
// itself, since an applicant can come of age by then. The engine judges
// the rest on the assessment day, so moving that day ahead would let an
// IRP or permission record lapse.
function blockersOn(
  pathway: CountryPathway,
  column: string,
  draft: IrelandDraft,
  locale: Locale,
  date: string,
) {
  const id = pathway.id as IrelandFullPathwayId;
  const draftBill = column === draftBillColumn;
  const ids = blockers[id] ?? [];
  const failing = pathway.checks
    .filter((check) => ids.includes(check.id) && check.status === 'NOT_MET')
    .map((check) => check.id);
  if (!failing.includes('IE-A01')) return failing;
  const later = (draftBill ? evaluateIrelandDraftBill : evaluateIrelandFull)({
    ...irelandRequest(draft, id),
    simulationDate: date,
    locale,
  }).columns[0].pathways[0];
  return later.checks.some(
    (check) => check.id === 'IE-A01' && check.status === 'NOT_MET',
  )
    ? failing
    : failing.filter((check) => check !== 'IE-A01');
}

function datesOf(
  pathway: CountryPathway,
  column: string,
  draft: IrelandDraft,
  locale: Locale,
): DateView[] {
  // A pathway that does not apply has no date to keep, nor do the Bill
  // column's rows for the pathways it does not assess.
  if (pathway.status === 'NOT_APPLICABLE') return [];
  const id = pathway.id as IrelandFullPathwayId;
  const stage = stageOf(draft, id);
  const dates: DateView[] = [];
  if (pathway.earliestDate) {
    // On a filing date every assessed condition is met.
    const type: DateType = stage ? stageDates[stage] : 'filing';
    dates.push({
      type,
      date: pathway.earliestDate,
      label: say('result.earliest', locale),
      writeBack: type === 'filing',
      blockedBy: [],
    });
  }
  // Time requirements already met add no date of their own.
  if (
    pathway.timeEarliestDate &&
    pathway.timeEarliestDate > draft.simulationDate
  ) {
    const blockedBy = blockersOn(
      pathway,
      column,
      draft,
      locale,
      pathway.timeEarliestDate,
    );
    dates.push({
      type: 'timeOnly',
      date: pathway.timeEarliestDate,
      label: say('country.timeDate', locale),
      writeBack: !blockedBy.length,
      blockedBy,
    });
  }
  return dates;
}

function checkView(check: CountryCheck): CheckView {
  return {
    id: check.id,
    title: check.title,
    status: check.status,
    applicable: check.applicable !== false,
    ...(check.kind && { kind: check.kind }),
    explanation: check.explanation,
    ...(check.fee && { fee: check.fee }),
    pendingDetails: check.pendingDetails ?? [],
    sources: uniqueSources(check.sources).map((source) => sourceView(source)),
  };
}

function pathwayView(
  pathway: CountryPathway,
  column: string,
  draft: IrelandDraft,
  locale: Locale,
): PathwayView {
  return {
    id: pathway.id,
    title: pathway.title,
    status: pathway.status,
    ...(pathway.summary && { summary: pathway.summary }),
    assumptions: pathway.assumptions,
    notChecked: pathway.notChecked ?? [],
    pendingDetails: pathway.pendingDetails ?? [],
    // A pathway that does not apply has no timing either, though the Bill
    // column's engine gives one.
    ...(pathway.timeStatus &&
      pathway.status !== 'NOT_APPLICABLE' && { timeStatus: pathway.timeStatus }),
    dates: datesOf(pathway, column, draft, locale),
    checks: pathway.checks.map(checkView),
    ...(pathway.decidedBy && { decidedBy: pathway.decidedBy }),
  };
}

function run(draft: IrelandDraft, locale: Locale): MachineResult {
  const result = irelandResult(draft, locale);
  return {
    policyAsOf: result.policyAsOf,
    columns: result.columns.map((column) => ({
      id: column.id,
      title: column.title,
      ruleSet: ruleSetView(irelandRuleSets.find(({ id }) => id === column.id)!),
      pathways: column.pathways.map((pathway) =>
        pathwayView(pathway, column.id, draft, locale),
      ),
    })),
    // The Bill column is not law.
    resultNotes: [say('ie.result.draftBillNotice', locale)],
    ...(result.renewedCards && { renewedCards: result.renewedCards }),
  };
}

// ---------- Questions ----------

type Answers = Record<string, unknown>;
type Value = Extract<EditAction, { type: 'set' }>['value'];

// What each question does with an edit. A handler returns undefined for a
// value it cannot take, which leaves the draft unchanged.
interface Handlers {
  set?(value: Value): IrelandDraft | undefined;
  add?(): IrelandDraft;
  remove?(): IrelandDraft;
  none?(none: boolean): IrelandDraft | undefined;
}

interface Context {
  draft: IrelandDraft;
  locale: Locale;
  errors: Record<string, string>;
  handlers?: Map<string, Handlers>;
  /** The LTR evidence windows the questions show, read once per draft. */
  scopes: ReturnType<typeof irelandLtrEvidenceScopes>;
}

// The field's next value in its record; undefined removes it.
type Write = (value: unknown) => IrelandDraft;

const blank = (value: Value) => value === null || value === '';
const option = (value: string, label: string, group?: string): Option => ({
  value,
  label,
  ...(group && { group }),
});
const edited = (draft: IrelandDraft): IrelandDraft => ({
  ...draft,
  completed: false,
});

// Blank answers are removed so the engine reads them as unanswered.
function withField(record: Answers, name: string, value: unknown) {
  const next = { ...record, [name]: value };
  if (value === undefined) delete next[name];
  return next;
}

// A typed number: blank clears it, anything else must be a finite number.
function readNumber(value: Value) {
  if (blank(value) || (typeof value === 'string' && !value.trim()))
    return { value: undefined };
  const number = typeof value === 'string' ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number)
    ? { value: number }
    : undefined;
}

// The bounds of a calendar year, as Australia's assessment years have.
const calendarYear = { integer: true, min: 1900, max: 2100 } as const;

const stateOf = (value: unknown): AnswerState =>
  value === undefined || value === '' ? 'unanswered' : 'answered';
// A container is answered when a question it shows is.
const shownState = (children: Question[]): AnswerState =>
  children.some((child) => child.state !== 'unanswered')
    ? 'answered'
    : 'unanswered';
const listState = (value: unknown): AnswerState =>
  !Array.isArray(value) ? 'unanswered' : value.length ? 'answered' : 'none';
// "None" for a list or multiple choice without entries: an empty answer.
// Taking it back leaves the question unanswered; where none was not
// confirmed, it changes nothing.
const noneAnswer = (value: unknown[] | undefined, write: Write) =>
  (none: boolean) =>
    value?.length
      ? undefined
      : none
        ? write([])
        : value
          ? write(undefined)
          : undefined;

function handle(ctx: Context, id: string, handlers: Handlers) {
  ctx.handlers?.set(id, handlers);
}

function base(ctx: Context, id: string, label: string, required?: boolean) {
  const error = ctx.errors[id];
  return {
    id,
    label,
    required: !!required,
    ...(error && { error: say(error, ctx.locale) }),
  };
}

function recordQuestions(
  ctx: Context,
  fields: IrelandFields,
  record: Answers,
  id: string,
  write: (next: Answers, name: string) => IrelandDraft,
): Question[] {
  return Object.entries(fields)
    .filter(([, field]) => shownField(field, ctx.draft, record, ctx.scopes))
    .map(([name, field]) =>
      fieldQuestion(ctx, name, field, record, `${id}-${name}`, (value) =>
        write(withField(record, name, value), name),
      ),
    );
}

function fieldQuestion(
  ctx: Context,
  name: string,
  field: IrelandField,
  record: Answers,
  id: string,
  write: Write,
): Question {
  const text = (key: string) => say(key, ctx.locale);
  const labelName = field.label ?? name;
  const label = text(`ie.field.${labelName}`);
  const hint = field.hint ? text(`ie.hint.${field.hint}`) : undefined;
  const question = {
    ...base(ctx, id, label, field.required),
    ...(hint && { hint }),
  };
  const value = record[name];
  const evidence = field.ltrEvidence;
  const scope = evidence && ctx.scopes?.[evidence.timeline].get(record);
  const options = (values: readonly string[]) =>
    values.map((item) => option(item, text(`ie.option.${labelName}.${item}`)));
  const blankLabel = text(
    field.blank
      ? `ie.option.${labelName}.${field.blank}`
      : field.required
        ? 'ie.form.choose'
        : 'ie.form.unknown',
  );
  const choose = (shown: string | undefined) => ({
    blankLabel,
    ...(shown && { value: shown }),
    state: stateOf(shown),
  });
  const yesNo = [
    option('yes', text('ie.form.yes')),
    option('no', text('ie.form.no')),
  ];
  // The dates a COVID-19 or renewal gap answer is for.
  const window = (dates: { from: string; to: string }) =>
    text('ie.hint.covidExtensionDates')
      .replace('{from}', dates.from)
      .replace('{to}', dates.to);
  switch (field.type) {
    case 'boolean': {
      if (evidence?.answer === 'automatic') {
        // Shown only for a registration that reads an automatic extension.
        const extension = scope!.automatic!;
        const coverage = ltrCovidCoverage(record, scope);
        const covered =
          coverage?.through === extension.to ? coverage.covered : undefined;
        const earlier =
          coverage && coverage.through < extension.to
            ? text('ie.hint.covidExtensionEarlierAnswer')
                .replace(
                  '{answer}',
                  text(coverage.covered ? 'ie.form.yes' : 'ie.form.no'),
                )
                .replace('{to}', coverage.through)
            : undefined;
        handle(ctx, id, {
          set: (next) =>
            blank(next)
              ? write(undefined)
              : next === 'yes' || next === 'no'
                ? write({
                    from: record.from,
                    to: record.to,
                    covered: next === 'yes',
                    through: extension.to,
                  })
                : undefined,
        });
        return {
          ...question,
          hint: [window(extension), hint, earlier].filter(Boolean).join(' '),
          type: 'boolean',
          options: yesNo,
          ...choose(covered === undefined ? undefined : covered ? 'yes' : 'no'),
        };
      }
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : next === 'yes' || next === 'no'
              ? write(next === 'yes')
              : undefined,
      });
      return {
        ...question,
        type: 'boolean',
        options: yesNo,
        ...choose(value === true ? 'yes' : value === false ? 'no' : undefined),
      };
    }
    case 'choice': {
      if (evidence?.answer === 'renewalGap') {
        // Shown only for a registration with a gap after the last extension.
        const gap = scope!.pending!;
        handle(ctx, id, {
          set: (next) =>
            blank(next)
              ? write(undefined)
              : typeof next === 'string' && field.options.includes(next)
                ? write({
                    ...gap,
                    registrationFrom: record.from,
                    registrationTo: record.to,
                    answer: next,
                  })
                : undefined,
        });
        return {
          ...question,
          hint: `${window(gap)} ${hint}`,
          type: 'choice',
          options: options(field.options),
          ...choose(ltrRenewalGapEvidence(record, scope)?.answer),
        };
      }
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : typeof next === 'string' && field.options.includes(next)
              ? write(next)
              : undefined,
      });
      return {
        ...question,
        type: 'choice',
        options: options(field.options),
        ...choose(
          typeof value === 'string' && field.options.includes(value)
            ? value
            : undefined,
        ),
      };
    }
    case 'multi': {
      const chosen = Array.isArray(value) ? (value as string[]) : undefined;
      handle(ctx, id, {
        set: (next) => {
          if (next === null) return write(undefined);
          if (
            !Array.isArray(next) ||
            new Set(next).size !== next.length ||
            next.some((item) => !field.options.includes(item))
          )
            return undefined;
          // Unticking the last option leaves the question unanswered; only
          // confirming there are none records an empty answer.
          return write(next.length ? [...next] : undefined);
        },
        none: noneAnswer(chosen, write),
      });
      return {
        ...question,
        type: 'multiChoice',
        options: options(field.options),
        value: chosen ?? [],
        canConfirmNone: true,
        state: listState(chosen),
      };
    }
    case 'date': {
      if (evidence?.answer === 'dependentResidence') {
        // When lawful residence as the principal's dependant began in this
        // registration, or none; kept with the registration's own dates.
        const starts = ltrDependentResidenceStart(record);
        const answer = (date: string | false) => ({
          from: record.from,
          ...(record.to ? { to: record.to } : {}),
          starts: date,
        });
        handle(ctx, id, {
          set: (next) =>
            next === null || typeof next === 'string'
              ? write(next?.trim() ? answer(next.trim()) : undefined)
              : undefined,
          none: (none) =>
            none
              ? write(answer(false))
              : starts === false
                ? write(undefined)
                : undefined,
        });
        return {
          ...question,
          type: 'date',
          max: MAX_DATE,
          canConfirmNone: true,
          ...(typeof starts === 'string' && starts && { value: starts }),
          state: starts === false ? 'none' : stateOf(starts),
        };
      }
      handle(ctx, id, {
        set: (next) =>
          next === null || typeof next === 'string'
            ? write(next?.trim() || undefined)
            : undefined,
      });
      const shown = typeof value === 'string' && value ? value : undefined;
      return {
        ...question,
        type: 'date',
        max: MAX_DATE,
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'datetime': {
      handle(ctx, id, {
        set: (next) =>
          next === null || typeof next === 'string'
            ? write(next?.trim() || undefined)
            : undefined,
      });
      const shown = typeof value === 'string' && value ? value : undefined;
      return {
        ...question,
        type: 'datetime',
        max: `${MAX_DATE}T23:59Z`,
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'number':
    case 'integer': {
      handle(ctx, id, {
        set: (next) => {
          const read = readNumber(next);
          return read && write(read.value);
        },
      });
      const shown = typeof value === 'number' ? value : undefined;
      return {
        ...question,
        type: 'number',
        integer: field.type === 'integer',
        min: 0,
        ...(field.max !== undefined && { max: field.max }),
        ...(field.year && calendarYear),
        ...(shown !== undefined && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'dates':
    case 'numbers': {
      const items = Array.isArray(value) ? (value as unknown[]) : undefined;
      const replace = (index: number, item: unknown) =>
        write(items!.map((old, other) => (other === index ? item : old)));
      // Removing the last row leaves the list unanswered.
      const remove = (index: number) =>
        write(
          items!.length > 1
            ? items!.filter((_, other) => other !== index)
            : undefined,
        );
      handle(ctx, id, {
        // A new row stays blank until the step is submitted.
        add: () => write([...(items ?? []), '']),
        none: noneAnswer(items, write),
      });
      const rows = (items ?? []).map((item, index): Question => {
        const rowId = `${id}-${index}`;
        const row = base(ctx, rowId, `${label} ${index + 1}`);
        if (field.type === 'dates') {
          handle(ctx, rowId, {
            remove: () => remove(index),
            set: (next) =>
              next === null || typeof next === 'string'
                ? replace(index, next?.trim() ?? '')
                : undefined,
          });
          const shown = typeof item === 'string' && item ? item : undefined;
          return {
            ...row,
            type: 'date',
            max: MAX_DATE,
            ...(shown && { value: shown }),
            state: stateOf(shown),
          };
        }
        handle(ctx, rowId, {
          remove: () => remove(index),
          set: (next) => {
            const read = readNumber(next);
            return read && replace(index, read.value ?? '');
          },
        });
        const shown = typeof item === 'number' ? item : undefined;
        return {
          ...row,
          type: 'number',
          integer: false,
          min: 0,
          ...(field.year && calendarYear),
          ...(shown !== undefined && { value: shown }),
          state: stateOf(shown),
        };
      });
      return {
        ...question,
        type: 'list',
        rows,
        canConfirmNone: true,
        state: listState(items),
      };
    }
    case 'group': {
      // Clearing every answer in a group removes it.
      const children = recordQuestions(
        ctx,
        field.fields,
        isRecord(value) ? value : {},
        id,
        (next) => write(Object.keys(next).length ? next : undefined),
      );
      return {
        ...question,
        type: 'group',
        ...(Object.values(field.fields).some((child) => child.required) && {
          requiredHint: text('ie.form.optionalGroup'),
        }),
        children,
        state: shownState(children),
      };
    }
    case 'list': {
      const rows = Array.isArray(value) ? (value as unknown[]) : undefined;
      handle(ctx, id, {
        add: () => write([...(rows ?? []), {}]),
        none: noneAnswer(rows, write),
      });
      const children = (rows ?? []).map((row, index): Question => {
        const rowId = `${id}-${index}`;
        // Removing the last row leaves the list unanswered.
        handle(ctx, rowId, {
          remove: () =>
            write(
              rows!.length > 1
                ? rows!.filter((_, other) => other !== index)
                : undefined,
            ),
        });
        // The row itself, so the LTR evidence windows find it.
        const questions = recordQuestions(
          ctx,
          field.fields,
          isRecord(row) ? row : {},
          rowId,
          (next) =>
            write(rows!.map((old, other) => (other === index ? next : old))),
        );
        return {
          ...base(ctx, rowId, `${label} ${index + 1}`),
          type: 'group',
          children: questions,
          state: shownState(questions),
        };
      });
      return {
        ...question,
        type: 'list',
        rows: children,
        canConfirmNone: true,
        state: listState(rows),
      };
    }
  }
}

// Questions answered on a step itself, before its folded sections.
const directFields: Record<number, (keyof typeof topFields)[]> = {
  0: ['simulationDate', 'dateOfBirth', 'birthplace', 'currentLocation'],
  1: ['permissions', 'trips'],
  2: ['marriedOn'],
  3: ['workStage', 'employmentStart'],
  4: ['familyStage'],
  5: ['stamp5Stage', 'ltrStage'],
  6: ['euStage', 'waStage'],
};

// The folded sections of each step: a top-level group split for length.
interface SectionTable {
  title: string;
  path: string[];
  fields: IrelandFields;
}
const sections = (
  group: string,
  parts: Record<string, IrelandFields>,
): SectionTable[] =>
  Object.entries(parts).map(([title, fields]) => ({
    title,
    path: [group],
    fields,
  }));
// EU residence does not use the Withdrawal Agreement scope.
const treaty = (group: 'eu' | 'wa') =>
  sections(
    group,
    group === 'eu'
      ? {
          treatyBasis: treatySections.treatyBasis,
          treatyResidence: treatySections.treatyResidence,
          treatyDocument: treatySections.treatyDocument,
        }
      : treatySections,
  );
const sectionTables: Record<number, SectionTable[]> = {
  1: [
    {
      title: 'registration',
      path: ['registration'],
      fields: registrationFields,
    },
  ],
  2: sections('citizenship', citizenshipSections),
  3: sections('work', workSections),
  4: familySections.map((section) => ({
    ...section,
    path: ['family', ...section.path],
  })),
  5: [
    { title: 'stamp5', path: ['stamp5'], fields: stamp5Fields },
    { title: 'ltr', path: ['ltr'], fields: ltrFields },
  ],
  6: [...treaty('eu'), ...treaty('wa')],
};

// A section shows when its group does, inside groups the selected pathways
// show, and it has at least one question.
function visibleSections(draft: IrelandDraft, step: number) {
  const groupShown = (path: string[]) => {
    let fields: IrelandFields = topFields;
    return path.every((name) => {
      const field = fields[name];
      if (field.type === 'group') fields = field.fields;
      return shownField(field, draft);
    });
  };
  return (sectionTables[step] ?? []).filter(
    (section) =>
      groupShown(section.path) &&
      Object.values(section.fields).some((field) => shownField(field, draft)),
  );
}

// The scenario date. The debt answer (SRC-826 s4(a)(iv), p7) is for the
// filing date, so changing it clears the answer.
function simulationDateQuestion(ctx: Context): Question {
  const { draft, locale } = ctx;
  handle(ctx, 'ie-simulationDate', {
    set: (next) => {
      if (next !== null && typeof next !== 'string') return undefined;
      const dated = withIrelandFilingDate(draft, next?.trim() ?? '');
      return dated === draft ? draft : edited(dated);
    },
  });
  return {
    ...base(
      ctx,
      'ie-simulationDate',
      say('ie.field.simulationDate', locale),
      true,
    ),
    hint: say('ie.hint.simulationDate', locale),
    type: 'date',
    max: MAX_DATE,
    ...(draft.simulationDate && { value: draft.simulationDate }),
    state: stateOf(draft.simulationDate),
  };
}

// The pathways to check, in the order ticked. Null clears them; an unknown
// or repeated pathway leaves them unchanged.
function pathwaysQuestion(ctx: Context): Question {
  const { draft, locale } = ctx;
  handle(ctx, 'ie-pathways', {
    set: (next) =>
      next === null
        ? edited({ ...draft, pathways: [] })
        : irelandPathwayList(next)
          ? edited({
              ...draft,
              pathways: [...(next as IrelandFullPathwayId[])],
            })
          : undefined,
  });
  return {
    ...base(ctx, 'ie-pathways', say('ie.form.pathways', locale), true),
    type: 'multiChoice',
    options: Object.entries(PATHWAY_GROUPS).flatMap(([group, ids]) =>
      ids.map((id) =>
        option(
          id,
          pathwayTitle(id, locale),
          say(`ie.form.group.${group}`, locale),
        ),
      ),
    ),
    value: draft.pathways,
    state: draft.pathways.length ? 'answered' : 'unanswered',
  };
}

function directQuestions(ctx: Context, step: number): Question[] {
  const fields = Object.fromEntries(
    directFields[step]
      .filter((name) => name !== 'simulationDate')
      .map((name) => [name, topFields[name]]),
  );
  const questions = recordQuestions(
    ctx,
    fields,
    ctx.draft as unknown as Answers,
    'ie',
    (next) => edited(next as unknown as IrelandDraft),
  );
  if (step !== 0) return questions;
  return [
    simulationDateQuestion(ctx),
    ...questions,
    ...(ctx.draft.scope ? [] : [pathwaysQuestion(ctx)]),
  ];
}

function sectionQuestions(ctx: Context, section: SectionTable): Question[] {
  const { draft } = ctx;
  const answers = draft as unknown as Answers;
  const [group, child] = section.path;
  const parent = answers[group] as Answers | undefined;
  const record = (child ? parent?.[child] : parent) as Answers | undefined;
  return recordQuestions(
    ctx,
    section.fields,
    record ?? {},
    ['ie', ...section.path].join('-'),
    (next, name) => {
      // An emptied record is removed, and so is an emptied parent.
      const value = Object.keys(next).length ? next : undefined;
      const outer = child ? withField(parent ?? {}, child, value) : value;
      const saved = withField(
        answers,
        group,
        outer && Object.keys(outer).length ? outer : undefined,
      );
      // The debt answer keeps the filing date it was given for.
      if (
        group === 'citizenship' &&
        filingDateAnswerFields.some((field) => field === name)
      )
        return edited(
          withField(
            saved,
            'draftSelfSufficiencyDate',
            filingDateAnswerFields.some((field) => next[field] !== undefined)
              ? draft.simulationDate
              : undefined,
          ) as unknown as IrelandDraft,
        );
      return edited(saved as unknown as IrelandDraft);
    },
  );
}

const sectionKey = ({ title, path: [group] }: SectionTable) =>
  group === 'eu' || group === 'wa' ? `${group}-${title}` : title;

/**
 * The question id of every field in a folded section, hidden ones included.
 * Errors from the last check under any of them keep the section open, also
 * after a changed answer hides the question, as the page did before.
 */
export function irelandSectionFieldIds(step: number, id: string): string[] {
  const section = (sectionTables[step] ?? []).find(
    (item) => sectionKey(item) === id,
  );
  if (!section) return [];
  const prefix = ['ie', ...section.path].join('-');
  return Object.keys(section.fields).map((name) => `${prefix}-${name}`);
}

function sectionTitle({ title, path: [group] }: SectionTable, locale: Locale) {
  const name = say(`ie.form.section.${title}`, locale);
  return group === 'eu' || group === 'wa'
    ? `${name} · ${say(`ie.form.section.${group}`, locale)}`
    : name;
}

function stepSections(
  draft: IrelandDraft,
  stepNumber: number,
  locale: Locale,
  ctx?: Context,
) {
  if (!irelandSteps(draft).some(({ step }) => step === stepNumber)) return [];
  const own = directFields[stepNumber].some((name) =>
    shownField(topFields[name], draft, draft as unknown as Answers),
  );
  return [
    ...(own
      ? [
          {
            view: {
              id: stepNumber === 0 ? 'scenario' : 'step',
              collapsible: false,
            } as SectionView,
            questions: () => (ctx ? directQuestions(ctx, stepNumber) : []),
          },
        ]
      : []),
    ...visibleSections(draft, stepNumber).map((section) => ({
      view: {
        id: sectionKey(section),
        title: sectionTitle(section, locale),
        collapsible: true,
      } as SectionView,
      questions: () => (ctx ? sectionQuestions(ctx, section) : []),
    })),
  ];
}

const context = (
  draft: IrelandDraft,
  locale: Locale,
  errors: Record<string, string>,
  handlers?: Map<string, Handlers>,
): Context => ({
  draft,
  locale,
  errors,
  handlers,
  scopes: irelandLtrEvidenceScopes(draft),
});

function getQuestions(
  draft: IrelandDraft,
  step: number,
  locale: Locale,
): QuestionSection[] {
  const ctx = context(draft, locale, irelandStepErrors(draft, step));
  return stepSections(draft, step, locale, ctx).map(({ view, questions }) => ({
    ...view,
    questions: questions(),
  }));
}

function applyEdit(draft: IrelandDraft, action: EditAction): IrelandDraft {
  const handlers = new Map<string, Handlers>();
  const ctx = context(draft, 'en', {}, handlers);
  for (const { step } of irelandSteps(draft))
    for (const { questions } of stepSections(draft, step, 'en', ctx))
      questions();
  const handler = handlers.get(action.id);
  // No Irish group may be marked as not applying, so none takes switchGroup.
  const next =
    action.type === 'set'
      ? handler?.set?.(action.value)
      : action.type === 'addRow'
        ? handler?.add?.()
        : action.type === 'removeRow'
          ? handler?.remove?.()
          : action.type === 'confirmNone'
            ? handler?.none?.(action.none)
            : undefined;
  return next ?? draft;
}

// ---------- Machine ----------

const sequence = (draft: IrelandDraft) =>
  irelandSteps(draft).map(({ step }) => step);

const localized = (errors: Record<string, string>, locale: Locale) =>
  Object.fromEntries(
    Object.entries(errors).map(([id, key]) => [id, say(key, locale)]),
  );

// Without permission records to ask for, the second step says so.
const stepHint = (draft: IrelandDraft, step: number) =>
  step === 1 && !shownField(topFields.permissions, draft)
    ? 'ie.form.intro1Treaty'
    : `ie.form.intro${step}`;

// Kept beside the answers but not answers: the step, completion and the
// filing date the debt answer was given for (the simulation date whenever
// it is shown).
const notAnswers = ['version', 'step', 'completed', 'draftSelfSufficiencyDate'];

export const irelandMachine: QuestionnaireMachine<
  IrelandDraft,
  IrelandFullPathwayId
> = {
  country: 'ie',
  version: 1,
  scopes: (locale) =>
    IRELAND_PATHWAYS.map((id) => ({ id, label: pathwayTitle(id, locale) })),
  createDraft: ({ today, scope }) => createIrelandDraft(today, scope),
  steps: (draft, locale) =>
    irelandSteps(draft).map(({ step, title }) => ({
      step,
      title: say(title, locale),
      hint: say(stepHint(draft, step), locale),
      sections: stepSections(draft, step, locale).map(({ view }) => view),
    })),
  resume: (draft) => {
    const steps = sequence(draft);
    return draft.completed || !steps.includes(draft.step)
      ? { ...draft, step: steps[0] }
      : draft;
  },
  advance: (draft, locale) => {
    const next = advanceSteps(sequence(draft), draft.step, (step) =>
      irelandStepErrors(draft, step),
    );
    if ('done' in next)
      return { draft: { ...draft, completed: true }, errors: {}, done: true };
    return {
      draft: next.step === draft.step ? draft : { ...draft, step: next.step },
      errors: localized(next.errors ?? {}, locale),
      done: false,
    };
  },
  back: (draft) => {
    const steps = sequence(draft);
    const position = steps.indexOf(draft.step);
    return position > 0 ? { ...draft, step: steps[position - 1] } : draft;
  },
  goTo: (draft, step) =>
    sequence(draft).includes(step) ? { ...draft, step } : draft,
  getQuestions,
  applyEdit,
  validateStep: (draft, step, locale) =>
    localized(irelandStepErrors(draft, step), locale),
  activeAnswers: (draft) => {
    const { pathways, simulationDate, ...rest } = activeIrelandAnswers(draft);
    const answers = Object.fromEntries(
      Object.entries(rest).filter(([key]) => !notAnswers.includes(key)),
    );
    // Through JSON, so a blank answer leaves no key behind.
    return sortedKeys(
      JSON.parse(
        JSON.stringify({
          answers,
          goals: irelandPathwayList(pathways) ?? pathways,
          simulationDate,
        }),
      ),
    );
  },
  run,
  encodeStoredDraft: (draft) => ({ country: 'ie', draft }),
  decodeStoredDraft: (value, today) =>
    isRecord(value) && value.country === 'ie'
      ? restoreIrelandDraft(value.draft, today)
      : { status: 'unreadable', dropped: [] },
};
