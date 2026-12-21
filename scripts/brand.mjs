import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

// Touch/share use published artwork; tab logo is the user's explicit attachment.
export async function brandAssets() {
  const directory = JSON.parse(await readFile('data/committee.json', 'utf8'));
  const logo = directory.nationalLogos?.black || directory.nationalLogos?.default;
  if (!/^\/media\/committee\/[a-f0-9]{64}\.webp$/.test(logo || '')) throw new Error('A published national logo is required for site icons.');
  const input = await readFile(`public${logo}`);
  const tabInput = await readFile('src/tab-logo.svg');
  const tabVersion = createHash('sha256').update('tab-svg-v1').update(tabInput).digest('hex').slice(0, 12);
  const version = createHash('sha256').update('brand-v1').update(input).digest('hex').slice(0, 12);
  async function image(width, height, inset, source = input, background = '#000000') {
    const artwork = await sharp(source).resize({ width: width - inset * 2, height: height - inset * 2, fit: 'inside' }).png().toBuffer();
    return sharp({ create: { width, height, channels: 4, background } }).composite([{ input: artwork, gravity: 'centre' }]).png().toBuffer();
  }
  const files = [
    { name: `icon-${tabVersion}.png`, source: await image(96, 96, 6, tabInput, '#ffffff00') },
    { name: `touch-${version}.png`, source: await image(180, 180, 16) },
    { name: `share-${version}.png`, source: await image(1200, 630, 120) },
    { name: `icon-${tabVersion}.svg`, source: tabInput },
  ];
  return { files, icon: `/${files[0].name}`, touch: `/${files[1].name}`, share: `/${files[2].name}`, svgIcon: `/${files[3].name}` };
}
