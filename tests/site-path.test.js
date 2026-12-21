import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sitePath, siteMarkup, unprefixedPath } from '../src/site-path.ts';

test('root paths preserve navigation/media and strip legacy v2 prefixes', () => {
  for (const path of ['/utama/', '/cawangan/um/', '/media/portrait.webp', '/ahli/?id=1', '/']) assert.equal(sitePath(path), path);
  for (const path of ['#prinsip', 'https://example.org/', '//example.org/a']) assert.equal(sitePath(path), path);
  assert.equal(sitePath('/v2/utama/?q=1#test'), '/utama/?q=1#test');
  assert.equal(unprefixedPath('/v2/cawangan/um/'), '/cawangan/um/');
});

test('HTML URL rewriting preserves external links/fragments and migrates old URLs', () => {
  const html = `<a href="/cawangan/um/">UM</a><img src='/media/a.webp'><span style="background:url('/media/b.webp')"></span><a href="#teras">Teras</a><a href="https://example.org/">Other</a><iframe src="/v2/index.html"></iframe>`;
  const result = siteMarkup(html);
  assert.match(result, /href="\/cawangan\/um\/"/);
  assert.match(result, /src='\/media\/a.webp'/);
  assert.match(result, /url\('\/media\/b.webp'\)/);
  assert.match(result, /src="\/index.html"/);
  assert.match(result, /href="#teras"/);
  assert.match(result, /href="https:\/\/example.org\/"/);
  assert.equal(siteMarkup(result), result);
});
