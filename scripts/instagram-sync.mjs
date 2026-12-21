import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { readFile, writeFile, mkdir, rename, appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { instagramFeed } from '../server/instagram.js';

export function publicPosts(entries) {
  const posts = new Map();
  for (const entry of entries) {
    const url = new URL(entry.url, 'https://www.instagram.com');
    const match = url.pathname.match(/^\/(?:[\w.]+\/)?(?:p|reel)\/([\w-]+)\/$/);
    const date = entry.alt?.match(/ on (\w+ \d{1,2}, \d{4})\b/)?.[1];
    const timestamp = Date.parse(`${date} UTC`);
    if (url.origin !== 'https://www.instagram.com' || !match || !date || !Number.isFinite(timestamp)) continue;
    const image = new URL(entry.image);
    if (image.protocol !== 'https:' || !/\.(cdninstagram\.com|fbcdn\.net)$/.test(image.hostname)) continue;
    posts.set(match[1], { id: match[1], account: url.pathname.split('/')[1] === 'p' || url.pathname.split('/')[1] === 'reel' ? 'ligamahasiswa.my' : url.pathname.split('/')[1], date: new Date(timestamp).toISOString().slice(0, 10), image: image.href, url: url.href, alt: entry.alt });
  }
  const result = [...posts.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  if (result.length !== 10) throw new Error('Guest profile did not expose ten dated posts');
  return result;
}

export async function syncInstagram() {
  let browser;
  try {
    let posts;
    let mode = 'public-profile-snapshot';
    if (process.env.INSTAGRAM_ACCESS_TOKEN || process.env.INSTAGRAM_USER_ID) {
      const result = await instagramFeed();
      if (result.status !== 200 || !('posts' in result.body) || !result.body.posts.length) throw new Error('Authorised Instagram connection unavailable');
      posts = result.body.posts.map(post => ({ ...post, date: post.date.slice(0, 10) }));
      if (posts.some(post => post.account !== 'ligamahasiswa.my')) throw new Error('Instagram account does not match Liga');
      mode = 'instagram-api';
    } else {
      browser = await chromium.launch({ channel: process.env.INSTAGRAM_BROWSER_CHANNEL || (process.platform === 'win32' ? 'msedge' : 'chrome'), headless: true });
      const page = await browser.newPage({ locale: 'en-US' });
      await page.goto('https://www.instagram.com/ligamahasiswa.my/', { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForFunction(() => document.querySelectorAll('a[href*="/p/"] img,a[href*="/reel/"] img').length >= 10, undefined, { timeout: 30000 });
      const entries = await page.locator('a:has(img)').evaluateAll(anchors => anchors.map(anchor => ({ url: anchor.href, image: anchor.querySelector('img').src, alt: anchor.querySelector('img').alt })));
      posts = publicPosts(entries);
    }
    // Finish every download before replacing the published manifest. Failures
    // leave the previous successful feed intact; no login/rate-limit bypass.
    const images = await Promise.all(posts.map(async post => {
      const imageUrl = new URL(post.image);
      const postUrl = new URL(post.url);
      if (!/^[\w-]+$/.test(post.id) || imageUrl.protocol !== 'https:' || !/\.(cdninstagram\.com|fbcdn\.net)$/.test(imageUrl.hostname)
        || postUrl.origin !== 'https://www.instagram.com') throw new Error('Invalid Instagram media');
      const response = await fetch(post.image, { redirect: 'error', signal: AbortSignal.timeout(20000) });
      if (!response.ok || !response.headers.get('content-type')?.startsWith('image/')) throw new Error('Thumbnail unavailable');
      const input = Buffer.from(await response.arrayBuffer());
      if (input.length > 10 * 1024 * 1024) throw new Error('Thumbnail too large');
      return sharp(input, { limitInputPixels: 40000000 }).rotate().resize({ width: 900, height: 1100, fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toBuffer();
    }));
    const directory = 'public/media/instagram';
    await mkdir(directory, { recursive: true });
    for (let index = 0; index < posts.length; index++) {
      const name = `guest-${posts[index].id}.webp`;
      await writeFile(`${directory}/${name}`, images[index]);
      posts[index].image = `/media/instagram/${name}`;
    }
    const old = JSON.parse(await readFile(`${directory}/posts.json`, 'utf8'));
    const changed = JSON.stringify(old.posts) !== JSON.stringify(posts) || old.mode !== mode;
    if (changed) {
      await writeFile(`${directory}/posts.json.tmp`, JSON.stringify({ mode, checkedAt: new Date().toISOString(), profile: 'https://www.instagram.com/ligamahasiswa.my/', posts }, null, 2) + '\n');
      await rename(`${directory}/posts.json.tmp`, `${directory}/posts.json`);
    }
    return changed;
  } finally { await browser?.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let changed = false;
  try { changed = await syncInstagram(); console.log(`Instagram snapshot changed: ${changed}`); }
  catch {
    console.warn('::warning::Instagram refresh unavailable; retaining the last successful feed. A private authorised API connection is required for dependable new-post updates.');
  }
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
}
