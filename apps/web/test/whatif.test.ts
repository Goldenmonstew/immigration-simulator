import { expect, test } from 'vitest';
import type { RuleOutcome, SettlementAssessment } from '@uk-immigration/engine';
import { earnedSettlement2026_11 } from '@uk-immigration/policy-data';
import {
  activeUkAnswers,
  createDraft,
  draftReducer,
  runSimulation,
  taxYearsBefore,
  visibleIncomeYears,
  type Draft,
} from '../lib/questionnaire';
import { decodeDraft, encodeDraft } from './uk-scenarios';
import {
  applyWhatIf,
  diffAssessment,
  initialWhatIf,
  tripDays,
} from './uk-whatif';

function baseline() {
  const draft = draftReducer(createDraft(), {
    type: 'date',
    date: '2026-11-04',
  });
  draft.completed = true;
  draft.timeline.incomeYears = visibleIncomeYears(draft).map((row, index) => ({
    ...row,
    earnings: index === 0 ? 0 : 10000 + index,
    partnerEarnings: 20000 + index,
  }));
  draft.timeline.incomeYears.push({ taxYear: '2010-11', earnings: 123 });
  draft.timeline.benefits = [
    { benefitType: 'UNIVERSAL_CREDIT', from: '2025-02-01' },
  ];
  draft.timeline.absences = [{ from: '2025-03-01', to: '2025-04-01' }];
  return draft;
}

test('initial controls preserve the baseline, including zero income', () => {
  const draft = baseline();
  const controls = initialWhatIf(draft);
  expect(controls).toMatchObject({
    incomeEnabled: false,
    incomeYears: 7,
    earnings: 0,
  });
  expect(applyWhatIf(draft, controls)).toEqual(draft);
});

test.each([1, 4, 7])(
  'income override changes only the latest %i personal earnings rows',
  (incomeYears) => {
    const draft = baseline();
    const original = structuredClone(draft);
    const earnings =
      earnedSettlement2026_11.values.earningsThreshold3Year.value;
    const next = applyWhatIf(draft, {
      ...initialWhatIf(draft),
      incomeEnabled: true,
      incomeYears,
      earnings,
    });
    expect(next.timeline.incomeYears).toEqual(
      draft.timeline.incomeYears.map((row, index) =>
        index < incomeYears ? { ...row, earnings } : row,
      ),
    );
    expect(draft).toEqual(original);
    expect(applyWhatIf(draft, { ...initialWhatIf(draft), earnings })).toEqual(
      draft,
    );
  },
);

test('date changes synchronize tax years before applying income and retain older rows', () => {
  const draft = baseline();
  const next = applyWhatIf(draft, {
    ...initialWhatIf(draft),
    simulationDate: '2030-01-15',
    incomeEnabled: true,
    incomeYears: 4,
    earnings: 60000,
  });
  expect(next.simulationDate).toBe('2030-01-15');
  const [assumed] = visibleIncomeYears(draft);
  expect(visibleIncomeYears(next).slice(0, 4)).toEqual([
    { taxYear: '2028-29', earnings: 60000, assumed },
    { taxYear: '2027-28', earnings: 60000, assumed },
    { taxYear: '2026-27', earnings: 60000, assumed },
    { taxYear: '2025-26', earnings: 60000, partnerEarnings: 20000 },
  ]);
  expect(visibleIncomeYears(next).slice(4)).toEqual(
    visibleIncomeYears(draft).slice(1, 4),
  );
  expect(
    next.timeline.incomeYears.find((row) => row.taxYear === '2010-11'),
  ).toEqual({ taxYear: '2010-11', earnings: 123 });
  const dateOnly = applyWhatIf(draft, {
    ...initialWhatIf(draft),
    simulationDate: '2030-01-15',
  });
  expect(visibleIncomeYears(dateOnly)[0]).toEqual({
    taxYear: '2028-29',
    assumed,
  });
  const blank = applyWhatIf(draft, {
    ...initialWhatIf(draft),
    simulationDate: '2030-01-15',
    sameIncome: false,
  });
  expect(visibleIncomeYears(blank)[0]).toEqual({ taxYear: '2028-29' });
  expect(visibleIncomeYears(dateOnly)[3]).toEqual(visibleIncomeYears(draft)[0]);
});

test('the refugee work route counts every year since it began, so all of them stay when the date moves on', () => {
  const on = (route: 'PROTECTION_WORK_AND_STUDY' | 'SKILLED_WORKER'): Draft => {
    const draft = draftReducer(createDraft(), {
      type: 'date',
      date: '2026-12-30',
    });
    return {
      ...draft,
      completed: true,
      screening: { criminality: 'no', breach: 'no', debt: 'no' },
      timeline: {
        ...draft.timeline,
        dateOfBirth: '1988-04-02',
        nationality: 'SYR',
        english: { cefrLevel: 'B2' },
        lifeInTheUk: { passed: true },
        asylumSupportRepayment: 'NOT_REQUIRED',
        episodes: [
          {
            route,
            role: 'MAIN',
            validFrom: '2019-01-10',
            validTo: '2030-01-09',
            sustainedActivity: 'WORK',
          },
        ],
        // Only the first three of the seven years asked for are enough.
        incomeYears: visibleIncomeYears(draft).map(({ taxYear }, i) => ({
          taxYear,
          earnings: i < 4 ? 4000 : 30000,
        })),
      },
    };
  };
  const date = '2029-01-10';
  const moved = (draft: Draft) =>
    applyWhatIf(draft, { ...initialWhatIf(draft), simulationDate: date });
  const years = (draft: Draft) =>
    visibleIncomeYears(draft).map(({ taxYear }) => taxYear);
  const reform = (draft: Draft) =>
    runSimulation(activeUkAnswers(draft), 'en').byRuleSet[
      earnedSettlement2026_11.ruleSetId
    ]!;
  const refugee = on('PROTECTION_WORK_AND_STUDY');
  const later = moved(refugee);
  expect(years(later)).toEqual([...taxYearsBefore(date), '2020-21', '2019-20']);
  // The date the result page gives is met on that date, and in its link.
  expect(reform(refugee).earliestDate).toBe(date);
  expect(reform(later)).toMatchObject({
    outcome: 'LIKELY_ELIGIBLE',
    earliestDate: date,
  });
  const linked = decodeDraft(encodeDraft({ ...later, completed: true }))!;
  expect(years(linked)).toEqual(years(later));
  expect(reform(linked)).toEqual(reform(later));
  // One left blank too, to be filled in.
  const blank = on('PROTECTION_WORK_AND_STUDY');
  blank.timeline.incomeYears = blank.timeline.incomeYears.map((row) =>
    row.taxYear === '2020-21' ? { taxYear: row.taxYear } : row,
  );
  expect(years(moved(blank))).toEqual(years(later));
  // Those after the last one filled in are all taken as the same, however far.
  refugee.timeline.episodes[0].validTo = '2045-01-09';
  const far = applyWhatIf(refugee, {
    ...initialWhatIf(refugee),
    simulationDate: '2037-06-01',
  });
  expect(years(far)).toHaveLength(18);
  expect(
    visibleIncomeYears(far)
      .filter(({ taxYear }) => taxYear > '2025-26')
      .map(({ assumed }) => assumed?.taxYear),
  ).toEqual(Array.from({ length: 11 }, () => '2025-26'));
  // Other routes look at the seven years alone.
  const worker = moved(on('SKILLED_WORKER'));
  expect(years(worker)).toEqual(taxYearsBefore(date));
  expect(
    activeUkAnswers(worker).timeline.incomeYears.map(({ taxYear }) => taxYear),
  ).not.toContain('2020-21');
});

test('checkboxes independently clear their arrays and resetting restores the baseline', () => {
  const draft = baseline();
  const controls = initialWhatIf(draft);
  const benefits = applyWhatIf(draft, { ...controls, noPublicFunds: true });
  expect(benefits.timeline.benefits).toEqual([]);
  expect(benefits.timeline.absences).toEqual(draft.timeline.absences);
  const absences = applyWhatIf(draft, { ...controls, noAbsences: true });
  expect(absences.timeline.absences).toEqual([]);
  expect(absences.timeline.benefits).toEqual(draft.timeline.benefits);
  expect(applyWhatIf(draft, controls)).toEqual(draft);
  expect(draft.timeline.benefits).toHaveLength(1);
  expect(draft.timeline.absences).toHaveLength(1);
});

test('English and Life in the UK overrides preserve the other timeline inputs', () => {
  const draft = baseline();
  draft.timeline.english = { exempt: true };
  draft.timeline.lifeInTheUk = { exempt: true };
  expect(initialWhatIf(draft)).toMatchObject({
    english: { exempt: true },
    lifeInTheUk: { exempt: true },
  });
  expect(
    applyWhatIf(draft, {
      ...initialWhatIf(draft),
      english: { cefrLevel: 'B2' },
      lifeInTheUk: { passed: true },
    }).timeline,
  ).toEqual({
    ...draft.timeline,
    english: { cefrLevel: 'B2' },
    lifeInTheUk: { passed: true },
  });
  expect(
    applyWhatIf(draft, {
      ...initialWhatIf(draft),
      english: undefined,
      lifeInTheUk: undefined,
    }).timeline.english,
  ).toBeUndefined();
});

const rule = (id: string, status: RuleOutcome['status']): RuleOutcome => ({
  id,
  title: id,
  status,
  explanation: `${id}: ${status}`,
  sources: [],
});
const assessment = (rules: RuleOutcome[]): SettlementAssessment => ({
  outcome: 'INSUFFICIENT_INFORMATION',
  rules,
  assumptions: [],
});

test('rule diff groups every status transition once and uses the after explanation', () => {
  const before: RuleOutcome[] = [];
  const after: RuleOutcome[] = [];
  for (const previous of ['PASS', 'FAIL', 'UNKNOWN'] as const) {
    for (const next of ['PASS', 'FAIL', 'UNKNOWN'] as const) {
      const id = `${previous}-${next}`;
      before.push(rule(id, previous));
      after.push(rule(id, next));
    }
  }
  const diff = diffAssessment(assessment(before), assessment(after));
  expect(diff.becameMet).toEqual([
    rule('FAIL-PASS', 'PASS'),
    rule('UNKNOWN-PASS', 'PASS'),
  ]);
  expect(diff.becameUnmet).toEqual([
    rule('PASS-FAIL', 'FAIL'),
    rule('PASS-UNKNOWN', 'UNKNOWN'),
    rule('UNKNOWN-FAIL', 'FAIL'),
  ]);
  expect(diff.stillUnmet).toEqual([
    rule('FAIL-FAIL', 'FAIL'),
    rule('FAIL-UNKNOWN', 'UNKNOWN'),
    rule('UNKNOWN-UNKNOWN', 'UNKNOWN'),
  ]);
  expect(diff.changed).toBe(true);
});

test('new rules are grouped by their after status', () => {
  const diff = diffAssessment(
    assessment([]),
    assessment([
      rule('new-pass', 'PASS'),
      rule('new-fail', 'FAIL'),
      rule('new-unknown', 'UNKNOWN'),
    ]),
  );
  expect(diff.becameMet).toEqual([rule('new-pass', 'PASS')]);
  expect(diff.becameUnmet).toEqual([
    rule('new-fail', 'FAIL'),
    rule('new-unknown', 'UNKNOWN'),
  ]);
  expect(diff.stillUnmet).toEqual([]);
});

test('unchanged assessments still list unmet rules without claiming a change', () => {
  const before = assessment([
    rule('pass', 'PASS'),
    rule('fail', 'FAIL'),
    rule('unknown', 'UNKNOWN'),
  ]);
  expect(diffAssessment(before, structuredClone(before))).toEqual({
    becameMet: [],
    becameUnmet: [],
    stillUnmet: before.rules.slice(1),
    changed: false,
  });
});

test('changes to summary, explanations, assumptions or removed rules count as a change', () => {
  const before = assessment([rule('pass', 'PASS')]);
  for (const patch of [
    { outcome: 'LIKELY_ELIGIBLE' as const },
    { pathwayYears: 3 },
    { earliestDate: '2030-01-15' },
    { rules: [{ ...before.rules[0], explanation: 'Updated explanation' }] },
    { assumptions: ['Updated assumption'] },
    { rules: [] },
  ])
    expect(diffAssessment(before, { ...before, ...patch }).changed).toBe(true);
});

test('playtest #1: one more trip is added to the absences and counts whole days only', () => {
  const draft = baseline();
  const controls = initialWhatIf(draft);
  const trip = { from: '2024-01-01', to: '2024-07-20' };
  expect(tripDays(trip)).toBe(200);
  const withTrip = applyWhatIf(draft, { ...controls, trip });
  expect(withTrip.timeline.absences).toEqual([
    ...draft.timeline.absences,
    trip,
  ]);
  // Together with "no absences" only the new trip remains.
  expect(
    applyWhatIf(draft, { ...controls, noAbsences: true, trip }).timeline
      .absences,
  ).toEqual([trip]);
  // review49-2: a date that does not exist counts as unfinished.
  expect(
    applyWhatIf(draft, {
      ...controls,
      trip: { from: '2023-13-99', to: '2024-02-30' },
    }),
  ).toEqual(draft);
  // An unfinished trip changes nothing.
  expect(
    applyWhatIf(draft, { ...controls, trip: { from: '', to: '' } }),
  ).toEqual(draft);
  expect(
    applyWhatIf(draft, { ...controls, trip: { from: '2024-01-01', to: '' } })
      .timeline.absences,
  ).toEqual(draft.timeline.absences);
  // A reversed range is ignored.
  expect(
    applyWhatIf(draft, {
      ...controls,
      trip: { from: '2024-07-20', to: '2024-01-01' },
    }).timeline.absences,
  ).toEqual(draft.timeline.absences);
});
