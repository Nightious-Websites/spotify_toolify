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
          d1Databases: ['DB'],
          bindings: {
            TEST_MIGRATIONS: migrations,
            TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA',
            TURNSTILE_HOSTNAMES: 'example.com',
          },
        },
      };
    }),
  ],
  test: { setupFiles: ['./test/apply-migrations.ts'], include: ['test/**/*.test.ts'] },
});
