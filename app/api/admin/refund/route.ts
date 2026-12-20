export const runtime = "nodejs";
import { NextResponse } from "next/server";
import { userClient, srv, serverSecretConfigured, logError } from "@/lib/payments-db";
import { razorpayConfigured } from "@/lib/razorpay";

// Main admin only. Refunds the FULL amount of a paid order through Razorpay, then records it.
export async function POST(req: Request) {
  if (!razorpayConfigured() || !serverSecretConfigured()) return NextResponse.json({ error: "Payments are not configured" }, { status: 503 });
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = userClient(token);
  const { data: u } = await db.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: isAdmin } = await db.rpc("is_platform_admin");
  if (!isAdmin) return NextResponse.json({ error: "Only the main admin can refund" }, { status: 403 });

  const { orderId } = await req.json().catch(() => ({}));
  if (!orderId) return NextResponse.json({ error: "Missing order" }, { status: 400 });
  const { data: pay } = await srv("srv_get_payment_for_order", { p_order: orderId });
  if (!pay) return NextResponse.json({ error: "No paid payment found for this order" }, { status: 404 });
  if (pay.status === "refunded") return NextResponse.json({ error: "This order is already refunded" }, { status: 409 });

  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(pay.provider_payment_id)}/refund`, {
    method: "POST", headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: JSON.stringify({ speed: "normal", notes: { order_id: String(orderId), reason: "Refund approved by admin" } }),
  });
  const j: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    const desc: string = j?.error?.description || `Refund failed (${res.status})`;
    if (/already.*(fully )?refunded/i.test(desc)) { await srv("srv_mark_refunded", { p_order: orderId, p_refund_id: null }); return NextResponse.json({ ok: true, note: "Already refunded at Razorpay; updated here." }); }
    await logError("refund", desc, `order ${orderId}`);
    return NextResponse.json({ error: desc }, { status: res.status === 401 ? 401 : 502 });
  }
  const { error } = await srv("srv_mark_refunded", { p_order: orderId, p_refund_id: j.id });
  await srv("srv_log_admin", { p_actor: u.user.id, p_action: "refund_issued", p_type: "order", p_id: String(orderId), p_label: `₹${(Number(pay.amount_paise) / 100).toLocaleString("en-IN")} refunded`, p_detail: j.id });
  if (error) return NextResponse.json({ error: `Refund sent (${j.id}) but could not be recorded: ${error.message}` }, { status: 500 });
  return NextResponse.json({ ok: true, refund_id: j.id, status: j.status });
}
