import { spainFull2026_11 as policy } from '@uk-immigration/policy-data';
import type {
  CountryCheck,
  CountryResult,
  CountryPathway,
} from './country-result';
import { addDays } from './dates';
import { textFor } from './rule';
import type { Lang } from './rule';
import { evaluateSpain } from './spain';
import type { EsPermit, EsRequest } from './spain';
import { nationalityPath } from './spain-nationality';
import type { EsNationalityFacts } from './spain-nationality';
import { residencePath, tripsWithFacts } from './spain-residence';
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
}

/** An omitted history is unanswered; an explicitly empty history is an answer. */
export type EsFullInput = Omit<EsFullRequest, 'route' | 'permits' | 'trips'> &
  Partial<Pick<EsRequest, 'route' | 'permits' | 'trips'>>;

type Span = { from: IsoDate; to?: IsoDate };
const overlaps = (a: Span, b: Span) =>
  (!a.to || b.from <= a.to) && (!b.to || a.from <= b.to);

/** Cut `row` at the edges of `spans`, saying for each piece whether a span covers it. */
function split<T extends Span>(row: T, spans: Span[]): [T, boolean][] {
  const cuts = new Set<IsoDate>();
  for (const s of spans.filter((s) => overlaps(row, s))) {
    if (s.from > row.from) cuts.add(s.from);
    if (s.to && (!row.to || s.to < row.to)) cuts.add(addDays(s.to, 1));
  }
  const starts = [row.from, ...[...cuts].sort()];
  return starts.map((from, i) => {
    const piece: T = { ...row, from };
    if (i + 1 < starts.length) piece.to = addDays(starts[i + 1], -1);
    return [piece, spans.some((s) => overlaps({ from, to: from }, s))];
  });
}

// Kinds a temporary protection permit may also be described as in the EU history.
const PROTECTION_COMPATIBLE: EsEuPeriod['kind'][] = [
  'residence',
  'unclassified',
  'temporary-protection',
];

/**
 * A temporary protection mark in either the permit list or the EU history
 * applies to both (PD-435). The mark against another explicit category for
 * the same span is a conflict.
 */
function classifyProtection(input: EsFullInput) {
  const permits = input.permits,
    periods = input.residence?.periods;
  if (!permits || !periods) return { permits, periods, conflict: false };
  const spanish = periods.filter((p) => p.territory === 'spain');
  const marked = permits.filter((p) => p.temporaryProtection);
  const listed = spanish.filter((p) => p.kind === 'temporary-protection');
  const conflict =
    marked.some((a) =>
      spanish.some(
        (b) => overlaps(a, b) && !PROTECTION_COMPATIBLE.includes(b.kind),
      ),
    ) ||
    listed.some((b) =>
      permits.some(
        (a) => overlaps(a, b) && (a.temporaryProtection === false || a.study),
      ),
    );
  return {
    conflict,
    permits: permits.flatMap((p) =>
      p.temporaryProtection !== undefined || p.study
        ? [p]
        : split(p, listed).map(([q, tp]) =>
            tp ? { ...q, temporaryProtection: true } : q,
          ),
    ),
    periods: periods.flatMap((p) =>
      p.territory === 'spain' &&
      (p.kind === 'residence' || p.kind === 'unclassified')
        ? split(p, marked).map(([q, tp]) =>
            tp ? { ...q, kind: 'temporary-protection' as const } : q,
          )
        : [p],
    ),
  };
}

/**
 * Decision 2022/382 applies from 2022-03-04 and is extended to 2028-03-04
 * (SRC-542). Earlier "protection" is not protection; with `end`, protection
 * after the published extension is not relied on.
 */
function withinDecision(permits: EsPermit[], end: boolean): EsPermit[] {
  const from = policy.values.temporaryProtectionFrom.value,
    until = policy.values.temporaryProtectionUntil.value;
  return permits.flatMap((p) => {
    if (!p.temporaryProtection) return [p];
    if (p.to && p.to < from) return [];
    const q = { ...p, from: p.from < from ? from : p.from };
    if (end && (!q.to || q.to > until)) q.to = until;
    return q.from <= (q.to ?? q.from) ? [q] : [];
  });
}

const outcome = (p: CountryPathway) =>
  JSON.stringify([
    p.status,
    p.earliestDate,
    p.pathwayCompletionDate,
    p.checks.map((c) => [c.id, c.status]),
  ]);

/**
 * Assess N or L with protection counted. When excluding it (for N always, for
 * L before SEM 2/2026), or relying on it after the published extension, would
 * change the outcome, the residence period is unknown (PD-435).
 */
function protectionAware(
  req: EsFullRequest,
  target: 'N' | 'L',
  extended: EsPermit[],
  run: (req: EsFullRequest) => CountryPathway,
): { path: CountryPathway; unsure: boolean } {
  const path = run(req);
  if (!req.permits.some((p) => p.temporaryProtection))
    return { path, unsure: false };
  const variants = [
    ...(target === 'N' ||
    req.simulationDate < policy.values.temporaryProtectionLongTermFrom.value
      ? [req.permits.filter((p) => !p.temporaryProtection)]
      : []),
    ...(JSON.stringify(extended) !== JSON.stringify(req.permits)
      ? [extended]
      : []),
  ];
  const base = outcome(path);
  if (variants.every((permits) => outcome(run({ ...req, permits })) === base))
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
  extended: EsPermit[],
  routeConfirmed: boolean,
  L: Lang,
): CountryPathway {
  const { path, unsure } = protectionAware(req, 'N', extended, (r) =>
    nationalityPath(r, evaluateSpain(r).pathways[1], routeConfirmed),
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
            ...policy.values.temporaryProtectionUntil.sources,
          ],
          ['PD-435'],
        ),
      )
    : path;
}

export function evaluateSpainFull(input: EsFullInput): CountryResult {
  const classified = classifyProtection(input);
  // The page may send the detailed EU history once for all three residence calculations.
  // An unclassified Spanish permission needs a decision before it can establish N/L time.
  const periods = input.residence?.periods?.filter(
    (p) => p.territory === 'spain',
  );
  const entered =
    classified.permits ??
    periods
      ?.filter(
        (p) =>
          !['unclassified', 'asylum-wait', 'temporary-only'].includes(p.kind),
      )
      .map((p) => ({
        from: p.from,
        to: p.to,
        study: ['study', 'training', 'volunteering'].includes(p.kind),
        ...(p.kind === 'temporary-protection'
          ? { temporaryProtection: true }
          : {}),
      }));
  const permits = entered && withinDecision(entered, true);
  const extended = withinDecision(entered ?? [], false);
  const tripsRecorded =
    input.trips !== undefined || input.residence?.tripDetails !== undefined;
  const conflict = classified.conflict;
  const req: EsFullRequest = {
    ...input,
    ...(classified.periods
      ? { residence: { ...input.residence, periods: classified.periods } }
      : {}),
    permits: permits ?? [],
    trips: tripsWithFacts(input),
    route: input.route ?? 'general',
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
  const targets = input.targets ?? ES_FULL_TARGETS,
    L = textFor(req);
  const pilot = targets.some((t) => t === 'N' || t === 'L' || t === 'E')
    ? evaluateSpain(req)
    : undefined;
  const paths: CountryPathway[] = [];
  for (const target of new Set(targets)) {
    let p: CountryPathway;
    switch (target) {
      case 'N':
        p = nationalityWithProtection(
          req,
          extended,
          input.route !== undefined,
          L,
        );
        break;
      case 'L': {
        const { path, unsure } = protectionAware(req, 'L', extended, (r) =>
          residencePath(r, evaluateSpain(r).pathways[0], 'L'),
        );
        p = req.permits.some((permit) => permit.temporaryProtection)
          ? withRow(
              path,
              check(
                L,
                'ES-L15',
                '乌克兰临时保护（Decisión 2022/382）期间全额计入国内长居所需年限，并与之后的许可累计。计入与否、或 2028-03-04 之后的保护会改变结论时待确认。',
                'Time under Ukraine temporary protection (Decision 2022/382) counts in full towards national long-term residence and adds to any later permit. Unconfirmed where the outcome depends on counting it, or on protection after 2028-03-04.',
                unsure ? undefined : true,
                [
                  ...policy.values.temporaryProtectionLongTermFrom.sources,
                  ...policy.values.temporaryProtectionFrom.sources,
                  ...policy.values.temporaryProtectionUntil.sources,
                  { srcId: 'SRC-083', locator: 'art. 183.1 (p133)' },
                ],
                ['PD-435'],
              ),
            )
          : path;
        break;
      }
      case 'E':
        p = residencePath(
          {
            ...req,
            timeRecordsComplete:
              !conflict &&
              input.timeRecordsComplete !== false &&
              (input.permits !== undefined || !!input.residence?.periods) &&
              tripsRecorded,
          },
          pilot!.pathways[0],
          target,
        );
        break;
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
        extended,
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
  };
}
