import { jsonResponse } from '../../../lib/http';
import type { Viewer } from '../../../lib/viewer';

export type BlockDeps = { viewer: Viewer | null; db: D1Database; reportWrite: RateLimit; now(): Date };

// RED stub: replaced by the real handler in the GREEN commit.
export async function handleBlock(_request: Request, _deps: BlockDeps): Promise<Response> {
  return jsonResponse({ ok: false, code: 'server_error' }, 500);
}
