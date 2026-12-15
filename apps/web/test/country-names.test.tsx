import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test } from 'vitest';
import MalaysiaSimulatePage from '../app/malaysia/simulate/page';
import type { FormKit } from '../app/uk/simulate/form-kit';
import { BasicStep } from '../app/uk/simulate/steps/basic';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { COUNTRY_ALPHA2 } from '../lib/countries';
import {
  countries,
  countryName,
  nationalityFromInput,
} from '../lib/country-names';
import { malaysiaModule } from '../lib/malaysia-module';
import shown from './fixtures/nationality-options.json';

test('playtest #3 / review49-1: nationality resolves exact names in either language or a listed code', () => {
  expect(nationalityFromInput('中国')).toBe('CHN');
  expect(nationalityFromInput(' china ')).toBe('CHN');
  expect(nationalityFromInput('India')).toBe('IND');
  expect(nationalityFromInput('phl')).toBe('PHL');
  expect(nationalityFromInput('Germany')).toBe('DEU');
  expect(nationalityFromInput('德国')).toBe('DEU');
  expect(nationalityFromInput('United Kingdom')).toBe('GBR');
  // Unfinished or unlisted text is not turned into a code.
  expect(nationalityFromInput('United ')).toBeUndefined();
  expect(nationalityFromInput('XYZ')).toBeUndefined();
  expect(nationalityFromInput('gbn')).toBe('GBN');
  expect(countryName('MYS')).toBe('马来西亚 · Malaysia');
});

test('the list has the 249 ISO 3166-1 codes without deprecated or private-use ones, plus passport values', () => {
  expect(Object.keys(COUNTRY_ALPHA2)).toHaveLength(249);
  for (const code of ['DDR', 'YUG', 'SUN', 'XKK', 'ANT'])
    expect(countries.some((c) => c.code === code)).toBe(false);
  for (const code of ['GBD', 'GBN', 'RKS', 'XXA'])
    expect(countries.some((c) => c.code === code)).toBe(true);
});

// The fixture is what Chrome 159 listed on the two pages while they still
// read their names from Intl.DisplayNames (task 240).
test.each(['zh-CN', 'en'] as const)(
  'the UK and Malaysia questionnaires list the nationalities Chrome showed, in its order (%s)',
  (locale) => {
    const options = (form: ReactNode, id: string) => {
      const html = renderToStaticMarkup(
        <LocaleContext value={{ locale, setLocale: () => {} }}>
          {form}
        </LocaleContext>,
      );
      const list = html.split(`id="${id}"`)[1].split(/<\/(?:datalist|select)>/);
      return [
        ...list[0].matchAll(/<option value="([^"]+)"[^>]*>([^<]*)</g),
      ].map(([, code, name]) => [code, name.replaceAll('&amp;', '&')]);
    };
    const uk = {
      t: (key: Parameters<typeof t>[0]) => t(key, locale),
      locale,
      errors: {},
      timeline: { nationality: '' },
      fieldProps: (id: string) => ({ id }),
      dateField: () => null,
    } as unknown as FormKit;
    expect(options(<BasicStep form={uk} />, 'nationalities')).toEqual(shown.uk);
    const malaysia = MalaysiaSimulatePage().props.children({
      draft: { ...malaysiaModule.createDraft(), targets: ['pr-was'] },
      errors: {},
      update: () => {},
    });
    expect(options(malaysia, 'my-nationality')).toEqual(shown.my[locale]);
  },
);
