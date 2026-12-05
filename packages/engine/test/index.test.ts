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
