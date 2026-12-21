export function siteDocumentMarkup(html: string, year = new Date().getFullYear()): string {
  let result = html.replace(/<html\b([^>]*)>/i, (_match, attributes: string) => {
    let next = attributes.replace(/\s+translate=(?:"[^"]*"|'[^']*')/gi, '');
    if (/\bclass=("[^"]*"|'[^']*')/i.test(next)) {
      next = next.replace(/\bclass=(["'])(.*?)\1/i, (_class: string, quote: string, classes: string) => `class=${quote}${classes.split(/\s+/).includes('notranslate') ? classes : `${classes} notranslate`}${quote}`);
    } else next += ' class="notranslate"';
    return `<html${next} translate="no">`;
  });
  if (!/<meta\b[^>]*name=["']google["'][^>]*content=["']notranslate["']/i.test(result)) {
    result = result.replace(/<\/head>/i, '<meta name="google" content="notranslate" /></head>');
  }
  return result.replace(/(<span\b[^>]*class=["']footer-copyright["'][^>]*>)©\d{4}/g, `$1©${year}`)
    .replace(/(<span\b[^>]*data-current-year[^>]*>)\d{4}/g, `$1${year}`);
}

export function setupCurrentYear(): void {
  const update = (): void => {
    const year = String(new Date().getFullYear());
    document.querySelectorAll<HTMLElement>('.footer-copyright').forEach(element => { element.textContent = `©${year}`; });
    document.querySelectorAll<HTMLElement>('[data-current-year]').forEach(element => { element.textContent = year; });
  };
  update();
  window.addEventListener('pageshow', update);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
}
