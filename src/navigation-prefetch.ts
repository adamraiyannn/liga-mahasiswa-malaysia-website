// Warm likely static destinations on intent, without running their scripts.
// Never prefetch verification tokens, API requests, the intro or form values.
export function prefetchablePage(href: string, current: string): string | undefined {
  try {
    const url = new URL(href, current);
    const here = new URL(current);
    if (url.origin !== here.origin || !['http:', 'https:'].includes(url.protocol) || url.search) return;
    if (!/^\/(?:utama|sejarah|jawatankuasa|kampus(?:\/[a-z0-9-]+)?|daftar|ahli|privacy-policy|terms-and-conditions)\/$/.test(url.pathname)) return;
    if (url.pathname === here.pathname) return;
    url.hash = '';
    return url.href;
  } catch { return; }
}

export function setupNavigationPrefetch(): void {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const warmed = new Set<string>();
  const warm = (event: Event): void => {
    if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType || '')) return;
    const anchor = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[href]');
    if (!anchor || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
    const url = prefetchablePage(anchor.href, location.href);
    if (!url || warmed.has(url) || warmed.size >= 12) return;
    warmed.add(url);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.as = 'document';
    link.href = url;
    link.fetchPriority = 'low';
    document.head.append(link);
  };
  document.addEventListener('pointerover', warm, { passive: true });
  document.addEventListener('focusin', warm);
  document.addEventListener('touchstart', warm, { passive: true });
}
