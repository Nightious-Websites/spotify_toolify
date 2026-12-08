import { afterEach, describe, expect, it, vi } from 'vitest';
import { DRAFT_KEY, dropDraft } from '../src/scripts/finder/forms';

const src = import.meta.glob('../src/scripts/finder/{settings,signin,editor}.ts', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const source = (name: string) => src[`../src/scripts/finder/${name}.ts`]!;

afterEach(() => vi.unstubAllGlobals());

// WR-08: the editor draft holds a city, age, sign and other clues; it must not stay readable after the person is gone from the device.
describe('the editor draft key', () => {
  it('dropDraft removes toolify:finder:draft:v1 and nothing else, and never throws when storage is blocked', () => {
    const store = new Map([[DRAFT_KEY, '{"own_cc":"ES"}'], ['other', 'kept']]);
    vi.stubGlobal('localStorage', { removeItem: (k: string) => store.delete(k) });
    dropDraft();
    expect([...store.keys()]).toEqual(['other']);
    expect(DRAFT_KEY).toBe('toolify:finder:draft:v1');
    vi.stubGlobal('localStorage', { removeItem: () => { throw new DOMException('blocked', 'SecurityError'); } });
    expect(() => dropDraft()).not.toThrow();
  });

  it('account deletion clears it after the success response and before leaving the page', () => {
    expect(source('settings')).toMatch(/if \(reply\.body\?\.ok\) \{\s*dropDraft\(\);[^]*?location\.assign\('\/finder\/sign-in\?status=deleted'\)/);
  });

  it('the sign-in page clears it when it is reached by a sign-out or a deletion (?status=signedOut|deleted)', () => {
    expect(source('signin')).toMatch(/\['signedOut', 'deleted'\]\.includes\(.*get\('status'\).*\)\) dropDraft\(\)/);
  });

  // 02.1-13 (R-32, T-02.1-49): the allowlist gains the playlist and nothing that holds a contact, the email or the Turnstile token.
  it('the editor draft allowlist holds the playlist and no contact, email or Turnstile field', () => {
    const allow = source('editor').match(/const DRAFT_FIELDS = [^;]*;/)![0];
    expect(allow).toContain("'playlist'");
    expect(allow).not.toMatch(/instagram|discord|share_email|email|turnstile|cf-/);
    // The per-side names the allowlist is built from are clue and location fields only.
    expect(source('editor').match(/const SIDE_FIELDS = \[[^\]]*\]/)![0]).not.toMatch(/instagram|discord|email|turnstile|cf-|contact/);
  });

  it('the editor shares the one key and clear function instead of its own copy', () => {
    expect(source('editor')).toMatch(/import \{[^}]*DRAFT_KEY, dropDraft[^}]*\} from '\.\/forms'/);
    expect(source('editor')).not.toMatch(/const DRAFT_KEY/);
  });
});
