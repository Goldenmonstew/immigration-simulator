// Keep the asset manifest separate from the engine and stories for the initial HTML.
// Ireland reuses the shared CC0 art; its own cast borrows existing residents.
export const ieGameArt = {
  root: '/game',
  town: '/assets/meadow-town',
  banner: '/ireland/town-banner.png',
  townMap: '/ireland/town.json',
  homeMap: '/home.json',
  /** The shared town tiles with green postboxes and painted Georgian doors. */
  tiles: '/ireland/tiles.png',
  defaultResident: 'skilled-worker',
  residents: [] as string[],
  cast: {
    gep: 'rahman',
    spouse: 'ka-ning-partner',
    nora: 'margaret',
    declan: 'gareth',
    aoife: 'maeve',
    tomasz: 'dave',
    fiona: 'helen',
    brendan: 'hong-kong-bno',
    niamh: 'ka-ning-child',
    cian: 'jamie',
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
  crops: ['potato', 'turnip', 'strawberry', 'tomato', 'cucumber', 'corn'],
};
