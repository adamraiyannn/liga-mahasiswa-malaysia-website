import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { validateContent } from '../scripts/sync-content.mjs';

const snapshot = JSON.parse(readFileSync('data/site-content.json', 'utf8'));
const archive = JSON.parse(readFileSync('data/english-original.json', 'utf8'));
const escapeHtml = text => text.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
function load(path, imports) {
  const context = vm.createContext({ exports: {}, require: name => imports[name] || {} });
  vm.runInContext(ts.transpileModule(readFileSync(path, 'utf8'), { compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
  } }).outputText, context);
  return context.exports;
}
const content = load('src/site-content.ts', {
  '../data/site-content.json': { default: snapshot },
  '../data/english-original.json': { default: archive },
});
const home = load('src/home-content.ts', { './site-content': content, './committee-markup': { escapeHtml } });
const pages = load('src/page-content.ts', { './site-content': content, './committee-markup': { escapeHtml } });

test('editorial snapshot uses only Elemen and rejects partial or legacy updates', () => {
  const input = { ...snapshot, ok: true };
  const valid = validateContent(input);
  assert.deepEqual(Object.keys(valid.sheets), ['Elemen']);
  assert.equal(content.editorialRows('/utama').length, 9);
  assert.equal(content.editorialRows('/sejarah').length, snapshot.sheets.Elemen.filter(row => row.my.SEKSYEN.toLowerCase() === '/sejarah').length);
  assert.equal(valid.sheets.Elemen.length, snapshot.sheets.Elemen.length);
  assert.equal(valid.translation, 'sheet');
  assert.ok(content.editorialRows('/utama').every(row => row.en.SEKSYEN));
  assert.throws(() => validateContent({ ...input, translation: 'automatic' }));
  assert.throws(() => validateContent({ ...input, version: 1 }));
  const partial = structuredClone(input);
  partial.sheets.Elemen.splice(partial.sheets.Elemen.findIndex(row => row.my.SEKSYEN.toLowerCase() === '/utama'), 1);
  assert.throws(() => validateContent(partial));
  const missing = structuredClone(input);
  missing.sheets.Elemen.find(row => row.my.SEKSYEN.toLowerCase() === 'aksi').en.PENERANGAN = '';
  assert.throws(() => validateContent(missing));
  const duplicate = structuredClone(input);
  const homeRows = duplicate.sheets.Elemen.filter(row => row.my.SEKSYEN.toLowerCase() === '/utama');
  homeRows[1].my.KATEGORI = homeRows[0].my.KATEGORI;
  assert.throws(() => validateContent(duplicate));
});

test('original English archive is preserved separately from editable sheet English', () => {
  assert.equal(content.originalEnglish('Demonstrasi Petani'), "Farmers' Demonstration");
  assert.equal(content.originalEnglish('Keadilan Sosial'), 'Social Justice');
  assert.equal(content.originalEnglish('New unreviewed copy'), 'New unreviewed copy');
  assert.ok(Object.keys(archive).length >= 300);
});

test('homepage content keeps functional markup and maps row order', () => {
  const source = readFileSync('utama/index.html', 'utf8');
  const rendered = home.homeContentMarkup(source);
  for (const id of ['media-carousel', 'member-count-heading', 'committee-gallery', 'rolodex-rotor', 'intro-gate']) assert.ok(rendered.includes(`id="${id}"`));
  assert.match(rendered, /data-title-en-original=/);
  assert.match(rendered, /data-copy-plain/);
  assert.match(rendered, /<strong>/);
  const ids = ['apa', 'slogan', 'teras', 'aksi', 'bilangan-ahli', 'jawatankuasa', 'kampus', 'media', 'sertai'];
  const reversed = home.orderHomeSections(source, [...ids].reverse());
  assert.ok(reversed.indexOf('id="sertai"') < reversed.indexOf('id="apa"'));
  assert.throws(() => home.orderHomeSections(source, ['apa']));
});

test('Apps Script exporter reads bilingual editorial columns and never translates or writes', () => {
  const source = readFileSync('scripts/liga-content.gs', 'utf8');
  assert.doesNotMatch(source, /LanguageApp|translate\(/);
  assert.match(source, /'SEKSYEN', 'KATEGORI', 'ELEMEN', 'PENERANGAN'/);
  assert.match(source, /'CATEGORY', 'ELEMENT', 'DESCRIPTION'/);
  assert.match(source, /getScriptCache/);
  assert.doesNotMatch(source, /getSheetByName\(['"]Ahli|setValue|appendRow|MailApp/);
  assert.match(source, /getSheetByName\('Elemen'\)/);
  assert.doesNotMatch(source, /getSheetByName\('\/utama'\)|getSheetByName\('\/sejarah'\)/);
  assert.doesNotMatch(source, /LockService|getScriptLock/);
});

test('sheet text cannot insert active HTML into generated content', () => {
  const hostile = structuredClone(content.editorialRows('/utama'));
  hostile[2].my.TAJUK = '<img src=x onerror=alert(1)>';
  hostile[2].en.TAJUK = '<script>alert(1)</script>';
  const custom = load('src/home-content.ts', {
    './site-content': { ...content, editorialRows: () => hostile },
    './committee-markup': { escapeHtml },
  });
  const html = custom.homeContentMarkup(readFileSync('utama/index.html', 'utf8'));
  assert.doesNotMatch(html, /<img src=x|<script>alert/);
  assert.match(html, /&lt;img src=x/);
});

test('history category labels are optional metadata, while narrative order follows Elemen rows', () => {
  const labelled = structuredClone({ ...snapshot, ok: true });
  const rows = labelled.sheets.Elemen.filter(row => row.my.SEKSYEN.toLowerCase() === '/sejarah');
  rows[0].my.KATEGORI = 'Asas';
  rows[0].en.KATEGORI = 'Foundations';
  assert.doesNotThrow(() => validateContent(labelled));
  const derived = load('src/site-content.ts', {
    '../data/site-content.json': { default: labelled },
    '../data/english-original.json': { default: archive },
  }).editorialRows('/sejarah');
  assert.equal(derived[0].my.TAJUK, rows[0].my.ELEMEN);
  assert.equal(derived[0].my.PENERANGAN, rows[0].my.PENERANGAN);
  assert.equal(derived.length, rows.length);
});

test('page introductions use explicit route rows without changing sheet language assignments', () => {
  const shell = '<div class="route-intro"><h1 class="route-title">Old</h1><p>Old description</p></div>';
  for (const page of ['jawatankuasa', 'kampus', 'daftar', 'ahli']) {
    const row = content.elementRows(`/${page}`)[0];
    assert.ok(row);
    const html = pages.pageContentMarkup(shell, page);
    assert.ok(html.includes(escapeHtml(row.my.PENERANGAN)));
    assert.ok(html.includes(`data-title-en="${escapeHtml(row.en.PENERANGAN)}"`));
    assert.match(html, /<em>/);
  }
});
