import { readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { expect } from 'vitest';

/**
 * The files (relative to `root`) that `entry` reaches through value imports,
 * and the packages they import, which are not followed. Shared by the
 * engine's per-country entries and the web questionnaire machines.
 */
export function reached(root: string, entry: string) {
  const files = new Set<string>();
  const packages = new Set<string>();
  const visit = (path: string) => {
    const file = relative(root, path);
    if (files.has(file)) return;
    files.add(file);
    const code = readFileSync(path, 'utf8');
    // Side-effect imports are followed; a dynamic import fails.
    expect(/\bimport\s*\(/.test(code), `dynamic import in ${file}`).toBe(false);
    for (const [, type, , from] of code.matchAll(
      /^(?:import|export)\s+(type\s+)?(?:[^;]*?from\s+)?(['"])([^'"]+)\2;/gms,
    )) {
      if (type) continue;
      if (from.startsWith('.')) visit(join(dirname(path), `${from}.ts`));
      else packages.add(from);
    }
  };
  visit(resolve(root, entry));
  return { files: [...files].sort(), packages: [...packages].sort() };
}
