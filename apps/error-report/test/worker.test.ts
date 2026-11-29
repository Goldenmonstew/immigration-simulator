import { afterEach, expect, test, vi } from 'vitest';
import worker from '../src/index';

const post = (
  body: BodyInit,
  origin = 'https://immigration-simulator.pages.dev',
) =>
  worker.fetch(
    new Request('https://example.test/', {
      method: 'POST',
      headers: { origin },
      body,
    }),
  );

afterEach(() => vi.restoreAllMocks());

test('accepts a report from the site and logs only known string fields', async () => {
  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  const response = await post(
    JSON.stringify({
      kind: 'error',
      message: 'boom',
      extra: 'dropped',
      page: 7,
    }),
  );
  expect(response.status).toBe(204);
  const logged = JSON.parse(log.mock.calls[0][0] as string);
  expect(logged).toMatchObject({
    event: 'client-error',
    kind: 'error',
    message: 'boom',
    page: '',
  });
  expect(logged).not.toHaveProperty('extra');
});

test('accepts every deployed origin of the site', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  for (const origin of [
    'https://immigration-simulator.pages.dev',
    'https://staging.immigration-simulator.pages.dev',
    'https://0123abcd.immigration-simulator.pages.dev',
    'https://goldenmonstew.github.io',
  ])
    expect((await post('{}', origin)).status).toBe(204);
});

test('rejects other origins, wrong methods, oversize and malformed bodies', async () => {
  vi.spyOn(console, 'log').mockImplementation(() => {});
  for (const origin of [
    'https://evil.example',
    'https://other.pages.dev',
    'https://uk-immigration-simulator.pages.dev',
    'https://evilimmigration-simulator.pages.dev',
    'https://immigration-simulator.pages.dev.evil.example',
    'https://feature.immigration-simulator.pages.dev',
    'http://immigration-simulator.pages.dev',
    'https://other.github.io',
    'https://goldenmonstew.github.io.evil.example',
  ])
    expect((await post('{}', origin)).status).toBe(403);
  const get = await worker.fetch(
    new Request('https://example.test/', {
      headers: { origin: 'https://immigration-simulator.pages.dev' },
    }),
  );
  expect(get.status).toBe(405);
  expect((await post('x'.repeat(5000))).status).toBe(413);
  for (const body of [
    'null',
    '[1]',
    '"text"',
    'not json',
    '{"message":{"toString":null}}',
  ]) {
    const status = (await post(body)).status;
    expect([204, 400]).toContain(status);
    if (body !== '{"message":{"toString":null}}') expect(status).toBe(400);
  }
});
