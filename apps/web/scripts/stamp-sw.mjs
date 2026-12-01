/* global process, console, URL */
// Names the exported service worker's cache after the build's commit, so each
// release opens a new cache and activate drops the older ones. Builds without
// BUILD_SHA (local ones) get a fixed development name. Fails the build when
// the exported file does not end up with that name.
// Usage: node scripts/stamp-sw.mjs [file], by default out/sw.js.
import { readFileSync, writeFileSync } from 'node:fs';

const placeholder = '__CACHE_VERSION__';
const file = process.argv[2] ?? new URL('../out/sw.js', import.meta.url);
const version = (process.env.BUILD_SHA ?? '').slice(0, 7) || 'dev';
writeFileSync(
  file,
  readFileSync(file, 'utf8').replaceAll(placeholder, version),
);
const stamped = readFileSync(file, 'utf8');
if (
  stamped.includes(placeholder) ||
  !stamped.includes(`const CACHE_NAME = \`\${CACHE_PREFIX}${version}\`;`)
) {
  console.error(`${file}: the cache name is not uk-immigration-pwa-${version}`);
  process.exit(1);
}
