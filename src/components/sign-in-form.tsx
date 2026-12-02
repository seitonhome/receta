"use client";

import { useActionState, useState } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/navigation";
import {
  requestMagicLink,
  verifyEmailCode,
  type SignInState,
  type VerifyState,
} from "@/app/[locale]/ingresar/actions";
import { TurnstileWidget } from "@/components/turnstile-widget";

type Labels = {
  emailLabel: string;
  emailPlaceholder: string;
  submit: string;
  sending: string;
  sentTitle: string;
  sentBody: string;
  useSameEmail: string;
  codeLabel: string;
  codePlaceholder: string;
  codeSubmit: string;
  codeVerifying: string;
  changeEmail: string;
  resend: string;
  consentBefore: string;
  consentLink: string;
  consentAfter: string;
  errors: Record<string, string>;
};

const initialSignInState: SignInState = { status: "idle" };
const initialVerifyState: VerifyState = { status: "idle" };

const inputClass =
  "rounded-lg border border-line bg-cream px-3.5 py-2.5 text-cacao outline-none focus-visible:border-sage-deep focus-visible:ring-2 focus-visible:ring-sage-deep/40";
const buttonClass =
  "mt-1 min-h-11 rounded-full bg-cacao px-5 py-2.5 text-sm font-medium text-cream transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cacao disabled:opacity-60";
const errorClass = "rounded-lg border border-terracotta bg-terracotta-tint px-3 py-2 text-sm text-terracotta";

export function SignInForm({ next, labels }: { next: string; labels: Labels }) {
  const locale = useLocale();
  const [signInState, signInAction, isSending] = useActionState(requestMagicLink, initialSignInState);
  const [verifyState, verifyAction, isVerifying] = useActionState(verifyEmailCode, initialVerifyState);
  const [resendKey, setResendKey] = useState(0);

  if (signInState.status === "sent") {
    const email = signInState.email;
    return (
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-sage bg-sage-tint p-5" role="status">
          <p className="font-display text-lg font-semibold text-sage-deep">{labels.sentTitle}</p>
          <p className="mt-1.5 text-sm text-cacao-soft">{labels.sentBody.replace("{email}", email)}</p>
        </div>

        <form action={verifyAction} className="flex flex-col gap-3">
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="next" value={next} />

          <label htmlFor="signin-code" className="text-xs font-semibold uppercase tracking-wide text-cacao-soft">
            {labels.codeLabel}
          </label>
          <input
            id="signin-code"
            type="text"
            name="token"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={10}
            required
            placeholder={labels.codePlaceholder}
            aria-invalid={verifyState.status === "error"}
            aria-describedby={verifyState.status === "error" ? "signin-code-error" : undefined}
            className={`${inputClass} text-center text-lg tracking-[0.3em]`}
          />

          {verifyState.status === "error" && (
            <p id="signin-code-error" role="alert" className={errorClass}>
              {labels.errors[verifyState.code]}
            </p>
          )}

          <button type="submit" disabled={isVerifying} className={buttonClass}>
            {isVerifying ? labels.codeVerifying : labels.codeSubmit}
          </button>

          <button
            type="button"
            onClick={() => setResendKey((k) => k + 1)}
            className="min-h-11 text-sm text-cacao-soft underline-offset-2 hover:underline focus-visible:underline"
          >
            {labels.changeEmail}
          </button>
        </form>
      </div>
    );
  }

  const error = signInState.status === "error" ? labels.errors[signInState.code] : null;

  return (
    <form action={signInAction} key={resendKey} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />

      <label htmlFor="signin-email" className="text-xs font-semibold uppercase tracking-wide text-cacao-soft">
        {labels.emailLabel}
      </label>
      <input
        id="signin-email"
        type="email"
        name="email"
        required
        autoComplete="email"
        inputMode="email"
        maxLength={254}
        placeholder={labels.emailPlaceholder}
        aria-describedby={`signin-email-hint${error ? " signin-error" : ""}`}
        aria-invalid={signInState.status === "error" && signInState.code === "invalidEmail"}
        className={`${inputClass} text-base`}
      />
      <p id="signin-email-hint" className="text-xs text-cacao-soft">
        {labels.useSameEmail}
      </p>

      <label className="flex items-start gap-2.5 text-sm text-cacao-soft">
        <input
          type="checkbox"
          name="consent"
          required
          className="mt-0.5 size-5 flex-none accent-[var(--sage-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-deep"
        />
        <span>
          {labels.consentBefore}
          <Link href="/privacidad" className="font-medium text-cacao underline underline-offset-2" target="_blank">
            {labels.consentLink}
          </Link>
          {labels.consentAfter}
        </span>
      </label>

      <TurnstileWidget locale={locale} />

      {error && (
        <p id="signin-error" role="alert" className={errorClass}>
          {error}
        </p>
      )}

      <button type="submit" disabled={isSending} className={buttonClass}>
        {isSending ? labels.sending : labels.submit}
      </button>
    </form>
  );
}
