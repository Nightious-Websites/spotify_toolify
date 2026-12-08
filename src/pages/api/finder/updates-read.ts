// RED stub: the handler arrives in the GREEN commit.
export const prerender = false;

export type UpdatesReadDeps = { viewer: unknown; db: D1Database; now(): Date };

export async function handleUpdatesRead(_request: Request, _deps: UpdatesReadDeps): Promise<Response> {
  return new Response(null, { status: 404 });
}
