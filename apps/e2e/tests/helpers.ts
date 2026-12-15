import { expect, type Locator, type Page } from '@playwright/test';
import type { TranslationKey } from '../../web/i18n';
import { zhCN } from '../../web/i18n/zh-CN';
import {
  countryPath,
  siteCountries,
  type CountryId,
} from '../../web/lib/site-countries';

// The first questionnaire step, shown when no draft is saved.
const firstSteps: Record<CountryId, TranslationKey> = {
  uk: 'step.basic',
  au: 'au.form.step0',
  nz: 'nz.step.basics',
  ca: 'ca.step.basics',
  us: 'us.step.start',
  es: 'es.form.step0',
  gr: 'gr.form.step0',
  ie: 'ie.form.step0',
  pt: 'pt.form.step0',
  jp: 'jp.form.step0',
  de: 'de.form.step0',
  my: 'my.form.step0',
};

/** The h1 a site page opens with, from the i18n keys the page renders. */
export function pageHeading(path: string): string {
  const [slug, page = ''] = path.slice(1).split('/');
  if (!slug) return zhCN['hub.title'];
  if (slug === 'progress') return zhCN['site.progress'];
  const { id } = siteCountries.find((country) => country.slug === slug)!;
  const text = (own: string, uk: TranslationKey) =>
    zhCN[id === 'uk' ? uk : (`${id}.${own}` as TranslationKey)];
  return {
    '': text('title', 'home.title'),
    simulate: zhCN[firstSteps[id]],
    result: zhCN['result.title'],
    whatif: zhCN['whatif.title'],
    policy: text('policy.pageTitle', 'policyPage.title'),
    about:
      id === 'uk'
        ? zhCN['about.title']
        : zhCN['about.country.title'].replace('{country}', zhCN[`${id}.name`]),
    game: text('game.title', 'game.title'),
  }[page]!;
}

export const characters = [
  { id: 'skilled-worker', name: '林遥' },
  { id: 'hong-kong-bno', name: '陈嘉宁' },
  { id: 'family-partner', name: '索菲娅' },
  { id: 'graduate', name: '诺拉' },
] as const;

const saveKey = (id: string) => `uk-immigration-life-v3:${id}`;
const openDialog = (page: Page) => page.locator('dialog[open]');
type GameLocale = 'zh-CN' | 'en';
type SavePatch = (
  save: Record<string, unknown> & { day: Record<string, unknown> },
) => void;

/** Close the morning card and any opening event by taking its first choice. */
export async function dismissCards(page: Page) {
  const dialog = openDialog(page);
  for (let i = 0; i < 6; i++) {
    if (!(await dialog.isVisible().catch(() => false))) return;
    // Place menus (they all show opening hours) and talks are not cards.
    const text = await dialog.innerText();
    if (/营业时间|Opening hours|待会儿见|See you later/.test(text)) return;
    await dialog
      .getByRole('button', { disabled: false })
      .filter({ hasNotText: /关闭|显示整句|✕ Close|reveal the full line/ })
      .first()
      .click();
    await page.waitForTimeout(300);
  }
}

/**
 * Start a new game in a country's town and close its opening cards. A new
 * game takes its seed from Date.now() (game-client.tsx), so the clock reads a
 * fixed seed while the game starts: every run draws the same cards and events.
 */
export async function startGame(
  page: Page,
  name: string = '林遥',
  locale: GameLocale = 'zh-CN',
  country: CountryId = 'uk',
) {
  await page.goto(countryPath(country, 'game'));
  await page.evaluate((saves) => {
    for (const key of Object.keys(localStorage))
      if (key.startsWith(saves)) localStorage.removeItem(key);
  }, `${country}-immigration-life`);
  await page.reload();
  if (locale === 'en')
    await page.getByRole('button', { name: 'English' }).click();
  const start = locale === 'en' ? 'Start with ' : '和';
  // Seed 2: every country's English HUD opens at its starting balance and
  // every fast-forwarded quarter brings at least one card.
  await page.evaluate(() => {
    Date.now = () => 2;
  });
  await page
    .getByRole('button', { name: new RegExp(`^${start}${name}`) })
    .click();
  await expect(page.locator('canvas')).toBeVisible();
  await page.evaluate(() => {
    Date.now = () => new Date().getTime();
  });
  await expect(openDialog(page)).toBeVisible();
  await dismissCards(page);
  await expect(openDialog(page)).toHaveCount(0);
}

/**
 * Fast-forward the quarter, taking each card's first choice, until the
 * quarter summary opens. On timeout the error shows the last dialog.
 */
export async function fastForwardToSummary(page: Page) {
  await page.getByRole('button', { name: /快进/ }).first().click();
  await openDialog(page).getByRole('button', { name: '确认' }).click();
  const dialog = openDialog(page);
  const summary = dialog.getByRole('heading', { name: '这一季的小结' });
  const choice = dialog
    .getByRole('button', { disabled: false })
    .filter({ hasNotText: /关闭|显示整句/ })
    .first();
  let last = '';
  await expect(async () => {
    if (await summary.isVisible()) return;
    last = (await dialog.allInnerTexts()).join('\n') || last;
    if (await choice.isVisible()) await choice.click();
    throw new Error(`No quarter summary yet. Last dialog:\n${last}`);
  }).toPass({ timeout: 45_000, intervals: [500] });
}

/** Rewrite the current save in place, then continue in the selected language. */
export async function patchSave(
  page: Page,
  id: string,
  patch: SavePatch | SavePatch[],
  locale: GameLocale = 'zh-CN',
) {
  const patches = Array.isArray(patch) ? patch : [patch];
  await page.evaluate(
    ({ key, source }) => {
      const save = JSON.parse(localStorage.getItem(key)!);
      new Function('save', source)(save);
      localStorage.setItem(key, JSON.stringify(save));
    },
    {
      key: saveKey(id),
      source: patches.map((edit) => `(${edit.toString()})(save);`).join('\n'),
    },
  );
  await page.goto('/uk/game');
  await page
    .getByRole('button', {
      name: locale === 'en' ? 'Continue last game' : '继续上次',
    })
    .click();
  await expect(page.locator('canvas')).toBeVisible();
}

/** A weekday morning at home with nothing pending. */
export function quietMorning(
  save: Record<string, unknown> & { day: Record<string, unknown> },
) {
  for (const field of ['pendingEvent', 'ending', 'trip', 'outcome'])
    delete save[field];
  save.eventQueue = [];
  Object.assign(save.day, {
    minute: 600,
    weather: 'sunny',
    place: 'home',
    deliveries: [],
    done: [],
    talked: [],
    gifted: [],
  });
  delete save.day.festival;
  delete save.day.resumeMinute;
}

/**
 * Walk to a place with the location button and wait for its menu. A random
 * event card may open on arrival instead; take its first choice, then ask for
 * the menu again (standing at the door opens it directly).
 * A custom selection action runs on every attempt.
 */
export async function walkTo(
  page: Page,
  place: string,
  selectPlace = (button: Locator) => button.click(),
) {
  const button = page
    .getByRole('button', { name: new RegExp(`^${place}`) })
    .first();
  const dialog = openDialog(page);
  const menu = dialog.getByRole('heading', { name: place, exact: true });
  for (let attempt = 0; attempt < 3; attempt++) {
    await selectPlace(button);
    await expect(dialog).toBeVisible({ timeout: 30_000 });
    if (await menu.isVisible()) return dialog;
    // Anything other than an event card (another place menu, a talk) is a bug.
    expect(await dialog.innerText()).not.toMatch(
      /营业时间|Opening hours|待会儿见|See you later/,
    );
    // An event card: take its first choice, then let it close.
    await dialog
      .getByRole('button', { disabled: false })
      .filter({ hasNotText: /关闭|显示整句|✕ Close|reveal the full line/ })
      .first()
      .click();
    await page.waitForTimeout(400);
    if (await menu.isVisible()) return dialog;
    if (await dialog.isVisible()) await dismissCards(page);
  }
  await expect(menu).toBeVisible();
  return dialog;
}

export async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
}

// A completed Skilled Worker timeline, written the way the questionnaire stores it.
export const completedDraft = {
  version: 1,
  step: 8,
  completed: true,
  simulationDate: '2026-11-16',
  screening: { criminality: 'no', breach: 'no', debt: 'no' },
  timeline: {
    dateOfBirth: '1994-05-20',
    nationality: 'CHN',
    episodes: [
      {
        route: 'SKILLED_WORKER',
        role: 'MAIN',
        validFrom: '2024-01-15',
        validTo: '2029-01-15',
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
