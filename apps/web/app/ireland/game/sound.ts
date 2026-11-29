import { createSound } from '../../game-shell/sound';
import { ieAsset, ieStorageKey } from './country';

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
  asset: ieAsset,
  storageKey: ieStorageKey,
  voices: [
    'nora',
    'declan',
    'aoife',
    'tomasz',
    'fiona',
    'brendan',
    'niamh',
    'cian',
  ],
});
