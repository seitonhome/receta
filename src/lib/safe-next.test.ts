import { describe, it, expect } from "vitest";
import { safeNextPath } from "./safe-next";
import { isAdmin } from "./admin";

describe("safeNextPath", () => {
  it("keeps same-site paths", () => {
    expect(safeNextPath("/es/recetas")).toBe("/es/recetas");
    expect(safeNextPath("/es/recetas?x=1")).toBe("/es/recetas?x=1");
  });
  it("rejects anything that could leave the site", () => {
    for (const bad of ["@evil.example", "https://evil.example", "//evil.example", "/\\evil.example", "/\tevil", "evil"]) {
      expect(safeNextPath(bad, "/fallback")).toBe("/fallback");
    }
    expect(new URL("http://localhost:3104" + safeNextPath("@evil.example")).host).toBe("localhost:3104");
  });
  it("uses the fallback when empty", () => {
    expect(safeNextPath(null, "/es")).toBe("/es");
  });
});

describe("isAdmin", () => {
  it("fails closed when ADMIN_EMAILS is empty or missing", () => {
    expect(isAdmin("a@b.co", "")).toBe(false);
    expect(isAdmin("a@b.co", undefined as unknown as string)).toBe(false);
    expect(isAdmin(null, "a@b.co")).toBe(false);
  });
  it("matches case-insensitively from a comma-separated list", () => {
    expect(isAdmin("A@B.co", " x@y.co , a@b.co ")).toBe(true);
    expect(isAdmin("z@b.co", "x@y.co,a@b.co")).toBe(false);
  });
});
