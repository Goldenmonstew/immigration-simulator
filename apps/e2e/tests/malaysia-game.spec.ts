import { expect, test, type Page } from '@playwright/test';
import { dismissCards, noHorizontalScroll, walkTo } from './helpers';

const characters = [
  { id: 'ep', zh: '阿南雅·拉奥', en: 'Ananya Rao' },
  { id: 'spouse', zh: '阮秋河', en: 'Nguyen Thu Ha' },
] as const;
const openDialog = (page: Page) => page.locator('dialog[open]');

async function startMalaysiaGame(
  page: Page,
  name: string = characters[0].zh,
  locale: 'zh-CN' | 'en' = 'zh-CN',
) {
  await page.goto('/malaysia/game');
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage))
      if (key.startsWith('my-immigration-life')) localStorage.removeItem(key);
  });
  await page.reload();
  if (locale === 'en')
    await page.getByRole('button', { name: 'English' }).click();
  const start = locale === 'en' ? 'Start with ' : '和';
  await page
    .getByRole('button', { name: new RegExp(`^${start}${name}`) })
    .click();
  await expect(page.locator('canvas')).toBeVisible();
  await expect(openDialog(page)).toBeVisible();
  await dismissCards(page);
  await expect(openDialog(page)).toHaveCount(0);
}

const save = (page: Page, id: string) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? 'null'),
    `my-immigration-life-v3:${id}`,
  );

test('the Malaysia game page lists both residents with its own banner', async ({
  page,
  request,
}) => {
  const html = await (await request.get('/malaysia/game')).text();
  expect(html).toContain('/game/malaysia/town-banner.png');
  expect(html).toContain('移民生活 · 巴尤花园');
  await page.goto('/malaysia/game');
  for (const { zh } of characters)
    await expect(
      page.getByRole('button', { name: new RegExp(`^和${zh}`) }),
    ).toBeVisible();
  await page.goto('/malaysia');
  await expect(
    page.getByRole('link', { name: /巴尤花园生活/ }),
  ).toHaveAttribute('href', '/malaysia/game');
});

test('a new resident walks to the lakeside bench and watches the lake', async ({
  page,
}) => {
  await startMalaysiaGame(page);
  await expect(page.getByText('准证剩余 35 个月').first()).toBeVisible();
  const bench = await walkTo(page, '湖边长椅');
  await bench.getByRole('button', { name: /坐着看湖/ }).click();
  await expect
    .poll(async () => (await save(page, 'ep'))?.day.done)
    .toContain('bench');
});

test('fast-forwarding the first spring reaches the summary with Malaysian routes', async ({
  page,
}) => {
  await startMalaysiaGame(page, characters[1].zh);
  await expect(page.getByText('永久居留').first()).toBeVisible();
  await expect(page.getByText('长期准证').first()).toBeVisible();
  await page.getByRole('button', { name: /快进/ }).first().click();
  await openDialog(page).getByRole('button', { name: '确认' }).click();
  const summary = openDialog(page).getByRole('heading', {
    name: '这一季的小结',
  });
  for (let i = 0; i < 30 && !(await summary.isVisible()); i++) {
    const dialog = openDialog(page);
    if (await dialog.isVisible())
      await dialog
        .getByRole('button', { disabled: false })
        .filter({ hasNotText: /关闭|显示整句/ })
        .first()
        .click();
    await page.waitForTimeout(500);
  }
  await expect(summary).toBeVisible();
  await expect(openDialog(page).getByText(/准证剩余/)).toBeVisible();
  await openDialog(page).getByRole('button', { name: '迎接下一季' }).click();
  await dismissCards(page);
  await expect(page.getByText(/第 1 年 · 第 3 季/).first()).toBeVisible();
  expect((await save(page, 'spouse'))?.date).toBe('2026-06-01');
});

test('the English interface shows the pass and Malay study', async ({
  page,
}) => {
  await startMalaysiaGame(page, characters[0].en, 'en');
  const hud = page.locator('header').filter({ hasText: 'Ananya Rao' });
  await expect(hud.getByText('Pass: 35 months left')).toBeVisible();
  await expect(hud.getByText('Malay', { exact: true })).toBeVisible();
  // The opening card can spend a little, so match the format, not the amount.
  await expect(hud.getByText(/^RM\d{2},\d{3}$/)).toBeVisible();
  expect(await hud.innerText()).not.toMatch(/[㐀-鿿]/);
  await walkTo(page, 'Dataran Bayu');
});

test.describe('at phone width', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });
  test('the town is playable from the places drawer', async ({ page }) => {
    await startMalaysiaGame(page);
    await noHorizontalScroll(page);
    const drawer = page.getByRole('button', { name: '镇上地点' });
    const square = await walkTo(page, '巴尤广场', async () => {
      await drawer.click();
      await openDialog(page)
        .getByRole('button', { name: /^巴尤广场/ })
        .click();
    });
    await expect(
      square.getByText(/营业时间|坐着|逛|告示/).first(),
    ).toBeVisible();
    await noHorizontalScroll(page);
  });
});
