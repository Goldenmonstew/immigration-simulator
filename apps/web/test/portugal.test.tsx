import { usePathname } from 'next/navigation';
import { isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { storedReadbackCases } from './readback-cases';
import {
  evaluatePortugalFull,
  type CountryPathway,
  type PtFullRequest,
  type PtPermitKind,
} from '@uk-immigration/engine';
import Home from '../app/page';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import PortugalPage from '../app/portugal/page';
import PortugalPolicyPage from '../app/portugal/policy/page';
import PortugalSimulatePage from '../app/portugal/simulate/page';
import { PortugalWhatIfControls } from '../app/portugal/whatif/controls';
import sitemap from '../app/sitemap';
import { ResultView } from '../components/result-view';
import { SiteShell } from '../components/site-shell';
import { WhatIfView } from '../components/whatif-lab';
import { t, type TranslationKey } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { earliestLabelFor } from '../lib/country-module';
import { firstSentence, gapRules } from '../lib/gap-summary';
import { readPageResult } from '../lib/page-result';
import {
  activePortugalAnswers,
  portugalStepList,
  type PortugalDraft,
} from '../lib/portugal-draft';
import {
  PT_TARGETS,
  portugalSteps,
  ptPathwayByTarget,
  type PortugalField,
} from '../lib/portugal-fields';
import { portugalMachine } from '../lib/portugal-machine';
import { portugalModule as pt } from '../lib/portugal-module';
import { portugalPolicy } from '../lib/portugal-policy';
import { decodeDraft, encodeDraft, linkedResultDraft } from '../lib/share';
import { diffPathways, readWhatIfDraft, whatIfDraftHash } from '../lib/whatif';
import { sourceUrls } from '../lib/sources';
import { draftStorage } from '../lib/storage';
import { ukModule } from '../lib/uk-module';

vi.mock('next/navigation', () => ({ usePathname: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.mocked(usePathname).mockReset();
});

const render = (node: React.ReactNode, locale: 'zh-CN' | 'en' = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );
const step = (draft: PortugalDraft, errors = pt.validateStep(draft)) =>
  render(
    PortugalSimulatePage().props.children({
      draft,
      errors,
      update: () => {},
    }),
  );
const pathway = (draft: PortugalDraft, id: string, locale = 'zh-CN' as const) =>
  pt.run(draft, locale).columns[0].pathways.find((item) => item.id === id)!;
// An answer given on the questionnaire page.
const edit = (draft: PortugalDraft, id: string, value: string | null) => {
  const next = portugalMachine.applyEdit(
    draft,
    { type: 'set', id, value },
    draft.simulationDate,
  );
  expect(next, id).not.toBe(draft);
  return next;
};

// Evidence that meets the common residence requirements (engine fixture).
const residence: PortugalDraft['residence'] = {
  means: {
    region: 'mainland',
    otherAdults: 1,
    dependantChildren: 1,
    supportedMonths: 12,
    monthlyEligibleEur: 1473.84,
    confirmedMonthlyMinimumEur: 1473.84,
    stable: true,
    solidarityReliance: false,
  },
  accommodation: 'documented',
  language: { kind: 'pla', level: 'A2', recognized: true },
  healthCoverage: 'sns-proof',
  tax: 'compliant',
  socialSecurity: 'recognized-arrangement',
  travelDocumentValid: true,
  criminalRecordAvailable: true,
  statusCancellation: 'clear',
  criminalSentence: {
    totalYears: 1,
    scope: 'complete',
    permanentWindowVerified: true,
  },
  generalRefusal: {
    sisAlert: false,
    ucfeExclusion: false,
    longestFinalPortuguesePrisonYears: 1,
    comparablePortugueseConvictions: 1,
  },
  fees: { column: 'right', paid: true, exemption: 'none' },
};

function permanentDraft(
  permit: NonNullable<PortugalDraft['permits']>[number] = {
    kind: 'temporary',
    from: '2015-10-01',
    to: '2027-01-22',
  },
): PortugalDraft {
  return {
    ...pt.createDraft(),
    step: 3,
    completed: true,
    simulationDate: '2026-11-23',
    route: 'other',
    targets: ['permanent'],
    permits: [permit],
    trips: [],
    residence,
  };
}

// The scenario the end-to-end test fills in through the questionnaire.
function partnerDraft(targets: PortugalDraft['targets']): PortugalDraft {
  return {
    ...pt.createDraft(),
    step: 8,
    completed: true,
    simulationDate: '2026-11-23',
    route: 'other',
    targets,
    ...(targets.includes('naturalisation')
      ? { permits: [{ kind: 'temporary', from: '2020-01-01' }], trips: [] }
      : {}),
    nationality: {
      crime: { record: 'none' },
      security: 'clear',
      sanctions: 'clear',
    },
    partner: {
      kind: 'marriage',
      relationshipFrom: '2025-06-01',
      current: true,
      portuguesePartner: true,
      partnerPortugueseSince: '1990-01-01',
      registrationAccepted: true,
      connectionReview: 'clear',
      foreignService: 'none',
    },
  };
}

test.each(['zh-CN', 'en'] as const)(
  'Portugal home and hub card describe the full routes in %s',
  (locale) => {
    const hub = render(<Home />, locale);
    expect(hub).toContain('href="/portugal"');
    expect(hub).toContain(t('hub.pt.desc', locale));
    const html = render(<PortugalPage />, locale);
    expect(html).toContain('href="/portugal/simulate"');
    expect(html).toContain('href="/portugal/policy"');
    expect(html).toContain(t('pt.title', locale));
    expect(html).toContain(t('pt.privacy', locale));
  },
);

test('all five Portugal pages are in the offline list and sitemap', async () => {
  const offline = await offlinePages().json();
  const paths = sitemap().map(({ url }) => new URL(url).pathname);
  for (const sub of ['', '/simulate', '/result', '/whatif', '/policy']) {
    expect(offline).toContain('/portugal' + sub);
    expect(paths.some((path) => path.endsWith('/portugal' + sub))).toBe(true);
  }
});

test('every question, option, section and step has text in both languages', () => {
  const keys = new Set<string>();
  const collect = (fields: PortugalField[]) => {
    for (const field of fields) {
      keys.add(`pt.field.${field.label}`);
      if (field.hint) keys.add(`pt.hint.${field.hint}`);
      if (field.type === 'choice' || field.type === 'multi')
        for (const option of field.options)
          keys.add(`pt.option.${field.set}.${option}`);
      if (field.type === 'group' || field.type === 'list')
        collect(field.fields);
    }
  };
  for (const { title, sections } of portugalSteps) {
    keys.add(title);
    for (const section of sections) {
      // Shown without a heading of their own.
      if (!['basics', 'history', 'receipt'].includes(section.id))
        keys.add(`pt.section.${section.id}`);
      collect(section.fields);
    }
  }
  for (const key of keys)
    for (const locale of ['zh-CN', 'en'] as const)
      expect(t(key as TranslationKey, locale), `${key} ${locale}`).toBeTruthy();
});

test('the permit list says when a golden visa counts only to its date (task 273)', () => {
  const draft = { ...permanentDraft(), step: 1 };
  for (const [locale, text] of [
    ['zh-CN', '都按到期后按时续期推算，黄金签证续期无望的只算到到期日。'],
    [
      'en',
      'as renewed on time; a golden visa that can no longer be renewed counts only up to its expiry date.',
    ],
  ] as const)
    expect(
      render(
        PortugalSimulatePage().props.children({
          draft,
          errors: {},
          update: () => {},
        }),
        locale,
      ),
    ).toContain(text);
});

test('the longest sentence and total have separate hints (task 299)', () => {
  const draft = {
    ...partnerDraft(['partner']),
    step: 2,
    nationality: { crime: { record: 'conviction' as const } },
    partner: { pendingApplication: '2026-05-18' },
  };
  for (const [locale, longest, total] of [
    ['zh-CN', '请填写最长的一次刑期。', '如果只有一次判刑，请将合计刑期留空。'],
    [
      'en',
      'Enter your longest single prison sentence.',
      'Leave the total blank if you received only one sentence.',
    ],
  ] as const) {
    const screen = render(
      PortugalSimulatePage().props.children({
        draft,
        errors: {},
        update: () => {},
      }),
      locale,
    );
    expect(screen).toContain(longest);
    expect(screen).toContain(total);
  }
});

test('steps follow the chosen routes', () => {
  const draft = pt.createDraft();
  const steps = (targets: PortugalDraft['targets'], patch = {}) =>
    portugalStepList({ ...draft, targets, ...patch }).map(({ step }) => step);
  expect(steps([])).toEqual([0]);
  expect(steps(['partner'])).toEqual([0, 2, 8]);
  expect(steps(['naturalisation', 'partner'])).toEqual([0, 1, 2, 8]);
  expect(steps(['permanent', 'long-term'])).toEqual([0, 1, 3, 4]);
  expect(steps(['investment'])).toEqual([0, 1, 3, 5]);
  expect(steps(['investment'], { investment: { operation: 'renew' } })).toEqual(
    [0, 1, 3, 5, 6],
  );
  expect(steps(['renewal', 'free-movement'])).toEqual([0, 1, 3, 6, 7]);
});

test('each step requires its own answers and tells unanswered lists from confirmed none', () => {
  const fresh = { ...pt.createDraft(), simulationDate: '' };
  expect(pt.validateStep(fresh)).toEqual({
    'pt-simulationDate': 'pt.form.required',
    'pt-route': 'pt.form.required',
    'pt-targets': 'pt.form.routeError',
  });
  const history: PortugalDraft = {
    ...permanentDraft(),
    step: 1,
    permits: undefined,
    trips: undefined,
  };
  expect(pt.validateStep(history)).toEqual({
    'pt-permits': 'pt.form.listRequired',
    'pt-trips': 'pt.form.listRequired',
  });
  expect(
    pt.validateStep({
      ...history,
      permits: [{ kind: 'temporary', from: '2022-01-01', to: '2021-01-01' }],
      trips: [{ departed: '2024-02-10' } as never],
    }),
  ).toEqual({
    'pt-permits-0-to': 'pt.error.order',
    'pt-trips-0-returned': 'pt.form.required',
  });
  expect(pt.validateStep({ ...history, permits: [], trips: [] })).toEqual({});

  // Optional evidence lists can be left unanswered, but rows need their dates.
  const nested: PortugalDraft = {
    ...permanentDraft(),
    residence: {
      ...residence,
      criminalSentence: { convictions: [{ years: 1 } as never] },
    },
  };
  expect(pt.validateStep(nested)).toEqual({
    'pt-residence-criminalSentence-convictions-0-date': 'pt.form.required',
  });

  const pending: PortugalDraft = {
    ...partnerDraft(['naturalisation', 'partner']),
    step: 2,
    pendingApplication: '2026-12-01',
  };
  expect(pt.validateStep(pending)).toEqual({
    'pt-pendingApplication': 'pt.error.afterSimulation',
  });
  expect(
    pt.validateStep({
      ...pending,
      pendingApplication: undefined,
      partner: { ...pending.partner, pendingApplication: '2027-01-01' },
      step: 8,
    }),
  ).toEqual({ 'pt-partner-pendingApplication': 'pt.error.afterSimulation' });
  expect(
    pt.validateStep({
      ...pending,
      pendingApplication: undefined,
      step: 5,
      targets: ['investment'],
    }),
  ).toEqual({ 'pt-investment-operation': 'pt.form.required' });
});

test('the questionnaire renders the fields the end-to-end flow uses', () => {
  const draft = partnerDraft(['naturalisation', 'partner']);
  const first = step({ ...draft, step: 0 });
  for (const id of [
    'pt-simulationDate',
    'pt-route',
    'pt-birthDate',
    'pt-target-naturalisation',
    'pt-target-partner',
  ])
    expect(first).toContain(`id="${id}"`);
  const history = step({
    ...draft,
    step: 1,
    permits: undefined,
    trips: undefined,
  });
  expect(history).toContain('id="pt-permits"');
  expect(history).toContain('id="pt-trips"');
  expect(history).toContain(t('pt.form.noRecords'));
  expect(history).toContain(`${t('pt.form.add')} · ${t('pt.field.permits')}`);
  const rows = step({ ...draft, step: 1 });
  for (const id of [
    'pt-permits-0-kind',
    'pt-permits-0-from',
    'pt-permits-0-to',
  ])
    expect(rows).toContain(`id="${id}"`);
  expect(rows).toContain(t('pt.form.emptyConfirmed'));
  const review = step({ ...draft, step: 2 });
  for (const id of [
    'pt-nationality-crime-record',
    'pt-nationality-security',
    'pt-nationality-sanctions',
  ])
    expect(review).toContain(`id="${id}"`);
  // Conviction details appear only after a conviction is recorded.
  expect(review).not.toContain('id="pt-nationality-crime-years"');
  expect(review).toContain(t('pt.section.natReview'));
  // A multiple-choice error keeps the hint described (review102-1).
  expect(
    step(
      { ...draft, step: 2 },
      { 'pt-nationality-meansSources': 'pt.form.required' },
    ),
  ).toContain(
    'aria-describedby="pt-nationality-meansSources-hint pt-nationality-meansSources-error"',
  );
  const partner = step({ ...draft, step: 8 });
  for (const id of [
    'pt-partner-kind',
    'pt-partner-relationshipFrom',
    'pt-partner-current',
    'pt-partner-portuguesePartner',
    'pt-partner-partnerPortugueseSince',
    'pt-partner-registrationAccepted',
    'pt-partner-connectionReview',
    'pt-partner-foreignService',
  ])
    expect(partner).toContain(`id="${id}"`);
  expect(partner).not.toContain('id="pt-partner-courtRecognition"');
  // A section with an error opens so the field can take focus, and stays open
  // for a question another answer has hidden since the check.
  const missing = step({ ...draft, step: 5, targets: ['investment'] });
  expect(missing).toMatch(/<details open="" [^>]*><summary>手续与申请人/);
  const hidden = 'pt-nationality-statelessRecognitionBasis';
  const kept = step({ ...draft, step: 2 }, { [hidden]: 'pt.form.required' });
  expect(kept).not.toContain(`id="${hidden}"`);
  expect(kept.match(/<details open="" [^>]*><summary>[^<]*/g)).toEqual([
    expect.stringMatching(/国籍与出生地$/),
  ]);
  // The routes' error shows only until one is chosen.
  const routes = (targets: PortugalDraft['targets']) =>
    step(
      { ...draft, step: 0, targets },
      { 'pt-targets': 'pt.form.routeError' },
    );
  expect(routes([])).toMatch(/id="pt-targets-error"[^>]*>请至少选择一条路径。/);
  expect(routes(['partner'])).not.toContain('pt-targets-error');
});

// Each kind of control on the page, used as the browser would. The shell
// merges the page's patch into the draft.
test('the page’s controls write their answers back, also when one is cleared at the draft root', () => {
  type Props = Record<string, unknown> & { children?: ReactNode };
  const text = (node: ReactNode): string =>
    Array.isArray(node) ? node.map(text).join('') : String(node ?? '');
  // The draft after using the control with this id, or the button with this
  // text inside the element with this id.
  function use(draft: PortugalDraft, target: string, change: object | string) {
    let next: PortugalDraft | undefined;
    const update = (patch: Partial<PortugalDraft>) => {
      next = { ...draft, ...patch, completed: false };
    };
    const visit = (node: ReactNode, inside: boolean): void => {
      if (Array.isArray(node)) node.forEach((item) => visit(item, inside));
      if (next || !isValidElement<Props>(node)) return;
      const { type, props } = node;
      if (typeof type === 'function')
        return visit((type as (props: Props) => ReactNode)(props), inside);
      const here = inside || props.id === target;
      if (typeof change === 'string') {
        if (here && type === 'button' && text(props.children) === change)
          (props.onClick as () => void)();
      } else if (props.id === target)
        (props.onChange as (event: object) => void)({ target: change });
      visit(props.children, here);
    };
    // The components read the language from their context.
    function Probe() {
      visit(
        PortugalSimulatePage().props.children({ draft, errors: {}, update }),
        false,
      );
      return null;
    }
    render(<Probe />);
    expect(next, target).toBeDefined();
    return JSON.parse(JSON.stringify(next)) as PortugalDraft;
  }
  const draft = {
    ...partnerDraft(['naturalisation', 'partner']),
    completed: false,
  };
  const at = (step: number, patch: Partial<PortugalDraft> = {}) => ({
    ...draft,
    ...patch,
    step,
  });

  // The routes keep the questionnaire's order.
  const box = 'pt-target-permanent';
  expect(use(at(0), box, { checked: true }).targets).toEqual([
    'naturalisation',
    'permanent',
    'partner',
  ]);
  expect(use(at(0), 'pt-target-partner', { checked: false }).targets).toEqual([
    'naturalisation',
  ]);
  // Dates and choices, and answers cleared at the draft root.
  const born = use(at(0), 'pt-birthDate', { value: '1990-05-01' });
  expect(born).toEqual({ ...at(0), birthDate: '1990-05-01' });
  expect(use(born, 'pt-birthDate', { value: '' })).toEqual(at(0));
  expect(use(at(0), 'pt-simulationDate', { value: '' })).toEqual({
    ...at(0),
    simulationDate: '',
  });
  const emancipated = at(2, {
    emancipation: 'recognized',
    emancipationFrom: '2008-01-01',
  });
  expect(use(emancipated, 'pt-emancipation', { value: 'none' })).toEqual(
    at(2, { emancipation: 'none' }),
  );
  // Yes or no.
  const accepted = 'pt-nationality-cultureAccepted';
  for (const [value, cultureAccepted] of [
    ['yes', true],
    ['no', false],
    ['', undefined],
  ] as const)
    expect(use(at(2), accepted, { value }).nationality.cultureAccepted).toBe(
      cultureAccepted,
    );
  // A number, and a percentage kept as a share.
  const investment = at(5, {
    targets: ['investment'],
    investment: { operation: 'grant', investment: { kind: 'fund' } },
  });
  const fund = 'pt-investment-investment';
  expect(
    use(investment, `${fund}-eur`, { value: '500000.5' }).investment.investment,
  ).toEqual({ kind: 'fund', eur: 500000.5 });
  const share = use(investment, `${fund}-portugalShare`, { value: '60' });
  expect(share.investment.investment).toEqual({
    kind: 'fund',
    portugalShare: 0.6,
  });
  expect(
    use(share, `${fund}-portugalShare`, { value: '' }).investment.investment,
  ).toEqual({ kind: 'fund' });
  // Rows: added and removed, none confirmed and taken back.
  const list = (trips: PortugalDraft['trips'], button: string) =>
    use(at(1, { trips }), 'pt-trips', button).trips;
  const add = `${t('pt.form.add')} · ${t('pt.field.trips')}`;
  expect(list(undefined, t('pt.form.noRecords'))).toEqual([]);
  expect(list([], t('pt.form.resetRecords'))).toBeUndefined();
  expect(list([], add)).toEqual([{}]);
  const trip = { departed: '2025-01-10', returned: '2025-02-10' };
  expect(list([trip], add)).toEqual([trip, {}]);
  expect(list([trip], t('form.remove'))).toBeUndefined();
  expect(
    use(at(1, { trips: [trip] }), 'pt-trips-0-returned', {
      value: '2025-03-01',
    }).trips,
  ).toEqual([{ ...trip, returned: '2025-03-01' }]);
});

test('drafts round-trip in their country envelope and reject other countries', () => {
  const draft = partnerDraft(['naturalisation', 'partner']);
  const encoded = encodeDraft(pt, draft);
  expect(decodeDraft(pt, encoded)).toEqual(activePortugalAnswers(draft));
  expect(decodeDraft(ukModule, encoded)).toBeUndefined();
  expect(
    decodeDraft(pt, encodeDraft(ukModule, ukModule.createDraft())),
  ).toBeUndefined();
  const fresh = pt.createDraft();
  expect(pt.decodeDraft(fresh)).toEqual(fresh);
  expect(pt.decodeDraft({ ...draft, targets: ['mars'] })).toBeUndefined();
  expect(pt.decodeDraft({ ...draft, version: 2 })).toBeUndefined();
  expect(
    pt.decodeDraft({ ...draft, partner: { kind: 'friendship' } }),
  ).toBeUndefined();
  // A completed draft that no longer passes its steps opens for correction only.
  const broken = { ...draft, route: undefined };
  expect(pt.decodeDraft(broken, true)).toBeUndefined();
  expect(pt.decodeDraft(broken, 'show-correction')).toMatchObject({
    completed: false,
    step: 0,
  });
});

// Task 141: drafts and links saved before the Lei 47/2026 basis and family
// renewal questions keep their answers; the new questions start unanswered.
test('earlier drafts read back with the stateless basis and family renewal questions unanswered', () => {
  const base = partnerDraft(['naturalisation', 'partner']);
  const stateless: PortugalDraft = {
    ...base,
    route: 'stateless',
    nationality: { ...base.nationality, statelessRecognized: true },
  };
  const read = decodeDraft(pt, encodeDraft(pt, stateless))!;
  expect(read).toMatchObject({ completed: true, route: 'stateless' });
  expect(read.nationality.statelessRecognized).toBe(true);
  expect(read.nationality.statelessRecognitionBasis).toBeUndefined();
  const recognition = (draft: PortugalDraft) =>
    pathway(draft, 'PT-NATURALISATION').checks.find(
      ({ id }) => id === 'PT-A-STATELESS',
    )!.status;
  expect(recognition(read)).toBe('UNKNOWN');
  expect(recognition({ ...read, simulationDate: '2026-08-31' })).toBe('MET');
  expect(
    recognition({
      ...read,
      nationality: {
        ...read.nationality,
        statelessRecognitionBasis: 'lei-47-2026',
      },
    }),
  ).toBe('MET');
  expect(
    activePortugalAnswers({
      ...stateless,
      nationality: {
        ...stateless.nationality,
        statelessRecognized: false,
        statelessRecognitionBasis: 'other',
      },
    }).nationality.statelessRecognitionBasis,
  ).toBeUndefined();

  const renewalDraft = (renewal: PortugalDraft['renewal']): PortugalDraft => {
    const draft: PortugalDraft = {
      ...permanentDraft(),
      targets: ['renewal'],
      renewal,
    };
    return { ...draft, step: portugalStepList(draft).at(-1)!.step };
  };
  const ids = (draft: PortugalDraft) =>
    pathway(draft, 'PT-TEMPORARY-RENEWAL').checks.map(({ id }) => id);
  const other = decodeDraft(
    pt,
    encodeDraft(pt, renewalDraft({ purpose: 'other', purposeEvidence: true })),
  )!;
  expect(other.completed).toBe(true);
  expect(other.renewal).toEqual({ purpose: 'other', purposeEvidence: true });
  expect(ids(other)).not.toContain('PT-E06-FAMILY');
  const family = renewalDraft({
    purpose: 'family-reunification',
    purposeEvidence: true,
    familyMeasures: 'completed',
    familyKnowledgeAccepted: true,
    familyMeansWithoutSupport: true,
  });
  expect(decodeDraft(pt, encodeDraft(pt, family))).toEqual(
    activePortugalAnswers(family),
  );
  expect(ids(family)).toContain('PT-E06-FAMILY');
  expect(
    activePortugalAnswers({
      ...family,
      renewal: { ...family.renewal, purpose: 'employment' },
    }).renewal.familyMeasures,
  ).toBeUndefined();
});

// Task 296: another date does not help where the permit cannot be renewed.
test.each([
  ['temporary', 'renewal', 'PT-TEMPORARY-RENEWAL', 'PT-E01'],
  ['golden-visa', 'investment', 'PT-GOLDEN-VISA', 'PT-D07-WINDOW'],
] as const)(
  'a %s permit is offered another date to renew it on, unless it never can be',
  (kind, target, path, ruleId) => {
    const held: PortugalDraft = {
      ...permanentDraft({ kind, from: '2025-03-01', to: '2027-02-28' }),
      simulationDate: '2026-10-01',
      targets: [target],
      investment: { operation: 'renew', holder: 'investor' },
    };
    const offered = (answers: Partial<PortugalDraft>, sample = false) => {
      const draft = { ...held, ...answers };
      const rule = gapRules(pathway(draft, path)).find(
        ({ id }) => id === ruleId,
      )!;
      return render(
        <ResultView
          country={pt}
          result={pt.run(draft, 'zh-CN')}
          draft={draft}
          mock={sample}
        />,
      ).includes(`aria-label="${t('gap.try')}：${rule.title}"`);
    };
    // Still too early. A sample result has no answers to compare.
    expect(offered({})).toBe(true);
    expect(offered({}, true)).toBe(false);
    expect(offered({ renewal: { servingSentence: true } })).toBe(true);
    for (const answers of [
      { renewal: { residencePermitCancelled: true } },
      { residence: { ...held.residence, statusCancellation: 'barred' } },
      { renewal: { servingSentence: true, expulsionOrdered: true } },
    ] as const)
      expect(offered(answers), JSON.stringify(answers)).toBe(false);
    // Nor is one hidden since the sentence was taken back.
    expect(
      offered({ renewal: { servingSentence: false, expulsionOrdered: true } }),
    ).toBe(true);
  },
);

// review141-2 #3: the payment proof is a note on the card's effect, not a
// renewal requirement, so it is never a gap. #1: a family renewal saved
// without the art. 101(1)(a) housing answer is pending.
test('the payment proof is a procedural note and family housing starts unanswered', () => {
  const expired: PortugalDraft = {
    ...permanentDraft({
      kind: 'temporary',
      from: '2023-07-01',
      to: '2025-06-30',
    }),
    simulationDate: '2025-11-01',
    targets: ['renewal'],
    residence: { ...residence, means: {} },
    renewal: { lateSubmissionAccepted: true },
  };
  const renewalPath = pathway(expired, 'PT-TEMPORARY-RENEWAL');
  const proof = renewalPath.checks.find(
    ({ id }) => id === 'PT-E01-PAYMENT-PROOF',
  )!;
  expect(proof).toMatchObject({ status: 'UNKNOWN', kind: 'information' });
  const gaps = gapRules(renewalPath).map(({ id }) => id);
  expect(gaps).toContain('PT-E02');
  expect(gaps).not.toContain('PT-E01-PAYMENT-PROOF');

  const family: PortugalDraft = {
    ...permanentDraft(),
    targets: ['renewal'],
    renewal: {
      purpose: 'family-reunification',
      purposeEvidence: true,
      familyMeasures: 'completed',
      familyKnowledgeAccepted: true,
      familyMeansWithoutSupport: true,
    },
  };
  const read = decodeDraft(
    pt,
    encodeDraft(pt, { ...family, step: portugalStepList(family).at(-1)!.step }),
  )!;
  expect(read.completed).toBe(true);
  const familyPath = pathway(read, 'PT-TEMPORARY-RENEWAL');
  expect(
    familyPath.checks.find(({ id }) => id === 'PT-E06-FAMILY-HOUSING')?.status,
  ).toBe('UNKNOWN');
  expect(familyPath.status).not.toBe('MET');
});

// review141-1 #2 and risk: an earlier link's receipt date keeps the art. 78(7)
// meaning, and an ARI family renewal without the new filing answer stays
// pending.
test('earlier links keep the receipt meaning and leave the ARI family version pending', () => {
  const expired: PortugalDraft = {
    ...permanentDraft({
      kind: 'temporary',
      from: '2023-07-01',
      to: '2025-06-30',
    }),
    simulationDate: '2025-09-01',
    targets: ['renewal'],
    renewal: { receiptIssuedOn: '2025-04-20' },
  };
  const read = decodeDraft(
    pt,
    encodeDraft(pt, {
      ...expired,
      step: portugalStepList(expired).at(-1)!.step,
    }),
  )!;
  expect(read.completed).toBe(true);
  const checks = pathway(read, 'PT-TEMPORARY-RENEWAL').checks;
  const receipt = checks.find(({ id }) => id === 'PT-E01-RECEIPT')!;
  expect(receipt.status).toBe('NOT_MET');
  expect(receipt.sources.map(({ srcId }) => srcId)).toEqual(['SRC-123']);
  expect(checks.find(({ id }) => id === 'PT-E01-PAYMENT-PROOF')?.status).toBe(
    'MET',
  );

  const ari: PortugalDraft = {
    ...permanentDraft({
      kind: 'golden-visa',
      from: '2024-01-23',
      to: '2026-12-31',
    }),
    targets: ['investment'],
    investment: {
      operation: 'renew',
      holder: 'family',
      relationshipContinues: true,
      familyEvidenceAccepted: true,
      maintenance: 'maintained',
      documentsReady: true,
    },
  };
  const ariRead = decodeDraft(
    pt,
    encodeDraft(pt, { ...ari, step: portugalStepList(ari).at(-1)!.step }),
  )!;
  expect(ariRead.completed).toBe(true);
  expect(ariRead.investment.filedBeforeFamilyRule).toBeUndefined();
  const family = (draft: PortugalDraft) =>
    pathway(draft, 'PT-GOLDEN-VISA').checks.find(
      ({ id }) => id === 'PT-D08-FAMILY',
    );
  expect(family(ariRead)?.status).toBe('UNKNOWN');
  expect(
    family({
      ...ariRead,
      investment: { ...ariRead.investment, filedBeforeFamilyRule: true },
    }),
  ).toBeUndefined();
});

// review141-1 #6: a condition that no longer applies after the change is
// listed even when the engine leaves it out.
test('the comparison lists a family renewal condition that stops applying', () => {
  const draft: PortugalDraft = {
    ...permanentDraft(),
    simulationDate: '2025-10-24',
    targets: ['renewal'],
    renewal: { purpose: 'family-reunification' },
  };
  const renewalPath = (simulationDate: string) =>
    pathway({ ...draft, simulationDate }, 'PT-TEMPORARY-RENEWAL');
  const before = renewalPath('2025-10-24');
  const after = renewalPath('2025-10-22');
  expect(before.checks.map(({ id }) => id)).toContain('PT-E06-FAMILY');
  expect(after.checks.map(({ id }) => id)).not.toContain('PT-E06-FAMILY');
  expect(pt.whatif.listRemoved).toBe(true);
  expect(
    diffPathways(before, after, undefined, true).becameInapplicable.map(
      ({ id }) => id,
    ),
  ).toEqual(['PT-E06-FAMILY-HOUSING', 'PT-E06-FAMILY']);
  // Other countries keep listing only conditions marked inapplicable.
  expect(diffPathways(before, after).becameInapplicable).toEqual([]);
  // A condition already inapplicable before, or kept, is not listed.
  const kept = before.checks[0];
  const gone = { ...before.checks[1], applicable: false };
  expect(
    diffPathways(
      { ...before, checks: [kept, gone] },
      { ...before, checks: [kept] },
      undefined,
      true,
    ).becameInapplicable,
  ).toEqual([]);
});

// Shared options from task 93: scenario fragments between result, edit and
// comparison, and shared links that never replace the local draft.
test('opening a Portuguese share link keeps the local draft and result links carry the scenario', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const local: PortugalDraft = {
    ...pt.createDraft(),
    simulationDate: '2026-10-01',
    route: 'eu',
  };
  draftStorage(pt, local);
  const shared = partnerDraft(['partner']);
  const page = readPageResult(pt, 'zh-CN', encodeDraft(pt, shared));
  expect(page.shared).toBe(true);
  expect(page.draft?.route).toBe('other');
  expect(JSON.parse(storage.get('pt-immigration-draft-v1')!)).toEqual(local);
  expect(draftStorage(pt).draft).toEqual(local);
  const linked = linkedResultDraft(pt, `#draft=${encodeDraft(pt, shared)}`);
  expect(linked).toEqual({
    draft: activePortugalAnswers(shared),
    resultHash: '',
  });
});

test.each(['result', 'simulate', 'whatif'])(
  'skipping to the main content on /portugal/%s keeps the scenario fragment',
  (sub) => {
    vi.mocked(usePathname).mockReturnValue(`/portugal/${sub}`);
    const html = render(
      <SiteShell>
        <main id="main" />
      </SiteShell>,
    );
    expect(html).toContain(`${t('site.skip')}</button>`);
    expect(html).not.toContain('href="#main"');
  },
);

test('answers for routes or branches the user left are not assessed or shared', () => {
  const draft: PortugalDraft = {
    ...partnerDraft(['partner']),
    permits: [{ kind: 'temporary', from: '2020-01-01' }],
    nationality: {
      security: 'clear',
      newLanguageAccepted: true,
      crime: { record: 'none', years: 4 },
    },
    residence,
    partner: { kind: 'marriage', courtRecognition: true },
  };
  const active = activePortugalAnswers(draft);
  expect(active.permits).toBeUndefined();
  expect(active.residence).toEqual({});
  // Conviction details are hidden once no conviction is recorded.
  expect(active.nationality).toEqual({
    security: 'clear',
    crime: { record: 'none' },
  });
  expect(active.partner).toEqual({ kind: 'marriage' });
});

// review102-1 problem 1: order, ranges and filing dates are checked when a
// step is submitted, so a reload keeps the answers being corrected.
test('unfinished drafts and hidden answers with value errors reopen as they were', () => {
  const progress: PortugalDraft = {
    ...permanentDraft(),
    completed: false,
    step: 1,
    trips: [{ departed: '2025-05-01', returned: '2025-04-01' }],
  };
  expect(pt.decodeDraft(progress)).toEqual(progress);
  expect(pt.validateStep(progress)).toEqual({
    'pt-trips-0-returned': 'pt.error.order',
  });
  const typed: PortugalDraft = {
    ...permanentDraft(),
    completed: false,
    residence: {
      ...residence,
      means: { ...residence.means, otherAdults: 1.5, monthlyEligibleEur: -1 },
    },
  };
  expect(pt.decodeDraft(typed)).toEqual(typed);
  expect(pt.validateStep(typed)).toEqual({
    'pt-residence-means-otherAdults': 'pt.error.integer',
    'pt-residence-means-monthlyEligibleEur': 'pt.error.number',
  });
  const filing: PortugalDraft = {
    ...partnerDraft(['naturalisation', 'partner']),
    completed: false,
    step: 2,
    pendingApplication: '2026-12-01',
  };
  expect(pt.decodeDraft(filing)).toEqual(filing);

  // A finished result keeps answers hidden by leaving a route.
  const finished: PortugalDraft = {
    ...partnerDraft(['naturalisation']),
    step: 2,
    partner: { kind: 'marriage', pendingApplication: '2026-12-01' },
  };
  expect(pt.decodeDraft(finished)).toEqual(finished);
  expect(pt.decodeDraft(finished, true)).toEqual(finished);
  const partnerOnly: PortugalDraft = {
    ...partnerDraft(['partner']),
    trips: [{ departed: '2025-05-01', returned: '2025-04-01' }],
  };
  expect(pt.decodeDraft(partnerOnly, true)).toEqual(partnerOnly);
  // A shown error still sends a finished result back to its step.
  const broken = { ...progress, completed: true, step: 3 };
  expect(pt.decodeDraft(broken, true)).toBeUndefined();
  expect(pt.decodeDraft(broken, 'show-correction')).toMatchObject({
    completed: false,
    step: 1,
  });
  expect(pt.restoreStoredDraft!(broken)).toMatchObject({
    completed: false,
    step: 1,
  });
});

// review102-1 problem 2.
test('a changed answer clears the sub-answers it hides and empty groups are not assessed', () => {
  const ari: PortugalDraft = {
    ...permanentDraft(),
    step: 5,
    targets: ['investment'],
    investment: {
      operation: 'grant',
      holder: 'investor',
      investment: { jobs: 10 } as never,
    },
  };
  const d06 = (draft: PortugalDraft) =>
    pathway(draft, 'PT-GOLDEN-VISA').checks.find(
      (check) => check.id === 'PT-D06',
    )?.status;
  expect(activePortugalAnswers(ari).investment.investment).toBeUndefined();
  expect(d06(ari)).toBe('UNKNOWN');
  expect(
    d06({ ...ari, investment: { operation: 'grant', holder: 'investor' } }),
  ).toBe('UNKNOWN');
  expect(
    activePortugalAnswers({
      ...partnerDraft(['naturalisation']),
      nationality: { language: { recognized: true } as never },
    }).nationality.language,
  ).toBeUndefined();

  const stale: PortugalDraft = {
    ...ari,
    targets: ['naturalisation', 'investment'],
    investment: {
      operation: 'renew',
      holder: 'investor',
      foreignRecordDate: '2026-01-01',
      investment: { jobs: 10 } as never,
    },
    nationality: {
      crime: { record: 'none', years: 2 },
      language: { kind: 'none', recognized: true },
    },
    residence: {
      criminalSentence: {
        convictions: [
          {
            date: '2020-01-01',
            years: 1,
            suspended: false,
            expresslyCountedSuspendedOffence: true,
          },
        ],
      },
    },
  };
  const cleared = edit(stale, 'pt-birthDate', '1990-01-01');
  expect(cleared.investment).toEqual({
    operation: 'renew',
    holder: 'investor',
  });
  expect(cleared.nationality).toEqual({
    crime: { record: 'none' },
    language: { kind: 'none' },
  });
  expect(cleared.residence.criminalSentence!.convictions).toEqual([
    { date: '2020-01-01', years: 1, suspended: false },
  ]);
  // Answers for a route the user left stay for when it is chosen again.
  const left = { ...ari, targets: ['permanent'] as PortugalDraft['targets'] };
  expect(edit(left, 'pt-birthDate', '1990-01-01').investment).toBe(
    left.investment,
  );
});

// review102-1 problem 3: a renewal filed after the simulation date has not
// happened yet.
test('a renewal filing date cannot be after the simulation date', () => {
  const renewal: PortugalDraft = {
    ...permanentDraft({
      kind: 'temporary',
      from: '2025-02-01',
      to: '2027-02-01',
    }),
    step: 6,
    simulationDate: '2026-10-01',
    targets: ['renewal'],
    renewal: { filedOn: '2026-12-15' },
  };
  expect(pt.validateStep(renewal)).toEqual({
    'pt-renewal-filedOn': 'pt.error.afterSimulation',
  });
  expect(pt.decodeDraft(renewal, true)).toBeUndefined();
  expect(pt.decodeDraft(renewal, 'show-correction')).toMatchObject({
    completed: false,
    step: 6,
  });
  const filed = {
    ...renewal,
    simulationDate: '2026-11-23',
    renewal: { filedOn: '2026-11-10' },
  };
  expect(pt.validateStep(filed)).toEqual({});
  const knobs = { ...pt.whatif.initial(filed), simulationDate: '2026-10-01' };
  expect(pt.whatif.validate(pt.whatif.apply(filed, knobs), knobs)).toEqual({
    date: 'pt.whatif.tooEarly',
  });
});

test.each(['zh-CN', 'en'] as const)(
  'a comparison date before something that has happened says what, and from which date it fits (%s)',
  (locale) => {
    const { whatif } = pt;
    const said = (draft: PortugalDraft, simulationDate: string) => {
      const knobs = { ...whatif.initial(draft), simulationDate };
      const afterDraft = whatif.apply(draft, knobs);
      return render(
        <PortugalWhatIfControls
          afterDraft={afterDraft}
          knobs={knobs}
          errors={whatif.validate(afterDraft, knobs)}
          update={() => {}}
        />,
        locale,
      ).match(/<p id="date-error"[^>]*>(.*?)<\/p>/)?.[1];
    };
    const naturalising = {
      ...partnerDraft(['naturalisation', 'partner']),
      pendingApplication: '2026-11-01',
    };
    const registered = {
      ...naturalising,
      partner: { ...naturalising.partner, pendingApplication: '2026-11-10' },
    };
    const renewing: PortugalDraft = {
      ...permanentDraft({
        kind: 'temporary',
        from: '2025-02-01',
        to: '2027-02-01',
      }),
      targets: ['renewal'],
      // The receipt runs on to a later day, which is nothing past.
      renewal: { filedOn: '2026-11-12', receiptExtendedThrough: '2027-05-11' },
    };
    const protectedSince: PortugalDraft = {
      ...permanentDraft({ kind: 'temporary', from: '2023-06-01' }),
      targets: ['long-term'],
      trips: [{ departed: '2025-01-01', returned: '2025-08-20' }],
      longTerm: {
        basis: 'international-protection',
        protectionApplicationDate: '2022-03-01',
        protectionGrantedOn: '2023-05-20',
        qualifyingProtectionGranted: true,
        protectionContinuityVerified: true,
      },
    };
    for (const [draft, before, label, date] of [
      [naturalising, '2026-10-31', 'pendingApplication', '2026-11-01'],
      // Of two, the later: only from then on do both fit.
      [registered, '2026-10-01', 'partnerPending', '2026-11-10'],
      [registered, '2026-11-09', 'partnerPending', '2026-11-10'],
      [renewing, '2026-10-01', 'filedOn', '2026-11-12'],
      [protectedSince, '2023-05-19', 'protectionGrantedOn', '2023-05-20'],
    ] as const) {
      const message = t('pt.whatif.tooEarly', locale)
        .replaceAll('{question}', t(`pt.field.${label}`, locale))
        .replaceAll('{date}', date);
      expect(message).not.toMatch(/[{}]/);
      expect(message).toContain(date);
      expect(said(draft, before)).toBe(message);
      expect(said(draft, date)).toBeUndefined();
    }
  },
);

// review102-1 problem 5.
test('a blue-card long-term resident can answer the protection fee question', () => {
  const longTerm: PortugalDraft = {
    ...permanentDraft(),
    step: 4,
    targets: ['long-term'],
    longTerm: { basis: 'blue-card', qualifyingProtectionGranted: false },
    residence: {
      ...residence,
      fees: { column: 'left', exemption: 'none', paid: true },
    },
  };
  const html = step(longTerm);
  expect(html).toContain('id="pt-longTerm-qualifyingProtectionGranted"');
  expect(html).not.toContain('id="pt-longTerm-protectionApplicationDate"');
  expect(activePortugalAnswers(longTerm).longTerm).toEqual(longTerm.longTerm);
  expect(
    pathway(longTerm, 'PT-EU-LONG-TERM').checks.find(
      (check) => check.id === 'PT-C09-FEE',
    )?.status,
  ).toBe('MET');
  expect(step({ ...longTerm, longTerm: { basis: 'ordinary' } })).not.toContain(
    'id="pt-longTerm-qualifyingProtectionGranted"',
  );
});

// review102-1 risk: the engine treats a long-term card that starts after the
// simulation date as a first application.
test('the long-term procedure defaults follow cards already in force', () => {
  const later: PortugalDraft = {
    ...permanentDraft({ kind: 'eu-long-term', from: '2027-01-01' }),
    step: 4,
    targets: ['long-term'],
  };
  expect(step(later)).not.toContain(t('pt.section.ltLoss'));
  expect(
    step({
      ...later,
      permits: [{ kind: 'eu-long-term', from: '2026-01-01' }],
    }),
  ).toContain(t('pt.section.ltLoss'));
});

test('results show only the chosen routes with met, future and pending dates', () => {
  const met = pathway(permanentDraft(), 'PT-PERMANENT');
  expect(met.status).toBe('MET');
  expect(pt.run(permanentDraft(), 'zh-CN').columns[0].pathways).toHaveLength(1);

  // A renewed card without an end date keeps counting until the five years.
  const future = pathway(
    permanentDraft({ kind: 'temporary', from: '2022-11-22' }),
    'PT-PERMANENT',
  );
  expect(future.status).toBe('FUTURE');
  expect(future.earliestDate).toBe('2027-11-23');

  const pending = pathway(
    {
      ...permanentDraft(),
      residence: { ...residence, accommodation: undefined },
    },
    'PT-PERMANENT',
  );
  expect(pending.status).toBe('UNKNOWN');
  expect(pending.earliestDate).toBeUndefined();
  const housing = pending.checks.find((check) => check.id === 'PT-B04')!;
  expect(housing.status).toBe('UNKNOWN');
  // The engine's fallback sentence only repeats the title and the PD badge.
  expect(housing.explanation).toBe(t('pt.result.UNKNOWN'));
  expect(housing.explanation).not.toContain(housing.title);
  expect(housing.pendingDetails).toEqual(['PD-386']);
  for (const check of [...met.checks, ...pending.checks])
    expect(check.explanation).not.toContain(`「${check.title}」`);

  const shared = partnerDraft(['naturalisation', 'partner']);
  const partner = pathway(shared, 'PT-PARTNER-NATIONALITY');
  expect(partner.status).toBe('FUTURE');
  expect(partner.earliestDate).toBe('2028-06-02');
  expect(partner.title).toBe('与葡萄牙公民结婚或为事实伴侣取得国籍');
  expect(pathway(shared, 'PT-NATURALISATION').status).toBe('UNKNOWN');
  expect(pathway(shared, 'PT-PARTNER-NATIONALITY', 'en' as never).title).toBe(
    'Nationality by marriage or de facto partnership',
  );
});

// An EU citizen five years into continuous residence on 2026-11-24 (engine
// fixture): the date is when the permanent right is acquired.
function freeMovementDraft(): PortugalDraft {
  return {
    ...pt.createDraft(),
    step: 7,
    completed: true,
    simulationDate: '2026-11-23',
    route: 'eu',
    targets: ['free-movement'],
    permits: [],
    trips: [],
    freeMovement: {
      applicant: 'eu-eea-swiss',
      basis: 'ordinary',
      continuousResidenceFrom: '2021-11-24',
      expulsionExecuted: false,
      historicalBasisReview: 'clear',
      documents: 'standard',
      publicRestrictions: 'clear',
      feeMode: 'digital',
      feePaid: true,
    },
  };
}

// Only the free-movement date is when the permanent right is acquired; the
// other routes give the earliest application date and keep the shared label.
test('only the free-movement route has its own date label', () => {
  for (const id of Object.values(ptPathwayByTarget))
    expect(earliestLabelFor({ id } as CountryPathway, pt.earliestLabel)).toBe(
      id === 'PT-FREE-MOVEMENT-PERMANENT'
        ? 'pt.result.permanentRightDate'
        : 'result.earliest',
    );
});

test.each(['zh-CN', 'en'] as const)(
  'results, gaps and comparisons label the free-movement date as when the permanent right is acquired and other dates as the earliest application date (%s)',
  (locale) => {
    const colon = locale === 'en' ? ': ' : '：';
    const permanent = t('pt.result.permanentRightDate', locale);
    const earliest = t('result.earliest', locale);
    const views = (draft: PortugalDraft) => [
      render(
        <ResultView
          country={pt}
          result={pt.run(draft, locale)}
          draft={draft}
        />,
        locale,
      ),
      render(<WhatIfView country={pt} draft={draft} />, locale),
    ];

    const movement = freeMovementDraft();
    expect(
      pathway(movement, 'PT-FREE-MOVEMENT-PERMANENT', locale as never),
    ).toMatchObject({ status: 'FUTURE', earliestDate: '2026-11-24' });
    const [movementResult, movementWhatIf] = views(movement);
    // Result facts and the gap summary.
    expect(movementResult).toContain(`<dt>${permanent}</dt>`);
    expect(movementResult).toContain(`${permanent}${colon}2026-11-24`);
    expect(movementResult).not.toContain(earliest);
    expect(movementWhatIf).toContain(`<dt>${permanent}</dt>`);
    expect(movementWhatIf).not.toContain(earliest);

    const [partnerResult, partnerWhatIf] = views(partnerDraft(['partner']));
    expect(partnerResult).toContain(`<dt>${earliest}</dt>`);
    expect(partnerResult).toContain(`${earliest}${colon}2028-06-02`);
    expect(partnerResult).not.toContain(permanent);
    expect(partnerWhatIf).toContain(`<dt>${earliest}</dt>`);
    expect(partnerWhatIf).not.toContain(permanent);
  },
);

test('the result page shows the chosen routes under the applicable-law column', () => {
  const draft = partnerDraft(['naturalisation', 'partner']);
  const page = readPageResult(pt, 'zh-CN', draft);
  const html = render(
    <ResultView country={pt} result={page.result!} draft={page.draft} />,
  );
  expect(html).toContain('葡萄牙适用法律');
  expect(html).toContain('与葡萄牙公民结婚或为事实伴侣取得国籍');
  expect(html).toContain(
    t('country.status.FUTURE').replace('{date}', '2028-06-02'),
  );
  expect(html).toContain('新制葡语能力');
  // The end-to-end test follows this link without expanding the list.
  const naturalisation = page.result!.columns[0].pathways[0];
  expect(
    gapRules(naturalisation).findIndex((rule) => rule.id === 'PT-A03'),
  ).toBe(2);
  expect(html).toContain('?focus=natLanguage');
  expect(html).toContain('PD-380');
  const en = render(
    <ResultView country={pt} result={pt.run(draft, 'en')} draft={page.draft} />,
    'en',
  );
  expect(en).toContain('Applicable Portuguese law');
  expect(en).toContain(
    t('country.status.FUTURE', 'en').replace('{date}', '2028-06-02'),
  );
});

test('what-if controls change copies of the draft and point to their conditions', () => {
  const { whatif } = pt;
  const draft = partnerDraft(['naturalisation', 'partner']);
  const knobs = whatif.initial(draft);
  expect(knobs).toEqual({
    simulationDate: '2026-11-23',
    noTrips: false,
    natLanguage: undefined,
    natKnowledge: undefined,
    residenceLanguage: undefined,
    income: undefined,
  });
  expect(whatif.apply(draft, knobs)).toEqual(activePortugalAnswers(draft));
  const later = whatif.apply(draft, { ...knobs, simulationDate: '2028-07-01' });
  expect(
    whatif.validate(later, { ...knobs, simulationDate: '2028-07-01' }),
  ).toEqual({});
  // From 2027-01-01 the marriage must be registered in Portugal (task 252). An
  // answer kept from a later date counts again at the comparison date.
  const after = pathway(later, 'PT-PARTNER-NATIONALITY');
  expect(after.status).toBe('UNKNOWN');
  expect(
    after.checks.filter(({ status }) => status === 'UNKNOWN').map((c) => c.id),
  ).toContain('PT-G01');
  const registered = whatif.apply(
    { ...draft, partner: { ...draft.partner, marriageRegistered: true } },
    { ...knobs, simulationDate: '2028-07-01' },
  );
  expect(pathway(registered, 'PT-PARTNER-NATIONALITY')).toMatchObject({
    status: 'MET',
    earliestDate: '2028-07-01',
  });
  expect(draft.simulationDate).toBe('2026-11-23');

  const language = whatif.apply(draft, {
    ...knobs,
    natLanguage: true,
    natKnowledge: true,
  });
  expect(language.nationality).toMatchObject({
    newLanguageAccepted: true,
    cultureAccepted: true,
    civicsAccepted: true,
  });
  expect(
    pathway(language, 'PT-NATURALISATION').checks.find(
      (check) => check.id === 'PT-A03',
    )!.status,
  ).toBe('MET');

  const permanent = permanentDraft();
  const residenceKnobs = whatif.initial(permanent);
  expect(residenceKnobs.income).toBe(1473.84);
  // review102-1 suggestion: a recognised A2 PLA certificate counts as yes.
  expect(residenceKnobs.residenceLanguage).toBe(true);
  const languageKnob = (language: PortugalDraft['residence']['language']) =>
    whatif.initial({ ...permanent, residence: { ...residence, language } })
      .residenceLanguage;
  expect(languageKnob({ kind: 'pla', level: 'A1', recognized: true })).toBe(
    false,
  );
  expect(languageKnob({ kind: 'pla', level: 'B1' })).toBeUndefined();
  expect(languageKnob({ kind: 'foreign-portuguese-school' })).toBeUndefined();
  expect(languageKnob({ kind: 'none' })).toBe(false);
  expect(
    languageKnob({ kind: 'none', accommodationRequested: true }),
  ).toBeUndefined();
  const poorer = whatif.apply(permanent, { ...residenceKnobs, income: 1000 });
  expect(
    pathway(poorer, 'PT-PERMANENT').checks.find((c) => c.id === 'PT-B03')!
      .status,
  ).toBe('NOT_MET');
  const noLanguage = whatif.apply(permanent, {
    ...residenceKnobs,
    residenceLanguage: false,
  });
  expect(noLanguage.residence.language).toEqual({ kind: 'none' });
  const travelling: PortugalDraft = {
    ...permanent,
    trips: [{ departed: '2020-01-01', returned: '2020-12-01' }],
  };
  expect(
    whatif.apply(travelling, { ...whatif.initial(travelling), noTrips: true })
      .trips,
  ).toEqual([]);
  expect(
    whatif.validate(permanent, { ...residenceKnobs, simulationDate: 'x' }),
  ).toEqual({ date: 'pt.error.date' });
  const filed = { ...draft, pendingApplication: '2026-11-01' };
  const early = whatif.validate(
    whatif.apply(filed, { ...knobs, simulationDate: '2026-10-01' }),
    { ...knobs, simulationDate: '2026-10-01' },
  );
  expect(early).toEqual({ date: 'pt.whatif.tooEarly' });

  expect(whatif.focusForRule('PT-A03', 'PT-NATURALISATION')).toBe(
    'natLanguage',
  );
  expect(whatif.focusForRule('PT-G01', 'PT-PARTNER-NATIONALITY')).toBe('date');
  expect(whatif.focusForRule('PT-B03', 'PT-PERMANENT')).toBe('income');
  // review102-1 suggestion: income alone cannot change these.
  expect(whatif.focusForRule('PT-D02', 'PT-GOLDEN-VISA')).toBeUndefined();
  expect(whatif.focusForRule('PT-E02', 'PT-TEMPORARY-RENEWAL')).toBeUndefined();
  const every: PortugalDraft = {
    ...permanentDraft(),
    targets: ['naturalisation', 'permanent', 'partner'],
  };
  const controls = render(<WhatIfView country={pt} draft={every} />);
  for (const focus of Object.values(whatif.focusControls))
    expect(controls).toContain(`id="${focus}"`);
});

// Requests that together reach every source and pending detail the engine
// cites. A coverage-guided search over the questionnaire's fields found them
// (review102-1); each keeps only the answers its citations need, plus a
// residence card where the card does not change them (requests without one
// take several times longer).
const branches: PtFullRequest[] = [
  // Renewed late, once the decree had kept the card valid for longer.
  {
    simulationDate: '2026-12-30',
    route: 'other',
    permits: [{ kind: 'golden-visa', from: '2023-07-01', to: '2025-06-30' }],
    trips: [],
  },
  {
    simulationDate: '2026-01-10',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2023-07-01', to: '2025-06-30' }],
    trips: [],
    investment: {
      operation: 'renew',
      holder: 'family',
      filedBeforeFamilyRule: false,
    },
    renewal: { receiptIssuedOn: '2025-08-01', purpose: 'family-reunification' },
  },
  {
    simulationDate: '2026-01-10',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2023-07-01', to: '2025-06-30' }],
    trips: [],
    renewal: { receiptIssuedOn: '2025-10-23', purpose: 'family-reunification' },
  },
  {
    simulationDate: '2026-11-23',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    renewal: { paymentProofIssuedOn: '2026-10-01' },
  },
  {
    simulationDate: '2027-03-02',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    residence: { statusCancellation: 'clear' },
    investment: { investment: { kind: 'jobs' } },
    renewal: {
      filedOn: '2026-11-01',
      receiptIssuedOn: '2026-11-23',
      releasedOn: '2026-10-01',
      purpose: 'study',
    },
  },
  {
    simulationDate: '2028-07-01',
    route: 'stateless',
    permits: [{ kind: 'golden-visa', from: '2014-10-23', to: '2017-10-23' }],
    trips: [],
    freeMovement: {
      basis: 'early-worker',
      earlyWorker: { reason: 'permanent-disability' },
    },
    birthDate: '2025-12-04',
    pendingApplication: '2024-05-19',
    residenceApplied: '2028-09-08',
    permanentOperation: 'replace',
  },
  {
    simulationDate: '2026-11-23',
    route: 'stateless',
    permits: [
      { kind: 'eu-long-term', from: '2021-02-01' },
      { kind: 'ari-permanent', from: '2016-08-19' },
    ],
    trips: [],
    residence: {
      means: { region: 'madeira', otherAdults: 5, dependantChildren: 2 },
    },
    partner: { kind: 'civil-partnership' },
    pendingApplication: '2024-01-09',
  },
  {
    simulationDate: '2026-11-23',
    route: 'other',
    permits: [{ kind: 'permanent', from: '2025-06-01' }],
    trips: [],
    pendingApplication: '2026-01-15',
    permanentOperation: 'replace',
    longTerm: { basis: 'blue-card' },
    investment: { investment: { kind: 'research' } },
    freeMovement: {
      basis: 'early-worker',
      earlyWorker: { reason: 'retirement' },
    },
    partner: { pendingApplication: '2026-01-15' },
    nationality: { crime: { record: 'conviction', years: 2 } },
  },
  {
    simulationDate: '2026-11-23',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    investment: { investment: { kind: 'legacy' } },
    freeMovement: { basis: 'early-family' },
    partner: { pendingApplication: '2026-05-19' },
  },
  {
    simulationDate: '2026-11-23',
    route: 'stateless',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    longTerm: { basis: 'international-protection' },
    investment: { holder: 'family' },
    freeMovement: { basis: 'retained-family' },
    partner: { kind: 'civil-partnership' },
  },
  {
    simulationDate: '2026-11-23',
    route: 'eu',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    residence: {
      means: { region: 'madeira', otherAdults: 5, dependantChildren: 2 },
    },
    longTerm: { operation: 'recover' },
    investment: { investment: { kind: 'company' } },
    freeMovement: { permanentRightAcquiredOn: '2022-07-19' },
  },
  {
    simulationDate: '2026-05-20',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    residence: {
      means: { region: 'azores', otherAdults: 1, dependantChildren: 12 },
    },
    investment: { operation: 'grant' },
  },
  {
    simulationDate: '2025-01-01',
    route: 'cplp',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    investment: { operation: 'grant', investment: { kind: 'culture' } },
    partner: { kind: 'civil-partnership' },
  },
  {
    simulationDate: '2026-11-23',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    investment: { investment: { kind: 'fund' } },
  },
  {
    simulationDate: '2026-05-20',
    route: 'eu',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    nationality: { language: { kind: 'pan' } },
    pendingApplication: '2026-01-01',
    residenceApplied: '2014-02-01',
  },
  {
    simulationDate: '2026-10-01',
    route: 'cplp',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    investment: { operation: 'renew' },
    freeMovement: { operation: 'retain' },
  },
  {
    simulationDate: '2026-11-23',
    route: 'other',
    permits: [{ kind: 'eu-long-term', from: '2011-04-09' }],
    trips: [],
    longTerm: { operation: 'grant' },
  },
  {
    simulationDate: '2025-01-01',
    route: 'other',
    permits: [{ kind: 'golden-visa', from: '2014-07-17' }],
    trips: [{ departed: '2014-09-11', returned: '2015-04-28' }],
  },
  {
    simulationDate: '2025-01-01',
    route: 'stateless',
    permits: [{ kind: 'eu-long-term', from: '2023-10-07' }],
    trips: [{ departed: '2017-10-02', returned: '2025-01-21' }],
    nationality: { language: { kind: 'ciple' } },
  },
  {
    simulationDate: '2026-11-23',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    residence: { statusCancellation: 'pending' },
    investment: { investment: { kind: 'company' } },
  },
  {
    simulationDate: '2026-05-20',
    route: 'eu',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    residence: { statusCancellation: 'pending' },
  },
  {
    simulationDate: '2027-03-02',
    route: 'cplp',
    permits: [{ kind: 'temporary', from: '2014-10-23' }],
    trips: [{ departed: '2014-02-24', returned: '2026-05-19' }],
  },
  {
    simulationDate: '2030-01-01',
    route: 'eu',
    permits: [{ kind: 'temporary', from: '2015-10-01' }],
    trips: [],
    renewal: { purpose: 'blue-card' },
  },
  {
    simulationDate: '2026-11-23',
    route: 'eea',
    permits: [{ kind: 'ari-permanent', from: '2019-10-09' }],
    trips: [],
  },
  {
    simulationDate: '2028-07-01',
    route: 'stateless',
    permits: [{ kind: 'temporary', from: '2015-10-01' }],
    trips: [],
    nationality: {
      statelessRecognized: true,
      statelessRecognitionBasis: 'lei-47-2026',
    },
  },
  {
    simulationDate: '2026-05-20',
    route: 'eu',
    permits: [
      { kind: 'study', from: '2020-05-20', to: '2023-05-20' },
      { kind: 'permanent', from: '2024-02-21' },
    ],
    trips: [],
    pendingApplication: '2024-04-01',
    residenceApplied: '2026-05-20',
  },
  {
    simulationDate: '2026-11-23',
    route: 'eea',
    permits: [{ kind: 'temporary', from: '2015-10-01', to: '2027-01-22' }],
    trips: [],
    freeMovement: { basis: 'retained-family', relationship: 'other-family' },
  },
  // Filed under the current law: the residence at filing decides (task 252).
  ...(['cplp', 'stateless'] as const).map((route): PtFullRequest => ({
    simulationDate: '2026-11-23',
    route,
    permits: [{ kind: 'temporary', from: '2015-10-01' }],
    trips: [],
    pendingApplication: '2026-10-01',
  })),
  // Under the nationality regulation as amended from 2027-01-01 (task 252).
  {
    simulationDate: '2027-02-01',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2015-10-01' }],
    trips: [],
    nationality: {
      means: { region: 'madeira', otherAdults: 0, dependantChildren: 0 },
    },
    partner: { kind: 'civil-partnership' },
  },
  {
    simulationDate: '2027-02-01',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2015-10-01' }],
    trips: [],
    nationality: {
      means: { region: 'azores', otherAdults: 0, dependantChildren: 0 },
    },
  },
  // AIMA's notice on cards during a renewal (task 261).
  {
    simulationDate: '2026-12-18',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2023-07-01', to: '2025-06-30' }],
    trips: [],
    renewal: {
      receiptIssuedOn: '2026-10-01',
      paymentProofIssuedOn: '2026-10-01',
    },
  },
  // An application filed too early, while a lapsed card's renewal is pending:
  // a new one may now have the years (task 261).
  {
    simulationDate: '2026-12-18',
    route: 'cplp',
    permits: [{ kind: 'temporary', from: '2019-11-15', to: '2026-01-01' }],
    trips: [],
    pendingApplication: '2026-10-01',
    renewal: { receiptIssuedOn: '2025-12-01' },
  },
  // Time after a card ended that counts on the other grounds (task 264): the
  // longer right of residence of a card that ended by 2025-06-30, the six
  // months of a later one, and a visa that ended before the first card. Not
  // yet filed, and filed too early.
  ...(
    [
      [
        { kind: 'temporary', from: '2019-07-01', to: '2024-03-01' },
        { kind: 'temporary', from: '2025-06-01', to: '2027-05-31' },
      ],
      [{ kind: 'temporary', from: '2019-07-01', to: '2026-08-01' }],
      [
        { kind: 'visa', from: '2020-01-01', to: '2020-04-30' },
        { kind: 'temporary', from: '2020-12-01' },
      ],
    ] satisfies PtFullRequest['permits'][]
  ).flatMap((permits) =>
    [undefined, '2026-06-10'].map((pendingApplication): PtFullRequest => ({
      simulationDate: '2026-12-18',
      route: 'cplp',
      permits,
      trips: [],
      pendingApplication,
    })),
  ),
  // Protection whose residence an absence interrupted, with no permit entered
  // for the time since (task 284).
  {
    simulationDate: '2026-12-26',
    route: 'other',
    permits: [],
    trips: [{ departed: '2021-05-01', returned: '2022-01-10' }],
    longTerm: {
      basis: 'international-protection',
      qualifyingProtectionGranted: true,
      protectionApplicationDate: '2019-03-01',
    },
  },
  // The permits held while a claim for protection is decided and once it is
  // granted (task 290), under the current nationality law and, for an
  // application pending when it came into force, under both.
  ...[undefined, '2026-03-01'].map((pendingApplication): PtFullRequest => ({
    simulationDate: '2026-12-29',
    route: 'stateless',
    permits: [
      { kind: 'protection-pending', from: '2022-01-10', to: '2024-05-31' },
      { kind: 'international-protection', from: '2024-06-01' },
    ],
    trips: [{ departed: '2023-01-10', returned: '2023-02-10' }],
    residenceApplied: '2023-12-01',
    pendingApplication,
  })),
  {
    simulationDate: '2026-12-29',
    route: 'other',
    permits: [{ kind: 'international-protection', from: '2021-06-01' }],
    // Long enough for the limits of a temporary permit, if they apply to it.
    trips: [{ departed: '2022-01-01', returned: '2022-09-01' }],
  },
  // Temporary protection, held still or before another permit, under the
  // current nationality law and with an earlier application (task 293).
  ...[undefined, '2026-03-01'].flatMap((pendingApplication) =>
    [undefined, '2025-09-01'].map((next): PtFullRequest => ({
      simulationDate: '2027-04-02',
      route: 'stateless',
      permits: [
        { kind: 'temporary-protection', from: '2022-04-01', to: '2023-03-31' },
        ...(next ? [{ kind: 'temporary' as const, from: next }] : []),
      ],
      trips: [],
      residenceApplied: '2025-06-01',
      pendingApplication,
    })),
  ),
  {
    simulationDate: '2026-12-30',
    route: 'other',
    permits: [{ kind: 'temporary-protection', from: '2022-04-01' }],
    trips: [],
  },
  // Cancelled, or an expulsion ordered with the sentence: nothing to renew.
  ...(['temporary', 'golden-visa'] as const).flatMap((kind) =>
    [
      { residencePermitCancelled: true },
      { servingSentence: true, expulsionOrdered: true },
    ].map((renewal): PtFullRequest => ({
      simulationDate: '2026-12-30',
      route: 'other',
      permits: [{ kind, from: '2025-03-01', to: '2027-02-28' }],
      trips: [],
      renewal,
    })),
  ),
  // As long abroad once it has been renewed, on a day not entered.
  ...(
    ['temporary', 'study', 'golden-visa', 'international-protection'] as const
  ).map(
    (kind): PtFullRequest => ({
      simulationDate: '2033-12-29',
      route: 'other',
      permits: [{ kind, from: '2022-04-01' }],
      trips: [{ departed: '2032-01-01', returned: '2032-09-01' }],
    }),
  ),
  // Time abroad between the fewest and the most days of 10 months.
  {
    simulationDate: '2026-12-18',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2015-10-01' }],
    trips: [
      { departed: '2022-04-30', returned: '2022-10-01' },
      { departed: '2023-01-31', returned: '2023-07-04' },
    ],
  },
  // Filed after the date of the 2027 budget, which is passed but not
  // published (task 261): each option it would change.
  ...(
    [
      undefined,
      { kind: 'research', eur: 250000, recipientQualified: true },
      { kind: 'culture', eur: 250000, recipientQualified: false },
      {
        kind: 'fund',
        eur: 500000,
        maturityYears: 5,
        portugalShare: 0.6,
        portugueseLaw: true,
      },
    ] as const
  ).map((option): PtFullRequest => ({
    simulationDate: '2027-05-02',
    route: 'other',
    permits: [{ kind: 'temporary', from: '2015-10-01' }],
    trips: [],
    investment: {
      operation: 'grant',
      realEstateExposure: false,
      investment: option,
    },
  })),
];

// Shared check groups from task 93. Fees are a budget, the obligations in an
// investment decision follow approval, the current-law time for a pending old
// application is an alternative, and receipts and absence risks are notes:
// none of them is a gap. The engine does not count them toward the status.
test('fees, approval obligations, alternatives and procedural notes are labelled apart and left out of the gaps', () => {
  const kinds = new Map<string, Set<string | undefined>>();
  for (const request of branches) {
    const draft = {
      ...pt.createDraft(),
      ...request,
      completed: true,
      targets: [...PT_TARGETS],
    } as PortugalDraft;
    for (const path of pt.run(draft, 'zh-CN').columns[0].pathways) {
      for (const check of path.checks) {
        const seen = kinds.get(check.id) ?? new Set();
        kinds.set(check.id, seen.add(check.kind));
      }
      for (const rule of gapRules(path))
        expect(['requirement', 'time']).toContain(rule.kind);
    }
  }
  const only = (ids: string[], kind: string) =>
    Object.fromEntries(ids.map((id) => [id, new Set([kind])]));
  expect(Object.fromEntries(kinds)).toMatchObject({
    ...only(
      [
        'PT-A11-EXAM-FEE',
        'PT-A11-FEE',
        'PT-B07-FEE',
        'PT-C09-FEE',
        'PT-D-FEE',
        'PT-E07',
        'PT-F09',
        'PT-G06-FEE',
      ],
      'budget',
    ),
    ...only(['PT-D10-TERMS'], 'afterApproval'),
    ...only(['PT-A02-CURRENT-ALTERNATIVE'], 'alternative'),
    ...only(
      [
        'PT-B01-CANCELLATION-RISK',
        'PT-B07-ABSENCE',
        'PT-C10-PILOT-ABSENCE',
        'PT-E01-RECEIPT',
        'PT-E01-RELEASE',
      ],
      'information',
    ),
    ...only(
      [
        'PT-A02',
        'PT-C01',
        'PT-C01-SINGLE-ABSENCE',
        'PT-C01-TOTAL-ABSENCE',
        'PT-C03',
        'PT-D07-STAY',
        'PT-D07-WINDOW',
        'PT-E01',
        'PT-F02',
        'PT-F02-EARLY-CONTINUITY',
        'PT-F02-RETENTION',
      ],
      'time',
    ),
    ...only(['PT-A11', 'PT-B06', 'PT-B04', 'PT-G01'], 'requirement'),
  });
  // Keeping or replacing a permanent title only notes the temporary period.
  expect(kinds.get('PT-B01')).toEqual(new Set(['time', 'information']));
  expect([...kinds.values()].every((set) => !set.has(undefined))).toBe(true);

  const unpaid: PortugalDraft = {
    ...permanentDraft(),
    residence: { ...residence, fees: { column: 'right', paid: false } },
  };
  const permanent = pathway(unpaid, 'PT-PERMANENT');
  expect(permanent.checks.find((c) => c.id === 'PT-B07-FEE')?.status).toBe(
    'NOT_MET',
  );
  expect(permanent.status).toBe('MET');
  expect(gapRules(permanent)).toEqual([]);
  const html = render(
    <ResultView country={pt} result={pt.run(unpaid, 'zh-CN')} draft={unpaid} />,
  );
  for (const kind of ['budget', 'information', 'requirement', 'time'] as const)
    expect(html).toContain(`· ${t(`country.check.${kind}`)}`);
});

// Task 290: beside another card the permit held while a claim for protection is
// decided is not the one to renew; alone it is.
test('the comparison renews the card that the projection renews', () => {
  const waiting = (from: string, to: string) => ({
    kind: 'protection-pending' as const,
    from,
    to,
  });
  const card = {
    kind: 'temporary' as const,
    from: '2023-01-01',
    to: '2028-12-31',
  };
  const last = waiting('2026-06-01', '2026-11-30');
  const renewed = (permits: PortugalDraft['permits']) => {
    const draft = { ...permanentDraft(), permits };
    const { renewedCards } = pt.run(draft, 'zh-CN');
    const knobs = { ...pt.whatif.initial(draft), simulationDate: '2029-06-01' };
    return pt.whatif.apply(draft, knobs, renewedCards).permits;
  };
  // Its date is cleared, and kept as that of the card before.
  const next = (row: { kind: PtPermitKind; from: string; to: string }) => ({
    kind: row.kind,
    from: row.from,
    recordedTo: row.to,
  });
  expect(renewed([card, last])).toEqual([next(card), last]);
  const alone = waiting('2024-03-01', '2027-02-28');
  expect(renewed([alone])).toEqual([next(alone)]);
  // The one issued once protection is granted is a card like any other.
  const granted = {
    kind: 'international-protection' as const,
    from: '2025-03-01',
    to: '2028-02-29',
  };
  expect(renewed([{ ...alone, to: '2025-02-28' }, granted])).toEqual([
    { ...alone, to: '2025-02-28' },
    next(granted),
  ]);
});

// Lei 23/2007 art. 85 n.º 2 a: the limits hold within each permit (task 290).
describe('time abroad across a renewal in the comparison', () => {
  const first = (kind: PtPermitKind) => ({
    kind,
    from: '2024-01-01',
    to: '2026-12-31',
  });
  const draftOf = (permits: PortugalDraft['permits']): PortugalDraft => ({
    ...permanentDraft(),
    simulationDate: '2026-12-01',
    permits,
    trips: [{ departed: '2026-10-01', returned: '2027-04-03' }],
  });
  const compared = (draft: PortugalDraft, simulationDate: string) => {
    const { renewedCards } = pt.run(draft, 'zh-CN');
    const knobs = { ...pt.whatif.initial(draft), simulationDate };
    const after = pt.whatif.apply(draft, knobs, renewedCards);
    expect(pt.whatif.validate(after, knobs)).toEqual({});
    return after;
  };
  const risk = (draft: PortugalDraft) =>
    pt
      .run(draft, 'zh-CN')
      .columns[0].pathways.flatMap(({ checks }) => checks)
      .find(({ id }) => id === 'PT-B01-CANCELLATION-RISK');

  test.each([
    'temporary',
    'study',
    'golden-visa',
    'international-protection',
  ] as const)('%s: as with the next card entered', (kind) => {
    const after = compared(draftOf([first(kind)]), '2032-04-04');
    expect(risk(after)).toMatchObject({ status: 'MET' });
    expect(risk(after)).toEqual(
      risk({
        ...draftOf([first(kind), { kind, from: '2027-01-01' }]),
        simulationDate: '2032-04-04',
      }),
    );
  });

  // Taken as renewed to a day of its own, after which the stays fall short.
  test('a golden visa renewed for years is not one permit', () => {
    const draft = {
      ...draftOf([
        { kind: 'golden-visa' as const, from: '2025-01-01', to: '2026-12-31' },
      ]),
      trips: [
        { departed: '2027-02-01', returned: '2027-07-05' },
        { departed: '2030-06-10', returned: '2030-11-05' },
        { departed: '2031-12-20', returned: '2034-01-10' },
      ],
    };
    const after = compared(draft, '2031-01-03');
    expect(after.permits).toEqual([
      {
        kind: 'golden-visa',
        from: '2025-01-01',
        to: '2034-12-31',
        recordedTo: '2026-12-31',
      },
    ]);
    expect(risk(after)!.status).toBe('MET');
  });

  test('the date of the old card stays with the answers', () => {
    const after = compared(draftOf([first('temporary')]), '2032-04-04');
    const kept = [
      { kind: 'temporary', from: '2024-01-01', recordedTo: '2026-12-31' },
    ];
    expect(after.permits).toEqual(kept);
    // In a link, and in a comparison from there.
    const linked = decodeDraft(pt, encodeDraft(pt, after))!;
    expect(linked.permits).toEqual(kept);
    expect(risk(linked)).toEqual(risk(after));
    expect(compared(linked, '2034-01-01').permits).toEqual(kept);
    for (const recordedTo of ['2026-02-30', '', 5, null])
      expect(
        pt.decodeDraft({ ...after, permits: [{ ...kept[0], recordedTo }] }),
        String(recordedTo),
      ).toBeUndefined();
  });
});

test('the policy page lists exactly the sources and pending details the engine cites', () => {
  const rules = new Map(
    pt.policy.rules['pt.current-law'].map((rule) => [rule.id, rule]),
  );
  const cited = new Map<string, { sources: string[]; pending: string[] }>();
  for (const request of branches)
    for (const locale of ['zh-CN', 'en'] as const)
      for (const path of evaluatePortugalFull({ ...request, locale }).columns[0]
        .pathways)
        for (const check of path.checks) {
          const entry = cited.get(check.id) ?? { sources: [], pending: [] };
          cited.set(check.id, entry);
          for (const source of check.sources)
            entry.sources.push(JSON.stringify(source));
          entry.pending.push(...(check.pendingDetails ?? []));
        }
  const listing = (sources: string[], pending: string[]) => ({
    sources: [...new Set(sources)].sort(),
    pending: [...new Set(pending)].sort(),
  });
  expect(
    Object.fromEntries(
      [...rules.values()].map((rule) => [
        rule.id,
        listing(
          rule.sources.map((source) => JSON.stringify(source)),
          rule.pendingDetails,
        ),
      ]),
    ),
  ).toEqual(
    Object.fromEntries(
      [...cited].map(([id, entry]) => [
        id,
        listing(entry.sources, entry.pending),
      ]),
    ),
  );
  expect(cited.size).toBe(115);

  // Only Portuguese sources appear, and each has an archived address.
  const used = new Set(
    [...rules.values()].flatMap((rule) =>
      rule.sources.map((source) => source.srcId),
    ),
  );
  expect(Object.keys(pt.policy.sourceUrls).sort()).toEqual(
    Object.keys(sourceUrls)
      .filter(
        (id) =>
          used.has(id) ||
          pt.policy.ruleSets[0].sources.some((s) => s.srcId === id) ||
          Object.values(pt.policy.parameters['pt.current-law'].values).some(
            (parameter) => parameter.sources.some((s) => s.srcId === id),
          ) ||
          pt.policy.changelog.some((change) =>
            change.sources.some((s) => s.srcId === id),
          ),
      )
      .sort(),
  );
  for (const id of Object.keys(pt.policy.sourceUrls)) {
    const n = Number(id.slice(4));
    expect(id, id).toMatch(/^SRC-\d+$/);
    expect(
      (n >= 120 && n <= 127) ||
        (n >= 470 && n <= 499) ||
        n === 542 ||
        n === 545 ||
        n === 546 ||
        n === 688 ||
        n === 690 ||
        n === 691 ||
        n === 730 ||
        n === 820 ||
        n === 844 ||
        n === 845 ||
        n === 848 ||
        n === 853 ||
        (n >= 857 && n <= 860) ||
        (n >= 873 && n <= 878),
      id,
    ).toBe(true);
  }
  for (const id of used) expect(pt.policy.sourceUrls[id], id).toBeTruthy();
});

test.each(['zh-CN', 'en'] as const)(
  'the Portugal policy page shows its title, routes and sources in %s',
  (locale) => {
    const html = render(<PortugalPolicyPage />, locale);
    expect(html).toContain(t('pt.policy.pageTitle', locale));
    expect(html).toContain(t('pt.target.partner', locale));
    expect(html).toContain('data-source="SRC-120"');
    expect(html).toContain('data-rule="PT-G01"');
    expect(html).not.toContain('data-source="SRC-001"');
    expect(html).toContain(t('pt.policy.nationalityChange', locale));
  },
);

// Shared option from task 93: nested parameters are shown with labelled
// fields, amounts in EUR (named in table headings, kept on one line elsewhere)
// and percentages instead of raw keys and bare arrays.
test.each(['zh-CN', 'en'] as const)(
  'the Portugal policy page shows nested parameters by meaning (%s)',
  (locale) => {
    const values = pt.policy.parameters['pt.current-law'].values;
    const nested = Object.entries(values).filter(
      ([, parameter]) => typeof parameter.value === 'object',
    );
    expect(nested.map(([name]) => name)).toHaveLength(30);
    for (const [name, parameter] of nested) {
      const shown = pt.policy.displayParameter?.(name, locale);
      expect(shown, name).toBeDefined();
      const raw = Object.keys(parameter.value as object);
      const keys = Array.isArray(shown)
        ? shown.flatMap((row) => Object.keys(Object(row)))
        : Object.keys(shown as object);
      for (const key of raw) expect(keys, `${name}.${key}`).not.toContain(key);
      expect(JSON.stringify(shown), name).not.toMatch(/\[\d/);
    }
    const html = render(<PortugalPolicyPage />, locale);
    // The parameter's row, up to the next parameter.
    const row = (name: string) =>
      html.match(
        new RegExp(
          `<tr data-parameter="${name}">[\\s\\S]*?(?=<tr data-parameter=|$)`,
        ),
      )![0];
    const l = (key: TranslationKey) => t(key, locale);
    const fee = row('aimaOrdinaryFees');
    for (const key of [
      'pt.param.feeItem',
      'pt.param.leftColumn',
      'pt.param.rightColumn',
    ] as const)
      expect(fee).toContain(`<th scope="col">${l(key)}</th>`);
    expect(fee).toContain(
      `<td>${l('pt.param.fee.analysis')}</td><td>133.00</td><td>99.80</td>`,
    );
    expect(row('aimaLongTermFees')).toContain(
      `<td>${l('pt.param.fee.protected')}</td><td>0.00</td><td>0.00</td>`,
    );
    expect(row('freeMovementFees')).toContain(
      `<th scope="col">${l('pt.param.amountEur')}</th>`,
    );
    expect(row('freeMovementFees')).toContain(
      `<td>${l('pt.param.olderDigital')}</td><td>15.00</td>`,
    );
    expect(row('nationalityYears')).toContain(
      `<td>${l('pt.option.route.other')}</td><td>10</td>`,
    );
    expect(row('householdWeights')).toContain(
      `${l('pt.param.firstAdult')} 100%`,
    );
    expect(row('ariFund')).toContain(
      `${l('pt.param.minimumTransfer')} EUR\u00a0500,000`,
    );
    expect(row('minimumWage2026')).toContain(
      `${l('pt.option.region.mainland')} EUR\u00a0920`,
    );
    // No Portuguese parameter is a calendar year; amounts keep their groups.
    expect(row('ariResearchEur')).toContain('500,000');
  },
);

storedReadbackCases(pt, () => permanentDraft(), {
  'the trips list is an object': (draft) => {
    draft.trips = {};
  },
  'a target is unknown': (draft) => {
    draft.targets = ['permanent', 'x'];
  },
});

function enumAnswers(
  fields: PortugalField[],
  path: (string | number)[],
): { path: (string | number)[]; multi: boolean }[] {
  return fields.flatMap((field) => {
    const answer = [...path, field.name];
    if (field.type === 'group') return enumAnswers(field.fields, answer);
    if (field.type === 'list') return enumAnswers(field.fields, [...answer, 0]);
    if (field.type === 'choice' || field.type === 'multi')
      return [{ path: answer, multi: field.type === 'multi' }];
    return [];
  });
}

const portugalEnumAnswers = new Map(
  portugalSteps
    .flatMap(({ sections }) =>
      sections.flatMap(({ fields, path }) => enumAnswers(fields, [...path])),
    )
    .map((answer) => [answer.path.join('.'), answer] as const),
);

test.each([
  ['targets', { path: ['targets'], multi: true }] as const,
  ...portugalEnumAnswers,
])(
  'Portugal rejects empty and unknown enum values at decode for %s',
  (_name, { path, multi }) => {
    const base = permanentDraft({ kind: 'permanent', from: '2026-11-01' });
    for (const invalid of ['', 'unknown-answer']) {
      const draft = structuredClone(base) as unknown as Record<string, unknown>;
      let record = draft;
      for (const [index, key] of path.slice(0, -1).entries()) {
        const next = typeof path[index + 1] === 'number' ? [] : {};
        record = (record[key] ??= next) as Record<string, unknown>;
      }
      record[path.at(-1)!] = multi ? [invalid] : invalid;
      expect(pt.decodeDraft(draft), invalid).toBeUndefined();
      const link = Buffer.from(
        JSON.stringify({ country: 'pt', v: 1, draft }),
      ).toString('base64url');
      expect(decodeDraft(pt, link), invalid).toBeUndefined();
    }
  },
);

test('Portugal rejects a blank family integration answer before assessing a completed link', () => {
  const draft = {
    ...permanentDraft(),
    targets: ['renewal'],
    renewal: {
      purpose: 'family-reunification',
      familyKnowledgeAccepted: true,
      familyMeansWithoutSupport: true,
    },
  };
  const link = (extra: object) =>
    Buffer.from(
      JSON.stringify({
        country: 'pt',
        v: 1,
        draft: { ...draft, renewal: { ...draft.renewal, ...extra } },
      }),
    ).toString('base64url');
  expect(
    readPageResult(pt, 'en', link({ familyMeasures: '' }), 'refresh').result,
  ).toBeUndefined();
  for (const [extra, expected] of [
    [{}, 'UNKNOWN'],
    [{ familyMeasures: 'not-completed' }, 'NOT_MET'],
    [{ familyMeasures: 'completed' }, 'MET'],
    [{ familyMeasures: 'exempted' }, 'MET'],
  ] as const) {
    const result = readPageResult(pt, 'en', link(extra), 'refresh').result;
    const family = result?.columns[0].pathways[0].checks.find(
      ({ id }) => id === 'PT-E06-FAMILY',
    );
    expect(family?.status).toBe(expected);
  }
});

// Task 141 fields (merged from main) go through the shared readback check: an
// unknown stateless recognition basis is rejected locally and in a link.
test('an unknown stateless recognition basis is not read back', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, json: string) => storage.set(key, json),
  });
  const base = partnerDraft(['naturalisation', 'partner']);
  const draft = {
    ...base,
    route: 'stateless',
    nationality: {
      ...base.nationality,
      statelessRecognized: true,
      statelessRecognitionBasis: 'x',
    },
  } as unknown as PortugalDraft;
  expect(pt.decodeDraft(draft)).toBeUndefined();
  const link = Buffer.from(
    JSON.stringify({ country: 'pt', v: 1, draft }),
    'utf8',
  ).toString('base64url');
  expect(decodeDraft(pt, link)).toBeUndefined();
  storage.set('pt-immigration-draft-v1', JSON.stringify(draft));
  expect(draftStorage(pt)).toMatchObject({ draft: undefined, rejected: true });
});

test.each([
  {
    name: 'ordinary without a filing date',
    evidence: 'renewal',
    target: 'renewal',
    page: 6,
    id: 'PT-E06-FAMILY-HOUSING',
    path: 'PT-TEMPORARY-RENEWAL',
    filedOn: undefined,
    inferred: false,
  },
  {
    name: 'ordinary with a filing date',
    evidence: 'renewal',
    target: 'renewal',
    page: 6,
    id: 'PT-E06-FAMILY-HOUSING',
    path: 'PT-TEMPORARY-RENEWAL',
    filedOn: '2026-11-21',
    inferred: false,
  },
  {
    name: 'explicit ARI renewal',
    evidence: 'investment',
    target: 'investment',
    page: 5,
    id: 'PT-D08-FAMILY-HOUSING',
    path: 'PT-GOLDEN-VISA',
    filedOn: undefined,
    inferred: false,
  },
  {
    name: 'renewal inferred from an ARI card',
    evidence: 'investment',
    target: 'investment',
    page: 5,
    id: 'PT-D08-FAMILY-HOUSING',
    path: 'PT-GOLDEN-VISA',
    filedOn: undefined,
    inferred: true,
  },
] as const)(
  'refugee sponsor scope, share payload and local retention for $name',
  ({ evidence, target, page, id, path, filedOn, inferred }) => {
    const family = {
      familyHousing: 'not-met',
      familyMeansWithoutSupport: false,
      familyMeasures: 'completed',
      familyKnowledgeAccepted: true,
    } as const;
    const base: PortugalDraft = {
      ...permanentDraft(
        inferred ? { kind: 'golden-visa', from: '2024-01-23' } : undefined,
      ),
      completed: !inferred,
      step: page,
      targets: [target],
      renewal: {
        purpose: 'family-reunification',
        ...(filedOn && { filedOn }),
        ...family,
      },
      investment: {
        operation: inferred ? undefined : 'renew',
        holder: 'family',
        filedBeforeFamilyRule: false,
        ...family,
      },
    };
    const date = filedOn ?? base.simulationDate;
    const answer = { recognised: true, assessedOn: date };
    const filled = {
      ...base,
      [evidence]: { ...base[evidence], familyRefugeeSponsor: answer },
    };
    const fieldId = `pt-${evidence}-familyRefugeeSponsor`;
    const payload = (draft: PortugalDraft) =>
      (
        JSON.parse(
          Buffer.from(encodeDraft(pt, draft), 'base64url').toString('utf8'),
        ).draft as PortugalDraft
      )[evidence];
    const checks = (draft: PortugalDraft) => pathway(draft, path).checks;
    const status = (draft: PortugalDraft) =>
      checks(draft).find((check) => check.id === id);
    const moveDate = (draft: PortugalDraft, nextDate: string) =>
      edit(
        draft,
        filedOn ? 'pt-renewal-filedOn' : 'pt-simulationDate',
        nextDate,
      );
    const moved = moveDate(filled, '2026-11-22');
    const before = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => before.get(key) ?? null,
      setItem: (key: string, value: string) => before.set(key, value),
    });
    expect(draftStorage(pt, edit(base, fieldId, 'yes')).available).toBe(true);
    expect(draftStorage(pt).draft?.[evidence]).toEqual(filled[evidence]);
    expect(draftStorage(pt, moved).available).toBe(true);
    expect(draftStorage(pt).draft?.[evidence]).toEqual(moved[evidence]);
    expect(moved[evidence].familyRefugeeSponsor).toEqual(answer);
    expect(status(moveDate(moved, date))).toEqual(status(filled));

    for (const [savedAnswer, selected, wanted, changedDate] of [
      [answer, 'yes', 'MET'],
      [{ ...answer, recognised: false }, 'no', 'NOT_MET'],
      [undefined, '', 'UNKNOWN'],
      [{ recognised: true }, '', 'UNKNOWN'],
      [{ recognised: false }, '', 'UNKNOWN'],
      [answer, '', 'UNKNOWN', true],
      [{ ...answer, recognised: false }, '', 'UNKNOWN', true],
    ] as const) {
      const dated = changedDate ? moved : base;
      const draft = {
        ...dated,
        [evidence]: { ...dated[evidence], familyRefugeeSponsor: savedAnswer },
      };
      const html = step(draft);
      const select = html.match(
        new RegExp(`<select[^>]*id="${fieldId}"[^>]*>(.*?)</select>`),
      )?.[1];
      expect(select).toContain(`value="${selected}" selected=""`);
      for (const key of [
        'familyHousing',
        'familyMeansWithoutSupport',
      ] as const) {
        expect(html.includes(`id="pt-${evidence}-${key}"`)).toBe(
          selected !== 'yes',
        );
        expect(payload(draft)[key]).toEqual(
          selected === 'yes' ? undefined : family[key],
        );
      }
      const expectedAnswer = selected === '' ? undefined : savedAnswer;
      expect(payload(draft).familyRefugeeSponsor).toEqual(expectedAnswer);
      const read = decodeDraft(pt, encodeDraft(pt, draft));
      expect(read?.[evidence].familyRefugeeSponsor).toEqual(expectedAnswer);
      expect(status(read!)?.status).toBe(wanted);
      expect(status(draft)?.status).toBe(wanted);
      expect(
        checks(draft).find(
          ({ id: checkId }) => checkId === id.replace('-HOUSING', ''),
        )?.status,
      ).toBe(wanted);
      for (const key of [
        'familyMeasures',
        'familyKnowledgeAccepted',
      ] as const) {
        expect(html).toContain(`id="pt-${evidence}-${key}"`);
        expect(payload(draft)[key]).toBe(family[key]);
      }
    }
    expect(status(filled)).toMatchObject({ status: 'MET', applicable: false });
    expect(gapRules(pathway(filled, path)).map(({ id }) => id)).not.toContain(
      id,
    );
    expect(status(base)).toMatchObject({
      status: 'UNKNOWN',
      pendingDetails: ['PD-441', 'PD-560'],
    });
    expect(status(base)?.explanation).toContain(
      `模拟采用的参考日期（${date}）`,
    );

    const excused = edit(base, `pt-${evidence}-familyNotAttributable`, 'yes');
    for (const key of Object.keys(family)) {
      expect(step(excused)).not.toContain(`id="pt-${evidence}-${key}"`);
      expect(payload(excused)).not.toHaveProperty(key);
      expect(excused[evidence]).toHaveProperty(key);
    }
    expect(status(excused)).toMatchObject({ status: 'MET' });

    const historical = {
      ...filled,
      simulationDate: '2025-10-22',
      completed: false,
    };
    expect(
      status(
        pt.whatif.apply(historical, {
          ...pt.whatif.initial(historical),
          simulationDate: base.simulationDate,
        }),
      ),
    ).toEqual(status(filled));
    if (!filedOn)
      expect(
        status(
          pt.whatif.apply(filled, {
            ...pt.whatif.initial(filled),
            simulationDate: '2026-11-22',
          }),
        )?.status,
      ).toBe('UNKNOWN');

    const hidden =
      evidence === 'renewal'
        ? {
            ...filled,
            renewal: { ...filled.renewal, purpose: 'employment' as const },
          }
        : {
            ...filled,
            investment: { ...filled.investment, holder: 'investor' as const },
          };
    for (const draft of [
      hidden,
      { ...filled, route: 'eu' as const },
      historical,
      ...(evidence === 'investment'
        ? [
            ...[true, undefined].map((filedBeforeFamilyRule) => ({
              ...filled,
              investment: { ...filled.investment, filedBeforeFamilyRule },
            })),
            ...(['grant', 'convert', 'replace-permanent'] as const).map(
              (operation) => ({
                ...filled,
                investment: { ...filled.investment, operation },
              }),
            ),
            ...(inferred
              ? [
                  {
                    ...filled,
                    permits: [
                      { kind: 'golden-visa' as const, from: '2026-11-24' },
                    ],
                  },
                  {
                    ...filled,
                    permits: [
                      ...filled.permits!,
                      { kind: 'ari-permanent' as const, from: '2026-11-21' },
                    ],
                  },
                ]
              : []),
          ]
        : []),
    ]) {
      expect(step(draft)).not.toContain(`id="${fieldId}"`);
      expect(
        activePortugalAnswers(draft)[evidence].familyRefugeeSponsor,
      ).toBeUndefined();
      expect(payload(draft)).not.toHaveProperty('familyRefugeeSponsor');
      const { [evidence]: original } = draft;
      const { familyRefugeeSponsor, ...withoutAnswer } = original;
      expect(familyRefugeeSponsor).toEqual(answer);
      const { route, permits, trips } = draft;
      const request = {
        ...draft,
        route: route!,
        permits: permits!,
        trips: trips!,
      };
      expect(evaluatePortugalFull(request)).toEqual(
        evaluatePortugalFull({ ...request, [evidence]: withoutAnswer }),
      );
    }
  },
);

test('ordinary refugee sponsor evidence follows the filing date when the simulation date changes', () => {
  const draft: PortugalDraft = {
    ...permanentDraft(),
    targets: ['renewal'],
    step: 6,
    renewal: {
      purpose: 'family-reunification',
      filedOn: '2025-10-23',
      familyHousing: 'not-met',
      familyRefugeeSponsor: { recognised: true, assessedOn: '2025-10-23' },
    },
  };
  const check = (input: PortugalDraft) =>
    pathway(input, 'PT-TEMPORARY-RENEWAL').checks.find(
      ({ id }) => id === 'PT-E06-FAMILY-HOUSING',
    );
  expect(check({ ...draft, simulationDate: '2026-11-24' })?.applicable).toBe(
    false,
  );
  const changedFiling = edit(draft, 'pt-renewal-filedOn', '2025-10-24');
  expect(changedFiling.renewal.familyRefugeeSponsor).toEqual(
    draft.renewal.familyRefugeeSponsor,
  );
  expect(check(changedFiling)?.status).toBe('UNKNOWN');
  expect(
    check({ ...draft, renewal: { ...draft.renewal, filedOn: '2025-10-22' } }),
  ).toBeUndefined();
});

test('local result comparisons can reuse retained family answers after changing the date', () => {
  const draft: PortugalDraft = {
    ...permanentDraft(),
    targets: ['renewal'],
    step: 6,
    renewal: {
      purpose: 'family-reunification',
      familyHousing: 'meets',
      familyMeansWithoutSupport: true,
      familyMeasures: 'completed',
      familyKnowledgeAccepted: true,
      familyRefugeeSponsor: { recognised: true, assessedOn: '2026-11-23' },
    },
  };
  const storage = new Map([['pt-immigration-draft-v1', JSON.stringify(draft)]]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const encoded = encodeDraft(pt, draft);
  const hash = whatIfDraftHash(pt, draft);
  const local = readWhatIfDraft(pt, hash).draft!;
  expect(local).toEqual(draft);
  const shared = readWhatIfDraft(pt, `#s=${encoded}`).draft!;
  const legacy = readWhatIfDraft(pt, `#draft=${encoded}`).draft!;
  storage.clear();
  const withoutSnapshot = readWhatIfDraft(pt, hash).draft!;
  expect(shared.renewal.familyHousing).toBeUndefined();
  expect(legacy).toEqual(shared);
  expect(withoutSnapshot).toEqual(shared);
  for (const [input, expected] of [
    [local, 'MET'],
    [shared, 'UNKNOWN'],
  ] as const) {
    const changed = pt.whatif.apply(input, {
      ...pt.whatif.initial(input),
      simulationDate: '2026-11-24',
    });
    const assessed = pathway(changed, 'PT-TEMPORARY-RENEWAL');
    for (const id of ['PT-E06-FAMILY', 'PT-E06-FAMILY-HOUSING'])
      expect(assessed.checks.find((check) => check.id === id)).toMatchObject({
        status: expected,
      });
  }
});

test.each(['', 'unknown', 'subsidiary-protection'])(
  'refugee sponsor rejects the invalid enum %j in incomplete drafts and links',
  (recognised) => {
    const field = { recognised, assessedOn: '2026-11-23' };
    const draft = {
      ...permanentDraft(),
      step: 6,
      completed: false,
      targets: ['renewal'],
      renewal: { purpose: 'employment', familyRefugeeSponsor: field },
    };
    expect(pt.decodeDraft(draft)).toBeUndefined();
    const link = Buffer.from(
      JSON.stringify({ country: 'pt', v: 1, draft }),
    ).toString('base64url');
    expect(decodeDraft(pt, link)).toBeUndefined();
  },
);

test('the forward questionnaire asks about housing before selecting long-term recovery', () => {
  const advance = (draft: PortugalDraft) => {
    expect(pt.validateStep(draft)).toEqual({});
    const steps = portugalStepList(draft);
    const position = steps.findIndex(({ step }) => step === draft.step);
    return { ...draft, step: steps[position + 1].step };
  };
  const history = advance({
    ...pt.createDraft(),
    simulationDate: '2026-11-23',
    route: 'other',
    targets: ['long-term'],
  });
  expect(step(history)).toContain('id="pt-permits"');
  const housing = advance({
    ...history,
    permits: [{ kind: 'eu-long-term', from: '2021-01-01', to: '2026-01-01' }],
    trips: [],
  });
  expect(housing.longTerm.operation).toBeUndefined();
  expect(step(housing)).toContain('id="pt-residence-accommodation"');
  const procedure = advance(
    edit({ ...housing, residence }, 'pt-residence-tax', 'compliant'),
  );
  expect(activePortugalAnswers(procedure).residence.accommodation).toBeUndefined();
  expect(step(procedure)).toContain('id="pt-longTerm-operation"');
  const recovery = { ...procedure, longTerm: { operation: 'recover' as const } };
  expect(step(recovery)).toContain('id="pt-longTerm-lossReason"');
  const submitted: PortugalDraft = {
    ...recovery,
    longTerm: { ...recovery.longTerm, lossReason: 'absence' },
    completed: true,
  };
  for (const { step } of portugalStepList(submitted))
    expect(pt.validateStep({ ...submitted, step })).toEqual({});

  const saved = pt.decodeDraft(submitted, true);
  const encoded = encodeDraft(pt, submitted);
  const shares = ['#s=', '#draft='].map(
    (prefix) => linkedResultDraft(pt, prefix + encoded)?.draft,
  );
  for (const draft of [saved, ...shares]) {
    expect(draft?.completed).toBe(true);
    expect(draft?.residence.accommodation).toBe('documented');
    const result = pathway(draft!, 'PT-EU-LONG-TERM');
    expect(result.status).toBe('MET');
    expect(result.checks).toContainEqual(
      expect.objectContaining({ id: 'PT-C06', status: 'MET' }),
    );
  }
});

test.each([
  ['ARI grant', { targets: ['investment'], investment: { operation: 'grant' } }, true],
  ['ARI renewal', { targets: ['investment'], investment: { operation: 'renew', holder: 'investor' } }, true],
  ['ARI family renewal inferred from a card', {
    targets: ['investment'],
    completed: false,
    permits: [{ kind: 'golden-visa', from: '2024-01-23' }],
    investment: { holder: 'family', filedBeforeFamilyRule: false },
  }, true],
  ['ARI conversion to permanent residence', {
    targets: ['investment'], investment: { operation: 'convert' },
  }, true],
  ['ARI conversion with permanent residence already held', {
    targets: ['investment'],
    permits: [{ kind: 'permanent', from: '2024-01-23' }],
    investment: { operation: 'convert' },
  }, false],
  ['ARI permanent card replacement', {
    targets: ['investment'], investment: { operation: 'replace-permanent' },
  }, false],
  ['ARI with a permanent card before selection', {
    targets: ['investment'],
    completed: false,
    permits: [{ kind: 'ari-permanent', from: '2024-01-23' }],
  }, false, true],
  ['permanent residence grant', { targets: ['permanent'], permanentOperation: 'grant' }, true],
  ['permanent card replacement', { targets: ['permanent'], permanentOperation: 'replace' }, false],
  ['permanent residence retention', { targets: ['permanent'], permanentOperation: 'retain' }, false],
  ['long-term residence grant', { targets: ['long-term'], longTerm: { operation: 'grant' } }, true],
  ['long-term residence recovery', { targets: ['long-term'], longTerm: { operation: 'recover' } }, true],
  ['long-term card replacement', { targets: ['long-term'], longTerm: { operation: 'replace' } }, false],
  ['long-term residence retention', { targets: ['long-term'], longTerm: { operation: 'retain' } }, false],
  ['long-term residence with an old card before selection', {
    targets: ['long-term'],
    permits: [{ kind: 'eu-long-term', from: '2024-01-23' }],
  }, false, true],
  ['ordinary renewal alongside card replacement', {
    targets: ['renewal', 'investment'],
    investment: { operation: 'replace-permanent' },
  }, true],
] satisfies [name: string, procedure: Partial<PortugalDraft>, assessed: boolean, visibleBeforeSelection?: boolean][])(
  '%s shows and shares general housing as appropriate for the procedure',
  (_name, procedure, assessed, visibleBeforeSelection: boolean = false) => {
    const draft = { ...permanentDraft(), ...procedure };
    const question = t('pt.field.accommodation', 'zh-CN');
    expect(step(draft).includes(question)).toBe(assessed || visibleBeforeSelection);
    const stored = {
      ...edit(draft, 'pt-residence-tax', 'compliant'),
      completed: draft.completed,
    };
    expect(stored.residence.accommodation).toBe('documented');
    const encoded = encodeDraft(pt, stored);
    const { draft: payload } = JSON.parse(
      Buffer.from(encoded, 'base64url').toString(),
    );
    expect(payload.residence?.accommodation).toBe(assessed ? 'documented' : undefined);
    const read = linkedResultDraft(pt, '#s=' + encoded)?.draft;
    expect(read).toBeDefined();
    expect(pt.run(read!, 'en')).toEqual(pt.run(draft, 'en'));
  },
);

test('a local comparison restores housing when the date changes the inferred procedure', () => {
  const draft = permanentDraft({ kind: 'permanent', from: '2026-11-01' });
  expect(step(draft)).not.toContain(t('pt.field.accommodation', 'zh-CN'));
  expect(encodeDraft(pt, draft)).toBe(encodeDraft(pt, {
    ...draft, residence: { ...draft.residence, accommodation: undefined },
  }));
  const changed = pt.whatif.apply(draft, {
    ...pt.whatif.initial(draft),
    simulationDate: '2026-10-31',
  });
  expect(pathway(changed, 'PT-PERMANENT').checks).toContainEqual(
    expect.objectContaining({ id: 'PT-B04', status: 'MET' }),
  );
  expect(draft.residence.accommodation).toBe('documented');
});

test.each([
  ['documented', 'MET'],
  ['alternative-proof', 'UNKNOWN'],
  ['none', 'NOT_MET'],
  [undefined, 'UNKNOWN'],
] as const)(
  'both family renewal procedures keep general housing %s at %s when art. 101(4) applies',
  (accommodation, status) => {
    for (const target of ['renewal', 'investment'] as const) {
      for (const recognised of [false, true, undefined]) {
        const ari = target === 'investment';
        const family = {
          familyNotAttributable: true,
          familyHousing: 'not-met' as const,
          ...(recognised !== undefined && {
            familyRefugeeSponsor: { recognised, assessedOn: '2026-11-23' },
          }),
        };
        const draft: PortugalDraft = {
          ...permanentDraft(ari ? {
            kind: 'golden-visa', from: '2024-01-23', to: '2026-12-31',
          } : undefined),
          targets: [target],
          residence: { ...residence, accommodation },
          renewal: ari ? {} : {
            ...family,
            purpose: 'family-reunification',
            purposeEvidence: true,
          },
          investment: ari ? {
            ...family,
            operation: 'renew',
            holder: 'family',
            filedBeforeFamilyRule: false,
          } : {},
        };
        expect(step(draft)).toContain(t('pt.field.accommodation', 'zh-CN'));
        const stored = {
          ...edit(draft, 'pt-residence-tax', 'compliant'),
          completed: true,
        };
        expect(stored.residence.accommodation).toBe(accommodation);
        expect(stored[target].familyHousing).toBe('not-met');

        const encoded = encodeDraft(pt, stored);
        const { draft: payload } = JSON.parse(
          Buffer.from(encoded, 'base64url').toString(),
        );
        expect(payload.residence?.accommodation).toBe(accommodation);
        expect(payload[target]).not.toHaveProperty('familyHousing');
        expect(payload[target].familyRefugeeSponsor).toEqual(family.familyRefugeeSponsor);

        const pathId = ari ? 'PT-GOLDEN-VISA' : 'PT-TEMPORARY-RENEWAL';
        const current = pathway(stored, pathId);
        const familyId = ari ? 'PT-D08-FAMILY' : 'PT-E06-FAMILY';
        expect(current.checks).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ id: ari ? 'PT-D02-HOUSING' : 'PT-E03', status }),
            expect.objectContaining({ id: familyId, status: 'MET' }),
            expect.objectContaining({ id: familyId + '-HOUSING', status: 'MET' }),
          ]),
        );
        if (status === 'NOT_MET') expect(current.status).toBe('NOT_MET');
        for (const prefix of ['#s=', '#draft=']) {
          const read = linkedResultDraft(pt, prefix + encoded)!.draft!;
          expect(pathway(read, pathId)).toEqual(current);
        }
      }
    }
  },
);

test('PD-560 result notice distinguishes the simulation date evidence from AIMA’s timing after filing', () => {
  const draft: PortugalDraft = {
    ...permanentDraft(),
    targets: ['renewal'],
    renewal: {
      purpose: 'family-reunification',
      filedOn: '2025-10-23',
      familyHousing: 'not-met',
      familyRefugeeSponsor: { recognised: true, assessedOn: '2026-11-23' },
    },
  };
  const housing = pathway(draft, 'PT-TEMPORARY-RENEWAL').checks.find(
    ({ id }) => id === 'PT-E06-FAMILY-HOUSING',
  );
  expect(housing).toMatchObject({ status: 'UNKNOWN', pendingDetails: ['PD-441', 'PD-560'] });
  for (const [locale, notice] of [
    ['en', 'the law does not specify which date AIMA uses'],
    ['zh-CN', '法条未规定 AIMA 应按哪一天核查'],
  ] as const) {
    const view = (input: PortugalDraft) =>
      render(<ResultView country={pt} result={pt.run(input, locale)} draft={input} />, locale);
    expect(view(draft)).toContain(notice);
    expect(view({
      ...draft,
      renewal: { ...draft.renewal, familyRefugeeSponsor: { recognised: true, assessedOn: '2025-10-23' } },
    })).toContain(notice);
    expect(view({ ...draft, renewal: { purpose: 'employment' } })).not.toContain(notice);
  }
});

// Task 252: DL 234/2026 (SRC-820) amends the nationality regulation from
// 2027-01-01. Its questions are asked, and its answers count, only for an
// assessment under it.
const amendedDraft = (patch: Partial<PortugalDraft> = {}): PortugalDraft => {
  const draft = partnerDraft(['naturalisation', 'partner']);
  return {
    ...draft,
    simulationDate: '2027-01-01',
    permits: [{ kind: 'temporary', from: '2012-01-01' }],
    nationality: {
      ...draft.nationality,
      language: { kind: 'ciple' },
      declaration: 'completed',
    },
    partner: { ...draft.partner, relationshipFrom: '2020-01-01' },
    ...patch,
  };
};
const statusOf = (draft: PortugalDraft, id: string) =>
  pt
    .run(draft, 'en')
    .columns[0].pathways.flatMap(({ checks }) => checks)
    .find((check) => check.id === id)?.status;

test('the amended nationality regulation asks its questions from 2027-01-01', () => {
  const shown = (draft: PortugalDraft, ids: string[]) => {
    const html = [2, 3, 8]
      .filter((n) => portugalStepList(draft).some(({ step }) => step === n))
      .map((n) => step({ ...draft, step: n }))
      .join('');
    expect(html).not.toMatch(/\{\w+\}/);
    return ids.filter((id) => html.includes(`id="pt-${id}"`));
  };
  const income = [
    'nationality-means-incomeBeforeFilingEur',
    'nationality-means-monthlyStandardEur',
  ];
  const household = ['region', 'otherAdults', 'dependantChildren'].map(
    (field) => `nationality-means-${field}`,
  );
  const naturalisation = [
    'nationality-declarationReadAloud',
    ...income,
    ...household,
  ];
  const questions = [
    ...naturalisation,
    'partner-marriageRegistered',
    'partner-courtDecisionFinal',
    'partner-registrationAccepted',
    'partner-courtRecognition',
  ];
  const draft = amendedDraft();
  expect(shown(draft, questions)).toEqual([
    ...naturalisation,
    'partner-marriageRegistered',
  ]);
  expect(shown({ ...draft, simulationDate: '2026-12-31' }, questions)).toEqual([
    'partner-registrationAccepted',
  ]);
  // Pending since before the current law: the earlier regulation still applies.
  const pending = '2026-05-18';
  expect(
    shown(
      {
        ...draft,
        pendingApplication: pending,
        partner: { ...draft.partner, pendingApplication: pending },
      },
      questions,
    ),
  ).toEqual(['partner-registrationAccepted']);
  // Filed under the current law and still pending.
  expect(
    shown({ ...draft, pendingApplication: '2026-10-01' }, naturalisation),
  ).toEqual(naturalisation);
  // The declaration has to be made before it can be read aloud.
  expect(
    shown({ ...draft, nationality: { declaration: 'willing' } }, questions),
  ).not.toContain('nationality-declarationReadAloud');
  expect(shown({ ...draft, route: 'stateless' }, naturalisation)).toEqual([
    'nationality-declarationReadAloud',
  ]);
  const union = (simulationDate: string): PortugalDraft => ({
    ...draft,
    simulationDate,
    partner: { ...draft.partner, kind: 'civil-partnership' },
  });
  expect(shown(union('2027-01-01'), questions)).toContain(
    'partner-courtDecisionFinal',
  );
  expect(shown(union('2026-12-31'), questions)).toEqual([
    'partner-courtRecognition',
  ]);
  // The residence step already asks for the household, and its answers count.
  const both: PortugalDraft = {
    ...draft,
    targets: ['naturalisation', 'permanent'],
    pendingApplication: '2026-10-01',
    residence: {
      means: { region: 'mainland', otherAdults: 0, dependantChildren: 0 },
    },
    nationality: {
      ...draft.nationality,
      meansEvidenceAvailable: true,
      means: { incomeBeforeFilingEur: 12000 },
    },
  };
  expect(shown(both, questions)).toEqual([
    'nationality-declarationReadAloud',
    ...income,
  ]);
  expect(statusOf(both, 'PT-A10')).toBe('MET');
});

test('answers to the amended regulation follow the date, and earlier links still open', () => {
  const draft = amendedDraft();
  const answered = amendedDraft({
    nationality: {
      ...draft.nationality,
      declarationReadAloud: true,
      meansSources: ['employment'],
      meansEvidenceAvailable: true,
      means: { incomeBeforeFilingEur: 12000, monthlyStandardEur: 818.8 },
    },
    partner: { ...draft.partner, marriageRegistered: true },
  });
  const status = (draft: PortugalDraft) =>
    ['PT-A03', 'PT-A06', 'PT-A10', 'PT-G01'].map((id) => statusOf(draft, id));
  expect(status(answered)).toEqual(['MET', 'MET', 'MET', 'MET']);
  const shared = decodeDraft(pt, encodeDraft(pt, answered))!;
  expect(shared.partner).toMatchObject({ marriageRegistered: true });
  expect(shared.partner.registrationAccepted).toBeUndefined();
  expect(status(shared)).toEqual(status(answered));
  // The new answers stay in the draft but are left out before the date.
  const earlier = { ...answered, simulationDate: '2026-12-31' };
  const active = activePortugalAnswers(earlier);
  expect(active.nationality.means).toBeUndefined();
  expect(active.nationality.declarationReadAloud).toBeUndefined();
  expect(active.partner.marriageRegistered).toBeUndefined();
  expect(edit(answered, 'pt-simulationDate', '2026-12-31')).toEqual({
    ...earlier,
    completed: false,
  });
  expect(status(earlier)).toEqual(['UNKNOWN', 'MET', 'UNKNOWN', 'MET']);

  // A link written before task 252 carries only the earlier questions.
  for (const [simulationDate, expected] of [
    ['2026-12-31', ['UNKNOWN', 'MET', 'UNKNOWN', 'MET']],
    ['2027-01-01', ['MET', 'UNKNOWN', 'UNKNOWN', 'UNKNOWN']],
  ] as const) {
    const old = { ...draft, simulationDate };
    const link = Buffer.from(
      JSON.stringify({ country: 'pt', v: 1, draft: old }),
    ).toString('base64url');
    const read = decodeDraft(pt, link)!;
    expect(read.completed).toBe(true);
    expect(status(read)).toEqual(expected);
    expect(pt.decodeDraft(old)).toEqual(old);
    for (const locale of ['zh-CN', 'en'] as const) {
      const page = readPageResult(pt, locale, link, 'refresh');
      expect(page.result).toBeDefined();
      const html = render(
        <ResultView country={pt} result={page.result!} draft={page.draft} />,
        locale,
      );
      expect(html).toContain(
        locale === 'en' ? 'not rejected outright' : '不会直接驳回',
      );
      expect(html).toContain('SRC-820');
    }
  }
});

// Task 261: only the renewal step asked for the receipt, so the routes that
// count the years asked nobody whose card had lapsed.
test('the residence routes ask for the renewal receipt once a temporary card has lapsed', () => {
  const lapsed = (patch: Partial<PortugalDraft> = {}): PortugalDraft => ({
    ...pt.createDraft(),
    step: 1,
    simulationDate: '2026-12-22',
    targets: ['permanent'],
    route: 'cplp',
    permits: [{ kind: 'temporary', from: '2018-01-01', to: '2026-06-01' }],
    trips: [],
    ...patch,
  });
  const id = 'id="pt-renewal-receiptIssuedOn"';
  const asked = (patch?: Partial<PortugalDraft>) =>
    step(lapsed(patch)).includes(id);
  for (const target of ['permanent', 'long-term', 'naturalisation'] as const)
    expect(asked({ targets: [target] }), target).toBe(true);
  // The ARI procedure is chosen later; only a conversion counts the years.
  const investor = (operation?: 'convert' | 'renew') =>
    asked({ targets: ['investment'], investment: { operation } });
  expect([investor(), investor('convert'), investor('renew')]).toEqual([
    true,
    true,
    false,
  ]);
  for (const patch of [
    { targets: ['permanent', 'renewal'] },
    { targets: ['free-movement'] },
    { simulationDate: '2026-12-17' },
    { permits: [{ kind: 'temporary', from: '2018-01-01', to: '2026-12-22' }] },
    {
      permits: [
        { kind: 'temporary', from: '2018-01-01', to: '2026-06-01' },
        { kind: 'temporary', from: '2026-10-01', to: '2029-10-01' },
      ],
    },
    { permits: [{ kind: 'permanent', from: '2018-01-01', to: '2026-06-01' }] },
  ] satisfies Partial<PortugalDraft>[])
    expect(asked(patch), JSON.stringify(patch)).toBe(false);

  // The answer reaches the assessment, a shared link and a comparison.
  const draft = {
    ...lapsed({ renewal: { receiptIssuedOn: '2026-05-10' } }),
    completed: true,
  };
  const years = (from: PortugalDraft) =>
    pathway(from, 'PT-PERMANENT').checks.find(({ id }) => id === 'PT-B01')!;
  expect(years(draft).status).toBe('UNKNOWN');
  expect(years({ ...draft, renewal: {} }).status).toBe('NOT_MET');
  const link = decodeDraft(pt, encodeDraft(pt, draft))!;
  expect(link.renewal).toEqual({ receiptIssuedOn: '2026-05-10' });
  const knobs = pt.whatif.initial(draft);
  const moved = (simulationDate: string) =>
    years(pt.whatif.apply(draft, { ...knobs, simulationDate })).status;
  expect([moved('2026-12-17'), moved('2027-06-01')]).toEqual([
    'NOT_MET',
    'UNKNOWN',
  ]);
  for (const locale of ['zh-CN', 'en'] as const) {
    const html = render(
      <ResultView country={pt} result={pt.run(draft, locale)} draft={draft} />,
      locale,
    );
    // The summary of gaps shows the first sentence only: the conclusion.
    const lead =
      locale === 'en'
        ? 'You may already have held temporary residence for 5 years on the simulation date, depending on whether the time after a card ended counts.'
        : '模拟日可能已经持临时居留许可满 5 年，要看居留卡到期后的时间算不算。';
    expect(html).toContain(lead);
    expect(
      firstSentence(
        pt
          .run(draft, locale)
          .columns[0].pathways[0].checks.find(({ id }) => id === 'PT-B01')!
          .explanation,
        locale,
      ),
    ).toBe(lead);
  }
});

test('an investment renewal asks when it was filed, and reads the answer (task 273)', () => {
  const renewal = (patch: Partial<PortugalDraft> = {}): PortugalDraft => ({
    ...pt.createDraft(),
    step: 6,
    completed: true,
    simulationDate: '2026-12-24',
    route: 'other',
    targets: ['investment'],
    // Applied for from 2026-10-11 to 2026-12-10.
    permits: [
      { kind: 'golden-visa', from: '2023-01-10', to: '2025-01-09' },
      { kind: 'golden-visa', from: '2025-01-10', to: '2027-01-09' },
    ],
    trips: [],
    investment: { operation: 'renew', holder: 'investor' },
    ...patch,
  });
  const asked = (draft: PortugalDraft) =>
    [...step(draft).matchAll(/id="pt-renewal-(\w+)"/g)]
      .map(([, name]) => name)
      .filter((name) => /On$|Accepted$|Through$/.test(name));
  const filing = ['filedOn', 'receiptIssuedOn', 'paymentProofIssuedOn'];
  expect(asked(renewal())).toEqual(filing);
  // The rest concerns an ordinary renewal.
  expect(asked(renewal({ targets: ['investment', 'renewal'] }))).toEqual([
    'filedOn',
    'lateSubmissionAccepted',
    'receiptIssuedOn',
    'receiptExtendedThrough',
    'paymentProofIssuedOn',
    'releasedOn',
  ]);
  // With the card lapsed, the routes that count years ask for the receipt on
  // the history step already.
  const lapsed = renewal({
    targets: ['permanent', 'investment'],
    simulationDate: '2027-01-20',
  });
  expect(asked({ ...lapsed, step: 1 })).toEqual(['receiptIssuedOn']);
  expect(asked(lapsed)).toEqual(['filedOn', 'paymentProofIssuedOn']);

  const inTime = (draft: PortugalDraft) =>
    pathway(draft, 'PT-GOLDEN-VISA').checks.find(
      ({ id }) => id === 'PT-D07-WINDOW',
    )!.status;
  expect(inTime(renewal())).toBe('UNKNOWN');
  for (const name of filing) {
    const draft = renewal({ renewal: { [name]: '2026-11-20' } });
    expect(inTime(draft), name).toBe('MET');
    expect(inTime(decodeDraft(pt, encodeDraft(pt, draft))!), name).toBe('MET');
  }
  expect(
    inTime({ ...lapsed, renewal: { receiptIssuedOn: '2026-11-20' } }),
  ).toBe('MET');
});

// Task 296: "No" is for a late renewal AIMA did not accept, not for one still
// to be filed.
test('the question on a late renewal says who leaves it blank, and "No" needs a filing', () => {
  const draft = (renewal: PortugalDraft['renewal'] = {}): PortugalDraft => ({
    ...pt.createDraft(),
    step: 6,
    completed: true,
    simulationDate: '2026-12-30',
    route: 'other',
    targets: ['renewal'],
    permits: [{ kind: 'temporary', from: '2023-06-01', to: '2025-05-31' }],
    trips: [],
    renewal,
  });
  const html = step(draft());
  expect(html).toContain('逾期递交的续期申请，AIMA 是否已经受理');
  expect(html).toContain('还没有递交的，请留空。');
  // The summary of the result shows the first sentence alone.
  const window = (renewal: PortugalDraft['renewal']) => {
    const { status, explanation } = pathway(
      decodeDraft(pt, encodeDraft(pt, draft(renewal)))!,
      'PT-TEMPORARY-RENEWAL',
    ).checks.find(({ id }) => id === 'PT-E01')!;
    return [status, firstSentence(explanation, 'zh-CN')];
  };
  expect(window({ lateSubmissionAccepted: false })).toEqual([
    'UNKNOWN',
    '按卡面日期的常规窗口为 2025-03-02 至 2025-05-01，这一期限已过；按所填答案还没有递交，能不能续以 AIMA 的决定为准。',
  ]);
  expect(
    window({ filedOn: '2025-11-03', lateSubmissionAccepted: false }),
  ).toEqual([
    'NOT_MET',
    '按卡面日期的常规窗口为 2025-03-02 至 2025-05-01，所填的递交日期 2025-11-03 晚于这一期限，按所填答案 AIMA 没有受理这份续期申请。',
  ]);
  // A receipt alone is not taken as the filing day.
  expect(window({ receiptIssuedOn: '2025-11-03' })).toEqual([
    'UNKNOWN',
    '按卡面日期的常规窗口为 2025-03-02 至 2025-05-01，所填的回执签发日 2025-11-03 晚于这一期限，是否逾期看实际递交日（art. 78 n.º 1），能不能续以 AIMA 的决定为准。',
  ]);
});

// Task 264: whether a longer gap between two cards may count depends on the
// renewal being processed throughout, which nothing else in the form tells.
test('the residence routes ask about the renewal between two cards only where it left a longer gap', () => {
  const between = (patch: Partial<PortugalDraft> = {}): PortugalDraft => ({
    ...pt.createDraft(),
    step: 1,
    simulationDate: '2026-12-22',
    targets: ['permanent'],
    route: 'cplp',
    permits: [
      { kind: 'temporary', from: '2018-01-01', to: '2025-08-01' },
      { kind: 'temporary', from: '2026-10-01' },
    ],
    trips: [],
    ...patch,
  });
  const cards = (to: string, next: string): Partial<PortugalDraft> => ({
    permits: [
      { kind: 'temporary', from: '2018-01-01', to },
      { kind: 'temporary', from: next },
    ],
  });
  const asked = (patch?: Partial<PortugalDraft>) =>
    step(between(patch)).includes('id="pt-renewal-processedBetweenCards"');
  for (const targets of [
    ['permanent'],
    ['long-term'],
    ['naturalisation'],
    ['investment'],
    // The renewal step does not ask it.
    ['permanent', 'renewal'],
  ] satisfies PortugalDraft['targets'][])
    expect(asked({ targets }), targets.join()).toBe(true);
  expect(asked(cards('2025-06-30', '2026-04-17'))).toBe(true);
  for (const patch of [
    { targets: ['free-movement'] },
    { targets: ['renewal'] },
    { simulationDate: '2026-12-17' },
    cards('2025-08-01', '2026-02-02'),
    cards('2024-03-01', '2025-06-01'),
    cards('2020-02-21', '2021-06-01'),
    // The next card is still to come: the renewal receipt is asked instead.
    cards('2025-08-01', '2027-01-10'),
    // The form is not filled in yet.
    { permits: undefined },
    { permits: [{ kind: 'temporary', to: '2025-08-01' }] },
  ] as Partial<PortugalDraft>[])
    expect(asked(patch), JSON.stringify(patch)).toBe(false);

  // The hint names the periods from the parameters.
  for (const [locale, text] of [
    ['zh-CN', '一般是 6 个月；2025-06-30 及以前到期的到 2026-04-15'],
    [
      'en',
      'normally 6 months after a card ends, or 2026-04-15 for cards that ended by 2025-06-30',
    ],
  ] as const) {
    const draft = between();
    const html = render(
      PortugalSimulatePage().props.children({
        draft,
        errors: {},
        update: () => {},
      }),
      locale,
    );
    expect(html).toContain(text);
    expect(html).toContain(t('pt.field.processedBetweenCards', locale));
  }

  // The answer reaches the assessment, a shared link and a comparison.
  const years = (from: PortugalDraft) =>
    pathway(from, 'PT-PERMANENT').checks.find(({ id }) => id === 'PT-B01')!;
  const draft = (processedBetweenCards?: boolean) => ({
    ...between({ renewal: { processedBetweenCards } }),
    completed: true,
  });
  expect([undefined, true, false].map((x) => years(draft(x)).status)).toEqual([
    'UNKNOWN',
    'UNKNOWN',
    'NOT_MET',
  ]);
  const link = decodeDraft(pt, encodeDraft(pt, draft(false)))!;
  expect(link.renewal).toEqual({ processedBetweenCards: false });
  const knobs = pt.whatif.initial(draft(true));
  const moved = (simulationDate: string) =>
    years(pt.whatif.apply(draft(true), { ...knobs, simulationDate })).status;
  expect([moved('2026-12-17'), moved('2027-06-01')]).toEqual([
    'NOT_MET',
    'UNKNOWN',
  ]);
  // Without an answer, the list of what is missing asks for it.
  const html = render(
    <ResultView
      country={pt}
      result={pt.run(draft(), 'zh-CN')}
      draft={draft()}
    />,
  );
  expect(html).toContain(
    '模拟日可能已经持临时居留许可满 5 年，要看旧卡到期后、新卡开始前续期是不是一直在办理，请在问卷里补答。',
  );
  // The years are explained once, not again under the absence check.
  expect(html.split('AIMA 承认')).toHaveLength(2);
});

// The summary of gaps shows only the first sentence of an explanation.
test.each(['zh-CN', 'en'] as const)(
  'each open nationality requirement leads with a whole sentence on what is missing (%s)',
  (locale) => {
    const lead = (draft: PortugalDraft, id: string) => {
      const paths = pt.run(draft, locale).columns[0].pathways;
      for (const rule of paths.flatMap(gapRules))
        if (/^PT-[AG]/.test(rule.id))
          expect(firstSentence(rule.explanation, locale), rule.id).not.toMatch(
            /art\.?$/,
          );
      const check = paths
        .flatMap(({ checks }) => checks)
        .find((rule) => rule.id === id)!;
      return firstSentence(check.explanation, locale);
    };
    const pick = (zh: string, en: string) => (locale === 'en' ? en : zh);
    const draft = amendedDraft();
    expect(lead(draft, 'PT-A04')).toContain(
      pick(
        '考试规则和费用还没公布',
        'its rules and fee have not been published',
      ),
    );
    expect(lead(draft, 'PT-A06')).toContain(
      pick('请在问卷里补答', 'Please answer in the questionnaire'),
    );
    expect(lead(draft, 'PT-A10')).toBe(
      pick('请填写递交前的收入。', 'Enter your income before filing.'),
    );
    expect(lead(draft, 'PT-G01')).toContain(
      pick('葡萄牙民事登记', 'Portuguese civil registry'),
    );
    // Before the start the earlier wording leads and the change follows.
    const earlier = { ...draft, simulationDate: '2026-12-31' };
    expect(lead(earlier, 'PT-A04')).toBe(t('pt.result.UNKNOWN', locale));
    const culture = pt
      .run(earlier, locale)
      .columns[0].pathways[0].checks.find(({ id }) => id === 'PT-A04')!;
    expect(culture.explanation).toContain('2027-01-01');
    expect(culture.explanation).not.toContain(culture.title + '」');
    expect(culture.explanation).not.toContain(culture.title + '”');
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the policy page and questionnaire tell the approved ARI conditions as not yet law (%s)',
  (locale) => {
    const html = render(<PortugalPolicyPage />, locale);
    const entry = html.match(
      /<li data-policy-change="2026-11-24">[\s\S]*?<\/li>/,
    )![0];
    expect(entry).toContain(t('pt.policy.ariApprovedChange', locale));
    // Signed, and not published by the day the gazette was last read.
    const status =
      locale === 'en'
        ? 'The President announced on 2026-12-23 the decision to sign it, but it had not been published in the official gazette by 2026-12-26'
        : '总统 2026-12-23 宣布签署，截至 2026-12-26 还没有在公报公布';
    expect(entry).toContain(status);
    expect(entry).toContain('vocacionados para a capitalização de empresas');
    for (const figure of [
      '2027-05-01',
      '500,000',
      '250,000',
      '200,000',
      '60%',
      '70%',
    ])
      expect(entry, figure).toContain(figure);
    expect(entry).not.toMatch(/\{\w+\}/);
    expect(entry).toContain('SRC-844');
    const draft: PortugalDraft = {
      ...pt.createDraft(),
      step: 5,
      targets: ['investment'],
      investment: { operation: 'grant' },
    };
    const hint = render(
      PortugalSimulatePage().props.children({
        draft,
        errors: [],
        update: () => {},
      }),
      locale,
    );
    expect(hint).toContain('2027-05-01');
    expect(hint).toContain(status);
    expect(hint).toContain('EUR 250,000');
    expect(hint).toContain('70%');
    expect(hint).not.toMatch(/\{ari\w+\}/);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the policy page dates AIMA’s notice on cards during a renewal (%s)',
  (locale) => {
    const entry = render(<PortugalPolicyPage />, locale).match(
      /<li data-policy-change="2026-12-18">[\s\S]*?<\/li>/,
    )![0];
    expect(entry).toContain(t('pt.policy.pendingRenewalChange', locale));
    expect(entry).toContain(locale === 'en' ? '6 months' : '6 个月');
    expect(entry).toContain(locale === 'en' ? '60 days' : '60 天');
    expect(entry).not.toMatch(/\{\w+\}/);
    expect(entry).toContain('PD-433');
    expect(entry).toContain('SRC-845');
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the policy page dates AIMA’s online certificate of residence time (%s)',
  (locale) => {
    const html = render(<PortugalPolicyPage />, locale);
    const entry = html.match(
      /<li data-policy-change="2026-12-22">[\s\S]*?<\/li>/,
    )![0];
    expect(entry).toContain(t('pt.policy.timeCertificateChange', locale));
    expect(entry).toContain('SRC-858');
    // The nationality law also links to the government's own account of it.
    const cited = (date: string) =>
      portugalPolicy.changelog
        .find((change) => change.date === date)!
        .sources.map(({ srcId }) => srcId);
    expect(cited('2026-12-22')).toEqual(['SRC-858', 'SRC-858']);
    expect(cited('2026-05-19')).toEqual(['SRC-120', 'SRC-859']);
    expect(html).toContain(
      'href="https://www.gov.pt/servicos/pedir-a-nacionalidade-portuguesa"',
    );
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the policy page dates the amended nationality regulation (%s)',
  (locale) => {
    const html = render(<PortugalPolicyPage />, locale);
    const entry = html.match(
      /<li data-policy-change="2027-01-01">[\s\S]*?<\/li>/,
    )![0];
    expect(entry).toContain(t('pt.policy.regulationChange', locale));
    expect(entry).toContain('DL 234/2026');
    expect(entry).toContain(locale === 'en' ? '12 months' : '12 个月');
    // Waiting applicants are told to answer the registry's notices in time.
    expect(entry).toContain(
      locale === 'en'
        ? 'for more than 3 months for a reason attributable to the applicant'
        : '因申请人原因停滞超过 3 个月',
    );
    expect(entry).not.toMatch(/\{\w+\}/);
    expect(entry).toContain('SRC-820');
    const row = (name: string) =>
      html.match(
        new RegExp(`<tr data-parameter="${name}">[\\s\\S]*?</tr>`),
      )![0];
    expect(row('nationalityRegulationFrom')).toContain('2027-01-01');
    expect(row('languageProofNoticeDays')).toContain('30');
    expect(row('nationalityMeansMonths')).toContain('12');
    expect(row('nationalityInactivityMonths')).toContain('RNP arts. 27-B(1)');
    expect(
      portugalPolicy.changelog.find(({ date }) => date === '2027-01-01')!
        .sources,
    ).toContainEqual({
      srcId: 'SRC-820',
      locator: 'RNP arts. 27-B(1) (p27), 32(11) (p16)',
    });
    expect(html).toContain('data-source="SRC-820"');
  },
);
