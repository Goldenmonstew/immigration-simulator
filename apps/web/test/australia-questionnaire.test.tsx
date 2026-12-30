import { isValidElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { AustraliaQuestions } from '../app/australia/simulate/fields';
import AustraliaSimulatePage from '../app/australia/simulate/page';
import styles from '../app/simulate/form.module.css';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import {
  activeAustraliaAnswers,
  australiaSteps,
  type AustraliaDraft,
} from '../lib/australia-draft';
import { australiaModule as au } from '../lib/australia-module';
import {
  citizenshipExemptionFields,
  citizenshipFields,
  employerCommonFields,
  englishFields,
  feeFields,
  innovationFields,
  nominationFields,
  partnerApplicationField,
  partnerFields,
  publicInterestFields,
  regionalFields,
  rrvFields,
  skillsFields,
  step0Fields,
  withAustraliaPolicy,
  type AustraliaField,
} from '../lib/australia-fields';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import { draftStorage } from '../lib/storage';
import { readWhatIfDraft } from '../lib/whatif';

// Capture each rendered control's change handler by its id.
const fields = new Map<
  string,
  (event: { target: { value: string } }) => void
>();
vi.mock('../app/simulate/field', async (original) => {
  const { Field } = await original<typeof import('../app/simulate/field')>();
  return {
    Field: (props: Parameters<typeof Field>[0]) => {
      if (
        isValidElement<{
          onChange: (event: { target: { value: string } }) => void;
        }>(props.children)
      )
        fields.set(props.id, props.children.props.onChange);
      return <Field {...props} />;
    },
  };
});

function form(
  draft: AustraliaDraft,
  update: (patch: Partial<AustraliaDraft>) => void = () => {},
  errors = {},
  locale: 'zh-CN' | 'en' = 'zh-CN',
) {
  fields.clear();
  return renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {AustraliaSimulatePage().props.children({ draft, errors, update })}
    </LocaleContext>,
  );
}

function editField(draft: AustraliaDraft, id: string, value: string) {
  let next = draft;
  form(draft, (patch) => {
    next = { ...draft, ...patch };
  });
  const change = fields.get(id);
  if (!change) throw new Error(`No field ${id}`);
  change({ target: { value } });
  return next;
}

const status = (draft: AustraliaDraft, pathway: string, id: string) =>
  au
    .run(draft, 'zh-CN')
    .columns[0].pathways.find((p) => p.id === pathway)
    ?.checks.find((c) => c.id === id)?.status;

test.each([undefined, false, true] as const)(
  'RRV paper expiry, sharing and local retention for exemption answer %s',
  (exempt) => {
    const date = '2026-11-30';
    const evidence = {
      paperReturnChargeExempt: exempt,
      paperReturnChargeEvidenceDate: date,
    };
    const start: AustraliaDraft = {
      ...au.createDraft(),
      completed: true,
      step: 1,
      pathway: 'AU-RRV',
      simulationDate: date,
      fees: { pacificRegionalPassport: false },
    };
    const exemptionField = 'au-fees-paperReturnChargeExemption';
    const paper = editField(start, 'au-fees-paperReturnApplication', 'yes');
    const answered = editField(
      paper,
      exemptionField + '-paperReturnChargeExempt',
      exempt === undefined ? '' : exempt ? 'yes' : 'no',
    );
    const draft = editField(
      answered,
      exemptionField + '-paperReturnChargeEvidenceDate',
      date,
    );
    expect(draft.fees?.paperReturnChargeExemption).toEqual(evidence);
    const budget = (value: AustraliaDraft) =>
      au
        .run(value, 'en')
        .columns[0].pathways[0].checks.find(
          (check) => check.id === 'AU-FEES-APPLICATION',
        )!;
    for (const [changes, showPaper, sharedEvidence, expected] of [
      [
        {},
        true,
        exempt !== undefined,
        exempt === false ? '1,555' : exempt ? '1,475' : undefined,
      ],
      [{ simulationDate: '2026-12-01' }, true, exempt !== undefined, undefined],
      [{ rrv: { status: 'former-citizen' } }, false, false, '1,475'],
      [
        { fees: { ...draft.fees, paperReturnApplication: false } },
        false,
        false,
        '1,475',
      ],
      [{ pathway: 'AU-858' }, false, false, undefined],
    ] as const) {
      const current: AustraliaDraft = { ...draft, ...changes };
      const field = exemptionField + '-paperReturnChargeExempt';
      const html = form(current, undefined, {}, 'en');
      expect(fields.has(field)).toBe(showPaper);
      if (showPaper) {
        expect(html).toContain('1994-09-01');
        expect(html).toContain('8503, 8534 or 8535');
      }
      const shared = decodeDraft(au, encodeDraft(au, current))!;
      expect(shared.fees?.paperReturnChargeExemption).toEqual(
        sharedEvidence ? evidence : undefined,
      );
      if (
        current.pathway === 'AU-858' ||
        current.rrv?.status === 'former-citizen'
      ) {
        expect(fields.has('au-fees-paperReturnApplication')).toBe(false);
        expect(shared.fees?.paperReturnApplication).toBeUndefined();
      }
      expect(budget(shared)).toEqual(budget(current));
      expect(budget(shared).status).toBe(expected ? 'MET' : 'UNKNOWN');
      if (expected)
        expect(budget(shared).explanation).toContain(
          'Each application costs AUD ' + expected,
        );
      expect(
        au.decodeDraft(JSON.parse(JSON.stringify(current)))?.fees
          ?.paperReturnChargeExemption?.paperReturnChargeEvidenceDate,
      ).toBe(date);
    }
  },
);

test.each(['onshore', 'offshore'] as const)(
  'the %s standard partner tariff confirmation follows the actual combined lodgement',
  (stream) => {
    // The last day before the next fee indexation still asks for it.
    const date = '2027-06-30';
    const onshore = stream === 'onshore';
    const field = onshore
      ? 'partnerOnshoreStandardFeeConfirmedOn'
      : 'partnerOffshoreStandardFeeConfirmedOn';
    const otherField = onshore
      ? 'partnerOffshoreStandardFeeConfirmedOn'
      : 'partnerOnshoreStandardFeeConfirmedOn';
    const id = 'au-fees-' + field;
    const draft: AustraliaDraft = {
      ...au.createDraft(),
      completed: true,
      step: 5,
      pathway: 'AU-PARTNER',
      simulationDate: date,
      partnerApplication: { lodged: date, stream },
      fees: {
        pacificRegionalPassport: false,
        additionalAdults: 0,
        additionalMinors: 0,
        partnerCategory: 'ordinary',
      },
    };
    const edited = editField(draft, id, date);
    expect(edited.fees?.[field]).toBe(date);
    for (const [lodged, selectedStream, show, active] of [
      [date, stream, true, true],
      ['2026-11-30', stream, true, false],
      [date, onshore ? 'offshore' : 'onshore', false, false],
    ] as const) {
      const current: AustraliaDraft = {
        ...edited,
        simulationDate: '2027-07-02',
        partnerApplication: { lodged, stream: selectedStream },
      };
      form(current);
      expect(fields.has(id)).toBe(show);
      const shared = decodeDraft(au, encodeDraft(au, current))!;
      expect(shared.fees?.[field]).toBe(show ? date : undefined);
      expect(au.run(shared, 'en')).toEqual(au.run(current, 'en'));
      expect(status(shared, 'AU-PARTNER', 'AU-FEES-APPLICATION')).toBe(
        active ? 'MET' : 'UNKNOWN',
      );
      expect(current.fees?.[field]).toBe(date);
    }
    const withOtherStream = {
      ...edited,
      fees: { ...edited.fees, [otherField]: date },
    };
    expect(decodeDraft(au, encodeDraft(au, withOtherStream))?.fees).toEqual(
      edited.fees,
    );
    for (const current of [
      { ...withOtherStream, pathway: 'AU-RRV' as const },
      // A date from the next fee indexation on confirms nothing.
      { ...edited, fees: { ...edited.fees, [field]: '2027-07-01' } },
      {
        ...edited,
        partnerApplication: { lodged: date, stream: 'onshore' as const },
        fees: {
          ...edited.fees,
          partnerCategory: 'qualifying-current-300' as const,
        },
      },
    ]) {
      const shared = decodeDraft(au, encodeDraft(au, current))!;
      expect(shared.fees?.[field]).toBeUndefined();
      expect(shared.fees?.[otherField]).toBeUndefined();
      expect(au.run(shared, 'en')).toEqual(au.run(current, 'en'));
    }
  },
);

test('a new draft leaves the travel history unanswered instead of confirming no trips', () => {
  const fresh = au.createDraft();
  expect(fresh.trips).toBeUndefined();
  const html = form(fresh);
  expect(html).not.toContain(t('au.form.emptyConfirmed'));

  // review93-1 #1: the same timeline is UNKNOWN until no trips are confirmed.
  const draft: AustraliaDraft = {
    ...fresh,
    completed: true,
    simulationDate: '2026-11-23',
    pathway: 'AU-CITIZENSHIP',
    dateOfBirth: '1990-01-01',
    firstArrival: '2020-01-01',
    visas: [
      { subclass: '482', from: '2020-01-01', to: '2025-11-22' },
      { subclass: '189', from: '2025-11-23' },
    ],
  };
  for (const id of ['AU-CIT-time-absences', 'AU-CIT-time-recent-absences'])
    expect(status(draft, 'AU-CITIZENSHIP', id)).toBe('UNKNOWN');
  for (const id of ['AU-CIT-time-absences', 'AU-CIT-time-recent-absences'])
    expect(status({ ...draft, trips: [] }, 'AU-CITIZENSHIP', id)).toBe('MET');
});

test('the questionnaire edits and clears invitations and the combined partner application in the engine structure', () => {
  let draft: AustraliaDraft = {
    ...au.createDraft(),
    step: 3,
    skills: {
      invitations: {
        'AU-190': { issued: '2026-11-15', deadline: '2027-01-13', score: 65 },
      },
      occupationInInvitation: { 'AU-190': true },
    },
    partnerApplication: { lodged: '2024-11-01', stream: 'onshore' },
  };
  draft = editField(draft, 'au-skills-invitations-AU-190', 'awaiting');
  expect(draft.skills).toEqual({
    invitations: { 'AU-190': 'awaiting' },
    occupationInInvitation: { 'AU-190': true },
  });
  expect(form(draft)).toMatch(/<option value="awaiting" selected="">/);
  draft = editField(draft, 'au-skills-invitations-AU-190', '');
  draft = editField(draft, 'au-skills-occupationInInvitation-AU-190', '');
  expect(draft.skills).toBeUndefined();
  expect(activeAustraliaAnswers(draft).skills).toBeUndefined();

  draft = { ...draft, step: 5 };
  draft = editField(draft, 'au-partnerApplication-lodged', '2025-05-01');
  expect(draft.partnerApplication).toEqual({
    lodged: '2025-05-01',
    stream: 'onshore',
  });
  expect(form(draft)).toContain('value="2025-05-01"');
  draft = editField(draft, 'au-partnerApplication-lodged', '');
  draft = editField(draft, 'au-partnerApplication-stream', '');
  expect(draft.partnerApplication).toBeUndefined();
  expect(activeAustraliaAnswers(draft).partnerApplication).toBeUndefined();
});

test('component scores are stored as the engine tuple without rewriting the draft during rendering', () => {
  let draft: AustraliaDraft = {
    ...au.createDraft(),
    step: 1,
    english: Object.freeze({
      test: Object.freeze({
        name: 'ielts',
        components: Object.freeze([7, 7, 7, 7]),
      }),
    }) as AustraliaDraft['english'],
  };
  expect(() => form(draft)).not.toThrow();
  draft = editField(draft, 'au-english-test-components-1', '6.5');
  expect(draft.english).toEqual({
    test: { name: 'ielts', components: [7, 6.5, 7, 7] },
  });

  draft = {
    ...draft,
    english: { test: { name: 'ielts' } },
  };
  draft = editField(draft, 'au-english-test-components-0', '7');
  expect(draft.english?.test).toEqual({
    name: 'ielts',
    components: [7, null, null, null],
  });
  expect(au.validateStep(draft)).toEqual({
    'au-english-test-components': 'au.form.scoresError',
  });
  // The questionnaire focuses the first error by id: here the score group.
  expect(form(draft, () => {}, au.validateStep(draft))).toMatch(
    /<fieldset id="au-english-test-components" tabindex="-1"[^>]*aria-describedby="au-english-test-components-error"/,
  );
  expect(au.decodeDraft(draft)).toEqual(draft);
});

test('partly answered groups must be completed instead of being dropped or filled with confirmations', () => {
  const base: AustraliaDraft = { ...au.createDraft(), step: 6 };
  const integrity = {
    identityEstablished: true,
    accurateDocuments: true,
    lastIdentityRefusal: '2024-01-01',
  };
  const partial = {
    ...base,
    publicInterest: { integrity },
  } as unknown as AustraliaDraft;
  expect(au.validateStep(partial)).toEqual({
    'au-publicInterest-integrity-lastDocumentRefusal': 'au.form.required',
  });
  // Nothing fills in a missing refusal date as a confirmed "no refusal".
  const falseDocuments = {
    ...base,
    publicInterest: {
      integrity: { identityEstablished: true, accurateDocuments: false },
    },
  } as unknown as AustraliaDraft;
  expect(activeAustraliaAnswers(falseDocuments).publicInterest).toEqual(
    falseDocuments.publicInterest,
  );
  expect(au.validateStep(falseDocuments)).toEqual({
    'au-publicInterest-integrity-lastIdentityRefusal': 'au.form.required',
    'au-publicInterest-integrity-lastDocumentRefusal': 'au.form.required',
  });

  // A completed answer keeps its failure: an identity refusal within 10 years.
  const complete: AustraliaDraft = {
    ...base,
    completed: true,
    simulationDate: '2026-11-23',
    pathway: 'AU-189-HK',
    publicInterest: {
      integrity: { ...integrity, lastDocumentRefusal: null },
    },
  };
  expect(au.validateStep(complete)).toEqual({});
  expect(status(complete, 'AU-189-HK', 'AU-PIC-INTEGRITY')).toBe('NOT_MET');

  expect(
    au.validateStep({
      ...base,
      citizenship: {
        test: { correct: 10 },
        lastPrisonSentence: { firstFreeDay: '2020-01-01' },
      },
    } as unknown as AustraliaDraft),
  ).toEqual({
    'au-citizenship-test-valuesCorrect': 'au.form.required',
    'au-citizenship-lastPrisonSentence-months': 'au.form.required',
  });
  expect(
    au.validateStep({
      ...base,
      step: 5,
      partnerApplication: { lodged: '2025-03-10' },
    } as unknown as AustraliaDraft),
  ).toEqual({ 'au-partnerApplication-stream': 'au.form.required' });
});

test('answers on steps hidden by the selected pathway are neither assessed nor shared', () => {
  const draft: AustraliaDraft = {
    ...au.createDraft(),
    completed: true,
    simulationDate: '2026-11-23',
    pathway: 'AU-CITIZENSHIP',
    partnerApplication: { lodged: '2025-03-10', stream: 'onshore' },
    partner: { noFurtherStay: 'barred' },
    skills: { occupationList: 'MLTSSL' },
  };
  const shared = decodeDraft(au, encodeDraft(au, draft));
  expect(shared).toBeDefined();
  expect(shared).not.toHaveProperty('partnerApplication');
  expect(shared).not.toHaveProperty('partner');
  expect(shared).not.toHaveProperty('skills');
  expect(activeAustraliaAnswers({ ...draft, pathway: undefined })).toEqual({
    ...draft,
    pathway: undefined,
  });
});

test('an unfinished draft with a temporary date reversal, cleared subclass or partial year is restored', () => {
  const unfinished: AustraliaDraft = {
    ...au.createDraft(),
    dateOfBirth: '2030-01-01',
    firstArrival: '2020-01-01',
    visas: [{ from: '2025-01-01', to: '2024-01-01' } as never],
    trips: [{ departed: '2025-03-01', returned: '2025-02-01' }],
    regional: { assessmentYears: [2, null, 2024.5] as never },
    employer: {
      nominations: {
        'AU-186-DE': { lodged: '2026-07-10', approved: '2026-07-01' },
      },
    },
  };
  expect(au.decodeDraft(unfinished)).toEqual(unfinished);
  expect(Object.keys(au.validateStep(unfinished)).sort()).toEqual([
    'au-dateOfBirth',
    'au-firstArrival',
    'au-trips-0-returned',
    'au-visas-0-subclass',
    'au-visas-0-to',
  ]);
  expect(au.validateStep({ ...unfinished, step: 4 })).toEqual({
    'au-regional-assessmentYears-0': 'au.form.yearError',
    'au-regional-assessmentYears-1': 'au.form.yearError',
    'au-regional-assessmentYears-2': 'au.form.yearError',
  });
  // A completed result still has to pass every visible step.
  expect(au.decodeDraft({ ...unfinished, completed: true })).toBeUndefined();
});

test('each income year row keeps a blank entry and announces its own error', () => {
  let draft: AustraliaDraft = {
    ...au.createDraft(),
    step: 4,
    regional: { assessmentYears: [2024, 2025] },
  };
  draft = editField(draft, 'au-regional-assessmentYears-1', '');
  expect(draft.regional?.assessmentYears).toEqual([2024, null]);
  const html = form(
    { ...draft, regional: { assessmentYears: [2024, 1800] } },
    () => {},
    au.validateStep({ ...draft, regional: { assessmentYears: [2024, 1800] } }),
  );
  expect(html).toContain(
    'id="au-regional-assessmentYears-1" aria-invalid="true" aria-describedby="au-regional-assessmentYears-1-error" type="number" min="1900" max="2100" step="1"',
  );
  expect(html).toContain(`<p id="au-regional-assessmentYears-1-error" class="`);
  expect(html).not.toContain('au-regional-assessmentYears-0-error');
});

test('confirmation checkboxes sit with their date in a named group and optional groups explain the asterisks', () => {
  const html = form({ ...au.createDraft(), step: 6 });
  for (const name of [
    'confinementEnded',
    'mostRecentCessation',
    'lastIdentityRefusal',
    'lastDocumentRefusal',
    'removedOn',
  ] as const) {
    const label = t(`au.field.${name}`);
    const group = new RegExp(
      `<fieldset[^>]*><legend>${label.replace(/[()（）]/g, '.')}( \\*)?</legend>(?:(?!</fieldset>).)*type="checkbox"`,
    );
    expect(html, name).toMatch(group);
  }
  expect(html).toContain(t('au.form.optionalGroup'));
  expect(
    form({ ...au.createDraft(), step: 1, english: { education: {} } }),
  ).toContain(t('au.field.allPrimaryInEnglish'));
});

// review210-agy1: nesting shows as a smaller sub-section, and a group with
// answers to choose from shows its hint with the choice.
test('a group inside a group is a sub-section, and a choice group keeps its hint', () => {
  const html = form({ ...au.createDraft(), pathway: 'AU-186-TRT', step: 2 });
  expect(html).toContain(
    `<fieldset class="${styles.entry}"><legend>${t('au.field.nominations')}</legend>`,
  );
  for (const stream of ['employerTrt', 'employerDe'] as const)
    expect(html).toContain(
      `<fieldset class="${styles.subFieldset}"><legend class="${styles.subLegend}">${t(`au.section.${stream}`)}</legend>`,
    );
  // The 189 and 190 invitations are choice groups inside the invitations.
  const skilled = form({ ...au.createDraft(), pathway: 'AU-190', step: 3 });
  expect(skilled).toContain(
    `<fieldset class="${styles.entry}"><legend>${t('au.field.invitations')}</legend>`,
  );
  expect(skilled).toContain(
    `<fieldset class="${styles.subFieldset}"><legend class="${styles.subLegend}">${t('au.field.invitation190')}</legend>`,
  );
  const hinted = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
      <AustraliaQuestions
        questions={[
          {
            id: 'au-choice',
            label: 'Choice',
            hint: 'Choice hint',
            required: false,
            type: 'group',
            options: [{ value: 'details', label: 'Details' }],
            children: [],
            state: 'unanswered',
          },
        ]}
        errors={{}}
        dispatch={() => {}}
      />
    </LocaleContext>,
  );
  expect(hinted).toContain('<p id="au-choice-hint" class="');
  expect(hinted).toContain('aria-describedby="au-choice-hint"');
});

test('the 189 Hong Kong stream skips the regional step, and step 1 keeps its fields in a section', () => {
  const fresh = au.createDraft();
  expect(
    australiaSteps({ ...fresh, pathway: 'AU-189-HK' }).map((s) => s.step),
  ).toEqual([0, 1, 6]);
  expect(
    australiaSteps({ ...fresh, pathway: 'AU-191-HK' }).map((s) => s.step),
  ).toEqual([0, 1, 4, 6]);
  expect(form(fresh)).toMatch(/^<p[^>]*>[^<]*<\/p><section/);
});

test('the s22(2) answer defaults to no, so older drafts and shares keep their citizenship result', () => {
  const draft: AustraliaDraft = {
    ...au.createDraft(),
    completed: true,
    simulationDate: '2026-11-23',
    pathway: 'AU-CITIZENSHIP',
    dateOfBirth: '1990-01-01',
    firstArrival: '2025-06-01',
    visas: [{ subclass: '189', from: '2025-06-01' }],
    trips: [],
  };
  const old = decodeDraft(au, encodeDraft(au, draft))!;
  expect(old.citizenship?.bornInAustraliaOrFormerCitizen).toBeUndefined();
  expect(status(old, 'AU-CITIZENSHIP', 'AU-CIT-time-arrival')).toBe('NOT_MET');
  const html = form({ ...draft, step: 0 });
  expect(html).toContain(t('au.field.bornInAustraliaOrFormerCitizen'));
  const answered = editField(
    { ...draft, step: 0 },
    'au-citizenship-bornInAustraliaOrFormerCitizen',
    'born-in-australia',
  );
  expect(answered.citizenship?.bornInAustraliaOrFormerCitizen).toBe(
    'born-in-australia',
  );
  const shared = decodeDraft(au, encodeDraft(au, answered))!;
  expect(shared.citizenship?.bornInAustraliaOrFormerCitizen).toBe(
    'born-in-australia',
  );
  expect(status(shared, 'AU-CITIZENSHIP', 'AU-CIT-time-arrival')).toBe('MET');
  expect(status(shared, 'AU-CITIZENSHIP', 'AU-CIT-time-permanent')).toBe('MET');
});

test('the no-further-stay question explains the visitor visa change from the policy parameters (review144-1)', () => {
  const html = form(au.createDraft());
  expect(html).toContain('2026-11-28 起申请的访客签证（600、601、651 类）');
  expect(html).toContain('保护签证以外的实质签证');
  expect(html).toContain('包括入境后在境内获批的');
  expect(html).not.toContain('{visitor');
  expect(t('au.form.noFurtherStayHint')).not.toContain('2026-11-28');
});

test.each([
  ['AU-191', false],
  ['AU-CITIZENSHIP', true],
  [undefined, true],
] as const)(
  'the s22(2) question for %s is shown, assessed and shared only when citizenship is assessed (review144-1)',
  (pathway, shown) => {
    const draft: AustraliaDraft = {
      ...au.createDraft(),
      completed: true,
      simulationDate: '2026-11-23',
      pathway,
      dateOfBirth: '1990-01-01',
      firstArrival: '2025-06-01',
      visas: [{ subclass: '189', from: '2025-06-01' }],
      trips: [],
      citizenship: { bornInAustraliaOrFormerCitizen: 'born-in-australia' },
    };
    expect(
      form({ ...draft, step: 0 }).includes(
        'au-citizenship-bornInAustraliaOrFormerCitizen',
      ),
    ).toBe(shown);
    const shared = decodeDraft(au, encodeDraft(au, draft))!;
    expect(shared.citizenship?.bornInAustraliaOrFormerCitizen).toBe(
      shown ? 'born-in-australia' : undefined,
    );
    expect(
      activeAustraliaAnswers(draft).citizenship?.bornInAustraliaOrFormerCitizen,
    ).toBe(shown ? 'born-in-australia' : undefined);
    expect(draft.citizenship?.bornInAustraliaOrFormerCitizen).toBe(
      'born-in-australia',
    );
  },
);

test('with the s22(2) answer a first arrival date is optional and trips need none (review144-1)', () => {
  const draft: AustraliaDraft = {
    ...au.createDraft(),
    completed: true,
    step: 0,
    simulationDate: '2026-11-23',
    pathway: 'AU-CITIZENSHIP',
    dateOfBirth: '1990-01-01',
    visas: [{ subclass: '189', from: '2025-06-01' }],
    trips: [{ departed: '2026-03-01', returned: '2026-03-20' }],
  };
  expect(au.validateStep(draft)['au-trips-0-departed']).toBe(
    'au.error.beforeArrival',
  );
  const exempt = {
    ...draft,
    citizenship: { bornInAustraliaOrFormerCitizen: 'born-in-australia' },
  } satisfies AustraliaDraft;
  expect(au.validateStep(exempt)).toEqual({});
  // review144-2: a former citizen born abroad still gives a first arrival.
  expect(
    au.validateStep({
      ...draft,
      citizenship: { bornInAustraliaOrFormerCitizen: 'former-citizen' },
    })['au-trips-0-departed'],
  ).toBe('au.error.beforeArrival');
  expect(form(exempt)).toContain(t('au.form.firstArrivalHint'));
  const shared = decodeDraft(au, encodeDraft(au, exempt))!;
  expect(shared.firstArrival).toBeUndefined();
  expect(status(shared, 'AU-CITIZENSHIP', 'AU-CIT-time-arrival')).toBe('MET');
  expect(status(shared, 'AU-CITIZENSHIP', 'AU-CIT-time-permanent')).toBe('MET');
});

test('from a blank draft, someone born in Australia with a past trip and no first arrival reaches a citizenship result (review144-2)', () => {
  let draft: AustraliaDraft = {
    ...au.createDraft(),
    simulationDate: '2026-11-23',
  };
  draft = editField(draft, 'au-pathway', 'AU-CITIZENSHIP');
  draft = editField(draft, 'au-dateOfBirth', '1990-01-01');
  draft = {
    ...draft,
    visas: [{ subclass: '189', from: '2025-06-01' }],
    trips: [{ departed: '2026-03-01', returned: '2026-03-20' }],
  };
  expect(draft.firstArrival).toBeUndefined();
  expect(au.validateStep(draft)['au-trips-0-departed']).toBe(
    'au.error.beforeArrival',
  );
  // The s22(2) question sits next to the first arrival date on this step.
  const html = form(draft);
  expect(html.indexOf('au-firstArrival')).toBeLessThan(
    html.indexOf('au-citizenship-bornInAustraliaOrFormerCitizen'),
  );
  expect(
    html.indexOf('au-citizenship-bornInAustraliaOrFormerCitizen'),
  ).toBeLessThan(html.indexOf('au-locationAtApplication'));
  draft = editField(
    draft,
    'au-citizenship-bornInAustraliaOrFormerCitizen',
    'born-in-australia',
  );
  expect(au.validateStep(draft)).toEqual({});
  for (const { step } of australiaSteps(draft))
    expect(au.validateStep({ ...draft, step })).toEqual({});
  const shared = decodeDraft(
    au,
    encodeDraft(au, { ...draft, completed: true }),
  )!;
  expect(shared.citizenship?.bornInAustraliaOrFormerCitizen).toBe(
    'born-in-australia',
  );
  const path = au
    .run(shared, 'zh-CN')
    .columns[0].pathways.find((p) => p.id === 'AU-CITIZENSHIP')!;
  expect(path.status).toBeDefined();
  for (const id of [
    'arrival',
    'absences',
    'lawful',
    'permanent',
    'recent-absences',
  ])
    expect(status(shared, 'AU-CITIZENSHIP', `AU-CIT-time-${id}`)).toBe('MET');
});

test.each(['zh-CN', 'en'] as const)(
  'the 8503 hint cites reg 2.05 and places (4) and (4AA) under their own circumstances in %s (review144-2)',
  (locale) => {
    const hint = withAustraliaPolicy(
      t('au.form.noFurtherStayHint', locale),
      locale,
    );
    expect(hint).toContain('reg 2.05');
    expect(hint).toContain(
      locale === 'en'
        ? 'compelling and compassionate circumstances that arose after the visa was granted, beyond your control, and that changed your circumstances significantly (reg 2.05(4))'
        : '获签后发生、本人无法控制并使情况发生重大变化的 compelling and compassionate circumstances（reg 2.05(4)）',
    );
    expect(hint).toContain(
      locale === 'en'
        ? 'a genuine intention to apply for a General Skilled Migration visa (subclasses 175, 176, 189, 190, 475, 476, 485, 487, 489, 491, 885, 886 and 887) or a subclass 186, 187, 188, 191, 482 or 494 visa (reg 2.05(4AA))'
        : '确有意申请 General Skilled Migration 签证（175、176、189、190、475、476、485、487、489、491、885、886、887 类）或 186、187、188、191、482、494 类签证（reg 2.05(4AA)）',
    );
    expect(hint).not.toMatch(
      /waiver \(reg 2\.05\(4\)\) before|部长豁免（reg 2\.05\(4\)）/,
    );
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the 8503 hint lists the (4AA) visas from the parameters and limits a (4AA) waiver in %s (review144-3)',
  (locale) => {
    const raw = t('au.form.noFurtherStayHint', locale);
    expect(raw).toContain('{skilledWaiverVisas}');
    const hint = withAustraliaPolicy(raw, locale);
    expect(hint).not.toContain('{');
    expect(hint).toContain(
      locale === 'en'
        ? 'General Skilled Migration visa (subclasses 175, 176, 189, 190, 475, 476, 485, 487, 489, 491, 885, 886 and 887) or a subclass 186, 187, 188, 191, 482 or 494 visa'
        : 'General Skilled Migration 签证（175、176、189、190、475、476、485、487、489、491、885、886、887 类）或 186、187、188、191、482、494 类签证',
    );
    expect(hint).toContain(
      locale === 'en'
        ? 'limits lodgement to those classes'
        : '按此获准后只可递交所列类别',
    );
    expect(hint).toContain('reg 2.05(4AB)');
    expect(hint).toContain('reg 2.07AG(1)');
  },
);

test.each([
  ['AU-186-DE', 'MET'],
  ['AU-858', 'UNKNOWN'],
] as const)(
  'an older answer "waived" keeps the result for %s only where a (4AA) waiver also counts (review144-3)',
  (pathway, expected) => {
    const draft: AustraliaDraft = {
      ...au.createDraft(),
      completed: true,
      simulationDate: '2026-11-23',
      pathway,
      locationAtApplication: 'onshore',
      permissibleOnshoreVisa: true,
      noFurtherStay: 'waived',
    };
    const shared = decodeDraft(au, encodeDraft(au, draft))!;
    expect(shared.noFurtherStay).toBe('waived');
    expect(status(shared, pathway, 'AU-lodgement-location')).toBe(expected);
    const html = form(draft);
    for (const option of ['waived-general', 'waived-skilled'])
      expect(html).toContain(`<option value="${option}">`);
  },
);

test('the first arrival hint only says it may be left blank where a blank date is accepted (review144-4)', () => {
  const trips = [{ departed: '2026-03-01', returned: '2026-03-20' }];
  const born = { bornInAustraliaOrFormerCitizen: 'born-in-australia' as const };
  const citizenship: AustraliaDraft = {
    ...au.createDraft(),
    completed: true,
    simulationDate: '2026-11-23',
    pathway: 'AU-CITIZENSHIP',
    trips,
    citizenship: born,
  };
  expect(form(citizenship)).toContain(t('au.form.firstArrivalHint'));
  expect(au.validateStep(citizenship)['au-trips-0-departed']).toBeUndefined();
  // Only assessing 191, the same trips need a first arrival date, so the
  // questionnaire does not say the date may be left blank.
  const regional = { ...citizenship, pathway: 'AU-191' as const };
  expect(form(regional)).not.toContain(t('au.form.firstArrivalHint'));
  expect(form(regional)).not.toContain('id="au-firstArrival-hint"');
  expect(au.validateStep(regional)['au-trips-0-departed']).toBe(
    'au.error.beforeArrival',
  );
});

test('an 8503 answer without its basis is labelled as such, other "waived" answers keep their label (review144-4)', () => {
  const html = form(au.createDraft());
  expect(html).toContain(
    `<option value="waived">${t('au.option.waived-unspecified')}</option>`,
  );
  expect(t('au.option.waived-unspecified')).toBe('已获豁免，依据不明');
  expect(t('au.option.waived-unspecified', 'en')).toBe(
    'Waiver granted, basis unknown',
  );
  expect(t('au.option.waived')).toBe('已获正式豁免');
});

// review144-5: a share link and a local draft saved before this change. The
// share encoder (lib/share.ts) is unchanged from origin/main.
const oldOffshore858 = {
  version: 1,
  step: 0,
  completed: true,
  simulationDate: '2026-11-23',
  pathway: 'AU-858',
  locationAtApplication: 'offshore',
  noFurtherStay: 'waived',
} as const satisfies AustraliaDraft;
const oldShare =
  'eyJjb3VudHJ5IjoiYXUiLCJ2IjoxLCJkcmFmdCI6eyJ2ZXJzaW9uIjoxLCJzdGVwIjowLCJjb21wbGV0ZWQiOnRydWUsInNpbXVsYXRpb25EYXRlIjoiMjAyNi0xMS0yMyIsInBhdGh3YXkiOiJBVS04NTgiLCJsb2NhdGlvbkF0QXBwbGljYXRpb24iOiJvZmZzaG9yZSIsIm5vRnVydGhlclN0YXkiOiJ3YWl2ZWQifX0';

test('an older share of "waived" for an 858 lodged outside Australia is unresolved (review144-5)', () => {
  expect(encodeDraft(au, oldOffshore858)).toBe(oldShare);
  const shared = decodeDraft(au, oldShare)!;
  expect(shared.noFurtherStay).toBe('waived');
  expect(status(shared, 'AU-858', 'AU-lodgement-location')).toBe('UNKNOWN');
});

test('an older local draft of "waived" for an 858 lodged outside Australia is unresolved (review144-5)', () => {
  const storage = new Map<string, string>([
    ['au-immigration-draft-v1', JSON.stringify(oldOffshore858)],
  ]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  try {
    const local = draftStorage(au).draft!;
    expect(local.noFurtherStay).toBe('waived');
    expect(status(local, 'AU-858', 'AU-lodgement-location')).toBe('UNKNOWN');
  } finally {
    vi.unstubAllGlobals();
  }
});

test('the "basis unknown" label appears only in the 8503 questions, not in the police documents question (review144-5)', () => {
  const unspecified = `<option value="waived">${t('au.option.waived-unspecified')}</option>`;
  const plain = `<option value="waived">${t('au.option.waived')}</option>`;
  const partner = form({
    ...au.createDraft(),
    pathway: 'AU-PARTNER',
    step: 5,
  });
  expect(partner).toMatch(
    new RegExp(
      `id="au-partner-noFurtherStay"[^]*?${unspecified.replace(/[()]/g, '\\$&')}`,
    ),
  );
  const publicInterest = form({ ...au.createDraft(), step: 6 });
  const police = publicInterest.split(
    'id="au-publicInterest-policeDocuments"',
  )[1];
  expect(police.split('</select>')[0]).toContain(plain);
  expect(police.split('</select>')[0]).not.toContain(unspecified);
});

// These questions share option values with others whose texts do not fit them.
test.each([
  [
    'zh-CN',
    '不在这两份清单',
    '审查结论不利',
    '有欠款，没有还款安排',
    '已通过审查',
    '只为申请 485 签证作出的评估',
    '其他国家或地区 / 无合资格免考护照',
    '认定存在违规担保利益交换且未获忽略',
    '已被要求但尚未完成或未提供',
  ],
  [
    'en',
    'On neither list',
    'Adverse assessment',
    'Outstanding, no arrangement',
    'Cleared',
    'Assessment made for a subclass 485 visa',
    'Other country / no exempt passport held',
    'Adverse sponsorship benefit conduct found and not disregarded',
    'Requested but not yet completed',
  ],
] as const)(
  'the occupation list, assessment, clearance and debt options have their own texts (%s)',
  (
    locale,
    unlisted,
    adverse,
    debt,
    cleared,
    for485,
    otherPassport,
    sponsorshipConduct,
    notCompleted,
  ) => {
    const option = (step: number, id: string, value: string) =>
      form({ ...au.createDraft(), step }, undefined, {}, locale)
        .split(`id="au-${id}"`)[1]
        .split('</select>')[0]
        .match(new RegExp(`<option value="${value}">([^<]*)<`))?.[1];
    expect(option(3, 'skills-occupationList', 'other')).toBe(unlisted);
    for (const field of ['securityAndForeignPolicy', 'criticalTechnology']) {
      const id = `publicInterest-${field}`;
      expect(option(6, id, 'adverse'), field).toBe(adverse);
      expect(option(6, id, 'cleared'), field).toBe(cleared);
    }
    for (const [step, id] of [
      [2, 'employer-assessment-kind'],
      [3, 'skills-assessment-kind'],
    ] as const)
      expect(option(step, id, '485'), id).toBe(for485);
    expect(option(6, 'publicInterest-commonwealthDebt', 'outstanding')).toBe(
      debt,
    );
    // The questions the shared texts were written for keep them.
    expect(option(1, 'english-passport', 'other')).toBe(otherPassport);
    expect(option(2, 'employer-sponsorshipConduct', 'adverse')).toBe(
      sponsorshipConduct,
    );
    for (const [step, id] of [
      [2, 'employer-trtSkillsDemonstration'],
      [6, 'publicInterest-policeDocuments'],
    ] as const)
      expect(option(step, id, 'outstanding'), id).toBe(notCompleted);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the questionnaire renders all reg 1.03 passport countries in %s (review150-2)',
  (locale) => {
    const html = form(
      { ...au.createDraft(), pathway: 'AU-PARTNER', step: 1 },
      undefined,
      {},
      locale,
    );
    const id = 'au-fees-pacificRegionalPassport';
    expect(html).toContain(`id="${id}" aria-describedby="${id}-hint"`);
    const hint = html.match(
      new RegExp(`<p id="${id}-hint"[^>]*>([^<]*)</p>`),
    )?.[1];
    // SRC-200 vol. 1, reg 1.03, "Pacific-regional country" (a)–(m), by the
    // names Chrome 159 showed (task 240).
    expect(hint).toContain(
      locale === 'en'
        ? 'reg 1.03: Micronesia, Fiji, Kiribati, Nauru, Palau, Papua New Guinea, Marshall Islands, Samoa, Solomon Islands, Timor-Leste, Tonga, Tuvalu and Vanuatu.'
        : 'reg 1.03 所列签发国判断：密克罗尼西亚、斐济、基里巴斯、瑙鲁、帕劳、巴布亚新几内亚、马绍尔群岛、萨摩亚、所罗门群岛、东帝汶、汤加、图瓦卢、瓦努阿图。',
    );
  },
);

test('visitor fields use the same scope for the questionnaire, share and evaluation', () => {
  const original: AustraliaDraft = {
    version: 1,
    step: 0,
    completed: true,
    simulationDate: '2026-12-01',
    firstArrival: '2026-11-30',
    trips: [],
    pathway: 'AU-186-DE',
    locationAtApplication: 'onshore',
    permissibleOnshoreVisa: true,
    noFurtherStay: 'clear',
    visas: [
      {
        subclass: '601',
        from: '2026-11-29',
        visitorApplicationDate: '2026-11-28',
        visitorWaiver: 'not-waived',
        visitorWaiverDate: '2026-12-01',
      },
    ],
  };
  const dateId = 'au-visas-0-visitorApplicationDate';
  const waiverId = 'au-visas-0-visitorWaiver';
  const evidenceId = 'au-visas-0-visitorWaiverDate';
  const check = (draft: AustraliaDraft) =>
    status(draft, 'AU-186-DE', 'AU-lodgement-location');
  expect(form(original)).toContain('这份访客签证的原申请日');
  expect(form(original, undefined, {}, 'en')).toContain(
    'Electronic Travel Authority',
  );
  for (const id of [dateId, waiverId]) expect(fields.has(id)).toBe(true);
  expect(fields.has(evidenceId)).toBe(false);
  expect(
    decodeDraft(au, encodeDraft(au, original))?.visas?.[0],
  ).not.toHaveProperty('visitorWaiverDate');
  expect(check(original)).toBe('NOT_MET');

  const previous = editField(original, dateId, '2026-11-27');
  expect(form(previous)).toContain(dateId);
  expect(fields.has(waiverId)).toBe(false);
  expect(fields.has(evidenceId)).toBe(false);
  expect(previous.visas?.[0].visitorWaiver).toBe('not-waived');
  expect(decodeDraft(au, encodeDraft(au, previous))?.visas).toEqual([
    {
      subclass: '601',
      from: '2026-11-29',
      visitorApplicationDate: '2026-11-27',
    },
  ]);
  expect(check(previous)).toBe('MET');
  expect(check(editField(previous, dateId, '2026-11-28'))).toBe('NOT_MET');

  const stored = au.decodeDraft(original)!;
  const future = editField(stored, 'au-simulationDate', '2026-12-02');
  expect(future.visas).toEqual(stored.visas);
  expect(check(future)).toBe('UNKNOWN');
  expect(check(editField(future, 'au-simulationDate', '2026-12-01'))).toBe(
    'NOT_MET',
  );
  const approved = editField(original, waiverId, 'waived-general');
  expect(approved.visas?.[0].visitorWaiverDate).toBeUndefined();
  expect(check(approved)).toBe('UNKNOWN');
  expect(check(editField(approved, evidenceId, '2026-11-30'))).toBe('MET');

  for (const hidden of [
    { ...original, locationAtApplication: 'offshore' },
    { ...original, pathway: 'AU-CITIZENSHIP' },
    { ...original, visas: [{ ...original.visas![0], subclass: '482' }] },
  ] satisfies AustraliaDraft[]) {
    form(hidden);
    expect(fields.has(dateId)).toBe(false);
    expect(fields.has(waiverId)).toBe(false);
    expect(fields.has(evidenceId)).toBe(false);
    expect(decodeDraft(au, encodeDraft(au, hidden))?.visas).toEqual([
      { subclass: hidden.visas![0].subclass, from: '2026-11-29' },
    ]);
  }
  const combined: AustraliaDraft = {
    ...original,
    pathway: 'AU-PARTNER',
    locationAtApplication: 'offshore',
    partnerApplication: { stream: 'onshore', lodged: '2026-12-01' },
    partner: { onshoreStatus: 'substantive', noFurtherStay: 'clear' },
  };
  expect(form(combined)).toContain(dateId);
  expect(status(combined, 'AU-PARTNER', 'AU-PARTNER-onshore-status')).toBe(
    'NOT_MET',
  );
  expect(
    form({
      ...combined,
      partnerApplication: {
        ...combined.partnerApplication!,
        stream: 'offshore',
      },
    }),
  ).not.toContain(dateId);
});

test('visitor waiver readback rejects empty and unknown enum values on both draft and share boundaries', () => {
  for (const visitorWaiver of ['', 'unknown-value', 'waived-5A', '8534']) {
    const invalid = {
      version: 1,
      step: 0,
      completed: false,
      simulationDate: '2026-12-01',
      locationAtApplication: 'offshore',
      visas: [
        {
          subclass: '600',
          from: '2026-11-29',
          visitorApplicationDate: '2026-11-28',
          visitorWaiver,
        },
      ],
    };
    expect(au.decodeDraft(invalid)).toBeUndefined();
    const link = Buffer.from(
      JSON.stringify({ country: 'au', v: 1, draft: invalid }),
    ).toString('base64url');
    expect(decodeDraft(au, link)).toBeUndefined();
  }
});

const datedVisitorDraft: AustraliaDraft = {
  version: 1,
  step: 0,
  completed: true,
  simulationDate: '2026-12-01',
  pathway: 'AU-186-DE',
  firstArrival: '2020-01-01',
  trips: [],
  locationAtApplication: 'onshore',
  permissibleOnshoreVisa: true,
  noFurtherStay: 'waiver-pending',
  visas: [
    {
      subclass: '600',
      from: '2026-11-29',
      to: '2026-11-30',
      visitorApplicationDate: '2026-11-28',
      visitorWaiver: 'waived-general',
      visitorWaiverDate: '2026-12-02',
    },
  ],
};

test('date changes preserve the earlier answer and the dated approval through draft and link readback', () => {
  for (const [date, expectation] of [
    ['2026-12-01', 'NOT_MET'],
    ['2026-12-02', 'UNKNOWN'],
    ['2026-12-03', 'MET'],
  ] as const) {
    const draft = editField(datedVisitorDraft, 'au-simulationDate', date);
    expect(draft.visas).toEqual(datedVisitorDraft.visas);
    expect(draft.noFurtherStay).toBe('waiver-pending');
    for (const readback of [
      au.decodeDraft(JSON.parse(JSON.stringify(draft))),
      decodeDraft(au, encodeDraft(au, draft)),
    ]) {
      expect(readback?.visas).toEqual(datedVisitorDraft.visas);
      expect(readback?.noFurtherStay).toBe('waiver-pending');
      expect(status(readback!, 'AU-186-DE', 'AU-lodgement-location')).toBe(
        expectation,
      );
    }
  }
  const moved = editField(datedVisitorDraft, 'au-simulationDate', '2026-11-28');
  expect(moved.visas).toEqual(datedVisitorDraft.visas);
  const knobs = au.whatif!.initial(moved);
  const restored = au.whatif!.apply(moved, {
    ...knobs,
    simulationDate: '2026-12-03',
  });
  expect(restored.visas).toEqual(datedVisitorDraft.visas);
  expect(status(restored, 'AU-186-DE', 'AU-lodgement-location')).toBe('MET');
});

test.each(['zh-CN', 'en'] as const)(
  'the %s visitor waiver choices are specific to condition 8503',
  (locale) => {
    const markup = form(datedVisitorDraft, undefined, {}, locale);
    const select = markup.match(
      /<select[^>]+id="au-visas-0-visitorWaiver"[^>]*>(.*?)<\/select>/,
    )?.[1];
    expect(select).toContain(t('au.option.visitor-waived-skilled', locale));
    expect(select).toContain(t('au.option.visitor-waived-general', locale));
    expect(select).not.toContain('(5A)');
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the %s 8503 questions distinguish formal waivers, known non-grants and unknown status',
  (locale) => {
    const markup = form(datedVisitorDraft, undefined, {}, locale);
    const summaryHint = withAustraliaPolicy(
      t('au.form.noFurtherStayHint', locale),
      locale,
    );
    const visitorHint = t('au.form.visitorWaiverHint', locale).replace(
      '{lodgementDate}',
      datedVisitorDraft.simulationDate,
    );
    expect(markup).toContain(summaryHint);
    expect(markup).toContain(visitorHint);
    for (const hint of [summaryHint, visitorHint]) {
      expect(hint).toContain('2.05(4AB)');
      expect(hint).toContain(locale === 'en' ? 'formal decision' : '正式决定');
      expect(hint).toContain(locale === 'en' ? 'leave it blank' : '请留空');
    }
    expect(visitorHint).toContain(
      locale === 'en'
        ? 'never requested a waiver, your request was refused, or you are still waiting for a decision'
        : '从未申请、申请被拒或仍在等候决定',
    );
    expect(summaryHint).toContain('reg 2.06AAB(2)');
    expect(summaryHint).toContain(
      locale === 'en'
        ? 'The simulator records an existing formal decision'
        : '本模拟可记录已有的正式决定',
    );
  },
);

test.each([
  [
    'future visa',
    [
      'AU-186-DE',
      'AU-858',
      'AU-PARTNER',
      'AU-RRV',
      'AU-CITIZENSHIP',
      undefined,
    ],
    [],
    '2026-12-04',
    'onshore',
  ],
  [
    'old visa after last entry',
    [
      'AU-186-DE',
      'AU-858',
      'AU-PARTNER',
      'AU-RRV',
      'AU-CITIZENSHIP',
      undefined,
    ],
    [],
    '2026-11-29',
    'onshore',
  ],
  [
    'offshore',
    [
      'AU-186-DE',
      'AU-858',
      'AU-PARTNER',
      'AU-RRV',
      'AU-CITIZENSHIP',
      undefined,
    ],
    [],
    '2026-11-29',
    'offshore',
  ],
  [
    'same-day round trip',
    [
      'AU-186-DE',
      'AU-858',
      'AU-PARTNER',
      'AU-RRV',
      'AU-CITIZENSHIP',
      undefined,
    ],
    ['visitorApplicationDate'],
    '2026-11-29',
    'onshore',
  ],
] as const)(
  '%s shares only visitor answers read by the selected lodgement rule',
  (scenario, pathways, mandatoryFields, from, locationAtApplication) => {
    const keys = [
      'visitorApplicationDate',
      'visitorWaiver',
      'visitorWaiverDate',
    ] as const;
    for (const pathway of pathways) {
      for (const visitorWaiver of [
        'not-waived',
        'waived-general',
        'waived-skilled',
        undefined,
      ] as const) {
        const simulationDate = '2026-12-03';
        const trips =
          scenario === 'same-day round trip'
            ? [{ departed: simulationDate, returned: simulationDate }]
            : [{ departed: '2026-11-30', returned: '2026-12-02' }];
        const draft: AustraliaDraft = {
          ...datedVisitorDraft,
          noFurtherStay: 'clear',
          pathway,
          simulationDate,
          locationAtApplication,
          locationAtDecision: locationAtApplication,
          partner: {
            stream: locationAtApplication,
            onshoreStatus: 'substantive',
          },
          trips,
          visas: [
            {
              ...datedVisitorDraft.visas![0],
              from,
              to: from > simulationDate ? undefined : '2026-11-30',
              visitorWaiver,
            },
          ],
        };
        const validForRoute =
          pathway !== 'AU-CITIZENSHIP' && scenario !== 'future visa';
        const lastEntryCheck = validForRoute && mandatoryFields.length > 0;
        const classCheck = validForRoute && pathway !== 'AU-186-DE';
        const expectedKeys = keys.filter((key) => {
          if (key === 'visitorApplicationDate') return lastEntryCheck;
          if (key === 'visitorWaiver') return lastEntryCheck || classCheck;
          return (
            (lastEntryCheck && visitorWaiver === 'waived-general') ||
            (lastEntryCheck && visitorWaiver === 'waived-skilled') ||
            (classCheck && visitorWaiver === 'waived-skilled')
          );
        });
        form(draft);
        const visible = keys.filter((key) => fields.has('au-visas-0-' + key));
        expect(visible, String(pathway)).toEqual(expectedKeys);
        const shared = decodeDraft(au, encodeDraft(au, draft))!;
        expect(shared.visas).toBeDefined();
        expect(
          keys.filter((key) => shared.visas?.[0][key] !== undefined),
        ).toEqual(
          expectedKeys.filter(
            (key) =>
              draft.visas?.[0][key] !== undefined &&
              (key !== 'visitorWaiver' ||
                (lastEntryCheck && visitorWaiver !== 'not-waived') ||
                visitorWaiver === 'waived-skilled'),
          ),
        );
        expect(draft.visas?.[0].visitorWaiverDate).toBe('2026-12-02');
        expect(au.run(shared, 'en')).toEqual(au.run(draft, 'en'));
        if (classCheck && visitorWaiver === 'waived-skilled') {
          const path = pathway ?? 'AU-858';
          const id =
            path === 'AU-PARTNER'
              ? 'AU-PARTNER-onshore-status'
              : path === 'AU-RRV'
                ? 'AU-RRV-clearance'
                : 'AU-lodgement-location';
          expect(status(shared, path, id)).toBe(
            locationAtApplication === 'offshore' ? 'UNKNOWN' : 'NOT_MET',
          );
        }
      }
    }
  },
);

const originalPartnerStatus = (draft: AustraliaDraft) =>
  status(draft, 'AU-PARTNER', 'AU-PARTNER-onshore-status');

test.each([
  [undefined, 'UNKNOWN'],
  ['not-waived', 'NOT_MET'],
] as const)(
  'an 820 with a pending waiver and per-visa %s survives draft and both share readers',
  (waiver, expected) => {
    const original: AustraliaDraft = {
      ...datedVisitorDraft,
      simulationDate: '2026-12-02',
      firstArrival: '2026-12-02',
      pathway: 'AU-PARTNER',
      visas: [
        {
          ...datedVisitorDraft.visas![0],
          subclass: '601',
          to: undefined,
          visitorWaiver: undefined,
          visitorWaiverDate: undefined,
        },
      ],
      partner: { stream: 'onshore', onshoreStatus: 'substantive' },
    };
    const step = { ...original, step: 5 };
    const pending = editField(
      step,
      'au-partner-noFurtherStay',
      'waiver-pending',
    );
    const draft = waiver
      ? editField({ ...pending, step: 0 }, 'au-visas-0-visitorWaiver', waiver)
      : pending;
    // Both questions unanswered have no affirmative waiver evidence.
    const assessed = waiver
      ? draft
      : { ...draft, noFurtherStay: undefined, partner: original.partner };
    form({ ...assessed, step: 0 });
    expect(fields.has('au-visas-0-visitorWaiverDate')).toBe(false);
    const link = encodeDraft(au, assessed);
    for (const readback of [
      assessed,
      au.decodeDraft(JSON.parse(JSON.stringify(assessed))),
      ...['#s=', '#draft='].map(
        (prefix) => linkedResultDraft(au, prefix + link)?.draft,
      ),
    ]) {
      expect(readback?.visas?.[0].visitorWaiver).toBe(waiver);
      expect(originalPartnerStatus(readback!)).toBe(expected);
    }
  },
);

test('editing the historical 820 date exposes and saves the needed visa evidence on that step', () => {
  const start: AustraliaDraft = {
    ...datedVisitorDraft,
    step: 5,
    pathway: 'AU-PARTNER',
    simulationDate: '2026-12-05',
    locationAtApplication: 'onshore',
    trips: [{ departed: '2026-12-01', returned: '2026-12-04' }],
    partner: {
      stream: 'onshore',
      onshoreStatus: 'substantive',
      noFurtherStay: 'waiver-pending',
    },
    partnerApplication: { stream: 'onshore', lodged: '2026-12-05' },
    visas: [{ subclass: '601', from: '2026-11-29', to: '2026-11-30' }],
  };
  // The 820 history repeats the visa records on this step under its own ids.
  const field = 'au-partnerHistory-visas-0-visitorApplicationDate';
  expect(form({ ...start, step: 0 })).not.toContain(
    'au-visas-0-visitorApplicationDate',
  );
  const historical = editField(
    start,
    'au-partnerApplication-lodged',
    '2026-11-30',
  );
  const applied = editField(historical, field, '2026-11-28');
  const answered = editField(
    applied,
    'au-partnerHistory-visas-0-visitorWaiver',
    'not-waived',
  );
  expect(au.validateStep(answered)).toEqual({});
  form({ ...answered, step: 0 });
  expect(fields.has('au-noFurtherStay')).toBe(false);
  expect(answered.noFurtherStay).toBe('waiver-pending');
  expect(originalPartnerStatus(answered)).toBe('NOT_MET');
  const shared = decodeDraft(au, encodeDraft(au, answered))!;
  expect(shared.noFurtherStay).toBeUndefined();
  expect(originalPartnerStatus(shared)).toBe('NOT_MET');
  const stillHistorical = au.whatif!.apply(shared, {
    ...au.whatif!.initial(shared),
    simulationDate: '2026-12-06',
  });
  expect(originalPartnerStatus(stillHistorical)).toBe('NOT_MET');
  const revised = editField(
    answered,
    'au-partnerApplication-lodged',
    '2026-12-01',
  );
  expect(originalPartnerStatus(revised)).toBe('UNKNOWN');
  expect(
    originalPartnerStatus(
      editField(revised, 'au-partnerApplication-lodged', '2026-11-30'),
    ),
  ).toBe('NOT_MET');
  const recent = editField(
    answered,
    'au-partnerApplication-lodged',
    '2026-12-05',
  );
  expect(form(recent)).not.toContain(field);
  expect(recent.visas).toEqual(answered.visas);
  const restored = editField(
    recent,
    'au-partnerApplication-lodged',
    '2026-11-30',
  );
  expect(restored.visas).toEqual(answered.visas);
});

function enumPaths(
  fields: AustraliaField[],
  prefix: string[] = [],
): string[][] {
  return fields.flatMap((field) => {
    const path = [...prefix, field.name];
    switch (field.type) {
      case 'list':
        return enumPaths(field.fields, [...path, '0']);
      case 'group':
        return enumPaths(field.fields, path);
      case 'union-group':
        return [path, ...enumPaths(field.fields, path)];
      case 'boolean':
      case 'pathway':
      case 'choice':
      case 'status-date':
        return [path];
      default:
        return [];
    }
  });
}

const enumAnswerPaths = [
  ...enumPaths([...step0Fields, partnerApplicationField]),
  ...enumPaths(englishFields, ['english']),
  ...enumPaths(feeFields, ['fees']),
  ...enumPaths(employerCommonFields, ['employer']),
  ...['AU-186-TRT', 'AU-186-DE'].flatMap((stream) =>
    enumPaths(nominationFields, ['employer', 'nominations', stream]),
  ),
  ...enumPaths(skillsFields, ['skills']),
  ...enumPaths(innovationFields, ['innovation']),
  ...enumPaths(regionalFields, ['regional']),
  ...enumPaths(partnerFields, ['partner']),
  ...enumPaths(rrvFields, ['rrv']),
  ...enumPaths(
    [...citizenshipFields, ...citizenshipExemptionFields],
    ['citizenship'],
  ),
  ...enumPaths(publicInterestFields, ['publicInterest']),
  ['noTrips'],
  ['secondInstalmentPaid'],
];

test.each(enumAnswerPaths.map((path) => ({ name: path.join('.'), path })))(
  'task 179 rejects empty and unknown enum answer $name on both draft readers',
  ({ path }) => {
    for (const invalid of ['', 'unknown-answer']) {
      const answers = path.reduceRight<unknown>(
        (value, key) => (key === '0' ? [value] : { [key]: value }),
        invalid,
      ) as object;
      const draft = { ...au.createDraft(), ...answers };
      const link = Buffer.from(
        JSON.stringify({ country: 'au', v: 1, draft }),
      ).toString('base64url');
      expect(au.decodeDraft(draft)).toBeUndefined();
      expect(decodeDraft(au, link)).toBeUndefined();
    }
  },
);

test.each(['', 'unknown-answer'])(
  'task 179 rejects legacy partner stream %j',
  (partnerStream) => {
    const legacy = {
      simulationDate: '2026-12-02',
      partner: true,
      hongKong: false,
      visas: [],
      trips: [],
      partnerStream,
    };
    expect(au.decodeDraft(legacy)).toBeUndefined();
    expect(
      decodeDraft(
        au,
        Buffer.from(JSON.stringify(legacy)).toString('base64url'),
      ),
    ).toBeUndefined();
  },
);

test('task 179 keeps omitted stay and partner tariff answers unknown', () => {
  const draft: AustraliaDraft = {
    ...au.createDraft(),
    simulationDate: '2026-11-29',
    locationAtApplication: 'onshore',
    permissibleOnshoreVisa: true,
    firstArrival: '2025-01-01',
    trips: [],
    visas: [],
  };
  for (const [answers, id] of [
    [{ ...draft, pathway: 'AU-186-DE' as const }, 'AU-lodgement-location'],
    [
      {
        ...draft,
        pathway: 'AU-PARTNER' as const,
        partner: {
          stream: 'onshore' as const,
          onshoreStatus: 'substantive' as const,
        },
        fees: {
          pacificRegionalPassport: false,
          additionalAdults: 0,
          additionalMinors: 0,
        },
      },
      'AU-FEES-APPLICATION',
    ],
  ] as const) {
    const shared = decodeDraft(au, encodeDraft(au, answers))!;
    expect(status(shared, answers.pathway, id)).toBe('UNKNOWN');
  }
});

test('task 179 compares a confirmed non-grant only on its lodgement date', () => {
  const start: AustraliaDraft = {
    version: 1,
    step: 0,
    completed: true,
    simulationDate: '2026-12-02',
    firstArrival: '2026-11-30',
    trips: [],
    pathway: 'AU-186-DE',
    locationAtApplication: 'onshore',
    permissibleOnshoreVisa: true,
    noFurtherStay: 'clear',
    visas: [
      {
        subclass: '601',
        from: '2026-11-29',
        visitorApplicationDate: '2026-11-28',
      },
    ],
  };
  const field = 'au-visas-0-visitorWaiver';
  const confirmed = editField(start, field, 'not-waived');
  const checks = (draft: AustraliaDraft) =>
    au.run(draft, 'en').columns[0].pathways[0].checks;
  const check = (draft: AustraliaDraft) =>
    checks(draft).find(({ id }) => id === 'AU-lodgement-location');
  expect(check(confirmed)?.status).toBe('NOT_MET');
  const knobs = au.whatif!.initial(confirmed);
  const changedDate = { ...knobs, simulationDate: '2026-12-03' };
  const shifted = au.whatif!.apply(confirmed, changedDate);
  expect(check(shifted)).toMatchObject({
    status: 'UNKNOWN',
    pendingDetails: ['PD-578'],
    explanation: expect.stringContaining(changedDate.simulationDate),
  });
  const oldDraft = {
    ...start,
    visas: [{ ...start.visas![0], visitorWaiver: 'not-waived' as const }],
  };
  const oldLink = Buffer.from(
    JSON.stringify({ country: 'au', v: 1, draft: oldDraft }),
  ).toString('base64url');
  const original = au.run(confirmed, 'en');
  for (const value of [
    oldDraft,
    au.decodeDraft(oldDraft)!,
    ...['#s=', '#draft='].map(
      (prefix) => linkedResultDraft(au, prefix + oldLink)!.draft!,
    ),
  ]) {
    expect(au.run(value, 'en')).toEqual(original);
    expect(au.run(au.whatif!.apply(value, changedDate), 'en')).toEqual(
      au.run(shifted, 'en'),
    );
  }
  const withoutConfirmation = {
    ...start,
    simulationDate: changedDate.simulationDate,
  };
  const unaffected = (draft: AustraliaDraft) =>
    checks(draft).filter(({ id }) => id !== 'AU-lodgement-location');
  expect(unaffected(shifted)).toEqual(unaffected(withoutConfirmation));
  for (const prefix of ['#s=', '#draft=']) {
    const shared = linkedResultDraft(
      au,
      prefix + encodeDraft(au, shifted),
    )!.draft!;
    expect(check(shared)).toEqual(check(shifted));
    const restored = au.whatif!.apply(shared, knobs);
    expect(au.run(restored, 'en')).toEqual(original);
  }
  const markup = form(shifted);
  expect(markup).toMatch(
    /id="au-visas-0-visitorWaiver"[^>]*><option value="" selected=""/,
  );
  const reconfirmed = editField(shifted, field, 'not-waived');
  expect(check(reconfirmed)?.status).toBe('NOT_MET');
  expect(au.run(au.whatif!.apply(reconfirmed, knobs), 'en')).toEqual(original);
});

test.each(['zh-CN', 'en'] as const)(
  'task 179 offers only the skilled waiver and matching hint offshore in %s',
  (locale) => {
    const markup = form(
      {
        ...datedVisitorDraft,
        pathway: 'AU-858',
        locationAtApplication: 'offshore',
      },
      undefined,
      {},
      locale,
    );
    const hint = markup.match(
      /id="au-visas-0-visitorWaiver-hint"[^>]*>(.*?)<\/p>/,
    )?.[1];
    const select = markup.match(
      /id="au-visas-0-visitorWaiver"[^>]*>(.*?)<\/select>/,
    )?.[1];
    expect(select).toContain('value="waived-skilled"');
    expect(select).not.toContain('value="not-waived"');
    expect(hint).toContain('2.05(4AA)');
    expect(hint).not.toContain('2.05(4AB)');
    expect(markup).not.toContain(t('au.option.visitor-waived-general', locale));
  },
);

test('task 185 restores dated visitor evidence from a comparison shared before grant', () => {
  const start: AustraliaDraft = {
    ...datedVisitorDraft,
    pathway: 'AU-186-DE',
    firstArrival: '2026-11-29',
    visas: [
      {
        subclass: '601',
        from: '2026-11-30',
        visitorApplicationDate: '2026-11-28',
      },
    ],
  };
  const confirmed = editField(start, 'au-visas-0-visitorWaiver', 'not-waived');
  const check = (draft: AustraliaDraft) =>
    status(draft, 'AU-186-DE', 'AU-lodgement-location');
  expect(check(confirmed)).toBe('NOT_MET');
  const compare = au.whatif!;
  const original = compare.initial(confirmed);
  const unconfirmedDate = compare.apply(confirmed, {
    ...original,
    simulationDate: '2026-12-03',
  });
  expect(check(unconfirmedDate)).toBe('UNKNOWN');
  const reShared = decodeDraft(au, encodeDraft(au, unconfirmedDate))!;
  for (const source of [confirmed, reShared]) {
    const earlier = compare.apply(source, {
      ...original,
      simulationDate: '2026-11-29',
    });
    expect(compare.validate(earlier, compare.initial(earlier))).toEqual({});
    const withoutEvidence = {
      ...earlier,
      visas: [{ subclass: '601' as const, from: '2026-11-30' }],
    };
    expect(form(earlier)).not.toContain('au-visas-0-visitorWaiver');
    for (const locale of ['en', 'zh-CN'] as const) {
      expect(au.run(earlier, locale)).toEqual(au.run(withoutEvidence, locale));
      for (const prefix of ['#s=', '#draft=']) {
        const shared = readWhatIfDraft(
          au,
          prefix + encodeDraft(au, earlier),
        ).draft!;
        expect(au.run(shared, locale)).toEqual(au.run(earlier, locale));
        const restored = compare.apply(shared, original);
        expect(check(restored)).toBe('NOT_MET');
        expect(au.run(restored, locale)).toEqual(au.run(confirmed, locale));
      }
    }
  }
});

test('task 185 shares only the selected lodgement confirmations and keeps both locally', () => {
  const start: AustraliaDraft = {
    ...datedVisitorDraft,
    pathway: undefined,
    simulationDate: '2026-12-03',
    partnerApplication: { stream: 'onshore', lodged: '2026-12-01' },
    visas: [
      {
        subclass: '601',
        from: '2026-11-30',
        visitorApplicationDate: '2026-11-28',
      },
    ],
  };
  const historical = editField(
    { ...start, step: 5 },
    'au-partnerHistory-visas-0-visitorWaiver',
    'not-waived',
  );
  const both = editField(
    { ...historical, step: 0 },
    'au-visas-0-visitorWaiver',
    'not-waived',
  );
  const partnerDate = start.partnerApplication!.lodged;
  expect(both.visas?.[0].visitorWaiverConfirmedOn).toEqual([
    partnerDate,
    start.simulationDate,
  ]);
  for (const [pathway, dates] of [
    ['AU-186-DE', [start.simulationDate]],
    ['AU-PARTNER', [partnerDate]],
    [undefined, [partnerDate, start.simulationDate]],
  ] as const) {
    const selected = { ...both, pathway };
    const encoded = encodeDraft(au, selected);
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
    expect(payload.draft.visas[0].visitorWaiverConfirmedOn).toEqual(dates);
    const shared = decodeDraft(au, encoded)!;
    expect(au.run(shared, 'en')).toEqual(au.run(selected, 'en'));
    expect(
      au.decodeDraft(selected)?.visas?.[0].visitorWaiverConfirmedOn,
    ).toEqual([partnerDate, start.simulationDate]);
  }
});

test('task 185 retains a dated visitor waiver decision in the earlier comparison link', () => {
  const draft: AustraliaDraft = {
    ...datedVisitorDraft,
    simulationDate: '2026-12-03',
  };
  const compare = au.whatif!;
  const original = compare.initial(draft);
  for (const visitorWaiverDate of ['2026-12-02', undefined]) {
    const source = {
      ...draft,
      visas: [{ ...draft.visas![0], visitorWaiverDate }],
    };
    const earlier = compare.apply(source, {
      ...original,
      simulationDate: '2026-11-28',
    });
    const shared = decodeDraft(au, encodeDraft(au, earlier))!;
    expect(shared.visas?.[0].visitorWaiverDate).toBe(visitorWaiverDate);
    expect(shared.visas?.[0].visitorWaiver).toBe(
      visitorWaiverDate ? 'waived-general' : undefined,
    );
    if (visitorWaiverDate) {
      const restored = compare.apply(shared, original);
      expect(status(restored, 'AU-186-DE', 'AU-lodgement-location')).toBe(
        'MET',
      );
      expect(au.run(restored, 'en')).toEqual(au.run(source, 'en'));
    }
  }
});

test.each(['AU-186-TRT', 'AU-186-DE', 'AU-PARTNER', undefined] as const)(
  'review185-1 preserves a confirmation shared with historical 820 for %s',
  (pathway) => {
    const date = '2026-12-02';
    const start: AustraliaDraft = {
      ...datedVisitorDraft,
      pathway,
      simulationDate: date,
      partnerApplication: { stream: 'onshore', lodged: date },
      partner: { stream: 'onshore', onshoreStatus: 'substantive' },
      visas: [
        {
          subclass: '601',
          from: '2026-11-29',
          visitorApplicationDate: '2026-11-28',
          visitorWaiver: 'not-waived',
          visitorWaiverConfirmedOn: [date],
        },
      ],
    };
    const compare = au.whatif;
    const knobs = compare.initial(start);
    const shifted = compare.apply(start, {
      ...knobs,
      simulationDate: '2026-12-03',
    });
    for (const prefix of ['#s=', '#draft=']) {
      const shared = readWhatIfDraft(
        au,
        prefix + encodeDraft(au, shifted),
      ).draft!;
      expect(shared.visas?.[0].visitorWaiverConfirmedOn).toEqual([date]);
      for (const locale of ['en', 'zh-CN'] as const) {
        expect(au.run(shared, locale)).toEqual(au.run(shifted, locale));
        expect(au.run(compare.apply(shared, knobs), locale)).toEqual(
          au.run(start, locale),
        );
      }
    }
    if (pathway !== 'AU-PARTNER') {
      expect(
        status(start, pathway ?? 'AU-186-DE', 'AU-lodgement-location'),
      ).toBe('NOT_MET');
      expect(
        status(shifted, pathway ?? 'AU-186-DE', 'AU-lodgement-location'),
      ).toBe('UNKNOWN');
    }
  },
);

test.each([
  ['AU-186-DE', '2026-12-03', undefined, 'onshore'],
  ['AU-186-DE', '2026-11-28', '2026-12-03', 'onshore'],
  ['AU-186-DE', '2026-12-03', '2026-12-02', 'offshore'],
  ['AU-858', '2026-12-03', undefined, 'offshore'],
  ['AU-CITIZENSHIP', '2026-12-03', '2026-12-02', 'onshore'],
] as const)(
  'review185-1 omits unused confirmation dates for %s on %s (from %s, %s)',
  (pathway, date, from, locationAtApplication) => {
    const oldDates = ['2026-12-01', '2026-12-02'];
    const start: AustraliaDraft = {
      ...datedVisitorDraft,
      pathway,
      simulationDate: date,
      visitorEvidenceFrom: from,
      locationAtApplication,
      partnerApplication: { stream: 'onshore', lodged: oldDates[0] },
      visas: [
        {
          subclass: '601',
          from: '2026-11-29',
          visitorApplicationDate: '2026-11-28',
          visitorWaiver: 'not-waived',
          visitorWaiverConfirmedOn: oldDates,
        },
      ],
    };
    const encoded = encodeDraft(au, start);
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
    expect(payload.draft.visas[0].visitorWaiverConfirmedOn ?? []).toEqual([]);
    const shared = decodeDraft(au, encoded)!;
    expect(au.run(shared, 'en')).toEqual(au.run(start, 'en'));
    expect(au.decodeDraft(start)?.visas?.[0].visitorWaiverConfirmedOn).toEqual(
      oldDates,
    );
  },
);

test('review185-1 retains a confirmation used by the projected eligibility check', () => {
  const due = '2029-12-01';
  const start: AustraliaDraft = {
    ...datedVisitorDraft,
    pathway: 'AU-191',
    simulationDate: '2029-11-30',
    firstArrival: '2026-11-28',
    trips: [],
    regional: { assessmentYears: [2027, 2028, 2029] },
    visas: [
      {
        subclass: '601',
        from: '2026-11-29',
        visitorApplicationDate: '2026-11-28',
        visitorWaiver: 'not-waived',
        visitorWaiverConfirmedOn: ['2029-11-29', due, '2029-12-02'],
      },
      { subclass: '491', from: '2026-12-01' },
    ],
  };
  const encoded = encodeDraft(au, start);
  const shared = decodeDraft(au, encoded)!;
  expect(shared.visas?.[0].visitorWaiverConfirmedOn).toEqual([due]);
  expect(au.run(shared, 'en')).toEqual(au.run(start, 'en'));
});

test.each([
  { dates: undefined, from: undefined },
  { dates: [], from: undefined },
  { dates: ['2026-12-02'], from: undefined },
  { dates: ['2026-12-02'], from: '2026-12-01' },
])(
  'task 189 shares a dated negative without assuming grant and lodgement order ($dates, from $from)',
  ({ dates, from }) => {
    const date = '2026-12-02';
    const draft: AustraliaDraft = {
      ...datedVisitorDraft,
      simulationDate: date,
      noFurtherStay: undefined,
      visitorEvidenceFrom: from,
      visas: [
        {
          subclass: '601',
          from: date,
          visitorApplicationDate: '2026-11-28',
          visitorWaiver: 'not-waived',
          visitorWaiverConfirmedOn: dates,
        },
      ],
    };
    const local = au.decodeDraft(draft)!;
    const select = form(local).match(
      /id="au-visas-0-visitorWaiver"[^>]*>(.*?)<\/select>/,
    )?.[1];
    expect(select).toContain('value="waived-general"');
    expect(select).not.toContain('value="not-waived"');

    const encoded = encodeDraft(au, draft);
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
    const dated = !!dates?.length;
    expect(payload.draft.visas[0].visitorWaiver).toBe(
      dated ? 'not-waived' : undefined,
    );
    expect(payload.draft.visas[0].visitorWaiverConfirmedOn).toEqual(
      dated ? dates : undefined,
    );
    expect(payload.draft).not.toHaveProperty('visitorEvidenceFrom');
    const shared = decodeDraft(au, encoded)!;
    expect(status(shared, 'AU-186-DE', 'AU-lodgement-location')).toBe(
      'UNKNOWN',
    );
    for (const locale of ['en', 'zh-CN'] as const) {
      expect(au.run(shared, locale)).toEqual(au.run(local, locale));
    }
    for (const prefix of ['#s=', '#draft=']) {
      const hash = prefix + encoded;
      for (const readback of [
        linkedResultDraft(au, hash)!.draft!,
        readWhatIfDraft(au, hash).draft!,
      ]) {
        expect(readback.visas?.[0].visitorWaiverConfirmedOn).toEqual(
          dated ? dates : undefined,
        );
        const corrected = editField(readback, 'au-visas-0-from', '2026-12-01');
        const shifted = { ...corrected, simulationDate: '2026-12-03' };
        expect(status(shifted, 'AU-186-DE', 'AU-lodgement-location')).toBe(
          'UNKNOWN',
        );
        const restored = { ...shifted, simulationDate: date };
        expect(status(restored, 'AU-186-DE', 'AU-lodgement-location')).toBe(
          dated ? 'NOT_MET' : 'UNKNOWN',
        );
      }
    }
    expect(au.decodeDraft(draft)?.visas).toEqual(local.visas);
    expect(local.visas?.[0]).toMatchObject({
      visitorWaiver: 'not-waived',
      visitorWaiverConfirmedOn: dates ?? [date],
    });
    if (dated) {
      const origin = au.whatif.initial(shared);
      const earlier = au.whatif.apply(shared, {
        ...origin,
        simulationDate: '2026-11-30',
      });
      const reopened = readWhatIfDraft(
        au,
        '#s=' + encodeDraft(au, earlier),
      ).draft!;
      expect(reopened.visas?.[0].visitorWaiverConfirmedOn).toEqual([date]);
      expect(au.run(au.whatif.apply(reopened, origin), 'en')).toEqual(
        au.run(shared, 'en'),
      );
    }
  },
);
