'use client';

import dynamic from 'next/dynamic';
import { gameAsset, gameArt, type GameCountryId } from '../lib/game-country';
import styles from './uk/game/game.module.css';
import { WelcomeLoading } from './game-shell/welcome';

const gameClients = {
  uk: dynamic(() => import('./uk/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="uk" />,
  }),
  jp: dynamic(() => import('./japan/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="jp" />,
  }),
  nz: dynamic(() => import('./new-zealand/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="nz" />,
  }),
  ca: dynamic(() => import('./canada/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="ca" />,
  }),
  au: dynamic(() => import('./australia/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="au" />,
  }),
  de: dynamic(() => import('./germany/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="de" />,
  }),
  pt: dynamic(() => import('./portugal/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="pt" />,
  }),
  gr: dynamic(() => import('./greece/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="gr" />,
  }),
  us: dynamic(() => import('./united-states/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="us" />,
  }),
  my: dynamic(() => import('./malaysia/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="my" />,
  }),
  es: dynamic(() => import('./spain/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="es" />,
  }),
  ie: dynamic(() => import('./ireland/game/game-client'), {
    ssr: false,
    loading: () => <GameLoading country="ie" />,
  }),
} satisfies Record<GameCountryId, React.ComponentType>;

function GameLoading({ country }: { country: GameCountryId }) {
  return (
    <div className={styles.game}>
      <WelcomeLoading
        country={country}
        banner={gameAsset(country, gameArt[country].banner)}
      />
    </div>
  );
}

export function CountryGamePage({ country }: { country: GameCountryId }) {
  const GameClient = gameClients[country];
  return (
    <main id="main" className={styles.main}>
      <GameClient />
    </main>
  );
}
