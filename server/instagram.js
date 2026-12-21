/** Server-only Instagram adapter. Never import this module into browser code. */
/** @typedef {{ id: string, username?: string, timestamp: string, caption?: string, media_type: string, media_url?: string, thumbnail_url?: string, permalink: string }} InstagramMedia */
/** @typedef {{ mode: string, checkedAt: string, posts: Array<{ id: string, account: string, date: string, image: string | undefined, url: string, alt: string }> }} Feed */
/** @typedef {{status: number, body: Feed | {error: string}}} FeedResult */
/** @type {Feed | undefined} */
let cached;
let expiresAt = 0;
/** @type {Promise<FeedResult> | undefined} */
let pending;

/** @param {Record<string, string | undefined>} env
 * @returns {Promise<FeedResult>} */
export async function instagramFeed(env = process.env) {
  if (!env.INSTAGRAM_ACCESS_TOKEN || !env.INSTAGRAM_USER_ID) {
    return { status: 503, body: { error: 'instagram_not_connected' } };
  }
  if (cached && Date.now() < expiresAt) return { status: 200, body: cached };
  if (pending) return pending;
  pending = (async () => {
    try {
      const version = env.INSTAGRAM_API_VERSION || 'v27.0';
      if (!/^v\d+\.\d+$/.test(version) || !/^\d+$/.test(env.INSTAGRAM_USER_ID || '')) throw new Error('Invalid configuration');
      const url = new URL(`https://graph.instagram.com/${version}/${env.INSTAGRAM_USER_ID}/media`);
      url.searchParams.set('fields', 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,username');
      url.searchParams.set('limit', '25');
      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${env.INSTAGRAM_ACCESS_TOKEN}` },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error('Instagram upstream unavailable');
      /** @type {{data: InstagramMedia[]}} */
      const result = await response.json();
      if (!Array.isArray(result.data)) throw new Error('Invalid Instagram response');
      const posts = result.data
        .filter(item => item.permalink && (item.media_type === 'VIDEO' ? item.thumbnail_url : item.media_url))
        .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
        .slice(0, 10)
        .map(item => ({
          id: item.id, account: item.username || 'ligamahasiswa.my', date: item.timestamp,
          image: item.media_type === 'VIDEO' ? item.thumbnail_url : item.media_url,
          url: item.permalink, alt: item.caption?.slice(0, 280) || 'Hantaran Liga Mahasiswa',
        }));
      cached = { mode: 'instagram-api', checkedAt: new Date().toISOString(), posts };
      expiresAt = Date.now() + 60000;
      return { status: 200, body: cached };
    } catch {
      // Neither credentials nor upstream diagnostics are returned to visitors.
      return { status: 502, body: { error: 'instagram_temporarily_unavailable' } };
    } finally { pending = undefined; }
  })();
  return pending;
}
