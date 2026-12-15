import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { expect, test } from 'vitest';
import { reached } from './import-graph';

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

test.each(countries)(
  'the %s entry reaches only its own and shared modules',
  (country) => {
    const src = dirname(resolve('@uk-immigration/engine'));
    const policyData = `@uk-immigration/policy-data/${country}`;
    const engine = reached(src, resolve(`@uk-immigration/engine/${country}`));
    const parameters = reached(src, resolve(policyData));
    expect(
      [...engine.files, ...parameters.files].filter(
        (file) => !file.includes(country),
      ),
    ).toEqual(['dates.ts', 'pilot.ts', 'rule.ts']);
    expect(engine.packages).toEqual([policyData]);
    expect(parameters.packages).toEqual([]);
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
