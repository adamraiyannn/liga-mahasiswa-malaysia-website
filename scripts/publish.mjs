import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { syncContent } from './sync-content.mjs';

// The public Apps Script URL is not a credential. Keep credentials in the
// existing local Wrangler environment; never write them into build assets.
const proxy = await readFile('functions/v2/api/daftar.ts', 'utf8');
const endpoint = process.env.VITE_SHEETS_WEBAPP_URL || proxy.match(/https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/)?.[0];
if (!endpoint) throw new Error('Registration endpoint required before publishing');
await syncContent(process.env.LIGA_CONTENT_URL || endpoint);
const env = { ...process.env, VITE_SHEETS_WEBAPP_URL: endpoint };
const run = command => {
  if (process.platform === 'win32') execFileSync('cmd.exe', ['/d', '/s', '/c', command], { stdio: 'inherit', env });
  else execFileSync('/bin/sh', ['-c', command], { stdio: 'inherit', env });
};
run('npm test');
run('npm run build');
run('npm run test:deployment');
run('npx --no-install wrangler pages deploy dist --project-name ligamahasiswa --branch main --commit-dirty=true --commit-message v3-sheet-english');
