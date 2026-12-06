// One place for JSON answers: never cached, never sniffed, never a cookie (the Worker's answers get no _headers).
export const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });

export type BodyResult = { ok: true; mode: 'json' | 'form'; body: Record<string, unknown> } | { ok: false; status: 400 | 413 };

// Exact media type (parameters allowed), size-capped, JSON must be a plain object, form values stay strings.
export async function readBody(request: Request, maxBytes = 4096): Promise<BodyResult> {
  const type = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  const mode = type === 'application/json' ? 'json' : type === 'application/x-www-form-urlencoded' ? 'form' : null;
  if (!mode) return { ok: false, status: 400 };
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) return { ok: false, status: 413 };
  const text = await request.text(); // shortcut: chunked bodies are buffered then length-checked; stream-cap if abuse shows up
  if (text.length > maxBytes) return { ok: false, status: 413 };
  if (mode === 'form') return { ok: true, mode, body: Object.fromEntries(new URLSearchParams(text)) };
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return { ok: false, status: 400 };
    return { ok: true, mode, body: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400 };
  }
}
