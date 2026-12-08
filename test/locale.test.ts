import { describe, expect, it } from 'vitest';
import { enabledLocales, getCopy, LOCALE_DECKS, pseudo, PSEUDO_LOCALE } from '../src/config/locales';
import { plural, resolveLocale } from '../src/lib/locale';

// B-01 / QUAL-01: the locale mechanism. Pure functions, so every case is a table row.
const enabled = ['en', 'es', 'pt-BR'];
const pick = (acceptLanguage: string | null, user: string | null = null, list: readonly string[] = enabled) => resolveLocale({ user, acceptLanguage, enabled: list });

describe('resolveLocale', () => {
  it('maps exact and language-only tags to an enabled locale', () => {
    expect(pick('pt-BR')).toBe('pt-BR');
    expect(pick('pt')).toBe('pt-BR');
    expect(pick('pt-PT')).toBe('pt-BR');
    expect(pick('es-419,es;q=0.9')).toBe('es');
    expect(pick('es-MX')).toBe('es');
  });

  it('falls back to en for an unsupported, missing or empty header', () => {
    expect(pick('de-DE')).toBe('en');
    expect(pick(null)).toBe('en');
    expect(pick('')).toBe('en');
    expect(pick('*')).toBe('en');
    expect(pick('xx;q=abc,;;,,')).toBe('en');
  });

  it('prefers the stored user locale, ignoring one that is not enabled', () => {
    expect(pick('pt-BR', 'es')).toBe('es');
    expect(pick('pt-BR', 'de')).toBe('pt-BR');
    expect(pick(null, 'es', ['en'])).toBe('en');
  });

  it('orders by q, keeps header order on ties and drops q=0', () => {
    expect(pick('de;q=0.9,es;q=0.8,pt;q=1')).toBe('pt-BR');
    expect(pick('es,pt-BR')).toBe('es');
    expect(pick('pt-BR,es')).toBe('pt-BR');
    expect(pick('es;q=0,pt-BR;q=0.1')).toBe('pt-BR');
    expect(pick('es;q=0')).toBe('en');
  });

  it('reaches en-XA by its full tag only, and only when it is enabled', () => {
    expect(pick('en-XA', null, ['en', 'en-XA'])).toBe('en-XA');
    expect(pick('en-US', null, ['en', 'en-XA'])).toBe('en');
    expect(pick('en-XA')).toBe('en');
  });
});

describe('enabledLocales', () => {
  it('excludes every unreviewed deck and en-XA in production', () => {
    expect(enabledLocales({})).toEqual(['en']);
    expect(enabledLocales({ LOCALES_DRAFT: '0' })).not.toContain(PSEUDO_LOCALE);
  });

  it('adds en-XA when LOCALES_DRAFT is 1', () => {
    expect(enabledLocales({ LOCALES_DRAFT: '1' })).toContain(PSEUDO_LOCALE);
  });

  it('lists the drafts only behind the switch', () => {
    expect(enabledLocales({ LOCALES_DRAFT: '1' }).join()).toBe('en,es,pt-BR,en-XA');
    expect(enabledLocales({ LOCALES_DRAFT: '1' }).every((t) => t === 'en' || t === PSEUDO_LOCALE || LOCALE_DECKS[t]?.reviewed === false)).toBe(true);
  });

  it('resolves es and pt-BR from Accept-Language and a stored choice with the switch on, and en without it', () => {
    const on = enabledLocales({ LOCALES_DRAFT: '1' });
    expect(resolveLocale({ acceptLanguage: 'pt-PT', enabled: on })).toBe('pt-BR');
    expect(resolveLocale({ acceptLanguage: 'es-419', enabled: on })).toBe('es');
    expect(resolveLocale({ acceptLanguage: 'de', user: 'pt-BR', enabled: on })).toBe('pt-BR');
    expect(resolveLocale({ acceptLanguage: 'pt-PT,es', user: 'es', enabled: enabledLocales({}) })).toBe('en');
  });
});

describe('pseudo', () => {
  const sample = pseudo({ s: 'Hello Universe at once', n: 'You have {n} items: https://toolify.services/a', t: ['one', 'two', 'three'], f: (a: number, b: number) => [`a ${a}`, `b ${b}`] as const });
  const bare = (s: string) => s.replace(/\{[^}]*\}|https?:\/\/\S+|[⟦⟧~]/g, '');

  it('accents every vowel, pads by 40% and wraps in the bracket pair', () => {
    expect(sample.s.startsWith('⟦') && sample.s.endsWith('⟧')).toBe(true);
    expect(bare(sample.s)).not.toMatch(/[aeiouAEIOU]/);
    expect(sample.s.length).toBeGreaterThanOrEqual('Hello Universe at once'.length * 1.4);
  });

  it('leaves a placeholder and a URL unchanged', () => {
    expect(sample.n).toContain('{n}');
    expect(sample.n).toContain('https://toolify.services/a');
  });

  it('keeps tuple length and function arity', () => {
    expect(sample.t).toHaveLength(3);
    expect(sample.f.length).toBe(2);
    expect(sample.f(1, 2)).toHaveLength(2);
    expect(sample.f(1, 2)[0]).toMatch(/^⟦/);
  });

  it('is what getCopy serves for en-XA, and English for anything unregistered', () => {
    expect(getCopy(PSEUDO_LOCALE).finder.signIn.h1).toMatch(/^⟦.*⟧$/);
    expect(getCopy('xx')).toBe(getCopy('en'));
    expect(getCopy('constructor')).toBe(getCopy('en'));
  });
});

describe('plural', () => {
  const f = { one: 'one', other: 'other', many: 'many' };
  it('follows Intl.PluralRules per locale', () => {
    expect(plural('en', 0, f)).toBe('other');
    expect(plural('en', 1, f)).toBe('one');
    expect(plural('pt-BR', 0, f)).toBe('one');
    expect(plural('es', 1000000, f)).toBe('many');
    expect(plural('pt-BR', 1000000, f)).toBe('many');
  });

  it('falls back to other when many is missing', () => {
    expect(plural('es', 1000000, { one: 'one', other: 'other' })).toBe('other');
  });
});
