import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prefetchablePage } from '../src/navigation-prefetch.ts';

test('navigation warms only safe same-origin root static pages', () => {
  const current = 'https://example.com/utama/';
  assert.equal(prefetchablePage('/ahli/', current), 'https://example.com/ahli/');
  assert.equal(prefetchablePage('/kampus/um/#contact', current), 'https://example.com/kampus/um/');
  for (const href of ['/', '/utama/', '/api/ahli?q=Adam', '/sahkan/?t=private', '/daftar/?emel=private@example.com', '/v2/ahli/', 'https://other.example/ahli/', 'mailto:qa@example.com', 'javascript:alert(1)']) {
    assert.equal(prefetchablePage(href, current), undefined, href);
  }
});
