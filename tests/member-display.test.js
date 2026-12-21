import { test } from 'node:test';
import assert from 'node:assert/strict';
import { memberDisplayName, memberCategoryLabel, instagramProfile, emailDraft, matchesMemberQuery } from '../src/member-display.ts';

test('member display omits standalone patronymic markers without changing legal names', () => {
  for (const [name, expected] of [
    ['Alyaah Hani binti Anuar', 'Alyaah Hani Anuar'],
    ['Adam BIN Ahmad', 'Adam Ahmad'],
    ['Ravi A/L Kumar', 'Ravi Kumar'],
    ['Devi a/p Kumar', 'Devi Kumar'],
    ['Robin Bintang', 'Robin Bintang'],
    ["'Alyaah bin Anuar", "'Alyaah Anuar"],
  ]) assert.equal(memberDisplayName(name), expected);
});

test('card names always use title case and profile handles use lowercase', () => {
  assert.equal(memberDisplayName('ADAM BIN aHMAD'), 'Adam Ahmad');
  assert.equal(memberDisplayName("NUR AIN O'CONNOR"), "Nur Ain O'Connor");
  assert.equal(instagramProfile('Mixed.Case'), 'https://www.instagram.com/mixed.case/');
});

test('member labels translate the default but preserve alumni and manually supplied offices', () => {
  assert.equal(memberCategoryLabel('Ahli', 'MY'), 'Ahli');
  assert.equal(memberCategoryLabel('Ahli', 'EN'), 'Member');
  assert.equal(memberCategoryLabel('Alumni', 'EN'), 'Alumni');
  assert.equal(memberCategoryLabel('Presiden', 'EN'), 'President');
  assert.equal(memberCategoryLabel('Setiausaha', 'EN'), 'Secretary');
});

test('Instagram links accept real handles and reject unsafe or unrelated URLs', () => {
  assert.equal(instagramProfile('@test.user'), 'https://www.instagram.com/test.user/');
  assert.equal(instagramProfile('https://instagram.com/test.user/'), 'https://www.instagram.com/test.user/');
  for (const value of ['', 'javascript:alert(1)', 'https://evil.example/test.user', 'https://instagram.com/test/user', 'a..b', '.user', 'a'.repeat(31)]) assert.equal(instagramProfile(value), undefined, value);
});

test('email links open a draft without permitting injected headers', () => {
  assert.equal(emailDraft('qa@example.com'), 'mailto:qa%40example.com');
  for (const value of ['a@example.com?bcc=other@example.com', 'a@example.com\r\nBcc:x@example.com', '<img>', 'javascript:alert(1)']) assert.equal(emailDraft(value), undefined, value);
});

test('client narrowing matches backend name and exact-ID searches', () => {
  const member = { id: 12, name: 'Alyaah Hani binti Anuar' };
  assert.equal(matchesMemberQuery(member, 'Hani Anuar'), true);
  assert.equal(matchesMemberQuery(member, 'Hani binti'), true);
  assert.equal(matchesMemberQuery(member, '#12'), true);
  assert.equal(matchesMemberQuery(member, '#1'), false);
  assert.equal(matchesMemberQuery(member, 'Other'), false);
});
