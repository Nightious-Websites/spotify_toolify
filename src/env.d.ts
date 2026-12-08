/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    viewer: import('./lib/viewer').Viewer | null;
    /** Resolved once per request by the middleware (B-01); /admin/* is always en. */
    locale: string;
    copy: import('./config/locales').Deck;
  }
}
