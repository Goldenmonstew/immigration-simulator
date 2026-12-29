/* global Response */

// Synthetic samples only: official page content stays in the private
// snapshot repository.

import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { expect, test, vi } from 'vitest';
import {
  attributes,
  blockedResponse,
  checkAll,
  checkEntry,
  compare,
  fetchFailure,
  failureReason,
  movedTo,
  normalizedHtml,
  parseRegister,
  parseVersions,
  report,
  sha256,
} from '../scripts/check-sources.mjs';

// checkAll spaces out law version rows; no need to wait here.
vi.mock('node:timers/promises', () => ({ setTimeout: async () => {} }));

const page = (main, extra = '') =>
  `<html><head><title>t</title><script nonce="${extra}">var a=1</script></head><body><header>Site</header><main class="m-${extra}">${main}</main></body></html>`;

function entry(snapshot, local, url = 'https://example.gov/page') {
  return { id: 'SRC-900', snapshot, url, expected: sha256(local) };
}

test('HTML: attributes, scripts, styles and comments are markup-only', () => {
  const before = page('<p data-token="aaa">Fee is <b>£100</b></p>', 'n1');
  const after = page(
    '<!-- build 2 --><style>p{}</style><p data-token="bbb">Fee is <b>£100</b></p><script>track()</script>',
    'n2',
  );
  const local = Buffer.from(before);
  expect(
    compare(entry('policy-sources/a.html', local), local, Buffer.from(after)),
  ).toMatchObject({ status: 'markup-only', detail: '正文一致、标记变化' });
});

test('HTML: changed visible text is still a change', () => {
  const local = Buffer.from(page('<p>Fee is £100</p>'));
  const remote = Buffer.from(page('<p>Fee is £120</p>'));
  expect(
    compare(entry('policy-sources/a.html', local), local, remote).status,
  ).toBe('changed');
});

test('HTML: zero-width characters are not text; every text node counts, also without <body>', () => {
  const doc = (inner) => `<html><body>${inner}</body></html>`;
  expect(normalizedHtml(doc('<main><p>Rule\u200b text</p></main>'))).toBe(
    normalizedHtml(doc('<main><p>Rule text</p></main>')),
  );
  expect(normalizedHtml(doc('<nav>Home / Visas</nav><p>Rule</p>'))).not.toBe(
    normalizedHtml(doc('<nav>Home</nav><p>Rule</p>')),
  );
  const bodyless = (text) =>
    `<html><head><title>t</title></head><p>${text}</p></html>`;
  expect(normalizedHtml(bodyless('a'))).not.toBe(normalizedHtml(bodyless('b')));
});

test('responses that are not the document are fetch failures', () => {
  const html = Buffer.from(page('<p>Rule</p>'));
  expect(
    blockedResponse('policy-sources/a.pdf', Buffer.from('%PDF-1.7'), html),
  ).toBe('响应不是 PDF（未跳转，可能被拦截或地址已改作网页）');
  expect(
    blockedResponse(
      'policy-sources/a.pdf',
      Buffer.from('%PDF-1.7'),
      Buffer.from('%PDF-1.7 b'),
    ),
  ).toBeUndefined();
  const challenge = Buffer.from(
    '<html><head><script src="/_Incapsula_Resource?x=1"></script></head><body></body></html>',
  );
  expect(blockedResponse('policy-sources/a.html', html, challenge)).toBe(
    '人机验证页',
  );
  expect(blockedResponse('policy-sources/a.html', html, html)).toBeUndefined();
});

test('redirects are reported only when they leave the requested page', () => {
  expect(movedTo('https://a.gov/x', 'https://a.gov/x/')).toBeUndefined();
  expect(movedTo('http://a.gov/x', 'https://a.gov/x')).toBeUndefined();
  expect(movedTo('https://a.gov/x', 'https://b.gov/landing')).toBe(
    'https://b.gov/landing',
  );
});

test('PDF and other binary snapshots compare raw bytes only', () => {
  const local = Buffer.from('%PDF-1.7 a');
  const e = entry('policy-sources/a.pdf', local, 'https://example.gov/a.pdf');
  expect(compare(e, local, local).status).toBe('unchanged');
  expect(compare(e, local, Buffer.from('%PDF-1.7 b')).status).toBe('changed');
});

const register = (status, notes = '') => `
## 一级来源

| ID | 等级 | 标题 | URL | 发布日 | 抓取日 | 本地快照 | 状态 |
|---|---|---|---|---|---|---|---|
| SRC-900 | GUIDANCE | t | https://example.gov/a ；https://example.gov/b.pdf | — | 2026-11-29 | \`policy-sources/a.html\`（sha256 \`${'a'.repeat(64)}\`）；\`policy-sources/b.pdf\`（sha256 \`${'b'.repeat(64)}\`） | ${status} |

## 登记备注

### SRC-900 t

${notes}
`;

test('register: URLs come from the notes mapping first, then by position', () => {
  const entries = parseRegister(
    register(
      'archived',
      '- `policy-sources/a.html` → <https://example.gov/other>，pp2–5。',
    ),
  );
  expect(entries.map((e) => [e.snapshot, e.url, e.dynamic])).toEqual([
    ['policy-sources/a.html', 'https://example.gov/other', undefined],
    ['policy-sources/b.pdf', 'https://example.gov/b.pdf', undefined],
  ]);
});

test('register: dynamic（…） marks the whole row, or only the snapshots it names', () => {
  expect(
    parseRegister(register('archived；dynamic（每次重新生成）')).map(
      (e) => e.dynamic,
    ),
  ).toEqual(['每次重新生成', '每次重新生成']);
  expect(
    parseRegister(
      register(
        'archived；dynamic（`policy-sources/b.pdf`：只能在浏览器里访问）',
      ),
    ).map((e) => e.dynamic),
  ).toEqual([undefined, '只能在浏览器里访问']);
});

// Reads the register only: CI has no snapshots, and the weekly check that
// compares them reports a bad row only when it next runs online. Two sources
// may share a snapshot.
test('register: every snapshot in docs/SOURCES.md has a SHA-256 and an https address', () => {
  const entries = parseRegister(
    readFileSync(new URL('../../../docs/SOURCES.md', import.meta.url), 'utf8'),
  );
  expect(entries.length).toBeGreaterThan(0);
  expect(
    entries.filter(
      ({ expected, url }) =>
        !/^[0-9a-f]{64}$/.test(expected) || !url?.startsWith('https://'),
    ),
  ).toEqual([]);
});

test('fetch failures are reduced to a short reason', () => {
  expect(failureReason(new Error('HTTP 404 Not Found'))).toBe('HTTP 404');
  const timeout = new Error('fetch failed', {
    cause: Object.assign(new Error('Connect Timeout Error'), {
      code: 'UND_ERR_CONNECT_TIMEOUT',
    }),
  });
  expect(failureReason(timeout)).toBe('connect timeout');
  const tls = new Error('fetch failed', {
    cause: Object.assign(new Error('unable to verify the first certificate'), {
      code: 'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
    }),
  });
  expect(failureReason(tls)).toBe('TLS (UNABLE_TO_VERIFY_LEAF_SIGNATURE)');
});

const e = (id, host) => ({
  id,
  snapshot: `policy-sources/${id}.html`,
  url: `https://${host}/${id}`,
});

test('report: fetch failures warn, grouped by host, and do not fail the run', () => {
  const entries = [
    e('SRC-1', 'a.gov'),
    e('SRC-2', 'a.gov'),
    e('SRC-3', 'b.gov'),
  ];
  const { text, exitCode } = report(entries, [
    { status: 'failed', detail: 'HTTP 403' },
    { status: 'failed', detail: 'HTTP 403' },
    { status: 'unchanged', detail: '' },
  ]);
  expect(exitCode).toBe(0);
  expect(text).toContain('- a.gov — HTTP 403：2/2 项（SRC-1、SRC-2）');
  expect(text).toContain(
    'Summary: 1 unchanged / 0 changed / 0 new law version / 0 markup-only (warning) / 0 register mismatch / 2 fetch failed (warning; 0 retired address) / 0 dynamic',
  );
});

test('report: content changes and register mismatches fail the run', () => {
  const entries = [e('SRC-1', 'a.gov'), e('SRC-2', 'b.gov')];
  expect(
    report(entries, [
      { status: 'changed', detail: '正文变' },
      { status: 'unchanged', detail: '' },
    ]).exitCode,
  ).toBe(1);
  expect(
    report(entries, [
      { status: 'register', detail: '快照文件不存在' },
      { status: 'dynamic', detail: '动态列表' },
    ]).exitCode,
  ).toBe(1);
});

test('report: no successful fetch at all (offline) fails the run', () => {
  const entries = [e('SRC-1', 'a.gov'), e('SRC-2', 'b.gov')];
  const { text, exitCode } = report(entries, [
    { status: 'failed', detail: 'DNS' },
    { status: 'dynamic', detail: '动态列表' },
  ]);
  expect(exitCode).toBe(1);
  expect(text).toContain('没有任何来源完成联网比较');
});

// review120-1: counterexamples where the normalisation hid an official change.

const changedStatus = (snapshot, before, after, url, contentType) => {
  const local = Buffer.from(before);
  return compare(
    entry(snapshot, local, url),
    local,
    Buffer.from(after),
    contentType,
  ).status;
};

test('review120-1 #1: a Shift_JIS page is decoded by its declared charset', () => {
  // 一日 / 二日 in Shift_JIS; 日 = 0x93fa, 一 = 0x88ea, 二 = 0x93f1.
  const sjis = (first) =>
    Buffer.concat([
      Buffer.from(
        '<html><head><meta charset="Shift_JIS"><title>t</title></head><body><p>',
      ),
      Buffer.from(first),
      Buffer.from([0x93, 0xfa]),
      Buffer.from('</p></body></html>'),
    ]);
  const local = sjis([0x88, 0xea]);
  const remote = sjis([0x93, 0xf1]);
  expect(
    compare(entry('policy-sources/a.html', local), local, remote).status,
  ).toBe('changed');
  // Decoded by the HTTP header when the page itself declares nothing.
  const bare = (first) =>
    Buffer.concat([
      Buffer.from('<html><body><p>'),
      Buffer.from(first),
      Buffer.from([0x93, 0xfa]),
      Buffer.from('</p></body></html>'),
    ]);
  expect(
    changedStatus(
      'policy-sources/a.html',
      bare([0x88, 0xea]),
      bare([0x93, 0xf1]),
      undefined,
      'text/html; charset=Shift_JIS',
    ),
  ).toBe('changed');
  // Same text, different markup: markup-only once decoded.
  const tagged = (attr) =>
    Buffer.concat([
      Buffer.from(
        `<html><head><meta charset="Shift_JIS"></head><body><p class="${attr}">`,
      ),
      Buffer.from([0x88, 0xea, 0x93, 0xfa]),
      Buffer.from('</p></body></html>'),
    ]);
  const l2 = tagged('a');
  expect(
    compare(entry('policy-sources/a.html', l2), l2, tagged('b')).status,
  ).toBe('markup-only');
});

test('review120-1 #1: undeclared bytes that are not valid UTF-8 fall back to a byte comparison', () => {
  const bytes = (b) =>
    Buffer.concat([
      Buffer.from('<html><body><p>'),
      Buffer.from([0x88, b, 0x93, 0xfa]),
      Buffer.from('</p></body></html>'),
    ]);
  const local = bytes(0xea);
  expect(
    compare(entry('policy-sources/a.html', local), local, bytes(0xeb)).status,
  ).toBe('changed');
});

test('review120-1 #2: rendered-at rules apply only on their own site and wording', () => {
  const p = (text) => page(`<p>${text}</p>`);
  const cases = [
    // A Spanish application deadline is content, on any site.
    [
      'https://www.example.gob.es/plazo',
      'Plazo: hasta el lunes, 30 noviembre 2026 14:00',
      'Plazo: hasta el martes, 1 diciembre 2026 14:00',
    ],
    [
      'https://sede.mjusticia.gob.es/x',
      'Plazo: hasta el lunes, 30 noviembre 2026 14:00',
      'Plazo: hasta el martes, 1 diciembre 2026 14:00',
    ],
    // "current to" in a licence validity is content.
    [
      'https://www.example.ca/licence',
      'The licence is current to 2026-12-31.',
      'The licence is current to 2027-06-30.',
    ],
    [
      'https://laws-lois.justice.gc.ca/eng/x',
      'The licence is current to 2026-12-31.',
      'The licence is current to 2027-06-30.',
    ],
    // A Public Law cited in the text is content.
    [
      'https://uscode.house.gov/x',
      'as amended by laws in effect through Public Law 119-142 (November 10, 2026)',
      'as amended by laws in effect through Public Law 119-149 (November 23, 2026)',
    ],
    [
      'https://www.example.gov/x',
      'The United States Code Online is current through Public Law 119-142 (November 10, 2026).',
      'The United States Code Online is current through Public Law 119-149 (November 23, 2026).',
    ],
    // The BAMF test-evaluation progress is information applicants use.
    [
      'https://www.bamf.de/x',
      'Aktuell wertet das Bundesamt Tests bis Prüfungsdatum 10.09.2026 aus.',
      'Aktuell wertet das Bundesamt Tests bis Prüfungsdatum 18.09.2026 aus.',
    ],
  ];
  for (const [url, before, after] of cases) {
    expect(
      changedStatus('policy-sources/a.html', p(before), p(after), url),
      `${url}: ${before}`,
    ).toBe('changed');
  }
});

test('review120-1 #3 (as of review120-3): list numbering and document link targets are markup-only; SVG text is text', () => {
  const cases = [
    [
      '<ol start="1"><li>Passport</li></ol>',
      '<ol start="2"><li>Passport</li></ol>',
    ],
    [
      '<ol><li value="3">Passport</li></ol>',
      '<ol><li value="4">Passport</li></ol>',
    ],
    [
      '<p><a href="/docs/guidance-v1.pdf">Guidance</a></p>',
      '<p><a href="/docs/guidance-v2.pdf">Guidance</a></p>',
    ],
  ];
  for (const [before, after] of cases) {
    expect(
      changedStatus('policy-sources/a.html', page(before), page(after)),
      before,
    ).toBe('markup-only');
  }
  // Decorative icons and ordinary page links: markup-only too.
  expect(
    changedStatus(
      'policy-sources/a.html',
      page(
        '<p><svg aria-hidden="true"><path d="M0 0"/></svg><a href="/x?s=1">Home</a> Fee</p>',
      ),
      page(
        '<p><svg aria-hidden="true"><path d="M1 1"/></svg><a href="/x?s=2">Home</a> Fee</p>',
      ),
    ),
  ).toBe('markup-only');
});

test('review120-1 #4: help text about challenge pages is not a challenge page', () => {
  const help = (fee) =>
    Buffer.from(
      page(
        `<p>If you see "Just a moment..." or "Verifying your browser before proceeding", wait. Fee ${fee}</p>`,
      ),
    );
  const local = help('£100');
  expect(blockedResponse('policy-sources/a.html', local, help('£120'))).toBe(
    undefined,
  );
  expect(
    compare(entry('policy-sources/a.html', local), local, help('£120')).status,
  ).toBe('changed');
  // A real page that loads an Incapsula script is not a challenge either.
  const real = Buffer.from(
    page(
      '<p>Fee £120</p><script src="/_Incapsula_Resource?SWJIYLWA=1"></script>',
    ),
  );
  expect(blockedResponse('policy-sources/a.html', local, real)).toBe(undefined);
  // Interstitials: by title, or a challenge iframe/script with no text.
  const interstitials = [
    '<html><head><title>Just a moment...</title></head><body><p>Checking</p></body></html>',
    '<html><head><title>Radware Page</title></head><body></body></html>',
    '<html><body><iframe id="main-iframe" src="/_Incapsula_Resource?x=1">Request unsuccessful. Incapsula incident ID: 1-2</iframe></body></html>',
    '<html><head><script src="/_Incapsula_Resource?SWJIYLWA=1"></script></head><body></body></html>',
  ];
  for (const html of interstitials) {
    expect(
      blockedResponse('policy-sources/a.html', local, Buffer.from(html)),
      html,
    ).toBe('人机验证页');
  }
});

test('review120-1 #5: a run with no online comparison at all fails, whatever the reason', () => {
  expect(report([], []).exitCode).toBe(1);
  const entries = [e('SRC-1', 'a.gov')];
  const allDynamic = report(entries, [{ status: 'dynamic', detail: '动态' }]);
  expect(allDynamic.exitCode).toBe(1);
  expect(allDynamic.text).toContain('没有任何来源完成联网比较');
});

test('review120-1 risk 1: retired addresses get their own warning group with the redirect target', () => {
  const entries = [
    e('SRC-1', 'a.gov'),
    e('SRC-2', 'a.gov'),
    e('SRC-3', 'b.gov'),
    e('SRC-4', 'c.gov'),
  ];
  const { text, exitCode } = report(entries, [
    { status: 'failed', detail: 'HTTP 404', retired: true },
    { status: 'unchanged', detail: '' },
    {
      status: 'failed',
      detail: '响应不是 PDF（跳转到 https://b.gov/error）',
      retired: true,
    },
    { status: 'failed', detail: 'connect timeout' },
  ]);
  expect(exitCode).toBe(0);
  const retired = text.indexOf('## 地址失效');
  const other = text.indexOf('## 抓取失败');
  expect(retired).toBeGreaterThan(-1);
  expect(other).toBeGreaterThan(retired);
  expect(text.slice(retired, other)).toContain('a.gov — HTTP 404');
  expect(text.slice(retired, other)).toContain('跳转到 https://b.gov/error');
  expect(text.slice(other)).toContain('c.gov — connect timeout');
});

test('review120-1 risk 1: a PDF address that returns HTML names where it went', () => {
  expect(
    blockedResponse(
      'policy-sources/a.pdf',
      Buffer.from('%PDF-1.7'),
      Buffer.from(page('<p>Error</p>')),
      'https://b.gov/error',
    ),
  ).toBe('响应不是 PDF（跳转到 https://b.gov/error）');
});

// review120-2: three results. Text changes are `changed`; markup-only changes
// are `markup-only`; neither may come out as `unchanged`.

const status = (before, after, url = 'https://example.gov/page', ct) =>
  changedStatus('policy-sources/a.html', before, after, url, ct);
const doc = (body, head = '') =>
  `<html><head><title>t</title>${head}</head><body>${body}</body></html>`;

test('review120-2: visible text outside <main> and inside <article><footer> counts', () => {
  const shell = (title) =>
    doc(
      `<header><a href="/">Site</a></header><nav>Home</nav><h1>${title}</h1><main><p>Rule</p></main><footer>© Site</footer>`,
    );
  expect(status(shell('Stamp 4'), shell('Stamp 5'))).toBe('changed');
  const article = (date) =>
    doc(
      `<main><article><p>Rule</p><footer>Effective ${date}</footer></article></main>`,
    );
  expect(status(article('1 May 2026'), article('1 June 2026'))).toBe('changed');
  const header = (title) =>
    doc(`<main><header><h1>${title}</h1></header><p>Rule</p></main>`);
  expect(status(header('Stamp 4'), header('Stamp 5'))).toBe('changed');
  // Site shell text is text too (review120-3).
  const site = (menu) =>
    doc(
      `<header>${menu}</header><main><p>Rule</p></main><footer>${menu}</footer>`,
    );
  expect(status(site('Menu A'), site('Menu B'))).toBe('changed');
});

test('review120-2/3: structure, attributes and anchors are markup-only, never unchanged', () => {
  const cases = [
    [
      '<ol start="1"><li>Passport</li></ol>',
      '<ol start="2"><li>Passport</li></ol>',
    ],
    ['<ol><li>Passport</li></ol>', '<ul><li>Passport</li></ul>'],
    [
      '<ol><li value="3">Passport</li></ol>',
      '<ol><li value="4">Passport</li></ol>',
    ],
    [
      '<table><tr><td colspan="2">Fee</td></tr></table>',
      '<table><tr><td colspan="3">Fee</td></tr></table>',
    ],
    [
      '<p><a href="/docs/guidance-v1.pdf">Guidance</a></p>',
      '<p><a href="/docs/guidance-v2.pdf">Guidance</a></p>',
    ],
    [
      '<p><a href="/f/i-485.pdf#page=7">Form</a></p>',
      '<p><a href="/f/i-485.pdf#page=8">Form</a></p>',
    ],
    ['<p data-token="a">Rule</p>', '<p data-token="b">Rule</p>'],
    ['<p>Rule</p><script>a()</script>', '<p>Rule</p><script>b()</script>'],
  ];
  for (const [before, after] of cases) {
    expect(status(page(before), page(after)), before).toBe('markup-only');
  }
});

test('review120-3: only line endings differ → markup-only', () => {
  expect(status('<p>a</p>\r\n<p>b</p>\r\n', '<p>a</p>\n<p>b</p>\n')).toBe(
    'markup-only',
  );
  // Only identical bytes are unchanged.
  expect(status('<p>a</p>\n', '<p>a</p>\n')).toBe('unchanged');
});

test('review120-2: rendered-at rules only remove their own element', () => {
  const sameSiteBody = [
    // Body text on the same sites keeps its dates and law numbers.
    [
      'https://www.bamf.de/x',
      '<p>Termin der Prüfung, Datum: 01.12.2026</p>',
      '<p>Termin der Prüfung, Datum: 08.12.2026</p>',
    ],
    [
      'https://uscode.house.gov/x',
      '<p>as amended by Public Law 119-142 (November 10, 2026)</p>',
      '<p>as amended by Public Law 119-149 (November 23, 2026)</p>',
    ],
    [
      'https://uscode.house.gov/x',
      '<p>The United States Code Online is current through Public Law 119-142 (November 10, 2026).</p>',
      '<p>The United States Code Online is current through Public Law 119-149 (November 23, 2026).</p>',
    ],
    [
      'https://sede.mjusticia.gob.es/x',
      '<p>Plazo: <span id="date">30 noviembre 2026</span></p>',
      '<p>Plazo: <span id="date">1 diciembre 2026</span></p>',
    ],
    [
      'https://laws-lois.justice.gc.ca/x',
      '<p>Licence current to 2026-12-31 and last amended on 2025-01-01</p>',
      '<p>Licence current to 2027-06-30 and last amended on 2025-01-01</p>',
    ],
    [
      'https://www.jpn.gov.my/x',
      '<p>Visitors Today : 3 applications</p>',
      '<p>Visitors Today : 4 applications</p>',
    ],
    [
      'https://www.canada.ca/x',
      '<p>Page details 2025-11-26</p>',
      '<p>Page details 2026-11-26</p>',
    ],
    [
      'https://justica.gov.pt/x',
      '<p>Atualizado em 09.10.2026</p>',
      '<p>Atualizado em 23.11.2026</p>',
    ],
  ];
  for (const [url, before, after] of sameSiteBody) {
    expect(status(page(before), page(after), url), `${url} ${before}`).toBe(
      'changed',
    );
  }
  // The confirmed elements: the change is reported as markup-only.
  const elements = [
    [
      'https://www.legislation.gov.uk/x',
      (d) =>
        `<div id="statusWarning"><p class="intro">Section 3C is up to date with all changes known to be in force on or before ${d}. There are changes that may be brought into force at a future date.</p></div><p>Rule</p>`,
      ['18 November 2026', '29 November 2026'],
    ],
    [
      'https://uscode.house.gov/x',
      (d) =>
        `<div id="notice-banner">Notice. <br>The United States Code Online is current through Public Law ${d}.</div><span class="lawsInEffect">Text contains those laws in effect through Public Law ${d}.</span><p>Rule</p>`,
      ['119-142 (November 10, 2026)', '119-149 (November 23, 2026)'],
    ],
    [
      'https://laws-lois.justice.gc.ca/x',
      (d) =>
        `<span class="fileSize">[${d === '2026-10-29' ? 710 : 699} KB]</span><p id="assentedDate">Act current to ${d} and last amended on 2025-12-15.</p><dl id="wb-dtmd"><dt>Date modified: </dt><dd>${d}</dd></dl><p>Rule</p>`,
      ['2026-10-29', '2026-11-12'],
    ],
    [
      'https://www.canada.ca/x',
      (d) =>
        `<p>Rule</p><section class="pagedetails"><h2>Page details</h2><gcds-date-modified> ${d} </gcds-date-modified></section>`,
      ['2025-11-26', '2026-11-26'],
    ],
    [
      'https://www.bamf.de/x',
      (d) =>
        `<h1><span>Einbürgerung</span><span class="c-meta"><span class="aural">Datum: </span><span class="c-meta__item">${d}</span></span></h1><p>Rule</p>`,
      ['16.11.2026', '23.11.2026'],
    ],
    [
      'https://justica.gov.pt/x',
      (d) =>
        `<p class="mt-3 Hero_LastModifiedOnDate"> Atualizado em ${d} </p><p>Rule</p>`,
      ['09.10.2026', '23.11.2026'],
    ],
    [
      'https://sede.mjusticia.gob.es/x',
      (d) =>
        `<div class="date-hour"><span id="date">${d}</span><span id="hour">03:50</span></div><p>Rule</p>`,
      ['sábado, 28 noviembre 2026', 'domingo, 29 noviembre 2026'],
    ],
    [
      'https://www.mm2h.gov.my/x',
      (d) =>
        `<p>Rule</p><div class="details mt-1"><p>Email us</p></div><div class="details"><p class="mb-1">Today Visitors : <span>${d}</span></p></div>`,
      ['798', '1,591'],
    ],
    [
      'https://www.imi.gov.my/x',
      (d) => `<p class='sfcd-date'>${d}</p><p>Rule</p>`,
      [
        'Tuesday : November 24, 2026 - 3.28 pm',
        'Saturday : November 28, 2026 - 3.32 pm',
      ],
    ],
    [
      'https://www.jpn.gov.my/x',
      (d) =>
        `<p>Rule</p><div class="jpn-visitor-stats"><span>Visitors Today :</span><strong>${d}</strong></div><p>© 2026 JPN Malaysia.<span class="jpn-last-updated">Last updated: ${d === '1,928' ? '24 November 2026' : '27 November 2026'}</span></p>`,
      ['1,928', '2,948'],
    ],
  ];
  for (const [url, html, [a, b]] of elements) {
    expect(status(page(html(a)), page(html(b)), url), url).toBe('markup-only');
    expect(
      status(page(html(a)), page(html(b)), 'https://example.gov/x'),
      `other site ${url}`,
    ).toBe('changed');
  }
});

test('review120-2: each side is decoded with its own declared encoding', () => {
  const local = Buffer.concat([
    Buffer.from('<html><head><meta charset="ISO-8859-15"></head><body><p>'),
    Buffer.from([0xa4]),
    Buffer.from('100</p></body></html>'),
  ]);
  const remote = Buffer.concat([
    Buffer.from('<html><head><meta charset="ISO-8859-15"></head><body><p>'),
    Buffer.from([0xa4]),
    Buffer.from('100 </p></body></html>'),
  ]);
  // The new response says windows-1252 (¤100); the snapshot meant €100.
  expect(
    compare(
      entry('policy-sources/a.html', local),
      local,
      remote,
      'text/html; charset=windows-1252',
    ).status,
  ).toBe('changed');
  // An unknown declared encoding on either side: compare bytes.
  const odd = Buffer.from(
    '<html><head><meta charset="x-unknown"></head><body><p>a</p></body></html>',
  );
  expect(
    compare(
      entry('policy-sources/a.html', odd),
      odd,
      Buffer.from(page('<p>a</p>')),
    ).status,
  ).toBe('changed');
});

test('review120-2: a real page mentioning an Incapsula incident ID is not a challenge', () => {
  const real = (fee) =>
    Buffer.from(
      page(
        `<p>If blocked, quote your Incapsula incident ID. Fee ${fee}</p><script src="/_Incapsula_Resource?SWJIYLWA=1"></script>`,
      ),
    );
  const local = Buffer.from(
    page('<p>If blocked, quote your Incapsula incident ID. Fee £100</p>'),
  );
  expect(blockedResponse('policy-sources/a.html', local, real('£120'))).toBe(
    undefined,
  );
  expect(
    compare(entry('policy-sources/a.html', local), local, real('£120')).status,
  ).toBe('changed');
});

test('review120-2: only a leading %PDF- marks a PDF', () => {
  const error = Buffer.from(
    '<html><body><p>Error: expected %PDF-1.7 document</p></body></html>',
  );
  expect(
    blockedResponse('policy-sources/a.pdf', Buffer.from('%PDF-1.7'), error),
  ).toMatch(/^响应不是 PDF/);
});

test('review120-2: a redirect that ends in 404 keeps the final URL', () => {
  const error = Object.assign(new Error('HTTP 404 Not Found'), {
    finalUrl: 'https://a.gov/gone',
  });
  expect(fetchFailure(error, 'https://a.gov/doc')).toEqual({
    status: 'failed',
    detail: 'HTTP 404（跳转到 https://a.gov/gone）',
    retired: true,
  });
  expect(fetchFailure(new Error('HTTP 410 Gone'), 'https://a.gov/doc')).toEqual(
    { status: 'failed', detail: 'HTTP 410', retired: true },
  );
});

test('review120-2: a register without SRC rows gives the zero-comparison notice', () => {
  expect(parseRegister('')).toEqual([]);
  expect(parseRegister('## 一级来源\n\n| ID |\n|---|\n')).toEqual([]);
  expect(report(parseRegister(''), []).text).toContain(
    '没有任何来源完成联网比较',
  );
});

test('review120-2: markup-only is a warning, one line per site, details on request', () => {
  const entries = [
    e('SRC-1', 'a.gov'),
    e('SRC-2', 'a.gov'),
    e('SRC-3', 'b.gov'),
  ];
  const results = [
    { status: 'markup-only', detail: '正文一致、标记变化' },
    { status: 'markup-only', detail: '正文一致、标记变化' },
    { status: 'unchanged', detail: '' },
  ];
  const { text, exitCode } = report(entries, results);
  expect(exitCode).toBe(0);
  expect(text).toContain('- a.gov：2 个快照（SRC-1、SRC-2）');
  expect(text).not.toContain('SRC-1 policy-sources/SRC-1.html');
  expect(text).toContain(
    'Summary: 1 unchanged / 0 changed / 0 new law version / 2 markup-only (warning) / 0 register mismatch / 0 fetch failed (warning; 0 retired address) / 0 dynamic',
  );
  expect(report(entries, results, { markupDetails: true }).text).toContain(
    '  - SRC-1 policy-sources/SRC-1.html',
  );
});

// review120-3: the text layer is strict. Text changes anywhere in the
// document are `changed`; only exactly identical bytes are `unchanged`.

test('review120-3: a UTF-16LE page with a BOM is compared by its text, not by bytes rewritten as line ends', () => {
  const utf16 = (text) =>
    Buffer.from(`\ufeff<html><body><p>${text}</p></body></html>`, 'utf16le');
  // č is U+010D (0d 01), Ċ is U+010A (0a 01).
  expect(status(utf16('č'), utf16('Ċ'))).toBe('changed');
});

test('review120-3: a title in a top-level <header> and text after an inner </body> count', () => {
  const header = (title) =>
    doc(
      `<header><nav>Menu</nav><h1 id="page-title">${title}</h1></header><main><p>Rule</p></main>`,
    );
  expect(status(header('Stamp 4'), header('Stamp 5'))).toBe('changed');
  const inner = (text) =>
    doc(
      `<main><p>Rule</p><div class="contact"><body><p>Call us</p></body><p>${text}</p></div></main>`,
    );
  expect(status(inner('Open 9 to 5'), inner('Open 9 to 4'))).toBe('changed');
});

test('review120-3: text moving between cells of a table without end tags counts', () => {
  // "2004." moves from the end of row 3 to the start of row 4: the joined
  // text is the same, the cells are not.
  const table = (third, fourth) =>
    page(`<table><tr><td>€10<td>${third}<tr><td>${fourth}<td>€20</table>`);
  expect(
    status(
      table('3. Regulations 2004.', '4. Fee'),
      table('3. Regulations', '2004. 4. Fee'),
    ),
  ).toBe('changed');
});

test('review120-3: a registered element only blanks its dynamic part', () => {
  const bamf = (date, topic) =>
    page(
      `<h1><span>Einbürgerung</span><span class="c-meta"><span class="aural">Datum: </span><span class="c-meta__item">${date}</span><span class="aural">Format: </span><span class="c-meta__item">Artikel</span><span class="aural">Thema: </span><span class="c-meta__item">${topic}</span></span></h1>`,
    );
  const bamfUrl = 'https://www.bamf.de/x';
  expect(
    status(
      bamf('16.11.2026', 'Integration'),
      bamf('16.11.2026', 'Staatsangehörigkeit'),
      bamfUrl,
    ),
  ).toBe('changed');
  expect(
    status(
      bamf('16.11.2026', 'Integration'),
      bamf('23.11.2026', 'Integration'),
      bamfUrl,
    ),
  ).toBe('markup-only');
  const lawsUrl = 'https://laws-lois.justice.gc.ca/eng/acts/x';
  const assented = (current, amended) =>
    page(
      `<p id='assentedDate'>Act current to ${current} and <a href='index.html#hist'>last amended</a> on ${amended}.</p><p>Rule</p>`,
    );
  expect(
    status(
      assented('2026-10-29', '2025-12-15'),
      assented('2026-11-12', '2025-12-15'),
      lawsUrl,
    ),
  ).toBe('markup-only');
  expect(
    status(
      assented('2026-10-29', '2025-12-15'),
      assented('2026-10-29', '2026-11-03'),
      lawsUrl,
    ),
  ).toBe('changed');
});

test('review120-3: element rules read the real id and class attributes', () => {
  const tricky = (fee) =>
    page(`<p title="id='assentedDate'">Fee $${fee}, current to 2026-10-29</p>`);
  expect(
    status(tricky(100), tricky(120), 'https://laws-lois.justice.gc.ca/x'),
  ).toBe('changed');
  expect(attributes(`<p title="id='assentedDate'" class="a b">`)).toEqual(
    new Map([
      ['title', "id='assentedDate'"],
      ['class', 'a b'],
    ]),
  );
});

test('review120-3: an AWS WAF marker inside a comment does not make a challenge page', () => {
  const local = Buffer.from(page('<p>Rule</p>'));
  const commented =
    '<html><head><!-- window.awsWafCookieDomainList = [] --></head><body></body></html>';
  expect(
    blockedResponse('policy-sources/a.html', local, Buffer.from(commented)),
  ).toBe(undefined);
  const challenge =
    '<html><head><script>window.awsWafCookieDomainList = [];</script></head><body></body></html>';
  expect(
    blockedResponse('policy-sources/a.html', local, Buffer.from(challenge)),
  ).toBe('人机验证页');
});

test('review166-2: SRC-318 registers both the TXT and the official PDF', () => {
  const register = readFileSync(
    new URL('../../../docs/SOURCES.md', import.meta.url),
    'utf8',
  );
  expect(
    parseRegister(register).filter(({ id }) => id === 'SRC-318'),
  ).toMatchObject([
    {
      id: 'SRC-318',
      snapshot: 'policy-sources/2026-09-30-us-fr-2026-20016-eb5-fee-rule.txt',
      expected:
        '73ff337ef7f191dd493189a2e10cbc8f616944a43cac6fe1c154cd5de79b823c',
      url: 'https://www.federalregister.gov/documents/full_text/text/2026/09/30/2026-20016.txt',
    },
    {
      id: 'SRC-318',
      snapshot: 'policy-sources/2026-09-30-us-fr-2026-20016-eb5-fee-rule.pdf',
      expected:
        '1c781b86544ba568733eb878c7e85d5b50dc615c8f7c272a63572e31bf6766ca',
      url: 'https://www.govinfo.gov/content/pkg/FR-2026-09-30/pdf/2026-20016.pdf',
    },
  ]);
});

test('review120-3: a malformed registered hash is a register mismatch, not a skipped snapshot', async () => {
  const tick = '`';
  const snap = (name, hash) =>
    `${tick}policy-sources/${name}${tick}（sha256 ${tick}${hash}${tick}）`;
  const text = [
    '## 一级来源',
    '',
    '| ID | 等级 | 标题 | URL | 发布日 | 抓取日 | 本地快照 | 状态 |',
    '|---|---|---|---|---|---|---|---|',
    `| SRC-900 | GUIDANCE | t | https://example.gov/a ；https://example.gov/b | — | — | ${snap('a.html', 'z' + 'a'.repeat(63))}；${snap('b.html', 'b'.repeat(64))} | archived |`,
    '',
  ].join('\n');
  const entries = parseRegister(text);
  expect(entries.map((entry) => entry.snapshot)).toEqual([
    'policy-sources/a.html',
    'policy-sources/b.html',
  ]);
  expect(
    await checkEntry(entries[0], new URL('./no-such-root/', import.meta.url)),
  ).toEqual({
    status: 'register',
    detail: '登记的 sha256 缺失或格式错误（应为 64 位小写十六进制）',
  });
});

test('review120-3: the mm2h counter rule leaves other div.details as text', () => {
  const box = (email) =>
    page(
      `<div class="details mt-1"><p>${email}</p></div><div class="details"><p>Today Visitors : <span>798</span></p></div>`,
    );
  expect(
    status(box('Email a'), box('Email b'), 'https://www.mm2h.gov.my/x'),
  ).toBe('changed');
});

test('review120-3: a site registered with an encoding is decoded with it when the page declares none', () => {
  const latin = (text) =>
    Buffer.concat([
      Buffer.from('<html><body><p>'),
      Buffer.from(text, 'latin1'),
      Buffer.from('</p></body></html>'),
    ]);
  const url = 'https://www.pgdlisboa.pt/leis/x.php';
  expect(status(latin('Artigo 1.º'), latin('Artigo 1.º '), url)).toBe(
    'markup-only',
  );
  expect(status(latin('Artigo 1.º'), latin('Artigo 2.º'), url)).toBe('changed');
  // Elsewhere undeclared non-UTF-8 bytes are still compared as bytes.
  expect(status(latin('Artigo 1.º'), latin('Artigo 1.º '))).toBe('changed');
});

// review120-4: empty table cells keep their place; narrower dynamic rules;
// one level of entity decoding; text-only elements.

test('review120-4: text moving into an adjacent empty cell counts', () => {
  const row = (granted, next) =>
    page(
      `<table><tr><th>Route</th><th>Period granted</th><th></th></tr><tr><td>Partner</td><td>${granted}</td><td>${next}</td></tr></table>`,
    );
  expect(status(row('3 years', ''), row('', '3 years'))).toBe('changed');
  const loose = (granted, next) =>
    page(`<table><tr><td>Partner<td>${granted}<td>${next}</table>`);
  expect(status(loose('3 years', ''), loose('', '3 years'))).toBe('changed');
  // Empty paragraphs elsewhere still do not count.
  expect(status(page('<p>Rule</p><p></p>'), page('<p>Rule</p>'))).toBe(
    'markup-only',
  );
});

test('review120-4: the mm2h counter rule only blanks the counts', () => {
  const box = (label, count) =>
    page(
      `<div class="details"><p class="mb-1">Today Visitors : <span>798</span></p><p>${label} : <span>${count}</span></p></div>`,
    );
  const url = 'https://www.mm2h.gov.my/x';
  expect(
    status(
      box('Monthly Visitors 2026', '96,708'),
      box('Monthly Visitors 2027', '96,708'),
      url,
    ),
  ).toBe('changed');
  expect(
    status(
      box('Monthly Visitors 2026', '96,708'),
      box('Monthly Visitors 2026', '113,439'),
      url,
    ),
  ).toBe('markup-only');
});

test('review120-4: the imi.gov.my clock rule only blanks a real weekday, date and time', () => {
  const clock = (text) => page(`<p class='sfcd-date'>${text}</p><p>Rule</p>`);
  const url = 'https://www.imi.gov.my/x';
  expect(
    status(
      clock('Tuesday : November 24, 2026 - 3.28 pm'),
      clock('Notice : November 24, 2026 - 3.28 pm'),
      url,
    ),
  ).toBe('changed');
  expect(
    status(
      clock('Tuesday : November 24, 2026 - 3.28 pm'),
      clock('Saturday : November 28, 2026 - 3.32 pm'),
      url,
    ),
  ).toBe('markup-only');
  expect(
    status(
      clock('Selasa : November 24, 2026 - 3.28 pm'),
      clock('Sabtu : November 28, 2026 - 3.38 pm'),
      url,
    ),
  ).toBe('markup-only');
  // Task 216: the Malay pages print Malay month names.
  expect(
    status(
      clock('Selasa : Disember 01, 2026 - 3.37 pm'),
      clock('Jumaat : Disember 11, 2026 - 3.27 pm'),
      url,
    ),
  ).toBe('markup-only');
  expect(
    status(
      clock('Isnin : Mac 02, 2026 - 9.05 am'),
      clock('Khamis : Ogos 20, 2026 - 11.40 am'),
      url,
    ),
  ).toBe('markup-only');
  expect(
    status(
      clock('Jumaat : Disember 11, 2026 - 3.27 pm'),
      clock('Jumaat : Notis 11, 2026 - 3.27 pm'),
      url,
    ),
  ).toBe('changed');
});

test('task 216: the USCIS Policy Manual "Current as of" date is a rendered date', () => {
  const chapter = (label, date, rule = 'Rule') =>
    page(
      `<div class="current-date"><span class="current-date__label">${label}</span><span class="current-date__value"> ${date}</span></div><p>${rule}</p>`,
    );
  const url = 'https://www.uscis.gov/policy-manual/volume-12-part-d-chapter-3';
  expect(
    status(
      chapter('Current as of', 'November 20, 2026'),
      chapter('Current as of', 'December 09, 2026'),
      url,
    ),
  ).toBe('markup-only');
  // The label, the rest of the page and other sites still count.
  for (const [before, after, at] of [
    [
      chapter('Current as of', 'November 20, 2026'),
      chapter('Archived as of', 'November 20, 2026'),
      url,
    ],
    [
      chapter('Current as of', 'November 20, 2026'),
      chapter('Current as of', 'December 09, 2026', 'Changed rule'),
      url,
    ],
    [
      page('<p>Effective November 20, 2026</p>'),
      page('<p>Effective December 09, 2026</p>'),
      url,
    ],
    [
      chapter('Current as of', 'November 20, 2026'),
      chapter('Current as of', 'December 09, 2026'),
      'https://example.gov/x',
    ],
  ])
    expect(status(before, after, at)).toBe('changed');
});

test('task 216: the irishstatutebook.ie "Updated to" line is a rendered date', () => {
  const lead = (inner) =>
    `<div class="outline-lead"><h3 class="post2006"><b>${inner}</b></h3></div>`;
  const updated = (date, act, si) =>
    lead(
      `<span>Updated to ${date}</span><span>(Act No. ${act} of 2026 and S.I. No. ${si} of 2026)</span>`,
    );
  const title = (number) =>
    lead(
      `<span>Employment Permits Act 2024</span><span>No. ${number} of 2024</span>`,
    );
  const url = 'https://www.irishstatutebook.ie/eli/isbc/2024_17.html';
  expect(
    status(
      page(updated('27 November 2026', 38, 601) + title(17)),
      page(updated('7 December 2026', 38, 637) + title(17)),
      url,
    ),
  ).toBe('markup-only');
  for (const [before, after, at] of [
    // An Act's own title and number in another div.outline-lead.
    [
      page(updated('27 November 2026', 38, 601) + title(17)),
      page(updated('27 November 2026', 38, 601) + title(18)),
      url,
    ],
    // The same wording outside div.outline-lead.
    [
      page('<p>Updated to 27 November 2026</p>'),
      page('<p>Updated to 7 December 2026</p>'),
      url,
    ],
    [
      page(updated('27 November 2026', 38, 601)),
      page(updated('7 December 2026', 38, 637)),
      'https://example.gov/x',
    ],
  ])
    expect(status(before, after, at)).toBe('changed');
});

// Task 292: the US Code turned its citations into links, and the BOE moved the
// start of some links, with every word in place. A word joined or split, by a
// space or by any tag but a link's, is a change.
test('task 292: the same words split at other tags are markup-only', () => {
  const note = (citation) =>
    page(`<p>Section 319(c) of such Act (${citation}(c)), as amended.</p>`);
  const plain = note('8 U.S.C. 1430');
  const linked = note('<a href="/x">8 U.S.C. <span>1430</span></a>');
  const act = (before, link) =>
    page(`<p>Según el ${before}<a href="/x">${link}</a>, se aplicará.</p>`);
  for (const [before, after] of [
    [plain, linked],
    [linked, plain],
    [act('', 'artículo 116 de la Ley'), act('artículo 116 de la ', 'Ley')],
    [page('<p>Fee</p><p>CAD 970</p>'), page('<p>Fee CAD 970</p>')],
    // The link used to cover only the number of 15 U.S.C. 77a.
    [
      note('<a href="/x">15 U.S.C. 77</a>a'),
      note('<a href="/y">15 U.S.C. 77a</a>'),
    ],
    [
      page('<p>入管法第26条による</p>'),
      page('<p><a href="/x">入管法</a>第26条による</p>'),
    ],
    [
      page('<a href="/x">Fee</a><a href="/y">970</a>'),
      page('<a href="/x">Fee</a> <a href="/y">970</a>'),
    ],
  ])
    expect(status(before, after)).toBe('markup-only');
  for (const [before, after] of [
    [plain, note('<a href="/x">8 U.S.C. 1431</a>')],
    [plain, note('<a href="/x">8 U.S.C.</a>')],
    [act('', 'artículo 116 de la Ley'), act('artículo 117 de la ', 'Ley')],
    [page('<p>Fee</p><p>CAD 970</p>'), page('<p>CAD 970</p><p>Fee</p>')],
    [page('<p>It may be paid</p>'), page('<p>It maybe paid</p>')],
    [page('<p>CAD 1500</p>'), page('<p>CAD 15 00</p>')],
    [page('<p>CAD 1500</p>'), page('<p>CAD 15<sup>00</sup></p>')],
    [
      page('<a href="/x">Fee</a><a href="/y">970</a>'),
      page('<a href="/x">Fee970</a>'),
    ],
  ])
    expect(status(before, after)).toBe('changed');
});

test('task 292: a new year in a copyright notice is markup-only', () => {
  const footer = (notice) => page(`<p>Rule</p><footer>${notice}</footer>`);
  for (const notice of [
    (year) => `Crown copyright © ${year}`,
    (year) => `Crown copyright © (${year})`,
    (year) => `© Crown copyright ${year}`,
    (year) => `${year} © Talent Corporation`,
    (year) => `${year}© República Portuguesa`,
    (year) => `©\ufe0f1996-${year} National Observatory`,
    (year) => `© Copyright ${year}. Todos os direitos reservados`,
    (year) => `<span>©</span> Instituto, 1991-${year}. All rights reserved`,
    (year) =>
      `© King’s Printer, 2012<span>–</span><span class="hidden">to</span>${year % 100}`,
  ])
    expect(status(footer(notice(2026)), footer(notice(2027)))).toBe(
      'markup-only',
    );
  for (const [before, after] of [
    ['© 2026 Ministry of Tourism', '© 2027 Ministry of Culture'],
    [
      '© 2026 Ministry. Last Update: 10/02/2026.',
      '© 2027 Ministry. Last Update: 10/02/2027.',
    ],
    ['Fees for 2026', 'Fees for 2027'],
    // Another sentence, or a figure that ends no range of years.
    ['© Crown. Starts in 2026', '© Crown. Starts in 2027'],
    ['Starts in 2026 © Crown', 'Starts in 2027 © Crown'],
    ['© 2026 - 15 days to pay', '© 2026 - 20 days to pay'],
  ])
    expect(status(footer(before), footer(after))).toBe('changed');
  // A year in the text just before or after the notice is not its year.
  for (const text of [
    (year) => `<p>Fees from ${year}</p><footer>© 2026</footer>`,
    (year) => `<footer>© Site</footer><p>${year} fees</p>`,
  ])
    expect(status(page(text(2026)), page(text(2027)))).toBe('changed');
});

test('LRC: only the check date in the up-to-date banner is markup-only', () => {
  const url =
    'https://revisedacts.lawreform.ie/eli/1956/act/26/revised/en/html';
  const banner = (date, updated = '12 June 2026', body = 'Act text') =>
    page(
      `<p class="banner-up-to-date"><b>Changes to legislation:</b> <span>as of ${date}, this Act is up to date</span> <span>Updated to ${updated}</span></p><p>${body}</p>`,
    );
  const before = '27 November 2026';
  const after = '7 December 2026';
  expect(status(banner(before), banner(after), url)).toBe('markup-only');
  expect(status(banner(before), banner(after, '13 June 2026'), url)).toBe(
    'changed',
  );
  expect(
    status(banner(before), banner(after, '12 June 2026', 'New text'), url),
  ).toBe('changed');
  const plain = (date) => page(`<p>as of ${date}, this Act is up to date</p>`);
  expect(status(plain(before), plain(after), url)).toBe('changed');
  expect(status(banner(before), banner(after), 'https://example.gov/x')).toBe(
    'changed',
  );
});

test('Québec: only the size label on the monitored PDF link is markup-only', () => {
  const url = 'https://www.quebec.ca/immigration';
  const cdn =
    '//cdn-contenu.quebec.ca/cdn-contenu/immigration/formulaires/fr/PSTQ/';
  const relative = `${cdn}TAB_PSTQ_Correspondance_niveaux_francais.pdf`;
  const monitored = `https:${relative}`;
  const unmonitored = `${cdn}TAB_PSTQ_PTA_Documents_autorites_reglementation.pdf`;
  const label = (text, cls = 'infoFichier') =>
    `<span class="${cls}">${text}</span>`;
  const link = (text, href = monitored) =>
    page(`<a href="${href}">Attachment${text}</a>`);
  for (const unit of ['Kb', 'Ko', 'Mb', 'Mo']) {
    expect(
      status(
        link(label(`(PDF&nbsp;83\u202f${unit})`)),
        link(label(`(PDF&nbsp;241\u202f${unit})`), relative),
        url,
      ),
    ).toBe('markup-only');
  }
  const before = '(PDF 83 Kb)';
  const after = '(PDF 241 Kb)';
  expect(status(link(label(before)), link(label(after)), url)).toBe(
    'markup-only',
  );
  expect(
    status(link(label(before), relative), link(label(after), relative), url),
  ).toBe('markup-only');
  for (const [local, remote, at] of [
    [link(label(before), unmonitored), link(label(after), unmonitored), url],
    [link(label(before)), link(label('(DOC 241 Kb)')), url],
    [link(label(before)), link(label('(PDF 241 Mb)')), url],
    [link(label('Form 83')), link(label('Form 241')), url],
    [link(label(before, 'body')), link(label(after, 'body')), url],
    [link(before), link(after), url],
    [page(label(before)), page(label(after)), url],
    [link(label(before)), link(label(after)), 'https://example.gov/x'],
  ])
    expect(status(local, remote, at)).toBe('changed');
});

// Task 229: R5b (Québec achievements list), R8 (Oireachtas XML), R9 (ISD
// renewal page dates), R10 (LOM footer separators).

const quebecInvitation =
  'https://www.quebec.ca/en/immigration/permanent/skilled-workers/skilled-worker-selection-program/invitation';
const quebecAttachment = (pdf, name, size) =>
  page(
    `<p>See the</p><a href="https://cdn-contenu.quebec.ca/cdn-contenu/${pdf}" target="_blank" rel="noreferrer">${name}<span class="infoFichier">&nbsp;(PDF&nbsp;${size} Kb)</span></a>`,
  );
const achievements = (size, name = 'Liste des accomplissements du Ministère') =>
  quebecAttachment(
    'immigration/formulaires/fr/PSTQ/LIS_PSTQ_Accomplissements_exceptionnels.pdf',
    name,
    size,
  );

test('task 229 R5b: the size on the achievements list link is markup-only', () => {
  expect(status(achievements(83), achievements(241), quebecInvitation)).toBe(
    'markup-only',
  );
});

test('task 229 R5b: the link text and other attachment sizes still count', () => {
  const override = (size) =>
    quebecAttachment(
      'adm/min/immigration/publications-adm/gpi/GPI_ch4_sect1_Pouvoirs_derogatoires.pdf',
      'Pouvoir de dérogation',
      size,
    );
  for (const [before, after, at] of [
    [
      achievements(83),
      achievements(241, 'Liste des accomplissements exceptionnels'),
      quebecInvitation,
    ],
    [override(501), override(607), quebecInvitation],
    [achievements(83), achievements(241), 'https://example.gov/x'],
  ])
    expect(status(before, after, at)).toBe('changed');
});

const oireachtas =
  'https://data.oireachtas.ie/akn/ie/debateRecord/dail/2026-10-01/writtens/mul@/dbsect_322.xml';
const writtenAnswer = ({
  published = '2026-12-12',
  para = 3103,
  speaker = 'spk_570',
  answer = 'Existing policy is that time spent on the basis of temporary protection is not reckonable for naturalisation purposes.',
} = {}) =>
  `<akomaNtoso><debate name="Official Report"><meta><identification source="#debates"><FRBRManifestation><FRBRdate date="${published}" name="#publication"/></FRBRManifestation></identification></meta><debateBody><debateSection name="question" eId="dbsect_322"><heading>Citizenship Applications</heading><speech by="#Minister" eId="${speaker}"><from>Minister of State</from><p eId="para_${para}">${answer}</p></speech></debateSection></debateBody></debate></akomaNtoso>`;
const reissued = { published: '2026-12-15', para: 3104, speaker: 'spk_569' };
const xml = (before, after, url) =>
  changedStatus('policy-sources/a.xml', before, after, url);

test('task 229 R8: an Oireachtas XML reissued with a new date and eIds is markup-only', () => {
  expect(xml(writtenAnswer(), writtenAnswer(reissued), oireachtas)).toBe(
    'markup-only',
  );
});

test('task 229 R8: Oireachtas answer text still counts; other XML stays bytes only', () => {
  for (const [before, after, at] of [
    [
      writtenAnswer(),
      writtenAnswer({
        ...reissued,
        answer:
          'Existing policy is that time spent on the basis of temporary protection is reckonable for naturalisation purposes.',
      }),
      oireachtas,
    ],
    [writtenAnswer(), writtenAnswer(reissued), 'https://example.gov/a.xml'],
  ])
    expect(xml(before, after, at)).toBe('changed');
});

const isdRenewal =
  'https://www.irishimmigration.ie/registering-your-immigration-permission/how-to-renew-your-current-permission/renewing-your-registration-permission-if-you-live-in-the-republic-of-ireland/';
const renewal = ({
  id = 'tablepress-19',
  rows = [
    ['1, 1H', '10/10/26'],
    ['4', '20/10/26'],
  ],
  queue = 'We are currently processing resubmitted applications received from 17/11/2026.',
  deadline = '14 days',
} = {}) =>
  page(
    `<table id="${id}" class="tablepress"><thead><tr><th>Stamp Category</th><th>Submission Date*</th></tr></thead><tbody>${rows.map(([category, date]) => `<tr><td>${category}</td><td>${date}</td></tr>`).join('')}</tbody></table><p><strong>Incomplete applications:</strong> further documents enter a separate queue. <strong>${queue} </strong>If we receive no response within ${deadline}, your application will be refused.</p>`,
  );
const nextWeek = {
  rows: [
    ['1, 1H', '15/10/26'],
    ['4', '29/10/26'],
  ],
  queue:
    'We are currently processing resubmitted applications received from 19/11/2026.',
};

test('task 229 R9: the weekly ISD submission and resubmission dates are markup-only', () => {
  expect(status(renewal(), renewal(nextWeek), isdRenewal)).toBe('markup-only');
});

test('task 229 R9: categories, other text and other tables or sites still count', () => {
  for (const [before, after, at] of [
    [renewal(), renewal({ ...nextWeek, deadline: '21 days' }), isdRenewal],
    [
      renewal(),
      renewal({
        ...nextWeek,
        rows: [
          ['1, 1H', '15/10/26'],
          ['4, 4D', '29/10/26'],
        ],
      }),
      isdRenewal,
    ],
    [
      renewal(),
      renewal({
        ...nextWeek,
        rows: [
          ['1, 1H', 'Paused'],
          ['4', '29/10/26'],
        ],
      }),
      isdRenewal,
    ],
    [
      renewal(),
      renewal({
        ...nextWeek,
        queue:
          'We are currently processing new applications received from 19/11/2026.',
      }),
      isdRenewal,
    ],
    [
      renewal({ id: 'tablepress-20' }),
      renewal({ ...nextWeek, id: 'tablepress-20' }),
      isdRenewal,
    ],
    [renewal(), renewal(nextWeek), 'https://example.gov/x'],
  ])
    expect(status(before, after, at)).toBe('changed');
});

const lomPage = 'https://lom.agc.gov.my/federal-constitution.php?language=BI';
const lomFooter = (
  separator,
  contact = 'Contact Us',
  cls = 'copyright-links',
) =>
  page(
    `<div class="${cls}"><a href="tnc.php">Terms & Condition (T&C)</a> ${separator} <a href="faq.php">FAQS</a> ${separator} <a href="contact.php">${contact}</a></div>`,
  );

test('task 229 R10: the LOM footer link separators are markup-only', () => {
  expect(status(lomFooter('||'), lomFooter('|'), lomPage)).toBe('markup-only');
});

test('task 229 R10: footer link text, other separators and other sites still count', () => {
  for (const [before, after, at] of [
    [lomFooter('||'), lomFooter('|', 'Contact'), lomPage],
    [lomFooter('||'), lomFooter('/'), lomPage],
    [
      lomFooter('||', 'Contact Us', 'footer-links'),
      lomFooter('|', 'Contact Us', 'footer-links'),
      lomPage,
    ],
    [lomFooter('||'), lomFooter('|'), 'https://example.gov/x'],
  ])
    expect(status(before, after, at)).toBe('changed');
});

// Task 245: most immi.homeaffairs.gov.au pages keep their text as JSON in a
// hidden field; the HTML itself has only header, footer and "Last updated".
const homeAffairs =
  'https://immi.homeaffairs.gov.au/citizenship/become-a-citizen/permanent-resident';
const hiddenField = (value = '') =>
  page(
    `<input type="hidden" id="ctl00_PlaceHolderMain_PageSchemaHiddenField_Input"${value} /><p>Last updated: 17/11/2026</p>`,
  );
const hiddenText = (days, tag = 'p') => {
  const json = JSON.stringify({
    title: 'Permanent residents',
    eligibility: {
      criteria: [
        {
          id: 1,
          title: 'Residence requirement',
          description: `<${tag} class="a">No more than ${days}&nbsp;days outside Australia</${tag}>`,
        },
      ],
    },
  });
  // Encoded as on the site: \u003c for "<" in the JSON, &quot; in the attribute.
  return hiddenField(
    ` value="${json
      .replace(/[<>&]/g, (char) => `\\u00${char.charCodeAt(0).toString(16)}`)
      .replaceAll('"', '&quot;')}"`,
  );
};

test('task 245: the page text in the Home Affairs hidden field counts', () => {
  expect(status(hiddenText(90), hiddenText(60), homeAffairs)).toBe('changed');
});

test('task 245: only markup changes in the hidden field → markup-only', () => {
  expect(status(hiddenText(90), hiddenText(90, 'li'), homeAffairs)).toBe(
    'markup-only',
  );
});

test('task 245: pages without hidden text and other sites compare as before', () => {
  // Some pages have their text in the HTML and the field without a value.
  for (const html of [page('<p>Fee is £100</p>'), hiddenField()])
    expect(normalizedHtml(html, homeAffairs)).toBe(normalizedHtml(html));
  expect(status(hiddenText(90), hiddenText(60))).toBe('markup-only');
});

test('task 245: a hidden field that is not valid JSON is reported', () => {
  const html = hiddenText(90);
  const local = Buffer.from(html);
  expect(
    compare(
      entry('policy-sources/a.html', local, homeAffairs),
      local,
      Buffer.from(html.replace('&quot;:', '&quot;')),
    ),
  ).toMatchObject({
    status: 'changed',
    detail: expect.stringContaining('无法解析正文'),
  });
});

test('task 217: the bverwg.de citation suffix "BVerwG-RD" is markup-only', () => {
  const ecli = (id) =>
    `<span class="inconsolata">[ECLI:DE:BVerwG:${id}]</span>`;
  const citation = (kind, date, number, id, suffix = '') =>
    `<ul class="accordeon"><li>
      <h5>Zitiervorschlag</h5>
      <div class="text-wrapper" style="display: none">
        <p>BVerwG, ${kind} vom ${date} -  ${number} - ${suffix}${ecli(id)}</p>
      </div>
    </li></ul>`;
  const urteil = (date, number, suffix) =>
    citation('Urteil', date, number, '2011:160811U1C12.10.0', suffix);
  const beschluss = (suffix) =>
    citation(
      'Beschluss',
      '31.08.2010',
      '1 PKH 12.10',
      '2010:310810B1PKH12.10.0',
      suffix,
    );
  const citationParagraph = (suffix) =>
    `<p>BVerwG, Urteil vom 16.08.2011 -  1 C 12.10 - ${suffix}${ecli('2011:160811U1C12.10.0')}</p>`;
  const untitledCitation = (suffix) =>
    `<div class="text-wrapper">${citationParagraph(suffix)}</div>`;
  const wrapper = (suffix) =>
    `<div class="text-wrapper"><p>Urteil vom 16.08.2011 -  1 C 12.10 - ${suffix}</p></div>`;
  const reasons = (suffix, reference) =>
    `<h2>Gründe</h2><div class="text-wrapper"><p>Fundstelle - ${suffix}${reference}</p></div>`;
  const reasonsList = (heading, suffix) =>
    `<h2>Gründe</h2><ol><li>${heading}${citationParagraph(suffix)}</li></ol>`;
  const reference = '2011:160811U1C12.10.0';
  const url = 'https://www.bverwg.de/160811U1C12.10.0';
  expect(
    status(
      page(urteil('16.08.2011', '1 C 12.10') + beschluss()),
      page(
        urteil('16.08.2011', '1 C 12.10', 'BVerwG-RD  ') +
          beschluss('BVerwG-RD  '),
      ),
      url,
    ),
  ).toBe('markup-only');
  for (const [before, after, at] of [
    // The citation's date or case number.
    [
      page(urteil('16.08.2011', '1 C 12.10')),
      page(urteil('17.08.2011', '1 C 12.10', 'BVerwG-RD  ')),
      url,
    ],
    [
      page(urteil('16.08.2011', '1 C 12.10')),
      page(urteil('16.08.2011', '1 C 13.10', 'BVerwG-RD  ')),
      url,
    ],
    // The same wording outside div.text-wrapper.
    [page(citationParagraph('')), page(citationParagraph('BVerwG-RD  ')), url],
    // A div.text-wrapper without an ECLI.
    [page(wrapper('')), page(wrapper('BVerwG-RD')), url],
    // The exact citation within the reasons, or in an untitled list item.
    [
      page(`<h2>Gründe</h2>${untitledCitation('')}`),
      page(`<h2>Gründe</h2>${untitledCitation('BVerwG-RD ')}`),
      url,
    ],
    [
      page(`<ul class="accordeon"><li>${untitledCitation('')}</li></ul>`),
      page(
        `<ul class="accordeon"><li>${untitledCitation('BVerwG-RD ')}</li></ul>`,
      ),
      url,
    ],
    // List items in the reasons can contain the same three text nodes.
    ...['<strong>Zitiervorschlag</strong>', '<p>Zitiervorschlag</p>'].map(
      (heading) => [
        page(reasonsList(heading, '')),
        page(reasonsList(heading, 'BVerwG-RD ')),
        url,
      ],
    ),
    [
      page(
        urteil('16.08.2011', '1 C 12.10').replace('class="inconsolata"', ''),
      ),
      page(
        urteil('16.08.2011', '1 C 12.10', 'BVerwG-RD ').replace(
          'class="inconsolata"',
          '',
        ),
      ),
      url,
    ],
    // An ECLI in the reasons, in the same text node or in a separate one.
    ...[`[ECLI:DE:BVerwG:${reference}]`, ecli(reference)].map(
      (citationText) => [
        page(reasons('', citationText)),
        page(reasons('BVerwG-RD ', citationText)),
        url,
      ],
    ),
    // The prefix of a longer marker is part of the visible text.
    [
      page(urteil('16.08.2011', '1 C 12.10', '-Archiv ')),
      page(urteil('16.08.2011', '1 C 12.10', 'BVerwG-RD-Archiv ')),
      url,
    ],
    [
      page(urteil('16.08.2011', '1 C 12.10')),
      page(urteil('16.08.2011', '1 C 12.10', 'BVerwG-RD  ')),
      'https://example.gov/x',
    ],
  ])
    expect(status(before, after, at)).toBe('changed');
});

test('task 218: the GOV.UK "Updated:" date in the page metadata is a rendered date', () => {
  const metadata = (published, updated, note = '', link = 'See all updates') =>
    `<div data-module="metadata" class="gem-c-metadata gem-c-metadata--inverse"><dl class="gem-c-metadata__list"><dt class="gem-c-metadata__term">From:</dt><dd class="gem-c-metadata__definition"><a href='/government/organisations/home-office' class='govuk-link'>Home Office</a></dd><dt class="gem-c-metadata__term">Published:</dt><dd class="gem-c-metadata__definition">${published}</dd><dt class="gem-c-metadata__term">Updated:</dt><dd class="gem-c-metadata__definition" data-module="ga4-link-tracker" data-ga4-link='{"event_name":"navigation","type":"content history","section":"Top"}'>
      ${updated} - ${note}<a href='/guidance/immigration-rules/updates' class='govuk-link'>${link}</a>
    </dd></dl></div>`;
  const closing = (date) =>
    metadata('25 February 2016', date).replace(
      'Updated:</dt>',
      'Applications close:</dt>',
    );
  const extraItem = '<dt>Applications open:</dt><dd>January</dd>';
  const notice = (text) =>
    metadata('25 February 2016', '30 November 2026', text);
  const datedNotice = (effective) =>
    metadata(
      '25 February 2016',
      `30 November 2026 <span>New eligibility starts on </span>${effective}`,
    );
  const url =
    'https://www.gov.uk/guidance/immigration-rules/immigration-rules-appendix-long-residence';
  expect(
    status(
      page(metadata('25 February 2016', '30 November 2026')),
      page(metadata('25 February 2016', '10 December 2026')),
      url,
    ),
  ).toBe('markup-only');
  for (const separator of ['&nbsp;', '&#160;', '&#xA0;', '\u00a0']) {
    expect(
      status(
        page(
          metadata(
            '25 February 2016',
            '30 November 2026'.replaceAll(' ', separator),
          ),
        ),
        page(
          metadata(
            '25 February 2016',
            '10 December 2026'.replaceAll(' ', separator),
          ),
        ),
        url,
      ),
    ).toBe('markup-only');
  }
  const multipleOrganisations = (date) =>
    metadata('25 February 2016', date).replace(
      'Home Office</a>',
      'Home Office</a><a href="/government/organisations/uk-visas-and-immigration">UK Visas and Immigration</a>',
    );
  expect(
    status(
      page(multipleOrganisations('30 November 2026')),
      page(multipleOrganisations('10 December 2026')),
      url,
    ),
  ).toBe('markup-only');
  expect(
    status(
      page(metadata('25 February 2016', '30 November 2026')),
      page(
        metadata(
          '25 February 2016',
          '10 December 2026',
          '',
          '<span>See all updates</span>',
        ),
      ),
      url,
    ),
  ).toBe('markup-only');
  for (const [before, after, at] of [
    // The "Published:" date.
    [
      page(metadata('25 February 2016', '30 November 2026')),
      page(metadata('26 February 2016', '30 November 2026')),
      url,
    ],
    // Other text in the "Updated:" item.
    [
      page(metadata('25 February 2016', '30 November 2026')),
      page(metadata('25 February 2016', '10 December 2026', 'Rules amended ')),
      url,
    ],
    // An effective date with accompanying text in the same metadata item.
    [
      page(notice('<span>1 January 2027 - New eligibility starts.</span>')),
      page(notice('<span>27 January 2027 - New eligibility starts.</span>')),
      url,
    ],
    // An effective date before the link, separated from its note by a tag.
    [
      page(datedNotice('1 January 2027')),
      page(datedNotice('27 January 2027')),
      url,
    ],
    // A standalone date elsewhere in the item, away from the update link.
    [
      page(notice('<span>1 January 2027 - </span>')),
      page(notice('<span>27 January 2027 - </span>')),
      url,
    ],
    [page(closing('1 January 2027')), page(closing('27 January 2027')), url],
    // Extra metadata before Published or after the update link.
    ...['<dt class="gem-c-metadata__term">Published:', '</dl>'].map(
      (marker) => [
        page(
          metadata('25 February 2016', '30 November 2026').replace(
            marker,
            extraItem + marker,
          ),
        ),
        page(
          metadata('25 February 2016', '10 December 2026').replace(
            marker,
            extraItem + marker,
          ),
        ),
        url,
      ],
    ),
    // The same wording in the body.
    [
      page('<p>30 November 2026 - Statement of changes</p>'),
      page('<p>10 December 2026 - Statement of changes</p>'),
      url,
    ],
    [
      page(metadata('25 February 2016', '30 November 2026')),
      page(metadata('25 February 2016', '10 December 2026')),
      'https://example.gov/x',
    ],
  ])
    expect(status(before, after, at)).toBe('changed');
});

test('task 218: GOV.UK Content API ignores the manual refresh timestamps', () => {
  const content = ({
    updated = '2026-11-30T10:00:00.000Z',
    manual = '2026-11-30T09:30:00.000Z',
    published = '2026-11-30T09:30:00.000Z',
    body = '<p>Rule text.</p>',
    history = [],
    related = '2026-11-30T09:30:00.000Z',
  } = {}) =>
    JSON.stringify({
      title: 'Immigration Rules Appendix Graduate',
      public_updated_at: published,
      updated_at: updated,
      details: {
        body,
        change_history: [
          { note: 'Rules amended.', public_timestamp: '2026-11-30T09:30:00Z' },
          ...history,
        ],
      },
      links: {
        manual: [{ title: 'Immigration Rules', public_updated_at: manual }],
        related: [{ title: 'Related guidance', public_updated_at: related }],
      },
    });
  const json = (before, after, url) =>
    changedStatus('policy-sources/a.json', before, after, url);
  const url =
    'https://www.gov.uk/api/content/guidance/immigration-rules/immigration-rules-appendix-graduate';
  const later = {
    updated: '2026-12-10T10:00:00.000Z',
    manual: '2026-12-10T09:30:00.000Z',
  };
  expect(json(content(), content(later), url)).toBe('markup-only');
  for (const [before, after, at] of [
    [content(), content({ ...later, body: '<p>New rule text.</p>' }), url],
    [
      content(),
      content({
        ...later,
        history: [
          {
            note: 'Rules amended again.',
            public_timestamp: '2026-12-10T09:30:00Z',
          },
        ],
      }),
      url,
    ],
    [
      content(),
      content({ ...later, published: '2026-12-10T09:30:00.000Z' }),
      url,
    ],
    [content(), content({ related: '2026-12-10T09:30:00.000Z' }), url],
    [
      content(),
      content({ updated: '2026-12-10T10:00:00.000Z' }),
      'https://example.gov/api/x',
    ],
  ])
    expect(json(before, after, at)).toBe('changed');
  for (const links of [undefined, null, { manual: {} }, { manual: [null] }]) {
    const item = {
      title: 'Immigration Rules',
      updated_at: '2026-11-30',
      links,
    };
    const refreshed = { ...item, updated_at: '2026-12-10' };
    const before = JSON.stringify(item);
    expect(json(before, JSON.stringify(refreshed), url)).toBe('markup-only');
    expect(
      json(before, JSON.stringify({ ...refreshed, title: 'New title' }), url),
    ).toBe('changed');
  }
  const malformedManual = (timestamp) =>
    JSON.stringify({ links: { manual: { public_updated_at: timestamp } } });
  expect(json(malformedManual('a'), malformedManual('b'), url)).toBe('changed');
});

test('review120-4: entities are decoded once; &amp;euro; is not €', () => {
  expect(
    status(page('<p>Fee &euro;100</p>'), page('<p>Fee &amp;euro;100</p>')),
  ).toBe('changed');
  expect(status(page('<p>Fee &euro;100</p>'), page('<p>Fee €100</p>'))).toBe(
    'markup-only',
  );
});

test('review120-4: angle brackets inside textarea and title are text', () => {
  expect(
    status(
      page('<textarea>See <section-7></textarea>'),
      page('<textarea>See <section-8></textarea>'),
    ),
  ).toBe('changed');
  const titled = (t) =>
    `<html><head><title>${t}</title></head><body><p>Rule</p></body></html>`;
  expect(status(titled('Fees <2026>'), titled('Fees <2027>'))).toBe('changed');
});

// Task 248: U1, U2 (US Code), G1 (GOV.UK), R4 (BAMF), S1 (SEPE), N1 (INZ),
// R6 (Québec undertaking pages).

const usCodeSection = 'https://uscode.house.gov/us/usc/t8/s1429/';
const usCodeVersions = ({
  through = 'Public Law 119-149 (November 23, 2026)',
  text = 'No person shall be naturalized unless lawfully admitted.',
} = {}) =>
  page(
    `<div id="notice-banner">Notice: temporary format.<br>The United States Code Online is current through ${through}.</div><span class="lawsInEffect">Text contains those laws in effect through ${through}.</span><p>${text}</p>`,
  );
const exceptOne =
  'Public Law 119-162 (December 12, 2026), except for Public Law 119-155';

test('task 248 U1: an "except for Public Law" clause on the US Code version lines is markup-only', () => {
  for (const through of [
    exceptOne,
    'Public Law 119-162 (December 12, 2026), except for Public Laws 119-155 and 119-158',
  ])
    expect(
      status(usCodeVersions(), usCodeVersions({ through }), usCodeSection),
    ).toBe('markup-only');
});

test('task 248 U1: other wording after the version, section text and other sites still count', () => {
  for (const [before, after, at] of [
    [
      usCodeVersions(),
      usCodeVersions({
        through:
          'Public Law 119-162 (December 12, 2026), except for section 1429',
      }),
      usCodeSection,
    ],
    [
      usCodeVersions(),
      usCodeVersions({
        through: exceptOne,
        text: 'No person shall be naturalized unless lawfully admitted for permanent residence.',
      }),
      usCodeSection,
    ],
    [
      usCodeVersions(),
      usCodeVersions({ through: exceptOne }),
      'https://example.gov/x',
    ],
  ])
    expect(status(before, after, at)).toBe('changed');
});

const usCodeHeading = (headline) =>
  page(
    `<div class="contextHeader"><span class="contextHeadline">${headline}</span></div><p>Section text.</p>`,
  );
const plainHeading = usCodeHeading(
  '8 U.S.C. 1429: Prerequisite to naturalization; burden of proof',
);
const pagefindHeading = (
  title = 'Prerequisite to naturalization; burden of proof',
  filter = 'style="display:none;"',
) =>
  usCodeHeading(
    `<span data-pagefind-meta="citation">8 U.S.C. 1429</span>: <span data-pagefind-meta="title">${title}</span><span data-pagefind-filter="title" ${filter}>8</span>`,
  );

test('task 248 U2: Pagefind search markup in the US Code heading is markup-only', () => {
  expect(status(plainHeading, pagefindHeading(), usCodeSection)).toBe(
    'markup-only',
  );
});

test('task 248 U2: the heading text, a visible filter span and other sites still count', () => {
  for (const [before, after, at] of [
    [
      plainHeading,
      pagefindHeading('Prerequisite to naturalization'),
      usCodeSection,
    ],
    [plainHeading, pagefindHeading(undefined, 'class="filter"'), usCodeSection],
    [plainHeading, pagefindHeading(), 'https://example.gov/x'],
  ])
    expect(status(before, after, at)).toBe('changed');
});

const govukGuidance =
  'https://www.gov.uk/government/publications/x/cancellation-and-curtailment-of-permission-accessible';
const govukTable = (link = '', cell = 'Mandatory cancellation') =>
  page(
    `<h4>Entry clearance and permission</h4>${link}<table><tr><th>When</th><td>${cell}</td></tr></table><div id="table-skip-1"></div>`,
  );
const skipLink = (
  label = 'Skip past table 1',
  href = '#table-skip-1',
  className = 'gem-c-skip-link govuk-skip-link govuk-!-display-none-print',
) =>
  `<a data-module="govuk-skip-link" class="${className}" href="${href}">${label}</a>`;

test('task 248 G1: a GOV.UK "Skip past table" link is markup-only', () => {
  expect(status(govukTable(), govukTable(skipLink()), govukGuidance)).toBe(
    'markup-only',
  );
});

test('task 248 G1: other link text, other links, table text and other sites still count', () => {
  for (const [before, after, at] of [
    [
      govukTable(),
      govukTable(skipLink('Skip past table 1 and 2')),
      govukGuidance,
    ],
    [
      govukTable(),
      govukTable(skipLink('Skip to main content', '#content')),
      govukGuidance,
    ],
    [
      govukTable(),
      govukTable(skipLink(undefined, undefined, 'govuk-link')),
      govukGuidance,
    ],
    [
      govukTable(),
      govukTable(skipLink(), 'Discretionary cancellation'),
      govukGuidance,
    ],
    [govukTable(), govukTable(skipLink()), 'https://example.gov/x'],
  ])
    expect(status(before, after, at)).toBe('changed');
});

const bamfSettlement =
  'https://www.bamf.de/DE/Themen/MigrationAufenthalt/ZuwandererDrittstaaten/Daueraufenthalt/niederlassungserlaubnis-node.html';
const bamfBanner = (
  headline,
  body = 'Die Niederlassungserlaubnis ist unbefristet.',
  id = 'infobanner',
) =>
  page(
    `<div class="c-banner c-banner--info" role="dialog" id="${id}"><div class="row"><h1><a href="/x">${headline}</a></h1><p>Mehr dazu.</p><button>Schließen</button></div></div><p>${body}</p>`,
  );

test('task 248 R4: the rotating BAMF pop-up banner is markup-only', () => {
  expect(
    status(
      bamfBanner('Kurzanalyse zur Forschungsethik'),
      bamfBanner('CIC-Thementage 2027'),
      bamfSettlement,
    ),
  ).toBe('markup-only');
});

test('task 248 R4: text outside the banner, other banners and other sites still count', () => {
  for (const [before, after, at] of [
    [
      bamfBanner('A'),
      bamfBanner('B', 'Die Niederlassungserlaubnis ist befristet.'),
      bamfSettlement,
    ],
    [
      bamfBanner('A', undefined, 'teaser'),
      bamfBanner('B', undefined, 'teaser'),
      bamfSettlement,
    ],
    [bamfBanner('A'), bamfBanner('B'), 'https://example.gov/x'],
  ])
    expect(status(before, after, at)).toBe('changed');
});

const sepeAmounts =
  'https://www.sepe.es/HomeSepe/prestaciones-desempleo/Cuantias-anuales.html';
const sepePage = (
  menu,
  {
    amount = '600,00',
    crumb = 'Cuantías anuales',
    nav = 'se-navmain js-mainnav',
  } = {},
) =>
  page(
    `<nav class="${nav}"><ul>${menu.map((item) => `<li><a href="#">${item}</a></li>`).join('')}</ul></nav><nav class="se-breadcrumb"><ol><li>SEPE</li><li>${crumb}</li></ol></nav><table><tr><td>IPREM mensual</td><td>${amount}</td></tr></table>`,
  );
const sepeMenus = [
  ['Qué es el SEPE', 'Modalidades de contratos'],
  ['Empleo Joven', 'Qué es el SEPE'],
];

test('task 248 S1: the SEPE main menu is markup-only', () => {
  expect(
    status(sepePage(sepeMenus[0]), sepePage(sepeMenus[1]), sepeAmounts),
  ).toBe('markup-only');
});

test('task 248 S1: the IPREM table, the breadcrumb, other menus and other sites still count', () => {
  for (const [before, after, at] of [
    [
      sepePage(sepeMenus[0]),
      sepePage(sepeMenus[1], { amount: '650,00' }),
      sepeAmounts,
    ],
    [
      sepePage(sepeMenus[0]),
      sepePage(sepeMenus[1], { crumb: 'Cuantías 2027' }),
      sepeAmounts,
    ],
    [
      sepePage(sepeMenus[0], { nav: 'se-navsub' }),
      sepePage(sepeMenus[1], { nav: 'se-navsub' }),
      sepeAmounts,
    ],
    [sepePage(sepeMenus[0]), sepePage(sepeMenus[1]), 'https://example.gov/x'],
  ])
    expect(status(before, after, at)).toBe('changed');
});

const inzVisa =
  'https://www.immigration.govt.nz/visas/religious-worker-resident-visa/';
const inzHeader = (
  time,
  label = '80% within',
  item = 'hero__visa-attributes-list-item--time',
) =>
  page(
    `<ul><li class="hero__visa-attributes-list-item ${item}"><h4>Processing time</h4><p>${label}</p><p>${time}</p></li><li class="hero__visa-attributes-list-item hero__visa-attributes-list-item--age"><h4>Age range</h4><p>55 years or younger</p></li></ul>`,
  );

test('task 248 N1: the INZ processing time in the page header is markup-only', () => {
  for (const after of ['5 months', '8 weeks', '1.5 months'])
    expect(status(inzHeader('6 months'), inzHeader(after), inzVisa)).toBe(
      'markup-only',
    );
});

test('task 248 N1: the label, other wording, other header items and other sites still count', () => {
  for (const [before, after, at] of [
    [inzHeader('6 months'), inzHeader('5 months', '90% within'), inzVisa],
    [
      inzHeader('6 months'),
      inzHeader('Visa granted at New Zealand border'),
      inzVisa,
    ],
    [
      inzHeader('6 months', undefined, 'hero__visa-attributes-list-item--cost'),
      inzHeader('5 months', undefined, 'hero__visa-attributes-list-item--cost'),
      inzVisa,
    ],
    [inzHeader('6 months'), inzHeader('5 months'), 'https://example.gov/x'],
  ])
    expect(status(before, after, at)).toBe('changed');
});

const quebecUndertaking =
  'https://www.quebec.ca/en/immigration/permanent/sponsor-family-member/sponsoring-spouse-conjugal-partner/submitting-undertaking-application';
const reviewProgress = (
  month,
  day,
  {
    lead = 'We are currently reviewing the undertaking applications for a spouse, partner, or marital partner received on',
    period = '3 years',
  } = {},
) =>
  page(
    `<p>${lead} <strong>${month}</strong><span class="nbsp">&nbsp;</span><strong>${day}, 2026.</strong></p><p>The undertaking lasts ${period}.</p>`,
  );

test('task 248 R6: the date of the Québec undertaking applications under review is markup-only', () => {
  for (const [month, day] of [
    ['November', '18'],
    ['December', '2'],
  ])
    expect(
      status(
        reviewProgress('November', '1<sup>st</sup>'),
        reviewProgress(month, day),
        quebecUndertaking,
      ),
    ).toBe('markup-only');
});

test('task 248 R6: the rest of the sentence, other paragraphs and other sites still count', () => {
  const child = {
    lead: 'We are currently reviewing the new undertaking applications for a dependent child received on',
  };
  for (const [before, after, at] of [
    [
      reviewProgress('November', '4'),
      reviewProgress('November', '18', child),
      quebecUndertaking,
    ],
    [
      reviewProgress('November', '4'),
      reviewProgress('November', '18', { period: '10 years' }),
      quebecUndertaking,
    ],
    [
      reviewProgress('November', '4', {
        lead: 'Processing times were updated on',
      }),
      reviewProgress('November', '18', {
        lead: 'Processing times were updated on',
      }),
      quebecUndertaking,
    ],
    [
      reviewProgress('November', '4'),
      reviewProgress('November', '18'),
      'https://example.gov/x',
    ],
  ])
    expect(status(before, after, at)).toBe('changed');
});

// Task 248, review 1: bmas.de shows the month of its page date in German or
// in English, in turn.
const bmasArticle =
  'https://www.bmas.de/DE/Arbeit/Grundsicherung-fuer-Arbeitsuchende/Leistungen-und-Bedarfe-in-der-Grundsicherung-fuer-Arbeitsuchende/leistungen-und-bedarfe-in-der-grundsicherung-fuer-arbeitsuchende-art.html';
const bmasDated = (date, tag = 'time') =>
  page(
    `<div data-slot="pp-text"><${tag} datetime="2026-07-01">${date}</${tag}></div><p>Regelbedarfsstufe 1: 563 Euro</p>`,
  );

test('task 248 BMAS: a German or English month name in the page date is markup-only', () => {
  for (const [before, after] of [
    ['01. Juli 2026', '01. July 2026'],
    ['15. März 2027', '15. March 2027'],
  ])
    expect(status(bmasDated(before), bmasDated(after), bmasArticle)).toBe(
      'markup-only',
    );
});

test('task 248 BMAS: the month itself, the day, the year, other elements and other sites still count', () => {
  for (const [before, after, at] of [
    [bmasDated('01. Juli 2026'), bmasDated('01. August 2026'), bmasArticle],
    [bmasDated('01. Juli 2026'), bmasDated('02. July 2026'), bmasArticle],
    [bmasDated('01. Juli 2026'), bmasDated('01. July 2027'), bmasArticle],
    [
      bmasDated('01. Juli 2026', 'span'),
      bmasDated('01. July 2026', 'span'),
      bmasArticle,
    ],
    [
      bmasDated('01. Juli 2026'),
      bmasDated('01. July 2026'),
      'https://example.gov/x',
    ],
  ])
    expect(status(before, after, at)).toBe('changed');
});

// Task 248: Cloudflare's managed challenge answers 403. The reason is the
// challenge, not the status code, and the page is not fetched twice.
const testDirectory = new URL('./', import.meta.url);
async function checkAnswer(body, init) {
  const snapshot = 'fixtures/README.md';
  const fetch = vi.fn(async () => new Response(body, init));
  vi.stubGlobal('fetch', fetch);
  try {
    const result = await checkEntry(
      {
        id: 'SRC-900',
        snapshot,
        url: 'https://example.gov/page',
        expected: sha256(readFileSync(new URL(snapshot, testDirectory))),
      },
      testDirectory,
    );
    return { result, fetches: fetch.mock.calls.length };
  } finally {
    vi.unstubAllGlobals();
  }
}

test('task 248: a 403 bot challenge is reported as 人机验证页, once', async () => {
  for (const [body, headers] of [
    [
      '<html><head><title>Just a moment...</title></head><body></body></html>',
      {},
    ],
    [
      '<html><head><title>Vérification de sécurité</title></head><body><p>Un instant</p></body></html>',
      { 'cf-mitigated': 'challenge' },
    ],
  ])
    expect(
      await checkAnswer(body, {
        status: 403,
        statusText: 'Forbidden',
        headers,
      }),
    ).toEqual({
      result: { status: 'failed', detail: '人机验证页', retired: false },
      fetches: 1,
    });
});

test('task 248: other 403 responses are still reported by status', async () => {
  expect(
    await checkAnswer(page('<p>Access denied</p>'), {
      status: 403,
      statusText: 'Forbidden',
    }),
  ).toEqual({
    result: { status: 'failed', detail: 'HTTP 403', retired: false },
    fetches: 1,
  });
});

// Task 253: laws registered at a fixed version, checked against an official
// address that shows the latest one.
const versionRow = {
  id: 'SRC-900、SRC-901 Example Act',
  url: "https://example.gov/versions?$filter=id%20eq%20'A1'&$select=start",
  pattern: '(?<="(?:start|act)":")[^"]+',
  expected: '2026-01-01 A1',
};

// fam.state.gov answers on plain http only; its registered address stays https.
test('task 281: fam.state.gov is read over plain http, other sites as registered', async () => {
  const fetch = vi.fn(async () => new Response('current'));
  vi.stubGlobal('fetch', fetch);
  try {
    for (const url of [
      'https://fam.state.gov/FAM/09FAM/09FAM050207.html',
      'https://travel.state.gov/page',
    ])
      expect(
        await checkEntry(
          { id: 'SRC-900', url, pattern: 'current', expected: 'current' },
          testDirectory,
        ),
      ).toMatchObject({ status: 'unchanged' });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([
      'http://fam.state.gov/FAM/09FAM/09FAM050207.html',
      'https://travel.state.gov/page',
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('task 253: the law version table is parsed, with escaped pipes in the pattern', () => {
  const table = `${register('archived')}
## 法规版本核对

| 法规 | 官方查版本的地址 | 取值正则 | 登记值 | 说明 |
|---|---|---|---|---|
| ${versionRow.id} | <${versionRow.url}> | \`${versionRow.pattern.replace('|', '\\|')}\` | \`${versionRow.expected}\` | 多出一项＝有新修订 |

## 二手来源

| SRC-902 | <https://example.gov/other> |
`;
  expect(parseVersions(table)).toEqual([versionRow]);
  expect(parseRegister(table)).toHaveLength(2);
});

async function checkVersionAnswer(body, init) {
  const fetch = vi.fn(async () => new Response(body, init));
  vi.stubGlobal('fetch', fetch);
  try {
    return await checkEntry(versionRow);
  } finally {
    vi.unstubAllGlobals();
  }
}

test('task 253: a law version row reports a new value, a missing value and a failed fetch', async () => {
  const registered = '[{"start":"2026-01-01","act":"A1"}]';
  expect((await checkVersionAnswer(registered)).status).toBe('unchanged');
  expect(
    await checkVersionAnswer(
      '[{"start":"2026-01-01","act":"A1"},{"start":"2027-07-01","act":"A2"}]',
    ),
  ).toEqual({
    status: 'version',
    detail: '有新版本：登记值 2026-01-01 A1，现值 2026-01-01 A1 2027-07-01 A2',
  });
  expect(await checkVersionAnswer('{"value":[]}')).toEqual({
    status: 'version',
    detail: '取不到版本值：正则没有匹配到内容，登记值 2026-01-01 A1',
  });
  expect(
    await checkVersionAnswer('', { status: 403, statusText: 'Forbidden' }),
  ).toEqual({ status: 'failed', detail: 'HTTP 403', retired: false });
  expect(
    await checkVersionAnswer(
      '<html><head><title>Just a moment...</title></head><body></body></html>',
    ),
  ).toEqual({ status: 'failed', detail: '人机验证页' });
  expect(await checkVersionAnswer('A query falhou!\n')).toEqual({
    status: 'failed',
    detail: '官网数据库查询失败',
    retired: false,
  });
});

test('task 253: a failed law version row gets one second try, after the other rows of its host', async () => {
  const asked = [];
  vi.stubGlobal('fetch', async (url) => {
    const name = url.slice(-1);
    asked.push(name);
    // a never answers, b answers the second time, c the first time.
    return name === 'c' ||
      (name === 'b' && asked.indexOf('b') < asked.length - 1)
      ? new Response('[{"start":"2026-01-01","act":"A1"}]')
      : new Response('', { status: 403, statusText: 'Forbidden' });
  });
  try {
    const results = await checkAll(
      ['a', 'b', 'c'].map((name) => ({
        ...versionRow,
        url: `https://example.gov/${name}`,
      })),
    );
    expect(asked.join('')).toBe('abcab');
    expect(results.map(({ status }) => status)).toEqual([
      'failed',
      'unchanged',
      'unchanged',
    ]);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('task 253: a new law version fails the run, with its address', () => {
  const entries = [e('SRC-1', 'a.gov'), versionRow];
  const { text, exitCode } = report(entries, [
    { status: 'unchanged', detail: '' },
    { status: 'version', detail: '有新版本：登记值 A，现值 B' },
  ]);
  expect(exitCode).toBe(1);
  expect(text).toContain(
    `- ${versionRow.id}: 有新版本：登记值 A，现值 B\n  ${versionRow.url}`,
  );
});

// Reads the table only, like the snapshot test above: a row that is written
// wrongly would otherwise first show up in the weekly run.
test('task 253: every row of the law version table is well formed', () => {
  const text = readFileSync(
    new URL('../../../docs/SOURCES.md', import.meta.url),
    'utf8',
  );
  const registered = new Set(
    Array.from(text.matchAll(/^\| (SRC-\d+) \|/gm), ([, id]) => id),
  );
  const rows = parseVersions(text);
  expect(rows.length).toBeGreaterThan(0);
  for (const { id, url, pattern, expected } of rows) {
    expect(id).toMatch(/^SRC-\d+(?:、SRC-\d+)* \S/);
    for (const [source] of id.matchAll(/SRC-\d+/g))
      expect(registered, id).toContain(source);
    expect(url, id).toMatch(/^https:\/\/[^\s`]+$/);
    expect(() => new RegExp(pattern), id).not.toThrow();
    expect(expected, id).toMatch(/^[^`]+$/);
  }
});
