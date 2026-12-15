import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';
import { completedDraft } from './helpers';

// Naturalisation and an Employment Pass: unlike the UK card, this one has a
// policy date for each rule set, pathways without a date, and fees.
const malaysiaDraft = {
  version: 1,
  step: 6,
  completed: true,
  simulationDate: '2026-11-25',
  targets: ['cit-naturalisation', 'pass-employment'],
  dateOfBirth: '1985-06-01',
  passes: [],
  trips: [],
  citizenship: { prHeld: true, permanentResidentSince: '2017-03-01' },
};

test('My progress shows the timeline of each finished local draft', async ({
  page,
}) => {
  await page.goto('/progress');
  await page.evaluate(
    (drafts) => {
      for (const [country, draft] of Object.entries(drafts))
        localStorage.setItem(
          `${country}-immigration-draft-v1`,
          JSON.stringify(draft),
        );
    },
    { uk: completedDraft, my: malaysiaDraft },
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
  const malaysia = page.getByRole('article', { name: '马来西亚' });
  await expect(malaysia.locator('ol li').first()).toBeVisible();
  await expect(malaysia.getByText(/^政策核对截至/)).toHaveCount(2);
  await expect(malaysia.getByText(/^暂无日期/)).toContainText('就业准证');
  await expect(malaysia.getByText(/^费用：MYR/).first()).toBeVisible();
  await expect(
    malaysia.getByRole('link', { name: '马来西亚：查看结果' }),
  ).toHaveAttribute('href', '/malaysia/result');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map(
        (v) => `${v.id}: ${v.nodes.length} × ${v.nodes[0]?.target.join(' ')}`,
      ),
  ).toEqual([]);
});
