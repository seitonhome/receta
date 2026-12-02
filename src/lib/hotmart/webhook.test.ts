import { describe, it, expect } from "vitest";
import { auditPayload, parseHotmartEvent, resolveTransition, verifyHottok } from "./webhook";

describe("verifyHottok", () => {
  it("fails closed when the secret is not configured", () => {
    expect(verifyHottok("anything", undefined)).toBe(false);
    expect(verifyHottok("anything", "")).toBe(false);
  });
  it("rejects a missing or different token", () => {
    expect(verifyHottok(null, "secret")).toBe(false);
    expect(verifyHottok("", "secret")).toBe(false);
    expect(verifyHottok("secreT", "secret")).toBe(false);
    expect(verifyHottok("secret-longer", "secret")).toBe(false);
  });
  it("accepts the exact token", () => {
    expect(verifyHottok("secret", "secret")).toBe(true);
  });
});

describe("resolveTransition", () => {
  it("inserts a first event", () => {
    expect(resolveTransition(null, "active")).toEqual({ action: "insert", status: "active" });
  });
  it("is idempotent for a repeated event", () => {
    expect(resolveTransition("active", "active")).toEqual({ action: "noop", reason: "same-status" });
  });
  it("revokes access on refund, chargeback, cancellation and dispute", () => {
    for (const s of ["refunded", "chargeback", "cancelled", "disputed"] as const) {
      expect(resolveTransition("active", s)).toEqual({ action: "update", from: "active", status: s });
    }
  });
  it("never lets a late or replayed APPROVED undo a refund, chargeback or cancellation", () => {
    for (const s of ["refunded", "chargeback", "cancelled"] as const) {
      expect(resolveTransition(s, "active")).toEqual({ action: "noop", reason: "terminal" });
      expect(resolveTransition(s, "disputed")).toEqual({ action: "noop", reason: "terminal" });
    }
  });
  it("lets a refund escalate to a chargeback", () => {
    expect(resolveTransition("refunded", "chargeback")).toEqual({
      action: "update",
      from: "refunded",
      status: "chargeback",
    });
  });
  it("restores access when a dispute is resolved with APPROVED", () => {
    expect(resolveTransition("disputed", "active")).toEqual({ action: "update", from: "disputed", status: "active" });
  });
});

describe("parseHotmartEvent", () => {
  const v2 = {
    event: "PURCHASE_APPROVED",
    data: {
      buyer: { email: " Ana@Example.com " },
      purchase: { transaction: "HP123", status: "APPROVED" },
      product: { id: 4242 },
    },
  };

  it("reads a webhook 2.0 payload", () => {
    expect(parseHotmartEvent(v2)).toMatchObject({
      email: "ana@example.com",
      transactionId: "HP123",
      productId: "4242",
      status: "active",
      event: "purchase_approved",
    });
  });

  it("reads a flat webhook 1.0 payload", () => {
    expect(
      parseHotmartEvent({ email: "a@b.co", transaction: "T1", status: "refunded", prod: "99" })
    ).toMatchObject({ email: "a@b.co", transactionId: "T1", productId: "99", status: "refunded" });
  });

  it("maps disputes and partial refunds so they revoke access", () => {
    const withStatus = (status: string) =>
      parseHotmartEvent({ data: { ...v2.data, purchase: { transaction: "x", status } } }).status;
    expect(withStatus("PROTESTED")).toBe("disputed");
    expect(withStatus("BLOCKED")).toBe("disputed");
    expect(withStatus("PARTIALLY_REFUNDED")).toBe("refunded");
    expect(withStatus("CHARGEBACK")).toBe("chargeback");
  });

  it("falls back to the event name when the status is missing", () => {
    expect(parseHotmartEvent({ event: "PURCHASE_PROTEST", data: { purchase: { transaction: "x" } } }).status).toBe(
      "disputed"
    );
  });

  it("ignores pending states", () => {
    for (const status of ["WAITING_PAYMENT", "BILLET_PRINTED", "DELAYED", "STARTED"]) {
      expect(parseHotmartEvent({ data: { ...v2.data, purchase: { transaction: "x", status } } }).status).toBeNull();
    }
  });

  it("drops an invalid email", () => {
    expect(parseHotmartEvent({ data: { ...v2.data, buyer: { email: "not-an-email" } } }).email).toBe("");
  });
});

describe("auditPayload", () => {
  it("never contains the hottok or buyer data", () => {
    const parsed = parseHotmartEvent({ hottok: "SECRET", ...{ data: { buyer: { email: "a@b.co", name: "Ana" } } } });
    const stored = JSON.stringify(auditPayload(parsed));
    expect(stored).not.toContain("SECRET");
    expect(stored).not.toContain("a@b.co");
    expect(stored).not.toContain("Ana");
  });
});
