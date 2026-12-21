import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

test('homepage reserves an arrow square and only previews complete rows', () => {
  const context = vm.createContext({ exports: {}, require: name => ({
    './site-path': { sitePath: value => value },
    './directory-logos': { directoryLogo: () => false },
  })[name] || {} });
  vm.runInContext(ts.transpileModule(readFileSync('src/committee-markup.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, context);
  for (let available = 0; available <= 12; available++) {
    const branches = Array.from({ length: available }, (_, index) => ({
      id: `campus-${index}`, shortName: `Campus ${index}`, logos: {},
    }));
    const result = context.exports.chapterTiles(branches);
    const shown = (result.match(/<li>/g) || []).length;
    assert.equal(shown, available >= 7 ? 7 : available >= 3 ? 3 : available ? 1 : 0);
    assert.equal(branches.length, available, 'full campus directory must not be mutated');
    assert.ok([1, 2, 4, 8].includes(shown + 1), 'include the arrow when checking row completeness');
  }
});
