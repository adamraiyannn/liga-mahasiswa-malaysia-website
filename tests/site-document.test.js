import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { siteDocumentMarkup } from '../src/site-document.ts';

test('documents discourage browser translation without changing their actual language', () => {
  const html = '<html lang="ms" class="landing-page"><head></head><body><span class="footer-copyright">©2026</span><span data-current-year>2026</span></body></html>';
  const result = siteDocumentMarkup(html, 2034);
  assert.match(result, /lang="ms"/);
  assert.match(result, /class="landing-page notranslate"/);
  assert.match(result, /translate="no"/);
  assert.match(result, /<meta name="google" content="notranslate"/);
  assert.match(result, /©2034/);
  assert.match(result, /data-current-year>2034/);
  assert.equal(siteDocumentMarkup(result, 2034), result);
});

test('footer year refreshes on page load, restored pages and tab visibility', () => {
  const nodes = [{ textContent: '' }, { textContent: '' }];
  const windowEvents = {};
  const documentEvents = {};
  let year = 2032;
  const context = vm.createContext({ exports: {}, Date: class { getFullYear() { return year; } },
    window: { addEventListener: (name, fn) => { windowEvents[name] = fn; } },
    document: { hidden: false, querySelectorAll: selector => [nodes[selector === '.footer-copyright' ? 0 : 1]], addEventListener: (name, fn) => { documentEvents[name] = fn; } },
  });
  vm.runInContext(ts.transpileModule(readFileSync('src/site-document.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, context);
  context.exports.setupCurrentYear();
  assert.equal(nodes[0].textContent, '©2032');
  year = 2033;
  windowEvents.pageshow();
  assert.equal(nodes[1].textContent, '2033');
  year = 2034;
  documentEvents.visibilitychange();
  assert.equal(nodes[0].textContent, '©2034');
});

test('campus background layers retain the standing top and bottom fade contract', () => {
  const tokens = readFileSync('src/liga-tokens.css', 'utf8');
  const campus = readFileSync('src/campuses.css', 'utf8');
  assert.match(tokens, /--section-image-fade:linear-gradient\(to bottom,transparent 0%,#000 18%,#000 82%,transparent 100%\)/);
  for (const layer of ['before', 'after']) assert.match(campus, new RegExp(`\\.campus-presentation::${layer}\\{[^}]*mask-image:var\\(--section-image-fade\\)`));
});
