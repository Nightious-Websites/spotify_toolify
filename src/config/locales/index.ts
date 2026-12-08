import { ENABLED_LOCALES } from '../finder';
import { copy } from '../site';
import { es, reviewed as esReviewed } from './es';
import { ptBR, reviewed as ptBRReviewed } from './pt-BR';

// B-01: one typed deck per locale. Widen keeps a deck's shape (keys, function arity, tuple length) but not its literal strings,
// so a locale file with a missing key or a wrong arity fails `astro check`.
export type Widen<T> = T extends string ? string : T extends (...a: infer A) => infer R ? (...a: A) => Widen<R> : { readonly [K in keyof T]: Widen<T[K]> };
export type Deck = { finder: Widen<typeof copy.finder>; admin: Widen<typeof copy.admin>; mail: Widen<typeof copy.mail> };

const en: Deck = { finder: copy.finder, admin: copy.admin, mail: copy.mail };

export const PSEUDO_LOCALE = 'en-XA';

/** Every registered locale and its review status; each draft file's `reviewed` stays false until the owner's native-speaker stop. */
export const LOCALE_DECKS: Record<string, { deck: Deck; reviewed: boolean }> = {
  en: { deck: en, reviewed: true },
  es: { deck: es, reviewed: esReviewed },
  'pt-BR': { deck: ptBR, reviewed: ptBRReviewed },
};

const ACCENT: Record<string, string> = { a: 'á', e: 'é', i: 'í', o: 'ó', u: 'ú', A: 'Á', E: 'É', I: 'Í', O: 'Ó', U: 'Ú' };
const KEEP = /\{[^}]*\}|https?:\/\/[^\s)]+/g; // placeholders and URLs pass through untouched

function pseudoString(s: string): string {
  let out = '';
  let last = 0;
  for (const m of s.matchAll(KEEP)) {
    out += s.slice(last, m.index).replace(/[aeiouAEIOU]/g, (c) => ACCENT[c]!) + m[0];
    last = m.index + m[0].length;
  }
  out += s.slice(last).replace(/[aeiouAEIOU]/g, (c) => ACCENT[c]!);
  // The padding is space-separated runs of four, so it wraps like real text; one unbroken run of tildes would overflow a 320px column that +40% of real words never would.
  const pad = Math.ceil(s.length * 0.4);
  const runs = Array.from({ length: Math.ceil(pad / 4) }, (_, i) => '~'.repeat(Math.min(4, pad - i * 4)));
  return `⟦${out} ${runs.join(' ')}⟧`;
}

/** R-50: accent vowels, pad 40%, bracket every string. Functions keep their arity; arrays keep their length. */
export function pseudo<T>(v: T): T {
  if (typeof v === 'string') return pseudoString(v) as T;
  if (typeof v === 'function') {
    const f = v as (...a: unknown[]) => unknown;
    return Object.defineProperty((...a: unknown[]) => pseudo(f(...a)), 'length', { value: f.length }) as T;
  }
  if (Array.isArray(v)) return v.map(pseudo) as T;
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pseudo(x)])) as T;
  return v;
}

let pseudoDeck: Deck | undefined;

/** The deck for a registered tag, the pseudo deck for en-XA, else English. */
export function getCopy(locale: string): Deck {
  if (Object.hasOwn(LOCALE_DECKS, locale)) return LOCALE_DECKS[locale]!.deck;
  if (locale === PSEUDO_LOCALE) return (pseudoDeck ??= pseudo(en));
  return en;
}

/** What a visitor may be served: reviewed decks always, drafts and en-XA only with LOCALES_DRAFT=1 (dev, test and e2e; never in wrangler.jsonc, R-48). */
export function enabledLocales(env: { LOCALES_DRAFT?: string }): string[] {
  const draft = env.LOCALES_DRAFT === '1';
  const list = ENABLED_LOCALES.filter((t) => Object.hasOwn(LOCALE_DECKS, t) && (LOCALE_DECKS[t]!.reviewed || draft));
  return draft ? [...list, PSEUDO_LOCALE] : list;
}
