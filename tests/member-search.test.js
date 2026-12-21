import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

test('sheet search matches names and exact IDs and exposes only card fields', () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync('scripts/liga-sheets-webapp.gs', 'utf8'), context);
  const sheet = { getDataRange: () => ({ getValues: () => [
    ['ID', 'NAMA', 'INSTITUSI', 'STATUS', 'EMEL', 'TEMPAT', 'MOTIVASI', 'AKRONIM', 'TELEFON'],
    ['4', 'Adam Test', 'University', 'Mahasiswa', 'test@example.com', 'Private area', 'Private answer', 'UM', '60123456789'],
    ['14', 'Other Name', '', 'Alumni', '', '', '', 'UTeM', ''],
  ] }) };
  const search = query => JSON.parse(JSON.stringify(context.searchMembers(sheet, query)));
  assert.equal(search('ADAM').members[0].id, 4);
  assert.equal(search('#4').members.length, 1);
  assert.equal(search('4').members[0].name, 'Adam Test');
  assert.equal(search('missing').members.length, 0);
  assert.equal(search('').ok, false);
  assert.equal(search('x'.repeat(151)).ok, false);
  assert.equal(search('Adam').members[0].branch, 'Liga Mahasiswa UM');
  assert.equal(search('Adam').members[0].category, 'Ahli');
  assert.equal(search('14').members[0].branch, 'SPARC UTeM');
  assert.equal(search('14').members[0].category, 'Alumni');
  assert.deepEqual(Object.keys(search('Adam').members[0]).sort(), ['branch', 'category', 'email', 'id', 'instagram', 'name', 'national']);
});

test('manual office and national overrides control the card without changing sheet values', () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync('scripts/liga-sheets-webapp.gs', 'utf8'), context);
  const rows = [
    ['ID', 'NAMA', 'STATUS', 'AKRONIM', 'JAWATAN', 'KEBANGSAAN'],
    [1, 'National Member', 'Mahasiswa', 'UM', 'Presiden', ' Yes '],
    [2, 'Campus Member', 'Alumni', 'UM', 'Setiausaha', ''],
    [3, 'Alumni Member', 'Alumni', 'UM', '', ''],
    [4, 'Student Member', 'Mahasiswa', 'UM', '', 'No'],
  ];
  const before = JSON.stringify(rows);
  const sheet = { getDataRange: () => ({ getValues: () => rows.map(row => [...row]) }) };
  const search = id => context.searchMembers(sheet, '#' + id).members[0];
  assert.equal(search(1).category, 'Presiden');
  assert.equal(search(1).branch, 'Liga Mahasiswa Malaysia');
  assert.equal(search(1).national, true);
  assert.equal(search(2).category, 'Setiausaha');
  assert.equal(search(2).branch, 'Liga Mahasiswa UM');
  assert.equal(search(2).national, false);
  assert.equal(search(3).category, 'Alumni');
  assert.equal(search(4).category, 'Ahli');
  assert.equal(JSON.stringify(rows), before);
});

test('public registration cannot set the two manually managed columns', () => {
  let appended;
  const range = { setNumberFormat: () => range, setValue: () => range };
  let locked = false;
  const context = vm.createContext({ Utilities: { formatDate: () => '11/11/2026 12:00:00' }, SpreadsheetApp: { flush() {} }, LockService: { getScriptLock: () => ({ tryLock: () => { locked = true; return true; }, releaseLock: () => { locked = false; }, hasLock: () => locked }) } });
  vm.runInContext(readFileSync('scripts/liga-sheets-webapp.gs', 'utf8'), context);
  context.getSheet = () => ({ appendRow: row => { assert.equal(locked, true); appended = Array.from(row); }, getLastRow: () => 2, getRange: () => range });
  context.reply = value => value;
  context.findDuplicate = () => null;
  context.readVerified = () => true;
  context.nextRekod = () => '261111001';
  context.nextMemberId = () => 1;
  context.clearVerification = () => {};
  const result = context.doPost({ postData: { contents: JSON.stringify({ nama: 'TEST mEMBER', emel: 'qa@example.com', jawatan: 'Presiden', kebangsaan: 'Yes' }) } });
  assert.equal(result.ok, true);
  assert.equal(appended.length, 23);
  assert.equal(appended[3], 'Test Member');
  assert.equal(locked, false);
  assert.deepEqual(appended.slice(-2), ['', '']);
});

test('place-header migration changes only the header once, not historical rows', () => {
  const properties = new Map([['SHEET_ID', 'private-id']]);
  const writes = [];
  let reads = 0;
  const sheet = { getRange: (row, col) => {
    assert.equal(row, 1); assert.ok([8, 11].includes(col)); ++reads;
    return { getValue: () => col === 8 ? 'ALAMAT' : 'KAMPUS', setValue: value => writes.push(value) };
  } };
  const context = vm.createContext({
    PropertiesService: { getScriptProperties: () => ({ getProperty: key => properties.get(key), setProperty: (key, value) => properties.set(key, value) }) },
    SpreadsheetApp: { openById: () => ({ getSheetByName: () => sheet }) },
  });
  vm.runInContext(readFileSync('scripts/liga-sheets-webapp.gs', 'utf8'), context);
  context.getSheet(); context.getSheet();
  assert.deepEqual(writes, ['TEMPAT', 'CAWANGAN']);
  assert.equal(reads, 2);
});

test('search accepts the displayed name without patronymic markers', () => {
  const context = vm.createContext({});
  vm.runInContext(readFileSync('scripts/liga-sheets-webapp.gs', 'utf8'), context);
  const sheet = { getDataRange: () => ({ getValues: () => [
    ['ID', 'NAMA'], [1, 'Alyaah Hani binti Anuar'],
  ] }) };
  assert.equal(context.searchMembers(sheet, 'Alyaah Hani Anuar').members.length, 1);
  assert.equal(context.searchMembers(sheet, 'Hani binti').members.length, 1);
});

test('different searches reuse the server card projection without reopening Sheets', () => {
  const saved = new Map();
  let reads = 0;
  const context = vm.createContext({ CacheService: { getScriptCache: () => ({
    get: key => saved.get(key), put: (key, value) => saved.set(key, value),
  }) } });
  vm.runInContext(readFileSync('scripts/liga-sheets-webapp.gs', 'utf8'), context);
  context.getSheet = () => ({ getDataRange: () => ({ getValues: () => {
    ++reads;
    return [['ID', 'NAMA', 'TELEFON', 'MOTIVASI'], [1, 'Test User', '60123456789', 'Private answer']];
  } }) });
  assert.equal(context.cachedMemberSearch('Test').members.length, 1);
  assert.equal(context.cachedMemberSearch('#1').members.length, 1);
  assert.equal(reads, 1);
  assert.equal(JSON.stringify([...saved.values()]).includes('60123456789'), false);
  assert.equal(JSON.stringify([...saved.values()]).includes('Private answer'), false);
  assert.equal(context.cachedMemberSearch('').ok, false);
  assert.equal(reads, 1);
});

test('Kampus rows preserve sheet order, short names and comma-separated principles', () => {
  const context = vm.createContext({ SpreadsheetApp: { openById: () => ({ getSheetByName: name => {
    assert.equal(name, 'Kampus');
    return { getDataRange: () => ({ getDisplayValues: () => [
      ['INSTITUSI', 'NAMA PENUH', 'NAMA PENDEK', 'TERAS', 'SLOGAN', 'INSTAGRAM'],
      ['Malaysia', 'Liga Mahasiswa Malaysia', 'Liga Mahasiswa MY', 'Keadilan Sosial, Intelektualisme', 'One System, One Struggle', 'ligamahasiswa.my'],
      ['Universiti Teknikal Malaysia Melaka', 'Student Power And Rise of Campus Universiti Teknikal Malaysia Melaka', 'SPARC UTeM', 'Autonomi, Keadilan Sosial', '', 'sparc.utem'],
      ['Universiti Malaya', 'Liga Mahasiswa Universiti Malaya', 'Liga Mahasiswa UM', '', '', ''],
    ] }) };
  } }) } });
  vm.runInContext(readFileSync('scripts/liga-sheets-webapp.gs', 'utf8'), context);
  context.spreadsheetId = () => 'private-id';
  const records = JSON.parse(JSON.stringify(context.publicCampusRows()));
  assert.deepEqual(records.map(row => row.id), ['my', 'sparc', 'um']);
  assert.deepEqual(records[1].principles, ['Autonomi', 'Keadilan Sosial']);
  assert.equal(records[0].national, true);
  assert.deepEqual(records[2].principles, []);
});
