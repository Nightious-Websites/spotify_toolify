import { describe, expect, it } from 'vitest';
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
