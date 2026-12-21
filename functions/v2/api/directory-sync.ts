import { DIRECTORY_KEY, projectDirectory, type DirectoryEnv } from '../../lib/directory';

export async function onRequestPost(context: { request: Request; env: DirectoryEnv }): Promise<Response> {
  const expected = context.env.LIGA_SYNC_KEY;
  if (!expected || context.request.headers.get('Authorization') !== `Bearer ${expected}`) return Response.json({ ok: false }, { status: 401 });
  if (!context.env.LIGA_DIRECTORY) return Response.json({ ok: false }, { status: 503 });
  try {
    const body = await context.request.text();
    if (new TextEncoder().encode(body).length > 1024 * 1024) return Response.json({ ok: false }, { status: 413 });
    const directory = projectDirectory(JSON.parse(body));
    await context.env.LIGA_DIRECTORY.put(DIRECTORY_KEY, JSON.stringify(directory));
    return Response.json({ ok: true, members: directory.members.length, campuses: directory.campuses.length }, { headers: { 'Cache-Control': 'no-store' } });
  } catch { return Response.json({ ok: false }, { status: 400 }); }
}
