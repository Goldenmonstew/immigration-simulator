import { readFileSync, writeFileSync } from 'node:fs';

export const CACHE_VERSION_PLACEHOLDER = '__CACHE_VERSION__';

// Local builds without BUILD_SHA get a fixed development name.
export function stampServiceWorker(source: string, buildSha = '') {
  return source.replaceAll(
    CACHE_VERSION_PLACEHOLDER,
    buildSha.slice(0, 7) || 'dev',
  );
}

if (import.meta.main) {
  const file = new URL('../out/sw.js', import.meta.url);
  writeFileSync(
    file,
    stampServiceWorker(readFileSync(file, 'utf8'), process.env.BUILD_SHA),
  );
}
