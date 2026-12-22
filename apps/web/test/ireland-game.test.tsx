import { existsSync } from 'node:fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type { CountryResult, Locale } from '@uk-immigration/engine';
import * as ie from '@uk-immigration/game/ie';
import { ieGameArt } from '@uk-immigration/game/ie/presentation';
import { CountryAssessmentColumns } from '../components/result-view';
import { LocaleContext } from '../i18n/locale';
import { t, withCount, type TranslationKey } from '../i18n';
import { irelandModule } from '../lib/ireland-module';
import { readPageResult } from '../lib/page-result';
import { sitePagePaths, siteCountries } from '../lib/site-countries';
import {
  gameDraft,
  ieCountry,
  ieShell,
  itemIcon,
  shownResult,
} from '../app/ireland/game/shell';
import { gameKey } from '../app/game-shell/game-ui';
import town from '../public/game/ireland/town.json';

type State = ReturnType<typeof ie.newGame>;
afterEach(() => vi.unstubAllGlobals());
beforeAll(async () => {
  for (const { id } of ie.characters) await ie.loadCharacter(id);
});

const render = (node: React.ReactNode, locale: Locale = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );
function settle(state: State) {
  while (state.pendingEvent)
    state = ie.resolve(state, ie.currentEvent(state)!.choices[0].id);
  return state;
}
function nextQuarter(state: State) {
  const date = state.date;
  for (let i = 0; i < 12 && state.date === date && !ie.isOver(state); i++)
    state = settle(ie.sleep(settle(state)));
  return settle(state);
}
function quarterOf(state: State, date: string) {
  while (state.date < date && !ie.isOver(state)) state = nextQuarter(state);
  return state;
}
function visit(state: State, place: string, minute: number) {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(ie.tick(state, minute - state.day.minute));
  return settle(ie.enter(state, place));
}

test('Ireland has a game page, entries and its own save and sound keys', () => {
  expect(siteCountries.find(({ id }) => id === 'ie')?.hasGame).toBe(true);
  expect(sitePagePaths).toContain('/ireland/game');
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const state = ie.newGame('gep', 4, 'zh-CN');
  expect(ieShell.gameStorage('gep', state).available).toBe(true);
  expect([...storage.keys()]).toEqual(['ie-immigration-life-v3:gep']);
  expect(ieShell.previewGameSave('gep').state).toEqual(state);
  ieCountry.sound.setMuted(false);
  expect(storage.get('ie-immigration-life-muted')).toBe('false');
});

const view = (result: CountryResult) =>
  result.columns[0].pathways.map((pathway) => ({
    id: pathway.id,
    status: pathway.status,
    earliestDate: pathway.earliestDate,
    summary: pathway.summary,
    checks: pathway.checks.map((check) => [
      check.id,
      check.status,
      check.kind,
      check.title,
      check.explanation,
    ]),
  }));
/** Open the ending link the way the Ireland result page reads it. */
function openResult(state: State) {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  });
  const href = ieCountry.resultHref(state);
  expect(href.startsWith('/ireland/result#s=')).toBe(true);
  return readPageResult(irelandModule, 'zh-CN', href.split('#s=')[1], 'result');
}
function expectSameResult(state: State) {
  const page = openResult(state);
  expect(page.correction).toBeUndefined();
  expect(page.draft).toEqual(gameDraft(state));
  expect(page.draft!.simulationDate).toBe(ie.assessmentDay(state));
  expect(view(page.result!)).toEqual(view(shownResult(state)));
  // The progress bars show the result page's conclusions.
  const progress = ie.progress(state);
  for (const column of ['stamp', 'nat'] as const)
    expect(progress[column].outcome).toBe(
      ie.pathwayOf(page.result!, state.timeline, column)!.status,
    );
}

test.each(['gep', 'spouse'])(
  'the ending link opens the same %s timeline on the Ireland result page',
  (id) => {
    const opening = settle(ie.newGame(id, 7, 'zh-CN'));
    const sorted = settle(ie.doActivity(opening, 'residence-proofs'));
    const abroad = settle(
      ie.doActivity(visit(sorted, 'station', 600), 'travel-1'),
    );
    expect(abroad.timeline.trips).toHaveLength(1);
    // A move not yet reported, on the day it happens.
    const moved = settle(
      ie.doActivity(visit(sorted, 'home', 900), 'rent-brighter-home'),
    );
    expect(moved.timeline.registration.addressCurrent).toBe(false);
    const left = ie.doActivity(visit(moved, 'station', 960), 'leave');
    expect(left.ending).toBe('left');
    for (const state of [opening, sorted, abroad, moved, left])
      expectSameResult(state);
    expect(gameDraft(opening).familyStage).toBe(
      id === 'spouse' ? 'renewal' : undefined,
    );
  },
);

test('the endings link to the same result: Stamp 4 filed, citizenship filed, IRP lapsed', () => {
  // The GEP holder files the upgrade on 2028-06-13.
  let gep = quarterOf(settle(ie.newGame('gep', 7, 'zh-CN')), '2028-06-01');
  gep = settle(ie.doActivity(visit(gep, 'work', 600), 'employer-letter'));
  gep = settle(ie.doActivity(visit(gep, 'council', 720), 'revenue-records'));
  const upgraded = ie.doActivity(visit(gep, 'visa', 780), 'settle');
  expect(upgraded.ending).toBe('settled');
  expectSameResult(upgraded);
  expect(openResult(upgraded).result!.columns[0].pathways[1]).toMatchObject({
    id: 'IE-STAMP4-57',
    status: 'MET',
  });

  // The spouse renews, then files for citizenship with only ISD's check of
  // the pending renewal left open.
  let spouse = settle(ie.newGame('spouse', 7, 'zh-CN'));
  spouse = settle(ie.doActivity(spouse, 'residence-proofs'));
  const lapsed = quarterOf(spouse, '2027-09-01');
  expect(lapsed.ending).toBe('overstayed');
  expectSameResult(lapsed);
  expect(
    openResult(lapsed).result!.columns[0].pathways.map(({ status }) => status),
  ).toEqual(['NOT_MET', 'NOT_MET']);

  spouse = quarterOf(spouse, '2027-06-01');
  spouse = settle(ie.doActivity(visit(spouse, 'visa', 600), 'extend'));
  expectSameResult(spouse);
  spouse = quarterOf(spouse, '2027-09-01');
  spouse = settle(
    ie.doActivity(visit(spouse, 'home', 600), 'residence-proofs'),
  );
  spouse = visit(spouse, 'college', 660);
  spouse = settle(ie.doActivity(spouse, 'witness'));
  spouse = settle(ie.doActivity(spouse, 'declaration'));
  for (const npc of ['nora', 'declan', 'aoife']) spouse.friendship[npc] = 300;
  spouse = settle(ie.doActivity(spouse, 'referees'));
  const filed = ie.doActivity(visit(spouse, 'visa', 780), 'naturalise');
  expect(filed.ending).toBe('settled');
  expectSameResult(filed);
  // Each opened link also assesses the Citizenship Bill column (task 151).
}, 30_000);

test('task 151: the ending link also opens the Citizenship Bill column, with its new conditions to be confirmed', () => {
  const state = settle(ie.newGame('spouse', 7, 'zh-CN'));
  expectSameResult(state);
  const result = openResult(state).result!;
  expect(result.columns.map(({ id }) => id)).toEqual([
    'ie.current-law-2026-11',
    'ie.citizenship-bill-2026-12',
  ]);
  // The game's own assessment stays on the current law.
  expect(shownResult(state).columns.map(({ id }) => id)).toEqual([
    'ie.current-law-2026-11',
  ]);
  const spouse = result.columns[1].pathways.find(({ id }) => id === 'IE-SPOUSE')!;
  expect(spouse.status).not.toBe('MET');
  for (const id of ['IE-DRAFT-IMMIGRATION-HISTORY', 'IE-DRAFT-LANGUAGE', 'IE-DRAFT-CIVICS'])
    expect(spouse.checks.find((check) => check.id === id)?.status).toBe('UNKNOWN');
  // The in-game panel shows the current law column alone, at full width.
  const html = render(ieCountry.assessment(state, 'town-'));
  expect(html).toContain('town-ie.current-law-2026-11-heading');
  expect(html).not.toContain('ie.citizenship-bill-2026-12');
  expect(html).toContain('grid-template-columns:minmax(0, 1fr)');
});

test.each(['zh-CN', 'en'] as const)(
  'the status bar, progress bars and assessment speak Irish residence in %s',
  (locale) => {
    const state = ie.newGame('spouse', 4, locale);
    const hud = render(<ieShell.StatusBar state={state} />, locale);
    expect(hud).toContain('€7,000');
    expect(hud).toContain(t('game.english', locale));
    expect(hud).toContain(
      withCount(t('ie.game.visa', locale), 'count', ie.visaMonthsLeft(state)),
    );
    const bars = render(
      <ieShell.ProgressBars state={state} onOpen={vi.fn()} />,
      locale,
    );
    expect(bars).toContain(t('ie.game.stampColumn', locale));
    expect(bars).toContain(t('ie.game.natColumn', locale));
    const office = settle(ie.enter(settle(state), 'council'));
    let menu: React.ReactNode;
    function Probe() {
      menu = ieShell.LocationMenu({
        state: { ...office, day: { ...office.day, minute: 600 } },
        location: 'council',
        onChange: vi.fn(),
      });
      return menu;
    }
    const html = render(<Probe />, locale);
    let columns: React.ReactElement | undefined;
    React.Children.forEach(menu, function find(node) {
      if (!React.isValidElement<{ children?: React.ReactNode }>(node)) return;
      if (node.type === CountryAssessmentColumns) columns = node;
      React.Children.forEach(node.props.children, find);
    });
    expect(columns).toBeDefined();
    if (locale === 'en') expect(hud + bars).not.toMatch(/[㐀-鿿]/);
    expect(html).toContain('town-ie.current-law-2026-11-heading');
  },
);

test.each(['zh-CN', 'en'] as const)(
  'an IRP that expired today shows as expired, not as months left, in %s',
  (locale) => {
    const state = settle(ie.newGame('spouse', 4, locale));
    const last = {
      ...state,
      day: { ...state.day, date: '2027-06-30' },
      date: '2027-06-01',
    };
    const after = { ...last, day: { ...last.day, date: '2027-07-01' } };
    expect(ieCountry.visaStatus(last)).toMatchObject({
      months: 0,
      expired: false,
    });
    expect(ieCountry.visaStatus(after)).toMatchObject({
      months: 0,
      expired: true,
    });
    const hud = render(<ieShell.StatusBar state={after} />, locale);
    expect(hud).toContain(t('ie.game.visaExpired', locale));
    // The quarter summary shares the expired line with Malaysia (merge check).
    const summary = render(
      <ieShell.QuarterSummary
        before={last}
        after={after}
        onContinue={vi.fn()}
        onVisit={vi.fn()}
        onVisa={vi.fn()}
      />,
      locale,
    );
    expect(summary).toContain(t('ie.game.visaExpired', locale));
    expect(summary).not.toContain(
      withCount(t('ie.game.visa', locale), 'count', 0),
    );
    expect(render(<ieShell.StatusBar state={last} />, locale)).toContain(
      withCount(t('ie.game.visa', locale), 'count', 0),
    );
    // The office and the reminder say the story ends with the lapse.
    expect(
      ieCountry.visaNotice!(after)![locale === 'en' ? 'en' : 'zhCN'],
    ).toContain('2027-09-01');
  },
);

test.each(['zh-CN', 'en'] as const)(
  'Irish recipes keep their own cooking steps in %s',
  (locale) => {
    for (const recipe of ie.recipes) {
      const shared = `game.prepare-${recipe.id}` as TranslationKey;
      const own = gameKey('ie', shared);
      expect(own, recipe.id).toBe(`ie.${shared}`);
      expect(t(own, locale), recipe.id).not.toBe(t(shared, locale));
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the kitchen hint and ending furniture use Irish wording in %s',
  (locale) => {
    const hint = t(gameKey('ie', 'game.kitchenNoIngredients'), locale);
    expect(hint).not.toBe(t('game.kitchenNoIngredients', locale));
    expect(hint).not.toMatch(/池塘|pond/);
    const state = settle(ie.newGame('gep', 4, locale));
    const shop = ie
      .activities({ ...state, day: { ...state.day, minute: 600 } }, 'shop')
      .filter(({ id }) => id.startsWith('furnish-'))
      .map(({ label }) => (locale === 'en' ? label.en : label.zhCN));
    state.flags.push(
      'furnished-reading-chair',
      'furnished-warm-curtains',
      'furnished-desk-lamp',
    );
    const names = ieShell
      .endingMemories(state)
      .furnishings.map(({ name }) => (locale === 'en' ? name.en : name.zhCN));
    expect(names).toEqual(
      locale === 'en'
        ? ['Old armchair', 'Wool curtains', 'Desk lamp']
        : ['旧扶手椅', '厚呢窗帘', '台灯'],
    );
    names.forEach((name, i) => expect(shop[i]).toContain(name));
  },
);

test('every item, character and townsperson has existing art', () => {
  const art = (path: string) =>
    existsSync(new URL(`../public${path}`, import.meta.url));
  for (const item of ie.items)
    expect(art(itemIcon(item.id)), item.id).toBe(true);
  for (const id of [
    ...ie.characters.map((c) => c.id),
    ...ie.npcs.map((n) => n.id),
  ]) {
    expect(ieGameArt.cast[id], id).toBeDefined();
    for (const face of ['neutral', 'happy', 'worried'])
      expect(art(ieShell.portraitPath(id, face)), id).toBe(true);
    expect(art(ieShell.spritePath(id)), id).toBe(true);
  }
  expect(art(ieShell.townBanner)).toBe(true);
  expect(art(`${ieGameArt.root}${ieGameArt.tiles}`)).toBe(true);
  for (const sign of ieGameArt.shopSigns)
    expect(art(ieShell.signPath(sign))).toBe(true);
});

test('the town map has every place, schedule stop and garden plot', () => {
  const layer = (name: string) =>
    town.layers.find((l) => l.name === name)!.objects!;
  const places = new Set(layer('places').map((o) => o.name));
  const anchors = new Set(layer('anchors').map((o) => o.name));
  expect([...places].sort()).toEqual(ie.places.map((p) => p.id).sort());
  for (const npc of ie.npcs)
    for (const rule of npc.schedule)
      for (const { at } of rule.stops)
        if (at !== 'away' && at !== 'home')
          expect(places.has(at) || anchors.has(at), `${npc.id}: ${at}`).toBe(
            true,
          );
  expect(layer('plots')).toHaveLength(6);
  const [spawn] = layer('spawn');
  const home = layer('places').find((o) => o.name === 'home')!;
  expect([spawn.x, spawn.y - 16]).toEqual([home.x, home.y]);
});

// review109g-1
test.each(['zh-CN', 'en'] as const)(
  'the office names the last renewal hour and says when it has passed, in %s',
  (locale) => {
    const key = locale === 'en' ? 'en' : 'zhCN';
    let state = settle(ie.newGame('spouse', 5, locale));
    state = settle(ie.doActivity(state, 'residence-proofs'));
    state = quarterOf(state, '2027-06-01');
    const notice = ieCountry.placeNote!(state, 'visa')![key];
    expect(notice).toContain('2027-06-30');
    expect(notice).toContain('2027-06-23');
    // review109g-2: the button is there at 16:00 and gone at 16:01.
    expect(notice).toContain(
      locale === 'en' ? 'starting by 16:00' : '最晚 16:00 开始办',
    );
    expect(notice).toContain(
      locale === 'en' ? 'documents are complete' : '材料齐全',
    );
    expect(notice).not.toMatch(/before 16:00|16:00 前/);
    for (let i = 0; i < 2; i++) {
      const day = state.dayNumber;
      while (state.dayNumber === day) state = settle(ie.sleep(settle(state)));
    }
    const lastHour = visit(state, 'visa', 960);
    expect(ieCountry.visaNotice!(lastHour)![key]).toContain('16:00');
    const missed = visit(state, 'visa', 961);
    const text = ieCountry.visaNotice!(missed)![key];
    expect(text).not.toContain('16:00');
    expect(text).toContain('2027-09-01');
  },
);

test('the GEP holder is told the Stamp 1 renewal waits for DETE', () => {
  const state = settle(ie.newGame('gep', 5, 'en'));
  expect(ieCountry.placeNote!(state, 'visa')!.en).toContain('DETE');
});
