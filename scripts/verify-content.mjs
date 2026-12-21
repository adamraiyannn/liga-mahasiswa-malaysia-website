import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const base = process.env.CONTENT_URL || 'http://localhost:4195';
const snapshot = JSON.parse(await readFile('data/site-content.json', 'utf8'));
const browser = await chromium.launch({ channel: 'msedge' });
const errors = [];
try {
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
      if (/script\.google\.com|translate\.google/.test(request.url())) errors.push('Visitor unexpectedly called a Google translation service');
    });
    await page.route('**/api/statistik', route => route.fulfill({ json: { ok: true, total: 137 } }));
    for (const path of ['/utama/', '/sejarah/']) {
      for (const mode of ['sheet', 'original']) {
        await page.goto(`${base}${path}?b=EN&english=${mode}`, { waitUntil: 'networkidle' });
        await page.locator('[data-title-en-original]').first().waitFor({ state: 'attached' });
        assert.equal(await page.locator('html').getAttribute('lang'), 'en');
        assert.ok(await page.locator('[data-title-en-original]').count() > 0);
        assert.deepEqual(await page.locator('[data-title-my]').evaluateAll((elements, mode) => elements.filter(element => {
          const raw = (mode === 'original' ? element.dataset.titleEnOriginal ?? element.dataset.titleEn : element.dataset.titleEn) || '';
          const template = document.createElement('template');
          template.innerHTML = raw;
          const expected = element.hasAttribute('data-copy-plain') ? raw : template.content.textContent;
          return element.textContent !== expected;
        }).map(element => element.tagName), mode), []);
        await page.locator('#language-toggle').click();
        assert.equal(await page.locator('html').getAttribute('lang'), 'ms');
        if (path === '/utama/') {
          assert.equal(await page.locator('.aksi-slide').count(), snapshot.sheets.Elemen.filter(row => row.my.SEKSYEN.toLowerCase() === 'aksi').length);
          const order = await page.locator('main>section').evaluateAll(elements => elements.map(element => element.id));
          const ids = { pengenalan: 'apa', slogan: 'slogan', teras: 'teras', aksi: 'aksi', ahli: 'bilangan-ahli', jawatankuasa: 'jawatankuasa', kampus: 'kampus', media: 'media', daftar: 'sertai' };
          const expected = snapshot.sheets.Elemen.filter(row => row.my.SEKSYEN.toLowerCase() === '/utama').map(row => ids[row.my.KATEGORI.toLowerCase()]);
          assert.deepEqual(order, expected);
          const first = await page.locator('.aksi-slide.is-current h3').textContent();
          await page.locator('[data-aksi-next]').click();
          assert.notEqual(await page.locator('.aksi-slide.is-current h3').textContent(), first);
          await page.locator('[data-aksi-prev]').click();
          assert.equal(await page.locator('.aksi-slide.is-current h3').textContent(), first);
          await page.locator('[data-principle="2"]').click();
          assert.equal(await page.locator('[data-principle="2"]').getAttribute('aria-selected'), 'true');
        } else {
          assert.equal(await page.locator('.history-section').count(), snapshot.sheets.Elemen.filter(row => row.my.SEKSYEN.toLowerCase() === '/sejarah').length);
        }
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      }
      // A saved comparison preference from the rejected trial must not override
      // the sheet's English on an ordinary EN page visit.
      await page.evaluate(() => sessionStorage.setItem('liga-english-mode', 'original'));
      await page.goto(`${base}${path}?b=EN`, { waitUntil: 'networkidle' });
      await page.locator('[data-title-en-original]').first().waitFor({ state: 'attached' });
      const target = path === '/utama/' ? '#principles-heading' : '.history-reading';
      assert.ok(await page.locator(target).first().evaluate(element => {
        const template = document.createElement('template');
        template.innerHTML = element.dataset.titleEn;
        return element.textContent === (element.hasAttribute('data-copy-plain') ? element.dataset.titleEn : template.content.textContent);
      }));
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('PASS: bilingual sheet content, optional English archive, MY round trip, homepage order, Teras/Aksi interactions and mobile/desktop. No machine translation.');
} finally {
  await browser.close();
}
