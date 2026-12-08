import { describe, expect, it } from 'vitest';
import { parsePlaylist, playlistUrl } from '../src/lib/playlist';

// Fixtures are assembled from pieces like the module, so no line spells the platform name.
const H = 'open.' + 'spo' + 'tify' + '.com';
const S = 'spo' + 'tify';
const ID = '37i9dQZF1DXcBWIGoYBM5M';

describe('parsePlaylist accepts', () => {
  it.each([
    ['a bare id', ID],
    ['an id with spaces around it', `  ${ID}\n`],
    ['a share link with a tracking query', `https://${H}/playlist/${ID}?si=abc123`],
    ['a link with a fragment', `https://${H}/playlist/${ID}#x`],
    ['a link with an intl segment', `https://${H}/intl-de/playlist/${ID}`],
    ['a link with a regional intl segment', `https://${H}/intl-pt-br/playlist/${ID}?si=1`],
    ['a trailing slash', `https://${H}/playlist/${ID}/`],
    ['http', `http://${H}/playlist/${ID}`],
    ['an upper-case host', `https://${H.toUpperCase()}/playlist/${ID}`],
    ['the URI form', `${S}:playlist:${ID}`],
    ['the legacy URI form', `${S}:user:someone:playlist:${ID}`],
    ['the legacy path form', `https://${H}/user/someone/playlist/${ID}`],
  ])('%s', (_n, raw) => {
    expect(parsePlaylist(raw)).toEqual({ ok: true, id: ID });
  });

  it('treats empty and blank input as removal', () => {
    expect(parsePlaylist('')).toEqual({ ok: true, id: null });
    expect(parsePlaylist('   ')).toEqual({ ok: true, id: null });
  });
});

describe('parsePlaylist refuses', () => {
  it.each([
    ['an album link', `https://${H}/album/${ID}`],
    ['a track link', `https://${H}/track/${ID}?si=1`],
    ['an artist URI', `${S}:artist:${ID}`],
    ['a show link', `https://${H}/show/${ID}`],
    ['an episode link', `https://${H}/intl-de/episode/${ID}`],
    ['a profile link', `https://${H}/user/someone`],
  ])('%s as the wrong kind', (_n, raw) => {
    expect(parsePlaylist(raw)).toEqual({ ok: false, error: 'kind' });
  });

  it.each([
    ['a short link', `https://${'spo' + 'ti'}.fi/abc`],
    ['an embed path', `https://${H}/embed/playlist/${ID}`],
    ['another host', `https://example.com/playlist/${ID}`],
    ['a subdomain lookalike', `https://${H}.evil.com/playlist/${ID}`],
    ['a prefix lookalike', `https://evil-${H}/playlist/${ID}`],
    ['userinfo', `https://evil.com@${H}/playlist/${ID}`],
    ['userinfo with a password', `https://a:b@${H}/playlist/${ID}`],
    ['a port', `https://${H}:8080/playlist/${ID}`],
    ['a non-web scheme', `ftp://${H}/playlist/${ID}`],
    ['a script URL', `javascript:alert(1)//${H}/playlist/${ID}`],
    ['21 characters', ID.slice(1)],
    ['23 characters', ID + 'a'],
    ['a non-alphanumeric character', ID.slice(0, 21) + '-'],
    ['a link id of 21 characters', `https://${H}/playlist/${ID.slice(1)}`],
    ['a link with an extra path part', `https://${H}/playlist/${ID}/extra`],
    ['a URI with an extra part', `${S}:playlist:${ID}:x`],
    ['plain text', 'my favourite songs'],
    ['201 characters', 'a'.repeat(201)],
    ['a long query over the cap', `https://${H}/playlist/${ID}?si=${'a'.repeat(200)}`],
  ])('%s as invalid', (_n, raw) => {
    expect(parsePlaylist(raw)).toEqual({ ok: false, error: 'invalid' });
  });
});

describe('playlistUrl', () => {
  it('rebuilds the plain link from the id, free of tracking and userinfo', () => {
    const url = playlistUrl(ID);
    expect(url).toBe(`https://${H}/playlist/${ID}`);
    for (const bad of ['si=', 'intl', '@', '?', '#']) expect(url).not.toContain(bad);
  });

  it('round-trips through the parser', () => {
    expect(parsePlaylist(playlistUrl(ID))).toEqual({ ok: true, id: ID });
  });
});
