/**
 * Support address from the server-only env var SUPPORT_EMAIL (required in a
 * Vercel production build, see src/lib/site-url.ts). The placeholder only
 * shows up in local development.
 */
export const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL?.trim() || "soporte@example.com";
