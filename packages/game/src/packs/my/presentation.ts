// Keep the asset manifest separate from the engine and stories for the initial HTML.
// Malaysia reuses the shared CC0 art; its own cast borrows existing residents.
export const myGameArt = {
  root: '/game',
  town: '/assets/meadow-town',
  banner: '/malaysia/town-banner.png',
  townMap: '/malaysia/town.json',
  homeMap: '/home.json',
  /** The shared town tiles, recoloured as pastel shophouses and clay roofs. */
  tiles: '/malaysia/tiles.png',
  defaultResident: 'skilled-worker',
  residents: [] as string[],
  cast: {
    ep: 'priya',
    spouse: 'yao-flatmate',
    lim: 'dave',
    selvam: 'rahman',
    kamala: 'margaret',
    rohana: 'helen',
    farid: 'jamie',
    mei: 'maeve',
    aiman: 'ka-ning-child',
    daniel: 'ka-ning-partner',
  } as Record<string, string>,
  shopSigns: [
    'cafe',
    'shop',
    'pub',
    'gp',
    'library',
    'college',
    'visa',
    'station',
  ],
  crops: ['cucumber', 'corn', 'tomato', 'turnip', 'potato'],
};
