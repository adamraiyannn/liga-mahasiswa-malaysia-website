import { test } from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { optimizeLogo } from '../scripts/drive-sync.mjs';

test('logo optimization preserves intentionally asymmetric transparent canvas', async () => {
  const artwork = await sharp({ create: { width: 20, height: 50, channels: 4, background: '#fff' } }).png().toBuffer();
  const input = await sharp({ create: { width: 200, height: 120, channels: 4, background: '#0000' } }).composite([{ input: artwork, left: 110, top: 15 }]).png().toBuffer();
  const output = await optimizeLogo(input);
  const metadata = await sharp(output).metadata();
  assert.equal(metadata.width, 200);
  assert.equal(metadata.height, 120);
  const { data, info } = await sharp(output).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.equal(data[(15 * info.width + 110) * 4 + 3], 255);
  assert.equal(data[(15 * info.width + 109) * 4 + 3], 0);
  assert.equal(data[3], 0);
});
