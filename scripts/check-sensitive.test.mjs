// Run with: node --test scripts/
// Fixtures are built by string concatenation so this file itself passes the check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findHits } from './check-sensitive.mjs';

const scriptsDir = fileURLToPath(new URL('.', import.meta.url));
const script = join(scriptsDir, 'check-sensitive.mjs');

const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('GIT_')));
Object.assign(env, {
  GIT_CONFIG_GLOBAL: '/dev/null',
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_AUTHOR_NAME: 'Test',
  GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test',
  GIT_COMMITTER_EMAIL: 'test@example.com',
  SENSITIVE_DENYLIST: '',
});

// Per-process git settings without writing any git config file.
function gitEnv(pairs) {
  const out = { GIT_CONFIG_COUNT: String(pairs.length) };
  pairs.forEach(([k, v], i) => Object.assign(out, { [`GIT_CONFIG_KEY_${i}`]: k, [`GIT_CONFIG_VALUE_${i}`]: v }));
  return out;
}

function run(cmd, args, cwd, extraEnv = {}) {
  return spawnSync(cmd, args, { cwd, env: { ...env, ...extraEnv }, encoding: 'utf8' });
}

function git(cwd, ...args) {
  const r = run('git', args, cwd);
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

function write(dir, name, content) {
  mkdirSync(join(dir, name, '..'), { recursive: true });
  writeFileSync(join(dir, name), content);
}

function repo(files = {}, allowlist = '') {
  const dir = mkdtempSync(join(tmpdir(), 'sensitive-'));
  git(dir, 'init', '-q', '-b', 'main');
  write(dir, 'scripts/sensitive-allowlist.txt', allowlist);
  for (const [name, content] of Object.entries(files)) write(dir, name, content);
  git(dir, 'add', '-A');
  return dir;
}

function check(dir, args, extraEnv) {
  return run(process.execPath, [script, ...args], dir, extraEnv);
}

const DIAGNOSTIC = /^\S+:(?:\d+|\(文件名\)|\(内容\)) (?:[a-z-]+|拒绝清单第 \d+ 项)$/;

// "<file>:<line> <rule>" of each diagnostic; also asserts that nothing else is printed.
function rules(r) {
  const lines = r.stdout.split('\n').filter(Boolean);
  for (const l of lines) assert.match(l, DIAGNOSTIC);
  return lines.map((l) => l.split(' ').slice(0, 2).join(' '));
}

const U = '/Us' + 'ers/';
const MAIL = 'audit' + '@' + 'fixture.invalid';
// Synthetic numbers: a mainland mobile made of zeros, and UK numbers from Ofcom's drama ranges.
const MOBILE = '13' + '0'.repeat(9);
const BAD = {
  'local-path': [
    U + 'alice/project/a.ts',
    'cd ' + U + 'audit-person',
    '/ho' + 'me/alice/project/',
    'C:\\' + 'Users\\alice\\project',
    'c:\\' + 'users\\audit\\x',
    'C:\\' + 'Users\\Audit Person\\x',
    'D:/' + 'Users/audit/x',
    U + '测试/work/',
    '/priv' + 'ate/tmp/run-1/log',
    '/va' + 'r/folders/xy/T/a',
    'fi' + 'le:///tmp/x.html',
    'FI' + 'LE:///tmp/x.html',
  ],
  email: ['alice' + '@' + 'corp.invalid', 'Bob.Smith' + '@' + 'mail.example.invalid', MAIL, 'mail git' + '@github.com today'],
  credential: [
    'gh' + 'p_' + 'a'.repeat(36),
    'gh' + 'o_' + 'B'.repeat(36),
    'github' + '_pat_' + 'C'.repeat(30),
    's' + 'k-' + 'd'.repeat(32),
    'AK' + 'IA' + 'ABCDEFGHIJKLMNOP',
    'xo' + 'xb-' + '1234567890-abc',
    'AI' + 'za' + 'e'.repeat(35),
    'ey' + 'JhbGciOiJIUzI1NiJ9.' + 'ey' + 'JzdWIiOiIxMjM0In0.' + 'f'.repeat(20),
    'ey' + 'JhbGciOiJub25lIn0.' + 'e30.',
    '-----BEGIN RSA ' + 'PRIVATE KEY-----',
    'pass' + 'word = "' + 'g'.repeat(24) + '"',
    'GITHUB_TO' + "KEN: '" + 'h'.repeat(30) + "'",
    'API_' + 'KEY=abcdefghijklmnopqrstuvwxyz',
  ],
  'private-ip': ['10' + '.1.2.3', '192' + '.168.0.10', '172' + '.20.1.1', '100' + '.100.5.6', '198' + '.18.0.1', 'DNS resolver: 169' + '.254.43.7'],
  'local-port': [
    'http://127' + '.0.0.1:3000/',
    'proxy local' + 'host:7890',
    'http://[::' + '1]:7890/',
    '本机代理 7' + '890 都是',
    'proxy port 7' + '890',
  ],
  proxy: [
    'export https_proxy=7' + '890',
    'HTTPS_' + 'PROXY=http://proxy.example.org:3128',
    'http_' + 'proxy: "socks5://gw:1080"',
    'ALL_' + 'PROXY=socks5h://gw:1080',
  ],
  'local-network': ['Tailscale / 100' + '.100 DNS', 'resolver 10' + '.0.x', 'DNS 网段 172' + '.20', '子网 192' + '.168.3/24'],
  phone: [
    'call ' + MOBILE + ' now',
    '电话' + MOBILE,
    '手机 1' + '39 0000 0000',
    'tel:1' + '39-0000-0000',
    '+86 ' + MOBILE,
    'phone=' + MOBILE,
    'phone: +44 7' + '700 900123',
    'contact_number = "' + MOBILE + '"',
    'userPhone: 020 7' + '946 0000',
    'Contact phone: (020) 7' + '946 0000',
  ],
};
const CLEAN = [
  '/ho' + 'me/runner/work/repo/',
  'https://gov.example/home/page/',
  'see /Us' + 'ers/<name>/ placeholder',
  'macOS /Us' + 'ers/ 目录',
  'noreply' + '@anthropic.com',
  'noreply' + '@openai.com',
  'noreply' + '@google.com',
  'noreply' + '@github.com',
  '12345+bot' + '@users.noreply.github.com',
  'someone' + '@noreply.gitcode.com',
  'alice' + '@example.com',
  'bob' + '@docs.example.org',
  'git clone git' + '@github.com:org/repo.git',
  'git clone ssh://git' + '@github.com/org/repo.git',
  'git clone ssh://deploy' + '@git.example.invalid:2222/org/repo.git',
  'git clone git' + '@github.com:/org/repo.git',
  'NO_' + 'PROXY=localhost,.internal',
  'pnpm' + '@10.34.4',
  'task-' + 'x'.repeat(30),
  'password = "short"',
  'const token = getTokenFromStorageForUser(id);',
  '8.8.8.8 172' + '.32.0.1 100' + '.63.1.1 v1.10.0 10' + '.999.44.555',
  '127' + '.0.0.1',
  '12' + '0'.repeat(9) + ' ' + MOBILE + '0 ab' + MOBILE + 'cd',
  'threshold=' + MOBILE,
  '"amount": ' + MOBILE + ',',
  'hotel = 1234567',
  'DNS TTL 300 秒',
  '100' + '.100 元',
  'proxy 中间件 200 个；代理人代办（§ 80）',
  '+10 000 000 元',
];

for (const [rule, samples] of Object.entries(BAD)) {
  test(`--all reports ${rule} by position and rule only`, () => {
    const dir = repo({ 'doc.md': `intro\n\n${samples.join('\n\n')}\n` });
    const r = check(dir, ['--all']);
    assert.equal(r.status, 1);
    const got = rules(r);
    assert.ok(got.every((g) => g.endsWith(` ${rule}`)), r.stdout);
    assert.deepEqual([...new Set(got)], samples.map((_, i) => `doc.md:${3 + 2 * i} ${rule}`));
  });
}

test('--all passes allowed values and false-positive shapes', () => {
  const dir = repo({ 'doc.md': CLEAN.join('\n\n') });
  const r = check(dir, ['--all']);
  assert.equal(r.status, 0, r.stdout);
});

test('URL-encoded and line-wrapped values are found', () => {
  const enc = '%2FUs' + 'ers%2Faudit%2Fx';
  const encMail = 'audit' + '%40fixture.invalid';
  const dir = repo({ 'doc.md': `${enc}\n\n${encMail}\n\nwrite to audit@\nfixture.invalid today\n` });
  assert.deepEqual(rules(check(dir, ['--all'])), ['doc.md:1 local-path', 'doc.md:3 email', 'doc.md:5 email']);
});

test('diagnostics never print line content (review124-1 issue 1, review124-2 issue 2)', () => {
  const secret = 'gh' + 'p_' + 'Q'.repeat(30) + 'TAILSECRET' + 'q'.repeat(10);
  const term = 'zorblax';
  const dir = repo({
    'a.md': `x ${secret} and ${term} and ${secret}\n`,
    'b.md': `${'İ'.repeat(20)}${term.toUpperCase()} end\n`,
    'c.md': 'a%' + '40b.invalid 10' + '.1.2.3\n',
    'd.md': '192' + '.168.0.10 a@\nb.invalid\n',
  });
  const r = check(dir, ['--all'], { SENSITIVE_DENYLIST: term });
  assert.deepEqual(rules(r), [
    'a.md:1 credential',
    'a.md:1 credential',
    'a.md:1 拒绝清单第',
    'b.md:1 拒绝清单第',
    'c.md:1 private-ip',
    'c.md:1 email',
    'd.md:1 private-ip',
    'd.md:1 email',
  ]);
  assert.ok(!/zorblax/i.test(r.stdout + r.stderr), r.stdout);
});

test('long lines scan quickly, including dense hits', () => {
  const lines = [
    'a'.repeat(64000),
    'a.'.repeat(32000),
    '1'.repeat(64000),
    '%41'.repeat(21000),
    'eyJ' + 'a'.repeat(64000),
    'token' + '_'.repeat(64000),
    'a@'.repeat(32000),
    ('x' + '@' + 'b.invalid 10' + '.1.2.3 ').repeat(3000),
  ];
  for (const line of lines) {
    const t = performance.now();
    findHits(line);
    assert.ok(performance.now() - t < 300, `slow on ${line.slice(0, 8)}…`);
  }
});

test('file names are always checked, URL-decoded and masked; policy-sources contents are not', () => {
  const dir = repo({
    [`policy-sources/${MAIL}.txt`]: 'x',
    ['policy-sources/audit%' + '40fixture.invalid.txt']: 'x',
    'policy-sources/b.txt': MAIL,
  });
  const r = check(dir, ['--all']);
  assert.deepEqual(rules(r), ['policy-sources/***:(文件名) email', 'policy-sources/***:(文件名) email']);
  assert.ok(!r.stdout.includes('audit'), r.stdout);
});

test('a hit in a parent directory masks that segment (review124-3 issue 1)', () => {
  const dir = repo({
    ['docs/audit%' + '40fixture.invalid/README.md']: 'x',
    [`docs/${MAIL}/notes.md`]: 'x',
  });
  const r = check(dir, ['--all']);
  assert.deepEqual(r.stdout.trim().split('\n'), [
    'docs/***/README.md:(文件名) email',
    'docs/***/notes.md:(文件名) email',
  ]);
  assert.ok(!/audit|%40|fixture/.test(r.stdout), r.stdout);
});

test('pnpm-lock.yaml contents are checked', () => {
  const dir = repo({ 'pnpm-lock.yaml': `a: ${MAIL}\n` });
  assert.deepEqual(rules(check(dir, ['--all'])), ['pnpm-lock.yaml:1 email']);
});

test('binary detection uses content, not the extension (review124-2 issue 6)', () => {
  const utf16 = Buffer.from(`x ${MAIL}\n`, 'utf16le');
  const png = Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.from([0, 0xff]), Buffer.from(MAIL)]);
  const dir = repo({
    'nul.txt': Buffer.concat([Buffer.from('a\0'), Buffer.from(MAIL)]),
    'bom16le.txt': Buffer.concat([Buffer.from([0xff, 0xfe]), utf16]),
    'bom16be.txt': Buffer.concat([Buffer.from([0xfe, 0xff]), Buffer.from(utf16).swap16()]),
    'plain16le.txt': utf16,
    'blob.dat': Buffer.from([0xff, 0x00, 0xc3, 0x28, 0x80]),
    'sample.png': `${MAIL}\n`,
    'real.png': png,
    'real.dat': png,
  });
  assert.deepEqual(rules(check(dir, ['--all'])), [
    'blob.dat:(内容) unscannable',
    'bom16be.txt:1 email',
    'bom16le.txt:1 email',
    'nul.txt:1 email',
    'plain16le.txt:1 email',
    'sample.png:1 email',
  ]);
});

test('allowlist: rule + file glob + hit regex; denylist cannot be allowed', () => {
  const ip = BAD['private-ip'][0];
  const dir = repo(
    { 'docs/a.md': `${ip} and 10` + '.1.2.4', 'b.md': ip, 'docs/c.md': 'zorblax' },
    `# comment\nprivate-ip\tdocs/*.md\t^10\\.1\\.2\\.3$\ndenylist\t**\t.*\n`,
  );
  const r = check(dir, ['--all'], { SENSITIVE_DENYLIST: 'zorblax' });
  assert.deepEqual(rules(r), ['b.md:1 private-ip', 'docs/a.md:1 private-ip', 'docs/c.md:1 拒绝清单第']);
});

test('--staged checks only new lines and new names', () => {
  const dir = repo({ 'old.md': `${MAIL}\nkeep\n` });
  git(dir, 'commit', '-q', '-m', 'init');
  write(dir, 'old.md', `${MAIL}\nkeep\nclean line\n`);
  git(dir, 'add', 'old.md');
  assert.equal(check(dir, ['--staged']).status, 0);

  write(dir, 'old.md', `keep\nclean line\nnew ${MAIL}\n`);
  write(dir, 'unstaged.md', MAIL);
  git(dir, 'add', 'old.md');
  const r = check(dir, ['--staged']);
  assert.deepEqual(rules(r), ['old.md:3 email']);
  assert.match(r.stderr, /--no-verify/);

  git(dir, 'reset', '-q');
  write(dir, 'old.md', 'keep\n');
  git(dir, 'add', 'old.md');
  assert.equal(check(dir, ['--staged']).status, 0, 'deleting a sensitive line passes');

  const name = 'notes-' + MOBILE + '.md';
  write(dir, name, 'clean');
  git(dir, 'add', name);
  assert.deepEqual(rules(check(dir, ['--staged'])), ['***:(文件名) phone']);
});

test('--staged reads blobs, not diff text', () => {
  const dir = repo({ 'x.md': 'x\n' });
  git(dir, 'commit', '-q', '-m', 'init');
  write(dir, 'sample.md', `++ sample\n${MAIL}\n`);
  git(dir, 'add', 'sample.md');
  assert.deepEqual(rules(check(dir, ['--staged'])), ['sample.md:2 email']);
});

test('--staged finds wrapped values made by reordering or deleting lines (review124-2 issue 5)', () => {
  const dir = repo({ 'w.md': 'audit@\nblank\nfixture.invalid\n', 'keep.md': 'audit@\nfixture.invalid\n' });
  git(dir, 'commit', '-q', '-m', 'init');
  write(dir, 'w.md', 'audit@\nfixture.invalid\nblank\n');
  write(dir, 'keep.md', 'audit@\nfixture.invalid\nmore\n');
  git(dir, 'add', '-A');
  assert.deepEqual(rules(check(dir, ['--staged'])), ['w.md:1 email'], 'reorder; existing wrap passes');
  write(dir, 'w.md', 'audit@\nfixture.invalid\n');
  git(dir, 'add', '-A');
  assert.deepEqual(rules(check(dir, ['--staged'])), ['w.md:1 email'], 'middle line deleted');
});

test('--staged checks type changes and files moved out of policy-sources', () => {
  const dir = repo({ 'policy-sources/p.txt': `${MAIL}\n`, 'clean.md': 'ok\n' });
  symlinkSync('x.md', join(dir, 'link.md'));
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'init');

  rmSync(join(dir, 'link.md'));
  write(dir, 'link.md', `${MAIL}\n`);
  git(dir, 'add', 'link.md');
  assert.deepEqual(rules(check(dir, ['--staged'])), ['link.md:1 email']);
  git(dir, 'reset', '-q', '--hard');

  git(dir, 'mv', 'policy-sources/p.txt', 'docs-p.txt');
  assert.deepEqual(rules(check(dir, ['--staged'])), ['docs-p.txt:1 email']);
  git(dir, 'reset', '-q', '--hard');

  git(dir, 'mv', 'clean.md', 'renamed.md');
  assert.equal(check(dir, ['--staged']).status, 0);
});

test('--staged uses the staged allowlist, not the working tree copy', () => {
  const dir = repo({ 'x.md': 'x\n' });
  git(dir, 'commit', '-q', '-m', 'init');
  write(dir, 'a.md', `${BAD['private-ip'][0]}\n`);
  git(dir, 'add', 'a.md');
  write(dir, 'scripts/sensitive-allowlist.txt', 'private-ip\ta.md\t.*\n');
  assert.equal(check(dir, ['--staged']).status, 1, 'unstaged allowlist is ignored');
  git(dir, 'add', 'scripts/sensitive-allowlist.txt');
  assert.equal(check(dir, ['--staged']).status, 0, 'staged allowlist applies');
});

test('--pre-merge defers to commit-msg while MERGE_HEAD does not exist yet', () => {
  const dir = repo({ 'x.md': 'x\n' });
  git(dir, 'commit', '-q', '-m', 'init');
  write(dir, 'a.md', `${MAIL}\n`);
  git(dir, 'add', 'a.md');
  assert.equal(check(dir, ['--pre-merge']).status, 0);
  assert.equal(check(dir, ['--staged']).status, 1);
});

test('--message checks what Git saves: -m keeps # lines, editor strip drops them (review124-3 issue 2)', () => {
  const dir = repo();
  const msg = join(dir, 'MSG');
  const trailer = 'Co-Authored-By: Claude Opus 5.5 <noreply' + '@anthropic.com>';
  const cut = '# ------------------------ >8 ------------------------';
  const gitBlock = `${cut}\n# Do not modify or remove the line above.\n# Everything below it will be ignored.\n`;
  const noEditor = { GIT_EDITOR: ':' };
  const status = `# Changes to be committed:\n#\tdeleted:    docs/${MAIL}.md\n#\n`;

  // -m / -F (no editor): default cleanup is whitespace, so # lines are saved and checked.
  writeFileSync(msg, `Docs: x\n\n# ${MAIL}\n${trailer}\n`);
  assert.deepEqual(rules(check(dir, ['--message', msg], noEditor)), ['commit-message:3 email']);
  // ... unless commit.cleanup=strip, which Git also applies to -m.
  assert.equal(check(dir, ['--message', msg], { ...noEditor, ...gitEnv([['commit.cleanup', 'strip']]) }).status, 0);

  // Editor with the default strip cleanup: comment lines (the status template) are dropped.
  writeFileSync(msg, `Docs: remove old file\n\n${trailer}\n${status}`);
  assert.equal(check(dir, ['--message', msg]).status, 0);
  assert.equal(check(dir, ['--message', msg], noEditor).status, 1);
  // Editor with commit.cleanup=whitespace or verbatim keeps them.
  for (const mode of ['whitespace', 'verbatim']) {
    assert.equal(check(dir, ['--message', msg], gitEnv([['commit.cleanup', mode]])).status, 1, mode);
  }
  // core.commentChar decides what a comment is.
  writeFileSync(msg, `Docs: x\n; ${MAIL}\n`);
  assert.equal(check(dir, ['--message', msg], gitEnv([['core.commentChar', ';']])).status, 0);
  writeFileSync(msg, `Docs: x\n# ${MAIL}\n`);
  assert.equal(check(dir, ['--message', msg], gitEnv([['core.commentChar', ';']])).status, 1);

  // A typed scissors line does not make Git drop the text below it (strip keeps non-comments).
  writeFileSync(msg, `Docs: x\n${cut}\n${MAIL}\n`);
  assert.equal(check(dir, ['--message', msg]).status, 1);
  assert.equal(check(dir, ['--message', msg], noEditor).status, 1);

  // The block Git writes for `commit -v` in the editor is dropped by Git.
  writeFileSync(msg, `Docs: x\n\n${trailer}\n${gitBlock}diff --git a/x b/x\n-${MAIL}\n`);
  assert.equal(check(dir, ['--message', msg]).status, 0);
  assert.equal(check(dir, ['--message', msg], noEditor).status, 1, 'no editor: no verbose block');
  // scissors cleanup truncates at the cut line when editing, without stripping comments.
  writeFileSync(msg, `Docs: x\n# ${MAIL}\n${cut}\n${MAIL}\n`);
  assert.deepEqual(rules(check(dir, ['--message', msg], gitEnv([['commit.cleanup', 'scissors']]))), ['commit-message:2 email']);

  writeFileSync(msg, `Docs: x\n\nsee ${BAD['local-path'][8]}\n`);
  assert.deepEqual(rules(check(dir, ['--message', msg], noEditor)), ['commit-message:3 local-path']);
});

test('denylist from env and git info file never prints the term', () => {
  const dir = repo({ 'a.md': 'Hello ZORBLAX and quux-name\n', 'zorblax-notes.md': 'x' });
  writeFileSync(join(dir, '.git', 'info', 'sensitive-denylist'), '# comment zorblax-not-a-term\n\nQuux-Name\n');
  const r = check(dir, ['--all'], { SENSITIVE_DENYLIST: 'zorblax' });
  assert.ok(!/zorblax|quux-name/i.test(r.stdout + r.stderr), r.stdout);
  assert.deepEqual(r.stdout.trim().split('\n'), [
    'a.md:1 拒绝清单第 1 项',
    'a.md:1 拒绝清单第 2 项',
    '***:(文件名) 拒绝清单第 1 项',
  ]);
});

function withScripts(dir) {
  for (const f of ['check-sensitive.mjs', 'install-git-hooks.sh']) {
    copyFileSync(join(scriptsDir, f), join(dir, 'scripts', f));
  }
}

function install(dir, extraEnv = {}) {
  const r = run('sh', ['scripts/install-git-hooks.sh'], dir, extraEnv);
  assert.equal(r.status, 0, r.stderr);
}

test('installed hooks: plain, -m, rename and worktree commits', () => {
  const dir = repo({ 'README.md': 'hi\n', 'policy-sources/p.txt': `${MAIL}\n` });
  withScripts(dir);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'init');
  install(dir);
  install(dir);

  write(dir, 'bad.md', BAD['local-path'][0]);
  git(dir, 'add', 'bad.md');
  let r = run('git', ['commit', '-q', '-m', 'Docs: bad'], dir);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /bad\.md:1 local-path/);
  git(dir, 'reset', '-q');
  rmSync(join(dir, 'bad.md'));

  write(dir, 'good.md', 'clean\n');
  git(dir, 'add', 'good.md');
  r = run('git', ['commit', '-q', '-m', `Docs: x\n\n# ${MAIL}`], dir);
  assert.notEqual(r.status, 0, 'commit-msg checks # lines kept by -m');
  assert.equal(run('git', ['commit', '-q', '-m', 'Docs: clean'], dir).status, 0);

  git(dir, 'mv', 'policy-sources/p.txt', 'p.txt');
  r = run('git', ['commit', '-q', '-m', 'Chore: move'], dir);
  assert.notEqual(r.status, 0, 'rename out of policy-sources is checked');
  assert.match(r.stderr, /p\.txt:1 email/);
  git(dir, 'reset', '-q', '--hard');
  git(dir, 'mv', 'good.md', 'good2.md');
  assert.equal(run('git', ['commit', '-q', '-m', 'Chore: rename'], dir).status, 0);

  const wt = join(dir, '..', `${dir.split('/').pop()}-wt`);
  git(dir, 'worktree', 'add', '-q', '-b', 'other', wt);
  write(wt, 'bad.md', BAD.credential[0]);
  git(wt, 'add', 'bad.md');
  r = run('git', ['commit', '-q', '-m', 'Docs: bad'], wt);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /bad\.md:1 credential/);
});

test('merges: content already in a parent passes, content new to the merge is blocked (review124-2 issue 3)', () => {
  // History made before the hooks exist: both parents already contain sensitive lines.
  const dir = repo({ 'old.md': `${MAIL}\n`, 'c.md': 'base\n', 'other.md': 'o\n' });
  withScripts(dir);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'init');
  const base = git(dir, 'rev-parse', 'HEAD').trim();
  git(dir, 'checkout', '-q', '-b', 'side');
  write(dir, 'side.md', `${MAIL}\n`);
  git(dir, 'mv', 'old.md', 'renamed.md');
  write(dir, 'c.md', 'side\n');
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'side');
  git(dir, 'checkout', '-q', '-b', 'side2', base);
  write(dir, 'c.md', 'side2\n');
  git(dir, 'commit', '-q', '-am', 'side2');
  git(dir, 'checkout', '-q', 'main');
  install(dir);

  // Automatic merge: everything comes from a parent, so it passes.
  write(dir, 'other.md', 'main\n');
  git(dir, 'commit', '-q', '-am', 'Docs: main');
  let r = run('git', ['merge', '--no-ff', '-m', 'Merge side', 'side'], dir);
  assert.equal(r.status, 0, r.stdout + r.stderr);

  // Conflict resolved with new sensitive content: blocked; clean resolution passes.
  r = run('git', ['merge', '--no-ff', '-m', 'Merge side2', 'side2'], dir);
  assert.equal(r.status, 1, 'conflict in c.md');
  write(dir, 'c.md', `resolved ${MAIL}\n`);
  git(dir, 'add', 'c.md');
  r = run('git', ['commit', '-q', '--no-edit'], dir);
  assert.notEqual(r.status, 0, 'conflict resolution adding new content is blocked');
  assert.match(r.stderr, /c\.md:1 email/);
  assert.doesNotMatch(r.stderr, /side\.md|renamed\.md/);
  write(dir, 'c.md', 'resolved\n');
  git(dir, 'add', 'c.md');
  r = run('git', ['commit', '-q', '--no-edit'], dir);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(dir, 'rev-list', '--count', '--merges', 'HEAD').trim(), '2');

  // Once MERGE_HEAD exists (commit-msg of an automatic merge), new content is checked.
  git(dir, 'checkout', '-q', '-b', 'side3');
  write(dir, 's3.md', 'clean\n');
  git(dir, 'add', 's3.md');
  git(dir, 'commit', '-q', '-m', 'Docs: s3');
  git(dir, 'checkout', '-q', 'main');
  git(dir, 'merge', '--no-ff', '--no-commit', 'side3');
  write(dir, 'new.md', `${MAIL}\n`);
  git(dir, 'add', 'new.md');
  const msg = join(dir, 'MSG');
  writeFileSync(msg, 'Merge side3\n');
  assert.deepEqual(rules(check(dir, ['--message', msg], { GIT_EDITOR: ':' })), ['new.md:1 email']);
  assert.deepEqual(rules(check(dir, ['--pre-merge'])), ['new.md:1 email']);
  git(dir, 'merge', '--abort');
});

test('installer: absolute core.hooksPath, relative core.hooksPath and foreign hooks', () => {
  const dir = repo({ 'README.md': 'hi\n' });
  withScripts(dir);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'init');

  const abs = gitEnv([['core.hooksPath', join(dir, '.custom-hooks')]]);
  install(dir, abs);
  for (const name of ['pre-commit', 'pre-merge-commit', 'commit-msg']) {
    assert.match(readFileSync(join(dir, '.custom-hooks', name), 'utf8'), /generated by/);
  }
  write(dir, 'bad.md', BAD.email[0]);
  git(dir, 'add', 'bad.md');
  assert.notEqual(run('git', ['commit', '-q', '-m', 'Docs: bad'], dir, abs).status, 0);
  git(dir, 'reset', '-q');

  let r = run('sh', ['scripts/install-git-hooks.sh'], dir, gitEnv([['core.hooksPath', '.rel-hooks']]));
  assert.equal(r.status, 1);
  assert.match(r.stderr, /relative path/);

  const hook = join(dir, '.git', 'hooks', 'pre-merge-commit');
  writeFileSync(hook, '#!/bin/sh\nexit 0\n');
  r = run('sh', ['scripts/install-git-hooks.sh'], dir);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not overwriting/);
  assert.equal(readFileSync(hook, 'utf8'), '#!/bin/sh\nexit 0\n');
});
