import { describe, expect, test } from 'vitest';
import { evaluateIreland } from '../src';
import type { IePathwayId, IeRequest } from '../src';

// Stamp 1 on an employment permit from 2021-03-01, renewed on time.
const base: IeRequest = {
  simulationDate: '2025-06-01',
  permissions: [{ kind: 'stamp1', from: '2021-03-01' }],
  trips: [],
  stamp4Route: 'none',
};

function pathway(req: Partial<IeRequest>, id: IePathwayId) {
  const result = evaluateIreland({ ...base, ...req });
  const found = result.pathways.find((p) => p.id === id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
}

// A permission since 2015, so only the year before applying matters.
const settled: Partial<IeRequest> = {
  simulationDate: '2026-11-22',
  permissions: [{ kind: 'stamp4', from: '2015-01-01' }],
};

describe('naturalisation (s15(1)(c), s15C, s16A)', () => {
  test('1 year continuous + 1460 days and a day per 29 February before it', () => {
    // Window 2017-03-02 to 2025-03-01 holds 2020-02-29 and 2024-02-29, so
    // 1462 days: 2021-03-01 to 2025-03-01, the year from 2025-03-02.
    const p = pathway({}, 'IE-NATURALISATION');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-03-02');
    // Without the leap days, 1460 days end on 2025-02-27 (PD-113).
    expect(p.summary).toContain('2026-02-28');
    expect(p.checks.map((c) => c.met)).toEqual([true, true, false]);
  });

  test('met on the simulation date', () => {
    const p = pathway(settled, 'IE-NATURALISATION');
    expect(p.status).toBe('MET');
    expect(p.earliestDate).toBe('2026-11-22');
  });

  test('student and protection applicant time is not reckonable', () => {
    const p = pathway(
      {
        simulationDate: '2022-01-01',
        permissions: [
          { kind: 'student', from: '2014-01-01', to: '2015-12-31' },
          {
            kind: 'protection-applicant',
            from: '2016-01-01',
            to: '2020-12-31',
          },
          { kind: 'stamp4', from: '2021-01-01' },
        ],
      },
      'IE-NATURALISATION',
    );
    // 1462 days from 2021-01-01 end on 2025-01-01.
    expect(p.earliestDate).toBe('2026-01-02');
    expect(p.checks[2].met).toBe(false);
  });

  test('only excluded permissions: not met', () => {
    const p = pathway(
      { permissions: [{ kind: 'student', from: '2016-01-01' }] },
      'IE-NATURALISATION',
    );
    expect(p.status).toBe('NOT_MET');
    expect(p.earliestDate).toBeUndefined();
  });

  test('a gap between permissions breaks the continuous year', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [
          { kind: 'stamp4', from: '2015-01-01', to: '2026-05-31' },
          { kind: 'stamp4', from: '2026-06-02' },
        ],
      },
      'IE-NATURALISATION',
    );
    expect(p.checks[0].met).toBe(false);
    expect(p.earliestDate).toBe('2027-06-02');
  });

  test('uncertain permissions (Stamp 1A, 4D and so on) give UNKNOWN', () => {
    const p = pathway(
      { permissions: [{ kind: 'other', from: '2018-01-01' }] },
      'IE-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    expect(p.summary).toContain('2025-06-01');
    expect(p.checks[0].met).toBeUndefined();
    expect(p.pendingDetails).toContain('PD-114');
  });

  test('departure and return days are not absences', () => {
    const p = pathway(
      {
        ...settled,
        trips: [{ departed: '2026-07-01', returned: '2026-07-15' }],
        locale: 'en',
      },
      'IE-NATURALISATION',
    );
    expect(p.checks[1].text).toMatch(/^13 days absent/);
    expect(p.status).toBe('MET');
  });

  test('70 days absent is fine', () => {
    // 2026-01-02 to 2026-03-12: 30 + 28 + 12 days.
    const p = pathway(
      {
        ...settled,
        trips: [{ departed: '2026-01-01', returned: '2026-03-13' }],
      },
      'IE-NATURALISATION',
    );
    expect(p.status).toBe('MET');
    expect(p.checks[1].met).toBe(true);
  });

  test('71 days needs exceptional circumstances: unknown now, sure later', () => {
    const p = pathway(
      {
        ...settled,
        trips: [{ departed: '2026-01-01', returned: '2026-03-14' }],
      },
      'IE-NATURALISATION',
    );
    expect(p.checks[1].met).toBeUndefined();
    // The simulation date depends on discretion (review68-1): not FUTURE.
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    // 70 days once 2026-01-02 leaves the year: from 2027-01-03.
    expect(p.summary).toContain('2027-01-03');
    expect(p.summary).toContain('2026-11-22');
    expect(p.summary).toContain('71');
  });

  test('100 days is the most the Minister can accept', () => {
    // 2026-01-02 to 2026-04-11: 30 + 28 + 31 + 11 days.
    const p = pathway(
      {
        ...settled,
        trips: [{ departed: '2026-01-01', returned: '2026-04-12' }],
      },
      'IE-NATURALISATION',
    );
    expect(p.checks[1].met).toBeUndefined();
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('2026-11-22');
  });

  test('over 100 days does not qualify', () => {
    const p = pathway(
      {
        ...settled,
        trips: [{ departed: '2026-01-01', returned: '2026-04-13' }],
      },
      'IE-NATURALISATION',
    );
    expect(p.checks[1].met).toBe(false);
    // 100 days once 2026-01-02 leaves (2027-01-03); 70 from 2026-02-02 on.
    expect(p.earliestDate).toBe('2027-02-02');
    expect(p.summary).toContain('2027-01-03');
  });

  test('absences in the earlier years: deducted on the strict reading (PD-112)', () => {
    // 10 days abroad in 2023 push the 1462 days back to 2025-03-11.
    const p = pathway(
      { trips: [{ departed: '2023-01-01', returned: '2023-01-12' }] },
      'IE-NATURALISATION',
    );
    expect(p.earliestDate).toBe('2026-03-12');
    expect(p.summary).toContain('2026-02-28');
  });

  test('the Citizenship Bill is a note only', () => {
    const p = pathway({ locale: 'en' }, 'IE-NATURALISATION');
    expect(p.summary).toContain('2 years’ continuous residence');
    expect(p.pendingDetails).toContain('PD-119');
  });
});

describe('spouse or civil partner (s15A)', () => {
  test('not applicable without a marriage date', () => {
    expect(pathway({}, 'IE-SPOUSE').status).toBe('NOT_APPLICABLE');
  });

  test('3 years of marriage', () => {
    const p = pathway(
      {
        simulationDate: '2025-01-01',
        permissions: [{ kind: 'stamp4', from: '2022-01-10' }],
        marriedOn: '2023-06-15',
      },
      'IE-SPOUSE',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-06-15');
    expect(p.checks[0].met).toBe(false);
  });

  test('1 year continuous + 730 days and a day per 29 February before it', () => {
    // Window 2021-09-01 to 2025-08-31 holds 2024-02-29: 731 days from
    // 2023-09-01 end on 2025-08-31.
    const p = pathway(
      {
        simulationDate: '2025-01-01',
        permissions: [{ kind: 'stamp1g-spouse', from: '2023-09-01' }],
        marriedOn: '2020-01-01',
      },
      'IE-SPOUSE',
    );
    expect(p.earliestDate).toBe('2026-09-01');
    expect(p.summary).toContain('2026-08-31');
  });

  test('married on 29 February: 3 years on 1 March', () => {
    const p = pathway(
      {
        simulationDate: '2027-02-28',
        permissions: [{ kind: 'stamp4', from: '2015-01-01' }],
        marriedOn: '2024-02-29',
      },
      'IE-SPOUSE',
    );
    expect(p.earliestDate).toBe('2027-03-01');
  });

  test('met, not met and unknown', () => {
    const married = { marriedOn: '2015-01-01' };
    expect(pathway({ ...settled, ...married }, 'IE-SPOUSE').status).toBe('MET');
    expect(
      pathway(
        {
          ...married,
          permissions: [{ kind: 'student', from: '2015-01-01' }],
        },
        'IE-SPOUSE',
      ).status,
    ).toBe('NOT_MET');
    const p = pathway(
      { ...married, permissions: [{ kind: 'other', from: '2015-01-01' }] },
      'IE-SPOUSE',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.pendingDetails).toEqual(
      expect.arrayContaining(['PD-114', 'PD-115']),
    );
  });

  test('the 70-day rule applies too (s15C(2))', () => {
    const p = pathway(
      {
        ...settled,
        marriedOn: '2015-01-01',
        trips: [{ departed: '2026-01-01', returned: '2026-04-13' }],
      },
      'IE-SPOUSE',
    );
    expect(p.checks[2].met).toBe(false);
    expect(p.earliestDate).toBe('2027-02-02');
  });
});

test('lawful residence in Northern Ireland counts for s15A only (review68-1)', () => {
  const req: Partial<IeRequest> = {
    simulationDate: '2026-11-22',
    permissions: [
      { kind: 'ni-residence', from: '2019-01-01', to: '2024-12-31' },
      { kind: 'stamp4', from: '2025-01-01' },
    ],
    marriedOn: '2020-01-01',
  };
  const spouse = pathway(req, 'IE-SPOUSE');
  expect(spouse.status).toBe('MET');
  // The State only: 1462 days from 2025-01-01 end on 2029-01-01.
  const general = pathway(req, 'IE-NATURALISATION');
  expect(general.status).toBe('FUTURE');
  expect(general.earliestDate).toBe('2030-01-02');
});

test('a Northern Ireland residence recorded as a trip is still in the island (review68-2)', () => {
  const p = pathway(
    {
      simulationDate: '2026-11-22',
      permissions: [
        { kind: 'stamp4', from: '2020-01-01', to: '2021-06-30' },
        { kind: 'ni-residence', from: '2021-07-01', to: '2024-12-31' },
        { kind: 'stamp4', from: '2025-01-01' },
      ],
      trips: [{ departed: '2021-07-01', returned: '2025-01-01' }],
      marriedOn: '2020-01-01',
    },
    'IE-SPOUSE',
  );
  expect(p.status).toBe('MET');
  expect(p.checks.map((c) => c.met)).toEqual([true, true, true, true]);
});

test('after moving to Northern Ireland an unexpired Irish card is not residence in the State (review68-4)', () => {
  const req: Partial<IeRequest> = {
    simulationDate: '2026-11-22',
    permissions: [
      { kind: 'stamp4', from: '2017-01-01', to: '2018-12-31' },
      { kind: 'stamp4', from: '2019-01-01', to: '2020-12-31' },
      { kind: 'stamp4', from: '2021-01-01', to: '2022-12-31' },
      { kind: 'stamp4', from: '2023-01-01', to: '2024-12-31' },
      { kind: 'stamp4', from: '2025-01-01', to: '2026-12-31' },
      { kind: 'ni-residence', from: '2026-06-01' },
    ],
    marriedOn: '2020-01-01',
    stamp4Route: 'wcatt',
  };
  const general = pathway(req, 'IE-NATURALISATION');
  expect(general.status).toBe('NOT_MET');
  expect(general.checks[0].met).toBe(false);
  // The island of Ireland: Republic, then Northern Ireland.
  expect(pathway(req, 'IE-SPOUSE').status).toBe('MET');
  const stamp5 = pathway(req, 'IE-STAMP4');
  expect(stamp5.status).toBe('NOT_MET');
  expect(stamp5.checks[0].met).toBe(false);
});

test('Stamp 1A and other permissions stay uncertain (PD-114)', () => {
  for (const kind of ['stamp1a', 'other'] as const) {
    const p = pathway(
      { permissions: [{ kind, from: '2018-01-01' }] },
      'IE-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.pendingDetails).toContain('PD-114');
  }
});

test('valid permissions s16A(1) leaves in count: Stamp 4 EUFam (review68-3)', () => {
  const p = pathway(
    {
      simulationDate: '2026-11-22',
      permissions: [{ kind: 'stamp4-eufam', from: '2020-01-01' }],
    },
    'IE-NATURALISATION',
  );
  expect(p.status).toBe('MET');
  expect(p.pendingDetails).not.toContain('PD-114');
  for (const kind of ['stamp4d', 'stamp1g-ict'] as const)
    expect(
      pathway(
        {
          simulationDate: '2026-11-22',
          permissions: [{ kind, from: '2020-01-01' }],
        },
        'IE-NATURALISATION',
      ).status,
    ).toBe('MET');
});

test('trips off the island while living in Northern Ireland are absences (review68-3)', () => {
  // 2025-12-11 to 2026-01-15 and 2026-07-05 to 2026-08-09: 36 + 36 days.
  const p = pathway(
    {
      simulationDate: '2026-11-22',
      permissions: [{ kind: 'ni-residence', from: '2021-01-01' }],
      trips: [
        { departed: '2025-12-10', returned: '2026-01-16' },
        { departed: '2026-07-04', returned: '2026-08-10' },
      ],
      marriedOn: '2020-01-01',
    },
    'IE-SPOUSE',
  );
  expect(p.status).toBe('UNKNOWN');
  expect(p.checks[2].met).toBeUndefined();
  expect(p.checks[2].text).toContain('72');
  // 70 days once the year starts on 2025-12-13.
  expect(p.summary).toContain('2026-12-13');
});

describe('Stamp 4 and Stamp 5 (ISD policy)', () => {
  test('not applicable when no route is chosen', () => {
    expect(pathway({}, 'IE-STAMP4').status).toBe('NOT_APPLICABLE');
  });

  test('21 months from starting work on a CSEP', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2026-01-01',
      permissions: [{ kind: 'stamp1-csep', from: '2021-03-01' }],
      stamp4Route: 'csep',
      employmentStart: '2025-03-15',
    };
    const p = pathway(req, 'IE-STAMP4');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-12-15');
    expect(p.checks[0].met).toBe(false);
    expect(
      pathway({ ...req, simulationDate: '2026-12-15' }, 'IE-STAMP4').status,
    ).toBe('MET');
  });

  test('57 months on a General Employment Permit', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2026-10-09',
      permissions: [{ kind: 'stamp1-gep', from: '2021-03-01' }],
      stamp4Route: 'gep',
      employmentStart: '2022-01-10',
    };
    expect(pathway(req, 'IE-STAMP4').earliestDate).toBe('2026-10-10');
    expect(
      pathway({ ...req, simulationDate: '2026-10-10' }, 'IE-STAMP4').status,
    ).toBe('MET');
  });

  test('starting on the 31st: the end of February or 1 March (PD-116)', () => {
    const req: Partial<IeRequest> = {
      permissions: [{ kind: 'stamp1-csep', from: '2021-03-01' }],
      stamp4Route: 'csep',
      employmentStart: '2024-05-31',
    };
    const before = pathway(
      { ...req, simulationDate: '2026-02-27' },
      'IE-STAMP4',
    );
    expect(before.status).toBe('FUTURE');
    expect(before.earliestDate).toBe('2026-03-01');
    expect(before.summary).toContain('2026-02-28');
    const on = pathway({ ...req, simulationDate: '2026-02-28' }, 'IE-STAMP4');
    expect(on.status).toBe('UNKNOWN');
    expect(on.checks[0].met).toBeUndefined();
    expect(
      pathway({ ...req, simulationDate: '2026-03-01' }, 'IE-STAMP4').status,
    ).toBe('MET');
  });

  test('no start date: unknown', () => {
    expect(pathway({ stamp4Route: 'gep' }, 'IE-STAMP4').status).toBe('UNKNOWN');
  });

  test('5 years on Stamp 1G', () => {
    const p = pathway(
      {
        simulationDate: '2025-01-01',
        permissions: [{ kind: 'stamp1g-spouse', from: '2021-06-01' }],
        stamp4Route: 'spouse-1g',
      },
      'IE-STAMP4',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-06-01');
    expect(
      pathway(
        {
          simulationDate: '2025-01-01',
          permissions: [{ kind: 'stamp1g-spouse', from: '2019-01-01' }],
          stamp4Route: 'spouse-1g',
        },
        'IE-STAMP4',
      ).status,
    ).toBe('MET');
  });

  test('Stamp 1G: a gap starts again; a later permission ends an open one', () => {
    const gap = pathway(
      {
        simulationDate: '2025-01-01',
        permissions: [
          { kind: 'stamp1g-spouse', from: '2020-01-01', to: '2022-12-31' },
          { kind: 'stamp1g-spouse', from: '2023-01-15' },
        ],
        stamp4Route: 'spouse-1g',
      },
      'IE-STAMP4',
    );
    expect(gap.status).toBe('FUTURE');
    expect(gap.earliestDate).toBe('2028-01-15');
    // Added up: 1096 days to 2022-12-31, then 731 more to 2025-01-14 (PD-118).
    expect(gap.summary).toContain('2025-01-15');
    const replaced = pathway(
      {
        simulationDate: '2025-01-01',
        permissions: [
          { kind: 'stamp1g-spouse', from: '2020-01-01' },
          { kind: 'stamp4', from: '2022-01-01' },
        ],
        stamp4Route: 'spouse-1g',
      },
      'IE-STAMP4',
    );
    expect(replaced.status).toBe('NOT_MET');
  });

  test('Stamp 1G: the 5-year point, filed at the next renewal (review68-4)', () => {
    const p = pathway(
      {
        simulationDate: '2026-10-15',
        permissions: [
          { kind: 'stamp1g-spouse', from: '2021-11-01', to: '2027-06-30' },
        ],
        stamp4Route: 'spouse-1g',
      },
      'IE-STAMP4',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-11-01');
    expect(p.summary).toContain('下一次网上续期');
    expect(p.summary).not.toContain('可申请 Stamp 4 的最早日期');
  });

  test('Stamp 1G as the partner of an ICT permit holder counts (review68-3)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [{ kind: 'stamp1g-ict', from: '2024-06-01' }],
        stamp4Route: 'spouse-1g',
      },
      'IE-STAMP4',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2029-06-01');
  });

  test('Stamp 1G: family reunification Stamp 3 before 2024 counts (task 72)', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2026-11-22',
      permissions: [
        { kind: 'stamp3-family', from: '2020-01-01', to: '2024-05-14' },
        { kind: 'stamp1g-spouse', from: '2024-05-15' },
      ],
      stamp4Route: 'spouse-1g',
    };
    // 5 years on a family reunification permission from 2020-01-01.
    expect(pathway(req, 'IE-STAMP4').status).toBe('MET');
    // Stamp 3 for another reason: 1G from 2024-05-15 only.
    const other = pathway(
      {
        ...req,
        permissions: [
          { kind: 'stamp3', from: '2020-01-01', to: '2024-05-14' },
          { kind: 'stamp1g-spouse', from: '2024-05-15' },
        ],
      },
      'IE-STAMP4',
    );
    expect(other.status).toBe('FUTURE');
    expect(other.earliestDate).toBe('2029-05-15');
  });

  test('Stamp 4 routes: living in Northern Ireland on an unexpired card does not count (task 72)', () => {
    // Spouse 1G to 2027-05-31, but living in Northern Ireland from 2026-03-01.
    const spouse = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [
          { kind: 'stamp1g-spouse', from: '2021-06-01', to: '2027-05-31' },
          { kind: 'ni-residence', from: '2026-03-01' },
        ],
        stamp4Route: 'spouse-1g',
      },
      'IE-STAMP4',
    );
    expect(spouse.status).toBe('NOT_MET');
    expect(spouse.checks[0].met).toBe(false);
    // 21 months on a CSEP were complete on 2025-10-01, but on the
    // simulation date the applicant lives in Northern Ireland.
    const csep = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [
          { kind: 'stamp1-csep', from: '2024-01-01', to: '2027-12-31' },
          { kind: 'ni-residence', from: '2025-11-01' },
        ],
        stamp4Route: 'csep',
        employmentStart: '2024-01-01',
      },
      'IE-STAMP4',
    );
    expect(csep.status).toBe('NOT_MET');
    expect(csep.checks[0].met).toBe(false);
  });

  test('Stamp 1G: graduate programme time does not count (review68-1)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [
          { kind: 'stamp1g-graduate', from: '2020-11-01', to: '2022-10-31' },
          { kind: 'stamp1g-spouse', from: '2022-11-01' },
        ],
        stamp4Route: 'spouse-1g',
      },
      'IE-STAMP4',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2027-11-01');
    expect(p.checks[0].met).toBe(false);
  });

  test('Stamp 4: a business Stamp 1 after a GEP does not count towards 57 months (review72-1)', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2026-08-01',
      permissions: [
        { kind: 'stamp1-gep', from: '2022-01-01', to: '2025-12-31' },
        { kind: 'stamp1', from: '2026-01-01' },
      ],
      stamp4Route: 'gep',
      employmentStart: '2022-01-01',
    };
    // 48 months on the GEP, then a business permission.
    expect(pathway(req, 'IE-STAMP4').status).toBe('NOT_MET');
    const later = pathway(
      { ...req, simulationDate: '2026-11-23' },
      'IE-STAMP4',
    );
    expect(later.status).toBe('NOT_MET');
    expect(later.checks[0].met).toBe(false);
  });

  test('Stamp 4: GEP time does not count towards 21 months, before or after CSEP (task 72)', () => {
    // CSEP for 2025, then an ordinary GEP: 12 months in the 21-month group.
    const later = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [
          { kind: 'stamp1-csep', from: '2025-01-01', to: '2025-12-31' },
          { kind: 'stamp1-gep', from: '2026-01-01' },
        ],
        stamp4Route: 'csep',
        employmentStart: '2025-01-01',
      },
      'IE-STAMP4',
    );
    expect(later.status).toBe('NOT_MET');
    expect(later.checks[0].met).toBe(false);
    // A GEP first, then a CSEP from 2025-07-01: the GEP is not "another
    // permission before Stamp 1", so 21 months run from 2025-07-01.
    const earlier = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [
          { kind: 'stamp1-gep', from: '2024-01-01', to: '2025-06-30' },
          { kind: 'stamp1-csep', from: '2025-07-01' },
        ],
        stamp4Route: 'csep',
        employmentStart: '2024-01-01',
      },
      'IE-STAMP4',
    );
    expect(earlier.status).toBe('FUTURE');
    expect(earlier.earliestDate).toBe('2027-04-01');
  });

  test('Stamp 4: a gap in the permit after starting work does not count (review68-1)', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2026-11-22',
      permissions: [
        { kind: 'stamp1-csep', from: '2024-12-01', to: '2025-11-30' },
        { kind: 'stamp1-csep', from: '2026-05-01' },
      ],
      stamp4Route: 'csep',
      employmentStart: '2024-12-01',
    };
    const p = pathway(req, 'IE-STAMP4');
    expect(p.checks[0].met).toBe(false);
    // Counting again after the gap: 2026-05-01 + 21 months.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2028-02-01');
    // Added up (PD-116): 365 days, then 274 more to 2027-01-29 make the
    // 639 days from 2024-12-01 to 2026-08-31.
    expect(p.summary).toContain('2027-01-30');
    // 2025-12-01 to 2026-04-30.
    expect(p.summary).toContain('151');
    // ICT Stamp 1 is not a 21-month permit.
    expect(
      pathway(
        {
          ...req,
          permissions: [{ kind: 'stamp1-ict', from: '2024-12-01' }],
        },
        'IE-STAMP4',
      ).status,
    ).toBe('NOT_MET');
    // It is in the 57-month group: 2024-12-01 + 57 months.
    expect(
      pathway(
        {
          ...req,
          stamp4Route: 'gep',
          permissions: [{ kind: 'stamp1-ict', from: '2024-12-01' }],
        },
        'IE-STAMP4',
      ).earliestDate,
    ).toBe('2029-09-01');
  });

  test('Stamp 4: work on another permission before Stamp 1 counts (review68-2)', () => {
    // Graduate 1G, then a CSEP valid from 2025-02-01 and Stamp 1 from
    // 2025-04-01: 21 months from 2025-02-01 end on 2026-10-31.
    const req: Partial<IeRequest> = {
      simulationDate: '2026-11-22',
      permissions: [
        { kind: 'stamp1g-graduate', from: '2024-05-01', to: '2025-03-31' },
        { kind: 'stamp1-csep', from: '2025-04-01', to: '2027-01-31' },
      ],
      stamp4Route: 'csep',
      employmentStart: '2025-02-01',
    };
    const p = pathway(req, 'IE-STAMP4');
    expect(p.status).toBe('MET');
    expect(p.summary).not.toContain('没有该许可');
    expect(
      pathway({ ...req, simulationDate: '2026-10-31' }, 'IE-STAMP4')
        .earliestDate,
    ).toBe('2026-11-01');
    // Still on the graduate 1G: not yet renewing from Stamp 1.
    expect(
      pathway(
        {
          ...req,
          permissions: [{ kind: 'stamp1g-graduate', from: '2024-05-01' }],
        },
        'IE-STAMP4',
      ).status,
    ).toBe('NOT_MET');
  });

  test('Stamp 5: filed in Ireland, after a trip covering the 96-month date (review68-5)', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2026-11-23',
      permissions: [
        { kind: 'stamp4', from: '2018-12-01', to: '2026-10-14' },
        { kind: 'stamp4', from: '2026-10-15', to: '2028-10-14' },
      ],
      stamp4Route: 'wcatt',
    };
    const p = pathway(
      { ...req, trips: [{ departed: '2026-11-29', returned: '2026-12-10' }] },
      'IE-STAMP4',
    );
    // 96 months from 2018-12-01; abroad from 2026-11-30 to 2026-12-09.
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-12-01');
    expect(p.summary).toContain('最早 2026-12-10 回到爱尔兰后递交');
    expect(pathway(req, 'IE-STAMP4').summary).toContain('须在爱尔兰境内');
  });

  test('Stamp 5: no filing date when the permission lapses before the return (task 72)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-23',
        // Graduate 1G is not renewed (task 273).
        permissions: [
          { kind: 'stamp4', from: '2018-12-01', to: '2025-12-05' },
          { kind: 'stamp1g-graduate', from: '2025-12-06', to: '2026-12-05' },
        ],
        trips: [{ departed: '2026-11-29', returned: '2026-12-10' }],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    // 96 months on 2026-12-01; the card ends on 2026-12-05, abroad.
    expect(p.earliestDate).toBe('2026-12-01');
    expect(p.summary).toContain('本计算不给出递交日期');
    expect(p.summary).not.toContain('回到爱尔兰后递交');
  });

  test('Stamp 5: the return day passes the same check as applying that day (review72-1)', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2026-11-23',
      permissions: [
        { kind: 'stamp4', from: '2018-12-01', to: '2026-12-09' },
        { kind: 'student', from: '2026-12-10' },
      ],
      trips: [{ departed: '2026-11-29', returned: '2026-12-10' }],
      stamp4Route: 'wcatt',
    };
    // Back on 2026-12-10 on a student permission, which does not count.
    const p = pathway(req, 'IE-STAMP4');
    expect(p.earliestDate).toBe('2026-12-01');
    expect(p.summary).toContain('本计算不给出递交日期');
    expect(
      pathway({ ...req, simulationDate: '2026-12-10' }, 'IE-STAMP4').status,
    ).toBe('NOT_MET');
  });

  test('GEP before the 2024-04-03 notice: the earlier rule is not modelled (review68-5)', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2024-02-01',
      permissions: [{ kind: 'stamp1-gep', from: '2019-03-01' }],
      stamp4Route: 'gep',
      employmentStart: '2019-03-01',
    };
    // 57 months end on 2023-11-30, before the notice.
    const p = pathway(req, 'IE-STAMP4');
    expect(p.status).toBe('UNKNOWN');
    expect(p.checks[0].met).toBeUndefined();
    expect(p.summary).toContain('2024-04-03');
    expect(
      pathway({ ...req, simulationDate: '2024-04-03' }, 'IE-STAMP4').status,
    ).toBe('MET');
  });

  test('ICT before the upgrade page listed it: the earlier rule is not modelled (task 72)', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2025-01-01',
      permissions: [{ kind: 'stamp1-ict', from: '2019-03-01' }],
      stamp4Route: 'gep',
      employmentStart: '2019-03-01',
    };
    // 57 months end on 2023-11-30; the page listing ICT is only evidenced
    // from its last change on 2026-02-25 (review72-1).
    const p = pathway(req, 'IE-STAMP4');
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('按 57 个月规则满足的最早日期是 2026-02-25');
    expect(p.summary).toContain('公司内调');
    expect(
      pathway({ ...req, simulationDate: '2025-07-22' }, 'IE-STAMP4').status,
    ).toBe('UNKNOWN');
    expect(
      pathway({ ...req, simulationDate: '2026-02-25' }, 'IE-STAMP4').status,
    ).toBe('MET');
  });

  test('ICT time within the 57 months needs the ICT date even when the last permit is a GEP (review72-2)', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2024-09-01',
      permissions: [
        { kind: 'stamp1-ict', from: '2020-01-01', to: '2024-09-30' },
        { kind: 'stamp1-gep', from: '2024-10-01' },
      ],
      stamp4Route: 'gep',
      employmentStart: '2020-01-01',
    };
    // 57 months on 2024-10-01, mostly ICT: certain only from 2026-02-25.
    const p = pathway(req, 'IE-STAMP4');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-02-25');
    expect(p.summary).toContain('2024-10-01');
    expect(
      pathway({ ...req, simulationDate: '2024-10-01' }, 'IE-STAMP4').status,
    ).toBe('UNKNOWN');
  });

  test('A short stay in Northern Ireland does not end an open Irish permit (review72-2)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-23',
        permissions: [
          { kind: 'stamp1-csep', from: '2024-01-01' },
          { kind: 'ni-residence', from: '2026-06-01', to: '2026-08-31' },
        ],
        stamp4Route: 'csep',
        employmentStart: '2024-01-01',
      },
      'IE-STAMP4',
    );
    // 21 months on 2025-10-01; back in Ireland on the CSEP after August.
    expect(p.status).toBe('MET');
  });

  test('Stamp 5: a gap abroad before the same permit resumes gives a conditional filing date (review72-2)', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2026-11-23',
      permissions: [
        { kind: 'stamp4', from: '2018-12-01', to: '2026-12-05' },
        { kind: 'stamp4', from: '2026-12-10' },
      ],
      trips: [{ departed: '2026-11-29', returned: '2026-12-10' }],
      stamp4Route: 'wcatt',
    };
    const p = pathway(req, 'IE-STAMP4');
    expect(p.earliestDate).toBe('2026-12-01');
    expect(p.summary).toContain('若可累加，最早 2026-12-10 回到爱尔兰后递交');
    // The same reading as applying on the return day.
    const back = pathway({ ...req, simulationDate: '2026-12-10' }, 'IE-STAMP4');
    expect(back.status).toBe('UNKNOWN');
    expect(back.summary).toContain('2026-12-10');
  });

  test('Stamp 5: an "other" permission from the return day is the pending item, not a gap (review72-3)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-23',
        permissions: [
          { kind: 'stamp4', from: '2018-12-01', to: '2026-12-09' },
          { kind: 'other', from: '2026-12-10' },
        ],
        trips: [{ departed: '2026-11-29', returned: '2026-12-10' }],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    expect(p.earliestDate).toBe('2026-12-01');
    expect(p.summary).toContain('"其他"类许可');
    expect(p.summary).toContain('若计入，最早 2026-12-10 回到爱尔兰后递交');
    expect(p.summary).not.toContain('空档前后能否累加');
  });

  test('Stamp 5 after 96 months', () => {
    const req: Partial<IeRequest> = {
      simulationDate: '2025-01-01',
      permissions: [{ kind: 'stamp4', from: '2018-05-01' }],
      stamp4Route: 'wcatt',
    };
    const p = pathway(req, 'IE-STAMP4');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-05-01');
    expect(
      pathway(
        { ...req, permissions: [{ kind: 'stamp4', from: '2015-01-01' }] },
        'IE-STAMP4',
      ).status,
    ).toBe('MET');
  });

  test('Stamp 5: ICT Stamp 1 does not count, uncertain kinds are unknown', () => {
    const ict = pathway(
      {
        simulationDate: '2025-01-01',
        permissions: [
          { kind: 'stamp1-ict', from: '2018-05-01', to: '2020-04-30' },
          { kind: 'stamp4', from: '2020-05-01' },
        ],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    expect(ict.earliestDate).toBe('2028-05-01');
    const other = pathway(
      {
        simulationDate: '2025-01-01',
        permissions: [{ kind: 'other', from: '2015-01-01' }],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    expect(other.status).toBe('UNKNOWN');
    for (const kind of ['student', 'stamp1a', 'stamp4-eufam'] as const)
      expect(
        pathway(
          {
            simulationDate: '2025-01-01',
            permissions: [{ kind, from: '2015-01-01' }],
            stamp4Route: 'wcatt',
          },
          'IE-STAMP4',
        ).status,
      ).toBe('NOT_MET');
  });

  test('Stamp 5 follows the listed kinds: 4D counts, ICT family 1G does not (review68-1)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [
          { kind: 'stamp1', from: '2018-10-01', to: '2021-10-31' },
          { kind: 'stamp4d', from: '2021-11-01' },
        ],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    expect(p.status).toBe('MET');
    const ictFamily = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [
          { kind: 'stamp1g-ict', from: '2024-06-01', to: '2025-05-31' },
          { kind: 'stamp4', from: '2025-06-01' },
        ],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    expect(ictFamily.status).toBe('FUTURE');
    expect(ictFamily.earliestDate).toBe('2033-06-01');
    expect(ictFamily.summary).not.toContain('2032-06-01');
  });

  test('Stamp 5: absences are a condition after grant, not of applying (review68-1)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [{ kind: 'stamp4', from: '2014-01-01' }],
        trips: [{ departed: '2022-03-01', returned: '2022-07-15' }],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    expect(p.status).toBe('MET');
    expect(p.checks).toHaveLength(1);
    expect(p.pendingDetails).toContain('PD-117');
  });

  test('Stamp 5: a gap gives the added-up date as unknown (PD-118)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-22',
        permissions: [
          { kind: 'stamp4', from: '2017-01-01', to: '2024-05-31' },
          { kind: 'stamp4', from: '2024-07-01' },
        ],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    // Over 96 months held in all, but not since 2024-07-01.
    expect(p.status).toBe('UNKNOWN');
    expect(p.checks[0].met).toBeUndefined();
    expect(p.summary).toContain('2032-07-01');
  });
});

// Task 146: temporary protection (SRC-565, SRC-566, SRC-590, SRC-091
// s16A(1), SRC-098 Head 9) and the COVID-19 automatic extensions (SRC-567,
// SRC-568); review146-1.
describe('temporary protection and COVID-19 extensions (task 146)', () => {
  test('temporary protection is out on the strict reading and in on the wider one, with no date boundary (review146-1 #1)', () => {
    for (const simulationDate of ['2026-09-29', '2026-09-30', '2026-11-29']) {
      const p = pathway(
        {
          simulationDate,
          permissions: [{ kind: 'temporary-protection', from: '2021-01-01' }],
          locale: 'en',
        },
        'IE-NATURALISATION',
      );
      expect(p.status, simulationDate).toBe('UNKNOWN');
      expect(p.checks[0].met).toBeUndefined();
      expect(p.pendingDetails).toContain('PD-460');
      const note = p.assumptions.find((a) =>
        a.includes('temporary protection'),
      );
      // The Department's position comes first, then the law and the draft.
      expect(note).toMatch(/^The Department of Justice/);
      expect(note).toContain('likely to be refused');
      expect(note).toContain('s16A(1)');
      expect(note).toContain('already made');
    }
  });

  test('when temporary protection does not decide the result, it is given as usual', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-29',
        permissions: [
          { kind: 'stamp4', from: '2012-01-01', to: '2022-03-03' },
          {
            kind: 'temporary-protection',
            from: '2022-03-04',
            to: '2022-03-31',
          },
          { kind: 'stamp4', from: '2022-04-01' },
        ],
      },
      'IE-NATURALISATION',
    );
    expect(p.status).toBe('MET');
  });

  test('Transition Scheme Stamp 4 counts for naturalisation from the grant letter', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-29',
        permissions: [
          {
            kind: 'temporary-protection',
            from: '2022-04-01',
            to: '2026-10-14',
          },
          { kind: 'stamp4-tpts', from: '2026-10-15' },
        ],
      },
      'IE-NATURALISATION',
    );
    expect(p.status).toBe('FUTURE');
    // The window holds 29 February 2024 and 2028, so 1462 days from
    // 2026-10-15 end on 2030-10-15.
    expect(p.earliestDate).toBe('2031-10-16');
  });

  test('Stamp 5: temporary protection stays uncertain (PD-460)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-29',
        permissions: [{ kind: 'temporary-protection', from: '2015-01-01' }],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.pendingDetails).toContain('PD-460');
  });

  test('Stamp 5: days between the scheme grant letter and registration are uncertain (PD-463)', () => {
    const p = pathway(
      {
        simulationDate: '2026-12-01',
        permissions: [
          { kind: 'stamp1', from: '2018-01-01', to: '2026-10-14' },
          { kind: 'stamp4-tpts', from: '2026-10-15' },
        ],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.pendingDetails).toContain('PD-463');
  });

  // review146-1 #2: Stamp 4 expiring 2021-06-30, renewed from 2021-12-01.
  const lapsed = [
    { kind: 'stamp4' as const, from: '2016-01-01', to: '2021-06-30' },
    { kind: 'stamp4' as const, from: '2021-12-01' },
  ];

  test('each extension counts from the day its notice was published (review146-1 #2)', () => {
    for (const simulationDate of ['2021-12-16', '2021-12-17', '2022-03-01']) {
      const p = pathway(
        { simulationDate, permissions: lapsed, locale: 'en' },
        'IE-NATURALISATION',
      );
      expect(p.checks[0].met, simulationDate).toBe(true);
      expect(p.pendingDetails).toContain('PD-461');
      expect(p.checks[0].text).toContain('COVID-19');
    }
    // A notice not yet published on the simulation date is not used: on
    // 2020-12-21 only the fifth notice (to 2021-01-20) applies, so the
    // projection keeps a gap until 2021-02-28; the sixth notice of
    // 2020-12-22 (to 2021-04-20) closes it.
    const gap = [
      { kind: 'stamp4' as const, from: '2017-01-01', to: '2020-12-31' },
      { kind: 'stamp4' as const, from: '2021-03-01' },
    ];
    const before = pathway(
      { simulationDate: '2020-12-21', permissions: gap },
      'IE-NATURALISATION',
    );
    // 1462 days are needed (29 February 2016 and 2020 in the window): the
    // year from 2021-03-02 still has enough before it.
    expect(before.earliestDate).toBe('2022-03-02');
    // On 2020-12-22 the sixth notice reaches the next permission, but that
    // permission is still to come, so the extension counts on the wider
    // reading only (review146-2 #2).
    const after = pathway(
      { simulationDate: '2020-12-22', permissions: gap, locale: 'en' },
      'IE-NATURALISATION',
    );
    expect(after.earliestDate).toBe('2022-03-02');
    const wider = after.summary.match(/could be (\d{4}-\d{2}-\d{2})/)?.[1];
    expect(wider! < '2022-03-02').toBe(true);
    expect(after.summary).toContain('PD-461');
  });

  test('a permission replaced before its card expiry is not extended (review146-1 #3)', () => {
    const p = pathway(
      {
        simulationDate: '2022-03-01',
        permissions: [
          { kind: 'stamp4', from: '2014-01-01', to: '2021-06-30' },
          { kind: 'student', from: '2021-06-15' },
        ],
      },
      'IE-NATURALISATION',
    );
    expect(p.status).toBe('NOT_MET');
  });

  test('an extension with no later permission is uncertain, not confirmed (review146-1 #3)', () => {
    const p = pathway(
      {
        simulationDate: '2022-03-01',
        permissions: [{ kind: 'stamp4', from: '2012-01-01', to: '2021-06-30' }],
      },
      'IE-NATURALISATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.checks[0].met).toBeUndefined();
    expect(p.pendingDetails).toContain('PD-461');
  });

  test('extensions stop on 2022-05-31 and do not reach permissions ending before 2020-03-20', () => {
    const late = pathway(
      {
        simulationDate: '2022-12-01',
        permissions: [
          { kind: 'stamp4', from: '2015-01-01', to: '2021-12-31' },
          { kind: 'stamp4', from: '2022-07-01' },
        ],
      },
      'IE-NATURALISATION',
    );
    expect(late.checks[0].met).toBe(false);
    expect(late.earliestDate).toBe('2023-07-01');
    const early = pathway(
      {
        simulationDate: '2022-03-01',
        permissions: [
          { kind: 'stamp4', from: '2014-01-01', to: '2020-03-19' },
          { kind: 'stamp4', from: '2021-06-01' },
        ],
      },
      'IE-NATURALISATION',
    );
    expect(early.checks[0].met).toBe(false);
    expect(early.pendingDetails).not.toContain('PD-461');
    expect(early.checks[0].text).not.toContain('COVID-19');
  });

  test('an extended student permission is still not reckonable', () => {
    const p = pathway(
      {
        simulationDate: '2022-03-01',
        permissions: [
          { kind: 'stamp4', from: '2014-01-01', to: '2019-12-31' },
          { kind: 'student', from: '2020-01-01', to: '2020-12-31' },
          { kind: 'stamp4', from: '2021-12-01' },
        ],
      },
      'IE-NATURALISATION',
    );
    expect(p.checks[0].met).toBe(false);
  });

  test('Stamp 5 does not use the extensions (review146-1 risk 2)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-29',
        permissions: [
          { kind: 'stamp4', from: '2016-01-01', to: '2021-06-30' },
          { kind: 'stamp4', from: '2021-12-01' },
        ],
        stamp4Route: 'wcatt',
      },
      'IE-STAMP4',
    );
    expect(p.checks[0].met).not.toBe(true);
    expect(p.pendingDetails).not.toContain('PD-461');
  });

  // review146-2 #2: only a valid permission that has started confirms it.
  // The extension (2021-07-01 to 2021-12-31) decides the earlier 4 years:
  // 1458 days without it, 1462 needed.
  test.each([
    ['the same Stamp renewed', 'stamp4', true],
    ['another reckonable Stamp', 'stamp1', true],
    ['a student permission', 'student', undefined],
    ['waiting for a protection decision', 'protection-applicant', undefined],
  ] as const)('the extension is confirmed by %s', (_, kind, met) => {
    const p = pathway(
      {
        simulationDate: '2026-11-29',
        permissions: [
          { kind: 'stamp4', from: '2020-06-01', to: '2021-06-30' },
          { kind, from: '2022-01-01', to: '2022-12-31' },
          { kind: 'stamp4', from: '2023-01-01' },
        ],
      },
      'IE-NATURALISATION',
    );
    expect(p.checks[2].met).toBe(met);
    expect(p.pendingDetails).toContain('PD-461');
  });

  test.each([
    [
      'a renewal still to come',
      [{ kind: 'stamp4' as const, from: '2022-05-20' }],
    ],
    ['nothing after it', []],
  ])('the extension is not confirmed by %s', (_, next) => {
    const p = pathway(
      {
        simulationDate: '2022-03-01',
        permissions: [
          { kind: 'stamp4', from: '2012-01-01', to: '2021-06-30' },
          ...next,
        ],
      },
      'IE-NATURALISATION',
    );
    expect(p.checks[0].met).toBeUndefined();
    expect(p.status).toBe('UNKNOWN');
  });

  test('the wider reading names the COVID-19 extension, not PD-114 (review146-2 suggestion)', () => {
    const p = pathway(
      {
        simulationDate: '2022-03-01',
        permissions: [{ kind: 'stamp4', from: '2012-01-01', to: '2021-06-30' }],
        locale: 'en',
      },
      'IE-NATURALISATION',
    );
    expect(p.summary).toContain('PD-461');
    expect(p.summary).not.toContain('PD-114');
  });

  // review146-2 #4, review146-3 #1: Stamp 5 counts the scheme Stamp 4 from
  // a recorded IRP registration; without one, the whole permission counts
  // on the wider reading only (PD-463).
  const scheme = (registeredOn?: string, simulationDate = '2026-11-29') =>
    pathway(
      {
        simulationDate,
        permissions: [
          {
            kind: 'temporary-protection',
            from: '2022-04-01',
            to: '2026-10-14',
          },
          { kind: 'stamp4-tpts', from: '2026-10-15', registeredOn },
        ],
        stamp4Route: 'wcatt',
        locale: 'en',
      },
      'IE-STAMP4',
    );

  test('Stamp 5 counts the scheme Stamp 4 from the IRP registration date', () => {
    const p = scheme('2026-11-01');
    expect(p.earliestDate).toBe('2034-11-01');
    // No gap between permissions: PD-118 is not a cause (review146-3).
    expect(p.summary).toContain('PD-463');
    expect(p.summary).not.toContain('PD-118');
  });

  test('a registration date years after the letter counts from that date (review146-3 #1)', () => {
    expect(scheme('2028-01-04').earliestDate).toBe('2036-01-04');
  });

  test('without a registration date the scheme Stamp 4 is not counted on the strict reading (review146-3 #1)', () => {
    const p = scheme();
    expect(p.status).toBe('UNKNOWN');
    expect(p.earliestDate).toBeUndefined();
    expect(p.pendingDetails).toContain('PD-463');
    expect(p.summary).toContain('PD-463');
    expect(p.summary).not.toContain('PD-114');
    const later = scheme(undefined, '2035-01-13');
    expect(later.status).toBe('UNKNOWN');
    expect(later.checks[0].met).toBeUndefined();
  });

  test('a COVID-19 extension that only decides the earlier years is named in the summary (review146-3)', () => {
    const p = pathway(
      {
        simulationDate: '2026-11-29',
        permissions: [
          { kind: 'stamp4', from: '2020-06-01', to: '2021-06-30' },
          { kind: 'student', from: '2022-01-01', to: '2022-12-31' },
          { kind: 'stamp4', from: '2023-01-01' },
        ],
        locale: 'en',
      },
      'IE-NATURALISATION',
    );
    expect(p.checks[2].met).toBeUndefined();
    expect(p.summary).toContain('PD-461');
  });

  // review146-4 #2: a student permission breaks the time that counts for
  // Stamp 5, so the wider reading names PD-118.
  test('a student permission between two Stamp 4s is a gap for Stamp 5 (review146-4 #2)', () => {
    for (const locale of ['zh-CN', 'en'] as const) {
      const p = pathway(
        {
          simulationDate: '2026-11-29',
          permissions: [
            { kind: 'stamp4', from: '2016-10-01', to: '2020-09-30' },
            { kind: 'student', from: '2020-10-01', to: '2021-09-30' },
            { kind: 'stamp4', from: '2021-10-01' },
          ],
          stamp4Route: 'wcatt',
          locale,
        },
        'IE-STAMP4',
      );
      expect(p.status).toBe('UNKNOWN');
      expect(p.summary).toContain('PD-118');
      expect(p.summary).not.toMatch(/（）|\(\)|若，/);
    }
  });

  // review146-4 risk: each scheme row is judged on its own registration.
  test.each([
    ['with its end date', '2028-10-14'],
    ['with its end date left blank', undefined],
  ])(
    'an unregistered first scheme row does not hide a registered renewal (%s)',
    (_, to) => {
      const p = pathway(
        {
          simulationDate: '2026-11-29',
          permissions: [
            {
              kind: 'temporary-protection',
              from: '2022-04-01',
              to: '2026-10-14',
            },
            { kind: 'stamp4-tpts', from: '2026-10-15', ...(to && { to }) },
            {
              kind: 'stamp4-tpts',
              from: '2028-10-14',
              registeredOn: '2028-10-14',
            },
          ],
          stamp4Route: 'wcatt',
        },
        'IE-STAMP4',
      );
      expect(p.earliestDate).toBe('2036-10-14');
    },
  );
});

describe('the date on the last card (task 273)', () => {
  const at = (
    permissions: IeRequest['permissions'],
    stamp4Route: IeRequest['stamp4Route'],
  ) => {
    const req = {
      simulationDate: '2026-12-24',
      permissions,
      stamp4Route,
      employmentStart: '2023-07-01',
    };
    return [pathway(req, 'IE-NATURALISATION'), pathway(req, 'IE-STAMP4')];
  };

  test('it is when to renew: the projection goes on after it', () => {
    const cards = (to?: string): IeRequest['permissions'] => [
      { kind: 'stamp1-gep', from: '2023-07-01', to: '2025-06-30' },
      { kind: 'stamp1-gep', from: '2025-07-01', to },
    ];
    // 57 months from 2023-07-01, and five years with 29 February 2028.
    const [naturalisation, stamp4] = at(cards('2027-06-30'), 'gep');
    expect(stamp4.earliestDate).toBe('2028-04-01');
    expect(naturalisation.earliestDate).toBe('2028-07-02');
    expect(at(cards(), 'gep').map((p) => p.earliestDate)).toEqual([
      '2028-07-02',
      '2028-04-01',
    ]);
    expect(at(cards('2027-06-30'), 'wcatt')[1].earliestDate).toBe('2031-07-01');
    for (const p of [naturalisation, stamp4])
      expect(p.assumptions.at(-1)).toContain(
        '最后一张许可的卡面到期日（2027-06-30）之后当作按时续期来推算。',
      );
  });

  test.each([
    'stamp1g-graduate',
    'student',
    'stamp1a',
    'temporary-protection',
  ] as const)('%s ends for good', (kind) => {
    const [naturalisation, stamp5] = at(
      [
        { kind: 'stamp1-gep', from: '2023-07-01', to: '2025-12-31' },
        { kind, from: '2026-01-01', to: '2027-12-31' },
      ],
      'wcatt',
    );
    expect(naturalisation).toMatchObject({ status: 'NOT_MET' });
    expect(stamp5).toMatchObject({ status: 'NOT_MET' });
    expect(naturalisation.assumptions.join()).not.toContain('卡面到期日');
  });

  test('Stamp 1 names the Working Holiday Authorisation, not renewed', () => {
    const [p] = at(
      [{ kind: 'stamp1', from: '2023-07-01', to: '2027-06-30' }],
      'none',
    );
    expect(p.earliestDate).toBe('2028-07-02');
    expect(p.assumptions.at(-1)).toContain('Working Holiday Authorisation');
  });

  test('a scheme Stamp 4 renewed on time stays registered (PD-463)', () => {
    const [, p] = at(
      [
        {
          kind: 'stamp4-tpts',
          from: '2026-10-05',
          to: '2028-10-04',
          registeredOn: '2026-10-05',
        },
      ],
      'wcatt',
    );
    expect(p.earliestDate).toBe('2034-10-05');
    expect(p.pendingDetails).not.toContain('PD-463');
  });
});
