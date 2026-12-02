import { timingSafeEqual } from "node:crypto";

/**
 * Pure logic behind the Hotmart webhook (src/app/api/webhooks/hotmart/route.ts),
 * kept free of Next/Supabase so it can be unit-tested.
 */

export type PurchaseStatus = "active" | "refunded" | "cancelled" | "chargeback" | "disputed";

/**
 * Hotmart purchase statuses (webhook 2.0 `data.purchase.status`, and the
 * lower-case 1.0 `status`). Anything not listed (WAITING_PAYMENT,
 * BILLET_PRINTED, DELAYED, OVERDUE, STARTED, UNDER_ANALISYS...) is a pending
 * state that must never grant access, so it's ignored.
 */
const STATUS_MAP: Record<string, PurchaseStatus> = {
  approved: "active",
  complete: "active",
  completed: "active",
  refunded: "refunded",
  partially_refunded: "refunded",
  cancelled: "cancelled",
  canceled: "cancelled",
  expired: "cancelled",
  chargeback: "chargeback",
  protested: "disputed",
  blocked: "disputed",
  dispute: "disputed",
};

/** Fallback when only the 2.0 `event` name is usable. */
const EVENT_MAP: Record<string, PurchaseStatus> = {
  purchase_approved: "active",
  purchase_complete: "active",
  purchase_refunded: "refunded",
  purchase_canceled: "cancelled",
  purchase_expired: "cancelled",
  purchase_chargeback: "chargeback",
  purchase_protest: "disputed",
};

/**
 * Once a purchase is refunded, charged back or cancelled, a late or replayed
 * APPROVED must not bring access back: only an admin can (admin panel).
 * A dispute (PROTESTED/BLOCKED) is not final: if Hotmart resolves it in the
 * seller's favour it sends APPROVED again and access comes back.
 */
const TERMINAL: ReadonlySet<PurchaseStatus> = new Set(["refunded", "chargeback", "cancelled"]);

export type Transition =
  | { action: "insert"; status: PurchaseStatus }
  | { action: "update"; from: PurchaseStatus; status: PurchaseStatus }
  | { action: "noop"; reason: "same-status" | "terminal" };

export function resolveTransition(current: PurchaseStatus | null, incoming: PurchaseStatus): Transition {
  if (current === null) return { action: "insert", status: incoming };
  if (current === incoming) return { action: "noop", reason: "same-status" };
  if (TERMINAL.has(current)) {
    // A refund can still escalate to a chargeback (worse for us, keeps access off).
    if (current === "refunded" && incoming === "chargeback") {
      return { action: "update", from: current, status: incoming };
    }
    return { action: "noop", reason: "terminal" };
  }
  return { action: "update", from: current, status: incoming };
}

/** Constant-time compare; fails closed when the secret isn't configured. */
export function verifyHottok(received: string | null | undefined, expected: string | undefined): boolean {
  if (!expected || !received) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type ParsedEvent = {
  email: string;
  transactionId: string;
  productId: string;
  status: PurchaseStatus | null;
  rawStatus: string;
  event: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function obj(v: unknown): Record<string, unknown> {
  return v && typeof v === "object" ? (v as Record<string, unknown>) : {};
}

function str(v: unknown): string {
  return typeof v === "string" || typeof v === "number" ? String(v).trim() : "";
}

/** Reads webhook 2.0 (`data.buyer/purchase/product`) and 1.0 (flat) payloads. */
export function parseHotmartEvent(body: Record<string, unknown>): ParsedEvent {
  const data = obj(body.data ?? body);
  const buyer = obj(data.buyer);
  const purchase = obj(data.purchase);
  const product = obj(data.product);

  const rawEmail = str(buyer.email || data.email).toLowerCase();
  const rawStatus = str(purchase.status || data.status).toLowerCase();
  const event = str(body.event).toLowerCase();

  return {
    email: EMAIL_RE.test(rawEmail) ? rawEmail : "",
    transactionId: str(purchase.transaction || data.transaction),
    productId: str(product.id || data.prod),
    status: STATUS_MAP[rawStatus] ?? EVENT_MAP[event] ?? null,
    rawStatus,
    event,
  };
}

/**
 * What we keep from the payload: enough to audit the event, nothing more.
 * Never the hottok (it used to be stored here and buyers could read it) and
 * no extra personal data beyond the email already in its own column.
 */
export function auditPayload(parsed: ParsedEvent) {
  return {
    event: parsed.event || null,
    status: parsed.rawStatus || null,
    product_id: parsed.productId,
    transaction: parsed.transactionId,
    received_at: new Date().toISOString(),
  };
}
