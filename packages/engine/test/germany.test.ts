import { describe, expect, test } from 'vitest';
import { evaluateGermany } from '../src';
import { needed } from '../src/germany';
import { addYears } from '../src/dates';
import type { DePathwayId, DePermit, DeRequest } from '../src';

// A skilled worker permit from 2022-03-15, renewed on time, 60 months of
// pension contributions; first arrival long before.
const base: DeRequest = {
  simulationDate: '2026-11-22',
  firstEntry: '2015-01-01',
  permits: [{ kind: 'skilled', from: '2022-03-15' }],
  trips: [],
  settlementRoute: 'general',
  contributionMonths: 60,
  naturalisationRoute: 'general',
};

function pathway(req: Partial<DeRequest>, id: DePathwayId) {
  const result = evaluateGermany({ ...base, ...req });
  const found = result.pathways.find((p) => p.id === id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
}

// Study 2019-10-01 to 2021-09-30 (731 days), then a skilled worker permit.
const studyFirst: Partial<DeRequest> = {
  simulationDate: '2025-01-01',
  permits: [
    { kind: 'study', from: '2019-10-01', to: '2021-09-30' },
    { kind: 'skilled', from: '2021-10-01' },
  ],
};

// A Blue Card from 2021-03-15 and 8 months abroad in 2023 (within the
// Blue Card's 12 months, so it does not lapse).
const blueCardTrip: Partial<DeRequest> = {
  simulationDate: '2026-01-01',
  permits: [{ kind: 'blue-card', from: '2021-03-15' }],
  trips: [{ departed: '2023-01-10', returned: '2023-09-10' }],
};

describe('Niederlassungserlaubnis, general route (§ 9)', () => {
  test('5 years to the anniversary', () => {
    const p = pathway({}, 'DE-SETTLEMENT');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2027-03-15');
  });

  test('met on the simulation date', () => {
    const p = pathway(
      { permits: [{ kind: 'skilled', from: '2021-03-15' }] },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('MET');
    expect(p.earliestDate).toBe('2026-11-22');
    expect(p.checks.map((c) => c.met)).toEqual([true, true]);
  });

  test('no permit after the last one ends: not met', () => {
    const p = pathway(
      { permits: [{ kind: 'skilled', from: '2021-03-15', to: '2026-11-21' }] },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('NOT_MET');
    expect(p.checks[0].met).toBe(false);
  });

  test('contribution months not entered: unknown', () => {
    const p = pathway({ contributionMonths: undefined }, 'DE-SETTLEMENT');
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    expect(p.summary).toContain('2027-03-15');
    expect(p.checks[1].met).toBeUndefined();
  });

  test('no months entered and the time never met: not met', () => {
    const p = pathway(
      {
        contributionMonths: undefined,
        permits: [{ kind: 'skilled', from: '2022-03-15', to: '2026-11-21' }],
      },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('NOT_MET');
  });

  test('missing contribution months are projected one a month', () => {
    const p = pathway(
      {
        permits: [{ kind: 'skilled', from: '2021-03-15' }],
        contributionMonths: 50,
      },
      'DE-SETTLEMENT',
    );
    // 10 more months after 2026-11-22.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2027-09-22');
    expect(p.checks.map((c) => c.met)).toEqual([true, false]);
  });

  test('study counts at half (§ 9 Abs. 4 Nr. 3)', () => {
    const p = pathway(studyFirst, 'DE-SETTLEMENT');
    // 731 study half days + 2 × 1,461 days from 2021-10-01 = 3,653, at
    // least twice the 1,826 days of the five years before 2025-10-01; a
    // day earlier gives 3,651 of 3,652.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2025-10-01');
  });

  test('each trip counts for at most 6 months (§ 9 Abs. 4 Nr. 2)', () => {
    const p = pathway(blueCardTrip, 'DE-SETTLEMENT');
    // 2023-07-11 to 2023-09-09 (61 days) do not count: 2026-03-15 + 61.
    expect(p.earliestDate).toBe('2026-05-15');
  });

  test('a trip that ended the permit resets the count', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'skilled', from: '2019-01-01' },
          { kind: 'skilled', from: '2023-08-01' },
        ],
        trips: [{ departed: '2023-01-10', returned: '2023-08-01' }],
      },
      'DE-SETTLEMENT',
    );
    expect(p.earliestDate).toBe('2028-08-01');
  });

  test('a lapsed permit is not held any more (review69-1)', () => {
    const req = {
      permits: [{ kind: 'settlement' as const, from: '2020-01-01' }],
      trips: [{ departed: '2023-01-10', returned: '2023-09-01' }],
    };
    // No new permit after the settlement permit lapsed on 2023-07-11.
    expect(pathway(req, 'DE-SETTLEMENT').status).toBe('NOT_MET');
    expect(pathway(req, 'DE-TRAVEL').status).toBe('NOT_MET');
  });

  test('a lapsed settlement permit counts for up to 4 years (§ 9 Abs. 4 Nr. 1)', () => {
    const p = pathway(
      {
        simulationDate: '2023-01-01',
        permits: [
          { kind: 'skilled', from: '2015-01-01', to: '2019-12-31' },
          { kind: 'settlement', from: '2020-01-01' },
          { kind: 'other', from: '2022-09-01' },
        ],
        trips: [{ departed: '2022-01-10', returned: '2022-09-01' }],
      },
      'DE-SETTLEMENT',
    );
    // 4 × 365 days credited: 366 more days from 2022-09-01.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2023-09-02');
  });

  test('less the time abroad that ended it (AVwV 9.4.1.3, review69-1)', () => {
    const p = pathway(
      {
        simulationDate: '2026-02-02',
        permits: [
          { kind: 'skilled', from: '2018-01-01' },
          { kind: 'settlement', from: '2023-01-01' },
          { kind: 'skilled', from: '2025-02-01' },
        ],
        trips: [{ departed: '2023-02-01', returned: '2025-02-01' }],
      },
      'DE-SETTLEMENT',
    );
    // 1,858 days to 2023-02-01 less 730 days abroad = 1,128 days; with
    // 698 days from 2025-02-01 that makes the 1,826 days on 2026-12-31.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-12-31');
  });

  test('not while holding a study permit (§ 16b Abs. 4, review69-1)', () => {
    const before = {
      kind: 'skilled' as const,
      from: '2020-09-01',
      to: '2024-08-31',
    };
    expect(
      pathway(
        { permits: [before, { kind: 'study', from: '2024-09-01' }] },
        'DE-SETTLEMENT',
      ).status,
    ).toBe('NOT_MET');
    // Vocational training after a § 18a/18b permit is allowed (§ 16a Abs. 1).
    const training = pathway(
      { permits: [before, { kind: 'training', from: '2024-09-01' }] },
      'DE-SETTLEMENT',
    );
    expect(training.status).toBe('MET');
    // Without one it depends on the kind of training.
    const unsure = pathway(
      {
        permits: [
          { ...before, kind: 'other' },
          { kind: 'training', from: '2024-09-01' },
        ],
      },
      'DE-SETTLEMENT',
    );
    expect(unsure.status).toBe('UNKNOWN');
    expect(unsure.summary).toContain('2026-11-22');
  });

  test('settlement and EU long-term residence have no end date (review69-3)', () => {
    for (const kind of ['settlement', 'eu-long-term'] as const) {
      const req = {
        simulationDate: '2026-11-23',
        permits: [
          { kind: 'skilled' as const, from: '2020-01-01', to: '2024-12-31' },
          // The date on the card is only the document's.
          { kind, from: '2025-01-01', to: '2026-10-31' },
        ],
      };
      expect(pathway(req, 'DE-SETTLEMENT').status, kind).toBe('NOT_APPLICABLE');
      expect(pathway(req, 'DE-NATURALISATION').status, kind).toBe('MET');
    }
  });

  test('Section 5 permits settle under § 26, not § 9 (review69-4)', () => {
    const sub = pathway(
      {
        permits: [
          { kind: 'asylum', from: '2020-01-01', to: '2020-06-30' },
          { kind: 'subsidiary', from: '2020-07-01' },
        ],
      },
      'DE-SETTLEMENT',
    );
    expect(sub.status).toBe('NOT_APPLICABLE');
    expect(sub.summary).toContain('§ 26 Abs. 4');
    const refugee = pathway(
      { permits: [{ kind: 'protection', from: '2020-07-01' }] },
      'DE-SETTLEMENT',
    );
    expect(refugee.status).toBe('NOT_APPLICABLE');
    expect(refugee.summary).toContain('§ 26 Abs. 3');
  });

  test('§ 24 temporary protection, then a work permit (review69-6, task 73)', () => {
    const p = pathway(
      {
        permits: [
          {
            kind: 'temporary-humanitarian',
            from: '2022-04-01',
            to: '2025-03-03',
          },
          { kind: 'skilled', from: '2025-03-04' },
        ],
      },
      'DE-EU-LONG-TERM',
    );
    // Temporary protection is a temporary purpose: not counted (PD-155);
    // counting it is the other reading (review73-1).
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2030-03-04');
    expect(p.summary).toContain('2027-04-01');
    // When only counting it meets the simulation date: unknown, both dates.
    const later = pathway(
      {
        simulationDate: '2027-05-01',
        permits: [
          {
            kind: 'temporary-humanitarian',
            from: '2022-04-01',
            to: '2025-03-03',
          },
          { kind: 'skilled', from: '2025-03-04' },
        ],
      },
      'DE-EU-LONG-TERM',
    );
    expect(later.status).toBe('UNKNOWN');
    expect(later.summary).toContain('2030-03-04');
    expect(later.summary).toContain('§ 24');
  });

  test('§ 20 between study and work keeps the study time (review73-1)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-23',
        permits: [
          { kind: 'study', from: '2019-09-01', to: '2021-08-31' },
          { kind: 'job-seeking', from: '2021-09-01', to: '2022-02-28' },
          { kind: 'skilled', from: '2022-03-01' },
        ],
      },
      'DE-EU-LONG-TERM',
    );
    // 731 study half days + 2 × 1,728 days of work: more than 2 × 1,826.
    // The job search counts for nothing but does not break the time.
    expect(p.status).toBe('MET');
  });

  test('§ 20a: a job-search opportunity card rules out § 9, a follow-up card does not (review73-2, review73-3)', () => {
    const req: Partial<DeRequest> = {
      simulationDate: '2026-11-23',
      firstEntry: '2021-09-01',
      permits: [
        { kind: 'skilled', from: '2021-09-01', to: '2026-08-31' },
        { kind: 'opportunity-card', from: '2026-09-01', to: '2027-08-31' },
      ],
    };
    // § 20a Abs. 6 (BMI 20a.6.1); StAG § 10 Abs. 1 Satz 1 Nr. 2 lists § 20a;
    // a temporary purpose for EU long-term residence (PD-155).
    expect(pathway(req, 'DE-SETTLEMENT').status).toBe('NOT_MET');
    expect(pathway(req, 'DE-NATURALISATION').status).toBe('NOT_MET');
    expect(pathway(req, 'DE-EU-LONG-TERM').status).toBe('NOT_MET');
    // A follow-up card (Abs. 5 Satz 2): § 9 applies and the card time counts
    // (BMI 20a.6.1–20a.6.2).
    const followUp = pathway(
      {
        ...req,
        permits: [
          ...req.permits!,
          { kind: 'follow-up-card', from: '2027-09-01', to: '2029-08-31' },
        ],
      },
      'DE-SETTLEMENT',
    );
    expect(followUp.status).toBe('FUTURE');
    expect(followUp.earliestDate).toBe('2027-09-01');
  });

  test('a job-search opportunity card issued again still rules out § 9 (review73-3)', () => {
    const req: Partial<DeRequest> = {
      simulationDate: '2026-11-23',
      firstEntry: '2020-09-01',
      permits: [
        { kind: 'skilled', from: '2020-09-01', to: '2026-01-31' },
        { kind: 'opportunity-card', from: '2026-02-01', to: '2026-07-31' },
        { kind: 'opportunity-card', from: '2026-08-01', to: '2027-01-31' },
      ],
    };
    // Shorter job-search cards one after another are one (BMI 20a.5.7).
    expect(pathway(req, 'DE-SETTLEMENT').status).toBe('NOT_MET');
    // Switching to a follow-up card lifts the exclusion.
    const switched = pathway(
      {
        ...req,
        permits: [
          ...req.permits!.slice(0, 2),
          { kind: 'follow-up-card', from: '2026-08-01', to: '2028-07-31' },
        ],
      },
      'DE-SETTLEMENT',
    );
    expect(switched.status).toBe('MET');
  });

  test('a temporary permit with its renewal pending needs both readings (review73-2)', () => {
    const req: Partial<DeRequest> = {
      simulationDate: '2026-11-23',
      permits: [
        { kind: 'skilled', from: '2020-01-01', to: '2025-08-31' },
        {
          kind: 'temporary',
          from: '2025-09-01',
          to: '2026-08-31',
          renewing: true,
        },
      ],
    };
    for (const id of ['DE-SETTLEMENT', 'DE-NATURALISATION'] as const) {
      const p = pathway(req, id);
      expect(p.status).toBe('UNKNOWN');
      expect(p.summary).toContain('§ 81 Abs. 4');
      expect(p.summary).toContain('PD-122');
      expect(p.pendingDetails).toContain('PD-122');
    }
  });

  test('a § 25b permit (review69-4, task 73)', () => {
    const req = {
      firstEntry: '2010-01-01',
      permits: [{ kind: 'integration' as const, from: '2020-01-01' }],
    };
    // § 9a Abs. 3 Nr. 1: no EU long-term residence while holding it.
    expect(pathway(req, 'DE-EU-LONG-TERM').status).toBe('NOT_APPLICABLE');
    expect(pathway(req, 'DE-SETTLEMENT').status).toBe('NOT_APPLICABLE');
    // § 25b is not on the list in StAG § 10 Abs. 1 Satz 1 Nr. 2.
    expect(pathway(req, 'DE-NATURALISATION').status).toBe('MET');
  });

  test('the humanitarian permits the statute treats differently (task 73)', () => {
    // § 23 Abs. 2: kept for EU long-term residence (§ 9a Abs. 3 Nr. 1).
    const resettled = {
      permits: [{ kind: 'resettlement' as const, from: '2021-03-15' }],
    };
    expect(pathway(resettled, 'DE-EU-LONG-TERM').status).toBe('MET');
    expect(pathway(resettled, 'DE-SETTLEMENT').status).toBe('NOT_APPLICABLE');
    expect(pathway(resettled, 'DE-NATURALISATION').status).toBe('MET');
    // § 25 Abs. 3: its time counts once you hold another permit, but it is
    // on the § 10 list when naturalised.
    const humanitarian = {
      permits: [
        { kind: 'humanitarian' as const, from: '2020-01-01', to: '2023-12-31' },
        { kind: 'skilled' as const, from: '2024-01-01' },
      ],
    };
    expect(pathway(humanitarian, 'DE-EU-LONG-TERM').status).toBe('MET');
    expect(
      pathway(
        { permits: [{ kind: 'humanitarian', from: '2020-01-01' }] },
        'DE-NATURALISATION',
      ).status,
    ).toBe('NOT_MET');
  });

  test('a later permit replaces one with a later printed expiry (review69-2)', () => {
    const req = {
      simulationDate: '2026-11-23',
      permits: [
        { kind: 'skilled' as const, from: '2020-01-01', to: '2023-12-31' },
        { kind: 'skilled' as const, from: '2024-01-01', to: '2027-12-31' },
        { kind: 'study' as const, from: '2025-01-01', to: '2026-06-30' },
      ],
    };
    // Nothing is held after the study permit ends on 2026-06-30.
    for (const id of [
      'DE-SETTLEMENT',
      'DE-EU-LONG-TERM',
      'DE-NATURALISATION',
    ] as const)
      expect(pathway(req, id).status, id).toBe('NOT_MET');
  });

  test('EU long-term residence that may have lapsed abroad (review69-2)', () => {
    const req = {
      simulationDate: '2026-11-23',
      permits: [{ kind: 'eu-long-term' as const, from: '2024-01-01' }],
      trips: [{ departed: '2025-01-01', returned: '2026-02-01' }],
    };
    // 13 months away: lapsed only if all of it was outside the EU.
    for (const id of [
      'DE-TRAVEL',
      'DE-SETTLEMENT',
      'DE-EU-LONG-TERM',
      'DE-NATURALISATION',
    ] as const)
      expect(pathway(req, id).status, id).toBe('UNKNOWN');
    expect(pathway(req, 'DE-EU-LONG-TERM').summary).toContain(
      '2025-01-01 至 2026-02-01',
    );
    // Naturalisation also needs discretionary credit for the year before.
    expect(pathway(req, 'DE-NATURALISATION').pendingDetails).toContain(
      'PD-128',
    );
    // Back within 12 months it is still held.
    const back = {
      ...req,
      trips: [{ departed: '2025-01-01', returned: '2025-12-01' }],
    };
    expect(pathway(back, 'DE-EU-LONG-TERM').status).toBe('NOT_APPLICABLE');
    expect(pathway(back, 'DE-SETTLEMENT').status).toBe('NOT_APPLICABLE');
  });

  test('§ 18d research before training is not the § 16a exception (task 73)', () => {
    const permits = (kind: 'skilled' | 'research') => [
      { kind, from: '2020-09-01', to: '2024-08-31' },
      { kind: 'training' as const, from: '2024-09-01' },
    ];
    // § 16a Abs. 1 Satz 3 names only §§ 18a, 18b.
    expect(
      pathway({ permits: permits('skilled') }, 'DE-SETTLEMENT').status,
    ).toBe('MET');
    expect(
      pathway({ permits: permits('research') }, 'DE-SETTLEMENT').status,
    ).toBe('UNKNOWN');
    // A research permit counts on the skilled worker route (§ 18c Abs. 1).
    expect(
      pathway(
        {
          settlementRoute: 'skilled',
          contributionMonths: 36,
          permits: [{ kind: 'research', from: '2022-03-15' }],
        },
        'DE-SETTLEMENT',
      ).status,
    ).toBe('MET');
  });

  test('time before the first arrival does not count (review69-1)', () => {
    const req = {
      simulationDate: '2026-01-15',
      firstEntry: '2021-04-01',
      permits: [
        { kind: 'other' as const, from: '2021-01-01', to: '2021-06-30' },
        { kind: 'other' as const, from: '2021-07-01' },
      ],
    };
    for (const id of [
      'DE-SETTLEMENT',
      'DE-EU-LONG-TERM',
      'DE-NATURALISATION',
    ] as const) {
      const p = pathway(req, id);
      expect(p.status, id).toBe('FUTURE');
      expect(p.earliestDate, id).toBe('2026-04-01');
    }
  });

  test('already settled: not applicable', () => {
    const p = pathway(
      { permits: [{ kind: 'settlement', from: '2025-01-01' }] },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('NOT_APPLICABLE');
  });
});

describe('Niederlassungserlaubnis for skilled workers (§ 18c Abs. 1)', () => {
  const skilled: Partial<DeRequest> = {
    simulationDate: '2025-01-01',
    settlementRoute: 'skilled',
    permits: [
      { kind: 'study', from: '2020-10-01', to: '2023-05-31' },
      { kind: 'skilled', from: '2023-06-01' },
    ],
    contributionMonths: 36,
  };

  test('3 years and 36 months; study does not count', () => {
    const p = pathway(skilled, 'DE-SETTLEMENT');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-06-01');
  });

  test('2 years and 24 months after training in Germany', () => {
    const p = pathway(
      { ...skilled, trainedInGermany: true, contributionMonths: 24 },
      'DE-SETTLEMENT',
    );
    expect(p.earliestDate).toBe('2025-06-01');
  });

  test('met after 3 years', () => {
    const p = pathway(
      { ...skilled, simulationDate: '2026-11-22' },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('MET');
  });

  test('another kind of permit does not count', () => {
    const p = pathway(
      { ...skilled, permits: [{ kind: 'other', from: '2015-01-01' }] },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('NOT_MET');
  });

  test('contribution months not entered: unknown', () => {
    const p = pathway(
      { ...skilled, contributionMonths: undefined },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('2026-06-01');
  });
});

describe('Niederlassungserlaubnis for Blue Card holders (§ 18c Abs. 2)', () => {
  // 14 months employed on the card by the simulation date.
  const blueCard: Partial<DeRequest> = {
    simulationDate: '2025-06-01',
    settlementRoute: 'blue-card',
    permits: [{ kind: 'blue-card', from: '2024-03-10' }],
    contributionMonths: undefined,
    blueCardEmploymentMonths: 14,
  };

  test('27 months of Blue Card employment', () => {
    const p = pathway(blueCard, 'DE-SETTLEMENT');
    // 13 more months after 2025-06-01.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-07-01');
    expect(p.checks.flatMap(({ sources }) => sources ?? [])).toContainEqual({
      srcId: 'SRC-107',
      locator: 'Nr. 18c.2.1.3 (p118)',
    });
  });

  test('21 months with German at B1', () => {
    const p = pathway({ ...blueCard, germanB1: true }, 'DE-SETTLEMENT');
    expect(p.earliestDate).toBe('2026-01-01');
  });

  test('only Blue Card employment counts (review69-1)', () => {
    const p = pathway(
      {
        ...blueCard,
        simulationDate: '2026-10-01',
        germanB1: true,
        permits: [
          { kind: 'skilled', from: '2024-01-01', to: '2024-12-31' },
          { kind: 'blue-card', from: '2025-01-01' },
        ],
        // All contributions since 2024; 18 months on the Blue Card.
        contributionMonths: 30,
        blueCardEmploymentMonths: 18,
      },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2027-01-01');
    expect(p.checks.map((c) => c.met)).toEqual([true, false]);
  });

  test('§ 18g employment under another permit counts (review69-3)', () => {
    const p = pathway(
      {
        ...blueCard,
        simulationDate: '2026-11-23',
        germanB1: true,
        permits: [
          { kind: 'skilled', from: '2024-09-01' },
          { kind: 'blue-card', from: '2026-08-01' },
        ],
        // The same job met § 18g from 2024-09-01: 26 full months.
        blueCardEmploymentMonths: 26,
      },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('MET');
    expect(p.pendingDetails).toContain('PD-123');
  });

  test('months count only from the switch to the Blue Card (review69-2)', () => {
    const p = pathway(
      {
        ...blueCard,
        simulationDate: '2026-11-23',
        germanB1: true,
        permits: [
          { kind: 'skilled', from: '2026-01-01' },
          { kind: 'blue-card', from: '2027-06-01' },
        ],
        blueCardEmploymentMonths: 0,
      },
      'DE-SETTLEMENT',
    );
    // 21 months from 2027-06-01, not from the simulation date.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2029-03-01');
  });

  test('employment months not entered: unknown', () => {
    const p = pathway(
      { ...blueCard, blueCardEmploymentMonths: undefined },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('§ 18g');
  });

  test('met, and not met without a Blue Card', () => {
    expect(
      pathway({ ...blueCard, blueCardEmploymentMonths: 27 }, 'DE-SETTLEMENT')
        .status,
    ).toBe('MET');
    expect(
      pathway(
        {
          ...blueCard,
          blueCardEmploymentMonths: 27,
          permits: [{ kind: 'skilled', from: '2020-01-01' }],
        },
        'DE-SETTLEMENT',
      ).status,
    ).toBe('NOT_MET');
  });
});

describe('Niederlassungserlaubnis for family of a German (§ 28 Abs. 2)', () => {
  const family: Partial<DeRequest> = {
    simulationDate: '2025-06-01',
    settlementRoute: 'german-family',
    contributionMonths: undefined,
    permits: [
      { kind: 'other', from: '2021-01-01', to: '2023-01-14' },
      { kind: 'german-family', from: '2023-01-15' },
    ],
  };

  test('3 years from the first family permit; no contributions', () => {
    const p = pathway(family, 'DE-SETTLEMENT');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-01-15');
    expect(p.checks).toHaveLength(1);
  });

  test('met after 3 years', () => {
    expect(
      pathway({ ...family, simulationDate: '2026-11-22' }, 'DE-SETTLEMENT')
        .status,
    ).toBe('MET');
  });
});

describe('Niederlassungserlaubnis for refugees (§ 26 Abs. 3)', () => {
  const refugee: Partial<DeRequest> = {
    simulationDate: '2024-01-01',
    settlementRoute: 'refugee',
    contributionMonths: undefined,
    permits: [
      { kind: 'asylum', from: '2020-05-01', to: '2021-04-30' },
      { kind: 'protection', from: '2021-05-01' },
    ],
  };

  test('5 years counting the asylum procedure', () => {
    const p = pathway(refugee, 'DE-SETTLEMENT');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2025-05-01');
  });

  test('3 years with German at C1', () => {
    expect(
      pathway({ ...refugee, germanC1: true }, 'DE-SETTLEMENT').status,
    ).toBe('MET');
  });

  test('not for subsidiary protection (§ 26 Abs. 4)', () => {
    expect(
      pathway(
        {
          ...refugee,
          permits: [
            refugee.permits![0],
            { kind: 'subsidiary', from: '2021-05-01' },
          ],
        },
        'DE-SETTLEMENT',
      ).status,
    ).toBe('NOT_MET');
  });

  test('not met while the claim is pending', () => {
    expect(
      pathway(
        { ...refugee, permits: [{ kind: 'asylum', from: '2018-01-01' }] },
        'DE-SETTLEMENT',
      ).status,
    ).toBe('NOT_MET');
  });
});

describe('Daueraufenthalt-EU (§§ 9a, 9b)', () => {
  test('5 years before applying', () => {
    const p = pathway({}, 'DE-EU-LONG-TERM');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2027-03-15');
  });

  test('met, and not applicable once held', () => {
    expect(
      pathway(
        { permits: [{ kind: 'skilled', from: '2021-03-15' }] },
        'DE-EU-LONG-TERM',
      ).status,
    ).toBe('MET');
    expect(
      pathway(
        { permits: [{ kind: 'eu-long-term', from: '2025-01-01' }] },
        'DE-EU-LONG-TERM',
      ).status,
    ).toBe('NOT_APPLICABLE');
    // A settlement permit can be held with it; not worked out.
    expect(
      pathway(
        { permits: [{ kind: 'eu-long-term', from: '2025-01-01' }] },
        'DE-SETTLEMENT',
      ).summary,
    ).toContain('并持');
  });

  test('temporary purposes do not count (§ 9b Abs. 1 Satz 2, review69-1)', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'temporary', from: '2021-09-01', to: '2022-08-31' },
          { kind: 'skilled', from: '2022-09-01' },
        ],
      },
      'DE-EU-LONG-TERM',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2027-09-01');
  });

  test('study counts at half and cannot be held when applying', () => {
    expect(pathway(studyFirst, 'DE-EU-LONG-TERM').earliestDate).toBe(
      '2025-10-01',
    );
    expect(
      pathway(
        { permits: [{ kind: 'study', from: '2015-01-01' }] },
        'DE-EU-LONG-TERM',
      ).status,
    ).toBe('NOT_MET');
  });

  test('more than 6 months in a row pauses the count', () => {
    const p = pathway(blueCardTrip, 'DE-EU-LONG-TERM');
    // All 242 days abroad, 2023-01-11 to 2023-09-09, are left out.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-11-12');
  });

  test('short trips totalling up to 300 days count (BGB § 191)', () => {
    const permits = [{ kind: 'skilled' as const, from: '2021-03-15' }];
    const p = pathway(
      {
        simulationDate: '2026-01-01',
        permits,
        trips: [
          // 179 + 121 = 300 days abroad: 10 months of 30 days.
          { departed: '2022-01-01', returned: '2022-06-30' },
          { departed: '2023-01-01', returned: '2023-05-03' },
        ],
      },
      'DE-EU-LONG-TERM',
    );
    expect(p.earliestDate).toBe('2026-03-15');
    // 303 days, the fewest 10 calendar months can span, is over 300
    // (review69-2): only the generous reading counts them all.
    const over = pathway(
      {
        simulationDate: '2026-01-01',
        permits,
        trips: [
          { departed: '2022-01-01', returned: '2022-06-30' },
          { departed: '2023-01-01', returned: '2023-05-06' },
        ],
      },
      'DE-EU-LONG-TERM',
    );
    expect(over.status).toBe('FUTURE');
    expect(over.earliestDate).not.toBe('2026-03-15');
    expect(over.summary).toContain('2026-03-15');
  });

  test('a total between the readings of 10 months is unknown (PD-125)', () => {
    const p = pathway(
      {
        simulationDate: '2026-03-15',
        permits: [{ kind: 'skilled', from: '2021-03-15', to: '2026-06-30' }],
        trips: [
          // 179 + 126 = 305 days: only the generous reading counts them,
          // and without them the permit ends first.
          { departed: '2022-01-01', returned: '2022-06-30' },
          { departed: '2023-01-01', returned: '2023-05-08' },
        ],
      },
      'DE-EU-LONG-TERM',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('2026-03-15');
    expect(p.checks[0].met).toBeUndefined();
  });

  test('met today only on the generous reading: unknown (review69-1)', () => {
    const p = pathway(
      {
        simulationDate: '2026-03-15',
        permits: [{ kind: 'skilled', from: '2021-03-15' }],
        trips: [
          { departed: '2022-01-01', returned: '2022-06-30' },
          { departed: '2023-01-01', returned: '2023-05-08' },
        ],
      },
      'DE-EU-LONG-TERM',
    );
    // Certain once the 5 years start inside the first trip and the absences
    // left are 300 days or fewer.
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    expect(p.summary).toContain('2027-01-07');
  });

  test('the asylum procedure counts once protection is granted', () => {
    const permits = [
      { kind: 'asylum' as const, from: '2020-05-01', to: '2021-04-30' },
      { kind: 'protection' as const, from: '2021-05-01' },
    ];
    expect(
      pathway({ simulationDate: '2024-01-01', permits }, 'DE-EU-LONG-TERM')
        .earliestDate,
    ).toBe('2025-05-01');
    expect(
      pathway(
        {
          simulationDate: '2024-01-01',
          permits: [permits[0], { kind: 'other', from: '2021-05-01' }],
        },
        'DE-EU-LONG-TERM',
      ).earliestDate,
    ).toBe('2026-05-01');
  });

  test('also after subsidiary protection (Nr. 5, review69-1)', () => {
    const permits = [
      { kind: 'asylum' as const, from: '2021-05-01', to: '2022-04-30' },
      { kind: 'subsidiary' as const, from: '2022-05-01' },
    ];
    expect(pathway({ permits }, 'DE-EU-LONG-TERM').status).toBe('MET');
    expect(pathway({ permits }, 'DE-NATURALISATION').status).toBe('MET');
  });

  test('a trip that ended the permit resets the count', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'skilled', from: '2019-01-01' },
          { kind: 'skilled', from: '2023-08-01' },
        ],
        trips: [{ departed: '2023-01-10', returned: '2023-08-01' }],
      },
      'DE-EU-LONG-TERM',
    );
    expect(p.earliestDate).toBe('2028-08-01');
  });

  // SRC-100 § 9b Abs. 1 Satz 5, in force from 2026-06-12 (SRC-438 Nr. 111
  // Art. 2 Nr. 3, Art. 13 Abs. 2): a protection holder found in another
  // member state without a right of residence breaks the count.
  describe('found in another member state without a right of residence (§ 9b Abs. 1 Satz 5)', () => {
    const protection = [
      {
        kind: 'protection' as const,
        from: '2021-05-01',
        internationalProtection: true,
      },
    ];
    const found = (
      departed: string,
      returned: string,
      flag: boolean | undefined = true,
    ) => ({ departed, returned, foundWithoutRightElsewhere: flag });

    test('from 2026-06-12 the count starts again on return', () => {
      const p = pathway(
        { permits: protection, trips: [found('2026-07-01', '2026-07-20')] },
        'DE-EU-LONG-TERM',
      );
      expect(p.status).toBe('FUTURE');
      expect(p.earliestDate).toBe('2031-07-20');
      expect(p.pendingDetails).not.toContain('PD-157');
      // The same short trip without the finding counts.
      expect(
        pathway(
          {
            permits: protection,
            trips: [found('2026-07-01', '2026-07-20', false)],
          },
          'DE-EU-LONG-TERM',
        ).status,
      ).toBe('MET');
    });

    test('only for international protection; not for settlement or naturalisation', () => {
      expect(
        pathway(
          {
            permits: [{ kind: 'skilled', from: '2021-05-01' }],
            trips: [found('2026-07-01', '2026-07-20')],
          },
          'DE-EU-LONG-TERM',
        ).status,
      ).toBe('MET');
      expect(
        pathway(
          {
            permits: [{ kind: 'subsidiary', from: '2021-05-01' }],
            trips: [found('2026-07-01', '2026-07-20')],
          },
          'DE-EU-LONG-TERM',
        ).earliestDate,
      ).toBe('2031-07-20');
      expect(
        pathway(
          { permits: protection, trips: [found('2026-07-01', '2026-07-20')] },
          'DE-NATURALISATION',
        ).status,
      ).toBe('MET');
    });

    test('not applied to an application before 2026-06-12', () => {
      expect(
        pathway(
          {
            simulationDate: '2026-06-01',
            permits: protection,
            trips: [found('2026-03-01', '2026-03-20')],
          },
          'DE-EU-LONG-TERM',
        ).status,
      ).toBe('MET');
    });

    // review140-1 #3: the departure itself breaks the count.
    test('a same-day or overnight trip with a finding also breaks the count', () => {
      for (const returned of ['2026-07-01', '2026-07-02']) {
        const p = pathway(
          { permits: protection, trips: [found('2026-07-01', returned)] },
          'DE-EU-LONG-TERM',
        );
        expect(p.status, returned).toBe('FUTURE');
        expect(p.earliestDate, returned).toBe(addYears(returned, 5));
      }
    });

    // review140-2 #1: on the day of return the count has already started again.
    test.each([
      ['same day', '2026-07-01'],
      ['overnight', '2026-07-02'],
    ])('on the day back from a %s trip: yes, no and unanswered', (_, back) => {
      const on = (flag?: boolean) =>
        pathway(
          {
            simulationDate: back,
            permits: protection,
            trips: [
              {
                departed: '2026-07-01',
                returned: back,
                ...(flag !== undefined && { foundWithoutRightElsewhere: flag }),
              },
            ],
          },
          'DE-EU-LONG-TERM',
        );
      const yes = on(true);
      expect(yes.status).toBe('FUTURE');
      expect(yes.earliestDate).toBe(addYears(back, 5));
      expect(on(false).status).toBe('MET');
      expect(on(undefined).status).toBe('UNKNOWN');
    });

    // review140-2 suggestion 1: a trip after the simulation date is described
    // as planned.
    test('a planned trip is described as a future break', () => {
      const p = pathway(
        {
          simulationDate: '2026-06-30',
          permits: protection,
          trips: [found('2026-07-01', '2026-07-20')],
        },
        'DE-EU-LONG-TERM',
      );
      expect(p.status).toBe('MET');
      expect(p.checks[0].text).toContain('计划');
      expect(p.checks[0].text).not.toContain('计时中断');
      const en = evaluateGermany({
        ...base,
        simulationDate: '2026-06-30',
        permits: protection,
        trips: [found('2026-07-01', '2026-07-20')],
        locale: 'en',
      }).pathways.find((x) => x.id === 'DE-EU-LONG-TERM')!;
      expect(en.checks[0].text).toContain('planned');
      expect(en.checks[0].text).not.toContain('broke the count');
    });

    // review140-3: every date boundary of the break, for each answer and
    // trip shape. `yes` breaks the count: unknown on the day of departure
    // (filing before or after leaving changes the result), not met from the
    // next day and started again from the day back. A same-day trip follows
    // the day-back rule. `no` keeps the count; unanswered is unknown once it
    // could matter.
    describe('date boundaries of a break under § 9b Abs. 1 Satz 5', () => {
      type Answer = 'yes' | 'no' | 'unanswered';
      type Expect = 'MET' | 'UNKNOWN' | 'BROKEN';
      const shapes = {
        'several days': {
          departed: '2026-07-01',
          returned: '2026-07-20',
          days: {
            'day before leaving': ['2026-06-30', 'MET', 'MET'],
            'day of leaving': ['2026-07-01', 'UNKNOWN', 'UNKNOWN'],
            'day after leaving': ['2026-07-02', 'BROKEN', 'UNKNOWN'],
            abroad: ['2026-07-10', 'BROKEN', 'UNKNOWN'],
            'day before return': ['2026-07-19', 'BROKEN', 'UNKNOWN'],
            'day of return': ['2026-07-20', 'BROKEN', 'UNKNOWN'],
            'day after return': ['2026-07-21', 'BROKEN', 'UNKNOWN'],
          },
        },
        overnight: {
          departed: '2026-07-01',
          returned: '2026-07-02',
          days: {
            'day before leaving': ['2026-06-30', 'MET', 'MET'],
            // Also the day before return.
            'day of leaving': ['2026-07-01', 'UNKNOWN', 'UNKNOWN'],
            // Also the day after leaving.
            'day of return': ['2026-07-02', 'BROKEN', 'UNKNOWN'],
            'day after return': ['2026-07-03', 'BROKEN', 'UNKNOWN'],
          },
        },
        'same day': {
          departed: '2026-07-01',
          returned: '2026-07-01',
          days: {
            'day before leaving': ['2026-06-30', 'MET', 'MET'],
            // Leaving and return on one day: the day-back rule.
            'day of leaving and return': ['2026-07-01', 'BROKEN', 'UNKNOWN'],
            'day after return': ['2026-07-02', 'BROKEN', 'UNKNOWN'],
          },
        },
      } as const;
      const cases = Object.entries(shapes).flatMap(([shape, s]) =>
        Object.entries(s.days).flatMap(([day, [date, yes, open]]) =>
          (['yes', 'no', 'unanswered'] as Answer[]).map(
            (answer) =>
              [
                shape,
                day,
                answer,
                s.departed,
                s.returned,
                date,
                (answer === 'yes'
                  ? yes
                  : answer === 'no'
                    ? 'MET'
                    : open) as Expect,
              ] as const,
          ),
        ),
      );
      test.each(cases)(
        '%s trip, %s, answer %s',
        (_, __, answer, departed, returned, date, expected) => {
          const p = pathway(
            {
              simulationDate: date,
              permits: protection,
              trips: [
                {
                  departed,
                  returned,
                  ...(answer !== 'unanswered' && {
                    foundWithoutRightElsewhere: answer === 'yes',
                  }),
                },
              ],
            },
            'DE-EU-LONG-TERM',
          );
          if (expected === 'BROKEN') {
            expect(p.status).toBe('FUTURE');
            expect(p.earliestDate).toBe(addYears(returned, 5));
          } else expect(p.status).toBe(expected);
          if (
            expected === 'UNKNOWN' &&
            date === departed &&
            departed < returned
          )
            expect(p.checks[0].text).toContain('先后');
        },
      );
    });

    // review140-1 #4: § 2 Abs. 13 — refugee or subsidiary protection, not
    // asylum under Art. 16a GG alone.
    test('asylum under Art. 16a GG alone does not count; an unknown basis is uncertain', () => {
      const trips = [found('2026-07-01', '2026-07-20')];
      const basis = (internationalProtection?: boolean) =>
        pathway(
          {
            permits: [
              {
                kind: 'protection',
                from: '2021-05-01',
                internationalProtection,
              },
            ],
            trips,
          },
          'DE-EU-LONG-TERM',
        );
      expect(basis(false).status).toBe('MET');
      expect(basis(true).earliestDate).toBe('2031-07-20');
      const open = basis(undefined);
      expect(open.status).toBe('UNKNOWN');
      expect(open.pendingDetails).toContain('PD-157');
      expect(open.summary).toContain('2031-07-20');
    });

    // review140-1 #5: no answer is not a "no".
    test('an unanswered trip is uncertain where it changes the result; an explicit no keeps the count', () => {
      const unanswered = pathway(
        {
          permits: protection,
          trips: [{ departed: '2026-07-01', returned: '2026-07-20' }],
        },
        'DE-EU-LONG-TERM',
      );
      expect(unanswered.status).toBe('UNKNOWN');
      expect(unanswered.pendingDetails).toContain('PD-157');
      expect(
        pathway(
          {
            permits: protection,
            trips: [found('2026-07-01', '2026-07-20', false)],
          },
          'DE-EU-LONG-TERM',
        ).status,
      ).toBe('MET');
      // No protection: the question does not matter.
      expect(
        pathway(
          {
            permits: [{ kind: 'skilled', from: '2021-05-01' }],
            trips: [{ departed: '2026-07-01', returned: '2026-07-20' }],
          },
          'DE-EU-LONG-TERM',
        ).pendingDetails,
      ).not.toContain('PD-157');
    });

    // review140-1 #6: the time check explains a confirmed break.
    test('the time check names the trip that broke the count', () => {
      const p = pathway(
        { permits: protection, trips: [found('2026-07-01', '2026-07-20')] },
        'DE-EU-LONG-TERM',
      );
      expect(p.checks[0].text).toContain('§ 9b Abs. 1 Satz 5');
      expect(p.checks[0].text).toContain('2026-07-01');
    });

    test('a trip before 2026-06-12 is uncertain (no transitional rule, PD-157)', () => {
      const p = pathway(
        { permits: protection, trips: [found('2026-03-01', '2026-03-20')] },
        'DE-EU-LONG-TERM',
      );
      expect(p.status).toBe('UNKNOWN');
      expect(p.pendingDetails).toContain('PD-157');
      // A projection past the start date uses the certain reading and lists
      // the other one.
      const later = pathway(
        {
          simulationDate: '2026-01-01',
          permits: [
            {
              kind: 'protection',
              from: '2021-08-01',
              internationalProtection: true,
            },
          ],
          trips: [found('2025-10-01', '2025-10-10')],
        },
        'DE-EU-LONG-TERM',
      );
      expect(later.status).toBe('FUTURE');
      expect(later.earliestDate).toBe('2030-10-10');
      expect(later.summary).toContain('2026-08-01');
    });
  });
});

describe('Einbürgerung (StAG §§ 9, 10, 12b)', () => {
  test('5 years; the 3-year route is gone from 2025-10-30', () => {
    const p = pathway(
      { permits: [{ kind: 'skilled', from: '2023-06-01' }] },
      'DE-NATURALISATION',
    );
    // 3 years and 5 months on the simulation date: not enough any more.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2028-06-01');
    expect(p.summary).toContain('2025-10-30');
    expect(p.pendingDetails).toContain('PD-129');
  });

  test('a simulation date before 2025-10-30 is noted', () => {
    const p = pathway({ simulationDate: '2025-09-01' }, 'DE-NATURALISATION');
    expect(p.assumptions.join(' ')).toContain('模拟日早于 2025-10-30');
    expect(
      pathway({}, 'DE-NATURALISATION').assumptions.join(' '),
    ).not.toContain('模拟日早于');
    // Before 2024-06-27 the 3-year route did not exist yet.
    const old = pathway(
      { simulationDate: '2024-01-01' },
      'DE-NATURALISATION',
    ).assumptions.join(' ');
    expect(old).toContain('模拟日早于 2024-06-27');
    expect(old).not.toContain('3 年路径');
  });

  test('a § 20 job seeking permit on the day is not met (review69-1, task 73)', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'study', from: '2021-09-01', to: '2026-07-31' },
          { kind: 'job-seeking', from: '2026-08-01' },
        ],
      },
      'DE-NATURALISATION',
    );
    // § 20 is on the list in StAG § 10 Abs. 1 Satz 1 Nr. 2.
    expect(p.status).toBe('NOT_MET');
  });

  test('§ 20 job seeking: settlement yes, EU long-term no (task 73)', () => {
    // § 20 Abs. 1 Nr. 2: job search after § 18d research.
    const req = {
      simulationDate: '2026-03-01',
      permits: [
        { kind: 'research' as const, from: '2020-01-01', to: '2024-12-31' },
        { kind: 'job-seeking' as const, from: '2025-01-01', to: '2026-06-30' },
      ],
    };
    // § 20 does not rule out § 9 (unlike § 20a Abs. 6).
    expect(pathway(req, 'DE-SETTLEMENT').status).toBe('MET');
    // A temporary purpose for EU long-term residence (§ 9a Abs. 3 Nr. 5).
    expect(pathway(req, 'DE-EU-LONG-TERM').status).toBe('NOT_MET');
  });

  test('met today only with discretionary credit: unknown (review69-1)', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'other', from: '2018-01-01', to: '2022-12-31' },
          { kind: 'other', from: '2024-01-01' },
        ],
      },
      'DE-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    expect(p.summary).toContain('2029-01-01');
  });

  test('met after 5 years; study counts in full', () => {
    expect(
      pathway(
        { permits: [{ kind: 'skilled', from: '2021-03-15' }] },
        'DE-NATURALISATION',
      ).status,
    ).toBe('MET');
    const p = pathway(
      { ...studyFirst, simulationDate: '2024-06-01' },
      'DE-NATURALISATION',
    );
    expect(p.earliestDate).toBe('2024-10-01');
  });

  test('a study permit cannot be held when naturalised', () => {
    expect(
      pathway(
        { permits: [{ kind: 'study', from: '2015-01-01' }] },
        'DE-NATURALISATION',
      ).status,
    ).toBe('NOT_MET');
  });

  test('an absence of up to 6 months does not interrupt', () => {
    const p = pathway(
      { trips: [{ departed: '2023-01-10', returned: '2023-07-10' }] },
      'DE-NATURALISATION',
    );
    expect(p.earliestDate).toBe('2027-03-15');
  });

  test('a longer absence interrupts; earlier time only at discretion', () => {
    const p = pathway(
      {
        simulationDate: '2026-01-01',
        permits: [
          { kind: 'blue-card', from: '2022-03-15', to: '2028-01-01' },
          { kind: 'job-seeking', from: '2028-01-02', to: '2029-07-01' },
        ],
        trips: [{ departed: '2023-01-10', returned: '2023-07-11' }],
      },
      'DE-NATURALISATION',
    );
    // Starting again on 2023-07-11 needs 2028-07-11, after the card is
    // replaced. Crediting the 302 days before the trip: 1,524 + 302 = 1,826
    // days on 2027-09-12.
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    expect(p.summary).toContain('2027-09-12');
    expect(p.pendingDetails).toContain('PD-128');
  });

  describe('earlier residence at discretion (§ 12b Abs. 2, PD-128)', () => {
    // Eight months abroad each time: the card outlasts them, residence does
    // not. Before them 366 days (from 2021) and 123 days; again from 2023-09-01.
    const trips = [
      { departed: '2022-01-01', returned: '2022-09-01' },
      { departed: '2023-01-01', returned: '2023-09-01' },
    ];
    const after = (
      simulationDate: string,
      from = '2021-01-01',
      more: Partial<DeRequest> = {},
    ) =>
      pathway(
        {
          simulationDate,
          firstEntry: from,
          permits: [{ kind: 'blue-card', from }],
          trips,
          ...more,
        },
        'DE-NATURALISATION',
      );

    test('every stretch counts, and the certain date stays', () => {
      // 1,337 + 489 = 1,826 days on 2027-04-30.
      const before = after('2027-04-29');
      expect(before).toMatchObject({
        status: 'FUTURE',
        earliestDate: '2028-09-01',
      });
      expect(before.checks[0].text).toMatch(
        /^你以前的居住中断过，国籍机关可以酌情把它计入，合计最多 3 年（PD-128）：计入以后最早 2027-04-30 满 5 年；不计入的，最早 2028-09-01。按 § 37 AufenthG（返回权）重新取得居留的，必须计入，不由国籍机关酌情（Nr. 12b.2.1）。条件：/,
      );
      const open = after('2027-04-30');
      expect(open.status).toBe('UNKNOWN');
      for (const { summary } of [before, open]) {
        expect(summary).toContain(
          '确定满足入籍时间条件的最早日期是 2028-09-01',
        );
        expect(summary).toContain(
          '若国籍机关酌情决定把以前各段居住合计最多 3 年计入（§ 12b Abs. 2，PD-128），最早 2027-04-30。',
        );
      }
      expect(open.checks[0].text).toContain(
        '计入以后模拟日已满 5 年；不计入的，最早 2028-09-01。',
      );
      const sure = after('2028-09-01');
      expect(sure.status).toBe('MET');
      expect(sure.checks[0].text).not.toContain('PD-128');
      // The limit is cited where it is named.
      const cited = [open, sure].map(({ checks }) =>
        checks[0].sources.some(({ locator }) =>
          /^Nr\. 12b\.2\.1/.test(locator),
        ),
      );
      expect(cited).toEqual([true, false]);
    });

    test('three years in all; for spouses two, and only while married', () => {
      // 731 + 1,095 = 1,826 days on 2025-09-01.
      expect(after('2025-08-31', '2012-01-01').summary).toContain(
        '最早 2025-09-01。',
      );
      const spouse = (marriedOn: string, locale: 'zh-CN' | 'en' = 'zh-CN') =>
        after('2025-02-01', '2012-01-01', {
          naturalisationRoute: 'spouse',
          marriedOn,
          locale,
        });
      // 93 days married before the second trip: 1,003 + 93 = 1,096.
      const late = spouse('2022-10-01');
      expect(late.earliestDate).toBe('2026-09-01');
      expect(late.summary).toContain('（只计婚后的居住）');
      expect(late.summary).toContain('最早 2026-05-31。');
      // Two years, married since 2010: 366 days on the last return.
      const text = spouse('2010-01-01', 'en').checks[0].text;
      expect(text).toContain(
        'may count it at its discretion, up to 2 years in all and only while married (PD-128): if it counts, you have the 3 years on the simulation date; if not, from 2026-09-01.',
      );
    });
  });

  test('more than half the years abroad starts the count again', () => {
    const p = pathway(
      {
        simulationDate: '2019-06-01',
        permits: [{ kind: 'skilled', from: '2015-01-01' }],
        trips: [
          { departed: '2016-01-01', returned: '2016-07-01' },
          { departed: '2016-07-01', returned: '2017-01-01' },
          { departed: '2017-01-01', returned: '2017-07-01' },
          { departed: '2017-07-01', returned: '2018-01-01' },
          { departed: '2018-01-01', returned: '2018-07-01' },
          { departed: '2018-07-01', returned: '2019-01-01' },
        ],
      },
      'DE-NATURALISATION',
    );
    // 181 + 183 + 180 + 183 + 180 = 907 days by 2018-07-01; the 913th day
    // abroad, 2018-07-07, goes over 912.5. Starting again on 2019-01-01.
    expect(p.earliestDate).toBe('2024-01-01');
    // Crediting 3 years: 732 + 1,095 = 1,827 days on 2021-01-02.
    expect(p.summary).toContain('2021-01-02');
  });

  test('spouse of a German: 3 years and 2 years of marriage', () => {
    const spouse: Partial<DeRequest> = {
      naturalisationRoute: 'spouse',
      permits: [{ kind: 'german-family', from: '2024-02-01' }],
      marriedOn: '2024-01-10',
    };
    const p = pathway(spouse, 'DE-NATURALISATION');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2027-02-01');
    expect(p.checks.map((c) => c.met)).toEqual([false, true]);
    const later = pathway(
      { ...spouse, marriedOn: '2025-06-01' },
      'DE-NATURALISATION',
    );
    expect(later.earliestDate).toBe('2027-06-01');
    expect(
      pathway({ ...spouse, simulationDate: '2027-03-01' }, 'DE-NATURALISATION')
        .status,
    ).toBe('MET');
  });

  test('the spouse German throughout the 2 years (review69-1)', () => {
    const p = pathway(
      {
        naturalisationRoute: 'spouse',
        permits: [{ kind: 'skilled', from: '2022-01-01' }],
        marriedOn: '2020-01-01',
        spouseGermanSince: '2026-01-01',
      },
      'DE-NATURALISATION',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2028-01-01');
  });

  test('no credit for residence before the marriage (review69-1)', () => {
    const p = pathway(
      {
        naturalisationRoute: 'spouse',
        permits: [
          { kind: 'skilled', from: '2019-01-01', to: '2021-12-31' },
          { kind: 'german-family', from: '2024-10-15' },
        ],
        marriedOn: '2024-10-15',
      },
      'DE-NATURALISATION',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2027-10-15');
    expect(p.pendingDetails).not.toContain('PD-128');
  });
});

describe('every condition a conditional date rests on (task 73)', () => {
  test('EU long-term residence: renewal and absences', () => {
    const p = pathway(
      {
        simulationDate: '2026-03-15',
        permits: [
          {
            kind: 'skilled',
            from: '2021-03-15',
            to: '2026-02-28',
            renewing: true,
          },
        ],
        // 179 + 123 = 302 days abroad: over 300, within 306.
        trips: [
          { departed: '2022-01-01', returned: '2022-06-30' },
          { departed: '2023-01-01', returned: '2023-05-05' },
        ],
      },
      'DE-EU-LONG-TERM',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('§ 81 Abs. 4');
    expect(p.summary).toContain('PD-125');
  });

  test('naturalisation: renewal and discretionary credit', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'other', from: '2018-01-01', to: '2022-12-31' },
          {
            kind: 'other',
            from: '2024-01-01',
            to: '2026-10-31',
            renewing: true,
          },
        ],
      },
      'DE-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('§ 81 Abs. 4');
    expect(p.summary).toContain('§ 12b Abs. 2');
    expect(p.checks[0].text).toContain(
      '计入以后、其他待确认的几点也成立时，模拟日已满 5 年',
    );
    expect(p.pendingDetails).toEqual(
      expect.arrayContaining(['PD-124', 'PD-128']),
    );
  });

  test('settlement: an exchange abroad and a pending renewal', () => {
    const p = pathway(
      {
        permits: [
          { kind: 'study', from: '2021-10-01', to: '2026-05-14' },
          {
            kind: 'skilled',
            from: '2026-05-15',
            to: '2026-10-31',
            renewing: true,
          },
        ],
        trips: [{ departed: '2025-09-15', returned: '2026-05-15' }],
      },
      'DE-SETTLEMENT',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('2025-09-15 至 2026-05-15');
    expect(p.summary).toContain('§ 81 Abs. 4');
  });
});

describe('the date on the last permit (task 273)', () => {
  const ids = [
    'DE-SETTLEMENT',
    'DE-EU-LONG-TERM',
    'DE-NATURALISATION',
  ] as const;
  const at = (req: Partial<DeRequest>) => ids.map((id) => pathway(req, id));

  test('it is when to renew: the projection goes on after it', () => {
    const card = { kind: 'skilled', from: '2024-01-15' } as const;
    for (const renewing of [undefined, true]) {
      const paths = at({ permits: [{ ...card, to: '2027-01-14', renewing }] });
      for (const p of paths) {
        expect(p.earliestDate).toBe('2029-01-15');
        expect(p.assumptions.at(-1)).toContain(
          '最后一张许可的卡面到期日（2027-01-14）之后当作按时续期来推算。',
        );
      }
    }
    expect(at({ permits: [card] }).map((p) => p.earliestDate)).toEqual(
      Array(3).fill('2029-01-15'),
    );
  });

  test.each([
    'job-seeking',
    'opportunity-card',
    'follow-up-card',
    'temporary',
    'temporary-humanitarian',
  ] as const)('%s ends for good', (kind) => {
    const paths = at({
      permits: [
        { kind: 'skilled', from: '2022-03-15', to: '2026-06-30' },
        { kind, from: '2026-07-01', to: '2027-02-28' },
      ],
    });
    for (const p of paths) {
      expect(p.earliestDate).toBeUndefined();
      expect(p.assumptions.join()).not.toContain('卡面到期日');
    }
  });

  test('a trip under way on that date is still judged by it (§ 51 Abs. 1 Nr. 1)', () => {
    const req: Partial<DeRequest> = {
      permits: [{ kind: 'skilled', from: '2022-03-15', to: '2027-01-31' }],
      trips: [{ departed: '2027-01-10', returned: '2027-02-20' }],
    };
    const travel = pathway(req, 'DE-TRAVEL');
    expect(travel.status).toBe('NOT_MET');
    expect(travel.checks[0].text).toContain('2027-01-31');
    for (const p of at(req)) {
      expect(p.status).toBe('NOT_MET');
      expect(p.assumptions.join()).not.toContain('卡面到期日');
    }
    // Back before it: renewed.
    expect(
      pathway(
        { ...req, trips: [{ departed: '2027-01-10', returned: '2027-01-30' }] },
        'DE-SETTLEMENT',
      ).earliestDate,
    ).toBe('2027-03-15');
  });

  test('a permit already replaced does not come back', () => {
    for (const p of at({
      permits: [
        { kind: 'skilled', from: '2020-01-01', to: '2028-12-31' },
        { kind: 'study', from: '2025-01-01', to: '2026-06-30' },
      ],
    }))
      expect(p.status).toBe('NOT_MET');
  });
});

describe('trips abroad and loss of residence (§ 51)', () => {
  test('no trips: not applicable', () => {
    expect(pathway({}, 'DE-TRAVEL').status).toBe('NOT_APPLICABLE');
  });

  test('back on the same day 6 months later is in time', () => {
    const p = pathway(
      { trips: [{ departed: '2023-01-10', returned: '2023-07-10' }] },
      'DE-TRAVEL',
    );
    expect(p.status).toBe('MET');
    expect(p.checks[0].text).toContain('2023-07-10');
  });

  test('a day later the permit has lapsed (§ 51 Abs. 1 Nr. 7)', () => {
    const p = pathway(
      { trips: [{ departed: '2023-01-10', returned: '2023-07-11' }] },
      'DE-TRAVEL',
    );
    expect(p.status).toBe('NOT_MET');
    expect(p.checks[0].met).toBe(false);
  });

  test('a permit that expires while away ends then (§ 51 Abs. 1 Nr. 1, review69-3)', () => {
    const trips = [{ departed: '2026-02-01', returned: '2026-04-15' }];
    const p = pathway(
      {
        permits: [{ kind: 'skilled', from: '2022-03-15', to: '2026-03-31' }],
        trips,
      },
      'DE-TRAVEL',
    );
    expect(p.status).toBe('NOT_MET');
    expect(p.checks[0].text).toContain('2026-03-31');
    // Renewed from 2026-04-01: the 6 months apply.
    expect(
      pathway(
        {
          permits: [
            { kind: 'skilled', from: '2022-03-15', to: '2026-03-31' },
            { kind: 'skilled', from: '2026-04-01' },
          ],
          trips,
        },
        'DE-TRAVEL',
      ).status,
    ).toBe('MET');
  });

  test('a trip while a timely renewal is pending (§ 81 Abs. 4, review69-4)', () => {
    const req = {
      permits: [
        {
          kind: 'skilled' as const,
          from: '2020-01-01',
          to: '2026-03-31',
          renewing: true,
        },
        { kind: 'skilled' as const, from: '2026-05-01' },
      ],
      trips: [{ departed: '2026-03-27', returned: '2026-04-06' }],
    };
    expect(pathway(req, 'DE-TRAVEL').status).toBe('MET');
    expect(pathway(req, 'DE-SETTLEMENT').status).toBe('MET');
    // Without the renewal ticked the permit ends on 2026-03-31.
    const late = {
      ...req,
      permits: [{ ...req.permits[0], renewing: false }, req.permits[1]],
    };
    expect(pathway(late, 'DE-TRAVEL').status).toBe('NOT_MET');
  });

  describe('waiting for a renewal decision (§ 81 Abs. 4, review69-5/6)', () => {
    const req = {
      permits: [
        {
          kind: 'skilled' as const,
          from: '2021-11-15',
          to: '2026-10-31',
          renewing: true,
        },
      ],
    };
    // The 5 years end on 2026-11-15, after the card ran out.
    test('settlement: only if the renewal is granted', () => {
      const p = pathway(req, 'DE-SETTLEMENT');
      expect(p.status).toBe('UNKNOWN');
      expect(p.summary).toContain('§ 81 Abs. 4');
      // Without contribution months the summary still names the renewal,
      // and does not say the years are met (review69-7).
      const blank = pathway(
        { ...req, contributionMonths: undefined },
        'DE-SETTLEMENT',
      ).summary;
      expect(blank).toContain('§ 81 Abs. 4');
      expect(blank).toContain('只在下述待确认的情形下满足');
    });

    test('EU long-term residence: only if the renewal is granted', () => {
      const p = pathway(req, 'DE-EU-LONG-TERM');
      expect(p.status).toBe('UNKNOWN');
      expect(p.summary).toContain('§ 81 Abs. 4');
    });

    test('naturalisation: the wait counts, holding on the day is disputed (review69-6/8)', () => {
      const p = pathway(req, 'DE-NATURALISATION');
      // The 5 years are reached with the wait (review69-6), but holding a
      // permit on the day rests only on the pending renewal (review69-8).
      expect(p.status).toBe('UNKNOWN');
      expect(p.checks[0].met).toBeUndefined();
      expect(p.summary).toContain('最早 2026-11-22');
      expect(p.summary).toContain('§ 10 Abs. 1 Satz 1 Nr. 2');
    });

    test('already back, still pending: on the old permit (review69-9)', () => {
      const p = pathway(
        {
          simulationDate: '2026-11-23',
          permits: [
            {
              kind: 'skilled',
              from: '2024-03-15',
              to: '2026-10-31',
              renewing: true,
            },
          ],
          trips: [{ departed: '2026-10-25', returned: '2026-11-05' }],
        },
        'DE-TRAVEL',
      );
      expect(p.status).toBe('MET');
      // Worded as the § 51 limit, not an unconditional date (review69-10).
      expect(p.checks[0].text).toContain('§ 51 的返回期限为 2027-04-25');
    });

    test('trips back after the old expiry are conditional (review69-8)', () => {
      const permits = [
        {
          kind: 'skilled' as const,
          from: '2022-03-15',
          to: '2026-12-31',
          renewing: true,
        },
      ];
      const p = pathway(
        {
          permits,
          trips: [{ departed: '2026-12-20', returned: '2027-01-10' }],
        },
        'DE-TRAVEL',
      );
      expect(p.status).toBe('UNKNOWN');
      expect(p.checks[0].met).toBeUndefined();
      expect(p.checks[0].text).toContain('2027-06-20');
      // A Blue Card: the summary gives its 12 months too.
      const blue = pathway(
        {
          permits: [{ ...permits[0], kind: 'blue-card' }],
          trips: [{ departed: '2026-12-20', returned: '2027-01-10' }],
        },
        'DE-TRAVEL',
      );
      expect(blue.checks[0].text).toContain('2027-12-20');
      expect(blue.summary).toContain('欧盟蓝卡 12 个月');
      // Back before the old expiry: as before.
      expect(
        pathway(
          {
            permits,
            trips: [{ departed: '2026-12-01', returned: '2026-12-15' }],
          },
          'DE-TRAVEL',
        ).status,
      ).toBe('MET');
    });

    test('naturalisation: later waiting time is conditional (review69-7)', () => {
      const p = pathway(
        {
          permits: [
            {
              kind: 'skilled',
              from: '2022-03-15',
              to: '2026-10-31',
              renewing: true,
            },
          ],
        },
        'DE-NATURALISATION',
      );
      // 5 years only on 2027-03-15, after the simulation date.
      expect(p.status).toBe('UNKNOWN');
      expect(p.earliestDate).toBeUndefined();
      expect(p.summary).toContain('2027-03-15');
    });

    test('EU long-term residence: renewal pending (review69-7, task 73)', () => {
      const p = pathway(
        {
          simulationDate: '2027-05-01',
          permits: [
            {
              kind: 'temporary-humanitarian',
              from: '2022-04-01',
              to: '2025-03-03',
            },
            {
              kind: 'skilled',
              from: '2025-03-04',
              to: '2027-03-31',
              renewing: true,
            },
          ],
        },
        'DE-EU-LONG-TERM',
      );
      // Met on the simulation date only if the renewal is granted and the
      // § 24 time counts: both named.
      expect(p.status).toBe('UNKNOWN');
      expect(p.summary).toContain('§ 81 Abs. 4');
      expect(p.summary).toContain('§ 24');
    });

    test('training after a skilled worker permit: also uncertain (review69-6)', () => {
      const p = pathway(
        {
          permits: [
            { kind: 'skilled', from: '2018-01-01', to: '2022-12-31' },
            {
              kind: 'training',
              from: '2023-01-01',
              to: '2026-08-31',
              renewing: true,
            },
          ],
        },
        'DE-SETTLEMENT',
      );
      expect(p.status).toBe('UNKNOWN');
    });
  });

  test('a permit extended by law: enter the legal end date (review69-5)', () => {
    const p = pathway(
      {
        // Temporary protection (§ 24) with the date it was extended to.
        permits: [
          {
            kind: 'temporary-humanitarian',
            from: '2024-04-01',
            to: '2027-03-04',
          },
        ],
        trips: [{ departed: '2026-02-27', returned: '2026-03-10' }],
      },
      'DE-TRAVEL',
    );
    expect(p.status).toBe('MET');
  });

  test('an unlimited permit has no expiry near the forecast limit (review69-4)', () => {
    const p = pathway(
      {
        permits: [{ kind: 'settlement', from: '2020-01-01' }],
        trips: [{ departed: '2036-10-01', returned: '2037-01-01' }],
      },
      'DE-TRAVEL',
    );
    expect(p.status).toBe('MET');
  });

  test('a study permit and EU student mobility (§ 51 Abs. 1a, review69-10)', () => {
    const req = {
      simulationDate: '2026-06-01',
      permits: [
        { kind: 'study' as const, from: '2024-10-01', to: '2026-09-30' },
      ],
      // Two semesters in France under Directive (EU) 2016/801.
      trips: [{ departed: '2025-09-15', returned: '2026-05-15' }],
    };
    const p = pathway(req, 'DE-TRAVEL');
    expect(p.status).toBe('UNKNOWN');
    expect(p.checks[0].met).toBeUndefined();
    expect(p.summary).toContain('§ 51 Abs. 1a');
    expect(p.checks[0].text).toContain('2026-03-15');
  });

  test('a research permit and EU researcher mobility (§ 51 Abs. 1a, task 73)', () => {
    const p = pathway(
      {
        simulationDate: '2026-06-01',
        permits: [{ kind: 'research', from: '2024-10-01', to: '2026-09-30' }],
        trips: [{ departed: '2025-09-15', returned: '2026-05-15' }],
      },
      'DE-TRAVEL',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('§ 51 Abs. 1a');
  });

  test('a study permit that ran out before the return lapsed (review69-11)', () => {
    const p = pathway(
      {
        simulationDate: '2026-06-01',
        permits: [{ kind: 'study', from: '2024-10-01', to: '2026-04-30' }],
        trips: [{ departed: '2025-09-15', returned: '2026-05-15' }],
      },
      'DE-TRAVEL',
    );
    // § 51 Abs. 1a spares only Nr. 6 and 7, not the expiry (Nr. 1).
    expect(p.status).toBe('NOT_MET');
    expect(p.checks[0].text).toContain('2026-04-30');
  });

  test('a second trip names the earlier trip as the cause (review73-1)', () => {
    const req = {
      permits: [{ kind: 'eu-long-term' as const, from: '2020-01-01' }],
      trips: [
        // 13 months away: lapsed only if all of it was outside the EU.
        { departed: '2023-01-10', returned: '2024-03-01' },
        { departed: '2024-06-01', returned: '2024-06-20' },
      ],
    };
    const travel = pathway(req, 'DE-TRAVEL');
    expect(travel.checks[1].met).toBeUndefined();
    expect(travel.checks[1].text).toContain('2023-01-10 至 2024-03-01');
    const eu = pathway(req, 'DE-EU-LONG-TERM');
    expect(eu.summary).toContain('2023-01-10 至 2024-03-01');
    expect(eu.summary).not.toContain('2024-06-01 至 2024-06-20');
  });

  test('a second long trip may end EU long-term residence on its own (review73-2)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-23',
        permits: [{ kind: 'eu-long-term', from: '2018-01-01' }],
        trips: [
          { departed: '2021-06-01', returned: '2022-07-01' },
          { departed: '2023-06-01', returned: '2024-07-01' },
        ],
      },
      'DE-TRAVEL',
    );
    expect(p.status).toBe('UNKNOWN');
    // Both trips may end it if spent outside the EU, and whether it was
    // still held for the second depends on the first.
    expect(p.summary).toContain(
      '2021-06-01 至 2022-07-01、2023-06-01 至 2024-07-01 持欧盟长期居留离开德国较久',
    );
    expect(p.summary).toContain(
      '2023-06-01 至 2024-07-01 出境时是否仍持有许可',
    );
  });

  test('a trip past the opportunity card expiry (review73-3)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-23',
        firstEntry: '2026-06-01',
        permits: [
          { kind: 'opportunity-card', from: '2026-06-01', to: '2027-05-31' },
        ],
        trips: [{ departed: '2027-05-25', returned: '2027-06-15' }],
      },
      'DE-TRAVEL',
    );
    // § 51 Abs. 1 Nr. 1: the card ends on its expiry while you are away.
    expect(p.status).toBe('NOT_MET');
    expect(p.checks[0].text).toContain('2027-05-31');
  });

  test('the EU summary names both long trips (review73-3)', () => {
    const req = {
      simulationDate: '2026-11-23',
      permits: [{ kind: 'eu-long-term' as const, from: '2018-01-01' }],
      trips: [
        { departed: '2021-06-01', returned: '2022-07-01' },
        { departed: '2023-06-01', returned: '2024-07-01' },
      ],
    };
    for (const id of ['DE-EU-LONG-TERM', 'DE-SETTLEMENT'] as const) {
      const p = pathway(req, id);
      expect(p.summary).toContain('2023-06-01 至 2024-07-01');
      expect(p.summary).toContain(
        '之前 2021-06-01 至 2022-07-01 的出境也可能已使其失效',
      );
    }
  });

  test('every undetermined earlier trip is named (review73-4)', () => {
    const req = {
      simulationDate: '2026-11-23',
      permits: [{ kind: 'eu-long-term' as const, from: '2018-01-01' }],
      trips: [
        { departed: '2021-06-01', returned: '2022-07-01' },
        { departed: '2023-06-01', returned: '2024-07-01' },
        { departed: '2025-06-01', returned: '2026-07-01' },
      ],
    };
    const both = '2021-06-01 至 2022-07-01、2023-06-01 至 2024-07-01';
    for (const id of ['DE-EU-LONG-TERM', 'DE-SETTLEMENT'] as const) {
      const p = pathway(req, id);
      expect(p.summary).toContain('2025-06-01 至 2026-07-01');
      expect(p.summary).toContain(`之前 ${both} 的出境也可能已使其失效`);
    }
    expect(pathway(req, 'DE-TRAVEL').checks[2].text).toContain(
      `取决于之前 ${both} 的出境`,
    );
  });

  test('a short trip after an undetermined exchange (task 73)', () => {
    const p = pathway(
      {
        simulationDate: '2026-08-01',
        permits: [{ kind: 'study', from: '2024-10-01', to: '2026-09-30' }],
        trips: [
          { departed: '2025-09-15', returned: '2026-05-15' },
          { departed: '2026-07-01', returned: '2026-07-20' },
        ],
      },
      'DE-TRAVEL',
    );
    // Whether the permit still existed on 2026-07-01 depends on the first
    // trip.
    expect(p.status).toBe('UNKNOWN');
    expect(p.checks[1].met).toBeUndefined();
    expect(p.checks[1].text).toContain('2025-09-15 至 2026-05-15');
    // With a new permit in between, the second trip is on that permit.
    expect(
      pathway(
        {
          simulationDate: '2026-08-01',
          permits: [
            { kind: 'study', from: '2024-10-01', to: '2026-09-30' },
            { kind: 'skilled', from: '2026-06-01' },
          ],
          trips: [
            { departed: '2025-09-15', returned: '2026-05-15' },
            { departed: '2026-07-01', returned: '2026-07-20' },
          ],
        },
        'DE-TRAVEL',
      ).checks[1].met,
    ).toBe(true);
  });

  test('a new permit after an undetermined exchange (review69-11)', () => {
    const req = {
      simulationDate: '2026-11-23',
      contributionMonths: 17,
      permits: [
        { kind: 'study' as const, from: '2024-10-01', to: '2026-09-30' },
        { kind: 'skilled' as const, from: '2026-05-15', to: '2030-05-14' },
        { kind: 'skilled' as const, from: '2030-05-15', to: '2034-05-14' },
      ],
      trips: [{ departed: '2025-09-15', returned: '2026-05-15' }],
    };
    expect(pathway(req, 'DE-TRAVEL').status).toBe('UNKNOWN');
    // Certain: the study permit lapsed, so the count starts again on
    // 2026-05-15; if it did not, the earlier dates.
    const settlement = pathway(req, 'DE-SETTLEMENT');
    expect(settlement.status).toBe('FUTURE');
    expect(settlement.earliestDate).toBe('2031-05-15');
    expect(settlement.summary).toContain('2030-08-23');
    const eu = pathway(req, 'DE-EU-LONG-TERM');
    expect(eu.status).toBe('FUTURE');
    expect(eu.earliestDate).toBe('2031-05-15');
    expect(eu.summary).toContain('2030-11-21');
  });

  test('naturalisation after a possible lapse and a gap (task 73)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-23',
        permits: [
          { kind: 'eu-long-term', from: '2024-01-01' },
          { kind: 'skilled', from: '2026-09-01' },
        ],
        // 13 months away, back 2026-02-01; a new permit only from 2026-09-01.
        trips: [{ departed: '2025-01-01', returned: '2026-02-01' }],
      },
      'DE-NATURALISATION',
    );
    // Certain: lapsed, so lawful residence starts again with the new permit.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2031-09-01');
    // Not lapsed, and with the year before the trip credited: 2030-01-30.
    expect(p.summary).toContain('2030-01-30');
    expect(p.summary).toContain('2025-01-01 至 2026-02-01');
    expect(p.summary).toContain('§ 12b Abs. 2');
  });

  test('the same after EU long-term residence that may have lapsed (review69-11)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-23',
        permits: [
          { kind: 'eu-long-term', from: '2024-01-01' },
          { kind: 'skilled', from: '2026-03-01' },
        ],
        // 13 months away: lapsed only if all of it was outside the EU.
        trips: [{ departed: '2025-01-01', returned: '2026-02-01' }],
      },
      'DE-SETTLEMENT',
    );
    // Certain: lapsed, so the count starts again with the new permit.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2031-03-01');
  });

  test('12 months on a Blue Card (§ 51 Abs. 10)', () => {
    const permits = [{ kind: 'blue-card' as const, from: '2022-01-01' }];
    expect(
      pathway(
        {
          permits,
          trips: [{ departed: '2023-01-10', returned: '2024-01-10' }],
        },
        'DE-TRAVEL',
      ).status,
    ).toBe('MET');
    expect(
      pathway(
        {
          permits,
          trips: [{ departed: '2023-01-10', returned: '2024-01-11' }],
        },
        'DE-TRAVEL',
      ).status,
    ).toBe('NOT_MET');
  });

  test('EU long-term residence: 12 months outside the EU is unknown, 6 years lapses', () => {
    const permits = [{ kind: 'eu-long-term' as const, from: '2020-01-01' }];
    expect(
      pathway(
        {
          permits,
          trips: [{ departed: '2023-01-10', returned: '2024-03-01' }],
        },
        'DE-TRAVEL',
      ).status,
    ).toBe('UNKNOWN');
    // After a Blue Card the EU limit is 24 months.
    expect(
      pathway(
        {
          permits: [
            { kind: 'blue-card', from: '2018-01-01', to: '2019-12-31' },
            ...permits,
          ],
          trips: [{ departed: '2023-01-10', returned: '2024-03-01' }],
        },
        'DE-TRAVEL',
      ).status,
    ).toBe('MET');
    expect(
      pathway(
        {
          permits,
          trips: [{ departed: '2023-01-10', returned: '2029-01-11' }],
        },
        'DE-TRAVEL',
      ).status,
    ).toBe('NOT_MET');
  });

  // § 51 Abs. 1 Nr. 7 looks at the absence, not at the card (task 293).
  describe('a permit that starts during a long trip', () => {
    // 7 months away; 6 months are up on 2025-09-01.
    const trips = [{ departed: '2025-03-01', returned: '2025-10-01' }];
    const results = (
      permits: DeRequest['permits'],
      away: DeRequest['trips'] = trips,
    ) =>
      evaluateGermany({
        ...base,
        simulationDate: '2026-12-30',
        firstEntry: '2022-01-01',
        permits,
        trips: away,
      }).pathways;
    const outcome = (...args: Parameters<typeof results>) =>
      results(...args).map((p) => [
        p.status,
        p.earliestDate,
        ...p.checks.map((c) => c.met),
      ]);
    const permit = (
      kind: DePermit['kind'],
      from: string,
      to?: string,
      renewing?: boolean,
    ): DePermit => ({ kind, from, to, renewing });
    const lapsed = ['NOT_MET', undefined];

    test('renewed while away: lost with the old card, as if it were one card', () => {
      const one = [permit('skilled', '2022-01-01', '2028-12-31')];
      const two = [
        permit('skilled', '2022-01-01', '2025-06-30'),
        permit('skilled', '2025-07-01', '2028-12-31'),
      ];
      expect(outcome(two)).toEqual(outcome(one));
      const [settlement, eu, naturalisation, travel] = results(two);
      for (const p of [settlement, eu, naturalisation, travel])
        expect([p.status, p.earliestDate]).toEqual(lapsed);
      // Each result says why, and where an approved deadline goes.
      const reason =
        '2025-03-01 至 2025-10-01 离境超过 6 个月，许可在 2025-09-01 之后已经失效，离境期间续期的许可也一起失效';
      for (const text of [
        settlement.checks[0].text,
        eu.checks[0].text,
        naturalisation.checks[0].text,
        travel.summary,
      ]) {
        expect(text).toContain(reason);
        expect(text).toContain('批准过更长返回期限');
      }
      // First, since the summary list shows one sentence only.
      expect(settlement.checks[0].text.startsWith(reason)).toBe(true);
      expect(results(one)[0].checks[0].text).not.toContain('离境超过');
      // Back on the last day: both cards count.
      const inTime = [{ departed: '2025-03-01', returned: '2025-09-01' }];
      expect(outcome(two, inTime)).toEqual(outcome(one, inTime));
      expect(results(two, inTime)[0].earliestDate).toBe('2027-01-01');
    });

    test('a new card issued after coming back starts the count again', () => {
      const [settlement, eu, naturalisation, travel] = results([
        permit('skilled', '2022-01-01', '2025-11-14'),
        permit('skilled', '2025-11-15', '2028-12-31'),
      ]);
      for (const p of [settlement, eu, naturalisation]) {
        expect([p.status, p.earliestDate]).toEqual(['FUTURE', '2030-11-15']);
        expect(p.checks[0].text).not.toContain('离境超过');
      }
      expect(travel.status).toBe('NOT_MET');
    });

    test.each([
      ['the old card ran to the day before', '2025-09-14', undefined],
      ['the old card has no expiry entered', undefined, undefined],
      ['the old card still ran', '2026-12-31', undefined],
      ['applied for before the old card ran out', '2025-08-31', true],
    ])(
      'renewed after the title had lapsed, still away: not restored (%s)',
      (_, to, renewing) => {
        expect(
          results([
            permit('skilled', '2022-01-01', to, renewing),
            permit('skilled', '2025-09-15', '2028-12-31'),
          ]).map((p) => [p.status, p.earliestDate]),
        ).toEqual([lapsed, lapsed, lapsed, lapsed]);
      },
    );

    test.each([
      ['entered from the day of return', '2025-06-30', '2025-10-01'],
      ['issued after the old card had run out', '2025-08-31', '2025-09-15'],
    ])('a new visa for the way back is a new title (%s)', (_, to, from) => {
      expect(
        results([
          permit('skilled', '2022-01-01', to),
          permit('skilled', from, '2028-12-31'),
        ])
          .slice(0, 3)
          .map((p) => p.earliestDate),
      ).toEqual(['2030-10-01', '2030-10-01', '2030-10-01']);
    });

    test('the date printed on a settlement permit does not end it', () => {
      expect(
        results([
          permit('settlement', '2022-01-01', '2025-05-31'),
          permit('settlement', '2025-07-01'),
        ]).map((p) => [p.status, p.earliestDate]),
      ).toEqual([lapsed, lapsed, lapsed, lapsed]);
    });

    test('lost on this trip, a renewal on a later long one is lost too', () => {
      const later = { departed: '2026-02-01', returned: '2026-10-01' };
      for (const to of [undefined, '2026-04-30', '2026-12-31'])
        expect(
          results(
            [
              permit('skilled', '2022-01-01', to),
              permit('skilled', '2026-05-01', '2028-12-31'),
            ],
            [{ departed: '2025-03-01', returned: '2025-10-01' }, later],
          ).map((p) => p.earliestDate),
        ).toEqual([undefined, undefined, undefined, undefined]);
    });

    test('switched to a Blue Card while away: its 12 months count (Abs. 10)', () => {
      const permits = [
        permit('skilled', '2022-01-01', '2025-06-30'),
        permit('blue-card', '2025-07-01', '2028-12-31'),
      ];
      const [settlement, , , travel] = results(permits);
      expect(travel.status).toBe('MET');
      expect(travel.checks[0].text).toContain('最晚 2026-03-01 返回');
      // 214 days away, 184 of them credited (§ 9 Abs. 4 Nr. 2).
      expect(settlement.earliestDate).toBe('2027-01-30');
      // A day too late for the Blue Card as well.
      const late = results(permits, [
        { departed: '2025-03-01', returned: '2026-03-02' },
      ]);
      expect(late[3].status).toBe('UNKNOWN');
      // A short trip is judged by the permit you left with, as before.
      const [, , , brief] = results(permits, [
        { departed: '2025-06-01', returned: '2025-08-01' },
      ]);
      expect(brief.checks[0].text).toBe(
        '2025-06-01 至 2025-08-01（出境时持技术工人许可）：最晚 2025-12-01 返回',
      );
    });

    test.each([
      // Before: certain dates counted from the return, or no lapse at all.
      [
        'study, then skilled in month 4',
        permit('study', '2022-01-01', '2025-06-30'),
        permit('skilled', '2025-07-01', '2028-12-31'),
        '2025-10-01',
        '2028-10-31',
      ],
      [
        'Blue Card, then skilled in month 8',
        permit('blue-card', '2022-01-01', '2025-10-31'),
        permit('skilled', '2025-11-01', '2028-12-31'),
        '2025-12-20',
        '2027-04-20',
      ],
    ])(
      'switched to another kind and back after its months: open (PD-757; %s)',
      (_, held, next, returned, date) => {
        const all = results(
          [held, next],
          [{ departed: '2025-03-01', returned }],
        );
        for (const p of all) {
          expect([p.status, p.earliestDate]).toEqual(['UNKNOWN', undefined]);
          expect(p.pendingDetails).toContain('PD-757');
          expect(p.summary).not.toMatch(/undefined|null/);
        }
        const [settlement, , , travel] = all;
        expect(settlement.summary).toContain(
          `没有使许可失效（见"出境与居留失效"），最早 ${date}`,
        );
        expect(settlement.checks[0].text).toContain('离境期间换成了另一种许可');
        expect(travel.summary).toContain('法条没有写（PD-757）');
        expect(travel.checks[0].text).toContain('2025-09-01');
      },
    );

    test('a switched permit that ran out while away has lapsed (Nr. 1)', () => {
      const [, , , travel] = results([
        permit('study', '2022-01-01', '2025-06-30'),
        permit('skilled', '2025-07-01', '2025-09-15'),
      ]);
      expect(travel.status).toBe('NOT_MET');
      expect(travel.checks[0].text).toContain('许可 2025-09-15 到期');
    });

    test('renewed on a short trip and run out before the return (Nr. 1)', () => {
      const away = [{ departed: '2027-01-10', returned: '2027-04-20' }];
      const one = [permit('skilled', '2022-06-01', '2027-03-31')];
      const two = [
        permit('skilled', '2022-06-01', '2027-01-31'),
        permit('skilled', '2027-02-01', '2027-03-31'),
      ];
      expect(outcome(two, away)).toEqual(outcome(one, away));
      expect(results(two, away)[0].status).toBe('NOT_MET');
    });

    test('a doubt about EU mobility reaches the renewed study permit', () => {
      const skilled = permit('skilled', '2026-07-01', '2030-06-30');
      const one = [permit('study', '2022-01-01', '2026-06-30'), skilled];
      const two = [
        permit('study', '2022-01-01', '2025-06-30'),
        permit('study', '2025-07-01', '2026-06-30'),
        skilled,
      ];
      expect(outcome(two)).toEqual(outcome(one));
      expect(results(two)[0].summary).toBe(results(one)[0].summary);
      // Certain only from the skilled worker permit on.
      expect(results(two)[0].earliestDate).toBe('2031-07-01');
    });

    test('a renewal on a second long trip does not restore the title either', () => {
      const away = [
        { departed: '2023-03-01', returned: '2023-10-01' },
        { departed: '2024-02-01', returned: '2024-09-01' },
      ];
      const two = [
        permit('skilled', '2022-01-01', '2024-05-31'),
        permit('skilled', '2024-06-01', '2028-12-31'),
      ];
      expect(results(two, away)[0].status).toBe('NOT_MET');
      // On a short trip the authority in Germany had issued it: a new title.
      expect(
        results(two, [
          away[0],
          { departed: '2024-05-20', returned: '2024-06-10' },
        ])[0].earliestDate,
      ).toBe('2029-06-01');
    });
  });

  // § 51 Abs. 10 does not list permits under § 18c Abs. 2, the ministry's
  // guidance does (PD-758, task 293).
  describe('a settlement permit after a Blue Card', () => {
    const blue: DePermit = {
      kind: 'blue-card',
      from: '2016-01-01',
      to: '2020-12-31',
    };
    const settled: DePermit = { kind: 'settlement', from: '2021-01-01' };
    const results = (
      permits: DePermit[],
      returned = '2025-11-01',
      more: DeRequest['trips'] = [],
    ) =>
      evaluateGermany({
        ...base,
        simulationDate: '2026-12-30',
        firstEntry: '2016-01-01',
        permits,
        trips: [{ departed: '2025-03-01', returned }, ...more],
      }).pathways;
    const travel = (...args: Parameters<typeof results>) => results(...args)[3];

    test.each([
      ['2025-09-01', 'MET'],
      ['2025-09-02', 'UNKNOWN'],
      ['2026-03-01', 'UNKNOWN'],
      ['2026-03-02', 'NOT_MET'],
    ])('left on 2025-03-01, back on %s: %s', (returned, status) => {
      expect(travel([blue, settled], returned).status).toBe(status);
    });

    test('says how the law and the guidance differ', () => {
      const all = results([blue, settled]);
      for (const p of all) {
        expect([p.status, p.earliestDate]).toEqual(['UNKNOWN', undefined]);
        expect(p.pendingDetails).toContain('PD-758');
        expect(p.pendingDetails).not.toContain('PD-757');
      }
      const [settlement, , , trips] = all;
      for (const text of [settlement.checks[0].text, trips.summary]) {
        expect(text).toMatch(/^2025-03-01 至 2025-11-01 离境超过 6 个月/);
        expect(text).toContain('§ 51 Abs. 10 的 12 个月没有列这一类');
        expect(text).toContain('Nr. 18g.V.2（p153）写也按 12 个月');
      }
      expect(settlement.summary).toContain('你持有的定居许可可能已因');
      expect(trips.checks[0].text).toContain(
        '按法条最晚 2025-09-01 返回，按内政部的说明最晚 2026-03-01 返回',
      );
      expect(trips.checks[0].sources).toContainEqual({
        srcId: 'SRC-107',
        locator: 'Nr. 18g.V.2 (p153)',
      });
    });

    test('a later trip on it is as open, and a renewed card changes nothing', () => {
      const later = [{ departed: '2026-04-01', returned: '2026-04-20' }];
      const p = travel([blue, settled], undefined, later);
      expect(p.checks.map((c) => c.met)).toEqual([undefined, undefined]);
      expect(
        travel([
          blue,
          { ...settled, to: '2023-12-31' },
          {
            kind: 'settlement',
            from: '2024-01-01',
          },
        ]).status,
      ).toBe('UNKNOWN');
    });

    test.each([
      [
        'another permit before it',
        [{ ...blue, kind: 'skilled' as const }, settled],
      ],
      ['no permit entered before it', [settled]],
      [
        'the Blue Card not the last one before it',
        [
          { ...blue, to: '2018-12-31' },
          { kind: 'skilled' as const, from: '2019-01-01', to: '2020-12-31' },
          settled,
        ],
      ],
      [
        // Issued since the settlement permit was taken as lapsed.
        'a limited permit issued after it',
        [
          blue,
          settled,
          { kind: 'skilled' as const, from: '2025-11-01', to: '2029-10-31' },
        ],
      ],
    ])('%s: the 6 months of the law', (_, permits) => {
      const p = travel(permits);
      expect(p.status).toBe('NOT_MET');
      expect(p.pendingDetails).not.toContain('PD-758');
    });
  });

  test('a settlement permit entered alone: asks for the Blue Card before it', () => {
    const settled: DePermit = { kind: 'settlement', from: '2021-01-01' };
    const results = (permits: DePermit[], returned: string) =>
      evaluateGermany({
        ...base,
        simulationDate: '2026-12-30',
        firstEntry: '2016-01-01',
        permits,
        trips: [{ departed: '2025-03-01', returned }],
      }).pathways;
    const reminder = '请把之前的蓝卡也填进许可记录，结果可能不同（PD-758）';
    const all = results([settled], '2025-11-01');
    for (const p of all)
      expect([p.status, p.earliestDate]).toEqual(['NOT_MET', undefined]);
    for (const p of all.slice(0, 3))
      expect(p.checks[0].text).toMatch(
        /^2025-03-01 至 2025-11-01 离境超过 6 个月，定居许可按失效处理[^。]*结果可能不同（PD-758）。/,
      );
    expect(all[3].summary).toContain(reminder);
    // Not where the Blue Card would change nothing: back in time, away for
    // more than its 12 months too, another permit before or after it.
    const skilled = (from: string, to: string): DePermit => ({
      kind: 'skilled',
      from,
      to,
    });
    for (const [permits, returned] of [
      [[settled], '2025-09-01'],
      [[settled], '2026-03-02'],
      [[skilled('2016-01-01', '2020-12-31'), settled], '2025-11-01'],
      [[settled, skilled('2025-11-01', '2029-10-31')], '2025-11-01'],
    ] as [DePermit[], string][])
      expect(JSON.stringify(results(permits, returned))).not.toContain(
        reminder,
      );
  });

  test('English text', () => {
    const p = evaluateGermany({ ...base, locale: 'en' }).pathways[0];
    expect(p.title).toBe('Settlement permit (Niederlassungserlaubnis)');
    expect(p.summary).toContain('2027-03-15');
  });
});

describe('conditional readings (review73-4)', () => {
  const d = '2027-01-01';
  test('one reading required, plus either of two', () => {
    expect(
      needed(
        ['lapse', 'pending', 'absence'],
        (_, a) => a.has('pending') && (a.has('lapse') || a.has('absence')),
        d,
      ),
    ).toEqual({ all: ['pending'], any: ['lapse', 'absence'] });
  });
  test('all required, or each enough', () => {
    expect(
      needed(
        ['lapse', 'pending'],
        (_, a) => a.has('lapse') && a.has('pending'),
        d,
      ),
    ).toEqual({ all: ['lapse', 'pending'], any: [] });
    expect(
      needed(
        ['lapse', 'pending'],
        (_, a) => a.has('lapse') || a.has('pending'),
        d,
      ),
    ).toEqual({ all: [], any: ['lapse', 'pending'] });
  });
  test('no single reading enough: every reading listed', () => {
    expect(
      needed(['lapse', 'pending', 'absence'], (_, a) => a.size >= 2, d),
    ).toEqual({ all: ['lapse', 'pending', 'absence'], any: [] });
  });
});
