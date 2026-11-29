import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, test } from 'vitest';
import type { Locale } from '@uk-immigration/engine';
import { LocaleContext } from '../i18n/locale';
import { t, withCount } from '../i18n';
import { gameKey } from '../app/game-shell/game-ui';
import { visaPlaceOf } from '../app/game-shell/session';
import * as au from '@uk-immigration/game/au';
import * as es from '@uk-immigration/game/es';
import * as ie from '@uk-immigration/game/ie';
import type { GameCountry, GameKinds } from '../app/game-shell/types';
import { auCountry, auShell } from '../app/australia/game/shell';
import { caCountry, caShell } from '../app/canada/game/shell';
import { deCountry, deShell } from '../app/germany/game/shell';
import { esCountry } from '../app/spain/game/shell';
import { ieCountry } from '../app/ireland/game/shell';
import { grCountry, grShell } from '../app/greece/game/shell';
import { jpCountry, jpShell } from '../app/japan/game/shell';
import { nzCountry, nzShell } from '../app/new-zealand/game/shell';
import { ptCountry, ptShell } from '../app/portugal/game/shell';
import { ukCountry, ukShell } from '../app/uk/game/shell';
import { usCountry, usShell } from '../app/united-states/game/shell';

/** Countries whose status bar counts down to a document's end date. */
const countries = [
  [auCountry, auShell],
  [caCountry, caShell],
  [deCountry, deShell],
  [grCountry, grShell],
  [jpCountry, jpShell],
  [nzCountry, nzShell],
  [ptCountry, ptShell],
  [ukCountry, ukShell],
  [usCountry, usShell],
] as unknown as [
  GameCountry<GameKinds>,
  { StatusBar: React.ComponentType<{ state: unknown }> },
][];

beforeAll(async () => {
  for (const [c] of countries)
    for (const { id } of c.game.characters) await c.game.loadCharacter(id);
  for (const c of [esCountry, ieCountry] as unknown as GameCountry<GameKinds>[])
    for (const { id } of c.game.characters) await c.game.loadCharacter(id);
});

const render = (node: React.ReactNode, locale: Locale) =>
  renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      {node}
    </LocaleContext>,
  );
const nextDay = (date: string) =>
  new Date(Date.parse(date) + 86_400_000).toISOString().slice(0, 10);

test.each(countries.map(([c, shell]) => [c.id, c, shell] as const))(
  'a %s document that ended earlier in the quarter shows as expired',
  (_, c, shell) => {
    for (const { id } of c.game.characters) {
      const state = c.game.newGame(id, 4, 'zh-CN');
      const to =
        c.id === 'nz'
          ? (state.timeline as { travelConditionsEnd: string })
              .travelConditionsEnd
          : c.visaStatus(state).validTo!;
      expect(to).toBeDefined();
      // The quarter began before the end date; the day shown is on or after it.
      const date = to < state.date ? to : state.date;
      const last = { ...state, date, day: { ...state.day, date: to } };
      const after = { ...last, day: { ...last.day, date: nextDay(to) } };
      expect(c.visaStatus(last).expired).toBe(false);
      expect(c.visaStatus(after).expired).toBe(true);
      for (const locale of ['zh-CN', 'en'] as const) {
        const hud = render(<shell.StatusBar state={after} />, locale);
        expect(hud).toContain(t(gameKey(c.id, 'game.visaExpired'), locale));
        // The tooltip says expired too, not "ending soon" (review133-1).
        if (!c.visaStatus(after).renewed)
          expect(hud).toContain(
            `title="${t(gameKey(c.id, 'game.visaExpired'), locale)}"`,
          );
        expect(hud).not.toContain(t(gameKey(c.id, 'game.visaUrgent'), locale));
        expect(hud).not.toContain(
          withCount(t(gameKey(c.id, 'game.visa'), locale), 'count', 0),
        );
      }
    }
  },
);

test.each(
  countries
    .map(([c]) => c)
    .filter((c) => !c.visaPlace)
    .map((c) => [c.id, c] as const),
)(
  'the %s reminder button walks to the office only while it opens today',
  (_, c) => {
    const state = c.game.newGame(c.game.characters[0].id, 4, 'zh-CN');
    const office = c.game.places.find((place) => place.id === 'visa')!;
    const at = (kind: typeof state.day.kind, minute: number) =>
      visaPlaceOf(c, { ...state, day: { ...state.day, kind, minute } });
    expect(state.day.kind).toBe('workday');
    expect(at('workday', 420)).toBe('visa');
    expect(at('workday', office.hours!.closes - 1)).toBe('visa');
    expect(at('workday', office.hours!.closes)).toBeNull();
    for (const kind of ['weekend', 'special'] as const)
      expect(at(kind, 600)).toBe(
        !office.hours!.dayKinds || office.hours!.dayKinds.includes(kind)
          ? 'visa'
          : null,
      );
  },
);

test('the Greek Blue Card warning at 14:20 on the last workday has no button (review133-1)', () => {
  // The card ended on 2026-09-14; the quarter's workday is 2026-09-15 and the
  // migration office closes at 14:30, with an hour of paperwork.
  const fresh = grCountry.game.newGame('bluecard', 4, 'zh-CN');
  const state = {
    ...fresh,
    date: '2026-09-01',
    quarter: 4 as const,
    pendingEvent: undefined,
    day: { ...fresh.day, date: '2026-09-15', minute: 860 },
  };
  expect(grCountry.visaNotice!(state)?.zhCN).toContain('没有能续期的工作日');
  expect(visaPlaceOf(grCountry, state)).toBeNull();
  expect(
    visaPlaceOf(grCountry, { ...state, day: { ...state.day, minute: 810 } }),
  ).toBe('visa');
});

test('after the Greek late renewal period no button walks to the office (review133-2)', () => {
  // The Blue Card ended on 2026-09-14 and the late period on 2026-12-14; on
  // 2026-12-15 at 10:00 the office is open, but it has nothing to renew.
  const fresh = grCountry.game.newGame('bluecard', 4, 'zh-CN');
  const state = {
    ...fresh,
    date: '2026-12-01',
    quarter: 1 as const,
    pendingEvent: undefined,
    day: { ...fresh.day, date: '2026-12-15', minute: 600 },
  };
  expect(grCountry.visaNotice!(state)?.zhCN).toContain('逾期补交期已于');
  const office = { ...state, day: { ...state.day, place: 'visa' } };
  expect(
    grCountry.game.activities(office, 'visa').map(({ id }) => id),
  ).not.toContain('extend');
  expect(visaPlaceOf(grCountry, state)).toBeNull();
});

test('a Spanish nationality reminder at 12:10 walks to the civil registry, which files it (review133-2)', () => {
  // Joel has everything for nationality; 2027-06-15 is the last working day
  // before his card ends. Nationality needs no appointment: an hour before the
  // 14:00 close. Long-term residence would need a cita previa first.
  const fresh = esCountry.game.newGame('cook', 5, 'zh-CN');
  Object.assign(fresh.timeline.nationality, {
    deleEvidence: 'dele',
    deleLevel: 'A2',
    ccse: { verifiedPass: true, issued: '2026-06-01' },
  });
  fresh.timeline.nationality.criminalRecords!.originRecordOrLawfulAlternative = true;
  Object.assign(fresh.timeline.nationality.documents!, {
    birthRecord: true,
    foreignDocumentFormalities: true,
  });
  fresh.stats.money = 5000;
  const base = {
    ...fresh,
    date: '2027-06-01',
    quarter: 3 as const,
    pendingEvent: undefined,
    day: { ...fresh.day, date: '2027-06-15', minute: 730 },
  };
  const state = { ...base, result: esCountry.evaluate(base) };
  expect(esCountry.visaNotice!(state)?.zhCN).toContain(
    '今天是到期前本局最后一个',
  );
  expect(visaPlaceOf(esCountry, state)).toBe('bureau');
  const registry = { ...state, day: { ...state.day, place: 'bureau' } };
  expect(
    esCountry.game.activities(registry, 'bureau').map(({ id }) => id),
  ).toEqual(['naturalise']);
  // At 13:10 the hour no longer fits before 14:00: no button.
  expect(
    visaPlaceOf(esCountry, { ...state, day: { ...state.day, minute: 790 } }),
  ).toBeNull();
});

/** Play on, taking each card's first choice, until the quarter starting on `date`. */
function playTo<S extends { date: string; pendingEvent?: string }>(
  game: {
    resolve(state: S, choice: string): S;
    currentEvent(state: S): { choices: { id: string }[] } | undefined;
    sleep(state: S): S;
    isOver(state: S): boolean;
  },
  state: S,
  date: string,
) {
  const settle = (next: S) => {
    while (next.pendingEvent && !game.isOver(next))
      next = game.resolve(next, game.currentEvent(next)!.choices[0].id);
    return next;
  };
  state = settle(state);
  while (state.date < date && !game.isOver(state))
    state = settle(game.sleep(state));
  return state;
}
const atMinute = <S extends { day: { minute: number } }>(
  state: S,
  minute: number,
) => ({ ...state, day: { ...state.day, minute } });

test('a Spanish long-term residence reminder walks to the library, then to the office (review133-2)', () => {
  // Yutong's card ended on 2027-04-30; long-term residence can be filed until
  // 2027-07-30, and 2027-06-15 is this game's last office day before then.
  // A cita previa (an hour at the library) comes first, then an hour of
  // filing before the office closes at 14:00.
  const yutong = playTo(
    esCountry.game,
    es.newGame('exporter', 3, 'en'),
    '2027-06-01',
  );
  expect(yutong.day.date).toBe('2027-06-15');
  expect(visaPlaceOf(esCountry, atMinute(yutong, 600))).toBe('library');
  expect(esCountry.visaVisitLabels?.library).toBe('es.game.visaVisitLibrary');
  // At 12:30 the booking and the filing no longer fit.
  expect(visaPlaceOf(esCountry, atMinute(yutong, 750))).toBeNull();
  // With a slot booked, the office itself takes the filing until 13:00.
  const booked = { ...yutong, flags: [...yutong.flags, 'cita-booked'] };
  expect(visaPlaceOf(esCountry, atMinute(booked, 780))).toBe('visa');
  expect(visaPlaceOf(esCountry, atMinute(booked, 781))).toBeNull();
});

test('each own reminder button goes only where its filing can be made now (review133-2)', () => {
  // Greece: the Blue Card's renewal window opens in the 2026-06 quarter.
  const blue = grCountry.game.newGame('bluecard', 7, 'en');
  expect(
    visaPlaceOf(grCountry, playTo(grCountry.game, blue, '2026-03-01')),
  ).toBeNull();
  const window = playTo(grCountry.game, blue, '2026-06-01');
  expect(visaPlaceOf(grCountry, atMinute(window, 420))).toBe('visa');
  // The office closes at 14:30 and renewing takes an hour.
  expect(visaPlaceOf(grCountry, atMinute(window, 810))).toBe('visa');
  expect(visaPlaceOf(grCountry, atMinute(window, 811))).toBeNull();

  // United States: the I-751 window is open in the 2027-09 quarter.
  const spouse = usCountry.game.newGame('spouse', 5, 'en');
  expect(
    visaPlaceOf(usCountry, playTo(usCountry.game, spouse, '2026-03-01')),
  ).toBeNull();
  const i751 = playTo(usCountry.game, spouse, '2027-09-01');
  expect(visaPlaceOf(usCountry, atMinute(i751, 420))).toBe('visa');
  expect(visaPlaceOf(usCountry, atMinute(i751, 900))).toBe('visa');
  expect(visaPlaceOf(usCountry, atMinute(i751, 901))).toBeNull();

  // Ireland: the IRP renewal is open in the 2027-06 quarter, until 16:00.
  let irp = playTo(ieCountry.game, ie.newGame('spouse', 5, 'en'), '2026-03-01');
  expect(visaPlaceOf(ieCountry, irp)).toBeNull();
  irp = ieCountry.game.doActivity(irp, 'residence-proofs');
  irp = playTo(ieCountry.game, irp, '2027-06-01');
  expect(visaPlaceOf(ieCountry, atMinute(irp, 420))).toBe('visa');
  expect(visaPlaceOf(ieCountry, atMinute(irp, 960))).toBe('visa');
  expect(visaPlaceOf(ieCountry, atMinute(irp, 961))).toBeNull();

  // Australia: the graduate can lodge the 191 in the 2027-09 quarter, with
  // the medical and police certificates done; the centre shuts at 17:00.
  const graduate = au.newGame('graduate', 5, 'en');
  expect(visaPlaceOf(auCountry, graduate)).toBeNull();
  Object.assign(graduate.timeline.records, {
    medical: '2026-03-10',
    police: '2026-03-10',
  });
  graduate.timeline.regional.assessmentYears = [2025, 2026, 2027];
  const base = {
    ...graduate,
    pendingEvent: undefined,
    date: '2027-09-01',
    quarter: 4 as const,
    day: { ...graduate.day, date: '2027-09-14' },
  };
  const ready = { ...base, result: auCountry.evaluate(base) };
  expect(visaPlaceOf(auCountry, atMinute(ready, 420))).toBe('visa');
  expect(visaPlaceOf(auCountry, atMinute(ready, 960))).toBe('visa');
  expect(visaPlaceOf(auCountry, atMinute(ready, 961))).toBeNull();
  au.currentVisa(ready).to = '2000-01-01';
  expect(visaPlaceOf(auCountry, atMinute(ready, 420))).toBeNull();

  // Spain: nothing to file at the start; an expired card with long-term
  // residence unmet leaves nothing to file either.
  const cook = es.newGame('cook', 4, 'zh-CN');
  expect(visaPlaceOf(esCountry, cook)).toBeNull();
  es.currentPermit(cook).to = '2000-01-01';
  expect(es.pathwayOf(es.currentResult(cook), 'lt')?.status).not.toBe('MET');
  expect(visaPlaceOf(esCountry, cook)).toBeNull();
});

test.each(['zh-CN', 'en'] as const)(
  'an expired Greek card’s tooltip says expired, not expiring, on desktop and phone in %s (review133-1)',
  (locale) => {
    const fresh = grCountry.game.newGame('bluecard', 4, locale);
    const state = {
      ...fresh,
      date: '2026-09-01',
      quarter: 4 as const,
      pendingEvent: undefined,
      day: { ...fresh.day, date: '2026-09-15', minute: 860 },
    };
    expect(grCountry.visaStatus(state).expired).toBe(true);
    const hud = render(<grShell.StatusBar state={state} />, locale);
    const expired = t('gr.game.visaExpired', locale);
    // The desktop label and the phone icon each carry the same tooltip.
    const titles = [...hud.matchAll(/aria-label="([^"]*)" title="([^"]*)"/g)]
      .filter(([, label]) => label === expired)
      .map(([, , title]) => title);
    expect(titles).toEqual([expired, expired]);
    expect(hud).not.toContain(t('gr.game.visaUrgent', locale));
  },
);

// The phone badge abbreviates the full label; only Japan's counts down the
// period of stay itself (review156-2).
test.each([
  [jpCountry, jpShell, '在留期限剩余', '在留剩'],
  [nzCountry, nzShell, '旅行条件剩余', '剩'],
] as unknown as [
  GameCountry<GameKinds>,
  { StatusBar: React.ComponentType<{ state: unknown }> },
  string,
  string,
][])(
  'the %s phone badge in Chinese matches its full label',
  (c, shell, full, short) => {
    const state = c.game.newGame(c.game.characters[0].id, 4, 'zh-CN');
    const { months } = c.visaStatus(state);
    const hud = render(<shell.StatusBar state={state} />, 'zh-CN');
    expect(hud).toContain(`aria-label="${full} ${months} 个月"`);
    expect(hud).toContain(`${short}${months}月</span>`);
    if (c.id !== 'jp') expect(hud).not.toContain('在留剩');
  },
);
