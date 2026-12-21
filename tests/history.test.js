import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const escapeHtml = text => text.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);
const context = vm.createContext({
  exports: {},
  require: name => name.includes('backgrounds')
    ? { allocateBackgrounds: keys => keys.map((_, index) => `/photo-${index}.webp`) }
    : { escapeHtml, sitePath: path => path, editorialRows: () => [], originalEnglish: text => text },
});
vm.runInContext(ts.transpileModule(readFileSync('src/history.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, context);
const { historySections, historyMarkup, historySentences } = context.exports;

test('history preserves seven complete narratives and authored MY/EN pairs', () => {
  assert.equal(historySections.length, 7);
  assert.equal(new Set(historySections.map(section => section.id)).size, 7);
  for (const section of historySections) {
    assert.ok(section.title.every(text => text.length > 0));
    assert.ok(section.text.every(text => text.length > 100));
    assert.notEqual(section.text[0], section.text[1]);
    assert.doesNotMatch(section.text.join(''), /[\u2013\u2014]/);
  }
  assert.match(historySections[2].text[0], /27 Januari 2025.*Wisma Tani, Putrajaya.*PeSAWAH/);
  assert.match(historySections[2].text[0], /'Alyaah Hani dan Ahsanul Akmal/);
  assert.match(historySections[3].text[0], /17 April 2025.*UniSZA dan USM/);
  assert.match(historySections[6].text[0], /bebas, terbuka, dan berprinsip\.$/);
});

test('history uses seven foreground photographs, sentence-separated copy and no concept controls', () => {
  const markup = historyMarkup();
  assert.equal((markup.match(/<section /g) || []).length, 7);
  assert.equal((markup.match(/<img /g) || []).length, 7);
  assert.equal((markup.match(/--history-wash:url/g) || []).length, 7);
  assert.equal((markup.match(/class="sr-only" id="history-/g) || []).length, 2);
  assert.match(markup, /class="route-title"/);
  assert.match(markup, /data-title-en="Liga &lt;em&gt;History\./);
  for (const section of historySections) {
    for (const text of section.text) {
      const sentences = historySentences(text);
      assert.equal(sentences.join(' '), text, 'Sentence layout must not change any words');
      assert.ok(sentences.length >= 2);
      for (const sentence of sentences) assert.ok(markup.includes(escapeHtml(`<p>${escapeHtml(sentence)}</p>`)));
    }
    assert.match(markup, new RegExp(`aria-labelledby="history-${section.id}"`));
  }
  assert.doesNotMatch(markup, /concept-nav|chapter-number|time-marker|--history-photo/);
  const css = readFileSync('src/history.css', 'utf8');
  assert.match(css, /filter:none;opacity:1/);
  assert.match(css, /var\(--section-image-fade\)/);
  assert.match(css, /mask-composite:intersect/);
  assert.match(css, /opacity:var\(--section-image-opacity\)/);
  assert.match(css, /scroll-snap-type:y mandatory/);
  assert.match(css, /scroll-snap-stop:always/);
  assert.doesNotMatch(markup, /Asal usul dan perjalanan|Daripada arkib gerakan|Foto arkib digunakan|<figcaption/);
  assert.match(css, /max-width:700px/);
});

test('history is placed between Home and Committee in both site navigation sources', () => {
  const home = readFileSync('utama/index.html', 'utf8');
  assert.equal((home.match(/href="\/utama\/"[^>]*>Utama<\/a><a href="\/sejarah\/">Sejarah<\/a><a href="\/jawatankuasa\/">/g) || []).length, 2);
  assert.match(readFileSync('src/routes.ts', 'utf8'), /\['utama', 'Utama'\], \['sejarah', 'Sejarah'\], \['jawatankuasa'/);
  assert.match(readFileSync('vite.config.js', 'utf8'), /sejarah: 'sejarah\/index\.html'/);
  assert.match(readFileSync('src/meta.ts', 'utf8'), /'\/sejarah\/':.*History \| Liga Mahasiswa/);
});
