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

test('the New Zealand entry reaches only New Zealand and shared modules', () => {
  const src = fileURLToPath(new URL('../src/', import.meta.url));
  // The parameter file behind the policy-data subpath is followed too.
  const subpaths: Record<string, string> = {
    '@uk-immigration/policy-data/new-zealand': fileURLToPath(
      new URL(
        '../../policy-data/src/parameters/new-zealand-2026-11.ts',
        import.meta.url,
      ),
    ),
  };
  const seen = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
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
        if (subpaths[from]) visit(subpaths[from]);
      }
    }
  };
  visit(join(src, 'new-zealand-entry.ts'));
  expect([...packages]).toEqual(['@uk-immigration/policy-data/new-zealand']);
  expect([...seen].map((file) => relative(src, file)).sort()).toEqual([
    '../../policy-data/src/parameters/new-zealand-2026-11.ts',
    'dates.ts',
    'new-zealand-checks.ts',
    'new-zealand-entry.ts',
    'new-zealand-family.ts',
    'new-zealand-full.ts',
    'new-zealand-resident.ts',
    'new-zealand-skilled.ts',
    'new-zealand.ts',
    'pilot.ts',
    'rule.ts',
  ]);
});
