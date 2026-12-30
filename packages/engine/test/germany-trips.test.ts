import { describe, expect, test } from 'vitest';
import { evaluateGermanyFull, type DeFullRequest } from '../src/germany-full';
import type { DePermitKind } from '../src/germany';
import type { TitleReview, TitleTrip } from '../src/germany-mobility';

// A trip is judged once (§ 51 AufenthG): what the review of a document says
// and the settlement and naturalisation dates rest on the same answer.

type Row = {
  kind: DePermitKind;
  from: string;
  to?: string;
  renewing?: boolean;
};
const TIME = {
  R01: 'DE-C13',
  R02: 'DE-C15-time',
  R06: 'DE-C28',
  R07: 'DE-C55',
  R08: 'DE-C56-time',
} as const;
type Route = keyof typeof TIME;
const routes = Object.keys(TIME) as Route[];

const permit = (kind: DePermitKind, from: string, to?: string): Row => ({
  kind,
  from,
  ...(to && { to }),
});
const document = (
  row: Row,
  trips?: TitleTrip[],
  more: Partial<TitleReview> = {},
): TitleReview => ({
  kind: row.kind,
  from: row.from,
  validTo: row.to ?? null,
  noOtherLossEvent: true,
  continuingUnder81: !!row.renewing,
  trips,
  ...more,
});
/** Every question about a trip answered: temporary, nothing approved. */
const answered = (
  trip: TitleTrip,
  more: Partial<TitleTrip> = {},
): TitleTrip => ({
  ...trip,
  nonTemporary: false,
  approvedReturnBy: null,
  exception: 'none',
  ...more,
});

const assess = (
  permits: Row[],
  trips: { departed: string; returned: string }[],
  titles?: TitleReview[],
  more: Partial<DeFullRequest> = {},
) => {
  const { pathways } = evaluateGermanyFull({
    simulationDate: '2026-12-30',
    firstEntry: permits[0].from,
    permits,
    trips,
    contributionMonths: 60,
    marriedOn: '2015-01-01',
    trainedInGermany: false,
    mobility: { titles },
    routes: ['R00', ...routes],
    ...more,
  }).columns[0];
  const read = (route: Route) => {
    const p = pathways.find((x) => x.id === `DE-${route}`)!;
    const time = p.checks.find((c) => c.id === TIME[route])!;
    return { p, time, date: p.earliestDate ?? p.timeEarliestDate };
  };
  const current = read('R01').p.checks.find((c) => c.id === 'DE-C63-current')!;
  return {
    /** The review of the permit held on the simulation date. */
    held: current.status,
    current,
    retention: pathways.find((x) => x.id === 'DE-R00')!,
    /** What the trips did, as the timeline has it. */
    travel: pathways[0].checks[0],
    dates: Object.fromEntries(routes.map((r) => [r, read(r).date])),
    met: Object.fromEntries(routes.map((r) => [r, read(r).time.status])),
    time: (route: Route) => read(route).time,
    assumptions: (route: Route) => read(route).p.assumptions.join(''),
  };
};
const noDates = Object.fromEntries(routes.map((r) => [r, undefined]));
const notMet = Object.fromEntries(routes.map((r) => [r, 'NOT_MET']));

// Seven months, over the six of § 51 Abs. 1 Nr. 7.
const long = { departed: '2025-03-01', returned: '2025-10-01' };
const one = permit('skilled', '2022-01-01', '2028-12-31');

describe('the same trip under the document review and in the dates', () => {
  test.each([
    ['blank', undefined],
    ['the day before', '2025-09-14'],
    ['later than the new start', '2026-12-31'],
  ])(
    'a renewal during the trip is lost with the old card, its expiry %s',
    (_, to) => {
      const rows = [
        permit('skilled', '2022-01-01', to),
        permit('skilled', '2025-09-15', '2028-12-31'),
      ];
      const titles = [
        document(rows[0], [answered(long)], { validTo: to }),
        document(rows[1], []),
      ];
      const split = assess(rows, [long], titles);
      expect(split).toMatchObject({
        held: 'NOT_MET',
        dates: noDates,
        met: notMet,
      });
      expect(split.current.explanation).toContain('离境期间续期的');
      const whole = assess([one], [long], [document(one, [answered(long)])]);
      expect(whole).toMatchObject({
        held: 'NOT_MET',
        dates: noDates,
        met: notMet,
      });
    },
  );
});
