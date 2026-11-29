import { gameArt, gameAsset, gameStorageKey } from '../../../lib/game-country';

export const myArt = gameArt.my;
export const myAsset = (path: string) => gameAsset('my', path);
export const myStorageKey = (key: string) => gameStorageKey('my', key);
