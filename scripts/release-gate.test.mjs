// Run with: node --test scripts/
// The release gate: .github/scripts/latest-main.sh and where the two release
// workflows run it. Job and step indentation identify their fields without
// a YAML library.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const gate = join(root, '.github/scripts/latest-main.sh');

function runGate(sha, latest) {
  const output = join(mkdtempSync(join(tmpdir(), 'gate-')), 'output');
  writeFileSync(output, '');
  const result = spawnSync('sh', [gate, sha], {
    env: { ...process.env, LATEST_MAIN: latest, GITHUB_OUTPUT: output },
    encoding: 'utf8',
  });
  return { ...result, output: readFileSync(output, 'utf8') };
}

test('the gate passes the tip of main', () => {
  const { status, output, stdout } = runGate('a'.repeat(40), 'a'.repeat(40));
  assert.equal(status, 0);
  assert.equal(output, 'current=true\n');
  assert.equal(stdout, '');
});

test('the gate skips any other commit with a notice and still succeeds', () => {
  const { status, output, stdout } = runGate('a'.repeat(40), 'b'.repeat(40));
  assert.equal(status, 0);
  assert.equal(output, '');
  assert.match(
    stdout,
    /^::notice::Not publishing a{40}: main is now at b{40}\.$/m,
  );
});

function readJobs(file) {
  const text = readFileSync(join(root, '.github/workflows', file), 'utf8');
  const jobs = new Map();
  let job;
  let step;
  for (const line of text.split('\n')) {
    const jobName = /^  ([\w-]+):$/.exec(line);
    if (jobName) {
      job = { lines: [], steps: [] };
      jobs.set(jobName[1], job);
      step = undefined;
    } else if (job && line.startsWith('      - ')) {
      step = { lines: [line.slice(8)] };
      job.steps.push(step);
    } else if (step && line.startsWith('        ')) {
      step.lines.push(line.trim());
    } else if (line.trim()) {
      step = undefined;
      if (job && /^ {4}\S/.test(line)) job.lines.push(line.trim());
    }
  }
  return jobs;
}
const field = (item, name) =>
  item.lines
    .find((line) => line.startsWith(`${name}:`))
    ?.slice(name.length + 1)
    .trim();
const isCheck = (step) =>
  step.lines.some((line) => line.includes('latest-main.sh'));
const isUpload = (step) =>
  step.lines.some(
    (line) =>
      line.includes('wrangler@') ||
      line.includes('actions/deploy-pages') ||
      line.includes('actions/upload-pages-artifact'),
  );

for (const file of ['deploy.yml', 'github-pages.yml'])
  test(`${file}: every step after the first check waits for a check, and uploads for the last one`, () => {
    for (const [job, { steps: jobSteps }] of readJobs(file)) {
      const first = jobSteps.findIndex(isCheck);
      if (first < 0) continue;
      let lastCheck = field(jobSteps[first], 'id');
      assert.ok(lastCheck, `${job}: the first check has an id`);
      // The commit to publish may predate the script: the first check runs
      // before it is checked out, from this workflow's own version.
      for (const step of jobSteps.slice(0, first))
        assert.ok(
          !step.lines.some((line) => line.startsWith('ref:')),
          `${job}: a step before the first check checks out another commit`,
        );
      for (const step of jobSteps.filter(isCheck))
        assert.ok(
          step.lines.some((line) =>
            line.includes('"$RUNNER_TEMP/latest-main.sh"'),
          ),
          `${job}: a check runs the workflow's own copy of the script`,
        );
      for (const step of jobSteps.slice(first + 1)) {
        const condition = field(step, 'if');
        assert.match(
          condition ?? '',
          /^steps\.[\w-]+\.outputs\.current == 'true'$/,
          `${job}: ${step.lines[0]} has no check condition`,
        );
        if (isUpload(step))
          assert.equal(
            condition,
            `steps.${lastCheck}.outputs.current == 'true'`,
            `${job}: ${step.lines[0]} does not wait for the check right before it`,
          );
        if (isCheck(step)) lastCheck = field(step, 'id');
      }
    }
  });

for (const [file, name, dependency, output] of [
  ['github-pages.yml', 'deploy', 'build', 'current'],
  ['deploy.yml', 'release', 'deploy', 'released'],
]) {
  test(`${file}: ${name} only runs when ${dependency} sets ${output}`, () => {
    const job = readJobs(file).get(name);
    assert.ok(job, `${name}: job is missing`);
    assert.equal(field(job, 'needs'), dependency);
    assert.equal(
      field(job, 'if'),
      `needs.${dependency}.outputs.${output} == 'true'`,
    );
  });
}
