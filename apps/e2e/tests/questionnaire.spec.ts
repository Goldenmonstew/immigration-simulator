import { expect, test, type Page } from '@playwright/test';
import { en } from '../../web/i18n/en';
import { zhCN } from '../../web/i18n/zh-CN';

// Clicks through the whole questionnaire from the home page, as a user would,
// and checks the result page against golden cases from
// packages/engine/test/golden/cases.ts.

type Dict = Record<keyof typeof zhCN, string>;

interface Scenario {
  date: string;
  absence?: [string, string];
  outcome: 'outcome.LIKELY_ELIGIBLE' | 'outcome.LIKELY_NOT_ELIGIBLE';
  earliest: Record<'policy.CURRENT_LAW' | 'policy.ANNOUNCED', string>;
}

async function runQuestionnaire(page: Page, t: Dict, s: Scenario) {
  const next = () =>
    page.getByRole('button', { name: t['form.continue'] }).click();
  await page.getByRole('link', { name: t['home.start'] }).click();
  // The first of nine steps shows the progress bar at 1.
  await expect(page.getByRole('main').getByRole('progressbar')).toHaveAttribute(
    'aria-valuenow',
    '1',
  );

  await page.getByLabel(t['basic.dob']).fill('1992-04-10');
  await page
    .getByRole('combobox', { name: t['basic.nationality'] })
    .fill('IND');
  await next();

  for (const key of [
    'screening.criminality',
    'screening.breach',
    'screening.debt',
  ] as const)
    await page
      .getByRole('group', { name: t[key] })
      .getByRole('radio', { name: t['form.no'] })
      .check();
  await next();

  await page.getByRole('button', { name: t['episodes.add'] }).click();
  const episode = page.getByRole('group', { name: `${t['episodes.item']} 1` });
  await episode.getByLabel(t['episodes.route']).selectOption('SKILLED_WORKER');
  await episode.getByLabel(t['episodes.from']).fill('2021-06-01');
  await episode.getByLabel(t['episodes.to']).fill('2027-05-31');
  await episode.getByLabel(t['episodes.soc']).fill('2136');
  await episode.getByLabel(t['episodes.salary']).fill('52000');
  await next();

  if (s.absence) {
    await page.getByRole('button', { name: t['absences.add'] }).click();
    const absence = page.getByRole('group', {
      name: `${t['absences.item']} 1`,
    });
    await absence.getByLabel(t['absences.from']).fill(s.absence[0]);
    await absence.getByLabel(t['absences.to']).fill(s.absence[1]);
  }
  await next();

  for (const year of ['2021-22', '2022-23', '2023-24', '2024-25', '2025-26'])
    await page
      .getByRole('group', { name: year })
      .getByLabel(t['income.earnings'], { exact: true })
      .fill('52000');
  await next();
  await next(); // no benefits
  await next(); // no relationships

  await page.getByLabel(t['english.level']).selectOption({ label: 'B2' });
  await page
    .getByLabel(t['english.life'])
    .selectOption({ label: t['english.passed'] });
  await next();

  await page.getByLabel(t['date.label']).fill(s.date);
  await page.getByRole('button', { name: t['form.results'] }).click();

  await expect(page).toHaveURL('/uk/result');
  await expect(
    page.getByRole('heading', { level: 1, name: t['result.title'] }),
  ).toBeVisible();
  for (const column of ['policy.CURRENT_LAW', 'policy.ANNOUNCED'] as const) {
    const region = page.getByRole('region', { name: t[column], exact: true });
    await expect(
      region.getByRole('heading', { level: 3, name: t[s.outcome] }),
    ).toBeVisible();
    await expect(
      region
        .locator('dt', { hasText: t['result.earliest'] })
        .locator('xpath=following-sibling::dd[1]'),
    ).toHaveText(s.earliest[column]);
  }
}

test('questionnaire by clicks: 5-year Skilled Worker on the day (G-SW-5Y-ON-DAY)', async ({
  page,
}) => {
  await page.goto('/uk');
  await runQuestionnaire(page, zhCN, {
    date: '2026-06-01',
    outcome: 'outcome.LIKELY_ELIGIBLE',
    earliest: {
      'policy.CURRENT_LAW': '2026-06-01',
      'policy.ANNOUNCED': '2026-06-01',
    },
  });
});

for (const timing of ['before comparison', 'during comparison'] as const) {
  for (const navigation of [
    'return link',
    'browser back',
    'return link in a new tab',
  ] as const) {
    test(`UK comparison uses the draft saved ${timing} on ${navigation}`, async ({
      page,
      context,
    }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto('/uk');
      await runQuestionnaire(page, zhCN, {
        date: '2026-06-01',
        outcome: 'outcome.LIKELY_ELIGIBLE',
        earliest: {
          'policy.CURRENT_LAW': '2026-06-01',
          'policy.ANNOUNCED': '2026-06-01',
        },
      });
      await page
        .getByRole('button', { name: zhCN['share.copy'], exact: true })
        .click();
      await expect(
        page.getByText(zhCN['share.copied'], { exact: true }),
      ).toBeVisible();
      const shared = await page.evaluate(() => navigator.clipboard.readText());

      const second = await context.newPage();
      async function saveDate(before: string, date: string) {
        await second.goto('/uk/simulate');
        const field = second.getByLabel(zhCN['date.label']);
        await expect(field).toHaveValue(before);
        await field.fill(date);
        await second
          .getByRole('button', { name: zhCN['form.results'] })
          .click();
        await expect(second).toHaveURL('/uk/result');
        await expect(
          second.getByRole('heading', { name: zhCN['result.title'], level: 1 }),
        ).toBeVisible();
      }
      const stored = (tab: Page) =>
        tab.evaluate(() => ({
          draft: localStorage.getItem('uk-immigration-draft-v1'),
          scenarios: localStorage.getItem('uk-immigration-scenarios-v1'),
        }));
      await saveDate('2026-06-01', '2026-06-02');
      await page.bringToFront();
      await page.goto(shared);
      await expect(page.getByText(zhCN['share.backedUp'])).toBeVisible();
      const originalResult = page.url();
      const imported = await stored(page);
      expect(JSON.parse(imported.draft!)).toMatchObject({
        simulationDate: '2026-06-01',
      });
      expect(JSON.parse(imported.scenarios!)).toMatchObject([
        { id: 'before-share', draft: { simulationDate: '2026-06-02' } },
      ]);
      const saveNewerDraft = () => saveDate('2026-06-01', '2026-05-31');
      if (timing === 'before comparison') await saveNewerDraft();
      await page.bringToFront();
      const compare = page
        .getByRole('link', { name: zhCN['whatif.title'], exact: true })
        .first();
      let comparison = page;
      if (navigation === 'return link in a new tab') {
        const href = await compare.getAttribute('href');
        expect(href).toBeTruthy();
        comparison = await context.newPage();
        await comparison.goto(href!);
      } else {
        await compare.click();
      }
      await expect(comparison).toHaveURL(/\/uk\/whatif#s=/);
      const back = comparison
        .getByRole('region', { name: zhCN['whatif.controls'], exact: true })
        .getByRole('link', { name: zhCN['whatif.back'], exact: true });
      await expect(back).toBeVisible();

      if (timing === 'during comparison') await saveNewerDraft();
      const expectNewerResult = async (tab: Page) => {
        const region = (name: string) =>
          tab.getByRole('region', { name, exact: true });
        await expect(
          region(zhCN['policy.ANNOUNCED']).getByRole('heading', {
            level: 3,
            name: zhCN['outcome.LIKELY_NOT_ELIGIBLE'],
            exact: true,
          }),
        ).toBeVisible();
        await expect(
          region(zhCN['policy.CURRENT_LAW'])
            .locator('dt', { hasText: zhCN['result.earliest'] })
            .locator('xpath=following-sibling::dd[1]'),
        ).toHaveText('2026-05-31');
      };
      await expectNewerResult(second);
      const newer = await stored(second);
      expect(JSON.parse(newer.draft!)).toMatchObject({
        completed: true,
        simulationDate: '2026-05-31',
      });
      expect(newer.scenarios).toBe(imported.scenarios);
      await comparison.bringToFront();
      let resultUrl = originalResult;
      if (navigation === 'browser back') {
        await comparison.goBack();
      } else {
        const href = await back.getAttribute('href');
        expect(href).toBeTruthy();
        resultUrl = new URL(href!, comparison.url()).href;
        await back.click();
      }
      await expect(comparison).toHaveURL(resultUrl);
      await expectNewerResult(comparison);
      expect(await stored(comparison)).toEqual(newer);
    });
  }
}

test('questionnaire by clicks in English: 200 days abroad (G-SW-ABSENCE-200-DAYS)', async ({
  page,
}) => {
  await page.goto('/uk');
  await page.getByRole('button', { name: 'English' }).click();
  await runQuestionnaire(page, en, {
    date: '2026-06-01',
    absence: ['2023-01-10', '2023-07-28'],
    outcome: 'outcome.LIKELY_NOT_ELIGIBLE',
    earliest: {
      'policy.CURRENT_LAW': '2028-06-30',
      'policy.ANNOUNCED': '2028-07-29',
    },
  });
});
