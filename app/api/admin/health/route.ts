export const runtime = "nodejs";
export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { userClient, serverSecretConfigured } from "@/lib/payments-db";
import { razorpayConfigured } from "@/lib/razorpay";
import { pushConfigured } from "@/lib/webpush";

// Main admin only. Checks that Razorpay actually accepts the stored keys (a real call, nothing is charged).
export async function GET(req: Request) {
  const token = req.headers.get("authorization")?.replace("Bearer ", "");
  if (!token) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = userClient(token);
  const { data: u } = await db.auth.getUser(token);
  if (!u.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { data: isAdmin } = await db.rpc("is_platform_admin");
  if (!isAdmin) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const configured = razorpayConfigured();
  const rz: any = { configured, valid: null, status: null, mode: configured ? (process.env.RAZORPAY_KEY_ID!.startsWith("rzp_live") ? "live" : "test") : null, message: "" };
  if (configured) {
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 7000);
      const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
      const r = await fetch("https://api.razorpay.com/v1/payments?count=1", { headers: { Authorization: `Basic ${auth}` }, signal: ctrl.signal, cache: "no-store" });
      clearTimeout(t); rz.status = r.status; rz.valid = r.ok;
      if (!r.ok) { const j: any = await r.json().catch(() => ({})); rz.message = j?.error?.description || `HTTP ${r.status}`; }
    } catch (e: any) { rz.valid = false; rz.message = e?.name === "AbortError" ? "Razorpay did not respond in time" : "Could not reach Razorpay"; }
  }
  return NextResponse.json({ razorpay: rz, webhookSecret: !!process.env.RAZORPAY_WEBHOOK_SECRET, serverSecret: serverSecretConfigured(), push: pushConfigured() });
}
