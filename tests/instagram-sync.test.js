import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicPosts } from '../scripts/instagram-sync.mjs';
test('guest posts sort dates rather than pinned grid order and require ten', () => {
  const entries = Array.from({ length: 12 }, (_, i) => ({ url: `https://www.instagram.com/p/post${i}/`, image: 'https://scontent.cdninstagram.com/photo.jpg', alt: `Photo by Liga on November ${String(i + 1).padStart(2, '0')}, 2026.` }));
  const posts = publicPosts(entries);
  assert.equal(posts.length, 10);
  assert.equal(posts[0].id, 'post11');
  assert.equal(posts[9].id, 'post2');
  assert.throws(() => publicPosts(entries.slice(0, 9)), /ten dated posts/);
});
