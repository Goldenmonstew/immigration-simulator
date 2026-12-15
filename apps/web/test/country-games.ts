import type { createGameShell } from '../app/game-shell/shell';
import type { GameCountry, GameKinds } from '../app/game-shell/types';
import { siteCountries } from '../lib/site-countries';

// Every country's game and its shell, read from siteCountries, so a new
// country joins the tests that use this without a list to edit.
export const countryGames = await Promise.all(
  siteCountries
    .filter(({ hasGame }) => hasGame)
    .map(async ({ id, slug }) => {
      const shell = await import(`../app/${slug}/game/shell.tsx`);
      return [id, shell[`${id}Country`], shell[`${id}Shell`]] as [
        id: string,
        country: GameCountry<GameKinds>,
        shell: ReturnType<typeof createGameShell<GameKinds>>,
      ];
    }),
);
