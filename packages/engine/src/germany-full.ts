import { germanyFull2026_11 as policy } from '@uk-immigration/policy-data/germany';
import type {
  CountryCheck,
  CountryPathway,
  CountryResult,
} from './country-result';
import {
  DE_UNLIMITED_KINDS,
  dePermitToRenew,
  evaluateGermanyTimeline,
  followTitle,
  KIND_NAMES,
  lapseMonths,
  settledFromBlueCard,
  type DeRequest,
  type DePermit,
  type DePathway,
  type DePermitKind,
  type TripReview,
} from './germany';
import {
  citizenshipChecks,
  citizenshipTimeOverride,
  citizenshipAdvisoryIds,
  naturalisationDue,
  type DeCitizenshipAnswers,
} from './germany-citizenship';
import {
  settlementChecks,
  mobilityTime,
  type DeSettlementAnswers,
} from './germany-settlement';
import {
  asylumStay,
  blueCardFloors,
  blueCardPayGap,
  blueCardTimeInputs,
  blueTier,
  mobilityChecks,
  openDetail,
  renewCertificate,
  residenceContinues,
  retainedTitle,
  titleTripRetained,
  tripReason,
  tripRetained,
  type DeMobilityAnswers,
  type DocumentReviews,
  type DocumentTrip,
  type TitleReview,
  type TitleTrip,
} from './germany-mobility';
import { commonChecks, type DeCommonAnswers } from './germany-full-common';
import { feeChecks, type DeFeeAnswers } from './germany-fees';
import { all, any, check, src } from './germany-full-shared';
import { addDays, addMonths, daysBetween } from './dates';
import { renewedCards } from './pilot';
import { textFor } from './rule';
import type { IsoDate } from './types';

const routes = {
  R00: ['许可存续与出境', 'Residence title retention and absences'],
  R01: ['一般定居许可', 'General settlement permit'],
  R02: ['技术人员定居', 'Skilled worker settlement'],
  R03: ['欧盟蓝卡定居', 'EU Blue Card settlement'],
  R04: ['德国公民家属定居', 'Settlement for family of a German citizen'],
  R05: ['难民定居（普通档）', 'Refugee settlement (ordinary tier)'],
  'R05-fast': ['难民定居（加速档）', 'Refugee settlement (accelerated tier)'],
  R06: ['欧盟长期居留', 'EU long-term resident status'],
  R07: ['一般入籍', 'Ordinary naturalisation'],
  R08: [
    '德国公民配偶或登记伴侣入籍',
    'Naturalisation of a German citizen’s spouse or registered partner',
  ],
  R09: [
    '辅助保护及其他人道定居',
    'Humanitarian settlement including subsidiary protection',
  ],
  R10: ['企业经营者定居', 'Entrepreneur settlement'],
  R11: ['在德长大的家庭居留子女', 'Settlement for a child raised in Germany'],
  R12: ['技术人员定居许可持有人的配偶', 'Spouse of a settled skilled worker'],
  R13: ['高资质学术人才定居', 'Settlement for highly qualified academics'],
  R14: ['德国公务员定居', 'Civil servant settlement'],
  R15: [
    '共同生活结束后的配偶定居',
    'Settlement after the marital community ends',
  ],
  R16: ['家属随同入籍', 'Naturalisation with a family member'],
  R17: ['裁量入籍', 'Discretionary naturalisation'],
  R18: ['自由流动永久居住权', 'Permanent residence under free movement law'],
} as const;
export type DeFullRoute = keyof typeof routes;
export const DE_FULL_ROUTES = Object.keys(routes) as DeFullRoute[];

type FullPermit = DePermit & Omit<TitleReview, 'kind'>;

export interface DeFullRequest extends Partial<
  Omit<DeRequest, 'settlementRoute' | 'naturalisationRoute'>
> {
  simulationDate: IsoDate;
  permits?: FullPermit[];
  birthDate?: IsoDate;
  /** By default assess every route. Empty histories are explicit answers. */
  routes?: readonly DeFullRoute[];
  common?: DeCommonAnswers;
  settlement?: DeSettlementAnswers;
  mobility?: DeMobilityAnswers;
  citizenship?: DeCitizenshipAnswers;
  fees?: DeFeeAnswers;
}

const p = policy.values;
const pilotSettlement = {
  R00: 'general',
  R01: 'general',
  R02: 'skilled',
  R03: 'blue-card',
  R04: 'german-family',
  R05: 'refugee',
  'R05-fast': 'refugee',
  R06: 'general',
  R07: 'general',
  R08: 'general',
  R15: 'general',
} as const;
type PilotRoute = keyof typeof pilotSettlement;
const timing = {
  R00: ['DE-C63-time', '§ 51 Abs. 1, 9–10', 'PD-124 PD-353'],
  R01: ['DE-C13', '§ 9 Abs. 2 Nr. 1, Abs. 4', 'PD-120 PD-122'],
  R02: ['DE-C15-time', '§ 18c Abs. 1 Satz 1 Nr. 1, Satz 2', 'PD-122 PD-346'],
  R03: ['DE-C19-time', '§ 18c Abs. 2', 'PD-123 PD-350'],
  R04: ['DE-C22-time', '§ 28 Abs. 2', 'PD-120 PD-352'],
  R05: ['DE-C25-time', '§ 26 Abs. 3 Sätze 1–2', 'PD-126 PD-351'],
  'R05-fast': ['DE-C26-time', '§ 26 Abs. 3 Sätze 3–4', 'PD-126 PD-351'],
  R06: ['DE-C28', '§§ 9a Abs. 2 Nr. 1, 9b', 'PD-125 PD-353'],
  R07: ['DE-C55', '§§ 10 Abs. 1, 12b', 'PD-127 PD-128 PD-129'],
  R08: ['DE-C56-time', '§§ 9, 12b', 'PD-128 PD-359'],
  R15: ['DE-C42-time', '§§ 9 Abs. 2 Satz 1 Nr. 1, 31 Abs. 3', 'PD-120 PD-352'],
} as const;

function currentPermit(req: DeFullRequest) {
  return req.permits
    ?.filter((p) => p.from <= req.simulationDate)
    .sort((a, b) => b.from.localeCompare(a.from))[0];
}

/** Permits a document's review says ended by another event (§ 51 Abs. 1 Nr. 2–5a). */
const endedPermits = (req: DeFullRequest) =>
  (req.permits ?? [])
    .filter((p) => p.noOtherLossEvent === false)
    .map((p) => p.from);

// Reuse the same evaluation when several full routes request the same pilot timeline.
function pilotReader(
  req: DeFullRequest,
  trips?: ReadonlyMap<IsoDate, TripReview>,
) {
  const cache = new Map<string, ReturnType<typeof evaluateGermanyTimeline>>();
  const timeline = (
    route: PilotRoute,
    trained = req.trainedInGermany,
    credited = req.contributionMonths,
  ) => {
    if (!req.firstEntry || !req.permits || !req.trips) return undefined;
    const settlementRoute = pilotSettlement[route];
    const naturalisationRoute = route === 'R08' ? 'spouse' : 'general';
    const fast = route === 'R05-fast';
    const key = [
      settlementRoute,
      naturalisationRoute,
      fast,
      trained,
      credited,
    ].join('/');
    let result = cache.get(key);
    if (!result) {
      const protection = req.settlement?.protectionTitle;
      const resettled =
        settlementRoute === 'refugee' &&
        (protection === 'section23-4' || protection === 'legacy-resettlement');
      const current = currentPermit(req);
      const permits =
        settlementRoute === 'refugee'
          ? req.permits.map((permit) =>
              permit.kind === 'resettlement' &&
              (permit.protectedResettlement ??
                (resettled && permit === current))
                ? { ...permit, kind: 'protection' as const }
                : permit,
            )
          : req.permits;
      const blue = route === 'R03' ? blueCardTimeInputs(req) : undefined;
      result = evaluateGermanyTimeline(
        {
          ...req,
          firstEntry: req.firstEntry,
          permits,
          trips: req.trips,
          settlementRoute,
          naturalisationRoute,
          trainedInGermany: trained,
          germanC1: fast,
          contributionMonths: credited,
          ...(blue && {
            germanB1: blue.germanB1,
            blueCardEmploymentMonths: blue.blueCardEmploymentMonths,
          }),
        },
        {
          employmentWindows: blue?.employmentWindows,
          countedResidenceSince: req.citizenship?.countedResidenceSince,
          trips,
          ended: endedPermits(req),
        },
      );
      cache.set(key, result);
    }
    return result;
  };
  const read = (
    ...[route, ...inputs]: Parameters<typeof timeline>
  ): DePathway | undefined => {
    const id =
      route === 'R00'
        ? 'DE-TRAVEL'
        : route === 'R06'
          ? 'DE-EU-LONG-TERM'
          : route === 'R07' || route === 'R08'
            ? 'DE-NATURALISATION'
            : 'DE-SETTLEMENT';
    return timeline(route, ...inputs)?.pathways.find(
      (pathway) => pathway.id === id,
    );
  };
  return { read, timeline, timelines: cache, trips };
}

function timeCheck(
  route: PilotRoute,
  req: DeFullRequest,
  { read, trips }: ReturnType<typeof pilotReader>,
  checks: CountryCheck[],
  unresolvedDocument: boolean,
) {
  // The pilot can project pension accrual. Use the applicable credits or waiver
  // before taking that date, otherwise a satisfied pension test delays residence.
  const pensionId =
    route === 'R01' ? 'DE-C05' : route === 'R02' ? 'DE-C17' : undefined;
  const pensionMet =
    pensionId && checks.some((c) => c.id === pensionId && c.status === 'MET');
  let credited = req.contributionMonths;
  if (route === 'R01' && credited !== undefined)
    credited += req.common?.creditedCareMonths ?? 0;
  if (route === 'R15' || pensionMet)
    credited =
      route === 'R02'
        ? p.skilledContributionMonths.value
        : p.generalContributionMonths.value;
  const old = read(route, req.trainedInGermany, credited);
  let first = old?.checks[0]?.met;
  let changed = false;
  if (route === 'R02') {
    if (
      req.simulationDate < p.skilledCurrentFrom.value ||
      (req.trainedInGermany === undefined &&
        first !== true &&
        read(route, true)?.checks[0]?.met !== false)
    ) {
      first = undefined;
      changed = true;
    }
  }
  const retention = checks.find((c) => c.id === 'DE-C63-current');
  const resolvedBlueCard =
    route === 'R03' && checks.find((c) => c.id === 'DE-C19');
  // A detailed, current card decision resolves the pilot's holding check.
  // Employment is still examined month by month in C19-months.
  if (
    resolvedBlueCard &&
    (req.mobility?.titles ||
      !old ||
      req.mobility?.blueCard?.cardHeldAtDecision !== undefined)
  ) {
    const confirmedCard =
      resolvedBlueCard.status === 'UNKNOWN'
        ? undefined
        : resolvedBlueCard.status === 'MET';
    changed = first !== confirmedCard;
    first = confirmedCard;
  }
  let override = citizenshipTimeOverride(route, req, first);
  if (override === 'pilot' && route === 'R06' && req.settlement?.euMobility)
    override = any(first, mobilityTime(req));
  if (override !== 'pilot') {
    first = override;
    changed = true;
  } else if (route === 'R08' && old) first = all(first, old.checks[1]?.met);
  if (route === 'R00') {
    first =
      old?.status === 'NOT_APPLICABLE'
        ? true
        : old && all(...old.checks.map((c) => c.met));
  }
  if (old?.status === 'NOT_APPLICABLE' && route !== 'R00' && !changed)
    first = false;
  const needsDocument =
    unresolvedDocument && (route === 'R00' || retention?.status === 'UNKNOWN');
  if (needsDocument) {
    first = undefined;
    changed = true;
  }
  const [id, law, pd] = timing[route];
  const natural = route === 'R07' || route === 'R08';
  const refs = old?.checks.flatMap((c) => c.sources) ?? [];
  refs.push(src(natural ? 101 : 100, law));
  if (route === 'R06') refs.push(...p.euMobility.sources);
  if (route === 'R07') refs.push(...p.turboAbolishedFrom.sources);
  if (route === 'R05' || route === 'R05-fast')
    refs.push(src(100, '§ 26 Abs. 3 Satz 6; § 104 Abs. 5'));
  const L = textFor(req);
  const description = needsDocument
    ? L(
        '当前许可对应的文书及其存续事实仍需核实。',
        'The current permit must be linked to a document with confirmed retention facts.',
      )
    : changed
      ? L(
          '按本路径的特殊期间、缩短档或版本核定。',
          'Assessed using the special period, shortened tier or version for this route.',
        )
      : (old?.checks[0]?.text ??
        old?.summary ??
        L(
          '请填写首次入境日、完整许可记录及出境记录。',
          'Enter first arrival and complete permit and absence histories.',
        ));
  const rule = check(
    req.locale,
    id,
    '居留、许可或出境时间',
    'Residence, permit or absence period',
    first,
    refs,
    pd,
  );
  rule.explanation =
    route === 'R00' && old && !needsDocument
      ? [old.summary, ...old.checks.map((c) => c.text)].join(' ')
      : description;
  if (route === 'R08' && !changed && old?.checks[1])
    rule.explanation += ' ' + old.checks[1].text;
  // Both readings of a trip under § 9b Abs. 1 Satz 5: PD-157, or leaving on
  // the simulation date (review140-4).
  const leaving =
    old?.status === 'UNKNOWN' &&
    req.trips?.some(
      (t) =>
        t.departed === req.simulationDate &&
        t.returned > t.departed &&
        t.foundWithoutRightElsewhere !== false,
    );
  if (
    route === 'R06' &&
    !changed &&
    (old?.pendingDetails?.includes('PD-157') || leaving)
  )
    rule.explanation += ' ' + old!.summary;
  if (first === undefined)
    rule.pendingDetails = [
      ...new Set([
        ...(rule.pendingDetails ?? []),
        ...(old?.pendingDetails ?? []),
        ...(needsDocument ? ['PD-353'] : []),
      ]),
    ];
  // The override answers for the simulation date only. A confirmed counted
  // residence it finds too short completes the general period on its
  // anniversary (§ 10 Abs. 1 Satz 1 StAG, SRC-101), unless an absence longer
  // than § 12b Abs. 1 Satz 1 StAG allows, not over by the simulation date
  // (leaving that day, or away across it), leaves before it and interrupts
  // habitual residence.
  const anniversary =
    route === 'R07' && override === false && !needsDocument
      ? naturalisationDue(req)
      : undefined;
  const due =
    anniversary &&
    !req.trips?.some(
      (t) =>
        trips?.get(t.departed)?.ongoing ||
        (t.returned > req.simulationDate &&
          t.departed < anniversary &&
          t.returned >
            addMonths(t.departed, p.naturalisationAbsenceMonths.value)),
    )
      ? anniversary
      : undefined;
  return { rule, old, changed, due };
}

function currentTitleCheck(
  req: DeFullRequest,
  route: DeFullRoute,
  reviews: DocumentReviews,
): CountryCheck | undefined {
  if (['R00', 'R13', 'R18'].includes(route)) return;
  // Free-movement and Swiss rights may satisfy nationality law independently of a German title.
  if (
    ['R07', 'R08', 'R16', 'R17'].includes(route) &&
    ['permanent-right', 'swiss-agreement'].includes(
      req.citizenship?.currentTitle ?? '',
    )
  )
    return;
  let kind: DePermitKind | undefined = currentPermit(req)?.kind;
  if (route === 'R03') kind = 'blue-card';
  if (route === 'R04') kind = 'german-family';
  const document =
    kind && reviews.current?.kind === kind ? reviews.current.review : undefined;
  const retained = check(
    req.locale,
    'DE-C63-current',
    '本路径所依赖的许可仍有效',
    'The title relied on for this route remains effective',
    route === 'R03' && req.mobility?.titles === undefined
      ? req.mobility?.blueCard?.cardHeldAtDecision
      : retainedTitle(req, kind, reviews),
    kind === 'asylum'
      ? asylumStay
      : [src(100, '§§ 51 Abs. 1–4, 7, 9–10, 81 Abs. 4')],
    (kind === 'asylum' ? 'PD-353' : 'PD-124 PD-353') +
      openDetail(document, reviews),
    tripReason(document, req.simulationDate, reviews) ??
      (document && !document.from
        ? [
            `逐份文书里没有与当前这张许可（${currentPermit(req)!.from} 生效）对应的一份，还不能确定它是否仍有效。请为它填写一份，生效日期与许可记录相同。`,
            `None of the documents reviewed is the permit you hold now (from ${currentPermit(req)!.from}), so whether it is still valid is open. Add a review for it, with the same start date as in the permit records.`,
          ]
        : undefined),
  );
  return renewCertificate(retained, document, req, reviews);
}

const procedure = new Set([
  'DE-C01-procedure',
  'DE-C06-authority',
  'DE-C11-deadline',
  'DE-C11',
  'DE-C16-initial',
  'DE-C34-initial',
  ...citizenshipAdvisoryIds,
]);
// Procedural notes that do not decide a pathway's status.
export const DE_PROCEDURE_CHECKS: ReadonlySet<string> = procedure;

// SRC-100 §§ 51, 81(4). Retention evidence belongs to one physical document.
// Earlier and subsequent permits keep their own periods, even for the same kind.
// The date on the certificate of an asylum claim still `pending` ends nothing.
function mergeDocumentFacts(
  permit: FullPermit,
  title: TitleReview,
  pending = false,
) {
  const {
    kind,
    to,
    renewing,
    validTo: permitValidity,
    continuingUnder81: permitContinuation,
    trips: permitTrips,
    ...permitFields
  } = permit;
  const {
    kind: documentKind,
    validTo,
    continuingUnder81,
    trips: titleTrips,
    ...titleFields
  } = title;
  const [expiry] = [to, permitValidity, validTo]
    .filter((d): d is IsoDate => !!d)
    .sort();
  const validity = pending
    ? (validTo ?? permitValidity ?? to)
    : (expiry ??
      (permitValidity === null || validTo === null ? null : undefined));
  let conflict = false;
  function agree<T>(a: T | undefined, b: T | undefined) {
    if (a === undefined) return b;
    if (b === undefined || a === b) return a;
    conflict = true;
    return undefined;
  }
  function mergeFields<T extends object>(a: T, b: T): T {
    const fields = { ...a };
    for (const key in b) {
      const fact = agree(a[key], b[key]);
      if (fact === undefined) delete fields[key];
      else fields[key] = fact;
    }
    return fields;
  }
  function mergePeriods<T>(
    a: T[] | undefined,
    b: T[] | undefined,
    start: (period: T) => IsoDate,
    merge: (a: T, b: T) => T,
  ) {
    if (!a || !b) return a ?? b;
    const byStart = new Map(a.map((t) => [start(t), t]));
    for (const t of b) {
      const key = start(t);
      const previous = byStart.get(key);
      byStart.set(key, previous === undefined ? t : merge(previous, t));
    }
    return [...byStart.values()].sort((l, r) =>
      start(l).localeCompare(start(r)),
    );
  }
  const trips = mergePeriods(
    permitTrips,
    titleTrips,
    (t) => t.departed,
    (left, right) => {
      const { outsideArea: a, ...first } = left;
      const { outsideArea: b, ...second } = right;
      return {
        ...mergeFields(first, second),
        outsideArea: mergePeriods(a, b, (t) => t.from, mergeFields),
      };
    },
  );
  const continuation = agree(
    agree(renewing, permitContinuation),
    continuingUnder81,
  );
  const fields = {
    ...mergeFields<Partial<TitleReview>>(permitFields, titleFields),
    trips,
  };
  return {
    title: {
      ...fields,
      kind: documentKind,
      validTo: validity,
      continuingUnder81: continuation,
    },
    permit: {
      ...fields,
      kind,
      from: permit.from,
      to: kind === 'asylum' ? to : expiry,
      validTo: validity,
      continuingUnder81: continuation,
      renewing: continuation,
      visa: documentKind === 'visa',
    },
    conflict,
  };
}

/** The first day up to `last` on which `test` holds, as it does from then on. */
function firstDay(
  first: IsoDate,
  last: IsoDate,
  test: (day: IsoDate) => boolean,
) {
  while (first < last) {
    const middle = addDays(first, Math.floor(daysBetween(first, last) / 2));
    if (test(middle)) last = middle;
    else first = addDays(middle, 1);
  }
  return last;
}

/**
 * What each trip did to the title held when leaving (§ 51 Abs. 1 Nr. 6, 7,
 * SRC-100), worked out once for the documents and the timeline. A trip counts
 * for the document of that title and those that renewed or replaced it while
 * away, under whichever document it was entered, and not for a later new
 * title. `conflicting` are documents it ended or not depending on which of two
 * dates of return entered for it is right (PD-353).
 */
function reviewTrips(
  permits: FullPermit[],
  documents: ReadonlyMap<FullPermit, TitleReview>,
  reviewed: TitleReview[],
  trips: readonly TitleTrip[],
  on: IsoDate,
) {
  const sorted = [...permits].sort((a, b) => a.from.localeCompare(b.from));
  const matched = new Set(documents.values());
  const entries: { trip: TitleTrip; under?: FullPermit }[] = [
    ...sorted.flatMap((under) =>
      (under.trips ?? []).map((trip) => ({ trip, under })),
    ),
    ...reviewed
      .filter((title) => !matched.has(title))
      .flatMap((title) => (title.trips ?? []).map((trip) => ({ trip }))),
  ];
  // Titles can be held side by side, so a trip made after a document started
  // stays with it even if the timeline has a later one by then.
  const ofDocument = new Map<TitleReview, DocumentTrip[]>(
    [...documents].map(([{ from }, document]) => [
      document,
      (document.trips ?? [])
        .filter((trip) => trip.departed >= from)
        .map((trip) => ({ trip })),
    ]),
  );
  const conflicting = new Set<TitleReview>();
  const ofTimeline = new Map<IsoDate, TripReview>();
  // Permits ended by an earlier trip, and the first day without them.
  const gone = new Map<FullPermit, IsoDate>();
  for (const { departed, returned } of [...trips].sort((a, b) =>
    a.departed.localeCompare(b.departed),
  )) {
    const held = sorted.filter((p) => p.from <= departed).at(-1);
    const lost = held && gone.get(held);
    if (!held || (lost && lost <= departed)) continue;
    const back = returned ?? on;
    const usual = (kind: DePermitKind) =>
      addMonths(departed, lapseMonths(kind));
    const entered = entries.filter((e) => e.trip.departed === departed);
    const own = (permit: FullPermit) =>
      entered.find((e) => e.under === permit)?.trip;
    const known = own(held) ?? entered[0]?.trip;
    const { taken, switched } = followTitle(
      sorted,
      { departed, returned },
      held.kind,
      // The later of the usual and an approved deadline.
      (kind) =>
        known?.nonTemporary
          ? departed
          : [usual(kind), known?.approvedReturnBy ?? ''].sort()[1],
      trips,
    );
    const title = [held, ...taken].map((permit) => {
      const document = documents.get(permit);
      const other = !!switched && permit.from >= switched.from;
      const facts = own(permit) ?? {
        ...known,
        // Leaving for good ends the title then held, not one of another kind,
        // and a trip entered under no document was not asked about its purpose.
        ...((other || !known) && {
          nonTemporary: known?.nonTemporary ?? false,
        }),
      };
      const entry: DocumentTrip = {
        trip: { ...facts, departed, returned },
        ...(!own(permit) && { shared: permit === held ? 'held' : 'renewed' }),
      };
      if (
        document &&
        facts.returned &&
        titleTripRetained(document, { ...facts, departed }, on) !==
          titleTripRetained(document, entry.trip, on)
      )
        conflicting.add(document);
      if (permit.kind === 'asylum') entry.open = 'PD-759';
      else if (other && (facts.nonTemporary || back > usual(permit.kind)))
        entry.open = 'PD-757';
      else if (
        permit.kind === 'settlement' &&
        !facts.nonTemporary &&
        back > usual('settlement') &&
        (back <= usual('blue-card') ||
          (on > usual('settlement') && on <= usual('blue-card'))) &&
        settledFromBlueCard(sorted, departed)
      ) {
        entry.open = 'PD-758';
        entry.openUntil = usual('blue-card');
      }
      return { permit, other, document, entry };
    });
    const last = title.at(-1)!;
    const retained = ({ permit, document, entry }: typeof last, day: IsoDate) =>
      tripRetained(
        document ?? { kind: permit.kind },
        {
          ...entry,
          // Dates rest on a temporary trip where its purpose was not answered.
          trip: {
            ...entry.trip,
            nonTemporary: entry.trip.nonTemporary ?? false,
          },
        },
        day,
      );
    const decided: TripReview = {
      nonTemporary: known?.nonTemporary,
      approvedReturnBy: known?.approvedReturnBy,
      resident: known && residenceContinues(known, back),
      again: retained(last, back) ? last.permit.from : undefined,
    };
    // Each day away is judged by the title held on it. A permit that starts on
    // a later trip shares a loss, but decides nothing.
    for (const [i, t] of title.entries()) {
      const from = i ? t.permit.from : departed;
      const next = title[i + 1]?.permit.from;
      const to = next ? addDays(next, -1) : back;
      if (from > back || retained(t, to) === true) continue;
      const doubt = firstDay(from, to, (day) => retained(t, day) !== true);
      const lost =
        retained(t, to) === false
          ? firstDay(from, to, (day) => retained(t, day) === false)
          : undefined;
      if (doubt !== lost) decided.doubt ??= doubt;
      decided.lost ??= lost;
    }
    // A permit of another kind that has yet to start after leaving for good.
    if (decided.lost === departed) decided.doubt ??= switched?.from;
    // A trip on which nothing was answered is open for a document. Without
    // one, and for a trip still planned, the usual deadline is final.
    const { kind } = last.permit;
    const assumed =
      !entered.length &&
      (departed > on || !title.some(({ document }) => document));
    const ended =
      decided.lost ??
      (assumed &&
      decided.doubt &&
      !last.entry.open &&
      !['study', 'research', 'eu-long-term'].includes(kind)
        ? decided.doubt
        : undefined);
    for (const { permit, other, document, entry } of title) {
      if (ended && !other) gone.set(permit, ended);
      if (document && (permit.from < back || ended || decided.doubt))
        ofDocument.set(document, [
          ...ofDocument
            .get(document)!
            .filter(({ trip }) => trip.departed !== departed),
          entry,
        ]);
    }
    if (
      !assumed &&
      (entered.length ||
        back > addMonths(departed, p.naturalisationAbsenceMonths.value))
    )
      ofTimeline.set(departed, decided);
  }
  return { ofDocument, ofTimeline, conflicting };
}

function matchDocuments(req: DeFullRequest): {
  req: DeFullRequest;
  reviews: DocumentReviews;
  /** The timeline's trips as the reviews have them, by departure. */
  trips?: ReadonlyMap<IsoDate, TripReview>;
} {
  const permits = req.permits;
  const current = currentPermit(req);
  if (!permits) return { req, reviews: {} };
  const detailed: TitleReview[] | undefined =
    req.mobility?.titles ??
    (current &&
    (current.noOtherLossEvent !== undefined || current.trips !== undefined)
      ? [{ kind: current.kind, from: current.from }]
      : undefined);
  const titles = detailed ?? [];
  const issued = permits.filter((p) => p.from <= req.simulationDate);
  const followed = ({ kind, from }: { kind: string; from?: IsoDate }) =>
    kind === 'asylum' &&
    issued.some((p) => p.kind !== 'asylum' && (!from || p.from > from));
  const matches = titles.map((title) => {
    // A visa, an ICT card and a Blue Card family permit are listed as the
    // permit kind they stand for, so their start identifies them.
    if (title.from)
      return permits.filter(
        (p) =>
          p.from === title.from &&
          (p.kind === title.kind || !(title.kind in KIND_NAMES)),
      );
    const sameKind = issued.filter((p) => p.kind === title.kind);
    const unclaimed = sameKind.filter(
      (p) => !titles.some((t) => t.kind === p.kind && t.from === p.from),
    );
    if (unclaimed.length <= 1) return unclaimed;
    // The timeline supersedes an open-ended older row. An explicit term or
    // continuation can still identify it as an independently held document.
    const present = unclaimed.filter((p) => {
      if (p.from === current?.from) return true;
      const { permit, conflict } = mergeDocumentFacts(p, { kind: p.kind });
      return (
        conflict ||
        (permit.noOtherLossEvent !== false &&
          (DE_UNLIMITED_KINDS.includes(permit.kind) ||
            permit.renewing ||
            permit.validTo === null ||
            (!!permit.to && permit.to >= req.simulationDate)))
      );
    });
    return present.length ? present : unclaimed;
  });
  const timeline = new Map<FullPermit, FullPermit>();
  const documents = new Map<FullPermit, TitleReview>();
  const unresolved = new Set<TitleReview>();
  // A review of another document does not tell whether the timeline's current
  // permit is still valid.
  let currentReview: TitleReview | undefined =
    current && titles.length ? { kind: current.kind } : undefined;
  const reviewed = titles.map((title, i) => {
    const candidates = matches[i];
    if (!candidates.length) return title;
    const [permit] = candidates;
    if (
      candidates.length !== 1 ||
      matches.some((rows, j) => i !== j && rows.includes(permit))
    ) {
      unresolved.add(title);
      return title;
    }
    const merged = mergeDocumentFacts(
      permit,
      title,
      permit.kind === 'asylum' && !followed(permit),
    );
    // An earlier Blue Card in the permit records answers this one.
    if (permits.some((p) => p.kind === 'blue-card' && p.from < permit.from))
      merged.title.priorBlueCardOrQualifyingFamilyTitle ??= true;
    timeline.set(permit, merged.permit);
    documents.set(merged.permit, merged.title);
    if (merged.conflict) unresolved.add(merged.title);
    if (permit === current) currentReview = merged.title;
    return merged.title;
  });
  const rows = permits.map(
    (p) =>
      timeline.get(p) ??
      (p.validTo !== undefined || p.continuingUnder81 !== undefined
        ? mergeDocumentFacts(p, { kind: p.kind }).permit
        : p),
  );
  // Every trip once. One entered only under a document is a trip all the same.
  const trips: TitleTrip[] = [...(req.trips ?? [])];
  for (const { departed, returned } of [...rows, ...reviewed].flatMap(
    (t) => t.trips ?? [],
  )) {
    const entered = trips.find((t) => t.departed === departed);
    if (entered) entered.returned ??= returned;
    else trips.push({ departed, returned });
  }
  const { ofDocument, ofTimeline, conflicting } = reviewTrips(
    rows,
    documents,
    reviewed,
    trips,
    req.simulationDate,
  );
  for (const { departed, returned } of trips)
    if (!returned)
      ofTimeline.set(departed, {
        // Nothing was approved for a trip begun without a title.
        ...(ofTimeline.get(departed) ?? { resident: false }),
        ongoing: true,
      });
  return {
    req: {
      ...req,
      permits: rows,
      trips:
        req.trips &&
        trips.flatMap((t) =>
          t.returned || t.departed <= req.simulationDate
            ? [{ ...t, returned: t.returned ?? req.simulationDate }]
            : [],
        ),
      ...(detailed && { mobility: { ...req.mobility, titles: reviewed } }),
    },
    reviews: {
      current: current &&
        currentReview && { kind: current.kind, review: currentReview },
      unresolved:
        unresolved.size || conflicting.size
          ? new Set([...unresolved, ...conflicting])
          : undefined,
      trips: ofDocument,
      followed: new Set(reviewed.filter(followed)),
    },
    trips: ofTimeline,
  };
}

/** Permits with each document's reviewed facts merged in, as assessed. */
export function germanyDocumentPermits(req: DeFullRequest) {
  return matchDocuments(req).req.permits;
}

/** The permit that projected dates take as renewed on time, if any. */
export const germanyPermitToRenew = (req: DeFullRequest) =>
  dePermitToRenew(germanyDocumentPermits(req) ?? [], req.simulationDate);

/**
 * The same where no timeline was needed or could be drawn. Whether a trip has
 * ended the permit does not depend on the first arrival, which the routes
 * without a timeline leave optional.
 */
function untimedCard(
  req: DeFullRequest,
  reviewed?: ReadonlyMap<IsoDate, TripReview>,
) {
  const { permits = [], trips = [] } = req;
  const [firstEntry] = permits.map((p) => p.from).sort();
  if (!firstEntry) return undefined;
  return evaluateGermanyTimeline(
    {
      ...req,
      firstEntry,
      permits,
      trips,
      settlementRoute: 'general',
      naturalisationRoute: 'general',
    },
    { trips: reviewed, ended: endedPermits(req) },
  ).renewedCard;
}

export function evaluateGermanyFull(input: DeFullRequest): CountryResult {
  const { req, reviews, trips } = matchDocuments(input);
  const L = textFor(req);
  // Later dates rest on the return from a trip not over on the simulation date.
  const back = req.trips?.find(
    (t) => t.departed <= req.simulationDate && t.returned > req.simulationDate,
  )?.returned;
  const reader = pilotReader(req, trips);
  const pathways = [...new Set(req.routes ?? DE_FULL_ROUTES)].map(
    (route): CountryPathway => {
      const national = ['R07', 'R08', 'R16', 'R17'].includes(route);
      const checks = national
        ? citizenshipChecks(route, req)
        : route === 'R00' || route === 'R18'
          ? []
          : commonChecks(route, req);
      checks.push(
        ...settlementChecks(
          route,
          req,
          () => reader.timeline('R01')?.priorSettlement,
        ),
        ...mobilityChecks(route, req, reviews),
      );
      const title = currentTitleCheck(req, route, reviews);
      if (title) checks.push(title);
      const time =
        route in pilotSettlement
          ? timeCheck(
              route as PilotRoute,
              req,
              reader,
              checks,
              !!reviews.unresolved,
            )
          : undefined;
      if (time) checks.unshift(time.rule);
      // § 51 treats concurrent titles separately. When detailed records exist, an old
      // generic absence limit is only an explanation of the baseline calculation.
      const detailedTravel =
        route === 'R00' && req.mobility?.titles !== undefined;
      const eligible = detailedTravel
        ? retainedTitle(req, undefined, reviews)
        : all(
            ...checks
              .filter((c) => !procedure.has(c.id))
              .map((c) =>
                c.status === 'UNKNOWN' ? undefined : c.status === 'MET',
              ),
          );
      let status: CountryPathway['status'] =
        eligible === undefined ? 'UNKNOWN' : eligible ? 'MET' : 'NOT_MET';
      if (
        time?.old?.status === 'NOT_APPLICABLE' &&
        !time.changed &&
        route !== 'R00'
      )
        status = 'NOT_APPLICABLE';
      const timeOnly = new Set([time?.rule.id]);
      if (route === 'R03') timeOnly.add('DE-C19-months');
      if (route === 'R01') timeOnly.add('DE-C05');
      if (route === 'R02') timeOnly.add('DE-C17');
      const projected = checks.some(
        (c) => timeOnly.has(c.id) && c.status === 'UNKNOWN',
      )
        ? undefined
        : time?.old?.earliestDate;
      const months = checks.find(
        (c) => c.id === 'DE-C19-months' && c.status === 'NOT_MET',
      );
      const payGap = months && blueCardPayGap(req, projected);
      const date = payGap ? undefined : projected;
      if (payGap) {
        const floors = blueCardFloors(payGap);
        months.explanation += L(
          ` 评估日当年工资达标。按现在的工资，${payGap} 年须达到 ${floors.standard}（低档 ${floors.reduced}）才能继续计入，所以暂不给出日期。工资提高后，结论和日期会重新计算。`,
          ` Your pay meets this year’s threshold. At your current pay, months from ${payGap} on count only once it reaches ${floors.standard} (${floors.reduced} for the reduced band), so no date is projected. After a raise, the result and the date are recalculated.`,
        );
        months.sources.push(src(107, 'Nr. 18c.2.1.2, pp117–118'));
      }
      // Whether a trip ends the title is open, and the date rests on it.
      const openTrips =
        time?.old?.status === 'UNKNOWN'
          ? (time.old.pendingDetails ?? []).filter((pd) =>
              ['PD-353', 'PD-757', 'PD-758'].includes(pd),
            )
          : [];
      if (
        ((time?.old?.status === 'FUTURE' && date) || openTrips.length) &&
        !time?.changed &&
        status === 'NOT_MET' &&
        checks.every(
          (c) =>
            procedure.has(c.id) ||
            c.status === 'MET' ||
            (timeOnly.has(c.id) && c.status === 'NOT_MET'),
        )
      )
        status = openTrips.length ? 'UNKNOWN' : 'FUTURE';
      checks.push(...feeChecks(route, req));
      const pendingDetails = [
        ...new Set([
          ...checks.flatMap((c) => c.pendingDetails ?? []),
          ...openTrips,
        ]),
      ];
      // Time conditions alone: the `timing` rule and the months the timeline
      // projects, on their own sources (AufenthG, SRC-100; StAG, SRC-101).
      // As for Canada, shown while the route is open and only where they
      // differ from it. Met on the simulation date counts first, as for the
      // route itself. An unmet time condition leaves the route NOT_MET too
      // and an unknown one is listed as a gap, so neither is shown. A
      // special period, tier or version (`changed`) dates only a confirmed
      // § 10 StAG period.
      const rests = back && date && back <= date;
      const timeDate = time?.changed ? time.due : date;
      const timeStatus =
        !time ||
        route === 'R00' ||
        status === 'MET' ||
        status === 'NOT_APPLICABLE'
          ? undefined
          : checks.every((c) => !timeOnly.has(c.id) || c.status === 'MET')
            ? 'MET'
            : timeDate && timeDate > req.simulationDate
              ? 'FUTURE'
              : undefined;
      // A FUTURE route's date is `date`.
      const timeShown =
        !!timeStatus && (timeStatus !== status || timeDate !== date);
      // The assumptions behind the date shown, the route's or the time
      // conditions'.
      const assumptions: string[] = [];
      if (status === 'FUTURE' || (timeShown && timeStatus === 'FUTURE')) {
        if (time?.changed)
          assumptions.push(
            L(
              `日期为已确认的计入起点满 ${p.naturalisationYears.value.general} 年之日（§ 10 Abs. 1 Satz 1 StAG），假设此后惯常居住不中断，单次出境不超过 ${p.naturalisationAbsenceMonths.value} 个月（§ 12b Abs. 1 Satz 1 StAG）。`,
              `The date is ${p.naturalisationYears.value.general} years from the confirmed start of counted residence (§ 10 Abs. 1 Satz 1 StAG), assuming habitual residence is not interrupted by an absence of more than ${p.naturalisationAbsenceMonths.value} months (§ 12b Abs. 1 Satz 1 StAG).`,
            ),
          );
        else assumptions.push(...(time?.old?.assumptions ?? []));
        if (route === 'R03' && req.mobility?.blueCard?.employment)
          assumptions.push(
            L(
              '按月填报时，预测以相应工资月结束后确认同期缴费为前提，且决定日仍须受雇并达到届时适用的工资线。',
              'The forecast assumes contributions are confirmed after each payroll month closes and the job still meets the applicable pay threshold on the decision date.',
            ),
          );
        // An unanswered question that would shorten the period is taken as
        // no: German training or study (§ 18c Abs. 1 Satz 2 AufenthG), German
        // at B1 for the Blue Card (§ 18c Abs. 2 Satz 3), SRC-100. The Blue
        // Card months set the date only while short on either tier.
        if (route === 'R02' && req.trainedInGermany === undefined)
          assumptions.push(
            L(
              `未回答是否在德国完成职业培训或学业，日期按较长的期限推算：持证 ${p.skilledYears.value} 年、缴费 ${p.skilledContributionMonths.value} 个月；在德国完成的为 ${p.skilledTrainedYears.value} 年、${p.skilledTrainedContributionMonths.value} 个月，回答后日期可能提前。`,
              `Whether you completed vocational training or a degree in Germany was not answered, so the date uses the longer periods: ${p.skilledYears.value} years holding the permit and ${p.skilledContributionMonths.value} months of contributions. After training or a degree in Germany they are ${p.skilledTrainedYears.value} years and ${p.skilledTrainedContributionMonths.value} months, so answering may bring the date forward.`,
            ),
          );
        if (
          route === 'R03' &&
          blueTier(req) === undefined &&
          checks.some((c) => c.id === 'DE-C19-months' && c.status === 'NOT_MET')
        )
          assumptions.push(
            L(
              `未确定蓝卡的德语档位（没有 B1 证明），日期按较长的 ${p.blueCardMonths.value} 个月就业推算；有 B1 德语的为 ${p.blueCardB1Months.value} 个月，回答后日期可能提前。`,
              `The German level for the Blue Card tier is not established (no B1 evidence), so the date uses the longer ${p.blueCardMonths.value} months of employment. With German at B1 it is ${p.blueCardB1Months.value} months, so answering may bring the date forward.`,
            ),
          );
      }
      return {
        id: 'DE-' + route,
        title: L(routes[route][0], routes[route][1]),
        status,
        checks,
        assumptions,
        pendingDetails,
        ...(status === 'MET'
          ? { earliestDate: req.simulationDate }
          : status === 'FUTURE'
            ? { earliestDate: date }
            : {}),
        ...(timeShown && {
          timeStatus,
          ...(timeStatus === 'FUTURE' && { timeEarliestDate: timeDate }),
        }),
        ...(date && date > req.simulationDate && !time?.changed
          ? {
              summary: L(
                `按现有记录测算的时间条件日期为 ${date}，${rests ? `以 ${back} 返回德国为前提，` : ''}其他条件按模拟日评估。`,
                `The projected date for the time conditions is ${date}${rests ? `, provided you come back to Germany on ${back}` : ''}. Other conditions are assessed on the simulation date.`,
              ),
            }
          : {}),
      };
    },
  );
  // Some routes have no condition on the permit held.
  const relyOnPermit = pathways.some(
    ({ id, checks }) =>
      id === 'DE-R00' || checks.some((c) => c.id === 'DE-C63-current'),
  );
  return {
    policyAsOf: policy.asOf,
    columns: [
      {
        id: policy.ruleSetId,
        title: L('德国现行法律', 'Current German law'),
        pathways,
      },
    ],
    ...renewedCards(
      reader.timelines.size
        ? [...reader.timelines.values()].map((time) => time.renewedCard)
        : [relyOnPermit ? untimedCard(req, trips) : undefined],
    ),
  };
}
