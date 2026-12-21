import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(path, require = () => ({})) {
  const context = vm.createContext({ exports: {}, require });
  vm.runInContext(ts.transpileModule(readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText, context);
  return context.exports;
}
const { aksiCategories } = load('src/aksi-data.ts', () => ({ elementRows: () => [] }));
const escapeHtml = text => text.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const { aksiMarkup, aksiOrder } = load('src/aksi.ts', name => name.includes('aksi-data')
  ? { aksiCategories }
  : { escapeHtml, sitePath: value => value, backgroundFor: slot => `/${slot}.webp`, originalEnglish: text => text });

test('Aksi retains all 29 activities across four complete bilingual categories', () => {
  assert.deepEqual(Array.from(aksiCategories, category => category.items.length), [7, 7, 7, 8]);
  for (const category of aksiCategories) {
    assert.ok(category.title.every(value => value.trim()));
    for (const activity of category.items) {
      assert.equal(activity.title.length, 2);
      assert.equal(activity.text.length, 2);
      assert.ok(activity.title.every(value => value.length > 0));
      assert.ok(activity.text.every(value => value.length > 30));
    }
  }
  assert.match(aksiCategories[0].items[0].text[0], /harga siling hasil pertanian/);
  assert.equal(aksiCategories[1].items[3].title[0], 'Kempen #UMBlackWave');
  assert.equal(aksiCategories[2].items[2].title[0], 'Dapur Liga');
  assert.equal(aksiCategories[3].items[7].title[0], 'Kongres Anak Muda');
});

test('Aksi is a text carousel containing every full activity, not a menu', () => {
  const html = aksiMarkup();
  assert.equal((html.match(/<article /g) || []).length, 29);
  assert.equal((html.match(/aria-hidden="false"/g) || []).length, 1);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /aria-roledescription="carousel"/);
  for (const category of aksiCategories) {
    assert.ok(html.includes(escapeHtml(category.title[0])));
    for (const activity of category.items) {
      assert.ok(html.includes(escapeHtml(activity.text[0])));
      assert.ok(html.includes(escapeHtml(activity.text[1])));
    }
  }
  assert.doesNotMatch(html, /href=|<dialog|iframe/);
  assert.equal((html.match(/class="aksi-background(?: is-current)?"/g) || []).length, 5);
  assert.doesNotMatch(html, /figcaption|Foto ilustrasi|Illustrative photograph/);
  assert.doesNotMatch(html, /role="tab"|<details|type="search"/);
  assert.match(html, /data-aksi-next/);
  assert.doesNotMatch(html, /aksi-position/);
  assert.ok(html.indexOf('class="aksi-category"') < html.indexOf('<h3'));
  assert.match(html, /stroke-linejoin="round"/);
});

test('Aksi shuffle is complete, repeat-free and not grouped by category', () => {
  const order = Array.from(aksiOrder(29, () => 0.4));
  assert.equal(new Set(order).size, 29);
  assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: 29 }, (_, index) => index));
  assert.notDeepEqual(order, Array.from({ length: 29 }, (_, index) => index));
  assert.deepEqual(Array.from(aksiOrder(0)), []);
  assert.deepEqual(Array.from(aksiOrder(1)), [0]);
});

test('Aksi belongs between Teras and the national committee and shares the photo contract', () => {
  const home = readFileSync('utama/index.html', 'utf8');
  assert.ok(home.indexOf('id="teras"') < home.indexOf('id="aksi"'));
  assert.ok(home.indexOf('id="aksi"') < home.indexOf('id="jawatankuasa"'));
  const css = readFileSync('src/aksi.css', 'utf8');
  assert.match(css, /landing-aksi\.webp/);
  assert.match(css, /var\(--section-image-fade\)/);
  assert.match(css, /scroll-snap-stop:normal/);
  assert.doesNotMatch(css, /overflow-y:auto/);
});
