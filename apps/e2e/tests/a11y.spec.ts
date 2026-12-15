import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from './fixtures';
import { countryPath, sitePagePaths } from '../../web/lib/site-countries';
import { completedDraft, pageHeading, startGame } from './helpers';

async function seriousViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map((v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`);
}

for (const path of sitePagePaths.filter(
  (path) =>
    ![countryPath('uk', 'result'), countryPath('uk', 'whatif')].includes(path),
)) {
  test(`no serious accessibility violations on ${path}`, async ({ page }) => {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(
      page.getByRole('heading', {
        level: 1,
        name: pageHeading(path),
        exact: true,
      }),
    ).toBeVisible();
    expect(await seriousViolations(page)).toEqual([]);
  });
}

test('no serious accessibility violations in the running game', async ({
  page,
}) => {
  await startGame(page);
  expect(await seriousViolations(page)).toEqual([]);
});

test('no serious accessibility violations on the result page', async ({
  page,
}) => {
  await page.goto('/uk');
  await page.evaluate(
    (value) =>
      localStorage.setItem('uk-immigration-draft-v1', JSON.stringify(value)),
    completedDraft,
  );
  await page.goto('/uk/result');
  await expect(
    page.getByRole('heading', { name: '你的路径模拟' }),
  ).toBeVisible();
  expect(await seriousViolations(page)).toEqual([]);
});
