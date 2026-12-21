import { DIRECTORY_KEY, type DirectoryEnv } from '../../lib/directory';

export async function onRequestGet(context: { env: DirectoryEnv }): Promise<Response> {
  const directory = await context.env.LIGA_DIRECTORY?.get(DIRECTORY_KEY, 'json');
  if (!directory) return Response.json({ ok: false }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  return Response.json({ ok: true, campuses: directory.campuses, updatedAt: directory.updatedAt }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30' } });
}
