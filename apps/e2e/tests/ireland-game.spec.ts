import { expect, test, type Page } from '@playwright/test';
import { dismissCards, noHorizontalScroll, walkTo } from './helpers';

const characters = [
  { id: 'gep', zh: '马特乌斯·里贝罗', en: 'Mateus Ribeiro' },
  { id: 'spouse', zh: '何静怡', en: 'Jingyi He' },
] as const;
const openDialog = (page: Page) => page.locator('dialog[open]');

async function startIrelandGame(
  page: Page,
  name: string = characters[0].zh,
  locale: 'zh-CN' | 'en' = 'zh-CN',
) {
  await page.goto('/ireland/game');
  await page.evaluate(() => {
    for (const key of Object.keys(localStorage))
      if (key.startsWith('ie-immigration-life')) localStorage.removeItem(key);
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
    `ie-immigration-life-v3:${id}`,
  );

test('the Ireland game page lists both residents with its own banner', async ({
  page,
  request,
}) => {
  const html = await (await request.get('/ireland/game')).text();
  expect(html).toContain('/game/ireland/town-banner.png');
  expect(html).toContain('移民生活 · 运河畔');
  await page.goto('/ireland/game');
  for (const { zh } of characters)
    await expect(
      page.getByRole('button', { name: new RegExp(`^和${zh}`) }),
    ).toBeVisible();
  await page.goto('/ireland');
  await expect(page.getByRole('link', { name: /运河畔生活/ })).toHaveAttribute(
    'href',
    '/ireland/game',
  );
});

test('a new resident walks to the canal bench and watches the swans', async ({
  page,
}) => {
  await startIrelandGame(page);
  // The IRP runs to 2028-07-02: 27 months from the first working day.
  await expect(page.getByText('IRP 剩余 27 个月').first()).toBeVisible();
  const bench = await walkTo(page, '运河边长椅');
  await bench.getByRole('button', { name: /坐着看天鹅/ }).click();
  await expect
    .poll(async () => (await save(page, 'gep'))?.day.done)
    .toContain('bench');
});

test('fast-forwarding the first spring reaches the summary with Irish routes', async ({
  page,
}) => {
  await startIrelandGame(page, characters[1].zh);
  await expect(page.getByText('居留许可').first()).toBeVisible();
  await expect(page.getByText('入籍').first()).toBeVisible();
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
  await expect(openDialog(page).getByText(/IRP 剩余/)).toBeVisible();
  await openDialog(page).getByRole('button', { name: '迎接下一季' }).click();
  await dismissCards(page);
  await expect(page.getByText(/第 1 年 · 第 3 季/).first()).toBeVisible();
  expect((await save(page, 'spouse'))?.date).toBe('2026-06-01');
});

test('the English interface shows the IRP and English study', async ({
  page,
}) => {
  await startIrelandGame(page, characters[0].en, 'en');
  const hud = page.locator('header').filter({ hasText: 'Mateus Ribeiro' });
  await expect(hud.getByText('IRP: 27 months left')).toBeVisible();
  await expect(hud.getByText('English', { exact: true })).toBeVisible();
  // The opening card can spend a little, so match the format, not the amount.
  await expect(hud.getByText(/^€\d{1,2},\d{3}$/)).toBeVisible();
  expect(await hud.innerText()).not.toMatch(/[㐀-鿿]/);
  await walkTo(page, 'Canal green');
});

test.describe('at phone width', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });
  test('the town is playable from the places drawer', async ({ page }) => {
    await startIrelandGame(page);
    await noHorizontalScroll(page);
    const drawer = page.getByRole('button', { name: '镇上地点' });
    const green = await walkTo(page, '运河广场', async () => {
      await drawer.click();
      await openDialog(page)
        .getByRole('button', { name: /^运河广场/ })
        .click();
    });
    await expect(green.getByText(/营业时间/)).toBeVisible();
    await noHorizontalScroll(page);
  });
});
