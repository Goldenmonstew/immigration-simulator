import { japanRevocation2027_04 } from './japan-revocation-2027-04';

const table = '別表第一の四「家族滞在」下欄';

export const japanFamilyStay2027_04 = {
  asOf: '2026-12-01',
  effectiveFrom: japanRevocation2027_04.values.effectiveFrom,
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

export const japanFamilyStaySponsorOptions = [
  'transfer',
  'transfer2',
  'specifiedSkilled1',
  'specifiedSkilled2',
  'technicalIntern1',
  'technicalIntern2or3',
  'ikuseiShuro',
  'familyStayOtherQualified',
  'familyStayNoQualifyingStatus',
] as const;
