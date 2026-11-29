import { existsSync } from 'node:fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type { CountryResult, Locale } from '@uk-immigration/engine';
import * as au from '@uk-immigration/game/au';
import { auGameArt } from '@uk-immigration/game/au/presentation';
import { auCharges } from '@uk-immigration/policy-data';
import { CountryAssessmentColumns } from '../components/result-view';
import { LocaleContext } from '../i18n/locale';
import { t, withCount, type TranslationKey } from '../i18n';
import { australiaModule } from '../lib/australia-module';
import { readPageResult } from '../lib/page-result';
import { sitePagePaths, siteCountries } from '../lib/site-countries';
import {
  auCountry,
  auShell,
  gameDraft,
  itemIcon,
  shownResult,
} from '../app/australia/game/shell';
import { gameKey } from '../app/game-shell/game-ui';
import town from '../public/game/australia/town.json';

type State = ReturnType<typeof au.newGame>;
afterEach(() => vi.unstubAllGlobals());
beforeAll(async () => {
  for (const { id } of au.characters) await au.loadCharacter(id);
});

const render = (node: React.ReactNode, locale: Locale = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );
function settle(state: State) {
  while (state.pendingEvent)
    state = au.resolve(state, au.currentEvent(state)!.choices[0].id);
  return state;
}

test('Australia has a game page, entries and its own save and sound keys', () => {
  expect(siteCountries.find(({ id }) => id === 'au')?.hasGame).toBe(true);
  expect(sitePagePaths).toContain('/australia/game');
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const state = au.newGame('nurse', 4, 'zh-CN');
  expect(auShell.gameStorage('nurse', state).available).toBe(true);
  expect([...storage.keys()]).toEqual(['au-immigration-life-r2-v3:nurse']);
  expect(auShell.previewGameSave('nurse').state).toEqual(state);
  expect(auShell.previewGameSave('graduate')).toEqual({
    state: undefined,
    available: true,
  });
  auCountry.sound.setMuted(false);
  expect(storage.get('au-immigration-life-muted')).toBe('false');
});

test('a save from the PR preview, before the dated records, counts as no save', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  });
  // The earlier format kept the medical, police and tax progress in the
  // answers themselves, had no `records` and used the earlier save key.
  const state = settle(au.newGame('graduate', 7, 'zh-CN'));
  const old = structuredClone(state);
  delete (old.timeline as Partial<typeof old.timeline>).records;
  Object.assign(old.timeline.publicInterest, {
    health: 'cleared',
    policeDocuments: 'supplied',
  });
  storage.set(
    'au-immigration-life-v3:graduate',
    JSON.stringify({ ...old, clientVersion: 1, diary: [] }),
  );
  expect(auShell.previewGameSave('graduate')).toEqual({
    state: undefined,
    available: true,
  });
});

/** Walk to an open place at a given time, as the town map would. */
function visit(state: State, place: string, minute: number) {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(au.tick(state, minute - state.day.minute));
  return settle(au.enter(state, place));
}
/** Sleep through to the next playable day, answering events on the way. */
function nextDay(state: State) {
  const day = state.dayNumber;
  for (let i = 0; i < 8 && state.dayNumber === day; i++)
    state = settle(au.sleep(settle(state)));
  return state;
}
/** The quarter's workday, the first Tuesday after its first week (game.ts). */
function workday(date: string) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 8);
  while (day.getUTCDay() !== 2) day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}
/**
 * Every 191 document the game records, done in the first quarter, at a later
 * quarter start on its workday (as the shared game begins it).
 */
function ready(state: State, date: string) {
  const next = structuredClone(state);
  Object.assign(next.timeline.records, {
    medical: '2026-03-10',
    police: '2026-03-10',
  });
  next.timeline.regional.assessmentYears = [2023, 2024, 2025, 2026, 2027];
  next.date = date;
  next.day.date = workday(date);
  next.result = au.auRules.evaluate(next);
  return next;
}
const view = (result: CountryResult) =>
  result.columns[0].pathways.map((pathway) => ({
    id: pathway.id,
    status: pathway.status,
    earliestDate: pathway.earliestDate,
    timeEarliestDate: pathway.timeEarliestDate,
    checks: pathway.checks.map((check) => [check.id, check.status, check.kind]),
  }));

test.each([
  ['nurse', '2027-12-01', '2029-09-01'],
  ['graduate', '2027-09-01', '2029-06-01'],
] as const)(
  'the ending link opens the same %s timeline on the Australia result page',
  (id, metOn, lastQuarter) => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    });
    const opening = settle(au.newGame(id, 7, 'zh-CN'));
    // A month home, recorded when the quarter that holds the return begins.
    const abroad = settle(
      au.doActivity(visit(opening, 'station', 600), 'travel-1'),
    );
    expect(abroad.timeline.trips).toHaveLength(1);
    // The medical and police checks on the quarter's playable day, then leave.
    const medical = au.doActivity(
      visit(opening, 'station', 540),
      'health-exam',
    );
    const papers = au.doActivity(visit(medical, 'post', 900), 'police-check');
    const left = au.doActivity(visit(papers, 'station', 1000), 'leave');
    expect(left.ending).toBe('left');
    const lodged = au.doActivity(
      visit(ready(opening, metOn), 'visa', 600),
      'settle',
    );
    expect(lodged.ending).toBe('settled');
    let lapsed = ready(opening, lastQuarter);
    for (let i = 0; i < 6 && !au.isOver(lapsed); i++) lapsed = nextDay(lapsed);
    expect(lapsed.ending).toBe('overstayed');
    for (const state of [opening, abroad, left, lodged, lapsed]) {
      const href = auCountry.resultHref(state);
      expect(href.startsWith('/australia/result#s=')).toBe(true);
      const page = readPageResult(
        australiaModule,
        'zh-CN',
        href.split('#s=')[1],
        'result',
      );
      expect(page.correction, state.ending).toBeUndefined();
      expect(page.draft, state.ending).toEqual(gameDraft(state));
      // The 191 is assessed on the day it went in; the rest at the quarter's start.
      expect(page.draft!.simulationDate).toBe(
        state === lodged ? lodged.day.date : state.date,
      );
      expect(page.draft!.step).toBe(6);
      expect(view(page.result!), state.ending).toEqual(
        view(shownResult(state)),
      );
      expect(au.progress(state).pr.outcome).toBe(
        page.result!.columns[0].pathways[0].status,
      );
    }
    expect(view(lodged.result)[0].status).toBe('UNKNOWN');
    expect(view(lapsed.result)[0].status).toBe('NOT_MET');
  },
);

test('the fast-forward warning says when no workday is left to lodge before the visa ends', () => {
  // The graduate's 485 ends on 2029-07-14; the winter quarter's workday is
  // 2029-06-12 and the spring one 2029-09-11.
  let state = ready(settle(au.newGame('graduate', 7, 'zh-CN')), '2029-06-01');
  state.quarter = 3;
  expect(state.day.date).toBe('2029-06-12');
  // The shared shell shows this notice in the reminder and the fast-forward
  // warning; the visa's real end date stays in the status.
  const notice = (s: State) => auCountry.visaNotice?.(s);
  expect(notice(state)).toBeUndefined();
  expect(auCountry.visaStatus(state).validTo).toBe('2029-07-14');
  // After the service centre closes on its only workday, the window is shut.
  const evening = au.tick(state, 1080 - state.day.minute);
  expect(notice(evening)?.zhCN).toContain('来不及递交 191 了');
  expect(notice(evening)?.en).toContain('Too late to lodge the 191');
  state = nextDay(state);
  expect(state.day.date).toBe('2029-06-16');
  expect(au.currentVisa(state).to! > state.day.date).toBe(true);
  expect(notice(state)).toEqual(notice(evening));
  expect(auCountry.visaStatus(state).validTo).toBe('2029-07-14');
  // A quarter earlier, the winter workday is still ahead.
  let autumn = ready(settle(au.newGame('graduate', 7, 'zh-CN')), '2029-03-01');
  autumn = nextDay(autumn);
  expect(notice(autumn)).toBeUndefined();
});

test('a tax return lodged mid-quarter joins the ending link from the next quarter', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  });
  // The nurse lodges her 2025–26 return at the grand final on 29 August 2026.
  let state = structuredClone(settle(au.newGame('nurse', 7, 'zh-CN')));
  Object.assign(state, { date: '2026-06-01', quarter: 3 });
  state.result = au.auRules.evaluate(state);
  while (state.day.index < 2) state = nextDay(state);
  expect(state.day.date).toBe('2026-08-29');
  const lodged = au.doActivity(visit(state, 'home', 480), 'tax-return');
  const left = au.doActivity(visit(lodged, 'station', 900), 'leave');
  expect(left.ending).toBe('left');
  const page = readPageResult(
    australiaModule,
    'zh-CN',
    auCountry.resultHref(left).split('#s=')[1],
    'result',
  );
  expect(page.correction).toBeUndefined();
  expect(page.draft).toEqual(gameDraft(left));
  expect(page.draft!.regional?.assessmentYears).toEqual([2025]);
  expect(page.draft).not.toHaveProperty('records');
  expect(view(page.result!)).toEqual(view(shownResult(left)));
});

test('leaving on a festival after the visa has ended links the lapse on that day', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  });
  // The graduate's 485 ends on 2029-07-14; the grand final is on 2029-08-25.
  let state = ready(settle(au.newGame('graduate', 7, 'zh-CN')), '2029-06-01');
  state.quarter = 3;
  while (state.day.index < 2) state = nextDay(state);
  expect([state.day.date, state.day.festival]).toEqual([
    '2029-08-25',
    'footy-final',
  ]);
  const hud = render(<auShell.StatusBar state={state} />);
  // The visa ended earlier in the quarter: expired, not "0 months left".
  expect(hud).toContain(t('au.game.visaExpired', 'zh-CN'));
  expect(hud).not.toContain(withCount(t('au.game.visa', 'zh-CN'), 'count', 0));
  // No visa runs on: the fast-forward warning says the game ends this quarter.
  expect(auCountry.visaStatus(state)).toEqual({
    months: 0,
    renewed: false,
    validTo: '2029-07-14',
    expired: true,
  });
  expect(auCountry.visaNotice?.(state)?.zhCN).toContain(
    '签证到期所在的季度结束时，本局结束',
  );
  expect(auCountry.visaNotice?.(state)?.en).toContain(
    'The game ends with the quarter in which the visa expires.',
  );
  expect(view(shownResult(state))[0].status).toBe('NOT_MET');
  const left = au.doActivity(visit(state, 'station', 900), 'leave');
  expect(left.ending).toBe('left');
  const page = readPageResult(
    australiaModule,
    'zh-CN',
    auCountry.resultHref(left).split('#s=')[1],
    'result',
  );
  expect(page.correction).toBeUndefined();
  expect(page.draft).toEqual(gameDraft(left));
  expect(page.draft!.simulationDate).toBe('2029-08-25');
  expect(view(page.result!)).toEqual(view(shownResult(left)));
  expect(view(page.result!)[0].status).toBe('NOT_MET');
});

test('the progress detail says when the last day to lodge has passed', () => {
  // The graduate's last workday before the 485 ends is 2029-06-12; a 191 no
  // longer fits before the centre shuts after 16:00.
  const last = ready(settle(au.newGame('graduate', 7, 'zh-CN')), '2029-06-01');
  last.quarter = 3;
  const detail = (minute: number) =>
    render(
      auCountry.progressDetail(
        au.tick(last, minute - last.day.minute),
        'pr',
        (key) => t(key, 'zh-CN'),
      ),
    );
  const open = '工作日就能递交';
  const closed = au.lodgingClosed.zhCN;
  expect(detail(960)).toContain(open);
  expect(detail(960)).not.toContain(closed);
  expect(detail(961)).toContain(closed);
  expect(detail(961)).not.toContain(open);
});

test('the progress detail lists what the service centre would check that day', () => {
  // Three months home from 2026-03-10: back on 2026-06-10, which leaves the
  // three-year window between the quarter's start (2029-06-01) and its
  // workday (2029-06-12).
  let state = settle(au.newGame('graduate', 7, 'zh-CN'));
  state = au.doActivity(visit(state, 'station', 540), 'health-exam');
  state = au.doActivity(visit(state, 'post', 900), 'police-check');
  state = settle(au.doActivity(visit(state, 'station', 1000), 'travel-3'));
  expect(state.timeline.trips).toEqual([
    { departed: '2026-03-10', returned: '2026-06-10' },
  ]);
  const last = structuredClone(state);
  Object.assign(last, { date: '2029-06-01', quarter: 3 });
  last.day.date = workday(last.date);
  last.stats.money = 9000;
  last.result = au.auRules.evaluate(last);
  expect(last.day.date).toBe('2029-06-12');
  const lodge = au
    .activities(visit(last, 'visa', 600), 'visa')
    .find(({ id }) => id === 'settle')!;
  expect(lodge.label.zhCN).toContain('体检结果由内政部核对');
  expect(lodge.label.zhCN).not.toContain('连续通常居住');
  const detail = render(
    auCountry.progressDetail(last, 'pr', (key) => t(key, 'zh-CN')),
  );
  expect(detail).toContain(t('au.game.pendingMedical', 'zh-CN'));
  expect(detail).not.toContain(t('au.game.pendingResidence', 'zh-CN'));
});

test('a Hong Kong application lodged with usual residence pending links the same assessment', () => {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  });
  const opening = settle(au.newGame('graduate', 7, 'zh-CN'));
  let state = au.doActivity(visit(opening, 'station', 540), 'health-exam');
  state = au.doActivity(visit(state, 'post', 900), 'police-check');
  state = settle(au.doActivity(visit(state, 'station', 1000), 'travel-1'));
  const later = structuredClone(state);
  Object.assign(later, { date: '2027-09-01', quarter: 4 });
  later.day.date = workday(later.date);
  later.result = au.auRules.evaluate(later);
  const lodged = au.doActivity(visit(later, 'visa', 600), 'settle');
  expect(lodged.ending).toBe('settled');
  const page = readPageResult(
    australiaModule,
    'zh-CN',
    auCountry.resultHref(lodged).split('#s=')[1],
    'result',
  );
  expect(page.correction).toBeUndefined();
  expect(page.draft).toEqual(gameDraft(lodged));
  expect(view(page.result!)).toEqual(view(shownResult(lodged)));
  expect(view(page.result!)[0].status).toBe('UNKNOWN');
  expect(au.progress(lodged).pr.outcome).toBe('UNKNOWN');
  // The bar reads 0%, but the application can go in on a workday, given the
  // charge for the stream.
  expect(au.progress(later).pr.percent).toBe(0);
  const fee = `AUD ${auCharges.regionalHk.value.standard[0].toLocaleString('en-AU')}`;
  for (const locale of ['zh-CN', 'en'] as const) {
    const detail = render(
      auCountry.progressDetail(later, 'pr', (key) => t(key, locale)),
      locale,
    );
    expect(detail).toContain(t('au.game.pendingResidence', locale));
    expect(detail).toContain(fee);
  }
  expect(
    render(auCountry.progressDetail(opening, 'pr', (key) => t(key, 'zh-CN'))),
  ).not.toContain(t('au.game.pendingResidence', 'zh-CN'));
});

test.each(['zh-CN', 'en'] as const)(
  'the status bar, progress bar and assessment speak Australian residence in %s',
  (locale) => {
    const state = au.newGame('nurse', 4, locale);
    const hud = render(<auShell.StatusBar state={state} />, locale);
    expect(hud).toContain('$15,000');
    expect(hud).toContain(t('au.game.english', locale));
    // A 1 March start falls in the southern autumn.
    expect(hud).toContain(t('au.game.season2', locale));
    expect(hud).toContain(
      withCount(t('au.game.visa', locale), 'count', au.visaMonthsLeft(state)),
    );
    const bars = render(
      <auShell.ProgressBars state={state} onOpen={vi.fn()} />,
      locale,
    );
    expect(bars).toContain(t('au.game.prColumn', locale));
    expect(bars).toContain('44%');
    expect(bars).toContain(t('country.status.NOT_MET', locale));
    const office = settle(au.enter(settle(state), 'council'));
    let menu: React.ReactNode;
    function Probe() {
      menu = auShell.LocationMenu({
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
    expect(html).toContain('town-au.current-law-2026-11-heading');
    // Checks are labelled by kind and the date named as on the result page.
    expect(html).toContain(t('country.check.time', locale));
    expect(html).toContain(t('country.check.budget', locale));
    const detail = render(
      auCountry.progressDetail(state, 'pr', (key) => t(key, locale)),
      locale,
    );
    expect(detail).toContain(t('au.result.earliest', locale));
  },
);

test.each(['zh-CN', 'en'] as const)(
  'Australian recipes keep their own cooking steps in %s',
  (locale) => {
    for (const recipe of au.recipes) {
      const shared = `game.prepare-${recipe.id}` as TranslationKey;
      const own = gameKey('au', shared);
      expect(own, recipe.id).toBe(`au.${shared}`);
      expect(t(own, locale), recipe.id).not.toBe(t(shared, locale));
    }
    expect(
      t(gameKey('au', 'game.prepare-summer-salad' as TranslationKey), locale),
    ).toBe(
      locale === 'en'
        ? 'Chop and squeeze over some lemon'
        : '切块，挤一点柠檬汁',
    );
    // The UK salad keeps its own step.
    expect(t('game.prepare-salad', locale)).toBe(
      locale === 'en' ? 'Toss gently' : '轻轻拌匀',
    );
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the kitchen hint and ending furniture use Australian wording in %s',
  (locale) => {
    const hint = t(gameKey('au', 'game.kitchenNoIngredients'), locale);
    expect(hint).not.toBe(t('game.kitchenNoIngredients', locale));
    expect(hint).not.toMatch(/池塘|河鲈|pond|perch/);
    expect(hint).toMatch(locale === 'en' ? /flathead.*jetty/ : /鲬鱼.*码头/);
    const state = settle(au.newGame('nurse', 4, locale));
    const shop = au
      .activities({ ...state, day: { ...state.day, minute: 600 } }, 'shop')
      .filter(({ id }) => id.startsWith('furnish-'))
      .map(({ label }) => (locale === 'en' ? label.en : label.zhCN));
    state.flags.push(
      'furnished-reading-chair',
      'furnished-warm-curtains',
      'furnished-desk-lamp',
    );
    const names = auShell
      .endingMemories(state)
      .furnishings.map(({ name }) => (locale === 'en' ? name.en : name.zhCN));
    expect(names).toEqual(
      locale === 'en'
        ? ['Cane armchair', 'Block-out curtains', 'Desk lamp']
        : ['藤编扶手椅', '遮光窗帘', '台灯'],
    );
    expect(shop).toHaveLength(names.length);
    names.forEach((name, i) => expect(shop[i]).toContain(name));
  },
);

test('the details button names the migration agent as the map does', () => {
  const agent = au.places.find(({ id }) => id === 'council')!.name;
  expect(t('au.game.councilDetails', 'zh-CN')).toContain(agent.zhCN);
  expect(t('au.game.councilDetails', 'zh-CN')).not.toContain('事务所');
  expect(t('au.game.councilDetails', 'en')).toContain(agent.en.toLowerCase());
});

test('every item, character and townsperson has existing art', () => {
  const art = (path: string) =>
    existsSync(new URL(`../public${path}`, import.meta.url));
  for (const item of au.items)
    expect(art(itemIcon(item.id)), item.id).toBe(true);
  for (const id of [
    ...au.characters.map((c) => c.id),
    ...au.npcs.map((n) => n.id),
  ]) {
    expect(auGameArt.cast[id], id).toBeDefined();
    for (const face of ['neutral', 'happy', 'worried'])
      expect(art(auShell.portraitPath(id, face)), id).toBe(true);
    expect(art(auShell.spritePath(id)), id).toBe(true);
  }
  expect(art(auShell.townBanner)).toBe(true);
  for (const sign of auGameArt.shopSigns)
    expect(art(auShell.signPath(sign))).toBe(true);
});

test('the town map has every place, schedule stop and garden plot', () => {
  const layer = (name: string) =>
    town.layers.find((l) => l.name === name)!.objects!;
  const places = new Set(layer('places').map((o) => o.name));
  const anchors = new Set(layer('anchors').map((o) => o.name));
  expect([...places].sort()).toEqual(au.places.map((p) => p.id).sort());
  for (const npc of au.npcs)
    for (const rule of npc.schedule)
      for (const { at } of rule.stops)
        if (at !== 'away')
          expect(places.has(at) || anchors.has(at), `${npc.id}: ${at}`).toBe(
            true,
          );
  expect(layer('plots')).toHaveLength(6);
  const [spawn] = layer('spawn');
  const home = layer('places').find((o) => o.name === 'home')!;
  expect([spawn.x, spawn.y - 16]).toEqual([home.x, home.y]);
});
