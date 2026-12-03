import type { SourceRef } from '../types';

const student = (locator: string): SourceRef => ({
  srcId: 'SRC-051',
  locator,
  url: 'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-student#financial-requirement-for-a-student',
});
const finance = (locator: string): SourceRef => ({
  srcId: 'SRC-715',
  locator,
});

export const ukStudentFunds = {
  previous: {
    from: '2025-11-11',
    london: 1529,
    outsideLondon: 1171,
    depositCap: 1529,
    sources: [{ srcId: 'SRC-716', locator: 'Implementation; APP ST3–ST5' }],
  },
  current: {
    from: '2026-11-30',
    london: 1570,
    outsideLondon: 1203,
    depositCap: 1570,
    sources: [{ srcId: 'SRC-048', locator: 'Implementation; APP ST8–ST10' }],
  },
  exemptions: {
    residenceMonths: 12,
    applicationKinds: ['entry-clearance', 'permission-to-stay', 'sabbatical'],
    sources: [student('ST 12.1–12.2')],
  },
  course: {
    maxMonths: 9,
    types: ['london', 'outside-london', 'boarding'],
    sources: [
      student('ST 12.3–12.5'),
      {
        srcId: 'SRC-052',
        locator: 'Partially paid course and accommodation fees',
        url: 'https://www.gov.uk/government/publications/student-route-caseworker-guidance/student-and-child-student#partially-paid-course-and-accommodation-fees',
      },
    ],
  },
  cash: {
    holdingDays: 28,
    evidenceDays: 31,
    amountBases: ['sterling', 'converted', 'unconfirmed'],
    windowGuidance: {
      srcId: 'SRC-052',
      locator: 'Student: financial requirement, holding period',
      url: 'https://www.gov.uk/government/publications/student-route-caseworker-guidance/student-and-child-student#student-financial-requirement',
    },
    filingDayGuidance: {
      srcId: 'SRC-740',
      locator:
        '§10, How to calculate the length of time for which funds must be held',
      url: 'https://www.gov.uk/government/publications/financial-requirement-caseworker-guidance/financial-requirement-caseworker-guidance-accessible#bookmark51',
    },
    exchangeRate: {
      srcId: 'SRC-715',
      locator: 'FIN 1.1–1.3',
      url: 'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-finance#currency',
    },
    decisionBalance: student('ST 12.7'),
    sources: [student('ST 12.6'), finance('FIN 1–5; FIN 7.1–7.3; FIN 8.1–8.3')],
  },
  loan: {
    letterMonths: 6,
    sources: [finance('FIN 8.3; FIN 9.1–9.2')],
  },
} as const;
