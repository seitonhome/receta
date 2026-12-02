import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  auditPayload,
  parseHotmartEvent,
  resolveTransition,
  verifyHottok,
  type PurchaseStatus,
} from "@/lib/hotmart/webhook";

/**
 * Hotmart webhook. Turns a Hotmart purchase event into a row in
 * `public.purchases`, which is the only thing `getAccessStatus()` checks to
 * grant access -- see src/lib/access/purchase-status.ts.
 *
 * - Fails closed: no HOTMART_HOTTOK or HOTMART_PRODUCT_ID configured means
 *   nothing is accepted. The hottok is read from the `X-HOTMART-HOTTOK`
 *   header (webhook 2.0) or the body (1.0).
 * - Status changes go through `resolveTransition`: a refund/chargeback/
 *   cancellation can't be undone by a late or replayed APPROVED.
 * - Each write is conditional on the status we read, so two events racing
 *   for the same transaction can't overwrite each other blindly.
 *
 * Still to confirm with a real test event from Hotmart (Tools -> Webhook):
 * the exact payload shape. See docs/11-reactivacion-seguridad.md.
 */

const MAX_ATTEMPTS = 3;

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("not an object");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const received = request.headers.get("x-hotmart-hottok") ?? (typeof body.hottok === "string" ? body.hottok : null);
  if (!verifyHottok(received, process.env.HOTMART_HOTTOK)) {
    return NextResponse.json({ error: "invalid hottok" }, { status: 401 });
  }

  const expectedProduct = process.env.HOTMART_PRODUCT_ID?.trim();
  if (!expectedProduct) {
    // 500 so Hotmart retries once the variable is set, instead of losing the event.
    console.error("hotmart webhook: HOTMART_PRODUCT_ID is not configured");
    return NextResponse.json({ error: "not configured" }, { status: 500 });
  }

  const event = parseHotmartEvent(body);

  if (event.productId !== expectedProduct) {
    console.warn("hotmart webhook: event for another product ignored", { productId: event.productId });
    return NextResponse.json({ received: true, ignored: "product" });
  }

  if (!event.email || !event.transactionId || !event.status) {
    // Pending states (waiting payment, billet printed...) and unknown shapes:
    // acknowledge so Hotmart doesn't retry forever, but never grant access.
    console.warn("hotmart webhook: event ignored", {
      email: Boolean(event.email),
      transactionId: Boolean(event.transactionId),
      rawStatus: event.rawStatus,
      event: event.event,
    });
    return NextResponse.json({ received: true, ignored: "status" });
  }

  const supabase = createAdminClient();
  const incoming = event.status;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const { data: existing, error: readError } = await supabase
      .from("purchases")
      .select("status")
      .eq("hotmart_transaction_id", event.transactionId)
      .maybeSingle();

    if (readError) {
      console.error("hotmart webhook: failed to read purchase", readError);
      return NextResponse.json({ error: "storage failure" }, { status: 500 });
    }

    const transition = resolveTransition((existing?.status as PurchaseStatus | undefined) ?? null, incoming);

    if (transition.action === "noop") {
      return NextResponse.json({ received: true, ignored: transition.reason });
    }

    if (transition.action === "insert") {
      const { data: inserted, error } = await supabase
        .from("purchases")
        .upsert(
          {
            buyer_email: event.email,
            hotmart_transaction_id: event.transactionId,
            product_id: event.productId,
            status: transition.status,
            raw_payload: auditPayload(event),
          },
          { onConflict: "hotmart_transaction_id", ignoreDuplicates: true }
        )
        .select("id");
      if (error) {
        console.error("hotmart webhook: failed to insert purchase", error);
        return NextResponse.json({ error: "storage failure" }, { status: 500 });
      }
      if (inserted && inserted.length > 0) return NextResponse.json({ received: true });
      continue; // another delivery created the row first: re-read and re-decide
    }

    const { data: updated, error } = await supabase
      .from("purchases")
      .update({ status: transition.status, raw_payload: auditPayload(event) })
      .eq("hotmart_transaction_id", event.transactionId)
      .eq("status", transition.from)
      .select("id");
    if (error) {
      console.error("hotmart webhook: failed to update purchase", error);
      return NextResponse.json({ error: "storage failure" }, { status: 500 });
    }
    if (updated && updated.length > 0) return NextResponse.json({ received: true });
    // Status changed under us: loop and decide again with the fresh value.
  }

  console.error("hotmart webhook: gave up after concurrent updates", { transactionId: event.transactionId });
  return NextResponse.json({ error: "conflict" }, { status: 500 });
}
