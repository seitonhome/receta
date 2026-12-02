import type { Metadata } from "next";
import { routing } from "@/i18n/routing";
import { SITE_URL } from "@/lib/site-url";

type Pathname = keyof typeof routing.pathnames;

const OG_LOCALE: Record<string, string> = { es: "es_CO", en: "en_US", fr: "fr_FR" };

/** Public URL path of an internal pathname in a locale ("/recetas", "en" -> "/en/recipes"). */
export function localizedPath(pathname: Pathname, locale: string): string {
  const entry = routing.pathnames[pathname] as string | Record<string, string>;
  const path = typeof entry === "string" ? entry : entry[locale];
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** canonical + hreflang (es, en, fr, x-default) for a page. */
export function alternatesFor(pathname: Pathname, locale: string): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = {};
  for (const l of routing.locales) languages[l] = `${SITE_URL}${localizedPath(pathname, l)}`;
  languages["x-default"] = languages[routing.defaultLocale];
  return { canonical: languages[locale], languages };
}

/**
 * Per-page metadata. `noindex` pages (sign-in, private areas) keep a
 * canonical but tell crawlers not to index or follow.
 */
export function pageMetadata({
  locale,
  pathname,
  title,
  description,
  noindex = false,
  absoluteTitle = false,
}: {
  locale: string;
  pathname: Pathname;
  title: string;
  description: string;
  noindex?: boolean;
  absoluteTitle?: boolean;
}): Metadata {
  const alternates = alternatesFor(pathname, locale);
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates,
    robots: noindex ? { index: false, follow: false } : undefined,
    openGraph: {
      title,
      description,
      url: alternates.canonical as string,
      type: "website",
      locale: OG_LOCALE[locale] ?? "es_CO",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
