import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import type { Metadata } from 'next';
import type { ComponentType } from 'react';
import type { CountryResult } from '@uk-immigration/engine';
import { PolicyStatus, ruleSetStatusText } from '../components/policy-status';
import { SiteShell } from '../components/site-shell';
import { t, type TranslationKey } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import type { CountryPolicy, PolicyRuleSet } from '../lib/policy';
import { policyAsOf, ruleSetTitle } from '../lib/policy';
import {
  countryPath,
  siteCountries,
  sitePagePaths,
  type CountryId,
} from '../lib/site-countries';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import sitemap from '../app/sitemap';
import site from '../app/site.module.css';
import policyStyles from '../app/uk/policy/policy.module.css';
import * as uk from '../app/uk/about/page';
import * as au from '../app/australia/about/page';
import * as nz from '../app/new-zealand/about/page';
import * as ca from '../app/canada/about/page';
import * as us from '../app/united-states/about/page';
import * as es from '../app/spain/about/page';
import * as gr from '../app/greece/about/page';
import * as ie from '../app/ireland/about/page';
import * as pt from '../app/portugal/about/page';
import * as jp from '../app/japan/about/page';
import * as de from '../app/germany/about/page';
import * as my from '../app/malaysia/about/page';
import UkAboutPage from '../app/uk/about/page';
import HubPage from '../app/page';
import UkHome from '../app/uk/page';
import AustraliaHome from '../app/australia/page';
import NewZealandHome from '../app/new-zealand/page';
import CanadaHome from '../app/canada/page';
import UnitedStatesHome from '../app/united-states/page';
import SpainHome from '../app/spain/page';
import GreeceHome from '../app/greece/page';
import IrelandHome from '../app/ireland/page';
import PortugalHome from '../app/portugal/page';
import JapanHome from '../app/japan/page';
import GermanyHome from '../app/germany/page';
import MalaysiaHome from '../app/malaysia/page';
import { PolicyPage } from '../components/policy-page';
import { australiaModule } from '../lib/australia-module';
import { canadaModule } from '../lib/canada-module';
import { germanyModule } from '../lib/germany-module';
import { greeceModule } from '../lib/greece-module';
import { irelandModule } from '../lib/ireland-module';
import { japanModule } from '../lib/japan-module';
import { malaysiaModule } from '../lib/malaysia-module';
import { newZealandModule } from '../lib/new-zealand-module';
import { portugalModule } from '../lib/portugal-module';
import { spainModule } from '../lib/spain-module';
import { ukModule } from '../lib/uk-module';
import { unitedStatesModule } from '../lib/united-states-module';

const pathname = vi.hoisted(() => ({ value: '/' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));

const pages: Record<
  CountryId,
  {
    page: { default: ComponentType; metadata: Metadata };
    policy: CountryPolicy;
  }
> = {
  uk: { page: uk, policy: ukModule.policy },
  au: { page: au, policy: australiaModule.policy },
  nz: { page: nz, policy: newZealandModule.policy },
  ca: { page: ca, policy: canadaModule.policy },
  us: { page: us, policy: unitedStatesModule.policy },
  es: { page: es, policy: spainModule.policy },
  gr: { page: gr, policy: greeceModule.policy },
  ie: { page: ie, policy: irelandModule.policy },
  pt: { page: pt, policy: portugalModule.policy },
  jp: { page: jp, policy: japanModule.policy },
  de: { page: de, policy: germanyModule.policy },
  my: { page: my, policy: malaysiaModule.policy },
};

const ukOnly = [
  'about.columnsTitle',
  'about.currentLaw',
  'about.currentLawScope',
  'about.reforms',
  'about.reformScope',
  'about.informationGaps',
  'about.sources',
  'about.sharePrivacy',
] as const;

// The result page notes that describe each country's second column.
const secondColumnNotes: Partial<Record<CountryId, TranslationKey[]>> = {
  jp: ['jp.result.reformNotice', 'jp.result.familyStayReformNotice'],
  ie: ['ie.result.draftBillNotice'],
  my: ['my.result.amendmentNotice'],
};

// Two brackets side by side, as when a check date in brackets followed a
// rule set title ending in a bracket.
const adjacentBrackets = /）（|\) \(/;

// Changes one property until the test ends, so these tests do not depend on
// what the last source check found.
function setForTest<T extends object, K extends keyof T>(
  target: T,
  key: K,
  value: T[K],
) {
  const before = target[key];
  onTestFinished(() => {
    target[key] = before;
  });
  target[key] = value;
}

// Pages show a date for each rule set when the dates differ.
function checkSecondRuleSetEarlier({
  parameters,
  displayedRuleSets,
}: CountryPolicy) {
  setForTest(parameters[displayedRuleSets[1].id], 'asOf', '2026-11-29');
}

// After the date, the link to the official sites that could not be checked.
function exceptions(id: CountryId, locale: 'zh-CN' | 'en') {
  const p = punct(locale);
  return pages[id].policy.uncheckedSites
    ? `${p.openParen}<a href="${countryPath(id, 'policy')}#unchecked-sites">${t('policy.exceptSites', locale)}</a>${p.closeParen}`
    : '';
}

// The one-line check date, and the line for each rule set when the rule sets
// shown were checked on different dates.
function singleLine(id: CountryId, locale: 'zh-CN' | 'en', asOf: string) {
  return `<p>${t('policy.asOf', locale)} <time dateTime="${asOf}">${asOf}</time>${exceptions(id, locale)}</p>`;
}
function ruleSetLines(id: CountryId, locale: 'zh-CN' | 'en') {
  const { policy } = pages[id];
  return policy.displayedRuleSets.map((ruleSet) => {
    const asOf = policy.parameters[ruleSet.id].asOf;
    return `<p>${t('policy.asOf', locale)} <time dateTime="${asOf}">${asOf}</time>${exceptions(id, locale)} · ${ruleSetTitle(ruleSet, locale)}</p>`;
  });
}

// The policy check section at the top of home, result and What-if pages.
function policyStatus(html: string, locale: 'zh-CN' | 'en') {
  const start = html.indexOf(
    `<section class="${site.policy}" aria-label="${t('policy.asOf', locale)}">`,
  );
  expect(start).toBeGreaterThan(-1);
  return html.slice(start, html.indexOf('</section>', start));
}

function render(path: string, Page: ComponentType, locale: 'zh-CN' | 'en') {
  pathname.value = path;
  return renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      <SiteShell>
        <Page />
      </SiteShell>
    </LocaleContext>,
  );
}

// The snapshot was taken from the UK page before it moved to the shared
// component; the UK page must keep rendering the same text and structure.
test.each(['zh-CN', 'en'] as const)(
  'the UK about page renders as before in %s',
  (locale) => {
    expect(
      renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          <UkAboutPage />
        </LocaleContext>,
      ),
    ).toMatchSnapshot();
  },
);

describe.each(siteCountries.map((country) => [country.id, country] as const))(
  '%s about page',
  (id, { nameKey }) => {
    const { page, policy } = pages[id];
    const about = countryPath(id, 'about');
    const policyPath = countryPath(id, 'policy');

    test.each(['zh-CN', 'en'] as const)(
      'renders its rule sets, check date and policy links in %s',
      (locale) => {
        const html = render(about, page.default, locale);
        const main = html.match(/<main[\s\S]*<\/main>/)![0];
        const cards = main.match(/<article\b[\s\S]*?<\/article>/g)!;
        expect(cards).toHaveLength(policy.displayedRuleSets.length);
        // One rule set gets the single-column layout, as on the policy page.
        expect(main).toContain(
          policy.displayedRuleSets.length === 1
            ? `<div class="${policyStyles.ruleSets} ${policyStyles.singleRuleSet}"><article`
            : `<div class="${policyStyles.ruleSets}"><article`,
        );
        policy.displayedRuleSets.forEach((ruleSet, index) => {
          const card = cards[index];
          expect(card).toContain(`<h3>${ruleSetTitle(ruleSet, locale)}</h3>`);
          expect(card).toContain(ruleSetStatusText(ruleSet, locale));
          expect(card.includes(policyStyles.announcedCard)).toBe(
            ruleSet.kind === 'ANNOUNCED',
          );
          expect(card.includes(site.announced)).toBe(
            ruleSet.kind === 'ANNOUNCED',
          );
          if (id !== 'uk') {
            const generic = t(
              ruleSet.kind === 'LAW'
                ? 'about.country.law'
                : 'about.country.announced',
              locale,
            );
            const notes = index === 1 ? secondColumnNotes[id] : undefined;
            if (notes) {
              for (const key of notes)
                expect(card).toContain(`<p>${t(key, locale)}</p>`);
              expect(card).not.toContain(generic);
            } else expect(card).toContain(`<p>${generic}</p>`);
            expect(card).not.toContain(
              t(`${id}.scope` as TranslationKey, locale),
            );
          }
          expect(main).toContain(`<code>${ruleSet.id}</code>`);
        });
        const asOfs = policy.displayedRuleSets.map(
          (ruleSet) => policy.parameters[ruleSet.id].asOf,
        );
        const p = punct(locale);
        const asOfLine = `<p>${t('policy.asOf', locale)}${p.colon}`;
        if (new Set(asOfs).size === 1) {
          expect(main).toContain(
            `${asOfLine}<time dateTime="${asOfs[0]}">${asOfs[0]}</time>${exceptions(id, locale)}</p>`,
          );
          expect(main.split('<time ')).toHaveLength(2);
        } else {
          // Each rule set as "check date · title: id".
          expect(main).not.toContain(asOfLine);
          policy.displayedRuleSets.forEach((ruleSet, index) =>
            expect(main).toContain(
              `<li>${t('policy.asOf', locale)} <time dateTime="${asOfs[index]}">${asOfs[index]}</time>${exceptions(id, locale)} · ${ruleSetTitle(ruleSet, locale)}${p.colon}<code>${ruleSet.id}</code></li>`,
            ),
          );
          expect(
            main.match(/<h2 id="about-sources"[\s\S]*?<\/ul>/)![0],
          ).not.toMatch(adjacentBrackets);
        }
        expect(main).toContain(
          `href="${policyPath}">${t('about.policyLink', locale)}</a>`,
        );
        expect(main).toContain(
          `href="${policyPath}#rules-heading">${t('about.pendingLink', locale)}</a>`,
        );
        for (const key of [
          'about.intro',
          'about.limits',
          'about.pending',
          'about.localPrivacy',
          'about.analyticsPrivacy',
          'about.feedbackIntro',
          'about.feedbackPrivacy',
        ] as const)
          expect(main).toContain(t(key, locale));
        if (id === 'uk')
          expect(main).toContain(`<p>${t('about.sharePrivacy', locale)}</p>`);
        if (id !== 'uk') {
          expect(main).toContain(
            t('about.country.title', locale).replace(
              '{country}',
              t(nameKey, locale),
            ),
          );
          for (const key of [
            'about.country.informationGaps',
            'about.country.sources',
            'about.country.sharePrivacy',
          ] as const)
            expect(main).toContain(t(key, locale));
          // One rule set gets a singular section title.
          expect(main).toContain(
            `<h2 id="about-columns">${t(
              policy.displayedRuleSets.length === 1
                ? 'about.country.columnTitle'
                : 'about.country.columnsTitle',
              locale,
            )}</h2>`,
          );
          for (const key of ukOnly) expect(main).not.toContain(t(key, locale));
          // The scope text appears once, after the cards and before the
          // information gaps note, spaced from the cards.
          const scope = t(`${id}.scope` as TranslationKey, locale);
          expect(main.split(scope)).toHaveLength(2);
          expect(main).toContain(
            `<p class="${site.narrow} ${site.afterCards}">${scope}</p>`,
          );
          // The United States also lists what is out of scope, as on its
          // home page; no other country has such a text.
          const outOfScope = `<p class="${site.narrow}">${t('us.outOfScope', locale)}</p>`;
          if (id === 'us')
            expect(main).toContain(
              `<p class="${site.narrow} ${site.afterCards}">${scope}</p>${outOfScope}`,
            );
          else expect(main).not.toContain(t('us.outOfScope', locale));
          const scopeAt = main.indexOf(scope);
          expect(scopeAt).toBeGreaterThan(main.lastIndexOf('</article>'));
          expect(scopeAt).toBeLessThan(
            main.indexOf(t('about.country.informationGaps', locale)),
          );
          expect(main).not.toContain('/uk/');
          // The share note does not mention a principal applicant.
          expect(main).not.toMatch(/主申请人|principal applicant/);
        }
        // Countries whose result page shows only the columns that apply to
        // the chosen pathways say so below the cards.
        const resultRuleSets = t('about.country.resultRuleSets', locale);
        if (policy.useResultRuleSets) {
          const noteAt = main.indexOf(
            `<p class="${site.narrow}">${resultRuleSets}</p>`,
          );
          expect(noteAt).toBeGreaterThan(main.lastIndexOf('</article>'));
          expect(noteAt).toBeLessThan(
            main.indexOf(t('about.country.informationGaps', locale)),
          );
        } else expect(main).not.toContain(resultRuleSets);
        // The header and footer point to this country's pages.
        const nav = html.match(/<nav[\s\S]*?<\/nav>/)![0];
        const footer = html.match(/<footer[\s\S]*?<\/footer>/)![0];
        for (const links of [nav, footer]) {
          expect(links).toContain(
            `href="${policyPath}">${t('site.policy', locale)}</a>`,
          );
          expect(links).toContain(
            `href="${about}">${t('site.about', locale)}</a>`,
          );
        }
        if (locale === 'en')
          expect(html).not.toMatch(/[\u3400-\u9fff：、（）]/);
      },
    );

    test('the policy page it links to has the rules list', () => {
      expect(sitePagePaths).toContain(policyPath);
      expect(
        renderToStaticMarkup(<PolicyPage country={{ id, policy }} />),
      ).toContain('id="rules-heading"');
    });

    test('is listed for offline use and in the sitemap', async () => {
      expect(sitePagePaths).toContain(about);
      expect(await offlinePages().json()).toContain(about);
      expect(sitemap().map(({ url }) => new URL(url).pathname)).toContain(
        about,
      );
    });

    test('exports social metadata naming the country', () => {
      if (id === 'uk') {
        expect(page.metadata.description).toBe(t('about.intro'));
        expect(page.metadata.openGraph).toMatchObject({
          title: t('about.title'),
          type: 'website',
        });
        return;
      }
      const name = t(nameKey);
      const description = t('about.country.description').replace(
        '{country}',
        name,
      );
      expect(page.metadata.description).toBe(description);
      expect(page.metadata.openGraph).toMatchObject({
        title: t('about.country.title').replace('{country}', name),
        description,
        type: 'website',
      });
      expect(description).toContain(name);
    });
  },
);

// Japan, Ireland and Malaysia show two rule sets that share one scope text.
describe.each(['jp', 'ie', 'my'] as const)(
  '%s about page with two rule sets',
  (id) => {
    const { page, policy } = pages[id];
    test('only Japan shows the columns by the chosen pathways', () => {
      expect(!!policy.useResultRuleSets).toBe(id === 'jp');
    });
    test.each(['zh-CN', 'en'] as const)(
      'shows the scope text once in %s',
      (locale) => {
        expect(policy.displayedRuleSets).toHaveLength(2);
        const main = render(countryPath(id, 'about'), page.default, locale);
        expect(
          main.split(t(`${id}.scope` as TranslationKey, locale)),
        ).toHaveLength(2);
      },
    );
    test.each(['zh-CN', 'en'] as const)(
      'gives each rule set its own check date in %s',
      (locale) => {
        checkSecondRuleSetEarlier(policy);
        setForTest(policy, 'uncheckedSites', [
          { site: 'example.gov', checkedOn: '2026-11-21' },
        ]);
        const [first, second] = policy.displayedRuleSets.map(
          (ruleSet) => policy.parameters[ruleSet.id].asOf,
        );
        expect(first).not.toBe(second);
        const main = render(countryPath(id, 'about'), page.default, locale);
        const items = main
          .match(/<h2 id="about-sources"[\s\S]*?<\/ul>/)![0]
          .match(/<li>[\s\S]*?<\/li>/g)!;
        expect(items).toHaveLength(2);
        expect(items[0]).toContain(
          `<time dateTime="${first}">${first}</time>${exceptions(id, locale)}`,
        );
        expect(items[1]).toContain(
          `<time dateTime="${second}">${second}</time>${exceptions(id, locale)}`,
        );
        expect(items.join('')).toContain(t('policy.asOf', locale));
        expect(main.split('<time ')).toHaveLength(3);
      },
    );
  },
);

const homes: Record<CountryId, ComponentType> = {
  uk: UkHome,
  au: AustraliaHome,
  nz: NewZealandHome,
  ca: CanadaHome,
  us: UnitedStatesHome,
  es: SpainHome,
  gr: GreeceHome,
  ie: IrelandHome,
  pt: PortugalHome,
  jp: JapanHome,
  de: GermanyHome,
  my: MalaysiaHome,
};

describe.each(siteCountries.map((country) => [country.id] as const))(
  '%s home page',
  (id) => {
    const { policy } = pages[id];

    test.each(['zh-CN', 'en'] as const)(
      'shows the policy check date and links the disclaimer to the about page in %s',
      (locale) => {
        const html = render(countryPath(id), homes[id], locale);
        const status = policyStatus(html, locale);
        const asOfs = policy.displayedRuleSets.map(
          (ruleSet) => policy.parameters[ruleSet.id].asOf,
        );
        const lines =
          new Set(asOfs).size === 1
            ? [singleLine(id, locale, id === 'uk' ? policyAsOf : asOfs[0])]
            : ruleSetLines(id, locale);
        for (const line of lines) expect(status).toContain(line);
        expect(status.split('<time ')).toHaveLength(lines.length + 1);
        expect(html).toContain(
          `<p>${t('home.disclaimer', locale)} <a href="${countryPath(id, 'about')}">${t('about.link', locale)}</a></p>`,
        );
      },
    );
  },
);

// The result and What-if pages pass their result to the policy check
// section, which follows the rule sets that result shows.
function renderStatus(
  id: CountryId,
  columns: PolicyRuleSet[],
  policyAsOf: string,
  locale: 'zh-CN' | 'en',
) {
  const { policy } = pages[id];
  const result: CountryResult = {
    policyAsOf,
    columns: columns.map(({ id }) => ({ id, title: id, pathways: [] })),
  };
  return policyStatus(
    renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <PolicyStatus
          country={{ id, policy }}
          asOf={policyAsOf}
          result={result}
        />
      </LocaleContext>,
    ),
    locale,
  );
}

describe.each([['jp'], ['ie'], ['my']] as const)(
  '%s with rule sets checked on different dates',
  (id) => {
    const { policy } = pages[id];
    const [first] = policy.displayedRuleSets;
    const firstAsOf = policy.parameters[first.id].asOf;

    test.each(['zh-CN', 'en'] as const)(
      'home, result and What-if pages show each rule set check date in %s',
      (locale) => {
        checkSecondRuleSetEarlier(policy);
        const home = render(countryPath(id), homes[id], locale);
        for (const status of [
          policyStatus(home, locale),
          renderStatus(id, policy.displayedRuleSets, firstAsOf, locale),
        ]) {
          // Each rule set as "check date · title", with no brackets side
          // by side. The single line would end with the date.
          expect(status).not.toContain(singleLine(id, locale, firstAsOf));
          for (const line of ruleSetLines(id, locale))
            expect(status).toContain(line);
          expect(status).not.toMatch(adjacentBrackets);
          expect(status.split('<time ')).toHaveLength(
            policy.displayedRuleSets.length + 1,
          );
        }
      },
    );

    // Japan shows only the columns of the chosen pathways; with one column
    // there is one rule set and one check date.
    if (id === 'jp')
      test.each(['zh-CN', 'en'] as const)(
        'one line when the result shows one rule set in %s',
        (locale) => {
          checkSecondRuleSetEarlier(policy);
          const [, second] = policy.displayedRuleSets;
          const secondAsOf = policy.parameters[second.id].asOf;
          for (const [columns, asOf] of [
            [[first], firstAsOf],
            [[second], secondAsOf],
            [[], firstAsOf],
          ] as const) {
            const status = renderStatus(id, [...columns], asOf, locale);
            expect(status).toContain(singleLine(id, locale, asOf));
            expect(status.split('<time ')).toHaveLength(2);
          }
        },
      );
  },
);

// Official sites the source check could not open: the policy page names each
// with the day it was last checked, and the check date on the home, about,
// result and What-if pages links to that sentence.
describe('official sites that could not be checked', () => {
  const statuses = (id: CountryId, locale: 'zh-CN' | 'en') => [
    policyStatus(render(countryPath(id), homes[id], locale), locale),
    render(countryPath(id, 'about'), pages[id].page.default, locale).match(
      /<h2 id="about-sources"[\s\S]*?<\/section>/,
    )![0],
    renderStatus(id, pages[id].policy.displayedRuleSets, '2026-12-21', locale),
  ];
  const policyPage = (id: CountryId, locale: 'zh-CN' | 'en') =>
    render(
      countryPath(id, 'policy'),
      () => <PolicyPage country={{ id, policy: pages[id].policy }} />,
      locale,
    );

  test.each([
    [
      'zh-CN',
      '以下官网该日无法自动核对：fam.state.gov 的两页（上次核对 2026-11-21）、travel.state.gov（上次核对 2026-11-24）',
      '</time>（<a href="/united-states/policy#unchecked-sites">部分官网除外</a>）</p>',
    ],
    [
      'en',
      'Official sites that could not be checked automatically on that date: two fam.state.gov pages (last checked 2026-11-21), travel.state.gov (last checked 2026-11-24)',
      '</time> (<a href="/united-states/policy#unchecked-sites">except some official sites</a>)</p>',
    ],
  ] as const)(
    'the United States names them and links to them in %s',
    (locale, sentence, phrase) => {
      setForTest(pages.us.policy, 'uncheckedSites', [
        {
          site: {
            'zh-CN': 'fam.state.gov 的两页',
            en: 'two fam.state.gov pages',
          },
          checkedOn: '2026-11-21',
        },
        { site: 'travel.state.gov', checkedOn: '2026-11-24' },
      ]);
      const [, line] = policyPage('us', locale).match(
        /<p id="unchecked-sites"[^>]*>(.*?)<\/p>/,
      )!;
      expect(line.replace(/<[^>]*>/g, '')).toBe(sentence);
      for (const status of statuses('us', locale))
        expect(status).toContain(phrase);
    },
  );

  test.each(['zh-CN', 'en'] as const)(
    'Canada, with none, shows neither in %s',
    (locale) => {
      setForTest(pages.ca.policy, 'uncheckedSites', undefined);
      expect(policyPage('ca', locale)).not.toContain('unchecked-sites');
      for (const status of statuses('ca', locale))
        expect(status).toContain('</time></p>');
    },
  );
});

test.each(['zh-CN', 'en'] as const)(
  'the hub country notes list is spaced for tapping in %s',
  (locale) => {
    const html = render('/', HubPage, locale);
    expect(html).toContain(
      `<h3 id="country-notes">${t('hub.countryNotesTitle', locale)}</h3><ul class="${site.countryNotes}">`,
    );
    expect(
      readFileSync(new URL('../app/site.module.css', import.meta.url), 'utf8'),
    ).toContain('.countryNotes li + li {');
  },
);
