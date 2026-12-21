import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const browser = await chromium.launch({ channel: 'msedge' });
try {
  for (const width of [320, 390, 768, 1440, 2560]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
    await page.goto(`${process.env.AKSI_URL || 'http://localhost:4195'}/utama/#aksi`, { waitUntil: 'networkidle' });
    const section = page.locator('#aksi');
    assert.equal(await section.locator('.aksi-slide').count(), 29);
    assert.equal(await section.locator('.aksi-slide:visible').count(), 1);
    const title = () => section.locator('.is-current h3').textContent();
    const first = await title();
    const background = () => section.locator('.aksi-background.is-current').getAttribute('src');
    const firstBackground = await background();
    await section.locator('[data-aksi-next]').click();
    assert.notEqual(await title(), first);
    assert.notEqual(await background(), firstBackground);
    await section.locator('[data-aksi-prev]').click();
    assert.equal(await title(), first);
    assert.equal(await background(), firstBackground);
    const seen = new Set();
    for (let index = 0; index < 29; index++) {
      seen.add(await title());
      assert.ok(await section.locator('.is-current .aksi-description').isVisible());
      await section.locator('[data-aksi-next]').click();
    }
    assert.equal(seen.size, 29);
    assert.equal(await title(), first);
    await section.locator('.aksi-carousel').focus();
    await page.keyboard.press('ArrowRight');
    assert.notEqual(await title(), first);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await title(), first);
    const stage = section.locator('.aksi-stage');
    const box = await stage.boundingBox();
    await page.mouse.move(box.x + box.width * .8, box.y + 40);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .2, box.y + 40, { steps: 8 });
    await page.mouse.up();
    assert.notEqual(await title(), first);
    await section.locator('[data-aksi-prev]').click();
    assert.equal(await title(), first);
    // Browser pointer events exercise the touch path without suppressing
    // native vertical panning via touch-action.
    await stage.evaluate(element => {
      element.setPointerCapture = () => {};
      element.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 12, pointerType: 'touch', isPrimary: true, button: 0, clientX: 200, clientY: 100 }));
      element.dispatchEvent(new PointerEvent('pointermove', { pointerId: 12, pointerType: 'touch', isPrimary: true, clientX: 120, clientY: 104 }));
      element.dispatchEvent(new PointerEvent('pointerup', { pointerId: 12, pointerType: 'touch', isPrimary: true, clientX: 120, clientY: 104 }));
    });
    assert.notEqual(await title(), first);
    assert.equal(await section.locator('.aksi-position').count(), 0);
    assert.ok(await section.locator('.aksi-slide.is-current').evaluate(element => element.firstElementChild.classList.contains('aksi-category')));
    assert.equal(await stage.evaluate(element => getComputedStyle(element).touchAction), 'pan-y pinch-zoom');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await section.locator('[data-aksi-next]').click();
    assert.ok(await section.locator('.aksi-slide.is-current').evaluate(element => element.getAnimations().length > 0));
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.equal(await section.locator('[role="tab"],input,details,figcaption').count(), 0);
    await page.close();
  }
  console.log('PASS: 29 activities, shuffled history, wrapping, keyboard, drag/swipe, category order, removed count, transitions, reduced motion and five responsive widths.');
} finally {
  await browser.close();
}
