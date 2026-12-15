/* global URL */
// Lists the files the service worker precaches besides the pages (public/sw.js):
// everything the build put under /_next/static, including the chunks a page
// loads only when needed, such as each game's client, stories and town, and
// the game's own files (public/game) except music and sounds, which the game
// plays only after the player turns sound on. Run after next build; writes
// out/offline-assets.json.
import { readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const web = fileURLToPath(new URL('..', import.meta.url));
// The files under root/dir, as paths the site serves them at.
const files = (root, dir) =>
  readdirSync(`${web}${root}/${dir}`, { recursive: true })
    .map((path) => `/${dir}/${path}`)
    .filter((path) => statSync(`${web}${root}${path}`).isFile());
writeFileSync(
  `${web}out/offline-assets.json`,
  JSON.stringify([
    ...files('out', '_next/static'),
    ...files('public', 'game').filter((path) => !path.endsWith('.ogg')),
  ]),
);
