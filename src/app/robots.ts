import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

// Sign-in, /recetas and the buyer area are not blocked here on purpose: they
// carry `noindex`, and Google has to be able to crawl them to see it.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api", "/auth"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
