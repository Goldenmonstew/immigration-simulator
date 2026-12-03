import { japanRevocation2027_04 } from './japan-revocation-2027-04';

const table = '別表第一の四「家族滞在」下欄';
const studentCourseTable = '本則の表「家族滞在」、「留学」第1号イ・ロ・ハ';

export const japanFamilyStay2027_04 = {
  asOf: '2026-12-01',
  effectiveFrom: japanRevocation2027_04.values.effectiveFrom,
  simultaneousCoeSource: {
    srcId: 'SRC-673',
    locator: '第2節「家族滞在（扶養者の在留カード番号等）」、印刷p2（PDF p3）',
  },
  oldInternChangeSource: {
    srcId: 'SRC-672',
    locator: '附則第8条第2項第1号（旧入管法第20条第2項の在留資格変更）',
  },
  studentSponsor: {
    jointCourseDecisionSource: {
      srcId: 'SRC-760',
      locator: `${studentCourseTable}、令和7年法務省令第45号附則第1条・第5条・第6条`,
    },
    versionedCourseOptions: [
      'otherEducationInstitution',
      'otherExcludedEducationInstitution',
    ],
    // Group e-Gov revisions by changes to the Dependent and Student provisions.
    versions: [
      {
        from: '2026-04-01',
        historical: false,
        source: {
          srcId: 'SRC-742',
          locator: `${studentCourseTable}、令和8年法務省令第12号附則`,
        },
      },
      {
        from: '2024-04-26',
        historical: false,
        source: {
          srcId: 'SRC-741',
          locator: `${studentCourseTable}、令和6年法務省令第33号附則第1条`,
        },
      },
      {
        from: '2016-07-22',
        historical: true,
        source: { srcId: 'SRC-724', locator: studentCourseTable },
      },
    ],
    historical: {
      institutions: [
        'historicalJapaneseCourseInScope',
        'historicalJapaneseCourseOutOfScope',
      ],
      excludedForEntry: [
        'otherExcludedEducationInstitution',
        'historicalJapaneseCourseOutOfScope',
      ],
      // The last unchanged revision in this group remains a more recent citation.
      sourceUpdate: {
        from: '2023-08-01',
        source: { srcId: 'SRC-725', locator: studentCourseTable },
      },
    },
    value: {
      status: 'familyStayStudent',
      institutions: [
        'japaneseLanguageInstitution',
        'otherEducationInstitution',
        'otherExcludedEducationInstitution',
      ],
      excludedForEntry: [
        'japaneseLanguageInstitution',
        'otherExcludedEducationInstitution',
      ],
    },
    sources: [
      {
        srcId: 'SRC-706',
        locator: 'Q41（日本語教育機関の留学生による家族の呼び寄せ）',
      },
      {
        srcId: 'SRC-452',
        locator:
          '本則の表「家族滞在」、「留学」第1号イ・ロ・ハ、令和6年法務省令第33号附則第1条・第3条・第4条',
      },
    ],
  },
  sponsorScope: {
    value: {
      qualifyingOptions: [
        'transfer',
        'specifiedSkilled2',
        'familyStayOtherQualified',
      ],
      excludedBefore: [
        'specifiedSkilled1',
        'technicalIntern1',
        'technicalIntern2or3',
      ],
      // Supplementary Article 8 preserves transitional Technical Intern Training.
      excludedFrom: [
        'transfer2',
        'specifiedSkilled1',
        'ikuseiShuro',
        'technicalIntern1',
        'technicalIntern2or3',
      ],
      introducedFrom: ['transfer2', 'ikuseiShuro'],
    },
    sources: [
      { srcId: 'SRC-110', locator: table },
      { srcId: 'SRC-441', locator: table },
      {
        srcId: 'SRC-672',
        locator: '第1条（別表第一の四）、附則第1条、第3条、第7条、第8条',
      },
    ],
  },
} as const;

const sponsorCategories = [
  'transfer',
  'transfer2',
  'specifiedSkilled1',
  'specifiedSkilled2',
  'technicalIntern1',
  'technicalIntern2or3',
  'ikuseiShuro',
  japanFamilyStay2027_04.studentSponsor.value.status,
  'familyStayOtherQualified',
] as const;

export const japanFamilyStaySponsorOptions = [
  ...sponsorCategories,
  'familyStayNoQualifyingStatus',
] as const;

export const japanFamilyStayIntendedOptions = [
  ...sponsorCategories,
  'familyStayOtherExcluded',
] as const;
