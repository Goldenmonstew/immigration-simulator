import { esGameArt } from '@uk-immigration/game/es/presentation';
import { caGameArt } from '@uk-immigration/game/ca/presentation';
import { auGameArt } from '@uk-immigration/game/au/presentation';
import { deGameArt } from '@uk-immigration/game/de/presentation';
import { grGameArt } from '@uk-immigration/game/gr/presentation';
import { ieGameArt } from '@uk-immigration/game/ie/presentation';
import { jpGameArt } from '@uk-immigration/game/jp/presentation';
import { myGameArt } from '@uk-immigration/game/my/presentation';
import { nzGameArt } from '@uk-immigration/game/nz/presentation';
import { ptGameArt } from '@uk-immigration/game/pt/presentation';
import { ukGameArt } from '@uk-immigration/game/uk/presentation';
import { usGameArt } from '@uk-immigration/game/us/presentation';
import { asset } from './asset';
import type { siteCountries } from './site-countries';

type CountryId = (typeof siteCountries)[number]['id'];

export const gameArt = {
  uk: ukGameArt,
  jp: jpGameArt,
  nz: nzGameArt,
  ca: caGameArt,
  au: auGameArt,
  de: deGameArt,
  pt: ptGameArt,
  gr: grGameArt,
  us: usGameArt,
  my: myGameArt,
  es: esGameArt,
  ie: ieGameArt,
} satisfies Partial<Record<CountryId, { root: string }>>;

export type GameCountryId = keyof typeof gameArt;

export const gameAsset = (country: GameCountryId, path: string) =>
  asset(`${gameArt[country].root}${path}`);

export const gameStorageKey = (country: CountryId, key: string) =>
  `${country}-immigration-life-${key}`;
