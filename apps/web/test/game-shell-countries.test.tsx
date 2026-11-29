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

/** Minutes of paperwork a country's own filing checks keep before closing. */
const paperwork: Record<string, number> = { au: 60, gr: 60, ie: 60, us: 60 };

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
  [...countries.map(([c]) => c), esCountry, ieCountry].map(
    (c) => [c.id, c as unknown as GameCountry<GameKinds>] as const,
  ),
)(
  'the %s reminder button walks to the office only while it opens today',
  (_, c) => {
    const state = c.game.newGame(c.game.characters[0].id, 4, 'zh-CN');
    const office = c.game.places.find((place) => place.id === 'visa')!;
    const at = (kind: typeof state.day.kind, minute: number) =>
      visaPlaceOf(c, { ...state, day: { ...state.day, kind, minute } });
    expect(state.day.kind).toBe('workday');
    expect(at('workday', 420)).toBe('visa');
    // Countries that know how long the paperwork takes ask for that much time
    // before closing (review133-1); the others go by the closing time.
    if (c.id === 'es') {
      // Spain asks whether a cita previa and the filing still fit today.
      for (let minute = 420; minute <= office.hours!.closes; minute += 10)
        expect(at('workday', minute), String(minute)).toBe(
          es.fileableToday(
            { ...state, day: { ...state.day, minute } } as never,
            'lt',
          )
            ? 'visa'
            : null,
        );
      expect(at('workday', office.hours!.closes - 60)).toBeNull();
    } else {
      const last = office.hours!.closes - (paperwork[c.id] ?? 1);
      expect(at('workday', last)).toBe('visa');
      expect(at('workday', last + 1)).toBeNull();
    }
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

test('no button walks to the office once nothing can be filed there in this game', () => {
  // Australia: no service centre workday is left before the visa ends.
  const graduate = au.newGame('graduate', 4, 'zh-CN');
  expect(visaPlaceOf(auCountry, graduate)).toBe('visa');
  au.currentVisa(graduate).to = '2000-01-01';
  expect(au.lodgingDayLeft(graduate)).toBe(false);
  expect(visaPlaceOf(auCountry, graduate)).toBeNull();
  // Ireland: today is the IRP's last day, past the last time to file.
  const spouse = ie.newGame('spouse', 4, 'zh-CN');
  spouse.timeline.registration.irpExpiresOn = spouse.day.date;
  const last = ie.lastFilingTime(spouse)!;
  expect(last.date).toBe(spouse.day.date);
  const open = { ...spouse, day: { ...spouse.day, minute: last.minute } };
  expect(visaPlaceOf(ieCountry, open)).toBe('visa');
  const missed = { ...open, day: { ...open.day, minute: last.minute + 1 } };
  expect(ie.filingMissed(missed)).toBe(true);
  expect(visaPlaceOf(ieCountry, missed)).toBeNull();
  // Spain: the card has expired and long-term residence is not met.
  const cook = es.newGame('cook', 4, 'zh-CN');
  expect(visaPlaceOf(esCountry, cook)).toBe('visa');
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
