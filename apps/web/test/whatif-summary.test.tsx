import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, test, vi } from 'vitest';
import type { CefrLevel, Locale } from '@uk-immigration/engine';
import { esP31IndividualAPartnerArrivesTogether as together } from '../../../packages/policy-data/fixtures/es-p31-individual-a-partner-arrives-together';
import { WhatIfView } from '../components/whatif-lab';
import { t } from '../i18n';
import { LocaleContext } from '../i18n/locale';
import { punct } from '../i18n/punctuation';
import { createDraft } from '../lib/questionnaire';
import { ukModule } from '../lib/uk-module';
import type { WhatIf } from '../lib/uk-whatif';
import type { WhatIfTarget } from '../lib/whatif';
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

const date = '2028-05-04';
// What the comparison and its phone summary say of the current law's dates.
function dates(
  locale: Locale,
  level: CefrLevel,
  target?: WhatIfTarget,
  knobs?: Partial<WhatIf>,
) {
  const { initial } = ukModule.whatif;
  const html = renderToStaticMarkup(
    <LocaleContext value={{ locale, setLocale: () => {} }}>
      <WhatIfView
        country={{
          ...ukModule,
          whatif: {
            ...ukModule.whatif,
            initial: (draft, focus) => ({ ...initial(draft, focus), ...knobs }),
          },
        }}
        draft={skilledWorkerWith(level)}
        target={target}
      />
    </LocaleContext>,
  );
  const column = html
    .split('id="current-law-2026-11-heading"')[1]
    .split('id="earned-settlement-2026-11-heading"')[0];
  const names = (['result.earliest', 'country.timeDate'] as const).map((key) =>
    t(key, locale),
  );
  const named = (rows: string[][]) =>
    rows.filter(([label]) => names.includes(label));
  const rows = (text: string, row: RegExp) =>
    named([...text.matchAll(row)].map((match) => match.slice(1)));
  const { colon } = punct(locale);
  return {
    comparison: rows(
      column,
      /<dt>([^<]*)<\/dt><dd[^>]*><span[^>]*>([^<]*)<\/span><span[^>]*>→<\/span><span>([^<]*)</g,
    ),
    // One item for each column, the current law first.
    summary: rows(
      html.split('id="whatif-summary"')[1].split('</li>')[0],
      new RegExp(`<br/>([^<]*)${colon}<span[^>]*>([^<]*) → ([^<]*)<`, 'g'),
    ),
  };
}

test.each(['zh-CN', 'en'] as const)(
  'a date with too little English for it stays, as when the time requirements are met, in %s',
  (locale) => {
    const [earliest, timeOnly, undetermined] = (
      ['result.earliest', 'country.timeDate', 'result.undetermined'] as const
    ).map((key) => t(key, locale));
    const shows = (rows: string[][], ...change: Parameters<typeof dates>) =>
      expect(dates(...change)).toEqual({ comparison: rows, summary: rows });
    const onDate = { focus: 'date', assessment: { earliestDate: date } };
    // From that date's own link, where the English is still missing.
    shows([[timeOnly, date, '—']], locale, 'B1', onDate);
    // From the link on English, which raises it a level: enough, or not yet.
    shows(
      [
        [earliest, undetermined, date],
        [timeOnly, date, '—'],
      ],
      locale,
      'B1',
      { focus: 'english' },
    );
    shows([[timeOnly, date, date]], locale, 'A1', { focus: 'english' });
    shows(
      [
        [earliest, date, undetermined],
        [timeOnly, '—', date],
      ],
      locale,
      'B2',
      undefined,
      { english: { cefrLevel: 'B1' } },
    );
    // Enough all along: an application date, as before.
    shows([[earliest, date, date]], locale, 'B2', onDate);
  },
);
