import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, join } from 'node:path';

// User-approved routing migration: this dedicated hostname now serves at root.
const root = resolve('dist');

const snapshot = JSON.parse(await readFile('data/committee.json', 'utf8'));
// Public-safe fields only. Private Drive state/IDs and credentials never enter
// this refresh endpoint; portraits already use content-hashed public WebP URLs.
await mkdir(join(root, 'media/committee'), { recursive: true });
await writeFile(join(root, 'media/committee/directory.json'), JSON.stringify({
  national: (snapshot.national || []).map(({ name, role, image }) => ({ name, role, image })),
  chapters: snapshot.chapters.map(({ id, name, members }) => ({
    id, name, members: (members || []).map(({ name, role, image }) => ({ name, role, image })),
  })),
}) + '\n');
const campusSnapshot = JSON.parse(await readFile('data/campuses.json', 'utf8').catch(() => '{"campuses":[]}'));
const campusRedirects = [];
for (const chapter of campusSnapshot.campuses?.filter(campus => !campus.national).length ? campusSnapshot.campuses.filter(campus => !campus.national) : snapshot.chapters) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(chapter.id)) throw new Error('Invalid chapter route.');
  for (const base of ['/kampus', '/v2/kampus', '/cawangan', '/v2/cawangan']) {
    for (const end of ['', '/', '/index.html']) campusRedirects.push(`${base}/${chapter.id}${end} /kampus/#${chapter.id} 301`);
  }
}

// Disable automatic SPA fallback; missing routes must remain real 404s.
await writeFile(join(root, '404.html'), '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Not found</title><h1>Page not found</h1><a href="/utama/">Liga</a></html>');
await writeFile(join(root, '_redirects'), campusRedirects.join('\n') + '\n/v2/cawangan /kampus/ 301\n/v2/cawangan/* /kampus/:splat 301\n/v2 / 301\n/v2/* /:splat 301\n/cawangan /kampus/ 301\n/cawangan/* /kampus/:splat 301\n');
await writeFile(join(root, '_headers'), `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.cdninstagram.com https://*.fbcdn.net; font-src 'self'; connect-src 'self'; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
/assets/*
  Cache-Control: public, max-age=31536000, immutable
/media/committee/*
  Cache-Control: public, max-age=300
`);
console.log('Packaged root website with legacy /v2/ redirects for Cloudflare Pages.');
