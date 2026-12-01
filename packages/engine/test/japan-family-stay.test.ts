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
