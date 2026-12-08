import { env, waitUntil } from 'cloudflare:workers';
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
import { OTP_ATTEMPTS, OTP_EXPIRES_SECONDS, OTP_LENGTH, SESSION_DAYS, SESSION_REFRESH_DAYS } from '../config/finder';
import { enabledLocales } from '../config/locales';
import { resolveLocale } from './locale';
import { otpMessage, sendMail } from './mail';

const DAY = 60 * 60 * 24;

// D-01: Better Auth email-OTP on D1. Our own wrapper (auth-gate.ts) is the only way in; its limits replace Better Auth's.
export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: env.DB,
  telemetry: { enabled: false },
  rateLimit: { enabled: false },
  advanced: {
    cookiePrefix: 'toolify',
    // https deploys get the __Secure- prefix; local http runs get a plain cookie.
    useSecureCookies: env.BETTER_AUTH_URL.startsWith('https://'),
    ipAddress: { disableIpTracking: true },
  },
  // No cookie cache: a sign-out or ban takes effect on the next request.
  session: { expiresIn: SESSION_DAYS * DAY, updateAge: SESSION_REFRESH_DAYS * DAY },
  user: { additionalFields: { ageConfirmedAt: { type: 'string', required: false, input: false } } },
  databaseHooks: {
    // Server time, on create only. The wrapper already refused any request without ageConfirmed === true.
    user: { create: { before: async (user) => ({ data: { ...user, ageConfirmedAt: new Date().toISOString() } }) } },
  },
  plugins: [
    emailOTP({
      otpLength: OTP_LENGTH,
      expiresIn: OTP_EXPIRES_SECONDS,
      allowedAttempts: OTP_ATTEMPTS,
      storeOTP: 'hashed',
      // Never awaited: the response must not wait on (or reveal the speed of) the mail transport.
      sendVerificationOTP: async ({ email, otp }, ctx) => {
        const acceptLanguage = ctx?.request?.headers.get('accept-language') ?? ctx?.headers?.get('accept-language') ?? null;
        const locale = resolveLocale({ user: null, acceptLanguage, enabled: enabledLocales(env) });
        waitUntil(sendMail(otpMessage(email, otp, locale), env));
      },
    }),
  ],
});
