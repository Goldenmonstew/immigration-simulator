import { existsSync } from 'node:fs';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';
import type {
  CountryPathway,
  CountryResult,
  Locale,
} from '@uk-immigration/engine';
import * as ca from '@uk-immigration/game/ca';
import { caGameArt } from '@uk-immigration/game/ca/presentation';
import { CountryAssessmentColumns } from '../components/result-view';
import { LocaleContext } from '../i18n/locale';
import { t, withCount, type TranslationKey } from '../i18n';
import { canadaModule } from '../lib/canada-module';
import { readPageResult } from '../lib/page-result';
import { sitePagePaths, siteCountries } from '../lib/site-countries';
import {
  caCountry,
  caShell,
  gameDraft,
  itemIcon,
  shownResult,
} from '../app/canada/game/shell';
import { gameKey } from '../app/game-shell/game-ui';
import town from '../public/game/canada/town.json';

type State = ReturnType<typeof ca.newGame>;
afterEach(() => vi.unstubAllGlobals());
beforeAll(async () => {
  for (const { id } of ca.characters) await ca.loadCharacter(id);
});

const render = (node: React.ReactNode, locale: Locale = 'zh-CN') =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );
function settle(state: State) {
  while (state.pendingEvent)
    state = ca.resolve(state, ca.currentEvent(state)!.choices[0].id);
  return state;
}

test('Canada has a game page, entries and its own save and sound keys', () => {
  expect(siteCountries.find(({ id }) => id === 'ca')?.hasGame).toBe(true);
  expect(sitePagePaths).toContain('/canada/game');
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const state = ca.newGame('citizen', 4, 'zh-CN');
  expect(caShell.gameStorage('citizen', state).available).toBe(true);
  expect([...storage.keys()]).toEqual(['ca-immigration-life-v3:citizen']);
  expect(caShell.previewGameSave('citizen').state).toEqual(state);
  expect(caShell.previewGameSave('graduate')).toEqual({
    state: undefined,
    available: true,
  });
  caCountry.sound.setMuted(false);
  expect(storage.get('ca-immigration-life-muted')).toBe('false');
});

/** Answer events and read letters until nothing is pending. */
function settleAll(state: State) {
  for (;;) {
    state = settle(state);
    if (!ca.mailbox(state).length) return state;
    state = ca.readMail(state);
  }
}
function visit(state: State, place: string, minute: number) {
  state = settleAll(state);
  if (state.day.minute < minute)
    state = settleAll(ca.tick(state, minute - state.day.minute));
  return settleAll(ca.enter(state, place));
}
function nextDay(state: State) {
  const day = state.dayNumber;
  for (let i = 0; i < 8 && state.dayNumber === day; i++)
    state = settleAll(ca.sleep(settleAll(state)));
  return state;
}
function nextQuarter(from: State) {
  let state = from;
  for (let i = 0; i < 12 && state.date === from.date; i++)
    state = settleAll(ca.sleep(settleAll(state)));
  return state;
}
/** Jump to a later quarter, its assessment and its playable workday. */
function jump(from: State, date: string, day: string) {
  const state = structuredClone(from);
  state.date = date;
  state.day = { ...state.day, date: day, minute: 540, done: [] };
  state.result = ca.caRules.evaluate(state);
  return state;
}
const leave = (state: State) =>
  ca.doActivity(visit(state, 'station', 960), 'leave');

/** Each route as the result page shows it, with every check. */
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
    const href = caCountry.resultHref(state);
    expect(href.startsWith('/canada/result#s='), label).toBe(true);
    const page = readPageResult(
      canadaModule,
      'zh-CN',
      href.split('#s=')[1],
      'result',
    );
    expect(page.correction, label).toBeUndefined();
    expect(page.draft, label).toEqual(gameDraft(state));
    expect(page.draft!.simulationDate, label).toBe(ca.assessedOn(state));
    expect(view(page.result!), label).toEqual(view(shownResult(state)));
    const progress = ca.progress(state);
    // A met citizenship route shows the step reached (ready, applied, citizen).
    const status = (outcome: string) =>
      ['READY', 'FILED', 'CITIZEN'].includes(outcome) ? 'MET' : outcome;
    for (const column of ['pr', 'cit'] as const)
      expect(status(progress[column].outcome), `${label} ${column}`).toBe(
        page.result!.columns[0].pathways.find(
          ({ id }) => id === ca.columnPathway(state.timeline, column),
        )!.status,
      );
  }
}
const pathway = (state: State, id: string) =>
  shownResult(state).columns[0].pathways.find((item) => item.id === id)!;

test('the citizen’s ending links open the same timeline on the result page', () => {
  const opening = settleAll(ca.newGame('citizen', 5, 'zh-CN'));
  const abroad = settleAll(
    ca.doActivity(visit(opening, 'station', 600), 'travel-1'),
  );
  const ready = jump(opening, '2027-09-01', '2027-09-14');
  const signed = settleAll(
    ca.doActivity(visit(ready, 'visa', 600), 'apply-citizenship'),
  );
  const invited = nextQuarter(signed);
  invited.stats.civics = 70;
  const passed = ca.doActivity(visit(invited, 'visa', 600), 'cit-test');
  const sworn = ca.doActivity(visit(nextQuarter(passed), 'visa', 600), 'oath');
  expect(sworn.ending).toBe('settled');
  const signedLeft = leave(signed);
  readBack([opening, abroad, signedLeft, sworn]);
  expect(pathway(sworn, 'CA-CITIZENSHIP').status).toBe('MET');
  // What each link carries, on its own terms: the date, who she is that day
  // and how far each step has got.
  expect(gameDraft(opening)).toMatchObject({
    simulationDate: '2026-03-01',
    answers: {
      citizenshipStatus: 'not-citizen',
      residence: { prStatus: 'valid', test: { outcome: 'not-taken' } },
    },
  });
  expect(gameDraft(opening).answers.residence?.signingDate).toBeUndefined();
  expect(gameDraft(abroad).simulationDate).toBe('2026-06-01');
  expect(gameDraft(abroad).answers.trips).toContainEqual({
    departed: '2026-03-10',
    returned: '2026-04-10',
  });
  expect(gameDraft(signedLeft)).toMatchObject({
    simulationDate: '2027-09-14',
    answers: {
      residence: { signingDate: '2027-09-14', citizenshipFeesPaid: true },
    },
  });
  // The oath (2028-03-14) makes her a citizen; the link reviews the
  // application the day before, so it has no oath and she is still a PR.
  expect(gameDraft(sworn)).toMatchObject({
    simulationDate: '2028-03-13',
    answers: {
      citizenshipStatus: 'not-citizen',
      residence: {
        prStatus: 'valid',
        signingDate: '2027-09-14',
        test: { outcome: 'passed', attemptsUsed: 1 },
      },
    },
  });
  expect(gameDraft(sworn).answers.residence?.oath).toBeUndefined();
});

test('the graduate’s ending links open the same timeline on the result page', () => {
  let papers = settleAll(ca.newGame('graduate', 5, 'zh-CN'));
  Object.assign(papers.stats, { career: 45, english: 65, money: 9_000 });
  for (const [place, action] of [
    ['work', 'permanent-post'],
    ['newcomer', 'settlement-plan'],
    ['work', 'endorsement-request'],
    ['library', 'police-request'],
    ['college', 'exam'],
  ])
    papers = settleAll(ca.doActivity(visit(papers, place, 600), action));
  const next = nextQuarter(papers);
  const filed = ca.doActivity(visit(next, 'visa', 600), 'settle');
  expect(filed.ending).toBe('settled');
  let lapsed = structuredClone(next);
  lapsed.timeline.document.expires = '2026-07-30';
  for (let i = 0; i < 6 && !ca.isOver(lapsed); i++) lapsed = nextDay(lapsed);
  expect(lapsed.ending).toBe('overstayed');
  // Leaving on Canada Day 2028, the day after the permit ends.
  const lateLeave = leave(jump(papers, '2028-06-01', '2028-07-01'));
  expect(lateLeave.timeline.endedOn).toBe('2028-07-01');
  const papersLeft = leave(papers);
  readBack([papers, papersLeft, filed, lapsed, lateLeave]);
  // What each link carries, on its own terms. Everything on 2026-03-10 is
  // after the quarter's first day; leaving that day takes it in, but not
  // the endorsement issued on 2026-06-01.
  const atlantic = (state: State) => gameDraft(state).answers.atlantic;
  expect(gameDraft(papers).simulationDate).toBe('2026-03-01');
  expect(atlantic(papers)?.offer).toBeUndefined();
  expect(atlantic(papers)?.settlementPlanGivenToEmployer).toBeUndefined();
  expect(atlantic(papers)?.language).toBeUndefined();
  expect(gameDraft(papersLeft)).toMatchObject({
    simulationDate: '2026-03-10',
    answers: {
      atlantic: {
        offer: { teer: 3 },
        settlementPlanGivenToEmployer: true,
        language: { resultDate: '2026-03-10' },
      },
    },
  });
  expect(atlantic(papersLeft)?.endorsement).toBeUndefined();
  expect(gameDraft(filed)).toMatchObject({
    simulationDate: '2026-06-09',
    answers: {
      atlantic: {
        applicationDate: '2026-06-09',
        endorsement: { issued: '2026-06-01', expires: '2026-12-01' },
      },
      federal: { principal: { biometrics: 'pending' } },
    },
  });
  expect(gameDraft(lapsed)).toMatchObject({
    simulationDate: '2026-09-01',
    answers: {
      atlantic: { workingInCanada: false, fundsExemptionAuthorization: false },
      federal: { protectionAndCompliance: 'under-review' },
    },
  });
  expect(gameDraft(lateLeave)).toMatchObject({
    simulationDate: '2028-07-01',
    answers: { atlantic: { workingInCanada: false } },
  });
  expect(pathway(lateLeave, 'CA-AIP').status).not.toBe('MET');
  // Only the medical exam and the biometrics, which IRCC asks for after
  // receipt, are open.
  expect(
    pathway(filed, 'CA-AIP')
      .checks.filter(
        ({ kind, status }) => kind === 'requirement' && status !== 'MET',
      )
      .map(({ id }) => id),
  ).toEqual(['CA-R24', 'CA-R26']);
  expect(pathway(lapsed, 'CA-AIP').status).not.toBe('MET');
});

test('a story that ends in town opens on the result page as of its last day', () => {
  const opening = settle(ca.newGame('graduate', 4, 'en'));
  opening.stats.english = 65;
  const at = (state: State, place: string) =>
    settle(ca.enter({ ...state, day: { ...state.day, minute: 600 } }, place));
  // CELPIP on the first workday, then leave Canada the same day.
  const tested = ca.doActivity(at(opening, 'college'), 'exam');
  const left = ca.doActivity(at(settle(tested), 'station'), 'leave');
  expect(left.ending).toBe('left');
  const draft = gameDraft(left);
  expect(draft.simulationDate).toBe('2026-03-10');
  expect(draft.answers.atlantic?.language?.resultDate).toBe('2026-03-10');
  const checks = (result: { columns: { pathways: CountryPathway[] }[] }) =>
    result.columns[0].pathways
      .find(({ id }) => id === 'CA-AIP')!
      .checks.map(({ id, status }) => [id, status]);
  expect(checks(canadaModule.run(draft, 'en'))).toEqual(checks(left.result));
});

test.each(['zh-CN', 'en'] as const)(
  'the status bar, progress bars and assessment speak Canadian residence in %s',
  (locale) => {
    const state = ca.newGame('citizen', 4, locale);
    const hud = render(<caShell.StatusBar state={state} />, locale);
    expect(hud).toContain('CA$18,000');
    expect(hud).toContain(t('game.english', locale));
    expect(hud).toContain(
      withCount(t('ca.game.visa', locale), 'count', ca.visaMonthsLeft(state)),
    );
    const bars = render(
      <caShell.ProgressBars state={state} onOpen={vi.fn()} />,
      locale,
    );
    expect(bars).toContain(t('ca.game.citColumn', locale));
    // The result page's outcome; the date belongs to the time condition.
    expect(bars).toContain(t('country.status.UNKNOWN', locale));
    expect(bars).not.toContain('2027-06-22');
    const detail = render(
      caCountry.progressDetail(state, 'cit', (key) => t(key, locale)),
      locale,
    );
    expect(detail).toContain(t('country.timeConditions', locale));
    expect(detail).toContain(
      t('country.status.FUTURE', locale).replace('{date}', '2027-06-22'),
    );
    const office = settle(ca.enter(settle(state), 'council'));
    let menu: React.ReactNode;
    function Probe() {
      menu = caShell.LocationMenu({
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
    expect(html).toContain('town-ca.current-law-2026-11-heading');
  },
);

test.each(['zh-CN', 'en'] as const)(
  'Canadian recipes keep their own cooking steps in %s',
  (locale) => {
    for (const recipe of ca.recipes) {
      const shared = `game.prepare-${recipe.id}` as TranslationKey;
      const own = gameKey('ca', shared);
      expect(own, recipe.id).toBe(`ca.${shared}`);
      expect(t(own, locale), recipe.id).not.toBe(t(shared, locale));
    }
    expect(
      t(gameKey('ca', 'game.prepare-garden-salad' as TranslationKey), locale),
    ).toBe(
      locale === 'en'
        ? 'Chop and dress with maple vinaigrette'
        : '切块，淋上枫糖油醋汁',
    );
    // The UK salad keeps its own step.
    expect(t('game.prepare-salad', locale)).toBe(
      locale === 'en' ? 'Toss gently' : '轻轻拌匀',
    );
  },
);

test.each(['zh-CN', 'en'] as const)(
  'the kitchen hint and ending furniture use Canadian wording in %s',
  (locale) => {
    const hint = t(gameKey('ca', 'game.kitchenNoIngredients'), locale);
    expect(hint).not.toBe(t('game.kitchenNoIngredients', locale));
    expect(hint).not.toMatch(/池塘|河鲈|pond|perch/);
    expect(hint).toMatch(
      locale === 'en' ? /pollock.*fishing wharf/ : /青鳕.*钓鱼码头/,
    );
    const state = settle(ca.newGame('citizen', 4, locale));
    const shop = ca
      .activities({ ...state, day: { ...state.day, minute: 600 } }, 'shop')
      .filter(({ id }) => id.startsWith('furnish-'))
      .map(({ label }) => (locale === 'en' ? label.en : label.zhCN));
    state.flags.push(
      'furnished-reading-chair',
      'furnished-warm-curtains',
      'furnished-desk-lamp',
    );
    const names = caShell
      .endingMemories(state)
      .furnishings.map(({ name }) => (locale === 'en' ? name.en : name.zhCN));
    expect(names).toEqual(
      locale === 'en'
        ? ['Muskoka chair', 'Thermal curtains', 'Desk lamp']
        : ['马斯科卡木椅', '保暖窗帘', '台灯'],
    );
    expect(shop).toHaveLength(names.length);
    names.forEach((name, i) => expect(shop[i]).toContain(name));
  },
);

test.each(['zh-CN', 'en'] as const)(
  'a PR card ending raises no status reminder in %s',
  (locale) => {
    // The card has ended: PR status goes on (SRC-265).
    const citizen = settle(ca.newGame('citizen', 4, locale));
    citizen.timeline.document.expires = '2026-02-28';
    expect(caShell.needsVisaReminder(citizen)).toBe(false);
    const hud = render(<caShell.StatusBar state={citizen} />, locale);
    expect(hud).not.toContain(t('ca.game.visaUrgent', locale));
    // The fast-forward warning tells the truth for either document: a PR
    // card is not needed to come back (a PRTD will do, SRC-265); the trip
    // limit is the game's own setting.
    const warning = t(gameKey('ca', 'game.fastVisaWarning'), locale);
    expect(warning).not.toMatch(/跨过这一天|runs past that date/);
    expect(warning).toMatch(
      locale === 'en'
        ? /PR card.*permanent resident status/
        : /PR 卡.*永久居民身份/,
    );
    expect(warning).not.toMatch(/要持有效的卡|need a valid card on the day/);
    expect(warning).toContain('PRTD');
    expect(warning).toContain(locale === 'en' ? 'Game setting' : '游戏设定');
    // A work permit near its end still reminds.
    const graduate = settle(ca.newGame('graduate', 4, locale));
    graduate.timeline.document.expires = '2026-04-30';
    expect(caShell.needsVisaReminder(graduate)).toBe(true);
  },
);

test('the IRCC office lists the next steps on each route', () => {
  const graduate = settle(ca.newGame('graduate', 4, 'zh-CN'));
  const visa = { ...graduate, day: { ...graduate.day, minute: 600 } };
  const html = render(
    <caShell.LocationMenu state={visa} location="visa" onChange={vi.fn()} />,
  );
  expect(html).toContain('递交大西洋项目申请前还要');
  expect(html).toContain('CELPIP');
  const citizen = settle(ca.newGame('citizen', 4, 'en'));
  expect(ca.nextStep(citizen)?.en).toContain('2027-06-22');
});

test('every item, character and townsperson has existing art', () => {
  const art = (path: string) =>
    existsSync(new URL(`../public${path}`, import.meta.url));
  for (const item of ca.items)
    expect(art(itemIcon(item.id)), item.id).toBe(true);
  for (const id of [
    ...ca.characters.map((c) => c.id),
    ...ca.npcs.map((n) => n.id),
  ]) {
    expect(caGameArt.cast[id], id).toBeDefined();
    for (const face of ['neutral', 'happy', 'worried'])
      expect(art(caShell.portraitPath(id, face)), id).toBe(true);
    expect(art(caShell.spritePath(id)), id).toBe(true);
  }
  expect(art(caShell.townBanner)).toBe(true);
  for (const sign of caGameArt.shopSigns)
    expect(art(caShell.signPath(sign))).toBe(true);
});

test('the town map has every place, schedule stop and garden plot', () => {
  const layer = (name: string) =>
    town.layers.find((l) => l.name === name)!.objects!;
  const places = new Set(layer('places').map((o) => o.name));
  const anchors = new Set(layer('anchors').map((o) => o.name));
  expect([...places].sort()).toEqual(ca.places.map((p) => p.id).sort());
  for (const npc of ca.npcs)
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

test.each(['zh-CN', 'en'] as const)(
  'the citizenship bar tells ready, applied and citizen apart in %s',
  (locale) => {
    const label = (outcome: ca.CaOutcome) =>
      caCountry.outcomeLabel({ outcome, percent: 100 } as never, (key) =>
        t(key, locale),
      );
    const labels = (['MET', 'READY', 'FILED', 'CITIZEN'] as const).map(label);
    expect(new Set(labels).size).toBe(4);
    expect(label('READY')).toBe(t('ca.game.citReady', locale));
    expect(label('FILED')).toBe(t('ca.game.citFiled', locale));
    expect(label('CITIZEN')).toBe(t('ca.game.citizen', locale));
    // Only the oath says citizen.
    for (const outcome of ['READY', 'FILED'] as const)
      expect(label(outcome)).not.toMatch(/入籍$|^Citizen/);
  },
);

test('on the day the last test fails, the bar and its details give the same result (review133-3)', () => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const opening = settleAll(ca.newGame('citizen', 5, 'zh-CN'));
  let state = nextQuarter(
    settleAll(
      ca.doActivity(
        visit(jump(opening, '2027-09-01', '2027-09-14'), 'visa', 600),
        'apply-citizenship',
      ),
    ),
  );
  for (let i = 0; i < 3; i++) {
    state.stats.civics = 40;
    state = settleAll(ca.doActivity(visit(state, 'visa', 600), 'cit-test'));
    if (i < 2) state = nextQuarter(state);
  }
  expect(state.day.date).toBe('2028-06-13');
  expect(state.pendingEvent).toBeUndefined();
  const check = (day: State) => {
    const bar = ca.progress(day).cit;
    const detail = pathway(day, ca.columnPathway(day.timeline, 'cit'));
    expect([bar.outcome, detail.status]).toEqual(['NOT_MET', 'NOT_MET']);
    const html = render(
      <>{caCountry.progressDetail(day, 'cit', (key) => t(key))}</>,
    );
    // The bar's label is the one the details show.
    const label = caCountry.outcomeLabel(bar, (key) => t(key));
    expect(label).toBe(t('country.status.NOT_MET'));
    // The details' heading line (the time row may still be met).
    expect(html).toContain(`· ${label}`);
    expect(html).not.toContain(`· ${t('country.status.MET')}`);
  };
  check(state);
  // The same after saving and reading the save back.
  caShell.gameStorage('citizen', state);
  check(caShell.previewGameSave('citizen').state!);
});

test('a citizenship bar ready to apply has details that say why (review133-3)', () => {
  const opening = settleAll(ca.newGame('citizen', 5, 'zh-CN'));
  const state = jump(opening, '2027-09-01', '2027-09-14');
  // The bar and its details read the same assessment: met but for the fees,
  // which are paid with the application.
  expect(ca.progress(state).cit.outcome).toBe('READY');
  const detail = pathway(state, ca.columnPathway(state.timeline, 'cit'));
  expect(detail.status).toBe('UNKNOWN');
  const html = render(
    <>{caCountry.progressDetail(state, 'cit', (key) => t(key))}</>,
  );
  expect(html).toContain(t('ca.game.feesOnFiling'));
});
