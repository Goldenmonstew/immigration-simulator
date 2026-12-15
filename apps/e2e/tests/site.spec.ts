import { expect, test, type Page } from './fixtures';
import { zhCN } from '../../web/i18n/zh-CN';
import {
  countryPath,
  siteCountries,
  sitePagePaths,
} from '../../web/lib/site-countries';
import { completedDraft as draft, pageHeading, startGame } from './helpers';

test(
  'home page leads into the questionnaire',
  { tag: '@smoke' },
  async ({ page }) => {
    await page.goto('/uk');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page).toHaveScreenshot('home.png');
    await page.getByRole('link', { name: '开始模拟' }).click();
    await expect(page).toHaveURL('/uk/simulate');
    await expect(page.getByRole('heading', { name: '基本信息' })).toBeVisible();
    await expect(page).toHaveScreenshot('simulate-step-1.png');
  },
);

test(
  'a completed timeline shows both assessment columns',
  { tag: '@smoke' },
  async ({ page }) => {
    await page.goto('/uk');
    await page.evaluate(
      (value) =>
        localStorage.setItem('uk-immigration-draft-v1', JSON.stringify(value)),
      draft,
    );
    await page.goto('/uk/result');
    await expect(
      page.getByRole('heading', { name: '你的路径模拟' }),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: '现行法律' }).first(),
    ).toBeVisible();
    await expect(
      page.getByRole('heading', { name: /已公布改革/ }).first(),
    ).toBeVisible();
  },
);

for (const path of siteCountries.flatMap(({ id }) => [
  countryPath(id, 'policy'),
  countryPath(id, 'about'),
])) {
  test(`${path} renders`, async ({ page }) => {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: pageHeading(path),
        exact: true,
      }),
    ).toBeVisible();
  });
}

test('the service worker keeps the site pages available offline', async ({
  page,
  context,
}) => {
  await page.goto('/uk');
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
  await context.setOffline(true);
  const last = countryPath('ie', 'simulate');
  for (const path of [...sitePagePaths.filter((path) => path !== last), last]) {
    expect((await page.goto(path))?.ok()).toBe(true);
  }
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  // The last page's script is cached too: the Ireland questionnaire works offline.
  await page.locator('#ie-simulationDate').fill('2026-11-23');
  await page.locator('#ie-pathway-IE-NATURALISATION').check();
  await page.getByRole('button', { name: '继续', exact: true }).click();
  await expect(
    page.getByRole('heading', { level: 1, name: '许可、出入境与登记' }),
  ).toBeFocused();
});

/**
 * Open the home page and wait until the service worker controls it: its
 * install has cached the site by then.
 */
async function installServiceWorker(page: Page) {
  await page.goto('/');
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBe(true);
}

// Someone who never opened a game online can start it offline: the game's
// lazily loaded scripts and its images and maps all come from the cache.
for (const [country, name] of [
  ['uk', '林遥'],
  ['my', '阿南雅·拉奥'],
] as const) {
  test(`the ${country} game starts on the first offline visit`, async ({
    page,
    context,
  }) => {
    await installServiceWorker(page);
    await context.setOffline(true);
    const failed: string[] = [];
    page.on('requestfailed', (request) => {
      const { pathname } = new URL(request.url());
      if (/^\/(_next\/static|game)\//.test(pathname)) failed.push(pathname);
    });
    await startGame(page, name, 'zh-CN', country);
    expect(failed).toEqual([]);
  });
}

// review129-1 #6: a saved draft the questionnaire cannot read stays saved
// until the user changes something.
for (const country of ['uk', 'ca', 'nz'] as const) {
  test(`opening the ${country} questionnaire keeps a rejected local draft`, async ({
    page,
  }) => {
    const key = `${country}-immigration-draft-v1`;
    const rejected = JSON.stringify({
      version: 1,
      step: 0,
      completed: 'false',
      simulationDate: '2026-11-16',
    });
    await page.goto(countryPath(country, 'result'));
    await page.evaluate(
      ([key, value]) => localStorage.setItem(key, value),
      [key, rejected],
    );
    await page.goto(countryPath(country, 'simulate'));
    await expect(
      page.getByText(zhCN['form.draftUnreadable'], { exact: true }),
    ).toBeVisible();
    await page.waitForTimeout(500);
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
      rejected,
    );
  });
}
