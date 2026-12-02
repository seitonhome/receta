import { describe, it, expect } from "vitest";
import { assertSiteUrl } from "./site-url";

const prod = (extra: Record<string, string>) =>
  ({ VERCEL_ENV: "production", SUPPORT_EMAIL: "hola@dominio.com", ...extra }) as unknown as NodeJS.ProcessEnv;

describe("assertSiteUrl", () => {
  it("does nothing outside a Vercel production build", () => {
    expect(() => assertSiteUrl({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000" } as unknown as NodeJS.ProcessEnv)).not.toThrow();
  });
  it("fails a production build on localhost, http or a missing value", () => {
    expect(() => assertSiteUrl(prod({ NEXT_PUBLIC_SITE_URL: "http://localhost:3000" }))).toThrow();
    expect(() => assertSiteUrl(prod({ NEXT_PUBLIC_SITE_URL: "https://localhost" }))).toThrow();
    expect(() => assertSiteUrl(prod({ NEXT_PUBLIC_SITE_URL: "http://dominio.com" }))).toThrow();
    expect(() => assertSiteUrl(prod({}))).toThrow();
  });
  it("requires SUPPORT_EMAIL in production", () => {
    expect(() =>
      assertSiteUrl({ VERCEL_ENV: "production", NEXT_PUBLIC_SITE_URL: "https://dominio.com" } as unknown as NodeJS.ProcessEnv)
    ).toThrow();
  });
  it("accepts the real https domain", () => {
    expect(() => assertSiteUrl(prod({ NEXT_PUBLIC_SITE_URL: "https://dominio.com" }))).not.toThrow();
  });
});
