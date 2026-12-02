import type { Metadata } from "next";
import { Fraunces } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CountryProvider } from "@/components/country-provider";
import { MetaPixel } from "@/components/meta-pixel";
import { SITE_URL } from "@/lib/site-url";
import "../globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-fraunces",
  display: "swap",
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const brand = t("title");

  // Pages set their own title, description, canonical and hreflang (src/lib/seo.ts).
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: brand, template: `%s | ${brand}` },
    description: t("subtitle"),
    openGraph: { siteName: brand, type: "website" },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale);

  const messages = await getMessages();
  const tConsent = await getTranslations({ locale, namespace: "consent" });

  return (
    <html lang={locale} className={fraunces.variable}>
      <body className="min-h-screen bg-cream text-cacao font-sans antialiased flex flex-col">
        <NextIntlClientProvider messages={messages}>
          <CountryProvider>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </CountryProvider>
          <MetaPixel
            labels={{
              text: tConsent("text"),
              accept: tConsent("accept"),
              reject: tConsent("reject"),
              details: tConsent("details"),
              label: tConsent("label"),
            }}
          />
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
