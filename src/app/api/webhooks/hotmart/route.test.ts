import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * Integration test of the webhook handler against an in-memory stand-in for
 * the `purchases` table (only the query shapes route.ts uses).
 */
type Row = Record<string, unknown> & { hotmart_transaction_id: string; status: string };
const table: Row[] = [];

function fakeClient() {
  return {
    from(name: string) {
      if (name !== "purchases") throw new Error(`unexpected table ${name}`);
      return {
        select() {
          return {
            eq(_col: string, txn: string) {
              return {
                maybeSingle: async () => ({
                  data: table.find((r) => r.hotmart_transaction_id === txn) ?? null,
                  error: null,
                }),
              };
            },
          };
        },
        upsert(row: Row, opts: { ignoreDuplicates?: boolean }) {
          return {
            select: async () => {
              if (table.some((r) => r.hotmart_transaction_id === row.hotmart_transaction_id)) {
                if (!opts.ignoreDuplicates) throw new Error("upsert must ignore duplicates");
                return { data: [], error: null };
              }
              table.push({ ...row, id: String(table.length + 1) });
              return { data: [{ id: String(table.length) }], error: null };
            },
          };
        },
        update(values: Partial<Row>) {
          const filters: [string, unknown][] = [];
          const chain = {
            eq(col: string, val: unknown) {
              filters.push([col, val]);
              return chain;
            },
            select: async () => {
              const hits = table.filter((r) => filters.every(([c, v]) => r[c] === v));
              hits.forEach((r) => Object.assign(r, values));
              return { data: hits.map((r) => ({ id: r.id })), error: null };
            },
          };
          return chain;
        },
      };
    },
  };
}

vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => fakeClient() }));

const { POST } = await import("./route");

const SECRET = "test-hottok";
const PRODUCT = "4242";

function event(status: string, opts: { txn?: string; product?: string; hottok?: string | null; header?: boolean } = {}) {
  const body: Record<string, unknown> = {
    event: `PURCHASE_${status}`,
    data: {
      buyer: { email: "Ana@Example.com", name: "Ana", document: "123" },
      purchase: { transaction: opts.txn ?? "HP1", status },
      product: { id: opts.product ?? PRODUCT },
    },
  };
  const headers: Record<string, string> = { "content-type": "application/json" };
  const hottok = opts.hottok === undefined ? SECRET : opts.hottok;
  if (hottok !== null) {
    if (opts.header) headers["x-hotmart-hottok"] = hottok;
    else body.hottok = hottok;
  }
  return new NextRequest("http://localhost/api/webhooks/hotmart", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
}

const statusOf = (txn = "HP1") => table.find((r) => r.hotmart_transaction_id === txn)?.status;

beforeEach(() => {
  table.length = 0;
  process.env.HOTMART_HOTTOK = SECRET;
  process.env.HOTMART_PRODUCT_ID = PRODUCT;
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("POST /api/webhooks/hotmart", () => {
  it("rejects invalid JSON", async () => {
    const res = await POST(
      new NextRequest("http://localhost/api/webhooks/hotmart", { method: "POST", body: "nope" })
    );
    expect(res.status).toBe(400);
  });

  it("fails closed without a configured hottok", async () => {
    delete process.env.HOTMART_HOTTOK;
    expect((await POST(event("APPROVED"))).status).toBe(401);
    expect(table).toHaveLength(0);
  });

  it("rejects a wrong or missing hottok", async () => {
    expect((await POST(event("APPROVED", { hottok: "wrong" }))).status).toBe(401);
    expect((await POST(event("APPROVED", { hottok: null }))).status).toBe(401);
    expect(table).toHaveLength(0);
  });

  it("accepts the hottok in the X-HOTMART-HOTTOK header", async () => {
    expect((await POST(event("APPROVED", { header: true }))).status).toBe(200);
    expect(statusOf()).toBe("active");
  });

  it("accepts the hottok in the body", async () => {
    expect((await POST(event("APPROVED"))).status).toBe(200);
    expect(statusOf()).toBe("active");
  });

  it("fails closed when HOTMART_PRODUCT_ID is not configured", async () => {
    delete process.env.HOTMART_PRODUCT_ID;
    expect((await POST(event("APPROVED"))).status).toBe(500);
    expect(table).toHaveLength(0);
  });

  it("ignores purchases of another product", async () => {
    const res = await POST(event("APPROVED", { product: "9999" }));
    expect(res.status).toBe(200);
    expect(table).toHaveLength(0);
  });

  it("never stores the hottok or extra buyer data", async () => {
    await POST(event("APPROVED"));
    const stored = JSON.stringify(table[0]);
    expect(stored).not.toContain(SECRET);
    expect(stored).not.toContain("123");
    expect(table[0].buyer_email).toBe("ana@example.com");
  });

  it("is idempotent for a repeated APPROVED", async () => {
    await POST(event("APPROVED"));
    await POST(event("APPROVED"));
    expect(table).toHaveLength(1);
    expect(statusOf()).toBe("active");
  });

  it("revokes access on refund and a late APPROVED does not bring it back", async () => {
    await POST(event("APPROVED"));
    await POST(event("REFUNDED"));
    expect(statusOf()).toBe("refunded");
    await POST(event("APPROVED"));
    expect(statusOf()).toBe("refunded");
  });

  it("keeps a chargeback final even if APPROVED arrives out of order", async () => {
    await POST(event("CHARGEBACK"));
    await POST(event("APPROVED"));
    expect(statusOf()).toBe("chargeback");
  });

  it("revokes access during a dispute and restores it if the dispute is won", async () => {
    await POST(event("APPROVED"));
    await POST(event("PROTESTED"));
    expect(statusOf()).toBe("disputed");
    await POST(event("APPROVED"));
    expect(statusOf()).toBe("active");
  });

  it("ignores pending payment states", async () => {
    await POST(event("WAITING_PAYMENT"));
    expect(table).toHaveLength(0);
  });
});
