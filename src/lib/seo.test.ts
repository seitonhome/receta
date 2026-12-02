import { describe, it, expect } from "vitest";
import { alternatesFor, localizedPath } from "./seo";

describe("seo helpers", () => {
  it("builds localized paths", () => {
    expect(localizedPath("/", "fr")).toBe("/fr");
    expect(localizedPath("/recetas", "en")).toBe("/en/recipes");
    expect(localizedPath("/privacidad", "fr")).toBe("/fr/confidentialite");
  });
  it("returns canonical and hreflang for the three languages plus x-default", () => {
    const a = alternatesFor("/terminos", "en");
    expect(a.canonical).toMatch(/\/en\/terms$/);
    const langs = a.languages as Record<string, string>;
    expect(Object.keys(langs).sort()).toEqual(["en", "es", "fr", "x-default"]);
    expect(langs["x-default"]).toBe(langs.es);
  });
});
