const FALLBACK = "http://localhost:3000";

/** Public base URL without trailing slash (metadata, sitemap, canonical). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || FALLBACK).replace(/\/+$/, "");

/**
 * Throws during a Vercel production build when the public URL is missing,
 * local or not https, so sitemap/canonical/og never ship with localhost.
 * Local `next build` keeps working with the .env.local value.
 */
export function assertSiteUrl(env: NodeJS.ProcessEnv = process.env): void {
  if (env.VERCEL_ENV !== "production") return;
  const raw = env.NEXT_PUBLIC_SITE_URL ?? "";
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`NEXT_PUBLIC_SITE_URL is missing or invalid ("${raw}") for a production build.`);
  }
  if (url.protocol !== "https:" || /^(localhost|127\.|0\.0\.0\.0|\[::1\])/.test(url.hostname)) {
    throw new Error(`NEXT_PUBLIC_SITE_URL must be the public https domain, got "${raw}".`);
  }
  if (!env.SUPPORT_EMAIL?.includes("@")) {
    throw new Error("SUPPORT_EMAIL must be set for a production build.");
  }
}
