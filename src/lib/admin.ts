/**
 * Admin allow-list from the server-only env var ADMIN_EMAILS (comma
 * separated). Empty or missing means nobody is admin: fails closed.
 */
export function adminEmails(raw: string | undefined = process.env.ADMIN_EMAILS): string[] {
  return (raw ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.includes("@"));
}

export function isAdmin(email: string | null, raw?: string): boolean {
  if (!email) return false;
  return adminEmails(raw).includes(email.trim().toLowerCase());
}
