import { NextResponse } from "next/server";
import { razorpayConfigured } from "@/lib/razorpay";
// Reports only whether keys are present (true/false). Never returns any secret.
export async function GET() {
  return NextResponse.json({
    keys: razorpayConfigured(),
    webhook: !!process.env.RAZORPAY_WEBHOOK_SECRET,
    serviceRole: !!process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
}
