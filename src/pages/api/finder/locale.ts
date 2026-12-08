import type { Viewer } from '../../../lib/viewer';

// RED stub: the real route lands in the GREEN commit.
export type LocaleDeps = { viewer: Viewer | null; db: D1Database; now(): Date; locales: { LOCALES_DRAFT?: string } };
export async function handleLocale(_request: Request, _deps: LocaleDeps): Promise<Response> {
  return new Response(null, { status: 501 });
}
