import { elementRows, originalEnglish } from './site-content';
import { escapeHtml } from './committee-markup';

function attributes(my: string, en: string, original = originalEnglish(my), plain = false): string {
  return `translate="no"${plain ? ' data-copy-plain' : ''} data-title-my="${escapeHtml(my)}" data-title-en="${escapeHtml(en)}" data-title-en-original="${escapeHtml(original)}"`;
}
function title(text: string): string {
  const words = text.trim().split(/\s+/);
  const last = words.pop() || '';
  return `${escapeHtml(words.join(' '))}${words.length ? ' ' : ''}<em>${escapeHtml(last)}</em>`;
}
export function pageContentMarkup(content: string, page: string): string {
  const row = elementRows(`/${page}`)[0];
  if (!row) return content;
  const heading = `<h1 class="route-title" ${attributes(title(row.my.ELEMEN), title(row.en.ELEMEN), title(originalEnglish(row.my.ELEMEN)))}>${title(row.my.ELEMEN)}</h1>`;
  const description = `<p ${attributes(row.my.PENERANGAN, row.en.PENERANGAN, originalEnglish(row.my.PENERANGAN), true)}>${escapeHtml(row.my.PENERANGAN)}</p>`;
  return content.replace(/<h1\b[^>]*>[\s\S]*?<\/h1>\s*<p\b[^>]*>[\s\S]*?<\/p>/, () => heading + description);
}
