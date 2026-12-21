import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { execFileSync } from 'node:child_process';

test('root packaging preserves intro output and redirects legacy URLs', async () => {
  await mkdir('.cache', { recursive: true });
  const directory = await mkdtemp(resolve('.cache/package-test-'));
  try {
    await mkdir(join(directory, 'dist/kampus'), { recursive: true });
    await mkdir(join(directory, 'data'));
    await writeFile(join(directory, 'dist/index.html'), 'protected intro build output');
    await writeFile(join(directory, 'dist/kampus/index.html'), 'chapter page shell');
    await writeFile(join(directory, 'data/committee.json'), JSON.stringify({ chapters: [{ id: 'new-chapter-123' }] }));
    execFileSync(process.execPath, [resolve('scripts/package-site.mjs')], { cwd: directory });
    assert.deepEqual((await readdir(join(directory, 'dist'))).sort(), ['404.html', '_headers', '_redirects', 'index.html', 'kampus', 'media']);
    assert.match(await readFile(join(directory, 'dist/_redirects'), 'utf8'), /\/v2\/\* \/:splat 301/);
    assert.match(await readFile(join(directory, 'dist/_redirects'), 'utf8'), /\/v2\/cawangan\/\* \/kampus\/:splat 301/);
    assert.equal(await readFile(join(directory, 'dist/index.html'), 'utf8'), 'protected intro build output');
    assert.match(await readFile(join(directory, 'dist/_redirects'), 'utf8'), /\/kampus\/new-chapter-123\/ \/kampus\/#new-chapter-123 301/);
    assert.deepEqual(await readdir(join(directory, 'dist/kampus')), ['index.html']);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
