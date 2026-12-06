import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { handleCities } from '../../../lib/cities';

export const prerender = false;

export const GET: APIRoute = ({ request }) => handleCities(new URL(request.url), env.DB);
