import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

function exportRows(headers, rows) {
  const reads = [];
  const cache = new Map();
  const context = vm.createContext({
    CacheService: { getScriptCache: () => ({ get: key => cache.get(key), put: (key, value) => cache.set(key, value) }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: name => {
      reads.push(name);
      return {
        getLastRow: () => rows.length + 1,
        getLastColumn: () => headers.length,
        getDataRange: () => ({ getDisplayValues: () => [headers, ...rows].map(row => [...row]) }),
      };
    } }) },
    spreadsheetId: () => 'private-fixture-id',
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: text => ({ setMimeType: () => text }) },
    reply: data => JSON.stringify(data),
  });
  vm.runInContext(readFileSync('scripts/liga-content.gs', 'utf8'), context);
  return { data: JSON.parse(context.ligaSiteContent()), reads };
}

test('exporter reads only Elemen with the new interleaved bilingual column order', () => {
  const { data, reads } = exportRows(
    ['SEKSYEN', 'KATEGORI', 'CATEGORY', 'ELEMEN', 'ELEMENT', 'PENERANGAN', 'DESCRIPTION'],
    [
      ['/utama', 'Pengenalan', 'Introduction', 'Apa itu Liga', 'What is Liga', 'Teks asal.', 'Sheet copy. Hehe'],
      ['/sejarah', '', '', '', '', 'Perenggan satu.\n\nPerenggan dua.', 'Paragraph one.\n\nParagraph two.'],
      ['', '', '', '', '', '', ''],
    ],
  );
  assert.deepEqual(reads, ['Elemen']);
  assert.equal(data.version, 2);
  assert.deepEqual(Object.keys(data.sheets), ['Elemen']);
  assert.equal(data.sheets.Elemen.length, 2);
  assert.equal(data.sheets.Elemen[0].en.PENERANGAN, 'Sheet copy. Hehe');
  assert.equal(data.sheets.Elemen[1].my.ELEMEN, '');
  assert.equal(data.sheets.Elemen[1].my.PENERANGAN, 'Perenggan satu.\n\nPerenggan dua.');
});

test('exporter resolves headers by name, not column position, and rejects duplicates', () => {
  const result = exportRows(
    ['DESCRIPTION', 'ELEMENT', 'ELEMEN', 'KATEGORI', 'CATEGORY', 'SEKSYEN', 'PENERANGAN'],
    [['English description', 'English title', 'Tajuk', 'Kategori', 'Category', '/sejarah', 'Penerangan']],
  );
  assert.equal(result.data.sheets.Elemen[0].en.ELEMEN, 'English title');
  assert.equal(result.data.sheets.Elemen[0].my.SEKSYEN, '/sejarah');
  const invalid = exportRows(['SEKSYEN', 'KATEGORI', 'CATEGORY', 'ELEMEN', 'ELEMENT', 'PENERANGAN', 'DESCRIPTION', 'DESCRIPTION'], []);
  assert.equal(invalid.data.ok, false);
});
