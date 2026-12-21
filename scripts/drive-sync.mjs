import { createHash, createSign } from 'node:crypto';
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import sharp from 'sharp';

const FOLDER = 'application/vnd.google-apps.folder';
const NATIONAL = 'Liga Mahasiswa Malaysia';
const IMAGE_PREFIX = '/media/committee/';
const MAX_IMAGE = 20 * 1024 * 1024;
const compare = new Intl.Collator('ms', { numeric: true, sensitivity: 'base' }).compare;
const hash = value => createHash('sha256').update(value).digest('hex');
const normalize = value => value.normalize('NFKC').trim().toLowerCase();
const isId = value => typeof value === 'string' && /^[\w-]+$/.test(value);
const isSlug = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const isImagePath = value => typeof value === 'string' && /^\/media\/committee\/[a-f0-9]{64}\.webp$/.test(value);
const stableJson = value => JSON.stringify(value, (_key, item) => item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.keys(item).sort().map(key => [key, item[key]])) : item);
const withoutImageExtension = value => value.replace(/\.(?:jpe?g|png|webp|avif|gif|tiff?|hei[cf]|svg)$/i, '').trim();
const compareOrder = (a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER);

export function parseOrderedName(value) {
  const label = value.trim();
  const match = label.match(/^(\d+)\.\s*(.*)$/u);
  if (!match) return { name: label, order: null };
  const order = Number(match[1]);
  const name = match[2].trim();
  if (!Number.isSafeInteger(order) || order < 1 || !name) throw new Error('Ordering prefixes must be positive integers followed by a name.');
  return { name, order };
}

export function parsePortraitName(filename) {
  const { name: value } = parseOrderedName(withoutImageExtension(filename));
  const separator = value.indexOf(' - ');
  const role = value.slice(0, separator).trim();
  const name = value.slice(separator + 3).trim();
  if (separator < 1 || !role || !name || value.length > 400 || /[\x00-\x1f\x7f]/.test(value)) {
    throw new Error('An image filename must use jawatan - nama penuh.');
  }
  return { role, name };
}

export function parseLogoName(filename) {
  const { name } = parseOrderedName(withoutImageExtension(filename));
  if (!/^Logo(?:\s|$)/i.test(name)) return null;
  const match = name.match(/^Logo(?:\s+(Black|White))?(?:\s+-\s+(.+))?$/i);
  if (!match || /[\x00-\x1f\x7f]/.test(name)) throw new Error('Logo files must use Logo, Logo Black or Logo White, optionally followed by - name.');
  return { variant: match[1]?.toLowerCase() || 'default' };
}

function validateImageMetadata(image) {
  if (!(image.md5Checksum || image.version || image.modifiedTime)) throw new Error('An image has no usable revision metadata.');
  if (Number(image.size) > MAX_IMAGE) throw new Error('An image exceeds the 20 MB input limit.');
}

async function bytes(response, limit) {
  if (Number(response.headers.get('content-length')) > limit) throw new Error('Drive response exceeded the size limit.');
  const chunks = [];
  let length = 0;
  if (!response.body) throw new Error('Drive returned an empty response.');
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > limit) throw new Error('Drive response exceeded the size limit.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

export async function serviceAccountToken(credentials, fetcher = fetch) {
  if (!credentials || credentials.type !== 'service_account' || typeof credentials.client_email !== 'string' || typeof credentials.private_key !== 'string') {
    throw new Error('A Google service-account JSON credential is required.');
  }
  const now = Math.floor(Date.now() / 1000);
  const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({ iss: credentials.client_email, scope: 'https://www.googleapis.com/auth/drive.readonly', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(credentials.private_key, 'base64url');
  const response = await fetcher('https://oauth2.googleapis.com/token', {
    method: 'POST', signal: AbortSignal.timeout(30000),
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
  });
  if (!response.ok) throw new Error(`Google authentication failed (${response.status}).`);
  const token = JSON.parse((await bytes(response, 65536)).toString());
  if (typeof token.access_token !== 'string' || !token.access_token) throw new Error('Google did not return an access token.');
  return token.access_token;
}

export class DriveClient {
  constructor(token, fetcher = fetch) { this.token = token; this.fetcher = fetcher; }

  async request(path, parameters = {}, binary = false) {
    const url = new URL(`https://www.googleapis.com/drive/v3/${path}`);
    url.search = new URLSearchParams({ supportsAllDrives: 'true', ...parameters }).toString();
    const response = await this.fetcher(url, { headers: { Authorization: `Bearer ${this.token}` }, signal: AbortSignal.timeout(60000) });
    // Never log upstream response bodies: they may contain private information.
    if (!response.ok) throw new Error(`Drive request failed (${response.status}). No snapshot was published.`);
    const body = await bytes(response, binary ? MAX_IMAGE : 2 * 1024 * 1024);
    return binary ? body : JSON.parse(body.toString());
  }

  async folder(id) {
    if (!isId(id)) throw new Error('Invalid Drive folder ID.');
    const folder = await this.request(`files/${id}`, { fields: 'id,name,mimeType,trashed' });
    if (folder.id !== id || folder.mimeType !== FOLDER || folder.trashed) throw new Error('Required Drive folder is unavailable.');
    return folder;
  }

  async children(id) {
    if (!isId(id)) throw new Error('Invalid Drive folder ID.');
    const files = [];
    const pages = new Set();
    let pageToken = '';
    do {
      const result = await this.request('files', {
        q: `'${id}' in parents and trashed = false`, pageSize: '1000', pageToken,
        includeItemsFromAllDrives: 'true',
        fields: 'nextPageToken,incompleteSearch,files(id,name,mimeType,md5Checksum,modifiedTime,version,size)',
      });
      if (result.incompleteSearch || !Array.isArray(result.files)) throw new Error('Drive listing was incomplete.');
      for (const file of result.files) {
        if (!isId(file.id) || typeof file.name !== 'string' || typeof file.mimeType !== 'string') throw new Error('Invalid Drive metadata.');
        files.push(file);
      }
      pageToken = result.nextPageToken || '';
      if (pageToken && (typeof pageToken !== 'string' || pages.has(pageToken))) throw new Error('Invalid Drive pagination.');
      pages.add(pageToken);
      if (pages.size > 20 || files.length > 5000) throw new Error('Drive directory exceeded the safety limit.');
    } while (pageToken);
    if (new Set(files.map(file => file.id)).size !== files.length) throw new Error('Drive returned duplicate files.');
    return files.sort((a, b) => a.id.localeCompare(b.id));
  }

  download(id) {
    if (!isId(id)) throw new Error('Invalid Drive image ID.');
    return this.request(`files/${id}`, { alt: 'media' }, true);
  }
}

async function inventory(drive, rootId) {
  await drive.folder(rootId);
  const root = await drive.children(rootId);
  const containers = root.filter(file => file.mimeType === FOLDER && ['kampus', 'cawangan'].includes(normalize(parseOrderedName(file.name).name)));
  if (containers.length !== 1) throw new Error('Exactly one Kampus folder must exist (Cawangan is accepted only during the rename).');
  const containerId = containers[0].id;
  await drive.folder(containerId);
  const folders = (await drive.children(containerId)).filter(file => file.mimeType === FOLDER);
  const names = new Set();
  const result = [];
  let count = 0;
  let logoCount = 0;
  for (const folder of folders) {
    const { name, order } = parseOrderedName(folder.name);
    if (!name || name.length > 200 || /[\x00-\x1f\x7f]/.test(name) || names.has(normalize(name))) throw new Error('Chapter folder names must be unique and non-empty after removing their number prefixes.');
    names.add(normalize(name));
    await drive.folder(folder.id);
    const children = await drive.children(folder.id);
    const committees = children.filter(file => file.mimeType === FOLDER && normalize(parseOrderedName(file.name).name) === 'jawatankuasa');
    if (committees.length > 1) throw new Error('A chapter may have only one Jawatankuasa folder.');
    const committeeId = committees[0]?.id || null;
    let images = [];
    if (committeeId) {
      await drive.folder(committeeId);
      images = (await drive.children(committeeId)).filter(file => file.mimeType.startsWith('image/'));
    }
    const logos = [];
    const variants = new Set();
    for (const image of children.filter(file => file.mimeType.startsWith('image/'))) {
      const logo = parseLogoName(image.name);
      if (!logo) continue; // Root-level images are never committee portraits.
      if (variants.has(logo.variant)) throw new Error('A chapter may have only one logo for each variant.');
      variants.add(logo.variant);
      validateImageMetadata(image);
      logos.push({ ...image, variant: logo.variant });
    }
    images = images.filter(image => {
      if (parseLogoName(image.name)) throw new Error('Logo files belong beside Jawatankuasa, not inside the committee portrait folder.');
      try { parsePortraitName(image.name); }
      catch (error) {
        // A non-portrait copy of a confirmed root logo is not a committee
        // member. Require an exact content checksum, never guess from its name.
        if (image.md5Checksum && logos.some(logo => logo.md5Checksum === image.md5Checksum)) return false;
        throw error;
      }
      validateImageMetadata(image);
      return true;
    });
    count += images.length;
    logoCount += logos.length;
    if (count > 500) throw new Error('Committee directory exceeded the 500 portrait safety limit.');
    if (logoCount > 300) throw new Error('Committee directory exceeded the logo safety limit.');
    result.push({ id: folder.id, name, order, committeeId, images, logos });
  }
  const backgroundFolders = root.filter(file => file.mimeType === FOLDER && /^backgrounds?$/.test(normalize(file.name)));
  if (backgroundFolders.length > 1) throw new Error('Only one Background folder is allowed.');
  let backgrounds = [];
  if (backgroundFolders.length) {
    await drive.folder(backgroundFolders[0].id);
    backgrounds = (await drive.children(backgroundFolders[0].id)).filter(file => file.mimeType.startsWith('image/'));
    if (backgrounds.length > 30) throw new Error('Background folder exceeds the 30 image safety limit.');
    backgrounds.forEach(validateImageMetadata);
    backgrounds.sort((a, b) => compare(a.name, b.name) || a.id.localeCompare(b.id));
  }
  return { containerId, folders: result, backgrounds };
}

export async function optimizePortrait(input) {
  if (input.length > MAX_IMAGE) throw new Error('Portrait exceeds the input size limit.');
  const output = await sharp(input, { limitInputPixels: 40000000, animated: false, failOn: 'warning' })
    .rotate().resize({ width: 1600, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  if (output.length > 4 * 1024 * 1024) throw new Error('Optimized portrait exceeds the 4 MB limit.');
  // Sharp strips EXIF/GPS and other input metadata unless explicitly retained.
  return output;
}

export async function optimizeLogo(input) {
  if (input.length > MAX_IMAGE) throw new Error('Logo exceeds the input size limit.');
  const options = { limitInputPixels: 40000000, animated: false, failOn: 'warning' };
  const pipeline = sharp(input, options).rotate();
  // Transparent canvas is part of the supplied optical alignment. Never trim it.
  const output = await pipeline.resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true }).webp({ lossless: true }).toBuffer();
  if (output.length > 4 * 1024 * 1024) throw new Error('Optimized logo exceeds the 4 MB limit.');
  return output; // Preserve colour, transparency and proportions; strip metadata.
}

export async function optimizeBackground(input) {
  if (input.length > MAX_IMAGE) throw new Error('Background exceeds the input size limit.');
  const output = await sharp(input, { limitInputPixels: 40000000, animated: false, failOn: 'warning' })
    .rotate().resize({ width: 2000, height: 1400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  if (output.length > 4 * 1024 * 1024) throw new Error('Optimized background exceeds the 4 MB limit.');
  return output;
}

async function readJson(path, fallback) {
  try { return JSON.parse(await readFile(path, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return fallback; throw error; }
}

async function atomicJson(path, value) {
  const temporary = `${path}.${process.pid}.tmp`;
  try {
    await writeFile(temporary, `${JSON.stringify(value, null, 2)}\n`);
    // Windows scanners may briefly lock an existing JSON file. Keep the old
    // snapshot intact and retry the atomic replacement, never delete it first.
    for (let attempt = 0; ; attempt++) {
      try { await rename(temporary, path); break; }
      catch (error) {
        if (process.platform !== 'win32' || !['EPERM', 'EBUSY', 'EACCES'].includes(error.code) || attempt >= 5) throw error;
        await delay(50 * (attempt + 1));
      }
    }
  } finally { await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; }); }
}

export async function syncDirectory({ directory, rootId, drive, details = {}, campuses = [], optimize = optimizePortrait, optimizeBrand = optimizeLogo, optimizeBackdrop = optimizeBackground }) {
  const dataDir = join(directory, 'data');
  const imageDir = join(directory, 'public/media/committee');
  const snapshotPath = join(dataDir, 'committee.json');
  const statePath = join(dataDir, 'drive-state.json');
  const previous = await readJson(snapshotPath, null);
  const oldState = await readJson(statePath, { routes: {}, files: {} });
  if (!oldState.routes || !oldState.files) throw new Error('Invalid local Drive sync state.');
  const scanned = await inventory(drive, rootId);
  const routes = { ...oldState.routes };
  const files = {};
  const assets = new Map();
  let totalBytes = 0;
  const snapshot = { version: 1, status: 'ready', national: [], chapters: [] };
  if (campuses.length) snapshot.campuses = campuses.map(campus => ({ ...campus }));
  const namedDetails = new Map(Object.entries(details).map(([name, value]) => [normalize(name), value]));

  async function readAsset(file, kind) {
    const fingerprint = JSON.stringify([`${kind}-v${kind === 'logo' ? 3 : 1}`, file.mimeType, file.md5Checksum || file.version || file.modifiedTime, file.size]);
    const cached = oldState.files[file.id];
    let output;
    if (cached?.fingerprint === fingerprint && isImagePath(cached.image)) {
      try {
        const contents = await readFile(join(directory, 'public', cached.image));
        if (`${IMAGE_PREFIX}${hash(contents)}.webp` === cached.image) output = contents;
      } catch (error) { if (error.code !== 'ENOENT') throw error; }
    }
    if (!output) {
      const original = await drive.download(file.id);
      if (file.md5Checksum && createHash('md5').update(original).digest('hex') !== file.md5Checksum) throw new Error('An image changed during download. Retry next sync.');
      output = await (kind === 'logo' ? optimizeBrand : kind === 'background' ? optimizeBackdrop : optimize)(original);
    }
    totalBytes += output.length;
    if (totalBytes > 75 * 1024 * 1024) throw new Error('Published directory assets exceed the 75 MB safety limit.');
    const image = `${IMAGE_PREFIX}${hash(output)}.webp`;
    assets.set(image, output);
    files[file.id] = { fingerprint, image };
    return image;
  }

  if (scanned.backgrounds.length) {
    snapshot.backgrounds = [];
    for (const file of scanned.backgrounds) snapshot.backgrounds.push({ name: withoutImageExtension(file.name), image: await readAsset(file, 'background') });
  }
  const chapterOrder = new Map();
  let publishedLogos = 0;
  let nationalFolderId = oldState.nationalFolderId;
  for (const folder of scanned.folders) {
    const campusIndex = campuses.findIndex(campus => [campus.shortName, campus.name].some(name => normalize(name) === normalize(folder.name)));
    const campus = campuses[campusIndex];
    const national = campus?.national || folder.id === nationalFolderId || normalize(folder.name) === normalize(NATIONAL);
    if (campuses.length && !campus && !national) continue;
    if (!national && !folder.images.length && !campus) continue;
    const members = [];
    for (const file of folder.images) {
      const image = await readAsset(file, 'portrait');
      members.push({ ...parsePortraitName(file.name), image, order: parseOrderedName(withoutImageExtension(file.name)).order });
    }
    members.sort((a, b) => compareOrder(a, b) || compare(a.role, b.role) || compare(a.name, b.name) || a.image.localeCompare(b.image));
    const people = members.map(({ order: _order, ...person }) => person);
    const logos = {};
    for (const file of folder.logos) {
      logos[file.variant] = await readAsset(file, 'logo');
      publishedLogos++;
    }
    if (national) {
      nationalFolderId = folder.id;
      snapshot.national = people;
      if (folder.logos.length) snapshot.nationalLogos = logos;
      continue;
    }
    if (campus && folder.logos.length) {
      const record = snapshot.campuses[campusIndex];
      record.logos = logos;
      if (logos.default) record.logo = logos.default;
    }
    if (!folder.images.length) continue; // Portraits still govern committee activity.
    const metadata = campus || namedDetails.get(normalize(folder.name)) || Object.values(details).find(value => value.id === routes[folder.id]) || {};
    let id = campus?.id || routes[folder.id];
    if (campus) routes[folder.id] = id;
    if (!id) {
      const slug = folder.name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-$/, '') || 'cawangan';
      id = metadata.id || `${slug}-${hash(folder.id).slice(0, 8)}`;
      routes[folder.id] = id;
    }
    // A recreated known chapter may reclaim its configured URL after the old
    // folder is gone, but two current folders can never share a route.
    for (const [folderId, route] of Object.entries(routes)) {
      if (folderId !== folder.id && route === id && !scanned.folders.some(current => current.id === folderId)) delete routes[folderId];
    }
    if (!isSlug(id) || Object.entries(routes).some(([folderId, route]) => folderId !== folder.id && route === id)) throw new Error('Chapter routes must be safe and unique.');
    const chapter = { id, name: campus?.name || folder.name, shortName: metadata.shortName || folder.name, members: people };
    chapterOrder.set(id, campus ? campusIndex : folder.order);
    if (metadata.instagram) {
      if (!/^[A-Za-z0-9._]{1,30}$/.test(metadata.instagram)) throw new Error('Invalid configured chapter Instagram handle.');
      chapter.instagram = metadata.instagram;
    }
    if (folder.logos.length) chapter.logos = logos;
    if (logos.default) chapter.logo = logos.default;
    snapshot.chapters.push(chapter);
  }
  snapshot.chapters.sort((a, b) => compareOrder({ order: chapterOrder.get(a.id) }, { order: chapterOrder.get(b.id) }) || compare(a.name, b.name) || a.id.localeCompare(b.id));

  // A second complete inventory catches edits, moves and deletions mid-sync.
  // Any API error, partial search or download error leaves the published data alone.
  const confirmed = await inventory(drive, rootId);
  if (stableJson(scanned) !== stableJson(confirmed)) throw new Error('Drive changed during sync. The last successful snapshot was retained.');
  await mkdir(dataDir, { recursive: true });
  await mkdir(imageDir, { recursive: true });
  for (const [image, contents] of assets) await writeFile(join(directory, 'public', image), contents);
  const changed = JSON.stringify(previous) !== JSON.stringify(snapshot);
  const nextState = { routes, files, ...(nationalFolderId ? { nationalFolderId } : {}) };
  if (stableJson(oldState) !== stableJson(nextState)) await atomicJson(statePath, nextState);
  if (changed) await atomicJson(snapshotPath, snapshot);

  // Remove only assets owned by the previous generated manifest, never other media.
  const oldImages = [
    ...[...(previous?.national || []), ...(previous?.chapters || []).flatMap(chapter => chapter.members)].map(member => member.image),
    ...Object.values(previous?.nationalLogos || {}),
    ...(previous?.chapters || []).flatMap(chapter => [chapter.logo, ...Object.values(chapter.logos || {})]),
    ...(previous?.campuses || []).flatMap(campus => [campus.logo, ...Object.values(campus.logos || {})]),
    ...(previous?.backgrounds || []).map(background => background.image),
  ];
  for (const image of new Set(oldImages)) {
    if (isImagePath(image) && !assets.has(image)) await unlink(join(directory, 'public', image)).catch(error => { if (error.code !== 'ENOENT') throw error; });
  }
  const portraits = snapshot.national.length + snapshot.chapters.reduce((total, chapter) => total + chapter.members.length, 0);
  return { changed, portraits, logos: publishedLogos, chapters: snapshot.chapters.length };
}
