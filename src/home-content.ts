import { escapeHtml } from './committee-markup';
import { editorialRows, elementRows, originalEnglish } from './site-content';

const attrs = (my: string, en: string, original = originalEnglish(my), html = false): string =>
  `translate="no"${html ? '' : ' data-copy-plain'} data-title-my="${escapeHtml(my)}" data-title-en="${escapeHtml(en)}" data-title-en-original="${escapeHtml(original)}"`;
const plain = (tag: string, my: string, en: string, extra = ''): string =>
  `<${tag}${extra} ${attrs(my, en)}>${escapeHtml(my)}</${tag}>`;

function replaceContent(source: string, opening: RegExp, tag: string, my: string, en: string): string {
  return source.replace(opening, (_match, start: string) => {
    const clean = start.replace(/\s(?:translate|data-title-my|data-title-en|data-title-en-original)="[^"]*"/g, '').replace(/\sdata-copy-plain\b/g, '');
    return `${clean} ${attrs(my, en)}>${escapeHtml(my)}</${tag}>`;
  });
}

// Extract top-level sections without treating Teras's nested markup as another
// homepage section. Sheet row order controls the existing component order.
export function orderHomeSections(html: string, ids: string[]): string {
  const mainStart = html.indexOf('<main>');
  const mainEnd = html.indexOf('</main>', mainStart);
  if (mainStart < 0 || mainEnd < 0) return html;
  const body = html.slice(mainStart + 6, mainEnd);
  const sections = new Map<string, string>();
  let depth = 0;
  let start = 0;
  let id = '';
  for (const match of body.matchAll(/<\/?section\b[^>]*>/g)) {
    if (match[0].startsWith('</')) {
      if (--depth === 0) sections.set(id, body.slice(start, match.index! + match[0].length));
    } else {
      if (depth++ === 0) { start = match.index!; id = match[0].match(/\bid="([^"]+)"/)?.[1] || ''; }
    }
  }
  if (ids.length !== sections.size || ids.some(key => !sections.has(key))) throw new Error('Invalid homepage section mapping');
  return html.slice(0, mainStart + 6) + '\n' + ids.map(key => sections.get(key)).join('\n\n') + '\n' + html.slice(mainEnd);
}

export function homeContentMarkup(source: string): string {
  const rows = editorialRows('/utama');
  if (!rows.length || !source.includes('id="about-heading"')) return source;
  let html = source;
  const ids: Record<string, string> = { pengenalan: 'apa', slogan: 'slogan', teras: 'teras', aksi: 'aksi', ahli: 'bilangan-ahli', jawatankuasa: 'jawatankuasa', kampus: 'kampus', media: 'media', daftar: 'sertai' };
  const headings: Record<string, string> = { teras: 'principles-heading', aksi: 'aksi-heading', ahli: 'member-count-heading', jawatankuasa: 'people-heading', kampus: 'branches-heading' };
  for (const row of rows) {
    const key = row.my.SEKSYEN.toLowerCase();
    const title = key === 'ahli' && row.my.TAJUK === 'Ahli Liga' ? 'Ahli Liga.' : row.my.TAJUK;
    const en = row.en.TAJUK;
    const heading = headings[key];
    if (heading) html = replaceContent(html, new RegExp(`(<h2\\b[^>]*id="${heading}"[^>]*)>[\\s\\S]*?<\\/h2>`), 'h2', title, en);
    if (key === 'media') html = replaceContent(html, /(<h2\b[^>]*)>Media Liga\.<\/h2>/, 'h2', title, en);
    if (key === 'slogan') {
      html = replaceContent(html, /(<h2\b[^>]*id="slogan-heading"[^>]*)>[\s\S]*?<\/h2>/, 'h2', title, en);
      html = html.replace(/(<section\b[^>]*id="slogan"[^>]*>[\s\S]*?<\/h2>)<p>[\s\S]*?<\/p>/,
        (_match, start: string) => `${start}${plain('p', row.my.PENERANGAN, row.en.PENERANGAN)}`);
    }
    if (key === 'pengenalan') {
      const split = (text: string): [string, string] => {
        const match = text.match(/^(.*?)\s+(\S+)$/);
        return match ? [match[1], match[2]] : [text, ''];
      };
      const myTitle = split(title);
      const enTitle = split(en);
      const oldTitle = split(originalEnglish(title));
      html = html.replace(/<span class="about-question">[\s\S]*?<\/span>/, `<span class="about-question" ${attrs(myTitle[0], enTitle[0], oldTitle[0])}>${escapeHtml(myTitle[0])}</span>`);
      html = html.replace(/(<span class="liga-cycle[^"]*"[^>]*)>[\s\S]*?<\/span>/g, (_match, start: string) => `${start} ${attrs(myTitle[1], enTitle[1], oldTitle[1])}>${escapeHtml(myTitle[1])}</span>`);
      const manifesto = (text: string): string => {
        const sentences = text.split(/(?<=[.!?])\s+/);
        const last = sentences.pop() || '';
        return sentences.length ? `${escapeHtml(sentences.join(' '))} <strong>${escapeHtml(last)}</strong>` : escapeHtml(last);
      };
      html = html.replace(/<p class="manifesto-text">[\s\S]*?<\/p>/,
        `<p class="manifesto-text" ${attrs(manifesto(row.my.PENERANGAN), manifesto(row.en.PENERANGAN), manifesto(originalEnglish(row.my.PENERANGAN)), true)}>${manifesto(row.my.PENERANGAN)}</p>`);
    }
    if (key === 'ahli') html = replaceContent(html, /(<p\b[^>]*class="member-count-label"[^>]*)>[\s\S]*?<\/p>/, 'p', row.my.PENERANGAN === 'Ahli berdaftar' ? 'Ahli berdaftar.' : row.my.PENERANGAN, row.en.PENERANGAN);
    if (key === 'daftar') {
      const styled = (text: string): string => {
        const words = text.trim().split(/\s+/);
        const last = words.pop() || '';
        return `${escapeHtml(words.join(' '))} <span>${escapeHtml(last)}</span>`;
      };
      html = html.replace(/(<a class="join-invitation"[^>]*)>[\s\S]*?<\/a>/, (_match, start: string) => `${start} ${attrs(styled(title), styled(en), styled(originalEnglish(title)), true)}>${styled(title)}</a>`);
    }
  }
  const principles = elementRows('teras');
  if (principles.length) {
    html = html.replace(/<div class="rolodex-face"[^>]*>[\s\S]*?<\/div>/g, (() => {
      let index = 0;
      return () => {
        const row = principles[index++];
        return plain('div', row.my.ELEMEN, row.en.ELEMEN, ` class="rolodex-face" style="--face-angle:${-(index - 1) * 60}deg"`);
      };
    })());
    principles.forEach((row, index) => {
      html = html.replace(new RegExp(`<article id="principle-panel-${index}"[\\s\\S]*?<\\/article>`),
        `<article id="principle-panel-${index}" class="principle-panel" role="tabpanel" aria-labelledby="principle-tab-${index}"${index ? ' hidden' : ''}>${plain('h3', row.my.ELEMEN, row.en.ELEMEN, ' class="sr-only"')}${plain('p', row.my.PENERANGAN, row.en.PENERANGAN)}</article>`);
      html = html.replace(new RegExp(`(<button[^>]*id="principle-tab-${index}"[^>]*?)aria-label="[^"]*"([^>]*>)`),
        (_match, start: string, end: string) => `${start}translate="no" data-label-my="${escapeHtml(row.my.ELEMEN)}" data-label-en="${escapeHtml(row.en.ELEMEN)}" data-label-en-original="${escapeHtml(originalEnglish(row.my.ELEMEN))}" aria-label="${escapeHtml(row.my.ELEMEN)}"${end}`);
    });
  }
  return orderHomeSections(html, rows.map(row => ids[row.my.SEKSYEN.toLowerCase()]));
}
