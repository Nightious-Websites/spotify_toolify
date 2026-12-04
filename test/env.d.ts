// Test-only binding; without it `astro check` rejects env.TEST_MIGRATIONS.
declare namespace Cloudflare {
  interface Env {
    TEST_MIGRATIONS: import('@cloudflare/vitest-plugin').D1Migration[];
  }
}
