export const runtime = "nodejs";
import crypto from "crypto";
import { NextResponse } from "next/server";
import { srv, serverSecretConfigured, logError } from "@/lib/payments-db";
import { pushConfigured, sender } from "@/lib/webpush";

// Called by the database when an order becomes READY. Protected by a shared secret.
export async function POST(req: Request) {
  if (!pushConfigured() || !serverSecretConfigured()) return NextResponse.json({ error: "Push is not configured" }, { status: 503 });
  const got = Buffer.from(req.headers.get("x-webhook-secret") || ""); const want = Buffer.from(process.env.PUSH_WEBHOOK_SECRET!);
  if (got.length !== want.length || !crypto.timingSafeEqual(got, want)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const b = await req.json().catch(() => null);
  if (!b || !/^[0-9a-f-]{36}$/i.test(String(b.user_id || ""))) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const { data: subs } = await srv("srv_get_push_subs", { p_user: b.user_id });
  const wp = sender(); let sent = 0;
  const payload = JSON.stringify({ title: String(b.title || "CanteenAI").slice(0, 80), body: String(b.body || "").slice(0, 200), url: String(b.url || "/student"), tag: String(b.tag || "order") });
  for (const s of (subs as any[]) || []) {
    try { await wp.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 900 }); sent++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await srv("srv_delete_push_sub", { p_endpoint: s.endpoint }); else await logError("push", `Alert could not be sent (${e?.statusCode || e?.message || "unknown"})`); }
  }
  return NextResponse.json({ ok: true, sent });
}
