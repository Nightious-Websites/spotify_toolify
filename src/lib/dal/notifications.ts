// RED stub: real bodies arrive in the GREEN commit.
export type UpdateView = { id: string; kind: 'request' | 'accepted' | 'match'; createdAt: string; read: boolean; handle: string | null; refId: string };

export async function listUpdates(_db: D1Database, _viewerId: string, _opts: { cursor?: string | null }, _now: Date, _key: string): Promise<{ updates: UpdateView[]; nextCursor: string | null }> {
  return { updates: [], nextCursor: null };
}

export async function badgeCount(_db: D1Database, _viewerId: string): Promise<number> {
  return 0;
}

export async function markAllRead(_db: D1Database, _viewerId: string, _now: Date): Promise<void> {}
