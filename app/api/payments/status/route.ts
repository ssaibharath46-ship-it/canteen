export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { razorpayConfigured } from "@/lib/razorpay";
// Reports only whether settings are present (true/false). Never returns any secret.
export async function GET() {
  return NextResponse.json({
    keys: razorpayConfigured(),
    webhook: !!process.env.RAZORPAY_WEBHOOK_SECRET,
    serverSecret: !!process.env.PAYMENTS_SERVER_SECRET,
  });
}
