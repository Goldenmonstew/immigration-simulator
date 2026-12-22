import { existsSync } from 'node:fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type { CountryResult, Locale } from '@uk-immigration/engine';
import * as pt from '@uk-immigration/game/pt';
import { ptGameArt } from '@uk-immigration/game/pt/presentation';
import { LocaleContext } from '../i18n/locale';
import { t, withCount, type TranslationKey } from '../i18n';
import { activePortugalAnswers } from '../lib/portugal-draft';
import { portugalModule } from '../lib/portugal-module';
import { readPageResult } from '../lib/page-result';
import { sitePagePaths, siteCountries } from '../lib/site-countries';
import {
  PortugalAssessment,
  gameDraft,
  itemIcon,
  ptCountry,
  ptShell,
} from '../app/portugal/game/shell';
import { gameKey } from '../app/game-shell/game-ui';
import town from '../public/game/portugal/town.json';

type State = ReturnType<typeof pt.newGame>;
afterEach(() => vi.unstubAllGlobals());
beforeAll(async () => {
  for (const { id } of pt.characters) await pt.loadCharacter(id);
});

const render = (node: React.ReactNode, locale: Locale = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );
function settle(state: State) {
  while (state.pendingEvent)
    state = pt.resolve(state, pt.currentEvent(state)!.choices[0].id);
  return state;
}
const visit = (state: State, place: string, minute: number) => {
  state = settle(state);
  if (state.day.minute < minute)
    state = settle(pt.tick(state, minute - state.day.minute));
  return settle(pt.enter(state, place));
};
// The quarter's workday: the first Tuesday after its first week.
const workdays: Record<string, string> = {
  '2027-03-01': '2027-03-09',
  '2028-06-01': '2028-06-13',
  '2028-09-01': '2028-09-12',
  '2028-12-01': '2028-12-12',
};
const on = (state: State, date: string) => {
  state.date = date;
  if (state.day.kind === 'workday' && workdays[date])
    state.day.date = workdays[date];
  state.result = pt.ptRules.evaluate(state);
  return state;
};
// A link carries the questions asked on its date: Celeste's story answers both
// the earlier and the amended one on registering her marriage (task 252).
const linked = (state: State) => activePortugalAnswers(gameDraft(state));
const view = (result: CountryResult) =>
  result.columns[0].pathways.map((pathway) => ({
    id: pathway.id,
    status: pathway.status,
    earliestDate: pathway.earliestDate,
    checks: pathway.checks.map((check) => [check.id, check.status]),
  }));

test('Portugal has a game page, entries and its own save and sound keys', () => {
  expect(siteCountries.find(({ id }) => id === 'pt')?.hasGame).toBe(true);
  expect(sitePagePaths).toContain('/portugal/game');
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const state = pt.newGame('worker', 4, 'zh-CN');
  expect(ptShell.gameStorage('worker', state).available).toBe(true);
  expect([...storage.keys()]).toEqual(['pt-immigration-life-v3:worker']);
  expect(ptShell.previewGameSave('worker').state).toEqual(state);
  expect(ptShell.previewGameSave('partner')).toEqual({
    state: undefined,
    available: true,
  });
  ptCountry.sound.setMuted(false);
  expect(storage.get('pt-immigration-life-muted')).toBe('false');
});

test.each(['worker', 'partner'])(
  'the ending link opens the same %s timeline on the Portugal result page',
  (id) => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    });
    const opening = settle(pt.newGame(id, 7, 'zh-CN'));
    const abroad = settle(
      pt.doActivity(visit(opening, 'station', 600), 'travel-1'),
    );
    expect(abroad.timeline.trips).toHaveLength(1);
    const left = pt.doActivity(visit(abroad, 'station', 600), 'leave');
    expect(left.ending).toBe('left');
    // Papers obtained today carry today's date and join the next quarter.
    const ready = structuredClone(opening);
    ready.stats.portuguese = 60;
    const recorded = pt.doActivity(
      visit(ready, 'ward', 1050),
      'criminal-record',
    );
    const today =
      id === 'worker'
        ? pt.doActivity(visit(recorded, 'college', 1110), 'exam')
        : recorded;
    expect(Object.values(today.timeline.steps)).toContain(today.day.date);
    expect(gameDraft(today).residence.criminalRecordAvailable).toBe(false);
    // The application each character can make, with its papers in hand.
    const filing = on(structuredClone(opening), '2027-03-01');
    filing.timeline.steps = {
      ciple: '2026-12-08',
      record: '2026-12-08',
      papers: '2026-12-08',
    };
    filing.result = pt.ptRules.evaluate(filing);
    const applied = pt.doActivity(
      visit(filing, id === 'worker' ? 'visa' : 'bureau', 600),
      id === 'worker' ? 'settle' : 'declare',
    );
    expect(applied.ending).toBe('settled');
    // review112g-2: no fee table on 2027-03-09, so no fee is recorded as paid.
    if (id === 'worker')
      expect(gameDraft(applied).residence.fees?.paid).toBe(false);
    for (const state of [opening, abroad, left, today, applied]) {
      const href = ptCountry.resultHref(state);
      expect(href.startsWith('/portugal/result#s=')).toBe(true);
      const page = readPageResult(
        portugalModule,
        'zh-CN',
        href.split('#s=')[1],
        'result',
      );
      expect(page.correction).toBeUndefined();
      expect(page.draft).toEqual(linked(state));
      expect(page.draft!.simulationDate).toBe(state.date);
      expect(view(page.result!)).toEqual(view(state.result));
    }
    expect(gameDraft(opening).step).toBe(id === 'worker' ? 3 : 8);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the status bar, progress bars and assessment speak Portuguese residence in %s',
  (locale) => {
    const state = pt.newGame('worker', 4, locale);
    const hud = render(<ptShell.StatusBar state={state} />, locale);
    expect(hud).toContain('€9,000');
    expect(hud).toContain(t('game.portuguese', locale));
    expect(hud).toContain(
      withCount(t('pt.game.visa', locale), 'count', pt.visaMonthsLeft(state)),
    );
    const bars = render(
      <ptShell.ProgressBars state={state} onOpen={vi.fn()} />,
      locale,
    );
    expect(bars).toContain(t('pt.game.prColumn', locale));
    expect(bars).toContain(t('pt.game.natColumn', locale));
    // Only the time requirement has a date; the bar does not claim the rest.
    expect(bars).toContain(
      t('pt.game.timeFuture', locale).replace('{date}', '2026-09-02'),
    );
    expect(bars).not.toContain(
      t('country.status.FUTURE', locale).replace('{date}', '2026-09-02'),
    );
    expect(bars).toContain(t('country.status.NOT_MET', locale));
    const office = settle(pt.enter(settle(state), 'council'));
    let menu: React.ReactNode;
    function Probe() {
      menu = ptShell.LocationMenu({
        state: { ...office, day: { ...office.day, minute: 600 } },
        location: 'council',
        onChange: vi.fn(),
      });
      return menu;
    }
    const html = render(<Probe />, locale);
    let assessment: React.ReactElement | undefined;
    React.Children.forEach(menu, function find(node) {
      if (!React.isValidElement<{ children?: React.ReactNode }>(node)) return;
      if (node.type === PortugalAssessment) assessment = node;
      React.Children.forEach(node.props.children, find);
    });
    expect(assessment).toBeDefined();
    expect(html).toContain('town-pt.current-law-heading');
    // The game shows the result page's wording, not the engine's fallback.
    expect(html).not.toContain(
      locale === 'en' ? 'The evidence satisfies' : '已满足「',
    );
    if (locale === 'en') expect(hud + bars).not.toMatch(/[㐀-鿿]/);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'Portuguese recipes keep their own cooking steps in %s',
  (locale) => {
    for (const recipe of pt.recipes) {
      const shared = `game.prepare-${recipe.id}` as TranslationKey;
      const own = gameKey('pt', shared);
      expect(own, recipe.id).toBe(`pt.${shared}`);
      expect(t(own, locale), recipe.id).not.toBe(t(shared, locale));
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the kitchen hint, the AIMA note and ending furniture use Portuguese wording in %s',
  (locale) => {
    const hint = t(gameKey('pt', 'game.kitchenNoIngredients'), locale);
    expect(hint).not.toBe(t('game.kitchenNoIngredients', locale));
    expect(hint).not.toMatch(/池塘|河鲈|pond|perch/);
    const state = settle(pt.newGame('worker', 4, locale));
    expect(ptCountry.placeNote?.(state, 'visa')).toEqual(pt.cardNote);
    const shop = pt
      .activities({ ...state, day: { ...state.day, minute: 600 } }, 'shop')
      .filter(({ id }) => id.startsWith('furnish-'))
      .map(({ label }) => (locale === 'en' ? label.en : label.zhCN));
    state.flags.push(
      'furnished-reading-chair',
      'furnished-warm-curtains',
      'furnished-desk-lamp',
    );
    const names = ptShell
      .endingMemories(state)
      .furnishings.map(({ name }) => (locale === 'en' ? name.en : name.zhCN));
    expect(names).toEqual(
      locale === 'en'
        ? ['Wicker armchair', 'Linen curtains', 'Ceramic lamp']
        : ['藤编扶手椅', '亚麻窗帘', '陶瓷台灯'],
    );
    expect(shop).toHaveLength(names.length);
    names.forEach((name, i) => expect(shop[i]).toContain(name));
  },
);

test('every item, character and townsperson has existing art', () => {
  const art = (path: string) =>
    existsSync(new URL(`../public${path}`, import.meta.url));
  for (const item of pt.items)
    expect(art(itemIcon(item.id)), item.id).toBe(true);
  for (const id of [
    ...pt.characters.map((c) => c.id),
    ...pt.npcs.map((n) => n.id),
  ]) {
    expect(ptGameArt.cast[id], id).toBeDefined();
    for (const face of ['neutral', 'happy', 'worried'])
      expect(art(ptShell.portraitPath(id, face)), id).toBe(true);
    expect(art(ptShell.spritePath(id)), id).toBe(true);
  }
  expect(art(ptShell.townBanner)).toBe(true);
  for (const sign of ptGameArt.shopSigns)
    expect(art(ptShell.signPath(sign))).toBe(true);
});

test('the town map has every place, schedule stop and garden plot', () => {
  const layer = (name: string) =>
    town.layers.find((l) => l.name === name)!.objects!;
  const places = new Set(layer('places').map((o) => o.name));
  const anchors = new Set(layer('anchors').map((o) => o.name));
  expect([...places].sort()).toEqual(pt.places.map((p) => p.id).sort());
  for (const npc of pt.npcs)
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
  expect([home.x / 16, home.y / 16 - 1]).toEqual([5, 10]);
});

// review112g-1
test.each(['worker', 'partner'])(
  'the ending link reads the day being played when %s’s card has ended, and while a renewal is pending',
  (id) => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {},
      removeItem: () => {},
    });
    const opening = settle(pt.newGame(id, 7, 'zh-CN'));
    const card = pt.currentCard(opening).to!;
    // A festival day after the card's end, in the quarter it ended.
    const festival = on(structuredClone(opening), '2028-09-01');
    festival.day = {
      ...festival.day,
      index: 2,
      kind: 'special',
      date: '2028-11-11',
    };
    expect(card < festival.day.date).toBe(true);
    expect(pt.assessedOn(festival)).toBe('2028-11-11');
    // A renewal filed in its window, then a quarter after the card's end.
    const window = pt.renewalWindow(opening);
    const filing = on(
      structuredClone(opening),
      id === 'worker' ? '2028-06-01' : '2028-09-01',
    );
    expect(filing.day.date >= window.opens).toBe(true);
    const pending = pt.doActivity(visit(filing, 'visa', 600), 'extend');
    // review112g-2: the shared shell's pending status, with no countdown.
    expect(ptCountry.visaStatus(pending)).toMatchObject({ pending: true });
    const note = ptCountry.placeNote?.(pending, 'visa');
    expect(note?.en).toContain(pending.timeline.steps.renewal);
    expect(note?.en).toContain('PD-433');
    expect(note?.en).toContain('stays valid in Portugal');
    expect(note?.en).toContain('SRC-845');
    const later = on(structuredClone(pending), '2028-12-01');
    expect(render(<ptShell.StatusBar state={later} />, 'en')).toContain(
      t('pt.game.visaPending' as TranslationKey, 'en'),
    );
    // More than six months after the card's end, with the renewal pending.
    const waiting = on(structuredClone(pending), '2029-06-01');
    for (const state of [festival, later, waiting]) {
      const page = readPageResult(
        portugalModule,
        'zh-CN',
        ptCountry.resultHref(state).split('#s=')[1],
        'result',
      );
      expect(page.correction).toBeUndefined();
      expect(page.draft).toEqual(linked(state));
      expect(page.draft!.simulationDate).toBe(pt.assessedOn(state));
      expect(view(page.result!)).toEqual(view(pt.currentResult(state)));
    }
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the card reminders hold for both characters and any day, and the reviews are named as a character setting (%s)',
  (locale) => {
    const reminder = t(gameKey('pt', 'game.visaReminder'), locale);
    expect(reminder).not.toMatch(/国籍声明|nationality declaration/);
    expect(t(gameKey('pt', 'game.fastVisaWarning'), locale)).not.toMatch(
      /跨过这一天|past that date/,
    );
    // review112g-2: a pending renewal shows the shared pending status.
    expect(t(gameKey('pt', 'game.visaPending'), locale)).toMatch(
      /续期|Renewal/,
    );
    const state = settle(pt.newGame('worker', 4, locale));
    expect(ptCountry.placeNote?.(state, 'council')).toEqual(pt.reviewsNote);
  },
);

// review112g-2
test('a save from an earlier build loads with the worker’s current card history', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const state = settle(pt.newGame('worker', 4, 'zh-CN'));
  const old = structuredClone(state) as unknown as {
    timeline: Record<string, unknown>;
  };
  old.timeline.permits = [
    { kind: 'study', from: '2021-09-20', to: '2022-09-19' },
    { kind: 'study', from: '2022-09-20', to: '2023-09-19' },
    { kind: 'temporary', from: '2023-09-20', to: '2025-09-19' },
    { kind: 'temporary', from: '2025-09-20', to: '2028-09-19' },
  ];
  delete old.timeline.steps;
  ptShell.gameStorage('worker', old as unknown as State);
  const loaded = ptShell.previewGameSave('worker').state!;
  expect(loaded.timeline.permits).toEqual(
    pt.characterOf('worker').timeline.permits,
  );
  expect(loaded.timeline.steps).toEqual({});
  expect(pt.currentCard(loaded).to).toBe('2028-08-31');
});

// review112g-3
test('a save from the earliest preview loads with its papers not yet gathered', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const state = settle(pt.newGame('partner', 4, 'zh-CN'));
  const old = structuredClone(state) as unknown as {
    timeline: Omit<pt.PtTimeline, 'steps'> & { steps?: unknown };
  };
  delete old.timeline.steps;
  old.timeline.residence!.language = {
    kind: 'foreign-portuguese-school',
    recognized: true,
  };
  old.timeline.residence!.criminalRecordAvailable = true;
  old.timeline.partner!.documentsReady = true;
  ptShell.gameStorage('partner', old as unknown as State);
  const loaded = ptShell.previewGameSave('partner').state!;
  expect(loaded.timeline.steps).toEqual({});
  expect(loaded.timeline.residence?.language).toEqual({
    kind: 'foreign-portuguese-school',
  });
  // The loaded assessment no longer counts the papers from the old answers.
  const status = (column: pt.PtColumn, id: string) =>
    pt.pathwayOf(loaded, column)!.checks.find((check) => check.id === id)
      ?.status;
  const fresh = (column: pt.PtColumn, id: string) =>
    pt.pathwayOf(state, column)!.checks.find((check) => check.id === id)
      ?.status;
  expect(status('nat', 'PT-G06')).toBe(fresh('nat', 'PT-G06'));
  expect(status('nat', 'PT-G06')).not.toBe('MET');
  expect(status('pr', 'PT-B06')).toBe('NOT_MET');
  expect(status('pr', 'PT-B05')).toBe(fresh('pr', 'PT-B05'));
});
