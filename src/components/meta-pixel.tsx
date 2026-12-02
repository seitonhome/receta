"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";

const STORAGE_KEY = "cookie-consent";
type Consent = "granted" | "denied" | null;

/**
 * Meta Pixel only after explicit consent (Ley 1581 / GDPR). Without
 * NEXT_PUBLIC_META_PIXEL_ID nothing renders: no banner, no script.
 * The choice is kept in localStorage; clearing it shows the banner again.
 */
export function MetaPixel({
  labels,
}: {
  labels: { text: string; accept: string; reject: string; details: string; label: string };
}) {
  const pixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID;
  const [consent, setConsent] = useState<Consent | "unknown">("unknown");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    setConsent(saved === "granted" || saved === "denied" ? saved : null);
  }, []);

  // Conversion event when someone clicks a buy button (data-pixel-event).
  useEffect(() => {
    if (consent !== "granted") return;
    function onClick(e: MouseEvent) {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-pixel-event]");
      const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
      if (el && fbq) fbq("track", el.dataset.pixelEvent);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [consent]);

  if (!pixelId || !/^\d+$/.test(pixelId)) return null;

  function decide(value: "granted" | "denied") {
    window.localStorage.setItem(STORAGE_KEY, value);
    setConsent(value);
  }

  return (
    <>
      {consent === "granted" && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${pixelId}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}
      {consent === null && (
        <section
          aria-label={labels.label}
          className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-xl flex-col gap-3 rounded-2xl border border-line bg-cream p-4 text-sm text-cacao shadow-lg sm:flex-row sm:items-center print:hidden"
        >
          <p className="flex-1">
            {labels.text}{" "}
            <Link href="/privacidad" className="font-medium underline underline-offset-2">
              {labels.details}
            </Link>
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => decide("denied")}
              className="min-h-11 flex-1 rounded-full border border-line px-4 font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cacao"
            >
              {labels.reject}
            </button>
            <button
              type="button"
              onClick={() => decide("granted")}
              className="min-h-11 flex-1 rounded-full bg-cacao px-4 font-medium text-cream focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cacao"
            >
              {labels.accept}
            </button>
          </div>
        </section>
      )}
    </>
  );
}
