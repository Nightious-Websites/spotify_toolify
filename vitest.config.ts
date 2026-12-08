import path from 'node:path';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

// workerd runtime with a real local D1; migrations are applied per test file by test/apply-migrations.ts.
export default defineConfig({
  plugins: [
    cloudflareTest(async () => {
      const migrations = await readD1Migrations(path.join(import.meta.dirname, 'migrations'));
      return {
        miniflare: {
          compatibilityDate: '2026-12-04',
          compatibilityFlags: ['nodejs_compat'],
          d1Databases: ['DB'],
          // namespace_id is required or the pool fails to start; small deterministic limits for tests.
          ratelimits: {
            FORM_LIMITER: { namespace_id: '1001', simple: { limit: 10, period: 60 } },
            OTP_IP: { namespace_id: '2001', simple: { limit: 3, period: 60 } },
            OTP_EMAIL: { namespace_id: '2002', simple: { limit: 1, period: 60 } },
            POST_WRITE: { namespace_id: '2003', simple: { limit: 2, period: 60 } },
            REQUEST_WRITE: { namespace_id: '2004', simple: { limit: 2, period: 60 } },
            REPORT_WRITE: { namespace_id: '2005', simple: { limit: 2, period: 60 } },
            CITIES_READ: { namespace_id: '2006', simple: { limit: 3, period: 60 } },
            REACTION_WRITE: { namespace_id: '2007', simple: { limit: 2, period: 60 } },
          },
          // Every value below is obviously fake; real secrets are set with `wrangler secret put` at deploy.
          bindings: {
            TEST_MIGRATIONS: migrations,
            TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
            TURNSTILE_HOSTNAMES: 'example.com',
            BETTER_AUTH_SECRET: 'test-only-fake-secret-0123456789abcdefghij',
            BETTER_AUTH_URL: 'https://toolify.services',
            MAIL_PRIMARY: 'stub',
            MAIL_FALLBACK: 'stub',
            MAIL_FROM: 'Toolify <no-reply@toolify.services>',
            OTP_GLOBAL_HOURLY_MAX: '5000',
            CURSOR_HMAC_KEY: 'test-only-fake-cursor-key',
            TOMBSTONE_HMAC_KEY: 'test-only-fake-tombstone-key',
            MODERATOR_EMAILS: 'mod@example.com',
            DISCORD_WEBHOOK_URL: '',
            QBOX_SEND_TOKEN: 'test-token',
            UNSUB_HMAC_KEY: 'test-only-fake-unsub-key',
            LOCALES_DRAFT: '1', // tests run as dev: draft locales render
          },
        },
      };
    }),
  ],
  test: { css: { include: [/fontsource/] }, setupFiles: ['./test/apply-migrations.ts'], include: ['test/**/*.test.ts'], testTimeout: 20000 },
});
