"use client";

import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCountry } from "@/components/country-provider";
import { COUNTRIES, type CountryCode } from "@/lib/pricing/currency";
import type { Locale } from "@/lib/recipes/types";

export function CountrySelector() {
  const { country, setCountry } = useCountry();
  const params = useParams();
  const locale = (params.locale as Locale) ?? "es";
  const t = useTranslations("country");

  return (
    <select
      value={country}
      onChange={(e) => setCountry(e.target.value as CountryCode)}
      aria-label={t("label")}
      title={t("label")}
      className="rounded-full border border-line bg-cream min-h-9 px-2.5 py-1 text-xs text-cacao-soft focus:border-sage"
    >
      {COUNTRIES.map((c) => (
        <option key={c.code} value={c.code}>
          {c.name[locale]} · {c.currency}
        </option>
      ))}
    </select>
  );
}
