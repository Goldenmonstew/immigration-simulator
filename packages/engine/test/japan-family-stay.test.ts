import { evaluateJapanFull, type JpFullRequest } from '../src';
import {
  japanFamilyStay2027_04,
  japanRevocation2027_04,
} from '@uk-immigration/policy-data';
import { expect, test } from 'vitest';

const from = japanFamilyStay2027_04.effectiveFrom.value;
const before = '2027-03-31';
const after = '2027-04-02';
const base: JpFullRequest = {
  simulationDate: from,
  stayStart: '',
  trips: [],
  locale: 'en',
};
const reformId = japanRevocation2027_04.ruleSetId;

test.each([
  ['transfer', 'MET', 'MET'],
  ['specifiedSkilled2', 'MET', 'MET'],
  ['familyStayOtherQualified', 'MET', 'MET'],
  ['specifiedSkilled1', 'NOT_MET', 'NOT_MET'],
  ['technicalIntern1', 'NOT_MET', 'NOT_MET'],
  ['technicalIntern2or3', 'NOT_MET', 'NOT_MET'],
  ['transfer2', 'NOT_MET', 'NOT_MET'],
  ['ikuseiShuro', 'NOT_MET', 'NOT_MET'],
  ['familyStayNoQualifyingStatus', 'NOT_MET', 'NOT_MET'],
] as const)(
  'SRC-110/SRC-441: %s uses the family stay sponsor scope in force on the assessment day',
  (sponsorStatus, beforeResult, afterResult) => {
    for (const [date, expected, source] of [
      [before, beforeResult, 'SRC-110'],
      [from, afterResult, 'SRC-441'],
      [after, afterResult, 'SRC-441'],
    ] as const) {
      const result = evaluateJapanFull({
        ...base,
        simulationDate: date,
        applicationDate: date,
        familyStay: { selected: true, sponsorStatus, sponsorStatusOn: date },
      });
      expect(result.columns.map(({ id }) => id)).toEqual([reformId]);
      const [path] = result.columns[0].pathways;
      expect(path.status).toBe(expected);
      expect(path.earliestDate).toBeUndefined();
      expect(path.summary).toContain(date);
      const [condition] = path.checks;
      expect(condition.status).toBe(expected);
      expect(condition.sources[0].srcId).toBe(source);
      expect(condition.sources[0].locator).toContain('家族滞在');
      expect(condition.explanation.includes('did not yet exist')).toBe(
        date < from &&
          (sponsorStatus === 'transfer2' || sponsorStatus === 'ikuseiShuro'),
      );
      expect(
        condition.explanation.includes(
          'transitional Technical Intern Training',
        ),
      ).toBe(
        date >= from &&
          (sponsorStatus === 'technicalIntern1' ||
            sponsorStatus === 'technicalIntern2or3'),
      );
    }
  },
);

test.each([
  ['transfer', 'MET'],
  ['specifiedSkilled2', 'MET'],
  ['familyStayOtherQualified', 'MET'],
  ['specifiedSkilled1', 'NOT_MET'],
  ['technicalIntern1', 'NOT_MET'],
  ['technicalIntern2or3', 'NOT_MET'],
  ['transfer2', 'NOT_MET'],
  ['ikuseiShuro', 'NOT_MET'],
  ['familyStayOtherExcluded', 'NOT_MET'],
  [undefined, 'UNKNOWN'],
] as const)(
  'SRC-673: simultaneous COE evaluates proposed status %s',
  (intendedStatus, expected) => {
    for (const date of [before, from, after]) {
      for (const intendedStatusOn of [date, undefined, '2027-03-30']) {
        const result = evaluateJapanFull({
          ...base,
          simulationDate: date,
          applicationDate: date,
          familyStay: {
            selected: true,
            simultaneousCoe: true,
            sponsorStatus: 'familyStayNoQualifyingStatus',
            sponsorStatusOn: date,
            intendedStatus,
            intendedStatusOn,
          },
        });
        const [condition] = result.columns[0].pathways[0].checks;
        expect(condition.status).toBe(
          intendedStatusOn === date ? expected : 'UNKNOWN',
        );
        expect(condition.sources).toEqual(
          expect.arrayContaining([
            japanFamilyStay2027_04.simultaneousCoeSource,
            expect.objectContaining({
              srcId: date < from ? 'SRC-110' : 'SRC-441',
            }),
          ]),
        );
        expect(condition.title).toContain('simultaneous COE');
        expect(condition.explanation).toContain(
          'assumes the sponsor is granted',
        );
        if (!intendedStatus || intendedStatusOn !== date)
          expect(condition.pendingDetails).toEqual(['PD-540']);
      }
    }
  },
);

test.each([undefined, false])(
  'existing sponsor assessment ignores proposed status when simultaneous COE is %s',
  (simultaneousCoe) => {
    const existing: JpFullRequest = {
      ...base,
      familyStay: {
        selected: true,
        sponsorStatus: 'transfer',
        sponsorStatusOn: from,
      },
    };
    expect(
      evaluateJapanFull({
        ...existing,
        familyStay: {
          ...existing.familyStay,
          simultaneousCoe,
          intendedStatus: 'familyStayOtherExcluded',
          intendedStatusOn: from,
        },
      }),
    ).toEqual(evaluateJapanFull(existing));
  },
);

test.each([
  [before, before, false],
  [before, from, true],
  [before, after, true],
  [from, from, false],
  [from, after, false],
  [after, after, false],
  [undefined, from, false],
  [undefined, after, false],
] as const)(
  'SRC-672 Supplementary Arts. 3, 7 and 8: PD-540 for filing %s and simulation %s',
  (applicationDate, simulationDate, crossesCommencement) => {
    for (const pending of [undefined, true, false]) {
      for (const dateMatches of [true, false]) {
        const [column] = evaluateJapanFull({
          ...base,
          applicationDate,
          simulationDate,
          familyStay: {
            selected: true,
            sponsorStatus: 'transfer',
            sponsorStatusOn: applicationDate ?? simulationDate,
            pending,
            pendingOn: dateMatches ? simulationDate : undefined,
            pendingForFilingOn: applicationDate,
          },
        }).columns;
        const [path] = column.pathways;
        const [sponsor, transition] = path.checks;
        expect(sponsor.status).toBe('MET');
        const needsConfirmation =
          crossesCommencement && !(dateMatches && pending === false);
        if (needsConfirmation) {
          expect(sponsor.title).toContain('filing date');
          expect(transition).toMatchObject({
            id: 'jp.family-stay.pending-transition',
            status: 'UNKNOWN',
            sources: expect.arrayContaining([
              expect.objectContaining({
                srcId: 'SRC-672',
                locator:
                  expect.stringContaining('附則第1条、第3条、第7条、第8条'),
              }),
              expect.objectContaining({ srcId: 'SRC-555' }),
            ]),
            pendingDetails: ['PD-540'],
          });
          expect(
            transition.explanation.startsWith('The application was filed'),
          ).toBe(dateMatches && pending === true);
          expect(transition.explanation).toContain(simulationDate);
          expect(path.summary).toContain('confirmation');
          expect(path.pendingDetails).toEqual(['PD-540']);
        } else {
          expect(transition).toBeUndefined();
          expect(path.pendingDetails).toEqual([]);
        }
        expect(path.status).toBe(needsConfirmation ? 'UNKNOWN' : 'MET');
      }
    }
  },
);

test.each([
  {},
  { sponsorStatus: 'transfer' },
  { sponsorStatus: 'familyStayNoQualifyingStatus', sponsorStatusOn: before },
  { sponsorStatus: 'transfer2', sponsorStatusOn: after },
] as const)(
  'PD-540: missing or differently dated sponsor evidence stays unknown: %j',
  (evidence) => {
    const result = evaluateJapanFull({
      ...base,
      familyStay: { selected: true, ...evidence },
    });
    expect(result.columns[0].pathways[0].checks[0]).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-540'],
    });
  },
);

test('inactive sponsor evidence is ignored in both engine columns', () => {
  const pr: JpFullRequest = {
    ...base,
    stayStart: '2015-01-01',
    permanentResidence: { routes: [{ route: 'child' }] },
  };
  const current = evaluateJapanFull(pr);
  const evidence = {
    sponsorStatus: 'ikuseiShuro',
    sponsorStatusOn: from,
  } as const;
  expect(
    evaluateJapanFull({ ...pr, familyStay: { selected: false, ...evidence } }),
  ).toEqual(current);
  expect(evaluateJapanFull({ ...pr, familyStay: evidence })).toEqual(current);
  const optedIn = { ...pr, familyStay: { selected: true, ...evidence } };
  const result = evaluateJapanFull(optedIn);
  expect(result.columns[0]).toEqual(current.columns[0]);
  expect(result.columns[1].pathways.slice(0, -1)).toEqual(
    current.columns[1].pathways,
  );
  expect(
    evaluateJapanFull(optedIn, undefined, { currentLawOnly: true }).columns,
  ).toEqual([current.columns[0]]);
});
