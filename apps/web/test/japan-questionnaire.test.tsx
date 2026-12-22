import { Children, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, assert, describe, expect, test, vi } from 'vitest';
import {
  evidenceDateOrders,
  prEvidence,
} from '../../../packages/engine/test/japan-pr-fixture';
import JapanSimulatePage from '../app/japan/simulate/page';
import { ShareLink } from '../components/share-link';
import { WhatIfView } from '../components/whatif-lab';
import { readPageResult } from '../lib/page-result';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { today } from '../lib/dates';
import { japanSteps, withJapanFilingDate, type JapanDraft } from '../lib/japan-draft';
import { japanOptionLabel, prStatusSections } from '../lib/japan-fields';
import {
  evaluateJapanFull,
  japanRevocationEvidenceKeys,
  type CountryPathway,
} from '@uk-immigration/engine';
import { japanFull2026_11 } from '@uk-immigration/policy-data';
import { japanModule as jp } from '../lib/japan-module';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import {
  draftStorage,
  loadScenario,
  readScenarios,
  readStoredDraft,
  saveScenario,
} from '../lib/storage';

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
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// Family stay also lists application documents, which are not a requirement.
const requirementStatuses = ({ checks }: CountryPathway) =>
  checks
    .filter(({ kind }) => kind === 'requirement')
    .map(({ status }) => status);

function form(
  draft: JapanDraft,
  update: (patch: Partial<JapanDraft>) => void = () => {},
  errors = jp.validateStep(draft),
  locale: 'en' | 'zh-CN' = 'en',
) {
  fields.clear();
  return renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {JapanSimulatePage().props.children({
        draft,
        errors,
        update,
      })}
    </LocaleContext>,
  );
}

// Route checkboxes sit outside Field, so render the step to reach them.
function toggleRoute(
  draft: JapanDraft,
  update: (patch: Partial<JapanDraft>) => void,
  id: string,
  checked: boolean,
) {
  let toggle: ((event: { target: { checked: boolean } }) => void) | undefined;
  function find(node: ReactNode) {
    Children.forEach(node, (child) => {
      if (
        !isValidElement<{
          id?: string;
          children?: ReactNode;
          onChange?: typeof toggle;
        }>(child)
      )
        return;
      if (child.props.id === id) toggle = child.props.onChange;
      // The shared question components draw the route boxes.
      else if (typeof child.type === 'function')
        find((child.type as (props: object) => ReactNode)(child.props));
      else find(child.props.children);
    });
  }
  function Probe() {
    const step = JapanSimulatePage().props.children({
      draft,
      errors: {},
      update,
    });
    const tree = step.type(step.props);
    find(tree);
    return tree;
  }
  renderToStaticMarkup(
    <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
      <Probe />
    </LocaleContext>,
  );
  expect(toggle).toBeDefined();
  toggle!({ target: { checked } });
}

test('new Japanese drafts, saved plans and shares persist pending, yes and no across nested questions', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '2026-11-24',
    completed: true,
    stayStart: '2020-01-01',
    trips: [{ departed: '2024-05-01', returned: '2024-05-05' }],
    permanentResidence: {
      routes: [{ route: 'hsp70', statusStart: '2020-01-01' }],
      evidence: {
        status: { kind: 'businessManager', valid: false },
        schoolChildren: [{}],
        addressNotices: [{ eventOn: '2026-01-05', notifiedOn: null }],
      },
    },
    naturalisation: {
      routes: [{ route: 'article-8-japanese-child' }],
      evidence: { japaneseCitizen: true },
    },
    reentry: [{ route: 'deemed', alreadyDeparted: null }],
  };
  draftStorage(jp, draft);
  saveScenario(jp, 'answers', draft);
  const encoded = encodeDraft(jp, draft);
  const saved = JSON.parse(storage.get('jp-immigration-draft-v1')!);
  expect(saved).toMatchObject({
    trips: [
      {
        reentryPermit: null,
        specialPermanentResident: null,
        renewalPending: null,
      },
    ],
    permanentResidence: {
      routes: [
        {
          maintained: null,
          current: { complete: null },
          historical: { complete: null },
        },
      ],
      evidence: {
        status: { valid: false, businessManager: { officeInJapan: null } },
        schoolChildren: [{ authorityAccepted: null }],
        integratedCard: { electronicCertificate: null },
      },
    },
    naturalisation: {
      routes: [{ biologicalChildOfJapaneseNational: null }],
      evidence: {
        japaneseCitizen: true,
        japaneseLanguage: { authorityConfirmed: null },
      },
    },
    reentry: [
      {
        alreadyDeparted: null,
        lawfulStatus: null,
        declaredIntentAtDeparture: null,
      },
    ],
  });
  expect(saved.permanentResidence.evidence.integratedCard).not.toHaveProperty(
    'requested',
  );
  expect(
    JSON.parse(storage.get('jp-immigration-scenarios-v1')!)[0].draft,
  ).toEqual(saved);
  expect(
    JSON.parse(Buffer.from(encoded, 'base64url').toString()).draft,
  ).toEqual(saved);
  expect(draftStorage(jp).draft).toEqual(draft);
  expect(readScenarios(jp).scenarios[0].draft).toEqual(draft);
  expect(decodeDraft(jp, encoded)).toEqual(draft);
});

test('ordinary permit edits keep lawful status only for the date the answer describes', () => {
  let draft: JapanDraft = {
    ...jp.createDraft(),
    step: 0,
    simulationDate: '2026-11-23',
    applicationDate: '2026-11-24',
    reentry: [
      {
        route: 'ordinary',
        departureOn: '2026-11-26',
        lawfulStatus: true,
        permit: { effectiveOn: '2026-11-25' },
      },
    ],
  };
  function answer(id: string, value: string) {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get(id)!({ target: { value } });
  }
  answer('jp-simulationDate', '2026-11-25');
  expect(draft.applicationDate).toBe('2026-11-24');
  expect(draft.reentry[0].lawfulStatus).toBeUndefined();
  draft.step = 6;
  expect(form(draft)).toContain(
    t('jp.form.ordinaryHeldDay', 'en').replace('{date}', '2026-11-26'),
  );
  answer('jp-travel-ordinary-lawfulStatus', 'no');
  answer('jp-travel-ordinary-permit-effectiveOn', '2026-11-25');
  expect(draft.reentry[0].lawfulStatus).toBe(false);
  answer('jp-travel-ordinary-permit-effectiveOn', '2026-11-26');
  expect(draft.reentry[0].lawfulStatus).toBeUndefined();
});

test('birth departure method and return within permit validity can be answered and edited independently', () => {
  let draft: JapanDraft = {
    ...jp.createDraft(),
    step: 1,
    stayStart: '2026-10-01',
    permanentResidence: {
      routes: [{ route: 'child-birth', bornOn: '2026-10-01' }],
      evidence: {},
    },
    trips: [{ departed: '2026-10-15', returned: '2026-12-01' }],
  };
  function answer(key: string, value: string) {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get('jp-trips-0-' + key)!({ target: { value } });
  }
  answer('departure', 'permit');
  expect(draft.trips[0]).not.toHaveProperty('reentryPermit');
  answer('reentryPermit', 'no');
  expect(draft.trips[0]).toMatchObject({
    departure: 'permit',
    reentryPermit: false,
  });
  expect(jp.validateStep(draft)).toEqual({});
  expect(
    decodeDraft(jp, encodeDraft(jp, { ...draft, completed: true }))?.trips,
  ).toEqual(draft.trips);
  answer('departure', '');
  expect(draft.trips[0]).not.toHaveProperty('reentryPermit');
  form(draft);
  expect(fields.has('jp-trips-0-reentryPermit')).toBe(false);
});

test('selecting To confirm removes a previous explicit negative renewal answer before evaluation', () => {
  let draft: JapanDraft = {
    ...jp.createDraft(),
    step: 1,
    simulationDate: '2026-11-24',
    stayStart: '2013-01-01',
    permanentResidence: {
      routes: [
        {
          route: 'general',
          statusStart: '2016-10-01',
          newStatusStart: '2016-10-01',
        },
      ],
      evidence: {},
    },
    trips: [
      {
        departed: '2026-10-01',
        returned: '2026-11-10',
        stayExpiry: '2026-10-15',
        departure: 'permit',
        reentryPermit: true,
        renewalPending: false,
      },
    ],
  };
  expect(jp.run(draft, 'en').columns[0].pathways[0].timeEarliestDate).toBe(
    '2036-11-10',
  );
  form(draft, (patch) => {
    draft = { ...draft, ...patch };
  });
  fields.get('jp-trips-0-renewalPending')!({ target: { value: '' } });
  expect(draft.trips[0]).not.toHaveProperty('renewalPending');
  expect(jp.validateStep(draft)).toEqual({});
  expect(
    decodeDraft(jp, encodeDraft(jp, { ...draft, completed: true }))?.trips,
  ).toEqual(draft.trips);
  const assessed = jp.run(draft, 'en').columns[0].pathways[0];
  expect(assessed.timeStatus).toBe('UNKNOWN');
  expect(assessed.timeEarliestDate).toBeUndefined();
  expect(assessed.summary).toContain('confirm whether a timely renewal');
});

function generalTripDraft(): JapanDraft {
  return {
    ...jp.createDraft(),
    step: 1,
    simulationDate: '2027-04-03',
    residenceEvidenceOn: '2027-04-05',
    stayStart: '2015-04-01',
    permanentResidence: {
      routes: [
        {
          route: 'general',
          statusStart: '2016-04-01',
          newStatusStart: '2016-04-01',
        },
      ],
      evidence: {},
    },
    trips: [{ departed: '2026-10-01', returned: '2026-11-10' }],
  };
}

test('refugee PR and the travel document use the recorded method and evidence for the same return', () => {
  let draft = generalTripDraft();
  draft.completed = true;
  draft.permanentResidence = {
    routes: [{ route: 'refugee', statusStart: '2017-04-01' }],
    evidence: { ...prEvidence, protectionRecognition: 'refugee' },
  };
  const trip = draft.trips[0];
  const document = {
    route: 'refugee-travel-document',
    departureOn: trip.departed,
    returnOn: trip.returned,
    refugeeRecognition: true,
    hasJapaneseTravelDocument: true,
    permitVoided: false,
    permit: {
      effectiveOn: '2026-04-01',
      expiresOn: '2027-04-01',
      entryDeadlineNotSpecified: true,
      extensionApproved: false,
    },
  } as const;
  draft.reentry = [document];
  const markup = form(draft, (patch) => {
    draft = { ...draft, ...patch };
  });
  expect(markup).toContain(
    '<option value="refugee-travel-document">Japanese refugee travel document</option>',
  );
  fields.get('jp-trips-0-departure')!({ target: { value: document.route } });
  const restored = decodeDraft(jp, encodeDraft(jp, draft))!;
  expect(restored.trips[0].departure).toBe(document.route);
  function continuity(answers: JapanDraft) {
    return jp
      .run(answers, 'en')
      .columns[0].pathways.map(
        (path) =>
          path.checks.find((c) =>
            ['jp.pr.continuous-stay', 'jp.reentry.return-continuity'].includes(
              c.id,
            ),
          )?.status,
      );
  }
  expect(continuity(restored)).toEqual(['MET', 'MET']);
  const voided = {
    ...restored,
    reentry: [{ ...document, permitVoided: true }],
  };
  expect(continuity(voided)).toEqual(['NOT_MET', 'NOT_MET']);
  expect(continuity({ ...restored, reentry: [] })).toEqual(['UNKNOWN']);
});

test.each([
  ['2024-04-05', 'NOT_MET', '2034-04-07', undefined],
  ['2024-04-08', 'MET', '2027-04-03', '2027-04-05'],
  ['', 'UNKNOWN', undefined, undefined],
] as const)(
  'general PR alone evaluates the shared trip decision "%s" after sharing',
  (decision, status, milestone, filing) => {
    let draft = generalTripDraft();
    draft.completed = true;
    draft.dateOfBirth = '1990-05-01';
    draft.permanentResidence.evidence = prEvidence;
    draft.trips = [
      {
        departed: '2024-04-01',
        returned: '2024-04-07',
        departure: 'deemed',
        stayExpiry: '2024-04-03',
        renewalPending: true,
      },
    ];
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get('jp-trips-0-renewalDecisionOn')!({
      target: { value: decision },
    });
    const restored = decodeDraft(jp, encodeDraft(jp, draft))!;
    expect(restored.trips[0].renewalDecisionOn).toBe(decision || undefined);
    const paths = jp.run(restored, 'en').columns[0].pathways;
    expect(paths).toHaveLength(1);
    expect(
      paths[0].checks.find((check) => check.id === 'jp.pr.continuous-stay')
        ?.status,
    ).toBe(status);
    expect(paths[0].timeEarliestDate).toBe(milestone);
    expect(paths[0].earliestDate).toBe(filing);
  },
);

test.each([
  ['stayExpiry', 'stayExpiresOn', '2026-11-16', '2026-11-17'],
  ['renewalPending', 'timelyRenewalPending', 'yes', 'no'],
  ['specialPermanentResident', 'specialPermanentResident', 'yes', 'no'],
  ['newLandingOn', 'newLandingOn', '2026-11-10', '2026-11-09'],
] as const)(
  'history and re-entry share edits and clear %s',
  (historyKey, travelKey, first, second) => {
    let draft = generalTripDraft();
    const trip = draft.trips[0];
    trip.departure = 'deemed';
    draft.reentry = [
      { route: 'deemed', departureOn: trip.departed, returnOn: trip.returned },
      {
        route: 'ordinary',
        departureOn: trip.departed,
        returnOn: trip.returned,
      },
      {
        route: 'refugee-travel-document',
        departureOn: trip.departed,
        returnOn: '2026-11-11',
      },
    ];
    const edit = (step: number, id: string, value: string) => {
      draft.step = step;
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get(id)!({ target: { value } });
    };
    edit(1, 'jp-trips-0-' + historyKey, first);
    const displayed = form({ ...draft, step: 6 });
    for (const route of draft.reentry.slice(0, 2)) {
      expect(route[travelKey]).toBeUndefined();
      const input = displayed.split(
        'id="jp-travel-' + route.route + '-' + travelKey + '"',
      )[1];
      expect(input).toBeDefined();
      if (first === 'yes')
        expect(input.split('</select>')[0]).toContain(
          '<option value="yes" selected',
        );
      else expect(input.split('/>')[0]).toContain('value="' + first + '"');
    }
    expect(draft.reentry[2][travelKey]).toBeUndefined();
    edit(6, 'jp-travel-ordinary-' + travelKey, second);
    const restored = decodeDraft(jp, encodeDraft(jp, draft))!;
    expect(restored.trips[0][historyKey]).toBeUndefined();
    expect(restored.reentry[0][travelKey]).toBeUndefined();
    expect(restored.reentry[1][travelKey]).toBe(
      second === 'no' ? false : second,
    );
    edit(1, 'jp-trips-0-' + historyKey, '');
    for (const route of draft.reentry) expect(route[travelKey]).toBeUndefined();
  },
);

test('editing one shared answer leaves other explicit disagreements visible until corrected', () => {
  let draft = generalTripDraft();
  const trip = draft.trips[0];
  trip.stayExpiry = '2026-11-14';
  trip.renewalPending = false;
  draft.reentry = [
    {
      route: 'deemed',
      departureOn: trip.departed,
      returnOn: trip.returned,
      stayExpiresOn: '2026-11-16',
      timelyRenewalPending: true,
    },
  ];
  const edit = (id: string, value: string) => {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get('jp-trips-0-' + id)!({ target: { value } });
  };
  edit('renewalDecisionOn', '2026-11-13');
  expect(draft.trips[0]).toMatchObject({
    stayExpiry: '2026-11-14',
    renewalPending: false,
  });
  expect(draft.reentry[0]).toMatchObject({
    stayExpiresOn: '2026-11-16',
    timelyRenewalPending: true,
  });
  expect(draft.trips[0].renewalDecisionOn).toBe('2026-11-13');
  expect(draft.reentry[0].renewalDecisionOn).toBeUndefined();
  edit('renewalPending', 'no');
  expect(draft.reentry[0].stayExpiresOn).toBe('2026-11-16');
  expect(draft.reentry[0].timelyRenewalPending).toBeUndefined();
  expect(draft.trips[0].renewalPending).toBe(false);
});

test.each(['ordinary', 'deemed', 'refugee-travel-document'] as const)(
  '%s flags a pre-departure decision on an application marked pending at departure',
  (route) => {
    const draft: JapanDraft = {
      ...jp.createDraft(),
      step: 6,
      completed: true,
      simulationDate: '2026-11-24',
      reentry: [
        {
          route,
          ...(route === 'deemed' && { alreadyDeparted: true }),
          departureOn: '2024-04-01',
          stayExpiresOn: '2024-04-03',
          returnOn: '2024-04-07',
          timelyRenewalPending: true,
          renewalDecisionOn: '2024-03-29',
        },
      ],
    };
    const prefix = 'jp-travel-' + route + '-';
    expect(jp.validateStep(draft)).toEqual({
      [prefix + 'timelyRenewalPending']: 'jp.error.renewalBeforeDeparture',
      [prefix + 'renewalDecisionOn']: 'jp.error.renewalBeforeDeparture',
    });
    expect(form(draft)).toContain(prefix + 'renewalDecisionOn-error');
    expect(decodeDraft(jp, encodeDraft(jp, draft))).toBeUndefined();
    expect(jp.restoreStoredDraft!(draft)).toEqual({
      ...draft,
      completed: false,
    });
    expect(jp.run(draft, 'en').shortCircuit?.reason).toBe(
      'renewal-before-departure',
    );

    // Day-only dates allow a decision later on departure day.
    draft.reentry[0].renewalDecisionOn = '2024-04-01';
    expect(jp.validateStep(draft)).toEqual({});
    // A later decision alone does not establish the application was pending at departure.
    draft.reentry[0].timelyRenewalPending = false;
    draft.reentry[0].renewalDecisionOn = '2024-04-05';
    expect(decodeDraft(jp, encodeDraft(jp, draft))).toEqual(draft);
  },
);

async function copyJapanShare(draft: JapanDraft) {
  const writeText = vi
    .fn<(url: string) => Promise<void>>()
    .mockResolvedValue(undefined);
  vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  let copy: (() => Promise<void>) | undefined;
  function findCopy(node: ReactNode) {
    Children.forEach(node, (child) => {
      if (
        !isValidElement<{
          children?: ReactNode;
          onClick?: () => Promise<void>;
        }>(child)
      )
        return;
      if (child.type === 'button') copy = child.props.onClick;
      else findCopy(child.props.children);
    });
  }
  function Probe() {
    const share = ShareLink({ country: jp, draft });
    findCopy(share);
    return share;
  }
  renderToStaticMarkup(<Probe />);
  expect(copy).toBeDefined();
  await copy!();
  const url = new URL(writeText.mock.calls[0][0]);
  expect(url.pathname).toMatch(/\/japan\/result$/);
  return new URLSearchParams(url.hash.slice(1)).get('s')!;
}

test('loading, refreshing and sharing an old named plan agree about a renewal pending at departure', async () => {
  const plan = {
    id: 'legacy',
    name: 'Renewal',
    savedAt: '2026-11-24',
    draft: {
      ...jp.createDraft(),
      answerFormat: undefined,
      completed: true,
      simulationDate: '2026-11-24',
      reentry: [
        {
          route: 'ordinary' as const,
          departureOn: '2024-04-01',
          returnOn: '2024-04-07',
          stayExpiresOn: '2024-04-03',
          timelyRenewalPending: true,
          renewalDecisionOn: '2024-03-29',
        },
      ],
    },
  };
  const planKey = 'jp-immigration-scenarios-v1';
  const draftKey = 'jp-immigration-draft-v1';
  const storage = new Map([[planKey, JSON.stringify([plan])]]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const readAndLoad = () => {
    const saved = readScenarios(jp).scenarios[0];
    expect(JSON.parse(storage.get(planKey)!)[0].draft).toEqual(saved.draft);
    const loaded = loadScenario(jp, saved);
    expect(loaded).toEqual(saved.draft);
    expect(JSON.parse(storage.get(draftKey)!)).toEqual(loaded);
    const refreshed = draftStorage(jp).draft!;
    expect(refreshed).toEqual(loaded);
    expect(JSON.parse(storage.get(draftKey)!)).toEqual(loaded);
    return refreshed;
  };
  const unfinished = jp.createDraft();
  draftStorage(jp, unfinished);
  const finish = t('jp.result.finishQuestionnaire', 'en');
  expect(readPageResult(jp, 'en')).toEqual({
    draft: unfinished,
    correction: finish,
  });
  expect(readPageResult(jp, 'en', encodeDraft(jp, unfinished))).toEqual({
    correction: finish,
  });

  const invalid = readAndLoad();
  const legacyShare = encodeDraft(jp, plan.draft);
  const correction = t('jp.result.correctRenewalAtDeparture', 'en').replace(
    '{step}',
    t('jp.form.step6', 'en'),
  );
  expect(readPageResult(jp, 'en', invalid)).toEqual({
    draft: invalid,
    correction,
  });
  expect(readPageResult(jp, 'en')).toEqual({ draft: invalid, correction });
  expect(readPageResult(jp, 'en', legacyShare)).toEqual({ correction });
  expect(invalid).toMatchObject({ completed: false, step: 6 });
  expect(renderToStaticMarkup(<ShareLink country={jp} draft={invalid} />)).toBe(
    '',
  );
  expect(decodeDraft(jp, encodeDraft(jp, invalid), true)).toBeUndefined();

  // An old comparison can also carry a stale incomplete flag after a valid edit.
  plan.draft.completed = false;
  plan.draft.reentry[0].renewalDecisionOn = '2024-04-05';
  storage.set(planKey, JSON.stringify([plan]));
  const corrected = readAndLoad();
  expect(corrected.completed).toBe(true);
  expect(readPageResult(jp, 'en', legacyShare)).toEqual({ correction });
  expect(JSON.parse(storage.get(draftKey)!)).toEqual(corrected);
  expect(readPageResult(jp, 'en').result).toEqual(jp.run(corrected, 'en'));

  const encoded = await copyJapanShare(corrected);
  expect(decodeDraft(jp, encoded, true)).toEqual(corrected);
  // Opened beside the loaded plan, the link leaves the local draft as it is.
  expect(readPageResult(jp, 'en', encoded)).toEqual({
    draft: corrected,
    result: jp.run(corrected, 'en'),
    shared: true,
    kept: true,
  });
  expect(decodeDraft(jp, encodeDraft(jp, plan.draft), true)).toEqual(corrected);
});

test('a contradictory permit extension is never assessed from a draft, scenario preview or share', () => {
  const draft: JapanDraft = {
    ...jp.createDraft(),
    completed: true,
    reentry: [
      {
        route: 'ordinary',
        permit: { expiresOn: '2027-04-05', extendedUntil: '2027-04-04' },
      },
    ],
  };
  const country = { ...jp, run: vi.fn(jp.run) };
  const correction = t('jp.result.finishQuestionnaire', 'en');
  expect(readPageResult(country, 'en', draft)).toMatchObject({
    draft: { completed: false, step: 6 },
    correction,
  });
  expect(
    readPageResult(country, 'en', draft, 'preview').result,
  ).toBeUndefined();
  expect(readPageResult(country, 'en', encodeDraft(country, draft))).toEqual({
    correction,
  });
  const comparison = renderToStaticMarkup(
    <LocaleContext value={{ locale: 'en', setLocale: () => {} }}>
      <WhatIfView country={country} draft={draft} />
    </LocaleContext>,
  );
  expect(comparison).toContain(correction);
  expect(comparison).not.toContain(t('share.copy', 'en'));
  expect(country.run).not.toHaveBeenCalled();
});

test.each([true, false])(
  'matching history and re-entry answers expose a renewal chronology error (decision in history: %s)',
  (decisionInHistory) => {
    const draft = generalTripDraft();
    const departed = '2024-04-01';
    const returned = '2024-04-07';
    const decision = '2024-03-29';
    draft.completed = true;
    draft.trips = [
      {
        departed,
        returned,
        stayExpiry: '2024-04-03',
        ...(decisionInHistory
          ? { renewalDecisionOn: decision }
          : { renewalPending: true }),
      },
    ];
    draft.reentry = [
      {
        route: 'ordinary',
        departureOn: departed,
        returnOn: returned,
        ...(decisionInHistory
          ? { timelyRenewalPending: true }
          : { renewalDecisionOn: decision }),
      },
    ];
    for (const [step, field] of [
      [
        1,
        'jp-trips-0-' +
          (decisionInHistory ? 'renewalDecisionOn' : 'renewalPending'),
      ],
      [
        6,
        'jp-travel-ordinary-' +
          (decisionInHistory ? 'timelyRenewalPending' : 'renewalDecisionOn'),
      ],
    ] as const)
      expect(jp.validateStep({ ...draft, step })).toEqual({
        [field]: 'jp.error.renewalBeforeDeparture',
      });
    expect(decodeDraft(jp, encodeDraft(jp, draft))).toBeUndefined();

    draft.reentry[0].returnOn = '2024-04-08';
    expect(jp.validateStep(draft)).toEqual({});
    expect(decodeDraft(jp, encodeDraft(jp, draft))).toEqual(draft);
  },
);

test.each([false, true])(
  'renewal chronology uses explicit evidence across re-entry routes even when copies disagree (with history: %s)',
  (withHistory) => {
    const draft = generalTripDraft();
    const departureOn = '2024-04-01';
    const returnOn = '2024-04-07';
    draft.step = 6;
    draft.completed = true;
    draft.trips = withHistory
      ? [
          {
            departed: departureOn,
            returned: returnOn,
            stayExpiry: '2024-04-03',
            renewalPending: false,
            renewalDecisionOn: '2024-04-05',
          },
        ]
      : [];
    if (!withHistory) draft.permanentResidence.routes = [];
    draft.reentry = [
      { route: 'ordinary', departureOn, returnOn, timelyRenewalPending: true },
      {
        route: 'deemed',
        departureOn,
        newLandingOn: returnOn,
        renewalDecisionOn: '2024-03-29',
      },
    ];
    expect(jp.validateStep(draft)).toEqual({
      'jp-travel-ordinary-timelyRenewalPending':
        'jp.error.renewalBeforeDeparture',
      'jp-travel-deemed-renewalDecisionOn': 'jp.error.renewalBeforeDeparture',
    });
    expect(decodeDraft(jp, encodeDraft(jp, draft))).toBeUndefined();

    draft.reentry[1].newLandingOn = '2024-04-08';
    expect(jp.validateStep(draft)).toEqual({});
    expect(decodeDraft(jp, encodeDraft(jp, draft))).toBeDefined();
  },
);

test('both forms display, edit and clear the renewal decision for the same itinerary', () => {
  let draft = generalTripDraft();
  const trip = draft.trips[0];
  draft.reentry = [
    {
      route: 'deemed',
      departureOn: trip.departed,
      returnOn: trip.returned,
      renewalDecisionOn: '2026-11-09',
    },
    {
      route: 'ordinary',
      departureOn: trip.departed,
      returnOn: '2026-11-15',
      renewalDecisionOn: '2026-11-14',
    },
  ];
  const atStep = (step: number) => {
    draft = { ...draft, step };
    return form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
  };
  const history = 'jp-trips-0-renewalDecisionOn';
  const travel = 'jp-travel-deemed-renewalDecisionOn';
  expect(atStep(1)).toMatch(
    new RegExp('id="' + history + '"[^>]*value="2026-11-09"'),
  );
  fields.get(history)!({ target: { value: '2026-11-11' } });
  expect(atStep(6)).toMatch(
    new RegExp('id="' + travel + '"[^>]*value="2026-11-11"'),
  );
  fields.get(travel)!({ target: { value: '' } });
  expect(atStep(1)).toMatch(new RegExp('id="' + history + '"[^>]*value=""'));
  fields.get(history)!({ target: { value: '2026-11-12' } });
  atStep(6);
  fields.get(travel)!({ target: { value: '2026-11-13' } });
  expect(atStep(1)).toMatch(
    new RegExp('id="' + history + '"[^>]*value="2026-11-13"'),
  );
  fields.get(history)!({ target: { value: '' } });
  const shared = decodeDraft(jp, encodeDraft(jp, draft))!;
  expect(shared.trips[0].renewalDecisionOn).toBeUndefined();
  expect(shared.reentry[0].renewalDecisionOn).toBeUndefined();
  expect(shared.reentry[1].renewalDecisionOn).toBe('2026-11-14');
});

test.each([false, true])(
  'clearing a landing used as the sole return date preserves other explicit answers (different explicit answer: %s)',
  (conflict) => {
    let draft = generalTripDraft();
    const trip = draft.trips[0];
    draft.trips.push({
      departed: '2018-01-01',
      returned: '2018-01-15',
      newLandingOn: '2018-01-15',
    });
    draft.reentry = [
      {
        route: 'deemed',
        departureOn: trip.departed,
        newLandingOn: trip.returned,
      },
      {
        route: 'ordinary',
        departureOn: trip.departed,
        returnOn: trip.returned,
      },
    ];
    draft.step = 6;
    const edit = (key: string, value: string) => {
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get('jp-travel-deemed-' + key)!({ target: { value } });
    };
    edit('passportValid', 'yes');
    if (conflict)
      draft.reentry.push({
        route: 'refugee-travel-document',
        departureOn: trip.departed,
        returnOn: trip.returned,
        newLandingOn: '2026-11-09',
      });
    draft = decodeDraft(jp, encodeDraft(jp, draft))!;
    expect(draft.trips[0].newLandingOn).toBeUndefined();
    expect(draft.reentry[1].newLandingOn).toBeUndefined();
    expect(draft.reentry[0].newLandingOn).toBe(trip.returned);
    edit('newLandingOn', '');
    const saved = decodeDraft(jp, encodeDraft(jp, draft))!;
    expect(saved.trips[0].newLandingOn).toBeUndefined();
    expect(saved.reentry[0].newLandingOn).toBeUndefined();
    expect(saved.reentry[1].newLandingOn).toBeUndefined();
    expect(saved.trips[1].newLandingOn).toBe('2018-01-15');
    if (conflict) expect(saved.reentry[2].newLandingOn).toBe('2026-11-09');
  },
);

test.each([1, 6])(
  'correcting the expiry on step %i clears both obsolete expiry copies from a saved comparison',
  (step) => {
    let draft = generalTripDraft();
    const trip = draft.trips[0];
    trip.departure = 'deemed';
    trip.stayExpiry = '2026-12-01';
    trip.reentryStayExpiry = '2026-12-02';
    draft.reentry = [
      {
        route: 'deemed',
        departureOn: trip.departed,
        returnOn: trip.returned,
        stayExpiresOn: '2026-12-02',
        historyStayExpiry: '2026-12-01',
      },
    ];
    draft.step = step;
    draft = decodeDraft(jp, encodeDraft(jp, draft))!;
    expect(jp.run(draft, 'en').columns[0].pathways[0].summary).toContain(
      'Check both records',
    );
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    const input =
      step === 1 ? 'jp-trips-0-stayExpiry' : 'jp-travel-deemed-stayExpiresOn';
    fields.get(input)!({ target: { value: '2026-12-03' } });
    const saved = decodeDraft(jp, encodeDraft(jp, draft))!;
    expect(saved.trips[0].stayExpiry).toBe(
      step === 1 ? '2026-12-03' : undefined,
    );
    expect(saved.trips[0]).not.toHaveProperty('reentryStayExpiry');
    expect(saved.reentry[0].stayExpiresOn).toBe(
      step === 6 ? '2026-12-03' : undefined,
    );
    expect(saved.reentry[0]).not.toHaveProperty('historyStayExpiry');
    expect(jp.run(saved, 'en').columns[0].pathways[0].summary).not.toContain(
      'Check both records',
    );
  },
);

test('changing travel dates in a saved comparison releases the original history match', () => {
  let draft = generalTripDraft();
  const trip = draft.trips[0];
  trip.renewalPending = false;
  draft.reentry = [
    {
      route: 'ordinary',
      departureOn: trip.departed,
      returnOn: '2026-11-12',
      comparisonHistoryReturnOn: trip.returned,
    },
  ];
  draft.step = 6;
  const edit = (key: string, value: string) => {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get('jp-travel-ordinary-' + key)!({ target: { value } });
  };
  edit('timelyRenewalPending', 'yes');
  expect(draft.trips[0].renewalPending).toBeUndefined();
  expect(form({ ...draft, step: 1 })).toMatch(
    /id="jp-trips-0-renewalPending"[^>]*>.*?<option value="yes" selected/s,
  );
  edit('returnOn', '2026-11-13');
  expect(draft.reentry[0].comparisonHistoryReturnOn).toBeUndefined();
  edit('timelyRenewalPending', 'no');
  expect(draft.trips[0].renewalPending).toBeUndefined();
  expect(draft.reentry[0].timelyRenewalPending).toBe(false);
});

test('a new landing before departure has a field error even without a separate return date', () => {
  const draft: JapanDraft = {
    ...jp.createDraft(),
    step: 6,
    completed: true,
    reentry: [
      {
        route: 'deemed',
        alreadyDeparted: true,
        departureOn: '2024-04-01',
        newLandingOn: '2024-03-31',
      },
    ],
  };
  const id = 'jp-travel-deemed-newLandingOn';
  expect(jp.validateStep(draft)).toEqual({ [id]: 'jp.error.order' });
  expect(form(draft)).toContain('aria-describedby="' + id + '-error"');
  expect(decodeDraft(jp, encodeDraft(jp, draft))).toBeUndefined();
  draft.reentry[0].newLandingOn = '2024-04-01';
  expect(jp.validateStep(draft)).toEqual({});
  expect(decodeDraft(jp, encodeDraft(jp, draft))).toEqual(draft);
});

test.each([
  ['2026-11-24', undefined, true, true],
  ['2026-11-24', '2026-12-01', true, true],
  ['2026-11-26', undefined, false, true],
  ['2026-11-27', undefined, false, false],
] as const)(
  'shared PR result describes the trip as of %s, with filing date %s',
  (simulationDate, applicationDate, plannedDeparture, plannedReturn) => {
    const draft: JapanDraft = {
      ...generalTripDraft(),
      simulationDate,
      applicationDate,
      completed: true,
      trips: [
        { departed: '2026-11-26', returned: '2026-11-27', departure: 'none' },
      ],
    };
    expect(jp.validateStep(draft)).toEqual({});
    const restored = decodeDraft(jp, encodeDraft(jp, draft))!;
    const zh = jp.run(restored, 'zh-CN').columns[0].pathways[0].summary;
    const en = jp.run(restored, 'en').columns[0].pathways[0].summary;
    expect(zh).toContain(
      plannedDeparture
        ? '计划于 2026-11-26 不持再入国许可出境'
        : '于 2026-11-26 未持再入国许可出境',
    );
    expect(en).toContain(
      plannedDeparture
        ? 'You plan to leave without re-entry permission on 2026-11-26'
        : 'You left without re-entry permission on 2026-11-26',
    );
    expect(zh).toContain(
      plannedReturn
        ? '若按计划于 2026-11-27 返日，连续在留将从该日重新起算'
        : '连续在留从返日的 2026-11-27 重新起算',
    );
    expect(en).toContain(
      plannedReturn
        ? 'If you return as planned on 2026-11-27, your unbroken stay would restart'
        : 'The unbroken stay restarted on return on 2026-11-27',
    );
  },
);

test.each(['ordinary', 'deemed', 'refugee-travel-document'] as const)(
  '%s accepts a future return plan and flags a future landing as an invalid fact',
  (route) => {
    const simulationDate = '2026-11-24';
    const departureAnswer = route === 'deemed' ? { alreadyDeparted: null } : {};
    const planned: JapanDraft = {
      ...jp.createDraft(),
      simulationDate,
      step: 6,
      completed: true,
      reentry: [
        {
          route,
          ...departureAnswer,
          departureOn: '2026-11-26',
          returnOn: '2026-11-27',
        },
      ],
    };
    expect(jp.validateStep(planned)).toEqual({});
    expect(decodeDraft(jp, encodeDraft(jp, planned))).toEqual(planned);

    const invalid = {
      ...planned,
      reentry: [
        { route, departureOn: '2026-11-26', newLandingOn: '2026-11-27' },
      ],
    };
    const field = 'jp-travel-' + route + '-newLandingOn';
    expect(jp.validateStep(invalid)).toEqual({
      [field]: 'jp.error.futureFact',
    });
    expect(form(invalid)).toContain('aria-describedby="' + field + '-error"');
    expect(decodeDraft(jp, encodeDraft(jp, invalid))).toBeUndefined();

    const editable = { ...invalid, completed: false };
    expect(jp.restoreStoredDraft!(invalid)).toEqual(editable);
    expect(jp.decodeDraft(editable)).toEqual(editable);
    const oldResult = jp.run(invalid, 'en');
    expect(oldResult.columns).toEqual([]);
    expect(oldResult.shortCircuit?.message).toContain(
      'after the simulation date',
    );

    const actual = {
      ...planned,
      reentry: [
        {
          route,
          ...(route === 'deemed' && { alreadyDeparted: true }),
          departureOn: simulationDate,
          newLandingOn: simulationDate,
        },
      ],
    };
    expect(jp.validateStep(actual)).toEqual({});
    expect(decodeDraft(jp, encodeDraft(jp, actual))).toEqual(actual);
  },
);

test('a departure explicitly recorded as completed must have occurred by the simulation date', () => {
  const draft: JapanDraft = {
    ...jp.createDraft(),
    step: 6,
    simulationDate: '2026-11-24',
    reentry: [
      { route: 'deemed', departureOn: '2026-11-26', alreadyDeparted: true },
    ],
  };
  expect(jp.validateStep(draft)).toEqual({
    'jp-travel-deemed-departureOn': 'jp.error.futureFact',
  });
  expect(
    jp.validateStep({
      ...draft,
      reentry: [{ ...draft.reentry[0], alreadyDeparted: false }],
    }),
  ).toEqual({});
  // The departure question returns only with the error of the last check.
  const departed = 'jp-travel-deemed-alreadyDeparted';
  form(draft, undefined, {});
  expect(fields.has(departed)).toBe(false);
  form(draft);
  expect(fields.has(departed)).toBe(true);
});

test('a comparison can retain the original planned return only as a valid date', () => {
  const draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '2026-11-24',
    completed: true,
    stayStart: '2016-04-01',
    permanentResidence: { routes: [{ route: 'child' }], evidence: {} },
    trips: [{ departed: '2026-11-26', returned: '2026-11-27' }],
    reentry: [
      {
        route: 'deemed',
        alreadyDeparted: null,
        departureOn: '2026-11-26',
        returnOn: '2026-11-28',
        comparisonHistoryReturnOn: '2026-11-27',
      },
    ],
  };
  expect(decodeDraft(jp, encodeDraft(jp, draft))).toEqual(draft);
  for (const invalid of ['2026-02-30', 27, null])
    expect(
      jp.decodeDraft({
        ...draft,
        reentry: [{ ...draft.reentry[0], comparisonHistoryReturnOn: invalid }],
      }),
    ).toBeUndefined();
});

test('dated facts use the simulation day across nested questionnaire fields', () => {
  const future = '2026-11-25';
  const draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '2026-11-24',
    applicationDate: future,
    dateOfBirth: future,
    stayStart: future,
    trips: [
      {
        departed: future,
        returned: future,
        newLandingOn: future,
        stayExpiry: future,
        renewalDecisionOn: future,
      },
    ],
    permanentResidence: {
      routes: [
        {
          route: 'general',
          statusStart: future,
          newStatusStart: future,
          excluded: [{ from: future, to: future }],
        },
        { route: 'spouse', marriedLifeFrom: future },
        { route: 'child-birth', bornOn: future, birthRegisteredOn: future },
        { route: 'teijusha', statusStart: future },
        { route: 'refugee', statusStart: future },
        {
          route: 'hsp70',
          statusStart: future,
          recognisedOn: future,
          historical: { on: future },
          current: { on: future },
        },
        { route: 'j-skip', recognisedOn: future },
      ],
      evidence: {
        status: {
          kind: 'engineer',
          decisionOn: future,
          expiresOn: future,
          transitionPermitExpiresOn: future,
        },
        addressNotices: [{ eventOn: future, notifiedOn: future }],
        affiliationNotices: [{ eventOn: future, notifiedOn: future }],
        schoolChildren: [{ bornOn: future }],
        specialPermission: { kind: 'stay', grantedOn: future },
      },
    },
    naturalisation: {
      routes: [{ route: 'spouse', marriedOn: future }],
      evidence: {
        domicileFrom: future,
        residenceFrom: future,
        officialGazetteOn: future,
        familyRegistrationOn: future,
      },
    },
    reentry: [
      {
        route: 'ordinary',
        departureOn: future,
        returnOn: future,
        stayExpiresOn: future,
        newLandingOn: future,
        renewalDecisionOn: future,
        extensionFeeOn: future,
        permit: {
          effectiveOn: future,
          expiresOn: future,
          extendedUntil: future,
        },
      },
    ],
  };
  const futureFacts = [
    ['jp-dateOfBirth', 'jp-stayStart'],
    ['jp-trips-0-newLandingOn', 'jp-trips-0-renewalDecisionOn'],
    [
      'jp-pr-general-statusStart',
      'jp-pr-general-newStatusStart',
      'jp-pr-general-excluded-0-from',
      'jp-pr-general-excluded-0-to',
      'jp-pr-spouse-marriedLifeFrom',
      'jp-pr-child-birth-bornOn',
      'jp-pr-child-birth-birthRegisteredOn',
      'jp-pr-teijusha-statusStart',
      'jp-pr-refugee-statusStart',
      'jp-pr-hsp70-statusStart',
      'jp-pr-hsp70-recognisedOn',
      'jp-pr-j-skip-recognisedOn',
    ],
    [
      'jp-pr-status-decisionOn',
      'jp-pr-addressNotices-0-eventOn',
      'jp-pr-addressNotices-0-notifiedOn',
      'jp-pr-affiliationNotices-0-eventOn',
      'jp-pr-affiliationNotices-0-notifiedOn',
    ],
    ['jp-pr-schoolChildren-0-bornOn', 'jp-pr-specialPermission-grantedOn'],
    [
      'jp-nat-spouse-marriedOn',
      'jp-nat-domicileFrom',
      'jp-nat-residenceFrom',
      'jp-nat-officialGazetteOn',
      'jp-nat-familyRegistrationOn',
    ],
    ['jp-travel-ordinary-newLandingOn', 'jp-travel-ordinary-renewalDecisionOn'],
  ];

  for (const [step, fields] of futureFacts.entries()) {
    expect(jp.validateStep({ ...draft, step })).toEqual(
      Object.fromEntries(fields.map((field) => [field, 'jp.error.futureFact'])),
    );
    expect(jp.validateStep({ ...draft, step, simulationDate: future })).toEqual(
      {},
    );
  }
});

test('the general PR questionnaire sends the departure method and permit validity through to the stay calculation', () => {
  let draft = generalTripDraft();
  const answer = (field: string, value: string) => {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get('jp-trips-0-' + field)!({ target: { value } });
  };
  const assessed = () => jp.run(draft, 'en').columns[0].pathways[0];
  const missingMethod = form(draft);
  expect(missingMethod).toContain('Check your departure record');
  expect(missingMethod).toContain(
    'aria-describedby="jp-trips-0-departure-hint"',
  );
  expect(fields.has('jp-trips-0-reentryPermit')).toBe(false);
  expect(jp.validateStep(draft)).toEqual({});
  const missing = assessed();
  expect(missing.timeStatus).toBe('UNKNOWN');
  expect(missing.earliestDate).toBeUndefined();
  expect(missing.timeEarliestDate).toBeUndefined();
  answer('departure', 'none');
  expect(assessed().timeEarliestDate).toBe('2036-11-10');
  answer('departure', 'deemed');
  expect(assessed().timeStatus).toBe('MET');
  expect(form(draft)).not.toContain('Check your departure record');
  expect(fields.has('jp-trips-0-reentryPermit')).toBe(false);
  expect(fields.has('jp-trips-0-specialPermanentResident')).toBe(true);
  answer('specialPermanentResident', 'yes');
  expect(
    decodeDraft(jp, encodeDraft(jp, draft))?.trips[0].specialPermanentResident,
  ).toBe(true);
  answer('departure', 'permit');
  expect(draft.trips[0]).not.toHaveProperty('specialPermanentResident');
  form(draft);
  expect(fields.has('jp-trips-0-specialPermanentResident')).toBe(false);
  expect(assessed().timeStatus).toBe('UNKNOWN');
  expect(jp.validateStep(draft)).toEqual({});
  answer('reentryPermit', 'no');
  expect(draft.trips[0]).toMatchObject({
    departure: 'permit',
    reentryPermit: false,
  });
  const expired = assessed();
  expect(expired.status).toBe('NOT_MET');
  expect(expired.earliestDate).toBeUndefined();
  expect(expired.timeEarliestDate).toBe('2036-11-10');
  const natOnly = {
    ...draft,
    permanentResidence: { routes: [], evidence: {} },
    naturalisation: { routes: [{ route: 'general' as const }], evidence: {} },
  };
  form(draft);
  const prFields = [...fields.keys()];
  form(natOnly);
  expect([...fields.keys()]).toEqual(prFields);
  answer('reentryPermit', 'yes');
  expect(assessed().timeStatus).toBe('MET');
  answer('departure', '');
  expect(draft.trips[0]).not.toHaveProperty('reentryPermit');
  expect(assessed().timeStatus).toBe('UNKNOWN');
  const shared = decodeDraft(
    jp,
    encodeDraft(jp, { ...draft, completed: true }),
  );
  expect(shared?.trips).toEqual(draft.trips);
  expect(jp.run(shared!, 'en').columns[0].pathways[0].timeStatus).toBe(
    'UNKNOWN',
  );
});

test.each([true, false])(
  'a shared trip with no departure method and a stale permit answer (%s) still needs confirmation',
  (previousAnswer) => {
    const previous = generalTripDraft();
    previous.trips[0].reentryPermit = previousAnswer;
    previous.completed = true;
    let draft = decodeDraft(jp, encodeDraft(jp, previous))!;
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    expect(fields.has('jp-trips-0-reentryPermit')).toBe(false);
    const result = jp.run(draft, 'en').columns[0].pathways[0];
    expect(result.timeStatus).toBe('UNKNOWN');
    expect(result.earliestDate).toBeUndefined();
    fields.get('jp-trips-0-departure')!({ target: { value: 'permit' } });
    expect(draft.trips[0]).not.toHaveProperty('reentryPermit');
    form(draft);
    expect(fields.has('jp-trips-0-reentryPermit')).toBe(true);
  },
);

test.each([
  ['2026-11-24', '2027-04-26', '2027-04-19'],
  ['2027-04-26', '2027-04-18', '2027-04-19'],
])(
  'the declaration requires departure by both today (%s) and the simulation date (%s)',
  (today, simulationDate, departureOn) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(today + 'T12:00:00Z'));
    const draft: JapanDraft = {
      ...jp.createDraft(),
      simulationDate,
      step: 6,
      reentry: [
        { route: 'deemed', departureOn, declaredIntentAtDeparture: true },
      ],
    };
    expect(jp.validateStep(draft)).toHaveProperty(
      'jp-travel-deemed-declaredIntentAtDeparture',
    );
    for (const completed of [true, false])
      expect(
        decodeDraft(jp, encodeDraft(jp, { ...draft, completed })),
      ).toBeUndefined();
    const planned = {
      ...draft,
      reentry: [{ route: 'deemed' as const, departureOn }],
    };
    const html = form(planned);
    expect(html).toContain('Planned departure on ' + departureOn);
    expect(html).not.toContain(
      'id="jp-travel-deemed-declaredIntentAtDeparture"',
    );
    const route = jp.run(draft, 'en').columns[0].pathways[0];
    expect(route.summary).toContain('Planned departure on ' + departureOn);
    expect(
      route.checks.find((c) => c.id === 'jp.reentry.deemed-eligibility')
        ?.status,
    ).toBe('UNKNOWN');
  },
);

test.each([
  ['yes', true],
  ['no', false],
] as const)(
  'a %s answer confirmed for an actual departure survives sharing and changing a separate filing date',
  (answer, expected) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-24T12:00:00Z'));
    let draft: JapanDraft = {
      ...jp.createDraft(),
      step: 6,
      completed: true,
      stayStart: '2013-01-01',
      permanentResidence: { routes: [{ route: 'child' }], evidence: {} },
      reentry: [
        {
          route: 'deemed',
          departureOn: '2026-11-24',
        },
      ],
    };
    const answerField = (field: string, value: string) => {
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get('jp-travel-deemed-' + field)!({ target: { value } });
    };
    expect(form(draft)).not.toContain(
      'id="jp-travel-deemed-declaredIntentAtDeparture"',
    );
    answerField('alreadyDeparted', 'yes');
    answerField('declaredIntentAtDeparture', answer);
    const adjusted = jp.whatif.apply(draft, {
      ...jp.whatif.initial(draft),
      applicationDate: '2026-11-01',
    });
    expect(adjusted.reentry[0]).toMatchObject({
      declaredIntentAtDeparture: expected,
      declarationForDepartureOn: '2026-11-24',
    });
    expect(jp.restoreStoredDraft!(adjusted)).toEqual(adjusted);
    expect(jp.validateStep(adjusted)).toEqual({});
    expect(decodeDraft(jp, encodeDraft(jp, adjusted))?.reentry).toEqual(
      draft.reentry,
    );
    expect(form(adjusted)).toContain(
      'id="jp-travel-deemed-declaredIntentAtDeparture"',
    );
    answerField('departureOn', '2026-11-23');
    expect(draft.reentry[0]).toEqual({
      route: 'deemed',
      alreadyDeparted: null,
      departureOn: '2026-11-23',
    });
    expect(form(draft)).not.toContain(
      'id="jp-travel-deemed-declaredIntentAtDeparture"',
    );
    answerField('alreadyDeparted', 'yes');
    answerField('declaredIntentAtDeparture', answer);
    expect(decodeDraft(jp, encodeDraft(jp, draft))?.reentry[0]).toMatchObject({
      alreadyDeparted: true,
      declaredIntentAtDeparture: expected,
      declarationForDepartureOn: '2026-11-23',
    });
  },
);

test('a recorded return without a departure date uses historical departure wording', () => {
  const draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '2026-11-24',
    reentry: [{ route: 'deemed', returnOn: '2026-11-23' }],
  };
  const [travel] = jp.run(draft, 'en').columns[0].pathways;
  expect(
    travel.checks.find(({ id }) => id === 'jp.reentry.deemed-validity')
      ?.explanation,
  ).toContain('were a special permanent resident at departure');
});

test('backfilling departure preserves an actual new landing locally and in a share', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-26T12:00:00Z'));
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  let draft: JapanDraft = {
    ...jp.createDraft(),
    step: 6,
    reentry: [{ route: 'deemed', alreadyDeparted: null }],
  };
  const field = 'jp-travel-deemed-';
  function answer(name: string, value: string) {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get(field + name)!({ target: { value } });
  }
  answer('newLandingOn', '2026-11-24');
  for (const hasDepartureDate of [false, true]) {
    if (hasDepartureDate) answer('departureOn', '2026-11-23');
    expect(jp.validateStep(draft)).toEqual({});
    const submitted = { ...draft, completed: true };
    draftStorage(jp, submitted);
    for (const source of [null, encodeDraft(jp, submitted)]) {
      const page = readPageResult(jp, 'zh-CN', source);
      expect(page.shared).toBe(source !== null);
      const travel = page.result!.columns[0].pathways[0];
      expect(
        travel.checks.find((c) => c.id === 'jp.reentry.return-continuity')
          ?.explanation,
      ).toContain('本次于 2026-11-24 以新身份上陆，原在留中断');
      expect(
        travel.checks.find((c) => c.id === 'jp.reentry.deemed-eligibility')
          ?.status,
      ).toBe('UNKNOWN');
      if (hasDepartureDate) {
        expect(travel.summary).toContain(
          t('jp.result.confirmDeparture', 'zh-CN').replace(
            '{date}',
            '2026-11-23',
          ),
        );
        expect(travel.summary).not.toContain('是否已经出境');
      }
      expect(page.draft!.reentry[0].alreadyDeparted).toBeNull();
      form(page.draft!);
      expect(fields.has(field + 'declaredIntentAtDeparture')).toBe(
        hasDepartureDate,
      );
    }
  }
});

test.each(['yes', 'no'])(
  'a dated actual declaration (%s) survives a pending departure answer',
  (answer) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-26T12:00:00Z'));
    let draft: JapanDraft = {
      ...jp.createDraft(),
      step: 6,
      completed: true,
      reentry: [
        { route: 'deemed', departureOn: '2026-11-23', alreadyDeparted: true },
      ],
    };
    function edit(name: string, value: string) {
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get('jp-travel-deemed-' + name)!({ target: { value } });
    }
    edit('declaredIntentAtDeparture', answer);
    edit('alreadyDeparted', '');
    for (const restored of [
      jp.restoreStoredDraft!(draft),
      decodeDraft(jp, encodeDraft(jp, draft))!,
    ]) {
      expect(restored.reentry[0]).toMatchObject({
        alreadyDeparted: null,
        declaredIntentAtDeparture: answer === 'yes',
        declarationForDepartureOn: '2026-11-23',
      });
      form(restored);
      expect(fields.has('jp-travel-deemed-declaredIntentAtDeparture')).toBe(
        true,
      );
      expect(
        jp.run(restored, 'en').columns[0].pathways[0].summary,
      ).not.toContain('whether you left');
    }
  },
);

test('only a past return recorded as of the simulation day establishes departure', () => {
  vi.useFakeTimers();
  const readAt = new Date('2026-11-26T12:00:00Z');
  for (const [entry, simulationDate, actual] of [
    ['2026-11-22', '2026-11-26', false],
    ['2026-11-24', '2026-11-26', false],
    ['2026-11-26', '2026-11-22', false],
    ['2026-11-26', '2026-11-26', true],
  ] as const) {
    vi.setSystemTime(new Date(entry + 'T12:00:00Z'));
    let draft: JapanDraft = {
      ...jp.createDraft(),
      simulationDate,
      step: 6,
      completed: true,
      reentry: [{ route: 'deemed', alreadyDeparted: null }],
    };
    for (const [name, value] of [
      ['returnOn', '2026-11-24'],
      ['departureOn', '2026-11-23'],
    ]) {
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get('jp-travel-deemed-' + name)!({ target: { value } });
    }
    vi.setSystemTime(readAt);
    draft.simulationDate = '2026-11-26';
    for (const restored of [
      jp.restoreStoredDraft!(draft),
      decodeDraft(jp, encodeDraft(jp, draft))!,
    ]) {
      form(restored);
      expect(fields.has('jp-travel-deemed-declaredIntentAtDeparture')).toBe(
        actual,
      );
      expect(jp.run(restored, 'en').columns[0].pathways[0].summary).toContain(
        actual
          ? 'when you departed on 2026-11-23'
          : 'whether you left that day',
      );
    }
  }
});

test.each(['zh-CN', 'en'] as const)(
  'a past what-if return stays conditional in the comparison and copied share (%s)',
  async (locale) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-26T12:00:00Z'));
    const route = 'refugee-travel-document';
    const draft: JapanDraft = {
      ...jp.createDraft(),
      completed: true,
      simulationDate: '2026-11-26',
      reentry: [
        {
          route,
          departureOn: '2026-11-23',
          returnOn: '2026-11-27',
          permit: {
            effectiveOn: '2026-01-01',
            expiresOn: '2027-01-01',
            entryDeadline: '2026-11-24',
          },
        },
      ],
    };
    const knobs = {
      ...jp.whatif.initial(draft),
      applicationDate: '2026-11-20',
      returns: { [route]: '2026-11-25' },
    };
    const planned =
      locale === 'en'
        ? 'The planned return would be after the designated entry deadline'
        : '计划返日将晚于证件指定的入境期限';
    const actual =
      locale === 'en'
        ? 'The return was after the designated entry deadline'
        : '返日晚于证件指定的入境期限';
    const filing =
      locale === 'en'
        ? 'assumes a filing date of 2026-11-20'
        : '假设于 2026-11-20 递交';
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <WhatIfView
          country={{ ...jp, whatif: { ...jp.whatif, initial: () => knobs } }}
          draft={draft}
        />
      </LocaleContext>,
    );
    expect(html).toContain(planned);
    expect(html.toLowerCase()).toContain(filing);
    const compared = jp.whatif.apply(draft, knobs);
    const result = readPageResult(jp, locale, await copyJapanShare(compared));
    expect(result.shared).toBe(true);
    const path = result.result!.columns[0].pathways[0];
    const continuity = path.checks.find(
      (c) => c.id === 'jp.reentry.return-continuity',
    )!;
    expect(continuity.explanation).toContain(planned);
    expect(continuity.explanation).not.toContain(actual);
    expect(path.summary?.toLowerCase()).toContain(filing);
    const legacyShare = Buffer.from(
      JSON.stringify({
        country: jp.id,
        v: jp.version,
        draft: {
          ...draft,
          reentry: [
            {
              ...draft.reentry[0],
              recordedReturnOn: '2026-11-24',
              returnOn: '2026-11-25',
            },
          ],
        },
      }),
    ).toString('base64url');
    const legacy = readPageResult(jp, locale, legacyShare);
    expect(
      legacy.result!.columns[0].pathways[0].checks.find(
        (c) => c.id === 'jp.reentry.return-continuity',
      )!.explanation,
    ).toContain(planned);
    // Typing the same past day as an actual return in the questionnaire is independent.
    const original = editField(
      { ...result.draft!, step: 6 },
      'jp-travel-' + route + '-returnOn',
      '2026-11-24',
    );
    const actualReturn = editField(
      original,
      'jp-travel-' + route + '-returnOn',
      '2026-11-25',
    );
    expect(
      jp
        .run(actualReturn, locale)
        .columns[0].pathways[0].checks.find(
          (c) => c.id === 'jp.reentry.return-continuity',
        )!.explanation,
    ).toContain(actual);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'changing only the proposed filing date leaves a deemed-only comparison and copied share unchanged (%s)',
  async (locale) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-24T12:00:00Z'));
    const draft: JapanDraft = {
      ...jp.createDraft(),
      completed: true,
      simulationDate: '2026-11-24',
      reentry: [{ route: 'deemed', departureOn: '2026-12-04' }],
    };
    const before = readPageResult(jp, locale, draft).result!.columns[0]
      .pathways[0];
    const knobs = {
      ...jp.whatif.initial(draft),
      applicationDate: '2026-11-20',
    };
    const filing = t('jp.result.hypotheticalFiling', locale).replace(
      '{date}',
      '2026-11-20',
    );
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <WhatIfView
          country={{ ...jp, whatif: { ...jp.whatif, initial: () => knobs } }}
          draft={draft}
        />
      </LocaleContext>,
    );
    expect(html).toContain(t('whatif.unchanged', locale));
    expect(html).not.toContain(filing);
    const compared = jp.whatif.apply(draft, knobs);
    const shared = readPageResult(jp, locale, await copyJapanShare(compared));
    expect(shared.shared).toBe(true);
    const after = shared.result!.columns[0].pathways[0];
    expect(after.summary).not.toContain(filing);
    expect(after).toEqual(before);
  },
);

test.each(['ordinary', 'deemed', 'refugee-travel-document'] as const)(
  'the %s return assumption in a share preserves an actual landing',
  async (route) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-26T12:00:00Z'));
    const draft: JapanDraft = {
      ...jp.createDraft(),
      completed: true,
      reentry: [
        { route, departureOn: '2026-11-23', newLandingOn: '2026-11-24' },
      ],
    };
    for (const assumed of ['2026-11-24', '2026-11-25']) {
      const compared = jp.whatif.apply(draft, {
        ...jp.whatif.initial(draft),
        returns: { [route]: assumed },
      });
      const page = readPageResult(jp, 'en', await copyJapanShare(compared));
      const path = page.result!.columns[0].pathways[0];
      expect(path.summary).toContain('assumes a return to Japan on ' + assumed);
      expect(
        path.checks.find((c) => c.id === 'jp.reentry.return-continuity')!
          .explanation,
      ).toContain('You landed under a new status on 2026-11-24');
    }
  },
);

test.each(['deemed', 'ordinary', 'history'] as const)(
  'changing only the comparison return date preserves departure evidenced by the %s record in the copied share',
  async (source) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-26T12:00:00Z'));
    const departure = '2026-11-23';
    const returned = '2026-11-24';
    const assumedReturn = '2026-11-27';
    let draft: JapanDraft = {
      ...(source === 'history' ? generalTripDraft() : jp.createDraft()),
      simulationDate: '2026-11-26',
      step: source === 'history' ? 1 : 6,
      trips:
        source === 'history' ? [{ departed: departure, returned: '' }] : [],
      reentry: [
        {
          route: 'deemed',
          departureOn: departure,
          alreadyDeparted: null,
          returnOn: source === 'deemed' ? undefined : returned,
        },
      ],
    };
    if (source === 'ordinary')
      draft.reentry.push({ route: 'ordinary', departureOn: departure });
    const field =
      source === 'history'
        ? 'jp-trips-0-returned'
        : 'jp-travel-' + source + '-returnOn';
    draft = { ...editField(draft, field, returned), completed: true };
    const hint = t('jp.result.confirmDeparture', 'zh-CN').replace(
      '{date}',
      departure,
    );
    const before = readPageResult(jp, 'zh-CN', draft);
    expect(
      before.result!.columns[0].pathways.find(
        (p) => p.id === 'jp.reentry.deemed',
      )!.summary,
    ).toContain(hint);
    const knobs = jp.whatif.initial(draft);
    knobs.returns.deemed = assumedReturn;
    const html = renderToStaticMarkup(
      <WhatIfView
        country={{ ...jp, whatif: { ...jp.whatif, initial: () => knobs } }}
        draft={draft}
      />,
    );
    expect(html).toContain(hint);
    expect(html).toContain(t('share.copy', 'zh-CN'));
    const compared = jp.whatif.apply(draft, knobs);
    const shared = readPageResult(jp, 'zh-CN', await copyJapanShare(compared));
    expect(shared.shared).toBe(true);
    expect(shared.draft!.reentry[0]).toMatchObject({
      departureOn: departure,
      returnOn: assumedReturn,
      alreadyDeparted: null,
    });
    const deemed = shared.result!.columns[0].pathways.find(
      (p) => p.id === 'jp.reentry.deemed',
    )!;
    expect(deemed.summary).toContain(hint);
    expect(
      deemed.checks.find((c) => c.id === 'jp.reentry.deemed-eligibility')
        ?.status,
    ).toBe('UNKNOWN');
    if (source === 'deemed') {
      const otherTrip = editField(
        shared.draft!,
        'jp-travel-deemed-departureOn',
        '2026-11-22',
      );
      expect(jp.run(otherTrip, 'en').columns[0].pathways[0].summary).toContain(
        'whether you left that day',
      );
    }
  },
);

test.each(['2026-11-27', undefined])(
  'matching another trip by changing only the comparison return date from %s cannot borrow its actual return',
  async (originalReturn) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-26T12:00:00Z'));
    const departureOn = '2026-11-23';
    const ordinaryReturn = '2026-11-24';
    let draft: JapanDraft = {
      ...jp.createDraft(),
      step: 6,
      reentry: [
        {
          route: 'deemed',
          departureOn,
          alreadyDeparted: null,
          returnOn: originalReturn,
        },
        { route: 'ordinary', departureOn },
      ],
    };
    draft = {
      ...editField(draft, 'jp-travel-ordinary-returnOn', ordinaryReturn),
      completed: true,
    };
    const knobs = jp.whatif.initial(draft);
    knobs.returns.deemed = ordinaryReturn;
    const compared = jp.whatif.apply(draft, knobs);
    for (const source of [draft, compared, await copyJapanShare(compared)]) {
      const page = readPageResult(jp, 'en', source);
      const deemed = page.result!.columns[0].pathways.find(
        (p) => p.id === 'jp.reentry.deemed',
      )!;
      expect(deemed.summary).toContain('whether you left that day');
    }
  },
);

test.each(['newLandingOn', 'returnOn'])(
  'an actual %s recorded after a negative departure answer requires a field correction before assessment',
  (actualField) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-23T12:00:00Z'));
    const prefix = 'jp-travel-deemed-';
    const departureAnswer = prefix + 'alreadyDeparted';
    let draft: JapanDraft = {
      ...jp.createDraft(),
      simulationDate: '2026-11-26',
      step: 6,
      reentry: [{ route: 'deemed', departureOn: '2026-11-23' }],
    };
    draft = editField(draft, departureAnswer, 'no');
    draft = editField(draft, prefix + 'returnOn', '2026-11-25');
    vi.setSystemTime(new Date('2026-11-26T12:00:00Z'));
    expect(jp.validateStep(draft)).toEqual({});
    draft = editField(draft, prefix + actualField, '2026-11-24');
    expect(jp.validateStep(draft)).toEqual({
      [departureAnswer]: 'jp.error.departureConflict',
    });
    expect(form(draft)).toContain('id="' + departureAnswer + '-error"');
    const submitted = { ...draft, completed: true };
    for (const source of [submitted, encodeDraft(jp, submitted)]) {
      const page = readPageResult(jp, 'en', source);
      expect(page.result).toBeUndefined();
      expect(page.correction).toBeTruthy();
    }
    draft = editField(draft, departureAnswer, 'yes');
    expect(jp.validateStep(draft)).toEqual({});
    const page = readPageResult(
      jp,
      'en',
      encodeDraft(jp, { ...draft, completed: true }),
    );
    expect(page.draft?.reentry[0]).toMatchObject({
      alreadyDeparted: true,
      [actualField]: '2026-11-24',
    });
    expect(page.result!.columns[0].pathways[0].summary).toContain(
      'when you departed on 2026-11-23',
    );
  },
);

test('only the matching active trip history supplies a recorded return to the deemed route', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-26T12:00:00Z'));
  let draft: JapanDraft = {
    ...generalTripDraft(),
    step: 1,
    simulationDate: '2026-11-26',
    trips: [{ departed: '2026-11-23', returned: '' }],
    reentry: [
      {
        route: 'deemed',
        departureOn: '2026-11-23',
        returnOn: '2026-11-24',
        alreadyDeparted: null,
      },
    ],
  };
  form(draft, (patch) => {
    draft = { ...draft, ...patch };
  });
  fields.get('jp-trips-0-returned')!({ target: { value: '2026-11-24' } });
  const route = draft.reentry[0];
  const scenarios: [JapanDraft, boolean][] = [
    [draft, true],
    [{ ...draft, permanentResidence: { routes: [], evidence: {} } }, false],
    [{ ...draft, reentry: [{ ...route, departureOn: '2026-11-22' }] }, false],
  ];
  for (const [candidate, expected] of scenarios) {
    const page = readPageResult(
      jp,
      'en',
      encodeDraft(jp, { ...candidate, completed: true, step: 6 }),
    );
    form(page.draft!);
    expect(fields.has('jp-travel-deemed-declaredIntentAtDeparture')).toBe(
      expected,
    );
    const deemed = page.result!.columns[0].pathways.find(
      (p) => p.id === 'jp.reentry.deemed',
    )!;
    expect(deemed.summary).toContain(
      expected ? 'when you departed' : 'whether you left',
    );
  }
});

test('a same-day departure answer controls the shared PR summary and re-entry details', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-24T12:00:00Z'));
  const departure = '2026-11-24';
  const returned = '2026-11-25';
  let draft: JapanDraft = {
    ...generalTripDraft(),
    completed: true,
    step: 6,
    simulationDate: departure,
    trips: [{ departed: departure, returned, departure: 'deemed' }],
    reentry: [{ route: 'deemed', departureOn: departure, returnOn: returned }],
  };
  for (const alreadyDeparted of ['no', 'yes']) {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get('jp-travel-deemed-alreadyDeparted')!({
      target: { value: alreadyDeparted },
    });
    expect(jp.validateStep(draft)).toEqual({});
    const restored = decodeDraft(jp, encodeDraft(jp, draft))!;
    const sameDayReturn = {
      ...restored,
      trips: restored.trips.map((trip) => ({ ...trip, returned: departure })),
      reentry: restored.reentry.map((route) => ({
        ...route,
        returnOn: departure,
      })),
    };
    expect(
      jp.run(sameDayReturn, 'en').columns[0].pathways[0].summary,
    ).toContain(
      alreadyDeparted === 'no'
        ? 'You plan to return on 2026-11-24'
        : 'You returned on 2026-11-24',
    );
    for (const locale of ['en', 'zh-CN'] as const) {
      const [pr, travel] = jp.run(restored, locale).columns[0].pathways;
      const planned = alreadyDeparted === 'no';
      expect(pr.summary).toContain(
        locale === 'en'
          ? planned
            ? 'You plan to leave under deemed re-entry'
            : 'You left under deemed re-entry'
          : planned
            ? '计划于 2026-11-24 使用みなし再入国许可出境'
            : '于 2026-11-24 使用みなし再入国许可出境',
      );
      expect(pr.summary).toContain(
        locale === 'en'
          ? 'You plan to return on 2026-11-25'
          : '计划于 2026-11-25 返日',
      );
      expect(travel.summary).toContain(
        locale === 'en'
          ? planned
            ? 'Planned departure on 2026-11-24'
            : 'when you departed on 2026-11-24'
          : planned
            ? '拟于 2026-11-24 出境'
            : '于 2026-11-24 实际出境时',
      );
      const detail = travel.checks.find(
        ({ id }) => id === 'jp.reentry.deemed-validity',
      )!.explanation;
      expect(detail).toContain(
        locale === 'en'
          ? planned
            ? 'will be a special permanent resident'
            : 'were a special permanent resident'
          : planned
            ? '核对计划出境时的身份'
            : '核对出境时的身份',
      );
    }
  }
});

test.each([
  ['2026-09-30', 'old-guideline-absences'],
  ['2027-04-02', 'total-absence'],
])(
  'absence counts through %s identify a trip that has not yet happened',
  (simulationDate, rule) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-08-10T12:00:00Z'));
    const departed = '2026-08-10';
    const returned = '2026-08-12';
    const draft: JapanDraft = {
      ...generalTripDraft(),
      simulationDate,
      dateOfBirth: '1990-01-01',
      stayStart: '2010-04-01',
      naturalisation: { routes: [{ route: 'general' }], evidence: {} },
      trips: [{ departed, returned, departure: 'permit', reentryPermit: true }],
      reentry: [
        {
          route: 'deemed',
          departureOn: departed,
          alreadyDeparted: false,
          returnOn: returned,
        },
      ],
    };
    const [pr, nat] = jp.run(draft, 'en').columns[0].pathways;
    expect(
      pr.checks.find(({ id }) => id === 'jp.pr.' + rule)?.explanation,
    ).toContain('Projected through ' + simulationDate);
    if (rule === 'old-guideline-absences')
      expect(pr.summary).toContain('would have 1 trip abroad');
    expect(nat.summary).toContain('would have 1 trip abroad');
  },
);

test('a same-day plan drops the actual declaration from the form, share and assessment', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-11-24T12:00:00Z'));
  let draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '2026-11-26',
    step: 6,
    completed: true,
    reentry: [
      {
        route: 'deemed',
        departureOn: '2026-11-24',
        returnOn: '2026-11-25',
        stayIndefinite: true,
        lawfulStatus: true,
        passportValid: true,
        residentCardOrCertificate: true,
        formalPermitRequired: false,
        permitVoided: false,
      },
    ],
  };
  function answer(name: string, value: string) {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get('jp-travel-deemed-' + name)!({ target: { value } });
  }
  const shared = () => decodeDraft(jp, encodeDraft(jp, draft))!;
  const continuity = (restored = shared()) =>
    jp
      .run(restored, 'en')
      .columns[0].pathways[0].checks.find(
        (c) => c.id === 'jp.reentry.return-continuity',
      )?.status;
  answer('alreadyDeparted', 'yes');
  answer('declaredIntentAtDeparture', 'yes');
  expect(continuity()).toBe('MET');
  const legacy = {
    ...draft,
    answerFormat: undefined,
    reentry: draft.reentry.map((route) => ({
      ...route,
      alreadyDeparted: undefined,
    })),
  };
  const legacyShare = encodeDraft(jp, legacy);
  const confirmedShare = encodeDraft(jp, draft);
  answer('alreadyDeparted', 'no');
  expect(form(shared())).toContain('Planned departure on 2026-11-24');
  expect(fields.has('jp-travel-deemed-declaredIntentAtDeparture')).toBe(false);
  expect(JSON.stringify(draft.reentry[0])).not.toContain(
    'declaredIntentAtDeparture',
  );
  expect(shared().reentry[0]).not.toHaveProperty('declaredIntentAtDeparture');
  expect(shared().reentry[0]).not.toHaveProperty('declarationForDepartureOn');
  expect(continuity()).toBe('UNKNOWN');
  for (const readDate of ['2026-11-24', '2026-11-25']) {
    vi.setSystemTime(new Date(readDate + 'T12:00:00Z'));
    expect(continuity(decodeDraft(jp, confirmedShare)!)).toBe('MET');
    for (const restored of [
      jp.restoreStoredDraft!(legacy),
      decodeDraft(jp, legacyShare)!,
    ]) {
      expect(restored.reentry[0].departureOn).toBe('2026-11-24');
      expect(JSON.stringify(restored.reentry[0])).not.toContain(
        'declaredIntentAtDeparture',
      );
      expect(continuity(restored)).toBe('UNKNOWN');
    }
  }
  for (const restored of [jp.restoreStoredDraft!(draft), shared()]) {
    expect(restored.reentry[0].alreadyDeparted).toBe(false);
    expect(form(restored)).toContain('whether you left that day');
    expect(fields.has('jp-travel-deemed-alreadyDeparted')).toBe(true);
    expect(fields.has('jp-travel-deemed-declaredIntentAtDeparture')).toBe(
      false,
    );
    const result = jp.run(restored, 'en').columns[0].pathways[0];
    expect(result.summary).toContain('whether you left that day');
    expect(continuity(restored)).toBe('UNKNOWN');
  }
  answer('alreadyDeparted', '');
  expect(shared().reentry[0].alreadyDeparted).toBeNull();
  expect(form(shared())).toContain('whether you left that day');
  expect(fields.has('jp-travel-deemed-declaredIntentAtDeparture')).toBe(false);
  answer('alreadyDeparted', 'yes');
  answer('declaredIntentAtDeparture', 'yes');
  expect(continuity()).toBe('MET');
});

test('a travel-only questionnaire goes straight to route details and restores older trip-history drafts there', () => {
  const draft: JapanDraft = {
    ...jp.createDraft(),
    reentry: [{ route: 'ordinary' }],
  };
  expect(jp.validateStep(draft)).toEqual({});
  expect(form(draft)).not.toContain('id="jp-stayStart"');
  expect(japanSteps(draft).map(({ step }) => step)).toEqual([0, 6]);
  expect(jp.decodeDraft({ ...draft, step: 1 })).toEqual({ ...draft, step: 6 });
  draft.naturalisation.routes.push({ route: 'general', homeMajorityAge: 18 });
  expect(jp.validateStep(draft)).toHaveProperty('jp-stayStart');
  expect(form(draft)).toContain('id="jp-stayStart"');
  expect(japanSteps(draft).map(({ step }) => step)).toEqual([0, 1, 5, 6]);
});

test('deselecting residence gives the same shared and compared return assessment as a fresh ordinary permit questionnaire', () => {
  const ordinary: JapanDraft['reentry'][number] = {
    route: 'ordinary',
    departureOn: '2026-11-26',
    returnOn: '2026-11-27',
    lawfulStatus: true,
    inJapanWhenApplying: true,
    intendsReturn: true,
    excludedStatusOrDetention: false,
    passportOrApprovedAlternative: true,
    residentCardOrCertificate: true,
    stayIndefinite: true,
    visits: 'multiple',
    channel: 'counter',
    permitVoided: false,
    permit: {
      effectiveOn: '2026-11-24',
      expiresOn: '2027-11-24',
      extensionApproved: false,
    },
  };
  const fresh: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '2026-11-24',
    completed: true,
    step: 6,
    reentry: [ordinary],
  };
  const selected: JapanDraft = {
    ...fresh,
    stayStart: '2010-05-10',
    trips: [
      {
        departed: ordinary.departureOn!,
        returned: ordinary.returnOn!,
        departure: 'none',
        renewalDecisionOn: '2026-11-20',
      },
    ],
    permanentResidence: {
      routes: [
        {
          route: 'general',
          statusStart: '2011-05-10',
          newStatusStart: '2011-05-10',
        },
      ],
      evidence: { applicantAnnualIncomeYen: 5456789 },
    },
  };
  const path = (draft: JapanDraft) =>
    jp
      .run(draft, 'en')
      .columns[0].pathways.find((p) => p.id === 'jp.reentry.ordinary')!;
  const continuity = (draft: JapanDraft) =>
    path(draft).checks.find((c) => c.id === 'jp.reentry.return-continuity')
      ?.status;
  expect(continuity(selected)).toBe('NOT_MET');

  let switched: JapanDraft = {
    ...selected,
    permanentResidence: { ...selected.permanentResidence, routes: [] },
  };
  expect(japanSteps(switched).map(({ step }) => step)).toEqual([0, 6]);
  const html = form(switched, (patch) => {
    switched = { ...switched, ...patch };
  });
  expect(html).toMatch(
    /id="jp-travel-ordinary-renewalDecisionOn"[^>]*value=""/,
  );
  fields.get('jp-travel-ordinary-intendsReturn')!({ target: { value: 'yes' } });
  expect(switched.trips).toEqual(selected.trips);
  // The edit leaves the form as reading the local draft back gives it: the
  // route takes the decision date the left-out history recorded (task 202).
  const kept: JapanDraft = {
    ...fresh,
    reentry: [{ ...ordinary, renewalDecisionOn: '2026-11-20' }],
  };
  expect(switched.reentry).toEqual(kept.reentry);
  const encoded = encodeDraft(jp, switched);
  const payload = JSON.parse(
    atob(encoded.replaceAll('-', '+').replaceAll('_', '/')),
  );
  expect(payload.draft).toEqual(jp.storedAnswers!.encode(kept));
  const shared = decodeDraft(jp, encoded)!;
  const older = encodeDraft({ ...jp, activeAnswers: undefined }, switched);
  expect(decodeDraft(jp, older)).toEqual(kept);
  const actual = path(shared);
  expect(continuity(shared)).toBe('MET');
  expect(actual.earliestDate).toBeUndefined();
  expect(actual.travelDate).toBeNull();
  expect(actual).toEqual(path(fresh));
  expect(path(switched)).toEqual(actual);
  const knobs = {
    ...jp.whatif.initial(switched),
    returns: { ordinary: '2026-11-28' },
  };
  expect(knobs.prIncome).toBeUndefined();
  const compared = jp.whatif.apply(switched, knobs);
  expect(jp.whatif.validate(compared, knobs)).toEqual({});
  expect(decodeDraft(jp, encodeDraft(jp, compared))).toEqual({
    ...kept,
    reentry: [
      { ...kept.reentry[0], returnOn: '2026-11-28', hypotheticalReturn: true },
    ],
  });
  expect(path(compared)).toEqual(path(jp.whatif.apply(fresh, knobs)));
});

test('shared trip history remains visible to either residence family and inactive family evidence stays local', () => {
  const both = generalTripDraft();
  both.permanentResidence.evidence = { householdIncomeConfirmed: true };
  both.naturalisation = {
    routes: [{ route: 'general', homeMajorityAge: 18 }],
    evidence: { livelihoodConfirmed: true },
  };
  for (const group of ['permanentResidence', 'naturalisation'] as const) {
    const one = { ...both, [group]: { ...both[group], routes: [] } };
    const restored = decodeDraft(jp, encodeDraft(jp, one))!;
    expect(restored[group].evidence).toEqual({});
    expect(restored.trips).toEqual(both.trips);
    expect(restored.stayStart).toBe(both.stayStart);
    expect(jp.decodeDraft(one)?.[group].evidence).toEqual(both[group].evidence);
  }
});

test('the empty-selection error describes the focusable group containing all three route families', () => {
  const draft = jp.createDraft();
  expect(jp.validateStep(draft)).toEqual({ 'jp-routes': 'jp.form.routeError' });
  const html = form(draft);
  expect(html).toMatch(
    /<fieldset id="jp-routes"[^>]*tabindex="-1"[^>]*aria-invalid="true"[^>]*aria-describedby="jp-routes-error"[^>]*>.*id="jp-routes-error".*id="jp-route-pr-general".*id="jp-route-nat-general".*id="jp-route-travel-ordinary".*<\/fieldset>/s,
  );
  const selected = { ...draft, reentry: [{ route: 'deemed' as const }] };
  const corrected = form(selected, undefined, jp.validateStep(draft));
  expect(corrected).not.toContain('jp-routes-error');
  expect(corrected).not.toContain('aria-invalid="true"');
});

test.each([
  ['history', 'travel', 'UNKNOWN'],
  ['history', 'history', 'UNKNOWN'],
  ['travel', 'travel', 'NOT_MET'],
  ['travel', 'history', 'MET'],
] as const)(
  'an expiry entered in %s follows its source when %s changes itinerary',
  (source, changed, validity) => {
    let draft = generalTripDraft();
    draft.simulationDate = '2026-11-24';
    draft.completed = true;
    const expiry = '2026-11-25';
    draft.trips = [
      {
        departed: '2026-11-20',
        returned: '2026-11-24',
        departure: 'deemed',
        ...(source === 'history' && { stayExpiry: expiry }),
      },
    ];
    draft.reentry = [
      {
        route: 'deemed',
        departureOn: '2026-11-20',
        returnOn: '2026-11-23',
        specialPermanentResident: false,
        timelyRenewalPending: false,
        ...(source === 'travel' && { stayExpiresOn: expiry }),
      },
    ];
    function edit(step: number, id: string, value: string) {
      draft.step = step;
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get(id)!({ target: { value } });
    }
    function term(answers: JapanDraft) {
      return jp
        .run(answers, 'en')
        .columns[0].pathways.find((path) => path.id === 'jp.reentry.deemed')!
        .checks.find((check) => check.id === 'jp.reentry.deemed-validity')!
        .status;
    }
    function checkStored(answers: JapanDraft) {
      expect(answers.trips[0].stayExpiry).toBe(
        source === 'history' ? expiry : undefined,
      );
      expect(answers.reentry[0].stayExpiresOn).toBe(
        source === 'travel' ? expiry : undefined,
      );
    }
    edit(6, 'jp-travel-deemed-returnOn', '2026-11-24');
    edit(6, 'jp-travel-deemed-passportValid', 'yes');
    edit(1, 'jp-trips-0-departure', 'deemed');
    const linked = decodeDraft(jp, encodeDraft(jp, draft))!;
    checkStored(linked);
    expect(term(linked)).toBe('MET');
    const compared = jp.whatif.apply(linked, {
      ...jp.whatif.initial(linked),
      returns: { deemed: '2026-11-28' },
    });
    const savedComparison = decodeDraft(jp, encodeDraft(jp, compared))!;
    checkStored(savedComparison);
    expect(term(savedComparison)).toBe('NOT_MET');
    if (changed === 'travel') {
      draft = savedComparison;
      edit(6, 'jp-travel-deemed-departureOn', '2026-11-26');
    } else {
      edit(1, 'jp-trips-0-returned', '2026-11-23');
    }
    const detached = decodeDraft(jp, encodeDraft(jp, draft))!;
    checkStored(detached);
    if (changed === 'travel' && source === 'travel') {
      expect(term(detached)).toBe('UNKNOWN');
      edit(6, 'jp-travel-deemed-timelyRenewalPending', 'no');
      edit(6, 'jp-travel-deemed-specialPermanentResident', 'no');
    }
    expect(term(decodeDraft(jp, encodeDraft(jp, draft))!)).toBe(validity);
  },
);

test('correcting a borrowed expiry only keeps independent entries of the new value after detaching', () => {
  let draft = generalTripDraft();
  const trip = draft.trips[0];
  trip.stayExpiry = '2026-11-25';
  const dates = { departureOn: trip.departed, returnOn: trip.returned };
  draft.reentry = [
    { route: 'deemed', ...dates },
    {
      route: 'ordinary',
      ...dates,
      returnOn: '2026-11-15',
      stayExpiresOn: '2026-11-30',
    },
  ];
  draft.step = 6;
  const edit = (id: string, value: string) => {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get(id)!({ target: { value } });
  };
  const inherited = 'jp-travel-deemed-stayExpiresOn';
  expect(form(draft)).toMatch(
    new RegExp('id="' + inherited + '"[^>]*value="2026-11-25"'),
  );
  edit(inherited, '2026-11-30');
  draft = decodeDraft(jp, encodeDraft(jp, draft))!;
  expect(draft.trips[0].stayExpiry).toBeUndefined();
  expect(form({ ...draft, step: 1 })).toMatch(
    /id="jp-trips-0-stayExpiry"[^>]*value="2026-11-30"/,
  );
  edit('jp-travel-deemed-returnOn', '2026-11-11');
  expect(form({ ...draft, step: 1 })).toMatch(
    /id="jp-trips-0-stayExpiry"[^>]*value=""/,
  );

  edit(inherited, '2026-11-27');
  edit('jp-travel-ordinary-returnOn', dates.returnOn);
  edit('jp-travel-deemed-returnOn', dates.returnOn);
  edit(inherited, '2026-11-30');
  edit('jp-travel-deemed-returnOn', '2026-11-11');
  const detached = decodeDraft(jp, encodeDraft(jp, draft))!;
  expect(detached.trips[0].stayExpiry).toBeUndefined();
  expect(detached.reentry.map((route) => route.stayExpiresOn)).toEqual([
    '2026-11-30',
    '2026-11-30',
  ]);
});

test.each([
  ['2027-04-03', '2027-04-05', '2027-04-12', '2027-04-19'],
  ['2027-05-03', '2027-05-06', '2027-05-10', '2027-05-12'],
])(
  'ordinary questionnaire and shared result use the counter day for %s',
  (requested, counterDay, departureOn, returnOn) => {
    const route = {
      route: 'ordinary' as const,
      departureOn,
      returnOn,
      channel: 'counter' as const,
      lawfulStatus: true,
      inJapanWhenApplying: true,
      excludedStatusOrDetention: false,
      intendsReturn: true,
      passportOrApprovedAlternative: true,
      residentCardOrCertificate: true,
      permitVoided: false,
      stayIndefinite: true,
      visits: 'multiple' as const,
      permit: {
        effectiveOn: counterDay,
        expiresOn: '2028-04-01',
        extensionApproved: false,
      },
    };
    const original: JapanDraft = {
      ...jp.createDraft(),
      step: 6,
      completed: true,
      simulationDate: requested,
      applicationDate: requested,
      reentry: [route],
    };
    const legacy = encodeDraft({ ...jp, activeAnswers: undefined }, original);
    const page = readPageResult(jp, 'en', legacy);
    let draft = page.draft!;
    expect(page.result!.columns[0].pathways[0].status).toBe('UNKNOWN');
    expect(page.result!.columns[0].pathways[0].earliestDate).toBeUndefined();
    expect(form(draft)).toContain('The candidate filing date is ' + counterDay);
    function answer(key: string, value: string) {
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get('jp-travel-ordinary-' + key)!({ target: { value } });
    }
    const path = () =>
      readPageResult(jp, 'en', encodeDraft(jp, draft)).result!.columns[0]
        .pathways[0];
    answer('lawfulStatus', 'yes');
    expect(path().earliestDate).toBeUndefined();
    answer('inJapanWhenApplying', 'yes');
    expect(path().earliestDate).toBeUndefined();
    answer('excludedStatusOrDetention', 'no');
    expect(path()).toMatchObject({ status: 'MET', earliestDate: counterDay });
    const same = jp.whatif.apply(draft, {
      ...jp.whatif.initial(draft),
      applicationDate: counterDay,
    });
    expect(
      readPageResult(jp, 'en', encodeDraft(jp, same)).result!.columns[0]
        .pathways[0].earliestDate,
    ).toBe(counterDay);
    answer('channel', 'online');
    expect(form(draft)).toContain('The candidate filing date is ' + requested);
    expect(draft.reentry[0].lawfulStatus).toBeUndefined();
    expect(path().earliestDate).toBeUndefined();
    answer('channel', 'counter');
    expect(path().status).toBe('UNKNOWN');
  },
);

test('opening a Japanese share preserves a different stored draft, including its original step', () => {
  const draft: JapanDraft = {
    ...jp.createDraft(),
    completed: true,
    reentry: [{ route: 'deemed', alreadyDeparted: null }],
  };
  const other = JSON.stringify({
    ...draft,
    step: 1,
    reentry: [{ route: 'ordinary' }],
  });
  let saved: string | null = other;
  vi.stubGlobal('localStorage', {
    getItem: () => saved,
    setItem: (_key: string, value: string) => {
      saved = value;
    },
  });
  const share = encodeDraft(jp, draft);
  expect(readPageResult(jp, 'en', share).draft).toEqual(draft);
  expect(saved).toBe(other);
  saved = null;
  expect(readPageResult(jp, 'en', share).draft).toEqual(draft);
  expect(JSON.parse(saved!)).toEqual(jp.storedAnswers!.encode(draft));
});

test.each([undefined, 'explicit'] as const)(
  'a missing departure answer across local midnight uses its draft format (%s)',
  (answerFormat) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 10, 22, 23, 59));
    const country = { ...jp, run: vi.fn(jp.run) };
    const draft: JapanDraft = {
      ...jp.createDraft(),
      answerFormat,
      simulationDate: '2026-11-26',
      completed: true,
      reentry: [
        { route: 'deemed', departureOn: '2026-11-23', returnOn: '2026-11-27' },
      ],
    };
    draftStorage(country, draft);
    const read = () =>
      readPageResult(country, 'en').result!.columns[0].pathways[0];
    const planned = read();
    expect(planned.status).toBe('UNKNOWN');
    expect(planned.summary).toContain('Planned departure on 2026-11-23');
    expect(read()).toBe(planned);
    vi.setSystemTime(new Date(2026, 10, 23, 0, 1));
    expect(read().summary).toContain('Planned departure on 2026-11-23');
    vi.setSystemTime(new Date(2026, 10, 24, 0, 1));
    const nextDay = read();
    expect(nextDay.status).toBe('UNKNOWN');
    expect(nextDay.summary).toContain(
      answerFormat
        ? 'whether you left that day'
        : 'when you departed on 2026-11-23',
    );
    expect(read()).toBe(nextDay);
    expect(country.run).toHaveBeenCalledTimes(3);
  },
);

test('residence and talent questions keep evidence for the assessed counter day after sharing', () => {
  const requested = '2027-04-03';
  const candidate = '2027-04-05';
  const oldDraft: JapanDraft = {
    ...generalTripDraft(),
    completed: true,
    trips: [],
    residenceEvidenceOn: undefined,
    simulationDate: requested,
    dateOfBirth: '1990-01-05',
    permanentResidence: {
      routes: [
        {
          route: 'hsp70',
          statusStart: '2014-01-01',
          mode: 'recognised',
          recognisedOn: '2014-01-01',
          recognisedPoints: 80,
          maintained: true,
          current: { on: requested, confirmedPoints: 80 },
        },
      ],
      evidence: prEvidence,
    },
    naturalisation: {
      routes: [{ route: 'general', homeMajorityAge: 18 }],
      evidence: { inJapan: false, lawfulDomicile: true },
    },
  };
  let draft = readPageResult(
    jp,
    'en',
    encodeDraft({ ...jp, activeAnswers: undefined }, oldDraft),
  ).draft!;
  const paths = () =>
    readPageResult(jp, 'en', encodeDraft(jp, draft)).result!.columns[0]
      .pathways;
  const check = (id: string) =>
    paths()
      .flatMap((path) => path.checks)
      .find((c) => c.id === id)?.status;
  const show = (step: number) =>
    form({ ...draft, step }, (patch) => {
      draft = { ...draft, ...patch };
    });
  const answer = (step: number, id: string, value: string) => {
    show(step);
    fields.get(id)!({ target: { value } });
  };
  expect(show(2)).toContain('historical record for 2024-04-05');
  expect(show(3)).toContain(candidate);
  expect(show(5)).toContain(candidate);
  expect(check('jp.pr.hsp-current-points')).toBe('UNKNOWN');
  expect(check('jp.pr.hsp-history')).toBe('UNKNOWN');
  expect(check('jp.pr.filing-in-japan')).toBe('UNKNOWN');
  expect(check('jp.nat.lawful-domicile')).toBe('UNKNOWN');
  answer(2, 'jp-pr-hsp70-current-on', candidate);
  expect(check('jp.pr.hsp-current-points')).toBe('UNKNOWN');
  answer(2, 'jp-pr-hsp70-current-confirmedPoints', '80');
  answer(2, 'jp-pr-hsp70-maintained', 'yes');
  answer(3, 'jp-pr-inJapan', 'yes');
  expect(paths()[0]).toMatchObject({
    status: 'MET',
    earliestDate: candidate,
    timeEarliestDate: requested,
  });
  answer(5, 'jp-nat-lawfulDomicile', 'yes');
  expect(check('jp.nat.lawful-domicile')).toBe('UNKNOWN');
  answer(5, 'jp-nat-inJapan', 'no');
  expect(check('jp.nat.lawful-domicile')).toBe('NOT_MET');
  answer(5, 'jp-nat-inJapan', 'yes');
  expect(check('jp.nat.lawful-domicile')).toBe('MET');
  answer(3, 'jp-pr-goodConductConfirmed', 'no');
  answer(5, 'jp-nat-goodConductConfirmed', 'no');
  expect(paths().map((path) => path.status)).toEqual(['NOT_MET', 'NOT_MET']);
  expect(check('jp.pr.filing-in-japan')).toBe('MET');
  expect(check('jp.nat.lawful-domicile')).toBe('MET');
});

function editField(draft: JapanDraft, id: string, value: string) {
  let next = draft;
  form(draft, (patch) => {
    next = { ...draft, ...patch };
  });
  fields.get(id)!({ target: { value } });
  return next;
}

test('entering points before the first reference date keeps the evidence in the shared HSP result', () => {
  const requested = '2027-04-03';
  const candidate = '2027-04-05';
  const historical = '2024-04-05';
  let draft: JapanDraft = {
    ...generalTripDraft(),
    step: 2,
    completed: true,
    applicationDate: requested,
    permanentResidence: {
      routes: [
        {
          route: 'hsp70',
          mode: 'retrospective',
          maintained: true,
          statusStart: '2014-01-01',
        },
      ],
      evidence: prEvidence,
    },
    trips: [],
  };
  const answer = (name: string, value: string) => {
    draft = editField(draft, 'jp-pr-hsp70-' + name, value);
  };
  const shared = () => readPageResult(jp, 'en', encodeDraft(jp, draft));

  for (const [group, date] of [
    ['historical', historical],
    ['current', candidate],
  ]) {
    answer(group + '-confirmedPoints', '80');
    answer(group + '-on', date);
    answer(group + '-on', date);
  }
  expect(shared().draft?.permanentResidence.routes[0]).toMatchObject({
    current: { on: candidate, confirmedPoints: 80 },
    historical: { on: historical, confirmedPoints: 80 },
  });
  const path = () => shared().result!.columns[0].pathways[0];
  expect(
    path().checks.find((c) => c.id === 'jp.pr.hsp-current-points')?.status,
  ).toBe('MET');
  expect(path()).toMatchObject({ status: 'MET', earliestDate: candidate });

  answer('current-on', '2027-04-06');
  answer('current-on', candidate);
  expect(shared().draft?.permanentResidence.routes[0]).toMatchObject({
    current: { on: candidate },
    historical: { on: historical, confirmedPoints: 80 },
  });
  expect(
    path().checks.find((c) => c.id === 'jp.pr.hsp-current-points')?.status,
  ).toBe('UNKNOWN');
  expect(path().earliestDate).toBeUndefined();
  answer('current-confirmedPoints', '80');
  expect(path()).toMatchObject({ status: 'MET', earliestDate: candidate });
});

test('the first trip dates preserve earlier answers and a replacement resets only its dependent answers', () => {
  let draft = generalTripDraft();
  draft.trips = [
    {
      departed: '',
      returned: '',
      departure: 'permit',
      reentryPermit: false,
      renewalPending: false,
    },
  ];
  const answer = (key: string, value: string) => {
    draft = editField(draft, 'jp-trips-0-' + key, value);
  };
  answer('departed', '2026-10-01');
  answer('returned', '2026-11-10');
  answer('departure', 'permit');
  expect(draft.trips[0]).toMatchObject({
    departure: 'permit',
    reentryPermit: false,
    renewalPending: false,
  });
  answer('returned', '2026-11-11');
  expect(draft.trips[0].reentryPermit).toBeUndefined();
  expect(draft.trips[0].renewalPending).toBe(false);
  answer('departed', '2026-10-02');
  expect(draft.trips[0].departure).toBeUndefined();
  expect(draft.trips[0].renewalPending).toBeUndefined();
});

test.each(['ordinary', 'deemed', 'refugee-travel-document'] as const)(
  'the first %s departure date retains answers entered before the date',
  (route) => {
    let draft: JapanDraft = {
      ...jp.createDraft(),
      step: 6,
      simulationDate: '2026-11-24',
      reentry: [
        {
          route,
          timelyRenewalPending: false,
          specialPermanentResident: false,
          lawfulStatus: true,
          ...(route === 'ordinary' && {
            permit: { effectiveOn: '2025-01-01' },
          }),
          ...(route === 'refugee-travel-document' && {
            refugeeRecognition: true,
          }),
        },
      ],
    };
    const answer = (value: string) => {
      draft = editField(draft, 'jp-travel-' + route + '-departureOn', value);
    };
    answer('2026-11-20');
    expect(draft.reentry[0]).toMatchObject({
      timelyRenewalPending: false,
      specialPermanentResident: false,
      ...(route === 'refugee-travel-document'
        ? { refugeeRecognition: true }
        : { lawfulStatus: true }),
    });
    answer('2026-11-21');
    expect(draft.reentry[0].timelyRenewalPending).toBeUndefined();
    expect(draft.reentry[0].specialPermanentResident).toBeUndefined();
    if (draft.reentry[0].route === 'refugee-travel-document')
      expect(draft.reentry[0].refugeeRecognition).toBeUndefined();
    else expect(draft.reentry[0].lawfulStatus).toBeUndefined();
  },
);

const noItem8Ground = {
  revocationDuties: 'no-applicable-breach',
  otherPublicChargeIssues: 'none',
} as const;
const noReformGround = {
  ...noItem8Ground,
  listedOffenceSentence: 'not-listed',
  unpaidReason: 'instalments-kept',
} as const;
const reportedGrounds = {
  revocationDuties: 'confirmed-from-reform',
  listedOffenceSentence: 'while-permanent-from-reform',
} as const;
const noCriminalRecord = { criminalHistory: 'none' } as const;

function reformQuestionnaire(simulationDate: string, applicationDate?: string) {
  return {
    ...jp.createDraft(),
    simulationDate,
    applicationDate,
    step: 3,
    stayStart: '2012-04-01',
    permanentResidence: {
      routes: [
        {
          route: 'general',
          statusStart: '2020-04-01',
          newStatusStart: '2020-04-01',
        },
      ],
      evidence: {
        ...prEvidence,
        status: { kind: 'permanent' },
        criminalHistory: 'custody',
        tax: 'unpaid',
      },
    },
  } satisfies JapanDraft;
}

const beforeReform = '2027-03-31';
const earlierReformDay = '2027-04-02';
const nextReformDay = '2027-04-03';
const laterReformDay = '2027-04-10';
const met = 'MET';
const unmet = 'NOT_MET';
const unknown = 'UNKNOWN';
const pending = [unknown, unknown, unknown] as const;
const absent = [met, met, met] as const;
const noItem8 = [met, met, unknown] as const;
const reported = [unmet, unknown, unmet] as const;
const noConviction = [unknown, unknown, met] as const;
const outside = 'outside' as const;
type PrEvidence = JapanDraft['permanentResidence']['evidence'];
type ReformAnswers = Pick<
  PrEvidence,
  (typeof japanRevocationEvidenceKeys)[number]
>;
type ExpectedReform = readonly string[] | typeof outside;
type ReformStep =
  | readonly ['answer', ReformAnswers, ExpectedReform]
  | readonly ['simulation' | 'assessment' | 'compare', string, ExpectedReform];
type ReformSequence = {
  name: string;
  simulation: string;
  assessment?: string;
  taxArrears?: boolean;
  steps: ReformStep[];
};

function conductOptions<K extends 'criminalHistory' | 'listedOffenceSentence'>(
  key: K,
) {
  const field = prStatusSections.prConduct.find((field) => field.name === key);
  if (field?.type !== 'choice')
    throw new Error(`Expected a choice field: ${key}`);
  return field.options as readonly NonNullable<PrEvidence[K]>[];
}

const criminalHistories = conductOptions('criminalHistory');
const listedOffenceSentences = conductOptions('listedOffenceSentence');

function item9AtEvidenceDay(
  history: PrEvidence['criminalHistory'],
  sentence: PrEvidence['listedOffenceSentence'],
) {
  if (!history || history === 'other') return unknown;
  if (history !== 'custody') return met;
  if (sentence === 'not-listed' || sentence === 'before-permanent') return met;
  return sentence === 'while-permanent-from-reform' ? unmet : unknown;
}

const recordsWithoutItem9Ground = criminalHistories.flatMap((criminalHistory) =>
  (criminalHistory === 'custody' ? listedOffenceSentences : [undefined])
    .filter((sentence) => item9AtEvidenceDay(criminalHistory, sentence) === met)
    .map((listedOffenceSentence) =>
      criminalHistory === 'custody'
        ? { criminalHistory, listedOffenceSentence }
        : { criminalHistory },
    ),
);

test.each(
  evidenceDateOrders.flatMap(
    ([order, simulationDate, applicationDate, evidenceOn, absent, present]) =>
      [undefined, ...criminalHistories].flatMap((criminalHistory) =>
        [undefined, ...listedOffenceSentences].map((listedOffenceSentence) => ({
          order,
          simulationDate,
          applicationDate,
          evidenceOn,
          absent,
          present,
          criminalHistory,
          listedOffenceSentence,
        })),
      ),
  ),
)(
  'item 9: $criminalHistory / $listedOffenceSentence with $order (SRC-631 Q11)',
  (row) => {
    const {
      simulationDate,
      applicationDate,
      evidenceOn,
      criminalHistory,
      listedOffenceSentence,
    } = row;
    const draft = reformQuestionnaire(simulationDate, applicationDate);
    const evidence: PrEvidence = {
      ...draft.permanentResidence.evidence,
      ...noItem8Ground,
      tax: 'on-time',
      criminalHistory,
      listedOffenceSentence,
      revocationEvidenceOn: {
        revocationDuties: applicationDate,
        otherPublicChargeIssues: applicationDate,
        ...(criminalHistory && { criminalHistory: evidenceOn }),
        ...(listedOffenceSentence && { listedOffenceSentence: evidenceOn }),
      },
    };
    const current = item9AtEvidenceDay(criminalHistory, listedOffenceSentence);
    const expected =
      (current === met && row.absent) || (current === unmet && row.present)
        ? current
        : unknown;
    const request = {
      ...draft,
      permanentResidence: { ...draft.permanentResidence, evidence },
      locale: 'en',
    } as const;
    const result = evaluateJapanFull(request);
    const item8 = applicationDate <= simulationDate ? met : unknown;
    assertReformChecks(result, [item8, item8, expected]);
    const undated = {
      ...request,
      permanentResidence: {
        ...request.permanentResidence,
        evidence: { ...evidence, revocationEvidenceOn: undefined },
      },
    };
    expect(result.columns[0]).toEqual(
      evaluateJapanFull(undated, undefined, { currentLawOnly: true })
        .columns[0],
    );
  },
);

function assertReformChecks(
  result: ReturnType<typeof jp.run>,
  expected: ExpectedReform,
) {
  const path = result.columns[1].pathways[0];
  const checks = ['duties', 'public-charges', 'conviction', 'outcome'].map(
    (suffix) =>
      path.checks.find((check) => check.id === 'jp.pr.revocation-' + suffix)!,
  );
  const [duties, charges, conviction, outcome] = checks;
  if (expected === outside) {
    expect(checks.map((check) => check.applicable)).toEqual(
      Array(4).fill(false),
    );
    return;
  }
  expect([duties.status, charges.status, conviction.status]).toEqual(expected);
  const found = expected.includes(unmet);
  const allMet = expected.every((status) => status === met);
  expect(path.status).toBe(found ? unmet : allMet ? met : unknown);
  expect(outcome.status).toBe(allMet ? met : unknown);
  if (allMet) expect(outcome.applicable).toBe(false);
  else {
    expect(outcome.applicable).not.toBe(false);
    expect(outcome.explanation).toContain(
      found
        ? 'A ground has been identified'
        : 'At least one ground is undetermined',
    );
  }
}

test.each<ReformSequence>([
  {
    name: 'review152-3: rewind the simulation before commencement, then compare after it',
    simulation: laterReformDay,
    steps: [
      ['answer', reportedGrounds, reported],
      ['simulation', beforeReform, outside],
      ['compare', earlierReformDay, pending],
    ],
  },
  {
    name: 'review152-4: enter the two item 8 answers for an earlier assessment',
    simulation: laterReformDay,
    assessment: earlierReformDay,
    steps: [['answer', noItem8Ground, noItem8]],
  },
  {
    name: 'review152-4: keep the assessment fixed and advance the simulation',
    simulation: earlierReformDay,
    assessment: earlierReformDay,
    steps: [
      ['answer', noItem8Ground, noItem8],
      ['simulation', laterReformDay, noItem8],
    ],
  },
  {
    name: 'review152-5: keep the assessment fixed and rewind past the reported facts',
    simulation: laterReformDay,
    assessment: laterReformDay,
    steps: [
      ['answer', reportedGrounds, reported],
      ['simulation', beforeReform, pending],
    ],
  },
  {
    name: 'review152-5: compare beyond the coverage of the two item 8 answers',
    simulation: laterReformDay,
    assessment: earlierReformDay,
    steps: [
      ['answer', noItem8Ground, noItem8],
      ['compare', laterReformDay, pending],
      ['answer', noItem8Ground, noItem8],
    ],
  },
  {
    name: 'review152-6: keep the assessment fixed and rewind past the no-ground evidence',
    simulation: laterReformDay,
    assessment: laterReformDay,
    taxArrears: true,
    steps: [
      ['answer', noReformGround, absent],
      ['simulation', beforeReform, pending],
      ['answer', noReformGround, pending],
    ],
  },
  {
    name: 'review152-6: compare at the evidence day before changing the simulation',
    simulation: earlierReformDay,
    assessment: laterReformDay,
    taxArrears: true,
    steps: [
      ['answer', noReformGround, pending],
      ['compare', earlierReformDay, absent],
    ],
  },
  {
    name: 'review152-6: advance the simulation before comparing at the saved evidence day',
    simulation: earlierReformDay,
    assessment: laterReformDay,
    taxArrears: true,
    steps: [
      ['answer', noReformGround, pending],
      ['simulation', nextReformDay, pending],
      ['compare', earlierReformDay, absent],
    ],
  },
  {
    name: 'review152-6: compare beyond the no-criminal-record evidence day and return',
    simulation: earlierReformDay,
    assessment: earlierReformDay,
    steps: [
      ['answer', noCriminalRecord, noConviction],
      ['compare', laterReformDay, pending],
      ['compare', earlierReformDay, noConviction],
    ],
  },
  {
    name: 'review152-6: apply the same comparison to a non-listed custodial sentence',
    simulation: earlierReformDay,
    assessment: earlierReformDay,
    steps: [
      ['answer', { listedOffenceSentence: 'not-listed' }, noConviction],
      ['compare', laterReformDay, pending],
      ['compare', earlierReformDay, noConviction],
    ],
  },
  ...recordsWithoutItem9Ground.map<ReformSequence>((record) => ({
    name: `review152-7: ${record.listedOffenceSentence ?? record.criminalHistory} stays saved when its coverage expires`,
    simulation: earlierReformDay,
    assessment: earlierReformDay,
    steps: [
      ['answer', { ...record, ...noItem8Ground }, absent],
      ['compare', laterReformDay, pending],
      ['answer', noItem8Ground, pending],
      ['simulation', laterReformDay, pending],
      ['answer', noItem8Ground, noItem8],
      ['compare', earlierReformDay, absent],
      ['compare', laterReformDay, noItem8],
      ...(record.criminalHistory === 'custody'
        ? [['answer', { criminalHistory: 'custody' }, noItem8] as const]
        : []),
      ['answer', record, absent],
    ],
  })),
  {
    name: 'recognise reported facts through the simulation day at a future assessment',
    simulation: earlierReformDay,
    assessment: laterReformDay,
    steps: [
      ['answer', reportedGrounds, reported],
      ['compare', earlierReformDay, reported],
      ['assessment', laterReformDay, reported],
    ],
  },
])('$name', ({ simulation, assessment, taxArrears, steps }) => {
  let draft: JapanDraft = reformQuestionnaire(simulation, assessment);
  if (!taxArrears) draft.permanentResidence.evidence.tax = 'on-time';
  const answers: Record<string, unknown> = {};
  const evidenceDates: Record<string, string> = {};
  for (const [action, input, expected] of steps) {
    if (action === 'answer') {
      const cutoff = [
        draft.simulationDate,
        draft.applicationDate ?? draft.simulationDate,
      ].sort()[0];
      for (const [key, choice] of Object.entries(input)) {
        const id = 'jp-pr-' + key;
        if (answers[key] === choice)
          draft = editField({ ...draft, step: 3 }, id, '');
        draft = editField({ ...draft, step: 3 }, id, choice);
        answers[key] = choice;
        evidenceDates[key] = cutoff;
        expect(draft.permanentResidence.evidence).toMatchObject({
          [key]: choice,
          revocationEvidenceOn: evidenceDates,
        });
      }
    } else if (action === 'compare') {
      const knobs = { ...jp.whatif.initial(draft), applicationDate: input };
      draft = jp.whatif.apply(draft, knobs);
      expect(jp.whatif.validate(draft, knobs)).toEqual({});
    } else {
      draft = editField(
        { ...draft, step: 0 },
        action === 'simulation' ? 'jp-simulationDate' : 'jp-applicationDate',
        input,
      );
    }

    for (const { step } of japanSteps(draft))
      expect(jp.validateStep({ ...draft, step })).toEqual({});
    const completed = { ...draft, completed: true, step: 4 };
    const stored = jp.storedAnswers!.encode(completed);
    const share = encodeDraft(jp, completed);
    const shared = readPageResult(jp, 'en', share);
    for (const restored of [
      draft,
      readStoredDraft(jp, stored),
      shared.draft,
      linkedResultDraft(jp, '#draft=' + share)?.draft,
    ]) {
      expect(restored).toBeDefined();
      expect(restored!.permanentResidence.evidence).toMatchObject(answers);
      expect(
        restored!.permanentResidence.evidence.revocationEvidenceOn,
      ).toEqual(evidenceDates);
      const html = form({ ...restored!, step: 3 });
      for (const [key, choice] of Object.entries(answers)) {
        const select = html.match(
          new RegExp(`<select id="jp-pr-${key}"[^>]*>(.*?)</select>`),
        )?.[1];
        expect(select).toContain(`<option value="${choice}" selected="">`);
      }
      const result = jp.run(restored!, 'en');
      assertReformChecks(result, expected);
      expect(result.columns[0]).toEqual(
        jp.run(
          {
            ...restored!,
            permanentResidence: {
              ...restored!.permanentResidence,
              evidence: {
                ...restored!.permanentResidence.evidence,
                revocationEvidenceOn: undefined,
              },
            },
          },
          'en',
        ).columns[0],
      );
    }
    assertReformChecks(shared.result!, expected);
    assertReformChecks(
      evaluateJapanFull({ ...completed, locale: 'en' }),
      expected,
    );
  }
});

test.each(recordsWithoutItem9Ground)(
  'the original day of undated answers survives storage and sharing: $criminalHistory / $listedOffenceSentence',
  (record) => {
    const original: JapanDraft = reformQuestionnaire(
      laterReformDay,
      laterReformDay,
    );
    const item8EvidenceOn = {
      revocationDuties: laterReformDay,
      otherPublicChargeIssues: laterReformDay,
    };
    Object.assign(original.permanentResidence.evidence, noItem8Ground, record, {
      tax: 'on-time',
      revocationEvidenceOn: item8EvidenceOn,
    });
    assertReformChecks(jp.run(original, 'en'), absent);
    const rewound = editField(
      { ...original, step: 0 },
      'jp-simulationDate',
      earlierReformDay,
    );
    const advanced = editField(rewound, 'jp-simulationDate', '2027-04-11');
    const completed = { ...advanced, step: 4, completed: true };
    for (const restored of [
      readStoredDraft(jp, jp.storedAnswers!.encode(completed))!,
      decodeDraft(jp, encodeDraft(jp, completed))!,
    ]) {
      expect(restored.permanentResidence.evidence).toMatchObject({
        ...noItem8Ground,
        ...record,
        revocationLegacySimulationDate: laterReformDay,
      });
      expect(restored.permanentResidence.evidence.revocationEvidenceOn).toEqual(
        item8EvidenceOn,
      );
      assertReformChecks(jp.run(restored, 'en'), absent);
      const earlier = jp.whatif.apply(restored, {
        ...jp.whatif.initial(restored),
        applicationDate: earlierReformDay,
      });
      assertReformChecks(jp.run(earlier, 'en'), noItem8);
      // At the end of the section, as on the original page.
      expect(form({ ...earlier, step: 3 })).toContain(
        t('jp.form.revocationEvidenceUncovered', 'en') + '</p></details>',
      );
    }
    assertReformChecks(jp.run(rewound, 'en'), pending);
  },
);

test('filing evidence binds to the first available date and undated talent answers survive a filing date edit', () => {
  let draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '',
    permanentResidence: {
      routes: [{ route: 'j-skip', current: { on: '', confirmed: false } }],
      evidence: { inJapan: false },
    },
    reentry: [
      {
        route: 'ordinary',
        channel: 'counter',
        onlineConcurrentEligibleApplication: false,
        lawfulStatus: true,
        inJapanWhenApplying: false,
      },
    ],
  };
  draft = editField(draft, 'jp-simulationDate', '2027-04-03');
  expect(draft.residenceEvidenceOn).toBe('2027-04-05');
  expect(draft.permanentResidence.evidence.inJapan).toBe(false);
  expect(draft.reentry[0]).toMatchObject({
    onlineConcurrentEligibleApplication: false,
    lawfulStatus: true,
    lawfulStatusOn: '2027-04-05',
    inJapanWhenApplying: false,
    filingEvidenceOn: '2027-04-05',
  });
  draft = editField(draft, 'jp-applicationDate', '2027-04-06');
  expect(draft.permanentResidence.evidence.inJapan).toBeUndefined();
  expect(draft.reentry[0].lawfulStatus).toBeUndefined();
  expect(draft.permanentResidence.routes[0]).toMatchObject({
    current: { on: '', confirmed: false },
  });
});

test.each([
  ['transfer', 60],
  ['transfer2', 12],
  ['ikuseiShuro', 24],
] as const)(
  'a shared %s status keeps its 2027-04-01 longest period and is not a qualifying work status',
  (kind, grantedPeriodMonths) => {
    const draft: JapanDraft = {
      ...jp.createDraft(),
      simulationDate: '2027-04-01',
      completed: true,
      stayStart: '2012-04-01',
      permanentResidence: {
        routes: [
          {
            route: 'general',
            statusStart: '2020-04-01',
            newStatusStart: '2020-04-01',
          },
        ],
        evidence: { status: { kind, grantedPeriodMonths } },
      },
    };
    const html = form({ ...draft, step: 3 });
    expect(html).toContain(
      `>${japanOptionLabel(t(`jp.option.${kind}`, 'en'))}</option>`,
    );
    // review144-2: the new statuses show their start date from the parameters.
    if (kind !== 'transfer')
      expect(html).toContain(
        ` (from ${japanFull2026_11.values.longestPeriod.value.newStatusesFrom})</option>`,
      );
    expect(html).not.toContain('{newStatusesFrom}');
    const shared = decodeDraft(jp, encodeDraft(jp, draft))!;
    expect(shared.permanentResidence.evidence.status).toMatchObject({
      kind,
      grantedPeriodMonths,
    });
    const checks = jp.run(shared, 'en').columns[0].pathways[0].checks;
    const status = (id: string) => checks.find((c) => c.id === id)?.status;
    expect(status('jp.pr.longest-period')).toBe('MET');
    expect(status('jp.pr.qualifying-status-stay')).toBe('NOT_MET');
  },
);

test.each(['transfer2', 'ikuseiShuro'] as const)(
  'a %s status confirmed for a filing before 2027-04-01 is not met in a share or a what-if date change (review144-1)',
  (kind) => {
    const draft: JapanDraft = {
      ...jp.createDraft(),
      simulationDate: '2027-04-01',
      completed: true,
      stayStart: '2012-04-01',
      permanentResidence: {
        routes: [
          {
            route: 'general',
            statusStart: '2020-04-01',
            newStatusStart: '2020-04-01',
          },
        ],
        evidence: {
          status: {
            kind,
            valid: true,
            authorityConfirmedLongest: true,
            grantedPeriodMonths: kind === 'transfer2' ? 12 : 24,
          },
        },
      },
    };
    const longest = (d: JapanDraft) =>
      jp
        .run(d, 'en')
        .columns[0].pathways[0].checks.find(
          (c) => c.id === 'jp.pr.longest-period',
        )?.status;
    expect(longest(draft)).toBe('MET');
    const shared = decodeDraft(
      jp,
      encodeDraft(jp, { ...draft, applicationDate: '2027-03-31' }),
    )!;
    expect(shared.applicationDate).toBe('2027-03-31');
    expect(longest(shared)).toBe('NOT_MET');
    const earlier = jp.whatif.apply(draft, {
      ...jp.whatif.initial(draft),
      applicationDate: '2027-03-31',
    });
    expect(longest(earlier)).toBe('NOT_MET');
  },
);

test('family stay sponsor question, assessment and sharing use the same route selection', () => {
  const familyStay = {
    selected: false,
    sponsorStatus: 'familyStayNoQualifyingStatus',
    sponsorStatusOn: '2027-04-01',
  } as const;
  const draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '2027-04-01',
    completed: true,
    permanentResidence: { routes: [{ route: 'child' }], evidence: {} },
    stayStart: '2015-01-01',
    familyStay,
  };
  const readLocal = readStoredDraft(jp, jp.storedAnswers!.encode(draft));
  expect(readLocal?.familyStay).toEqual(familyStay);
  expect(form(draft)).not.toContain('id="jp-family-stay-sponsorStatus"');
  expect(jp.run(draft, 'en')).toEqual(
    jp.run({ ...draft, familyStay: undefined }, 'en'),
  );
  const shared = decodeDraft(jp, encodeDraft(jp, draft), true);
  expect(shared?.completed).toBe(true);
  expect(shared?.familyStay).toBeUndefined();

  const selected = { ...draft, familyStay: { ...familyStay, selected: true } };
  expect(form(selected)).toContain('id="jp-family-stay-sponsorStatus"');
  const recovered = decodeDraft(jp, encodeDraft(jp, selected), true);
  expect(recovered?.familyStay).toEqual(selected.familyStay);
  expect(
    jp
      .run(recovered!, 'en')
      .columns.flatMap(({ pathways }) => pathways)
      .find(({ id }) => id === 'jp.family-stay')?.checks[0].status,
  ).toBe('NOT_MET');
});

test('family stay keeps evidence when editing dates and only uses it on the recorded day', () => {
  let draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '2027-04-01',
    completed: true,
    familyStay: { selected: true },
  };
  const save = (patch: Partial<JapanDraft>) => {
    draft = { ...draft, ...patch };
  };
  const checkStatus = (input: JapanDraft) =>
    jp.run(input, 'en').columns[0].pathways[0].checks[0].status;
  expect(jp.validateStep(draft)).toEqual({});
  expect(checkStatus(draft)).toBe('UNKNOWN');
  form(draft, save);
  fields.get('jp-family-stay-sponsorStatus')!({
    target: { value: 'transfer2' },
  });
  expect(draft.familyStay).toEqual({
    selected: true,
    sponsorStatus: 'transfer2',
    sponsorStatusOn: '2027-04-01',
  });
  expect(checkStatus(draft)).toBe('NOT_MET');
  const original = structuredClone(draft);

  form(draft, save);
  fields.get('jp-applicationDate')!({ target: { value: '2027-03-31' } });
  expect(draft.familyStay).toEqual(original.familyStay);
  expect(checkStatus(draft)).toBe('UNKNOWN');
  expect(form(draft, save)).toContain('Your answer for 2027-04-01 is saved.');
  fields.get('jp-family-stay-sponsorStatus')!({
    target: { value: 'transfer' },
  });
  expect(draft.familyStay).toMatchObject({
    sponsorStatus: 'transfer',
    sponsorStatusOn: '2027-03-31',
  });
  expect(checkStatus(draft)).toBe('MET');

  const knobs = jp.whatif!.initial(original);
  const compared = jp.whatif!.apply(original, {
    ...knobs,
    applicationDate: '2027-04-02',
  });
  for (const variant of [
    compared,
    readStoredDraft(jp, jp.storedAnswers!.encode(compared))!,
  ]) {
    expect(variant.familyStay).toEqual(original.familyStay);
    expect(jp.run(variant, 'en').columns[0].pathways[0].summary).toContain(
      '2027-04-02',
    );
    expect(checkStatus(variant)).toBe('UNKNOWN');
    expect(checkStatus(jp.whatif!.apply(variant, knobs))).toBe('NOT_MET');
  }
  const link = encodeDraft(jp, compared);
  expect(
    JSON.parse(Buffer.from(link, 'base64url').toString()).draft.familyStay,
  ).toEqual({ selected: true });
  const shared = decodeDraft(jp, link, true)!;
  expect(shared.familyStay).toEqual({ selected: true });
  expect(checkStatus(shared)).toBe('UNKNOWN');
  expect(checkStatus(jp.whatif!.apply(shared, knobs))).toBe('UNKNOWN');
  const older = encodeDraft({ ...jp, activeAnswers: undefined }, compared);
  expect(decodeDraft(jp, older, true)).toEqual(shared);
});

test('simultaneous COE records a proposed status without changing the held status', () => {
  let draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '2027-04-01',
    completed: true,
    familyStay: { selected: true },
  };
  const condition = () => jp.run(draft, 'en').columns[0].pathways[0].checks[0];
  const edit = (key: string, value: string) => {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get(`jp-${key}`)!({ target: { value } });
  };
  expect(condition().status).toBe('UNKNOWN');
  edit('family-stay-sponsorStatus', 'familyStayNoQualifyingStatus');
  expect(condition().status).toBe('NOT_MET');
  edit('family-stay-simultaneousCoe', 'yes');
  expect(condition().status).toBe('UNKNOWN');
  expect(form(draft)).toContain(
    'Status of residence the sponsor is applying for',
  );
  expect(fields.has('jp-family-stay-sponsorStatus')).toBe(false);
  edit('family-stay-intendedStatus', 'transfer');
  expect(condition().status).toBe('MET');
  expect(draft.familyStay).toMatchObject({
    simultaneousCoe: true,
    sponsorStatus: 'familyStayNoQualifyingStatus',
    sponsorStatusOn: '2027-04-01',
    intendedStatus: 'transfer',
    intendedStatusOn: '2027-04-01',
  });
  const recorded = structuredClone(draft.familyStay);
  edit('applicationDate', '2027-03-31');
  expect(draft.familyStay).toEqual(recorded);
  expect(condition().status).toBe('UNKNOWN');
  expect(form(draft)).toContain('Your answer for 2027-04-01 is saved.');
  edit('applicationDate', '');
  expect(condition().status).toBe('MET');
  edit('family-stay-simultaneousCoe', 'no');
  expect(condition().status).toBe('NOT_MET');
  expect(draft.familyStay?.simultaneousCoe).toBe(false);
  edit('family-stay-simultaneousCoe', 'yes');
  expect(draft.familyStay).toEqual(recorded);
  expect(condition().status).toBe('MET');
});

test.each([
  [true, undefined, '2027-04-01'],
  [true, '2027-04-01', '2027-04-02'],
  [true, '2027-03-31', '2027-04-01'],
  [false, '2027-04-01', '2027-04-02'],
] as const)(
  'family stay uses only the selected mode and recorded date in the form, engine and share: %s / %s / %s',
  (selected, applicationDate, simulationDate) => {
    for (const simultaneousCoe of [undefined, false, true]) {
      const evidence = {
        selected,
        simultaneousCoe,
        sponsorStatus: 'familyStayNoQualifyingStatus',
        sponsorStatusOn: '2027-04-01',
        intendedStatus: 'transfer',
        intendedStatusOn: '2027-04-01',
      } as const;
      const draft: JapanDraft = {
        ...jp.createDraft(),
        applicationDate,
        simulationDate,
        completed: true,
        permanentResidence: { routes: [{ route: 'child' }], evidence: {} },
        stayStart: '2015-01-01',
        familyStay: evidence,
      };
      const intended = simultaneousCoe === true;
      const dateMatches = (applicationDate ?? simulationDate) === '2027-04-01';
      const html = form(draft);
      expect(fields.has('jp-family-stay-simultaneousCoe')).toBe(selected);
      expect(fields.has('jp-family-stay-intendedStatus')).toBe(
        selected && intended,
      );
      expect(fields.has('jp-family-stay-sponsorStatus')).toBe(
        selected && !intended,
      );
      const answer = intended
        ? evidence.intendedStatus
        : evidence.sponsorStatus;
      if (selected) {
        expect(html).toMatch(
          new RegExp(
            `id="jp-family-stay-${intended ? 'intendedStatus' : 'sponsorStatus'}"[^>]*>[^]*?<option value="${dateMatches ? answer : ''}" selected`,
          ),
        );
      }
      const expected = selected
        ? {
            selected,
            ...(simultaneousCoe !== undefined && { simultaneousCoe }),
            ...(dateMatches &&
              (intended
                ? {
                    intendedStatus: evidence.intendedStatus,
                    intendedStatusOn: evidence.intendedStatusOn,
                  }
                : {
                    sponsorStatus: evidence.sponsorStatus,
                    sponsorStatusOn: evidence.sponsorStatusOn,
                  })),
          }
        : undefined;
      const link = encodeDraft(jp, draft);
      expect(
        JSON.parse(Buffer.from(link, 'base64url').toString()).draft.familyStay,
      ).toEqual(expected);
      const shared = decodeDraft(jp, link, true)!;
      const local = readStoredDraft(jp, jp.storedAnswers!.encode(draft))!;
      expect(shared.familyStay).toEqual(expected);
      expect(local.familyStay).toEqual(evidence);
      const result = jp.run(local, 'en');
      expect(jp.run(shared, 'en')).toEqual(result);
      const path = result.columns
        .flatMap(({ pathways }) => pathways)
        .find(({ id }) => id === 'jp.family-stay');
      expect(path?.checks[0].status).toBe(
        selected
          ? dateMatches
            ? intended
              ? 'MET'
              : 'NOT_MET'
            : 'UNKNOWN'
          : undefined,
      );
    }
  },
);

test.each([
  ['recorded dates', true, '2027-03-31', '2027-04-02', true, true, true],
  ['new simulation date', true, '2027-03-31', '2027-04-01', true, true, false],
  ['new filing date', true, '2027-03-30', '2027-04-02', false, true, false],
  ['before commencement', true, '2027-03-31', '2027-03-31', true, false, false],
  [
    'filing on commencement',
    true,
    '2027-04-01',
    '2027-04-02',
    false,
    false,
    false,
  ],
  ['simulation date used', true, undefined, '2027-03-31', true, false, false],
  [
    'no filing date at commencement',
    true,
    undefined,
    '2027-04-01',
    false,
    false,
    false,
  ],
  ['deselected', false, '2027-03-31', '2027-04-02', false, false, false],
  [
    'never selected',
    undefined,
    '2027-03-31',
    '2027-04-02',
    false,
    false,
    false,
  ],
] as const)(
  'family stay evidence agrees between questionnaire, engine, and share: %s',
  (
    _,
    selected,
    applicationDate,
    simulationDate,
    useSponsor,
    askPending,
    usePending,
  ) => {
    for (const pending of [undefined, true, false]) {
      const familyStay = {
        selected,
        sponsorStatus: 'transfer',
        sponsorStatusOn: '2027-03-31',
        pending,
        pendingOn: '2027-04-02',
        pendingForFilingOn: '2027-03-31',
      } as const;
      const draft: JapanDraft = {
        ...jp.createDraft(),
        applicationDate,
        simulationDate,
        completed: true,
        stayStart: '2015-01-01',
        permanentResidence: { routes: [{ route: 'child' }], evidence: {} },
        familyStay,
      };
      const html = form(draft);
      expect(html.includes('id="jp-family-stay-sponsorStatus"')).toBe(
        selected === true,
      );
      expect(html.includes('id="jp-family-stay-pending"')).toBe(askPending);
      if (selected)
        expect(html).toMatch(
          new RegExp(
            `id="jp-family-stay-sponsorStatus"[^>]*>[^]*?<option value="${useSponsor ? 'transfer' : ''}" selected`,
          ),
        );
      if (askPending)
        expect(html).toMatch(
          new RegExp(
            `id="jp-family-stay-pending"[^>]*>[^]*?<option value="${!usePending || pending === undefined ? '' : pending ? 'yes' : 'no'}" selected`,
          ),
        );

      const expected = selected
        ? {
            selected,
            ...(useSponsor && {
              sponsorStatus: familyStay.sponsorStatus,
              sponsorStatusOn: familyStay.sponsorStatusOn,
            }),
            ...(usePending &&
              pending !== undefined && {
                pending,
                pendingOn: familyStay.pendingOn,
                pendingForFilingOn: familyStay.pendingForFilingOn,
              }),
          }
        : undefined;
      const link = encodeDraft(jp, draft);
      const raw = JSON.parse(Buffer.from(link, 'base64url').toString());
      expect(raw.draft.familyStay).toEqual(expected);
      const shared = decodeDraft(jp, link, true)!;
      expect(shared.familyStay).toEqual(expected);
      const local = readStoredDraft(jp, jp.storedAnswers!.encode(draft))!;
      expect(local.familyStay).toEqual(familyStay);
      expect(jp.run(local, 'en')).toEqual(jp.run(shared, 'en'));
      const path = jp
        .run(draft, 'en')
        .columns.flatMap((column) => column.pathways)
        .find(({ id }) => id === 'jp.family-stay');
      if (selected) {
        expect(path!.checks[0].status).toBe(useSponsor ? 'MET' : 'UNKNOWN');
        const transition = path!.checks.find(
          ({ id }) => id === 'jp.family-stay.pending-transition',
        );
        if (askPending) {
          expect(transition?.status).toBe('UNKNOWN');
          expect(
            transition?.explanation.startsWith('The application was filed'),
          ).toBe(usePending && pending === true);
        } else expect(transition).toBeUndefined();
      } else expect(path).toBeUndefined();
    }
  },
);

test('the permanent residence documents question names what must be included from 2027-03-19', () => {
  const draft: JapanDraft = {
    ...jp.createDraft(),
    step: 4,
    permanentResidence: { routes: [{ route: 'child' }], evidence: {} },
  };
  expect(form(draft)).toContain(
    'For applications filed from 2027-03-19, this includes documents on annual income',
  );
  expect(form(draft, undefined, undefined, 'zh-CN')).toContain(
    '2027-03-19 起递交的，要包括年间收入、课税与纳税、社保加入和缴费的文件。',
  );
});

test('family stay captures pending independently and restores it after dates are changed back', () => {
  let draft: JapanDraft = {
    ...jp.createDraft(),
    applicationDate: '2027-03-31',
    simulationDate: '2027-04-02',
    completed: true,
    familyStay: { selected: true },
  };
  const path = () => jp.run(draft, 'en').columns[0].pathways[0];
  const edit = (key: string, value: string) => {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get(`jp-${key}`)!({ target: { value } });
  };
  expect(requirementStatuses(path())).toEqual(['UNKNOWN', 'UNKNOWN']);
  edit('family-stay-pending', 'no');
  expect(path().checks[1].pendingDetails).toEqual(['PD-565']);
  expect(draft.familyStay).toEqual({
    selected: true,
    pending: false,
    pendingOn: '2027-04-02',
    pendingForFilingOn: '2027-03-31',
  });
  edit('family-stay-decisionOn', '2027-03-31');
  edit('family-stay-sponsorStatus', 'transfer');
  expect(path().status).toBe('MET');
  const recorded = structuredClone(draft.familyStay);
  edit('simulationDate', '2027-04-01');
  expect(draft.familyStay).toEqual(recorded);
  expect(requirementStatuses(path())).toEqual(['MET', 'MET']);
  edit('simulationDate', '2027-04-02');
  expect(path().status).toBe('MET');
  edit('applicationDate', '2027-03-30');
  expect(draft.familyStay).toEqual(recorded);
  expect(requirementStatuses(path())).toEqual(['UNKNOWN', 'UNKNOWN']);
  edit('applicationDate', '2027-03-31');
  expect(path().status).toBe('MET');
  edit('family-stay-pending', 'yes');
  expect(requirementStatuses(path())).toEqual(['MET', 'UNKNOWN']);
  expect(draft.familyStay?.sponsorStatus).toBe('transfer');
  edit('family-stay-pending', '');
  expect(draft.familyStay?.pending).toBeUndefined();
  expect(path().checks[1].explanation).toContain('Confirm whether');
});

test.each(['', 'unknown', 'not-a-status', null])(
  'family stay rejects malformed sponsor enum %j in old-style and explicit drafts and shares',
  (sponsorStatus) => {
    for (const answerFormat of [undefined, 'explicit'] as const) {
      const invalid = {
        ...jp.createDraft(),
        answerFormat,
        simulationDate: '2027-04-01',
        completed: true,
        familyStay: {
          selected: true,
          sponsorStatus,
          sponsorStatusOn: '2027-04-01',
        },
      };
      expect(readStoredDraft(jp, invalid)).toBeUndefined();
      const link = Buffer.from(
        JSON.stringify({ country: 'jp', v: 1, draft: invalid }),
      ).toString('base64url');
      expect(decodeDraft(jp, link)).toBeUndefined();
    }
  },
);

test.each([
  { simultaneousCoe: 'yes' },
  { intendedStatus: 'familyStayNoQualifyingStatus' },
  { intendedStatus: '' },
  { intendedStatusOn: '2027-04-31' },
  { pending: 'no' },
  { pending: true, pendingOn: '2027-04-31' },
  { pending: false, pendingForFilingOn: 20270331 },
  { decisionOn: '2027-04-31' },
  { decisionForFilingOn: '' },
  { oldInternChange: 'no' },
  { oldInternForFilingOn: 20270331 },
  { studentInstitution: 'unknown' },
  { studentInstitution: '' },
  { studentInstitution: null },
  { studentInstitution: 'historicalJapaneseCourseUnknown' },
  { studentInstitutionOn: '2027-04-31' },
  { studentInstitutionCriteriaOn: '' },
  { studentInstitutionCriteriaOn: '2024-04-31' },
  { studentInstitutionForIntended: 'no' },
  { joiningFromAbroad: 'no' },
  { joiningForFilingOn: '' },
])('family stay rejects malformed optional evidence %j', (evidence) => {
  const invalid = {
    ...jp.createDraft(),
    applicationDate: '2027-03-31',
    simulationDate: '2027-04-02',
    familyStay: { selected: true, ...evidence },
  };
  expect(readStoredDraft(jp, invalid)).toBeUndefined();
  const link = Buffer.from(
    JSON.stringify({ country: 'jp', v: 1, draft: invalid }),
  ).toString('base64url');
  expect(decodeDraft(jp, link)).toBeUndefined();
});

test('family stay disposition and former Technical Intern evidence follow the application dates', () => {
  let draft: JapanDraft = {
    ...jp.createDraft(),
    applicationDate: '2027-03-30',
    simulationDate: '2027-04-02',
    completed: true,
    familyStay: { selected: true },
  };
  const edit = (key: string, value: string) => {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get(`jp-${key}`)!({ target: { value } });
  };
  const path = () => jp.run(draft, 'en').columns[0].pathways[0];
  const shared = () => decodeDraft(jp, encodeDraft(jp, draft), true)!;
  expect(form(draft)).not.toContain('jp-family-stay-decisionOn');
  expect(form(draft)).not.toContain('jp-family-stay-oldInternChange');
  edit('family-stay-pending', 'no');
  expect(form(draft)).toContain('jp-family-stay-decisionOn');
  expect(path().checks[1].pendingDetails).toEqual(['PD-565']);
  edit('family-stay-decisionOn', '2027-04-03');
  expect(shared().familyStay?.decisionOn).toBeUndefined();
  expect(path().checks[1].pendingDetails).toEqual(['PD-565']);
  edit('family-stay-decisionOn', '2027-04-01');
  expect(shared().familyStay?.decisionOn).toBe('2027-04-01');
  expect(path().checks[1].pendingDetails).toEqual(['PD-540']);
  expect(form(draft)).toContain('jp-family-stay-oldInternChange');
  edit('family-stay-oldInternChange', 'no');
  expect(shared().familyStay?.oldInternChange).toBe(false);
  expect(path().status).toBe('UNKNOWN');
  edit('family-stay-oldInternChange', 'yes');
  expect(path().checks[1].status).toBe('MET');
  edit('family-stay-sponsorStatus', 'transfer');
  expect(draft.familyStay?.sponsorStatusOn).toBe('2027-04-01');
  expect(path().status).toBe('MET');
  expect(jp.run(shared(), 'en').columns[0].pathways[0]).toEqual(path());
  const recorded = structuredClone(draft.familyStay);

  // origin/main links produced before the simulation date moved keep the original confirmation.
  const oldShare = encodeDraft(jp, draft);
  const moveBack = {
    ...draft,
    simulationDate: '2027-04-02',
    familyStay: {
      ...recorded,
      pendingOn: '2027-04-04',
    },
  };
  // The old writer serialized both dates even though the engine used the disposition.
  const legacyLink = Buffer.from(
    JSON.stringify({
      country: 'jp',
      v: 1,
      draft: moveBack,
    }),
  ).toString('base64url');
  const beforeConfirmation = linkedResultDraft(jp, '#s=' + legacyLink)?.draft;
  assert(beforeConfirmation);
  const encoded = encodeDraft(jp, moveBack);
  const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
  expect(payload.draft.familyStay).not.toHaveProperty('pendingOn');
  const reshared = decodeDraft(jp, encoded, true)!;
  expect(beforeConfirmation.familyStay?.decisionOn).toBe('2027-04-01');
  expect(jp.run(beforeConfirmation, 'en')).toEqual(jp.run(moveBack, 'en'));
  expect(reshared.familyStay).not.toHaveProperty('pendingOn');
  expect(reshared.familyStay?.decisionOn).toBe('2027-04-01');
  expect(jp.run(reshared, 'en')).toEqual(jp.run(beforeConfirmation, 'en'));
  edit('simulationDate', '2027-04-01');
  expect(draft.familyStay).toEqual(recorded);
  expect(shared().familyStay?.pending).toBe(false);
  expect(shared().familyStay?.pendingForFilingOn).toBe('2027-03-30');
  expect(shared().familyStay).not.toHaveProperty('pendingOn');
  expect(shared().familyStay?.decisionOn).toBe('2027-04-01');
  expect(jp.run(shared(), 'en')).toEqual(jp.run(draft, 'en'));
  const oldDraft = linkedResultDraft(jp, '#s=' + oldShare)?.draft;
  assert(oldDraft);
  expect(
    jp.run({ ...oldDraft, simulationDate: draft.simulationDate }, 'en'),
  ).toEqual(jp.run(draft, 'en'));

  edit('simulationDate', '2027-04-03');
  expect(draft.familyStay).toEqual(recorded);
  expect(path().status).toBe('MET');
  expect(shared().familyStay?.decisionOn).toBe('2027-04-01');
  edit('applicationDate', '2027-03-29');
  expect(draft.familyStay).toEqual(recorded);
  expect(path().status).toBe('UNKNOWN');
  expect(shared().familyStay).toEqual({ selected: true });
  edit('applicationDate', '2027-03-30');
  edit('simulationDate', '2027-04-02');
  expect(path().status).toBe('MET');

  edit('family-stay-decisionOn', '2027-03-31');
  expect(draft.familyStay?.oldInternChange).toBe(true);
  expect(form(draft)).not.toContain('jp-family-stay-oldInternChange');
  expect(shared().familyStay?.oldInternChange).toBeUndefined();
  expect(path().status).toBe('UNKNOWN');
  edit('family-stay-decisionOn', '2027-04-01');
  expect(path().status).toBe('MET');
});

test.each([
  ['transfer', undefined, 'MET'],
  ['specifiedSkilled1', undefined, 'NOT_MET'],
  ['familyStayStudent', undefined, 'UNKNOWN'],
  ['familyStayStudent', 'otherEducationInstitution', 'MET'],
  ['familyStayStudent', 'japaneseLanguageInstitution', 'NOT_MET'],
  ['familyStayStudent', 'otherExcludedEducationInstitution', 'NOT_MET'],
] as const)(
  'family stay uses and shares the proposed status after simultaneous COE disposition: %s / %s',
  (intendedStatus, institution, expected) => {
    const filing = '2027-03-10';
    const simulation = '2027-04-02';
    const decision = '2027-03-30';
    let draft: JapanDraft = {
      ...jp.createDraft(),
      completed: true,
      familyStay: {
        selected: true,
        sponsorStatus: 'familyStayNoQualifyingStatus',
        sponsorStatusOn: decision,
      },
    };
    const edit = (key: string, value: string) => {
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get(`jp-${key}`)!({ target: { value } });
    };
    const path = (answers = draft) =>
      jp.run(answers, 'en').columns[0].pathways[0];
    const rawFamilyStay = (link: string) =>
      JSON.parse(Buffer.from(link, 'base64url').toString()).draft.familyStay;

    edit('simulationDate', simulation);
    edit('applicationDate', filing);
    edit('family-stay-simultaneousCoe', 'yes');
    edit('family-stay-pending', 'no');
    expect(path().checks[1].pendingDetails).toEqual(['PD-565']);
    edit('family-stay-intendedStatus', intendedStatus);
    form(draft);
    expect(fields.has('jp-family-stay-studentInstitution')).toBe(
      intendedStatus === 'familyStayStudent',
    );
    if (institution) edit('family-stay-studentInstitution', institution);
    expect(requirementStatuses(path())).toEqual([expected, 'UNKNOWN']);

    edit('family-stay-decisionOn', decision);
    expect(form(draft)).toContain(`simultaneous COE application on ${filing}`);
    expect(fields.has('jp-family-stay-sponsorStatus')).toBe(false);
    expect(fields.has('jp-family-stay-oldInternChange')).toBe(false);
    expect(fields.has('jp-family-stay-joiningFromAbroad')).toBe(false);
    expect(requirementStatuses(path())).toEqual([expected, 'MET']);
    expect(path().status).toBe(expected);
    const recorded = structuredClone(draft.familyStay);
    const link = encodeDraft(jp, draft);
    const shared = {
      selected: true,
      simultaneousCoe: true,
      intendedStatus,
      intendedStatusOn: filing,
      pending: false,
      pendingOn: simulation,
      pendingForFilingOn: filing,
      decisionOn: decision,
      decisionForFilingOn: filing,
      ...(institution && {
        studentInstitution: institution,
        studentInstitutionOn: filing,
        studentInstitutionForIntended: true,
        ...((institution === 'otherEducationInstitution' ||
          institution === 'otherExcludedEducationInstitution') && {
          studentInstitutionCriteriaOn: filing,
        }),
      }),
    };
    expect(rawFamilyStay(link)).toEqual(shared);
    const recovered = linkedResultDraft(jp, '#s=' + link)?.draft;
    assert(recovered);
    expect(recovered.familyStay).toEqual(shared);
    expect(path(recovered)).toEqual(path());
    expect(jp.run(recovered, 'zh-CN').columns[0].pathways[0].summary).toContain(
      `按处分日 ${decision} 生效的条文核对同时申请 COE 时拟取得的担保资格`,
    );

    edit('family-stay-decisionOn', '2027-04-01');
    expect(requirementStatuses(path())).toEqual([expected, 'UNKNOWN']);
    expect(path().status).toBe('UNKNOWN');
    expect(rawFamilyStay(encodeDraft(jp, draft))).toEqual({
      ...shared,
      decisionOn: '2027-04-01',
    });
    edit('family-stay-decisionOn', decision);
    edit('applicationDate', '2027-03-11');
    expect(path().checks[0].status).toBe('UNKNOWN');
    expect(rawFamilyStay(encodeDraft(jp, draft))).toEqual({
      selected: true,
      simultaneousCoe: true,
    });
    expect(
      readStoredDraft(jp, jp.storedAnswers!.encode(draft))?.familyStay,
    ).toEqual(recorded);
    edit('applicationDate', filing);
    expect(encodeDraft(jp, draft)).toBe(link);
    expect(path()).toEqual(path(recovered));
  },
);

test('family stay Q41 institution answer is private while the Student path or its date is inactive', () => {
  let draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: '2027-04-02',
    completed: true,
    familyStay: { selected: true },
  };
  const edit = (key: string, value: string) => {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get(`jp-${key}`)!({ target: { value } });
  };
  const path = () => jp.run(draft, 'en').columns[0].pathways[0];
  const shared = () => decodeDraft(jp, encodeDraft(jp, draft), true)!;
  expect(form(draft)).not.toContain('jp-family-stay-studentInstitution');
  edit('family-stay-sponsorStatus', 'familyStayStudent');
  expect(form(draft)).toContain('jp-family-stay-studentInstitution');
  expect(form(draft)).toContain('regardless of school type');
  expect(path().checks[0].pendingDetails).toEqual(['PD-567']);
  edit('family-stay-studentInstitution', 'japaneseLanguageInstitution');
  expect(form(draft)).toContain('jp-family-stay-joiningFromAbroad');
  expect(path().checks[0].explanation).toContain('Confirm whether');
  edit('family-stay-joiningFromAbroad', 'no');
  expect(path().status).toBe('UNKNOWN');
  expect(path().checks[0].explanation).toContain('applying in Japan');
  expect(shared().familyStay?.joiningFromAbroad).toBe(false);
  edit('family-stay-joiningFromAbroad', 'yes');
  expect(path().status).toBe('NOT_MET');
  expect(jp.run(shared(), 'en').columns[0].pathways[0]).toEqual(path());
  const recorded = structuredClone(draft.familyStay);
  edit('simulationDate', '2027-04-03');
  expect(draft.familyStay).toEqual(recorded);
  expect(form(draft)).not.toContain('jp-family-stay-studentInstitution');
  expect(path().status).toBe('UNKNOWN');
  expect(shared().familyStay).toEqual({ selected: true });
  edit('simulationDate', '2027-04-02');
  expect(path().status).toBe('NOT_MET');

  edit('family-stay-simultaneousCoe', 'yes');
  edit('family-stay-intendedStatus', 'familyStayStudent');
  expect(form(draft)).toContain('jp-family-stay-studentInstitution');
  expect(form(draft)).not.toContain('jp-family-stay-joiningFromAbroad');
  expect(shared().familyStay?.studentInstitution).toBeUndefined();
  expect(path().status).toBe('UNKNOWN');
  edit('family-stay-simultaneousCoe', 'no');
  expect(path().status).toBe('NOT_MET');
  expect(
    readStoredDraft(jp, jp.storedAnswers!.encode(draft))?.familyStay,
  ).toEqual({
    ...recorded,
    simultaneousCoe: false,
    intendedStatus: 'familyStayStudent',
    intendedStatusOn: '2027-04-02',
  });
});

test.each([
  ['2016-07-22', false, 'yes', 'NOT_MET'],
  ['2024-04-25', false, 'yes', 'NOT_MET'],
  ['2024-04-25', false, 'no', 'UNKNOWN'],
  ['2024-04-25', false, '', 'UNKNOWN'],
  ['2024-04-25', true, '', 'NOT_MET'],
  ['2024-04-26', false, 'yes', 'NOT_MET'],
  ['2027-04-02', false, 'yes', 'NOT_MET'],
  ['2027-04-02', false, 'no', 'UNKNOWN'],
  ['2027-04-02', false, '', 'UNKNOWN'],
  ['2027-04-02', true, '', 'NOT_MET'],
] as const)(
  'family stay shares a confirmed non-I/Ro course on %s (simultaneous COE %s, entry answer %j)',
  (day, simultaneousCoe, entryAnswer, expected) => {
    const asksEntry = !simultaneousCoe && day >= '2016-07-22';
    let draft: JapanDraft = {
      ...jp.createDraft(),
      simulationDate: day,
      completed: true,
      familyStay: {
        selected: true,
        simultaneousCoe,
        ...(!asksEntry && {
          joiningFromAbroad: false,
          joiningForFilingOn: day,
        }),
      },
    };
    const edit = (key: string, value: string) => {
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get(`jp-${key}`)!({ target: { value } });
    };
    const path = (answers = draft) =>
      jp.run(answers, 'en').columns[0].pathways[0];
    const statusField = simultaneousCoe ? 'intendedStatus' : 'sponsorStatus';
    edit(`family-stay-${statusField}`, 'familyStayStudent');
    const institution = 'otherExcludedEducationInstitution';
    expect(form(draft)).toContain(`value="${institution}"`);
    expect(path().status).toBe('UNKNOWN');
    edit('family-stay-studentInstitution', institution);

    expect(form(draft).includes('jp-family-stay-joiningFromAbroad')).toBe(
      asksEntry,
    );
    if (entryAnswer) edit('family-stay-joiningFromAbroad', entryAnswer);
    const recorded = structuredClone(draft.familyStay);
    const encoded = encodeDraft(jp, draft);
    const shared = decodeDraft(jp, encoded, true)!;
    expect(path().status).toBe(expected);
    const expectedShared = { ...recorded };
    if (!asksEntry) {
      delete expectedShared.joiningFromAbroad;
      delete expectedShared.joiningForFilingOn;
    }
    expect(
      JSON.parse(Buffer.from(encoded, 'base64url').toString()).draft.familyStay,
    ).toEqual(expectedShared);
    expect(shared.familyStay).toEqual(expectedShared);
    expect(path(shared)).toEqual(path());

    edit('simulationDate', '2027-04-03');
    expect(draft.familyStay).toEqual(recorded);
    expect(form(draft)).not.toContain('jp-family-stay-studentInstitution');
    expect(path().status).toBe('UNKNOWN');
    const inactive = encodeDraft(jp, draft);
    const expectedInactive = {
      selected: true,
      simultaneousCoe,
    };
    expect(
      JSON.parse(Buffer.from(inactive, 'base64url').toString()).draft
        .familyStay,
    ).toEqual(expectedInactive);
    expect(decodeDraft(jp, inactive, true)?.familyStay).toEqual(
      expectedInactive,
    );
    expect(
      readStoredDraft(jp, jp.storedAnswers!.encode(draft))?.familyStay,
    ).toEqual(recorded);
    edit('simulationDate', day);
    expect(encodeDraft(jp, draft)).toBe(encoded);
    expect(path().status).toBe(expected);
  },
);

test('family stay uses former Student course options only for the applicable assessment date', () => {
  const day = '2024-04-25';
  let draft: JapanDraft = {
    ...jp.createDraft(),
    simulationDate: day,
    completed: true,
    familyStay: {
      selected: true,
      simultaneousCoe: true,
      intendedStatus: 'familyStayStudent',
      intendedStatusOn: day,
      studentInstitution: 'japaneseLanguageInstitution',
      studentInstitutionOn: day,
      studentInstitutionForIntended: true,
    },
  };
  const edit = (name: string, value: string) => {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get(`jp-${name}`)!({ target: { value } });
  };
  const current = () => jp.run(draft, 'en').columns[0].pathways[0];
  expect(form(draft)).toContain('historicalJapaneseCourseInScope');
  expect(current().status).toBe('UNKNOWN');
  edit('family-stay-studentInstitution', 'historicalJapaneseCourseInScope');
  expect(current().status).toBe('MET');
  expect(form(draft)).not.toContain('jp-family-stay-joiningFromAbroad');
  const stored = jp.storedAnswers!.encode(draft);
  const encoded = encodeDraft(jp, draft);
  for (const reopened of [
    readStoredDraft(jp, stored),
    linkedResultDraft(jp, '#s=' + encoded)?.draft,
    linkedResultDraft(jp, '#draft=' + encoded)?.draft,
  ]) {
    assert(reopened);
    expect(jp.run(reopened, 'en')).toEqual(jp.run(draft, 'en'));
  }

  edit('simulationDate', '2024-04-26');
  expect(form(draft)).not.toContain('historicalJapaneseCourseInScope');
  expect(draft.familyStay?.studentInstitution).toBe(
    'historicalJapaneseCourseInScope',
  );
  expect(
    decodeDraft(jp, encodeDraft(jp, draft), true)?.familyStay
      ?.studentInstitution,
  ).toBeUndefined();
  expect(current().status).toBe('UNKNOWN');
  edit('simulationDate', day);
  expect(encodeDraft(jp, draft)).toBe(encoded);
  expect(current().status).toBe('MET');
});

test.each([
  [undefined, 'otherEducationInstitution'],
  ['2016-07-21', 'otherExcludedEducationInstitution'],
] as const)(
  'family stay keeps unverified historical Student courses only in the local draft (filing %s, course %s)',
  (applicationDate, studentInstitution) => {
    const day = '2016-07-21';
    const original: JapanDraft = {
      ...jp.createDraft(),
      applicationDate,
      simulationDate: applicationDate ? '2024-04-26' : day,
      completed: true,
      familyStay: {
        selected: true,
        sponsorStatus: 'familyStayStudent',
        sponsorStatusOn: day,
      },
    };
    const familyStay = {
      ...original.familyStay,
      studentInstitution,
      studentInstitutionOn: day,
      studentInstitutionForIntended: false,
    } as const;
    const old = { ...original, familyStay };
    const oldLink = Buffer.from(
      JSON.stringify({ country: 'jp', v: 1, draft: old }),
    ).toString('base64url');
    const local = readStoredDraft(jp, jp.storedAnswers!.encode(old));
    expect(local?.familyStay).toEqual(familyStay);
    for (const draft of [
      local,
      linkedResultDraft(jp, '#s=' + oldLink)?.draft,
      linkedResultDraft(jp, '#draft=' + oldLink)?.draft,
    ]) {
      assert(draft);
      for (const locale of ['en', 'zh-CN'] as const) {
        expect(jp.run(draft, locale)).toEqual(jp.run(original, locale));
        expect(jp.run(draft, locale).columns[0].pathways[0].status).toBe(
          'UNKNOWN',
        );
      }
      expect(encodeDraft(jp, draft)).toBe(encodeDraft(jp, original));
      expect(form(draft)).not.toContain('jp-family-stay-studentInstitution');
    }
  },
);

const genericStudentCourses = [
  ['otherEducationInstitution', 'MET'],
  ['otherExcludedEducationInstitution', 'NOT_MET'],
] as const;

test.each(
  (
    [
      ['2024-04-25', '2024-04-26', true],
      ['2026-04-01', '2026-03-31', true],
      ['2023-07-31', '2023-08-01', false],
    ] as const
  ).flatMap(([originalDecision, otherDecision, needsReconfirmation]) =>
    genericStudentCourses.map(([institution, expected]) => ({
      originalDecision,
      otherDecision,
      needsReconfirmation,
      institution,
      expected,
    })),
  ),
)(
  'joint COE course $institution from $originalDecision to $otherDecision',
  ({
    originalDecision,
    otherDecision,
    needsReconfirmation,
    institution,
    expected,
  }) => {
    const filing = '2023-07-30';
    const simulation = '2027-04-02';
    const original: JapanDraft = {
      ...jp.createDraft(),
      applicationDate: filing,
      simulationDate: simulation,
      completed: true,
      familyStay: {
        selected: true,
        simultaneousCoe: true,
        intendedStatus: 'familyStayStudent',
        intendedStatusOn: filing,
        pending: false,
        pendingOn: simulation,
        pendingForFilingOn: filing,
        decisionOn: originalDecision,
        decisionForFilingOn: filing,
        studentInstitution: institution,
        studentInstitutionOn: filing,
        studentInstitutionForIntended: true,
      },
    };
    const oldLink = Buffer.from(
      JSON.stringify({ country: 'jp', v: 1, draft: original }),
    ).toString('base64url');
    let draft = linkedResultDraft(jp, '#draft=' + oldLink)?.draft;
    assert(draft);
    const editDraft = (draft: JapanDraft, name: string, value: string) => {
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get(`jp-family-stay-${name}`)!({ target: { value } });
      return draft;
    };
    const edit = (name: string, value: string) => {
      draft = editDraft(draft!, name, value);
    };
    const status = (value: JapanDraft, locale: 'en' | 'zh-CN') =>
      jp.run(value, locale).columns[0].pathways[0].checks[0].status;
    for (const locale of ['en', 'zh-CN'] as const)
      expect(status(draft, locale)).toBe(expected);

    edit('decisionOn', otherDecision);
    const changedLink = encodeDraft(jp, draft);
    const localReturned = editDraft(draft, 'decisionOn', originalDecision);
    for (const prefix of ['#s=', '#draft=']) {
      const changed = linkedResultDraft(jp, prefix + changedLink)?.draft;
      assert(changed);
      expect(changed.familyStay?.studentInstitution).toBe(institution);
      expect(changed.familyStay?.studentInstitutionCriteriaOn).toBe(
        needsReconfirmation ? originalDecision : undefined,
      );
      expect(changed.familyStay?.intendedStatus).toBe('familyStayStudent');
      const returned = editDraft(changed, 'decisionOn', originalDecision);
      for (const locale of ['en', 'zh-CN'] as const) {
        expect(status(changed, locale)).toBe(
          needsReconfirmation ? 'UNKNOWN' : expected,
        );
        expect(jp.run(changed, locale)).toEqual(jp.run(draft, locale));
        expect(status(returned, locale)).toBe(expected);
        expect(jp.run(returned, locale)).toEqual(
          jp.run(localReturned, locale),
        );
      }
    }
    expect(draft.familyStay?.studentInstitution).toBe(institution);
    expect(form(draft).includes('Confirm the course again')).toBe(
      needsReconfirmation,
    );

    draft = readStoredDraft(jp, jp.storedAnswers!.encode(draft));
    assert(draft);
    expect(draft.familyStay?.studentInstitution).toBe(institution);
    expect(draft.familyStay?.studentInstitutionCriteriaOn).toBe(
      needsReconfirmation ? originalDecision : undefined,
    );
    edit('decisionOn', originalDecision);
    expect(status(draft, 'en')).toBe(expected);
    edit('decisionOn', otherDecision);
    edit('studentInstitution', institution);
    const confirmed = linkedResultDraft(
      jp,
      '#s=' + encodeDraft(jp, draft),
    )?.draft;
    assert(confirmed);
    expect(confirmed.familyStay?.studentInstitutionCriteriaOn).toBe(
      otherDecision,
    );
    expect(status(confirmed, 'en')).toBe(expected);
    edit('decisionOn', originalDecision);
    expect(status(draft, 'en')).toBe(
      needsReconfirmation ? 'UNKNOWN' : expected,
    );
    edit('decisionOn', otherDecision);
    expect(status(draft, 'en')).toBe(expected);
  },
);

test.each(
  [true, false].flatMap((simultaneousCoe) =>
    genericStudentCourses.map(([institution, expected]) => ({
      simultaneousCoe,
      institution,
      expected,
    })),
  ),
)(
  'Student course decision before the transition (joint COE $simultaneousCoe, $institution)',
  ({ simultaneousCoe, institution, expected }) => {
    const filing = '2024-04-24';
    const simulation = '2024-05-01';
    const decision = '2024-04-26';
    let draft: JapanDraft = {
      ...jp.createDraft(),
      applicationDate: filing,
      simulationDate: simulation,
      completed: true,
      familyStay: { selected: true, simultaneousCoe },
    };
    const edit = (key: string, value: string) => {
      form(draft, (patch) => {
        draft = { ...draft, ...patch };
      });
      fields.get(`jp-${key}`)!({ target: { value } });
    };
    const result = (value = draft) => jp.run(value, 'en');
    const sponsorCheck = () => result().columns[0].pathways[0].checks[0];
    const shared = () =>
      linkedResultDraft(jp, '#s=' + encodeDraft(jp, draft))!.draft!;
    const sponsorKey = simultaneousCoe ? 'intendedStatus' : 'sponsorStatus';
    expect(form(draft)).not.toContain('jp-family-stay-decisionOn');
    edit(`family-stay-${sponsorKey}`, 'familyStayStudent');
    expect(form(draft)).toContain('jp-family-stay-decisionOn');
    expect(fields.has('jp-family-stay-pending')).toBe(false);
    expect(fields.has('jp-family-stay-oldInternChange')).toBe(false);
    edit('family-stay-studentInstitution', institution);
    if (!simultaneousCoe && expected === 'NOT_MET') {
      expect(sponsorCheck().status).toBe('UNKNOWN');
      edit('family-stay-joiningFromAbroad', 'no');
      expect(sponsorCheck().status).toBe('UNKNOWN');
      expect(shared().familyStay?.joiningFromAbroad).toBe(false);
      edit('family-stay-joiningFromAbroad', 'yes');
    }
    expect(sponsorCheck().status).toBe(expected);
    edit('family-stay-decisionOn', decision);
    expect(sponsorCheck().status).toBe('UNKNOWN');
    expect(sponsorCheck().sources).toEqual(
      expect.arrayContaining([expect.objectContaining({ srcId: 'SRC-741' })]),
    );
    expect(form(draft)).toContain('Confirm the course again');
    expect(fields.has('jp-family-stay-joiningFromAbroad')).toBe(false);
    expect(shared().familyStay).toEqual({
      selected: true,
      simultaneousCoe,
      [sponsorKey]: 'familyStayStudent',
      [`${sponsorKey}On`]: filing,
      decisionOn: decision,
      decisionForFilingOn: filing,
      studentInstitution: institution,
      studentInstitutionOn: filing,
      studentInstitutionForIntended: simultaneousCoe,
      studentInstitutionCriteriaOn: filing,
    });
    expect(result(shared())).toEqual(result());
    expect(
      readStoredDraft(jp, jp.storedAnswers!.encode(draft))?.familyStay,
    ).toEqual(draft.familyStay);
    expect(draft.familyStay?.studentInstitution).toBe(institution);
    for (const unusable of ['2024-04-23', '2024-05-02']) {
      edit('family-stay-decisionOn', unusable);
      expect(sponsorCheck().status).toBe(expected);
      expect(draft.familyStay?.decisionOn).toBe(unusable);
      expect(shared().familyStay?.decisionOn).toBeUndefined();
      expect(result(shared())).toEqual(result());
    }
    edit('family-stay-decisionOn', decision);
    edit('family-stay-studentInstitution', institution);
    expect(sponsorCheck().status).toBe(expected);
    expect(shared().familyStay?.studentInstitutionCriteriaOn).toBe(decision);
    expect(result(shared())).toEqual(result());

    const recorded = structuredClone(draft.familyStay);
    edit('simulationDate', '2024-04-25');
    expect(form(draft)).not.toContain('jp-family-stay-decisionOn');
    expect(sponsorCheck().status).toBe('UNKNOWN');
    expect(shared().familyStay?.decisionOn).toBeUndefined();
    expect(draft.familyStay).toEqual(recorded);
    edit('simulationDate', simulation);
    expect(sponsorCheck().status).toBe(expected);

    edit(`family-stay-${sponsorKey}`, 'transfer');
    expect(form(draft)).not.toContain('jp-family-stay-decisionOn');
    expect(shared().familyStay?.decisionOn).toBeUndefined();
    expect(draft.familyStay?.decisionOn).toBe(decision);
    edit(`family-stay-${sponsorKey}`, 'familyStayStudent');
    expect(sponsorCheck().status).toBe(expected);
  },
);

test.each(genericStudentCourses)(
  'legacy %s filed under the old course criteria keeps the confirmation when the disposition date becomes relevant',
  (studentInstitution, expected) => {
    const applicationDate = '2024-04-24';
    const decisionOn = '2024-04-26';
    const original: JapanDraft = {
      ...jp.createDraft(),
      applicationDate,
      simulationDate: '2027-04-02',
      completed: true,
      familyStay: {
        selected: true,
        simultaneousCoe: true,
        intendedStatus: 'familyStayStudent',
        intendedStatusOn: applicationDate,
        pending: false,
        pendingForFilingOn: applicationDate,
        pendingOn: '2027-04-02',
        decisionOn,
        decisionForFilingOn: applicationDate,
        studentInstitution,
        studentInstitutionOn: applicationDate,
        studentInstitutionForIntended: true,
      },
    };
    const status = (value: JapanDraft) =>
      jp.run(value, 'en').columns[0].pathways[0].checks[0].status;
    expect(status(original)).toBe(expected);
    const earlier = { ...original, simulationDate: '2024-05-01' };
    // A stored disposition date that the old form did not use cannot verify the course.
    expect(status(earlier)).toBe('UNKNOWN');
    expect(
      linkedResultDraft(jp, '#s=' + encodeDraft(jp, earlier))?.draft?.familyStay
        ?.studentInstitution,
    ).toBeUndefined();

    let edited = original;
    form(original, (patch) => {
      edited = { ...original, ...patch };
    });
    fields.get('jp-simulationDate')!({
      target: { value: earlier.simulationDate },
    });
    expect(edited.familyStay?.studentInstitutionCriteriaOn).toBe(decisionOn);
    expect(status(edited)).toBe(expected);
  },
);

test.each([
  ...genericStudentCourses,
  ['japaneseLanguageInstitution', 'NOT_MET'],
] as const)(
  'joint COE across both reforms reconfirms %s under the decision-date criteria',
  (studentInstitution, expected) => {
    const filing = '2026-03-25';
    const decision = '2027-04-01';
    const simulation = '2027-04-02';
    const original: JapanDraft = {
      ...jp.createDraft(),
      applicationDate: filing,
      simulationDate: simulation,
      completed: true,
      familyStay: {
        selected: true,
        simultaneousCoe: true,
        intendedStatus: 'familyStayStudent',
        intendedStatusOn: filing,
        pending: false,
        pendingOn: simulation,
        pendingForFilingOn: filing,
        decisionOn: decision,
        decisionForFilingOn: filing,
        studentInstitution,
        studentInstitutionOn: filing,
        studentInstitutionForIntended: true,
      },
    };
    const oldLink = Buffer.from(
      JSON.stringify({ country: 'jp', v: 1, draft: original }),
    ).toString('base64url');
    let draft = readStoredDraft(jp, jp.storedAnswers!.encode(original));
    assert(draft);
    const path = (value: JapanDraft) =>
      jp.run(value, 'en').columns[0].pathways[0];
    expect(path(draft).checks[0].status).toBe('UNKNOWN');
    expect(path(draft).checks[0].explanation).toContain(decision);
    expect(path(draft).checks[1].pendingDetails).toEqual(['PD-605']);
    for (const prefix of ['#s=', '#draft=']) {
      const old = linkedResultDraft(jp, prefix + oldLink)?.draft;
      assert(old);
      expect(path(old)).toEqual(path(draft));
      const shared = linkedResultDraft(
        jp,
        prefix + encodeDraft(jp, draft),
      )?.draft;
      assert(shared);
      expect(shared.familyStay?.studentInstitution).toBeUndefined();
      expect(shared.familyStay?.decisionOn).toBe(decision);
      expect(shared.familyStay?.pending).toBe(false);
      for (const locale of ['en', 'zh-CN'] as const)
        expect(jp.run(shared, locale)).toEqual(jp.run(draft, locale));
    }
    expect(form(draft)).toContain('Confirm the course again');
    expect(form(draft)).toContain(`on the decision date, ${decision}`);
    expect(draft.familyStay?.studentInstitution).toBe(studentInstitution);

    const edit = (key: string, value: string) => {
      form(draft!, (patch) => {
        draft = { ...draft!, ...patch };
      });
      fields.get(`jp-family-stay-${key}`)!({ target: { value } });
    };
    const originalDecision = '2026-04-01';
    draft = {
      ...original,
      familyStay: { ...original.familyStay, decisionOn: originalDecision },
    };
    expect(path(draft).status).toBe(expected);
    edit('decisionOn', decision);
    expect(path(draft).checks[0].status).toBe(expected);
    expect(draft.familyStay?.studentInstitutionCriteriaOn).toBe(
      originalDecision,
    );

    draft = readStoredDraft(jp, jp.storedAnswers!.encode(original));
    assert(draft);
    edit('decisionOn', '2026-04-01');
    expect(draft.familyStay?.studentInstitutionCriteriaOn).toBe(filing);
    if (studentInstitution !== 'japaneseLanguageInstitution')
      expect(path(draft).checks[0].status).toBe('UNKNOWN');
    edit('decisionOn', filing);
    expect(path(draft).checks[0].status).toBe(expected);
    edit('decisionOn', decision);
    expect(path(draft).checks[0].status).toBe('UNKNOWN');
    edit('studentInstitution', studentInstitution);
    expect(draft.familyStay?.studentInstitutionCriteriaOn).toBe(decision);
    expect(path(draft).checks[0].status).toBe(expected);
    expect(path(draft).status).toBe('UNKNOWN');
    expect(path(draft).checks[1].status).toBe('UNKNOWN');
    for (const prefix of ['#s=', '#draft=']) {
      const shared = linkedResultDraft(
        jp,
        prefix + encodeDraft(jp, draft),
      )?.draft;
      assert(shared);
      expect(shared.familyStay?.studentInstitutionCriteriaOn).toBe(decision);
      for (const locale of ['en', 'zh-CN'] as const)
        expect(jp.run(shared, locale)).toEqual(jp.run(draft, locale));
    }
    edit('decisionOn', '2026-04-01');
    expect(path(draft).status).toBe(expected);
    edit('decisionOn', decision);
    expect(path(draft).checks[0].status).toBe(expected);
    edit('decisionOn', '2026-03-30');
    expect(path(draft).checks[0].status).toBe('UNKNOWN');
    const movedDraft = draft;
    const changedLink = encodeDraft(jp, draft);
    edit('decisionOn', decision);
    const restoredLocalDraft = draft;
    for (const prefix of ['#s=', '#draft=']) {
      draft = linkedResultDraft(jp, prefix + changedLink)?.draft;
      assert(draft);
      expect(draft.familyStay).toMatchObject({
        studentInstitution,
        studentInstitutionCriteriaOn: decision,
      });
      expect(encodeDraft(jp, draft)).toBe(changedLink);
      for (const locale of ['en', 'zh-CN'] as const)
        expect(jp.run(draft, locale)).toEqual(jp.run(movedDraft, locale));
      edit('decisionOn', decision);
      expect(requirementStatuses(path(draft))).toEqual([
        expected,
        'UNKNOWN',
      ]);
      for (const locale of ['en', 'zh-CN'] as const)
        expect(jp.run(draft, locale)).toEqual(
          jp.run(restoredLocalDraft, locale),
        );
    }
  },
);

test.each([
  { selected: false },
  { simultaneousCoe: false },
  { intendedStatus: 'transfer' },
  { intendedStatusOn: '2026-03-24' },
  { studentInstitutionOn: '2026-03-24' },
  { studentInstitutionForIntended: false },
] as const)(
  'a dated course stays local outside the selected Student application: %j',
  (scope) => {
    const filing = '2026-03-25';
    const draft: JapanDraft = {
      ...jp.createDraft(),
      applicationDate: filing,
      simulationDate: '2027-04-02',
      familyStay: {
        selected: true,
        simultaneousCoe: true,
        intendedStatus: 'familyStayStudent',
        intendedStatusOn: filing,
        sponsorStatus: 'familyStayStudent',
        sponsorStatusOn: filing,
        studentInstitution: 'japaneseLanguageInstitution',
        studentInstitutionOn: filing,
        studentInstitutionForIntended: true,
        studentInstitutionCriteriaOn: '2027-04-01',
        ...scope,
      },
    };
    const encoded = encodeDraft(jp, draft);
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
    const shared = decodeDraft(jp, encoded);
    assert(shared);
    for (const family of [payload.draft.familyStay, shared.familyStay]) {
      expect(family?.studentInstitution).toBeUndefined();
      expect(family?.studentInstitutionCriteriaOn).toBeUndefined();
    }
    expect(
      readStoredDraft(jp, jp.storedAnswers!.encode(draft))?.familyStay,
    ).toEqual(draft.familyStay);
  },
);

function covidReentryDraft(): JapanDraft {
  const draft = jp.createDraft();
  return {
    ...draft,
    step: 1,
    completed: true,
    simulationDate: '2027-06-01',
    stayStart: '2017-06-01',
    trips: [
      {
        departed: '2022-04-30',
        returned: '2023-06-01',
        departure: 'permit',
        reentryPermit: false,
      },
    ],
    permanentResidence: {
      routes: [{
        route: 'general',
        statusStart: '2017-06-01',
        newStatusStart: '2017-06-01',
      }],
      evidence: {},
    },
  };
}

function covidPrCheck(draft: JapanDraft) {
  return jp
    .run(draft, 'en')
    .columns[0].pathways.find(({ id }) => id === 'jp.pr.general')
    ?.checks.find(({ id }) => id === 'jp.pr.continuous-stay')?.status;
}

const covidConfirmation = {
  forDepartureOn: '2022-04-30',
  forReturnOn: '2023-06-01',
  permitExpiredOn: '2023-04-30',
  visaAppliedOn: '2023-04-30',
  visaReturn: 'covid-valid-visa',
} as const;

test('Japan COVID re-entry guides a return-date start back to the pre-break date', () => {
  let draft = { ...covidReentryDraft(), step: 0, stayStart: '2023-06-01' };
  const update = (patch: Partial<JapanDraft>) => { draft = { ...draft, ...patch }; };
  expect(form(draft, update)).toContain('Start of your unbroken stay in Japan');
  update({ step: 1 });
  const prefix = 'jp-trips-0-covidReentry-';
  for (const name of ['permitExpiredOn', 'visaAppliedOn', 'visaReturn'] as const) {
    form(draft, update);
    fields.get(prefix + name)!({ target: { value: covidConfirmation[name] } });
  }
  expect(jp.validateStep(draft)).toEqual({});
  expect(covidPrCheck(draft)).toBe('UNKNOWN');
  expect(jp.run(draft, 'zh-CN').columns[0].pathways[0].summary).toContain('改填为中断前的起点');
  update({ step: 0 });
  form(draft, update);
  fields.get('jp-stayStart')!({ target: { value: '2017-06-01' } });
  update({ step: 1 });
  expect(jp.validateStep(draft)).toEqual({});
  expect(covidPrCheck(draft)).toBe('MET');
  const linked = linkedResultDraft(jp, '#s=' + encodeDraft(jp, draft))?.draft;
  assert(linked);
  for (const locale of ['en', 'zh-CN'] as const) {
    expect(jp.run(linked, locale)).toEqual(jp.run(draft, locale));
    expect(jp.run(linked, locale).columns[0].pathways[0].summary).toContain('2017-06-01');
  }
});

test.each([
  ['2023-04-30', '2023-04-28', undefined, '2029-01-01', 'UNKNOWN', undefined],
  ['2023-04-30', '2023-04-28', 'not-both', '2029-01-01', 'NOT_MET', '2033-05-15'],
  ['2023-04-30', '2023-05-01', undefined, '2029-01-01', 'NOT_MET', '2033-05-15'],
  ['2023-04-30', '2023-04-28', undefined, '2033-05-15', 'MET', '2033-05-15'],
  ['2023-04-30', undefined, 'covid-valid-visa', '2029-01-01', 'UNKNOWN', undefined],
  [undefined, '2023-04-28', 'covid-valid-visa', '2029-01-01', 'UNKNOWN', undefined],
  [undefined, undefined, 'covid-valid-visa', '2029-01-01', 'UNKNOWN', undefined],
  ['2023-05-01', undefined, 'covid-valid-visa', '2029-01-01', 'NOT_MET', '2033-05-15'],
  [undefined, '2023-05-01', 'covid-valid-visa', '2029-01-01', 'NOT_MET', '2033-05-15'],
  ['2023-04-30', undefined, 'covid-valid-visa', '2033-05-15', 'MET', '2033-05-15'],
] as const)(
  'Japan COVID re-entry with a return-date start (permit expired %s, visa applied %s, confirmed %s, simulated %s) is %s',
  (permitExpiredOn, visaAppliedOn, visaReturn, simulationDate, expected, earliest) => {
    let draft: JapanDraft = {
      ...covidReentryDraft(),
      simulationDate,
      stayStart: '2023-05-15',
      trips: [
        {
          departed: '2023-03-01',
          returned: '2023-05-15',
          departure: 'permit',
          reentryPermit: false,
        },
      ],
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const prefix = 'jp-trips-0-covidReentry-';
    const answers = { permitExpiredOn, visaAppliedOn, visaReturn };
    for (const [name, value] of Object.entries(answers)) {
      form(draft, update);
      expect(fields.has(prefix + name)).toBe(true);
      if (value !== undefined) fields.get(prefix + name)!({ target: { value } });
    }
    form(draft);
    expect(fields.has(prefix + 'visaReturn')).toBe(true);
    for (const name of ['permitExpiredOn', 'visaAppliedOn'])
      expect(fields.has(prefix + name)).toBe(visaReturn !== 'not-both');
    expect(jp.validateStep(draft)).toEqual({});
    const linked = linkedResultDraft(jp, '#s=' + encodeDraft(jp, draft))?.draft;
    assert(linked);
    expect(linked.trips[0].covidReentry).toEqual({
      forDepartureOn: draft.trips[0].departed,
      forReturnOn: draft.trips[0].returned,
      ...(visaReturn === 'not-both' ? { visaReturn } : answers),
    });
    for (const locale of ['en', 'zh-CN'] as const) {
      const result = jp.run(draft, locale);
      const path = result.columns[0].pathways.find(
        ({ id }) => id === 'jp.pr.general',
      )!;
      const continuity = path.checks.find(
        ({ id }) => id === 'jp.pr.continuous-stay',
      )!;
      expect(continuity.status).toBe(expected);
      expect(path.timeEarliestDate).toBe(earliest);
      const prompt = locale === 'en'
        ? 'Answer whether COVID prevented your timely return'
        : '请回答是否因新冠未能按期返日';
      const datesPrompt = locale === 'en'
        ? 'Enter the missing permit expiry or visa application date'
        : '请补填缺少的许可届满日或签证申请日';
      assert(path.summary);
      expect(path.summary.includes(prompt)).toBe(expected === 'UNKNOWN' && visaReturn === undefined);
      expect(path.summary.includes(datesPrompt)).toBe(expected === 'UNKNOWN' && visaReturn === 'covid-valid-visa');
      expect(jp.run(linked, locale)).toEqual(result);
    }
  },
);

test.each([
  ['no pending renewal', '2019-12-31', false, undefined, false],
  ['renewal decided before the window', '2019-12-15', true, '2019-12-31', false],
  ['maximum special period before the window', '2019-10-31', undefined, undefined, false],
  ['stay expiring at the start of the window', '2020-01-01', false, undefined, true],
  ['possible special period reaching the window', '2019-12-31', undefined, undefined, true],
  ['renewal decided at the start of the window', '2019-12-31', true, '2020-01-01', true],
] as const)('Japan COVID re-entry uses the known stay limit (%s) for a blank concession group', (_, stayExpiry, renewalPending, renewalDecisionOn, visible) => {
  const returned = '2020-04-01';
  const draft: JapanDraft = {
    ...covidReentryDraft(),
    simulationDate: '2029-01-01',
    stayStart: returned,
    trips: [{
      departed: stayExpiry === '2019-10-31' ? '2019-10-29' : '2019-12-29',
      returned,
      departure: 'permit',
      reentryPermit: false,
      stayExpiry,
      renewalPending,
      renewalDecisionOn,
      newLandingOn: returned,
    }],
  };
  form(draft);
  for (const name of ['visaReturn', 'permitExpiredOn', 'visaAppliedOn'])
    expect(fields.has('jp-trips-0-covidReentry-' + name)).toBe(visible);
  expect(jp.validateStep(draft)).toEqual({});
  const linked = linkedResultDraft(jp, '#s=' + encodeDraft(jp, draft))?.draft;
  assert(linked);
  expect(linked.trips[0].covidReentry).toBeUndefined();
  for (const locale of ['en', 'zh-CN'] as const) {
    const result = jp.run(draft, locale);
    const path = result.columns[0].pathways.find(({ id }) => id === 'jp.pr.general')!;
    const continuity = path.checks.find(({ id }) => id === 'jp.pr.continuous-stay')!;
    expect(continuity.status).toBe(visible ? 'UNKNOWN' : 'NOT_MET');
    expect(path.timeEarliestDate).toBe(visible ? undefined : '2030-04-01');
    expect(jp.run(linked, locale)).toEqual(result);
  }
});

test.each([
  ['2026-12-01', '2020-01-01'],
  ['2027-06-01', '2020-01-01'],
] as const)('Japan COVID re-entry keeps the history step open for a spouse with enough residence on %s', (simulationDate, marriedLifeFrom) => {
  let draft: JapanDraft = {
    ...covidReentryDraft(),
    simulationDate,
    stayStart: covidConfirmation.forReturnOn,
    permanentResidence: {
      routes: [{ route: 'spouse', marriedLifeFrom }],
      evidence: {},
    },
  };
  const update = (patch: Partial<JapanDraft>) => { draft = { ...draft, ...patch }; };
  const spouse = (input: JapanDraft) => jp.run(input, 'en').columns[0].pathways.find(({ id }) => id === 'jp.pr.spouse')!;
  const statuses = (input: JapanDraft) => spouse(input).checks.slice(0, 2).map(({ id, status }) => [id, status]);
  const met = [['jp.pr.married-life', 'MET'], ['jp.pr.continuous-stay', 'MET']];
  expect(statuses(draft)).toEqual(met);
  for (const name of ['permitExpiredOn', 'visaAppliedOn', 'visaReturn'] as const) {
    form(draft, update);
    fields.get('jp-trips-0-covidReentry-' + name)!({ target: { value: covidConfirmation[name] } });
  }
  expect(jp.validateStep(draft)).toEqual({});
  expect(statuses(draft)).toEqual(met);
  expect(spouse(draft).summary).not.toContain('Enter your pre-break start date');
  const linked = linkedResultDraft(jp, '#s=' + encodeDraft(jp, draft))?.draft;
  assert(linked);
  expect(linked.trips[0].covidReentry).toEqual(covidConfirmation);
  expect(spouse(linked)).toEqual(spouse(draft));
});

test.each([
  ['pre-break start', '2017-06-01', '2023-06-01', '2023-04-30', '2027-06-01', 'UNKNOWN', undefined],
  ['return-date start', '2020-04-01', '2020-04-01', '2020-03-20', '2029-01-01', 'UNKNOWN', undefined],
  ['enough stay since return', '2020-04-01', '2020-04-01', '2020-03-20', '2030-04-01', 'MET', '2030-04-01'],
  ['late visa application', '2023-06-01', '2023-06-01', '2023-05-01', '2029-01-01', 'NOT_MET', '2033-06-01'],
] as const)(
  'Japan COVID re-entry reports an ordinary permit conflicting with the known stay expiry (%s)',
  (_, stayStart, returned, visaAppliedOn, simulationDate, expected, earliest) => {
    const departed = '2019-12-29';
    const draft = { ...covidReentryDraft(), stayStart, simulationDate };
    const covidReentry = {
      ...covidConfirmation,
      forDepartureOn: departed,
      forReturnOn: returned,
      permitExpiredOn: '2020-01-15',
      visaAppliedOn,
    };
    draft.trips[0] = {
      ...draft.trips[0],
      departed,
      returned,
      stayExpiry: '2019-12-31',
      renewalPending: false,
      covidReentry,
    };
    form(draft);
    for (const name of ['visaReturn', 'permitExpiredOn', 'visaAppliedOn'])
      expect(fields.has('jp-trips-0-covidReentry-' + name)).toBe(true);
    expect(jp.validateStep(draft)).toEqual({});
    const shared = encodeDraft(jp, draft);
    const linkedDrafts = ['#s=', '#draft='].map((prefix) => {
      const linked = linkedResultDraft(jp, prefix + shared)?.draft;
      assert(linked);
      expect(linked.trips[0].covidReentry).toEqual(covidReentry);
      return linked;
    });
    for (const locale of ['en', 'zh-CN'] as const) {
      const result = jp.run(draft, locale);
      const path = result.columns[0].pathways.find(({ id }) => id === 'jp.pr.general')!;
      const continuity = path.checks.find(({ id }) => id === 'jp.pr.continuous-stay')!;
      expect(continuity.status).toBe(expected);
      expect(path.timeEarliestDate).toBe(earliest);
      expect(path.summary).toContain(locale === 'en'
        ? 'Check your departure date and the expiry shown on the permit'
        : '请核对出境日及证件上的届满日');
      expect(path.summary).not.toContain(locale === 'en'
        ? 'Enter the missing permit expiry or visa application date'
        : '请补填缺少的许可届满日或签证申请日');
      for (const linked of linkedDrafts) expect(jp.run(linked, locale)).toEqual(result);
    }
  },
);

test.each([
  ['before the one-year limit', '2020-05-15', '2030-05-15', '2029-01-01'],
  ['after the one-year limit', '2020-12-02', '2030-12-02', undefined],
] as const)('Japan COVID re-entry with no stay expiry and a deemed-permit return %s', (_, returned, ordinaryEarliest, concessionEarliest) => {
  const departed = '2019-12-01';
  let draft: JapanDraft = {
    ...covidReentryDraft(),
    simulationDate: '2029-01-01',
    trips: [{
      departed,
      returned,
      departure: 'deemed',
      specialPermanentResident: false,
      newLandingOn: returned,
    }],
  };
  const confirmation = {
    forDepartureOn: departed,
    forReturnOn: returned,
    permitExpiredOn: '2020-02-01',
    visaAppliedOn: '2020-04-01',
    visaReturn: 'covid-valid-visa',
  } as const;
  const prefix = 'jp-trips-0-covidReentry-';
  const names = ['visaReturn', 'permitExpiredOn', 'visaAppliedOn'] as const;
  const edit = (name: (typeof names)[number], value: string) => {
    form(draft, (patch) => { draft = { ...draft, ...patch }; });
    fields.get(prefix + name)!({ target: { value } });
  };
  const check = (expected: string, earliest?: string) => {
    const page = form(draft);
    expect(page).toContain('If you went through landing procedures again on this return');
    expect(page).toContain('uses the return date as the landing date');
    expect(fields.has(prefix + 'visaReturn')).toBe(true);
    for (const name of ['permitExpiredOn', 'visaAppliedOn'])
      expect(fields.has(prefix + name)).toBe(draft.trips[0].covidReentry?.visaReturn !== 'not-both');
    expect(jp.validateStep(draft)).toEqual({});
    const link = encodeDraft(jp, draft);
    const shared = ['#s=', '#draft='].map((prefix) => {
      const linked = linkedResultDraft(jp, prefix + link)?.draft;
      assert(linked);
      expect(linked.trips[0].stayExpiry).toBeUndefined();
      expect(linked.trips[0].newLandingOn).toBe(draft.trips[0].newLandingOn);
      const answers = draft.trips[0].covidReentry;
      expect(linked.trips[0].covidReentry).toEqual(answers?.visaReturn === 'not-both'
        ? { forDepartureOn: departed, forReturnOn: returned, visaReturn: 'not-both' }
        : answers);
      return linked;
    });
    for (const locale of ['en', 'zh-CN'] as const) {
      const result = jp.run(draft, locale);
      const path = result.columns[0].pathways.find(({ id }) => id === 'jp.pr.general')!;
      const continuity = path.checks.find(({ id }) => id === 'jp.pr.continuous-stay')!;
      expect([continuity.status, path.timeEarliestDate]).toEqual([expected, earliest]);
      if (expected === 'MET')
        expect(path.checks.find(({ id }) => id === 'jp.pr.single-absence')?.status)
          .toBe(concessionEarliest ? 'MET' : 'UNKNOWN');
      expect(path.summary).not.toContain(locale === 'en'
        ? 'Check your departure date and the expiry shown on the permit'
        : '请核对出境日及证件上的届满日');
      for (const linked of shared) expect(jp.run(linked, locale)).toEqual(result);
    }
  };

  check('UNKNOWN');
  for (const name of names) edit(name, confirmation[name]);
  expect(draft.trips[0].covidReentry).toEqual(confirmation);
  check('MET', concessionEarliest);
  draft.trips[0].newLandingOn = undefined;
  check('MET', concessionEarliest);
  draft.trips[0].newLandingOn = returned;
  edit('visaReturn', 'not-both');
  expect(readStoredDraft(jp, jp.storedAnswers!.encode(draft))?.trips[0].covidReentry)
    .toEqual({ ...confirmation, visaReturn: 'not-both' });
  check('NOT_MET', ordinaryEarliest);
});

test.each([false, true])(
  'Japan PR and naturalisation use the same visa landing (recorded separately: %s)',
  (recordedLanding) => {
    const departed = '2021-11-01';
    const returned = '2022-03-15';
    const stayStart = '2015-06-01';
    const covidReentry = {
      forDepartureOn: departed,
      forReturnOn: returned,
      permitExpiredOn: '2022-01-15',
      visaAppliedOn: '2022-02-20',
      visaReturn: 'covid-valid-visa',
    } as const;
    const draft: JapanDraft = {
      ...covidReentryDraft(),
      simulationDate: '2026-12-04',
      dateOfBirth: '1990-01-01',
      stayStart,
      permanentResidence: {
        routes: [{ route: 'general', statusStart: stayStart, newStatusStart: stayStart }],
        evidence: {},
      },
      naturalisation: { routes: [{ route: 'general', homeMajorityAge: 18 }], evidence: {} },
      trips: [{
        departed,
        returned,
        departure: 'deemed',
        specialPermanentResident: false,
        newLandingOn: recordedLanding ? returned : undefined,
        covidReentry,
      }],
    };

    form(draft);
    expect(fields.has('jp-trips-0-covidReentry-visaReturn')).toBe(true);
    expect(jp.validateStep(draft)).toEqual({});
    const link = encodeDraft(jp, draft);
    const linkedDrafts = ['#s=', '#draft='].map((prefix) => {
      const linked = linkedResultDraft(jp, prefix + link)?.draft;
      assert(linked);
      expect(linked.trips[0].newLandingOn).toBe(draft.trips[0].newLandingOn);
      expect(linked.trips[0].covidReentry).toEqual(covidReentry);
      return linked;
    });

    for (const locale of ['en', 'zh-CN'] as const) {
      const result = jp.run(draft, locale);
      const paths = result.columns[0].pathways;
      const pr = paths.find(({ id }) => id === 'jp.pr.general')!;
      const nat = paths.find(({ id }) => id === 'jp.nat.general')!;
      const continuity = pr.checks.find(({ id }) => id === 'jp.pr.continuous-stay')!;
      const domicile = nat.checks.find(({ id }) => id === 'jp.nat.domicile-years')!;
      expect(continuity.status).toBe('MET');
      expect(continuity.sources.some(({ srcId }) => srcId === 'SRC-805')).toBe(true);
      expect(domicile.status).toBe('NOT_MET');
      expect(domicile.explanation).toContain(returned);
      expect(domicile.sources.some(({ srcId }) => srcId === 'SRC-805')).toBe(false);
      for (const linked of linkedDrafts) expect(jp.run(linked, locale)).toEqual(result);
    }
  },
);

function covidLandingDraft(
  departure: 'deemed' | 'permit',
  sameTripRoute = false,
): JapanDraft {
  const departed = '2021-11-01';
  const returned = '2022-03-15';
  const stayStart = '2015-06-01';
  return {
    ...covidReentryDraft(),
    step: 0,
    simulationDate: '2026-12-04',
    dateOfBirth: '1990-01-01',
    stayStart,
    permanentResidence: {
      routes: [{ route: 'general', statusStart: stayStart, newStatusStart: stayStart }],
      evidence: {},
    },
    naturalisation: { routes: [{ route: 'general', homeMajorityAge: 18 }], evidence: {} },
    trips: [{
      departed,
      returned,
      recordedReturnOn: returned,
      departure,
      ...(departure === 'permit'
        ? { reentryPermit: false }
        : { specialPermanentResident: false }),
      covidReentry: {
        forDepartureOn: departed,
        forReturnOn: returned,
        permitExpiredOn: '2022-01-15',
        visaAppliedOn: '2022-02-20',
        visaReturn: 'covid-valid-visa',
      },
    }],
    reentry: !sameTripRoute
      ? []
      : departure === 'permit'
        ? [{ route: 'ordinary', departureOn: departed, returnOn: returned }]
        : [{ route: 'deemed', departureOn: departed, returnOn: returned, alreadyDeparted: true }],
  };
}

const covidPathway = (result: ReturnType<typeof jp.run>, id: string) =>
  result.columns[0].pathways.find((path) => path.id === id);

test.each([
  ['deemed', false],
  ['permit', false],
  ['deemed', true],
  ['permit', true],
] as const)(
  'Japan removing permanent residence keeps a confirmed %s visa landing (same-trip re-entry route: %s)',
  (departure, sameTripRoute) => {
    let draft = covidLandingDraft(departure, sameTripRoute);
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const { returned, covidReentry } = draft.trips[0];
    const travel = draft.reentry.map(({ route }) => `jp.reentry.${route}`);
    const locales = ['en', 'zh-CN'] as const;
    const before = locales.map((locale) => jp.run(draft, locale));
    const domicile = covidPathway(before[0], 'jp.nat.general')!.checks.find(
      ({ id }) => id === 'jp.nat.domicile-years',
    )!;
    expect(domicile.status).toBe('NOT_MET');
    expect(domicile.explanation).toContain(returned);

    toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.permanentResidence.routes).toEqual([]);
    // The landing becomes an explicit answer; the hidden confirmation stays local.
    expect(draft.trips[0].newLandingOn).toBe(returned);
    expect(draft.trips[0].covidReentry).toEqual(covidReentry);
    const history = form({ ...draft, step: 1 });
    expect(history).toMatch(
      new RegExp(`id="jp-trips-0-newLandingOn"[^>]*value="${returned}"`),
    );
    expect(history).not.toContain('jp-trips-0-covidReentry-visaReturn');
    expect(jp.validateStep({ ...draft, step: 1 })).toEqual({});
    const link = encodeDraft(jp, draft);
    const reopened = [
      ...['#s=', '#draft='].map((prefix) => {
        const linked = linkedResultDraft(jp, prefix + link)?.draft;
        assert(linked);
        expect(linked.trips[0].newLandingOn).toBe(returned);
        expect(linked.trips[0].covidReentry).toBeUndefined();
        return linked;
      }),
      readStoredDraft(jp, jp.storedAnswers!.encode(draft))!,
    ];
    locales.forEach((locale, i) => {
      const result = jp.run(draft, locale);
      expect(covidPathway(result, 'jp.pr.general')).toBeUndefined();
      for (const id of ['jp.nat.general', ...travel])
        expect(covidPathway(result, id)).toEqual(covidPathway(before[i], id));
      for (const other of reopened) expect(jp.run(other, locale)).toEqual(result);
    });

    toggleRoute(draft, update, 'jp-route-pr-general', true);
    for (const name of ['statusStart', 'newStatusStart']) {
      form({ ...draft, step: 2 }, update);
      fields.get('jp-pr-general-' + name)!({ target: { value: draft.stayStart } });
    }
    expect(jp.validateStep(draft)).toEqual({});
    const restored = encodeDraft(jp, draft);
    locales.forEach((locale, i) => {
      expect(jp.run(draft, locale)).toEqual(before[i]);
      for (const prefix of ['#s=', '#draft=']) {
        const linked = linkedResultDraft(jp, prefix + restored)?.draft;
        assert(linked);
        expect(linked.trips[0].covidReentry).toEqual(covidReentry);
        expect(jp.run(linked, locale)).toEqual(before[i]);
      }
    });
  },
);

test.each([
  ['a confirmed visa landing', {}, {}, true],
  ['an explicit negative', { visaReturn: 'not-both' }, {}, false],
  ['an answer for another return', { forReturnOn: '2022-03-16' }, {}, false],
  ['trips kept for re-entry only', {}, { tripsForReentryOnly: true }, false],
] as const)(
  'Japan local drafts saved without permanent residence restore %s',
  (_, answers, scope, filled) => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    });
    const draft = covidLandingDraft('deemed');
    const trip = { ...draft.trips[0], covidReentry: { ...draft.trips[0].covidReentry!, ...answers } };
    const selected = { ...draft, ...scope, trips: [trip] };
    const saved = { ...selected, permanentResidence: { routes: [], evidence: {} } };
    const key = 'jp-immigration-draft-v1';
    storage.set(key, JSON.stringify(jp.storedAnswers!.encode(saved)));
    const restored = draftStorage(jp).draft;
    assert(restored);
    const landing = filled ? trip.returned : undefined;
    expect(restored.trips[0].newLandingOn).toBe(landing);
    expect(restored.trips[0].covidReentry).toEqual(trip.covidReentry);
    expect(JSON.parse(storage.get(key)!).trips[0].newLandingOn ?? undefined).toBe(landing);
    const link = encodeDraft(jp, restored);
    for (const locale of ['en', 'zh-CN'] as const) {
      const result = jp.run(restored, locale);
      expect(covidPathway(result, 'jp.nat.general')).toEqual(
        covidPathway(jp.run(selected, locale), 'jp.nat.general'),
      );
      for (const prefix of ['#s=', '#draft=']) {
        const linked = linkedResultDraft(jp, prefix + link)?.draft;
        assert(linked);
        expect(jp.run(linked, locale)).toEqual(result);
      }
    }
  },
);

const landingEdits = (['history', 'travel'] as const).flatMap((step) =>
  (['deemed', 'permit'] as const).flatMap((departure) =>
    ['', '2022-03-20'].map((value) => [step, departure, value] as const),
  ),
);

test.each(landingEdits)(
  'Japan editing a filled landing on the %s step without permanent residence drops the hidden concession answer (%s, value "%s")',
  (step, departure, value) => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, item: string) => storage.set(key, item),
    });
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const edit = (
      current: JapanDraft,
      save: (patch: Partial<JapanDraft>) => void,
    ) => {
      form({ ...current, step: step === 'history' ? 1 : 6 }, save);
      fields.get(
        step === 'history'
          ? 'jp-trips-0-newLandingOn'
          : `jp-travel-${route}-newLandingOn`,
      )!({ target: { value } });
    };
    const original = covidLandingDraft(departure, true);
    const { covidReentry } = original.trips[0];
    // While permanent residence shows the group, the answer stays with the trip.
    let shown = original;
    edit(shown, (patch) => {
      shown = { ...shown, ...patch };
    });
    expect(shown.trips[0].covidReentry).toEqual(covidReentry);

    let draft = original;
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.trips[0].newLandingOn).toBe(draft.trips[0].returned);
    edit(draft, update);
    draft = { ...draft, step: 0 };
    const landing = value || undefined;
    const answers = (record: JapanDraft) => [
      record.trips[0].newLandingOn,
      record.reentry[0].newLandingOn,
    ];
    expect(answers(draft)).toEqual(
      step === 'history' ? [landing, undefined] : [undefined, landing],
    );
    expect(draft.trips[0].covidReentry).toBeUndefined();

    // Reading the local draft keeps the edited date.
    draftStorage(jp, draft);
    const local = draftStorage(jp).draft;
    assert(local);
    expect(answers(local)).toEqual(answers(draft));
    expect(local.trips[0].covidReentry).toBeUndefined();
    const link = encodeDraft(jp, draft);
    for (const locale of ['en', 'zh-CN'] as const) {
      const result = jp.run(draft, locale);
      expect(jp.run(local, locale)).toEqual(result);
      for (const prefix of ['#s=', '#draft=']) {
        const linked = linkedResultDraft(jp, prefix + link)?.draft;
        assert(linked);
        expect(answers(linked)).toEqual(answers(draft));
        expect(jp.run(linked, locale)).toEqual(result);
      }
    }

    // Permanent residence asks the concession group again from blank.
    toggleRoute(draft, update, 'jp-route-pr-general', true);
    for (const name of ['statusStart', 'newStatusStart']) {
      form({ ...draft, step: 2 }, update);
      fields.get('jp-pr-general-' + name)!({ target: { value: draft.stayStart } });
    }
    form({ ...draft, step: 1 });
    expect(fields.has('jp-trips-0-covidReentry-visaReturn')).toBe(true);
    expect(draft.trips[0].covidReentry).toBeUndefined();
    const reselected = encodeDraft(jp, draft);
    for (const locale of ['en', 'zh-CN'] as const) {
      const result = jp.run(draft, locale);
      for (const prefix of ['#s=', '#draft=']) {
        const linked = linkedResultDraft(jp, prefix + reselected)?.draft;
        assert(linked);
        expect(jp.run(linked, locale)).toEqual(result);
      }
    }
  },
);

function stubLocalStorage() {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, item: string) => storage.set(key, item),
  });
}

// Saves the draft, reads it back and checks both share links against it.
function readBackJapanDraft(draft: JapanDraft) {
  draftStorage(jp, draft);
  const local = draftStorage(jp).draft;
  assert(local);
  const link = encodeDraft(jp, draft);
  for (const locale of ['en', 'zh-CN'] as const) {
    const result = jp.run(draft, locale);
    expect(jp.run(local, locale)).toEqual(result);
    for (const prefix of ['#s=', '#draft=']) {
      const linked = linkedResultDraft(jp, prefix + link)?.draft;
      assert(linked);
      expect(linked.trips[0].newLandingOn).toBe(local.trips[0].newLandingOn);
      expect(jp.run(linked, locale)).toEqual(result);
    }
  }
  return local;
}

test.each(['deemed', 'permit'] as const)(
  'Japan clearing a %s route landing that alone matched the history trip drops the hidden concession answer',
  (departure) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const base = covidLandingDraft(departure);
    const { departed, returned } = base.trips[0];
    // Older routes could match the trip by the landing date without a return date.
    let draft: JapanDraft = {
      ...base,
      reentry:
        route === 'ordinary'
          ? [{ route, departureOn: departed, newLandingOn: returned }]
          : [{ route, departureOn: departed, newLandingOn: returned, alreadyDeparted: true }],
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    form({ ...draft, step: 6 }, update);
    fields.get(`jp-travel-${route}-newLandingOn`)!({ target: { value: '' } });
    draft = { ...draft, step: 0 };
    expect(draft.reentry[0].newLandingOn).toBeUndefined();
    expect(draft.trips[0].covidReentry).toBeUndefined();
    const local = readBackJapanDraft(draft);
    expect(local.trips[0].newLandingOn).toBeUndefined();
    expect(local.trips[0].covidReentry).toBeUndefined();
  },
);

// Older drafts can hold the landing date both on the trip and on a route that
// matches the trip by that date alone.
const sharedLandingEdits = (['deemed', 'permit'] as const).flatMap((departure) =>
  [true, false].flatMap((keepPr) =>
    ['', '2022-03-20'].map((value) => [departure, keepPr, value] as const),
  ),
);

test.each(sharedLandingEdits)(
  'Japan editing a %s route landing that alone matched the trip edits the explicit landing on the trip too (permanent residence kept: %s, value "%s")',
  (departure, keepPr, value) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const base = covidLandingDraft(departure);
    const { departed, returned, covidReentry } = base.trips[0];
    let draft: JapanDraft = {
      ...base,
      trips: [{ ...base.trips[0], newLandingOn: returned }],
      reentry:
        route === 'ordinary'
          ? [{ route, departureOn: departed, newLandingOn: returned }]
          : [{ route, departureOn: departed, newLandingOn: returned, alreadyDeparted: true }],
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    if (!keepPr) toggleRoute(draft, update, 'jp-route-pr-general', false);
    form({ ...draft, step: 6 }, update);
    fields.get(`jp-travel-${route}-newLandingOn`)!({ target: { value } });
    draft = { ...draft, step: 0 };
    const landing = value || undefined;
    expect(draft.reentry[0].newLandingOn).toBe(landing);
    expect(draft.trips[0].newLandingOn).toBe(landing);
    // The concession answer stays only while permanent residence shows it.
    expect(draft.trips[0].covidReentry).toEqual(keepPr ? covidReentry : undefined);
    expect(form({ ...draft, step: 1 })).toMatch(
      new RegExp(`id="jp-trips-0-newLandingOn"[^>]*value="${value}"`),
    );
    const local = readBackJapanDraft(draft);
    expect(local.trips[0].newLandingOn).toBe(landing);
    expect(local.reentry[0].newLandingOn).toBe(landing);
    expect(local.trips[0].covidReentry).toEqual(draft.trips[0].covidReentry);
  },
);

test.each(['deemed', 'permit'] as const)(
  'Japan links without permanent residence fill no landing from a hidden %s concession answer',
  (departure) => {
    stubLocalStorage();
    const base = covidLandingDraft(departure);
    const { returned, covidReentry } = base.trips[0];
    const draft: JapanDraft = {
      ...base,
      permanentResidence: { routes: [], evidence: {} },
    };
    const domicile = (result: ReturnType<typeof jp.run>) =>
      covidPathway(result, 'jp.nat.general')!.checks.find(
        ({ id }) => id === 'jp.nat.domicile-years',
      )!.status;
    // A lapsed permit breaks the domicile with or without the landing date.
    const unfilled = departure === 'deemed' ? 'UNKNOWN' : 'NOT_MET';
    // Sharing drops the hidden answer; a hand-made link can still carry it.
    const shared = encodeDraft(jp, draft);
    const crafted = encodeDraft({ ...jp, activeAnswers: undefined }, draft);
    expect(linkedResultDraft(jp, '#s=' + shared)?.draft?.trips[0].covidReentry).toBeUndefined();
    for (const prefix of ['#s=', '#draft=']) {
      const normal = linkedResultDraft(jp, prefix + shared)?.draft;
      const linked = linkedResultDraft(jp, prefix + crafted)?.draft;
      assert(normal && linked);
      expect(linked.trips[0].newLandingOn).toBeUndefined();
      expect(linked).toEqual(normal);
      for (const locale of ['en', 'zh-CN'] as const) {
        const result = jp.run(linked, locale);
        expect(domicile(result)).toBe(unfilled);
        expect(result).toEqual(jp.run(normal, locale));
      }
    }
    // A local draft in the same state still fills the landing (task 196).
    localStorage.setItem(
      'jp-immigration-draft-v1',
      JSON.stringify(jp.storedAnswers!.encode(draft)),
    );
    const local = draftStorage(jp).draft;
    assert(local);
    expect(local.trips[0].newLandingOn).toBe(returned);
    expect(local.trips[0].covidReentry).toEqual(covidReentry);
    for (const locale of ['en', 'zh-CN'] as const)
      expect(domicile(jp.run(local, locale))).toBe('NOT_MET');
    readBackJapanDraft(local);
  },
);

// Permanent residence with a re-entry route for the same trip and no
// naturalisation: removing permanent residence leaves the history out.
function sameTripRouteDraft(departure: 'deemed' | 'permit'): JapanDraft {
  const base = covidLandingDraft(departure, true);
  return {
    ...base,
    naturalisation: { routes: [], evidence: {} },
    trips: [{ ...base.trips[0], stayExpiry: '2022-01-15', renewalPending: false }],
  };
}

const returnContinuity = (result: ReturnType<typeof jp.run>, id: string) =>
  covidPathway(result, id)!.checks.find(
    (check) => check.id === 'jp.reentry.return-continuity',
  )!.status;

// Saves a draft without the trip history, reads it back and checks both share
// links against it.
function readBackRouteDraft(draft: JapanDraft) {
  draftStorage(jp, draft);
  const local = draftStorage(jp).draft;
  assert(local);
  expect(local.reentry).toEqual(draft.reentry);
  const link = encodeDraft(jp, draft);
  for (const locale of ['en', 'zh-CN'] as const) {
    const result = jp.run(draft, locale);
    expect(jp.run(local, locale)).toEqual(result);
    for (const prefix of ['#s=', '#draft=']) {
      const linked = linkedResultDraft(jp, prefix + link)?.draft;
      assert(linked);
      expect(linked.trips).toEqual([]);
      expect(linked.reentry).toEqual(jp.activeAnswers!(draft).reentry);
      expect(jp.run(linked, locale)).toEqual(result);
    }
  }
  return local;
}

const historyRemovals = (['deemed', 'permit'] as const).flatMap((departure) =>
  [['pr'], ['pr', 'nat'], ['nat', 'pr']].map(
    (removed) => [departure, removed.join(', ')] as const,
  ),
);

test.each(historyRemovals)(
  'Japan removing the last residence route gives the %s same-trip route the history answers it read (removed: %s)',
  (departure, removed) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const id = `jp.reentry.${route}`;
    const base = sameTripRouteDraft(departure);
    let draft: JapanDraft = removed.includes('nat')
      ? { ...base, naturalisation: covidLandingDraft(departure).naturalisation }
      : base;
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const { returned } = draft.trips[0];
    const locales = ['en', 'zh-CN'] as const;
    const before = locales.map((locale) => covidPathway(jp.run(draft, locale), id));
    expect(returnContinuity(jp.run(draft, 'en'), id)).toBe('NOT_MET');
    for (const group of removed.split(', '))
      toggleRoute(draft, update, `jp-route-${group}-general`, false);
    expect(japanSteps(draft).map(({ step }) => step)).toEqual([0, 6]);
    // The route keeps what it read from the history as its own answers.
    expect(draft.reentry[0]).toEqual({
      ...base.reentry[0],
      stayExpiresOn: '2022-01-15',
      timelyRenewalPending: false,
      newLandingOn: returned,
      ...(departure === 'deemed' && { specialPermanentResident: false }),
    });
    locales.forEach((locale, i) =>
      expect(covidPathway(jp.run(draft, locale), id)).toEqual(before[i]),
    );
    readBackRouteDraft(draft);
  },
);

test.each(['deemed', 'permit'] as const)(
  'Japan local drafts saved with the %s history left out give the same-trip route its answers; links do not',
  (departure) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const id = `jp.reentry.${route}`;
    const selected = sameTripRouteDraft(departure);
    const { returned } = selected.trips[0];
    const locales = ['en', 'zh-CN'] as const;
    const before = locales.map((locale) => covidPathway(jp.run(selected, locale), id));
    // Saved before routes took the history answers on removal.
    const saved: JapanDraft = {
      ...selected,
      permanentResidence: { routes: [], evidence: {} },
    };
    expect(returnContinuity(jp.run(saved, 'en'), id)).toBe('UNKNOWN');
    localStorage.setItem(
      'jp-immigration-draft-v1',
      JSON.stringify(jp.storedAnswers!.encode(saved)),
    );
    const local = draftStorage(jp).draft;
    assert(local);
    expect(local.reentry[0]).toEqual({
      ...selected.reentry[0],
      stayExpiresOn: '2022-01-15',
      timelyRenewalPending: false,
      newLandingOn: returned,
      ...(departure === 'deemed' && { specialPermanentResident: false }),
    });
    locales.forEach((locale, i) =>
      expect(covidPathway(jp.run(local, locale), id)).toEqual(before[i]),
    );
    readBackRouteDraft(local);
    // A hand-made link of the saved draft still reads the route alone.
    const shared = encodeDraft(jp, saved);
    const crafted = encodeDraft({ ...jp, activeAnswers: undefined }, saved);
    for (const prefix of ['#s=', '#draft=']) {
      const normal = linkedResultDraft(jp, prefix + shared)?.draft;
      const linked = linkedResultDraft(jp, prefix + crafted)?.draft;
      assert(normal && linked);
      expect(linked).toEqual(normal);
      expect(linked.reentry).toEqual(saved.reentry);
      for (const locale of locales)
        expect(jp.run(linked, locale)).toEqual(jp.run(saved, locale));
    }
  },
);

test.each([
  ['copies no', 'contradicts', '2022-06-01', false],
  ['copies', 'agrees with', '2022-01-15', true],
] as const)(
  'Japan removing permanent residence %s history answers to an ordinary route whose permit record %s the trip',
  (_, __, expiresOn, copied) => {
    stubLocalStorage();
    const base = contradictedPermitDraft();
    const route = base.reentry[0];
    assert(route.route === 'ordinary');
    let draft: JapanDraft = {
      ...base,
      naturalisation: { routes: [], evidence: {} },
      trips: [{ ...base.trips[0], specialPermanentResident: false }],
      reentry: [{ ...route, permit: { ...route.permit!, expiresOn } }],
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const original = draft.reentry[0];
    const { returned } = draft.trips[0];
    const locales = ['en', 'zh-CN'] as const;
    const travel = (record: JapanDraft, locale: (typeof locales)[number]) =>
      covidPathway(jp.run(record, locale), 'jp.reentry.ordinary');
    const before = locales.map((locale) => travel(draft, locale));
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.reentry[0]).toEqual(
      copied
        ? { ...original, specialPermanentResident: false, newLandingOn: returned }
        : original,
    );
    expect(draft.trips[0].newLandingOn).toBe(copied ? returned : undefined);
    // Agreeing records keep the route's assessment. While they contradict,
    // the route reads only its own record, as it did before.
    if (copied)
      locales.forEach((locale, i) => expect(travel(draft, locale)).toEqual(before[i]));
    const local = readBackRouteDraft(draft);
    expect(local.trips[0].newLandingOn).toBe(draft.trips[0].newLandingOn);
  },
);

test.each(['deemed', 'permit'] as const)(
  'Japan clearing %s route answers copied from the left-out history does not copy them back',
  (departure) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    let draft = sameTripRouteDraft(departure);
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.reentry[0].stayExpiresOn).toBe('2022-01-15');
    for (const name of ['stayExpiresOn', 'newLandingOn']) {
      form({ ...draft, step: 6 }, update);
      fields.get(`jp-travel-${route}-${name}`)!({ target: { value: '' } });
    }
    draft = { ...draft, step: 0 };
    expect(draft.reentry[0].stayExpiresOn).toBeUndefined();
    expect(draft.reentry[0].newLandingOn).toBeUndefined();
    // The left-out trip takes the same edits, including the concession answer.
    expect(draft.trips[0].stayExpiry).toBeUndefined();
    expect(draft.trips[0].newLandingOn).toBeUndefined();
    expect(draft.trips[0].covidReentry).toBeUndefined();
    const local = readBackRouteDraft(draft);
    expect(local.trips).toEqual(draft.trips);
  },
);

// The what-if page moved the return into the permit's validity. The route
// still matches the trip through the original return date.
function comparedReturnDraft(
  departure: 'deemed' | 'permit',
  entered: boolean,
): JapanDraft {
  const base = sameTripRouteDraft(departure);
  const { departed, returned } = base.trips[0];
  const compared = {
    departureOn: departed,
    returnOn: '2022-01-10',
    comparisonHistoryReturnOn: returned,
  };
  // A landing entered on the trip replaces the concession answer.
  const trip = { ...base.trips[0], newLandingOn: returned };
  delete trip.covidReentry;
  return {
    ...base,
    trips: entered ? [trip] : base.trips,
    reentry:
      departure === 'permit'
        ? [{
            route: 'ordinary',
            ...compared,
            lawfulStatus: true,
            passportOrApprovedAlternative: true,
            residentCardOrCertificate: true,
            permitVoided: false,
            visits: 'multiple',
            permit: { effectiveOn: '2021-10-01', expiresOn: '2022-01-15', extensionApproved: false },
          }]
        : [{
            route: 'deemed',
            ...compared,
            alreadyDeparted: true,
            lawfulStatus: true,
            originalStayMonths: 36,
            temporaryVisitor: false,
            passportValid: true,
            residentCardOrCertificate: true,
            formalPermitRequired: false,
            permitVoided: false,
            declaredIntentAtDeparture: true,
            declarationForDepartureOn: departed,
          }],
  };
}

const comparedRemovals = (['deemed', 'permit'] as const).flatMap((departure) =>
  (['inferred', 'entered'] as const).map((landing) => [departure, landing] as const),
);

test.each(comparedRemovals)(
  'Japan removing permanent residence keeps the %s compared return assessment (trip landing %s)',
  (departure, landing) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const id = `jp.reentry.${route}`;
    const entered = landing === 'entered';
    let draft = comparedReturnDraft(departure, entered);
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const { returned } = draft.trips[0];
    const locales = ['en', 'zh-CN'] as const;
    const before = locales.map((locale) => covidPathway(jp.run(draft, locale), id));
    expect(returnContinuity(jp.run(draft, 'en'), id)).toBe(entered ? 'UNKNOWN' : 'MET');
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    // The concession landing belongs to the actual return, not the compared
    // one; a landing entered on the trip was shared with the route before.
    expect(draft.reentry[0].newLandingOn).toBe(entered ? returned : undefined);
    expect(draft.reentry[0].stayExpiresOn).toBe('2022-01-15');
    locales.forEach((locale, i) =>
      expect(covidPathway(jp.run(draft, locale), id)).toEqual(before[i]),
    );
    const local = readBackRouteDraft(draft);
    expect(local.reentry[0].newLandingOn).toBe(draft.reentry[0].newLandingOn);
  },
);

test.each(['deemed', 'permit'] as const)(
  'Japan removing permanent residence, then naturalisation, keeps the %s compared return assessment',
  (departure) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const id = `jp.reentry.${route}`;
    let draft: JapanDraft = {
      ...comparedReturnDraft(departure, false),
      naturalisation: covidLandingDraft(departure).naturalisation,
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const { returned, covidReentry } = draft.trips[0];
    const locales = ['en', 'zh-CN'] as const;
    const before = locales.map((locale) => covidPathway(jp.run(draft, locale), id));
    expect(returnContinuity(jp.run(draft, 'en'), id)).toBe('MET');
    const unchanged = () =>
      locales.forEach((locale, i) =>
        expect(covidPathway(jp.run(draft, locale), id)).toEqual(before[i]),
      );

    // Naturalisation reads the landing written to the trip; the compared
    // return still does not take it.
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.trips[0].newLandingOn).toBe(returned);
    expect(draft.reentry[0].newLandingOn).toBeUndefined();
    unchanged();
    const local = readBackJapanDraft(draft);
    expect(local.trips[0].covidReentry).toEqual(covidReentry);
    // The link carries the hidden answer that keeps the landing back.
    const link = encodeDraft(jp, draft);
    for (const prefix of ['#s=', '#draft=']) {
      const linked = linkedResultDraft(jp, prefix + link)?.draft;
      assert(linked);
      expect(linked.trips[0].covidReentry).toEqual(covidReentry);
    }

    toggleRoute(draft, update, 'jp-route-nat-general', false);
    expect(draft.reentry[0].newLandingOn).toBeUndefined();
    expect(draft.reentry[0].stayExpiresOn).toBe('2022-01-15');
    unchanged();
    readBackRouteDraft(draft);
  },
);

const sharedRouteLandings = (['deemed', 'permit'] as const).flatMap((departure) =>
  ['', '2022-03-20'].map((value) => [departure, value] as const),
);

test.each(sharedRouteLandings)(
  'Japan editing a %s route landing that alone matched the trip edits the same landing on the other route (value "%s")',
  (departure, value) => {
    stubLocalStorage();
    const base = covidLandingDraft(departure);
    const { departed, returned } = base.trips[0];
    // Older drafts: the edited route has only the landing, the other route
    // also records the return.
    const ordinary = { route: 'ordinary', departureOn: departed } as const;
    const deemed = { route: 'deemed', departureOn: departed, alreadyDeparted: true } as const;
    const dated = { returnOn: returned, newLandingOn: returned };
    let draft: JapanDraft = {
      ...base,
      trips: [{ ...base.trips[0], newLandingOn: returned }],
      reentry:
        departure === 'permit'
          ? [{ ...ordinary, newLandingOn: returned }, { ...deemed, ...dated }]
          : [{ ...deemed, newLandingOn: returned }, { ...ordinary, ...dated }],
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    form({ ...draft, step: 6 }, update);
    fields.get(`jp-travel-${draft.reentry[0].route}-newLandingOn`)!({ target: { value } });
    draft = { ...draft, step: 0 };
    const landing = value || undefined;
    const landings = (record: JapanDraft) => [
      record.trips[0].newLandingOn,
      ...record.reentry.map((route) => route.newLandingOn),
    ];
    expect(landings(draft)).toEqual([landing, landing, landing]);
    expect(draft.reentry[1].returnOn).toBe(returned);
    const local = readBackJapanDraft(draft);
    expect(landings(local)).toEqual(landings(draft));
  },
);

test.each(['deemed', 'permit'] as const)(
  'Japan removing permanent residence fills no landing while the %s trip records disagree',
  (departure) => {
    stubLocalStorage();
    const base = covidLandingDraft(departure, true);
    // The history and the re-entry route give different expiry dates for the stay.
    let draft: JapanDraft = {
      ...base,
      trips: [{ ...base.trips[0], stayExpiry: '2022-01-15' }],
      reentry: [{ ...base.reentry[0], stayExpiresOn: '2022-01-16' }],
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const locales = ['en', 'zh-CN'] as const;
    const before = locales.map((locale) =>
      covidPathway(jp.run(draft, locale), 'jp.nat.general'),
    );
    expect(
      before[0]!.checks.find(({ id }) => id === 'jp.nat.domicile-years')!.status,
    ).toBe('UNKNOWN');
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    // The assessment infers no landing from disagreeing records, nor does the form.
    expect(draft.trips[0].newLandingOn).toBeUndefined();
    expect(draft.trips[0].covidReentry).toEqual(base.trips[0].covidReentry);
    locales.forEach((locale, i) =>
      expect(covidPathway(jp.run(draft, locale), 'jp.nat.general')).toEqual(before[i]),
    );
    const local = readBackJapanDraft(draft);
    expect(local.trips[0].newLandingOn).toBeUndefined();
  },
);

// The trip says the permit lapsed, while the ordinary permit record shows it
// valid on return. The engine finds this only from the route's record.
function contradictedPermitDraft(): JapanDraft {
  const base = covidLandingDraft('permit');
  const { departed, returned } = base.trips[0];
  return {
    ...base,
    reentry: [{
      route: 'ordinary',
      departureOn: departed,
      returnOn: returned,
      stayIndefinite: true,
      visits: 'multiple',
      permitVoided: false,
      permit: { effectiveOn: '2021-10-01', expiresOn: '2022-06-01', extensionApproved: false },
    }],
  };
}

test('Japan removing permanent residence fills no landing while the ordinary permit record contradicts the trip', () => {
  stubLocalStorage();
  let draft = contradictedPermitDraft();
  const update = (patch: Partial<JapanDraft>) => {
    draft = { ...draft, ...patch };
  };
  const locales = ['en', 'zh-CN'] as const;
  const ids = ['jp.nat.general', 'jp.reentry.ordinary'];
  const before = locales.map((locale) => jp.run(draft, locale));
  const notices = ['Check both records', '请核对两处记录'];
  locales.forEach((locale, i) => {
    const returned = covidPathway(before[i], 'jp.reentry.ordinary')!.checks.find(
      ({ id }) => id === 'jp.reentry.return-continuity',
    )!;
    expect(returned.status).toBe('UNKNOWN');
    expect(returned.explanation).toContain(notices[i]);
  });
  toggleRoute(draft, update, 'jp-route-pr-general', false);
  expect(draft.trips[0].newLandingOn).toBeUndefined();
  expect(draft.trips[0].covidReentry).toEqual(contradictedPermitDraft().trips[0].covidReentry);
  locales.forEach((locale, i) => {
    const result = jp.run(draft, locale);
    for (const id of ids) expect(covidPathway(result, id)).toEqual(covidPathway(before[i], id));
  });
  const local = readBackJapanDraft(draft);
  expect(local.trips[0].newLandingOn).toBeUndefined();
});

// The trip keeps an older concession answer next to an entered landing and
// leaves the stay expiry blank. The compared route's expiry shows the permit
// did not lapse within the concession window: a deemed permit still valid on
// return, or an ordinary permit ending with a stay before the window.
function sharedExpiryDraft(departure: 'deemed' | 'permit'): JapanDraft {
  const base = covidLandingDraft(departure);
  if (departure === 'deemed')
    return {
      ...base,
      trips: [{ ...base.trips[0], newLandingOn: base.trips[0].returned }],
      reentry: [{
        ...comparedReturnDraft('deemed', false).reentry[0],
        stayExpiresOn: '2022-06-01',
      }],
    };
  const departed = '2019-06-01';
  const returned = '2021-03-15';
  const compared = comparedReturnDraft('permit', false).reentry[0];
  assert(compared.route === 'ordinary');
  return {
    ...base,
    trips: [{
      ...base.trips[0],
      departed,
      returned,
      recordedReturnOn: returned,
      newLandingOn: returned,
      covidReentry: {
        forDepartureOn: departed,
        forReturnOn: returned,
        permitExpiredOn: '2019-11-30',
        visaAppliedOn: '2021-02-01',
        visaReturn: 'covid-valid-visa',
      },
    }],
    reentry: [{
      ...compared,
      departureOn: departed,
      returnOn: '2019-11-20',
      comparisonHistoryReturnOn: returned,
      stayExpiresOn: '2019-12-01',
      timelyRenewalPending: false,
      permit: { effectiveOn: '2019-05-01', expiresOn: '2019-11-30', extensionApproved: false },
    }],
  };
}

test.each(['deemed', 'permit'] as const)(
  'Japan reads the %s trip with its compared route answers before keeping the entered landing back',
  (departure) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const id = `jp.reentry.${route}`;
    let draft = sharedExpiryDraft(departure);
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const { returned } = draft.trips[0];
    const locales = ['en', 'zh-CN'] as const;
    const before = locales.map((locale) => covidPathway(jp.run(draft, locale), id));
    // The compared route takes the entered landing as it would on any trip.
    expect(returnContinuity(jp.run(draft, 'en'), id)).toBe('UNKNOWN');
    expect(form({ ...draft, step: 6 })).toMatch(
      new RegExp(`id="jp-travel-${route}-newLandingOn"[^>]*value="${returned}"`),
    );
    readBackJapanDraft(draft);
    const unchanged = () =>
      locales.forEach((locale, i) =>
        expect(covidPathway(jp.run(draft, locale), id)).toEqual(before[i]),
      );

    toggleRoute(draft, update, 'jp-route-pr-general', false);
    unchanged();
    readBackJapanDraft(draft);
    // Without permanent residence, links leave out the answer that no longer applies.
    const link = encodeDraft(jp, draft);
    for (const prefix of ['#s=', '#draft=']) {
      const linked = linkedResultDraft(jp, prefix + link)?.draft;
      assert(linked);
      expect(linked.trips[0].covidReentry).toBeUndefined();
    }

    toggleRoute(draft, update, 'jp-route-nat-general', false);
    expect(draft.reentry[0].newLandingOn).toBe(returned);
    unchanged();
    readBackRouteDraft(draft);
  },
);

// The comparison moved the return away and back to the actual return, so the
// route still records it as an assumed return. The stay expiry is blank.
function returnedComparisonDraft(departure: 'deemed' | 'permit'): JapanDraft {
  const base = covidLandingDraft(departure);
  return {
    ...base,
    reentry: [{
      ...comparedReturnDraft(departure, false).reentry[0],
      returnOn: base.trips[0].returned,
    }],
  };
}

const returnedComparisons = (['deemed', 'permit'] as const).flatMap((departure) =>
  [['pr'], ['pr', 'nat']].map((removed) => [departure, removed.join(', ')] as const),
);

test.each(returnedComparisons)(
  'Japan removing residence leaves the concession landing off a %s comparison changed back to the actual return (removed: %s)',
  (departure, removed) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const id = `jp.reentry.${route}`;
    const base = returnedComparisonDraft(departure);
    let draft: JapanDraft = removed.includes('nat')
      ? base
      : { ...base, naturalisation: { routes: [], evidence: {} } };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const { returned } = draft.trips[0];
    const locales = ['en', 'zh-CN'] as const;
    const before = locales.map((locale) => covidPathway(jp.run(draft, locale), id));
    expect(returnContinuity(jp.run(draft, 'en'), id)).toBe(
      departure === 'deemed' ? 'UNKNOWN' : 'NOT_MET',
    );
    for (const group of removed.split(', ')) {
      toggleRoute(draft, update, `jp-route-${group}-general`, false);
      // As in the assessment, only the actual return takes the landing.
      expect(draft.trips[0].newLandingOn).toBe(returned);
      expect(draft.reentry[0].newLandingOn).toBeUndefined();
      expect(form({ ...draft, step: 6 })).toMatch(
        new RegExp(`id="jp-travel-${route}-newLandingOn"[^>]*value=""`),
      );
      locales.forEach((locale, i) =>
        expect(covidPathway(jp.run(draft, locale), id)).toEqual(before[i]),
      );
      if (draft.naturalisation.routes.length) readBackJapanDraft(draft);
      else readBackRouteDraft(draft);
    }
  },
);

// The route used for the trip records the landing; the other route compares
// an earlier return. The trip itself leaves the landing blank.
function siblingLandingDraft(departure: 'deemed' | 'permit'): JapanDraft {
  const base = covidLandingDraft(departure);
  const { departed, returned } = base.trips[0];
  if (departure === 'deemed')
    return {
      ...base,
      reentry: [
        { route: 'deemed', departureOn: departed, returnOn: returned, newLandingOn: returned, alreadyDeparted: true },
        comparedReturnDraft('permit', false).reentry[0],
      ],
    };
  const compared = comparedReturnDraft('deemed', false).reentry[0];
  assert(compared.route === 'deemed');
  return {
    ...base,
    reentry: [
      { route: 'ordinary', departureOn: departed, returnOn: returned, newLandingOn: returned },
      // The deemed route records that it was not used at departure.
      { ...compared, declaredIntentAtDeparture: false },
    ],
  };
}

test.each(['deemed', 'permit'] as const)(
  'Japan shows the %s trip’s compared route the landing the assessment reads after removing permanent residence',
  (departure) => {
    stubLocalStorage();
    let draft = siblingLandingDraft(departure);
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const compared = draft.reentry[1].route;
    const id = `jp.reentry.${compared}`;
    const locales = ['en', 'zh-CN'] as const;
    const before = locales.map((locale) => covidPathway(jp.run(draft, locale), id));
    const shown = () =>
      form({ ...draft, step: 6 }).match(
        new RegExp(`id="jp-travel-${compared}-newLandingOn"[^>]*value="([^"]*)"`),
      )?.[1];
    // The landing entered on the other route equals the concession's, so the
    // compared return does not take it.
    expect(shown()).toBe('');
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.trips[0].newLandingOn).toBeUndefined();
    expect(shown()).toBe('');
    expect(jp.validateStep({ ...draft, step: 6 })).toEqual({});
    locales.forEach((locale, i) =>
      expect(covidPathway(jp.run(draft, locale), id)).toEqual(before[i]),
    );
    readBackJapanDraft(draft);
  },
);

// The answers the left-out history gives a same-trip route (sameTripRouteDraft).
function historyAnswers(departure: 'deemed' | 'permit') {
  return {
    stayExpiresOn: '2022-01-15',
    timelyRenewalPending: false,
    newLandingOn: '2022-03-15',
    ...(departure === 'deemed' && { specialPermanentResident: false }),
  };
}

const hiddenHistoryEdits = (['deemed', 'permit'] as const).flatMap((departure) =>
  (
    [
      'correcting the answer that disagreed',
      'moving the departure away and back',
      'selecting another route for the trip',
    ] as const
  ).map((edit) => [departure, edit] as const),
);

test.each(hiddenHistoryEdits)(
  'Japan gives a %s route the left-out history answers at once after %s',
  (departure, edit) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const other = route === 'deemed' ? 'ordinary' : 'deemed';
    const base = sameTripRouteDraft(departure);
    const { departed, returned } = base.trips[0];
    let draft: JapanDraft =
      edit === 'correcting the answer that disagreed'
        ? { ...base, reentry: [{ ...base.reentry[0], stayExpiresOn: '2022-01-16' }] }
        : base;
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const set = (name: string, value: string, travel: string = route) => {
      form({ ...draft, step: 6 }, update);
      fields.get(`jp-travel-${travel}-${name}`)!({ target: { value } });
    };
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    let filled = route;
    if (edit === 'correcting the answer that disagreed') {
      // Disagreeing records share nothing until the route is corrected.
      expect(draft.reentry[0].timelyRenewalPending).toBeUndefined();
      set('stayExpiresOn', '2022-01-15');
    } else if (edit === 'moving the departure away and back') {
      set('departureOn', '2021-11-02');
      expect(draft.reentry[0].timelyRenewalPending).toBeUndefined();
      set('departureOn', departed);
    } else {
      toggleRoute(draft, update, `jp-route-travel-${other}`, true);
      set('departureOn', departed, other);
      set('returnOn', returned, other);
      filled = other;
    }
    draft = { ...draft, step: 0 };
    // The form already holds what reading the local draft back gives.
    expect(draft.reentry.find((r) => r.route === filled)).toMatchObject(
      historyAnswers(departure),
    );
    readBackRouteDraft(draft);
  },
);

test.each(['deemed', 'permit'] as const)(
  'Japan writes the %s visa landing at once after correcting the record that held it back without permanent residence',
  (departure) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const base = covidLandingDraft(departure, true);
    let draft: JapanDraft = {
      ...base,
      trips: [{ ...base.trips[0], stayExpiry: '2022-01-15' }],
      reentry: [{ ...base.reentry[0], stayExpiresOn: '2022-01-16' }],
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.trips[0].newLandingOn).toBeUndefined();
    form({ ...draft, step: 6 }, update);
    fields.get(`jp-travel-${route}-stayExpiresOn`)!({ target: { value: '2022-01-15' } });
    draft = { ...draft, step: 0 };
    // Naturalisation still reads the trip, which takes the landing now.
    expect(draft.trips[0].newLandingOn).toBe(draft.trips[0].returned);
    const local = readBackJapanDraft(draft);
    expect(local.trips).toEqual(draft.trips);
  },
);

const hiddenSharedEdits = (['deemed', 'permit'] as const).flatMap((departure) =>
  (
    [
      ['stayExpiresOn', '2022-01-20', '2022-01-20', 'stayExpiry'],
      ['stayExpiresOn', '', undefined, 'stayExpiry'],
      ['timelyRenewalPending', 'yes', true, 'renewalPending'],
    ] as const
  ).map((edit) => [departure, ...edit] as const),
);

test.each(hiddenSharedEdits)(
  'Japan editing a shared answer on one %s route while the history is left out edits the other route too (%s "%s")',
  (departure, name, value, answer, history) => {
    stubLocalStorage();
    const route = departure === 'permit' ? 'ordinary' : 'deemed';
    const other = route === 'deemed' ? 'ordinary' : 'deemed';
    const base = sameTripRouteDraft(departure);
    const { departed, returned } = base.trips[0];
    let draft: JapanDraft = {
      ...base,
      reentry: [
        base.reentry[0],
        other === 'deemed'
          ? { route: other, departureOn: departed, returnOn: returned, alreadyDeparted: true }
          : { route: other, departureOn: departed, returnOn: returned },
      ],
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.reentry[1]).toMatchObject(historyAnswers(departure));
    form({ ...draft, step: 6 }, update);
    fields.get(`jp-travel-${route}-${name}`)!({ target: { value } });
    draft = { ...draft, step: 0 };
    // Both records for the trip held the same answer before the edit.
    expect(draft.reentry.map((r) => r[name])).toEqual([answer, answer]);
    // The left-out trip drops the replaced answer, so it is not copied back.
    expect(draft.trips[0][history]).toBeUndefined();
    readBackRouteDraft(draft);
  },
);

// The what-if page moves the return of the route used for the trip once.
function compareReturn(draft: JapanDraft, on: string) {
  const route = draft.reentry[0].route;
  return jp.whatif.apply(draft, {
    ...jp.whatif.initial(draft),
    returns: { [route]: on },
  });
}

const actualLandings = (['deemed', 'permit'] as const).flatMap((departure) =>
  (['entered with permanent residence', 'written on removing permanent residence'] as const).map(
    (landing) => [departure, landing] as const,
  ),
);

test.each(actualLandings)(
  'Japan naturalisation keeps the actual %s landing when the comparison moves the return (landing %s)',
  (departure, landing) => {
    stubLocalStorage();
    let draft = covidLandingDraft(departure, true);
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const { returned } = draft.trips[0];
    if (landing === 'entered with permanent residence')
      draft = { ...draft, trips: [{ ...draft.trips[0], newLandingOn: returned }] };
    else toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.trips[0].newLandingOn).toBe(returned);
    const locales = ['en', 'zh-CN'] as const;
    const residence = (record: JapanDraft, locale: (typeof locales)[number]) =>
      covidPathway(jp.run(record, locale), 'jp.nat.general');
    const before = locales.map((locale) => residence(draft, locale));
    expect(
      before[0]!.checks.find(({ id }) => id === 'jp.nat.domicile-years')!.status,
    ).toBe('NOT_MET');
    // The compared return does not take the landing; the trip still reads it.
    const compared = compareReturn(draft, '2022-01-10');
    expect(compared.reentry[0].newLandingOn).toBeUndefined();
    locales.forEach((locale, i) =>
      expect(residence(compared, locale)).toEqual(before[i]),
    );
    readBackJapanDraft(compared);
  },
);

test.each(['deemed', 'permit'] as const)(
  'Japan permanent residence keeps the actual %s landing after a late visa application when the comparison moves the return',
  (departure) => {
    stubLocalStorage();
    const base = covidReentryDraft();
    const { departed, returned } = base.trips[0];
    // A visa applied for after the deadline rules the concession out.
    const draft: JapanDraft = {
      ...base,
      step: 0,
      trips: [{
        departed,
        returned,
        departure,
        ...(departure === 'permit'
          ? { reentryPermit: false }
          : { specialPermanentResident: false }),
        newLandingOn: returned,
        covidReentry: { ...covidConfirmation, visaAppliedOn: '2023-05-01' },
      }],
      reentry: [
        departure === 'permit'
          ? { route: 'ordinary', departureOn: departed, returnOn: returned }
          : { route: 'deemed', departureOn: departed, returnOn: returned, alreadyDeparted: true },
      ],
    };
    const locales = ['en', 'zh-CN'] as const;
    const residence = (record: JapanDraft, locale: (typeof locales)[number]) =>
      covidPathway(jp.run(record, locale), 'jp.pr.general');
    const before = locales.map((locale) => residence(draft, locale));
    expect(covidPrCheck(draft)).toBe('NOT_MET');
    const compared = compareReturn(draft, '2023-04-01');
    expect(compared.reentry[0].newLandingOn).toBeUndefined();
    locales.forEach((locale, i) =>
      expect(residence(compared, locale)).toEqual(before[i]),
    );
    readBackJapanDraft(compared);
  },
);

test.each(['deemed', 'permit'] as const)(
  'Japan clears the simulation date and reads such a local draft with the %s history left out without failing',
  (departure) => {
    stubLocalStorage();
    const base = sameTripRouteDraft(departure);
    // A counter filing day for the ordinary route depends on the simulation date.
    let draft: JapanDraft = {
      ...base,
      reentry: base.reentry.map((route) =>
        route.route === 'ordinary' ? { ...route, channel: 'counter' } : route,
      ),
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    const filled = draft.reentry;
    form({ ...draft, step: 0 }, update);
    fields.get('jp-simulationDate')!({ target: { value: '' } });
    expect(draft.simulationDate).toBe('');
    // Without an assessment day nothing is compared or filled.
    expect(draft.reentry).toEqual(filled);
    localStorage.setItem(
      'jp-immigration-draft-v1',
      JSON.stringify(jp.storedAnswers!.encode(draft)),
    );
    const local = draftStorage(jp).draft;
    assert(local);
    expect(local.simulationDate).toBe('');
    expect(local.reentry).toEqual(draft.reentry);
  },
);

// An older deemed comparison left its departure and declaration unanswered
// and kept no return of its own; only the trip records the return.
function unconfirmedComparisonDraft(departure: 'deemed' | 'permit'): JapanDraft {
  const base = sameTripRouteDraft(departure);
  const compared = comparedReturnDraft('deemed', false).reentry[0];
  assert(compared.route === 'deemed');
  const route = { ...compared, alreadyDeparted: null };
  delete route.declaredIntentAtDeparture;
  delete route.declarationForDepartureOn;
  return {
    ...base,
    naturalisation: covidLandingDraft(departure).naturalisation,
    reentry: [route],
  };
}

test.each(['deemed', 'permit'] as const)(
  'Japan removing every residence route keeps the inferred landing off an unconfirmed deemed comparison of the %s trip',
  (departure) => {
    stubLocalStorage();
    let draft = unconfirmedComparisonDraft(departure);
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const { returned } = draft.trips[0];
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.trips[0].newLandingOn).toBe(returned);
    toggleRoute(draft, update, 'jp-route-nat-general', false);
    // The trip's own dates show the return, as when the answers are shared.
    expect(draft.reentry[0].newLandingOn).toBeUndefined();
    expect(draft.reentry[0].stayExpiresOn).toBe('2022-01-15');
    readBackRouteDraft(draft);
  },
);

test.each(['deemed', 'permit'] as const)(
  'Japan links without permanent residence leave out the %s concession answer when the trip records disagree about the landing',
  (departure) => {
    stubLocalStorage();
    const base = siblingLandingDraft(departure);
    const { returned } = base.trips[0];
    // The trip has the concession's landing; the route used gives another day.
    const draft: JapanDraft = {
      ...base,
      permanentResidence: { routes: [], evidence: {} },
      trips: [{ ...base.trips[0], newLandingOn: returned }],
      reentry: [{ ...base.reentry[0], newLandingOn: '2022-03-20' }, base.reentry[1]],
    };
    const link = encodeDraft(jp, draft);
    for (const prefix of ['#s=', '#draft=']) {
      const linked = linkedResultDraft(jp, prefix + link)?.draft;
      assert(linked);
      expect(linked.trips[0].covidReentry).toBeUndefined();
    }
    // Disagreeing landings are not shared, so the answer changes no result.
    const without = { ...draft, trips: [{ ...draft.trips[0], covidReentry: undefined }] };
    for (const locale of ['en', 'zh-CN'] as const)
      expect(jp.run(draft, locale)).toEqual(jp.run(without, locale));
    readBackJapanDraft(draft);
  },
);

// A landing entered on the trip without the concession reaches both routes
// once the history is left out.
function enteredLandingDraft(departure: 'deemed' | 'permit'): JapanDraft {
  const base = comparedReturnDraft(departure, true);
  const other = comparedReturnDraft(departure === 'permit' ? 'deemed' : 'permit', true).reentry[0];
  return {
    ...base,
    reentry: [
      sameTripRouteDraft(departure).reentry[0],
      other.route === 'deemed' ? { ...other, declaredIntentAtDeparture: false } : other,
    ],
  };
}

test.each(['deemed', 'permit'] as const)(
  'Japan editing the landing on a %s trip comparison while the history is left out drops it from the trip',
  (departure) => {
    stubLocalStorage();
    let draft = enteredLandingDraft(departure);
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    const { returned } = draft.trips[0];
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    expect(draft.reentry.map((route) => route.newLandingOn)).toEqual([returned, returned]);
    form({ ...draft, step: 6 }, update);
    fields.get(`jp-travel-${draft.reentry[1].route}-newLandingOn`)!({
      target: { value: '2022-03-20' },
    });
    draft = { ...draft, step: 0 };
    // The routes that held the date take the edit; the left-out trip drops
    // the replaced answer instead of taking a date other than its return.
    expect(draft.reentry.map((route) => route.newLandingOn)).toEqual(['2022-03-20', '2022-03-20']);
    expect(draft.trips[0].newLandingOn).toBeUndefined();
    readBackRouteDraft(draft);
  },
);

test.each(['deemed', 'permit'] as const)(
  'Japan links without permanent residence leave out the %s concession answer when the compared route records the landing itself',
  (departure) => {
    stubLocalStorage();
    const base = comparedReturnDraft(departure, false);
    const { returned } = base.trips[0];
    // With permanent residence the landing was entered on the compared route.
    let draft: JapanDraft = {
      ...base,
      naturalisation: covidLandingDraft(departure).naturalisation,
      reentry: [{ ...base.reentry[0], newLandingOn: returned }],
    };
    const update = (patch: Partial<JapanDraft>) => {
      draft = { ...draft, ...patch };
    };
    toggleRoute(draft, update, 'jp-route-pr-general', false);
    // The route already reads that day, so nothing is kept back from it.
    const link = encodeDraft(jp, draft);
    for (const prefix of ['#s=', '#draft=']) {
      const linked = linkedResultDraft(jp, prefix + link)?.draft;
      assert(linked);
      expect(linked.trips[0].covidReentry).toBeUndefined();
    }
    const without = { ...draft, trips: [{ ...draft.trips[0], covidReentry: undefined }] };
    for (const locale of ['en', 'zh-CN'] as const)
      expect(jp.run(draft, locale)).toEqual(jp.run(without, locale));
    readBackJapanDraft(draft);
  },
);

test('Japan COVID re-entry leaves SRC-805 off a short return on the original permit', () => {
  const departed = '2020-03-01';
  const returned = '2020-06-01';
  let draft: JapanDraft = {
    ...covidReentryDraft(),
    simulationDate: '2026-12-04',
    trips: [{ departed, returned, departure: 'deemed', specialPermanentResident: false }],
  };
  const prefix = 'jp-trips-0-covidReentry-';
  const edit = (name: string, value: string) => {
    form(draft, (patch) => {
      draft = { ...draft, ...patch };
    });
    fields.get(prefix + name)!({ target: { value } });
  };
  const check = (cited: boolean) => {
    for (const locale of ['en', 'zh-CN'] as const) {
      expect(form(draft, undefined, undefined, locale)).toContain(
        t('jp.form.covidReentryHint', locale),
      );
      expect(fields.has(prefix + 'visaReturn')).toBe(true);
    }
    expect(jp.validateStep(draft)).toEqual({});
    const link = encodeDraft(jp, draft);
    for (const locale of ['en', 'zh-CN'] as const) {
      const result = jp.run(draft, locale);
      const path = covidPathway(result, 'jp.pr.general')!;
      const continuity = path.checks.find(({ id }) => id === 'jp.pr.continuous-stay')!;
      // The status and earliest date are those of the trip without the concession group.
      expect([continuity.status, path.timeEarliestDate]).toEqual(['NOT_MET', '2027-06-01']);
      expect(continuity.sources.some(({ srcId }) => srcId === 'SRC-805')).toBe(cited);
      expect((path.summary ?? '').includes('SRC-805')).toBe(cited);
      for (const share of ['#s=', '#draft=']) {
        const linked = linkedResultDraft(jp, share + link)?.draft;
        assert(linked);
        expect(jp.run(linked, locale)).toEqual(result);
      }
    }
  };

  check(false);
  edit('permitExpiredOn', '2020-04-01');
  edit('visaAppliedOn', '2020-05-01');
  check(false);
  // A confirmed visa landing would restart the stay without the concession.
  edit('visaReturn', 'covid-valid-visa');
  check(true);
});

const covidPermitCases = [
  ['ordinary: missing renewal decision', 'permit', '2020-01-15', '2019-12-31', true, undefined],
  ['ordinary: missing permit expiry', 'permit', undefined, '2019-12-31', true, '2020-01-15'],
  ['ordinary: conflicting permit expiry', 'permit', '2020-01-15', '2019-12-31', false, undefined],
  ['ordinary: verified permit expiry', 'permit', '2020-01-15', '2019-12-31', true, '2020-01-15'],
  ['deemed: missing permit expiry', 'deemed', undefined, undefined, undefined, undefined],
  ['deemed: conflicting permit expiry', 'deemed', '2020-12-30', undefined, undefined, undefined],
  ['deemed: verified permit expiry', 'deemed', '2020-01-15', undefined, undefined, undefined],
] as const;
const covidPermitAndLandingCases = covidPermitCases.flatMap((permitCase) =>
  (permitCase[1] === 'deemed' ? [true, false] : [false]).map((recordedLanding) =>
    [permitCase, recordedLanding] as const,
  ),
);
const covidVisaCases = [
  ['missing visa application date', undefined, '2020-04-01', '2030-04-01'],
  ['timely visa application', '2020-03-20', '2020-04-01', '2030-04-01'],
  ['late visa application', '2023-05-01', '2023-06-01', '2033-06-01'],
] as const;

describe.each(['pre-break start', 'return-date start'] as const)('Japan COVID re-entry with %s', (start) => {
  describe.each(covidPermitAndLandingCases)('%s and recorded landing: %s', ([permitCase, departure, permitExpiredOn, stayExpiry, renewalPending, renewalDecisionOn], recordedLanding) => {
    describe.each(covidVisaCases)('%s', (_, visaAppliedOn, returned, ordinaryEarliest) => {
      test.each([false, true])('with enough residence since return: %s', (enough) => {
        const departed = '2019-12-29';
        const simulationDate = enough ? ordinaryEarliest : '2029-01-01';
        const stayStart = start === 'pre-break start' ? '2017-06-01' : returned;
        const covidReentry = {
          forDepartureOn: departed,
          forReturnOn: returned,
          visaReturn: 'covid-valid-visa',
          permitExpiredOn,
          visaAppliedOn,
        } as const;
        const draft: JapanDraft = {
          ...covidReentryDraft(),
          stayStart,
          simulationDate,
          trips: [{
            departed,
            returned,
            departure,
            reentryPermit: departure === 'permit' ? false : undefined,
            specialPermanentResident: departure === 'deemed' ? false : undefined,
            newLandingOn: recordedLanding ? returned : undefined,
            stayExpiry,
            renewalPending,
            renewalDecisionOn,
            covidReentry,
          }],
        };
        const late = visaAppliedOn === '2023-05-01';
        const qualifiesWithKnownStart =
          permitCase.endsWith('verified permit expiry') &&
          visaAppliedOn === '2020-03-20' &&
          start === 'pre-break start';
        const expected = enough || qualifiesWithKnownStart ? 'MET' : late ? 'NOT_MET' : 'UNKNOWN';
        const earliest = expected === 'MET' ? simulationDate : late ? ordinaryEarliest : undefined;

        form(draft);
        for (const name of ['visaReturn', 'permitExpiredOn', 'visaAppliedOn'])
          expect(fields.has('jp-trips-0-covidReentry-' + name)).toBe(true);
        expect(jp.validateStep(draft)).toEqual({});
        const shared = encodeDraft(jp, draft);
        const linkedDrafts = ['#s=', '#draft='].map((prefix) => {
          const linked = linkedResultDraft(jp, prefix + shared)?.draft;
          assert(linked);
          expect(linked.trips[0].newLandingOn).toBe(draft.trips[0].newLandingOn);
          expect(linked.trips[0].covidReentry).toEqual(covidReentry);
          return linked;
        });
        for (const locale of ['en', 'zh-CN'] as const) {
          const result = jp.run(draft, locale);
          const path = result.columns[0].pathways.find(({ id }) => id === 'jp.pr.general')!;
          const continuity = path.checks.find(({ id }) => id === 'jp.pr.continuous-stay')!;
          expect([continuity.status, path.timeEarliestDate]).toEqual([expected, earliest]);
          if (!enough && permitCase === 'ordinary: missing renewal decision' && visaAppliedOn === '2020-03-20')
            expect(path.summary).toContain(locale === 'en'
              ? 'enter the decision date if missing'
              : '补填缺少的入管处分日');
          if (late)
            expect(path.summary).not.toContain(locale === 'en'
              ? 'continuity concession for permanent residence is unconfirmed'
              : '永住的新冠连续在留特例待确认');
          if (permitCase.endsWith('conflicting permit expiry'))
            expect(path.summary).toContain(locale === 'en'
              ? 'Check your departure date and the expiry shown on the permit'
              : '请核对出境日及证件上的届满日');
          for (const linked of linkedDrafts) expect(jp.run(linked, locale)).toEqual(result);
        }
      });
    });
  });
});

test('Japan COVID re-entry questions and shares bind confirmations to the original trip', () => {
  let draft = covidReentryDraft();
  const field = 'jp-trips-0-covidReentry-';
  const update = (patch: Partial<JapanDraft>) => {
    draft = { ...draft, ...patch };
  };
  const answer = (name: string, value: string) => {
    form(draft, update);
    expect(fields.has(field + name)).toBe(true);
    fields.get(field + name)!({ target: { value } });
  };
  expect(covidPrCheck(draft)).toBe('UNKNOWN');

  answer('permitExpiredOn', '2023-04-30');
  answer('visaAppliedOn', '2023-04-30');
  answer('visaReturn', 'not-both');
  expect(covidPrCheck(draft)).toBe('NOT_MET');
  const explicitNo = decodeDraft(jp, encodeDraft(jp, draft), true);
  expect(explicitNo?.trips[0].covidReentry).toEqual({
    forDepartureOn: covidConfirmation.forDepartureOn,
    forReturnOn: covidConfirmation.forReturnOn,
    visaReturn: 'not-both',
  });
  form(draft);
  expect(fields.has(field + 'visaAppliedOn')).toBe(false);
  expect(draft.trips[0].covidReentry?.visaAppliedOn).toBe(covidConfirmation.visaAppliedOn);

  answer('visaReturn', 'covid-valid-visa');
  expect(covidPrCheck(draft)).toBe('MET');
  const shared = encodeDraft(jp, draft);
  for (const prefix of ['#s=', '#draft=']) {
    const linked = linkedResultDraft(jp, prefix + shared)?.draft;
    expect(linked?.trips[0].covidReentry).toEqual(covidConfirmation);
    expect(covidPrCheck(linked!)).toBe('MET');
  }
});

test.each([
  ['departure', { departed: '2022-05-01' }, true],
  ['return', { returned: '2023-06-02' }, true],
  ['both', { departed: '2024-02-01', returned: '2024-03-01' }, false],
])('Japan COVID re-entry shares the original confirmation when changing %s dates', (_, changes, visible) => {
  const draft = covidReentryDraft();
  const original = { ...draft.trips[0], covidReentry: covidConfirmation };
  draft.trips = [original];
  let edited = draft;
  const update = (patch: Partial<JapanDraft>) => {
    edited = { ...edited, ...patch };
  };
  for (const [name, value] of Object.entries(changes)) {
    form(edited, update);
    fields.get('jp-trips-0-' + name)!({ target: { value } });
  }
  if ('departed' in changes) {
    form(edited, update);
    fields.get('jp-trips-0-departure')!({ target: { value: 'permit' } });
  }
  expect(form(edited)).not.toContain('value="covid-valid-visa" selected');
  expect(fields.has('jp-trips-0-covidReentry-visaReturn')).toBe(visible);
  const saved = readStoredDraft(jp, jp.storedAnswers!.encode(edited))!;
  const shared = linkedResultDraft(jp, '#s=' + encodeDraft(jp, edited))?.draft;
  assert(shared);
  const withoutEvidence = {
    ...edited,
    trips: [{ ...edited.trips[0], covidReentry: undefined }],
  };
  for (const restored of [saved, shared]) {
    expect(restored.trips[0].covidReentry).toEqual(covidConfirmation);
    const back = {
      ...restored,
      trips: [
        {
          ...restored.trips[0],
          // Editing a trip separately resets its departure method and permit validity.
          departed: original.departed,
          returned: original.returned,
          departure: original.departure,
          reentryPermit: original.reentryPermit,
        },
      ],
    };
    expect(covidPrCheck(back)).toBe('MET');
    for (const locale of ['en', 'zh-CN'] as const) {
      expect(jp.run(restored, locale)).toEqual(jp.run(withoutEvidence, locale));
      expect(evaluateJapanFull({ ...restored, locale })).toEqual(
        evaluateJapanFull({ ...withoutEvidence, locale }),
      );
      expect(jp.run(back, locale)).toEqual(jp.run(draft, locale));
    }
  }
});

test.each([
  ['before applying for the visa', '2023-04-29'],
  ['after applying for the visa but before returning', '2023-05-01'],
])('Japan COVID re-entry hides inactive answers on an assessment %s', (_, asOf) => {
  const draft = covidReentryDraft();
  draft.trips[0].covidReentry = covidConfirmation;
  const earlier = withJapanFilingDate(draft, undefined, asOf, today());
  expect(form(earlier)).not.toContain('jp-trips-0-covidReentry-visaReturn');
  expect(jp.validateStep(earlier)).toEqual({});
  const shared = linkedResultDraft(jp, '#s=' + encodeDraft(jp, earlier))?.draft;
  assert(shared);
  const saved = readStoredDraft(jp, jp.storedAnswers!.encode(earlier))!;
  const withoutEvidence = {
    ...earlier,
    trips: [{ ...earlier.trips[0], covidReentry: undefined }],
  };
  for (const restored of [earlier, saved, shared]) {
    expect(restored.trips[0].covidReentry).toEqual(covidConfirmation);
    for (const locale of ['en', 'zh-CN'] as const) {
      const result = jp.run(restored, locale);
      expect(result.shortCircuit).toBeUndefined();
      expect(result).toEqual(jp.run(withoutEvidence, locale));
      expect(evaluateJapanFull({ ...restored, locale })).toEqual(
        evaluateJapanFull({ ...withoutEvidence, locale }),
      );
      expect(jp.run(withJapanFilingDate(restored, undefined, draft.simulationDate, today()), locale))
        .toEqual(jp.run(draft, locale));
    }
  }
});

test('Japan COVID re-entry asks for special status only when the ordinary permit term depends on it', () => {
  let draft = covidReentryDraft();
  const departed = '2016-04-30';
  draft.stayStart = '2011-01-01';
  draft.trips[0] = {
    ...draft.trips[0],
    departed,
    covidReentry: { ...covidConfirmation, forDepartureOn: departed },
  };
  const update = (patch: Partial<JapanDraft>) => { draft = { ...draft, ...patch }; };
  const special = 'jp-trips-0-specialPermanentResident';
  form(draft, update);
  expect(covidPrCheck(draft)).toBe('UNKNOWN');
  fields.get(special)!({ target: { value: 'no' } });
  expect(jp.run(draft, 'en').columns[0].pathways[0].summary).toContain('The expiry date conflicts');
  form(draft, update);
  fields.get(special)!({ target: { value: 'yes' } });
  expect(covidPrCheck(draft)).toBe('MET');
  const active = decodeDraft(jp, encodeDraft(jp, draft), true);
  expect(active?.trips[0].specialPermanentResident).toBe(true);
  const beforeReturn = withJapanFilingDate(draft, undefined, '2023-04-29', today());
  const differentReturn = {
    ...draft,
    trips: [{ ...draft.trips[0], returned: '2023-06-02', reentryPermit: true }],
  };
  for (const edited of [beforeReturn, differentReturn]) {
    const shared = decodeDraft(jp, encodeDraft(jp, edited), true);
    assert(shared);
    expect(jp.run(shared, 'en')).toEqual(jp.run(edited, 'en'));
    const back = withJapanFilingDate(
      { ...shared, trips: [{ ...shared.trips[0], returned: '2023-06-01', reentryPermit: false }] },
      undefined,
      draft.simulationDate,
      today(),
    );
    expect(jp.run(back, 'en')).toEqual(jp.run(draft, 'en'));
  }

  form(draft, update);
  fields.get('jp-trips-0-covidReentry-permitExpiredOn')!({ target: { value: '2022-04-30' } });
  form(draft, update);
  expect(fields.has(special)).toBe(false);
  const hidden = decodeDraft(jp, encodeDraft(jp, draft), true);
  expect(hidden?.trips[0].specialPermanentResident).toBeUndefined();
  expect(draft.trips[0].specialPermanentResident).toBe(true);
  assert(hidden);
  expect(jp.run(hidden, 'en')).toEqual(jp.run(draft, 'en'));
});

test('Japan COVID re-entry answers are absent from irrelevant routes and malicious enums are rejected', () => {
  const draft = covidReentryDraft();
  const trip = {
    ...draft.trips[0],
    covidReentry: covidConfirmation,
  };
  const inactive: JapanDraft[] = [
    {
      ...draft,
      permanentResidence: { routes: [], evidence: {} },
      naturalisation: { routes: [{ route: 'general', homeMajorityAge: 18 }], evidence: {} },
      trips: [trip],
    },
    { ...draft, tripsForReentryOnly: true, trips: [trip] },
    {
      ...draft,
      permanentResidence: {
        routes: [{ route: 'child-birth', bornOn: '2027-05-01' }],
        evidence: {},
      },
      trips: [trip],
    },
  ];
  for (const input of inactive) {
    expect(form(input)).not.toContain('jp-trips-0-covidReentry-visaReturn');
    const decoded = decodeDraft(jp, encodeDraft(jp, input), true);
    expect(decoded).toBeDefined();
    expect(decoded?.trips[0].covidReentry).toBeUndefined();
    expect(jp.run(input, 'en')).toEqual(
      jp.run(
        {
          ...input,
          trips: input.trips.map((row) => ({
            ...row,
            covidReentry: undefined,
          })),
        },
        'en',
      ),
    );
  }
  const otherReturn = { ...draft, trips: [{ ...trip, reentryPermit: true }] };
  expect(form(otherReturn)).not.toContain('jp-trips-0-covidReentry-visaReturn');
  const sharedReturn = decodeDraft(jp, encodeDraft(jp, otherReturn));
  assert(sharedReturn);
  expect(sharedReturn.trips[0].covidReentry).toEqual(covidConfirmation);
  expect(jp.run(sharedReturn, 'en')).toEqual(
    jp.run({ ...draft, trips: [{ ...draft.trips[0], reentryPermit: true }] }, 'en'),
  );

  const raw = { ...draft, trips: [trip] };
  for (const invalid of ['', 'unknown', 'yes']) {
    const malformed = {
      ...raw,
      trips: [
        {
          ...trip,
          covidReentry: { ...trip.covidReentry, visaReturn: invalid },
        },
      ],
    };
    const wire = Buffer.from(
      JSON.stringify({ country: jp.id, v: jp.version, draft: malformed }),
    ).toString('base64url');
    expect(decodeDraft(jp, wire)).toBeUndefined();
    expect(readStoredDraft(jp, malformed)).toBeUndefined();
  }
});

test('Japan COVID-reentry legacy drafts and links preserve unrelated conditions', () => {
  const draft = covidReentryDraft();
  const legacy = { ...draft, answerFormat: undefined };
  const wire = Buffer.from(
    JSON.stringify({ country: jp.id, v: jp.version, draft: legacy }),
  ).toString('base64url');
  const stored = readStoredDraft(jp, legacy);
  const linked = linkedResultDraft(jp, '#s=' + wire)?.draft;
  for (const restored of [stored, linked]) {
    expect(restored).toBeDefined();
    expect(restored!.trips[0].covidReentry).toBeUndefined();
    expect(covidPrCheck(restored!)).toBe('UNKNOWN');
    const checks = jp.run(restored!, 'en').columns[0].pathways[0].checks;
    expect(
      checks.find(({ id }) => id === 'jp.pr.filing-in-japan')?.status,
    ).toBe('UNKNOWN');
    expect(checks.find(({ id }) => id === 'jp.pr.total-absence')?.status).toBe(
      'MET',
    );
  }
});
