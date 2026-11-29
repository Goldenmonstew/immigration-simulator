import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import AboutPage, { metadata } from '../app/uk/about/page';
import { GET as offlinePages } from '../app/offline-pages.json/route';
import Home from '../app/uk/page';
import PolicyPage from '../app/uk/policy/page';
import { ResultView } from './uk-result-views';
import { SiteShell } from '../components/site-shell';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { policyAsOf, displayedRuleSets } from '../lib/policy';
import { createDraft, runSimulation } from '../lib/questionnaire';

vi.mock('next/navigation', () => ({ usePathname: () => '/uk/about' }));

test.each(['zh-CN', 'en'] as const)(
  'about renders its method, policy data, privacy and feedback in %s',
  (locale) => {
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <SiteShell>
          <AboutPage />
        </SiteShell>
      </LocaleContext>,
    );
    for (const key of [
      'about.title',
      'about.intro',
      'about.limits',
      'about.currentLawScope',
      'about.reforms',
      'about.reformScope',
      'about.informationGaps',
      'about.pending',
      'about.localPrivacy',
      'about.sharePrivacy',
      'about.analyticsPrivacy',
      'about.feedbackTitle',
      'about.feedbackIntro',
      'about.feedbackPrivacy',
    ] as const)
      expect(html).toContain(t(key, locale));
    expect(html).toContain(`dateTime="${policyAsOf}">${policyAsOf}</time>`);
    for (const ruleSet of displayedRuleSets) {
      expect(html).toContain(`<code>${ruleSet.id}</code>`);
      expect(html).toContain(t(`policy.${ruleSet.status}`, locale));
    }
    expect(html).toContain('href="/uk/about"');
    expect(html).toContain('href="/uk/policy"');
    expect(html).toContain('href="/uk/policy#rules-heading"');
    expect(renderToStaticMarkup(<PolicyPage />)).toContain(
      'id="rules-heading"',
    );
    const feedbackUrl =
      'https://github.com/Goldenmonstew/immigration-simulator/issues/new?template=feedback.md';
    const feedbackSection = html.match(
      /<section[^>]*aria-labelledby="about-feedback"[^>]*>[\s\S]*?<\/section>/,
    )?.[0];
    expect(feedbackSection).toContain(
      `<a href="${feedbackUrl}" target="_blank" rel="noreferrer">${t('about.feedbackLink', locale)}</a>`,
    );
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0];
    expect(footer).toContain(
      `<a href="${feedbackUrl}" target="_blank" rel="noreferrer">${t('site.feedback', locale)}</a>`,
    );
    expect(footer).toContain(
      `href="/uk/policy">${t('site.policy', locale)}</a>`,
    );
    expect(footer).toContain(`href="/uk/about">${t('site.about', locale)}</a>`);
    if (locale === 'en') expect(html).not.toMatch(/[\u3400-\u9fff：、（）]/);
  },
);

test('about exports static social metadata', () => {
  expect(metadata.description).toBe(t('about.intro'));
  expect(metadata.openGraph).toMatchObject({
    title: t('about.title'),
    type: 'website',
  });
});

test.each(['zh-CN', 'en'] as const)(
  'home and about include five-year partner children in the %s current-law scope',
  (locale) => {
    const coverage =
      locale === 'zh-CN'
        ? 'Appendix FM 5 年路线伴侣的子女（Immigration Rules Part 8 第 298 段）'
        : 'children of Appendix FM partners on the 5-year route (paragraph 298 of Part 8 of the Immigration Rules)';
    const outdated =
      locale === 'zh-CN'
        ? 'Appendix FM 5 年路线伴侣的子女、其余路线'
        : 'The separate settlement requirements of children of Appendix FM partners on the 5-year route';
    for (const page of [<Home key="home" />, <AboutPage key="about" />]) {
      const html = renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          {page}
        </LocaleContext>,
      );
      expect(html).toContain(coverage);
      expect(html).not.toContain(outdated);
      if (locale === 'en') expect(html).not.toMatch(/[\u3400-\u9fff：、（）]/);
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'home and result disclaimers link to about in %s, including short circuits',
  (locale) => {
    const draft = createDraft();
    const results = [runSimulation(draft, locale)];
    draft.screening.criminality = 'yes';
    results.push(runSimulation(draft, locale));
    for (const page of [
      <Home key="home" />,
      ...results.map((result, i) => <ResultView key={i} result={result} />),
    ]) {
      const html = renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          {page}
        </LocaleContext>,
      );
      expect(html).toContain(t('home.disclaimer', locale));
      expect(html).toContain(
        `<a href="/uk/about">${t('about.link', locale)}</a>`,
      );
      // Home stays free of GitHub links; result pages may link a rule to a
      // pre-filled issue, which carries the rule id but never the user's inputs.
      const links = [
        ...html.matchAll(/href="(https:\/\/github\.com[^"]*)"/g),
      ].map((match) => decodeURIComponent(match[1].replaceAll('&amp;', '&')));
      if (page.key === 'home') expect(links).toEqual([]);
      for (const link of links) {
        expect(link).toMatch(/\/issues\/new\?labels=feedback&title=\[/);
        expect(link).not.toMatch(/dateOfBirth|nationality|share=|#s=/);
      }
    }
  },
);

test('the service worker precaches about and names its cache after the build', async () => {
  const source = readFileSync(
    new URL('../public/sw.js', import.meta.url),
    'utf8',
  );
  expect(await offlinePages().json()).toContain('/uk/about');
  expect(source).toContain("fetch(at('/offline-pages.json')");
  expect(source).toContain(
    'const CACHE_NAME = `${CACHE_PREFIX}__CACHE_VERSION__`;',
  );
  // The build runs the same script on out/sw.js and fails as it does here.
  const stamp = (text: string, BUILD_SHA: string) => {
    const file = join(mkdtempSync(join(tmpdir(), 'sw-')), 'sw.js');
    writeFileSync(file, text);
    execFileSync(
      process.execPath,
      [
        fileURLToPath(new URL('../scripts/stamp-sw.mjs', import.meta.url)),
        file,
      ],
      { env: { ...process.env, BUILD_SHA }, stdio: 'pipe' },
    );
    return readFileSync(file, 'utf8');
  };
  const released = stamp(source, 'abc1234def5678');
  expect(released).toContain('const CACHE_NAME = `${CACHE_PREFIX}abc1234`;');
  expect(released).not.toContain('__CACHE_VERSION__');
  expect(stamp(source, '')).toContain(
    'const CACHE_NAME = `${CACHE_PREFIX}dev`;',
  );
  expect(() => stamp(released, 'fedcba9')).toThrow();
});

test('the privacy note says which copy of the site counts visits', () => {
  expect(t('about.analyticsPrivacy')).toContain(
    'Cloudflare Pages 主站使用 Cloudflare Web Analytics 统计访问，GitHub Pages 镜像没有访问统计；不使用 cookie',
  );
  expect(t('about.analyticsPrivacy', 'en')).toContain(
    'The main site on Cloudflare Pages uses Cloudflare Web Analytics for visitor statistics; the GitHub Pages mirror has none. No cookies are used',
  );
  // The error report part stays. Unhandled rejections and React boundary
  // errors carry no code position, so it is only sent when available.
  expect(t('about.analyticsPrivacy')).toContain(
    '不包含错误的具体文字，也不包含你的输入',
  );
  expect(t('about.analyticsPrivacy')).toContain('能取得时还有出错的代码位置');
  expect(t('about.analyticsPrivacy', 'en')).toContain(
    'plus the code location when available',
  );
  expect(t('about.analyticsPrivacy')).not.toContain('错误类型与出错的代码位置');
});
