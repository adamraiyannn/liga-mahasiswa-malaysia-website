import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const base = process.env.SEJARAH_URL || 'http://localhost:4195';
const output = new URL('./previews/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const failures = [];
let checks = 0;
const headings = [
  'Asas Penubuhan Liga', 'Mahasiswa Pasca-2018', 'Penubuhan Liga Mahasiswa',
  'Sembang Pacak Pertama', 'Solidariti Mahasiswa Serantau',
  'Liga Mahasiswa Malaysia', 'Perjuangan Belum Selesai',
];
try {
  for (const concept of [1, 2, 3]) {
    for (const width of [320, 390, 844, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: width === 844 ? 390 : 900 } });
      page.on('pageerror', error => failures.push(error.message));
      page.on('response', response => {
        if (response.status() >= 400) failures.push(`${response.status()}: ${response.url()}`);
      });
      await page.goto(`${base}/concepts/sejarah/?konsep=${concept}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator('h1').count(), 1);
      for (const heading of headings) {
        assert.equal(await page.getByRole('heading', { name: heading, exact: true }).count(), 1);
      }
      assert.equal(await page.locator('.concept-nav [aria-current="page"]').count(), 1);
      const sources = await page.locator('main img').evaluateAll(images => images.map(image => image.getAttribute('src')));
      assert.equal(new Set(sources).size, sources.length, 'Photos must not repeat');
      // Load lazy images before both validating resources and taking full-page screenshots.
      await page.locator('main img').evaluateAll(images => Promise.all(images.map(async image => {
        image.loading = 'eager';
        await image.decode();
      })));
      for (const theme of ['dark', 'light']) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('.theme').click();
        await page.mouse.move(0, 0);
        await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished)));
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${concept}/${width}/${theme}: page overflow`);
        const overflow = await page.locator('h1,h2,main p,.concept-nav a').evaluateAll(elements => elements
          .filter(element => element.scrollWidth > element.clientWidth + 1).map(element => element.textContent));
        assert.deepEqual(overflow, [], `${concept}/${width}/${theme}: text overflow`);
        if (width === 1440) {
          await page.screenshot({ path: fileURLToPath(new URL(`${concept}-${theme}.png`, output)), fullPage: true });
          await page.screenshot({ path: fileURLToPath(new URL(`${concept}-${theme}-hero.png`, output)) });
        }
        if (width === 390 && theme === 'dark') {
          await page.screenshot({ path: fileURLToPath(new URL(`${concept}-mobile.png`, output)), fullPage: true });
        }
        checks++;
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
      assert.equal(await page.locator('html').evaluate(element => getComputedStyle(element).scrollBehavior), 'auto');
      if (concept === 2) {
        await page.locator('.chapter-index a').nth(3).click();
        await page.waitForFunction(() => location.hash === '#cerita-4');
        assert.ok(await page.locator('#cerita-4').evaluate(element => {
          const rect = element.getBoundingClientRect();
          return rect.top >= 0 && rect.top < innerHeight;
        }));
        const wash = await page.locator('.wash').evaluate(element => ({
          opacity: getComputedStyle(element).opacity, mask: getComputedStyle(element).maskImage,
        }));
        assert.equal(wash.opacity, '0.075');
        assert.match(wash.mask, /linear-gradient/);
        assert.ok((wash.mask.match(/rgba\(0, 0, 0, 0\)/g) || []).length >= 2);
      }
      await page.close();
    }
  }
  assert.deepEqual(failures, [], 'No console or resource failures');
  const tiles = await Promise.all([1, 2, 3].map(async (concept, index) => ({
    input: await sharp(fileURLToPath(new URL(`${concept}-dark-hero.png`, output))).resize(720, 450).toBuffer(),
    left: index * 720, top: 0,
  })));
  await sharp({ create: { width: 2160, height: 450, channels: 3, background: '#000' } })
    .composite(tiles).png().toFile(fileURLToPath(new URL('comparison.png', output)));
  console.log(`PASS: ${checks} concept/viewport/theme combinations, content, resources, unique photos, chapter links and reduced motion.`);
} finally {
  await browser.close();
}
