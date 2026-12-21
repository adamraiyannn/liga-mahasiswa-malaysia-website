import { DIRECTORY_KEY, searchDirectory, type DirectoryEnv } from '../../lib/directory';
import { limitRequest } from '../../lib/guard';

interface Context { request: Request; env: DirectoryEnv }
const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
export async function onRequestGet(context: Context): Promise<Response> {
  const limited = limitRequest(context.request, 'search', 12, 60);
  if (limited) return limited;
  const query = (new URL(context.request.url).searchParams.get('q') || '').trim().toLocaleLowerCase('ms-MY');
  const numeric = /^#?\d{1,15}$/.test(query);
  if (query.length > 150 || (!numeric && query.replace(/\s/g, '').length < 3) || /[\u0000-\u001f]/.test(query)) {
    return Response.json({ ok: false, code: 'invalid' }, { status: 400, headers });
  }
  try {
    const directory = await context.env.LIGA_DIRECTORY?.get(DIRECTORY_KEY, 'json');
    if (directory) {
      const matches = searchDirectory(directory.members, query);
      return Response.json({ ok: true, members: matches.slice(0, 6), truncated: matches.length > 6 }, { headers: { ...headers, 'X-Liga-Search': 'edge' } });
    }
  } catch { /* Fail closed; never send public search traffic to Google. */ }
  return Response.json({ ok: false, code: 'unavailable' }, { status: 503, headers });
}
