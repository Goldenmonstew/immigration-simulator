import type { Locale } from '@uk-immigration/engine';
import {
  nzAlreadyHoldsPrv,
  nzAustralianPrvApplies,
  nzJointPrvAssessesMemberRole,
  nzJointPrvIncludesMember,
  nzLaterSameDayDepartureAnswer,
  nzMixedReturnDepartures,
  nzPrvCommitmentsApply,
  nzTripAwayOn,
  nzTravelUsesAustralianBasis,
  nzTravelUsesPrvCommitments,
  nzWindowMatches,
  type NzFullRequest,
  type NzTrip,
} from '@uk-immigration/engine/new-zealand';
import type { TranslationKey } from '../i18n';
import type { CountryDraft, DraftReadMode } from './country-module';
import { today, validDate } from './dates';
import type { Restored } from './machine';
import {
  australianPrvFields,
  citizenshipFields,
  dependantFields,
  englishFields,
  englishOtherFields,
  evidenceFields,
  feeBand,
  feeFields,
  filingFields,
  greenFields,
  healthFields,
  historyFields,
  investorFields,
  jobFields,
  lodgementFields,
  keepNzTaxWindow,
  nzFieldWindowDate,
  nzFieldWindowEnd,
  nzTaxWindowHistoryKey,
  parentFields,
  partnerFields,
  prvCommitmentFields,
  prvFields,
  religiousFields,
  residentRecordFields,
  sectorFields,
  smcFields,
  travelFields,
  type NzField,
} from './new-zealand-fields';

export const nzGoalGroups = {
  resident: ['travel', 'prv', 'citizenship'],
  skilled: ['smc', 'green', 'sector'],
  family: ['partner', 'parent', 'investor', 'religious'],
} as const;
export type NzGoal = (typeof nzGoalGroups)[keyof typeof nzGoalGroups][number];
export const nzGoals: NzGoal[] = Object.values(nzGoalGroups).flat();
export const nzGoalPathways = {
  travel: 'NZ-TRAVEL',
  prv: 'NZ-PRV',
  citizenship: 'NZ-CITIZENSHIP',
  smc: 'NZ-SMC',
  green: 'NZ-GREEN-LIST',
  sector: 'NZ-SECTOR',
  partner: 'NZ-P7',
  parent: 'NZ-P8',
  investor: 'NZ-P9',
  religious: 'NZ-P10',
} as const satisfies Record<NzGoal, string>;
export type NzPathwayId = (typeof nzGoalPathways)[NzGoal];

export type NzAnswers = Omit<NzFullRequest, 'simulationDate' | 'locale'>;
export interface NzDraft extends CountryDraft {
  version: 1;
  goals: NzGoal[];
  answers: NzAnswers;
  /** Pathways a scoped draft is locked to; its goals are always theirs. */
  scope?: NzPathwayId[];
}

type Record_ = Record<string, unknown>;
type Errors = Record<string, TranslationKey>;
export interface NzSection {
  path: string[];
  /** Shown only for these goals; omitted for every selection. */
  goals?: readonly NzGoal[];
  fields: NzField[];
  when?: (
    draft: Pick<NzDraft, 'answers' | 'simulationDate' | 'goals'>,
  ) => boolean;
}

const residenceGoals: NzGoal[] = [
  ...nzGoalGroups.skilled,
  ...nzGoalGroups.family,
];
// Citizenship is not a visa application: it reads only the fee from the
// filing step and none of the health, character or family answers.
const visaGoals = nzGoals.filter((goal) => goal !== 'citizenship');
const dependants: NzField = {
  name: 'dependants',
  label: 'dependants',
  type: 'list',
  fields: dependantFields,
};

// RV3.20.5(a)(i) needs the current resident visa to have been granted on the
// partnership, which one issued on arrival on an Australian basis was not;
// the question drops out only for a variation, where that basis is asked.
// RV4 reads the partnership the earlier visa was granted on.
function travelSections(): NzSection[] {
  const at = travelFields.findIndex(
    ({ name }) => name === 'sameOngoingSponsoredPartnership',
  );
  const path = ['resident', 'travel'];
  return [
    { path, fields: travelFields.slice(0, at) },
    {
      path,
      fields: [travelFields[at]],
      when: ({ answers, simulationDate }) =>
        !(
          answers.resident?.travel?.action === 'variation' &&
          nzAustralianPrvApplies(
            answers,
            answers.resident?.prv ?? {},
            simulationDate,
          ) &&
          answers.resident?.prv?.australianPrvBasis === 'on-arrival'
        ),
    },
    { path, fields: travelFields.slice(at + 1) },
  ];
}

// Steps without goals apply to every selection.
export const nzStepDefinitions: {
  key: string;
  goals?: readonly NzGoal[];
  sections: NzSection[];
}[] = [
  {
    key: 'basics',
    sections: [
      {
        path: [],
        fields: [{ name: 'dateOfBirth', label: 'dateOfBirth', type: 'date' }],
      },
    ],
  },
  {
    key: 'history',
    goals: nzGoalGroups.resident,
    sections: [
      { path: [], fields: historyFields },
      { path: ['resident', 'travel'], fields: residentRecordFields },
    ],
  },
  // The resident pathways share one record, so each reads these answers.
  {
    key: 'travel',
    goals: nzGoalGroups.resident,
    sections: travelSections(),
  },
  {
    key: 'prv',
    goals: nzGoalGroups.resident,
    sections: [
      { path: ['resident', 'prv'], fields: prvFields },
      {
        path: ['resident', 'prv'],
        fields: prvCommitmentFields,
        goals: ['travel', 'prv'],
        when: ({ answers, simulationDate, goals }) => {
          const evidence = answers.resident?.prv ?? {};
          return (
            nzPrvCommitmentsApply(answers, evidence, simulationDate) &&
            (goals.includes('prv') ||
              nzTravelUsesPrvCommitments(
                answers.resident?.travel ?? {},
                answers,
                evidence,
              ))
          );
        },
      },
      // A variation reads the visa actually held, and permanent residence as
      // NZ-PRV does, on an Australian basis where it applies.
      {
        path: ['resident', 'prv'],
        fields: australianPrvFields,
        goals: ['travel', 'prv'],
        when: ({ answers, simulationDate, goals }) =>
          nzAustralianPrvApplies(
            answers,
            answers.resident?.prv ?? {},
            simulationDate,
          ) &&
          (goals.includes('prv') ||
            nzTravelUsesAustralianBasis(answers.resident?.travel ?? {})),
      },
    ],
  },
  {
    key: 'citizenship',
    goals: ['citizenship'],
    sections: [
      { path: ['resident', 'citizenship'], fields: citizenshipFields },
    ],
  },
  {
    key: 'job',
    goals: nzGoalGroups.skilled,
    sections: [
      { path: ['skilled', 'job'], fields: jobFields },
      { path: ['skilled'], fields: [feeBand] },
    ],
  },
  {
    key: 'smc',
    goals: ['smc'],
    sections: [{ path: ['skilled', 'smc'], fields: smcFields }],
  },
  {
    key: 'green',
    goals: ['green'],
    sections: [{ path: ['skilled', 'green'], fields: greenFields }],
  },
  {
    key: 'sector',
    goals: ['sector'],
    sections: [{ path: ['skilled', 'sector'], fields: sectorFields }],
  },
  {
    key: 'partner',
    goals: ['partner'],
    sections: [{ path: ['family', 'partner'], fields: partnerFields }],
  },
  {
    key: 'parent',
    goals: ['parent'],
    sections: [{ path: ['family', 'parent'], fields: parentFields }],
  },
  {
    key: 'investor',
    goals: ['investor'],
    sections: [{ path: ['family', 'investment'], fields: investorFields }],
  },
  {
    key: 'religious',
    goals: ['religious'],
    sections: [{ path: ['family', 'religious'], fields: religiousFields }],
  },
  {
    key: 'filing',
    sections: [
      {
        path: ['common', 'residenceFiling'],
        goals: visaGoals,
        fields: filingFields,
      },
      { path: ['common'], goals: visaGoals, fields: lodgementFields },
      { path: ['common'], fields: feeFields },
    ],
  },
  {
    key: 'health',
    goals: visaGoals,
    sections: [
      { path: ['common'], fields: healthFields },
      { path: ['common', 'evidence'], fields: evidenceFields },
    ],
  },
  {
    key: 'english',
    goals: residenceGoals,
    sections: [
      // Family pathways ask for the principal's English on their own step.
      {
        path: ['common', 'english'],
        goals: nzGoalGroups.skilled,
        fields: englishFields,
      },
      { path: ['common'], fields: englishOtherFields },
    ],
  },
  {
    key: 'family',
    goals: visaGoals,
    sections: [{ path: ['common'], fields: [dependants] }],
  },
];

export const nzSectionShown = (
  { goals, when }: NzSection,
  draft: Pick<NzDraft, 'goals' | 'answers' | 'simulationDate'>,
) =>
  (!goals || goals.some((goal) => draft.goals.includes(goal))) &&
  (!when || when(draft));

export function nzSteps(draft: Pick<NzDraft, 'goals'>) {
  return nzStepDefinitions
    .map(({ key, goals }, step) => ({
      step,
      title: `nz.step.${key}` as TranslationKey,
      goals,
    }))
    .filter(
      ({ goals }) => !goals || goals.some((goal) => draft.goals.includes(goal)),
    )
    .map(({ step, title }) => ({ step, title }));
}

// The goals of pathway ids in questionnaire order, or undefined if any is
// not a New Zealand pathway.
export function nzScopeGoals(value: unknown) {
  if (!Array.isArray(value)) return undefined;
  const goals = nzGoals.filter((goal) => value.includes(nzGoalPathways[goal]));
  return goals.length === new Set(value).size ? goals : undefined;
}

export function createNzDraft(
  date = today(),
  scope?: readonly NzPathwayId[],
): NzDraft {
  const goals = scope && nzScopeGoals(scope);
  if (scope && !goals?.length) throw new Error('Invalid New Zealand scope');
  return {
    version: 1,
    step: 0,
    completed: false,
    simulationDate: date,
    goals: goals ?? [],
    answers: {},
    ...(goals && { scope: goals.map((goal) => nzGoalPathways[goal]) }),
  };
}

export const isRecord = (value: unknown): value is Record_ =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

function validNzTrips(rows: unknown[]): NzTrip[] {
  return rows.filter((row): row is NzTrip => {
    if (!isRecord(row)) return false;
    const { departed, returned } = row;
    return (
      typeof departed === 'string' &&
      validDate(departed) &&
      (returned === undefined ||
        (typeof returned === 'string' &&
          validDate(returned) &&
          returned >= departed))
    );
  });
}

export function recordAt(answers: object, path: string[]): Record_ {
  let record = answers as Record_;
  for (const key of path) record = isRecord(record[key]) ? record[key] : {};
  return record;
}

export function withRecordAt<T extends object>(
  answers: T,
  path: string[],
  record: Record_,
): T {
  if (!path.length) return record as T;
  const [key, ...rest] = path;
  const current = answers as Record_;
  return {
    ...current,
    [key]: withRecordAt(recordAt(current, [key]), rest, record),
  } as T;
}

// One tree of every question, built from the sections at their paths.
function answerTree(): NzField[] {
  const root: NzField[] = [];
  for (const { sections } of nzStepDefinitions) {
    for (const { path, fields } of sections) {
      let level = root;
      for (const key of path) {
        let node = level.find((field) => field.name === key);
        if (!node) {
          node = { name: key, label: key, type: 'group', fields: [] };
          level.push(node);
        }
        level = (node as { fields: NzField[] }).fields;
      }
      level.push(...fields);
    }
  }
  return root;
}
const tree = answerTree();

// The principal's trip questions stay available. Each dependant gets their
// own scope when descending into the dependants list.
export type TripConfirmationScope = boolean | ((member: Record_) => boolean);

function nzSharedDependantTripConfirmation(goals: NzDraft['goals']) {
  const jointPrv = goals.includes('prv');
  return (member: Record_) =>
    jointPrv &&
    nzJointPrvIncludesMember(member.relation) &&
    nzJointPrvAssessesMemberRole(
      recordAt(member, ['prvApplication', 'prv']).role,
    );
}

export function nzDependantTripConfirmation(
  { goals, answers, simulationDate }: Pick<
    NzDraft,
    'goals' | 'answers' | 'simulationDate'
  >,
) {
  const shared = nzSharedDependantTripConfirmation(goals);
  const held = nzAlreadyHoldsPrv(answers.permanentResidentVisa, simulationDate);
  return (member: Record_) => !held && shared(member);
}

export function nzTripConfirmationForRow(
  scope: TripConfirmationScope,
  list: string,
  row: Record_,
): TripConfirmationScope {
  return list === 'dependants' && typeof scope === 'function'
    ? scope(row)
    : scope;
}

const visible = (field: NzField, record: Record_) =>
  !field.when || field.when(record);

// Drop the answers a change hides, so hidden questions cannot block a step.
export function withoutHidden(fields: NzField[], record: Record_): Record_ {
  const kept = { ...record };
  for (const field of fields)
    if (!field.retainWhenHidden && !visible(field, kept)) {
      delete kept[field.name];
      if (field.windowEnd) delete kept[field.windowEnd];
    }
  return kept;
}

// Keep the questions shown for the current answers and dated trip evidence.
function prune(
  fields: NzField[],
  record: Record_,
  keepHidden = false,
  simulationDate?: string,
  tripConfirmation: TripConfirmationScope = true,
): Record_ {
  const kept: Record_ = {};
  for (const field of fields) {
    const historyKey = keepHidden && nzTaxWindowHistoryKey(field);
    if (historyKey && isRecord(record[historyKey])) {
      const history = Object.entries(record[historyKey]).filter(
        ([date, answer]) => validDate(date) && typeof answer === 'boolean',
      );
      if (history.length) kept[historyKey] = Object.fromEntries(history);
    }
    const value = record[field.name];
    const windowEnd = nzFieldWindowEnd(field, value);
    if (
      value === undefined ||
      (!visible(field, record) && !(keepHidden && field.retainWhenHidden)) ||
      (simulationDate !== undefined &&
        windowEnd &&
        !nzWindowMatches(
          record[windowEnd],
          nzFieldWindowDate(field, record, simulationDate),
        ))
    )
      continue;
    if (field.type === 'group') {
      const inner = prune(
        field.fields,
        value as Record_,
        keepHidden,
        simulationDate,
        tripConfirmation,
      );
      if (Object.keys(inner).length) kept[field.name] = inner;
    } else if (field.type === 'list') {
      const rows = value as Record_[];
      kept[field.name] = rows.map((row) => {
        const inner = prune(
          field.fields,
          row,
          keepHidden,
          simulationDate,
          nzTripConfirmationForRow(tripConfirmation, field.name, row),
        );
        if (field.name !== 'trips') return inner;
        if (tripConfirmation === false) {
          delete inner.laterSameDayDeparture;
          return inner;
        }
        const { departed, laterSameDayDeparture } = row;
        if (
          isRecord(laterSameDayDeparture) &&
          (keepHidden || Object.keys(laterSameDayDeparture).length)
        )
          return inner;
        // Bind a legacy answer to the saved day before any itinerary row is edited.
        const answer = keepHidden
          ? laterSameDayDeparture
          : nzLaterSameDayDepartureAnswer(rows, row);
        if (
          typeof departed === 'string' &&
          validDate(departed) &&
          typeof answer === 'boolean'
        )
          inner.laterSameDayDeparture = { [departed]: answer };
        else delete inner.laterSameDayDeparture;
        return inner;
      });
    } else {
      kept[field.name] = value;
    }
    if (
      kept[field.name] !== undefined &&
      windowEnd &&
      record[windowEnd] !== undefined
    )
      kept[windowEnd] = record[windowEnd];
  }
  return kept;
}

function pruneNzAnswers(
  draft: NzDraft,
  tripConfirmation: TripConfirmationScope,
): NzDraft {
  const shown = new Set(nzSteps(draft).map(({ step }) => step));
  let answers = draft.answers;
  nzStepDefinitions.forEach(({ sections }, step) => {
    for (const section of sections) {
      if (shown.has(step) && nzSectionShown(section, draft)) continue;
      const { path, fields } = section;
      const record = { ...recordAt(answers, path) };
      for (const field of fields) {
        delete record[field.name];
        if (field.windowEnd) delete record[field.windowEnd];
      }
      answers = withRecordAt(answers, path, record);
    }
  });
  return {
    ...draft,
    answers: prune(
      tree,
      answers as Record_,
      false,
      draft.simulationDate,
      tripConfirmation,
    ) as NzAnswers,
  };
}

// A shared comparison can move back to before the principal's PRV grant.
export function activeNzAnswers(draft: NzDraft): NzDraft {
  return pruneNzAnswers(draft, nzSharedDependantTripConfirmation(draft.goals));
}

export function nzRequest(draft: NzDraft, locale: Locale): NzFullRequest {
  return {
    ...pruneNzAnswers(draft, nzDependantTripConfirmation(draft)).answers,
    simulationDate: draft.simulationDate,
    locale,
  };
}

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

// Structure checks guard stored and shared drafts; validation adds the
// questionnaire's required answers, dates and ranges.
function checkFields(
  fields: NzField[],
  record: Record_,
  prefix: string,
  errors: Errors,
  validate: boolean,
  // An optional group needs its required answers once a shown one is given.
  enforceRequired = fields.some(
    (field) => visible(field, record) && record[field.name] !== undefined,
  ),
  tripConfirmation: TripConfirmationScope = true,
) {
  for (const field of fields) {
    if (!visible(field, record)) continue;
    const id = `${prefix}-${field.name}`;
    const value = record[field.name];
    if (value === undefined) {
      if (validate && enforceRequired && field.required)
        errors[id] = 'nz.form.required';
      continue;
    }
    const windowEnd = nzFieldWindowEnd(field, value);
    if (windowEnd) {
      const end = record[windowEnd];
      if (end !== undefined && (typeof end !== 'string' || !validDate(end)))
        errors[`${prefix}-${windowEnd}`] = 'nz.error.date';
    }
    const invalid = (key: TranslationKey = 'nz.form.required') => {
      errors[id] = key;
    };
    const date = (text: unknown) =>
      typeof text !== 'string'
        ? invalid()
        : validate && !validDate(text) && invalid('nz.error.date');
    const amount = (number: unknown) => {
      if (!isNumber(number) || (validate && number < 0))
        invalid('nz.form.numberError');
      else if (validate && field.max && number > field.max)
        invalid('nz.error.tooLong');
    };
    switch (field.type) {
      case 'group':
        if (!isRecord(value)) invalid();
        else
          checkFields(
            field.fields,
            value,
            id,
            errors,
            validate,
            undefined,
            tripConfirmation,
          );
        break;
      case 'list':
        if (!Array.isArray(value)) invalid();
        else {
          const mixed =
            validate && field.name === 'trips' && tripConfirmation !== false
              ? nzMixedReturnDepartures(validNzTrips(value))
              : undefined;
          value.forEach((row, i) => {
            if (!isRecord(row)) return invalid();
            const { departed, returned } = row;
            const returnId = `${id}-${i}-returned`;
            checkFields(
              field.fields,
              row,
              `${id}-${i}`,
              errors,
              validate,
              true,
              nzTripConfirmationForRow(tripConfirmation, field.name, row),
            );
            if (
              validate &&
              typeof departed === 'string' &&
              typeof returned === 'string' &&
              returned < departed
            )
              errors[returnId] = 'nz.error.order';
            if (
              validate &&
              field.name === 'trips' &&
              typeof departed === 'string' &&
              validDate(departed) &&
              returned === undefined &&
              value.some(
                (later) =>
                  isRecord(later) &&
                  typeof later.departed === 'string' &&
                  validDate(later.departed) &&
                  later.departed > departed,
              )
            )
              errors[returnId] = 'nz.error.unreturnedTrip';
            if (
              typeof departed === 'string' &&
              returned === undefined &&
              mixed?.has(departed)
            ) {
              const conflictId = errors[returnId]
                ? `${id}-${i}-departed`
                : returnId;
              errors[conflictId] ??= 'nz.error.mixedTripReturn';
            }
          });
        }
        break;
      case 'boolean':
        if (
          typeof value !== 'boolean' &&
          !(
            field.name === 'laterSameDayDeparture' &&
            isRecord(value) &&
            Object.entries(value).every(
              ([day, answer]) => validDate(day) && typeof answer === 'boolean',
            )
          )
        )
          invalid();
        break;
      case 'text':
        if (typeof value !== 'string') invalid();
        break;
      case 'date':
        date(value);
        break;
      case 'number':
        amount(value);
        break;
      case 'date-or':
        if (value === field.alternative) break;
        if (!field.wrap) date(value);
        else if (!isRecord(value)) invalid();
        else date(value[field.wrap]);
        break;
      case 'number-or':
        if (value !== field.alternative) amount(value);
        break;
      case 'choice':
        if (!field.options.includes(value as string)) invalid();
        break;
      case 'multi':
        if (
          !Array.isArray(value) ||
          value.some((item) => !field.options.includes(item))
        )
          invalid();
        break;
      case 'numbers':
      case 'tuple': {
        const items = Array.isArray(value) ? value : [];
        const entry = (item: unknown) =>
          item === null ||
          (field.type === 'tuple' && field.options
            ? field.options.includes(item as string)
            : isNumber(item));
        if (
          !Array.isArray(value) ||
          (field.type === 'tuple' && value.length !== 4) ||
          !items.every(entry)
        )
          invalid();
        else if (validate && field.required && !items.length) invalid();
        else if (validate && items.includes(null))
          invalid(
            field.type === 'tuple'
              ? 'nz.form.tupleError'
              : 'nz.form.numberError',
          );
        else if (validate && items.some((item) => isNumber(item) && item < 0))
          invalid('nz.form.numberError');
        break;
      }
    }
  }
}

// Steps ask some facts twice for different pathways. The engine prefers one
// answer silently, so a later answer must agree with the earlier one.
function conflicts(draft: NzDraft, key: string, errors: Errors) {
  const { answers } = activeNzAnswers(draft);
  const inNz = answers.resident?.travel?.currentlyInNz;
  const religiousInNz = answers.family?.religious?.inNz;
  const filing = answers.common?.residenceFiling;
  if (
    key === 'religious' &&
    inNz !== undefined &&
    religiousInNz !== undefined &&
    inNz !== religiousInNz
  )
    errors['nz-family-religious-inNz'] ??= 'nz.error.inNzConflict';
  if (key !== 'filing') return;
  const overseas = filing?.filingFromOverseas;
  if (overseas !== undefined && [inNz, religiousInNz].includes(overseas))
    errors['nz-common-residenceFiling-filingFromOverseas'] ??=
      'nz.error.overseasConflict';
  const liability = answers.resident?.prv?.deportationLiability;
  const bar = filing?.statutoryBar;
  if (
    (liability === 'liable' &&
      bar !== undefined &&
      bar !== 'liable-for-deportation') ||
    (liability === 'none' && bar === 'liable-for-deportation')
  )
    errors['nz-common-residenceFiling-statutoryBar'] ??=
      'nz.error.deportationConflict';
  // A named visa decides the religious and investor visa checks; a general
  // work visa or "other" leaves them to the earlier answers.
  const visa = filing?.currentVisa;
  const disagrees = (flag: boolean | undefined, required: string) =>
    flag !== undefined && flag !== (visa === required);
  if (
    visa !== undefined &&
    visa !== 'work' &&
    visa !== 'other' &&
    (disagrees(
      answers.family?.religious?.holdsQualifyingWorkVisa,
      'religious-work',
    ) ||
      disagrees(
        answers.family?.investment?.business?.holdsBusinessInvestorWorkVisa,
        'business-investor-work',
      ))
  )
    errors['nz-common-residenceFiling-currentVisa'] ??= 'nz.error.visaConflict';
}

function checkStep(draft: NzDraft, step: number, validate: boolean) {
  const errors: Errors = {};
  const tripConfirmation = nzDependantTripConfirmation(draft);
  if (step === 0 && validate) {
    if (!validDate(draft.simulationDate))
      errors['nz-simulationDate'] = 'nz.error.date';
    if (!draft.goals.length) errors['nz-goals'] = 'nz.form.goalError';
  }
  for (const section of nzStepDefinitions[step].sections) {
    if (!nzSectionShown(section, draft)) continue;
    const { path, fields } = section;
    checkFields(
      fields,
      recordAt(draft.answers, path),
      ['nz', ...path].join('-'),
      errors,
      validate,
      path.length > 0 ? undefined : true,
      tripConfirmation,
    );
  }
  const { answers } = draft;
  const { key } = nzStepDefinitions[step];
  if (validate) conflicts(draft, key, errors);
  // The current visa issued on arrival cannot have been granted after the
  // date the conditions are checked on (RV3.20.1(b), RV2.5(a)).
  const grantedOn =
    validate && key === 'prv'
      ? activeNzAnswers(draft).answers.resident?.prv?.australianPrvGrantedOn
      : undefined;
  if (
    typeof grantedOn === 'string' &&
    validDate(grantedOn) &&
    validDate(draft.simulationDate) &&
    grantedOn > draft.simulationDate
  )
    errors['nz-resident-prv-australianPrvGrantedOn'] ??=
      'nz.error.afterSimulation';
  if (validate && key === 'history') {
    if (
      answers.firstArrival &&
      answers.dateOfBirth &&
      answers.firstArrival < answers.dateOfBirth
    )
      errors['nz-firstArrival'] ??= 'nz.error.beforeBirth';
    if (
      answers.permanentResidentVisa &&
      answers.residentVisa?.granted &&
      answers.permanentResidentVisa < answers.residentVisa.granted
    )
      errors['nz-permanentResidentVisa'] ??= 'nz.error.prvOrder';
  }
  return errors;
}

// A step the draft does not show has nothing to check.
export function nzStepErrors(draft: NzDraft, step: number) {
  return nzSteps(draft).some((item) => item.step === step)
    ? checkStep(draft, step, true)
    : {};
}

export function validateNzStep(draft: NzDraft) {
  return nzStepErrors(draft, draft.step);
}

export function nzLocationWarning(draft: NzDraft): TranslationKey | undefined {
  const { simulationDate: on } = draft;
  if (!validDate(on)) return undefined;
  const { answers } = activeNzAnswers(draft);
  const filing = answers.common?.residenceFiling?.filingFromOverseas;
  const locations = [
    answers.resident?.travel?.currentlyInNz,
    filing === undefined ? undefined : !filing,
  ];
  const trips = validNzTrips(answers.trips ?? []);
  if (nzMixedReturnDepartures(trips).size) return undefined;
  const abroad = trips.some((trip) => nzTripAwayOn(trip, on));
  if (abroad && locations.includes(true)) return 'nz.warning.inNzDuringTrip';
  if (
    !abroad &&
    locations.includes(false) &&
    !trips.some(
      (trip) =>
        trip.departed === on &&
        trip.returned === undefined &&
        nzLaterSameDayDepartureAnswer(trips, trip) === true,
    ) &&
    trips.some(({ returned }) => returned === on)
  )
    return 'nz.warning.abroadOnReturn';
  return undefined;
}

// Older drafts asked whether the sponsor had provided police certificates.
// "Yes" did not say they were in date (R5.95.1(b)), so it is kept as provided
// with validity to be confirmed; "no" was also given when none were needed
// from the sponsor, so it is left unanswered. The former count of
// sponsorships has no key here and is dropped as unanswered (F2.10.10(b)).
function upgradeAnswers(answers: Record_): Record_ {
  return upgradeCitizenshipCharacter(upgradePartner(answers));
}

function upgradePartner(answers: Record_): Record_ {
  const path = ['family', 'partner'];
  const { sponsorPoliceEvidence, ...partner } = recordAt(answers, path);
  if (sponsorPoliceEvidence === undefined) return answers;
  if (sponsorPoliceEvidence === true)
    partner.sponsorPoliceCertificates ??= 'provided-unconfirmed';
  return withRecordAt(answers, path, partner);
}

// "Protection order" did not say whether the order was still in force, which
// decides between a bar and a review (SRC-231 pp15–16). The yes-or-no
// Australian question did not tell citizens from permanent residents, whose
// visa on arrival ends on departure (SRC-575). Both are asked again.
function upgradeCitizenshipCharacter(answers: Record_): Record_ {
  const path = ['resident', 'citizenship'];
  const citizenship = { ...recordAt(answers, path) };
  const oldCharacter = citizenship.character === 'protection-order';
  const oldBasis = typeof citizenship.australianBasis === 'boolean';
  if (!oldCharacter && !oldBasis) return answers;
  if (oldCharacter) delete citizenship.character;
  if (oldBasis) delete citizenship.australianBasis;
  return withRecordAt(answers, path, citizenship);
}

// Stamp legacy answers at their original date before selecting a new window.
function restoreNzWindows(draft: NzDraft, simulationDate: string): NzDraft {
  let answers = upgradeAnswers(draft.answers as Record_);
  // Old drafts only had the simulation date to identify the answered window.
  const stamp = (fields: NzField[], record: Record_) => {
    let stamped = record;
    for (const field of fields) {
      const value = record[field.name];
      const windowEnd = nzFieldWindowEnd(field, value);
      if (windowEnd && value !== undefined && record[windowEnd] === undefined) {
        const end = nzFieldWindowDate(field, record, draft.simulationDate);
        if (validDate(end)) stamped = { ...stamped, [windowEnd]: end };
      }
      const historyKey = nzTaxWindowHistoryKey(field);
      const history = historyKey && record[historyKey];
      if (windowEnd && isRecord(history)) {
        const end = nzFieldWindowDate(field, record, simulationDate);
        const answer = history[end];
        if (end !== stamped[windowEnd] && typeof answer === 'boolean') {
          stamped = { ...stamped };
          keepNzTaxWindow(stamped, field, end);
          stamped[field.name] = answer;
          stamped[windowEnd] = end;
        }
      }
      if (field.type === 'group' && isRecord(value)) {
        const inner = stamp(field.fields, value);
        if (inner !== value) stamped = { ...stamped, [field.name]: inner };
      } else if (field.type === 'list' && Array.isArray(value)) {
        const rows = value.map((row) =>
          isRecord(row) ? stamp(field.fields, row) : row,
        );
        if (rows.some((row, i) => row !== value[i]))
          stamped = { ...stamped, [field.name]: rows };
      }
    }
    return stamped;
  };
  answers = stamp(tree, answers);
  return answers === draft.answers && simulationDate === draft.simulationDate
    ? draft
    : { ...draft, simulationDate, answers: answers as NzAnswers };
}

export function restoreStoredNzDraft(draft: NzDraft): NzDraft {
  return restoreNzWindows(draft, draft.simulationDate);
}

export function withNzSimulationDate(draft: NzDraft, simulationDate: string) {
  return simulationDate === draft.simulationDate
    ? draft
    : restoreNzWindows(draft, simulationDate);
}

function decodeNzDraftValue(
  value: unknown,
  keepHidden: boolean,
  mode: DraftReadMode = false,
): NzDraft | undefined {
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !Number.isInteger(value.step) ||
    (value.step as number) < 0 ||
    (value.step as number) >= nzStepDefinitions.length ||
    typeof value.completed !== 'boolean' ||
    typeof value.simulationDate !== 'string' ||
    !Array.isArray(value.goals) ||
    !value.goals.every((goal) => nzGoals.includes(goal)) ||
    !isRecord(value.answers)
  )
    return undefined;
  const answers = upgradeAnswers(value.answers);
  const errors: Errors = {};
  checkFields(tree, answers, 'nz', errors, false, false);
  if (Object.keys(errors).length) return undefined;
  const draft: NzDraft = {
    version: 1,
    step: value.step as number,
    completed: value.completed,
    simulationDate: value.simulationDate,
    goals: nzGoals.filter((goal) => (value.goals as unknown[]).includes(goal)),
    answers: answers as NzAnswers,
  };
  draft.answers = prune(
    tree,
    answers,
    keepHidden,
    keepHidden ? undefined : draft.simulationDate,
    keepHidden ? true : nzSharedDependantTripConfirmation(draft.goals),
  ) as NzAnswers;
  const step = draft.completed ? failingStep(draft) : undefined;
  if (step !== undefined) {
    if (mode !== 'show-correction') return undefined;
    draft.completed = false;
    draft.step = step;
  }
  return restoreStoredNzDraft(draft);
}

// A finished draft must still pass every step it shows. Old completed drafts
// and links can contain mixed return records or an arrival visa granted after
// the simulation date: they stay readable so the engine can explain the
// conflict or leave the date out.
const failingStep = (draft: NzDraft) =>
  nzSteps(draft).find(({ step }) =>
    Object.values(checkStep(draft, step, true)).some(
      (issue) =>
        issue !== 'nz.error.mixedTripReturn' &&
        issue !== 'nz.error.afterSimulation',
    ),
  )?.step;

export const decodeNzDraft = (value: unknown) =>
  decodeNzDraftValue(value, false);
// A saved draft can reopen at the step to correct; a link is not loaded.
export const decodeStoredNzDraft = (value: unknown, mode?: DraftReadMode) =>
  decodeNzDraftValue(value, true, mode);

// The lenient read keeps what the strict read would, dropping each answer it
// would reject instead of the whole draft. Answers use the strict structure
// check, except that a group, list or list row is dropped only when it is
// not a record or array itself (or its window end is not a date), and a list
// whose every row was dropped is left unanswered, not confirmed empty.
function readable(
  fields: NzField[],
  record: Record_,
  prefix: string,
  dropped: string[],
): Record_ {
  const kept = { ...record };
  for (const field of fields) {
    const id = `${prefix}-${field.name}`;
    const value = record[field.name];
    if (value === undefined || !visible(field, record)) continue;
    const drop = () => {
      delete kept[field.name];
      if (field.windowEnd) delete kept[field.windowEnd];
      dropped.push(id);
    };
    if (field.type !== 'group' && field.type !== 'list') {
      const errors: Errors = {};
      checkFields([field], record, prefix, errors, false);
      if (Object.keys(errors).length) drop();
      continue;
    }
    const windowEnd = nzFieldWindowEnd(field, value);
    const end = windowEnd && record[windowEnd];
    if (
      (end !== undefined && (typeof end !== 'string' || !validDate(end))) ||
      (field.type === 'group' ? !isRecord(value) : !Array.isArray(value))
    )
      drop();
    else if (field.type === 'group')
      kept[field.name] = readable(field.fields, value as Record_, id, dropped);
    else {
      const rows = (value as unknown[]).flatMap((row, index) => {
        if (isRecord(row))
          return [readable(field.fields, row, `${id}-${index}`, dropped)];
        dropped.push(`${id}-${index}`);
        return [];
      });
      if (rows.length || !(value as unknown[]).length) kept[field.name] = rows;
      else delete kept[field.name];
    }
  }
  return kept;
}

const sameGoals = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((goal, index) => goal === b[index]);

/**
 * Read a draft the iOS app stored. Unlike share links and the web's own
 * drafts, it keeps its scope. Answers that no longer fit are dropped and
 * listed by question, and a finished draft that fails a step is reopened.
 * Nothing is restored from another version, an invalid scope or answers that
 * are not a record.
 */
export function restoreNzDraft(
  value: unknown,
  date: string,
): Restored<NzDraft> {
  const scope =
    isRecord(value) && value.scope !== undefined
      ? nzScopeGoals(value.scope)
      : undefined;
  if (
    !isRecord(value) ||
    value.version !== 1 ||
    !isRecord(value.answers) ||
    (value.scope !== undefined && !scope?.length)
  )
    return { status: 'unreadable', dropped: [] };
  const scoped = (draft: NzDraft): NzDraft =>
    scope
      ? {
          ...draft,
          goals: scope,
          scope: scope.map((goal) => nzGoalPathways[goal]),
        }
      : draft;
  const intact = decodeStoredNzDraft(value);
  if (intact && (!scope || sameGoals(intact.goals, scope)))
    return { status: 'intact', draft: scoped(intact), dropped: [] };
  const dropped: string[] = [];
  const simulationDate =
    typeof value.simulationDate === 'string' ? value.simulationDate : date;
  if (simulationDate !== value.simulationDate)
    dropped.push('nz-simulationDate');
  const listed =
    Array.isArray(value.goals) &&
    value.goals.every((goal) => nzGoals.includes(goal))
      ? nzGoals.filter((goal) => (value.goals as unknown[]).includes(goal))
      : undefined;
  if (!listed || (scope && !sameGoals(listed, scope))) dropped.push('nz-goals');
  const answers = readable(tree, upgradeAnswers(value.answers), 'nz', dropped);
  const step = value.step as number;
  const draft = scoped({
    version: 1,
    step:
      Number.isInteger(step) && step >= 0 && step < nzStepDefinitions.length
        ? step
        : 0,
    completed: value.completed === true,
    simulationDate,
    goals:
      listed ??
      nzGoals.filter(
        (goal) => Array.isArray(value.goals) && value.goals.includes(goal),
      ),
    answers: prune(tree, answers, true) as NzAnswers,
  });
  if (draft.completed && failingStep(draft) !== undefined)
    draft.completed = false;
  return {
    status: 'partial',
    draft: restoreStoredNzDraft(draft),
    dropped,
  };
}
