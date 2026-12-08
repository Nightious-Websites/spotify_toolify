import { describe, expect, it } from 'vitest';
import { LOCALE_DECKS, PSEUDO_LOCALE, getCopy } from '../src/config/locales';
import { copy, routes } from '../src/config/site';

// Copy hygiene for the finder deck (D-13, QUAL-01): every reachable string, template functions called with samples.
const samples = [0, 1, 2, 30];

function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (typeof v === 'function') {
    for (const n of samples) strings((v as (...a: unknown[]) => unknown)(...Array(v.length).fill(n)), out);
  } else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out);
  return out;
}

const deck = strings([copy.finder, copy.admin, copy.mail]);

describe('finder copy deck', () => {
  it('is not empty and has no em dash', () => {
    expect(deck.length).toBeGreaterThan(300);
    expect(deck.filter((s) => s.includes('—'))).toEqual([]);
  });

  it('uses no generic label', () => {
    expect(deck.filter((s) => ['Submit', 'OK', 'Click here'].includes(s.trim()))).toEqual([]);
  });

  it('makes no expiry-email promise (D-14 amendment)', () => {
    expect(copy.finder.post.createdBody).toBe('It goes live in about 10 minutes and stays up for 60 days.');
    expect(copy.finder.post.createdBody).not.toMatch(/email|remind/i);
  });

  it('has the finder routes', () => {
    expect([routes.signIn, routes.finderPost, routes.requests, routes.settings, routes.adminReports]).toEqual([
      '/finder/sign-in',
      '/finder/post',
      '/finder/requests',
      '/finder/settings',
      '/admin/reports',
    ]);
  });

  it('keeps copy.errors frozen and does not duplicate its keys', () => {
    expect(Object.keys(copy.errors)).toHaveLength(9);
    for (const k of Object.keys(copy.errors)) expect(copy.finder.errors).not.toHaveProperty(k);
  });

  it('handles plural forms and the report reasons', () => {
    expect(copy.finder.post.summaryHeading(1)).toBe('Fix 1 thing to continue');
    expect(copy.finder.post.summaryHeading(3)).toBe('Fix 3 things to continue');
    expect(copy.finder.card.summary(1, 1)).toBe('1 of 1 clue agrees');
    expect(copy.finder.card.posted(1)).toBe('Posted 1 hour ago');
    expect(Object.keys(copy.admin.reports.reasons)).toEqual([
      'impersonation',
      'harassment',
      'spam',
      'under18',
      'other',
      'scraping',
    ]);
  });

  it('keeps mail bodies free of user content', () => {
    expect(copy.mail.otp.subject).toBe('Your Toolify sign-in code');
    expect(copy.mail.request.body.join(' ')).toContain('https://toolify.services/finder/requests');
    expect(copy.mail.moderatorAlert.body('r1', 'spam').join(' ')).toContain('https://toolify.services/admin/reports');
  });
});

// B-03: every registered deck (and the pseudo deck) mirrors English: key paths, function arity, tuple length, and the sample numbers
// that appear in an English template result. A missing key in a later locale file fails here as well as in `npm run check`.
const fill = (n: number, len: number) => Array(len).fill(n);

function walk(en: unknown, loc: unknown, path: string, errs: string[], inFn = false): void {
  if (typeof en === 'string') {
    if (typeof loc !== 'string') errs.push(`${path}: expected a string`);
    else if (inFn) for (const d of en.match(/\d+/g) ?? []) if (!loc.includes(d)) errs.push(`${path}: lost the number ${d}`);
  } else if (typeof en === 'function') {
    if (typeof loc !== 'function') return void errs.push(`${path}: expected a function`);
    if (loc.length !== en.length) errs.push(`${path}: arity ${loc.length}, expected ${en.length}`);
    for (const n of samples) walk(en(...fill(n, en.length)), loc(...fill(n, en.length)), `${path}(${n})`, errs, true);
  } else if (Array.isArray(en)) {
    if (!Array.isArray(loc) || loc.length !== en.length) return void errs.push(`${path}: expected an array of ${en.length}`);
    en.forEach((x, i) => walk(x, loc[i], `${path}[${i}]`, errs, inFn));
  } else if (en && typeof en === 'object') {
    if (!loc || typeof loc !== 'object') return void errs.push(`${path}: expected an object`);
    const [a, b] = [Object.keys(en).sort(), Object.keys(loc).sort()];
    if (a.join() !== b.join()) errs.push(`${path}: keys differ (${a.filter((k) => !b.includes(k)).join()} missing, ${b.filter((k) => !a.includes(k)).join()} extra)`);
    for (const k of a) walk((en as Record<string, unknown>)[k], (loc as Record<string, unknown>)[k], `${path}.${k}`, errs, inFn);
  }
}

describe.each([...Object.keys(LOCALE_DECKS), PSEUDO_LOCALE])('locale deck %s', (tag) => {
  it('mirrors the English deck', () => {
    const errs: string[] = [];
    walk(LOCALE_DECKS.en!.deck, getCopy(tag), tag, errs);
    expect(errs).toEqual([]);
  });
});
