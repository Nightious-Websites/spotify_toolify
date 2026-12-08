export function resolveLocale(_a: { user?: string | null; acceptLanguage?: string | null; enabled: readonly string[] }): string {
  return 'en';
}
export function plural(_locale: string, _n: number, f: { one: string; other: string; many?: string }): string {
  return f.other;
}
