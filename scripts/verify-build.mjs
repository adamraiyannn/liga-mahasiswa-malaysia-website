import assert from 'node:assert/strict';
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const root = resolve('dist');
const snapshot = JSON.parse(await readFile('data/committee.json', 'utf8'));
assert.ok(!(await readdir(root)).includes('v2'), 'Legacy content must redirect, not duplicate');
assert.match(await readFile(join(root, '_redirects'), 'utf8'), /\/v2\/\* \/:splat 301/);
let count = 0;

async function checkUrl(url, source) {
  if (!url.startsWith('/') || url.startsWith('//')) return;
  assert.ok(!url.startsWith('/v2/'), `${source}: Legacy URL survived migration: ${url}`);
  const path = url.split(/[?#]/)[0];
  const target = join(root, decodeURIComponent(path));
  let info;
  try { info = await stat(target); } catch { assert.fail(`${source}: Missing local resource ${url}`); }
  if (info.isDirectory()) await stat(join(target, 'index.html'));
}

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) { await walk(path); continue; }
    if (!/\.(html|css)$/.test(path)) continue;
    const content = await readFile(path, 'utf8');
    if (snapshot.backgrounds?.length) assert.equal(/\/media\/movement\/(hero|solidariti|himpunan|sekretariat)\.webp/.test(content), false, `${path}: Old section background survived the Drive replacement`);
    if (path.endsWith('.html') && !path.endsWith('404.html')) {
      count++;
      assert.match(content, /<html\b[^>]*translate="no"/, `${path}: Missing native-translation opt-out`);
      assert.match(content, /<meta name="google" content="notranslate"/, `${path}: Missing browser translation hint`);
      assert.match(content, /rel="icon"[^>]*href="\/icon-[a-f0-9]{12}\.png"/, `${path}: Missing current Liga icon`);
      assert.match(content, /property="og:site_name" content="Liga Mahasiswa Malaysia"/, `${path}: Missing website identity`);
      assert.equal((content.match(/name="description"/g) || []).length, 1, `${path}: Missing/duplicate description`);
      assert.doesNotMatch(content, /sepak bola antarmahasiswa/, `${path}: Outdated website description`);
      for (const match of content.matchAll(/(?:property="og:image"|name="twitter:image") content="https:\/\/ligamahasiswa\.pages\.dev([^"']+)"/g)) await checkUrl(match[1], path);
      for (const match of content.matchAll(/\b(?:src|href|poster)=["']([^"']+)["']/g)) await checkUrl(match[1], path);
      for (const match of content.matchAll(/content=["']\d+;url=([^"']+)["']/g)) await checkUrl(match[1], path);
      assert.equal(content.includes('LIGA_NATIONAL_COMMITTEE'), false);
      assert.equal(content.includes('LIGA_ACTIVE_CHAPTERS'), false);
      assert.equal(content.includes('LIGA_CAMPUS_CARET'), false);
      assert.equal(content.includes('LIGA_AKSI'), false);
    }
    for (const match of content.matchAll(/url\(['"]?(\/[^)'"\s]+)['"]?\)/g)) await checkUrl(match[1], path);
    assert.equal(content.includes('private_key'), false, `${path}: Credential marker in public output`);
  }
}

await walk(root);
for (const chapter of snapshot.chapters) assert.ok((await readFile(join(root, '_redirects'), 'utf8')).includes(`/kampus/${chapter.id}/ /kampus/#${chapter.id} 301`));

// The registration endpoint is inlined at build time; fail if the secret was not
// wired. Secrets pasted with a trailing newline are common, so compare trimmed.
const rawSheetsUrl = process.env.VITE_SHEETS_WEBAPP_URL;
const sheetsUrl = (rawSheetsUrl || '').trim();
if (rawSheetsUrl !== undefined) {
  assert.ok(sheetsUrl, 'VITE_SHEETS_WEBAPP_URL is blank; the form would have no endpoint');
  const assets = join(root, 'assets');
  let inlined = false;
  for (const file of await readdir(assets)) {
    if (!file.endsWith('.js')) continue;
    if ((await readFile(join(assets, file), 'utf8')).includes(sheetsUrl)) { inlined = true; break; }
  }
  assert.ok(inlined, 'Registration web app URL was not inlined into the built JavaScript');
}
console.log(`Verified ${count} HTML pages, CSS resources, root routes and legacy redirects.`);
