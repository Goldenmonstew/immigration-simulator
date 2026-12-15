import { describe, expect, test } from 'vitest';
import { evaluateUnitedStates } from '../src';
import type { UsPathwayId, UsRequest } from '../src';

// A permanent resident since 2022-03-01.
const base: UsRequest = {
  simulationDate: '2026-11-21',
  dateOfBirth: '1990-05-01',
  permanentResident: '2022-03-01',
  conditional: 'none',
  stateResidenceFrom: '2020-01-01',
  trips: [],
};

function pathway(req: Partial<UsRequest>, id: UsPathwayId) {
  const result = evaluateUnitedStates({ ...base, ...req });
  const found = result.pathways.find((p) => p.id === id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
}

describe('naturalization, INA 316(a)', () => {
  test('5 years less 90 days', () => {
    // 2027-03-01 less 90 days.
    const p = pathway({}, 'US-NATURALIZATION');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-12-01');
  });

  test('a year away: the Policy Manual example', () => {
    // PM 12 D.3(C)(2): away 2010-01-01 to 2011-01-02 (365 days). Filing on
    // 2015-01-03 must rebut the presumption; 2015-07-06 needs none by 180
    // days, 2015-07-02 by months (the D.3(C)(3) table).
    const p = pathway(
      {
        simulationDate: '2014-01-01',
        permanentResident: '2005-01-01',
        stateResidenceFrom: '2005-01-01',
        trips: [{ departed: '2010-01-01', returned: '2011-01-02' }],
      },
      'US-NATURALIZATION',
    );
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2015-07-06');
    expect(p.summary).toContain('2015-01-03');
    expect(p.summary).toContain('2015-07-02');
  });

  test('the Policy Manual 8-month example: back 2018-08-01, apply 2023-02-01', () => {
    const p = pathway(
      {
        simulationDate: '2022-06-01',
        permanentResident: '2012-01-01',
        stateResidenceFrom: '2012-01-01',
        trips: [{ departed: '2017-12-01', returned: '2018-08-01' }],
      },
      'US-NATURALIZATION',
    );
    // By months 2023-02-01 (the example); by 180 days 2023-02-02.
    expect(p.earliestDate).toBe('2023-02-02');
    expect(p.summary).toContain('2023-02-01');
  });

  test('6 calendar months but 183 days away still needs a rebuttal', () => {
    const p = pathway(
      {
        simulationDate: '2026-01-15',
        trips: [{ departed: '2025-07-01', returned: '2026-01-01' }],
      },
      'US-NATURALIZATION',
    );
    expect(p.status).toBe('FUTURE');
  });

  test('6 months away is fine, longer is presumed to break', () => {
    const at = (returned: string) =>
      pathway(
        {
          simulationDate: '2027-06-01',
          trips: [{ departed: '2025-01-01', returned }],
        },
        'US-NATURALIZATION',
      );
    // 2025-01-01 to 2025-07-01 is exactly 6 months.
    expect(at('2025-07-01').status).toBe('MET');
    expect(at('2025-07-02').status).toBe('FUTURE');
  });

  test('3 months in the state', () => {
    const p = pathway(
      { stateResidenceFrom: '2026-10-15' },
      'US-NATURALIZATION',
    );
    expect(p.earliestDate).toBe('2027-01-15');
  });

  test('without the state residence date the result is unknown', () => {
    const p = pathway(
      { stateResidenceFrom: undefined, simulationDate: '2027-06-01' },
      'US-NATURALIZATION',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('2027-06-01');
  });

  test('aged 18', () => {
    const p = pathway({ dateOfBirth: '2009-02-01' }, 'US-NATURALIZATION');
    expect(p.earliestDate).toBe('2027-02-01');
  });

  test('913 days in the United States, and not 912', () => {
    // Five trips of 170 full days abroad and one of 63: 2022-03-01 to
    // 2027-02-28 has 1,826 days, less 913 gives 913. One more day away
    // leaves 912.
    const at = (returned: string) =>
      pathway(
        {
          simulationDate: '2027-03-01',
          trips: [
            ...[2022, 2023, 2024, 2025, 2026].map((y) => ({
              departed: `${y}-04-01`,
              returned: `${y}-09-19`,
            })),
            { departed: '2026-10-01', returned },
          ],
        },
        'US-NATURALIZATION',
      );
    const met = at('2026-12-04');
    expect(met.checks[2]).toMatchObject({
      met: true,
      text: expect.stringContaining('913'),
    });
    expect(met.status).toBe('MET');
    const short = at('2026-12-05');
    expect(short.checks[2]).toMatchObject({
      met: false,
      text: expect.stringContaining('912'),
    });
    expect(short.status).toBe('FUTURE');
  });
});

describe('spouse of a citizen, INA 319(a)', () => {
  test('not entered: not applicable', () => {
    expect(pathway({}, 'US-SPOUSE').status).toBe('NOT_APPLICABLE');
  });

  test('3 years of marriage cannot be filed early', () => {
    const p = pathway(
      { simulationDate: '2026-01-01', marriage: { married: '2023-06-01' } },
      'US-SPOUSE',
    );
    expect(p.earliestDate).toBe('2026-06-01');
  });

  test('3 years as a citizen spouse', () => {
    const p = pathway(
      {
        simulationDate: '2026-01-01',
        marriage: { married: '2023-06-01', spouseCitizenSince: '2024-01-01' },
      },
      'US-SPOUSE',
    );
    expect(p.earliestDate).toBe('2027-01-01');
  });

  test('3 years of residence less 90 days', () => {
    // Residence 2025-03-01 less 90 days, married long before.
    const p = pathway(
      { simulationDate: '2024-06-01', marriage: { married: '2015-01-01' } },
      'US-SPOUSE',
    );
    expect(p.earliestDate).toBe('2024-12-01');
  });
});

describe('removing conditions, INA 216', () => {
  const conditional = {
    conditional: 'marriage' as const,
    permanentResident: '2025-03-01',
  };

  test('not conditional: not applicable', () => {
    expect(pathway({}, 'US-CONDITIONS').status).toBe('NOT_APPLICABLE');
  });

  test('the 90 days before the second anniversary', () => {
    const p = pathway(conditional, 'US-CONDITIONS');
    expect(p.status).toBe('FUTURE');
    expect(p.earliestDate).toBe('2026-12-01');
    expect(p.summary).toContain('2027-02-28');
  });

  test('inside the window', () => {
    const p = pathway(
      { ...conditional, simulationDate: '2027-01-15' },
      'US-CONDITIONS',
    );
    expect(p.status).toBe('MET');
  });

  test('a weekend last day: paper filing on the next business day', () => {
    // Anniversary 2026-11-22 (Sunday): last day Saturday 2026-11-21.
    const req = {
      conditional: 'marriage' as const,
      permanentResident: '2024-11-22',
    };
    const monday = pathway(
      { ...req, simulationDate: '2026-11-23' },
      'US-CONDITIONS',
    );
    expect(monday.status).toBe('UNKNOWN');
    expect(monday.summary).toContain('2026-11-23');
    expect(
      pathway({ ...req, simulationDate: '2026-11-24' }, 'US-CONDITIONS').status,
    ).toBe('NOT_MET');
  });

  test('a federal holiday last day: Juneteenth', () => {
    // Anniversary Saturday 2026-06-20; last day Friday 2026-06-19 is
    // Juneteenth, so paper filing runs to Monday 2026-06-22.
    const req = {
      conditional: 'marriage' as const,
      permanentResident: '2024-06-20',
    };
    expect(
      pathway({ ...req, simulationDate: '2026-06-22' }, 'US-CONDITIONS').status,
    ).toBe('UNKNOWN');
    expect(
      pathway({ ...req, simulationDate: '2026-06-23' }, 'US-CONDITIONS').status,
    ).toBe('NOT_MET');
  });

  test('a Saturday holiday is observed on the Friday', () => {
    // Anniversary 2027-12-25 (Saturday): last day Friday 12-24 is the
    // observed Christmas; paper filing runs to Monday 12-27.
    const p = pathway(
      {
        conditional: 'marriage',
        permanentResident: '2025-12-25',
        simulationDate: '2027-12-27',
      },
      'US-CONDITIONS',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.summary).toContain('2027-12-27');
  });

  test('I-829 on paper: business days only', () => {
    const req = { conditional: 'investor' as const };
    // Window opens Saturday 2026-08-22: the first business day is Monday.
    const opens = pathway(
      {
        ...req,
        permanentResident: '2024-11-20',
        simulationDate: '2026-08-21',
      },
      'US-CONDITIONS',
    );
    expect(opens.status).toBe('FUTURE');
    expect(opens.earliestDate).toBe('2026-08-24');
    // Last day Saturday 2026-11-21: on time by Monday 2026-11-23.
    const monday = pathway(
      {
        ...req,
        permanentResident: '2024-11-22',
        simulationDate: '2026-11-23',
      },
      'US-CONDITIONS',
    );
    expect(monday.status).toBe('MET');
    expect(monday.assumptions.join(' ')).toContain('216.6');
    const sunday = pathway(
      {
        ...req,
        permanentResident: '2024-11-22',
        simulationDate: '2026-11-22',
      },
      'US-CONDITIONS',
    );
    expect(sunday.status).toBe('FUTURE');
    expect(sunday.earliestDate).toBe('2026-11-23');
  });

  test('filing with the principal applicant follows their date', () => {
    // EB-5 spouse: own green card 2025-02-01, investor's 2024-10-15.
    const own = {
      conditional: 'investor' as const,
      permanentResident: '2025-02-01',
      stateResidenceFrom: '2025-02-01',
      simulationDate: '2026-11-20',
    };
    const joint = { ...own, principalConditional: '2024-10-15' };
    expect(pathway(own, 'US-CONDITIONS').status).toBe('MET');
    expect(pathway(joint, 'US-CONDITIONS').status).toBe('NOT_MET');
    // Naturalization still counts from the applicant's own green card.
    expect(pathway(joint, 'US-NATURALIZATION').earliestDate).toBe(
      pathway(own, 'US-NATURALIZATION').earliestDate,
    );
    // A child included in a parent's joint I-751.
    const child = pathway(
      {
        conditional: 'marriage',
        permanentResident: '2024-12-01',
        principalConditional: '2024-10-15',
        simulationDate: '2026-11-20',
      },
      'US-CONDITIONS',
    );
    expect(child.status).toBe('NOT_MET');
    // 109 days after the parent: a separate I-751, any time.
    const separate = pathway(
      {
        conditional: 'marriage',
        permanentResident: '2025-02-01',
        principalConditional: '2024-10-15',
        simulationDate: '2026-09-15',
      },
      'US-CONDITIONS',
    );
    expect(separate.status).toBe('MET');
    expect(separate.summary).toContain('109');
    // Day 90 is still in the parent's petition; day 91 files alone.
    const childAt = (permanentResident: string) =>
      pathway(
        {
          conditional: 'marriage',
          permanentResident,
          principalConditional: '2024-10-15',
          simulationDate: '2026-07-01',
        },
        'US-CONDITIONS',
      );
    // The parent's window opens 90 days before 2026-10-15.
    expect(childAt('2025-01-13').status).toBe('FUTURE');
    expect(childAt('2025-01-13').earliestDate).toBe('2026-07-17');
    expect(childAt('2025-01-14').status).toBe('MET');
    // Left out of the parent's I-751: a separate petition, any time.
    const leftOut = pathway(
      {
        conditional: 'marriage',
        permanentResident: '2025-01-13',
        separatePetition: true,
        simulationDate: '2026-12-18',
      },
      'US-CONDITIONS',
    );
    expect(leftOut.status).toBe('MET');
    // A separate I-829 needs the principal investor's date.
    expect(
      pathway(
        {
          conditional: 'investor',
          permanentResident: '2025-05-01',
          separatePetition: true,
          simulationDate: '2027-02-10',
        },
        'US-CONDITIONS',
      ).status,
    ).toBe('UNKNOWN');
  });

  test('review166-1: the timing-only I-829 uses the principal’s date from the rule’s effective day', () => {
    const separate = {
      conditional: 'investor',
      permanentResident: '2025-06-01',
      principalConditional: '2025-04-01',
      separatePetition: true,
    } as const;
    expect(
      pathway({ ...separate, simulationDate: '2026-11-29' }, 'US-CONDITIONS')
        .status,
    ).toBe('UNKNOWN');
    expect(
      pathway({ ...separate, simulationDate: '2026-11-30' }, 'US-CONDITIONS'),
    ).toMatchObject({
      status: 'FUTURE',
      earliestDate: '2027-01-04',
    });
  });

  test('after the anniversary', () => {
    const p = pathway(
      // Last day Sunday 2027-02-28: paper filing until Monday 03-01.
      { ...conditional, simulationDate: '2027-03-02', conditional: 'investor' },
      'US-CONDITIONS',
    );
    expect(p.status).toBe('NOT_MET');
    expect(p.summary).toContain('I-829');
  });
});

describe('time abroad on a green card', () => {
  test('under a year', () => {
    const p = pathway(
      { trips: [{ departed: '2024-01-10', returned: '2025-01-09' }] },
      'US-TRAVEL',
    );
    expect(p.status).toBe('MET');
    expect(p.summary).toContain('180');
  });

  test('a year or more needs a reentry permit or SB-1', () => {
    const p = pathway(
      { trips: [{ departed: '2024-01-10', returned: '2025-01-10' }] },
      'US-TRAVEL',
    );
    expect(p.status).toBe('UNKNOWN');
    expect(p.pendingDetails).toEqual(['PD-095']);
  });
});
