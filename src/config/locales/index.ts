import { copy } from '../site';

export type Widen<T> = T extends string ? string : T extends (...a: infer A) => infer R ? (...a: A) => Widen<R> : { readonly [K in keyof T]: Widen<T[K]> };
export type Deck = { finder: Widen<typeof copy.finder>; admin: Widen<typeof copy.admin>; mail: Widen<typeof copy.mail> };

const en: Deck = { finder: copy.finder, admin: copy.admin, mail: copy.mail };
export const PSEUDO_LOCALE = 'en-XA';
export const LOCALE_DECKS: Record<string, { deck: Deck; reviewed: boolean }> = { en: { deck: en, reviewed: true } };
export const pseudo = <T>(v: T): T => v;
export const getCopy = (_locale: string): Deck => en;
export const enabledLocales = (_env: { LOCALES_DRAFT?: string }): string[] => ['en'];
