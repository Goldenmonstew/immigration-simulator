import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { esP31IndividualAPartnerArrivesTogether as together } from '../../../packages/policy-data/fixtures/es-p31-individual-a-partner-arrives-together';
import { WhatIfView } from '../components/whatif-lab';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { createDraft } from '../lib/questionnaire';
import { ukModule } from '../lib/uk-module';
import { skilledWorkerWith } from './uk-skilled-worker';

vi.mock('react', { spy: true });

afterEach(() => {
  vi.unstubAllGlobals();
});

type Props = {
  id?: string;
  tabIndex?: number;
  onClick?: () => void;
  children?: React.ReactNode;
};

// Walk the real comparison page: expand the page's own components in place
// and collect the summary buttons and the column headings they point to.
function collect(node: React.ReactNode, found: Found, inSummary = false) {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement<Props>(child)) return;
    const { type, props } = child;
    if (typeof type === 'function') {
      if (['WhatIfView', 'WhatIfLab', 'MobileSummary'].includes(type.name))
        collect(
          (type as (props: Props) => React.ReactNode)(props),
          found,
          inSummary || type.name === 'MobileSummary',
        );
      return;
    }
    if (type === 'h2' && props.id?.endsWith('-heading'))
      found.headings.set(props.id, props);
    if (type === 'button' && inSummary && props.onClick)
      found.buttons.push(props.onClick);
    collect(props.children, found, inSummary);
  });
}
type Found = { headings: Map<string, Props>; buttons: (() => void)[] };

test.each(['zh-CN', 'en'] as const)(
  'the phone summary moves focus to the real column heading in %s',
  (locale) => {
    const draft = {
      ...createDraft(),
      ...structuredClone(together.request),
      completed: true,
    };
    const found: Found = { headings: new Map(), buttons: [] };
    function Probe() {
      const page = <WhatIfView country={ukModule} draft={draft} />;
      collect(page, found);
      return page;
    }
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <Probe />
      </LocaleContext>,
    );
    // A browser focuses an element by id only if it exists and can take focus.
    const document = {
      activeElement: undefined as unknown,
      getElementById: (id: string) => {
        const props = found.headings.get(id);
        if (!props) return null;
        const element = {
          id,
          focus: () => {
            if (props.tabIndex !== undefined) document.activeElement = element;
          },
          scrollIntoView: vi.fn(),
        };
        return element;
      },
    };
    const location = { hash: '#draft=scenario' };
    vi.stubGlobal('document', document);
    vi.stubGlobal('window', { location });
    expect(found.buttons.length).toBeGreaterThan(0);
    expect(found.buttons).toHaveLength(found.headings.size);
    expect(html).not.toContain('href="#');
    const ids = [...found.headings.keys()];
    found.buttons.forEach((click, i) => {
      document.activeElement = undefined;
      click();
      expect(document.activeElement).toMatchObject({ id: ids[i] });
      expect(found.headings.get(ids[i])!.tabIndex).toBe(-1);
      expect(html).toContain(`<h2 id="${ids[i]}" tabindex="-1">`);
    });
    expect(location.hash).toBe('#draft=scenario');
  },
);

const [undetermined, date] = [t('result.undetermined'), '2028-06-01'];
test.each([
  // Raised a level, as the link from the English requirement does.
  ['A1', undefined, 'country.timeDate', date, date],
  ['B1', undefined, 'result.earliest', undetermined, date],
  ['B2', 'B1', 'country.timeDate', date, date],
] as const)(
  'English from %s to %s: the comparison and its phone summary name the date alike',
  (level, lowered, label, before, after) => {
    const country = lowered
      ? {
          ...ukModule,
          whatif: {
            ...ukModule.whatif,
            initial: (
              draft: Parameters<typeof ukModule.whatif.initial>[0],
            ) => ({
              ...ukModule.whatif.initial(draft),
              english: { cefrLevel: lowered },
            }),
          },
        }
      : ukModule;
    const page = renderToStaticMarkup(
      <WhatIfView
        country={country}
        draft={skilledWorkerWith(level)}
        target={{ focus: 'english' }}
      />,
    ).replace(/<[^>]*>/g, '|');
    const shown = (...parts: string[]) =>
      page.replace(/[|\s]+/g, '|').includes(`|${parts.join('|')}|`);
    expect(shown(`${t(label)}：`, before, '→', after)).toBe(true);
    expect(shown(t(label), before, '→', after)).toBe(true);
  },
);
