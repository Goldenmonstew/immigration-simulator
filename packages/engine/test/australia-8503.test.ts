import { expect, test } from 'vitest';
import type { AuVisa } from '../src/australia';
import { checker, withNoFurtherStay } from '../src/australia-check';
import type { AuFullRequest } from '../src/australia-full';

type Answer = AuFullRequest['noFurtherStay'];
const answers: Answer[] = [
  undefined,
  'clear',
  'waived-general',
  'waived-skilled',
  'waived',
  'waiver-pending',
  'barred',
];
const M = 'MET';
const N = 'NOT_MET';
const U = 'UNKNOWN';

// SRC-069 s 46(1A), SRC-680 regs 2.05 and 2.07AG, SRC-681.
// Columns: a proven bar, uncertain approval timing, one/multiple records with
// an unanswered waiver, and one/multiple records with effective approvals.
const onshore = [
  [N, U, U, U, U, U], // Unanswered summary: other No Further Stay conditions remain unverified.
  [N, U, U, U, M, M], // Clear: a summary cannot displace a proved or uncertain visitor bar.
  [N, U, M, U, M, M], // General waiver: can identify one otherwise unanswered visa.
  [N, N, N, N, N, N], // Skilled waiver: reg 2.07AG(1) excludes this visa class.
  [N, U, U, U, M, U], // Unspecified basis: a unique effective approval resolves the basis.
  [N, U, N, U, M, U], // Pending: a unique match identifies whether there was a waiver.
  [N, N, N, N, N, N], // Barred: the summary identifies an outstanding applicable restriction.
];
const skilled = [
  [N, U, U, U, U, U],
  [N, U, U, U, M, M],
  [N, U, M, U, M, M],
  [N, U, M, U, M, M],
  [N, U, M, U, M, M],
  [N, U, N, U, M, U],
  [N, N, N, N, N, N],
];

const lodgement = '2026-12-04';
const rows = [
  undefined,
  'not-waived',
  'waived-general',
  'waived-skilled',
].flatMap((waiver) =>
  [undefined, '2026-12-02', lodgement, '2026-12-05'].map((date) => ({
    waiver: waiver as AuVisa['visitorWaiver'],
    date,
  })),
);
const histories = rows.flatMap((first) => [
  [first],
  ...rows.map((second) => [first, second]),
]);

function visaHistory(history: typeof rows): AuVisa[] {
  return history.map(({ waiver, date }, i) => ({
    subclass: i === 0 ? '601' : '651',
    from: i === 0 ? '2026-11-29' : '2026-12-01',
    visitorApplicationDate: '2026-11-28',
    visitorWaiver: waiver,
    visitorWaiverDate: date,
  }));
}

function column(history: typeof rows, countsSkilled: boolean) {
  const approvals = history.filter(({ waiver }) =>
    waiver?.startsWith('waived-'),
  );
  if (
    history.some(({ waiver }) => waiver === 'not-waived') ||
    approvals.some(
      ({ date, waiver }) =>
        (date && date > lodgement) ||
        (!countsSkilled &&
          date &&
          date < lodgement &&
          waiver === 'waived-skilled'),
    )
  )
    return 0;
  if (approvals.some(({ date }) => !date || date === lodgement)) return 1;
  if (approvals.length < history.length) return history.length === 1 ? 2 : 3;
  return history.length === 1 ? 4 : 5;
}

const base = {
  firstArrival: '2026-11-30',
  trips: [],
  simulationDate: lodgement,
  locationAtApplication: 'onshore',
} satisfies AuFullRequest;
const baseCheck = () =>
  checker('en')('valid', true, '', '', '', '', 'SRC-069', 's 46(1A)');

test.each(['proposed-820', 'original-820', '186'] as const)(
  '%s evaluates all summary answers, waiver records and dates for one or two relevant visitor visas',
  (context) => {
    for (const [i, general] of answers.entries()) {
      for (const [j, partner] of answers.entries()) {
        for (const history of histories) {
          const countsSkilled = context === '186';
          const effectiveAnswer = countsSkilled
            ? i
            : context === 'proposed-820' && j === 0
              ? i
              : j;
          const table = countsSkilled ? skilled : onshore;
          const check = withNoFurtherStay(
            {
              ...base,
              noFurtherStay: general,
              partner: { stream: 'onshore', noFurtherStay: partner },
              ...(context === 'original-820' && {
                simulationDate: '2026-12-10',
                partnerApplication: { stream: 'onshore', lodged: lodgement },
              }),
              visas: visaHistory(history),
            },
            baseCheck(),
            countsSkilled ? 'AU-186-DE' : 'AU-PARTNER',
          );
          const expected =
            table[effectiveAnswer][column(history, countsSkilled)];
          expect(
            check.status,
            JSON.stringify({ general, partner, history }),
          ).toBe(expected);
          if (expected === N) expect(check.pendingDetails).toBeUndefined();
        }
      }
    }
  },
);

test.each(['AU-186-DE', 'AU-858', 'AU-PARTNER'] as const)(
  '%s lodgement offshore checks only class-limited approvals and their timing',
  (pathway) => {
    for (const general of answers) {
      for (const partner of answers) {
        for (const history of histories) {
          const limited = history.filter(
            ({ waiver }) => waiver === 'waived-skilled',
          );
          const summary =
            pathway === 'AU-PARTNER' ? (partner ?? general) : general;
          const limitedSummary =
            summary === 'waived' || summary === 'waived-skilled';
          const inForce = limited.some(({ date }) => date && date < lodgement);
          const uncertain = limited.some(
            ({ date }) => !date || date === lodgement,
          );
          const status =
            pathway !== 'AU-186-DE' && (inForce || uncertain || limitedSummary)
              ? U
              : M;
          const result = withNoFurtherStay(
            {
              ...base,
              locationAtApplication: 'offshore',
              noFurtherStay: general,
              partner: { stream: 'offshore', noFurtherStay: partner },
              visas: visaHistory(history),
            },
            baseCheck(),
            pathway,
          );
          // For old links without a read per-visa answer, retain the shared summary.
          const old = pathway !== 'AU-186-DE' && limited.length === 0;
          const legacy = general ?? partner;
          expect(result.status).toBe(
            old
              ? legacy === 'waived' || legacy === 'waived-skilled'
                ? U
                : M
              : status,
          );
          if (!old && pathway !== 'AU-186-DE') {
            expect(result.pendingDetails?.includes('PD-455') ?? false).toBe(
              inForce || limitedSummary,
            );
            expect(result.pendingDetails?.includes('PD-550') ?? false).toBe(
              uncertain,
            );
          }
        }
      }
    }
  },
);
