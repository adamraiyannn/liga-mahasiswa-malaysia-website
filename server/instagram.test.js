import { test } from 'node:test';
import assert from 'node:assert/strict';

test('Instagram adapter requires server credentials without exposing them', async () => {
  const { instagramFeed } = await import(new URL('./instagram.js?missing', import.meta.url).href);
  const result = await instagramFeed({});
  assert.equal(result.status, 503);
  assert.deepEqual(result.body, { error: 'instagram_not_connected' });
});

test('Instagram adapter returns the latest ten, supports video and caches', async () => {
  const original = globalThis.fetch;
  let requests = 0;
  globalThis.fetch = async (_input, options) => {
    requests++;
    assert.equal(new Headers(options?.headers).get('Authorization'), 'Bearer private-test-token');
    return new Response(JSON.stringify({ data: Array.from({ length: 13 }, (_, index) => ({
      id: String(index), username: 'ligamahasiswa.my', timestamp: new Date(2026, 0, index + 1).toISOString(),
      media_type: index === 12 ? 'VIDEO' : 'IMAGE',
      thumbnail_url: 'https://scontent.cdninstagram.com/video.jpg',
      media_url: 'https://scontent.cdninstagram.com/image.jpg',
      permalink: `https://www.instagram.com/p/test${index}/`, caption: 'Test post',
    })) }), { status: 200 });
  };
  try {
    const { instagramFeed } = await import(new URL('./instagram.js?live', import.meta.url).href);
    const env = { INSTAGRAM_USER_ID: '123', INSTAGRAM_ACCESS_TOKEN: 'private-test-token' };
    const result = await instagramFeed(env);
    assert.equal(result.status, 200);
    assert.ok('posts' in result.body);
    assert.equal(result.body.posts.length, 10);
    assert.equal(result.body.posts[0].id, '12');
    assert.equal(result.body.posts[0].image, 'https://scontent.cdninstagram.com/video.jpg');
    assert.equal(result.body.posts[9].id, '3');
    assert.equal(JSON.stringify(result).includes('private-test-token'), false);
    await instagramFeed(env);
    assert.equal(requests, 1);
  } finally { globalThis.fetch = original; }
});

test('Instagram adapter handles upstream failure safely', async () => {
  const original = globalThis.fetch;
  globalThis.fetch = async () => new Response('private upstream error', { status: 401 });
  try {
    const { instagramFeed } = await import(new URL('./instagram.js?failure', import.meta.url).href);
    const result = await instagramFeed({ INSTAGRAM_USER_ID: '123', INSTAGRAM_ACCESS_TOKEN: 'private-test-token' });
    assert.equal(result.status, 502);
    assert.deepEqual(result.body, { error: 'instagram_temporarily_unavailable' });
  } finally { globalThis.fetch = original; }
});
