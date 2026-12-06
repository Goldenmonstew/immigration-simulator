import type { TranslationKey } from '../i18n';

export const siteCountries = [
  { id: 'uk', slug: 'uk', nameKey: 'uk.name', hasGame: true },
  { id: 'au', slug: 'australia', nameKey: 'au.name', hasGame: true },
  { id: 'nz', slug: 'new-zealand', nameKey: 'nz.name', hasGame: true },
  { id: 'ca', slug: 'canada', nameKey: 'ca.name', hasGame: true },
  { id: 'us', slug: 'united-states', nameKey: 'us.name', hasGame: true },
  { id: 'es', slug: 'spain', nameKey: 'es.name', hasGame: true },
  { id: 'gr', slug: 'greece', nameKey: 'gr.name', hasGame: true },
  { id: 'ie', slug: 'ireland', nameKey: 'ie.name', hasGame: true },
  { id: 'pt', slug: 'portugal', nameKey: 'pt.name', hasGame: true },
  { id: 'jp', slug: 'japan', nameKey: 'jp.name', hasGame: true },
  { id: 'de', slug: 'germany', nameKey: 'de.name', hasGame: true },
  { id: 'my', slug: 'malaysia', nameKey: 'my.name', hasGame: true },
] as const satisfies readonly {
  id: string;
  slug: string;
  nameKey: TranslationKey;
  hasGame: boolean;
}[];

export const nonUkCountries = siteCountries.filter(
  (country) => country.id !== 'uk',
);

type SiteCountry = (typeof siteCountries)[number];
export type CountryId = SiteCountry['id'];

export function countryPath(
  id: SiteCountry['id'] | SiteCountry['slug'],
  sub = '',
) {
  const { slug } = siteCountries.find(
    (country) => country.id === id || country.slug === id,
  )!;
  return '/' + [slug, sub.replace(/^\/+/, '')].filter(Boolean).join('/');
}

const calculatorPages = ['', 'simulate', 'result', 'whatif', 'policy', 'about'];
const pagesByCountry: Partial<Record<CountryId, string[]>> = {
  uk: [...calculatorPages, 'game'],
  es: [...calculatorPages, 'game'],
  au: [...calculatorPages, 'game'],
  ie: [...calculatorPages, 'game'],
  ca: [...calculatorPages, 'game'],
  pt: [...calculatorPages, 'game'],
  nz: [...calculatorPages, 'game'],
  jp: [...calculatorPages, 'game'],
  gr: [...calculatorPages, 'game'],
  de: [...calculatorPages, 'game'],
  us: [...calculatorPages, 'game'],
  my: [...calculatorPages, 'game'],
};

export const sitePagePaths = [
  '/',
  '/progress',
  ...siteCountries.flatMap(({ id }) =>
    (pagesByCountry[id] ?? ['']).map((sub) => countryPath(id, sub)),
  ),
];
