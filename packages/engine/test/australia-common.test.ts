import { auCharges, australiaFull2026_11 } from '@uk-immigration/policy-data';
import { describe, expect, test } from 'vitest';
import { commonChecks, auNotes } from '../src/australia-common';
import type { AuFullPathId, AuFullRequest } from '../src/australia-full';
import { feeChecks, instalmentChecks } from '../src/australia-fees';
import { addDays } from '../src/dates';

const base: AuFullRequest = {
  simulationDate: '2026-11-23',
  dateOfBirth: '1988-11-23',
  locale: 'en',
};
const cleanIntegrity = {
  identityEstablished: true,
  accurateDocuments: true,
  lastIdentityRefusal: null,
  lastDocumentRefusal: null,
};
const good: NonNullable<AuFullRequest['publicInterest']> = {
  officialPassport: true,
  character: 'clear-history',
  health: 'cleared',
  policeDocuments: 'supplied',
  securityAndForeignPolicy: 'cleared',
  criticalTechnology: 'cleared',
  commonwealthDebt: 'arranged',
  valuesSigned: true,
  integrity: cleanIntegrity,
  returnBan5001: false,
  removedOn: null,
  sponsoredStudy: { applies: false },
  childInterestsSatisfied: true,
  permanentSettlementAndSupport: true,
  settlementWithoutUndueDifficulty: true,
};
const common = (id: AuFullPathId, overrides?: Partial<AuFullRequest>) =>
  commonChecks(id, { ...base, ...overrides });
const state = (
  id: string,
  publicInterest: AuFullRequest['publicInterest'],
  path: AuFullPathId = 'AU-858',
  extra?: Partial<AuFullRequest>,
) =>
  common(path, { publicInterest, ...extra }).find((c) => c.id === id)?.status;

describe('Public interest and special return criteria', () => {
  // Adult innovation applicant and accompanying child. Every statutory check can pass;
  // an unanswered form cannot produce a positive result for any of them.
  test.each(
    [
      'PASSPORT',
      'CHARACTER',
      'HEALTH',
      'POLICE',
      'SECURITY',
      'TECHNOLOGY',
      'DEBT',
      'VALUES',
      'INTEGRITY',
      'SETTLEMENT',
      'ESTABLISHMENT',
      'CHILDREN',
    ]
      .map((name) => 'AU-PIC-' + name)
      .concat(['AU-RETURN-5001', 'AU-RETURN-5002', 'AU-RETURN-5010']),
  )('%s uses confirmed and missing evidence', (id) => {
    expect(state(id, good)).toBe('MET');
    expect(state(id, {})).toBe('UNKNOWN');
  });

  test('the PIC matrix differs across streams and from citizenship', () => {
    for (const path of ['AU-186-DE', 'AU-189-PT', 'AU-190'] as const) {
      expect(state('AU-PIC-HEALTH', { health: 'cost-finding' }, path)).toBe(
        'NOT_MET',
      );
      expect(
        state('AU-PIC-HEALTH', { health: 'no-known-condition' }, path),
      ).toBe('UNKNOWN');
    }
    for (const path of [
      'AU-186-TRT',
      'AU-191',
      'AU-189-HK',
      'AU-191-HK',
      'AU-PARTNER',
      'AU-858',
    ] as const) {
      expect(
        common(path, { publicInterest: { health: 'cost-finding' } }).find(
          (c) => c.id === 'AU-PIC-HEALTH',
        ),
      ).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-201'] });
      expect(state('AU-PIC-HEALTH', { health: 'waiver-granted' }, path)).toBe(
        'MET',
      );
      expect(
        state('AU-PIC-HEALTH', { health: 'public-health-failure' }, path),
      ).toBe('NOT_MET');
    }
    expect(common('AU-RRV').map((c) => c.id)).not.toContain('AU-PIC-HEALTH');
    expect(common('AU-CITIZENSHIP').map((c) => c.id)).toEqual([
      'AU-FEES-APPLICATION',
    ]);
    for (const path of ['AU-RRV', 'AU-190', 'AU-PARTNER'] as const)
      expect(common(path).map((c) => c.id)).not.toContain('AU-PIC-TECHNOLOGY');
    expect(common('AU-189-HK').map((c) => c.id)).not.toContain(
      'AU-RETURN-5010',
    );
    expect(
      common('AU-858', { innovation: { securityAssistance: 'accepted' } }).map(
        (c) => c.id,
      ),
    ).not.toContain('AU-PIC-INTEGRITY');
  });

  test('sentence, police request and passport decisions', () => {
    expect(state('AU-PIC-CHARACTER', { prisonSentenceMonths: 11 })).toBe(
      'UNKNOWN',
    );
    expect(state('AU-PIC-CHARACTER', { prisonSentenceMonths: 12 })).toBe(
      'NOT_MET',
    );
    expect(
      state('AU-PIC-CHARACTER', {
        prisonSentenceMonths: 24,
        character: 'favourable-decision',
      }),
    ).toBe('MET');
    expect(state('AU-PIC-POLICE', { policeDocuments: 'outstanding' })).toBe(
      'NOT_MET',
    );
    expect(state('AU-PIC-POLICE', { policeDocuments: 'waiver-pending' })).toBe(
      'UNKNOWN',
    );
    expect(state('AU-PIC-POLICE', { policeDocuments: 'not-requested' })).toBe(
      'MET',
    );
    expect(state('AU-PIC-PASSPORT', { officialPassport: false })).toBe(
      'NOT_MET',
    );
    expect(
      state('AU-PIC-PASSPORT', {
        officialPassport: false,
        passportException: 'accepted',
      }),
    ).toBe('MET');
    expect(
      state('AU-PIC-SECURITY', { securityAndForeignPolicy: 'adverse' }),
    ).toBe('NOT_MET');
    expect(
      state('AU-PIC-TECHNOLOGY', { criticalTechnology: 'sensitive-field' }),
    ).toBe('UNKNOWN');
    expect(state('AU-PIC-DEBT', { commonwealthDebt: 'outstanding' })).toBe(
      'NOT_MET',
    );
  });

  test('16 for 191, 18 for 189, and a minor on the 858 path still needs consent', () => {
    const minor = {
      dateOfBirth: '2010-11-23',
      fees: { additionalAdults: 0, additionalMinors: 0 },
    };
    expect(
      state('AU-PIC-VALUES', { valuesSigned: false }, 'AU-191', minor),
    ).toBe('NOT_MET');
    expect(
      state('AU-PIC-VALUES', { valuesSigned: false }, 'AU-191-HK', {
        ...minor,
        dateOfBirth: '2010-11-24',
      }),
    ).toBe('MET');
    expect(
      state('AU-PIC-VALUES', { valuesSigned: false }, 'AU-189-HK', minor),
    ).toBe('MET');
    expect(
      state('AU-PIC-VALUES', { valuesSigned: false }, 'AU-189-HK', {
        ...minor,
        dateOfBirth: '2008-11-23',
      }),
    ).toBe('NOT_MET');
    expect(state('AU-PIC-CHILDREN', {}, 'AU-858', minor)).toBe('UNKNOWN');
    expect(
      state(
        'AU-PIC-CHILDREN',
        { childInterestsSatisfied: false },
        'AU-858',
        minor,
      ),
    ).toBe('NOT_MET');
  });

  // 189.211 applies PIC 4010 to the other applicants only. 189.225(1) adds
  // the primary applicant in the points-tested stream.
  test.each([
    ['AU-189-HK', 0, 0, 'MET'],
    ['AU-189-HK', 1, 0, 'UNKNOWN'],
    ['AU-189-HK', 0, 1, 'UNKNOWN'],
    ['AU-189-PT', 0, 0, 'UNKNOWN'],
  ] as const)(
    'PIC 4010 unanswered on %s with %i other adults and %i minors: %s',
    (path, additionalAdults, additionalMinors, expected) => {
      expect(
        state('AU-PIC-ESTABLISHMENT', {}, path, {
          fees: { additionalAdults, additionalMinors },
        }),
      ).toBe(expected);
    },
  );

  test('PIC 4020 includes the start date of each lookback and only document issues can be waived', () => {
    const status = (changes: Partial<typeof good.integrity>) =>
      state('AU-PIC-INTEGRITY', {
        integrity: { ...cleanIntegrity, ...changes },
      });
    expect(status({ lastDocumentRefusal: '2023-11-22' })).toBe('MET');
    expect(status({ lastDocumentRefusal: '2023-11-23' })).toBe('NOT_MET');
    expect(
      status({ lastDocumentRefusal: '2025-01-01', documentWaiver: 'pending' }),
    ).toBe('UNKNOWN');
    expect(
      status({ lastDocumentRefusal: '2025-01-01', documentWaiver: 'granted' }),
    ).toBe('MET');
    expect(
      status({ lastIdentityRefusal: '2016-11-23', documentWaiver: 'granted' }),
    ).toBe('NOT_MET');
    expect(status({ lastIdentityRefusal: '2016-11-22' })).toBe('MET');
  });

  test('return bars apply by location and use strictly more than twelve months', () => {
    expect(
      state('AU-RETURN-5001', { returnBan5001: true }, 'AU-RRV', {
        locationAtDecision: 'onshore',
      }),
    ).toBeUndefined();
    expect(
      state('AU-RETURN-5001', { returnBan5001: true }, 'AU-RRV', {
        locationAtDecision: 'offshore',
      }),
    ).toBe('NOT_MET');
    expect(state('AU-RETURN-5002', { removedOn: '2025-11-23' })).toBe(
      'NOT_MET',
    );
    expect(state('AU-RETURN-5002', { removedOn: '2025-11-22' })).toBe('MET');
    expect(
      state('AU-RETURN-5002', {
        removedOn: '2026-10-01',
        removalWaiver: 'pending',
      }),
    ).toBe('UNKNOWN');
    const student = (courseMonths: number, yearsOutsideSinceCeasing: number) =>
      state('AU-RETURN-5010', {
        sponsoredStudy: {
          applies: true,
          courseMonths,
          yearsOutsideSinceCeasing,
          support: 'none',
        },
      });
    expect(student(11, 0)).toBe('MET');
    expect(student(12, 1)).toBe('NOT_MET');
    expect(student(12, 2)).toBe('MET');
  });
  test('housing and earlier insurance are explained as obligations with citations', () => {
    expect(
      auNotes('AU-191', {
        ...base,
        publicInterest: { temporaryInsurance: 'lapsed' },
      }).join(' '),
    ).toContain('lapse of cover');
    expect(auNotes('AU-RRV', base).join(' ')).toContain('s 104');
    expect(auNotes('AU-858', { ...base, locale: 'zh-CN' })[1]).toContain(
      '医疗保险',
    );
  });
});

const fees = {
  pacificRegionalPassport: false,
  additionalAdults: 1,
  additionalMinors: 1,
  chargeableAdditionalAdults: 1,
};
const cost = (id: AuFullPathId, input: Partial<AuFullRequest>) =>
  feeChecks(id, { ...base, ...input })[0];
describe('AUD budget at the research date', () => {
  test('186 distinguishes formal assessment of the primary applicant from a stale functional English test', () => {
    const main: AuFullRequest = {
      ...base,
      english: {
        passport: 'other',
        education: 'none',
        test: {
          name: 'ielts',
          date: '2025-05-15',
          format: 'approved',
          components: [6, 6, 6, 6],
        },
      },
      fees: { ...fees, additionalAdults: 0, additionalMinors: 0 },
    };
    for (const route of ['AU-186-DE', 'AU-186-TRT'] as const) {
      const check = (r: AuFullRequest) =>
        instalmentChecks(route, r).find(
          (c) => c.id === 'AU-186-primary-instalment',
        )!.status;
      expect(cost(route, main)).toMatchObject({
        status: 'UNKNOWN',
        explanation: expect.stringContaining('First instalment AUD 6,140'),
      });
      expect(check(main)).toBe('UNKNOWN');
      expect(check({ ...main, secondInstalmentPaid: false })).toBe('UNKNOWN');
      const liable = {
        ...main,
        fees: { ...main.fees, chargeablePrimaryApplicant: true },
        secondInstalmentPaid: false,
      };
      expect(cost(route, liable).explanation).toContain(
        'Family total AUD 15,940',
      );
      expect(check(liable)).toBe('NOT_MET');
      const paid = { ...liable, secondInstalmentPaid: true };
      expect(check(paid)).toBe('MET');
      expect(cost(route, paid).explanation).toContain(
        'Family total AUD 15,940',
      );
      expect(
        cost(route, {
          ...liable,
          fees: { ...fees, chargeablePrimaryApplicant: true },
        }).explanation,
      ).toContain('Family total AUD 25,435');
      for (const exemption of [
        { chargeablePrimaryApplicant: false },
        { religiousNominationExemption: true },
      ]) {
        const exempt = { ...main, fees: { ...main.fees, ...exemption } };
        expect(cost(route, exempt).explanation).toContain(
          'Family total AUD 6,140',
        );
        expect(check(exempt)).toBe('MET');
      }
      const functional = {
        ...main,
        english: { ...main.english, passport: 'GB' },
      };
      expect(check(functional)).toBe('MET');
      expect(cost(route, functional).explanation).toContain(
        'Family total AUD 6,140',
      );
    }
  });
  // Standard family of three, including one adult secondary instalment where applicable.
  test.each([
    ['AU-186-TRT', 15635],
    ['AU-186-DE', 15635],
    ['AU-189-PT', 15630],
    ['AU-190', 15630],
    ['AU-189-HK', 15630],
    ['AU-191', 1105],
    ['AU-191-HK', 15620],
    ['AU-858', 15805],
    ['AU-PARTNER', 20505],
  ] as const)('%s family total, and missing inputs', (route, expected) => {
    expect(
      cost(route, {
        fees: { ...fees, partnerCategory: 'ordinary' },
        english: { passport: 'US' },
      }),
    ).toMatchObject({
      status: 'MET',
      explanation: expect.stringContaining(
        'Family total AUD ' + expected.toLocaleString('en-AU'),
      ),
    });
    expect(cost(route, {})).toMatchObject({ status: 'UNKNOWN' });
  });
  test('189 HK and 191 HK Pacific first instalments include the dependants’ discount', () => {
    for (const route of ['AU-189-HK', 'AU-191-HK'] as const) {
      expect(
        cost(route, {
          fees: { ...fees, pacificRegionalPassport: true },
          english: {
            passport: 'other',
            education: 'none',
            test: 'none',
            functionalDeterminedAtInterview: false,
          },
        }).explanation,
      ).toContain('Family total AUD 18,575'); // 5030 + 2515 + 1260 + 2 × 4885
    }
  });
  test('employer pays nomination and SAF separately, changing at exactly AUD 10 million', () => {
    const employer = (
      path: 'AU-186-TRT' | 'AU-186-DE',
      turnover: number,
      regional: boolean,
    ) =>
      feeChecks(path, {
        ...base,
        fees: { employerAnnualTurnover: turnover, regionalPosition: regional },
      })[1];
    expect(employer('AU-186-TRT', 9999999, true).explanation).toContain(
      'Employer total AUD 3,000',
    );
    expect(employer('AU-186-TRT', 10000000, false).explanation).toContain(
      'Employer total AUD 5,540',
    );
    expect(employer('AU-186-DE', 9999999, true).explanation).toContain(
      'Employer total AUD 3,540',
    );
    expect(feeChecks('AU-186-DE', base)[1].status).toBe('UNKNOWN');
  });
  test('onshore category distinguishes valid and former prospective marriage visa', () => {
    const f = { ...fees, additionalAdults: 0, additionalMinors: 0 };
    expect(
      cost('AU-PARTNER', {
        partner: { stream: 'onshore' },
        fees: { ...f, partnerCategory: 'qualifying-current-300' },
      }).explanation,
    ).toContain('Family total AUD 1,955.');
    expect(
      cost('AU-PARTNER', {
        partner: { stream: 'onshore' },
        fees: { ...f, partnerCategory: 'qualifying-former-300' },
      }).explanation,
    ).toContain('Family total AUD 2,475.');
    expect(
      cost('AU-PARTNER', {
        partner: { stream: 'offshore' },
        fees: { ...f, partnerCategory: 'qualifying-current-300' },
      }).explanation,
    ).toContain('Family total AUD 11,710.');
  });
  // SRC-600: reg 2.12C(10)–(11) and Sch 13 cl 16901 (applications made on or
  // after 2026-11-28); Pacific-regional subparagraphs of item 1124B(2)(a) are not listed.
  test('onshore partner lodgement from 2026-11-28 adds the onshore application charge per applicant', () => {
    const lodge = (
      lodged: string,
      stream: 'onshore' | 'offshore' | undefined,
      extra: Partial<AuFullRequest['fees']> = {},
    ) =>
      cost('AU-PARTNER', {
        simulationDate: lodged,
        partner: stream ? { stream } : undefined,
        fees: { ...fees, partnerCategory: 'ordinary', ...extra },
      }).explanation;
    expect(lodge('2026-11-27', 'onshore')).toContain(
      'Family total AUD 20,505.',
    );
    // 11,710 + 5,860 + 2,935 + 3 × 1,500
    expect(lodge('2026-11-28', 'onshore')).toContain(
      'Family total AUD 25,005.',
    );
    expect(lodge('2026-11-28', 'onshore')).toContain(
      'onshore application charge AUD 4,500.',
    );
    expect(
      lodge('2026-11-28', 'onshore', { pacificRegionalPassport: true }),
    ).toContain('Family total AUD 16,810.');
    expect(lodge('2026-11-28', 'offshore')).toContain(
      'Family total AUD 20,505.',
    );
    expect(lodge('2026-11-28', undefined)).toContain('Total awaits');
    expect(
      lodge('2026-11-28', 'onshore', {
        additionalAdults: 0,
        additionalMinors: 0,
        partnerCategory: 'qualifying-current-300',
      }),
    ).toContain('Family total AUD 3,455.');
  });
  test('an unanswered passport question leaves the onshore charge pending (review150-1)', () => {
    const rest = { ...fees, pacificRegionalPassport: undefined };
    const r = cost('AU-PARTNER', {
      simulationDate: '2026-11-28',
      partner: { stream: 'onshore' },
      fees: { ...rest, partnerCategory: 'ordinary' },
    });
    expect(r.status).toBe('UNKNOWN');
    expect(r.explanation).toContain('First instalment pending');
    expect(r.explanation).not.toContain('onshore application charge AUD 4,500');
    expect(r.explanation).toContain(
      "Whether the onshore application charge applies depends on the primary applicant's passport.",
    );
    const zh = cost('AU-PARTNER', {
      simulationDate: '2026-11-28',
      partner: { stream: 'onshore' },
      fees: { ...rest, partnerCategory: 'ordinary' },
      locale: 'zh-CN',
    });
    expect(zh.explanation).toContain(
      '是否加收 onshore application charge 取决于主申请人的护照',
    );
  });
  test('the actual combined lodgement date, not the simulation date, decides the onshore charge', () => {
    const at = (lodged: string, simulationDate: string) =>
      cost('AU-PARTNER', {
        simulationDate,
        partnerApplication: {
          lodged,
          stream: 'onshore',
          longTermRelationship: false,
        },
        fees: { ...fees, partnerCategory: 'ordinary' },
      }).explanation;
    expect(at('2026-11-27', '2026-12-15')).toContain(
      'Family total AUD 20,505.',
    );
    expect(at('2026-11-28', '2026-11-27')).toContain(
      'Family total AUD 25,005.',
    );
    expect(at('2026-11-28', '2026-11-27')).toContain(
      'assumes every applicant lodges at the same time',
    );
  });
  // SRC-600 Sch 1 item 7, reg 2.12C(10)(a)(ii), (b)–(c) and table item 4.
  // SRC-200 Sch 1 item 1124B(3)(b) sets the valid lodgement location.
  test.each([
    {
      locale: 'en',
      total: 'Family total AUD 20,505.',
      conditions:
        'the visa class is listed, the first instalment includes the corresponding component, and either the additional or the primary applicant is in Australia when the additional application is lodged',
      combination:
        'combined or sought to be combined with the primary application',
      validLodgement:
        'For a valid Class BS (subclass 801) application, each applicant must be in Australia and outside immigration clearance when they lodge their application.',
    },
    {
      locale: 'zh-CN',
      total: '家庭合计 AUD 20,505。',
      conditions:
        '签证类别在表中、第一期含对应分项，且副申请人或主申请人在副申请递交时位于澳大利亚',
      combination: '已与主申请合并或拟合并',
      validLodgement:
        '有效递交 Class BS（801）申请时，每位申请人均须在澳大利亚境内且不处于入境检查中。',
    },
  ] as const)(
    'the partner budget explains the charge and valid Class BS lodgement in $locale (review150-3)',
    ({ locale, total, conditions, combination, validLodgement }) => {
      const result = cost('AU-PARTNER', {
        simulationDate: '2026-11-28',
        partner: { stream: 'offshore' },
        fees: { ...fees, partnerCategory: 'ordinary' },
        locale,
      });
      expect(result.explanation).toContain(total);
      expect(result.explanation).toContain(combination);
      expect(result.explanation).toContain(conditions);
      expect(result.explanation).toContain(validLodgement);
      expect(result.sources).toContainEqual({
        srcId: 'SRC-200',
        locator: 'Sch 1 item 1124B(3)(b)',
      });
    },
  );
  test('each RRV application has its own charge and optional paper surcharge', () => {
    expect(cost('AU-RRV', {}).status).toBe('UNKNOWN');
    expect(
      cost('AU-RRV', {
        fees: { pacificRegionalPassport: false, paperReturnApplication: false },
      }).explanation,
    ).toContain('Each application costs AUD 1,475.');
    expect(
      cost('AU-RRV', {
        fees: {
          pacificRegionalPassport: true,
          paperReturnApplication: true,
          paperReturnChargeExemption: {
            paperReturnChargeExempt: false,
            paperReturnChargeEvidenceDate: base.simulationDate,
          },
        },
      }).explanation,
    ).toContain('Each application costs AUD 585.');
  });
  test('citizenship form, resit, included minor and 90 days of service', () => {
    const standard = {
      concessionCard: 'none',
      otherExemption: false,
      qualifyingPermanentForcesDays: 89,
      previousApplicationWithTest: 'none',
    } as const;
    const adult = {
      citizenship: { medicalBranch: 'none' } as const,
      fees: { citizenship: standard },
    };
    expect(cost('AU-CITIZENSHIP', {}).status).toBe('UNKNOWN');
    expect(cost('AU-CITIZENSHIP', adult).explanation).toContain(
      'This application costs AUD 595.',
    );
    expect(
      cost('AU-CITIZENSHIP', { ...adult, dateOfBirth: '1966-11-23' })
        .explanation,
    ).toContain('This application costs AUD 365.');
    expect(
      cost('AU-CITIZENSHIP', {
        ...adult,
        fees: {
          citizenship: {
            ...standard,
            previousApplicationWithTest: '2015-10-01',
          },
        },
      }).explanation,
    ).toContain('This application costs AUD 365.');
    expect(
      cost('AU-CITIZENSHIP', {
        ...adult,
        fees: {
          citizenship: { ...standard, qualifyingPermanentForcesDays: 90 },
        },
      }).explanation,
    ).toContain('This application costs AUD 0.');
    expect(
      cost('AU-CITIZENSHIP', {
        dateOfBirth: '2010-11-24',
        fees: {
          citizenship: { ...standard, includedWithResponsibleParent: true },
        },
      }).explanation,
    ).toContain('This application costs AUD 0.');
    expect(
      cost('AU-CITIZENSHIP', {
        dateOfBirth: '2010-11-23',
        fees: {
          citizenship: { ...standard, includedWithResponsibleParent: true },
        },
      }).explanation,
    ).toContain('This application costs AUD 365.');
  });
});

test('fees distinguish a historical combined lodgement, current tariff and future projection', () => {
  const app = (lodged: string) =>
    cost('AU-PARTNER', {
      fees: { ...fees, partnerCategory: 'ordinary' },
      partnerApplication: {
        lodged,
        stream: 'onshore',
        longTermRelationship: false,
      },
    });
  expect(app('2026-06-30')).toMatchObject({
    status: 'UNKNOWN',
    explanation: expect.stringContaining('historical tariff or receipt'),
  });
  expect(app('2025-04-01').explanation).toContain(
    'Additional permanent-stage charge AUD 0',
  );
  expect(app('2026-07-01')).toMatchObject({
    status: 'MET',
    explanation: expect.stringContaining('Rates effective 2026-07-01'),
  });
  expect(
    cost('AU-RRV', {
      simulationDate: '2028-07-01',
      fees: { paperReturnApplication: false, pacificRegionalPassport: false },
    }),
  ).toMatchObject({
    status: 'UNKNOWN',
    explanation: expect.stringContaining('future lodgement may change'),
  });
  expect(auNotes('AU-RRV', base).join(' ')).toContain(
    'may still request police certificates',
  );
});

test('partner fees distinguish the surcharge commencement and the next indexation', () => {
  const app = (lodged: string) =>
    cost('AU-PARTNER', {
      simulationDate: '2027-07-02',
      fees: {
        ...fees,
        partnerCategory: 'ordinary',
        partnerOnshoreStandardFeeConfirmedOn: lodged,
      },
      partnerApplication: { lodged, stream: 'onshore' },
    });
  for (const [lodged, status, amount] of [
    ['2026-11-23', 'MET', '20,505'],
    ['2026-11-24', 'MET', '20,505'],
    ['2026-11-27', 'MET', '20,505'],
    ['2026-11-28', 'MET', '25,005'],
    ['2027-06-30', 'MET', '25,005'],
    ['2027-07-01', 'UNKNOWN', '25,005'],
  ]) {
    expect(app(lodged), lodged).toMatchObject({
      status,
      explanation: expect.stringContaining('Family total AUD ' + amount),
    });
  }
});

// SRC-600 ES, SRC-680 vol 4 Endnote 3 and SRC-217 p 1: charges are indexed
// each July 1, so the rates last checked decide until June 30, 2027.
const lastCheck = auCharges.verifiedThrough.value;
const dayAfterCheck = addDays(lastCheck, 1);
test.each([
  [lastCheck, 'MET', 'Rates effective 2026-07-01.'],
  [
    dayAfterCheck,
    'MET',
    `Current rates (effective 2026-07-01), checked on ${lastCheck}; new rates apply once they change.`,
  ],
  [
    '2027-06-30',
    'MET',
    `Current rates (effective 2026-07-01), checked on ${lastCheck}; new rates apply once they change.`,
  ],
  [
    '2027-07-01',
    'UNKNOWN',
    `Estimate for 2027-07-01 using the 2026-07-01 rates checked on ${lastCheck}.`,
  ],
] as const)('fees lodged on %s are %s', (simulationDate, status, timing) => {
  const request: AuFullRequest = {
    ...base,
    simulationDate,
    english: { passport: 'GB' },
    fees: {
      ...fees,
      employerAnnualTurnover: 10000000,
      paperReturnApplication: false,
    },
  };
  for (const id of ['AU-186-DE', 'AU-190', 'AU-858', 'AU-RRV'] as const)
    for (const check of feeChecks(id, request))
      expect(check, id + ' ' + check.id).toMatchObject({
        status,
        explanation: expect.stringContaining(timing),
      });
});

test('questions that leave a fee open still do after the last check', () => {
  const simulationDate = dayAfterCheck;
  const partner = (partnerApplication?: AuFullRequest['partnerApplication']) =>
    cost('AU-PARTNER', {
      simulationDate,
      partnerApplication,
      fees: { ...fees, partnerCategory: 'ordinary' },
    });
  expect(partner({ lodged: simulationDate, stream: 'onshore' })).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-553'],
  });
  expect(partner().status).toBe('UNKNOWN');
  expect(cost('AU-190', { simulationDate, fees })).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-554'],
  });
  expect(
    cost('AU-RRV', {
      simulationDate,
      fees: { ...fees, paperReturnApplication: true },
    }),
  ).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-552'] });
});

// SRC-700 sets the paper surcharge and its exemptions, and lapses on April 1,
// 2027, before the next indexation.
test('a paper Resident Return lodgement is an estimate once IMMI 16/099 lapses', () => {
  const status = (
    simulationDate: string,
    rrv: 'current-pr' | 'former-citizen',
    paperReturnApplication?: boolean,
  ) =>
    cost('AU-RRV', {
      simulationDate,
      rrv: { status: rrv },
      fees: {
        pacificRegionalPassport: false,
        paperReturnApplication,
        paperReturnChargeExemption: {
          paperReturnChargeExempt: false,
          paperReturnChargeEvidenceDate: simulationDate,
        },
      },
    }).status;
  for (const [date, paper] of [
    ['2027-03-31', 'MET'],
    ['2027-04-01', 'UNKNOWN'],
  ]) {
    expect(status(date, 'current-pr', true), date).toBe(paper);
    expect(status(date, 'former-citizen'), date).toBe(paper);
    expect(status(date, 'current-pr', false), date).toBe('MET');
  }
});

test('the source check date changes no fee result, whether earlier or later', () => {
  const answers: Partial<AuFullRequest> = {
    english: { passport: 'GB' },
    citizenship: { medicalBranch: 'none' },
    fees: {
      ...fees,
      partnerCategory: 'ordinary',
      paperReturnApplication: true,
      employerAnnualTurnover: 10000000,
      citizenship: {
        concessionCard: 'none',
        otherExemption: false,
        qualifyingPermanentForcesDays: 0,
        previousApplicationWithTest: 'none',
      },
    },
  };
  const paths: AuFullPathId[] = [
    'AU-186-DE',
    'AU-189-PT',
    'AU-190',
    'AU-PARTNER',
    'AU-CITIZENSHIP',
    'AU-RRV',
  ];
  const results = () =>
    ['2026-11-23', '2026-11-24', '2026-12-01', lastCheck, dayAfterCheck].map(
      (simulationDate) =>
        paths.map((id) =>
          feeChecks(id, {
            ...base,
            ...answers,
            simulationDate,
            partnerApplication: { lodged: simulationDate, stream: 'onshore' },
          }),
        ),
    );
  const before = results();
  // The first check of the fee tables and the later one still split the dates.
  const citizenship = before.map((day) => day[4][0]);
  expect(citizenship.map((check) => check.status)).toEqual([
    'MET',
    'UNKNOWN',
    'UNKNOWN',
    'UNKNOWN',
    'UNKNOWN',
  ]);
  for (const check of citizenship)
    expect(check.explanation).toContain('AUD 595');
  expect(citizenship[4].explanation).toContain(`checked on ${lastCheck}`);

  const parameters = australiaFull2026_11 as { asOf: string };
  const { asOf } = parameters;
  try {
    for (const moved of ['2026-11-23', '2027-01-31']) {
      parameters.asOf = moved;
      expect(results(), moved).toEqual(before);
    }
  } finally {
    parameters.asOf = asOf;
  }
});

test.each([
  ['none', 0, false, 'UNKNOWN', '595'],
  ['2015-10-01', 0, false, 'UNKNOWN', '365'],
  [undefined, 0, false, 'UNKNOWN', undefined],
  ['none', 0, true, 'MET', '0'],
  ['2015-10-01', 90, false, 'MET', '0'],
] as const)(
  'citizenship budget keeps possible reapplication exemptions open (prior test %s, service %s, exemption %s)',
  (
    previousApplicationWithTest,
    qualifyingPermanentForcesDays,
    otherExemption,
    status,
    amount,
  ) => {
    const check = cost('AU-CITIZENSHIP', {
      simulationDate: '2026-11-30',
      citizenship: { medicalBranch: 'none' },
      fees: {
        citizenship: {
          concessionCard: 'none',
          otherExemption,
          qualifyingPermanentForcesDays,
          previousApplicationWithTest,
        },
      },
    });
    expect(check.status).toBe(status);
    if (amount !== undefined) {
      expect(check.explanation).toContain('AUD ' + amount + '.');
      if (status === 'UNKNOWN') {
        expect(check.pendingDetails).toContain('PD-551');
        expect(check.explanation).toContain('Sch 3 items 7–8');
      }
    }
    expect(check.sources).toEqual(
      expect.arrayContaining(auCharges.verifiedThrough.sources),
    );
  },
);

test.each([false, true])(
  'an unstated combined partner stream cannot confirm the tariff (Pacific passport %s)',
  (pacificRegionalPassport) => {
    expect(
      cost('AU-PARTNER', {
        simulationDate: '2026-11-27',
        fees: {
          ...fees,
          pacificRegionalPassport,
          partnerCategory: 'qualifying-current-300',
        },
      }).status,
    ).toBe('UNKNOWN');
  },
);

describe('task 162 fee outputs in the newly verified interval', () => {
  const date = auCharges.verifiedThrough.value;
  const family = { ...fees, chargeableAdditionalAdults: 0 };
  const english = { passport: 'GB' } as const;
  const turnover = { employerAnnualTurnover: 10000000 };
  const paper = {
    paperReturnApplication: true,
    pacificRegionalPassport: false,
  };
  const citizenship = {
    concessionCard: 'none',
    otherExemption: false,
    qualifyingPermanentForcesDays: 0,
    previousApplicationWithTest: 'none',
  } as const;
  const rrvExemption = (
    paperReturnChargeExempt: boolean,
    paperReturnChargeEvidenceDate = date as string,
  ) => ({
    ...paper,
    paperReturnChargeExemption: {
      paperReturnChargeExempt,
      paperReturnChargeEvidenceDate,
    },
  });
  const rows: {
    path: AuFullPathId;
    label: string;
    check?: 'employer';
    answers: Partial<AuFullRequest>;
    amount?: string;
    pending?: string;
  }[] = [
    ...(
      [
        ['AU-186-TRT', '10,745'],
        ['AU-186-DE', '10,745'],
        ['AU-189-PT', '10,745'],
        ['AU-189-HK', '10,745'],
        ['AU-190', '10,745'],
        ['AU-191-HK', '10,735'],
        ['AU-858', '10,915'],
      ] as const
    ).flatMap(([path, amount]) => [
      {
        path,
        label: 'functional English and all dependant exemptions accounted for',
        answers: { fees: family, english },
        amount,
      },
      {
        path,
        label: 'no evidence of the primary fee tier',
        answers: { fees: { ...family, chargeablePrimaryApplicant: false } },
        pending: 'PD-554',
      },
      {
        path,
        label: 'missing number of chargeable adults',
        answers: {
          fees: { ...family, chargeableAdditionalAdults: undefined },
          english,
        },
      },
      {
        path,
        label: 'more chargeable adults than declared adult applicants',
        answers: {
          fees: { ...family, chargeableAdditionalAdults: 2 },
          english,
        },
      },
    ]),
    {
      path: 'AU-186-DE',
      label: 'formal primary charge',
      answers: { fees: { ...family, chargeablePrimaryApplicant: true } },
      amount: '20,545',
    },
    {
      path: 'AU-186-TRT',
      label: 'religious nomination exemption',
      answers: {
        fees: {
          ...family,
          religiousNominationExemption: true,
          chargeableAdditionalAdults: undefined,
        },
      },
      amount: '10,745',
    },
    {
      path: 'AU-191',
      label: 'no second instalment',
      answers: { fees: family },
      amount: '1,105',
    },
    {
      path: 'AU-191',
      label: 'missing first instalment tier',
      answers: { fees: { ...family, pacificRegionalPassport: undefined } },
    },
    ...(['onshore', 'offshore'] as const).flatMap((stream) => {
      const onshore = stream === 'onshore';
      const partner = { stream };
      const fee = { ...family, partnerCategory: 'ordinary' } as const;
      const confirmation = onshore
        ? 'partnerOnshoreStandardFeeConfirmedOn'
        : 'partnerOffshoreStandardFeeConfirmedOn';
      return [
        {
          path: 'AU-PARTNER' as const,
          label: stream + ' standard fee confirmed',
          answers: { partner, fees: { ...fee, [confirmation]: date } },
          amount: onshore ? '25,005' : '20,505',
        },
        {
          path: 'AU-PARTNER' as const,
          label: stream + ' special rates not ruled out',
          answers: { partner, fees: fee },
          pending: 'PD-553',
        },
      ];
    }),
    {
      path: 'AU-PARTNER',
      label: 'qualifying current 300 category',
      answers: {
        partner: { stream: 'onshore' },
        fees: { ...family, partnerCategory: 'qualifying-current-300' },
      },
      amount: '7,920',
    },
    {
      path: 'AU-PARTNER',
      label: 'qualifying former 300 category',
      answers: {
        partner: { stream: 'onshore' },
        fees: { ...family, partnerCategory: 'qualifying-former-300' },
      },
      amount: '8,835',
    },
    {
      path: 'AU-PARTNER',
      label: 'missing stream',
      answers: { fees: { ...family, partnerCategory: 'ordinary' } },
    },
    {
      path: 'AU-RRV',
      label: 'online, no paper exemption needed',
      answers: { fees: { ...paper, paperReturnApplication: false } },
      amount: '1,475',
    },
    {
      path: 'AU-RRV',
      label: 'paper permission only',
      answers: { fees: paper },
      pending: 'PD-552',
    },
    {
      path: 'AU-RRV',
      label: 'paper for a former citizen',
      answers: { fees: paper, rrv: { status: 'former-citizen' } },
      amount: '1,475',
    },
    {
      path: 'AU-RRV',
      label: 'former citizen without a lodgement method answer',
      answers: {
        fees: { pacificRegionalPassport: true },
        rrv: { status: 'former-citizen' },
      },
      amount: '505',
    },
    {
      path: 'AU-RRV',
      label: 'paper with recorded Schedule exemption',
      answers: { fees: rrvExemption(true) },
      amount: '1,475',
    },
    {
      path: 'AU-RRV',
      label: 'paper with every exemption ruled out',
      answers: { fees: rrvExemption(false) },
      amount: '1,555',
    },
    {
      path: 'AU-RRV',
      label: 'paper with stale negative evidence',
      answers: { fees: rrvExemption(false, '2026-11-30') },
      pending: 'PD-552',
    },
    {
      path: 'AU-RRV',
      label: 'paper with future positive evidence',
      answers: { fees: rrvExemption(true, '2026-12-02') },
      pending: 'PD-552',
    },
    {
      path: 'AU-RRV',
      label: 'paper with an unrelated waiver answer',
      answers: { fees: paper, noFurtherStay: 'waived-general' },
      pending: 'PD-552',
    },
    {
      path: 'AU-CITIZENSHIP',
      label: 'possible reapplication exemption',
      answers: {
        fees: { citizenship },
        citizenship: { medicalBranch: 'none' },
      },
      pending: 'PD-551',
    },
    {
      path: 'AU-CITIZENSHIP',
      label: 'confirmed service exemption',
      answers: {
        fees: {
          citizenship: { ...citizenship, qualifyingPermanentForcesDays: 90 },
        },
      },
      amount: '0',
    },
    ...(
      [
        [
          'AU-186-TRT',
          'urban position',
          { ...turnover, regionalPosition: false },
          '5,540',
        ],
        [
          'AU-186-TRT',
          'regional position',
          { ...turnover, regionalPosition: true },
          '5,000',
        ],
        ['AU-186-DE', 'nomination and SAF', turnover, '5,540'],
        ['AU-186-TRT', 'missing regional status', turnover, undefined],
        ['AU-186-DE', 'missing turnover', {}, undefined],
      ] as const
    ).map(([path, label, answers, amount]) => ({
      path,
      label,
      check: 'employer' as const,
      answers: { fees: answers },
      amount,
    })),
  ];
  test.each(rows)(
    '$path $label',
    ({ path, answers, check, amount, pending }) => {
      const id =
        check === 'employer' ? 'AU-FEES-EMPLOYER' : 'AU-FEES-APPLICATION';
      const budget = feeChecks(path, {
        ...base,
        ...answers,
        pathway: path,
        simulationDate: date,
      }).find((entry) => entry.id === id)!;
      expect(budget.status).toBe(amount === undefined ? 'UNKNOWN' : 'MET');
      if (amount !== undefined)
        expect(budget.explanation).toContain('AUD ' + amount + '.');
      if (pending) expect(budget.pendingDetails).toContain(pending);
    },
  );
});
