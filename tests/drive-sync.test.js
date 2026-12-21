import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, verify } from 'node:crypto';
import { mkdir, mkdtemp, readFile, rm, access } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import sharp from 'sharp';
import { DriveClient, parseOrderedName, parsePortraitName, parseLogoName, optimizeLogo, serviceAccountToken, syncDirectory } from '../scripts/drive-sync.mjs';

await mkdir('.cache', { recursive: true });
const sandbox = await mkdtemp(resolve('.cache/drive-tests-'));
after(() => rm(sandbox, { recursive: true, force: true }));
let sequence = 0;
const freshDirectory = async () => {
  const directory = join(sandbox, String(++sequence));
  await mkdir(directory);
  return directory;
};
const FOLDER = 'application/vnd.google-apps.folder';
const folder = (id, name) => ({ id, name, mimeType: FOLDER });
const input = await sharp({ create: { width: 24, height: 30, channels: 3, background: '#347845' } }).png().toBuffer();
const image = (id, name) => ({ id, name, mimeType: 'image/png', md5Checksum: createHash('md5').update(input).digest('hex'), size: String(input.length) });
const snapshot = async directory => JSON.parse(await readFile(join(directory, 'data/committee.json'), 'utf8'));

function fixture() {
  const children = {
    root: [folder('cawangan', 'Cawangan')],
    cawangan: [folder('national', 'Liga Mahasiswa Malaysia'), folder('um-folder', 'Liga Mahasiswa UM'), folder('empty', 'Empty Chapter'), folder('new-folder', 'Cawangan Baharu')],
    national: [folder('national-committee', 'Jawatankuasa')],
    'national-committee': [image('n1', 'Presiden - Zainal'), image('n2', 'Presiden - Aina-Nur - Ahmad')],
    'um-folder': [folder('um-committee', 'Jawatankuasa'), image('um-logo', 'Logo - Liga Mahasiswa UM.png')],
    'um-committee': [image('um1', 'Setiausaha - Nama UM')],
    empty: [{ id: 'notes', name: 'README', mimeType: 'text/plain' }],
    'new-folder': [folder('new-committee', 'Jawatankuasa')],
    'new-committee': [image('new1', 'Presiden - Nama Baharu')],
  };
  let downloads = 0;
  return {
    data: children,
    get downloads() { return downloads; },
    async folder(id) { return folder(id, id); },
    async children(id) { return structuredClone(children[id] || []); },
    async download() { downloads++; return input; },
  };
}

const details = { 'Liga Mahasiswa UM': { id: 'um', shortName: 'UM', instagram: 'ligamahasiswa.um', logo: '/media/branches/provided-1.svg' } };

test('portrait names need no extension and split only at the first separator', () => {
  assert.deepEqual(parsePortraitName('Presiden - Aina-Nur - Ahmad'), { role: 'Presiden', name: 'Aina-Nur - Ahmad' });
  assert.deepEqual(parsePortraitName('Setiausaha - Nama Penuh.JPG'), { role: 'Setiausaha', name: 'Nama Penuh' });
  assert.deepEqual(parsePortraitName('3. Setiausaha - Nama Penuh.png'), { role: 'Setiausaha', name: 'Nama Penuh' });
  for (const name of ['portrait', ' - Nama', 'Jawatan - ', 'Jawatan - Nama\nRahsia']) assert.throws(() => parsePortraitName(name));
});

test('bare logo names inherit campus identity from their containing folder', async () => {
  assert.deepEqual(parseLogoName('Logo'), { variant: 'default' });
  assert.deepEqual(parseLogoName('LOGO.PNG'), { variant: 'default' });
  assert.deepEqual(parseLogoName('logo white.webp'), { variant: 'white' });
  assert.deepEqual(parseLogoName('Logo Black'), { variant: 'black' });
  const directory = await freshDirectory();
  const drive = fixture();
  drive.data['um-folder'].find(file => file.id === 'um-logo').name = 'LOGO';
  await syncDirectory({ directory, rootId: 'root', drive, details });
  assert.ok((await snapshot(directory)).chapters.find(chapter => chapter.id === 'um').logos.default);
});

test('misplaced exact copies of confirmed root logos are not committee portraits', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  drive.data['um-committee'].push(image('old-logo-copy', 'UM Black.png'));
  await syncDirectory({ directory, rootId: 'root', drive, details });
  const before = await snapshot(directory);
  assert.equal(before.chapters.find(chapter => chapter.id === 'um').members.length, 1);
  drive.data['um-committee'].find(file => file.id === 'old-logo-copy').md5Checksum = 'not-the-logo-checksum';
  await assert.rejects(syncDirectory({ directory, rootId: 'root', drive, details }), /filename/);
  assert.deepEqual(await snapshot(directory), before);
});

test('Background images are optimized, cached, removed and included in mid-sync safety checks', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  drive.data.root.push(folder('background', 'Background'));
  drive.data.background = [image('backdrop', 'Mansuh AUKU')];
  await syncDirectory({ directory, rootId: 'root', drive, details });
  const first = await snapshot(directory);
  assert.equal(first.backgrounds[0].name, 'Mansuh AUKU');
  assert.match(first.backgrounds[0].image, /^\/media\/committee\/[a-f0-9]{64}\.webp$/);
  assert.equal((await sharp(await readFile(join(directory, 'public', first.backgrounds[0].image))).metadata()).exif, undefined);
  const downloads = drive.downloads;
  assert.equal((await syncDirectory({ directory, rootId: 'root', drive, details })).changed, false);
  assert.equal(drive.downloads, downloads);
  const list = drive.children.bind(drive);
  let backgroundReads = 0;
  drive.children = async id => {
    const files = await list(id);
    if (id === 'background' && ++backgroundReads === 2) files[0].name = 'Changed during sync';
    return files;
  };
  await assert.rejects(syncDirectory({ directory, rootId: 'root', drive, details }), /changed during sync/);
  assert.deepEqual(await snapshot(directory), first);
  drive.children = list;
  drive.data.background = [];
  await syncDirectory({ directory, rootId: 'root', drive, details });
  assert.equal((await snapshot(directory)).backgrounds, undefined);
  await assert.rejects(access(join(directory, 'public', first.backgrounds[0].image)));
});

test('Kampus sheet order overrides folder numbering and short names resolve national and campus folders', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  drive.data.root[0].name = 'Kampus';
  drive.data.cawangan.find(item => item.id === 'national').name = 'Liga Mahasiswa MY';
  drive.data.cawangan.find(item => item.id === 'um-folder').name = '1. Liga Mahasiswa UM';
  drive.data.empty.push(image('empty-logo', 'Logo - Empty Chapter'));
  const campus = (id, shortName, name = shortName, national = false) => ({ id, shortName, name, institution: name, national, principles: [], slogan: '', instagram: '' });
  const campuses = [campus('my', 'Liga Mahasiswa MY', 'Liga Mahasiswa Malaysia', true), campus('new', 'Cawangan Baharu', 'Full New Campus'), campus('um', 'Liga Mahasiswa UM', 'Liga Mahasiswa Universiti Malaya'), campus('empty', 'Empty Chapter')];
  await syncDirectory({ directory, rootId: 'root', drive, details, campuses });
  const data = await snapshot(directory);
  assert.deepEqual(data.chapters.map(row => row.id), ['new', 'um']);
  assert.equal(data.chapters[1].name, 'Liga Mahasiswa Universiti Malaya');
  assert.equal(data.national.length, 2);
  assert.ok(data.campuses.find(row => row.id === 'empty').logo);
  assert.equal(data.chapters.some(row => row.id === 'empty'), false);
  const downloads = drive.downloads;
  await syncDirectory({ directory, rootId: 'root', drive, details, campuses: [campuses[0], campuses[2], campuses[1], campuses[3]] });
  assert.deepEqual((await snapshot(directory)).chapters.map(row => row.id), ['um', 'new']);
  assert.equal(drive.downloads, downloads);
});

test('complete sync publishes real portraits, excludes empty/national chapter tiles and sorts names', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  const result = await syncDirectory({ directory, rootId: 'root', drive, details });
  assert.equal(result.changed, true);
  assert.equal(result.chapters, 2);
  const data = await snapshot(directory);
  assert.equal(data.status, 'ready');
  assert.deepEqual(data.national.map(member => member.name), ['Aina-Nur - Ahmad', 'Zainal']);
  assert.deepEqual(data.chapters.map(chapter => chapter.name), ['Cawangan Baharu', 'Liga Mahasiswa UM']);
  assert.equal(data.chapters[1].id, 'um');
  assert.match(data.chapters[0].id, /^cawangan-baharu-[a-f0-9]{8}$/);
  assert.equal(data.chapters[0].instagram, undefined);
  assert.equal(JSON.stringify(data).includes('um-folder'), false);
  const contents = await readFile(join(directory, 'public', data.national[0].image));
  const metadata = await sharp(contents).metadata();
  assert.equal(metadata.format, 'webp');
  assert.equal(metadata.exif, undefined);
});

test('unchanged sync avoids downloads and timestamp-only changes; renames update captions and keep route', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  await syncDirectory({ directory, rootId: 'root', drive, details });
  const before = await snapshot(directory);
  const downloads = drive.downloads;
  const result = await syncDirectory({ directory, rootId: 'root', drive, details });
  assert.equal(result.changed, false);
  assert.equal(drive.downloads, downloads);
  drive.data.cawangan.find(item => item.id === 'new-folder').name = 'Renamed Chapter';
  drive.data['um-committee'][0].name = 'Bendahari - Nama Dikemas Kini';
  await syncDirectory({ directory, rootId: 'root', drive, details });
  const after = await snapshot(directory);
  assert.equal(after.chapters.find(chapter => chapter.name === 'Renamed Chapter').id, before.chapters[0].id);
  assert.equal(after.chapters.find(chapter => chapter.id === 'um').members[0].role, 'Bendahari');
  assert.equal(drive.downloads, downloads);
});

test('successful empty listings remove people and deactivate chapters', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  await syncDirectory({ directory, rootId: 'root', drive, details });
  const oldImage = (await snapshot(directory)).national[0].image;
  drive.data.cawangan = [];
  await syncDirectory({ directory, rootId: 'root', drive, details });
  assert.deepEqual(await snapshot(directory), { version: 1, status: 'ready', national: [], chapters: [] });
  await assert.rejects(access(join(directory, 'public', oldImage)));
});

test('permissions, missing root container, malformed names and downloads fail without replacing snapshot', async () => {
  const directory = await freshDirectory();
  const original = fixture();
  await syncDirectory({ directory, rootId: 'root', drive: original, details });
  const before = await readFile(join(directory, 'data/committee.json'), 'utf8');
  for (const change of [
    drive => { drive.folder = async () => { throw new Error('403'); }; },
    drive => { drive.data.root = []; },
    drive => { drive.data['national-committee'][0].name = 'Invalid filename'; },
    drive => { drive.download = async () => { throw new Error('Download failed'); }; drive.data['national-committee'][0].md5Checksum = 'new-revision'; },
  ]) {
    const drive = fixture();
    change(drive);
    await assert.rejects(syncDirectory({ directory, rootId: 'root', drive, details }));
    assert.equal(await readFile(join(directory, 'data/committee.json'), 'utf8'), before);
  }
});

test('edits during the second inventory abort publication', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  let reads = 0;
  const children = drive.children.bind(drive);
  drive.children = async id => {
    const result = await children(id);
    if (id === 'root') reads++;
    if (id === 'national-committee' && reads >= 2) result[0].name = 'Presiden - Changed Mid Sync';
    return result;
  };
  await assert.rejects(syncDirectory({ directory, rootId: 'root', drive, details }), /changed during sync/);
  await assert.rejects(access(join(directory, 'data/committee.json')));
});

test('Drive listings consume every page and reject incomplete searches or HTTP errors', async () => {
  let calls = 0;
  const client = new DriveClient('private-token', async (url, options) => {
    calls++;
    assert.equal(options.headers.Authorization, 'Bearer private-token');
    assert.equal(url.searchParams.get('q'), "'folder-id' in parents and trashed = false");
    return Response.json(calls === 1 ? { files: [folder('a', 'A')], nextPageToken: 'next' } : { files: [folder('b', 'B')] });
  });
  assert.equal((await client.children('folder-id')).length, 2);
  assert.equal(calls, 2);
  for (const response of [Response.json({ files: [], incompleteSearch: true }), new Response('private error details', { status: 403 })]) {
    await assert.rejects(new DriveClient('token', async () => response).children('folder-id'));
  }
});

test('corrupted cached portraits are downloaded again instead of being republished', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  await syncDirectory({ directory, rootId: 'root', drive, details });
  const data = await snapshot(directory);
  const { writeFile } = await import('node:fs/promises');
  await writeFile(join(directory, 'public', data.national[0].image), 'corrupt');
  const before = drive.downloads;
  await syncDirectory({ directory, rootId: 'root', drive, details });
  assert.ok(drive.downloads > before);
  assert.equal((await sharp(await readFile(join(directory, 'public', data.national[0].image))).metadata()).format, 'webp');
});

test('a recreated known chapter reclaims its URL and a renamed one retains supplied metadata', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  await syncDirectory({ directory, rootId: 'root', drive, details });
  const um = drive.data.cawangan.find(item => item.id === 'um-folder');
  um.id = 'new-um-folder';
  drive.data['new-um-folder'] = drive.data['um-folder'];
  await syncDirectory({ directory, rootId: 'root', drive, details });
  assert.equal((await snapshot(directory)).chapters.find(item => item.name === 'Liga Mahasiswa UM').id, 'um');
  um.name = 'Renamed UM';
  await syncDirectory({ directory, rootId: 'root', drive, details });
  assert.equal((await snapshot(directory)).chapters.find(item => item.id === 'um').instagram, 'ligamahasiswa.um');
});

test('duplicate folder names and undecodable portraits cannot replace a good snapshot', async () => {
  const directory = await freshDirectory();
  const original = fixture();
  await syncDirectory({ directory, rootId: 'root', drive: original, details });
  const before = await readFile(join(directory, 'data/committee.json'), 'utf8');
  const duplicate = fixture();
  duplicate.data.cawangan.push(folder('duplicate', 'Liga Mahasiswa UM'));
  await assert.rejects(syncDirectory({ directory, rootId: 'root', drive: duplicate, details }));
  const badImage = fixture();
  const invalid = Buffer.from('not an image');
  badImage.data['national-committee'][0].md5Checksum = createHash('md5').update(invalid).digest('hex');
  badImage.download = async () => invalid;
  await assert.rejects(syncDirectory({ directory, rootId: 'root', drive: badImage, details }));
  assert.equal(await readFile(join(directory, 'data/committee.json'), 'utf8'), before);
});

test('number prefixes are ordering metadata, never part of chapter names or roles', () => {
  assert.deepEqual(parseOrderedName('02. Liga Mahasiswa UM'), { name: 'Liga Mahasiswa UM', order: 2 });
  assert.deepEqual(parseOrderedName('Liga Mahasiswa UM'), { name: 'Liga Mahasiswa UM', order: null });
  for (const value of ['0. Invalid', '9007199254740993. Invalid', '1. ']) assert.throws(() => parseOrderedName(value));
  assert.deepEqual(parseLogoName('Logo Black - Liga Mahasiswa Malaysia.png'), { variant: 'black' });
  assert.deepEqual(parseLogoName('Logo White - Liga Mahasiswa Malaysia'), { variant: 'white' });
  assert.deepEqual(parseLogoName('1. Logo - Liga Mahasiswa UM.PNG'), { variant: 'default' });
  assert.equal(parseLogoName('Poster - Program.png'), null);
});

test('numbered chapters and nested committee portraits follow numeric order and preserve existing routes', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  await syncDirectory({ directory, rootId: 'root', drive, details });
  const before = await snapshot(directory);
  drive.data.cawangan.find(item => item.id === 'national').name = '99. Liga Mahasiswa Malaysia';
  drive.data.cawangan.find(item => item.id === 'um-folder').name = '2. Liga Mahasiswa UM';
  drive.data.cawangan.find(item => item.id === 'new-folder').name = '10. Cawangan Baharu';
  drive.data['um-committee'] = [
    image('u4', '4. Bendahari - Nama Empat.png'),
    image('u2b', '2. Timbalan Presiden - Zainal.png'),
    image('u1', '1. Presiden - Nama Satu.png'),
    image('u2a', '2. Timbalan Presiden - Aina.png'),
    image('u3', '3. Setiausaha - Nama Tiga'),
  ];
  drive.data['national-committee'][0].name = '3. Setiausaha - Zainal.png';
  await syncDirectory({ directory, rootId: 'root', drive, details });
  const data = await snapshot(directory);
  assert.deepEqual(data.chapters.map(chapter => chapter.name), ['Liga Mahasiswa UM', 'Cawangan Baharu']);
  assert.deepEqual(data.chapters[0].members.map(member => member.role), ['Presiden', 'Timbalan Presiden', 'Timbalan Presiden', 'Setiausaha', 'Bendahari']);
  assert.deepEqual(data.chapters[0].members.slice(1, 3).map(member => member.name), ['Aina', 'Zainal']);
  assert.equal(data.chapters[0].id, 'um');
  assert.equal(data.chapters[1].id, before.chapters[0].id);
  assert.equal(data.chapters.some(chapter => chapter.name.includes('Malaysia')), false);
  assert.equal(data.national[0].role, 'Setiausaha');
  assert.equal(data.national.some(member => /^\d+\./.test(member.role)), false);
});

test('root logos are separate assets and logo-only folders never become active chapters', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  drive.data.national.push(image('national-black', 'Logo Black - Liga Mahasiswa Malaysia.png'), image('national-white', 'Logo White - Liga Mahasiswa Malaysia.png'));
  drive.data.empty = [image('empty-logo', 'Logo - Empty Chapter.png'), folder('empty-committee', 'Jawatankuasa')];
  drive.data['empty-committee'] = [];
  drive.data['new-folder'] = [image('ignored-photo', 'Presiden - Outside Committee.png')];
  const result = await syncDirectory({ directory, rootId: 'root', drive, details });
  const data = await snapshot(directory);
  assert.equal(result.chapters, 1);
  assert.equal(result.portraits, 3);
  assert.equal(result.logos, 3);
  assert.deepEqual(Object.keys(data.nationalLogos).sort(), ['black', 'white']);
  assert.equal(data.chapters[0].logo, data.chapters[0].logos.default);
  assert.match(data.chapters[0].logo, /^\/media\/committee\/[a-f0-9]{64}\.webp$/);
  assert.equal(data.chapters.some(chapter => chapter.name === 'Empty Chapter'), false);
  assert.equal(data.national.some(member => /Logo/.test(member.role)), false);
});

test('empty or removed Jawatankuasa folders deactivate a chapter even if its logo remains', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  await syncDirectory({ directory, rootId: 'root', drive, details });
  drive.data['um-committee'] = [];
  drive.data['new-folder'] = [];
  await syncDirectory({ directory, rootId: 'root', drive, details });
  assert.deepEqual((await snapshot(directory)).chapters, []);
});

test('duplicate clean chapter names, committee folders and logo variants fail safely', async () => {
  const directory = await freshDirectory();
  await syncDirectory({ directory, rootId: 'root', drive: fixture(), details });
  const before = await readFile(join(directory, 'data/committee.json'), 'utf8');
  for (const change of [
    drive => { drive.data.cawangan.push(folder('dup', '2. Liga Mahasiswa UM')); },
    drive => { drive.data['um-folder'].push(folder('dup-j', '1. Jawatankuasa')); },
    drive => { drive.data['um-folder'].push(image('dup-logo', 'Logo - UM')); },
    drive => { drive.data['um-committee'].push(image('misplaced-logo', 'Logo - Liga Mahasiswa UM')); },
    drive => { const original = drive.children.bind(drive); drive.children = async id => { if (id === 'um-committee') throw new Error('403'); return original(id); }; },
  ]) {
    const drive = fixture();
    change(drive);
    await assert.rejects(syncDirectory({ directory, rootId: 'root', drive, details }));
    assert.equal(await readFile(join(directory, 'data/committee.json'), 'utf8'), before);
  }
});

test('deleting a Drive logo removes it instead of resurrecting the old static logo', async () => {
  const directory = await freshDirectory();
  const drive = fixture();
  await syncDirectory({ directory, rootId: 'root', drive, details });
  const oldLogo = (await snapshot(directory)).chapters.find(chapter => chapter.id === 'um').logo;
  drive.data['um-folder'] = drive.data['um-folder'].filter(item => item.id !== 'um-logo');
  await syncDirectory({ directory, rootId: 'root', drive, details });
  assert.equal((await snapshot(directory)).chapters.find(chapter => chapter.id === 'um').logo, undefined);
  await assert.rejects(access(join(directory, 'public', oldLogo)));
});

test('logo conversion retains transparency and proportions while stripping metadata', async () => {
  const logo = await sharp({ create: { width: 300, height: 100, channels: 4, background: { r: 20, g: 100, b: 200, alpha: 0.5 } } }).png().toBuffer();
  const output = await optimizeLogo(logo);
  const metadata = await sharp(output).metadata();
  assert.equal(metadata.format, 'webp');
  assert.equal(metadata.width, 300);
  assert.equal(metadata.height, 100);
  assert.equal(metadata.hasAlpha, true);
  assert.equal(metadata.exif, undefined);
});

test('service account uses signed short-lived read-only JWT and a fixed Google token endpoint', async () => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const token = await serviceAccountToken({ type: 'service_account', client_email: 'website@example.iam.gserviceaccount.com', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }, async (url, options) => {
    assert.equal(url, 'https://oauth2.googleapis.com/token');
    const assertion = options.body.get('assertion');
    const [header, payload, signature] = assertion.split('.');
    assert.equal(verify('RSA-SHA256', Buffer.from(`${header}.${payload}`), publicKey, Buffer.from(signature, 'base64url')), true);
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
    assert.equal(claims.scope, 'https://www.googleapis.com/auth/drive.readonly');
    assert.equal(claims.exp - claims.iat, 3600);
    return Response.json({ access_token: 'test-token' });
  });
  assert.equal(token, 'test-token');
});
