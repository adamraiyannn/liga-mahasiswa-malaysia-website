import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(backgrounds) {
  const source = ts.transpileModule(readFileSync('src/backgrounds.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
  const context = vm.createContext({ exports: {}, require: () => ({ backgrounds }) });
  vm.runInContext(source, context);
  return context.exports;
}

test('Drive background mapping supports arbitrary filenames, exact slots and an empty-folder fallback', () => {
  const one = load([{ name: 'Mansuh AUKU', image: '/media/committee/photo.webp' }]);
  assert.equal(one.backgroundFor('hero'), '/media/committee/photo.webp');
  assert.equal(one.backgroundFor('sekretariat'), one.emptyBackground);
  assert.equal(one.campusBackground('um', 4), one.emptyBackground);
  assert.equal(one.replaceBackgrounds("url('/media/movement/hero.webp')"), "url('/media/committee/photo.webp')");
  const many = load([{ name: 'A', image: '/a.webp' }, { name: 'hero', image: '/hero.webp' }]);
  assert.equal(many.backgroundFor('hero'), '/hero.webp');
  assert.equal(many.backgroundFor('himpunan'), many.emptyBackground);
  assert.ok(['/a.webp', '/hero.webp'].includes(many.campusBackground('usm', 1)));
  assert.equal(load([{ name: 'kampus-um', image: '/um.webp' }, { name: 'B', image: '/b.webp' }]).campusBackground('um', 1), '/um.webp');
  assert.equal(load([]).backgroundFor('hero'), '/media/movement/hero.webp');
  assert.equal(one.replaceBackgrounds('/media/intro/original.webp'), '/media/intro/original.webp');
});

test('page allocation never repeats photos and reserves named campus assignments', () => {
  const source = load([{ name: 'A', image: '/a.webp' }, { name: 'kampus-usm', image: '/usm.webp' }, { name: 'B', image: '/b.webp' }]);
  const assigned = Array.from(source.allocateBackgrounds(['um', 'usm', 'utm', 'unisza']));
  assert.equal(assigned[1], '/usm.webp');
  assert.equal(assigned[3], source.emptyBackground);
  assert.deepEqual([assigned[0], assigned[2]].sort(), ['/a.webp', '/b.webp']);
  const duplicate = load([{ name: 'A', image: '/same.webp' }, { name: 'B', image: '/same.webp' }]);
  assert.deepEqual(Array.from(duplicate.allocateBackgrounds(['um', 'usm'])), ['/same.webp', duplicate.emptyBackground]);
  const many = load(Array.from({ length: 22 }, (_, i) => ({ name: String(i + 1), image: `/${i}.webp` })));
  const home = ['hero', 'hero-2', 'hero-3', 'hero-4', 'teras-1', 'teras-2', 'teras-3', 'landing-slogan', 'landing-committee', 'landing-campus', 'landing-media', 'landing-join', 'landing-aksi', 'aksi-demonstrasi-photo', 'aksi-kempen-photo', 'aksi-awam-photo', 'aksi-intelektualisme-photo', 'landing-members'].map(key => many.backgroundFor(key));
  assert.equal(new Set(home).size, home.length);
  assert.equal(home[13], '/7.webp');
  assert.equal(home[15], '/13.webp');
});

test('page-seeded photo orders differ across pages and remain stable across loads', () => {
  const photos = Array.from({ length: 22 }, (_, i) => ({ name: String(i + 1), image: `/${i}.webp` }));
  const source = load(photos);
  const pages = [['hero', 'hero-2', 'hero-3'], ['um', 'usm', 'utm'], ['malaysia', 'um', 'usm'], ['form-personal', 'form-study', 'form-questions']];
  const assignments = pages.map(keys => Array.from(source.allocateBackgrounds(keys)));
  assert.equal(new Set(assignments.map(images => images[0])).size, pages.length);
  for (let index = 0; index < pages.length; index++) {
    assert.equal(new Set(assignments[index]).size, pages[index].length);
    assert.deepEqual(Array.from(load(photos).allocateBackgrounds(pages[index])), assignments[index]);
    assert.deepEqual(Array.from(load([...photos].reverse()).allocateBackgrounds(pages[index])), assignments[index]);
  }
});
