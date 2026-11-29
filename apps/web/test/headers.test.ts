import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('Cloudflare Pages sends anti-framing and lockdown headers for every page', () => {
  const headers = readFileSync(
    new URL('../public/_headers', import.meta.url),
    'utf8',
  );
  expect(headers.split('\n')[0]).toBe('/*');
  for (const line of [
    'X-Frame-Options: DENY',
    "Content-Security-Policy: frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
    'Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()',
  ])
    expect(headers).toContain(`  ${line}\n`);
  // The static export relies on inline scripts and styles, and Cloudflare Web
  // Analytics loads its beacon script and reports to its own origin.
  expect(headers).not.toMatch(/script-src|style-src|connect-src|default-src/);
});
