import { expect, test } from 'vitest';
import { assess, b1, ep, person } from './uk-people';

// Task 297: found in the iOS app (contracts §4).

// TIER_1 is for Tier 1 (Entrepreneur, Investor or General); Tier 1 (Graduate
// Entrepreneur) stays OTHER, so the BN(O) note names the kinds to choose
// instead (SRC-861 p54).
test('BN(O) after permission entered as Other names the kinds of Tier 1 with an option of their own', () => {
  const notes = (locale: 'zh-CN' | 'en') =>
    assess('2026-12-27', {
      timeline: person(
        [
          ep('OTHER', '2020-12-01', '2023-05-31'),
          ep('HONG_KONG_BNO', '2023-06-01', '2032-12-31'),
        ],
        b1,
      ),
      locale,
    })
      .rule('CL-HKBNO-RESIDENCE-5Y')!
      .assumptions!.join('\n');
  expect(notes('zh-CN')).toContain(
    '例如 Representative of an Overseas Business 或 Tier 1（Entrepreneur、Investor、General），SRC-861 p54；这两类有单独的选项，请改选',
  );
  expect(notes('en')).toContain(
    'for example Representative of an Overseas Business or Tier 1 (Entrepreneur, Investor or General), SRC-861 p54; both have an option of their own, so choose that instead',
  );
});
