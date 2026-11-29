// Pre-filled GitHub issue links. Nothing is sent automatically: the reader
// reviews the issue form before submitting, and no user inputs are included.
const repo = 'https://github.com/Goldenmonstew/immigration-simulator';

export const feedbackUrl = `${repo}/issues/new?template=feedback.md`;

export const buildVersion = process.env.NEXT_PUBLIC_BUILD_SHA || 'dev';

export function issueUrl(title: string, lines: string[]): string {
  const params = new URLSearchParams({
    labels: 'feedback',
    title,
    body: [...lines, `version: ${buildVersion}`].join('\n'),
  });
  return `${repo}/issues/new?${params}`;
}

// Automatic error reports go to a small Cloudflare Worker that only writes a
// log line (kept a few days by Workers Logs). The error text itself is never
// sent, only its type, where it happened (bundle file:line:col, which with the
// version locates the bug) and React's public error code, so inputs cannot
// leave the browser. Local development (loopback, private networks, *.local,
// non-http pages) and automated browsers never report; the Worker decides
// which site origins it accepts.
const errorEndpoint =
  'https://uk-immigration-error-report.error-report.workers.dev';
const localName = /^(localhost|.+\.localhost|.+\.local)$/;

// Loopback, private (RFC 1918) and link-local IPv4 addresses.
function isLocalIPv4(address: string): boolean {
  const parts = address.split('.');
  if (parts.length !== 4 || !parts.every((part) => /^\d+$/.test(part)))
    return false;
  const [a, b] = parts.map(Number);
  return (
    a === 127 ||
    a === 10 ||
    (a === 192 && b === 168) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 169 && b === 254)
  );
}

// Loopback, unique local (fc00::/7), link-local (fe80::/10) and IPv4-mapped
// IPv6 addresses, the last judged by the IPv4 address they map to.
function isLocalIPv6(address: string): boolean {
  if (address === '::1') return true;
  const mapped = /^::ffff:(.+)$/.exec(address)?.[1];
  if (mapped) {
    if (mapped.includes('.')) return isLocalIPv4(mapped);
    const [high = 0, low = 0] = mapped
      .split(':')
      .map((part) => parseInt(part, 16));
    return isLocalIPv4([high >> 8, high & 255, low >> 8, low & 255].join('.'));
  }
  const first = parseInt(address.split(':')[0] || '0', 16);
  return (first & 0xfe00) === 0xfc00 || (first & 0xffc0) === 0xfe80;
}

function isLocalHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (host.startsWith('[')) return isLocalIPv6(host.slice(1, -1));
  return localName.test(host) || isLocalIPv4(host);
}
const sent = new Set<string>();

const knownTypes = new Set([
  'Error',
  'TypeError',
  'RangeError',
  'ReferenceError',
  'SyntaxError',
  'URIError',
  'EvalError',
  'AggregateError',
  'ChunkLoadError',
  'AbortError',
  'NotAllowedError',
  'SecurityError',
  'QuotaExceededError',
  'InvalidStateError',
]);

/** The parts of an error that are safe to send: a known type and React code. */
export function describe(error: unknown): string {
  if (!(error instanceof Error)) return typeof error;
  const name = knownTypes.has(error.name) ? error.name : 'Error';
  const code = /Minified React error #(\d+)/.exec(error.message)?.[1];
  return code ? `${name} react#${code}` : name;
}

/** Reduce a script URL with :line:col to its path and position only. */
export function codeLocation(source: string): string {
  const [, url = source, position = ''] =
    /^(.*?)((?::\d+){0,2})$/.exec(source) ?? [];
  const path = url.replace(/^[a-z]+:\/\/[^/]+/i, '').replace(/[?#].*$/, '');
  return `${path}${position}`;
}

export function reportError(kind: string, error: unknown, source = '') {
  if (
    typeof window === 'undefined' ||
    navigator.webdriver ||
    !/^https?:$/.test(location.protocol) ||
    isLocalHost(location.hostname) ||
    sent.size >= 5
  )
    return;
  const message = describe(error);
  const where = codeLocation(source);
  const key = `${kind} ${message} ${where}`;
  if (sent.has(key)) return;
  sent.add(key);
  const body = JSON.stringify({
    kind,
    page: location.pathname,
    message,
    source: where,
    version: buildVersion,
    ua: navigator.userAgent,
  });
  navigator.sendBeacon?.(
    errorEndpoint,
    new Blob([body], { type: 'text/plain' }),
  );
}
