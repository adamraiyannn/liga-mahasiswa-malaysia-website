// Keep the deployment self-contained, including when hosted on a custom subdomain.
export const SITE_BASE = '/';

export function sitePath(path: string): string {
  return unprefixedPath(path);
}

export function unprefixedPath(path: string): string {
  return path === '/v2' ? '/' : path.startsWith('/v2/') ? path.slice(3) : path;
}

// Static HTML is transformed by Vite; runtime-generated markup uses the same rule.
export function siteMarkup(html: string): string {
  return html.replace(/\b(href|src|poster|action)=(['"])(\/(?!\/)[^'"]*)\2/g,
    (_match, attribute: string, quote: string, path: string) => `${attribute}=${quote}${sitePath(path)}${quote}`)
    .replace(/url\((['"]?)(\/(?!\/)[^)'"\s]+)\1\)/g,
      (_match, quote: string, path: string) => `url(${quote}${sitePath(path)}${quote})`);
}
