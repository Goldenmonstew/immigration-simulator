import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { completedDraft } from './helpers';

test('My progress shows the timeline of a finished local draft', async ({
  page,
}) => {
  await page.goto('/progress');
  await page.evaluate(
    (value) =>
      localStorage.setItem('uk-immigration-draft-v1', JSON.stringify(value)),
    completedDraft,
  );
  await page.reload();
  await expect(
    page.getByRole('heading', { level: 1, name: '我的进度' }),
  ).toBeVisible();
  const card = page.getByRole('article', { name: '英国' });
  await expect(card).toBeVisible();
  await expect(card.getByRole('heading', { name: '时间线' })).toBeVisible();
  // Each pathway is either dated on the timeline or listed as undated.
  await expect(
    card.locator('ol li, p:has-text("暂无日期")').first(),
  ).toBeVisible();
  await expect(
    card.getByRole('link', { name: '英国：查看结果' }),
  ).toHaveAttribute('href', '/uk/result');
  await expect(card.getByLabel('备注')).toBeEditable();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map(
        (v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`,
      ),
  ).toEqual([]);
});
