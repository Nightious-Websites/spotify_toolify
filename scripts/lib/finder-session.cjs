'use strict';
// Real OTP sign-in for smoke and the rendered harness: send, read the code the stub mail transport logged, verify.
// Node built-ins only. CLI: node scripts/lib/finder-session.cjs --base URL --log FILE --email ADDR  ->  cookie=<name>=<value>
const fs = require('node:fs');

const TURNSTILE_TEST_TOKEN = 'XXXX.DUMMY.TOKEN.XXXX';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function post(base, path, body, ip) {
  const res = await fetch(base + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: base, ...(ip ? { 'cf-connecting-ip': ip } : {}) },
    body: JSON.stringify(body),
  });
  return res;
}

// Newest MAIL_STUB line for this address -> the 6 digits after "#" on the message's last line.
function codeFromLog(logPath, email) {
  const lines = fs.readFileSync(logPath, 'utf8').split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const at = lines[i].indexOf('MAIL_STUB ');
    if (at < 0) continue;
    let msg;
    try {
      msg = JSON.parse(lines[i].slice(at + 'MAIL_STUB '.length));
    } catch {
      continue;
    }
    if (msg.to !== email) continue;
    const m = /#(\d{6})$/.exec(String(msg.text).trim().split('\n').at(-1));
    if (m) return m[1];
  }
  return null;
}

// `ip` (optional) is sent as cf-connecting-ip so a harness that signs in several times does not share one per-IP burst bucket.
async function signIn({ base, logPath, email, ip }) {
  const sent = await post(base, '/api/auth/email-otp/send-verification-otp', {
    email,
    type: 'sign-in',
    ageConfirmed: true,
    'cf-turnstile-response': TURNSTILE_TEST_TOKEN,
  }, ip);
  if (sent.status !== 200) throw new Error(`send answered ${sent.status}`);
  let otp = null;
  for (let i = 0; i < 60 && !otp; i++) {
    otp = codeFromLog(logPath, email);
    if (!otp) await sleep(250);
  }
  if (!otp) throw new Error('no MAIL_STUB line within 15 s');
  const res = await post(base, '/api/auth/sign-in/email-otp', { email, otp, ageConfirmed: true, 'cf-turnstile-response': TURNSTILE_TEST_TOKEN }, ip);
  if (res.status !== 200) throw new Error(`verify answered ${res.status}`);
  const token = res.headers.getSetCookie().find((c) => /session_token=/.test(c.split(';')[0]));
  if (!token) throw new Error('no session cookie in the verify answer');
  return { cookie: token.split(';')[0] };
}

module.exports = { signIn, codeFromLog };

if (require.main === module) {
  const arg = (name) => process.argv[process.argv.indexOf(`--${name}`) + 1];
  signIn({ base: arg('base'), logPath: arg('log'), email: arg('email') }).then(
    ({ cookie }) => console.log(`cookie=${cookie}`),
    (e) => {
      console.error(`finder-session: ${e.message}`);
      process.exit(1);
    },
  );
}
