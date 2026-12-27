// Germany's questionnaire machine (contract in ./machine.ts). The step and
// field tables are in germany-fields.ts and the draft rules in
// germany-draft.ts; this module turns them into questions, writes each edit
// back to the record the answer lives in and presents the result. It imports
// only Germany's engine, parameters and questionnaire dictionary.
import type {
  CountryCheck,
  CountryPathway,
  CountryResult,
  Locale,
} from '@uk-immigration/engine';
import {
  DE_FULL_ROUTES,
  DE_PROCEDURE_CHECKS,
  evaluateGermanyFull,
  germanyPermitToRenew,
  type DeFullRequest,
  type DeFullRoute,
  type DePermitKind,
} from '@uk-immigration/engine/germany';
import { deFormEn, deFormZh } from '../i18n/countries/germany-form';
import { machineEn, machineZh } from '../i18n/machine';
import { MAX_DATE, validDate } from './dates';
import {
  activeGermanyAnswers,
  createGermanyDraft,
  decodeGermanyDraft,
  endDateRequired,
  germanyScopeRoutes,
  germanySteps,
  germanyStepErrors,
  isRecord,
  needsGermanyFirstEntry,
  readEarlierAnswers,
  selectedSettlementDetailRoutes,
  storeGermanyAnswers,
  type GermanyDraft,
  type GermanyPathwayId,
} from './germany-draft';
import {
  basicFields,
  citizenshipRouteFields,
  citizenshipSections,
  citizenshipSectionsFor,
  commonSections,
  feeFields,
  GERMANY_ROUTE_GROUPS,
  historyFields,
  optionKey,
  settlementRouteFields,
  type GermanyField,
} from './germany-fields';
import { germanyRuleSets } from './germany-rule-sets';
import {
  advanceSteps,
  ruleSetView,
  sortedKeys,
  type AnswerState,
  type CheckView,
  type DateView,
  type EditAction,
  type MachineResult,
  type Option,
  type PathwayView,
  type Question,
  type QuestionnaireMachine,
  type QuestionSection,
  type Restored,
  type SectionView,
} from './machine';
import { sourceView, uniqueSources } from './source-link';

const dictionaries = {
  'zh-CN': { ...deFormZh, ...machineZh },
  en: { ...deFormEn, ...machineEn },
};
type Key = keyof (typeof dictionaries)['zh-CN'];
const say = (key: string, locale: Locale) => dictionaries[locale][key as Key];

type Answers = Record<string, unknown>;

// ---------- Results ----------

// Fees, the solemn declaration and certificate after approval, and the
// procedural notes that do not decide a pathway are shown apart; only
// requirements and time requirements are gaps.
function checkKind(
  id: string,
  documentedTravel: boolean,
): CountryCheck['kind'] {
  if (/^DE-C(6[5-9]|7[01])(-|$)/.test(id)) return 'budget';
  if (id === 'DE-C54') return 'afterApproval';
  if (DE_PROCEDURE_CHECKS.has(id)) return 'information';
  // With per-document records R00 rests on each document (§ 51); the engine
  // keeps the generic absence limit only as the baseline explanation.
  if (documentedTravel && id === 'DE-C63-time') return 'information';
  if (
    id.endsWith('-time') ||
    ['DE-C13', 'DE-C28', 'DE-C44', 'DE-C55'].includes(id)
  )
    return 'time';
  return 'requirement';
}

/** Sets each check's display group, as the result page shows it. */
export function classifyGermanyChecks(
  result: CountryResult,
  documentedTravel: boolean,
) {
  for (const pathway of result.columns[0].pathways)
    for (const check of pathway.checks)
      check.kind = checkKind(
        check.id,
        documentedTravel && pathway.id === 'DE-R00',
      );
  return result;
}

// The answers assessed. Without routes the engine assesses every route.
function germanyRequest(draft: GermanyDraft, locale: Locale): DeFullRequest {
  const confirmed = activeGermanyAnswers(draft);
  return {
    ...confirmed,
    routes: confirmed.routes.length ? confirmed.routes : undefined,
    locale,
  };
}

const classified = (request: DeFullRequest) =>
  classifyGermanyChecks(
    evaluateGermanyFull(request),
    request.mobility?.titles !== undefined,
  );

/** The web's result; the town game classifies its own the same way. */
export const germanyResult = (draft: GermanyDraft, locale: Locale) =>
  classified(germanyRequest(draft, locale));

// The app may assess a draft before it is finished. An answer the draft's
// steps would reject on continuing (a blank required answer, an invalid
// date, month or number, a row or record left incomplete) is left out with
// the whole answer it belongs to, so a list or group is read as unanswered,
// and an unreadable simulation date is today. A finished draft has nothing
// to leave out. Leaving answers out can hide a structural barrier, so an
// unfinished draft writes no date back.
function assessed(draft: GermanyDraft, locale: Locale, today: string) {
  const request = germanyRequest(draft, locale) as DeFullRequest & Answers;
  if (!validDate(request.simulationDate)) request.simulationDate = today;
  let unfinished = false;
  for (const step of sequence(draft)) {
    const errors = Object.keys(germanyStepErrors(draft, step));
    if (!errors.length) continue;
    unfinished = true;
    for (const { fields, prefix, home } of stepSections(draft, step, locale))
      for (const { name } of fields) {
        const id = `${prefix}-${name}`;
        if (
          name === 'simulationDate' ||
          !errors.some((key) => key === id || key.startsWith(`${id}-`))
        )
          continue;
        const at = homeOf(name, home);
        if (at)
          request[at] = { ...(request[at] as Answers), [name]: undefined };
        else request[name] = undefined;
      }
  }
  return { request: request as DeFullRequest, unfinished };
}

// The routes whose dates come from the residence timeline (the engine's
// `timing`). Retention under § 51 (R00) is kept rather than applied for, so
// its dates are shown only; R09–R14 and R16–R18 give no date.
const datedRoutes: DeFullRoute[] = [
  'R01',
  'R02',
  'R03',
  'R04',
  'R05',
  'R05-fast',
  'R06',
  'R07',
  'R08',
  'R15',
];

// Structural barriers, checked on the date itself: the status a route rests
// on and statutory bars. Livelihood, insurance, pension months, language,
// knowledge tests, housing, documents and identity evidence, declarations,
// fees, decisions still pending and work authorisation are preparation and
// never block a date. AufenthG is SRC-100, StAG SRC-101.
// The title relied on is still in force (AufenthG §§ 51 Abs. 1–4, 7, 9–10,
// 81 Abs. 4).
const titleHeld = 'DE-C63-current';
// A refusal ground or expulsion interest on security grounds (AufenthG
// §§ 5 Abs. 1 Nr. 2, Abs. 4, 9 Abs. 2 Nr. 4, 9a Abs. 2 Nr. 5, 54). Its
// procedural twin DE-C06-authority fails on the same answers.
const security = 'DE-C06';
const naturalisation = [
  // A foreign national or stateless person (StAG §§ 8 Abs. 1, 10 Abs. 1
  // Satz 1); see `structural` below.
  'DE-C46',
  // Lawful habitual residence and a title that qualifies (StAG § 10 Abs. 1
  // Satz 1 Nr. 2).
  'DE-C47',
  // Convictions beyond those StAG § 12a disregards (StAG §§ 8 Abs. 1 Nr. 2,
  // 10 Abs. 1 Satz 1 Nr. 5, 12a).
  'DE-C52',
  // The exclusion grounds of StAG § 11 and the security review.
  'DE-C53',
  // The bar after a withdrawn naturalisation or a finding of deception
  // (StAG § 35a; in force from the date in SRC-150).
  'DE-C53-bar',
];
const blockers: Partial<Record<DeFullRoute, string[]>> = {
  R01: [security, titleHeld],
  R02: [security, titleHeld],
  // A Blue Card on the decision date (AufenthG § 18c Abs. 2 Satz 1).
  R03: [security, 'DE-C19', titleHeld],
  // Family life with the German citizen (AufenthG § 28 Abs. 1–3).
  R04: [security, 'DE-C22', titleHeld],
  // A protection or resettlement title without withdrawal grounds (AufenthG
  // §§ 26 Abs. 3 Sätze 1, 3, 6, 104 Abs. 5), and no BAMF notice of
  // deprivation, revocation or withdrawal (§ 26 Abs. 3 Satz 1 Nr. 2, Satz 3
  // Nr. 2).
  R05: [security, 'DE-C24-title', 'DE-C24-notice', titleHeld],
  'R05-fast': [security, 'DE-C24-title', 'DE-C24-notice', titleHeld],
  // Not an excluded status (AufenthG § 9a Abs. 3 Nr. 1–5).
  R06: [security, 'DE-C27', titleHeld],
  R07: [...naturalisation, titleHeld],
  // The marriage or partnership with a German citizen and family life (StAG
  // § 9 Abs. 1), or the exception after it ended (§ 9 Abs. 2). A refused
  // decision on prolonged separation also fails DE-C56: it bears on that
  // family life.
  R08: [...naturalisation, 'DE-C56', 'DE-C57', titleHeld],
  // The marital community has ended and the former spouse holds a permanent
  // title (AufenthG §§ 28 Abs. 3, 31 Abs. 3).
  R15: [security, 'DE-C42-family', titleHeld],
};
// DE-C46 also covers identity evidence and capacity, which are preparation:
// it blocks only when the applicant is not a foreign national or stateless.
const structural: Record<string, (request: DeFullRequest) => boolean> = {
  'DE-C46': (request) =>
    request.citizenship?.foreignNationalOrStateless === false,
};

// The barriers on a date: the route assessed again with that simulation
// date. The documents are reviewed as on the simulation date, so a permit
// that takes effect later and has no review of its own is to be confirmed
// on the date: it is reviewed with only its kind and start, and its own end
// date still applies. A review without a start that matches no permit held
// on the simulation date is the later permit's own, and an empty list of
// reviews means no document is held: neither gets a placeholder. The date
// takes the last permit as renewed on time, so neither its own end date nor
// the one in its review applies.
function blockersOn(request: DeFullRequest, route: DeFullRoute, date: string) {
  const listed = blockers[route] ?? [];
  const renewed = germanyPermitToRenew(request);
  const isRenewed = ({ kind, from }: { kind: string; from?: string }) =>
    kind === renewed?.kind && (!from || from === renewed.from);
  const titles = request.mobility?.titles?.map((title) =>
    isRenewed(title) ? { ...title, validTo: null } : title,
  );
  const permits = (request.permits ?? []).map((permit) =>
    isRenewed(permit) ? { ...permit, to: undefined, validTo: null } : permit,
  );
  const reviewedLater = (kind: string) =>
    titles?.some((title) => title.kind === kind && !title.from) &&
    !permits.some(
      (permit) =>
        permit.kind === kind &&
        permit.from <= request.simulationDate &&
        !titles.some(
          (title) => title.kind === kind && title.from === permit.from,
        ),
    );
  const unreviewed = permits
    .filter(
      ({ kind, from }) =>
        from > request.simulationDate &&
        !titles?.some((title) => title.kind === kind && title.from === from) &&
        !reviewedLater(kind),
    )
    .map(({ kind, from }) => ({ kind, from }));
  const onDate: DeFullRequest = {
    ...request,
    simulationDate: date,
    routes: [route],
    permits,
    ...(titles?.length && {
      mobility: { ...request.mobility, titles: [...titles, ...unreviewed] },
    }),
  };
  const [pathway] = evaluateGermanyFull(onDate).columns[0].pathways;
  return pathway.checks
    .filter(
      (check) =>
        listed.includes(check.id) &&
        check.status === 'NOT_MET' &&
        (structural[check.id]?.(onDate) ?? true),
    )
    .map(({ id }) => id);
}

function datesOf(
  pathway: CountryPathway,
  request: DeFullRequest,
  unfinished: boolean,
  locale: Locale,
): DateView[] {
  const route = pathway.id.slice('DE-'.length) as DeFullRoute;
  const retention = route === 'R00';
  if (!retention && !datedRoutes.includes(route)) return [];
  const dates: DateView[] = [];
  // Every assessed requirement is met on this date (MET on the simulation
  // date, or FUTURE); it is not an application date. A FUTURE pathway's
  // other conditions are assessed on the simulation date, so its date is
  // checked on the day itself.
  if (pathway.earliestDate) {
    const blockedBy =
      retention || pathway.status !== 'FUTURE'
        ? []
        : blockersOn(request, route, pathway.earliestDate);
    dates.push({
      type: retention ? 'obligationMet' : 'requirementsMet',
      date: pathway.earliestDate,
      label: say('de.result.earliest', locale),
      writeBack: !retention && !unfinished && !blockedBy.length,
      blockedBy,
    });
  }
  if (pathway.timeEarliestDate) {
    const blockedBy = retention
      ? []
      : blockersOn(request, route, pathway.timeEarliestDate);
    dates.push({
      type: retention ? 'obligationMet' : 'timeOnly',
      date: pathway.timeEarliestDate,
      label: say('country.timeDate', locale),
      writeBack: !retention && !unfinished && !blockedBy.length,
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
  request: DeFullRequest,
  unfinished: boolean,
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
    ...(pathway.timeStatus && { timeStatus: pathway.timeStatus }),
    dates: datesOf(pathway, request, unfinished, locale),
    checks: pathway.checks.map(checkView),
  };
}

function run(
  draft: GermanyDraft,
  locale: Locale,
  today: string,
): MachineResult {
  const { request, unfinished } = assessed(draft, locale, today);
  const result = classified(request);
  return {
    policyAsOf: result.policyAsOf,
    columns: result.columns.map((column) => ({
      id: column.id,
      title: column.title,
      ruleSet: ruleSetView(germanyRuleSets.find(({ id }) => id === column.id)!),
      // Only the draft's routes, also when it has none.
      pathways: column.pathways
        .filter(({ id }) => draft.routes.some((route) => id === `DE-${route}`))
        .map((pathway) => pathwayView(pathway, request, unfinished, locale)),
    })),
    resultNotes: [],
    ...(result.renewedCards && { renewedCards: result.renewedCards }),
  };
}

// ---------- Questions ----------

type Value = Extract<EditAction, { type: 'set' }>['value'];

// What each question does with an edit. A handler returns undefined for a
// value it cannot take, which leaves the draft unchanged.
interface Handlers {
  set?(value: Value): GermanyDraft | undefined;
  add?(): GermanyDraft;
  remove?(): GermanyDraft;
  none?(none: boolean): GermanyDraft | undefined;
}

interface Context {
  draft: GermanyDraft;
  locale: Locale;
  errors: Record<string, string>;
  handlers?: Map<string, Handlers>;
}

type Write = (value: unknown) => GermanyDraft;

// The records answers live in. Some route questions keep their answers at
// the draft root or in `mobility`, as the engine reads them.
type Home = 'common' | 'settlement' | 'citizenship' | 'fees';
const rootAnswers = new Set([
  'simulationDate',
  'firstEntry',
  'birthDate',
  'permits',
  'trips',
  'contributionMonths',
  'trainedInGermany',
  'blueCardEmploymentMonths',
  'germanB1',
  'germanC1',
  'marriedOn',
  'spouseGermanSince',
]);
const mobilityAnswers = new Set(['titles', 'blueCard', 'freedom']);
const homeOf = (name: string, home?: Home) =>
  rootAnswers.has(name)
    ? undefined
    : mobilityAnswers.has(name)
      ? ('mobility' as const)
      : home;

const blank = (value: Value) => value === null || value === '';
const isOption = (options: readonly string[], value: unknown) =>
  options.some((item) => item === value);
const option = (value: string, label: string, group?: string): Option => ({
  value,
  label,
  ...(group && { group }),
});
const edited = (draft: GermanyDraft, patch: Partial<GermanyDraft>) => ({
  ...draft,
  ...patch,
  completed: false,
});

// A cleared answer is removed from its record.
function withAnswer(record: Answers, name: string, value: unknown) {
  const next = { ...record, [name]: value };
  if (value === undefined) delete next[name];
  return next;
}

// An answer at the draft root is set to undefined when cleared, so a patch
// of the draft clears it too; the simulation date is cleared to ''.
function written(
  draft: GermanyDraft,
  home: Home | undefined,
  name: string,
  value: unknown,
): GermanyDraft {
  const at = homeOf(name, home);
  if (!at)
    return edited(draft, {
      [name]: name === 'simulationDate' ? (value ?? '') : value,
    });
  return edited(draft, {
    [at]: withAnswer((draft[at] ?? {}) as Answers, name, value),
  });
}

// A typed number: blank clears it, anything else must be a finite number.
function readNumber(value: Value, blankValue: null | undefined) {
  if (blank(value) || (typeof value === 'string' && !value.trim()))
    return { value: blankValue };
  const number = typeof value === 'string' ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number)
    ? { value: number }
    : undefined;
}

const stateOf = (value: unknown): AnswerState =>
  value === undefined || value === '' ? 'unanswered' : 'answered';
// A container is answered when a question it shows is.
const shownState = (children: Question[]): AnswerState =>
  children.some((child) => child.state !== 'unanswered')
    ? 'answered'
    : 'unanswered';
const listState = (value: unknown): AnswerState =>
  !Array.isArray(value) ? 'unanswered' : value.length ? 'answered' : 'none';

function handle(ctx: Context, id: string, handlers: Handlers) {
  ctx.handlers?.set(id, handlers);
}

function base(ctx: Context, id: string, label: string, required = false) {
  const error = ctx.errors[id];
  return {
    id,
    label,
    required,
    ...(error && { error: say(error, ctx.locale) }),
  };
}

// The questions a record shows. Inside a group or a list row, an edit also
// removes the answers its questions no longer show.
function recordQuestions(
  ctx: Context,
  fields: GermanyField[],
  values: Answers,
  id: string,
  write: (name: string, value: unknown) => GermanyDraft,
): Question[] {
  return fields
    .filter((field) => !field.when || field.when(values))
    .map((field) =>
      fieldQuestion(ctx, field, values, `${id}-${field.name}`, (value) =>
        write(field.name, value),
      ),
    );
}

function nestedWrite(
  fields: GermanyField[],
  record: Answers,
  replace: (next: Answers) => GermanyDraft,
) {
  return (name: string, value: unknown) => {
    const next = withAnswer(record, name, value);
    for (const field of fields)
      if (field.when && !field.when(next)) delete next[field.name];
    return replace(next);
  };
}

function rowsOf(value: unknown) {
  return Array.isArray(value) ? (value as unknown[]) : [];
}

function fieldQuestion(
  ctx: Context,
  field: GermanyField,
  values: Answers,
  id: string,
  write: Write,
): Question {
  const text = (key: string) => say(key, ctx.locale);
  const value = values[field.name];
  const label = text(`de.field.${field.label}`);
  // A § 20 job-seeking permit and an opportunity card end on a date.
  const required =
    !!field.required ||
    (field.name === 'to' &&
      typeof values.kind === 'string' &&
      !!endDateRequired(values.kind as DePermitKind));
  const hint = field.hint && text(`de.form.${field.hint}`);
  const question = {
    ...base(ctx, id, label, required),
    ...(hint && { hint }),
  };
  const rows = rowsOf(value);
  // Removing the last row leaves the list unanswered.
  const remove = (index: number) =>
    write(
      rows.length === 1
        ? undefined
        : rows.filter((_, other) => other !== index),
    );
  const replace = (index: number, row: unknown) =>
    write(rows.map((old, other) => (other === index ? row : old)));
  switch (field.type) {
    case 'boolean': {
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : next === 'yes' || next === 'no'
              ? write(next === 'yes')
              : undefined,
      });
      const shown = value === true ? 'yes' : value === false ? 'no' : undefined;
      return {
        ...question,
        type: 'boolean',
        options: [
          option('yes', text('de.form.yes')),
          option('no', text('de.form.no')),
        ],
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'choice': {
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : typeof next === 'string' && isOption(field.options, next)
              ? write(next)
              : undefined,
      });
      const shown = typeof value === 'string' ? value : undefined;
      return {
        ...question,
        type: 'choice',
        options: field.options.map((item) =>
          option(item, text(optionKey(field, item))),
        ),
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'date':
    case 'nullable-date': {
      // "Valid on the simulation date" or "no extension": stored as null.
      const alternative =
        field.type === 'nullable-date'
          ? option(field.nullLabel, text(`de.form.${field.nullLabel}`))
          : undefined;
      handle(ctx, id, {
        set: (next) =>
          next === null
            ? write(undefined)
            : alternative && next === alternative.value
              ? write(null)
              : typeof next === 'string'
                ? write(next.trim() || undefined)
                : undefined,
      });
      const shown =
        alternative && value === null
          ? alternative.value
          : typeof value === 'string'
            ? value
            : undefined;
      return {
        ...question,
        type: 'date',
        max: MAX_DATE,
        ...(alternative && { alternatives: [alternative] }),
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'month':
    case 'text': {
      // Text is kept as typed: the web writes every keystroke back, and
      // trimming would drop the space before the next word.
      handle(ctx, id, {
        set: (next) =>
          next === null
            ? write(undefined)
            : typeof next === 'string'
              ? write(
                  (field.type === 'month' ? next.trim() : next) || undefined,
                )
              : undefined,
      });
      const shown = typeof value === 'string' ? value : undefined;
      return {
        ...question,
        ...(field.type === 'month'
          ? { type: 'month' as const }
          : { type: 'text' as const }),
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'number':
    case 'integer': {
      handle(ctx, id, {
        set: (next) => {
          const read = readNumber(next, undefined);
          return read && write(read.value);
        },
      });
      const shown =
        typeof value === 'number' && Number.isFinite(value) ? value : undefined;
      return {
        ...question,
        type: 'number',
        integer: field.type === 'integer',
        min: 0,
        ...(shown !== undefined && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'number-list':
    case 'integer-list': {
      // A new row is empty (null) until a number is entered.
      handle(ctx, id, {
        add: () => write([...rows, null]),
        none: (none) =>
          rows.length ? undefined : write(none ? [] : undefined),
      });
      const integer = field.type === 'integer-list';
      return {
        ...question,
        type: 'list',
        rows: rows.map((row, index): Question => {
          const rowId = `${id}-${index}`;
          handle(ctx, rowId, {
            remove: () => remove(index),
            set: (next) => {
              const read = readNumber(next, null);
              return read && replace(index, read.value);
            },
          });
          const shown =
            typeof row === 'number' && Number.isFinite(row) ? row : undefined;
          return {
            ...base(ctx, rowId, `${label} ${index + 1}`),
            type: 'number',
            integer,
            min: 0,
            ...(shown !== undefined && { value: shown }),
            state: stateOf(shown),
          };
        }),
        canConfirmNone: true,
        state: listState(value),
      };
    }
    case 'choice-list': {
      // A new row takes the first option; a row cannot be blank.
      handle(ctx, id, { add: () => write([...rows, field.options[0]]) });
      const options = field.options.map((item) =>
        option(item, text(optionKey(field, item))),
      );
      return {
        ...question,
        type: 'list',
        rows: rows.map((row, index): Question => {
          const rowId = `${id}-${index}`;
          handle(ctx, rowId, {
            remove: () => remove(index),
            set: (next) =>
              typeof next === 'string' && isOption(field.options, next)
                ? replace(index, next)
                : undefined,
          });
          return {
            ...base(ctx, rowId, `${label} ${index + 1}`),
            type: 'choice',
            options,
            ...(typeof row === 'string' && { value: row }),
            state: stateOf(row),
          };
        }),
        canConfirmNone: false,
        // The engine reads no entries as no answer.
        state: rows.length ? 'answered' : 'unanswered',
      };
    }
    case 'group': {
      const record = isRecord(value) ? value : {};
      // A group whose last answer is cleared is removed.
      const children = recordQuestions(
        ctx,
        field.fields,
        record,
        id,
        nestedWrite(field.fields, record, (next) =>
          write(Object.keys(next).length ? next : undefined),
        ),
      );
      return {
        ...question,
        type: 'group',
        ...(field.fields.some((child) => child.required) && {
          hint: text('de.form.optionalGroup'),
        }),
        children,
        state: shownState(children),
      };
    }
    case 'list': {
      // Some lists cannot be confirmed empty: no documents would make every
      // permit-based route unmet. A list confirmed empty earlier can still
      // be reset.
      handle(ctx, id, {
        add: () =>
          write([...rows, field.name === 'permits' ? { kind: 'skilled' } : {}]),
        none: (none) =>
          rows.length || (none && field.noEmptyAnswer)
            ? undefined
            : write(none ? [] : undefined),
      });
      return {
        ...question,
        type: 'list',
        rows: rows.map((row, index): Question => {
          const rowId = `${id}-${index}`;
          const record = isRecord(row) ? row : {};
          handle(ctx, rowId, { remove: () => remove(index) });
          const children = recordQuestions(
            ctx,
            field.fields,
            record,
            rowId,
            nestedWrite(field.fields, record, (next) => replace(index, next)),
          );
          return {
            ...base(ctx, rowId, `${label} ${index + 1}`),
            type: 'group',
            children,
            state: shownState(children),
          };
        }),
        canConfirmNone: !field.noEmptyAnswer,
        state: listState(value),
      };
    }
  }
}

// Routes in the order the page groups them, or undefined unless every one
// is a known route given once.
function routeList(value: Value) {
  return Array.isArray(value) &&
    new Set(value).size === value.length &&
    value.every((route) => DE_FULL_ROUTES.includes(route as DeFullRoute))
    ? (value as DeFullRoute[])
    : undefined;
}

// Unless the draft is scoped, the routes to assess.
function routeQuestion(ctx: Context): Question {
  const { draft, locale } = ctx;
  const text = (key: string) => say(key, locale);
  handle(ctx, 'de-routes', {
    set: (next) => {
      // Null clears the routes; an unknown route leaves them unchanged.
      const routes = next === null ? [] : routeList(next);
      return routes && edited(draft, { routes: [...routes] });
    },
  });
  return {
    ...base(ctx, 'de-routes', text('de.form.scope')),
    type: 'multiChoice',
    options: (['settlement', 'citizenship', 'mobility'] as const).flatMap(
      (group) =>
        GERMANY_ROUTE_GROUPS[group].map((route) =>
          option(
            route,
            text(`de.route.${route}`),
            text(`de.form.group.${group}`),
          ),
        ),
    ),
    value: draft.routes,
    state: draft.routes.length ? 'answered' : 'unanswered',
  };
}

interface Section {
  view: SectionView;
  fields: GermanyField[];
  /** Question ids start with it. */
  prefix: string;
  /** What the questions read, as the page showed it. */
  values: Answers;
  home?: Home;
}

// The sections a step shows: one each for the step's own record, the common
// settlement conditions and citizenship topics, and every route with its
// own questions.
function stepSections(
  draft: GermanyDraft,
  step: number,
  locale: Locale,
): Section[] {
  if (!germanySteps(draft).some((item) => item.step === step)) return [];
  const text = (key: string) => say(key, locale);
  const citizenship = (draft.citizenship ?? {}) as Answers;
  const titled = (id: string, title: string, collapsible: boolean) => ({
    id,
    title: text(title),
    collapsible,
  });
  switch (step) {
    case 0:
      return [
        {
          view: { id: 'scenario', collapsible: false },
          fields: basicFields(needsGermanyFirstEntry(draft)),
          prefix: 'de',
          values: draft as unknown as Answers,
        },
      ];
    case 1:
      return [
        {
          view: {
            id: 'history',
            hint: text('de.form.historyHint'),
            collapsible: false,
          },
          fields: historyFields,
          prefix: 'de',
          values: {
            permits: draft.permits,
            trips: draft.trips,
            titles: draft.mobility?.titles,
          },
        },
      ];
    case 2:
      return Object.entries(commonSections).map(([id, fields]) => ({
        view: titled(id, `de.form.${id}`, true),
        fields,
        prefix: 'de-common',
        values: {
          ...draft.common,
          contributionMonths: draft.contributionMonths,
        },
        home: 'common',
      }));
    case 3:
      // R05 and R05-fast share their questions.
      return selectedSettlementDetailRoutes(draft).map((key) => ({
        view: titled(key, `de.route.${key}`, false),
        fields: settlementRouteFields[key] as unknown as GermanyField[],
        prefix: `de-route-${key}`,
        values:
          key === 'R02'
            ? { ...draft.settlement, trainedInGermany: draft.trainedInGermany }
            : key === 'R03'
              ? {
                  blueCardEmploymentMonths: draft.blueCardEmploymentMonths,
                  germanB1: draft.germanB1,
                  blueCard: draft.mobility?.blueCard,
                }
              : key === 'R05'
                ? { ...draft.settlement, germanC1: draft.germanC1 }
                : key === 'R18'
                  ? { freedom: draft.mobility?.freedom }
                  : ((draft.settlement ?? {}) as Answers),
        home: 'settlement',
      }));
    case 4:
      return [
        ...Object.entries(citizenshipSectionsFor(draft.routes, draft)).map(
          ([id, fields]): Section => ({
            view: titled(id, `de.form.${id}`, true),
            fields,
            prefix: 'de-nat',
            values: citizenship,
            home: 'citizenship',
          }),
        ),
        ...(['R08', 'R16', 'R17'] as const)
          .filter((key) => draft.routes.includes(key))
          .map((key): Section => ({
            view: titled(key, `de.route.${key}`, false),
            fields: citizenshipRouteFields[key] as unknown as GermanyField[],
            prefix: `de-nat-${key}`,
            values:
              key === 'R08'
                ? {
                    marriedOn: draft.marriedOn,
                    spouseGermanSince: draft.spouseGermanSince,
                    spouse: draft.citizenship?.spouse,
                  }
                : citizenship,
            home: 'citizenship',
          })),
      ];
    default:
      return [
        {
          view: {
            id: 'fees',
            hint: text('de.form.feesHint'),
            collapsible: false,
          },
          fields: feeFields,
          prefix: 'de-fees',
          values: (draft.fees ?? {}) as Answers,
          home: 'fees',
        },
      ];
  }
}

function sectionQuestions(ctx: Context, section: Section): Question[] {
  const questions = recordQuestions(
    ctx,
    section.fields,
    section.values,
    section.prefix,
    (name, value) => written(ctx.draft, section.home, name, value),
  );
  return section.view.id === 'scenario' && !ctx.draft.scope
    ? [...questions, routeQuestion(ctx)]
    : questions;
}

/**
 * The ids of every question at the top of each section of a step, shown or
 * not. The web keeps a folded section open while the last check reported an
 * error under one of them, also after an edit has hidden that question. Not
 * part of the machine contract; the app can ignore it.
 */
export function germanySectionQuestionIds(
  draft: GermanyDraft,
  step: number,
): Record<string, string[]> {
  return Object.fromEntries(
    stepSections(draft, step, 'en').map(({ view, fields, prefix }) => [
      view.id,
      fields.map(({ name }) => `${prefix}-${name}`),
    ]),
  );
}

function getQuestions(
  draft: GermanyDraft,
  step: number,
  locale: Locale,
): QuestionSection[] {
  const ctx: Context = {
    draft,
    locale,
    errors: germanyStepErrors(draft, step),
  };
  return stepSections(draft, step, locale).map((section) => ({
    ...section.view,
    questions: sectionQuestions(ctx, section),
  }));
}

function applyEdit(draft: GermanyDraft, action: EditAction): GermanyDraft {
  const handlers = new Map<string, Handlers>();
  const ctx: Context = { draft, locale: 'en', errors: {}, handlers };
  for (const { step } of germanySteps(draft))
    for (const section of stepSections(draft, step, 'en'))
      sectionQuestions(ctx, section);
  const handler = handlers.get(action.id);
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

// ---------- Normalised answers ----------

// Without undefined answers, and without the empty rows of a number list: a
// list of only empty rows is unanswered, and so is an empty group, as when
// the group's last answer is cleared or a stored draft is read back without
// its empty rows and pending answers. The sections and list rows stay.
function normalised(value: unknown, depth = 0, listRow = false): unknown {
  if (Array.isArray(value)) {
    const rows = value
      .filter((row) => row !== null && !Number.isNaN(row))
      .map((row) => normalised(row, depth + 1, true));
    return rows.length || !value.length ? rows : undefined;
  }
  if (!isRecord(value)) return value;
  const record: Answers = {};
  for (const [key, item] of Object.entries(value)) {
    const next = normalised(item, depth + 1);
    if (next !== undefined) record[key] = next;
  }
  return depth < 2 || listRow || Object.keys(record).length
    ? record
    : undefined;
}

function activeAnswers(draft: GermanyDraft) {
  /* eslint-disable @typescript-eslint/no-unused-vars */
  const { version, answerFormat, step, completed, scope, ...answers } =
    activeGermanyAnswers(draft);
  /* eslint-enable @typescript-eslint/no-unused-vars */
  return sortedKeys(normalised(answers) as object);
}

// ---------- Stored drafts ----------

// Where every answer is kept, whichever routes are chosen.
const answerSections: {
  fields: GermanyField[];
  prefix: string;
  home?: Home;
}[] = [
  { fields: basicFields(true), prefix: 'de' },
  { fields: historyFields, prefix: 'de' },
  ...Object.values(commonSections).map((fields) => ({
    fields,
    prefix: 'de-common',
    home: 'common' as const,
  })),
  ...Object.entries(settlementRouteFields).map(([key, fields]) => ({
    fields: fields as unknown as GermanyField[],
    prefix: `de-route-${key}`,
    home: 'settlement' as const,
  })),
  ...Object.values(citizenshipSections).map((fields) => ({
    fields,
    prefix: 'de-nat',
    home: 'citizenship' as const,
  })),
  ...Object.entries(citizenshipRouteFields).map(([key, fields]) => ({
    fields: fields as unknown as GermanyField[],
    prefix: `de-nat-${key}`,
    home: 'citizenship' as const,
  })),
  { fields: feeFields, prefix: 'de-fees', home: 'fees' },
];

interface Reader {
  dropped: Set<string>;
  reject(id: string): undefined;
}

// An answer that no longer fits its question is dropped and listed; a list
// or group whose every entry was dropped is unanswered.
function cleanField(
  field: GermanyField,
  value: unknown,
  id: string,
  read: Reader,
): unknown {
  if (value === undefined) return undefined;
  switch (field.type) {
    case 'boolean':
      // A pending answer is stored as null.
      return typeof value === 'boolean'
        ? value
        : value === null
          ? undefined
          : read.reject(id);
    case 'choice':
      return isOption(field.options, value) ? value : read.reject(id);
    case 'nullable-date':
    case 'date':
      // The questionnaire removes a cleared date, so a blank one is damage.
      return (value === null && field.type === 'nullable-date') ||
        (typeof value === 'string' && validDate(value))
        ? value
        : read.reject(id);
    case 'month':
    case 'text':
      return typeof value === 'string' ? value : read.reject(id);
    case 'number':
    case 'integer':
      return typeof value === 'number' && Number.isFinite(value)
        ? value
        : read.reject(id);
    case 'number-list':
    case 'integer-list':
    case 'choice-list': {
      if (!Array.isArray(value)) return read.reject(id);
      const rows = value.filter(
        (row, index) =>
          // A draft holds a blank number row as null (stored drafts leave it
          // out); a null choice is not an answer.
          (row !== null || field.type === 'choice-list') &&
          ((field.type === 'choice-list'
            ? isOption(field.options, row)
            : typeof row === 'number' && Number.isFinite(row)) ||
            read.reject(`${id}-${index}`)),
      );
      return rows.length || !value.length ? rows : undefined;
    }
    case 'group': {
      if (!isRecord(value)) return read.reject(id);
      const dropped = read.dropped.size;
      const record = cleanRecord(field.fields, value, id, read);
      return read.dropped.size === dropped || Object.keys(record).length
        ? record
        : undefined;
    }
    case 'list': {
      if (!Array.isArray(value)) return read.reject(id);
      const rows: Answers[] = [];
      value.forEach((row, index) => {
        if (isRecord(row))
          rows.push(cleanRecord(field.fields, row, `${id}-${index}`, read));
        else read.reject(`${id}-${index}`);
      });
      return rows.length || !value.length ? rows : undefined;
    }
  }
}

function cleanRecord(
  fields: GermanyField[],
  value: Answers,
  id: string,
  read: Reader,
) {
  const record: Answers = {};
  for (const field of fields) {
    const cleaned = cleanField(
      field,
      value[field.name],
      `${id}-${field.name}`,
      read,
    );
    if (cleaned !== undefined) record[field.name] = cleaned;
  }
  return record;
}

function cleanAnswers(stored: Answers, read: Reader) {
  const answers: Answers = {
    common: {},
    settlement: {},
    mobility: {},
    citizenship: {},
    fees: {},
  };
  for (const { fields, prefix, home } of answerSections)
    for (const field of fields) {
      if (field.name === 'simulationDate') continue;
      const at = homeOf(field.name, home);
      const source = (at ? stored[at] : stored) as Answers | undefined;
      const cleaned = cleanField(
        field,
        source?.[field.name],
        `${prefix}-${field.name}`,
        read,
      );
      if (cleaned === undefined) continue;
      if (at) (answers[at] as Answers)[field.name] = cleaned;
      else answers[field.name] = cleaned;
    }
  return answers as Partial<GermanyDraft>;
}

// Answers to earlier wordings: a "yes" carries over to the current question;
// a "no" is read as unanswered.
function earlierAnswers(stored: Answers) {
  const lost = (answer: unknown) =>
    answer !== true && answer !== null && answer !== undefined;
  const dropped: string[] = [];
  let changed = false;
  const common = stored.common;
  if (isRecord(common) && 'livelihoodConfirmed' in common) {
    changed = true;
    if (
      lost(common.livelihoodConfirmed) &&
      common.livelihoodAuthority === undefined
    )
      dropped.push('de-common-livelihoodAuthority');
  }
  const titles = isRecord(stored.mobility) ? stored.mobility.titles : undefined;
  rowsOf(titles).forEach((title, index) => {
    if (!isRecord(title) || !('noListedExpulsionInterest' in title)) return;
    changed = true;
    if (
      lost(title.noListedExpulsionInterest) &&
      (title.noDisqualifyingExpulsionInterest ?? null) === null
    )
      dropped.push(`de-titles-${index}-noDisqualifyingExpulsionInterest`);
  });
  return { changed, dropped };
}

const sameRoutes = (a: unknown, b: readonly string[]) =>
  Array.isArray(a) &&
  a.length === b.length &&
  a.every((route, index) => route === b[index]);

/**
 * Read a draft the iOS app stored. Unlike share links, it keeps its scope.
 * Answers that no longer fit are dropped and listed, and a finished draft
 * that fails a step is reopened there.
 */
function restoreGermanyDraft(
  value: unknown,
  date: string,
): Restored<GermanyDraft> {
  const unreadable = { status: 'unreadable' as const, dropped: [] };
  if (!isRecord(value) || value.country !== 'de' || !isRecord(value.draft))
    return unreadable;
  const stored = value.draft;
  // The earliest drafts, before versions, only had the residence timeline.
  if (!('version' in stored)) {
    const migrated = decodeGermanyDraft(stored);
    if (!migrated) return unreadable;
    const reopened = migrated.completed !== (stored.completed !== false);
    return {
      status: reopened ? 'partial' : 'migrated',
      draft: migrated,
      dropped: [],
    };
  }
  const scope =
    stored.scope === undefined ? undefined : germanyScopeRoutes(stored.scope);
  if (
    stored.version !== 1 ||
    (stored.answerFormat !== undefined && stored.answerFormat !== 'explicit') ||
    (['common', 'settlement', 'mobility', 'citizenship', 'fees'] as const).some(
      (key) => stored[key] !== undefined && !isRecord(stored[key]),
    ) ||
    (stored.scope !== undefined && !scope)
  )
    return unreadable;
  const scoped = (draft: GermanyDraft): GermanyDraft =>
    scope
      ? { ...draft, routes: scope, scope: stored.scope as GermanyPathwayId[] }
      : draft;
  const earlier = earlierAnswers(stored);
  const read: Reader = {
    dropped: new Set(),
    reject(id) {
      this.dropped.add(id);
      return undefined;
    },
  };
  const simulationDate =
    typeof stored.simulationDate === 'string' &&
    (!stored.simulationDate || validDate(stored.simulationDate))
      ? stored.simulationDate
      : (read.reject('de-simulationDate') ?? date);
  let routes = scope ?? routeList(stored.routes as Value);
  if (!routes || (scope && !sameRoutes(stored.routes, scope))) {
    read.reject('de-routes');
    routes ??= DE_FULL_ROUTES.filter(
      (route) => Array.isArray(stored.routes) && stored.routes.includes(route),
    );
  }
  for (const id of earlier.dropped) read.reject(id);
  // The types of every answer come first, hidden ones included: the strict
  // read and the steps' checks rely on them.
  const answers = cleanAnswers(
    readEarlierAnswers(stored as never) as never,
    read,
  );
  // At most answers to earlier wordings were dropped.
  const intact =
    read.dropped.size === earlier.dropped.length
      ? decodeGermanyDraft(stored)
      : undefined;
  if (intact)
    return {
      status: earlier.dropped.length
        ? 'partial'
        : earlier.changed
          ? 'migrated'
          : 'intact',
      draft: scoped(intact),
      dropped: earlier.dropped,
    };
  const draft = scoped({
    version: 1,
    ...(stored.answerFormat === 'explicit' && {
      answerFormat: 'explicit' as const,
    }),
    step: Number.isInteger(stored.step) ? (stored.step as number) : 0,
    completed: stored.completed === true,
    simulationDate,
    routes,
    ...answers,
  });
  // A step the draft does not show reopens at the first; a finished draft
  // that fails a step reopens there.
  const steps = germanySteps(draft).map(({ step }) => step);
  if (!steps.includes(draft.step)) draft.step = steps[0];
  const failing = steps.find(
    (step) => Object.keys(germanyStepErrors(draft, step)).length,
  );
  if (draft.completed && failing !== undefined) {
    draft.completed = false;
    draft.step = failing;
  }
  return { status: 'partial', draft, dropped: [...read.dropped] };
}

// ---------- Machine ----------

const sequence = (draft: GermanyDraft) =>
  germanySteps(draft).map(({ step }) => step);

const localized = (errors: Record<string, string>, locale: Locale) =>
  Object.fromEntries(
    Object.entries(errors).map(([id, key]) => [id, say(key, locale)]),
  );

export const germanyMachine: QuestionnaireMachine<
  GermanyDraft,
  GermanyPathwayId
> = {
  country: 'de',
  version: 1,
  scopes: (locale) =>
    DE_FULL_ROUTES.map((route) => ({
      id: `DE-${route}` as const,
      label: say(`de.route.${route}`, locale),
    })),
  createDraft: ({ today, scope }) => createGermanyDraft(today, scope),
  steps: (draft, locale) =>
    germanySteps(draft).map(({ step, title }) => ({
      step,
      title: say(title, locale),
      hint: say('de.form.optional', locale),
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
      germanyStepErrors(draft, step),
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
    localized(germanyStepErrors(draft, step), locale),
  activeAnswers,
  run,
  encodeStoredDraft: (draft) => ({
    country: 'de',
    draft: storeGermanyAnswers(draft) as GermanyDraft,
  }),
  decodeStoredDraft: restoreGermanyDraft,
};
