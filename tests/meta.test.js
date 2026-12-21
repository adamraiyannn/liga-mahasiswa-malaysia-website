import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { siteMetadata } from '../src/meta.ts';
import { brandAssets } from '../scripts/brand.mjs';

test('site metadata replaces outdated intro copy and icons without altering the body', () => {
  const source = '<html lang="ms"><head><title>Old</title><meta name="description" content="football"><link rel="icon" href="/favicon.svg"></head><body>Preserved intro</body></html>';
  const assets = { icon: '/icon.png', touch: '/touch.png', share: '/share.png' };
  const html = siteMetadata(source, '/index.html', assets);
  assert.doesNotMatch(html, /football|favicon.svg/);
  assert.match(html, /<title>Liga Mahasiswa Malaysia<\/title>/);
  assert.match(html, /href="\/icon.png"/);
  assert.match(html, /og:image" content="https:\/\/ligamahasiswa.pages.dev\/share.png/);
  assert.match(html, /data-en="A nonpartisan student movement/);
  assert.match(html, /<body>Preserved intro<\/body>/);
  assert.equal(siteMetadata(html, '/index.html', assets), html);
});

test('metadata retains private-page noindex and never includes query tokens', () => {
  const html = siteMetadata('<head><meta name="robots" content="noindex"></head>', '/sahkan/index.html?t=private', { icon: '/i.png', touch: '/t.png', share: '/s.png' });
  assert.match(html, /name="robots" content="noindex"/);
  assert.doesNotMatch(html, /private/);
  assert.match(html, /rel="canonical" href="https:\/\/ligamahasiswa.pages.dev\/sahkan\/"/);
});

test('brand assets use real national artwork and crawler-compatible PNG dimensions', async () => {
  const brand = await brandAssets();
  assert.match(brand.icon, /^\/icon-[a-f0-9]{12}\.png$/);
  const { data, info } = await sharp(brand.files[0].source).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(data[3], 0, 'Tab icon corner must remain transparent');
  let visible = false;
  for (let offset = 3; offset < data.length; offset += info.channels) if (data[offset] > 0) visible = true;
  assert.ok(visible, 'Tab icon must retain visible logo artwork');
  const dimensions = [[96, 96], [180, 180], [1200, 630]];
  for (let index = 0; index < dimensions.length; index++) {
    const metadata = await sharp(brand.files[index].source).metadata();
    assert.deepEqual([metadata.width, metadata.height], dimensions[index]);
    assert.equal(metadata.format, 'png');
  }
  assert.match(brand.svgIcon, /^\/icon-[a-f0-9]{12}\.svg$/);
  const markup = brand.files[3].source.toString();
  assert.match(markup, /<svg\b/);
  assert.doesNotMatch(markup, /<script\b|\bonload\s*=/i);
  const html = siteMetadata('<head></head>', '/', brand);
  assert.match(html, /type="image\/svg\+xml" sizes="any"/);
});
