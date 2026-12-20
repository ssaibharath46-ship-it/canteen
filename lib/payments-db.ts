import "server-only";
import { createClient } from "@supabase/supabase-js";

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export const serverSecretConfigured = () => !!process.env.PAYMENTS_SERVER_SECRET;

// Acts AS the logged-in student (their access token), so database security rules still apply.
export function userClient(token: string) {
  return createClient(URL, ANON, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
}

// Calls ONLY the payment functions that are gated by PAYMENTS_SERVER_SECRET.
// This credential cannot read or change anything else in the database.
export function srv(fn: string, args: Record<string, unknown>) {
  const db = createClient(URL, ANON, { auth: { persistSession: false } });
  return db.rpc(fn, { p_secret: process.env.PAYMENTS_SERVER_SECRET, ...args });
}

// Records a server-side problem so the main admin can see it on the Health tab. Never throws.
export async function logError(source: string, message: string, detail?: string) {
  try { await srv("srv_log_error", { p_source: source, p_message: message, p_detail: detail ?? null }); } catch {}
}
