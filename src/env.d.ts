/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    viewer: import('./lib/viewer').Viewer | null;
  }
}
