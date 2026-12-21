import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
const context = vm.createContext({ exports: {}, require: () => ({ escapeHtml: text => text.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]) }) });
vm.runInContext(ts.transpileModule(readFileSync('src/legal.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, context);
const { privacy, terms, legalMarkup } = context.exports;

test('legal sections have complete Malay and English authored pairs', () => {
  for (const section of [...privacy, ...terms]) {
    for (const pair of [section.title, ...section.text]) {
      assert.equal(pair.length, 2);
      assert.ok(pair.every(text => text.trim().length > 0));
      assert.notEqual(pair[0], pair[1]);
    }
  }
});

test('legal pages disclose live processing, public contacts and reciprocal links', () => {
  const notice = legalMarkup(true);
  assert.match(notice, /publicly searchable/);
  assert.match(notice, /Google Sheets/);
  assert.match(notice, /Cloudflare/);
  assert.match(notice, /No fixed automatic deletion/);
  assert.match(notice, /data-title-en=/);
  assert.match(notice, /href="\/terms-and-conditions\/"/);
  assert.match(legalMarkup(false), /href="\/privacy-policy\/"/);
  assert.doesNotMatch(notice, /belum diaktifkan|Draf untuk/);
  assert.match(legalMarkup(false), /cannot lawfully be excluded/);
  assert.match(notice, /Privacy &lt;em&gt;Policy\./);
  assert.match(legalMarkup(false), /Terms and &lt;em&gt;Conditions\./);
  assert.match(notice, /class="legal-section"/);
  assert.match(notice, /class="legal-paragraphs"/);
  assert.doesNotMatch(notice, /<br\s*\/?\s*>/);
});
