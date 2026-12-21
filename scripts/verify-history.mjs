import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const base = process.env.SEJARAH_URL || 'http://localhost:4195';
const output = join(process.env.LOCALAPPDATA, 'Temp', 'liga-verify', 'sejarah');
await mkdir(output, { recursive: true });
const campus = JSON.parse(await readFile('data/campuses.json', 'utf8'));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
let count = 0;
const paths = ['/utama/', '/sejarah/', '/jawatankuasa/', '/kampus/', '/daftar/', '/ahli/'];
const viewports = [
  [320, 568], [360, 640], [375, 667], [390, 844], [430, 932],
  [568, 320], [667, 375], [700, 900], [768, 1024], [820, 1180],
  [844, 390], [900, 1200], [901, 900], [960, 600], [1024, 600],
  [1024, 768], [1024, 1366], [1100, 900], [1280, 720], [1366, 768],
  [1440, 900], [1920, 1080], [2560, 1080], [2560, 1440], [3440, 1440],
];
try {
  for (const [width, height] of viewports) {
    const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
    await page.addInitScript(() => sessionStorage.setItem('liga-intro-seen', '1'));
    // Verify navigation without querying live member, verification or feed services.
    await page.route('**/api/**', route => route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify(route.request().url().includes('/kampus') ? { ok: true, campuses: campus.campuses } : { ok: false, posts: [] }),
    }));
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()}: ${response.url()}`);
    });
    await page.goto(`${base}/sejarah/`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    const original = await page.locator('.history-reading').evaluateAll(elements => elements.map(element => [...element.querySelectorAll('p')].map(p => p.textContent).join(' ')));
    assert.equal(original.length, 7);
    assert.equal(await page.locator('.history-section').count(), 7);
    await page.locator('.history-image img').evaluateAll(images => Promise.all(images.map(async image => {
      image.loading = 'eager';
      await image.decode();
    })));
    const photos = await page.locator('.history-image img').evaluateAll(images => images.map(image => ({
      source: image.src, opacity: getComputedStyle(image).opacity, filter: getComputedStyle(image).filter,
      mask: getComputedStyle(image.parentElement).maskImage,
    })));
    assert.equal(photos.length, 7);
    assert.equal(new Set(photos.map(photo => photo.source)).size, 7);
    for (const photo of photos) {
      assert.equal(photo.opacity, '1');
      assert.equal(photo.filter, 'none');
      assert.match(photo.mask, /^linear-gradient/);
      assert.ok((photo.mask.match(/rgba\(0, 0, 0, 0\)/g) || []).length >= 4, 'All four foreground edges must fade');
      assert.equal((await page.request.get(photo.source)).status(), 200);
    }
    const washes = await page.locator('.history-section').evaluateAll(sections => sections.map(section => {
      const style = getComputedStyle(section, '::before');
      return { source: style.backgroundImage.match(/url\("([^"]+)"\)/)?.[1], opacity: style.opacity, mask: style.maskImage };
    }));
    assert.equal(new Set([...photos.map(photo => photo.source), ...washes.map(wash => wash.source)]).size, 14, 'Foreground and background photos must all be distinct');
    for (const wash of washes) {
      assert.equal(wash.opacity, '0.075');
      assert.match(wash.mask, /^linear-gradient/);
      assert.ok((wash.mask.match(/rgba\(0, 0, 0, 0\)/g) || []).length >= 2);
      assert.equal((await page.request.get(wash.source)).status(), 200);
    }
    assert.equal(await page.locator('main').evaluate(main => getComputedStyle(main, '::before').display), 'none');
    for (const language of ['MY', 'EN']) {
      if (await page.locator('#language-toggle').textContent() !== language) await page.locator('#language-toggle').click();
      assert.match(await page.title(), language === 'MY' ? /^Sejarah/ : /^History/);
      for (const theme of ['dark', 'light']) {
        if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#theme-toggle').click();
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Page overflow at ${width}/${language}/${theme}`);
        assert.deepEqual(await page.locator('.history-title,.history-reading p,h1').evaluateAll(elements =>
          elements.filter(element => element.scrollWidth > element.clientWidth + 1).map(element => element.textContent)), []);
        const translated = await page.locator('[data-title-my]').evaluateAll(elements => elements.every(element => {
          const template = document.createElement('template');
          template.innerHTML = document.documentElement.lang === 'ms' ? element.dataset.titleMy : element.dataset.titleEn;
          return element.textContent === template.content.textContent;
        }));
        assert.ok(translated, `Incomplete translation at ${width}/${language}/${theme}`);
        assert.equal(await page.locator('.history-section h2:not(.sr-only)').count(), 5);
        assert.equal(await page.locator('.history-section h2.sr-only').count(), 2);
        assert.ok(await page.locator('.history-section').evaluateAll(sections => sections.every(section => {
          const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-height'));
          return section.getBoundingClientRect().height >= innerHeight - header - (section.id === 'asas' ? 64 : 0) - 1;
        })), 'Each section must occupy an available screen, with natural overflow for long copy');
        assert.equal(await page.locator('.history-photo figcaption,.history-photo-note,.history-intro>p').count(), 0);
        assert.ok(await page.locator('.history-title').evaluateAll(titles => titles.every(title =>
          getComputedStyle(title).whiteSpace === 'nowrap' && title.getBoundingClientRect().height <= parseFloat(getComputedStyle(title).lineHeight) + 1
        )), 'Section titles must occupy one line');
        const paragraphStyles = await page.locator('.history-reading p:first-child').evaluateAll(paragraphs => paragraphs.map(p => {
          const style = getComputedStyle(p);
          return JSON.stringify([style.fontSize, style.lineHeight, style.letterSpacing, style.color, style.fontWeight]);
        }));
        assert.equal(new Set(paragraphStyles).size, 1, 'Every explanation must share the opening paragraph style');
        const balance = await page.locator('.history-section').evaluateAll(sections => sections.map(section => {
          const copy = section.querySelector('.history-copy');
          const text = copy.getBoundingClientRect();
          const image = section.querySelector('.history-image').getBoundingClientRect();
          const imageContent = section.querySelector('.history-image img').getBoundingClientRect();
          const reading = section.querySelector('.history-reading').getBoundingClientRect();
          const bounds = section.getBoundingClientRect();
          const layout = section.querySelector('.history-layout').getBoundingClientRect();
          const title = section.querySelector('.history-title')?.getBoundingClientRect();
          const style = getComputedStyle(section);
          const groupTop = section.querySelector('.history-intro')?.getBoundingClientRect().top ?? title?.top ?? image.top;
          return {
            stacked: getComputedStyle(copy).display === 'contents',
            textWidth: text.width, imageWidth: image.width,
            centreDifference: Math.abs(text.y + text.height / 2 - image.y - image.height / 2),
            photoInViewport: image.left >= -1 && image.right <= innerWidth + 1,
            fillsPhoto: Math.abs(imageContent.width - image.width) < 1.5 && Math.abs(imageContent.height - image.height) < 1.5,
            readingContained: reading.top >= bounds.top - 1 && reading.bottom <= bounds.bottom + 1,
            imageContained: image.top >= bounds.top - 1 && image.bottom <= bounds.bottom + 1,
            stackedCentreDifference: Math.abs((groupTop + reading.bottom) / 2 - (bounds.top + parseFloat(style.paddingTop) + bounds.bottom - parseFloat(style.paddingBottom)) / 2),
            noOverlap: getComputedStyle(copy).display === 'contents'
              ? reading.top >= image.bottom + 16
              : reading.right <= image.left + image.width * (innerWidth >= 1101 ? .34 : 0) + 1,
          };
        }));
        for (const section of balance) {
          assert.ok(section.photoInViewport && section.fillsPhoto && section.readingContained && section.imageContained && section.noOverlap, `Content collision/clipping at ${width}x${height}/${language}/${theme}: ${JSON.stringify(section)}`);
          if (!section.stacked) assert.ok(section.centreDifference < 1.5, `Visual centres differ at ${width}x${height}`);
          else assert.ok(section.stackedCentreDifference < 1.5, `Stacked image/text group is not vertically centred at ${width}x${height}`);
        }
        const textWidths = balance.filter(section => !section.stacked).map(section => section.textWidth);
        if (textWidths.length) assert.ok(Math.max(...textWidths) - Math.min(...textWidths) < 1.5, 'All sections must preserve the same text/image proportions');
        if ((width === 390 || width === 1440) && language === 'MY') {
          await page.screenshot({ path: join(output, `${width}-${theme}.png`), fullPage: true });
          await page.screenshot({ path: join(output, `${width}-${theme}-opening.png`) });
        }
        if (language === 'MY' && theme === 'dark' && [768, 844, 1440, 2560].includes(width)) {
          await page.screenshot({ path: join(output, `balanced-${width}x${height}-opening.png`) });
          await page.locator('#sembang-pacak').scrollIntoViewIfNeeded();
          // Element captures may be taller than the viewport. Hide only fixed
          // chrome during this crop so it cannot appear halfway down the image.
          await page.locator('.site-header').evaluate(header => { header.style.visibility = 'hidden'; });
          await page.locator('#sembang-pacak').screenshot({ path: join(output, `balanced-${width}x${height}-reading.png`) });
          await page.locator('.site-header').evaluate(header => { header.style.removeProperty('visibility'); });
          await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
        }
        count++;
      }
    }
    await page.locator('#language-toggle').click();
    assert.deepEqual(await page.locator('.history-reading').evaluateAll(elements => elements.map(element => [...element.querySelectorAll('p')].map(p => p.textContent).join(' '))), original);
    assert.equal(await page.locator('html').evaluate(html => getComputedStyle(html).scrollSnapType), 'none');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const snap = await page.locator('html').evaluate(html => getComputedStyle(html).scrollSnapType);
    assert.equal(snap, 'y mandatory');
    if (width === 1440) {
      await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
      await page.mouse.wheel(0, 900);
      await page.waitForFunction(() => scrollY >= 700);
      await page.evaluate(() => new Promise(resolve => {
        let last = scrollY, steady = 0;
        const settle = () => {
          steady = Math.abs(scrollY - last) < .1 ? steady + 1 : 0;
          last = scrollY;
          if (steady >= 12) resolve();
          else requestAnimationFrame(settle);
        };
        requestAnimationFrame(settle);
      }));
      assert.ok(await page.locator('#pasca-2018').evaluate(section =>
        Math.abs(section.getBoundingClientRect().top - document.querySelector('.site-header').getBoundingClientRect().height) < 2
      ), 'Wheel navigation must settle at the next section below the header');
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    const historyHeading = await page.locator('h1').evaluate(h1 => ({
      x: h1.getBoundingClientRect().x, y: h1.getBoundingClientRect().y, font: getComputedStyle(h1).fontSize,
    }));
    for (const path of ['/sejarah/', '/utama/', '/jawatankuasa/', '/kampus/']) {
      await page.goto(base + path, { waitUntil: 'networkidle' });
      if (path === '/jawatankuasa/' || path === '/kampus/') {
        const heading = await page.locator('h1').evaluate(h1 => ({
          x: h1.getBoundingClientRect().x, y: h1.getBoundingClientRect().y, font: getComputedStyle(h1).fontSize,
        }));
        const stacked = width <= 700 || (width <= 1100 && width / height <= 6 / 5);
        if (stacked) assert.equal(heading.font, historyHeading.font, `Keep the shared H1 scale at ${width}x${height}`);
        else assert.deepEqual(heading, historyHeading, `Desktop page heading must match ${path} at ${width}x${height}`);
      }
      assert.deepEqual(await page.locator('.desktop-nav a').evaluateAll(links => links.map(link => new URL(link.href).pathname)), paths);
      assert.deepEqual(await page.locator('#site-menu nav a').evaluateAll(links => links.map(link => new URL(link.href).pathname)), paths);
      assert.equal(await page.locator(`.desktop-nav a[href="${path}"][aria-current="page"]`).count(), 1);
      if (width <= 900) {
        await page.locator('#menu-toggle').click();
        assert.ok(await page.locator('#site-menu').evaluate(menu => menu.open));
        assert.equal(await page.locator(`#site-menu a[href="${path}"][aria-current="page"]`).count(), 1);
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => document.querySelector('#menu-toggle').getAttribute('aria-expanded') === 'false');
        assert.equal(await page.locator('#menu-toggle').getAttribute('aria-expanded'), 'false');
      } else {
        const boxes = await page.locator('.site-header>.liga-wordmark,.desktop-nav,.header-actions').evaluateAll(elements =>
          elements.map(element => { const rect = element.getBoundingClientRect(); return { left: rect.left, right: rect.right }; }));
        assert.ok(boxes[0].right < boxes[1].left && boxes[1].right < boxes[2].left, `Header overlap at ${width}`);
      }
    }
    await page.close();
  }
  const response = await fetch(base + '/sejarah', { redirect: 'manual' });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/sejarah/');
  assert.deepEqual(errors, []);
  console.log(`PASS: ${count} combinations across ${viewports.length} screen dimensions, MY/EN and both themes; desktop overlap and stacked vertical centring; 14 distinct foreground/background photographs with shared wash opacity and edge fades; unchanged heading coordinates; sentence-preserving translations; reduced-motion-safe snapping; navigation on four routes; no page/resource errors. Screenshots: ${output}`);
} finally {
  await browser.close();
}
