import { NextResponse } from "next/server";
import { userClient, srv, serverSecretConfigured, logError } from "@/lib/payments-db";
import { razorpayConfigured, createRazorpayOrder } from "@/lib/razorpay";

export async function POST(req: Request) {
  if (!razorpayConfigured()) return NextResponse.json({ error: "Payments are not configured yet" }, { status: 503 });
  if (!serverSecretConfigured()) return NextResponse.json({ error: "Payments are not fully configured (server secret missing)" }, { status: 503 });
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = userClient(token);
  const { data: u } = await db.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { orderId } = await req.json();
  // Read as the student: database rules only let them see their own order. Amount ALWAYS comes from the database.
  const { data: order } = await db.from("orders").select("id,user_id,total,status").eq("id", orderId).single();
  if (!order || order.user_id !== u.user.id) return NextResponse.json({ error: "Order not found" }, { status: 404 });
  if (order.status !== "awaiting_payment") return NextResponse.json({ error: "Order is not awaiting payment" }, { status: 409 });

  const paise = Math.round(Number(order.total) * 100);
  if (!Number.isFinite(paise) || paise < 100) return NextResponse.json({ error: "Minimum online payment is ₹1" }, { status: 400 });
  try {
    const rp = await createRazorpayOrder(paise, order.id, { order_id: order.id });
    const { error } = await srv("srv_record_payment_order", { p_order: order.id, p_provider_order_id: rp.id, p_amount_paise: paise });
    if (error) throw new Error(error.message);
    return NextResponse.json({ keyId: process.env.RAZORPAY_KEY_ID, razorpayOrderId: rp.id, amount: paise });
  } catch (e: any) {
    await logError("create-order", e.message || "Could not start payment", `order ${order.id}`);
    return NextResponse.json({ error: e.message || "Could not start payment" }, { status: e.status === 401 ? 401 : 500 });
  }
}
