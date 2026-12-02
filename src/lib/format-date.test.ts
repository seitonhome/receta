import { describe, it, expect } from "vitest";
import { formatDate } from "./format-date";

describe("formatDate", () => {
  it("formats per locale without shifting the day", () => {
    expect(formatDate("2026-07-17", "en")).toBe("Jul 17, 2026");
    expect(formatDate("2026-07-17", "es")).toMatch(/^17 jul/);
    expect(formatDate("2026-07-17", "fr")).toMatch(/^17 juil/);
  });
  it("returns the input when it isn't a date", () => {
    expect(formatDate("n/a", "es")).toBe("n/a");
  });
});
