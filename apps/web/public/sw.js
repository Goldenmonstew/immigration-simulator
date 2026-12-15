/* global self, caches, fetch, URL, Response */

const CACHE_PREFIX = 'uk-immigration-pwa-';
// The build replaces the placeholder with the commit (scripts/stamp-sw.mjs),
// so each release opens a new cache and activate drops the older ones.
const CACHE_NAME = `${CACHE_PREFIX}__CACHE_VERSION__`;
// The site may live under a base path (GitHub Pages): take it from the scope.
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, '');
const at = (path) => `${BASE}${path}`;
const legacyDestinations = new Map(
  ['simulate', 'result', 'whatif', 'policy', 'about', 'game'].map((page) => [
    at(`/${page}`),
    at(`/uk/${page}`),
  ]),
);

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const list = async (path) => {
        const response = await fetch(at(path), { cache: 'reload' });
        if (!response.ok) throw new Error(`${path}: ${response.status}`);
        return response.json();
      };
      const pages = await list('/offline-pages.json');
      const cache = await caches.open(CACHE_NAME);
      await cache.addAll(
        [
          ...pages,
          '/manifest.webmanifest',
          '/icon-192.png',
          '/icon-512.png',
        ].map(at),
      );
      // Everything under /_next/static and the game's files
      // (scripts/list-offline-assets.mjs): pages load some chunks only when
      // needed, such as a game's client and town, so a game can start
      // offline without having been opened online.
      const assets = new Set((await list('/offline-assets.json')).map(at));
      // Also each page's own assets: a page the HTTP cache kept from an
      // earlier build (GitHub Pages allows 10 minutes) names files that are
      // gone, and the install fails rather than keep a page that cannot run.
      // Inlined CSS lists several paths in one data-href; skip those.
      for (const page of pages) {
        const html = await (await cache.match(at(page))).text();
        for (const match of html.matchAll(
          /(?:src|href)="([^"\s]*\/_next\/static\/[^"\s]+)"/g,
        ))
          if (match[1].startsWith(`${BASE}/_next/`)) assets.add(match[1]);
      }
      await cache.addAll([...assets]);
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter(
            (name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME,
          )
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const fallback = async () =>
        (await cache.match(request)) ??
        (request.mode === 'navigate'
          ? await cache.match(url.pathname)
          : undefined);
      try {
        const response = await fetch(request);
        if (response.ok) {
          event.waitUntil(
            cache.put(request, response.clone()).catch(() => {
              // A full cache must not prevent the online response from loading.
            }),
          );
          return response;
        }
        return (await fallback()) ?? response;
      } catch {
        const destination = legacyDestinations.get(url.pathname);
        if (request.mode === 'navigate' && destination) {
          // Keep the query. The browser carries the fragment across the redirect.
          url.pathname = destination;
          return Response.redirect(url);
        }
        return (await fallback()) ?? Response.error();
      }
    })(),
  );
});
