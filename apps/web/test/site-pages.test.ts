import { readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { sitePagePaths } from '../lib/site-countries';

// The sitemap, the offline page list and the e2e accessibility scan all read
// sitePagePaths: a page left out of it would be missing from all three.
test('sitePagePaths has every page under app/ and nothing else', () => {
  const pages = readdirSync(new URL('../app', import.meta.url), {
    encoding: 'utf8',
    recursive: true,
  })
    .filter((file) => /(^|\/)page\.tsx$/.test(file))
    // Redirects from the addresses before the site had countries.
    .filter((file) => file !== '[legacyPage]/page.tsx')
    .map((file) => `/${file.replace(/\/?page\.tsx$/, '')}`);
  expect(pages.sort()).toEqual([...sitePagePaths].sort());
});
