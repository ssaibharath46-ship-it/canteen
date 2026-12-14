import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { razorpayConfigured, verifyCheckoutSignature } from "@/lib/razorpay";

// Fast path right after checkout. The webhook is the source of truth; both are idempotent.
export async function POST(req: Request) {
  if (!razorpayConfigured()) return NextResponse.json({ error: "Payments are not configured yet" }, { status: 503 });
  const db = supabaseAdmin();
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  const { data: u } = token ? await db.auth.getUser(token) : { data: { user: null } };
  if (!u.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature ||
      !verifyCheckoutSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature))
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });

  const { data: pay } = await db.from("payments").select("order_id, orders(user_id)").eq("provider_order_id", razorpay_order_id).single();
  if (!pay || (pay as any).orders?.user_id !== u.user.id) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data, error } = await db.rpc("mark_order_paid", {
    p_provider_order_id: razorpay_order_id, p_provider_payment_id: razorpay_payment_id,
    p_amount_paise: null, p_event_id: `verify:${razorpay_payment_id}`,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ result: data });
}
