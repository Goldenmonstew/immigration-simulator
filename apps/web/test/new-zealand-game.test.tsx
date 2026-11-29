import { existsSync } from 'node:fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type { CountryResult, Locale } from '@uk-immigration/engine';
import * as nz from '@uk-immigration/game/nz';
import { nzGameArt } from '@uk-immigration/game/nz/presentation';
import { CountryAssessmentColumns } from '../components/result-view';
import { LocaleContext } from '../i18n/locale';
import { t, withCount, type TranslationKey } from '../i18n';
import { newZealandModule } from '../lib/new-zealand-module';
import { gapRules } from '../lib/gap-summary';
import { readPageResult } from '../lib/page-result';
import { sitePagePaths, siteCountries } from '../lib/site-countries';
import {
  gameDraft,
  itemIcon,
  nzCountry,
  nzShell,
  shownResult,
} from '../app/new-zealand/game/shell';
import { gameKey } from '../app/game-shell/game-ui';
import town from '../public/game/new-zealand/town.json';

type State = ReturnType<typeof nz.newGame>;
afterEach(() => vi.unstubAllGlobals());
beforeAll(async () => {
  for (const { id } of nz.characters) await nz.loadCharacter(id);
});

const render = (node: React.ReactNode, locale: Locale = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );
function settle(state: State) {
  while (state.pendingEvent)
    state = nz.resolve(state, nz.currentEvent(state)!.choices[0].id);
  return state;
}

test('New Zealand has a game page, entries and its own save and sound keys', () => {
  expect(siteCountries.find(({ id }) => id === 'nz')?.hasGame).toBe(true);
  expect(sitePagePaths).toContain('/new-zealand/game');
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const state = nz.newGame('nurse', 4, 'zh-CN');
  expect(nzShell.gameStorage('nurse', state).available).toBe(true);
  expect([...storage.keys()]).toEqual(['nz-immigration-life-v3:nurse']);
  expect(nzShell.previewGameSave('nurse').state).toEqual(state);
  expect(nzShell.previewGameSave('partner')).toEqual({
    state: undefined,
    available: true,
  });
  nzCountry.sound.setMuted(false);
  expect(storage.get('nz-immigration-life-muted')).toBe('false');
});

test('saves from the preview builds read as no save', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const state = nz.newGame('nurse', 4, 'en');
  nzShell.gameStorage('nurse', state);
  const key = 'nz-immigration-life-v3:nurse';
  expect(JSON.parse(storage.get(key)!).clientVersion).toBe(2);
  expect(nzShell.previewGameSave('nurse').state).toEqual(state);
  // Before the fee and filing-day fixes the fee was saved as paid and an
  // application as lodged on the quarter's first day; those saves start over.
  storage.set(key, JSON.stringify({ ...state, clientVersion: 1 }));
  expect(nzShell.previewGameSave('nurse')).toEqual({
    state: undefined,
    available: true,
  });
});

/** Answer events and read letters until nothing is pending. */
function settleAll(state: State) {
  for (;;) {
    state = settle(state);
    if (!nz.mailbox(state).length) return state;
    state = nz.readMail(state);
  }
}
function visit(state: State, place: string, minute: number) {
  state = settleAll(state);
  if (state.day.minute < minute)
    state = settleAll(nz.tick(state, minute - state.day.minute));
  return settleAll(nz.enter(state, place));
}
/** Jump to a later quarter, its assessment and its playable workday. */
function jump(from: State, date: string, day: string) {
  const state = structuredClone(from);
  state.date = date;
  state.day = { ...state.day, date: day, minute: 540, done: [] };
  state.result = nz.nzRules.evaluate(state);
  return state;
}
const leave = (state: State) =>
  nz.doActivity(visit(state, 'station', 900), 'leave');

/** Each pathway as the result page shows it, with every check. */
const view = (result: CountryResult) =>
  result.columns[0].pathways.map((pathway) => ({
    id: pathway.id,
    status: pathway.status,
    earliestDate: pathway.earliestDate,
    timeStatus: pathway.timeStatus,
    timeEarliestDate: pathway.timeEarliestDate,
    travelDate: pathway.travelDate,
    checks: pathway.checks.map(({ id, status, kind }) => [id, status, kind]),
  }));

/** Open each state's ending link the way the result page does. */
function readBack(states: State[]) {
  vi.stubGlobal('localStorage', {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
  });
  for (const state of states) {
    const label = `${state.characterId} ${state.date} ${state.ending}`;
    const href = nzCountry.resultHref(state);
    expect(href.startsWith('/new-zealand/result#s='), label).toBe(true);
    const page = readPageResult(
      newZealandModule,
      'zh-CN',
      href.split('#s=')[1],
      'result',
    );
    expect(page.correction, label).toBeUndefined();
    expect(page.draft, label).toEqual(gameDraft(state));
    // An application that went in opens on its own pathway: the one fee
    // answer is that application's.
    expect(page.draft!.goals, label).toEqual(
      state.flags.includes('applied-prv') ? ['prv'] : ['prv', 'citizenship'],
    );
    // The quarter's first day, or the day an application went in.
    expect(page.draft!.simulationDate, label).toBe(nz.assessedOn(state));
    expect(view(page.result!), label).toEqual(view(shownResult(state)));
    const progress = nz.progress(state);
    for (const [column, id] of [
      ['prv', 'NZ-PRV'],
      ['cit', 'NZ-CITIZENSHIP'],
    ] as const) {
      const pathway = page.result!.columns[0].pathways.find(
        (item) => item.id === id,
      );
      if (!pathway) continue;
      const { outcome } = progress[column];
      // Before filing, the bar reads the pathway as an application with its
      // fee would; the page shows the unpaid fee as its one requirement gap.
      if (outcome === 'TIME_ONLY' || outcome === 'READY_TO_FILE') {
        expect(pathway.status, `${label} ${column}`).toBe('NOT_MET');
        expect(
          gapRules(pathway)
            .filter(({ kind }) => kind !== 'time')
            .map(({ id }) => id),
          `${label} ${column}`,
        ).toEqual(['NZ-FILING-FEE']);
      } else expect(outcome, `${label} ${column}`).toBe(pathway.status);
      // Unpaid until an application goes in with it.
      expect(
        pathway.checks.find((check) => check.id === 'NZ-FILING-FEE')?.status,
        `${label} ${column}`,
      ).toBe(state.timeline.filedOn ? 'MET' : 'NOT_MET');
    }
  }
}

test.each([
  ['nurse', '2027-09-01', '2027-09-14'],
  ['partner', '2028-03-01', '2028-03-14'],
])(
  'the %s’s ending links open the same timeline on the result page',
  (id, eligible, workday) => {
    const opening = settleAll(nz.newGame(id, 5, 'zh-CN'));
    const abroad = settleAll(
      nz.doActivity(visit(opening, 'station', 600), 'travel-1'),
    );
    expect(abroad.timeline.trips).toHaveLength(1);
    const ready = jump(abroad, eligible, workday);
    const filed = nz.doActivity(visit(ready, 'visa', 600), 'settle');
    expect(filed.ending).toBe('settled');
    // Lodged on the quarter's workday: the link reads that day, not its start.
    expect(nz.assessedOn(filed)).toBe(workday);
    readBack([opening, abroad, leave(opening), leave(abroad), ready, filed]);
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the status bar, progress bars and assessment speak New Zealand residence in %s',
  (locale) => {
    const state = nz.newGame('nurse', 4, locale);
    const hud = render(<nzShell.StatusBar state={state} />, locale);
    expect(hud).toContain('NZ$14,000');
    expect(hud).toContain(t('game.tereo', locale));
    expect(hud).toContain(t('nz.game.season2', locale));
    expect(hud).toContain(
      withCount(t('nz.game.visa', locale), 'count', nz.visaMonthsLeft(state)),
    );
    const bars = render(
      <nzShell.ProgressBars state={state} onOpen={vi.fn()} />,
      locale,
    );
    expect(bars).toContain(t('nz.game.prvColumn', locale));
    // The fee is paid with the application, so the bar names the time
    // requirement's date, not the whole pathway's.
    expect(bars).toContain(
      t('nz.game.timeFuture', locale).replace('{date}', '2027-08-18'),
    );
    expect(bars).not.toContain(
      t('country.status.FUTURE', locale).replace('{date}', '2027-08-18'),
    );
    const prvDetail = render(
      nzCountry.progressDetail(state, 'prv', (key) =>
        t(gameKey('nz', key), locale),
      ),
      locale,
    );
    expect(prvDetail).toContain(t('nz.game.feeOnFiling', locale));
    // Citizenship: the result page's outcome; the presence date is a detail.
    expect(bars).toContain(t('country.status.NOT_MET', locale));
    expect(bars).not.toContain('2030-04-15');
    // As the shell passes it: the game's text prefers `nz.*` keys.
    const detail = render(
      nzCountry.progressDetail(state, 'cit', (key) =>
        t(gameKey('nz', key), locale),
      ),
      locale,
    );
    expect(detail).toContain(t('nz.game.presenceDate', locale));
    expect(detail).toContain('2030-04-15');
    // The date row keeps the result page's label for citizenship.
    expect(detail).toContain(t('result.earliest', locale));
    expect(detail).not.toContain(t('nz.result.earliest', locale));
    const office = settle(nz.enter(settle(state), 'council'));
    let menu: React.ReactNode;
    function Probe() {
      menu = nzShell.LocationMenu({
        state: { ...office, day: { ...office.day, minute: 600 } },
        location: 'council',
        onChange: vi.fn(),
      });
      return menu;
    }
    const html = render(<Probe />, locale);
    let columns: React.ReactElement<{ result: CountryResult }> | undefined;
    React.Children.forEach(menu, function find(node) {
      if (!React.isValidElement<{ children?: React.ReactNode }>(node)) return;
      if (node.type === CountryAssessmentColumns)
        columns = node as React.ReactElement<{ result: CountryResult }>;
      React.Children.forEach(node.props.children, find);
    });
    // The advice centre shows the assessment as the result page does.
    expect(columns!.props.result).toEqual(shownResult(office));
    expect(
      columns!.props.result.columns[0].pathways[0].checks.every(
        (check) => check.kind,
      ),
    ).toBe(true);
    if (locale === 'en') expect(hud + bars).not.toMatch(/[㐀-鿿]/);
    expect(html).toContain('town-nz.current-law-heading');
  },
);

test('the bars fill with time even when the outcome has no date', () => {
  const bar = (state: State, column: 'prv' | 'cit') => {
    const html = render(
      <nzShell.ProgressBars state={state} onOpen={vi.fn()} />,
      'en',
    );
    const label = t(
      column === 'prv' ? 'nz.game.prvColumn' : 'nz.game.citColumn',
      'en',
    );
    return html.match(
      new RegExp(
        `role="progressbar" aria-label="${label}"[^>]*aria-valuenow="(\\d+)"`,
      ),
    )?.[1];
  };
  const opening = settleAll(nz.newGame('nurse', 5, 'en'));
  expect(bar(opening, 'prv')).toBe('27');
  // Citizenship is not met, but its presence count is under way.
  expect(nz.progress(opening).cit.outcome).toBe('NOT_MET');
  expect(bar(opening, 'cit')).toBe('11');
  const ready = jump(opening, '2027-09-01', '2027-09-14');
  expect(nz.progress(ready).prv.outcome).toBe('READY_TO_FILE');
  expect(bar(ready, 'prv')).toBe('100');
  const filed = nz.doActivity(visit(ready, 'visa', 600), 'settle');
  expect(nz.progress(filed).prv.outcome).toBe('MET');
  expect(bar(filed, 'prv')).toBe('100');
});

test.each(['zh-CN', 'en'] as const)(
  'New Zealand recipes keep their own cooking steps in %s',
  (locale) => {
    for (const recipe of nz.recipes) {
      const shared = `game.prepare-${recipe.id}` as TranslationKey;
      const own = gameKey('nz', shared);
      expect(own, recipe.id).toBe(`nz.${shared}`);
      expect(t(own, locale), recipe.id).not.toBe(t(shared, locale));
    }
    // The UK salad with the same recipe ID keeps its own step.
    expect(t('game.prepare-salad', locale)).toBe(
      locale === 'en' ? 'Toss gently' : '轻轻拌匀',
    );
    expect(t(gameKey('nz', 'game.prepare-salad'), locale)).toBe(
      locale === 'en'
        ? 'Chop and drizzle with olive oil'
        : '切块，淋一点橄榄油',
    );
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the kitchen hint and ending furniture use New Zealand wording in %s',
  (locale) => {
    const hint = t(gameKey('nz', 'game.kitchenNoIngredients'), locale);
    expect(hint).not.toBe(t('game.kitchenNoIngredients', locale));
    expect(hint).not.toMatch(/池塘|河鲈|pond|perch/);
    const state = settle(nz.newGame('nurse', 4, locale));
    const board = nz
      .activities({ ...state, day: { ...state.day, minute: 600 } }, 'board')
      .filter(({ id }) => id.startsWith('furnish-'))
      .map(({ label }) => (locale === 'en' ? label.en : label.zhCN));
    state.flags.push(
      'furnished-reading-chair',
      'furnished-warm-curtains',
      'furnished-desk-lamp',
    );
    const names = nzShell
      .endingMemories(state)
      .furnishings.map(({ name }) => (locale === 'en' ? name.en : name.zhCN));
    expect(names).toEqual(
      locale === 'en'
        ? ['Second-hand armchair', 'Thermal curtains', 'Desk lamp']
        : ['二手单人沙发', '保暖窗帘', '台灯'],
    );
    expect(board).toHaveLength(names.length);
    names.forEach((name, i) =>
      expect(board[i].toLowerCase()).toContain(name.toLowerCase()),
    );
  },
);

test('the immigration office notes the travel conditions and the PRV date', () => {
  const state = settle(nz.newGame('nurse', 4, 'en'));
  expect(nzCountry.placeNote!(state, 'visa')?.en).toBe(
    'Your resident visa’s travel conditions run to 2027-08-17. Trips must be back by then. You can apply for a permanent resident visa from 2027-08-18.',
  );
  expect(nzCountry.visaStatus(state)).toEqual({
    months: 17,
    renewed: false,
    validTo: '2027-08-17',
    expired: false,
  });
});

test('the immigration office checks the PRV on the day, not the quarter’s start', () => {
  // On 2028-06-13 the rolling presence years are a day short; the quarter's
  // first day met them (see nz-pack.test.ts).
  const home = settle(nz.newGame('nurse', 1, 'en'));
  home.timeline.trips = [
    { departed: '2026-06-13', returned: '2026-09-13' },
    { departed: '2027-03-09', returned: '2027-06-09' },
  ];
  const short = jump(home, '2028-06-01', '2028-06-13');
  expect(nzCountry.placeNote!(short, 'visa')?.en).toContain(
    'You can apply for a permanent resident visa from 2028-06-14.',
  );
  expect(
    nzCountry.placeNote!(jump(home, '2028-06-01', '2028-06-14'), 'visa')?.en,
  ).toContain('You can apply for a permanent resident visa now.');
});

test('the bars and their gaps read the same day as the counter', () => {
  const home = settle(nz.newGame('nurse', 1, 'en'));
  home.timeline.trips = [
    { departed: '2026-06-13', returned: '2026-09-13' },
    { departed: '2027-03-09', returned: '2027-06-09' },
  ];
  // On 2028-06-13 the counter waits a day: the bar names that day and the
  // presence-based commitment is still a gap.
  const short = jump(home, '2028-06-01', '2028-06-13');
  const shortBars = render(
    <nzShell.ProgressBars state={short} onOpen={vi.fn()} />,
    'en',
  );
  expect(shortBars).toContain(
    t('nz.game.timeFuture', 'en').replace('{date}', '2028-06-14'),
  );
  expect(nzCountry.missingRules(short, 'prv')).toContain(
    'Five ways to show commitment',
  );
  // Lukas on Waitangi Day 2028: the time requirement was met on 2028-01-20,
  // so only the fee paid with the application is left.
  const lukas = jump(
    settle(nz.newGame('partner', 1, 'en')),
    '2027-12-01',
    '2028-02-06',
  );
  const lukasBars = render(
    <nzShell.ProgressBars state={lukas} onOpen={vi.fn()} />,
    'en',
  );
  expect(lukasBars).toContain(t('nz.game.readyToFile', 'en'));
  expect(nzCountry.missingRules(lukas, 'prv')).toEqual([
    'Required fee at lodgement',
  ]);
});

test('the travel conditions end on their own day, mid-quarter', () => {
  let state = settle(nz.newGame('nurse', 4, 'en'));
  state.timeline.travelConditionsEnd = '2026-03-15';
  expect(nzCountry.visaStatus(state).validTo).toBe('2026-03-15');
  for (let i = 0; i < 8 && state.day.kind !== 'special'; i++)
    state = settle(nz.sleep(settle(state)));
  // The Pasifika festival on 2026-03-21, after the conditions ended.
  expect([state.date, state.day.date]).toEqual(['2026-03-01', '2026-03-21']);
  expect(nzCountry.visaStatus(state)).toEqual({
    months: 0,
    renewed: false,
    expired: true,
  });
  expect(nzCountry.placeNote!(state, 'visa')?.en).toContain(
    'Your travel conditions ended on 2026-03-15.',
  );
});

test('every item, character and townsperson has existing art', () => {
  const art = (path: string) =>
    existsSync(new URL(`../public${path}`, import.meta.url));
  for (const item of nz.items)
    expect(art(itemIcon(item.id)), item.id).toBe(true);
  for (const id of [
    ...nz.characters.map((c) => c.id),
    ...nz.npcs.map((n) => n.id),
  ]) {
    expect(nzGameArt.cast[id], id).toBeDefined();
    for (const face of ['neutral', 'happy', 'worried'])
      expect(art(nzShell.portraitPath(id, face)), id).toBe(true);
    expect(art(nzShell.spritePath(id)), id).toBe(true);
  }
  expect(art(nzShell.townBanner)).toBe(true);
  for (const sign of nzGameArt.shopSigns)
    expect(art(nzShell.signPath(sign))).toBe(true);
});

test('the town map has every place, schedule stop and garden plot', () => {
  const layer = (name: string) =>
    town.layers.find((l) => l.name === name)!.objects!;
  const places = new Set(layer('places').map((o) => o.name));
  const anchors = new Set(layer('anchors').map((o) => o.name));
  expect([...places].sort()).toEqual(nz.places.map((p) => p.id).sort());
  for (const npc of nz.npcs)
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
