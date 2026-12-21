interface Context { request: Request; env: { ASSETS: { fetch(request: Request): Promise<Response> } } }
export async function onRequestGet({ request, env }: Context): Promise<Response> {
  const url = new URL('/media/committee/directory.json', request.url);
  const response = await env.ASSETS.fetch(new Request(url));
  return new Response(response.body, {
    status: response.status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}
