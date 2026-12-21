import snapshot from '../data/committee.json';

type Background = { name: string; image: string };
const backgrounds: Background[] = (snapshot as typeof snapshot & { backgrounds?: Background[] }).backgrounds || [];
const originals = ['hero', 'solidariti', 'himpunan', 'sekretariat'];
// Category-level archive illustrations, not verified matches to individual
// activities. Explicitly named uploads take precedence over these snapshot names.
const illustrationNames: Record<string, string> = {
  'aksi-demonstrasi-photo': '8',
  'aksi-kempen-photo': '1',
  'aksi-awam-photo': '14',
  'aksi-intelektualisme-photo': '11',
};
export const emptyBackground = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%221%22 height=%221%22/%3E';
const groups = [
  ['hero', 'hero-2', 'hero-3', 'hero-4', 'teras-1', 'teras-2', 'teras-3', 'landing-slogan', 'landing-committee', 'landing-campus', 'landing-media', 'landing-join', 'landing-aksi', 'aksi-demonstrasi-photo', 'aksi-kempen-photo', 'aksi-awam-photo', 'aksi-intelektualisme-photo', 'landing-members'],
  ['form-personal', 'form-study', 'form-questions'],
  originals,
];

function photoRank(value: string): number {
  let hash = 2166136261;
  for (const character of value) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x85ebca6b);
  hash ^= hash >>> 13;
  return hash >>> 0;
}

// Page-seeded shuffle stays identical in build-time CSS/HTML and browser code.
// Reserve exact names first, then draw unused images from this page's order.
export function allocateBackgrounds(keys: string[]): string[] {
  const seed = keys.join('|');
  const pool = [...(backgrounds.length ? backgrounds : originals.map(name => ({ name, image: `/media/movement/${name}.webp` })))];
  pool.sort((a, b) => photoRank(`${seed}:${a.image}`) - photoRank(`${seed}:${b.image}`) || a.image.localeCompare(b.image));
  const used = new Set<string>();
  const result = keys.map(key => {
    const named = pool.find(photo => [key.toLowerCase(), `kampus-${key.toLowerCase()}`].includes(photo.name.toLowerCase()) && !used.has(photo.image))
      || pool.find(photo => illustrationNames[key] === photo.name && !used.has(photo.image));
    if (named) used.add(named.image);
    return named?.image;
  });
  return result.map(image => {
    if (image) return image;
    const next = pool.find(photo => !used.has(photo.image));
    if (next) { used.add(next.image); return next.image; }
    return emptyBackground;
  });
}

export function backgroundFor(slot: string): string {
  const group = groups.find(keys => keys.includes(slot)) || [slot];
  return allocateBackgrounds(group)[group.indexOf(slot)];
}

export function campusBackground(id: string, index: number, ids?: string[]): string {
  const keys = ids || Array.from({ length: index + 1 }, (_, i) => i === index ? id : `campus-${i}`);
  return allocateBackgrounds(keys)[index] || emptyBackground;
}

export function replaceBackgrounds(source: string): string {
  return source.replace(/\/media\/movement\/([a-z0-9-]+)\.webp/g, (_match, slot: string) => backgroundFor(slot));
}
