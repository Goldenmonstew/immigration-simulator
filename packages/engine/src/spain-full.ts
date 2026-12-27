import { spainFull2026_11 as policy } from '@uk-immigration/policy-data';
import type {
  CountryCheck,
  CountryResult,
  CountryPathway,
} from './country-result';
import { addDays } from './dates';
import { renewedCard, renewedCards } from './pilot';
import type { RenewedCard } from './pilot';
import { textFor } from './rule';
import type { Lang } from './rule';
import { esWithRenewal, spainTimeline } from './spain';
import type { EsPermit, EsRequest } from './spain';
import { nationalityPath } from './spain-nationality';
import type { EsNationalityFacts } from './spain-nationality';
import {
  esPeriodsWithRenewal,
  residencePath,
  tripsWithFacts,
} from './spain-residence';
import type { EsEuPeriod, EsResidenceFacts } from './spain-residence';
import { mobilityPath } from './spain-mobility';
import type { EsMobilityFacts } from './spain-mobility';
import { recoveryPath, longTermDocuments } from './spain-recovery';
import type { EsRecoveryFacts, EsLongTermCardFacts } from './spain-recovery';
import { freeMovementPath } from './spain-free-movement';
import type { EsFreeMovementFacts } from './spain-free-movement';
import { check } from './spain-full-common';
import type { IsoDate } from './types';

export const ES_FULL_TARGETS = [
  'N',
  'L',
  'E',
  'M',
  'F',
  'R-N',
  'R-E',
  'U',
] as const;
export type EsFullTarget = (typeof ES_FULL_TARGETS)[number];

export interface EsFullRequest extends EsRequest {
  targets?: EsFullTarget[];
  timeRecordsComplete?: boolean;
  nationality?: EsNationalityFacts;
  residence?: EsResidenceFacts;
  mobility?: EsMobilityFacts;
  recovery?: EsRecoveryFacts;
  longTermCard?: EsLongTermCardFacts;
  freeMovement?: EsFreeMovementFacts;
  /** Temporary protection days from both residence records, set by evaluateSpainFull (PD-435). */
  protection?: {
    days: { from: IsoDate; to?: IsoDate }[];
    conflicts: { from: IsoDate; to?: IsoDate }[];
    /** End date published by the simulation date, if the regime existed then. */
    until?: IsoDate;
  };
}

/** An omitted history is unanswered; an explicitly empty history is an answer. */
export type EsFullInput = Omit<EsFullRequest, 'route' | 'permits' | 'trips'> &
  Partial<Pick<EsRequest, 'route' | 'permits' | 'trips'>>;

type Span = { from: IsoDate; to?: IsoDate };
/** Inclusive day range; OPEN marks a period still running. */
type Range = [IsoDate, IsoDate];
const OPEN = '9999-12-31';
const range = (s: Span): Range => [s.from, s.to ?? OPEN];
const span = ([from, to]: Range): Span =>
  to === OPEN ? { from } : { from, to };
const next = (d: IsoDate) => (d === OPEN ? OPEN : addDays(d, 1));

function union(rs: Range[]): Range[] {
  const out: Range[] = [];
  for (const [a, b] of [...rs].sort((x, y) => x[0].localeCompare(y[0]))) {
    const last = out.at(-1);
    if (last && a <= next(last[1])) {
      if (b > last[1]) last[1] = b;
    } else out.push([a, b]);
  }
  return out;
}
function intersect(a: Range[], b: Range[]): Range[] {
  return union(
    a.flatMap(([x, y]) =>
      b.flatMap(([c, d]): Range[] => {
        const lo = x > c ? x : c,
          hi = y < d ? y : d;
        return lo <= hi ? [[lo, hi]] : [];
      }),
    ),
  );
}
function subtract(a: Range[], b: Range[]): Range[] {
  let rest = union(a);
  for (const [c, d] of union(b))
    rest = rest.flatMap(([x, y]): Range[] => {
      if (d < x || c > y) return [[x, y]];
      return [
        ...(c > x ? [[x, addDays(c, -1)] as Range] : []),
        ...(d < y ? [[next(d), y] as Range] : []),
      ];
    });
  return rest;
}

// Kinds a temporary protection permit may also be described as in the EU history.
const PROTECTION_COMPATIBLE: EsEuPeriod['kind'][] = [
  'residence',
  'unclassified',
  'temporary-protection',
];

/** The protection end date published by `day`; none before Decision 2022/382 (SRC-542, SRC-543). */
function protectionKnownUntil(day: IsoDate): IsoDate | undefined {
  return policy.values.temporaryProtectionTerms.value
    .map((term) => term.split('/'))
    .filter(([published]) => published <= day)
    .at(-1)?.[1];
}

/**
 * One day-by-day temporary protection timeline from both records (PD-435).
 * A day marked in either record is protection. A day marked in one and given
 * another explicit category in the other is a conflict.
 */
function protectionTimeline(input: EsFullInput) {
  const permits = input.permits ?? [],
    spanish = (input.residence?.periods ?? []).filter(
      (p) => p.territory === 'spain',
    );
  const permitTp = union(
    permits.filter((p) => p.temporaryProtection).map(range),
  );
  const periodTp = union(
    spanish.filter((p) => p.kind === 'temporary-protection').map(range),
  );
  const permitOther = union(
    permits
      .filter((p) => p.temporaryProtection === false || p.study)
      .map(range),
  );
  const periodOther = union(
    spanish.filter((p) => !PROTECTION_COMPATIBLE.includes(p.kind)).map(range),
  );
  const conflicts = union([
    ...intersect(permitTp, periodOther),
    ...intersect(periodTp, permitOther),
  ]);
  const marked = subtract(union([...permitTp, ...periodTp]), conflicts);
  // Decision 2022/382 applies from 2022-03-04; earlier "protection" has no basis.
  const valid: Range = [policy.values.temporaryProtectionFrom.value, OPEN];
  return {
    conflicts,
    days: intersect(marked, [valid]),
    invalid: subtract(marked, [valid]),
  };
}

const covers = (rs: Range[], day: IsoDate) =>
  rs.some(([a, b]) => a <= day && day <= b);

function withRange<T extends Span>(row: T, [from, to]: Range): T {
  const out: T = { ...row, from };
  if (to === OPEN) delete out.to;
  else out.to = to;
  return out;
}
const byStart = (a: Span, b: Span) => a.from.localeCompare(b.from);

/** Base permit rows with protection days replaced by protection permits. */
function permitsWith(base: EsPermit[], tp: Range[], drop: Range[]) {
  const cut = union([...tp, ...drop]);
  return [
    ...base.flatMap((p) => {
      const plain = { ...p };
      delete plain.temporaryProtection;
      return subtract([range(p)], cut).map((r) => withRange(plain, r));
    }),
    ...tp.map((r) =>
      withRange<EsPermit>({ from: r[0], temporaryProtection: true }, r),
    ),
  ].sort(byStart);
}

/** Base EU history with Spanish protection days replaced by `kind` rows. */
function periodsWith(
  base: EsEuPeriod[],
  tp: Range[],
  kind: EsEuPeriod['kind'],
  drop: Range[],
) {
  const cut = union([...tp, ...drop]);
  return [
    ...base.flatMap((p) =>
      p.territory !== 'spain'
        ? [p]
        : subtract([range(p)], cut).map((r) => withRange(p, r)),
    ),
    ...tp.map((r) =>
      withRange<EsEuPeriod>({ from: r[0], territory: 'spain', kind }, r),
    ),
  ].sort(byStart);
}

const outcome = (p: CountryPathway) =>
  JSON.stringify([
    p.status,
    p.earliestDate,
    p.pathwayCompletionDate,
    p.checks.map((c) => [c.id, c.status]),
  ]);

/**
 * Assess with protection counted. When another reading of the protection days
 * changes the outcome, the residence period is unknown (PD-435).
 */
function protectionAware(
  req: EsFullRequest,
  variants: EsFullRequest[],
  run: (req: EsFullRequest) => CountryPathway,
): { path: CountryPathway; unsure: boolean } {
  const path = run(req);
  const base = outcome(path);
  if (variants.every((variant) => outcome(run(variant)) === base))
    return { path, unsure: false };
  return { path: run({ ...req, timeRecordsComplete: false }), unsure: true };
}

function withRow(p: CountryPathway, row: CountryCheck): CountryPathway {
  return {
    ...p,
    checks: [...p.checks, row],
    pendingDetails: [
      ...new Set([...(p.pendingDetails ?? []), ...(row.pendingDetails ?? [])]),
    ],
  };
}

function nationalityWithProtection(
  req: EsFullRequest,
  variants: EsFullRequest[],
  routeConfirmed: boolean,
  L: Lang,
): CountryPathway {
  const { path, unsure } = protectionAware(req, variants, (r) =>
    nationalityPath(r, spainTimeline(r).pathways[1], routeConfirmed),
  );
  return unsure
    ? withRow(
        path,
        check(
          L,
          'ES-N01-TP',
          '乌克兰临时保护（Decisión 2022/382）期间是否算入籍所需的合法居留，官方未说明；计入与不计的结论不同。',
          'Whether time under Ukraine temporary protection (Decision 2022/382) is legal residence for nationality has no official guidance, and counting it changes the outcome.',
          undefined,
          [
            { srcId: 'SRC-084', locator: 'art. 22.3' },
            { srcId: 'SRC-541', locator: 'Instrucción sexta (p8)' },
            ...policy.values.temporaryProtectionFrom.sources,
            ...policy.values.temporaryProtectionTerms.sources,
          ],
          ['PD-435'],
        ),
      )
    : path;
}

export function evaluateSpainFull(input: EsFullInput): CountryResult {
  // The page may send the detailed EU history once for all three residence calculations.
  // An unclassified Spanish permission needs a decision before it can establish N/L time.
  const periods = input.residence?.periods?.filter(
    (p) => p.territory === 'spain',
  );
  const entered =
    input.permits ??
    periods
      ?.filter(
        (p) =>
          !['unclassified', 'asylum-wait', 'temporary-only'].includes(p.kind),
      )
      .map((p) => ({
        from: p.from,
        to: p.to,
        study: ['study', 'training', 'volunteering'].includes(p.kind),
      }));
  const timeline = protectionTimeline(input);
  const conflict = timeline.conflicts.length > 0;
  // Only records with protection days need the published end date.
  const until = timeline.days.length
    ? protectionKnownUntil(input.simulationDate)
    : undefined;
  // Protection after the extension published by the simulation date is not
  // relied on; before Decision 2022/382 there was none to rely on.
  const known = until
    ? intersect(timeline.days, [
        [policy.values.temporaryProtectionFrom.value, until],
      ])
    : [];
  const later = subtract(timeline.days, known);
  // Renewed once here, so that every later filing date sees the same cards.
  // A permit with protection after it is not, however those days are read.
  const renewals = esWithRenewal(
    permitsWith(entered ?? [], timeline.days, timeline.invalid),
    input.simulationDate,
  ).filter((p) => p.assumed);
  const permitsFor = (tp: Range[], drop: Range[]) =>
    entered && [
      ...permitsWith(entered, tp, union([...timeline.invalid, ...drop])),
      ...renewals,
    ];
  const permits = permitsFor(known, later);
  const tripsRecorded =
    input.trips !== undefined || input.residence?.tripDetails !== undefined;
  const protection = {
    days: timeline.days.map(span),
    conflicts: timeline.conflicts.map(span),
    until,
  };
  const req: EsFullRequest = {
    ...input,
    permits: permits ?? [],
    trips: tripsWithFacts(input),
    route: input.route ?? 'general',
    protection,
    timeRecordsComplete:
      !conflict &&
      input.timeRecordsComplete !== false &&
      permits !== undefined &&
      tripsRecorded &&
      (input.permits !== undefined ||
        !periods?.some(
          (p) => p.kind === 'unclassified' || p.kind === 'temporary-only',
        )),
  };
  const hasProtection = timeline.days.length > 0;
  // Readings of the protection days that must agree with the counted one.
  const excluded = { ...req, permits: permitsFor([], timeline.days) ?? [] };
  const extended = later.length
    ? [{ ...req, permits: permitsFor(timeline.days, []) ?? [] }]
    : [];
  const targets = input.targets ?? ES_FULL_TARGETS,
    L = textFor(req);
  const paths: CountryPathway[] = [];
  // The permits and the EU history can each end with a card taken as renewed.
  const cards: (RenewedCard | undefined)[] = [];
  for (const target of new Set(targets)) {
    let p: CountryPathway;
    switch (target) {
      case 'N':
        cards.push(renewedCard(req.permits));
        p = nationalityWithProtection(
          req,
          hasProtection ? [excluded, ...extended] : [],
          input.route !== undefined,
          L,
        );
        break;
      case 'L': {
        cards.push(renewedCard(req.permits));
        const { path, unsure } = protectionAware(
          req,
          [
            ...(hasProtection &&
            req.simulationDate <
              policy.values.temporaryProtectionLongTermFrom.value
              ? [excluded]
              : []),
            ...extended,
          ],
          (r) => residencePath(r, spainTimeline(r).pathways[0], 'L'),
        );
        p = hasProtection
          ? withRow(
              path,
              check(
                L,
                'ES-L15',
                `乌克兰临时保护（Decisión 2022/382）期间全额计入国内长居所需年限，并与之后的许可累计。计入与否、或${until ? `模拟日已公布期限（${until}）之后` : '模拟日之后才开始（当时尚无该制度）'}的保护会改变结论时待确认。`,
                `Time under Ukraine temporary protection (Decision 2022/382) counts in full towards national long-term residence and adds to any later permit. Unconfirmed where the outcome depends on counting it, or on protection ${until ? `after the end date published by the simulation date (${until})` : 'from after the simulation date, when the regime did not yet exist'}.`,
                unsure ? undefined : true,
                [
                  ...policy.values.temporaryProtectionLongTermFrom.sources,
                  ...policy.values.temporaryProtectionFrom.sources,
                  ...policy.values.temporaryProtectionTerms.sources,
                  { srcId: 'SRC-083', locator: 'art. 183.1 (p133)' },
                ],
                ['PD-435'],
              ),
            )
          : path;
        break;
      }
      case 'E': {
        const eu = {
          ...req,
          timeRecordsComplete:
            !conflict &&
            input.timeRecordsComplete !== false &&
            (input.permits !== undefined || !!input.residence?.periods) &&
            tripsRecorded,
        };
        // The EU history, or the permit list when there is none, with the protection days.
        const history: EsEuPeriod[] =
          input.residence?.periods ??
          (entered ?? []).map((q) => ({
            from: q.from,
            to: q.to,
            territory: 'spain' as const,
            kind: q.study ? 'study' : 'residence',
          }));
        const periodsAs = (kind: EsEuPeriod['kind']) =>
          hasProtection
            ? [
                ...periodsWith(
                  history,
                  known,
                  kind,
                  union([...timeline.invalid, ...later]),
                ),
                ...later.map((r) =>
                  withRange<EsEuPeriod>(
                    {
                      from: r[0],
                      territory: 'spain',
                      kind: 'temporary-protection',
                    },
                    r,
                  ),
                ),
              ].sort(byStart)
            : input.residence?.periods;
        // As for the permits above.
        const renewed = esPeriodsWithRenewal(
          periodsAs('temporary-protection') ?? [],
          req.simulationDate,
        ).filter((q) => q.assumed);
        const withKind = (kind: EsEuPeriod['kind']) => {
          const periods = periodsAs(kind);
          return {
            ...eu,
            residence: {
              ...input.residence,
              periods: periods && [...periods, ...renewed],
            },
          };
        };
        // Directive 2003/109 art. 4.2 excludes only art. 3.2.e–f periods; nothing
        // says whether past protection counts after a change of status (PD-435).
        // ES-E11 concerns past protection after a change of status, not
        // protection still held on the filing day (ES-E10).
        const day = req.simulationDate;
        const heldOnFiling =
          !!until &&
          day <= until &&
          covers(timeline.days, day) &&
          !covers(timeline.conflicts, day);
        const counted = withKind('temporary-protection');
        cards.push(renewedCard(counted.residence.periods ?? req.permits));
        const { path, unsure } = protectionAware(
          counted,
          hasProtection && !heldOnFiling ? [withKind('residence')] : [],
          (r) => residencePath(r, spainTimeline(r).pathways[0], 'E'),
        );
        p = unsure
          ? withRow(
              path,
              check(
                L,
                'ES-E11',
                '转为其他许可后，既往临时保护期间能否计入欧盟长居年限没有直接规定；计入与不计的结论不同。',
                'Nothing says directly whether past temporary protection counts towards EU long-term residence after a change of status, and counting it changes the outcome.',
                undefined,
                [
                  {
                    srcId: 'SRC-331',
                    locator: 'Directiva 2003/109/CE arts. 3.2.b, 4.2',
                  },
                  { srcId: 'SRC-083', locator: 'art. 176.a (p128)' },
                ],
                ['PD-435'],
              ),
            )
          : path;
        break;
      }
      case 'M':
      case 'F':
        p = mobilityPath(req, target);
        break;
      case 'R-N':
      case 'R-E':
        p = recoveryPath(req, target);
        break;
      case 'U':
        p = freeMovementPath({
          ...req,
          timeRecordsComplete:
            input.timeRecordsComplete !== false && tripsRecorded,
        });
        break;
    }
    if (target === 'L' || target === 'E' || target === 'M') {
      const docs = longTermDocuments(req, target);
      p.checks.push(...docs);
      p.pendingDetails = [
        ...new Set([
          ...(p.pendingDetails ?? []),
          ...docs.flatMap((c) => c.pendingDetails ?? []),
        ]),
      ];
    }
    const filedOn =
      (target === 'M'
        ? req.mobility?.holder?.filedOn
        : target === 'F'
          ? req.mobility?.family?.filedOn
          : undefined) ?? req.simulationDate;
    if (
      target !== 'U' &&
      target !== 'N' &&
      filedOn < policy.values.residenceLawFrom.value
    ) {
      const version = check(
        L,
        'ES-TRANSITION',
        '历史申请须核对递交时有效的规则及过渡选择。',
        'Verify the law in force when the historical application was filed and any transitional election.',
        undefined,
        policy.values.residenceLawFrom.sources,
      );
      p = {
        id: p.id,
        title: p.title,
        checks: [version],
        decidedBy: [version.id],
        status: 'UNKNOWN',
        assumptions: [],
      };
    }
    if (conflict && (target === 'N' || target === 'L' || target === 'E'))
      p = withRow(
        p,
        check(
          L,
          'ES-TP-RECORDS',
          '许可简表与欧盟居住期间对同一段临时保护的分类不一致，请核对后统一填写。',
          'The permit list and the EU residence history classify the same temporary protection period differently. Check and make them match.',
          undefined,
          [
            { srcId: 'SRC-541', locator: 'Instrucción sexta (p8)' },
            { srcId: 'SRC-331', locator: 'Directiva 2003/109/CE art. 3.2.b' },
          ],
          ['PD-435'],
        ),
      );
    paths.push(p);
    // If the claimed reduction is uncertain, show the independent general route.
    if (
      target === 'N' &&
      req.route !== 'general' &&
      p.checks.some((c) => c.pendingDetails?.includes('PD-280'))
    ) {
      const generalReq = { ...req, route: 'general' as const };
      const alternative = nationalityWithProtection(
        generalReq,
        hasProtection
          ? [excluded, ...extended].map((v) => ({
              ...v,
              route: 'general' as const,
            }))
          : [],
        true,
        L,
      );
      paths.push({
        ...alternative,
        id: 'ES-NATIONALITY-GENERAL',
        title: L(
          '入籍（一般居住年限）',
          'Citizenship by residence (general period)',
        ),
      });
    }
  }
  return {
    policyAsOf: policy.asOf,
    columns: [
      {
        id: policy.ruleSetId,
        title: L('西班牙现行法律', 'Spanish law in force'),
        pathways: paths,
      },
    ],
    ...renewedCards(cards),
  };
}
