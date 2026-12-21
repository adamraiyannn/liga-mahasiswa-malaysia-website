import snapshot from '../data/site-content.json';
import original from '../data/english-original.json';

export type EditorialRow = { my: Record<string, string>; en: Record<string, string> };
export const editorial = snapshot.sheets as Record<string, EditorialRow[]>;
export const normalizeCopy = (text: string): string => text.replace(/\s+/g, ' ').trim();
export function originalEnglish(text: string): string {
  const dictionary = original as Record<string, string>;
  // These original headings were assembled from separate DOM nodes or a
  // template, rather than an entry in the original translation dictionary.
  const composed: Record<string, string> = {
    'Apa itu Liga': 'What is Liga',
    'Apa itu Liga?': 'What is Liga?',
    'Aksi Liga.': 'Liga in Action.',
    'Sertai Perjuangan!': 'Join the Movement!',
  };
  if (composed[normalizeCopy(text)]) return composed[normalizeCopy(text)];
  const exact = dictionary[normalizeCopy(text)];
  if (exact) return exact;
  // The original homepage manifesto used separately translated sentences.
  const sentences = text.split(/(?<=[.!?])\s+/);
  if (sentences.length > 1 && sentences.every(sentence => dictionary[normalizeCopy(sentence)])) {
    return sentences.map(sentence => dictionary[normalizeCopy(sentence)]).join(' ');
  }
  return text;
}
export function editorialRows(name: string): EditorialRow[] {
  const rows = editorial.Elemen || [];
  if (name === 'Elemen') return rows;
  if (name === '/utama') return rows.filter(row => row.my.SEKSYEN.toLowerCase() === name).map(row => ({
    my: { SEKSYEN: row.my.KATEGORI, TAJUK: row.my.ELEMEN, PENERANGAN: row.my.PENERANGAN },
    en: { SEKSYEN: row.en.KATEGORI, TAJUK: row.en.ELEMEN, PENERANGAN: row.en.PENERANGAN },
  }));
  if (name === '/sejarah') return rows.filter(row => row.my.SEKSYEN.toLowerCase() === name).map(row => ({
    my: { TAJUK: row.my.ELEMEN, PENERANGAN: row.my.PENERANGAN },
    en: { TAJUK: row.en.ELEMEN, PENERANGAN: row.en.PENERANGAN },
  }));
  return [];
}
export function elementRows(section: string): EditorialRow[] {
  return editorialRows('Elemen').filter(row => row.my.SEKSYEN.toLocaleLowerCase() === section.toLocaleLowerCase());
}
