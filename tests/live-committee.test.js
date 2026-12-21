import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(path, imports = {}) {
  const context = vm.createContext({ exports: {}, Response, Request, URL, Set, WeakSet, require: name => imports[name] || {} });
  vm.runInContext(ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, context);
  return context.exports;
}
const { validCommittee } = load('src/live-committee.ts');
const person = { name: 'Committee fixture', role: 'Setiausaha', image: `/media/committee/${'a'.repeat(64)}.webp` };

test('live committee accepts only bounded public portraits and unique safe sections', () => {
  assert.equal(validCommittee({ national: [person], chapters: [] }), true);
  assert.equal(validCommittee({ national: [{ ...person, image: 'https://outside.example/private.png' }], chapters: [] }), false);
  const branch = { id: 'um', name: 'Liga UM', members: [person] };
  assert.equal(validCommittee({ national: [], chapters: [branch] }), true);
  assert.equal(validCommittee({ national: [], chapters: [branch, branch] }), false);
  assert.equal(validCommittee({ national: [], chapters: [{ ...branch, id: 'kebangsaan' }] }), false);
});

test('committee refresh endpoint serves only the fixed public asset without caching', async () => {
  const api = load('functions/api/jawatankuasa.ts');
  let target;
  const response = await api.onRequestGet({
    request: new Request('https://example.com/api/jawatankuasa?path=private'),
    env: { ASSETS: { fetch: async request => { target = request.url; return Response.json({ national: [], chapters: [] }); } } },
  });
  assert.equal(target, 'https://example.com/media/committee/directory.json');
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.deepEqual(await response.json(), { national: [], chapters: [] });
});
