import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, test } from 'vitest';
import type { Locale } from '@uk-immigration/engine';
import { LocaleContext } from '../i18n/locale';
import { t, withCount } from '../i18n';
import { gameKey } from '../app/game-shell/game-ui';
import type { GameCountry, GameKinds } from '../app/game-shell/types';
import { auCountry, auShell } from '../app/australia/game/shell';
import { caCountry, caShell } from '../app/canada/game/shell';
import { deCountry, deShell } from '../app/germany/game/shell';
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
        expect(hud).not.toContain(
          withCount(t(gameKey(c.id, 'game.visa'), locale), 'count', 0),
        );
      }
    }
  },
);
