import type { Parameter, SourceRef } from '../types';

// Portugal pilot (phase 19, task 71): the nationality law (Lei 37/81) as
// amended by Lei Orgânica 1/2026 (SRC-120) and its earlier text (SRC-121),
// and the foreigners law (Lei 23/2007, SRC-123) with its regulation
// (SRC-124, SRC-125).
const LEI_62_2026 =
  'https://files.diariodarepublica.pt/1s/2026/09/17600/0006000111.pdf';

const AIMA_RESIDENCE_RIGHT: SourceRef = {
  srcId: 'SRC-126',
  locator: 'Esclarecimento: Direito de Residência',
  url: 'https://aima.gov.pt/pt/noticias/direito-de-residencia',
};

export const portugalFamilyRefugeeSource: SourceRef = {
  srcId: 'SRC-688',
  locator: 'Lei 18/2022, annex: Lei 23/2007 art. 98(3), p79; art. 101(2), p81',
  url: 'https://files.diariodarepublica.pt/1s/2022/08/16400/0000200137.pdf',
};

// AIMA's certificate of the years of residence: requested only on its online
// platform, which opens only from within Portugal.
export const portugalTimeCertificateSources: SourceRef[] = [
  {
    srcId: 'SRC-858',
    locator: 'Pedidos exclusivamente online, sem apresentação presencial',
  },
  {
    srcId: 'SRC-858',
    locator: 'certidao.aima.gov.pt',
    url: 'https://certidao.aima.gov.pt/',
  },
];

export const portugal2026_11 = {
  asOf: '2026-11-22',
  values: {
    // Naturalisation: years of legal residence by nationality.
    nationalityYears: {
      value: { cplp: 7, eu: 7, eea: 10, other: 10, stateless: 4 },
      sources: [
        { srcId: 'SRC-120', locator: 'art. 6 n.º 1 b) (p2), n.º 3 (p3)' },
      ],
    },
    // The counted periods must fall within this many years.
    nationalityIntervalYears: {
      value: { cplp: 9, eu: 9, eea: 12, other: 12, stateless: 6 },
      sources: [{ srcId: 'SRC-120', locator: 'art. 15 n.º 3 (p5)' }],
    },
    // Applications pending on this date keep the earlier text of the law.
    lawInForce: {
      value: '2026-05-19',
      sources: [
        { srcId: 'SRC-120', locator: 'LO 1/2026 art. 7 n.º 2, art. 8 (p7)' },
      ],
    },
    // The earlier text (LO 1/2024) applies to applications made from this
    // date until the current law came into force.
    oldTextFrom: {
      value: '2024-04-01',
      sources: [
        { srcId: 'SRC-121', locator: 'LO 1/2024 art. 9 (p5)' },
        { srcId: 'SRC-122', locator: 'fundamentação D.5' },
      ],
    },
    // Earlier text (LO 1/2024): years, counted from the residence
    // application, within this interval.
    oldNationalityYears: {
      value: 5,
      sources: [{ srcId: 'SRC-121', locator: 'art. 6 n.º 1 b) (p8)' }],
    },
    oldIntervalYears: {
      value: 15,
      sources: [{ srcId: 'SRC-121', locator: 'art. 15 n.º 3–4 (p13)' }],
    },
    // Permanent residence (art. 80): years holding temporary residence.
    permanentYears: {
      value: 5,
      sources: [{ srcId: 'SRC-123', locator: 'art. 80 n.º 1 a) (p67)' }],
    },
    // After higher education or research, a permit to look for work or start
    // a business lasts this many years at most. It is renewed only once the
    // holder is in work.
    jobSearchYears: {
      value: 1,
      sources: [
        { srcId: 'SRC-123', locator: 'art. 122 n.º 1 p) (p93)' },
        { srcId: 'SRC-471', locator: 'DR 84/2007 art. 63 n.º 15 (p23)' },
      ],
    },
    // A temporary permit may be cancelled after an absence of this many
    // months in a row, or this many in all, while it is valid...
    temporaryAbsenceMonths: {
      value: 6,
      sources: [
        { srcId: 'SRC-123', locator: 'art. 85 n.º 2 a) (p69)' },
        {
          srcId: 'SRC-123',
          locator: 'Lei 62/2026 art. 4 (art. 85, p8)',
          url: LEI_62_2026,
        },
      ],
    },
    temporaryAbsenceTotalMonths: {
      value: 8,
      sources: [{ srcId: 'SRC-123', locator: 'art. 85 n.º 2 a) (p69)' }],
    },
    // How many years a student's permit lasts at most, new or renewed: at a
    // secondary school, and in higher education...
    secondaryStudyPermitYears: {
      value: 1,
      sources: [{ srcId: 'SRC-123', locator: 'art. 92 n.º 2 (p76)' }],
    },
    higherStudyPermitYears: {
      value: 3,
      sources: [{ srcId: 'SRC-123', locator: 'art. 91 n.º 2 (p73)' }],
    },
    // ...and one for international protection: under subsidiary protection, and
    // a refugee's.
    subsidiaryProtectionPermitYears: {
      value: 3,
      sources: [
        { srcId: 'SRC-690', locator: 'Lei 27/2008 art. 67 n.º 2 (p29)' },
      ],
    },
    refugeePermitYears: {
      value: 5,
      sources: [
        { srcId: 'SRC-690', locator: 'Lei 27/2008 art. 67 n.º 1 (p29)' },
      ],
    },
    // A permanent one may be after this many months in a row, or this many
    // within any period of this many years.
    permanentAbsenceMonths: {
      value: 24,
      sources: [{ srcId: 'SRC-123', locator: 'art. 85 n.º 2 b) (p69)' }],
    },
    permanentAbsenceTotalMonths: {
      value: 30,
      sources: [{ srcId: 'SRC-123', locator: 'art. 85 n.º 2 b) (p69)' }],
    },
    permanentAbsenceWindowYears: {
      value: 3,
      sources: [{ srcId: 'SRC-123', locator: 'art. 85 n.º 2 b) (p69)' }],
    },
    // EU long-term residence (art. 126): years immediately before applying,
    // with each absence under this many months...
    longTermYears: {
      value: 5,
      sources: [{ srcId: 'SRC-123', locator: 'art. 126 n.º 1 a) (p101)' }],
    },
    longTermSingleAbsenceMonths: {
      value: 6,
      sources: [{ srcId: 'SRC-123', locator: 'art. 126 n.º 4 (p101)' }],
    },
    // ...and no more than this many months in all.
    longTermTotalAbsenceMonths: {
      value: 10,
      sources: [{ srcId: 'SRC-123', locator: 'art. 126 n.º 4 (p101)' }],
    },
    // EU long-term resident status is lost after this many months in a row
    // outside the EU, or this many years in a row outside Portugal.
    longTermLossEuMonths: {
      value: 12,
      sources: [{ srcId: 'SRC-123', locator: 'art. 131 n.º 1 c) (p103)' }],
    },
    longTermLossYears: {
      value: 6,
      sources: [{ srcId: 'SRC-123', locator: 'art. 131 n.º 1 e) (p103)' }],
    },
    // Golden visa (ARI, art. 90-A): each renewal lasts this many years.
    goldenVisaRenewalYears: {
      value: 2,
      sources: [{ srcId: 'SRC-123', locator: 'art. 90-A n.º 2 (p72)' }],
    },
    // The investment is kept for this many years from the grant.
    goldenVisaInvestmentYears: {
      value: 5,
      sources: [
        { srcId: 'SRC-123', locator: 'art. 3 n.º 1 d) (p27)' },
        { srcId: 'SRC-124', locator: 'art. 65-B (p3)' },
      ],
    },
    // Minimum stays for renewal: this many days in the first year, then
    // this many days in each following period of two years.
    goldenVisaFirstPeriodYears: {
      value: 1,
      sources: [{ srcId: 'SRC-124', locator: 'art. 65-C a) (p3)' }],
    },
    goldenVisaFirstPeriodDays: {
      value: 7,
      sources: [{ srcId: 'SRC-124', locator: 'art. 65-C a) (p3)' }],
    },
    goldenVisaLaterPeriodYears: {
      value: 2,
      sources: [{ srcId: 'SRC-124', locator: 'art. 65-C b) (p3)' }],
    },
    goldenVisaLaterPeriodDays: {
      value: 14,
      sources: [
        { srcId: 'SRC-124', locator: 'art. 65-C b) (p3)' },
        // Cross-check only, not archived (SRC-126 notes).
        {
          srcId: 'SRC-126',
          locator: 'Perguntas frequentes ARI, n.º 24',
          url: 'https://aima.gov.pt/pt/a-aima/perguntas-frequentes-faqs/autorizacao-de-residencia-para-investimento-ari',
        },
      ],
    },
    // The right of residence lasts this many months after a temporary
    // residence card expires.
    residenceRightMonths: {
      value: 6,
      sources: [
        AIMA_RESIDENCE_RIGHT,
        {
          srcId: 'SRC-125',
          locator: 'Decreto Regulamentar 84/2007 art. 63.º n.º 14',
        },
      ],
    },
    // For cards that ended in DL 85-B/2025's range (expiredPermitRenewal) it
    // lasts until this date instead: six months after the decree's extension.
    residenceRightExtendedUntil: {
      value: '2026-04-15',
      sources: [
        AIMA_RESIDENCE_RIGHT,
        { srcId: 'SRC-546', locator: 'DL 85-B/2025 art. 2(1), p2' },
      ],
    },
    // Titles for temporary protection with an earlier date on them are valid
    // until this one (PD-755)...
    temporaryProtectionUntil: {
      value: '2027-03-04',
      sources: [
        { srcId: 'SRC-874', locator: 'RCM 53-A/2026 n.º 1 (p1)' },
        {
          srcId: 'SRC-873',
          locator: 'Lei 20-A/2025 art. 2 (Lei 67/2003 art. 7 n.º 2), p1',
          url: 'https://files.diariodarepublica.pt/1s/2025/02/04001/0000200002.pdf',
        },
        {
          srcId: 'SRC-542',
          locator: 'Decisión 2025/1460 art. 1 (p2)',
          url: 'https://www.boe.es/doue/2025/1460/L00001-00003.pdf',
        },
      ],
    },
    // ...and the EU has extended temporary protection to this one, which
    // Portugal has yet to apply to the titles.
    temporaryProtectionEuUntil: {
      value: '2028-03-04',
      sources: [
        {
          srcId: 'SRC-542',
          locator: 'Decisión 2026/1912 arts. 1, 3 (pp4–5)',
          url: 'https://www.boe.es/doue/2026/1912/L00001-00005.pdf',
        },
      ],
    },
    // Visas that ended from the start of that range on were accepted until
    // this date; DL 85-B/2025 extends residence permits alone.
    visaAcceptedUntil: {
      value: '2025-06-30',
      sources: [
        {
          srcId: 'SRC-853',
          locator: 'DL 41-A/2024 art. 2 (DL 10-A/2020 art. 16(8)), p2',
          url: 'https://files.diariodarepublica.pt/1s/2024/06/12401/0000200007.pdf',
        },
        { srcId: 'SRC-848', locator: 'Títulos de Residência, pergunta 1, p1' },
      ],
    },
    // Renewal: apply no later than this many days before expiry...
    renewalDeadlineDays: {
      value: 30,
      sources: [
        { srcId: 'SRC-123', locator: 'art. 78 n.º 1 (p66)' },
        {
          srcId: 'SRC-123',
          locator: 'Lei 62/2026 art. 4 (art. 78, p7)',
          url: LEI_62_2026,
        },
      ],
    },
    // ...and from this many days before it (regulation art. 63 n.º 16, added
    // by DR 9/2018 art. 2, SRC-472; consolidated text SRC-125; PD-149).
    renewalWindowDays: {
      value: 90,
      sources: [
        {
          srcId: 'SRC-472',
          locator: 'DR 9/2018 art. 2 (DR 84/2007 art. 63.º n.º 16, p6)',
          url: 'https://files.diariodarepublica.pt/1s/2018/09/17500/0471804757.pdf',
        },
        {
          srcId: 'SRC-125',
          locator: 'Decreto Regulamentar 84/2007 art. 63.º n.º 16',
        },
      ],
    },
    // From this date AIMA renews golden visas on its portal alone, those that
    // had ended too (PD-149).
    goldenVisaPortalFrom: {
      value: '2026-02-16',
      sources: [
        {
          srcId: 'SRC-878',
          locator: 'Portal de Renovações: AIMA disponibiliza renovação de ARI',
        },
        { srcId: 'SRC-481', locator: 'FAQ 21' },
      ],
    },
  },
} satisfies {
  asOf: string;
  values: Record<string, Parameter<number | string | Record<string, number>>>;
};

// Task 92 snapshots. Keep the time-only parameter set and its policy date intact.
function input<T>(
  value: T,
  srcId: string,
  locator: string,
  url?: string,
): Parameter<T> {
  const source: SourceRef = { srcId, locator };
  if (url) source.url = url;
  return { value, sources: [source] };
}

const nationality = 'SRC-120';
const formerNationality = 'SRC-121';
const nationalityRegulation = 'SRC-820';
const foreigners = 'SRC-123';
const freeMovement = 'SRC-478';
const feeTable = 'SRC-476';
const moreHousing =
  'https://files.diariodarepublica.pt/1s/2023/10/19400/0000200050.pdf';
const civilCode =
  'https://files.diariodarepublica.pt/1s/1977/11/27301/00010050.pdf';

export const portugalFull2026_11 = {
  asOf: '2026-12-29',
  values: {
    adulthood: input(
      18,
      'SRC-487',
      'DL 496/1977 art. 1 (Código Civil art. 130)',
      civilCode,
    ),
    emancipationReform: input('2025-04-02', 'SRC-487', 'Lei 39/2025 arts. 6–8'),
    nationalityPrisonYears: input(
      3,
      nationality,
      'Lei 37/81 art. 6(1)(f), (14)–(16), pp2–4',
    ),
    oldNationalityPrisonYears: input(
      3,
      formerNationality,
      'Lei 37/81 arts. 6(1)(d), 9(1)(b), pp8, 10',
    ),
    // Prison terms over this, alone or together, suspend the procedure for
    // the years below from the final judgment.
    oldSuspensionPrisonYears: input(
      1,
      formerNationality,
      'Lei 37/81 art. 13(1), p12',
    ),
    oldSuspensionYears: input(
      5,
      formerNationality,
      'Lei 37/81 art. 13(1), p12',
    ),
    basicPortuguese: input(
      'A2',
      'SRC-480',
      'Portaria 183/2020 art. 9, as amended by Portaria 184/2022',
    ),
    oldPortugueseEvidence: input(
      { schoolYears: 2, dualCertificateHours: 100, accommodatedAge: 60 },
      'SRC-470',
      'RNP art. 25(2), (5)–(9)',
    ),
    adultNationalityFee: input(
      { from: '2012-10-01', eur: 250 },
      'SRC-488',
      'arts. 2, 19 (RERN art. 18(2.2.1))',
    ),
    statelessNationalityFee: input(
      0,
      nationality,
      'Lei 37/81 art. 6(3), (12), p3',
    ),
    // Lei 47/2026: AIMA recognises stateless status from this date.
    statelessProcedureFrom: input(
      '2026-09-01',
      'SRC-545',
      'Lei 47/2026 arts. 3–4, 13, 21, pp1, 5, 7',
    ),
    // DL 234/2026 amends the nationality regulation (RNP) from this date.
    // Applications still under the earlier law keep the earlier regulation.
    nationalityRegulationFrom: input(
      '2027-01-01',
      nationalityRegulation,
      'DL 234/2026 arts. 10–12, pp34–35',
    ),
    // Time to prove Portuguese once the registry finds the presumption fails.
    languageProofNoticeDays: input(
      30,
      nationalityRegulation,
      'RNP art. 25(11)–(14), p11',
    ),
    // Means are assessed over this many months before filing.
    nationalityMeansMonths: input(
      12,
      nationalityRegulation,
      'RNP art. 25-C(4), (9), pp25–26',
    ),
    // A procedure at a standstill for longer than this for a reason
    // attributable to the applicant is declared abandoned (deserto).
    nationalityInactivityMonths: input(
      3,
      nationalityRegulation,
      'RNP arts. 27-B(1) (p27), 32(11) (p16)',
    ),
    // Stateless minors answer for crime and security from this age (RNP art.
    // 20-A(2)).
    criminalResponsibilityAge: input(16, 'SRC-860', 'Código Penal art. 19'),
    cipleFee: input(
      100,
      'SRC-482',
      'Detalhes do Exame, price observed 2026-12-21',
    ),
    panFees: input(
      { from: '2014-10-23', registration: 65, inspection: 20, review: 25 },
      'SRC-489',
      'n.os 1–5',
    ),
    householdWeights: input(
      { firstAdult: 1, otherAdult: 0.5, dependant: 0.3 },
      'SRC-473',
      'Portaria 1563/2007 art. 2',
    ),
    residenceMeansMonths: input(
      12,
      'SRC-473',
      'Portaria 1563/2007 arts. 8, 11',
    ),
    purposeMeans: input(
      { ordinaryMonths: 12, housingFactor: 0.5, housingAndMealsFactor: 0.1 },
      'SRC-473',
      'Portaria 1563/2007 arts. 5(1)–(6), 7; reductions apply to the specified categories',
    ),
    incomeEvidenceMonths: input(
      { employee: 3, serviceContract: 6 },
      'SRC-475',
      'Forma de comprovar',
    ),
    minimumWage2026: input(
      { mainland: 920, from: '2026-01-01', until: '2027-01-01' },
      'SRC-474',
      'DL 139/2025 arts. 2–3, 7',
    ),
    madeiraMinimumWage: input(
      980,
      'SRC-474',
      'DLR 1/2026/M arts. 2, 4',
      'https://files.diariodarepublica.pt/1s/2026/02/02300/0001400015.pdf',
    ),
    azoresMinimumWage: input(
      966,
      'SRC-474',
      'Resolução 26/2026, regional comparison, p64',
      'https://files.diariodarepublica.pt/gratuitos/1s/2026/07/14600.pdf',
    ),
    employeeSocialSecurityRate: input(
      0.11,
      'SRC-474',
      'Lei 110/2009 annex art. 53, gazette PDF p12',
      'https://files.diariodarepublica.pt/gratuitos/1s/2009/09/18000.pdf',
    ),
    // A temporary permit lasts two years from issue and is renewed for three
    // years at a time (Lei 18/2022 republication; later amendments keep n.º 1).
    temporaryPermitYears: input(2, foreigners, 'Lei 23/2007 art. 75(1), p65'),
    temporaryRenewalYears: input(3, foreigners, 'Lei 23/2007 art. 75(1), p65'),
    permanentCrimeWindowYears: input(
      5,
      foreigners,
      'Lei 23/2007 art. 80(1)(b), p67',
    ),
    permanentPrisonYears: input(
      1,
      foreigners,
      'Lei 23/2007 art. 80(1)(b), p67',
    ),
    renewalReceiptDays: input(60, foreigners, 'Lei 23/2007 art. 78(7), p67'),
    // AIMA announced on this date that a residence card stays valid in Portugal
    // while its renewal is being processed. It cites no article (PD-433).
    pendingRenewalCardFrom: input(
      '2026-12-18',
      'SRC-845',
      'Título de residência digital',
    ),
    // AIMA's notice that its certificate of the time of residence can only be
    // requested online.
    timeCertificateOnlineFrom: {
      value: '2026-12-22',
      sources: portugalTimeCertificateSources,
    },
    // DL 85-B/2025: permits that ended in this range were accepted until
    // acceptedUntil; afterwards with an AIMA renewal payment proof valid for
    // proofDays from issue. In force from the given date.
    expiredPermitRenewal: input(
      {
        from: '2025-07-01',
        expiredFrom: '2020-02-22',
        expiredUntil: '2025-06-30',
        acceptedUntil: '2025-10-15',
        proofDays: 180,
      },
      'SRC-546',
      'DL 85-B/2025 arts. 2(1)–(2), 3, p2',
    ),
    // AIMA announced on this date where to renew ordinary permits that have
    // ended, by the date on them (PD-149).
    endedPermitRenewalAnnounced: {
      value: '2025-09-26',
      sources: [
        {
          srcId: 'SRC-878',
          locator:
            'Autorização de Residência expirada entre 22 de fevereiro de 2020 e 30 de junho de 2025',
        },
        {
          srcId: 'SRC-878',
          locator:
            'Autorizações de Residência válidas até 15 de outubro de 2025',
        },
      ],
    },
    // Lei 61/2025: renewal procedures for family reunification started from
    // this date need the art. 101 integration conditions.
    familyRenewalIntegrationFrom: input(
      '2025-10-23',
      foreigners,
      'Lei 61/2025 art. 2 (Lei 23/2007 art. 101(1), (3)–(5)), p5; arts. 8–9, p9',
      'https://files.diariodarepublica.pt/1s/2025/10/20400/0000900017.pdf',
    ),
    renewalReleaseDays: input(30, foreigners, 'Lei 23/2007 art. 79(2), p67'),
    renewalPrisonYears: input(1, foreigners, 'Lei 23/2007 art. 78(2)(d), p66'),
    ariPunishableYears: input(1, foreigners, 'Lei 23/2007 art. 77(1)(g), p66'),
    generalRefusal: input(
      { prisonYears: 1, repeatedSentences: 2 },
      'SRC-491',
      'Lei 53/2023 art. 2 (Lei 23/2007 art. 81(3), p10)',
    ),
    blueCard: {
      value: {
        from: '2023-10-29',
        euYears: 5,
        portugalYears: 2,
        singleAbsenceMonths: 12,
        totalAbsenceMonths: 18,
        lossEuMonths: 24,
      },
      sources: [
        {
          srcId: 'SRC-491',
          locator:
            'Lei 53/2023 arts. 2, 10, gazette p24 (Lei 23/2007 arts. 121-I, 121-J)',
        },
        {
          srcId: foreigners,
          locator: 'Lei 23/2007 art. 121-I(2)–(3), (5), pp91–92',
        },
      ],
    },
    longTermRecoveryDecisionMonths: input(
      3,
      foreigners,
      'Lei 23/2007 art. 131(4)–(5), p103',
    ),
    ariEntryDays: input(90, foreigners, 'Lei 23/2007 art. 90-A(1)(b)–(c), p72'),
    ariDocumentAge: input(
      { otherCountryYears: 1, criminalMonths: 3, complianceDays: 45 },
      'SRC-126',
      'ARI · Documentos e requisitos gerais',
    ),
    ariJobs: input(10, foreigners, 'Lei 23/2007 art. 3(1)(d)(ii), p27'),
    ariResearchEur: input(
      500_000,
      foreigners,
      'Lei 23/2007 art. 3(1)(d)(v), p27',
    ),
    ariCultureEur: input(
      250_000,
      foreigners,
      'Lei 23/2007 art. 3(1)(d)(vi), p27',
    ),
    ariFund: input(
      { eur: 500_000, maturityYears: 5, portugalShare: 0.6 },
      foreigners,
      'Lei 56/2023 art. 44 (Lei 23/2007 art. 3(1)(d)(vii))',
      moreHousing,
    ),
    ariCompany: input(
      { eur: 500_000, permanentJobs: 5, maintainedJobs: 10, jobYears: 3 },
      foreigners,
      'Lei 56/2023 art. 44 (Lei 23/2007 art. 3(1)(d)(viii))',
      moreHousing,
    ),
    ariLowDensity: input(
      { reduction: 0.2, peoplePerKm2: 100, gdpShare: 0.75 },
      foreigners,
      'Lei 56/2023 art. 44 (Lei 23/2007 art. 3(2)–(3))',
      moreHousing,
    ),
    ariInvestmentReform: input(
      '2023-10-07',
      foreigners,
      'Lei 56/2023 arts. 42–44, 55',
      moreHousing,
    ),
    // The State Budget for 2027 (Decreto da Assembleia da República n.º
    // 124/XVII) changes these options for applications filed after the date
    // below. Parliament has passed it and the President has announced signing
    // it, but it is not law until it is published in the gazette, which it was
    // not by gazetteCheckedOn (PD-584). The jobs and company options, the
    // culture and fund amounts and the low-density reduction stay as above;
    // that reduction does not cover the new social facilities option.
    ariApprovedReform: {
      value: {
        approvedOn: '2026-11-24',
        signingAnnouncedOn: '2026-12-23',
        gazetteCheckedOn: '2026-12-26',
        filedAfter: '2027-05-01',
        researchEur: 250_000,
        fundPortugalShare: 0.7,
        socialFacilitiesEur: 250_000,
      },
      sources: [
        {
          srcId: 'SRC-844',
          locator:
            'Decreto da AR 124/XVII art. 354 (Lei 23/2007 art. 3(1)(d)(v)–(vii), (ix)), p. 147',
          url: 'https://debates.parlamento.pt/catalogo/r3/dar/s2a/17/02/043/2026-12-11/147',
        },
        {
          srcId: 'SRC-844',
          locator: 'Decreto da AR 124/XVII art. 383, p. 164',
          url: 'https://debates.parlamento.pt/catalogo/r3/dar/s2a/17/02/043/2026-12-11/164',
        },
        { srcId: 'SRC-857', locator: 'first paragraph' },
      ],
    },
    ariHistoricalInvestment: input(
      {
        capitalEur: 1_500_000,
        propertyEur: 500_000,
        renovationEur: 350_000,
        buildingYears: 30,
      },
      foreigners,
      'Lei 18/2022 annex art. 3(1)(d)(i), (iii), (iv), p27',
    ),
    freeMovementDescendantAge: input(
      21,
      freeMovement,
      'Lei 37/2006 art. 2(e)(iii), p5717',
    ),
    freeMovementYears: input(
      5,
      freeMovement,
      'Lei 37/2006 arts. 10(1)–(2), 13, pp5719–5720',
    ),
    freeMovementAbsence: input(
      {
        ordinaryMonths: 6,
        ordinaryWindowYears: 1,
        justifiedMonths: 12,
        maxJustifiedAbsences: 1,
        lossYears: 2,
      },
      freeMovement,
      'Lei 37/2006 art. 10(4)–(5), p5719',
    ),
    freeMovementFamilyCardAbsenceMonths: input(
      30,
      freeMovement,
      'Lei 37/2006 art. 17(4), p5721',
    ),
    freeMovementRegistration: input(
      { initialMonths: 3, registrationDays: 30 },
      freeMovement,
      'Lei 37/2006 arts. 6, 14(1), 15(1)–(2), pp5718–5720',
    ),
    workerEarlyResidence: input(
      {
        workMonths: 12,
        retirementResidenceYears: 3,
        disabilityResidenceYears: 2,
        crossBorderYears: 3,
        selfEmployedAge: 60,
      },
      freeMovement,
      'Lei 37/2006 art. 11(1), (4)–(6), pp5719–5720',
    ),
    workerFamilyResidenceYears: input(
      2,
      freeMovement,
      'Lei 37/2006 art. 12(2)(a), p5720',
    ),
    freeMovementProtectionYears: input(
      10,
      freeMovement,
      'Lei 37/2006 art. 24(3), p5722',
    ),
    relationshipYears: input(3, nationality, 'Lei 37/81 art. 3(1), (3), p9'),
    partnerStatementMonths: input(3, 'SRC-470', 'RNP art. 14(4), p32'),
    oppositionYears: input(
      { relationship: 6, period: 2 },
      nationality,
      'Lei 37/81 arts. 9(2), 10(1), p12',
    ),
    oldOppositionYears: input(
      { relationship: 6, period: 1 },
      formerNationality,
      'Lei 37/81 arts. 9(2)–(3), 10(1), pp9–10',
    ),
    aimaFeeDates: input(
      { from: '2026-03-01', until: '2027-03-01' },
      'SRC-477',
      'Portaria 307/2023 art. 3 and SRC-476 effective-date notice',
    ),
    // Each named fee contains the exact published left and right columns.
    aimaOrdinaryFees: input(
      {
        analysis: [133, 99.8],
        permanent: [351.1, 263.4],
        replace: [61.9, 46.3],
        renew: [114.3, 85.8],
      },
      feeTable,
      'III.1(a), (c), (e), (f), p2',
    ),
    aimaBlueFees: input(
      { analysis: [169.2, 126.9], renew: [160.5, 120.4] },
      feeTable,
      'III.2(a)–(b), p2',
    ),
    aimaLongTermFees: input(
      { analysis: [169.2, 126.9], card: [160.5, 120.4], protected: 0 },
      feeTable,
      'VI.1(a)–(f), p4',
    ),
    aimaInvestmentFees: input(
      {
        analysis: [842.8, 632.1],
        grant: [8418.9, 6314.2],
        renew: [4210.3, 3157.8],
        permanent: [11786.7, 8840],
        replace: [5894.1, 4420.7],
      },
      feeTable,
      'III.3(a)–(e), (i), pp2–3',
    ),
    aimaFeeReductions: input(
      { eligibleDigital: 0.25, assistedInPerson: 0.1 },
      feeTable,
      'XIV · Reduções de taxas',
    ),
    freeMovementFees: input(
      {
        from: '2024-02-21',
        age: 25,
        infantAge: 1,
        olderDigital: 15,
        olderInPerson: 18,
        youngerDigital: 12.5,
        youngerInPerson: 15,
        infantInPerson: 0,
        urgentOlder: 53,
        urgentYounger: 50,
        addressOnly: 3,
      },
      'SRC-479',
      'Portaria 13/2024 art. 2 and Declaração de Retificação 32/2024',
    ),
  },
};
