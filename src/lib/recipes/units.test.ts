import { describe, it, expect } from "vitest";
import { displayUnit } from "./units";

describe("displayUnit", () => {
  it("drops generic count units in every language", () => {
    for (const u of ["unidad", "unidades", "piece", "unit", "", "pièce", "unité"]) {
      expect(displayUnit(u, 2, "es")).toBeNull();
    }
  });
  it("pluralizes after scaling", () => {
    expect(displayUnit("diente", 4, "es")).toBe("dientes");
    expect(displayUnit("clove", 2, "en")).toBe("cloves");
    expect(displayUnit("gousse", 3, "fr")).toBe("gousses");
    expect(displayUnit("cda", 2, "es")).toBe("cdas");
    expect(displayUnit("leaf", 3, "en")).toBe("leaves");
  });
  it("goes back to singular when the quantity drops to one or less", () => {
    expect(displayUnit("dientes", 1, "es")).toBe("diente");
    expect(displayUnit("cloves", 0.5, "en")).toBe("clove");
    expect(displayUnit("cdas", 1, "es")).toBe("cda");
  });
  it("follows the French rule: singular below 2", () => {
    expect(displayUnit("gousses", 1.5, "fr")).toBe("gousse");
    expect(displayUnit("gousse", 2, "fr")).toBe("gousses");
  });
  it("keeps notes after the unit word", () => {
    expect(displayUnit("filetes (150 g c/u)", 1, "es")).toBe("filete (150 g c/u)");
    expect(displayUnit("fillets (140 g each)", 2, "en")).toBe("fillets (140 g each)");
  });
  it("leaves invariable units alone", () => {
    expect(displayUnit("g", 250, "es")).toBe("g");
    expect(displayUnit("tbsp", 3, "en")).toBe("tbsp");
    expect(displayUnit("c. à s.", 3, "fr")).toBe("c. à s.");
    expect(displayUnit("canned", 2, "en")).toBe("canned"); // "can" must match a whole word
  });
});
