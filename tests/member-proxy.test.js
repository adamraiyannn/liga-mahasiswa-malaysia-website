import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(path, imports = {}) {
  const context = vm.createContext({ exports: {}, Request, Response, URL, require: name => imports[name] });
  vm.runInContext(ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, context);
  return context.exports;
}
function endpoint() {
  return load('functions/v2/api/ahli.ts', { '../../lib/directory': load('functions/lib/directory.ts'), '../../lib/guard': load('functions/lib/guard.ts') });
}
test('search requires specific queries, caps results and never falls back to Google', async () => {
  const api = endpoint();
  const members = Array.from({ length: 10 }, (_, index) => ({ id: index + 1, name: 'Example Member', category: 'Ahli' }));
  const run = (query, env = {}) => api.onRequestGet({ request: new Request('https://example.com/api/ahli?q=' + encodeURIComponent(query)), env });
  assert.equal((await run('ex')).status, 400);
  assert.equal((await run('')).status, 400);
  assert.equal((await run('x'.repeat(151))).status, 400);
  assert.equal((await run('#1')).status, 503);
  const response = await run('example', { LIGA_DIRECTORY: { get: async () => ({ members }) } });
  const data = await response.json();
  assert.equal(data.members.length, 6);
  assert.equal(data.truncated, true);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});
test('search throttles a client including invalid probes; forwarded headers cannot reset quota', async () => {
  const api = endpoint();
  for (let index = 0; index < 12; index++) {
    const response = await api.onRequestGet({ request: new Request('https://example.com/api/ahli?q=a', { headers: { 'X-Forwarded-For': String(index) } }), env: {} });
    assert.equal(response.status, 400);
  }
  const response = await api.onRequestGet({ request: new Request('https://example.com/api/ahli?q=example'), env: {} });
  assert.equal(response.status, 429);
  assert.ok(Number(response.headers.get('Retry-After')) > 0);
});
test('Apps Script names retain patronymics in title case and text cannot become formulas', () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync('scripts/liga-sheets-webapp.gs', 'utf8'), context);
  assert.equal(context.databaseName("  ADAM BIN O'CONNOR "), "Adam Bin O'Connor");
  assert.equal(context.safeSheetValue('=IMPORTXML("url")'), '\'=IMPORTXML("url")');
  assert.equal(context.safeSheetValue('Normal text'), 'Normal text');
  assert.equal(context.safeSheetValue(124), 124);
  context.reply = value => value;
  assert.equal(context.doPost({ postData: { contents: '{"action":"ahli","query":"name"}' } }).code, 'disabled');
});
