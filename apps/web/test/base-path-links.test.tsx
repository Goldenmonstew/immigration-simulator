import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, expect, test, vi } from 'vitest';
import { SiteShell } from '../components/site-shell';

// As in the GitHub Pages build: the base path for Next's own links (read when
// next/link loads) and for asset().
vi.hoisted(() => {
  vi.stubEnv('__NEXT_ROUTER_BASEPATH', '/immigration-simulator');
  vi.stubEnv('NEXT_PUBLIC_BASE_PATH', '/immigration-simulator');
});
afterAll(() => vi.unstubAllEnvs());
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
