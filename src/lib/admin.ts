const norm = (s: string) => s.normalize('NFKC').trim().toLowerCase();

/** True when `email` is on the comma-separated allowlist, compared exactly after NFKC and lower-casing. An empty list means nobody. */
export function isModerator(email: string | null | undefined, list: string | null | undefined): boolean {
  if (!email || !list) return false;
  const who = norm(email);
  return who !== '' && list.split(',').some((a) => norm(a) === who);
}
