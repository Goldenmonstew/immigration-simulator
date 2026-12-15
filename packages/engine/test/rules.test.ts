import { readdirSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { RULES } from '../src/rules';

const pendingDetails = readFileSync(
  new URL('../../../docs/pending-details.md', import.meta.url),
  'utf8',
);

test.each(
  Object.values(RULES)
    .flat()
    .map((rule) => [rule.meta.id, rule]),
)('%s has sources and registered pending details', (_, rule) => {
  expect(rule.meta.sources.length).toBeGreaterThanOrEqual(1);
  for (const id of rule.meta.pendingDetails) {
    expect(pendingDetails).toContain(`| ${id} |`);
  }
});

// AGENTS.md: every country's engine and parameters cite only sources in the
// primary register of docs/SOURCES.md and details in docs/pending-details.md.
test('every PD and SRC id in the engine and policy data source is registered', () => {
  const sources = readFileSync(
    new URL('../../../docs/SOURCES.md', import.meta.url),
    'utf8',
  )
    .split('## 一级来源')[1]
    .split('\n## ')[0];
  const cited = new Map<string, string>();
  for (const dir of ['../src/', '../../policy-data/src/']) {
    const root = new URL(dir, import.meta.url);
    const files = readdirSync(root, { encoding: 'utf8', recursive: true });
    for (const file of files.filter((name) => name.endsWith('.ts'))) {
      const code = readFileSync(new URL(file, root), 'utf8');
      for (const [id] of code.matchAll(/\b(?:PD|SRC)-\d+/g))
        cited.set(id, file);
      // Germany gives the number alone: src(416, …), src(x ? 101 : 100, …).
      for (const [source] of code.matchAll(/\bsrc\([^,'"`]+,/g))
        for (const [number] of source.matchAll(/\d+/g))
          cited.set(`SRC-${number}`, file);
    }
  }
  const unregistered = [...cited]
    .filter(
      ([id]) =>
        !(id.startsWith('PD-') ? pendingDetails : sources).includes(
          `\n| ${id} |`,
        ),
    )
    .map(([id, file]) => `${id} in ${file}`);
  expect(cited.size).toBeGreaterThan(0);
  expect(unregistered).toEqual([]);
});
