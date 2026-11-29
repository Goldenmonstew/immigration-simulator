import { createSound } from '../../game-shell/sound';
import { myAsset, myStorageKey } from './country';

export const {
  playSound,
  unlockSound,
  setMuted,
  readMuted,
  setSoundSeason,
  hideSound,
  stopSound,
  setSoundEnvironment,
} = createSound({
  asset: myAsset,
  storageKey: myStorageKey,
  voices: [
    'lim',
    'selvam',
    'kamala',
    'rohana',
    'farid',
    'mei',
    'aiman',
    'daniel',
  ],
});
