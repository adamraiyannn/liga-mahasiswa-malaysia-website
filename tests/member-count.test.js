import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const context = vm.createContext({ exports: {}, Response, require: () => ({ DIRECTORY_KEY: 'public-directory-v1' }) });
vm.runInContext(ts.transpileModule(readFileSync('functions/api/statistik.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, context);
const { onRequestGet } = context.exports;

test('member statistic exposes only an aggregate, not IDs or member details', async () => {
  const response = await onRequestGet({ env: { LIGA_DIRECTORY: { get: async () => ({
    members: [{ id: 1, name: 'Private Name' }, { id: 999, email: 'private@example.com' }],
  }) } } });
  assert.deepEqual(await response.json(), { ok: true, total: 2 });
  assert.equal(response.headers.get('Cache-Control'), 'public, max-age=60');
});

test('empty directory is zero but unavailable directory is never a fabricated zero', async () => {
  const empty = await onRequestGet({ env: { LIGA_DIRECTORY: { get: async () => ({ members: [] }) } } });
  assert.deepEqual(await empty.json(), { ok: true, total: 0 });
  for (const env of [{}, { LIGA_DIRECTORY: { get: async () => null } }, { LIGA_DIRECTORY: { get: async () => { throw new Error('private'); } } }]) {
    const response = await onRequestGet({ env });
    assert.equal(response.status, 503);
    assert.deepEqual(await response.json(), { ok: false });
  }
});

test('number-led member section is after Aksi and before committee', () => {
  const html = readFileSync('utama/index.html', 'utf8');
  assert.ok(html.indexOf('id="aksi"') < html.indexOf('id="bilangan-ahli"'));
  assert.ok(html.indexOf('id="bilangan-ahli"') < html.indexOf('id="jawatankuasa"'));
  assert.match(readFileSync('src/members.ts', 'utf8'), /slice\(0, 6\)/);
  assert.match(readFileSync('src/utama.css', 'utf8'), /repeat\(auto-fit,minmax\(min\(100%,340px\),1fr\)\)/);
});
