import {
  PT_NATIONALITY_ROUTES,
  PT_PERMIT_KINDS,
  ptAmendedNationalityRegulation,
  ptAsksProtectionApplication,
  ptAsksProtectionContinuity,
  ptAsksProtectionGrant,
  ptCategoryOn,
  ptFamilyRenewalEvidenceUse,
  ptInvestmentProcedure,
  ptLapsedCard,
  ptLongTermProcedure,
  ptNationalityLaw,
  ptPermanentProcedure,
  ptRenewedLate,
  ptTitleBeforeGrant,
  type PtFreeMovementEvidence,
  type PtFullRequest,
  type PtInvestment,
  type PtInvestmentEvidence,
  type PtLanguageEvidence,
  type PtLongTermEvidence,
  type PtMeansEvidence,
  type PtOfficialReview,
  type PtPartnerEvidence,
  type PtRenewalEvidence,
  type PtResidenceEvidence,
} from '@uk-immigration/engine/portugal';
import type { ptFormZh } from '../i18n/countries/portugal-form';
import { enteredDate } from './dates';

type Suffix<P extends string> =
  Extract<
    keyof typeof ptFormZh,
    `pt.${P}.${string}`
  > extends `pt.${P}.${infer S}`
    ? S
    : never;
export type PtFieldLabel = Suffix<'field'>;
export type PtHint = Suffix<'hint'>;
export type PtSectionId = Suffix<'section'>;

export const PT_TARGETS = [
  'naturalisation',
  'permanent',
  'long-term',
  'investment',
  'renewal',
  'free-movement',
  'partner',
] as const;
export type PtTarget = (typeof PT_TARGETS)[number];

export const ptPathwayByTarget = {
  naturalisation: 'PT-NATURALISATION',
  permanent: 'PT-PERMANENT',
  'long-term': 'PT-EU-LONG-TERM',
  investment: 'PT-GOLDEN-VISA',
  renewal: 'PT-TEMPORARY-RENEWAL',
  'free-movement': 'PT-FREE-MOVEMENT-PERMANENT',
  partner: 'PT-PARTNER-NATIONALITY',
} as const satisfies Record<PtTarget, string>;
export type PortugalPathwayId = (typeof ptPathwayByTarget)[PtTarget];

interface When {
  name: string;
  values: readonly unknown[];
}

export type PortugalField = {
  name: string;
  label: PtFieldLabel;
  hint?: PtHint;
  required?: boolean;
  // Shown only while a sibling answer in the same record has one of these values.
  when?: When;
  show?: (draft: PtSectionDraft, editing: boolean) => boolean;
  // Something that has happened: on or before the simulation date.
  filed?: boolean;
  // Not before the application, a sibling date with this name.
  after?: string;
} & (
  | {
      type:
        'boolean' | 'dated-boolean' | 'date' | 'number' | 'integer' | 'percent';
    }
  | {
      type: 'choice' | 'multi';
      options: readonly string[];
      // Option labels are `pt.option.<set>.<value>`.
      set: string;
    }
  | { type: 'group' | 'list'; fields: PortugalField[] }
);

interface Extra {
  name?: string;
  hint?: PtHint;
  required?: boolean;
  when?: When;
  show?: PortugalField['show'];
  filed?: boolean;
  after?: string;
}

const base = (label: PtFieldLabel, extra: Extra = {}) => ({
  ...extra,
  name: extra.name ?? label,
  label,
});
const bool = (label: PtFieldLabel, extra?: Extra): PortugalField => ({
  ...base(label, extra),
  type: 'boolean',
});
const familyRefugeeSponsor: PortugalField = {
  name: 'familyRefugeeSponsor',
  label: 'familyRefugeeSponsor',
  hint: 'familyRefugeeSponsor',
  type: 'dated-boolean',
};
const date = (label: PtFieldLabel, extra?: Extra): PortugalField => ({
  ...base(label, extra),
  type: 'date',
});
const number = (label: PtFieldLabel, extra?: Extra): PortugalField => ({
  ...base(label, extra),
  type: 'number',
});
const integer = (label: PtFieldLabel, extra?: Extra): PortugalField => ({
  ...base(label, extra),
  type: 'integer',
});
const percent = (label: PtFieldLabel, extra?: Extra): PortugalField => ({
  ...base(label, extra),
  type: 'percent',
});
const choice = (
  label: PtFieldLabel,
  options: readonly string[],
  extra?: Extra & { set?: string },
): PortugalField => ({
  ...base(label, extra),
  type: 'choice',
  options,
  set: extra?.set ?? label,
});
const multi = (
  label: PtFieldLabel,
  options: readonly string[],
): PortugalField => ({ ...base(label), type: 'multi', options, set: label });
const group = (
  label: PtFieldLabel,
  fields: PortugalField[],
  extra?: Extra,
): PortugalField => ({ ...base(label, extra), type: 'group', fields });
const list = (
  label: PtFieldLabel,
  fields: PortugalField[],
  extra?: Extra,
): PortugalField => ({ ...base(label, extra), type: 'list', fields });
const on = (name: string, ...values: unknown[]): When => ({ name, values });

const reviews = [
  'clear',
  'barred',
  'pending',
] as const satisfies readonly PtOfficialReview[];
const review = (label: PtFieldLabel, extra?: Extra) =>
  choice(label, reviews, { ...extra, set: 'review' });
const compliance = [
  'compliant',
  'recognized-arrangement',
  'exempt',
  'arrears',
  'pending',
] as const satisfies readonly NonNullable<PtResidenceEvidence['tax']>[];
const tripRows = [
  date('departed', { required: true }),
  date('returned', { required: true }),
];

const languageKinds = [
  'accepted',
  'ciple',
  'pla',
  'portuguese-school',
  'foreign-portuguese-school',
  'basic-course',
  'pan',
  'recognized-ple-test',
  'dual-certificate',
  'other',
  'none',
] as const satisfies readonly PtLanguageEvidence['kind'][];
const languageFields = [
  choice('languageKind', languageKinds, { name: 'kind' }),
  bool('languageRecognized', {
    name: 'recognized',
    when: on(
      'kind',
      'pla',
      'basic-course',
      'portuguese-school',
      'foreign-portuguese-school',
      'recognized-ple-test',
      'dual-certificate',
    ),
  }),
  choice('languageLevel', ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], {
    name: 'level',
    when: on('kind', 'pla', 'basic-course'),
  }),
  integer('schoolYears', { when: on('kind', 'portuguese-school') }),
  number('courseHours', { when: on('kind', 'dual-certificate') }),
  bool('accommodationRequested', { when: on('kind', 'none') }),
];

export const basicFields = [
  date('simulationDate', { required: true, hint: 'simulationDate' }),
  choice('route', PT_NATIONALITY_ROUTES, { required: true, hint: 'route' }),
  date('birthDate', { hint: 'birthDate' }),
];

export const historyFields = [
  list(
    'permits',
    [
      choice('permitKind', PT_PERMIT_KINDS, { name: 'kind', required: true }),
      date('permitFrom', { name: 'from', required: true }),
      date('permitTo', { name: 'to', hint: 'permitTo' }),
    ],
    { required: true, hint: 'permits' },
  ),
  list('trips', tripRows, { required: true, hint: 'trips' }),
];

function usesOldSentenceTotal(draft: PtSectionDraft, editing: boolean) {
  const oldAndPending = (date?: string) =>
    enteredDate(date ?? '') &&
    ptNationalityLaw(draft.simulationDate, date) === 'old';
  const partnerFiling = draft.partner.pendingApplication;
  return (
    (draft.targets.includes('naturalisation') &&
      oldAndPending(draft.pendingApplication)) ||
    (draft.targets.includes('partner') &&
      (oldAndPending(partnerFiling) ||
        (editing && !enteredDate(partnerFiling ?? ''))))
  );
}

const crime = group('crime', [
  review('crimeReview', { name: 'review' }),
  choice('crimeRecord', ['none', 'conviction'], { name: 'record' }),
  ...(
    [
      bool('crimeFinal', { name: 'final' }),
      bool('crimeImprisonment', { name: 'imprisonment' }),
      bool('crimeEffective', { name: 'effective' }),
      number('crimeYears', { name: 'years', hint: 'crimeYears' }),
      number('crimeTotalYears', {
        name: 'totalYears',
        hint: 'crimeTotalYears',
        show: usesOldSentenceTotal,
      }),
      bool('punishableInPortugal'),
      choice('crimeCategory', ['specified-serious-offence', 'other'], {
        name: 'category',
      }),
      bool('suspendedOrRehabilitationUnclear'),
    ] satisfies PortugalField[]
  ).map((field) => ({ ...field, when: on('record', 'conviction') })),
]);

const regions = [
  'mainland',
  'madeira',
  'azores',
] as const satisfies readonly NonNullable<PtMeansEvidence['region']>[];
const meansSources = [
  'employment',
  'self-employment',
  'pension',
  'savings',
  'scholarship',
  'support',
  'contributory-benefit',
  'solidarity-benefit',
  'other',
] as const satisfies readonly NonNullable<PtMeansEvidence['sources']>[number][];

const investmentKinds = [
  'jobs',
  'research',
  'culture',
  'fund',
  'company',
  'legacy',
] as const satisfies readonly PtInvestment['kind'][];
const investmentOption = group(
  'investmentOption',
  [
    choice('investmentKind', investmentKinds, {
      name: 'kind',
      hint: 'investmentKind',
    }),
    integer('jobs', { when: on('kind', 'jobs') }),
    bool('lowDensity', { when: on('kind', 'jobs', 'research', 'culture') }),
    number('eur', {
      when: on('kind', 'research', 'culture', 'fund', 'company'),
    }),
    bool('recipientQualified', { when: on('kind', 'research', 'culture') }),
    number('maturityYears', { when: on('kind', 'fund') }),
    percent('portugalShare', { when: on('kind', 'fund') }),
    bool('portugueseLaw', { when: on('kind', 'fund') }),
    choice('transaction', ['incorporation', 'capital-increase'], {
      when: on('kind', 'company'),
    }),
    integer('permanentJobsCreated', { when: on('kind', 'company') }),
    integer('jobsMaintained', { when: on('kind', 'company') }),
    integer('permanentJobsMaintained', { when: on('kind', 'company') }),
    bool('jobPeriodConfirmed', { when: on('kind', 'company') }),
    bool('portugueseCompany', { when: on('kind', 'company') }),
    choice('historicalType', ['capital', 'property', 'renovation'], {
      when: on('kind', 'legacy'),
    }),
    date('originalApplication', { when: on('kind', 'legacy') }),
    bool('protectedProceeding', { when: on('kind', 'legacy') }),
    review('transition', { when: on('kind', 'legacy') }),
  ],
  { name: 'investment' },
);

const ariProcedures = [
  'grant',
  'renew',
  'convert',
  'replace-permanent',
] as const satisfies readonly PtInvestmentEvidence['operation'][];
const grant = on('operation', 'grant');
const protectionBasis = on('basis', 'international-protection');

function familyRenewalFields(procedure: 'investment' | 'renewal') {
  const use = (draft: PtSectionDraft) =>
    procedure === 'investment'
      ? ptFamilyRenewalEvidenceUse(draft, procedure)
      : ordinaryFamilyRenewalUse(draft);
  const showHousingAndMeans = (draft: PtSectionDraft) =>
    use(draft).requiresHousingAndMeans;
  const showIntegration = (draft: PtSectionDraft) =>
    use(draft).requiresIntegration;
  return [
    bool('familyNotAttributable', {
      hint: 'familyNotAttributable',
      show: (draft) => use(draft).applies === true,
    }),
    choice('familyHousing', ['meets', 'not-met', 'unclear'], {
      hint: 'familyHousing',
      show: showHousingAndMeans,
    }),
    choice('familyMeasures', ['completed', 'exempted', 'not-completed'], {
      show: showIntegration,
    }),
    bool('familyKnowledgeAccepted', { show: showIntegration }),
    bool('familyMeansWithoutSupport', { show: showHousingAndMeans }),
  ];
}

function ordinaryFamilyRenewalUse(draft: PtSectionDraft) {
  const { renewal, permits } = draft;
  if (renewal.purpose !== 'family-reunification')
    return ptFamilyRenewalEvidenceUse(draft, 'renewal');
  const entered = (date?: string) =>
    enteredDate(date ?? '') ? date : undefined;
  return ptFamilyRenewalEvidenceUse(
    {
      ...draft,
      permits: permits
        ?.filter(({ from }) => entered(from))
        .map((card) => ({
          ...card,
          to: entered(card.to),
        })),
      renewal: {
        ...renewal,
        filedOn: entered(renewal.filedOn),
        receiptIssuedOn: entered(renewal.receiptIssuedOn),
        paymentProofIssuedOn: entered(renewal.paymentProofIssuedOn),
      },
    },
    'renewal',
  );
}

/** A path from the draft root to the record a section edits. */
export type PtPath = readonly string[];

export interface PortugalSection {
  // The first two steps show their questions without collapsible sections.
  id: PtSectionId | 'basics' | 'history' | 'receipt';
  path: PtPath;
  fields: PortugalField[];
  show?: (draft: PtSectionDraft) => boolean;
  evidenceDate?: (draft: PtSectionDraft) => string | undefined;
}

/**
 * The category is answered for the permit held on the assessment date. Once
 * that date is changed, `currentCategoryOn` keeps the one it was answered for.
 */
export type PtLongTermAnswers = PtLongTermEvidence & {
  currentCategoryOn?: string;
};

// The answers a section may depend on. Kept structural to avoid a cycle with the draft module.
export interface PtSectionDraft {
  simulationDate: string;
  targets: readonly PtTarget[];
  scope?: readonly PortugalPathwayId[];
  route?: PtFullRequest['route'];
  permits?: PtFullRequest['permits'];
  trips?: PtFullRequest['trips'];
  pendingApplication?: PtFullRequest['pendingApplication'];
  permanentOperation?: PtFullRequest['permanentOperation'];
  longTerm: PtLongTermAnswers;
  investment: PtInvestmentEvidence;
  renewal: PtRenewalEvidence;
  freeMovement: PtFreeMovementEvidence;
  partner: PtPartnerEvidence;
}

/** A date that is incomplete or out of range is blank when choosing questions. */
export const portugalQuestionDraft = (draft: PtSectionDraft) =>
  draft.simulationDate && !enteredDate(draft.simulationDate)
    ? { ...draft, simulationDate: '' }
    : draft;

const has = (target: PtTarget) => (draft: PtSectionDraft) =>
  draft.targets.includes(target);

/**
 * The ARI procedure the questions after it are for. The web requires that
 * answer. A scoped draft may leave it blank: the procedure its cards imply
 * then decides which questions show, and is never written to the draft.
 */
export const ariProcedure = (draft: PtSectionDraft) =>
  draft.investment.operation ??
  (draft.scope &&
    ptInvestmentProcedure(portugalQuestionDraft(draft)).operation);
const ariProcedureIs =
  (...procedures: PtInvestmentEvidence['operation'][]) =>
  (draft: PtSectionDraft) =>
    procedures.includes(ariProcedure(draft));

// DL 234/2026 adds questions to the nationality routes, and replaces two on
// the partner's, from its start.
const amendedNaturalisation = (draft: PtSectionDraft) =>
  ptAmendedNationalityRegulation(
    draft.simulationDate,
    draft.pendingApplication,
  );
const amendedPartner = (draft: PtSectionDraft) =>
  ptAmendedNationalityRegulation(
    draft.simulationDate,
    draft.partner.pendingApplication,
  );
const earlierPartner = (draft: PtSectionDraft) => !amendedPartner(draft);

const asksResidence = (draft: PtSectionDraft) =>
  draft.targets.some(
    (target) =>
      target === 'permanent' ||
      target === 'long-term' ||
      target === 'investment' ||
      target === 'renewal',
  );
// The residence step asks for the same household.
const ownHousehold = { show: (draft: PtSectionDraft) => !asksResidence(draft) };

function usesAccommodation(draft: PtSectionDraft) {
  if (draft.targets.includes('renewal')) return true;
  if (draft.targets.includes('long-term')) {
    const { operation } = ptLongTermProcedure(draft);
    if (operation === 'grant' || operation === 'recover') return true;
  }
  const investment = draft.targets.includes('investment')
    ? ptInvestmentProcedure(draft).operation
    : undefined;
  if (investment === 'grant' || investment === 'renew') return true;
  // Conversion reads the permanent residence assessment.
  const permanent = draft.targets.includes('permanent');
  return (
    (permanent || investment === 'convert') &&
    ptPermanentProcedure({
      ...draft,
      permanentOperation: permanent ? draft.permanentOperation : undefined,
    }).operation === 'grant'
  );
}

function countsYears(draft: PtSectionDraft, editing: boolean) {
  const { operation } = draft.investment;
  return draft.targets.some(
    (target) =>
      target === 'naturalisation' ||
      target === 'permanent' ||
      target === 'long-term' ||
      // Conversion reads the permanent residence assessment. The ARI
      // procedure question is on a later page.
      (target === 'investment' &&
        (operation === 'convert' || (editing && operation === undefined))),
  );
}
// Whether the time after a temporary card ended may count depends on its
// renewal. The renewal step asks for the same receipt.
const asksPendingRenewal = (draft: PtSectionDraft, editing: boolean) =>
  !draft.targets.includes('renewal') &&
  countsYears(draft, editing) &&
  ptLapsedCard(draft) !== undefined;
const asksBetweenCards = (draft: PtSectionDraft, editing: boolean) =>
  countsYears(draft, editing) && ptRenewedLate(draft).length > 0;
/** That answer as it stands on the assessment date (see ptCategoryOn). */
export function categoryNow({
  permits = [],
  simulationDate,
  longTerm,
}: PtSectionDraft) {
  const { currentCategory, currentCategoryOn = simulationDate } = longTerm;
  return currentCategory && enteredDate(simulationDate)
    ? ptCategoryOn(
        {
          permits,
          simulationDate: currentCategoryOn,
          longTerm,
        },
        simulationDate,
      )
    : currentCategory;
}

// Whether the answers shown speak of international protection, held or claimed:
// a permit entered as temporary may then be one of its own kinds.
export const speaksOfProtection = (draft: PtSectionDraft) =>
  draft.targets.includes('long-term') &&
  (draft.longTerm.basis === 'international-protection' ||
    (draft.longTerm.basis === 'blue-card' &&
      !!draft.longTerm.qualifyingProtectionGranted) ||
    categoryNow(draft) === 'protection-pending');
// The permit entered that begins before the grant of the protection it is or may
// be for (see ptTitleBeforeGrant).
export const permitBeforeGrant = ({
  permits = [],
  longTerm,
}: PtSectionDraft) =>
  enteredDate(longTerm.protectionGrantedOn ?? '') &&
  enteredDate(longTerm.protectionApplicationDate ?? '')
    ? ptTitleBeforeGrant({
        permits: permits.filter(({ from }) => enteredDate(from)),
        longTerm,
      })
    : undefined;
// The dates of protection, where the years depend on them. That is worked out
// once for each draft: the questions are listed several times over for every
// answer, and the iOS app runs this without a JIT compiler.
function asked(asks: (request: PtFullRequest) => boolean) {
  const known = new WeakMap<PtSectionDraft, boolean>();
  return (draft: PtSectionDraft) => {
    const { simulationDate, route = 'other', renewal, longTerm } = draft;
    const { permits = [], trips = [] } = draft;
    // Dates still being typed, or with a year that cannot be right, are left
    // out.
    const answer =
      known.get(draft) ??
      (enteredDate(simulationDate) &&
        asks({
          simulationDate,
          route,
          permits: permits
            .filter(({ from }) => enteredDate(from))
            .map((permit) => ({
              ...permit,
              to: enteredDate(permit.to ?? '') ? permit.to : undefined,
            })),
          trips: trips.filter(
            ({ departed, returned }) =>
              enteredDate(departed) && enteredDate(returned),
          ),
          renewal,
          longTerm: {
            ...longTerm,
            protectionApplicationDate: enteredDate(
              longTerm.protectionApplicationDate ?? '',
            )
              ? longTerm.protectionApplicationDate
              : undefined,
          },
        }));
    known.set(draft, answer);
    return answer;
  };
}
const asksProtectionApplication = asked(ptAsksProtectionApplication);
const besideApplication = asked((request) =>
  ptAsksProtectionContinuity(request, true),
);
const asksProtectionContinuity = (draft: PtSectionDraft) =>
  asksProtectionApplication(draft) && besideApplication(draft);
const asksProtectionGrant = asked(ptAsksProtectionGrant);

export interface PortugalStep {
  title: Extract<keyof typeof ptFormZh, `pt.form.step${string}`>;
  show: (draft: PtSectionDraft) => boolean;
  sections: PortugalSection[];
}

export const portugalSteps: PortugalStep[] = [
  {
    title: 'pt.form.step0',
    show: () => true,
    sections: [{ id: 'basics', path: [], fields: basicFields }],
  },
  {
    title: 'pt.form.step1',
    show: (draft) => draft.targets.some((target) => target !== 'partner'),
    sections: [
      { id: 'history', path: [], fields: historyFields },
      {
        id: 'receipt',
        path: ['renewal'],
        fields: [
          bool('processedBetweenCards', {
            hint: 'processedBetweenCards',
            show: asksBetweenCards,
          }),
          date('receiptIssuedOn', {
            hint: 'receiptIssuedOn',
            show: asksPendingRenewal,
          }),
        ],
      },
    ],
  },
  {
    title: 'pt.form.step2',
    show: (draft) =>
      draft.targets.includes('naturalisation') ||
      draft.targets.includes('partner'),
    sections: [
      {
        id: 'natFiling',
        path: [],
        show: has('naturalisation'),
        fields: [
          date('pendingApplication', {
            hint: 'pendingApplication',
            filed: true,
          }),
          date('residenceApplied', { hint: 'residenceApplied' }),
          choice('emancipation', ['recognized', 'none', 'uncertain'], {
            hint: 'emancipation',
          }),
          date('emancipationFrom', { when: on('emancipation', 'recognized') }),
        ],
      },
      {
        id: 'natStatus',
        path: ['nationality'],
        show: has('naturalisation'),
        fields: [
          bool('statelessRecognized'),
          choice('statelessRecognitionBasis', ['lei-47-2026', 'other'], {
            hint: 'statelessRecognitionBasis',
            when: on('statelessRecognized', true),
          }),
          bool('officialPortugueseCountryNational', {
            hint: 'officialPortugueseCountryNational',
          }),
          bool('bornInOfficialPortugueseCountry'),
          bool('languagePresumptionDisputed'),
        ],
      },
      {
        id: 'natLanguage',
        path: ['nationality'],
        show: has('naturalisation'),
        fields: [
          group('nationalityLanguage', languageFields, { name: 'language' }),
          bool('newLanguageAccepted'),
          bool('cultureAccepted'),
          bool('civicsAccepted'),
          choice('declaration', ['completed', 'willing', 'refused']),
          bool('declarationReadAloud', {
            hint: 'declarationReadAloud',
            when: on('declaration', 'completed'),
            show: amendedNaturalisation,
          }),
        ],
      },
      {
        id: 'natMeans',
        path: ['nationality'],
        show: has('naturalisation'),
        fields: [
          multi('meansSources', meansSources),
          bool('meansEvidenceAvailable'),
          bool('nationalityDocuments', { name: 'documentsReady' }),
        ],
      },
      {
        id: 'natIncome',
        path: ['nationality', 'means'],
        show: (draft) =>
          draft.targets.includes('naturalisation') &&
          draft.route !== 'stateless' &&
          amendedNaturalisation(draft),
        fields: [
          number('incomeBeforeFilingEur', { hint: 'incomeBeforeFilingEur' }),
          choice('region', regions, ownHousehold),
          integer('otherAdults', ownHousehold),
          integer('dependantChildren', ownHousehold),
          number('monthlyStandardEur', { hint: 'monthlyStandardEur' }),
        ],
      },
      {
        id: 'natReview',
        path: ['nationality'],
        fields: [crime, review('security'), review('sanctions')],
      },
    ],
  },
  {
    title: 'pt.form.step3',
    show: asksResidence,
    sections: [
      {
        id: 'resProcedure',
        path: [],
        show: has('permanent'),
        fields: [
          choice('permanentOperation', ['grant', 'replace', 'retain'], {
            hint: 'operation',
          }),
        ],
      },
      {
        id: 'resMeans',
        path: ['residence', 'means'],
        fields: [
          choice('region', regions),
          integer('otherAdults'),
          integer('dependantChildren'),
          number('monthlyEligibleEur', { hint: 'monthlyEligibleEur' }),
          number('confirmedMonthlyMinimumEur', {
            hint: 'confirmedMonthlyMinimumEur',
          }),
          integer('supportedMonths'),
          bool('stable'),
          bool('solidarityReliance'),
          review('officialAssessment'),
        ],
      },
      {
        id: 'resHome',
        path: ['residence'],
        fields: [
          choice('accommodation', ['documented', 'alternative-proof', 'none'], {
            // The long-term and ARI procedure questions are on later pages.
            show: (draft, editing) =>
              usesAccommodation(draft) ||
              (editing &&
                ((draft.targets.includes('long-term') &&
                  draft.longTerm.operation === undefined) ||
                  (draft.targets.includes('investment') &&
                    draft.investment.operation === undefined))),
          }),
          choice('healthCoverage', [
            'sns-proof',
            'valid-insurance',
            'number-only',
            'unverified-policy',
            'none',
          ]),
          group('residenceLanguage', languageFields, { name: 'language' }),
        ],
      },
      {
        id: 'resCompliance',
        path: ['residence'],
        fields: [
          choice('tax', compliance, { set: 'compliance' }),
          choice('socialSecurity', compliance, { set: 'compliance' }),
          bool('travelDocumentValid'),
          bool('criminalRecordAvailable'),
          review('statusCancellation'),
        ],
      },
      {
        id: 'resSentence',
        path: ['residence', 'criminalSentence'],
        fields: [
          choice('sentenceScope', ['complete', 'uncertain'], { name: 'scope' }),
          number('totalYears', { hint: 'totalYears' }),
          bool('permanentWindowVerified'),
          list('convictions', [
            date('convictionDate', { name: 'date', required: true }),
            number('convictionYears', { name: 'years', required: true }),
            bool('fallsUnderPortugueseRule'),
            bool('suspended'),
            bool('expresslyCountedSuspendedOffence', {
              when: on('suspended', true),
            }),
          ]),
        ],
      },
      {
        id: 'resRefusal',
        path: ['residence', 'generalRefusal'],
        fields: [
          review('refusalReview', { name: 'review' }),
          bool('sisAlert'),
          bool('ucfeExclusion'),
          number('longestFinalPortuguesePrisonYears'),
          integer('comparablePortugueseConvictions'),
        ],
      },
      {
        id: 'resFees',
        path: ['residence', 'fees'],
        fields: [
          choice('feeColumn', ['left', 'right'], { name: 'column' }),
          choice('feeExemption', ['confirmed', 'unresolved', 'none'], {
            name: 'exemption',
          }),
          bool('feePaid', { name: 'paid' }),
        ],
      },
    ],
  },
  {
    title: 'pt.form.step4',
    show: has('long-term'),
    sections: [
      {
        id: 'ltProcedure',
        path: ['longTerm'],
        fields: [
          choice(
            'longTermOperation',
            ['grant', 'replace', 'retain', 'recover'],
            { name: 'operation', hint: 'operation' },
          ),
          choice(
            'longTermBasis',
            ['ordinary', 'international-protection', 'blue-card'],
            { name: 'basis' },
          ),
          choice('currentCategory', [
            'qualifying',
            'study',
            'temporary-protection',
            'protection-pending',
            'seasonal',
            'posted-or-temporary-services',
            'diplomatic',
          ] satisfies NonNullable<PtLongTermEvidence['currentCategory']>[]),
        ],
      },
      {
        id: 'ltProtection',
        path: ['longTerm'],
        // Protection also decides the fee exemption on a blue-card basis.
        show: (draft) =>
          draft.longTerm.basis === 'international-protection' ||
          draft.longTerm.basis === 'blue-card',
        fields: [
          date('protectionApplicationDate', {
            when: protectionBasis,
            show: asksProtectionApplication,
          }),
          bool('qualifyingProtectionGranted'),
          bool('protectionContinuityVerified', {
            hint: 'protectionContinuityVerified',
            when: protectionBasis,
            show: asksProtectionContinuity,
          }),
          date('protectionGrantedOn', {
            hint: 'protectionGrantedOn',
            show: asksProtectionGrant,
            filed: true,
            after: 'protectionApplicationDate',
          }),
          review('protectionWithdrawal', { when: protectionBasis }),
        ],
      },
      {
        id: 'ltBlueCard',
        path: ['longTerm', 'blueCard'],
        show: (draft) => draft.longTerm.basis === 'blue-card',
        fields: [
          bool('issuedByPortugal'),
          date('continuousQualifyingEuFrom'),
          date('continuousPortugueseBlueCardFrom'),
          bool('staysVerified'),
          list('blueCardEuAbsences', tripRows, {
            name: 'euAbsences',
            hint: 'euAbsences',
          }),
        ],
      },
      {
        id: 'ltReview',
        path: ['longTerm'],
        fields: [
          list('acceptedWorkPostings', tripRows, {
            hint: 'acceptedWorkPostings',
          }),
          review('longTermPublicOrder', { name: 'publicOrder' }),
          review('memberStateChecks'),
        ],
      },
      {
        id: 'ltLoss',
        path: ['longTerm'],
        show: (draft) => ptLongTermProcedure(draft).operation !== 'grant',
        fields: [
          choice('lossReason', [
            'none',
            'absence',
            'fraud',
            'expulsion',
            'another-state',
          ]),
          review('lossReview'),
          review('lossException'),
          bool('formerBlueCard'),
          list('longTermEuAbsences', tripRows, {
            name: 'euAbsences',
            hint: 'euAbsences',
          }),
        ],
      },
    ],
  },
  {
    title: 'pt.form.step5',
    show: has('investment'),
    sections: [
      {
        id: 'invProcedure',
        path: ['investment'],
        fields: [
          // A scoped draft may leave the procedure to its cards (ariProcedure).
          choice('investmentOperation', ariProcedures, {
            name: 'operation',
            required: true,
            show: (draft) => !draft.scope,
          }),
          choice('investmentOperation', ariProcedures, {
            name: 'operation',
            hint: 'investmentOperation',
            show: (draft) => !!draft.scope,
          }),
          choice('holder', ['investor', 'family']),
        ],
      },
      {
        id: 'invFamily',
        path: ['investment'],
        show: (draft) =>
          draft.investment.holder === 'family' &&
          (ariProcedure(draft) === 'grant' ||
            ptInvestmentProcedure(draft).operation === 'renew'),
        fields: [
          choice('sponsorAriStatus', ['approved', 'pending', 'refused'], {
            when: grant,
          }),
          bool('sponsorAriValid', { when: grant }),
          bool('relationshipContinues'),
          bool('familyEvidenceAccepted'),
          bool('filedBeforeFamilyRule', {
            hint: 'filedBeforeFamilyRule',
            show: (draft) =>
              ptFamilyRenewalEvidenceUse(draft, 'investment').usesFilingVersion,
          }),
          ...familyRenewalFields('investment'),
          choice('familyApplicationChannel', ['abroad', 'in-portugal'], {
            when: grant,
          }),
        ],
      },
      {
        id: 'invRefugeeSponsor',
        path: ['investment'],
        evidenceDate: (draft) =>
          ptFamilyRenewalEvidenceUse(draft, 'investment').assessmentDate,
        fields: [familyRefugeeSponsor],
      },
      {
        id: 'invEntry',
        path: ['investment'],
        show: ariProcedureIs('grant'),
        fields: [
          choice('entry', [
            'schengen-visa',
            'visa-free',
            'other-legal',
            'irregular',
          ]),
          bool('lawfullyInPortugal'),
          date('firstEntry'),
          date('regularizedOn', { hint: 'regularizedOn' }),
          review('entryReview'),
          bool('visaRefusalGround'),
          choice('socialRegistration', [
            'registered',
            'not-required',
            'missing',
          ]),
        ],
      },
      {
        id: 'invReview',
        path: ['investment'],
        show: ariProcedureIs('grant'),
        fields: [
          bool('qualifyingConviction'),
          number('convictionMaximumYears', {
            when: on('qualifyingConviction', true),
          }),
          review('admissionReview'),
          review('healthReview'),
          bool('domesticImmigrationAlert'),
          bool('euRestrictiveMeasure'),
        ],
      },
      {
        id: 'invDocuments',
        path: ['investment'],
        show: ariProcedureIs('grant', 'renew'),
        fields: [
          date('foreignRecordDate', { when: grant }),
          date('accompanyingTaxEvidenceDate', { when: grant }),
          bool('investmentDocuments', { name: 'documentsReady' }),
        ],
      },
      {
        id: 'invInvestment',
        path: ['investment'],
        show: (draft) =>
          draft.investment.holder !== 'family' &&
          ariProcedureIs('grant', 'renew')(draft),
        fields: [
          investmentOption,
          date('investedOn', { when: grant }),
          bool('commercialVehicleQualified', { when: grant }),
          bool('realEstateExposure', { when: grant }),
          bool('investmentEvidenceAccepted', { when: grant }),
        ],
      },
      {
        id: 'invRenewal',
        path: ['investment'],
        show: ariProcedureIs('renew'),
        fields: [
          choice('maintenance', ['maintained', 'ended', 'changed']),
          review('investmentReview'),
        ],
      },
      {
        id: 'invPermanent',
        path: ['investment'],
        show: ariProcedureIs('convert', 'replace-permanent'),
        fields: [review('permanentTerms')],
      },
    ],
  },
  {
    title: 'pt.form.step6',
    show: (draft) =>
      draft.targets.includes('renewal') ||
      (draft.targets.includes('investment') && ariProcedure(draft) === 'renew'),
    sections: [
      {
        id: 'renFiling',
        path: ['renewal'],
        // Renewing a golden visa takes only the dates that show when it was
        // filed. The history step may have asked for the receipt already.
        fields: [
          date('filedOn', { hint: 'filedOn', filed: true }),
          bool('lateSubmissionAccepted', {
            hint: 'lateSubmissionAccepted',
            show: has('renewal'),
          }),
          date('receiptIssuedOn', {
            show: (draft, editing) => !asksPendingRenewal(draft, editing),
          }),
          date('receiptExtendedThrough', { show: has('renewal') }),
          date('paymentProofIssuedOn', { hint: 'paymentProofIssuedOn' }),
          date('releasedOn', { hint: 'releasedOn', show: has('renewal') }),
        ],
      },
      {
        id: 'renPurpose',
        path: ['renewal'],
        show: has('renewal'),
        fields: [
          choice('purpose', [
            'employment',
            'self-employment',
            'highly-qualified',
            'study',
            'research',
            'entrepreneur',
            'labour-integration',
            'blue-card',
            'family-reunification',
            'other',
          ] satisfies NonNullable<PtRenewalEvidence['purpose']>[]),
          bool('purposeEvidence'),
          ...familyRenewalFields('renewal'),
          bool('studyInterruptionAccepted', { when: on('purpose', 'study') }),
          bool('studyEnrolled', { when: on('purpose', 'study') }),
          bool('studyProgress', { when: on('purpose', 'study') }),
          bool('feesAndInternshipEvidence', { when: on('purpose', 'study') }),
        ],
      },
      {
        id: 'renRefugeeSponsor',
        path: ['renewal'],
        show: has('renewal'),
        evidenceDate: (draft) => ordinaryFamilyRenewalUse(draft).assessmentDate,
        fields: [familyRefugeeSponsor],
      },
      {
        id: 'renReview',
        path: ['renewal'],
        fields: [
          bool('residencePermitCancelled'),
          bool('servingSentence'),
          bool('expulsionOrdered', { when: on('servingSentence', true) }),
          choice('contumacia', ['none', 'lifted', 'active']),
          review('renewalPublicOrder', { name: 'publicOrder' }),
          bool('euRestrictiveMeasure'),
        ],
      },
    ],
  },
  {
    title: 'pt.form.step7',
    show: has('free-movement'),
    sections: [
      {
        id: 'fmStatus',
        path: ['freeMovement'],
        fields: [
          choice('freeMovementOperation', ['grant', 'retain'], {
            name: 'operation',
          }),
          date('permanentRightAcquiredOn', {
            hint: 'permanentRightAcquiredOn',
          }),
          choice(
            'applicant',
            ['eu-eea-swiss', 'third-country-family', 'andorra', 'other'],
            { hint: 'applicant' },
          ),
          choice(
            'freeMovementBasis',
            ['ordinary', 'retained-family', 'early-worker', 'early-family'],
            { name: 'basis' },
          ),
        ],
      },
      {
        id: 'fmFamily',
        path: ['freeMovement'],
        fields: [
          choice('relationship', [
            'spouse',
            'partner',
            'descendant',
            'ascendant',
            'other-family',
          ]),
          bool('relationshipVerified'),
          review('otherFamilyPermission', {
            when: on('relationship', 'other-family'),
          }),
          bool('sponsorEligible'),
          bool('accompaniesOrJoins'),
          bool('dependant'),
          date('derivedResidenceFrom'),
          bool('qualifyingResidenceWithSponsor'),
          bool('sponsorResidenceBasisEstablished'),
        ],
      },
      {
        id: 'fmResidence',
        path: ['freeMovement'],
        fields: [
          date('continuousResidenceFrom'),
          list(
            'absences',
            [
              ...tripRows,
              choice('absenceReason', ['ordinary', 'military', 'justified'], {
                name: 'reason',
              }),
              bool('absenceAccepted', { name: 'accepted' }),
            ],
            { hint: 'absences' },
          ),
          bool('expulsionExecuted'),
          review('historicalBasisReview'),
          choice('residenceBasis', [
            'worker',
            'self-employed',
            'student',
            'self-sufficient',
            'family',
            'retained-worker',
          ]),
          bool('identityAtEntryValid'),
          bool('enrolledInRecognizedSchool', {
            when: on('residenceBasis', 'student'),
          }),
          bool('sufficientResources'),
          bool('healthInsuranceRequired'),
          bool('healthInsuranceCovered'),
          bool('workerStatusRetained', {
            when: on('residenceBasis', 'retained-worker'),
          }),
        ],
      },
      {
        id: 'fmRetained',
        path: ['freeMovement'],
        show: (draft) => draft.freeMovement.basis === 'retained-family',
        fields: [
          choice('retentionEvent', [
            'death',
            'departure',
            'divorce',
            'annulment',
            'partnership-ended',
          ]),
          bool('retainedAsSchoolChildOrCarer'),
          choice('retainedBasis', [
            'worker',
            'self-employed',
            'resources-and-insurance',
            'qualifying-household',
            'none',
          ]),
        ],
      },
      {
        id: 'fmEarlyWorker',
        path: ['freeMovement', 'earlyWorker'],
        show: (draft) => draft.freeMovement.basis === 'early-worker',
        fields: [
          choice(
            'earlyReason',
            ['retirement', 'permanent-disability', 'cross-border'],
            { name: 'reason' },
          ),
          date('retiredOn', { when: on('reason', 'retirement') }),
          bool('retirementQualifies', { when: on('reason', 'retirement') }),
          bool('selfEmployedWithoutPension', {
            when: on('reason', 'retirement'),
          }),
          date('ceasedWorkOn', { when: on('reason', 'permanent-disability') }),
          bool('occupationalBenefit', {
            when: on('reason', 'permanent-disability'),
          }),
          bool('otherMemberStateWork', { when: on('reason', 'cross-border') }),
          date('otherMemberStateWorkFrom', {
            when: on('reason', 'cross-border'),
          }),
          bool('returnsWeekly', { when: on('reason', 'cross-border') }),
          date('earlyResidenceFrom', { name: 'continuousResidenceFrom' }),
          date('creditedWorkFrom'),
          bool('portuguesePartnerException'),
        ],
      },
      {
        id: 'fmEarlyFamily',
        path: ['freeMovement', 'earlyFamily'],
        show: (draft) => draft.freeMovement.basis === 'early-family',
        fields: [
          bool('residedInPortugalWithWorker'),
          bool('workerEarlyRight'),
          bool('workerDiedWhileWorking'),
          date('workerResidenceFrom'),
          date('deathDate'),
          bool('occupationalDeath'),
          bool('survivorLostPortugueseNationality'),
        ],
      },
      {
        id: 'fmDocuments',
        path: ['freeMovement'],
        fields: [
          choice(
            'freeMovementDocuments',
            [
              'standard',
              'accepted-alternative',
              'missing-or-expired',
            ] satisfies NonNullable<PtFreeMovementEvidence['documents']>[],
            {
              name: 'documents',
            },
          ),
          review('publicRestrictions'),
          choice('feeMode', ['digital', 'in-person', 'urgent', 'address-only']),
          bool('freeMovementFeePaid', { name: 'feePaid' }),
        ],
      },
    ],
  },
  {
    title: 'pt.form.step8',
    show: has('partner'),
    sections: [
      {
        id: 'partnerRelationship',
        path: ['partner'],
        fields: [
          choice(
            'partnerKind',
            ['marriage', 'civil-partnership', 'none'] satisfies NonNullable<
              PtPartnerEvidence['kind']
            >[],
            {
              name: 'kind',
            },
          ),
          date('relationshipFrom'),
          bool('current'),
          bool('portuguesePartner'),
          date('partnerPortugueseSince', { hint: 'partnerPortugueseSince' }),
          bool('registrationAccepted', {
            when: on('kind', 'marriage'),
            show: earlierPartner,
          }),
          bool('marriageRegistered', {
            hint: 'marriageRegistered',
            when: on('kind', 'marriage'),
            show: amendedPartner,
          }),
          bool('courtRecognition', {
            when: on('kind', 'civil-partnership'),
            show: earlierPartner,
          }),
          bool('courtDecisionFinal', {
            hint: 'courtDecisionFinal',
            when: on('kind', 'civil-partnership'),
            show: amendedPartner,
          }),
          date('partnerStatementDate', {
            when: on('kind', 'civil-partnership'),
          }),
          date('partnerPending', {
            name: 'pendingApplication',
            hint: 'partnerPending',
            filed: true,
          }),
        ],
      },
      {
        id: 'partnerOpposition',
        path: ['partner'],
        fields: [
          bool('effectiveLinksEvidence'),
          bool('commonPortugueseChild'),
          review('connectionReview'),
          choice('foreignService', [
            'none',
            'technical-or-compulsory',
            'nontechnical-or-voluntary',
            'unclear',
          ]),
          review('serviceReview'),
          bool('partnerDocuments', { name: 'documentsReady' }),
        ],
      },
    ],
  },
];

export function fieldShown(field: PortugalField, record: object) {
  return (
    !field.when ||
    field.when.values.includes(
      (record as Record<string, unknown>)[field.when.name],
    )
  );
}
