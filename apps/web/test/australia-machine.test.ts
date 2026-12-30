import { fileURLToPath } from 'node:url';
import {
  AU_FULL_PATHWAYS,
  evaluateAustraliaFull,
  type AuFullPathId,
  type AuFullRequest,
} from '@uk-immigration/engine/australia';
import {
  auCharges,
  auFeesFirstCheckedOn,
  australiaFull2026_11,
} from '@uk-immigration/policy-data/australia';
import { expect, test, vi } from 'vitest';
import { reached } from '../../../packages/engine/test/import-graph';
import { t } from '../i18n';
import {
  activeAustraliaAnswers,
  australiaRequest,
  australiaSteps,
  checkAustraliaStep,
  type AustraliaDraft,
} from '../lib/australia-draft';
import {
  australiaFieldReaders,
  australiaFieldShown,
  australiaStepRecords,
  type AustraliaField,
} from '../lib/australia-fields';
import {
  australiaBarriers,
  australiaMachine as machine,
  australiaResult,
} from '../lib/australia-machine';
import { australiaModule } from '../lib/australia-module';
import type { Question, QuestionSection } from '../lib/machine';

const today = '2026-11-23';
const create = (scope?: AuFullPathId[]) =>
  machine.createDraft({ today, scope });

function all(sections: QuestionSection[] | Question[]): Question[] {
  return (sections as (QuestionSection | Question)[]).flatMap(function walk(
    item: QuestionSection | Question,
  ): Question[] {
    if ('questions' in item) return item.questions.flatMap(walk);
    const inner =
      item.type === 'group' || item.type === 'set'
        ? item.children
        : item.type === 'list'
          ? item.rows
          : [];
    return [item, ...inner.flatMap(walk)];
  });
}
const find = (sections: QuestionSection[], id: string) =>
  all(sections).find((question) => question.id === id);
const questions = (
  draft: AustraliaDraft,
  step = draft.step,
  locale: 'en' | 'zh-CN' = 'en',
) => machine.getQuestions(draft, step, locale, today);
const edit = (
  draft: AustraliaDraft,
  action: Parameters<typeof machine.applyEdit>[1],
) => machine.applyEdit(draft, action, today);
const set = (
  draft: AustraliaDraft,
  id: string,
  value: string | number | string[] | null,
) => edit(draft, { type: 'set', id, value });

const publicInterest = {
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
} satisfies AustraliaDraft['publicInterest'];

// ---------- Module boundaries ----------

// The machine runs in the iOS app's JavaScriptCore: no React, what-if,
// browser API or other country, and no URL or structuredClone.
test('the Australia machine imports only Australian and shared pure modules', () => {
  const { files, packages } = reached(
    fileURLToPath(new URL('..', import.meta.url)),
    'lib/australia-machine.ts',
  );
  expect(packages).toEqual([
    '@uk-immigration/engine/australia',
    '@uk-immigration/policy-data/australia',
  ]);
  expect(files).toEqual([
    'i18n/countries/australia-form.ts',
    'i18n/countries/australia-game.ts',
    'i18n/countries/australia-module.ts',
    'i18n/countries/australia.ts',
    'i18n/machine.ts',
    'lib/australia-draft.ts',
    'lib/australia-fields.ts',
    'lib/australia-machine.ts',
    'lib/australia-rule-sets.ts',
    'lib/country-name-table.ts',
    'lib/dates.ts',
    'lib/machine.ts',
    'lib/source-link.ts',
    'lib/source-pages.ts',
    'lib/sources.ts',
  ]);
});

test('every function works without browser globals', () => {
  for (const name of ['window', 'URL', 'URLSearchParams', 'structuredClone'])
    vi.stubGlobal(name, undefined);
  try {
    let draft = create(['AU-CITIZENSHIP']);
    draft = set(draft, 'au-firstArrival', '2023-06-01');
    draft = edit(draft, { type: 'addRow', id: 'au-visas' });
    draft = set(draft, 'au-visas-0-from', '2023-06-01');
    expect(questions(draft)).not.toHaveLength(0);
    expect(machine.steps(draft, 'en', today)).not.toHaveLength(0);
    expect(machine.advance(draft, 'en', today).draft.step).toBe(1);
    expect(machine.validateStep(draft, 0, 'zh-CN', today)).toEqual({});
    const result = machine.run(citizenship(), 'en', today);
    expect(result.columns[0].pathways[0].dates[0].type).toBe('timeOnly');
    expect(result.columns[0].pathways[0].checks[0].sources[0].url).toMatch(
      /^https:\/\//,
    );
    const stored = machine.encodeStoredDraft(draft);
    expect(machine.decodeStoredDraft(stored, today).status).toBe('intact');
    expect(machine.activeAnswers(draft)).toMatchObject({
      scope: ['AU-CITIZENSHIP'],
    });
  } finally {
    vi.unstubAllGlobals();
  }
});

// ---------- Scopes, steps and sections ----------

test('a scoped draft asks no pathway question and covers only its pathways', () => {
  const draft = create(['AU-CITIZENSHIP']);
  expect(draft).toEqual({
    version: 1,
    step: 0,
    completed: false,
    simulationDate: today,
    scope: ['AU-CITIZENSHIP'],
  });
  expect(find(questions(draft), 'au-simulationDate')).toBeDefined();
  expect(find(questions(draft), 'au-pathway')).toBeUndefined();
  // Without the question, the pathway cannot change.
  expect(set(draft, 'au-pathway', 'AU-RRV')).toBe(draft);
  const result = machine.run(citizenship(), 'en', today);
  expect(result.columns[0].pathways.map(({ id }) => id)).toEqual([
    'AU-CITIZENSHIP',
  ]);
  // Steps outside the scope have no questions, errors or edits, even when
  // the draft was left on one.
  const employer = { ...draft, step: 2, employer: { exemption: 'bad' } };
  expect(machine.getQuestions(employer as never, 2, 'en', today)).toEqual([]);
  expect(machine.validateStep(employer as never, 2, 'en', today)).toEqual({});
  expect(
    set({ ...draft, step: 2 }, 'au-employer-sponsorshipConduct', 'clear'),
  ).toEqual({ ...draft, step: 2 });
  // A scope is a non-empty list of distinct pathways, kept in order.
  expect(create(['AU-190', 'AU-189-PT']).scope).toEqual([
    'AU-189-PT',
    'AU-190',
  ]);
  for (const scope of [
    [],
    ['AU-MADE-UP'],
    ['AU-190', 'AU-190'],
    ['AU-190', 'AU-MADE-UP'],
  ])
    expect(() => create(scope as AuFullPathId[])).toThrow();
  expect(machine.scopes('zh-CN')).toHaveLength(11);
  expect(machine.scopes('en')[10]).toEqual({
    id: 'AU-CITIZENSHIP',
    label: t('au.pathway.AU-CITIZENSHIP', 'en'),
  });
  // A new draft takes the day it is given.
  expect(machine.createDraft({ today: '2030-01-02' }).simulationDate).toBe(
    '2030-01-02',
  );
});

// What each recommended template asks, by step and section.
const templates: Record<string, AuFullPathId[]> = {
  'employer TRT': ['AU-186-TRT'],
  regional: ['AU-191'],
  partner: ['AU-PARTNER'],
  skilled: ['AU-189-PT', 'AU-190'],
  citizenship: ['AU-CITIZENSHIP'],
};

const layout = (draft: AustraliaDraft) =>
  Object.fromEntries(
    machine
      .steps(draft, 'en', today)
      .map(({ step }) => [
        step,
        Object.fromEntries(
          questions(draft, step).map((section) => [
            section.id,
            section.questions.map(({ id }) => id.replace(/^au-/, '')),
          ]),
        ),
      ]),
  );

const commonPublicInterest = [
  'publicInterest-officialPassport',
  'publicInterest-passportException',
  'publicInterest-health',
  'publicInterest-character',
  'publicInterest-prisonSentenceMonths',
  'publicInterest-policeDocuments',
  'publicInterest-securityAndForeignPolicy',
];

test.each(Object.entries(templates))(
  'the %s template asks only what its pathways read',
  (name, scope) => {
    const shown = layout(create(scope));
    const expected: Record<string, ReturnType<typeof layout>> = {
      'employer TRT': {
        0: {
          basics: [
            'simulationDate',
            'dateOfBirth',
            'firstArrival',
            'locationAtApplication',
            'locationAtDecision',
            'permissibleOnshoreVisa',
            'noFurtherStay',
            'section48History',
            'sponsoredFullTime',
            'visas',
            'trips',
          ],
        },
        1: {
          english: [
            'english-passport',
            'english-functionalDeterminedAtInterview',
            'english-functionalApplicationDate',
            'english-education',
            'english-test',
            'secondInstalmentPaid',
          ],
          fees: [
            'fees-pacificRegionalPassport',
            'fees-additionalAdults',
            'fees-additionalMinors',
            'fees-chargeablePrimaryApplicant',
            'fees-chargeableAdditionalAdults',
            'fees-additionalInstalmentsPaid',
            'fees-religiousNominationExemption',
            'fees-employerAnnualTurnover',
            'fees-regionalPosition',
          ],
        },
        2: {
          employerCommon: [
            'employer-exemption',
            'employer-sponsorshipConduct',
            'employer-trtPrimaryVisa',
            'employer-trtOccupationMatches',
            'employer-trtSkillsDemonstration',
          ],
          nominations: ['employer-nominations'],
        },
        6: {
          publicInterest: [
            ...commonPublicInterest,
            'publicInterest-criticalTechnology',
            'publicInterest-commonwealthDebt',
            'publicInterest-valuesSigned',
            'publicInterest-noOtherApplicantOfValuesAge',
            'publicInterest-childInterestsSatisfied',
            'publicInterest-settlementWithoutUndueDifficulty',
            'publicInterest-integrity',
            'publicInterest-returnBan5001',
            'publicInterest-removedOn',
            'publicInterest-removalWaiver',
            'publicInterest-sponsoredStudy',
            'publicInterest-temporaryInsurance',
          ],
        },
      },
      regional: {
        0: {
          basics: [
            'simulationDate',
            'dateOfBirth',
            'firstArrival',
            'locationAtApplication',
            'locationAtDecision',
            'noFurtherStay',
            'section48History',
            'visaCompliance',
            'visas',
            'trips',
          ],
        },
        1: {
          fees: [
            'fees-pacificRegionalPassport',
            'fees-additionalAdults',
            'fees-additionalMinors',
          ],
        },
        4: {
          regional: [
            'regional-assessmentYears',
            'regional-disputedAssessment',
            'regional-regionalCondition',
            'regional-changeNotice',
            'regional-evidenceAndInterview',
          ],
        },
        6: {
          publicInterest: [
            ...commonPublicInterest,
            'publicInterest-criticalTechnology',
            'publicInterest-commonwealthDebt',
            'publicInterest-valuesSigned',
            'publicInterest-noOtherApplicantOfValuesAge',
            'publicInterest-childInterestsSatisfied',
            'publicInterest-settlementWithoutUndueDifficulty',
            'publicInterest-integrity',
            'publicInterest-returnBan5001',
            'publicInterest-removedOn',
            'publicInterest-removalWaiver',
            'publicInterest-sponsoredStudy',
            'publicInterest-temporaryInsurance',
          ],
        },
      },
      partner: {
        0: {
          basics: [
            'simulationDate',
            'dateOfBirth',
            'firstArrival',
            'locationAtApplication',
            'locationAtDecision',
            'noFurtherStay',
            'section48History',
            'visas',
            'trips',
          ],
        },
        1: {
          fees: [
            'fees-pacificRegionalPassport',
            'fees-additionalAdults',
            'fees-additionalMinors',
            'fees-partnerCategory',
          ],
        },
        5: {
          partner: [
            'partnerApplication',
            ...[
              'stream',
              'relationship',
              'marriedByDecision',
              'relationshipFrom',
              'sharedDependentChildAtLodgement',
              'partnerAgeAtLodgement',
              'registeredAtLodgement',
              'humanitarianDeFactoException',
              'compassionateDeFactoClaim',
              'relationshipEvidenceAtLodgement',
              'eligiblePartnerStatus',
              'eligibleAdultGuardianSponsor',
              'priorSponsoredPeople',
              'lastRelevantPartnerApplication',
              'historyException',
              'parentVisaGrant',
              'parentVisaException',
              'subclass204RestrictedAtLodgement',
              'childOffenceBarApplies',
              'relevantSentenceMonths',
              'sponsorOffenceException',
              'consentToDisclosure',
              'sponsorPoliceCheckIfRequested',
              'sponsorshipApprovedInForce',
              'onshoreStatus',
              'noFurtherStay',
              'section48History',
              'section48LodgementRequirementsMet',
              'temporaryStageGranted',
              'temporaryGrant',
              'continuingSponsorship',
              'relationshipAtDecision',
              'exceptionEvidence',
              'enteredAfterApplication',
              'offshoreHumanitarianRelationshipDisclosed',
            ].map((field) => `partner-${field}`),
          ],
        },
        6: {
          publicInterest: [
            ...commonPublicInterest,
            'publicInterest-commonwealthDebt',
            'publicInterest-valuesSigned',
            'publicInterest-noOtherApplicantOfValuesAge',
            'publicInterest-childInterestsSatisfied',
            'publicInterest-permanentSettlementAndSupport',
            'publicInterest-integrity',
            'publicInterest-returnBan5001',
            'publicInterest-removedOn',
            'publicInterest-removalWaiver',
            'publicInterest-temporaryInsurance',
          ],
        },
      },
      skilled: {
        0: {
          basics: [
            'simulationDate',
            'dateOfBirth',
            'firstArrival',
            'locationAtApplication',
            'locationAtDecision',
            'permissibleOnshoreVisa',
            'noFurtherStay',
            'section48History',
            'regionalLockException',
            'visas',
            'trips',
          ],
        },
        1: {
          english: [
            'english-passport',
            'english-functionalDeterminedAtInterview',
            'english-education',
            'english-test',
          ],
          fees: [
            'fees-pacificRegionalPassport',
            'fees-additionalAdults',
            'fees-additionalMinors',
            'fees-chargeableAdditionalAdults',
            'fees-additionalInstalmentsPaid',
          ],
        },
        3: {
          skills: [
            'skills-invitations',
            'skills-occupationList',
            'skills-occupationInInvitation',
            'skills-assessment',
            'skills-nomination',
            'skills-points',
          ],
        },
        6: {
          publicInterest: [
            ...commonPublicInterest,
            'publicInterest-criticalTechnology',
            'publicInterest-commonwealthDebt',
            'publicInterest-valuesSigned',
            'publicInterest-noOtherApplicantOfValuesAge',
            'publicInterest-childInterestsSatisfied',
            'publicInterest-settlementWithoutUndueDifficulty',
            'publicInterest-integrity',
            'publicInterest-returnBan5001',
            'publicInterest-removedOn',
            'publicInterest-removalWaiver',
            'publicInterest-sponsoredStudy',
            'publicInterest-temporaryInsurance',
          ],
        },
      },
      citizenship: {
        0: {
          basics: [
            'simulationDate',
            'dateOfBirth',
            'firstArrival',
            'citizenship-bornInAustraliaOrFormerCitizen',
            'locationAtDecision',
            'visas',
            'trips',
          ],
        },
        1: { fees: ['fees-citizenship'] },
        6: {
          citizenship: [
            'medicalBranch',
            'understandsApplication',
            'scv',
            'permanentAtApplication',
            'permanentAtDecision',
            'otherResidenceBasis',
            'confinementEnded',
            'confinementDiscretion',
            'test',
            'character',
            'policeCertificatesIfRequired',
            'identity',
            'securityBar',
            'currentCriminalBar',
            'lastPrisonSentence',
            'mostRecentCessation',
            'intention',
            'inAustraliaAtApproval',
            'approvalAbroadException',
            'willingToPledge',
            'minorEvidence',
          ].map((field) => `citizenship-${field}`),
        },
      },
    };
    expect(shown).toEqual(expected[name]);
    // Both streams of the nomination list: a record in either one means
    // the other stream has no nomination.
    if (name === 'employer TRT')
      expect(
        all(questions(create(scope), 2))
          .filter(({ type }) => type === 'group')
          .map(({ id }) => id),
      ).toEqual([
        'au-employer-nominations',
        'au-employer-nominations-AU-186-TRT',
        'au-employer-nominations-AU-186-DE',
      ]);
    // 189 and 190 read their own invitation and occupation answers.
    if (name === 'skilled')
      expect(
        all(questions(create(scope), 3))
          .filter(({ id }) => /invitations-|occupationInInvitation-/.test(id))
          .map(({ id }) => id),
      ).toEqual([
        'au-skills-invitations-AU-189-PT',
        'au-skills-invitations-AU-190',
        'au-skills-occupationInInvitation-AU-189-PT',
        'au-skills-occupationInInvitation-AU-190',
      ]);
  },
);

test('a scoped draft shows a step only where the web shows it for those pathways, and every field names its readers', () => {
  for (const id of AU_FULL_PATHWAYS) {
    const scoped = australiaSteps(create([id])).map(({ step }) => step);
    const web = australiaSteps({ ...create(), pathway: id }).map(
      ({ step }) => step,
    );
    expect(web, id).toEqual(expect.arrayContaining(scoped));
  }
  // Every answer is listed, by itself or its record or group.
  const unlisted = australiaStepRecords.flatMap(({ record, fields }) =>
    fields.flatMap(function listed(field): string[] {
      const path = [...record, field.name];
      return australiaFieldReaders(path) ? [] : [path.join('.')];
    }),
  );
  expect(unlisted).toEqual([]);
  // The partner record the Resident Return visa reads is the fallback for
  // the general 8503 answer, and lodged is the date it applies to.
  expect(
    all(questions(create(['AU-RRV']), 5))
      .filter(({ id }) => /partner/.test(id))
      .map(({ id }) => id),
  ).toEqual([
    'au-partnerApplication',
    'au-partnerApplication-lodged',
    'au-partner-noFurtherStay',
  ]);
});

test('steps give titles, sections and hints, and move forward, back and to a step', () => {
  const draft = { ...create(['AU-RRV']), simulationDate: '' };
  const steps = machine.steps(draft, 'zh-CN', today);
  expect(steps.map(({ step, title }) => [step, title])).toEqual([
    [0, t('au.form.step0')],
    [1, t('au.form.step1')],
    [5, t('au.form.step5')],
    [6, t('au.form.step6')],
  ]);
  expect(steps[2]).toEqual({
    step: 5,
    title: t('au.form.step5'),
    hint: t('au.form.optional'),
    sections: [
      { id: 'partner', title: t('au.section.partner'), collapsible: false },
      { id: 'rrv', title: t('au.section.rrv'), collapsible: false },
    ],
  });
  // The basics have no heading; the nomination list has a hint.
  expect(steps[0].sections).toEqual([{ id: 'basics', collapsible: false }]);
  expect(machine.steps(create(), 'en', today)[2].sections[1]).toEqual({
    id: 'nominations',
    hint: t('au.form.nominationsHint', 'en'),
    collapsible: false,
  });
  expect(machine.advance(draft, 'zh-CN', today)).toEqual({
    draft,
    errors: { 'au-simulationDate': t('au.form.required') },
    done: false,
  });
  const dated = { ...draft, simulationDate: today };
  const second = machine.advance(dated, 'en', today);
  expect(second).toEqual({
    draft: { ...dated, step: 1 },
    errors: {},
    done: false,
  });
  // Step 2 is not shown: forward from 1 goes to 5, back from 5 to 1.
  const fifth = machine.advance(second.draft, 'en', today).draft;
  expect(fifth.step).toBe(5);
  expect(machine.back(fifth, today).step).toBe(1);
  expect(machine.back(dated, today)).toBe(dated);
  expect(machine.goTo(dated, 6, today).step).toBe(6);
  expect(machine.goTo(dated, 2, today)).toBe(dated);
  // The last step checks every step again and completes the draft.
  const last = { ...dated, step: 6 };
  expect(machine.advance(last, 'en', today)).toEqual({
    draft: { ...last, completed: true },
    errors: {},
    done: true,
  });
  // A date the Resident Return visa does not read is not checked.
  const unread = { ...last, dateOfBirth: '2030-01-01' };
  expect(machine.advance(unread, 'en', today)).toEqual({
    draft: { ...unread, completed: true },
    errors: {},
    done: true,
  });
  const trips = {
    ...last,
    trips: [{ departed: '2026-03-01', returned: '2026-02-01' }],
  };
  expect(machine.advance(trips, 'en', today)).toMatchObject({
    draft: { step: 0 },
    errors: {
      'au-trips-0-returned': t('au.error.order', 'en'),
      'au-trips-0-departed': t('au.error.beforeArrival', 'en'),
    },
    done: false,
  });
  // Reopening a finished draft, or one left on a hidden step.
  expect(machine.resume({ ...fifth, completed: true }, today).step).toBe(0);
  expect(machine.resume({ ...dated, step: 3 }, today).step).toBe(0);
  expect(machine.resume(fifth, today)).toBe(fifth);
});

// ---------- Questions and edits ----------

function visitorDraft(): AustraliaDraft {
  return {
    ...create(),
    pathway: 'AU-186-DE',
    simulationDate: '2026-12-03',
    firstArrival: '2022-01-01',
    locationAtApplication: 'onshore',
    trips: [],
    visas: [
      {
        subclass: '600',
        from: '2026-11-29',
        to: '2026-11-30',
        visitorApplicationDate: '2026-11-28',
      },
    ],
  };
}

test('questions use the standard types with their labels, values and states', () => {
  const draft: AustraliaDraft = {
    ...visitorDraft(),
    pathway: undefined,
    sponsoredFullTime: true,
    noTrips: true,
    locationAtDecision: 'onshore',
    english: {
      test: { name: 'ielts', components: [7, null, 7, 7] } as never,
      education: 'none',
    },
    fees: { citizenship: { previousApplicationWithTest: 'none' } },
    employer: { nominations: {} },
    regional: {
      assessmentYears: [2025, null] as never,
      hongKongOnlySince: null,
    },
    partnerApplication: { lodged: '2026-11-30', stream: 'onshore' },
    citizenship: { mostRecentCessation: '2020-01-02' },
  };
  const en = (step: number) => questions(draft, step);
  const q = (step: number, id: string) => find(en(step), id)!;
  expect(q(0, 'au-sponsoredFullTime')).toEqual({
    id: 'au-sponsoredFullTime',
    label: t('au.field.sponsoredFullTime', 'en'),
    required: false,
    type: 'boolean',
    options: [
      { value: 'yes', label: t('au.form.yes', 'en') },
      { value: 'no', label: t('au.form.no', 'en') },
    ],
    value: 'yes',
    state: 'answered',
  });
  // The blank pathway answer assesses every pathway.
  expect(q(0, 'au-pathway')).toMatchObject({
    type: 'choice',
    state: 'unanswered',
    options: expect.arrayContaining([
      { value: '', label: t('au.form.allPathways', 'en') },
      { value: 'AU-190', label: t('au.pathway.AU-190', 'en') },
    ]),
  });
  expect(q(0, 'au-noFurtherStay')).toMatchObject({
    type: 'choice',
    options: expect.arrayContaining([
      { value: 'waived', label: t('au.option.waived-unspecified', 'en') },
    ]),
  });
  expect(q(0, 'au-simulationDate')).toMatchObject({
    type: 'date',
    max: '9999-12-31',
    required: true,
    value: '2026-12-03',
    hint: t('au.form.simulationDateHint', 'en'),
  });
  // Visitor visa rows ask for the evidence their lodgement reads.
  expect(q(0, 'au-visas')).toMatchObject({
    type: 'list',
    canConfirmNone: true,
    state: 'answered',
    rows: [
      {
        id: 'au-visas-0',
        type: 'group',
        label: `${t('au.field.visas', 'en')} 1`,
        state: 'answered',
      },
    ],
  });
  expect(
    all(en(0))
      .filter(({ id }) => id.startsWith('au-visas-0-'))
      .map(({ id }) => id),
  ).toEqual([
    'au-visas-0-subclass',
    'au-visas-0-from',
    'au-visas-0-to',
    'au-visas-0-visitorApplicationDate',
    'au-visas-0-visitorWaiver',
  ]);
  expect(q(0, 'au-trips')).toMatchObject({ state: 'none', rows: [] });
  // A comparison assumption shows as one box to untick.
  expect(q(0, 'au-noTrips')).toEqual({
    id: 'au-noTrips',
    label: t('au.whatif.noTrips', 'en'),
    required: false,
    type: 'multiChoice',
    options: [{ value: 'yes', label: t('au.form.noTripsAssumed', 'en') }],
    value: ['yes'],
    state: 'answered',
  });
  // Test scores are a set; education a group with literal answers.
  expect(q(1, 'au-english-test-components')).toMatchObject({
    type: 'set',
    state: 'answered',
    children: [
      { id: 'au-english-test-components-0', type: 'number', value: 7 },
      { id: 'au-english-test-components-1', state: 'unanswered' },
      { id: 'au-english-test-components-2', value: 7 },
      { id: 'au-english-test-components-3', value: 7 },
    ],
  });
  expect(q(1, 'au-english-education')).toMatchObject({
    type: 'group',
    options: [
      { value: 'none', label: t('au.option.none', 'en') },
      { value: 'details', label: t('au.option.details', 'en') },
    ],
    value: 'none',
    children: [],
    state: 'answered',
  });
  expect(q(1, 'au-english-test')).toMatchObject({
    type: 'group',
    value: 'details',
    state: 'answered',
  });
  // A status date can be one of its literal answers.
  expect(q(1, 'au-fees-citizenship-previousApplicationWithTest')).toMatchObject(
    {
      type: 'date',
      alternatives: [{ value: 'none', label: t('au.form.noneOption', 'en') }],
      value: 'none',
      state: 'answered',
    },
  );
  expect(q(6, 'au-citizenship-mostRecentCessation')).toMatchObject({
    type: 'date',
    alternatives: [{ value: 'never', label: t('au.form.neverOption', 'en') }],
    value: '2020-01-02',
  });
  expect(q(6, 'au-citizenship-confinementEnded')).toMatchObject({
    alternatives: [
      { value: 'none', label: t('au.form.noneOption', 'en') },
      { value: 'ongoing', label: t('au.form.ongoingOption', 'en') },
    ],
    state: 'unanswered',
  });
  // A null date confirms there is no such record.
  expect(q(4, 'au-regional-hongKongOnlySince')).toMatchObject({
    type: 'date',
    alternatives: [
      { value: 'none', label: t('au.form.nullDateConfirmed', 'en') },
    ],
    value: 'none',
    hint: t('au.form.hkNullDateHint', 'en'),
  });
  // Income years are a list of numbers, a blank row kept.
  expect(q(4, 'au-regional-assessmentYears')).toMatchObject({
    type: 'list',
    rows: [
      {
        id: 'au-regional-assessmentYears-0',
        type: 'number',
        integer: true,
        min: 1900,
        max: 2100,
        value: 2025,
      },
      { id: 'au-regional-assessmentYears-1', state: 'unanswered' },
    ],
  });
  // Groups with a required field say so; the nomination list is empty.
  expect(q(2, 'au-employer-assessment')).toMatchObject({
    type: 'group',
    hint: t('au.form.optionalGroup', 'en'),
    state: 'unanswered',
  });
  expect(q(2, 'au-employer-nominations')).toMatchObject({
    type: 'group',
    label: t('au.field.nominations', 'en'),
    canConfirmNone: true,
    state: 'none',
    children: [
      {
        id: 'au-employer-nominations-AU-186-TRT',
        label: t('au.section.employerTrt', 'en'),
        state: 'unanswered',
      },
      {
        id: 'au-employer-nominations-AU-186-DE',
        label: t('au.section.employerDe', 'en'),
      },
    ],
  });
  expect(q(5, 'au-partnerApplication')).toMatchObject({
    type: 'group',
    state: 'answered',
    children: [
      { id: 'au-partnerApplication-lodged', required: true },
      { id: 'au-partnerApplication-stream', value: 'onshore' },
      { id: 'au-partnerApplication-longTermRelationship' },
    ],
  });
  // The 820 history repeats the visa records under its own ids.
  expect(q(5, 'au-partnerHistory-visas')).toMatchObject({
    type: 'list',
    rows: [{ id: 'au-partnerHistory-visas-0' }],
  });
  expect(
    q(5, 'au-partnerHistory-visas-0-visitorApplicationDate'),
  ).toBeDefined();
  // Choice hints name the lodgement a dated answer is for.
  expect(q(0, 'au-visas-0-visitorWaiver').hint).not.toContain(
    '{lodgementDate}',
  );
  expect(q(5, 'au-partnerHistory-visas-0-visitorWaiver').hint).toContain(
    '2026-11-30',
  );
});

test('question ids are unique across the draft', () => {
  const draft: AustraliaDraft = {
    ...visitorDraft(),
    pathway: undefined,
    noTrips: false,
    partnerApplication: { lodged: '2026-11-30', stream: 'onshore' },
    english: { test: {}, education: {} } as never,
    skills: { invitations: { 'AU-189-PT': {}, 'AU-190': {} } } as never,
    citizenship: { test: {}, lastPrisonSentence: {} } as never,
  };
  const ids = machine
    .steps(draft, 'en', today)
    .flatMap(({ step }) => all(questions(draft, step)).map(({ id }) => id));
  expect(ids).toContain('au-partnerHistory-visas-0-visitorWaiver');
  expect(ids).toContain('au-visas-0-visitorWaiver');
  expect(ids.length).toBeGreaterThan(250);
  expect(new Set(ids).size).toBe(ids.length);
});

test('a container is answered only when a question it shows is', () => {
  const draft: AustraliaDraft = {
    ...create(),
    step: 1,
    english: { test: {} as never },
    fees: {
      paperReturnApplication: false,
      paperReturnChargeExemption: { paperReturnChargeExempt: true },
    },
  };
  // Details chosen and left blank are an answer.
  expect(find(questions(draft), 'au-english-test')).toMatchObject({
    state: 'answered',
    children: expect.arrayContaining([
      expect.objectContaining({ id: 'au-english-test-name', required: true }),
    ]),
  });
  // A group whose answers are hidden shows nothing.
  expect(
    find(questions(draft), 'au-fees-paperReturnChargeExemption'),
  ).toBeUndefined();
  expect(
    find(
      questions({
        ...draft,
        fees: { ...draft.fees, paperReturnApplication: true },
      }),
      'au-fees-paperReturnChargeExemption',
    ),
  ).toMatchObject({ state: 'answered' });
});

test('edits write answers back, clear blanks and leave hidden or unknown questions alone', () => {
  const base = { ...create(), completed: true };
  // Booleans, choices and the pathway.
  expect(set(base, 'au-sponsoredFullTime', 'yes').sponsoredFullTime).toBe(true);
  expect(set(base, 'au-sponsoredFullTime', 'no')).toMatchObject({
    sponsoredFullTime: false,
    completed: false,
  });
  const located = set(base, 'au-locationAtApplication', 'onshore');
  expect(located.locationAtApplication).toBe('onshore');
  expect(set(located, 'au-locationAtApplication', null)).not.toHaveProperty(
    'locationAtApplication',
  );
  expect(set(base, 'au-locationAtApplication', 'mars')).toBe(base);
  expect(set(base, 'au-pathway', 'AU-190').pathway).toBe('AU-190');
  expect(
    set({ ...base, pathway: 'AU-190' }, 'au-pathway', ''),
  ).not.toHaveProperty('pathway');
  // Dates and numbers.
  expect(set(base, 'au-simulationDate', null).simulationDate).toBe('');
  expect(set(base, 'au-dateOfBirth', ' 1990-01-02 ').dateOfBirth).toBe(
    '1990-01-02',
  );
  expect(set(base, 'au-dateOfBirth', '  ')).not.toHaveProperty('dateOfBirth');
  const numbered = set({ ...base, step: 1 }, 'au-fees-additionalAdults', '2');
  expect(numbered.fees).toEqual({ additionalAdults: 2 });
  expect(set(numbered, 'au-fees-additionalAdults', 'x')).toBe(numbered);
  expect(set(numbered, 'au-fees-additionalAdults', '')).not.toHaveProperty(
    'fees',
  );
  // A null date and a status date take their alternatives.
  const confirmed = set(base, 'au-regional-hongKongOnlySince', 'none');
  expect(confirmed.regional).toEqual({ hongKongOnlySince: null });
  expect(
    set(confirmed, 'au-regional-hongKongOnlySince', '2024-01-01').regional,
  ).toEqual({ hongKongOnlySince: '2024-01-01' });
  expect(
    set(confirmed, 'au-regional-hongKongOnlySince', null),
  ).not.toHaveProperty('regional');
  expect(
    set(base, 'au-citizenship-confinementEnded', 'ongoing').citizenship,
  ).toEqual({ confinementEnded: 'ongoing' });
  // Test scores: an entry at a time; all blank is unanswered.
  const english = edit(base, {
    type: 'switchGroup',
    id: 'au-english-test',
    option: 'details',
  });
  expect(english.english).toEqual({ test: {} });
  const scored = set(english, 'au-english-test-components-2', '6.5');
  expect(scored.english?.test).toEqual({
    components: [null, null, 6.5, null],
  });
  expect(set(scored, 'au-english-test-components-2', '').english).toEqual({
    test: {},
  });
  // Choosing details again keeps them; a literal or blank replaces them.
  expect(
    edit(scored, {
      type: 'switchGroup',
      id: 'au-english-test',
      option: 'details',
    }),
  ).toBe(scored);
  expect(
    edit(scored, {
      type: 'switchGroup',
      id: 'au-english-test',
      option: 'not-yet',
    }).english,
  ).toEqual({ test: 'not-yet' });
  expect(
    edit(scored, { type: 'switchGroup', id: 'au-english-test', option: null }),
  ).not.toHaveProperty('english');
  expect(
    edit(scored, { type: 'switchGroup', id: 'au-english-test', option: 'bad' }),
  ).toBe(scored);
  // Plain groups drop empty records.
  const assessed = set(base, 'au-employer-assessment-kind', 'positive');
  expect(assessed.employer).toEqual({ assessment: { kind: 'positive' } });
  expect(set(assessed, 'au-employer-assessment-kind', null)).not.toHaveProperty(
    'employer',
  );
  // Income years: rows added blank, typed, removed; none confirmed.
  let years = edit(base, { type: 'addRow', id: 'au-regional-assessmentYears' });
  expect(years.regional).toEqual({ assessmentYears: [null] });
  years = set(years, 'au-regional-assessmentYears-0', '2025');
  years = edit(years, { type: 'addRow', id: 'au-regional-assessmentYears' });
  expect(years.regional).toEqual({ assessmentYears: [2025, null] });
  years = edit(years, {
    type: 'removeRow',
    id: 'au-regional-assessmentYears-1',
  });
  expect(years.regional).toEqual({ assessmentYears: [2025] });
  // Removing the last row leaves the list unanswered, not empty.
  expect(
    edit(years, { type: 'removeRow', id: 'au-regional-assessmentYears-0' }),
  ).not.toHaveProperty('regional');
  expect(
    edit(base, {
      type: 'confirmNone',
      id: 'au-regional-assessmentYears',
      none: true,
    }).regional,
  ).toEqual({ assessmentYears: [] });
  expect(
    edit(years, {
      type: 'confirmNone',
      id: 'au-regional-assessmentYears',
      none: true,
    }),
  ).toBe(years);
  // Visa rows start as a 482; trips can be confirmed as none.
  const visa = edit(base, { type: 'addRow', id: 'au-visas' });
  expect(visa.visas).toEqual([{ subclass: '482' }]);
  expect(set(visa, 'au-visas-0-subclass', '189').visas).toEqual([
    { subclass: '189' },
  ]);
  expect(
    edit(visa, { type: 'removeRow', id: 'au-visas-0' }),
  ).not.toHaveProperty('visas');
  const none = edit(base, { type: 'confirmNone', id: 'au-trips', none: true });
  expect(none.trips).toEqual([]);
  expect(
    edit(none, { type: 'confirmNone', id: 'au-trips', none: false }),
  ).not.toHaveProperty('trips');
  expect(edit(none, { type: 'addRow', id: 'au-trips' }).trips).toEqual([{}]);
  // Hidden, unknown and row-less questions leave the draft alone.
  expect(set(base, 'au-noTrips', ['yes'])).toBe(base);
  expect(set(base, 'au-made-up', 'yes')).toBe(base);
  expect(edit(base, { type: 'removeRow', id: 'au-visas-0' })).toBe(base);
  expect(set(base, 'au-sponsoredFullTime', 3)).toBe(base);
  // The comparison assumption can be withdrawn.
  const assumed = { ...base, noTrips: true };
  expect(set(assumed, 'au-noTrips', []).noTrips).toBe(false);
  expect(set(assumed, 'au-noTrips', null)).not.toHaveProperty('noTrips');
  expect(set(assumed, 'au-noTrips', ['other'])).toBe(assumed);
});

test('a visitor visa answer records the lodgement it was confirmed for', () => {
  const draft = visitorDraft();
  const waived = set(draft, 'au-visas-0-visitorWaiver', 'not-waived');
  expect(waived.visas?.[0]).toMatchObject({
    visitorWaiver: 'not-waived',
    visitorWaiverConfirmedOn: ['2026-12-03'],
  });
  // An approval replaces the dated negative and a date tied to it.
  const dated = {
    ...waived,
    visas: [{ ...waived.visas![0], visitorWaiverDate: '2026-12-01' }],
  };
  const approved = set(dated, 'au-visas-0-visitorWaiver', 'waived-general');
  expect(approved.visas?.[0]).not.toHaveProperty('visitorWaiverConfirmedOn');
  expect(approved.visas?.[0]).not.toHaveProperty('visitorWaiverDate');
  // The 820 history records the original combined lodgement.
  const partner: AustraliaDraft = {
    ...draft,
    pathway: 'AU-PARTNER',
    step: 5,
    partnerApplication: { lodged: '2026-11-30', stream: 'onshore' },
  };
  const historical = set(
    partner,
    'au-partnerHistory-visas-0-visitorWaiver',
    'not-waived',
  );
  expect(historical.visas?.[0].visitorWaiverConfirmedOn).toEqual([
    '2026-11-30',
  ]);
  expect(
    set(
      partner,
      'au-partnerHistory-visas-0-visitorApplicationDate',
      '2026-11-27',
    ).visas?.[0].visitorApplicationDate,
  ).toBe('2026-11-27');
});

// A scope names the partner pathway first; step 0 still confirms the general
// lodgement, and step 5 the original combined one (review210-agy1).
test('with the partner pathway in scope, step 0 confirms the general lodgement', () => {
  const pending = (draft: AustraliaDraft, id: AuFullPathId) =>
    JSON.stringify(
      machine
        .run(draft, 'en', today)
        .columns[0].pathways.find((pathway) => pathway.id === id),
    ).includes('PD-578');
  for (const other of ['AU-858', 'AU-RRV'] as const) {
    const draft: AustraliaDraft = {
      ...visitorDraft(),
      pathway: undefined,
      scope: create([other, 'AU-PARTNER']).scope,
      partnerApplication: { lodged: '2026-11-30', stream: 'onshore' },
    };
    expect(draft.scope).toEqual(['AU-PARTNER', other]);
    expect(
      find(questions(draft, 0), 'au-visas-0-visitorWaiver')?.hint,
    ).toContain('2026-12-03');
    const general = set(draft, 'au-visas-0-visitorWaiver', 'not-waived');
    expect(general.visas?.[0].visitorWaiverConfirmedOn, other).toEqual([
      '2026-12-03',
    ]);
    expect(pending(general, other), other).toBe(false);
    const history = 'au-partnerHistory-visas-0-visitorWaiver';
    expect(find(questions(general, 5), history)?.hint).toContain('2026-11-30');
    const both = set(general, history, 'not-waived');
    expect(both.visas?.[0].visitorWaiverConfirmedOn, other).toEqual([
      '2026-12-03',
      '2026-11-30',
    ]);
    expect([pending(both, other), pending(both, 'AU-PARTNER')]).toEqual([
      false,
      false,
    ]);
  }
});

test('the nomination list is confirmed empty, filled by stream and cleared back', () => {
  const base = { ...create(['AU-186-TRT', 'AU-186-DE']), step: 2 };
  const id = 'au-employer-nominations';
  const empty = edit(base, { type: 'confirmNone', id, none: true });
  expect(empty.employer).toEqual({ nominations: {} });
  expect(
    edit(empty, { type: 'confirmNone', id, none: false }),
  ).not.toHaveProperty('employer');
  const trt = set(empty, `${id}-AU-186-TRT-status`, 'approved');
  expect(trt.employer).toEqual({
    nominations: { 'AU-186-TRT': { status: 'approved' } },
  });
  expect(find(questions(trt), id)?.state).toBe('answered');
  // A listed nomination cannot be confirmed away.
  expect(edit(trt, { type: 'confirmNone', id, none: false })).toBe(trt);
  // Clearing the last answer leaves the list unanswered.
  expect(set(trt, `${id}-AU-186-TRT-status`, null)).not.toHaveProperty(
    'employer',
  );
  const both = set(trt, `${id}-AU-186-DE-lodged`, '2026-10-01');
  expect(both.employer?.nominations).toEqual({
    'AU-186-TRT': { status: 'approved' },
    'AU-186-DE': { lodged: '2026-10-01' },
  });
  // A TRT draft also lists a Direct Entry nomination: it means there is no
  // TRT nomination.
  const solo = { ...create(['AU-186-TRT']), step: 2 };
  const direct = set(solo, `${id}-AU-186-DE-status`, 'approved');
  expect(
    machine
      .run(direct, 'en', today)
      .columns[0].pathways[0].checks.find(
        ({ id }) => id === 'AU-186-TRT-nomination',
      )?.status,
  ).toBe('NOT_MET');
  expect(
    machine
      .run(solo, 'en', today)
      .columns[0].pathways[0].checks.find(
        ({ id }) => id === 'AU-186-TRT-nomination',
      )?.status,
  ).toBe('UNKNOWN');
  // An approved nomination reads as approved, not as the English test option.
  for (const locale of ['zh-CN', 'en'] as const) {
    const status = find(questions(base, 2, locale), `${id}-AU-186-TRT-status`);
    expect(
      status && 'options' in status
        ? status.options?.find(({ value }) => value === 'approved')?.label
        : undefined,
    ).toBe(t('au.option.nomination-approved', locale));
    const english = find(
      questions(
        { ...base, english: { test: {} } } as never as AustraliaDraft,
        1,
        locale,
      ),
      'au-english-test-format',
    );
    expect(
      english && 'options' in english
        ? english.options?.find(({ value }) => value === 'approved')?.label
        : undefined,
    ).toBe(t('au.option.approved', locale));
  }
  expect(t('au.option.nomination-approved')).toBe('已获批准');
  expect(t('au.option.nomination-approved', 'en')).toBe('Approved');
  // The section hint names the button the list shows, as does the visitor
  // visa hint for the trips list.
  for (const locale of ['zh-CN', 'en'] as const) {
    const button = t('au.form.noRecords', locale);
    expect(
      machine
        .steps(base, locale, today)
        .find(({ step }) => step === 2)
        ?.sections.find(({ id }) => id === 'nominations')?.hint,
    ).toContain(button);
    expect(t('au.form.visitorApplicationDateHint', locale)).toContain(button);
  }
});

// The engine reads an empty list as no nomination, a missing one as
// unanswered (review210-agy1).
test('a scoped draft keeps a confirmed empty nomination list', () => {
  const id = 'au-employer-nominations';
  for (const stream of ['AU-186-TRT', 'AU-186-DE'] as const) {
    const none = edit(
      { ...create([stream]), step: 2 },
      { type: 'confirmNone', id, none: true },
    );
    for (const draft of [none, set(none, 'au-employer-exemption', 'none')]) {
      const active = machine.activeAnswers(draft) as AustraliaDraft;
      expect(active.employer?.nominations, stream).toEqual({});
      const result = machine.run(draft, 'en', today);
      expect(
        result.columns[0].pathways[0].checks.find(
          (check) => check.id === `${stream}-nomination`,
        )?.status,
        stream,
      ).toBe('NOT_MET');
      const web = { ...draft, scope: undefined, pathway: stream };
      expect(JSON.stringify(result), stream).toBe(
        JSON.stringify(machine.run(web, 'en', today)),
      );
    }
    expect(set(none, 'au-employer-exemption', 'none').employer).toEqual({
      exemption: 'none',
      nominations: {},
    });
    // A scope that asks for no nomination leaves the list out.
    expect(
      machine.activeAnswers({ ...none, scope: ['AU-189-PT'] }),
    ).not.toHaveProperty('employer');
  }
});

test('partner fee confirmations and visible fee fields follow the combined lodgement', () => {
  const draft: AustraliaDraft = {
    ...create(['AU-PARTNER']),
    simulationDate: '2026-12-01',
    step: 5,
    partnerApplication: { lodged: '2026-12-01', stream: 'offshore' },
  };
  const field = 'au-fees-partnerOffshoreStandardFeeConfirmedOn';
  expect(find(questions(draft), field)).toBeDefined();
  expect(set(draft, field, '2026-12-01').fees).toEqual({
    partnerOffshoreStandardFeeConfirmedOn: '2026-12-01',
  });
  // Step 1 asks for the partner fee category, not the confirmation.
  expect(find(questions(draft, 1), field)).toBeUndefined();
  expect(find(questions(draft, 1), 'au-fees-partnerCategory')).toBeDefined();
});

test('validation messages follow the locale and cover only what a scope asks', () => {
  const draft = {
    ...create(),
    dateOfBirth: '2030-01-01',
    visas: [{ subclass: 'bad' }] as never,
  };
  expect(machine.validateStep(draft, 0, 'en', today)).toEqual({
    'au-dateOfBirth': t('au.error.order', 'en'),
    'au-visas-0-subclass': t('au.form.required', 'en'),
    'au-visas-0-from': t('au.form.required', 'en'),
  });
  expect(machine.validateStep(draft, 0, 'zh-CN', today)).toMatchObject({
    'au-dateOfBirth': t('au.error.order'),
  });
  // The Resident Return visa reads only the partner lodgement date.
  const rrv: AustraliaDraft = {
    ...create(['AU-RRV']),
    partnerApplication: { lodged: '2026-01-01' } as never,
    dateOfBirth: '2030-01-01',
  };
  expect(machine.validateStep(rrv, 5, 'en', today)).toEqual({});
  expect(machine.validateStep(rrv, 0, 'en', today)).toEqual({});
  expect(
    machine.validateStep(
      { ...rrv, partnerApplication: { lodged: 'x' } as never },
      5,
      'en',
      today,
    ),
  ).toEqual({ 'au-partnerApplication-lodged': t('au.error.date', 'en') });
  expect(
    checkAustraliaStep({ ...create(), ...rrv, scope: undefined }, 5, true),
  ).toEqual({
    'au-partnerApplication-stream': 'au.form.required',
  });
  // Errors show on the questions of the step.
  expect(find(questions(draft), 'au-dateOfBirth')?.error).toBe(
    t('au.error.order', 'en'),
  );
});

test('active answers are the assessed answers, keys sorted, scoped ones pruned', () => {
  const draft: AustraliaDraft = {
    ...visitorDraft(),
    pathway: undefined,
    step: 3,
    completed: true,
    visitorEvidenceFrom: '2026-11-01',
    english: { passport: 'GB' },
    citizenship: {
      bornInAustraliaOrFormerCitizen: 'none',
      identity: 'confirmed',
    },
  };
  const active = machine.activeAnswers(draft);
  const expected: Partial<AustraliaDraft> = {
    ...activeAustraliaAnswers(draft),
  };
  delete expected.version;
  delete expected.step;
  delete expected.completed;
  expect(active).toEqual(expected);
  // Keys are sorted at every level, so equal answers serialise the same.
  expect(Object.keys(active)).toEqual(Object.keys(expected).sort());
  expect(Object.keys((active as AustraliaDraft).visas![0])).toEqual([
    'from',
    'subclass',
    'to',
    'visitorApplicationDate',
  ]);
  // Moving between steps changes nothing.
  expect(machine.activeAnswers({ ...draft, step: 0 })).toEqual(active);
  // A scope replaces the pathway and drops what it does not read.
  const scoped = machine.activeAnswers({
    ...draft,
    pathway: 'AU-190',
    scope: ['AU-CITIZENSHIP'],
  }) as AustraliaDraft;
  expect(scoped.scope).toEqual(['AU-CITIZENSHIP']);
  expect(scoped).not.toHaveProperty('pathway');
  expect(scoped).not.toHaveProperty('english');
  expect(scoped).not.toHaveProperty('locationAtApplication');
  expect(scoped.citizenship).toEqual({
    bornInAustraliaOrFormerCitizen: 'none',
    identity: 'confirmed',
  });
  // Citizenship reads no visitor evidence.
  expect(scoped.visas).toEqual([
    { subclass: '600', from: '2026-11-29', to: '2026-11-30' },
  ]);
});

// ---------- Results ----------

function citizenship(changes: object = {}): AustraliaDraft {
  return {
    ...create(['AU-CITIZENSHIP']),
    completed: true,
    dateOfBirth: '1985-02-02',
    firstArrival: '2023-06-01',
    visas: [
      { subclass: '482', from: '2023-06-01', to: '2025-06-30' },
      { subclass: '189', from: '2025-07-01' },
    ],
    trips: [],
    locationAtDecision: 'onshore',
    citizenship: {
      medicalBranch: 'none',
      permanentAtDecision: true,
      test: 'awaiting',
      character: 'confirmed',
      identity: 'confirmed',
      securityBar: false,
      currentCriminalBar: false,
      lastPrisonSentence: 'none',
      mostRecentCessation: 'never',
      confinementEnded: 'none',
      intention: 'reside',
      inAustraliaAtApproval: true,
      willingToPledge: true,
      ...changes,
    },
  };
}

function employerTrt(changes: object = {}): AustraliaDraft {
  return {
    ...create(['AU-186-TRT']),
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
      ...changes,
    },
    publicInterest,
  };
}

function regional(changes: object = {}): AustraliaDraft {
  return {
    ...create(['AU-191']),
    completed: true,
    dateOfBirth: '1990-01-01',
    firstArrival: '2024-12-01',
    visas: [{ subclass: '491', from: '2024-12-01' }],
    trips: [],
    locationAtApplication: 'onshore',
    locationAtDecision: 'onshore',
    noFurtherStay: 'clear',
    section48History: 'none',
    visaCompliance: 'complied',
    regional: {
      assessmentYears: [2025, 2026],
      regionalCondition: 'complied',
      changeNotice: 'complied',
      evidenceAndInterview: 'complied',
      ...changes,
    },
    fees: {
      pacificRegionalPassport: false,
      additionalAdults: 0,
      additionalMinors: 0,
    },
    publicInterest: { ...publicInterest, health: undefined },
  };
}

function partner(changes: object = {}): AustraliaDraft {
  return {
    ...create(['AU-PARTNER']),
    completed: true,
    simulationDate: '2026-06-01',
    dateOfBirth: '1990-01-01',
    firstArrival: '2024-01-01',
    visas: [{ subclass: '820', from: '2025-06-01' }],
    trips: [],
    locationAtApplication: 'onshore',
    locationAtDecision: 'onshore',
    noFurtherStay: 'clear',
    partnerApplication: {
      stream: 'onshore',
      lodged: '2024-11-01',
      longTermRelationship: false,
    },
    partner: {
      relationship: 'married',
      relationshipAtDecision: 'continuing',
      partnerAgeAtLodgement: 30,
      relationshipEvidenceAtLodgement: 'pending',
      eligiblePartnerStatus: true,
      priorSponsoredPeople: 0,
      lastRelevantPartnerApplication: 'none',
      parentVisaGrant: 'none',
      subclass204RestrictedAtLodgement: false,
      childOffenceBarApplies: false,
      relevantSentenceMonths: 0,
      consentToDisclosure: true,
      sponsorPoliceCheckIfRequested: true,
      sponsorshipApprovedInForce: true,
      onshoreStatus: 'substantive',
      noFurtherStay: 'clear',
      temporaryStageGranted: true,
      temporaryGrant: { basis: 'ordinary' },
      continuingSponsorship: true,
      ...changes,
    },
    fees: {
      pacificRegionalPassport: false,
      additionalAdults: 0,
      additionalMinors: 0,
      partnerCategory: 'ordinary',
    },
    publicInterest,
  };
}

function skilled(changes: Partial<AustraliaDraft> = {}): AustraliaDraft {
  return {
    ...create(['AU-189-PT', 'AU-190']),
    completed: true,
    dateOfBirth: '1982-05-01',
    firstArrival: '2023-12-01',
    visas: [{ subclass: '491', from: '2023-12-01' }],
    trips: [],
    locationAtApplication: 'onshore',
    locationAtDecision: 'onshore',
    permissibleOnshoreVisa: true,
    noFurtherStay: 'clear',
    section48History: 'none',
    regionalLockException: 'none',
    english: { passport: 'GB', test: 'none' },
    fees: {
      pacificRegionalPassport: false,
      additionalAdults: 0,
      additionalMinors: 0,
    },
    skills: {
      invitations: { 'AU-189-PT': 'awaiting', 'AU-190': 'awaiting' },
      occupationList: 'MLTSSL',
      assessment: { kind: 'positive', issued: '2026-10-01' },
      nomination: 'awaiting',
      points: {
        overseasMonths: 96,
        australianMonths: 24,
        professionalMonths: 0,
        education: 'bachelor',
        specialistStudyYears: 0,
        australianStudy: { qualifying: false },
        communityLanguageCredential: false,
        partner: 'singleOrAustralian',
      },
    },
    publicInterest,
    ...changes,
  };
}

const dates = (draft: AustraliaDraft) =>
  machine
    .run(draft, 'en', today)
    .columns[0].pathways.map(({ id, status, timeStatus, dates }) => ({
      id,
      status,
      timeStatus,
      dates: dates.map(({ type, date, writeBack, blockedBy }) => ({
        type,
        date,
        writeBack,
        blockedBy,
      })),
    }));
const timeOnly = (date: string, blockedBy: string[] = []) => ({
  type: 'timeOnly',
  date,
  writeBack: !blockedBy.length,
  blockedBy,
});

test('the result gives the column, typed dates and structured checks', () => {
  const result = machine.run(citizenship(), 'zh-CN', today);
  expect(result.policyAsOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(result.resultNotes).toEqual([t('au.result.timing')]);
  expect(result.columns).toMatchObject([
    {
      id: 'au.current-law-2026-11',
      title: '现行澳大利亚法律',
      ruleSet: { kind: 'LAW', status: 'CURRENT_LAW' },
    },
  ]);
  const [pathway] = result.columns[0].pathways;
  expect(pathway).toMatchObject({
    id: 'AU-CITIZENSHIP',
    status: 'UNKNOWN',
    timeStatus: 'FUTURE',
    dates: [
      {
        type: 'timeOnly',
        date: '2027-06-01',
        label: t('country.timeDate'),
        writeBack: true,
        blockedBy: [],
      },
    ],
  });
  // Checks carry their kind and resolved sources.
  const check = pathway.checks.find(({ id }) => id === 'AU-CIT-time-arrival');
  expect(check).toMatchObject({ kind: 'time', applicable: true });
  expect(check?.sources[0]).toMatchObject({
    srcId: 'SRC-061',
    kind: 'official',
  });
  expect(
    pathway.checks.find(({ id }) => id === 'AU-FEES-APPLICATION')?.kind,
  ).toBe('budget');
  expect(pathway.checks.find(({ id }) => id === 'AU-CIT-pledge')?.kind).toBe(
    'afterApproval',
  );
  // The web result is the same assessment.
  expect(australiaModule.run(citizenship(), 'zh-CN')).toEqual(
    australiaResult(citizenship(), 'zh-CN'),
  );
  // Every assessed condition met: a date the app can write back.
  const met = dates({
    ...citizenship({
      test: { correct: 20, valuesCorrect: 5 },
      policeCertificatesIfRequired: true,
    }),
    simulationDate: '2027-06-01',
  });
  expect(met).toEqual([
    {
      id: 'AU-CITIZENSHIP',
      status: 'MET',
      dates: [
        {
          type: 'requirementsMet',
          date: '2027-06-01',
          writeBack: true,
          blockedBy: [],
        },
      ],
    },
  ]);
  expect(
    machine.run(
      {
        ...citizenship({
          test: { correct: 20, valuesCorrect: 5 },
          policeCertificatesIfRequired: true,
        }),
      },
      'en',
      today,
    ).columns[0].pathways[0].dates,
  ).toEqual([
    {
      type: 'requirementsMet',
      date: '2027-06-01',
      label: t('au.result.earliest', 'en'),
      writeBack: true,
      blockedBy: [],
    },
  ]);
});

test.each([
  [
    'employer TRT',
    () => employerTrt(),
    () => employerTrt({ trtPrimaryVisa: false }),
    '2027-06-01',
    ['AU-186-TRT-primary-visa'],
  ],
  [
    'regional',
    () => regional(),
    () => regional({ regionalCondition: 'outside-region' }),
    '2027-12-01',
    ['AU-191-regional-activity'],
  ],
  [
    'partner',
    () => partner(),
    () => partner({ relationship: 'none' }),
    '2026-11-01',
    ['AU-PARTNER-relationship'],
  ],
  [
    'citizenship',
    () => citizenship(),
    () => citizenship({ securityBar: true }),
    '2027-06-01',
    ['AU-CIT-security'],
  ],
] as const)(
  'the %s template writes back a time-only date unless a structural barrier stands on it',
  (_, clear, barred, date, barriers) => {
    const [open] = dates(clear());
    expect(open.status).not.toBe('FUTURE');
    expect(open.timeStatus).toBe('FUTURE');
    expect(open.dates).toEqual([timeOnly(date)]);
    expect(dates(barred())[0].dates).toEqual([timeOnly(date, [...barriers])]);
  },
);

// The date takes the last 482 as renewed on time and a permanent visa as held
// in Australia after its travel facility, on the projected day too, so the
// date on it is no barrier (task 278). A bridging visa ends on its date.
test('the date on the last visa does not block the date projected past it', () => {
  const at = (draft: AustraliaDraft, visas: AustraliaDraft['visas']) =>
    dates({ ...draft, visas, section48History: 'qualifying-refusal' })[0].dates;
  expect(
    at(employerTrt(), [
      { subclass: '482', from: '2025-06-01', to: '2027-03-31' },
    ]),
  ).toEqual([timeOnly('2027-06-01')]);
  expect(
    at(employerTrt(), [
      { subclass: '482', from: '2025-06-01', to: '2026-10-31' },
      { subclass: 'bridging-trt', from: '2026-11-01', to: '2027-03-31' },
    ]),
  ).toEqual([]);
  const permanent: AustraliaDraft['visas'] = [
    { subclass: '482', from: '2023-06-01', to: '2025-06-30' },
    { subclass: '155', from: '2025-07-01', to: '2027-03-31' },
  ];
  expect(at(citizenship(), permanent)).toEqual([timeOnly('2027-06-01')]);
  // Nor does one that had passed by the simulation date.
  expect(
    at(citizenship(), [
      permanent[0],
      { subclass: '155', from: '2025-07-01', to: '2026-06-30' },
    ]),
  ).toEqual([timeOnly('2027-06-01')]);
  // Leaving after the travel facility ends the visa.
  expect(
    at(
      {
        ...citizenship(),
        trips: [{ departed: '2027-04-10', returned: '2027-04-20' }],
      },
      permanent,
    ),
  ).toEqual([]);
});

// australia-check.ts withNoFurtherStay: with the general 8503 answer blank, no
// per-visa evidence and no combined lodgement on another day, a visa pathway
// reads partner.noFurtherStay. A scope with the partner or Resident Return
// pathway keeps that answer, so its other visa pathways may differ from
// themselves alone; nothing else differs.
test('only the partner 8503 fallback makes a pathway differ from itself alone', () => {
  const base = {
    ...employerTrt(),
    noFurtherStay: undefined,
    partner: { noFurtherStay: 'barred' },
  } as AustraliaDraft;
  const trt = (draft: AustraliaDraft, scope: AuFullPathId[]) =>
    machine
      .run({ ...draft, scope }, 'en', today)
      .columns[0].pathways.find(({ id }) => id === 'AU-186-TRT')!;
  const alone = trt(base, ['AU-186-TRT']);
  const location = (pathway: typeof alone) =>
    pathway.checks.find(({ id }) => id === 'AU-lodgement-location')!.status;
  for (const other of ['AU-PARTNER', 'AU-RRV'] as const) {
    const withOther = trt(base, ['AU-186-TRT', other]);
    expect([location(alone), location(withOther)], other).toEqual([
      'UNKNOWN',
      'NOT_MET',
    ]);
    expect(
      withOther.checks.filter(({ id }) => id !== 'AU-lodgement-location'),
      other,
    ).toEqual(alone.checks.filter(({ id }) => id !== 'AU-lodgement-location'));
    // Without the fallback the pathway is the same byte for byte: the general
    // answer given, or the combined lodgement on another day.
    for (const draft of [
      { ...base, noFurtherStay: 'barred' },
      {
        ...base,
        partnerApplication: { lodged: '2026-10-01', stream: 'onshore' },
      },
    ] as AustraliaDraft[])
      expect(JSON.stringify(trt(draft, ['AU-186-TRT', other])), other).toBe(
        JSON.stringify(trt(draft, ['AU-186-TRT'])),
      );
  }
  // A scope without either pathway assesses each as on its own.
  const scope: AuFullPathId[] = [
    'AU-186-TRT',
    'AU-186-DE',
    'AU-189-PT',
    'AU-190',
    'AU-191',
    'AU-858',
    'AU-CITIZENSHIP',
  ];
  const together = machine.run({ ...base, scope }, 'en', today).columns[0]
    .pathways;
  for (const pathway of together)
    expect(JSON.stringify(pathway), pathway.id).toBe(
      JSON.stringify(
        machine.run(
          { ...base, scope: [pathway.id as AuFullPathId] },
          'en',
          today,
        ).columns[0].pathways[0],
      ),
    );
});

test('a transit visa bars the partner time-only date', () => {
  const transit = partner({ onshoreStatus: 'transit' });
  expect(
    machine
      .run(transit, 'en', today)
      .columns[0].pathways[0].checks.find(
        ({ id }) => id === 'AU-PARTNER-onshore-status',
      )?.status,
  ).toBe('NOT_MET');
  expect(dates(transit)[0].dates).toEqual([
    timeOnly('2026-11-01', ['AU-PARTNER-onshore-status']),
  ]);
});

// PIC 4003B and 186.212A: findings no wait cures (review210-agy1).
test.each([
  ['AU-186-TRT', '2027-06-01', (draft: AustraliaDraft) => draft],
  [
    'AU-186-DE',
    // Direct Entry dates the end of the regional lock.
    '2026-12-01',
    (draft: AustraliaDraft): AustraliaDraft => ({
      ...draft,
      scope: ['AU-186-DE'],
      firstArrival: '2023-12-01',
      visas: [{ subclass: '491', from: '2023-12-01' }],
      regionalLockException: 'none',
    }),
  ],
] as const)(
  'an adverse technology determination or sponsorship conduct bars the %s time-only date',
  (id, date, stream) => {
    const draft = (changes: object, criticalTechnology = 'cleared') =>
      stream({
        ...employerTrt(changes),
        publicInterest: { ...publicInterest, criticalTechnology },
      } as AustraliaDraft);
    expect(dates(draft({}))[0].dates).toEqual([timeOnly(date)]);
    expect(dates(draft({}, 'adverse'))[0].dates).toEqual([
      timeOnly(date, ['AU-PIC-TECHNOLOGY']),
    ]);
    expect(dates(draft({ sponsorshipConduct: 'adverse' }))[0].dates).toEqual([
      timeOnly(date, [`${id}-sponsor-conduct`]),
    ]);
    // A determination still pending, or conduct disregarded, is no bar.
    expect(
      dates(draft({ sponsorshipConduct: 'disregarded' }, 'pending'))[0].dates,
    ).toEqual([timeOnly(date)]);
  },
);

test('the skilled template dates each pathway, checking age on the day the lock ends', () => {
  expect(dates(skilled())).toEqual([
    {
      id: 'AU-189-PT',
      status: 'NOT_MET',
      timeStatus: 'FUTURE',
      dates: [timeOnly('2026-12-01')],
    },
    {
      id: 'AU-190',
      status: 'UNKNOWN',
      timeStatus: 'FUTURE',
      dates: [timeOnly('2026-12-01')],
    },
  ]);
  // Turning 45 before the regional lock ends bars both on that day, not today.
  const older = skilled({ dateOfBirth: '1981-11-28' });
  const run = machine.run(older, 'en', today).columns[0].pathways;
  expect(
    run.map(
      ({ checks }) => checks.find(({ id }) => id.endsWith('-age'))?.status,
    ),
  ).toEqual(['MET', 'MET']);
  expect(dates(older).map(({ dates }) => dates)).toEqual([
    [timeOnly('2026-12-01', ['AU-189-PT-age'])],
    [timeOnly('2026-12-01', ['AU-190-age'])],
  ]);
  // An invitation still awaited is preparation; an adverse security
  // assessment bars both.
  expect(
    dates(
      skilled({
        publicInterest: {
          ...publicInterest,
          securityAndForeignPolicy: 'adverse',
        },
      }),
    ).map(({ dates }) => dates[0].blockedBy),
  ).toEqual([['AU-PIC-SECURITY'], ['AU-PIC-SECURITY']]);
});

test('a barrier that ends before the time-only date does not block it', () => {
  // Released in March 2025: the two-year bar ends before June 2027.
  const ends = citizenship({
    lastPrisonSentence: {
      months: 13,
      firstFreeDay: '2025-03-01',
      seriousRepeatOffender: false,
    },
  });
  const [today_] = machine.run(ends, 'en', today).columns[0].pathways;
  expect(
    today_.checks.find(({ id }) => id === 'AU-CIT-criminal-bars')?.status,
  ).toBe('NOT_MET');
  expect(dates(ends)[0].dates).toEqual([timeOnly('2027-06-01')]);
  const later = citizenship({
    lastPrisonSentence: {
      months: 13,
      firstFreeDay: '2025-09-01',
      seriousRepeatOffender: false,
    },
  });
  expect(dates(later)[0].dates).toEqual([
    timeOnly('2027-06-01', ['AU-CIT-criminal-bars']),
  ]);
  // A sponsorship interval that ends before the partner wait.
  expect(
    dates(partner({ lastRelevantPartnerApplication: '2021-08-01' }))[0].dates,
  ).toEqual([timeOnly('2026-11-01')]);
  expect(
    dates(partner({ lastRelevantPartnerApplication: '2022-01-01' }))[0].dates,
  ).toEqual([timeOnly('2026-11-01', ['AU-PARTNER-sponsorship-history'])]);
});

test('barriers are listed for every pathway and preparation is never one', () => {
  expect(Object.keys(australiaBarriers).sort()).toEqual(
    [...AU_FULL_PATHWAYS].sort(),
  );
  const preparation =
    /PIC-HEALTH|PIC-POLICE|PIC-DEBT|PIC-VALUES|PIC-PASSPORT|location|FEES|instalment|english|invitation|nomination|assessment|tax-notices|evidence$|test|police|pledge/;
  for (const [id, barriers] of Object.entries(australiaBarriers))
    for (const barrier of barriers)
      if (barrier !== 'AU-191-evidence')
        expect(barrier, id).not.toMatch(preparation);
  // The Resident Return visa gives no time-only date.
  const rrv: AustraliaDraft = {
    ...create(['AU-RRV']),
    firstArrival: '2025-01-01',
    visas: [{ subclass: '189', from: '2025-01-01' }],
    trips: [],
    rrv: { status: 'current-pr', ties: 'none', familyBasis: 'none' },
  };
  expect(
    machine
      .run(rrv, 'en', today)
      .columns[0].pathways[0].dates.map(({ type }) => type),
  ).not.toContain('timeOnly');
});

// ---------- Stored drafts ----------

test('stored drafts restore intact, migrated, partly or not at all', () => {
  const draft = { ...citizenship(), step: 6 };
  const stored = machine.encodeStoredDraft(draft);
  expect(stored).toEqual({ country: 'au', draft });
  expect(
    machine.decodeStoredDraft(JSON.parse(JSON.stringify(stored)), today),
  ).toEqual({
    status: 'intact',
    draft,
    dropped: [],
  });
  // A web draft without a scope is intact too.
  const web = { ...visitorDraft(), completed: false };
  expect(
    machine.decodeStoredDraft({ country: 'au', draft: web }, today).status,
  ).toBe('intact');
  // The earlier unversioned form converts without loss.
  const legacy = {
    simulationDate: '2026-11-21',
    dateOfBirth: '1990-05-01',
    firstArrival: '2021-02-01',
    visas: [{ subclass: '482', from: '2021-02-01' }],
    trips: [],
    partner: false,
    hongKong: false,
  };
  expect(
    machine.decodeStoredDraft({ country: 'au', draft: legacy }, today),
  ).toMatchObject({
    status: 'migrated',
    draft: { version: 1, simulationDate: '2026-11-21', visas: legacy.visas },
    dropped: [],
  });
  for (const value of [
    null,
    { country: 'ca', draft },
    { country: 'au', draft: { ...draft, version: 2 } },
    { country: 'au', draft: { ...draft, scope: ['AU-MADE-UP'] } },
    { country: 'au', draft: { ...draft, scope: [] } },
    { country: 'au', draft: 'draft' },
    { country: 'au', draft: { unknown: true } },
  ])
    expect(machine.decodeStoredDraft(value, today)).toEqual({
      status: 'unreadable',
      dropped: [],
    });
  // Answers that no longer fit are dropped by question id.
  const damaged = {
    ...draft,
    simulationDate: 42,
    pathway: 'AU-190',
    noTrips: 'yes',
    visas: [
      draft.visas![0],
      'not a visa',
      { subclass: 'x', from: '2025-07-01', visitorWaiverConfirmedOn: ['x'] },
    ],
    trips: ['bad'],
    english: 'fluent',
    citizenship: {
      ...draft.citizenship,
      test: { correct: 'many' },
      identity: 'maybe',
    },
    // A partly typed or decimal year is a number to correct, not to drop.
    regional: { assessmentYears: [2024, 'x', 2025.5] },
  };
  const restored = machine.decodeStoredDraft(
    { country: 'au', draft: damaged },
    today,
  );
  expect(restored.status).toBe('partial');
  expect([...restored.dropped].sort()).toEqual(
    [
      'au-simulationDate',
      'au-pathway',
      'au-noTrips',
      'au-visas-1',
      'au-visas-2-subclass',
      'au-visas-2-visitorWaiver',
      'au-trips-0',
      'au-english',
      'au-citizenship-test-correct',
      'au-citizenship-identity',
      'au-regional-assessmentYears-1',
    ].sort(),
  );
  expect(restored.draft).toMatchObject({
    simulationDate: today,
    scope: ['AU-CITIZENSHIP'],
    visas: [draft.visas![0], { from: '2025-07-01' }],
    citizenship: { test: {} },
    regional: { assessmentYears: [2024, 2025.5] },
  });
  expect(restored.draft).not.toHaveProperty('pathway');
  // Rows that could not be read are not a confirmation of none.
  expect(restored.draft).not.toHaveProperty('trips');
  // A finished draft that fails a step it shows is reopened.
  expect(restored.draft?.completed).toBe(false);
  const unfinished = machine.decodeStoredDraft(
    {
      country: 'au',
      draft: { ...draft, dateOfBirth: '2030-01-01' },
    },
    today,
  );
  expect(unfinished).toMatchObject({
    status: 'partial',
    draft: { completed: false, dateOfBirth: '2030-01-01' },
    dropped: [],
  });
  // An empty nomination list stays a confirmation of none.
  const employer = machine.decodeStoredDraft(
    {
      country: 'au',
      draft: {
        ...create(['AU-186-TRT']),
        employer: { nominations: {}, exemption: 'nope' },
      },
    },
    today,
  );
  expect(employer).toMatchObject({
    status: 'partial',
    draft: { employer: { nominations: {} } },
    dropped: ['au-employer-exemption'],
  });
});

test('share links and web drafts are read strictly and lose their scope', () => {
  const draft = { ...citizenship(), step: 6 };
  const web = australiaModule.decodeDraft(draft);
  expect(web).toBeDefined();
  expect(web).not.toHaveProperty('scope');
  expect(
    australiaModule.decodeDraft({ ...draft, english: 'fluent' }),
  ).toBeUndefined();
});

// ---------- Text ----------

test('every step, section, question and option has its text in both languages', () => {
  const drafts = [
    {
      ...visitorDraft(),
      pathway: undefined,
      noTrips: true,
      english: { test: {}, education: {} },
      employer: { nominations: { 'AU-186-TRT': {} } },
      skills: { invitations: { 'AU-189-PT': {}, 'AU-190': {} } },
      innovation: { invitation: {} },
      citizenship: { test: {}, lastPrisonSentence: {}, scv: {} },
      partnerApplication: { lodged: '2026-11-30', stream: 'onshore' },
      regional: { assessmentYears: [null] },
      fees: { paperReturnApplication: true },
    } as never as AustraliaDraft,
    ...AU_FULL_PATHWAYS.map((id) => create([id])),
  ];
  for (const locale of ['zh-CN', 'en'] as const)
    for (const draft of drafts) {
      const steps = machine.steps(draft, locale, today);
      const texts = steps.flatMap((step) => [
        step.title,
        step.hint ?? '',
        ...step.sections.flatMap(({ title, hint }) => [
          title ?? '-',
          hint ?? '-',
        ]),
        ...all(questions(draft, step.step, locale)).flatMap((question) => [
          question.label,
          question.hint ?? '-',
          ...('options' in question && question.options
            ? question.options.map(({ label }) => label)
            : []),
          ...(question.type === 'date' && question.alternatives
            ? question.alternatives.map(({ label }) => label)
            : []),
        ]),
      ]);
      for (const text of texts) {
        expect(text).toBeTruthy();
        expect(text).not.toMatch(/\bau\.|undefined|\{[a-zA-Z]+\}/);
        if (locale === 'en') expect(text).not.toMatch(/[一-鿿]/);
      }
    }
});

// ---------- Pruning ----------

// Every answer a draft holds outside the visa and travel records, with
// values that read differently, and the step that asks for it.
interface Leaf {
  step: number;
  path: string[];
  values: unknown[];
}
function leaves(
  step: number,
  fields: AustraliaField[],
  path: string[],
): Leaf[] {
  return fields.flatMap((field): Leaf[] => {
    const at = [...path, field.name];
    const leaf = (values: unknown[]) => [{ step, path: at, values }];
    switch (field.type) {
      case 'pathway':
      case 'list':
        return [];
      case 'boolean':
        return leaf([true, false]);
      // The first, middle and last options.
      case 'choice':
        return leaf([
          ...new Set([
            field.options[0],
            field.options[field.options.length >> 1],
            field.options.at(-1),
          ]),
        ]);
      case 'date':
        return leaf(['2016-03-01', '2026-10-01']);
      case 'null-date':
        return leaf([null, '2020-01-01']);
      case 'status-date':
        return leaf([...field.literals, '2021-05-01']);
      case 'number':
      case 'integer':
        return leaf([0, 150000]);
      case 'scores':
        return leaf([
          [9, 9, 9, 9],
          [5, 6, 7, 8],
        ]);
      case 'year-list':
        return leaf([[2024, 2025, 2026], []]);
      case 'group':
        return leaves(step, field.fields, at);
      case 'union-group':
        return [
          ...leaf([...field.literals, {}]),
          ...leaves(step, field.fields, at),
        ];
    }
  });
}
const answerLeaves = australiaStepRecords.flatMap(({ step, record, fields }) =>
  leaves(
    step,
    fields.filter(({ name }) => name !== 'simulationDate'),
    record,
  ),
);

function setAt(record: object, path: string[], value: unknown): never {
  const [key, ...rest] = path;
  const answers = record as Record<string, unknown>;
  const inner = answers[key];
  return {
    ...answers,
    [key]: rest.length
      ? setAt(
          typeof inner === 'object' && inner && !Array.isArray(inner)
            ? inner
            : {},
          rest,
          value,
        )
      : value,
  } as never;
}
const valueAt = (record: object, path: string[]) =>
  path.reduce<unknown>(
    (value, key) =>
      typeof value === 'object' && value
        ? (value as Record<string, unknown>)[key]
        : undefined,
    record,
  );

// Drafts that bring up the time records, visitor visa evidence, fees and
// fallbacks of every pathway: every answer given (two ways, and in the fee
// verification extension), almost none, or answers confirmed as none.
const temporaryHistory: Partial<AustraliaDraft> = {
  simulationDate: today,
  dateOfBirth: '1990-01-01',
  firstArrival: '2019-01-01',
  visas: [
    {
      subclass: '600',
      from: '2019-01-01',
      to: '2019-03-31',
      visitorApplicationDate: '2018-12-01',
    },
    { subclass: '482', from: '2019-04-01', to: '2022-12-31' },
    { subclass: '491', from: '2023-01-01' },
  ],
  trips: [{ departed: '2021-03-01', returned: '2021-03-20' }],
};
const permanentHistory: Partial<AustraliaDraft> = {
  simulationDate: today,
  dateOfBirth: '1980-06-01',
  firstArrival: '2018-02-01',
  visas: [
    { subclass: '485', from: '2018-02-01', to: '2020-01-31' },
    { subclass: '189', from: '2020-02-01' },
  ],
  trips: [{ departed: '2024-01-01', returned: '2024-02-01' }],
};
const filled = (history: object, pick: (values: unknown[]) => unknown) =>
  answerLeaves.reduce<AustraliaDraft>(
    (draft, { path, values }) => setAt(draft, path, pick(values)),
    { ...create(), ...history } as AustraliaDraft,
  );
// After the fee tables were first checked, up to the day they were verified
// through, 189 and 190 also read the Functional English answers for the second
// instalment, and the partner pathway the standard fee confirmation for its
// lodgement.
const extension = auCharges.verifiedThrough.value;
const extended = filled(
  { ...temporaryHistory, simulationDate: extension },
  (v) => v.at(-1),
);
const feeExtension: AustraliaDraft = {
  ...extended,
  // An adult, whose own second instalment is assessed.
  dateOfBirth: temporaryHistory.dateOfBirth,
  firstArrival: temporaryHistory.firstArrival,
  partnerApplication: { ...extended.partnerApplication!, lodged: extension },
  fees: { ...extended.fees, partnerOffshoreStandardFeeConfirmedOn: extension },
};
// The points test from 1 July 2027, with the study its regional answer needs.
const newPointsTest: AustraliaDraft = setAt(
  filled(
    {
      ...temporaryHistory,
      simulationDate:
        australiaFull2026_11.values.skilledPointsReform.value.newTestFrom,
    },
    (v) => v.at(-1),
  ),
  ['skills', 'points', 'australianStudy'],
  { qualifying: true, academicYears: 2, calendarMonths: 16 },
);
const almostNoAnswers: AustraliaDraft = {
  ...create(),
  ...temporaryHistory,
  partnerApplication: { lodged: '2026-10-01', stream: 'onshore' },
  partner: { noFurtherStay: 'barred' },
};
const baseDrafts: [string, AustraliaDraft][] = [
  ['every answer, temporary visas', filled(temporaryHistory, (v) => v[0])],
  ['every answer, permanent visa', filled(permanentHistory, (v) => v.at(-1))],
  ['every answer, fee verification extension', feeExtension],
  ['every answer, new points test', newPointsTest],
  ['almost no answers', almostNoAnswers],
  // Empty lists and nomination list, null dates and literal answers.
  [
    'answers confirmed as none',
    {
      ...create(),
      dateOfBirth: '1990-01-01',
      firstArrival: '2019-01-01',
      visas: [],
      trips: [],
      english: { education: 'none', test: 'none' },
      fees: { citizenship: { previousApplicationWithTest: 'none' } },
      employer: { nominations: {} },
      regional: { assessmentYears: [], hongKongOnlySince: null },
      partner: {
        lastRelevantPartnerApplication: 'none',
        parentVisaGrant: 'none',
      },
      citizenship: {
        lastPrisonSentence: 'none',
        mostRecentCessation: 'never',
        confinementEnded: 'none',
      },
      publicInterest: {
        integrity: {
          identityEstablished: true,
          accurateDocuments: true,
          lastIdentityRefusal: null,
          lastDocumentRefusal: null,
        },
        removedOn: null,
      },
    },
  ],
];

const webDraft = (draft: AustraliaDraft, id: AuFullPathId) => ({
  ...draft,
  scope: undefined,
  pathway: id,
});
const assessed = (draft: AustraliaDraft) =>
  JSON.stringify(evaluateAustraliaFull(australiaRequest(draft, 'en')));

test('the fee verification extension draft reaches the answers read only then', () => {
  expect(extension > auFeesFirstCheckedOn).toBe(true);
  const result = (draft: AustraliaDraft, id: AuFullPathId) =>
    assessed(webDraft(draft, id));
  for (const id of ['AU-189-PT', 'AU-190'] as const)
    expect(
      result(setAt(feeExtension, ['english', 'education'], 'none'), id),
      id,
    ).not.toBe(result(feeExtension, id));
  const unconfirmed = setAt(
    feeExtension,
    ['fees', 'partnerOffshoreStandardFeeConfirmedOn'],
    undefined,
  );
  expect(result(unconfirmed, 'AU-PARTNER')).not.toBe(
    result(feeExtension, 'AU-PARTNER'),
  );
});

/**
 * No hidden answer changes the result. A given answer changes to the other end
 * of its values, a blank one to both ends. The draft with almost no answers,
 * where the most answers are read, changes them one at a time; the others
 * change them all at once, and one at a time only to name the answer that was
 * read after all.
 */
function expectUnread(
  base: AustraliaDraft,
  hidden: Leaf[],
  toRequest: (draft: AustraliaDraft) => AuFullRequest,
) {
  const asked = JSON.stringify(toRequest(base));
  const result = (draft: AustraliaDraft) =>
    JSON.stringify(evaluateAustraliaFull(toRequest(draft)));
  const expected = result(base);
  const changes = hidden.map(({ path, values }) => {
    const given = JSON.stringify(valueAt(base, path));
    const others = values.filter((value) => JSON.stringify(value) !== given);
    const ends =
      given === undefined
        ? [...new Set([others[0], others.at(-1)])]
        : [others.at(given === JSON.stringify(values[0]) ? -1 : 0)];
    return { path, ends };
  });
  const together = [0, -1].map((end) =>
    changes.reduce<AustraliaDraft>(
      (draft, { path, ends }) => setAt(draft, path, ends.at(end)),
      base,
    ),
  );
  // Hidden answers do reach the assessment.
  for (const draft of together)
    expect(JSON.stringify(toRequest(draft))).not.toBe(asked);
  if (
    base !== almostNoAnswers &&
    together.every((draft) => result(draft) === expected)
  )
    return;
  for (const { path, ends } of changes)
    for (const value of ends) {
      const draft = setAt(base, path, value);
      // An answer the web leaves out of the request is not read.
      if (JSON.stringify(toRequest(draft)) === asked) continue;
      expect(
        result(draft),
        `${path.join('.')} = ${JSON.stringify(value)}`,
      ).toBe(expected);
    }
  for (const draft of together)
    expect(result(draft), 'all hidden answers together').toBe(expected);
}

// A scoped draft hides only answers its pathways do not read: on the web,
// where a draft for one pathway keeps every answer of the steps it shows,
// no hidden answer changes that pathway's result.
test.each(
  AU_FULL_PATHWAYS.flatMap((id) =>
    baseDrafts.map(([name, draft]) => [id, name, draft] as const),
  ),
)(
  'answers hidden from a %s draft never change its result (%s)',
  (id, _, base) => {
    const webSteps = australiaSteps(webDraft(base, id)).map(({ step }) => step);
    expectUnread(
      base,
      answerLeaves.filter(
        ({ step, path }) =>
          !australiaFieldShown([id], path) && webSteps.includes(step),
      ),
      (draft) => australiaRequest(webDraft(draft, id), 'en'),
    );
    // The scoped draft assesses exactly what the web draft does.
    const scoped = { ...base, pathway: undefined, scope: [id] };
    expect(JSON.stringify(australiaResult(scoped, 'en'))).toBe(
      JSON.stringify(australiaResult(webDraft(base, id), 'en')),
    );
    expect(JSON.stringify(machine.run(scoped, 'en', today))).toBe(
      JSON.stringify(
        machine.run(webDraft(base, id) as AustraliaDraft, 'en', today),
      ),
    );
    // Its assessed answers hold nothing it hides.
    const active = machine.activeAnswers(scoped);
    for (const { path } of answerLeaves)
      if (!australiaFieldShown([id], path))
        expect(valueAt(active, path), path.join('.')).toBeUndefined();
  },
);

test.each(
  Object.entries(templates).flatMap(([name, scope]) =>
    baseDrafts.map(([base, draft]) => [name, base, scope, draft] as const),
  ),
)(
  'each pathway of the %s template assesses as on its own (%s)',
  (_, __, scope, base) => {
    const scoped = { ...base, pathway: undefined, scope };
    const result = machine.run(scoped, 'en', today).columns[0].pathways;
    expect(result.map(({ id }) => id)).toEqual(scope);
    for (const pathway of result)
      expect(JSON.stringify(pathway)).toBe(
        JSON.stringify(
          machine.run(
            { ...scoped, scope: [pathway.id as AuFullPathId] },
            'en',
            today,
          ).columns[0].pathways[0],
        ),
      );
  },
);

// The same for a scope of several pathways: on a web draft for every pathway,
// which keeps every answer, assessed for the scope's pathways only, no answer
// the scope hides changes any of their results.
const unscoped = (draft: AustraliaDraft) => ({
  ...draft,
  scope: undefined,
  pathway: undefined,
});
const requestFor = (draft: AustraliaDraft, scope: AuFullPathId[]) => ({
  ...australiaRequest(unscoped(draft), 'en'),
  pathways: scope,
});
test.each(
  (
    [
      ['AU-189-PT', 'AU-190'],
      ['AU-186-TRT', 'AU-PARTNER'],
    ] as AuFullPathId[][]
  ).flatMap((scope) =>
    baseDrafts.flatMap(([name, draft]) =>
      // One test per step that hides answers, to keep each one short.
      [
        ...new Set(
          answerLeaves
            .filter(({ path }) => !australiaFieldShown(scope, path))
            .map(({ step }) => step),
        ),
      ].map((step) => [scope.join(' + '), name, step, scope, draft] as const),
    ),
  ),
)(
  'answers hidden from a %s draft never change its results (%s, step %i)',
  (_, __, step, scope, base) => {
    expectUnread(
      base,
      answerLeaves.filter(
        (leaf) => leaf.step === step && !australiaFieldShown(scope, leaf.path),
      ),
      (draft) => requestFor(draft, scope),
    );
  },
);
