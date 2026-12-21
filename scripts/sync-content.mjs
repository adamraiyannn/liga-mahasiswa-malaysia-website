import { readFile, writeFile, rename, appendFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function validateContent(data) {
  if (!data?.ok || data.version !== 2 || data.translation !== 'sheet') throw new Error('Invalid editorial export');
  const fields = ['SEKSYEN', 'KATEGORI', 'ELEMEN', 'PENERANGAN'];
  const elements = data.sheets?.Elemen;
  if (!Array.isArray(elements) || !elements.length || elements.length > 2000) throw new Error('Missing or oversized Elemen sheet');
  for (const row of elements) {
    for (const field of fields) {
      if (typeof row.my?.[field] !== 'string' || row.my[field].length > 12000) throw new Error('Invalid editorial cell');
      if (field !== 'SEKSYEN' && (typeof row.en?.[field] !== 'string' || row.en[field].length > 12000)) throw new Error('Invalid English cell');
    }
    for (const field of ['ELEMEN', 'PENERANGAN']) {
      if (Boolean(row.my[field]) !== Boolean(row.en[field])) throw new Error('Incomplete bilingual content');
    }
  }
  const rowsFor = section => elements.filter(row => row.my.SEKSYEN.toLowerCase() === section);
  const expected = ['pengenalan', 'slogan', 'teras', 'aksi', 'ahli', 'jawatankuasa', 'kampus', 'media', 'daftar'];
  const home = rowsFor('/utama');
  const sections = home.map(row => row.my.KATEGORI.toLowerCase());
  if (sections.length !== expected.length || new Set(sections).size !== expected.length || expected.some(section => !sections.includes(section))) throw new Error('Homepage components missing, duplicated or unknown');
  if (home.some(row => !row.my.ELEMEN || !row.en.KATEGORI)) throw new Error('Homepage title and English category required');
  const history = rowsFor('/sejarah');
  if (!history.length || history.some(row => !row.my.PENERANGAN)) throw new Error('History narrative cannot be blank');
  const pages = ['/jawatankuasa', '/kampus', '/daftar', '/ahli'];
  const allowed = ['/utama', '/sejarah', 'teras', 'aksi', ...pages];
  if (elements.some(row => !allowed.includes(row.my.SEKSYEN.toLowerCase()))) throw new Error('Unknown Elemen section');
  for (const page of pages) {
    const rows = rowsFor(page);
    if (rows.length > 1) throw new Error('Duplicate page introduction');
    if (rows.some(row => !row.my.ELEMEN || !row.my.PENERANGAN)) throw new Error('Incomplete page introduction');
  }
  const principles = rowsFor('teras');
  if (principles.length !== 3 || principles.some(row => !row.my.ELEMEN || !row.my.PENERANGAN)) throw new Error('Current Teras rotator requires three complete principles');
  const actions = rowsFor('aksi');
  if (!actions.length || actions.some(row => !row.my.ELEMEN || !row.my.PENERANGAN || !row.my.KATEGORI || !row.en.KATEGORI)) throw new Error('Incomplete Aksi activity');
  return { version: 2, translation: 'sheet', sheets: { Elemen: elements.map(row => ({
    my: Object.fromEntries(fields.map(field => [field, row.my[field]])),
    en: Object.fromEntries(fields.filter(field => field !== 'SEKSYEN').map(field => [field, row.en[field]])),
  })) } };
}

export async function syncContent(endpoint) {
  const url = new URL(endpoint);
  if (url.origin !== 'https://script.google.com' || !/^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname)) throw new Error('Invalid content endpoint');
  url.search = '?action=site-content';
  const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error('Editorial endpoint unavailable');
  const content = validateContent(await response.json());
  const output = JSON.stringify(content, null, 2) + '\n';
  const previous = await readFile('data/site-content.json', 'utf8').catch(() => '');
  if (previous !== output) {
    await writeFile('data/site-content.next.json', output);
    await rename('data/site-content.next.json', 'data/site-content.json');
  }
  const rows = content.sheets.Elemen;
  console.log(`Elemen sync: ${rows.filter(row => row.my.SEKSYEN.toLowerCase() === '/utama').length} home sections, ${rows.filter(row => row.my.SEKSYEN.toLowerCase() === '/sejarah').length} history sections, ${rows.length} total rows. Both languages use Elemen only.`);
  return previous !== output;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    // Registration proxy already contains the existing public endpoint.
    const proxy = await readFile('functions/v2/api/daftar.ts', 'utf8');
    const endpoint = process.env.LIGA_CONTENT_URL || proxy.match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/)?.[0];
    if (!endpoint) throw new Error('Content endpoint not configured');
    const changed = await syncContent(endpoint);
    if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
  } catch {
    console.error('Editorial sync failed. Previous content retained; do not deploy this attempt.');
    process.exitCode = 1;
  }
}
