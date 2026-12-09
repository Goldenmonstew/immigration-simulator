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
function valueImports(entry: string) {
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
  visit(entry);
  return { seen: [...seen].sort(), packages: [...packages] };
}

test('the Canada entry reaches only Canada and shared modules', () => {
  const { seen, packages } = valueImports('canada-full/index.ts');
  expect(packages).toEqual(['@uk-immigration/policy-data/canada']);
  expect(seen.filter((file) => !file.startsWith('canada-full/'))).toEqual([
    'canada.ts',
    'dates.ts',
    'pilot.ts',
    'rule.ts',
  ]);
});

test('the Japan entry reaches only Japan and shared modules', () => {
  const { seen, packages } = valueImports('japan-entry.ts');
  expect(packages).toEqual(['@uk-immigration/policy-data/japan']);
  expect(seen).toEqual([
    'dates.ts',
    'japan-entry.ts',
    'japan-full-family-stay.ts',
    'japan-full-naturalisation.ts',
    'japan-full-pr.ts',
    'japan-full-reentry.ts',
    'japan-full-revocation.ts',
    'japan-full-shared.ts',
    'japan-full-talent.ts',
    'japan-full.ts',
    'japan-trip-answers.ts',
    'japan.ts',
    'pilot.ts',
    'rule.ts',
  ]);
});
