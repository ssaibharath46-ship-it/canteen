import { NextResponse } from "next/server";
import { userClient, srv, serverSecretConfigured, logError } from "@/lib/payments-db";
import { razorpayConfigured, verifyCheckoutSignature } from "@/lib/razorpay";

// Fast path right after checkout. The webhook is the backup; both are idempotent.
export async function POST(req: Request) {
  if (!razorpayConfigured()) return NextResponse.json({ error: "Payments are not configured yet" }, { status: 503 });
  if (!serverSecretConfigured()) return NextResponse.json({ error: "Payments are not fully configured (server secret missing)" }, { status: 503 });
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = userClient(token);
  const { data: u } = await db.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature ||
      !verifyCheckoutSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature))
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });

  // As the student: only their own payment rows are visible.
  const { data: pay } = await db.from("payments").select("order_id").eq("provider_order_id", razorpay_order_id).single();
  if (!pay) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data, error } = await srv("srv_mark_order_paid", {
    p_provider_order_id: razorpay_order_id, p_provider_payment_id: razorpay_payment_id,
    p_amount_paise: null, p_event_id: `verify:${razorpay_payment_id}`,
  });
  if (error) { await logError("verify", error.message, `razorpay order ${razorpay_order_id}`); return NextResponse.json({ error: error.message }, { status: 400 }); }
  return NextResponse.json({ result: data });
}
