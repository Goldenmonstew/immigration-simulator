import { runInThisContext } from 'node:vm';

/**
 * The test, failed once it has run for ten seconds: a search through the days
 * up to the year 9999 may never end, which a test cannot stop by itself.
 */
export function within10s<A extends unknown[]>(run: (...args: A) => void) {
  return (...args: A) => {
    const scope = globalThis as { timedTest?: () => void };
    scope.timedTest = () => run(...args);
    try {
      runInThisContext('timedTest()', { timeout: 10_000 });
    } finally {
      delete scope.timedTest;
    }
  };
}
