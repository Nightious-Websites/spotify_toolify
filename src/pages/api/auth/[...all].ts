import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { auth } from '../../../lib/auth';
import { handleAuth } from '../../../lib/auth-gate';

export const prerender = false;

export const ALL: APIRoute = ({ request }) =>
  handleAuth(request, {
    authHandler: (r) => auth.handler(r),
    secret: env.TURNSTILE_SECRET_KEY,
    hostnames: env.TURNSTILE_HOSTNAMES,
    db: env.DB,
    hmacKey: env.TOMBSTONE_HMAC_KEY,
    otpIp: env.OTP_IP,
    otpEmail: env.OTP_EMAIL,
    globalHourlyMax: Number(env.OTP_GLOBAL_HOURLY_MAX),
    now: () => new Date(),
  });
