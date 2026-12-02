import { describe, it, expect } from "vitest";
import { scaleQty, formatQty, formatMoney } from "./scale";

describe("scaleQty", () => {
  it("scales a non-count ingredient proportionally", () => {
    expect(scaleQty(2, 2, false)).toBe(4);
  });

  it("rounds a count ingredient to the nearest half instead of a decimal", () => {
    // 1 egg * (6/4 ratio) = 1.5 eggs, never "1.33 eggs" or similar oddities.
    expect(scaleQty(1, 1.5, true)).toBe(1.5);
  });

  it("never rounds a count ingredient down to zero", () => {
    expect(scaleQty(1, 0.1, true)).toBe(0.5);
  });

  it("rounds small non-count quantities to quarters", () => {
    expect(scaleQty(1, 1.2, false)).toBe(1.25);
  });

  it("keeps whole grams below 100 and steps of 5 above", () => {
    expect(scaleQty(12, 1, false)).toBe(12);
    expect(scaleQty(13, 1, false)).toBe(13);
    expect(scaleQty(22, 1, false)).toBe(22);
    expect(scaleQty(122, 1, false)).toBe(120);
    expect(scaleQty(123, 1, false)).toBe(125);
  });

  it("never rounds a non-count quantity of 2 or more by more than 6.25 %", () => {
    let worst = 0;
    for (let v = 2; v <= 2000; v += 0.01) {
      const err = Math.abs(scaleQty(v, 1, false) - v) / v;
      worst = Math.max(worst, err);
    }
    expect(worst).toBeLessThanOrEqual(0.0625 + 1e-9);
  });

  it("scales a real case without the old 17 % error (12 g x 1.5)", () => {
    expect(scaleQty(12, 1.5, false)).toBe(18);
  });
});

describe("formatQty", () => {
  it("formats a whole number with no fraction", () => {
    expect(formatQty(4)).toBe("4");
  });

  it("formats a half as a fraction glyph", () => {
    expect(formatQty(1.5)).toBe("1 ½");
  });

  it("formats a bare fraction below one with no leading zero", () => {
    expect(formatQty(0.25)).toBe("¼");
  });

  it("carries a fraction that rounds up into the whole part", () => {
    expect(formatQty(1.9)).toBe("2");
  });
});

describe("formatMoney", () => {
  it("adds thousands separators", () => {
    expect(formatMoney(1234567)).toBe("1.234.567");
  });

  it("rounds to the nearest whole unit", () => {
    expect(formatMoney(999.6)).toBe("1.000");
  });
});
