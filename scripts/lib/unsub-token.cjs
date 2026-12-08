'use strict';
// A signed unsubscribe link token for the e2e flows: the same format as src/lib/unsub.ts (b64url(id) + '.' + b64url(HMAC-SHA256(key, 'unsub:v1:' + id))).
// KEY is the test-only value scripts/finder-e2e.cjs passes as UNSUB_HMAC_KEY. Not a flow file (it lives under scripts/lib/).
const crypto = require('node:crypto');

const KEY = 'test-only-fake-unsub-key';
const unsubToken = (id) => `${Buffer.from(id).toString('base64url')}.${crypto.createHmac('sha256', KEY).update(`unsub:v1:${id}`).digest('base64url')}`;

module.exports = { KEY, unsubToken };
