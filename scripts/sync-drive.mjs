import { readFile, appendFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { DriveClient, serviceAccountToken, syncDirectory } from './drive-sync.mjs';

let stage = 'authentication';
try {
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_JSON) throw new Error('Missing service-account credential.');
  const token = await serviceAccountToken(JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON));
  stage = 'campus metadata';
  const details = JSON.parse(await readFile('data/chapter-details.json', 'utf8'));
  // Legacy API remains available during and after the root-routing rollout.
  const response = await fetch('https://ligamahasiswa.pages.dev/v2/api/kampus', { signal: AbortSignal.timeout(30000) });
  const metadata = await response.json();
  if (!response.ok || !metadata.ok || !Array.isArray(metadata.campuses) || !metadata.campuses.length) throw new Error('Kampus metadata unavailable');
  stage = 'Drive inventory and images';
  const result = await syncDirectory({
    directory: resolve('.'), rootId: process.env.DRIVE_ROOT_FOLDER_ID || '',
    drive: new DriveClient(token), details, campuses: metadata.campuses,
  });
  await import('node:fs/promises').then(fs => fs.writeFile('data/campuses.json', JSON.stringify({ version: 1, campuses: metadata.campuses }, null, 2) + '\n'));
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${result.changed}\n`);
  console.log(`Drive sync complete: ${result.chapters} active chapters, ${result.portraits} portraits, ${result.logos} logos. Content changed: ${result.changed}.`);
} catch (error) {
  // Do not print credentials, private filenames, raw Google responses or keys.
  console.error('Drive sync failed. No deployment will run. Check credentials, folder access, filename format and image limits. The published website retains its last successful data.');
  console.error(`Failed stage: ${stage}.`);
  const safeMessages = new Set([
    'Missing service-account credential.',
    'Kampus metadata unavailable',
    'A chapter may have only one logo for each variant.',
    'A chapter may have only one Jawatankuasa folder.',
    'Logo files belong beside Jawatankuasa, not inside the committee portrait folder.',
    'An image filename must use jawatan - nama penuh.',
    'Logo files must use Logo, Logo Black or Logo White, optionally followed by - name.',
    'Chapter folder names must be unique and non-empty after removing their number prefixes.',
    'Exactly one Kampus folder must exist (Cawangan is accepted only during the rename).',
    'Only one Background folder is allowed.',
    'Background folder exceeds the 30 image safety limit.',
    'Required Drive folder is unavailable.',
    'Drive changed during sync. The last successful snapshot was retained.',
    'An image exceeds the 20 MB input limit.',
    'Published directory assets exceed the 75 MB safety limit.',
  ]);
  if (safeMessages.has(error?.message) || /^(?:Google authentication failed \(\d{3}\)\.|Drive request failed \(\d{3}\)\. No snapshot was published\.)$/.test(error?.message || '')) console.error(error.message);
  process.exitCode = 1;
}
