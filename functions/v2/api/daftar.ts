// Same-origin proxy for the `/v2/daftar/` registration endpoint.
//
// Apps Script answers with a 302 to script.googleusercontent.com, which carries
// no CORS header, so a browser fetch from the page cannot read the result. Pages
// Functions run on the same origin as the form: they call the web app from the
// edge, read the JSON, and hand it back as a normal readable response. That is
// what makes duplicate detection, and any later verification step, visible to
// the visitor instead of silently succeeding.

const WEBAPP_FALLBACK = 'https://script.google.com/macros/s/YOUR_DEPLOYED_WEB_APP_URL/exec';
const MAX_BODY_BYTES = 32 * 1024;
import { limitRequest } from '../../lib/guard';

interface Context {
  request: Request;
  env: { LIGA_WEBAPP_URL?: string };
}

const reply = (data: unknown, status = 200): Response => new Response(JSON.stringify(data), {
  status,
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  },
});

export const onRequestPost = async (context: Context): Promise<Response> => {
  const requestLimit = limitRequest(context.request, 'api', 120, 600);
  if (requestLimit) return requestLimit;
  if (Number(context.request.headers.get('Content-Length')) > MAX_BODY_BYTES) return reply({ ok: false, code: 'tooLarge' }, 413);
  let body: string;
  try {
    const reader = context.request.body?.getReader();
    if (!reader) return reply({ ok: false, code: 'invalid' }, 400);
    const chunks: Uint8Array[] = [];
    let length = 0;
    const timeout = setTimeout(() => { void reader.cancel(); }, 10000);
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        length += chunk.value.byteLength;
        if (length > MAX_BODY_BYTES) { await reader.cancel(); return reply({ ok: false, code: 'tooLarge' }, 413); }
        chunks.push(chunk.value);
      }
    } finally { clearTimeout(timeout); reader.releaseLock(); }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    body = new TextDecoder().decode(bytes);
  } catch {
    return reply({ ok: false, code: 'invalid' }, 400);
  }
  if (!body) return reply({ ok: false, code: 'invalid' }, 400);
  if (body.length > MAX_BODY_BYTES) return reply({ ok: false, code: 'tooLarge' }, 413);
  try {
    const parsed: unknown = JSON.parse(body);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return reply({ ok: false, code: 'invalid' }, 400);
    }
    const data = parsed as Record<string, unknown>;
    const action = data.action || 'daftar';
    if (!['daftar', 'pautan', 'status', 'sahkan'].includes(String(action))) return reply({ ok: false, code: 'invalid' }, 400);
    const limits = action === 'status' ? [60, 300] : action === 'pautan' ? [3, 12] : [10, 40];
    const limited = limitRequest(context.request, String(action), limits[0], limits[1]);
    if (limited) return limited;
    if (typeof data.nama === 'string') {
      if (data.nama.length > 150) return reply({ ok: false, code: 'invalid' }, 400);
      data.nama = data.nama.trim().replace(/\s+/g, ' ').toLocaleLowerCase('ms-MY').replace(/(^|[^\p{L}\p{M}])(\p{L})/gu, (_match, prefix: string, letter: string) => prefix + letter.toLocaleUpperCase('ms-MY'));
    }
    body = JSON.stringify(data);
  } catch {
    return reply({ ok: false, code: 'invalid' }, 400);
  }

  const target = context.env?.LIGA_WEBAPP_URL || WEBAPP_FALLBACK;
  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body,
      redirect: 'follow',
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    return reply({ ok: false, code: 'network' }, 502);
  }

  const text = await upstream.text();
  if (!text) return reply({ ok: false, code: 'upstream' }, 502);
  try {
    return reply(JSON.parse(text));
  } catch {
    return reply({ ok: false, code: 'upstream' }, 502);
  }
};
