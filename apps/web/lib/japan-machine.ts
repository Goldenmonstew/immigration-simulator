// Japan's questionnaire machine (contract in ./machine.ts). The field tables
// are in japan-fields.ts and the draft rules in japan-draft.ts; this module
// turns them into questions, writes each edit back as the questionnaire page
// did and presents the result. It imports only Japan's engine, parameters
// and dictionary.
import type {
  CountryCheck,
  CountryPathway,
  CountryResult,
  Locale,
} from '@uk-immigration/engine';
import {
  clearJapanPrFilingEvidence,
  editJapanTripAnswer,
  evaluateJapanFull,
  isJapanReturnComparison,
  japanCovidReentryEvidence,
  japanCovidReentryNeedsSpecialStatus,
  japanCovidReentryReadsDates,
  japanFamilyStayAsksDecision,
  japanFamilyStayAsksInstitution,
  japanFamilyStayAsksJoining,
  japanFamilyStayAsksOldIntern,
  japanFamilyStayDecisionOn,
  japanFamilyStayInstitution,
  japanFamilyStayInstitutionCriteriaBinding,
  japanFamilyStayInstitutionOptions,
  japanFamilyStayJointCourseDecision,
  japanFamilyStayJoining,
  japanFamilyStayNeedsInstitutionReconfirmation,
  japanFamilyStayOldIntern,
  japanFamilyStayPendingOn,
  japanFamilyStayPendingWindow,
  japanFamilyStaySelected,
  japanFamilyStaySponsorDate,
  japanFamilyStaySponsorFields,
  japanFamilyStaySponsorOn,
  japanFamilyStayStudentCriteria,
  japanPrStatusValid,
  japanRevocationAnswersAsOf,
  japanRevocationEvidenceDay,
  japanRevocationEvidenceKeys,
  japanRevocationExclusion,
  japanTalentHistoricalDate,
  japanTripAnswerFields,
  nextCounterFilingDay,
  sameJapanTrip,
  shareJapanTripAnswers,
  type JpTrip,
} from '@uk-immigration/engine/japan';
import {
  japan2026_11,
  japanFull2026_11,
  japanRevocation2027_04,
} from '@uk-immigration/policy-data/japan';
import { en as jpEn, zhCN as jpZh } from '../i18n/countries/japan';
import { machineEn, machineZh } from '../i18n/machine';
import { MAX_DATE, validDate } from './dates';
import {
  activeJapanAnswers,
  changedJapanAnswer,
  clearUnconfirmedJapanDeclaration,
  createJapanDraft,
  datedJapanAnswers,
  hasJapanResidenceRoute,
  invalidJapanFactStep,
  japanAssessmentItineraries,
  japanCovidHistoryRows,
  japanCovidTrips,
  japanDepartureStatus,
  japanScopes,
  japanStepErrors,
  japanSteps,
  keepJapanRemovedAnswers,
  ordinaryAnswersForDate,
  ordinaryFilingDays,
  residenceFilingDay,
  restoreJapanDraft,
  scopedJapanDraft,
  shareJapanAnswers,
  withJapanFilingDate,
  withoutHiddenJapanCovidAnswer,
  type JapanDraft,
  type JapanScope,
} from './japan-draft';
import {
  basicFields,
  familyStayDecisionField,
  familyStayInstitutionField,
  familyStayIntendedField,
  familyStayJoiningField,
  familyStayOldInternField,
  familyStayPendingField,
  familyStaySimultaneousCoeField,
  familyStaySponsorField,
  hiddenJapanPrAnswer,
  japanOptionLabel,
  natRouteFields,
  natSections,
  prFilingSections,
  prRouteFields,
  prStatusSections,
  travelRouteFields,
  tripList,
  type JapanField,
} from './japan-fields';
import { japanRuleSets } from './japan-rule-sets';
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
  type SectionView,
} from './machine';
import { sourceView, uniqueSources } from './source-link';

const dictionaries = {
  'zh-CN': { ...jpZh, ...machineZh },
  en: { ...jpEn, ...machineEn },
};
type Key = keyof (typeof dictionaries)['zh-CN'];
const say = (key: string, locale: Locale) => dictionaries[locale][key as Key];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// ---------- Results ----------

/** Amounts grouped as the result page shows them. */
export function formatCheckAmounts(
  id: string,
  text: string,
  formatter: Intl.NumberFormat,
) {
  const group = (amount: string) => formatter.format(Number(amount));
  // The pension check labels three slash-separated amounts with one currency:
  // the number on each side of a " / ". No lookbehind, which JavaScriptCore
  // before iOS 16.4 cannot parse.
  if (id === 'jp.pr.projected-pension') {
    const parts = text.split(' / ');
    const last = parts.length - 1;
    return parts
      .map((part, i) =>
        last === 0
          ? part
          : part.replace(
              i === 0 ? /\d+$/ : i === last ? /^\d+/ : /^\d+|\d+$/g,
              group,
            ),
      )
      .join(' / ');
  }
  return text.replace(/\b(?:JPY|CNY) \d+(?:–\d+)?/g, (amounts) =>
    amounts.replace(/\d+/g, group),
  );
}

/** A dated fact the questionnaire must correct before any assessment. */
export function japanFactCorrection(
  draft: JapanDraft,
  locale: Locale,
  today: string,
) {
  const invalid = invalidJapanFactStep(draft, today);
  if (invalid)
    return {
      reason: invalid.reason,
      message: say(invalid.message, locale).replace(
        '{step}',
        say(invalid.title, locale),
      ),
    };
}

// The answers assessed, the trip records read with them and the result as
// the result page shows it: hypothetical filing and return dates noted,
// amounts grouped and a deemed departure still to confirm explained.
function assess(draft: JapanDraft, locale: Locale, today: string) {
  const active = clearUnconfirmedJapanDeclaration(
    activeJapanAnswers(draft),
    today,
  );
  const confirmed = {
    ...active,
    trips: japanCovidTrips(active, 'assessment', today),
  };
  const shortCircuit = japanFactCorrection(confirmed, locale, today);
  if (shortCircuit) {
    const result: CountryResult = {
      policyAsOf: japanFull2026_11.asOf,
      columns: [],
      shortCircuit,
    };
    return { confirmed, result };
  }
  const deemed = confirmed.reentry.find((route) => route.route === 'deemed');
  const departure = deemed && japanDepartureStatus(confirmed, deemed, today);
  const itineraries = japanAssessmentItineraries(confirmed, today);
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
        say('jp.result.hypotheticalFiling', locale).replace(
          '{date}',
          confirmed.applicationDate,
        );
    if (trip?.returnOn && isJapanReturnComparison(trip))
      pathway.summary +=
        ' ' +
        say('jp.result.hypotheticalReturn', locale).replace(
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
        say(departure.hint, locale).replace(
          '{date}',
          deemedJourney.departureOn,
        ),
      ].join(' ');
  }
  return { confirmed, itineraries, result: result as CountryResult };
}

/** The result the web shows; the town game shows its own through it too. */
export const japanResult = (
  draft: JapanDraft,
  locale: Locale,
  today: string,
): CountryResult => assess(draft, locale, today).result;

/** Notes on the 2027 column for the pathways it shows. */
export function japanResultNotices(result?: CountryResult) {
  const reform = result?.columns.find(
    ({ id }) => id === japanRevocation2027_04.ruleSetId,
  );
  return reform
    ? [
        ...(reform.pathways.some(({ id }) => id.startsWith('jp.pr.'))
          ? ['jp.result.reformNotice' as const]
          : []),
        ...(reform.pathways.some(({ id }) => id === 'jp.family-stay')
          ? ['jp.result.familyStayReformNotice' as const]
          : []),
      ]
    : [];
}

// Structural barriers to writing a date back: the route does not apply, the
// prerequisite status is missing or lost, or a statutory requirement on the
// applicant's conduct fails. Preparation (documents, fees, guarantor,
// language, income, payments, the longest period of stay) does not block.
//
// Permanent residence (Immigration Control Act art. 22, SRC-110/SRC-441;
// guideline SRC-114): status of residence held when filing (art. 20(6), 22,
// 22-2) and good conduct (art. 22(2)(i)) on every route; the route's own
// basis (family relationship, birth acquisition, Long-Term Resident status,
// refugee or international protection, highly skilled points, J-Skip,
// recognised plan, zone or contribution); and, on every route but birth
// acquisition, a specified special permission (SRC-114 section 3 note 5):
// it excludes the special routes, and the others need the general route's
// years of stay after it.
const prBlockers = ['jp.pr.lawful-filing-status', 'jp.pr.good-conduct'];
const prRouteBlockers: Record<string, string[]> = {
  spouse: ['jp.pr.qualifying-family'],
  child: ['jp.pr.qualifying-family'],
  'child-birth': ['jp.pr.birth-acquisition'],
  teijusha: ['jp.pr.long-term-resident'],
  refugee: ['jp.pr.recognised-protection'],
  'international-protection': ['jp.pr.international-protection'],
  hsp70: ['jp.pr.hsp-current-points', 'jp.pr.hsp-history'],
  hsp80: ['jp.pr.hsp-current-points', 'jp.pr.hsp-history'],
  'j-skip': ['jp.pr.j-skip-current', 'jp.pr.j-skip-history'],
  'regional-regeneration': ['jp.pr.regional-regeneration'],
  'structural-zone': ['jp.pr.structural-zone'],
  'japan-contribution': ['jp.pr.recognised-contribution'],
};
// Naturalisation (Nationality Act art. 5–7, SRC-111): a foreign applicant
// with lawful domicile, age and capacity, good conduct and the
// constitutional condition (art. 5(1)(ii), (iii), (vi)); a spouse route
// relaxes age and capacity and rests on marriage to a Japanese national.
const natBlockers: Record<string, string[]> = {
  general: [
    'jp.nat.foreign-national',
    'jp.nat.lawful-domicile',
    'jp.nat.age-and-capacity',
    'jp.nat.good-conduct',
    'jp.nat.constitutional-condition',
  ],
  spouse: [
    'jp.nat.foreign-national',
    'jp.nat.lawful-domicile',
    'jp.nat.good-conduct',
    'jp.nat.constitutional-condition',
    'jp.nat.spouse-article-7',
  ],
};

/** The checks that can block writing back a date of this pathway. */
export function japanBlockers(pathway: string): string[] {
  const [, group, route] = pathway.split('.');
  if (group === 'pr' && route !== 'retention')
    return [
      ...prBlockers,
      ...(prRouteBlockers[route] ?? []),
      ...(route === 'child-birth' ? [] : ['jp.pr.special-permission']),
    ];
  if (group === 'nat') return natBlockers[route] ?? [];
  return [];
}

// The barriers on a date: the pathway's route assessed again with that day
// as the filing date, which the engine moves to the next day the counter
// opens. Answers given for another filing day are unknown on it. Any day,
// the evidence day included, reads the current status as renewed: its
// expiry is preparation, not a lost status.
function blockersOn(
  confirmed: JapanDraft,
  itineraries: ReturnType<typeof japanAssessmentItineraries>,
  locale: Locale,
  pathway: string,
  date: string,
) {
  const ids = japanBlockers(pathway);
  if (!ids.length) return [];
  const [, group, route] = pathway.split('.');
  const pr = confirmed.permanentResidence;
  const nat = confirmed.naturalisation;
  const natRoutes =
    group === 'nat' ? nat.routes.filter((r) => r.route === route) : [];
  const evidenceOn =
    confirmed.residenceEvidenceOn ??
    confirmed.applicationDate ??
    confirmed.simulationDate;
  const next = nextCounterFilingDay(date);
  const filingDay = next.open ? next.date : date;
  const onEvidenceDay = filingDay === evidenceOn;
  const status = pr.evidence.status;
  const evidence = status
    ? { ...pr.evidence, status: { ...status, expiresOn: undefined } }
    : pr.evidence;
  // Being in Japan that day is arranged for the filing: only a status of
  // residence not held, or a lawful domicile answered as not held on the
  // evidence day, blocks it.
  const noStatus =
    japanPrStatusValid(
      (onEvidenceDay ? evidence : clearJapanPrFilingEvidence(evidence)).status,
      filingDay,
    ) === false;
  const noDomicile = onEvidenceDay && nat.evidence.lawfulDomicile === false;
  // An applicant under the home country's age of majority on the evidence
  // day (no higher than Japan's age when not given, art. 5(1)(ii)) may have
  // capacity on another day. The birthday that year is compared as text.
  const majority =
    (natRoutes[0]?.route === 'general'
      ? natRoutes[0].homeMajorityAge
      : undefined) ?? japan2026_11.values.naturalisationAge.value;
  const birth = confirmed.dateOfBirth;
  const minor =
    !!birth &&
    evidenceOn < `${Number(birth.slice(0, 4)) + majority}${birth.slice(4)}`;
  const assessed = evaluateJapanFull(
    {
      ...confirmed,
      locale,
      applicationDate: date,
      residenceEvidenceOn: evidenceOn,
      permanentResidence: {
        routes:
          group === 'pr' ? pr.routes.filter((r) => r.route === route) : [],
        evidence,
      },
      naturalisation: {
        routes: natRoutes,
        evidence:
          !onEvidenceDay && minor && nat.evidence.capacityUnderHomeLaw === false
            ? { ...nat.evidence, capacityUnderHomeLaw: undefined }
            : nat.evidence,
      },
    },
    itineraries,
    { currentLawOnly: true },
  );
  return (
    assessed.columns[0]?.pathways.find(({ id }) => id === pathway)?.checks ?? []
  )
    .filter(
      (check) =>
        ids.includes(check.id) &&
        check.status === 'NOT_MET' &&
        (check.id !== 'jp.pr.lawful-filing-status' || noStatus) &&
        (check.id !== 'jp.nat.lawful-domicile' || noDomicile),
    )
    .map(({ id }) => id);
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

// What a date means. A route that does not apply has none. A travel date is
// shown only. A filing date is one on which every assessed condition is
// met. Without one, as in Canada, the date the residence requirements alone
// are met is given even when other conditions are open, and written back
// unless a structural barrier stands on that day.
function datesOf(
  pathway: CountryPathway,
  locale: Locale,
  blockedOn: (pathway: string, date: string) => string[],
): DateView[] {
  const travel = pathway.travelDate;
  if (pathway.status === 'NOT_APPLICABLE' || travel === null) return [];
  if (travel)
    return travel.date
      ? [
          {
            type: 'travel',
            date: travel.date,
            label: say(`country.${travel.kind}`, locale),
            writeBack: false,
            blockedBy: [],
          },
        ]
      : [];
  if (pathway.earliestDate)
    return [
      {
        type: 'filing',
        date: pathway.earliestDate,
        label: say('result.earliest', locale),
        writeBack: true,
        blockedBy: [],
      },
    ];
  if (!pathway.timeEarliestDate) return [];
  const blockedBy = blockedOn(pathway.id, pathway.timeEarliestDate);
  return [
    {
      type: 'timeOnly',
      date: pathway.timeEarliestDate,
      label: say('country.timeDate', locale),
      writeBack: !blockedBy.length,
      blockedBy,
    },
  ];
}

function pathwayView(
  pathway: CountryPathway,
  locale: Locale,
  blockedOn: (pathway: string, date: string) => string[],
): PathwayView {
  return {
    id: pathway.id,
    title: pathway.title,
    status: pathway.status,
    ...(pathway.summary && { summary: pathway.summary }),
    assumptions: pathway.assumptions,
    notChecked: pathway.notChecked ?? [],
    pendingDetails: pathway.pendingDetails ?? [],
    ...(pathway.timeStatus &&
      pathway.timeStatus !== pathway.status && {
        timeStatus: pathway.timeStatus,
      }),
    dates: datesOf(pathway, locale, blockedOn),
    checks: pathway.checks.map(checkView),
    ...(pathway.decidedBy && { decidedBy: pathway.decidedBy }),
  };
}

const inScope = (draft: JapanDraft, id: string) =>
  !draft.scope || draft.scope.some((scope) => id.startsWith(`${scope}.`));

function run(draft: JapanDraft, locale: Locale, today: string): MachineResult {
  const { confirmed, itineraries, result } = assess(
    scopedJapanDraft(draft),
    locale,
    today,
  );
  const short = result.shortCircuit;
  if (short || !itineraries)
    return {
      policyAsOf: result.policyAsOf,
      // A correction to the questionnaire, not a legal outcome.
      ...(short && { shortCircuit: { ...short, sources: [] } }),
      columns: [],
      resultNotes: [],
    };
  // A scoped draft shows its own pathways in both columns.
  const columns = result.columns
    .map((column) => ({
      ...column,
      pathways: column.pathways.filter(({ id }) => inScope(draft, id)),
    }))
    .filter((column) => !draft.scope || column.pathways.length);
  // Both columns assess the same filing, so a day is checked once.
  const blockers = new Map<string, string[]>();
  const blockedOn = (pathway: string, date: string) => {
    const key = `${pathway} ${date}`;
    if (!blockers.has(key))
      blockers.set(
        key,
        blockersOn(confirmed, itineraries, locale, pathway, date),
      );
    return blockers.get(key)!;
  };
  return {
    policyAsOf: result.policyAsOf,
    columns: columns.map((column) => ({
      id: column.id,
      title: column.title,
      ruleSet: ruleSetView(japanRuleSets.find(({ id }) => id === column.id)!),
      pathways: column.pathways.map((pathway) =>
        pathwayView(pathway, locale, blockedOn),
      ),
    })),
    resultNotes: japanResultNotices({ ...result, columns }).map((key) =>
      say(key, locale),
    ),
    ...(result.renewedCards && { renewedCards: result.renewedCards }),
  };
}

// ---------- Questions ----------

type Value = Extract<EditAction, { type: 'set' }>['value'];
type Answers = Record<string, unknown>;
type Route = JapanDraft['reentry'][number];

// What each question does with an edit. A handler returns undefined for a
// value it cannot take, which leaves the draft unchanged.
interface Handlers {
  set?(value: Value): JapanDraft | undefined;
  add?(): JapanDraft;
  remove?(): JapanDraft;
  none?(none: boolean): JapanDraft | undefined;
}

type Change = (
  name: string,
  value: unknown,
  row?: { index: number; field: string },
) => JapanDraft;

// The questions of a group of fields: their answers, the answers shown in
// their place (the trip records read together) and where an edit goes.
interface Fields {
  values: object;
  displayValues?: object;
  prefix: string;
  covidHistoryRows?: boolean[];
  showCovidReentry?: boolean;
  change: Change;
}

function updateAnswer<T extends object>(
  record: T,
  name: string,
  value: unknown,
): T {
  const next = { ...record, [name]: value };
  if (value === undefined) delete (next as Answers)[name];
  return next;
}

// A return set for today can still be a plan. Only a past entry is evidence by itself.
function recordedReturnOn(
  date: string | undefined,
  draft: JapanDraft,
  today: string,
) {
  return date && date < today && date <= draft.simulationDate
    ? date
    : undefined;
}

function editTravelField(
  draft: JapanDraft,
  route: Route,
  key: string,
  value: unknown,
  displayed: Route,
  today: string,
) {
  const next = updateAnswer(route, key, value);
  if (key === 'returnOn') {
    next.recordedReturnOn = recordedReturnOn(next.returnOn, draft, today);
    delete next.hypotheticalReturn;
  }
  const departureChanged =
    key === 'departureOn' && changedJapanAnswer(route.departureOn, value);
  if (
    departureChanged ||
    ((key === 'returnOn' || key === 'newLandingOn') &&
      changedJapanAnswer(displayed[key], value))
  ) {
    if (
      key !== 'returnOn' &&
      route.comparisonHistoryReturnOn !== undefined &&
      next.returnOn
    )
      next.hypotheticalReturn = true;
    delete next.comparisonHistoryReturnOn;
  }
  if (departureChanged) {
    delete next.timelyRenewalPending;
    delete next.specialPermanentResident;
    // A comparison's hidden return fact belongs to the original departure.
    if (route.recordedReturnOn !== route.returnOn) delete next.recordedReturnOn;
  }
  if (route.route === 'ordinary' && next.route === 'ordinary') {
    const days = ordinaryFilingDays(draft, next);
    if (key === 'lawfulStatus')
      return {
        ...next,
        lawfulStatusOn: value === undefined ? undefined : days?.statusDate,
      };
    if (key === 'inJapanWhenApplying' || key === 'excludedStatusOrDetention')
      return { ...next, filingEvidenceOn: days?.date };
    if (departureChanged) {
      delete next.previouslyUsedSingleEntry;
      delete next.passportOrApprovedAlternative;
      delete next.residentCardOrCertificate;
    }
    return ordinaryAnswersForDate(draft, next, draft, route);
  }
  if (next.route === 'refugee-travel-document' && departureChanged) {
    delete next.refugeeRecognition;
    delete next.hasJapaneseTravelDocument;
  }
  if (next.route !== 'deemed') return next;
  if (
    key === 'departureOn' &&
    !route.departureOn &&
    next.alreadyDeparted === undefined
  )
    next.alreadyDeparted = null;
  if (key === 'alreadyDeparted' && value === undefined)
    next.alreadyDeparted = null;
  if (departureChanged) {
    delete next.lawfulStatus;
    delete next.temporaryVisitor;
    delete next.passportValid;
    delete next.formalPermitRequired;
    delete next.residentCardOrCertificate;
    next.alreadyDeparted = null;
  }
  if (
    departureChanged ||
    (key === 'alreadyDeparted' &&
      changedJapanAnswer(route.alreadyDeparted, value) &&
      value === false)
  ) {
    delete next.declaredIntentAtDeparture;
    delete next.declarationForDepartureOn;
  }
  if (key === 'declaredIntentAtDeparture') {
    if (value !== undefined) next.alreadyDeparted = true;
    next.declarationForDepartureOn =
      value === undefined ? undefined : next.departureOn;
  }
  return next;
}

type RouteGroup = 'pr' | 'nat' | 'travel';
const routeGroups = ['pr', 'nat', 'travel'] as const;
const routeFields = {
  pr: prRouteFields,
  nat: natRouteFields,
  travel: travelRouteFields,
} as Record<RouteGroup, Record<string, JapanField[]>>;

// Everything the questions of a draft read, and where its edits go. Each
// edit leaves the form as reading the saved draft back gives it, including
// the answers kept from a route no longer selected.
function context(
  stored: JapanDraft,
  locale: Locale,
  today: string,
  errors: Record<string, string>,
  handlers?: Map<string, Handlers>,
) {
  const draft = datedJapanAnswers(stored);
  const residence = hasJapanResidenceRoute(draft);
  const residenceDay = residence ? residenceFilingDay(draft) : undefined;
  const update = (patch: Partial<JapanDraft>): JapanDraft => ({
    ...stored,
    ...keepJapanRemovedAnswers(
      {
        ...draft,
        ...(residence && { residenceEvidenceOn: residenceDay }),
        ...patch,
      },
      today,
    ),
    completed: false,
  });
  const pr = draft.permanentResidence;
  const nat = draft.naturalisation;
  const active = activeJapanAnswers(draft);
  const { trips } = shareJapanTripAnswers(
    active.trips,
    active.reentry,
    draft.simulationDate,
  );
  // Routes show the answers the assessment and the step check read.
  const { reentry } = shareJapanTripAnswers(
    japanCovidTrips(active, 'assessment', today),
    active.reentry,
    draft.simulationDate,
  );
  const routes: Record<RouteGroup, { route: string }[]> = {
    pr: pr.routes,
    nat: nat.routes,
    travel: active.reentry,
  };
  const updateFamilyStay = (patch: NonNullable<JapanDraft['familyStay']>) =>
    update(
      datedJapanAnswers(
        { ...draft, familyStay: { ...draft.familyStay, ...patch } },
        draft,
      ),
    );
  // Required answers remain blank while a route is being edited. The step
  // check validates each selected route before the engine reads it.
  const saveTravel = (records: Pick<JapanDraft, 'trips' | 'reentry'>) => {
    const { trips, reentry } = activeJapanAnswers({ ...draft, ...records });
    return update({ trips: residence ? trips : records.trips, reentry });
  };
  const setRoutes = (
    group: RouteGroup,
    selected: { route: string }[],
    edited?: { route: string; field: string },
  ): JapanDraft => {
    if (group === 'pr')
      return update({
        permanentResidence: { ...pr, routes: selected as typeof pr.routes },
      });
    if (group === 'nat')
      return update({
        naturalisation: { ...nat, routes: selected as typeof nat.routes },
      });
    const next = selected as Route[];
    const travel = next.find((route) => route.route === edited?.route);
    // Older routes can match their trip by the landing date alone, so the
    // trip is found from the route as recorded before the edit.
    const before = active.reentry.find(
      (route) => route.route === edited?.route,
    );
    const edit = (trips: JapanDraft['trips']) =>
      edited && travel
        ? editJapanTripAnswer(trips, next, { travel, field: edited.field })
        : { trips, reentry: next };
    const records = edit(active.trips);
    // Trips left out of the assessment still take the route's edits, so a
    // cleared answer is not copied back to the route from the history.
    const historyTrips = residence ? records.trips : edit(draft.trips).trips;
    const [historyKey, travelKey] =
      japanTripAnswerFields.find(([, key]) => key === edited?.field) ?? [];
    const matched =
      before && travelKey
        ? historyTrips.filter((trip) => sameJapanTrip(trip, before))
        : [];
    // The shared answers are recorded for the trip. Records for it that
    // held the edited answer take the same edit, even when a new landing
    // date no longer matches the route to the trip. A left-out trip drops
    // the answer the edit replaced, as it does for a route still matching
    // it, so the route keeps the new answer.
    const previous = travelKey && before?.[travelKey];
    const answer = travelKey && travel?.[travelKey];
    const synced = <R extends object>(
      record: R,
      key: string | undefined,
      value: unknown,
    ) =>
      !key || previous === undefined || (record as Answers)[key] !== previous
        ? record
        : updateAnswer(record, key, value);
    return saveTravel({
      trips: historyTrips.map((trip) =>
        matched.includes(trip)
          ? synced(
              travelKey === 'newLandingOn'
                ? withoutHiddenJapanCovidAnswer(draft, trip)
                : trip,
              historyKey,
              residence ? answer : undefined,
            )
          : trip,
      ),
      reentry: records.reentry.map((route) =>
        matched.some((trip) => sameJapanTrip(trip, route))
          ? synced(route, travelKey, answer)
          : route,
      ),
    });
  };
  const stepErrors = new Map<number, Record<string, string>>();
  return {
    stored,
    draft,
    locale,
    today,
    errors,
    handlers,
    residence,
    residenceDay,
    active,
    trips,
    reentry,
    routes,
    update,
    updateFamilyStay,
    saveTravel,
    setRoutes,
    // The current check of a step, for questions shown while it fails.
    errorsOf(step: number) {
      if (!stepErrors.has(step))
        stepErrors.set(step, japanStepErrors(stored, step, today));
      return stepErrors.get(step)!;
    },
  };
}

type Context = ReturnType<typeof context>;

const option = (value: string, label: string, group?: string): Option => ({
  value,
  label,
  ...(group && { group }),
});
const blank = (value: Value) => value === null || value === '';
const stateOf = (value: unknown): AnswerState =>
  value === undefined || value === null || value === ''
    ? 'unanswered'
    : 'answered';
// A container is answered when a question it shows is.
const shownState = (children: Question[]): AnswerState =>
  children.some((child) => child.state !== 'unanswered')
    ? 'answered'
    : 'unanswered';

function handle(ctx: Context, id: string, handlers: Handlers) {
  ctx.handlers?.set(id, handlers);
}

function base(
  ctx: Context,
  id: string,
  label: string,
  required?: boolean,
  hint?: string,
) {
  const error = ctx.errors[id];
  return {
    id,
    label,
    ...(hint && { hint }),
    required: !!required,
    ...(error && { error: say(error, ctx.locale) }),
  };
}

const note = (id: string, text: string): Question => ({
  id,
  label: text,
  required: false,
  state: 'unanswered',
  type: 'note',
});

// A typed number: blank clears it, anything else must be a finite number.
function readNumber(value: Value) {
  if (blank(value) || (typeof value === 'string' && !value.trim()))
    return { value: undefined };
  const number = typeof value === 'string' ? Number(value) : value;
  return typeof number === 'number' && Number.isFinite(number)
    ? { value: number }
    : undefined;
}

const transitionOn = japanFull2026_11.values.longestPeriod.value.transitionOn;
const covid = japan2026_11.values.covidPrContinuity.value;

// Dates and numbers that can be answered with a stated alternative, the
// value an edit sends for it and the answer stored in the draft.
const alternatives: Partial<
  Record<JapanField['type'], { value: string; stored: unknown; label: string }>
> = {
  'status-date': { value: 'none', stored: 'none', label: 'jp.form.noneYet' },
  period: {
    value: 'indefinite',
    stored: 'indefinite',
    label: 'jp.form.indefinite',
  },
  notice: { value: 'unreported', stored: null, label: 'jp.form.noNotice' },
};

function fieldsQuestions(
  ctx: Context,
  fields: JapanField[],
  props: Fields,
): Question[] {
  return fields.flatMap((field) => fieldQuestion(ctx, field, props) ?? []);
}

// The questions of a group or row, and how an edit of one of them changes
// the record: a new reference date for a points snapshot starts it afresh,
// new trip dates or a new departure method clear the answers that depended
// on them, and a status other than Business Manager drops its evidence.
function nested(
  ctx: Context,
  parent: JapanField,
  fields: JapanField[],
  record: object,
  display: object | undefined,
  prefix: string,
  replace: (next: Answers, name: string) => JapanDraft,
  showCovidReentry?: boolean,
) {
  const shown = (display ?? record) as Answers;
  return fieldsQuestions(ctx, fields, {
    values: record,
    displayValues: display,
    prefix,
    showCovidReentry,
    change: (name, answer) => {
      const changed = changedJapanAnswer(shown[name], answer);
      const changedReference =
        (parent.name === 'current' || parent.name === 'historical') &&
        name === 'on' &&
        changed;
      let updated = updateAnswer(
        changedReference ? {} : (record as Answers),
        name,
        answer,
      );
      if (parent.name === 'trips' && changed) {
        if (name === 'returned' || name === 'departed' || name === 'departure')
          updated = updateAnswer(updated, 'reentryPermit', undefined);
        if (name === 'departed') {
          updated = updateAnswer(updated, 'departure', undefined);
          updated = updateAnswer(updated, 'renewalPending', undefined);
        }
        if (name === 'departed' || name === 'departure')
          updated = updateAnswer(
            updated,
            'specialPermanentResident',
            undefined,
          );
      }
      if (
        changed &&
        parent.name === 'status' &&
        name === 'kind' &&
        answer !== 'businessManager'
      )
        updated = updateAnswer(updated, 'businessManager', undefined);
      return replace(updated, name);
    },
  });
}

function fieldQuestion(
  ctx: Context,
  field: JapanField,
  props: Fields,
): Question | undefined {
  const text = (key: string) => say(key, ctx.locale);
  const id = props.prefix + '-' + field.name;
  const answers = (props.displayValues ?? props.values) as Answers;
  const entered = (props.values as Answers)[field.name];
  const value = answers[field.name];
  const covidGroup = field.name === 'covidReentry';
  const trip = answers as unknown as JpTrip;
  if (covidGroup && !props.showCovidReentry) return;
  if (field.name === 'reentryPermit' && answers.departure !== 'permit') return;
  if (
    field.label === 'specialAtDeparture' &&
    answers.departure !== 'deemed' &&
    !(props.showCovidReentry && japanCovidReentryNeedsSpecialStatus(trip))
  )
    return;
  if (hiddenJapanPrAnswer(field.name, answers)) return;
  // Status-specific evidence is relevant only for the Business Manager category.
  if (field.name === 'businessManager' && answers.kind !== 'businessManager')
    return;
  const set = (next: unknown) => props.change(field.name, next);
  const label = text(`jp.field.${field.label}`).replace('{date}', transitionOn);
  const hintKey =
    field.name === 'departure' && value === undefined
      ? 'departureEvidence'
      : field.hint;
  const hint =
    hintKey &&
    japanOptionLabel(text(`jp.form.${hintKey}`))
      .replace('{from}', covid.permitExpiryFrom)
      .replace(
        '{through}',
        hintKey === 'covidVisaDeadline'
          ? covid.visaApplicationThrough
          : covid.permitExpiryThrough,
      );
  if (field.type === 'group') {
    const covidEvidence = covidGroup
      ? japanCovidReentryEvidence(trip)
      : undefined;
    const record = covidGroup
      ? (covidEvidence ?? {})
      : ((entered ?? {}) as object);
    const children = nested(
      ctx,
      field,
      covidGroup && !japanCovidReentryReadsDates(covidEvidence?.visaReturn)
        ? field.fields.filter(({ name }) => name === 'visaReturn')
        : field.fields,
      record,
      covidGroup ? record : ((value ?? {}) as object),
      id,
      (next) => {
        if (!covidGroup)
          return set(Object.keys(next).length ? next : undefined);
        const evidence = next as NonNullable<JpTrip['covidReentry']>;
        return set(
          evidence.permitExpiredOn ||
            evidence.visaAppliedOn ||
            evidence.visaReturn
            ? {
                ...evidence,
                forDepartureOn: trip.departed,
                forReturnOn: trip.returned,
              }
            : undefined,
        );
      },
    );
    // No group has both a hint of its own and a required field.
    return {
      ...base(
        ctx,
        id,
        label,
        false,
        hint ||
          (field.fields.some((child) => child.required)
            ? text('jp.form.optionalGroup')
            : undefined),
      ),
      type: 'group',
      children,
      state: shownState(children),
    };
  }
  if (field.type === 'list') {
    const rows = (entered ?? []) as Answers[];
    const displayRows = (value ?? []) as Answers[];
    // Trips and excluded periods have no "no records": an empty list is none.
    const supportsUnknown = field.name !== 'trips' && field.name !== 'excluded';
    handle(ctx, id, {
      add: () => set([...rows, {}]),
      ...(supportsUnknown && {
        none: (none: boolean) =>
          rows.length ? undefined : set(none ? [] : undefined),
      }),
    });
    const children = rows.map((row, i): Question => {
      const rowId = `${id}-${i}`;
      handle(ctx, rowId, {
        remove: () =>
          set(
            supportsUnknown && rows.length === 1
              ? undefined
              : rows.filter((_, index) => index !== i),
          ),
      });
      const fields = nested(
        ctx,
        field,
        field.fields,
        row,
        displayRows[i],
        rowId,
        (next, name) =>
          props.change(
            field.name,
            rows.map((old, index) => (index === i ? next : old)),
            { index: i, field: name },
          ),
        props.covidHistoryRows?.[i],
      );
      return {
        ...base(ctx, rowId, `${label} ${i + 1}`),
        type: 'group',
        children: fields,
        state: shownState(fields),
      };
    });
    return {
      ...base(ctx, id, label),
      type: 'list',
      rows: children,
      canConfirmNone: supportsUnknown,
      state: rows.length
        ? 'answered'
        : supportsUnknown && Array.isArray(value)
          ? 'none'
          : 'unanswered',
    };
  }
  const question = base(ctx, id, label, field.required, hint);
  if (field.type === 'boolean' || field.type === 'choice') {
    const choices = field.type === 'choice' ? field.options : undefined;
    const shown =
      value === true
        ? 'yes'
        : value === false
          ? 'no'
          : value === undefined || value === null
            ? undefined
            : String(value);
    handle(ctx, id, {
      set: (next) =>
        blank(next)
          ? set(undefined)
          : !choices
            ? next === 'yes' || next === 'no'
              ? set(next === 'yes')
              : undefined
            : typeof next === 'string' && choices.some((item) => item === next)
              ? set(next)
              : undefined,
    });
    return {
      ...question,
      type: field.type,
      options: choices
        ? choices.map((item) =>
            option(item, japanOptionLabel(text(`jp.option.${item}`))),
          )
        : [option('yes', text('form.yes')), option('no', text('form.no'))],
      ...(shown && { value: shown }),
      state: stateOf(shown),
    };
  }
  const isNumber =
    field.type === 'number' ||
    field.type === 'integer' ||
    field.type === 'period';
  const alternative = alternatives[field.type];
  const chosen = !!alternative && alternative.stored === value;
  handle(ctx, id, {
    set: (next) => {
      if (alternative && next === alternative.value)
        return set(alternative.stored);
      if (next === null) return set(undefined);
      if (isNumber) {
        const read = readNumber(next);
        return read && set(read.value);
      }
      return typeof next === 'string'
        ? set(next.trim() || undefined)
        : undefined;
    },
  });
  // The second start date can repeat the first one.
  const copied =
    field.name === 'newStatusStart' && answers.statusStart
      ? String(answers.statusStart)
      : undefined;
  return {
    ...question,
    ...(isNumber
      ? {
          type: 'number' as const,
          integer: field.type !== 'number',
          min: 0,
          ...(typeof value === 'number' && { value }),
        }
      : {
          type: 'date' as const,
          max: MAX_DATE,
          ...(typeof value === 'string' && !chosen && value && { value }),
        }),
    ...(alternative && {
      alternative: {
        value: alternative.value,
        label: text(alternative.label),
        chosen,
      },
    }),
    ...(copied && {
      copy: { label: text('jp.form.sameStart'), value: copied },
    }),
    state: chosen ? 'answered' : stateOf(value),
  };
}

// ---------- Steps and sections ----------

interface Section {
  view: SectionView;
  questions: () => Question[];
}

const untitled = (id: string, questions: () => Question[]): Section => ({
  view: { id, collapsible: false },
  questions,
});

const routeOption = (group: RouteGroup, route: string) => `${group}-${route}`;

// Which routes to assess: in a scoped draft only those of the scope, without
// re-entry and family stay.
function routesQuestion(ctx: Context): Question {
  const { draft } = ctx;
  const text = (key: string) => say(key, ctx.locale);
  const scope = draft.scope;
  const groups = routeGroups.filter(
    (group) =>
      !scope ||
      (group !== 'travel' && scope.includes(`jp.${group}` as JapanScope)),
  );
  const familyStay = !scope && japanFamilyStaySelected(draft);
  const options = [
    ...groups.flatMap((group) =>
      Object.keys(routeFields[group]).map((route) =>
        option(
          routeOption(group, route),
          text(`jp.${group}.${route}`),
          text(`jp.form.${group}`),
        ),
      ),
    ),
    ...(scope
      ? []
      : [
          option(
            'family-stay',
            text('jp.field.familyStaySelected'),
            text('jp.form.familyStay'),
          ),
        ]),
  ];
  const value = [
    ...groups.flatMap((group) =>
      ctx.routes[group].map(({ route }) => routeOption(group, route)),
    ),
    ...(familyStay ? ['family-stay'] : []),
  ];
  // One route at a time, as the boxes are ticked.
  const toggle = (item: string, checked: boolean) => {
    if (item === 'family-stay')
      return ctx.updateFamilyStay({ selected: checked });
    const group = routeGroups.find((name) => item.startsWith(`${name}-`))!;
    const route = item.slice(group.length + 1);
    const routes = ctx.routes[group];
    const added =
      route === 'deemed' ? { route, alreadyDeparted: null } : { route };
    return ctx.setRoutes(
      group,
      checked
        ? [...routes, added]
        : routes.filter((selected) => selected.route !== route),
    );
  };
  handle(ctx, 'jp-routes', {
    set: (next) => {
      const wanted =
        next === null ? [] : Array.isArray(next) ? next : undefined;
      if (
        !wanted ||
        new Set(wanted).size !== wanted.length ||
        wanted.some((item) => !options.some((choice) => choice.value === item))
      )
        return undefined;
      const removed = value.filter((item) => !wanted.includes(item));
      const added = wanted.filter((item) => !value.includes(item));
      if (!removed.length && !added.length) return ctx.stored;
      const toggled = removed.length
        ? toggle(removed[0], false)
        : toggle(added[0], true);
      return removed.length + added.length > 1
        ? applyEdit(
            toggled,
            { type: 'set', id: 'jp-routes', value: wanted },
            ctx.today,
          )
        : toggled;
    },
  });
  return {
    ...base(ctx, 'jp-routes', text('jp.form.scope'), true),
    type: 'multiChoice',
    options,
    value,
    compact: true,
    state: value.length ? 'answered' : 'unanswered',
  };
}

function scenarioQuestions(ctx: Context): Question[] {
  const { draft, today } = ctx;
  return [
    ...fieldsQuestions(ctx, basicFields(ctx.residence), {
      values: draft,
      prefix: 'jp',
      change: (key, value) => {
        if (key === 'applicationDate' || key === 'simulationDate') {
          const dates = {
            ...draft,
            [key]: value ?? (key === 'simulationDate' ? '' : undefined),
          };
          return ctx.update(
            withJapanFilingDate(
              draft,
              dates.applicationDate,
              dates.simulationDate,
              today,
            ),
          );
        }
        return ctx.update({
          [key]: value ?? (key === 'stayStart' ? '' : undefined),
        });
      },
    }),
    routesQuestion(ctx),
  ];
}

// The sponsor's status for a dependent, with the dates and transitional
// questions that decide which rules read it.
function familyStayQuestions(ctx: Context): Question[] {
  const { draft } = ctx;
  const text = (key: string) => say(key, ctx.locale);
  const sponsorFields = japanFamilyStaySponsorFields(draft)!;
  const window = japanFamilyStayPendingWindow(draft);
  const filingDay = draft.applicationDate ?? draft.simulationDate;
  const sponsorDay = japanFamilyStaySponsorDate(draft);
  const sponsor = japanFamilyStaySponsorOn(draft);
  const recordedDay = draft.familyStay?.[sponsorFields.on];
  const simultaneous = sponsorFields.status === 'intendedStatus';
  const jointCourseDecision = japanFamilyStayJointCourseDecision(draft);
  type FamilyStay = NonNullable<JapanDraft['familyStay']>;
  const one = (
    field: JapanField,
    values: object,
    change: (value: unknown) => JapanDraft,
  ) =>
    fieldsQuestions(ctx, [field], {
      values,
      prefix: 'jp-family-stay',
      change: (_, value) => change(value),
    });
  const decision = japanFamilyStayAsksDecision(draft)
    ? one(
        window
          ? familyStayDecisionField
          : {
              ...familyStayDecisionField,
              hint: 'familyStayCourseDecisionHint',
            },
        { decisionOn: japanFamilyStayDecisionOn(draft) },
        (value) =>
          ctx.updateFamilyStay({
            decisionOn: value as string | undefined,
            decisionForFilingOn: filingDay,
          }),
      )
    : [];
  return [
    ...one(
      familyStaySimultaneousCoeField,
      { simultaneousCoe: draft.familyStay?.simultaneousCoe },
      (value) =>
        ctx.updateFamilyStay({ simultaneousCoe: value as boolean | undefined }),
    ),
    ...(window
      ? [
          note(
            'jp-family-stay-pendingDates-note',
            text('jp.form.familyStayPendingDates')
              .replace('{filing}', window.applicationDate)
              .replace('{simulation}', window.simulationDate),
          ),
          ...one(
            familyStayPendingField,
            { pending: japanFamilyStayPendingOn(draft) },
            (value) =>
              ctx.updateFamilyStay({
                pending: value as boolean | undefined,
                pendingOn:
                  value === undefined ? undefined : window.simulationDate,
                pendingForFilingOn:
                  value === undefined ? undefined : window.applicationDate,
              }),
          ),
          ...decision,
        ]
      : []),
    ...(japanFamilyStayAsksOldIntern(draft)
      ? one(
          familyStayOldInternField,
          { oldInternChange: japanFamilyStayOldIntern(draft) },
          (value) =>
            ctx.updateFamilyStay({
              oldInternChange: value as boolean | undefined,
              oldInternForFilingOn: filingDay,
            }),
        )
      : []),
    note(
      'jp-family-stay-sponsorDate-note',
      text(
        simultaneous
          ? 'jp.form.familyStayIntendedDate'
          : 'jp.form.familyStaySponsorDate',
      ).replace('{date}', sponsorDay || text('jp.form.unknown')),
    ),
    ...(draft.familyStay?.[sponsorFields.status] !== undefined &&
    recordedDay &&
    sponsor === undefined
      ? [
          note(
            'jp-family-stay-recheck-note',
            text('jp.form.familyStaySponsorRecheck').replace(
              '{date}',
              recordedDay,
            ),
          ),
        ]
      : []),
    ...one(
      simultaneous ? familyStayIntendedField : familyStaySponsorField,
      { [sponsorFields.status]: sponsor },
      (value) =>
        ctx.updateFamilyStay({
          [sponsorFields.status]: value as FamilyStay['sponsorStatus'],
          [sponsorFields.on]:
            value !== undefined && validDate(sponsorDay)
              ? sponsorDay
              : undefined,
        }),
    ),
    ...(window ? [] : decision),
    ...(jointCourseDecision
      ? [
          note(
            'jp-family-stay-jointCourse-note',
            text('jp.form.familyStayJointCourseDate').replace(
              '{date}',
              jointCourseDecision,
            ),
          ),
        ]
      : []),
    ...(japanFamilyStayAsksInstitution(draft)
      ? one(
          {
            ...familyStayInstitutionField,
            options: japanFamilyStayInstitutionOptions(draft),
            hint: japanFamilyStayNeedsInstitutionReconfirmation(draft)
              ? 'familyStayInstitutionReconfirm'
              : japanFamilyStayStudentCriteria(draft)?.historical
                ? 'familyStayHistoricalInstitutionHint'
                : 'familyStayInstitutionHint',
          },
          { studentInstitution: japanFamilyStayInstitution(draft) },
          (value) => {
            const institution = value as FamilyStay['studentInstitution'];
            return ctx.updateFamilyStay({
              studentInstitution: institution,
              studentInstitutionOn: sponsorDay,
              studentInstitutionForIntended: simultaneous,
              studentInstitutionCriteriaOn:
                japanFamilyStayInstitutionCriteriaBinding(draft, institution),
            });
          },
        )
      : []),
    ...(japanFamilyStayAsksJoining(draft)
      ? one(
          familyStayJoiningField,
          { joiningFromAbroad: japanFamilyStayJoining(draft) },
          (value) =>
            ctx.updateFamilyStay({
              joiningFromAbroad: value as boolean | undefined,
              joiningForFilingOn: filingDay,
            }),
        )
      : []),
  ];
}

function historyQuestions(ctx: Context): Question[] {
  const { draft, active, today } = ctx;
  const text = (key: string) => say(key, ctx.locale);
  const reentryOnly = draft.tripsForReentryOnly;
  // A single box: clearing it unticks it and keeps the question shown.
  if (reentryOnly !== undefined)
    handle(ctx, 'jp-tripsForReentryOnly', {
      set: (next) =>
        next === null
          ? ctx.update({ tripsForReentryOnly: false })
          : Array.isArray(next) && next.every((item) => item === 'yes')
            ? ctx.update({ tripsForReentryOnly: next.length > 0 })
            : undefined,
    });
  return [
    note('jp-history-note', text('jp.form.history')),
    // A comparison without trips keeps them for re-entry only.
    ...(reentryOnly === undefined
      ? []
      : [
          {
            ...base(
              ctx,
              'jp-tripsForReentryOnly',
              text('jp.form.reentryOnlyHistory'),
            ),
            type: 'multiChoice' as const,
            options: [option('yes', text('jp.form.reentryOnlyHistory'))],
            value: reentryOnly ? ['yes'] : [],
            state: 'answered' as const,
          },
        ]),
    ...fieldsQuestions(ctx, [tripList], {
      values: { trips: active.trips },
      displayValues: { trips: ctx.trips },
      prefix: 'jp',
      covidHistoryRows: japanCovidHistoryRows(active, today),
      change: (_, value, row) => {
        const next = value as JapanDraft['trips'];
        if (row?.field === 'returned') {
          const trip = next[row.index];
          next[row.index] = {
            ...trip,
            recordedReturnOn: recordedReturnOn(trip.returned, draft, today),
          };
        }
        if (row?.field === 'newLandingOn')
          next[row.index] = withoutHiddenJapanCovidAnswer(
            draft,
            next[row.index],
          );
        return ctx.saveTravel(
          row
            ? editJapanTripAnswer(next, active.reentry, {
                history: next[row.index],
                field: row.field,
              })
            : { trips: next, reentry: active.reentry },
        );
      },
    }),
  ];
}

function routeSections(ctx: Context, group: RouteGroup): Section[] {
  const { draft, today, residenceDay } = ctx;
  const text = (key: string) => say(key, ctx.locale);
  return ctx.routes[group].map((route, index) => ({
    view: {
      id: routeOption(group, route.route),
      title: text(`jp.${group}.${route.route}`),
      collapsible: false,
    },
    questions: () => {
      const prefix = `jp-${group}-${route.route}`;
      const fields = routeFields[group][route.route];
      const ordinaryDays =
        route.route === 'ordinary'
          ? ordinaryFilingDays(draft, route as Route & { route: 'ordinary' })
          : undefined;
      const departure =
        route.route === 'deemed'
          ? japanDepartureStatus(draft, route as Route, today)
          : undefined;
      const questions: Question[] = [];
      if (
        residenceDay &&
        (route.route === 'hsp70' ||
          route.route === 'hsp80' ||
          route.route === 'j-skip')
      )
        questions.push(
          note(
            `${prefix}-talent-note`,
            text('jp.form.talent')
              .replace('{date}', residenceDay)
              .replace(
                '{past}',
                japanTalentHistoricalDate(route.route, residenceDay),
              ),
          ),
        );
      if (ordinaryDays)
        questions.push(
          note(
            `${prefix}-filingDay-note`,
            text(
              ordinaryDays.held
                ? 'jp.form.ordinaryHeldDay'
                : 'jp.form.ordinaryFilingDay',
            ).replace(
              '{date}',
              (ordinaryDays.held
                ? ordinaryDays.statusDate
                : ordinaryDays.date) ?? text('jp.form.unknown'),
            ),
          ),
        );
      if (fields.length)
        questions.push(
          ...fieldsQuestions(
            ctx,
            fields.filter(
              (field) =>
                (field.name !== 'alreadyDeparted' ||
                  departure?.askIfDeparted ||
                  ctx.errorsOf(6)['jp-travel-deemed-departureOn'] ===
                    'jp.error.futureFact') &&
                (field.name !== 'declaredIntentAtDeparture' ||
                  departure?.departed),
            ),
            {
              values: route,
              displayValues: group === 'travel' ? ctx.reentry[index] : route,
              prefix,
              change: (key, value) =>
                ctx.setRoutes(
                  group,
                  ctx.routes[group].map((r) => {
                    if (r.route !== route.route) return r;
                    if (
                      r.route === 'ordinary' ||
                      r.route === 'deemed' ||
                      r.route === 'refugee-travel-document'
                    )
                      return editTravelField(
                        draft,
                        r as Route,
                        key,
                        value,
                        ctx.reentry[index],
                        today,
                      );
                    return updateAnswer(r, key, value);
                  }),
                  { route: route.route, field: key },
                ),
            },
          ),
        );
      else
        questions.push(note(`${prefix}-noExtra-note`, text('jp.form.noExtra')));
      if (departure?.date && !departure.departed)
        questions.push(
          note(
            `${prefix}-departure-note`,
            text(departure.hint).replace('{date}', departure.date),
          ),
        );
      return questions;
    },
  }));
}

function evidenceSections(
  ctx: Context,
  sections: Record<string, JapanField[]>,
  group: 'pr' | 'nat',
  step: number,
): Section[] {
  const { draft } = ctx;
  const text = (key: string) => say(key, ctx.locale);
  const pr = draft.permanentResidence;
  const nat = draft.naturalisation;
  const activePrEvidence = ctx.active.permanentResidence.evidence;
  // Reform answers that do not cover the second column on the chosen dates.
  const assessedReformAnswers =
    step === 3 && !japanRevocationExclusion(activePrEvidence)
      ? japanRevocationAnswersAsOf(activePrEvidence, draft)
      : activePrEvidence;
  return Object.entries(sections).map(([section, fields]) => {
    const uncovered =
      group === 'pr' &&
      japanRevocationEvidenceKeys.some(
        (key) =>
          activePrEvidence[key] !== assessedReformAnswers[key] &&
          fields.some((field) => field.name === key),
      );
    return {
      view: {
        id: section,
        title: text(`jp.form.${section}`),
        ...(uncovered && { hint: text('jp.form.revocationEvidenceUncovered') }),
        collapsible: true,
      },
      questions: () =>
        fieldsQuestions(ctx, fields, {
          values: group === 'pr' ? pr.evidence : nat.evidence,
          prefix: 'jp-' + group,
          change: (key, value) => {
            if (group === 'nat')
              return ctx.update({
                naturalisation: {
                  ...nat,
                  evidence: updateAnswer(nat.evidence, key, value),
                },
              });
            // A reform answer records the day it was given for.
            const next = updateAnswer(pr.evidence, key, value);
            const reformKey = japanRevocationEvidenceKeys.find(
              (field) => field === key,
            );
            if (reformKey) {
              const dates = { ...next.revocationEvidenceOn };
              const evidenceOn = japanRevocationEvidenceDay(draft);
              if (evidenceOn && value !== undefined)
                dates[reformKey] = evidenceOn;
              else delete dates[reformKey];
              if (Object.keys(dates).length) next.revocationEvidenceOn = dates;
              else delete next.revocationEvidenceOn;
            }
            return ctx.update({
              permanentResidence: { ...pr, evidence: next },
            });
          },
        }),
    };
  });
}

function stepSections(ctx: Context, step: number): Section[] {
  const { draft } = ctx;
  if (!japanSteps(draft).some((item) => item.step === step)) return [];
  const text = (key: string) => say(key, ctx.locale);
  const filingDay = untitled('filingDay', () => [
    note(
      'jp-filingDay-note',
      text('jp.form.residenceFilingDay').replace(
        '{date}',
        ctx.residenceDay ?? text('jp.form.unknown'),
      ),
    ),
  ]);
  switch (step) {
    case 0:
      return [
        untitled('scenario', () => scenarioQuestions(ctx)),
        ...(japanFamilyStaySponsorFields(draft)
          ? [untitled('familyStay', () => familyStayQuestions(ctx))]
          : []),
      ];
    case 1:
      return [untitled('history', () => historyQuestions(ctx))];
    case 2:
      return [filingDay, ...routeSections(ctx, 'pr')];
    case 3:
      return [filingDay, ...evidenceSections(ctx, prStatusSections, 'pr', 3)];
    case 4:
      return [filingDay, ...evidenceSections(ctx, prFilingSections, 'pr', 4)];
    case 5:
      return [
        filingDay,
        ...routeSections(ctx, 'nat'),
        ...evidenceSections(ctx, natSections, 'nat', 5),
      ];
    default:
      return [
        untitled('travel', () => [
          note('jp-travel-note', text('jp.form.travelHint')),
        ]),
        ...routeSections(ctx, 'travel'),
      ];
  }
}

function getQuestions(
  draft: JapanDraft,
  step: number,
  locale: Locale,
  today: string,
): QuestionSection[] {
  const scoped = scopedJapanDraft(draft);
  const ctx = context(
    scoped,
    locale,
    today,
    japanStepErrors(scoped, step, today),
  );
  return stepSections(ctx, step).map(({ view, questions }) => ({
    ...view,
    questions: questions(),
  }));
}

function applyEdit(
  draft: JapanDraft,
  action: EditAction,
  today: string,
): JapanDraft {
  const handlers = new Map<string, Handlers>();
  const ctx = context(scopedJapanDraft(draft), 'en', today, {}, handlers);
  for (const { step } of japanSteps(ctx.draft))
    for (const { questions } of stepSections(ctx, step)) questions();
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

// ---------- Machine ----------

const sequence = (draft: JapanDraft) =>
  japanSteps(scopedJapanDraft(draft)).map(({ step }) => step);

const localized = (errors: Record<string, string>, locale: Locale) =>
  Object.fromEntries(
    Object.entries(errors).map(([id, key]) => [id, say(key, locale)]),
  );

const scopeNames: Record<JapanScope, string> = {
  'jp.pr': 'jp.scope.pr',
  'jp.nat': 'jp.scope.nat',
};

// Kept out of the normalised answers: the step, completion and the scope.
const notAnswers = ['version', 'step', 'completed', 'scope'];

export const japanMachine: QuestionnaireMachine<JapanDraft, JapanScope> = {
  country: 'jp',
  version: 1,
  scopes: (locale) =>
    japanScopes.map((id) => ({ id, label: say(scopeNames[id], locale) })),
  createDraft: ({ today, scope }) => createJapanDraft(today, scope),
  steps: (draft, locale, today) => {
    const scoped = scopedJapanDraft(draft);
    const ctx = context(scoped, locale, today, {});
    return japanSteps(scoped).map(({ step, title }) => ({
      step,
      title: say(title, locale),
      hint: say('jp.form.optional', locale),
      sections: stepSections(ctx, step).map(({ view }) => view),
    }));
  },
  resume: (draft) => {
    const steps = sequence(draft);
    return draft.completed || !steps.includes(draft.step)
      ? { ...draft, step: steps[0] }
      : draft;
  },
  advance: (draft, locale, today) => {
    const next = advanceSteps(sequence(draft), draft.step, (step) =>
      japanStepErrors(scopedJapanDraft(draft), step, today),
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
  validateStep: (draft, step, locale, today) =>
    localized(japanStepErrors(scopedJapanDraft(draft), step, today), locale),
  activeAnswers: (draft) =>
    sortedKeys(
      Object.fromEntries(
        Object.entries(shareJapanAnswers(scopedJapanDraft(draft))).filter(
          ([key]) => !notAnswers.includes(key),
        ),
      ),
    ),
  run,
  encodeStoredDraft: (draft) => ({ country: 'jp', draft }),
  decodeStoredDraft: (value, today) =>
    isRecord(value) && value.country === 'jp'
      ? restoreJapanDraft(value.draft, today)
      : { status: 'unreadable', dropped: [] },
};
