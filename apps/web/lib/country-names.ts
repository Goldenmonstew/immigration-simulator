import { COUNTRY_ALPHA2, PASSPORT_NATIONALITIES } from './countries';
import { COUNTRY_NAMES } from './country-name-table';

/** Nationality values by code, named in both site languages (playtest #3). */
export const countries = [
  ...Object.entries(COUNTRY_ALPHA2).map(([code, region]) => ({
    code,
    zh: COUNTRY_NAMES['zh-CN'][region],
    en: COUNTRY_NAMES.en[region],
  })),
  ...PASSPORT_NATIONALITIES,
];

export function countryName(code: string): string | undefined {
  const country = countries.find((c) => c.code === code);
  return country && `${country.zh} · ${country.en}`;
}

/**
 * The code for a listed code or an exact country name in Chinese or English;
 * otherwise undefined, so the field keeps what is being typed.
 */
export function nationalityFromInput(text: string): string | undefined {
  const value = text.trim();
  const lower = value.toLowerCase();
  return countries.find(
    (c) =>
      c.code === value.toUpperCase() ||
      c.zh === value ||
      c.en.toLowerCase() === lower,
  )?.code;
}
