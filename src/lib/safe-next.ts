/**
 * `next` comes from a query param a visitor controls, so it must be a
 * same-site path before it's passed to a redirect. Rejects absolute URLs,
 * protocol-relative `//host`, `/\host` and anything with control characters
 * or an `@` before the first slash (e.g. `@evil.example`).
 */
export function safeNextPath(next: string | null | undefined, fallback = "/"): string {
  if (!next) return fallback;
  if (/[\u0000-\u001f\\]/.test(next)) return fallback;
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
