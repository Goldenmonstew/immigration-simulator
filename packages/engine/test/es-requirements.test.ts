import { settlementEnglishNationalities } from '@uk-immigration/policy-data';
import { describe, expect, test } from 'vitest';
import {
  esBreach,
  esCriminality,
  esDebt,
  esEnglishB2,
  esKol,
} from '../src/rules/es-requirements';
import { evaluate } from '../src/evaluate';
import type { ImmigrationEpisode, PersonTimeline } from '../src/types';
import { asDependant, run, SIMULATION_DATE, timeline } from './helpers';

describe('ES-CRIMINALITY', () => {
  test('no record passes', () => {
    expect(run(esCriminality).status).toBe('PASS');
  });

  test('A4#6a an adult overseas conviction with unknown UK equivalent stays unknown', () => {
    const r = evaluate({
      timeline: timeline({ criminalRecord: [{ date: '2020-03-01' }] }),
      simulationDate: SIMULATION_DATE,
    });
    const assessment = r.byRuleSet['earned-settlement-2026-11']!;
    expect(assessment.outcome).toBe('REQUIRES_REGULATED_REVIEW');
    expect(
      assessment.rules.find((rule) => rule.id === 'ES-CRIMINALITY'),
    ).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-017'],
    });
    expect(r.byRuleSet['current-law-2026-11']?.outcome).toBe(
      'REQUIRES_REGULATED_REVIEW',
    );
  });

  test('offences on the 18th birthday are treated as adult, with jurisdiction still unknown', () => {
    const minor = run(esCriminality, {
      criminalRecord: [{ date: '2008-01-14' }],
    });
    expect(minor.status).toBe('UNKNOWN');
    expect(minor.pendingDetails).toEqual(['PD-017']);
    const adult = run(esCriminality, {
      criminalRecord: [{ date: '2008-01-15' }],
    });
    expect(adult.status).toBe('UNKNOWN');
    expect(adult.explanation).toContain('司法辖区');
  });
});

describe('ES-DEBT', () => {
  test('no outstanding debt passes', () => {
    expect(run(esDebt).status).toBe('PASS');
  });

  test('A4#6b a reported NHS debt on an agreed plan cannot be resolved by the boolean input', () => {
    const r = evaluate({
      timeline: timeline({ governmentDebt: { outstanding: true } }),
      simulationDate: SIMULATION_DATE,
    });
    const assessment = r.byRuleSet['earned-settlement-2026-11']!;
    expect(assessment.outcome).toBe('POTENTIALLY_ELIGIBLE');
    expect(
      assessment.rules.find((rule) => rule.id === 'ES-DEBT'),
    ).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-018'],
    });
  });

  test('not answered is unknown from missing input', () => {
    const result = run(esDebt, { governmentDebt: undefined });
    expect(result.status).toBe('UNKNOWN');
    expect(result.pendingDetails).toBeUndefined();
  });
  test('a child dependant is exempt until the day before turning 18 (p29)', () => {
    const child = (dateOfBirth: string) =>
      run(esDebt, {
        dateOfBirth,
        episodes: asDependant('PARENT'),
        governmentDebt: { outstanding: true },
      });
    expect(child('2008-11-05').status).toBe('PASS');
    expect(child('2008-11-05').sources).toEqual([
      { srcId: 'SRC-001', locator: 'p29' },
    ]);
    expect(child('2008-11-04').status).toBe('UNKNOWN');
  });

  test('a partner dependant under 18 is not exempt', () => {
    expect(
      run(esDebt, {
        dateOfBirth: '2008-11-05',
        episodes: asDependant('PARTNER'),
        governmentDebt: { outstanding: true },
      }).status,
    ).toBe('UNKNOWN');
  });
});

describe('ES-ENGLISH-B2', () => {
  test('B2 and above pass, B1 fails', () => {
    expect(run(esEnglishB2).status).toBe('PASS');
    expect(run(esEnglishB2, { english: { cefrLevel: 'C1' } }).status).toBe(
      'PASS',
    );
    expect(run(esEnglishB2, { english: { cefrLevel: 'B1' } }).status).toBe(
      'FAIL',
    );
  });

  test('exempt passes; missing is unknown', () => {
    expect(run(esEnglishB2, { english: { exempt: true } }).status).toBe('PASS');
    expect(run(esEnglishB2, { english: undefined }).status).toBe('UNKNOWN');
  });

  test('age exemption from 65, not at 64', () => {
    const b1 = { english: { cefrLevel: 'B1' as const } };
    expect(run(esEnglishB2, { ...b1, dateOfBirth: '1961-11-05' }).status).toBe(
      'FAIL',
    );
    expect(run(esEnglishB2, { ...b1, dateOfBirth: '1961-11-04' }).status).toBe(
      'PASS',
    );
  });

  test('age exemption under 18, not at 18', () => {
    const none = { english: undefined };
    expect(
      run(esEnglishB2, { ...none, dateOfBirth: '2008-11-05' }).status,
    ).toBe('PASS');
    expect(
      run(esEnglishB2, { ...none, dateOfBirth: '2008-11-04' }).status,
    ).toBe('UNKNOWN');
  });

  // SRC-014 EL 4.1 takes nationality as meeting the requirement, whatever the
  // level. SRC-001 p21 raises the level and does not mention it (PD-732).
  describe('met by nationality', () => {
    const permission = (
      route: ImmigrationEpisode['route'],
      extra: Partial<ImmigrationEpisode> = {},
    ): ImmigrationEpisode => ({
      route,
      role: 'MAIN',
      validFrom: '2022-05-01',
      validTo: '2032-05-01',
      ...extra,
    });
    const answers = [undefined, { cefrLevel: 'A2' as const }];

    // KoLL 2.2(a)(i) for the 5-year family route (E-ILRP.1.6, Part 8 para
    // 298(vii)), EL 4.1 for the 10-year one (SETF 5.2, 15.2) and the others.
    const koll = 'KoLL 2.2(a)(i), 4.8–4.10';
    const family = (familyPermission: ImmigrationEpisode['familyPermission']) =>
      permission('FAMILY_PARTNER_OR_PARENT', { familyPermission });
    const dependant = (
      principal: ImmigrationEpisode,
      dependantOf: ImmigrationEpisode['dependantOf'],
    ) => permission(principal.route, { role: 'DEPENDANT', dependantOf });

    test.each<[string, string, ImmigrationEpisode, ImmigrationEpisode?]>([
      ['Skilled Worker', 'EL 4.1', permission('SKILLED_WORKER')],
      [
        'a Skilled Worker’s partner',
        'EL 4.1',
        dependant(permission('SKILLED_WORKER'), 'PARTNER'),
        permission('SKILLED_WORKER'),
      ],
      ['Global Talent', 'EL 4.1', permission('GLOBAL_TALENT')],
      ['UK Ancestry', 'EL 4.1', permission('UK_ANCESTRY')],
      ['a 5-year partner', koll, family('PARTNER_FIVE_YEAR')],
      ['a 10-year partner', 'EL 4.1', family('PARTNER_TEN_YEAR')],
      [
        'the child of a 5-year partner',
        koll,
        dependant(family('PARTNER_FIVE_YEAR'), 'PARENT'),
        family('PARTNER_FIVE_YEAR'),
      ],
      [
        'the child of a 10-year partner',
        'EL 4.1',
        dependant(family('PARTNER_TEN_YEAR'), 'PARENT'),
        family('PARTNER_TEN_YEAR'),
      ],
    ])(
      '%s: under %s in both columns, without an answer or with A2',
      (_, paragraph, episode, principal) => {
        const english = (
          nationality: string,
          answer: PersonTimeline['english'],
        ) => {
          const { byRuleSet } = evaluate({
            timeline: timeline({
              nationality,
              episodes: [episode],
              english: answer,
              relationships: [
                { type: 'PARTNER', otherPartyStatus: 'BRITISH_CITIZEN' },
              ],
            }),
            simulationDate: '2027-06-01',
            ...(principal && {
              principal: timeline({ episodes: [principal] }),
            }),
          });
          return [
            byRuleSet['current-law-2026-11']!.rules.find(
              (r) => r.id === 'CL-ENGLISH',
            )!,
            byRuleSet['earned-settlement-2026-11']!.rules.find(
              (r) => r.id === 'ES-ENGLISH-B2',
            )!,
          ];
        };
        for (const answer of answers) {
          const [law, announced] = english('CAN', answer);
          for (const { status, explanation } of [law, announced]) {
            expect(status).toBe('PASS');
            expect(explanation).toContain('申报的国籍 CAN 可满足英语要求');
            expect(explanation).toContain(`（${paragraph}）。`);
          }
          expect(announced.sources.map((s) => s.locator)).toEqual([
            paragraph,
            'p21',
          ]);
          expect(announced.assumptions).toEqual([
            law.assumptions![0],
            expect.stringContaining('这里按它继续适用处理（PD-732）'),
          ]);
          for (const { status } of english('IND', answer))
            expect(status).toBe(answer ? 'FAIL' : 'UNKNOWN');
        }
      },
    );

    test('every listed nationality, and no other', () => {
      const status = (nationality: string) =>
        run(esEnglishB2, { nationality, english: undefined }).status;
      expect(settlementEnglishNationalities.map(status)).toEqual(
        settlementEnglishNationalities.map(() => 'PASS'),
      );
      expect(status('IRL')).toBe('UNKNOWN');
    });

    test('a sufficient level or a declared exemption is relied on first', () => {
      const canadian = (english: PersonTimeline['english']) =>
        run(esEnglishB2, { nationality: 'CAN', english });
      expect(canadian({ cefrLevel: 'B2' })).toEqual(run(esEnglishB2));
      expect(canadian({ exempt: true })).toEqual(
        run(esEnglishB2, { english: { exempt: true } }),
      );
      // A2 is all a UK Resettlement Scheme refugee needs.
      const refugee = {
        episodes: [
          permission('SAFE_AND_LEGAL', {
            validFrom: '2027-05-01',
            resettlementScheme: 'UK_RESETTLEMENT_SCHEME',
          }),
        ],
        english: { cefrLevel: 'A2' as const },
      };
      expect(
        run(esEnglishB2, { ...refugee, nationality: 'CAN' }, '2032-05-01'),
      ).toEqual(run(esEnglishB2, refugee, '2032-05-01'));
    });

    // Whether and how B2 applies to these groups is open for other reasons.
    test.each<[string, ImmigrationEpisode, string]>([
      [
        'a legacy UK Resettlement Scheme arrival',
        permission('SAFE_AND_LEGAL', {
          resettlementScheme: 'UK_RESETTLEMENT_SCHEME',
        }),
        'PD-045',
      ],
      ['domestic abuse', permission('DOMESTIC_ABUSE_VICTIM'), 'PD-027'],
      ['the Afghan schemes', permission('AFGHAN_SCHEMES'), 'PD-028'],
      ['Windrush', permission('WINDRUSH'), 'PD-028'],
      ['a bereaved partner', permission('BEREAVED_PARTNER'), 'PD-051'],
    ])('%s stays unknown', (_, episode, pendingDetail) => {
      for (const english of answers)
        expect(
          run(esEnglishB2, {
            nationality: 'CAN',
            episodes: [episode],
            english,
          }),
        ).toMatchObject({
          status: 'UNKNOWN',
          pendingDetails: [pendingDetail],
        });
    });
  });
});

describe('ES-KOL', () => {
  test('passed or exempt passes; missing is unknown', () => {
    expect(run(esKol).status).toBe('PASS');
    expect(run(esKol, { lifeInTheUk: { exempt: true } }).status).toBe('PASS');
    expect(run(esKol, { lifeInTheUk: undefined }).status).toBe('UNKNOWN');
  });

  test('age exemption from 65, not at 64', () => {
    const none = { lifeInTheUk: undefined };
    expect(run(esKol, { ...none, dateOfBirth: '1961-11-05' }).status).toBe(
      'UNKNOWN',
    );
    expect(run(esKol, { ...none, dateOfBirth: '1961-11-04' }).status).toBe(
      'PASS',
    );
  });
});

describe('ES-BREACH', () => {
  test('no breach passes; adult overstaying fails', () => {
    expect(run(esBreach).status).toBe('PASS');
    expect(
      run(esBreach, {
        immigrationBreaches: [{ type: 'OVERSTAYING', date: '2018-05-01' }],
      }).status,
    ).toBe('FAIL');
  });

  test('A4#6c and A6#8 a pre-reform breach moves the model to 20 years under PD-004', () => {
    const applicant = timeline({
      episodes: [{ ...timeline().episodes[1], validFrom: '2016-11-04' }],
    });
    const assess = (t = applicant) =>
      evaluate({
        timeline: t,
        simulationDate: SIMULATION_DATE,
        locale: 'en',
      }).byRuleSet['earned-settlement-2026-11']!;
    expect(assess().outcome).toBe('LIKELY_ELIGIBLE');
    const withBreach = assess({
      ...applicant,
      immigrationBreaches: [{ type: 'OVERSTAYING', date: '2018-05-01' }],
    });
    expect(withBreach).toMatchObject({
      outcome: 'LIKELY_NOT_ELIGIBLE',
      pathwayYears: 20,
    });
    expect(withBreach.assumptions.join(' ')).toMatch(
      /before implementation.*PD-004/,
    );
  });

  test('a breach the day before turning 18 is ignored, on the birthday it counts', () => {
    expect(
      run(esBreach, {
        immigrationBreaches: [{ type: 'DECEPTION', date: '2008-01-14' }],
      }).status,
    ).toBe('PASS');
    expect(
      run(esBreach, {
        immigrationBreaches: [{ type: 'DECEPTION', date: '2008-01-15' }],
      }).status,
    ).toBe('FAIL');
  });

  test('adult illegal entry is unknown (PD-044) and short-circuits', () => {
    const breaches = {
      immigrationBreaches: [
        { type: 'ILLEGAL_ENTRY' as const, date: '2015-01-01' },
      ],
    };
    expect(run(esBreach, breaches).pendingDetails).toEqual(['PD-044']);
    const result = evaluate({
      timeline: timeline(breaches),
      simulationDate: SIMULATION_DATE,
    });
    expect(result.shortCircuit?.reason).toBe('IMMIGRATION_BREACH');
  });
});
