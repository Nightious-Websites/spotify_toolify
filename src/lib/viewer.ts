export type Viewer = { id: string; email: string; ageConfirmedAt: string | null };

type SessionLike = { user: { id: string; email: string; ageConfirmedAt?: string | null } } | null;

export const viewerFromSession = (session: SessionLike): Viewer | null =>
  session ? { id: session.user.id, email: session.user.email, ageConfirmedAt: session.user.ageConfirmedAt ?? null } : null;
