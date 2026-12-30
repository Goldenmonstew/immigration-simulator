import { expect, test, type Page } from './fixtures';
import { en } from '../../web/i18n/en';
import { zhCN } from '../../web/i18n/zh-CN';

// Clicks through the whole questionnaire from the home page, as a user would,
// and checks the result page against golden cases from
// packages/engine/test/golden/cases.ts.

type Dict = Record<keyof typeof zhCN, string>;

interface Scenario {
  date: string;
  /** Keys pressed in the date box instead of setting it at once. */
  typed?: string;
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

  const date = page.getByLabel(t['date.label']);
  if (s.typed) await date.pressSequentially(s.typed);
  else await date.fill(s.date);
  await expect(date).toHaveValue(s.date);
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

test('a date typed digit by digit gives a result, and the answers are still there after a reload (task 295)', async ({
  page,
}) => {
  await page.goto('/uk');
  await runQuestionnaire(page, zhCN, {
    // The same digits whether the browser asks for the day or the month first.
    date: '2026-06-06',
    typed: '06062026',
    outcome: 'outcome.LIKELY_ELIGIBLE',
    earliest: {
      'policy.CURRENT_LAW': '2026-06-06',
      'policy.ANNOUNCED': '2026-06-06',
    },
  });
  await page.reload();
  await expect(
    page
      .getByRole('region', { name: zhCN['policy.CURRENT_LAW'], exact: true })
      .getByRole('heading', {
        level: 3,
        name: zhCN['outcome.LIKELY_ELIGIBLE'],
      }),
  ).toBeVisible();
  await page.goto('/uk/simulate');
  await expect(page.getByLabel(zhCN['date.label'])).toHaveValue('2026-06-06');
});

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

const draftKey = 'uk-immigration-draft-v1';
const scenariosKey = 'uk-immigration-scenarios-v1';

function sharedDraft(dateOfBirth: string, simulationDate: string) {
  return {
    version: 1,
    step: 8,
    completed: true,
    simulationDate,
    screening: { criminality: 'no', breach: 'no', debt: 'no' },
    timeline: {
      dateOfBirth,
      nationality: 'CHN',
      episodes: [
        {
          route: 'SKILLED_WORKER',
          role: 'MAIN',
          validFrom: '2021-01-01',
          validTo: '2031-01-01',
        },
      ],
      absences: [],
      incomeYears: [],
      benefits: [],
      relationships: [],
      criminalRecord: [],
      immigrationBreaches: [],
    },
  };
}

const shareHash = (draft: ReturnType<typeof sharedDraft>) =>
  '#s=' +
  Buffer.from(JSON.stringify({ country: 'uk', v: 1, draft })).toString(
    'base64url',
  );

test('UK comparison and share editing keep the draft saved in another tab until submission', async ({
  page,
  context,
}) => {
  const a = sharedDraft('1985-03-04', '2026-11-26');
  const b = sharedDraft('1979-12-30', '2026-11-28');
  const shareA = '/uk/result' + shareHash(a);
  const shareB = '/uk/result' + shareHash(b);
  const main = page.getByRole('main');
  await page.goto(shareA);
  await expect(
    main.getByText(zhCN['share.viewing'], { exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate((key) => localStorage.getItem(key), draftKey),
  ).toBeNull();
  const compare = () =>
    main
      .getByRole('link', { name: zhCN['whatif.title'], exact: true })
      .first()
      .click();
  const back = () =>
    main.getByRole('link', { name: zhCN['whatif.back'], exact: true }).click();
  await compare();
  await expect(main.getByLabel(zhCN['whatif.date'])).toHaveValue(
    a.simulationDate,
  );

  const other = await context.newPage();
  await other.goto('/uk');
  const saved = JSON.stringify(b);
  await other.evaluate(({ key, saved }) => localStorage.setItem(key, saved), {
    key: draftKey,
    saved,
  });
  await page.bringToFront();
  await back();
  await expect(page).toHaveURL(shareA);
  const stored = (key: string) =>
    other.evaluate((key) => localStorage.getItem(key), key);
  expect(await stored(draftKey)).toBe(saved);
  expect(await stored(scenariosKey)).toBeNull();

  for (const [url, draft] of [
    [shareB, b],
    [shareA, a],
  ] as const) {
    await page.goto(url);
    await expect(
      main.getByText(zhCN['share.viewing'], { exact: true }),
    ).toBeVisible();
    await compare();
    await expect(main.getByLabel(zhCN['whatif.date'])).toHaveValue(
      draft.simulationDate,
    );
    await back();
  }
  await main
    .getByRole('link', { name: zhCN['result.edit'], exact: true })
    .last()
    .click();
  await expect(
    main.getByText(zhCN['form.editResult'], { exact: true }),
  ).toBeVisible();
  await expect(main.getByLabel(zhCN['basic.dob'])).toHaveValue(
    a.timeline.dateOfBirth,
  );
  for (let i = 0; i < 8; i++)
    await main
      .getByRole('button', { name: zhCN['form.continue'], exact: true })
      .click();
  expect(await stored(draftKey)).toBe(saved);
  expect(await stored(scenariosKey)).toBeNull();
  await main
    .getByRole('button', { name: zhCN['form.results'], exact: true })
    .click();
  await expect(page).toHaveURL('/uk/result');
  expect(JSON.parse((await stored(draftKey))!)).toMatchObject(a);
  expect(JSON.parse((await stored(scenariosKey))!)).toMatchObject([
    { id: 'before-share', draft: b },
  ]);
});

test('an open UK comparison renews its local snapshot past the retention period', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-02T12:00:00Z') });
  await page.goto('/uk/result');
  await page.evaluate(
    ({ key, draft }) => localStorage.setItem(key, JSON.stringify(draft)),
    {
      key: draftKey,
      draft: sharedDraft('1985-03-04', '2026-11-26'),
    },
  );
  await page.reload();
  await page
    .getByRole('main')
    .getByRole('link', { name: zhCN['whatif.title'], exact: true })
    .first()
    .click();
  await expect(page.getByLabel(zhCN['whatif.date'])).toHaveValue('2026-11-26');
  const id = new URLSearchParams(new URL(page.url()).hash.slice(1)).get(
    'compare',
  );
  expect(id).toBeTruthy();
  const read = () =>
    page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!).savedAt as number,
      'uk-immigration-comparison-v1-' + id,
    );
  const initial = await read();
  await page.clock.fastForward(15 * 60_000);
  expect(await read()).toBeGreaterThan(initial + 10 * 60_000);
});

// The UK's own form on its last step, and the one the other countries share on
// its first.
for (const [path, next, key, id, draft] of [
  [
    '/uk',
    'result.title',
    draftKey,
    'simulationDate',
    { ...sharedDraft('1985-03-04', '2026-11-26'), completed: false },
  ],
  [
    '/canada',
    'ca.step.presence',
    'ca-immigration-draft-v1',
    'ca-simulationDate',
    {
      version: 1,
      step: 0,
      completed: false,
      simulationDate: '2026-11-26',
      goals: ['CA-CITIZENSHIP'],
      answers: {
        dateOfBirth: '1990-01-01',
        permanentResident: '2024-06-01',
        trips: [],
      },
    },
  ],
] as const)
  test(`the year 0019 typed digit by digit stops at its date box, and 2029 goes on: ${path} (task 296)`, async ({
    page,
  }) => {
    await page.goto('/');
    await page.evaluate(
      ({ key, draft }) => localStorage.setItem(key, JSON.stringify(draft)),
      { key, draft },
    );
    await page.goto(`${path}/simulate`);
    const main = page.getByRole('main');
    const date = page.locator(`[id="${id}"]`);
    const goOn = main.locator('button[type="submit"]');
    // The same digits whether the browser asks for the day or the month first.
    await date.pressSequentially('06060019');
    await expect(date).toHaveValue('0019-06-06');
    await goOn.click();
    await expect(date).toBeFocused();
    await expect(date).toHaveAccessibleDescription(
      new RegExp(zhCN['error.year']),
    );
    await expect(page).toHaveURL(`${path}/simulate`);
    await date.pressSequentially('06062029');
    await expect(date).toHaveValue('2029-06-06');
    await goOn.click();
    await expect(
      main.getByRole('heading', { level: 1, name: zhCN[next] }),
    ).toBeVisible();
  });

test('the way into the principal’s answers is called by the words on it (task 296)', async ({
  page,
}) => {
  const draft = sharedDraft('1985-03-04', '2026-11-26');
  const [episode] = draft.timeline.episodes;
  await page.goto('/');
  await page.evaluate(
    ({ key, draft }) => localStorage.setItem(key, JSON.stringify(draft)),
    {
      key: draftKey,
      draft: {
        ...draft,
        completed: false,
        step: 9,
        timeline: {
          ...draft.timeline,
          episodes: [{ ...episode, role: 'DEPENDANT', dependantOf: 'PARTNER' }],
        },
      },
    },
  );
  await page.goto('/uk/simulate');
  await page
    .getByRole('button', { name: zhCN['principal.start'], exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: zhCN['principal.return'] }),
  ).toBeVisible();
});
