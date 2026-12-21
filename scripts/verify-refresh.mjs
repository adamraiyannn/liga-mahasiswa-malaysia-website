import assert from 'node:assert/strict';
import { readFile, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { join } from 'node:path';

const base = process.env.REFRESH_URL || 'http://localhost:4195';
const directory = JSON.parse(await readFile('data/committee.json', 'utf8'));
const content = JSON.parse(await readFile('data/site-content.json', 'utf8'));
const feed = JSON.parse(await readFile('public/media/instagram/posts.json', 'utf8'));
const output = join(process.env.LOCALAPPDATA, 'Temp', 'liga-verify', 'refresh');
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge' });
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    let revised = false;
    await page.route('**/api/statistik', route => route.fulfill({ json: { ok: true, total: 137 } }));
    await page.route('**/api/jawatankuasa', route => route.fulfill({ json: {
      national: [{
        name: revised ? 'Updated committee fixture' : 'Initial committee fixture',
        role: revised ? 'Updated role fixture' : 'Initial role fixture',
        image: directory.national[revised ? 1 : 0].image,
      }], chapters: [],
    } }));
    await page.route('**/api/instagram', route => route.fulfill({ json: {
      ...feed, posts: revised ? [...feed.posts].reverse() : feed.posts,
    } }));
    await page.goto(`${base}/utama/#bilangan-ahli`, { waitUntil: 'networkidle' });
    await page.locator('#bilangan-ahli').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector('[data-member-total]').textContent === '137');
    const wash = await page.locator('#bilangan-ahli').evaluate(element => {
      const style = getComputedStyle(element, '::before');
      return { image: style.backgroundImage, opacity: style.opacity, mask: style.maskImage };
    });
    assert.match(wash.image, /media\/committee/);
    assert.equal(wash.opacity, '0.075');
    assert.ok((wash.mask.match(/rgba\(0, 0, 0, 0\)/g) || []).length >= 2);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => {
      const section = document.querySelector('#bilangan-ahli').getBoundingClientRect();
      const number = document.querySelector('[data-member-total]').getBoundingClientRect();
      return Math.abs(number.y + number.height / 2 - section.y - section.height / 2) < 1;
    });
    const centre = await page.locator('#bilangan-ahli').evaluate(element => {
      const section = element.getBoundingClientRect();
      const number = element.querySelector('[data-member-total]').getBoundingClientRect();
      return {
        x: Math.abs(number.x + number.width / 2 - section.x - section.width / 2),
        y: Math.abs(number.y + number.height / 2 - section.y - section.height / 2),
      };
    });
    assert.ok(centre.x < 1 && centre.y < 1, 'The member total must remain at the section centre');
    await page.locator('#bilangan-ahli').screenshot({ path: join(output, `members-${width}.png`) });
    assert.equal(await page.locator('#committee-gallery strong').textContent(), 'Initial committee fixture');
    revised = true;
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await page.waitForFunction(() => document.querySelector('#committee-gallery strong')?.textContent === 'Updated committee fixture');
    assert.equal(await page.locator('#committee-gallery .portrait-cut img').getAttribute('src'), directory.national[1].image);
    await page.locator('#committee-gallery [data-person]').click();
    assert.equal(await page.locator('#committee-gallery [data-person]').getAttribute('aria-pressed'), 'true');
    await page.locator('#theme-toggle').focus();
    for (const name of ['jawatankuasa', 'kampus', 'daftar', 'ahli']) {
      await page.goto(`${base}/${name}/?b=MY`, { waitUntil: 'networkidle' });
      const row = content.sheets.Elemen.find(row => row.my.SEKSYEN === `/${name}`);
      await page.waitForFunction(() => document.querySelector('#route-main h1'));
      assert.equal(await page.locator('#route-main h1').textContent(), row.my.ELEMEN);
      const intro = page.locator('#route-main h1 + p');
      assert.equal(await intro.textContent(), row.my.PENERANGAN);
      await page.locator('#language-toggle').click();
      assert.equal(await intro.textContent(), row.en.PENERANGAN);
      if (name === 'jawatankuasa') {
        assert.equal(await page.locator('.committee-section').count(), 1);
        const button = page.locator('.committee-gallery [data-person]');
        await button.click();
        assert.equal(await button.getAttribute('aria-pressed'), 'true');
      }
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('PASS: member-band background/fades, live committee photo/role replacement, retained gallery selection, four bilingual page introductions and mobile/desktop.');
} finally {
  await browser.close();
}
