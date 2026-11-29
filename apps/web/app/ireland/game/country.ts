import { gameArt, gameAsset, gameStorageKey } from '../../../lib/game-country';

export const ieArt = gameArt.ie;
export const ieAsset = (path: string) => gameAsset('ie', path);
export const ieStorageKey = (key: string) => gameStorageKey('ie', key);
