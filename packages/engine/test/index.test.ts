import { readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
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

// The iOS app bundles one country at a time from the per-country entries.
test('the Canada entry reaches only Canada and shared modules', () => {
  const src = fileURLToPath(new URL('../src/', import.meta.url));
  const seen = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = readFileSync(join(src, file), 'utf8');
    for (const [, type, from] of code.matchAll(
      /^(?:import|export)\s+(type\s+)?[^;]*?from\s+'([^']+)';/gms,
    )) {
      if (type) continue;
      if (from.startsWith('.'))
        visit(relative(src, join(src, dirname(file), `${from}.ts`)));
      else packages.add(from);
    }
  };
  visit('canada-full/index.ts');
  expect([...packages]).toEqual(['@uk-immigration/policy-data/canada']);
  expect(
    [...seen].filter((file) => !file.startsWith('canada-full/')).sort(),
  ).toEqual(['canada.ts', 'dates.ts', 'pilot.ts', 'rule.ts']);
});

test('the Germany entry reaches only Germany and shared modules', async () => {
  const src = fileURLToPath(new URL('../src/', import.meta.url));
  const seen = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    const code = readFileSync(join(src, file), 'utf8');
    for (const [, type, from] of code.matchAll(
      /^(?:import|export)\s+(type\s+)?[^;]*?from\s+'([^']+)';/gms,
    )) {
      if (type) continue;
      if (from.startsWith('.'))
        visit(relative(src, join(src, dirname(file), `${from}.ts`)));
      else packages.add(from);
    }
  };
  visit('germany-index.ts');
  expect([...packages]).toEqual(['@uk-immigration/policy-data/germany']);
  expect(
    [...seen].filter((file) => !file.startsWith('germany')).sort(),
  ).toEqual(['dates.ts', 'pilot.ts', 'rule.ts']);
  // The entry gives the same functions as the package entry.
  const entry = await import('../src/index');
  const germany = await import('../src/germany-index');
  expect(germany.evaluateGermanyFull).toBe(entry.evaluateGermanyFull);
  expect(germany.historicalResponsibilityApplies).toBe(
    entry.historicalResponsibilityApplies,
  );
});
