import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, relative } from 'node:path';
import { expect, test } from 'vitest';
import { ENGINE_VERSION, getEngineVersion } from '../src/index';

test('returns the engine version', () => {
  expect(getEngineVersion()).toBe(ENGINE_VERSION);
});

test('exports the residence helpers the iOS app reads from the package entry', async () => {
  const entry = await import('../src/index');
  const residence = await import('../src/residence');
  const shared = await import('../src/rules/current-law/shared');
  expect(entry.continuousRun).toBe(residence.continuousRun);
  expect(entry.countedGracePeriod).toBe(residence.countedGracePeriod);
  expect(entry.replaceSuperseded).toBe(residence.replaceSuperseded);
  expect(entry.countsForSkilledWorker).toBe(shared.countsForSkilledWorker);
});

// The iOS app bundles one country at a time from the package's per-country
// entries, so each may reach only its own modules and parameter files, which
// are named after the country, and three shared modules. A new entry is
// checked without a list here.
const { resolve } = createRequire(import.meta.url);
const { exports } = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
) as { exports: Record<string, string> };
const countries = Object.keys(exports)
  .filter((name) => name !== '.')
  .map((name) => name.slice(2));

// The files and packages an entry reaches through value imports, followed
// into the policy-data files behind a package subpath.
function reached(entry: string) {
  const src = dirname(resolve('@uk-immigration/engine'));
  const files = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string) => {
    if (files.has(file)) return;
    files.add(file);
    const code = readFileSync(file, 'utf8');
    // Side-effect imports are followed; a dynamic import fails.
    expect(code, file).not.toMatch(/\bimport\s*\(/);
    for (const [, type, , from] of code.matchAll(
      /^(?:import|export)\s+(type\s+)?(?:[^;]*?from\s+)?(['"])([^'"]+)\2;/gms,
    )) {
      if (type) continue;
      if (from.startsWith('.')) visit(join(dirname(file), `${from}.ts`));
      else {
        packages.add(from);
        visit(resolve(from));
      }
    }
  };
  visit(resolve(entry));
  return {
    files: [...files].map((file) => relative(src, file)),
    packages: [...packages],
  };
}

test.each(countries)(
  'the %s entry reaches only its own and shared modules',
  (country) => {
    const { files, packages } = reached(`@uk-immigration/engine/${country}`);
    expect(packages).toEqual([`@uk-immigration/policy-data/${country}`]);
    expect(files.filter((file) => !file.includes(country)).sort()).toEqual([
      'dates.ts',
      'pilot.ts',
      'rule.ts',
    ]);
  },
);

test('the Germany entry gives the same functions as the package entry', async () => {
  const entry = await import('../src/index');
  const germany = await import('../src/germany-index');
  expect(germany.evaluateGermanyFull).toBe(entry.evaluateGermanyFull);
  expect(germany.historicalResponsibilityApplies).toBe(
    entry.historicalResponsibilityApplies,
  );
});

test('the package entry exports the Australia entry unchanged', async () => {
  const entry: Record<string, unknown> = await import('../src/index');
  const australia: Record<string, unknown> =
    await import('../src/australia-index');
  expect(Object.keys(australia).length).toBeGreaterThan(0);
  for (const [name, value] of Object.entries(australia))
    expect(entry[name], name).toBe(value);
});
