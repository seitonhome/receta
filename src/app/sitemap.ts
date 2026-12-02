import type { MetadataRoute } from "next";
import { routing } from "@/i18n/routing";
import { alternatesFor } from "@/lib/seo";

// Only public pages. /recetas, recipe pages and the buyer area need a
// purchase (they redirect or are noindex) and stay out.
const PUBLIC_PAGES = [
  { pathname: "/", updated: "2026-12-02", priority: 1 },
  { pathname: "/terminos", updated: "2026-07-18", priority: 0.3 },
  { pathname: "/privacidad", updated: "2026-12-02", priority: 0.3 },
] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.flatMap(({ pathname, updated, priority }) =>
    routing.locales.map((locale) => {
      const { canonical, languages } = alternatesFor(pathname, locale);
      return {
        url: canonical as string,
        lastModified: updated,
        priority,
        alternates: { languages: languages as Record<string, string> },
      };
    })
  );
}
