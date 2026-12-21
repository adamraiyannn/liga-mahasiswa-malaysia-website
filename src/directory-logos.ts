import type { DirectoryLogos } from './committee-data';
import { sitePath } from './site-path';

const escape = (value: string): string => value.replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!);

// File variants describe their intended BACKGROUND, not the ink colour.
export function directoryLogo(logos: DirectoryLogos = {}, background: 'dark' | 'light' = 'dark', fallback?: string): string | undefined {
  return (background === 'dark' ? logos.black : logos.white) || logos.default || fallback || (background === 'dark' ? logos.white : logos.black);
}

// Legacy national files used Black/White for ink colour. The explicitly chosen
// reverse artwork must remain readable even before those originals are renamed.
export function logoSurface(pixels: ArrayLike<number>): 'dark' | 'light' {
  let luminance = 0;
  let weight = 0;
  for (let index = 0; index + 3 < pixels.length; index += 4) {
    const alpha = pixels[index + 3] / 255;
    if (alpha < .25) continue;
    luminance += (.2126 * pixels[index] + .7152 * pixels[index + 1] + .0722 * pixels[index + 2]) / 255 * alpha;
    weight += alpha;
  }
  return weight && luminance / weight < .45 ? 'light' : 'dark';
}

export function themedLogoImages(logos: DirectoryLogos = {}, fallback?: string, className = '', size = 400): string {
  const dark = directoryLogo(logos, 'dark', fallback);
  const light = directoryLogo(logos, 'light', fallback);
  if (!dark || !light) return '';
  const image = (path: string, theme = ''): string => `<img class="${escape(className)}${theme ? ` logo-for-${theme}` : ''}" src="${escape(sitePath(path))}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" />`;
  return dark === light ? image(dark) : image(dark, 'dark') + image(light, 'light');
}
