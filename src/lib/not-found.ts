/**
 * The site 404 page with a 404 status, for a route that must look missing (T-02-57). Astro.rewrite('/404') cannot do it: the page is prerendered,
 * so it is a static asset and not in the Worker bundle (the rewrite throws). The ASSETS binding serves the built file.
 */
export async function siteNotFound(assets: Fetcher, from: URL): Promise<Response> {
  const page = await assets.fetch(new Request(new URL('/404', from)));
  return new Response(page.body, { status: 404, headers: { 'content-type': 'text/html; charset=utf-8' } });
}
