import { createHash } from 'node:crypto';

// Task 169 corrected the policy and result citation for this specific comment.
// Preserve older assessment fingerprints by comparing with the historical label.
export function assessmentHashBeforeTask169(value: unknown) {
  const json = JSON.stringify(value, (_, entry) =>
    entry?.srcId === 'SRC-115' && entry.locator === '第69号 (p7)'
      ? { ...entry, locator: '第69号 (p8)' }
      : entry,
  );
  return createHash('sha256').update(json).digest('hex');
}
