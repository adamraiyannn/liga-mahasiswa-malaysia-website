import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(path, imports) {
  const source = ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const context = vm.createContext({ exports: {}, require: name => imports[name] });
  vm.runInContext(source, context);
  return context.exports;
}
const logos = load('src/directory-logos.ts', { './site-path': { sitePath: path => `/v2${path}` } });

test('logo variants identify the intended background, with neutral and missing-variant fallbacks', () => {
  const variants = { black: '/dark.webp', white: '/light.webp', default: '/colour.webp' };
  assert.equal(logos.directoryLogo(variants, 'dark'), '/dark.webp');
  assert.equal(logos.directoryLogo(variants, 'light'), '/light.webp');
  assert.equal(logos.directoryLogo({ default: '/colour.webp' }, 'light'), '/colour.webp');
  assert.equal(logos.directoryLogo({ white: '/light.webp' }, 'dark'), '/light.webp');
  assert.equal(logos.directoryLogo({}, 'dark'), undefined);
  const markup = logos.themedLogoImages(variants);
  assert.match(markup, /logo-for-dark[^>]+src="\/v2\/dark.webp"/);
  assert.match(markup, /logo-for-light[^>]+src="\/v2\/light.webp"/);
  assert.equal(logos.themedLogoImages({}), '');
  assert.equal((logos.themedLogoImages({ default: '/colour.webp' }).match(/<img/g) || []).length, 1);
  assert.equal(logos.logoSurface([0, 0, 0, 255, 0, 0, 0, 0]), 'light');
  assert.equal(logos.logoSurface([255, 255, 255, 255]), 'dark');
  assert.equal(logos.logoSurface([0, 0, 0, 0]), 'dark');
});

test('campus presentation keeps one section per campus, quotes slogans and links only supplied Instagram', () => {
  const supplied = [{ id: 'um', logos: { black: '/dark.webp', white: '/light.webp' } }];
  const escapeHtml = value => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  const campusModule = load('src/campuses.ts', {
    './committee-data': { campuses: supplied.map(campus => ({ ...campus, name: 'UM', shortName: 'UM', slogan: '', principles: [], instagram: '', national: false })) },
    './committee-markup': { escapeHtml },
    './member-display': { instagramProfile: name => name ? `https://www.instagram.com/${name}/` : null },
    './directory-logos': logos,
    './backgrounds': { campusBackground: id => `/background-${id}.webp` },
    './site-path': { sitePath: path => `/v2${path}` },
  });
  const records = [
    { id: 'my', shortName: 'Liga MY', national: true, slogan: '', principles: [], instagram: '' },
    { id: 'um', shortName: 'Liga Mahasiswa UM', national: false, slogan: '“Hidup Mahasiswa”', principles: ['Autonomi Kampus', 'Intelektualisme'], instagram: 'ligamahasiswa.um' },
    { id: 'new', shortName: 'Kampus Baharu', national: false, slogan: '', principles: [], instagram: '' },
  ];
  const markup = campusModule.campusSections(records);
  assert.equal((markup.match(/<section /g) || []).length, 2);
  assert.match(markup, /class="campus-slogan"[^>]*>“Hidup Mahasiswa”<\/p>/);
  assert.equal(markup.includes('““'), false);
  assert.match(markup, /<a class="campus-emblem"[^>]+href="https:\/\/www.instagram.com\/ligamahasiswa.um\/"/);
  assert.match(markup, /<ul><li>Autonomi Kampus<\/li><li>Intelektualisme<\/li><\/ul>/);
  assert.equal(markup.includes('logo-depth'), false);
  assert.equal(markup.includes('data-campus-tilt'), false);
  assert.match(markup, /--campus-photo:url\('\/v2\/background-um.webp'\)/);
  assert.equal((markup.match(/class="campus-principles"/g) || []).length, 1);
});
