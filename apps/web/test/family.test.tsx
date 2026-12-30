import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import * as engine from '@uk-immigration/engine';
import { esP31IndividualAPartnerArrivesTogether as together } from '../../../packages/policy-data/fixtures/es-p31-individual-a-partner-arrives-together';
import { esP31IndividualBPartnerJoinsLater as later } from '../../../packages/policy-data/fixtures/es-p31-individual-b-partner-joins-later';
import { PrincipalAssessment } from './uk-result-views';
import {
  activePersonDraft,
  createDraft,
  activeUkAnswers,
  assessedPrincipal,
  draftReducer,
  laterDependant,
  needsPrincipal,
  runPrincipalSimulation,
  runSimulation,
  shortCircuitKeys,
  stepSequence,
  validateStep,
  visibleIncomeYears,
  type Draft,
} from '../lib/questionnaire';
import { decodeDraft, draftStorage, encodeDraft } from './uk-scenarios';
import { applyWhatIf, initialWhatIf } from '../lib/uk-whatif';

function familyDraft(fixture = together) {
  const screening = {
    criminality: 'no',
    breach: 'no',
    protection: 'no',
    debt: 'no',
  } as const;
  return {
    ...createDraft(),
    ...structuredClone(fixture.request),
    screening,
    principalScreening: { ...screening },
    principalCompleted: true,
    completed: true,
  };
}

test('a dependant relationship is required for every dependant period, including historical periods', () => {
  const draft = familyDraft();
  draft.step = 2;
  delete draft.timeline.episodes[0].dependantOf;
  expect(validateStep(draft)).toEqual({
    'episode-0-dependantOf': 'error.required',
  });
  draft.timeline.episodes[0].dependantOf = 'PARENT';
  expect(validateStep(draft)).toEqual({});
  draft.timeline.episodes[0].role = 'MAIN';
  delete draft.timeline.episodes[0].dependantOf;
  expect(validateStep(draft)).toEqual({});
});

test('principal step follows visa history only for the episode active on the simulation date', () => {
  const draft = familyDraft(later);
  expect(stepSequence(draft)).toEqual([0, 1, 2, 9, 3, 4, 5, 6, 7, 8]);
  for (const date of ['2023-04-06', '2027-04-05']) {
    expect(needsPrincipal({ ...draft, simulationDate: date })).toBe(true);
  }
  for (const date of ['2023-04-05', '2027-04-06']) {
    expect(needsPrincipal({ ...draft, simulationDate: date })).toBe(false);
  }
  draft.timeline.episodes.push({
    route: 'SKILLED_WORKER',
    role: 'MAIN',
    validFrom: '2026-01-01',
    validTo: '2029-01-01',
  });
  expect(stepSequence(draft)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
});

test('principal editing and storage restore keep the two timelines and screenings separate', () => {
  const stored = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    setItem: (key: string, value: string) => stored.set(key, value),
    getItem: (key: string) => stored.get(key) ?? null,
  });
  try {
    const applicant = familyDraft();
    let draft = draftReducer(applicant, { type: 'step', step: 9 });
    draft = draftReducer(draft, { type: 'principal-start' });
    expect(stepSequence(draft)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    draft = draftReducer(draft, {
      type: 'timeline',
      patch: { nationality: 'CAN' },
    });
    draft = draftReducer(draft, {
      type: 'screening',
      key: 'debt',
      answer: 'yes',
    });
    draft = draftReducer(draft, { type: 'step', step: 4 });
    expect(activePersonDraft(draft).timeline.nationality).toBe('CAN');
    expect(activePersonDraft(draft).screening.debt).toBe('yes');
    expect(draft.timeline).toEqual(applicant.timeline);
    expect(draft.screening).toEqual(applicant.screening);
    draftStorage(draft);
    const restored = draftReducer(createDraft(), {
      type: 'restore',
      draft: draftStorage().draft!,
    });
    expect(restored).toEqual(draft);
    expect(decodeDraft(encodeDraft(restored))).toEqual(
      activeUkAnswers(restored),
    );
    draft = draftReducer(restored, { type: 'principal-return' });
    expect(validateStep(draft)).toEqual({ principal: 'principal.required' });
    draft = draftReducer(draft, { type: 'principal-return', completed: true });
    expect(draft.principalStep).toBeUndefined();
    expect(draft.step).toBe(9);
    expect(validateStep(draft)).toEqual({});
    expect(decodeDraft(encodeDraft(createDraft()))?.principal).toBeUndefined();
  } finally {
    vi.unstubAllGlobals();
  }
});

test('runSimulation passes the principal income window and government debt to evaluate', () => {
  const draft = familyDraft();
  const principalScreening = {
    ...draft.principalScreening,
    debt: 'yes' as const,
  };
  const evaluate = vi.spyOn(engine, 'evaluate');
  try {
    runSimulation({ ...draft, principalScreening });
    expect(evaluate).toHaveBeenCalledExactlyOnceWith({
      locale: 'zh-CN',
      ruleSetIds: ['current-law-2026-11', 'earned-settlement-2026-11'],
      simulationDate: draft.simulationDate,
      timeline: {
        ...draft.timeline,
        incomeYears: visibleIncomeYears(draft),
        governmentDebt: { outstanding: false },
      },
      principal: {
        ...draft.principal,
        incomeYears: visibleIncomeYears({
          ...draft,
          timeline: draft.principal!,
        }),
        governmentDebt: { outstanding: true },
      },
    });
  } finally {
    evaluate.mockRestore();
  }
});

test.each(shortCircuitKeys)(
  'principal %s screening short-circuits with the prefix, without inventing events',
  (key) => {
    const draft = familyDraft();
    const screened = {
      ...draft,
      principalScreening: {
        ...draft.principalScreening,
        [key]: 'yes' as const,
      },
    };
    expect(runSimulation(screened).shortCircuit?.message).toMatch(
      /^主申请人：/,
    );
    expect(runSimulation(screened).byRuleSet).toEqual({});
    expect(screened.principal?.criminalRecord).toEqual([]);
    expect(screened.principal?.immigrationBreaches).toEqual([]);
    expect(runPrincipalSimulation(screened)?.shortCircuit).toBeDefined();
    expect(
      runSimulation({
        ...screened,
        screening: { ...draft.screening, criminality: 'yes' },
      }).shortCircuit?.message,
    ).not.toMatch(/^主申请人：/);
    screened.timeline.episodes.forEach((episode) => {
      episode.role = 'MAIN';
    });
    expect(runSimulation(screened).shortCircuit).toBeUndefined();
  },
);

test.each([together, later])(
  'real family result, What-if and share preserve $id',
  (fixture) => {
    const draft = familyDraft(fixture);
    const result = runSimulation(draft);
    const expected = { outcome: fixture.expected.outcome, pathwayYears: 5 };
    // Task 215: under HC 791 (SW 19.2(e)(ii)(3)) the principal, who completed
    // 5 years on 2026-04-06, must apply before the permission held on
    // 2027-01-27 expires (2027-04-05), so no joint day 2028-03-09 exists. The
    // principal settles first and the partner applies on their own date
    // under SW 39.1(b) (review215-1, decision 5), as before task 215.
    expect(result.byRuleSet['current-law-2026-11']).toMatchObject({
      ...expected,
      earliestDate: fixture === together ? '2026-04-06' : '2028-03-09',
    });
    expect(result.byRuleSet['earned-settlement-2026-11']).toMatchObject({
      ...expected,
      earliestDate: fixture === together ? '2026-04-06' : '2028-04-06',
    });
    const modified = applyWhatIf(draft, {
      ...initialWhatIf(draft),
      noAbsences: true,
    });
    expect(modified.principal).toEqual(draft.principal);
    expect(runSimulation(modified)).toEqual(result);
    expect(runSimulation(decodeDraft(encodeDraft(draft))!)).toEqual(result);
    const dated = draftReducer(draft, { type: 'date', date: '2027-04-06' });
    expect(
      visibleIncomeYears({ ...dated, timeline: dated.principal! })[0],
    ).toEqual({ taxYear: '2026-27' });
    expect(dated.principal?.incomeYears).toContainEqual({
      taxYear: '2025-26',
      earnings: 55000,
    });
  },
);

test('principal assessment is collapsed by default and reuses both columns with unique heading IDs', () => {
  const result = runPrincipalSimulation(familyDraft())!;
  const html = renderToStaticMarkup(<PrincipalAssessment result={result} />);
  expect(html).toContain('<summary>主申请人的评估</summary>');
  expect(html).not.toContain('<details open');
  for (const id of Object.keys(engine.RULE_SETS))
    expect(html).toContain(`id="principal-${id}-heading"`);
  expect(html).toContain('2026-04-06');
});

test('share boundary rejects invalid principal containers and subflow state', () => {
  const draft = familyDraft();
  const encode = (value: unknown) =>
    btoa(JSON.stringify(value))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replace(/=+$/, '');
  expect(decodeDraft(encode({ ...draft, principal: {} }))).toBeUndefined();
  expect(decodeDraft(encode({ ...draft, principalStep: 8 }))).toBeUndefined();
  expect(
    decodeDraft(encode({ ...draft, principalScreening: null })),
  ).toBeUndefined();
});

test.each([true, false, undefined])(
  'principal ISL = %s and settlement survive editing, storage, sharing and request mapping',
  (immigrationSalaryList) => {
    const stored = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      setItem: (key: string, value: string) => stored.set(key, value),
      getItem: (key: string) => stored.get(key) ?? null,
    });
    const evaluate = vi.spyOn(engine, 'evaluate');
    try {
      const original = familyDraft();
      let draft = draftReducer(original, { type: 'principal-start' });
      draft = draftReducer(draft, {
        type: 'timeline',
        patch: {
          settled: { date: '2024-04-06', route: 'SKILLED_WORKER' },
          episodes: draft.principal!.episodes.map((episode) => ({
            ...episode,
            immigrationSalaryList,
          })),
        },
      });
      expect(validateStep(activePersonDraft(draft))).toEqual({});
      expect(draft.timeline).toEqual(original.timeline);
      draft = draftReducer(draft, {
        type: 'principal-return',
        completed: true,
      });
      draftStorage(draft);
      const saved = draftStorage().draft!;
      const shared = decodeDraft(encodeDraft(saved))!;
      expect(saved).toEqual(draft);
      expect(shared).toEqual(activeUkAnswers(saved));
      runSimulation(shared, 'en');
      expect(evaluate).toHaveBeenLastCalledWith(
        expect.objectContaining({
          locale: 'en',
          principal: expect.objectContaining({
            settled: { date: '2024-04-06', route: 'SKILLED_WORKER' },
            episodes: shared.principal!.episodes,
          }),
        }),
      );
      expect(shared.principal!.episodes[0].immigrationSalaryList).toBe(
        immigrationSalaryList,
      );
      runPrincipalSimulation(shared, 'en');
      expect(evaluate).toHaveBeenLastCalledWith(
        expect.objectContaining({
          timeline: expect.objectContaining({
            settled: shared.principal!.settled,
            episodes: shared.principal!.episodes,
          }),
        }),
      );
      const cleared = draftReducer(
        draftReducer(shared, { type: 'principal-start' }),
        {
          type: 'timeline',
          patch: { settled: undefined },
        },
      );
      expect(validateStep(activePersonDraft(cleared))).toEqual({});
      expect(
        decodeDraft(encodeDraft(cleared))!.principal!.settled,
      ).toBeUndefined();
    } finally {
      evaluate.mockRestore();
      vi.unstubAllGlobals();
    }
  },
);

test('settled principal requires a valid grant date in the basic information step', () => {
  let draft = draftReducer(familyDraft(), { type: 'principal-start' });
  for (const date of ['', '2024-02-30']) {
    draft = draftReducer(draft, {
      type: 'timeline',
      patch: { settled: { date, route: 'SKILLED_WORKER' } },
    });
    expect(validateStep(activePersonDraft(draft))).toEqual({
      'principal-settled-date': 'error.date',
    });
  }
});

test('a partner with a settled Skilled Worker principal reaches SW 39.1(b) through the web request', () => {
  const draft = familyDraft();
  draft.principal!.settled = { date: '2024-04-06', route: 'SKILLED_WORKER' };
  const result = runSimulation(decodeDraft(encodeDraft(draft))!, 'en');
  const currentLaw = result.byRuleSet['current-law-2026-11']!;
  expect(currentLaw.outcome).toBe('LIKELY_ELIGIBLE');
  const partner = currentLaw.rules.find(
    (rule) => rule.id === 'CL-SW-PARTNER-5Y',
  )!;
  expect(partner.status).toBe('PASS');
  expect(partner.explanation).toContain('SW 39.1(b)');
});

test('A6#5 principal screening leaves the settled Skilled Worker partner’s current-law assessment available', () => {
  const draft = familyDraft();
  draft.principal!.settled = { date: '2025-06-01', route: 'SKILLED_WORKER' };
  const restored = decodeDraft(
    encodeDraft({
      ...draft,
      principalScreening: { ...draft.principalScreening, criminality: 'yes' },
    }),
  )!;
  expect(runSimulation(restored).byRuleSet).toMatchObject({
    'current-law-2026-11': { outcome: 'LIKELY_ELIGIBLE' },
    'earned-settlement-2026-11': { outcome: 'REQUIRES_REGULATED_REVIEW' },
  });
  expect(restored.principal?.criminalRecord).toEqual([]);
  expect(runPrincipalSimulation(restored)?.byRuleSet).toEqual({});
  restored.screening.criminality = 'yes';
  expect(runSimulation(restored).byRuleSet).toEqual({});
});

// Task 296: a student who will be the partner of a Skilled Worker, with the
// visa for that recorded from 2027-09-01.
const answeredNo = { criminality: 'no', breach: 'no', debt: 'no' } as const;
function studentThenPartner(patch: Partial<Draft> = {}): Draft {
  const blank = createDraft();
  const relationships = [
    { type: 'PARTNER', otherPartyStatus: 'OTHER' } as const,
  ];
  const adult = {
    ...blank.timeline,
    dateOfBirth: '1990-01-01',
    nationality: 'IND',
    english: { cefrLevel: 'B2' } as const,
    lifeInTheUk: { passed: true } as const,
    relationships,
  };
  return {
    ...blank,
    completed: true,
    step: 8,
    simulationDate: '2026-12-30',
    screening: answeredNo,
    timeline: {
      ...adult,
      episodes: [
        {
          route: 'STUDENT',
          role: 'MAIN',
          validFrom: '2024-09-01',
          validTo: '2027-08-31',
        },
        {
          route: 'SKILLED_WORKER',
          role: 'DEPENDANT',
          dependantOf: 'PARTNER',
          validFrom: '2027-09-01',
          validTo: '2033-08-31',
        },
      ],
    },
    principal: {
      ...adult,
      episodes: [
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2024-09-01',
          validTo: '2033-08-31',
          socCode: '2136',
          salary: 90000,
        },
      ],
    },
    principalScreening: answeredNo,
    principalCompleted: true,
    ...patch,
  };
}

test('a permission as a dependant recorded for later asks for the principal, who can be left out until then', () => {
  const draft = studentThenPartner({
    principal: undefined,
    principalScreening: undefined,
    principalCompleted: undefined,
  });
  expect(needsPrincipal(draft)).toBe(false);
  expect(laterDependant(draft)?.validFrom).toBe('2027-09-01');
  expect(stepSequence(draft)).toEqual([0, 1, 2, 9, 3, 4, 5, 6, 7, 8]);
  expect(validateStep({ ...draft, step: 9 })).toEqual({});
  expect(decodeDraft(encodeDraft(draft))?.completed).toBe(true);
  // From its first day on they are needed.
  const started = { ...draft, simulationDate: '2027-09-01' };
  expect(needsPrincipal(started)).toBe(true);
  expect(laterDependant(started)).toBeUndefined();
  expect(validateStep({ ...started, step: 9 })).toEqual({
    principal: 'principal.required',
  });
  // Nothing is settled on as a student's dependant, on a permission of one's
  // own or on one that is over, nor with the principal as the partner of a
  // BN(O) status holder.
  const [student, partner] = draft.timeline.episodes;
  const asked = (episode: Partial<typeof partner>, dateOfBirth?: string) => {
    const other = {
      ...draft,
      timeline: {
        ...draft.timeline,
        ...(dateOfBirth && { dateOfBirth }),
        episodes: [student, { ...partner, ...episode }],
      },
    };
    expect(stepSequence(other).includes(9)).toBe(!!laterDependant(other));
    return !!laterDependant(other);
  };
  expect(asked({})).toBe(true);
  expect(asked({ route: 'STUDENT' })).toBe(false);
  expect(asked({ role: 'MAIN', dependantOf: undefined })).toBe(false);
  expect(asked({ validFrom: '2020-01-01', validTo: '2024-08-31' })).toBe(false);
  expect(asked({ route: 'HONG_KONG_BNO' })).toBe(false);
  expect(
    asked({ route: 'HONG_KONG_BNO', dependantOf: 'PARENT' }, '2016-01-01'),
  ).toBe(true);
});

test('a principal who only serves a later date is used once finished, or once an answer ended their part', () => {
  const result = (draft: Draft) => {
    const linked = decodeDraft(encodeDraft(draft))!;
    expect(linked.completed).toBe(true);
    expect(!!linked.principal).toBe(!!activeUkAnswers(draft).principal);
    const { shortCircuit, byRuleSet } = runSimulation(activeUkAnswers(draft));
    expect(runSimulation(linked).byRuleSet).toEqual(byRuleSet);
    // The applicant's own result is not stopped by the principal.
    expect(shortCircuit).toBeUndefined();
    return [
      !!linked.principal,
      byRuleSet['current-law-2026-11']!.summary?.replace(/^.*。(?=按你)/, ''),
    ];
  };
  const permission = '按你登记的 2027-09-01 起的技术工作者许可随主申请人定居';
  expect(result(studentThenPartner())).toEqual([
    true,
    '这个日期按你登记的 2027-09-01 起的技术工作者许可推算。',
  ]);
  expect(result(studentThenPartner({ principalCompleted: false }))).toEqual([
    false,
    `${permission}，填写主申请人的信息后才能推算。`,
  ]);
  // Also with a visa half filled in when they went back to that answer.
  const finished = studentThenPartner().principal!;
  const [visa] = finished.episodes;
  const begun = { ...finished, episodes: [{ ...visa, validTo: '' }] };
  for (const key of shortCircuitKeys)
    for (const principal of [createDraft().timeline, begun, finished])
      expect(
        result(
          studentThenPartner({
            principal,
            principalScreening: { ...answeredNo, [key]: 'yes' },
            principalCompleted: undefined,
          }),
        ),
      ).toEqual([
        true,
        `${permission}，这里没有推算：主申请人的情况要先由受监管的移民顾问判断。`,
      ]);
});

test('a principal left unfinished is not used by a comparison on a date that needs one either', () => {
  const draft = studentThenPartner({ principalCompleted: false });
  draft.principal!.episodes[0].validTo = '';
  const moved = applyWhatIf(draft, {
    ...initialWhatIf(draft),
    simulationDate: '2032-08-04',
  });
  expect(needsPrincipal(moved)).toBe(true);
  expect(moved.principal).toBeUndefined();
  const run = (of: Draft) =>
    runSimulation(activeUkAnswers(of)).byRuleSet['current-law-2026-11'];
  expect(run(moved)?.outcome).toBe('INSUFFICIENT_INFORMATION');
  // One left over from a date that did need them is, once finished.
  const finished = studentThenPartner();
  expect(
    applyWhatIf(finished, {
      ...initialWhatIf(finished),
      simulationDate: '2032-08-04',
    }).principal,
  ).toBeDefined();
});

test('a comparison on a date that needs a principal who needs advice says so', () => {
  const draft = studentThenPartner({
    principalScreening: { ...answeredNo, criminality: 'yes' },
    principalCompleted: undefined,
  });
  const moved = applyWhatIf(draft, {
    ...initialWhatIf(draft),
    simulationDate: '2032-08-04',
  });
  const { shortCircuit } = runSimulation(activeUkAnswers(moved));
  expect(shortCircuit?.reason).toBe('CRIMINALITY');
  expect(shortCircuit?.message).toMatch(/^主申请人：/);
});

test('the last step asks a later principal what the simulation date needs, once finished', () => {
  // A parent on the five-year partner route, whose maintenance is asked for
  // the date itself, decided on before it.
  const child = studentThenPartner();
  child.timeline = {
    ...child.timeline,
    dateOfBirth: '2016-01-01',
    relationships: [],
    episodes: [
      child.timeline.episodes[0],
      {
        route: 'FAMILY_PARTNER_OR_PARENT',
        role: 'DEPENDANT',
        dependantOf: 'PARENT',
        validFrom: '2027-09-01',
        validTo: '2030-02-28',
      },
    ],
  };
  child.principal = {
    ...child.principal!,
    relationships: [{ type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' }],
    partnerSpecifiedBenefit: true,
    familyMaintenance: {
      applicationDate: child.simulationDate,
      decisionDate: '2026-12-01',
    },
    episodes: [
      {
        route: 'FAMILY_PARTNER_OR_PARENT',
        role: 'MAIN',
        familyPermission: 'PARTNER_FIVE_YEAR',
        validFrom: '2024-09-01',
        validTo: '2030-02-28',
      },
    ],
  };
  expect(assessedPrincipal(child)).toBe(child.principal);
  expect(Object.keys(validateStep(child))).toEqual([
    'principal-family-maintenance-decisionDate',
  ]);
  const unfinished = { ...child, principalCompleted: false };
  expect(assessedPrincipal(unfinished)).toBeUndefined();
  expect(validateStep(unfinished)).toEqual({});
});

test('the date a principal gives a later dependant holds when the comparison moves there', () => {
  const law = (draft: Draft) =>
    runSimulation(activeUkAnswers(draft)).byRuleSet['current-law-2026-11']!;
  const draft = studentThenPartner();
  const none = { principal: undefined, principalCompleted: undefined };
  // Without them, only long residence gives a date.
  expect(law(studentThenPartner(none)).earliestDate).toBe('2034-08-04');
  const { earliestDate, outcome } = law(draft);
  expect([outcome, earliestDate]).toEqual([
    'LIKELY_NOT_ELIGIBLE',
    '2032-08-04',
  ]);
  const moved = applyWhatIf(draft, {
    ...initialWhatIf(draft),
    simulationDate: earliestDate!,
  });
  expect(law(moved)).toMatchObject({
    outcome: 'LIKELY_ELIGIBLE',
    earliestDate,
  });
});
