import { existsSync } from 'node:fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type { CountryResult, Locale } from '@uk-immigration/engine';
import * as my from '@uk-immigration/game/my';
import { myGameArt } from '@uk-immigration/game/my/presentation';
import { CountryAssessmentColumns } from '../components/result-view';
import { LocaleContext } from '../i18n/locale';
import { t, withCount, type TranslationKey } from '../i18n';
import { malaysiaModule } from '../lib/malaysia-module';
import { readPageResult } from '../lib/page-result';
import { sitePagePaths, siteCountries } from '../lib/site-countries';
import {
  gameDraft,
  itemIcon,
  myCountry,
  myShell,
} from '../app/malaysia/game/shell';
import { gameKey } from '../app/game-shell/game-ui';
import town from '../public/game/malaysia/town.json';

type State = ReturnType<typeof my.newGame>;
afterEach(() => vi.unstubAllGlobals());
beforeAll(async () => {
  for (const { id } of my.characters) await my.loadCharacter(id);
});

const render = (node: React.ReactNode, locale: Locale = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );
function settle(state: State) {
  while (state.pendingEvent)
    state = my.resolve(state, my.currentEvent(state)!.choices[0].id);
  return state;
}
function visit(state: State, place: string, minute: number) {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(my.tick(state, minute - state.day.minute));
  return settle(my.enter(state, place));
}
function quarterLater(from: State) {
  let next = settle(from);
  for (let i = 0; i < 12 && next.date === from.date && !my.isOver(next); i++)
    next = settle(my.sleep(next));
  return next;
}
/** The same story moved to the workday of a later quarter. */
function on(state: State, date: string) {
  const next = structuredClone(settle(state));
  next.date = date;
  next.quarter = (Math.ceil((Number(date.slice(5, 7)) + 1) / 3) % 4 ||
    4) as never;
  next.day = { ...next.day, date: my.quarterWorkday(date), minute: 420 };
  next.result = my.myRules.evaluate({
    date,
    timeline: next.timeline,
    locale: 'zh-CN',
  });
  return next;
}
const view = (result: CountryResult) =>
  result.columns[0].pathways.map((pathway) => ({
    id: pathway.id,
    status: pathway.status,
    earliestDate: pathway.earliestDate,
    timeStatus: pathway.timeStatus,
    timeEarliestDate: pathway.timeEarliestDate,
    checks: pathway.checks.map((check) => [check.id, check.status]),
  }));
function readBack(state: State) {
  const href = myCountry.resultHref(state);
  expect(href.startsWith('/malaysia/result#s=')).toBe(true);
  const page = readPageResult(
    malaysiaModule,
    'zh-CN',
    href.split('#s=')[1],
    'result',
  );
  expect(page.correction).toBeUndefined();
  expect(page.draft).toEqual(gameDraft(state));
  expect(page.draft!.simulationDate).toBe(state.date);
  expect(view(page.result!)).toEqual(view(state.result));
  // The result page adds the Act A1752 column (task 153). The game's routes
  // are permanent residence and passes, which the Act leaves unchanged.
  expect(page.result!.columns.map((column) => column.id)).toEqual([
    'my.current-law-2026-11',
    'my.constitution-amendment-2025',
  ]);
  expect(view({ ...page.result!, columns: [page.result!.columns[1]] })).toEqual(
    view(state.result),
  );
  return page;
}

test('Malaysia has a game page, entries and its own save and sound keys', () => {
  expect(siteCountries.find(({ id }) => id === 'my')?.hasGame).toBe(true);
  expect(sitePagePaths).toContain('/malaysia/game');
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const state = my.newGame('ep', 4, 'zh-CN');
  expect(myShell.gameStorage('ep', state).available).toBe(true);
  expect([...storage.keys()]).toEqual(['my-immigration-life-v3:ep']);
  expect(myShell.previewGameSave('ep').state).toEqual(state);
  myCountry.sound.setMuted(false);
  expect(storage.get('my-immigration-life-muted')).toBe('false');
});

test.each(['ep', 'spouse'])(
  'the ending link opens the same %s timeline on the Malaysia result page',
  (id) => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    });
    const opening = settle(my.newGame(id, 7, 'zh-CN'));
    const abroad = quarterLater(
      settle(my.doActivity(visit(opening, 'station', 600), 'travel-1')),
    );
    expect(abroad.timeline.trips).toHaveLength(1);
    // A referee and a tax return made mid-quarter, then the quarter after.
    let busy = settle(my.doActivity(visit(opening, 'tax', 600), 'tax-return'));
    busy.friendship.kamala = 200;
    busy = visit(busy, 'college', 1080);
    if (my.npcAt(busy, 'kamala') === 'college')
      busy = settle(my.talk(busy, 'kamala'));
    expect(busy.timeline.records.length).toBeGreaterThan(0);
    const next = quarterLater(busy);
    // Ready to file, filed, and a lapsed pass with a renewal pending.
    const ready = on(opening, id === 'ep' ? '2027-09-01' : '2027-06-01');
    ready.timeline.records.push(
      { kind: 'referee', on: '2026-03-10', npc: 'lim' },
      { kind: 'referee', on: '2026-03-10', npc: 'selvam' },
      { kind: 'sponsor', on: '2026-03-10' },
    );
    ready.result = my.myRules.evaluate({
      date: ready.date,
      timeline: ready.timeline,
      locale: 'zh-CN',
    });
    expect(my.readyToFile(ready)).toBe(true);
    const filed = my.doActivity(visit(ready, 'visa', 600), 'settle');
    expect(filed.ending).toBe('settled');
    // The pass's last quarter with every other requirement met: a renewal
    // filed in time ends pending on the last day, none ends as overstayed.
    const last = on(opening, id === 'ep' ? '2028-12-01' : '2029-06-01');
    last.timeline.records.push(...ready.timeline.records);
    const office = id === 'ep' ? 'esd' : 'visa';
    const pending = quarterLater(
      my.doActivity(visit(last, office, 600), 'extend'),
    );
    expect([pending.ending, pending.date]).toEqual([
      'decision-pending',
      my.currentPass(pending).to,
    ]);
    const lapsed = quarterLater(last);
    expect(lapsed.ending).toBe('overstayed');
    for (const state of [opening, abroad, busy, next, ready, filed, lapsed])
      readBack(state);
    const passCheck =
      id === 'ep' ? 'my.pr.qualifying-pass' : 'my.pr.spouse-pass';
    const status = (result: CountryResult, check?: string) => {
      const pathway = result.columns[0].pathways[0];
      return check
        ? pathway.checks.find((c) => c.id === check)?.status
        : pathway.status;
    };
    const pendingPage = readBack(pending);
    expect(pendingPage.draft!.simulationDate).toBe(my.currentPass(pending).to);
    expect(status(pendingPage.result!)).toBe('UNKNOWN');
    expect(status(pendingPage.result!, passCheck)).toBe('MET');
    const lapsedPage = readBack(lapsed);
    expect(status(lapsedPage.result!)).toBe('NOT_MET');
    expect(status(lapsedPage.result!, passCheck)).toBe('NOT_MET');
    const draft = gameDraft(next);
    expect(draft.trips).toBeUndefined();
    expect(Object.keys(draft).sort()).not.toContain('records');
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the status bar, progress bars and assessment speak Malaysian passes in %s',
  (locale) => {
    const state = my.newGame('spouse', 4, locale);
    const hud = render(<myShell.StatusBar state={state} />, locale);
    expect(hud).toMatch(/RM2\d,\d{3}/);
    expect(hud).toContain(t('game.malay', locale));
    expect(hud).toContain(
      withCount(t('my.game.visa', locale), 'count', my.visaMonthsLeft(state)),
    );
    const bars = render(
      <myShell.ProgressBars state={state} onOpen={vi.fn()} />,
      locale,
    );
    expect(bars).toContain(t('my.game.prColumn', locale));
    expect(bars).toContain(
      t('my.game.timeFuture', locale).replace('{date}', '2027-05-18'),
    );
    const office = settle(my.enter(settle(state), 'council'));
    let menu: React.ReactNode;
    function Probe() {
      menu = myShell.LocationMenu({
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
    expect(html).toContain('town-my.current-law-2026-11-heading');
  },
);

test('a ready application and an expired pass read apart from the countdown', () => {
  const state = on(settle(my.newGame('ep', 4, 'en')), '2027-09-01');
  state.timeline.records.push(
    { kind: 'referee', on: '2026-03-10', npc: 'lim' },
    { kind: 'referee', on: '2026-03-10', npc: 'selvam' },
    { kind: 'sponsor', on: '2026-03-10' },
  );
  state.result = my.myRules.evaluate({
    date: state.date,
    timeline: state.timeline,
    locale: 'en',
  });
  const bars = render(
    <myShell.ProgressBars state={state} onOpen={vi.fn()} />,
    'en',
  );
  expect(bars).toContain(t('my.game.ready', 'en'));
  state.day.date = '2029-02-20';
  expect(render(<myShell.StatusBar state={state} />, 'en')).toContain(
    withCount(t('my.game.visa', 'en'), 'count', 0),
  );
  state.day.date = '2029-03-01';
  const hud = render(<myShell.StatusBar state={state} />, 'en');
  expect(hud).toContain(t('my.game.visaExpired', 'en'));
  expect(hud).not.toContain(withCount(t('my.game.visa', 'en'), 'count', 0));
});

test.each(['zh-CN', 'en'] as const)(
  'Malaysian recipes keep their own cooking steps in %s',
  (locale) => {
    for (const recipe of my.recipes) {
      const shared = `game.prepare-${recipe.id}` as TranslationKey;
      const own = gameKey('my', shared);
      expect(own, recipe.id).toBe(`my.${shared}`);
      expect(t(own, locale), recipe.id).not.toBe(t(shared, locale));
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the kitchen hint and ending furniture use Malaysian wording in %s',
  (locale) => {
    const hint = t(gameKey('my', 'game.kitchenNoIngredients'), locale);
    expect(hint).not.toBe(t('game.kitchenNoIngredients', locale));
    expect(hint).not.toMatch(/池塘|河鲈|pond|perch/);
    const state = settle(my.newGame('ep', 4, locale));
    const shop = my
      .activities({ ...state, day: { ...state.day, minute: 600 } }, 'shop')
      .filter(({ id }) => id.startsWith('furnish-'))
      .map(({ label }) => (locale === 'en' ? label.en : label.zhCN));
    state.flags.push(
      'furnished-reading-chair',
      'furnished-warm-curtains',
      'furnished-desk-lamp',
    );
    const names = myShell
      .endingMemories(state)
      .furnishings.map(({ name }) => (locale === 'en' ? name.en : name.zhCN));
    expect(names).toEqual(
      locale === 'en'
        ? ['Rattan chair', 'Bamboo sun blind', 'Standing fan']
        : ['藤椅', '防晒竹帘', '落地风扇'],
    );
    names.forEach((name, i) => expect(shop[i]).toContain(name));
  },
);

test('every item, character and townsperson has existing art', () => {
  const art = (path: string) =>
    existsSync(new URL(`../public${path}`, import.meta.url));
  for (const item of my.items)
    expect(art(itemIcon(item.id)), item.id).toBe(true);
  for (const id of [
    ...my.characters.map((c) => c.id),
    ...my.npcs.map((n) => n.id),
  ]) {
    expect(myGameArt.cast[id], id).toBeDefined();
    for (const face of ['neutral', 'happy', 'worried'])
      expect(art(myShell.portraitPath(id, face)), id).toBe(true);
    expect(art(myShell.spritePath(id)), id).toBe(true);
  }
  expect(art(myShell.townBanner)).toBe(true);
  expect(art(`/game${myGameArt.tiles}`)).toBe(true);
  for (const sign of myGameArt.shopSigns)
    expect(art(myShell.signPath(sign))).toBe(true);
});

test('the town map has every place, schedule stop and garden plot', () => {
  const layer = (name: string) =>
    town.layers.find((l) => l.name === name)!.objects!;
  const places = new Set(layer('places').map((o) => o.name));
  const anchors = new Set(layer('anchors').map((o) => o.name));
  expect([...places].sort()).toEqual(my.places.map((p) => p.id).sort());
  for (const npc of my.npcs)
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

// review115g-1
const lastQuarter = (id: string) => {
  const opening = settle(my.newGame(id, 5, 'en'));
  return on(opening, id === 'ep' ? '2028-12-01' : '2029-06-01');
};
const office = (id: string) => (id === 'ep' ? 'esd' : 'visa');

test.each(['ep', 'spouse'])(
  'the summary says a %s renewal awaits a decision, through the ending',
  (id) => {
    const last = lastQuarter(id);
    const filed = my.doActivity(visit(last, office(id), 600), 'extend');
    const ended = quarterLater(filed);
    expect(ended.ending).toBe('decision-pending');
    for (const locale of ['zh-CN', 'en'] as const) {
      const html = render(
        <myShell.QuarterSummary
          before={filed}
          after={ended}
          onContinue={vi.fn()}
          onVisit={vi.fn()}
          onVisa={vi.fn()}
        />,
        locale,
      );
      expect(html).toContain(t('my.game.renewedThisSeason', locale));
      expect(html).not.toContain(t('game.renewedThisSeason', locale));
      expect(html).toContain(withCount(t('my.game.visa', locale), 'count', 0));
    }
  },
);

test.each(['ep', 'spouse'])(
  'a %s pass lapsed without a renewal reads as expired at the ending',
  (id) => {
    const last = lastQuarter(id);
    const ended = quarterLater(last);
    expect(ended.ending).toBe('overstayed');
    const html = render(
      <myShell.QuarterSummary
        before={last}
        after={ended}
        onContinue={vi.fn()}
        onVisit={vi.fn()}
        onVisa={vi.fn()}
      />,
      'en',
    );
    expect(html).toContain(t('my.game.visaExpired', 'en'));
    expect(html).not.toMatch(/Pass: \d+ months? left/);
  },
);

test.each([
  ['ep', '2028-12-12', 'esd'],
  ['spouse', '2029-06-12', 'visa'],
] as const)(
  'the %s reminder names the last filing day and place, then stops offering it',
  (id, day, place) => {
    const morning = lastQuarter(id);
    expect(morning.day.date).toBe(day);
    const notice = myCountry.visaNotice!(morning)!;
    expect(notice.zhCN).toContain(day);
    const name = my.places.find((p) => p.id === place)!.name;
    expect(notice.zhCN).toContain(name.zhCN);
    expect(notice.en).toContain(name.en);
    // 07:00: the counter opens at 08:00, so the notice says when and by
    // when to start, and no button sends the player to a closed counter.
    expect(notice.en).toContain('opens at 8:00');
    expect(notice.en).toContain('start by 16:00');
    expect(myCountry.visaPlace!(morning)).toBeNull();
    const open = settle(my.tick(settle(morning), 60));
    expect(myCountry.visaPlace!(open)).toBe(place);
    // The weekend after: no office day is left before the pass ends.
    let weekend = settle(morning);
    for (let i = 0; i < 4 && weekend.day.kind !== 'weekend'; i++)
      weekend = settle(my.sleep(weekend));
    expect(weekend.day.kind).toBe('weekend');
    expect(myCountry.visaPlace!(weekend)).toBeNull();
    const button = t('my.game.visaVisit', 'en');
    expect(
      render(<myShell.VisaReminder state={morning} onVisit={vi.fn()} />, 'en'),
    ).not.toContain(button);
    expect(
      render(<myShell.VisaReminder state={open} onVisit={vi.fn()} />, 'en'),
    ).toContain(button);
    expect(
      render(<myShell.VisaReminder state={weekend} onVisit={vi.fn()} />, 'en'),
    ).not.toContain(button);
    expect(myCountry.visaNotice!(weekend)!.en).toMatch(/no working day/);
    // Filed: the reminder says it is pending and offers no visit.
    const filed = my.doActivity(visit(morning, place, 600), 'extend');
    expect(myCountry.visaPlace!(filed)).toBeNull();
    expect(myCountry.visaNotice!(filed)!.en).toContain('undecided');
  },
);

test('the RP-T bar keeps the renewal assumption and the unmet validity', () => {
  const state = lastQuarter('ep');
  state.result = my.myRules.evaluate({
    date: state.date,
    timeline: state.timeline,
    locale: 'en',
  });
  const bars = render(
    <myShell.ProgressBars state={state} onOpen={vi.fn()} />,
    'en',
  );
  expect(bars).toContain(
    t('my.game.timeFutureRenewal', 'en').replace('{date}', '2029-03-01'),
  );
  expect(bars).toContain('Employment Pass validity left');
  const detail = render(
    <>{myCountry.progressDetail(state, 'pass', (k) => t(k, 'en'))}</>,
    'en',
  );
  expect(detail).toContain('renewed without a break');
});
