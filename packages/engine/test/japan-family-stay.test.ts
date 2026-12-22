import { evaluateJapanFull, type JpFullRequest } from '../src';
import {
  japanFamilyStay2027_04,
  japanRevocation2027_04,
} from '@uk-immigration/policy-data';
import { expect, test } from 'vitest';
import { expectSameFigures } from './helpers';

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
        const [sponsor] = path.checks;
        const transition = path.checks.find(
          ({ id }) => id === 'jp.family-stay.pending-transition',
        );
        expect(sponsor.status).toBe('MET');
        const needsConfirmation = crossesCommencement;
        const pendingDetail =
          dateMatches && pending === false ? 'PD-565' : 'PD-540';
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
            pendingDetails: [pendingDetail],
          });
          expect(
            transition!.explanation.startsWith('The application was filed'),
          ).toBe(dateMatches && pending === true);
          expect(transition!.explanation).toContain(simulationDate);
          expect(path.summary).toContain('confirmation');
          expect(path.pendingDetails).toEqual([pendingDetail]);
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

const filing = '2027-03-30';
const crossing: JpFullRequest = {
  ...base,
  applicationDate: filing,
  simulationDate: after,
  familyStay: {
    selected: true,
    pending: true,
    pendingOn: after,
    pendingForFilingOn: filing,
    sponsorStatus: 'familyStayNoQualifyingStatus',
    sponsorStatusOn: filing,
  },
};

function familyPath(request: JpFullRequest) {
  return evaluateJapanFull(request).columns[0].pathways[0];
}

test('PD-540 does not let an excluded filing-day sponsor determine an unresolved disposition', () => {
  const path = familyPath(crossing);
  expect(path.status).toBe('UNKNOWN');
  expect(path.summary).toContain('needs confirmation');
  expect(
    path.checks
      .filter(({ kind }) => kind === 'requirement')
      .map(({ status }) => status),
  ).toEqual(['NOT_MET', 'UNKNOWN']);
});

test.each([
  [undefined, 'UNKNOWN', 'UNKNOWN', 'PD-565'],
  ['2027-03-29', 'UNKNOWN', 'UNKNOWN', 'PD-565'],
  ['2027-04-03', 'UNKNOWN', 'UNKNOWN', 'PD-565'],
  [filing, 'NOT_MET', 'MET', undefined],
  [before, 'UNKNOWN', 'MET', undefined],
  [from, 'UNKNOWN', 'UNKNOWN', 'PD-540'],
  [after, 'UNKNOWN', 'UNKNOWN', 'PD-540'],
] as const)(
  'PD-540/565: an already disposed application with decision date %s',
  (decisionOn, status, transition, pendingDetail) => {
    const request: JpFullRequest = {
      ...crossing,
      familyStay: {
        ...crossing.familyStay,
        pending: false,
        decisionOn,
        decisionForFilingOn: filing,
      },
    };
    const path = familyPath(request);
    expect(path.status).toBe(status);
    expect(path.checks[1].status).toBe(transition);
    expect(path.checks[1].pendingDetails).toEqual(
      pendingDetail ? [pendingDetail] : undefined,
    );
    if (decisionOn === before) {
      const decided = familyPath({
        ...request,
        familyStay: {
          ...request.familyStay,
          sponsorStatus: 'transfer',
          sponsorStatusOn: before,
        },
      });
      expect(decided.status).toBe('MET');
      expect(decided.checks[0].title).toContain('decision date');
      expect(decided.checks[0].sources[0].srcId).toBe('SRC-110');
    }
  },
);

test.each([
  [undefined, false],
  ['2027-03-29', false],
  [filing, true],
  [before, true],
  [from, false],
  [after, false],
  ['2027-04-03', false],
] as const)(
  'SRC-673 keeps the proposed status for a simultaneous COE with decision date %s',
  (decisionOn, resolved) => {
    for (const [intendedStatus, intendedStatusOn, expected] of [
      ['transfer', filing, 'MET'],
      ['specifiedSkilled1', filing, 'NOT_MET'],
      ['transfer', before, 'UNKNOWN'],
      [undefined, undefined, 'UNKNOWN'],
    ] as const) {
      const path = familyPath({
        ...crossing,
        familyStay: {
          ...crossing.familyStay,
          simultaneousCoe: true,
          pending: false,
          decisionOn,
          decisionForFilingOn: filing,
          sponsorStatusOn: decisionOn,
          intendedStatus,
          intendedStatusOn,
        },
      });
      const [sponsor, transition] = path.checks;
      expect(sponsor.status).toBe(expected);
      expect(sponsor.sources).toContainEqual(
        japanFamilyStay2027_04.simultaneousCoeSource,
      );
      expect(sponsor.sources).toContainEqual(
        japanFamilyStay2027_04.sponsorScope.sources[0],
      );
      expect(transition.status).toBe(resolved ? 'MET' : 'UNKNOWN');
      expect(path.status).toBe(resolved ? expected : 'UNKNOWN');
      if (resolved) {
        expect(path.summary).toContain(`provision in force on ${decisionOn}`);
        expect(path.summary).toContain('proposed sponsor status');
      }
    }
  },
);

test.each([
  [true, undefined, false, false, 'MET', 'MET'],
  [true, undefined, true, false, 'UNKNOWN', 'UNKNOWN'],
  [true, undefined, false, true, 'UNKNOWN', 'UNKNOWN'],
  [false, from, false, false, 'MET', 'MET'],
  [false, after, false, false, 'MET', 'MET'],
] as const)(
  'SRC-672 Art. 8(2)(i) checks the dependent’s former Technical Intern change (%s %s %s %s)',
  (pending, decisionOn, simultaneousCoe, staleAnswer, expected, transition) => {
    for (const oldInternChange of [undefined, false, true]) {
      const answers = {
        selected: true,
        pending,
        pendingOn: after,
        pendingForFilingOn: filing,
        decisionOn,
        decisionForFilingOn: filing,
        simultaneousCoe,
        oldInternChange,
        oldInternForFilingOn: staleAnswer ? before : filing,
        sponsorStatus: 'transfer',
        sponsorStatusOn:
          oldInternChange === true ? (decisionOn ?? filing) : filing,
        intendedStatus: 'transfer',
        intendedStatusOn: filing,
      } as const;
      const path = familyPath({ ...crossing, familyStay: answers });
      expect(path.status).toBe(oldInternChange === true ? expected : 'UNKNOWN');
      expect(path.checks[1].status).toBe(
        oldInternChange === true ? transition : 'UNKNOWN',
      );
      if (path.checks[1].status === 'MET') {
        expect(path.checks[1].sources).toContainEqual(
          japanFamilyStay2027_04.oldInternChangeSource,
        );
        expect(path.checks[0].sources[0].srcId).toBe('SRC-110');
        expect(
          familyPath({
            ...crossing,
            familyStay: { ...answers, sponsorStatus: 'specifiedSkilled1' },
          }).status,
        ).toBe('NOT_MET');
        if (decisionOn) {
          const newerSponsor = familyPath({
            ...crossing,
            familyStay: { ...answers, sponsorStatus: 'transfer2' },
          });
          expect(newerSponsor.status).toBe('UNKNOWN');
          expect(newerSponsor.checks[0].pendingDetails).toEqual(['PD-566']);
        }
      }
    }
  },
);

test.each([
  [undefined, true, false, 'UNKNOWN'],
  ['japaneseLanguageInstitution', undefined, false, 'UNKNOWN'],
  ['japaneseLanguageInstitution', false, false, 'UNKNOWN'],
  ['japaneseLanguageInstitution', true, false, 'NOT_MET'],
  ['japaneseLanguageInstitution', false, true, 'NOT_MET'],
  ['otherEducationInstitution', undefined, false, 'MET'],
  ['otherEducationInstitution', undefined, true, 'MET'],
] as const)(
  'SRC-706 Q41 checks Student institution %s and entry evidence %s (simultaneous %s)',
  (studentInstitution, joiningFromAbroad, simultaneousCoe, expected) => {
    for (const day of [before, from, after]) {
      const path = familyPath({
        ...base,
        simulationDate: day,
        familyStay: {
          selected: true,
          simultaneousCoe,
          sponsorStatus: 'familyStayStudent',
          sponsorStatusOn: day,
          intendedStatus: 'familyStayStudent',
          intendedStatusOn: day,
          studentInstitution,
          studentInstitutionOn: day,
          studentInstitutionForIntended: simultaneousCoe,
          joiningFromAbroad,
          joiningForFilingOn: day,
        },
      });
      expect(path.status).toBe(expected);
      expect(path.checks[0].sources).toContainEqual(
        japanFamilyStay2027_04.studentSponsor.sources[0],
      );
      expect(path.checks[0].explanation).toContain('regardless of school type');
      expect(path.checks[0].pendingDetails).toEqual(
        expected === 'UNKNOWN' ? ['PD-567'] : undefined,
      );
    }
  },
);

test.each([
  ['2024-04-25', 'UNKNOWN'],
  ['2024-04-26', 'NOT_MET'],
] as const)(
  'SRC-452 guards Q41 historical classification on %s',
  (day, expected) => {
    const path = familyPath({
      ...base,
      simulationDate: day,
      familyStay: {
        selected: true,
        simultaneousCoe: true,
        intendedStatus: 'familyStayStudent',
        intendedStatusOn: day,
        studentInstitution: 'japaneseLanguageInstitution',
        studentInstitutionOn: day,
        studentInstitutionForIntended: true,
      },
    });
    expect(path.status).toBe(expected);
  },
);

test.each([
  ['2016-07-21', true, false, 'UNKNOWN'],
  ['2016-07-22', true, false, 'NOT_MET'],
  ['2023-07-31', true, false, 'NOT_MET'],
  ['2023-08-01', true, false, 'NOT_MET'],
  ['2024-04-25', true, false, 'NOT_MET'],
  ['2024-04-25', undefined, true, 'NOT_MET'],
  ['2024-04-25', false, false, 'UNKNOWN'],
  ['2024-04-25', undefined, false, 'UNKNOWN'],
  ['2024-04-26', true, false, 'NOT_MET'],
  ['2024-04-26', undefined, true, 'NOT_MET'],
  [after, true, false, 'NOT_MET'],
  [after, false, false, 'UNKNOWN'],
  [after, undefined, false, 'UNKNOWN'],
] as const)(
  'SRC-724/725/741/742 check a confirmed non-I/Ro course on %s (entry %s, simultaneous COE %s)',
  (day, joiningFromAbroad, simultaneousCoe, expected) => {
    // A non-language general course at a specialized training college is Ha.
    const path = familyPath({
      ...base,
      simulationDate: day,
      familyStay: {
        selected: true,
        simultaneousCoe,
        ...(simultaneousCoe
          ? { intendedStatus: 'familyStayStudent', intendedStatusOn: day }
          : { sponsorStatus: 'familyStayStudent', sponsorStatusOn: day }),
        studentInstitution: 'otherExcludedEducationInstitution',
        studentInstitutionOn: day,
        studentInstitutionForIntended: simultaneousCoe,
        joiningFromAbroad,
        joiningForFilingOn: day,
      },
    });
    const [sponsor] = path.checks;
    expect(path.status).toBe(expected);
    expect(sponsor.status).toBe(expected);
    const sourceId =
      day === '2016-07-21'
        ? undefined
        : day < '2023-08-01'
          ? 'SRC-724'
          : day < '2024-04-26'
            ? 'SRC-725'
            : day < '2026-04-01'
              ? 'SRC-741'
              : 'SRC-742';
    expect(
      sponsor.sources.find(({ srcId }) =>
        ['SRC-724', 'SRC-725', 'SRC-741', 'SRC-742'].includes(srcId),
      )?.srcId,
    ).toBe(sourceId);
    expect(sponsor.sources).not.toContainEqual(
      japanFamilyStay2027_04.studentSponsor.sources[0],
    );
    if (sourceId) expect(sponsor.explanation).toContain('landing criteria');
    if (day === after && !simultaneousCoe) {
      expect(sponsor.explanation.includes('applying in Japan')).toBe(
        joiningFromAbroad === false,
      );
      expect(sponsor.explanation.includes('Confirm whether')).toBe(
        joiningFromAbroad === undefined,
      );
    }
    expect(sponsor.pendingDetails).toEqual(
      expected === 'UNKNOWN' ? ['PD-567'] : undefined,
    );
  },
);

test.each([
  ['2016-07-21', 'historicalJapaneseCourseInScope', true, false, 'UNKNOWN'],
  ['2016-07-22', 'historicalJapaneseCourseInScope', undefined, false, 'MET'],
  ['2024-04-25', 'japaneseLanguageInstitution', true, true, 'UNKNOWN'],
  ['2024-04-25', 'historicalJapaneseCourseInScope', undefined, true, 'MET'],
  ['2024-04-25', 'historicalJapaneseCourseOutOfScope', true, false, 'NOT_MET'],
  [
    '2024-04-25',
    'historicalJapaneseCourseOutOfScope',
    undefined,
    true,
    'NOT_MET',
  ],
  ['2024-04-25', 'historicalJapaneseCourseOutOfScope', false, false, 'UNKNOWN'],
  [
    '2024-04-25',
    'historicalJapaneseCourseOutOfScope',
    undefined,
    false,
    'UNKNOWN',
  ],
  ['2024-04-26', 'historicalJapaneseCourseInScope', true, true, 'UNKNOWN'],
  ['2024-04-26', 'japaneseLanguageInstitution', true, true, 'NOT_MET'],
] as const)(
  'Student Japanese-language course on %s (%s, entry %s, joint COE %s)',
  (day, institution, joiningFromAbroad, simultaneousCoe, expected) => {
    const path = familyPath({
      ...base,
      simulationDate: day,
      familyStay: {
        selected: true,
        simultaneousCoe,
        sponsorStatus: 'familyStayStudent',
        sponsorStatusOn: day,
        intendedStatus: 'familyStayStudent',
        intendedStatusOn: day,
        studentInstitution: institution,
        studentInstitutionOn: day,
        studentInstitutionForIntended: simultaneousCoe,
        joiningFromAbroad,
        joiningForFilingOn: day,
      },
    });
    expect(path.status).toBe(expected);
  },
);

test.each([
  ['2017-05-31', '2017-06-01', false, 'SRC-724'],
  ['2017-07-31', '2017-08-01', false, 'SRC-724'],
  ['2017-08-31', '2017-09-01', false, 'SRC-724'],
  ['2017-10-31', '2017-11-01', false, 'SRC-724'],
  ['2019-03-31', '2019-04-01', false, 'SRC-724'],
  ['2020-03-31', '2020-04-01', false, 'SRC-724'],
  ['2020-08-28', '2020-08-29', false, 'SRC-724'],
  ['2022-10-31', '2022-11-01', false, 'SRC-724'],
  ['2022-11-13', '2022-11-14', false, 'SRC-724'],
  ['2023-07-31', '2023-08-01', false, 'SRC-725'],
  ['2024-04-25', '2024-04-26', true, 'SRC-741'],
  ['2024-06-09', '2024-06-10', false, 'SRC-741'],
  ['2025-09-29', '2025-09-30', false, 'SRC-741'],
  ['2025-10-15', '2025-10-16', false, 'SRC-741'],
  ['2026-03-31', '2026-04-01', true, 'SRC-742'],
  ['2026-11-15', '2026-11-16', false, 'SRC-742'],
] as const)(
  'course confirmation from %s to %s invalidates only on changed provisions (%s, %s)',
  (originalDecision, changedDecision, needsReconfirmation, source) => {
    const applicationDate = '2016-07-22';
    for (const [studentInstitution, expected] of [
      ['otherEducationInstitution', 'MET'],
      ['otherExcludedEducationInstitution', 'NOT_MET'],
    ] as const) {
      const checks = (
        decisionOn: string,
        studentInstitutionCriteriaOn?: string,
      ) =>
        familyPath({
          ...base,
          applicationDate,
          simulationDate: after,
          familyStay: {
            selected: true,
            simultaneousCoe: true,
            intendedStatus: 'familyStayStudent',
            intendedStatusOn: applicationDate,
            pending: false,
            pendingOn: after,
            pendingForFilingOn: applicationDate,
            decisionOn,
            decisionForFilingOn: applicationDate,
            studentInstitution,
            studentInstitutionOn: applicationDate,
            studentInstitutionForIntended: true,
            studentInstitutionCriteriaOn,
          },
        }).checks;
      expect(checks(originalDecision, originalDecision)[0].status).toBe(
        expected,
      );
      const [sponsor, transition] = checks(changedDecision, originalDecision);
      expect(sponsor.status).toBe(needsReconfirmation ? 'UNKNOWN' : expected);
      expect(sponsor.sources.map(({ srcId }) => srcId)).toContain(source);
      expect(transition.status).toBe('MET');
      expect(checks(changedDecision, changedDecision)[0].status).toBe(expected);
      expect(checks(changedDecision)[0].status).toBe(expected);
      expect(checks(originalDecision, changedDecision)[0].status).toBe(
        needsReconfirmation ? 'UNKNOWN' : expected,
      );
    }
  },
);

test('2027 Act transition does not split the SRC-742 course version', () => {
  const applicationDate = before;
  const [sponsor, transition] = familyPath({
    ...base,
    applicationDate,
    simulationDate: after,
    familyStay: {
      selected: true,
      sponsorStatus: 'familyStayStudent',
      sponsorStatusOn: from,
      pending: false,
      pendingOn: after,
      pendingForFilingOn: applicationDate,
      decisionOn: from,
      decisionForFilingOn: applicationDate,
      oldInternChange: true,
      oldInternForFilingOn: applicationDate,
      studentInstitution: 'otherEducationInstitution',
      studentInstitutionOn: from,
      studentInstitutionForIntended: false,
      studentInstitutionCriteriaOn: before,
    },
  }).checks;
  expect(sponsor.status).toBe('MET');
  expect(transition.status).toBe('MET');
  expect(sponsor.sources.map(({ srcId }) => srcId)).toContain('SRC-742');
});

const courseBoundaries = [
  ['2023-07-31', 'SRC-724', 0],
  ['2023-08-01', 'SRC-725', 0],
  ['2024-04-25', 'SRC-725', 0],
  ['2024-04-26', 'SRC-741', 1],
  ['2026-03-31', 'SRC-741', 1],
  ['2026-04-01', 'SRC-742', 2],
  [before, 'SRC-742', 2],
  [from, 'SRC-760', 2],
  [after, 'SRC-760', 2],
] as const;

test.each(
  courseBoundaries.flatMap(([filing, filingSource, filingCourse], index) =>
    courseBoundaries
      .slice(index)
      .map(([decision, decisionSource, decisionCourse]) => ({
        filing,
        decision,
        source:
          filing < from && (decision < from || filingCourse !== decisionCourse)
            ? decisionSource
            : filingSource === 'SRC-760'
              ? 'SRC-742'
              : filingSource,
        changed: filingCourse !== decisionCourse,
        unresolvedTransition: filing < from && decision >= from,
      })),
  ),
)(
  'joint Student COE filed $filing and decided $decision uses $source',
  ({ filing, decision, source, changed, unresolvedTransition }) => {
    for (const [studentInstitution, expected] of [
      ['otherEducationInstitution', 'MET'],
      ['otherExcludedEducationInstitution', 'NOT_MET'],
    ] as const) {
      const path = (studentInstitutionCriteriaOn?: string) =>
        familyPath({
          ...base,
          applicationDate: filing,
          simulationDate: after,
          familyStay: {
            selected: true,
            simultaneousCoe: true,
            intendedStatus: 'familyStayStudent',
            intendedStatusOn: filing,
            pending: false,
            pendingOn: after,
            pendingForFilingOn: filing,
            decisionOn: decision,
            decisionForFilingOn: filing,
            studentInstitution,
            studentInstitutionOn: filing,
            studentInstitutionForIntended: true,
            studentInstitutionCriteriaOn,
          },
        });
      const confirmed = path(decision);
      expect(confirmed.checks[0].status).toBe(expected);
      expect(confirmed.checks[0].sources.map(({ srcId }) => srcId)).toContain(
        source,
      );
      expect(confirmed.status).toBe(
        unresolvedTransition ? 'UNKNOWN' : expected,
      );
      expect(path(filing).checks[0].status).toBe(
        changed ? 'UNKNOWN' : expected,
      );
      expect(path().checks[0].status).toBe(
        changed && unresolvedTransition ? 'UNKNOWN' : expected,
      );
      if (unresolvedTransition)
        expect(confirmed.checks[1].status).toBe('UNKNOWN');
    }
  },
);

test.each([
  ['2027-03-18', '2027-03-18', false],
  ['2027-03-19', '2027-03-19', true],
  // Filed before the ordinance and still pending: it has no transitional rule (PD-699).
  ['2027-03-18', after, false],
] as const)(
  'SRC-849: a Dependent application filed on %s, seen on %s, lists documents from the dependent and the sponsor (%s)',
  (applicationDate, simulationDate, listed) => {
    const pending = simulationDate >= from;
    const request = {
      ...base,
      applicationDate,
      simulationDate,
      familyStay: {
        selected: true,
        sponsorStatus: 'transfer',
        sponsorStatusOn: applicationDate,
        ...(pending && {
          pending,
          pendingOn: simulationDate,
          pendingForFilingOn: applicationDate,
        }),
      },
    } satisfies JpFullRequest;
    const path = familyPath(request);
    // The documents do not change the assessment.
    expect(path.status).toBe(pending ? 'UNKNOWN' : 'MET');
    expect(path.checks[0]).toMatchObject({
      id: 'jp.family-stay.sponsor-status',
      status: 'MET',
    });
    const documents = path.checks.find(
      ({ id }) => id === 'jp.family-stay.documents',
    );
    expect(documents !== undefined).toBe(listed);
    if (documents) {
      expect(documents).toMatchObject({ kind: 'information', status: 'MET' });
      expect(documents.explanation).toContain(
        'both the dependent and the sponsor submit documents',
      );
      expect(documents.sources.map(({ srcId }) => srcId)).toEqual([
        'SRC-849',
        'SRC-849',
        'SRC-850',
      ]);
    }
    expectSameFigures(
      evaluateJapanFull({ ...request, locale: 'zh-CN' }),
      evaluateJapanFull(request),
    );
  },
);
