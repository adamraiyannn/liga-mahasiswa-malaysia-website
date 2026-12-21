interface Context { request: Request; env: { ASSETS: { fetch(request: Request): Promise<Response> } } }
export async function onRequestGet(context: Context): Promise<Response> {
  const url = new URL('/media/instagram/posts.json', context.request.url);
  const response = await context.env.ASSETS.fetch(new Request(url));
  return new Response(response.body, { status: response.status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });
}
