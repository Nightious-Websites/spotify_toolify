import { PSEUDO_LOCALE } from '../config/locales';

type Resolve = { user?: string | null; acceptLanguage?: string | null; enabled: readonly string[] };

/** Stored choice, then Accept-Language in q order, then en. The header only ever selects from `enabled` (T-02.1-06, T-02.1-07). */
export function resolveLocale({ user, acceptLanguage, enabled }: Resolve): string {
  if (user && enabled.includes(user)) return user;
  const wanted = (acceptLanguage ?? '')
    .split(',', 20)
    .map((part, i) => {
      const [tag = '', ...params] = part.split(';').map((p) => p.trim());
      const q = params.find((p) => /^q=/i.test(p));
      return { tag: tag.toLowerCase(), q: q ? Number(q.slice(2)) : 1, i };
    })
    .filter((e) => e.tag && e.q > 0) // q=0 means "not acceptable"; NaN fails the comparison too
    .sort((a, b) => b.q - a.q || a.i - b.i);
  for (const { tag } of wanted) {
    const base = tag.split('-')[0];
    // en-XA is reachable by its full tag only; a language-only or regional tag maps to the first enabled locale of that language (pt, pt-PT to pt-BR).
    const hit = enabled.find((e) => e.toLowerCase() === tag) ?? enabled.find((e) => e !== PSEUDO_LOCALE && e.toLowerCase().split('-')[0] === base);
    if (hit) return hit;
  }
  return 'en';
}

const rules = new Map<string, Intl.PluralRules>();

/** Plural form by CLDR category: pt-BR 0 is `one`, es and pt-BR 1000000 are `many`. */
export function plural(locale: string, n: number, f: { one: string; other: string; many?: string }): string {
  const r = rules.get(locale) ?? rules.set(locale, new Intl.PluralRules(locale)).get(locale)!;
  const c = r.select(n);
  return c === 'one' ? f.one : c === 'many' ? (f.many ?? f.other) : f.other;
}
