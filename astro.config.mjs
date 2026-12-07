import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://toolify.services',
  adapter: cloudflare({ imageService: 'compile' }),
  // Drops the auto-added SESSION KV binding; Phase 2 can re-enable or use D1.
  session: false,
  // Cross-site form posts (decide, data-request, sign-out, report-action) are refused with a 403 by Astro's origin check. It is the default; stated
  // so a change of default or a deliberate flip shows up in review and in test/origin.test.ts.
  security: { checkOrigin: true },
  // CSS ships as files so a later CSP can keep style-src 'self'.
  build: { inlineStylesheets: 'never' },
  // A page script under 4096 bytes would otherwise be emitted inline and break script-src 'self'.
  vite: { build: { assetsInlineLimit: 0 } },
});
