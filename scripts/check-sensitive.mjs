#!/usr/bin/env node
// Checks for personal or sensitive information before it reaches the public repository.
// Usage: check-sensitive.mjs --staged | --pre-merge | --all | --message <file>
// Exit code 0 when clean, 1 when something is found. Diagnostics are only
// "<file name, masked>:<line> <rule>"; no line content is ever printed.
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, readFileSync, readlinkSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OCTET = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|0{0,2}[1-9]?\\d)';
const PRIVATE_PREFIX =
  '(?:10\\.' + OCTET + '|127\\.' + OCTET + '|169\\.254|192\\.168|172\\.(?:1[6-9]|2\\d|3[01])|' +
  '100\\.(?:6[4-9]|[7-9]\\d|1[01]\\d|12[0-7])|198\\.1[89])';
const PHONE_CONTEXT = /(?:tel:|电话|手机|联系|致电|\+86|phone|mobile|cell|contact|whatsapp|wechat|微信)/i;
const NETWORK_CONTEXT = /(?:dns|resolver|nameserver|fake-?ip|tailscale|tailnet|subnet|网段|子网|解析)/i;
const PATH_END = '(?:\\/|$|(?=[\\s"\'`)\\]>,;]))';

const RULES = [
  // a. Local absolute paths
  { name: 'local-path', re: new RegExp(`(?<![\\w.%:-])\\/Users\\/[^\\s/"'<>\`|*][^/\\r\\n"'<>\`|*]{0,63}?${PATH_END}`, 'g') },
  { name: 'local-path', re: new RegExp(`(?<![\\w.%:-])\\/home\\/(?!runner(?:\\/|$))[^\\s/"'<>\`|*][^/\\r\\n"'<>\`|*]{0,63}?${PATH_END}`, 'g') },
  { name: 'local-path', re: /(?<![A-Za-z])[A-Za-z]:[\\/]{1,2}users[\\/]{1,2}[^\s\\/"'<>`|*?][^\\/\r\n"'<>`|*?]{0,63}?(?:[\\/]|$|(?=[\s"'`)\]>,;]))/gi },
  { name: 'local-path', re: /\/private\/tmp\//gi },
  { name: 'local-path', re: /\/var\/folders\//gi },
  { name: 'local-path', re: /file:\/\/\//gi },
  // b. Email addresses (scp-style Git remotes such as git@host:org/repo are not emails)
  {
    name: 'email',
    re: /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]{1,63}(?:\.[A-Za-z0-9-]{1,63}){0,8}\.[A-Za-z]{2,24}(?![A-Za-z0-9-])/g,
    skip: (hit, line, index) => isAllowedEmail(hit) || isSshUrl(line, index, index + hit.length),
  },
  // c. Credentials
  { name: 'credential', re: /(?<![A-Za-z0-9_])gh[pousr]_[A-Za-z0-9]{36,255}/g },
  { name: 'credential', re: /(?<![A-Za-z0-9_])github_pat_[A-Za-z0-9_]{22,255}/g },
  { name: 'credential', re: /(?<![A-Za-z0-9_-])sk-[A-Za-z0-9_-]{20,200}/g },
  { name: 'credential', re: /(?<![A-Za-z0-9])(?:AKIA|ASIA)[0-9A-Z]{16}(?![A-Za-z0-9])/g },
  { name: 'credential', re: /(?<![A-Za-z0-9])xox[abposr]-[A-Za-z0-9-]{10,200}/g },
  { name: 'credential', re: /(?<![A-Za-z0-9_-])AIza[0-9A-Za-z_-]{35}/g },
  { name: 'credential', re: /(?<![A-Za-z0-9_-])eyJ[A-Za-z0-9_-]{2,2000}\.[A-Za-z0-9_-]{2,4000}\.[A-Za-z0-9_-]{0,1000}/g },
  { name: 'credential', re: /\bBearer[ \t]+[A-Za-z0-9._~+/-]{20,2000}=*/g },
  { name: 'credential', re: /-----BEGIN (?:[A-Z0-9]{1,20} ){0,4}PRIVATE KEY-----/g },
  {
    name: 'credential',
    re: /(?<![A-Za-z0-9_])[A-Za-z0-9_]{0,40}(?:token|secret|password|passwd|api[_-]?key|access[_-]?key)[A-Za-z0-9_]{0,20}["']?[ \t]{0,5}[:=][ \t]{0,5}(?:"[^"\s]{20,200}"|'[^'\s]{20,200}'|[A-Za-z0-9_+/=-]{20,200}(?![\w.(/[-]))/gi,
  },
  // d. Private network addresses, local ports, proxy ports and network fragments
  {
    name: 'private-ip',
    re: new RegExp(
      `(?<![\\d.])(?:10\\.${OCTET}|192\\.168|172\\.(?:1[6-9]|2\\d|3[01])|100\\.(?:6[4-9]|[7-9]\\d|1[01]\\d|12[0-7])|198\\.1[89]|169\\.254)\\.${OCTET}\\.${OCTET}(?![\\d.]*\\d)`,
      'g',
    ),
  },
  { name: 'private-ip', re: /(?<![\w:])(?:fd[0-9a-f]{2}|fe80):[0-9a-f:]{2,39}(?![\w:])/gi },
  { name: 'local-port', re: /(?<![\w.-])(?:127\.0\.0\.1|localhost|\[::1\]|0\.0\.0\.0):\d{1,5}(?!\d)/gi },
  {
    name: 'local-port',
    re: /(?:本机代理|本地代理|local proxy|代理端口|proxy[ _-]?port|socks5?[ _-]?port)[^\n\d]{0,12}?(?<![\w.])\d{2,5}(?![\w.])/gi,
  },
  // Proxy environment variables with any value (NO_PROXY is a bypass list, not a proxy).
  { name: 'proxy', re: /(?<![A-Za-z0-9_])(?:https?|all|ftp|socks5?)_proxy["']?[ \t]{0,3}[:=][ \t]{0,3}["']?[^\s"'`]{2,200}/gi },
  {
    // A private-range fragment (two or three octets, optional CIDR) next to a DNS / subnet word.
    name: 'local-network',
    re: new RegExp(`(?<![\\w.])${PRIVATE_PREFIX}(?:\\.(?:${OCTET}|x|\\*)){0,1}(?:\\/\\d{1,2})?(?![\\w.]*\\d)(?!\\.)`, 'gi'),
    skip: (hit, line, index) =>
      !NETWORK_CONTEXT.test(line.slice(Math.max(0, index - 20), index)) &&
      !NETWORK_CONTEXT.test(line.slice(index + hit.length, index + hit.length + 20)),
  },
  // e. Phone numbers: mainland mobiles (standalone, or with a phone context before an
  // assignment), international numbers with a phone context, and contact-number fields.
  {
    name: 'phone',
    re: /(?<![0-9A-Za-z_.])(?:(?:\+|00)86[ .-]?)?1[3-9]\d(?:[ .-]?\d{4}){2}(?![0-9A-Za-z_]|\.\d)/g,
    skip: (hit, line, index) => {
      const before = line.slice(Math.max(0, index - 24), index);
      return !PHONE_CONTEXT.test(before) && /[=:][ \t]*["']?$/.test(before);
    },
  },
  {
    name: 'phone',
    re: /(?<![\w+])\+[1-9]\d{0,2}(?:[ -]?\(?\d\)?){7,13}(?![\d])/g,
    skip: (hit, line, index) => !PHONE_CONTEXT.test(line.slice(Math.max(0, index - 24), index)),
  },
  {
    name: 'phone',
    re: /(?<![A-Za-z0-9])(?:[A-Za-z0-9]{1,20}[_-])?(?:phone|mobile|contact|tel|telephone|fax|wechat|whatsapp)(?:[_-]?(?:no|num|number))?["']?[ \t]{0,3}[:=][ \t]{0,3}["']?\+?\(?\d[\d ()-]{5,20}\d/gi,
  },
  {
    name: 'phone',
    re: /(?<![A-Za-z0-9])[a-z0-9]{1,20}(?:Phone|Mobile|Contact|Tel|Telephone|Fax)(?:No|Num|Number)?["']?[ \t]{0,3}[:=][ \t]{0,3}["']?\+?\(?\d[\d ()-]{5,20}\d/g,
  },
];

const ALLOWED_EMAILS = new Set([
  'noreply@anthropic.com',
  'noreply@openai.com',
  'noreply@google.com',
  'noreply@github.com',
]);

// Git SSH URLs: ssh://user@host[:port]/path (also git+ssh://, ssh+git://), and the scp-like
// user@host:path / user@host:/path forms.
function isSshUrl(line, start, end) {
  const after = line.slice(end, end + 2);
  if (/(?:^|[^\w+.-])(?:git\+ssh|ssh\+git|ssh):\/\/$/i.test(line.slice(Math.max(0, start - 12), start))) {
    return /^(?:[:/]|$)/.test(after);
  }
  return /^:[\w~./-]/.test(after);
}

function isAllowedEmail(hit) {
  const email = hit.toLowerCase();
  const domain = email.slice(email.indexOf('@') + 1);
  return (
    ALLOWED_EMAILS.has(email) ||
    domain === 'users.noreply.github.com' ||
    domain === 'noreply.gitcode.com' ||
    ['example.com', 'example.org'].some((d) => domain === d || domain.endsWith(`.${d}`))
  );
}

// File signatures of binary formats whose content is not checked.
const MAGIC = [
  [0, '89504e47'], // png
  [0, 'ffd8ff'], // jpeg
  [0, '47494638'], // gif
  [0, '4f676753'], // ogg
  [0, '664c6143'], // flac
  [0, '494433'], // mp3 (id3)
  [0, '25504446'], // pdf
  [0, '504b0304'], // zip, woff-less office
  [0, '1f8b'], // gzip
  [0, '774f4646'], // woff
  [0, '774f4632'], // woff2
  [0, '00010000'], // ttf
  [0, '4f54544f'], // otf
  [0, '0061736d'], // wasm
  [0, '00000100'], // ico
  [0, '377abcaf271c'], // 7z
  [4, '66747970'], // mp4 / avif / heic (ftyp)
];

function isKnownBinary(buf) {
  if (buf.length >= 12 && buf.toString('latin1', 0, 4) === 'RIFF') return true; // wav / webp / avi
  return MAGIC.some(([at, hex]) => buf.subarray(at, at + hex.length / 2).toString('hex') === hex);
}

function git(args, input) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 30, input });
}

// policy-sources/ holds official source snapshots: file names are checked, contents are not.
function contentExcluded(path) {
  return path.startsWith('policy-sources/');
}

// { text } for anything that decodes as text, { skip } for known binary formats (by content),
// { unscannable } otherwise.
function decode(buf) {
  if (buf[0] === 0xff && buf[1] === 0xfe) return { text: buf.subarray(2).toString('utf16le') };
  if (buf[0] === 0xfe && buf[1] === 0xff) return { text: Buffer.from(buf.subarray(2)).swap16().toString('utf16le') };
  if (isKnownBinary(buf)) return { skip: true };
  const head = buf.subarray(0, 4000);
  if (head.length >= 4 && head.length % 2 === 0) {
    let even = 0;
    let odd = 0;
    for (let i = 0; i < head.length; i++) if (head[i] === 0) i % 2 ? odd++ : even++;
    const half = head.length / 2;
    if (odd >= half * 0.9 && even < half * 0.1) return { text: buf.toString('utf16le') };
    if (even >= half * 0.9 && odd < half * 0.1) return { text: Buffer.from(buf).swap16().toString('utf16le') };
  }
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(buf) };
  } catch {
    return { unscannable: true };
  }
}

function loadDenylist(commonDir) {
  const items = (process.env.SENSITIVE_DENYLIST ?? '').split(/[,\n]/);
  const file = join(commonDir, 'info', 'sensitive-denylist');
  if (existsSync(file)) {
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      if (!line.trim().startsWith('#')) items.push(line);
    }
  }
  return items
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'giu'));
}

function globToRegExp(glob) {
  let re = '';
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === '*' && glob[i + 1] === '*') {
      re += '.*';
      i++;
      if (glob[i + 1] === '/') i++;
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${re}$`);
}

// Each line: "<rule name><TAB><file glob><TAB><regex for the hit content>". No line numbers.
function parseAllowlist(text) {
  return text
    .split('\n')
    .filter((line) => !line.startsWith('#') && line.split('\t').length >= 3)
    .map((line) => {
      const [rule, glob, ...rest] = line.split('\t');
      return { rule: rule.trim(), file: globToRegExp(glob.trim()), re: new RegExp(rest.join('\t')) };
    });
}

export function findHits(text, denylist = [], raw = false) {
  const hits = [];
  for (const rule of RULES) {
    for (const m of text.matchAll(rule.re)) {
      if (!raw && rule.skip?.(m[0], text, m.index)) continue;
      hits.push({ rule: rule.name, start: m.index, end: m.index + m[0].length, text: m[0] });
    }
  }
  denylist.forEach((re, i) => {
    for (const m of text.matchAll(re)) {
      hits.push({ rule: 'denylist', label: `拒绝清单第 ${i + 1} 项`, start: m.index, end: m.index + m[0].length, text: '' });
    }
  });
  return hits;
}

// One normalised variant of a line: %XX escapes and HTML character references decoded,
// NFKC (full-width forms) applied, zero-width characters and soft hyphens removed.
function percentDecode(text) {
  return text.replace(/(?:%[0-9A-Fa-f]{2})+/g, (m) => {
    try {
      return decodeURIComponent(m);
    } catch {
      return m;
    }
  });
}

// One normalised variant of a line: %XX escapes (twice, for double encoding) and HTML
// character references decoded, "[at]" / "[dot]" spelled out, NFKC (full-width forms)
// applied, zero-width characters and soft hyphens removed.
function normalise(text) {
  return percentDecode(percentDecode(text))
    .replace(/&#(x[0-9a-f]{1,6}|\d{1,7});/gi, (m, n) => {
      const code = n[0].toLowerCase() === 'x' ? parseInt(n.slice(1), 16) : Number(n);
      return code <= 0x10ffff ? String.fromCodePoint(code) : m;
    })
    .replace(/&commat;/gi, '@')
    .replace(/[ \t]{0,3}[[({][ \t]{0,3}at[ \t]{0,3}[\])}][ \t]{0,3}/gi, '@')
    .replace(/[ \t]{0,3}[[({][ \t]{0,3}dot[ \t]{0,3}[\])}][ \t]{0,3}/gi, '.')
    .normalize('NFKC')
    .replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '');
}

const hitKey = (h) => `${h.rule}\0${h.label ?? h.text}`;

// Hits of one line, plus hits that only appear in its normalised variant.
function lineHits(line, denylist) {
  const hits = findHits(line, denylist);
  const variant = normalise(line);
  if (variant !== line) {
    const seen = new Set(hits.map(hitKey));
    for (const h of findHits(variant, denylist)) {
      if (!seen.has(hitKey(h))) hits.push({ ...h, decoded: true });
    }
  }
  return hits;
}

// Hits that only exist when a line is joined with the next one (values wrapped across lines).
function crossHits(lines, denylist) {
  const out = [];
  for (let i = 0; i + 1 < lines.length; i++) {
    const a = lines[i].trimEnd();
    const b = lines[i + 1].trimStart();
    if (!a || !b) continue;
    const ownA = findHits(a, denylist, true);
    const ownB = findHits(b, denylist, true);
    for (const h of findHits(a + b, denylist)) {
      if (h.start >= a.length || h.end <= a.length) continue;
      const same = (o) => o.rule === h.rule && o.label === h.label;
      if (ownA.some((o) => same(o) && o.end > h.start) || ownB.some((o) => same(o) && o.start < h.end - a.length)) continue;
      out.push({ ...h, line: i + 1 });
    }
  }
  return out;
}

const splitLines = (text) => text.split(/\r?\n/);

// Indexes of `items` whose key is not matched by an item of `old` (multiset difference).
function newIndexes(items, old, key) {
  const count = new Map();
  for (const o of old) count.set(key(o), (count.get(key(o)) ?? 0) + 1);
  const out = new Set();
  items.forEach((it, i) => {
    const c = count.get(key(it)) ?? 0;
    if (c > 0) count.set(key(it), c - 1);
    else out.add(i);
  });
  return out;
}

const intersect = (sets) => new Set([...sets[0]].filter((x) => sets.every((s) => s.has(x))));

// Scans `text`. `oldTexts` (one per parent) limits findings to content new against every
// parent: lines by multiset difference, wrapped-value hits by hit-set difference.
function scanText(file, text, oldTexts, denylist, out) {
  const lines = splitLines(text);
  let newLines = null;
  let newCross = null;
  const cross = crossHits(lines, denylist);
  if (oldTexts) {
    newLines = intersect(oldTexts.map((old) => newIndexes(lines, splitLines(old), (l) => l)));
    newCross = intersect(oldTexts.map((old) => newIndexes(cross, crossHits(splitLines(old), denylist), hitKey)));
  }
  lines.forEach((line, i) => {
    if (newLines && !newLines.has(i)) return;
    for (const h of lineHits(line, denylist)) out.push({ file, line: i + 1, rule: h.rule, label: h.label, text: h.text });
  });
  cross.forEach((h, i) => {
    if (!newCross || newCross.has(i)) out.push({ file, line: h.line, rule: h.rule, label: h.label, text: h.text });
  });
}

function scanName(file, denylist, out) {
  for (const h of lineHits(file, denylist)) out.push({ file, line: 0, rule: h.rule, label: h.label, text: h.text });
}

// Masks every path segment that has a hit (raw or decoded); if a hit only appears across
// segments, the whole path is masked.
function maskedName(file, denylist) {
  if (lineHits(file, denylist).length === 0) return file;
  const parts = file.split('/').map((seg) => (lineHits(seg, denylist).length ? '***' : seg));
  return parts.includes('***') ? parts.join('/') : '***';
}

function catFiles(specs) {
  // git cat-file --batch: "<sha> <type> <size>\n<content>\n" or "<spec> missing\n"
  if (specs.length === 0) return [];
  const buf = execFileSync('git', ['cat-file', '--batch'], { input: specs.join('\n') + '\n', maxBuffer: 1 << 30 });
  const result = [];
  let pos = 0;
  for (let k = 0; k < specs.length; k++) {
    const nl = buf.indexOf(0x0a, pos);
    const header = buf.subarray(pos, nl).toString('utf8');
    pos = nl + 1;
    const size = Number(header.split(' ')[2]);
    if (header.endsWith(' missing') || Number.isNaN(size)) {
      result.push(null);
      continue;
    }
    result.push(buf.subarray(pos, pos + size));
    pos += size + 1;
  }
  return result;
}

const ZERO = /^0+$/;

// Parents of the commit being made: HEAD (or the empty tree) plus MERGE_HEAD entries.
function commitParents() {
  const parents = [];
  try {
    parents.push(git(['rev-parse', '-q', '--verify', 'HEAD^{commit}']).trim());
  } catch {
    parents.push(git(['hash-object', '-t', 'tree', '--stdin'], '').trim());
  }
  const mergeHead = git(['rev-parse', '--git-path', 'MERGE_HEAD']).trim();
  if (existsSync(mergeHead)) parents.push(...readFileSync(mergeHead, 'utf8').split('\n').filter(Boolean));
  return parents;
}

function rawDiff(parent) {
  // :oldmode newmode oldsha newsha status \0 path [\0 newpath] \0
  const fields = git(['diff-index', '--cached', '--raw', '-z', '-M', '--no-abbrev', '--diff-filter=ACMRT', parent]).split('\0');
  const entries = new Map();
  for (let i = 0; i < fields.length - 1; ) {
    const [oldMode, newMode, oldSha, newSha, status] = fields[i].slice(1).split(' ');
    const twoPaths = status[0] === 'R' || status[0] === 'C';
    const oldPath = fields[i + 1];
    const path = twoPaths ? fields[i + 2] : oldPath;
    i += twoPaths ? 3 : 2;
    entries.set(path, { oldMode, newMode, oldSha, newSha, oldPath, newName: 'ACR'.includes(status[0]) });
  }
  return entries;
}

function scanStaged(denylist, out) {
  const diffs = commitParents().map(rawDiff);
  // Only paths changed against every parent can hold content that is new to the commit.
  const paths = [...diffs[0].keys()].filter((p) => diffs.every((d) => d.has(p)));
  const shas = new Set();
  for (const p of paths) for (const d of diffs) shas.add(d.get(p).newSha).add(d.get(p).oldSha);
  const list = [...shas].filter((s) => !ZERO.test(s));
  const blobs = new Map(catFiles(list).map((b, k) => [list[k], b]));
  const textOf = (sha, mode, path) => {
    if (ZERO.test(sha) || mode === '160000' || contentExcluded(path)) return '';
    return decode(blobs.get(sha) ?? Buffer.alloc(0)).text ?? '';
  };

  for (const path of paths) {
    const entries = diffs.map((d) => d.get(path));
    if (entries.every((e) => e.newName)) scanName(path, denylist, out);
    const { newMode, newSha } = entries[0];
    if (newMode === '160000' || contentExcluded(path)) continue;
    const decoded = decode(blobs.get(newSha) ?? Buffer.alloc(0));
    if (decoded.skip) continue;
    if (decoded.unscannable) {
      out.push({ file: path, line: 0, rule: 'unscannable', text: '' });
      continue;
    }
    const olds = entries.map((e) => textOf(e.oldSha, e.oldMode, e.oldPath));
    scanText(path, decoded.text, olds, denylist, out);
  }
}

function scanAll(topLevel, denylist, out) {
  for (const file of git(['ls-files', '-z']).split('\0').filter(Boolean)) {
    scanName(file, denylist, out);
    if (contentExcluded(file)) continue;
    const path = join(topLevel, file);
    const st = lstatSync(path, { throwIfNoEntry: false });
    if (!st) continue;
    let decoded;
    if (st.isSymbolicLink()) decoded = { text: readlinkSync(path) };
    else if (st.isFile()) decoded = decode(readFileSync(path));
    else continue;
    if (decoded.skip) continue;
    if (decoded.unscannable) {
      out.push({ file, line: 0, rule: 'unscannable', text: '' });
      continue;
    }
    scanText(file, decoded.text, null, denylist, out);
  }
}

// The commit message as Git will store it. Git runs commit-msg before cleanup; the hook
// knows whether an editor ran (Git sets GIT_EDITOR=: when it does not) and the configured
// commit.cleanup, but not a --cleanup= option on the command line, which is not covered.
// Mode: commit.cleanup, else "strip" with an editor and "whitespace" without one.
//   strip: comment lines (core.commentChar) are dropped, as `git stripspace --strip-comments`
//     does; with an editor, the block Git writes for `commit -v` (cut line, two comment
//     lines, then a diff, comments or nothing) is dropped as well.
//   scissors: with an editor, everything from the cut line on is dropped; comments are kept.
//   whitespace, verbatim: everything is kept.
function messageText(path) {
  const raw = readFileSync(path, 'utf8');
  const editor = process.env.GIT_EDITOR !== ':';
  let mode = gitConfig('commit.cleanup');
  if (!mode || mode === 'default') mode = editor ? 'strip' : 'whitespace';
  if (mode !== 'strip' && mode !== 'scissors') return raw;
  const cc = gitConfig('core.commentString') || gitConfig('core.commentChar') || '#';
  const cut = `${cc} ------------------------ >8 ------------------------`;
  let lines = raw.split('\n');
  if (editor && mode === 'scissors') {
    const at = lines.indexOf(cut);
    if (at !== -1) lines = lines.slice(0, at);
  }
  if (mode === 'strip') {
    if (editor) {
      const at = lines.findIndex((l, i) => {
        const next = lines[i + 3];
        return (
          l === cut &&
          lines[i + 1]?.startsWith(cc) &&
          lines[i + 2]?.startsWith(cc) &&
          (next === undefined || next === '' || next.startsWith('diff --git ') || next.startsWith(cc))
        );
      });
      if (at !== -1) lines = lines.slice(0, at);
    }
    lines = lines.filter((l) => !l.startsWith(cc));
  }
  return lines.join('\n');
}

function gitConfig(key) {
  try {
    return git(['config', '--get', key]).trim();
  } catch {
    return '';
  }
}

function main(argv) {
  const mode = argv[0];
  if (!['--staged', '--pre-merge', '--all', '--message'].includes(mode) || (mode === '--message' && !argv[1])) {
    console.error('usage: check-sensitive.mjs --staged | --pre-merge | --all | --message <file>');
    return 2;
  }
  const topLevel = git(['rev-parse', '--show-toplevel']).trim();
  const commonDir = resolve(git(['rev-parse', '--git-common-dir']).trim());
  const denylist = loadDenylist(commonDir);
  const merging = existsSync(git(['rev-parse', '--git-path', 'MERGE_HEAD']).trim());

  // --all trusts the checked-out allowlist; the hook modes use the staged one, falling back
  // to the copy next to this script (the hook copy) on branches without one.
  const allowPath = 'scripts/sensitive-allowlist.txt';
  let allowText = null;
  if (mode === '--all') {
    if (existsSync(join(topLevel, allowPath))) allowText = readFileSync(join(topLevel, allowPath), 'utf8');
  } else {
    allowText = catFiles([`:${allowPath}`])[0]?.toString('utf8') ?? null;
  }
  const beside = join(dirname(fileURLToPath(import.meta.url)), 'sensitive-allowlist.txt');
  if (allowText === null && existsSync(beside)) allowText = readFileSync(beside, 'utf8');
  const allowlist = parseAllowlist(allowText ?? '');

  const found = [];
  if (mode === '--all') scanAll(topLevel, denylist, found);
  // pre-merge-commit runs before Git writes MERGE_HEAD, so an automatic merge has only one
  // known parent there; its content is checked by commit-msg, which runs after MERGE_HEAD exists.
  else if (mode === '--staged' || (mode === '--pre-merge' && merging)) scanStaged(denylist, found);
  else if (mode === '--message') {
    scanText('commit-message', messageText(argv[1]), null, denylist, found);
    if (merging) scanStaged(denylist, found);
  }

  let count = 0;
  for (const f of found) {
    if (f.rule !== 'denylist' && allowlist.some((a) => a.rule === f.rule && a.file.test(f.file) && a.re.test(f.text))) {
      continue;
    }
    count++;
    const line = f.line > 0 ? f.line : f.rule === 'unscannable' ? '(内容)' : '(文件名)';
    console.log(`${maskedName(f.file, denylist)}:${line} ${f.label ?? f.rule}`);
  }
  if (count > 0) {
    console.error(
      `\n敏感信息检查：发现 ${count} 处疑似个人信息或敏感信息（见上，只列位置与规则）。` +
        '\n真的敏感就改掉；确属误报才在 scripts/sensitive-allowlist.txt 加最窄的放行条目。不要用 --no-verify 绕过。',
    );
    return 1;
  }
  return 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  process.exitCode = main(process.argv.slice(2));
}
