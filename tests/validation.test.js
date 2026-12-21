import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeInstagram, sanitizeName, validInstagram, validName, validEmail, validPhone } from '../src/validation.ts';

test('Instagram input strips spaces, prefix and non-username characters', () => {
  assert.equal(sanitizeInstagram('@liga mahasiswa!💬'), 'ligamahasiswa');
  assert.equal(sanitizeInstagram('liga.my_01'), 'liga.my_01');
  assert.equal(sanitizeInstagram('a'.repeat(40)).length, 30);
});

test('Instagram usernames reject invalid periods, spaces and symbols', () => {
  for (const value of ['liga.my', 'liga_01', 'a', '_liga']) assert.equal(validInstagram(value), true, value);
  for (const value of ['', 'liga my', '.liga', 'liga.', 'liga..my', 'liga!', 'a'.repeat(31)]) assert.equal(validInstagram(value), false, value);
});

test('Names keep letters, spaces and permitted punctuation only', () => {
  // A single trailing space is kept so two-word names remain typeable.
  assert.equal(sanitizeName("  'Alyaah   Hani 2 ").trim(), "'Alyaah Hani");
  assert.equal(sanitizeName('Nur-Aiman bin Othman'), 'Nur-Aiman bin Othman');
  for (const value of ["'Alyaah Hani", 'Nur-Aiman Othman', 'A. Rahman', "'Alyaah Hani "]) assert.equal(validName(value), true, value);
  for (const value of ['2', 'A', 'A1', 'A  B', '  A']) assert.equal(validName(value), false, value);
});

test('Email input requires a complete address', () => {
  assert.equal(validEmail('liga+chapter@example.org'), true);
  for (const value of ['ligamail', 'liga@', '@example.org', 'liga @example.org', 'liga@example', 'liga..my@example.org', 'liga@-example.org', 'liga@example..org']) assert.equal(validEmail(value), false, value);
});

test('Phone input uses digits and a total international length at most 15', () => {
  assert.equal(validPhone('123456789', '+60'), true);
  assert.equal(validPhone('12ab56789', '+60'), false);
  assert.equal(validPhone('1234', '+60'), false);
  assert.equal(validPhone('123456789012345', '+60'), false);
});
