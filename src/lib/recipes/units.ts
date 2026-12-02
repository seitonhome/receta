import type { Locale } from "./types";

/** Units that only mean "one of the thing": shown as "2 × Aguacate". */
const GENERIC = new Set(["", "unidad", "unidades", "piece", "pieces", "unit", "units", "pièce", "pièces", "unité", "unités"]);

/** singular -> plural, per language (the data mixes both forms). */
const PLURALS: Record<Locale, [string, string][]> = {
  es: [
    ["diente", "dientes"], ["cda", "cdas"], ["cdta", "cdtas"], ["lata", "latas"], ["tallo", "tallos"],
    ["rebanada", "rebanadas"], ["taza", "tazas"], ["ramita", "ramitas"], ["hoja", "hojas"], ["clara", "claras"],
    ["pizca", "pizcas"], ["puñado", "puñados"], ["filete", "filetes"], ["pechuga", "pechugas"],
  ],
  en: [
    ["clove", "cloves"], ["slice", "slices"], ["sheet", "sheets"], ["can", "cans"], ["stalk", "stalks"],
    ["fillet", "fillets"], ["pinch", "pinches"], ["cup", "cups"], ["sprig", "sprigs"], ["leaf", "leaves"],
    ["handful", "handfuls"], ["egg white", "egg whites"], ["breast", "breasts"],
  ],
  fr: [
    ["gousse", "gousses"], ["tranche", "tranches"], ["feuille", "feuilles"], ["boîte", "boîtes"],
    ["branche", "branches"], ["filet", "filets"], ["pincée", "pincées"], ["tasse", "tasses"], ["brin", "brins"],
    ["tige", "tiges"], ["poignée", "poignées"], ["blanc", "blancs"],
  ],
};

/** French uses the singular below 2 ("1,5 gousse"); Spanish and English from above 1. */
function isPlural(qty: number, locale: Locale) {
  return locale === "fr" ? qty >= 2 : qty > 1;
}

/**
 * The unit to print next to a scaled quantity, agreeing in number with it.
 * Returns null for generic count units, which read better as "2 × name".
 * Only the leading word changes: "filetes (150 g c/u)" keeps its note.
 */
export function displayUnit(unit: string, qty: number, locale: Locale): string | null {
  const trimmed = unit.trim();
  if (GENERIC.has(trimmed.toLowerCase())) return null;
  const plural = isPlural(qty, locale);
  for (const [one, many] of PLURALS[locale]) {
    for (const [from, to] of plural ? [[one, many]] : [[many, one]]) {
      if (trimmed === from || trimmed.startsWith(`${from} `)) return to + trimmed.slice(from.length);
    }
  }
  return trimmed;
}
