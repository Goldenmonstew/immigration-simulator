import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import { MobileSummary } from '../components/whatif-lab';
import { LocaleContext } from '../i18n/locale';
import { mockResults } from '../lib/mock-results';
import { displayedColumns } from '../lib/policy';
import { ukModule, ukResult } from '../lib/uk-module';

vi.mock('react', { spy: true });

afterEach(() => {
  vi.unstubAllGlobals();
});

test.each(['zh-CN', 'en'] as const)(
  'the phone summary moves focus to the column it names without changing the scenario hash in %s',
  (locale) => {
    const document = {
      activeElement: undefined as unknown,
      getElementById: vi.fn((id: string) => {
        const heading = {
          id,
          focus: () => {
            document.activeElement = heading;
          },
          scrollIntoView: vi.fn(),
        };
        return heading;
      }),
    };
    const location = { hash: '#draft=scenario' };
    vi.stubGlobal('document', document);
    vi.stubGlobal('window', { location });
    const columns = displayedColumns(
      ukModule,
      ukResult(mockResults(locale)['1'], locale),
    ).map((column) => ({ id: column.id, before: column, after: column }));
    const buttons: (() => void)[] = [];
    const capture = (node: React.ReactNode) => {
      React.Children.forEach(node, (child) => {
        if (
          !React.isValidElement<{
            children?: React.ReactNode;
            onClick?: () => void;
          }>(child)
        )
          return;
        if (child.type === 'button' && child.props.onClick)
          buttons.push(child.props.onClick);
        capture(child.props.children);
      });
    };
    function Probe() {
      const view = MobileSummary({ columns });
      capture(view);
      return view;
    }
    const html = renderToStaticMarkup(
      <LocaleContext value={{ locale, setLocale: () => {} }}>
        <Probe />
      </LocaleContext>,
    );
    expect(html).not.toContain('href="#');
    expect(buttons).toHaveLength(columns.length);
    buttons.forEach((click, i) => {
      click();
      expect(document.activeElement).toMatchObject({
        id: `${columns[i].id}-heading`,
      });
    });
    expect(location.hash).toBe('#draft=scenario');
  },
);
