import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const seed = JSON.parse(readFileSync('data/english-seed.json', 'utf8'));
function setup() {
  let writes = 0;
  const data = {};
  const tabs = {};
  for (const [name, entries] of Object.entries(seed.sheets)) {
    const headers = [...Object.keys(entries[0].expectedMalay), ...Object.keys(entries[0].english)];
    const rows = [headers, ...entries.map(entry => headers.map(header => entry.expectedMalay[header] || ''))];
    data[name] = rows;
    tabs[name] = {
      getDataRange: () => ({ getDisplayValues: () => rows.map(row => [...row]) }),
      getRange: (row, col) => ({
        getValue: () => rows[row - 1][col - 1],
        getFormula: () => '',
        setValue: value => { writes++; rows[row - 1][col - 1] = value; },
      }),
    };
  }
  const context = vm.createContext({
    SpreadsheetApp: { openById: () => ({ getSheetByName: name => tabs[name] }), flush() {} },
    spreadsheetId: () => 'fixture',
    CacheService: { getScriptCache: () => ({ remove() {} }) },
  });
  vm.runInContext(readFileSync('scripts/fill-english.gs', 'utf8'), context);
  return { fill: commit => context.ligaFillEnglish(seed, commit), data, writes: () => writes };
}

test('reviewed English migration previews safely, preserves user English and never edits Malay', () => {
  const fixture = setup();
  fixture.data['/utama'][1][4] = 'Already written by user';
  const beforeMalay = Object.fromEntries(Object.entries(fixture.data).map(([name, rows]) => [name, rows.slice(1).map(row => row.slice(0, Object.keys(seed.sheets[name][0].expectedMalay).length))]));
  const preview = fixture.fill(false);
  assert.ok(preview.filled > 100);
  assert.equal(fixture.writes(), 0);
  assert.equal(preview.preserved, 1);
  fixture.fill(true);
  assert.equal(fixture.data['/utama'][1][4], 'Already written by user');
  assert.equal(fixture.fill(true).filled, 0);
  for (const [name, rows] of Object.entries(fixture.data)) {
    assert.deepEqual(rows.slice(1).map(row => row.slice(0, Object.keys(seed.sheets[name][0].expectedMalay).length)), beforeMalay[name]);
  }
});

test('changed Malay blocks all English writes pending review', () => {
  const fixture = setup();
  fixture.data.Elemen[2][2] = 'A changed principle name';
  assert.throws(() => fixture.fill(true), /Malay source changed/);
  assert.equal(fixture.writes(), 0);
});
