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

// The modules and packages an entry reaches through value imports.
function reached(entry: string) {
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
  return { files: [...seen], packages: [...packages] };
}

// The iOS app bundles one country at a time from the per-country entries.
test('the Canada entry reaches only Canada and shared modules', () => {
  const { files, packages } = reached('canada-full/index.ts');
  expect(packages).toEqual(['@uk-immigration/policy-data/canada']);
  expect(
    files.filter((file) => !file.startsWith('canada-full/')).sort(),
  ).toEqual(['canada.ts', 'dates.ts', 'pilot.ts', 'rule.ts']);
});

// The files and packages an entry reaches through value imports.
function valueImports(entry: string) {
  const src = fileURLToPath(new URL('../src/', import.meta.url));
  const files = new Set<string>();
  const packages = new Set<string>();
  const visit = (file: string) => {
    if (files.has(file)) return;
    files.add(file);
    const code = readFileSync(join(src, file), 'utf8');
    // Also side-effect imports (`import './x'`), re-exports and import().
    for (const [, type, from] of code.matchAll(
      /(?:^(?:import|export)\s+(type\s+)?(?:[^;]*?\bfrom\s*)?|\bimport\(\s*)['"]([^'"]+)['"]/gms,
    )) {
      if (type) continue;
      if (from.startsWith('.'))
        visit(relative(src, join(src, dirname(file), `${from}.ts`)));
      else packages.add(from);
    }
  };
  visit(entry);
  return { files, packages };
}

test('the Ireland entry reaches only Ireland and shared modules', () => {
  const { files, packages } = valueImports('ireland-full/index.ts');
  expect([...packages]).toEqual(['@uk-immigration/policy-data/ireland']);
  expect(
    [...files].filter((file) => !file.startsWith('ireland-full/')).sort(),
  ).toEqual(['dates.ts', 'ireland.ts', 'pilot.ts', 'rule.ts']);
});

test('the Japan entry reaches only Japan and shared modules', () => {
  const { files, packages } = reached('japan-entry.ts');
  expect(packages).toEqual(['@uk-immigration/policy-data/japan']);
  expect(files.sort()).toEqual([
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

test('the Germany entry reaches only Germany and shared modules', async () => {
  const { files, packages } = reached('germany-index.ts');
  expect(packages).toEqual(['@uk-immigration/policy-data/germany']);
  expect(files.filter((file) => !file.startsWith('germany')).sort()).toEqual([
    'dates.ts',
    'pilot.ts',
    'rule.ts',
  ]);
  // The entry gives the same functions as the package entry.
  const entry = await import('../src/index');
  const germany = await import('../src/germany-index');
  expect(germany.evaluateGermanyFull).toBe(entry.evaluateGermanyFull);
  expect(germany.historicalResponsibilityApplies).toBe(
    entry.historicalResponsibilityApplies,
  );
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

test('the Australia entry reaches only Australia and shared modules', () => {
  const { files, packages } = reached('australia-index.ts');
  expect(packages).toEqual(['@uk-immigration/policy-data/australia']);
  expect(files.filter((file) => !file.startsWith('australia')).sort()).toEqual([
    'dates.ts',
    'pilot.ts',
    'rule.ts',
  ]);
});

test('the package entry exports the Australia entry unchanged', async () => {
  const entry: Record<string, unknown> = await import('../src/index');
  const australia: Record<string, unknown> =
    await import('../src/australia-index');
  expect(Object.keys(australia).length).toBeGreaterThan(0);
  for (const [name, value] of Object.entries(australia))
    expect(entry[name], name).toBe(value);
});
