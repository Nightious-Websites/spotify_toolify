import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { handleCities } from '../../../lib/cities';

export const prerender = false;

export const GET: APIRoute = ({ request }) =>
  handleCities(new URL(request.url), env.DB, { limiter: env.CITIES_READ, ip: request.headers.get('cf-connecting-ip') });
