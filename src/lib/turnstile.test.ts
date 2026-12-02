import { describe, it, expect, vi } from "vitest";
import { clientIp, verifyTurnstile } from "./turnstile";

const ok = (success: boolean) => vi.fn(async () => new Response(JSON.stringify({ success }))) as unknown as typeof fetch;

describe("verifyTurnstile", () => {
  it("is skipped while no secret is configured", async () => {
    expect(await verifyTurnstile(null, null, undefined)).toBe(true);
  });
  it("requires a token once configured", async () => {
    expect(await verifyTurnstile(null, null, "s", ok(true))).toBe(false);
    expect(await verifyTurnstile("", null, "s", ok(true))).toBe(false);
  });
  it("trusts only Cloudflare's answer", async () => {
    expect(await verifyTurnstile("t", "1.2.3.4", "s", ok(true))).toBe(true);
    expect(await verifyTurnstile("t", "1.2.3.4", "s", ok(false))).toBe(false);
  });
  it("fails closed when Cloudflare can't be reached", async () => {
    const boom = vi.fn(async () => {
      throw new Error("down");
    }) as unknown as typeof fetch;
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await verifyTurnstile("t", null, "s", boom)).toBe(false);
  });
});

describe("clientIp", () => {
  it("takes the first X-Forwarded-For hop", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "1.1.1.1, 10.0.0.1" }))).toBe("1.1.1.1");
    expect(clientIp(new Headers({ "x-real-ip": "2.2.2.2" }))).toBe("2.2.2.2");
    expect(clientIp(new Headers())).toBeNull();
  });
});
