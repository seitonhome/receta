"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/safe-next";
import { clientIp, verifyTurnstile } from "@/lib/turnstile";

/**
 * Errors travel as codes, not text: the form translates them with
 * next-intl (`auth.errors.*`) so EN/FR visitors don't get Spanish.
 */
export type SignInErrorCode =
  | "notConfigured"
  | "invalidEmail"
  | "consentRequired"
  | "captcha"
  | "rateLimited"
  | "sendFailed";

export type SignInState =
  | { status: "idle" }
  | { status: "sent"; email: string }
  | { status: "error"; code: SignInErrorCode };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Atomic per-email (3 / 10 min) and per-IP (10 / hour) limit, done in SQL by
 * `register_otp_request` (migration 0005). Fails closed: if the check can't
 * run, no code is sent -- sending unlimited emails is worse than a sign-in
 * that has to be retried.
 */
async function allowOtpRequest(email: string, ip: string | null): Promise<boolean> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error("sign-in: SUPABASE_SERVICE_ROLE_KEY missing, rate limit can't run");
    return false;
  }
  try {
    const { data, error } = await createAdminClient().rpc("register_otp_request", {
      p_email: email,
      p_ip: ip,
    });
    if (error) {
      console.error("sign-in: rate limit check failed", error.message);
      return false;
    }
    return data === true;
  } catch (e) {
    console.error("sign-in: rate limit check threw", e);
    return false;
  }
}

export async function requestMagicLink(_prevState: SignInState, formData: FormData): Promise<SignInState> {
  if (!isSupabaseConfigured()) return { status: "error", code: "notConfigured" };

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email) || email.length > 254) return { status: "error", code: "invalidEmail" };

  // Ley 1581: explicit authorization before we process the email.
  if (formData.get("consent") !== "on") return { status: "error", code: "consentRequired" };

  const h = await headers();
  const ip = clientIp(h);

  if (!(await verifyTurnstile(formData.get("cf-turnstile-response"), ip))) {
    return { status: "error", code: "captcha" };
  }

  if (!(await allowOtpRequest(email, ip))) return { status: "error", code: "rateLimited" };

  const supabase = await createClient();

  // No emailRedirectTo / clickable link on purpose: a one-time code the
  // person types in themselves can't be silently consumed by a corporate
  // email scanner (e.g. Outlook Safe Links) the way a clickable magic link
  // can -- that was the root cause of the otp_expired loop.
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });

  if (error) {
    console.error("sign-in: signInWithOtp failed", error.message);
    return { status: "error", code: error.status === 429 ? "rateLimited" : "sendFailed" };
  }

  return { status: "sent", email };
}

export type VerifyState = { status: "idle" } | { status: "error"; code: "notConfigured" | "invalidCode" | "codeRejected" };

export async function verifyEmailCode(_prevState: VerifyState, formData: FormData): Promise<VerifyState> {
  if (!isSupabaseConfigured()) return { status: "error", code: "notConfigured" };

  const email = String(formData.get("email") ?? "").trim();
  const token = String(formData.get("token") ?? "").trim();
  const next = safeNextPath(String(formData.get("next") ?? "/"));

  if (!/^\d{4,10}$/.test(token)) return { status: "error", code: "invalidCode" };

  const supabase = await createClient();

  // Supabase classifies the OTP token differently depending on the account's
  // history (first-ever confirmation vs. a returning sign-in), and picking
  // the wrong `type` here fails with the same generic "Token has expired or
  // is invalid" regardless of the real cause. Try the types that can apply
  // to an email-OTP sign-in, in order, instead of gambling on one.
  const typesToTry = ["email", "signup", "magiclink"] as const;

  for (const type of typesToTry) {
    const { error } = await supabase.auth.verifyOtp({ email, token, type });
    if (!error) redirect(next);
  }

  return { status: "error", code: "codeRejected" };
}

export async function signOut() {
  if (!isSupabaseConfigured()) return;
  const supabase = await createClient();
  await supabase.auth.signOut();
}
