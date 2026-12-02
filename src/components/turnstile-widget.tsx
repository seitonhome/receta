"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type TurnstileApi = { render: (el: HTMLElement, opts: { sitekey: string; language?: string }) => string; remove: (id: string) => void };

/**
 * Renders Cloudflare Turnstile inside a form when NEXT_PUBLIC_TURNSTILE_SITE_KEY
 * is set; it adds the hidden `cf-turnstile-response` field the server checks.
 * Renders nothing without the key.
 */
export function TurnstileWidget({ locale }: { locale: string }) {
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const api = (window as unknown as { turnstile?: TurnstileApi }).turnstile;
    if (!siteKey || !ref.current || !api) return;
    const id = api.render(ref.current, { sitekey: siteKey, language: locale });
    return () => api.remove(id);
  }, [siteKey, locale, ready]);

  if (!siteKey) return null;

  return (
    <>
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
      />
      <div ref={ref} className="min-h-[65px]" />
    </>
  );
}
