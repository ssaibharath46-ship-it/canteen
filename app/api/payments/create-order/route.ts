import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { razorpayConfigured, createRazorpayOrder } from "@/lib/razorpay";

export async function POST(req: Request) {
  if (!razorpayConfigured()) return NextResponse.json({ error: "Payments are not configured yet" }, { status: 503 });
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = supabaseAdmin();
  const { data: u } = await db.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orderId } = await req.json();
  // Amount ALWAYS comes from the database, never from the client.
  const { data: order } = await db.from("orders").select("id,user_id,total,status").eq("id", orderId).single();
  if (!order || order.user_id !== u.user.id) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.status !== "awaiting_payment") return NextResponse.json({ error: "Order is not awaiting payment" }, { status: 409 });

  const paise = Math.round(Number(order.total) * 100);
  try {
    const rp = await createRazorpayOrder(paise, order.id, { order_id: order.id });
    const { error } = await db.rpc("record_payment_order", { p_order: order.id, p_provider_order_id: rp.id, p_amount_paise: paise });
    if (error) throw new Error(error.message);
    return NextResponse.json({ keyId: process.env.RAZORPAY_KEY_ID, razorpayOrderId: rp.id, amount: paise });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Could not start payment" }, { status: 502 });
  }
}
