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
    for (const file of readdirSync(root, { encoding: 'utf8', recursive: true }))
      if (file.endsWith('.ts'))
        for (const [id] of readFileSync(new URL(file, root), 'utf8').matchAll(
          /\b(?:PD|SRC)-\d+/g,
        ))
          cited.set(id, file);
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
