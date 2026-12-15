import { expect, test, type Page } from './fixtures';
import {
  dismissCards,
  fastForwardToSummary,
  noHorizontalScroll,
  startGame,
  walkTo,
} from './helpers';

const characters = [
  { id: 'cook', zh: '乔尔·包蒂斯塔', en: 'Joel Bautista' },
  { id: 'exporter', zh: '周雨桐', en: 'Yutong Zhou' },
] as const;
const openDialog = (page: Page) => page.locator('dialog[open]');

const startSpainGame = (
  page: Page,
  name: string = characters[0].zh,
  locale: 'zh-CN' | 'en' = 'zh-CN',
) => startGame(page, name, locale, 'es');

const save = (page: Page, id: string) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? 'null'),
    `es-immigration-life-v3:${id}`,
  );

test('the Spain game page lists both residents with its own banner', async ({
  page,
  request,
}) => {
  const html = await (await request.get('/spain/game')).text();
  expect(html).toContain('/game/spain/town-banner.png');
  expect(html).toContain('移民生活 · 维拉马尔');
  await page.goto('/spain/game');
  for (const { zh } of characters)
    await expect(
      page.getByRole('button', { name: new RegExp(`^和${zh}`) }),
    ).toBeVisible();
  await page.goto('/spain');
  await expect(
    page.getByRole('link', { name: /维拉马尔生活/ }),
  ).toHaveAttribute('href', '/spain/game');
});

test('a new resident walks to the seafront bench and watches the sea', async ({
  page,
}) => {
  await startSpainGame(page);
  // The residence card runs to 2027-08-31 (see es-pack.test.ts).
  await expect(page.getByText('居留卡剩余 17 个月').first()).toBeVisible();
  const bench = await walkTo(page, '海滨长椅');
  await bench.getByRole('button', { name: /坐着看海/ }).click();
  await expect
    .poll(async () => (await save(page, 'cook'))?.day.done)
    .toContain('bench');
});

test('fast-forwarding the first spring reaches the summary with Spanish routes', async ({
  page,
}) => {
  await startSpainGame(page, characters[1].zh);
  await expect(page.getByText('长期居留').first()).toBeVisible();
  await expect(page.getByText('入籍').first()).toBeVisible();
  await fastForwardToSummary(page);
  await expect(openDialog(page).getByText(/居留卡剩余/)).toBeVisible();
  await openDialog(page).getByRole('button', { name: '迎接下一季' }).click();
  await dismissCards(page);
  await expect(page.getByText(/第 1 年 · 第 3 季/).first()).toBeVisible();
  expect((await save(page, 'exporter'))?.date).toBe('2026-06-01');
});

test('the English interface shows the residence card and Spanish study', async ({
  page,
}) => {
  await startSpainGame(page, characters[0].en, 'en');
  const hud = page.locator('header').filter({ hasText: 'Joel Bautista' });
  await expect(hud.getByText('Residence card: 17 months left')).toBeVisible();
  await expect(hud.getByText('Spanish', { exact: true })).toBeVisible();
  await expect(hud.getByText('€5,200', { exact: true })).toBeVisible();
  expect(await hud.innerText()).not.toMatch(/[㐀-鿿]/);
  await walkTo(page, 'Plaça dels Tarongers');
});

test.describe('at phone width', () => {
  test.use({ viewport: { width: 375, height: 812 }, hasTouch: true });
  test('the town is playable from the places drawer', async ({ page }) => {
    await startSpainGame(page);
    await noHorizontalScroll(page);
    const drawer = page.getByRole('button', { name: '镇上地点' });
    const square = await walkTo(page, '橙树广场', async () => {
      await drawer.click();
      await openDialog(page)
        .getByRole('button', { name: /^橙树广场/ })
        .click();
    });
    await expect(square.getByText(/营业时间/)).toBeVisible();
    await noHorizontalScroll(page);
  });
});
