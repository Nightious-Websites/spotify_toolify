'use strict';
// Rendered harness runner for the finder: one local server, the real OTP sign-in fixture, an axe helper, and every scripts/e2e/*.cjs flow.
// Local only: wrangler dev with Turnstile test keys, local D1, the stub mail transport. No login, no deploy.
//   node scripts/finder-e2e.cjs [--base URL] [--only name,name]     (build first: `npx astro build`)
// A flow file exports `async (t) => {}`; t = { base, logPath, browser, persist, signIn, page, axe, check }. The a11y flow, then the locale flow, always run last. Prints `FLOW OK <name>`, then `FINDER E2E OK`.
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const browserLib = require('./lib/browser.cjs');
const session = require('./lib/finder-session.cjs');

const root = path.join(__dirname, '..');
const SITE_SECRET = '1x0000000000000000000000000000000AA'; // Cloudflare's always-pass Turnstile test secret
const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i < 0 ? null : process.argv[i + 1];
};

const freePort = () =>
  new Promise((resolve) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

const wrangler = (args) => {
  const r = spawnSync('npx', ['wrangler', ...args], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`wrangler ${args.join(' ')} failed:\n${r.stdout}\n${r.stderr}`);
  return r.stdout;
};

// Same setup as scripts/smoke.sh start_server (same test vars), but on a throwaway D1 (--persist-to a temp dir): a run never touches
// .wrangler/state, so it cannot lock, or inherit hour-cap counters from, a dev server or an earlier run.
async function startServer() {
  const state = fs.mkdtempSync(path.join(os.tmpdir(), 'finder-e2e-state-'));
  const persist = ['--persist-to', state];
  wrangler(['d1', 'migrations', 'apply', 'DB', '--local', ...persist]);
  const seed = path.join(root, '.wrangler/seed/cities.sql');
  if (fs.existsSync(seed)) wrangler(['d1', 'execute', 'DB', '--local', ...persist, '--file', seed]);
  const port = await freePort();
  const logPath = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'finder-e2e-')), 'wrangler.log');
  const out = fs.openSync(logPath, 'w');
  const vars = {
    TURNSTILE_SECRET_KEY: SITE_SECRET,
    TURNSTILE_HOSTNAMES: 'example.com',
    BETTER_AUTH_URL: `http://127.0.0.1:${port}`,
    BETTER_AUTH_SECRET: 'test-only-fake-secret-0123456789abcdefghij',
    CURSOR_HMAC_KEY: 'test-only-fake-cursor-key',
    TOMBSTONE_HMAC_KEY: 'test-only-fake-tombstone-key',
    UNSUB_HMAC_KEY: 'test-only-fake-unsub-key',
    MAIL_PRIMARY: 'stub',
    MAIL_FALLBACK: 'stub',
    LOCALES_DRAFT: '1', // drafts and the en-XA pseudo-locale resolve in the crawl (R-48); never set outside this script and smoke.sh
  };
  const args = ['wrangler', 'dev', '--port', String(port), ...persist, ...Object.entries(vars).flatMap(([k, v]) => ['--var', `${k}:${v}`])];
  // detached = its own process group (like setsid), so the whole tree is stopped by group.
  const child = spawn('npx', args, { cwd: root, detached: true, stdio: ['ignore', out, out] });
  const base = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 90; i++) {
    if (await fetch(`${base}/`).then((r) => r.ok, () => false)) return { base, logPath, persist, stop: () => (process.kill(-child.pid), fs.rmSync(state, { recursive: true, force: true })) };
    await new Promise((r) => setTimeout(r, 1000));
  }
  process.kill(-child.pid);
  fs.rmSync(state, { recursive: true, force: true });
  throw new Error(`server did not start on ${base}; see ${logPath}`);
}

// axe runs in a separate bypassCSP context on a script-free snapshot of the page's current DOM, so the page under test keeps its CSP.
function makeAxe(browser) {
  const source = fs.readFileSync(require.resolve('axe-core'), 'utf8');
  return async (page, label, { forcedColors, media } = {}) => {
    // Forced colours replace the author's colours with the user's, so WCAG contrast does not apply to them and axe 4.14 reads the author
    // colours against the forced Canvas (a false 1.15:1 on every text node). The default pass already checks contrast; every other rule runs here.
    const rules = forcedColors ? { 'color-contrast': { enabled: false } } : {};
    const html = (await page.content()).replace(/<script\b[\s\S]*?<\/script>/gi, '').replace(/<head>/i, `<head><base href="${page.url()}">`);
    const ctx = await browserLib.context(browser, { viewport: page.viewportSize(), bypassCSP: true, reducedMotion: 'reduce', forcedColors });
    try {
      const p = await ctx.newPage();
      // `media`: CDP-emulated features (prefers-contrast, prefers-reduced-transparency) that a Playwright context cannot set; proven applied below.
      if (media) await browserLib.emulateMedia(p, media);
      await p.setContent(html, { waitUntil: 'load' });
      await p.evaluate(() => document.fonts.ready);
      for (const m of media ?? []) if (!(await p.evaluate((q) => matchMedia(q).matches, `(${m.name}: ${m.value})`))) throw new Error(`axe ${label}: (${m.name}: ${m.value}) was not applied`);
      await p.addScriptTag({ content: source });
      const { violations } = await p.evaluate((opts) => axe.run(document, opts), { resultTypes: ['violations'], rules });
      const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      if (bad.length) throw new Error(`axe ${label}: ${bad.map((v) => `${v.id} (${v.impact}, ${v.nodes.length})`).join(', ')}`);
      console.log(`axe ${label}: no serious or critical violations (${violations.length} minor)`);
    } finally {
      await ctx.close();
    }
  };
}

const LAST = ['a11y', 'locale']; // indexOf is -1 for every other flow, so they sort first

async function main() {
  const only = arg('only')?.split(',').filter(Boolean);
  const dir = path.join(__dirname, 'e2e');
  const flows = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.cjs'))
    .map((f) => f.slice(0, -4))
    // a11y seeds every finder state (including a pending report) and locale seeds its own posts, so they run last, locale after a11y: the other flows assert on the first rows they see.
    .sort((a, b) => LAST.indexOf(a) - LAST.indexOf(b) || (a < b ? -1 : a > b ? 1 : 0))
    .filter((n) => !only || only.includes(n));
  if (!flows.length) throw new Error(`no flow matched ${only?.join(',') ?? '*'}`);

  const server = arg('base') ? { base: arg('base').replace(/\/$/, ''), logPath: arg('log'), persist: [], stop() {} } : await startServer();
  if (!server.logPath) throw new Error('--base needs --log FILE (the server log the stub mail transport writes to)');
  const browser = await browserLib.launch();
  const { base, logPath } = server;
  let signIns = 0;
  const t = {
    base,
    logPath,
    browser,
    // wrangler's --persist-to arguments for the local D1 this server runs on (empty with --base: the default .wrangler/state), for scripts/lib/e2e-seed.cjs.
    persist: server.persist,
    // The real OTP sign-in; returns the `name=value` session cookie. Each call comes from its own client IP (documentation range
    // 198.51.100.0/24), so the per-IP burst limiter (5 per 60 s) never throttles a harness that signs in many times.
    // A second sign-in for one address inside the 60 s resend window answers 429 (`--only admin,a11y` signs the moderator in twice back to back), so one
    // retry waits the window out; any other 429 (an hourly cap) fails on the second try.
    signIn: async (email) => {
      const go = async () => (await session.signIn({ base, logPath, email, ip: `198.51.100.${++signIns}` })).cookie;
      try {
        return await go();
      } catch (e) {
        if (!/answered 429/.test(String(e.message))) throw e;
        await new Promise((r) => setTimeout(r, 61_000));
        return go();
      }
    },
    // A page in its own context; `cookie` is a `name=value` string from signIn.
    async page({ cookie, viewport, reducedMotion, forcedColors, locale } = {}) {
      const ctx = await browserLib.context(browser, { viewport, reducedMotion, forcedColors, locale });
      if (cookie) {
        const i = cookie.indexOf('=');
        await ctx.addCookies([{ name: cookie.slice(0, i), value: cookie.slice(i + 1), url: base }]);
      }
      return ctx.newPage();
    },
    axe: makeAxe(browser),
    check(cond, message) {
      if (!cond) throw new Error(message);
    },
  };
  try {
    for (const name of flows) {
      await require(path.join(dir, `${name}.cjs`))(t);
      console.log(`FLOW OK ${name}`);
    }
    console.log('FINDER E2E OK');
  } finally {
    await browser.close();
    server.stop();
  }
}

main().catch((e) => {
  console.error(`FINDER E2E FAIL: ${e.message}`);
  process.exit(1);
});
