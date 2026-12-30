// Portugal's questionnaire machine (contract in ./machine.ts). The field
// tables are in portugal-fields.ts and the draft rules in portugal-draft.ts;
// this module lays them out as steps and questions, writes edits back and
// presents the result. It imports only Portugal's engine, parameters and
// questionnaire dictionary.
import type {
  CountryCheck,
  CountryPathway,
  CountryResult,
  Locale,
} from '@uk-immigration/engine';
import {
  evaluatePortugalFull,
  ptConditionsOn,
  ptInvestmentProcedure,
  ptLongTermProcedure,
  ptPermanentProcedure,
  ptPresumedCrimeBar,
  ptRefugeeSponsorOnDate,
  type PtFamilyRenewalEvidence,
  type PtFullPathway,
  type PtFullRequest,
  type PtNationalityRoute,
} from '@uk-immigration/engine/portugal';
import {
  portugal2026_11,
  portugalFamilyRefugeeSource,
  portugalFull2026_11,
} from '@uk-immigration/policy-data/portugal';
import { ptFormEn, ptFormZh } from '../i18n/countries/portugal-form';
import { machineEn, machineZh } from '../i18n/machine';
import { enteredDate, MAX_DATE } from './dates';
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
import {
  activePortugalAnswers,
  clearHiddenPortugalAnswers,
  createPortugalDraft,
  currentAnswers,
  isRecord,
  portugalStepErrors,
  portugalStepList,
  readPath,
  restorePortugalDraft,
  sectionPrefix,
  visibleSections,
  writePath,
  type PortugalDraft,
} from './portugal-draft';
import {
  PT_TARGETS,
  ariProcedure,
  fieldShown,
  permitBeforeGrant,
  ptPathwayByTarget,
  speaksOfProtection,
  type PortugalField,
  type PortugalPathwayId,
  type PtPath,
} from './portugal-fields';
import { portugalRuleSets } from './portugal-rule-sets';
import { sourceView, uniqueSources } from './source-link';

const dictionaries = {
  'zh-CN': { ...ptFormZh, ...machineZh },
  en: { ...ptFormEn, ...machineEn },
};
type Key = keyof (typeof dictionaries)['zh-CN'];
const say = (key: string, locale: Locale) => dictionaries[locale][key as Key];

type Answers = Record<string, unknown>;

// ---------- Results ----------

// The engine's fallback sentences quote the condition title, which the result
// already shows above them, and list pending details that also have a badge. A
// note may follow a fallback sentence.
function explanation(check: CountryCheck, locale: Locale) {
  const pending = check.pendingDetails?.length
    ? ` (${check.pendingDetails.join(', ')})`
    : '';
  const text =
    pending && check.explanation.endsWith(pending)
      ? check.explanation.slice(0, -pending.length)
      : check.explanation;
  const title = check.title;
  const generic =
    locale === 'en'
      ? [
          `Pending: evidence or an authority finding for “${title}” is missing.`,
          `The evidence satisfies “${title}”.`,
          `The evidence does not satisfy “${title}”.`,
        ]
      : [
          `待确认：缺少「${title}」所需资料或主管机关结论。`,
          `已满足「${title}」。`,
          `未满足「${title}」。`,
        ];
  const fallback = generic.find((sentence) => text.startsWith(sentence));
  return fallback
    ? say(`pt.result.${check.status}`, locale) + text.slice(fallback.length)
    : text;
}

// Fees are a budget, the obligations listed in an investment decision follow
// approval, the current-law time for a pending old application is an
// alternative, and receipts and absence risks are procedural notes. The engine
// does not count any of these toward the status, so none of them is a gap.
const budget = new Set([
  'PT-A11-EXAM-FEE',
  'PT-A11-FEE',
  'PT-B07-FEE',
  'PT-C09-FEE',
  'PT-D-FEE',
  'PT-E07',
  'PT-F09',
  'PT-G06-FEE',
]);
const notes = new Set([
  'PT-B01-CANCELLATION-RISK',
  'PT-B07-ABSENCE',
  'PT-C10-PILOT-ABSENCE',
  'PT-E01-PAYMENT-PROOF',
  'PT-E01-RECEIPT',
  'PT-E01-RELEASE',
]);
// Residence periods, absences and filing windows.
const time = new Set([
  'PT-A02',
  'PT-B01',
  'PT-C01',
  'PT-C01-SINGLE-ABSENCE',
  'PT-C01-TOTAL-ABSENCE',
  'PT-C03',
  'PT-D07-STAY',
  'PT-D07-WINDOW',
  'PT-E01',
  'PT-F02',
  'PT-F02-EARLY-CONTINUITY',
  'PT-F02-RETENTION',
]);

function checkKind(id: string, pathway: CountryPathway): CountryCheck['kind'] {
  if (budget.has(id)) return 'budget';
  if (id === 'PT-D10-TERMS') return 'afterApproval';
  if (id === 'PT-A02-CURRENT-ALTERNATIVE') return 'alternative';
  // Keeping or replacing a permanent title only notes the temporary period.
  if (
    notes.has(id) ||
    (id === 'PT-B01' && pathway.checks.some((c) => c.id === 'PT-B07'))
  )
    return 'information';
  return time.has(id) ? 'time' : 'requirement';
}

/** The result page's wording and check groups, shared with the town game. */
export function portugalPathwayView(
  pathway: PtFullPathway,
  locale: Locale,
): PtFullPathway {
  return {
    ...pathway,
    checks: pathway.checks.map((check) => ({
      ...check,
      explanation: explanation(check, locale),
      kind: checkKind(check.id, pathway),
    })),
  };
}

function portugalRequest(draft: PortugalDraft, locale: Locale): PtFullRequest {
  const answers = activePortugalAnswers(draft);
  return {
    ...answers,
    // The first step requires a nationality before any result is shown.
    route: answers.route as PtNationalityRoute,
    permits: answers.permits ?? [],
    trips: answers.trips ?? [],
    locale,
  };
}

/** What the result page shows: the pathways the draft is for. */
export function portugalResult(draft: PortugalDraft, locale: Locale) {
  const result = evaluatePortugalFull(portugalRequest(draft, locale));
  const selected: string[] = draft.targets.map(
    (target) => ptPathwayByTarget[target],
  );
  for (const column of result.columns)
    column.pathways = column.pathways
      .filter((pathway) => selected.includes(pathway.id))
      .map((pathway) => portugalPathwayView(pathway, locale));
  return result;
}

/** Whether a result rests on when AIMA checks a refugee sponsor (PD-560). */
export const assessesRefugeeSponsor = (result: CountryResult) =>
  result.columns.some(({ pathways }) =>
    pathways.some(({ checks }) =>
      checks.some(({ sources }) =>
        sources.some(
          ({ srcId, locator }) =>
            srcId === portugalFamilyRefugeeSource.srcId &&
            locator === portugalFamilyRefugeeSource.locator,
        ),
      ),
    ),
  );

// Structural barriers to a date worked out from time alone (contract §6),
// checked on the date itself. Language, culture and civics, means, housing,
// health cover, tax and social security, documents and fees are preparation
// and never block. Nor does an open check, or the note that absences may lead
// to a cancellation.
const barriers = {
  'PT-PERMANENT': [
    // The permit has been cancelled (Lei 23/2007 arts. 80(1)(a), 85, SRC-123).
    'PT-B01-TITLE',
    // More than a year of sentences in the last five (art. 80(1)(b)).
    'PT-B02',
    // SIS, convictions or a UCFE listing found to be a ground for refusal
    // (art. 81(3), SRC-491).
    'PT-B02-GENERAL',
  ],
  'PT-EU-LONG-TERM': [
    // Lei 23/2007 arts. 85, 126(1)(a).
    'PT-C01-TITLE',
    // A category that cannot apply, such as study or seasonal work (art.
    // 125(2)).
    'PT-C01-CATEGORY',
    // International protection withdrawn or not renewed (art. 127(3)).
    'PT-C02',
    // Public order or public security (art. 127(1)).
    'PT-C08',
  ],
  'PT-NATURALISATION': [
    // Legal residence ends with the permit (Lei 37/81 arts. 6(1)(b), (3),
    // 15(1), SRC-120; Lei 23/2007 art. 85).
    'PT-A02-TITLE',
    // Applying as stateless without the recognition (Lei 37/81 art. 6(3)).
    'PT-A-STATELESS',
    // Refusing the solemn declaration (art. 6(1)(e)).
    'PT-A06',
    // The offences the law lists, a security threat, and UN or EU restrictive
    // measures (art. 6(1)(f)–(h), (14)–(16)).
    'PT-A07',
    'PT-A08',
    'PT-A09',
  ],
  // The same three (arts. 3(4), 6(1)(f)–(h)).
  'PT-PARTNER-NATIONALITY': [
    'PT-G03-CRIME',
    'PT-G03-SECURITY',
    'PT-G03-SANCTIONS',
  ],
};
const crimeChecks = ['PT-A07', 'PT-G03-CRIME'];

function barriersOn(
  id: keyof typeof barriers,
  request: PtFullRequest,
  date: string,
) {
  // A conviction the law presumes to be a bar can still be rebutted, so its
  // check stays open.
  const presumed = ptPresumedCrimeBar(request.nationality?.crime);
  return ptConditionsOn(request, id, date)
    .filter(
      (check) =>
        barriers[id].includes(check.id) &&
        (check.status === 'NOT_MET' ||
          (presumed &&
            check.status === 'UNKNOWN' &&
            crimeChecks.includes(check.id))),
    )
    .map((check) => check.id);
}

// Whether a pathway is an application still to be made. One already filed has
// no date, nor does keeping or replacing a status already held; a renewal has
// its window instead.
const toFile: Partial<
  Record<PortugalPathwayId, (request: PtFullRequest) => boolean>
> = {
  'PT-NATURALISATION': (request) => !request.pendingApplication,
  'PT-PARTNER-NATIONALITY': (request) => !request.partner?.pendingApplication,
  'PT-PERMANENT': (request) =>
    ptPermanentProcedure(request).operation === 'grant',
  'PT-EU-LONG-TERM': (request) =>
    ['grant', 'recover'].includes(ptLongTermProcedure(request).operation),
  'PT-GOLDEN-VISA': (request) =>
    ['grant', 'convert'].includes(ptInvestmentProcedure(request).operation),
};

function datesOf(
  pathway: PtFullPathway,
  request: PtFullRequest,
  unfinished: boolean,
  locale: Locale,
): DateView[] {
  const id = pathway.id as PortugalPathwayId;
  const { earliestDate, timeEarliestDate, renewalWindow } = pathway;
  const shown = (type: DateType, date: string, label: string): DateView => ({
    type,
    date,
    label: say(label, locale),
    writeBack: false,
    blockedBy: [],
  });
  // Free movement: the day the permanent right is acquired by law.
  if (id === 'PT-FREE-MOVEMENT-PERMANENT')
    return earliestDate
      ? [shown('acquisition', earliestDate, 'pt.result.permanentRightDate')]
      : [];
  // Both ends of the renewal window, the earlier first.
  if (renewalWindow)
    return [
      shown('renewalWindow', renewalWindow.from, 'pt.result.renewalOpens'),
      shown('renewalWindow', renewalWindow.to, 'pt.result.renewalDeadline'),
    ];
  if (!toFile[id]?.(request)) return [];
  // Every assessed condition is met on this date.
  if (earliestDate)
    return [
      {
        ...shown('filing', earliestDate, 'result.earliest'),
        writeBack: !unfinished,
      },
    ];
  // The time requirements alone, the others open or not met.
  if (!timeEarliestDate || !(id in barriers)) return [];
  const blockedBy = barriersOn(
    id as keyof typeof barriers,
    request,
    timeEarliestDate,
  );
  return [
    {
      ...shown('timeOnly', timeEarliestDate, 'country.timeDate'),
      writeBack: !unfinished && !blockedBy.length,
      blockedBy,
    },
  ];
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
  pathway: PtFullPathway,
  request: PtFullRequest,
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

// The app may assess a draft before it is finished, as Germany's and the
// United States' do. An answer a visible step rejects is left out with the
// whole answer it belongs to, so a list or group is read as unanswered, and an
// unreadable assessment date is today. Leaving answers out can hide a
// structural barrier, so an unfinished draft writes no date back.
function assessed(draft: PortugalDraft, today: string) {
  let kept = draft;
  let unfinished = false;
  for (const { step } of portugalStepList(draft)) {
    const errors = Object.keys(portugalStepErrors(draft, step));
    if (!errors.length) continue;
    unfinished = true;
    for (const section of visibleSections(draft, step))
      for (const { name } of section.fields) {
        const id = `${sectionPrefix(section)}-${name}`;
        if (
          name !== 'simulationDate' &&
          errors.some((key) => key === id || key.startsWith(`${id}-`))
        )
          kept = writePath(
            kept,
            section.path,
            withAnswer(readPath(kept, section.path) ?? {}, name, undefined),
          );
      }
  }
  if (!enteredDate(kept.simulationDate))
    kept = { ...kept, simulationDate: today };
  return { assessedDraft: kept, unfinished };
}

function run(
  draft: PortugalDraft,
  locale: Locale,
  today: string,
): MachineResult {
  const { assessedDraft, unfinished } = assessed(draft, today);
  // The years needed depend on the nationality: without it nothing is
  // assessed.
  const result = assessedDraft.route && portugalResult(assessedDraft, locale);
  const request = portugalRequest(assessedDraft, locale);
  const [ruleSet] = portugalRuleSets;
  return {
    policyAsOf: portugalFull2026_11.asOf,
    columns: [
      {
        id: ruleSet.id,
        title: result
          ? result.columns[0].title
          : say('pt.policy.title', locale),
        ruleSet: ruleSetView(ruleSet),
        pathways: result
          ? result.columns[0].pathways.map((pathway) =>
              pathwayView(pathway, request, unfinished, locale),
            )
          : [],
      },
    ],
    resultNotes:
      result && assessesRefugeeSponsor(result)
        ? [say('pt.result.refugeeSponsorTiming', locale)]
        : [],
    ...(result && result.renewedCards && { renewedCards: result.renewedCards }),
  };
}

// ---------- Questions ----------

const params = portugal2026_11.values;
const full = portugalFull2026_11.values;
const { firstAdult, otherAdult, dependant } = full.householdWeights.value;
const ariReform = full.ariApprovedReform.value;
const percent = (share: number) => `${share * 100}%`;
// The figures the hints name, from the parameters.
const figures: Record<string, string> = {
  lawInForce: params.lawInForce.value,
  residenceRightMonths: String(params.residenceRightMonths.value),
  residenceRightExtendedUntil: params.residenceRightExtendedUntil.value,
  statelessProcedureFrom: full.statelessProcedureFrom.value,
  familyRenewalFrom: full.familyRenewalIntegrationFrom.value,
  expiredFrom: full.expiredPermitRenewal.value.expiredFrom,
  expiredUntil: full.expiredPermitRenewal.value.expiredUntil,
  nationalityRegulationFrom: full.nationalityRegulationFrom.value,
  nationalityMeansMonths: String(full.nationalityMeansMonths.value),
  suspensionYears: String(full.oldSuspensionPrisonYears.value),
  firstAdult: percent(firstAdult),
  otherAdult: percent(otherAdult),
  dependant: percent(dependant),
  ariFiledAfter: ariReform.filedAfter,
  ariSignedOn: ariReform.signingAnnouncedOn,
  ariCheckedOn: ariReform.gazetteCheckedOn,
  ariResearch: ariReform.researchEur.toLocaleString('en'),
  ariFundShare: percent(ariReform.fundPortugalShare),
  ariSocial: ariReform.socialFacilitiesEur.toLocaleString('en'),
};

type Value = Extract<EditAction, { type: 'set' }>['value'];

// What each question does with an edit. A handler returns undefined for a
// value it cannot take, which leaves the draft unchanged.
interface Handlers {
  set?(value: Value): PortugalDraft | undefined;
  add?(): PortugalDraft;
  remove?(): PortugalDraft;
  none?(none: boolean): PortugalDraft | undefined;
}

interface Context {
  draft: PortugalDraft;
  locale: Locale;
  errors: Record<string, string>;
  handlers?: Map<string, Handlers>;
}

// The field's next value in its record; undefined removes it.
type Write = (value: unknown) => PortugalDraft;

const blank = (value: Value) => value === null || value === '';
const option = (value: string, label: string): Option => ({ value, label });

// A cleared answer is removed so the engine reads it as unanswered. An end
// typed for a permit is the date on its card, whatever a comparison link kept.
function withAnswer(record: Answers, name: string, value: unknown) {
  const next = { ...record, [name]: value };
  if (value === undefined) delete next[name];
  if (name === 'to') delete next.recordedTo;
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

const stateOf = (value: unknown): AnswerState =>
  value === undefined || value === '' ? 'unanswered' : 'answered';
// A container is answered when a question it shows is.
const shownState = (children: Question[]): AnswerState =>
  children.some((child) => child.state !== 'unanswered')
    ? 'answered'
    : 'unanswered';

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

function recordQuestions(
  ctx: Context,
  fields: PortugalField[],
  record: Answers,
  id: string,
  write: (name: string, value: unknown) => PortugalDraft,
  evidenceDate?: string,
): Question[] {
  return fields
    .filter((field) => fieldShown(field, record))
    .map((field) =>
      fieldQuestion(
        ctx,
        field,
        record[field.name],
        `${id}-${field.name}`,
        (value) => write(field.name, value),
        evidenceDate,
      ),
    );
}

function fieldQuestion(
  ctx: Context,
  field: PortugalField,
  value: unknown,
  id: string,
  write: Write,
  evidenceDate = '',
): Question {
  const text = (key: string) => say(key, ctx.locale);
  const label = text(`pt.field.${field.label}`);
  const hint =
    field.type === 'multi'
      ? text('pt.form.multiHint')
      : field.hint &&
        text(`pt.hint.${field.hint}`).replace(
          /\{(\w+)\}/g,
          (_, name: string) =>
            name === 'assessmentDate' ? evidenceDate : figures[name],
        );
  // What to check, never an error: a permit can have another ground.
  const early =
    field.name === 'protectionGrantedOn' && permitBeforeGrant(ctx.draft);
  const check = early
    ? text(
        early.kind === 'international-protection'
          ? 'pt.form.grantAfterPermit'
          : 'pt.form.permitBeforeGrant',
      ).replace('{permitFrom}', early.from)
    : field.label === 'permitKind' && value === 'temporary'
      ? (speaksOfProtection(ctx.draft)
          ? text('pt.form.permitForProtection')
          : '') + text('pt.form.permitForTemporaryProtection')
      : '';
  const question = {
    ...base(ctx, id, label, field.required),
    ...((check || hint) && { hint: check + (hint ?? '') }),
  };
  const blankLabel = text(
    field.required ? 'pt.form.choose' : 'pt.form.unknown',
  );
  switch (field.type) {
    case 'boolean':
    case 'dated-boolean': {
      // Whether the sponsor is a refugee holds for the date it was asked for.
      const dated = field.type === 'dated-boolean';
      const answer = dated
        ? ptRefugeeSponsorOnDate(
            value as PtFamilyRenewalEvidence['familyRefugeeSponsor'],
            evidenceDate,
          )
        : value;
      handle(ctx, id, {
        set: (next) =>
          blank(next)
            ? write(undefined)
            : next === 'yes' || next === 'no'
              ? write(
                  dated
                    ? { recognised: next === 'yes', assessedOn: evidenceDate }
                    : next === 'yes',
                )
              : undefined,
      });
      const shown =
        answer === true ? 'yes' : answer === false ? 'no' : undefined;
      return {
        ...question,
        type: 'boolean',
        options: [
          option('yes', text('form.yes')),
          option('no', text('form.no')),
        ],
        blankLabel,
        ...(shown && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'choice':
    case 'multi': {
      const options = field.options.map((item) =>
        option(item, text(`pt.option.${field.set}.${item}`)),
      );
      if (field.type === 'choice') {
        handle(ctx, id, {
          set: (next) =>
            blank(next)
              ? write(undefined)
              : field.options.includes(next as string)
                ? write(next)
                : undefined,
        });
        const shown = typeof value === 'string' && value ? value : undefined;
        return {
          ...question,
          type: 'choice',
          options,
          blankLabel,
          ...(shown && { value: shown }),
          state: stateOf(shown),
        };
      }
      handle(ctx, id, {
        set: (next) =>
          next === null
            ? write(undefined)
            : Array.isArray(next) &&
                new Set(next).size === next.length &&
                next.every((item) => field.options.includes(item))
              ? write(next.length ? [...next] : undefined)
              : undefined,
      });
      const chosen = Array.isArray(value) ? (value as string[]) : [];
      return {
        ...question,
        type: 'multiChoice',
        options,
        value: chosen,
        state: chosen.length ? 'answered' : 'unanswered',
      };
    }
    case 'date': {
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
    case 'number':
    case 'integer':
    case 'percent': {
      // Percentages are stored as fractions, as the engine compares them.
      const share = field.type === 'percent';
      handle(ctx, id, {
        set: (next) => {
          const read = readNumber(next);
          return (
            read &&
            write(
              share && read.value !== undefined ? read.value / 100 : read.value,
            )
          );
        },
      });
      const shown =
        typeof value !== 'number'
          ? undefined
          : share
            ? Math.round(value * 10000) / 100
            : value;
      return {
        ...question,
        type: 'number',
        integer: field.type === 'integer',
        min: 0,
        ...(share && { max: 100 }),
        ...(shown !== undefined && { value: shown }),
        state: stateOf(shown),
      };
    }
    case 'group': {
      const record = isRecord(value) ? value : {};
      const children = recordQuestions(
        ctx,
        field.fields,
        record,
        id,
        (name, answer) => write(withAnswer(record, name, answer)),
      );
      return {
        ...question,
        type: 'group',
        children,
        state: shownState(children),
      };
    }
    case 'list': {
      const rows = Array.isArray(value) ? (value as Answers[]) : undefined;
      handle(ctx, id, {
        add: () => write([...(rows ?? []), {}]),
        // "None" is an empty list. Taking it back leaves the list unanswered;
        // where none was not confirmed, it changes nothing.
        none: (none) =>
          rows?.length || (!none && !rows)
            ? undefined
            : write(none ? [] : undefined),
      });
      const children = (rows ?? []).map((row, index): Question => {
        const rowId = `${id}-${index}`;
        handle(ctx, rowId, {
          // Removing the last row leaves the list unanswered.
          remove: () =>
            write(
              rows!.length > 1
                ? rows!.filter((_, other) => other !== index)
                : undefined,
            ),
        });
        const questions = recordQuestions(
          ctx,
          field.fields,
          row,
          rowId,
          (name, answer) =>
            write(
              rows!.map((old, other) =>
                other === index ? withAnswer(row, name, answer) : old,
              ),
            ),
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
        state: !rows ? 'unanswered' : rows.length ? 'answered' : 'none',
      };
    }
  }
}

// The routes to assess, kept in questionnaire order. Null clears them; an
// unknown or repeated route leaves them unchanged.
function targetsQuestion(ctx: Context): Question {
  const { draft, locale } = ctx;
  handle(ctx, 'pt-targets', {
    set: (next) => {
      const listed = next ?? [];
      if (!Array.isArray(listed)) return undefined;
      const targets = PT_TARGETS.filter((target) => listed.includes(target));
      return targets.length === listed.length
        ? { ...draft, targets, completed: false }
        : undefined;
    },
  });
  return {
    ...base(ctx, 'pt-targets', say('pt.form.scope', locale), true),
    type: 'multiChoice',
    options: PT_TARGETS.map((target) =>
      option(target, say(`pt.target.${target}`, locale)),
    ),
    value: draft.targets,
    state: draft.targets.length ? 'answered' : 'unanswered',
  };
}

// The draft with one answer of a section's record changed. Answers beside it
// that depended on it go too, and so does a group left without answers.
function written(
  draft: PortugalDraft,
  path: PtPath,
  name: string,
  value: unknown,
): PortugalDraft {
  const next = withAnswer(readPath(draft, path) ?? {}, name, value);
  const { simulationDate, longTerm } = draft;
  if (name === 'simulationDate') {
    // It stays a string, as every draft has one. The category answered before
    // it is changed was for the permit held on the date until then.
    next.simulationDate ??= '';
    if (longTerm.currentCategory && enteredDate(simulationDate))
      next.longTerm = { currentCategoryOn: simulationDate, ...longTerm };
  }
  if (name === 'currentCategory') delete next.currentCategoryOn;
  return clearHiddenPortugalAnswers(writePath(draft, path, next));
}

// The sections of the first two steps show their questions without a heading.
const untitled = ['basics', 'history', 'receipt'];

function stepSections(
  draft: PortugalDraft,
  step: number,
  locale: Locale,
  ctx?: Context,
) {
  if (!portugalStepList(draft).some((item) => item.step === step)) return [];
  return visibleSections(draft, step, true).map((section) => {
    const { id, path, fields, evidenceDate } = section;
    const plain = untitled.includes(id);
    const view: SectionView = {
      id: id === 'basics' ? 'scenario' : id,
      ...(!plain && { title: say(`pt.section.${id}`, locale) }),
      collapsible: !plain,
    };
    const write = (name: string, value: unknown) => {
      const next = written(draft, path, name, value);
      // Taking the ARI procedure back leaves the one the cards imply. What
      // that one does not ask is cleared first, as if it had been chosen.
      const implied =
        path[0] === 'investment' && name === 'operation' && !value
          ? ariProcedure(next)
          : undefined;
      return {
        ...(implied
          ? written(written(draft, path, name, implied), path, name, value)
          : next),
        completed: false,
      };
    };
    return {
      view,
      questions: () =>
        ctx
          ? [
              ...recordQuestions(
                ctx,
                fields,
                currentAnswers(draft, path) ?? {},
                sectionPrefix(section),
                write,
                evidenceDate,
              ),
              ...(id === 'basics' && !draft.scope
                ? [targetsQuestion(ctx)]
                : []),
            ]
          : [],
    };
  });
}

/**
 * The question ids of each section, by section id, those another answer hides
 * included. Errors from the last check under any of them keep the section
 * open. Not part of the contract: the web page alone folds sections.
 */
export const portugalSectionQuestionIds = (
  draft: PortugalDraft,
  step: number,
): Record<string, string[]> =>
  Object.fromEntries(
    visibleSections(draft, step, true).map((section) => [
      section.id,
      section.fields.map(({ name }) => `${sectionPrefix(section)}-${name}`),
    ]),
  );

function getQuestions(
  draft: PortugalDraft,
  step: number,
  locale: Locale,
): QuestionSection[] {
  const ctx = { draft, locale, errors: portugalStepErrors(draft, step) };
  return stepSections(draft, step, locale, ctx).map(({ view, questions }) => ({
    ...view,
    questions: questions(),
  }));
}

function applyEdit(draft: PortugalDraft, action: EditAction): PortugalDraft {
  const handlers = new Map<string, Handlers>();
  const ctx: Context = { draft, locale: 'en', errors: {}, handlers };
  for (const { step } of portugalStepList(draft))
    for (const { questions } of stepSections(draft, step, 'en', ctx))
      questions();
  const handler = handlers.get(action.id);
  // No Portuguese group may be marked as not applying, so none takes
  // switchGroup.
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

const sequence = (draft: PortugalDraft) =>
  portugalStepList(draft).map(({ step }) => step);

const localized = (errors: Record<string, string>, locale: Locale) =>
  Object.fromEntries(
    Object.entries(errors).map(([id, key]) => [id, say(key, locale)]),
  );

export const portugalMachine: QuestionnaireMachine<
  PortugalDraft,
  PortugalPathwayId
> = {
  country: 'pt',
  version: 1,
  scopes: (locale) =>
    PT_TARGETS.map((target) => ({
      id: ptPathwayByTarget[target],
      label: say(`pt.target.${target}`, locale),
    })),
  createDraft: ({ today, scope }) => createPortugalDraft(today, scope),
  steps: (draft, locale) =>
    portugalStepList(draft).map(({ step, title }) => ({
      step,
      title: say(title, locale),
      ...(step === 0 && { hint: say('pt.form.intro', locale) }),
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
      portugalStepErrors(draft, step),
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
    localized(portugalStepErrors(draft, step), locale),
  activeAnswers: (draft) => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { version, step, completed, simulationDate, targets, ...active } =
      activePortugalAnswers(draft);
    return sortedKeys({
      answers: Object.fromEntries(
        Object.entries(active).filter(
          ([, answer]) => !isRecord(answer) || Object.keys(answer).length,
        ),
      ),
      goals: PT_TARGETS.filter((target) => targets.includes(target)),
      simulationDate,
    });
  },
  run,
  encodeStoredDraft: (draft) => ({ country: 'pt', draft }),
  decodeStoredDraft: (value, today) =>
    isRecord(value) && value.country === 'pt'
      ? restorePortugalDraft(value.draft, today)
      : { status: 'unreadable', dropped: [] },
};
