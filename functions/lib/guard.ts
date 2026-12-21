// Supplemental per-isolate protection, not a global/distributed quota.
// Cloudflare supplies CF-Connecting-IP; never trust caller-provided X-Forwarded-For.
const windows = new Map<string, { minute: number; hour: number; short: number; long: number }>();
let nextSweep = 0;
export function limitRequest(request: Request, scope: string, perMinute: number, perHour: number, now = Date.now()): Response | undefined {
  const key = `${scope}:${request.headers.get('CF-Connecting-IP') || 'local'}`;
  if (now >= nextSweep) {
    for (const [id, state] of windows) if (now - state.hour >= 3600000) windows.delete(id);
    nextSweep = now + 60000;
  }
  let state = windows.get(key);
  if (state && now - state.hour >= 3600000) { windows.delete(key); state = undefined; }
  if (!state) {
    if (windows.size >= 5000) return Response.json({ ok: false, code: 'busy' }, { status: 503, headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' } });
    state = { minute: now, hour: now, short: 0, long: 0 };
    windows.set(key, state);
  }
  if (now - state.minute >= 60000) { state.minute = now; state.short = 0; }
  if (state.short >= perMinute || state.long >= perHour) {
    const retry = Math.ceil(((state.long >= perHour ? state.hour + 3600000 : state.minute + 60000) - now) / 1000);
    return Response.json({ ok: false, code: 'limited' }, { status: 429, headers: { 'Cache-Control': 'no-store', 'Retry-After': String(Math.max(1, retry)) } });
  }
  state.short++; state.long++;
}
