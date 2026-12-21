import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseDocument } from 'yaml';

test('deployment workflow parses, runs hourly and never bypasses a failed sync/build', async () => {
  const document = parseDocument(await readFile('.github/workflows/publish.yml', 'utf8'), { uniqueKeys: true });
  assert.deepEqual(document.errors, []);
  const workflow = document.toJSON();
  assert.deepEqual(workflow.on.push.branches, ['main']);
  assert.equal(workflow.on.schedule[0].cron, '17 * * * *');
  assert.equal(workflow.concurrency['cancel-in-progress'], false);
  const job = workflow.jobs.publish;
  assert.equal(job['runs-on'], 'ubuntu-latest');
  assert.equal(job['timeout-minutes'], 10);
  const sync = job.steps.findIndex(step => step.id === 'drive');
  const build = job.steps.findIndex(step => step.name === 'Build the complete candidate website');
  const save = job.steps.findIndex(step => step.name === 'Save the successful snapshot');
  const deploy = job.steps.findIndex(step => step.name === 'Publish to Cloudflare Pages Free');
  assert.ok(sync > 0 && build > sync && save > build && deploy > save);
  assert.match(job.steps[build].run, /npm run test:deployment/);
  assert.match(job.steps[deploy].if, /github.event_name != 'schedule'/);
  assert.match(job.steps[deploy].run, /wrangler pages deploy dist/);
  assert.ok(job.steps.find(step => step.id === 'content'));
  assert.match(job.steps[deploy].if, /steps\.content\.outputs\.changed/);
  assert.match(job.steps[save].run, /data\/site-content\.json/);
  for (const step of job.steps) assert.notEqual(step['continue-on-error'], true);
});
