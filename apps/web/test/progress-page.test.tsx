import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { CountryResult } from '@uk-immigration/engine';
import ProgressRoute, { metadata } from '../app/progress/page';
import HubPage from '../app/page';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import sitemap from '../app/sitemap';
import site from '../app/site.module.css';
import resultStyles from '../app/uk/result/result.module.css';
import { ProgressView } from '../components/progress-page';
import { SiteShell } from '../components/site-shell';
import { t, withCount, type TranslationKey } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import { pathwayTitle } from '../lib/country-module';
import type { JapanDraft } from '../lib/japan-draft';
import { japanModule as jp } from '../lib/japan-module';
import {
  acknowledgeChanges,
  daysFrom,
  loadProgress,
  noteKey,
  pathwayName,
  progressChecks,
  progressModule,
  progressTimeline,
  saveNote,
  summarize,
  summaryKey,
  type ProgressState,
} from '../lib/progress';
import { createDraft, type Draft } from '../lib/questionnaire';
import { encodeDraft } from '../lib/share';
import {
  countryPath,
  siteCountries,
  sitePagePaths,
} from '../lib/site-countries';
import { draftStorage, forgetDraft } from '../lib/storage';
import { ukModule as uk } from '../lib/uk-module';
import type { UsDraft } from '../lib/united-states-draft';
import { unitedStatesModule as us } from '../lib/united-states-module';

const pathname = vi.hoisted(() => ({ value: '/progress' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));

const locales = ['zh-CN', 'en'] as const;
type Locale = (typeof locales)[number];
const today = '2026-12-06';

const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => void storage.set(key, value),
    removeItem: (key: string) => void storage.delete(key),
  });
  vi.useFakeTimers({ now: new Date(`${today}T12:00:00Z`), toFake: ['Date'] });
  // Each test starts without a draft kept in this tab.
  for (const { id } of siteCountries) forgetDraft(progressModule(id));
});
afterEach(() => {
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

const relative = (date: string, locale: Locale) => {
  const days = daysFrom(today, date);
  return days < 0
    ? withCount(t('progress.daysAgo', locale), 'days', -days)
    : withCount(t('progress.daysLeft', locale), 'days', days);
};

test.each(locales)(
  'finished UK, US and Japan drafts each get a card with links, a dated timeline and open items in %s',
  (locale) => {
    saveDrafts();
    const state = loadProgress(locale);
    // Countries follow the site order.
    expect(state.countries.map(({ id }) => id)).toEqual(['uk', 'us', 'jp']);
    expect(state.rejected).toEqual([]);
    expect(state.available).toBe(true);
    const page = render(state, locale);
    const p = punct(locale);
    const cards = page.match(/<article\b[\s\S]*?<\/article>/g)!;
    expect(cards).toHaveLength(3);
    const tr = (key: TranslationKey) => t(key, locale);
    let dated = 0;
    state.countries.forEach((country, index) => {
      const { id, draft, result } = country;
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
      expect(card).toContain(
        `${t('policy.asOf', locale)}${p.colon}<time dateTime="${result.policyAsOf}">${result.policyAsOf}</time>`,
      );
      // The result page and questionnaire, without a share link.
      expect(card).toContain(`href="${countryPath(id, 'result')}"`);
      expect(card).toContain(`href="${countryPath(id, 'simulate')}"`);
      expect(card).toContain(`>${t('form.results', locale)}</a>`);
      expect(card).toContain(`>${t('result.edit', locale)}</a>`);
      expect(card).not.toMatch(/#(s|draft)=/);

      // Every date of the result, earliest first, with its pathway, status
      // and the days from today.
      const { items, undated } = progressTimeline(progressModule(id), result);
      const dates = [...card.matchAll(/<li><time dateTime="([^"]+)">/g)].map(
        (match) => match[1],
      );
      expect(dates).toEqual(items.map((item) => item.date));
      expect(dates).toEqual([...dates].sort());
      dated += dates.length;
      for (const item of items) {
        expect(card).toContain(`<strong>${html(item.name)}</strong>`);
        expect(card).toContain(html(pathwayTitle(item.pathway, tr)));
        expect(card).toContain(relative(item.date, locale));
      }
      if (undated.length)
        expect(card).toContain(
          html(
            `${t('progress.noDate', locale)}${p.colon}${undated.map((item) => item.name).join(p.list)}`,
          ),
        );

      const { budget, unknown, pending } = progressChecks(result);
      for (const { check } of budget) {
        expect(card).toContain(`<strong>${html(check.title)}</strong>`);
        expect(card).toContain(`<p>${html(check.explanation)}</p>`);
      }
      if (unknown)
        expect(card).toContain(
          withCount(t('progress.unknownChecks', locale), 'count', unknown),
        );
      if (pending.length)
        expect(card).toContain(
          `<a href="${countryPath(id, 'policy')}#rules-heading">${pending.join(p.list)}</a>`,
        );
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

// A result with two columns, every kind of date, a fee budget and open items.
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
            },
            {
              id: 'OPEN',
              title: 'Open check',
              explanation: 'Not yet known.',
              sources: [],
              status: 'UNKNOWN',
              kind: 'requirement',
            },
            {
              id: 'SKIPPED',
              title: 'Skipped check',
              explanation: 'Does not apply.',
              sources: [],
              status: 'UNKNOWN',
              applicable: false,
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
      ],
    },
    {
      id: 'B',
      title: 'Column B',
      pathways: [
        {
          id: 'UNDATED',
          title: 'Undated',
          status: 'NOT_MET',
          assumptions: [],
          checks: [],
        },
      ],
    },
  ],
};

test.each(locales)(
  'the timeline sorts every date and counts days from the device date in %s',
  (locale) => {
    const p = punct(locale);
    const state: ProgressState = {
      countries: [
        {
          id: 'us',
          draft: {
            version: 1,
            step: 0,
            completed: true,
            simulationDate: '2026-11-21',
          },
          result: sample,
          summary: summarize(sample),
          changes: [],
          note: '',
        },
      ],
      rejected: [],
      available: true,
    };
    const page = render(state, locale);
    const badge = (tone: string, status: string) =>
      `<span class="${site.badge} ${tone}">${status}</span>`;
    const line = (
      date: string,
      label: string,
      name: string,
      status: string,
      after: string,
    ) =>
      `<li><time dateTime="${date}">${date}</time> · ${label}${p.colon}<strong>${name}</strong> ${status} <span class="${site.muted}">${after}</span></li>`;
    expect(page).toContain(
      `<ol class="${site.progressTimeline}">${[
        line(
          '2026-11-30',
          t('country.returnDeadline', locale),
          'Column A · Travel',
          badge(resultStyles.success, t('country.status.MET', locale)),
          withCount(t('progress.daysAgo', locale), 'days', 6),
        ),
        line(
          '2026-12-01',
          t('country.timeDate', locale),
          'Column A · Naturalization',
          badge(
            resultStyles.unknown,
            t('country.status.FUTURE', locale).replace('{date}', '2027-03-01'),
          ),
          withCount(t('progress.daysAgo', locale), 'days', 5),
        ),
        line(
          '2027-03-01',
          t('us.result.filingDate', locale),
          'Column A · Naturalization',
          badge(
            resultStyles.unknown,
            t('country.status.FUTURE', locale).replace('{date}', '2027-03-01'),
          ),
          withCount(t('progress.daysLeft', locale), 'days', 85),
        ),
      ].join(
        '',
      )}</ol><p>${t('progress.noDate', locale)}${p.colon}Column B · Undated</p>`,
    );
    expect(page).toContain(
      `<h3>${t('progress.checksTitle', locale)}</h3><ul><li><strong>Filing fee</strong><p>Budget for the filing fee.</p></li></ul>`,
    );
    // Checks that do not apply are not counted as open.
    expect(page).toContain(
      `<p>${withCount(t('progress.unknownChecks', locale), 'count', 1)}</p>`,
    );
    expect(page).toContain(
      `<p>${t('pilot.pending', locale)}${p.colon}<a href="/united-states/policy#rules-heading">PD-012</a></p>`,
    );
  },
);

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
  'without a finished draft the page explains itself and links to every questionnaire in %s',
  (locale) => {
    // A questionnaire that has only been started is not shown either.
    draftStorage(uk, createDraft());
    const state = loadProgress(locale);
    expect(state).toEqual({ countries: [], rejected: [], available: true });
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

    // The confirmed summary had an earlier policy check date, another status
    // and another date on the first pathway.
    const saved = JSON.parse(storage.get(summaryKey('uk'))!);
    saved.policyAsOf = '2000-01-01';
    saved.pathways[0].status = 'REQUIRES_REGULATED_REVIEW';
    saved.pathways[0].earliestDate = '2000-02-01';
    storage.set(summaryKey('uk'), JSON.stringify(saved));

    const second = loadProgress(locale);
    const changes = second.countries[0].changes;
    expect(changes.map(({ kind }) => kind)).toEqual([
      'policy',
      'status',
      'date',
    ]);
    const { result } = second.countries[0];
    const [column] = result.columns;
    const [pathway] = column.pathways;
    const name = pathwayName(column, pathway, result.columns.length);
    const page = render(second, locale);
    expect(page).toContain(`<h3>${t('progress.changesTitle', locale)}</h3>`);
    expect(page).toContain(
      `<li>${t('progress.change.policy', locale)
        .replace('{from}', '2000-01-01')
        .replace('{to}', result.policyAsOf)}</li>`,
    );
    expect(page).toContain(
      `<li>${html(
        t('progress.change.status', locale)
          .replace('{pathway}', name)
          .replace('{from}', t('outcome.REQUIRES_REGULATED_REVIEW', locale))
          .replace(
            '{to}',
            pathwayTitle(pathway, (key) => t(key, locale)),
          ),
      )}</li>`,
    );
    expect(page).toContain(
      `<li>${html(
        t('progress.change.date', locale)
          .replace('{pathway}', name)
          .replace('{label}', t('result.earliest', locale))
          .replace('{from}', '2000-02-01')
          .replace(
            '{to}',
            pathway.earliestDate ?? t('progress.noDate', locale),
          ),
      )}</li>`,
    );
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
