import { NextResponse } from "next/server";
import { srv, serverSecretConfigured, logError } from "@/lib/payments-db";
import { verifyWebhookSignature } from "@/lib/razorpay";

export async function POST(req: Request) {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET || !serverSecretConfigured()) return NextResponse.json({ error: "Webhook not configured" }, { status: 503 });
  const raw = await req.text(); // raw body is required for signature verification
  const sig = req.headers.get("x-razorpay-signature") || "";
  if (!sig || !verifyWebhookSignature(raw, sig)) return NextResponse.json({ error: "Bad signature" }, { status: 400 });

  const eventId = req.headers.get("x-razorpay-event-id");
  if (!eventId) return NextResponse.json({ error: "Missing event id" }, { status: 400 });
  const event = JSON.parse(raw);
  await srv("srv_expire_unpaid_orders", {});

  const p = event?.payload?.payment?.entity;
  if (event.event === "payment.captured" || event.event === "order.paid") {
    const { error } = await srv("srv_mark_order_paid", {
      p_provider_order_id: p?.order_id ?? event?.payload?.order?.entity?.id, p_provider_payment_id: p?.id ?? null,
      p_amount_paise: p?.amount ?? null, p_event_id: eventId,
    });
    if (error && /unknown payment/i.test(error.message)) return NextResponse.json({ ok: true, ignored: "not an order from this app" }); // e.g. a payment made outside the app: do not make Razorpay retry
    if (error) { await logError("webhook", error.message, `event ${eventId}`); return NextResponse.json({ error: error.message }, { status: 500 }); } // Razorpay will retry
  } else if (event.event === "payment.failed" && p?.order_id) {
    await srv("srv_mark_payment_failed", { p_provider_order_id: p.order_id, p_event_id: eventId });
  }
  return NextResponse.json({ ok: true });
}
