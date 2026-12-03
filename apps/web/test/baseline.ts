import { createHash } from 'node:crypto';
import { expect } from 'vitest';

export function fingerprint(value: unknown) {
  return createHash('sha256')
    .update(JSON.stringify(value ?? null))
    .digest('hex');
}

// Vitest also prints the country and baseline type from the test name.
export function expectBaseline(value: unknown) {
  expect(
    value,
    'Baseline changed. Review the difference and run pnpm baselines:update.',
  ).toMatchSnapshot();
}
