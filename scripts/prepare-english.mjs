import { readFileSync, writeFileSync, existsSync } from 'node:fs';

// One-time reviewed migration, bound to the exact Malay source in the current
// snapshot. This prepares text; it does not authenticate or write to Sheets.
const target = 'data/english-seed.json';
if (existsSync(target)) throw new Error('English seed already exists; refusing to replace reviewed text.');
const content = JSON.parse(readFileSync('data/site-content.json', 'utf8'));
const authored = JSON.parse(readFileSync('data/english-original.json', 'utf8'));
const norm = value => value.replace(/\s+/g, ' ').trim();
const reviewed = {
  'Apa itu Liga': 'What is Liga',
  'Liga Mahasiswa ialah sebuah gerakan mahasiswa yang membawa arus perubahan. Kami adalah gerakan non-partisan.':
    'Liga Mahasiswa is a student movement working towards change. We are a non-partisan movement.',
  '“One System, One Struggle.”': '“One System, One Struggle.”',
  'Aksi Liga.': 'Liga in Action.',
  'Kampus Liga.': 'Liga Campuses.',
  'Sertai Perjuangan!': 'Join the Movement!',
};
const sections = {
  Pengenalan: 'Introduction', Slogan: 'Slogan', Teras: 'Principles',
  Aksi: 'Activities', Ahli: 'Members', Jawatankuasa: 'Committee',
  Kampus: 'Campuses', Media: 'Media', Daftar: 'Join',
};
const specs = {
  '/utama': { SEKSYEN: 'SECTION', TAJUK: 'TITLE', PENERANGAN: 'DESCRIPTION' },
  '/sejarah': { TAJUK: 'TITLE', PENERANGAN: 'DESCRIPTION' },
  Elemen: { KATEGORI: 'CATEGORY', ELEMEN: 'ELEMENT', PENERANGAN: 'DESCRIPTION' },
};
const result = {};
for (const [sheet, mapping] of Object.entries(specs)) {
  result[sheet] = content.sheets[sheet].map(row => {
    const english = {};
    for (const [field, header] of Object.entries(mapping)) {
      const text = row.my[field];
      let en = !text ? '' : field === 'SEKSYEN' ? sections[text] : reviewed[norm(text)] || authored[norm(text)];
      if (en === undefined) throw new Error(`English review required: ${sheet}/${field}`);
      if (sheet === '/sejarah' && field === 'PENERANGAN') en = en.split(/(?<=[.!?])\s+/).join('\n\n');
      english[header] = en;
    }
    return { expectedMalay: row.my, english };
  });
}
writeFileSync(target, JSON.stringify({ version: 1, sheets: result }, null, 2) + '\n');
console.log('Prepared reviewed English for the three editorial sheets. No spreadsheet cells modified.');
