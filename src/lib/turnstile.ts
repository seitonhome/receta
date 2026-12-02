/**
 * Cloudflare Turnstile, optional until keys exist:
 * - NEXT_PUBLIC_TURNSTILE_SITE_KEY: renders the widget in the sign-in form.
 * - TURNSTILE_SECRET_KEY (server-only): when set, every code request must
 *   carry a valid token. When unset the check is skipped (see .env.example).
 */
export async function verifyTurnstile(
  token: FormDataEntryValue | null,
  ip: string | null,
  secret: string | undefined = process.env.TURNSTILE_SECRET_KEY,
  fetchImpl: typeof fetch = fetch
): Promise<boolean> {
  if (!secret) return true;
  if (typeof token !== "string" || !token) return false;
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetchImpl("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch (e) {
    console.error("turnstile: verification request failed", e);
    return false; // fail closed once Turnstile is configured
  }
}

/** First hop of X-Forwarded-For (set by Vercel), else X-Real-IP. */
export function clientIp(h: Headers): string | null {
  const forwarded = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || h.get("x-real-ip")?.trim() || null;
}
