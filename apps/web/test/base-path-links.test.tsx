import { Children, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, expect, test, vi } from 'vitest';
import { ShareLink } from '../components/share-link';
import { SiteShell } from '../components/site-shell';
import { ukModule } from '../lib/uk-module';
import { countryGames } from './country-games';

// As in the GitHub Pages build: the base path for Next's own links (read when
// next/link loads) and for asset().
vi.hoisted(() => {
  vi.stubEnv('__NEXT_ROUTER_BASEPATH', '/immigration-simulator');
  vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '/immigration-simulator');
});
afterAll(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
vi.mock('next/navigation', () => ({ usePathname: () => '/progress' }));

test('links to the hub keep the slash after the base path', () => {
  const html = renderToStaticMarkup(
    <SiteShell>
      <main id="main" />
    </SiteShell>,
  );
  // The service worker's scope is /immigration-simulator/: without the slash
  // the hub does not open offline. Site name, all countries, then the header
  // and footer policy and method links of a page without a country.
  expect(
    [...html.matchAll(/href="(\/immigration-simulator\/?(#[^"]*)?)"/g)].map(
      ([, href]) => href,
    ),
  ).toEqual([
    '/immigration-simulator/',
    '/immigration-simulator/',
    '/immigration-simulator/#country-notes',
    '/immigration-simulator/#country-notes',
    '/immigration-simulator/#country-notes',
    '/immigration-simulator/#country-notes',
  ]);
});

test('a copied share link has the base path', async () => {
  const writeText = vi.fn<(url: string) => Promise<void>>(async () => {});
  vi.stubGlobal('window', { location: { origin: 'https://example.test' } });
  vi.stubGlobal('navigator', { clipboard: { writeText } });
  let copy: (() => Promise<void>) | undefined;
  const findCopy = (node: ReactNode) =>
    Children.forEach(node, (child) => {
      if (
        !isValidElement<{
          children?: ReactNode;
          onClick?: () => Promise<void>;
        }>(child)
      )
        return;
      copy ??= child.props.onClick;
      findCopy(child.props.children);
    });
  function Probe() {
    const share = ShareLink({
      country: ukModule,
      draft: { ...ukModule.createDraft(), completed: true },
    });
    findCopy(share);
    return share;
  }
  renderToStaticMarkup(<Probe />);
  await copy!();
  expect(writeText.mock.calls[0][0]).toMatch(
    /^https:\/\/example\.test\/immigration-simulator\/uk\/result#s=/,
  );
});

test.each(countryGames)(
  'the %s game art has the base path',
  (_, { art, asset, game, itemIcon }, shell) => {
    const html = renderToStaticMarkup(
      <shell.CharacterSelect saves={{}} onSelect={() => {}} />,
    );
    const shown = Array.from(
      html.matchAll(/url\(&quot;(.*?)&quot;\)/g),
      ([, path]) => path,
    );
    // The town banner, then each character's portrait.
    expect(shown).toHaveLength(1 + game.characters.length);
    const paths = [
      ...shown,
      ...game.items.map(({ id }) => itemIcon(id)),
      asset(art.townMap),
      shell.spritePath(art.defaultResident),
      shell.signPath(art.shopSigns[0]),
    ];
    expect(
      paths.filter((path) => !path.startsWith('/immigration-simulator/game/')),
    ).toEqual([]);
  },
);
