import { DIRECTORY_KEY, type DirectoryEnv } from '../lib/directory';

// Public aggregate only. No search, member fields, IDs or Google fallback.
export async function onRequestGet({ env }: { env: DirectoryEnv }): Promise<Response> {
  try {
    const directory = await env.LIGA_DIRECTORY?.get(DIRECTORY_KEY, 'json');
    if (directory && Array.isArray(directory.members)) {
      return Response.json({ ok: true, total: directory.members.length }, {
        headers: { 'Cache-Control': 'public, max-age=60', 'X-Content-Type-Options': 'nosniff' },
      });
    }
  } catch { /* An unavailable index must not masquerade as zero members. */ }
  return Response.json({ ok: false }, {
    status: 503, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}
