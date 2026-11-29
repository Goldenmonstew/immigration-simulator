import { afterEach, expect, test, vi } from 'vitest';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

async function load(hostname: string, webdriver = false, protocol = 'https:') {
  const beacon = vi.fn(() => true);
  vi.stubGlobal('window', {});
  vi.stubGlobal('location', { hostname, protocol, pathname: '/uk/result' });
  vi.stubGlobal('navigator', {
    webdriver,
    userAgent: 'test',
    sendBeacon: beacon,
  });
  const report = await import('../lib/report');
  return { ...report, beacon };
}

const sentBodies = async (beacon: ReturnType<typeof vi.fn>) =>
  Promise.all(
    beacon.mock.calls.map(async (call) =>
      JSON.parse(await (call[1] as Blob).text()),
    ),
  );

test('only the error type and React code are described, never its text', async () => {
  const { describe, codeLocation } = await load('localhost');
  expect(
    describe(new TypeError('Alice Smith, alice@example.com, salary 55123')),
  ).toBe('TypeError');
  expect(
    describe(
      new Error(
        'Minified React error #418; visit https://react.dev/errors/418?x=1',
      ),
    ),
  ).toBe('Error react#418');
  expect(describe('free text from a rejection')).toBe('string');
  const custom = new Error('x');
  custom.name = 'Alice Smith';
  expect(describe(custom)).toBe('Error');
  expect(
    codeLocation('https://x.dev/a.js#s=Alice:alice@example.com:12:34'),
  ).toBe('/a.js:12:34');
  expect(describe(undefined)).toBe('undefined');
  expect(
    codeLocation(
      'https://immigration-simulator.pages.dev/_next/static/chunks/a.js?v=1#s=secret:12:34',
    ),
  ).toBe('/_next/static/chunks/a.js:12:34');
});

test('reports on the site only, without error text, deduplicated and capped at five', async () => {
  const { reportError, beacon } = await load('immigration-simulator.pages.dev');
  reportError(
    'error',
    new Error('Minified React error #418'),
    'https://x/a.js:1:1',
  );
  reportError(
    'error',
    new Error('Minified React error #423'),
    'https://x/a.js:1:1',
  );
  reportError(
    'error',
    new Error('Minified React error #423'),
    'https://x/a.js:1:1',
  );
  for (let i = 0; i < 10; i++)
    reportError('error', new TypeError('secret'), `https://x/b.js:${i}:1`);
  expect(beacon).toHaveBeenCalledTimes(5);
  const bodies = await sentBodies(beacon);
  expect(bodies.map((body) => body.message)).toEqual([
    'Error react#418',
    'Error react#423',
    'TypeError',
    'TypeError',
    'TypeError',
  ]);
  expect(JSON.stringify(bodies)).not.toContain('secret');
});

test('reports from every deployed host; the Worker decides which origins it accepts', async () => {
  for (const host of [
    'immigration-simulator.pages.dev',
    'staging.immigration-simulator.pages.dev',
    '0123abcd.immigration-simulator.pages.dev',
    'goldenmonstew.github.io',
  ]) {
    const { reportError, beacon } = await load(host);
    reportError('error', new Error('boom'));
    expect(beacon).toHaveBeenCalledTimes(1);
    vi.resetModules();
  }
});

test('public IPv4 and IPv6 hosts next to the private ranges still report', async () => {
  for (const host of [
    [172, 32, 0, 1].join('.'),
    [11, 0, 0, 1].join('.'),
    '[2606:4700::1]',
    '[fec0::1]',
    '[::ffff:808:808]',
  ]) {
    const { reportError, beacon } = await load(host);
    reportError('error', new Error('boom'));
    expect(beacon).toHaveBeenCalledTimes(1);
    vi.resetModules();
  }
});

test('never reports from local development, private networks, other protocols or automated browsers', async () => {
  for (const [host, webdriver, protocol] of [
    ['localhost', false, 'http:'],
    [[127, 0, 0, 1].join('.'), false, 'http:'],
    ['app.localhost', false, 'http:'],
    ['[::1]', false, 'http:'],
    [[10, 0, 0, 5].join('.'), false, 'http:'],
    [[192, 168, 1, 20].join('.'), false, 'http:'],
    [[172, 16, 0, 1].join('.'), false, 'http:'],
    [[172, 31, 255, 254].join('.'), false, 'http:'],
    [[169, 254, 10, 1].join('.'), false, 'http:'],
    ['laptop.local', false, 'http:'],
    ['localhost.', false, 'http:'],
    ['app.localhost.', false, 'http:'],
    ['laptop.local.', false, 'http:'],
    ['[fd00::1]', false, 'http:'],
    ['[fc12:3456::1]', false, 'http:'],
    ['[fe80::1]', false, 'http:'],
    ['[febf::1]', false, 'http:'],
    [`[::ffff:${[127, 0, 0, 1].join('.')}]`, false, 'http:'],
    ['[::ffff:7f00:1]', false, 'http:'],
    [`[::ffff:${['c0a8', '114'].join(':')}]`, false, 'http:'],
    ['', false, 'file:'],
    ['immigration-simulator.pages.dev', false, 'file:'],
    ['staging.immigration-simulator.pages.dev', true, 'https:'],
  ] as const) {
    const { reportError, beacon } = await load(host, webdriver, protocol);
    reportError('error', new Error('boom'));
    expect(beacon).not.toHaveBeenCalled();
    vi.resetModules();
  }
});

test('feedback links go to the current repository', async () => {
  const { feedbackUrl, issueUrl } = await load('localhost');
  expect(feedbackUrl).toBe(
    'https://github.com/Goldenmonstew/immigration-simulator/issues/new?template=feedback.md',
  );
  expect(issueUrl('t', [])).toMatch(
    /^https:\/\/github\.com\/Goldenmonstew\/immigration-simulator\/issues\/new\?/,
  );
});
