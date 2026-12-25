import { describe, expect, test } from 'vitest';
import { evaluateCanadaFull } from '../src';
import type { ExpressAnswers, WorkPeriod } from '../src/canada-full/express';
import type {
  DocumentAnswers,
  PoliceStay,
} from '../src/canada-full/federal-documents';
import { federal, filed, person } from './canada-federal-fixture';

const simulationDate = '2026-11-23';
const skills = (n: number) => ({
  speaking: n,
  listening: n,
  reading: n,
  writing: n,
});
const language: ExpressAnswers['primary'] = {
  test: 'IELTS General Training',
  resultDate: '2025-01-05',
  levels: skills(7),
};
const job: WorkPeriod = {
  from: '2024-11-23',
  to: '2026-11-22',
  noc: '72310',
  teer: 2,
  dailyHours: [0, 6, 6, 6, 6, 6, 0],
  dutiesConfirmed: true,
  pay: 'paid',
  inCanada: true,
  canadianEmployer: true,
  authorizedTemporaryResident: true,
  fullTimeStudent: false,
  selfEmployed: false,
  independentlyQualifiedFrom: '2024-11-23',
};
const complete: ExpressAnswers = {
  profileDate: '2026-01-01',
  profileUpdated: true,
  invitation: { date: '2026-11-03', program: 'CA-EE-FSW' },
  applicationDate: simulationDate,
  qualificationsRetained: true,
  completeElectronicApplication: true,
  round: {
    date: '2026-11-03',
    cutoff: 440,
    confirmedCrs: 440,
    category: 'general',
    profileTimestamp: '2026-01-01T09:00:00Z',
    tieBreakTimestamp: '2026-01-01T09:00:00Z',
  },
  primary: language,
  education: { origin: 'Canada', level: 'masters' },
  usingForeignEducationPoints: false,
  workHistory: [job],
  primaryNoc: job.noc,
  fswSelectionWorkYears: 2,
  offer: { exists: false },
  secondary: { test: 'other' },
  adaptability: {
    spouseAccompanying: false,
    applicantStudy: true,
    applicantWork: false,
    qualifyingRelative: false,
  },
  workAuthorizedInCanada: false,
  funds: { familySize: 1, availableAtApplication: 15263, verified: true },
  intendsOutsideQuebec: true,
  tradeEmploymentRequirementsMet: true,
  certificateForTrade: true,
};
type Route = 'CA-EE-FSW' | 'CA-EE-FST' | 'CA-EE-CEC';
function rule(
  id: string,
  changes: Partial<ExpressAnswers> = {},
  route: Route = 'CA-EE-FSW',
  lang: 'en' | 'zh-CN' = 'en',
) {
  const req = {
    simulationDate,
    dateOfBirth: '1992-01-01',
    locale: lang,
    express: {
      ...complete,
      invitation: { ...complete.invitation!, program: route },
      ...changes,
    },
  };
  const pathway = evaluateCanadaFull(req).columns[0].pathways.find(
    (p) => p.id === route,
  )!;
  return pathway.checks.find((c) => c.id === 'CA-' + id)!;
}

function filedFsw(
  changes: Partial<ExpressAnswers>,
  examOn = '2026-11-04',
  filedOn: string | null = '2026-11-20',
  documents: DocumentAnswers = {},
) {
  const dateOfBirth = '1992-01-01';
  return evaluateCanadaFull({
    simulationDate,
    dateOfBirth,
    express: { ...complete, applicationDate: filedOn ?? undefined, ...changes },
    federal: {
      ...federal,
      principal: {
        ...person,
        ...documents,
        dateOfBirth,
        exam: { examOn, panelExamComplete: true, inCanada: false },
      },
      applications: {
        'CA-EE-FSW': { ...filed, filedOn: filedOn ?? undefined },
      },
    },
  }).columns[0].pathways.find((p) => p.id === 'CA-EE-FSW')!;
}

function fswPolice(stay: PoliceStay, outstandingPoliceRequest = false) {
  const date = '2026-10-01';
  return filedFsw(
    {
      invitation: { date, program: 'CA-EE-FSW' },
      round: { ...complete.round!, date },
      workHistory: [{ ...job, from: '2022-01-01', to: '2023-12-31' }],
    },
    '2026-10-10',
    '2026-10-20',
    {
      foreignStays: [stay],
      outstandingPoliceRequest,
      definitiveChecklistSatisfied: undefined,
    },
  );
}

describe('Express Entry application, ranking and evidence', () => {
  test.each([
    [true, '2026-07-01', undefined, 'NOT_MET'],
    [false, '2026-07-01', undefined, 'MET'],
    [true, '2026-07-21', undefined, 'MET'],
    [true, '2026-07-20', undefined, 'UNKNOWN'],
    [true, '2026-07-20', '2026-10-20', 'MET'],
  ] as const)(
    'R26 and FSW for Dubai: current country %s, issued %s, expiry %s',
    (currentCountry, certificateIssued, certificateExpires, expected) => {
      const path = fswPolice({
        issuer: 'dubai-police',
        from: '2024-01-01',
        until: currentCountry ? undefined : '2026-06-30',
        currentCountry,
        certificateIssued,
        certificateExpires,
      });
      expect(path.checks.find((c) => c.id === 'CA-R26')?.status).toBe(expected);
      expect(path.status).toBe(expected);
    },
  );

  test.each([
    ['explanation-uploaded', false, undefined, 'UNKNOWN'],
    ['letter-received', true, undefined, 'UNKNOWN'],
    ['letter-received', false, '2026-11-20', 'MET'],
  ] as const)(
    'R26 and FSW for Hong Kong: %s, open request %s, IRCC receipt %s',
    (stage, open, receipt, expected) => {
      const path = fswPolice(
        {
          issuer: 'hong-kong-police',
          from: '2024-01-01',
          currentCountry: true,
          missing: true,
          requestLetterStages: { 'CA-EE-FSW': stage },
          supplementReceipts: { 'CA-EE-FSW': receipt },
        },
        open,
      );
      const rule = path.checks.find((c) => c.id === 'CA-R26')!;
      expect(rule.status).toBe(expected);
      expect(path.status).toBe(expected);
      if (expected === 'UNKNOWN')
        expect(rule.pendingDetails).toContain('PD-245');
    },
  );

  test('R24 checks the overseas panel exam against the ITA and filing dates', () => {
    for (const [examOn, status] of [
      ['2026-10-01', 'UNKNOWN'],
      ['2026-11-03', 'UNKNOWN'],
      ['2026-11-04', 'MET'],
      ['2026-11-20', 'UNKNOWN'],
      ['2026-11-21', 'NOT_MET'],
    ] as const) {
      const result = filedFsw({}, examOn);
      const exam = result.checks.find((c) => c.id === 'CA-R24')!;
      expect(exam.status).toBe(status);
      expect(result.status).toBe(status);
      if (status === 'UNKNOWN') {
        expect(exam.pendingDetails).toContain('PD-244');
        expect(result.pendingDetails).toContain('PD-244');
      }
    }
    const noInvitation = filedFsw({ invitation: undefined });
    expect(noInvitation.checks.find((c) => c.id === 'CA-R24')?.status).toBe(
      'UNKNOWN',
    );
    expect(noInvitation.status).toBe('UNKNOWN');
  });
  test('R29 profile anniversary, issued program and 60-day deadline', () => {
    expect(rule('R29').status).toBe('MET');
    expect(rule('R29', { profileDate: '2025-11-03' }).status).toBe('NOT_MET');
    expect(rule('R29', { profileDate: '2025-11-04' }).status).toBe('MET');
    const invitation = { date: '2026-09-01', program: 'CA-EE-FSW' as const };
    for (const [applicationDate, expected] of [
      ['2026-09-01', 'NOT_MET'],
      ['2026-09-02', 'MET'],
      ['2026-10-31', 'MET'],
      // SRC-269e s.6 can be read as one day more than 60 (PD-724).
      ['2026-11-01', 'UNKNOWN'],
      ['2026-11-02', 'NOT_MET'],
    ] as const) {
      const checked = rule('R29', { invitation, applicationDate });
      expect(checked.status).toBe(expected);
      expect(
        checked.explanation.startsWith(
          'The application was received on the one day on which the two readings of the ministerial instructions differ, so enter the deadline shown in the invitation or your account.',
        ),
      ).toBe(expected === 'UNKNOWN');
      expect(checked.explanation).toContain('Deadline 2026-10-31.');
      expect(checked.explanation).toContain(
        'go by the deadline shown in the invitation or your account',
      );
      expect(checked.pendingDetails).toEqual(
        expected === 'UNKNOWN' ? ['PD-246', 'PD-724'] : undefined,
      );
    }
    // Another unmet condition is not hidden behind that day.
    const incomplete = rule('R29', {
      invitation,
      applicationDate: '2026-11-01',
      completeElectronicApplication: false,
    });
    expect(incomplete.status).toBe('NOT_MET');
    expect(incomplete.explanation).toMatch(/^Confirm an active, updated/);
    // The deadline in the letter settles that day.
    for (const [deadline, expected] of [
      ['2026-11-01', 'MET'],
      ['2026-10-31', 'NOT_MET'],
    ] as const) {
      const checked = rule('R29', {
        invitation: { ...invitation, deadline },
        applicationDate: '2026-11-01',
      });
      expect(checked.status).toBe(expected);
      expect(checked.explanation).toContain(`Deadline ${deadline}.`);
      expect(checked.explanation).not.toContain('one day more');
    }
    expect(rule('R29', { invitation: undefined }).pendingDetails).toContain(
      'PD-246',
    );
    expect(
      rule('R29', { invitation: complete.invitation }, 'CA-EE-CEC').status,
    ).toBe('NOT_MET');
  });
  test.each([
    ['2026-11-03', null, false, 'UNKNOWN'],
    ['2026-11-03', '2026-12-05', false, 'UNKNOWN'],
    ['2026-04-29', null, false, 'UNKNOWN'],
    ['2026-04-29', '2026-06-10', false, 'MET'],
    ['2026-04-29', '2026-06-28', false, 'MET'],
    ['2026-04-29', '2026-06-29', false, 'UNKNOWN'],
    ['2026-04-29', '2026-06-30', false, 'NOT_MET'],
    ['2026-04-29', '2026-06-10', true, 'NOT_MET'],
  ] as const)(
    'R29 and FSW: ITA %s, receipt %s, revoked %s → %s',
    (date, receipt, revoked, expected) => {
      const result = filedFsw(
        {
          invitation: { program: 'CA-EE-FSW', date, revoked },
          round: { ...complete.round!, date },
          workHistory: [{ ...job, from: '2023-01-01', to: '2025-12-31' }],
        },
        date === '2026-11-03' ? '2026-11-04' : '2026-05-08',
        receipt,
      );
      expect(result.checks.find((c) => c.id === 'CA-R29')?.status).toBe(
        expected,
      );
      expect(result.status).toBe(expected);
    },
  );
  test('R29 and FSW use the deadline in the issued letter when supplied', () => {
    for (const [receipt, expected] of [
      ['2026-06-28', 'MET'],
      ['2026-06-29', 'NOT_MET'],
    ] as const) {
      const date = '2026-04-29';
      const result = filedFsw(
        {
          invitation: { date, program: 'CA-EE-FSW', deadline: '2026-06-28' },
          round: { ...complete.round!, date },
          workHistory: [{ ...job, from: '2023-01-01', to: '2025-12-31' }],
        },
        '2026-05-08',
        receipt,
      );
      expect(result.checks.find((c) => c.id === 'CA-R29')?.status).toBe(
        expected,
      );
      expect(result.status).toBe(expected);
    }
  });
  test.each([
    ['CA-EE-FSW', 'federal', '2026-04-29', '2026-05-08', '2026-06-10'],
    ['CA-PNP', 'pnp', '2026-06-22', '2026-06-30', '2026-07-10'],
    ['CA-PNP', 'federal', '2026-06-22', '2026-06-30', '2026-07-10'],
    ['CA-PNP', 'express', '2026-06-22', '2026-06-30', '2026-07-10'],
  ] as const)(
    'R29 uses the %s receipt recorded only in %s',
    (id, source, invitedOn, examOn, filedOn) => {
      const dateOfBirth = '1992-01-01';
      const result = evaluateCanadaFull({
        simulationDate,
        dateOfBirth,
        express: {
          ...complete,
          applicationDate: source === 'express' ? filedOn : undefined,
          invitation: { date: invitedOn, program: id },
          round: { ...complete.round!, date: invitedOn },
          workHistory: [{ ...job, from: '2023-01-01', to: '2025-12-31' }],
        },
        pnp:
          id === 'CA-PNP'
            ? {
                mode: 'enhanced',
                nomination: 'valid',
                nominationIssued: '2026-06-01',
                nominationExpires: '2026-08-01',
                intendsNominatingProvince: true,
                investment: 'none',
                qualifiesUnderlyingEeProgram: true,
                electronicNominationMatchedAndAccepted: true,
                federalFiled: source === 'pnp' ? filedOn : undefined,
              }
            : undefined,
        federal: {
          ...federal,
          principal: {
            ...person,
            dateOfBirth,
            exam: { examOn, panelExamComplete: true },
          },
          applications: {
            [id]: {
              ...filed,
              filedOn: source === 'federal' ? filedOn : undefined,
            },
          },
        },
      }).columns[0].pathways.find((p) => p.id === id)!;
      expect(result.checks.find((c) => c.id === 'CA-R24')?.status).toBe('MET');
      expect(result.checks.find((c) => c.id === 'CA-R29')?.status).toBe('MET');
      if (id === 'CA-PNP')
        expect(result.checks.find((c) => c.id === 'CA-R46')?.status).toBe(
          'MET',
        );
      expect(result.status).toBe('MET');
    },
  );
  test('FSW and enhanced PNP keep their own receipts with an FSW invitation', () => {
    const fsw = 'CA-EE-FSW';
    const pnp = 'CA-PNP';
    for (const federalFiled of ['2026-07-10', undefined]) {
      const { pathways } = evaluateCanadaFull({
        simulationDate,
        dateOfBirth: '1992-01-01',
        express: {
          ...complete,
          invitation: { program: fsw, date: '2026-04-29' },
          round: { ...complete.round!, date: '2026-04-29' },
          applicationDate: '2026-05-20',
          workHistory: [{ ...job, from: '2023-01-01', to: '2025-12-31' }],
        },
        pnp: {
          mode: 'enhanced',
          nomination: 'valid',
          nominationIssued: '2026-06-01',
          nominationExpires: '2026-12-01',
          intendsNominatingProvince: true,
          investment: 'none',
          qualifiesUnderlyingEeProgram: true,
          electronicNominationMatchedAndAccepted: true,
          federalFiled,
        },
        federal: {
          ...federal,
          principal: {
            ...person,
            exam: { examOn: '2026-05-08', panelExamComplete: true },
          },
          applications: { [fsw]: { ...filed, filedOn: undefined } },
        },
      }).columns[0];
      const skilled = pathways.find((p) => p.id === fsw)!;
      expect(skilled.checks.find((c) => c.id === 'CA-R29')?.status).toBe('MET');
      expect(skilled.status).toBe('MET');
      const nominee = pathways.find((p) => p.id === pnp)!;
      expect(nominee.checks.find((c) => c.id === 'CA-R45')?.status).toBe(
        federalFiled ? 'MET' : 'UNKNOWN',
      );
      expect(nominee.checks.find((c) => c.id === 'CA-R46')?.status).toBe(
        federalFiled ? 'MET' : 'UNKNOWN',
      );
      expect(nominee.checks.find((c) => c.id === 'CA-R29')?.status).toBe(
        'NOT_MET',
      );
      expect(nominee.status).toBe('NOT_MET');
    }
  });
  test('a future federal filing date does not hide an actual receipt for this invitation', () => {
    const result = filedFsw(
      { applicationDate: '2026-11-12' },
      '2026-11-04',
      '2026-12-01',
    );
    expect(result.checks.find((c) => c.id === 'CA-R29')?.status).toBe('MET');
    expect(result.status).toBe('MET');
  });
  test('R30 contemporaneous official score, published cutoff and timestamp', () => {
    const round = complete.round!;
    expect(rule('R30').status).toBe('MET');
    expect(rule('R30', { round: { ...round, confirmedCrs: 439 } }).status).toBe(
      'NOT_MET',
    );
    expect(
      rule('R30', {
        round: { ...round, profileTimestamp: '2026-01-01T09:00:01Z' },
      }).status,
    ).toBe('NOT_MET');
    expect(
      rule('R30', { round: { ...round, tieBreakTimestamp: undefined } }).status,
    ).toBe('UNKNOWN');
    // recheck-84 risk 3: a tie is ranked only on valid UTC timestamps.
    for (const [profileTimestamp, tieBreakTimestamp, status] of [
      ['a', 'z', 'UNKNOWN'],
      ['2026-01-01T09:00:00Z', 'z', 'UNKNOWN'],
      ['2026-02-30T09:00:00Z', '2026-03-01T09:00:00Z', 'UNKNOWN'],
      ['2026-01-01 09:00:00', '2026-01-01T09:00:00Z', 'UNKNOWN'],
      ['2026-01-01T08:59:59.5Z', '2026-01-01T09:00:00Z', 'MET'],
      ['2026-01-01T09:00:00.001Z', '2026-01-01T09:00:00Z', 'NOT_MET'],
      // review127-1: +00:00 is UTC too; other offsets are not asked for.
      ['2026-01-01T09:00:00+00:00', '2026-01-01T10:00:00+00:00', 'MET'],
      ['2026-01-01T11:00:00+00:00', '2026-01-01T10:00:00+00:00', 'NOT_MET'],
      ['2026-01-01T10:00:00+00:00', '2026-01-01T10:00:00Z', 'MET'],
      ['2026-01-01T09:00:00+01:00', '2026-01-01T10:00:00Z', 'UNKNOWN'],
      // review127-1: every fractional digit counts.
      ['2026-01-01T09:00:00.0001Z', '2026-01-01T09:00:00Z', 'NOT_MET'],
      ['2026-01-01T09:00:00.0000Z', '2026-01-01T09:00:00Z', 'MET'],
      ['2026-01-01T09:00:00.12345Z', '2026-01-01T09:00:00.1235Z', 'MET'],
    ] as const)
      expect(
        rule('R30', {
          round: { ...round, profileTimestamp, tieBreakTimestamp },
        }).status,
        profileTimestamp,
      ).toBe(status);
    expect(
      rule('R30', {
        round: { ...round, date: '2026-12-01', confirmedCrs: 900 },
      }).status,
    ).toBe('UNKNOWN');
  });
  test('R31 approved versions, 2-year language and 5-year ECA boundaries, renewal', () => {
    const foreign: ExpressAnswers['education'] = {
      origin: 'foreign',
      level: 'secondary',
      appropriateEca: true,
      ecaDate: '2021-11-24',
    };
    expect(
      rule('R31', {
        education: foreign,
        primary: { ...language, resultDate: '2024-11-24' },
      }).status,
    ).toBe('MET');
    expect(
      rule('R31', { education: { ...foreign, ecaDate: '2021-11-23' } }).status,
    ).toBe('NOT_MET');
    expect(
      rule('R31', { primary: { ...language, resultDate: '2024-11-23' } })
        .status,
    ).toBe('NOT_MET');
    expect(
      rule('R31', {
        primary: { ...language, resultDate: '2026-06-01' },
        profileLanguage: language,
      }).status,
    ).toBe('MET');
    expect(
      rule('R31', { primary: { ...language, test: 'other' } }).status,
    ).toBe('NOT_MET');
  });
  test('R31 uses the result available at profile creation when the filing result is newer', () => {
    const renewed: ExpressAnswers = {
      profileDate: '2026-01-01',
      applicationDate: '2026-11-20',
      primary: { ...language, resultDate: '2026-10-15' },
    };
    const status = (profileLanguage?: ExpressAnswers['profileLanguage']) =>
      rule('R31', { ...renewed, profileLanguage }, 'CA-EE-CEC').status;
    expect(status()).toBe('UNKNOWN');
    expect(status(language)).toBe('MET');
    expect(status({ ...language, resultDate: '2024-01-01' })).toBe('NOT_MET');
  });
  test('R31 checks the old ECA at profile creation and the renewed ECA at filing', () => {
    const education = {
      origin: 'foreign',
      level: 'masters',
      appropriateEca: true,
      ecaDate: '2026-10-15',
    } as const;
    for (const [profileEducation, status] of [
      [undefined, 'UNKNOWN'],
      [{ ...education, ecaDate: '2021-11-10' }, 'MET'],
      [{ ...education, ecaDate: '2021-01-01' }, 'NOT_MET'],
    ] as const) {
      const result = filedFsw({ education, profileEducation });
      expect(result.checks.find((c) => c.id === 'CA-R31')?.status).toBe(status);
      expect(result.status).toBe(status);
    }
  });
  test.each([
    ['2026-11-20', false, false, 'MET', 'MET'],
    ['2026-11-21', false, false, 'NOT_MET', 'NOT_MET'],
    ['2026-11-20', true, false, 'NOT_MET', 'MET'],
    ['2026-11-20', false, true, 'NOT_MET', 'NOT_MET'],
    [null, false, false, 'UNKNOWN', 'UNKNOWN'],
  ] as const)(
    'R31 and R35 check the submitted reports: %s, test revoked %s, ECA revoked %s',
    (receipt, revoked, ecaRevoked, r31, r35) => {
      const result = filedFsw(
        {
          primary: { ...language, resultDate: '2024-11-21', revoked },
          education: {
            origin: 'foreign',
            level: 'masters',
            appropriateEca: true,
            ecaDate: '2021-11-21',
            ecaRevoked,
          },
        },
        '2026-11-04',
        receipt,
      );
      expect(result.checks.find((c) => c.id === 'CA-R31')?.status).toBe(r31);
      expect(result.checks.find((c) => c.id === 'CA-R35')?.status).toBe(r35);
      expect(result.status).toBe(r31);
    },
  );
  test('R32 French all four NCLC 7, unconfirmed occupational category', () => {
    const round = { ...complete.round!, category: 'french' as const };
    const french = { ...language, test: 'TEF Canada' as const };
    expect(rule('R32', { round, french }).status).toBe('MET');
    expect(
      rule('R32', {
        round,
        french: { ...french, levels: { ...skills(7), speaking: 6 } },
      }).status,
    ).toBe('NOT_MET');
    expect(
      rule('R32', { round: { ...round, category: 'occupation' } }).status,
    ).toBe('UNKNOWN');
  });
});

// SRC-833, s. 3 of each category-based round, #252 to #461: not a member of the
// class in Express Entry Instructions paragraph 2(d), the provincial nominees.
test.each([
  ['general', 'MET'],
  ['program', 'MET'],
  ['french', 'NOT_MET'],
  ['occupation', 'NOT_MET'],
  ['military', 'NOT_MET'],
  ['other', 'NOT_MET'],
] as const)(
  'R32 a provincial nominee in a %s round is %s',
  (category, status) => {
    const round = {
      ...complete.round!,
      date: '2026-11-18',
      category,
      occupationCategory: 'stem' as const,
      categoryExperience: [{ noc: '21301', months: 12 }],
      roundSpecificRequirementsMet: true,
      otherCategoryRequirementsConfirmed: true,
    };
    const french = { ...language, test: 'TEF Canada' as const };
    const on = (id: 'CA-PNP' | 'CA-EE-FSW') =>
      evaluateCanadaFull({
        simulationDate,
        express: { ...complete, french, invitation: undefined, round },
        pnp: { mode: 'enhanced' },
      })
        .columns[0].pathways.find((p) => p.id === id)!
        .checks.find((c) => c.id === 'CA-R32')!;
    expect(on('CA-PNP').status).toBe(status);
    // The same round stays open to the federal classes.
    if (category !== 'military') expect(on('CA-EE-FSW').status).toBe('MET');
  },
);

// The same s. 3 looks at the person, not the program they are invited under.
const general = [
  '普通或项目轮次无类别附加门槛',
  'General and program rounds have no category filter.',
] as const;
const nominee = [
  '已获 Express Entry 省提名的人不在类别轮次的邀请范围内。',
  'Category-based rounds leave out anyone already nominated through Express Entry.',
] as const;
const issueDate = [
  '请填写提名的签发日，以确认该轮时是否已获 Express Entry 省提名',
  'Enter the nomination’s issue date to show whether you were already nominated through Express Entry at this round',
] as const;
const expiryDate = [
  '请填写提名的签发日和到期日，以确认该轮时是否已获 Express Entry 省提名',
  'Enter the nomination’s issue and expiry dates to show whether you were already nominated through Express Entry at this round',
] as const;
const sameDay = [
  '提名签发日就是这一轮的日期，当天先后不清楚，请对照 IRCC 账户里的记录',
  'The nomination was issued on the day of this round, so which came first is not known: check your IRCC account',
] as const;
const mode = [
  '请选择提名方式：经 Express Entry 获提名的人不在类别轮次的邀请范围内。',
  'Choose the nomination type: anyone nominated through Express Entry is left out of category-based rounds.',
] as const;
const withdrawn = [
  '提名已被撤回，请对照撤回日期：该轮时仍持有 Express Entry 省提名的人不在邀请范围内。',
  'The nomination has been withdrawn, so check the date: anyone still nominated through Express Entry at this round was left out.',
] as const;
test.each([
  ['french', undefined, 'MET', general],
  // The order on the day of the round is not known.
  [
    'french',
    { nomination: 'valid', nominationIssued: '2026-11-18' },
    'UNKNOWN',
    sameDay,
  ],
  // A nomination of a type not entered counts only if it was held.
  [
    'french',
    { mode: undefined, nomination: 'valid', nominationIssued: '2026-10-01' },
    'UNKNOWN',
    mode,
  ],
  [
    'french',
    { mode: undefined, nomination: 'valid', nominationIssued: '2026-11-19' },
    'MET',
    general,
  ],
  [
    'french',
    { nomination: 'valid', nominationIssued: '2026-11-17' },
    'NOT_MET',
    nominee,
  ],
  [
    'french',
    { nomination: 'valid', nominationIssued: '2026-11-19' },
    'MET',
    general,
  ],
  ['french', { nomination: 'valid' }, 'UNKNOWN', issueDate],
  [
    'french',
    { nomination: 'expired', nominationIssued: '2026-01-10' },
    'UNKNOWN',
    expiryDate,
  ],
  ['french', { nomination: 'pending' }, 'MET', general],
  // The day it was withdrawn is not asked, so it may still have been held.
  [
    'french',
    { nomination: 'withdrawn', nominationIssued: '2026-10-01' },
    'UNKNOWN',
    withdrawn,
  ],
  [
    'french',
    { nomination: 'withdrawn', nominationIssued: '2026-11-19' },
    'MET',
    general,
  ],
  [
    'french',
    {
      nomination: 'expired',
      nominationIssued: '2026-01-10',
      nominationExpires: '2026-11-17',
    },
    'MET',
    general,
  ],
  [
    'french',
    { mode: 'base', nomination: 'valid', nominationIssued: '2026-10-01' },
    'MET',
    general,
  ],
  [
    'general',
    { nomination: 'valid', nominationIssued: '2026-10-01' },
    'MET',
    general,
  ],
] as const)(
  'R32 a federal class member in a %s round with nomination %j is %s',
  (category, pnp, status, reason) => {
    const checked = (locale: 'en' | 'zh-CN') =>
      evaluateCanadaFull({
        simulationDate,
        locale,
        express: {
          ...complete,
          french: { ...language, test: 'TEF Canada' },
          invitation: undefined,
          round: { ...complete.round!, date: '2026-11-18', category },
        },
        pnp: pnp && { mode: 'enhanced', ...pnp },
      })
        .columns[0].pathways.find((p) => p.id === 'CA-EE-FSW')!
        .checks.find((c) => c.id === 'CA-R32')!;
    expect(checked('en').status).toBe(status);
    // “What is missing” shows the first sentence only.
    const [zh, en] = reason;
    expect(checked('zh-CN').explanation.startsWith(zh)).toBe(true);
    expect(checked('en').explanation.startsWith(en)).toBe(true);
    // Without that answer the limit is still stated, once.
    expect(
      checked('en').explanation.match(
        /through Express Entry|Express Entry stream/g,
      ),
    ).toHaveLength(1);
  },
);

describe('Federal Skilled Worker', () => {
  test('R33 a calendar year, the weekly cap, continuous paid primary NOC', () => {
    const oneYear = { ...job, from: '2025-11-23' };
    expect(rule('R33', { workHistory: [oneYear] }).status).toBe('MET');
    expect(
      rule('R33', {
        workHistory: [
          {
            ...oneYear,
            from: '2025-11-24',
            dailyHours: [0, 12, 12, 12, 12, 12, 0],
          },
        ],
      }).status,
    ).toBe('NOT_MET');
    expect(
      rule('R33', {
        workHistory: [
          { ...oneYear, to: '2026-05-01' },
          { ...oneYear, from: '2026-05-03' },
        ],
      }).status,
    ).toBe('NOT_MET');
    expect(
      rule('R33', { workHistory: [{ ...oneYear, dutiesConfirmed: undefined }] })
        .status,
    ).toBe('UNKNOWN');
    expect(
      rule('R33', {
        workHistory: [{ ...oneYear, from: '2014-11-23', to: '2016-11-22' }],
      }).status,
    ).toBe('NOT_MET');
  });
  test('R34 weakest skill matters; R35 foreign equivalency needs appropriate evidence', () => {
    expect(rule('R34').status).toBe('MET');
    expect(
      rule('R34', { primary: { ...language, levels: { listening: 6 } } })
        .status,
    ).toBe('NOT_MET');
    expect(
      rule('R34', { primary: { ...language, levels: { listening: 7 } } })
        .status,
    ).toBe('UNKNOWN');
    expect(rule('R35').status).toBe('MET');
    expect(
      rule('R35', {
        education: {
          origin: 'foreign',
          level: 'threeYears',
          appropriateEca: false,
        },
      }).status,
    ).toBe('NOT_MET');
  });
  test('R36 23 education + 16 language + 11 work + 12 age + 0 offer + 5 adaptability = 67', () => {
    expect(rule('R36').status).toBe('MET');
    expect(rule('R36').explanation).toContain('67–67');
    expect(
      rule('R36', {
        education: { origin: 'Canada', level: 'multipleIncludingThreeYears' },
      }).explanation,
    ).toContain('66–66');
    expect(
      rule('R36', {
        education: { origin: 'Canada', level: 'multipleIncludingThreeYears' },
      }).status,
    ).toBe('NOT_MET');
    expect(
      rule('R36', {
        education: { origin: 'Canada', level: 'multipleIncludingThreeYears' },
        secondary: undefined,
      }).status,
    ).toBe('UNKNOWN');
  });
  test('R37 certified offer before/after the LMIA policy and optional position', () => {
    const offer: ExpressAnswers['offer'] = {
      exists: true,
      teer: 2,
      employers: 1,
      weeklyHours: 30,
      monthsAfterPr: 12,
      permanent: false,
      continuousPaidNonseasonal: true,
      eligibleEmployers: true,
      genuineAndAble: true,
      oldLmiaOrPermitRequirementsMet: false,
      policyExemptionConfirmed: true,
    };
    expect(rule('R37', { offer }).status).toBe('MET');
    expect(
      rule('R37', {
        offer,
        invitation: { date: '2026-11-02', program: 'CA-EE-FSW' },
      }).status,
    ).toBe('NOT_MET');
    expect(
      rule('R37', { offer: { ...offer, policyExemptionConfirmed: undefined } })
        .status,
    ).toBe('UNKNOWN');
    expect(rule('R37', { offer: { ...offer, weeklyHours: 29 } }).status).toBe(
      'NOT_MET',
    );
    expect(rule('R37').status).toBe('NOT_MET');
  });
  test('R38 family of eight = 40,392 + 4,112; R39 intent is independent of work location', () => {
    const funds = {
      familySize: 8,
      verified: true,
      availableAtApplication: 44504,
    };
    expect(rule('R38', { funds }).status).toBe('MET');
    expect(
      rule('R38', { funds: { ...funds, availableAtApplication: 44503 } })
        .status,
    ).toBe('NOT_MET');
    expect(
      rule('R38', {
        funds: { ...funds, atIssuance: true, availableAtIssue: 44503 },
      }).status,
    ).toBe('NOT_MET');
    // The July 7, 2025 table has no end date: it applies until IRCC updates it.
    const on = (applicationDate: string, availableAtApplication = 44504) =>
      rule('R38', {
        applicationDate,
        funds: { ...funds, availableAtApplication },
      });
    expect(on('2025-07-06')).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-248'],
    });
    for (const date of ['2025-07-07', '2026-12-31', '2027-01-01', '2028-06-30'])
      expect([on(date).status, on(date, 44503).status], date).toEqual([
        'MET',
        'NOT_MET',
      ]);
    expect(on('2027-01-01').explanation).toContain(
      'updated 2025-07-07, requires CAD 44504; a newer IRCC table',
    );
    expect(rule('R39').status).toBe('MET');
    expect(rule('R39', { intendsOutsideQuebec: false }).status).toBe('NOT_MET');
  });
});
describe('Canadian Experience Class and Federal Skilled Trades', () => {
  test('R40 qualifying Canadian work, authorized temporary status, self-employed physician and stipend rules', () => {
    const cec = (workHistory: WorkPeriod[]) =>
      rule('R40', { workHistory }, 'CA-EE-CEC').status;
    expect(cec([job])).toBe('MET');
    expect(cec([{ ...job, fullTimeStudent: true }])).toBe('NOT_MET');
    expect(cec([{ ...job, authorizedTemporaryResident: false }])).toBe(
      'NOT_MET',
    );
    expect(cec([{ ...job, inCanada: false }])).toBe('NOT_MET');
    expect(cec([{ ...job, selfEmployed: true }])).toBe('NOT_MET');
    expect(
      cec([
        { ...job, selfEmployed: true, noc: '31101', physicianException: true },
      ]),
    ).toBe('MET');
    expect(
      cec([
        {
          ...job,
          noc: '41200',
          pay: 'lecturer-stipend',
          canadianEntityPays: true,
        },
      ]),
    ).toBe('MET');
  });
  test('R41 ties across thresholds with equal credited hours after the weekly cap', () => {
    const job1 = {
      ...job,
      from: '2024-01-01',
      to: '2024-12-29',
      teer: 1 as const,
      noc: '21232',
    };
    const job2 = {
      ...job,
      from: '2024-12-30',
      to: '2025-12-28',
      dailyHours: [0, 8, 8, 8, 8, 8, 0] as WorkPeriod['dailyHours'],
    };
    const tied = (level: number) =>
      rule(
        'R41',
        {
          workHistory: [job1, job2],
          primary: { ...language, levels: skills(level) },
        },
        'CA-EE-CEC',
      );
    expect(tied(7).status).toBe('MET');
    expect(tied(6).status).toBe('UNKNOWN');
    expect(tied(6).pendingDetails).toContain('PD-249');
    expect(tied(4).status).toBe('NOT_MET');
    expect(
      rule(
        'R41',
        { workHistory: [job], primary: { ...language, levels: skills(5) } },
        'CA-EE-CEC',
      ).status,
    ).toBe('MET');
  });
  test('R42 two years / 3,120 hours in a listed trade after independent qualification', () => {
    expect(rule('R42', {}, 'CA-EE-FST').status).toBe('MET');
    expect(
      rule(
        'R42',
        { workHistory: [{ ...job, independentlyQualifiedFrom: '2024-11-24' }] },
        'CA-EE-FST',
      ).status,
    ).toBe('NOT_MET');
    expect(
      rule(
        'R42',
        { primaryNoc: '72600', workHistory: [{ ...job, noc: '72600' }] },
        'CA-EE-FST',
      ).status,
    ).toBe('NOT_MET');
    expect(
      rule(
        'R42',
        { workHistory: [{ ...job, independentlyQualifiedFrom: undefined }] },
        'CA-EE-FST',
      ).status,
    ).toBe('UNKNOWN');
  });
  test('R43 trade certificate or valid offer; R44 speaking/listening 5, reading/writing 4', () => {
    expect(rule('R43', {}, 'CA-EE-FST').status).toBe('MET');
    expect(
      rule('R43', { certificateForTrade: false }, 'CA-EE-FST').status,
    ).toBe('NOT_MET');
    const levels = { speaking: 5, listening: 5, reading: 4, writing: 4 };
    expect(
      rule('R44', { primary: { ...language, levels } }, 'CA-EE-FST').status,
    ).toBe('MET');
    expect(
      rule(
        'R44',
        { primary: { ...language, levels: { ...levels, listening: 4 } } },
        'CA-EE-FST',
      ).status,
    ).toBe('NOT_MET');
    expect(
      rule(
        'R44',
        { primary: { ...language, levels: { ...levels, writing: 3 } } },
        'CA-EE-FST',
      ).status,
    ).toBe('NOT_MET');
  });
});

describe('Class-specific education, evidence and invitation versions', () => {
  test('R31 CEC and FST require an ECA only when a foreign credential is claimed', () => {
    const expired: ExpressAnswers['education'] = {
      origin: 'foreign',
      level: 'oneYear',
      appropriateEca: true,
      ecaDate: '2021-11-23',
    };
    for (const route of ['CA-EE-CEC', 'CA-EE-FST'] as const) {
      expect(
        rule(
          'R31',
          { usingForeignEducationPoints: undefined, education: undefined },
          route,
        ).status,
      ).toBe('MET');
      expect(
        rule(
          'R31',
          { usingForeignEducationPoints: true, education: undefined },
          route,
        ).status,
      ).toBe('UNKNOWN');
      const status = (usingForeignEducationPoints?: boolean) =>
        rule('R31', { education: expired, usingForeignEducationPoints }, route)
          .status;
      expect(status()).toBe('UNKNOWN');
      expect(status(true)).toBe('NOT_MET');
      expect(status(false)).toBe('MET');
    }
  });
  test('R36 education bands for two qualifying credentials, masters, regulated entry-to-practice degree and doctorate', () => {
    // All non-education factors sum to 44 (16+11+12+5).
    const bands = {
      none: 44,
      secondary: 49,
      oneYear: 59,
      twoYears: 63,
      threeYears: 65,
      multipleIncludingThreeYears: 66,
      masters: 67,
      regulatedTeerOneEntryToPractice: 67,
      doctorate: 69,
    } as const;
    for (const level of Object.keys(bands) as Array<keyof typeof bands>) {
      const c = rule('R36', { education: { origin: 'Canada', level } });
      expect(c.explanation).toContain(bands[level] + '–' + bands[level]);
      expect(c.status).toBe(bands[level] >= 67 ? 'MET' : 'NOT_MET');
    }
  });
  test('R36 only a distinct second official language counts; spouse language needs current test evidence', () => {
    const base = {
      education: {
        origin: 'Canada' as const,
        level: 'multipleIncludingThreeYears' as const,
      },
    };
    const duplicate = { ...language, levels: skills(7) };
    expect(rule('R36', { ...base, secondary: duplicate }).status).toBe(
      'NOT_MET',
    );
    expect(
      rule('R36', { ...base, secondary: { ...duplicate, test: 'TEF Canada' } })
        .status,
    ).toBe('MET');
    const adaptability = {
      ...complete.adaptability,
      spouseAccompanying: true,
      spouseStudy: false,
      spouseWork: false,
      spouseLanguage: { ...language, levels: skills(4) },
    };
    expect(rule('R36', { ...base, adaptability }).status).toBe('MET');
    expect(
      rule('R36', {
        ...base,
        adaptability: {
          ...adaptability,
          spouseLanguage: {
            ...adaptability.spouseLanguage,
            resultDate: '2024-11-23',
          },
        },
      }).status,
    ).toBe('NOT_MET');
  });
  // SRC-833 covers the rounds through December 21, 2026. A later one held by
  // the assessment date is judged on the figures entered, with a note (PD-246).
  // The invitation period starts the day after a round, so R29 cannot be met
  // by an application received on December 23 for a round held that day.
  test.each([
    ['2026-12-21', 'MET', 'MET', false, {}],
    ['2026-12-22', 'MET', 'MET', true, {}],
    ['2026-12-23', 'NOT_MET', 'MET', true, {}],
    ['2026-12-24', 'UNKNOWN', 'UNKNOWN', false, {}],
    [
      '2026-12-22',
      'MET',
      'UNKNOWN',
      true,
      { cutoff: undefined, category: undefined },
    ],
  ] as const)(
    'on December 23 a round held on %s: R29 %s, R30 and R32 %s (note: %s, blanks: %j)',
    (date, invited, ranked, noted, blanks) => {
      const { checks } = evaluateCanadaFull({
        simulationDate: '2026-12-23',
        dateOfBirth: '1992-01-01',
        express: {
          ...complete,
          invitation: { date, program: 'CA-EE-FSW' },
          applicationDate: '2026-12-23',
          round: { ...complete.round!, date, confirmedCrs: 900, ...blanks },
        },
      }).columns[0].pathways.find((p) => p.id === 'CA-EE-FSW')!;
      for (const [id, status] of [
        ['CA-R29', invited],
        ['CA-R30', ranked],
        ['CA-R32', ranked],
      ]) {
        const check = checks.find((c) => c.id === id)!;
        expect(check.status, id).toBe(status);
        expect(
          check.explanation.includes(
            '本站核对到 2026-12-21，请对照这一轮的部长指令。',
          ),
          id,
        ).toBe(noted);
      }
    },
  );
  test('A future invitation cannot establish an exemption or qualified past work under the physician policy', () => {
    const invitation = { date: '2026-12-01', program: 'CA-EE-FSW' as const };
    expect(
      rule('R29', { invitation, applicationDate: '2026-12-05' }).status,
    ).toBe('UNKNOWN');
    const offer: ExpressAnswers['offer'] = {
      exists: true,
      teer: 1,
      employers: 1,
      weeklyHours: 30,
      permanent: true,
      continuousPaidNonseasonal: true,
      eligibleEmployers: true,
      genuineAndAble: true,
      oldLmiaOrPermitRequirementsMet: false,
      policyExemptionConfirmed: true,
    };
    expect(rule('R37', { invitation, offer }).status).toBe('UNKNOWN');
    expect(
      rule(
        'R40',
        {
          invitation,
          workHistory: [
            {
              ...job,
              noc: '31101',
              selfEmployed: true,
              physicianException: true,
            },
          ],
        },
        'CA-EE-CEC',
      ).status,
    ).toBe('UNKNOWN');
    expect(
      rule('R33', { workHistory: [{ ...job, dailyHours: undefined }] }).status,
    ).toBe('UNKNOWN');
  });
});

describe('Published EE categories under the November instructions', () => {
  const round = {
    date: '2026-11-18',
    category: 'occupation' as const,
    occupationCategory: 'researchers' as const,
    roundSpecificRequirementsMet: true,
  };
  test('R32 Canadian research needs 12 months in one listed Canadian occupation', () => {
    const check = (
      categoryExperience: NonNullable<
        ExpressAnswers['round']
      >['categoryExperience'],
    ) =>
      rule('R32', {
        invitation: undefined,
        round: { ...round, categoryExperience },
      });
    expect(check([{ noc: '41200', canadianMonths: 12 }]).status).toBe('MET');
    expect(check([{ noc: '41201', canadianMonths: 12 }]).status).toBe(
      'NOT_MET',
    );
    expect(
      check([{ noc: '41200', months: 12, canadianMonths: 11 }]).status,
    ).toBe('NOT_MET');
    expect(check([{ noc: '41200', months: 12 }]).status).toBe('UNKNOWN');
    expect(
      rule('R32', {
        invitation: undefined,
        round: {
          ...round,
          occupationCategory: 'healthcare',
          categoryExperience: [
            { noc: '31100', months: 6 },
            { noc: '31101', months: 6 },
          ],
        },
      }).status,
    ).toBe('NOT_MET');
    expect(
      rule('R32', {
        invitation: undefined,
        round: {
          ...round,
          occupationCategory: 'healthcare',
          categoryExperience: [{ noc: '31100', months: 12, canadianMonths: 0 }],
        },
      }).status,
    ).toBe('MET');
  });
  test('R32 military applicants need 10 years service, a 3-year CAF offer and a 2-year credential', () => {
    const military = {
      servingInRecognizedForeignMilitary: true,
      continuousServiceYears: 10,
      trainedNoc: '40042',
      recruitingGroupOfferNoc: '42102',
      offerYears: 3,
      continuousFullTimeOfferInCanada: true,
      completedPostsecondaryYears: 2,
      canadianCredentialOrAssessedEquivalent: true,
    };
    const testMilitary = (m: typeof military) =>
      rule('R32', {
        invitation: undefined,
        round: { ...round, category: 'military', military: m },
      });
    expect(testMilitary(military).status).toBe('MET');
    for (const missing of [
      { continuousServiceYears: 9 },
      { offerYears: 2 },
      { completedPostsecondaryYears: 1 },
      { trainedNoc: '31101' },
    ])
      expect(testMilitary({ ...military, ...missing }).status).toBe('NOT_MET');
  });
  test('A round or ITA after the assessment date stays open, whatever is entered', () => {
    const future = '2028-01-06';
    const express: ExpressAnswers = {
      ...complete,
      profileDate: '2027-12-01',
      applicationDate: future,
      invitation: { date: future, program: 'CA-EE-FSW' },
      round: {
        date: future,
        cutoff: 450,
        confirmedCrs: 550,
        category: 'general',
      },
    };
    const result = evaluateCanadaFull({
      simulationDate: '2028-01-05',
      express,
    }).columns[0].pathways.find((p) => p.id === 'CA-EE-FSW')!;
    for (const id of ['CA-R29', 'CA-R30', 'CA-R32'])
      expect(result.checks.find((c) => c.id === id)?.status).toBe('UNKNOWN');
  });
});

test('FSW s80 can use discontinuous experience in different NOCs, with overlapping full-time jobs capped once', () => {
  const first = { ...job, from: '2023-01-01', to: '2023-12-31' };
  const second = { ...job, from: '2025-01-01', to: '2025-12-31', noc: '21232' };
  const check = (workHistory: WorkPeriod[]) =>
    rule('R36', { fswSelectionWorkYears: undefined, workHistory });
  expect(check([first, second]).explanation).toContain('67–67');
  expect(check([first, { ...first, noc: '21232' }]).explanation).toContain(
    '65–65',
  );
  expect(
    check([first, { ...second, dutiesConfirmed: undefined }]).explanation,
  ).toContain('65–67');
});
