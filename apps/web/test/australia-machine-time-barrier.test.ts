// A time-only date holds only if every time check of the pathway is met on
// it. The engine's 186 TRT date already requires holding the 482 then, so the
// projection is made to fail "visa held at lodgement" on that day to pin the
// rule in the machine.
import { expect, test, vi } from 'vitest';
import type { AustraliaDraft } from '../lib/australia-draft';
import { australiaMachine as machine } from '../lib/australia-machine';

const failOnProjection = vi.hoisted(() => ({ ids: [] as string[] }));

vi.mock('@uk-immigration/engine/australia', async (importOriginal) => {
  const engine =
    await importOriginal<typeof import('@uk-immigration/engine/australia')>();
  return {
    ...engine,
    projectAustraliaPathway: (
      ...args: Parameters<typeof engine.projectAustraliaPathway>
    ) => {
      const pathway = engine.projectAustraliaPathway(...args);
      for (const check of pathway.checks)
        if (failOnProjection.ids.includes(check.id)) check.status = 'NOT_MET';
      return pathway;
    },
  };
});

const today = '2026-11-23';

const employerTrt: AustraliaDraft = {
  ...machine.createDraft({ today, scope: ['AU-186-TRT'] }),
  completed: true,
  dateOfBirth: '1990-01-01',
  firstArrival: '2025-06-01',
  visas: [{ subclass: '482', from: '2025-06-01' }],
  trips: [],
  sponsoredFullTime: true,
  locationAtApplication: 'onshore',
  locationAtDecision: 'onshore',
  permissibleOnshoreVisa: true,
  noFurtherStay: 'clear',
  section48History: 'none',
  english: { passport: 'GB' },
  employer: {
    exemption: 'none',
    sponsorshipConduct: 'clear',
    trtPrimaryVisa: true,
    trtOccupationMatches: true,
    trtSkillsDemonstration: 'not-requested',
  },
  publicInterest: {
    officialPassport: true,
    character: 'clear-history',
    health: 'cleared',
    policeDocuments: 'supplied',
    securityAndForeignPolicy: 'cleared',
    criticalTechnology: 'cleared',
    commonwealthDebt: 'none',
    valuesSigned: true,
    integrity: {
      identityEstablished: true,
      accurateDocuments: true,
      lastIdentityRefusal: null,
      lastDocumentRefusal: null,
    },
    returnBan5001: false,
    removedOn: null,
    sponsoredStudy: { applies: false },
    settlementWithoutUndueDifficulty: true,
    permanentSettlementAndSupport: true,
    childInterestsSatisfied: true,
    temporaryInsurance: 'maintained',
  },
};

const timeOnly = () =>
  machine
    .run(employerTrt, 'en', today)
    .columns[0].pathways[0].dates.filter(({ type }) => type === 'timeOnly')
    .map(({ date, writeBack, blockedBy }) => ({ date, writeBack, blockedBy }));

test('a TRT time check not met on the time-only date blocks it', () => {
  failOnProjection.ids = [];
  expect(timeOnly()).toEqual([
    { date: '2027-06-01', writeBack: true, blockedBy: [] },
  ]);
  // The 482 has ended by then: not held at lodgement on that day.
  failOnProjection.ids = ['AU-186-TRT-time-current'];
  expect(timeOnly()).toEqual([
    {
      date: '2027-06-01',
      writeBack: false,
      blockedBy: ['AU-186-TRT-time-current'],
    },
  ]);
  // A preparation check failing that day still does not block.
  failOnProjection.ids = ['AU-FEES-APPLICATION'];
  expect(timeOnly()).toEqual([
    { date: '2027-06-01', writeBack: true, blockedBy: [] },
  ]);
  failOnProjection.ids = [];
});
