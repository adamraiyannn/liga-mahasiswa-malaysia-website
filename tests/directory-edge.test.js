import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(path, imports = {}) {
  const source = ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const context = vm.createContext({ exports: {}, Response, Request, URL, TextEncoder, Date, require: name => imports[name], caches: {} });
  vm.runInContext(source, context);
  return context.exports;
}
const lib = load('functions/lib/directory.ts');
const guard = load('functions/lib/guard.ts');
const payload = {
  campuses: [{ id: 'um', institution: 'Universiti Malaya', name: 'Liga Mahasiswa Universiti Malaya', shortName: 'Liga Mahasiswa UM', principles: ['Autonomi Kampus'], slogan: '', instagram: 'ligamahasiswa.um', national: false }],
  members: [{ id: 1, name: 'Example binti Person', branch: 'Liga Mahasiswa UM', category: 'Presiden', national: false, campusId: 'um', email: 'qa@example.com', instagram: 'qa.user', telefon: 'private', motivasi: 'private' }],
};

test('edge index projects only public fields and searches without Google', async () => {
  const projected = lib.projectDirectory(payload);
  assert.equal(JSON.stringify(projected).includes('private'), false);
  let calls = 0;
  const endpoint = load('functions/v2/api/ahli.ts', {
    '../../lib/guard': guard,
    '../../lib/directory': lib,
    './daftar': { onRequestPost: () => { ++calls; throw new Error('Must not contact Google'); } },
  });
  const response = await endpoint.onRequestGet({ request: new Request('https://example.com/v2/api/ahli?q=example%20person'), env: { LIGA_DIRECTORY: { get: async () => projected } }, waitUntil() {} });
  assert.equal(response.headers.get('X-Liga-Search'), 'edge');
  assert.equal((await response.json()).members[0].category, 'Presiden');
  assert.equal(calls, 0);
});

test('directory update requires a server secret and writes one atomic snapshot', async () => {
  const endpoint = load('functions/v2/api/directory-sync.ts', { '../../lib/directory': lib });
  let writes = 0;
  const env = { LIGA_SYNC_KEY: 'test-secret', LIGA_DIRECTORY: { put: async (key, value) => { ++writes; assert.equal(key, lib.DIRECTORY_KEY); assert.equal(JSON.parse(value).members.length, 1); } } };
  const request = token => new Request('https://example.com/v2/api/directory-sync', { method: 'POST', headers: { Authorization: token }, body: JSON.stringify(payload) });
  assert.equal((await endpoint.onRequestPost({ request: request('Bearer wrong'), env })).status, 401);
  assert.equal(writes, 0);
  assert.equal((await endpoint.onRequestPost({ request: request('Bearer test-secret'), env })).status, 200);
  assert.equal(writes, 1);
  assert.throws(() => lib.projectDirectory({ ...payload, members: [{ ...payload.members[0], campusId: 'unknown' }] }));
});

test('campus endpoint exposes no member directory', async () => {
  const endpoint = load('functions/v2/api/kampus.ts', { '../../lib/directory': lib });
  const response = await endpoint.onRequestGet({ env: { LIGA_DIRECTORY: { get: async () => lib.projectDirectory(payload) } } });
  const data = await response.json();
  assert.equal(data.campuses[0].id, 'um');
  assert.equal(data.members, undefined);
});
