import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  afterEach,
  beforeEach,
  expect,
  onTestFinished,
  test,
  vi,
} from 'vitest';
import type { CountryCheck, CountryResult } from '@uk-immigration/engine';
import ProgressRoute, { metadata } from '../app/progress/page';
import HubPage from '../app/page';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import sitemap from '../app/sitemap';
import site from '../app/site.module.css';
import resultStyles from '../app/uk/result/result.module.css';
import { ProgressPage, ProgressView } from '../components/progress-page';
import { CheckFee } from '../components/result-view';
import { SiteShell } from '../components/site-shell';
import { t, withCount, type TranslationKey } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import { australiaModule as au } from '../lib/australia-module';
import type { CanadaDraft } from '../lib/canada-draft';
import { canadaModule as ca } from '../lib/canada-module';
import { pathwayTitle, type CountryDraft } from '../lib/country-module';
import type { JapanDraft } from '../lib/japan-draft';
import { japanModule as jp } from '../lib/japan-module';
import type { MalaysiaDraft } from '../lib/malaysia-draft';
import { malaysiaModule as my } from '../lib/malaysia-module';
import type { NzDraft } from '../lib/new-zealand-draft';
import { newZealandModule as nz } from '../lib/new-zealand-module';
import { readPageResult } from '../lib/page-result';
import { ruleSetTitle } from '../lib/policy';
import {
  acknowledgeChanges,
  compareSummaries,
  daysFrom,
  loadProgress,
  noteKey,
  policyDates,
  progressChecks,
  progressModule,
  progressTimeline,
  saveNote,
  summarize,
  summaryKey,
  type CountryProgress,
  type ProgressState,
  type ShownDate,
} from '../lib/progress';
import { createDraft, type Draft } from '../lib/questionnaire';
import { encodeDraft } from '../lib/share';
import {
  countryPath,
  siteCountries,
  sitePagePaths,
  type CountryId,
} from '../lib/site-countries';
import { draftStorage, forgetDraft } from '../lib/storage';
import { ukModule as uk } from '../lib/uk-module';
import type { UsDraft } from '../lib/united-states-draft';
import { unitedStatesModule as us } from '../lib/united-states-module';

const pathname = vi.hoisted(() => ({ value: '/progress' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));

// The hooks of a ProgressPage mounted by a test are answered here; every
// other render uses React's own.
const hooks = vi.hoisted(() => ({
  current: undefined as
    | {
        state(initial: unknown): [unknown, (next: unknown) => void];
        effect(fn: () => void): void;
      }
    | undefined,
  locale: 'zh-CN' as 'zh-CN' | 'en',
}));
vi.mock('react', async (original) => {
  const actual = await original<typeof import('react')>();
  return {
    ...actual,
    useState: (initial: unknown) =>
      hooks.current ? hooks.current.state(initial) : actual.useState(initial),
    useEffect: (fn: () => void, deps?: unknown[]) =>
      hooks.current ? hooks.current.effect(fn) : actual.useEffect(fn, deps),
  };
});
vi.mock('../i18n/locale', async (original) => {
  const actual = await original<typeof import('../i18n/locale')>();
  const { t } = await import('../i18n');
  return {
    ...actual,
    useTranslation: () =>
      hooks.current
        ? {
            locale: hooks.locale,
            setLocale: () => {},
            t: (key: Parameters<typeof t>[0]) => t(key, hooks.locale),
          }
        : actual.useTranslation(),
  };
});

const locales = ['zh-CN', 'en'] as const;
type Locale = (typeof locales)[number];
const today = '2026-12-06';

const storage = new Map<string, string>();
const workingStorage = {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => void storage.set(key, value),
  removeItem: (key: string) => void storage.delete(key),
};
beforeEach(() => {
  storage.clear();
  vi.stubGlobal('localStorage', workingStorage);
  vi.useFakeTimers({ now: new Date(`${today}T12:00:00Z`), toFake: ['Date'] });
  // Each test starts without a draft kept in this tab.
  for (const { id } of siteCountries) forgetDraft(progressModule(id));
});
afterEach(() => {
  hooks.current = undefined;
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

// Finished drafts written the way each questionnaire saves them.
const finishedUk = (): Draft => ({
  ...createDraft(),
  step: 8,
  completed: true,
  simulationDate: '2026-11-21',
  screening: { criminality: 'no', breach: 'no', debt: 'no' },
  timeline: {
    ...createDraft().timeline,
    dateOfBirth: '1985-03-04',
    nationality: 'CHN',
    episodes: [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2021-01-01',
        validTo: '2031-01-01',
      },
    ],
  },
});
const finishedJapan = (): JapanDraft => ({
  ...jp.createDraft(),
  completed: true,
  simulationDate: '2026-11-21',
  applicationDate: '2026-11-20',
  stayStart: '2016-11-20',
  permanentResidence: {
    routes: [
      {
        route: 'general',
        statusStart: '2018-11-01',
        newStatusStart: '2018-11-01',
      },
    ],
    evidence: {},
  },
  naturalisation: { routes: [], evidence: { livelihoodConfirmed: true } },
});
const finishedUs = (): UsDraft => ({
  ...us.createDraft(),
  completed: true,
  simulationDate: '2026-11-21',
  step: 10,
  pathway: 'US-FAMILY',
  family: { petitioner: 'lpr', relationship: 'spouse' },
  admission: {
    process: 'consular',
    decisionOn: '2026-11-23',
    petitionStatus: 'approved',
    qualifyingBasis: 'cleared',
    visaAtFiling: 'available',
    visaAtDecision: 'available',
    homeResidenceAtFiling: 'unmet',
  },
});
// A green card holder who has already returned from a trip.
const returnedUs = (simulationDate: string): UsDraft => ({
  version: 1,
  step: 13,
  completed: true,
  simulationDate,
  pathway: 'US-TRAVEL',
  dateOfBirth: '1990-05-01',
  permanentResident: '2022-03-01',
  conditional: 'none',
  trips: [{ departed: '2026-11-01', returned: '2026-11-15' }],
  travel: {
    registration: 'registered',
    carryingEvidence: true,
    movedOn: 'no-move',
    cardExpiresOn: '2032-03-01',
    otherReplacementGround: false,
    admissionTriggers: 'none',
    deportability: 'cleared',
    returnDocument: 'green-card',
    documentValidAtReturn: true,
    abandonment: 'cleared',
    feeForm: 'ar11',
  },
  fees: { relief: 'none' },
});
// Naturalisation and an Employment Pass, assessed in two rule sets.
const malaysiaDraft = (): MalaysiaDraft => ({
  ...my.createDraft(),
  completed: true,
  simulationDate: '2026-12-02',
  targets: ['cit-naturalisation', 'pass-employment'],
  nationality: 'CN',
  dateOfBirth: '1985-06-01',
});

function saveDrafts() {
  draftStorage(uk, finishedUk());
  draftStorage(jp, finishedJapan());
  draftStorage(us, finishedUs());
}

const draftKey = (id: 'uk' | 'jp' | 'us') =>
  `${id}-immigration-draft-v${progressModule(id).version}`;

// Text as React writes it into the page.
const html = (text: string) => renderToStaticMarkup(<>{text}</>);

function render(state: ProgressState | undefined, locale: Locale) {
  return renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      <ProgressView state={state} today={today} />
    </LocaleContext>,
  );
}

const fee = (check: CountryCheck, locale: Locale) =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      <CheckFee fee={check.fee!} />
    </LocaleContext>,
  );

const relative = (date: string, locale: Locale) => {
  const days = daysFrom(today, date);
  return days === 0
    ? t('progress.today', locale)
    : days < 0
      ? withCount(t('progress.daysAgo', locale), 'days', -days)
      : withCount(t('progress.daysLeft', locale), 'days', days);
};

// A card for a result assessed outside storage.
function stateOf(
  id: CountryId,
  result: CountryResult,
  simulationDate: string,
  changes: CountryProgress['changes'] = [],
): ProgressState {
  return {
    countries: [
      {
        id,
        draft: { version: 1, step: 0, completed: true, simulationDate },
        result,
        summary: summarize(progressModule(id), result),
        changes,
        note: '',
      },
    ],
    rejected: [],
    corrections: [],
    available: true,
  };
}

test.each(locales)(
  'finished UK, US and Japan drafts each get a card with links, policy dates, a dated timeline and open items in %s',
  (locale) => {
    saveDrafts();
    const state = loadProgress(locale);
    // Countries follow the site order.
    expect(state.countries.map(({ id }) => id)).toEqual(['uk', 'us', 'jp']);
    expect(state.rejected).toEqual([]);
    expect(state.corrections).toEqual([]);
    expect(state.available).toBe(true);
    const page = render(state, locale);
    const p = punct(locale);
    const cards = page.match(/<article\b[\s\S]*?<\/article>/g)!;
    expect(cards).toHaveLength(3);
    const tr = (key: TranslationKey) => t(key, locale);
    let dated = 0;
    state.countries.forEach((country, index) => {
      const { id, draft, result } = country;
      const countryModule = progressModule(id);
      const card = cards[index];
      const name = t(
        siteCountries.find((item) => item.id === id)!.nameKey,
        locale,
      );
      expect(card).toContain(`<h2 id="progress-${id}">${name}</h2>`);
      expect(card).toContain(
        t('progress.simulatedOn', locale).replace(
          '{date}',
          draft.simulationDate,
        ),
      );
      // Policy check dates as on the result page.
      const policy = policyDates(countryModule, result);
      if (policy.eachDate)
        for (const { ruleSet, asOf } of policy.dates)
          expect(card).toContain(
            `${t('policy.asOf', locale)} <time dateTime="${asOf}">${asOf}</time> · ${html(ruleSetTitle(ruleSet, locale))}</p>`,
          );
      else
        expect(card).toContain(
          `${t('policy.asOf', locale)} <time dateTime="${result.policyAsOf}">${result.policyAsOf}</time></p>`,
        );
      // The result page and questionnaire, without a share link.
      expect(card).toContain(`href="${countryPath(id, 'result')}"`);
      expect(card).toContain(`href="${countryPath(id, 'simulate')}"`);
      expect(card).toContain(`>${t('form.results', locale)}</a>`);
      expect(card).toContain(`>${t('result.edit', locale)}</a>`);
      expect(card).not.toMatch(/#(s|draft)=/);

      // Every shown date, earliest first, with its pathway, status and the
      // days from today.
      const { items, undated } = progressTimeline(countryModule, result);
      const dates = [...card.matchAll(/<li><time dateTime="([^"]+)">/g)].map(
        (match) => match[1],
      );
      expect(dates).toEqual(items.map((item) => item.date));
      expect(dates).toEqual([...dates].sort());
      dated += dates.length;
      for (const item of items) {
        expect(card).toContain(
          `${item.labels.map(tr).join(p.list)}${p.colon}<strong>${html(item.name)}</strong>`,
        );
        expect(card).toContain(html(pathwayTitle(item.pathway, tr)));
        expect(card).toContain(relative(item.date, locale));
      }
      if (undated.length)
        expect(card).toContain(
          html(
            `${t('progress.noDate', locale)}${p.colon}${undated.map((item) => item.name).join(p.list)}`,
          ),
        );

      const { budget, toConfirm, pending } = progressChecks(result);
      for (const { name, check } of budget) {
        expect(card).toContain(
          `${html(name)}${p.colon}<strong>${html(check.title)}</strong><p>${html(check.explanation)}</p>`,
        );
        if (check.fee) expect(card).toContain(fee(check, locale));
      }
      expect(
        card.includes(
          `<p>${withCount(t('progress.toConfirm', locale), 'count', toConfirm)}</p>`,
        ),
      ).toBe(toConfirm > 0);
      expect(
        card.includes(
          `<a href="${countryPath(id, 'policy')}#rules-heading">${pending.join(p.list)}</a>`,
        ),
      ).toBe(pending.length > 0);
      // The UK gives pending details on its checks only.
      if (id === 'uk') {
        expect(pending.length).toBeGreaterThan(0);
        expect(
          result.columns.every(({ pathways }) =>
            pathways.every((pathway) => !pathway.pendingDetails?.length),
          ),
        ).toBe(true);
      }
      expect(card).toMatch(
        new RegExp(`<textarea id="progress-note-${id}"[^>]*></textarea>`),
      );
      expect(card).not.toMatch(/<textarea[^>]*disabled/);
      expect(card).not.toContain(t('progress.changesTitle', locale));
    });
    expect(dated).toBeGreaterThan(0);
    expect(page).toContain(t('progress.privacy', locale));
  },
);

// A result with two columns, every kind of shown date, fee budgets and open
// items. The amounts and PD numbers are placeholders.
const openCheck: CountryCheck = {
  id: 'OPEN',
  title: 'Open check',
  explanation: 'Not yet known.',
  sources: [],
  status: 'UNKNOWN',
  kind: 'requirement',
  pendingDetails: ['PD-013'],
};
const sample: CountryResult = {
  policyAsOf: '2026-11-01',
  columns: [
    {
      id: 'A',
      title: 'Column A',
      pathways: [
        {
          id: 'US-NATURALIZATION',
          title: 'Naturalization',
          status: 'FUTURE',
          earliestDate: '2027-03-01',
          timeEarliestDate: '2026-12-01',
          pendingDetails: ['PD-012'],
          assumptions: [],
          checks: [
            {
              id: 'FEE',
              title: 'Filing fee',
              explanation: 'Budget for the filing fee.',
              sources: [],
              status: 'MET',
              kind: 'budget',
              fee: { currency: 'USD', amount: 100, possibleReducedAmount: 50 },
            },
            {
              id: 'NO-FEE',
              title: 'Fee that does not apply',
              explanation: 'Does not apply.',
              sources: [],
              status: 'MET',
              kind: 'budget',
              applicable: false,
              // Left out of the pending details: the check does not apply.
              pendingDetails: ['PD-999'],
            },
            openCheck,
            {
              id: 'INFO',
              title: 'Information',
              explanation: 'Not a requirement.',
              sources: [],
              status: 'UNKNOWN',
              kind: 'information',
            },
          ],
        },
        {
          id: 'US-TRAVEL',
          title: 'Travel',
          status: 'MET',
          travelDate: { kind: 'returnDeadline', date: '2026-11-30' },
          assumptions: [],
          checks: [],
        },
        {
          id: 'TODAY',
          title: 'Today pathway',
          status: 'UNKNOWN',
          earliestDate: today,
          timeEarliestDate: today,
          assumptions: [],
          checks: [],
        },
        {
          id: 'SETTLEMENT',
          title: 'Settlement',
          status: 'LIKELY_NOT_ELIGIBLE',
          pathwayCompletionDate: '2028-01-01',
          publicFundsReassessmentDate: '2027-06-01',
          assumptions: [],
          checks: [],
        },
      ],
    },
    {
      id: 'B',
      title: 'Column B',
      pathways: [
        {
          // The same pathway and check assessed again in another column.
          id: 'US-NATURALIZATION',
          title: 'Naturalization',
          status: 'UNKNOWN',
          assumptions: [],
          checks: [openCheck],
        },
      ],
    },
  ],
};

test.each(locales)(
  'the timeline sorts every shown date, joins a pathway’s dates on one day and counts days from the device date in %s',
  (locale) => {
    const p = punct(locale);
    const page = render(stateOf('us', sample, '2026-11-21'), locale);
    const badge = (tone: string, status: string) =>
      `<span class="${site.badge} ${tone}">${status}</span>`;
    const line = (
      date: string,
      labels: string[],
      name: string,
      status: string,
      after: string,
    ) =>
      `<li><time dateTime="${date}">${date}</time> · ${labels.join(p.list)}${p.colon}<strong>${name}</strong> ${status} <span class="${site.muted}">${after}</span></li>`;
    const future = badge(
      resultStyles.unknown,
      t('country.status.FUTURE', locale).replace('{date}', '2027-03-01'),
    );
    const notEligible = badge(
      resultStyles.failure,
      t('outcome.LIKELY_NOT_ELIGIBLE', locale),
    );
    const after = (days: number) =>
      withCount(t('progress.daysLeft', locale), 'days', days);
    expect(page).toContain(
      `<ol class="${site.progressTimeline}">${[
        line(
          '2026-11-30',
          [t('country.returnDeadline', locale)],
          'Column A · Travel',
          badge(resultStyles.success, t('country.status.MET', locale)),
          withCount(t('progress.daysAgo', locale), 'days', 6),
        ),
        line(
          '2026-12-01',
          [t('country.timeDate', locale)],
          'Column A · Naturalization',
          future,
          withCount(t('progress.daysAgo', locale), 'days', 5),
        ),
        line(
          today,
          [t('result.earliest', locale), t('country.timeDate', locale)],
          'Column A · Today pathway',
          badge(resultStyles.unknown, t('country.status.UNKNOWN', locale)),
          t('progress.today', locale),
        ),
        line(
          '2027-03-01',
          [t('us.result.filingDate', locale)],
          'Column A · Naturalization',
          future,
          after(85),
        ),
        line(
          '2027-06-01',
          [t('result.reassessment', locale)],
          'Column A · Settlement',
          notEligible,
          after(177),
        ),
        line(
          '2028-01-01',
          [t('result.completion', locale)],
          'Column A · Settlement',
          notEligible,
          after(391),
        ),
      ].join(
        '',
      )}</ol><p>${t('progress.noDate', locale)}${p.colon}Column B · Naturalization</p>`,
    );
    // Fee budgets show their pathway and amount; one that does not apply is
    // left out.
    const [feeCheck] = sample.columns[0].pathways[0].checks;
    expect(fee(feeCheck, locale)).toContain('USD 100');
    expect(fee(feeCheck, locale)).toContain('USD 50');
    expect(page).toContain(
      `<h3>${t('progress.checksTitle', locale)}</h3><ul><li>Column A · Naturalization${p.colon}<strong>Filing fee</strong><p>Budget for the filing fee.</p>${fee(feeCheck, locale)}</li></ul>`,
    );
    expect(page).not.toContain('Fee that does not apply');
    // Requirements still to be confirmed: not information, and the check
    // assessed again in column B counts once.
    expect(page).toContain(
      `<p>${withCount(t('progress.toConfirm', locale), 'count', 1)}</p>`,
    );
    // Pending details of the pathway, then of its checks, once each.
    expect(page).toContain(
      `<p>${t('pilot.pending', locale)}${p.colon}<a href="/united-states/policy#rules-heading">PD-012${p.list}PD-013</a></p>`,
    );
  },
);

test.each(locales)(
  'Malaysia shows each rule set’s check date and its fee amounts, and a policy change names the rule set in %s',
  (locale) => {
    // Each rule set has its own line when the check dates differ.
    const second = my.policy.parameters[my.policy.displayedRuleSets[1].id];
    const { asOf: secondAsOf } = second;
    onTestFinished(() => {
      second.asOf = secondAsOf;
    });
    second.asOf = '2026-11-29';
    const result = my.run(malaysiaDraft(), locale);
    const policy = policyDates(my, result);
    expect(policy.eachDate).toBe(true);
    const summary = summarize(my, result);
    const [first] = policy.dates;
    const previous = structuredClone(summary);
    previous.policy[first.ruleSet.id] = '2000-01-01';
    const changes = compareSummaries(previous, summary);
    expect(changes).toEqual([
      {
        kind: 'policy',
        ruleSet: first.ruleSet.id,
        from: '2000-01-01',
        to: first.asOf,
      },
    ]);
    const page = render(stateOf('my', result, '2026-12-02', changes), locale);
    for (const { ruleSet, asOf } of policy.dates)
      expect(page).toContain(
        `<p class="${site.muted}">${t('policy.asOf', locale)} <time dateTime="${asOf}">${asOf}</time> · ${html(ruleSetTitle(ruleSet, locale))}</p>`,
      );
    expect(page).not.toContain(
      `<time dateTime="${result.policyAsOf}">${result.policyAsOf}</time></p>`,
    );
    expect(page).toContain(
      `<li>${html(
        t('progress.change.policy', locale)
          .replace('{ruleSet}', ruleSetTitle(first.ruleSet, locale))
          .replace('{from}', '2000-01-01')
          .replace('{to}', first.asOf),
      )}</li>`,
    );
    const { budget } = progressChecks(result);
    const withFee = budget.filter(({ check }) => check.fee);
    expect(withFee.length).toBeGreaterThan(0);
    for (const { check } of withFee) expect(page).toContain(fee(check, locale));
  },
);

test('a completed US return keeps no hidden date, so another simulation date is no change', () => {
  const before = us.run(returnedUs('2026-11-21'), 'en');
  const after = us.run(returnedUs('2026-11-28'), 'en');
  for (const result of [before, after])
    expect(result.columns[0].pathways[0].travelDate).toBeNull();
  const changes = compareSummaries(summarize(us, before), summarize(us, after));
  expect(changes.filter(({ kind }) => kind === 'date')).toEqual([]);
});

test.each(locales)(
  'a saved draft that cannot be read shows the existing notice, no card, and stays as saved in %s',
  (locale) => {
    draftStorage(us, finishedUs());
    storage.set(draftKey('jp'), '{broken');
    const state = loadProgress(locale);
    expect(state.countries.map(({ id }) => id)).toEqual(['us']);
    expect(state.rejected).toEqual(['jp']);
    const page = render(state, locale);
    expect(page).toContain(
      `<p class="${site.notice}" role="status">${t('jp.name', locale)}${punct(locale).colon}${t('result.draftUnreadable', locale)}</p>`,
    );
    expect(page).not.toContain('id="progress-jp"');
    expect(page).toContain('id="progress-us"');
    expect(storage.get(draftKey('jp'))).toBe('{broken');
    expect(storage.has(summaryKey('jp'))).toBe(false);
  },
);

test.each(locales)(
  'a saved draft the result page asks to finish or correct shows that notice instead of a card in %s',
  (locale) => {
    draftStorage(au, au.createDraft());
    draftStorage(uk, createDraft());
    const state = loadProgress(locale);
    const corrections = [
      {
        id: 'uk',
        message: t('result.returnToStep', locale).replace(
          '{step}',
          t('step.basic', locale),
        ),
      },
      { id: 'au', message: t('au.result.finishQuestionnaire', locale) },
    ] as const;
    expect(state.corrections).toHaveLength(corrections.length);
    expect(state.countries).toEqual([]);
    expect(state.rejected).toEqual([]);
    for (const { id, message } of corrections) {
      expect(state.corrections).toContainEqual({ id, message });
      const name = t(`${id}.name`, locale);
      expect(render(state, locale)).toContain(
        `<p class="${site.notice}" role="status">${name}${punct(locale).colon}${html(message)} <a aria-label="${t('progress.editAria', locale).replace('{country}', name)}" href="${countryPath(id, 'simulate')}">${t('result.edit', locale)}</a></p>`,
      );
    }
  },
);

test.each(locales)(
  'a finished draft with an answer to correct is kept, and the pages name the step to continue from in %s',
  (locale) => {
    const trips = [{ departed: '2025-03-01', returned: '2025-02-01' }];
    const blank = finishedUk();
    blank.screening.debt = '';
    const returned: UsDraft = { ...returnedUs('2026-11-21'), trips };
    const citizen: NzDraft = {
      ...nz.createDraft(),
      completed: true,
      simulationDate: '2026-11-24',
      goals: ['citizenship'],
      answers: {
        dateOfBirth: '1990-01-01',
        firstArrival: '1989-01-01',
        residentVisa: { granted: '2020-01-01', category: 'general' },
        trips: [],
      },
    };
    const canadian: CanadaDraft = {
      ...ca.createDraft(),
      completed: true,
      simulationDate: '2026-11-24',
      goals: ['CA-CITIZENSHIP'],
      answers: {
        dateOfBirth: '1990-01-01',
        permanentResident: '2024-06-01',
        trips,
      },
    };
    const cases: [CountryId, CountryDraft, TranslationKey][] = [
      ['uk', blank, 'step.screening'],
      ['us', returned, 'us.step.status'],
      ['nz', citizen, 'nz.step.history'],
      ['ca', canadian, 'ca.step.presence'],
    ];
    for (const [id, draft, title] of cases) {
      const country = progressModule(id);
      storage.set(`${id}-immigration-draft-v1`, JSON.stringify(draft));
      const page = readPageResult(country, locale);
      expect(page.result, id).toBeUndefined();
      expect(page.correction, id).toBe(
        t('result.returnToStep', locale).replace('{step}', t(title, locale)),
      );
      // Every answer is there, with the step to correct open.
      expect(page.draft, id).toMatchObject({
        ...draft,
        completed: false,
        step: 1,
      });
      expect(country.validateStep(page.draft!), id).not.toEqual({});
      // What a link holds is not loaded: there is nothing to go back to.
      expect(
        readPageResult(country, locale, encodeDraft(country, draft)),
        id,
      ).toEqual({});
    }
    const { countries, rejected, corrections } = loadProgress(locale);
    expect([countries, rejected]).toEqual([[], []]);
    expect(corrections.map(({ id }) => id).sort()).toEqual(
      cases.map(([id]) => id).sort(),
    );
  },
);

test.each(locales)(
  'without a finished draft the page explains itself and links to every questionnaire in %s',
  (locale) => {
    const state = loadProgress(locale);
    expect(state).toEqual({
      countries: [],
      rejected: [],
      corrections: [],
      available: true,
    });
    const page = render(state, locale);
    const p = punct(locale);
    expect(page).not.toContain('<article');
    expect(page).toContain(t('progress.emptyTitle', locale));
    expect(page).toContain(t('progress.empty', locale));
    for (const { id, nameKey } of siteCountries) {
      const name = t(nameKey, locale);
      expect(page).toContain(
        `<li>${name}${p.colon}<a aria-label="${t('progress.startAria', locale).replace('{country}', name)}" href="${countryPath(id, 'simulate')}">${t('home.start', locale)}</a></li>`,
      );
    }
    expect(page).toContain(t('progress.privacy', locale));
    if (locale === 'en') expect(page).not.toMatch(/[\u3400-\u9fff：、（）]/);
  },
);

test('a note stays on this device: it is shown again and is not in the draft or its link', () => {
  draftStorage(uk, finishedUk());
  const note = 'Ask HR for the employment letter';
  expect(saveNote('uk', note)).toBe(true);
  const state = loadProgress('en');
  expect(state.countries[0].note).toBe(note);
  expect(render(state, 'en')).toMatch(
    new RegExp(`<textarea id="progress-note-uk"[^>]*>${note}</textarea>`),
  );
  expect(storage.get(noteKey('uk'))).toBe(note);
  const draft = draftStorage(uk).draft!;
  const link = Buffer.from(encodeDraft(uk, draft), 'base64url').toString(
    'utf8',
  );
  expect(link).not.toContain(note);
  expect(storage.get(draftKey('uk'))).not.toContain(note);
  expect([...storage.keys()].some((key) => key.includes('scenarios'))).toBe(
    false,
  );
});

test('without storage, notes are disabled and the existing storage notice is shown', () => {
  draftStorage(uk, finishedUk());
  vi.stubGlobal('localStorage', {
    getItem() {
      throw new Error('denied');
    },
    setItem() {
      throw new Error('denied');
    },
  });
  const state = loadProgress('zh-CN');
  expect(state.available).toBe(false);
  expect(state.countries.map(({ id }) => id)).toEqual(['uk']);
  const page = render(state, 'zh-CN');
  expect(page).toContain(t('form.storageUnavailable'));
  expect(page).toMatch(/<textarea id="progress-note-uk"[^>]*disabled=""/);
  expect(saveNote('uk', 'x')).toBe(false);
});

test.each(locales)(
  'a refused write turns the page to the storage notice in %s',
  (locale) => {
    draftStorage(uk, finishedUk());
    // Storage can be read, but refuses every write (for example when full).
    vi.stubGlobal('localStorage', {
      ...workingStorage,
      setItem() {
        throw new DOMException('Full', 'QuotaExceededError');
      },
    });
    const state = loadProgress(locale);
    expect(state.countries.map(({ id }) => id)).toEqual(['uk']);
    // The first summary could not be stored.
    expect(storage.has(summaryKey('uk'))).toBe(false);
    expect(state.available).toBe(false);
    const page = render(state, locale);
    expect(page).toContain(
      `<p class="${site.notice} ${site.warning}" role="status">${t('form.storageUnavailable', locale)}</p>`,
    );
    expect(page).toMatch(/<textarea id="progress-note-uk"[^>]*disabled=""/);
    // Saving a note and confirming changes report the refusal.
    expect(saveNote('uk', 'x')).toBe(false);
    expect(acknowledgeChanges('uk', state.countries[0].summary)).toBe(false);
  },
);

type Element = ReactElement<Record<string, unknown>>;
function findAll(
  node: ReactNode,
  match: (element: Element) => boolean,
  found: Element[] = [],
) {
  if (Array.isArray(node)) node.forEach((item) => findAll(item, match, found));
  else if (isValidElement<Record<string, unknown>>(node)) {
    if (match(node)) found.push(node);
    findAll(node.props.children as ReactNode, match, found);
  }
  return found;
}

// ProgressPage outside React: its state is kept here, and its effect runs
// once after the first render, as when the page opens.
function mountProgressPage(locale: Locale) {
  hooks.locale = locale;
  const states: unknown[] = [];
  const effects: (() => void)[] = [];
  let tree = undefined as unknown as ReactElement<
    Parameters<typeof ProgressView>[0]
  >;
  const rerender = () => {
    let index = 0;
    hooks.current = {
      state(initial) {
        const i = index++;
        if (!(i in states))
          states[i] =
            typeof initial === 'function'
              ? (initial as () => unknown)()
              : initial;
        return [
          states[i],
          (next) => {
            states[i] =
              typeof next === 'function'
                ? (next as (value: unknown) => unknown)(states[i])
                : next;
          },
        ];
      },
      effect(fn) {
        effects.push(fn);
      },
    };
    try {
      tree = ProgressPage() as typeof tree;
    } finally {
      hooks.current = undefined;
    }
  };
  rerender();
  effects.splice(0).forEach((fn) => fn());
  rerender();
  return {
    rerender,
    html: () =>
      renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          {tree}
        </LocaleContext>,
      ),
    // The "Got it" button and the note box of the first card, as rendered.
    controls() {
      hooks.current = {
        state: () => {
          throw new Error('The view keeps no state');
        },
        effect: () => {},
      };
      try {
        const view = ProgressView(tree.props);
        const [card] = findAll(
          view,
          (element) => 'country' in element.props && 'onNote' in element.props,
        );
        const inner = (card.type as (props: object) => ReactNode)(card.props);
        return {
          button: findAll(inner, (element) => element.type === 'button')[0],
          textarea: findAll(inner, (element) => element.type === 'textarea')[0],
        };
      } finally {
        hooks.current = undefined;
      }
    },
  };
}

const refuseWrites = () =>
  vi.stubGlobal('localStorage', {
    ...workingStorage,
    setItem() {
      throw new DOMException('Full', 'QuotaExceededError');
    },
  });

test.each(locales)(
  'when “Got it” cannot be saved, the changes stay listed with the storage notice and notes are disabled in %s',
  (locale) => {
    draftStorage(uk, finishedUk());
    loadProgress(locale);
    const saved = JSON.parse(storage.get(summaryKey('uk'))!);
    const [ruleSetId] = Object.keys(saved.policy);
    saved.policy[ruleSetId] = '2000-01-01';
    storage.set(summaryKey('uk'), JSON.stringify(saved));
    const notice = `<p class="${site.notice} ${site.warning}" role="status">${t('form.storageUnavailable', locale)}</p>`;

    const page = mountProgressPage(locale);
    expect(page.html()).toContain(
      `<h3>${t('progress.changesTitle', locale)}</h3>`,
    );
    expect(page.html()).not.toContain(notice);
    expect(page.html()).not.toMatch(/<textarea[^>]*disabled/);

    refuseWrites();
    const { button } = page.controls();
    expect(button.props.children).toBe(t('progress.acknowledge', locale));
    (button.props.onClick as () => void)();
    page.rerender();
    const html = page.html();
    expect(html).toContain(`<h3>${t('progress.changesTitle', locale)}</h3>`);
    expect(html).toContain(notice);
    expect(html).toMatch(/<textarea id="progress-note-uk"[^>]*disabled=""/);
    expect(JSON.parse(storage.get(summaryKey('uk'))!).policy[ruleSetId]).toBe(
      '2000-01-01',
    );
  },
);

test.each(locales)(
  'when a note cannot be saved, the storage notice is shown and notes are disabled in %s',
  (locale) => {
    draftStorage(uk, finishedUk());
    const notice = `<p class="${site.notice} ${site.warning}" role="status">${t('form.storageUnavailable', locale)}</p>`;
    const page = mountProgressPage(locale);
    expect(page.html()).not.toContain(notice);
    expect(page.html()).not.toMatch(/<textarea[^>]*disabled/);

    refuseWrites();
    const { textarea } = page.controls();
    (textarea.props.onChange as (event: { target: { value: string } }) => void)(
      { target: { value: 'Call the employer' } },
    );
    page.rerender();
    const html = page.html();
    expect(html).toContain(notice);
    expect(html).toMatch(/<textarea id="progress-note-uk"[^>]*disabled=""/);
    expect(storage.has(noteKey('uk'))).toBe(false);
  },
);

test.each(locales)(
  'changes since the last confirmation are listed until acknowledged in %s',
  (locale) => {
    draftStorage(uk, finishedUk());
    const first = loadProgress(locale);
    const [country] = first.countries;
    // The first visit stores the summary and shows no change.
    expect(country.changes).toEqual([]);
    expect(JSON.parse(storage.get(summaryKey('uk'))!)).toEqual(
      JSON.parse(JSON.stringify(country.summary)),
    );
    expect(render(first, locale)).not.toContain(
      t('progress.changesTitle', locale),
    );

    // The confirmed summary had an earlier check date for one rule set,
    // another status and another date on the first pathway, lacked the
    // second pathway and had one that is gone now.
    const saved = JSON.parse(storage.get(summaryKey('uk'))!);
    const [ruleSetId] = Object.keys(saved.policy);
    saved.policy[ruleSetId] = '2000-01-01';
    const [firstPathway, secondPathway] = saved.pathways;
    firstPathway.status = 'REQUIRES_REGULATED_REVIEW';
    const shown = firstPathway.dates as ShownDate[];
    const label = shown[0]?.label ?? 'result.earliest';
    const shownDate = shown[0]?.date;
    firstPathway.dates = [{ label, date: '2000-02-01' }, ...shown.slice(1)];
    saved.pathways = [
      firstPathway,
      {
        column: 'OLD',
        id: 'OLD',
        name: 'Saved pathway name',
        status: 'MET',
        dates: [],
      },
    ];
    storage.set(summaryKey('uk'), JSON.stringify(saved));

    const second = loadProgress(locale);
    const changes = second.countries[0].changes;
    expect(changes.map(({ kind }) => kind)).toEqual([
      'policy',
      'status',
      'date',
      'added',
      'removed',
    ]);
    const { result } = second.countries[0];
    const [pathway] = result.columns[0].pathways;
    const page = render(second, locale);
    const item = (text: string) => `<li>${html(text)}</li>`;
    expect(page).toContain(`<h3>${t('progress.changesTitle', locale)}</h3>`);
    expect(page).toContain(
      item(
        t('progress.change.policy', locale)
          .replace(
            '{ruleSet}',
            ruleSetTitle(
              uk.policy.displayedRuleSets.find(({ id }) => id === ruleSetId)!,
              locale,
            ),
          )
          .replace('{from}', '2000-01-01')
          .replace('{to}', second.countries[0].summary.policy[ruleSetId]),
      ),
    );
    expect(page).toContain(
      item(
        t('progress.change.status', locale)
          .replace('{pathway}', firstPathway.name)
          .replace('{from}', t('outcome.REQUIRES_REGULATED_REVIEW', locale))
          .replace(
            '{to}',
            pathwayTitle(pathway, (key) => t(key, locale)),
          ),
      ),
    );
    expect(page).toContain(
      item(
        t('progress.change.date', locale)
          .replace('{pathway}', firstPathway.name)
          .replace('{label}', t(label, locale))
          .replace('{from}', '2000-02-01')
          .replace('{to}', shownDate ?? t('progress.noDate', locale)),
      ),
    );
    expect(page).toContain(
      item(
        t('progress.change.added', locale).replace(
          '{pathway}',
          secondPathway.name,
        ),
      ),
    );
    // A pathway no longer in the result keeps the name it was saved with.
    expect(page).toContain(
      item(
        t('progress.change.removed', locale).replace(
          '{pathway}',
          'Saved pathway name',
        ),
      ),
    );
    expect(page).not.toContain('>OLD<');
    expect(page).toContain(`>${t('progress.acknowledge', locale)}</button>`);
    // Reopening without confirming still shows the changes.
    expect(loadProgress(locale).countries[0].changes).toEqual(changes);

    // "Got it" makes the current summary the confirmed one.
    expect(acknowledgeChanges('uk', second.countries[0].summary)).toBe(true);
    const third = loadProgress(locale);
    expect(third.countries[0].changes).toEqual([]);
    expect(render(third, locale)).not.toContain(
      t('progress.changesTitle', locale),
    );
  },
);

test.each(locales)(
  'the header links to My progress on every page and the hub has an entry in %s',
  (locale) => {
    for (const path of [
      '/',
      '/uk',
      '/japan/result',
      '/united-states/about',
      '/progress',
    ]) {
      pathname.value = path;
      const page = renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          <SiteShell>
            <main id="main" />
          </SiteShell>
        </LocaleContext>,
      );
      expect(page.match(/<nav[\s\S]*?<\/nav>/)![0]).toContain(
        `<a href="/progress">${t('site.progress', locale)}</a>`,
      );
    }
    pathname.value = '/';
    expect(
      renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          <HubPage />
        </LocaleContext>,
      ),
    ).toContain(`<a href="/progress">${t('hub.progress', locale)}</a>`);
  },
);

test('My progress is a static page listed for offline use and in the sitemap', async () => {
  expect(sitePagePaths).toContain('/progress');
  expect(await offlinePages().json()).toContain('/progress');
  expect(sitemap().map(({ url }) => new URL(url).pathname)).toContain(
    '/progress',
  );
  expect(metadata.description).toBe(t('progress.intro'));
  expect(metadata.openGraph).toMatchObject({ title: t('site.progress') });
  // Before the browser reads the drafts, the page shows its title.
  const page = renderToStaticMarkup(<ProgressRoute />);
  expect(page).toContain(`<h1>${t('site.progress')}</h1>`);
  expect(page).toContain(`<p role="status">${t('result.loading')}</p>`);
});
